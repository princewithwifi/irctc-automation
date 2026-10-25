# 🚆 IRCTC Fast Booker v2

**Book IRCTC train tickets in seconds.** Auto-fills login → search → train → passengers → Aadhaar OTP → payment.

## What changed in v2
- **Retargeted to the OLD site** (`irctc.co.in/nget/`) — simpler DOM, plain input fields, faster fills. Auto-detects `nget` vs `eticket`.
- **Aadhaar OTP hand-off** added — Tatkal now requires a server-side Aadhaar OTP sent to your phone (**unbypassable**). The bot stops once, you type the 6 digits, it auto-continues to payment.
- **Dual speed modes** per trip: **Stealth (Safe)** humanized timing vs **Turbo (Fast)** max speed.
- **Recon tool** — maps the exact live DOM so selector drift is a one-click capture, not a hunt.
- **Maintenance-aware status** — flags the 23:45–00:20 IST blackout as normal downtime.

## ✨ Why it's better than other bots
- ✅ **Extension = real browser TLS + fingerprint** — automatically passes the network/browser-detection layers that Selenium/Playwright/headless bots fail
- ✅ **Survives page navigation** — state machine keeps working across IRCTC reloads
- ✅ **Dual mode** — Stealth minimizes bot-manager risk (58% of requests are flagged/blocked), Turbo for raw speed when you accept the risk
- ✅ **CAPTCHA auto-focus** + notification; you just type
- ✅ **Aadhaar OTP hand-off** — knows how to pause and resume at the OTP
- ✅ **Recon tool** — one button captures the live DOM to fix selectors fast during the PRS rollout
- ✅ **Live status dashboard** + session keep-alive + scheduled auto-start
- ✅ **Station autocomplete**, multi-passenger, multi-template, e-Wallet auto-select
- ✅ Works in **Firefox & Chrome**

## ⚙️ Installation
### Firefox
1. `about:debugging#/runtime/this-firefox` → **Load Temporary Add-on** → select `dist/firefox/manifest.json`
### Chrome / Edge
1. `chrome://extensions` → Developer mode → **Load unpacked** → select `dist/chrome`

## 🎯 How to use (60 seconds)
1. **Journey tab** → from/to, date, class, quota, optional train no. → **Stealth/Turbo mode** → **Save Trip**
2. **Passengers tab** → add people → **Save Passengers**
3. **Login tab** → IRCTC username/password → **Save Login**
4. **Settings tab** → tick the **Tatkal checklist**, pick payment, optional auto-start → **Save Settings**
5. **Status tab** → confirm online
6. **🚀 Open IRCTC & Book**

The floating console drives the flow. When it needs you:
- **CAPTCHA** → highlighted + notification, type it, Enter — bot continues
- **Aadhaar OTP (Tatkal)** → highlighted + notification, type the 6-digit OTP — bot continues to payment

## 🔍 Recon tool (when IRCTC changes its DOM)
1. Open `irctc.co.in/nget` logged in
2. In the popup footer click **🔍 Map Current IRCTC DOM**
3. Check the **browser/background console** for `__IRCTC_RECON__` — the actual ids/classes
4. Update the matching entries in `content/content.js` `SITES.*.guess`, rebuild with `./build.sh`

## ⏰ Tatkal
- AC 10:00 / non-AC 11:00 (day before travel)
- **Aadhaar OTP is mandatory & cannot be automated** — keep your phone in hand
- Set auto-start a few seconds early, e-Wallet loaded, Master List pre-verified

## ⚠️ Honest limits
- **General quota** = full auto to payment.
- **Tatkal** = full auto + **one Aadhaar OTP you must type**, then auto-continue to payment.
- **"100% success"** isn't a real guarantee for anyone — bot manager risk-scoring, Aadhaar OTP, and server-side queuing remain. Stealth mode maximizes your odds.
- **Account risk** exists (IRCTC actively hunts bots). Stealth minimizes, never eliminates it.
- Personal use only; automating IRCTC may violate ToS — use at your own risk.

## 📁 Structure
```
├── manifest.json / manifest.firefox.json
├── icons/
├── popup/               # UI (mode toggle, checklist, recon button, status)
├── content/
│   ├── content.js       # selector-driven engine + recon + dual-mode + OTP
│   └── inject.css
├── background/          # keep-alive, scheduler, notifications, recon relay
├── shared/
│   ├── constants.js · stations.js
│   └── selectors.eticket.v1.json · selectors.nget.v1.json
└── assets/sounds/
```

Rebuild after edits: `./build.sh`
