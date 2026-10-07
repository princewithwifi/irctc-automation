// ============================================================
// IRCTC FAST BOOKER - Popup Logic
// ============================================================

const Store = {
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
    const obj = {};
    obj[key] = value;
    try {
      if (typeof browser !== 'undefined' && browser.storage) {
        await browser.storage.local.set(obj);
      } else {
        await chrome.storage.local.set(obj);
      }
    } catch (e) {}
  }
};

function toast(msg) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; document.body.appendChild(t); }
  t.textContent = msg;
  t.style.display = 'block';
  setTimeout(() => t.style.display = 'none', 2000);
}

// ---------- Tabs ----------
document.querySelectorAll('.tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('.tab-panel').forEach(p => p.classList.remove('active'));
    tab.classList.add('active');
    document.getElementById('panel-' + tab.dataset.tab).classList.add('active');
  });
});

// ---------- Passenger list ----------
let passengers = [];

function esc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function renderPassengers() {
  const list = document.getElementById('passengerList');
  list.innerHTML = '';
  passengers.forEach((p, i) => {
    const row = document.createElement('div');
    row.className = 'passenger-row';
    row.innerHTML = `
      <div class="mini-row">
        <label style="flex:2">Name
          <input type="text" data-idx="${i}" data-field="name" value="${esc(p.name)}" placeholder="Passenger ${i+1}">
        </label>
        <label style="flex:1">Age
          <input type="number" data-idx="${i}" data-field="age" value="${esc(p.age)}" placeholder="Age">
        </label>
      </div>
      <div class="mini-row">
        <label>Gender
          <select data-idx="${i}" data-field="gender">
            <option value="Male" ${p.gender==='Male'?'selected':''}>Male</option>
            <option value="Female" ${p.gender==='Female'?'selected':''}>Female</option>
            <option value="Transgender" ${p.gender==='Transgender'?'selected':''}>Transgender</option>
          </select>
        </label>
        <label>Berth
          <select data-idx="${i}" data-field="berth">
            ${['No Preference','Lower','Middle','Upper','Side Lower','Side Upper','Window Side'].map(b =>
              `<option value="${b}" ${p.berth===b?'selected':''}>${b}</option>`).join('')}
          </select>
        </label>
        <label>Food
          <select data-idx="${i}" data-field="food">
            ${['No Food','Veg','Non Veg'].map(f => `<option value="${f}" ${p.food===f?'selected':''}>${f}</option>`).join('')}
          </select>
        </label>
        <button class="remove-pax" data-idx="${i}">✕</button>
      </div>
    `;
    list.appendChild(row);
  });

  // wire events
  list.querySelectorAll('input, select').forEach(el => {
    el.addEventListener('change', () => {
      const idx = +el.dataset.idx;
      passengers[idx][el.dataset.field] = el.value;
    });
  });
  list.querySelectorAll('.remove-pax').forEach(btn => {
    btn.addEventListener('click', () => {
      passengers.splice(+btn.dataset.idx, 1);
      renderPassengers();
      autosavePassengers();
    });
  });
  bindPassengerAutosave();
}

document.getElementById('addPassenger').addEventListener('click', () => {
  passengers.push({ name: '', age: '', gender: 'Male', berth: 'No Preference', food: 'No Food' });
  renderPassengers();
});

// ---------- Load saved config ----------
async function loadConfig() {
  const cfg = await Store.get('config') || {};

  // journey
  const j = cfg.journey || {};
  document.getElementById('tripName').value = j.tripName || 'Delhi-Islampur';
  document.getElementById('from').value = j.from || 'NDLS';
  document.getElementById('to').value = j.to || 'IPR';
  document.getElementById('date').value = j.date || '2026-11-02';
  document.getElementById('class').value = j.class || '3A';
  document.getElementById('quota').value = j.quota || 'GENERAL';
  document.getElementById('trainNumber').value = j.trainNumber || '';
  document.getElementById('mobile').value = j.mobile || '';
  document.getElementById('mode').value = j.mode || 'stealth';

  // passengers
  passengers = (cfg.passengers || []).slice();
  if (passengers.length === 0) passengers.push({ name: 'anti', age: '34', gender: 'Female', berth: 'Upper', food: 'No Food' });
  renderPassengers();

  // login
  if (cfg.username) document.getElementById('username').value = cfg.username;
  else if (!cfg.username && !cfg.password) document.getElementById('username').value = 'prince12125885';
  if (cfg.password) document.getElementById('password').value = cfg.password;
  else if (!cfg.password && !cfg.username) document.getElementById('password').value = 'Kumarprince74@';

  // settings
  document.getElementById('paymentMethod').value = cfg.paymentMethod || 'E_WALLET';
  if (cfg.keepAlive !== undefined) document.getElementById('keepAlive').checked = cfg.keepAlive;
  document.getElementById('autoStart').value = cfg.autoStart || '';
  if (cfg.sound !== undefined) document.getElementById('sound').checked = cfg.sound;
  if (cfg.captchaApi !== undefined) document.getElementById('captchaApi').checked = cfg.captchaApi;

  // checklist
  const cl = cfg.checklist || {};
  document.getElementById('chkAadhaar').checked = !!cl.aadhaar;
  document.getElementById('chkMaster').checked = !!cl.master;
  document.getElementById('chkMobile').checked = !!cl.mobile;
  document.getElementById('chkWallet').checked = !!cl.wallet;
}

// ---- Auto-save: every field persists on change so nothing is lost
// if the popup closes (extension popups close on blur). Explicit
// Save buttons remain for confirmation/toast.
// ----------------------------------------------------------------

async function saveConfig() {
  const cfg = await Store.get('config') || {};
  cfg.journey = {
    tripName: document.getElementById('tripName').value,
    from: document.getElementById('from').value,
    to: document.getElementById('to').value,
    date: document.getElementById('date').value,
    class: document.getElementById('class').value,
    quota: document.getElementById('quota').value,
    trainNumber: document.getElementById('trainNumber').value,
    mobile: document.getElementById('mobile').value,
    mode: document.getElementById('mode').value || 'stealth'
  };
  cfg.passengers = passengers.filter(p => p.name).map(p => ({
    name: p.name, age: p.age, gender: p.gender, berth: p.berth, food: p.food
  }));
  await Store.set('config', cfg);
  toast('Saved!');
  return cfg;
}

async function autosaveJourney() {
  const cfg = await Store.get('config') || {};
  cfg.journey = {
    tripName: document.getElementById('tripName').value,
    from: document.getElementById('from').value,
    to: document.getElementById('to').value,
    date: document.getElementById('date').value,
    class: document.getElementById('class').value,
    quota: document.getElementById('quota').value,
    trainNumber: document.getElementById('trainNumber').value,
    mobile: document.getElementById('mobile').value,
    mode: document.getElementById('mode').value || 'stealth'
  };
  await Store.set('config', cfg);
  updateTatkalWarn();
}

async function autosavePassengers() {
  const cfg = await Store.get('config') || {};
  cfg.passengers = passengers.filter(p => p.name).map(p => ({
    name: p.name, age: p.age, gender: p.gender, berth: p.berth, food: p.food
  }));
  await Store.set('config', cfg);
}

async function autosaveLogin() {
  const cfg = await Store.get('config') || {};
  cfg.username = document.getElementById('username').value;
  cfg.password = document.getElementById('password').value;
  await Store.set('config', cfg);
}

async function autosaveSettings() {
  const cfg = await Store.get('config') || {};
  cfg.paymentMethod = document.getElementById('paymentMethod').value;
  cfg.keepAlive = document.getElementById('keepAlive').checked;
  cfg.autoStart = document.getElementById('autoStart').value;
  cfg.sound = document.getElementById('sound').checked;
  cfg.captchaApi = document.getElementById('captchaApi').checked;
  cfg.checklist = {
    aadhaar: document.getElementById('chkAadhaar').checked,
    master: document.getElementById('chkMaster').checked,
    mobile: document.getElementById('chkMobile').checked,
    wallet: document.getElementById('chkWallet').checked
  };
  await Store.set('config', cfg);
}

document.getElementById('saveJourney').addEventListener('click', () => saveConfig());
document.getElementById('savePassengers').addEventListener('click', () => saveConfig());
document.getElementById('saveLogin').addEventListener('click', async () => { await autosaveLogin(); toast('Login saved!'); });
document.getElementById('saveSettings').addEventListener('click', async () => { await autosaveSettings(); toast('Settings saved!'); });

// Auto-save journey fields on every change
['tripName','from','to','date','class','quota','trainNumber','mobile','mode'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', () => autosaveJourney());
});
// Also save on typing (input) for text fields so partial values persist
['tripName','from','to','trainNumber','mobile'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('input', () => autosaveJourney());
});

// Auto-save passenger fields (on the rendered rows; re-bound on render)
function bindPassengerAutosave() {
  document.querySelectorAll('#passengerList input, #passengerList select').forEach(el => {
    el.addEventListener('change', () => autosavePassengers());
  });
}
// call after every renderPassengers() below

// Auto-save login + settings fields on every change
['username','password'].forEach(id => {
  const el = document.getElementById(id);
  if (el) { el.addEventListener('input', () => autosaveLogin()); el.addEventListener('change', () => autosaveLogin()); }
});
['paymentMethod','keepAlive','autoStart','sound','captchaApi','chkAadhaar','chkMaster','chkMobile','chkWallet'].forEach(id => {
  const el = document.getElementById(id);
  if (el) el.addEventListener('change', () => autosaveSettings());
});

// ---------- Station autocomplete ----------
// Uses MAJOR_STATIONS from shared/stations.js (loaded via popup.html)
const STATIONS = typeof MAJOR_STATIONS !== 'undefined' ? MAJOR_STATIONS : [];

function bindAutocomplete(inputId) {
  const input = document.getElementById(inputId);
  let box = null;
  input.addEventListener('input', () => {
    const val = input.value.trim().toLowerCase();
    if (!val) { if (box) box.remove(); box = null; return; }
    const matches = STATIONS.filter(s =>
      s.name.toLowerCase().includes(val) || s.code.toLowerCase().includes(val)).slice(0, 6);
    if (!box) {
      box = document.createElement('div');
      box.style.cssText = 'position:absolute;background:#1e293b;border:1px solid #334155;border-radius:6px;overflow:hidden;width:' + input.offsetWidth + 'px;z-index:100;';
      document.body.appendChild(box);
    }
    box.innerHTML = '';
    matches.forEach(s => {
      const item = document.createElement('div');
      item.textContent = s.name + ' (' + s.code + ')';
      item.style.cssText = 'padding:7px 10px;cursor:pointer;font-size:12px;';
      item.onmouseover = () => item.style.background = '#334155';
      item.onmouseout = () => item.style.background = '';
      item.onclick = () => {
        input.value = s.code;
        if (box) { box.remove(); box = null; }
        autosaveJourney();
      };
      box.appendChild(item);
    });
    const rect = input.getBoundingClientRect();
    box.style.top = (rect.bottom + window.scrollY) + 'px';
    box.style.left = (rect.left + window.scrollX) + 'px';
  });
  input.addEventListener('blur', () => { setTimeout(() => { if (box) { box.remove(); box = null; } }, 200); });
}
bindAutocomplete('from');
bindAutocomplete('to');

// ---------- Open site & book ----------
document.getElementById('openSite').addEventListener('click', async () => {
  await saveConfig();
  const url = 'https://www.irctc.co.in/nget/train-search';
  try {
    if (typeof browser !== 'undefined' && browser.tabs) {
      const tab = await browser.tabs.create({ url });
      setTimeout(() => { try { browser.tabs.sendMessage(tab.id, { type: 'start' }); } catch(e){} }, 7000);
    } else {
      chrome.tabs.create({ url }, (tab) => {
        setTimeout(() => { try { chrome.tabs.sendMessage(tab.id, { type: 'start' }); } catch(e){} }, 7000);
      });
    }
  } catch (e) {
    window.open(url, '_blank');
  }
  window.close();
});

// ---------- Status check ----------
async function refreshStatus() {
  const dot = document.getElementById('statusDot');
  const text = document.getElementById('siteStatusText');
  const latency = document.getElementById('siteLatency');
  dot.className = 'status-dot';
  text.textContent = 'Checking...';
  latency.textContent = '';

  // daily maintenance blackout 23:45-00:20 IST
  const nowUtc = new Date();
  const ist = new Date(nowUtc.getTime() + (5.5 * 60 + 30) * 60000);
  const hm = ist.getHours() * 60 + ist.getMinutes();
  const inBlackout = hm >= (23 * 60 + 45) || hm < 20; // after 23:45 or before 00:20

  try {
    const start = performance.now();
    const res = await fetch('https://www.irctc.co.in/nget/train-search', { method: 'GET', mode: 'cors', cache: 'no-store' });
    const ms = Math.round(performance.now() - start);
    const ok = res.ok || res.status < 500;
    dot.className = 'status-dot ' + (ok ? 'ok' : 'bad');
    if (inBlackout) {
      text.textContent = 'Planned maintenance window (23:45–00:20 IST) — may be down';
    } else {
      text.textContent = ok ? 'IRCTC is ONLINE' : 'IRCTC responded (status ' + res.status + ')';
    }
    latency.textContent = '⏱ ' + ms + 'ms' + (inBlackout ? ' · maintenance' : '');
    let hist = await Store.get('statusHistory') || [];
    hist.push(ms);
    hist = hist.slice(-12);
    await Store.set('statusHistory', hist);
    renderChart(hist);
  } catch (e) {
    dot.className = 'status-dot ' + (inBlackout ? 'ok' : 'bad');
    text.textContent = inBlackout ? 'Planned maintenance window' : 'IRCTC unreachable';
    latency.textContent = inBlackout ? 'normal downtime' : 'No response';
  }
}

function renderChart(hist) {
  const chart = document.getElementById('latencyChart');
  chart.innerHTML = '';
  if (!hist.length) { chart.innerHTML = '<div style="color:#64748b;font-size:11px">No data yet</div>'; return; }
  const max = Math.max(...hist, 100);
  hist.forEach(ms => {
    const bar = document.createElement('div');
    bar.className = 'bar ' + (ms > max*0.8 ? 'high' : ms > max*0.5 ? 'med' : '');
    bar.style.height = Math.max(4, (ms / max) * 100) + '%';
    bar.title = ms + 'ms';
    chart.appendChild(bar);
  });
}

document.getElementById('refreshStatus').addEventListener('click', refreshStatus);

// ---------- Tatkal warning toggle ----------
function updateTatkalWarn() {
  const quota = document.getElementById('quota').value || '';
  const warn = document.getElementById('tatkalWarn');
  if (warn) warn.classList.toggle('show', /tatkal/i.test(quota));
}
document.getElementById('quota').addEventListener('change', updateTatkalWarn);

// ---------- Recon tool ----------
async function sendTabMessage(msg) {
  const tabs = await getIRCTCTabs();
  if (tabs && tabs.length) {
    try {
      if (typeof browser !== 'undefined' && browser.tabs) {
        return await browser.tabs.sendMessage(tabs[0].id, msg);
      }
      return await new Promise(res => chrome.tabs.sendMessage(tabs[0].id, msg, res));
    } catch (e) { return null; }
  }
  return null;
}
function getIRCTCTabs() {
  try {
    if (typeof browser !== 'undefined' && browser.tabs) return browser.tabs.query({ url: ['*://www.irctc.co.in/*', '*://irctc.co.in/*'] });
    return new Promise(res => chrome.tabs.query({ url: ['*://www.irctc.co.in/*', '*://irctc.co.in/*'] }, res));
  } catch (e) { return Promise.resolve([]); }
}

document.getElementById('reconBtn').addEventListener('click', async () => {
  const out = document.getElementById('reconOut');
  out.classList.add('show');
  const tabs = await getIRCTCTabs();
  if (!tabs || !tabs.length) {
    out.textContent = 'No IRCTC tab open. Open irctc.co.in (logged in) and click again.';
    return;
  }
  out.textContent = 'Capturing live DOM for: ' + (tabs[0].url || '') + '...';
  const resp = await sendTabMessage({ type: 'recon' });
  if (resp && resp.recon) {
    const captured = (resp.recon.__captured__ && Object.keys(resp.recon.__captured__).length) || 0;
    const stored = (resp.recon.__overrides__ && Object.keys(resp.recon.__overrides__).length) || 0;
    out.textContent = '✔ Captured ' + captured + ' live selectors (' + stored + ' active). Overrides saved — booking now targets the real DOM. Full dump in console.';
    console.log('__IRCTC_RECON__', resp.recon);
  } else if (resp === null) {
    // content script not injected on this page — try opening correct URL
    out.textContent = 'No content script on that tab (wrong URL or not loaded). Open /nget/train-search (logged in) and click again.';
  } else {
    out.textContent = 'Recon done — see browser/background console for __IRCTC_RECON__.';
  }
});

// init
loadConfig();
setTimeout(refreshStatus, 500);
updateTatkalWarn();
