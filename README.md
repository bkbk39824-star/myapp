# EduClubs — الأندية التربوية والأنشطة / Clubs éducatifs & activités

منصة احترافية لتدبير **الأندية التربوية** و**البرنامج السنوي العام للأنشطة** و**تقارير الأنشطة** و**لوحة القيادة والإحصائيات** بالمؤسسات التعليمية المغربية.
Plateforme de gestion des **clubs éducatifs**, du **programme annuel d'activités**, des **rapports d'activité** et du **tableau de bord statistique** pour les établissements scolaires marocains.

Bilingual interface (العربية RTL / Français LTR), responsive desktop/tablet/mobile.

---

## Modules (only these four)

| Module | Features |
| --- | --- |
| **1. الأندية التربوية / Clubs** | Name, description, educational objectives, coordinator (teacher), members with levels and roles, target educational levels, logo/emoji + color, club-specific activities, creation date, status. Create / edit / archive / restore / view. |
| **2. البرنامج السنوي / Programme annuel** | Title, description, objectives, category, responsible club, coordinator, target audience, planned date & time, location, required resources, status (planned, in progress, completed, postponed, cancelled). List with search + filters, **calendar view**, **monthly view**, **annual program view**, printable program, details page. |
| **3. تقارير الأنشطة / Rapports** | Dedicated report per completed activity: activity information, date, location, objectives, implementation steps, participants, activities carried out, results, difficulties, recommendations, **photo gallery**, **documents/attachments**. Create/edit, **save draft**, submit, **print / export PDF** (print-optimised official layout). Completed activities without a submitted report appear as **awaiting report**. |
| **4. لوحة القيادة / Tableau de bord** | Active clubs, planned activities, completed, upcoming, awaiting reports, recent reports, participants, monthly + annual statistics with charts (bar, donut, horizontal bars), per-club and per-category breakdowns. |

No student records, attendance, fees, accounting, grades or HR — deliberately out of scope.

---

## Tech stack

- **Client**: React 19 + Vite (JSX), hash-based router, custom CSS design system with RTL/LTR support, hand-built SVG charts (no chart dependency).
- **Server**: Node.js + Express 5. Serves the built client (`dist`) and the JSON REST API on `0.0.0.0:$PORT`.
- **Persistence**: JSON document store (`data/db.json`, override with `DATA_DIR`/`DATA_FILE`) with referential integrity checks in the API layer (clubs → activities → reports).
- **Uploads**: stored under `data/uploads`, served from `/uploads/*`; validated MIME type and size limits.
- **Auth**: session cookie (HttpOnly, SameSite=Lax) + `scrypt` password hashing, login rate limiting, role-based authorisation (`admin` / `coordinator`).

> Supabase was requested “if available”. This project has no Supabase project configured, so the app ships with the repository's own Express + JSON store and local file storage, keeping every workflow functional. To move to Supabase later: create a project, add `SUPABASE_URL`, `SUPABASE_ANON_KEY` (and a server-only `SUPABASE_SERVICE_ROLE_KEY`) in **Settings → Environment variables**, then port `server/store.js` reads/writes to Supabase tables and `POST /api/uploads` to Supabase Storage. Nothing else in the API surface needs to change.

---

## Getting started

```bash
npm install
npm run dev      # Vite dev server (client) — API on npm start
npm start        # production server: serves dist/ + API on $PORT (default 3000)
npm test         # API test suite (node:test)
npm run build    # client production build
```

For local full-stack development, build once (`npm run build`) and run `npm start`, or run `npm run dev` alongside `node server/index.js` (Vite proxies `/api`).

### Demo accounts

| Role | Email | Password |
| --- | --- | --- |
| مدير / Administrateur | `admin@educlubs.ma` | `Admin@2026` |
| منسق / Coordinateur | `coord@educlubs.ma` | `Coord@2026` |

Seed data (clubs, annual activities, reports) is generated relative to today's date so the dashboard always shows meaningful upcoming, completed and awaiting-report items.

**Change these credentials before any real deployment** (edit `server/seed.js`, or manage users in `data/db.json`).

---

## API overview

```
POST   /api/auth/login            { email, password }  -> session cookie
POST   /api/auth/logout
GET    /api/auth/me
GET    /api/meta                  reference data (clubs, categories, levels, statuses, years)
GET    /api/dashboard?year=

GET    /api/clubs                 ?status=&category=&search=
POST   /api/clubs                 (admin)
GET    /api/clubs/:id             detail + activities + reports + members
PATCH  /api/clubs/:id             edit / archive / restore
DELETE /api/clubs/:id             only when the club has no activities

GET    /api/activities            ?year=&month=&clubId=&status=&category=&scope=&search=
POST   /api/activities
GET    /api/activities/:id
PATCH  /api/activities/:id
DELETE /api/activities/:id

GET    /api/reports               ?status=&search=
POST   /api/reports               { activityId, ... } (one report per activity)
GET    /api/reports/:id
PATCH  /api/reports/:id           edit or submit (draft -> submitted)
DELETE /api/reports/:id

POST   /api/uploads               { name, mime, data } -> { url, name, size, kind }
GET    /uploads/:file
```

Validation errors return `{ error, code: "validation", fields: {...} }`; authorisation errors return `403 forbidden`; incomplete report submission returns `code: "report_incomplete"` with the missing fields.

---

## Project structure

```
server/
  index.js        entry point (PORT, 0.0.0.0)
  app.js          Express app: auth, clubs, activities, reports, uploads, dashboard
  auth.js         scrypt hashing, session cookies, rate limiting
  store.js        JSON persistence
  seed.js         bilingual demo data
src/
  App.jsx         routes + session gate
  i18n.js         AR/FR dictionary, RTL/LTR, date & month formatting
  api.js          fetch wrapper, useApi hook
  session.jsx     auth + reference data context
  router.js       hash router
  utils.js        date/content/upload helpers
  components/     ui.jsx, charts.jsx, Layout.jsx
  pages/          Login, Dashboard, Clubs, ClubDetail, ClubForm,
                  Activities, ActivityCalendar, ActivitiesProgram,
                  ActivityDetail, ActivityForm, Reports, ReportForm, ReportDetail
tests/api.test.js API workflow tests
```

---

## Notes on print / PDF

`تقرير / Rapport` detail page is print-optimised (`@media print`): the sidebar, toolbars and buttons are hidden, A4 page margins applied, gallery and attachments rendered. Use **Imprimer** for paper, or **Exporter en PDF** and choose “Save as PDF” in the browser print dialog — no server-side PDF dependency required.
