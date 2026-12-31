/* Run: node tests/logic.test.js  (no dependencies) */
const assert = require('assert');
const L = require('../js/logic.js');
const D = require('../js/data.js');
let n = 0; const ok = (c, m) => { assert(c, m); n++; };

// Draft order shape: 10 bans + 10 picks, 5 per side each
ok(L.DRAFT_ORDER.length === 20, '20 actions');
for (const side of ['blue','red']) for (const type of ['ban','pick'])
  ok(L.DRAFT_ORDER.filter(s=>s.side===side&&s.type===type).length===5, side+type+'=5');

// Fearless: picks lock, bans do not
const g1 = { actions: [] };
const ids = D.CHAMPIONS.slice(0,20).map(c=>c.id);
g1.actions = ids.slice();
const series = [g1, L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame()];
const locked = L.fearlessLocked(series, 1);
const pickedIds = ids.filter((_,i)=>L.DRAFT_ORDER[i].type==='pick');
const bannedIds = ids.filter((_,i)=>L.DRAFT_ORDER[i].type==='ban');
ok(pickedIds.every(id=>locked[id]===1), 'all G1 picks locked in G2');
ok(bannedIds.every(id=>!locked[id]), 'bans do not lock');
ok(Object.keys(L.fearlessLocked(series,0)).length===0, 'nothing locked in G1');

// Validation
ok(!L.validatePlacement(series,1,pickedIds[0]).ok, 'locked pick rejected');
ok(L.validatePlacement(series,1,bannedIds[0]).ok, 'previously banned champ available');
ok(!L.validatePlacement(series,0,ids[0]).ok, 'duplicate in game rejected');
const full=[{actions:ids.slice()},L.emptyGame(),L.emptyGame(),L.emptyGame(),L.emptyGame()];
ok(!L.validatePlacement(full,0,D.CHAMPIONS[30].id).ok, 'complete draft rejected');

// Stats honesty
const w = L.wilson(68,96); ok(w.rate>0.70&&w.lo<w.rate&&w.hi>w.rate, 'wilson interval');
ok(L.wilson(4,5).hi-L.wilson(4,5).lo > w.hi-w.lo, 'small n => wider CI');
ok(L.shrink(4,5,0.5,12) < 0.8, '4/5 shrunk below raw 80%');
ok(L.shrink(68,96,0.5,12) > 0.65, 'large n barely shrunk');
const small = L.insight('x',4,5,0.5), big = L.insight('y',68,96,0.5);
ok(big.score > small.score, 'big sample outranks small streak');
ok(L.reliability(96).label==='High' && L.reliability(5).label==='Very low', 'reliability tiers');

// Synthetic data determinism + shape
const a=D.generateMatches(96), b=D.generateMatches(96);
ok(a.length===576, '576 matches');
ok(JSON.stringify(a)===JSON.stringify(b), 'deterministic seed');
ok(D.CHAMPIONS.length===60, '60 champions');
ok(D.ROLES.every(r=>D.BY_ROLE[r].length===12), '12 champions per role');
const nova=a.filter(m=>m.team==='nova');
const fd=nova.filter(m=>m.firstHerald).length/nova.length;
ok(fd>0.55, 'Nova Herald tendency recoverable from data, got '+fd.toFixed(2));

console.log('All '+n+' assertions passed.');
