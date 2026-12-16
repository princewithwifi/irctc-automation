<p align="center">
  <img src="irctc-booking-assistant/icons/icon128.png" width="96" alt="IRCTC Fast Booker Icon"/>
</p>

<h1 align="center">🚆 IRCTC Booking Automation Suite</h1>

<p align="center">
  <strong>Two approaches to faster IRCTC Tatkal &amp; general train booking: a Browser Extension + a Human-Like Display Bot</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Extension-Chrome_%26_Firefox_MV3-4285F4?style=flat-square&logo=googlechrome&logoColor=white" alt="Extension">
  <img src="https://img.shields.io/badge/Bot-Python_GUI_Automation-3776AB?style=flat-square&logo=python&logoColor=white" alt="Python">
  <img src="https://img.shields.io/badge/Target-irctc.co.in%2Fnget-orange?style=flat-square" alt="Target">
</p>

> **In Simple Terms:** Booking Tatkal train tickets on IRCTC requires typing passenger details, train preferences, and payment steps in seconds. This repo gives you **two tools** to automate the repetitive typing: a **Chrome/Firefox extension** (`irctc-booking-assistant`) that fills web forms directly and pauses cleanly for your manual Aadhaar OTP, and a **Python mouse+keyboard bot** (`irctc-mouse-bot`) that clicks and types inside your real open browser window.

---

## 🔀 Two Tools — Which One to Use?

| Tool | Folder | How It Works | Best For |
| :--- | :--- | :--- | :--- |
| 🧩 **IRCTC Fast Booker v2** | [`irctc-booking-assistant/`](./irctc-booking-assistant/) | Chrome/Firefox extension injecting DOM content scripts | Fast automated form filling & dual-tab workflows |
| 🖱️ **Mouse+Keyboard Bot** | [`irctc-mouse-bot/`](./irctc-mouse-bot/) | Calibrated OS-level mouse clicks & typing on real browser | Environments where extensions are restricted or blocked |

---

## ⚙️ Workflow Overview

```text
[1] Login & Captcha (user/auto-assist)
        │
        ▼
[2] Train Search & Class/Quota Selection
        │
        ▼
[3] Passenger Details Auto-Fill
        │
        ▼
[4] Aadhaar OTP Hand-off  ──► Pauses cleanly for user to enter 6-digit OTP
        │
        ▼
[5] Payment Screen Ready
```

---

## 📁 Project Structure

```text
irctc-automation/
├── irctc-booking-assistant/     # Chrome & Firefox extension (v2)
│   ├── manifest.json            # Chrome MV3 manifest
│   ├── manifest.firefox.json    # Firefox manifest
│   ├── build.sh                 # Packages chrome & firefox .zip builds
│   ├── background/              # Service worker / background scripts
│   ├── content/                 # Page DOM automation scripts
│   ├── popup/                   # Profile & booking config popup UI
│   ├── shared/                  # Shared booking helpers
│   ├── icons/                   # Extension icons (icon48.png, icon128.png)
│   └── README.md                # Full extension documentation
└── irctc-mouse-bot/             # Display-level Python automation
    ├── calibrate.py             # Click-coordinate calibration wizard
    ├── bot.py                   # Executes calibrated booking flow
    ├── config.py                # Passenger & journey configuration
    ├── calib.json               # Saved screen coordinates
    └── README.md                # Full bot documentation
```

---

## 🚀 Quick Start

### Browser Extension
```bash
cd irctc-booking-assistant
bash build.sh
```
Or load `irctc-booking-assistant/` directly via **Chrome → Extensions → Developer Mode → Load unpacked**. See [`irctc-booking-assistant/README.md`](./irctc-booking-assistant/README.md).

### Python Mouse Bot
```bash
cd irctc-mouse-bot
python3 calibrate.py   # Map screen positions once
python3 bot.py         # Run booking flow
```
See [`irctc-mouse-bot/README.md`](./irctc-mouse-bot/README.md) for full calibration steps.

---

<p align="center">Maintained by <a href="https://github.com/princewithwifi">princewithwifi</a></p>
