/* SECTOR ZERO — canvas renderer: terrain, dynamic bridges, destructible buildings, 6 units, night lighting, blizzard, tags, minimap */
window.FL = window.FL || {};
(function () {
  const U = FL.U, W = FL.World, M = FL.Models, Game = FL.Game, Units = FL.Units, G = FL.Gfx;
  const TILT = FL.TILT, ZS = FL.ZS, S = 2, CH = 512;
  const R = FL.Render = {};
  let cv, ctx, dpr = 1, Wc = 360, Hc = 640;
  let lightCv = null, lightCtx = null;
  let flakes = [];
  let fnt = '"Bahnschrift","DIN Alternate","Roboto Condensed","Arial Narrow","Segoe UI",Tahoma,sans-serif';

  R.init = function (canvas) {
    cv = canvas;
    ctx = cv.getContext('2d', { alpha: false });
    lightCv = document.createElement('canvas');
    lightCtx = lightCv.getContext('2d');
    R.resize();
    window.addEventListener('resize', () => R.resize());
    window.addEventListener('orientationchange', () => setTimeout(R.resize, 120));
    if (window.visualViewport) { try { window.visualViewport.addEventListener('resize', () => R.resize()); } catch (e) {} }
  };
  R.applyQuality = function () { R.resize(); };
  R.resize = function () {
    const q = Game.q ? Game.q() : null;
    dpr = Math.min(window.devicePixelRatio || 1, q ? q.dpr : 2.25);
    Wc = Math.max(240, window.innerWidth);
    Hc = Math.max(320, window.innerHeight);
    cv.width = Math.round(Wc * dpr);
    cv.height = Math.round(Hc * dpr);
    cv.style.width = Wc + 'px';
    cv.style.height = Hc + 'px';
    Game.view.w = Wc; Game.view.h = Hc; Game.view.dpr = dpr;
    Game.clampCam();
    if (lightCv) {
      const ls = (q && q.glow >= 1) ? 0.5 : 0.35;
      lightCv.width = Math.max(64, Math.round(Wc * ls));
      lightCv.height = Math.max(64, Math.round(Hc * ls));
    }
    const base = Math.round(Math.min(115, Math.max(38, Wc * Hc / 4600)));
    const n = Math.max(10, Math.round(base * (q ? q.snow : 1)));
    const rnd = U.rng(9911);
    flakes = [];
    for (let i = 0; i < n; i++) {
      flakes.push({
        x: rnd() * (Wc + 40), y: rnd() * (Hc + 40), r: 0.7 + rnd() * 1.8,
        sp: 24 + rnd() * 46, drift: 14 + rnd() * 26, ph: rnd() * 6.28, a: 0.25 + rnd() * 0.5,
      });
    }
  };

  function rrect(x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }
  function diamondPath(cx, cy, r) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - r); ctx.lineTo(cx + r, cy); ctx.lineTo(cx, cy + r); ctx.lineTo(cx - r, cy);
    ctx.closePath();
  }
  function monoFont(px, w) { return (w || 800) + ' ' + px + 'px ' + fnt; }

  const TEAM_COL = { p: '#c3e04a', e: '#ff6a55' };
  const OWN_COL = { p: '#c3e04a', e: '#ff6a55', n: '#e9eff4' };

  /* ================================================================ MAIN ================================================================ */
  R.draw = function (dt) {
    const st = Game.state;
    if (!st || !ctx) return;
    const cam = Game.cam;
    const tNow = performance.now() / 1000;
    let cx = cam.x, cy = cam.y, cz = cam.zoom;
    if (Game.mode === 'menu') {
      cx = cam.tx + Math.sin(tNow * 0.1) * 42;
      cy = cam.ty + Math.cos(tNow * 0.083) * 22;
      cz = cam.tzoom + Math.sin(tNow * 0.07) * 0.035;
    }
    let shx = 0, shy = 0;
    if (cam.shake > 0.3) {
      shx = (Math.random() * 2 - 1) * cam.shake;
      shy = (Math.random() * 2 - 1) * cam.shake * 0.7;
    }
    camOX = Wc / 2 - cx * cz + shx;
    camOY = Hc / 2 - cy * cz * TILT + shy;
    camZ = cz;
    const ox = camOX, oy = camOY, z = camZ, px = z;
    const proj = (x, y, zz) => [ox + x * z, oy + y * TILT * z - (zz || 0) * ZS * z];
    const C = { ox, oy, z, cx, cy, proj, st, t: st.time, tNow, W: Wc, H: Hc, dt: dt || 0 };

    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const Q = Game.q ? Game.q() : { glow: 1, smooth: 'high', snow: 1 };
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = Q.smooth || 'high';
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e6edf4';
    ctx.fillRect(0, 0, Wc, Hc);

    const hw = Wc / 2 / z, hh = Hc / 2 / (z * TILT);
    const vx0 = cx - hw, vx1 = cx + hw, vy0 = cy - hh, vy1 = cy + hh;
    C.vx0 = vx0; C.vx1 = vx1; C.vy0 = vy0; C.vy1 = vy1;

    /* ---------- terrain chunks ---------- */
    const c0 = Math.max(0, Math.floor(vx0 / CH) - 1), c1 = Math.min(Math.floor((W.MW - 1) / CH), Math.floor(vx1 / CH) + 1);
    const r0 = Math.max(0, Math.floor(vy0 / CH) - 1), r1 = Math.min(Math.floor((W.MH - 1) / CH), Math.floor(vy1 / CH) + 1);
    for (let r = r0; r <= r1; r++) {
      for (let c = c0; c <= c1; c++) {
        const chunk = W.getChunk(c, r);
        const dx = ox + c * CH * z, dy = oy + r * CH * TILT * z;
        const sx0 = Math.max(0, Math.floor(dx - 2)), sy0 = Math.max(0, Math.floor(dy - 2));
        const sx1 = Math.min(Wc, Math.ceil(ox + (c + 1) * CH * z + 2)), sy1 = Math.min(Hc, Math.ceil(oy + (r + 1) * CH * TILT * z + 2));
        if (sx1 <= sx0 || sy1 <= sy0) continue;
        ctx.drawImage(chunk, (sx0 - dx) / z * S, (sy0 - dy) / (TILT * z) * S, (sx1 - sx0) / z * S, (sy1 - sy0) / (TILT * z) * S, sx0, sy0, sx1 - sx0 + 0.6, sy1 - sy0 + 0.6);
      }
    }
    ctx.fillStyle = 'rgba(178,198,216,0.55)';
    const mapL = ox, mapT = oy, mapR = ox + W.MW * z, mapB = oy + W.MH * TILT * z;
    if (mapL > 0) ctx.fillRect(0, 0, Math.min(Wc, mapL), Hc);
    if (mapR < Wc) ctx.fillRect(Math.max(0, mapR), 0, Wc - Math.max(0, mapR), Hc);
    if (mapT > 0) ctx.fillRect(0, 0, Wc, Math.min(Hc, mapT));
    if (mapB < Hc) ctx.fillRect(0, Math.max(0, mapB), Wc, Hc - Math.max(0, mapB));

    /* ---------- bridges (dynamic destructible/repairable) ---------- */
    for (const br of W.BRIDGES) {
      if (br.x < vx0 - 90 || br.x > vx1 + 90 || br.y < vy0 - 70 || br.y > vy1 + 70) continue;
      M.drawBridge(ctx, proj, br, px);
    }

    /* ---------- ground decals & overlays ---------- */
    FL.FX.drawDecals(ctx, proj, px, st);
    drawGroundOverlays(C);

    /* ---------- gather depth-sorted world items ---------- */
    const items = [];
    for (const b of W.BUILDINGS) {
      if (b.x < vx0 - 90 || b.x > vx1 + 90 || b.y < vy0 - 40 || b.y > vy1 + 130) continue;
      const spr = W.getBuildingSprite(b);
      const jx = b.hitT > 0 ? Math.sin(tNow * 85) * 1.4 : 0;
      items.push({ y: b.destroyed ? b.y - 8 : b.y + (b.round ? 0 : 2), k: 'spr', spr, x: b.x + jx, y2: b.y });
    }
    for (const p of W.PROPS) {
      if (p.x < vx0 - 70 || p.x > vx1 + 70 || p.y < vy0 - 30 || p.y > vy1 + 80) continue;
      items.push({ y: p.y, k: 'spr', spr: p.spr, x: p.x, y2: p.y });
    }
    for (const t of W.TREES) {
      if (t.x < vx0 - 56 || t.x > vx1 + 56 || t.y < vy0 - 30 || t.y > vy1 + 90) continue;
      const spr = W.sprites.trees[t.kind + t.v];
      items.push({ y: t.y + 1, k: 'spr', spr, x: t.x, y2: t.y, sc: t.s || 1, burnt: t.burnt });
    }
    for (const r of W.ROCKS) {
      if (r.x < vx0 - 40 || r.x > vx1 + 40 || r.y < vy0 - 20 || r.y > vy1 + 60) continue;
      const spr = r.bush ? W.sprites.rocks['b' + r.v] : W.sprites.rocks['r' + r.v];
      items.push({ y: r.y, k: 'spr', spr, x: r.x, y2: r.y, sc: r.s || 1 });
    }
    for (const t of st.towns) {
      if (t.x < vx0 - 60 || t.x > vx1 + 80 || t.y < vy0 - 30 || t.y > vy1 + 100) continue;
      items.push({ y: t.y, k: 'townflag', t });
    }
    items.push({ y: W.HQ.p.flag.y, k: 'flag', x: W.HQ.p.flag.x, y2: W.HQ.p.flag.y, owner: 'p' });
    items.push({ y: W.HQ.e.flag.y, k: 'flag', x: W.HQ.e.flag.x, y2: W.HQ.e.flag.y, owner: 'e' });
    for (const w of st.wrecks) {
      if (w.x < vx0 - 50 || w.x > vx1 + 50 || w.y < vy0 - 30 || w.y > vy1 + 70) continue;
      items.push({ y: w.y, k: 'wreck', w });
    }
    for (const u of st.units) {
      if (u.dead) continue;
      if (u.team === 'e' && u.cloaked && Game.mode === 'playing' && !Units.isSpotted(st, u, 'p')) continue;
      if (u.x < vx0 - 60 || u.x > vx1 + 60 || u.y < vy0 - 30 || u.y > vy1 + 80) continue;
      items.push({ y: u.y + (Units.isFoot(u.type) ? 3 : 6), k: 'unit', u });
    }
    const sp = st.supply;
    if (sp && sp.x > vx0 - 60 && sp.x < vx1 + 60 && sp.y > vy0 - 40 && sp.y < vy1 + 100) {
      items.push({ y: sp.y + 2, k: 'supply', s: sp });
    }
    items.sort((a, b) => a.y - b.y);

    for (const it of items) {
      if (it.k === 'spr') {
        if (it.burnt) { ctx.save(); ctx.globalAlpha = 0.55; ctx.filter = 'brightness(0.45) grayscale(0.7)'; blit(it.spr, it.x, it.y2, it.sc); ctx.restore(); }
        else blit(it.spr, it.x, it.y2, it.sc);
      }
      else if (it.k === 'townflag') M.drawFlag(ctx, proj, it.t.x, it.t.y, it.t.owner, px, st.time, 1.12);
      else if (it.k === 'flag') M.drawFlag(ctx, proj, it.x, it.y2, it.owner, px, st.time, 1.05);
      else if (it.k === 'wreck') drawWreck(C, it.w);
      else if (it.k === 'unit') M.drawUnit(ctx, proj, it.u, px);
      else if (it.k === 'supply') M.drawCrate(ctx, proj, it.s.x, it.s.y, it.s.phase === 'falling' ? Math.max(0, it.s.z) : 0, px, st.time, it.s.phase === 'falling');
    }

    /* ---------- airborne recon drones ---------- */
    if (st.drones) for (const d of st.drones) M.drawDrone(ctx, proj, d, px, st.time);

    /* ---------- projectiles & particles ---------- */
    FL.FX.drawProjectiles(ctx, proj, px, st);
    FL.FX.drawParts(ctx, proj, px, st);

    /* ---------- dynamic dusk/night lighting & headlights ---------- */
    drawLighting(C, Q);

    /* ---------- weather (snow + blizzard) & cold grade ---------- */
    const bliz = (st.blizzard && st.blizzard.intensity) || 0;
    drawSnow(tNow, Q, bliz);
    const vgA = (0.38 + bliz * 0.22) * Q.glow, cgA = (0.045 + bliz * 0.14) * Q.glow;
    const vg = ctx.createRadialGradient(Wc / 2, Hc * 0.48, Math.min(Wc, Hc) * 0.32, Wc / 2, Hc * 0.5, Math.max(Wc, Hc) * 0.78);
    vg.addColorStop(0, 'rgba(12,24,38,0)');
    vg.addColorStop(1, 'rgba(9,20,32,' + vgA.toFixed(3) + ')');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, Wc, Hc);
    ctx.fillStyle = 'rgba(204,222,240,' + cgA.toFixed(3) + ')';
    ctx.fillRect(0, 0, Wc, Hc);

    /* ---------- screen-space markers & HP bars ---------- */
    if (Game.mode === 'playing' || Game.mode === 'menu') {
      drawEdgeMarkers(C);
      if (Game.mode === 'playing') drawStructureBars(C);
      if (Game.settings.badges !== false) drawBadges(C);
      if (st.armedUnitId || st.armedAbility) drawArmedReticle(C);
    }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (Game.mode === 'menu') drawMenuAmbience(C);
  };

  let camOX = 0, camOY = 0, camZ = 1;
  function blit(spr, wx, wy, sc) {
    const k = (camZ / W.S) * (sc || 1);
    const sx = camOX + wx * camZ, sy = camOY + wy * TILT * camZ;
    ctx.drawImage(spr.cv, sx - spr.ax * k, sy - spr.ay * k, spr.cv.width * k, spr.cv.height * k);
  }

  /* ================================================================ DYNAMIC NIGHT LIGHTING ================================================================ */
  function drawLighting(C, Q) {
    const st = C.st, proj = C.proj, z = C.z;
    const dusk = st.duskAmt || 0, night = st.nightAmt || 0;
    if (dusk > 0.03) {
      ctx.fillStyle = 'rgba(215,126,72,' + (dusk * 0.14).toFixed(3) + ')';
      ctx.fillRect(0, 0, Wc, Hc);
    }
    if (night <= 0.03) return;

    const useCutout = Q.glow >= 0.7 && lightCv && lightCtx;
    if (useCutout) {
      const lw = lightCv.width, lh = lightCv.height, sx = lw / Wc, sy = lh / Hc;
      const lc = lightCtx;
      lc.setTransform(1, 0, 0, 1, 0, 0);
      lc.globalCompositeOperation = 'source-over';
      lc.clearRect(0, 0, lw, lh);
      lc.fillStyle = 'rgba(8,16,34,' + night.toFixed(3) + ')';
      lc.fillRect(0, 0, lw, lh);
      lc.globalCompositeOperation = 'destination-out';

      const punch = (wx, wy, wz, rWorld) => {
        const p = proj(wx, wy, wz);
        const px = p[0] * sx, py = p[1] * sy, pr = rWorld * z * sx;
        if (px + pr < 0 || px - pr > lw || py + pr < 0 || py - pr > lh) return;
        const g = lc.createRadialGradient(px, py, pr * 0.08, px, py, pr);
        g.addColorStop(0, 'rgba(0,0,0,0.95)');
        g.addColorStop(0.55, 'rgba(0,0,0,0.52)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = g;
        lc.beginPath(); lc.arc(px, py, pr, 0, Math.PI * 2); lc.fill();
      };
      const punchCone = (wx, wy, ang, lenWorld, spreadRad) => {
        const p0 = proj(wx, wy, 7);
        const lx = wx + Math.cos(ang) * lenWorld, ly = wy + Math.sin(ang) * lenWorld;
        const p1 = proj(lx - Math.sin(ang) * lenWorld * spreadRad, ly + Math.cos(ang) * lenWorld * spreadRad, 1);
        const p2 = proj(lx + Math.sin(ang) * lenWorld * spreadRad, ly - Math.cos(ang) * lenWorld * spreadRad, 1);
        const g = lc.createLinearGradient(p0[0] * sx, p0[1] * sy, (p1[0] + p2[0]) * 0.5 * sx, (p1[1] + p2[1]) * 0.5 * sy);
        g.addColorStop(0, 'rgba(0,0,0,0.95)');
        g.addColorStop(1, 'rgba(0,0,0,0)');
        lc.fillStyle = g;
        lc.beginPath();
        lc.moveTo(p0[0] * sx, p0[1] * sy);
        lc.lineTo(p1[0] * sx, p1[1] * sy);
        lc.lineTo(p2[0] * sx, p2[1] * sy);
        lc.closePath(); lc.fill();
      };

      // Vehicles headlights
      for (const u of st.units) {
        if (u.dead) continue;
        if (u.type === 'tank' || u.type === 'recon' || u.type === 'mlrs') {
          const nx = u.x + Math.cos(u.ang) * 16, ny = u.y + Math.sin(u.ang) * 16;
          punchCone(nx, ny, u.ang, u.type === 'recon' ? 145 : 120, 0.38);
          punch(u.x, u.y, 10, 42);
        }
        if (u.flashT > 0 || u.volleyFlashT > 0) punch(u.x, u.y, 10, 75);
      }
      // Town flags, HQ, lit houses, watchtowers
      for (const t of st.towns) punch(t.x, t.y, 18, 82);
      punch(W.HQ.p.x, W.HQ.p.y, 15, 110);
      punch(W.HQ.e.x, W.HQ.e.y, 15, 110);
      for (const b of W.BUILDINGS) {
        if (b.destroyed) continue;
        if (b.lit || b.t === 'hall' || b.t === 'watch' || b.t === 'bunker') punch(b.x, b.y, 14, 72);
      }
      // Wrecks, flares, explosions
      for (const w of st.wrecks) if (w.age < 16) punch(w.x, w.y, 10, 52);
      for (const p of st.parts) if (p.k === 'flash' || p.k === 'fire') punch(p.x, p.y, p.z, 70);
      if (st.flares) for (const f of st.flares) punch(f.x, f.y, 6, 80);
      if (st.supply) punch(st.supply.x, st.supply.y, st.supply.z || 8, 56);

      ctx.drawImage(lightCv, 0, 0, Wc, Hc);
    } else {
      ctx.fillStyle = 'rgba(8,16,34,' + (night * 0.72).toFixed(3) + ')';
      ctx.fillRect(0, 0, Wc, Hc);
    }

    // Subtle warm headlight beam additive glow during deep dusk/night
    if (night > 0.25) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      const beamA = (night * 0.19).toFixed(3);
      for (const u of st.units) {
        if (u.dead) continue;
        if (u.type !== 'tank' && u.type !== 'recon' && u.type !== 'mlrs') continue;
        const nx = u.x + Math.cos(u.ang) * 16, ny = u.y + Math.sin(u.ang) * 16;
        const len = u.type === 'recon' ? 130 : 105;
        const p0 = proj(nx, ny, 7);
        const lx = nx + Math.cos(u.ang) * len, ly = ny + Math.sin(u.ang) * len;
        const p1 = proj(lx - Math.sin(u.ang) * len * 0.34, ly + Math.cos(u.ang) * len * 0.34, 1);
        const p2 = proj(lx + Math.sin(u.ang) * len * 0.34, ly - Math.cos(u.ang) * len * 0.34, 1);
        const g = ctx.createLinearGradient(p0[0], p0[1], (p1[0] + p2[0]) * 0.5, (p1[1] + p2[1]) * 0.5);
        g.addColorStop(0, 'rgba(255,244,205,' + beamA + ')');
        g.addColorStop(1, 'rgba(255,244,205,0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.lineTo(p2[0], p2[1]); ctx.closePath(); ctx.fill();
      }
      ctx.restore();
    }
  }

  /* ================================================================ GROUND OVERLAYS ================================================================ */
  function strokeEllipse(cx, cy, rx, ry, color, lw, dash) {
    if (rx <= 0.5) return;
    ctx.save();
    if (dash) ctx.setLineDash(dash);
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }
  function fillEllipse(cx, cy, rx, ry, color) {
    ctx.fillStyle = color;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  }
  function arcEllipse(cx, cy, rx, ry, start, end, color, lw) {
    if (end <= start) return;
    ctx.save();
    ctx.lineCap = 'round';
    ctx.strokeStyle = color; ctx.lineWidth = lw;
    ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, start, end); ctx.stroke();
    ctx.restore();
  }

  function drawGroundOverlays(C) {
    const st = C.st, z = C.z, proj = C.proj;

    for (const key of ['p', 'e']) {
      const hq = W.HQ[key];
      const fp = proj(hq.flag.x, hq.flag.y, 0);
      const rx = 92 * z, ry = 92 * TILT * z;
      strokeEllipse(fp[0], fp[1], rx, ry, key === 'p' ? 'rgba(160,200,70,0.30)' : 'rgba(230,100,85,0.28)', 1.6, [3, 9]);
    }

    const pulse = 0.5 + 0.5 * Math.sin(C.t * 4.2);
    for (const t of st.towns) {
      const p = proj(t.x, t.y, 0);
      const rx = t.r * z, ry = t.r * TILT * z;
      if (p[0] + rx < -30 || p[0] - rx > Wc + 30 || p[1] + ry < -30 || p[1] - ry > Hc + 30) continue;
      const oc = OWN_COL[t.owner] || null;
      ctx.save();
      ctx.translate(p[0], p[1]); ctx.scale(1, TILT);
      const g = ctx.createRadialGradient(0, 0, rx * 0.25, 0, 0, rx);
      const c0 = t.owner === 'p' ? 'rgba(170,210,80,0.10)' : t.owner === 'e' ? 'rgba(240,100,84,0.10)' : 'rgba(255,255,255,0.06)';
      g.addColorStop(0, c0); g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rx, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
      strokeEllipse(p[0], p[1], rx, ry, 'rgba(18,28,38,0.34)', 4.2, null);
      const ringCol = t.contested ? 'rgba(255,179,71,' + (0.65 + 0.3 * pulse) + ')' : oc ? U.rgba(oc, 0.85) : 'rgba(244,248,251,0.72)';
      strokeEllipse(p[0], p[1], rx, ry, ringCol, t.contested ? 2.4 : 1.7, [6, 7]);
      if (t.prog > 0.005 && t.progSide) {
        const col = t.progSide === 'p' ? '#d5f25c' : '#ff7059';
        const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * U.clamp(t.prog, 0, 1);
        ctx.save();
        ctx.shadowColor = col; ctx.shadowBlur = 9;
        arcEllipse(p[0], p[1], rx, ry, a0, a1, 'rgba(12,20,26,0.5)', 7.5);
        arcEllipse(p[0], p[1], rx, ry, a0, a1, col, 4.2);
        ctx.restore();
      }
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        const tx = p[0] + Math.cos(a) * rx, ty = p[1] + Math.sin(a) * ry;
        ctx.fillStyle = oc ? U.rgba(oc, 0.9) : 'rgba(255,255,255,0.7)';
        diamondPath(tx, ty, 3.2); ctx.fill();
      }
    }

    // smoke rings
    if (st.smokes) for (const s of st.smokes) {
      const p = proj(s.x, s.y, 0);
      strokeEllipse(p[0], p[1], s.r * z, s.r * TILT * z, 'rgba(210,224,234,0.38)', 1.5, [4, 6]);
    }

    // artillery flares
    if (st.flares) for (const f of st.flares) {
      const p = proj(f.x, f.y, 0);
      const blink = 0.5 + 0.5 * Math.sin(C.tNow * 14);
      const r = 82 * z;
      fillEllipse(p[0], p[1], r, r * TILT, 'rgba(255,95,70,' + (0.08 + 0.08 * blink) + ')');
      strokeEllipse(p[0], p[1], r, r * TILT, 'rgba(255,110,80,' + (0.55 + 0.35 * blink) + ')', 2.2, [6, 5]);
    }

    // supply
    const sp = st.supply;
    if (sp) {
      const r = sp.phase === 'landed' ? 58 : 40;
      const fp = proj(sp.x, sp.y, 0);
      const blink = 0.55 + 0.35 * Math.sin(C.t * 6);
      fillEllipse(fp[0], fp[1], r * z, r * TILT * z, 'rgba(120,225,140,' + (0.10 + 0.06 * blink) + ')');
      strokeEllipse(fp[0], fp[1], r * z, r * TILT * z, 'rgba(140,235,150,' + (0.55 + 0.3 * blink) + ')', 2, [5, 6]);
      if (sp.phase === 'landed' && sp.life < 12) {
        const frac = U.clamp(sp.life / 12, 0, 1);
        arcEllipse(fp[0], fp[1], (r + 9) * z, (r + 9) * TILT * z, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * frac, 'rgba(180,255,180,0.85)', 3);
      }
    }

    // selection rings
    for (const u of st.units) {
      if (u.dead || !u.selected) continue;
      const fp = proj(u.x, u.y, 0);
      const rr = Units.isFoot(u.type) ? 23 : 27;
      const pulseS = 0.65 + 0.35 * Math.sin(C.t * 6 + u.id);
      fillEllipse(fp[0], fp[1], rr * z, rr * TILT * z, 'rgba(205,236,96,0.16)');
      strokeEllipse(fp[0], fp[1], rr * z, rr * TILT * z, 'rgba(16,26,18,0.45)', 4.2, null);
      strokeEllipse(fp[0], fp[1], rr * z, rr * TILT * z, 'rgba(222,246,120,' + (0.7 + 0.3 * pulseS) + ')', 2.1, [5, 4]);
      const fx = u.x + Math.cos(u.ang) * (rr + 4), fy = u.y + Math.sin(u.ang) * (rr + 4);
      const a = proj(u.x + Math.cos(u.ang) * (rr - 2), u.y + Math.sin(u.ang) * (rr - 2), 0), b = proj(fx, fy, 0);
      ctx.strokeStyle = '#e7f7a4'; ctx.lineWidth = 2.2; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
    }

    if (st.armedUnitId) {
      const u = st.units.find(o => o.id === st.armedUnitId && !o.dead);
      if (u) {
        const es = Units.effStats(st, u);
        const R = u.def.barrageRange * es.rangeMult;
        const p = proj(u.x, u.y, 0);
        ctx.save();
        ctx.beginPath(); ctx.ellipse(p[0], p[1], R * z, R * TILT * z, 0, 0, Math.PI * 2);
        ctx.setLineDash([9, 7]); ctx.strokeStyle = 'rgba(10,22,26,0.4)'; ctx.lineWidth = 4.4; ctx.stroke();
        ctx.strokeStyle = 'rgba(228,249,124,0.96)'; ctx.lineWidth = 2.1; ctx.stroke();
        ctx.restore();
      }
    }

    const mm = st.moveMark;
    if (mm) {
      const k = U.clamp(mm.t / 0.6, 0, 1);
      const p = proj(mm.x, mm.y, 0);
      const col = mm.attack ? '#ff8a6e' : '#e6f58a';
      const a = 0.25 + 0.7 * k;
      ctx.save();
      ctx.translate(p[0], p[1]); ctx.scale(1, TILT);
      const r = 10 + (1 - k) * 20;
      ctx.strokeStyle = mm.attack ? 'rgba(255,116,90,' + a + ')' : 'rgba(213,242,92,' + a + ')';
      ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.stroke();
      ctx.fillStyle = col;
      ctx.beginPath(); ctx.arc(0, 0, 2.6, 0, Math.PI * 2); ctx.fill();
      ctx.restore();
    }
  }

  /* ================================================================ WRECKS & STRUCTURE HP ================================================================ */
  function drawWreck(C, w) {
    const proj = C.proj;
    const burnt = '#2c2f30', burntL = '#3d4041', burntD = '#1f2223';
    if (w.type === 'tank') {
      G.box(ctx, proj, w.x, w.y, 0, 32, 18, 8.5, w.ang, burnt, { top: burntL, stroke: 'rgba(8,10,10,0.55)', lw: 1 });
      G.box(ctx, proj, w.x, w.y, 8.5, 15, 12, 4.6, w.turretAng + 0.42, burntD, { top: '#343839', stroke: 'rgba(8,10,10,0.55)', lw: 0.9 });
      const ta = w.turretAng + 0.42;
      G.box(ctx, proj, w.x + Math.cos(ta) * 15, w.y + Math.sin(ta) * 15, 10.6, 22, 2.5, 2.5, ta + 0.25, burntD, { top: '#3e4243', lw: 0.8 });
    } else if (w.type === 'recon') {
      G.box(ctx, proj, w.x, w.y, 1.5, 24, 12, 6, w.ang, burnt, { top: burntL, stroke: 'rgba(8,10,10,0.55)', lw: 1 });
      G.box(ctx, proj, w.x, w.y, 7.5, 11, 9, 3.2, w.ang + 0.25, burntD, { top: '#373c3d', lw: 0.8 });
    } else {
      G.box(ctx, proj, w.x, w.y, 2.5, 36, 13, 5, w.ang, burnt, { top: burntL, stroke: 'rgba(8,10,10,0.55)', lw: 1 });
      G.box(ctx, proj, w.x + Math.cos(w.ang) * 12, w.y + Math.sin(w.ang) * 12, 7.5, 11, 12, 6, w.ang - 0.15, burntD, { top: '#343839', lw: 0.9 });
      G.box(ctx, proj, w.x - Math.cos(w.ang) * 8, w.y - Math.sin(w.ang) * 8, 7, 20, 8, 4.5, w.ang + 0.5, '#353a36', { top: '#454a44', lw: 0.9 });
    }
    if (w.age < 20) {
      const fl = 0.5 + 0.5 * Math.sin(C.t * 12 + w.x * 0.7);
      G.circle3(ctx, proj, w.x + Math.sin(C.t * 5 + w.y) * 4, w.y, 11 + fl * 2.5, 3.4 + fl * 2.2, 'rgba(255,150,50,0.8)', null, 0);
      G.circle3(ctx, proj, w.x + Math.sin(C.t * 5 + w.y) * 4, w.y, 12 + fl * 2.5, 1.9 + fl * 1.1, 'rgba(255,236,170,0.92)', null, 0);
    }
  }

  function drawStructureBars(C) {
    const proj = C.proj;
    for (const b of W.BUILDINGS) {
      if (b.destroyed || b.hqSafe || b.hp >= b.maxHp - 1) continue;
      const p = proj(b.x, b.y, (b.h || 14) + 12);
      if (p[0] < -30 || p[0] > Wc + 30 || p[1] < 60 || p[1] > Hc - 140) continue;
      const bw = 30, bx = p[0] - bw / 2, by = p[1];
      const frac = U.clamp(b.hp / b.maxHp, 0, 1);
      rrect(bx, by, bw, 3.5, 1.5); ctx.fillStyle = 'rgba(10,16,20,0.78)'; ctx.fill();
      rrect(bx + 0.5, by + 0.5, Math.max(2, (bw - 1) * frac), 2.5, 1);
      ctx.fillStyle = frac > 0.5 ? '#f2b84b' : '#ff644e'; ctx.fill();
    }
    for (const br of W.BRIDGES) {
      if (!br.destroyed && br.hp >= br.maxHp - 1) continue;
      const p = proj(br.x, br.y, 18);
      const bw = 36, bx = p[0] - bw / 2, by = p[1];
      rrect(bx, by, bw, 4, 2); ctx.fillStyle = 'rgba(10,16,20,0.84)'; ctx.fill();
      const frac = br.destroyed ? U.clamp(br.repairProg || 0, 0, 1) : U.clamp(br.hp / br.maxHp, 0, 1);
      if (frac > 0.02) {
        rrect(bx + 0.5, by + 0.5, Math.max(2, (bw - 1) * frac), 3, 1.5);
        ctx.fillStyle = br.destroyed ? '#8fe39a' : '#ff9a44'; ctx.fill();
      }
    }
  }

  /* ================================================================ WEATHER ================================================================ */
  function drawSnow(t, Q, bliz) {
    const snow = Q ? Q.snow : 1;
    const storm = bliz || 0;
    ctx.save();
    const gust = 0.5 + 0.5 * Math.sin(t * 0.4) + storm * 0.85;
    ctx.strokeStyle = 'rgba(255,255,255,' + ((0.05 + 0.06 * gust + storm * 0.08) * (0.55 + 0.45 * snow)).toFixed(3) + ')';
    ctx.lineWidth = 1.2 + storm * 0.6;
    const nStreak = Math.max(1, Math.round((4 + storm * 6) * snow));
    for (let i = 0; i < nStreak; i++) {
      const gx = ((t * (160 + i * 30 + storm * 140) + i * 233) % (Wc + 220)) - 110;
      const gy = (i * 0.17 + 0.08) % 0.9 * Hc + Math.sin(t * 0.5 + i) * 22;
      ctx.beginPath();
      ctx.moveTo(gx - 60, gy);
      ctx.quadraticCurveTo(gx, gy - 8, gx + 60 + gust * 40, gy - 2 + storm * 12);
      ctx.stroke();
    }
    const spBoost = 1 + storm * 1.45;
    const driftBoost = 1 + storm * 2.8;
    for (let i = 0; i < flakes.length; i++) {
      const f = flakes[i];
      const fy = (f.y + t * f.sp * spBoost) % (Hc + 40) - 20;
      const fx = (f.x + t * f.drift * driftBoost + Math.sin(t * 0.9 + f.ph) * 16) % (Wc + 40) - 20;
      ctx.fillStyle = 'rgba(255,255,255,' + Math.min(0.92, f.a * (0.75 + 0.25 * Math.sin(t * 1.7 + f.ph)) + storm * 0.18).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(fx, fy, f.r + storm * 0.5, 0, Math.PI * 2); ctx.fill();
    }
    const nNear = Math.round((5 + storm * 6) * snow);
    if (nNear > 0) {
      ctx.fillStyle = 'rgba(255,255,255,' + (0.22 + storm * 0.12).toFixed(2) + ')';
      for (let i = 0; i < nNear; i++) {
        const fy = ((t * (190 + i * 35 + storm * 140) + i * 131) % (Hc + 80)) - 40;
        const fx = ((t * (120 + i * 20 + storm * 160) + i * 173) % (Wc + 80)) - 40;
        ctx.beginPath(); ctx.ellipse(fx, fy, 3.4 + storm * 1.5, 2.1, -0.5, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.restore();
  }

  /* ================================================================ SCREEN MARKERS & BADGES ================================================================ */
  function safeBounds() { return { l: 26, r: Wc - 26, t: 118, b: Hc - 186 }; }

  function drawEdgeMarkers(C) {
    const st = C.st, proj = C.proj;
    const b = safeBounds();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';

    for (let i = 0; i < st.towns.length; i++) {
      const t = st.towns[i];
      const bob = Math.sin(C.t * 2.1 + i * 1.9) * 2;
      const fp = proj(t.x, t.y, 0);
      const anchor = { x: fp[0], y: fp[1] - (46 + bob) * ZS * C.z - 34 * C.z };
      const oc = OWN_COL[t.owner];
      const name = FL.I18N.t(t.nameKey);
      const label = FL.I18N.t('townWord') + ' ' + t.id + ' · ' + name;
      const fullVisible = anchor.x > 62 && anchor.x < Wc - 62 && anchor.y > b.t - 6 && anchor.y < b.b + 20;
      if (fullVisible) {
        ctx.font = monoFont(10, 800);
        ctx.direction = FL.I18N.lang === 'ar' ? 'rtl' : 'ltr';
        const tw = ctx.measureText(label).width;
        const w = tw + 38, h = 22;
        const x = U.clamp(anchor.x - w / 2, 6, Wc - w - 6), y = anchor.y - h;
        ctx.fillStyle = 'rgba(13,20,25,0.86)';
        ctx.beginPath(); ctx.moveTo(anchor.x - 5, y + h - 1); ctx.lineTo(anchor.x, y + h + 6); ctx.lineTo(anchor.x + 5, y + h - 1); ctx.closePath(); ctx.fill();
        rrect(x, y, w, h, 7);
        ctx.fillStyle = 'rgba(13,20,25,0.86)'; ctx.fill();
        ctx.strokeStyle = t.contested ? 'rgba(255,179,71,0.85)' : U.rgba(t.owner ? oc : '#e9eef2', 0.4); ctx.lineWidth = 1.2; ctx.stroke();
        const dx = x + 16, dy = y + h / 2;
        diamondPath(dx, dy, 7.2); ctx.fillStyle = t.owner ? oc : 'rgba(230,238,243,0.22)'; ctx.fill();
        ctx.strokeStyle = U.rgba(t.owner ? oc : '#e9eef2', 0.9); ctx.lineWidth = 1.2; ctx.stroke();
        ctx.fillStyle = t.owner ? '#152014' : '#f1f5f7';
        ctx.font = monoFont(8.5, 900); ctx.fillText(t.id, dx, dy + 0.5);
        ctx.font = monoFont(10, 800);
        ctx.fillStyle = '#f0f5f2';
        ctx.fillText(label, x + 26 + (w - 34) / 2, dy + 0.5);
        if (t.prog > 0.02 && t.progSide) {
          ctx.font = monoFont(8.5, 800);
          ctx.fillStyle = t.progSide === 'p' ? '#d5f25c' : '#ff8a72';
          ctx.fillText(Math.round(t.prog * 100) + '%', U.clamp(anchor.x, 28, Wc - 28), y - 8);
        }
      } else {
        const p = { x: U.clamp(fp[0], b.l, b.r), y: U.clamp(anchor.y, b.t, b.b) };
        ctx.save();
        ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 8;
        rrect(p.x - 16, p.y - 13, 32, 24, 8);
        ctx.fillStyle = 'rgba(13,20,25,0.88)'; ctx.fill();
        ctx.restore();
        ctx.strokeStyle = t.contested ? '#ffb347' : U.rgba(t.owner ? oc : '#e9eef2', 0.65); ctx.lineWidth = 1.3;
        rrect(p.x - 16, p.y - 13, 32, 24, 8); ctx.stroke();
        const ang = Math.atan2(fp[1] - p.y, fp[0] - p.x);
        ctx.save(); ctx.translate(p.x + Math.cos(ang) * 21, p.y + Math.sin(ang) * 17); ctx.rotate(ang);
        ctx.fillStyle = U.rgba(t.owner ? oc : '#e9eef2', 0.9);
        ctx.beginPath(); ctx.moveTo(5, 0); ctx.lineTo(-3, -4.5); ctx.lineTo(-3, 4.5); ctx.closePath(); ctx.fill();
        ctx.restore();
        ctx.fillStyle = t.owner ? oc : '#eef3f6'; ctx.font = monoFont(12, 900);
        ctx.fillText(t.id, p.x, p.y + 0.5);
      }
    }
    ctx.direction = 'ltr';

    const sp = st.supply;
    if (sp) {
      const zz = sp.phase === 'falling' ? Math.max(0, sp.z) + 44 : 26;
      const fp = proj(sp.x, sp.y, 0), top = proj(sp.x, sp.y, zz), b2 = safeBounds();
      const onScr = top[0] > 46 && top[0] < Wc - 46 && top[1] > b2.t + 6 && top[1] < b2.b + 10;
      const label = FL.I18N.t('supplyTag') + (sp.phase === 'landed' ? ' ' + FL.I18N.t('secShort', { s: Math.max(0, Math.ceil(sp.life)) }) : '');
      ctx.font = monoFont(9.5, 800);
      const tw = ctx.measureText(label).width, w = tw + 28, h = 20;
      let x, y;
      if (onScr) { x = U.clamp(top[0] - w / 2, 6, Wc - w - 6); y = top[1] - h - 8; }
      else {
        const p = { x: U.clamp(top[0], b2.l + 20, b2.r - 20), y: U.clamp(top[1], b2.t + 6, b2.b) };
        if (sp.phase === 'falling' && sp.z > 220) { p.x = U.clamp(top[0], b2.l + 30, b2.r - 30); p.y = b2.t + 8; }
        x = U.clamp(p.x - w / 2, 4, Wc - w - 4); y = p.y - h / 2;
      }
      const blink = 0.7 + 0.3 * Math.sin(C.t * 5);
      rrect(x, y, w, h, 6); ctx.fillStyle = 'rgba(15,29,23,0.9)'; ctx.fill();
      ctx.strokeStyle = 'rgba(140,235,150,' + blink + ')'; ctx.lineWidth = 1.2; ctx.stroke();
      ctx.fillStyle = '#9df0a4'; ctx.fillRect(x + 8, y + 6.2, 8, 7.6);
      ctx.font = monoFont(9.5, 800); ctx.fillStyle = '#dcffdf'; ctx.textAlign = 'left';
      ctx.fillText(label, x + 20, y + h / 2 + 0.5);
      ctx.textAlign = 'center';
      if (!onScr) {
        const ang = Math.atan2(fp[1] - (y + h / 2), fp[0] - (x + w / 2));
        ctx.save(); ctx.translate(x + w / 2 + Math.cos(ang) * (w / 2 + 9), y + h / 2 + Math.sin(ang) * (h / 2 + 8)); ctx.rotate(ang);
        ctx.fillStyle = 'rgba(157,240,164,0.95)';
        ctx.beginPath(); ctx.moveTo(6, 0); ctx.lineTo(-3, -5); ctx.lineTo(-3, 5); ctx.closePath(); ctx.fill();
        ctx.restore();
      }
    }
  }

  function drawUnitIcon(kind, cx, cy, col) {
    ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = 1.35; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (kind === 'infantry') {
      ctx.beginPath();
      ctx.moveTo(cx - 5.5, cy - 3.8); ctx.lineTo(cx + 5.5, cy + 3.8);
      ctx.moveTo(cx - 5.5, cy + 3.8); ctx.lineTo(cx + 5.5, cy - 3.8);
      ctx.stroke();
    } else if (kind === 'sniper') {
      ctx.beginPath(); ctx.arc(cx, cy, 4.0, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx - 6, cy); ctx.lineTo(cx + 6, cy); ctx.moveTo(cx, cy - 5); ctx.lineTo(cx, cy + 5); ctx.stroke();
    } else if (kind === 'atgm') {
      ctx.beginPath();
      ctx.moveTo(cx - 5, cy + 4); ctx.lineTo(cx, cy - 4); ctx.lineTo(cx + 5, cy + 4);
      ctx.moveTo(cx, cy - 4); ctx.lineTo(cx, cy + 4);
      ctx.stroke();
    } else if (kind === 'recon') {
      ctx.beginPath(); ctx.moveTo(cx - 6.5, cy); ctx.lineTo(cx, cy - 4); ctx.lineTo(cx + 6.5, cy); ctx.lineTo(cx, cy + 4); ctx.closePath(); ctx.stroke();
    } else if (kind === 'tank') {
      rrect(cx - 7.5, cy - 2.6, 13, 5.6, 2.4); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(cx + 3, cy + 0.2); ctx.lineTo(cx + 9.5, cy + 0.2); ctx.stroke();
    } else {
      for (let k = -1; k <= 1; k++) {
        ctx.beginPath(); ctx.moveTo(cx - 6 + k * 4, cy + 4.4); ctx.lineTo(cx - 1 + k * 4, cy - 4.4); ctx.stroke();
      }
    }
  }

  function drawBadges(C) {
    const st = C.st, proj = C.proj;
    if (Game.mode !== 'playing') return;
    const topZ = { infantry: 23, sniper: 21, atgm: 23, recon: 25, tank: 27, mlrs: 31 };
    for (const u of st.units) {
      if (u.dead) continue;
      if (u.team === 'e' && u.cloaked && !Units.isSpotted(st, u, 'p')) continue;
      const tc = TEAM_COL[u.team];
      const a = proj(u.x, u.y, topZ[u.type] || 24);
      const sx = a[0], sy = a[1] - 6;
      if (sx < -40 || sx > Wc + 40 || sy < 64 || sy > Hc - 150) continue;
      const w = 32, h = 11.5, x = sx - w / 2, y = sy - h;
      const sel = !!u.selected;
      ctx.save();
      if (sel) { ctx.shadowColor = 'rgba(213,242,92,0.85)'; ctx.shadowBlur = 7; }
      else { ctx.shadowColor = 'rgba(0,0,0,0.45)'; ctx.shadowBlur = 4; }
      rrect(x, y, w, h, 4.5);
      ctx.fillStyle = sel ? 'rgba(28,40,24,0.94)' : u.cloaked ? 'rgba(20,30,38,0.72)' : 'rgba(13,20,25,0.82)';
      ctx.fill();
      ctx.restore();
      ctx.strokeStyle = sel ? '#e2f6a0' : U.rgba(tc, 0.55);
      ctx.lineWidth = sel ? 1.5 : 1;
      rrect(x, y, w, h, 4.5); ctx.stroke();
      ctx.fillStyle = tc;
      ctx.fillRect(x + 2.2, y + 3, 1.8, h - 6);
      // cover shield pip on right side of pill
      if (u.inCover) {
        ctx.fillStyle = '#8ad8f8';
        ctx.beginPath(); ctx.arc(x + w - 4.2, y + h / 2, 2.0, 0, Math.PI * 2); ctx.fill();
      }
      const iconCol = u.team === 'p' ? '#d9efa0' : '#ffc2b6';
      drawUnitIcon(u.type, sx + 0.5, y + h / 2, iconCol);
      // veterancy stars above pill
      if (u.vet > 0) {
        ctx.fillStyle = '#ffd859';
        ctx.font = monoFont(8.5, 900);
        ctx.textAlign = 'center';
        ctx.fillText('★'.repeat(u.vet), sx, y - 4);
      }
      const frac = U.clamp(u.hp / u.maxHp, 0, 1);
      const bw = 28, bx = sx - bw / 2, by = sy + 1.5;
      rrect(bx, by, bw, 2.6, 1.3); ctx.fillStyle = 'rgba(8,12,15,0.72)'; ctx.fill();
      const hc = frac > 0.5 ? (u.team === 'p' ? '#c3e04a' : '#ff6a55') : frac > 0.25 ? '#ffb347' : '#ff5a47';
      if (frac > 0.02) { rrect(bx, by, Math.max(2.2, bw * frac), 2.6, 1.3); ctx.fillStyle = hc; ctx.fill(); }
    }
  }

  function drawArmedReticle(C) {
    const t = C.tNow, cx = Wc / 2, cy = Hc / 2;
    const isAb = !!C.st.armedAbility;
    const col = isAb ? '145,235,255' : '213,242,92';
    const a = 0.35 + 0.25 * Math.sin(t * 6);
    ctx.save();
    ctx.strokeStyle = 'rgba(' + col + ',' + a + ')'; ctx.lineWidth = 1.4;
    const r1 = 18, r2 = 30;
    for (let q = 0; q < 4; q++) {
      const an = q * Math.PI / 2 + Math.PI / 4;
      ctx.beginPath(); ctx.moveTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); ctx.lineTo(cx + Math.cos(an) * r2, cy + Math.sin(an) * r2); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(' + col + ',' + (a * 0.65) + ')';
    ctx.beginPath(); ctx.ellipse(cx, cy, 34, 34 * TILT, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.restore();
  }

  let ambNext = 0.8;
  function drawMenuAmbience(C) {
    if (C.tNow > ambNext) {
      ambNext = C.tNow + 1.1 + Math.random() * 1.8;
      const st = C.st;
      if (st && st.wrecks && st.wrecks[0]) {
        const w = st.wrecks[0];
        FL.FX.explosion(st, w.x + (Math.random() - 0.5) * 56, w.y + (Math.random() - 0.5) * 44, 0.42 + Math.random() * 0.22);
      }
    }
  }

  /* ================================================================ MINIMAP ================================================================ */
  R.drawMinimap = function () {
    const cvs = document.getElementById('minimap');
    if (!cvs) return;
    const mctx = cvs.getContext('2d');
    const st = Game.state;
    const k = W.MINI_K, mw = cvs.width, mh = cvs.height;
    mctx.clearRect(0, 0, mw, mh);
    mctx.drawImage(W.miniBase, 0, 0);
    if (!st) return;
    const tNow = performance.now() / 1000;

    // bridges status on minimap
    for (const br of W.BRIDGES) {
      const bx = br.x * k, by = br.y * k;
      mctx.strokeStyle = br.destroyed ? '#ff5544' : '#ffffff';
      mctx.lineWidth = 2;
      if (br.destroyed) {
        mctx.beginPath(); mctx.moveTo(bx - 4, by - 4); mctx.lineTo(bx + 4, by + 4); mctx.moveTo(bx + 4, by - 4); mctx.lineTo(bx - 4, by + 4); mctx.stroke();
      } else {
        mctx.fillStyle = '#c4ccd2'; mctx.fillRect(bx - 3, by - 2.5, 6, 5);
      }
    }

    for (const t of st.towns) {
      const x = t.x * k, y = t.y * k;
      const col = t.owner === 'p' ? '#a9cc3a' : t.owner === 'e' ? '#ff6a55' : '#ffffff';
      mctx.save();
      mctx.translate(x, y); mctx.rotate(Math.PI / 4);
      mctx.fillStyle = col; mctx.strokeStyle = 'rgba(12,20,24,0.9)'; mctx.lineWidth = 2;
      const s = 9.5 + (t.contested ? Math.sin(tNow * 7) * 1.4 : 0);
      mctx.fillRect(-s / 2, -s / 2, s, s); mctx.strokeRect(-s / 2, -s / 2, s, s);
      mctx.restore();
      if (t.prog > 0.02 && t.progSide) {
        mctx.strokeStyle = t.progSide === 'p' ? '#e1fb6a' : '#ff8c76'; mctx.lineWidth = 2.4;
        mctx.beginPath(); mctx.arc(x, y, 11, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * t.prog); mctx.stroke();
      }
    }
    if (st.drones) for (const d of st.drones) {
      mctx.strokeStyle = 'rgba(145,235,255,0.75)'; mctx.lineWidth = 1.4;
      mctx.beginPath(); mctx.arc(d.cx * k, d.cy * k, d.r * k, 0, Math.PI * 2); mctx.stroke();
    }
    if (st.supply) {
      const s = st.supply;
      const blink = 0.5 + 0.5 * Math.sin(tNow * 8);
      mctx.fillStyle = 'rgba(120,235,140,' + (0.55 + 0.4 * blink) + ')';
      mctx.beginPath(); mctx.arc(s.x * k, s.y * k, 5 + blink * 2, 0, Math.PI * 2); mctx.fill();
      mctx.fillStyle = '#f0fff0';
      mctx.fillRect(s.x * k - 2.5, s.y * k - 2.5, 5, 5);
    }
    for (const key of ['p', 'e']) {
      const hq = W.HQ[key];
      mctx.fillStyle = key === 'p' ? '#c3e04a' : '#ff6a55';
      mctx.strokeStyle = 'rgba(10,16,20,0.9)'; mctx.lineWidth = 2;
      mctx.fillRect(hq.flag.x * k - 4.5, hq.flag.y * k - 4.5, 9, 9);
      mctx.strokeRect(hq.flag.x * k - 4.5, hq.flag.y * k - 4.5, 9, 9);
    }
    for (const u of st.units) {
      if (u.dead) continue;
      if (u.team === 'e' && u.cloaked && !Units.isSpotted(st, u, 'p')) continue;
      const x = u.x * k, y = u.y * k;
      if (u.team === 'p') {
        mctx.fillStyle = u.type === 'recon' ? '#8de9ff' : u.type === 'mlrs' ? '#9fd0ff' : '#c3e04a';
        mctx.beginPath(); mctx.arc(x, y, 3.6, 0, Math.PI * 2); mctx.fill();
        if (u.selected) { mctx.strokeStyle = '#ffffff'; mctx.lineWidth = 1.6; mctx.beginPath(); mctx.arc(x, y, 6.2, 0, Math.PI * 2); mctx.stroke(); }
      } else {
        mctx.fillStyle = '#ff6a55';
        mctx.beginPath(); mctx.arc(x, y, 3.2, 0, Math.PI * 2); mctx.fill();
      }
    }
    const cam = Game.cam, vw = Game.view.w, vh = Game.view.h;
    const hw = vw / 2 / cam.zoom, hh = vh / 2 / (cam.zoom * TILT);
    const x0 = (cam.x - hw) * k, y0 = (cam.y - hh) * k, w = hw * 2 * k, h = hh * 2 * k;
    mctx.strokeStyle = 'rgba(255,255,255,0.92)'; mctx.lineWidth = 1.8;
    mctx.strokeRect(x0, y0, w, h);
  };
})();
