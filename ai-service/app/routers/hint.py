from fastapi import APIRouter, Depends
from openai import AsyncOpenAI
import httpx
from app.auth import get_current_user
from app.config import LLM_PROVIDER, OPENAI_API_KEY, OPENAI_MODEL, OLLAMA_URL, OLLAMA_MODEL

router = APIRouter(prefix="/hint", tags=["hint"])


def get_client():
    if LLM_PROVIDER == "ollama":
        return AsyncOpenAI(base_url=f"{OLLAMA_URL}/v1", api_key="ollama",
                           http_client=httpx.AsyncClient(timeout=18000.0))
    return AsyncOpenAI(api_key=OPENAI_API_KEY)


@router.post("")
async def hint(req: dict, _: dict = Depends(get_current_user)):
    options_text = "\n".join(f"{i+1}. {o}" for i, o in enumerate(req.get("options", [])))
    client = get_client()
    response = await client.chat.completions.create(
        model=OLLAMA_MODEL if LLM_PROVIDER == "ollama" else OPENAI_MODEL,
        temperature=0.3,
        messages=[
            {"role": "system", "content": "You are a NEET tutor. Give a helpful hint that guides toward the correct answer WITHOUT revealing it. Keep it to 2-3 sentences."},
            {"role": "user", "content": f"Subject: {req.get('subject','')}\nQuestion: {req.get('question_text','')}\nOptions:\n{options_text}"},
        ],
    )
    return {"hint": response.choices[0].message.content}
