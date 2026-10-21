# ===== YOUR TICKET =====
STATION_FROM = "NDLS"
STATION_TO   = "IPR"
DATE_STR     = "02-11-2026"
PASSENGER    = {"name": "anti", "age": "34", "gender": "F", "berth": "U"}
# gender: F = Female; berth: N/L/M/U/S/SL = No pref/Lower/Middle/Upper/SideLower/SideUpper

# ===== SPEED / SAFETY =====
PAUSE       = 0.2        # delay between mouse actions (s)
AUTO_RX_WAIT= 8.0        # seconds to wait after searches / Continue clicks
JITTER      = True       # add human-like random delays (harder for IRCTC to flag)
PAY_VERBAL  = True       # beep + focus window when booking reaches payment page
FAILSAFE    = True       # moving mouse to a screen corner aborts the bot

# ===== CAPTCHA =====
WAIT_CAPTCHA = True      # pause at captcha for you to solve, then press Enter