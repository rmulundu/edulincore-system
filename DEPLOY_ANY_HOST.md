# EduLinCore — Universal Deployment Guide (Any Host)

This package contains everything needed to inspect, customize, and deploy **EduLinCore**:

- `project/` — Full-stack TypeScript source code (React + Vite frontend, Express API backend, Drizzle ORM schema & seed data).
- `database/edulincore_mysql_xampp.sql` — Complete 25-table **MySQL / MariaDB** schema + starter/demo accounts for **XAMPP** and PHP/MySQL hosts (such as `edulincore.site`).
- `database/config.php.example` — Ready-to-use PHP PDO MySQL connection template.
- `static-frontend/` — Pre-built production React frontend + Apache `.htaccess` SPA routing file.

---

## Option 1: XAMPP (Local PC) & PHP / MySQL Hosting (`edulincore.site`)

1. **Import the MySQL Database**
   - Start **Apache** and **MySQL** in XAMPP, then open `http://localhost/phpmyadmin`.
   - Click **Import** → select `database/edulincore_mysql_xampp.sql` → click **Go**.
   - On shared cPanel hosting where `CREATE DATABASE` is restricted, create/select your database first in phpMyAdmin and remove the `CREATE DATABASE` and `USE edulincore_db;` lines before importing.

2. **Connect PHP (`config.php.example`)**
   - Copy `database/config.php.example` to `config.php` and set your MySQL host, database name, user, and password.
   - Passwords in the SQL seed use standard bcrypt hashes (`password_verify()` in PHP 7/8 works directly).

3. **Upload Static Frontend (Optional for Apache / `public_html`)**
   - Copy the contents of `static-frontend/` (including the hidden `.htaccess` file) into `htdocs/edulincore/` (XAMPP) or `public_html/` (cPanel) to serve the compiled React UI on Apache with working portal URLs (`/school`, `/debs`, `/district-admin`, `/peo`, `/admin`, `/demo`).
   - Note: The bundled API routes (`/api/*`) in `project/src/` run on Node.js + PostgreSQL. On a PHP-only host, point your PHP endpoints to the imported MySQL database (`edulincore_db`), or host the Node.js backend separately (Options 2 or 3).

---

## Option 2: Any Node.js Host (Local PC, VPS, Render, Railway, cPanel Node.js)

1. Open `project/`, copy `.env.example` to `.env`, and set `DATABASE_URL` to any PostgreSQL database (for example a free **Neon** or **Supabase** database).
2. Run:
   ```bash
   npm install
   npm run db:push
   npm run build
   npm start
   ```
3. Set `PORT=3000` (or your host's port env var). Opening `/` automatically seeds initial schools, demo data, and the Super Admin account (`admin@edulincore.com` / `admin123`).

---

## Option 3: Vercel (Free Hobby Tier) + Free Neon PostgreSQL

1. Push `project/` to GitHub and import into Vercel (`vercel.json` and `api/index.ts` are pre-configured).
2. Connect **Neon** Postgres (free tier) and add `DATABASE_URL` in Vercel **Environment Variables**.
3. Run `npm run db:push` once from your computer against that `DATABASE_URL`.
4. Add your own free **Firebase** project credentials (`FIREBASE_PROJECT_ID` + `VITE_FIREBASE_*`) in Vercel Environment Variables and add your `*.vercel.app` domain under **Firebase Console → Authentication → Settings → Authorized domains**, then redeploy.

---

## Default Seed Accounts
- **Super Admin**: `admin@edulincore.com` / `admin123`
- **Demo Accounts** (`demo.peo@edulincore.com`, `demo.districtadmin@edulincore.com`, `demo.debs@edulincore.com`, `demo.head@edulincore.com`, `demo.it@edulincore.com`, `demo.teacher@edulincore.com`, `demo.parent@edulincore.com`): `demo123`
- **Live Sample Staff** (`peo@luapula.edu.zm`, `districtadmin@mansa.edu.zm`, `debs@mansa.edu.zm`, `head@mansasec.edu.zm`, `it@mansasec.edu.zm`, `teacher@mansasec.edu.zm`): `123456`
- **Sample Student IDs**: `2610001` (`CHALWE AGGNESS`), `2610002`, `2630001`
