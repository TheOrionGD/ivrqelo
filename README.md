<table align="center" width="100%">
  <tr>
    <td align="center" style="border: 2px solid #C9A227; padding: 28px; background-color: #414A4C;">
      <h1 align="center"><strong>Ivrqelo</strong></h1>
      <p align="center">
        <em>Intelligent AI Interview Copilot for Real-Time Call Assistance, 74-Language Live Translation, Gemini Live Duplex Voice Mock Interviews, and ATS Resume Building</em>
      </p>
    </td>
  </tr>
</table>

---

<p align="center">
  <img src="src/assets/images/hero_interview_candidate_1797136302193.jpg" alt="Ivrqelo — Project Banner" width="100%" />
</p>

---

<p align="center">
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-Unlicensed-C9A227?style=flat-square" alt="License" /></a>
  <img src="https://img.shields.io/badge/Status-Production%20Ready%20(Build%20Verified)-C0C0C0?style=flat-square" alt="Status" />
  <img src="https://img.shields.io/badge/Built%20With-React%2019%20%2B%20Express%20%2B%20Gemini%20API-D4AF77?style=flat-square" alt="Technology" />
</p>

---

<p align="center">
  <strong>A full-stack TypeScript & React interview preparation and real-time copilot platform powered by the Google Gemini API.</strong>
</p>

---

## 1. Project Title and Tagline

### Ivrqelo

**Ivrqelo** is a full-stack AI interview copilot and career preparation platform built with React 19, TypeScript, Vite 8, Express, WebSockets (`ws`), and the Google Gemini SDK (`@google/genai`). It addresses the fragmented tooling and high cognitive load candidates face across technical, behavioral, and multilingual interviews by unifying real-time call assistance, 74-language live translation, duplex voice mock interviews, ATS resume optimization, document analysis, and performance scorecards in a single workspace.

**Tagline:** *Your intelligent AI interview copilot for real-time call assistance, 74-language live translation, and Gemini Live mock interviews.*

| Project information | Details |
|---|---|
| Project name | Ivrqelo |
| Project category | Full-Stack Web Application (SPA + Express/WebSocket Proxy) |
| Primary domain | AI Career Preparation & Real-Time Interview Assistance |
| Development status | Build & Typecheck Verified (Single-User `localStorage` Persistence) |
| Primary language | TypeScript |
| Main framework | React 19 + Express 4 |
| Repository | https://github.com/TheOrionGD/ivrqelo |
| License | Unlicensed (All rights reserved; see [LICENSE](LICENSE)) |

### Project identity

Unlike generic chat wrappers, Ivrqelo combines low-latency Server-Sent Events (SSE) streaming, bidirectional Gemini Live WebSockets for duplex voice interviews and 74-language translation, client-side document parsing (`mammoth`, `xlsx`, `jszip`), and a Three.js 3D stage (`IvrqeloStage3D.tsx`) into a unified candidate workspace.

### Project objectives

1. Deliver low-latency, grounded real-time interview cues via SSE (`/api/copilot/stream`) and audio transcription (`/api/transcribe`).
2. Provide realistic bidirectional voice mock interviews (`/ws/live-interview`) and 74-language live translation (`/ws/live-translate`).
3. Centralize ATS resume building, job target research, prepared Q&As, document analysis, and interview scheduling in a single browser workspace.
4. Keep `GEMINI_API_KEY` strictly server-side behind Express and WebSocket origin checks.

---

## 2. Visual Showcase

### Primary application preview

![Primary application preview](src/assets/images/hero_interview_candidate_1797136302193.jpg)

*Figure 1: Ivrqelo hero visual asset used in the landing experience.*

### Additional visual references

| Preview | Description |
|---|---|
| ![Cross-platform studio](src/assets/images/cross_platform_studio_1797136300330.jpg) | Cross-platform studio visual asset (`src/assets/images/cross_platform_studio_1797136300330.jpg`) |
| ![Mock interviewer portrait](src/assets/images/mock_interviewer_portrait_1797136300523.jpg) | Mock interviewer portrait asset (`src/assets/images/mock_interviewer_portrait_1797136300523.jpg`) |

### Architecture preview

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

*Figure 2: Verified client-server proxy and WebSocket architecture.*

### Visual asset information

- Main interface: Landing view (`LandingPage.tsx`) transitioning into `WorkspaceShell.tsx`
- Navigation: 14 workspace tabs (`overview`, `copilot`, `mock`, `calendar`, `records`, `resumes`, `jds`, `prepared`, `docs`, `subscription`, `billing`, `credits`, `account`, `lab`) + `GeminiChatbotDrawer`
- Primary workflow: Configure resume & job target -> run Live Copilot or Mock Interview -> review `SessionScorecard`
- Responsive behavior: Responsive Tailwind CSS v4 layouts across desktop and mobile viewports
- Design characteristics: Dark obsidian/slate canvas (`#09090B` / `#0F172A`) with Silver (`#C0C0C0` / `#E2E8F0`) and Gold (`#D4AF37` / `#C9A227`) accents

---

## 3. About the Project

### Project overview

Ivrqelo is built as a single-user browser workspace backed by an Express + WebSocket proxy server (`server.ts`, `serverDocs.ts`). All Gemini AI calls—text generation, SSE streaming, TTS, document analysis, and Gemini Live WebSocket sessions—are executed server-side.

### Problem statement

Candidates preparing for high-stakes interviews often juggle separate tools for resume tailoring, company research, mock interviews, document review, and live call assistance, while exposing API keys if AI calls are made directly from the browser.

### Proposed solution

Ivrqelo unifies these workflows into a single React 19 SPA with `localStorage` persistence (`src/utils/storage.ts`) and routes all AI requests through a Node.js/Express backend (`server.ts`).

### Target audience

| Audience | Requirement | Relevant functionality |
|---|---|---|
| Technical & Behavioral Candidates | Real-time structured cues & mock practice | Live Copilot (`/api/copilot/stream`), Mock Interview (`/ws/live-interview`) |
| Multilingual Candidates | Real-time cross-language translation | 74-language Live Translation (`/ws/live-translate`) |
| Active Job Seekers | ATS resume tailoring & interview tracking | Resume Studio, Job Descriptions, Interview Calendar |

### Project scope

**Included in the current implementation**

- Live Copilot with SSE streaming, audio transcription, and 74-language live translation
- Duplex voice Mock Interview (`/ws/live-interview`), turn-based fallback (`/api/mock/turn`), and TTS (`/api/tts`, `/api/tts/stream`)
- ATS Resume Studio, Job Descriptions research, Prepared Answers, Docs Analyzer, Analytics Scorecards, Interview Calendar, and Gemini Career Coach Drawer

**Partially implemented**

- Plan, Billing, Credits, and Account views (`PlanBillingCreditsViews.tsx`, `AccountView.tsx`) — UI and local state only; no payment gateway or backend auth

**Outside the current implementation**

- Server-side database (SQL/NoSQL) and cross-device cloud sync
- User authentication, OAuth, and multi-tenant access control

### Current implementation status

`npm install --include=dev`, `npm run lint` (`tsc --noEmit`), and `npm run build` (`vite build`) all pass with exit code `0`. Live Gemini API responses require a valid `GEMINI_API_KEY` at runtime.

---

## 4. Why This Project Matters

### Practical problem

Interview preparation and live call assistance require low-latency AI feedback, structured context (resume + job description + project deep-dives), and secure API key handling.

### Existing challenges

1. **Fragmented Tooling:** Separate apps for resume editing, company research, and mock interviews.
2. **Client-Side Key Exposure:** Calling AI APIs directly from the browser leaks API keys.
3. **High-Latency Turnaround:** Standard request/response cycles feel sluggish during live conversations.

### Project approach

Ivrqelo solves these with SSE streaming (`/api/copilot/stream`, `/api/chat/stream`), binary/JSON WebSockets (`/ws/live-interview`, `/ws/live-translate`), and a server-side `@google/genai` proxy.

### Expected benefits

| Area | Expected benefit | Implementation evidence |
|---|---|---|
| Security | `GEMINI_API_KEY` never exposed to browser | `server.ts` + `.env.example` |
| Latency | Incremental SSE & duplex WebSocket streaming | `/api/copilot/stream`, `/ws/live-interview` |
| Persistence | Zero-setup local state across 12 storage keys | `src/utils/storage.ts` |

### Limitations and practical considerations

- Clearing browser `localStorage` removes saved resumes, job targets, scorecards, and chat history.
- No automated unit/E2E test suite is configured in `package.json`.

---

## 5. Key Features

### Feature 01 — Live Copilot & 74-Language Translation

**Purpose:** Provide real-time interview assistance and live translation during calls.

**Description:** Streams tailored interview cues (`fast`, `expert`, `concise`) grounded in the user's active resume, job target, and prepared Q&As, alongside audio transcription and 74-language live translation.

**How it works:**

1. User selects an active resume and job target and grants microphone access.
2. Audio/transcripts are sent to `/api/transcribe` or `/ws/live-translate`.
3. `/api/copilot/stream` streams SSE cues rendered via `CueMarkdown.tsx`.

**Technical implementation:** `src/components/LiveCopilot.tsx`, `server.ts` (`/api/copilot/stream`, `/api/transcribe`, `/ws/live-translate`).

**User benefit:** Low-latency, context-aware talking points during live interviews.

**Implementation status:** `IMPLEMENTED_AND_VERIFIED` (build & wiring verified; runtime requires `GEMINI_API_KEY`).

### Feature 02 — Gemini Live Duplex Voice Mock Interview

**Purpose:** Simulate realistic voice and text mock interviews.

**Description:** Supports bidirectional audio streaming over `/ws/live-interview`, turn-based fallback via `/api/mock/turn`, and TTS playback via `/api/tts` and `/api/tts/stream`.

**How it works:**

1. User selects an interview type (`Behavioral`, `System Design`, `Technical Coding`, `Product Strategy`, `Leadership`).
2. Client connects to `/ws/live-interview` (or falls back to `/api/mock/turn`).
3. Session ends with an AI-generated `SessionScorecard` via `/api/scorecard`.

**Technical implementation:** `src/components/MockInterview.tsx`, `src/utils/liveAudio.ts`, `src/utils/streamingTtsPlayer.ts`, `server.ts`.

**User benefit:** Realistic voice practice with structured post-session scoring.

**Implementation status:** `IMPLEMENTED_AND_VERIFIED` (build & wiring verified; runtime requires `GEMINI_API_KEY`).

### Feature 03 — ATS Resume Studio & Docs Analyzer

**Purpose:** Parse, optimize, and export ATS-ready resumes and analyze supporting documents.

**Description:** Parses uploaded resumes (`/api/resume/parse`), optimizes sections (`/api/resume/optimize`), supports 4 templates (`onyx`, `executive`, `classic`, `engineering`), and analyzes PDF/DOCX/XLSX/text files (`/api/docs/analyze`).

**How it works:**

1. User uploads a resume or document.
2. Client/server extracts text (`mammoth`, `xlsx`, `serverDocs.ts`) and calls Gemini endpoints.
3. Structured `ResumeProfile` or `AnalyzedDocument` is saved to `localStorage`.

**Technical implementation:** `src/components/ResumeStudio.tsx`, `src/components/DocumentsAnalyzerView.tsx`, `serverDocs.ts`.

**User benefit:** Centralized resume tailoring and document insights.

**Implementation status:** `IMPLEMENTED_AND_VERIFIED` (build & wiring verified).

### Feature inventory

| Feature | Module | Status | Verification evidence |
|---|---|---|---|
| Live Copilot & Translation | `LiveCopilot.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Mock Interview & TTS | `MockInterview.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| ATS Resume Studio | `ResumeStudio.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Docs Analyzer | `DocumentsAnalyzerView.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Job Descriptions & Research | `JobDescriptionsView.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Prepared Answers | `PreparedAnswersView.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Gemini Career Coach | `GeminiChatbotDrawer.tsx` | Implemented | `tsc --noEmit` & `vite build` pass |
| Plan / Billing / Credits / Account | `PlanBillingCreditsViews.tsx` | Partially Implemented | UI + `localStorage` only |

### Supporting capabilities

- Interview Calendar Tracker (`InterviewCalendarTracker.tsx`) with local alert notifications (`interviewAlerts.ts`)
- Analytics & Scorecards (`AnalyticsView.tsx`)
- Motion Studio (`MotionStudioView.tsx`) and 3D WebGL Stage (`IvrqeloStage3D.tsx`)

---

## 6. How It Works

### System execution overview

`server.ts` loads environment variables via `dotenv`, initializes Express (`25mb` JSON limit) with CORS origin checks, mounts either Vite dev middleware (development) or static `dist/` files (production), and attaches `ws` WebSocket servers for `/ws/live-interview` and `/ws/live-translate`.

### Primary execution lifecycle

```mermaid
flowchart TD
    A["server.ts Startup (dotenv + Express)"] --> B["CORS & Origin Validation"]
    B --> C["Mount Vite Dev Middleware or Static dist/"]
    C --> D["Attach WebSockets (/ws/live-interview, /ws/live-translate)"]
    D --> E["React SPA Loads localStorage State"]
    E --> F["User Triggers Copilot, Mock, Resume, or Docs Action"]
    F --> G["Express / WS Proxies Request to @google/genai"]
    G --> H["SSE / JSON / Audio Streamed Back to Client"]
    H --> I["UI Updates & Persists to localStorage"]
```

### Request processing

1. **Input:** JSON, audio blobs, or WebSocket frames from `src/utils/apiClient.ts`.
2. **Validation:** Origin checks (`ALLOWED_ORIGINS`, `APP_URL`) and payload checks in `server.ts`.
3. **Processing:** `@google/genai` SDK calls and `serverDocs.ts` document parsing.
4. **Persistence:** Client-side `localStorage` via `src/utils/storage.ts`.
5. **Response:** JSON, `text/event-stream` (SSE), audio streams, or WebSocket frames.
6. **Error handling:** HTTP error status codes and UI error states.

### Component interaction

Frontend components call `apiUrl("/api/...")` and `wsUrl("/ws/...")` from `src/utils/apiClient.ts`, which resolve to relative paths on same-origin deployments or `VITE_API_BASE_URL` on split deployments.

### Data lifecycle

Data is created/edited in React state, persisted synchronously to `localStorage` under 12 versioned keys, and never stored in a server-side database.

### Failure handling

`safeParse<T>` in `src/utils/storage.ts` prevents corrupted `localStorage` entries from crashing the app.

---

## 7. Technology Stack

### Technology overview

| Layer | Technology | Version | Purpose |
|---|---|---|---|
| Language | TypeScript | `^7.0.2` | Frontend & backend type safety |
| Frontend | React | `^19.0.1` | UI component framework |
| Backend | Express | `^4.21.2` | REST/SSE API & static serving |
| WebSockets | ws | `^8.23.2` | Duplex live interview & translation |
| AI SDK | `@google/genai` | `^2.4.0` | Gemini text, SSE, TTS & Live API |
| Styling | Tailwind CSS | `^4.3.3` | Utility-first styling |
| 3D / Motion | Three.js / GSAP / Motion | `^0.187.0` / `^3.15.1` / `^12.23.24` | 3D stage & animations |
| Build | Vite + esbuild | `^8.3.0` / `^0.28.2` | Bundling & dev server |
| Deployment | Render | Node (`render.yaml`) | Cloud hosting |

### Programming languages

TypeScript across both `src/` (frontend) and `server.ts` / `serverDocs.ts` (backend).

### Frontend technologies

React 19, Vite 8, Tailwind CSS v4, Three.js, GSAP, Lenis, Motion, Split-Type, Lucide React, `mammoth`, `xlsx`, `jszip`.

### Backend technologies

Node.js (verified on `v26.13.1`), Express 4, `ws`, `tsx`, `dotenv`.

### Database and storage

Browser `localStorage` (`src/utils/storage.ts`). No server-side database is used.

### External integrations

| Integration | Purpose | Connection method | Status |
|---|---|---|---|
| Google Gemini API | AI generation, SSE, TTS, Live | `@google/genai` (server-side) | Configured (requires `GEMINI_API_KEY`) |

### Development and build tools

`npm`, `tsc --noEmit` (`npm run lint`), `vite build` (`npm run build`), `tsx` (`npm run dev`).

---

## 8. Application Preview

### Interface overview

The application opens on `LandingPage.tsx` with a 3D Three.js stage and `LiveShowcaseConsole.tsx`, then transitions into `WorkspaceShell.tsx` with 14 specialized tabs and a slide-over `GeminiChatbotDrawer`.

### Responsive behavior

Built with Tailwind CSS v4 responsive utilities for desktop and mobile viewports.

---

## 9. Getting Started

### Prerequisites

| Requirement | Minimum version | Purpose |
|---|---|---|
| Node.js | v22+ (verified v26.13.1) | Runtime for `server.ts` & Vite |
| npm | v10+ | Package management |
| `GEMINI_API_KEY` | — | Required for all Gemini AI endpoints |

### Clone the repository

```bash
git clone https://github.com/TheOrionGD/ivrqelo.git
cd ivrqelo
```

### Install dependencies

```bash
npm install --include=dev
```

### Environment configuration

```bash
cp .env.example .env
```

| Variable | Required | Purpose |
|---|---|---|
| `GEMINI_API_KEY` | Yes | Server-side Google Gemini API key |
| `PORT` | No | Server port (defaults to `3000`) |
| `APP_URL` | No | Public URL where the service is hosted |
| `ALLOWED_ORIGINS` | No | Comma-separated allowed CORS/WS origins |
| `VITE_API_BASE_URL` | No | Backend URL when frontend/backend are split |

Never commit real credentials or secrets.

### Start the development environment

```bash
npm run dev
```

### Build the application

```bash
npm run lint
npm run build
```

### Verify installation

`npm run lint` and `npm run build` exit with code `0`. In production, `GET /api/health` is configured as the health check endpoint in [render.yaml](render.yaml).

### Troubleshooting

| Problem | Possible cause | Resolution |
|---|---|---|
| `ERESOLVE` on `npm install` | Outdated `esbuild` version | Ensure `esbuild` is `^0.28.2` in `package.json` |
| AI endpoints fail | Missing `GEMINI_API_KEY` | Set `GEMINI_API_KEY` in `.env` |

---

## 10. How to Use

### Initial access

Open the application in a browser; no login is required. Click **Enter Workspace** on the landing page to access `WorkspaceShell`.

### Main application workflow

1. Add or parse a resume in **Resume Studio** (`resumes`).
2. Add a target role and run company research in **Job Descriptions** (`jds`).
3. Launch **Live Copilot** (`copilot`) or **Mock Interview** (`mock`).
4. Review generated **Scorecards** in `records` and track upcoming interviews in `calendar`.

---

## 11. Project Highlights

### Engineering highlights

- **Strict Server-Side AI Proxy:** `GEMINI_API_KEY` is isolated in `server.ts` and never bundled into `dist/`.
- **Dual Real-Time Transport:** Combines SSE (`/api/copilot/stream`, `/api/chat/stream`) with binary/JSON WebSockets (`/ws/live-interview`, `/ws/live-translate`).
- **Zero-Backend-DB Persistence:** 12 versioned `localStorage` keys in `src/utils/storage.ts`.

### Implementation status summary

| Area | Status | Notes |
|---|---|---|
| TypeScript & Vite Build | Verified | `tsc --noEmit` and `vite build` pass |
| REST/SSE & WebSocket Wiring | Verified | All 14 REST + 2 WS routes match `src/` |
| Billing / Auth | Partially Implemented | UI + `localStorage` only |

---

## 12. Technical Overview

### Project structure

```text
p:\ai/
├── public/
│   ├── assets/
│   └── manifest.webmanifest
├── src/
│   ├── assets/images/
│   ├── components/
│   │   ├── landing/
│   │   ├── motion/
│   │   ├── three/
│   │   ├── ui-kit/
│   │   └── *.tsx
│   ├── data/
│   ├── utils/
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── .env.example
├── .gitignore
├── package.json
├── render.yaml
├── server.ts
├── serverDocs.ts
├── tsconfig.json
├── vite.config.ts
└── README.md
```

### Module responsibilities

| Module | Responsibility | Main implementation |
|---|---|---|
| Backend Server | REST/SSE, WebSockets, static `dist/` | `server.ts`, `serverDocs.ts` |
| Workspace UI | 14 tabs & Career Coach drawer | `src/components/WorkspaceShell.tsx` |
| Client Storage | `localStorage` persistence | `src/utils/storage.ts` |
| API Client | URL/WS resolution | `src/utils/apiClient.ts` |

---

## 13. Security and Reliability

- **Secret Management:** `GEMINI_API_KEY` is loaded server-side via `dotenv`.
- **Origin Controls:** `ALLOWED_ORIGINS` and `APP_URL` restrict cross-origin requests.
- **Known Limitations:** No user authentication, no per-IP rate limiting, and no server-side database. See [SECURITY.md](SECURITY.md).

---

## 14. Testing and Deployment

### Build verification

```bash
npm run lint
npm run build
```

### Deployment architecture

Configured in [render.yaml](render.yaml) (`ivrqelo-backend`, Node starter plan, `npx tsx server.ts`, health check `/api/health`).

---

## 15. Future Improvements

1. **Code Splitting:** Split `IvrqeloStage3D.tsx` and Three.js into dedicated async chunks to reduce main bundle size.
2. **Automated Testing:** Add Vitest/Playwright unit and E2E tests.
3. **Auth & Cloud Persistence:** Add user authentication and a server-side database for cross-device sync.

---

## 16. Skills Demonstrated

| Skill | Application in this project | Evidence |
|---|---|---|
| Full-Stack TypeScript | Unified React 19 + Express 4 codebase | `src/`, `server.ts` |
| Real-Time Streaming | SSE & WebSocket audio/text pipelines | `server.ts`, `LiveCopilot.tsx`, `MockInterview.tsx` |
| AI SDK Integration | `@google/genai` text, TTS, docs, and Live API | `server.ts`, `serverDocs.ts` |

---

## 17. Author Profile

### Project author

**TheOrionGD**

Creator and maintainer of the Ivrqelo repository.

### Profiles

- GitHub: [https://github.com/TheOrionGD](https://github.com/TheOrionGD)
- LinkedIn: [https://www.linkedin.com/in/theoriongd/](https://www.linkedin.com/in/theoriongd/)

---

## 18. License and Acknowledgements

### License

No open-source license has been selected or authorized for this repository yet. See [LICENSE](LICENSE).

### Third-party acknowledgements

| Resource | Purpose | Attribution or license |
|---|---|---|
| Google Gemini API (`@google/genai`) | AI generation, TTS & Live | Google |
| React / Vite / Tailwind CSS / Three.js | Frontend framework, build & 3D | Open-source dependencies in `package.json` |

### Final note

Ivrqelo is build-verified (`tsc --noEmit` and `vite build` pass) with all REST, SSE, and WebSocket bonds aligned between `src/` and `server.ts`.

---

<p align="center">
  <sub>Powered by React 19, TypeScript, Express, WebSockets & Google Gemini API · Developed and maintained by <a href="https://github.com/TheOrionGD">TheOrionGD</a></sub>
</p>

<p align="center">
  <sub>Part of TheOrionGD Product Line · Ivrqelo</sub>
</p>
