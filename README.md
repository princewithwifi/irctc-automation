# IRCTC Booking Automation

## In Simple Terms
- **What it is for:** Speeding up repetitive form filling during IRCTC train ticket booking.
- **What it does:** Offers two ways to automate IRCTC (`irctc.co.in/nget/`): a Chrome/Firefox browser extension that fills search, passenger, and booking forms (pausing for manual Aadhaar OTP), and a Python mouse/keyboard bot that drives your real visible browser window.
- **How it works:** The extension injects content scripts into IRCTC pages via `manifest.json`, while the Python bot uses screen calibration (`calib.json`) to click and type like a human user.

---

## Full Technical Details

### Components
- `irctc-booking-assistant/` — Manifest V3 Chrome & Firefox extension (`background/`, `content/`, `popup/`, `shared/`, `test/`, `build.sh`). See [`irctc-booking-assistant/README.md`](./irctc-booking-assistant/README.md).
- `irctc-mouse-bot/` — Python GUI automation (`calibrate.py`, `bot.py`, `config.py`, `calib.json`). See [`irctc-mouse-bot/README.md`](./irctc-mouse-bot/README.md).

### Usage
- **Extension:** Run `cd irctc-booking-assistant && bash build.sh` or load unpacked in Chrome/Firefox.
- **Mouse Bot:** Run `cd irctc-mouse-bot && python3 calibrate.py` followed by `python3 bot.py`.
