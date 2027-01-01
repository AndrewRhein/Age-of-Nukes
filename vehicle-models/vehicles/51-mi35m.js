// Mil Mi-35M "Hind-E" — modernised export Mi-24 assault / attack helicopter (Russia)
// Units metres. +X nose, +Y up, +Z starboard. Parked on fixed tricycle gear, rotors static.
registerVehicle({ id:'mi35m', name:'Mil Mi-35M', nation:'Russia', role:'Assault and attack helicopter', build(K){
  const {THREE, add, box, cyl, group, extrude, plate, paint, camo, M, mats} = K;
  const team = mats.team;
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z);
  const SM = {flatShading:false};

  // ---------------- materials ----------------
  const skin   = camo(['#566039','#76663f','#353628'], {scale:0.55, seed:11, flatShading:false});
  const skinF  = camo(['#566039','#76663f','#353628'], {scale:0.55, seed:11});
  const green  = paint(0x566039, SM);
  const greenF = paint(0x566039);
  const greenD = paint(0x434b2c);
  const brown  = paint(0x76663f);
  const belly  = paint(0x8c9a92, SM);
  const metal  = M(0x55585a, {roughness:0.55, metalness:0.3});
  const metalS = M(0x55585a, {roughness:0.55, metalness:0.3, flatShading:false});
  const burnt  = M(0x3b3430, {roughness:0.6, metalness:0.3});
  const soot   = M(0x1d1c1b);
  const steel  = mats.steel, dark = mats.dark, rubber = mats.rubber;
  const glass  = M(0x2a5a72, {roughness:0.25, metalness:0.1});
  const frame  = paint(0x4a5232);
  const seam   = M(0x2b2f22);
  const bladeM = M(0x3a3d36, {roughness:0.8, flatShading:false});
  const bladeF = M(0x3a3d36, {roughness:0.8});
  const white  = M(0xe8e6dc);
  const yellow = M(0xd8b02a);
  const lens   = M(0x6a2a1a, {roughness:0.2});
  const podM   = paint(0x5e6448, SM);
  const podF   = paint(0x5e6448);
  const tubeM  = paint(0x6b6f55, SM);

  // ---------------- generic geometry tools ----------------
  // loft through closed rings of Vector3 (same point count). Outward winding fixed per triangle.
  function loftGeo(rings, capA=true, capB=true){
    const R = rings.length, N = rings[0].length, pos = [], idx = [];
    const cen = rings.map(r => { const c = V3(0,0,0); r.forEach(p => c.add(p)); return c.multiplyScalar(1/N); });
    rings.forEach(r => r.forEach(p => pos.push(p.x,p.y,p.z)));
    const P = i => V3(pos[i*3],pos[i*3+1],pos[i*3+2]);
    const tri = (a,b,c,ref) => {
      const A=P(a),B=P(b),C=P(c);
      const n = B.clone().sub(A).cross(C.clone().sub(A));
      const m = A.clone().add(B).add(C).multiplyScalar(1/3).sub(ref);
      if(n.dot(m) < 0) idx.push(a,c,b); else idx.push(a,b,c);
    };
    for(let i=0;i<R-1;i++){
      const ref = cen[i].clone().add(cen[i+1]).multiplyScalar(0.5);
      for(let j=0;j<N;j++){
        const a=i*N+j, b=i*N+(j+1)%N, c=(i+1)*N+(j+1)%N, d=(i+1)*N+j;
        tri(a,b,c,ref); tri(a,c,d,ref);
      }
    }
    const cap = (ri, away) => {
      const base = pos.length/3, c = cen[ri];
      rings[ri].forEach(p => pos.push(p.x,p.y,p.z)); pos.push(c.x,c.y,c.z);
      const ci = base+N, dir = c.clone().sub(cen[away]);
      for(let j=0;j<N;j++){
        const a=base+j, b=base+(j+1)%N;
        const A=P(a),B=P(b),C=P(ci);
        const n = B.clone().sub(A).cross(C.clone().sub(A));
        if(n.dot(dir) < 0) idx.push(a,ci,b); else idx.push(a,b,ci);
      }
    };
    if(capA && R>1) cap(0,1);
    if(capB && R>1) cap(R-1,R-2);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
    const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.35+pos[i+2]*0.25, pos[i+1]*0.35+pos[i+2]*0.25);
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
    g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  const loft = (rings, mat, parent, capA=true, capB=true) => add(loftGeo(rings,capA,capB), mat, 0,0,0, parent);
  const spow = (v,e) => Math.sign(v)*Math.pow(Math.abs(v), e);
  function seRing(x, cy, cz, w, ht, hb, nt, nb, N=32){
    const r = [];
    for(let k=0;k<N;k++){
      const th = k/N*Math.PI*2, s = Math.sin(th), c = Math.cos(th);
      const n = c >= 0 ? nt : nb;
      r.push(V3(x, cy + (c>=0?ht:hb)*spow(c,2/n), cz + w*spow(s,2/n)));
    }
    return r;
  }
  // monotone cubic interpolation over a table [[x, a, b, ...], ...] (x ascending)
  function interp(tab){
    const n = tab.length, cols = tab[0].length;
    const m = []; // tangents
    for(let c=1;c<cols;c++){
      const d = [], t = [];
      for(let i=0;i<n-1;i++) d.push((tab[i+1][c]-tab[i][c])/(tab[i+1][0]-tab[i][0]));
      for(let i=0;i<n;i++){
        if(i===0) t.push(d[0]); else if(i===n-1) t.push(d[n-2]);
        else t.push(d[i-1]*d[i] <= 0 ? 0 : (d[i-1]+d[i])/2);
      }
      for(let i=0;i<n-1;i++){ if(d[i]===0){ t[i]=0; t[i+1]=0; } else { const a=t[i]/d[i], b=t[i+1]/d[i], s=a*a+b*b; if(s>9){ const k=3/Math.sqrt(s); t[i]=k*a*d[i]; t[i+1]=k*b*d[i]; } } }
      m[c] = t;
    }
    return x => {
      x = Math.min(tab[n-1][0], Math.max(tab[0][0], x));
      let i = 0; while(i < n-2 && x > tab[i+1][0]) i++;
      const h = tab[i+1][0]-tab[i][0], t = (x-tab[i][0])/h, t2=t*t, t3=t2*t;
      const out = [x];
      for(let c=1;c<cols;c++){
        out.push((2*t3-3*t2+1)*tab[i][c] + (t3-2*t2+t)*h*m[c][i] + (-2*t3+3*t2)*tab[i+1][c] + (t3-t2)*h*m[c][i+1]);
      }
      return out;
    };
  }
  // cylinder / box between two points
  const UP = V3(0,1,0);
  function bar(a, b, r, mat, seg=8, parent){
    const A = Array.isArray(a)?V3(...a):a, B = Array.isArray(b)?V3(...b):b;
    const d = B.clone().sub(A), L = d.length();
    const m = add(cyl(r, r, L, seg), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  function bbar(a, b, w, h, mat, parent){
    const A = Array.isArray(a)?V3(...a):a, B = Array.isArray(b)?V3(...b):b;
    const d = B.clone().sub(A), L = d.length();
    const m = add(new THREE.BoxGeometry(w, L, h), mat, (A.x+B.x)/2, (A.y+B.y)/2, (A.z+B.z)/2, parent);
    m.quaternion.setFromUnitVectors(UP, d.normalize());
    return m;
  }
  // orient a mesh so its local +Y points along n
  const orient = (m, n) => { m.quaternion.setFromUnitVectors(UP, n.clone().normalize()); return m; };
  // airfoil ring: O = leading-edge point, C = chord dir (LE->TE), T = thickness dir
  const AF = [[0,0],[0.025,0.45],[0.1,0.82],[0.28,1],[0.55,0.78],[0.85,0.32],[1,0.04],[1,-0.04],[0.85,-0.3],[0.55,-0.7],[0.28,-0.9],[0.1,-0.75],[0.025,-0.42]];
  const afRing = (O, C, T, chord, th) => AF.map(([u,v]) => O.clone().addScaledVector(C, u*chord).addScaledVector(T, v*th/2));

  // ---------------- fuselage (nose to tail boom) ----------------
  //            x     cy    w     ht    hb
  const FT = [[-9.75, 2.64, 0.19, 0.21, 0.19],
              [-9.0,  2.60, 0.24, 0.26, 0.24],
              [-6.0,  2.50, 0.33, 0.35, 0.32],
              [-3.7,  2.38, 0.45, 0.46, 0.43],
              [-2.6,  2.22, 0.62, 0.60, 0.64],
              [-1.5,  2.02, 0.81, 0.76, 0.88],
              [-0.6,  1.88, 0.91, 0.86, 0.99],
              [ 0.5,  1.82, 0.93, 0.92, 0.97],
              [ 4.0,  1.80, 0.93, 0.92, 0.95],
              [ 4.8,  1.74, 0.90, 0.84, 0.89],
              [ 5.8,  1.60, 0.86, 0.56, 0.75],
              [ 6.5,  1.48, 0.80, 0.31, 0.62],
              [ 7.4,  1.40, 0.70, 0.26, 0.52],
              [ 8.0,  1.36, 0.53, 0.24, 0.42],
              [ 8.3,  1.36, 0.33, 0.20, 0.29],
              [ 8.45, 1.37, 0.07, 0.06, 0.06]];
  const FI = interp(FT);
  const NT = 2.5, NB = 3.0;
  const F = x => { const r = FI(x); return {cy:r[1], w:r[2], ht:r[3], hb:r[4]}; };
  // superellipse surface toolkit (used for fuselage and nacelles)
  function makeSurf(Fn, nt, nb, cz=0){
    const raw = (x, th) => { const f = Fn(x), s = Math.sin(th), c = Math.cos(th), n = c>=0?nt:nb;
      return V3(x, f.cy + (c>=0?f.ht:f.hb)*spow(c,2/n), cz + f.w*spow(s,2/n)); };
    const nrm = (x, th) => {
      const e = 0.004, tx = raw(x+0.02, th).sub(raw(x-0.02, th)), tt = raw(x, th+e).sub(raw(x, th-e));
      const n = tx.cross(tt).normalize(), p = raw(x, th), f = Fn(x);
      if(n.dot(V3(0, p.y-f.cy, p.z-cz)) < 0) n.negate();
      return n;
    };
    const pt = (x, th, off=0) => off ? raw(x,th).add(nrm(x,th).multiplyScalar(off)) : raw(x,th);
    function patch(x0, x1, t0, t1, off, mat, nx=6, ntt=6, parent){
      const pos = [], idx = [], W = ntt+1;
      for(let i=0;i<=nx;i++) for(let j=0;j<=ntt;j++){ const p = pt(x0+(x1-x0)*i/nx, t0+(t1-t0)*j/ntt, off); pos.push(p.x,p.y,p.z); }
      const G = k => V3(pos[k*3],pos[k*3+1],pos[k*3+2]);
      for(let i=0;i<nx;i++) for(let j=0;j<ntt;j++){
        const a=i*W+j, b=a+1, c=a+W+1, d=a+W;
        const n = G(b).sub(G(a)).cross(G(c).sub(G(a)));
        const out = nrm(x0+(x1-x0)*(i+0.5)/nx, t0+(t1-t0)*(j+0.5)/ntt);
        if(n.dot(out) < 0) idx.push(a,c,b, a,d,c); else idx.push(a,b,c, a,c,d);
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
      const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.35+pos[i+2]*0.25, pos[i+1]*0.35+pos[i+2]*0.25);
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
      g.setIndex(idx); g.computeVertexNormals();
      return add(g, mat, 0,0,0, parent);
    }
    // local X = along the body (x), local Y = surface normal, local Z = around the section
    function on(geo, mat, x, th, off=0, spin=0, parent){
      const m = add(geo, mat, 0,0,0, parent); m.position.copy(pt(x, th, off));
      const n = nrm(x, th), xd = V3(1,0,0).addScaledVector(n, -n.x);
      if(xd.lengthSq() < 1e-6) xd.set(0,1,0); xd.normalize();
      const zd = xd.clone().cross(n);
      m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xd, n, zd));
      if(spin) m.rotateY(spin);
      return m;
    }
    // theta at which the surface reaches height y on the given side (+1 starboard, -1 port)
    function thAt(x, y, side=1){
      let lo = 0.0001, hi = Math.PI-0.0001;
      for(let k=0;k<40;k++){ const mid=(lo+hi)/2; if(raw(x,mid).y > y) lo = mid; else hi = mid; }
      return side*(lo+hi)/2;
    }
    return {raw, nrm, pt, patch, on, thAt};
  }
  const FS = makeSurf(F, NT, NB);
  const fPt = FS.pt, fN = FS.nrm, fPatch = FS.patch, onF = FS.on, thAt = FS.thAt;

  {
    const rings = [];
    for(let x=-9.75; x<=8.4501; x+= (x>7.6 ? 0.08 : 0.22)){ const f = F(x); rings.push(seRing(x, f.cy, 0, f.w, f.ht, f.hb, NT, NB, 40)); }
    const fus = loft(rings, skin); fus.name = 'fuselage';
  }

  // ---------------- canopies (faceted "double bubble") ----------------
  function canopy(st){ // st: [x, ys, zs, ym, zm, yt, zt]
    const rings = st.map(([x,ys,zs,ym,zm,yt,zt]) => [
      V3(x,ys,-zs), V3(x,ym,-zm), V3(x,yt,-zt), V3(x,yt,zt), V3(x,ym,zm), V3(x,ys,zs), V3(x,ys-0.32,zs*0.8), V3(x,ys-0.32,-zs*0.8)]);
    const g = loft(rings, glass);
    // frames along the visible longitudinal edges and around each station
    for(let i=0;i<rings.length-1;i++){
      for(let j=0;j<5;j++){ bbar(rings[i][j], rings[i+1][j], 0.045, 0.03, frame); }
    }
    rings.forEach(r => { for(let j=0;j<5;j++) bbar(r[j], r[j+1], 0.05, 0.035, frame); });
    return {g, rings};
  }
  const gunC = canopy([[8.2, 1.55,0.30,1.59,0.26,1.62,0.15],
                       [7.85,1.54,0.56,2.00,0.48,2.15,0.26],
                       [7.2, 1.56,0.70,2.20,0.62,2.40,0.34],
                       [6.35,1.66,0.75,2.25,0.66,2.44,0.36]]);
  const pilC = canopy([[6.40,2.02,0.60,2.32,0.52,2.48,0.25],
                       [5.9, 2.03,0.71,2.76,0.62,3.0,0.32],
                       [5.35,2.10,0.75,2.86,0.64,3.08,0.33],
                       [4.85,2.24,0.66,2.72,0.46,2.92,0.24]]);
  // armoured flat windscreens (darker, thicker frame)
  // fairing behind pilot canopy blending into the engine deck
  {
    const T = interp([[2.4, 2.66, 0.50, 0.12],[3.6, 2.62, 0.52, 0.22],[4.8, 2.58, 0.44, 0.34],[5.05, 2.58, 0.36, 0.30]]);
    const rings = []; for(let x=2.4; x<=5.051; x+=0.15){ const r=T(x); rings.push(seRing(x, r[1], 0, r[2], r[3], 0.3, 2.4, 2, 24)); }
    loft(rings, skin);
  }

  // ---------------- engine nacelles + PZU dust filters ----------------
  const NAC = interp([[0.45, 3.2, 0.36, 0.36, 0.72],[1.0, 3.24, 0.40, 0.41, 0.8],[4.0, 3.25, 0.40, 0.42, 0.82],[4.6, 3.25, 0.40, 0.41, 0.8]]);
  const nacZ = 0.70, NACY = 3.25;
  [-1,1].forEach(sd => {
    const rings = []; for(let x=0.45; x<=4.601; x+=0.2){ const r=NAC(x); rings.push(seRing(x, r[1], sd*nacZ, r[2], r[3], r[4], 2.2, 2.0, 32)); }
    loft(rings, skin).name = 'nacelle';
    // PZU: drum + domed front
    const pz = group(4.6, NACY, sd*nacZ);
    const drum = add(cyl(0.45,0.45,0.42,28), greenD, 0.2, 0, 0, pz); drum.rotation.z = Math.PI/2;
    const ring1 = add(new THREE.TorusGeometry(0.45, 0.035, 6, 28), metal, 0.42, 0, 0, pz); ring1.rotation.y = Math.PI/2;
    const ring2 = add(new THREE.TorusGeometry(0.44, 0.03, 6, 28), metal, 0.02, 0, 0, pz); ring2.rotation.y = Math.PI/2;
    const dome = add(new THREE.SphereGeometry(0.43, 24, 12, 0, Math.PI*2, 0, Math.PI/2), new THREE.MeshStandardMaterial({color:greenD.color, roughness:0.8, flatShading:false}), 0.42, 0, 0, pz);
    dome.rotation.z = -Math.PI/2; dome.scale.set(1, 0.55, 1);
  });

  // gearbox / rotor fairing between the engines
  {
    const T = interp([[-3.2, 2.5, 0.30, 0.12],[-1.9, 2.72, 0.42, 0.42],[-0.6, 2.95, 0.50, 0.66],[1.2, 3.02, 0.50, 0.74],[2.8, 3.0, 0.46, 0.6],[3.9, 2.8, 0.36, 0.28]]);
    const rings = []; for(let x=-3.2; x<=3.901; x+=0.2){ const r=T(x); rings.push(seRing(x, r[1], 0, r[2], r[3], 0.3, 2.4, 2, 28)); }
    loft(rings, skin).name = 'gearbox fairing';
  }

  // ---------------- main rotor ----------------
  const HUB = V3(1.25, 4.35, 0), TAIL = V3(-10.12, 4.38, -0.42);
  // The game turns these two groups (userData.part). Whatever the block adds
  // to the root moves into the group, with the hub as its origin.
  const discs = {};
  function spinning(part, hub, work){
    const g = discs[part] ??= Object.assign(group(hub.x, hub.y, hub.z), {name: part});
    g.userData.part = part;
    const from = K.root.children.length;
    work();
    K.root.children.slice(from).forEach(o => { g.add(o); o.position.sub(hub); });
  }
  spinning('rotor', HUB, () => {
    const mast = add(cyl(0.16,0.2,0.9,16), metal, HUB.x, 3.95, 0); mast.name='mast';
    const hubC = add(cyl(0.42,0.42,0.22,20), metal, HUB.x, HUB.y, 0);
    add(cyl(0.3,0.36,0.14,20), metal, HUB.x, HUB.y+0.17, 0);
    add(cyl(0.12,0.12,0.18,10), metal, HUB.x, HUB.y+0.31, 0);
    const swash = add(cyl(0.4,0.4,0.07,20), steel, HUB.x, 3.9, 0);
    const droop = 0.045;
    for(let k=0;k<5;k++){
      const psi = (18 + k*72) * Math.PI/180;
      const R = V3(Math.cos(psi)*Math.cos(droop), -Math.sin(droop), Math.sin(psi)*Math.cos(droop));
      const C = V3(Math.sin(psi), 0, -Math.cos(psi));
      const T = R.clone().cross(C).normalize(); if(T.y < 0) T.negate();
      const at = r => HUB.clone().addScaledVector(R, r);
      // hub arm + hinge + grip
      bar(HUB.clone().addScaledVector(R,0.3), at(0.95), 0.085, metal, 10);
      const hinge = add(box(0.22,0.2,0.22,0.03), steel, 0,0,0); hinge.position.copy(at(0.55));
      // blade
      const secs = [[0.95,0.30,0.14,0],[1.3,0.55,0.11,0.0],[1.8,0.62,0.09,0],[8.0,0.62,0.065,0],[8.45,0.55,0.055,0.06],[8.65,0.30,0.04,0.22]];
      const rings = secs.map(([r,c,t,sw]) => afRing(at(r).addScaledVector(C, -c*0.25 + sw), C, T, c, t));
      loft(rings, bladeM).name = 'blade';
      // root cuff
      bar(at(0.9), at(1.35), 0.11, metal, 10);
    }
  });

  // ---------------- tail fin, stabiliser, tail rotor ----------------
  {
    const T = V3(0,0,1), C = V3(-1,0,0);
    const secs = [[2.35,-8.75,1.45,0.22],[2.9,-9.05,1.35,0.21],[4.0,-9.55,1.05,0.18],[4.72,-9.85,0.8,0.16]];
    const rings = secs.map(([y,xl,c,t]) => afRing(V3(xl,y,0), C, T, c, t));
    loft(rings, skinF).name = 'fin';
    // ventral strake + tail bumper
    add(box(0.9,0.22,0.12,0.03), greenF, -9.55, 2.32, 0).rotation.z = 0.25;
    bar([-9.6,2.3,0],[-9.75,1.55,0],0.04,metal);
    bar([-9.15,2.35,0],[-9.75,1.55,0],0.035,metal);
    add(box(0.35,0.06,0.18,0.02), steel, -9.78, 1.52, 0);
    // tail-rotor gearbox fairing at fin top
    const gb = add(new THREE.SphereGeometry(0.22, 14, 10), new THREE.MeshStandardMaterial({color:green.color, roughness:0.85}), -10.12, 4.38, -0.08);
    gb.scale.set(1.4,1,1);
    // stabiliser (both halves through boom)
    const Ts = V3(0,1,0);
    [-1,1].forEach(sd => {
      const rr = [[0.15,-7.9,0.95,0.12],[1.68,-8.15,0.7,0.08]].map(([z,xl,c,t]) => afRing(V3(xl,2.56,sd*z), C, Ts, c, t));
      loft(rr, skinF).name = 'stabiliser';
    });
    // tail rotor on the port side
    const TR = TAIL;
    spinning('tail', TR, () => {
    bar(V3(-10.12,4.38,-0.12), TR, 0.07, metal, 10);
    add(cyl(0.16,0.16,0.14,14), metal, TR.x, TR.y, TR.z).rotation.x = Math.PI/2;
    for(let k=0;k<3;k++){
      const a = (30 + k*120)*Math.PI/180;
      const R = V3(Math.cos(a), Math.sin(a), 0), Cb = V3(-Math.sin(a), Math.cos(a), 0), Tb = V3(0,0,1);
      const at = r => TR.clone().addScaledVector(R, r);
      bar(at(0.1), at(0.38), 0.045, metal, 8);
      const rr = [[0.35,0.18,0.06],[0.5,0.27,0.05],[1.8,0.27,0.035],[1.95,0.2,0.03]].map(([r,c,t]) => afRing(at(r).addScaledVector(Cb,-c*0.25), Cb, Tb, c, t));
      loft(rr, bladeF).name = 'tail blade';
    }
    });
  }

  // ---------------- stub wings (anhedral) with pylons ----------------
  const WING = {zr:0.80, zt:3.33, yr:1.64, an: Math.tan(12*Math.PI/180)};
  const wingY = z => WING.yr - (z - WING.zr)*WING.an;
  const wingLE = z => 2.4 - (z-WING.zr)*0.06;
  const wingC = z => 1.95 - (z-WING.zr)*0.22;
  const wingT = z => 0.24 - (z-WING.zr)*0.035;
  const inc = 6*Math.PI/180;
  [-1,1].forEach(sd => {
    const C = V3(-Math.cos(inc), -Math.sin(inc), 0), T = V3(-Math.sin(inc), Math.cos(inc), 0);
    const rings = [WING.zr, 1.5, 2.4, WING.zt].map(z => afRing(V3(wingLE(z), wingY(z)+0.1, sd*z), C, T, wingC(z), wingT(z)));
    loft(rings, skinF).name = 'wing';
  });
  // ---------------- landing gear (fixed tricycle) ----------------
  function wheel(x, y, z, r, w, parent){
    const g = group(x, y, z, parent);
    const t = add(new THREE.TorusGeometry(r*0.72, r*0.28, 10, 24), rubber, 0,0,0, g);
    t.scale.set(1,1,w/(r*0.56));
    add(cyl(r*0.5, r*0.5, w*0.9, 18), metal, 0,0,0, g).rotation.x = Math.PI/2;
    return g;
  }
  // nose gear: twin wheels
  {
    const x = 4.55, r = 0.24;
    [-0.17, 0.17].forEach(z => wheel(x, r, z, r, 0.17));
    bar([x,r,-0.26],[x,r,0.26],0.04,steel);
    bar([x-0.05,r+0.02,0],[x-0.02,0.95,0],0.07,metal,10);
    bar([x-0.02,0.55,0],[x-0.02,0.95,0],0.085,steel,10);
    bar([x-0.03,0.5,0],[x-0.65,0.95,0],0.04,steel);
  }
  // main gear
  [-1,1].forEach(sd => {
    const x = 0.0, r = 0.36, z = sd*1.52;
    wheel(x, r, z, r, 0.3);
    bar([x,r,sd*1.3],[x,r,sd*1.7],0.05,steel);
    bar([x+0.02,r+0.05,sd*1.32],[x+0.12,1.45,sd*0.92],0.075,metal,10);   // oleo
    bar([x+0.02,r+0.05,sd*1.32],[x+0.45,0.92,sd*0.7],0.05,steel);
    bar([x+0.02,r+0.05,sd*1.32],[x-0.45,0.95,sd*0.7],0.05,steel);
  });

  // ===================================================================
  // STAGE 2: mission equipment, stores, exhausts, nose systems, doors
  // ===================================================================
  const NS = {};
  [-1,1].forEach(sd => { NS[sd] = makeSurf(x => { const r = NAC(x); return {cy:r[1], w:r[2], ht:r[3], hb:r[4]}; }, 2.2, 2.0, sd*nacZ); });

  // ---- wing geometry helpers (chord line with incidence) ----
  const sinI = Math.sin(inc);
  const wLE_y = z => wingY(z) + 0.1;
  const wMid = (x, z) => wLE_y(z) - (wingLE(z) - x)*sinI*1.0;           // chord-line height at x
  const wLow = (x, z) => wMid(x, z) - wingT(z)*0.42;
  const wUp  = (x, z) => wMid(x, z) + wingT(z)*0.46;

  [-1,1].forEach(sd => {
    const S = sd;
    // ---- underwing pylons with B-8V20A rocket pods ----
    [1.62, 2.48].forEach((z, pi) => {
      const yt1 = wLow(2.15, z) + 0.06, yt2 = wLow(1.15, z) + 0.06, yb = Math.min(yt1, yt2) - 0.24;
      extrude([[2.2,yt1],[1.1,yt2],[1.22,yb],[2.05,yb]], 0.11, greenF, S*z, K.root, 0.02).name='pylon';
      add(box(0.7,0.05,0.13,0.01), steel, 1.64, yb+0.01, S*z);                   // ejector rack shoe
      const pc = yb - 0.25, px = 1.6;
      const pod = group(px, pc, S*z);
      const bd = add(cyl(0.26,0.26,1.7,22), podM, 0.1, 0, 0, pod); bd.rotation.z = Math.PI/2;
      const tl = add(cyl(0.26,0.12,0.38,22), podM, -0.94, 0, 0, pod); tl.rotation.z = Math.PI/2;
      const tc = add(cyl(0.12,0.05,0.08,14), steel, -1.17, 0, 0, pod); tc.rotation.z = Math.PI/2;
      // front face with 20 launch tubes (1 + 7 + 12)
      const ff = add(cyl(0.24,0.24,0.04,22), dark, 0.96, 0, 0, pod); ff.rotation.z = Math.PI/2;
      const tubes = [[0,0]];
      for(let k=0;k<7;k++){ const a=k/7*Math.PI*2; tubes.push([Math.cos(a)*0.1, Math.sin(a)*0.1]); }
      for(let k=0;k<12;k++){ const a=(k+0.5)/12*Math.PI*2; tubes.push([Math.cos(a)*0.188, Math.sin(a)*0.188]); }
      tubes.forEach(([u,v]) => {
        const t = add(cyl(0.036,0.036,0.07,8), metal, 0.99, u, v, pod); t.rotation.z = Math.PI/2;
        const h = add(cyl(0.024,0.024,0.02,8), soot, 1.03, u, v, pod); h.rotation.z = Math.PI/2;
      });
      [0.94, 0.45, -0.25, -0.72].forEach(x => { const r = add(new THREE.TorusGeometry(0.262, 0.016, 5, 24), podF, x, 0, 0, pod); r.rotation.y = Math.PI/2; });
      // suspension lugs + sway braces
      [-0.35, 0.45].forEach(x => {
        add(box(0.08,0.06,0.05,0.01), steel, x, 0.27, 0, pod);
        [-1,1].forEach(q => bar(V3(px+x, yb+0.02, S*z+q*0.05), V3(px+x, pc+0.2, S*z+q*0.17), 0.018, steel, 5));
      });
      // data plate stripe
      add(box(0.32,0.05,0.02,0.005), yellow, 0.6, 0.0, S*0.262, pod);
    });

    // ---- wingtip endplate with 9M120 Ataka launchers ----
    const zt = WING.zt, ylt = wLE_y(zt);
    const ep = extrude([[2.3,ylt+0.16],[0.95,ylt+0.03],[1.05,ylt-0.72],[2.15,ylt-0.62]], 0.09, greenF, S*(zt+0.01), K.root, 0.02); ep.name='endplate';
    const ln = group(1.62, ylt-0.32, S*(zt+0.06));
    add(box(1.25,0.5,0.06,0.015), greenD, 0, 0, 0, ln);                              // launcher carrier plate
    [[0.11,0.12],[0.29,0.12],[0.11,-0.12],[0.29,-0.12]].forEach(([dz,dy]) => {
      const g = group(0, dy, S*dz, ln);
      const t = add(cyl(0.085,0.085,1.9,14), tubeM, 0, 0, 0, g); t.rotation.z = Math.PI/2;
      const fc = add(cyl(0.088,0.088,0.06,14), white, 0.97, 0, 0, g); fc.rotation.z = Math.PI/2;
      const rc = add(cyl(0.088,0.07,0.08,14), dark, -0.98, 0, 0, g); rc.rotation.z = Math.PI/2;
      [-0.6, 0.0, 0.6].forEach(x => { const b = add(new THREE.TorusGeometry(0.087, 0.012, 5, 16), steel, x, 0, 0, g); b.rotation.y = Math.PI/2; });
      add(box(0.12,0.03,0.02,0.005), white, 0.6, 0.09, 0, g);
    });
    [-0.55, 0.55].forEach(x => {                                                     // clamp frames around the 2x2 stack
      add(box(0.06,0.06,0.37,0.01), steel, x, 0.225, S*0.2, ln);
      add(box(0.06,0.06,0.37,0.01), steel, x, -0.225, S*0.2, ln);
      add(box(0.06,0.5,0.04,0.01), steel, x, 0, S*0.39, ln);
    });
    // nav light on endplate
    add(box(0.12,0.08,0.05,0.01), S>0 ? M(0x2f9a4a,{roughness:0.3}) : lens, 2.28, ylt+0.12, S*(zt+0.07));
  });

  // ---- engine exhausts (angled outward/aft) ----
  [-1,1].forEach(sd => {
    const A = V3(0.62, 3.2, sd*0.74), B = V3(-0.32, 3.1, sd*1.3);
    const d = B.clone().sub(A), L = d.length(), dn = d.clone().normalize();
    const p = add(cyl(0.29,0.33,L,22), burnt, (A.x+B.x)/2,(A.y+B.y)/2,(A.z+B.z)/2); orient(p, dn); p.name='exhaust';
    const lip = add(new THREE.TorusGeometry(0.29, 0.03, 6, 22), metal, B.x, B.y, B.z); lip.quaternion.setFromUnitVectors(V3(0,0,1), dn);
    const sootD = add(cyl(0.26,0.26,0.03,20), soot, B.x-dn.x*0.03, B.y-dn.y*0.03, B.z-dn.z*0.03); orient(sootD, dn);
    [0.25,0.55].forEach(t => { const r = add(new THREE.TorusGeometry(0.31+0.04*(1-t)*0.5, 0.022, 5, 22), metal, A.x+d.x*t, A.y+d.y*t, A.z+d.z*t); r.quaternion.setFromUnitVectors(V3(0,0,1), dn); });
    // heat-shield fairing between nacelle and exhaust root
    const hs = add(cyl(0.34,0.36,0.25,22), skin, 0.6, 3.2, sd*0.72); hs.rotation.z = Math.PI/2;
  });

  // ---- oil-cooler fan intake behind the mast ----
  {
    const y = F(-0.5).cy; const top = 2.95 + 0.66 - 0.02;
    const fi = add(new THREE.TorusGeometry(0.34, 0.06, 8, 26), metal, -0.55, top+0.04, 0); fi.rotation.x = Math.PI/2;
    add(cyl(0.34,0.34,0.06,24), soot, -0.55, top+0.02, 0);
    for(let k=-3;k<=3;k++) add(box(0.04,0.04, 2*Math.sqrt(0.33*0.33 - (k*0.09)*(k*0.09)),0.005), metal, -0.55 + k*0.09, top+0.06, 0);
    add(box(0.68,0.03,0.04,0.005), metal, -0.55, top+0.08, 0);
  }
  // ---- L-166V IR jammer lantern on the rear fairing ----
  {
    const x = -2.05, y0 = 2.72 + 0.4;
    add(cyl(0.12,0.16,0.3,12), greenF, x, y0+0.1, 0);
    add(cyl(0.2,0.2,0.08,16), metal, x, y0+0.28, 0);
    add(cyl(0.19,0.19,0.32,10), M(0x4a3a2a,{roughness:0.3, metalness:0.2}), x, y0+0.48, 0);
    for(let k=0;k<10;k++){ const a=k/10*Math.PI*2; add(box(0.03,0.32,0.03,0.005), metal, x+Math.cos(a)*0.19, y0+0.48, Math.sin(a)*0.19); }
    add(cyl(0.15,0.21,0.1,16), metal, x, y0+0.69, 0);
  }

  // ---- nose: sensor turret, gun turret, guidance antenna pod, air-data boom ----
  {
    // OPS-24N / GOES sensor ball on a short pylon under the nose
    const sx = 7.9, sy = F(7.9).cy - F(7.9).hb*0.93, sz = -0.17;
    add(cyl(0.12,0.14,0.2,12), metal, sx, sy-0.04, sz);
    const ball = add(new THREE.SphereGeometry(0.23, 18, 12), M(0x4a4f45,{roughness:0.6, flatShading:false}), sx, sy-0.3, sz);
    const win = add(cyl(0.12,0.12,0.06,16), glass, sx+0.21, sy-0.3, sz); win.rotation.z = Math.PI/2;
    add(box(0.05,0.2,0.05,0.01), dark, sx+0.18, sy-0.3, sz+0.14);
    add(new THREE.TorusGeometry(0.235,0.018,5,20), metal, sx, sy-0.3, sz).rotation.x = Math.PI/2;
    // NPPU-23 turret with twin-barrel GSh-23V
    const gx = 6.95, gy = F(6.95).cy - F(6.95).hb;
    const tur = group(gx, gy, 0.2);
    add(cyl(0.34,0.34,0.08,20), metal, 0, -0.02, 0, tur);
    const dome = add(new THREE.SphereGeometry(0.3, 18, 10, 0, Math.PI*2, Math.PI/2, Math.PI/2), M(0x4f553d,{roughness:0.8, flatShading:false}), 0, -0.04, 0, tur);
    add(box(0.5,0.22,0.3,0.04), greenD, 0.18, -0.2, 0, tur);
    [-0.065, 0.065].forEach(z => {
      const b = add(cyl(0.035,0.035,1.15,10), steel, 0.95, -0.2, z, tur); b.rotation.z = Math.PI/2;
      const mz = add(cyl(0.05,0.05,0.14,10), dark, 1.5, -0.2, z, tur); mz.rotation.z = Math.PI/2;
      const sl = add(cyl(0.05,0.05,0.3,10), metal, 0.5, -0.2, z, tur); sl.rotation.z = Math.PI/2;
    });
    add(box(0.12,0.16,0.22,0.02), metal, 1.15, -0.2, 0, tur);                     // barrel clamp
    // guidance radio antenna pod (port side of nose)
    const ax = 7.55, ath = thAt(ax, 1.08, -1), ap = fPt(ax, ath, 0);
    const pod = group(ap.x, ap.y, ap.z - 0.08);
    const pb = add(cyl(0.13,0.13,0.6,14), greenD, 0, 0, 0, pod); pb.rotation.z = Math.PI/2;
    const pn = add(new THREE.SphereGeometry(0.13,14,8,0,Math.PI*2,0,Math.PI/2), M(0x2b2f25,{roughness:0.5,flatShading:false}), 0.3, 0, 0, pod); pn.rotation.z = -Math.PI/2; pn.scale.set(1,1.6,1);
    add(box(0.4,0.06,0.08,0.01), metal, 0, 0.1, 0.06, pod);
    // air-data boom (starboard, above gunner windscreen)
    const bA = V3(8.0, 1.66, 0.22), bB = V3(9.05, 1.7, 0.26);
    bar(bA, bB, 0.025, steel, 8); bar(V3(7.85,1.64,0.2), bA, 0.05, metal, 8);
    add(box(0.12,0.09,0.01,0.002), steel, 8.75, 1.74, 0.26);
    add(box(0.12,0.01,0.09,0.002), steel, 8.75, 1.69, 0.31);
    add(cyl(0.012,0.025,0.12,6), steel, 9.1, 1.7, 0.26).rotation.z = -Math.PI/2;
    // port pitot
    bar(V3(7.95,1.5,-0.3), V3(8.6,1.5,-0.36), 0.016, steel, 6);
  }

  // ---- canopy hardware: windscreen wipers, mirror, armoured glass panes ----
  {
    bar(V3(8.17,1.56,0.0), V3(7.95,1.86,0.0), 0.012, dark, 5);
    bar(V3(6.39,2.04,0.0), V3(6.15,2.4,0.0), 0.012, dark, 5);
    bar(V3(7.6,1.6,0.6), V3(7.7,1.85,0.75), 0.012, steel, 5);
    add(box(0.04,0.12,0.16,0.01), steel, 7.7, 1.88, 0.76);
  }

  // ---- cabin doors (split upper/lower) and windows ----
  [-1,1].forEach(sd => {
    const x0 = 2.75, x1 = 3.8, yLo = 1.02, yHi = 2.5, ySplit = 1.78;
    const tA = x => thAt(x, yHi, sd), tB = x => thAt(x, yLo, sd);
    const tH = thAt((x0+x1)/2, yHi, sd), tL = thAt((x0+x1)/2, yLo, sd), tS = thAt((x0+x1)/2, ySplit, sd);
    fPatch(x0-0.02, x0+0.02, tH, tL, 0.006, seam, 1, 8);
    fPatch(x1-0.02, x1+0.02, tH, tL, 0.006, seam, 1, 8);
    fPatch(x0, x1, tH-sd*0.012, tH+sd*0.012, 0.006, seam, 6, 1);
    fPatch(x0, x1, tL-sd*0.012, tL+sd*0.012, 0.006, seam, 6, 1);
    fPatch(x0, x1, tS-sd*0.01, tS+sd*0.01, 0.006, seam, 6, 1);
    // hinges + handles
    [x0+0.15, x1-0.15].forEach(x => { onF(box(0.12,0.04,0.06,0.01), steel, x, tH+sd*0.04, 0.01); onF(box(0.12,0.04,0.06,0.01), steel, x, tL-sd*0.04, 0.01); });
    onF(box(0.18,0.04,0.04,0.01), steel, x1-0.2, tS-sd*0.06, 0.02);
    onF(box(0.18,0.04,0.04,0.01), steel, x1-0.2, tS+sd*0.06, 0.02);
    // door window (upper half)
    const wt0 = thAt(3.27, 2.32, sd), wt1 = thAt(3.27, 1.98, sd);
    fPatch(3.05, 3.5, wt0, wt1, 0.008, glass, 3, 3);
    // cabin windows with gun-port blisters
    [[1.05, 2.32, 1.95],[1.75,2.32,1.95],[4.15,2.3,1.98]].forEach(([wx, yh, yl]) => {
      const a0 = thAt(wx, yh, sd), a1 = thAt(wx, yl, sd);
      fPatch(wx-0.2, wx+0.2, a0, a1, 0.008, glass, 3, 3);
      fPatch(wx-0.24, wx+0.24, a0-sd*0.02, a0+sd*0.0, 0.01, frame, 3, 1);
      fPatch(wx-0.24, wx+0.24, a1, a1+sd*0.02, 0.01, frame, 3, 1);
      fPatch(wx-0.24, wx-0.2, a0, a1, 0.01, frame, 1, 3);
      fPatch(wx+0.2, wx+0.24, a0, a1, 0.01, frame, 1, 3);
      onF(cyl(0.05,0.06,0.04,10), metal, wx, thAt(wx, (yh+yl)/2, sd), 0.02);
    });
    // steps below the door
    [1.25, 0.95].forEach((y, k) => { const th = thAt(3.27, y, sd); onF(box(0.4,0.04,0.12,0.01), steel, 3.27, th, 0.04); });
  });

  // ===================================================================
  // STAGE 3: detail and team markings
  // ===================================================================
  const rivG  = cyl(0.014, 0.014, 0.014, 6);
  const fastG = cyl(0.024, 0.024, 0.018, 6);
  const latchG = new THREE.BoxGeometry(0.1, 0.025, 0.05);
  const halfPerim = x => { let L = 0, p = fPt(x, 0.02); for(let k=1;k<=24;k++){ const q = fPt(x, 0.02 + k/24*3.1); L += q.distanceTo(p); p = q; } return L; };

  // ---- panel seams (ring frames) with rivet rows ----
  const ringX = [4.6, 2.35, 1.35, 0.35, -0.6, -1.6, -2.6, -3.6, -4.6, -5.6, -6.6, -7.6, -8.6];
  ringX.forEach(x => [-1,1].forEach(sd => {
    fPatch(x-0.012, x+0.012, 0, sd*Math.PI, 0.005, seam, 1, 18);
    const n = Math.max(6, Math.round(halfPerim(x)/0.15));
    for(let k=1;k<n;k++){
      const th = sd*(0.06 + (Math.PI-0.12)*k/n);
      if(x > 0.3 && x < 2.45 && Math.abs(fPt(x,th).y - 1.62) < 0.2) continue;   // wing root
      onF(rivG, metal, x+0.04, th, 0.004);
    }
  }));
  // longitudinal seams along the cabin with rivets
  [-1,1].forEach(sd => {
    [[0.72, [[-2.4, 4.7]]], [2.35, [[-1.6, 2.7],[3.85, 6.2]]]].forEach(([th0, spans]) => spans.forEach(([xa, xb]) => {
      fPatch(xa, xb, sd*(th0-0.012), sd*(th0+0.012), 0.005, seam, 14, 1);
      for(let x = xa+0.1; x < xb-0.05; x += 0.16) onF(rivG, metal, x, sd*(th0+0.03), 0.004);
    }));
    // boom: two longitudinal rivet lines + seam
    fPatch(-9.2, -2.9, sd*(1.0-0.01), sd*(1.0+0.01), 0.005, seam, 12, 1);
    for(let x = -9.1; x < -3.0; x += 0.18){ onF(rivG, metal, x, sd*1.04, 0.003); onF(rivG, metal, x, sd*2.25, 0.003); }
  });

  // ---- raised access panels with fasteners ----
  function accessPanel(xa, xb, ya, yb, sd){
    const ta = thAt((xa+xb)/2, ya, sd), tb = thAt((xa+xb)/2, yb, sd);
    fPatch(xa, xb, ta, tb, 0.014, green, 4, 4);
    [xa+0.05, xb-0.05].forEach(x => [ta+(tb-ta)*0.12, tb-(tb-ta)*0.12].forEach(t => onF(fastG, metal, x, t, 0.016)));
    onF(fastG, metal, (xa+xb)/2, ta+(tb-ta)*0.12, 0.016); onF(fastG, metal, (xa+xb)/2, tb-(tb-ta)*0.12, 0.016);
  }
  [-1,1].forEach(sd => {
    accessPanel(6.55, 7.2, 1.35, 1.05, sd);      // nose avionics bays
    accessPanel(5.25, 5.9, 1.55, 1.1, sd);
    accessPanel(4.3, 4.6, 1.75, 1.2, sd);
    accessPanel(-0.45, 0.25, 1.5, 1.05, sd);     // rear cabin
    accessPanel(-1.45, -0.75, 2.4, 1.85, sd);
    accessPanel(-2.45, -1.85, 2.35, 1.95, sd);   // boom root
    accessPanel(-1.45, -0.75, 1.7, 1.3, sd);
  });

  // ---- nacelle cowlings: seams, latches, louvre grilles, grab handles ----
  [-1,1].forEach(sd => {
    const S = NS[sd];
    [1.15, 2.1, 3.0, 4.1].forEach(x => S.patch(x-0.012, x+0.012, -sd*0.5, sd*2.3, 0.005, seam, 1, 12));
    S.patch(0.6, 4.5, sd*(0.35-0.01), sd*(0.35+0.01), 0.005, seam, 12, 1);
    S.patch(0.6, 4.5, sd*(1.95-0.01), sd*(1.95+0.01), 0.005, seam, 12, 1);
    for(let x=0.75; x<4.5; x+=0.3){ S.on(latchG, metal, x, sd*1.95, 0.008); S.on(rivG, metal, x+0.15, sd*0.38, 0.004); S.on(rivG, metal, x, sd*0.32, 0.004); }
    // louvre grilles
    [[1.25,1.85],[3.2,3.85]].forEach(([xa,xb]) => {
      S.patch(xa, xb, sd*1.15, sd*1.75, 0.006, soot, 3, 3);
      for(let x = xa+0.05; x < xb; x += 0.075) S.on(new THREE.BoxGeometry(0.025, 0.03, 0.36), metal, x, sd*1.45, 0.012);
      S.patch(xa-0.02, xb+0.02, sd*1.1, sd*1.15, 0.01, greenF, 3, 1);
      S.patch(xa-0.02, xb+0.02, sd*1.75, sd*1.8, 0.01, greenF, 3, 1);
    });
    // grab handles on cowling top
    [1.6, 3.5].forEach(x => { S.on(new THREE.BoxGeometry(0.22,0.02,0.03), steel, x, sd*0.12, 0.05);
      S.on(new THREE.BoxGeometry(0.03,0.06,0.03), steel, x-0.1, sd*0.12, 0.02); S.on(new THREE.BoxGeometry(0.03,0.06,0.03), steel, x+0.1, sd*0.12, 0.02); });
    // PZU detail: radial vanes on the dome, louvres round the drum
    const pz = V3(4.6, NACY, sd*nacZ);
    for(let k=0;k<16;k++){
      const a = k/16*Math.PI*2;
      const v = add(new THREE.BoxGeometry(0.02, 0.3, 0.025), metal, 0,0,0);
      // vane lies on the domed front, running from the rim toward the centre
      const rr = 0.27, px = pz.x + 0.42 + 0.55*0.43*Math.sqrt(1 - (rr/0.43)**2) - 0.03;
      v.position.set(px, pz.y + Math.cos(a)*rr, pz.z + Math.sin(a)*rr);
      v.rotation.x = -a; v.rotateZ(-0.55);
      const lv = add(new THREE.BoxGeometry(0.34, 0.03, 0.04), dark, pz.x+0.2, pz.y + Math.cos(a)*0.452, pz.z + Math.sin(a)*0.452);
      lv.rotation.x = -a;
    }
    add(cyl(0.09,0.09,0.06,14), metal, pz.x+0.65, pz.y, pz.z).rotation.z = Math.PI/2;
    // exhaust inner cone
    const A = V3(0.62, 3.2, sd*0.74), B = V3(-0.32, 3.1, sd*1.3), dn = B.clone().sub(A).normalize();
    const cone = add(cyl(0.05,0.16,0.3,14), metal, B.x-dn.x*0.1, B.y-dn.y*0.1, B.z-dn.z*0.1); orient(cone, dn);
  });

  // ---- tyre treads, hub bolts, gear hardware ----
  function treads(x, y, z, r, w, n){
    for(let k=0;k<n;k++){
      const a = k/n*Math.PI*2;
      const b = add(new THREE.BoxGeometry(0.045, 0.05, w*0.7), rubber, x + Math.cos(a)*(r-0.018), y + Math.sin(a)*(r-0.018), z);
      b.rotation.z = a;
    }
    for(let k=0;k<6;k++){
      const a = k/6*Math.PI*2, zz = z + Math.sign(z||1)*w*0.46;
      add(cyl(0.018,0.018,0.04,6), steel, x + Math.cos(a)*r*0.3, y + Math.sin(a)*r*0.3, zz).rotation.x = Math.PI/2;
    }
    add(cyl(r*0.18, r*0.18, w*1.0, 10), steel, x, y, z).rotation.x = Math.PI/2;
  }
  treads(4.55, 0.24, -0.17, 0.24, 0.17, 18); treads(4.55, 0.24, 0.17, 0.24, 0.17, 18);
  [-1,1].forEach(sd => {
    treads(0.0, 0.36, sd*1.52, 0.36, 0.3, 26);
    // torque links and brake line on main leg
    bar(V3(0.06,0.62,sd*1.24), V3(0.1,0.9,sd*1.12), 0.025, steel, 6);
    bar(V3(0.1,0.9,sd*1.12), V3(0.12,1.2,sd*1.0), 0.025, steel, 6);
    bar(V3(-0.04,0.45,sd*1.33), V3(0.08,1.4,sd*0.94), 0.012, dark, 5);
    add(box(0.18,0.18,0.08,0.02), metal, 0.0, 0.36, sd*1.3);
    add(cyl(0.09,0.09,0.25,10), steel, 0.11, 1.32, sd*0.97);
    bar(V3(0.12,1.45,sd*0.92), V3(0.12,1.6,sd*0.88), 0.06, metal, 8);
  });
  bar(V3(4.48,0.36,0.0), V3(4.5,0.62,0.0), 0.025, steel, 6);
  bar(V3(4.5,0.62,0.0), V3(4.5,0.85,0.0), 0.025, steel, 6);
  add(box(0.12,0.08,0.4,0.02), metal, 4.55, 0.36, 0);
  add(cyl(0.035,0.035,0.06,8), lens, 4.6, 0.82, 0.12);      // taxi light

  // ---- main rotor detail: hinges, dampers, pitch links, blade fittings ----
  spinning('rotor', HUB, () => {
    const droop = 0.045;
    add(new THREE.TorusGeometry(0.4, 0.035, 6, 20), metal, HUB.x, 3.9, 0).rotation.x = Math.PI/2;
    add(cyl(0.3,0.3,0.06,18), metal, HUB.x, 3.98, 0);
    for(let k=0;k<3;k++){ const a = k/3*Math.PI*2 + 0.3; bar(V3(HUB.x+Math.cos(a)*0.3, 3.88, Math.sin(a)*0.3), V3(HUB.x+Math.cos(a)*0.3, 3.55, Math.sin(a)*0.3), 0.035, steel, 6); }
    bar(V3(HUB.x+0.2, 3.95, 0.05), V3(HUB.x+0.18, 4.22, 0.05), 0.02, steel, 5);
    for(let k=0;k<5;k++){
      const psi = (18 + k*72) * Math.PI/180;
      const R = V3(Math.cos(psi)*Math.cos(droop), -Math.sin(droop), Math.sin(psi)*Math.cos(droop));
      const C = V3(Math.sin(psi), 0, -Math.cos(psi));
      const T = R.clone().cross(C).normalize(); if(T.y < 0) T.negate();
      const at = r => HUB.clone().addScaledVector(R, r);
      // flap hinge pin, lag damper, pitch horn and link
      bar(at(0.42).addScaledVector(C, -0.14), at(0.42).addScaledVector(C, 0.14), 0.05, steel, 8);
      bar(at(0.45).addScaledVector(C, 0.16), at(1.05).addScaledVector(C, 0.1), 0.045, metal, 8);
      add(cyl(0.06,0.06,0.18,8), steel, 0,0,0).position.copy(at(0.45).addScaledVector(C, 0.16));
      const horn = at(0.95).addScaledVector(C, 0.22);
      bar(at(0.95), horn, 0.03, steel, 6);
      bar(horn, V3(HUB.x + Math.cos(psi+0.35)*0.38, 3.93, Math.sin(psi+0.35)*0.38), 0.02, metal, 6);
      // blade: leading-edge erosion strip, pocket seams, trim tabs, tip cap, bands
      const le = r => at(r).addScaledVector(C, -0.62*0.25);
      bar(le(1.9), le(8.0), 0.022, M(0x8a8c88,{roughness:0.4, metalness:0.5}), 6);
      for(let r=2.2; r<8.0; r+=0.55){
        const s = add(new THREE.BoxGeometry(0.02, 0.012, 0.3), dark, 0,0,0);
        s.position.copy(at(r).addScaledVector(C, 0.279).addScaledVector(T, 0.009));
        s.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, C));
      }
      [5.8, 6.4].forEach(r => { const tb = add(new THREE.BoxGeometry(0.3, 0.008, 0.1), steel, 0,0,0);
        tb.position.copy(at(r).addScaledVector(C, 0.62*0.75+0.02)); tb.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, C)); });
      const tip = add(new THREE.BoxGeometry(0.14, 0.05, 0.36), metal, 0,0,0);
      tip.position.copy(at(8.55).addScaledVector(C, 0.08)); tip.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, C));
      [7.6, 7.9].forEach(r => { const bd = add(new THREE.BoxGeometry(0.12, 0.072, 0.64), r<7.7 ? yellow : M(0xb83a2a), 0,0,0);
        bd.position.copy(at(r).addScaledVector(C, 0.62*0.25 - 0.62*0.25 + 0.155)); bd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, C)); });
      const sd2 = add(cyl(0.008,0.008,0.18,4), dark, 0,0,0); sd2.position.copy(at(8.3).addScaledVector(C, 0.62*0.75+0.06)); orient(sd2, C);
      // root fitting plates
      [-1,1].forEach(q => { const pl = add(new THREE.BoxGeometry(0.38, 0.02, 0.22), steel, 0,0,0);
        pl.position.copy(at(1.15).addScaledVector(T, q*0.06)); pl.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, T, C)); });
    }
  });

  // ---- tail rotor detail ----
  {
    const TR = TAIL;
    spinning('tail', TR, () => {
    add(cyl(0.08,0.12,0.12,12), steel, TR.x, TR.y, TR.z-0.12).rotation.x = Math.PI/2;
    for(let k=0;k<3;k++){
      const a = (30 + k*120)*Math.PI/180, R = V3(Math.cos(a), Math.sin(a), 0), Cb = V3(-Math.sin(a), Math.cos(a), 0);
      const at = r => TR.clone().addScaledVector(R, r);
      const cf = add(cyl(0.06,0.06,0.16,8), steel, 0,0,0); cf.position.copy(at(0.28)); orient(cf, R);
      bar(at(0.2).addScaledVector(Cb, 0.12), V3(TR.x, TR.y, TR.z+0.08).addScaledVector(Cb, 0.1), 0.012, steel, 4);
      const tc = add(new THREE.BoxGeometry(0.1,0.04,0.28), metal, 0,0,0); tc.position.copy(at(1.88)); tc.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, Cb, V3(0,0,1)).multiply(new THREE.Matrix4().makeRotationX(Math.PI/2)));
      const bnd = add(new THREE.BoxGeometry(0.1,0.29,0.05), M(0xb83a2a), 0,0,0); bnd.position.copy(at(1.6)); bnd.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(R, Cb, V3(0,0,1)));
      bar(at(0.6).addScaledVector(Cb,-0.08), at(1.8).addScaledVector(Cb,-0.08), 0.012, M(0x8a8c88,{roughness:0.4, metalness:0.5}), 5);
    }
    });
    // tail gearbox details and drive-shaft fairing up the fin
    add(box(0.3,0.12,0.06,0.02), metal, -10.05, 4.15, -0.12);
    add(cyl(0.05,0.05,0.08,8), metal, -9.95, 4.52, -0.15).rotation.x = Math.PI/2;
  }

  // ---- fin & stabiliser: ribs, static dischargers, lights ----
  {
    const FT2 = [[2.35,-8.75,1.45,0.22],[2.9,-9.05,1.35,0.21],[4.0,-9.55,1.05,0.18],[4.72,-9.85,0.8,0.16]];
    const fin = y => { let i=0; while(i<FT2.length-2 && y > FT2[i+1][0]) i++; const a=FT2[i], b=FT2[i+1], t=(y-a[0])/(b[0]-a[0]); return a.map((v,j)=>v+(b[j]-v)*t); };
    // team band sleeve around the fin
    { const [ , xa, ca, ta] = fin(3.35), [ , xb, cb, tb] = fin(3.7);
      loft([afRing(V3(xa+0.01,3.35,0), V3(-1,0,0), V3(0,0,1), ca+0.02, ta*1.16), afRing(V3(xb+0.01,3.7,0), V3(-1,0,0), V3(0,0,1), cb+0.02, tb*1.16)], team).name='fin band'; }
    // rib lines
    [2.7, 3.1, 4.0, 4.4].forEach(y => { const [ , xl, c, t] = fin(y);
      loft([afRing(V3(xl+0.005,y-0.01,0), V3(-1,0,0), V3(0,0,1), c+0.01, t*1.05), afRing(V3(xl+0.005,y+0.01,0), V3(-1,0,0), V3(0,0,1), c+0.01, t*1.05)], seam); });
    // static dischargers on fin trailing edge and stabiliser tips
    [3.0, 3.6, 4.2].forEach(y => { const [ , xl, c] = fin(y); bar(V3(xl-c+0.02, y, 0), V3(xl-c-0.14, y-0.03, 0), 0.007, dark, 4); });
    [-1,1].forEach(sd => {
      [1.2, 1.6].forEach(z => { const xte = -7.9 - 0.95 + (z-0.15)/(1.53)*(-0.25+0.25); bar(V3(-8.6 - (z-0.15)*0.0, 2.56, sd*z), V3(-8.78, 2.55, sd*z), 0.007, dark, 4); });
      add(box(0.1,0.06,0.05,0.01), sd>0 ? M(0x2f9a4a,{roughness:0.3}) : lens, -8.2, 2.56, sd*1.69);   // stab nav lights
      // stabiliser rib lines
      [0.6, 1.1].forEach(z => add(new THREE.BoxGeometry(0.78, 0.1, 0.015), seam, -8.4, 2.555, sd*z));
    });
    add(box(0.08,0.12,0.06,0.01), white, -9.82, 4.55, 0.1);         // tail light
  }

  // ---- antennas, RWR sensors, beacons, lights ----
  {
    // anti-collision beacons
    const tb = fPt(-4.2, 0, 0); add(cyl(0.06,0.07,0.06,10), metal, tb.x, tb.y+0.02, 0); add(new THREE.SphereGeometry(0.06,10,6,0,Math.PI*2,0,Math.PI/2), M(0xc43020,{roughness:0.3}), tb.x, tb.y+0.05, 0);
    const bb = fPt(1.5, Math.PI, 0); add(cyl(0.07,0.06,0.06,10), metal, bb.x, bb.y-0.02, 0); add(new THREE.SphereGeometry(0.06,10,6,0,Math.PI*2,Math.PI/2,Math.PI/2), M(0xc43020,{roughness:0.3}), bb.x, bb.y-0.05, 0);
    // VHF whip and blade antennas on the boom
    const wp = fPt(-6.2, 0, 0); add(cyl(0.05,0.06,0.05,8), dark, wp.x, wp.y+0.01, 0); bar(V3(wp.x, wp.y, 0), V3(wp.x-0.35, wp.y+1.05, 0), 0.01, dark, 4);
    const ba = fPt(-5.0, 0, 0); add(box(0.4,0.22,0.03,0.01), dark, ba.x, ba.y+0.1, 0).rotation.z = 0.12;
    [-3.3, -7.2].forEach(x => { const p = fPt(x, Math.PI, 0); add(box(0.35,0.18,0.03,0.01), dark, p.x, p.y-0.08, 0); });
    // R-863 antenna on the cabin roof behind the canopy fairing
    add(box(0.5,0.1,0.06,0.02), dark, 3.6, 3.0, 0); add(box(0.08,0.35,0.05,0.01), dark, 3.75, 3.2, 0).rotation.z = 0.35;
    // DISS doppler fairing under the boom root
    { const p = fPt(-2.2, Math.PI, 0); add(box(0.9,0.08,0.6,0.03), greenF, p.x, p.y-0.01, 0); add(box(0.7,0.02,0.45,0.01), dark, p.x, p.y-0.05, 0); }
    // SPO-15 radar-warning blisters: nose sides and tail
    [[6.15, 1.2],[-8.9, 2.58]].forEach(([x, y]) => [-1,1].forEach(sd => {
      onF(new THREE.SphereGeometry(0.09,10,6,0,Math.PI*2,0,Math.PI/2), M(0x3a3f33,{roughness:0.5}), x, thAt(x, y, sd), -0.01);
    }));
    // landing / search lights under the nose
    [[5.3, 0.25],[6.0,-0.25]].forEach(([x, z]) => {
      const p = fPt(x, z>0?2.75:-2.75, 0);
      add(cyl(0.11,0.11,0.06,14), metal, p.x, p.y-0.01, p.z);
      add(cyl(0.09,0.09,0.02,14), white, p.x, p.y-0.05, p.z);
    });
    // IFF / static ports and temperature probe on nose
    [-1,1].forEach(sd => { onF(cyl(0.03,0.03,0.02,8), dark, 7.1, thAt(7.1, 1.45, sd), 0.005); onF(cyl(0.012,0.012,0.12,4), steel, 6.6, thAt(6.6, 1.2, sd), 0.05); });
    // ram-air scoop on the canopy fairing
    add(box(0.3,0.1,0.18,0.03), greenF, 4.05, 2.93, 0.25);
    add(box(0.3,0.1,0.18,0.03), greenF, 4.05, 2.93, -0.25);
  }

  // ---- ASO-2V flare dispensers on the aft fuselage ----
  [-1,1].forEach(sd => {
    [-2.95, -3.75].forEach(x => {
      const th = sd*2.15;
      onF(box(0.7, 0.14, 0.3, 0.02), greenD, x, th, 0.05);
      for(let i=0;i<8;i++) for(let j=0;j<2;j++){
        onF(cyl(0.025,0.025,0.03,6), j ? dark : steel, x-0.3+i*0.085, th + sd*(j?0.06:-0.06)/(F(x).w), 0.125);
      }
    });
  });

  // ---- crew interior visible through the glass ----
  {
    add(box(0.12,0.55,0.5,0.03), dark, 6.55, 1.9, 0);   // gunner seat back
    add(box(0.12,0.55,0.5,0.03), dark, 4.95, 2.55, 0);  // pilot seat back
    add(box(0.2,0.18,0.18,0.02), dark, 7.55, 1.78, 0);  // gunner sight
    add(box(0.25,0.2,0.6,0.02), dark, 5.85, 2.3, 0);    // pilot instrument panel
    add(box(0.25,0.18,0.6,0.02), dark, 7.4, 1.65, 0);   // gunner instrument panel
    add(cyl(0.025,0.025,0.4,6), steel, 6.2, 2.25, 0.18).rotation.z = 0.4; // pilot sight post
    [6.55, 4.95].forEach((x,i) => add(box(0.1,0.14,0.3,0.02), M(0x4a4030), x+0.02, (i?2.55:1.9)+0.3, 0));
  }

  // ---- fuselage steps, handholds, tie-downs, wing details ----
  [-1,1].forEach(sd => {
    [[2.4, 2.25],[2.5, 2.55],[4.4, 2.45]].forEach(([x, y]) => { onF(box(0.16,0.02,0.07,0.005), soot, x, thAt(x, y, sd), 0.004); });
    onF(new THREE.TorusGeometry(0.05, 0.012, 5, 10), steel, -1.0, thAt(-1.0, 1.05, sd), 0.03);
    onF(new THREE.TorusGeometry(0.05, 0.012, 5, 10), steel, 5.2, thAt(5.2, 1.0, sd), 0.03);
    // wing: root fillet, panel seams, rivets, tip band
    const zr = WING.zr;
    add(box(1.9,0.18,0.18,0.06), green, 1.45, wingY(1.05)+0.05, sd*1.0).rotation.x = sd*0.21;
    [1.35, 2.0, 2.75].forEach(z => {
      const y = wUp(1.6, z);
      const sm = add(new THREE.BoxGeometry(wingC(z)*0.96, 0.012, 0.02), seam, wingLE(z) - wingC(z)*0.5, y + 0.005, sd*z); sm.rotation.z = inc*1.0;
      for(let x = wingLE(z)-0.15; x > wingLE(z)-wingC(z)+0.12; x -= 0.18){ const rv = add(rivG, metal, x, wUp(x, z)+0.006, sd*(z+0.04)); }
    });
    for(let z=1.0; z<3.25; z+=0.17){ add(rivG, metal, wingLE(z)-0.3, wUp(wingLE(z)-0.3, z)+0.004, sd*z); add(rivG, metal, wingLE(z)-wingC(z)*0.7, wUp(wingLE(z)-wingC(z)*0.7, z)+0.004, sd*z); }
    // team band near each wingtip
    { const z0 = 2.95, z1 = 3.2;
      loft([afRing(V3(wingLE(z0)+0.01, wingY(z0)+0.1, sd*z0), V3(-Math.cos(inc), -Math.sin(inc), 0), V3(-Math.sin(inc), Math.cos(inc), 0), wingC(z0)+0.02, wingT(z0)*1.2),
            afRing(V3(wingLE(z1)+0.01, wingY(z1)+0.1, sd*z1), V3(-Math.cos(inc), -Math.sin(inc), 0), V3(-Math.sin(inc), Math.cos(inc), 0), wingC(z1)+0.02, wingT(z1)*1.2)], team).name = 'wing band'; }
  });

  // ---- team markings: segmented band along both sides of the tail boom, bands on each engine housing ----
  [-1,1].forEach(sd => {
    for(let i=0;i<6;i++){
      const xa = -3.55 - i*0.86, xb = xa - 0.66;
      fPatch(xb, xa, sd*1.25, sd*1.9, 0.012, team, 4, 5).name = 'team stripe';
    }
    NS[sd].patch(2.25, 2.85, sd*0.45, sd*2.2, 0.012, team, 4, 8).name = 'team nacelle band';
    // small team number plate on the nose
    fPatch(6.0, 6.45, thAt(6.2, 1.55, sd), thAt(6.2, 1.32, sd), 0.012, team, 2, 2);
  });

  // ---- more surface detail: gearbox fairing cowls, belly seams, rivet rows ----
  {
    const GT = interp([[-3.2, 2.5, 0.30, 0.12],[-1.9, 2.72, 0.42, 0.42],[-0.6, 2.95, 0.50, 0.66],[1.2, 3.02, 0.50, 0.74],[2.8, 3.0, 0.46, 0.6],[3.9, 2.8, 0.36, 0.28]]);
    const GS = makeSurf(x => { const r = GT(x); return {cy:r[1], w:r[2], ht:r[3], hb:0.3}; }, 2.4, 2.0, 0);
    [-1.9, -1.1, 2.2, 3.2].forEach(x => GS.patch(x-0.012, x+0.012, -0.75, 0.75, 0.005, seam, 1, 10));
    [-1,1].forEach(sd => {
      GS.patch(-2.6, 3.6, sd*0.18, sd*0.2, 0.005, seam, 16, 1);
      for(let x=-2.5; x<3.6; x+=0.16){
        if(Math.abs(x - HUB.x) < 0.3 || Math.abs(x+0.55) < 0.42) continue;
        GS.on(rivG, metal, x, sd*0.23, 0.004);
        GS.on(rivG, metal, x+0.08, sd*0.62, 0.004);
      }
      for(let x=-2.3; x<3.6; x+=0.45) GS.on(latchG, metal, x, sd*0.66, 0.008);
      [-1.9,-1.1,2.2,3.2].forEach(x => { for(let k=1;k<6;k++) GS.on(rivG, metal, x+0.04, sd*k*0.12, 0.004); });
    });
    // hand-holds on the gearbox cowl
    [0.2, 2.6].forEach(x => [-1,1].forEach(sd => GS.on(new THREE.BoxGeometry(0.2,0.02,0.03), steel, x, sd*0.45, 0.05)));
    [0.2, 2.6].forEach(x => [-1,1].forEach(sd => { GS.on(new THREE.BoxGeometry(0.03,0.06,0.03), steel, x-0.09, sd*0.45, 0.02); GS.on(new THREE.BoxGeometry(0.03,0.06,0.03), steel, x+0.09, sd*0.45, 0.02); }));
  }
  [-1,1].forEach(sd => {
    // belly seams + rivets
    fPatch(-1.9, 6.4, sd*(2.8-0.012), sd*(2.8+0.012), 0.005, seam, 16, 1);
    for(let x=-1.8; x<6.4; x+=0.16){ if(Math.abs(x-4.55) < 0.25 || Math.abs(x) < 0.5) continue; onF(rivG, metal, x, sd*2.84, 0.004); }
    // mid-side rivet row
    for(let x=-2.4; x<5.6; x+=0.16){ if(x > 2.65 && x < 3.9) continue; if(x > 0.3 && x < 2.5) continue; onF(rivG, metal, x, sd*1.57, 0.004); }
    // boom top/bottom rivet lines
    for(let x=-9.1; x<-2.6; x+=0.19){ onF(rivG, metal, x, sd*0.25, 0.003); onF(rivG, metal, x, sd*2.9, 0.003); }
    // nacelle ring-seam rivets
    [1.15, 2.1, 3.0, 4.1].forEach(x => { for(let k=-3;k<=14;k++) NS[sd].on(rivG, metal, x+0.04, sd*k*0.15, 0.004); });
    // wing underside rivet lines and pylon fasteners
    for(let z=1.0; z<3.25; z+=0.17){ add(rivG, metal, wingLE(z)-0.35, wLow(wingLE(z)-0.35, z)-0.004, sd*z); add(rivG, metal, wingLE(z)-wingC(z)*0.72, wLow(wingLE(z)-wingC(z)*0.72, z)-0.004, sd*z); }
    [1.62, 2.48].forEach(z => { const y0 = wLow(1.7, z) - 0.1; [1.35, 1.6, 1.85].forEach(x => [-1,1].forEach(q => add(fastG, metal, x, y0, sd*z + q*0.058).rotation.x = Math.PI/2)); });
    { const zt = WING.zt, ylt = wLE_y(zt); [1.2, 1.5, 1.8, 2.05].forEach(x => [ylt-0.05, ylt-0.5].forEach(y => add(fastG, metal, x, y, sd*(zt-0.04)).rotation.x = Math.PI/2)); }
    // canopy frame bolts at frame junctions
    [gunC, pilC].forEach(cn => cn.rings.forEach(r => { for(let j=0;j<6;j++){ const q = r[j]; const c = add(new THREE.SphereGeometry(0.03,6,4), frame, q.x, q.y, q.z); } }));
  });
  // rocket pod band bolts
  [-1,1].forEach(sd => [1.62, 2.48].forEach(z => {
    const yb = Math.min(wLow(2.15, z), wLow(1.15, z)) + 0.06 - 0.24, pc = yb - 0.25;
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2; [2.54, 0.88].forEach(x => add(fastG, metal, x, pc + Math.cos(a)*0.27, sd*z + Math.sin(a)*0.27).rotation.x = Math.PI/2 - a*0 ); }
  }));
  // hub bolts
  spinning('rotor', HUB, () => { for(let k=0;k<10;k++){ const a = k/10*Math.PI*2; add(cyl(0.025,0.025,0.04,6), steel, HUB.x+Math.cos(a)*0.33, HUB.y+0.25, Math.sin(a)*0.33); } });
  // fin rivets
  [-1,1].forEach(sd => [2.7, 3.1, 4.0, 4.4].forEach(y => {
    const FT2 = [[2.35,-8.75,1.45,0.22],[2.9,-9.05,1.35,0.21],[4.0,-9.55,1.05,0.18],[4.72,-9.85,0.8,0.16]];
    let i=0; while(i<FT2.length-2 && y > FT2[i+1][0]) i++; const a=FT2[i], b=FT2[i+1], t=(y-a[0])/(b[0]-a[0]); const [ , xl, c, th] = a.map((v,j)=>v+(b[j]-v)*t);
    for(let u=0.15; u<0.9; u+=0.14){ const k = AF.reduce((m,p)=>Math.abs(p[0]-u)<Math.abs(m[0]-u)?p:m, AF[0]); const zz = 0.5*th*Math.max(0.3, 1 - Math.abs(u-0.28)*1.1); add(rivG, metal, xl - u*c, y+0.03, sd*zz).rotation.x = Math.PI/2; }
  }));
}});
