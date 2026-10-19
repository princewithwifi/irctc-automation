#!/usr/bin/env python3
"""Calibrate once per screen layout: click each IRCTC field, we record screen coords.

Usage:
    python3 calibrate.py                 (save to calib.json)
    python3 calibrate.py --file my.json  (save elsewhere)

Rules:
  * Have your IRCTC browser open, logged in, at /nget/train-search (or deeper).
  * Don't move/resize the window between calibrate and run.
  * Same window size/monitor for both, else clicking a tiny field may miss.
"""
import sys, json
from pynput import mouse

POINTS = [
    ("from_field",   '1. From station input    (type NDLS here)'),
    ("to_field",     '2. To station input      (type IPR here)'),
    ("date_field",   '3. Journey date field    (type 02-11-2026)'),
    ("search_btn",   '4. "Search Trains" button'),
    ("book1_btn",    '5. First train "Book Now" button (result page)'),
    ("pax_name",     '6. Passenger Name input'),
    ("pax_age",      '7. Passenger Age input'),
    ("gender_select",'8. Gender dropdown'),
    ("berth_select", '9. Berth preference dropdown'),
    ("continue_btn", '10. Continue / Proceed button (passenger page)'),
    ("pay_btn",      '11. Final pay button (OPTIONAL - skip by right-click)'),
]

def main():
    out = "calib.json"
    if len(sys.argv) > 2 and sys.argv[1] == "--file":
        out = sys.argv[2]

    clicks = {}
    done = 0

    def on_click(x, y, button, pressed):
        nonlocal done
        if not pressed:
            return True
        if button == mouse.Button.right:
            print("  (skipped)")
            return True
        if button != mouse.Button.left:
            return True
        if done < len(POINTS):
            name, _ = POINTS[done]
            clicks[name] = (int(x), int(y))
            done += 1
            print(f"[{done}/{len(POINTS)}] recorded {name} = ({x}, {y})")
            if done < len(POINTS):
                print("  next: " + POINTS[done][1])
        return done < len(POINTS)  # stop listener once all done

    print("CLICK each target when prompted. Right-click = skip that target.\n")
    print("  " + POINTS[0][1])
    with mouse.Listener(on_click=on_click) as l:
        l.join()

    missing = [n for n, _ in POINTS if n not in clicks]
    if missing:
        print("Skipped:", ", ".join(missing))
    with open(out, "w") as f:
        json.dump(clicks, f, indent=2)
    print(f"Saved {out}. Now run: python3 bot.py")

if __name__ == "__main__":
    main()