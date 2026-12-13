# TIMEVERSE Scavenger Hunt · A GUtech Debate Club Original

An interactive, poster-faithful campus + mobile web scavenger hunt built for **TIMEVERSE** (*"One Day. Three Eras."* — **Wed 16 Dec · 3 PM – 9 PM · GUtech**), crafted by the **GUtech Debate Club**.

## Features

- **Retro `TimeVision` CRT TV Intro** — Interactive walnut CRT television with working rotary channel dial, ticking VHS timecode, and channel-warp transition (skippable & replayable anytime).
- **3-Era Poster Aesthetic & Temporal Warp Transitions** — Faithful visual design across **ERA 01: PAST** (pixel gold + chromatic aberration), **ERA 02: PRESENT** (hot pink neon glow), and **ERA 03: FUTURE** (outlined electric cyan).
- **Hybrid Campus + Phone Scavenger Hunt** — 6 missions across Past, Present & Future:
  - 3 physical campus booth code checkpoints (supports manual code entry **and** direct QR check-in links like `?code=REWIND`).
  - 3 custom interactive era mini-games:
    1. **TimeVision VHS Signal Lock** (analog frequency tuner + SpaceToon / 90s nostalgia cartridge lock)
    2. **Buzzer Battle: Rhetoric Reflex** (timed Debate Club logical fallacy & rebuttal challenge)
    3. **Chronos Portal Override** (holographic 3-ring orbital alignment + quantum sequence matrix)
- **Verifiable Digital Victory Pass** — Generates a unique `TV-DC-XXXX` pass code with final score & completion time to show Debate Club staff at the finish booth.
- **Live Multi-Device Leaderboard & Organizer Admin Panel** — PIN-protected (`2026` by default) console to verify Victory Passes, mark prizes claimed, edit clues/codes live, copy booth QR links, and export CSV results.
- **TimeVerse Event Showcase & Sponsors Board** — Poster-faithful **PLAY THROUGH TIME** gaming lineup, Snoonu ticket guide, and official event sponsors.

## Quick Start

```bash
npm install
npm run dev
```

## Enabling Live Multi-Device Sync (Supabase)

The app works immediately out of the box in **Local Live Mode** (syncs across browser tabs with realistic demo squads). To enable live multi-phone sync across campus:

1. Create a free project at [supabase.com](https://supabase.com).
2. Run [`supabase/schema.sql`](./supabase/schema.sql) in the Supabase SQL Editor.
3. Copy `.env.example` to `.env` and fill in:
   ```env
   VITE_SUPABASE_URL=your-project-url
   VITE_SUPABASE_ANON_KEY=your-anon-key
   VITE_ADMIN_PIN=2026
   ```
4. Deploy to Vercel, Netlify, or GitHub Pages.

## Customizing Clues & Booth Codes

Edit [`src/data/huntConfig.ts`](./src/data/huntConfig.ts) **or** update them live anytime inside the **Admin** tab (`PIN: 2026`).
