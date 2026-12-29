# ExpiryEye – Hackathon Pitch Script & Live Demo Guide

> **Tagline:** *Track Smart. Waste Less. Live Better.*  
> **Target Duration:** 3 minutes pitch + 1–2 minutes Q&A

---

## 1. Pre-Demo Checklist (2 Minutes Before Presenting)

- [ ] Run `npm run build` and `npm start` (or open your deployed Render/Railway URL).
- [ ] In **Settings**, click **Reset to Demo Data** so the exact 6 active demo items (Milk, Bread, Paracetamol, Tomato Sauce, Shampoo, and expired Yogurt) plus sample waste history are loaded cleanly.
- [ ] Check **AI Engine** badge in the sidebar (shows *Gemini AI Active* if `GEMINI_API_KEY` is set in `.env`, or *Smart Local Mode* otherwise).
- [ ] Open the **Landing Page** in a fresh browser tab at ~100% zoom so the hero and preview card shine.
- [ ] Optional: Grant browser notification permission beforehand on the **Notifications** tab if you want a live push alert during the demo.

---

## 2. Three-Minute Pitch Script

### [0:00 – 0:30] Hook & Problem
> "Every year, households throw away hundreds of dollars in groceries—and unknowingly keep expired medicines in the back of the cabinet—simply because no one checks tiny printed expiry dates until it's too late.
>
> We built **ExpiryEye**, a smart, AI-powered inventory and waste-prevention system that tracks what you own, alerts you before it spoils, and tells you what to consume first."

### [0:30 – 1:10] Smart Dashboard & Tracking
*(Start on Landing Page → click **Get Started Free** → land on **Dashboard**)*
> "Everything updates dynamically against today's date. Right on the dashboard we see 6 tracked demo items: Milk expiring in 2 days, Bread in 4 days, Tomato Sauce in 12 days, Paracetamol and Shampoo safely over 30 days out, and Yogurt already expired.
>
> Our color system gives instant clarity: **Green** is Safe, **Yellow** is Upcoming, **Orange** is Expiring Soon, and **Red** is Expired—paired with live Recharts analytics for category breakdown, monthly expiry trends, and food waste reduction."

### [1:10 – 1:55] Live OCR Product Scanner & Safety Guardrail (Signature Demo Moment!)
*(Navigate to **Scan Product** → click **"Fresh Milk Label"** → click **Run OCR & AI Extract**)*
> "Typing dates manually is why people abandon tracker apps. With ExpiryEye, users snap a photo or upload a label—we run **real Tesseract.js OCR** right in the browser, then extract structured fields—product name, MFG, EXP, batch number, and category—through our secure server-side Gemini API proxy, with an automatic local parser fallback if offline.
>
> Now watch our **safety guardrail**."  
*(Click **"Unclear / Missing Expiry"** → click **Run OCR & AI Extract**)*
> "If a label is blurry or unreadable, ExpiryEye **never guesses or invents an expiry date**. It leaves the field blank, highlights it in red, and requires manual confirmation before saving."

### [1:55 – 2:30] AI Consumption Priority & Medicine Safety
*(Navigate to **AI Recommendations**)*
> "Instead of just listing dates, ExpiryEye turns them into action. Our **Consume First** queue prioritizes Milk (2 days left) and Bread (4 days left), estimates the dollar value at risk, and suggests quick recipes like **Cinnamon French Toast** using what you already have.
>
> Crucially, **expired foods like Yogurt are strictly excluded** from recommendations, and **medicines like Paracetamol never receive AI usage advice**—ExpiryEye directs users to a qualified pharmacist or healthcare professional."

### [2:30 – 2:50] Inventory, CSV Export, Calendar & Notifications
*(Quickly click **My Inventory** → mention Search/Filter/Cards-vs-Table + click **Export CSV** → flash **Expiry Calendar** → **Waste Analytics** → **Notifications**)*
> "Users get full CRUD management, one-click **CSV export** (safe against spreadsheet formula injection), a visual **Expiry Calendar**, **30/7/3/1-day reminders** with browser push notifications, and live **Waste Analytics** that update the second you mark an item consumed or discarded."

### [2:50 – 3:00] Closing & Vision
> "ExpiryEye runs securely with server-side API keys, Zod input validation, and persistent SQLite storage—ready to scale to Supabase PostgreSQL for multi-user households. **Track Smart. Waste Less. Live Better.** Thank you!"

---

## 3. Anticipated Judge Q&A

**Q1: How do you protect API keys?**  
> `GEMINI_API_KEY` is read strictly on the Node.js Express backend via `.env` and never prefixed with `VITE_` or shipped in client bundles.

**Q2: What happens if the AI service is offline or rate-limited?**  
> ExpiryEye degrades gracefully to our deterministic heuristic OCR parser (`server/services/ocrParser.js`) and local rule-based recipe/priority engine, and clearly labels the active mode in the UI so users always know whether Gemini or Smart Local Mode processed the result.

**Q3: How do you prevent dangerous AI hallucinations on food or medicine?**  
> Three layers: (1) Strict prompt constraints requiring `null` for unclear dates, (2) Backend validation & filtering that strips expired items and medicines before recipe generation or ranking, and (3) UI confirmation checkboxes plus dedicated pharmacist notices on medicine cards.

**Q4: How can this be deployed online?**  
> We include ready-to-use configs for **Render** (`render.yaml`), **Railway** (`railway.json`), and **Docker** (`Dockerfile`), plus a PostgreSQL migration schema (`supabase/schema.sql`) for cloud multi-device scaling.

---

## 4. Quick Cloud Deployment Steps

### Option A: Render (Easiest Single-Service)
1. Push this repo to GitHub.
2. In Render, click **New → Blueprint** and select the repo (reads `render.yaml`).
3. Add `GEMINI_API_KEY` (optional) in the Render dashboard environment variables.
4. Click **Apply** — Render builds `dist/` and starts Express on the assigned port automatically.

> **Note:** Render's free tier uses an ephemeral filesystem; attach a persistent disk (or migrate to Supabase using `supabase/schema.sql`) so user data persists across redeploys.

### Option B: Railway
1. Push to GitHub and create a **New Project → Deploy from GitHub Repo** in Railway.
2. Railway automatically detects `railway.json`, builds the frontend, and serves the app with `/api/health` monitoring.

### Option C: Docker (Fly.io / Google Cloud Run / Any Host)
```bash
docker build -t expiryeye .
docker run -p 3001:3001 -e GEMINI_API_KEY=your_key_here -v expiryeye_data:/app/data expiryeye
```
