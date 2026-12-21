# Wira Kebun

Permainan pembelajaran di pelayar (browser) untuk murid sekolah rendah. Pemain menjaga kebun sayur sekolah daripada serangga perosak. Jawab soalan ejaan dan kosa kata Bahasa Inggeris Tahun 4 (atau soalan Matematik) untuk dapat tenaga, kemudian tanam cili, durian, serai dan kelapa untuk menghalang siput, belalang, kumbang dan tikus.

- **Mod cabaran:** seorang pemain, jawapan ditaip, papan markah dalam peranti.
- **Mod lawan:** dua pemain pada satu peranti (skrin sentuh atau papan kekunci A S D F / J K L ;), soalan pilihan jawapan.

## Main

Buka laman GitHub Pages repositori ini. Untuk main tanpa internet, buka `dist/wira-kebun-satu-fail.html`.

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

## Tambah soalan baharu

1. Letak fail soalan (JSON) dalam `questions/`.
2. Tambah satu baris dalam `questions/catalog.json` (subjek, tahun, tajuk unit, nama fail).
3. Jalankan `node tools/build.js`.

Menu akan menunjukkan subjek → tahun → unit → topik secara automatik. Soalan dimuatkan hanya apabila unit itu dipilih, jadi laman kekal ringan walaupun subjek bertambah.

`dist/wira-kebun-satu-fail.html` ialah versi satu fail (semua gambar dan soalan di dalamnya) untuk dibuka tanpa internet.
