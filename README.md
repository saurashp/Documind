# DocuMind

**Multi-Tenant, Permission-Aware RAG Workspace**

DocuMind is an organization-scoped AI document assistant built with a Node.js API gateway, a Python FastAPI AI microservice, MongoDB (`document_chunks` + metadata), and a React + Tailwind CSS frontend. Every document chunk is tagged with tenant (`orgId`) and role (`allowedRoles`) metadata so vector search pre-filters unauthorized content before it ever reaches the LLM.

## Architecture

- **Frontend (`client/`)**: React (Vite) + Tailwind CSS — dark-mode workspace, drag-and-drop uploads, role management, and AI chat with clickable page citations *(Phase 4)*.
- **Core Backend (`server-node/`)**: Node.js + Express + MongoDB — JWT access/refresh auth (HttpOnly cookies), multi-tenant organization & invite-code management, RBAC middleware (`ORG_ADMIN`, `MANAGER`, `MEMBER`), Multer PDF uploads, chat history, and internal bridge to the AI service.
- **AI Microservice (`ai-service-python/`)**: Python + FastAPI + PyMuPDF + Google Gemini (`gemini-embedding-001` & `gemini-3.5-flash-lite`) — in-memory PDF parsing, overlapping chunking, embedding generation, permission-filtered cosine similarity retrieval, and cited RAG responses.

## Current Progress

- [x] **Phase 1 — Auth & Multi-Tenant RBAC (`server-node`)**: `Organisation` & `User` models, JWT + HttpOnly refresh token rotation, `verifyJWT` & `requireRole` middleware, `/api/auth`, and `/api/org` routes.
- [x] **Phase 2 — PDF Ingestion Pipeline (`ai-service-python` + `server-node`)**: In-memory PyMuPDF extraction + chunking (`800` chars / `150` overlap), Gemini embeddings (`gemini-embedding-001`), MongoDB `document_chunks` storage, `Document` model, Multer upload middleware, `/api/documents` (`POST /upload`, `GET /`, `DELETE /:docId`).
- [x] **Phase 3 — Permission-Aware RAG Chat**: Pre-filtered retrieval (`orgId` + `allowedRoles`), strict grounded Gemini generation with `[Source: fileName, Page X]` citations (`app/rag.py`, `POST /query`), `Chat` persistence, and `/api/chat` (`POST /ask`, `GET /`, `GET /:chatId`, `DELETE /:chatId`).
- [ ] **Phase 4 — Frontend Dashboard & Deployment**: React + Vite + Tailwind CSS dark-mode UI.

## Local Setup

### 1. Core Backend (`server-node`)

1. Install dependencies:
   ```bash
   cd server-node
   npm install
   ```
2. Create `server-node/.env`:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/documind
   JWT_ACCESS_SECRET=your_access_secret
   JWT_REFRESH_SECRET=your_refresh_secret
   CLIENT_URL=http://localhost:5173
   PYTHON_AI_URL=http://localhost:8000
   ```
3. Start the server:
   ```bash
   npm run dev
   ```

### 2. AI Microservice (`ai-service-python`)

1. Create a virtual environment and install dependencies:
   ```bash
   cd ai-service-python
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   ```
2. Create `ai-service-python/.env`:
   ```env
   PORT=8000
   MONGO_URI=mongodb://127.0.0.1:27017/documind
   GEMINI_API_KEY=your_gemini_api_key
   INTERNAL_API_SECRET=documind_internal_secret
   ```
3. Start FastAPI:
   ```bash
   uvicorn app.main:app --reload --port 8000
   ```
