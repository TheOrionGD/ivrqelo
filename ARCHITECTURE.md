# System Architecture — Ivrqelo

## 1. Architecture Overview
Ivrqelo uses a **client-server proxy architecture**:
- **Frontend**: React 19 + TypeScript SPA built with Vite 8, storing all user data locally in browser `localStorage`.
- **Backend**: Node.js + Express (`server.ts`) serving both REST/SSE endpoints and `ws` WebSocket servers, acting as a secure proxy to the Google Gemini API (`@google/genai`) so `GEMINI_API_KEY` never leaves the server.

## 2. System Diagram (Silver & Gold Identity)

```mermaid
flowchart LR
  classDef silver fill:#1E293B,stroke:#C0C0C0,stroke-width:2px,color:#E2E8F0
  classDef gold fill:#0F172A,stroke:#D4AF37,stroke-width:2px,color:#FDE68A

  Browser["React 19 SPA<br/>(Vite + Tailwind + Three.js)"]:::silver
  Storage["Browser localStorage<br/>(12 Versioned Keys)"]:::silver
  Express["Express Server (server.ts)<br/>REST + SSE + Static dist/"]:::gold
  WS["WebSocket Servers (ws)<br/>/ws/live-interview & /ws/live-translate"]:::gold
  Gemini["Google Gemini API<br/>(@google/genai)"]:::gold

  Browser <--> Storage
  Browser <-->|HTTPS / SSE| Express
  Browser <-->|WSS / Audio + JSON| WS
  Express <-->|GEMINI_API_KEY| Gemini
  WS <-->|GEMINI_API_KEY| Gemini
```

## 3. Frontend & Backend Responsibilities
- **Frontend (`src/`)**:
  - `App.tsx`: Switches between `landing` and `workspace` views.
  - `WorkspaceShell.tsx`: Renders the 14 workspace tabs and `GeminiChatbotDrawer`.
  - `utils/apiClient.ts`: Resolves `apiUrl()` and `wsUrl()` using `VITE_API_BASE_URL` (or same-origin when empty).
  - `utils/storage.ts`: Manages `localStorage` persistence.
- **Backend (`server.ts`, `serverDocs.ts`)**:
  - Express JSON middleware (`25mb` limit) + CORS origin validation (`ALLOWED_ORIGINS`, `APP_URL`).
  - `serverDocs.ts`: Document parsing/analysis helpers for `/api/docs/analyze`.
  - Development mode: Mounts Vite dev middleware.
  - Production mode: Serves static files from `dist/` and falls back to `dist/index.html`.

## 4. Deployment Architecture
Configured in [render.yaml](./render.yaml) as a Node web service (`ivrqelo-backend`):
- **Build**: `npm install --include=dev && npm run build`
- **Start**: `npx tsx server.ts`
- **Health Check**: `GET /api/health`

## 5. Known Architectural Limitations
- No server-side database; clearing browser storage deletes user data.
- No server-side authentication or multi-user session isolation.

## 6. Related Documentation
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [TECH_STACK.md](./TECH_STACK.md)
