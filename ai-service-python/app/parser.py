import pymupdf


def extract_pages_from_pdf(file_bytes: bytes) -> list[dict]:
    """Extract non-empty 1-indexed page texts from PDF bytes in memory."""
    pages: list[dict] = []

    with pymupdf.open(stream=file_bytes, filetype="pdf") as doc:
        for page_num, page in enumerate(doc, start=1):
            text = page.get_text("text").strip()
            if text:
                pages.append({"page": page_num, "text": text})

    return pages


def chunk_pages(
    pages: list[dict], chunk_size: int = 800, overlap: int = 150
) -> list[dict]:
    """Split extracted page texts into overlapping character chunks."""
    if chunk_size <= 0:
        raise ValueError("chunk_size must be positive")
    if overlap < 0 or overlap >= chunk_size:
        raise ValueError("overlap must be >= 0 and less than chunk_size")

    step = chunk_size - overlap
    chunks: list[dict] = []
    chunk_index = 0

    for page in pages:
        page_number = page["page"]
        text = page["text"]
        text_len = len(text)
        start = 0

        while start < text_len:
            end = start + chunk_size
            chunk_text = text[start:end].strip()
            if chunk_text:
                chunks.append(
                    {
                        "text": chunk_text,
                        "pageNumber": page_number,
                        "chunkIndex": chunk_index,
                    }
                )
                chunk_index += 1

            if end >= text_len:
                break
            start += step

    return chunks
