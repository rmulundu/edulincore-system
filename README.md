# EduLinCore — Student Results Management System

**EduLinCore** is a multi-tenant Student Results Management System built for Zambian primary and secondary schools. It unifies six dedicated portals over a PostgreSQL relational database (Cloud SQL) and Firebase Authentication:

1. **System Admin** (`/auth/admin_login`) — Onboard partner schools, manage pricing plans, issue invoices, verify payment proofs, and provision Headteachers & School IT Officers.
2. **Headteacher** — School-wide enrollment and staff overview, academic readiness metrics, and subscription payment submissions.
3. **School IT Officer** — Configure grade levels, class streams, subjects, register teachers/students/parents, link guardians to students, promote cohorts across years, and generate report cards, master score sheets, and Boys vs. Girls class analysis.
4. **Teacher** — Enter Primary and Secondary assessment marks (Test 1, Test 2, End of Term, Absent `X` handling), inspect subject progress sheets, and view class analysis.
5. **Student** — Self-service sign-in via Student ID number (`MSS-2026-001`) to view term marks, class position, Best-6 aggregate, and download/print official report cards.
6. **Parent / Guardian** — Monitor linked children's academic performance across terms and download official report cards.

## Project Structure

- `server.ts` — Express server + Vite dev/production host on port `3000`
- `src/db/` — Drizzle PostgreSQL schema (`schema.ts`), Cloud SQL pool (`index.ts`), and automatic demo seeder (`seed.ts`)
- `src/lib/` — Firebase client/admin init, API client, and Zambian grading calculations (`grading.ts`)
- `src/services/` — Shared academic aggregation & ranking engine (`reportService.ts`)
- `src/routes/` — Modular Express API routers (`publicRoutes`, `authRoutes`, `adminRoutes`, `headteacherRoutes`, `itRoutes`, `teacherRoutes`, `studentRoutes`, `parentRoutes`)
- `src/pages/` — Modular frontend views organized by portal (`auth/`, `admin/`, `headteacher/`, `it/`, `teacher/`, `student/`, `parent/`)
- `src/components/` — Reusable UI shell (`PortalShell.tsx`) and official printable/PDF report card (`PrintableReportCard.tsx`)

## Seeded Demo Accounts (School: `Mansa Secondary School`)

- **System Admin**: `admin@edulincore.com` / `admin123`
- **Headteacher**: `head@mansa.edu.zm` / `123456`
- **School IT Officer**: `it@mansa.edu.zm` / `123456`
- **Teacher**: `teacher@mansa.edu.zm` / `123456`
- **Parent / Guardian**: `parent@mansa.edu.zm` / `123456`
- **Student (No Password Required)**: `MSS-2026-001`

## Pushing to GitHub & Custom Domain Deployment

1. Export/download this workspace or initialize Git locally (`git init`, `git add .`, `git commit -m "EduLinCore full-stack release"`), then push to `https://github.com/rmulundu/edulincore.git`.
2. When deploying to any Node.js hosting provider or custom domain (Cloud Run, Render, Railway, VPS):
   - Set environment variables from `.env.example` (`SQL_HOST`, `SQL_DB_NAME`, `SQL_USER`, `SQL_PASSWORD`, `SQL_ADMIN_USER`, `SQL_ADMIN_PASSWORD`, `APP_URL`).
   - Run `npm run build` and start with `npm start` (`NODE_ENV=production node server.ts`).
   - Point your custom domain DNS (`A` / `CNAME`) to your host and add the custom domain to Firebase Authentication authorized domains.
