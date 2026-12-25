/* SECTOR ZERO — math helpers + a tiny low-poly 3D-to-2D painter (oblique orthographic) */
window.FL = window.FL || {};
(function () {
  const U = FL.U = {};
  U.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
  U.dist2 = (ax, ay, bx, by) => { const dx = ax - bx, dy = ay - by; return dx * dx + dy * dy; };
  U.angDiff = (a, b) => {
    let d = (b - a) % (Math.PI * 2);
    if (d > Math.PI) d -= Math.PI * 2;
    if (d < -Math.PI) d += Math.PI * 2;
    return d;
  };
  U.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = a + 0x6D2B79F5 | 0;
      let t = Math.imul(a ^ a >>> 15, 1 | a);
      t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  };
  U.hash2 = function (x, y) {
    let h = (x * 374761393 + y * 668265263) | 0;
    h = (h ^ (h >>> 13)) * 1274126177 | 0;
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /* closest point info from point to polyline */
  U.distToPolyline = function (px, py, pts) {
    let best = 1e9;
    for (let i = 0; i + 1 < pts.length; i++) {
      const ax = pts[i][0], ay = pts[i][1], bx = pts[i + 1][0], by = pts[i + 1][1];
      const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1;
      let t = ((px - ax) * dx + (py - ay) * dy) / L2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const d = Math.hypot(px - (ax + dx * t), py - (ay + dy * t));
      if (d < best) best = d;
    }
    return best;
  };

  const rgbCache = {};
  function hexRgb(hex) {
    let c = rgbCache[hex];
    if (!c) {
      let h = hex.replace('#', '');
      if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
      c = [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16)];
      rgbCache[hex] = c;
    }
    return c;
  }
  const shadeCache = new Map();
  U.hexRgb = hexRgb;
  U.shade = function (hex, f) {
    if (f === 1) return hex;
    const key = hex + '|' + f.toFixed(2);
    let out = shadeCache.get(key);
    if (out) return out;
    const c = hexRgb(hex);
    out = 'rgb(' + Math.max(0, Math.min(255, Math.round(c[0] * f))) + ',' + Math.max(0, Math.min(255, Math.round(c[1] * f))) + ',' + Math.max(0, Math.min(255, Math.round(c[2] * f))) + ')';
    if (shadeCache.size > 4000) shadeCache.clear();
    shadeCache.set(key, out);
    return out;
  };
  U.mix = function (h1, h2, t) {
    const a = hexRgb(h1), b = hexRgb(h2);
    return 'rgb(' + Math.round(a[0] + (b[0] - a[0]) * t) + ',' + Math.round(a[1] + (b[1] - a[1]) * t) + ',' + Math.round(a[2] + (b[2] - a[2]) * t) + ')';
  };
  U.rgba = function (hex, a) {
    const c = hexRgb(hex);
    return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')';
  };

  const G = FL.Gfx = {};
  const OUT = 'rgba(22,30,36,0.34)';

  G.polyPath = function (ctx, pts) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.closePath();
  };
  G.fillPoly = function (ctx, pts, fill, stroke, lw) {
    G.polyPath(ctx, pts);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.lineJoin = 'round'; ctx.stroke(); }
  };

  /* oriented box: center (cx,cy), local length lx (along ang), width ly, from z0 up h */
  G.box = function (ctx, proj, cx, cy, z0, lx, ly, h, ang, col, opt) {
    opt = opt || {};
    const c = Math.cos(ang), s = Math.sin(ang);
    const fx = c, fy = s, rx = -s, ry = c;
    const hl = lx / 2, hw = ly / 2;
    function P(i, j, z) { return proj(cx + fx * i + rx * j, cy + fy * i + ry * j, z); }
    const faces = [];
    // normals & corner indices (i sign, j sign)
    const defs = [
      [rx, ry, [[-hl, hw], [hl, hw]]],       // +R
      [-rx, -ry, [[-hl, -hw], [hl, -hw]]],   // -R
      [fx, fy, [[hl, -hw], [hl, hw]]],       // +F
      [-fx, -fy, [[-hl, -hw], [-hl, hw]]],   // -F
    ];
    for (const d of defs) {
      if (d[1] <= 0.002) continue;
      faces.push(d);
    }
    faces.sort((a, b) => a[1] - b[1]);
    const stroke = opt.stroke === undefined ? OUT : opt.stroke;
    const lw = opt.lw || 1.05;
    for (const f of faces) {
      const br = 0.76 + 0.24 * Math.max(0, -f[0]) + 0.05 * f[1];
      const p = [P(f[2][0][0], f[2][0][1], z0), P(f[2][1][0], f[2][1][1], z0), P(f[2][1][0], f[2][1][1], z0 + h), P(f[2][0][0], f[2][0][1], z0 + h)];
      G.fillPoly(ctx, p, U.shade(col, br), stroke, lw);
    }
    const top = [P(-hl, -hw, z0 + h), P(hl, -hw, z0 + h), P(hl, hw, z0 + h), P(-hl, hw, z0 + h)];
    G.fillPoly(ctx, top, opt.top || U.shade(col, 1.08), stroke, lw);
    return top;
  };

  /* n-gon prism / cylinder / cone frustum */
  G.prism = function (ctx, proj, cx, cy, r, z0, h, segs, col, opt) {
    opt = opt || {};
    const rTop = opt.rTop === undefined ? r : opt.rTop;
    const a0 = opt.ang0 || 0;
    const pts0 = [], pts1 = [];
    for (let i = 0; i < segs; i++) {
      const a = a0 + i / segs * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      pts0.push([cx + ca * r, cy + sa * r, a]);
      pts1.push([cx + ca * rTop, cy + sa * rTop]);
    }
    const sides = [];
    for (let i = 0; i < segs; i++) {
      const am = a0 + (i + 0.5) / segs * Math.PI * 2;
      const nx = Math.cos(am), ny = Math.sin(am);
      if (ny <= 0.01) continue;
      sides.push({ i, nx, ny });
    }
    sides.sort((a, b) => a.ny - b.ny);
    const stroke = opt.stroke === undefined ? OUT : opt.stroke;
    const lw = opt.lw || 1.02;
    for (const sd of sides) {
      const i = sd.i, j = (i + 1) % segs;
      const br = 0.74 + 0.26 * Math.max(0, -sd.nx) + 0.06 * sd.ny;
      const q = [proj(pts0[i][0], pts0[i][1], z0), proj(pts0[j][0], pts0[j][1], z0), proj(pts1[j][0], pts1[j][1], z0 + h), proj(pts1[i][0], pts1[i][1], z0 + h)];
      G.fillPoly(ctx, q, U.shade(col, br), stroke, lw);
    }
    if (rTop > 0.05) {
      const top = [];
      for (let i = 0; i < segs; i++) top.push(proj(pts1[i][0], pts1[i][1], z0 + h));
      G.fillPoly(ctx, top, opt.top || U.shade(col, 1.1), stroke, lw);
    }
  };

  /* gabled roof: ridge along local X, base lx × ly at z0, rises h */
  G.gable = function (ctx, proj, cx, cy, z0, lx, ly, h, ang, col, opt) {
    opt = opt || {};
    const c = Math.cos(ang), s = Math.sin(ang);
    const fx = c, fy = s, rx = -s, ry = c;
    const hl = lx / 2, hw = ly / 2;
    function P(i, j, z) { return proj(cx + fx * i + rx * j, cy + fy * i + ry * j, z); }
    const faces = [];
    // south / +R slope: from j=hw,z0 to j=0,z0+h | normal ≈ R*h + up*hw
    const len = Math.hypot(h, hw) || 1;
    faces.push({ ny: (ry * h) / len, pts: [P(-hl, hw, z0), P(hl, hw, z0), P(hl, 0, z0 + h), P(-hl, 0, z0 + h)], f: opt.slopeA });
    // -R slope
    const len2 = len;
    faces.push({ ny: (-ry * h) / len2, pts: [P(-hl, -hw, z0), P(hl, -hw, z0), P(hl, 0, z0 + h), P(-hl, 0, z0 + h)], f: opt.slopeB });
    // gable ends +F / -F
    faces.push({ ny: fy, pts: [P(hl, -hw, z0), P(hl, hw, z0), P(hl, 0, z0 + h)], f: opt.gableA });
    faces.push({ ny: -fy, pts: [P(-hl, -hw, z0), P(-hl, hw, z0), P(-hl, 0, z0 + h)], f: opt.gableB });
    faces.sort((a, b) => a.ny - b.ny);
    const stroke = opt.stroke === undefined ? OUT : opt.stroke;
    const lw = opt.lw || 1.05;
    for (const f of faces) {
      if (f.ny <= 0.002) continue;
      const br = 0.80 + 0.18 * Math.max(0, 0) + 0.08 * f.ny;
      G.fillPoly(ctx, f.pts, f.f || U.shade(col, 0.82 + 0.14 * f.ny), stroke, lw);
    }
  };

  G.line3 = function (ctx, proj, x1, y1, z1, x2, y2, z2, color, lw) {
    const a = proj(x1, y1, z1), b = proj(x2, y2, z2);
    ctx.strokeStyle = color;
    ctx.lineWidth = lw || 1;
    ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke();
  };

  G.circle3 = function (ctx, proj, x, y, z, r, fill, stroke, lw) {
    const a = proj(x, y, z), b = proj(x + r, y, z);
    const rr = Math.max(0.3, Math.hypot(b[0] - a[0], b[1] - a[1]));
    ctx.beginPath(); ctx.arc(a[0], a[1], rr, 0, Math.PI * 2);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = lw || 1; ctx.stroke(); }
  };
})();
