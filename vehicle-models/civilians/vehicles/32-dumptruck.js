// Mining haul truck: rigid-frame giant with a tipping ore body
registerVehicle({ id:'dumptruck', nation:'United States', name:'Mining Haul Truck', role:'Hauls ore from the pit to the refinery', build(K){
  const { THREE, root, mats, M, paint, add, box, extrude, plate, frustum, group } = K;
  const V = (x,y,z) => new THREE.Vector3(x,y,z), PI = Math.PI;
  const cyl = (a,b,h,s=10) => new THREE.CylinderGeometry(a,b,h,s);
  let seed = 11; const R = () => (seed = (seed*16807)%2147483647)/2147483647;
  // round bar between two points
  function tube(a, b, r, mat, parent=root, seg=6){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), m = add(cyl(r,r,d.length(),seg), mat, 0,0,0, parent);
    m.position.copy(A).addScaledVector(d,.5); m.quaternion.setFromUnitVectors(V(0,1,0), d.normalize()); return m;
  }
  // square bar between two points: h = thickness in the plane, w = across it
  function bar(a, b, h, w, mat, parent=root){
    const A = V(...a), B = V(...b), d = B.clone().sub(A), g = group(0,0,0,parent);
    g.position.copy(A).addScaledVector(d,.5);
    g.rotation.order = 'YZX'; g.rotation.y = Math.atan2(-d.z, d.x); g.rotation.z = Math.atan2(d.y, Math.hypot(d.x,d.z));
    return add(box(d.length(),h,w,.02), mat, 0,0,0, g);
  }
  const zc = (r1,r2,h,s,mat,x,y,z,p=root) => { const m = add(cyl(r1,r2,h,s), mat, x,y,z, p); m.rotation.x = PI/2; return m; };
  const xc = (r1,r2,h,s,mat,x,y,z,p=root) => { const m = add(cyl(r1,r2,h,s), mat, x,y,z, p); m.rotation.z = -PI/2; return m; };
  // tyre ring about the Z axis, profile listed from -z to +z
  function tyre(r, w, ri, seg, mat, z, p){
    const h = w/2, g = new THREE.LatheGeometry([[ri,-h*.8],[r*.86,-h],[r*.96,-h*.92],[r,-h*.7],[r,h*.7],[r*.96,h*.92],[r*.86,h],[ri,h*.8]].map(q=>new THREE.Vector2(q[0],q[1])), seg);
    g.rotateX(PI/2); return add(g, mat, 0,0,z, p);
  }
  const yel = paint(0xf2ae14), yelD = paint(0xc98a0c), dk = M(0x2b2d2e), stl = M(0x5b6062,{roughness:.7}), lt = M(0x9aa0a0,{roughness:.6}),
        rub = M(0x1d1d1e), lug = M(0x29292a), amber = M(0xff9a1c), rail = M(0xf6c84a), white = M(0xf1eee4), ore = paint(0x6d5846),
        rocks = [paint(0x7a6350), paint(0x5a483b), paint(0x8c7a68), paint(0x9c5f38)];
  const RW = 1.65, FX = 3.3, RX = -2.9;

  // ---------- wheels ----------
  let wn = 0;
  function wheel(x, z, s, w, face){
    const g = group(x, RW, z); g.name = 'wheel_' + (++wn);
    const r = RW - .07; tyre(r, w, .84, 32, rub, 0, g);
    for(let i=0;i<20;i++) for(const q of [-1,1]){
      const a = -PI/2 + (i + (q>0?0:.5))/20*2*PI, m = add(box(.23,.15,w*.5,.03), lug, Math.cos(a)*(r-.005), Math.sin(a)*(r-.005), q*w*.24, g);
      m.rotation.order = 'ZYX'; m.rotation.z = a - PI/2; m.rotation.y = q*.32;
    }
    zc(.87,.87,w*.72,24, yelD, 0,0,0, g);
    if(face){
      const f = s*w*.36;
      const ring = add(new THREE.TorusGeometry(.8,.075,5,24), yel, 0,0,f, g);
      zc(.5,.5,.24,16, yel, 0,0,f+s*.08, g); zc(.33,.33,.2,12, stl, 0,0,f+s*.22, g); zc(.12,.12,.08,8, yel, 0,0,f+s*.33, g);
      for(let i=0;i<14;i++){ const a = i/14*2*PI; zc(.045,.045,.1,6, stl, Math.cos(a)*.64, Math.sin(a)*.64, f+s*.03, g); }
      for(let i=0;i<6;i++){ const a = i/6*2*PI; zc(.035,.035,.08,6, dk, Math.cos(a)*.41, Math.sin(a)*.41, f+s*.21, g); }
    }
  }
  for(const s of [1,-1]) wheel(FX, s*2.55, s, 1.1, true);
  for(const s of [1,-1]){ wheel(RX, s*2.67, s, 1.0, true); wheel(RX, s*1.5, s, 1.0, false); }

  // ---------- frame, axles, suspension ----------
  for(const s of [1,-1]){
    extrude([[4.9,1.55],[4.9,2.2],[1.4,2.3],[-4.9,2.3],[-4.9,1.9],[-3.6,1.6],[1.2,1.5]], .3, yelD, s*.62);
    for(const x of [-4.2,-1.6,-.6,.4,1.4]) add(box(.1,.6,.1), dk, x, 1.92, s*.8);
    // front struts and steering arms
    add(cyl(.27,.27,1.0,12), yelD, FX,2.9,s*1.5); add(cyl(.18,.18,1.2,12), lt, FX,2.0,s*1.5); add(cyl(.32,.32,.12,12), dk, FX,2.45,s*1.5);
    zc(.42,.42,.8,14, dk, FX,RW,s*1.75); tube([FX-.55,1.5,s*1.75],[FX-.65,1.5,0], .07, lt);
    // rear struts
    tube([-4.6,2.2,s*.45],[-3.2,1.75,s*.45], .16, lt, root, 10); tube([-4.75,2.25,s*.45],[-4.0,2.0,s*.45], .22, yelD, root, 10);
  }
  zc(.3,.3,3.6,12, dk, FX,RW,0); zc(.42,.42,5.2,14, dk, RX,RW,0); add(new THREE.SphereGeometry(.72,12,8), yelD, RX,RW,0);
  xc(.17,.17,4.6,8, stl, -.4,RW,0);
  for(const x of [-4.75,-1.0,.9]) add(box(.4,.5,1.5), yelD, x, 2.02, 0);
  // rear light bar and tow eye
  add(box(.2,.5,1.7), yelD, -5.0,1.95,0); add(box(.12,.26,.5), dk, -5.12,1.72,0);
  for(const s of [1,-1]){ add(box(.08,.2,.32), mats.red, -5.12,2.05,s*.6); add(box(.08,.14,.14), amber, -5.12,2.05,s*.3); }

  // ---------- engine, radiator, bumper ----------
  add(box(2.6,1.5,2.0), dk, 2.8,2.7,0);
  for(const s of [1,-1]) for(let i=0;i<4;i++) add(box(.3,.3,.14), stl, 1.9+i*.42,3.0,s*1.03);
  add(box(1.0,2.0,3.3), yel, 4.6,2.5,0);
  add(box(.1,1.62,2.7), dk, 5.1,2.55,0);
  for(let i=0;i<15;i++) add(box(.09,1.56,.05), stl, 5.16,2.55,-1.26+i*.18);
  for(const y of [1.74,2.55,3.36]) add(box(.12,.09,2.8), yel, 5.18,y,0);
  for(const s of [1,-1]) add(box(.12,1.7,.12), yel, 5.18,2.55,s*1.38);
  add(box(.5,.72,4.7), yel, 5.08,1.14,0); add(box(.12,.2,4.72), mats.team, 5.32,1.3,0); add(box(.3,.16,4.3), dk, 5.1,.72,0);
  for(const s of [1,-1]){
    for(const k of [0,1]){ add(box(.1,.3,.34), dk, 5.35,1.3 + 0,s*(1.95-k*.42)); add(box(.06,.22,.26), mats.lamp, 5.41,1.3,s*(1.95-k*.42)); }
    add(box(.14,.2,.14), stl, 5.38,.95,s*.7);
  }

  // ---------- deck ----------
  const DY = 3.62;
  add(box(3.4,.2,6.3), yel, 3.62,DY-.1,0);
  add(box(3.2,.03,6.1), dk, 3.62,DY+.005,0);
  add(box(.08,.12,6.32), mats.team, 5.31,DY-.1,0);
  for(const s of [1,-1]){ add(box(3.4,.14,.1), yelD, 3.62,DY-.25,s*3.05); for(const x of [2.2,5.0]) bar([x,DY-.2,s*2.9],[x,2.75,s*1.0], .14,.16, yelD); }
  // deck railings (gap at the stair head)
  function railing(pts){
    for(let i=0;i<pts.length;i++){ const [x,z] = pts[i]; tube([x,DY-.05,z],[x,DY+1.0,z], .032, rail); if(i){ const [u,w] = pts[i-1]; for(const h of [1.0,.55]) tube([u,DY+h,w],[x,DY+h,z], .032, rail); } }
  }
  railing([[5.24,-1.5],[5.24,-.6],[5.24,.3],[5.24,1.2],[5.24,2.1],[5.24,3.05],[4.2,3.05],[3.2,3.05],[2.1,3.05]]);
  railing([[5.24,-2.4],[5.24,-3.07],[4.75,-3.07]]);
  // headlights under the deck lip
  for(const s of [1,-1]) for(const k of [0,1]){ add(box(.14,.3,.36), dk, 5.3,DY-.38,s*(2.75-k*.44)); add(box(.06,.22,.28), mats.lamp, 5.38,DY-.38,s*(2.75-k*.44)); }

  // ---------- stairs across the nose up to the cab ----------
  const st = group(); st.name = 'stairs';
  const s0 = [.5,2.45], s1 = [DY-.04,-1.5], sx = [5.52,6.08];
  for(const x of sx){
    bar([x,s0[0],s0[1]],[x,s1[0],s1[1]], .2,.05, yel, st);
    bar([x,s0[0]+.95,s0[1]],[x,s1[0]+.95,s1[1]], .06,.06, rail, st); bar([x,s0[0]+.52,s0[1]],[x,s1[0]+.52,s1[1]], .045,.045, rail, st);
    for(let i=0;i<=5;i++){ const t=i/5, y=s0[0]+(s1[0]-s0[0])*t, z=s0[1]+(s1[1]-s0[1])*t; tube([x,y,z],[x,y+.95,z], .03, rail, st); }
  }
  for(let i=0;i<13;i++){ const t=i/12; add(box(.56,.05,.28,.02), lt, 5.8,s0[0]+(s1[0]-s0[0])*t+.02,s0[1]+(s1[1]-s0[1])*t, st); }
  add(box(.84,.12,.95), yel, 5.72,DY-.08,-1.95, st); add(box(.76,.03,.88), lt, 5.72,DY-.01,-1.95, st);
  for(const [x,z] of [[6.08,-1.5],[6.08,-2.4],[5.4,-2.4]]) tube([x,DY-.1,z],[x,DY+1.0,z], .032, rail, st);
  for(const h of [1.0,.55]){ tube([6.08,DY+h,-1.5],[6.08,DY+h,-2.4], .032, rail, st); tube([6.08,DY+h,-2.4],[5.24,DY+h,-2.4], .032, rail, st); }
  for(const [y,z] of [[1.02,1.75],[1.3,1.4]]) add(box(.4,.1,.1), dk, 5.42,y,z, st);
  tube([5.0,2.9,-1.45],[5.8,3.5,-1.75], .06, yelD, st);

  // ---------- cab (driver's side, left) ----------
  const cab = group(3.72,DY,-2.0); cab.name = 'cab';
  add(box(2.0,.95,1.9), yel, 0,.47,0, cab);
  add(box(1.86,.95,1.76), mats.glass, 0,1.35,0, cab);
  for(const x of [-.94,.94]) for(const z of [-.89,.89]) add(box(.13,1.0,.13), yel, x,1.36,z, cab);
  for(const z of [-.9,.9]) add(box(.1,1.0,.1), yel, -.1,1.36,z, cab);
  add(box(2.3,.16,2.1), yel, .05,1.9,0, cab); add(box(1.9,.05,1.7), mats.team, .02,1.99,0, cab);
  add(box(.7,.2,.8), white, -.4,2.08,0, cab); for(let i=0;i<4;i++) add(box(.05,.05,.7), dk, -.62+i*.15,2.18,0, cab);
  for(const z of [-.96,.96]){ add(box(.86,.82,.05), yelD, .42,.5,z, cab); add(box(.2,.06,.06), dk, .12,.72,z*1.03, cab); add(box(.5,.24,.05), mats.team, .48,.42,z*1.03, cab); }
  for(const z of [-.4,.4]) { const w = add(box(.04,.7,.04), dk, .95,1.3,z, cab); w.rotation.x = .5; }
  add(box(.06,.4,1.3), dk, .99,.52,0, cab);
  for(let i=0;i<5;i++) add(box(.05,.04,1.24), stl, 1.02,.38+i*.075,0, cab);
  // mirrors on long arms
  for(const [z,o] of [[-3.0,-.32],[2.95,.2]]){ tube([5.2,DY+.9,z],[5.35,DY+1.25,z+o*.6], .03, dk); add(box(.09,.62,.34), dk, 5.35,DY+1.4,z+o*.6); add(box(.03,.52,.26), lt, 5.3,DY+1.4,z+o*.6); }

  // ---------- deck machinery (right side) ----------
  add(box(1.5,1.35,1.9), yel, 3.0,DY+.67,1.85); add(box(1.4,.08,1.8), yelD, 3.0,DY+1.38,1.85);
  for(let i=0;i<8;i++) add(box(1.1,.06,.06), dk, 3.0,DY+.3+i*.12,2.82);
  for(let i=0;i<8;i++) add(box(.06,.06,1.5), dk, 3.77,DY+.3+i*.12,1.85);
  for(const z of [.45,1.25,2.05]){ // air cleaners
    xc(.33,.33,.6,14, white, 4.45,DY+.55,z+.2); xc(.36,.36,.1,14, dk, 4.78,DY+.55,z+.2); xc(.12,.12,.06,8, stl, 4.85,DY+.55,z+.2); add(box(.4,.26,.3), dk, 4.45,DY+.13,z+.2); }
  for(const z of [-.55,-.1]){ add(cyl(.13,.13,1.5,10), stl, 2.35,DY+.75,z); add(cyl(.17,.17,.7,10), dk, 2.35,DY+.6,z); add(cyl(.1,.1,.08,8), dk, 2.35,DY+1.52,z); }
  add(cyl(.1,.1,.1,8), dk, 5.0,DY+.05,-.3); add(cyl(.1,.12,.22,8), amber, 5.0,DY+.2,-.3);

  // ---------- tanks between the axles ----------
  xc(.62,.62,1.9,18, yel, .2,1.95,2.2); for(const x of [-.45,.85]) xc(.65,.65,.12,18, dk, x,1.95,2.2);
  for(const x of [-.77,1.17]) xc(.45,.45,.06,14, yelD, x,1.95,2.2);
  add(cyl(.1,.1,.16,8), stl, .2,2.6,2.2); for(const x of [-.45,.85]) add(box(.16,.3,1.3), dk, x,1.95,1.2);
  add(box(1.7,1.15,.95), yel, .2,1.95,-2.2); add(box(1.4,.08,.7), yelD, .2,2.56,-2.2); for(const x of [-.45,.85]) add(box(.16,.3,1.3), dk, x,1.95,-1.2);
  for(let i=0;i<3;i++) add(box(.42,.8,.06), yelD, -.35+i*.55,1.95,-2.69);
  for(const x of [-.1,.35]) add(cyl(.09,.09,.16,8), stl, x,2.64,-2.2);

  // ---------- bed: pivots at the rear hinge ----------
  const HX = -4.6, HY = 2.55;
  const bed = group(HX,HY,0); bed.name = 'bed';
  const B = group(-HX,-HY,0,bed);          // model coordinates inside the bed
  const fy = x => 2.9 + .18*(1.6-x), ty = x => 5.35 + .111*(x+5.6);
  zc(.2,.2,1.75,12, stl, HX,HY,0); // hinge pin (stays on the frame)
  for(const s of [1,-1]) add(box(.5,.5,.16), yelD, HX,HY-.2,s*.62);
  // floor and long beams
  extrude([[1.65,fy(1.65)-.2],[1.65,fy(1.65)],[-6.3,fy(-6.3)],[-6.3,fy(-6.3)-.16]], 6.0, yel, 0, B, .03);
  for(const s of [1,-1]) extrude([[1.5,2.32],[1.5,fy(1.5)-.1],[-5.6,fy(-5.6)-.1],[-5.0,3.3],[-4.85,2.42],[-4.3,2.34]], .2, yelD, s*.55, B);
  for(let i=0;i<8;i++){ const x = 1.2 - i*.98; if(x < -6) break; const m = add(box(.2,.22,5.96), yelD, x,fy(x)-.24,0, B); m.rotation.z = -.178; }
  // side walls
  for(const s of [1,-1]){
    extrude([[1.65,fy(1.65)-.1],[-6.35,fy(-6.35)-.1],[-6.35,fy(-6.35)+.55],[-5.6,ty(-5.6)],[1.65,ty(1.65)]], .16, yel, s*2.98, B, .03);
    bar([1.7,ty(1.7)+.02,s*3.02],[-5.65,ty(-5.65)+.02,s*3.02], .2,.3, yel, B);
    bar([-5.6,ty(-5.6),s*3.02],[-6.38,fy(-6.38)+.52,s*3.02], .2,.3, yel, B);
    bar([1.6,fy(1.6),s*3.08],[-6.3,fy(-6.3),s*3.08], .22,.16, yel, B);
    for(let i=0;i<8;i++){ const x = 1.45 - i*.98; const a = fy(x), b = ty(x)-.02; add(box(.2,b-a,.2), yelD, x,(a+b)/2,s*3.12, B); }
    // team band between the ribs, following the top rail
    for(let i=0;i<7;i++){ const x1 = 1.45-i*.98-.12, x2 = x1-.74, t = x=>ty(x)-.2, b = x=>ty(x)-.95;
      extrude([[x1,b(x1)],[x1,t(x1)],[x2,t(x2)],[x2,b(x2)]].map(q=>q), .07, mats.team, s*3.075, B, .015); }
    // body guide / rock ejector between the dual tyres
    tube([-1.4,fy(-1.4)-.2,s*2.08],[-1.05,2.3,s*2.08], .05, dk, B);
  }
  // front wall and canopy over the cab
  add(box(.2,3.35,6.1), yel, 1.7,4.55,0, B);
  for(let i=0;i<7;i++) if(Math.abs(i-3)>0) add(box(.16,2.6,.18), yelD, 1.85,4.85,-2.7+i*.9, B);
  extrude([[1.6,6.12],[1.6,6.32],[5.6,6.52],[5.6,6.34]], 6.1, yel, 0, B, .03);
  for(const s of [1,-1]) bar([1.6,6.36,s*3.02],[5.6,6.56,s*3.02], .3,.14, yel, B);
  add(box(.16,.36,6.16), yel, 5.62,6.5,0, B); add(box(.06,.22,5.7), mats.team, 5.71,6.5,0, B);
  extrude([[2.1,6.33],[2.1,6.40],[5.3,6.56],[5.3,6.49]], 3.4, mats.team, 0, B, .015);
  for(const z of [-2.75,-1.85,1.85,2.75]) bar([1.7,6.36,z],[5.55,6.55,z], .13,.12, yelD, B);
  for(const z of [-2.6,-.9,.9,2.6]) extrude([[1.75,5.5],[1.75,6.2],[3.6,6.28],[3.6,6.16]], .12, yelD, z, B, .02);
  // tail lip
  add(box(.16,.24,6.1), mats.team, -6.36,fy(-6.36)-.08,0, B);
  // unit number on the bed sides
  const SEG = {2:'abged',7:'abc',4:'fgbc'};
  const box7 = (ch, w, h, t, put) => { const L = {a:[0,h/2,1],d:[0,-h/2,1],g:[0,0,1],b:[w/2,h/4,0],c:[w/2,-h/4,0],e:[-w/2,-h/4,0],f:[-w/2,h/4,0]}; for(const k of SEG[ch]){ const [u,v,hz] = L[k]; put(u,v,hz?w+t:t,hz?t:h/2+t); } };
  [...'27'].forEach((c,i) => box7(c,.42,.74,.13,(u,v,w,h)=>{ // one digit per bay, reading left to right on each side
    add(box(w,h,.06,.01), dk, (i?-.02:-1.0)+u,4.1+v,3.08, B); add(box(w,h,.06,.01), dk, (i?-1.0:-.02)-u,4.1+v,-3.08, B); }));

  // hoist rams
  for(const s of [1,-1]){ tube([1.15,1.75,s*1.05],[.2,2.75,s*1.05], .17, yelD, root, 10); tube([.2,2.75,s*1.05],[-.15,3.1,s*1.05], .1, lt, root, 10); add(box(.3,.3,.5), dk, 1.15,1.75,s*.95); add(box(.3,.24,.3), dk, -.15,3.05,s*1.05, B); }

  // ---------- ore ----------
  const load = group(0,0,0,B); load.name = 'load';
  const hAt = (x,z) => {
    const u = Math.max(0, 1-Math.pow(Math.abs(z)/2.9,1.8)), c = Math.max(0, 1-Math.pow((x+1.5)/3.6,2));
    let y = ty(x)-.18 + 1.2*u*(.25+.75*c); let t = Math.min(1, Math.max(0,(x+6.15)/2.1)); t = t*(2-t);
    return fy(x)+.03 + (y-fy(x)-.03)*t;
  };
  { const nx = 20, nz = 14, P = [], q = [];
    for(let i=0;i<=nx;i++){ q.push([]); for(let j=0;j<=nz;j++){ const x = 1.6 - i/nx*7.72, z = -2.9 + j/nz*5.8, e = (i&&i<nx&&j&&j<nz)?1:0; q[i].push([x+e*(R()-.5)*.2, hAt(x,z)+e*(R()-.5)*.24, z+e*(R()-.5)*.2]); } }
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=q[i][j],b=q[i+1][j],c=q[i+1][j+1],d=q[i][j+1]; P.push(...a,...c,...b,...a,...d,...c); }
    // orient upwards
    for(let i=0;i<P.length;i+=9){ const ux=P[i+3]-P[i],uz=P[i+5]-P[i+2],vx=P[i+6]-P[i],vz=P[i+8]-P[i+2]; if(uz*vx-ux*vz<0) for(let k=0;k<3;k++){ const t=P[i+3+k]; P[i+3+k]=P[i+6+k]; P[i+6+k]=t; } }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); add(g, ore, 0,0,0, load);
  }
  for(let i=0;i<190;i++){ const x = 1.3-R()*7.0, z = (R()-.5)*5.3, r = .1+R()*R()*.36;
    const m = add(new THREE.DodecahedronGeometry(r,0), rocks[R()<.12?3:Math.floor(R()*3)], x,hAt(x,z)+r*.15,z, load); m.rotation.set(R()*6,R()*6,R()*6); m.scale.y = .8; }
}});
