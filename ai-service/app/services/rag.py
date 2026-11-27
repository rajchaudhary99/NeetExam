from __future__ import annotations

import io
from functools import lru_cache

import boto3
from langchain_community.vectorstores import FAISS
from langchain_core.documents import Document
from langchain_openai import OpenAIEmbeddings
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.config import settings


def _load_documents_from_s3(prefix: str) -> list[Document]:
    s3 = boto3.client("s3", region_name=settings.aws_region)
    paginator = s3.get_paginator("list_objects_v2")
    docs: list[Document] = []
    for page in paginator.paginate(Bucket=settings.s3_bucket, Prefix=prefix):
        for obj in page.get("Contents", []):
            key: str = obj["Key"]
            if not key.endswith(".txt"):
                continue
            body = s3.get_object(Bucket=settings.s3_bucket, Key=key)["Body"].read().decode()
            docs.append(Document(page_content=body, metadata={"source": key}))
    return docs


@lru_cache(maxsize=8)
def get_vectorstore(subject: str) -> FAISS:
    docs = _load_documents_from_s3(f"study-materials/{subject}/")
    splitter = RecursiveCharacterTextSplitter(chunk_size=800, chunk_overlap=100)
    chunks = splitter.split_documents(docs)
    embeddings = OpenAIEmbeddings(api_key=settings.openai_api_key)
    return FAISS.from_documents(chunks, embeddings)


def retrieve_context(subject: str, query: str, k: int = 4) -> str:
    vs = get_vectorstore(subject)
    results = vs.similarity_search(query, k=k)
    return "\n\n".join(r.page_content for r in results)
