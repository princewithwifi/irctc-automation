# Retarget Extension to Old IRCTC Site (nget) + Optimize Speed

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Switch the extension from the new `/eticket/` site to the old `/nget/` site, optimize timing for maximum speed, and simplify station filling (plain inputs instead of Angular comboboxes).

**Architecture:** The old site (`/nget/`) uses plain HTML inputs for stations (no Angular combobox), simpler DOM structure, and faster page loads. Changes: (1) swap default URLs to `/nget/`, (2) remove Angular combobox logic from station selection, (3) tighten timing for faster fills, (4) make NGET the primary site in detection logic.

**Tech Stack:** Vanilla JS, Chrome/Firefox extension manifest v3

**Spec:** User request — "use old website not new website, make it work better, put data in site very fast"

---

## Global Constraints

- Chrome + Firefox dual-support (no chrome-only APIs without browser.* fallback)
- No new dependencies
- Selector-driven architecture must remain (recon tool still works)
- Tatkal Aadhaar OTP hand-off still required (server-side, unbypassable)

---

### Task 1: Swap Default URLs to /nget/

**Files:**
- Modify: `shared/constants.js:3-4`
- Modify: `background/background.js:6`
- Modify: `popup/popup.js:308`

**Interfaces:**
- Consumes: none
- Produces: all URL references point to `/nget/` instead of `/eticket/`

- [ ] **Step 1: Update constants.js**

Change `SEARCH_URL` from `https://www.irctc.co.in/eticket/train-search` to `https://www.irctc.co.in/nget/train-search`.

```js
// shared/constants.js line 3-4
SEARCH_URL: 'https://www.irctc.co.in/nget/train-search',
```

- [ ] **Step 2: Update background.js keep-alive URL**

Change `ETICKET_URL` from `https://www.irctc.co.in/eticket/train-search` to `https://www.irctc.co.in/nget/train-search`.

```js
// background/background.js line 6
const ETICKET_URL = 'https://www.irctc.co.in/nget/train-search';
```

- [ ] **Step 3: Update popup.js "Open IRCTC & Book" URL**

Change the URL on line 308 from `/eticket/train-search` to `/nget/train-search`.

```js
// popup/popup.js line 308
const url = 'https://www.irctc.co.in/nget/train-search';
```

- [ ] **Step 4: Commit**

```bash
git add shared/constants.js background/background.js popup/popup.js
git commit -m "feat: retarget all URLs from /eticket/ to /nget/"
```

---

### Task 2: Make NGET the Primary Site in Detection + Priority

**Files:**
- Modify: `content/content.js:13-88`

**Interfaces:**
- Consumes: none
- Produces: `detectSite()` returns NGET as default; NGET selectors tried first

- [ ] **Step 1: Swap site detection logic**

Currently `detectSite()` defaults to NGET only when `/nget/` is in the URL. Make it so `/eticket/` also falls back to NGET (or explicitly always uses NGET when不确定). The simplest approach: make NGET the primary, and ETICKET only if explicitly on `/eticket/`.

Replace `detectSite()` (lines 82-88):

```js
function detectSite() {
  const href = window.location.href;
  // Prefer NGET (old site) — simpler DOM, faster fills
  if (href.includes('/eticket/')) {
    return SITES.ETICKET;
  }
  return SITES.NGET;
}
```

- [ ] **Step 2: Update navigate() to use NGET path**

The `navigate()` function (line 753) hardcodes `/eticket/train-search`. Change to `/nget/train-search`:

```js
function navigate(path) {
  const base = 'https://www.irctc.co.in';
  let url = base + path;
  window.location.href = url;
}
```

And update `run()` line 711 from `navigate('/eticket/train-search')` to `navigate('/nget/train-search')`.

Also update `driveFromState()` line 732 similarly.

- [ ] **Step 3: Commit**

```bash
git add content/content.js
git commit -m "feat: make NGET primary site, simplify detection"
```

---

### Task 3: Simplify Station Filling for NGET (Plain Inputs)

**Files:**
- Modify: `content/content.js:448-513` (selectStation function)
- Modify: `content/content.js:515-565` (stepSearch function)

**Interfaces:**
- Consumes: SITE.sel.from, SITE.sel.to (NGET selectors — plain `#fromStation`, `#toStation`)
- Produces: simpler, faster station filling without Angular combobox complexity

- [ ] **Step 1: Rewrite selectStation for plain inputs**

The NGET site uses simple `<input id="fromStation">` and `<input id="toStation">` — no combobox, no role="option", no Angular. Replace the complex `selectStation` with a simple version:

```js
async function selectStation(inputId, codeOrName) {
  if (!codeOrName) return false;
  const input = await waitFor([inputId], 8000).catch(() => null);
  if (!input) return false;
  try { input.scrollIntoView({ block: 'center' }); } catch(e) {}
  await Behavior.between(100, 300);
  input.focus();
  input.value = '';
  await Behavior.type(input, codeOrName);
  // NGET uses jQuery autocomplete — trigger input event
  input.dispatchEvent(new Event('input', { bubbles: true }));
  input.dispatchEvent(new Event('keyup', { bubbles: true }));
  // wait for autocomplete dropdown then pick first match
  await Behavior.between(300, 600);
  const items = document.querySelectorAll('.ui-autocomplete li, .ui-menu-item, .autocomplete-suggestion');
  if (items && items.length) {
    try { items[0].click(); } catch(e) {}
    try {
      const r = items[0].getBoundingClientRect();
      items[0].dispatchEvent(new MouseEvent('mousedown', { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
      items[0].dispatchEvent(new MouseEvent('mouseup',   { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
      items[0].dispatchEvent(new MouseEvent('click',     { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
    } catch(e) {}
  }
  // fallback: keyboard ArrowDown + Enter
  else {
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await Behavior.between(100, 200);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }
  await Behavior.between(200, 400);
  Log.add((inputId || 'Station') + ' set: ' + codeOrName, 'success');
  return true;
}
```

- [ ] **Step 2: Update stepSearch to use plain input selectors**

Replace the station selection calls in `stepSearch` (lines 518-528). Remove the Angular combobox fallback logic since NGET always uses plain inputs:

```js
async function stepSearch() {
  setStatus('Searching trains...', 25);
  const j = CONF.journey || {};
  // NGET uses plain inputs — direct fill
  const from = await waitFor(SITE.sel.from, 8000).catch(() => null);
  const to = await waitFor(SITE.sel.to, 8000).catch(() => null);
  if (from && j.from) {
    from.focus();
    await Behavior.type(from, j.from);
    from.dispatchEvent(new Event('input', { bubbles: true }));
    await Behavior.between(300, 600);
    // pick autocomplete
    const items = document.querySelectorAll('.ui-autocomplete li, .ui-menu-item');
    if (items && items.length) { try { items[0].click(); } catch(e) {} }
    else {
      from.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      from.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
  }
  await Behavior.between(200, 400);
  if (to && j.to) {
    to.focus();
    await Behavior.type(to, j.to);
    to.dispatchEvent(new Event('input', { bubbles: true }));
    await Behavior.between(300, 600);
    const items = document.querySelectorAll('.ui-autocomplete li, .ui-menu-item');
    if (items && items.length) { try { items[0].click(); } catch(e) {} }
    else {
      to.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      to.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
  }
  await Behavior.between(200, 400);

  // DATE — NGET uses #jDate input
  const dateEl = querySel(SITE.sel.date);
  if (dateEl && j.date) {
    try {
      dateEl.click();
      await Behavior.between(200, 400);
      const d = formatDate(j.date);
      // try setting value directly
      setValue(dateEl, d);
      dateEl.dispatchEvent(new Event('input', { bubbles: true }));
      dateEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    } catch(e) {}
  }
  await Behavior.between(200, 400);

  // SEARCH
  const search = querySel(SITE.sel.searchBtn);
  if (search) {
    try { search.scrollIntoView({ block:'center' }); } catch(e) {}
    await Behavior.between(100, 300);
    try { search.click(); } catch(e) {}
    Log.add('Search submitted', 'success');
  } else {
    Log.add('Search button not found - trying Enter', 'warn');
  }
  setStatus('Searching...', 35);
  return true;
}
```

- [ ] **Step 3: Commit**

```bash
git add content/content.js
git commit -m "feat: simplify station filling for NGET plain inputs"
```

---

### Task 4: Tighten Timing for Maximum Speed

**Files:**
- Modify: `content/content.js:188-217` (Behavior timing engine)

**Interfaces:**
- Consumes: MODE ('turbo' | 'stealth')
- Produces: faster delays in both modes

- [ ] **Step 1: Make Turbo mode near-zero delay**

```js
const Behavior = {
  delay(hi) {
    if (MODE === 'turbo') {
      return new Promise(r => setTimeout(r, 5 + Math.random() * 15));
    }
    // stealth: keep humanized but slightly faster
    const mu = 5.0, sigma = 0.5;
    let v = mu + sigma * (randn());
    const ms = Math.min(hi, Math.max(30, Math.exp(v)));
    return new Promise(r => setTimeout(r, ms));
  },
  between(min, max) {
    if (MODE === 'turbo') return new Promise(r => setTimeout(r, Math.max(5, min / 4)));
    return new Promise(r => setTimeout(r, min + Math.random() * (max - min)));
  },
  async type(el, text) {
    if (MODE === 'turbo') {
      setValue(el, text);
      return;
    }
    for (let i = 0; i < text.length; i++) {
      setValue(el, text.slice(0, i + 1));
      const wait = 20 + Math.random() * 80;
      await new Promise(r => setTimeout(r, wait));
    }
  }
};
```

- [ ] **Step 2: Reduce waits in booking flow steps**

In `stepLogin()` (line 409): reduce the `Behavior.between(1200, 2500)` after sign-in to `Behavior.between(600, 1500)`.

In `stepPassengers()` (line 604): reduce `Behavior.between(500, 1200)` between passengers to `Behavior.between(200, 600)`.

In `stepReview()` (line 646): reduce `Behavior.between(1000, 2000)` after continue to `Behavior.between(400, 1000)`.

In `stepOtpIfNeeded()` (line 661): reduce `Behavior.between(800, 1800)` to `Behavior.between(300, 800)`.

In `stepPayment()` (line 676): reduce `Behavior.between(800, 1800)` to `Behavior.between(300, 800)`.

- [ ] **Step 3: Commit**

```bash
git add content/content.js
git commit -m "perf: tighten timing for faster booking"
```

---

### Task 5: Update NGET Selector Guesses

**Files:**
- Modify: `content/content.js:47-79` (SITES.NGET.guess)

**Interfaces:**
- Consumes: none
- Produces: more accurate NGET selectors with additional fallbacks

- [ ] **Step 1: Expand NGET selectors with more fallbacks**

The old NGET site has known DOM patterns. Add more selectors based on common NGET DOM:

```js
NGET: {
  name: 'nget',
  path: '/nget/',
  guess: {
    loginTrigger: ['#loginModalDisplayId', '.loginText', '.login-modal', '#login_modal'],
    username: ['#userId', '#username', 'input[name="userId"]', '#loginForm input[type="text"]'],
    password: ['#pwd', '#password', 'input[name="password"]', '#loginForm input[type="password"]'],
    captchaInput: ['#nlpAnswer', '#captcha', '#answer', 'input[name="nlpAnswer"]'],
    captchaImage: ['#nlpCaptchaImg', '#captchaImg', '#captcha_image'],
    signinBtn: ['#loginbutton', '.loginBtn', 'button[type="submit"]', '#loginForm button'],
    from: ['#fromStation', '#from_station', 'input[name="fromStation"]'],
    to: ['#toStation', '#to_station', 'input[name="toStation"]'],
    date: ['#jDate', '#journeyDate', 'input[name="journeyDate"]'],
    classRow: ['.train-list', '.trainListEntity', '.train-listing'],
    trainStatus: ['.avail', '.available', '.status'],
    searchBtn: ['#search_btn', '.search_btn', '#searchTrains', 'button.search'],
    trainRow: ['.train-list tr', '.trainsenq', '.trainListEntityDivision', 'tr[class*="train"]'],
    bookBtn: ['.bookBtn', '#book_ticket', '.pre-booking', 'button:has-text("Book")'],
    passengerName: ['input[name*="passengerName"]', '#passengerName0'],
    passengerAge: ['input[name*="passengerAge"]', '#passengerAge0'],
    passengerGender: ['select[name*="passengerGender"]', '#passengerGender0'],
    passengerBerth: ['select[name*="berthChoice"]', '#berthChoice0'],
    passengerFood: ['select[name*="foodChoice"]', '#foodChoice0'],
    addPassenger: ['.addPassenger', '#addPassengerLink', 'button:has-text("Add Passenger")'],
    mobile: ['input[name*="mobile"]', '#mobileNo', '#mobile'],
    continueBtn: ['#continue', '.continueBtn', '.CONTINUE', 'button:has-text("Continue")'],
    reviewCaptcha: ['#nlpAnswer', '#captcha', '#answer'],
    otpInput: ['input[name*="otp"]', '#otp', 'input[maxlength="6"]'],
    otpVerify: ['#otpVerify', '#verifyOtp', 'button:has-text("Verify")'],
    payBtn: ['#makePayment', '#upsidePayment', 'button:has-text("Pay")'],
    ewallet: ['.ewallet-option', '#_E_WALLET', '.IRCTC_Ewallet', 'input[value*="Ewallet"]']
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add content/content.js
git commit -m "feat: expand NGET selector guesses with fallbacks"
```

---

### Task 6: Update Selector JSON Files

**Files:**
- Modify: `shared/selectors.nget.v1.json`

**Interfaces:**
- Consumes: none
- Produces: updated NGET selector reference file

- [ ] **Step 1: Update nget selectors JSON**

```json
{
  "version": 2,
  "site": "nget",
  "note": "Legacy IRCTC site - primary target. Simpler DOM, faster fills. Selectors are GUESSES - run Recon to verify.",
  "selectors": {
    "loginTrigger": ["#loginModalDisplayId", ".loginText", ".login-modal"],
    "username": ["#userId", "#username", "input[name='userId']"],
    "password": ["#pwd", "#password", "input[name='password']"],
    "captchaInput": ["#nlpAnswer", "#captcha", "#answer"],
    "captchaImage": ["#nlpCaptchaImg", "#captchaImg"],
    "signinBtn": ["#loginbutton", ".loginBtn", "button[type='submit']"],
    "from": ["#fromStation", "#from_station"],
    "to": ["#toStation", "#to_station"],
    "date": ["#jDate", "#journeyDate"],
    "searchBtn": ["#search_btn", ".search_btn", "#searchTrains"],
    "trainRow": [".train-list tr", ".trainsenq", ".trainListEntityDivision"],
    "bookBtn": [".bookBtn", "#book_ticket", ".pre-booking"],
    "passengerName": ["input[name*='passengerName']"],
    "passengerAge": ["input[name*='passengerAge']"],
    "passengerGender": ["select[name*='passengerGender']"],
    "passengerBerth": ["select[name*='berthChoice']"],
    "passengerFood": ["select[name*='foodChoice']"],
    "addPassenger": [".addPassenger", "#addPassengerLink"],
    "mobile": ["input[name*='mobile']", "#mobileNo"],
    "continueBtn": ["#continue", ".continueBtn"],
    "reviewCaptcha": ["#nlpAnswer", "#captcha"],
    "otpInput": ["input[name*='otp']", "#otp"],
    "otpVerify": ["#otpVerify", "#verifyOtp"],
    "payBtn": ["#makePayment", "#upsidePayment"],
    "ewallet": [".ewallet-option", "#_E_WALLET", ".IRCTC_Ewallet"]
  }
}
```

- [ ] **Step 2: Commit**

```bash
git add shared/selectors.nget.v1.json
git commit -m "feat: update NGET selector reference"
```

---

### Task 7: Update Popup Status Check URL

**Files:**
- Modify: `popup/popup.js:341`

**Interfaces:**
- Consumes: none
- Produces: status check pings the NGET site

- [ ] **Step 1: Change status check URL**

In `refreshStatus()` (line 341), change the fetch URL from `/eticket/train-search` to `/nget/train-search`:

```js
const res = await fetch('https://www.irctc.co.in/nget/train-search', { method: 'GET', mode: 'cors', cache: 'no-store' });
```

- [ ] **Step 2: Update background.js keep-alive**

Already done in Task 1. Verify `ETICKET_URL` is now `/nget/train-search`.

- [ ] **Step 3: Commit**

```bash
git add popup/popup.js
git commit -m "feat: status check targets NGET site"
```

---

### Task 8: Update README

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: all changes above
- Produces: updated docs reflecting NGET targeting

- [ ] **Step 1: Update README content**

Change references from "new site `/eticket/`" to "old site `/nget/`". Update the "What changed in v2" section to reflect NGET targeting. Remove references to Angular combobox complexity since NGET uses plain inputs.

Key changes:
- Line 6: change "Re-targeted to the NEW site" to "Re-targeted to the old site `/nget/`"
- Line 9: simplify recon tool description
- Line 42-45: update recon instructions to reference `/nget/`
- Line 60-72: update structure description

- [ ] **Step 2: Commit**

```bash
git add README.md
git commit -m "docs: update README for NGET targeting"
```

---

### Task 9: Build and Verify

**Files:**
- Run: `./build.sh`

**Interfaces:**
- Consumes: all changes from Tasks 1-8
- Produces: updated `dist/chrome/` and `dist/firefox/` builds

- [ ] **Step 1: Run build script**

```bash
./build.sh
```

- [ ] **Step 2: Verify dist output**

Check that `dist/chrome/` and `dist/firefox/` contain updated files with `/nget/` URLs.

```bash
grep -r "nget" dist/chrome/ dist/firefox/ | head -20
grep -r "eticket" dist/chrome/ dist/firefox/ | head -5
```

Expected: many `nget` references, zero `eticket` references.

- [ ] **Step 3: Final commit**

```bash
git add dist/
git commit -m "build: dist for NGET targeting"
```
