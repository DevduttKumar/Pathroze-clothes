# Pathroze Clothes

A full-stack e-commerce storefront for **Pathroze Clothes**, a contemporary apparel label dedicated **exclusively to shirts**.

## Tech Stack

- **Frontend:** React 18 + Vite (`frontend/`)
- **Backend:** Python + FastAPI + SQLAlchemy (`backend/`)
- **Database:** SQLite relational SQL (`backend/pathroze.db`, schema documented in `backend/schema.sql`)

## Project Structure

```text
Pathroze-clothes/
├── backend/
│   ├── database.py          # SQLAlchemy engine & SQLite foreign-key setup
│   ├── main.py              # FastAPI REST endpoints & CORS configuration
│   ├── models.py            # SQL tables: shirts, shirt_variants, orders, order_items, newsletter_subscribers
│   ├── schemas.py           # Pydantic request/response validation
│   ├── schema.sql           # Explicit ANSI/SQLite DDL schema
│   ├── seed.py              # Seeds 5 signature shirts across sizes XS–XXL
│   ├── requirements.txt     # Pinned Python dependencies
│   └── tests/test_api.py    # FastAPI + SQL integration tests
└── frontend/
    ├── index.html
    ├── package.json
    ├── vite.config.js       # Proxies /api requests to FastAPI on port 8010
    ├── public/images/       # Studio shirt & atelier photography
    └── src/
        ├── api.js
        ├── App.jsx
        ├── styles/app.css
        └── components/
```

## Running Locally

### 1. Start the Python Backend (Port 8010)

```powershell
.\backend\.venv\Scripts\uvicorn.exe backend.main:app --reload --port 8010
```

### 2. Start the React Frontend (Port 5173)

```powershell
cd frontend
npm.cmd run dev
```

Open `http://localhost:5173` in your browser.

### 3. Run Backend Tests

```powershell
.\backend\.venv\Scripts\pytest.exe -v backend\tests\test_api.py
```
