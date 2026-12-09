import json
import secrets
from fastapi import Depends, FastAPI, File, Form, Header, HTTPException, UploadFile
from pydantic import BaseModel, Field
from app.config import INTERNAL_API_KEY
from app.embeddings import store_chunks
from app.parser import chunk_pages, extract_pages_from_pdf
from app.rag import generate_rag_answer, retrieve_relevant_chunks

app = FastAPI(title="DocuMind Python AI")


def verify_internal_api_key(x_internal_api_key: str | None = Header(default=None)):
    if not INTERNAL_API_KEY:
        return
    if not x_internal_api_key or not secrets.compare_digest(
        x_internal_api_key, INTERNAL_API_KEY
    ):
        raise HTTPException(status_code=403, detail="Forbidden: Invalid internal API key")


class QueryRequest(BaseModel):
    question: str
    orgId: str
    userRole: str
    chatHistory: list[dict] = Field(default_factory=list)


def _parse_allowed_roles(raw: str) -> list[str]:
    cleaned = raw.strip()
    if cleaned.startswith("["):
        try:
            parsed = json.loads(cleaned)
            if isinstance(parsed, list):
                roles = [str(r).strip() for r in parsed if str(r).strip()]
                if roles:
                    return roles
        except json.JSONDecodeError:
            pass

    roles = [r.strip() for r in cleaned.split(",") if r.strip()]
    if not roles:
        raise HTTPException(status_code=400, detail="allowedRoles cannot be empty")
    return roles


@app.get("/health")
def health_check():
    return {"status": "ok", "service": "DocuMind Python AI"}


@app.post("/ingest", dependencies=[Depends(verify_internal_api_key)])
async def ingest_document(
    file: UploadFile = File(...),
    orgId: str = Form(...),
    documentId: str = Form(...),
    allowedRoles: str = Form(...),
):
    if file.content_type and file.content_type != "application/pdf":
        if not (file.filename and file.filename.lower().endswith(".pdf")):
            raise HTTPException(status_code=400, detail="Only PDF files are supported")

    file_bytes = await file.read()
    if not file_bytes:
        raise HTTPException(status_code=400, detail="Uploaded file is empty")

    roles = _parse_allowed_roles(allowedRoles)
    pages = extract_pages_from_pdf(file_bytes)
    if not pages:
        raise HTTPException(
            status_code=400, detail="No extractable text found in the PDF"
        )

    chunks = chunk_pages(pages, chunk_size=800, overlap=150)

    try:
        total_chunks = store_chunks(
            chunks,
            {
                "orgId": orgId,
                "documentId": documentId,
                "fileName": file.filename or "document.pdf",
                "allowedRoles": roles,
            },
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc

    return {
        "status": "ingested",
        "totalPages": len(pages),
        "totalChunks": total_chunks,
    }


@app.post("/query", dependencies=[Depends(verify_internal_api_key)])
def query_documents(payload: QueryRequest):
    if not payload.question.strip():
        raise HTTPException(status_code=400, detail="question cannot be empty")

    try:
        chunks = retrieve_relevant_chunks(
            question=payload.question,
            org_id=payload.orgId,
            user_role=payload.userRole,
        )
        result = generate_rag_answer(
            question=payload.question,
            chunks=chunks,
            chat_history=payload.chatHistory,
        )
        return result
    except RuntimeError as exc:
        raise HTTPException(status_code=500, detail=str(exc)) from exc
