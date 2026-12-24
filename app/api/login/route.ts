import { NextResponse } from 'next/server';
import { COOKIE, USERS, makeToken, same, sameOrigin, sign } from '@/lib/auth';
export async function POST(req: Request) {
  if (!sameOrigin(req)) return new NextResponse(null, { status: 403 });
  const f = await req.formData();
  const u = String(f.get('username') || '').trim().toLowerCase();
  const pw = process.env.APP_PASSWORD;
  const ok = !!pw && (USERS as readonly string[]).includes(u) && same(sign(String(f.get('password'))), sign(pw));
  if (!ok) await new Promise((r) => setTimeout(r, 1500));
  const res = NextResponse.redirect(new URL(ok ? '/' : '/?e=1', req.url), 303);
  if (ok) res.cookies.set(COOKIE, makeToken(u), { httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax', path: '/', maxAge: 30 * 86400 });
  return res;
}
