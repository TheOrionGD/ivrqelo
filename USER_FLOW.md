# User Journey Documentation — Ivrqelo

## 1. User Roles & Authentication
- **Role**: Single-user candidate workspace.
- **Authentication**: No login or registration is required; user profile and preferences are initialized from `DEFAULT_USER_PROFILE` and persisted in `localStorage`.

## 2. Main Navigation Flow (Silver & Gold Identity)

```mermaid
flowchart TD
  classDef silver fill:#1E293B,stroke:#C0C0C0,stroke-width:2px,color:#E2E8F0
  classDef gold fill:#0F172A,stroke:#D4AF37,stroke-width:2px,color:#FDE68A

  Landing["Landing Page<br/>(IvrqeloStage3D + LiveShowcaseConsole)"]:::silver
  Workspace["Workspace Shell"]:::gold
  Overview["Overview Dashboard"]:::silver
  Copilot["Live Copilot<br/>(SSE + /ws/live-translate)"]:::gold
  Mock["Mock Interview<br/>(/ws/live-interview + TTS)"]:::gold
  Prep["Prep Tools<br/>(Resumes, JDs, Prepared, Docs, Calendar)"]:::silver
  Coach["Gemini Career Coach Drawer<br/>(/api/chat/stream)"]:::gold

  Landing -->|Enter Workspace| Workspace
  Workspace --> Overview
  Workspace --> Copilot
  Workspace --> Mock
  Workspace --> Prep
  Workspace --> Coach
```

## 3. Core Feature Journeys
1. **Live Copilot**: User selects a job target & resume -> grants microphone permission -> starts session -> receives streaming SSE cues (`/api/copilot/stream`) and optional 74-language translation (`/ws/live-translate`) -> ends session to generate a `SessionScorecard` (`/api/scorecard`).
2. **Mock Interview**: User picks interview type (`Behavioral`, `System Design`, `Technical Coding`, `Product Strategy`, `Leadership`) -> connects via `/ws/live-interview` (or `/api/mock/turn` fallback) -> receives voice/text feedback -> generates scorecard.
3. **ATS Resume Studio**: User uploads or creates a resume -> parses via `/api/resume/parse` -> optimizes via `/api/resume/optimize` -> exports using selected template (`onyx`, `executive`, `classic`, `engineering`).

## 4. Related Documentation
- [PRD.md](./PRD.md)
- [ACCEPTANCE_CRITERIA.md](./ACCEPTANCE_CRITERIA.md)
- [API_DOCUMENTATION.md](./API_DOCUMENTATION.md)
