# Sprint 9: Testing Suite, Architecture Diagrams & Final Documentation

## Goal
Verify all automated tests across frontend and backend, produce complete manual and AI evaluation documentation (`test-plan.md`, `ai-evaluation.md`), author PlantUML diagrams (`usecase.puml`, `activity.puml`, `architecture.puml`), and finalize `README.md` ahead of cloud deployment.

## Done
- **Manual System Test Plan (`docs/testing/test-plan.md`)**:
  - Documented automated Vitest coverage (69 total unit tests: 23 backend, 46 frontend).
  - Wrote manual end-to-end test cases **T01–T13** covering Auth, Subjects, Multimodal AI structuring, Error Input Retention, View/Edit, Global Search, Single & Combined Multi-Page PDF Export, Dark Mode, Subject Memory Cards & Quiz, RLS isolation, 31st-call rate limit, and 360px PWA checks.
- **20-Note AI Evaluation Sheet (`docs/testing/ai-evaluation.md`)**:
  - Created scoring rubric and 20-row structured evaluation sheet covering diverse university subjects and input quality edge cases.
- **PlantUML Architecture & Behavioral Diagrams (`docs/diagrams/`)**:
  - `usecase.puml`: Actor/use-case relationships across Student, Supabase, and Gemini AI.
  - `activity.puml`: Complete activity flow from capture and compression to quota checking, retry/failover, saving, PDF export, and flashcards/quiz.
  - `architecture.puml`: Cloud deployment architecture spanning Vercel, Render, Supabase Cloud, and Google Gemini API.
- **Finalized `README.md` & `docs/ai-usage.md`**:
  - Updated `README.md` to reflect all implemented features (including Dark Mode, Combined Multi-Day PDF Export, Subject Memory Cards & MCQ Quiz, multi-model failover, and `69` unit tests).
  - Updated `docs/ai-usage.md` with post-M8 feature enhancements and M9 documentation work.

## Not done
- Production cloud deployment to Render & Vercel and mobile Expo QR setup (scheduled for Milestone 10).

## What went well
- Having 69 passing unit tests gives strong regression protection across validation, search normalization, multi-page PDF pagination, theme state, and study deck builders.
- PlantUML diagrams cleanly represent the real code paths and security boundaries implemented in Milestones 0–8.

## What to change
- Proceed to Milestone 10: add `vercel.json` SPA rewrites, deploy `scriptly-api` to Render and `scriptly-web` to Vercel, configure Supabase Redirect URLs, and perform a live mobile smoke test.
