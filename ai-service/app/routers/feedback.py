from fastapi import APIRouter, Depends
from openai import AsyncOpenAI
import httpx
from app.auth import get_current_user
from app.config import LLM_PROVIDER, OPENAI_API_KEY, OPENAI_MODEL, OLLAMA_URL, OLLAMA_MODEL

router = APIRouter(prefix="/feedback", tags=["feedback"])


def get_client():
    if LLM_PROVIDER == "ollama":
        return AsyncOpenAI(
            base_url=f"{OLLAMA_URL}/v1",
            api_key="ollama",
            http_client=httpx.AsyncClient(timeout=18000.0),
        )
    return AsyncOpenAI(api_key=OPENAI_API_KEY)


def get_model():
    return OLLAMA_MODEL if LLM_PROVIDER == "ollama" else OPENAI_MODEL


@router.post("")
async def get_feedback(req: dict, _: dict = Depends(get_current_user)):
    message = req.get("message", "")
    client = get_client()
    response = await client.chat.completions.create(
        model=get_model(),
        temperature=0.3,
        messages=[
            {"role": "system", "content": "You are an expert NEET coach. Respond ONLY with valid JSON, no markdown, no extra text."},
            {"role": "user", "content": message},
        ],
    )
    return {"feedback": response.choices[0].message.content}
