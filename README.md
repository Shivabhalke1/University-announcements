# Project NOIR — University Announcement Summarizer (M50)

**Developer:** Shiva Bhalke  
**Institution:** REVA University — School of CSE (AIML/AIDS)  
**Academic Context:** Semester III Portfolio Building Studio Course

An AI-powered modular monolith web application that converts lengthy, complex university circulars (PDF or manual text) into structured, student-friendly summaries, verified deadlines, required actions, categories, and explained priority levels.

---

## Core Features

- **PDF & Manual Text Input**: Drag-and-drop PDF upload with PyMuPDF text extraction, text preview before processing, scanned-PDF detection, and duplicate submission protection.
- **Grounded AI Summarization**: Generates short summary, detailed summary, main purpose, student-friendly explanation, and key points without fabricating facts or dates.
- **Structured Information Extraction**: Extracts organization, event name, venue, timings, instructions, required student actions, contact details, and distinguishes circular publication dates from deadlines and exam dates.
- **Automatic Classification**: Classifies notices into 10 academic categories (`Examination`, `Events`, `Holidays`, `Placements`, `Fees and Payments`, `Registration`, `Workshops`, `Academic Notices`, `General Announcements`, `Other`).
- **Priority Detection**: Assigns `HIGH`, `MEDIUM`, or `LOW` priority with an explicit explanation.
- **Student Dashboard & History**: Real-time statistics, upcoming deadlines, keyword search, category/priority/date filters, and pagination.
- **Admin Panel**: Protected by `X-Admin-Key` for overriding categories/priorities and deleting records.

---

## Technology Stack

- **Frontend**: Next.js (App Router), TypeScript, Tailwind CSS, Lucide Icons, TanStack Query, React Hook Form, Zod
- **Backend**: Python, FastAPI, Pydantic, SQLAlchemy 2.x, Alembic, PyMuPDF
- **Database**: PostgreSQL (with `JSONB` columns)
- **AI Integration**: Configurable LLM provider (`gemini`, `openai`, `openai_compatible`) via environment variables

---

## Quick Start (Local Development)

### 1. Backend Setup
```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env with your PostgreSQL DATABASE_URL, LLM_API_KEY, and ADMIN_API_KEY
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```
Swagger API docs are available at `http://localhost:8000/docs`.

### 2. Frontend Setup
```bash
cd frontend
npm install
cp .env.example .env.local
# Ensure NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
npm run dev
```
Open `http://localhost:3000`.

### 3. Run Tests
```bash
cd backend
.venv/bin/pytest -v
```

---

## Documentation

- [Architecture Guide](docs/ARCHITECTURE.md)
- [Database Schema & Migrations](docs/DATABASE.md)
- [REST API Reference](docs/API.md)
- [Testing Guide](docs/TESTING.md)
- [Deployment Guide](docs/DEPLOYMENT.md)
