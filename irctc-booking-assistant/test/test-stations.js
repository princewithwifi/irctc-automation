// Validate shared/stations.js — no duplicate codes, sensible entries
'use strict';
const fs = require('fs');
const vm = require('vm');

const sandbox = { console };
sandbox.window = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(__dirname + '/../shared/stations.js', 'utf8'), sandbox);
const ST = vm.runInContext('MAJOR_STATIONS', sandbox);

let pass = 0, fail = 0;
function check(name, cond) {
  if (cond) { pass++; console.log('  PASS  ' + name); }
  else { fail++; console.log('  FAIL  ' + name); }
}

console.log('=== stations.js integrity (' + ST.length + ' stations) ===');

const byCode = {};
const dups = [];
const badCodes = [];
for (const s of ST) {
  if (byCode[s.code]) { dups.push(s.code + ':' + s.name); }
  else byCode[s.code] = s.name;
  if (!/^[A-Z]{1,5}$/.test(s.code)) badCodes.push(s.code);
  if (!s.name || s.name.trim().length < 3) badCodes.push('name:' + s.code);
}
check('no duplicate station codes', dups.length === 0);
if (dups.length) console.log('       duplicates: ' + dups.join(', '));
check('all codes valid 1-5 A-Z', badCodes.length === 0);
if (badCodes.length) console.log('       bad: ' + badCodes.join(', '));

// spot-check historically-wrong mappings from original file
check('Nizamuddin = NZM not NDLS', ST.find(s => s.name === 'Nizamuddin')?.code === 'NZM');
check('Madurai = MDU not MAS', ST.find(s => s.name === 'Madurai')?.code === 'MDU');
check('New Delhi = NDLS', ST.find(s => s.name === 'New Delhi')?.code === 'NDLS');
check('Chennai Central = MAS', ST.find(s => s.name === 'Chennai Central')?.code === 'MAS');
check('Ambala = UMB', ST.find(s => s.name === 'Ambala')?.code === 'UMB');
check('Prayagraj Junction = PRYJ', ST.find(s => s.name === 'Prayagraj Junction')?.code === 'PRYJ');
check('Banaras = BSB', ST.find(s => s.name === 'Banaras')?.code === 'BSB');

console.log('\n----------------------------------------');
console.log(pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);