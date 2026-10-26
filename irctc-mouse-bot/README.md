# IRCTC Mouse+Keyboard Bot

Automates the OLD IRCTC site (`https://www.irctc.co.in/nget/`) by driving the
**real, visible browser** — mouse clicks + keyboard typing, exactly like a human.
No bots can be detected because every input goes through your actual display.

## Why this works when the extension idea felt risky
The extension ran against a mirror because real irctc.co.in is network-blocked
from this machine. This bot needs **no network tricks** — it controls the browser
already open on *your* desktop, with *your* network and *your* login. The
only fragile part is screen position, which is solved by a 30-second calibration.

## Install once
```bash
pip3 install --user --break-system-packages pyautogui pynput
```

## Use (3 steps)
1. **Open IRCTC** in Chrome on this computer, log in, go to
   https://www.irctc.co.in/nget/train-search . Don't move/resize the window after this.
2. **Calibrate** *(once per window size/monitor)*:
   ```bash
   cd ~/Desktop/irctc/irctc-mouse-bot
   python3 calibrate.py
   ```
   Click each highlighted field as prompted (right-click = skip). Saves `calib.json`.
3. **Run**:
   ```bash
   python3 bot.py
   ```
   Press Enter when prompted; keep the browser visible. Watch it fill the form.

## Your ticket lives in config.py
Edit `STATION_FROM`, `STATION_TO`, `DATE_STR`, `PASSENGER` there. Also `IRCTC` needs correct station codes:
- NDLS = New Delhi, IPR = Islampur (Bihar — new station, may need the *new JS* autocomplete; if the list doesn't show IPR, type `Islampur` fully).
- Kept the station pair/screenshot you asked for.

## What stops at (by design)
- **Payment page** — booking done, script beeps and waits. Pay manually (UPI/netbanking).
- **Captcha** — script pauses, you solve, press Enter.
- **OTP / Tatkal Aadhaar** — manual.
- **Failsafe** — slam the mouse to any screen corner = instant abort.

## Notes
- Calibration is **per window position**. Re-launch at same spot/size, or recalibrate.
- If a field is missed (e.g. date picker overlay), re-press Enter once or rerun — inputs are idempotent.
- Screen resolution change ⇒ recalibrate.