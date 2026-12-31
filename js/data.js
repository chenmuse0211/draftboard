/* DraftBoard synthetic dataset.
   ALL teams, players and match records below are FICTIONAL and generated
   deterministically in the browser from a fixed seed. No real match data,
   no Riot API, no scraping. Champion names are used nominatively for draft
   planning; this is an unofficial fan-made tool (see README disclaimer). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.DBData = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* roles: TOP JGL MID ADC SUP ; tags drive comp-style hints */
  var CHAMPIONS = [
    ['Aatrox','TOP',['bruiser','teamfight']],['Renekton','TOP',['lane-bully','early']],['K\'Sante','TOP',['tank','scaling']],
    ['Jax','TOP',['splitpush','scaling']],['Camille','TOP',['splitpush','pick']],['Rumble','TOP',['lane-bully','teamfight']],
    ['Aurora','TOP',['mage','teamfight']],['Gnar','TOP',['tank','teamfight']],['Jayce','TOP',['poke','early']],
    ['Ambessa','TOP',['bruiser','dive']],['Sion','TOP',['tank','scaling']],['Fiora','TOP',['splitpush','scaling']],
    ['Sejuani','JGL',['tank','engage']],['Vi','JGL',['dive','pick']],['Xin Zhao','JGL',['early','dive']],
    ['Lee Sin','JGL',['early','playmaker']],['Nocturne','JGL',['dive','pick']],['Kindred','JGL',['scaling','carry']],
    ['Maokai','JGL',['tank','engage']],['Skarner','JGL',['tank','engage']],['Wukong','JGL',['teamfight','dive']],
    ['Pantheon','JGL',['early','dive']],['Trundle','JGL',['splitpush','early']],['Nidalee','JGL',['poke','early']],
    ['Ahri','MID',['pick','playmaker']],['Azir','MID',['scaling','teamfight']],['Orianna','MID',['teamfight','scaling']],
    ['Sylas','MID',['bruiser','dive']],['Akali','MID',['assassin','dive']],['Taliyah','MID',['roam','pick']],
    ['Corki','MID',['poke','scaling']],['Yone','MID',['dive','scaling']],['Syndra','MID',['burst','lane-bully']],
    ['Hwei','MID',['poke','teamfight']],['Galio','MID',['tank','roam']],['LeBlanc','MID',['assassin','early']],
    ['Kai\'Sa','ADC',['scaling','dive']],['Ezreal','ADC',['poke','safe']],['Ashe','ADC',['utility','pick']],
    ['Varus','ADC',['poke','pick']],['Caitlyn','ADC',['lane-bully','siege']],['Jinx','ADC',['scaling','teamfight']],
    ['Lucian','ADC',['early','lane-bully']],['Miss Fortune','ADC',['teamfight','early']],['Xayah','ADC',['scaling','safe']],
    ['Kalista','ADC',['early','lane-bully']],['Zeri','ADC',['scaling','teamfight']],['Smolder','ADC',['scaling']],
    ['Nautilus','SUP',['engage','tank']],['Rakan','SUP',['engage','teamfight']],['Lulu','SUP',['enchanter','peel']],
    ['Renata Glasc','SUP',['disengage','teamfight']],['Leona','SUP',['engage','tank']],['Karma','SUP',['poke','lane-bully']],
    ['Rell','SUP',['engage','tank']],['Milio','SUP',['enchanter','peel']],['Neeko','SUP',['pick','teamfight']],
    ['Braum','SUP',['peel','disengage']],['Poppy','SUP',['disengage','tank']],['Bard','SUP',['roam','pick']]
  ].map(function (c, i) {
    return { id: 'c' + i, name: c[0], role: c[1], tags: c[2],
             hue: (i * 47) % 360 }; // deterministic tile colour, no external art
  });
  var BY_ID = {}; CHAMPIONS.forEach(function (c) { BY_ID[c.id] = c; });
  var BY_ROLE = {};
  CHAMPIONS.forEach(function (c) { (BY_ROLE[c.role] = BY_ROLE[c.role] || []).push(c); });

  /* Fictional teams with hidden "true" tendencies the generator samples from.
     The UI never shows these parameters — it estimates them from matches,
     which is exactly why sample size (n) is printed next to every number. */
  var TEAMS = [
    { id:'nova',  name:'Nova Prime',    region:'Fictional League A', style:'Early skirmish / snowball',
      p:{ win:.58, firstBlood:.63, firstDrake:.44, firstHerald:.68, firstTower:.61, invade:.57, laneSwap:.12,
          gold15:640, duration:30.4, drakes:2.6, barons:0.9, blueWin:.62, blindPick:.38 } },
    { id:'harbor',name:'Harbor Kings',  region:'Fictional League A', style:'Scaling / soul stacking',
      p:{ win:.55, firstBlood:.44, firstDrake:.71, firstHerald:.38, firstTower:.46, invade:.22, laneSwap:.31,
          gold15:-210, duration:34.8, drakes:3.4, barons:1.2, blueWin:.54, blindPick:.66 } },
    { id:'iron',  name:'Iron Wolves',   region:'Fictional League B', style:'Pick comp / river control',
      p:{ win:.52, firstBlood:.55, firstDrake:.58, firstHerald:.52, firstTower:.50, invade:.41, laneSwap:.18,
          gold15:120, duration:32.1, drakes:2.9, barons:1.0, blueWin:.57, blindPick:.49 } },
    { id:'velvet',name:'Velvet Storm',  region:'Fictional League B', style:'Lane-dominant / dive',
      p:{ win:.49, firstBlood:.59, firstDrake:.47, firstHerald:.55, firstTower:.66, invade:.48, laneSwap:.08,
          gold15:480, duration:31.2, drakes:2.4, barons:0.8, blueWin:.46, blindPick:.34 } },
    { id:'atlas', name:'Atlas Five',    region:'Fictional League C', style:'Methodical / Baron setup',
      p:{ win:.51, firstBlood:.41, firstDrake:.52, firstHerald:.47, firstTower:.44, invade:.18, laneSwap:.42,
          gold15:-60, duration:35.6, drakes:2.8, barons:1.5, blueWin:.59, blindPick:.71 } },
    { id:'comet', name:'Comet Relay',   region:'Fictional League C', style:'Chaotic / high variance',
      p:{ win:.47, firstBlood:.52, firstDrake:.50, firstHerald:.50, firstTower:.52, invade:.52, laneSwap:.24,
          gold15:40, duration:29.7, drakes:2.5, barons:0.7, blueWin:.44, blindPick:.44 } }
  ];

  /* Comfort pools: weighted champion preferences per team+role (synthetic). */
  var POOLS = {
    nova:  { TOP:['Renekton','Aatrox','Ambessa'], JGL:['Xin Zhao','Lee Sin','Pantheon'], MID:['Ahri','Sylas','LeBlanc'], ADC:['Lucian','Kalista','Kai\'Sa'], SUP:['Nautilus','Leona','Rell'] },
    harbor:{ TOP:['K\'Sante','Sion','Gnar'], JGL:['Sejuani','Maokai','Skarner'], MID:['Azir','Orianna','Hwei'], ADC:['Jinx','Xayah','Smolder'], SUP:['Lulu','Milio','Renata Glasc'] },
    iron:  { TOP:['Jax','Camille','Gnar'], JGL:['Vi','Nocturne','Wukong'], MID:['Taliyah','Ahri','Galio'], ADC:['Ashe','Varus','Ezreal'], SUP:['Rakan','Neeko','Bard'] },
    velvet:{ TOP:['Rumble','Jayce','Aurora'], JGL:['Nidalee','Lee Sin','Xin Zhao'], MID:['Syndra','Akali','Yone'], ADC:['Caitlyn','Miss Fortune','Lucian'], SUP:['Karma','Nautilus','Leona'] },
    atlas: { TOP:['K\'Sante','Sion','Jax'], JGL:['Maokai','Sejuani','Trundle'], MID:['Corki','Azir','Orianna'], ADC:['Ezreal','Zeri','Ashe'], SUP:['Braum','Poppy','Renata Glasc'] },
    comet: { TOP:['Fiora','Camille','Ambessa'], JGL:['Kindred','Lee Sin','Nocturne'], MID:['Yone','Akali','Sylas'], ADC:['Kai\'Sa','Zeri','Kalista'], SUP:['Bard','Neeko','Rakan'] }
  };
  var ROLES = ['TOP','JGL','MID','ADC','SUP'];
  var PATCHES = ['15.1','15.2','15.3'];

  /* Seeded RNG (mulberry32) — same dataset on every load, shareable screenshots. */
  function rng(seed) {
    return function () {
      seed |= 0; seed = seed + 0x6D2B79F5 | 0;
      var t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  function pickWeighted(rand, poolNames, role) {
    var pool = BY_ROLE[role];
    if (rand() < 0.72 && poolNames && poolNames.length) { // comfort pick
      var name = poolNames[Math.floor(rand() * poolNames.length)];
      for (var i = 0; i < pool.length; i++) if (pool[i].name === name) return pool[i].id;
    }
    return pool[Math.floor(rand() * pool.length)].id;
  }

  /* Generate `perTeam` synthetic matches for every team. */
  function generateMatches(perTeam) {
    perTeam = perTeam || 96;
    var rand = rng(20270113), matches = [];
    TEAMS.forEach(function (team) {
      for (var i = 0; i < perTeam; i++) {
        var p = team.p, side = rand() < 0.5 ? 'blue' : 'red';
        var winP = side === 'blue' ? p.blueWin : (2 * p.win - p.blueWin);
        var win = rand() < winP;
        var picks = {}, bans = [];
        ROLES.forEach(function (r) { picks[r] = pickWeighted(rand, POOLS[team.id][r], r); });
        for (var b = 0; b < 5; b++) bans.push(CHAMPIONS[Math.floor(rand() * CHAMPIONS.length)].id);
        matches.push({
          team: team.id, patch: PATCHES[Math.floor(rand() * PATCHES.length)], side: side, win: win,
          firstBlood: rand() < p.firstBlood, firstDrake: rand() < p.firstDrake,
          firstHerald: rand() < p.firstHerald, firstTower: rand() < p.firstTower,
          invade: rand() < p.invade, laneSwap: rand() < p.laneSwap,
          blindPick: rand() < p.blindPick,
          gold15: Math.round(p.gold15 + (win ? 520 : -520) + (rand() - 0.5) * 1800),
          duration: Math.round((p.duration + (rand() - 0.5) * 7) * 10) / 10,
          drakes: Math.max(0, Math.min(5, Math.round(p.drakes + (rand() - 0.5) * 2.4))),
          barons: Math.max(0, Math.min(3, Math.round(p.barons + (rand() - 0.5) * 1.6))),
          picks: picks, bans: bans
        });
      }
    });
    return matches;
  }

  return { CHAMPIONS: CHAMPIONS, BY_ID: BY_ID, BY_ROLE: BY_ROLE, TEAMS: TEAMS,
           POOLS: POOLS, ROLES: ROLES, PATCHES: PATCHES, generateMatches: generateMatches };
});
