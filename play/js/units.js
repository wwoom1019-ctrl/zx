/* SECTOR ZERO — 6 unit classes, veterancy, cover, stealth, movement, combat, structure attacks */
window.FL = window.FL || {};
(function () {
  const U = FL.U, W = FL.World;

  const DEFS = FL.DEFS = {
    infantry: {
      type: 'infantry', nameKey: 'u_infantry', shortKey: 'u_infantry_short', cost: 15, tickets: 2,
      hp: 115, speed: 47, radius: 11, range: 146, sight: 185, turn: 8, capW: 1.5, armor: 0, icon: 'inf',
      hpBarH: 24,
    },
    sniper: {
      type: 'sniper', nameKey: 'u_sniper', shortKey: 'u_sniper_short', cost: 24, tickets: 4,
      hp: 76, speed: 44, radius: 9, range: 295, sight: 260, turn: 8, capW: 0.8, armor: 0, icon: 'sniper',
      hpBarH: 23, stealth: true,
    },
    atgm: {
      type: 'atgm', nameKey: 'u_atgm', shortKey: 'u_atgm_short', cost: 30, tickets: 5,
      hp: 88, speed: 41, radius: 10, range: 265, sight: 225, turn: 6.5, capW: 1.0, armor: 0, icon: 'atgm',
      hpBarH: 24,
    },
    recon: {
      type: 'recon', nameKey: 'u_recon', shortKey: 'u_recon_short', cost: 22, tickets: 4,
      hp: 155, speed: 72, radius: 15, range: 165, sight: 365, turn: 3.4, capW: 1.3, armor: 0, icon: 'recon',
      hpBarH: 28, spotter: true,
    },
    tank: {
      type: 'tank', nameKey: 'u_tank', shortKey: 'u_tank_short', cost: 45, tickets: 8,
      hp: 330, speed: 34, radius: 20, range: 238, sight: 270, turn: 2.0, capW: 1.2, armor: 0, icon: 'tank',
      hpBarH: 34,
    },
    mlrs: {
      type: 'mlrs', nameKey: 'u_mlrs', shortKey: 'u_mlrs_short', cost: 55, tickets: 10,
      hp: 155, speed: 32, radius: 20, range: 0, sight: 160, turn: 1.8, capW: 0.8, armor: 0, icon: 'arty',
      hpBarH: 36, barrageCd: 28, barrageRange: 560,
    },
  };
  FL.UNIT_ORDER = ['infantry', 'sniper', 'atgm', 'recon', 'tank', 'mlrs'];

  const SQUAD_OFF = [[0, 0], [-9.5, -6.5], [-9.5, 6.5], [-18, -8.5], [-11.5, 10], [-23, 0]];
  const SNIPER_OFF = [[3, -2], [-6, 4]];
  const ATGM_OFF = [[-2, -2.5], [-8.5, 3.5]];
  FL.SQUAD_OFF = SQUAD_OFF;

  const XP_REQ = [0, 2, 5, 9];
  const Units = FL.Units = {};

  Units.isFoot = function (type) { return type === 'infantry' || type === 'sniper' || type === 'atgm'; };

  Units.effCost = function (state, type) {
    const def = DEFS[type];
    if (!def) return 999;
    const u = state && state.upgrades && state.upgrades.p;
    return u && u.logistics ? Math.round(def.cost * 0.85) : def.cost;
  };

  Units.effStats = function (state, u) {
    const upg = (state && state.upgrades && state.upgrades[u.team]) || {};
    const vet = u.vet || 0;
    const bliz = (state && state.blizzard && state.blizzard.intensity) || 0;
    const night = (state && state.nightAmt) || 0;
    const isFoot = Units.isFoot(u.type);
    const dmgMult = (1 + vet * 0.11) * (upg.ammo ? 1.2 : 1);
    const rangeMult = upg.ammo ? 1.1 : 1;
    const speedMult = (1 + vet * 0.06) * (upg.engines ? 1.18 : 1) * (isFoot ? (1 - bliz * 0.10) : 1);
    const reloadMult = (1 - vet * 0.06) * (upg.engines ? 0.88 : 1);
    const sightMult = u.type === 'recon' ? (1 - bliz * 0.08) : (1 - bliz * 0.28 - night * 0.14);
    const armorMult = upg.armor ? 0.82 : 1;
    return { dmgMult, rangeMult, speedMult, reloadMult, sightMult: Math.max(0.55, sightMult), armorMult };
  };

  Units.spawn = function (state, type, team, x, y, opts) {
    opts = opts || {};
    const def = DEFS[type];
    const ang = opts.ang === undefined ? -Math.PI / 2 : opts.ang;
    const upg = (state && state.upgrades && state.upgrades[team]) || {};
    const maxHp = Math.round(def.hp * (upg.armor ? 1.22 : 1));
    const squad = type === 'infantry' ? SQUAD_OFF.map(o => [o[0], o[1]])
      : type === 'sniper' ? SNIPER_OFF.map(o => [o[0], o[1]])
      : type === 'atgm' ? ATGM_OFF.map(o => [o[0], o[1]]) : null;
    const u = {
      id: state.nextId++, type, team, def,
      x, y, x0: x, y0: y, ang, turretAng: ang, vx: 0, vy: 0,
      hp: maxHp, maxHp,
      order: opts.order || null, target: null, thinkT: Math.random() * 0.12,
      reload: type === 'tank' ? 0.6 + Math.random() * 0.9 : type === 'atgm' ? 1.0 + Math.random() * 0.6 : type === 'sniper' ? 0.7 + Math.random() * 0.5 : 0,
      volleyT: 0.2 + Math.random() * 0.4, rocketT: 1.6 + Math.random() * 1.4,
      barrageCd: type === 'mlrs' ? 4 : 0,
      flashT: 0, volleyFlashT: 0, hitT: 0, dead: false,
      dustT: 0, trackT: 0, stuckT: 0,
      seed: Math.floor(Math.random() * 1e9),
      squad, ai: null, lastHitT: -99, spawnedAt: state.time,
      xp: 0, vet: 0, kills: 0, snowCoat: 0, inCover: null, coverT: Math.random() * 0.2,
      cloaked: !!def.stealth, revealT: 0,
    };
    if (type === 'mlrs') u.loaded = true;
    state.units.push(u);
    return u;
  };

  Units.grantXP = function (state, u, amount) {
    if (!u || u.dead) return;
    u.xp = (u.xp || 0) + amount;
    let nv = u.vet || 0;
    while (nv < 3 && u.xp >= XP_REQ[nv + 1]) {
      nv++;
      u.vet = nv;
      const prevMax = u.maxHp;
      u.maxHp = Math.round(prevMax * 1.09);
      u.hp = Math.min(u.maxHp, u.hp + Math.round(u.maxHp * 0.22));
      if (state.stats) state.stats.maxVet = Math.max(state.stats.maxVet || 0, nv);
      if (FL.FX && FL.FX.vetBurst) FL.FX.vetBurst(state, u);
      if (u.team === 'p' && FL.Game) FL.Game.sfxAt('star', u.x, u.y, 0.8);
    }
  };

  Units.countTeam = function (state, team) {
    let n = 0;
    for (const u of state.units) if (!u.dead && u.team === team) n++;
    return n;
  };

  function routeBridge(u, tx, ty) {
    const br = W.pathBridge ? W.pathBridge(u.x, u.y, tx, ty) : null;
    if (!br) return null;
    if (Math.hypot(u.x - br.x, u.y - br.y) < 24) return null;
    return br;
  }
  Units.routeMove = function (u, tx, ty, extra) {
    const br = routeBridge(u, tx, ty);
    const o = { type: 'move' };
    if (extra) Object.assign(o, extra);
    if (br) { o.x = br.x; o.y = br.y; o.next = { x: tx, y: ty }; }
    else { o.x = tx; o.y = ty; }
    return o;
  };

  Units.issueMove = function (state, units, x, y) {
    let idx = 0;
    const list = units.filter(u => !u.dead);
    const n = list.length;
    for (const u of list) {
      let tx = x, ty = y;
      if (n > 1) {
        const ring = Math.floor((idx + 1) / 2);
        const a = idx * 2.4;
        const off = ring * 26;
        tx = x + Math.cos(a) * off; ty = y + Math.sin(a) * off * 0.8;
        if (W.isBlocked(tx, ty, u.def.radius + 2)) { tx = x; ty = y; }
      }
      u.order = Units.routeMove(u, tx, ty);
      u.target = null; u.stuckT = 0;
      idx++;
    }
  };

  Units.issueAttack = function (state, units, target) {
    if (!target || target.dead) return;
    for (const u of units) {
      if (u.dead) continue;
      if (u.type === 'mlrs') {
        const d = U.dist(u.x, u.y, target.x, target.y);
        if (d > u.def.barrageRange * 0.82) {
          const f = (u.def.barrageRange * 0.74) / d;
          u.order = Units.routeMove(u, target.x + (u.x - target.x) * f, target.y + (u.y - target.y) * f);
        } else if (u.order && u.order.type === 'move') u.order = null;
        continue;
      }
      const br = routeBridge(u, target.x, target.y);
      if (br) u.order = { type: 'move', x: br.x, y: br.y, next: { x: target.x, y: target.y }, thenAttack: target.id };
      else u.order = { type: 'attack', targetId: target.id };
      u.target = target; u.stuckT = 0;
    }
  };

  Units.issueAttackBuilding = function (state, units, b) {
    if (!b || b.destroyed) return;
    for (const u of units) {
      if (u.dead || u.type === 'mlrs') continue;
      const br = routeBridge(u, b.x, b.y);
      if (br) u.order = { type: 'move', x: br.x, y: br.y, next: { x: b.x, y: b.y }, thenAttackBld: b.id };
      else u.order = { type: 'attackBld', bldId: b.id };
      u.target = null; u.stuckT = 0;
    }
  };

  Units.issueAttackBridge = function (state, units, brObj) {
    if (!brObj || brObj.destroyed) return;
    for (const u of units) {
      if (u.dead || u.type === 'mlrs') continue;
      u.order = { type: 'attackBr', brId: brObj.id };
      u.target = null; u.stuckT = 0;
    }
  };

  Units.fireBarrage = function (state, u, tx, ty) {
    const def = u.def;
    if (u.dead || u.type !== 'mlrs') return { ok: false, reason: 'type' };
    if (u.barrageCd > 0) return { ok: false, reason: 'cooldown', left: u.barrageCd };
    const es = Units.effStats(state, u);
    const maxR = def.barrageRange * es.rangeMult;
    const d = Math.hypot(tx - u.x, ty - u.y);
    if (d > maxR) return { ok: false, reason: 'range' };
    u.barrageCd = def.barrageCd * es.reloadMult;
    u.flashT = 0.4;
    u.volleyFlashT = 0.3;
    if (u.order && u.order.type === 'move') u.order = null;
    FL.FX.fireBarrage(state, u, tx, ty, { dmgMult: es.dmgMult });
    return { ok: true };
  };

  Units.isSpotted = function (state, target, viewerTeam) {
    if (!target.cloaked) return true;
    if (target.revealT > 0) return true;
    if (FL.FX && FL.FX.inDroneRange(state, viewerTeam, target.x, target.y)) return true;
    for (const o of state.units) {
      if (o.dead || o.team !== viewerTeam) continue;
      const r = o.type === 'recon' ? 215 : 95;
      if (U.dist2(o.x, o.y, target.x, target.y) <= r * r) return true;
    }
    return false;
  };

  Units.findEnemyNear = function (state, team, x, y, maxD, prefType) {
    let best = null, bestScore = -1e9;
    const maxD2 = maxD * maxD;
    for (const o of state.units) {
      if (o.dead || o.team === team) continue;
      const d2 = U.dist2(x, y, o.x, o.y);
      if (d2 >= maxD2) continue;
      if (o.cloaked && !Units.isSpotted(state, o, team)) continue;
      const d = Math.sqrt(d2);
      let score = -d;
      if (prefType === 'atgm' && (o.type === 'tank' || o.type === 'recon' || o.type === 'mlrs')) score += 160;
      else if (prefType === 'sniper' && Units.isFoot(o.type)) score += 140;
      else if (prefType === 'tank' && (o.type === 'tank' || o.type === 'mlrs')) score += 60;
      if (score > bestScore) { bestScore = score; best = o; }
    }
    return best;
  };

  Units.damage = function (state, target, amount, opts) {
    if (!target || target.dead) return;
    opts = opts || {};
    let dmg = amount;
    const es = Units.effStats(state, target);
    dmg *= es.armorMult;
    // armor modifiers
    if (target.type === 'tank') {
      if (opts.kind === 'bullet' || opts.kind === 'sniper') dmg *= 0.22;
      else if (opts.kind === 'autocannon') dmg *= 0.34;
      else if (opts.kind === 'frag') dmg *= 0.55;
      else if (opts.kind === 'atgm') dmg *= 1.25;
    } else if (target.type === 'recon') {
      if (opts.kind === 'bullet') dmg *= 0.45;
      else if (opts.kind === 'sniper') dmg *= 0.38;
      else if (opts.kind === 'atgm') dmg *= 1.15;
    } else if (target.type === 'mlrs') {
      if (opts.kind === 'bullet') dmg *= 0.55;
      else if (opts.kind === 'sniper') dmg *= 0.45;
    } else if (Units.isFoot(target.type)) {
      if (opts.kind === 'atgm') dmg *= 0.45;
      else if (opts.kind === 'sniper') dmg *= 1.15;
    }
    // cover reduction
    if (target.inCover && opts.kind !== 'arty') {
      dmg *= target.inCover.mult;
    }
    target.hp -= dmg;
    target.hitT = 0.16;
    target.lastHitT = state.time;
    if (opts.from && !opts.from.dead) target.lastAttacker = opts.from.id;
    if (target.hp <= 0) {
      target.hp = 0;
      Units.kill(state, target, opts);
    }
  };

  Units.kill = function (state, u, opts) {
    if (u.dead) return;
    u.dead = true;
    u.hp = 0;
    const def = u.def;
    FL.FX.death(state, u);
    opts = opts || {};
    if (opts.from && !opts.from.dead && opts.from.team !== u.team) {
      opts.from.kills = (opts.from.kills || 0) + 1;
      const xpGain = u.type === 'tank' ? 2.4 : u.type === 'mlrs' ? 2.0 : 1.2;
      Units.grantXP(state, opts.from, xpGain);
    }
    if (u.team === 'p') {
      state.tickets.p = Math.max(0, state.tickets.p - def.tickets);
      state.stats.losses++;
      state.stats.ticketsLost++;
    } else {
      state.tickets.e = Math.max(0, state.tickets.e - def.tickets);
      state.stats.kills++;
      state.stats.ticketsDealt += def.tickets;
    }
    state.selected = state.selected.filter(x => x !== u);
    if (state.focus && state.focus === u) state.focus = null;
  };

  Units.update = function (state, dt) {
    const units = state.units;
    const bliz = (state.blizzard && state.blizzard.intensity) || 0;

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (u.dead) continue;
      const def = u.def;
      const es = Units.effStats(state, u);
      const wasX = u.x, wasY = u.y;

      if (u.reload > 0) u.reload -= dt;
      if (u.rocketT > 0) u.rocketT -= dt;
      if (u.barrageCd > 0) u.barrageCd = Math.max(0, u.barrageCd - dt);
      if (u.flashT > 0) u.flashT -= dt;
      if (u.volleyFlashT > 0) u.volleyFlashT -= dt;
      if (u.hitT > 0) u.hitT -= dt;
      if (u.revealT > 0) u.revealT = Math.max(0, u.revealT - dt);
      u.thinkT -= dt;
      u.coverT = (u.coverT || 0) - dt;

      if (u.coverT <= 0) {
        u.coverT = 0.22;
        u.inCover = W.getCover ? W.getCover(u.x, u.y, u.type) : null;
      }

      // resolve orders (attack unit, attack building, attack bridge, move)
      let order = u.order;
      let explicit = null, structTgt = null;
      if (order && order.type === 'attack') {
        explicit = units.find(o => o.id === order.targetId && !o.dead) || null;
        if (!explicit) { u.order = null; u.target = null; order = null; }
        else u.target = explicit;
      } else if (order && order.type === 'attackBld') {
        const b = W.BUILDINGS.find(x => x.id === order.bldId && !x.destroyed);
        if (!b || b.hqSafe) { u.order = null; order = null; }
        else structTgt = { x: b.x, y: b.y, vx: 0, vy: 0, radius: b.round || Math.max(b.w || 20, b.d || 20) * 0.45, _isBuilding: true, b };
      } else if (order && order.type === 'attackBr') {
        const br = W.BRIDGES.find(x => x.id === order.brId && !x.destroyed);
        if (!br) { u.order = null; order = null; }
        else structTgt = { x: br.x, y: br.y, vx: 0, vy: 0, radius: 28, _isBridge: true, br };
      } else if (order && order.type === 'move') {
        if (Math.hypot(order.x - u.x, order.y - u.y) < Math.max(9, def.radius * 0.45)) {
          if (order.next) {
            const nx = order.next.x, ny = order.next.y;
            const br = routeBridge(u, nx, ny);
            if (br && !(Math.hypot(u.x - br.x, u.y - br.y) < 30)) {
              u.order = { type: 'move', x: br.x, y: br.y, next: { x: nx, y: ny } };
              if (order.thenAttack) u.order.thenAttack = order.thenAttack;
              if (order.thenAttackBld) u.order.thenAttackBld = order.thenAttackBld;
            } else if (order.thenAttack) u.order = { type: 'attack', targetId: order.thenAttack };
            else if (order.thenAttackBld) u.order = { type: 'attackBld', bldId: order.thenAttackBld };
            else u.order = { type: 'move', x: nx, y: ny };
            order = u.order;
          } else if (order.thenAttack) {
            u.order = { type: 'attack', targetId: order.thenAttack };
            order = u.order;
          } else if (order.thenAttackBld) {
            u.order = { type: 'attackBld', bldId: order.thenAttackBld };
            order = u.order;
          } else {
            u.order = null; order = null;
          }
        }
      }
      if (!order && u.target && u.target.dead) u.target = null;

      const effRange = def.range * es.rangeMult;
      if (u.thinkT <= 0 && effRange > 0) {
        u.thinkT = 0.14;
        if (!structTgt) {
          if (explicit) {
            if (explicit.cloaked && !Units.isSpotted(state, explicit, u.team)) { u.order = null; u.target = null; explicit = null; }
          } else if (u.target && !u.target.dead) {
            const d = Math.hypot(u.target.x - u.x, u.target.y - u.y);
            if (d > effRange + 14 || (u.target.cloaked && !Units.isSpotted(state, u.target, u.team))) u.target = null;
          }
          if (!u.target) u.target = Units.findEnemyNear(state, u.team, u.x, u.y, effRange + 4, u.type);
        }
      }

      // movement
      let mvx = 0, mvy = 0, wantMove = false;
      const tgt = structTgt || (u.target && !u.target.dead ? u.target : null);
      if (structTgt) {
        const d = Math.hypot(structTgt.x - u.x, structTgt.y - u.y) - structTgt.radius;
        if (d > effRange * 0.8) { mvx = structTgt.x - u.x; mvy = structTgt.y - u.y; wantMove = true; }
      } else if (explicit && explicit === tgt) {
        const d = Math.hypot(explicit.x - u.x, explicit.y - u.y);
        const stopAt = Units.isFoot(def.type) ? effRange * 0.82 : effRange * 0.8;
        if (d > stopAt) { mvx = explicit.x - u.x; mvy = explicit.y - u.y; wantMove = true; }
      } else if (order && order.type === 'move') {
        mvx = order.x - u.x; mvy = order.y - u.y; wantMove = true;
      }

      u.vx = 0; u.vy = 0;
      let moving = false;
      if (wantMove) {
        const L = Math.hypot(mvx, mvy) || 1;
        const dx = mvx / L, dy = mvy / L;
        const wantAng = Math.atan2(dy, dx);
        const da = U.angDiff(u.ang, wantAng);
        u.ang += U.clamp(da, -def.turn * dt, def.turn * dt);
        const align = Math.max(0, Math.cos(U.angDiff(u.ang, wantAng)));
        let sp = def.speed * es.speedMult * (0.35 + 0.65 * align);
        if (W.onRoad(u.x, u.y)) sp *= 1.08; else sp *= 0.9;
        if (u.hitT > 0.08) sp *= 0.85;
        u.vx = Math.cos(u.ang) * sp; u.vy = Math.sin(u.ang) * sp;
        const nx = u.x + u.vx * dt, ny = u.y + u.vy * dt;
        const r = def.radius;
        if (!W.isBlocked(nx, ny, r)) { u.x = nx; u.y = ny; moving = true; }
        else if (!W.isBlocked(nx, u.y, r)) { u.x = nx; moving = true; u.vy = 0; }
        else if (!W.isBlocked(u.x, ny, r)) { u.y = ny; moving = true; u.vx = 0; }
        if (moving) {
          u.stuckT = 0;
          u.dustT -= dt; u.trackT -= dt;
          if (u.dustT <= 0) {
            u.dustT = Units.isFoot(u.type) ? 0.17 : 0.065;
            if (Units.isFoot(u.type)) {
              const sMax = Math.min(3, u.squad ? u.squad.length : 2);
              for (let s = 0; s < sMax; s++) {
                const off = u.squad[s], c = Math.cos(u.ang), si = Math.sin(u.ang);
                FL.FX.addFoot(state, u.x + c * off[0] - si * off[1], u.y + si * off[0] + c * off[1]);
              }
              if (Math.random() < 0.5) FL.FX.snowKick(state, u.x, u.y, -u.vx * 0.1, -u.vy * 0.1, false);
            } else {
              FL.FX.snowKick(state, u.x - u.vx * 0.04, u.y - u.vy * 0.04, -u.vx * 0.12, -u.vy * 0.12, u.type === 'tank');
            }
          }
          if (u.trackT <= 0 && !Units.isFoot(u.type)) {
            u.trackT = 0.085;
            FL.FX.addTrack(state, wasX, wasY, u.x, u.y, u.ang, u.type === 'tank' ? 15 : u.type === 'recon' ? 10 : 13);
          }
        } else {
          u.stuckT += dt;
          if (u.stuckT > 0.9) {
            if (u.order && u.order.type === 'move') {
              const side = Math.random() < 0.5 ? 1 : -1;
              const px = -Math.sin(u.ang) * 28 * side, py = Math.cos(u.ang) * 28 * side;
              const ox = u.order.x + px, oy = u.order.y + py;
              if (!W.isBlocked(ox, oy, r)) { u.order.x = ox; u.order.y = oy; }
              else u.order = null;
            }
            u.stuckT = 0;
          }
        }
      } else {
        u.stuckT = 0;
        if (tgt && effRange > 0) {
          const wantAng = Math.atan2(tgt.y - u.y, tgt.x - u.x);
          if (Units.isFoot(u.type)) u.ang += U.clamp(U.angDiff(u.ang, wantAng), -5 * dt, 5 * dt);
          else if (u.type === 'tank' || u.type === 'recon') u.ang += U.clamp(U.angDiff(u.ang, wantAng), -0.8 * dt, 0.8 * dt);
        }
      }
      u.moving = moving;

      // sniper camo & vehicle snow coat
      if (def.stealth) {
        u.cloaked = (!moving || !!u.inCover) && u.revealT <= 0;
      }
      if (!Units.isFoot(u.type)) {
        const rate = (moving ? -0.05 : 0.025) + bliz * 0.065;
        u.snowCoat = U.clamp((u.snowCoat || 0) + rate * dt, 0, 1);
      }

      // combat
      if (tgt && effRange > 0) {
        const dx = tgt.x - u.x, dy = tgt.y - u.y;
        const d = Math.hypot(dx, dy) || 1;
        const effD = structTgt ? Math.max(0, d - structTgt.radius) : d;

        if (u.type === 'tank') {
          const flight = Math.max(0.1, d / 540);
          const leadX = tgt.x + (tgt.vx || 0) * flight * 0.85, leadY = tgt.y + (tgt.vy || 0) * flight * 0.85;
          const aimAng = Math.atan2(leadY - u.y, leadX - u.x);
          u.turretAng += U.clamp(U.angDiff(u.turretAng, aimAng), -1.75 * dt, 1.75 * dt);
          if (effD < effRange + 8 && u.reload <= 0 && Math.abs(U.angDiff(u.turretAng, aimAng)) < 0.16) {
            u.reload = (2.65 + Math.random() * 0.25) * es.reloadMult;
            u.flashT = 0.15;
            const c = Math.cos(u.turretAng), s = Math.sin(u.turretAng);
            FL.FX.fireShell(state, u, u.x + c * 22, u.y + s * 22, tgt, 'tank', { dmgMult: es.dmgMult });
            FL.Game.sfxAt('cannon', u.x, u.y, 0.85);
            FL.Game.shakeAt(u.x, u.y, 0.5);
          }
        } else if (u.type === 'recon') {
          const aimAng = Math.atan2(dy, dx);
          u.turretAng += U.clamp(U.angDiff(u.turretAng, aimAng), -3.2 * dt, 3.2 * dt);
          if (effD < effRange + 8 && u.reload <= 0 && Math.abs(U.angDiff(u.turretAng, aimAng)) < 0.24) {
            u.reload = (0.42 + Math.random() * 0.08) * es.reloadMult;
            u.flashT = 0.1;
            const c = Math.cos(u.turretAng), s = Math.sin(u.turretAng);
            FL.FX.fireBullet(state, u, u.x + c * 12, u.y + s * 12, tgt, { kind: 'autocannon', dmgMult: es.dmgMult });
            FL.Game.sfxAt('autocannon', u.x, u.y, 0.65);
          }
        } else if (u.type === 'sniper') {
          if (effD < effRange + 8 && !moving && u.reload <= 0) {
            u.reload = (2.2 + Math.random() * 0.3) * es.reloadMult;
            u.flashT = 0.14;
            u.revealT = 3.0;
            u.cloaked = false;
            const c = Math.cos(u.ang), s = Math.sin(u.ang);
            FL.FX.fireBullet(state, u, u.x + c * 14, u.y + s * 14, tgt, { kind: 'sniper', dmgMult: es.dmgMult });
            FL.Game.sfxAt('sniper', u.x, u.y, 0.72);
          }
        } else if (u.type === 'atgm') {
          if (effD < effRange + 10 && !moving && u.reload <= 0) {
            u.reload = (3.4 + Math.random() * 0.35) * es.reloadMult;
            u.flashT = 0.22;
            const c = Math.cos(u.ang), s = Math.sin(u.ang);
            FL.FX.fireShell(state, u, u.x + c * 11, u.y + s * 11, tgt, 'atgm', { dmgMult: es.dmgMult });
            FL.Game.sfxAt('atgm', u.x, u.y, 0.7);
          }
        } else if (u.type === 'infantry') {
          if (effD < effRange + 12) {
            if (moving) {
              const aimAng = Math.atan2(dy, dx);
              u.ang += U.clamp(U.angDiff(u.ang, aimAng), -3.5 * dt, 3.5 * dt);
            }
            u.volleyT -= dt;
            const alive = Math.max(1, Math.min(6, Math.ceil(6 * (u.hp / u.maxHp))));
            if (u.volleyT <= 0) {
              u.volleyT = (0.55 + Math.random() * 0.08) * es.reloadMult;
              u.volleyFlashT = 0.13;
              const rifleCount = Math.min(4, alive);
              const c = Math.cos(u.ang), s = Math.sin(u.ang);
              for (let k = 0; k < rifleCount; k++) {
                const off = SQUAD_OFF[k];
                const sx = u.x + c * (off[0] + 9) - s * (off[1] + 1.4);
                const sy = u.y + s * (off[0] + 9) + c * (off[1] + 1.4);
                FL.FX.fireBullet(state, u, sx, sy, tgt, { kind: 'bullet', dmgMult: es.dmgMult });
              }
              FL.Game.sfxAt('rifle', u.x, u.y, 0.55);
              if (alive >= 5 && u.rocketT <= 0 && effD < 195) {
                u.rocketT = (3.8 + Math.random() * 0.5) * es.reloadMult;
                u.flashT = 0.18;
                const off = SQUAD_OFF[4];
                const sx = u.x + c * (off[0] + 9) - s * (off[1] + 1.6);
                const sy = u.y + s * (off[0] + 9) + c * (off[1] + 1.6);
                FL.FX.fireShell(state, u, sx, sy, tgt, 'atrocket', { dmgMult: es.dmgMult });
                FL.Game.sfxAt('rocket', u.x, u.y, 0.4);
              }
            }
          }
        }
      }
    }

    // soft separation
    for (let i = 0; i < units.length; i++) {
      const a = units[i]; if (a.dead) continue;
      for (let j = i + 1; j < units.length; j++) {
        const b = units[j]; if (b.dead) continue;
        const dx = b.x - a.x, dy = b.y - a.y;
        const minD = (a.def.radius + b.def.radius) * 0.78;
        const d2 = dx * dx + dy * dy;
        if (d2 > 0.001 && d2 < minD * minD) {
          const d = Math.sqrt(d2), push = (minD - d) * 0.5;
          const ux = dx / d, uy = dy / d;
          const ax = a.x - ux * push, ay = a.y - uy * push;
          const bx = b.x + ux * push, by = b.y + uy * push;
          if (!W.isBlocked(bx, by, b.def.radius)) { b.x = bx; b.y = by; }
          if (!W.isBlocked(ax, ay, a.def.radius)) { a.x = ax; a.y = ay; }
        }
      }
    }
  };
})();
