# Scriptly — Production Deployment & ICT Expo 5.0 Demo Guide

This guide walks you step-by-step through hosting **Scriptly** live on the internet using free-tier cloud services so evaluators and students can scan a QR code on their phones and test the app immediately.

---

## Architecture in Production

- **Database, Auth & Private Photo Storage**: **Supabase Cloud** *(already live)*
- **Backend AI API (`scriptly-api`)**: **Render** (Free Web Service)
- **Frontend PWA (`scriptly-web`)**: **Vercel** (Free Static Hosting + Edge CDN)

> **Important Order:** Deploy the **Backend (Render)** first so you have its live HTTPS URL to paste into the **Frontend (Vercel)** environment variables. Then update **Supabase** and **Render CORS** with your live Vercel URL.

---

## Part 1: Deploy Backend (`scriptly-api`) to Render

1. Push your latest code to GitHub (`git push origin main`).
2. Sign in at [https://render.com](https://render.com) with your GitHub account.
3. Click **New +** → **Web Service**.
4. Connect your repository (`TheekCore/scriptly`).
5. Fill in the service settings:
   - **Name**: `scriptly-api`
   - **Region**: Choose closest to you (e.g., `Singapore`)
   - **Branch**: `main`
   - **Root Directory**: `scriptly-api`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
   - **Instance Type**: `Free`
6. Under **Advanced** → **Health Check Path**, set: `/api/health`
7. Under **Environment Variables**, add these exact keys:

| Key | Value / Where to Find It |
| --- | --- |
| `PORT` | `10000` *(Render sets `PORT` automatically, or leave `3000`)* |
| `GEMINI_API_KEY` | Your Google AI Studio key *(keep secret, from `scriptly-api/.env`)* |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` |
| `SUPABASE_URL` | `https://jxfbmnxumyvirtffqagz.supabase.co` *(your Supabase Project URL)* |
| `SUPABASE_ANON_KEY` | Your Supabase anon/publishable key *(from `scriptly-api/.env`)* |
| `WEB_ORIGIN` | Temporarily `http://localhost:5173` — **update to your Vercel URL in Part 3!** |

8. Click **Create Web Service** and wait ~2 minutes for deployment to go **Live**.
9. Open `https://<your-render-service>.onrender.com/api/health` in your browser.
   - You should see: `{"ok":true}`
   - Copy this Render URL (e.g., `https://scriptly-api.onrender.com`) — **no trailing slash**.

---

## Part 2: Deploy Frontend (`scriptly-web`) to Vercel

1. Sign in at [https://vercel.com](https://vercel.com) with your GitHub account.
2. Click **Add New...** → **Project** and import `TheekCore/scriptly`.
3. Configure the build settings:
   - **Framework Preset**: `Vite`
   - **Root Directory**: Click **Edit** and select `scriptly-web`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
4. Open **Environment Variables** and add these 3 keys:

| Key | Value |
| --- | --- |
| `VITE_SUPABASE_URL` | Your Supabase Project URL (`https://jxfbmnxumyvirtffqagz.supabase.co`) |
| `VITE_SUPABASE_ANON_KEY` | Your Supabase anon/publishable key *(from `scriptly-web/.env`)* |
| `VITE_API_URL` | Your live Render URL from Part 1 (e.g. `https://scriptly-api.onrender.com`) |

5. Click **Deploy** and wait ~1 minute.
6. Note your live HTTPS URL (e.g., `https://scriptly-web.vercel.app`).
   *(Note: `scriptly-web/vercel.json` is already included so refreshing deep routes like `/subjects/123` or `/notes/456` works cleanly without 404 errors!)*

---

## Part 3: Connect CORS & Supabase Auth URLs

Now that both URLs exist, link them together:

1. **Update Render CORS (`WEB_ORIGIN`)**:
   - Open your `scriptly-api` service on **Render** → **Environment**.
   - Set `WEB_ORIGIN` to your exact Vercel URL (e.g., `https://scriptly-web.vercel.app`).
   - *(Tip: If you test both locally and live, you can comma-separate them: `https://scriptly-web.vercel.app,http://localhost:5173`)*
   - Save changes (Render restarts automatically in ~30 seconds).

2. **Update Supabase Auth Redirect URLs**:
   - Open **Supabase Dashboard** → **Authentication** → **URL Configuration**.
   - Set **Site URL** to: `https://scriptly-web.vercel.app`
   - Under **Redirect URLs**, click **Add URL** and add:
     - `https://scriptly-web.vercel.app/**`
     - `http://localhost:5173/**` *(kept for local dev)*
   - Click **Save**.

---

## Part 4: Production Smoke Test Checklist (Before ICT Expo 5.0)

Run these 8 checks on your **mobile phone** over cellular/campus Wi-Fi using the live Vercel HTTPS link:

- [ ] **1. Warm up Render**: Visit `https://<your-render-app>.onrender.com/api/health` 2 minutes before presenting (free-tier Render servers sleep after 15 mins of inactivity; first wake-up takes ~30–50s).
- [ ] **2. Install PWA**: Open the Vercel URL on Android Chrome / iOS Safari → tap **Add to Home Screen** → launch from home screen icon.
- [ ] **3. Login / Register**: Sign in and verify page refresh (`F5`) keeps you logged in.
- [ ] **4. Dark Mode**: Tap the Moon/Sun icon in the top bar and confirm smooth theme switching.
- [ ] **5. Camera Upload & AI Structuring**: Tap **Upload Notes** → **Take Photo** (mobile back camera opens) → type 2–3 keywords → tap **Complete my note** → verify Mind Map, Tables, `(AI)` tags, and Memory Tricks load cleanly.
- [ ] **6. Save & Photo Lightbox**: Save the note, open it, and tap the thumbnail to verify private Supabase signed URLs work.
- [ ] **7. Combined Subject PDF**: On the subject page, tap **📚 Export Combined PDF** and verify a multi-page PDF downloads with lecture dates included.
- [ ] **8. Memory Cards & Quiz**: Tap **🧠 Cards & Quiz**, flip flashcards, and answer an MCQ quiz question.

---

## Part 5: Create a QR Code for ICT Expo 5.0 Booth Testing

So lecturers and visitors can open Scriptly in 2 seconds on their own phones:

1. Open your live Vercel URL (`https://scriptly-web.vercel.app`) in **Google Chrome** or **Microsoft Edge** on desktop.
2. Right-click anywhere on the page (or click the **Share** icon in the right side of the address bar) → click **Create QR Code for this page**.
3. Click **Download** to save the high-resolution PNG QR code.
4. Print the QR code on your **ICT Expo 5.0 poster/table card** with a short label:
   > *"Scan to try Scriptly Live — Turn messy lecture photos into smart study notes, PDFs, & flashcards!"*
