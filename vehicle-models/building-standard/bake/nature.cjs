// Bakes the nature models (trees, berry bushes, ore piles) into one game sprite sheet.
// Same kit, camera, light and materials as bake.cjs, so a tree stands in the same sun as the lumber mill.
// Models live in building-standard/nature/*.js and register like buildings (registerBuilding).
// Output: art/nature.png (a grid of equal cells) and data/nature-sprites.json, both committed,
// because the look needs a real WebGL renderer and CI only has Node. visuals.gd plant() reads them.
//
// The engine gives every resource node a sprite number (engine/sim.mjs node()). KINDS below maps
// each number to its model and its depletion stages: stage 0 is untouched, the last stage is nearly gone.
//
//   (cd vehicle-models/building-standard/bake && npm install)
//   xvfb-run -a -s "-screen 0 1280x1024x24" node vehicle-models/building-standard/bake/nature.cjs
// PREVIEW=<file.png> also writes every frame standing on grass at game size, for review.
const fs = require('fs'), path = require('path'), vm = require('vm');
const { createCanvas } = require('canvas');
const THREE = require('three');
const { PNG } = require('pngjs');
const createGL = require('gl');

const ROOT = path.resolve(__dirname, '../../..'), KITDIR = path.resolve(__dirname, '..');
// One tile is METRES metres. PX_PER_TILE matches the building bake, SUPER is the supersampling.
const METRES = 4.2, PX_PER_TILE = 64, SUPER = 2, COLS = 8;
// Engine sprite number -> model ids, one per depletion stage.
const KINDS = {
  0: ['oak-a', 'oak-a--felled'], 1: ['oak-b', 'oak-b--felled'], 2: ['oak-c', 'oak-c--felled'], 3: ['oak-d', 'oak-d--felled'],
  4: ['pine-a', 'pine-a--felled'], 5: ['pine-b', 'pine-b--felled'], 6: ['pine-c', 'pine-c--felled'], 7: ['oak-e', 'oak-e--felled'],
  8: ['steel', 'steel--2', 'steel--3'], 10: ['berries', 'berries--2', 'berries--3'],
  11: ['palm-a', 'palm-a--felled'], 12: ['palm-b', 'palm-b--felled'], 13: ['palm-c', 'palm-c--felled'],
};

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
for (const f of fs.readdirSync(path.join(KITDIR, 'nature')).filter(f => f.endsWith('.js')).sort())
  vm.runInThisContext(fs.readFileSync(path.join(KITDIR, 'nature', f), 'utf8'), { filename: f });
const spec = id => { const v = VEHICLES.find(x => x.id === id); if (!v) throw Error('not registered: ' + id); return v; };

const gl = createGL(512, 512, { preserveDrawingBuffer: true, antialias: true, premultipliedAlpha: true });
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
renderer.clippingPlanes = [new THREE.Plane(new THREE.Vector3(0, 1, 0), 0)];
const scene = new THREE.Scene();
const hemi = new THREE.HemisphereLight(0xfff2dd, 0x2c3330, 0.7); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff0d8, 1.2); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; scene.add(sun, sun.target);
const fill = new THREE.DirectionalLight(0xd8e4ff, 0.28); scene.add(fill);
const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, -2000, 4000);
// Game camera, as in bake.cjs and tools/kit.mjs raster(): screen x, screen y (down), depth.
const proj = (x, y, z) => [.707107 * (x - z), .353553 * (x + z) - .866025 * y];

function make(id) {
  const v = spec(id), root = new THREE.Group();
  const K = Object.assign({ THREE, root, team: KIT.mats.team }, KIT, makeHelpers(root));
  v.build(K);
  root.traverse(o => { if (o.isMesh && o.name === 'terrain') o.visible = false; });
  root.updateMatrixWorld(true); bakeShading(root);
  return { v, root };
}
function extent(root) {
  let r = 0, top = 0, bottom = 0;
  const p = new THREE.Vector3(), s = 1 / METRES;
  root.updateMatrixWorld(true);
  root.traverse(o => {
    if (!o.isMesh || !o.visible) return;
    const pos = o.geometry.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i).applyMatrix4(o.matrixWorld);
      const [x, y] = proj(p.x * s, Math.max(0, p.y) * s, p.z * s);
      r = Math.max(r, Math.abs(x)); top = Math.min(top, y); bottom = Math.max(bottom, y);
    }
  });
  return { r, top, bottom };
}
function shoot(made, side, span, anchor) {
  const V = made.v.view, n = side * SUPER, sm = span * METRES;
  renderer.setPixelRatio(1); renderer.setSize(n, n, false);
  const r = sm * .9;
  Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: sm * 8 }); sun.shadow.camera.updateProjectionMatrix();
  sun.position.set(...V.sun.map(k => k * sm * 1.5)); fill.position.set(.6 * sm, .3 * sm, -.3 * sm);
  sun.intensity = V.light.sun; hemi.intensity = V.light.hemi; fill.intensity = V.light.fill;
  cam.position.set(.612372 * 1000, 500, .612372 * 1000); cam.lookAt(0, 0, 0);
  Object.assign(cam, { left: -sm / 2, right: sm / 2, top: anchor * sm, bottom: -(1 - anchor) * sm }); cam.updateProjectionMatrix();
  scene.add(made.root); renderer.render(scene, cam); scene.remove(made.root);
  const px = new Uint8Array(n * n * 4); gl.readPixels(0, 0, n, n, gl.RGBA, gl.UNSIGNED_BYTE, px);
  const out = new Uint8Array(side * side * 4);
  for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
    let R = 0, G = 0, B = 0, A = 0;
    for (let j = 0; j < SUPER; j++) for (let i = 0; i < SUPER; i++) {
      const p = ((n - 1 - (y * SUPER + j)) * n + x * SUPER + i) * 4;
      R += px[p]; G += px[p + 1]; B += px[p + 2]; A += px[p + 3];
    }
    const o = (y * side + x) * 4, a = A / (SUPER * SUPER);
    if (a < 1) continue;
    let r = R / A * 255, g = G / A * 255, b = B / A * 255;
    // sprite.gdshader paints blue-dominant pixels in team colour: nature never may.
    if (b > r * 1.3 && b > g * 1.14) b = Math.min(b, r * 1.28, g * 1.12);
    out[o] = Math.min(255, r); out[o + 1] = Math.min(255, g); out[o + 2] = Math.min(255, b); out[o + 3] = Math.min(255, a);
  }
  return out;
}

(async () => {
  const ids = [...new Set(Object.values(KINDS).flat())];
  // One frame for the whole sheet: every model fits the same cell and stands on the same point.
  let r = 0, top = 0, bottom = 0;
  for (const id of ids) { const m = make(id), e = extent(m.root); r = Math.max(r, e.r); top = Math.min(top, e.top); bottom = Math.max(bottom, e.bottom); }
  const span = +(Math.max(2 * r, bottom - top) * 1.04).toFixed(4);
  const anchor = +(.5 - (top + bottom) / (2 * span)).toFixed(4);
  const side = Math.ceil(span * PX_PER_TILE / 8) * 8, rows = Math.ceil(ids.length / COLS);
  const sheet = new PNG({ width: side * COLS, height: side * rows });
  const slots = {};
  ids.forEach((id, i) => {
    const m = make(id), px = shoot(m, side, span, anchor), col = i % COLS, row = (i / COLS) | 0;
    for (let y = 0; y < side; y++) Buffer.from(px.buffer, y * side * 4, side * 4).copy(sheet.data, ((row * side + y) * sheet.width + col * side) * 4);
    slots[id] = i;
  });
  fs.writeFileSync(path.join(ROOT, 'art/nature.png'), PNG.sync.write(sheet));
  const kinds = Object.fromEntries(Object.entries(KINDS).map(([k, list]) => [k, list.map(id => slots[id])]));
  const data = { note: 'Generated by vehicle-models/building-standard/bake/nature.cjs. Do not edit by hand.', texture: 'nature', cols: COLS, rows, side,
    span, anchor, metres: METRES, kinds, names: Object.fromEntries(Object.entries(KINDS).map(([k, list]) => [k, spec(list[0]).name])) };
  fs.writeFileSync(path.join(ROOT, 'data/nature-sprites.json'), JSON.stringify(data, null, 1) + '\n');
  console.log(`nature: ${ids.length} frames, ${COLS}x${rows} @${side}px, span ${span} tiles, anchor ${anchor}`);
  if (process.env.PREVIEW) {
    // Every frame on grass, at its game size, in KINDS order: one row per kind.
    const kinds = Object.values(KINDS), W = side * 3 + 16, Hh = side;
    const out = new PNG({ width: W * 5, height: Hh * Math.ceil(kinds.length / 5) });
    for (let i = 0; i < out.data.length; i += 4) { const k = ((i / 4) % out.width + ((i / 4 / out.width) | 0)) % 7 < 3 ? 1 : 0; out.data[i] = 88 + k * 6; out.data[i + 1] = 124 + k * 6; out.data[i + 2] = 48; out.data[i + 3] = 255; }
    kinds.forEach((list, k) => list.forEach((id, s) => {
      const slot = slots[id], sx = (slot % COLS) * side, sy = ((slot / COLS) | 0) * side, ox = (k % 5) * W + s * side, oy = ((k / 5) | 0) * Hh;
      for (let y = 0; y < side; y++) for (let x = 0; x < side; x++) {
        const p = ((sy + y) * sheet.width + sx + x) * 4, q = ((oy + y) * out.width + ox + x) * 4, a = sheet.data[p + 3] / 255;
        if (a < .32) continue;
        for (let c = 0; c < 3; c++) out.data[q + c] = sheet.data[p + c];
      }
    }));
    fs.writeFileSync(process.env.PREVIEW, PNG.sync.write(out));
  }
  if (warn.length) console.log('warnings:\n' + [...new Set(warn)].slice(0, 20).join('\n'));
  process.exit(0);
})().catch(e => { console.log(e.stack || e); process.exit(1); });
