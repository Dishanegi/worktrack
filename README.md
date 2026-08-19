# ✦ WorkTrack — Personal Progress Journal

A full-stack Next.js app for tracking your work, mood, deadlines, and milestones — with **daily email reminders** if you forget to log.

**Stack:** Next.js 14 · Supabase · Resend · Vercel (all free tiers)

---

## 🚀 Deploy in ~15 minutes

### Step 1 — Set up Supabase (free)

1. Go to [supabase.com](https://supabase.com) → Create new project
2. Go to **SQL Editor** → **New query** → paste the contents of `supabase/schema.sql` → Run
3. Go to **Settings → API** and copy:
   - `Project URL` → `NEXT_PUBLIC_SUPABASE_URL`
   - `anon public` key → `NEXT_PUBLIC_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
4. Go to **Authentication → URL Configuration** and add your Vercel URL (after step 3) to **Redirect URLs**: `https://your-app.vercel.app/auth/callback`

### Step 2 — Set up Resend (free)

1. Go to [resend.com](https://resend.com) → Sign up free
2. Go to **API Keys** → Create key → copy it → `RESEND_API_KEY`
3. For `RESEND_FROM_EMAIL`: use `WorkTrack <onboarding@resend.dev>` for testing,
   or verify your own domain for production

### Step 3 — Deploy to Vercel (free)

1. Push this folder to a GitHub repo
2. Go to [vercel.com](https://vercel.com) → Import your repo
3. In **Environment Variables**, add all variables from `.env.example`:

   | Variable | Value |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | From Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | From Supabase |
   | `SUPABASE_SERVICE_ROLE_KEY` | From Supabase |
   | `RESEND_API_KEY` | From Resend |
   | `RESEND_FROM_EMAIL` | `WorkTrack <onboarding@resend.dev>` |
   | `CRON_SECRET` | Any random string (e.g. `openssl rand -hex 32`) |
   | `NEXT_PUBLIC_APP_URL` | Your Vercel URL |

4. Click **Deploy** ✓

### Step 4 — Sign in

1. Open your app URL
2. Enter your email → you'll get a magic link → click it → you're in!
3. Go to **Settings** → enable reminders → set your reminder time

---

## 📧 How email reminders work

A **Vercel Cron Job** runs every day at 6pm UTC (`vercel.json`). It:
1. Checks all users with reminders enabled
2. Skips anyone who already logged today
3. Sends a beautiful reminder email via Resend to everyone else

You can change the cron time in `vercel.json`:
```json
{ "crons": [{ "path": "/api/cron", "schedule": "0 13 * * *" }] }
```
(This is 1pm UTC = 6:30pm IST — adjust to your timezone!)

**IST timings:**
- `0 12 * * *` = 5:30pm IST
- `0 13 * * *` = 6:30pm IST  
- `0 14 * * *` = 7:30pm IST

---

## 🗂 Project Structure

```
worktrack/
├── app/
│   ├── (app)/          # Protected pages (dashboard, projects, log, etc.)
│   ├── api/cron/       # Email reminder cron endpoint
│   ├── auth/callback/  # Supabase magic link handler
│   └── login/          # Login page
├── lib/
│   ├── supabase/       # Supabase client setup
│   ├── email.js        # Email HTML template
│   └── utils.js        # Shared helpers
├── supabase/
│   └── schema.sql      # Run this in Supabase SQL editor
├── vercel.json         # Cron job schedule
└── .env.example        # Copy to .env.local for local dev
```

---

## 💻 Run locally

```bash
cp .env.example .env.local
# Fill in your env vars
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

---

## ✨ Features

- 🏠 **Dashboard** — stats, active projects, mood chart, deadlines
- 📁 **Projects** — with color, priority, deadline, progress tracking
- 📝 **Log Update** — daily entry with mood picker & progress slider
- 🎯 **Milestones** — key checkpoints per project
- 🕐 **History** — full log timeline, filterable by project
- ⚙️ **Settings** — reminder time, email, profile name
- 📧 **Email reminders** — daily nudge if you forget to log
- 🔐 **Magic link auth** — no passwords, just email
- 📦 **Data export** — download everything as JSON
