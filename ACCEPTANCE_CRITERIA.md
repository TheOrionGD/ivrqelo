# Feature Acceptance Criteria — Ivrqelo

## 1. Build & Health Verification
- **AC-1.1 (Typecheck)**: `npm run lint` (`tsc --noEmit`) exits with code `0`. *(Verified)*
- **AC-1.2 (Production Build)**: `npm run build` (`vite build`) exits with code `0` and generates `dist/index.html` and bundled assets. *(Verified)*
- **AC-1.3 (Health Endpoint)**: `GET /api/health` returns `200 OK` with JSON status. *(Wired in `server.ts`)*

## 2. Live Copilot & Translation
- **Preconditions**: Valid `GEMINI_API_KEY` on server; microphone permission granted in browser.
- **Positive**: Streaming cues render incrementally from `/api/copilot/stream`; `/ws/live-translate` streams translated text.
- **Negative**: Missing `GEMINI_API_KEY` or denied microphone permission displays a clear error state without crashing the workspace.

## 3. Mock Interview
- **Preconditions**: Valid `GEMINI_API_KEY` on server.
- **Positive**: `/ws/live-interview` establishes bidirectional audio/text session; `/api/mock/turn` and `/api/tts` work as turn-based fallback.
- **Negative**: WebSocket disconnect triggers clean teardown and error notification.

## 4. Resume Studio, Docs Analyzer & Career Coach
- **Positive**: `/api/resume/parse`, `/api/resume/optimize`, `/api/docs/analyze`, and `/api/chat/stream` return structured/streamed responses and persist results to `localStorage`.
- **Negative**: Oversized payloads (>25mb) or invalid file formats return HTTP error responses handled gracefully by the UI.

## 5. Related Documentation
- [PRD.md](./PRD.md)
- [TASK.md](./TASK.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
