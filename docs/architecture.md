# Architecture

## Overview

NEETPrep AI uses a modular monolithic backend with a separate AI microservice.

```
STUDENT / ADMIN
      |
      v
REACT FRONTEND (Vite + TypeScript + Tailwind + shadcn/ui)
      |
      v
ASP.NET CORE WEB API  ──────────────────────────────────────────┐
      |                                                          |
  ┌───┴────────────────┐                                        |
  |         |          |                                        |
AUTH    MOCK TEST   QUESTIONS                                   |
  |         |          |                                        |
  └─────────┴──────────┘                                        |
            |                                                   |
         POSTGRESQL (Amazon RDS)                                |
            |                                                   |
  ┌─────────┴──────────┐                                        |
  |                    |                                        |
ANALYTICS            REDIS (exam sessions / cache)              |
                                                                |
PYTHON FASTAPI AI SERVICE  ◄────────────────────────────────────┘
      |
      v
    LLM (OpenAI / Local Ollama)
      |
      v
  RAG (FAISS + S3 study materials)

FILE STORAGE
      |
      v
  AMAZON S3
  ├── questions/
  ├── students/profile-images/
  ├── study-materials/
  └── imports/question-bank/
```

## Request Flow

1. React frontend authenticates via `/api/auth/login` → receives JWT.
2. All subsequent API calls include `Authorization: Bearer <token>`.
3. For AI features (explain / hint), the frontend calls the Python FastAPI service directly with the same JWT.
4. The AI service validates the JWT independently using the shared secret.
5. File uploads go through the ASP.NET Core API, which validates, uploads to S3, and stores the object key in PostgreSQL.
6. Pre-signed URLs are generated on demand and returned to the frontend for direct S3 access.

## S3 Bucket Structure

```
neetprep-ai/
├── questions/
│   ├── physics/<chapter>/<uuid>.<ext>
│   ├── chemistry/<chapter>/<uuid>.<ext>
│   └── biology/<chapter>/<uuid>.<ext>
├── students/profile-images/<uuid>.<ext>
├── study-materials/
│   ├── physics/*.txt
│   ├── chemistry/*.txt
│   └── biology/*.txt
└── imports/question-bank/
```

## Security

- S3 bucket is private; all access via pre-signed URLs (default 60 min expiry).
- AWS credentials are provided via IAM roles (EC2 instance profile) in production.
- JWT secret is shared between the ASP.NET Core API and the Python AI service.
- Passwords are hashed by ASP.NET Core Identity (PBKDF2).
- RBAC: `Admin` and `Student` roles enforced at the controller level.
