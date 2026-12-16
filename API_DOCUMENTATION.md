# API Documentation — Ivrqelo

## 1. Overview & Base URLs
- **Same-Origin**: Relative paths (`/api/...`, `/ws/...`) when served by `server.ts`.
- **Split-Origin**: Configured via `VITE_API_BASE_URL` on the frontend (`src/utils/apiClient.ts`) and `ALLOWED_ORIGINS` on the backend (`server.ts`).
- **Authentication**: No user auth token is required. Requests are protected by CORS/WebSocket origin checks, and `GEMINI_API_KEY` is injected server-side.
- **Request Body Limit**: `25mb` JSON (`express.json({ limit: "25mb" })`).

## 2. REST & SSE Endpoints

| Method | Path | Purpose | Response Type |
| --- | --- | --- | --- |
| `GET` | `/api/health` | Health check for Render & monitoring | JSON |
| `POST` | `/api/transcribe` | Transcribe audio payload via Gemini | JSON |
| `POST` | `/api/prep/research` | AI company & role research | JSON |
| `POST` | `/api/prep/generate-questions` | Generate tailored interview questions | JSON |
| `POST` | `/api/resume/parse` | Parse uploaded resume text/file into `ResumeProfile` | JSON |
| `POST` | `/api/resume/optimize` | Optimize resume summary/bullets for a job target | JSON |
| `POST` | `/api/copilot/stream` | Real-time interview copilot cues | SSE (`text/event-stream`) |
| `POST` | `/api/prepared/draft` | Draft talking points for a prepared question | JSON |
| `POST` | `/api/mock/turn` | Turn-based mock interview response | JSON |
| `POST` | `/api/tts` | Text-to-speech audio generation | Audio / JSON |
| `POST` | `/api/tts/stream` | Streaming text-to-speech | Stream |
| `POST` | `/api/scorecard` | Generate post-interview `SessionScorecard` | JSON |
| `POST` | `/api/docs/analyze` | Analyze uploaded documents (`serverDocs.ts`) | JSON |
| `POST` | `/api/chat/stream` | Streaming Gemini Career Coach chat | SSE (`text/event-stream`) |

### Example: `GET /api/health`
**Response (`200 OK`)**:
```json
{
  "ok": true,
  "status": "healthy"
}
```

## 3. WebSocket Endpoints

| Path | Handler | Purpose |
| --- | --- | --- |
| `/ws/live-interview` | `liveInterviewWss` | Bidirectional duplex voice mock interview via Gemini Live |
| `/ws/live-translate` | `liveTranslateWss` | Real-time 74-language live audio/text translation |

## 4. Related Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [USER_FLOW.md](./USER_FLOW.md)
- [SECURITY.md](./SECURITY.md)
