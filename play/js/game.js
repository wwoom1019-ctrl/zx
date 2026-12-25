/* SECTOR ZERO — game state, modes, maps, destructibles, commander abilities, upgrades, weather/day-night, AI, save/records */
window.FL = window.FL || {};
(function () {
  const U = FL.U, W = FL.World, Units = FL.Units, FX = FL.FX;

  const G = FL.Game = {
    state: null, mode: 'menu', paused: false, time: 0,
    cam: { x: 1235, y: 1040, zoom: 0.9, tx: 1235, ty: 1040, tzoom: 0.9, shake: 0 },
    view: { w: 360, h: 640, dpr: 1 },
    settings: {
      lang: 'ar', sound: true, difficulty: 'normal', map: 'crossroads', mode: 'conquest',
      seenTutorial: false, quality: 'veryhigh', shake: true, badges: true, haptics: true, weatherCycle: true,
    },
    QUALITY: {
      veryhigh: { dpr: 2.25, snow: 1, fx: 1, glow: 1, smooth: 'high', chunks: 24 },
      medium: { dpr: 1.4, snow: 0.62, fx: 0.65, glow: 0.72, smooth: 'medium', chunks: 18 },
      low: { dpr: 1, snow: 0.34, fx: 0.4, glow: 0.42, smooth: 'low', chunks: 12 },
    },
    saveTimer: 0, onVictory: null,
    DIFF: {
      easy: { rate: 2.15, max: 7, firstDelay: 9, startCP: 26 },
      normal: { rate: 2.95, max: 11, firstDelay: 6, startCP: 34 },
      hard: { rate: 3.85, max: 14, firstDelay: 3, startCP: 46 },
    },
    MODES: {
      conquest: { dur: 1200, tickets: 120, startCP: 45, cpMult: 1.0, capMult: 1.0 },
      blitz: { dur: 480, tickets: 75, startCP: 62, cpMult: 1.45, capMult: 1.55 },
      defense: { dur: 560, tickets: 110, startCP: 75, cpMult: 1.25, capMult: 1.0, totalWaves: 6 },
    },
    ABILITIES: {
      arty: { cost: 35, cd: 38, r: 95 },
      smoke: { cost: 15, cd: 22, r: 95 },
      repair: { cost: 20, cd: 26, r: 95 },
      drone: { cost: 18, cd: 30, r: 260 },
    },
    UPGRADES: {
      armor: { cost: 35 },
      ammo: { cost: 35 },
      logistics: { cost: 30 },
      engines: { cost: 25 },
    },
    ACHIEVEMENTS: ['win1', 'stars3', 'demo', 'ace', 'storm', 'blitz', 'defense', 'allmaps'],
    MAX_PLAYER_UNITS: 15, MAX_CP: 160, MAX_TICKETS: 150, BASE_CP: 3.25,
  };

  /* ---------------- settings, records & save ---------------- */
  G.q = function () { return this.QUALITY[this.settings.quality] || this.QUALITY.veryhigh; };

  G.loadSettings = function () {
    try {
      const s = JSON.parse(localStorage.getItem('fl_settings') || 'null');
      if (s) Object.assign(this.settings, s);
    } catch (e) {}
    const st = this.settings;
    if (st.lang !== 'en' && st.lang !== 'ar') st.lang = 'ar';
    if (!this.DIFF[st.difficulty]) st.difficulty = 'normal';
    if (!W.MAPS[st.map]) st.map = 'crossroads';
    if (!this.MODES[st.mode]) st.mode = 'conquest';
    if (!this.QUALITY[st.quality]) st.quality = 'veryhigh';
    st.sound = st.sound !== false;
    st.shake = st.shake !== false;
    st.badges = st.badges !== false;
    st.haptics = st.haptics !== false;
    st.weatherCycle = st.weatherCycle !== false;
    st.seenTutorial = !!st.seenTutorial;
  };
  G.saveSettings = function () {
    try { localStorage.setItem('fl_settings', JSON.stringify(this.settings)); } catch (e) {}
  };

  G.loadRecords = function () {
    const def = { wins: 0, kills: 0, buildings: 0, maxStars: 0, starsByKey: {}, mapWins: {}, unlocked: {} };
    try {
      const r = JSON.parse(localStorage.getItem('fl_records_v1') || 'null');
      if (r && typeof r === 'object') return Object.assign(def, r);
    } catch (e) {}
    return def;
  };
  G.saveRecords = function (rec) {
    try { localStorage.setItem('fl_records_v1', JSON.stringify(rec)); } catch (e) {}
  };

  G.hasSave = function () { try { return !!localStorage.getItem('fl_save_v1'); } catch (e) { return false; } };
  G.saveInfo = function () {
    try {
      const s = JSON.parse(localStorage.getItem('fl_save_v1') || 'null');
      if (!s) return null;
      return { left: Math.max(0, s.dur - s.time) };
    } catch (e) { return null; }
  };

  G.save = function () {
    const st = this.state;
    if (!st || !st.playing || st.victory || !st.active) return;
    try {
      const data = {
        v: 2, map: st.map, gmode: st.gmode, time: st.time, dur: st.dur, tickets: st.tickets, cp: st.cp, nextId: st.nextId,
        towns: st.towns.map(t => ({ id: t.id, owner: t.owner, prog: t.prog, progSide: t.progSide })),
        buildings: W.BUILDINGS.map(b => ({ id: b.id, hp: Math.round(b.hp), destroyed: !!b.destroyed })),
        bridges: W.BRIDGES.map(br => ({ id: br.id, hp: Math.round(br.hp), destroyed: !!br.destroyed })),
        upgrades: st.upgrades,
        abCd: st.abCd,
        tod: st.tod, blizzard: st.blizzard,
        defense: st.defense,
        units: st.units.filter(u => !u.dead).map(u => ({
          id: u.id, type: u.type, team: u.team, x: +u.x.toFixed(1), y: +u.y.toFixed(1), ang: +u.ang.toFixed(3),
          turretAng: +u.turretAng.toFixed(3), hp: Math.round(u.hp), maxHp: u.maxHp,
          order: u.order ? (u.order.type === 'attack' ? { type: 'attack', targetId: u.order.targetId } : u.order) : null,
          barrageCd: u.barrageCd, seed: u.seed, ai: u.ai, xp: u.xp || 0, vet: u.vet || 0, kills: u.kills || 0, snowCoat: +(u.snowCoat || 0).toFixed(2),
        })),
        ai: st.ai, stats: st.stats, supply: st.supply, nextSupply: st.nextSupply, diff: st.diff,
      };
      localStorage.setItem('fl_save_v1', JSON.stringify(data));
    } catch (e) {}
  };
  G.clearSave = function () { try { localStorage.removeItem('fl_save_v1'); } catch (e) {} };

  /* ---------------- state factory ---------------- */
  function baseState(diff, mapId, gmode) {
    const D = G.DIFF[diff] || G.DIFF.normal;
    const MD = G.MODES[gmode] || G.MODES.conquest;
    return {
      active: false, playing: false, diff,
      map: mapId || 'crossroads',
      gmode: gmode || 'conquest',
      time: 0, dur: MD.dur,
      tickets: { p: MD.tickets, e: MD.tickets }, maxTickets: Math.max(G.MAX_TICKETS, MD.tickets),
      cp: MD.startCP, cpRate: 0,
      towns: W.TOWNS.map(t => ({ id: t.id, x: t.x, y: t.y, r: t.r, nameKey: t.nameKey, owner: null, prog: 0, progSide: null, contested: false, w: { p: 0, e: 0 } })),
      units: [], projs: [], parts: [], decals: [], wrecks: [], smokes: [], drones: [], flares: [],
      supply: null, nextSupply: 24, supplyCount: 0,
      selected: [], armedUnitId: null, armedAbility: null,
      upgrades: { p: {}, e: {} },
      abCd: { arty: 0, smoke: 0, repair: 0, drone: 0 },
      tod: 0.12, nightAmt: 0, duskAmt: 0,
      blizzard: { active: false, timer: 52, intensity: 0 },
      defense: gmode === 'defense' ? { wave: 0, total: MD.totalWaves, nextWave: 8 } : null,
      nextId: 1, tick: 0,
      ai: { cp: D.startCP, rate: D.rate * (MD.cpMult || 1), maxUnits: D.max, delay: D.firstDelay, spawnT: 2, thinkT: 1, waveT: D.firstDelay, holdT: 0, abCd: 26 },
      stats: { kills: 0, losses: 0, caps: 0, buildings: 0, maxVet: 0, ticketsLost: 0, ticketsDealt: 0 },
      victory: null, newAchievements: [],
      _cd: {},
    };
  }

  /* ---------------- spawning helpers ---------------- */
  G.freeSpot = function (state, type, team, x, y) {
    const def = FL.DEFS[type];
    const r = def.radius;
    for (let k = 0; k < 48; k++) {
      const a = k * 2.39996 + state.nextId * 0.7;
      const rad = k === 0 ? 0 : 14 + (k % 7) * 11;
      const px = x + Math.cos(a) * rad * 1.2, py = y + Math.sin(a) * rad * 0.85;
      if (W.isBlocked(px, py, r + 2)) continue;
      let ok = true;
      for (const o of state.units) {
        if (o.dead) continue;
        if (U.dist2(px, py, o.x, o.y) < Math.pow((r + o.def.radius) * 0.95, 2)) { ok = false; break; }
      }
      if (ok) return { x: px, y: py };
    }
    return { x, y };
  };

  G.rallyFor = function (state) {
    let best = null, bd = 1e9;
    const hq = W.HQ.p;
    for (const t of state.towns) {
      if (t.owner !== 'p') continue;
      const d = Math.hypot(t.x - hq.x, t.y - hq.y);
      if (d < bd) { bd = d; best = t; }
    }
    if (best) {
      const a = (state.nextId * 1.7) % 6.28, off = 34 + (state.nextId % 4) * 16;
      return { x: best.x + Math.cos(a) * off, y: best.y + Math.sin(a) * off };
    }
    const a = (state.nextId * 1.7) % 6.28;
    return { x: hq.spawn.x + 60 + Math.cos(a) * 34, y: hq.spawn.y - 160 + Math.sin(a) * 26 };
  };

  G.spawnAtHQ = function (state, type, team, opts) {
    opts = opts || {};
    const hq = W.HQ[team];
    const sp = G.freeSpot(state, type, team, hq.spawn.x, hq.spawn.y);
    const u = Units.spawn(state, type, team, sp.x, sp.y, { ang: hq.spawn.ang });
    if (team === 'p') {
      if (!opts.noOrder) {
        const r = G.rallyFor(state);
        const br = W.pathBridge(u.x, u.y, r.x, r.y);
        if (br && Math.hypot(u.x - br.x, u.y - br.y) > 30) u.order = { type: 'move', x: br.x, y: br.y, next: { x: r.x, y: r.y } };
        else u.order = { type: 'move', x: r.x, y: r.y };
      }
    } else {
      u.ai = { goalTownId: opts.goal || G.aiPickGoal(state), aiT: 0.15 + Math.random() * 0.3, holdT: 2, seed: Math.floor(Math.random() * 1e6) };
    }
    return u;
  };

  /* ---------------- state lifecycle ---------------- */
  G.newGame = function (diff, mapId, gmode) {
    mapId = mapId || this.settings.map || 'crossroads';
    gmode = gmode || this.settings.mode || 'conquest';
    diff = diff || this.settings.difficulty || 'normal';
    W.loadMap(mapId);
    W.resetDestructibles();
    const st = baseState(diff, mapId, gmode);
    st.active = true; st.playing = true;
    this.state = st;
    this.mode = 'playing'; this.paused = false;

    if (gmode === 'defense') {
      // player begins defending Towns A & B
      for (const tw of st.towns) if (tw.id === 'A' || tw.id === 'B') tw.owner = 'p';
      G.spawnAtHQ(st, 'infantry', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'atgm', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'recon', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'tank', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'infantry', 'e', { goal: 'B' });
      G.spawnAtHQ(st, 'recon', 'e', { goal: 'A' });
    } else {
      G.spawnAtHQ(st, 'infantry', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'infantry', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'recon', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'tank', 'p', { noOrder: true });
      G.spawnAtHQ(st, 'infantry', 'e', { goal: 'A' });
      G.spawnAtHQ(st, 'infantry', 'e', { goal: 'B' });
      G.spawnAtHQ(st, 'tank', 'e', { goal: 'B' });
    }

    const z = this.defaultZoom();
    const hq = W.HQ.p;
    this.cam.x = hq.x + 70; this.cam.y = hq.y - 180; this.cam.zoom = z;
    this.cam.tx = this.cam.x; this.cam.ty = this.cam.y; this.cam.tzoom = z; this.cam.shake = 0;
    this.clampCam();
    return st;
  };

  G.defaultZoom = function () {
    const w = this.view.w || 360;
    return U.clamp(w / 500, 0.72, 1.12);
  };

  G.loadGame = function () {
    let s;
    try { s = JSON.parse(localStorage.getItem('fl_save_v1') || 'null'); } catch (e) { s = null; }
    if (!s) return false;
    const mapId = s.map && W.MAPS[s.map] ? s.map : 'crossroads';
    const gmode = s.gmode && this.MODES[s.gmode] ? s.gmode : 'conquest';
    W.loadMap(mapId);
    W.resetDestructibles();
    const st = baseState(s.diff || 'normal', mapId, gmode);
    st.active = true; st.playing = true;
    st.time = s.time || 0; st.dur = s.dur || st.dur;
    st.tickets = s.tickets || st.tickets; st.cp = s.cp || 0; st.nextId = s.nextId || 100;
    if (s.stats) Object.assign(st.stats, s.stats);
    if (s.ai) Object.assign(st.ai, s.ai);
    if (s.upgrades) st.upgrades = s.upgrades;
    if (s.abCd) Object.assign(st.abCd, s.abCd);
    if (s.tod !== undefined) st.tod = s.tod;
    if (s.blizzard) Object.assign(st.blizzard, s.blizzard);
    if (s.defense) st.defense = s.defense;
    if (s.towns) for (const ts of s.towns) { const t = st.towns.find(x => x.id === ts.id); if (t) { t.owner = ts.owner; t.prog = ts.prog || 0; t.progSide = ts.progSide || null; } }
    if (s.buildings) {
      for (const bs of s.buildings) {
        const b = W.BUILDINGS.find(x => x.id === bs.id);
        if (b) {
          b.hp = bs.hp; b.destroyed = !!bs.destroyed;
          b.solid = !b.destroyed;
          b.dmgState = b.destroyed ? 2 : (b.hp < b.maxHp * 0.65 ? 1 : 0);
        }
      }
    }
    if (s.bridges) {
      for (const brs of s.bridges) {
        const br = W.BRIDGES.find(x => x.id === brs.id);
        if (br) { br.hp = brs.hp; br.destroyed = !!brs.destroyed; }
      }
    }
    st.supply = s.supply || null; st.nextSupply = s.nextSupply || st.time + 20;
    const byId = {};
    for (const us of (s.units || [])) {
      const def = FL.DEFS[us.type]; if (!def) continue;
      const u = Units.spawn(st, us.type, us.team, us.x, us.y, { ang: us.ang });
      u.id = us.id; u.maxHp = us.maxHp || def.hp; u.hp = Math.max(1, Math.min(u.maxHp, us.hp));
      u.turretAng = us.turretAng === undefined ? us.ang : us.turretAng;
      u.barrageCd = us.barrageCd || 0; u.seed = us.seed || u.seed;
      u.ai = us.ai || null; u.order = us.order || null;
      u.xp = us.xp || 0; u.vet = us.vet || 0; u.kills = us.kills || 0; u.snowCoat = us.snowCoat || 0;
      if (st.nextId <= u.id) st.nextId = u.id + 1;
      byId[u.id] = u;
    }
    for (const u of st.units) {
      if (u.order && u.order.type === 'attack') {
        const t = byId[u.order.targetId];
        if (t) u.target = t; else u.order = null;
      }
    }
    this.state = st; this.mode = 'playing'; this.paused = false;
    const z = this.defaultZoom();
    this.cam.zoom = z; this.cam.tzoom = z;
    const f = st.units.find(u => u.team === 'p') || { x: W.HQ.p.x, y: W.HQ.p.y - 120 };
    this.cam.x = f.x; this.cam.y = f.y - 60; this.cam.tx = this.cam.x; this.cam.ty = this.cam.y; this.cam.shake = 0;
    this.clampCam();
    return true;
  };

  G.menuScene = function () {
    const mapId = this.settings.map || 'crossroads';
    if (W.currentMap !== mapId) W.loadMap(mapId);
    W.resetDestructibles();
    const st = baseState('normal', mapId, 'conquest');
    st.active = false; st.playing = false;
    this.state = st;
    this.mode = 'menu'; this.paused = false;
    const cTown = W.TOWNS[1] || { x: 1235, y: 1015 };
    const cx = cTown.x, cy = cTown.y;
    const mk = (type, team, x, y, ang) => Units.spawn(st, type, team, x, y, { ang });
    mk('tank', 'p', cx - 58, cy + 88, -0.35);
    mk('recon', 'p', cx - 86, cy + 52, -0.25);
    mk('infantry', 'p', cx - 50, cy + 135, -0.4);
    mk('atgm', 'p', cx - 82, cy + 145, -0.3);
    mk('mlrs', 'p', cx - 95, cy + 110, -0.3);
    mk('tank', 'e', cx + 68, cy + 78, 2.75);
    mk('tank', 'e', cx + 80, cy + 124, 2.85);
    mk('infantry', 'e', cx + 64, cy + 168, 2.7);
    st.decals.push({ k: 'scorch', x: cx + 20, y: cy + 98, r: 22, a: 0.34 });
    st.wrecks.push({ x: cx + 48, y: cy + 102, ang: 0.8, turretAng: 1.2, type: 'tank', team: 'e', age: 5, smokeT: 0.4 });
    const z = Math.max(0.98, this.defaultZoom() * 1.14);
    this.cam.x = cx + 8; this.cam.y = cy + 96; this.cam.zoom = z;
    this.cam.tx = this.cam.x; this.cam.ty = this.cam.y; this.cam.tzoom = z; this.cam.shake = 0;
    return st;
  };

  /* ---------------- notifications & destructibles ---------------- */
  G.notify = function (key, kind, params, cdKey, cdTime) {
    const st = this.state;
    if (st && cdKey) {
      st._cd = st._cd || {};
      if (st._cd[cdKey] && st.time - st._cd[cdKey] < cdTime) return;
      st._cd[cdKey] = st.time;
    }
    const text = FL.I18N.t(key, params);
    if (FL.UI && FL.UI.note) FL.UI.note(text, kind || 'info');
  };

  G.damageBuilding = function (state, b, dmg, opts) {
    if (!b || b.destroyed) return;
    b.hp -= dmg;
    b.hitT = 0.14;
    if (b.hqSafe) {
      b.hp = Math.max(b.maxHp * 0.35, b.hp);
      b.dmgState = b.hp < b.maxHp * 0.65 ? 1 : 0;
      if (Math.random() < 0.35) FX.buildingHit(state, b, (opts && opts.x) || b.x, (opts && opts.y) || b.y);
      return;
    }
    if (b.hp <= 0) {
      b.hp = 0;
      b.destroyed = true;
      b.solid = false;
      b.dmgState = 2;
      b.burnT = 22;
      state.stats.buildings = (state.stats.buildings || 0) + 1;
      if (opts && opts.from && !opts.from.dead) Units.grantXP(state, opts.from, 1.4);
      FX.buildingCollapse(state, b);
      if (b.explosive) {
        FX.explosion(state, b.x, b.y, 2.3);
        G.notify('noteFuelBlast', 'warn', null, 'fuelBlast', 4);
        // secondary chain damage to nearby units & structures
        for (const o of state.units) {
          if (o.dead) continue;
          const dd = Math.hypot(o.x - b.x, o.y - b.y);
          if (dd < 115) Units.damage(state, o, 92 * U.clamp(1 - dd / 115, 0.25, 1), { kind: 'ron', from: opts && opts.from });
        }
        for (const ob of W.BUILDINGS) {
          if (ob === b || ob.destroyed) continue;
          const dd = Math.hypot(ob.x - b.x, ob.y - b.y);
          if (dd < 98) G.damageBuilding(state, ob, 115 * U.clamp(1 - dd / 98, 0.3, 1), { x: ob.x, y: ob.y });
        }
      } else {
        G.notify('noteBldgDestroyed', 'info', null, 'bldDes', 5);
      }
    } else {
      b.dmgState = b.hp < b.maxHp * 0.65 ? 1 : 0;
      if (Math.random() < 0.45) FX.buildingHit(state, b, (opts && opts.x) || b.x, (opts && opts.y) || b.y);
    }
  };

  G.damageBridge = function (state, br, dmg) {
    if (!br || br.destroyed) return;
    br.hp -= dmg;
    if (br.hp <= 0) {
      br.hp = 0;
      br.destroyed = true;
      br.repairProg = 0;
      FX.explosion(state, br.x, br.y, 1.65);
      G.notify('noteBridgeDown', 'bad', null, 'brDown', 5);
      // re-route units that were targeting this broken bridge
      for (const u of state.units) {
        if (u.dead || !u.order) continue;
        if (u.order.type === 'move' && Math.hypot(u.order.x - br.x, u.order.y - br.y) < 35 && u.order.next) {
          u.order = Units.routeMove(u, u.order.next.x, u.order.next.y);
        }
      }
    }
  };

  /* ---------------- camera helpers ---------------- */
  G.clampCam = function () {
    const Wd = W.MW, Hd = W.MH, TILT = FL.TILT;
    const c = this.cam, vw = this.view.w || 360, vh = this.view.h || 640;
    c.zoom = U.clamp(c.zoom, 0.6, 1.95);
    c.tzoom = U.clamp(c.tzoom, 0.6, 1.95);
    const hw = vw / 2 / c.zoom, hh = vh / 2 / (c.zoom * TILT);
    const cx = x => hw * 2 >= Wd ? Wd / 2 : U.clamp(x, hw, Wd - hw);
    const cy = y => hh * 2 >= Hd ? Hd / 2 : U.clamp(y, hh, Hd - hh);
    c.x = cx(c.x); c.y = cy(c.y);
    c.tx = cx(c.tx); c.ty = cy(c.ty);
  };
  G.focusOn = function (x, y, zoom, instant) {
    const c = this.cam;
    c.tx = x; c.ty = y;
    if (zoom) c.tzoom = zoom;
    if (instant) { c.x = x; c.y = y; c.zoom = c.tzoom; }
    this.clampCam();
  };
  G.panBy = function (dx, dy) {
    const c = this.cam, TILT = FL.TILT;
    c.tx -= dx / c.zoom; c.ty -= dy / (c.zoom * TILT);
    c.x = c.tx; c.y = c.ty;
    this.clampCam();
  };
  G.zoomAt = function (sx, sy, newZoom) {
    const c = this.cam, vw = this.view.w, vh = this.view.h, TILT = FL.TILT;
    newZoom = U.clamp(newZoom, 0.6, 1.95);
    const wx = c.x + (sx - vw / 2) / c.zoom;
    const wy = c.y + (sy - vh / 2) / (c.zoom * TILT);
    c.zoom = c.tzoom = newZoom;
    c.x = c.tx = wx - (sx - vw / 2) / newZoom;
    c.y = c.ty = wy - (sy - vh / 2) / (newZoom * TILT);
    this.clampCam();
  };
  G.screenToWorld = function (sx, sy) {
    const c = this.cam, vw = this.view.w, vh = this.view.h, TILT = FL.TILT;
    return { x: c.x + (sx - vw / 2) / c.zoom, y: c.y + (sy - vh / 2) / (c.zoom * TILT) };
  };
  G.worldToScreen = function (x, y, z) {
    const c = this.cam, vw = this.view.w, vh = this.view.h, TILT = FL.TILT, ZS = FL.ZS;
    return { x: vw / 2 + (x - c.x) * c.zoom, y: vh / 2 + ((y - c.y) * TILT - (z || 0) * ZS) * c.zoom };
  };

  /* ---------------- effects helpers ---------------- */
  G.sfxAt = function (name, x, y, vol) {
    const c = this.cam;
    const d = Math.hypot(x - c.x, y - c.y);
    let f = 1.18 - d / 980;
    if (f <= 0.05) return;
    f = Math.min(1, f);
    const v = (vol === undefined ? 1 : vol) * f;
    if (v > 0.04) FL.Audio.play(name, { vol: v });
  };
  G.shakeAt = function (x, y, amt) {
    if (this.settings.shake === false) return;
    const c = this.cam, d = Math.hypot(x - c.x, y - c.y);
    const f = U.clamp(1 - d / 760, 0, 1);
    if (f > 0) c.shake = Math.min(9, c.shake + amt * f * 3.2);
  };

  /* ---------------- player actions ---------------- */
  G.alivePlayerUnits = function (st) { return st.units.filter(u => !u.dead && u.team === 'p'); };

  G.buyUnit = function (type) {
    const st = this.state;
    if (!st || !st.playing || st.victory) return false;
    const mine = G.alivePlayerUnits(st);
    if (mine.length >= G.MAX_PLAYER_UNITS) { G.notify('noteArmyFull', 'warn'); FL.Audio.play('deny'); return false; }
    const cost = Units.effCost(st, type);
    if (st.cp < cost) { G.notify('noteNoCP', 'warn'); FL.Audio.play('deny'); return false; }
    st.cp -= cost;
    const u = G.spawnAtHQ(st, type, 'p');
    st.stats.spawned = (st.stats.spawned || 0) + 1;
    FL.Audio.play('spawn');
    if (FL.UI && FL.UI.flashRecruit) FL.UI.flashRecruit();
    FX.snowKick(st, u.x, u.y, 0, 0, true);
    return true;
  };

  G.buyUpgrade = function (key) {
    const st = this.state, upg = G.UPGRADES[key];
    if (!st || !st.playing || st.victory || !upg) return false;
    if (st.upgrades.p[key]) { G.notify('noteUpgradeOwned', 'warn'); FL.Audio.play('deny'); return false; }
    if (st.cp < upg.cost) { G.notify('noteNoCP', 'warn'); FL.Audio.play('deny'); return false; }
    st.cp -= upg.cost;
    st.upgrades.p[key] = true;
    if (key === 'armor') {
      for (const u of st.units) if (!u.dead && u.team === 'p') {
        const add = Math.round(u.maxHp * 0.22);
        u.maxHp += add; u.hp += add;
      }
    }
    FL.Audio.play('upgrade');
    G.notify('noteUpgraded', 'good', { name: FL.I18N.t('upg_' + key) });
    return true;
  };

  G.armAbility = function (key) {
    const st = this.state, ab = G.ABILITIES[key];
    if (!st || !st.playing || st.victory || !ab) return false;
    if (st.armedAbility === key) { st.armedAbility = null; FL.Audio.play('ui'); return true; }
    if ((st.abCd[key] || 0) > 0.05) { G.notify('noteAbilityCd', 'warn'); FL.Audio.play('deny'); return false; }
    if (st.cp < ab.cost) { G.notify('noteNoCP', 'warn'); FL.Audio.play('deny'); return false; }
    st.armedUnitId = null;
    st.armedAbility = key;
    FL.Audio.play('ui');
    return true;
  };

  G.useAbility = function (key, wx, wy) {
    const st = this.state, ab = G.ABILITIES[key];
    if (!st || !ab) return false;
    if ((st.abCd[key] || 0) > 0.05 || st.cp < ab.cost) return false;
    st.cp -= ab.cost;
    st.abCd[key] = ab.cd;
    if (key === 'arty') {
      FX.fireOffmapArty(st, 'p', wx, wy, 6);
      G.notify('noteArtyOut', 'info');
      FL.Audio.play('rocket');
    } else if (key === 'smoke') {
      FX.spawnSmoke(st, wx, wy, ab.r, 14);
      G.notify('noteSmokeOut', 'info');
    } else if (key === 'repair') {
      let didBridge = false;
      for (const u of st.units) {
        if (!u.dead && u.team === 'p' && Math.hypot(u.x - wx, u.y - wy) < ab.r) {
          u.hp = Math.min(u.maxHp, u.hp + 95);
        }
      }
      for (const br of W.BRIDGES) {
        if (Math.hypot(br.x - wx, br.y - wy) < ab.r + 30 && (br.destroyed || br.hp < br.maxHp)) {
          br.destroyed = false; br.hp = br.maxHp; br.repairProg = 0; didBridge = true;
        }
      }
      FX.repairBurst(st, wx, wy);
      G.notify(didBridge ? 'noteBridgeFixed' : 'noteRepairOut', 'good');
    } else if (key === 'drone') {
      FX.spawnDrone(st, 'p', wx, wy, 17);
      G.notify('noteDroneOut', 'info');
    }
    return true;
  };

  G.selectOnly = function (units) {
    const st = this.state; if (!st) return;
    for (const u of st.units) u.selected = false;
    st.selected = [];
    for (const u of units) if (!u.dead && u.team === 'p') { u.selected = true; st.selected.push(u); }
    st.armedUnitId = null; st.armedAbility = null;
    if (st.selected.length) FL.Audio.play('ui');
  };
  G.toggleSelect = function (u) {
    const st = this.state; if (!u || u.dead || u.team !== 'p') return;
    if (u.selected) { u.selected = false; st.selected = st.selected.filter(x => x !== u); }
    else { u.selected = true; st.selected.push(u); }
    st.armedUnitId = null; st.armedAbility = null;
    FL.Audio.play('ui');
  };
  G.selectAll = function () {
    const st = this.state; if (!st) return;
    G.selectOnly(st.units.filter(u => u.team === 'p' && !u.dead));
  };
  G.selectType = function (u) {
    const st = this.state; if (!st) return;
    G.selectOnly(st.units.filter(o => o.team === 'p' && !o.dead && o.type === u.type));
  };
  G.deselect = function () {
    const st = this.state; if (!st) return;
    for (const u of st.units) u.selected = false;
    st.selected = []; st.armedUnitId = null; st.armedAbility = null;
  };
  G.armBarrage = function () {
    const st = this.state; if (!st) return false;
    const mlrs = st.selected.filter(u => !u.dead && u.type === 'mlrs');
    if (!mlrs.length) return false;
    const ready = mlrs.find(u => u.barrageCd <= 0.05);
    if (!ready) { G.notify('noteCooldown', 'warn'); FL.Audio.play('deny'); return false; }
    st.armedAbility = null;
    st.armedUnitId = ready.id;
    FL.Audio.play('ui');
    return true;
  };

  G.handleGroundTap = function (wx, wy) {
    const st = this.state; if (!st || !st.playing || st.victory) return;
    if (st.armedAbility) {
      const k = st.armedAbility; st.armedAbility = null;
      G.useAbility(k, wx, wy);
      return;
    }
    if (st.armedUnitId) {
      const u = st.units.find(o => o.id === st.armedUnitId && !o.dead);
      st.armedUnitId = null;
      if (u) {
        const res = Units.fireBarrage(st, u, wx, wy);
        if (res.ok) G.notify('noteBarrageOut', 'info');
        else if (res.reason === 'range') { G.notify('noteOutRange', 'warn'); FL.Audio.play('deny'); }
        else if (res.reason === 'cooldown') { G.notify('noteCooldown', 'warn'); FL.Audio.play('deny'); }
      }
      return;
    }
    const sel = st.selected.filter(u => !u.dead);
    if (!sel.length) return;
    Units.issueMove(st, sel, wx, wy);
    st.moveMark = { x: wx, y: wy, t: 0.6 };
    FL.Audio.play('ui', { vol: 0.6 });
  };

  G.handleEnemyTap = function (enemy) {
    const st = this.state; if (!st || !enemy || enemy.dead) return;
    const sel = st.selected.filter(u => !u.dead);
    if (!sel.length) return;
    Units.issueAttack(st, sel, enemy);
    st.moveMark = { x: enemy.x, y: enemy.y, t: 0.6, attack: true };
    FL.Audio.play('ui', { vol: 0.8 });
  };

  G.handleBuildingTap = function (b) {
    const st = this.state; if (!st || !b || b.destroyed || b.hqSafe) return false;
    const sel = st.selected.filter(u => !u.dead);
    if (!sel.length) return false;
    Units.issueAttackBuilding(st, sel, b);
    st.moveMark = { x: b.x, y: b.y, t: 0.6, attack: true };
    FL.Audio.play('ui', { vol: 0.8 });
    return true;
  };

  G.handleBridgeTap = function (br) {
    const st = this.state; if (!st || !br || br.destroyed) return false;
    const sel = st.selected.filter(u => !u.dead);
    if (!sel.length) return false;
    Units.issueAttackBridge(st, sel, br);
    st.moveMark = { x: br.x, y: br.y, t: 0.6, attack: true };
    FL.Audio.play('ui', { vol: 0.8 });
    return true;
  };

  /* ---------------- smarter enemy AI ---------------- */
  G.aiPickGoal = function (state, fromUnit) {
    let best = null, bestScore = -1e9;
    const hqE = W.HQ.e;
    for (const t of state.towns) {
      let c = 0;
      for (const u of state.units) if (!u.dead && u.team === 'e' && u.ai && u.ai.goalTownId === t.id) c++;
      let score = Math.random() * 1.3 - c * 1.75;
      if (t.owner !== 'e') score += 2.3;
      if (t.owner === 'p') score += 1.25;
      if (t.owner !== 'e' && t.progSide === 'p' && t.prog > 0.12) score += 2.1;
      if (t.owner === 'p' && t.progSide === 'e' && t.prog > 0.25) score -= 1.8;
      if (fromUnit) score -= Math.hypot(t.x - fromUnit.x, t.y - fromUnit.y) / 1200;
      else score -= Math.hypot(t.x - hqE.x, t.y - hqE.y) / 1400;
      if (score > bestScore) { bestScore = score; best = t; }
    }
    return best ? best.id : 'B';
  };

  function aiPickUnitType(st, aliveMap) {
    let pArmor = 0, pFoot = 0;
    for (const u of st.units) {
      if (u.dead || u.team !== 'p') continue;
      if (u.type === 'tank' || u.type === 'recon') pArmor++; else pFoot++;
    }
    const r = Math.random();
    let type;
    if (st.time < 38) type = r < 0.6 ? 'infantry' : r < 0.85 ? 'recon' : 'sniper';
    else if (pArmor >= 3 && (aliveMap.atgm || 0) < 2 && r < 0.42) type = 'atgm';
    else if (pFoot >= 3 && (aliveMap.sniper || 0) < 2 && r < 0.36) type = 'sniper';
    else if (r < 0.34) type = 'infantry';
    else if (r < 0.50) type = 'atgm';
    else if (r < 0.62) type = 'sniper';
    else if (r < 0.74) type = 'recon';
    else if (r < 0.90) type = 'tank';
    else type = 'mlrs';

    if (type === 'mlrs' && (aliveMap.mlrs || 0) >= 2) type = 'tank';
    if (type === 'tank' && (aliveMap.tank || 0) >= 4) type = 'atgm';
    return type;
  }

  G.aiUpdate = function (state, dt) {
    const st = state, ai = st.ai;
    const eTowns = st.towns.filter(t => t.owner === 'e').length;
    let mult = 1 + 0.15 * eTowns; if (eTowns >= 2) mult *= 1.3;
    ai.cp = Math.min(180, ai.cp + ai.rate * mult * dt);

    // Defense mode waves
    if (st.gmode === 'defense' && st.defense) {
      const df = st.defense;
      if (df.wave < df.total) {
        df.nextWave -= dt;
        if (df.nextWave <= 0) {
          df.wave++;
          df.nextWave = 78;
          G.notify('noteWaveIn', 'warn', { w: df.wave, max: df.total });
          FL.Audio.play('notify');
          const nInf = 1 + Math.floor(df.wave / 2);
          for (let i = 0; i < nInf; i++) G.spawnAtHQ(st, i % 2 ? 'atgm' : 'infantry', 'e', { goal: i % 2 ? 'A' : 'B' });
          if (df.wave >= 2) G.spawnAtHQ(st, 'tank', 'e', { goal: 'B' });
          if (df.wave >= 3) G.spawnAtHQ(st, df.wave % 2 ? 'sniper' : 'recon', 'e', { goal: 'A' });
          if (df.wave >= 4) G.spawnAtHQ(st, 'tank', 'e', { goal: 'A' });
          if (df.wave >= 5) G.spawnAtHQ(st, 'mlrs', 'e', { goal: 'B' });
        }
      }
    }

    // Standard spawning
    ai.spawnT -= dt;
    if (ai.spawnT <= 0 && st.time >= ai.delay && st.gmode !== 'defense') {
      ai.spawnT = 1.15;
      let alive = 0;
      const counts = {};
      for (const u of st.units) if (!u.dead && u.team === 'e') { alive++; counts[u.type] = (counts[u.type] || 0) + 1; }
      if (alive < ai.maxUnits) {
        const type = aiPickUnitType(st, counts);
        const cost = FL.DEFS[type].cost;
        if (ai.cp >= cost) {
          ai.cp -= cost;
          G.spawnAtHQ(st, type, 'e', { goal: G.aiPickGoal(st) });
          if (type === 'tank') G.notify('noteArmor', 'warn', null, 'armorNote', 16);
          if (type === 'mlrs') G.notify('noteArty', 'warn', null, 'artyNote', 18);
        }
      }
    }

    // AI upgrades over time on normal/hard
    if (st.diff !== 'easy' && st.time > 130 && !st.upgrades.e.armor && ai.cp > 55) {
      ai.cp -= 35; st.upgrades.e.armor = true;
    }
    if (st.diff === 'hard' && st.time > 220 && !st.upgrades.e.ammo && ai.cp > 55) {
      ai.cp -= 35; st.upgrades.e.ammo = true;
    }

    // AI tactical artillery / smoke on clustered player units (normal & hard)
    if (st.diff !== 'easy') {
      ai.abCd = (ai.abCd === undefined ? 32 : ai.abCd) - dt;
      if (ai.abCd <= 0) {
        ai.abCd = st.diff === 'hard' ? 38 : 52;
        if (st.time > 65 && ai.cp >= 35) {
          // find clustered player group
          for (const pu of st.units) {
            if (pu.dead || pu.team !== 'p') continue;
            let nearN = 0;
            for (const o of st.units) if (!o.dead && o.team === 'p' && Math.hypot(o.x - pu.x, o.y - pu.y) < 88) nearN++;
            if (nearN >= 2) {
              ai.cp -= 35;
              FX.fireOffmapArty(st, 'e', pu.x, pu.y, 4);
              G.notify('noteEnemyArty', 'bad', null, 'eArty', 14);
              break;
            }
          }
        }
      }
    }

    // Raid parties
    if (ai.raidCd === undefined) ai.raidCd = 50;
    ai.raidCd -= dt;
    if (ai.raidCd <= 0) {
      ai.raidCd = 24 + Math.random() * 8;
      if (st.time > 75 && eTowns >= 2) {
        let raiders = 0;
        for (const u of st.units) if (!u.dead && u.team === 'e' && u.ai && u.ai.raidT > 0) raiders++;
        if (raiders < 2) {
          let tx = W.HQ.p.x, ty = W.HQ.p.y, nd = 1e9;
          for (const o of st.units) if (!o.dead && o.team === 'p') {
            const d = Math.hypot(o.x - W.HQ.p.x, o.y - W.HQ.p.y);
            if (d < nd) { nd = d; tx = o.x; ty = o.y; }
          }
          const cands = [];
          for (const u of st.units) if (!u.dead && u.team === 'e' && u.ai && u.type !== 'mlrs' && u.type !== 'sniper' && !(u.ai.raidT > 0)) cands.push(u);
          cands.sort((a, b) => Math.hypot(a.x - tx, a.y - ty) - Math.hypot(b.x - tx, b.y - ty));
          for (const u of cands) {
            if (raiders >= 2) break;
            if (Math.hypot(u.x - tx, u.y - ty) < 140) continue;
            u.ai.raidT = 26 + Math.random() * 8; u.ai.goalTownId = null; u.ai.holdT = 2;
            raiders++;
          }
        }
      }
    }

    // Unit brains
    for (const u of st.units) {
      if (u.dead || u.team !== 'e') continue;
      if (u.ai) {
        if (u.ai.aiT === undefined) u.ai.aiT = 0.2 + Math.random() * 0.3;
        u.ai.aiT -= dt;
        if (u.ai.aiT > 0) continue;
        u.ai.aiT = 0.42 + Math.random() * 0.14;
      } else {
        u.ai = { goalTownId: G.aiPickGoal(st), aiT: 0.4, holdT: 1, seed: Math.floor(Math.random() * 1e6) };
        continue;
      }
      aiUnit(st, u);
    }

    for (const t of st.towns) {
      if (t.owner === 'p' && t.progSide === 'e' && t.prog > 0.1) {
        G.notify('noteTownAttack', 'warn', { id: t.id }, 'townAtk' + t.id, 22);
      }
    }
  };

  function aiUnit(st, u) {
    const def = u.def, ai = u.ai;
    const goalTown = st.towns.find(t => t.id === ai.goalTownId) || st.towns[1];

    // Tactical retreat for severely damaged armor/support
    if ((u.type === 'tank' || u.type === 'recon' || u.type === 'mlrs') && u.hp < u.maxHp * 0.25 && !ai.retreating) {
      ai.retreating = true;
      aiMoveTo(st, u, W.HQ.e.x, W.HQ.e.y + 80);
      return;
    }
    if (ai.retreating && u.hp > u.maxHp * 0.35) ai.retreating = false;
    if (ai.retreating && Math.hypot(u.x - W.HQ.e.x, u.y - W.HQ.e.y) < 180) return;

    if (u.type === 'mlrs') {
      let near = null, nd = 1e9;
      for (const o of st.units) if (!o.dead && o.team === 'p') { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < nd) { nd = d; near = o; } }
      if (near && nd <= def.barrageRange && u.barrageCd <= 0) {
        const tx = near.x + near.vx * 1.25 + (Math.random() - 0.5) * 34;
        const ty = near.y + near.vy * 1.25 + (Math.random() - 0.5) * 34;
        const r = Units.fireBarrage(st, u, tx, ty);
        if (r.ok) G.notify('noteArty', 'warn', null, 'artyNote', 18);
      }
      let tx = null, ty = null;
      if (near && nd < 260) {
        const ax = u.x - near.x, ay = u.y - near.y, L = Math.hypot(ax, ay) || 1;
        tx = u.x + ax / L * 150; ty = u.y + ay / L * 150;
      } else {
        const dGoal = Math.hypot(goalTown.x - u.x, goalTown.y - u.y);
        if (dGoal > 360 && (!near || nd > 330)) { tx = goalTown.x; ty = goalTown.y; }
      }
      if (tx === null) { if (u.order && u.order.type === 'move') u.order = null; return; }
      aiMoveTo(st, u, tx, ty);
      return;
    }

    if (u.order && u.order.type === 'attack') {
      const t = st.units.find(o => o.id === u.order.targetId && !o.dead);
      if (t && (!t.cloaked || Units.isSpotted(st, t, 'e'))) {
        const d = Math.hypot(t.x - u.x, t.y - u.y);
        if (d > def.sight * 1.45) { u.order = null; u.target = null; }
        else return;
      } else { u.order = null; u.target = null; }
    }

    const t = Units.findEnemyNear(st, 'e', u.x, u.y, def.sight * 0.96, u.type);
    if (t) { Units.issueAttack(st, [u], t); return; }

    // recon or idle unit grabs nearby supply drop!
    if (st.supply && st.supply.phase === 'landed' && Math.hypot(st.supply.x - u.x, st.supply.y - u.y) < (u.type === 'recon' ? 420 : 220)) {
      aiMoveTo(st, u, st.supply.x, st.supply.y);
      return;
    }

    if (ai.raidT > 0) {
      ai.raidT -= 0.5;
      if (ai.raidT <= 0) { ai.raidT = 0; ai.goalTownId = G.aiPickGoal(st, u); if (u.order && u.order.type === 'move') u.order = null; return; }
      let near = null, nd = 1e9;
      for (const o of st.units) if (!o.dead && o.team === 'p') { const d = Math.hypot(o.x - u.x, o.y - u.y); if (d < nd) { nd = d; near = o; } }
      const tx = near ? near.x : W.HQ.p.x, ty = near ? near.y : W.HQ.p.y;
      const stop = near ? (def.range * 0.72) : 120;
      if (Math.hypot(tx - u.x, ty - u.y) > stop) aiMoveTo(st, u, tx, ty);
      else if (u.order && u.order.type === 'move') u.order = null;
      return;
    }

    const dTown = Math.hypot(goalTown.x - u.x, goalTown.y - u.y);
    let playersInTown = 0;
    for (const o of st.units) if (!o.dead && o.team === 'p' && Math.hypot(o.x - goalTown.x, o.y - goalTown.y) < goalTown.r + 30) playersInTown++;
    if (goalTown.owner === 'e' && playersInTown === 0 && dTown < goalTown.r * 0.92) {
      ai.holdT = (ai.holdT === undefined ? 2 : ai.holdT) - 0.5;
      if (ai.holdT <= 0) {
        ai.holdT = 5;
        const elsewhere = st.towns.some(o => o.id !== goalTown.id && (o.owner !== 'e' || (o.progSide === 'p' && o.prog > 0.08)));
        if (elsewhere && Math.random() < 0.62) { ai.goalTownId = G.aiPickGoal(st, u); ai.holdT = 3; }
      }
      if (dTown > goalTown.r * 0.55) {
        const a = (ai.seed % 628) / 100;
        aiMoveTo(st, u, goalTown.x + Math.cos(a) * 62, goalTown.y + Math.sin(a) * 62);
      } else if (u.order && u.order.type === 'move') u.order = null;
      return;
    }
    const a = (ai.seed % 628) / 100;
    const off = u.type === 'tank' ? 52 : u.type === 'sniper' ? 95 : 42;
    const playersNear = playersInTown > 0;
    aiMoveTo(st, u, goalTown.x + (playersNear ? 0 : Math.cos(a) * off), goalTown.y + (playersNear ? 0 : Math.sin(a) * off));
  }

  function aiMoveTo(st, u, tx, ty) {
    let nx = tx, ny = ty;
    const br = W.pathBridge(u.x, u.y, tx, ty);
    if (br && Math.hypot(u.x - br.x, u.y - br.y) > 28) { nx = br.x; ny = br.y; }
    const o = u.order;
    if (!o || o.type !== 'move' || Math.hypot(o.x - nx, o.y - ny) > 24) {
      u.order = { type: 'move', x: nx, y: ny };
      u.target = null; u.stuckT = 0;
    }
  }

  /* ---------------- towns capture ---------------- */
  function capRate(w, mult) { return 0.068 * (0.55 + Math.min(w, 4) * 0.56) * (mult || 1); }

  function setTownOwner(st, t, team) {
    const prev = t.owner;
    t.owner = team; t.prog = 0; t.progSide = null; t.contested = false;
    if (team === 'p') {
      st.stats.caps++;
      st.cp = Math.min(G.MAX_CP, st.cp + 12);
      st.tickets.p = Math.min(st.maxTickets, st.tickets.p + 5);
      for (const u of st.units) if (!u.dead && u.team === 'p' && Math.hypot(u.x - t.x, u.y - t.y) <= t.r + 12) Units.grantXP(st, u, 0.9);
      G.notify('noteTownGot', 'good', { id: t.id, name: FL.I18N.t(t.nameKey) });
      FL.Audio.play('capture');
    } else if (team === 'e') {
      st.tickets.e = Math.min(st.maxTickets, st.tickets.e + 5);
      G.notify('noteTownLost', 'bad', { id: t.id, name: FL.I18N.t(t.nameKey) });
      FL.Audio.play('lost');
    }
    if (FL.UI && FL.UI.onTownChanged) FL.UI.onTownChanged(t, prev);
  }

  G.updateTowns = function (st, dt) {
    const capMult = (G.MODES[st.gmode] && G.MODES[st.gmode].capMult) || 1;
    for (const t of st.towns) {
      let wp = 0, we = 0;
      const r2 = t.r * t.r;
      for (const u of st.units) {
        if (u.dead) continue;
        const dx = u.x - t.x, dy = u.y - t.y;
        if (dx * dx + dy * dy <= r2) {
          if (u.team === 'p') wp += u.def.capW; else we += u.def.capW;
        }
      }
      t.w.p = wp; t.w.e = we;
      const contested = wp > 0 && we > 0;
      t.contested = contested;
      if (contested) continue;
      if (wp > 0) {
        if (t.owner === 'p') {
          t.prog = Math.max(0, t.prog - dt * 0.45);
          if (t.prog <= 0) t.progSide = null;
        } else {
          if (t.progSide !== 'p') { t.progSide = 'p'; t.prog = 0; }
          t.prog += dt * capRate(wp, capMult);
          if (t.prog >= 1) setTownOwner(st, t, 'p');
        }
      } else if (we > 0) {
        if (t.owner === 'e') {
          t.prog = Math.max(0, t.prog - dt * 0.5);
          if (t.prog <= 0) t.progSide = null;
        } else {
          if (t.progSide !== 'e') { t.progSide = 'e'; t.prog = 0; }
          t.prog += dt * capRate(we, capMult);
          if (t.prog >= 1) setTownOwner(st, t, 'e');
        }
      } else {
        if (t.prog > 0) { t.prog = Math.max(0, t.prog - dt * 0.035); if (t.prog <= 0) t.progSide = null; }
      }
    }
  };

  /* ---------------- supply drops ---------------- */
  G.updateSupply = function (st, dt) {
    if (!st.supply && st.time >= st.nextSupply) {
      let idx = Math.floor(Math.random() * W.SUPPLY_SPOTS.length);
      if (st.lastSpot === idx) idx = (idx + 3) % W.SUPPLY_SPOTS.length;
      st.lastSpot = idx;
      const sp = W.SUPPLY_SPOTS[idx];
      st.supply = { phase: 'falling', x: sp[0], y: sp[1], z: 420, smokeT: 0, life: 58, age: 0 };
      st.supplyCount++;
      st.nextSupply = st.time + 56;
      G.notify('noteSupplyIn', 'info');
      FL.Audio.play('notify');
    }
    const s = st.supply;
    if (!s) return;
    s.age += dt;
    if (s.phase === 'falling') {
      s.z -= 112 * dt;
      if (s.z <= 0) {
        s.z = 0; s.phase = 'landed';
        FX.snowKick(st, s.x, s.y, 0, 0, true);
        G.sfxAt('hit', s.x, s.y, 0.7);
      }
    } else {
      s.life -= dt;
      let claimer = null, cd = 46;
      for (const u of st.units) {
        if (u.dead) continue;
        const d = Math.hypot(u.x - s.x, u.y - s.y);
        if (d < cd) { cd = d; claimer = u; }
      }
      if (claimer) {
        if (claimer.team === 'p') {
          st.tickets.p = Math.min(st.maxTickets, st.tickets.p + 15);
          st.cp = Math.min(G.MAX_CP, st.cp + 20);
          G.notify('noteSupplyGot', 'good');
          FL.Audio.play('supply');
        } else {
          st.tickets.e = Math.min(st.maxTickets, st.tickets.e + 15);
          st.ai.cp = Math.min(180, st.ai.cp + 25);
          G.notify('noteSupplyEnemy', 'bad');
          FL.Audio.play('lost');
        }
        st.supply = null;
        return;
      }
      if (s.life <= 0) { st.supply = null; return; }
    }
    if (st.supply && st.supply.phase === 'falling' && st.supply.age > 14) st.supply.z = Math.min(st.supply.z, 0.1);
  };

  /* ---------------- weather & day-night atmosphere ---------------- */
  function updateAtmosphere(st, dt) {
    if (G.settings.weatherCycle === false) {
      st.tod = 0.12; st.nightAmt = 0; st.duskAmt = 0;
      st.blizzard.active = false; st.blizzard.intensity = 0;
      FL.Audio.setIntensity(0, 0);
      return;
    }
    const prevNight = st.nightAmt > 0.35;
    st.tod = (st.tod + dt / 195) % 1;
    // Day 0..0.34, Dusk 0.34..0.46, Night 0.46..0.74, Dawn 0.74..0.86, Day 0.86..1.0
    const t = st.tod;
    let night = 0, dusk = 0;
    if (t >= 0.34 && t < 0.46) { const f = (t - 0.34) / 0.12; night = f * 0.72; dusk = Math.sin(f * Math.PI); }
    else if (t >= 0.46 && t < 0.74) { night = 0.72; }
    else if (t >= 0.74 && t < 0.86) { const f = (t - 0.74) / 0.12; night = (1 - f) * 0.72; dusk = Math.sin(f * Math.PI); }
    st.nightAmt = night;
    st.duskAmt = dusk;
    const isNight = night > 0.35;
    if (isNight && !prevNight && st.playing) G.notify('noteNightFall', 'info', null, 'todN', 20);
    else if (!isNight && prevNight && st.playing) G.notify('noteDawnBreak', 'info', null, 'todD', 20);

    const bz = st.blizzard;
    bz.timer -= dt;
    if (bz.timer <= 0) {
      bz.active = !bz.active;
      bz.timer = bz.active ? 22 : (55 + Math.random() * 20);
      if (st.playing) G.notify(bz.active ? 'noteBlizzardIn' : 'noteBlizzardEnd', bz.active ? 'warn' : 'info');
    }
    bz.intensity += ((bz.active ? 1 : 0) - bz.intensity) * Math.min(1, dt * 0.32);

    // dynamic combat audio level
    let fighting = 0;
    for (const u of st.units) if (!u.dead && st.time - u.lastHitT < 4.5) fighting++;
    FL.Audio.setIntensity(U.clamp(fighting / 5, 0, 1), bz.intensity);
  }

  /* ---------------- bridge auto-repair ---------------- */
  function updateBridges(st, dt) {
    for (const br of W.BRIDGES) {
      if (!br.destroyed) continue;
      let rate = 0.025; // slow emergency rebuild (~40s)
      for (const u of st.units) {
        if (!u.dead && Math.hypot(u.x - br.x, u.y - br.y) < 76) { rate = 0.13; break; }
      }
      br.repairProg += rate * dt;
      if (br.repairProg >= 1) {
        br.destroyed = false; br.hp = br.maxHp; br.repairProg = 0;
        FX.repairBurst(st, br.x, br.y);
        G.notify('noteBridgeFixed', 'good', null, 'brFix', 5);
      }
    }
  }

  /* ---------------- main update ---------------- */
  G.update = function (dt) {
    const st = this.state;
    if (!st) return;
    if (this.mode !== 'playing' || this.paused || st.victory || !st.playing) return;
    dt = Math.min(dt, 0.05);
    st.time += dt;
    st.tick++;

    for (const k in st.abCd) if (st.abCd[k] > 0) st.abCd[k] = Math.max(0, st.abCd[k] - dt);

    Units.update(st, dt);
    FX.update(st, dt);
    this.updateTowns(st, dt);
    this.updateSupply(st, dt);
    this.aiUpdate(st, dt);
    updateBridges(st, dt);
    updateAtmosphere(st, dt);

    let pT = 0, eT = 0;
    for (const t of st.towns) { if (t.owner === 'p') pT++; else if (t.owner === 'e') eT++; }
    st.townsP = pT; st.townsE = eT;
    const md = G.MODES[st.gmode] || G.MODES.conquest;
    let mult = (1 + 0.15 * pT) * (md.cpMult || 1);
    if (pT >= 2) mult *= 1.3;
    if (st.upgrades.p.logistics) mult *= 1.2;
    st.cpRate = G.BASE_CP * mult;
    st.cp = Math.min(G.MAX_CP, st.cp + st.cpRate * dt);

    st.trickleT = (st.trickleT || 0) + dt;
    if (st.trickleT >= 7) {
      st.trickleT = 0;
      if (pT > 0) st.tickets.p = Math.min(st.maxTickets, st.tickets.p + pT);
      if (eT > 0) st.tickets.e = Math.min(st.maxTickets, st.tickets.e + eT);
    }

    if (st.units.some(u => u.dead)) {
      st.units = st.units.filter(u => !u.dead);
      st.selected = st.selected.filter(u => !u.dead);
    }
    if (st.armedUnitId) {
      const a = st.units.find(u => u.id === st.armedUnitId);
      if (!a || a.dead || a.barrageCd > 0.05) st.armedUnitId = null;
    }
    if (st.moveMark) { st.moveMark.t -= dt; if (st.moveMark.t <= 0) st.moveMark = null; }

    // Victory / defeat check
    if (!st.victory) {
      if (st.gmode === 'defense' && st.defense) {
        const enemiesAlive = st.units.some(u => !u.dead && u.team === 'e');
        if (st.tickets.p <= 0 || eT >= 3) this.finish(false, 'defenseLose');
        else if (st.defense.wave >= st.defense.total && !enemiesAlive) this.finish(true, 'defenseWin');
        else if (st.time >= st.dur) this.finish(pT > 0, pT > 0 ? 'defenseWin' : 'defenseLose');
      } else {
        if (st.tickets.e <= 0) this.finish(true, 'tickets');
        else if (st.tickets.p <= 0) this.finish(false, 'tickets');
        else if (st.time >= st.dur) {
          if (st.tickets.p > st.tickets.e) this.finish(true, 'time');
          else if (st.tickets.e > st.tickets.p) this.finish(false, 'time');
          else this.finish(pT >= eT, 'time');
        }
      }
    }

    const c = this.cam;
    const k = 1 - Math.exp(-dt * 9);
    if (!c.dragging) {
      c.x += (c.tx - c.x) * k; c.y += (c.ty - c.y) * k;
      c.zoom += (c.tzoom - c.zoom) * k;
      if (Math.abs(c.tx - c.x) < 0.05) c.x = c.tx;
      if (Math.abs(c.ty - c.y) < 0.05) c.y = c.ty;
    }
    if (c.shake > 0) c.shake = Math.max(0, c.shake - dt * 14);
    this.clampCam();

    this.saveTimer += dt;
    if (this.saveTimer > 5) { this.saveTimer = 0; this.save(); }
  };

  function calcStars(st, win) {
    if (!win) return 0;
    let stars = 1;
    const tkFrac = st.tickets.p / Math.max(1, st.maxTickets);
    if (tkFrac >= 0.48 || st.stats.kills >= st.stats.losses * 1.4) stars++;
    if (tkFrac >= 0.68 && st.stats.losses <= 6) stars++;
    return Math.min(3, stars);
  }

  function updateRecordsOnFinish(st, win, stars) {
    const rec = G.loadRecords();
    rec.kills += st.stats.kills || 0;
    rec.buildings += st.stats.buildings || 0;
    if (win) {
      rec.wins += 1;
      rec.maxStars = Math.max(rec.maxStars || 0, stars);
      const mk = st.map + ':' + st.gmode;
      rec.starsByKey[mk] = Math.max(rec.starsByKey[mk] || 0, stars);
      rec.mapWins[st.map] = true;
    }
    const newly = [];
    const unlock = id => { if (!rec.unlocked[id]) { rec.unlocked[id] = true; newly.push(id); } };
    if (rec.wins >= 1) unlock('win1');
    if (stars >= 3) unlock('stars3');
    if (rec.buildings >= 15) unlock('demo');
    if ((st.stats.maxVet || 0) >= 3) unlock('ace');
    if (win && G.settings.weatherCycle !== false) unlock('storm');
    if (win && st.gmode === 'blitz') unlock('blitz');
    if (win && st.gmode === 'defense') unlock('defense');
    if (rec.mapWins.crossroads && rec.mapWins.bridges && rec.mapWins.railyard) unlock('allmaps');
    G.saveRecords(rec);
    return newly;
  }

  G.finish = function (win, reason) {
    const st = this.state;
    if (!st || st.victory) return;
    const stars = calcStars(st, !!win);
    st.victory = { win: !!win, reason, time: st.time, stars };
    st.newAchievements = updateRecordsOnFinish(st, !!win, stars);
    st.playing = false;
    st.armedUnitId = null; st.armedAbility = null;
    this.clearSave();
    if (this.onVictory) this.onVictory(st.victory, st);
  };

  G.serialize = function () {
    const st = this.state;
    if (!st) return null;
    return {
      map: st.map, mode: st.gmode, time: +st.time.toFixed(1), tickets: { ...st.tickets }, cp: Math.round(st.cp),
      towns: st.towns.map(t => ({ id: t.id, owner: t.owner, prog: +t.prog.toFixed(2) })),
      playerUnits: st.units.filter(u => u.team === 'p' && !u.dead).length,
      enemyUnits: st.units.filter(u => u.team === 'e' && !u.dead).length,
      buildingsDestroyed: st.stats.buildings || 0,
      nightAmt: +st.nightAmt.toFixed(2), blizzard: +st.blizzard.intensity.toFixed(2),
    };
  };
})();
