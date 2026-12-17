# BuildTrack — Home Construction Expense Tracker

Lightweight, mobile-first PWA for tracking daily house construction expenses across phases (Foundation, Pillar, Ground Floor, First Floor, Wall, etc.) and tags (Cement, Steel, Sand, Labor, etc.) with multi-user sync on **Vercel + Supabase (Free Tier)**.

## Stack
- **Frontend**: React + Vite + TypeScript + Tailwind CSS + PWA (`vite-plugin-pwa`)
- **Package Manager**: Bun (`bun`)
- **Backend & Auth**: Supabase (Postgres + Auth + Row-Level Security)
- **Hosting**: Vercel

---

## 1. Local Setup (with Bun)

```bash
bun install
cp .env.example .env.local
```

Add your Supabase keys to `.env.local`:
```env
VITE_SUPABASE_URL=https://YOUR_PROJECT_ID.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
```

Run locally:
```bash
bun dev
```

---

## 2. Supabase Free-Tier Setup

1. Create a free project at [supabase.com](https://supabase.com).
2. Open **SQL Editor → New Query**, paste the contents of `supabase/schema.sql`, and click **Run**.
   - This creates `projects`, `project_members`, `phases`, `tags`, `expenses`, `expense_tags`, RLS policies, and the `create_house_project` / `claim_project_invites` functions.
3. In **Authentication → Providers → Email**:
   - Keep Email enabled. (Optional: disable *Confirm email* during testing if you want instant sign-in without email verification.)
4. Copy **Project URL** and the **Publishable key** (`sb_publishable_...`) from **Project Settings → API Keys**. *(Never put the Secret key in frontend env vars.)*

---

## 3. Deploy to Vercel (Free Tier)

1. Push this repo to GitHub/GitLab/Bitbucket.
2. Import the repository in [vercel.com](https://vercel.com).
3. `vercel.json` is already configured to use `bun install` and `bun run build`.
4. Add Environment Variables in Vercel Project Settings:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_PUBLISHABLE_KEY`
5. Deploy! On your phone, open the Vercel URL and tap **Add to Home Screen** to install it like a native app.
