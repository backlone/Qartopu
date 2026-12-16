# Qartopu Döyüşü — onlayn versiya

Yeni il temalı 3D qartopu döyüşü. Oyunçular otaq yaradır, dostlar kodla qoşulur, boş yerləri botlar doldurur.

## Fayllar

- `server.js`: otaq serveri (Node.js + Socket.IO). Oyunu da bu server açır.
- `public/index.html`: oyunun özü.
- `package.json`: serverin lazımi paketləri.

## Render-də işə salmaq

1. **GitHub**-da yeni repo yarat (məsələn `qartopu`), "Public" və ya "Private" fərq etməz.
2. Repoda **"uploading an existing file"** linkinə bas. Bu qovluqdakı `server.js`, `package.json`, `README.md` fayllarını və `public` qovluğunu sürüşdürüb at, sonra **Commit changes** bas.
3. **render.com** → **New +** → **Web Service** → GitHub repo-nu seç.
4. Parametrlər:
   - Language / Runtime: **Node**
   - Build Command: `npm install`
   - Start Command: `npm start`
   - Instance Type: **Free**
5. **Create Web Service** bas, 2–3 dəqiqə gözlə. Yuxarıda `https://...onrender.com` ünvanı çıxacaq — oyun oradadır.

Oyunu yeniləmək üçün GitHub-da faylı dəyişmək kifayətdir, Render özü yenidən qurur.

## Öz kompüterində yoxlamaq

```
npm install
npm start
```

Sonra brauzerdə `http://localhost:3000` aç.

## Necə işləyir

- Otağı yaradan oyunçu **host**dur: botları, canları, xalları və hədiyyələri onun brauzeri hesablayır.
- Hər oyunçu öz hərəkətini özü göndərir. Qartopunu atan oyunçu dəydiyini görür və hosta bildirir.
- Host çıxsa, otaqdakı növbəti oyunçu avtomatik host olur və oyun davam edir.
- Bir otaqda ən çox 10 nəfər (5v5) ola bilər.
