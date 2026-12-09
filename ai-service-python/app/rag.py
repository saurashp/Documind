import numpy as np
from google.genai import types
from app.config import CHUNKS_COLLECTION, get_db
from app.embeddings import _get_genai_client, generate_embedding

GENERATION_MODEL = "gemini-3.5-flash-lite"

SYSTEM_PROMPT = """You are DocuMind, a precise and secure enterprise document assistant.
Rules you MUST follow:
1. Answer ONLY using the provided Document Context below. Do NOT use outside knowledge.
2. For every fact or claim in your answer, include an inline citation in the exact format: [Source: <fileName>, Page <pageNumber>].
3. If the provided context does not contain enough information to answer the question, respond clearly: "I couldn't find enough information in the accessible documents to answer that."
4. Keep your answer clear, concise, and well-structured."""


def _cosine_similarity(vec_a: np.ndarray, vec_b: np.ndarray) -> float:
    norm_a = np.linalg.norm(vec_a)
    norm_b = np.linalg.norm(vec_b)
    if norm_a == 0.0 or norm_b == 0.0:
        return 0.0
    return float(np.dot(vec_a, vec_b) / (norm_a * norm_b))


def retrieve_relevant_chunks(
    question: str,
    org_id: str,
    user_role: str,
    top_k: int = 5,
    min_score: float = 0.3,
) -> list[dict]:
    """Retrieve top-k role-authorized chunks for an org using cosine similarity."""
    query_embedding = generate_embedding(question)
    query_vec = np.array(query_embedding, dtype=np.float32)

    db = get_db()
    # Strict tenant + RBAC pre-filter before any similarity ranking
    cursor = db[CHUNKS_COLLECTION].find(
        {
            "orgId": str(org_id),
            "allowedRoles": user_role,
        },
        {
            "_id": 0,
            "text": 1,
            "fileName": 1,
            "pageNumber": 1,
            "embedding": 1,
        },
    )

    scored_chunks: list[dict] = []
    for doc in cursor:
        emb = doc.get("embedding")
        if not emb:
            continue
        score = _cosine_similarity(query_vec, np.array(emb, dtype=np.float32))
        if score >= min_score:
            scored_chunks.append(
                {
                    "text": doc["text"],
                    "fileName": doc["fileName"],
                    "pageNumber": doc["pageNumber"],
                    "score": score,
                }
            )

    scored_chunks.sort(key=lambda item: item["score"], reverse=True)
    return scored_chunks[:top_k]


def _format_context(chunks: list[dict]) -> str:
    sections = []
    for chunk in chunks:
        sections.append(
            f"[Source: {chunk['fileName']}, Page {chunk['pageNumber']}]\n{chunk['text']}"
        )
    return "\n\n---\n\n".join(sections)


def _format_history(chat_history: list[dict]) -> str:
    if not chat_history:
        return ""
    recent = chat_history[-4:]
    lines = []
    for msg in recent:
        role = msg.get("role", "user").upper()
        content = msg.get("content", "")
        if content:
            lines.append(f"{role}: {content}")
    return "\n".join(lines)


def _build_unique_citations(chunks: list[dict]) -> list[dict]:
    seen: set[tuple[str, int]] = set()
    citations: list[dict] = []
    for chunk in chunks:
        key = (chunk["fileName"], chunk["pageNumber"])
        if key in seen:
            continue
        seen.add(key)
        text = chunk["text"].strip()
        snippet = text[:200] + ("..." if len(text) > 200 else "")
        citations.append(
            {
                "fileName": chunk["fileName"],
                "pageNumber": chunk["pageNumber"],
                "snippet": snippet,
            }
        )
    return citations


def generate_rag_answer(
    question: str, chunks: list[dict], chat_history: list[dict] | None = None
) -> dict:
    """Generate a cited answer strictly from retrieved chunks."""
    if not chunks:
        return {
            "answer": "I couldn't find any relevant information in the documents you have access to.",
            "citations": [],
        }

    context_str = _format_context(chunks)
    history_str = _format_history(chat_history or [])

    prompt_parts = [f"Document Context:\n{context_str}"]
    if history_str:
        prompt_parts.append(f"Recent Conversation:\n{history_str}")
    prompt_parts.append(f"User Question: {question}")
    user_prompt = "\n\n".join(prompt_parts)

    client = _get_genai_client()
    response = client.models.generate_content(
        model=GENERATION_MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(
            system_instruction=SYSTEM_PROMPT,
            temperature=0.2,
        ),
    )

    answer_text = (response.text or "").strip()
    citations = _build_unique_citations(chunks)

    return {
        "answer": answer_text,
        "citations": citations,
    }
