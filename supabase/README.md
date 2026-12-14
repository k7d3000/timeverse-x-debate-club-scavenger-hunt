# Supabase Setup Guide — TIMEVERSE Scavenger Hunt

Use this folder to enable **real-time multi-device leaderboard sync** and **live organizer clue/code editing** across all phones at GUtech.

## 3-Step Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of [`schema.sql`](./schema.sql), and click **Run**.
3. Go to **Project Settings → API**, copy your **Project URL** and **anon public key**, and add them to:
   - Local development: `.env` (see `.env.example` at the repo root)
   - Production: Vercel → **Project Settings → Environment Variables**:
     - `VITE_SUPABASE_URL`
     - `VITE_SUPABASE_ANON_KEY`
     - `VITE_ADMIN_PIN` (optional custom organizer PIN)

Once deployed, the leaderboard automatically switches from **Local Live Sync** to **Supabase Realtime Sync**.
