/* SECTOR ZERO — projectiles, explosions, smoke clouds, drones, building collapse, particles, decals, wrecks */
window.FL = window.FL || {};
(function () {
  const U = FL.U, W = FL.World, TILT = FL.TILT;
  const FX = FL.FX = {};

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function fxQ() { const G = FL.Game; return G && G.q ? G.q().fx : 1; }

  function addPart(state, p) {
    const arr = state.parts;
    arr.push(p);
    const cap = Math.max(54, Math.round(460 * fxQ()));
    if (arr.length > cap) arr.splice(0, arr.length - cap + Math.min(24, Math.floor(cap * 0.1)));
  }
  function addDecal(state, d) {
    state.decals.push(d);
    const cap = Math.max(70, Math.round(340 * fxQ()));
    if (state.decals.length > cap) state.decals.splice(0, state.decals.length - cap + 12);
  }
  FX.addFoot = function (state, x, y) {
    addDecal(state, { k: 'foot', x: x + rnd(-1.5, 1.5), y: y + rnd(-1.5, 1.5), a: 0.32 });
  };
  FX.addTrack = function (state, x0, y0, x1, y1, ang, w) {
    const rx = -Math.sin(ang), ry = Math.cos(ang);
    for (const s of [-1, 1]) {
      addDecal(state, {
        k: 'track', a: 0.34,
        x0: x0 + rx * w * s, y0: y0 + ry * w * s, x1: x1 + rx * w * s, y1: y1 + ry * w * s,
      });
    }
  };
  FX.snowKick = function (state, x, y, vx, vy, big) {
    addPart(state, {
      k: 'snow', x: x + rnd(-4, 4), y: y + rnd(-4, 4), z: rnd(0.5, 2),
      vx: vx + rnd(-8, 8), vy: vy + rnd(-8, 8), vz: rnd(4, 12),
      r0: rnd(1.6, 2.8), r1: big ? rnd(7, 10) : rnd(4, 6), life: rnd(0.45, 0.8), age: 0, tone: 0,
    });
  };

  /* ---------- smoke & drones ---------- */
  FX.inSmoke = function (state, x, y) {
    if (!state.smokes || !state.smokes.length) return false;
    for (const s of state.smokes) {
      if (U.dist2(x, y, s.x, s.y) <= s.r * s.r) return true;
    }
    return false;
  };
  FX.inDroneRange = function (state, team, x, y) {
    if (!state.drones || !state.drones.length) return false;
    for (const d of state.drones) {
      if (d.team === team && U.dist2(x, y, d.cx, d.cy) <= d.r * d.r) return true;
    }
    return false;
  };
  FX.spawnSmoke = function (state, x, y, r, dur) {
    state.smokes.push({ x, y, r: r || 95, age: 0, dur: dur || 14, emitT: 0 });
    for (let i = 0; i < 14; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * (r || 95) * 0.72;
      addPart(state, {
        k: 'smoke', x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.8, z: rnd(3, 10),
        vx: rnd(-6, 6), vy: rnd(-5, 5), vz: rnd(3, 9), r0: 10, r1: rnd(24, 34), life: rnd(1.8, 3.0), age: 0, tone: 1,
      });
    }
    if (FL.Game) FL.Game.sfxAt('smoke', x, y, 0.9);
  };
  FX.spawnDrone = function (state, team, cx, cy, dur) {
    state.drones.push({ team, cx, cy, x: cx + 110, y: cy, ang: Math.PI / 2, orbitA: 0, r: 260, age: 0, dur: dur || 17 });
    if (FL.Game) FL.Game.sfxAt('drone', cx, cy, 0.9);
  };
  FX.repairBurst = function (state, x, y) {
    for (let i = 0; i < 18; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 56;
      addPart(state, {
        k: 'spark', x: x + Math.cos(a) * rr, y: y + Math.sin(a) * rr * 0.8, z: rnd(2, 10),
        vx: rnd(-6, 6), vy: rnd(-6, 6), vz: rnd(18, 42), r0: 2.5, r1: 0.6, life: rnd(0.55, 1.0), age: 0, col: '145,245,155',
      });
    }
    if (FL.Game) FL.Game.sfxAt('repair', x, y, 0.95);
  };
  FX.vetBurst = function (state, u) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      addPart(state, {
        k: 'spark', x: u.x + Math.cos(a) * 10, y: u.y + Math.sin(a) * 8, z: 14,
        vx: Math.cos(a) * 22, vy: Math.sin(a) * 16, vz: rnd(20, 38), r0: 2.8, r1: 0.8, life: 0.85, age: 0, col: '255,220,95',
      });
    }
  };

  /* ---------- line-of-fire building blocker ---------- */
  function findBlockingBuilding(sx, sy, tx, ty, shooter, target) {
    const dx = tx - sx, dy = ty - sy, L = Math.hypot(dx, dy);
    if (L < 44) return null;
    const steps = Math.max(3, Math.ceil(L / 18));
    for (let i = 1; i < steps; i++) {
      const t = i / steps;
      const px = sx + dx * t, py = sy + dy * t;
      for (const b of W.BUILDINGS) {
        if (!b.solid || b.destroyed) continue;
        if (target && target._isBuilding && target.b === b) continue;
        if (shooter && U.dist2(shooter.x, shooter.y, b.x, b.y) < (b.bsR + 6) * (b.bsR + 6)) continue;
        if (target && !target._isBuilding && U.dist2(target.x, target.y, b.x, b.y) < (b.bsR + 4) * (b.bsR + 4)) continue;
        if (W.pointInBuilding(b, px, py, 2)) return { b, x: px, y: py };
      }
    }
    return null;
  }

  /* ---------- bullets, sniper tracers & autocannon ---------- */
  FX.fireBullet = function (state, from, sx, sy, target, opt) {
    opt = opt || {};
    const kind = opt.kind || 'bullet';
    const d = Math.hypot(target.x - sx, target.y - sy);
    const dmgMult = opt.dmgMult || 1;
    const baseDmg = kind === 'sniper' ? 42 : kind === 'autocannon' ? 11.5 : 3.9;
    const speed = kind === 'sniper' ? 1050 : kind === 'autocannon' ? 760 : 620;
    const spread = kind === 'sniper' ? 1.2 : kind === 'autocannon' ? 4.5 : 3.5;
    state.projs.push({
      k: kind, team: from.team, from,
      x0: sx, y0: sy, z0: 8.6,
      x1: target.x + rnd(-spread, spread), y1: target.y + rnd(-spread, spread), z1: target._isBuilding ? 10 : 7.4,
      t: 0, dur: Math.max(0.035, Math.min(0.4, d / speed)),
      targetId: target._isBuilding || target._isBridge ? null : target.id,
      targetBld: target._isBuilding ? target.b : null,
      targetBr: target._isBridge ? target.br : null,
      dmg: baseDmg * dmgMult,
    });
  };

  /* ---------- shells, AT rockets & wire-guided ATGM ---------- */
  FX.fireShell = function (state, from, sx, sy, target, kind, opt) {
    opt = opt || {};
    const isTank = kind === 'tank';
    const isAtgm = kind === 'atgm';
    const speed = isTank ? 560 : isAtgm ? 255 : 250;
    const d = Math.hypot(target.x - sx, target.y - sy);
    const dur = U.clamp(d / speed, 0.12, isTank ? 0.85 : 1.35);
    const lead = isTank ? 0.85 : isAtgm ? 0.75 : 0.55;
    const tvx = target.vx || 0, tvy = target.vy || 0;
    const spread = isAtgm ? 1.0 : isTank ? 3.0 : 1.8;
    const tx = target.x + tvx * dur * lead + rnd(-spread, spread);
    const ty = target.y + tvy * dur * lead + rnd(-spread, spread);
    const dmgMult = opt.dmgMult || 1;
    state.projs.push({
      k: isTank ? 'shell' : isAtgm ? 'atgm' : 'atrocket',
      team: from.team, from,
      x0: sx, y0: sy, z0: isTank ? 12.4 : isAtgm ? 7.5 : 9.6,
      x1: tx, y1: ty, z1: target._isBuilding ? 9 : 2.5,
      t: 0, dur, arc: isTank ? 8 + d * 0.025 : isAtgm ? 12 + d * 0.022 : 5 + d * 0.015,
      targetId: target._isBuilding || target._isBridge ? null : target.id,
      targetBld: target._isBuilding ? target.b : null,
      targetBr: target._isBridge ? target.br : null,
      dmg: (isTank ? 66 : isAtgm ? 108 : 28) * dmgMult,
      splash: (isTank ? 28 : isAtgm ? 26 : 14) * dmgMult,
      radius: isTank ? 32 : isAtgm ? 28 : 26,
      bldgDmg: (isTank ? 72 : isAtgm ? 92 : 34) * dmgMult,
      trailT: 0,
    });
    if (isTank) {
      addPart(state, { k: 'smoke', x: sx, y: sy, z: 12, vx: from.vx * 0.3 + Math.cos(from.turretAng) * 14, vy: from.vy * 0.3 + Math.sin(from.turretAng) * 14, vz: 8, r0: 3, r1: 12, life: 0.65, age: 0, tone: 1 });
      addPart(state, { k: 'flash', x: sx, y: sy, z: 12.4, r: 14, life: 0.09, age: 0 });
    }
  };

  FX.fireBarrage = function (state, u, tx, ty, opt) {
    opt = opt || {};
    const n = 8, dmgMult = opt.dmgMult || 1;
    const ang = Math.atan2(ty - u.y, tx - u.x);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 66;
      const ox = Math.cos(a) * rr, oy = Math.sin(a) * rr * 0.9;
      state.projs.push({
        k: 'barrage', team: u.team, from: u, delay: i * 0.12 + Math.random() * 0.05,
        x0: u.x + Math.cos(ang) * (-10) + rnd(-3, 3), y0: u.y + Math.sin(ang) * (-10) + rnd(-3, 3),
        x1: tx + ox, y1: ty + oy, dur: 1.25 + Math.random() * 0.55, arc: 150 + Math.random() * 50,
        dmg: 54 * dmgMult, splash: 30 * dmgMult, radius: 60, bldgDmg: 68 * dmgMult,
      });
    }
  };

  FX.fireOffmapArty = function (state, team, tx, ty, count) {
    const n = count || 6;
    // flare indicator at target
    state.flares.push({ x: tx, y: ty, team, age: 0, dur: 3.2 });
    addPart(state, { k: 'smoke', x: tx, y: ty, z: 4, vx: 0, vy: -3, vz: 14, r0: 4, r1: 22, life: 2.2, age: 0, tone: 3 });
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * 82;
      const ix = tx + Math.cos(a) * rr, iy = ty + Math.sin(a) * rr * 0.85;
      state.projs.push({
        k: 'arty_wait', team, delay: 0.95 + i * 0.24 + Math.random() * 0.1,
        x0: ix - 160, y0: iy - 340, z0: 360, x1: ix, y1: iy, z1: 0,
        dur: 0.62, arc: 20, dmg: 96, splash: 78, radius: 74, bldgDmg: 125,
      });
    }
  };

  /* ---------- explosions & building destruction ---------- */
  FX.explosion = function (state, x, y, size) {
    const s = size || 1;
    addPart(state, { k: 'flash', x, y, z: 5, r: 26 * s, life: 0.13, age: 0 });
    addPart(state, { k: 'flash', x, y, z: 3, r: 14 * s, life: 0.22, age: 0, warm: true });
    const fq = fxQ();
    const nf = Math.max(2, Math.round((4 + 3 * s) * (0.55 + 0.45 * fq)));
    for (let i = 0; i < nf; i++) {
      addPart(state, {
        k: 'fire', x: x + rnd(-8, 8) * s, y: y + rnd(-6, 6) * s, z: rnd(1, 8) * s,
        vx: rnd(-14, 14) * s, vy: rnd(-10, 10) * s, vz: rnd(10, 34) * s,
        r0: rnd(7, 12) * s, r1: rnd(2, 4) * s, life: rnd(0.25, 0.5), age: 0,
      });
    }
    const ns = Math.max(2, Math.round((5 + 4 * s) * (0.55 + 0.45 * fq)));
    for (let i = 0; i < ns; i++) {
      addPart(state, {
        k: 'smoke', x: x + rnd(-11, 11) * s, y: y + rnd(-9, 9) * s, z: rnd(2, 9) * s,
        vx: rnd(-9, 9) + 4, vy: rnd(-7, 7) - 2, vz: rnd(12, 26),
        r0: rnd(4, 7) * s, r1: rnd(14, 22) * s, life: rnd(0.9, 1.7), age: 0, tone: 0,
      });
    }
    const nn = Math.max(3, Math.round(7 * (0.5 + 0.5 * fq)));
    for (let i = 0; i < nn; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(26, 62) * s;
      addPart(state, {
        k: 'snow', x: x + Math.cos(a) * 5, y: y + Math.sin(a) * 4, z: rnd(1, 4),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, vz: rnd(14, 40),
        r0: rnd(3, 5) * s, r1: rnd(8, 12) * s, life: rnd(0.45, 0.85), age: 0, tone: 1, grav: 60,
      });
    }
    const nd = Math.max(2, Math.round(5 * (0.45 + 0.55 * fq)));
    for (let i = 0; i < nd; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(30, 80);
      addPart(state, {
        k: 'debris', x, y, z: rnd(2, 6),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.6, vz: rnd(50, 110),
        life: rnd(0.5, 0.9), age: 0, r: rnd(1, 2.2),
      });
    }
    addDecal(state, { k: 'scorch', x, y, r: (13 + 9 * s) * (0.9 + Math.random() * 0.2), a: Math.min(0.42, 0.2 + 0.1 * s) });
    const G = FL.Game;
    if (G) {
      G.shakeAt(x, y, 0.55 * s);
      G.sfxAt(s >= 1.5 ? 'bigboom' : 'explosion', x, y, 0.55 + 0.25 * s);
    }
  };

  FX.buildingHit = function (state, b, x, y) {
    const fq = fxQ();
    const nd = Math.max(2, Math.round(5 * fq));
    for (let i = 0; i < nd; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(18, 56);
      addPart(state, {
        k: 'debris', x: x + rnd(-6, 6), y: y + rnd(-5, 5), z: rnd(6, 16),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.65, vz: rnd(30, 75),
        life: rnd(0.4, 0.8), age: 0, r: rnd(1.3, 2.5),
      });
    }
    addPart(state, { k: 'smoke', x, y, z: 12, vx: rnd(-4, 4), vy: rnd(-4, 4), vz: rnd(10, 18), r0: 4, r1: 15, life: 1.1, age: 0, tone: 0 });
  };

  FX.buildingCollapse = function (state, b) {
    const x = b.x, y = b.y;
    const rad = b.round ? b.r : Math.max(b.w || 36, b.d || 30) * 0.5;
    const s = U.clamp(rad / 24, 1.0, 2.1);
    const fq = fxQ();
    const nCloud = Math.max(4, Math.round(10 * fq));
    for (let i = 0; i < nCloud; i++) {
      addPart(state, {
        k: 'smoke', x: x + rnd(-rad * 0.7, rad * 0.7), y: y + rnd(-rad * 0.5, rad * 0.5), z: rnd(3, 18),
        vx: rnd(-12, 12), vy: rnd(-9, 9), vz: rnd(10, 26),
        r0: rnd(8, 14) * s, r1: rnd(22, 34) * s, life: rnd(1.4, 2.4), age: 0, tone: 0,
      });
    }
    const nDeb = Math.max(5, Math.round(14 * fq));
    for (let i = 0; i < nDeb; i++) {
      const a = Math.random() * Math.PI * 2, sp = rnd(28, 95);
      addPart(state, {
        k: 'debris', x: x + rnd(-rad * 0.5, rad * 0.5), y: y + rnd(-rad * 0.4, rad * 0.4), z: rnd(6, 20),
        vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.65, vz: rnd(55, 130),
        life: rnd(0.65, 1.15), age: 0, r: rnd(1.6, 3.0),
      });
    }
    addDecal(state, { k: 'scorch', x, y, r: rad * 1.1, a: 0.36 });
    if (FL.Game) {
      FL.Game.shakeAt(x, y, 0.9 * s);
      FL.Game.sfxAt('collapse', x, y, 0.95);
    }
  };

  FX.death = function (state, u) {
    const x = u.x, y = u.y;
    const isFoot = u.type === 'infantry' || u.type === 'sniper' || u.type === 'atgm';
    if (isFoot) {
      for (let i = 0; i < 5; i++) {
        const a = Math.random() * Math.PI * 2, sp = rnd(10, 30);
        addPart(state, { k: 'snow', x: x + rnd(-8, 8), y: y + rnd(-6, 6), z: rnd(1, 4), vx: Math.cos(a) * sp, vy: Math.sin(a) * sp * 0.7, vz: rnd(8, 24), r0: rnd(2.5, 4), r1: rnd(7, 10), life: rnd(0.4, 0.7), age: 0, tone: 0, grav: 40 });
      }
      addPart(state, { k: 'smoke', x, y, z: 4, vx: rnd(-4, 4), vy: rnd(-4, 4), vz: 10, r0: 4, r1: 13, life: 0.9, age: 0, tone: 0 });
      addDecal(state, { k: 'scorch', x: x + rnd(-6, 6), y: y + rnd(-4, 4), r: rnd(5, 8), a: 0.13 });
      if (FL.Game) FL.Game.sfxAt('hit', x, y, 0.45);
    } else {
      FX.explosion(state, x, y, u.type === 'tank' ? 1.45 : u.type === 'recon' ? 1.05 : 1.15);
      state.wrecks.push({ x, y, ang: u.ang, turretAng: u.turretAng, type: u.type, team: u.team, age: 0, smokeT: 1.0 });
      if (state.wrecks.length > 30) state.wrecks.shift();
    }
  };

  /* ---------- impact helper for shells/rockets/arty ---------- */
  function applyBlast(state, p, ix, iy, isDirectBld) {
    const kind = p.k === 'shell' ? 'shell' : p.k === 'atgm' ? 'atgm' : p.k === 'arty' ? 'arty' : 'rocket';
    const expSize = p.k === 'arty' ? 1.95 : p.k === 'rocket' ? 1.85 : p.k === 'atgm' ? 1.05 : p.k === 'shell' ? 1.0 : 0.55;
    FX.explosion(state, ix, iy, expSize);

    // hit units
    const tgt = p.targetId ? state.units.find(o => o.id === p.targetId && !o.dead) : null;
    const hitR = p.k === 'shell' ? 26 : p.k === 'atgm' ? 28 : 22;
    let directDone = false;
    if (tgt && !isDirectBld) {
      const dd = Math.hypot(tgt.x - ix, tgt.y - iy);
      if (dd < hitR + tgt.def.radius) {
        FL.Units.damage(state, tgt, p.dmg, { kind, team: p.team, from: p.from });
        directDone = true;
      }
    }
    for (const o of state.units) {
      if (o.dead || o.team === p.team) continue;
      if (directDone && o === tgt) continue;
      const dd = Math.hypot(o.x - ix, o.y - iy) - o.def.radius * 0.4;
      if (dd < p.radius) {
        const f = U.clamp(1 - Math.max(0, dd) / p.radius, 0.3, 1);
        const splashDmg = (p.k === 'rocket' || p.k === 'arty') ? p.splash * (0.55 + f * 0.75) : p.splash * f;
        FL.Units.damage(state, o, splashDmg, { kind: (p.k === 'rocket' || p.k === 'arty') ? 'ron' : kind, team: p.team, from: p.from });
      }
    }

    // damage nearby buildings
    const G = FL.Game;
    const bDmg = p.bldgDmg || p.dmg * 0.85;
    const blastR = Math.max(30, p.radius + 12);
    if (G && G.damageBuilding) {
      for (const b of W.BUILDINGS) {
        if (b.destroyed) continue;
        const dd = Math.hypot(b.x - ix, b.y - iy) - (b.round || Math.max(b.w || 20, b.d || 20) * 0.42);
        if (dd < blastR || p.targetBld === b || isDirectBld === b) {
          const f = (p.targetBld === b || isDirectBld === b) ? 1.0 : U.clamp(1 - Math.max(0, dd) / blastR, 0.28, 1);
          G.damageBuilding(state, b, bDmg * f, { x: ix, y: iy, from: p.from });
        }
      }
    }
    // damage nearby bridges (heavy ordnance: shell, atgm, rocket, arty)
    if (G && G.damageBridge && (p.k === 'shell' || p.k === 'atgm' || p.k === 'rocket' || p.k === 'arty')) {
      for (const br of W.BRIDGES) {
        if (br.destroyed) continue;
        if (Math.hypot(br.x - ix, br.y - iy) < blastR + 42 || p.targetBr === br) {
          G.damageBridge(state, br, bDmg * 0.85);
        }
      }
    }
    // scorch nearby trees on heavy blast
    if (p.k === 'rocket' || p.k === 'arty' || p.k === 'shell') {
      const gx = Math.floor(ix / W.TREE_CELL), gy = Math.floor(iy / W.TREE_CELL);
      for (let cx = gx - 1; cx <= gx + 1; cx++) for (let cy = gy - 1; cy <= gy + 1; cy++) {
        const arr = W.treeGrid.get(cx + ',' + cy);
        if (!arr) continue;
        for (const tr of arr) if (!tr.burnt && U.dist2(ix, iy, tr.x, tr.y) < (blastR * 0.6) * (blastR * 0.6)) tr.burnt = true;
      }
    }
  }

  /* ---------- update ---------- */
  FX.update = function (state, dt) {
    // smokes
    if (state.smokes) {
      for (let i = state.smokes.length - 1; i >= 0; i--) {
        const s = state.smokes[i];
        s.age += dt;
        s.emitT -= dt;
        if (s.age >= s.dur) { state.smokes.splice(i, 1); continue; }
        if (s.emitT <= 0) {
          s.emitT = 0.28;
          const a = Math.random() * Math.PI * 2, rr = Math.sqrt(Math.random()) * s.r * 0.72;
          addPart(state, { k: 'smoke', x: s.x + Math.cos(a) * rr, y: s.y + Math.sin(a) * rr * 0.8, z: rnd(2, 8), vx: rnd(-4, 4), vy: rnd(-3, 3), vz: rnd(2, 6), r0: 12, r1: rnd(24, 34), life: rnd(1.4, 2.2), age: 0, tone: 1 });
        }
      }
    }
    // drones
    if (state.drones) {
      for (let i = state.drones.length - 1; i >= 0; i--) {
        const d = state.drones[i];
        d.age += dt;
        if (d.age >= d.dur) { state.drones.splice(i, 1); continue; }
        d.orbitA += dt * 0.95;
        d.x = d.cx + Math.cos(d.orbitA) * 115;
        d.y = d.cy + Math.sin(d.orbitA) * 85;
        d.ang = d.orbitA + Math.PI / 2;
      }
    }
    // flares
    if (state.flares) {
      for (let i = state.flares.length - 1; i >= 0; i--) {
        state.flares[i].age += dt;
        if (state.flares[i].age >= state.flares[i].dur) state.flares.splice(i, 1);
      }
    }

    const projs = state.projs;
    for (let i = projs.length - 1; i >= 0; i--) {
      const p = projs[i];
      if (p.k === 'barrage') {
        p.delay -= dt;
        if (p.delay <= 0) {
          const u = p.from;
          const sx = u.dead ? p.x0 : u.x - Math.cos(u.ang) * 6 + rnd(-2, 2);
          const sy = u.dead ? p.y0 : u.y - Math.sin(u.ang) * 6 + rnd(-2, 2);
          projs[i] = {
            k: 'rocket', team: p.team, from: u, x0: sx, y0: sy, z0: 16, x1: p.x1, y1: p.y1, z1: 2,
            t: 0, dur: p.dur, arc: p.arc, dmg: p.dmg, splash: p.splash, radius: p.radius, bldgDmg: p.bldgDmg, trailT: 0,
          };
          if (!u.dead) u.flashT = Math.max(u.flashT, 0.12);
          addPart(state, { k: 'smoke', x: sx, y: sy, z: 15, vx: rnd(-8, 8), vy: rnd(-8, 8), vz: 8, r0: 5, r1: 18, life: 1.0, age: 0, tone: 1 });
          if (FL.Game) FL.Game.sfxAt('rocket', sx, sy, 0.6);
        }
        continue;
      }
      if (p.k === 'arty_wait') {
        p.delay -= dt;
        if (p.delay <= 0) {
          projs[i] = {
            k: 'arty', team: p.team, from: null, x0: p.x0, y0: p.y0, z0: p.z0, x1: p.x1, y1: p.y1, z1: 0,
            t: 0, dur: p.dur, arc: p.arc, dmg: p.dmg, splash: p.splash, radius: p.radius, bldgDmg: p.bldgDmg, trailT: 0,
          };
        }
        continue;
      }
      p.t += dt;
      p.trailT -= dt;

      // wire-guided ATGM tracks moving target
      if (p.k === 'atgm' && p.targetId && p.t < p.dur * 0.9) {
        const tgt = state.units.find(o => o.id === p.targetId && !o.dead);
        if (tgt) {
          p.x1 = U.lerp(p.x1, tgt.x, Math.min(1, dt * 6));
          p.y1 = U.lerp(p.y1, tgt.y, Math.min(1, dt * 6));
        }
      }

      if (p.k === 'bullet' || p.k === 'sniper' || p.k === 'autocannon') {
        if (p.t >= p.dur) {
          const blk = findBlockingBuilding(p.x0, p.y0, p.x1, p.y1, p.from, p.targetBld ? { _isBuilding: true, b: p.targetBld } : state.units.find(o => o.id === p.targetId));
          if (blk) {
            if (FL.Game && FL.Game.damageBuilding) FL.Game.damageBuilding(state, blk.b, p.dmg * 0.55, { x: blk.x, y: blk.y, from: p.from });
            addPart(state, { k: 'debris', x: blk.x, y: blk.y, z: 8, vx: rnd(-12, 12), vy: rnd(-10, 10), vz: rnd(12, 26), life: 0.4, age: 0, r: 1.4 });
          } else if (p.targetBld && !p.targetBld.destroyed) {
            if (FL.Game && FL.Game.damageBuilding) FL.Game.damageBuilding(state, p.targetBld, p.dmg, { x: p.x1, y: p.y1, from: p.from });
          } else if (p.targetBr && !p.targetBr.destroyed) {
            if (FL.Game && FL.Game.damageBridge) FL.Game.damageBridge(state, p.targetBr, p.dmg * 0.4);
          } else {
            const tgt = state.units.find(o => o.id === p.targetId && !o.dead);
            if (tgt && Math.hypot(tgt.x - p.x1, tgt.y - p.y1) < 34) {
              const smokeMiss = (FX.inSmoke(state, p.x0, p.y0) || FX.inSmoke(state, tgt.x, tgt.y)) && Math.random() < 0.72;
              if (!smokeMiss) {
                FL.Units.damage(state, tgt, p.dmg, { kind: p.k, team: p.team, from: p.from });
                if (Math.random() < 0.5) addPart(state, { k: 'snow', x: p.x1, y: p.y1, z: p.z1, vx: rnd(-15, 15), vy: rnd(-10, 10), vz: rnd(5, 18), r0: 1.5, r1: 4, life: 0.3, age: 0, tone: 0, grav: 50 });
              } else {
                addPart(state, { k: 'snow', x: p.x1 + rnd(-8, 8), y: p.y1 + rnd(-8, 8), z: 1, vx: rnd(-10, 10), vy: rnd(-8, 8), vz: rnd(6, 16), r0: 1.5, r1: 4, life: 0.35, age: 0, tone: 1, grav: 40 });
              }
            } else {
              addPart(state, { k: 'snow', x: p.x1, y: p.y1, z: 1, vx: rnd(-10, 10), vy: rnd(-8, 8), vz: rnd(6, 16), r0: 1.5, r1: 4, life: 0.35, age: 0, tone: 1, grav: 40 });
            }
          }
          projs.splice(i, 1);
        }
        continue;
      }

      if (p.k === 'atrocket' || p.k === 'atgm' || p.k === 'rocket' || p.k === 'arty') {
        if (p.trailT <= 0) {
          p.trailT = p.k === 'arty' ? 0.022 : 0.028;
          const s = U.clamp(p.t / p.dur, 0, 1);
          const x = p.x0 + (p.x1 - p.x0) * s, y = p.y0 + (p.y1 - p.y0) * s;
          const z = p.z0 + (p.z1 - p.z0) * s + p.arc * 4 * s * (1 - s);
          addPart(state, { k: 'smoke', x, y, z, vx: rnd(-2, 2), vy: rnd(-2, 2), vz: rnd(2, 6), r0: p.k === 'rocket' ? 2.6 : 1.8, r1: p.k === 'rocket' ? 10 : 6, life: p.k === 'rocket' ? 0.75 : 0.45, age: 0, tone: 1 });
          if (p.k === 'rocket' || p.k === 'atgm') addPart(state, { k: 'fire', x, y, z: z - 1, vx: 0, vy: 0, vz: 0, r0: 2.6, r1: 1, life: 0.12, age: 0 });
        }
      }

      // mid-flight building interception for low-arc direct shells/ATGM/AT-rockets
      if ((p.k === 'shell' || p.k === 'atgm' || p.k === 'atrocket') && p.t > p.dur * 0.12 && p.t < p.dur * 0.96) {
        const s = p.t / p.dur;
        const cx = p.x0 + (p.x1 - p.x0) * s, cy = p.y0 + (p.y1 - p.y0) * s;
        let hitB = null;
        for (const b of W.BUILDINGS) {
          if (!b.solid || b.destroyed || p.targetBld === b) continue;
          if (p.from && U.dist2(p.from.x, p.from.y, b.x, b.y) < (b.bsR + 6) * (b.bsR + 6)) continue;
          const tgt = p.targetId ? state.units.find(o => o.id === p.targetId) : null;
          if (tgt && U.dist2(tgt.x, tgt.y, b.x, b.y) < (b.bsR + 4) * (b.bsR + 4)) continue;
          if (W.pointInBuilding(b, cx, cy, 1)) { hitB = b; break; }
        }
        if (hitB) {
          applyBlast(state, p, cx, cy, hitB);
          projs.splice(i, 1);
          continue;
        }
      }

      if (p.t >= p.dur) {
        applyBlast(state, p, p.x1, p.y1, false);
        projs.splice(i, 1);
      }
    }

    // particles
    const parts = state.parts;
    for (let i = parts.length - 1; i >= 0; i--) {
      const q = parts[i];
      q.age += dt;
      if (q.age >= q.life) { parts.splice(i, 1); continue; }
      q.x += (q.vx || 0) * dt; q.y += (q.vy || 0) * dt;
      if (q.k === 'debris') { q.vz -= 260 * dt; }
      else if (q.grav) { q.vz -= q.grav * dt; }
      else if (q.k === 'smoke') { q.vx *= (1 - 0.8 * dt); q.vy *= (1 - 0.8 * dt); }
      q.z += (q.vz || 0) * dt;
      if (q.z < 0.3) { q.z = 0.3; if (q.grav || q.k === 'debris') { q.vz = 0; q.vx *= 0.6; q.vy *= 0.6; } else if (q.k === 'smoke') q.vz = 0; }
    }

    // decals aging
    const decs = state.decals;
    for (let i = decs.length - 1; i >= 0; i--) {
      const d = decs[i];
      if (d.k === 'foot' || d.k === 'track') {
        d.a -= dt * 0.006;
        if (d.a <= 0.02) { decs.splice(i, 1); }
      } else if (d.k === 'scorch' && d.life !== undefined) {
        d.life -= dt; d.a *= (1 - 0.02 * dt);
        if (d.life <= 0) decs.splice(i, 1);
      }
    }

    // burning wrecks & destroyed buildings smoke
    for (const w of state.wrecks) {
      w.age += dt;
      w.smokeT -= dt;
      if (w.age < 38 && w.smokeT <= 0) {
        w.smokeT = w.age < 9 ? 0.24 : 0.65;
        addPart(state, { k: 'smoke', x: w.x + rnd(-5, 5), y: w.y + rnd(-4, 4), z: 8, vx: rnd(-3, 5), vy: rnd(-4, 2), vz: rnd(12, 20), r0: 4, r1: rnd(14, 22), life: rnd(1.6, 2.6), age: 0, tone: 0 });
      }
    }
    for (const b of W.BUILDINGS) {
      if (b.hitT > 0) b.hitT = Math.max(0, b.hitT - dt);
      if (b.destroyed && b.burnT > 0) {
        b.burnT -= dt;
        if (Math.random() < dt * 2.2) {
          addPart(state, { k: 'smoke', x: b.x + rnd(-10, 10), y: b.y + rnd(-8, 8), z: 6, vx: rnd(-3, 4), vy: rnd(-3, 2), vz: rnd(10, 18), r0: 5, r1: rnd(16, 24), life: rnd(1.5, 2.4), age: 0, tone: 0 });
        }
      }
    }

    // supply ground smoke
    const sp = state.supply;
    if (sp && sp.phase === 'landed') {
      sp.smokeT = (sp.smokeT || 0) - dt;
      if (sp.smokeT <= 0) {
        sp.smokeT = 0.3;
        addPart(state, { k: 'smoke', x: sp.x + rnd(-6, 6), y: sp.y + rnd(-5, 5), z: 4, vx: rnd(-4, 4), vy: rnd(-4, 2), vz: rnd(10, 18), r0: 3.5, r1: rnd(14, 20), life: rnd(1.5, 2.3), age: 0, tone: 2 });
      }
    }
  };

  /* ---------- drawing ---------- */
  FX.drawDecals = function (ctx, proj, px, state) {
    const decs = state.decals;
    if (!decs.length) return;
    ctx.lineCap = 'round';
    for (const d of decs) {
      if (d.k === 'track') {
        const a = proj(d.x0, d.y0, 0), b = proj(d.x1, d.y1, 0);
        ctx.strokeStyle = 'rgba(96,110,124,' + d.a * 0.75 + ')';
        ctx.lineWidth = Math.max(1, 2.6 * px);
        ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
      } else if (d.k === 'foot') {
        const a = proj(d.x, d.y, 0);
        ctx.fillStyle = 'rgba(118,134,150,' + d.a + ')';
        ctx.beginPath(); ctx.ellipse(a[0], a[1], Math.max(0.6, 1.5 * px), Math.max(0.4, 1.5 * px * TILT), 0, 0, Math.PI * 2); ctx.fill();
      } else if (d.k === 'scorch') {
        const a = proj(d.x, d.y, 0);
        const rx = d.r * px, ry = d.r * px * TILT;
        const grd = ctx.createRadialGradient(a[0], a[1], rx * 0.15, a[0], a[1], rx);
        grd.addColorStop(0, 'rgba(42,42,44,' + d.a + ')');
        grd.addColorStop(0.65, 'rgba(60,58,56,' + d.a * 0.7 + ')');
        grd.addColorStop(1, 'rgba(70,66,60,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.ellipse(a[0], a[1], rx, ry, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  function lerpPos(p, s) {
    return {
      x: p.x0 + (p.x1 - p.x0) * s,
      y: p.y0 + (p.y1 - p.y0) * s,
      z: p.z0 + (p.z1 - p.z0) * s + (p.arc || 0) * 4 * s * (1 - s),
    };
  }

  FX.drawProjectiles = function (ctx, proj, px, state) {
    for (const p of state.projs) {
      if (p.k === 'barrage' || p.k === 'arty_wait') continue;
      const s = U.clamp(p.t / p.dur, 0, 1);
      if (p.k === 'bullet' || p.k === 'sniper' || p.k === 'autocannon') {
        const a = lerpPos(p, Math.max(0, s - (p.k === 'sniper' ? 0.5 : 0.32))), b = lerpPos(p, s);
        const A = proj(a.x, a.y, a.z), B = proj(b.x, b.y, b.z);
        ctx.strokeStyle = p.k === 'sniper' ? 'rgba(180,248,255,0.95)' : p.k === 'autocannon' ? 'rgba(255,216,120,0.95)' : 'rgba(255,236,170,0.92)';
        ctx.lineWidth = Math.max(1.1, (p.k === 'autocannon' ? 2.2 : p.k === 'sniper' ? 1.9 : 1.7) * px);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
      } else if (p.k === 'shell' || p.k === 'arty') {
        const a = lerpPos(p, Math.max(0, s - 0.18)), b = lerpPos(p, s);
        const A = proj(a.x, a.y, a.z), B = proj(b.x, b.y, b.z);
        ctx.strokeStyle = p.k === 'arty' ? 'rgba(255,190,100,0.88)' : 'rgba(255,214,130,0.75)';
        ctx.lineWidth = Math.max(1.2, (p.k === 'arty' ? 3.0 : 2.1) * px);
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
        ctx.fillStyle = '#fff3cf';
        ctx.beginPath(); ctx.arc(B[0], B[1], Math.max(1.4, (p.k === 'arty' ? 3.0 : 2.2) * px), 0, Math.PI * 2); ctx.fill();
      } else {
        const a = lerpPos(p, Math.max(0, s - 0.05)), b = lerpPos(p, s);
        const A = proj(a.x, a.y, a.z), B = proj(b.x, b.y, b.z);
        const big = p.k === 'rocket' || p.k === 'atgm';
        ctx.strokeStyle = p.k === 'atgm' ? '#c8d6a8' : big ? '#2f3631' : '#3a4038';
        ctx.lineWidth = Math.max(2, (p.k === 'rocket' ? 3.6 : p.k === 'atgm' ? 2.8 : 2.4) * px);
        ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.stroke();
        const grd = ctx.createRadialGradient(A[0], A[1], 0, A[0], A[1], (big ? 11 : 7) * px);
        grd.addColorStop(0, 'rgba(255,250,220,0.95)');
        grd.addColorStop(0.4, 'rgba(255,176,72,0.85)');
        grd.addColorStop(1, 'rgba(255,120,30,0)');
        ctx.fillStyle = grd;
        ctx.beginPath(); ctx.arc(A[0], A[1], (big ? 11 : 7) * px, 0, Math.PI * 2); ctx.fill();
      }
    }
  };

  FX.drawParts = function (ctx, proj, px, state) {
    const parts = state.parts;
    for (let i = 0; i < parts.length; i++) {
      const q = parts[i];
      const f = q.age / q.life;
      const a = proj(q.x, q.y, q.z);
      const sx = a[0], sy = a[1];
      if (q.k === 'smoke') {
        const r = (q.r0 + (q.r1 - q.r0) * Math.sqrt(f)) * px;
        if (r < 0.4) continue;
        const al = (1 - f) * 0.5;
        let col;
        if (q.tone === 2) col = '110,190,112';
        else if (q.tone === 3) col = '235,98,74';
        else if (q.tone === 0) col = Math.round(52 + 60 * f) + ',' + Math.round(58 + 62 * f) + ',' + Math.round(64 + 64 * f);
        else col = Math.round(150 + 60 * f) + ',' + Math.round(160 + 60 * f) + ',' + Math.round(170 + 58 * f);
        ctx.fillStyle = 'rgba(' + col + ',' + al.toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2); ctx.fill();
      } else if (q.k === 'snow') {
        const r = (q.r0 + (q.r1 - q.r0) * f) * px;
        ctx.fillStyle = 'rgba(243,248,252,' + ((1 - f) * 0.62).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.4, r), 0, Math.PI * 2); ctx.fill();
      } else if (q.k === 'fire') {
        const r = (q.r0 + (q.r1 - q.r0) * f) * px;
        if (f < 0.45) {
          ctx.fillStyle = 'rgba(255,240,196,' + ((1 - f) * 0.95).toFixed(3) + ')';
          ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, r * 0.62), 0, Math.PI * 2); ctx.fill();
        }
        ctx.fillStyle = 'rgba(255,' + Math.round(150 - f * 60) + ',60,' + ((1 - f) * 0.8).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, r), 0, Math.PI * 2); ctx.fill();
      } else if (q.k === 'flash') {
        const r = q.r * px * (1 - f * 0.55);
        ctx.fillStyle = 'rgba(255,' + (q.warm ? '190,110' : '214,150') + ',' + ((1 - f) * 0.75).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.8, r), 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,250,232,' + ((1 - f) * 0.95).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, Math.max(0.5, r * 0.48), 0, Math.PI * 2); ctx.fill();
      } else if (q.k === 'debris') {
        const r = Math.max(0.7, (q.r || 1.2) * px);
        ctx.fillStyle = 'rgba(46,48,46,' + ((1 - f) * 0.9).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      } else if (q.k === 'spark') {
        const r = Math.max(0.5, (q.r0 + (q.r1 - q.r0) * f) * px);
        ctx.fillStyle = 'rgba(' + (q.col || '255,220,100') + ',' + ((1 - f) * 0.9).toFixed(3) + ')';
        ctx.beginPath(); ctx.arc(sx, sy, r, 0, Math.PI * 2); ctx.fill();
      }
    }
  };
})();
