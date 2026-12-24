import { NextResponse } from 'next/server';
import { currentUser, peerOf, sameOrigin } from '@/lib/auth';
import { db } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
const PAGE = 60;
const j = (d: object, status = 200) => NextResponse.json(d, { status });
const now = () => new Date().toISOString();
const view = (p: any) => ({ ...p, is_typing: !!p.typing_at && Date.now() - Date.parse(p.typing_at) < 6000 });

async function handle(req: Request) {
  const me = await currentUser();
  if (!me) return j({ ok: false, error: 'Oturum yok' }, 401);
  if (req.method === 'POST' && !sameOrigin(req)) return j({ ok: false }, 403);
  const url = new URL(req.url), action = url.searchParams.get('action');
  const b: any = req.method === 'POST' ? await req.json().catch(() => ({})) : {};
  const s = db(), msgs = () => s.from('messages'), prof = () => s.from('profiles');
  const one = (r: any) => (r.error ? j({ ok: false, error: 'İşlem başarısız' }, 400) : j({ ok: true, message: r.data }));
  const saveProfile = async (patch: object) => {
    const r = await prof().update(patch).eq('username', me).select().single();
    return r.error ? j({ ok: false, error: 'Kaydedilemedi' }, 400) : j({ ok: true, profile: view(r.data) });
  };
  const list = async (before?: string) => {
    let q = msgs().select('*').order('created_at', { ascending: false }).limit(PAGE + 1);
    if (before) q = q.lt('created_at', before);
    const { data, error } = await q;
    if (error) throw error;
    return { messages: data.slice(0, PAGE).reverse(), hasMore: data.length > PAGE };
  };
  const text = String(b.content || '').trim();
  const valid = text.length > 0 && text.length <= 3900;

  if (req.method === 'GET') {
    // anon anahtar boş: arayüz veritabanına doğrudan bağlanmaz
    if (action === 'config') return j({ ok: true, currentUser: me, peerUser: peerOf(me), supabaseUrl: '', supabaseAnonKey: '' });
    if (action === 'older') return j({ ok: true, ...(await list(url.searchParams.get('before') || undefined)) });
    if (action === 'bootstrap') {
      await prof().update({ last_seen_at: now() }).eq('username', me);
      const p = await prof().select('*');
      return j({ ok: true, profiles: (p.data || []).map(view), ...(await list()) });
    }
    return j({ ok: false }, 404);
  }
  switch (action) {
    case 'send':
      if (!valid) return j({ ok: false, error: 'Geçersiz mesaj' }, 400);
      return one(await msgs().insert({ sender: me, content: text }).select().single());
    case 'edit':
      if (!valid) return j({ ok: false, error: 'Geçersiz mesaj' }, 400);
      return one(await msgs().update({ content: text, edited_at: now() }).eq('id', b.id).eq('sender', me).select().single());
    case 'react': {
      const r = await msgs().select('content').eq('id', b.id).single();
      if (!r.data) return j({ ok: false }, 404);
      const clean = r.data.content.replace(/\n?\[__R:[^\]]*?__\]/g, '');
      const content = b.reaction ? `${clean}\n[__R:${String(b.reaction).slice(0, 8)}__]` : clean;
      return one(await msgs().update({ content }).eq('id', b.id).select().single());
    }
    case 'toggle_pin': {
      const r = await msgs().select('is_pinned').eq('id', b.id).single();
      return one(await msgs().update({ is_pinned: !r.data?.is_pinned }).eq('id', b.id).select().single());
    }
    case 'delete': {
      const r = await msgs().delete().eq('id', b.id);
      return j({ ok: !r.error });
    }
    case 'mark_read': {
      const readAt = now();
      const r = await msgs().update({ read_at: readAt }).eq('sender', peerOf(me)).is('read_at', null);
      return j({ ok: !r.error, readAt });
    }
    case 'presence':
      await prof().update({ typing_at: b.is_typing ? now() : null, last_seen_at: now() }).eq('username', me);
      return j({ ok: true });
    case 'update_profile': {
      const patch: any = {};
      if (typeof b.display_name === 'string') patch.display_name = b.display_name.slice(0, 60);
      if (typeof b.status_text === 'string') patch.status_text = b.status_text.slice(0, 160);
      if (Array.isArray(b.hidden_ids)) patch.hidden_ids = b.hidden_ids.map(String).slice(-5000);
      return saveProfile(patch);
    }
    case 'upload_avatar':
      if (b.mimeType !== 'image/jpeg' || !/^[A-Za-z0-9+/=]{100,400000}$/.test(b.base64 || '')) return j({ ok: false, error: 'Geçersiz fotoğraf' }, 400);
      return saveProfile({ avatar_url: `data:image/jpeg;base64,${b.base64}` });
  }
  return j({ ok: false }, 404);
}
export { handle as GET, handle as POST };
