# Christmas Bingo — Magic Colouring Edition

A kid-friendly, offline-capable Christmas Bingo web app built for iPad (portrait & landscape), phones, and desktop browsers — zero backend, zero login, zero database. Every browser gets its own randomized 5×5 bingo card automatically.

## Features

- **Custom Kawaii Colouring-Book Art (33 Inline SVGs):** Centre `FREE` Star plus all 32 Christmas pictures. Starts crisp black-and-white like a colouring book and bursts into vibrant kawaii colour with sparkles on tap.
- **3 Play Modes:**
  - **Card + Caller (Single iPad):** 5×5 board + built-in animated caller (side-by-side in landscape, compact top bar + full-screen drawer in portrait).
  - **Player Card Only (Multi-iPad / Verbal):** Full-screen randomized 5×5 card for each player's browser or iPad.
  - **Caller Only (Parent Device):** Full-screen "See & Hear" animated caller with voice announcements, auto-call timer (`Manual / 6s / 10s`), scrollable history strip, and an All-32 checklist view.
- **Victory Celebration:** Automatic win detection (`5 in a Row` or `Full Card`), winning-line highlight, and a pastel sky-blue `#1` podium trophy celebration featuring the player's chosen buddy (Bunny, Penguin, Bear, or Reindeer) with falling confetti and Web Audio fanfare.
- **Offline PWA & iPad Optimized:** Pre-caching Service Worker (`dist/sw.js`), `manifest.webmanifest`, static `apple-touch-icon.png` (180×180), Screen Wake Lock during play, and zero-scroll iPad portrait/landscape fit.

## Live Multi-iPad Family Room (Zero Backend!)

- **Dedicated Auto-Advancing Caller Link:** Open `https://whhsc5.github.io/Antigravity/?mode=caller` on a parent iPad, laptop, or TV browser.
  - Tap **Room XXXX (QR)** to display a scannable QR code & join link (`?room=XXXX`).
  - Pick an Auto-Call interval (`6s / 10s / 15s`) and tap **Call Next Picture** to start auto-advancing through all 32 pictures.
- **Kids' iPads:** Scan the QR code (or open `https://whhsc5.github.io/Antigravity/?room=XXXX`), pick a buddy & name, and tap **Start Game**.
- **Automatic Win Celebration Everywhere:** The moment any child gets Bingo, their iPad **and** the Caller screen automatically pause and pop up the `#1` podium trophy celebration with their name & buddy! Works across iPads over Wi-Fi via WebRTC P2P (`PeerJS`) and falls back cleanly to 100% offline play with no Wi-Fi.

## Local Development & Build

```bash
npm install
npm run dev
npm run build
npm run preview
```

## Deploy

### Option 1: GitHub Pages (Recommended — Zero Extra Tools)
This repository already includes `.github/workflows/deploy.yml`.
1. Commit and push to `main` on GitHub (`whhsc5/Antigravity`).
2. In GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Open `https://whhsc5.github.io/Antigravity/` on every iPad or browser!

### Option 2: Cloudflare Pages
```bash
npm run build
npx wrangler pages deploy dist
```
