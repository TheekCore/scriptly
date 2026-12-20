# Scriptly - AI Usage Log

This log records how artificial intelligence tools were used throughout the development of Scriptly, as required for academic transparency and course evaluation (Module TICT3153 / ICT Expo 5.0).

---

## Milestone 0: Project Setup & Baseline

- **Date:** 2026-11-20
- **What was generated:**
  - Initial repository layout and `.gitignore`.
  - Architecture skeleton in `README.md`.
  - Environment variable templates (`.env.example` files).
  - Basic Express backend server structure with health check route (`/api/health`).
  - Basic Vite + React frontend skeleton with Tailwind CSS setup.
- **What was verified & adapted:**
  - Verified security rules (ensured no real secrets or credentials in repository files).
  - Configured project directories according to the agreed plan.
  - Tested that both frontend and backend start up without runtime errors.

---

## Milestone 1: Database Architecture & Row Level Security

- **Date:** 2026-11-20
- **What was generated:**
  - SQL schema file `docs/schema.sql` covering five core tables (`profiles`, `subjects`, `notes`, `ai_calls`, `timetable_slots`).
  - Row Level Security (RLS) policies enforcing user isolation (`auth.uid() = user_id`).
  - Private Supabase Storage bucket definition for note images.
  - Test guide `docs/testing/rls-test-guide.md` with two-user simulation scripts.
  - Sprint report `docs/sprints/sprint-1.md`.
- **What was verified & adapted:**
  - Verified cascading deletes (`on delete cascade`) so deleting a subject removes its notes cleanly.
  - Ensured `search_text` and `content jsonb` fields match the project requirements.
  - Verified storage object folder policies to isolate user photo folders.

---

## Milestone 2: Supabase Authentication Flow

- **Date:** 2026-11-21
- **What was generated:**
  - Supabase client integration `src/lib/supabase.js`.
  - Authentication Context and Provider `src/context/AuthContext.jsx`.
  - Route guard `src/components/ProtectedRoute.jsx`.
  - Mobile-first responsive login and registration interface `src/pages/Login.jsx`.
  - Header and Logout component `src/components/Navbar.jsx`.
  - Authenticated Dashboard placeholder `src/pages/Dashboard.jsx`.
  - Sprint report `docs/sprints/sprint-2.md`.
- **What was verified & adapted:**
  - Sanitized Supabase project URL parsing to handle trailing slashes or endpoint paths.
  - Enforced 44px minimum touch targets and accessible contrast standards.
  - Verified compilation and production bundle build with zero errors.

---

## Milestone 3: Subject Management Dashboard

- **Date:** 2026-11-22
- **What was generated:**
  - Subject sorting and filtering algorithms in `src/lib/subjectHelpers.js`.
  - Comprehensive unit test suite in `src/lib/subjectHelpers.test.js` using Vitest.
  - Interactive `SubjectCard` component with color stripe, favorite star toggle, and delete action.
  - `AddSubjectModal` with name validation and 8-color picker.
  - `DeleteConfirmModal` with cascade warning.
  - Search filter input in `Navbar`.
  - Upgraded `Dashboard` with live Supabase queries, loading skeleton, and empty states.
  - Route handler and placeholder for `/subjects/:id` in `SubjectDetails.jsx`.
  - Sprint report `docs/sprints/sprint-3.md`.
- **What was verified & adapted:**
  - Verified sorting logic: favorites stay pinned to the top, then sorted alphabetically.
  - Verified event propagation isolation so clicking delete or favorite does not navigate into the subject card.
  - Verified all 8 unit tests pass in Vitest.
  - Checked mobile responsiveness down to 360px viewport.

---

## Milestone 4: Backend AI Endpoint & Rate Limiting

- **Date:** 2026-11-23
- **What was generated:**
  - Prompt construction template `scriptly-api/prompts.js`.
  - Input and JSON shape validator `scriptly-api/utils/validator.js`.
  - Automatic retry helper with backoff `scriptly-api/utils/retry.js`.
  - Supabase JWT token verification and RLS client middleware `scriptly-api/middleware/auth.js`.
  - Multer memory storage upload middleware `scriptly-api/middleware/upload.js`.
  - Google Gemini SDK caller `scriptly-api/utils/gemini.js` with JSON mode and dynamic `GEMINI_MODEL`.
  - Complete 7-step API route `POST /api/notes/structure` in `scriptly-api/routes/notes.js`.
  - Automated Vitest test suite `scriptly-api/tests/backend.test.js` (18 unit tests).
  - Postman API collection `docs/testing/Scriptly_API.postman_collection.json`.
  - Sprint report `docs/sprints/sprint-4.md`.
- **What was verified & adapted:**
  - Guaranteed `GEMINI_MODEL` is retrieved strictly from environment variables without hardcoded fallbacks.
  - Verified step-by-step pipeline ordering to avoid executing AI calls before auth and rate limit verification.
  - Provided `ws` transport option to support Supabase JS on Node.js.
  - Verified all 18 backend unit tests pass in Vitest.

---

## Milestone 5: Note Upload & AI Structuring Interface

- **Date:** 2026-11-24
- **What was generated:**
  - Browser-side HTML5 canvas image resize utility `src/lib/imageResize.js`.
  - Date formatting and weekday calculations `src/lib/dateHelpers.js`.
  - Unit tests for image scaling and date formulas `src/lib/helpers.test.js`.
  - Structured note preview card `src/components/NotePreview.jsx` with AI highlight badges and unclear words alert.
  - Interactive upload page `src/pages/UploadNote.jsx` with camera/gallery inputs, thumbnail strip, and error retention.
  - Quick action upload navigation buttons on dashboard and subject views.
  - Sprint report `docs/sprints/sprint-5.md`.
- **What was verified & adapted:**
  - Verified aspect ratio calculations for landscape, portrait, and square photos.
  - Verified that failed requests keep the user's photos and typed keywords intact.
  - Verified 16 frontend unit tests and 18 backend unit tests all pass.

---

## Milestone 6: Note Persistence, View & Edit

- **Date:** 2026-11-25
- **What was generated:**
  - Supabase Storage helper methods in `src/lib/storageHelpers.js` (upload, delete, signed URLs).
  - Search text normalization utility `src/lib/searchHelpers.js` and unit tests in `src/lib/searchHelpers.test.js`.
  - Reusable `NoteCard` component with date and summary snippets `src/components/NoteCard.jsx`.
  - Chronological note listing and real-time subject search in `src/pages/SubjectDetails.jsx`.
  - Comprehensive note viewer and inline editor `src/pages/NoteDetails.jsx` with photo lightbox and delete confirm.
  - Sprint report `docs/sprints/sprint-6.md`.
- **What was verified & adapted:**
  - Connected photo storage using private signed URLs to protect sensitive whiteboard photos.
  - Verified inline editing mode recalculates `search_text` in Supabase upon saving.
  - Verified 19 frontend unit tests and 18 backend unit tests pass with zero failures.

---

## Milestone 7: Full-Text Keyword Search

- **Date:** 2026-11-26
- **What was generated:**
  - Multi-keyword filtering algorithm `filterNotesByKeyword` in `src/lib/searchHelpers.js`.
  - Expanded unit test suite in `src/lib/searchHelpers.test.js` (24 frontend tests passing).
  - Responsive "Search notes" toggle in `src/components/Navbar.jsx`.
  - Global note search pipeline in `src/pages/Dashboard.jsx` querying Supabase `ilike` on `search_text`.
  - Subject indicator badge support in `src/components/NoteCard.jsx`.
  - Sprint report `docs/sprints/sprint-7.md`.
- **What was verified & adapted:**
  - Verified case-insensitive `ilike` querying on `search_text` column.
  - Verified that global search results prominently display the corresponding subject name and color.
  - Tested instant in-subject filtering inside `SubjectDetails.jsx`.
  - Verified 24 frontend and 18 backend unit tests pass with zero failures.

---

## Milestone 8: PDF Export & Progressive Web App (PWA) Polish

- **Date:** 2026-11-27
- **What was generated:**
  - Client-side academic PDF generator `src/lib/pdf.js` using `jspdf`.
  - Filename sanitization helper `generatePdfFilename` and unit tests in `src/lib/pdf.test.js`.
  - Integration of "Export PDF" button in note viewer `src/pages/NoteDetails.jsx`.
  - Progressive Web App manifest `public/manifest.webmanifest`.
  - Service worker `public/sw.js` for offline app shell caching.
  - Service worker registration in `src/main.jsx`.
  - Mobile meta tags and apple touch icon links in `index.html`.
  - PWA home screen icon assets `public/icon-192.png` and `public/icon-512.png`.
  - Sprint report `docs/sprints/sprint-8.md`.
- **What was verified & adapted:**
  - Verified that AI-supplemented bullet points are clearly marked with `(AI)` and italicized in exported PDFs.
  - Verified that unclear handwriting warnings are formatted in an amber warning box.
  - Verified multi-page documents include running headers and page numbers (`Page X of Y • Module TICT3153`).
  - Tested 360px mobile viewports to ensure minimum 44px touch targets on buttons.
  - Verified all 29 frontend tests and 18 backend tests pass (47 tests total).

---

## Post-M8 Enhancements & Milestone 9: Study Upgrades, Testing Suite & Final Documentation

- **Date:** 2026-11-28 – 2026-12-15
- **What was generated:**
  - **Rich Academic Study Notes Upgrade (`prompts.js`, `pdf.js`, `NotePreview.jsx`, `NoteDetails.jsx`)**: Upgraded prompt and renderers to include ASCII Mind Maps, Learning Outcomes, Exam Definitions, `jspdf-autotable` structured tables, Memory Tricks (`🧠`), Real-World Examples, Self-Assessment Q&A, Strategic Exam Tips (`🎯`), and compact paper-saving spacing.
  - **Dark Mode (`ThemeContext.jsx`, `themeHelpers.js`, `index.css`)**: Added class-based Tailwind dark theme across all pages and modals with OS preference fallback and zero-flash startup script.
  - **Combined Subject PDF Export (`pdf.js`, `CombinedPdfModal.jsx`, `SubjectDetails.jsx`)**: Built shared pagination context (`createPdfContext`) fixing single/multi-page pagination and added Combined Study Guide & Quick Summary Pack exports with date-indexed TOCs.
  - **Subject Memory Cards & Practice Quiz (`studyHelpers.js`, `SubjectStudy.jsx`, `routes/notes.js`)**: Built instant note-derived flashcards/quizzes plus optional Gemini-powered `POST /api/notes/study-pack` generation.
  - **Milestone 9 Docs & Diagrams**: Created `docs/testing/test-plan.md`, `docs/testing/ai-evaluation.md`, `docs/diagrams/usecase.puml`, `docs/diagrams/activity.puml`, `docs/diagrams/architecture.puml`, `docs/sprints/sprint-9.md`, and finalized `README.md`.
- **What was verified & adapted:**
  - Fixed shared vertical `y` cursor pagination bug in `pdf.js` and verified multi-page output via automated Vitest assertions.
  - Verified **23 backend unit tests**, **46 frontend unit tests** (**69 total passing**), and clean Vite production build.

---

## Milestone 10: Production Deployment & ICT Expo 5.0 Demo Prep

- **Date:** 2026-12-20
- **What was generated:**
  - Vercel SPA rewrite and Service Worker cache header config (`scriptly-web/vercel.json`).
  - Trailing-slash normalization for production `WEB_ORIGIN` CORS (`scriptly-api/server.js`) and `VITE_API_URL` (`scriptly-web/src/lib/apiHelpers.js`).
  - Vite vendor chunk splitting (`scriptly-web/vite.config.js`) resolving > 500 kB bundle warnings.
  - Complete production deployment, smoke-test, and QR code guide (`docs/deployment/deployment-guide.md`).
  - Sprint report (`docs/sprints/sprint-10.md`).
- **What was verified & adapted:**
  - Verified zero-warning chunked Vite build (`index-*.js` reduced to `145.72 kB`, `32.45 kB` gzip).
  - Re-verified all 23 backend and 46 frontend unit tests pass after final edits.

