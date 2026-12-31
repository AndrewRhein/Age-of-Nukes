// Bakes every building the game uses from building-standard/ into game sprites.
// One PNG per building (or per city style) in art/buildings/, one row per variant,
// one column per state: build1 build2 build3 finished destroyed1 destroyed2.
// Frame data goes to data/building-sprites.json. Both are committed, because the
// look needs a real WebGL renderer and CI only has Node. tools/kit.mjs reads them.
//
// Needs headless WebGL: run from the repo root with
//   (cd vehicle-models/building-standard/bake && npm install)
//   xvfb-run -a -s "-screen 0 1280x1024x24" node vehicle-models/building-standard/bake/bake.cjs [only=id,id] [nation=russia]
// If gl reports a missing GLIBCXX version, put LD_PRELOAD=/usr/lib/x86_64-linux-gnu/libstdc++.so.6 in front:
// the canvas package carries an older copy.
// nation=<name> bakes that nation's own buildings from building-standard/<name>/ (parts in
// <name>-kit.js, ids 'ru-hq' and so on) into art/buildings/<name>/ and
// data/building-sprites-<name>.json. Paving, fields and oil stay shared.
// Same kit, camera, light and materials as index.html and check.py.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas } = require('canvas');
const THREE = require('three');
const { PNG } = require('pngjs');
const createGL = require('gl');

const ROOT = path.resolve(__dirname, '../../..'), KITDIR = path.resolve(__dirname, '..');
const only = (process.argv.find(a => a.startsWith('only=')) || '').slice(5).split(',').filter(Boolean);
const nation = (process.argv.find(a => a.startsWith('nation=')) || '').slice(7);
const PREFIX = { russia: 'ru-', china: 'cn-', france: 'fr-', israel: 'il-', iran: 'ir-', japan: 'jp-', germany: 'de-', uk: 'gb-' }[nation] || (nation ? nation + '-' : '');
const SHARED = ['field', 'road', 'bridge', 'runway', 'oilfield'];
const STATES = ['build1', 'build2', 'build3', 'build', 'destroyed1', 'destroyed2'];
const PX_PER_TILE = 56, MIN_SIDE = 128, MAX_SIDE = 544, SUPER = 2;
// Per-building pixels per tile, where a lot is too large for PX_PER_TILE.
const DETAIL = {};

// ---- browser stand-ins, as in check.cjs ----
global.window = global; global.THREE = THREE; global.devicePixelRatio = 1;
global.document = { createElement: () => { const c = createCanvas(1, 1); c.style = {}; return c; }, getElementById: () => null };
global.matchMedia = () => ({ matches: true });
const warn = []; console.warn = () => {}; console.error = (...a) => warn.push(a.join(' '));
const html = fs.readFileSync(path.join(KITDIR, 'index.html'), 'utf8');
const grab = re => { const m = html.match(re); if (!m) throw Error('index.html changed: ' + re); return m[0]; };
vm.runInThisContext(grab(/window\.VEHICLES = \[\];[\s\S]*?window\.KIT = \(\(\) => \{[\s\S]*?\n\}\)\(\);/));
vm.runInThisContext(grab(/function makeHelpers\(root\)\{[\s\S]*?\n\}\n/) + '\nglobal.makeHelpers = makeHelpers;');
vm.runInThisContext(grab(/function bakeShading\(root\)\{[\s\S]*?\n\}\n/) + '\nglobal.bakeShading = bakeShading;');
vm.runInThisContext(fs.readFileSync(path.join(KITDIR, 'building-kit.js'), 'utf8'), { filename: 'building-kit.js' });
// The field grows instead of being built: register grow1..grow3 as states of their own.
// Buildings may also carry `anim: { frames, fps, run(root, t) }`: run poses the finished
// building at phase t in [0, 1); the frames loop in the game while it stands.
const register = global.registerBuilding, RAW = {};
global.registerBuilding = b => {
  register(b); RAW[b.id] = b;
  for (const g of ['grow1', 'grow2', 'grow3']) if (b[g]) register({ ...Object.fromEntries(Object.entries(b).filter(([k]) => !/^(build\d|destroyed\d|grow\d)$/.test(k))), id: b.id + '--' + g, build: b[g] });
};
// The French parts build on the Russian kit's roofs, walls and trim. Same list as `kits` in france/nation.mjs.
const KITS = { france: ['russia', 'france'], israel: ['russia', 'france', 'israel'], iran: ['russia', 'france', 'israel', 'iran'], japan: ['china', 'japan'], germany: ['russia', 'france', 'germany'], uk: ['russia', 'france', 'uk'] }[nation] || (nation ? [nation] : []);
for (const k of KITS) vm.runInThisContext(fs.readFileSync(path.join(KITDIR, k + '-kit.js'), 'utf8'), { filename: k + '-kit.js' });
for (const f of fs.readdirSync(path.join(KITDIR, nation || 'buildings')).filter(f => f.endsWith('.js')).sort())
  vm.runInThisContext(fs.readFileSync(path.join(KITDIR, nation || 'buildings', f), 'utf8'), { filename: f });
const spec = id => { const v = VEHICLES.find(x => x.id === id); if (!v) throw Error('not registered: ' + id); return v; };
const has = id => VEHICLES.some(x => x.id === id);

// ---- renderer ----
const gl = createGL(MAX_SIDE * SUPER, MAX_SIDE * SUPER, { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: true });
if (!gl) throw Error('no WebGL context: run under xvfb-run');
const tex = gl.texImage2D.bind(gl);
gl.texImage2D = function (...a) {
  if (a.length === 6 && a[5] && typeof a[5].getContext === 'function') {
    const c = a[5], d = c.getContext('2d').getImageData(0, 0, c.width, c.height);
    return tex(a[0], a[1], a[2], c.width, c.height, 0, a[3], a[4], new Uint8Array(d.data.buffer));
  }
  return tex(...a);
};
const resizeGL = gl.getExtension('STACKGL_resize_drawingbuffer');
const canvas = { style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
let cw = 1, ch = 1;
Object.defineProperty(canvas, 'width', { get: () => cw, set: v => { cw = v; } });
Object.defineProperty(canvas, 'height', { get: () => ch, set: v => { ch = v; resizeGL && resizeGL.resize(cw, ch); } });
try { Object.defineProperty(gl, 'canvas', { value: canvas, configurable: true }); } catch (e) { gl.canvas = canvas; }
const renderer = new THREE.WebGLRenderer({ canvas, context: gl, antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputEncoding = THREE.sRGBEncoding;
renderer.setClearColor(0x000000, 0);
renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)]; // ruins never show below the grass
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight(0xfff2dd, 0x2c3330, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xd8e4ff, 0.28); scene.add(fill);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 4000);
const WHITE = new THREE.MeshBasicMaterial({ color: 0xffffff }), BLACK = new THREE.MeshBasicMaterial({ color: 0x000000 });

// The game camera: azimuth 45 degrees, elevation 30 degrees. Screen x = .707(x-z),
// screen y (down) = .354(x+z) - .866y, nearer = larger .612(x+z) + .5y. Same as tools/kit.mjs raster().
const proj = (x, y, z) => [.707107 * (x - z), .353553 * (x + z) - .866025 * y, .612372 * (x + z) + .5 * y];

// Build one registered model at the finished building's origin, turned by `turn` quarter turns.
function make(id, place, turn) {
  const v = spec(id), root = new THREE.Group(), pivot = new THREE.Group();
  const K = Object.assign({ THREE, root, team: KIT.mats.team }, KIT, makeHelpers(root));
  v.build(K);
  root.traverse(o => { if (o.isMesh && o.name === 'terrain') o.visible = false; });
  if (place) root.position.copy(place);
  pivot.add(root); pivot.rotation.y = -turn * Math.PI / 2; // tools/kit.mjs turns +X toward +Z the same way
  pivot.updateMatrixWorld(true); bakeShading(root);
  return { v, pivot, root };
}
function dispose(o) { o.traverse(m => { if (m.isMesh) m.geometry.dispose(); }); }
function bounds(root) {
  const B = new THREE.Box3(), b = new THREE.Box3();
  root.updateMatrixWorld(true);
  root.traverse(o => { if (o.isMesh && o.visible) B.union(b.setFromObject(o)); });
  return B;
}
// Every visible triangle in world space (metres), clipped at the grass.
function triangles(pivot, fn) {
  const p = new THREE.Vector3(), q = new THREE.Vector3(), r = new THREE.Vector3();
  pivot.updateMatrixWorld(true);
  pivot.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    let vis = true; for (let a = o; a; a = a.parent) if (!a.visible) vis = false; if (!vis) return;
    const g = o.geometry, pos = g.attributes.position, ix = g.index ? g.index.array : null, n = ix ? ix.length : pos.count;
    for (let i = 0; i < n; i += 3) {
      p.fromBufferAttribute(pos, ix ? ix[i] : i).applyMatrix4(o.matrixWorld);
      q.fromBufferAttribute(pos, ix ? ix[i + 1] : i + 1).applyMatrix4(o.matrixWorld);
      r.fromBufferAttribute(pos, ix ? ix[i + 2] : i + 2).applyMatrix4(o.matrixWorld);
      fn(p, q, r);
    }
  });
}
// Software depth buffer at the sprite's own resolution, in tile units, for fire seats.
function depthOf(pivot, n, span, anchor, scale) {
  const depth = new Float32Array(n * n).fill(-Infinity), s = n / span;
  triangles(pivot, (A, B, C) => {
    const P = [A, B, C].map(t => { const [x, y, d] = proj(t.x * scale, Math.max(0, t.y) * scale, t.z * scale); return [x * s + n / 2, y * s + anchor * n, d * s]; });
    const [[x, y, z], [bx, by, bz], [cx, cy, cz]] = P, dx = bx - x, dy = by - y, dz = bz - z, ex = cx - x, ey = cy - y, ez = cz - z, det = dx * ey - dy * ex;
    if (Math.abs(det) < 1e-4) return;
    const l = Math.max(0, Math.floor(Math.min(x, bx, cx))), u = Math.min(n - 1, Math.ceil(Math.max(x, bx, cx)));
    const t = Math.max(0, Math.floor(Math.min(y, by, cy))), w = Math.min(n - 1, Math.ceil(Math.max(y, by, cy)));
    for (let j = t; j <= w; j++) for (let k = l; k <= u; k++) {
      const m = ((k + .5 - x) * ey - (j + .5 - y) * ex) / det, f = ((j + .5 - y) * dx - (k + .5 - x) * dy) / det;
      if (m < 0 || f < 0 || m + f > 1) continue;
      const d = z + m * dz + f * ez, at = j * n + k;
      if (depth[at] < d) depth[at] = d;
    }
  });
  return depth;
}
// Same seat picker as tools/kit.mjs fireSeats(): two broad, raised, separated surfaces.
// Only fully opaque pixels of the baked picture count, so smoke never sits on an edge.
function fireSeats(depth, n, s, anchor, alpha) {
  const fixed = i => Number.isFinite(depth[i]) && alpha[i * 4 + 3] > 250, candidates = [];
  for (let y = 4; y < n - 4; y += 2) for (let x = 4; x < n - 4; x += 2) {
    const at = y * n + x; if (!fixed(at)) continue;
    const d = depth[at], h = (.5 * d - .866025 * (y + .5 - anchor * n)) / s;
    if (h <= .01) continue;
    let support = 0;
    for (const dy of [-4, 0, 4]) for (const dx of [-4, 0, 4]) { const j = at + dy * n + dx; if (fixed(j) && Math.abs(depth[j] - d) < 12) support++; }
    if (support < 5) continue;
    candidates.push({ x, y, h, score: Math.sqrt(h * s) * support });
  }
  if (!candidates.length) throw Error('No visible damage surface');
  const first = candidates.reduce((a, b) => a.score >= b.score ? a : b);
  let second = first, best = 0;
  for (const p of candidates) { const score = p.score * Math.min(1, Math.hypot(p.x - first.x, p.y - first.y) / (n * .36)); if (score > best) { second = p; best = score; } }
  return [first, second].map(({ x, y, h }) => {
    const right = (x + .5 - n / 2) / s, forward = 2 * ((y + .5 - anchor * n) / s + .866025 * h);
    return [right + forward, h * Math.SQRT2, forward - right].map(v => +(v * Math.SQRT1_2).toFixed(5));
  });
}

function shoot(made, side, span, anchor, scale) {
  const V = made.v.view, n = side * SUPER, sm = span / scale; // frustum in metres
  renderer.setPixelRatio(1); renderer.setSize(n, n, false);
  const r = Math.max(V.span, sm) * .9;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: Math.max(V.span, sm) * 6 }); sun.shadow.camera.updateProjectionMatrix();
  const L = Math.max(V.span, sm);
  sun.position.set(...V.sun.map(k => k * L)); fill.position.set(.6 * L, .3 * L, -.3 * L);
  sun.intensity = V.light.sun; hemi.intensity = V.light.hemi; fill.intensity = V.light.fill;
  cam.position.set(.612372 * 1000, 500, .612372 * 1000); cam.lookAt(0, 0, 0);
  Object.assign(cam, { left: -sm / 2, right: sm / 2, top: anchor * sm, bottom: -(1 - anchor) * sm }); cam.updateProjectionMatrix();
  scene.add(made.pivot);
  const read = () => { renderer.render(scene, cam); const px = new Uint8Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px); return px; };
  const color = read();
  // Team mask: the kit's team material in white, everything else black, no lights needed.
  const saved = [];
  made.pivot.traverse(o => {
    if (!o.isMesh) return; saved.push([o, o.material]);
    const t = mm => mm === KIT.mats.team || (mm.color && mm.color === KIT.mats.team.color);
    o.material = (Array.isArray(o.material) ? o.material.some(t) : t(o.material)) ? WHITE : BLACK;
  });
  sun.castShadow = false; const mask = read(); sun.castShadow = true;
  for (const [o, mt] of saved) o.material = mt;
  scene.remove(made.pivot);
  // 2x2 box filter on premultiplied pixels, flipped to top-down rows.
  const out = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    let R = 0, G = 0, B = 0, A = 0, T = 0;
    for (let j = 0; j < SUPER; j++) for (let i = 0; i < SUPER; i++) {
      const p = ((n - 1 - (y * SUPER + j)) * n + x * SUPER + i) * 4;
      R += color[p]; G += color[p + 1]; B += color[p + 2]; A += color[p + 3]; T += mask[p] * color[p + 3] / 255;
    }
    const o = (y * side + x) * 4, a = A / (SUPER * SUPER);
    if (a < 1) continue;
    let r = R / A * 255, g = G / A * 255, b = B / A * 255;
    if (T / A > .5) {
      // sprite.gdshader paints blue-dominant pixels in the owner's colour by brightness.
      const l = Math.min(1, Math.max(.26, (.3 * r + .55 * g + .15 * b) / 255 * 1.05));
      r = 255 * l * .40; g = 255 * l * .62; b = 255 * l;
    } else if (b > r * 1.32 && b > g * 1.16) b = Math.min(b, r * 1.3, g * 1.15); // keep real blues out of the team test
    out[o] = Math.min(255, r); out[o + 1] = Math.min(255, g); out[o + 2] = Math.min(255, b); out[o + 3] = Math.min(255, a);
  }
  return out;
}

// ---- what the game uses ----
async function jobs() {
  const { types } = await import(path.join(ROOT, 'engine/roster.mjs'));
  // A building taken out of the game keeps its last picture and is not baked again.
  const lot = k => types[k] ? types[k].size : 0, list = [];
  const single = (k, id = k, extra = {}) => list.push({ key: id, game: k, fit: lot(k), variants: [{ id, turn: 0 }], ...extra });
  for (const k of ['hq', 'farm', 'lumber', 'mine', 'oil', 'refinery', 'dock', 'university', 'power', 'hospital', 'camp', 'academy', 'garage', 'mill', 'works',
    'heliport', 'droneBase', 'port', 'shipyard', 'armory', 'research', 'repair', 'lookout', 'guard', 'bunker', 'samSite', 'coastal', 'lab', 'fort', 'outpost', 'fieldRepair',
    'atGun', 'flak', 'silo']) single(k);
  // The market wears the old warehouse on a 6 × 6 lot.
  single('market', 'depot');
  // The airfield is fitted to its span along the runway (x) and its lot across it (z).
  // One row per quarter turn: the client turns the finished mesh, but sites and wrecks are sprites.
  list.push({ key: 'airport', game: 'airport', fitXZ: [types.airport.span, lot('airport')], variants: [0, 1, 2, 3].map(turn => ({ id: 'airport', turn })) });
  const skins = { home: 'colonial victorian spanish modern townhouses farmhouse craftsman midcentury', flats: 'prewar loft terrace garden deco mission',
    office: 'atrium chicago corporate brutalist tech classical drum courtyard' };
  for (const [k, names] of Object.entries(skins)) for (const s of names.split(' ')) single(k, k + '-' + s, { skin: true });
  list.push({ key: 'field', game: 'field', fit: lot('field') * .95, states: ['grow1', 'grow2', 'grow3', 'build'], variants: [{ id: 'field', turn: 0 }] });
  // Road and bridge rows follow engine/barriers.mjs tileFrame: a row per frame, turns clockwise from the piece's -Z arm.
  const four = id => [0, 1, 2, 3].map(turn => ({ id, turn }));
  list.push({ key: 'road', game: 'road', fit: lot('road'), states: ['build'], variants: [{ id: 'road', turn: 0 }, { id: 'road-x', turn: 0 },
    ...four('road-corner'), ...four('road-tee'), { id: 'road-cross', turn: 0 }, ...four('road-end'), { id: 'road-stub', turn: 0 }] });
  list.push({ key: 'bridge', game: 'bridge', fit: lot('bridge'), states: ['build'], variants: [{ id: 'bridge', turn: 0 }, { id: 'bridge-x', turn: 0 },
    ...four('bridge-end'), { id: 'bridge-short', turn: 0 }, { id: 'bridge-short', turn: 1 }, ...four('bridge-bend')] });
  list.push({ key: 'runway', game: 'runway', fit: lot('runway'), states: ['build'], variants: [{ id: 'runway', turn: 0 }] });
  // The oil field is ground art under every oil reserve, the size of the pump's lot. It is not a game type.
  list.push({ key: 'oilfield', game: 'oilfield', fit: lot('oil'), states: ['build'], variants: [{ id: 'oilfield', turn: 0 }] });
  // Walls are drawn at true size: one tile is 4.8 m.
  for (const k of ['wall', 'reinforced']) list.push({ key: k, game: k, metres: 4.8, variants: [0, 1].map(t => ({ id: k, turn: t })).concat([0, 1, 2, 3].map(t => ({ id: k + '-corner', turn: t }))) });
  list.push({ key: 'gate', game: 'gate', metres: 4.8, variants: [['wall-gate', 0], ['wall-gate', 1], ['wall-gate-open', 0, 'wall-gate'], ['wall-gate-open', 1, 'wall-gate'],
    ['gate', 0], ['gate', 1], ['gate-open', 0, 'gate'], ['gate-open', 1, 'gate']].map(([id, turn, stages]) => ({ id, turn, stages })) });
  if (nation) {
    for (const j of list) for (const v of j.variants) { v.id = PREFIX + v.id; if (v.stages) v.stages = PREFIX + v.stages; }
    list.splice(0, list.length, ...list.filter(j => !SHARED.includes(j.key)));
  }
  return list.filter(j => (types[j.game] || j.game === 'oilfield') && (!only.length || only.includes(j.key)));
}

(async () => {
  // BAKE_OUT bakes into another folder (art/buildings and data/ below it) for trials.
  const OUT = process.env.BAKE_OUT || ROOT, outArt = path.join(OUT, 'art/buildings', nation), dataFile = path.join(OUT, `data/building-sprites${nation && '-' + nation}.json`);
  fs.mkdirSync(path.dirname(dataFile), { recursive: true });
  fs.mkdirSync(outArt, { recursive: true });
  const data = fs.existsSync(dataFile) ? JSON.parse(fs.readFileSync(dataFile, 'utf8')) : {};
  for (const job of await jobs()) {
    // A nation may draw only its finished buildings. The game then shows the shared
    // construction and ruin pictures (spriteTile in tools/kit.mjs).
    if (nation && !job.states && !job.variants.some(v => has((v.stages || v.id) + '--build1'))) job.states = ['build'];
    const t0 = Date.now(), states = (job.states || STATES).length;
    // Origin and scale come from the finished building of the first variant.
    const first = make(job.variants[0].id, null, 0), B = bounds(first.root), size = B.getSize(new THREE.Vector3());
    const place = new THREE.Vector3(-(B.min.x + B.max.x) / 2, -B.min.y, -(B.min.z + B.max.z) / 2);
    const scale = job.metres ? 1 / job.metres : job.fitXZ ? Math.min(job.fitXZ[0] / size.x, job.fitXZ[1] / size.z) : job.fit / Math.max(size.x, size.z);
    dispose(first.pivot);
    const variants = job.variants.map(vr => {
      const ids = (job.states || STATES).map(st => st === 'build' ? vr.id : (vr.stages || vr.id) + '--' + st).map(id => has(id) ? id : null);
      if (vr.stages) ids.forEach((id, i) => { if ((job.states || STATES)[i] !== 'build') ids[i] = null; });
      // Frame on everything any state draws, so nothing is clipped and nothing shifts.
      let r = 0, top = 0, bottom = 0;
      const anim = RAW[vr.id] && RAW[vr.id].anim;
      const poses = ids.filter(Boolean).map(id => [id, null]).concat(anim ? Array.from({ length: anim.frames }, (_, f) => [vr.id, f / anim.frames]) : []);
      for (const [id, t] of poses) {
        const m = make(id, place, vr.turn);
        if (t !== null) anim.run(m.root, t);
        triangles(m.pivot, (...T) => T.forEach(t => { const [x, y] = proj(t.x * scale, Math.max(0, t.y) * scale, t.z * scale); r = Math.max(r, Math.abs(x)); top = Math.min(top, y); bottom = Math.max(bottom, y); }));
        dispose(m.pivot);
      }
      const span = Math.max(2 * r, bottom - top) * 1.04, anchor = .5 - (top + bottom) / (2 * span);
      return { ...vr, ids, anim, span: +span.toFixed(5), anchor: +anchor.toFixed(5) };
    });
    const animated = variants.filter(v => v.anim);
    const cols = Math.max(states, ...animated.map(v => v.anim.frames));
    const side = Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(Math.max(...variants.map(v => v.span)) * (DETAIL[job.game] || PX_PER_TILE) / 16) * 16));
    const sheet = new PNG({ width: side * cols, height: side * (variants.length + animated.length) });
    const entry = { texture: (nation && nation + '/') + job.key, side, cols, rows: variants.length + animated.length, scale: +scale.toFixed(6), states: job.states || STATES,
      footprint: [size.x * scale, size.z * scale].map(v => +v.toFixed(4)), name: spec(job.variants[0].id).name, variants: [] };
    variants.forEach((vr, row) => {
      const frames = {};
      vr.ids.forEach((id, col) => {
        if (!id) return;
        const m = make(id, place, vr.turn), px = shoot(m, side, vr.span, vr.anchor, scale);
        for (let y = 0; y < side; y++) Buffer.from(px.buffer, y * side * 4, side * 4).copy(sheet.data, ((row * side + y) * sheet.width + col * side) * 4);
        const st = entry.states[col];
        frames[st] = row * cols + col;
        if (st === 'build' && !['road', 'bridge', 'runway', 'field', 'oilfield'].includes(job.game)) entry.fire = entry.fire || [], vr.fire = fireSeats(depthOf(m.pivot, side, vr.span, vr.anchor, scale), side, side / vr.span, vr.anchor, px);
        dispose(m.pivot);
      });
      // Looping animation of the finished building, one row below the states.
      let anim;
      if (vr.anim) {
        const animRow = variants.length + animated.indexOf(vr);
        for (let f = 0; f < vr.anim.frames; f++) {
          const m = make(vr.id, place, vr.turn); vr.anim.run(m.root, f / vr.anim.frames);
          const px = shoot(m, side, vr.span, vr.anchor, scale);
          for (let y = 0; y < side; y++) Buffer.from(px.buffer, y * side * 4, side * 4).copy(sheet.data, ((animRow * side + y) * sheet.width + f * side) * 4);
          dispose(m.pivot);
        }
        anim = { start: animRow * cols, count: vr.anim.frames, fps: vr.anim.fps || 8 };
      }
      entry.variants.push({ id: vr.id, turn: vr.turn, span: vr.span, anchor: vr.anchor, frames, ...(vr.fire ? { fire: vr.fire } : {}), ...(anim ? { anim } : {}) });
    });
    delete entry.fire;
    fs.writeFileSync(path.join(outArt, job.key + '.png'), PNG.sync.write(sheet));
    data[job.key] = { game: job.game, skin: !!job.skin, ...entry };
    process.stdout.write(`${job.key}: ${variants.length}x${cols} @${side}px span ${variants.map(v => v.span.toFixed(2)).join('/')} (${((Date.now() - t0) / 1000).toFixed(1)}s)\n`);
  }
  const sorted = Object.fromEntries(Object.keys(data).sort().map(k => [k, data[k]]));
  fs.writeFileSync(dataFile, JSON.stringify(sorted, null, 1) + '\n');
  if (warn.length) console.log('warnings:\n' + [...new Set(warn)].slice(0, 20).join('\n'));
  process.exit(0);
})().catch(e => { console.log(e.stack || e); process.exit(1); });
