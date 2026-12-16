# Database Schema Documentation — Ivrqelo

## 1. Storage Technology
Ivrqelo **does not use a server-side SQL or NoSQL database**. All persistent application state is stored client-side in browser `localStorage`, managed by [src/utils/storage.ts](./src/utils/storage.ts) and typed in [src/types.ts](./src/types.ts).

## 2. `localStorage` Keys & Entities
| Key | TypeScript Type | Description |
| --- | --- | --- |
| `subcue_resumes_v3` | `ResumeProfile[]` | Saved ATS resumes, experience, education, skills, template, paper size |
| `subcue_jobs_v3` | `JobTarget[]` | Target companies, roles, job descriptions, and company summaries |
| `subcue_scorecards_v3` | `SessionScorecard[]` | Post-interview AI performance scorecards |
| `subcue_prep_context_v3` | `InterviewPrepContext` | Active company, role, projects, prepared Q&As, silence cutoff, response style |
| `subcue_settings_v3` | `SubcueSettings` | Copilot model mode, audio/UI preferences |
| `subcue_user_v3` | `UserProfile` | Local user profile and preferences |
| `ivrqelo_docs_v1` | `AnalyzedDocument[]` | Analyzed documents and extracted insights |
| `ivrqelo_chat_v1` | `ChatMessage[]` | Gemini Career Coach conversation history |
| `ivrqelo_scheduled_interviews_v1` | `ScheduledInterview[]` | Scheduled interview events |
| `ivrqelo_notified_alerts_v1` | `string[]` | IDs of interview alerts already triggered |
| `subcue_active_resume_v3` | `string` | ID of the currently selected `ResumeProfile` |
| `subcue_active_job_v3` | `string` | ID of the currently selected `JobTarget` |

## 3. Core Entity: `ResumeProfile`
```json
{
  "id": "res_001",
  "title": "Senior Backend Engineer",
  "isDefault": true,
  "fullName": "Alex Rivera",
  "headline": "Distributed Systems Engineer",
  "email": "alex@example.com",
  "phone": "+1-555-0100",
  "location": "San Francisco, CA",
  "linkedin": "https://linkedin.com/in/alexrivera",
  "website": "https://alexrivera.dev",
  "summary": "8+ years building low-latency Node.js and Go services.",
  "skills": ["TypeScript", "Node.js", "PostgreSQL"],
  "experience": [],
  "education": [],
  "template": "onyx",
  "paperSize": "letter",
  "updatedAt": "2026-12-16T09:00:00.000Z"
}
```

## 4. Data Lifecycle & Integrity
- **Read/Write**: `safeParse<T>` in `src/utils/storage.ts` guards against malformed JSON by returning a typed fallback.
- **Limitations**: Data is bound to the user's browser origin; no cross-device sync or server-side backup exists.

## 5. Related Documentation
- [ARCHITECTURE.md](./ARCHITECTURE.md)
- [PRD.md](./PRD.md)
