# OFFLINE ARCADE

**Play Anywhere. No Wi-Fi Needed.**

An offline-first, mobile-first Progressive Web Application (PWA) bundling **41 playable mini-games** across 5 categories with local AI opponents, pass-and-play multiplayer, IndexedDB persistence, statistics, dark/light themes, synthesized Web Audio, and zero runtime external dependencies.

## Games Included (41)

- **Puzzle & Brain (12):** 2048, Sudoku, Water Sort, Cross Sums, Minesweeper, Block Burst, Wooden Blocks, Color Lines, Nuts & Bolts, Petdoku, Pointers, Number Match
- **Card Games (4):** Classic Solitaire, Spades, Hearts, Color Cards
- **Board & Strategy (11):** Chess, Checkers, Backgammon, Ludo, Mancala, Tic Tac Toe, Connect Four, Dots and Boxes, Ship Battle, Mystery Face, Dominoes
- **Arcade & Casual (9):** Snake, Fruit Merge, Number Merge, Sand Fall, Hoop Flyer, Soccer Pool, Pool, Darts, Archery
- **Memory & Word (5):** Memory Match, Sound Memory, Word Guess, Word Connect, Word Search

## Development

```bash
npm install
npm run dev          # local dev server
npm run typecheck    # TypeScript check
npm test             # Vitest unit & component tests
npm run build        # production PWA build -> dist/
npm run verify:games # verify all 41 game modules & unique SVG icons
npm run audit:offline # verify zero external URLs, CSP, manifest & SW precache
```

## Deploy to GitHub Pages

This repo includes `.github/workflows/deploy-pages.yml`, which automatically builds with `VITE_BASE=/<repo-name>/` and publishes `dist/` to GitHub Pages:

1. In GitHub, open **Settings → Pages**.
2. Under **Build and deployment → Source**, choose **GitHub Actions**.
3. Push to `main` (or run the workflow manually from **Actions**).

## Deploy to Netlify or Vercel

- **Build command:** `npm run build`
- **Publish / output directory:** `dist`
- No environment variables required (defaults to `VITE_BASE=/`).

## Install on Android (Chrome)

1. Open your deployed HTTPS URL in **Chrome for Android** while online.
2. Wait until the top header badge shows **Ready Offline**.
3. Tap **⋮ Menu → Install app** (or **Add to Home screen**).
4. Launch **OFFLINE ARCADE** from your home screen — all 41 games run fully offline in Airplane Mode.
