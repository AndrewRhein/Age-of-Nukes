// One-way FPV quadcopter (China): 10-inch carbon X-frame, battery on top, tilted camera, video and control aerials,
// shaped-charge anti-tank warhead slung lengthwise underneath. About 0.5 m wide. Nose +X, standing on wire legs.
registerVehicle({ id:'cn-fpv', name:'FPV Attack Drone', nation:'China', role:'One-way quadcopter with an anti-tank warhead', build(K){
  const {THREE, add, box, cyl, extrude, plate, group, paint, M, mats} = K;
  const team = mats.team, V3 = THREE.Vector3, PI = Math.PI, S = {flatShading:false}, V = (x,y,z) => new V3(x,y,z);
  const carbon = M(0x2b2d2f, {roughness:0.5}), carbonE = M(0x3b3e40, {roughness:0.6}), black = M(0x191a1b, S), grey = M(0x6d7174, S), alu = M(0x9a9ea0, {roughness:0.4, metalness:0.35, flatShading:false});
  const copper = M(0x8d5a35, S), steel = M(0x7f8486, {roughness:0.4, metalness:0.3, flatShading:false}), pcb = M(0x24402f), chip = M(0x141516), propM = M(0x35383a, {roughness:0.45, flatShading:false});
  const wrap = M(0x3c4147, S), label = M(0xb9b6a8), olive = paint(0x59613f, S), oliveD = paint(0x474e33, S), brass = mats.brass, lens = M(0x1a2430, {roughness:0.12, flatShading:false});
  const red = M(0x8e2c22, S), yellow = M(0xb9962c, S), white = M(0xc6c5bd, S), tape = M(0x2f3130, S);
  function rod(a, b, r, mat, parent, seg=8, r2){ const d = b.clone().sub(a), m = add(cyl(r2 === undefined ? r : r2, r, d.length(), seg), mat, 0, 0, 0, parent); m.position.copy(a).addScaledVector(d, 0.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m; }
  const wire = (pts, r, mat, n=18) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), n, r, 6), mat);
  const latheX = (pts, mat, y, seg=24) => { const m = add(new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(Math.max(p[1], 0.0002), p[0])), seg), mat, 0, y, 0); m.rotation.z = -PI/2; return m; };
  const screw = (x, y, z, r=0.0028) => { add(cyl(r, r, 0.0026, 10), alu, x, y, z); add(cyl(r*0.5, r*0.5, 0.0006, 6), black, x, y + 0.0014, z); };

  const MX = 0.142, MZ = 0.142, FY = 0.150, PY = 0.180;            // motor centres, underside of the frame
  // ---------- carbon frame: two centre plates and four arms ----------
  const body = k => [[0.098,0.018],[0.080,0.030],[0.030,0.034],[-0.055,0.034],[-0.098,0.028],[-0.104,0.016],[-0.104,-0.016],[-0.098,-0.028],[-0.055,-0.034],[0.030,-0.034],[0.080,-0.030],[0.098,-0.018]].map(([x,z]) => [x*k, z*k]);
  plate(body(1), FY - 0.003, FY, carbon, K.root, 0.0005).name = 'frame'; plate(body(0.98), FY + 0.006, FY + 0.0085, carbon, K.root, 0.0005);
  plate(body(0.96), FY + 0.036, FY + 0.0385, carbon, K.root, 0.0005).name = 'top plate';
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    const G = group(0, 0, 0); G.rotation.y = -Math.atan2(sz*MZ, sx*MX); const L = Math.hypot(MX, MZ);
    plate([[0.010,-0.013],[0.050,-0.011],[L-0.030,-0.0085],[L-0.014,-0.0165],[L+0.006,-0.0170],[L+0.017,-0.008],[L+0.017,0.008],[L+0.006,0.0170],[L-0.014,0.0165],[L-0.030,0.0085],[0.050,0.011],[0.010,0.013]], FY, FY + 0.006, carbon, G, 0.0005).name = 'arm';
    add(box(0.070, 0.0022, 0.0085, 0.001), carbonE, 0.120, FY + 0.0072, 0, G);                                             // cable cover
    for(let i=0;i<3;i++) add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V(0.045, FY + 0.012, (i-1)*0.003), V(0.080, FY + 0.0085, (i-1)*0.0032), V(0.158, FY + 0.0088, (i-1)*0.0032), V(L-0.014, FY + 0.010, (i-1)*0.0032)]), 12, 0.0013, 5), [red, black, yellow][i], 0, 0, 0, G);
    add(box(0.010, 0.0065, 0.019, 0.001), tape, 0.092, FY + 0.0055, 0, G); add(box(0.010, 0.0065, 0.018, 0.001), tape, 0.150, FY + 0.0055, 0, G);
    // wire landing leg with a rubber foot
    rod(V(0.128, FY + 0.001, 0), V(0.146, 0.007, 0), 0.0024, steel, G); add(cyl(0.0048, 0.0055, 0.012, 10), black, 0.1465, 0.006, 0, G); add(cyl(0.006, 0.006, 0.008, 10), black, 0.1285, FY - 0.003, 0, G);
    // ---- motor ----
    const x = sx*MX, z = sz*MZ;
    add(cyl(0.0165, 0.0170, 0.004, 20), black, x, FY + 0.008, z); add(cyl(0.0125, 0.0125, 0.012, 18), copper, x, FY + 0.014, z);
    for(let k=0;k<9;k++){ const a = k/9*2*PI; add(box(0.003, 0.010, 0.005, 0.0005), copper, x + Math.cos(a)*0.0125, FY + 0.014, z + Math.sin(a)*0.0125).rotation.y = -a; }
    for(let k=0;k<4;k++){ const a = k*PI/2 + PI/4; add(cyl(0.0018, 0.0018, 0.002, 6), alu, x + Math.cos(a)*0.0095, FY - 0.0006, z + Math.sin(a)*0.0095); }
    // ---- turning part: bell, hub, two-blade propeller, nut; origin on the motor axis ----
    const P = group(x, PY, z); P.name = 'propeller' + sx + '_' + sz; P.userData.part = 'blade' + sx + '_' + sz;
    add(cyl(0.0172, 0.0172, 0.010, 24), black, 0, -0.0085, 0, P); add(cyl(0.0125, 0.0172, 0.0035, 24), grey, 0, -0.0018, 0, P);
    for(let k=0;k<6;k++){ const a = k*PI/3; add(box(0.0075, 0.0012, 0.0022, 0.0003), black, Math.cos(a)*0.0105, 0.0004, Math.sin(a)*0.0105, P).rotation.y = -a; }
    add(cyl(0.0082, 0.0090, 0.0085, 16), propM, 0, 0.0040, 0, P); add(cyl(0.0042, 0.0046, 0.0055, 6), alu, 0, 0.0105, 0, P); add(cyl(0.0024, 0.0024, 0.010, 10), steel, 0, 0.0115, 0, P);
    const dir = sx*sz, RS = [[0.005,0.011,0.55],[0.022,0.019,0.46],[0.045,0.0225,0.34],[0.075,0.0195,0.24],[0.105,0.0150,0.18],[0.122,0.0095,0.15],[0.1265,0.0035,0.14]];
    for(const q of [0, PI]){
      const pos = [], F = [[-0.5,0],[-0.2,0.075],[0.15,0.07],[0.5,0],[0.15,-0.02],[-0.2,-0.015]], ring = RS.map(([r, c, be]) => F.map(([u, v]) => { const a = (u - 0.05)*c, b = v*c + 0.0008*Math.sign(v); return V(r, 0.0045 + b*Math.cos(be) - a*Math.sin(be), dir*(a*Math.cos(be) + b*Math.sin(be))); }));
      const tri = (a, b, c, up) => { const n = b.clone().sub(a).cross(c.clone().sub(a)); if(n.dot(up) < 0) [b, c] = [c, b]; for(const p of [a, b, c]) pos.push(p.x, p.y, p.z); };
      for(let i=0;i<RS.length-1;i++) for(let j=0;j<F.length;j++){ const k = (j+1)%F.length, up = V(0, F[j][1] + F[k][1], 0).add(V(0, 0, dir*(F[j][0] + F[k][0])*0.02)); tri(ring[i][j], ring[i+1][j], ring[i+1][k], up); tri(ring[i][j], ring[i+1][k], ring[i][k], up); }
      const e = ring[RS.length-1]; for(let j=1;j<F.length-1;j++) tri(e[0], e[j], e[j+1], V(1,0,0));
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2), 2)); g.computeVertexNormals();
      const h = group(0, 0, 0, P); h.rotation.y = q + 0.5*sx + 0.9*sz; add(g, propM, 0, 0, 0, h).name = 'blade';
    }
  }
  for(const [x, z] of [[0.075,0.021],[0.075,-0.021],[0.015,0.027],[0.015,-0.027],[-0.045,0.027],[-0.045,-0.027],[-0.092,0.019],[-0.092,-0.019]]){
    add(cyl(0.0028, 0.0028, 0.0275, 8), alu, x, FY + 0.0222, z); screw(x, FY + 0.0395, z); add(cyl(0.0028, 0.0028, 0.002, 8), alu, x, FY - 0.0037, z); }

  // ---------- electronics between the plates ----------
  for(const [y, m] of [[0.0125, pcb], [0.0205, pcb]]){ add(box(0.042, 0.0016, 0.042, 0.0004), m, -0.012, FY + y, 0); for(const [a, b, w] of [[-0.022,0,0.011],[-0.006,0.010,0.007],[0.0,-0.010,0.008],[-0.018,-0.013,0.006],[-0.021,0.014,0.006]]) add(box(w, 0.002, w, 0.0004), chip, a, FY + y + 0.0017, b); }
  for(const q of [-1,1]) for(const r of [-1,1]) add(cyl(0.0021, 0.0021, 0.020, 8), alu, -0.012 + q*0.0165, FY + 0.0165, r*0.0165);
  for(let i=0;i<8;i++) add(box(0.003, 0.0012, 0.0045, 0.0002), alu, -0.027 + i*0.0042, FY + 0.0135, i%2 ? 0.0205 : -0.0205);
  add(box(0.036, 0.014, 0.034, 0.001), grey, -0.068, FY + 0.0155, 0).name = 'video transmitter'; for(let i=0;i<6;i++) add(box(0.030, 0.004, 0.0014, 0.0003), alu, -0.068, FY + 0.0243, -0.013 + i*0.0052);
  add(cyl(0.0062, 0.0062, 0.018, 14), black, 0.036, FY + 0.016, 0.017).rotation.z = PI/2; add(cyl(0.0063, 0.0063, 0.003, 14), white, 0.043, FY + 0.016, 0.017).rotation.z = PI/2;   // capacitor

  // ---------- tilted camera between two carbon cheeks ----------
  for(const q of [-1,1]) extrude([[0.070, FY + 0.002],[0.106, FY + 0.004],[0.114, FY + 0.018],[0.108, FY + 0.036],[0.088, FY + 0.040],[0.070, FY + 0.038]], 0.002, carbon, q*0.0145, K.root, 0.0003);
  { const C = group(0.098, FY + 0.021, 0); C.rotation.z = 0.42; add(box(0.020, 0.022, 0.0235, 0.002), black, 0, 0, 0, C).name = 'camera'; add(box(0.004, 0.0225, 0.024, 0.001), red, -0.006, 0, 0, C);
    for(const [r, h, x, m] of [[0.0092,0.007,0.0125,black],[0.0080,0.008,0.0185,grey],[0.0092,0.003,0.0225,black],[0.0070,0.001,0.0243,lens]]) add(cyl(r, r, h, 18), m, x, 0, 0, C).rotation.z = -PI/2; }
  for(const q of [-1,1]){ const s = add(cyl(0.003, 0.003, 0.0025, 10), alu, 0.098, FY + 0.021, q*0.0163); s.rotation.x = PI/2; }

  // ---------- battery on top with a team-colour strap, plug and leads ----------
  const by = FY + 0.0385; add(box(0.134, 0.004, 0.044, 0.001), tape, -0.010, by + 0.002, 0);
  const cell = box(0.128, 0.0125, 0.046, 0.003); for(let i=0;i<3;i++) add(cell, wrap, -0.010, by + 0.0105 + i*0.0128, 0).name = 'battery';
  add(box(0.0035, 0.037, 0.0455, 0.001), black, 0.0545, by + 0.0233, 0); add(box(0.0035, 0.037, 0.0455, 0.001), black, -0.0745, by + 0.0233, 0); for(const q of [-1,1]) add(box(0.060, 0.022, 0.0008, 0.0002), label, -0.012, by + 0.0233, q*0.0234);
  for(const [x, m, w] of [[0.030, team, 0.020], [-0.050, tape, 0.014]]){ add(box(w, 0.0016, 0.0495, 0.0004), m, x, by + 0.0434, 0); for(const q of [-1,1]) add(box(w, 0.048, 0.0016, 0.0004), m, x, by + 0.0198, q*0.0246); add(box(w + 0.004, 0.003, 0.010, 0.0006), black, x, by + 0.0450, 0.012); }
  for(const [q, m] of [[-1, red], [1, black]]) wire([V(-0.074, by + 0.030, q*0.006), V(-0.098, by + 0.034, q*0.007), V(-0.112, by + 0.010, q*0.006), V(-0.100, FY + 0.022, q*0.006), V(-0.080, FY + 0.018, q*0.006)], 0.0024, m);
  add(box(0.018, 0.010, 0.018, 0.001), yellow, -0.1105, by + 0.008, 0).name = 'power plug'; wire([V(-0.074, by + 0.018, 0.015), V(-0.090, by + 0.016, 0.021), V(-0.094, by + 0.002, 0.024), V(-0.080, FY + 0.036, 0.026)], 0.0014, white);

  // ---------- aerials: video stalk with a round cap, control-link dipole ----------
  rod(V(-0.092, FY + 0.018, -0.010), V(-0.132, by + 0.062, -0.018), 0.0020, black, K.root); { const e = V(-0.132, by + 0.062, -0.018), d = V(-0.040, 0.0825, -0.008).normalize(), c = add(cyl(0.0095, 0.0105, 0.013, 18), black, e.x, e.y, e.z); c.quaternion.setFromUnitVectors(V(0,1,0), d); const t = add(cyl(0.006, 0.0095, 0.003, 18), grey, e.x + d.x*0.008, e.y + d.y*0.008, e.z + d.z*0.008); t.quaternion.copy(c.quaternion); }
  rod(V(-0.096, FY + 0.012, 0.014), V(-0.152, FY + 0.036, 0.006), 0.0016, black, K.root); rod(V(-0.152, FY - 0.004, 0.006), V(-0.152, FY + 0.076, 0.006), 0.0015, white, K.root); add(box(0.008, 0.012, 0.007, 0.001), black, -0.152, FY + 0.036, 0.006);
  add(box(0.018, 0.006, 0.018, 0.001), grey, -0.092, by + 0.004, 0); add(box(0.014, 0.0025, 0.014, 0.0004), label, -0.092, by + 0.008, 0);                               // satnav puck

  // ---------- shaped-charge warhead slung under the frame ----------
  const wy = FY - 0.062;
  latheX([[-0.176,0],[-0.176,0.0165],[-0.170,0.0195],[-0.120,0.0200],[-0.112,0.0205],[-0.086,0.030],[-0.050,0.0425],[-0.040,0.0445],[0.030,0.0445],[0.036,0.0440]], olive, wy, 28).name = 'warhead body';
  latheX([[0.030,0.040],[0.031,0.0450],[0.040,0.0450],[0.0415,0.0430],[0.100,0.0290],[0.150,0.0165],[0.156,0.0150],[0.1565,0]], oliveD, wy, 28).name = 'warhead cone';
  latheX([[0.150,0.010],[0.152,0.0165],[0.166,0.0160],[0.170,0.0125],[0.188,0.0115],[0.194,0.0085],[0.1955,0]], brass, wy, 20).name = 'impact fuze'; for(const x of [0.175, 0.180, 0.185]) latheX([[x-0.0008,0.010],[x-0.0006,0.0123],[x+0.0006,0.0123],[x+0.0008,0.010]], steel, wy, 20);
  for(const [x, r] of [[-0.036,0.0452],[0.024,0.0452],[-0.128,0.0206]]) latheX([[x-0.003,r-0.004],[x-0.0025,r],[x+0.0025,r],[x+0.003,r-0.004]], oliveD, wy, 28);
  latheX([[-0.012,0.0435],[-0.0115,0.0452],[0.0015,0.0452],[0.002,0.0435]], team, wy, 28).name = 'team band'; latheX([[-0.184,0],[-0.184,0.012],[-0.174,0.013],[-0.172,0.010]], black, wy, 18); add(cyl(0.004, 0.004, 0.010, 10), steel, -0.187, wy, 0).rotation.z = PI/2;
  // cradles and tie straps up to the frame
  for(const [x, r] of [[0.012,0.0458],[-0.058,0.0402]]){ add(new THREE.TorusGeometry(r, 0.0017, 6, 32).scale(1, 1, 3.4).rotateY(PI/2), tape, x, wy, 0); add(box(0.022, 0.0595 - r + 0.006, 0.030, 0.002), black, x, wy + r + (0.0595 - r)/2 - 0.001, 0); add(box(0.026, 0.004, 0.046, 0.001), black, x, FY - 0.0045, 0); add(box(0.010, 0.006, 0.008, 0.001), black, x, wy - 0.012, r*0.965); }
  // firing leads from the fuze box to nose and base
  add(box(0.034, 0.013, 0.024, 0.0015), grey, -0.092, FY - 0.0092, 0).name = 'arming box'; add(cyl(0.0025, 0.0025, 0.003, 8), red, -0.084, FY - 0.0092, 0.0128).rotation.x = PI/2; add(box(0.010, 0.004, 0.002, 0.0004), black, -0.100, FY - 0.0092, 0.0125);
  for(const q of [0, 1]) wire([V(-0.076, FY - 0.010, -0.008 + q*0.003), V(-0.030, FY - 0.016, -0.030 + q*0.002), V(0.040, wy + 0.030, -0.034 + q*0.0024), V(0.100, wy + 0.022, -0.021 + q*0.0024), V(0.158, wy + 0.0145, -0.006 + q*0.0024)], 0.0011, q ? white : red, 26);
  for(const q of [0, 1]) wire([V(-0.108, FY - 0.010, q*0.003), V(-0.136, FY - 0.020, q*0.003), V(-0.178, wy + 0.030, q*0.003), V(-0.182, wy + 0.008, q*0.003)], 0.0011, q ? black : yellow);
}});
