# Petualangan Asep — Mahkota yang Tak Pernah Kumiliki

Game cerita & duel 2D *pixel-art* berbasis web (TypeScript + HTML5 Canvas + Vite) tentang seorang pengawal istana di malam pertunangan Putri Surni.

## Fitur Utama
- **Eksplorasi & Cerita Interaktif:** Jelajahi Alun-Alun Kerajaan, Taman Istana, Koridor Istana, hingga Balairung Tahta dengan sistem dialog dan pilihan cerita.
- **Sistem Duel Real-Time:** Pertarungan fase ganda melawan Raphael dengan mekanik tebas, tangkis (*parry*), dash, dan jurus spesial.
- **Multi-Ending & Galeri Tokoh:** Dua jalur akhir cerita yang dapat dibuka serta galeri ekspresi karakter.
- **Dukungan Desktop & Mobile (PWA):** Kontrol keyboard dan tombol sentuh (*touch controls*) otomatis, serta dukungan *Add to Home Screen* dengan ikon dan tampilan layar penuh.

## Kontrol Permainan
### Eksplorasi
- **Gerak:** `A` / `D` atau `←` / `→`
- **Interaksi / Lanjut Dialog:** `E` / `Space` / Tap layar

### Duel
- **Gerak:** `A` / `D`
- **Tebas:** `J` / `Space`
- **Tangkis (Parry):** `K` / `Shift`
- **Dash:** `L` / `C`
- **Jurus Spesial (saat 100%):** `U` / `E`

## Menjalankan Secara Lokal
```bash
# Install dependensi
npm install

# Jalankan server development
npm run dev

# Cek TypeScript
npm run typecheck

# Build untuk produksi (output: dist/)
npm run build

# Build versi single-file offline (output: dist-offline/)
npm run build:offline
```

## Kredit
Dibuat oleh **Irvan Yunar**.
