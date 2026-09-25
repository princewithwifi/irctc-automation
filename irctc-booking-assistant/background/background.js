// ============================================================
// IRCTC FAST BOOKER - Background Service Worker
// Keep-alive · scheduled auto-start · notifications · recon relay
// ============================================================

const ETICKET_URL = 'https://www.irctc.co.in/nget/train-search';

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

// ---------- Keep-alive (varied timing, not periodic) ----------
async function keepAlive() {
  const cfg = await Store.get('config') || {};
  if (cfg.keepAlive === false) return;
  try {
    const start = Date.now();
    await fetch(ETICKET_URL, { method: 'GET', credentials: 'include', mode: 'cors' });
    console.log('IRCTC Fast Booker: keep-alive ping ' + (Date.now() - start) + 'ms');
  } catch (e) {}
}

function scheduleKeepAlive() {
  // random 2.5-3.5 min to avoid fixed-pattern detection
  const mins = 2.5 + Math.random() * 1.0;
  try {
    if (typeof browser !== 'undefined' && browser.alarms) {
      browser.alarms.create('keepAlive', { delayInMinutes: mins });
      browser.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'keepAlive') { keepAlive(); scheduleKeepAlive(); } });
    } else if (chrome.alarms) {
      chrome.alarms.create('keepAlive', { delayInMinutes: mins });
      chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'keepAlive') { keepAlive(); scheduleKeepAlive(); } });
    }
  } catch (e) {}
}

// ---------- Scheduled auto-start ----------
async function checkAutoStart() {
  const cfg = await Store.get('config') || {};
  const target = (cfg.autoStart || '').trim();
  if (!target) return;
  const h = new Date();
  const now = h.getHours().toString().padStart(2,'0') + ':' + h.getMinutes().toString().padStart(2,'0') + ':' + h.getSeconds().toString().padStart(2,'0');
  if (now === target) {
    const tabs = await getTabs();
    if (tabs && tabs.length > 0) sendToTab(tabs[0].id, { type: 'start' });
    else createTab(ETICKET_URL);
  }
}

function getTabs() {
  try {
    if (typeof browser !== 'undefined' && browser.tabs) return browser.tabs.query({ url: ['*://www.irctc.co.in/*', '*://irctc.co.in/*'] });
    return new Promise(res => chrome.tabs.query({ url: ['*://www.irctc.co.in/*', '*://irctc.co.in/*'] }, res));
  } catch (e) { return Promise.resolve([]); }
}

function createTab(url) {
  try {
    if (typeof browser !== 'undefined' && browser.tabs) browser.tabs.create({ url });
    else chrome.tabs.create({ url });
  } catch (e) {}
}

function sendToTab(tabId, msg) {
  try {
    if (typeof browser !== 'undefined' && browser.tabs) browser.tabs.sendMessage(tabId, msg);
    else chrome.tabs.sendMessage(tabId, msg);
  } catch (e) {}
}

// ---------- Alarms setup ----------
try {
  if (typeof browser !== 'undefined' && browser.alarms) {
    browser.alarms.create('autoStart', { periodInMinutes: 1 });
    browser.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'autoStart') checkAutoStart(); });
  } else if (chrome.alarms) {
    chrome.alarms.create('autoStart', { periodInMinutes: 1 });
    chrome.alarms.onAlarm.addListener(alarm => { if (alarm.name === 'autoStart') checkAutoStart(); });
  }
} catch (e) {}
scheduleKeepAlive();
keepAlive();

// ---------- Message handling (notify + recon relay) ----------
function notify(title, message) {
  try {
    if (typeof browser !== 'undefined' && browser.notifications) {
      browser.notifications.create({ type: 'basic', iconUrl: 'icons/icon128.png', title, message });
    } else if (chrome.notifications) {
      chrome.notifications.create('irctc', { type: 'basic', iconUrl: 'icons/icon128.png', title, message });
    }
  } catch (e) {}
}

if (typeof browser !== 'undefined' && browser.runtime) {
  browser.runtime.onMessage.addListener(msg => {
    if (!msg) return;
    if (msg.type === 'notify') notify(msg.title, msg.message);
    else if (msg.type === 'recon') {
      // relay recon data to a console log and optionally a background-stored snapshot
      console.log('__IRCTC_RECON__', JSON.stringify(msg.data, null, 2));
      Store.set('reconSnapshot', msg.data);
    } else if (msg.type === 'ping-site') {
      // content script also checks; here nothing needed
    }
  });
} else if (chrome.runtime) {
  chrome.runtime.onMessage.addListener(msg => {
    if (!msg) return;
    if (msg.type === 'notify') notify(msg.title, msg.message);
    else if (msg.type === 'recon') {
      console.log('__IRCTC_RECON__', JSON.stringify(msg.data, null, 2));
      Store.set('reconSnapshot', msg.data);
    }
  });
}
