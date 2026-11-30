# Emberlight Keep — Jaga Api Terakhir

[![make.fun](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/romafitos/emberlight-keep/rank.svg)](https://make.fun/c/best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/romafitos/emberlight-keep/reward.svg)](https://make.fun/c/best-survival-game-20261130-2200)

Terdampar di pulau berkabut. Satu api sinyal harus tetap menyala.

Siang hari kamu mengumpulkan kayu apung, ikan, dan beri. Malam hari,
radius cahaya api adalah satu-satunya tempat aman — serigala-kabut
mengitari tepi cahaya dan menyerang saat api melemah atau padam. Kayu
punya dua pemakaian yang saling berebut: bakar untuk cahaya, atau masak
ikan untuk mengisi lapar. Bertahan 3 malam sampai kapal penyelamat
melihat asap apimu.

## Cara main

- **WASD / panah** — bergerak (Shift lari, pakai stamina)
- **Klik** — jalan ke titik itu; tahan **E** dekat pohon/batu/semak/danau untuk mengumpulkan
- **F** — tambah kayu ke api (dekat api); api padam bisa dinyalakan lagi dengan 2 kayu
- **B** — buka crafting, lalu **1–7** atau klik resep: obor, dinding kayu, pagar duri, perangkap, ikan masak, lentera, lean-to
- **Q** — makan beri · **C** — makan ikan masak
- **R** — coba lagi setelah gugur atau diselamatkan

## Sistem

- **Api sinyal**: bahan bakar turun tiap detik (lebih cepat saat hujan hari ke-2); radius cahaya menyusut bersama bahan bakar.
- **Serigala-kabut**: mengorbit tepi cahaya, menyerang bila api lemah, padam, atau kamu keluar dari cahaya. Dinding menghalangi, pagar duri melukai, perangkap menjebak.
- **Hari & cuaca**: busur matahari-bulan di HUD; hujan hari ke-2; kabut tebal malam ke-3.
- **Menang**: selamat dari malam ke-3 → `RESCUED`. **Kalah**: HP habis (serangan serigala atau lapar).

## Teknologi

Vanilla JavaScript + Canvas 2D, tanpa library dan tanpa aset biner —
semua gambar, suara (WebAudio prosedural), dan pulau dibuat dari kode.
Dunia prosedural dari seed tetap (`?shot=` + `seed=` menghasilkan frame
yang sama setiap kali). Fixed timestep 60 Hz.

## Jalankan lokal

```bash
node serve.ts 8901
# buka http://127.0.0.1:8901/game/index.html
```

Screenshot deterministik: `?shot=day|night|craft|dawn&seed=7`.
Empat shot itu yang dikirim sebagai `screenshots/` (cover = siang).

Playtest headless (Playwright, skrip di luar repo ini) memainkan
kumpul → craft → malam → serigala → fajar lewat update loop yang sama
dengan game yang dimainkan manusia, jadi hasil tesnya adalah hasil game
yang sebenarnya.

## Struktur source

Satu file, satu sistem: `config` (tuning), `random` (seeded RNG + noise),
`world` (pulau prosedural), `daynight` (jam + cuaca), `player`,
`fire`, `mistwolves`, `crafting`, `inventory`, `building`, `input`,
`audio`, `hud`, `render` (cahaya = overlay gelap + lubang radial),
`shots`, `main` (loop + screen flow).
