# Sprint 10: Production Deployment & ICT Expo 5.0 Demo Prep

## Goal
Prepare the repository for zero-friction production deployment on **Vercel** (`scriptly-web`) and **Render** (`scriptly-api`), enforce safe URL/CORS handling, and document the complete live deployment, smoke-test, and QR-code Expo preparation checklist.

## Done
- **Vercel SPA & PWA Configuration (`scriptly-web/vercel.json`)**:
  - Added catch-all rewrite (`/(.*) -> /index.html`) so deep React Router URLs (`/subjects/:id`, `/subjects/:id/study`, `/notes/:id`, `/upload`) never return 404 on browser refresh.
  - Added `Cache-Control: public, max-age=0, must-revalidate` header for `/sw.js` so PWA service worker updates roll out immediately after new deployments.
- **Production URL & CORS Normalization**:
  - Updated `scriptly-api/server.js` to normalize trailing slashes from `WEB_ORIGIN` entries and incoming `Origin` headers, preventing false CORS rejections.
  - Updated `scriptly-web/src/lib/apiHelpers.js` (`getBackendUrl`) to strip trailing slashes on `VITE_API_URL` so API paths stay clean.
- **Deployment & Expo Guide (`docs/deployment/deployment-guide.md`)**:
  - Wrote step-by-step Render (`scriptly-api`) and Vercel (`scriptly-web`) setup instructions.
  - Documented exact environment variable checklists for both platforms.
  - Documented Supabase Auth `Site URL` and `Redirect URLs` configuration.
  - Added an 8-point **Production Smoke Test Checklist** (including Render free-tier wake-up reminder) and **ICT Expo 5.0 QR Code generation guide**.
- **Updated `docs/ai-usage.md`** with Milestone 10 work.

## Not done
- All planned milestones (**M0 through M10**) are now code-complete and documented. Remaining user actions are running the one-time Render/Vercel dashboard setup steps in `docs/deployment/deployment-guide.md`.

## What went well
- Every automated test suite (**23 backend tests**, **46 frontend tests**, **69 total**) and the optimized Vite chunked build run cleanly in under 3 seconds.
- Separating configuration cleanly via `.env` and `vercel.json` ensures zero secrets enter Git while supporting seamless local and live execution.
