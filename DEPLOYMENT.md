# Arena.AIML - Deployment Guide

This project is ready for 1-click cloud deployment.

---

## Option 1: Render.com (Recommended - Free & Fullstack)

Render can build and host both your **Express Backend** and **React Frontend** in a single unified web service.

### Steps:
1. Go to **[https://dashboard.render.com](https://dashboard.render.com)** and sign in with GitHub.
2. Click **New +** → **Web Service**.
3. Select your repository: `gloryyy17/arena.aiml`.
4. Choose Branch: **`demo`** (or `main` if merged).
5. Configure the following fields:
   - **Name**: `arena-aiml`
   - **Runtime**: `Node`
   - **Build Command**: `npm run build`
   - **Start Command**: `npm run start`
   - **Instance Type**: `Free`
6. Under **Environment Variables**, add:
   - `NODE_ENV`: `production`
   - `PORT`: `5000`
   - `JWT_SECRET`: *(any secure random string)*
   - `MONGODB_URI`: *(your MongoDB Atlas connection string)*
   - `AI_PROVIDER`: `gemini` *(or `openai`)*
   - `GEMINI_API_KEY`: *(Google AI Studio key — required so `/api/health` uses `gemini` instead of `mock`)*
   - `GEMINI_MODEL`: `gemini-2.5-flash` *(optional)*
   - `OPENAI_API_KEY`: *(optional alternative if using `AI_PROVIDER=openai`)*
   - `SMTP_SERVICE`: `gmail` *(if using Gmail; otherwise leave unset and set `SMTP_HOST`)*
   - `SMTP_HOST`: *(e.g. `smtp.gmail.com`, `smtp-relay.brevo.com`, or `smtp.sendgrid.net`)*
   - `SMTP_PORT`: `587` *(or `465` for implicit TLS)*
   - `SMTP_USER`: *(your SMTP username / email; legacy `EMAIL_USER` is also accepted)*
   - `SMTP_PASS`: *(your SMTP password or 16-character Gmail App Password; legacy `EMAIL_PASS` is also accepted)*
   - `RESEND_API_KEY` or `BREVO_API_KEY`: *(recommended on Render Free Tier where outbound SMTP ports 465/587 are restricted — uses HTTPS port 443)*
   - `EMAIL_FROM`: `Arena AIML <events@arena.aiml>` *(optional sender header)*
7. Click **Deploy Web Service**!
   Render will install dependencies, build the frontend (`frontend/dist`), and start the Express server which serves both the API and the React web app at your custom `https://arena-aiml.onrender.com` URL.
8. **Verify Production Configuration**:
   - Visit `GET /api/health` and confirm `"aiProvider": "gemini"` (with `"ai": { "liveConfigured": true }`) and `"email": { "configured": true }`.
   - As an authenticated faculty or admin user, call `GET /api/ai/email/status?verify=true` to verify the live SMTP handshake succeeds (`"verified": true`).

---

## Option 2: Vercel (Frontend) + Render (Backend)

If you prefer deploying the frontend on Vercel:

### 1. Deploy Backend on Render:
- Create a Web Service with:
  - Root directory: `backend`
  - Build Command: `npm install`
  - Start Command: `npm start`
- Note your backend URL: e.g., `https://arena-aiml-api.onrender.com`.

### 2. Deploy Frontend on Vercel:
1. Go to **[https://vercel.com](https://vercel.com)** and import `gloryyy17/arena.aiml`.
2. Select Root Directory: **`frontend`**.
3. Framework Preset: **Vite**.
4. Add Environment Variable:
   - `VITE_API_BASE_URL`: `https://arena-aiml-api.onrender.com/api`
5. Click **Deploy**!

---

## Option 3: Railway.app

1. Go to **[https://railway.app](https://railway.app)** and click **New Project** → **Deploy from GitHub repo**.
2. Select `arena.aiml` on branch `demo`.
3. Set Environment Variables (`NODE_ENV=production`, `PORT=5000`, `JWT_SECRET`).
4. Railway will automatically detect Node.js, run `npm run build`, and expose your service.
