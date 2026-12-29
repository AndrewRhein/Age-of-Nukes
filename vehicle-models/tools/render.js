// Node stand-in for render.py: same kit code and same floating check as index.html, plus a small
// software rasteriser for the 5 views. usage: node render.js <vehicle-id> [outprefix]
// Env KITDIR (default /mnt/project-files/rts-aircraft).
const fs = require('fs'), path = require('path'), vm = require('vm');
const THREE = require('three'); const { PNG } = require('pngjs');
const KITDIR = process.env.KITDIR || '/home/user/kit';
const VID = process.argv[2];
const OUT = process.argv[3] || path.join(KITDIR, 'renders', VID);
fs.mkdirSync(path.dirname(OUT), { recursive: true });
const errs = [];

// ---- browser stubs (enough for CanvasTexture drawing code) ----
function fakeCtx() {
  const st = {};
  return new Proxy(st, {
    get(t, k) {
      if (k in t) return t[k];
      if (k === 'createImageData' || k === 'getImageData') return (a, b, w, h) => {
        if (typeof a === 'object') { w = a.width; h = a.height; } else if (k === 'createImageData') { w = a; h = b; }
        return { width: w, height: h, data: new Uint8ClampedArray(Math.max(1, w * h * 4)) };
      };
      if (k === 'measureText') return () => ({ width: 10 });
      if (/Gradient$|Pattern$/.test(String(k))) return () => ({ addColorStop() {} });
      if (k === 'canvas') return { width: 256, height: 256 };
      return () => {};
    },
    set(t, k, v) { t[k] = v; return true; }
  });
}
global.document = { createElement: () => ({ width: 0, height: 0, style: {}, getContext: () => fakeCtx() }) };
global.window = global; global.THREE = THREE;
global.devicePixelRatio = 1;
const realConsole = console;
global.console = { log() {}, info() {}, warn() {}, debug() {}, error: (...a) => errs.push('console: ' + a.map(String).join(' ')) };
process.on('uncaughtException', e => { errs.push('pageerror: ' + (e && e.stack || e)); finish(null); });

// ---- pull the kit, helpers, shading and checker straight out of index.html ----
const html = fs.readFileSync(path.join(KITDIR, 'index.html'), 'utf8');
const grab = (re, what) => { const m = html.match(re); if (!m) throw new Error('index.html: cannot find ' + what); return m[0]; };
vm.runInThisContext(grab(/window\.VEHICLES = \[\];[\s\S]*?window\.KIT = \(\(\) => \{[\s\S]*?\n\}\)\(\);/, 'KIT'));
vm.runInThisContext(grab(/function makeHelpers\(root\)\{[\s\S]*?\n\}\n/, 'makeHelpers') + '\nglobal.makeHelpers = makeHelpers;');
vm.runInThisContext(grab(/function bakeShading\(root\)\{[\s\S]*?\n\}\n/, 'bakeShading') + '\nglobal.bakeShading = bakeShading;');
vm.runInThisContext(grab(/window\.__check = function[\s\S]*?\n\};/, '__check'));
// remember camo colours so the preview can show the base colour
const camo0 = KIT.camo; KIT.camo = (colors, o = {}) => { const m = camo0(colors, o); m.userData.preview = colors; return m; };

// ---- find and load the vehicle file ----
const files = ['vehicles', 'ground-vehicles'].map(d => path.join(KITDIR, d)).filter(d => fs.existsSync(d))
  .flatMap(d => fs.readdirSync(d).filter(f => f.endsWith('.js')).map(f => path.join(d, f)));
const idRe = new RegExp(`id\\s*:\\s*['"\`]${VID.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}['"\`]`);
const hit = files.filter(f => idRe.test(fs.readFileSync(f, 'utf8')));
if (!hit.length) { realConsole.log(JSON.stringify({ error: 'vehicle id not registered', errors: errs })); process.exit(0); }
for (const f of hit) {
  try {
    const source = fs.readFileSync(f, 'utf8');
    if (source.includes("worldLeader(")||source.includes('presidentModel(')) vm.runInThisContext(fs.readFileSync(path.join(KITDIR, 'presidents.js'), 'utf8'));
    if (source.includes('worldLeader(')) vm.runInThisContext(fs.readFileSync(path.join(KITDIR, 'world-leaders.js'), 'utf8'));
    vm.runInThisContext(source, { filename: f });
  }
  catch (e) { errs.push('pageerror: ' + f + ': ' + (e && e.stack || e)); }
}
const v = VEHICLES.find(x => x.id === VID);
if (!v) { realConsole.log(JSON.stringify({ error: 'vehicle id not registered', errors: errs }, null, 1)); process.exit(0); }

// ---- build exactly like show() ----
global.current = new THREE.Group();
const scene = new THREE.Scene(); scene.add(current);
const K = Object.assign({ THREE, root: current, team: KIT.mats.team }, KIT, makeHelpers(current));
try { v.build(K); } catch (e) { errs.push('console: ' + v.id + ' ' + (e && e.stack || e)); }
const bb0 = new THREE.Box3().setFromObject(current), c0 = new THREE.Vector3(), sz = new THREE.Vector3();
bb0.getCenter(c0); bb0.getSize(sz);
current.position.set(-c0.x, -bb0.min.y, -c0.z);
current.updateMatrixWorld(true);
bakeShading(current);
const chk = __check();

// ---- software renderer ----
const SS = 2, W = 1000 * SS, H = 700 * SS;
const span = Math.max(sz.x, sz.z * 1.3, sz.y * 1.4);
const target = new THREE.Vector3(0, (html.includes('sz.y > 20 ? sz.y*0.42') && sz.y > 20) ? sz.y * 0.42 : Math.min(sz.y * 0.42, 1.6), 0);
const dist0 = span * 2.35;
const lin = h => new THREE.Color(h); // light colours are used as-is by three r128
const SKY = lin(0xfff2dd), GND = lin(0x2c3330), SUNC = lin(0xfff0d8), FILLC = lin(0xd8e4ff);
const Ldir = new THREE.Vector3(-0.25 * span, 1.0 * span, 0.55 * span).normalize();
const Fdir = new THREE.Vector3(0.6, 0.3, -0.3).normalize();
const toS = x => { x = Math.max(0, Math.min(1, x)); return x <= 0.0031308 ? 12.92 * x : 1.055 * Math.pow(x, 1 / 2.4) - 0.055; };

// collect world-space triangles once
const tris = []; // {p:[v3,v3,v3], n:[v3..], col:[[r,g,b]..], amb, sun, dbl}
const nm = new THREE.Matrix3(), va = new THREE.Vector3(), vb = new THREE.Vector3(), vc = new THREE.Vector3();
current.traverse(o => {
  if (!o.isMesh || !o.visible) return;
  const g = o.geometry, pos = g.attributes.position; if (!pos) return;
  const nrm = g.attributes.normal, col = g.attributes.color, idx = g.index;
  const mw = o.matrixWorld; nm.getNormalMatrix(mw);
  const flip = mw.determinant() < 0;
  const mats = Array.isArray(o.material) ? o.material : [o.material];
  const groups = (Array.isArray(o.material) && g.groups.length) ? g.groups : [{ start: 0, count: idx ? idx.count : pos.count, materialIndex: 0 }];
  for (const gr of groups) {
    const m = mats[gr.materialIndex] || mats[0]; if (!m || m.visible === false) continue;
    if (m.transparent && m.opacity < 0.25) continue;
    let alb;
    if (m.userData.preview) { const cc = new THREE.Color(m.userData.preview[0]).convertSRGBToLinear(); alb = [cc.r, cc.g, cc.b]; }
    else alb = [m.color ? m.color.r : 0.5, m.color ? m.color.g : 0.5, m.color ? m.color.b : 0.5];
    if (m.map === KIT.GRAIN) alb = alb.map(x => x * 0.97);
    const em = m.emissive ? [m.emissive.r * (m.emissiveIntensity || 1), m.emissive.g * (m.emissiveIntensity || 1), m.emissive.b * (m.emissiveIntensity || 1)] : [0, 0, 0];
    const flat = m.flatShading !== false && m.flatShading !== undefined ? true : !nrm;
    const dbl = m.side === THREE.DoubleSide;
    const end = Math.min(gr.start + gr.count, idx ? idx.count : pos.count);
    for (let i = gr.start; i + 2 < end + 0; i += 3) {
      const ii = idx ? [idx.getX(i), idx.getX(i + 1), idx.getX(i + 2)] : [i, i + 1, i + 2];
      const P = ii.map(k => new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(mw));
      va.subVectors(P[1], P[0]); vb.subVectors(P[2], P[0]);
      const fn = new THREE.Vector3().crossVectors(va, vb); if (fn.lengthSq() < 1e-14) continue; fn.normalize();
      if (flip) fn.negate();
      const N = ii.map(k => (flat ? fn.clone() : new THREE.Vector3().fromBufferAttribute(nrm, k).applyMatrix3(nm).normalize()));
      const C = ii.map(k => (m.vertexColors && col) ? [col.getX(k), col.getY(k), col.getZ(k)] : [1, 1, 1]);
      tris.push({ P, N, C, alb, em, dbl, fn, flip });
    }
  }
});

// shadow map from the sun
const SM = 2048, sr = span * 0.95;
const su = new THREE.Vector3(), sv = new THREE.Vector3();
su.crossVectors(Ldir, new THREE.Vector3(0, 0, 1)); if (su.lengthSq() < 1e-6) su.set(1, 0, 0); su.normalize(); sv.crossVectors(su, Ldir).normalize();
const smap = new Float32Array(SM * SM).fill(-1e9);
const sProj = p => [((p.dot(su) / sr) * 0.5 + 0.5) * SM, ((p.dot(sv) / sr) * 0.5 + 0.5) * SM, p.dot(Ldir)];
function rasterTri(A, B, C, w, h, cb) {
  const minX = Math.max(0, Math.floor(Math.min(A[0], B[0], C[0]))), maxX = Math.min(w - 1, Math.ceil(Math.max(A[0], B[0], C[0])));
  const minY = Math.max(0, Math.floor(Math.min(A[1], B[1], C[1]))), maxY = Math.min(h - 1, Math.ceil(Math.max(A[1], B[1], C[1])));
  const area = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
  if (Math.abs(area) < 1e-9 || minX > maxX || minY > maxY) return;
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const px = x + 0.5, py = y + 0.5;
    let w0 = ((B[0] - px) * (C[1] - py) - (B[1] - py) * (C[0] - px)) / area;
    let w1 = ((C[0] - px) * (A[1] - py) - (C[1] - py) * (A[0] - px)) / area;
    let w2 = 1 - w0 - w1;
    if (w0 < -1e-6 || w1 < -1e-6 || w2 < -1e-6) continue;
    cb(x, y, w0, w1, w2);
  }
}
for (const t of tris) {
  const [a, b, c] = t.P.map(sProj);
  rasterTri(a, b, c, SM, SM, (x, y, w0, w1, w2) => { const d = a[2] * w0 + b[2] * w1 + c[2] * w2; const k = y * SM + x; if (d > smap[k]) smap[k] = d; });
}
const sbias = Math.max(0.03, span * 0.004);
function lit(p) {
  const [u, vv, d] = sProj(p); let s = 0, n = 0;
  for (let oy = -1; oy <= 1; oy++) for (let ox = -1; ox <= 1; ox++) {
    const x = Math.floor(u) + ox, y = Math.floor(vv) + oy; n++;
    if (x < 0 || y < 0 || x >= SM || y >= SM) { s++; continue; }
    if (d >= smap[y * SM + x] - sbias) s++;
  }
  return s / n;
}

function bgColor(x, y) {
  const fx = (x / W - 0.5) / 0.5, fy = (y / H - 0.55) / 0.55; // farthest-corner-ish ellipse
  const r = Math.min(1, Math.sqrt(fx * fx + fy * fy) / Math.SQRT2 * 1.05);
  const stops = [[0, [0x3a, 0x4a, 0x3e]], [0.55, [0x20, 0x2a, 0x25]], [1, [0x12, 0x16, 0x18]]];
  let i = 0; while (i < stops.length - 2 && r > stops[i + 1][0]) i++;
  const [r0, c0] = stops[i], [r1, c1] = stops[i + 1], k = Math.max(0, Math.min(1, (r - r0) / (r1 - r0)));
  return c0.map((v, j) => (v + (c1[j] - v) * k) / 255);
}

function renderView(name, az, el) {
  const cam = new THREE.PerspectiveCamera(30, 1000 / 700, 0.1, 300);
  const cE = Math.cos(el);
  cam.position.set(target.x + dist0 * cE * Math.sin(az), target.y + dist0 * Math.sin(el), target.z + dist0 * cE * Math.cos(az));
  cam.lookAt(target); cam.updateMatrixWorld(true); cam.updateProjectionMatrix();
  const vp = new THREE.Matrix4().multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
  const zb = new Float32Array(W * H).fill(Infinity);
  const img = new Float32Array(W * H * 3);
  const has = new Uint8Array(W * H);
  const camPos = cam.position;
  const v4 = new THREE.Vector4();
  for (const t of tris) {
    const S = [];
    let bad = false;
    for (const p of t.P) {
      v4.set(p.x, p.y, p.z, 1).applyMatrix4(vp);
      if (v4.w < 0.1) { bad = true; break; }
      S.push([(v4.x / v4.w * 0.5 + 0.5) * W, (1 - (v4.y / v4.w * 0.5 + 0.5)) * H, v4.z / v4.w, 1 / v4.w]);
    }
    if (bad) continue;
    const area = (S[1][0] - S[0][0]) * (S[2][1] - S[0][1]) - (S[1][1] - S[0][1]) * (S[2][0] - S[0][0]);
    // screen y is flipped, so front faces (CCW in NDC) have area < 0 here
    let front = area < 0; if (t.flip) front = !front;
    if (!front && !t.dbl) continue;
    const sgn = front ? 1 : -1;
    // per-vertex lighting split into ambient part and sun part
    const L = t.N.map((n0, k) => {
      const n = n0.clone().multiplyScalar(sgn);
      const hk = n.y * 0.5 + 0.5;
      const amb = [0, 1, 2].map(j => {
        const sky = [SKY.r, SKY.g, SKY.b][j], gnd = [GND.r, GND.g, GND.b][j];
        return t.alb[j] * t.C[k][j] * ((gnd + (sky - gnd) * hk) * 0.7 + [FILLC.r, FILLC.g, FILLC.b][j] * 0.28 * Math.max(0, n.dot(Fdir))) + t.em[j];
      });
      const sd = Math.max(0, n.dot(Ldir)) * 1.2;
      const sun = [0, 1, 2].map(j => t.alb[j] * t.C[k][j] * [SUNC.r, SUNC.g, SUNC.b][j] * sd);
      return { amb, sun };
    });
    rasterTri(S[0], S[1], S[2], W, H, (x, y, w0, w1, w2) => {
      const z = S[0][2] * w0 + S[1][2] * w1 + S[2][2] * w2; const k = y * W + x;
      if (z >= zb[k] || z < -1) return;
      zb[k] = z; has[k] = 1;
      const q0 = w0 * S[0][3], q1 = w1 * S[1][3], q2 = w2 * S[2][3], qs = q0 + q1 + q2;
      const a0 = q0 / qs, a1 = q1 / qs, a2 = q2 / qs;
      const px = t.P[0].x * a0 + t.P[1].x * a1 + t.P[2].x * a2, py = t.P[0].y * a0 + t.P[1].y * a1 + t.P[2].y * a2, pz = t.P[0].z * a0 + t.P[1].z * a1 + t.P[2].z * a2;
      const sh = (L[0].sun[0] + L[1].sun[0] + L[2].sun[0]) > 0 ? lit(va.set(px, py, pz)) : 0;
      for (let j = 0; j < 3; j++) img[k * 3 + j] = (L[0].amb[j] * a0 + L[1].amb[j] * a1 + L[2].amb[j] * a2) + sh * (L[0].sun[j] * a0 + L[1].sun[j] * a1 + L[2].sun[j] * a2);
    });
  }
  // background + ground shadows
  const inv = new THREE.Matrix4().copy(vp).invert();
  const out = new PNG({ width: W / SS, height: H / SS });
  const near = new THREE.Vector4(), far = new THREE.Vector4(), dir = new THREE.Vector3(), hitp = new THREE.Vector3();
  const pix = new Float32Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const k = y * W + x;
    if (has[k]) { for (let j = 0; j < 3; j++) pix[k * 3 + j] = toS(img[k * 3 + j]); continue; }
    let bg = bgColor(x, y);
    const nx = (x + 0.5) / W * 2 - 1, ny = 1 - (y + 0.5) / H * 2;
    near.set(nx, ny, -1, 1).applyMatrix4(inv); far.set(nx, ny, 1, 1).applyMatrix4(inv);
    const n3 = new THREE.Vector3(near.x / near.w, near.y / near.w, near.z / near.w);
    dir.set(far.x / far.w, far.y / far.w, far.z / far.w).sub(n3);
    if (dir.y < -1e-6) {
      const tt = -n3.y / dir.y; hitp.copy(n3).addScaledVector(dir, tt);
      if (Math.abs(hitp.x) < 100 && Math.abs(hitp.z) < 100) {
        const s = lit(hitp); const dark = (1 - s) * 0.42; bg = bg.map(c => c * (1 - dark));
      }
    }
    for (let j = 0; j < 3; j++) pix[k * 3 + j] = bg[j];
  }
  for (let y = 0; y < H / SS; y++) for (let x = 0; x < W / SS; x++) {
    const o = (y * (W / SS) + x) * 4;
    for (let j = 0; j < 3; j++) {
      let s = 0; for (let dy = 0; dy < SS; dy++) for (let dx = 0; dx < SS; dx++) s += pix[((y * SS + dy) * W + (x * SS + dx)) * 3 + j];
      out.data[o + j] = Math.round(s / (SS * SS) * 255);
    }
    out.data[o + 3] = 255;
  }
  fs.writeFileSync(`${OUT}_${name}.png`, PNG.sync.write(out));
}

const views = { hero: [0.72, 0.55], front: [1.75, 0.18], rear: [-2.3, 0.45], top: [0.72, 1.45], low: [-0.9, 0.08] };
const only = process.env.VIEWS ? process.env.VIEWS.split(',') : Object.keys(views);
for (const n of only) renderView(n, ...views[n]);
function finish() { chk.errors = errs; realConsole.log(JSON.stringify(chk, null, 1)); process.exit(0); }
finish();
