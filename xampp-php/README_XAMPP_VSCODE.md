# EduLinCore — VS Code + XAMPP (PHP + MySQL) Setup Guide

Your downloaded bundle is separated into **3 clean folders** so you can open it directly in **VS Code**, manage your **PHP + Apache** site in XAMPP, and keep clean **phpMyAdmin MySQL backups** for both local XAMPP and your live PHP server (`edulincore.site`, PHP · `139.84.229.172`).

---

## Folder Structure (Open in VS Code)

1. `1_XAMPP_PHP_WEBAPP/`
   - Compiled frontend (`index.html`, `assets/`)
   - `.htaccess` (blocks direct access to `config/` & `.sql` files, maps `/api/health` and `/api/login`, routes SPA paths)
   - `config/database.php` (PDO MySQL connection for `edulincore_db`)
   - `config/env.local.example.php` (copy to `config/env.local.php` on live `edulincore.site`)
   - `api/health.php` and `api/login.php` (prepared PDO + `password_verify()` authentication)

2. `2_MYSQL_DATABASE_BACKUP/`
   - `edulincore_db_full_backup.sql` — Complete 1-click phpMyAdmin restore (`CREATE DATABASE edulincore_db` + all 25 tables + starter & demo data)
   - `01_edulincore_db_tables_only.sql` — Schema-only backup (explicit `edulincore_db`, `FOREIGN_KEY_CHECKS = 0`, reverse child-to-parent drops, parent-to-child table creation)
   - `02_edulincore_db_seed_data.sql` — Data-only backup (`INSERT IGNORE` in parent-to-child order; import after `01_edulincore_db_tables_only.sql`)

3. `3_SOURCE_REACT_NODE_APP/`
   - Full TypeScript + React + Drizzle source code for editing in VS Code.

---

## Step 1: Import `edulincore_db` in XAMPP phpMyAdmin

1. Start **Apache** and **MySQL** in the **XAMPP Control Panel**.
2. Open **http://localhost/phpmyadmin**.
3. Click the **Import** tab at the top (no need to manually create the database first—all files declare `` `edulincore_db` `` and `USE edulincore_db;`).
4. Choose **either**:
   - **Option A (Fastest Full Restore):** Import `2_MYSQL_DATABASE_BACKUP/edulincore_db_full_backup.sql`
   - **Option B (Separated Schema + Data):** First import `01_edulincore_db_tables_only.sql`, then import `02_edulincore_db_seed_data.sql`.
5. Verify **25 tables** appear under `edulincore_db` in the left sidebar.

---

## Step 2: Run the PHP Webapp in XAMPP

1. Copy the contents of `1_XAMPP_PHP_WEBAPP/` into:
   - Windows XAMPP: `C:\xampp\htdocs\edulincore\`
   - macOS XAMPP: `/Applications/XAMPP/xamppfiles/htdocs/edulincore/`
   - Linux LAMPP: `/opt/lampp/htdocs/edulincore/`
2. Open the parent folder in **VS Code** (`File -> Open Folder...`).
3. Test the PHP + MySQL connection in your browser:
   - `http://localhost/edulincore/api/health.php`
   - You should see JSON showing `"status": "ok"`, `"database": "edulincore_db"`, and `"tableCount": 25`.
4. Open the web app at `http://localhost/edulincore/`.

---

## Step 3: Going Live on `edulincore.site` (PHP Hosting)

1. In your hosting control panel (cPanel / CyberPanel / Plesk phpMyAdmin), import `edulincore_db_full_backup.sql` (or create your host DB and import `01_` then `02_` inside it).
2. In `1_XAMPP_PHP_WEBAPP/config/`, copy `env.local.example.php` to `env.local.php` and enter your live MySQL database name, username, and password (or set `EDULIN_DB_*` environment variables on the server).
3. Upload the contents of `1_XAMPP_PHP_WEBAPP/` to `public_html/` on `139.84.229.172`.
4. Ensure `.htaccess` is uploaded and Apache `mod_rewrite` + `mod_headers` are enabled.

---

## Starter Credentials (Change Immediately After Login)

| Role | Login Email / ID | Default Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@edulincore.com` | `admin123` |
| **PEO (Luapula)** | `peo@luapula.edu.zm` | `123456` |
| **District Admin (Mansa)** | `districtadmin@mansa.edu.zm` | `123456` |
| **DEBS (Mansa)** | `debs@mansa.edu.zm` | `123456` |
| **Headteacher (Mansa Sec)** | `head@mansasec.edu.zm` | `123456` |
| **School IT (Mansa Sec)** | `it@mansasec.edu.zm` | `123456` |
| **Teacher (Mansa Sec)** | `teacher@mansasec.edu.zm` | `123456` |
| **Parent (Mansa Sec)** | `parent@mansasec.edu.zm` | `123456` |
| **Student (Mansa Sec)** | `2610001` (Student ID) | *(ID lookup in school)* |
