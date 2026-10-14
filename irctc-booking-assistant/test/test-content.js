// Test harness for IRCTC Fast Booker core logic
// Loads content.js with a minimal DOM/browser stub and validates pure logic.
'use strict';

const fs = require('fs');
const vm = require('vm');

// ---- minimal browser/DOM stubs ----
const makeElement = () => ({
  value: '', textContent: '', style: {}, className: '',
  tagName: 'INPUT', id: '', dataset: {},
  focus() {}, scrollIntoView() {}, click() {}, querySelector() { return null; },
  querySelectorAll() { return []; },
  dispatchEvent() {}, getBoundingClientRect() { return { left: 0, top: 0 }; },
  setAttribute() {}, getAttribute() { return null; },
  addEventListener() {}, remove() {}
});

class StubStorage {
  constructor() { this.map = {}; }
  async get(keys) {
    if (typeof keys === 'string') return { [keys]: this.map[keys] };
    const out = {};
    (Array.isArray(keys) ? keys : Object.keys(this.map)).forEach(k => out[k] = this.map[k]);
    return out;
  }
  async set(obj) { Object.assign(this.map, obj); }
}
const storage = new StubStorage();

const document = {
  body: makeElement(),
  documentElement: makeElement(),
  createElement: () => makeElement(),
  querySelector: () => null,
  querySelectorAll: () => [],
  getElementById: () => null,
  addEventListener() {},
  appendChild() {}
};
const windowStub = { location: { href: 'https://www.irctc.co.in/nget/train-search' } };
const MutationObserver = function () { this.observe = () => {}; this.disconnect = () => {}; };
const HTMLInputElement = class {};
const HTMLElement = class {};

const sandbox = {
  window: windowStub, document,
  chrome: { storage: { local: storage } },
  MutationObserver, HTMLInputElement, HTMLElement,
  console, performance: { now: () => 0 },
  Event: class {}, KeyboardEvent: class {}, MouseEvent: class {},
  setTimeout: (fn) => 0, setInterval: (fn) => 0, clearInterval: () => {},
  Date, Math, Promise, JSON, Object, Array, String, Error, RegExp
};
sandbox.globalThis = sandbox;

// ---- load source ----
const src = fs.readFileSync(__dirname + '/../content/content.js', 'utf8');
vm.createContext(sandbox);
vm.runInContext(src, sandbox);

const ctx = vm.runInContext(`(function(){
  return {
    detectSite: detectSite,
    formatDate: formatDate,
    datePart: datePart,
    mergedSelectors: mergedSelectors,
    SITES: SITES,
    handleMsg: handleMsg
  };
})()`, sandbox);

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name); }
}

console.log('\n=== detectSite ===');
sandbox.window.location.href = 'https://www.irctc.co.in/nget/train-search';
check('NGET on /nget/ URL', ctx.detectSite().name === 'nget');
sandbox.window.location.href = 'https://www.irctc.co.in/';
check('NGET on homepage (default)', ctx.detectSite().name === 'nget');
sandbox.window.location.href = 'https://www.irctc.co.in/eticket/train-search';
check('ETICKET on /eticket/ URL', ctx.detectSite().name === 'eticket');
sandbox.window.location.href = 'https://www.irctc.co.in/foo/bar';
check('NGET on unknown path', ctx.detectSite().name === 'nget');

console.log('\n=== formatDate / datePart ===');
check('formatDate yyyy-mm-dd -> dd-mm-yyyy', ctx.formatDate('2026-09-05') === '05-09-2026');
check('formatDate passthrough', ctx.formatDate('05-09-2026') === '05-09-2026');
check('formatDate empty', ctx.formatDate('') === '');
check('datePart 2026-09-05 -> 5', ctx.datePart('2026-09-05') === '5');

console.log('\n=== selector merge ===');
const sel = ctx.mergedSelectors({ guess: { from: ['#fromStation'], to: ['#toStation'] } });
check('merged has from key', Array.isArray(sel.from) && sel.from[0] === '#fromStation');
check('merged has to key', Array.isArray(sel.to) && sel.to[0] === '#toStation');

console.log('\n=== NGET selector coverage ===');
const keys = ['loginTrigger','username','password','captchaInput','signinBtn','from','to','date',
  'searchBtn','trainRow','bookBtn','passengerName','passengerAge','passengerGender',
  'passengerBerth','addPassenger','mobile','continueBtn','otpInput','otpVerify','payBtn','ewallet'];
let missing = keys.filter(k => !ctx.SITES.NGET.guess[k] || !ctx.SITES.NGET.guess[k].length);
check('NGET has all ' + keys.length + ' selector keys (missing: ' + missing.join(',') + ')', missing.length === 0);
let missing2 = keys.filter(k => !ctx.SITES.ETICKET.guess[k] || !ctx.SITES.ETICKET.guess[k].length);
check('ETICKET has all ' + keys.length + ' selector keys (missing: ' + missing2.join(',') + ')', missing2.length === 0);

console.log('\n=== handleMsg double-response guard ===');
let respCount = 0;
const fakeResp = () => { respCount++; };
ctx.handleMsg({ type: 'stop' }, fakeResp);
check('stop sends exactly 1 response', respCount === 1);

console.log('\n=== message channel async ===');
check('recon keeps channel open (returns true)', ctx.handleMsg({ type: 'recon' }, fakeResp) === true);
check('ping-site keeps channel open (returns true)', ctx.handleMsg({ type: 'ping-site' }, fakeResp) === true);

console.log('\n----------------------------------------');
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);