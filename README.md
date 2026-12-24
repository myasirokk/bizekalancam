# bizekalancam
1. Supabase'de ücretsiz proje aç, SQL Editor'da `supabase/schema.sql` dosyasını çalıştır.
2. Klasörü GitHub'a (private repo) yükle, Vercel'de import et.
3. Vercel > Environment Variables: `.env.example` içindeki 5 değişkeni gir (APP_PASSWORD = ortak şifreniz). Deploy.
4. Yerelde: `cp .env.example .env.local && npm install && npm run dev`

- Kullanıcılar kodda sabit (`lib/auth.ts`); siteden kullanıcı adı/şifre değiştirilemez.
- Arayüz `app.html` dosyasıdır; `python3 scripts/build.py` ile `scripts/countdown.html`'den üretilir.
- Arama yalnızca STUN ile çoğu ağda çalışır; bazı mobil operatörlerde TURN gerekir: `TURN_URL`, `TURN_USERNAME`, `TURN_CREDENTIAL` ekle (ücretsiz katmanlı TURN servisleri var).
- Site kapalıyken arama/mesaj bildirimi gelmez (push yok); açınca cevapsız arama görünür.
- Tahmin edilmesi kolay bir şifre kullanma.
