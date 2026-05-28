# ResuMatch AI

AI-powered resume and job description matching platform. Upload a resume, paste a job description, and get semantic match scores, ATS simulation, keyword analysis, and Claude-powered optimization suggestions.

## Architecture

```
resumatch-ai/
├── frontend/     React + Vite + Zustand + Recharts
└── backend/      FastAPI + SQLAlchemy + Sentence Transformers + Anthropic Claude
```

**Backend layers:** API routes → services → ML/NLP → database  
**Frontend layers:** pages → components → hooks → services → Zustand stores

## Features

- PDF / DOCX / TXT resume parsing
- Job description keyword extraction (TF-IDF + skill patterns)
- Semantic matching via `all-MiniLM-L6-v2` embeddings
- ATS compatibility simulation
- Multi-job comparison
- Claude AI optimization (streaming chat + structured suggestions)
- PDF report download

## Quick Start (Local)

### Prerequisites

- Python 3.11+
- Node.js 18+
- Anthropic API key (for AI features)

### Backend

```bash
cd backend
python -m venv venv
# Windows
venv\Scripts\activate
# macOS/Linux
source venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env and set ANTHROPIC_API_KEY

uvicorn app.main:app --reload --port 8000
```

API docs: http://localhost:8000/docs

### Frontend

```bash
cd frontend
npm install
cp .env.example .env

npm run dev
```

App: http://localhost:5173

### Docker

```bash
# Set your API key
export ANTHROPIC_API_KEY=sk-ant-...

docker compose up --build
```

## API Endpoints

| Method | Path | Description |
|--------|------|-------------|
| POST | `/api/v1/resumes/upload` | Upload & parse resume |
| POST | `/api/v1/jobs/` | Create job description |
| POST | `/api/v1/match/` | Run match analysis |
| POST | `/api/v1/match/compare` | Compare multiple jobs |
| POST | `/api/v1/ai/optimize` | AI resume optimization |
| POST | `/api/v1/ai/chat/stream` | Streaming AI chat (SSE) |
| GET | `/api/v1/reports/match/{id}/pdf` | Download PDF report |

## Tests

```bash
cd backend
pytest tests/ -v
```

## Environment Variables

See `backend/.env.example` and `frontend/.env.example`.

## License

MIT
