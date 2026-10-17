#!/usr/bin/env python3
"""IRCTC mouse+keyboard booking bot. Drives a REAL visible browser like a human.

Replay:
    python3 bot.py                (uses calib.json + config.py)
    python3 bot.py --file my.json

What it does:
    fill From -> To -> date -> Search -> Book first train -> passenger
    name/age -> gender -> berth -> Continue -> stops at payment (beep + wait).
    Captcha pauses it; solve and press Enter.

Payment, OTP, UPI, Tatkal Aadhaar = YOURS to finish (script can't, safely).
"""
import sys, json, time, random, subprocess, os
import pyautogui
import config as C

pyautogui.PAUSE = C.PAUSE
pyautogui.FAILSAFE = C.FAILSAFE  # slam mouse to a screen corner to abort at any time
if os.environ.get("IRCTC_BOT_NOFAIL") == "1":
    pyautogui.FAILSAFE = False  # used by automated selftest only

LOG = []


def log(*a):
    line = time.strftime("[%H:%M:%S] ") + " ".join(str(x) for x in a)
    LOG.append(line)
    print(line)


def jitter(extra=0.0):
    if C.JITTER:
        time.sleep(0.25 + random.random() * 0.45 + extra)


def type_text(s):
    pyautogui.write(s, interval=0.03)
    jitter()


def pick_select(x, y, key):
    # native <select>: click, type first key to jump, Enter to confirm
    pyautogui.click(x, y)
    time.sleep(0.3)
    pyautogui.write(key, interval=0.06)
    time.sleep(0.25)
    pyautogui.press("enter")
    jitter()


def wait_ok(seconds):
    log(f"waiting {seconds}s for page ...")
    time.sleep(seconds)


def ring():
    if C.PAY_VERBAL:
        try:
            subprocess.Popen(["paplay", "/usr/share/sounds/freedesktop/stereo/complete.oga"],
                             stderr=subprocess.DEVNULL)
        except Exception:
            pass
        print("\a\a\a")
        try:
            subprocess.Popen(["xdotool", "search", "--name", "IRCTC", "windowactivate"])
        except Exception:
            pass


def main():
    fname = "calib.json"
    if len(sys.argv) > 2 and sys.argv[1] == "--file":
        fname = sys.argv[2]
    with open(fname) as f:
        P = json.load(f)
    need = ["from_field", "to_field", "date_field", "search_btn", "book1_btn",
            "pax_name", "pax_age", "gender_select", "berth_select", "continue_btn"]
    miss = [k for k in need if k not in P]
    if miss:
        log("ABORT: missing calibration points:", miss, "-> run calibrate.py")
        return 1
    zero = [k for k in need if P[k] in ([0, 0], (0, 0))]
    if zero:
        log("ABORT: targets at (0,0) — field was hidden during calibration:", zero)
        return 1

    # park mouse away from corners so the failsafe stays quiet
    pyautogui.moveTo(800, 450, duration=0.3)
    time.sleep(0.5)

    log(f"BOT START  {C.STATION_FROM} -> {C.STATION_TO} on {C.DATE_STR}  "
        f"passenger={C.PASSENGER}")

    if C.WAIT_CAPTCHA and not input("Press Enter to start booking (window must be on top)... "):
        pass

    # 1. From station
    pyautogui.click(*P["from_field"])
    time.sleep(0.4)
    type_text(C.STATION_FROM)
    time.sleep(0.9)                 # let autocomplete pop
    pyautogui.press("enter")
    time.sleep(0.5)
    log("From station:", C.STATION_FROM)

    # 2. To station
    pyautogui.click(*P["to_field"])
    time.sleep(0.4)
    type_text(C.STATION_TO)
    time.sleep(0.9)
    pyautogui.press("enter")
    time.sleep(0.5)
    log("To station:", C.STATION_TO)

    # 3. Date
    pyautogui.click(*P["date_field"])
    time.sleep(0.4)
    type_text(C.DATE_STR)
    time.sleep(0.4)
    pyautogui.press("enter")
    time.sleep(0.4)
    log("Date:", C.DATE_STR)

    # 4. Search
    pyautogui.click(*P["search_btn"])
    log("Search submitted")
    wait_ok(C.AUTO_RX_WAIT)

    # 5. Book first train
    pyautogui.click(*P["book1_btn"])
    log("Book Now clicked")
    wait_ok(C.AUTO_RX_WAIT)

    # 6. Passenger details
    pyautogui.click(*P["pax_name"])
    time.sleep(0.3)
    type_text(C.PASSENGER["name"])

    pyautogui.click(*P["pax_age"])
    time.sleep(0.3)
    type_text(C.PASSENGER["age"])

    pick_select(*P["gender_select"], C.PASSENGER["gender"])
    pick_select(*P["berth_select"], C.PASSENGER["berth"])
    log("Passenger filled:", C.PASSENGER)

    # 7. Continue
    pyautogui.click(*P["continue_btn"])
    log("Continue clicked")
    wait_ok(C.AUTO_RX_WAIT)

    # 8. Captcha window (if any)
    if C.WAIT_CAPTCHA and input("Solve captcha if shown, then press Enter to continue... "):
        pass

    # 9. Payment page -> stop, alert
    ring()
    log("PAYMENT PAGE - ticket is booked. Finish payment manually.")
    log("DONE")
    return 0


if __name__ == "__main__":
    sys.exit(main())