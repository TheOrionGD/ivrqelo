# Product Requirements Document (PRD) — Ivrqelo

## 1. Product Overview & Vision
**Ivrqelo** is an intelligent AI interview copilot designed to assist candidates across the entire interview lifecycle—from resume optimization and company research to real-time live call assistance, 74-language live translation, duplex voice mock interviews, and post-session performance analytics.

## 2. Problem Statement & Objectives
Candidates face high cognitive load during technical, behavioral, and cross-lingual interviews, as well as fragmented tooling for resume tailoring, document analysis, and mock practice.
- **Objective 1**: Provide low-latency, grounded real-time interview cues via streaming SSE (`/api/copilot/stream`) and audio transcription (`/api/transcribe`).
- **Objective 2**: Enable realistic, bidirectional voice mock interviews using Gemini Live WebSockets (`/ws/live-interview`).
- **Objective 3**: Centralize career preparation (ATS Resume Studio, Job Targets, Prepared Q&As, Docs Analyzer, Interview Calendar, and Gemini Career Coach) in a single workspace.

## 3. Target Users & Personas
- **Job Candidates (Technical & Non-Technical)**: Preparing for Behavioral, System Design, Technical Coding, Product Strategy, and Leadership interviews.
- **Multilingual Candidates**: Requiring real-time 74-language live translation (`/ws/live-translate`) during interviews.
- **Career Switchers / Active Applicants**: Tailoring resumes to specific job descriptions and tracking scheduled interviews.

## 4. Functional Requirements
| ID | Requirement | Status |
| --- | --- | --- |
| FR-1 | **Live Copilot**: Real-time SSE streaming cues (`fast`, `expert`, `concise`), audio transcription, and 74-language live translation. | Implemented |
| FR-2 | **Mock Interview**: Duplex voice mock interviews via `/ws/live-interview`, turn-based fallback (`/api/mock/turn`), and TTS (`/api/tts`, `/api/tts/stream`). | Implemented |
| FR-3 | **ATS Resume Studio**: Parse uploaded resumes (`/api/resume/parse`), edit structured profiles, optimize sections (`/api/resume/optimize`), and export (`onyx`, `executive`, `classic`, `engineering` templates). | Implemented |
| FR-4 | **Job Descriptions & Company Research**: Manage job targets and run AI company research (`/api/prep/research`). | Implemented |
| FR-5 | **Prepared Answers**: Generate tailored interview questions (`/api/prep/generate-questions`) and draft talking points (`/api/prepared/draft`). | Implemented |
| FR-6 | **Docs Analyzer**: Analyze uploaded PDF, DOCX, XLSX, and text documents (`/api/docs/analyze`). | Implemented |
| FR-7 | **Analytics & Scorecards**: Generate post-session AI scorecards (`/api/scorecard`) and track performance history. | Implemented |
| FR-8 | **Interview Calendar Tracker**: Schedule interviews and trigger local browser/UI alerts. | Implemented |
| FR-9 | **Gemini Career Coach**: Persistent streaming chat drawer (`/api/chat/stream`). | Implemented |
| FR-10 | **Account, Billing, Plan & Credits**: UI views for subscription, billing, credits, and account profile. | Partially Implemented (UI + local `localStorage` state only; no payment gateway or backend auth) |

## 5. Non-Functional Requirements
- **Security**: `GEMINI_API_KEY` must remain strictly server-side in `server.ts` and never be exposed to `VITE_*` variables.
- **Responsiveness**: Real-time streaming (SSE) and WebSocket audio/text streaming for low-latency feedback.
- **Portability**: Support both same-origin deployment (Render) and split-origin deployment via `VITE_API_BASE_URL` and `ALLOWED_ORIGINS`.

## 6. Product Scope & Limitations
- **In Scope**: Single-user browser workspace with `localStorage` persistence, server-side Gemini API proxying, and real-time audio/text WebSockets.
- **Out of Scope / Current Limitations**:
  - No server-side database (all user data is stored in browser `localStorage`).
  - No user authentication, OAuth, or multi-tenant access control.
  - No real payment processor integration for Plan/Billing/Credits views.

## 7. Dependencies & Constraints
- Requires a valid `GEMINI_API_KEY` on the backend.
- Browser microphone permission (`microphone` in `metadata.json`) is required for live audio capture and voice mock interviews.

## 8. Related Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
- [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md)
- [TASK.md](./TASK.md)
