# DocuMind

**Multi-Tenant, Permission-Aware RAG Workspace**

DocuMind is an organization-scoped AI document assistant built with a Node.js API gateway, a Python FastAPI AI microservice, MongoDB Atlas Vector Search, and a React + Tailwind CSS frontend. Every document chunk is tagged with tenant (`orgId`) and role (`allowedRoles`) metadata so vector search pre-filters unauthorized content before it ever reaches the LLM.

## Architecture

- **Frontend (`client/`)**: React (Vite) + Tailwind CSS — dark-mode workspace, drag-and-drop uploads, role management, and streaming AI chat with clickable page citations.
- **Core Backend (`server-node/`)**: Node.js + Express + MongoDB — JWT access/refresh auth (HttpOnly cookies), multi-tenant organization & invite-code management, RBAC middleware (`ORG_ADMIN`, `MANAGER`, `MEMBER`), and internal bridge to the AI service.
- **AI Microservice (`ai-service-python/`)**: Python + FastAPI + PyMuPDF / LangChain — document parsing, chunking, embedding generation, permission-filtered vector search, and SSE-streamed cited answers.
- **Database & Vector Search**: MongoDB Atlas (`$vectorSearch` with `orgId` and `allowedRoles` pre-filters).

## Current Progress

- [x] **Phase 1 (In Progress)**: `server-node` setup, MongoDB connection, `Organisation` (with invite codes & unique slugs) & `User` (auto-hashed passwords, RBAC roles) models, JWT + HttpOnly refresh token auth, `verifyJWT` & `requireRole` middleware, and `/api/auth` routes.
- [ ] **Phase 2**: Python FastAPI ingestion pipeline (`PyMuPDF`, chunking, embeddings, Atlas Vector write).
- [ ] **Phase 3**: Permission-aware RAG chat with SSE streaming and page citations.
- [ ] **Phase 4**: React + Vite dark-mode dashboard & deployment.

## Local Setup (`server-node`)

1. Navigate to `server-node` and install dependencies:
   ```bash
   cd server-node
   npm install
   ```
2. Create a `.env` file in `server-node/` with:
   ```env
   PORT=5000
   MONGO_URI=mongodb://127.0.0.1:27017/documind
   JWT_ACCESS_SECRET=your_access_secret
   JWT_REFRESH_SECRET=your_refresh_secret
   CLIENT_URL=http://localhost:5173
   ```
3. Start the dev server:
   ```bash
   npm run dev
   ```
