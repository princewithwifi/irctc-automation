// ============================================================
// IRCTC FAST BOOKER - Content Script (Booking Engine)
// Selector-driven. Runs inside irctc.co.in.
// General quota: full auto to payment.
// Tatkal: full auto, then Aadhaar OTP hand-off (user types OTP).
// Dual mode: Turbo (fast) vs Stealth (humanized).
// ============================================================

// ------------------------------------------------------------
// SITE DETECTION + SELECTOR MAPS (per site)
// Recon mode reports the ACTUAL live DOM ids/classes to fill these.
// ------------------------------------------------------------
const SITES = {
  NGET: {
    name: 'nget',
    path: '/nget/',
    guess: {
      loginTrigger: ['#loginModalDisplayId', '.loginText', '.login-modal', '#login_modal', '#loginBtn'],
      username: ['#userId', '#username', 'input[name="userId"]', '#loginForm input[type="text"]'],
      password: ['#pwd', '#password', 'input[name="password"]', '#loginForm input[type="password"]'],
      captchaInput: ['#nlpAnswer', '#captcha', '#answer', 'input[name="nlpAnswer"]'],
      captchaImage: ['#nlpCaptchaImg', '#captchaImg', '#captcha_image'],
      signinBtn: ['#loginbutton', '.loginBtn', 'button[type="submit"]', '#loginForm button'],
      from: ['input[aria-label*="Enter From station"]', '#fromStation', '#from_station', 'input[name="fromStation"]'],
      to: ['input[aria-label*="Enter To station"]', '#toStation', '#to_station', 'input[name="toStation"]'],
      date: ['#jDate', 'input[placeholder*="Journey Date"]', '#journeyDate', 'input[name="journeyDate"]'],
      classRow: ['.train-class-row', '.train-list', '.trainListEntity', '.form-group.no-pad.col-xs-12.bull-back.border-all'],
      trainStatus: ['.avail', '.available', '.status', '.pre-avl'],
      quota: ['#journeyQuota', 'select[name*="quota"]'],
      searchBtn: ['button.search_btn', '#search_btn', '.search_btn', '#searchTrains', 'button.search'],
      trainRow: ['.form-group.no-pad.col-xs-12.bull-back.border-all', '.train-list tr', '.trainsenq', '.trainListEntityDivision', 'tr[class*="train"]'],
      trainCoach: ['.pre-avl', '.avl-fc', 'button[class*="class"]'],
      bookingDate: ['.link.ng-star-inserted', '.link', 'a.link'],
      bookBtn: ['.btnDefault', '.bookBtn', '#book_ticket', '.pre-booking', 'button:has-text("Book")'],
      passengerName: ['input[placeholder*="Name"]', 'input[name*="passengerName"]', '#passengerName0'],
      passengerAge: ['input[placeholder*="Age"]', 'input[name*="passengerAge"]', '#passengerAge0'],
      passengerGender: ['select[formcontrolname="passengerGender"]', 'select[name*="passengerGender"]', '#passengerGender0'],
      passengerBerth: ['select[formcontrolname="passengerBerthChoice"]', 'select[name*="berthChoice"]', '#berthChoice0'],
      passengerFood: ['select[name*="foodChoice"]', '#foodChoice0'],
      addPassenger: ['.addPassenger', '#addPassengerLink', 'button:has-text("Add Passenger")', 'button:has-text("+ Add Passenger")'],
      mobile: ['input[placeholder*="Mobile"]', 'input[name*="mobile"]', '#mobileNo', '#mobile'],
      continueBtn: ['button:has-text("Continue")', '#continue', '.continueBtn', '.CONTINUE'],
      reviewCaptcha: ['input[placeholder*="Captcha"]', '#nlpAnswer', '#captcha', '#answer'],
      otpInput: ['input[name*="otp"]', '#otp', 'input[maxlength="6"]'],
      otpVerify: ['#otpVerify', '#verifyOtp', 'button:has-text("Verify")'],
      payBtn: ['#autoDebitBtn', '.train_Search.btnDefault', '#makePayment', '#upsidePayment', '#mndtVpa', 'button:has-text("Pay")'],
      ewallet: ['.ewallet-option', '#_E_WALLET', '.IRCTC_Ewallet', 'input[value*="Ewallet"]']
    }
  },
  ETICKET: {
    name: 'eticket',
    path: '/eticket/',
    guess: {
      loginTrigger: ['#loginModalDisplayId', '.loginText', 'button:has-text("LOGIN")'],
      username: ['#userId', '#userid', 'input[name="userId"]'],
      password: ['#pwd', 'input[name="password"]'],
      captchaInput: ['#nlpAnswer', '#captcha', 'input[placeholder*="CAPTCHA"]'],
      captchaImage: ['#nlpCaptchaImg', '#captchaImg'],
      signinBtn: ['#loginbutton', '.loginBtn', 'button[type="submit"]'],
      from: ['#fromStation', '#origin'],
      to: ['#toStation', '#destination'],
      date: ['#jDate', '#journeyDate'],
      classRow: ['.train-classes', '.classList', 'button[class*="class"]'],
      trainStatus: ['.avail-fc', '.availability', '.availble'],
      searchBtn: ['#search_btn', '#searchTrains', '.search_btn', 'button:has-text("Search")'],
      trainRow: ['.train-list-2', '.trainListEntityDivision', 'tr[class*="train"]'],
      bookBtn: ['.bookBtn', '#book_ticket', 'button:has-text("Book")', 'button:has-text("CHECK AVAILABILITY")'],
      passengerName: ['input[name*="passengerName"]'],
      passengerAge: ['input[name*="passengerAge"]'],
      passengerGender: ['select[name*="passengerGender"]'],
      passengerBerth: ['select[name*="berthChoice"]'],
      passengerFood: ['select[name*="foodChoice"]'],
      addPassenger: ['.addPassenger', '#addPassengerLink', 'button:has-text("Add Passenger")'],
      mobile: ['input[name*="mobile"]', '#mobileNo'],
      continueBtn: ['#continue', '.continueBtn', '.CONTINUE', 'button:has-text("Continue")'],
      reviewCaptcha: ['#nlpAnswer', '#captcha'],
      otpInput: ['input[name*="otp"]', '#otp', 'input[maxlength="6"]'],
      otpVerify: ['#otpVerify', '#verifyOtp', 'button:has-text("Verify")'],
      payBtn: ['#upsidePayment', '#makePayment', 'button:has-text("Pay")'],
      ewallet: ['.ewallet-option', 'input[value*="Ewallet"]', '#_E_WALLET', '.IRCTC_Ewallet']
    }
  }
};

function detectSite() {
  const href = window.location.href;
  if (href.includes('/eticket/')) return SITES.ETICKET;
  return SITES.NGET;
}

let CONF = null;           // merged config from storage
let STATE = null;          // booking state machine persisted to storage
let SITE = null;           // detected site
let MODE = 'stealth';      // 'turbo' | 'stealth' (per-trip)

// ------------------------------------------------------------
// STORAGE (chrome + browser compatible)
// ------------------------------------------------------------
const IRCTCStore = {
  async get(key) {
    try {
      if (typeof browser !== 'undefined' && browser.storage) {
        const r = await browser.storage.local.get(key);
        return r[key];
      }
      const r = await chrome.storage.local.get(key);
      return r[key];
    } catch (e) { return null; }
  },
  async set(key, value) {
    const obj = {}; obj[key] = value;
    try {
      if (typeof browser !== 'undefined' && browser.storage) {
        await browser.storage.local.set(obj);
      } else {
        await chrome.storage.local.set(obj);
      }
    } catch (e) {}
  }
};

// ------------------------------------------------------------
// SELECTOR OVERRIDES (auto-captured by Recon)
// Stored overrides are merged over SITES.*.guess at runtime so a
// Recon capture survives IRCTC DOM changes without a rebuild.
// Storage key: 'selOverrides.<site>' -> { key: "realSelector" }
// ------------------------------------------------------------
let SEL_OVERRIDES = {}; // current site's captured overrides

function storageKeyFor(siteName) { return 'selOverrides.' + siteName; }

function mergedSelectors(site) {
  // returns object key -> array of selector strings (best-first)
  const out = {};
  const guess = site.guess;
  for (const key of Object.keys(guess)) {
    const stored = SEL_OVERRIDES[key];
    const storedArr = stored ? (Array.isArray(stored) ? stored : [stored]) : [];
    out[key] = storedArr.concat(guess[key] || []);
  }
  return out;
}

function resolveSelectors() {
  if (!SITE) return;
  SITE.sel = mergedSelectors(SITE);
}

// pick the single best match for a selector key from the live DOM
function pickBestSelector(key, guesses) {
  for (const sel of guesses) {
    try {
      const css = sel.replace(/:has-text\("[^"]*"\)/, '');
      const n = document.querySelectorAll(css).length;
      if (n > 0) return sel;
    } catch (e) {}
  }
  return null;
}

// Recon: find best live selector per key and PERSIST to storage.
async function captureSelectors() {
  const siteName = SITE.name;
  const overrides = {};
  const guess = SITE.guess;
  const keys = Object.keys(guess);
  for (const key of keys) {
    const best = pickBestSelector(key, guess[key]);
    if (best) overrides[key] = best;
  }
  const prev = await IRCTCStore.get(storageKeyFor(siteName)) || {};
  const merged = Object.assign({}, prev, overrides);
  await IRCTCStore.set(storageKeyFor(siteName), merged);
  SEL_OVERRIDES = merged;
  resolveSelectors();
  return overrides;
}

async function loadSelectorOverrides() {
  if (!SITE) return;
  const prev = await IRCTCStore.get(storageKeyFor(SITE.name)) || {};
  SEL_OVERRIDES = prev || {};
  resolveSelectors();
}

// ------------------------------------------------------------
// HUMANIZED / TURBO TIMING ENGINE (Phase 2)
// ------------------------------------------------------------
const Behavior = {
  delay(hi) {
    if (MODE === 'turbo') {
      return new Promise(r => setTimeout(r, 5 + Math.random() * 15));
    }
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

function randn() {
  let u = 0, s = 0;
  do { u = Math.random() * 2 - 1; s = u * u + (Math.random() * 2 - 1) ** 2; } while (s >= 1);
  return u * Math.sqrt((-2 * Math.log(s)) / s);
}

function setValue(el, value) {
  const proto = Object.getPrototypeOf(el);
  const desc = Object.getOwnPropertyDescriptor(proto, 'value') ||
               Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  try { desc.set.call(el, value || ''); } catch (e) { el.value = value || ''; }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('change', { bubbles: true }));
  el.dispatchEvent(new Event('blur', { bubbles: true }));
}

// set a <select> by option value OR by visible option text (IRCTC uses both)
function setSelect(el, value) {
  if (!value) return;
  try { el.value = value; } catch (e) {}
  if (el.value !== String(value)) {
    const want = String(value).trim().toLowerCase();
    for (const o of el.options) {
      if (String(o.value).trim().toLowerCase() === want ||
          (o.textContent || '').trim().toLowerCase() === want) { el.value = o.value; break; }
    }
  }
  el.dispatchEvent(new Event('change', { bubbles: true }));
}

// ------------------------------------------------------------
// DOM HELPERS
// ------------------------------------------------------------
function waitFor(selectors, timeout = 20000) {
  return new Promise((resolve, reject) => {
    const find = () => querySel(selectors);
    const el = find();
    if (el) return resolve(el);
    const obs = new MutationObserver(() => { const e = find(); if (e) { obs.disconnect(); resolve(e); } });
    obs.observe(document.body || document.documentElement, { childList: true, subtree: true });
    setTimeout(() => { obs.disconnect(); const e = find(); e ? resolve(e) : reject(new Error('timeout: ' + selectors.join(','))); }, timeout);
  });
}

function querySel(selectors) {
  for (const s of selectors) {
    // handle :has-text pseudo (non-standard, fallback manual)
    if (s.includes(':has-text(')) {
      const m = s.match(/:has-text\("([^"]+)"\)/);
      const base = s.replace(/:has-text\("[^"]+"\)/, '');
      const text = m ? m[1] : '';
      const els = base ? document.querySelectorAll(base) : [];
      for (const el of els) if (el.textContent.includes(text)) return el;
      continue;
    }
    try {
      const el = document.querySelector(s);
      if (el) return el;
    } catch (e) {}
  }
  return null;
}

function queryAllSel(selectors) {
  for (const s of selectors) {
    try {
      const els = document.querySelectorAll(s);
      if (els && els.length) return els;
    } catch (e) {}
  }
  return null;
}

// ------------------------------------------------------------
// LOGGING + FLOATING CONSOLE
// ------------------------------------------------------------
const Log = {
  els: [],
  add(msg, type = 'info') {
    const line = `[${new Date().toLocaleTimeString()}] ${msg}`;
    try { console.log(line); } catch (e) {}
    this.els.forEach(el => {
      const div = document.createElement('div');
      div.className = 'irctc-log ' + type;
      div.textContent = line;
      el.appendChild(div);
      el.scrollTop = el.scrollHeight;
    });
  }
};

function createConsole() {
  if (document.getElementById('irctc-console')) return document.getElementById('irctc-console');
  const root = document.createElement('div');
  root.id = 'irctc-console';
  root.innerHTML = `
    <div class="irctc-head"><span>🚆 IRCTC Fast Booker</span>
      <span class="irctc-status" id="irctc-status">Standby</span>
      <button id="irctc-close">×</button></div>
    <div class="irctc-body">
      <div class="irctc-progress-wrap"><div class="irctc-progress" id="irctc-progress"></div></div>
      <div class="irctc-step" id="irctc-step">Press ▶ START to begin.</div>
      <div class="irctc-mode" id="irctc-mode"></div>
      <div class="irctc-logs" id="irctc-logs"></div>
      <div class="irctc-controls">
        <button class="irctc-btn primary" id="irctc-start">▶ START</button>
        <button class="irctc-btn danger" id="irctc-stop">⏹ Stop</button>
      </div>
    </div>`;
  document.body.appendChild(root);
  Log.els.push(root.querySelector('#irctc-logs'));
  root.querySelector('#irctc-close').addEventListener('click', () => root.remove());
  root.querySelector('#irctc-start').addEventListener('click', () => { run(); });
  root.querySelector('#irctc-stop').addEventListener('click', () => { stop(); });
  return root;
}

function setStatus(msg, pct) {
  const s = document.getElementById('irctc-status'); if (s) s.textContent = msg;
  const st = document.getElementById('irctc-step'); if (st) st.textContent = 'Step: ' + msg;
  const p = document.getElementById('irctc-progress'); if (p && pct !== undefined) p.style.width = pct + '%';
}

function showMode() {
  const m = document.getElementById('irctc-mode'); if (m) m.textContent = 'Mode: ' + MODE.toUpperCase();
}

function notify(title, message) {
  try {
    const payload = { type: 'notify', title, message };
    if (typeof browser !== 'undefined') browser.runtime.sendMessage(payload);
    else chrome.runtime.sendMessage(payload);
  } catch (e) {}
}

// ------------------------------------------------------------
// CAPTCHA + OTP HAND-OFF
// ------------------------------------------------------------
function highlightAndFocus(selectors, ringColor) {
  return new Promise((resolve) => {
    try {
      const input = querySel(selectors);
      if (input) {
        input.focus();
        input.scrollIntoView({ block: 'center' });
        input.style.outline = '3px solid ' + ringColor;
        input.style.boxShadow = '0 0 0 4px ' + ringColor + '66';
      }
    } catch (e) {}
    resolve();
  });
}

async function promptCaptcha(label) {
  setStatus('CAPTCHA - type it', 60);
  Log.add(label + ' - please type the CAPTCHA', 'warn');
  await highlightAndFocus(SITE.sel.captchaInput, '#ff7700');
  notify('IRCTC Fast Booker', 'CAPTCHA needed - type it now!');
  await waitForCaptchaSolved();
  Log.add('CAPTCHA done', 'success');
}

async function promptOtp() {
  setStatus('Aadhaar OTP - enter it', 85);
  Log.add('Aadhaar OTP sent to your phone - type the 6 digits', 'warn');
  await highlightAndFocus(SITE.sel.otpInput, '#22c55e');
  notify('IRCTC Fast Booker', 'Aadhaar OTP sent to phone - type it now');
  await waitForInputValue(SITE.sel.otpInput, 90);
  await Behavior.between(300, 700);
  const verify = querySel(SITE.sel.otpVerify);
  if (verify) verify.click();
  Log.add('OTP submitted', 'success');
}

function waitForInputValue(selectors, timeoutSec) {
  return new Promise((resolve) => {
    let done = false;
    const check = setInterval(() => {
      const el = querySel(selectors);
      if (el && el.value && el.value.trim().length > 0) { clearInterval(check); resolve(); }
      // if element disappears (page moved on), resolve too
      if (!el) { clearInterval(check); resolve(); }
    }, 400);
    setTimeout(() => { if (!done) { done = true; clearInterval(check); resolve(); } }, timeoutSec * 1000);
  });
}

function waitForCaptchaSolved() {
  return new Promise((resolve) => {
    let done = false;
    const check = setInterval(() => {
      const el = querySel(SITE.sel.captchaInput);
      if (!done && el && el.value && el.value.trim().length > 0) {
        done = true; clearInterval(check); resolve();
      }
    }, 400);
    setTimeout(() => { if (!done) { done = true; clearInterval(check); resolve(); } }, 120000);
  });
}

// ============================================================
// BOOKING FLOW (Phase 3)
// ============================================================

// --- LOGIN ---
async function stepLogin() {
  setStatus('Logging in...', 5);
  if (!CONF.username || !CONF.password) {
    Log.add('Set Login in the popup first', 'error');
    setStatus('No credentials', 0);
    return false;
  }
  // open login modal if present
  const trigger = querySel(SITE.sel.loginTrigger);
  if (trigger) { try { trigger.click(); } catch(e){} await Behavior.between(300, 800); }

  const user = await waitFor(SITE.sel.username, 6000).catch(() => null);
  if (!user) {
    Log.add('Already logged in (no login form)', 'success');
    return true;
  }
  await Behavior.between(200, 500);
  await Behavior.type(user, CONF.username);
  const pass = await waitFor(SITE.sel.password, 4000).catch(() => null);
  if (pass) await Behavior.type(pass, CONF.password);
  await Behavior.between(150, 350);
  // login CAPTCHA if present (new site may have none)
  if (querySel(SITE.sel.captchaInput)) {
    await promptCaptcha('Login CAPTCHA');
  }
  const signin = querySel(SITE.sel.signinBtn);
  if (signin) signin.click();
  Log.add('Sign-in submitted', 'success');
  await Behavior.between(600, 1500);
  // wait for session (detect home/search page)
  try { await waitFor(SITE.sel.from, 12000); } catch(e){}
  return true;
}

// --- SEARCH ---
async function selectStation(selector, codeOrName) {
  if (!codeOrName) return false;
  const input = await waitFor(selector, 8000).catch(() => null);
  if (!input) return false;
  try { input.scrollIntoView({ block: 'center' }); } catch(e) {}
  await Behavior.between(100, 300);
  input.focus();
  input.value = '';
  typeWithoutBlur(input, codeOrName);
  await Behavior.between(300, 600);
  // try jQuery autocomplete (NGET) or generic dropdown
  const items = document.querySelectorAll('.ui-autocomplete li, .ui-menu-item, .autocomplete-suggestion, .tt-suggestion');
  if (items && items.length) {
    try {
      const r = items[0].getBoundingClientRect();
      items[0].dispatchEvent(new MouseEvent('mousedown', { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
      items[0].dispatchEvent(new MouseEvent('mouseup',   { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
      items[0].dispatchEvent(new MouseEvent('click',     { bubbles:true, clientX:r.left+5, clientY:r.top+5 }));
      items[0].click();
    } catch(e) {}
  } else {
    // keyboard fallback
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await Behavior.between(100, 200);
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
  }
  await Behavior.between(150, 300);
  Log.add('Station set: ' + codeOrName, 'success');
  return true;
}

function typeWithoutBlur(el, text) {
  const proto = Object.getPrototypeOf(el);
  const desc = Object.getOwnPropertyDescriptor(proto, 'value') ||
               Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  try { desc.set.call(el, text || ''); } catch (e) { el.value = text || ''; }
  el.dispatchEvent(new Event('input', { bubbles: true }));
  el.dispatchEvent(new Event('keyup', { bubbles: true }));
}

async function stepSearch() {
  setStatus('Searching trains...', 25);
  const j = CONF.journey || {};
  // page-aware: if we landed on a later page, this step is already done
  const ui = visSel(SITE.sel.from) || visSel(SITE.sel.to) || visSel(SITE.sel.searchBtn);
  if (!ui) {
    return await laterStage() !== null;
  }
  // NGET uses plain inputs
  const from = await waitFor(SITE.sel.from, 8000).catch(() => null);
  const to = await waitFor(SITE.sel.to, 8000).catch(() => null);
  if (from && j.from) {
    await selectStation(SITE.sel.from, j.from);
  }
  await Behavior.between(200, 400);
  if (to && j.to) {
    await selectStation(SITE.sel.to, j.to);
  }
  await Behavior.between(200, 400);

  // DATE — NGET uses #jDate input
  const dateEl = querySel(SITE.sel.date);
  if (dateEl && j.date) {
    try {
      dateEl.click();
      await Behavior.between(200, 400);
      const d = formatDate(j.date);
      setValue(dateEl, d);
      dateEl.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      // try clicking matching day cell in popup calendar
      const day = datePart(j.date);
      const cell = querySel([`td[data-day="${day}"]`, `td[aria-label*="${day}"]`, '.calendar-date:not(.disabled)']);
      if (cell) { try { cell.click(); } catch(e) {} }
      try { dateEl.dispatchEvent(new KeyboardEvent('keydown', { key:'Escape', bubbles:true })); } catch(e) {}
    } catch(e) {}
  }
  await Behavior.between(200, 400);

  // SEARCH
  const search = querySel(SITE.sel.searchBtn);
  if (search) {
    await IRCTCStore.set('state', { active: true, step: 'select', site: SITE.name });
    try { search.scrollIntoView({ block:'center' }); } catch(e) {}
    await Behavior.between(100, 300);
    try { search.click(); } catch(e) {}
    Log.add('Search submitted', 'success');
  } else {
    Log.add('Search button not found - trying Enter', 'warn');
    await IRCTCStore.set('state', { active: true, step: 'select', site: SITE.name });
  }
  setStatus('Searching...', 35);
  return true;
}

function formatDate(iso) {
  // yyyy-mm-dd -> dd-mm-yyyy
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? `${m[3]}-${m[2]}-${m[1]}` : String(iso || '');
}
function datePart(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso || '');
  return m ? String(parseInt(m[3], 10)) : (iso || '');
}

// --- SELECT TRAIN ---
async function stepSelectTrain() {
  setStatus('Finding your train...', 45);
  const j = CONF.journey || {};
  const target = (j.trainNumber || '').trim();
  await Behavior.between(800, 2000);
  const rows = visAllSel(SITE.sel.trainRow).length ? visAllSel(SITE.sel.trainRow) : (await waitFor(SITE.sel.trainRow, 15000).catch(()=>null));
  const rowList = rows && rows.length ? rows : (rows ? [rows] : []);
  if (!rowList.length) {
    // maybe we already moved past train selection (passenger/payment page)
    if (await laterStage() !== null) return true;
    Log.add('No trains found', 'error'); setStatus('No trains', 45); return false;
  }
  Log.add('Found ' + rowList.length + ' train row(s)');
  // helper: find a button-like node by text within a row
  const buttonByText = (rowEl, needle) => {
    const btns = rowEl.querySelectorAll('button, a, input[type="submit"], input[type="button"]');
    for (const b of btns) if ((b.textContent || b.value || '').trim().toLowerCase().includes(needle.toLowerCase())) return b;
    return null;
  };
  for (const row of rowList) {
    const text = row.textContent || '';
    if (target && !text.includes(target)) continue;
    // NGET general flow: pick a coach class, click the booking-date link, then Book Now
    const coach = row.querySelector('.pre-avl, .avl-fc, button[class*="class"]');
    if (coach) {
      try { coach.click(); } catch(e){}
      Log.add('Coach selected', 'info');
      await Behavior.between(400, 900);
    }
    const bdate = row.querySelector('.link, a.link, .ng-star-inserted');
    if (bdate) {
      try { bdate.click(); } catch(e){}
      Log.add('Booking date selected', 'info');
      await Behavior.between(300, 700);
    }
    const book = row.querySelector('.bookBtn, #book_ticket, .btnDefault, .pre-booking') ||
                 buttonByText(row, 'Book Now') || buttonByText(row, 'Book') || querySel(SITE.sel.bookBtn);
    if (book) {
      await IRCTCStore.set('state', { active: true, step: 'passenger', site: SITE.name });
      if (MODE === 'stealth') { try { book.scrollIntoView({block:'center'}); } catch(e){} await Behavior.between(300,800); }
      book.click();
      Log.add('Selected train, clicking Book', 'success');
      setStatus('Booking...', 55);
      return true;
    }
  }
  Log.add('Could not locate the Book button', 'error');
  return false;
}

// --- PASSENGERS ---
async function stepPassengers() {
  setStatus('Filling passengers...', 65);
  const pax = (CONF.passengers || []).filter(p => p.name);
  const paxInput = visSel(SITE.sel.passengerName);
  if (!paxInput) {
    // already past passenger filling (e.g. landed on payment page)
    return await laterStage() !== null;
  }
  if (!pax.length) { Log.add('No passengers configured', 'error'); return; }
  // Build a name like "NAME AGE" as some IRCTC forms use a single combined field
  for (let i = 0; i < pax.length; i++) {
    const p = pax[i];
    // passenger rows are dynamically added; target the i-th name input
    const nameSel = SITE.sel.passengerName;
    const nameInputs = queryAllSel(nameSel);
    const nameEl = nameInputs && nameInputs[i] ? nameInputs[i] :
      ((await waitFor(nameSel, 15000).catch(()=>null)) || (queryAllSel(nameSel) || [])[i]);
    if (!nameEl) { Log.add('Passenger name field missing', 'error'); continue; }
    if (i === 0) await waitFor(nameSel, 5000).catch(()=>{});
    await Behavior.type(nameEl, p.name || '');
    // age next to it
    let ageEl = null;
    const ageInputs = queryAllSel(SITE.sel.passengerAge);
    ageEl = ageInputs && ageInputs[i] ? ageInputs[i] : querySel(SITE.sel.passengerAge);
    if (ageEl && p.age) { setValue(ageEl, p.age); }
    const gSel = SITE.sel.passengerGender;
    const gInputs = queryAllSel(gSel);
    const genderEl = gInputs && gInputs[i] ? gInputs[i] : querySel(gSel);
    if (genderEl && p.gender) { setSelect(genderEl, p.gender); }
    const bSel = SITE.sel.passengerBerth;
    const bInputs = queryAllSel(bSel);
    const berthEl = bInputs && bInputs[i] ? bInputs[i] : querySel(bSel);
    if (berthEl && p.berth) { try{ setSelect(berthEl, p.berth); }catch(e){} }
    Log.add('Passenger ' + (i+1) + ' filled');
    await Behavior.between(200, 600);
    if (i < pax.length - 1) {
      const add = querySel(SITE.sel.addPassenger);
      if (add) { add.click(); await Behavior.between(200, 500); }
    }
  }
  const mob = querySel(SITE.sel.mobile);
  if (mob && CONF.journey.mobile) { await Behavior.type(mob, CONF.journey.mobile); }
  Log.add('All passengers filled', 'success');
  setStatus('Continue...', 80);
  return true;
}

// --- REVIEW (may need CAPTCHA) ---
async function stepReview() {
  setStatus('Reviewing...', 82);
  const cont = await waitFor(SITE.sel.continueBtn, 15000).catch(()=>null);
  if (cont) {
    await IRCTCStore.set('state', { active: true, step: 'payment', site: SITE.name });
    if (MODE === 'stealth') { try{ cont.scrollIntoView({block:'center'}); }catch(e){} await Behavior.between(300,800); }
    cont.click();
    await Behavior.between(400, 1000);
  }
  // review CAPTCHA if present
  if (querySel(SITE.sel.reviewCaptcha)) {
    await promptCaptcha('Review CAPTCHA');
  }
}

// --- AADHAAR OTP (Tatkal) ---
async function stepOtpIfNeeded() {
  const quota = (CONF.journey || {}).quota || 'GENERAL';
  const isTatkal = /tatkal/i.test(quota);
  await Behavior.between(300, 800);
  const otp = querySel(SITE.sel.otpInput);
  if (otp || isTatkal) {
    // wait a moment for OTP field to render
    try { await waitFor(SITE.sel.otpInput, 8000); } catch(e){}
    if (querySel(SITE.sel.otpInput)) {
      await promptOtp();
    }
  }
}

// --- PAYMENT ---
async function stepPayment() {
  setStatus('Payment step...', 95);
  await Behavior.between(300, 800);
  // only a real payment page: must have payment UI AND no search/passenger forms
  if (visSel(SITE.sel.from) || visSel(SITE.sel.passengerName)) {
    Log.add('Still on an earlier page - payment deferred', 'warn');
    return false;
  }
  if (!visSel(SITE.sel.payBtn) && !visSel(SITE.sel.ewallet)) {
    Log.add('Payment UI not found on this page', 'warn');
    return false;
  }
  const ewallet = querySel(SITE.sel.ewallet);
  if (CONF.paymentMethod === 'E_WALLET' && ewallet) {
    try { ewallet.click(); Log.add('e-Wallet selected', 'success'); } catch(e){}
    await Behavior.between(400, 900);
  }
  const pay = querySel(SITE.sel.payBtn);
  if (pay) { try { pay.click(); } catch(e){} }
  notify('IRCTC Fast Booker', '🎉 Payment screen reached - complete payment on phone!');
  Log.add('🎉 PAYMENT SCREEN - finish payment', 'success');
  setStatus('Payment Ready', 100);
  return true;
}

// ============================================================
// STATE MACHINE + RUNNER (survives page navigation)
// ============================================================
let runner = null;

async function run() {
  if (runner) return;
  CONF = await IRCTCStore.get('config') || {};
  MODE = (CONF.journey && CONF.journey.mode) || 'stealth';
  SITE = detectSite();
  await loadSelectorOverrides();
  createConsole();
  showMode();
  setStatus('Starting...', 2);
  await IRCTCStore.set('state', { active: true, step: 'login', site: SITE.name });
  runner = (async () => {
    try {
      const ok = await stepLogin();
      if (!ok) return;
      await IRCTCStore.set('state', { active: true, step: 'search' });
      const searchPage = 'https://www.irctc.co.in' + SITE.path + 'train-search';
      if (window.location.href.split('#')[0].split('?')[0] === searchPage) {
        driveFromState().catch(()=>{});
      } else {
        navigate(SITE.path + 'train-search');
      }
    } catch (e) {
      Log.add('Error: ' + e.message, 'error');
      setStatus('Error', 0);
    }
  })();
}

async function driveFromState() {
  CONF = await IRCTCStore.get('config') || {};
  SITE = detectSite();
  await loadSelectorOverrides();
  createConsole();
  const state = await IRCTCStore.get('state');
  if (!state || !state.active) return;
  MODE = (CONF.journey && CONF.journey.mode) || 'stealth';
  showMode();

  try {
    if (state.step === 'login') {
      const ok = await stepLogin();
      if (ok) {
        await IRCTCStore.set('state', { active: true, step: 'search' });
        const searchPage = 'https://www.irctc.co.in' + SITE.path + 'train-search';
        if (window.location.href.split('#')[0].split('?')[0] === searchPage) {
          return driveFromState();
        }
        navigate(SITE.path + 'train-search');
      }
      return;
    }

    // continue from the furthest stage the current page shows
    const domStage = laterStage();
    const stage = domStage || state.step || 'search';
    const ORDER = ['search', 'select', 'passenger', 'payment'];
    const urlBefore = location.href;
    for (let i = ORDER.indexOf(stage); i < ORDER.length; i++) {
      const s = ORDER[i];
      const ok = await dispatchStep(s);
      if (!ok) break;
      if (location.href !== urlBefore) break; // navigated away - resume next load
    }
  } catch (e) {
    Log.add('Error: ' + e.message, 'error');
    setStatus('Error', 0);
  }
}

function dispatchStep(s) {
  switch (s) {
    case 'search':    return stepSearch();
    case 'select':    return stepSelectTrain();
    case 'passenger': {
      const p = stepPassengers();
      return p.then(async (ok) => {
        if (!ok) return false;
        await stepReview();
        await stepOtpIfNeeded();
        return true;
      });
    }
    case 'payment':   return stepPayment();
    default:          return Promise.resolve(false);
  }
}

// What stage does the CURRENT page's DOM correspond to? (later stage wins)
// Only visible elements count - hidden panels pollute the guess otherwise.
function visSel(sels) {
  const el = querySel(sels);
  if (!el) return null;
  try { return el.getClientRects().length > 0 ? el : null; } catch (e) { return el; }
}
function visAllSel(sels) {
  const list = queryAllSel(sels) || [];
  return [].filter.call(list, el => { try { return el.getClientRects().length > 0; } catch (e) { return true; } });
}
function laterStage() {
  const fromEl = visSel(SITE.sel.from);
  const paxEl = visSel(SITE.sel.passengerName);
  const trains = visAllSel(SITE.sel.trainRow).length;
  const payEl = visSel(SITE.sel.payBtn) || visSel(SITE.sel.ewallet);
  // a visible search form means we are NOT on a later page
  if (payEl && !fromEl && !paxEl) return 'payment';
  if (paxEl) return 'passenger';
  if (trains) return 'select';
  if (fromEl || visSel(SITE.sel.searchBtn)) return 'search';
  return null;
}

function navigate(path) {
  const base = 'https://www.irctc.co.in';
  const url = base + (path.startsWith('/') ? path : '/' + path);
  window.location.href = url;
}

async function stop() {
  runner = null;
  await IRCTCStore.set('state', { active: false });
  Log.add('Stopped by user', 'error');
}

// ============================================================
// RECON MODE (Phase 0) - dump live DOM structure for mapping
// ============================================================
async function reconReport() {
  const results = {};
  // Auto-capture best live selector per key and persist to storage
  const captured = await captureSelectors();
  results.__captured__ = captured;
  results.__overrides__ = SEL_OVERRIDES;
  const keys = Object.keys(SITE.guess);
  for (const key of keys) {
    const found = [];
    for (const sel of SITE.guess[key]) {
      try {
        const els = document.querySelectorAll(sel.replace(/:has-text\("[^"]*"\)/, ''));
        if (els && els.length) {
          const sample = els[0];
          found.push({
            sel,
            count: els.length,
            tag: sample.tagName,
            id: sample.id || null,
            name: sample.getAttribute('name') || null,
            cls: (sample.className && sample.className.toString ? sample.className.toString() : '') || null,
            type: sample.getAttribute('type') || null,
            ph: sample.getAttribute('placeholder') || null
          });
        }
      } catch (e) {}
    }
    results[key] = found;
  }
  results.__page__ = {
    url: window.location.href,
    title: document.title,
    hasLoginModal: !!querySel(SITE.sel.loginTrigger)
  };
  try {
    const msg = { type: 'recon', data: results };
    if (typeof browser !== 'undefined') browser.runtime.sendMessage(msg);
    else chrome.runtime.sendMessage(msg);
  } catch (e) {}
  // Also mirror to console + visible
  Log.add('RECON: dumping to console/background...', 'warn');
  try { console.log('__IRCTC_RECON__', JSON.stringify(results, null, 2)); } catch(e){}
  return results;
}

// ============================================================
// MESSAGE HANDLING
// ============================================================
function handleMsg(msg, sendResponse) {
  if (!msg) return;
  if (msg.type === 'start') { run(); sendResponse({ok:true}); }
  else if (msg.type === 'stop') { stop(); sendResponse({ok:true}); }
  else if (msg.type === 'recon') { reconReport().then(r => sendResponse({recon:r})); return true; }
  else if (msg.type === 'ping-site') { respondSiteStatus(sendResponse); return true; }
  return true;
}

try {
  if (typeof browser !== 'undefined') browser.runtime.onMessage.addListener((m) => handleMsg(m));
  else chrome.runtime.onMessage.addListener((m, s, cb) => handleMsg(m, cb));
} catch (e) {}

async function respondSiteStatus(sendResponse) {
  try {
    const base = SITE ? SITE.path : '/nget/';
    const start = performance.now();
    const res = await fetch('https://www.irctc.co.in' + base + 'train-search', { method: 'GET', credentials: 'include', mode: 'cors' });
    const latency = Math.round(performance.now() - start);
    const status = { ok: res.ok || res.status < 500, status: res.status, latency, time: new Date().toLocaleTimeString() };
    let hist = await IRCTCStore.get('statusHistory') || [];
    hist.push(latency); hist = hist.slice(-12);
    await IRCTCStore.set('statusHistory', hist);
    if (sendResponse) sendResponse({ site: status, history: hist });
  } catch (e) {
    if (sendResponse) sendResponse({ site: { ok:false, latency:0, error: e.message }, history: [] });
  }
}

// ------------------------------------------------------------
// INIT: resume any in-progress booking; auto-start scheduler
// ------------------------------------------------------------
(function init() {
  try {
    IRCTCStore.get('config').then(cfg => {
      CONF = cfg;
      setTimeout(() => { driveFromState().catch(()=>{}); }, 1500);
      setInterval(() => {
        const h = new Date();
        const now = h.getHours().toString().padStart(2,'0') + ':' + h.getMinutes().toString().padStart(2,'0') + ':' + h.getSeconds().toString().padStart(2,'0');
        const target = (CONF.autoStart || '').trim();
        if (target && now === target && !runner) {
          Log.add('Scheduled time reached - auto starting', 'success');
          run();
        }
      }, 1000);
    });
  } catch (e) {}
})();
