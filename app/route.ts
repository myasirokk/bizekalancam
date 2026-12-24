import { readFileSync } from 'fs';
import path from 'path';
import { currentUser } from '@/lib/auth';
export const dynamic = 'force-dynamic';
const login = (err: boolean) => `<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>bizekalancam</title>
<link href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600&family=Montserrat:wght@400;600&display=swap" rel="stylesheet">
<style>body{margin:0;min-height:100dvh;display:grid;place-items:center;background:radial-gradient(circle at 50% 0,#140a26,#07050f 75%);color:#fff;font-family:Montserrat,sans-serif}
form{width:min(320px,86vw);display:grid;gap:12px;text-align:center}h1{font-family:'Playfair Display',serif;color:#e9c98f}
input,button{font:16px Montserrat,sans-serif;padding:13px;border-radius:12px;border:1px solid #e8a0b466;background:#ffffff12;color:#fff}button{background:#e8a0b4;color:#140a26;font-weight:600}</style>
<form method="post" action="/api/login"><h1>bizekalancam</h1><input name="username" placeholder="Kullanıcı adı" autocapitalize="none" autocomplete="username" required>
<input name="password" type="password" placeholder="Şifre" autocomplete="current-password" required><button>Giriş yap</button>${err ? '<p style="color:#e8a0b4">Kullanıcı adı veya şifre hatalı.</p>' : ''}</form>`;
export async function GET(req: Request) {
  const html = (await currentUser())
    ? readFileSync(path.join(process.cwd(), 'app.html'), 'utf8')
    : login(new URL(req.url).searchParams.has('e'));
  return new Response(html, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' } });
}
