# NEETPrep AI

A full-stack NEET exam preparation platform.

## Architecture

- **Frontend:** React + TypeScript + Tailwind CSS
- **Backend:** ASP.NET Core Web API (C#)
- **AI Service:** Python + FastAPI
- **Database:** PostgreSQL (Amazon RDS)
- **Cache:** Redis
- **Object Storage:** Amazon S3
- **Monitoring:** AWS CloudWatch

## Project Structure

```
neetprep-ai/
├── frontend/        # React + TypeScript
├── backend/         # ASP.NET Core Web API
├── ai-service/      # Python FastAPI
└── docs/            # Architecture and API documentation
```

## Getting Started

### Prerequisites

- Node.js 18+
- .NET 8 SDK
- Python 3.11+
- PostgreSQL
- Redis

### Frontend

```bash
cd frontend
npm install
npm run dev
```

### Backend

```bash
cd backend
dotnet restore
dotnet run --project src/NeetPrepAI.Api
```

### AI Service

```bash
cd ai-service
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
uvicorn main:app --reload
```
