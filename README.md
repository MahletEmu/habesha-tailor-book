# የሀበሻ ልብስ ስፌት ቤት አስተዳደር (Habesha Tailor Shop Management System)

A specialized full-stack Tailor Shop Management System built exclusively for Ethiopian Habesha traditional clothing tailoring shops (`የሀበሻ ልብስ ስፌት ቤቶች`).

## Tech Stack
- **Frontend:** React (`.jsx` + Vite), Tailwind CSS, native `fetch()`, inline `<svg>` icons, Google Fonts `Noto Sans Ethiopic`
- **Backend:** Node.js, Express.js (`routes/`, `controllers/`, `config/`), `multer` (`/uploads`)
- **Database:** MySQL (`mysql2/promise` connection pool with SQL transactions)

---

## 1. MySQL Database Setup
1. Ensure your local MySQL server is running.
2. Run the schema file [`backend/schema.sql`](backend/schema.sql) to create `habesha_tailor_db`, all 4 tables (`owners`, `customers`, `orders`, `monthly_payrolls`), and the default seeded shop owner (`id = 1`):

```sql
SOURCE backend/schema.sql;
```

Or run the included initializer script after installing backend dependencies:
```powershell
cd backend
npm install
npm run db:init
```

---

## 2. Backend Setup (`backend/`)
1. Copy `backend\.env.example` to `backend\.env` (a default `.env` is already created matching your local defaults):
   - `PORT=5000`
   - `DB_HOST=localhost`
   - `DB_PORT=3306`
   - `DB_USER=root`
   - `DB_PASSWORD=`
   - `DB_NAME=habesha_tailor_db`
   - `DEFAULT_OWNER_ID=1`
2. Install dependencies and start the API server:
```powershell
cd backend
npm install
npm run dev
```

The backend runs on `http://localhost:5000` and serves uploaded *Tibeb* design photos under `/uploads`.

---

## 3. Frontend Setup (`frontend/`)
1. Install dependencies and start the Vite dev server:
```powershell
cd frontend
npm install
npm run dev
```
2. Open `http://localhost:5173` in your browser (Vite automatically proxies `/api` and `/uploads` to `http://localhost:5000`).
