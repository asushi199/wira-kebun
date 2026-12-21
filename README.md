# Wira Kebun

Permainan pembelajaran di pelayar (browser) untuk murid sekolah rendah. Pemain menjaga kebun sayur sekolah daripada serangga perosak. Jawab soalan ejaan dan kosa kata Bahasa Inggeris Tahun 4 (atau soalan Matematik) untuk dapat tenaga, kemudian tanam cili, durian, serai dan kelapa untuk menghalang siput, belalang, kumbang dan tikus.

- **Mod cabaran:** seorang pemain, jawapan ditaip, papan markah dalam peranti.
- **Mod lawan:** dua pemain pada satu peranti (skrin sentuh atau papan kekunci A S D F / J K L ;), soalan pilihan jawapan.

## Main

Buka `index.html` dalam pelayar, atau laman GitHub Pages repositori ini. Satu fail sahaja, tiada pelayan diperlukan.

## Struktur

- `src/` kod permainan (`game.html`, `game.js`, `sprites.js`)
- `questions/` bank soalan (JSON)
- `art/game/` gambar watak dan latar (WebP)
- `tools/` skrip binaan dan penjana soalan

## Bina semula

```
node tools/build.js
```

Arahan ini menghasilkan `index.html` di akar repositori, dengan semua soalan dan gambar dimasukkan ke dalam satu fail.
