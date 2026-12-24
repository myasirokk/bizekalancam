import { NextResponse } from 'next/server';
import { currentUser, peerOf, sameOrigin, sign } from '@/lib/auth';
import { db } from '@/lib/supabase';
export const dynamic = 'force-dynamic';
async function expire() {
  // 40 sn içinde açılmayan arama cevapsız sayılır
  await db().from('calls').update({ status: 'missed' }).eq('status', 'ringing').lt('created_at', new Date(Date.now() - 40000).toISOString());
}
export async function GET() {
  const me = await currentUser();
  if (!me) return NextResponse.json({ ok: false }, { status: 401 });
  await expire();
  const { data } = await db().from('calls').select('*').order('created_at', { ascending: false }).limit(30);
  const ice: object[] = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  if (process.env.TURN_URL) ice.push({ urls: process.env.TURN_URL.split(','), username: process.env.TURN_USERNAME, credential: process.env.TURN_CREDENTIAL });
  return NextResponse.json({ ok: true, me, peer: peerOf(me), calls: data || [], ice,
    url: process.env.SUPABASE_URL, key: process.env.SUPABASE_ANON_KEY, room: 'bz-' + sign('room') });
}
export async function POST(req: Request) {
  const me = await currentUser();
  if (!me || !sameOrigin(req)) return NextResponse.json({ ok: false }, { status: 401 });
  const b = await req.json();
  const t = () => db().from('calls');
  const at = new Date().toISOString();
  await expire();
  if (b.action === 'start') {
    const r = await t().insert({ caller: me, callee: peerOf(me) }).select().single();
    return NextResponse.json({ ok: !r.error, call: r.data });
  }
  let q;
  if (b.action === 'accept') q = t().update({ status: 'active', answered_at: at }).eq('id', b.id).eq('callee', me).eq('status', 'ringing');
  else if (b.action === 'reject') q = t().update({ status: 'rejected', ended_at: at }).eq('id', b.id).eq('callee', me).eq('status', 'ringing');
  else if (b.action === 'seen') q = t().update({ seen: true }).eq('callee', me).eq('status', 'missed');
  else {
    await t().update({ status: 'missed', ended_at: at }).eq('id', b.id).eq('status', 'ringing');
    q = t().update({ status: 'ended', ended_at: at }).eq('id', b.id).eq('status', 'active');
  }
  const r = await q.select();
  return NextResponse.json({ ok: !r.error && (b.action !== 'accept' || !!r.data?.length) });
}
