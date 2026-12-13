# Vercel Deployment Guide — TIMEVERSE Scavenger Hunt

This repository is pre-configured for automatic **Vercel** deployment via `vercel.json` at the repo root.

## Build Settings (Auto-Detected)
- **Framework Preset:** Vite
- **Build Command:** `npm run build`
- **Output Directory:** `dist`
- **Install Command:** `npm install`

## Environment Variables (Add in Vercel → Project Settings → Environment Variables)

| Variable | Required? | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Optional (for live multi-device sync) | Your Supabase Project URL (`https://<ref>.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Optional (for live multi-device sync) | Your Supabase public `anon` key |
| `VITE_ADMIN_PIN` | Optional (defaults to `2026`) | Organizer PIN for the GUtech Debate Club Admin Panel |

> **Tip:** Without the Supabase variables set, the deployed Vercel site still works immediately in **Local Live Mode**. As soon as you add the Supabase env vars and redeploy, every phone on campus syncs to the shared live leaderboard!
