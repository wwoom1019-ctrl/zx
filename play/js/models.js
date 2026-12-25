/* SECTOR ZERO — models: buildings, trees, props, detailed units, flags, supply crate */
window.FL = window.FL || {};
(function () {
  const U = FL.U, G = FL.Gfx, TILT = 0.62, ZS = 0.72;
  const M = FL.Models = {};

  const PAL = M.PAL = {
    snow: '#edf3f8', snowShade: '#cfdce8', snowDark: '#aebfce',
    wood: '#7c5c42', woodDark: '#5e4431', woodLight: '#96714f',
    brick: '#8b6a58', brickDark: '#6f5245', stone: '#8e959b',
    steel: '#71818d', steelDark: '#55636e', metal: '#9aa6ad',
    concrete: '#8b908f', concreteDark: '#6e7473',
    glass: '#2f3f4b', glassLit: '#e8c57a', door: '#3a2e27',
    roofWood: '#6c4c3a', roofMetal: '#5b6a76', trunk: '#5c4736',
    pine: '#3c5747', pineDark: '#2f4639', pineSnow: '#e9f0f5',
  };
  const TEAMS = M.TEAMS = {
    p: { hull: '#5d6c3e', hullDark: '#44512e', hullLight: '#708249', accent: '#d9e2c1', coat: '#5f6e42', coatDark: '#48552f', helmet: '#3e4a35', glass: '#9fc0cf', mark: '#e9e4c8', ui: '#9dbb58', flag: '#7fa043', canvas: '#5b693f', canvasDark: '#48542f' },
    e: { hull: '#585f66', hullDark: '#40464c', hullLight: '#6b747c', accent: '#d9d2cf', coat: '#565e67', coatDark: '#414850', helmet: '#383e45', glass: '#9fc0cf', mark: '#d4533f', ui: '#e0654f', flag: '#c34a3a', canvas: '#586069', canvasDark: '#434a52' },
  };

  /* local frame helper: i = forward along ang, j = right */
  function frame(cx, cy, ang) {
    const fx = Math.cos(ang), fy = Math.sin(ang), rx = -fy, ry = fx;
    return (i, j) => [cx + fx * i + rx * j, cy + fy * i + ry * j];
  }
  /* point on a wall face: side 'R' (j=+d/2), '-R', 'F' (i=+w/2), '-F' */
  function wallPt(fr, side, u, off, z) {
    if (side === 'R') { const p = fr(u, off); return [p[0], p[1], z]; }
    if (side === '-R') { const p = fr(u, -off); return [p[0], p[1], z]; }
    if (side === 'F') { const p = fr(off, u); return [p[0], p[1], z]; }
    const p = fr(-off, u); return [p[0], p[1], z];
  }
  function faceVisible(ang, side) {
    const ny = side === 'R' ? Math.cos(ang) : side === '-R' ? -Math.cos(ang) : side === 'F' ? Math.sin(ang) : -Math.sin(ang);
    return ny > 0.02;
  }
  function wallRect(ctx, proj, fr, side, u0, u1, z0, z1, fill, stroke, lw) {
    const off = 0.35;
    const a = wallPt(fr, side, u0, off, z0), b = wallPt(fr, side, u1, off, z0), c = wallPt(fr, side, u1, off, z1), d = wallPt(fr, side, u0, off, z1);
    G.fillPoly(ctx, [proj(a[0], a[1], a[2]), proj(b[0], b[1], b[2]), proj(c[0], c[1], c[2]), proj(d[0], d[1], d[2])], fill, stroke, lw);
  }
  /* draw windows / doors on whichever walls face the camera */
  function wallDetails(ctx, proj, b, items, lw) {
    const fr = frame(b.x, b.y, b.ang), hl = b.w / 2, hw = b.d / 2;
    for (const side of ['-R', 'R', 'F', '-F']) {
      if (!faceVisible(b.ang, side)) continue;
      const lim = (side === 'R' || side === '-R') ? hl : hw;
      for (const it of items) {
        if (it.side !== side) continue;
        const half = it.wd / 2;
        if (Math.abs(it.u) + half > lim - 1) continue;
        wallRect(ctx, proj, fr, side, it.u - half, it.u + half, it.z, it.z + it.zh, it.fill, it.stroke, lw);
        if (it.cross) {
          wallRect(ctx, proj, fr, side, it.u - 0.6, it.u + 0.6, it.z, it.z + it.zh, it.stroke, null, lw);
          wallRect(ctx, proj, fr, side, it.u - half, it.u + half, it.z + it.zh * 0.5 - 0.5, it.z + it.zh * 0.5 + 0.5, it.stroke, null, lw);
        }
      }
    }
  }
  function shadowPoly(ctx, proj, cx, cy, lx, ly, ang, offX, offY, a) {
    const fr = frame(cx, cy, ang);
    const pts = [[-lx / 2 + offX, -ly / 2 + offY], [lx / 2 + offX, -ly / 2 + offY], [lx / 2 + offX, ly / 2 + offY], [-lx / 2 + offX, ly / 2 + offY]];
    const s = pts.map(p => { const q = fr(p[0], p[1]); return proj(q[0], q[1], 0); });
    G.fillPoly(ctx, s, 'rgba(30,46,64,' + a + ')', null, 0);
  }
  function snowCap(ctx, proj, fr, pts, fill) {
    G.fillPoly(ctx, pts.map(p => proj(p[0], p[1], p[2])), fill || PAL.snow, null, 0);
  }

  /* ============================== BUILDINGS & BRIDGES ============================== */
  function drawBuildingDamageOverlay(ctx, proj, b, px) {
    const w = b.w || 30, d = b.d || 24, h = b.h || 14, ang = b.ang || 0;
    const lw = Math.max(0.8, (px || 2) * 0.5);
    const fr = frame(b.x, b.y, ang);
    if (b.round) {
      const r = b.r || 14;
      const p1 = fr(-r * 0.35, r * 0.72), p2 = fr(r * 0.3, r * 0.65);
      G.circle3(ctx, proj, p1[0], p1[1], h * 0.55, r * 0.32, 'rgba(24,26,28,0.68)', null, 0);
      G.circle3(ctx, proj, p2[0], p2[1], h * 0.85, r * 0.25, 'rgba(20,22,24,0.72)', null, 0);
      G.line3(ctx, proj, p1[0], p1[1], h * 0.2, p1[0] + 2, p1[1], h * 0.72, '#1a1d1f', lw * 1.6);
      return;
    }
    // charred blast scorch + cracks on visible front/side + broken roof holes
    if (faceVisible(ang, 'R')) {
      wallRect(ctx, proj, fr, 'R', -w * 0.22, -w * 0.02, h * 0.15, h * 0.76, 'rgba(22,24,26,0.78)', '#4e4740', lw);
      wallRect(ctx, proj, fr, 'R', w * 0.14, w * 0.3, h * 0.22, h * 0.58, 'rgba(26,24,22,0.62)', null, 0);
    }
    if (faceVisible(ang, 'F')) {
      wallRect(ctx, proj, fr, 'F', -d * 0.15, d * 0.12, h * 0.2, h * 0.7, 'rgba(22,24,26,0.75)', '#4e4740', lw);
    }
    // roof blast crater & dark charred rafters
    const r0 = fr(-w * 0.18, 0), r1 = fr(w * 0.18, d * 0.22);
    G.circle3(ctx, proj, r0[0], r0[1], h + 3, Math.min(w, d) * 0.22, 'rgba(24,26,28,0.78)', 'rgba(58,46,38,0.7)', lw);
    G.line3(ctx, proj, r0[0] - 4, r0[1], h + 2.6, r0[0] + 4, r0[1] + 2, h + 4.2, '#3d3026', lw * 1.4);
    G.circle3(ctx, proj, r1[0], r1[1], h + 2, Math.min(w, d) * 0.14, 'rgba(30,32,34,0.6)', null, 0);
  }

  function drawBuildingRuin(ctx, proj, b, px) {
    const ang = b.ang || 0, lw = Math.max(0.8, (px || 2) * 0.5);
    const fr = frame(b.x, b.y, ang);
    if (b.round) {
      const r = b.r || 14;
      shadowPoly(ctx, proj, b.x, b.y, r * 2.1, r * 2.1, ang, 4, 3, 0.18);
      G.circle3(ctx, proj, b.x, b.y, 0.2, r * 1.15, 'rgba(34,34,36,0.65)', null, 0);
      G.circle3(ctx, proj, b.x, b.y, 0.4, r * 0.78, 'rgba(20,20,22,0.75)', null, 0);
      G.prism(ctx, proj, b.x, b.y, r * 0.96, 0, 4.5, 10, '#494e52', { top: '#2c3032', lw, ang0: 0.25 });
      for (let k = 0; k < 5; k++) {
        const a = k * 1.25 + 0.4;
        const p = [b.x + Math.cos(a) * r * 0.65, b.y + Math.sin(a) * r * 0.65];
        G.box(ctx, proj, p[0], p[1], 0, 5.5, 3.2, 2.5 + (k % 3) * 1.6, ang + a, k % 2 ? '#595f64' : '#3d4245', { top: '#787e82', lw: lw * 0.8 });
      }
      G.circle3(ctx, proj, b.x - r * 0.35, b.y + r * 0.25, 2.8, r * 0.28, 'rgba(232,238,244,0.72)', null, 0);
      return;
    }
    const w = b.w || 40, d = b.d || 30, wallC = U.shade(b.col || PAL.brick, 0.54);
    shadowPoly(ctx, proj, b.x, b.y, w + 4, d + 4, ang, 4, 3, 0.18);
    // scorched ash pad
    G.box(ctx, proj, b.x, b.y, 0, w + 4, d + 4, 1.1, ang, '#2d2d2f', { top: '#3a3b3d', lw: lw * 0.8, stroke: 'rgba(18,22,24,0.45)' });
    const c1 = fr(-w * 0.12, d * 0.06);
    G.circle3(ctx, proj, c1[0], c1[1], 1.2, Math.min(w, d) * 0.34, 'rgba(18,20,22,0.72)', null, 0);
    // broken perimeter wall stumps
    const stumps = [
      [-w * 0.34, -d * 0.36, w * 0.32, 4.2, 6.2],
      [w * 0.3, -d * 0.36, w * 0.34, 4.2, 7.6],
      [-w * 0.32, d * 0.36, w * 0.36, 4.2, 5.4],
      [w * 0.32, d * 0.36, w * 0.3, 4.2, 4.8],
      [-w * 0.42, 0, 4.2, d * 0.48, 6.5],
      [w * 0.42, 0, 4.2, d * 0.42, 5.0],
    ];
    for (let k = 0; k < stumps.length; k++) {
      const s = stumps[k], p = fr(s[0], s[1]);
      G.box(ctx, proj, p[0], p[1], 1.0, s[2], s[3], s[4], ang, wallC, { top: k % 2 ? '#8f8b84' : '#65625e', lw: lw * 0.85 });
    }
    // fallen charred roof beams & debris mounds
    for (let k = 0; k < 4; k++) {
      const a0 = fr(-w * 0.28 + k * w * 0.14, -d * 0.22), a1 = fr(-w * 0.1 + k * w * 0.12, d * 0.24);
      G.line3(ctx, proj, a0[0], a0[1], 2.2, a1[0], a1[1], 4.8 + (k % 2) * 2.2, '#3a2d24', lw * 2.0);
    }
    const m1 = fr(-w * 0.18, -d * 0.12), m2 = fr(w * 0.18, d * 0.14);
    G.box(ctx, proj, m1[0], m1[1], 1.1, 8, 6, 3.2, ang + 0.4, '#5e5a56', { top: PAL.snowShade, lw: lw * 0.7 });
    G.box(ctx, proj, m2[0], m2[1], 1.1, 7, 5.5, 2.6, ang - 0.3, '#524f4b', { top: '#78726a', lw: lw * 0.7 });
  }

  M.drawBuilding = function (ctx, proj, b, px) {
    if (b.dmgState === 2) { drawBuildingRuin(ctx, proj, b, px); return; }
    const col = b.dmgState === 1 ? U.shade(b.col || PAL.wood, 0.74) : (b.col || PAL.wood);
    const ang = b.ang || 0, w = b.w, d = b.d, h = b.h;
    const lw = Math.max(0.8, (px || 2) * 0.5);
    const fr = frame(b.x, b.y, ang);
    const top = b.h + 0;
    const sh = Math.min(22, 6 + h * 0.45);
    shadowPoly(ctx, proj, b.x, b.y, w, d, ang, sh * 0.55, sh * 0.42, 0.20);

    switch (b.t) {
      case 'house': {
        const roofH = d * 0.48;
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
        // stone foundation
        G.box(ctx, proj, b.x, b.y, 0, w + 3, d + 3, 3, ang, PAL.stone, { lw });
        G.gable(ctx, proj, b.x, b.y, h, w + 6, d + 7, roofH, ang, PAL.roofWood, {
          lw, slopeA: U.mix(PAL.snow, PAL.roofWood, 0.12), slopeB: U.mix(PAL.snow, '#c3d2df', 0.35), gableA: U.shade(col, 0.82), gableB: U.shade(col, 0.7),
        });
        // ridge snow highlight
        G.line3(ctx, proj, ...fr(-w / 2 - 3, 0), h + roofH + 0.6, ...fr(w / 2 + 3, 0), h + roofH + 0.6, '#ffffff', lw * 1.3);
        // eave snow lip
        const eA = fr(-w / 2 - 2, d / 2 + 4), eB = fr(w / 2 + 2, d / 2 + 4);
        G.line3(ctx, proj, eA[0], eA[1], h + 0.4, eB[0], eB[1], h + 0.4, '#f6fafc', lw * 2);
        // chimney
        const ch = fr(w * 0.22, -d * 0.12), ch2 = fr(w * 0.22, -d * 0.12);
        G.box(ctx, proj, ch[0], ch[1], h + roofH * 0.45, 5.5, 5.5, roofH * 0.85 + 4, ang, PAL.brickDark, { top: PAL.snow, lw });
        // windows & door
        const items = b.win || [
          { side: 'R', u: -w * 0.26, z: h * 0.34, wd: 8, zh: h * 0.42, fill: PAL.glass, stroke: '#d8d3c4', cross: true },
          { side: 'R', u: w * 0.26, z: h * 0.34, wd: 8, zh: h * 0.42, fill: b.lit ? PAL.glassLit : PAL.glass, stroke: '#d8d3c4', cross: true },
          { side: 'R', u: 0, z: 0.5, wd: 8.5, zh: h * 0.68, fill: PAL.door, stroke: '#c9bfa8' },
          { side: 'F', u: 0, z: h * 0.38, wd: 7, zh: h * 0.38, fill: PAL.glass, stroke: '#d8d3c4', cross: true },
          { side: '-F', u: 0, z: h * 0.38, wd: 7, zh: h * 0.38, fill: PAL.glass, stroke: '#d8d3c4', cross: true },
        ];
        wallDetails(ctx, proj, b, items, lw);
        break;
      }
      case 'barn': {
        const roofH = d * 0.62;
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
        G.box(ctx, proj, b.x, b.y, 0, w + 3, d + 3, 2.5, ang, PAL.stone, { lw });
        G.gable(ctx, proj, b.x, b.y, h, w + 7, d + 8, roofH, ang, PAL.roofWood, {
          lw, slopeA: U.mix(PAL.snow, '#7c6a5e', 0.16), slopeB: U.mix(PAL.snow, '#b7c8d6', 0.4), gableA: U.shade(col, 0.84), gableB: U.shade(col, 0.7),
        });
        const eA = fr(-w / 2 - 3, d / 2 + 5), eB = fr(w / 2 + 3, d / 2 + 5);
        G.line3(ctx, proj, eA[0], eA[1], h + 0.4, eB[0], eB[1], h + 0.4, '#f6fafc', lw * 2.2);
        // big barn doors on the +R wall with white X
        if (faceVisible(ang, 'R')) {
          wallRect(ctx, proj, fr, 'R', -10, 10, 0.5, h * 0.82, '#5a3a2e', '#d9cfc0', lw);
          wallRect(ctx, proj, fr, 'R', -10, 10, h * 0.40, h * 0.40 + 1, '#d9cfc0', null, lw);
          // white cross braces
          const a = wallPt(fr, 'R', -10, 0.6, 0.5), bb = wallPt(fr, 'R', 10, 0.6, h * 0.82);
          G.line3(ctx, proj, a[0], a[1], a[2], bb[0], bb[1], bb[2], '#d9cfc0', lw);
          const c = wallPt(fr, 'R', -10, 0.6, h * 0.82), dd = wallPt(fr, 'R', 10, 0.6, 0.5);
          G.line3(ctx, proj, c[0], c[1], c[2], dd[0], dd[1], dd[2], '#d9cfc0', lw);
          // hay loft window
          wallRect(ctx, proj, fr, 'R', -4, 4, h * 0.86, h * 1.12, '#3a2b22', '#d9cfc0', lw);
        }
        if (faceVisible(ang, 'F')) {
          wallRect(ctx, proj, fr, 'F', 0, 0, 0, 0, null, null, lw);
          // hay loft opening in gable
          const fs = frame(b.x, b.y, ang);
          const p1 = fs(w / 2 + 0.5, -4), p2 = fs(w / 2 + 0.5, 4), p3 = fs(w / 2 + 0.5, 3), p4 = fs(w / 2 + 0.5, -3);
          G.fillPoly(ctx, [proj(p1[0], p1[1], h + 4), proj(p2[0], p2[1], h + 4), proj(p3[0], p3[1], h + 4 + roofH * 0.55), proj(p4[0], p4[1], h + 4 + roofH * 0.55)], '#3a2b22', '#d9cfc0', lw);
        }
        break;
      }
      case 'warehouse': {
        const roofH = d * 0.22;
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
        // roof band
        G.gable(ctx, proj, b.x, b.y, h, w + 5, d + 5, roofH, ang, PAL.roofMetal, {
          lw, slopeA: U.mix(PAL.snow, PAL.roofMetal, 0.22), slopeB: U.mix(PAL.snow, '#b9cad8', 0.4), gableA: U.shade(col, 0.8), gableB: U.shade(col, 0.68),
        });
        // roof ribs (visible slope strips)
        if (faceVisible(ang, 'R')) {
          for (let i = -w / 2 + 10; i < w / 2; i += 16) {
            const a = fr(i, d / 2 + 2.5), bb = fr(i, 0);
            G.line3(ctx, proj, a[0], a[1], h + 0.6, bb[0], bb[1], h + roofH + 0.4, 'rgba(90,105,120,0.45)', lw);
          }
        }
        // big roller doors on walls
        const items = [];
        if (w >= 90) {
          items.push({ side: 'R', u: -w * 0.24, z: 0.5, wd: 24, zh: h * 0.72, fill: PAL.steelDark, stroke: '#c8d0d6' });
          items.push({ side: 'R', u: w * 0.24, z: 0.5, wd: 24, zh: h * 0.72, fill: PAL.steelDark, stroke: '#c8d0d6' });
        } else {
          items.push({ side: 'R', u: 0, z: 0.5, wd: 22, zh: h * 0.72, fill: PAL.steelDark, stroke: '#c8d0d6' });
        }
        items.push({ side: 'R', u: 0, z: h * 0.8, wd: w * 0.6, zh: h * 0.12, fill: '#263640', stroke: '#b9c4cc' });
        items.push({ side: 'F', u: 0, z: h * 0.45, wd: 12, zh: h * 0.3, fill: PAL.glass, stroke: '#c8d0d6', cross: true });
        wallDetails(ctx, proj, b, items, lw);
        // snow apron on roof edge
        const eA = fr(-w / 2 - 2, d / 2 + 3), eB = fr(w / 2 + 2, d / 2 + 3);
        G.line3(ctx, proj, eA[0], eA[1], h + 0.5, eB[0], eB[1], h + 0.5, '#f6fafc', lw * 2);
        break;
      }
      case 'hall': {
        const roofH = d * 0.34;
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
        G.box(ctx, proj, b.x, b.y, 0, w + 4, d + 4, 3, ang, PAL.stone, { lw });
        // mid cornice
        G.box(ctx, proj, b.x, b.y, h * 0.52, w + 2, d + 2, 2, ang, PAL.stone, { lw });
        G.gable(ctx, proj, b.x, b.y, h, w + 7, d + 7, roofH, ang, PAL.roofMetal, {
          lw, slopeA: U.mix(PAL.snow, '#8b6f5e', 0.10), slopeB: U.mix(PAL.snow, '#b7c8d6', 0.4), gableA: U.shade(col, 0.82), gableB: U.shade(col, 0.68),
        });
        // rows of tall windows
        const items = [];
        const n = 5;
        for (let k = 0; k < n; k++) {
          const u = (k - (n - 1) / 2) * (w * 0.8 / n);
          if (k === 2) continue;
          items.push({ side: 'R', u, z: 3.5, wd: 7.5, zh: h * 0.36, fill: PAL.glass, stroke: '#d9cfbf', cross: true });
          items.push({ side: 'R', u, z: h * 0.6, wd: 7.5, zh: h * 0.3, fill: (k % 2 ? PAL.glassLit : PAL.glass), stroke: '#d9cfbf', cross: true });
        }
        items.push({ side: 'R', u: 0, z: 0.5, wd: 12, zh: h * 0.42, fill: PAL.door, stroke: '#d9cfbf' });
        items.push({ side: 'F', u: 0, z: 4, wd: 8, zh: h * 0.3, fill: PAL.glass, stroke: '#d9cfbf', cross: true });
        items.push({ side: 'F', u: 0, z: h * 0.6, wd: 8, zh: h * 0.26, fill: PAL.glassLit, stroke: '#d9cfbf', cross: true });
        wallDetails(ctx, proj, b, items, lw);
        // clock tower at local -w/2 + 6, 0
        const tc = fr(-w / 2 + 8, -d * 0.05);
        const th = h + roofH + 12;
        G.box(ctx, proj, tc[0], tc[1], 0, 20, 20, th, ang, U.shade(col, 0.94), { lw });
        G.box(ctx, proj, tc[0], tc[1], th, 22, 22, 2.5, ang, PAL.stone, { lw });
        // pyramid roof
        G.prism(ctx, proj, tc[0], tc[1], 15.5, th + 2.5, 15, 4, PAL.roofMetal, { rTop: 0.4, ang0: ang + Math.PI / 4, top: PAL.snow, lw, stroke: 'rgba(22,30,36,0.3)' });
        // clock face on +R side
        const cf = wallPt(frame(tc[0], tc[1], ang), 'R', 0, 10.6, th - 9);
        G.circle3(ctx, proj, cf[0], cf[1], cf[2], 5.4, '#f3efe0', '#3b3a33', lw);
        const cc = [cf[0], cf[1], cf[2]];
        const cp = proj(cc[0], cc[1], cc[2]);
        ctx.strokeStyle = '#2e2c27'; ctx.lineWidth = Math.max(1, lw); ctx.beginPath(); ctx.moveTo(cp[0], cp[1]); ctx.lineTo(cp[0] + 0.5, cp[1] - 4 * (px || 2) * 0.42); ctx.moveTo(cp[0], cp[1]); ctx.lineTo(cp[0] + 3.5 * (px || 2) * 0.4, cp[1] + 1); ctx.stroke();
        break;
      }
      case 'factory': {
        const roofH = d * 0.24;
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
        G.box(ctx, proj, b.x, b.y, 0, w + 3, d + 3, 2.5, ang, PAL.concreteDark, { lw });
        G.gable(ctx, proj, b.x, b.y, h, w + 4, d + 4, roofH, ang, PAL.roofMetal, {
          lw, slopeA: U.mix(PAL.snow, '#6a5f58', 0.2), slopeB: U.mix(PAL.snow, '#b7c8d6', 0.4), gableA: U.shade(col, 0.8), gableB: U.shade(col, 0.66),
        });
        // sawtooth roof ridges on visible slope
        if (faceVisible(ang, 'R')) {
          for (let i = -w / 2 + 12; i < w / 2; i += 18) {
            const a = fr(i, d / 2 + 2), bb = fr(i, 0);
            G.line3(ctx, proj, a[0], a[1], h + 0.5, bb[0], bb[1], h + roofH + 0.4, 'rgba(80,92,104,0.45)', lw);
          }
        }
        const items = [];
        for (let k = 0; k < 4; k++) items.push({ side: 'R', u: (k - 1.5) * (w * 0.8 / 4), z: h * 0.34, wd: 13, zh: h * 0.36, fill: k === 1 ? PAL.glassLit : PAL.glass, stroke: '#d6cfc2', cross: true });
        items.push({ side: 'R', u: -w * 0.3, z: 0.5, wd: 12, zh: h * 0.62, fill: PAL.steelDark, stroke: '#bfc7cd' });
        wallDetails(ctx, proj, b, items, lw);
        // chimney at local +w*0.3, -d*0.2
        const c = fr(w * 0.31, -d * 0.15);
        const chH = h + 30;
        G.prism(ctx, proj, c[0], c[1], 6.2, h + roofH * 0.5, chH - h - roofH * 0.5 + 6, 8, '#8a5648', { top: '#3a3230', lw });
        G.prism(ctx, proj, c[0], c[1], 7.2, chH - 4, 4, 8, '#8a5648', { top: PAL.snow, lw });
        G.prism(ctx, proj, c[0], c[1], 7.6, h + roofH * 0.5, 3, 8, '#6e463c', { top: '#8a5648', lw });
        // steam puffs
        for (let k = 0; k < 3; k++) {
          const zz = chH + 6 + k * 7, ox = 3 + k * 4;
          G.circle3(ctx, proj, c[0] + ox, c[1] - ox * 0.4, zz, 6 + k * 2.4, 'rgba(244,248,251,' + (0.55 - k * 0.15) + ')', null, 0);
        }
        break;
      }
      case 'bunker': {
        const tm = TEAMS[b.team || 'p'];
        shadowPoly(ctx, proj, b.x, b.y, w, d, ang, 8, 6, 0.22);
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, PAL.concrete, { lw });
        // sloped front added as second smaller box + roof lip
        G.box(ctx, proj, b.x, b.y, 0, w + 4, d + 4, 3, ang, PAL.concreteDark, { lw });
        G.box(ctx, proj, b.x, b.y, h, w * 0.72, d * 0.7, 4, ang, U.shade(PAL.concrete, 0.9), { top: PAL.snow, lw });
        // firing slits on visible walls
        wallDetails(ctx, proj, b, [
          { side: 'R', u: -w * 0.22, z: h * 0.52, wd: w * 0.26, zh: 2.6, fill: '#1b262c', stroke: '#b9c0c2' },
          { side: 'R', u: w * 0.22, z: h * 0.52, wd: w * 0.26, zh: 2.6, fill: '#1b262c', stroke: '#b9c0c2' },
          { side: 'F', u: 0, z: h * 0.25, wd: 9, zh: h * 0.55, fill: '#33424a', stroke: '#aab3b7' },
        ], lw);
        // team stripe
        if (faceVisible(ang, 'R')) wallRect(ctx, proj, fr, 'R', -w * 0.46, -w * 0.36, 0.6, h * 0.9, tm.hull, null, lw);
        // antenna mast
        const a = fr(-w * 0.28, -d * 0.15);
        G.line3(ctx, proj, a[0], a[1], h + 4, a[0], a[1], h + 40, '#3c474e', lw * 1.4);
        G.line3(ctx, proj, a[0] - 7, a[1], h + 32, a[0] + 7, a[1], h + 32, '#3c474e', lw * 1.2);
        G.line3(ctx, proj, a[0] - 4, a[1], h + 37, a[0] + 4, a[1], h + 37, '#3c474e', lw * 1.2);
        G.circle3(ctx, proj, a[0], a[1], h + 41, 1.8, '#d4553f', null, 0);
        break;
      }
      case 'tent': {
        const tm = TEAMS[b.team || 'p'];
        shadowPoly(ctx, proj, b.x, b.y, w, d, ang, 5, 4, 0.18);
        const roofH = d * 0.55;
        G.gable(ctx, proj, b.x, b.y, 0, w, d, roofH, ang, tm.canvas, {
          lw, slopeA: U.mix(PAL.snow, tm.canvas, 0.34), slopeB: U.mix(tm.canvas, '#8fa0ac', 0.4), gableA: U.shade(tm.canvas, 0.86), gableB: tm.canvasDark,
        });
        // snow along ridge & slope
        const rA = fr(-w / 2 + 3, 0), rB = fr(w / 2 - 3, 0);
        G.line3(ctx, proj, rA[0], rA[1], roofH + 0.5, rB[0], rB[1], roofH + 0.5, '#f7fafc', Math.max(1.5, (px || 2) * 1.1));
        if (faceVisible(ang, 'R')) {
          const s1 = fr(-w * 0.2, d * 0.28), s2 = fr(w * 0.22, d * 0.28);
          G.line3(ctx, proj, s1[0], s1[1], roofH * 0.47, s2[0], s2[1], roofH * 0.47, 'rgba(248,251,253,0.85)', Math.max(1.5, (px || 2) * 0.9));
        }
        // dark doorway on visible gable end
        for (const side of ['F', '-F']) {
          if (!faceVisible(ang, side)) continue;
          wallRect(ctx, proj, fr, side, -d * 0.17, d * 0.17, 0.3, roofH * 0.62, '#232d2b', '#8f9b91', lw);
        }
        // guy ropes
        const g1 = fr(w / 2 + 10, d * 0.2), g2 = fr(-w / 2 - 10, -d * 0.15), e1 = fr(w / 2, d * 0.1), e2 = fr(-w / 2, -d * 0.05);
        G.line3(ctx, proj, g1[0], g1[1], 0, e1[0], e1[1], roofH * 0.6, 'rgba(70,80,86,0.55)', lw);
        G.line3(ctx, proj, g2[0], g2[1], 0, e2[0], e2[1], roofH * 0.6, 'rgba(70,80,86,0.55)', lw);
        break;
      }
      case 'watch': {
        const tm = TEAMS[b.team || 'p'];
        shadowPoly(ctx, proj, b.x, b.y, 18, 18, ang, 8, 6, 0.2);
        const base = 9, topW = 6.5, H = 25;
        // 4 legs
        for (const [ii, jj] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const a = fr(ii * base, jj * base), c = fr(ii * topW, jj * topW);
          G.line3(ctx, proj, a[0], a[1], 0, c[0], c[1], H, PAL.woodDark, Math.max(1.6, (px || 2) * 1.15));
        }
        // cross braces
        for (const s of [-1, 1]) {
          const a = fr(-base * s, base), c = fr(topW * s, topW), d1 = fr(-base * s, -base), e = fr(topW * s, -topW);
          G.line3(ctx, proj, a[0], a[1], 4, c[0], c[1], H * 0.55, PAL.wood, lw);
          G.line3(ctx, proj, a[0], a[1], H * 0.5, d1[0], d1[1], H * 0.5, PAL.wood, lw);
          G.line3(ctx, proj, e[0], e[1], H * 0.5, c[0], c[1], H, PAL.wood, lw);
        }
        // platform
        G.box(ctx, proj, b.x, b.y, H, 17, 17, 2.4, ang, PAL.wood, { lw });
        // cabin walls half height + team stripe
        G.box(ctx, proj, b.x, b.y, H + 2.4, 15, 15, 7, ang, tm.canvasDark, { top: PAL.snow, lw });
        // roof
        G.prism(ctx, proj, b.x, b.y, 12.5, H + 9.4, 8, 4, PAL.roofWood, { rTop: 0.5, ang0: ang + Math.PI / 4, top: PAL.snow, lw });
        // railing posts
        for (const [ii, jj] of [[-8, -8], [8, -8], [8, 8], [-8, 8]]) {
          const p = fr(ii, jj);
          G.line3(ctx, proj, p[0], p[1], H + 2.4, p[0], p[1], H + 7, '#d9d2c2', lw);
        }
        // tiny light
        G.circle3(ctx, proj, b.x, b.y, H + 13, 1.6, '#ffd98a', null, 0);
        break;
      }
      case 'silo': {
        const r = b.r || 13, hh = b.h || 34;
        shadowPoly(ctx, proj, b.x, b.y, r * 1.8, r * 1.8, ang, 7, 5, 0.2);
        G.prism(ctx, proj, b.x, b.y, r, 0, hh, 12, '#b8bfc4', { top: '#9aa5ad', lw, ang0: 0.2 });
        // bands
        for (let z = 8; z < hh; z += 12) {
          const p1 = [b.x + Math.cos(ang + 2.2) * r, b.y + Math.sin(ang + 2.2) * r];
          G.prism(ctx, proj, b.x, b.y, r + 0.5, z, 1.6, 12, '#8e9aa3', { top: null, lw: 0, stroke: 'rgba(60,72,82,0.35)' });
        }
        G.prism(ctx, proj, b.x, b.y, r * 1.05, hh, r * 0.62, 12, PAL.snowShade, { rTop: r * 0.25, top: PAL.snow, lw, ang0: 0.2 });
        break;
      }
      case 'fueltank': {
        const r = b.r || 16, hh = b.h || 22;
        shadowPoly(ctx, proj, b.x, b.y, r * 1.9, r * 1.9, ang, r * 0.5, r * 0.38, 0.2);
        G.prism(ctx, proj, b.x, b.y, r, 0, hh, 14, b.col || '#a9b3b8', { top: '#c9d2d6', lw, ang0: 0.15 });
        // rust band
        G.prism(ctx, proj, b.x, b.y, r + 0.4, hh * 0.45, 2.2, 14, b.band || '#9c6b58', { top: null, lw: 0, stroke: 'rgba(60,60,60,0.25)' });
        // snow dome
        G.prism(ctx, proj, b.x, b.y, r * 1.02, hh, r * 0.36, 14, '#d7e2ea', { rTop: r * 0.32, top: PAL.snow, lw, ang0: 0.15 });
        // ladder on +R side
        const p1 = [b.x + Math.cos(ang + 1.57) * (r + 0.4), b.y + Math.sin(ang + 1.57) * (r + 0.4)];
        G.line3(ctx, proj, p1[0] - 2, p1[1], 0, p1[0] - 2, p1[1], hh, '#55616a', lw);
        G.line3(ctx, proj, p1[0] + 2, p1[1], 0, p1[0] + 2, p1[1], hh, '#55616a', lw);
        break;
      }
      case 'watertower': {
        shadowPoly(ctx, proj, b.x, b.y, 20, 20, ang, 12, 9, 0.18);
        const legs = 9, H = 26;
        for (const [ii, jj] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) {
          const p = fr(ii * legs, jj * legs * 0.85);
          G.line3(ctx, proj, p[0], p[1], 0, p[0], p[1], H, '#5f4c3e', Math.max(1.6, (px || 2) * 1.15));
        }
        for (const s of [-1, 1]) {
          const a = fr(-legs * s, legs * 0.85), c = fr(legs * s, legs * 0.85);
          G.line3(ctx, proj, a[0], a[1], 8, c[0], c[1], 16, '#6d5847', lw);
          G.line3(ctx, proj, a[0], a[1], 16, c[0], c[1], 8, '#6d5847', lw);
        }
        G.prism(ctx, proj, b.x, b.y, 13.5, H, 17, 12, '#8d8478', { top: '#6f6a63', lw, ang0: 0.2 });
        G.prism(ctx, proj, b.x, b.y, 15.2, H + 17, 8.5, 12, PAL.snowShade, { rTop: 0.6, top: PAL.snow, lw, ang0: 0.2 });
        G.prism(ctx, proj, b.x, b.y, 14.2, H + 12, 1.8, 12, '#5f6b74', { top: null, lw: 0, stroke: 'rgba(40,50,60,0.3)' });
        // pipe
        const pp = fr(14, 0);
        G.line3(ctx, proj, b.x, b.y, 0, pp[0], pp[1], 0, '#55616a', Math.max(1.5, (px || 2) * 0.9));
        G.line3(ctx, proj, pp[0], pp[1], 0, pp[0], pp[1], H * 0.55, '#55616a', lw * 2);
        break;
      }
      default: {
        G.box(ctx, proj, b.x, b.y, 0, w, d, h, ang, col, { lw });
      }
    }
    if (b.dmgState === 1) drawBuildingDamageOverlay(ctx, proj, b, px);
  };

  /* ============================== BRIDGES ============================== */
  M.drawBridge = function (ctx, proj, br, px) {
    const ang = br.ang || 0, fr = frame(br.x, br.y, ang), hl = 54, hw = 23;
    const lw = Math.max(1, (px || 1) * 1.4);
    if (br.destroyed) {
      // intact stone abutments on both banks + shattered wooden decking & river gap
      for (const s of [-1, 1]) {
        const ab = fr(s * (hl - 10), 0);
        G.box(ctx, proj, ab[0], ab[1], 0, 20, hw * 2.05, 5.5, ang, '#5b6369', { top: '#7d858b', lw: lw * 0.8 });
        // splintered beams sticking over the gap
        for (const jj of [-13, -4, 5, 13]) {
          const p0 = fr(s * (hl - 18), jj), p1 = fr(s * (hl - 32 - Math.abs(jj % 7)), jj + (jj > 0 ? 1 : -1));
          G.line3(ctx, proj, p0[0], p0[1], 4.8, p1[0], p1[1], 1.2, '#4c3e32', Math.max(1.5, lw * 1.4));
        }
        G.circle3(ctx, proj, ab[0], ab[1], 5.6, 8, 'rgba(26,28,30,0.55)', null, 0);
      }
      return;
    }
    // intact bridge
    const sh = [fr(-hl + 5, -hw + 6), fr(hl + 5, -hw + 6), fr(hl + 5, hw + 6), fr(-hl + 5, hw + 6)].map(p => proj(p[0], p[1], 0));
    G.fillPoly(ctx, sh, 'rgba(30,44,60,0.22)', null, 0);
    const base = [fr(-hl, -hw), fr(hl, -hw), fr(hl, hw), fr(-hl, hw)].map(p => proj(p[0], p[1], 1.2));
    G.fillPoly(ctx, base, '#6b747a', '#4e575d', Math.max(1.4, lw * 1.2));
    const deck = [fr(-hl + 2, -hw + 3), fr(hl - 2, -hw + 3), fr(hl - 2, hw - 3), fr(-hl + 2, hw - 3)].map(p => proj(p[0], p[1], 1.6));
    G.fillPoly(ctx, deck, br.hp < br.maxHp * 0.65 ? '#7e8385' : '#9ea5a7', null, 0);
    ctx.strokeStyle = 'rgba(72,80,84,0.52)'; ctx.lineWidth = Math.max(1, lw * 0.9);
    ctx.beginPath();
    for (let i = -hl + 6; i <= hl - 6; i += 8) {
      const a = P3(fr, proj, i, -hw + 4, 1.8), b = P3(fr, proj, i, hw - 4, 1.8);
      ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]);
    }
    ctx.stroke();
    // snow + railings
    for (const j of [-hw + 2.5, hw - 2.5]) line3l(ctx, fr, proj, [-hl + 3, j, 2.2], [hl - 3, j, 2.2], 'rgba(244,248,252,0.85)', Math.max(2, lw * 2.2));
    for (const j of [-hw, hw]) line3l(ctx, fr, proj, [-hl, j, 3.2], [hl, j, 3.2], '#3f484e', Math.max(1.5, lw * 1.5));
    if (br.hp < br.maxHp * 0.72) {
      const sc = fr(-8, 2);
      G.circle3(ctx, proj, sc[0], sc[1], 2.0, 12, 'rgba(28,28,30,0.5)', null, 0);
    }
  };

  /* ============================== TREES ============================== */
  M.drawTree = function (ctx, proj, kind, seed, px) {
    const rnd = U.rng(seed * 7919 + 17);
    const s = 0.85 + rnd() * 0.4;
    const lw = Math.max(0.8, (px || 2) * 0.45);
    // ground shadow
    const sh = [[-8 * s, -4 * s], [12 * s, -2 * s], [16 * s, 6 * s], [-4 * s, 9 * s]];
    G.fillPoly(ctx, sh.map(p => proj(p[0] + 10 * s, p[1] + 6 * s, 0)), 'rgba(34,52,72,0.17)', null, 0);
    if (kind === 'pine') {
      // trunk
      G.prism(ctx, proj, 0, 0, 2.4 * s, 0, 10 * s, 6, PAL.trunk, { top: PAL.trunk, lw, stroke: 'rgba(30,24,20,0.3)' });
      const tiers = 4;
      for (let t = 0; t < tiers; t++) {
        const f = t / (tiers - 1);
        const r = (15 - f * 9.5) * s, z0 = (5 + t * 8.5) * s, hh = (14 - f * 3) * s;
        const jx = (rnd() - 0.5) * 2 * s, jy = (rnd() - 0.5) * 2 * s;
        const col = t % 2 ? PAL.pine : PAL.pineDark;
        G.prism(ctx, proj, jx, jy, r, z0, hh, 7, col, { rTop: 0.6, ang0: seed * 0.7 + t * 0.5, top: null, lw, stroke: 'rgba(22,36,32,0.3)' });
        // snow cap on this tier
        G.prism(ctx, proj, jx, jy + 0.6, r * 0.80, z0 + hh * 0.36, hh * 0.66, 7, PAL.pineSnow, { rTop: 0.4, ang0: seed * 0.7 + t * 0.5 + 0.12, top: '#fbfdfe', lw: 0, stroke: 'rgba(150,175,196,0.35)' });
        // snow blob on the sunlit side
        G.circle3(ctx, proj, -r * 0.36, r * 0.1, z0 + hh * 0.2, r * 0.28, 'rgba(250,252,254,0.95)', null, 0);
      }
    } else {
      // snowy fluffy tree (birch / snow-laden crown)
      G.prism(ctx, proj, 0, 0, 2.2 * s, 0, 22 * s, 6, '#6b5847', { top: '#6b5847', lw: lw, stroke: 'rgba(30,24,20,0.3)' });
      // branches
      for (let k = 0; k < 4; k++) {
        const a = rnd() * Math.PI * 2, len = (7 + rnd() * 7) * s;
        G.line3(ctx, proj, 0, 0, (11 + k * 3) * s, Math.cos(a) * len, Math.sin(a) * len, (22 + rnd() * 8) * s, '#6b5847', lw * 1.3);
      }
      const blobs = 8;
      const pts = [];
      for (let k = 0; k < blobs; k++) {
        const a = k / blobs * Math.PI * 2 + rnd() * 0.6;
        const rr = (4 + rnd() * 7) * s;
        pts.push({ x: Math.cos(a) * rr, y: Math.sin(a) * rr * 0.8, z: (22 + rnd() * 12) * s, r: (8 + rnd() * 4.5) * s });
      }
      pts.push({ x: 0, y: 0, z: 33 * s, r: 9.5 * s });
      pts.push({ x: -3 * s, y: 1 * s, z: 26 * s, r: 9 * s });
      pts.sort((a, b) => (a.y * 0.6 + a.z * 0.2) - (b.y * 0.6 + b.z * 0.2));
      for (const p of pts) {
        // shade underside first
        G.circle3(ctx, proj, p.x + 1.5 * s, p.y + 2 * s, p.z - 2.5 * s, p.r * 1.02, '#b9cad9', null, 0);
        G.circle3(ctx, proj, p.x, p.y, p.z, p.r * 0.95, '#e6eef4', null, 0);
        G.circle3(ctx, proj, p.x - p.r * 0.28, p.y - p.r * 0.25, p.z + p.r * 0.3, p.r * 0.55, '#f9fcfe', null, 0);
      }
    }
  };

  /* ============================== PROPS ============================== */
  M.drawProp = function (ctx, proj, p, px) {
    const lw = Math.max(0.8, (px || 2) * 0.5), ang = p.ang || 0;
    const fr = frame(0, 0, ang);
    const t = p.t;
    if (t === 'sandbag') {
      shadowPoly(ctx, proj, 0, 0, 24, 9, ang, 4, 3, 0.18);
      const bags = [[-8, 0, 0, 8, 5.5, 4.4], [0, 0.5, 0, 8, 5.5, 4.4], [8, 0, 0, 8, 5.5, 4.4], [-4, -0.4, 4.4, 8, 5.5, 4], [4, -0.2, 4.4, 8, 5.5, 4], [0, -0.3, 8.2, 8, 5.5, 3.6]];
      for (const b of bags) {
        const q = fr(b[0], b[1]);
        G.box(ctx, proj, q[0], q[1], b[2], b[3], b[4], b[5], ang, '#9a8b6c', { top: '#eef3f7', lw: lw * 0.9 });
      }
    } else if (t === 'crates') {
      shadowPoly(ctx, proj, 0, 0, 20, 16, ang, 4, 3, 0.18);
      let q = fr(-4, -2);
      G.box(ctx, proj, q[0], q[1], 0, 10, 9, 8, ang, '#8a6a46', { top: '#f1f5f8', lw });
      q = fr(5, 2);
      G.box(ctx, proj, q[0], q[1], 0, 9, 9, 7, ang + 0.2, '#7a5c3c', { top: '#e9eff5', lw });
      q = fr(-3, -1);
      G.box(ctx, proj, q[0], q[1], 8, 8, 8, 6.5, ang + 0.35, '#92714c', { top: '#f4f8fa', lw });
    } else if (t === 'barrels') {
      const pts = [[-3, 0], [3.5, 2], [0, 6.5]];
      for (const b of pts) {
        const q = fr(b[0], b[1]);
        G.prism(ctx, proj, q[0], q[1], 3.6, 0, 8, 8, p.col || '#55633f', { top: PAL.snow, lw: lw * 0.9, ang0: 0.3 });
      }
    } else if (t === 'hay') {
      shadowPoly(ctx, proj, 0, 0, 20, 15, ang, 4, 3, 0.16);
      G.box(ctx, proj, 0, 0, 0, 17, 13, 11, ang, '#b9995c', { top: '#e9e2cc', lw });
      const q = fr(11, -9);
      G.box(ctx, proj, q[0], q[1], 0, 15, 12, 10, ang + 0.25, '#c2a266', { top: '#f2f5f3', lw });
    } else if (t === 'fence') {
      const len = p.len || 34;
      for (let i = -len / 2; i <= len / 2 + 0.1; i += len / 3) {
        const q = fr(i, 0);
        G.box(ctx, proj, q[0], q[1], 0, 2.6, 2.6, 9, ang, '#6a5544', { top: PAL.snow, lw: lw * 0.9 });
      }
      for (const z of [3.2, 6.8]) {
        const a = fr(-len / 2, 0), b = fr(len / 2, 0);
        G.line3(ctx, proj, a[0], a[1], z, b[0], b[1], z, '#7d6652', Math.max(1.4, (px || 2) * 0.85));
      }
    } else if (t === 'pole') {
      G.line3(ctx, proj, 0, 0, 0, 0, 0, 26, '#5c4b3e', Math.max(1.6, (px || 2) * 0.95));
      const a = fr(0, -7), b = fr(0, 7);
      G.line3(ctx, proj, a[0], a[1], 23, b[0], b[1], 23, '#5c4b3e', Math.max(1.4, (px || 2) * 0.8));
      G.line3(ctx, proj, a[0], a[1], 25.2, b[0], b[1], 25.2, '#eef3f7', Math.max(1.4, (px || 2) * 1.0));
    } else if (t === 'container') {
      shadowPoly(ctx, proj, 0, 0, 36, 17, ang, 5, 4, 0.2);
      G.box(ctx, proj, 0, 0, 0, 34, 15, 13, ang, p.col || '#8a5b4c', { top: '#edf2f6', lw });
      for (let i = -13; i <= 13; i += 6.5) {
        if (!faceVisible(ang, 'R')) break;
        const a = fr(i, 7.6), b2 = fr(i, 7.6);
        G.line3(ctx, proj, a[0], a[1], 0.6, b2[0], b2[1], 12.4, 'rgba(40,30,26,0.28)', Math.max(0.9, (px || 2) * 0.45));
      }
    } else if (t === 'traincar') {
      shadowPoly(ctx, proj, 0, 0, 58, 20, ang, 5, 4, 0.22);
      // wheels
      for (const i of [-18, -11, 11, 18]) for (const j of [-6, 6]) {
        const q = fr(i, j);
        G.prism(ctx, proj, q[0], q[1], 3.4, 1.5, 3.2, 8, '#2f3438', { top: '#3c4246', lw: lw * 0.8, ang0: 0.4 });
      }
      G.box(ctx, proj, 0, 0, 4.5, 52, 16, 15, ang, p.col || '#6d5a4d', { top: '#eef3f7', lw });
      // ribs
      if (faceVisible(ang, 'R')) for (let i = -22; i <= 22; i += 8) {
        const a = fr(i, 8.2);
        G.line3(ctx, proj, a[0], a[1], 5.5, a[0], a[1], 18.5, 'rgba(40,32,26,0.28)', Math.max(0.9, (px || 2) * 0.5));
      }
    } else if (t === 'radio') {
      G.box(ctx, proj, 0, 0, 0, 12, 9, 7, ang, '#56633f', { top: PAL.snow, lw });
      G.line3(ctx, proj, 3, 0, 7, 7, -2, 27, '#3a444b', Math.max(1.2, (px || 2) * 0.7));
    } else if (t === 'statue') {
      G.box(ctx, proj, 0, 0, 0, 18, 18, 8, ang, PAL.stone, { top: PAL.snow, lw });
      G.box(ctx, proj, 0, 0, 8, 10, 10, 6, ang, PAL.concreteDark, { top: '#b8c0c4', lw });
      G.box(ctx, proj, 0, 0, 14, 5, 5, 14, ang, '#4e5a5f', { top: PAL.snow, lw });
    }
  };

  /* ============================== UNITS ============================== */
  // detail tier: 0 low, 1 medium, 2 very high (also thinned out at far zoom)
  function detailLevel(px) {
    const st = FL.Game && FL.Game.settings;
    const q = st && st.quality;
    // detail tier: 0 low, 1 medium, 2 very high.
    // Very high fine detail only kicks in when zoomed in (px = camera zoom); at the default
    // overview zoom the unit is ~30px long, so tier 1 keeps the silhouettes crisp and cheap.
    let d = q === 'low' ? 0 : q === 'medium' ? 1 : 2;
    if (px && px < 1.12 && d > 1) d = 1;
    return d;
  }
  function unitTime() { return FL.Game && FL.Game.time ? FL.Game.time : 0; }

  /* 3D helpers on a local frame fr(i, j) -> [wx, wy] */
  function P3(fr, proj, i, j, z) { const w = fr(i, j); return proj(w[0], w[1], z); }
  function poly3(ctx, fr, proj, pts, fill, stroke, lw) {
    const q = [];
    for (let k = 0; k < pts.length; k++) q.push(P3(fr, proj, pts[k][0], pts[k][1], pts[k][2]));
    G.fillPoly(ctx, q, fill, stroke, lw);
  }
  function path3(ctx, fr, proj, pts, color, lw) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath();
    for (let k = 0; k < pts.length; k++) {
      const q = P3(fr, proj, pts[k][0], pts[k][1], pts[k][2]);
      if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
    }
    ctx.stroke();
  }
  function stroke3(ctx, fr, proj, pts, color, lw, cap) {
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = cap || 'round';
    ctx.beginPath();
    for (let k = 0; k < pts.length; k++) {
      const q = P3(fr, proj, pts[k][0], pts[k][1], pts[k][2]);
      if (k) ctx.lineTo(q[0], q[1]); else ctx.moveTo(q[0], q[1]);
    }
    ctx.stroke();
  }
  function line3l(ctx, fr, proj, a, b, color, lw) {
    const p = P3(fr, proj, a[0], a[1], a[2]), q = P3(fr, proj, b[0], b[1], b[2]);
    ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]); ctx.stroke();
  }
  // disc in a local i-z plane at fixed j (wheel / hub / pivot)
  function discSide(ctx, fr, proj, j, ci, cz, r, fill, stroke, lw, segs) {
    const n = segs || 10, pts = [];
    for (let k = 0; k < n; k++) {
      const a = k / n * Math.PI * 2;
      pts.push(P3(fr, proj, ci + Math.cos(a) * r, j, cz + Math.sin(a) * r));
    }
    G.fillPoly(ctx, pts, fill, stroke, lw);
  }
  // cheap round dot in screen space at a local point (wheel hubs at medium detail)
  function dot3(ctx, fr, proj, i, j, z, r, fill, stroke, lw) {
    const p = P3(fr, proj, i, j, z);
    ctx.fillStyle = fill; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  }
  function topRect(ctx, fr, proj, i0, i1, j0, j1, z, fill, stroke, lw) {
    poly3(ctx, fr, proj, [[i0, j0, z], [i1, j0, z], [i1, j1, z], [i0, j1, z]], fill, stroke, lw);
  }
  /* extruded convex side profile (local i,z; CCW) between local j0 and j1; faces depth-sorted */
  function extrude(ctx, proj, fr, ang, prof, j0, j1, col, opt) {
    opt = opt || {};
    const z0 = opt.z0 || 0, lw = opt.lw || 1;
    const stroke = opt.stroke === undefined ? 'rgba(22,30,36,0.36)' : opt.stroke;
    const ca = Math.cos(ang), sa = Math.sin(ang);
    const n = prof.length, faces = [];
    for (let k = 0; k < n; k++) {
      const a = prof[k], b = prof[(k + 1) % n];
      const di = b[0] - a[0], dz = b[1] - a[1];
      const L = Math.hypot(di, dz) || 1;
      const ni = dz / L, nz = -di / L;
      const nx = ni * ca, ny = ni * sa;
      if (ny * TILT + nz * ZS <= 0.015) continue;
      const c = opt.edgeCol && opt.edgeCol[k] ? opt.edgeCol[k] : col;
      const f = nz > 0.7 && Math.abs(ni) < 0.55 ? 1.09 : 0.77 + 0.24 * Math.max(0, -nx) + 0.06 * Math.max(0, ny) + 0.2 * Math.max(0, nz);
      const p0 = P3(fr, proj, a[0], j0, a[1] + z0), p1 = P3(fr, proj, b[0], j0, b[1] + z0);
      const p2 = P3(fr, proj, b[0], j1, b[1] + z0), p3 = P3(fr, proj, a[0], j1, a[1] + z0);
      const ci = (a[0] + b[0]) / 2, cj = (j0 + j1) / 2, cz = (a[1] + b[1]) / 2 + z0;
      faces.push({ p: [p0, p1, p2, p3], c: U.shade(c, f), d: (sa * ci + ca * cj) * TILT + cz * ZS, s: stroke, lw: lw });
    }
    for (const jc of [j0, j1]) {
      const ny = (jc === j1 ? 1 : -1) * ca;
      if (ny * TILT <= 0.015) continue;
      const nx = (jc === j1 ? -1 : 1) * sa;
      const f = 0.79 + 0.24 * Math.max(0, -nx) + 0.05 * Math.max(0, ny);
      const pts = [];
      let ci = 0, cz = 0;
      for (let k = 0; k < n; k++) { ci += prof[k][0]; cz += prof[k][1]; pts.push(P3(fr, proj, prof[k][0], jc, prof[k][1] + z0)); }
      ci /= n; cz = cz / n + z0;
      faces.push({ p: pts, c: U.shade(opt.capCol || col, f), d: (sa * ci + ca * jc) * TILT + cz * ZS + 0.02, s: stroke, lw: lw });
    }
    faces.sort((a, b) => a.d - b.d);
    for (let k = 0; k < faces.length; k++) G.fillPoly(ctx, faces[k].p, faces[k].c, faces[k].s, faces[k].lw);
  }
  function groundShadow(ctx, proj, x, y, lx, ly, ang, a) {
    const fr = frame(x, y, ang);
    const pts = [[-lx / 2, -ly / 2], [lx / 2, -ly / 2], [lx / 2, ly / 2], [-lx / 2, ly / 2]].map(p => { const q = fr(p[0], p[1]); return proj(q[0], q[1], 0); });
    G.fillPoly(ctx, pts, 'rgba(28,44,64,' + a + ')', null, 0);
  }
  // soft rounded ground shadow blob (centre & radii in the local frame)
  function groundBlob(ctx, fr, proj, cx, cy, rx, ry, fill, n) {
    const pts = [], m = n || 12;
    for (let k = 0; k < m; k++) {
      const a = k / m * Math.PI * 2;
      const w = fr(cx + Math.cos(a) * rx, cy + Math.sin(a) * ry);
      pts.push(proj(w[0], w[1], 0));
    }
    G.fillPoly(ctx, pts, fill, null, 0);
  }
  // small muzzle flash star in screen space
  function muzzleStar(ctx, p, r, ang, col, core) {
    const pts = [];
    for (let k = 0; k < 8; k++) {
      const a = ang + k * Math.PI / 4, rr = k % 2 ? r * 0.36 : r;
      pts.push([p[0] + Math.cos(a) * rr, p[1] + Math.sin(a) * rr]);
    }
    G.fillPoly(ctx, pts, col, null, 0);
    if (core) { ctx.fillStyle = core; ctx.beginPath(); ctx.arc(p[0], p[1], Math.max(0.8, r * 0.3), 0, Math.PI * 2); ctx.fill(); }
  }
  function glow(ctx, p, r, stops) {
    if (r <= 0.4) return;
    const grd = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    for (let k = 0; k < stops.length; k++) grd.addColorStop(stops[k][0], stops[k][1]);
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(p[0], p[1], r, 0, Math.PI * 2); ctx.fill();
  }

  // proj maps world (x,y,z) -> px. px = pixels per world unit (zoom).
  M.drawUnit = function (ctx, proj, u, px) {
    const tm = TEAMS[u.team];
    if (u.type === 'infantry') return drawInfantry(ctx, proj, u, px, tm);
    if (u.type === 'sniper') return drawSniper(ctx, proj, u, px, tm);
    if (u.type === 'atgm') return drawAtgm(ctx, proj, u, px, tm);
    if (u.type === 'recon') return drawRecon(ctx, proj, u, px, tm);
    if (u.type === 'tank') return drawTank(ctx, proj, u, px, tm);
    if (u.type === 'mlrs') return drawMlrs(ctx, proj, u, px, tm);
  };

  /* ------------------------------ MAIN BATTLE TANK ------------------------------ */
  const TRACK_PROF = [[-16.6, 0.7], [15.8, 0.7], [17.4, 2.0], [17.1, 4.6], [15.4, 6.3], [-15.8, 6.3], [-17.0, 4.8], [-17.3, 2.4]];
  const TUB_PROF = [[-16.8, 1.5], [16.4, 1.5], [16.9, 4.0], [-17.0, 4.0]];
  const HULL_PROF = [[-17.6, 4.0], [17.0, 4.0], [18.2, 5.3], [11.2, 7.25], [-12.6, 7.25], [-16.4, 6.35], [-17.6, 5.4]];
  const TUR_PROF = [[-9.8, 0.0], [7.8, 0.0], [8.3, 1.15], [6.2, 3.5], [2.0, 4.05], [-5.6, 4.15], [-8.6, 3.1], [-9.9, 1.6]];
  const TANK_TZ = 7.15, TANK_TCI = -1.4, TANK_GZ = 9.2, TANK_RZ = 11.31;

  function drawTank(ctx, proj, u, px, tm) {
    const x = u.x, y = u.y, a = u.ang, ta = u.turretAng;
    const D = detailLevel(px), t = unitTime();
    const lw = Math.max(0.8, px * 0.55), lwT = Math.max(0.6, px * 0.4);
    const ST = 'rgba(20,28,34,0.42)';
    const fr = frame(x, y, a);
    const side = faceVisible(a, 'R') ? 1 : (faceVisible(a, '-R') ? -1 : 0);
    const gz = i => 5.3 + (18.2 - i) * 0.2786; // glacis height at local i

    /* soft layered ground shadow */
    groundBlob(ctx, fr, proj, 3.2, 2.6, 23, 14.2, 'rgba(26,42,62,0.12)');
    groundBlob(ctx, fr, proj, 1.6, 1.5, 21.2, 12.4, 'rgba(22,36,54,0.17)');
    groundBlob(ctx, fr, proj, 0.4, 0.6, 19.2, 10.8, 'rgba(18,30,46,0.15)');

    /* tracks: far one first, then the near one */
    const trOpt = { lw: lw, stroke: ST, capCol: '#262c2f' };
    if (side === -1) {
      extrude(ctx, proj, fr, a, TRACK_PROF, 6.35, 9.55, '#2c3235', trOpt);
      extrude(ctx, proj, fr, a, TRACK_PROF, -9.55, -6.35, '#2c3235', trOpt);
    } else {
      extrude(ctx, proj, fr, a, TRACK_PROF, -9.55, -6.35, '#2c3235', trOpt);
      extrude(ctx, proj, fr, a, TRACK_PROF, 6.35, 9.55, '#2c3235', trOpt);
    }

    /* hull tub + sloped upper hull */
    extrude(ctx, proj, fr, a, TUB_PROF, -7.3, 7.3, tm.hullDark, { lw: lw, stroke: ST });
    extrude(ctx, proj, fr, a, HULL_PROF, -8.9, 8.9, tm.hull, { lw: lw, stroke: ST });

    /* track fenders */
    for (const s of [-1, 1]) {
      const c = fr(-1.4, s * 9.2);
      G.box(ctx, proj, c[0], c[1], 6.32, 29.6, 2.3, 0.72, a, tm.hullDark, { top: U.shade(tm.hullDark, 1.3), lw: lw * 0.85, stroke: ST });
    }

    /* near-side running gear, skirt and fender stowage */
    if (side) {
      const j = side * 9.62;
      if (D >= 1) {
        for (const wi of [-11.4, -6.84, -2.28, 2.28, 6.84, 11.4]) {
          discSide(ctx, fr, proj, j, wi, 2.82, 2.08, '#1f2528', 'rgba(8,12,14,0.55)', lwT, 10);
          discSide(ctx, fr, proj, j + side * 0.05, wi, 2.82, 1.46, U.shade(tm.hullDark, 1.08), 'rgba(10,14,16,0.4)', lwT, 10);
          if (D >= 2) {
            ctx.strokeStyle = 'rgba(12,16,18,0.5)'; ctx.lineWidth = lwT;
            ctx.beginPath();
            for (let k = 0; k < 4; k++) {
              const an = k * Math.PI / 2 + 0.5;
              const p0 = P3(fr, proj, wi + Math.cos(an) * 0.86, j + side * 0.05, 2.82 + Math.sin(an) * 0.86);
              const p1 = P3(fr, proj, wi + Math.cos(an) * 1.28, j + side * 0.05, 2.82 + Math.sin(an) * 1.28);
              ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]);
            }
            ctx.stroke();
          }
          if (D >= 2) {
            discSide(ctx, fr, proj, j + side * 0.08, wi, 2.82, 0.56, '#66717a', 'rgba(10,14,16,0.5)', lwT, 8);
          } else {
            dot3(ctx, fr, proj, wi, j + side * 0.08, 2.82, Math.max(1.0, px * 0.9), '#66717a');
          }
        }
        // drive sprocket (rear) & idler (front)
        discSide(ctx, fr, proj, j, -14.5, 4.25, 1.95, '#23292c', 'rgba(8,12,14,0.55)', lwT, 10);
        discSide(ctx, fr, proj, j + side * 0.05, -14.5, 4.25, 1.3, U.shade(tm.hullDark, 1.0), 'rgba(10,14,16,0.4)', lwT, 10);
        if (D >= 2) discSide(ctx, fr, proj, j + side * 0.08, -14.5, 4.25, 0.5, '#66717a', null, 0, 8);
        else dot3(ctx, fr, proj, -14.5, j + side * 0.08, 4.25, Math.max(1.0, px * 0.85), '#66717a');
        discSide(ctx, fr, proj, j, 14.4, 4.35, 1.85, '#23292c', 'rgba(8,12,14,0.55)', lwT, 10);
        discSide(ctx, fr, proj, j + side * 0.05, 14.4, 4.35, 1.22, U.shade(tm.hullDark, 1.05), 'rgba(10,14,16,0.4)', lwT, 10);
        if (D >= 2) discSide(ctx, fr, proj, j + side * 0.08, 14.4, 4.35, 0.46, '#66717a', null, 0, 8);
        else dot3(ctx, fr, proj, 14.4, j + side * 0.08, 4.35, Math.max(1.0, px * 0.85), '#66717a');
        if (D >= 2) for (const ri of [-9.1, -4.6, 0, 4.6, 9.1]) discSide(ctx, fr, proj, j, ri, 5.45, 0.58, '#3d474c', 'rgba(10,14,16,0.45)', lwT, 8);
      }
      // track link texture (batched)
      if (D >= 2) {
        ctx.strokeStyle = 'rgba(10,14,16,0.5)'; ctx.lineWidth = lwT; ctx.lineCap = 'butt';
        ctx.beginPath();
        for (let i = -15.4; i <= 14.6; i += 2.1) {
          let p = P3(fr, proj, i, j + side * 0.04, 6.3), q = P3(fr, proj, i, j + side * 0.04, 5.55);
          ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
          p = P3(fr, proj, i + 1.0, j + side * 0.04, 0.72); q = P3(fr, proj, i + 1.0, j + side * 0.04, 1.26);
          ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
        }
        ctx.stroke();
      }
      // side skirt with ERA tiles
      const js = side * 9.72;
      if (D >= 1) {
        poly3(ctx, fr, proj, [[-15.9, js, 6.38], [12.0, js, 6.38], [10.3, js, 4.78], [-13.6, js, 4.78]], U.shade(tm.hullDark, 0.94), ST, lw);
        for (let k = 0; k < 8; k++) {
          const ti = -12.9 + k * 3.1, jt = js + side * 0.03;
          poly3(ctx, fr, proj, [[ti - 1.34, jt, 6.16], [ti + 1.34, jt, 6.16], [ti + 1.34, jt, 4.96], [ti - 1.34, jt, 4.96]], U.shade(k % 2 ? tm.hull : tm.hullDark, k % 2 ? 1.04 : 1.16), 'rgba(16,22,24,0.42)', lwT);
          if (D >= 2) line3l(ctx, fr, proj, [ti - 1.26, jt + side * 0.02, 6.08], [ti + 1.26, jt + side * 0.02, 6.08], 'rgba(255,255,255,0.15)', lwT);
        }
      } else {
        poly3(ctx, fr, proj, [[-15.9, js, 6.38], [12.0, js, 6.38], [10.3, js, 4.78], [-13.6, js, 4.78]], U.shade(tm.hullDark, 1.0), ST, lw);
      }
      // mud flaps
      poly3(ctx, fr, proj, [[15.0, side * 9.68, 6.3], [15.7, side * 9.68, 6.3], [15.5, side * 9.68, 4.55], [14.8, side * 9.68, 4.55]], '#23292c', ST, lwT);
      poly3(ctx, fr, proj, [[-16.2, side * 9.68, 6.3], [-15.5, side * 9.68, 6.3], [-15.8, side * 9.68, 4.6], [-16.5, side * 9.68, 4.6]], '#23292c', ST, lwT);
      // stowage bins on the fender
      if (D >= 1) {
        let b = fr(-8.8, side * 9.25);
        G.box(ctx, proj, b[0], b[1], 6.98, 4.6, 1.85, 1.35, a, tm.hullDark, { top: U.shade(tm.hullLight, 0.98), lw: lw * 0.85, stroke: ST });
        b = fr(2.4, side * 9.25);
        G.box(ctx, proj, b[0], b[1], 6.98, 5.2, 1.85, 1.1, a, tm.hull, { top: U.shade(tm.hull, 1.16), lw: lw * 0.85, stroke: ST });
      }
    }

    /* headlights on the nose */
    for (const s of [-1, 1]) {
      const h = fr(17.1, s * 7.9);
      G.box(ctx, proj, h[0], h[1], 5.9, 1.9, 2.0, 1.5, a, '#394246', { top: '#606b71', lw: lwT * 1.5, stroke: ST });
      if (Math.sin(a) > 0.04) {
        const hl = fr(18.12, s * 7.9);
        G.circle3(ctx, proj, hl[0], hl[1], 6.65, 0.78, '#f6f1d4', 'rgba(40,46,48,0.6)', lwT);
      }
    }

    /* engine deck grille */
    if (D >= 1) {
      topRect(ctx, fr, proj, -15.2, -5.4, -5.2, 5.2, 7.27, 'rgba(22,29,31,0.55)', 'rgba(12,18,20,0.35)', lwT);
      ctx.strokeStyle = 'rgba(154,168,173,0.32)'; ctx.lineWidth = lwT;
      ctx.beginPath();
      for (let i = -14.4; i <= -6; i += 1.2) {
        const p = P3(fr, proj, i, -4.7, 7.29), q = P3(fr, proj, i, 4.7, 7.29);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    }

    /* spare track links on the glacis */
    if (D >= 1) {
      for (const s of [-1, 1]) {
        for (let k = 0; k < 3; k++) {
          const i0 = 13.0 + k * 1.36, i1 = i0 + 1.16;
          poly3(ctx, fr, proj, [[i0, s * 5.0, gz(i0) + 0.07], [i1, s * 5.0, gz(i1) + 0.07], [i1, s * 8.2, gz(i1) + 0.07], [i0, s * 8.2, gz(i0) + 0.07]], '#2b3336', 'rgba(10,14,16,0.4)', lwT);
        }
      }
    }

    /* snow settled on the hull */
    poly3(ctx, fr, proj, [[15.9, -7.6, gz(15.9) + 0.04], [16.3, -4.2, gz(16.3) + 0.04], [14.6, -2.9, gz(14.6) + 0.04], [13.6, -4.8, gz(13.6) + 0.04], [12.6, -3.4, gz(12.6) + 0.04], [12.9, -7.4, gz(12.9) + 0.04]], 'rgba(244,249,252,0.78)', null, 0);
    poly3(ctx, fr, proj, [[14.2, 5.2, gz(14.2) + 0.04], [15.4, 7.3, gz(15.4) + 0.04], [13.2, 7.5, gz(13.2) + 0.04], [12.3, 5.8, gz(12.3) + 0.04]], 'rgba(240,246,251,0.7)', null, 0);
    poly3(ctx, fr, proj, [[-12.2, -8.0, 7.32], [-8.8, -8.2, 7.32], [-8.0, -2.4, 7.32], [-11.4, -1.0, 7.32], [-12.4, -4.4, 7.32]], 'rgba(242,247,251,0.76)', null, 0);

    /* driver hatch + periscopes */
    if (D >= 1) {
      const dh = fr(7.8, -4.3);
      G.circle3(ctx, proj, dh[0], dh[1], 7.3, 2.15, tm.hullDark, 'rgba(12,18,20,0.42)', lwT);
      if (D >= 2) {
        G.circle3(ctx, proj, dh[0], dh[1], 7.62, 1.55, U.shade(tm.hullLight, 1.0), 'rgba(12,18,20,0.35)', lwT);
        for (const jj of [-5.05, -4.3, -3.55]) {
          const c = fr(10.0, jj);
          G.box(ctx, proj, c[0], c[1], 7.26, 0.7, 0.62, 0.72, a, '#252d30', { top: tm.glass, lw: lwT, stroke: 'rgba(10,14,16,0.4)' });
        }
      }
    }

    /* ---------------- turret ---------------- */
    const tc = fr(TANK_TCI, 0), tfr = frame(tc[0], tc[1], ta);
    const tside = faceVisible(ta, 'R') ? 1 : (faceVisible(ta, '-R') ? -1 : 0);
    const gunBehind = Math.sin(ta) <= 0.02;

    const drawGun = () => {
      extrude(ctx, proj, tfr, ta, [[7.3, 0.95], [10.7, 1.05], [10.5, 2.95], [8.2, 3.35]], -3.3, 3.3, tm.hullDark, { z0: TANK_TZ, lw: lw, stroke: ST });
      const gb = (ci, len, ly, h, col, top, lwK) => {
        const c = tfr(ci, 0);
        G.box(ctx, proj, c[0], c[1], TANK_GZ - h / 2, len, ly, h, ta, col, { top: top, lw: lwK || lw * 0.9, stroke: 'rgba(18,26,30,0.45)' });
      };
      gb(13.5, 5.6, 2.05, 2.05, tm.hull, U.shade(tm.hull, 1.14));
      gb(17.1, 1.8, 1.25, 1.25, tm.hullDark, U.shade(tm.hullDark, 1.28));
      gb(20.1, 3.2, 2.55, 2.55, tm.hull, U.shade(tm.hull, 1.12));
      gb(25.9, 8.6, 1.3, 1.3, tm.hullDark, U.shade(tm.hull, 0.98), lw * 0.8);
      gb(31.1, 2.6, 2.2, 2.2, '#3a4245', '#5a666c', lw * 0.9);
      if (D >= 1) {
        line3l(ctx, tfr, proj, [11.4, 0, TANK_GZ + 1.04], [15.9, 0, TANK_GZ + 1.04], 'rgba(238,245,250,0.55)', lwT * 1.4);
        line3l(ctx, tfr, proj, [11.0, -1.05, TANK_GZ], [11.0, 1.05, TANK_GZ + 0.06], 'rgba(20,28,24,0.4)', lwT);
        line3l(ctx, tfr, proj, [16.0, -1.05, TANK_GZ], [16.0, 1.05, TANK_GZ + 0.06], 'rgba(20,28,24,0.4)', lwT);
      }
      if (tside) for (const ii of [30.3, 31.1, 31.9]) line3l(ctx, tfr, proj, [ii, tside * 1.12, TANK_GZ - 0.35], [ii, tside * 1.12, TANK_GZ + 0.35], 'rgba(10,14,16,0.6)', lwT * 1.2);
      if (Math.sin(ta) > 0.04) {
        const m = tfr(32.55, 0);
        G.circle3(ctx, proj, m[0], m[1], TANK_GZ, 0.74, '#141a1c', 'rgba(90,104,110,0.7)', lwT);
      }
    };

    // rear stowage basket (behind the turret)
    if (D >= 2) {
      const bc = 'rgba(40,48,42,0.9)', bcl = 'rgba(72,84,72,0.8)', bi0 = -9.2, bi1 = -13.6, bj = 4.7;
      for (const zz of [1.05, 3.1]) {
        path3(ctx, tfr, proj, [[bi0, -bj, TANK_TZ + zz], [bi1, -bj, TANK_TZ + zz], [bi1, bj, TANK_TZ + zz], [bi0, bj, TANK_TZ + zz]], bc, Math.max(0.9, lw * 0.9));
      }
      ctx.strokeStyle = bcl; ctx.lineWidth = Math.max(0.7, lw * 0.7); ctx.lineCap = 'round'; ctx.beginPath();
      for (let k = 0; k <= 4; k++) {
        const jj = -bj + k * (bj * 2 / 4);
        let p = P3(tfr, proj, bi1, jj, TANK_TZ + 1.05), q = P3(tfr, proj, bi1, jj, TANK_TZ + 3.1);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
        p = P3(tfr, proj, bi0, jj, TANK_TZ + 1.05); q = P3(tfr, proj, bi0, jj, TANK_TZ + 3.1);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      for (let k = 1; k <= 2; k++) {
        const zz = 1.05 + k * 0.68;
        let p = P3(tfr, proj, bi1, -bj, TANK_TZ + zz), q = P3(tfr, proj, bi1, bj, TANK_TZ + zz);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
        p = P3(tfr, proj, bi0, -bj, TANK_TZ + zz); q = P3(tfr, proj, bi0, bj, TANK_TZ + zz);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    }

    if (gunBehind) drawGun();

    // turret ring shadow
    if (D >= 1) G.circle3(ctx, proj, tc[0], tc[1], 7.28, 6.55, 'rgba(16,24,28,0.34)', null, 0);
    // turret shell
    extrude(ctx, proj, tfr, ta, TUR_PROF, -5.95, 5.95, tm.hull, { z0: TANK_TZ, lw: lw, stroke: ST });

    if (!gunBehind) drawGun();

    // front cheek ERA bricks
    if (D >= 1) {
      const p0i = 8.28, p0z = 1.17, p1i = 6.22, p1z = 3.48;
      const cols = [-4.5, -1.5, 1.5, 4.5];
      const rows = D >= 2 ? [[0.1, 0.5], [0.56, 0.94]] : [[0.18, 0.86]];
      for (let r = 0; r < rows.length; r++) for (let c = 0; c < 3; c++) {
        const t0 = rows[r][0], t1 = rows[r][1];
        const ja = cols[c] + 0.08 + (r ? 0.11 : 0), jb = cols[c + 1] - 0.08 - (r ? 0.11 : 0);
        const ia = p0i + (p1i - p0i) * t0 + 0.06, za = p0z + (p1z - p0z) * t0 + 0.05;
        const ib = p0i + (p1i - p0i) * t1 + 0.06, zb = p0z + (p1z - p0z) * t1 + 0.05;
        poly3(ctx, tfr, proj, [[ia, ja, TANK_TZ + za], [ib, ja, TANK_TZ + zb], [ib, jb, TANK_TZ + zb], [ia, jb, TANK_TZ + za]], (r + c) % 2 ? U.shade(tm.hull, 1.04) : U.shade(tm.hullDark, 1.2), 'rgba(14,20,22,0.42)', lwT);
      }
    }

    // turret side: ERA tiles, recognition stripe, smoke dischargers
    if (tside && D >= 1) {
      const tj = tside * 5.99;
      for (let k = 0; k < 5; k++) {
        const i0 = -5.4 + k * 2.05;
        poly3(ctx, tfr, proj, [[i0, tj, TANK_TZ + 0.85], [i0 + 1.86, tj, TANK_TZ + 0.85], [i0 + 1.86, tj, TANK_TZ + 2.55], [i0, tj, TANK_TZ + 2.55]], U.shade(k % 2 ? tm.hull : tm.hullDark, k % 2 ? 1.05 : 1.18), 'rgba(14,20,22,0.45)', lwT);
        if (D >= 2) line3l(ctx, tfr, proj, [i0 + 0.12, tj + tside * 0.01, TANK_TZ + 2.45], [i0 + 1.74, tj + tside * 0.01, TANK_TZ + 2.45], 'rgba(255,255,255,0.14)', lwT);
      }
      poly3(ctx, tfr, proj, [[-8.2, tj, TANK_TZ + 0.95], [-6.7, tj, TANK_TZ + 0.95], [-6.7, tj, TANK_TZ + 3.05], [-8.2, tj, TANK_TZ + 3.05]], tm.accent, 'rgba(14,20,22,0.4)', lwT);
      poly3(ctx, tfr, proj, [[-7.86, tj + tside * 0.01, TANK_TZ + 1.35], [-7.04, tj + tside * 0.01, TANK_TZ + 1.35], [-7.04, tj + tside * 0.01, TANK_TZ + 2.65], [-7.86, tj + tside * 0.01, TANK_TZ + 2.65]], tm.hullDark, null, 0);
      for (let k = 0; k < 3; k++) {
        const bi = 4.2 + k * 0.52, bj0 = tside * 6.02, z0 = TANK_TZ + 1.55 + k * 0.42;
        line3l(ctx, tfr, proj, [bi, bj0, z0], [bi + 2.15, bj0 + tside * 0.62, z0 + 0.95], '#313b33', Math.max(2.0, px * 1.8));
        line3l(ctx, tfr, proj, [bi + 1.75, bj0 + tside * 0.5, z0 + 0.78], [bi + 2.15, bj0 + tside * 0.62, z0 + 0.95], '#5d6a5e', Math.max(1.1, px * 0.95));
      }
    }

    // turret roof: ERA array, recognition band, snow
    const rz = TANK_RZ;
    if (D >= 2) {
      for (let r = 0; r < 3; r++) {
        const i0 = -4.9 + r * 2.05, i1 = i0 + 1.85;
        for (let c = 0; c < 4; c++) {
          const j0 = -4.8 + c * 2.45, j1 = j0 + 2.2;
          topRect(ctx, tfr, proj, i0, i1, j0, j1, rz, U.shade((r + c) % 2 ? tm.hull : tm.hullDark, (r + c) % 2 ? 1.06 : 1.2), 'rgba(14,20,22,0.38)', lwT);
        }
      }
    }
    topRect(ctx, tfr, proj, -7.7, -6.8, -5.1, 5.1, rz + 0.02, U.rgba(u.vet ? '#f2cf66' : tm.ui, 0.92), null, 0);
    const sc = u.snowCoat || 0;
    const sa1 = Math.min(0.95, 0.65 + sc * 0.35);
    poly3(ctx, tfr, proj, [[-5.4, -5.0, rz + 0.03], [-2.0, -5.05, rz + 0.03], [-0.8, -2.2, rz + 0.03], [-2.6, 0.4, rz + 0.03], [-5.6, -0.6, rz + 0.03]], 'rgba(242,247,251,' + sa1.toFixed(2) + ')', null, 0);
    poly3(ctx, tfr, proj, [[-9.1, 1.2, rz + 0.03], [-7.6, 1.4, rz + 0.03], [-7.2, 4.8, rz + 0.03], [-8.8, 4.9, rz + 0.03], [-9.5, 3.0, rz + 0.03]], 'rgba(236,243,249,' + Math.min(0.92, 0.58 + sc * 0.34).toFixed(2) + ')', null, 0);
    if (sc > 0.4) poly3(ctx, tfr, proj, [[0.5, -4.6, rz + 0.04], [4.6, -4.2, rz + 0.04], [4.8, 2.8, rz + 0.04], [0.8, 3.2, rz + 0.04]], 'rgba(246,250,254,' + ((sc - 0.35) * 0.85).toFixed(2) + ')', null, 0);

    // commander cupola + hatch
    const cup = tfr(-2.6, -2.3);
    G.prism(ctx, proj, cup[0], cup[1], 2.45, rz - 0.12, 1.45, 9, tm.hullDark, { top: U.shade(tm.hull, 1.1), lw: lw * 0.9, stroke: ST, ang0: 0.3 });
    G.prism(ctx, proj, cup[0], cup[1], 1.6, rz + 1.33, 0.42, 8, tm.hull, { top: U.shade(tm.hullLight, 1.06), lw: lwT * 1.4, stroke: 'rgba(14,20,22,0.45)' });
    if (D >= 2) {
      // pintle machine gun + ammo box
      path3(ctx, tfr, proj, [[-3.9, -2.7, rz + 0.8], [-3.0, -2.7, rz + 2.75], [-1.4, -2.7, rz + 2.75]], '#232a2e', Math.max(1.0, px * 0.85));
      line3l(ctx, tfr, proj, [-1.4, -2.7, rz + 2.75], [6.2, -3.1, rz + 2.45], '#262d31', Math.max(1.1, px * 0.9));
      line3l(ctx, tfr, proj, [1.5, -2.75, rz + 2.68], [2.2, -2.75, rz + 1.78], '#262d31', Math.max(0.9, px * 0.7));
      const am = tfr(2.2, -4.1);
      G.box(ctx, proj, am[0], am[1], rz + 1.2, 1.7, 1.25, 1.4, ta, '#303a32', { top: '#465249', lw: lwT * 1.4, stroke: 'rgba(12,18,20,0.4)' });
    }
    if (D >= 1) {
      // gunner thermal sight
      const sg = tfr(2.0, 2.7);
      G.box(ctx, proj, sg[0], sg[1], TANK_TZ + 3.55, 3.3, 2.25, 2.15, ta, tm.hullDark, { top: U.shade(tm.hull, 1.1), lw: lw * 0.9, stroke: ST });
      if (Math.sin(ta) > 0.04) {
        const gp = tfr(3.72, 2.7);
        G.circle3(ctx, proj, gp[0], gp[1], TANK_TZ + 4.62, 0.8, tm.glass, 'rgba(40,52,58,0.65)', lwT);
      }
      // loader hatch
      if (D >= 2) {
        const lh = tfr(-1.6, 2.7);
        G.prism(ctx, proj, lh[0], lh[1], 1.9, rz - 0.1, 0.45, 8, tm.hullDark, { top: U.shade(tm.hullLight, 0.98), lw: lwT * 1.4, stroke: 'rgba(14,20,22,0.45)' });
      }
    }
    // whip antenna
    if (D >= 1) {
      const sw = Math.sin(t * 2.2 + (u.id || 0)) * 0.9;
      path3(ctx, tfr, proj, [[-8.4, 4.4, TANK_TZ + 3.1], [-9.1 + sw * 0.35, 4.7, TANK_TZ + 7.2], [-10.4 + sw, 5.0, TANK_TZ + 11.2]], '#2a3135', Math.max(0.85, px * 0.6));
    }

    // muzzle flash
    if (u.flashT > 0) {
      const tip = tfr(33.2, 0), p = proj(tip[0], tip[1], TANK_GZ);
      const f = Math.min(1, u.flashT * 6);
      const r = (8 + u.flashT * 30) * px;
      glow(ctx, p, r, [[0, 'rgba(255,252,236,' + (0.95 * f).toFixed(3) + ')'], [0.35, 'rgba(255,206,108,' + (0.8 * f).toFixed(3) + ')'], [1, 'rgba(255,130,36,0)']]);
      ctx.fillStyle = 'rgba(255,255,245,' + (0.9 * f).toFixed(3) + ')';
      ctx.beginPath(); ctx.arc(p[0], p[1], r * 0.32, 0, Math.PI * 2); ctx.fill();
    }
  }

  /* ------------------------------ MLRS LAUNCHER TRUCK ------------------------------ */
  const CHASSIS_PROF = [[-19.6, 3.5], [19.4, 3.5], [19.4, 5.4], [-19.6, 5.4]];
  const CAB_PROF = [[8.6, 5.2], [19.0, 5.2], [20.0, 7.4], [17.8, 12.6], [9.6, 13.0], [8.6, 10.4]];

  function drawMlrs(ctx, proj, u, px, tm) {
    const x = u.x, y = u.y, a = u.ang;
    const D = detailLevel(px), t = unitTime();
    const lw = Math.max(0.8, px * 0.55), lwT = Math.max(0.6, px * 0.4);
    const ST = 'rgba(20,28,34,0.42)';
    const fr = frame(x, y, a);
    const side = faceVisible(a, 'R') ? 1 : (faceVisible(a, '-R') ? -1 : 0);
    const axles = [-13.4, -0.8, 10.8];

    /* soft layered shadow */
    groundBlob(ctx, fr, proj, 2.6, 2.6, 27, 13.8, 'rgba(26,42,62,0.12)');
    groundBlob(ctx, fr, proj, 1.3, 1.6, 24.5, 12, 'rgba(20,34,52,0.17)');
    groundBlob(ctx, fr, proj, 0.3, 0.7, 21.8, 10.2, 'rgba(16,28,44,0.14)');

    /* tires (culled boxes give volume from every angle) */
    for (const ai of axles) for (const s of [-1, 1]) {
      const c = fr(ai, s * 5.95);
      G.box(ctx, proj, c[0], c[1], 0.15, 7.1, 3.1, 6.7, a, '#23282b', { top: '#343b3f', lw: lw * 0.9, stroke: ST });
    }
    /* ladder chassis */
    extrude(ctx, proj, fr, a, CHASSIS_PROF, -6.2, 6.2, tm.hullDark, { lw: lw, stroke: ST });

    /* near side: hubs, stowage, door seams, side glass, team band */
    if (side) {
      const js = side * 7.58;
      for (const ai of axles) {
        discSide(ctx, fr, proj, js, ai, 3.5, 3.42, '#1e2427', 'rgba(8,12,14,0.55)', lwT, 12);
        discSide(ctx, fr, proj, js + side * 0.04, ai, 3.5, 2.15, U.shade(tm.hullDark, 1.12), 'rgba(10,14,16,0.45)', lwT, 10);
        if (D >= 2) discSide(ctx, fr, proj, js + side * 0.07, ai, 3.5, 0.95, '#6c7780', 'rgba(10,14,16,0.5)', lwT, 8);
        else dot3(ctx, fr, proj, ai, js + side * 0.07, 3.5, Math.max(1.3, px * 1.15), '#6c7780');
        if (D >= 2) {
          ctx.fillStyle = 'rgba(14,18,20,0.6)';
          for (let k = 0; k < 5; k++) {
            const an = k * Math.PI * 2 / 5 + 0.3;
            const pp = P3(fr, proj, ai + Math.cos(an) * 1.5, js + side * 0.05, 3.5 + Math.sin(an) * 1.5);
            ctx.beginPath(); ctx.arc(pp[0], pp[1], Math.max(0.7, px * 0.5), 0, Math.PI * 2); ctx.fill();
          }
        }
        // mudguard arch over each wheel
        if (D >= 1) poly3(ctx, fr, proj, [[ai - 3.75, side * 6.3, 6.95], [ai + 3.75, side * 6.3, 6.95], [ai + 3.9, side * 6.3, 6.35], [ai - 3.9, side * 6.3, 6.35]], tm.hullDark, ST, lwT);
      }
      if (D >= 1) {
        // fuel tank + lockers between axles
        const eq = [[-7.1, 5.1, tm.hullDark, 2.7], [5.0, 4.9, tm.hull, 2.5]];
        for (let k = 0; k < eq.length; k++) {
          const e = eq[k], c = fr(e[0], side * 6.55);
          G.box(ctx, proj, c[0], c[1], 4.1, e[1], 1.7, e[3], a, e[2], { top: U.shade(e[2], 1.22), lw: lw * 0.9, stroke: ST });
        }
      }
      const jc = side * 6.27;
      // door seams & handle
      line3l(ctx, fr, proj, [10.7, jc, 5.7], [10.7, jc, 12.4], 'rgba(16,22,24,0.45)', lwT);
      line3l(ctx, fr, proj, [15.7, jc, 5.7], [15.7, jc, 11.5], 'rgba(16,22,24,0.4)', lwT);
      line3l(ctx, fr, proj, [11.8, jc, 8.8], [13.2, jc, 8.8], '#2a3236', Math.max(1.0, px * 0.8));
      // side windows
      poly3(ctx, fr, proj, [[11.3, jc + side * 0.02, 9.8], [14.6, jc + side * 0.02, 9.8], [14.6, jc + side * 0.02, 11.9], [11.3, jc + side * 0.02, 11.9]], '#5f8496', 'rgba(16,24,28,0.55)', lwT);
      poly3(ctx, fr, proj, [[15.6, jc + side * 0.02, 9.9], [17.7, jc + side * 0.02, 9.9], [16.9, jc + side * 0.02, 11.7], [15.6, jc + side * 0.02, 11.7]], '#5f8496', 'rgba(16,24,28,0.55)', lwT);
      if (D >= 1) line3l(ctx, fr, proj, [11.9, jc + side * 0.03, 11.6], [13.3, jc + side * 0.03, 10.05], 'rgba(255,255,255,0.28)', lwT);
      // team band on the cab door
      poly3(ctx, fr, proj, [[15.9, jc + side * 0.03, 6.0], [17.5, jc + side * 0.03, 6.0], [17.5, jc + side * 0.03, 6.75], [15.9, jc + side * 0.03, 6.75]], tm.ui, 'rgba(14,20,22,0.45)', lwT);
    }

    /* armoured cab with sloped windshield */
    extrude(ctx, proj, fr, a, CAB_PROF, -6.25, 6.25, tm.hull, { lw: lw, stroke: ST, edgeCol: { 2: tm.glass } });

    // windshield frame, pillar, glint, wipers when the glass faces the camera
    const wi = tt => 20.0 + (17.8 - 20.0) * tt + 0.09, wz = tt => 7.4 + 5.2 * tt + 0.04;
    if (0.921 * Math.sin(a) * TILT + 0.389 * ZS > 0.08) {
      line3l(ctx, fr, proj, [wi(0.09), 0, wz(0.09)], [wi(0.09), 5.7, wz(0.09)], 'rgba(22,30,34,0.55)', lwT * 1.2);
      line3l(ctx, fr, proj, [wi(0.95), 0, wz(0.95)], [wi(0.95), 5.7, wz(0.95)], 'rgba(22,30,34,0.55)', lwT * 1.2);
      line3l(ctx, fr, proj, [wi(0.09), 0, wz(0.09)], [wi(0.95), 0, wz(0.95)], tm.hullDark, Math.max(1.3, px * 1.1));
      poly3(ctx, fr, proj, [[wi(0.24), -5.3, wz(0.24)], [wi(0.52), -5.3, wz(0.52)], [wi(0.82), -2.0, wz(0.82)], [wi(0.5), -2.0, wz(0.5)]], 'rgba(255,255,255,0.16)', null, 0);
      if (D >= 1) {
        line3l(ctx, fr, proj, [wi(0.12), -3.0, wz(0.12)], [wi(0.48), -1.2, wz(0.48)], '#1f272b', Math.max(0.9, px * 0.7));
        line3l(ctx, fr, proj, [wi(0.12), 2.8, wz(0.12)], [wi(0.48), 1.0, wz(0.48)], '#1f272b', Math.max(0.9, px * 0.7));
      }
      // driver / co-driver ghost silhouettes behind the glass (very high)
      if (D >= 2) {
        for (const jj of [-3.2, 3.2]) {
          const hp = P3(fr, proj, wi(0.42), jj, wz(0.42));
          ctx.fillStyle = 'rgba(18,30,34,0.5)';
          ctx.beginPath(); ctx.arc(hp[0], hp[1], 1.65 * px, 0, Math.PI * 2); ctx.fill();
          ctx.beginPath(); ctx.ellipse(hp[0], hp[1] + 2.2 * px, 2.5 * px, 2.1 * px, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
    }

    /* snow on the cab roof */
    const mSnow = Math.min(0.95, 0.65 + (u.snowCoat || 0) * 0.32);
    poly3(ctx, fr, proj, [[16.9, -5.4, 13.07], [17.3, -1.6, 13.05], [15.0, 0.4, 13.08], [15.5, 4.2, 13.07], [11.2, 5.2, 13.09], [10.4, 1.4, 13.1], [11.8, -2.4, 13.09], [10.8, -5.0, 13.09]], 'rgba(243,248,252,' + mSnow.toFixed(2) + ')', null, 0);
    poly3(ctx, fr, proj, [[14.6, -6.0, 13.02], [16.4, -5.8, 13.06], [15.8, -3.4, 13.05], [13.9, -3.8, 13.04]], 'rgba(247,251,253,0.7)', null, 0);

    /* front bumper, grille, headlights */
    let c = fr(19.95, 0);
    G.box(ctx, proj, c[0], c[1], 5.0, 1.6, 12.6, 1.7, a, '#3a4348', { top: '#5b666c', lw: lw * 0.9, stroke: ST });
    if (Math.sin(a) > 0.06) {
      ctx.strokeStyle = 'rgba(16,22,24,0.6)'; ctx.lineWidth = lwT * 1.4; ctx.lineCap = 'butt';
      ctx.beginPath();
      for (let jj = -3.6; jj <= 3.61; jj += 1.2) {
        const p = P3(fr, proj, 20.06, jj, 5.75), q = P3(fr, proj, 20.06, jj, 7.25);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
      for (const s of [-1, 1]) {
        const hc = fr(20.1, s * 4.9);
        G.circle3(ctx, proj, hc[0], hc[1], 7.05, 0.95, '#f7f2d8', 'rgba(50,56,58,0.65)', lwT);
      }
    }
    /* mirrors, exhaust stack, antenna */
    for (const s of [-1, 1]) {
      line3l(ctx, fr, proj, [18.2, s * 6.2, 11.3], [18.6, s * 7.7, 11.5], '#2c3438', Math.max(1.0, px * 0.8));
      const mc = fr(18.6, s * 7.9);
      G.box(ctx, proj, mc[0], mc[1], 10.6, 0.5, 0.95, 1.8, a, '#2c3438', { top: '#4d5a61', lw: lwT * 1.2, stroke: ST });
    }
    c = fr(7.7, 5.5);
    G.box(ctx, proj, c[0], c[1], 5.4, 1.5, 1.5, 6.2, a, '#3b4347', { top: '#1d2326', lw: lw * 0.9, stroke: ST });
    if (D >= 1) {
      const sw = Math.sin(t * 2.1 + (u.id || 0)) * 0.9;
      path3(ctx, fr, proj, [[8.4, -5.7, 12.9], [8.2 + sw * 0.4, -5.9, 16.4], [7.8 + sw, -6.1, 20.4]], '#2a3135', Math.max(0.85, px * 0.6));
    }

    /* launcher pedestal */
    c = fr(-6.4, 0);
    G.box(ctx, proj, c[0], c[1], 5.4, 13.2, 9.6, 3.0, a, tm.hullDark, { top: U.shade(tm.hullDark, 1.16), lw: lw * 0.9, stroke: ST });
    G.box(ctx, proj, c[0], c[1], 8.35, 7.0, 5.2, 1.1, a, '#3a4246', { top: '#58636a', lw: lwT * 1.6, stroke: ST });

    /* rocket pod (tilted up over the cab) */
    const baseI = -15.4, baseZ = 9.4, elev = 0.63, L = 30, ce = Math.cos(elev), se = Math.sin(elev);
    const tp = (frac, j, dz) => [baseI + ce * L * frac, j, baseZ + se * L * frac + dz];
    // hydraulic rams + pivot discs
    for (const s of [-1, 1]) {
      if (side !== 0 && side !== s) continue;
      const a1 = tp(0.36, s * 4.4, 0.4), g0 = [-7.4, s * 5.0, 7.6];
      line3l(ctx, fr, proj, g0, a1, '#4c575d', Math.max(1.9, px * 1.6));
      line3l(ctx, fr, proj, g0, [g0[0] + (a1[0] - g0[0]) * 0.55, g0[1], g0[2] + (a1[2] - g0[2]) * 0.55], '#8b979d', Math.max(1.1, px * 0.9));
      discSide(ctx, fr, proj, s * 5.05, -7.4, 7.6, 1.15, '#4d585e', 'rgba(10,14,16,0.5)', lwT, 8);
    }
    // rear pod plate
    line3l(ctx, fr, proj, tp(0.012, -3.7, -1.45), tp(0.012, 3.7, -1.45), '#232b27', Math.max(2.0, px * 1.7));
    // rockets: inner pair (shadowed) first, then outer pair — segments batched per colour
    const bseg = (color, lw, cap, segs) => {
      ctx.strokeStyle = color; ctx.lineWidth = lw; ctx.lineCap = cap; ctx.beginPath();
      for (let k = 0; k < segs.length; k++) {
        const a = segs[k][0], b = segs[k][1], p = P3(fr, proj, a[0], a[1], a[2]), q = P3(fr, proj, b[0], b[1], b[2]);
        ctx.moveTo(p[0], p[1]); ctx.lineTo(q[0], q[1]);
      }
      ctx.stroke();
    };
    const rjs = [-3.15, 3.15, -1.05, 1.05];
    const bodies = { o: [], i: [] }, noses = { o: [], i: [] }, tips = { o: [], i: [] }, hi = [], rings = [], snow = [];
    for (let r = 0; r < rjs.length; r++) {
      const j = rjs[r], g = r < 2 ? 'o' : 'i';
      bodies[g].push([tp(0.02, j, 0), tp(0.66, j, 0)]);
      noses[g].push([tp(0.66, j, 0), tp(0.92, j, 0)]);
      tips[g].push([tp(0.92, j, 0), tp(1.0, j, 0)]);
      if (g === 'o') {
        snow.push([tp(0.16, j, 1.8), tp(0.56, j, 1.8)]);
        if (D >= 1) { hi.push([tp(0.04, j, 1.25), tp(0.64, j, 1.25)]); rings.push([tp(0.70, j, 0), tp(0.72, j, 0)], [tp(0.885, j, 0), tp(0.9, j, 0)]); }
      }
    }
    const rw = Math.max(3.7, px * 3.2), nw = Math.max(3.3, px * 2.9), tw = Math.max(2.9, px * 2.5);
    bseg('#2f3932', rw, 'butt', bodies.o); bseg('#28302a', rw, 'butt', bodies.i);
    if (D >= 1) bseg('rgba(120,140,120,0.5)', Math.max(1.0, px * 0.8), 'round', hi);
    bseg('#d8d8cb', nw, 'butt', noses.o); bseg('#b9b9ad', nw, 'butt', noses.i);
    bseg(tm.mark, tw, 'round', tips.o); bseg(U.shade(tm.mark, 0.82), tw, 'round', tips.i);
    if (D >= 1) bseg('#8b2f25', Math.max(3.9, px * 3.3), 'butt', rings);
    bseg('rgba(243,248,252,0.78)', Math.max(1.9, px * 1.6), 'round', snow);
    // pod side rails (visible side)
    if (side) {
      const jr = side * 4.35;
      line3l(ctx, fr, proj, tp(0.03, jr, -2.1), tp(0.9, jr, -2.1), '#3d4842', Math.max(1.4, px * 1.2));
      if (D >= 2) line3l(ctx, fr, proj, tp(0.05, jr, 2.75), tp(0.62, jr, 2.75), 'rgba(200,214,200,0.4)', Math.max(1.0, px * 0.8));
    }

    /* firing flash at the rocket tip + backblast */
    if (u.flashT > 0) {
      const jf = side === -1 ? -3.15 : 3.15;
      const f = Math.min(1, u.flashT * 5);
      const tip = tp(1.07, jf, 0), p = P3(fr, proj, tip[0], tip[1], tip[2]);
      const r = (10 + u.flashT * 30) * px;
      glow(ctx, p, r, [[0, 'rgba(255,250,222,' + (0.98 * f).toFixed(3) + ')'], [0.4, 'rgba(255,190,86,' + (0.85 * f).toFixed(3) + ')'], [1, 'rgba(255,120,30,0)']]);
      const bk = tp(-0.12, jf, 0), bp = P3(fr, proj, bk[0], bk[1], bk[2]);
      glow(ctx, bp, r * 0.8, [[0, 'rgba(255,214,150,' + (0.7 * f).toFixed(3) + ')'], [0.5, 'rgba(210,190,170,' + (0.4 * f).toFixed(3) + ')'], [1, 'rgba(190,180,170,0)']]);
    }
  }

  /* ------------------------------ INFANTRY SQUAD ------------------------------ */
  const INF_PACK = '#4d493a', INF_PACK_TOP = '#6c6650', INF_ROLL = '#6d664e', INF_ROLL_TOP = '#8c8569';
  const INF_SKIN = '#c99777', INF_BOOT = '#1f2528';

  function drawSoldier(ctx, proj, u, tm, m, px, D, t, firing) {
    const k = m.k, isRocket = k === 4, moving = m.moving;
    const wx = m.x, wy = m.y, bob = m.bob, sa = m.sa;
    const sfr = frame(wx, wy, sa);
    const lw = Math.max(0.85, px * 0.6);
    const g0 = sfr(0.9, 0.7), gp = proj(g0[0], g0[1], 0);

    if (D === 0) {
      /* simplified silhouette for low quality */
      ctx.fillStyle = 'rgba(24,40,60,0.18)';
      ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 5.4 * px, 5.2 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
      for (const sd of [-1, 1]) {
        const sw = moving ? Math.sin(m.ph + (sd > 0 ? Math.PI : 0)) * 1.8 : (sd > 0 ? 0.9 : -0.8);
        const f = sfr(sw, sd * 1.35);
        G.line3(ctx, proj, wx + Math.cos(sa) * 0.2, wy + Math.sin(sa) * 0.2 + sd * 0.3, 5.4, f[0], f[1], 0.4, tm.coatDark, Math.max(1.9, px * 1.6));
      }
      const tc = sfr(0, 0);
      G.box(ctx, proj, tc[0], tc[1], 5.4 + bob * 0.4, 3.3, 4.7, 6.0, sa, tm.coat, { top: U.shade(tm.coat, 1.08), lw: lw, stroke: 'rgba(20,28,26,0.4)' });
      const hc = sfr(0.3, 0);
      G.circle3(ctx, proj, hc[0], hc[1], 13.15 + bob * 0.4, 2.3, tm.helmet, 'rgba(16,22,20,0.5)', lw * 0.8);
      G.circle3(ctx, proj, hc[0] - 0.2, hc[1] - 0.3, 13.85 + bob * 0.4, 1.15, 'rgba(240,246,250,0.8)', null, 0);
      if (isRocket) {
        stroke3(ctx, sfr, proj, [[-4.8, 1.4, 8.6 + bob * 0.4], [9.4, 1.4, 10.3 + bob * 0.4]], '#46503e', Math.max(2.8, px * 2.6), 'butt');
        const wp = P3(sfr, proj, 10.6, 1.4, 10.6 + bob * 0.4);
        ctx.fillStyle = tm.mark; ctx.beginPath(); ctx.arc(wp[0], wp[1], Math.max(1.3, 1.8 * px), 0, Math.PI * 2); ctx.fill();
      } else {
        stroke3(ctx, sfr, proj, [[-0.9, 1.7, 8.75 + bob * 0.4], [10.4, 1.6, 8.25 + bob * 0.4]], '#262d2b', Math.max(1.5, px * 1.3));
      }
      if (firing && !isRocket) {
        const fp = P3(sfr, proj, 11.5, 1.6, 8.1 + bob * 0.5);
        muzzleStar(ctx, fp, 4.4 * px * (0.85 + 0.25 * Math.sin(t * 50 + k * 1.7)), Math.atan2(Math.sin(sa) * TILT, Math.cos(sa)) + k, 'rgba(255,208,100,0.92)', 'rgba(255,251,230,0.96)');
      }
      return;
    }

    /* soft layered ground shadow (single soft pool at medium detail) */
    ctx.fillStyle = 'rgba(24,40,62,0.15)';
    ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 6.3 * px, 5.7 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
    if (D >= 2) {
      ctx.fillStyle = 'rgba(22,38,58,0.20)';
      ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 5.0 * px, 4.6 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
    }

    const front = Math.sin(sa) > 0.09, back = Math.sin(sa) < -0.09;
    const ns = Math.cos(sa) >= 0 ? 1 : -1; // near side (+j toward the camera)
    const wj = ns * 1.55;
    const tz = 5.95 + bob * 0.4; // torso base

    /* legs + boots (walk cycle when moving, staggered stance when idle) */
    for (const sd of [-1, 1]) {
      const ph = m.ph + (sd > 0 ? Math.PI : 0);
      const sw = moving ? Math.sin(ph) * 1.95 : (sd > 0 ? 1.0 : -0.85);
      const lift = moving ? Math.max(0, Math.cos(ph)) * 1.1 : 0;
      const hip = [-0.15, sd * 1.25, 6.35 + bob * 0.35];
      const knee = [sw * 0.48 + 0.72, sd * 1.42, 3.62 + lift * 0.62];
      const ankle = [sw, sd * 1.48, 0.8 + lift];
      stroke3(ctx, sfr, proj, [hip, knee, ankle], sd === ns ? tm.coatDark : U.shade(tm.coatDark, 0.86), Math.max(2.1, px * 1.85));
      stroke3(ctx, sfr, proj, [[ankle[0] - 0.35, sd * 1.48, 0.52 + lift], [ankle[0] + 1.5, sd * 1.48, 0.45 + lift * 0.8]], INF_BOOT, Math.max(2.5, px * 2.2));
      if (D >= 2) stroke3(ctx, sfr, proj, [[knee[0] - 0.2, sd * 1.58, knee[2] + 0.25], [knee[0] + 0.95, sd * 1.58, knee[2] - 0.12]], U.shade(tm.coatDark, 1.32), Math.max(1.6, px * 1.35));
    }

    /* far arm (support arm), behind the torso */
    const armW = Math.max(2.0, px * 1.8), foreW = Math.max(1.9, px * 1.7);
    const farSd = -ns;
    {
      const sh = [0.05, farSd * 2.45, tz + 5.0];
      const el = isRocket ? [1.2, farSd * 3.35, tz + 3.0] : [1.45, farSd * 3.35, tz + 3.0];
      const hd = isRocket ? [3.4, wj * 0.9, tz + 3.95] : [5.9, wj, tz + 2.65];
      stroke3(ctx, sfr, proj, [sh, el], U.shade(tm.coat, 0.86), armW);
      stroke3(ctx, sfr, proj, [el, hd], U.shade(tm.coatDark, 0.92), foreW);
      const hp = P3(sfr, proj, hd[0], hd[1], hd[2]);
      ctx.fillStyle = '#252b28'; ctx.beginPath(); ctx.arc(hp[0], hp[1], Math.max(1.15, 1.35 * px), 0, Math.PI * 2); ctx.fill();
    }

    /* torso, belt / webbing */
    const tc = sfr(0, 0);
    G.box(ctx, proj, tc[0], tc[1], tz, 3.25, 4.95, 5.55, sa, tm.coat, { top: U.shade(tm.coat, 1.1), lw: lw, stroke: 'rgba(18,26,24,0.46)' });
    if (D >= 2) G.box(ctx, proj, tc[0], tc[1], tz + 0.35, 3.45, 5.12, 0.6, sa, '#343b31', { top: U.shade(tm.coatDark, 1.0), lw: lw * 0.7, stroke: 'rgba(14,20,18,0.35)' });

    /* plate carrier + pouches on the chest (camera-facing) */
    if (front) {
      const fi = 1.7;
      poly3(ctx, sfr, proj, [[fi, -2.02, tz + 1.1], [fi, 2.02, tz + 1.1], [fi, 1.84, tz + 4.85], [fi, -1.84, tz + 4.85]], U.shade(tm.coatDark, 0.96), 'rgba(14,22,20,0.42)', lw * 0.85);
      if (D >= 2) for (let pI = 0; pI < 3; pI++) {
        const jp = -1.72 + pI * 1.18;
        const pf = pI === 1 ? U.shade(tm.coatDark, 0.8) : U.shade(tm.coatDark, 1.08);
        poly3(ctx, sfr, proj, [[fi + 0.07, jp, tz + 1.35], [fi + 0.07, jp + 1.02, tz + 1.35], [fi + 0.07, jp + 1.02, tz + 2.7], [fi + 0.07, jp, tz + 2.7]], pf, 'rgba(12,18,16,0.45)', lw * 0.6);
        line3l(ctx, sfr, proj, [fi + 0.09, jp + 0.12, tz + 2.58], [fi + 0.09, jp + 0.9, tz + 2.58], 'rgba(255,255,255,0.14)', lw * 0.7);
      }
      // shoulder patch (squad leader wears team colour)
      poly3(ctx, sfr, proj, [[fi + 0.07, 0.9, tz + 3.65], [fi + 0.07, 1.68, tz + 3.65], [fi + 0.07, 1.68, tz + 4.55], [fi + 0.07, 0.9, tz + 4.55]], k === 0 ? tm.ui : tm.accent, null, 0);
      // collar / scarf
      poly3(ctx, sfr, proj, [[fi - 0.1, -1.3, tz + 4.95], [fi - 0.1, 1.3, tz + 4.95], [fi - 0.1, 0.9, tz + 5.6], [fi - 0.1, -0.9, tz + 5.6]], U.shade(tm.coat, 0.82), null, 0);
    }

    /* backpack, bedroll, radio whip (facing away) */
    if (back) {
      let bc = sfr(-2.35, 0);
      G.box(ctx, proj, bc[0], bc[1], tz + 0.75, 2.1, 3.85, 4.65, sa, INF_PACK, { top: INF_PACK_TOP, lw: lw, stroke: 'rgba(16,20,20,0.45)' });
      bc = sfr(-2.45, 0);
      G.box(ctx, proj, bc[0], bc[1], tz + 5.45, 1.9, 4.15, 1.15, sa, INF_ROLL, { top: INF_ROLL_TOP, lw: lw * 0.85, stroke: 'rgba(16,20,20,0.45)' });
      if (D >= 2) {
        line3l(ctx, sfr, proj, [-3.42, -1.2, tz + 1.1], [-3.42, -1.2, tz + 5.1], 'rgba(24,26,22,0.5)', lw * 0.8);
        line3l(ctx, sfr, proj, [-3.42, 1.2, tz + 1.1], [-3.42, 1.2, tz + 5.1], 'rgba(24,26,22,0.5)', lw * 0.8);
      }
      poly3(ctx, sfr, proj, [[-3.42, -1.85, tz + 4.9], [-3.42, 0.6, tz + 5.0], [-3.42, 1.8, tz + 4.2], [-3.42, 0.1, tz + 3.9], [-3.42, -1.5, tz + 4.15]], 'rgba(244,248,252,0.72)', null, 0);
      if (k === 1) {
        const sw = Math.sin(t * 2.4 + (u.id || 0)) * 0.8;
        path3(ctx, sfr, proj, [[-2.5, 1.45, tz + 5.8], [-2.9 + sw * 0.35, 1.55, tz + 9.2], [-3.7 + sw, 1.65, tz + 12.6]], '#2a3135', Math.max(0.85, px * 0.6));
      }
    }
    // snow dusting on the shoulders
    if (D >= 2) poly3(ctx, sfr, proj, [[-1.62, -2.47, tz + 5.58], [0.5, -2.47, tz + 5.58], [1.4, -0.8, tz + 5.58], [-0.2, 0.5, tz + 5.58], [-1.62, -0.6, tz + 5.58]], 'rgba(243,248,252,0.62)', null, 0);

    /* neck scarf, head, helmet, snow cap */
    stroke3(ctx, sfr, proj, [[0.15, -1.15, tz + 5.55], [0.15, 1.15, tz + 5.55]], U.shade(tm.coatDark, 0.9), Math.max(2.4, px * 2.1));
    const hc = sfr(0.25, 0), hz = tz + 6.95;
    G.circle3(ctx, proj, hc[0] + 0.25, hc[1], hz - 0.55, 2.0, '#3a3c33', null, 0);
    G.circle3(ctx, proj, hc[0], hc[1], hz + 0.2, 2.45, tm.helmet, 'rgba(14,20,18,0.52)', lw);
    if (front) {
      const fp = sfr(1.25, 0);
      G.circle3(ctx, proj, fp[0], fp[1], hz - 0.55, 1.12, INF_SKIN, 'rgba(40,32,26,0.4)', lw * 0.6);
      if (D >= 2) line3l(ctx, sfr, proj, [1.45, -0.95, hz + 0.05], [1.45, 0.95, hz + 0.05], '#22292b', Math.max(1.2, px * 1.0));
    }
    G.circle3(ctx, proj, hc[0] - 0.25, hc[1] - 0.25, hz + 1.45, 1.35, 'rgba(243,248,252,0.86)', null, 0);
    if (D >= 2) G.circle3(ctx, proj, hc[0] + 0.35, hc[1] - 0.42, hz + 0.8, 0.72, 'rgba(243,248,252,0.6)', null, 0);

    /* weapon */
    const wz = tz + 3.0;
    if (isRocket) {
      const rz0 = tz + 3.1;
      stroke3(ctx, sfr, proj, [[-5.2, wj, rz0 - 0.15], [8.6, wj, rz0 + 0.95]], '#4c523e', Math.max(3.0, px * 2.8), 'butt');
      stroke3(ctx, sfr, proj, [[0.6, wj, rz0 + 0.38], [3.4, wj, rz0 + 0.66]], '#343b2e', Math.max(3.6, px * 3.3), 'butt');
      stroke3(ctx, sfr, proj, [[-6.4, wj, rz0 - 0.35], [-4.6, wj, rz0 - 0.08]], '#5c4a33', Math.max(3.6, px * 3.2), 'butt');
      stroke3(ctx, sfr, proj, [[7.6, wj, rz0 + 0.82], [9.0, wj, rz0 + 1.0]], '#5c4a33', Math.max(3.8, px * 3.4), 'butt');
      if (D >= 1) stroke3(ctx, sfr, proj, [[-4.4, wj, rz0 + 0.3], [7.6, wj, rz0 + 1.32]], 'rgba(150,162,132,0.5)', Math.max(1.0, px * 0.8));
      stroke3(ctx, sfr, proj, [[9.0, wj, rz0 + 1.0], [11.7, wj, rz0 + 1.32]], '#d6d6c8', Math.max(3.5, px * 3.1), 'round');
      const tp = P3(sfr, proj, 12.15, wj, rz0 + 1.38);
      ctx.fillStyle = tm.mark; ctx.beginPath(); ctx.arc(tp[0], tp[1], Math.max(1.4, 1.95 * px), 0, Math.PI * 2); ctx.fill();
      if (D >= 2) {
        ctx.fillStyle = '#2a2f2c'; ctx.beginPath(); ctx.arc(tp[0] + 0.4 * px, tp[1], Math.max(0.6, 0.75 * px), 0, Math.PI * 2); ctx.fill();
        line3l(ctx, sfr, proj, [3.6, wj, rz0 + 0.75], [3.6, wj, rz0 + 1.9], '#252c2e', Math.max(1.2, px * 1.0));
      }
      if (u.flashT > 0) {
        const f = Math.min(1, u.flashT * 5);
        const fp = P3(sfr, proj, 14.2, wj, rz0 + 2.0), bp = P3(sfr, proj, -7.4, wj, rz0 - 0.75);
        const r = (8 + u.flashT * 26) * px;
        glow(ctx, fp, r, [[0, 'rgba(255,250,226,' + (0.95 * f).toFixed(3) + ')'], [0.4, 'rgba(255,190,86,' + (0.8 * f).toFixed(3) + ')'], [1, 'rgba(255,120,30,0)']]);
        glow(ctx, bp, r * 0.85, [[0, 'rgba(255,224,176,' + (0.7 * f).toFixed(3) + ')'], [0.45, 'rgba(214,196,178,' + (0.45 * f).toFixed(3) + ')'], [1, 'rgba(190,180,170,0)']]);
      }
    } else {
      stroke3(ctx, sfr, proj, [[-1.65, wj, wz - 0.12], [1.05, wj, wz + 0.12]], '#4b3d2c', Math.max(1.75, px * 1.55));
      stroke3(ctx, sfr, proj, [[0.55, wj, wz + 0.1], [4.95, wj, wz + 0.02]], '#23292c', Math.max(1.75, px * 1.55));
      stroke3(ctx, sfr, proj, [[4.7, wj, wz], [7.65, wj, wz - 0.05]], '#4d4a39', Math.max(1.5, px * 1.3));
      stroke3(ctx, sfr, proj, [[7.4, wj, wz - 0.04], [10.65, wj, wz - 0.08]], '#1f2528', Math.max(1.05, px * 0.92));
      stroke3(ctx, sfr, proj, [[10.3, wj, wz - 0.08], [11.15, wj, wz - 0.09]], '#2b3235', Math.max(1.55, px * 1.35));
      stroke3(ctx, sfr, proj, [[3.35, wj, wz - 0.05], [3.9, wj, wz - 1.78]], '#262c2b', Math.max(1.3, px * 1.15));
      stroke3(ctx, sfr, proj, [[2.25, wj, wz + 0.62], [3.95, wj, wz + 0.6]], '#2b3235', Math.max(1.7, px * 1.45));
      stroke3(ctx, sfr, proj, [[9.35, wj, wz - 0.05], [9.35, wj, wz + 0.55]], '#252b2e', Math.max(1.0, px * 0.85));
      if (D >= 2) {
        // sling
        const s0 = P3(sfr, proj, -1.2, wj + 0.15, wz - 0.45), s1 = P3(sfr, proj, 0.4, wj + 0.25, wz - 1.75), s2 = P3(sfr, proj, 3.6, wj + 0.25, wz - 1.9), s3 = P3(sfr, proj, 6.9, wj + 0.15, wz - 0.65);
        ctx.strokeStyle = 'rgba(36,34,28,0.8)'; ctx.lineWidth = Math.max(0.8, px * 0.6); ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(s0[0], s0[1]); ctx.quadraticCurveTo(s1[0], s1[1] + 1.2 * px, s2[0], s2[1]); ctx.lineTo(s3[0], s3[1]); ctx.stroke();
        // lens glint on the optic
        const lg = P3(sfr, proj, 2.4, wj, wz + 0.95);
        ctx.fillStyle = 'rgba(160,200,214,0.8)'; ctx.beginPath(); ctx.arc(lg[0], lg[1], Math.max(0.6, px * 0.45), 0, Math.PI * 2); ctx.fill();
      }
      if (firing) {
        const fp = P3(sfr, proj, 11.6, wj, wz - 0.02);
        const sAng = Math.atan2(Math.sin(sa) * TILT, Math.cos(sa));
        const rr = (4.6 + 1.2 * Math.sin(t * 55 + k * 1.3)) * px;
        muzzleStar(ctx, fp, rr, sAng + k, 'rgba(255,206,96,0.95)', 'rgba(255,252,232,0.98)');
        if (D >= 2) glow(ctx, fp, rr * 1.5, [[0, 'rgba(255,214,120,0.35)'], [1, 'rgba(255,170,60,0)']]);
      }
    }

    /* near arm (trigger arm) over the weapon */
    {
      const sh = [0.05, ns * 2.45, tz + 5.0];
      const el = isRocket ? [1.5, ns * 3.45, tz + 3.0] : [1.05, ns * 3.7, tz + 3.0];
      const hd = isRocket ? [1.7, wj, tz + 3.05] : [2.3, wj * 1.02, tz + 3.02];
      stroke3(ctx, sfr, proj, [sh, el], U.shade(tm.coat, 1.04), armW);
      if (D >= 2 && k === 0) {
        const m1 = [sh[0] + (el[0] - sh[0]) * 0.45, sh[1] + (el[1] - sh[1]) * 0.45, sh[2] + (el[2] - sh[2]) * 0.45];
        const m2 = [m1[0] + (el[0] - sh[0]) * 0.2, m1[1] + (el[1] - sh[1]) * 0.2, m1[2] + (el[2] - sh[2]) * 0.2];
        stroke3(ctx, sfr, proj, [m1, m2], tm.ui, armW * 1.08);
      }
      stroke3(ctx, sfr, proj, [el, hd], U.shade(tm.coatDark, 1.02), foreW);
      const hp = P3(sfr, proj, hd[0], hd[1], hd[2]);
      ctx.fillStyle = '#272e2b'; ctx.beginPath(); ctx.arc(hp[0], hp[1], Math.max(1.15, 1.35 * px), 0, Math.PI * 2); ctx.fill();
    }
  }

  function drawInfantry(ctx, proj, u, px, tm) {
    const squad = u.squad;
    const alive = Math.max(1, Math.min(squad.length, Math.ceil(squad.length * (u.hp / u.maxHp))));
    const D = detailLevel(px), t = unitTime();
    const moving = u.vx * u.vx + u.vy * u.vy > 9;
    const firing = u.volleyFlashT > 0;
    const fr = frame(u.x, u.y, u.ang);
    const list = [];
    for (let k = 0; k < alive; k++) {
      const s = squad[k], p = fr(s[0], s[1]);
      const ph = t * 9.2 + k * 1.7;
      const bob = moving ? Math.abs(Math.sin(ph)) * 1.05 : 0;
      const sa = u.ang + (moving ? 0 : Math.sin(t * 0.7 + k * 1.9) * 0.07);
      list.push({ k, x: p[0], y: p[1], ox: s[0], oy: s[1], moving, ph, bob, sa });
    }
    list.sort((a, b) => a.y - b.y);
    // formation shadow
    const gc = fr(-10, 0), sp = proj(gc[0], gc[1], 0);
    ctx.fillStyle = D >= 1 ? 'rgba(24,40,60,0.10)' : 'rgba(24,40,60,0.16)';
    ctx.beginPath(); ctx.ellipse(sp[0], sp[1], (D >= 1 ? 18 : 21) * px, 19 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
    for (let i = 0; i < list.length; i++) drawSoldier(ctx, proj, u, tm, list[i], px, D, t, firing);
  }

  /* ------------------------------ RECON ARMORED SCOUT CAR ------------------------------ */
  const RECON_PROF = [[-13.5, 3.2], [13.2, 3.2], [14.4, 5.4], [9.2, 7.6], [5.8, 11.4], [-5.2, 11.4], [-11.8, 7.8], [-13.5, 6.2]];
  function drawRecon(ctx, proj, u, px, tm) {
    const x = u.x, y = u.y, a = u.ang, ta = u.turretAng;
    const D = detailLevel(px), t = unitTime();
    const lw = Math.max(0.8, px * 0.55), lwT = Math.max(0.6, px * 0.4);
    const ST = 'rgba(20,28,34,0.42)';
    const fr = frame(x, y, a);
    const side = faceVisible(a, 'R') ? 1 : (faceVisible(a, '-R') ? -1 : 0);

    groundBlob(ctx, fr, proj, 2.2, 2.0, 19.5, 11.8, 'rgba(26,42,62,0.12)');
    groundBlob(ctx, fr, proj, 0.8, 1.0, 17.5, 10.2, 'rgba(20,34,52,0.17)');

    // 4 rugged off-road wheels
    for (const ai of [-8.8, 8.8]) for (const s of [-1, 1]) {
      const c = fr(ai, s * 6.4);
      G.box(ctx, proj, c[0], c[1], 0.15, 6.5, 3.0, 6.3, a, '#22272a', { top: '#343b3f', lw: lw * 0.9, stroke: ST });
    }
    // armored hull
    extrude(ctx, proj, fr, a, RECON_PROF, -6.2, 6.2, tm.hull, { lw, stroke: ST, edgeCol: { 3: tm.glass } });
    // visible side wheel discs + doors + team mark
    if (side) {
      const js = side * 7.98;
      for (const ai of [-8.8, 8.8]) {
        discSide(ctx, fr, proj, js, ai, 3.3, 3.2, '#1d2326', 'rgba(8,12,14,0.55)', lwT, 12);
        discSide(ctx, fr, proj, js + side * 0.04, ai, 3.3, 1.9, U.shade(tm.hullDark, 1.15), 'rgba(10,14,16,0.45)', lwT, 10);
        dot3(ctx, fr, proj, ai, js + side * 0.07, 3.3, Math.max(1.2, px * 1.1), '#727e87');
      }
      const jc = side * 6.26;
      poly3(ctx, fr, proj, [[-3.5, jc + side * 0.02, 8.3], [4.5, jc + side * 0.02, 8.3], [3.6, jc + side * 0.02, 10.6], [-2.8, jc + side * 0.02, 10.6]], '#5d8192', 'rgba(16,24,28,0.5)', lwT);
      poly3(ctx, fr, proj, [[-7.2, jc + side * 0.03, 5.4], [-4.8, jc + side * 0.03, 5.4], [-4.8, jc + side * 0.03, 6.2], [-7.2, jc + side * 0.03, 6.2]], tm.ui, null, 0);
    }
    // spare wheel on rear slope + snow coat on roof
    const sp = fr(-12.2, 0);
    G.box(ctx, proj, sp[0], sp[1], 6.4, 2.4, 6.0, 5.5, a, '#24292c', { top: '#3c4347', lw: lw * 0.85, stroke: ST });
    const sSnow = Math.min(0.95, 0.58 + (u.snowCoat || 0) * 0.36);
    poly3(ctx, fr, proj, [[-4.5, -5.0, 11.46], [4.8, -5.0, 11.46], [4.6, 4.8, 11.46], [-4.2, 4.8, 11.46]], 'rgba(243,248,252,' + sSnow.toFixed(2) + ')', null, 0);
    // headlights
    if (Math.sin(a) > 0.04) {
      for (const s of [-1, 1]) {
        const hl = fr(14.3, s * 4.4);
        G.circle3(ctx, proj, hl[0], hl[1], 5.6, 0.85, '#f8f2d2', 'rgba(40,46,48,0.6)', lwT);
      }
    }
    // roof remote turret + 20mm autocannon + rotating radar sensor
    const tc = fr(0.2, 0), tfr = frame(tc[0], tc[1], ta);
    G.box(ctx, proj, tc[0], tc[1], 11.4, 6.8, 5.6, 2.4, ta, tm.hullDark, { top: U.shade(tm.hull, 1.12), lw: lw * 0.9, stroke: ST });
    const brl = tfr(7.2, 0);
    G.box(ctx, proj, brl[0], brl[1], 12.2, 9.5, 1.1, 1.1, ta, '#2f373a', { top: '#4f5a60', lw: lwT * 1.4, stroke: ST });
    // rotating radar pod
    const rAng = t * 2.6 + (u.id || 0);
    const rc = fr(-3.5, 2.2), rfr = frame(rc[0], rc[1], rAng);
    G.line3(ctx, proj, rc[0], rc[1], 11.4, rc[0], rc[1], 15.6, '#394247', Math.max(1.3, px * 1.1));
    const ra = rfr(0, -2.5), rb = rfr(0, 2.5);
    G.line3(ctx, proj, ra[0], ra[1], 15.6, rb[0], rb[1], 15.6, tm.ui, Math.max(2.2, px * 1.8));
    // antenna
    if (D >= 1) path3(ctx, fr, proj, [[-4.8, -4.6, 11.2], [-5.5, -4.8, 16.5], [-6.2, -5.0, 21.0]], '#2a3135', Math.max(0.85, px * 0.6));
    if (u.flashT > 0) {
      const tp = tfr(12.2, 0), fp = proj(tp[0], tp[1], 12.7);
      muzzleStar(ctx, fp, 6.2 * px, Math.atan2(Math.sin(ta) * TILT, Math.cos(ta)), 'rgba(255,214,110,0.95)', 'rgba(255,252,232,0.98)');
    }
  }

  /* ------------------------------ SNIPER TEAM (2-MAN GHILLIE) ------------------------------ */
  function drawSniper(ctx, proj, u, px, tm) {
    const D = detailLevel(px), t = unitTime(), fr = frame(u.x, u.y, u.ang);
    const moving = u.vx * u.vx + u.vy * u.vy > 9;
    const squad = u.squad || [[3, -2], [-6, 4]];
    const alive = Math.max(1, Math.min(squad.length, Math.ceil(squad.length * (u.hp / u.maxHp))));
    ctx.save();
    if (u.cloaked) ctx.globalAlpha = 0.56;
    const lw = Math.max(0.85, px * 0.6);
    for (let k = 0; k < alive; k++) {
      const off = squad[k], p = fr(off[0], off[1]), sa = u.ang;
      const sfr = frame(p[0], p[1], sa);
      const bob = moving ? Math.abs(Math.sin(t * 8.5 + k * 2.1)) * 0.8 : 0;
      const gp = proj(p[0], p[1], 0);
      ctx.fillStyle = 'rgba(24,40,60,0.14)';
      ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 5.6 * px, 5.0 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
      // ghillie cloak body (arctic mottled white/grey/olive)
      const cloak = U.mix('#dbe4ea', tm.coat, 0.34);
      const cloakD = U.mix('#b6c5d0', tm.coatDark, 0.42);
      const tz = moving ? 4.2 + bob * 0.4 : 2.2;
      G.box(ctx, proj, p[0], p[1], tz, 4.4, 5.4, moving ? 5.2 : 4.2, sa, cloak, { top: '#eef4f8', lw, stroke: 'rgba(22,32,36,0.4)' });
      // hood
      const hc = sfr(0.6, 0), hz = tz + (moving ? 6.2 : 5.1);
      G.circle3(ctx, proj, hc[0], hc[1], hz, 2.35, cloakD, 'rgba(18,26,28,0.45)', lw);
      G.circle3(ctx, proj, hc[0] - 0.2, hc[1] - 0.2, hz + 1.0, 1.3, 'rgba(244,249,252,0.88)', null, 0);
      if (k === 0) {
        // long suppressed sniper rifle + scope + bipod
        const wz = tz + 2.4, wj = 1.6;
        stroke3(ctx, sfr, proj, [[-1.2, wj, wz], [13.5, wj, wz - 0.1]], '#2b3330', Math.max(1.8, px * 1.55));
        stroke3(ctx, sfr, proj, [[11.0, wj, wz - 0.08], [14.8, wj, wz - 0.1]], '#1a2022', Math.max(2.3, px * 2.0));
        stroke3(ctx, sfr, proj, [[2.5, wj, wz + 0.72], [6.2, wj, wz + 0.72]], '#1f2528', Math.max(1.7, px * 1.4));
        if (!moving) line3l(ctx, sfr, proj, [8.5, wj, wz - 0.1], [9.5, wj + 1.6, 0.4], '#394042', Math.max(0.9, px * 0.75));
        if (u.flashT > 0) {
          const fp = P3(sfr, proj, 15.6, wj, wz - 0.1);
          muzzleStar(ctx, fp, 6.2 * px, Math.atan2(Math.sin(sa) * TILT, Math.cos(sa)), 'rgba(255,222,120,0.95)', '#fffce6');
        }
      } else {
        // spotter binoculars & radio whip
        const wz = tz + 3.6;
        stroke3(ctx, sfr, proj, [[1.5, 0.6, wz], [3.6, 0.6, wz + 0.2]], '#2c3336', Math.max(1.6, px * 1.4));
        const sw = Math.sin(t * 2.2 + (u.id || 0)) * 0.7;
        path3(ctx, sfr, proj, [[-2.0, 1.3, tz + 3.6], [-2.6 + sw, 1.5, tz + 10.4]], '#2a3135', Math.max(0.85, px * 0.6));
      }
    }
    ctx.restore();
  }

  /* ------------------------------ ATGM ANTI-TANK CREW ------------------------------ */
  function drawAtgm(ctx, proj, u, px, tm) {
    const D = detailLevel(px), t = unitTime(), fr = frame(u.x, u.y, u.ang);
    const moving = u.vx * u.vx + u.vy * u.vy > 9;
    const lw = Math.max(0.85, px * 0.6);
    const squad = u.squad || [[-2, -2.5], [-8.5, 3.5]];
    const alive = Math.max(1, Math.min(squad.length, Math.ceil(squad.length * (u.hp / u.maxHp))));
    const gp = proj(u.x, u.y, 0);
    ctx.fillStyle = 'rgba(24,40,60,0.14)';
    ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 11 * px, 10 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
    for (let k = 0; k < alive; k++) {
      const off = squad[k], p = fr(off[0], off[1]);
      const bob = moving ? Math.abs(Math.sin(t * 8.6 + k * 2.0)) * 0.9 : 0;
      const sfr = frame(p[0], p[1], u.ang);
      const tz = moving ? 4.8 + bob * 0.4 : 3.2;
      G.box(ctx, proj, p[0], p[1], tz, 3.3, 4.8, 5.2, u.ang, tm.coat, { top: U.shade(tm.coat, 1.1), lw, stroke: 'rgba(18,26,24,0.45)' });
      const hc = sfr(0.2, 0);
      G.circle3(ctx, proj, hc[0], hc[1], tz + 6.4, 2.35, tm.helmet, 'rgba(14,20,18,0.5)', lw);
      G.circle3(ctx, proj, hc[0] - 0.2, hc[1] - 0.2, tz + 7.4, 1.25, 'rgba(243,248,252,0.85)', null, 0);
      if (k === 1) {
        // spare ATGM tube on shoulder/arms
        stroke3(ctx, sfr, proj, [[-3.5, 1.5, tz + 3.2], [5.5, 1.5, tz + 4.4]], '#505b40', Math.max(2.6, px * 2.3), 'butt');
        stroke3(ctx, sfr, proj, [[4.5, 1.5, tz + 4.3], [5.8, 1.5, tz + 4.5]], tm.mark, Math.max(2.8, px * 2.4), 'butt');
      }
    }
    // tripod ATGM launcher in front
    const lc = fr(4.5, 0), lfr = frame(lc[0], lc[1], u.ang);
    const lz = moving ? 7.8 : 5.4;
    if (!moving) {
      line3l(ctx, lfr, proj, [0, 0, lz], [4.2, 0, 0.2], '#333b3f', Math.max(1.2, px * 1.0));
      line3l(ctx, lfr, proj, [0, 0, lz], [-2.8, -3.2, 0.2], '#333b3f', Math.max(1.2, px * 1.0));
      line3l(ctx, lfr, proj, [0, 0, lz], [-2.8, 3.2, 0.2], '#333b3f', Math.max(1.2, px * 1.0));
    }
    stroke3(ctx, lfr, proj, [[-5.6, 0, lz - 0.3], [8.8, 0, lz + 1.8]], '#4c583e', Math.max(3.4, px * 3.1), 'butt');
    stroke3(ctx, lfr, proj, [[7.6, 0, lz + 1.62], [9.4, 0, lz + 1.9]], tm.mark, Math.max(3.7, px * 3.3), 'butt');
    if (D >= 1) {
      const op = lfr(1.0, -1.8);
      G.box(ctx, proj, op[0], op[1], lz + 0.6, 2.6, 1.6, 1.8, u.ang, '#2c3436', { top: '#4a5559', lw: lw * 0.8 });
    }
    if (u.flashT > 0) {
      const f = Math.min(1, u.flashT * 5);
      const fp = P3(lfr, proj, 11.2, 0, lz + 2.2), bp = P3(lfr, proj, -7.8, 0, lz - 0.6);
      const r = (9 + u.flashT * 28) * px;
      glow(ctx, fp, r, [[0, 'rgba(255,250,224,' + (0.95 * f).toFixed(3) + ')'], [0.45, 'rgba(255,180,72,' + (0.8 * f).toFixed(3) + ')'], [1, 'rgba(255,110,24,0)']]);
      glow(ctx, bp, r * 0.9, [[0, 'rgba(255,220,160,' + (0.75 * f).toFixed(3) + ')'], [1, 'rgba(180,175,165,0)']]);
    }
  }

  /* ------------------------------ RECON DRONE (AIR SUPPORT) ------------------------------ */
  M.drawDrone = function (ctx, proj, d, px, t) {
    const z = 84, fr = frame(d.x, d.y, d.ang);
    // ground shadow + sweeping sensor cone
    const gp = proj(d.x, d.y, 0);
    ctx.save();
    ctx.fillStyle = 'rgba(20,34,50,0.16)';
    ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 11 * px, 6.5 * px * TILT, d.ang, 0, Math.PI * 2); ctx.fill();
    const grd = ctx.createRadialGradient(gp[0], gp[1], 4 * px, gp[0], gp[1], 68 * px);
    grd.addColorStop(0, 'rgba(145,235,255,0.18)');
    grd.addColorStop(1, 'rgba(145,235,255,0)');
    ctx.fillStyle = grd;
    ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 68 * px, 68 * px * TILT, 0, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
    // swept-wing UAV at altitude z
    const lw = Math.max(0.9, px * 0.7);
    poly3(ctx, fr, proj, [[8, 0, z], [-5, -16, z + 0.5], [-8.5, -16, z + 0.5], [-4.5, 0, z + 0.6], [-8.5, 16, z + 0.5], [-5, 16, z + 0.5]], '#cfd9df', 'rgba(22,30,36,0.5)', lw);
    poly3(ctx, fr, proj, [[10, -1.6, z - 0.5], [10, 1.6, z - 0.5], [-7, 1.4, z + 1.2], [-7, -1.4, z + 1.2]], '#64727c', 'rgba(22,30,36,0.55)', lw);
    line3l(ctx, fr, proj, [-6, -13, z + 0.7], [-7.5, -13, z + 0.7], '#9dbb58', Math.max(1.8, px * 1.4));
    line3l(ctx, fr, proj, [-6, 13, z + 0.7], [-7.5, 13, z + 0.7], '#9dbb58', Math.max(1.8, px * 1.4));
    // blinking nav beacon
    if (Math.sin(t * 9) > 0) {
      const bp = P3(fr, proj, 0, 0, z + 1.5);
      ctx.fillStyle = '#a8f8ff'; ctx.beginPath(); ctx.arc(bp[0], bp[1], Math.max(1.3, 1.8 * px), 0, Math.PI * 2); ctx.fill();
    }
  };

  /* ============================== FLAGS / CRATE ============================== */
  // pole with waving flag; owner: 'p' | 'e' | null
  M.drawFlag = function (ctx, proj, x, y, owner, px, time, scale) {
    const s = scale || 1;
    const lw = Math.max(1, px * 0.9);
    const H = 34 * s;
    // base stones
    const b = proj(x, y, 0);
    ctx.beginPath(); ctx.ellipse(b[0], b[1], 5.5 * s * px, 5.5 * s * px * TILT, 0, 0, Math.PI * 2); ctx.fillStyle = '#7d858a'; ctx.fill();
    ctx.beginPath(); ctx.ellipse(b[0], b[1] - 1.2 * s * px, 4 * s * px, 4 * s * px * TILT, 0, 0, Math.PI * 2); ctx.fillStyle = '#9aa2a6'; ctx.fill();
    G.line3(ctx, proj, x, y, 0, x, y, H, '#4a4f50', lw * 1.9);
    G.line3(ctx, proj, x, y, H, x, y, H + 1.8, '#c9b25a', lw * 2.2);
    // flag cloth: two triangles waving to +x (screen-right)
    const wave = Math.sin(time * 3.4 + x * 0.03) * 2.2 * s;
    const fw = 22 * s, fh = 13 * s, top = H - 1.5;
    const p0 = proj(x, y, top), p1 = proj(x, y, top - fh), p2 = proj(x + fw, y, top - fh + wave * 0.4), p3 = proj(x + fw * 0.94, y, top - 1 + wave);
    const pm = proj(x + fw * 0.5, y, top - fh * 0.5 + wave * 0.6);
    let c1 = '#c9cdd0', c2 = '#9fa6ab', mark = null;
    if (owner === 'p') { c1 = '#8eac4c'; c2 = '#6f8a38'; mark = '#f1f3e2'; }
    else if (owner === 'e') { c1 = '#c9523f'; c2 = '#9c3b2d'; mark = '#f3e6e0'; }
    if (owner) {
      // swallow-tail banner
      G.fillPoly(ctx, [p0, p1, [pm[0] + fw * 0.05 * px, pm[1]], p2, p3], c1, 'rgba(20,26,24,0.45)', lw * 0.8);
      G.fillPoly(ctx, [p0, p1, [pm[0] + fw * 0.02 * px, pm[1]], [p0[0] + fw * 0.25 * px, (p0[1] + p1[1]) / 2]], c2, null, 0);
      // emblem
      const mp = proj(x + fw * 0.36, y, top - fh * 0.5 + wave * 0.3);
      ctx.fillStyle = mark; ctx.beginPath(); ctx.arc(mp[0], mp[1], 2.5 * s * px, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = c2; ctx.beginPath(); ctx.arc(mp[0], mp[1], 1.1 * s * px, 0, Math.PI * 2); ctx.fill();
    } else {
      G.fillPoly(ctx, [p0, p1, [pm[0], pm[1]], p2, p3], '#dfe4e7', 'rgba(40,50,56,0.4)', lw * 0.8);
      G.line3(ctx, proj, x + 1, y, top - 0.5, x + fw * 0.8, y, top - fh * 0.5 + wave * 0.5, 'rgba(90,100,106,0.5)', lw * 0.8);
    }
  };

  // supply crate with optional parachute; z = crate altitude
  M.drawCrate = function (ctx, proj, x, y, z, px, time, chute) {
    const lw = Math.max(0.85, px * 0.8);
    // chute above
    if (chute) {
      const cz = z + 30;
      const p0 = proj(x, y, cz);
      const rx = 20 * px, ry = 11 * px;
      // canopy panels
      ctx.beginPath(); ctx.ellipse(p0[0], p0[1] - ry * 0.4, rx, ry, 0, Math.PI, 0); ctx.closePath();
      ctx.fillStyle = '#d9dfd2'; ctx.fill();
      ctx.strokeStyle = 'rgba(50,60,56,0.5)'; ctx.lineWidth = lw; ctx.stroke();
      ctx.beginPath(); ctx.ellipse(p0[0] - rx * 0.35, p0[1] - ry * 0.55, rx * 0.3, ry * 0.55, 0, Math.PI, 0); ctx.fillStyle = '#f4f6ef'; ctx.fill();
      // ribs
      ctx.strokeStyle = 'rgba(90,100,90,0.5)'; ctx.lineWidth = lw * 0.8;
      for (const f of [-0.5, 0, 0.5]) { ctx.beginPath(); ctx.moveTo(p0[0] + f * rx, p0[1] - ry * 0.4); ctx.lineTo(p0[0] + f * rx * 0.7, p0[1] - ry * 1.42); ctx.stroke(); }
      // cords
      const c0 = proj(x, y, z + 6);
      for (const f of [-0.95, -0.45, 0.45, 0.95]) {
        ctx.strokeStyle = 'rgba(60,68,64,0.65)'; ctx.lineWidth = Math.max(0.9, lw * 0.8);
        ctx.beginPath(); ctx.moveTo(p0[0] + f * rx, p0[1] - ry * 0.4); ctx.lineTo(c0[0] + f * 5 * px, c0[1]); ctx.stroke();
      }
    }
    if (z > 0) {
      // ground shadow of falling crate
      const gp = proj(x, y, 0);
      const k = Math.max(0.2, 1 - z / 380);
      ctx.beginPath(); ctx.ellipse(gp[0], gp[1], 12 * px * k, 12 * px * k * TILT, 0, 0, Math.PI * 2); ctx.fillStyle = 'rgba(28,44,64,0.22)'; ctx.fill();
    }
    // crate
    G.box(ctx, proj, x, y, z, 16, 13, 11, 0.25, '#7d7a55', { top: '#8f8c63', lw });
    G.box(ctx, proj, x, y, z, 17, 3.5, 11.5, 0.25, '#b9543f', { top: null, lw: 0, stroke: null });
    G.box(ctx, proj, x, y, z, 3.5, 14, 11.5, 0.25, '#b9543f', { top: null, lw: 0, stroke: null });
    // tiny star
    G.circle3(ctx, proj, x, y, z + 11.4, 3.2, '#f1e8c4', null, 0);
    // green smoke marker when on ground
    if (z <= 0.01) {
      const gp = proj(x, y, 12);
      const pulse = 0.55 + 0.25 * Math.sin(time * 4);
      const grd = ctx.createRadialGradient(gp[0], gp[1], 0, gp[0], gp[1], 34 * px);
      grd.addColorStop(0, 'rgba(120,220,120,' + (0.35 * pulse) + ')');
      grd.addColorStop(1, 'rgba(120,220,120,0)');
      ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(gp[0], gp[1], 34 * px, 0, Math.PI * 2); ctx.fill();
    }
  };
})();
