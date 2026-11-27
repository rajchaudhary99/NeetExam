from fastapi import APIRouter, Depends
from openai import AsyncOpenAI
import httpx
from app.auth import get_current_user
from app.config import LLM_PROVIDER, OPENAI_API_KEY, OPENAI_MODEL, OLLAMA_URL, OLLAMA_MODEL

router = APIRouter(prefix="/explain", tags=["explain"])


def get_client():
    if LLM_PROVIDER == "ollama":
        return AsyncOpenAI(base_url=f"{OLLAMA_URL}/v1", api_key="ollama",
                           http_client=httpx.AsyncClient(timeout=18000.0))
    return AsyncOpenAI(api_key=OPENAI_API_KEY)


@router.post("")
async def explain(req: dict, _: dict = Depends(get_current_user)):
    client = get_client()
    response = await client.chat.completions.create(
        model=OLLAMA_MODEL if LLM_PROVIDER == "ollama" else OPENAI_MODEL,
        temperature=0.3,
        messages=[
            {"role": "system", "content": "You are an expert NEET tutor. Give clear, concise explanations."},
            {"role": "user", "content": req.get("question", "")},
        ],
    )
    return {"answer": response.choices[0].message.content}
