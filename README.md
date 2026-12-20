# Scriptly 📝✨

> **Smart, structured lecture notes from rough photos and quick keywords.**  
> Built as an installable Progressive Web App (PWA) for university students.  
> Software Engineering Project — Module **TICT3153** (*ICT Expo 5.0*).

---

## 1. Project Description

**Scriptly** solves a common university problem: messy, rushed lecture notes. During fast-paced lectures, students frequently snap whiteboard photos and write disjointed shorthand. Scriptly turns those rough inputs into **publication-grade, exam-ready study guides** organized by subject—complete with mind maps, simple-English definitions, structured comparison tables, memory tricks, real-world examples, interactive flashcards/quizzes, and paper-saving PDF exports.

---

## 2. Core Features

- **Secure Authentication & User Isolation**: Email/password registration and login via Supabase Auth with PostgreSQL Row Level Security (RLS) so each student sees only their own subjects, notes, and private whiteboard photos.
- **Subject Management Dashboard**: Organize lectures by subject with 8 curated color tags, favourite pinning, instant filtering, and cascade deletion warnings.
- **Multimodal Capture & Client-Side Compression**: Take photos directly from a mobile camera (`capture="environment"`), pick up to 5 gallery photos, and add optional shorthand text—automatically shrunk to ≤ 1600px JPEG in the browser before upload.
- **Rich AI Study Guide Structuring**: Converts rough notes into structured JSON featuring:
  - **0. Big Picture Mind Map** (ASCII concept tree) & **Learning Outcomes**
  - **Exam Definitions** in crisp simple English
  - **Structured Tables**, **Memory Tricks (🧠)**, and **Real-World Examples (📌)**
  - **Academic Honesty Attribution (`AI`)**: Textbook knowledge added by AI is explicitly tagged `ai_added: true` and marked `(AI)` in both web views and PDFs.
  - **Unclear Handwriting Flagging**: Unreadable scribbles are listed safely under `unclear` instead of guessed.
- **Note Viewer, Inline Editor & Keyword Search**: View original whiteboard photos in a private signed-URL lightbox, edit titles or points inline (auto-recomputing `search_text`), and run instant in-subject or cross-subject keyword searches.
- **Single & Combined Multi-Day PDF Export**: Export any single lecture note or combine multiple/all lectures from a subject into **one paper-saving A4 PDF** (`Complete Study Guide` or `Quick Revision Summary Pack`) with a date-indexed Table of Contents, lecture date headers, tables, and page numbers (`Page X of Y`).
- **Interactive Memory Cards & Practice Quiz**: Practice every subject using an interactive flip-card deck (with hints and mastery tracking) and a multiple-choice exam quiz—working immediately from saved notes or boosted with 1-click AI generation (`POST /api/notes/study-pack`).
- **Dark Mode & Installable PWA**: Full light/dark theme toggle with `localStorage` persistence, OS theme fallback, offline shell service worker (`sw.js`), web app manifest, and mobile-first 44px touch targets down to `360px` viewports.
- **Daily Quota Protection**: Backend enforces a strict 30 requests/day limit per authenticated student via the `ai_calls` table.

---

## 3. Tech Stack

- **Frontend (`scriptly-web`)**: React 18, Vite 6, Tailwind CSS v4, React Router v6, `@supabase/supabase-js`, `jspdf`, `jspdf-autotable`, Vitest.
- **Backend (`scriptly-api`)**: Node.js (ES modules), Express, Multer (memory storage), `@google/genai` (JSON mode with retry backoff & multi-model failover), `@supabase/supabase-js`, `ws`, `cors`, `dotenv`, Vitest.
- **Database, Auth & Storage**: Supabase (PostgreSQL with RLS, Supabase Auth JWTs, private `uploads` Storage bucket).
- **Deployment Targets**: Vercel (`scriptly-web`) + Render (`scriptly-api`).

---

## 4. Architecture Overview

Detailed PlantUML source diagrams are available in [`docs/diagrams/`](./docs/diagrams/):
- [`docs/diagrams/usecase.puml`](./docs/diagrams/usecase.puml) — System actors and use cases
- [`docs/diagrams/activity.puml`](./docs/diagrams/activity.puml) — End-to-end capture, AI pipeline, and export flow
- [`docs/diagrams/architecture.puml`](./docs/diagrams/architecture.puml) — Cloud deployment and security boundaries

```text
Student Device (React + Vite PWA on Vercel)
  ├── Supabase Auth + RLS PostgreSQL + Private 'uploads' Storage
  └── Express API (Render) ──► Auth JWT + 30/day ai_calls guard ──► Google Gemini API
```

---

## 5. Getting Started (Local Setup)

### Prerequisites
- Node.js v20 LTS (or v18+)
- Git
- Free **Supabase** project & free **Google AI Studio** Gemini API key

### Step 1: Clone the repository
```bash
git clone https://github.com/TheekCore/scriptly.git
cd scriptly
```

### Step 2: Set up Supabase Database & Storage
1. Open your Supabase project's **SQL Editor**.
2. Paste the entire contents of [`docs/schema.sql`](./docs/schema.sql) and click **Run**.
3. Create a **private** Storage bucket named `uploads` (policies are included in `schema.sql`).

### Step 3: Configure Environment Variables
Create `.env` files from the provided `.env.example` templates (never commit real `.env` files):

**Backend (`scriptly-api/.env`):**
```env
PORT=3000
WEB_ORIGIN=http://localhost:5173
GEMINI_API_KEY=your_gemini_api_key_here
GEMINI_MODEL=gemini-3.5-flash-lite
SUPABASE_URL=https://your-project-ref.supabase.co
SUPABASE_ANON_KEY=your_supabase_anon_key_here
```

**Frontend (`scriptly-web/.env`):**
```env
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your_supabase_anon_key_here
VITE_API_URL=http://localhost:3000
```

### Step 4: Install & Run Both Servers
**Terminal 1 — Backend API:**
```bash
cd scriptly-api
npm install
npm start
```
Verify at `http://localhost:3000/api/health` → `{ "ok": true }`.

**Terminal 2 — Frontend PWA:**
```bash
cd scriptly-web
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

---

## 6. Testing & Verification

Run all **69 automated Vitest unit tests** and production build checks:

```bash
# Backend unit tests (23 tests)
cd scriptly-api && npm test

# Frontend unit tests (46 tests) & production build
cd ../scriptly-web && npm test && npm run build
```

Additional testing artifacts:
- [`docs/testing/test-plan.md`](./docs/testing/test-plan.md) — Manual end-to-end test cases (`T01`–`T13`)
- [`docs/testing/rls-test-guide.md`](./docs/testing/rls-test-guide.md) — Two-user Supabase RLS isolation checks
- [`docs/testing/ai-evaluation.md`](./docs/testing/ai-evaluation.md) — 20-note AI fidelity and hallucination rubric
- [`docs/testing/Scriptly_API.postman_collection.json`](./docs/testing/Scriptly_API.postman_collection.json) — Postman API test collection

---

## 7. AI Usage Statement

- **Runtime AI**: Google Gemini (`@google/genai`) runs strictly on the backend (`scriptly-api`) to transcribe rough student inputs into structured study guides and generate subject memory cards/quizzes. All AI-added points are transparently marked `(AI)`.
- **Development Assistance**: Full AI engineering collaboration and prompt refinement steps are transparently documented in [`docs/ai-usage.md`](./docs/ai-usage.md) and sprint retrospectives in [`docs/sprints/`](./docs/sprints/).

---

## 8. Known Limitations

- **Internet Required for AI Calls**: Offline PWA caching lets students open the app shell and cached UI, while uploading new notes for AI structuring or generating new AI quizzes requires internet access.
- **Diagrams as Text**: Hand-drawn lecture diagrams are represented cleanly as ASCII mind maps/concept trees rather than vector SVG redraws.
