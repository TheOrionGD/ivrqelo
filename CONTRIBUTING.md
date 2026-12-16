# Contributing to Ivrqelo

## 1. Prerequisites
- **Node.js** (v22+ recommended)
- **npm**
- A **Google Gemini API key** (`GEMINI_API_KEY`)

## 2. Development Setup
```bash
npm install --include=dev
cp .env.example .env
# Add your GEMINI_API_KEY to .env
npm run dev
```

## 3. Verification Before Submitting Changes
All changes must pass TypeScript type-checking and the Vite production build:
```bash
npm run lint
npm run build
```

## 4. Workflow & Conventions
- **Branches**: Use descriptive branch names such as `feat/<topic>`, `fix/<topic>`, or `docs/<topic>`.
- **Commits**: Write clear, imperative commit messages summarizing the change.
- **Security**: Never commit `.env`, API keys, or secrets. Keep all Gemini API calls server-side in `server.ts`.
- **Documentation**: Update [API_DOCUMENTATION.md](./API_DOCUMENTATION.md), [DATABASE_SCHEMA.md](./DATABASE_SCHEMA.md), or [TASK.md](./TASK.md) when modifying endpoints, `localStorage` keys, or features.
