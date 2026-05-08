# LoopPrep AI 🚀

> **AI-Powered Interview Preparation Platform** — Practice realistic interviews for Google, Amazon, Meta, Microsoft, and 10+ more companies with GPT-4 powered AI interviewers, real-time feedback, and company-specific pipelines.

[![Next.js](https://img.shields.io/badge/Next.js-15-black)](https://nextjs.org)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.115-009688)](https://fastapi.tiangolo.com)
[![TypeScript](https://img.shields.io/badge/TypeScript-5-blue)](https://typescriptlang.org)
[![Python](https://img.shields.io/badge/Python-3.12-yellow)](https://python.org)
[![PostgreSQL](https://img.shields.io/badge/PostgreSQL-16-blue)](https://postgresql.org)
[![OpenAI](https://img.shields.io/badge/OpenAI-GPT--4o-green)](https://openai.com)

---

## 🎯 What is LoopPrep AI?

LoopPrep AI is a **LeetCode + Interviewing.io + LinkedIn** combined into one futuristic, AI-native interview preparation platform. It simulates realistic hiring processes with:

- 🤖 **GPT-4o powered AI interviewers** with conversational memory
- 🏢 **13+ companies** with exact interview pipelines
- 🎙️ **Voice interviews** via OpenAI Whisper
- 💻 **Live coding environment** with Monaco Editor
- 📊 **Detailed AI feedback reports** with scores across 6 dimensions
- 🏆 **Gamified progress** with XP, streaks, levels, and badges

---

## 🏗️ Architecture Overview

```
loopprep-ai/
├── frontend/                    # Next.js 15 + TypeScript + Tailwind
│   ├── src/
│   │   ├── app/                 # App Router pages
│   │   │   ├── page.tsx         # Landing page
│   │   │   ├── dashboard/       # User dashboard
│   │   │   ├── companies/       # Company explorer + detail
│   │   │   ├── interview/[id]/  # Real-time AI interview room
│   │   │   └── auth/            # Login, Register, Forgot Password
│   │   ├── components/          # Reusable UI components
│   │   ├── store/               # Zustand state management
│   │   ├── lib/                 # API client, utilities
│   │   └── types/               # TypeScript type definitions
│   └── Dockerfile
│
├── backend/                     # FastAPI Python
│   ├── app/
│   │   ├── api/v1/              # REST API endpoints
│   │   │   └── endpoints/
│   │   │       ├── auth.py      # JWT auth, register, login
│   │   │       ├── companies.py # Company + pipeline CRUD
│   │   │       ├── sessions.py  # Interview session management
│   │   │       ├── analytics.py # Dashboard stats, feedback
│   │   │       ├── admin.py     # Admin panel
│   │   │       └── websocket_interview.py  # Real-time WS
│   │   ├── core/
│   │   │   ├── config.py        # Pydantic settings
│   │   │   └── security.py      # JWT + password utils
│   │   ├── models/              # SQLAlchemy models
│   │   ├── schemas/             # Pydantic schemas
│   │   ├── services/
│   │   │   └── ai/
│   │   │       ├── interview_engine.py  # Core AI engine
│   │   │       └── rag_service.py       # RAG pipeline
│   │   └── db/session.py        # Async DB session
│   ├── data/companies/          # Seed data for 13 companies
│   ├── Dockerfile
│   └── requirements.txt
│
├── docker-compose.yml           # Full stack orchestration
└── README.md
```

---

## 🚀 Quick Start

### Prerequisites
- Node.js 20+
- Python 3.12+
- PostgreSQL 16+
- Redis 7+
- Docker & Docker Compose (for containerized setup)
- OpenAI API Key

---

### Option 1: Docker (Recommended)

```bash
# 1. Clone and navigate
cd "Mock Interview"

# 2. Copy env files
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env.local

# 3. Fill in required values in backend/.env:
#    - SECRET_KEY (generate: python -c "import secrets; print(secrets.token_urlsafe(64))")
#    - OPENAI_API_KEY

# 4. Start all services
docker compose up -d

# 5. The app is running at:
#    Frontend:  http://localhost:3000
#    Backend:   http://localhost:8000
#    API Docs:  http://localhost:8000/docs (debug mode)
```

---

### Option 2: Manual Setup

#### Backend
```bash
cd backend

# Create virtual environment
python -m venv venv
venv\Scripts\activate  # Windows

# Install dependencies
pip install -r requirements.txt

# Setup environment
cp .env.example .env
# Edit .env with your values

# Run database migrations
alembic upgrade head

# Start server
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

#### Frontend
```bash
cd frontend

# Install dependencies
npm install

# Setup environment
cp .env.example .env.local
# Edit .env.local

# Run development server
npm run dev
```

---

## 🏢 Supported Companies

| Company | Tier | Difficulty | Roles |
|---------|------|-----------|-------|
| Google | FAANG | ⚡ 4.8/5 | SWE Intern, L3 |
| Amazon | FAANG | ⚡ 4.5/5 | SDE-1 |
| Meta | FAANG | ⚡ 4.6/5 | SWE E3 |
| Microsoft | FAANG | ⚡ 4.3/5 | SWE-59 |
| Netflix | FAANG | ⚡ 4.7/5 | Senior SWE |
| NVIDIA | Tier 1 | ⚡ 4.5/5 | SWE-GPU |
| Uber | Tier 1 | ⚡ 4.2/5 | SWE-2 |
| Goldman Sachs | Finance | ⚡ 4.4/5 | Tech Analyst |
| Deloitte | Consulting | ⚡ 3.8/5 | BTA |
| EY | Consulting | ⚡ 3.5/5 | Tech Consultant |
| TCS | Service | ⚡ 2.5/5 | ASE |
| Infosys | Service | ⚡ 2.3/5 | SE |
| Wipro | Service | ⚡ 2.2/5 | Project Engineer |

---

## 🤖 AI Interview Rounds

- **DSA / Coding** — Adaptive algorithm problems with follow-up questions
- **System Design** — Scalability, reliability, distributed systems
- **Low Level Design** — OOP, SOLID, design patterns
- **Behavioral** — STAR method evaluation
- **Leadership Principles** — Amazon LP deep-dive
- **Project Deep Dive** — Resume-based technical questioning
- **HR Round** — Cultural fit, career goals
- **Bar Raiser / Hiring Committee** — Multi-dimensional assessment

---

## 📡 API Reference

### Authentication
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/auth/register` | Register user |
| POST | `/api/v1/auth/login` | Login (returns JWT) |
| POST | `/api/v1/auth/refresh` | Refresh access token |
| GET | `/api/v1/auth/me` | Get current user |
| POST | `/api/v1/auth/forgot-password` | Password reset email |

### Companies
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/companies/` | List companies |
| GET | `/api/v1/companies/{slug}` | Company detail + roles |
| GET | `/api/v1/companies/{slug}/roles` | Company roles |
| GET | `/api/v1/companies/{company}/roles/{role}/pipeline` | Interview pipeline |

### Sessions
| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/sessions/` | Create interview session |
| GET | `/api/v1/sessions/` | List user sessions |
| GET | `/api/v1/sessions/{id}` | Get session detail |
| DELETE | `/api/v1/sessions/{id}` | Abandon session |

### WebSocket
| Protocol | Endpoint | Description |
|----------|----------|-------------|
| WS | `/api/v1/ws/interview/{session_id}?token={jwt}` | Real-time interview |

---

## 🔒 Security

- JWT with access + refresh token pattern
- RBAC (user, premium, admin roles)
- Rate limiting with slowapi
- CORS configuration
- Password hashing with bcrypt
- Input validation with Pydantic
- Non-root Docker containers
- Environment variable management

---

## 🚢 Deployment

### Frontend (Vercel)
```bash
cd frontend
npx vercel --prod
```

### Backend (Railway)
```bash
# Connect Railway to your repo
# Set environment variables in Railway dashboard
railway up
```

### Full Stack (Docker)
```bash
docker compose --profile production up -d
```

---

## 📊 Database Schema

Key models:
- **User** — Auth, profile, OAuth, roles
- **Company** — 13+ companies with metadata
- **Role** — Job roles per company
- **InterviewPipeline** — Stage sequences per role
- **InterviewStage** — Individual round configuration
- **InterviewSession** — Active/completed interview sessions
- **SessionQuestion** — Per-question tracking
- **FeedbackReport** — AI-generated 6-dimension feedback
- **UserProgress** — XP, streaks, scores, readiness
- **Question** — Question bank with embeddings
- **AnalyticsEvent** — Event tracking
- **ResumeUpload** — Resume storage + parsing

---

## 🛣️ Roadmap

- [ ] Monaco Editor live coding with test case execution
- [ ] AI avatar video interviewer
- [ ] Resume ATS scoring
- [ ] Multiplayer mock interviews
- [ ] Leaderboards & daily challenges
- [ ] LinkedIn profile analysis
- [ ] Emotion detection via webcam
- [ ] Group discussion simulator

---

## 📄 License

MIT License — See LICENSE file for details.

---

**Built with ❤️ by the LoopPrep AI Team**
