# PRC Nurse Review — Web App

A web application that implements the project scope and functional requirements from the PRC Nurse Review App proposal, with optional **real payment integration** via Stripe.

## How to run

### Option A — Standalone (no payments)

1. Open `index.html` in a browser, or run `npx serve .` and open the URL.
2. Subscriptions work in demo mode only (no real charges).

### Option B — With server (payments + admin dashboard)

1. **Set admin password** (required for dashboard): `set ADMIN_PASSWORD=your_password`
2. **Install and start:**
   ```bash
   npm install
   set ADMIN_PASSWORD=your_password
   npm start
   ```
3. **Admin dashboard:** Open **http://localhost:3000/admin.html**
   - Sign in with `ADMIN_PASSWORD`.
   - **Content:** Edit review modules and sample questions (JSON). Use “Load default content” then “Save content” to publish.
   - **Payment gateway:** Enter your **Stripe Secret key** (and optional Publishable key, Webhook secret). Save to link your Stripe account. No need to set env vars for Stripe if you configure here.
4. **App:** Open **http://localhost:3000**. Register, subscribe, and pay via Stripe (test card `4242 4242 4242 4242`).

If Stripe is not configured (env or dashboard), payments fall back to demo mode.

## Features (from proposal)

- **User management** — Registration (email, password, name), login/logout, view and update profile.
- **Subscription & paywall** — Subscription plans (Monthly, Quarterly, Annual); unsubscribed users see limited content and a paywall. Payment integration (GCash, PayMaya, bank) is noted in the UI for future setup.
- **Referral code system** — Each user gets a unique referral code; new users can enter a code when registering; the app tracks who referred whom; referrers get 7 days extended access when someone they referred subscribes.
- **Review content** — PRC-style modules (Fundamentals, Maternal & Child, Community, Medical-Surgical, Psychiatric, Quizzes, Mock exams). Access is gated by subscription.
- **Responsive** — Works on desktop and mobile browsers.

## File structure

- `index.html` — Main app entry.
- `admin.html` — **Admin dashboard** (content + payment gateway settings).
- `app.css`, `app.js` — Styles and app logic (app loads content from API when available).
- `server.js` — Backend: app, Stripe payments, admin API (content, payment config).
- `package.json` — Dependencies (express, stripe, dotenv).
- `.env.example` — Env vars: `ADMIN_PASSWORD`, `STRIPE_SECRET_KEY`, etc.
- `data/` — Created at runtime: `content.json` (review content), `config.json` (Stripe keys from dashboard), `default-content.json` (template for admin).

## Data

- **localStorage:** users, local subscriptions, session, server subscription cache.
- **Server (when running):** `subscriptions.json` stores paid subscriptions by email (created automatically).

Clear localStorage to reset app data. Delete `subscriptions.json` to clear server subscription records.
