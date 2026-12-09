import json
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from app.embeddings import store_chunks
from app.parser import chunk_pages, extract_pages_from_pdf

app = FastAPI(title="DocuMind Python AI")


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


@app.post("/ingest")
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
