// 3D drawing primitives for a 2D canvas. Every surface is lit from a fixed world-space light,
// so faces brighten and darken as the camera rotates. All fills are gradients.
const LX = -0.55, LY = -0.62; // horizontal light direction (world), normalised below
const LL = Math.hypot(LX, LY); const LDX = LX / LL, LDY = LY / LL;

export const hsl = (h, s, l, a = 1) => `hsla(${h.toFixed(0)},${Math.max(0, Math.min(100, s)).toFixed(0)}%,${Math.max(0, Math.min(100, l)).toFixed(0)}%,${a})`;
export const rgbToHsl = ([r, g, b]) => { r /= 255; g /= 255; b /= 255; const mx = Math.max(r, g, b), mn = Math.min(r, g, b); let h = 0, s = 0; const l = (mx + mn) / 2; if (mx !== mn) { const d = mx - mn; s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; h *= 60; } return [h, s * 100, l * 100]; };
const lit = (n) => 0.42 + 0.78 * Math.max(0, n[0] * LDX + n[1] * LDY); // face brightness factor by world normal

/** P: projection {p(x,y,z)->[sx,sy], facing(nx,ny)->bool, k (px per tile)} */
function poly(ctx, pts) { ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.closePath(); }
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];

export function shadow(ctx, P, x, y, w, d, a = 0.35) {
  // soft ground shadow thrown away from the light
  const ox = -LDX * 0.35 * Math.min(w, 2), oy = -LDY * 0.35 * Math.min(w, 2);
  const c = P.p(x + ox, y + oy, 0); const rx = (w * 0.75 + 0.25) * P.k * 0.9, ry = (d * 0.75 + 0.25) * P.k * 0.9 * P.tilt;
  const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], rx);
  g.addColorStop(0, `rgba(5,8,25,${a})`); g.addColorStop(1, 'rgba(5,8,25,0)');
  ctx.save(); ctx.translate(c[0], c[1]); ctx.scale(1, ry / rx); ctx.translate(-c[0], -c[1]); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(c[0], c[1], rx, 0, 6.2832); ctx.fill(); ctx.restore();
}

/** Lit box. col=[h,s,l]. opts: {glass, windows:0..1, glow, litAmt, seed, z0} */
export function box(ctx, P, x, y, w, d, h, col, o = {}) {
  const z0 = o.z0 || 0, z1 = z0 + h, hw = w / 2, hd = d / 2, L = o.lit ?? 1;
  const rc = Math.cos(o.rot || 0), rs = Math.sin(o.rot || 0); const rt = (dx, dy) => [x + dx * rc - dy * rs, y + dx * rs + dy * rc];
  const c = [rt(-hw, -hd), rt(hw, -hd), rt(hw, hd), rt(-hw, hd)];
  const bot = c.map(q => P.p(q[0], q[1], z0)), top = c.map(q => P.p(q[0], q[1], z1));
  const [H, S, Lm] = col; const s = S * (0.35 + 0.65 * L);
  // sides: edges i -> i+1 with outward normals
  const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) {
    const n0 = normals[i], n = [n0[0] * rc - n0[1] * rs, n0[0] * rs + n0[1] * rc]; if (!P.facing(n[0], n[1])) continue;
    const j = (i + 1) % 4; const q = [bot[i], bot[j], top[j], top[i]];
    const b = lit(n) * (0.55 + 0.45 * L);
    const g = ctx.createLinearGradient(...mid(q[2], q[3]), ...mid(q[0], q[1]));
    g.addColorStop(0, hsl(H, s, Lm * b * 1.12 + 4)); g.addColorStop(0.55, hsl(H, s, Lm * b)); g.addColorStop(1, hsl(H, s * 1.05, Lm * b * 0.62));
    ctx.fillStyle = g; poly(ctx, q); ctx.fill();
    if (o.glass) { const g2 = ctx.createLinearGradient(q[3][0], q[3][1], q[1][0], q[1][1]); g2.addColorStop(0, 'rgba(255,255,255,.28)'); g2.addColorStop(0.45, 'rgba(255,255,255,0)'); g2.addColorStop(1, 'rgba(255,255,255,.08)'); ctx.fillStyle = g2; poly(ctx, q); ctx.fill(); }
    if ((o.windows ?? 0) > 0 && h > 0.9) windows(ctx, q, w, d, h, i, o, L);
    if (o.stripe) { ctx.fillStyle = o.stripe; poly(ctx, [lerpQ(q, 0, .5), lerpQ(q, 1, .5), lerpQ(q, 1, .72), lerpQ(q, 0, .72)]); ctx.fill(); }
    ctx.strokeStyle = `rgba(255,255,255,${0.10 * b})`; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(...q[3]); ctx.lineTo(...q[2]); ctx.stroke();
  }
  // roof
  const tg = ctx.createLinearGradient(top[0][0], top[0][1], top[2][0], top[2][1]);
  const tb = 1.12 * (0.6 + 0.4 * L); tg.addColorStop(0, hsl(H, s * .9, Lm * tb + 9)); tg.addColorStop(1, hsl(H, s, Lm * tb - 2));
  ctx.fillStyle = tg; poly(ctx, top); ctx.fill();
  ctx.strokeStyle = `rgba(255,255,255,${0.28 * L + 0.08})`; ctx.lineWidth = 1.1; poly(ctx, top); ctx.stroke();
  if (o.glow) { const t = performance.now() / 600; const gl = ctx.createRadialGradient(...P.p(x, y, z1), 0, ...P.p(x, y, z1), P.k * (1.2 + .25 * Math.sin(t))); gl.addColorStop(0, o.glow + '.55)'); gl.addColorStop(1, o.glow + '0)'); ctx.fillStyle = gl; const cc = P.p(x, y, z1); ctx.beginPath(); ctx.arc(cc[0], cc[1], P.k * 1.3, 0, 6.2832); ctx.fill(); }
  return top;
}
function windows(ctx, q, w, d, h, face, o, L) {
  const horiz = face % 2 === 0 ? w : d; const cols = Math.max(1, Math.min(5, Math.round(horiz * 2.2))), rows = Math.max(1, Math.min(7, Math.round(h * 2.1)));
  const seed = (o.seed || 1) * 7919 + face * 131; ctx.beginPath();
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const on = (Math.sin(seed + r * 12.9898 + c * 78.233) * 43758.5453) % 1; if (Math.abs(on) > o.windows * (0.35 + 0.65 * L)) continue;
    const u0 = (c + .22) / cols, u1 = (c + .78) / cols, v0 = (r + .25) / rows, v1 = (r + .72) / rows;
    const A = lerpQ(q, u0, v0), B = lerpQ(q, u1, v0), C = lerpQ(q, u1, v1), D = lerpQ(q, u0, v1);
    ctx.moveTo(A[0], A[1]); ctx.lineTo(B[0], B[1]); ctx.lineTo(C[0], C[1]); ctx.lineTo(D[0], D[1]); ctx.closePath();
  }
  ctx.fillStyle = `rgba(255,${200 + 30 * L | 0},120,${0.35 + 0.6 * L})`; ctx.fill();
}
// bilinear point on face quad q=[bl,br,tr,tl] at (u across, v up)
function lerpQ(q, u, v) { const bx = q[0][0] + (q[1][0] - q[0][0]) * u, by = q[0][1] + (q[1][1] - q[0][1]) * u, tx = q[3][0] + (q[2][0] - q[3][0]) * u, ty = q[3][1] + (q[2][1] - q[3][1]) * u; return [bx + (tx - bx) * v, by + (ty - by) * v]; }
export { lerpQ };

export function sphere(ctx, cx, cy, r, col, o = {}) {
  const [H, S, Lm] = col; const L = o.lit ?? 1; const s = S * (0.4 + 0.6 * L), l = Lm * (0.65 + 0.35 * L);
  const g = ctx.createRadialGradient(cx - r * 0.38, cy - r * 0.42, r * 0.06, cx, cy, r * 1.05);
  g.addColorStop(0, hsl(H, s * .55, Math.min(96, l + 34))); g.addColorStop(0.35, hsl(H, s, l + 6)); g.addColorStop(0.8, hsl(H, s * 1.05, l * .62)); g.addColorStop(1, hsl(H, s * 1.1, l * .38));
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, r, 0, 6.2832); ctx.fill();
  if (o.rim) { ctx.strokeStyle = o.rim; ctx.lineWidth = o.rimW || 1.5; ctx.stroke(); }
}

export function cylinder(ctx, P, x, y, r, h, col, o = {}) {
  const z0 = o.z0 || 0, L = o.lit ?? 1; const [H, S, Lm] = col; const s = S * (0.4 + 0.6 * L);
  const b = P.p(x, y, z0), t = P.p(x, y, z0 + h); const rx = r * P.k * 1.02, ry = rx * P.tilt;
  const g = ctx.createLinearGradient(b[0] - rx, 0, b[0] + rx, 0); const lf = 0.55 + 0.45 * L;
  const side = P.lightSide(); // -1: light from screen-left, 1: from right
  const a = side < 0 ? [1.18, 1, .78, .5] : [.5, .78, 1, 1.18];
  g.addColorStop(0, hsl(H, s, Lm * lf * a[3 - 3] )); g.addColorStop(.3, hsl(H, s, Lm * lf * a[1] + 3)); g.addColorStop(.62, hsl(H, s, Lm * lf * a[2])); g.addColorStop(1, hsl(H, s * 1.1, Lm * lf * a[3] * .75));
  ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(t[0] - rx, t[1]); ctx.lineTo(b[0] - rx, b[1]); ctx.ellipse(b[0], b[1], rx, ry, 0, Math.PI, 0, true); ctx.lineTo(t[0] + rx, t[1]); ctx.closePath(); ctx.fill();
  const tg = ctx.createRadialGradient(t[0] - rx * .3, t[1] - ry * .3, 0, t[0], t[1], rx); tg.addColorStop(0, hsl(H, s * .8, Lm * lf + 22)); tg.addColorStop(1, hsl(H, s, Lm * lf + 4));
  ctx.fillStyle = tg; ctx.beginPath(); ctx.ellipse(t[0], t[1], rx, ry, 0, 0, 6.2832); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1; ctx.stroke();
  return t;
}

/** Pyramid roof: apex over rect. */
export function pyramid(ctx, P, x, y, w, d, z0, h, col, o = {}) {
  const hw = w / 2, hd = d / 2, L = o.lit ?? 1; const [H, S, Lm] = col; const s = S * (0.4 + 0.6 * L);
  const c = [[x - hw, y - hd], [x + hw, y - hd], [x + hw, y + hd], [x - hw, y + hd]]; const base = c.map(q => P.p(q[0], q[1], z0)); const apex = P.p(x, y, z0 + h);
  const normals = [[0, -1], [1, 0], [0, 1], [-1, 0]];
  for (let i = 0; i < 4; i++) {
    const n = normals[i]; if (!P.facing(n[0], n[1])) continue; const j = (i + 1) % 4; const b = lit(n) * (0.55 + 0.45 * L) * 1.05;
    const m = mid(base[i], base[j]); const g = ctx.createLinearGradient(apex[0], apex[1], m[0], m[1]);
    g.addColorStop(0, hsl(H, s, Lm * b + 12)); g.addColorStop(1, hsl(H, s, Lm * b * .7));
    ctx.fillStyle = g; poly(ctx, [base[i], base[j], apex]); ctx.fill(); ctx.strokeStyle = 'rgba(255,255,255,.14)'; ctx.stroke();
  }
}

export function tree(ctx, P, x, y, sc, hue, L = 1, sway = 0) {
  const b = P.p(x, y, 0); const k = P.k * sc;
  ctx.fillStyle = hsl(28, 40 * L, 24 * (0.6 + .4 * L)); ctx.fillRect(b[0] - k * .06, b[1] - k * .5 * P.cosP * 1.3, k * .12, k * .5 * P.cosP * 1.3);
  const s = [[0, -.62, .34, 0], [-.08 + sway * .05, -.92, .27, 18], [.06 + sway * .08, -1.14, .2, 30]];
  for (const [dx, dz, r, dh] of s) sphere(ctx, b[0] + dx * k, b[1] + dz * k * P.cosP * 1.1, r * k, [hue + dh, 62, 40], { lit: L });
}
export function lamp(ctx, P, x, y, L) {
  const b = P.p(x, y, 0), t = P.p(x, y, 0.9); ctx.strokeStyle = '#3b4468'; ctx.lineWidth = Math.max(1, P.k * .05); ctx.beginPath(); ctx.moveTo(...b); ctx.lineTo(...t); ctx.stroke();
  const g = ctx.createRadialGradient(t[0], t[1], 0, t[0], t[1], P.k * .7); g.addColorStop(0, `rgba(255,215,130,${.75 * L})`); g.addColorStop(1, 'rgba(255,215,130,0)'); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(t[0], t[1], P.k * .7, 0, 6.2832); ctx.fill();
  ctx.fillStyle = `rgba(255,240,200,${.4 + .6 * L})`; ctx.beginPath(); ctx.arc(t[0], t[1], Math.max(1.5, P.k * .06), 0, 6.2832); ctx.fill();
}
export { poly, mid };
