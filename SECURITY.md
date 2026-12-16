# Security Policy — Ivrqelo

## 1. Security Architecture Overview
- **Secret Isolation**: `GEMINI_API_KEY` is stored exclusively on the backend (`server.ts`) via environment variables and is never exposed to the browser or `VITE_*` variables.
- **Origin Controls**: CORS and WebSocket connections are restricted using `ALLOWED_ORIGINS` and `APP_URL` when configured.
- **Client-Side Storage**: User data (resumes, job targets, chat history, scorecards) is stored in browser `localStorage` rather than a centralized server database.

## 2. Known Security Limitations
- **No User Authentication**: The application does not currently implement user login, OAuth, or session tokens.
- **No Rate Limiting**: Express endpoints do not currently enforce per-IP rate limiting.

## 3. Reporting a Vulnerability
If you discover a security vulnerability, please **do not** open a public issue with exploit details. Report it privately to the repository maintainer (`TheOrionGD`) via GitHub private vulnerability reporting or direct contact.
