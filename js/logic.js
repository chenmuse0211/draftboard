/* DraftBoard pure logic — works in browser (window.DBLogic) and Node (module.exports).
   No DOM, no network. Unit-tested in tests/logic.test.js */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DBLogic = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* Official LoL draft order (20 actions).
     Ban1: B R B R B R | Pick1: B, RR, BB, R | Ban2: R B R B | Pick2: R, BB, R */
  var DRAFT_ORDER = [
    { side: 'blue', type: 'ban' }, { side: 'red', type: 'ban' },
    { side: 'blue', type: 'ban' }, { side: 'red', type: 'ban' },
    { side: 'blue', type: 'ban' }, { side: 'red', type: 'ban' },
    { side: 'blue', type: 'pick' },
    { side: 'red', type: 'pick' }, { side: 'red', type: 'pick' },
    { side: 'blue', type: 'pick' }, { side: 'blue', type: 'pick' },
    { side: 'red', type: 'pick' },
    { side: 'red', type: 'ban' }, { side: 'blue', type: 'ban' },
    { side: 'red', type: 'ban' }, { side: 'blue', type: 'ban' },
    { side: 'red', type: 'pick' },
    { side: 'blue', type: 'pick' }, { side: 'blue', type: 'pick' },
    { side: 'red', type: 'pick' }
  ];

  function emptyGame() { return { actions: [] }; } // actions: champion ids in DRAFT_ORDER order

  /* Fearless rule: any champion PICKED (not banned) in an earlier game of the
     series is unavailable to BOTH teams for the rest of the series. */
  function fearlessLocked(series, gameIndex) {
    var locked = {};
    for (var g = 0; g < gameIndex && g < series.length; g++) {
      var acts = series[g].actions || [];
      for (var i = 0; i < acts.length && i < DRAFT_ORDER.length; i++) {
        if (DRAFT_ORDER[i].type === 'pick' && acts[i]) locked[acts[i]] = g + 1; // game no. where picked
      }
    }
    return locked;
  }

  function usedInGame(game) {
    var used = {};
    (game.actions || []).forEach(function (id) { if (id) used[id] = true; });
    return used;
  }

  /* Returns {ok:true} or {ok:false, reason} for placing champId at the next slot. */
  function validatePlacement(series, gameIndex, champId) {
    var game = series[gameIndex];
    var step = (game.actions || []).length;
    if (step >= DRAFT_ORDER.length) return { ok: false, reason: 'Draft complete for this game.' };
    if (usedInGame(game)[champId]) return { ok: false, reason: 'Already banned or picked in this game.' };
    var locked = fearlessLocked(series, gameIndex);
    if (locked[champId]) {
      return { ok: false, reason: 'Fearless-locked: picked in Game ' + locked[champId] + ', unavailable for the rest of the series.' };
    }
    return { ok: true, step: step, slot: DRAFT_ORDER[step] };
  }

  function draftSummary(series, gameIndex, nameOf) {
    var game = series[gameIndex], out = { blueBans: [], redBans: [], bluePicks: [], redPicks: [] };
    (game.actions || []).forEach(function (id, i) {
      var s = DRAFT_ORDER[i];
      out[s.side + (s.type === 'ban' ? 'Bans' : 'Picks')].push(nameOf(id));
    });
    return out;
  }

  /* ---- Statistics with honest sample sizes ---- */

  /* Wilson score interval for a binomial proportion (95% by default). */
  function wilson(wins, n, z) {
    z = z || 1.96;
    if (!n) return { rate: null, lo: null, hi: null, n: 0 };
    var p = wins / n, d = 1 + z * z / n;
    var centre = (p + z * z / (2 * n)) / d;
    var half = (z / d) * Math.sqrt(p * (1 - p) / n + z * z / (4 * n * n));
    return { rate: p, lo: Math.max(0, centre - half), hi: Math.min(1, centre + half), n: n };
  }

  /* Bayesian shrinkage toward a prior (league baseline): small samples are
     pulled toward the mean instead of shouting. strength = pseudo-games. */
  function shrink(wins, n, prior, strength) {
    strength = strength == null ? 12 : strength;
    if (!n) return prior;
    return (wins + prior * strength) / (n + strength);
  }

  function reliability(n) {
    if (n >= 60) return { label: 'High', cls: 'rel-high' };
    if (n >= 25) return { label: 'Medium', cls: 'rel-med' };
    if (n >= 8) return { label: 'Low', cls: 'rel-low' };
    return { label: 'Very low', cls: 'rel-vlow' };
  }

  /* One scouting insight: team rate vs league baseline, with n, CI, shrunk
     estimate and a score that discounts small samples. */
  function insight(label, wins, n, baseline, hint) {
    var w = wilson(wins, n);
    var adj = shrink(wins, n, baseline, 12);
    var effect = adj - baseline;
    var score = Math.abs(effect) * Math.min(1, n / 60); // small-n discount
    return {
      label: label, wins: wins, n: n, rate: w.rate, lo: w.lo, hi: w.hi,
      baseline: baseline, adjusted: adj, effect: effect, score: score,
      reliability: reliability(n), hint: hint || ''
    };
  }

  function mean(xs) { return xs.length ? xs.reduce(function (a, b) { return a + b; }, 0) / xs.length : null; }
  function pct(x, digits) { return x == null ? '—' : (x * 100).toFixed(digits == null ? 0 : digits) + '%'; }
  function signedPct(x) { return x == null ? '—' : (x >= 0 ? '+' : '') + (x * 100).toFixed(1) + ' pts'; }

  return {
    DRAFT_ORDER: DRAFT_ORDER, emptyGame: emptyGame, fearlessLocked: fearlessLocked,
    usedInGame: usedInGame, validatePlacement: validatePlacement, draftSummary: draftSummary,
    wilson: wilson, shrink: shrink, reliability: reliability, insight: insight,
    mean: mean, pct: pct, signedPct: signedPct
  };
});
