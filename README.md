# out-user-dash-2026

A **mobile-first, full-screen** post-purchase user dashboard (GitHub Pages friendly).

## What this prototype does
- **Frictionless-ish login** (demo): one-tap continue if the device already has a session
- **Listing status**: LIVE / PAUSED / EXPIRED + **expires in X days** (computed from publish date)
- **Views + leads** counters
- **Upsells**:
  - **BUMP** ($25) — pushes ad to top
  - **Refresh** ($25) — updates publish date
  - **SMS notifications** ($10) — buyer message alerts
  - **Yo‑Yo (AI helper)** ($15) — quick reply suggestions + pricing nudges
- **Cash offer**: CTA + quick form (ZIP + mileage)
- **Messages**: in-dashboard chat UI (demo data stored in localStorage)
- **BIG delete everything** button (press & hold + confirm)

> **NO REFUNDS** is shown in the purchase sheet + add-on cards.

## Pages / routes
- `login.html` — login
- `index.html` — user dashboard
- `listing-preview.html` — lightweight public listing preview (prototype)
- `fb-groups.html` — placeholder deep-link for your FB group posting flow

## Demo mode
Open:
- `index.html?demo=1` (auto-creates demo user + listing)

## Wiring to your real backend
This repo is intentionally backend-free to run on Pages. Hook these up:
- **Auth**: use a magic link (SMS/email), passkeys, or device session cookie.
  - Example: `login.html?t=<token>&first=...` (demo accepts this)
- **Payments**: replace `payments.fakeCharge()` in `assets/app.js` with Stripe Checkout / your processor.
- **Listing data**: replace localStorage data with your API responses.
- **Chat**: replace the demo localStorage thread with your messaging service.

## Pricing knobs
Edit in `assets/app.js`:
```js
const DEFAULTS = {
  expiryDays: 30,
  prices: { bump: 25, refresh: 25, sms: 10, yoyo: 15 },
};
```

## Deploy to GitHub Pages
1. Create a new repo named **out-user-dash-2026**
2. Upload these files to the root
3. Enable GitHub Pages (Deploy from branch → `/root`)

That's it.
