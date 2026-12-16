# UI/UX Design Documentation — Ivrqelo

## 1. Design Philosophy & Principles
Ivrqelo is designed as a high-contrast, precision-focused AI workspace. The interface balances atmospheric 3D/motion storytelling on the landing page with a distraction-free, dark-mode operational workspace for live interviews.

## 2. Colour Palette & Typography
- **Brand Identity (Silver & Gold)**:
  - **Primary Dark Canvas**: Deep slate/obsidian (`#09090B` / `#0F172A`)
  - **Silver Accents**: `#E2E8F0` / `#C0C0C0` for primary typography, borders, and structural highlights
  - **Gold Accents**: `#D4AF37` / `#F59E0B` for active states, primary CTAs, and live status indicators
- **Styling Engine**: Tailwind CSS v4 (`@tailwindcss/vite`) configured via `src/index.css`.

## 3. Spacing, Sizing & Layout System
- **Landing View (`landing`)**: Full-bleed responsive sections with smooth scrolling (`lenis`), 3D stage (`src/components/three/IvrqeloStage3D.tsx`), and interactive showcase console (`src/components/landing/LiveShowcaseConsole.tsx`).
- **Workspace View (`workspace`)**: Persistent navigation shell (`src/components/WorkspaceShell.tsx`) with a sidebar/header and main content area supporting 14 tabs (`overview`, `copilot`, `mock`, `calendar`, `records`, `resumes`, `jds`, `prepared`, `docs`, `subscription`, `billing`, `credits`, `account`, `lab`) plus a slide-over `GeminiChatbotDrawer`.

## 4. Component Design & Reusable Patterns
- **UI Kit (`src/components/ui-kit/`)**: Modular primitives organized into:
  - `AiComponents.tsx`, `ButtonsAndNav.tsx`, `InteractiveCardsAndExperiments.tsx`, `Patterns.tsx`, `ScrollPointerMediaCreative.tsx`, `SurfacesShadersViz.tsx`, `TextEffects.tsx`, `TransitionsAndLoaders.tsx`.
- **Motion System (`src/components/motion/motionTokens.ts`, `MotionPrimitives.tsx`)**: Centralized motion tokens and GSAP/Motion primitives.
- **Icons**: `lucide-react`.

## 5. Responsive Design & Accessibility
- Responsive layout classes via Tailwind CSS v4.
- Microphone permission handling for audio features (`LiveCopilot`, `MockInterview`).
- **Known UI/UX Limitations**:
  - `IvrqeloStage3D.tsx` is both dynamically imported in `LandingPage.tsx` and statically imported in `LiveCopilot.tsx`, `MockInterview.tsx`, and `MotionStudioView.tsx`, resulting in a single large JS bundle (>500 kB) during Vite build.

## 6. Related Documentation
- [PRD.md](./PRD.md)
- [USER_FLOW.md](./USER_FLOW.md)
- [TECH_STACK.md](./TECH_STACK.md)
