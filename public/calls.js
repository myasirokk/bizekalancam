(async function () {
  const $ = (h) => { const d = document.createElement('div'); d.innerHTML = h.trim(); return d.firstChild; };
  const realFetch = window.fetch.bind(window);
  const api = async (body) => (await realFetch('/api/calls', body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' })).json();
  const cfg = await api(); if (!cfg.ok) return;

  document.head.appendChild($(`<style>
  #cl{position:fixed;inset:0;z-index:200;background:radial-gradient(circle at 50% 0,#140a26,#07050f 75%);color:#fff;font-family:Montserrat,sans-serif}
  #cl[hidden],#cl [hidden]{display:none!important}
  #cl video{position:absolute;object-fit:cover}
  #rv{inset:0;width:100%;height:100%}
  #lv{right:12px;top:calc(env(safe-area-inset-top) + 12px);width:28vw;max-width:170px;aspect-ratio:3/4;border-radius:16px;border:1px solid #e8a0b4;transform:scaleX(-1);z-index:2}
  .cl-t{position:absolute;top:calc(env(safe-area-inset-top) + 18px);left:16px;font:600 22px 'Playfair Display',serif;color:#e9c98f;text-shadow:0 2px 8px #000;z-index:2}
  .cl-b{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 16px);left:0;right:0;display:flex;justify-content:center;gap:10px;flex-wrap:wrap;z-index:3}
  .cl-b button,.cl-x{border:1px solid #ffffff33;background:#20103acc;color:#fff;border-radius:99px;padding:13px 17px;font:600 13px Montserrat,sans-serif}
  .cl-b .red{background:#c4364f}.cl-b .green{background:#2e9e68}
  #cm{position:absolute;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 90px);max-height:40%;overflow:auto;z-index:3;display:flex;flex-direction:column;gap:6px}
  #cm span{background:#140a26cc;border-radius:12px;padding:7px 11px;font-size:13px;align-self:flex-start;max-width:80%;overflow-wrap:anywhere}
  #cm input{font:16px Montserrat,sans-serif;background:#140a26ee;color:#fff;border:1px solid #e8a0b466;border-radius:99px;padding:10px 14px}
  @media(max-width:480px){#pinned-count-badge{display:none}}
  #ch{position:absolute;inset:70px 16px 90px;overflow:auto;font-size:13px;line-height:2.2}</style>`));
  const ui = document.body.appendChild($(`<div id="cl" hidden>
    <video id="rv" autoplay playsinline></video><video id="lv" autoplay playsinline muted></video>
    <div class="cl-t" id="ct"></div><div id="ch" hidden></div><div id="cm" hidden><div id="cl-list" style="display:contents"></div><input id="ci" placeholder="Mesaj yaz..." maxlength="500"></div>
    <div class="cl-b"><button id="ok" class="green">Aç</button><button id="mu">Sesi kapat</button><button id="cam">Kamerayı kapat</button><button id="msg">Mesaj</button><button id="end" class="red">Kapat</button></div></div>`));
  const el = (id) => ui.querySelector('#' + id);
  const bar = document.querySelector('.msn-peer-bar');
  const start = bar.appendChild($('<button type="button" class="msn-chip-btn">📹 Ara</button>'));
  const hist = bar.appendChild($('<button type="button" class="msn-chip-btn">Aramalar</button>'));

  let pc, stream, call = null, queue = [], polite;
  const client = window.supabase.createClient(cfg.url, cfg.key, { auth: { persistSession: false } });
  const ch = client.channel(cfg.room, { config: { broadcast: { self: false } } });
  const send = (event, payload = {}) => ch.send({ type: 'broadcast', event, payload: { ...payload, id: payload.id ?? call?.id } });
  const mine = (p) => call && p.id === call.id;

  // Mesaj yazıldığında karşı tarafı anında yenile
  window.fetch = async (u, o) => {
    const r = await realFetch(u, o);
    if (o?.method === 'POST' && String(u).startsWith('/api/chat')) {
      send('poke', { typing: String(u).includes('presence') });
    }
    return r;
  };

  function show(mode, title) {
    ui.hidden = false; el('ct').textContent = title;
    el('ok').hidden = mode !== 'incoming';
    ['mu', 'cam', 'msg'].forEach((i) => (el(i).hidden = mode !== 'live'));
    el('rv').hidden = el('lv').hidden = mode === 'history' || mode === 'incoming';
    el('ch').hidden = mode !== 'history';
  }
  function cleanup() {
    pc?.close(); stream?.getTracks().forEach((t) => t.stop());
    pc = stream = null; call = null; queue = []; ui.hidden = true; el('cm').hidden = true; el('cl-list').innerHTML = '';
    el('rv').srcObject = el('lv').srcObject = null;
    el('mu').textContent = 'Sesi kapat'; el('cam').textContent = 'Kamerayı kapat';
  }
  async function hangup() {
    if (call) { const id = call.id; send('end'); cleanup(); await api({ action: 'end', id }); } else cleanup();
  }
  async function media() {
    stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } },
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    el('lv').srcObject = stream;
  }
  function peerConnection() {
    pc = new RTCPeerConnection({ iceServers: cfg.ice });
    stream.getTracks().forEach((t) => pc.addTrack(t, stream));
    pc.ontrack = (e) => { el('rv').srcObject = e.streams[0]; el('rv').play().catch(() => {}); };
    pc.onicecandidate = (e) => e.candidate && send('ice', { c: e.candidate.toJSON() });
    pc.onconnectionstatechange = () => {
      if (!pc) return;
      if (pc.connectionState === 'connected') {
        el('ct').textContent = 'Bağlandı';
        pc.getSenders().forEach((s) => {
          if (!s.track) return;
          const p = s.getParameters(); if (!p.encodings?.length) return;
          p.encodings[0].maxBitrate = s.track.kind === 'video' ? 2500000 : 128000;
          s.setParameters(p).catch(() => {});
        });
      }
      if (pc.connectionState === 'failed') el('ct').textContent = 'Bağlantı kurulamadı (TURN gerekebilir)';
    };
  }
  const flush = async () => { for (const c of queue.splice(0)) await pc.addIceCandidate(c).catch(() => {}); };
  const bubble = (who, t) => { const s = document.createElement('span'); s.textContent = who + ': ' + t; el('cl-list').appendChild(s); el('cm').hidden = false; el('cm').scrollTop = 1e6; };

  start.onclick = async () => {
    if (call) return;
    try { await media(); } catch { return alert('Kamera ve mikrofon izni gerekli.'); }
    const r = await api({ action: 'start' });
    if (!r.ok) return cleanup();
    call = r.call; show('calling', 'Aranıyor...'); send('ring');
  };
  el('ok').onclick = async () => {
    try { await media(); } catch { return alert('Kamera ve mikrofon izni gerekli.'); }
    if (!(await api({ action: 'accept', id: call.id })).ok) return cleanup();
    peerConnection(); show('live', 'Bağlanıyor...'); el('rv').play().catch(() => {}); send('ready');
  };
  el('end').onclick = async () => {
    if (el('ok').hidden === false && call) { send('end'); const id = call.id; cleanup(); await api({ action: 'reject', id }); }
    else hangup();
  };
  el('mu').onclick = () => { const t = stream.getAudioTracks()[0]; t.enabled = !t.enabled; el('mu').textContent = t.enabled ? 'Sesi kapat' : 'Sesi aç'; };
  el('cam').onclick = () => { const t = stream.getVideoTracks()[0]; t.enabled = !t.enabled; el('cam').textContent = t.enabled ? 'Kamerayı kapat' : 'Kamerayı aç'; };
  el('msg').onclick = () => (el('cm').hidden = !el('cm').hidden);
  el('ci').onkeydown = async (e) => {
    const t = e.target.value.trim(); if (e.key !== 'Enter' || !t) return;
    e.target.value = ''; bubble('Sen', t); send('chat', { t });
    await window.fetch('/api/chat?action=send', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ content: t }) });
    window.bzRefresh?.();
  };

  async function sync() {
    const r = await api().catch(() => null); if (!r?.ok) return;
    const missed = r.calls.filter((c) => c.callee === r.me && c.status === 'missed' && !c.seen).length;
    hist.textContent = missed ? `📵 ${missed} cevapsız` : 'Aramalar';
    if (call) {
      const c = r.calls.find((x) => x.id === call.id);
      if (c && !['ringing', 'active'].includes(c.status)) cleanup();
    } else {
      const c = r.calls.find((x) => x.callee === r.me && x.status === 'ringing');
      if (c) { call = c; show('incoming', 'Görüntülü arama geliyor ♥'); navigator.vibrate?.([300, 200, 300]); }
    }
    return r;
  }
  hist.onclick = async () => {
    if (call) return;
    const r = await sync(); if (!r || call) return;
    const names = { missed: 'Cevapsız', ended: 'Görüşüldü', rejected: 'Reddedildi', ringing: 'Çalıyor', active: 'Sürüyor' };
    el('ch').innerHTML = r.calls.map((c) => `<div>${c.caller === r.me ? 'Giden' : 'Gelen'}, ${names[c.status] || ''}, ${new Date(c.created_at).toLocaleString('tr-TR')}</div>`).join('') || 'Henüz arama yok.';
    show('history', 'Arama geçmişi'); api({ action: 'seen' });
  };

  let pokeT;
  ch.on('broadcast', { event: 'poke' }, ({ payload }) => {
      clearTimeout(pokeT); pokeT = setTimeout(() => window.bzRefresh?.(), 150);
      if (payload.typing) setTimeout(() => window.bzRefresh?.(), 6500);
    })
    .on('broadcast', { event: 'ring' }, sync)
    .on('broadcast', { event: 'ready' }, async ({ payload }) => {
      if (!mine(payload) || pc || !stream) return;
      peerConnection(); show('live', 'Bağlanıyor...');
      await pc.setLocalDescription(await pc.createOffer()); send('sdp', { d: pc.localDescription.toJSON() });
    })
    .on('broadcast', { event: 'sdp' }, async ({ payload }) => {
      if (!mine(payload) || !pc) return;
      await pc.setRemoteDescription(payload.d); await flush();
      if (payload.d.type === 'offer') { await pc.setLocalDescription(await pc.createAnswer()); send('sdp', { d: pc.localDescription.toJSON() }); }
    })
    .on('broadcast', { event: 'ice' }, ({ payload }) => {
      if (!mine(payload)) return;
      if (pc?.remoteDescription) pc.addIceCandidate(payload.c).catch(() => {}); else queue.push(payload.c);
    })
    .on('broadcast', { event: 'chat' }, ({ payload }) => mine(payload) && bubble('O', payload.t))
    .on('broadcast', { event: 'end' }, ({ payload }) => mine(payload) && cleanup())
    .subscribe();
  setInterval(() => !document.hidden && sync(), 5000);
  sync();
})();
