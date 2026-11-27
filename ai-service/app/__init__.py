from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.routers import explain, hint, generate_questions, feedback
from app.routers import extract_paper

app = FastAPI(title="NEETPrep AI Service")

import os

allowed_origins = os.getenv("ALLOWED_ORIGINS", "http://localhost:5173").split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(explain.router)
app.include_router(hint.router)
app.include_router(generate_questions.router)
app.include_router(feedback.router)
app.include_router(extract_paper.router)


@app.get("/health")
def health() -> dict:
    return {"status": "ok"}
