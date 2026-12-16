# Technology Stack Documentation — Ivrqelo

## 1. Programming Languages
- **TypeScript** (`^7.0.2` in `devDependencies`) — Frontend React components, utilities, and Express/WebSocket backend (`server.ts`, `serverDocs.ts`).
- **CSS** — Tailwind CSS v4 (`src/index.css`).

## 2. Frontend Frameworks & Libraries
| Technology | Version | Purpose |
| --- | --- | --- |
| `react` / `react-dom` | `^19.0.1` | Core UI framework |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.3` | Utility-first styling |
| `three` | `^0.187.0` | 3D WebGL stage (`IvrqeloStage3D.tsx`) |
| `gsap` | `^3.15.1` | Timeline & scroll animations |
| `motion` | `^12.23.24` | Declarative React animations |
| `lenis` | `^1.3.30` | Smooth scrolling |
| `split-type` | `^0.3.4` | Text splitting for typography animations |
| `lucide-react` | `^0.546.0` | Iconography |
| `mammoth` | `^1.13.1` | Client-side DOCX parsing |
| `xlsx` | `^0.18.5` | Client-side spreadsheet parsing |
| `jszip` | `^3.10.2` | ZIP archive handling |

## 3. Backend Runtime & Frameworks
- **Node.js** (verified on `v26.13.1`)
- **Express** (`^4.21.2`) — HTTP server, REST API, SSE streaming, and static `dist/` serving.
- **ws** (`^8.23.2`) — WebSocket server for `/ws/live-interview` and `/ws/live-translate`.
- **tsx** (`^4.21.0`) — TypeScript execution for `npm run dev` and Render production `startCommand`.
- **dotenv** (`^17.2.3`) — Environment variable loading from `.env`.

## 4. AI / ML Integration
- **`@google/genai`** (`^2.4.0`, installed `2.32.0`) — Server-side Google Gemini API integration for text generation, streaming SSE, TTS, document analysis, and Gemini Live WebSocket sessions.

## 5. Database & Authentication
- **Database**: None (server-side). All user state is persisted in browser `localStorage` (`src/utils/storage.ts`).
- **Authentication**: None implemented. Origin-based CORS/WebSocket filtering is configured via `ALLOWED_ORIGINS` and `APP_URL`.

## 6. Build Tools & Infrastructure
- **Vite** (`^8.3.0`, installed `8.4.4`) + `@vitejs/plugin-react` (`^6.1.1`)
- **esbuild** (`^0.28.2`)
- **Render** ([render.yaml](./render.yaml)) — Node web service (`ivrqelo-backend`) with health check at `/api/health`.

## 7. Related Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
