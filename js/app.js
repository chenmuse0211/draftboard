/* DraftBoard UI. State: series (5 games) + scouting filters, persisted to
   localStorage. All stats come from DBLogic over the synthetic DBData set. */
(function () {
  'use strict';
  var L = window.DBLogic, D = window.DBData;
  var MATCHES = D.generateMatches(96); // 6 teams x 96 = 576 synthetic matches
  var LS_KEY = 'draftboard-v1';

  var state = {
    series: [L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame()],
    game: 0, team: 'nova', patch: 'all', side: 'all', window: 'all',
    roleFilter: 'ALL', query: '', blueName: 'Our Team', redName: 'Opponent'
  };
  try {
    var saved = JSON.parse(localStorage.getItem(LS_KEY) || 'null');
    if (saved && saved.series && saved.series.length === 5) state = Object.assign(state, saved);
  } catch (e) { /* fresh start */ }

  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function save() { try { localStorage.setItem(LS_KEY, JSON.stringify(state)); } catch (e) {} }
  var toastTimer;
  function toast(msg) {
    var t = $('toast'); t.textContent = msg; t.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { t.classList.remove('show'); }, 2600);
  }
  function initials(name) { return name.replace(/[^A-Za-z ]/g, '').split(' ').map(function (w) { return w[0]; }).join('').slice(0, 2).toUpperCase(); }
  function avatar(c, size) {
    return '<span class="avatar" style="background:hsl(' + c.hue + ' 72% 68%)">' + initials(c.name) + '</span>';
  }

  /* ---------- scouting data slices ---------- */
  function teamMatches() {
    var ms = MATCHES.filter(function (m) { return m.team === state.team; });
    if (state.patch !== 'all') ms = ms.filter(function (m) { return m.patch === state.patch; });
    if (state.side !== 'all') ms = ms.filter(function (m) { return m.side === state.side; });
    if (state.window !== 'all') ms = ms.slice(-Number(state.window));
    return ms;
  }
  function leagueBaseline(key) { // baseline over ALL synthetic matches, same patch filter
    var ms = MATCHES.filter(function (m) { return state.patch === 'all' || m.patch === state.patch; });
    return ms.filter(function (m) { return m[key]; }).length / ms.length;
  }
  var METRICS = [
    ['firstDrake', 'First drake', 'Stacks soul early — contest river vision before 5:00.'],
    ['firstHerald', 'First Herald', 'Plays for top-side tempo — match Herald or trade drake + plates.'],
    ['firstTower', 'First tower', 'Converts lanes into structures — protect the weak-side tower.'],
    ['firstBlood', 'First blood', 'Early skirmish team — ward river entrances, avoid level-3 coin flips.'],
    ['invade', 'Early invade', 'Invades before 3:30 — start opposite quadrant or guard entrances.'],
    ['laneSwap', 'Lane swap', 'Swaps to dodge matchups — prepare swap response and early Herald cover.'],
    ['blindPick', 'Blind-picks a solo lane', 'Comfortable blind-picking — save counter-pick for their blind.'],
    ['win', 'Win rate', 'Overall strength in this slice.']
  ];

  function buildInsights(ms) {
    return METRICS.map(function (m) {
      var wins = ms.filter(function (x) { return x[m[0]]; }).length;
      return L.insight(m[1], wins, ms.length, leagueBaseline(m[0]), m[2]);
    }).sort(function (a, b) { return b.score - a.score; });
  }

  /* ---------- render: controls ---------- */
  function renderControls(ms) {
    var team = D.TEAMS.filter(function (t) { return t.id === state.team; })[0];
    var wins = ms.filter(function (m) { return m.win; }).length;
    var w = L.wilson(wins, ms.length);
    $('sample-summary').innerHTML = esc(team.name) + ' · ' + esc(team.style) +
      ' · <span class="muted">n=' + ms.length + ' games, ' + L.pct(w.rate) + ' WR (95% CI ' +
      L.pct(w.lo) + '–' + L.pct(w.hi) + ')</span>';
    $('rec-team').textContent = team.name;
    $('insight-n').textContent = 'n=' + ms.length + ' · ranked by shrunk effect × sample weight';
  }

  /* ---------- render: draft board ---------- */
  function slotHTML(side, type, stepIdx, champId, isNext) {
    var label = (type === 'ban' ? 'Ban ' : 'Pick ') + (stepIdx + 1);
    if (!champId) {
      return '<div class="slot empty' + (isNext ? ' next' : '') + '"><span class="step">' + label +
        '</span><span>' + (isNext ? '← click a champion below' : '—') + '</span></div>';
    }
    var c = D.BY_ID[champId];
    return '<div class="slot ' + type + '"><span class="step">' + label + '</span>' + avatar(c) +
      '<span><span class="nm">' + esc(c.name) + '</span><br><span class="meta">' + c.role + ' · ' +
      c.tags.join(', ') + '</span></span></div>';
  }

  function renderBoard() {
    // game tabs
    $('game-tabs').innerHTML = state.series.map(function (g, i) {
      var done = g.actions.length >= 20;
      return '<button role="tab" data-game="' + i + '" class="' + (i === state.game ? 'active' : '') +
        (done ? ' done' : '') + '">Game ' + (i + 1) + '<span class="dot"></span></button>';
    }).join('');

    var game = state.series[state.game], step = game.actions.length;
    var blueSlots = [], redSlots = [], counters = { blue: { ban: 0, pick: 0 }, red: { ban: 0, pick: 0 } };
    L.DRAFT_ORDER.forEach(function (slot, i) {
      var idx = counters[slot.side][slot.type]++;
      var html = slotHTML(slot.side, slot.type, idx, game.actions[i], i === step);
      (slot.side === 'blue' ? blueSlots : redSlots).push(html);
    });
    $('col-blue').innerHTML = blueSlots.join('');
    $('col-red').innerHTML = redSlots.join('');
    $('col-blue').className = 'side-col col-blue'; $('col-red').className = 'side-col col-red';

    var turn = $('turn-indicator');
    if (step >= 20) { turn.textContent = '✓ Game ' + (state.game + 1) + ' draft complete'; turn.className = 'turn done'; }
    else {
      var s = L.DRAFT_ORDER[step];
      turn.textContent = 'Step ' + (step + 1) + '/20 · ' +
        (s.side === 'blue' ? state.blueName : state.redName) + ' to ' + s.type.toUpperCase();
      turn.className = 'turn';
    }

    // fearless locks
    var locked = L.fearlessLocked(state.series, state.game);
    var lockedIds = Object.keys(locked);
    $('locked-list').innerHTML = lockedIds.length
      ? lockedIds.map(function (id) {
          return '<span class="chip">🔒 ' + esc(D.BY_ID[id].name) + ' · G' + locked[id] + '</span>';
        }).join('')
      : '<span class="muted">Nothing locked yet — picks from earlier games lock here.</span>';

    // comp snapshot
    var sum = L.draftSummary(state.series, state.game, function (id) { return D.BY_ID[id].name; });
    function tagsOf(names) {
      var t = {}; names.forEach(function (n) {
        var c = D.CHAMPIONS.filter(function (x) { return x.name === n; })[0];
        if (c) c.tags.forEach(function (x) { t[x] = (t[x] || 0) + 1; });
      });
      return Object.keys(t).sort(function (a, b) { return t[b] - t[a]; }).slice(0, 3).join(' · ') || '—';
    }
    $('comp-card').innerHTML =
      '<strong>' + esc(state.blueName) + '</strong> ' + (sum.bluePicks.join(', ') || '<span class="muted">no picks yet</span>') +
      '<br><span class="muted">identity:</span> ' + tagsOf(sum.bluePicks) +
      '<hr style="border-color:var(--line)">' +
      '<strong>' + esc(state.redName) + '</strong> ' + (sum.redPicks.join(', ') || '<span class="muted">no picks yet</span>') +
      '<br><span class="muted">identity:</span> ' + tagsOf(sum.redPicks) +
      '<br><span class="muted small">' + lockedIds.length + ' champions fearless-locked · ' +
      (60 - lockedIds.length - step) + ' still available this game</span>';
  }

  /* ---------- render: champion pool ---------- */
  function renderPool() {
    var locked = L.fearlessLocked(state.series, state.game);
    var used = L.usedInGame(state.series[state.game]);
    var q = state.query.trim().toLowerCase();
    var list = D.CHAMPIONS.filter(function (c) {
      if (state.roleFilter !== 'ALL' && c.role !== state.roleFilter) return false;
      if (q && c.name.toLowerCase().indexOf(q) < 0 && c.tags.join(' ').indexOf(q) < 0) return false;
      return true;
    });
    $('pool-count').textContent = '· ' + list.length + ' shown';
    $('pool').innerHTML = list.map(function (c) {
      var reason = used[c.id] ? 'Already used in this game'
        : locked[c.id] ? 'Fearless-locked (picked in Game ' + locked[c.id] + ')' : '';
      return '<button class="champ" data-champ="' + c.id + '"' + (reason ? ' disabled title="' + esc(reason) + '"' : '') + '>' +
        avatar(c) + '<span class="nm">' + esc(c.name) + '</span>' +
        '<span class="meta">' + c.role + ' · ' + c.tags.join(', ') + '</span>' +
        (locked[c.id] ? '<span class="locktag">🔒 locked G' + locked[c.id] + '</span>' : '') + '</button>';
    }).join('') || '<p class="muted">No champions match. Clear the search.</p>';
  }

  /* ---------- render: scouting panels ---------- */
  function insightHTML(ins) {
    var cls = ins.effect >= 0 ? 'pos' : 'neg';
    return '<div class="insight"><div class="top"><span class="lbl">' + esc(ins.label) + '</span>' +
      '<span class="val">' + L.pct(ins.rate) + ' <span class="muted small">(' + ins.wins + '/' + ins.n + ')</span></span></div>' +
      '<div class="bar"><span class="ci" style="left:' + (ins.lo * 100) + '%;width:' + ((ins.hi - ins.lo) * 100) + '%"></span>' +
      '<span class="base" style="left:' + (ins.baseline * 100) + '%" title="League baseline ' + L.pct(ins.baseline) + '"></span>' +
      '<span class="dot" style="left:' + (ins.adjusted * 100) + '%" title="Shrunk estimate ' + L.pct(ins.adjusted) + '"></span></div>' +
      '<div class="sub">League ' + L.pct(ins.baseline) + ' · shrunk estimate <strong>' + L.pct(ins.adjusted) + '</strong> ' +
      '(<span class="' + cls + '">' + L.signedPct(ins.effect) + '</span>) · 95% CI ' + L.pct(ins.lo) + '–' + L.pct(ins.hi) +
      ' · <span class="rel ' + ins.reliability.cls + '">' + ins.reliability.label + ' · n=' + ins.n + '</span></div>' +
      '<div class="sub">' + esc(ins.hint) + '</div></div>';
  }

  function renderScout(ms) {
    $('insights').innerHTML = buildInsights(ms).slice(0, 5).map(insightHTML).join('');

    // macro profile: continuous + side split
    var blue = ms.filter(function (m) { return m.side === 'blue'; });
    var red = ms.filter(function (m) { return m.side === 'red'; });
    function wr(arr) { return arr.length ? arr.filter(function (m) { return m.win; }).length / arr.length : null; }
    var rows = [
      ['Blue-side WR', wr(blue), 'n=' + blue.length, 0.5],
      ['Red-side WR', wr(red), 'n=' + red.length, 0.5],
      ['First drake', rate(ms, 'firstDrake'), 'n=' + ms.length, leagueBaseline('firstDrake')],
      ['First Herald', rate(ms, 'firstHerald'), 'n=' + ms.length, leagueBaseline('firstHerald')],
      ['Early invade', rate(ms, 'invade'), 'n=' + ms.length, leagueBaseline('invade')],
      ['Lane swap', rate(ms, 'laneSwap'), 'n=' + ms.length, leagueBaseline('laneSwap')]
    ];
    function rate(arr, k) { return arr.length ? arr.filter(function (m) { return m[k]; }).length / arr.length : null; }
    var gold = L.mean(ms.map(function (m) { return m.gold15; }));
    var dur = L.mean(ms.map(function (m) { return m.duration; }));
    var drakes = L.mean(ms.map(function (m) { return m.drakes; }));
    var barons = L.mean(ms.map(function (m) { return m.barons; }));
    $('macro').innerHTML = rows.map(function (r) {
      return '<div class="macro-row"><span>' + r[0] + '</span><span class="track">' +
        '<span class="fill" style="width:' + ((r[1] || 0) * 100) + '%"></span>' +
        '<span class="base" style="left:' + (r[3] * 100) + '%"></span></span>' +
        '<span class="num">' + L.pct(r[1]) + ' <span class="muted">' + r[2] + '</span></span></div>';
    }).join('') +
    '<p class="small muted" style="margin:10px 0 0">Avg gold @15: <strong style="color:var(--text)">' +
      (gold >= 0 ? '+' : '') + Math.round(gold) + '</strong> · avg game ' + dur.toFixed(1) + ' min · ' +
      drakes.toFixed(1) + ' drakes · ' + barons.toFixed(1) + ' Barons per game (n=' + ms.length + ')</p>';

    // comfort picks + ban suggestions from the same slice
    var byChamp = {};
    ms.forEach(function (m) {
      D.ROLES.forEach(function (r) {
        var id = m.picks[r];
        byChamp[id] = byChamp[id] || { n: 0, wins: 0, role: r };
        byChamp[id].n++; if (m.win) byChamp[id].wins++;
      });
    });
    $('comfort').innerHTML = D.ROLES.map(function (role) {
      var top = Object.keys(byChamp).filter(function (id) { return byChamp[id].role === role; })
        .sort(function (a, b) { return byChamp[b].n - byChamp[a].n; }).slice(0, 3);
      return '<div class="role-block"><h3>' + role + '</h3>' + top.map(function (id) {
        var s = byChamp[id];
        return '<div class="comfort-row"><span>' + esc(D.BY_ID[id].name) + '</span><span class="nums">' +
          L.pct(s.n / ms.length) + ' pick · ' + L.pct(s.wins / s.n) + ' WR · n=' + s.n + '</span></div>';
      }).join('') + '</div>';
    }).join('');

    var locked = L.fearlessLocked(state.series, state.game);
    var used = L.usedInGame(state.series[state.game]);
    var recs = Object.keys(byChamp).map(function (id) {
      var s = byChamp[id];
      var score = (s.n / ms.length) * L.shrink(s.wins, s.n, 0.5, 8); // frequency x shrunk WR
      return { id: id, n: s.n, wins: s.wins, score: score };
    }).filter(function (r) { return !locked[r.id] && !used[r.id] && r.n >= 3; })
      .sort(function (a, b) { return b.score - a.score; }).slice(0, 5);
    $('rec-bans').innerHTML = recs.map(function (r, i) {
      return '<div class="rec-row"><span><b>' + (i + 1) + '. ' + esc(D.BY_ID[r.id].name) + '</b> ' +
        '<span class="muted">' + D.BY_ID[r.id].role + '</span></span>' +
        '<span class="muted">' + L.pct(r.n / ms.length) + ' pick · ' + L.pct(r.wins / r.n) + ' WR · n=' + r.n + '</span>' +
        '<button data-ban="' + r.id + '">Ban</button></div>';
    }).join('') || '<p class="muted small">No strong ban targets in this slice (need n≥3 picks).</p>';
  }

  function renderAll() {
    var ms = teamMatches();
    renderControls(ms); renderBoard(); renderPool(); renderScout(ms);
    $('foot-meta').textContent = MATCHES.length + ' synthetic matches · seed 20270113 · works offline, no tracking.';
    save();
  }

  /* ---------- actions ---------- */
  function place(champId) {
    var v = L.validatePlacement(state.series, state.game, champId);
    if (!v.ok) { toast('⚠ ' + v.reason); return; }
    state.series[state.game].actions.push(champId);
    var c = D.BY_ID[champId];
    toast((v.slot.side === 'blue' ? state.blueName : state.redName) + ' ' +
      (v.slot.type === 'ban' ? 'bans ' : 'picks ') + c.name + ' (Game ' + (state.game + 1) + ')');
    renderAll();
  }
  function autofillGame() {
    var locked = L.fearlessLocked(state.series, state.game);
    var used = L.usedInGame(state.series[state.game]);
    var avail = D.CHAMPIONS.filter(function (c) { return !locked[c.id] && !used[c.id]; })
      .sort(function () { return Math.random() - 0.5; });
    while (state.series[state.game].actions.length < 20 && avail.length) {
      state.series[state.game].actions.push(avail.pop().id);
    }
  }
  function loadDemo() {
    state.series = [L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame()];
    // Deterministic-ish demo: fill G1+G2 fully, leave G3 at the interesting decision point.
    var seed = 7;
    function rnd() { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; }
    [0, 1].forEach(function (g) {
      state.game = g;
      var locked = L.fearlessLocked(state.series, g);
      var pool = D.CHAMPIONS.filter(function (c) { return !locked[c.id]; })
        .sort(function () { return rnd() - 0.5; });
      // Bias red picks toward the scouted team's comfort pool so bans matter.
      var comfort = [];
      D.ROLES.forEach(function (r) { (D.POOLS[state.team][r] || []).forEach(function (n) {
        var c = D.CHAMPIONS.filter(function (x) { return x.name === n; })[0];
        if (c && !locked[c.id]) comfort.push(c.id);
      }); });
      for (var step = 0; step < 20; step++) {
        var slot = L.DRAFT_ORDER[step], id = null;
        if (slot.side === 'red' && slot.type === 'pick') {
          id = comfort.filter(function (x) { return state.series[g].actions.indexOf(x) < 0; })[0];
        }
        if (!id) id = pool.filter(function (c) { return state.series[g].actions.indexOf(c.id) < 0; })[0].id;
        state.series[g].actions.push(id);
      }
    });
    state.game = 2; // Game 3: 20 champions locked, draft about to start
    toast('Demo loaded: Games 1–2 complete, Game 3 ready — 20 champions fearless-locked.');
    renderAll();
  }

  /* ---------- wire up ---------- */
  function init() {
    $('sel-team').innerHTML = D.TEAMS.map(function (t) {
      return '<option value="' + t.id + '">' + esc(t.name) + ' — ' + esc(t.style) + '</option>';
    }).join('');
    $('sel-patch').innerHTML = '<option value="all">All patches</option>' +
      D.PATCHES.map(function (p) { return '<option value="' + p + '">Patch ' + p + '</option>'; }).join('');
    $('sel-team').value = state.team; $('sel-patch').value = state.patch;
    $('sel-side').value = state.side; $('sel-window').value = state.window;
    $('name-blue').value = state.blueName; $('name-red').value = state.redName;

    $('role-filters').innerHTML = ['ALL'].concat(D.ROLES).map(function (r) {
      return '<button data-role="' + r + '" class="' + (state.roleFilter === r ? 'active' : '') + '">' + r + '</button>';
    }).join('');

    $('sel-team').addEventListener('change', function (e) { state.team = e.target.value; renderAll(); });
    $('sel-patch').addEventListener('change', function (e) { state.patch = e.target.value; renderAll(); });
    $('sel-side').addEventListener('change', function (e) { state.side = e.target.value; renderAll(); });
    $('sel-window').addEventListener('change', function (e) { state.window = e.target.value; renderAll(); });
    $('name-blue').addEventListener('input', function (e) { state.blueName = e.target.value || 'Blue'; renderBoard(); save(); });
    $('name-red').addEventListener('input', function (e) { state.redName = e.target.value || 'Red'; renderBoard(); save(); });
    $('pool-search').addEventListener('input', function (e) { state.query = e.target.value; renderPool(); });

    document.addEventListener('click', function (e) {
      var g = e.target.closest('[data-game]');
      if (g) { state.game = Number(g.dataset.game); renderAll(); return; }
      var r = e.target.closest('[data-role]');
      if (r) { state.roleFilter = r.dataset.role;
        document.querySelectorAll('#role-filters button').forEach(function (b) {
          b.classList.toggle('active', b.dataset.role === state.roleFilter); });
        renderPool(); return; }
      var ban = e.target.closest('[data-ban]');
      if (ban) {
        var step = state.series[state.game].actions.length;
        if (step < 20 && L.DRAFT_ORDER[step].type !== 'ban') {
          toast('⚠ Next slot is a PICK — ban suggestions apply on ban steps.'); return;
        }
        place(ban.dataset.ban); return;
      }
      var champ = e.target.closest('[data-champ]');
      if (champ && !champ.disabled) place(champ.dataset.champ);
    });

    $('btn-undo').addEventListener('click', function () {
      state.series[state.game].actions.pop(); renderAll();
    });
    $('btn-clear-game').addEventListener('click', function () {
      state.series[state.game] = L.emptyGame(); renderAll(); toast('Game ' + (state.game + 1) + ' cleared.');
    });
    $('btn-autofill').addEventListener('click', function () { autofillGame(); renderAll(); });
    $('btn-demo').addEventListener('click', loadDemo);
    $('btn-reset').addEventListener('click', function () {
      state.series = [L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame(), L.emptyGame()];
      state.game = 0; renderAll(); toast('Series reset.');
    });
    $('btn-copy').addEventListener('click', function () {
      var lines = state.series.map(function (g, i) {
        var s = L.draftSummary(state.series, i, function (id) { return D.BY_ID[id].name; });
        return 'Game ' + (i + 1) + ' — ' + state.blueName + ' picks: ' + (s.bluePicks.join(', ') || '—') +
          ' | bans: ' + (s.blueBans.join(', ') || '—') + '\n' +
          '         ' + state.redName + ' picks: ' + (s.redPicks.join(', ') || '—') +
          ' | bans: ' + (s.redBans.join(', ') || '—');
      });
      var text = 'DraftBoard series plan (fearless)\n' + lines.join('\n');
      if (navigator.clipboard) navigator.clipboard.writeText(text).then(function () { toast('Series summary copied.'); });
      else toast(text);
    });
    $('btn-export').addEventListener('click', function () {
      var blob = new Blob([JSON.stringify({ app: 'draftboard', version: 1, state: state }, null, 2)],
        { type: 'application/json' });
      var a = document.createElement('a');
      a.href = URL.createObjectURL(blob); a.download = 'draftboard-series.json'; a.click();
      URL.revokeObjectURL(a.href); toast('Exported draftboard-series.json');
    });
    $('file-import').addEventListener('change', function (e) {
      var f = e.target.files[0]; if (!f) return;
      f.text().then(function (txt) {
        var data = JSON.parse(txt);
        if (!data.state || !data.state.series || data.state.series.length !== 5) throw new Error('bad file');
        state = Object.assign(state, data.state);
        $('sel-team').value = state.team; $('name-blue').value = state.blueName; $('name-red').value = state.redName;
        renderAll(); toast('Series imported.');
      }).catch(function () { toast('⚠ Could not import that file.'); });
    });

    renderAll();
    if (/[?&]demo=1/.test(location.search)) loadDemo(); // shareable demo deep link
  }
  document.addEventListener('DOMContentLoaded', init);
})();
