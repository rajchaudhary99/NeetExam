from langchain_core.language_models import BaseChatModel
from langchain_openai import ChatOpenAI

from app.config import LLM_PROVIDER, OPENAI_API_KEY, OPENAI_MODEL, OLLAMA_URL, OLLAMA_MODEL


def get_llm() -> BaseChatModel:
    if LLM_PROVIDER == "openai":
        return ChatOpenAI(
            model=OPENAI_MODEL,
            api_key=OPENAI_API_KEY,
            temperature=0.3,
        )
    # Local Ollama
    from langchain_community.chat_models import ChatOllama  # type: ignore
    return ChatOllama(base_url=OLLAMA_URL, model=OLLAMA_MODEL, temperature=0.3)
