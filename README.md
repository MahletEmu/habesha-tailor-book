# የሀበሻ ልብስ ስፌት ቤት አስተዳደር (Habesha Tailor Shop Management System)

A full-stack Tailor Shop Management System built exclusively for **Ethiopian Habesha traditional clothing tailoring workshops (የሀበሻ ልብስ ስፌት ቤቶች)**. It provides 100% Amharic localization, Ethiopian calendar (`የኢትዮጵያ ዘመን አቆጣጠር`) due-date tracking and monthly reporting, dynamic garment measurement selectors (`20 cm – 120 cm`), *Tibeb* design photo uploads, full order & customer editing, and automated monthly profit/loss calculations.

---

## Tech Stack
- **Frontend:** React (`.jsx` + Vite), Tailwind CSS, native `fetch()`, inline `<svg>` icons, Google Fonts (`Noto Sans Ethiopic`)
- **Backend:** Node.js, Express.js (`routes/`, `controllers/`, `config/`), `multer` for design photo uploads (`/uploads`)
- **Database:** MySQL / MariaDB (`mysql2/promise` connection pool with SQL transactions & automatic table initialization on startup)

---

## Core Features
- **መነሻ (Dashboard):** Shop summary (`በመሰፋት ላይ ያሉ ትዕዛዞች`, `ዛሬ/በቅርቡ የሚረከቡ`), urgent 48-hour deadline reminders (`የቀጠሮ ማስታወሻ`), and category quick-cards.
- **አዲስ ትዕዛዝ እና ልኬት (New Order & Measurements):** Phone-based returning customer auto-fill, `20–120 ሴ.ሜ` dropdowns tailored for *Habesha Kemis* (`የሴት ሀበሻ ቀሚስ`) and Men's Suit (`የወንድ ሀገር ልብስ - ሸሚዝ እና ሱሪ`), camera/gallery *Tibeb* photo upload, Ethiopian Calendar due-date picker, live remaining balance, and strict Amharic input validation.
- **ትዕዛዞች እና ደንበኞች (Orders Directory & Editor):** Live search by customer name or phone, status filter pills, full customer/order/photo editing (`PUT /api/orders/:id`), and full-payment enforcement before marking an order as `ተረክቧል` (displaying `ተከፍሏል` once paid in full).
- **ወርሃዊ ሂሳብ እና ትርፍ (Monthly Finance & Net Profit):** Ethiopian month & year selector, monthly staff payroll entry (`monthly_payrolls`), collected vs. uncollected revenue breakdown, and automatic `የተጣራ ትርፍ / የተጣራ ኪሳራ` calculation.

---

## Local Setup & Installation

### 1. MySQL Database Setup
1. Ensure a local MySQL or MariaDB server is running on port `3306`.
2. You can initialize the database automatically by starting the backend server (`server.js` runs `initDatabase()` automatically), or initialize/migrate manually:
   ```bash
   cd backend
   npm install
   npm run db:init
   ```
   *(Optionally, [`backend/schema.sql`](backend/schema.sql) is also included for manual local import via `mysql -u root < backend/schema.sql`.)*

### 2. Backend Setup (`backend/`)
1. Copy [`backend/.env.example`](backend/.env.example) to `backend/.env` and verify your local credentials:
   ```env
   PORT=5000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=habesha_tailor_db
   DB_SSL=false
   DEFAULT_OWNER_ID=1
   FRONTEND_URL=http://localhost:5173
   ```
2. Install dependencies and start the API server:
   ```bash
   cd backend
   npm install
   npm run dev
   ```
   The API listens on `http://localhost:5000` (health check at `GET /api/health`) and serves uploaded photos at `/uploads`.

### 3. Frontend Setup (`frontend/`)
1. Optionally copy [`frontend/.env.example`](frontend/.env.example) to `frontend/.env` (`VITE_API_URL=http://localhost:5000/api` is also the default fallback).
2. Install dependencies and start the Vite dev server:
   ```bash
   cd frontend
   npm install
   npm run dev
   ```
3. Open `http://localhost:5173` in your browser.

---

## Cloud Deployment (Aiven MySQL + Render + Vercel)

### 1. Database — Aiven MySQL
1. Create a managed MySQL service in Aiven and note your connection details (`Host`, `Port`, `User`, `Password`, and database name `defaultdb`).
2. **No manual SQL import is required:** when the backend starts, [`backend/scripts/initDb.js`](backend/scripts/initDb.js) automatically creates `owners`, `customers`, `orders`, and `monthly_payrolls` (`utf8mb4_unicode_ci`) directly inside `DB_NAME` and seeds the default shop owner (`id = 1`).

### 2. Backend — Render (Web Service)
1. Create a new **Web Service** pointing to your repository with:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install`
   - **Start Command:** `npm start`
2. Configure these **Environment Variables** in Render:
   - `DB_HOST`: `<your-aiven-host>`
   - `DB_PORT`: `<your-aiven-port>`
   - `DB_USER`: `<your-aiven-user>`
   - `DB_PASSWORD`: `<your-aiven-password>`
   - `DB_NAME`: `defaultdb`
   - `DB_SSL`: `true`
   - `DEFAULT_OWNER_ID`: `1`
   - `FRONTEND_URL`: `https://<your-vercel-app>.vercel.app` *(exact origin without trailing slash)*

> **Note:** On Render free-tier instances, the local filesystem (`backend/uploads/`) is ephemeral across restarts/redeploys. Attach a persistent disk mounted at `uploads` if long-term local photo persistence is needed.

### 3. Frontend — Vercel
1. Import the repository in Vercel with:
   - **Root Directory:** `frontend`
   - **Framework Preset:** `Vite`
   - **Build Command:** `npm run build`
   - **Output Directory:** `dist`
2. Add the environment variable in Vercel:
   - `VITE_API_URL`: `https://<your-render-service>.onrender.com/api`
3. Deploy, then copy your live Vercel URL back into Render's `FRONTEND_URL` variable so CORS allows requests from your deployed frontend.
