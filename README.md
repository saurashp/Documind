# DocuMind

**Multi-Tenant, Permission-Aware RAG Workspace**

DocuMind is an organization-scoped AI document assistant built with a Node.js API gateway, a Python FastAPI AI microservice, MongoDB / MongoDB Atlas Vector Search, and a React + Tailwind CSS frontend. Every document chunk is tagged with tenant (`orgId`) and role (`allowedRoles`) metadata so retrieval pre-filters unauthorized content before it ever reaches the LLM.

## Architecture

- **Frontend (`client/`)**: React (Vite) + Tailwind CSS — dark-mode workspace, Auth (Login / Create Workspace / Join with Code), RAG Chat with markdown & clickable page citation drawer, Document Vault with drag-and-drop PDF upload & RBAC checkboxes, and Team Settings.
- **Core Backend (`server-node/`)**: Node.js + Express + MongoDB — JWT access/refresh auth (SHA-256 hashed refresh tokens in HttpOnly cookies), multi-tenant organization & invite-code management, RBAC middleware (`ORG_ADMIN`, `MANAGER`, `MEMBER`), Helmet + Mongo sanitize + rate limiting + Zod validation, Multer PDF uploads, chat history, and locked internal bridge (`x-internal-api-key`) to the AI service.
- **AI Microservice (`ai-service-python/`)**: Python + FastAPI + PyMuPDF + Google Gemini (`gemini-embedding-001` & `gemini-3.5-flash-lite`) — in-memory PDF parsing, overlapping chunking, embedding generation, permission-filtered retrieval (local cosine fallback + MongoDB Atlas `$vectorSearch` toggle), explicit page-number lookup, and cited RAG responses.

## Cycle 1 — Completed

- [x] **Phase 1 — Auth & Multi-Tenant RBAC (`server-node`)**: `Organisation` & `User` models, JWT + HttpOnly refresh token rotation, `verifyJWT` & `requireRole` middleware, `/api/auth`, and `/api/org` routes.
- [x] **Phase 2 — PDF Ingestion Pipeline (`ai-service-python` + `server-node`)**: In-memory PyMuPDF extraction + chunking (`800` chars / `150` overlap), Gemini embeddings (`gemini-embedding-001`), MongoDB `document_chunks` storage, `Document` model, Multer upload middleware, `/api/documents` (`POST /upload`, `GET /`, `DELETE /:docId`).
- [x] **Phase 3 — Permission-Aware RAG Chat**: Pre-filtered retrieval (`orgId` + `allowedRoles`), strict grounded Gemini generation with `[Source: fileName, Page X]` citations (`app/rag.py`, `POST /query`), `Chat` persistence, and `/api/chat` (`POST /ask`, `GET /`, `GET /:chatId`, `DELETE /:chatId`).
- [x] **Phase 4 — Frontend Dashboard (`client/`)**: Vite + React + Tailwind CSS workspace (`AuthPage`, `ChatWorkspace`, `DocumentVault`, `TeamSettings`, auto-refresh Axios interceptor).
- [x] **Production Hardening & Docker**: `helmet`, `express-mongo-sanitize`, `express-rate-limit`, `zod` validation, SHA-256 hashed refresh tokens, `x-internal-api-key` microservice lock, centralized error handler, graceful shutdown, Atlas `$vectorSearch` support, `Dockerfile`s, and `docker-compose.yml`.

## Future Work (Cycle 2 Roadmap)

- **Profile & Onboarding Enhancements**: User profile setup with profile picture (PFP), custom username, date of birth, and confirm/retype password on signup.
- **Customizable UI Themes**: Theme switcher for workspace personalization.
- **OAuth Social Login**: Sign in and workspace setup via Google, Facebook, and Microsoft.
- **Multi-PDF Simultaneous Reading**: Batch upload and cross-document querying across 2–3 PDFs at once.
- **3D Frontend Visuals**: Clean, purposeful 3D animation in the frontend UI.

## Local Setup

### Option A: Docker Compose

```bash
docker compose up --build
```

### Option B: Manual (3 Terminals)

1. **Core Backend (`server-node` on `:5000`)**
   ```bash
   cd server-node
   npm install
   npm run dev
   ```
2. **AI Microservice (`ai-service-python` on `:8000`)**
   ```bash
   cd ai-service-python
   python -m venv venv
   .\venv\Scripts\activate
   pip install -r requirements.txt
   uvicorn app.main:app --reload --port 8000
   ```
3. **Frontend (`client` on `:5173`)**
   ```bash
   cd client
   npm install
   npm run dev
   ```
