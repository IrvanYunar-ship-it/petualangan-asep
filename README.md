# Petualangan Asep — Mahkota yang Tak Pernah Kumiliki

Game cerita & duel 2D *pixel-art* berbasis web (TypeScript + HTML5 Canvas + Vite) tentang seorang pengawal istana di malam pertunangan Putri Surni.

## Fitur Utama
- **Eksplorasi & Cerita Interaktif:** Jelajahi Alun-Alun Kerajaan, Taman Istana, Koridor Istana, hingga Balairung Tahta dengan sistem dialog *Visual Novel* berpotret HD, efek ketik, dan pilihan cerita.
- **Sistem Duel Real-Time (Hingga 3 Fase):** Pertarungan klimaks melawan Brama dengan mekanik 3-hit combo, tangkis (*parry*), *riposte*, dash, Battle Cut-In, serta Jurus Tekad.
- **2 Sad Ending, 5 CG Sinematik, & Galeri Tokoh:** Dua jalur akhir cerita (*Ending A* & *Ending B*) lengkap dengan ilustrasi CG layar penuh, *Cinematic Creator Crawl*, pelacak ending terbuka, serta galeri ekspresi karakter.
- **Audio & Dukungan Desktop / Mobile (PWA):** 10 track BGM MP3 + SFX Web Audio, kontrol keyboard dan tombol sentuh (*touch controls*) otomatis dalam mode *landscape*, serta dukungan *Add to Home Screen* (PWA).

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

## Dokumentasi Terkait
- [AGENTS.md](AGENTS.md) — Aturan kerja workspace: konfirmasi/build, koordinasi multi-sesi, standar aset sprite.
- [PLAN.md](PLAN.md) — Rencana task aktif (kontrak tahap); [BACKLOG.md](BACKLOG.md) untuk item tertunda.
- [CHARACTER_BIBLE.md](CHARACTER_BIBLE.md) — Acuan visual karakter, daftar portrait, dan CG / Battle Cut-In.
- [ASSET_PROMPTS.md](ASSET_PROMPTS.md) — Prompt generate ulang CG / cut-in.

## Kredit
Dibuat oleh **Irvan Yunar**.
