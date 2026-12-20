registerVehicle({ id:'b52h', name:'Boeing B-52H Stratofortress', nation:'United States', role:'Long-range strategic bomber', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats} = K;
  const team = mats.team;
  const PI = Math.PI, V3 = THREE.Vector3;
  const SM = {flatShading:false};

  // ---------- materials: USAF gunship grey ----------
  const grey   = paint(0x5b6064, SM);
  const greyL  = paint(0x63686c, SM);
  const greyD  = paint(0x4e5357, SM);
  const lineM  = M(0x43474a, {roughness:0.9});
  const radome = paint(0x45494c, SM);
  const metal  = M(0x77716a, {metalness:0.35, roughness:0.5, flatShading:false});
  const burnt  = M(0x3d3833, {metalness:0.3, roughness:0.6, flatShading:false});
  const darkIn = M(0x17191a, {flatShading:false});
  const rubber = M(0x161616, {roughness:0.95, flatShading:false});
  const tread  = M(0x0e0e0e, {roughness:1});
  const hubM   = M(0x9a9ea0, {roughness:0.55, flatShading:false});
  const hubD   = M(0x55595b, {roughness:0.6, flatShading:false});
  const strutM = M(0xa8acae, {metalness:0.4, roughness:0.4, flatShading:false});
  const glass  = M(0x1d4a63, {roughness:0.2, metalness:0.15, flatShading:false});
  const lampW  = M(0xf4f1e8, {emissive:new THREE.Color(0x333330)});
  const redL   = M(0xd02a1a, {emissive:new THREE.Color(0x401008)});
  const grnL   = M(0x2ac04a, {emissive:new THREE.Color(0x0a3010)});
  const bombM  = paint(0x5f6446, SM);
  const kitM   = paint(0x7d8184, SM);
  const yel    = M(0xc9a227);
  const wickM  = M(0x222222);

  // ---------- generic surface builders ----------
  function finishGeo(pos, idx, uv){
    let vol = 0;
    for(let i=0;i<idx.length;i+=3){
      const a=idx[i]*3,b=idx[i+1]*3,c=idx[i+2]*3;
      vol += pos[a]*(pos[b+1]*pos[c+2]-pos[b+2]*pos[c+1]) - pos[a+1]*(pos[b]*pos[c+2]-pos[b+2]*pos[c]) + pos[a+2]*(pos[b]*pos[c+1]-pos[b+1]*pos[c]);
    }
    if(vol < 0) for(let i=0;i<idx.length;i+=3){ const t=idx[i+1]; idx[i+1]=idx[i+2]; idx[i+2]=t; }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    if(!uv){ uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]*0.3+pos[i+2]*0.2, pos[i+1]*0.3+pos[i+2]*0.2); }
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  // closed lofted body: fn(u,v) -> [x,y,z]; v wraps around; optional flat caps at both ends
  function loft(fn, nu, nv, mat, capA, capB){
    const pos=[], idx=[];
    for(let i=0;i<=nu;i++) for(let j=0;j<nv;j++){ const p=fn(i/nu, j/nv); pos.push(p[0],p[1],p[2]); }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      const j1=(j+1)%nv, a=i*nv+j, b=i*nv+j1, c=(i+1)*nv+j1, d=(i+1)*nv+j;
      idx.push(a,b,c, a,c,d);
    }
    const cap = (i, rev) => {
      let cx=0,cy=0,cz=0; const base=pos.length/3;
      for(let j=0;j<nv;j++){ const k=(i*nv+j)*3; cx+=pos[k]; cy+=pos[k+1]; cz+=pos[k+2]; }
      pos.push(cx/nv, cy/nv, cz/nv);
      for(let j=0;j<nv;j++){ const k=(i*nv+j)*3; pos.push(pos[k],pos[k+1],pos[k+2]); }
      for(let j=0;j<nv;j++){ const a=base+1+j, b=base+1+(j+1)%nv; rev ? idx.push(base,a,b) : idx.push(base,b,a); }
    };
    if(capA) cap(0, false);
    if(capB) cap(nu, true);
    return add(finishGeo(pos, idx), mat);
  }
  // thin shell glued onto a surface: fn(u,v,d) -> [x,y,z], d = offset off the surface
  function shell(fn, nu, nv, mat, th=0.02, d0=0.004){
    const pos=[], idx=[];
    const P = (u,v,d) => { const p=fn(u,v,d); pos.push(p[0],p[1],p[2]); return pos.length/3-1; };
    const O=[], I=[];
    for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ O.push(P(i/nu,j/nv,d0+th)); }
    for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ I.push(P(i/nu,j/nv,d0)); }
    const id = (i,j) => i*(nv+1)+j;
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){
      idx.push(O[id(i,j)],O[id(i+1,j)],O[id(i+1,j+1)], O[id(i,j)],O[id(i+1,j+1)],O[id(i,j+1)]);
      idx.push(I[id(i,j)],I[id(i+1,j+1)],I[id(i+1,j)], I[id(i,j)],I[id(i,j+1)],I[id(i+1,j+1)]);
    }
    const edge = (list) => { for(let k=0;k<list.length-1;k++){
      const [i0,j0]=list[k], [i1,j1]=list[k+1];
      const a=P(i0/nu,j0/nv,d0+th), b=P(i1/nu,j1/nv,d0+th), c=P(i1/nu,j1/nv,d0), d=P(i0/nu,j0/nv,d0);
      idx.push(a,b,c, a,c,d);
    }};
    const e1=[],e2=[],e3=[],e4=[];
    for(let i=0;i<=nu;i++){ e1.push([i,0]); e3.push([nu-i,nv]); }
    for(let j=0;j<=nv;j++){ e2.push([nu,j]); e4.push([0,nv-j]); }
    edge(e1); edge(e2); edge(e3); edge(e4);
    return add(finishGeo(pos, idx), mat);
  }
  const _up = new V3(0,1,0), _ax = new V3(1,0,0);
  function rod(p0, p1, r, mat, seg=8, r1){
    const a=new V3(...p0), b=new V3(...p1), d=b.clone().sub(a), L=d.length();
    const m = add(cyl(r1===undefined?r:r1, r, L, seg), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(_up, d.normalize());
    return m;
  }
  function bar(p0, p1, w, h, mat){
    const a=new V3(...p0), b=new V3(...p1), d=b.clone().sub(a), L=d.length();
    const m = add(new THREE.BoxGeometry(L, h, w), mat, (a.x+b.x)/2, (a.y+b.y)/2, (a.z+b.z)/2);
    m.quaternion.setFromUnitVectors(_ax, d.normalize());
    return m;
  }
  const lerp = (a,b,t) => a+(b-a)*t;
  const sstep = t => { t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };

  // ================= FUSELAGE =================
  // slab-sided superellipse sections; nose at +24.25, tail at -24.25
  const NEx = x => x > 16 ? lerp(3.4, 2.05, sstep((x-16)/7.5)) : (x < -14 ? lerp(3.4, 2.4, sstep((-14-x)/9)) : 3.4);
  function fus(x){
    let hw = 1.46, yb = 2.0, yt = 5.45;
    if(x > 15) yt = 5.45 + 0.25*sstep((x-15)/4);
    if(x > 20.3) yt = lerp(5.7, 5.05, (x-20.3)/1.2);
    if(x > 21.5){ const e = Math.sqrt(Math.max(0, 1-((x-21.5)/2.75)**2)); yt = 3.3 + 1.75*e; }
    if(x > 19){ const e = Math.sqrt(Math.max(0, 1-((x-19)/5.25)**2)); hw = 1.46*e; }
    if(x > 19.5){ const e = Math.sqrt(Math.max(0, 1-((x-19.5)/4.75)**2)); yb = 3.3 - 1.3*e; }
    if(x < -6){
      const t = Math.min(1, (-6-x)/17.6);
      hw = 1.46 - 0.96*Math.pow(t,1.6); yb = 2.0 + 2.5*Math.pow(t,1.7); yt = 5.45 - 0.45*t*t;
    }
    if(x < -23.6){
      const e = Math.sqrt(Math.max(0, 1-((-23.6-x)/0.66)**2)), yc=(yb+yt)/2, b=(yt-yb)/2;
      hw *= e; yb = yc - b*e; yt = yc + b*e;
    }
    return {hw, yb, yt, yc:(yb+yt)/2, b:(yt-yb)/2};
  }
  // point on the fuselage at station x, polar angle ph (0 = right side, +PI/2 = top), offset d
  function F(x, ph, d=0){
    const s = fus(x), a = Math.max(1e-4, s.hw + d), b = Math.max(1e-4, s.b + d);
    const c = Math.cos(ph), sn = Math.sin(ph), NE = NEx(x);
    const r = Math.pow(Math.pow(Math.abs(c)/a, NE) + Math.pow(Math.abs(sn)/b, NE), -1/NE);
    return [x, s.yc + r*sn, r*c];
  }
  const XN = 24.25, XT = -24.25;
  const fx = u => { // denser sampling at nose and tail
    const s = u < 0.12 ? XN - (u/0.12)*4.5 : (u > 0.94 ? -22.0 - ((u-0.94)/0.06)*2.25 : lerp(XN-4.5, -22.0, (u-0.12)/0.82));
    return s;
  };
  loft((u,v) => F(fx(u), v*2*PI), 170, 56, grey);

  // dark radome nose cap
  shell((u,v,d) => F(lerp(23.0, 24.2, u), v*2*PI, d), 10, 40, radome, 0.015, 0.005);
  // radome joint ring
  shell((u,v,d) => F(lerp(22.92, 23.0, u), v*2*PI, d), 1, 40, lineM, 0.02, 0.004);

  // fuselage strip helpers
  const fStrip = (x0, x1, ph, w, mat, th=0.016) => {
    const r = Math.max(0.6, fus((x0+x1)/2).hw); const dp = w/r/2;
    return shell((u,v,d) => F(lerp(x0,x1,u), ph-dp+2*dp*v, d), Math.max(1, Math.round(Math.abs(x1-x0)/0.5)), 1, mat, th);
  };
  const fRing = (x, ph0, ph1, w, mat, th=0.016) => shell((u,v,d) => F(x - w/2 + w*u, lerp(ph0,ph1,v), d), 1, 12, mat, th);
  const fPanel = (x0, x1, ph0, ph1, mat, th=0.014) => shell((u,v,d) => F(lerp(x0,x1,u), lerp(ph0,ph1,v), d), 3, 3, mat, th);
  const D = PI/180;

  // --- cockpit glazing: windshield panes on the sloped step, side windows, eyebrow windows ---
  const wsx0 = 20.38, wsx1 = 21.42;
  const paneBands = [[62,88],[92,118],[38,60],[120,142]];
  paneBands.forEach(([a,b]) => shell((u,v,d) => F(lerp(wsx0, wsx1, u), lerp(a,b,v)*D, d), 4, 4, glass, 0.012, 0.004));
  // windshield frames (posts and sills)
  [37, 61, 90, 119, 143].forEach(a => shell((u,v,d) => F(lerp(wsx0-0.04, wsx1+0.04, u), (a-1.4+2.8*v)*D, d), 4, 1, greyD, 0.03, 0.002));
  [wsx0, wsx1].forEach(x => shell((u,v,d) => F(x-0.05+0.1*u, lerp(35,145,v)*D, d), 1, 14, greyD, 0.03, 0.002));
  // side windows behind the windshield (both sides) and eyebrow windows on the roof
  [[19.35,20.25,18,34],[19.35,20.25,146,162],[18.3,19.15,22,32],[18.3,19.15,148,158]].forEach(([x0,x1,a,b]) => {
    shell((u,v,d) => F(lerp(x0,x1,u), lerp(a,b,v)*D, d), 3, 3, glass, 0.012, 0.004);
    shell((u,v,d) => F(lerp(x0-0.06,x1+0.06,u), lerp(a-2,b+2,v)*D, d), 3, 3, greyD, 0.008, 0.001);
  });
  [[19.5,20.2,60,74],[19.5,20.2,106,120],[19.5,20.2,80,100]].forEach(([x0,x1,a,b]) => {
    shell((u,v,d) => F(lerp(x0,x1,u), lerp(a,b,v)*D, d), 3, 3, glass, 0.012, 0.004);
  });
  // lower-deck small windows (navigator stations) both sides
  [17.2, 16.2].forEach(x => [8, 172].forEach(a => {
    shell((u,v,d) => F(x-0.18+0.36*u, (a-4+8*v)*D, d), 2, 2, glass, 0.012, 0.004);
  }));
  // crew entry hatch outline (belly, forward left) + escape hatch outlines on the roof
  fPanel(18.0, 19.1, -112*D, -88*D, greyD);
  [[17.6,18.5,72,86],[17.6,18.5,94,108],[15.6,16.5,82,98]].forEach(([x0,x1,a,b]) => fPanel(x0,x1,a*D,b*D,greyD));

  // --- panel lines: longitudinal seams split into skin panels, frame lines ---
  const longPh = [-62, -28, -6, 186, 26, 58, 78, 102, 122, 154, 208, 242];
  const step = 0.85;
  for(let x = 19.0; x > -22.6; x -= step){
    longPh.forEach(a => {
      const x1 = x - step + 0.12;
      if(x1 < -22.8) return;
      if(a > 60 && a < 120 && x > 15.5 && x < 18.6) return; // keep slipway area clean
      fStrip(x, x1, a*D, 0.045, lineM, 0.012);
    });
  }
  // frame lines (every other station) on both sides, between the longitudinal seams
  for(let x = 18.4; x > -22; x -= step*2){
    fRing(x, -26*D, 24*D, 0.045, lineM, 0.012);
    fRing(x, 156*D, 206*D, 0.045, lineM, 0.012);
  }
  // access panels on the sides and belly
  const ap = [[13.2,-14,-6],[11.8,-14,-6],[4.5,-20,-10],[2.1,-20,-10],[-3.5,-16,-6],[-11.2,-18,-8],[-14.5,-18,-8],[-17.8,-14,-4],[14.5,36,46],[9.0,36,46],[-1.0,36,46],[-9.5,36,46],[-16.0,34,44],[12.0,-48,-38],[-4.8,-48,-38],[-12.6,-48,-38]];
  ap.forEach(([x,a,b]) => {
    fPanel(x-0.32, x+0.32, a*D, b*D, greyD);
    fPanel(x-0.32, x+0.32, (180-b)*D, (180-a)*D, greyD);
  });
  // bomb bay doors outline on the belly
  [[5.6,-6.1]].forEach(([x0,x1]) => {
    fStrip(x0, x1, -78*D, 0.05, lineM, 0.012);
    fStrip(x0, x1, -102*D, 0.05, lineM, 0.012);
    fStrip(x0, x1, -90*D, 0.04, lineM, 0.012);
    [x0, (x0+x1)/2, x1].forEach(x => fRing(x, -103*D, -77*D, 0.05, lineM, 0.012));
    for(let k=0;k<5;k++){ const x = lerp(x0-0.6, x1+0.6, k/4); [-78, -102].forEach(a => { const p = F(x, a*D, 0.0); add(box(0.25, 0.08, 0.08, 0.02), greyD, p[0], p[1], p[2]); }); }
  });
  // forward avionics/gear well door outlines
  [[10.4,7.0],[-5.4,-8.8]].forEach(([x0,x1]) => [-1,1].forEach(s => {
    const a = s>0 ? -60 : -120;
    fPanel(x1, x0, (a-6)*D, (a+6)*D, greyD);
  }));

  // --- team-colour band: segmented along both fuselage sides, following the taper ---
  for(let i=0;i<13;i++){
    const x0 = 16.6 - i*2.45, x1 = x0 - 2.05;
    shell((u,v,d) => F(lerp(x0,x1,u), lerp(9,26,v)*D, d), 4, 3, team, 0.02, 0.006);
    shell((u,v,d) => F(lerp(x0,x1,u), lerp(154,171,v)*D, d), 4, 3, team, 0.02, 0.006);
  }

  // top and belly frame lines, belly keel seam
  for(let x = 14.6; x > -21.5; x -= 1.7){
    fRing(x, 60*D, 120*D, 0.045, lineM, 0.012);
    if(!(x < 5.4 && x > -6.3)) fRing(x, -122*D, -58*D, 0.045, lineM, 0.012);
  }
  for(let x = 19.2; x > -22.4; x -= 1.7){ if(x < 6.0 && x > -6.5) continue; fStrip(x, x - 1.55, -90*D, 0.045, lineM, 0.012); }
  // ECM / comms antenna blisters along the lower fuselage sides and belly
  [[14.2,-40],[10.2,-44],[3.2,-36],[-2.6,-36],[-9.4,-40],[-13.0,-42],[-16.4,-30],[-19.2,-24]].forEach(([x,a]) => [a, 180-a].forEach(aa => {
    const p = F(x, aa*D, 0), n = F(x, aa*D, 0.5);
    const nx = n[1]-p[1], nz = n[2]-p[2];
    const bl = add(new THREE.SphereGeometry(0.22, 12, 8), greyL, p[0], p[1], p[2]);
    bl.scale.set(2.2, 0.8, 0.8);
    add(box(0.5, 0.06, 0.06, 0.015), greyD, p[0], p[1] + nx*0.3, p[2] + nz*0.3);
  }));
  // static ports and vents
  [[20.2,-2],[19.8,-6],[18.8,-20],[9.6,-52],[-4.2,-52],[-18.6,-12]].forEach(([x,a]) => [a, 180-a].forEach(aa => {
    const p = F(x, aa*D, 0.0), q = F(x, aa*D, 0.04);
    const c = add(cyl(0.06, 0.06, 0.04, 10), lineM, (p[0]+q[0])/2, (p[1]+q[1])/2, (p[2]+q[2])/2);
    c.rotation.x = PI/2 - aa*D * (aa > 90 || aa < -90 ? 1 : 1); c.rotation.order = 'XYZ';
    c.quaternion.setFromUnitVectors(_up, new V3(0, q[1]-p[1], q[2]-p[2]).normalize());
  }));
  // --- air-refuelling slipway behind the cockpit (UARRSI) ---
  shell((u,v,d) => F(lerp(15.8, 18.2, u), lerp(80,100,v)*D, d), 4, 3, greyD, 0.014, 0.004);
  shell((u,v,d) => F(lerp(16.2, 17.8, u), lerp(85,95,v)*D, d), 3, 2, darkIn, 0.018, 0.004);
  [[18.2,22.0,90],[15.0,15.75,90]].forEach(([x0,x1,a]) => fStrip(x0 < x1 ? x1 : x0, x0 < x1 ? x0 : x1, a*D, 0.07, lampW, 0.014));
  [84, 96].forEach(a => fStrip(18.4, 20.2, a*D, 0.05, lampW, 0.012));

  // --- EVS chin turrets (FLIR + low-light TV) ---
  [-0.48, 0.48].forEach((z,i) => {
    const t = add(new THREE.SphereGeometry(0.4, 18, 12, 0, 2*PI, 0, PI/2), greyL, 21.9, 2.38, z);
    t.rotation.x = PI; t.scale.set(1.25, 1, 1);
    add(cyl(0.42, 0.42, 0.1, 18), greyD, 21.9, 2.4, z).scale.set(1.25,1,1);
    const w = add(box(0.06, 0.18, 0.24, 0.02), glass, 22.36, 2.18, z);
    w.rotation.z = -0.5;
    add(cyl(0.05, 0.05, 0.05, 8), darkIn, 21.6, 2.0, z);
  });
  // pitot probes and AoA vanes on the nose sides
  [-1, 1].forEach(s => {
    const p = F(21.8, s>0 ? 8*D : 172*D);
    add(box(0.18, 0.12, 0.06, 0.02), greyD, p[0], p[1], p[2]);
    rod([p[0], p[1], p[2]+s*0.02], [p[0]+0.55, p[1], p[2]+s*0.1], 0.02, metal, 6);
    const q = F(20.9, s>0 ? -12*D : 192*D);
    add(cyl(0.05, 0.05, 0.04, 8), greyD, q[0], q[1], q[2] + s*0.01).rotation.x = PI/2;
    bar([q[0], q[1], q[2]+s*0.02], [q[0]+0.16, q[1]+0.02, q[2]+s*0.05], 0.015, 0.06, metal);
  });

  // --- crew ladder down from the open entry hatch ---
  {
    const hz = -0.42;
    const door = add(box(1.0, 0.05, 0.62, 0.015), grey, 18.55, 1.62, hz - 0.05);
    door.rotation.z = 1.1; door.position.set(18.1, 1.55, hz);
    rod([18.05, 2.0, hz], [18.05, 1.15, hz], 0.04, strutM, 6);
    [-0.24, 0.24].forEach(dz => rod([18.75, 2.0, hz+dz], [19.55, 0.04, hz+dz], 0.03, strutM, 6));
    for(let k=1;k<7;k++){ const t=k/7; rod([lerp(18.75,19.55,t), lerp(2.0,0.04,t), hz-0.24], [lerp(18.75,19.55,t), lerp(2.0,0.04,t), hz+0.24], 0.02, strutM, 5); }
    [-0.24, 0.24].forEach(dz => add(box(0.12, 0.04, 0.08, 0.01), rubber, 19.55, 0.02, hz+dz));
  }

  // --- antennas (blade + base), beacons ---
  const blade = (x, top, s=1, z=0, h=0.45) => {
    const ph = top ? 90*D : -90*D;
    const p = F(x, ph);
    const y = p[1];
    add(box(0.5, 0.05, 0.16, 0.015), greyD, x, y + (top?0.01:-0.01), z);
    const b = add(box(0.32, h, 0.05, 0.015), greyD, x - 0.06, y + (top?1:-1)*h/2, z);
    b.rotation.z = top ? 0.35 : -0.35;
  };
  [17.2, 13.6, 10.9, 3.6, -1.8, -7.5, -11.0].forEach((x,i) => blade(x, true, 1, 0, i%2 ? 0.35 : 0.5));
  [15.4, 12.6, 1.0, -9.8, -13.4, -16.8].forEach((x,i) => blade(x, false, 1, 0, i%2 ? 0.3 : 0.42));
  // dorsal UHF/satcom fairings
  [[6.4, 0.9],[-14.2, 0.7]].forEach(([x,l]) => {
    const p = F(x, 90*D);
    const f = add(new THREE.SphereGeometry(0.4, 16, 8, 0, 2*PI, 0, PI/2), greyL, x, p[1]-0.05, 0);
    f.scale.set(l*1.8, 0.5, 0.9);
  });
  // anti-collision beacons
  [[12.4, true],[11.6, false]].forEach(([x, top]) => {
    const p = F(x, top ? 90*D : -90*D);
    add(cyl(0.14, 0.16, 0.08, 12), greyD, x, p[1] + (top?0.02:-0.02), 0);
    const l = add(new THREE.SphereGeometry(0.11, 12, 8, 0, 2*PI, 0, PI/2), redL, x, p[1] + (top?0.06:-0.06), 0);
    if(!top) l.rotation.x = PI;
  });

  // ================= WING =================
  const SEMI = 28.2;
  const wle = z => 7.25 - Math.abs(z)*0.7536;
  const wch = z => 11 - 7.7*Math.abs(z)/SEMI;
  const wycl = z => 5.35 - 2.0*Math.pow(Math.abs(z)/SEMI, 2);
  const wtr = z => 0.105 - 0.035*Math.abs(z)/SEMI;
  const naca = u => { u=Math.max(0,Math.min(1,u)); return 5*(0.2969*Math.sqrt(u) - 0.126*u - 0.3516*u*u + 0.2843*u*u*u - 0.1036*u*u*u*u); };
  const W = (z, u, side, d=0) => { const c = wch(z); return [wle(z) - u*c, wycl(z) + side*(naca(u)*wtr(z)*c + d), z]; };
  const foil = v => { const th = v*2*PI; return [(1+Math.cos(th))/2, Math.sin(th) >= 0 ? 1 : -1]; };
  loft((u,v) => { const z = -SEMI + 2*SEMI*u; const [uc, s] = foil(v); return W(z, uc, s); }, 72, 40, grey, true, true);
  // wing-root fairing blending the wing into the top of the fuselage
  [-1,1].forEach(s => {
    shell((u,v,dd) => { const x = lerp(wle(1.6)+0.6, wle(1.6)-wch(1.6)-0.4, u); const p = F(x, lerp(40, 75, v)*D, dd*Math.pow(Math.sin(PI*u), 0.6)*(0.25 + 0.75*v)); return [p[0], p[1], s*p[2]]; }, 16, 4, grey, 0.18, 0.0);
  });

  // wing strips
  const wSpan = (z0, z1, u0, side, w, mat, th=0.014) => shell((u,v,d) => { const z = lerp(z0,z1,u); const du = w/wch(z)/2; return W(z, u0-du+2*du*v, side, d); }, Math.max(1, Math.round(Math.abs(z1-z0)/0.6)), 1, mat, th);
  const wChord = (z, u0, u1, side, w, mat, th=0.014) => shell((u,v,d) => W(z - w/2 + w*v, lerp(u0,u1,u), side, d), 6, 1, mat, th);
  const wPanel = (z0, z1, u0, u1, side, mat, th=0.014) => shell((u,v,d) => W(lerp(z0,z1,u), lerp(u0,u1,v), side, d), Math.max(3, Math.round(Math.abs(z1-z0)/0.5)), 3, mat, th);

  [-1, 1].forEach(sd => {
    const Z = z => sd*z;
    // spanwise panel seams (front spar, mid, rear spar, flap hinge), split into skin panels
    for(let z = 1.7; z < 27.6; z += 0.8){
      const z1 = Math.min(28.0, z + 0.7);
      [0.08, 0.22, 0.36, 0.5].forEach(u0 => { wSpan(Z(z), Z(z1), u0, 1, 0.05, lineM, 0.012); wSpan(Z(z), Z(z1), u0, -1, 0.05, lineM, 0.012); });
      wChord(Z(z), 0.03, 0.78, 1, 0.045, lineM, 0.012);
      wChord(Z(z), 0.03, 0.78, -1, 0.045, lineM, 0.012);
    }
    // leading-edge skin joint and inboard walkway lines
    for(let z = 1.9; z < 27.8; z += 0.8) wSpan(Z(z), Z(Math.min(28.0, z + 0.7)), 0.025, 1, 0.04, lineM, 0.012);
    for(let z = 2.0; z < 15.0; z += 1.6) [0.27, 0.43].forEach(u0 => wSpan(Z(z), Z(z + 0.8), u0, 1, 0.035, greyL, 0.01));
    // vortex generators on the upper surface
    for(let z = 3.0; z < 26.5; z += 0.55){
      const p = W(Z(z), 0.2, 1, 0);
      const vg = add(box(0.24, 0.1, 0.015, 0.004), greyD, p[0], p[1] + 0.04, p[2]);
      vg.rotation.y = ((Math.round(z/0.55))%2 ? 0.3 : -0.3);
    }
    // spoilers (7 per wing) and flaps (inboard/outboard, split around the engine exhaust)
    for(let k=0;k<7;k++){
      const z0 = 4.4 + k*1.95, z1 = z0 + 1.75;
      wPanel(Z(z0), Z(z1), 0.6, 0.72, 1, greyD, 0.016);
    }
    [[1.9,6.6],[6.8,11.8],[12.0,16.2],[16.4,19.6]].forEach(([z0,z1]) => {
      wPanel(Z(z0), Z(z1), 0.78, 0.985, 1, greyL, 0.018);
      wPanel(Z(z0), Z(z1), 0.78, 0.985, -1, greyL, 0.018);
      // flap tracks / hinge fairings underneath
      [z0+0.6, z1-0.6].forEach(zz => {
        const a = W(Z(zz), 0.7, -1, 0), b = W(Z(zz), 1.0, -1, 0);
        const fl = add(box(Math.abs(b[0]-a[0])+0.3, 0.22, 0.2, 0.05), greyD, (a[0]+b[0])/2 - 0.1, (a[1]+b[1])/2 - 0.08, Z(zz));
        fl.rotation.z = Math.atan2(b[1]-a[1], b[0]-a[0]) + PI;
      });
    });
    // outboard trailing-edge strip (wing tip section, no flaps) and static dischargers
    wPanel(Z(19.8), Z(27.6), 0.82, 0.985, 1, greyD, 0.012);
    for(let z = 19.0; z < 28.0; z += 1.25){
      const p = W(Z(z), 0.99, 0, 0);
      const w = rod([p[0]+0.05, p[1], p[2]], [p[0]-0.42, p[1], p[2]], 0.015, wickM, 4);
    }
    // fuel access panels and filler caps on the upper surface
    [4, 7.5, 11, 14.2, 19.5, 23.2].forEach(z => {
      wPanel(Z(z-0.4), Z(z+0.4), 0.36, 0.46, 1, greyD, 0.012);
      const p = W(Z(z), 0.44, 1, 0);
      add(cyl(0.09, 0.09, 0.04, 10), metal, p[0]+0.25, p[1]+0.02, p[2]);
    });
    [5, 9, 13, 17, 21].forEach(z => wPanel(Z(z-0.35), Z(z+0.35), 0.15, 0.3, -1, greyD, 0.012));
    [3.4, 7.8, 12.6, 15.8, 20.5, 24.4].forEach(z => { const p = W(Z(z), 0.6, -1, 0); rod([p[0], p[1]+0.02, p[2]], [p[0]-0.12, p[1]-0.2, p[2]], 0.02, metal, 5); });
    [4.25, 9.3, 14.1, 18.0].forEach(z => wChord(Z(z), 0.78, 0.985, 1, 0.04, lineM, 0.024));
    [4.25, 9.3, 14.1, 18.0].forEach(z => wChord(Z(z), 0.78, 0.985, -1, 0.04, lineM, 0.024));
    // team band near each wingtip (wraps upper and lower surface)
    shell((u,v,d) => W(Z(lerp(25.9, 26.9, u)), (1-Math.cos(PI*v))/2, 1, d), 3, 26, team, 0.02, 0.008);
    shell((u,v,d) => W(Z(lerp(25.9, 26.9, u)), (1-Math.cos(PI*v))/2, -1, d), 3, 26, team, 0.02, 0.008);
    // navigation light on the tip
    const tp = W(Z(SEMI), 0.25, 0, 0);
    add(box(0.35, 0.12, 0.06, 0.02), sd>0 ? grnL : redL, tp[0], tp[1], tp[2] + sd*0.02);
    const tp2 = W(Z(SEMI), 0.85, 0, 0);
    add(box(0.18, 0.08, 0.05, 0.02), lampW, tp2[0], tp2[1], tp2[2] + sd*0.02);
  });

  // ================= ENGINES: four twin TF33 pods =================
  const nacProf = [[0.44,0.34],[0.5,0.06],[0.57,0],[0.64,0.09],[0.68,0.35],[0.7,1.0],[0.7,2.5],[0.67,3.1],[0.63,3.32],[0.6,3.34],[0.53,3.38],[0.51,3.8],[0.47,4.6],[0.41,5.22],[0.37,5.3]].map(([r,y]) => new THREE.Vector2(r,y));
  const nacGeo = new THREE.LatheGeometry(nacProf, 28);
  const nacMat = paint(0x5b6064, Object.assign({side:THREE.DoubleSide}, SM));
  function nacelle(x, y, z){
    const g = group(x, y, z);
    const n = add(nacGeo, nacMat, 0, 0, 0, g); n.rotation.z = PI/2;
    // intake lip, fan face, spinner, fan blades
    const lip = add(new THREE.TorusGeometry(0.535, 0.045, 8, 28), metal, -0.01, 0, 0, g); lip.rotation.y = PI/2;
    const ff = add(cyl(0.47, 0.47, 0.04, 24), darkIn, -0.36, 0, 0, g); ff.rotation.z = PI/2;
    const sp = add(cyl(0.02, 0.15, 0.28, 14), metal, -0.2, 0, 0, g); sp.rotation.z = -PI/2;
    for(let k=0;k<24;k++){
      const a = k/24*2*PI;
      const bl = add(new THREE.BoxGeometry(0.03, 0.32, 0.09), burnt, -0.31, Math.cos(a)*0.3, Math.sin(a)*0.3, g);
      bl.rotation.set(a, 0.55, 0, 'XYZ');
    }
    // fan exhaust annulus and inner ring
    const fr = add(new THREE.TorusGeometry(0.565, 0.035, 6, 28), darkIn, -3.36, 0, 0, g); fr.rotation.y = PI/2;
    // cowl seams and latches
    [-1.1, -2.6].forEach(xx => { const r = add(new THREE.TorusGeometry(0.703, 0.012, 4, 30), lineM, xx, 0, 0, g); r.rotation.y = PI/2; });
    for(let k=0;k<4;k++) [0.6, 2.2, 4.0].forEach(a => {
      add(box(0.16, 0.035, 0.035, 0.01), lineM, -1.6 - k*0.3, Math.sin(a+PI)*0.695, Math.cos(a+PI)*0.695, g).rotation.x = -a;
    });
    // core nozzle: burnt metal petals and exhaust plug
    const cn = add(cyl(0.37, 0.39, 0.12, 20), burnt, -5.32, 0, 0, g); cn.rotation.z = PI/2;
    for(let k=0;k<12;k++){
      const a = k/12*2*PI;
      const pt = add(new THREE.BoxGeometry(0.16, 0.02, 0.15), burnt, -5.42, Math.cos(a)*0.34, Math.sin(a)*0.34, g);
      pt.rotation.x = a + PI/2; pt.rotation.z = 0;
    }
    const plug = add(cyl(0.02, 0.27, 0.62, 16), metal, -5.62, 0, 0, g); plug.rotation.z = PI/2;
    // starter exhaust, bleed vent and drain on each nacelle
    add(box(0.36, 0.06, 0.2, 0.02), darkIn, -2.0, 0.69, 0, g);
    add(box(0.22, 0.04, 0.14, 0.01), lineM, -2.9, 0.48, 0.48, g).rotation.x = -PI/4;
    add(cyl(0.025, 0.025, 0.22, 5), metal, -3.05, -0.76, 0, g).rotation.z = 0.5;
    // small oil-cooler scoop under the cowl
    add(box(0.5, 0.12, 0.22, 0.04), greyD, -0.9, -0.69, 0, g);
    return g;
  }
  function pod(zc, xf){
    const wb = W(zc, 0.1, -1, 0)[1];
    const yc = wb - 1.55;
    const zs = [zc-0.71, zc+0.71];
    zs.forEach(z => nacelle(xf, yc, z));
    // fairing between the twin nacelles
    const fa = add(box(4.6, 0.9, 0.5, 0.1), grey, xf - 2.55, yc + 0.1, zc);
    // pylon: long swept blade rising from the pod top into the wing leading edge
    const le = wle(zc), top = yc + 0.55;
    const bot = (x) => { const c = wch(zc); const u = Math.min(1, Math.max(0, (le - x)/c)); return W(zc, u, -1, 0)[1]; };
    const pts = [[xf-0.5, top], [xf-5.0, top], [le-3.2, bot(le-3.2)+0.3], [le-0.6, bot(le-0.6)+0.25], [le+0.15, wycl(zc)-0.05]];
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(s, {depth:0.34, bevelEnabled:true, bevelThickness:0.04, bevelSize:0.04, bevelSegments:1});
    geo.translate(0, 0, -0.17);
    add(geo, grey, 0, 0, zc);
    // pylon seams and access panels
    [0.33, 0.66].forEach(t => {
      const xa = lerp(xf-0.5, le+0.15, t), xb = lerp(xf-5.0, le-3.2, t);
      [-1, 1].forEach(s2 => bar([xa, lerp(top, wycl(zc)-0.05, t*0.9), zc + s2*0.215], [xb, lerp(top, bot(le-3.2)+0.3, t*0.9), zc + s2*0.215], 0.01, 0.035, lineM));
    });
    [-1,1].forEach(s2 => [2.6, 3.7, 1.5].forEach(dx => add(box(0.7, 0.26, 0.02, 0.01), greyD, xf - dx, top + 0.22, zc + s2*0.215)));
  }
  [-1, 1].forEach(s => { pod(s*9.6, 4.9); pod(s*17.4, -1.1); });

  // ================= INBOARD STORES PYLONS with 9 x GBU-38 JDAM each =================
  function jdam(x, y, z){
    add(cyl(0.135, 0.135, 1.5, 14), bombM, x, y, z).rotation.z = PI/2;
    const nz = add(cyl(0.03, 0.135, 0.5, 14), bombM, x + 1.0, y, z); nz.rotation.z = -PI/2;
    const tk = add(cyl(0.135, 0.11, 0.55, 14), kitM, x - 1.02, y, z); tk.rotation.z = PI/2;
    for(let k=0;k<4;k++){
      const a = PI/4 + k*PI/2;
      const f = add(new THREE.BoxGeometry(0.3, 0.2, 0.015), kitM, x - 1.15, y + Math.sin(a)*0.18, z + Math.cos(a)*0.18);
      f.rotation.x = -a + PI/2;
    }
    [-1,1].forEach(s => add(box(0.6, 0.03, 0.05, 0.01), kitM, x - 0.4, y, z + s*0.14));
    add(box(0.5, 0.07, 0.07, 0.015), kitM, x - 0.1, y + 0.16, z);
    const band = add(cyl(0.138, 0.138, 0.06, 14), yel, x + 0.55, y, z); band.rotation.z = PI/2;
  }
  [-1, 1].forEach(s => {
    const zc = s*5.9, le = wle(zc);
    const wb = W(zc, 0.12, -1, 0)[1];
    const pyTop = wb + 0.3, pyBot = wb - 0.75;
    // pylon (juts forward of the leading edge, like the real heavy-stores pylon)
    const shp = new THREE.Shape([[le+1.7, pyBot],[le-3.6, pyBot],[le-3.0, pyTop],[le+0.2, pyTop+0.15],[le+1.7, pyBot+0.35]].map(p => new THREE.Vector2(p[0], p[1])));
    const geo = new THREE.ExtrudeGeometry(shp, {depth:0.4, bevelEnabled:true, bevelThickness:0.04, bevelSize:0.04, bevelSegments:1});
    geo.translate(0,0,-0.2); add(geo, grey, 0, 0, zc);
    [-1,1].forEach(s2 => bar([le+1.3, pyBot+0.2, zc+s2*0.245], [le-3.2, pyBot+0.2, zc+s2*0.245], 0.01, 0.035, lineM));
    // heavy stores adapter beam
    const by = pyBot - 0.18;
    add(box(5.8, 0.36, 0.42, 0.06), greyD, le - 1.0, by, zc);
    add(box(0.5, 0.25, 0.3, 0.05), greyD, le + 1.95, by, zc);
    // three bomb stations: two side racks + a centre lug each
    [le+0.9, le-1.0, le-2.9].forEach((bx, i) => {
      add(box(0.9, 0.14, 0.95, 0.03), greyD, bx, by - 0.24, zc);
      [-1,1].forEach(s2 => {
        jdam(bx, by - 0.45, zc + s2*0.33);
        // sway braces
        rod([bx+0.3, by-0.3, zc+s2*0.3], [bx+0.3, by-0.36, zc+s2*0.38], 0.02, steelM(), 5);
        rod([bx-0.3, by-0.3, zc+s2*0.3], [bx-0.3, by-0.36, zc+s2*0.38], 0.02, steelM(), 5);
      });
      add(box(0.3, 0.32, 0.12, 0.02), greyD, bx - 0.15, by - 0.45, zc);
      jdam(bx - 0.15, by - 0.75, zc);
    });
  });
  function steelM(){ return mats.steel; }

  // ================= EMPENNAGE =================
  // vertical fin (tall, swept)
  const FY0 = 4.85, FY1 = 12.4;
  const fle = y => -14.6 - (y - FY0)*0.78;
  const fch = y => lerp(9.0, 3.5, (y - FY0)/(FY1 - FY0));
  const fte = y => fle(y) - fch(y);
  const FN = (y, u, side, d=0) => { const c = fch(y); return [fle(y) - u*c, y, side*(naca(u)*0.085*c + d)]; };
  loft((u,v) => { const [uc, s] = foil(v); return FN(lerp(FY0, FY1, u), uc, s); }, 16, 36, grey, true, true);
  // dorsal fillet
  extrudeXY([[-10.5, 5.5],[-14.9, 5.5],[-14.9, 6.6],[-14.6, 6.4]], 0.34, grey, 0);
  function extrudeXY(pts, depth, mat, z){
    const s = new THREE.Shape(pts.map(p => new THREE.Vector2(p[0], p[1])));
    const g = new THREE.ExtrudeGeometry(s, {depth, bevelEnabled:true, bevelThickness:0.05, bevelSize:0.05, bevelSegments:2});
    g.translate(0,0,-depth/2);
    return add(g, mat, 0, 0, z);
  }
  [-1, 1].forEach(sd => {
    // rudder hinge line and rudder trim segments
    shell((u,v,d) => { const y = lerp(5.4, 12.2, u); const du = 0.05/fch(y); return FN(y, 0.8 - du + 2*du*v, sd, d); }, 10, 1, lineM, 0.012);
    [7.0, 8.8, 10.6].forEach(y => shell((u,v,d) => FN(y - 0.025 + 0.05*v, lerp(0.8, 0.99, u), sd, d), 3, 1, lineM, 0.012));
    // fin panel seams
    [6.4, 8.0, 10.0, 11.4].forEach(y => shell((u,v,d) => FN(y - 0.025 + 0.05*v, lerp(0.05, 0.78, u), sd, d), 6, 1, lineM, 0.012));
    [0.25, 0.5].forEach(u0 => shell((u,v,d) => { const y = lerp(5.5, 12.2, u); const du = 0.045/fch(y); return FN(y, u0 - du + 2*du*v, sd, d); }, 8, 1, lineM, 0.012));
    // team band on each side of the fin
    shell((u,v,d) => FN(lerp(8.6, 9.6, v), (1-Math.cos(PI*u))/2, sd, d), 26, 2, team, 0.02, 0.008);
    // fin access panels
    shell((u,v,d) => FN(lerp(6.0, 6.8, v), lerp(0.3, 0.42, u), sd, d), 2, 2, greyD, 0.012);
  });
  // rudder hinge fairings, fin-base ECM antennas, formation light strips
  [-1, 1].forEach(sd => {
    [6.0, 7.6, 9.2, 10.8, 11.9].forEach(y => { const p = FN(y, 0.79, sd, 0); add(box(0.3, 0.12, 0.06, 0.02), greyD, p[0], p[1], p[2] + sd*0.02); });
    [[-15.6, 5.9],[-17.2, 5.75]].forEach(([x,y]) => { const b = add(new THREE.SphereGeometry(0.2, 10, 8), radome, x, y, 0); b.scale.set(1.8, 0.9, 1.6); });
    const fp = FN(10.2, 0.35, sd, 0); add(box(0.9, 0.08, 0.03, 0.01), grnL, fp[0], fp[1], fp[2] + sd*0.02).rotation.z = 0.66;
    [18.8, 2.0, -15.0].forEach(x => { const p = F(x, (sd > 0 ? 30 : 150)*D, 0.01); const l = add(box(0.9, 0.08, 0.03, 0.01), grnL, p[0], p[1], p[2]); l.rotation.x = -sd*0.5; });
  });
  // fin cap antenna fairing and tail light
  {
    const c = add(new THREE.SphereGeometry(0.5, 16, 8), greyD, fle(FY1) - 1.6, FY1 + 0.0, 0);
    c.scale.set(3.2, 0.16, 0.2);
    add(box(0.18, 0.1, 0.1, 0.02), lampW, fte(FY1) + 0.05, FY1 - 0.05, 0);
    for(let k=0;k<3;k++){ const p = FN(FY1 - 0.5 - k*1.5, 0.99, 0, 0); rod([p[0]+0.05, p[1], 0], [p[0]-0.4, p[1], 0], 0.015, wickM, 4); }
  }

  // horizontal stabiliser
  const SS = 7.7;
  const sle = z => -16.5 - Math.abs(z)*0.72;
  const sch = z => 6.5 - 4.2*Math.abs(z)/SS;
  const ST = (z, u, side, d=0) => { const c = sch(z); return [sle(z) - u*c, 5.0 + Math.abs(z)*0.02 + side*(naca(u)*0.09*c + d), z]; };
  loft((u,v) => { const [uc, s] = foil(v); return ST(-SS + 2*SS*u, uc, s); }, 24, 32, grey, true, true);
  [-1, 1].forEach(sd => {
    [1, -1].forEach(side => {
      shell((u,v,d) => { const z = sd*lerp(0.9, 7.6, u); const du = 0.05/sch(z); return ST(z, 0.72 - du + 2*du*v, side, d); }, 8, 1, lineM, 0.012);
      [2.4, 4.0, 5.6].forEach(z => shell((u,v,d) => ST(sd*(z - 0.025 + 0.05*v), lerp(0.05, 0.98, u), side, d), 5, 1, lineM, 0.012));
      shell((u,v,d) => { const z = sd*lerp(0.9, 7.6, u); const du = 0.05/sch(z); return ST(z, 0.3 - du + 2*du*v, side, d); }, 8, 1, lineM, 0.012);
    });
    [1.8, 3.4, 5.0, 6.4].forEach(z => { const p = ST(sd*z, 0.74, -1, 0); add(box(0.6, 0.1, 0.1, 0.03), greyD, p[0], p[1] - 0.03, p[2]); });
    for(let k=0;k<3;k++){ const p = ST(sd*(5.2 + k*1.1), 0.99, 0, 0); rod([p[0]+0.05, p[1], p[2]], [p[0]-0.38, p[1], p[2]], 0.015, wickM, 4); }
    // stab root fairing
    const rf = add(new THREE.SphereGeometry(0.5, 14, 8), grey, -19.6, 5.0, sd*(fus(-19.6).hw - 0.05));
    rf.scale.set(5.2, 0.45, 0.35);
  });

  // tail cone: defensive-systems radomes where the old gun turret was
  {
    const tc = add(new THREE.SphereGeometry(0.5, 16, 10), radome, -24.0, 4.85, 0); tc.scale.set(0.7, 0.6, 0.6);
    const tr = add(cyl(0.42, 0.47, 0.4, 16), greyD, -23.7, 4.85, 0); tr.rotation.z = PI/2;
    [-1,1].forEach(s => {
      const b = add(new THREE.SphereGeometry(0.2, 12, 8), radome, -22.7, 4.75, s*0.5); b.scale.set(1.8, 0.9, 0.7);
    });
    const bt = add(new THREE.SphereGeometry(0.26, 12, 8), radome, -23.1, 4.32, 0); bt.scale.set(2.0, 0.8, 1.0);
    // drag-chute compartment door outline on top
    fPanel(-17.0, -15.2, 78*D, 102*D, greyD);
  }

  // ================= LANDING GEAR =================
  function wheel(x, y, z, r, w, side){
    const t = add(cyl(r, r, w, 30), rubber, x, y, z); t.rotation.x = PI/2;
    [-0.3, 0, 0.3].forEach(k => add(new THREE.TorusGeometry(r - 0.006, 0.012, 4, 36), tread, x, y, z + k*w));
    const s = side;
    const h = add(cyl(r*0.58, r*0.58, 0.03, 22), hubM, x, y, z + s*(w/2 + 0.005)); h.rotation.x = PI/2;
    const hi = add(cyl(r*0.5, r*0.5, 0.03, 22), hubD, x, y, z - s*(w/2 + 0.005)); hi.rotation.x = PI/2;
    const c = add(cyl(r*0.2, r*0.25, 0.07, 12), hubD, x, y, z + s*(w/2 + 0.04)); c.rotation.x = PI/2;
    for(let k=0;k<8;k++){
      const a = k/8*2*PI;
      const b = add(cyl(0.025, 0.025, 0.04, 6), hubD, x + Math.cos(a)*r*0.38, y + Math.sin(a)*r*0.38, z + s*(w/2 + 0.025)); b.rotation.x = PI/2;
    }
  }
  const WR = 0.71, WW = 0.4, WY = WR + 0.006;
  function truck(x, zc){
    const s = Math.sign(zc);
    const zi = zc - s*0.26, zo = zc + s*0.26;
    wheel(x, WY, zo, WR, WW, s);
    wheel(x, WY, zi, WR, WW, -s);
    // axle, oleo strut, torque links, drag brace
    const ax = add(cyl(0.08, 0.08, 0.6, 10), strutM, x, WY, zc); ax.rotation.x = PI/2;
    add(cyl(0.16, 0.16, 0.5, 12), strutM, x, WY + 0.25, zc);
    add(cyl(0.12, 0.12, 0.9, 12), strutM, x, WY + 0.9, zc);
    add(cyl(0.18, 0.18, 0.8, 12), greyD, x, WY + 1.65, zc);
    bar([x+0.06, WY+0.4, zc], [x+0.3, WY+0.75, zc], 0.06, 0.1, strutM);
    bar([x+0.3, WY+0.75, zc], [x+0.06, WY+1.1, zc], 0.06, 0.1, strutM);
    rod([x, WY+1.45, zc], [x-1.0, 2.35, zc], 0.07, strutM, 8);
    rod([x, WY+1.25, zc], [x+0.9, 2.3, zc*0.6], 0.05, strutM, 8);
    // brake lines
    rod([x+0.12, WY+1.3, zc], [x+0.12, WY+0.2, zc], 0.015, darkIn, 4);
    // hydraulic lines and steering actuator
    rod([x-0.14, WY+0.6, zc], [x-0.14, WY+1.9, zc], 0.018, darkIn, 4);
    rod([x+0.16, WY+0.5, zc + s*0.12], [x+0.16, WY+1.4, zc + s*0.12], 0.04, strutM, 6);
    add(new THREE.TorusGeometry(WR - 0.12, 0.02, 4, 30), M(0x222222), x, WY, zo + s*0.17);
    add(new THREE.TorusGeometry(WR - 0.12, 0.02, 4, 30), M(0x222222), x, WY, zi - s*0.17);
    // taxi light on the forward trucks
    if(x > 0){ add(box(0.12, 0.12, 0.2, 0.03), lampW, x + 0.2, WY + 1.55, zc); }
    // gear doors
    add(box(2.3, 1.15, 0.05, 0.02), grey, x - 0.1, 1.85, zc + s*0.62);
    add(box(2.3, 0.05, 0.05, 0.01), lineM, x - 0.1, 1.3, zc + s*0.65);
    rod([x+0.7, 1.4, zc + s*0.6], [x+0.7, 1.7, zc + s*0.1], 0.03, strutM, 5);
  }
  [-1, 1].forEach(s => { truck(8.5, s*0.95); truck(-7.0, s*0.95); });

  // wingtip outrigger gear
  [-1, 1].forEach(s => {
    const z = s*22.25;
    const xm = wle(z) - 0.45*wch(z);
    const yb = W(z, 0.45, -1, 0)[1];
    const fair = add(new THREE.SphereGeometry(0.5, 16, 10), grey, xm, yb - 0.12, z); fair.scale.set(2.4, 0.55, 0.6);
    add(box(1.4, 0.05, 0.05, 0.01), lineM, xm, yb - 0.4, z);
    const r = 0.42, wy = r + 0.006;
    rod([xm + 0.1, yb - 0.2, z], [xm + 0.1, wy + 0.9, z], 0.1, strutM, 10);
    add(cyl(0.13, 0.13, 0.7, 10), greyD, xm + 0.1, yb - 0.6, z);
    rod([xm + 0.1, wy + 0.95, z], [xm + 0.1, wy + 0.35, z], 0.07, strutM, 10);
    // fork
    add(box(0.25, 0.12, 0.42, 0.03), strutM, xm + 0.1, wy + 0.55, z);
    [-1,1].forEach(k => bar([xm + 0.1, wy + 0.5, z + k*0.18], [xm, wy, z + k*0.18], 0.04, 0.08, strutM));
    const ax = add(cyl(0.05, 0.05, 0.42, 8), strutM, xm, wy, z); ax.rotation.x = PI/2;
    wheel(xm, wy, z, r, 0.26, s);
    // side brace to the wing
    rod([xm + 0.1, wy + 1.6, z], [xm - 0.9, yb - 0.15, z], 0.04, strutM, 6);
    add(box(0.9, 0.5, 0.04, 0.02), grey, xm - 0.1, yb - 0.45, z + s*0.32);
  });

  // ================= WINGTIP FUEL TANKS =================
  [-1, 1].forEach(s => {
    const z = s*25.2;
    const xm = wle(z) - 0.4*wch(z);
    const yb = W(z, 0.4, -1, 0)[1];
    const yc = yb - 0.75;
    const tk = add(new THREE.SphereGeometry(0.5, 20, 12), grey, xm, yc, z); tk.scale.set(5.2, 0.9, 0.9);
    const ns = add(new THREE.SphereGeometry(0.15, 10, 8), greyD, xm + 2.55, yc, z);
    const py = add(box(2.0, 0.45, 0.16, 0.05), grey, xm - 0.1, yb - 0.15, z);
    [-1.2, 1.0].forEach(dx => { const r = add(new THREE.TorusGeometry(0.45, 0.012, 4, 24), lineM, xm + dx, yc, z); r.rotation.y = PI/2; });
  });
}});
