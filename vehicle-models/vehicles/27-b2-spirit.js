// Northrop Grumman B-2A Spirit — stealth flying-wing strategic bomber, parked, gear down.
// Built from scratch: lofted flying-wing surface with saw-tooth trailing edge, blended
// cabin spine, engine humps with serrated intakes, recessed exhaust decks, tricycle gear.
registerVehicle({ id:'b2-spirit', name:'B-2A Spirit', nation:'United States', role:'Stealth strategic bomber', build(K){
  const {THREE, add, box, cyl, extrude, group, paint, M, mats} = K;
  const S = {flatShading:false};

  // ---------- materials ----------
  const skin   = paint(0x4a4f55, S);           // gunship grey
  const skinL  = paint(0x4d5258, S);           // lighter coating patch
  const skinL2 = paint(0x4f5459, S);
  const skinD  = paint(0x474c52, S);           // darker coating patch
  const skinD2 = paint(0x44494e, S);
  const edgeM  = paint(0x5a5e64, S);           // RAM edge treatment
  const fastM  = paint(0x54595e, S);           // taped fastener strips
  const surfM  = paint(0x464a50, S);           // control surfaces
  const deckM  = paint(0x6a6762, S);           // exhaust deck tiles
  const deckB  = M(0x3a3632, S);
  const deckM2 = paint(0x5f5d59, S);               // exhaust deck base
  const soot   = M(0x1e1e1f, S);
  const duct   = M(0x141516, S);
  const groove = M(0x2c2f33, S);
  const gearW  = paint(0xd9d9d4, S);           // gloss white gear / bays
  const bayM   = M(0xc9c9c2, S);
  const chrome = M(0xb5b9bd, Object.assign({roughness:0.3, metalness:0.6}, S));
  const steel  = M(0x3c3f42, S);
  const tyreM  = M(0x1b1b1c, S);
  const hubM   = M(0x9a9c9e, S);
  const glass  = M(0x1c3a4c, Object.assign({roughness:0.25, metalness:0.2}, S));
  const frameM = M(0x34373b, S);
  const lampM  = M(0xf4f1e8, Object.assign({emissive:new THREE.Color(0x332f22)}, S));
  const navR   = M(0xc0281c, Object.assign({emissive:new THREE.Color(0x400a06)}, S));
  const navG   = M(0x1f9a45, Object.assign({emissive:new THREE.Color(0x06300f)}, S));
  const team   = mats.team;

  // ---------- planform ----------
  const SW = Math.tan(33*Math.PI/180), HALF = 26.2, XN = 10.5;
  const xLE = z => { const a = Math.abs(z); return XN - SW*(Math.sqrt(a*a+0.36)-0.6); };
  const TEP = [[0,-10.5],[3.654,-8.129],[7.0,-10.3],[15.136,-5.02],[22.81,-10.0],[26.2,-7.8]];
  const xTE = z => { z = Math.abs(z);
    for(let i=0;i<TEP.length-1;i++){ const [z0,x0]=TEP[i],[z1,x1]=TEP[i+1]; if(z<=z1+1e-9) return x0+(x1-x0)*(z-z0)/(z1-z0); }
    return TEP[TEP.length-1][1]; };
  const chord = z => xLE(z) - xTE(z);
  // smooth table interpolation (Catmull-Rom, mirrored about the centreline)
  const tab = T => z => { z = Math.abs(z); const n = T.length;
    if(z >= T[n-1][0]) return T[n-1][1];
    let i = 0; while(z > T[i+1][0]) i++;
    const t = (z-T[i][0])/(T[i+1][0]-T[i][0]);
    const p0 = i===0 ? T[1][1] : T[i-1][1], p1 = T[i][1], p2 = T[i+1][1], p3 = T[Math.min(n-1,i+2)][1];
    return 0.5*((2*p1)+(-p0+p2)*t+(2*p0-5*p1+4*p2-p3)*t*t+(-p0+3*p1-3*p2+p3)*t*t*t); };
  const Tm = tab([[0,2.3],[2.5,2.28],[5,2.2],[8,1.75],[11,1.22],[15,0.74],[19,0.46],[23,0.27],[26.2,0.15]]);
  const FU = tab([[0,0.8],[4,0.76],[9,0.63],[16,0.58],[26.2,0.56]]);
  const Y0 = tab([[0,2.62],[6,2.63],[14,2.72],[26.2,2.95]]);
  const sh = s => s<=0||s>=1 ? 0 : Math.pow(s,0.55)*Math.pow(1-s,1.25)/0.3302;
  const sOf = (x,z) => Math.min(1, Math.max(0, (xLE(z)-x)/chord(z)));
  const sstep = (a,b,x) => { const t = Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
  // cabin spine bump
  const cabin = (x,z) => { const a = Math.abs(z); if(a>=2.8) return 0;
    const cz = Math.pow(Math.cos(Math.PI*a/5.6),2);
    const cx = x>4.7 ? 1-sstep(4.7,8.5,x) : sstep(-9.8,4.7,x);
    return 0.70*cz*cx; };
  const wingUp = (x,z) => { const s = sOf(x,z); return Y0(z) + FU(z)*Tm(z)*sh(s) + 0.014*Math.min(1,s*25) + cabin(x,z); };
  const wingLo = (x,z) => { const s = sOf(x,z); return Y0(z) - (1-FU(z))*Tm(z)*sh(s) - 0.014*Math.min(1,s*25); };

  // engine humps (one per side, serrated intake lip in front, exhaust face behind)
  const NZC = 5.25, NW = 2.25, XE = -5.4, NH = 0.72;
  const LIP = [[3.0,2.9],[4.6,1.86],[5.9,2.7],[7.5,1.66]];
  const xLip = z => { z = Math.abs(z);
    for(let i=0;i<LIP.length-1;i++){ const [z0,x0]=LIP[i],[z1,x1]=LIP[i+1]; if(z<=z1+1e-9) return x0+(x1-x0)*(z-z0)/(z1-z0); }
    return LIP[LIP.length-1][1]; };
  const nacBz = z => { const w = (Math.abs(z)-NZC)/NW; return Math.abs(w)>=1 ? 0 : Math.pow(1-w*w, 0.7); };
  const nacBx = t => 0.85 + 0.9*t - 1.45*t*t;
  const nacN = (x,z) => { const a = Math.abs(z); if(a<=NZC-NW || a>=NZC+NW) return 0;
    const xf = xLip(a); if(x>xf || x<XE) return 0; const t = (xf-x)/(xf-XE); return NH*nacBz(a)*nacBx(t); };
  const topY = (x,z) => wingUp(x,z) + Math.max(0, nacN(x,z)-0.04);

  // ---------- geometry builder ----------
  function GB(){
    const pos = [], idx = [];
    return {
      v(x,y,z){ pos.push(x,y,z); return pos.length/3-1; },
      t(a,b,c,want){
        if(want){
          const ax=pos[a*3],ay=pos[a*3+1],az=pos[a*3+2];
          const ux=pos[b*3]-ax,uy=pos[b*3+1]-ay,uz=pos[b*3+2]-az, vx=pos[c*3]-ax,vy=pos[c*3+1]-ay,vz=pos[c*3+2]-az;
          const nx=uy*vz-uz*vy, ny=uz*vx-ux*vz, nz=ux*vy-uy*vx;
          if(nx*want[0]+ny*want[1]+nz*want[2] < 0){ idx.push(a,c,b); return; }
        }
        idx.push(a,b,c);
      },
      geo(){
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3));
        const uv = []; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.35+pos[i+2]*0.2, pos[i+1]*0.35+pos[i+2]*0.2);
        g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2));
        g.setIndex(idx); g.computeVertexNormals(); return g;
      }
    };
  }
  // generic grid surface: P(u,v) -> [x,y,z]; want = desired normal direction
  function gridMesh(nu, nv, P, want, mat){
    const g = GB(), id = [];
    for(let i=0;i<=nu;i++){ id.push([]); for(let j=0;j<=nv;j++){ const p = P(i/nu, j/nv); id[i].push(g.v(p[0],p[1],p[2])); } }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const a=id[i][j], b=id[i+1][j], c=id[i][j+1], d=id[i+1][j+1];
      const w = typeof want === 'function' ? want((i+0.5)/nu,(j+0.5)/nv) : want;
      g.t(a,b,c,w); g.t(b,d,c,w);
    }
    return add(g.geo(), mat);
  }
  // decal draped on the upper (dir=+1) or lower (dir=-1) skin. fn(u,v)->[x,z]
  function drape(fn, nu, nv, off, mat, dir=1, surf){
    const f = surf || (dir>0 ? topY : wingLo);
    return gridMesh(nu, nv, (u,v) => { const [x,z] = fn(u,v); return [x, f(x,z)+dir*off, z]; }, [0,dir,0], mat);
  }
  const lerp = (a,b,t) => a+(b-a)*t;
  const bilin = (q) => (u,v) => { // q = [p00,p10,p11,p01] in (x,z)
    const a = [lerp(q[0][0],q[1][0],u), lerp(q[0][1],q[1][1],u)], b = [lerp(q[3][0],q[2][0],u), lerp(q[3][1],q[2][1],u)];
    return [lerp(a[0],b[0],v), lerp(a[1],b[1],v)]; };
  const quadDrape = (q, off, mat, dir=1, n=2) => drape(bilin(q), n, n, off, mat, dir);
  // cylinder between two points
  const V3 = (x,y,z) => new THREE.Vector3(x,y,z), UP = V3(0,1,0);
  function rod(a, b, r, mat, seg=10){
    const d = V3(b[0]-a[0], b[1]-a[1], b[2]-a[2]), L = d.length();
    const m = add(cyl(r,r,L,seg), mat, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(UP, d.normalize()); return m;
  }
  // deterministic pseudo-random
  let seed = 12345; const rnd = () => (seed = (seed*16807) % 2147483647) / 2147483647;

  // ---------- 1. the wing (single lofted skin) ----------
  {
    const half = new Set([0]);
    for(let z=0.25; z<3.2; z+=0.25) half.add(+z.toFixed(3));
    for(let z=3.4; z<8.4; z+=0.33) half.add(+z.toFixed(3));
    for(let z=8.6; z<HALF; z+=0.55) half.add(+z.toFixed(3));
    TEP.forEach(p => half.add(p[0])); [2.9,3.0,7.5,7.6,26.0].forEach(z => half.add(z));
    const hz = [...half].sort((a,b)=>a-b).filter((z,i,a) => i===0 || z-a[i-1] > 0.04);
    const zs = [...hz.slice(1).map(z=>-z).reverse(), ...hz];
    const N = 64, ss = []; for(let i=0;i<=N;i++) ss.push((1-Math.cos(Math.PI*i/N))/2);
    const g = GB(), U = [], L = [];
    zs.forEach((z,j) => {
      U.push([]); L.push([]);
      const xl = xLE(z), c = chord(z);
      ss.forEach((s,i) => { const x = xl - s*c;
        U[j].push(g.v(x, wingUp(x,z), z));
        L[j].push(g.v(x, wingLo(x,z), z)); });
    });
    for(let j=0;j<zs.length-1;j++) for(let i=0;i<N;i++){
      g.t(U[j][i],U[j][i+1],U[j+1][i],[0,1,0]);  g.t(U[j][i+1],U[j+1][i+1],U[j+1][i],[0,1,0]);
      g.t(L[j][i],L[j][i+1],L[j+1][i],[0,-1,0]); g.t(L[j][i+1],L[j+1][i+1],L[j+1][i],[0,-1,0]);
    }
    // trailing-edge strip and tip caps
    for(let j=0;j<zs.length-1;j++){ const w = [-1,0,0];
      g.t(U[j][N],L[j][N],U[j+1][N],w); g.t(L[j][N],L[j+1][N],U[j+1][N],w); }
    [[0,-1],[zs.length-1,1]].forEach(([j,sd]) => {
      for(let i=0;i<N;i++){ g.t(U[j][i],U[j][i+1],L[j][i+1],[0,0,sd]); g.t(U[j][i],L[j][i+1],L[j][i],[0,0,sd]); }
    });
    const wing = add(g.geo(), skin); wing.name = 'wing';
  }

  // ---------- 2. engine humps, intakes, exhausts ----------
  [-1,1].forEach(sd => {
    const zl = [];
    for(let k=0;k<=18;k++) zl.push(NZC-NW + 2*NW*k/18);
    LIP.forEach(p => zl.push(p[0])); zl.sort((a,b)=>a-b);
    const zu = zl.filter((z,i,a) => i===0 || z-a[i-1] > 0.03);
    const g = GB(), id = [], NT = 30;
    zu.forEach((z,j) => { id.push([]); const xf = xLip(z);
      for(let i=0;i<=NT;i++){ const t = i/NT, x = xf + t*(XE-xf);
        id[j].push(g.v(x, wingUp(x,z*sd) + NH*nacBz(z)*nacBx(t) - 0.04, z*sd)); } });
    for(let j=0;j<zu.length-1;j++) for(let i=0;i<NT;i++){
      g.t(id[j][i],id[j][i+1],id[j+1][i],[0,1,0]); g.t(id[j][i+1],id[j+1][i+1],id[j+1][i],[0,1,0]); }
    const hump = add(g.geo(), skin); hump.name = 'engine hump';
    // intake: dark duct face, recessed behind the serrated lip, plus dark duct floor
    const face = GB(), fa = [];
    zu.forEach(z => { const xf = xLip(z) - 0.22, zz = z*sd, yb = wingUp(xf,zz) - 0.03;
      const yt = wingUp(xLip(z),zz) + NH*nacBz(z)*nacBx(0) - 0.06;
      fa.push([face.v(xf + 0.45, wingUp(xf+0.45,zz)+0.012, zz), face.v(xf, yb+0.04, zz), face.v(xf, Math.max(yb+0.04, yt), zz)]); });
    for(let j=0;j<fa.length-1;j++){
      face.t(fa[j][0],fa[j][1],fa[j+1][0],[0,1,0]); face.t(fa[j][1],fa[j+1][1],fa[j+1][0],[0,1,0]);
      face.t(fa[j][1],fa[j][2],fa[j+1][1],[1,0,0]); face.t(fa[j][2],fa[j+1][2],fa[j+1][1],[1,0,0]); }
    add(face.geo(), duct).name = 'intake duct';
    // lip edge (lighter RAM treatment), follows the saw-tooth
    gridMesh(zu.length-1, 1, (u,v) => { const z = lerp(zu[0], zu[zu.length-1], u); const xf = xLip(z);
      const yt = wingUp(xf,z*sd) + NH*nacBz(z)*nacBx(0) - 0.04;
      return [xf - v*0.28, yt + 0.012 + (yt - wingUp(xf,z*sd) > 0.1 ? 0.03*v : 0), z*sd]; }, [0,1,0], edgeM);
    // exhaust face (soot) at the aft end of the hump
    const ex = GB(), ea = [];
    zu.forEach(z => { const zz = z*sd, yb = wingUp(XE,zz) - 0.03, yt = wingUp(XE,zz) + NH*nacBz(z)*nacBx(1) - 0.035;
      ea.push([ex.v(XE-0.01, yb, zz), ex.v(XE-0.01, Math.max(yb, yt), zz)]); });
    for(let j=0;j<ea.length-1;j++){ ex.t(ea[j][0],ea[j][1],ea[j+1][0],[-1,0,0]); ex.t(ea[j][1],ea[j+1][1],ea[j+1][0],[-1,0,0]); }
    add(ex.geo(), soot).name = 'exhaust face';
  });

  // ---------- 3. landing gear ----------
  function wheel(x, y, z, R, W, outSide){
    const prof = [[0.55*R,-W/2],[R-0.07,-W/2],[R-0.02,-W/2+0.04],[R,-W/2+0.1],[R,W/2-0.1],[R-0.02,W/2-0.04],[R-0.07,W/2],[0.55*R,W/2]];
    const tg = new THREE.LatheGeometry(prof.map(p => new THREE.Vector2(p[0],p[1])), 30);
    const t = add(tg, tyreM, x, y, z); t.rotation.x = Math.PI/2; t.name = 'tyre';
    // tread grooves
    [-0.45,0,0.45].forEach(f => { const r = add(new THREE.TorusGeometry(R-0.004, 0.011, 4, 40), groove, x, y, z + f*W*0.5); });
    // rim / hub
    const rim = add(cyl(0.56*R,0.56*R,W-0.02,24), hubM, x, y, z); rim.rotation.x = Math.PI/2;
    const hz = z + outSide*(W/2 - 0.01);
    const hub = add(cyl(0.34*R,0.4*R,0.06,20), hubM, x, y, hz + outSide*0.02); hub.rotation.x = Math.PI/2;
    const cap = add(cyl(0.12*R,0.15*R,0.05,14), chrome, x, y, hz + outSide*0.07); cap.rotation.x = Math.PI/2;
    for(let k=0;k<8;k++){ const a = k/8*Math.PI*2;
      const b = add(cyl(0.022,0.022,0.04,6), steel, x+Math.cos(a)*0.27*R, y+Math.sin(a)*0.27*R, hz + outSide*0.06); b.rotation.x = Math.PI/2; }
    // brake housing on the inner side
    const br = add(cyl(0.42*R,0.42*R,0.07,18), steel, x, y, z - outSide*(W/2-0.02)); br.rotation.x = Math.PI/2;
    // rim flanges, sidewall bead line, valve, brake bolts
    [-1,1].forEach(e => add(new THREE.TorusGeometry(0.57*R, 0.018, 5, 28), hubM, x, y, z + e*(W/2-0.012)));
    add(new THREE.TorusGeometry(0.78*R, 0.008, 4, 32), groove, x, y, z + outSide*(W/2-0.004));
    const vs = add(cyl(0.012,0.012,0.06,5), chrome, x + 0.45*R, y + 0.05, hz + outSide*0.03); vs.rotation.x = Math.PI/2;
    for(let k=0;k<6;k++){ const a2 = k/6*Math.PI*2 + 0.3;
      const bb = add(cyl(0.025,0.025,0.05,6), chrome, x+Math.cos(a2)*0.33*R, y+Math.sin(a2)*0.33*R, z - outSide*(W/2+0.03)); bb.rotation.x = Math.PI/2; }
  }

  // main gear
  [-1,1].forEach(sd => {
    const xg = -3.4, zg = 6.1*sd, R = 0.58, W = 0.4, ay = R + 0.005;
    const yU = wingLo(xg, zg);
    // bogie beam + axles + wheels
    add(box(2.05, 0.2, 0.2, 0.04), gearW, xg, ay + 0.05, zg).name = 'bogie beam';
    // brake torque rods, towing lugs and pitch snubber on the bogie
    [-1,1].forEach(e => {
      rod([xg+e*0.78, ay-0.12, zg], [xg+e*0.15, ay+0.02, zg], 0.03, steel, 6);
      add(box(0.12, 0.1, 0.24, 0.02), steel, xg+e*1.05, ay+0.05, zg);
      add(cyl(0.04,0.04,0.3,8), chrome, xg+e*1.12, ay+0.05, zg).rotation.x = Math.PI/2;
    });
    rod([xg+0.18, ay+0.15, zg], [xg+0.16, ay+0.62, zg], 0.045, chrome, 8);
    add(box(0.12, 0.12, 0.26, 0.02), gearW, xg+0.17, ay+0.62, zg);
    [-0.78, 0.78].forEach(dx => {
      const ax = add(cyl(0.085,0.085,1.2,12), chrome, xg+dx, ay, zg); ax.rotation.x = Math.PI/2;
      wheel(xg+dx, ay, zg+0.37*sd, R, W, sd);
      wheel(xg+dx, ay, zg-0.37*sd, R, W, -sd);
    });
    // pivot yoke and oleo strut
    add(box(0.42, 0.34, 0.3, 0.05), gearW, xg, ay + 0.24, zg);
    rod([xg, ay+0.35, zg], [xg, ay+1.05, zg], 0.105, chrome, 16);          // piston
    rod([xg, ay+0.95, zg], [xg, yU+0.25, zg], 0.17, gearW, 16);            // cylinder
    add(cyl(0.21,0.21,0.12,16), gearW, xg, ay+0.98, zg);                    // gland nut
    // torque links (front)
    rod([xg+0.12, ay+0.42, zg], [xg+0.32, ay+0.68, zg], 0.04, gearW, 8);
    rod([xg+0.32, ay+0.68, zg], [xg+0.14, ay+0.98, zg], 0.04, gearW, 8);
    // drag brace forward, side brace inboard, retraction actuator
    rod([xg, ay+1.25, zg], [xg+1.7, yU+0.1, zg], 0.075, gearW, 10);
    rod([xg, ay+1.35, zg], [xg, yU+0.1, zg-1.25*sd], 0.07, gearW, 10);
    rod([xg-0.05, ay+1.55, zg], [xg-1.4, yU+0.08, zg-0.3*sd], 0.06, chrome, 10);
    // gear doors: big outboard door and narrow inboard door, saw-tooth ends, hanging from the skin
    const door = (zd, x0, x1, h, side) => {
      const n = 14, pts = [];
      for(let k=0;k<=n;k++){ const x = x1 - (x1-x0)*k/n; pts.push([x, wingLo(x, zd)+0.06]); }
      const tz = 0.35; // saw-tooth depth
      pts.push([x0+tz, wingLo(x0,zd)-h*0.5], [x0, wingLo(x0,zd)-h], [x1-tz, wingLo(x1,zd)-h], [x1, wingLo(x1,zd)-h*0.5]);
      const m = extrude(pts.map(p=>[p[0],p[1]]), 0.07, skin, zd, K.root, 0.015); m.name = 'gear door';
      const inner = pts.map(p=>[p[0] + (p[0]>(x0+x1)/2 ? -0.06 : 0.06), p[1]-0.07]);
      extrude(inner, 0.02, gearW, zd - side*0.045, K.root, 0.006).name = 'door liner';
      for(let k=1;k<=4;k++){ const x = x0 + (x1-x0)*k/5; add(box(0.05, h*0.7, 0.04, 0.01), gearW, x, wingLo(x,zd) - h*0.42, zd - side*0.07); }
      [x0+0.5, (x0+x1)/2, x1-0.5].forEach(x => add(box(0.16, 0.1, 0.14, 0.02), steel, x, wingLo(x,zd) + 0.0, zd));
      return m;
    };
    door(zg + 1.12*sd, xg-2.4, xg+2.3, 1.15, sd);
    door(zg - 1.0*sd, xg-1.6, xg+1.7, 0.8, -sd);
    // open well (dark) on the underside
    quadDrape([[xg+2.3, zg-1.0*sd],[xg-2.4, zg-1.0*sd],[xg-2.4, zg+1.12*sd],[xg+2.3, zg+1.12*sd]], 0.012, bayM, -1, 4);
  });

  // nose gear
  {
    const xg = 5.2, R = 0.46, W = 0.3, ay = R + 0.005, yU = wingLo(xg, 0);
    [-1,1].forEach(sd => wheel(xg, ay, 0.27*sd, R, W, sd));
    const ax = add(cyl(0.07,0.07,0.32,12), chrome, xg, ay, 0); ax.rotation.x = Math.PI/2;
    add(box(0.3,0.3,0.24,0.04), gearW, xg, ay+0.12, 0);
    rod([xg, ay+0.2, 0], [xg+0.05, ay+0.95, 0], 0.08, chrome, 14);
    rod([xg+0.04, ay+0.85, 0], [xg+0.12, yU+0.2, 0], 0.13, gearW, 14);
    rod([xg+0.08, ay+0.3, 0], [xg+0.26, ay+0.55, 0], 0.032, gearW, 8);
    rod([xg+0.26, ay+0.55, 0], [xg+0.1, ay+0.86, 0], 0.032, gearW, 8);
    rod([xg+0.1, ay+1.1, 0], [xg-1.5, yU+0.06, 0], 0.065, gearW, 10);
    // nose doors (left/right)
    [-1,1].forEach(sd => {
      const zd = 0.85*sd, x0 = 3.7, x1 = 6.9, h = 1.0, n = 12, pts = [];
      for(let k=0;k<=n;k++){ const x = x1 - (x1-x0)*k/n; pts.push([x, wingLo(x,zd)+0.06]); }
      pts.push([x0+0.3, wingLo(x0,zd)-h*0.5], [x0, wingLo(x0,zd)-h], [x1-0.3, wingLo(x1,zd)-h], [x1, wingLo(x1,zd)-h*0.5]);
      extrude(pts, 0.06, skin, zd, K.root, 0.015).name = 'nose door';
      extrude(pts.map(p=>[p[0] + (p[0]>5.3 ? -0.05 : 0.05), p[1]-0.07]), 0.02, gearW, zd - sd*0.04, K.root, 0.006).name = 'door liner';
      for(let k=1;k<=3;k++){ const x = x0 + (x1-x0)*k/4; add(box(0.05, h*0.7, 0.04, 0.01), gearW, x, wingLo(x,zd) - h*0.42, zd - sd*0.06); }
      [x0+0.4, (x0+x1)/2, x1-0.4].forEach(x => add(box(0.14, 0.1, 0.12, 0.02), steel, x, wingLo(x,zd), zd));
    });
    quadDrape([[6.9,-0.85],[3.7,-0.85],[3.7,0.85],[6.9,0.85]], 0.012, bayM, -1, 4);
  }
  // ---------- 4. cockpit ----------
  const strip = (a, b, w, off, mat, dir=1, n=3) => {
    const dx=b[0]-a[0], dz=b[1]-a[1], L=Math.hypot(dx,dz), nx=-dz/L*w/2, nz=dx/L*w/2;
    return drape(bilin([[a[0]-nx,a[1]-nz],[b[0]-nx,b[1]-nz],[b[0]+nx,b[1]+nz],[a[0]+nx,a[1]+nz]]), n, 1, off, mat, dir);
  };
  const quadFrame = (q, w, off, mat) => q.forEach((p,i) => strip(p, q[(i+1)%q.length], w, off, mat));
  [-1,1].forEach(sd => {
    const m = q => q.map(p => [p[0], p[1]*sd]);
    const front = m([[7.2,0.12],[6.6,1.22],[5.85,1.07],[6.2,0.12]]);
    const side  = m([[6.42,1.44],[5.62,2.02],[5.0,1.86],[5.6,1.3]]);
    quadDrape(front, 0.03, glass, 1, 5); quadDrape(side, 0.03, glass, 1, 5);
    quadFrame(front, 0.1, 0.04, frameM); quadFrame(side, 0.1, 0.04, frameM);
    // coaming panel around the windows
    quadDrape(m([[7.55,0.05],[6.85,1.62],[6.65,1.45],[7.32,0.05]]), 0.02, edgeM, 1, 3);
  });
  strip([7.3,0], [6.1,0], 0.16, 0.045, frameM);      // centre post
  // in-flight refuelling receptacle (slipway door) on the spine
  quadDrape([[2.6,0],[1.9,0.42],[1.2,0],[1.9,-0.42]], 0.02, edgeM, 1, 3);
  quadDrape([[2.25,0],[1.9,0.16],[1.55,0],[1.9,-0.16]], 0.032, duct, 1, 2);

  // ---------- 5. exhaust decks (recessed tile troughs behind each engine hump) ----------
  [-1,1].forEach(sd => {
    const zA = 3.75, zB = 6.75;
    const trough = (u,v) => { const z = lerp(zA,zB,v); return [lerp(XE-0.02, xTE(z)+0.06, u), z*sd]; };
    drape(trough, 10, 8, 0.012, deckB);
    const nu = 13, nv = 8;
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const u0 = (i+0.06)/nu, u1 = (i+0.94)/nu, v0 = (j+0.06)/nv, v1 = (j+0.94)/nv;
      drape((u,v) => trough(lerp(u0,u1,u), lerp(v0,v1,v)), 2, 1, 0.024, (i*7+j*3)%5===0 ? deckM2 : deckM);
    }
    // nozzle splitter vanes on the exhaust face
    for(let z = NZC-1.5; z <= NZC+1.5; z += 0.25){
      const h = NH*nacBz(z)*nacBx(1) - 0.02; if(h < 0.06) continue;
      add(box(0.08, h, 0.03, 0.008), steel, XE-0.03, wingUp(XE, z*sd) + h/2 - 0.03, z*sd);
    }
  });

  // ---------- 6. control surfaces and leading-edge treatment ----------
  const tes = [[22.85,24.5,0.75],[24.55,26.05,0.7],[15.2,18.95,1.5],[19.0,22.75,1.5],[7.1,11.1,1.6],[11.15,15.08,1.6]];
  const surfaces = (z0, z1, dep) => [1,-1].forEach(dir => {
    const xd = z => Math.min(dep, chord(z)*0.45);
    drape((u,v) => { const z = lerp(z0,z1,v); return [xTE(z)+0.05 + u*xd(z), z]; }, 2, 6, 0.014, surfM, dir);
    drape((u,v) => { const z = lerp(z0,z1,v); return [xTE(z)+0.05 + xd(z) + u*0.06, z]; }, 1, 6, 0.02, groove, dir);
  });
  [-1,1].forEach(sd => tes.forEach(([a,b,d]) => surfaces(a*sd, b*sd, d)));
  surfaces(-3.55, 3.55, 1.8);                       // gust-load-alleviation "beaver tail"
  // leading-edge band, segmented
  const leSeg = (z0, z1) => [1,-1].forEach(dir =>
    drape((u,v) => { const z = lerp(z0,z1,v); return [xLE(z) - 0.22 - u*Math.min(0.5, chord(z)*0.28), z]; }, 2, 2, 0.02, edgeM, dir));
  [-1,1].forEach(sd => { for(let z = 1.25; z < 25.9; z += 0.66) leSeg(z*sd, Math.min(z+0.61, 25.95)*sd); });

  // ---------- 7. team markings ----------
  [-1,1].forEach(sd => {
    // segmented band along each side of the centre body spine
    for(let x = 3.3; x > -7.6; x -= 1.38){
      drape((u,v) => [lerp(x, x-1.08, u), lerp(1.72, 2.06, v)*sd], 3, 1, 0.03, team);
    }
    // a band on each side of the engine hump
    [[NZC+1.32, NZC+1.72],[NZC-1.72, NZC-1.32]].forEach(([za,zb]) => {
      drape((u,v) => { const z = lerp(za,zb,v); return [lerp(xLip(z)-0.7, XE+0.8, u), z*sd]; }, 10, 2, 0.03, team);
    });
    // wingtip bands
    [1,-1].forEach(dir => drape((u,v) => { const z = lerp(24.6, 25.3, v); return [lerp(xLE(z)-0.2, xTE(z)+0.15, u), z*sd]; }, 3, 1, 0.03, team, dir));
  });

  // ---------- 8. underside: weapon bay doors ----------
  [-1,1].forEach(sd => {
    const m = q => q.map(p => [p[0], p[1]*sd]);
    const doors = [m([[-0.2,0.32],[-0.95,1.47],[-6.45,1.47],[-5.7,0.32]]), m([[-0.95,1.53],[-1.7,2.68],[-7.2,2.68],[-6.45,1.53]])];
    doors.forEach(q => { quadDrape(q, 0.013, skinD, -1, 4); q.forEach((p,i) => strip(p, q[(i+1)%4], 0.05, 0.02, groove, -1)); });
  });
  // ---------- 9. skin detail: coating patches, fastener rows, access doors ----------
  const inNacZ = a => a > NZC-NW-0.1 && a < NZC+NW+0.1;
  const tesDepth = a => a < 3.6 ? 1.8 : (a > 7.0 ? (a > 22.8 ? 0.75 : 1.6) : 0);
  const okTop = (x,z) => { const a = Math.abs(z), s = sOf(x,z);
    if(s < 0.075 || s > 0.97) return false;
    if(x - xTE(z) < tesDepth(a) + 0.35) return false;
    if(inNacZ(a) && x > xLip(a) - 0.7 && x < xLip(a) + 0.55) return false;
    if(inNacZ(a) && Math.abs(x - XE) < 0.5) return false;
    if(a > 3.55 && a < 6.95 && x < XE + 0.1) return false;
    if(x > 4.5 && x < 7.9 && a < 2.35) return false;
    if(x > 0.9 && x < 2.9 && a < 0.65) return false;
    if(a > 1.6 && a < 2.18 && x < 3.5 && x > -7.9) return false;
    if(x < xLip(a) && x > XE && ((a > NZC+1.2 && a < NZC+1.85) || (a > NZC-1.85 && a < NZC-1.2))) return false;
    if(a > 24.4 && a < 25.5) return false;
    return true; };
  const okBot = (x,z) => { const a = Math.abs(z), s = sOf(x,z);
    if(s < 0.075 || s > 0.97) return false;
    if(x - xTE(z) < tesDepth(a) + 0.35 && !(a > 3.55 && a < 7.0)) return false;
    if(a < 3.0 && x < 0.1 && x > -7.5) return false;                 // weapon bays
    if(a < 1.2 && x > 3.3 && x < 7.3) return false;                   // nose well
    if(a > 4.6 && a < 7.6 && x > -6.1 && x < -0.8) return false;      // main wells
    if(a > 24.4 && a < 25.5) return false;
    return true; };
  const D1 = [-0.545, 0.839], D2 = [-0.545, -0.839];
  const para = (cx, cz, p, q) => [[cx - D1[0]*p/2 - D2[0]*q/2, cz - D1[1]*p/2 - D2[1]*q/2], [cx + D1[0]*p/2 - D2[0]*q/2, cz + D1[1]*p/2 - D2[1]*q/2],
                                 [cx + D1[0]*p/2 + D2[0]*q/2, cz + D1[1]*p/2 + D2[1]*q/2], [cx - D1[0]*p/2 + D2[0]*q/2, cz - D1[1]*p/2 + D2[1]*q/2]];
  const tones = [skinL, skinD, skinL2, skinD2, skinL];
  const patchField = (dir, ok, step, prob) => {
    for(let i=-40;i<=40;i++) for(let j=-40;j<=40;j++){
      const cx = 1.0 + (D1[0]+D2[0])*0 + i*step*D1[0] + j*step*D2[0], cz = i*step*D1[1] + j*step*D2[1];
      if(Math.abs(cz) > HALF || cx > 10.5 || cx < -10.5) continue;
      const r = rnd(); if(r > prob) continue;
      const p = step*(0.45 + 0.45*rnd()), q = step*(0.45 + 0.45*rnd());
      const q4 = para(cx, cz, p, q);
      if(!q4.every(c => ok(c[0], c[1])) || !ok(cx, cz)) continue;
      quadDrape(q4, 0.012, tones[Math.floor(rnd()*tones.length)], dir, 2);
    }
  };
  patchField(1, okTop, 0.7, 0.85);
  patchField(-1, okBot, 0.75, 0.82);

  // fastener-strip rows along the front and rear spars (small taped squares)
  const sq = (x, z, r, dir, mat, ok) => { if(!ok(x,z)) return; quadDrape([[x+r,z],[x,z+r],[x-r,z],[x,z-r]], 0.022, mat, dir, 1); };
  [1,-1].forEach(dir => { const ok = dir > 0 ? okTop : okBot;
    for(let z = -25.6; z <= 25.6; z += 0.55){ const a = Math.abs(z);
      sq(xLE(z) - 0.16 - Math.min(0.55, chord(z)*0.3) - 0.32, z, 0.11, dir, fastM, ok);
      const dd = tesDepth(a); if(dd > 0) sq(xTE(z) + dd + 0.32, z, 0.11, dir, fastM, (x,zz) => sOf(x,zz) > 0.3);
    }
  });

  // saw-tooth access doors on the underside
  const sawDoor = (cx, cz, L, Wd) => { // parallelogram door with 33-degree ends, outlined
    const q = [[cx+L/2, cz-Wd/2],[cx+L/2-Wd*0.649, cz+Wd/2],[cx-L/2-Wd*0.649, cz+Wd/2],[cx-L/2, cz-Wd/2]];
    if(!q.every(c => okBot(c[0], c[1]))) return;
    quadDrape(q, 0.016, skinD2, -1, 2);
    q.forEach((p,i) => strip(p, q[(i+1)%4], 0.04, 0.024, groove, -1, 2));
  };
  [-1,1].forEach(sd => {
    [[8.6,0.9,1.0,0.6],[7.6,2.2,1.2,0.7],[3.0,3.6,1.4,0.8],[1.5,4.2,1.1,0.7],[0.2,8.2,1.6,0.9],[-1.5,9.6,1.2,0.7],[-3.2,10.6,1.3,0.7],
     [2.2,11.2,1.0,0.6],[-0.8,13.0,1.1,0.6],[-2.6,14.6,0.9,0.55],[0.6,16.0,0.8,0.5],[-3.2,18.0,0.9,0.5],[-5.6,20.4,0.8,0.45],
     [-1.8,6.4,1.0,0.6],[5.4,2.6,0.9,0.6],[-8.2,2.0,0.9,0.6]].forEach(([x,z,L,Wd]) => sawDoor(x, z*sd, L, Wd));
  });
  // and a few on top (avionics / engine access)
  const sawTop = (cx, cz, L, Wd) => {
    const q = [[cx+L/2, cz-Wd/2],[cx+L/2-Wd*0.649, cz+Wd/2],[cx-L/2-Wd*0.649, cz+Wd/2],[cx-L/2, cz-Wd/2]];
    if(!q.every(c => okTop(c[0], c[1]))) return;
    quadDrape(q, 0.016, skinD2, 1, 3);
    q.forEach((p,i) => strip(p, q[(i+1)%4], 0.04, 0.024, groove, 1, 3));
  };
  [-1,1].forEach(sd => {
    [[0.2,4.6,1.4,0.9],[-2.4,5.6,1.4,0.9],[3.6,1.0,1.0,0.6],[-0.6,1.0,1.2,0.6],[-3.4,1.1,1.2,0.6],[-6.2,1.0,1.0,0.6],
     [1.2,9.0,1.2,0.7],[-2.0,10.2,1.2,0.7],[-0.4,13.4,0.9,0.55],[-3.6,16.4,0.9,0.5]].forEach(([x,z,L,Wd]) => sawTop(x, z*sd, L, Wd));
  });

  // ---------- 10. intake extras ----------
  [-1,1].forEach(sd => {
    // auxiliary inlet doors on the hump behind the lip
    [NZC-0.75, NZC+0.75].forEach(zc => {
      const xc = xLip(zc) - 1.35, q = [[xc+0.38, (zc-0.28)*sd],[xc+0.38, (zc+0.28)*sd],[xc-0.38, (zc+0.28)*sd],[xc-0.38, (zc-0.28)*sd]];
      quadDrape(q, 0.02, skinD2, 1, 2); quadFrame(q, 0.05, 0.028, groove);
    });
    // duct splitter plates at the serration vertices
    [LIP[1][0], LIP[2][0]].forEach(z => {
      const x = xLip(z) - 0.26, yb = wingUp(x, z*sd), yt = wingUp(xLip(z), z*sd) + NH*nacBz(z)*nacBx(0) - 0.06;
      add(box(0.3, yt-yb, 0.03, 0.008), steel, x, (yt+yb)/2, z*sd);
    });
  });

  // ---------- 11. lights, antennas, air-data ports ----------
  [-1,1].forEach(sd => {
    const xt = xLE(26.2) - 0.35, yt = Y0(26.2);
    add(box(0.32, 0.07, 0.06, 0.015), sd > 0 ? navG : navR, xt, yt, 26.18*sd);
    add(box(0.18, 0.05, 0.05, 0.012), lampM, xTE(26.2) + 0.25, yt + 0.01, 26.17*sd);
    // formation light strips on the upper wing
    strip([xLE(17)-1.0, 17*sd], [xLE(17)-1.9, 17*sd], 0.08, 0.026, navG, 1, 2);
  });
  { // anti-collision beacons, top and bottom
    const yt = wingUp(-1.6, 0), yb = wingLo(1.4, 0);
    add(cyl(0.07, 0.1, 0.06, 12), steel, -1.6, yt + 0.02, 0);
    add(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI*2, 0, Math.PI/2), navR, -1.6, yt + 0.05, 0);
    add(cyl(0.1, 0.07, 0.06, 12), steel, 1.4, yb - 0.02, 0);
    const bb = add(new THREE.SphereGeometry(0.08, 12, 8, 0, Math.PI*2, Math.PI/2, Math.PI/2), navR, 1.4, yb - 0.05, 0);
  }
  const blade = (x, z, dir, h) => {
    const y = dir > 0 ? topY(x,z) : wingLo(x,z);
    add(box(0.34, 0.025, 0.12, 0.008), steel, x, y + dir*0.005, z);
    const b = add(box(0.26, h, 0.025, 0.008), steel, x - 0.04, y + dir*(h/2), z); b.rotation.z = 0.35*dir;
  };
  blade(2.6, 0, -1, 0.3); blade(-8.2, 0, -1, 0.22); blade(-4.4, 0, 1, 0.18); blade(8.4, 0, -1, 0.16);
  [[9.55,0.35],[9.55,-0.35],[9.1,0.7],[9.1,-0.7],[8.6,1.1],[8.6,-1.1]].forEach(([x,z]) => {
    quadDrape([[x+0.07,z],[x,z+0.07],[x-0.07,z],[x,z-0.07]], 0.024, duct, 1, 1);
    quadDrape([[x+0.07,z],[x,z+0.07],[x-0.07,z],[x,z-0.07]], 0.024, duct, -1, 1);
  });

  // ---------- 12. gear details ----------
  [-1,1].forEach(sd => {
    const xg = -3.4, zg = 6.1*sd, yU = wingLo(xg, zg), ay = 0.585;
    // well ribs and plumbing
    for(let k=0;k<6;k++){ const x = xg + 1.9 - k*0.8;
      strip([x, zg-0.95*sd], [x, zg+1.05*sd], 0.07, 0.022, steel, -1, 2); }
    [-0.55, 0.0, 0.55].forEach((dz,k) => {
      const z = zg + dz*sd, y = wingLo(xg, z) - 0.07;
      rod([xg+2.0, wingLo(xg+2.0,z)-0.07, z], [xg-2.1, wingLo(xg-2.1,z)-0.07, z], 0.025, k===1 ? chrome : steel, 6);
      [xg+2.0, xg-2.1, xg].forEach(x => add(box(0.06, 0.1, 0.08, 0.01), steel, x, wingLo(x,z)-0.04, z));
    });
    add(box(0.35, 0.22, 0.3, 0.04), steel, xg-1.9, wingLo(xg-1.9, zg)-0.1, zg);   // uplock
    add(box(0.18, 0.1, 0.12, 0.02), mats.red, xg-1.9, wingLo(xg-1.9, zg)-0.25, zg);
    // brake lines down the strut
    [-0.1, 0.1].forEach(dz => rod([xg-0.17, yU-0.6, zg+dz], [xg-0.17, ay+0.12, zg+dz], 0.015, steel, 5));
    [yU-0.9, ay+0.6].forEach(y => add(box(0.1, 0.05, 0.32, 0.01), steel, xg-0.12, y, zg));
    // remove-before-flight streamer on the side brace pin
    const pz = zg - 0.5*sd, py = ay + 1.35 + (yU - ay - 1.35)*0.4;
    add(box(0.05, 0.05, 0.05, 0.01), mats.red, xg, py, pz);
    add(box(0.02, 0.5, 0.09, 0.005), mats.red, xg, py - 0.27, pz);
  });
  { // nose gear extras: taxi/landing lights, well plumbing, crew ladder
    const xg = 5.2, ay = 0.465, yU = wingLo(xg, 0);
    [-1,1].forEach(sd => {
      add(box(0.2, 0.06, 0.24, 0.01), gearW, xg+0.2, ay+1.05, 0.09*sd);
      const h = add(cyl(0.09, 0.08, 0.16, 12), steel, xg+0.3, ay+1.05, 0.2*sd); h.rotation.z = Math.PI/2;
      const l = add(cyl(0.075, 0.075, 0.02, 12), lampM, xg+0.39, ay+1.05, 0.2*sd); l.rotation.z = Math.PI/2;
      rod([6.8, wingLo(6.8,0.5*sd)-0.06, 0.5*sd], [3.8, wingLo(3.8,0.5*sd)-0.06, 0.5*sd], 0.022, steel, 6);
      [6.8, 5.3, 3.8].forEach(x => add(box(0.06, 0.1, 0.08, 0.01), steel, x, wingLo(x,0.5*sd)-0.04, 0.5*sd));
    });
    for(let k=0;k<4;k++) strip([6.6 - k*0.85, -0.8], [6.6 - k*0.85, 0.8], 0.06, 0.022, steel, -1, 2);
    rod([xg-0.1, yU-0.5, 0.08], [xg-0.05, ay+0.2, 0.08], 0.014, steel, 5);
    // crew ladder (deployed from the hatch in the aft nose well)
    const top = [4.1, wingLo(4.1, 0) + 0.02], bot = [3.45, 0.03];
    [-0.24, 0.24].forEach(z => rod([top[0], top[1], z], [bot[0], bot[1], z], 0.025, gearW, 6));
    for(let k=1;k<=8;k++){ const t = k/9; const r = add(cyl(0.018, 0.018, 0.5, 6), steel, lerp(top[0],bot[0],t), lerp(top[1],bot[1],t), 0); r.rotation.x = Math.PI/2; }
    [-0.24, 0.24].forEach(z => add(box(0.12, 0.04, 0.08, 0.01), mats.rubber, bot[0], 0.03, z));
    add(box(0.5, 0.06, 0.6, 0.02), gearW, top[0], top[1] - 0.04, 0);
  }
  // ---------- 13. more skin detail ----------
  // trailing-edge RAM band, segmented
  for(let z = -26.0; z < 26.0; z += 0.66){ const z1 = Math.min(z+0.6, 26.05), a0 = Math.min(Math.abs(z),Math.abs(z1)), a1 = Math.max(Math.abs(z),Math.abs(z1));
    const crossBreak = TEP.some(p => p[0] > a0+0.01 && p[0] < a1-0.01) || (z < 0 && z1 > 0); if(crossBreak) continue;
    [1,-1].forEach(dir => { if(dir > 0 && a1 > 3.6 && a0 < 7.0) return;
      drape((u,v) => { const zz = lerp(z,z1,v); return [xTE(zz) + 0.04 + u*Math.min(0.3, chord(zz)*0.2), zz]; }, 1, 2, 0.02, edgeM, dir); });
  }
  // third fastener row at mid-chord, and rows around the cabin and hump bases
  [1,-1].forEach(dir => { const ok = dir > 0 ? okTop : okBot;
    for(let z = -25.4; z <= 25.4; z += 0.6) sq(xLE(z) - 0.46*chord(z), z, 0.1, dir, fastM, ok); });
  [-1,1].forEach(sd => {
    for(let x = 7.4; x > -9.4; x -= 0.55) sq(x, 2.47*sd, 0.09, 1, fastM, okTop);
    [NZC-NW+0.18, NZC+NW-0.18].forEach(z => { for(let x = xLip(z) - 0.9; x > XE + 0.5; x -= 0.5) sq(x, z*sd, 0.09, 1, fastM, okTop); });
  });
  // more saw-tooth underside panels
  [-1,1].forEach(sd => {
    [[6.4,4.0,1.0,0.6],[4.4,6.0,1.1,0.6],[2.8,7.8,1.0,0.6],[-6.6,9.0,1.0,0.6],[-8.4,4.2,0.9,0.55],[4.6,9.4,0.8,0.5],[1.6,12.6,0.9,0.5],
     [-4.6,12.4,1.0,0.55],[-1.2,17.4,0.8,0.5],[-3.6,20.2,0.7,0.45],[-5.8,23.4,0.6,0.4],[3.4,13.8,0.7,0.45],[-7.4,16.6,0.8,0.45],[9.2,0.3,0.6,0.35]].forEach(([x,z,L,Wd]) => sawDoor(x, z*sd, L, Wd));
  });
  // fastener rows framing the weapon bays and gear wells, fuel vents, extra top access doors
  const okAny = () => true;
  [-1,1].forEach(sd => {
    for(let x = -0.1; x > -7.4; x -= 0.5){ sq(x, 2.86*sd, 0.08, -1, fastM, okAny); sq(x-0.3, 0.12*sd, 0.07, -1, fastM, okAny); }
    [4.45, 7.75].forEach(z => { for(let x = -0.9; x > -6.1; x -= 0.5) sq(x, z*sd, 0.08, -1, fastM, okAny); });
    [[-8.0,8.6],[-7.2,12.0],[-6.0,16.2],[-8.6,20.8],[-8.9,3.1]].forEach(([x,z]) => {
      const y = wingLo(x, z*sd);
      add(box(0.22, 0.04, 0.12, 0.01), steel, x, y - 0.01, z*sd);
      add(box(0.12, 0.08, 0.05, 0.01), steel, x - 0.03, y - 0.05, z*sd);
    });
    [[4.2,3.9,0.9,0.5],[2.0,7.4,1.0,0.55],[-4.8,8.4,1.1,0.6],[-6.6,13.0,0.8,0.5],[0.4,18.4,0.7,0.45],[-5.6,21.4,0.6,0.4],[3.6,11.6,0.8,0.5]].forEach(([x,z,L,Wd]) => sawTop(x, z*sd, L, Wd));
  });
}});
