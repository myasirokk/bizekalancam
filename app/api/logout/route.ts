import { NextResponse } from 'next/server';
import { COOKIE } from '@/lib/auth';
export async function GET(req: Request) {
  const res = NextResponse.redirect(new URL('/', req.url), 303);
  res.cookies.delete(COOKIE);
  return res;
}
