# EduLinCore — Free GitHub + Vercel + Cloud Database Deployment Guide

This guide connects your codebase to **GitHub**, attaches **free Cloud PostgreSQL Storage**, and deploys live to your Vercel project:
`https://vercel.com/rmulundu/edulincore-system/HS1vmrx76hCPUTjJoqeu3VH5Ykdv`

Everything in the codebase is pre-configured (`vercel.json`, `api/index.ts`, `scripts/vercel-db-sync.mjs`, `src/db/index.ts`) so **tables are created and seeded automatically** on Vercel.

---

## Step 1: Push the Source Folder to GitHub (Free)

1. Download the bundle and extract it.
2. Open the **`3_SOURCE_REACT_NODE_APP`** folder in **VS Code**.
3. Create a free repository on **github.com** (for example: `edulincore-system`).
4. In the VS Code terminal inside `3_SOURCE_REACT_NODE_APP`, run:
   ```bash
   git init
   git add .
   git commit -m "Deploy EduLinCore for Vercel + Cloud Storage"
   git branch -M main
   git remote add origin https://github.com/<YOUR_GITHUB_USERNAME>/edulincore-system.git
   git push -u origin main
   ```

---

## Step 2: Connect GitHub Repo to Your Vercel Project (Free Hobby Plan)

1. Open your Vercel project:
   **https://vercel.com/rmulundu/edulincore-system**
2. Go to **Settings → Git** and connect your GitHub repository (`edulincore-system`, branch `main`).
3. Keep the default build settings (`vercel.json` automatically runs `npm run vercel-build` and outputs `dist`).

---

## Step 3: Attach Free Cloud Database Storage (Neon / Supabase Postgres)

1. Inside your Vercel project dashboard, click the **Storage** tab.
2. Click **Create Database** (or **Browse Marketplace**).
3. Select **Neon Serverless Postgres** (Free Plan) or **Supabase** (Free Plan) and connect it to `edulincore-system` (**All Environments**: Production, Preview, Development).
4. Vercel automatically adds `DATABASE_URL` and `POSTGRES_URL` to your project environment variables.

---

## Step 4: Deploy & Verify (No Firebase Domain Whitelist Needed)

Portal logins (`Super Admin`, `PEO`, `District Admin`, `DEBS`, `Headteacher`, `School IT`, `Teacher`, `Parent`, `Student`, and `Live Demo`) now issue signed server Bearer tokens directly after password verification—so **`Firebase: Error (auth/unauthorized-domain)` will not occur** on Vercel (`*.vercel.app`) or custom domains like `edulincore.site`.

1. In Vercel, go to **Deployments → Redeploy** (or push any new commit to GitHub).
2. During the build, `scripts/vercel-db-sync.mjs` automatically creates all **25 PostgreSQL tables** in your free cloud storage.
3. Once deployment finishes, verify:
   - App: `https://<your-project>.vercel.app/`
   - Cloud DB check: `https://<your-project>.vercel.app/api/health/db` (should return `"database": "connected"` and `"tableCount": 25`).
   - Super Admin login: `admin@edulincore.com` / `admin123` (change password after first sign-in).

