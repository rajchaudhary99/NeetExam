import json
import base64
import time
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Form
from openai import AsyncOpenAI
from app.auth import get_current_user
from app.config import OPENAI_API_KEY

router = APIRouter(prefix="/extract-paper", tags=["extract"])

SYSTEM = (
    "You are an expert NEET exam paper analyzer. "
    "Extract every question from the provided image/PDF page. "
    "For each question: solve it yourself, determine the correct answer(s), and write a detailed explanation. "
    "Return ONLY a valid JSON array. Each object must have: "
    "questionNumber (int), subject (string: Physics/Chemistry/Biology), chapter (string, best guess), "
    "text (string), options (array of exactly 4 strings), "
    "correctOption (int 0-3), correctOptions (array of ints), "
    "questionType (SCQ or MCQ), explanation (string, min 3 sentences). "
    "No markdown, no extra text."
)


@router.post("")
async def extract_paper(
    file: UploadFile = File(...),
    test_code: str = Form(...),
    _: dict = Depends(get_current_user),
):
    if not file.content_type.startswith(("image/", "application/pdf")):
        raise HTTPException(status_code=400, detail="Only images and PDFs are supported.")

    content = await file.read()
    if len(content) > 20 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large. Max 20MB.")

    b64 = base64.b64encode(content).decode()
    mime = file.content_type if not file.content_type == "application/pdf" else "image/jpeg"

    client = AsyncOpenAI(api_key=OPENAI_API_KEY)
    t0 = time.time()
    try:
        response = await client.chat.completions.create(
            model="gpt-4o",
            temperature=0.1,
            max_tokens=16000,
            messages=[
                {"role": "system", "content": SYSTEM},
                {"role": "user", "content": [
                    {"type": "text", "text": f"Extract all questions from this AIATS paper: {test_code}. Return JSON array only."},
                    {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}", "detail": "high"}},
                ]},
            ],
        )
        raw = response.choices[0].message.content.strip()
    except Exception as e:
        print(f"[EXTRACT] ERROR after {time.time()-t0:.1f}s — {e}")
        raise HTTPException(status_code=500, detail=f"AI extraction failed: {str(e)}")

    print(f"[EXTRACT] done in {time.time()-t0:.1f}s test_code={test_code}")

    if "```" in raw:
        raw = raw.split("```")[1]
        if raw.startswith("json"):
            raw = raw[4:]
    raw = raw.strip()
    start, end = raw.find("["), raw.rfind("]") + 1
    if start == -1 or end == 0:
        raise HTTPException(status_code=500, detail=f"AI returned invalid JSON: {raw[:200]}")

    try:
        data = json.loads(raw[start:end])
    except json.JSONDecodeError as e:
        raise HTTPException(status_code=500, detail=f"JSON parse error: {e}")

    return {
        "testCode": test_code,
        "questions": [
            {
                "questionNumber": item.get("questionNumber", i + 1),
                "subject": item.get("subject", "Biology"),
                "chapter": item.get("chapter", ""),
                "text": item["text"],
                "options": item["options"][:4],
                "correctOption": int(item["correctOption"]),
                "correctOptions": [int(x) for x in item.get("correctOptions", [item["correctOption"]])],
                "questionType": "MCQ" if len(item.get("correctOptions", [])) > 1 else "SCQ",
                "explanation": item.get("explanation", ""),
            }
            for i, item in enumerate(data)
        ],
    }
