import { createHmac, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
export const USERS = ['met.iremm', 'yasirokk'] as const;
export const COOKIE = 'bz_session';
export const sign = (v: string) => {
  const k = process.env.SESSION_SECRET;
  if (!k || k.length < 32) throw new Error('SESSION_SECRET eksik');
  return createHmac('sha256', k).update(v).digest('base64url');
};
export const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};
export function makeToken(user: string) {
  const body = `${user}|${Date.now() + 30 * 864e5}`;
  return `${body}|${sign(body)}`;
}
export async function currentUser() {
  const [u, exp, sig] = ((await cookies()).get(COOKIE)?.value || '').split('|');
  if (!sig || !same(sig, sign(`${u}|${exp}`)) || Number(exp) < Date.now()) return null;
  return (USERS as readonly string[]).includes(u) ? u : null;
}
export const peerOf = (u: string) => USERS.find((x) => x !== u)!;
// Başka sitelerden gelen yazma isteklerini reddet
export const sameOrigin = (req: Request) => {
  const o = req.headers.get('origin');
  return !o || new URL(o).host === req.headers.get('host');
};
