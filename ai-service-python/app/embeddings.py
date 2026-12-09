from google import genai
from app.config import CHUNKS_COLLECTION, GEMINI_API_KEY, get_db

EMBEDDING_MODEL = "gemini-embedding-001"

_genai_client = None


def _get_genai_client() -> genai.Client:
    global _genai_client
    if not GEMINI_API_KEY or GEMINI_API_KEY == "your_gemini_api_key_here":
        raise RuntimeError("GEMINI_API_KEY is not configured in .env")
    if _genai_client is None:
        _genai_client = genai.Client(api_key=GEMINI_API_KEY)
    return _genai_client


def generate_embedding(text: str) -> list[float]:
    """Generate an embedding vector for the given text using Gemini."""
    client = _get_genai_client()
    response = client.models.embed_content(
        model=EMBEDDING_MODEL,
        contents=text,
    )
    return list(response.embeddings[0].values)


def store_chunks(chunks: list[dict], metadata: dict) -> int:
    """Embed chunks and insert them with RBAC/tenant metadata into MongoDB."""
    if not chunks:
        return 0

    docs = []
    for chunk in chunks:
        docs.append(
            {
                "text": chunk["text"],
                "embedding": generate_embedding(chunk["text"]),
                "pageNumber": chunk["pageNumber"],
                "chunkIndex": chunk["chunkIndex"],
                "orgId": str(metadata["orgId"]),
                "documentId": str(metadata["documentId"]),
                "fileName": metadata["fileName"],
                "allowedRoles": list(metadata["allowedRoles"]),
            }
        )

    db = get_db()
    result = db[CHUNKS_COLLECTION].insert_many(docs)
    return len(result.inserted_ids)
