# Project NOIR — University Announcement Summarizer (M50)
## Development Status & Roadmap

**Developer:** Shiva Bhalke  
**Institution:** REVA University — School of CSE (AIML/AIDS)  
**Last Updated:** 2026-12-05

---

## Phase Status

- **Phase 0 — Project Inspection:** Complete
- **Phase 1 — Foundation:** Complete (FastAPI, SQLAlchemy 2.x, Alembic initial migration `0001_initial_schema`, Next.js App Router, Tailwind CSS, TanStack Query, `/health` endpoint)
- **Phase 2 — User Interface:** Complete (`/`, `/dashboard`, `/upload`, `/announcements/[id]`, `/history`, `/admin`, `/about`)
- **Phase 3 — Document Processing:** Complete (`pdf_service.py`: PDF validation, magic-byte & size checks, PyMuPDF extraction, scanned-PDF detection, text normalization)
- **Phase 4 — AI Engine:** Complete (`ai_service.py`: configurable `gemini` / `openai` / `openai_compatible`, prompt-injection isolation, `AIStructuredOutput` Pydantic validation, retry logic)
- **Phase 5 — Database & Integration:** Complete (`announcement_service.py`, REST APIs for upload/text/search/filter/dashboard/admin, duplicate hash protection)
- **Phase 6 — Quality Assurance:** In Progress (`backend/tests/test_api_and_services.py` written; waiting on `pip install` & `npm install` to complete before executing `pytest` and `next build`)
- **Phase 7 — Deployment:** Blueprints & guides ready (`render.yaml`, `docs/DEPLOYMENT.md`); awaiting live PostgreSQL, LLM API key, Render, and Vercel deployment
- **Phase 8 — Documentation:** Complete (`README.md`, `docs/ARCHITECTURE.md`, `docs/DATABASE.md`, `docs/API.md`, `docs/TESTING.md`, `docs/DEPLOYMENT.md`)

---

## Unresolved Bugs & Limitations
- Local `PostgreSQL` (`psql`) and `LLM_API_KEY` are not yet provisioned; live DB migrations (`alembic upgrade head`) and live LLM calls require user-provided credentials in `backend/.env`.
- Package installations (`pip install` and `npm install`) are running on an external volume (`/Volumes/SHIV BHALKE`), which takes longer to unpack than an internal SSD.
