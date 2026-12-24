// Nature for the battlefield: trees, a berry bush and a steel ore heap, in the look of AOE2 HD.
// Same kit, light and camera as the buildings (read ../README.md); baked by ../bake/nature.cjs.
// Rules of thumb for this file:
// - Trees are lush and rounded: many leafy clumps, each one lit from the sun side and dark underneath,
//   with a visible trunk and root flare. No two variants share an outline.
// - Resource heaps read by colour at a glance: red berries on green, bright steel in dark rock.
// - Every resource has depletion stages, drawn on purpose: a felled tree, a picked bush, a mined-out heap.
// - Metres, ground at y = 0, nothing below it. No team colour anywhere.
{
const LEAF = [[62, 104, 34], [74, 118, 38], [86, 128, 40], [56, 94, 32], [98, 136, 44]];
const AUTUMN = [[150, 112, 36], [168, 128, 40], [132, 96, 34], [176, 140, 52], [120, 104, 36]];
const NEEDLE = [[44, 80, 42], [52, 90, 46], [38, 70, 38], [60, 98, 50], [48, 84, 40]];
const FROND = [[92, 124, 40], [104, 134, 44], [80, 112, 36], [116, 142, 50]];
const BARK = [[112, 88, 62], [124, 98, 68], [102, 80, 56], [132, 106, 74]];
const PINEBARK = [[110, 70, 48], [122, 80, 54], [98, 62, 42]];
const PALMBARK = [[128, 104, 70], [142, 116, 78], [116, 92, 62]];
const CUT = [[214, 178, 120], [200, 164, 108]];

// Shared tools for every model in this file. H is the kit's helper set.
const tools = H => {
  const { THREE, R, J, at, bg, cy, mesh, shade, pick, m, PI } = H;
  const lerp = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const tint = (c, k) => c.map(v => Math.max(0, Math.min(255, v * k)));
  // A faceted lump: an icosahedron pushed about by a hash of each corner, so shared corners stay shared.
  const lump = (r, sx = 1, sy = 1, sz = 1, rough = .28, detail = 0) => {
    const g = new THREE.IcosahedronGeometry(r, detail), p = g.attributes.position, seed = R() * 100;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i), h = Math.sin(x * 12.9898 + y * 78.233 + z * 37.719 + seed) * 43758.5453;
      const k = 1 + rough * ((h - Math.floor(h)) - .5) * 2;
      p.setXYZ(i, x * k * sx, y * k * sy, z * k * sz);
    }
    g.computeVertexNormals(); return g;
  };
  const meshL = (L, mt) => mesh(L, mt || m.leaf);
  // One leafy clump: a dark core, then small leaf pieces on its skin, lighter toward the sun and the top.
  const clump = (L, x, y, z, r, cols, { density = 150, flat = 1, size = 1, core = .7 } = {}) => {
    const dark = tint(cols[3] || cols[0], core);
    L.push([at(lump(r * .86, 1, flat, 1, .2, 1), x, y, z, 0, R() * 3, 0), dark]);
    const n = Math.round(r * r * density);
    for (let i = 0; i < n; i++) {
      const a = R() * PI * 2, b = Math.acos(1 - 2 * Math.pow(R(), .8)), k = r * (.82 + R() * .26);
      const nx = Math.sin(b) * Math.cos(a), ny = Math.cos(b), nz = Math.sin(b) * Math.sin(a);
      const s = (.2 + R() * .22) * size;
      const light = .66 + .36 * ny + .2 * nx - .16 * nz + J(.14);
      const g = at(lump(s * .62, 1, .55, 1, .4), x + nx * k, y + ny * k * flat, z + nz * k, R() * 3, R() * 3, R() * 3);
      L.push([g, tint(shade(pick(cols), .5), light)]);
    }
  };
  // A limb from a to b with a slight taper, in bark.
  const limb = (L, a, b, r0, r1, cols = BARK, s = 7) => L.push([bg(a, b, r0, r1, s), shade(pick(cols), .2)]);
  // Root flare: short wedges leaning out from the foot of a trunk.
  const roots = (L, x, z, r, n = 5, cols = BARK) => { for (let i = 0; i < n; i++) { const a = i / n * PI * 2 + J(.5), d = r * (1.5 + R() * .6); limb(L, [x + Math.cos(a) * d, 0, z + Math.sin(a) * d], [x + Math.cos(a) * r * .3, r * (1.6 + R()), z + Math.sin(a) * r * .3], r * .18, r * .5, cols, 5); } };
  // A felled trunk lying along a heading, with the crown spread on the ground at its far end.
  const stump = (L, x, z, r, h, cols = BARK) => {
    L.push([at(cy(r * .92, r * 1.08, h, 10), x, h / 2, z), shade(pick(cols), .2)]);
    L.push([at(cy(r * .8, r * .8, .06, 10), x, h + .03, z), pick(CUT)]);
    roots(L, x, z, r * .8, 4, cols);
  };
  const log = (L, x0, z0, ang, len, r, cols = BARK) => {
    const x1 = x0 + Math.cos(ang) * len, z1 = z0 + Math.sin(ang) * len;
    L.push([bg([x0, r, z0], [x1, r * .7, z1], r, r * .62, 9), shade(pick(cols), .2)]);
    L.push([at(cy(r * .86, r * .86, .06, 9), 0, 0, 0, 0, 0, PI / 2).applyMatrix4(new THREE.Matrix4().makeRotationY(-ang)).translate(x0 - Math.cos(ang) * .02, r, z0 - Math.sin(ang) * .02), pick(CUT)]);
    return [x1, z1];
  };
  return { lerp, tint, lump, meshL, clump, limb, roots, stump, log, THREE, R, J, at, bg, cy, mesh, shade, pick, m, PI };
};

// ---------- broadleaf (AOE2 oak) ----------
// Variants differ in height, crown shape and lean. Crown clumps sit on a dome with a few hanging lower.
const OAKS = {
  'oak-a': { seed: 31, h: 4.2, crown: 4.6, top: 8.6, lean: .2, clumps: 13, cols: LEAF },
  'oak-b': { seed: 47, h: 3.4, crown: 5.4, top: 7.4, lean: -.3, clumps: 15, cols: LEAF, wide: 1.15 },
  'oak-c': { seed: 59, h: 5.2, crown: 3.9, top: 9.8, lean: .1, clumps: 12, cols: [[56, 96, 34], [66, 108, 36], [78, 116, 38], [50, 86, 30], [88, 124, 40]] },
  'oak-d': { seed: 73, h: 4.0, crown: 4.9, top: 8.2, lean: .35, clumps: 14, cols: [[80, 122, 38], [92, 132, 42], [104, 140, 46], [70, 110, 34], [114, 146, 50]] },
  'oak-e': { seed: 89, h: 4.4, crown: 4.4, top: 8.8, lean: -.15, clumps: 13, cols: AUTUMN },
};
function oak(H, o) {
  const T = tools(H), { R, J, PI, clump, limb, roots, meshL } = T, B = [], L = [];
  const lx = o.lean, w = o.wide || 1;
  // Trunk: thick, slightly bent, forking into three or four main limbs under the crown.
  const base = [0, 0, 0], mid = [lx * .5, o.h * .55, J(.3)], fork = [lx, o.h, J(.3)];
  limb(B, base, mid, .62, .5); limb(B, mid, fork, .5, .42);
  roots(B, 0, 0, .55, 6);
  const cy0 = o.h + o.crown * .55;
  const centres = [];
  for (let i = 0; i < o.clumps; i++) {
    const a = i / o.clumps * PI * 2 + J(.6), ring = i < 3 ? 0 : 1, rr = ring ? o.crown * (.55 + R() * .2) * w : o.crown * .18;
    const y = ring ? cy0 - o.crown * .12 + J(o.crown * .5) : o.top - o.crown * .6;
    centres.push([lx + Math.cos(a) * rr, Math.min(y, o.top - 1.6), Math.sin(a) * rr, 1.5 + R() * 1.0]);
  }
  centres.push([lx, o.top - 1.8, 0, 2.2]);
  for (const [x, y, z, r] of centres) {
    // A limb from the fork out into every clump.
    limb(B, fork, [x * .8, y - r * .4, z * .8], .3, .12, BARK, 5);
    clump(L, x, y, z, r, o.cols, { flat: .82 });
  }
  meshL(B, T.m.any); meshL(L);
}
function oakFelled(H, o) {
  const T = tools(H), { R, J, PI, clump, stump, log, meshL } = T, B = [], L = [];
  stump(B, 0, 0, .55, .7);
  // The trunk falls toward screen left (+Z), away from the sun, so the stump stays in view.
  const ang = PI * .62 + J(.3), [x1, z1] = log(B, .5 * Math.cos(ang), .5 * Math.sin(ang), ang, o.h * .95, .48);
  const n = 6;
  for (let i = 0; i < n; i++) {
    const t = i / n, r = 1.1 + R() * .7, d = 1.2 + t * o.crown * .8;
    clump(L, x1 + Math.cos(ang) * d + J(1.6), r * .55, z1 + Math.sin(ang) * d + J(1.6), r, o.cols, { flat: .55 });
  }
  meshL(B, T.m.any); meshL(L);
}

// ---------- conifers ----------
// Tiers of drooping branches round a straight trunk, narrowing to a spire.
const PINES = {
  'pine-a': { seed: 101, h: 12.5, r: 3.0, tiers: 7, bare: 2.4 },
  'pine-b': { seed: 113, h: 11.0, r: 3.4, tiers: 6, bare: 2.0, cols: [[40, 76, 46], [48, 86, 52], [36, 66, 42], [56, 94, 56], [44, 80, 48]] },
  'pine-c': { seed: 127, h: 13.5, r: 2.6, tiers: 8, bare: 2.8, cols: [[52, 88, 40], [60, 98, 44], [46, 78, 36], [68, 106, 48], [56, 92, 42]] },
};
function pine(H, o) {
  const T = tools(H), { R, J, PI, at, cy, lump, shade, pick, tint, limb, roots, meshL } = T, B = [], L = [], cols = o.cols || NEEDLE;
  limb(B, [0, 0, 0], [0, o.h * .92, 0], .42, .1, PINEBARK, 8);
  roots(B, 0, 0, .4, 5, PINEBARK);
  for (let t = 0; t < o.tiers; t++) {
    const f = t / (o.tiers - 1), y0 = o.bare + f * (o.h - o.bare - 1.6), r = o.r * (1 - f * .82) * (.9 + R() * .2);
    const hgt = (o.h - o.bare) / o.tiers * 1.18;
    // inner dark cone, then needle tufts hanging off its rim and skin
    L.push([at(cy(.2, r * .85, hgt, 9), 0, y0 + hgt / 2, 0, 0, R() * 3, 0), tint(cols[2], .5)]);
    const n = Math.round(r * r * 90 + 30);
    for (let i = 0; i < n; i++) {
      const a = R() * PI * 2, u = Math.pow(R(), .45), rr = r * u * (.9 + R() * .18), y = y0 + hgt * (1 - u) * .95 - u * .25;
      const nx = Math.cos(a), nz = Math.sin(a), light = .72 + .22 * (1 - u) + .18 * nx - .14 * nz + J(.14);
      const s = .24 + R() * .22;
      L.push([at(lump(s * .6, 1.5, .45, .8, .4), nx * rr, y, nz * rr, J(.6), -a, -.35 * u), tint(shade(pick(cols), .45), light)]);
    }
  }
  // spire
  L.push([at(cy(.04, .5, 1.8, 7), 0, o.h - .6, 0), cols[3]]);
  meshL(B, T.m.any); meshL(L);
}
function pineFelled(H, o) {
  const T = tools(H), { R, J, PI, at, cy, lump, shade, pick, tint, stump, log, meshL } = T, B = [], L = [], cols = o.cols || NEEDLE;
  stump(B, 0, 0, .42, .6, PINEBARK);
  const ang = PI * .6 + J(.3), len = o.h * .8, [x1, z1] = log(B, .4 * Math.cos(ang), .4 * Math.sin(ang), ang, len, .36, PINEBARK);
  // branches lying flat along the last two thirds of the trunk
  for (let i = 0; i < 160; i++) {
    const t = .3 + R() * .7, x = .4 * Math.cos(ang) + Math.cos(ang) * len * t, z = .4 * Math.sin(ang) + Math.sin(ang) * len * t, side = (R() - .5) * 2 * o.r * (1.1 - t) * 1.1;
    L.push([at(lump(.2 + R() * .14, 1.5, .45, .8, .4), x - Math.sin(ang) * side, .3 + R() * .6, z + Math.cos(ang) * side, 0, R() * 3, 0), tint(shade(pick(cols), .45), .68 + R() * .22)]);
  }
  meshL(B, T.m.any); meshL(L);
}

// ---------- palms (desert) ----------
// A ringed, curving trunk and a crown of arching fronds with coconuts under it.
const PALMS = {
  'palm-a': { seed: 211, trunks: [[0, 0, 9.5, .9, .2]] },
  'palm-b': { seed: 223, trunks: [[0, 0, 8.2, 1.3, 1.9]] },
  'palm-c': { seed: 239, trunks: [[-.4, .3, 9.8, .7, 2.6], [.5, -.4, 7.2, 1.4, -.5]] },
};
function frond(L, T, x, y, z, ang, len, droop) {
  const { at, lump, shade, pick, tint, R, J } = T;
  let px = x, py = y, pz = z;
  const n = 9;
  for (let i = 1; i <= n; i++) {
    const t = i / n, d = len * t, cx = x + Math.cos(ang) * d, cz = z + Math.sin(ang) * d, cyy = y + len * .32 * Math.sin(t * 1.9) - droop * t * t * len * .55;
    L.push([T.bg([px, py, pz], [cx, cyy, cz], .05, .04, 4), [112, 118, 52]]);
    // leaflets on both sides, shorter toward the tip
    const w = .75 * Math.sin(Math.min(1, t * 1.2) * Math.PI * .9) + .15;
    for (const s of [-1, 1]) for (const up of [0, 1]) {
      const ww = w * (up ? .8 : 1.05), lx = cx - Math.sin(ang) * s * ww * .5, lz = cz + Math.cos(ang) * s * ww * .5;
      L.push([at(lump(.3, ww * 2.1, .3, .9, .2), lx, cyy - ww * (up ? .02 : .3), lz, 0, -ang + s * (up ? .9 : .5), s * (up ? .5 : .2)), tint(shade(pick(FROND), .4), (up ? .95 : .72) + .2 * (1 - t) + J(.1))]);
    }
    px = cx; py = cyy; pz = cz;
  }
}
function palm(H, o) {
  const T = tools(H), { R, J, PI, at, cy, lump, shade, pick, meshL } = T, B = [], L = [];
  for (const [x0, z0, h, lean, dir] of o.trunks) {
    // trunk: stacked rings along a gentle curve
    const n = Math.round(h / .45);
    let top;
    for (let i = 0; i < n; i++) {
      const t = i / n, t1 = (i + 1) / n, off = u => lean * u * u, r = .34 - t * .1;
      const a = [x0 + Math.cos(dir) * off(t), h * t, z0 + Math.sin(dir) * off(t)], b = [x0 + Math.cos(dir) * off(t1), h * t1, z0 + Math.sin(dir) * off(t1)];
      B.push([T.bg(a, b, r * 1.08, r * .92, 8), shade(pick(PALMBARK), .25)]);
      top = b;
    }
    B.push([at(cy(.4, .42, .5, 8), x0, .25, z0), shade(pick(PALMBARK), .2)]);
    // crown
    L.push([at(lump(.55, 1, .8, 1, .2), top[0], top[1], top[2]), [86, 100, 44]]);
    for (let i = 0; i < 3; i++) B.push([at(lump(.16, 1, 1, 1, .1), top[0] + J(.6), top[1] - .35, top[2] + J(.6)), [118, 86, 44]]);
    const k = 14;
    for (let i = 0; i < k; i++) frond(L, T, top[0], top[1] + .2, top[2], i / k * PI * 2 + J(.3), 3.0 + R() * .9, i % 2 ? .5 + R() * .3 : .9 + R() * .4);
  }
  meshL(B, T.m.any); meshL(L);
}
function palmFelled(H, o) {
  const T = tools(H), { PI, J, R, at, lump, stump, log, meshL } = T, B = [], L = [];
  stump(B, 0, 0, .36, .55, PALMBARK);
  const ang = PI * .6 + J(.3), [x1, z1] = log(B, .35 * Math.cos(ang), .35 * Math.sin(ang), ang, 5.2, .32, PALMBARK);
  for (let i = 0; i < 9; i++) frond(L, T, x1, .45, z1, ang + J(2.2), 2.6 + R() * .6, .05);
  meshL(B, T.m.any); meshL(L);
}

// ---------- berry bush (food) ----------
// One round forage bush per node, dotted with red berry clusters. Picking takes the berries, not the bush.
const BERRY = [[188, 32, 40], [210, 46, 48], [164, 24, 36], [222, 70, 64]];
const BUSH = [[58, 100, 36], [70, 112, 40], [50, 88, 32], [82, 122, 44], [64, 104, 38]];
function berries(H, left) {
  const T = tools(H), { R, J, PI, at, lump, clump, shade, pick, tint, meshL } = T, L = [], F = [];
  const parts = [[0, 0, 1.55, 1.25], [-1.2, .9, 1.05, .95], [1.1, 1.0, .95, .85], [.3, -1.3, .9, .8]];
  for (const [x, z, r, h] of parts) {
    clump(L, x, h, z, r, BUSH, { flat: .8, density: 190, size: .85 });
    // berry clusters on the upper skin
    const n = Math.round(r * r * 11 * left);
    for (let i = 0; i < n; i++) {
      const a = R() * PI * 2, b = Math.acos(1 - 1.7 * R()), k = r * (.98 + R() * .1);
      const cx = x + Math.sin(b) * Math.cos(a) * k, cy0 = h + Math.cos(b) * k * .8, cz = z + Math.sin(b) * Math.sin(a) * k;
      for (let j = 0; j < 3; j++) F.push([at(lump(.1 + R() * .04, 1, 1, 1, .15), cx + J(.22), cy0 + J(.18), cz + J(.22)), tint(pick(BERRY), .9 + .25 * Math.cos(b))]);
    }
  }
  meshL(L); meshL(F);
}

// ---------- steel ore heap ----------
// A mound of chunky steel-blue ore boulders, AOE2's gold and stone piles in a steel colour: the whole heap is
// the ore, with brushed-metal faces catching the sun and a few bright glints. It shrinks stage by stage.
const METAL = [[92, 116, 148], [108, 132, 162], [80, 102, 134], [126, 148, 174], [70, 90, 120]];
const DROSS = [[70, 74, 82], [82, 84, 90]];
const GLINT = [[206, 220, 236], [228, 236, 246]];
function steel(H, size) {
  const T = tools(H), { R, J, PI, at, lump, shade, pick, tint, meshL } = T, S = [], O = [];
  const n = Math.round(7 + 24 * size), rad = 1.4 + 1.5 * size, peak = .6 + 1.7 * size;
  const rocks = [];
  for (let i = 0; i < n; i++) {
    const a = R() * PI * 2, d = Math.sqrt(R()) * rad, f = Math.max(0, 1 - d / rad);
    const r = (.5 + R() * .45) * (.75 + .5 * f) * (.8 + .2 * size);
    rocks.push([Math.cos(a) * d, r * .5 + peak * f * f * (.7 + R() * .4), Math.sin(a) * d, r]);
  }
  rocks.sort((p, q) => p[1] - q[1]);
  for (const [x, y, z, r] of rocks) {
    S.push([at(lump(r, 1.1, .72, 1, .2, 1), x, y, z, J(.5), R() * 3, J(.5)), shade(R() < .18 ? pick(DROSS) : pick(METAL), .25)]);
    if (R() < .55) O.push([at(lump(r * .2, 1, .5, 1, .3), x + J(r), y + r * .55, z + J(r), J(1), R() * 3, J(1)), pick(GLINT)]);
  }
  // loose chunks round the foot
  for (let i = 0; i < Math.round(5 + 9 * size); i++) {
    const a = R() * PI * 2, d = rad * (.75 + R() * .4), r = .14 + R() * .16;
    S.push([at(lump(r, 1, .7, 1, .25), Math.cos(a) * d, r * .5, Math.sin(a) * d, 0, R() * 3, 0), shade(pick(METAL), .3)]);
  }
  // brushed metal: the streak grain and a little self-light so shaded faces stay steel, not black
  meshL(S, T.m.W(0xffffff, { vc: 1, amt: .35, gain: 1.45, glow: .08 }));
  meshL(O, T.m.W(0xffffff, { vc: 1, amt: 0, gain: 1.3, glow: .3 }));
}

// ---------- register ----------
const reg = (id, name, role, seed, build, extra = {}) => registerBuilding({ id, name, role, dist: 34, ty: 4, seed, build, ...extra });
for (const [id, o] of Object.entries(OAKS))
  reg(id, id === 'oak-e' ? 'Autumn oak' : 'Oak', 'Timber · 150', o.seed, function (H) { oak(H, o); }), reg(id + '--felled', 'Felled oak', 'Timber, being cut', o.seed, function (H) { oakFelled(H, o); });
for (const [id, o] of Object.entries(PINES))
  reg(id, 'Pine', 'Timber · 150', o.seed, function (H) { pine(H, o); }), reg(id + '--felled', 'Felled pine', 'Timber, being cut', o.seed, function (H) { pineFelled(H, o); });
for (const [id, o] of Object.entries(PALMS))
  reg(id, 'Date palm', 'Timber · 150', o.seed, function (H) { palm(H, o); }), reg(id + '--felled', 'Felled palm', 'Timber, being cut', o.seed, function (H) { palmFelled(H, o); });
reg('berries', 'Berry bush', 'Food · 240', 307, function (H) { berries(H, 1); });
reg('berries--2', 'Berry bush, picked', 'Food, half picked', 307, function (H) { berries(H, .5); });
reg('berries--3', 'Berry bush, nearly bare', 'Food, nearly gone', 307, function (H) { berries(H, .16); });
reg('steel', 'Steel ore', 'Steel · 4400', 401, function (H) { steel(H, 1); });
reg('steel--2', 'Steel ore, half mined', 'Steel, half mined', 401, function (H) { steel(H, .55); });
reg('steel--3', 'Steel ore, nearly gone', 'Steel, nearly gone', 401, function (H) { steel(H, .15); });
}
