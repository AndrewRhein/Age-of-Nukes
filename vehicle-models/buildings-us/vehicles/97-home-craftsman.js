registerVehicle({ id:'home-craftsman', name:'Craftsman Bungalow', nation:'United States', role:'House: wide low gables, stone-pier porch', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  // ---------- materials ----------
  const sage = [0x7d9168, 0x72865e, 0x889b72].map(c => paint(c)), sageBody = paint(0x64764f);
  const roofM = [0x6b4a35, 0x5e4130, 0x77543c, 0x523828].map(c => paint(c)), roofDk = paint(0x40291c);
  const stoneM = [0xa79c8a, 0x8d8375, 0xbdb19c, 0x75706a, 0xa08a6e].map(c => paint(c)), mortar = paint(0x57524b);
  const cream = paint(0xf0e6cd), wood = paint(0xa8683a), woodDk = paint(0x6e4224), conc = paint(0xc9c0ae), lawn = paint(0x6f9a48);
  const glass = mats.glass, dark = mats.dark, steel = mats.steel, lampM = M(0xffdf9a);
  let sd = 11; const R = () => (sd = (sd*16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(R()*a.length)];
  const UB = new THREE.BoxGeometry(1,1,1);
  const b = (g, mat, w,h,d, x,y,z) => { const m = add(UB, mat, x,y,z, g); m.scale.set(w,h,d); return m; };
  // many small boxes in one mesh: list of [w,h,d,x,y,z]
  function merged(g, list, mat){
    if(!list.length) return;
    const src = UB.toNonIndexed(), P = src.attributes.position.array, N = src.attributes.normal.array, U = src.attributes.uv.array;
    const p = [], n = [], u = [];
    for(const [w,h,d,x,y,z] of list) for(let i=0;i<36;i++){ p.push(P[i*3]*w+x, P[i*3+1]*h+y, P[i*3+2]*d+z); n.push(N[i*3],N[i*3+1],N[i*3+2]); u.push(U[i*2],U[i*2+1]); }
    const G = new THREE.BufferGeometry();
    G.setAttribute('position', new THREE.Float32BufferAttribute(p,3)); G.setAttribute('normal', new THREE.Float32BufferAttribute(n,3)); G.setAttribute('uv', new THREE.Float32BufferAttribute(u,2));
    return add(G, mat, 0,0,0, g);
  }
  // wall frame: local x along the wall, +z outwards, y = world height
  const face = (x,z,yaw) => { const g = group(x,0,z); g.rotation.y = yaw; return g; };
  const Q = Math.PI/2, S = 0.42, ANG = Math.atan(S), C = Math.cos(ANG);

  // ---------- staggered wall shingles; hw(y) = half width of the wall at height y ----------
  function shingles(f, y0, y1, hw, ch=0.27){
    const L = [[],[],[]]; let r = 0;
    for(let y=y0; y<y1-0.05; y+=ch, r++){
      const w = hw(y+ch*0.6), h = Math.min(ch, y1-y); let x = -w;
      while(x < w-0.02){ let s = Math.min(0.45+R()*0.55, w-x); if(w-x-s < 0.2) s = w-x;
        L[Math.floor(R()*3)].push([s-0.025, h-0.03, 0.05+R()*0.025, x+s/2, y+h/2, 0.02]); x += s; }
    }
    L.forEach((l,i) => merged(f, l, sage[i]));
  }
  // ---------- fieldstone block ----------
  function stone(x0,x1,y0,y1,z0,z1, s=0.36, faces='xXzZ'){
    b(undefined, mortar, x1-x0, y1-y0, z1-z0, (x0+x1)/2, (y0+y1)/2, (z0+z1)/2);
    const L = stoneM.map(() => []), n = Math.max(1, Math.round((y1-y0)/s)), h = (y1-y0)/n;
    for(const fc of faces){
      const alongZ = fc==='x'||fc==='X', a0 = alongZ?z0:x0, a1 = alongZ?z1:x1, at = {x:x0,X:x1,z:z0,Z:z1}[fc];
      for(let i=0;i<n;i++){ let a = a0-0.05; const e = a1+0.05;
        while(a < e-0.01){ let w = s*(0.75+R()*1.1); if(e-a-w < s*0.5) w = e-a;
          const t = 0.12+R()*0.08, y = y0+(i+0.5)*h, k = L[Math.floor(R()*L.length)];
          k.push(alongZ ? [t,h-0.05,w-0.05, at,y,a+w/2] : [w-0.05,h-0.05,t, a+w/2,y,at]); a += w; } }
    }
    L.forEach((l,i) => merged(undefined, l, stoneM[i]));
  }
  // ---------- one roof slope: local x along the ridge, +z down the slope ----------
  function slope(x,y,z,yaw,len,run,o={}){
    const g = group(x,y,z), D = run/C; g.rotation.order = 'YXZ'; g.rotation.set(ANG, yaw, 0);
    b(g, cream, len-0.1, 0.12, D-0.04, 0,-0.06,D/2);
    const n = Math.round(D/0.52), d = D/n;
    for(let i=0;i<n;i++){ let u = -len/2; const e = len/2;
      while(u < e-0.01){ let w = 0.55+R()*0.95; if(e-u-w < 0.45) w = e-u;
        const m = pick(roofM);
        if(!(o.skip && o.skip(u+w/2, w/2, (i+0.5)*d*C))){ const t = b(g, m, w-0.02, 0.09, d+0.06, u+w/2, 0.045+R()*0.015, (i+0.5)*d); t.rotation.x = -0.07; }
        u += w; } }
    for(const s of (o.ends || [-1,1])){
      b(g, cream, 0.16, 0.44, D+0.3, s*(len/2+0.03), -0.06, D/2+0.15);
      b(g, roofDk, 0.24, 0.07, D+0.34, s*(len/2+0.03), 0.195, D/2+0.15);
    }
    const nt = Math.round((len-0.5)/0.62);                                   // exposed rafter tails
    for(let i=0;i<=nt;i++){ const u = -(len-0.5)/2 + i*(len-0.5)/nt; if(o.noTail && o.noTail(u)) continue; b(g, cream, 0.13, 0.22, 1.5, u, -0.22, D-0.42); }
    if(o.team) for(let i=0;i<o.team;i++){ const w = (len-1.4)/o.team; b(g, team, w-0.22, 0.1, 1.15, -(len-1.4)/2+(i+0.5)*w, 0.13, D*0.42); }
    return g;
  }
  function ridge(x,y,z,yaw,len){ const g = group(x,y,z); g.rotation.y = yaw; const n = Math.round(len/0.55);
    for(let i=0;i<n;i++) for(const s of [-1,1]){ const c = b(g, roofDk, len/n-0.03, 0.07, 0.34, -len/2+(i+0.5)*len/n, 0.07, s*0.14); c.rotation.x = s*ANG; } }
  // ---------- knee bracket holding a barge board ----------
  function bracket(f, x, y, out, drop=0.95){
    b(f, cream, 0.2,0.24,out, x,y,out/2-0.02); b(f, cream, 0.2,drop,0.16, x,y-drop/2,0.09);
    b(f, cream, 0.28,0.12,0.2, x,y-drop-0.03,0.11);
    const l = Math.hypot(drop-0.15, out-0.3), d = b(f, cream, 0.15,0.15,l, x, y-drop/2+0.02, (out-0.1)/2+0.05); d.rotation.x = -Math.atan2(drop-0.15, out-0.3);
  }
  // ---------- Craftsman window: small panes over one big pane ----------
  function win(f, x, y, w, h, n=1, o={}){
    const W = n*w, t = 0.14;
    b(f, dark, W+0.1,h+0.1,0.1, x,y+h/2,0.06);
    b(f, cream, W+2*t+0.34,0.2,0.2, x,y+h+0.1,0.13); b(f, cream, W+2*t+0.46,0.06,0.26, x,y+h+0.23,0.14);
    b(f, cream, W+2*t+0.2,0.11,0.3, x,y-0.05,0.17); if(!o.plain) b(f, cream, W+2*t,0.14,0.14, x,y-0.17,0.1);
    for(let i=0;i<=n;i++) b(f, cream, t,h,0.17, x-W/2+i*w,y+h/2,0.12);
    for(let i=0;i<n;i++){ const cx = x-W/2+(i+0.5)*w, iw = w-t, up = h*0.36;
      b(f, glass, iw,h,0.08, cx,y+h/2,0.09);
      b(f, cream, iw,0.08,0.06, cx,y+h-up,0.145); b(f, cream, iw,0.06,0.05, cx,y+0.05,0.145);
      const m = Math.max(2, Math.round(iw/0.27)); for(let k=1;k<m;k++) b(f, cream, 0.045,up,0.045, cx-iw/2+k*iw/m, y+h-up/2, 0.14);
      b(f, cream, iw,0.04,0.045, cx,y+h-up/2,0.139);
    }
    if(o.box){ b(f, woodDk, W+0.2,0.28,0.34, x,y-0.36,0.24); for(const s of [-1,1]) b(f, cream, 0.1,0.24,0.26, x+s*W*0.36,y-0.6,0.18); }
  }
  function lantern(f,x,y){ b(f,dark,0.16,0.26,0.05,x,y,0.09); b(f,dark,0.07,0.06,0.2,x,y+0.1,0.18); b(f,lampM,0.17,0.24,0.17,x,y-0.08,0.27); b(f,dark,0.26,0.05,0.26,x,y+0.06,0.27); b(f,dark,0.2,0.04,0.2,x,y-0.22,0.27); }
  function prism(pts, len, mat, yaw, x,y,z){ // gable-ended solid, ridge along local z
    const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p => new THREE.Vector2(p[0],p[1]))), {depth:len, bevelEnabled:false}); g.translate(0,0,-len/2); g.rotateY(yaw); return add(g, mat, x,y,z); }

  // ================= ground =================
  add(box(13.9,0.12,19.9,0.03), lawn, 0,0.06,0);
  b(undefined, conc, 1.0,0.1,3.2, 6.42,0.1,3.4); b(undefined, conc, 0.95,0.1,2.0, -6.45,0.1,4.2);

  // ================= main floor =================
  const FL = 0.72, HW = 8.7, XB = -5.8, XF = 3.1, P = 4.3, RY = P+HW*S, XC = (XB+XF)/2, LX = XF-XB;
  stone(XB,XF,0.05,FL,-HW,HW,0.32);
  prism([[-HW,FL],[HW,FL],[HW,P],[0,RY],[-HW,P]], LX, sageBody, Q, XC,0,0);
  const fF = face(XF,0,Q), fB = face(XB,0,-Q), fR = face(XC,HW,0), fL = face(XC,-HW,Math.PI);
  const gab = y => y<P ? HW : Math.max(0.05,(RY-y)/S);
  for(const f of [fF,fB]) shingles(f, FL+0.1, RY-0.15, gab);
  for(const f of [fR,fL]) shingles(f, FL+0.1, P, () => LX/2);
  for(const [f,w] of [[fF,HW],[fB,HW],[fR,LX/2],[fL,LX/2]]){
    b(f, cream, 2*w+0.24,0.14,0.2, 0,FL+0.05,0.05);
    const n = Math.round(w/1.1); for(let i=0;i<n;i++) b(f, team, 2*w/n-0.1,0.4,0.09, -w+(i+0.5)*2*w/n,1.42,0.07);   // team belt under the windows
    b(f, cream, 2*w+0.2,0.09,0.17, 0,1.67,0.07); b(f, cream, 2*w+0.16,0.07,0.13, 0,1.18,0.06);
    for(const s of [-1,1]) b(f, cream, 0.24,P-FL,0.13, s*(w-0.06),(P+FL)/2,0.06);
  }
  for(const f of [fF,fB]) b(f, cream, 2*HW,0.24,0.15, 0,P+0.12,0.07);

  // main roof: one very wide low gable facing the street
  const OX = 1.0, RUN = 9.5, mx = XC, inPop = (u,w,r) => Math.abs(u+mx+1.3)+w < 3.3 && r < 5.3;
  const cutPopL = (u,w,r) => Math.abs(-u+mx+1.3)+w < 3.3 && r < 5.3;
  slope(mx,RY+0.2,0,0,LX+2*OX,RUN,{skip:inPop}); slope(mx,RY+0.2,0,Math.PI,LX+2*OX,RUN,{skip:cutPopL});
  ridge(3.05,RY+0.26,0,0,2.0); ridge(-5.7,RY+0.26,0,0,2.1);
  for(const f of [fF,fB]) for(const x of [-7.6,-5.1,-2.6,0,2.6,5.1,7.6]) { if(f===fF && x<-1 && x>-7) continue; bracket(f, x, RY-S*Math.abs(x)-0.2, OX+0.02); }

  // attic windows in the big gable ends, with louvre vents
  win(fB, 0,5.0,0.95,1.35,3); 
  for(const s of [-1,1]) { b(fB,cream,0.9,0.9,0.12,s*3.6,5.3,0.07); for(let i=0;i<5;i++) b(fB,woodDk,0.7,0.09,0.08,s*3.6,5.0+i*0.15,0.13); }

  // ================= airplane storey =================
  const PX = -1.3, PD = 3.4, PZ = 5.4, PP = 10.15, PR = PP+PD*S;
  prism([[-PD,4.8],[PD,4.8],[PD,PP],[0,PR],[-PD,PP]], 2*PZ, sageBody, 0, PX,0,0);
  const uF = face(PX+PD,0,Q), uB = face(PX-PD,0,-Q), uR = face(PX,PZ,0), uL = face(PX,-PZ,Math.PI);
  const gab2 = y => y<PP ? PD : Math.max(0.05,(PR-y)/S);
  for(const f of [uF,uB]) shingles(f, 5.4, PP, () => PZ);
  for(const f of [uR,uL]) shingles(f, 5.4, PR-0.1, gab2);
  for(const [f,w] of [[uF,PZ],[uB,PZ],[uR,PD],[uL,PD]]){
    const n = Math.round(w/0.9); for(let i=0;i<n;i++) b(f, team, 2*w/n-0.1,0.38,0.09, -w+(i+0.5)*2*w/n,7.5,0.07);
    b(f, cream, 2*w+0.2,0.09,0.17, 0,7.74,0.07); b(f, cream, 2*w+0.16,0.07,0.13, 0,7.27,0.06);
    for(const s of [-1,1]) b(f, cream, 0.2,PP-5.2,0.13, s*(w-0.05),(PP+5.2)/2,0.06);
  }
  for(const f of [uF,uB]){ win(f,0,8.3,0.95,1.35,3,{plain:1}); for(const s of [-1,1]) win(f,s*3.55,8.05,0.85,1.6,2); }
  win(uR,1.3,8.05,0.85,1.6,2); win(uL,0,8.05,0.9,1.6,3);
  slope(PX,PR+0.2,0,Q,2*(PZ+1.1),PD+1.05,{team:4}); slope(PX,PR+0.2,0,-Q,2*(PZ+1.1),PD+1.05,{team:4}); ridge(PX,PR+0.26,0,Q,2*(PZ+1.1));
  for(const f of [uR,uL]) for(const x of [-2.9,0,2.9]) bracket(f, x, PR-S*Math.abs(x)-0.2, 1.1);

  // ================= fieldstone chimney on the +Z gable end =================
  const cx = -2.75, ch = 0.75;
  stone(cx-ch,cx+ch,5.0,12.5,PZ-0.05,PZ+1.1,0.38);
  for(let i=0;i<4;i++) for(const s of [-1,1]) b(undefined, team, 0.07,0.55,0.24, cx+s*(ch+0.13),11.6,PZ+0.08+i*0.3);
  for(let i=0;i<3;i++) for(const z of [PZ-0.18,PZ+1.23]) b(undefined, team, 0.5,0.55,0.07, cx-0.53+i*0.53,11.6,z);
  add(box(1.95,0.2,1.6,0.05), conc, cx,12.55,PZ+0.525); add(box(1.65,0.14,1.35,0.04), conc, cx,12.72,PZ+0.525);
  for(const s of [-1,1]){ add(cyl(0.19,0.23,0.6,10), wood, cx+s*0.4,13.05,PZ+0.525); add(cyl(0.25,0.25,0.07,10), woodDk, cx+s*0.4,13.33,PZ+0.525); }

  // ================= street porch =================
  const Zc = 3.35, PW = 5.05, XP = 5.75, BY = 3.55, PRY = BY+0.42+PW*S;
  stone(XF-0.1,XP+0.1,0.05,FL-0.12,Zc-PW-0.5,Zc+PW+0.5,0.3,'XzZ');
  for(let i=0;i<17;i++) b(undefined, i%2?wood:woodDk, 0.168,0.13,2*PW+1.2, XF+0.02+(i+0.5)*0.168,FL-0.06,Zc);
  // steps
  for(let i=0;i<3;i++) b(undefined, conc, 0.34,0.6-0.15*i,2.6, 6.02+i*0.3,0.05+(0.6-0.15*i)/2,Zc);
  // piers + battered columns
  const colG = cyl(0.3*Math.SQRT2,0.46*Math.SQRT2,1.5,4); colG.rotateY(Math.PI/4);
  const zs = [-PW+0.1,-1.85,1.85,PW-0.1];
  for(const dz of zs){ const z = Zc+dz, x = XP-0.12;
    stone(x-0.5,x+0.5,0.05,1.82,z-0.5,z+0.5,0.33);
    add(box(1.3,0.14,1.3,0.03), conc, x,1.88,z);
    b(undefined, cream, 1.0,0.12,1.0, x,2.0,z); add(colG, cream, x,2.78,z); b(undefined, cream, 0.78,0.1,0.78, x,3.4,z); b(undefined, cream, 0.94,0.12,0.94, x,3.5,z);
  }
  // beam, ceiling, side beams
  b(undefined, cream, 0.46,0.42,2*PW+0.9, XP-0.12,BY+0.2,Zc); b(undefined, wood, XP-XF,0.08,2*PW-0.1, (XP+XF)/2,BY+0.32,Zc);
  for(const s of [-1,1]) b(undefined, cream, XP-XF,0.42,0.36, (XP+XF)/2-0.1,BY+0.2,Zc+s*(PW-0.1));
  // porch rails
  const rail = (x0,z0,x1,z1) => { const l = Math.hypot(x1-x0,z1-z0), g = group((x0+x1)/2,0,(z0+z1)/2); g.rotation.y = -Math.atan2(z1-z0,x1-x0);
    b(g,cream,l,0.09,0.16,0,1.62,0); b(g,cream,l,0.08,0.1,0,0.9,0); const n = Math.round(l/0.2); for(let i=1;i<n;i++) b(g,cream,0.08,0.68,0.06,-l/2+i*l/n,1.26,0); };
  rail(XP-0.1,Zc+zs[0]+0.5,XP-0.1,Zc+zs[1]-0.5); rail(XP-0.1,Zc+zs[2]+0.5,XP-0.1,Zc+zs[3]-0.5);
  for(const s of [0,3]) rail(XF+0.1,Zc+zs[s],XP-0.6,Zc+zs[s]);
  // porch gable
  prism([[-PW,BY+0.4],[PW,BY+0.4],[0,PRY]], XP-XF, sageBody, Q, (XP+XF)/2-0.05,0,Zc);
  const pF = face(XP-0.05,Zc,Q); shingles(pF, BY+0.45, PRY-0.12, y => Math.max(0.05,(PRY-y)/S), 0.24);
  slope((XF+XP+1.0)/2,PRY+0.2,Zc,0,XP+1.0-XF,PW+1.2,{ends:[1]}); slope((XF+XP+1.0)/2,PRY+0.2,Zc,Math.PI,XP+1.0-XF,PW+1.2,{ends:[-1]});
  ridge((XF+XP+1.0)/2,PRY+0.26,Zc,0,XP+1.0-XF);
  // open king-post truss with team panels in the porch gable
  for(const x of [-4.1,4.1,0]) bracket(pF, x, PRY-S*Math.abs(x)-0.22, 1.0, x?0.32:1.2);
  b(pF, cream, 5.6,0.2,0.2, 0,4.62,0.12);
  for(let i=0;i<4;i++) b(pF, team, 0.95,0.42,0.1, (i-1.5)*1.12+(i<2?-0.05:0.05),4.27,0.08);
  for(const x of [-1.4,-0.7,0.7,1.4]) b(pF, cream, 0.12,PRY-S*Math.abs(x)-4.75,0.12, x,(4.6+PRY-S*Math.abs(x)-0.15)/2,0.1);

  // front door + porch windows
  const fz = z => -z;                                            // fF local x -> world z is mirrored
  const dx = fz(Zc);
  b(fF, cream, 2.5,2.75,0.16, dx,FL+1.37,0.09); b(fF, cream, 2.8,0.2,0.26, dx,FL+2.78,0.13);
  b(fF, wood, 1.15,2.35,0.1, dx,FL+1.2,0.17); b(fF, glass, 0.85,0.5,0.05, dx,FL+1.95,0.23); for(const s of [-1,0,1]) b(fF, woodDk, 0.05,0.5,0.05, dx+s*0.15,FL+1.95,0.25);
  b(fF, woodDk, 1.0,0.09,0.1, dx,FL+1.6,0.25); for(const s of [-1,0,1]) b(fF, woodDk, 0.24,1.15,0.04, dx+s*0.32,FL+0.82,0.23); b(fF, mats.brass, 0.07,0.3,0.08, dx+0.47,FL+1.1,0.26);
  for(const s of [-1,1]){ b(fF, glass, 0.34,1.9,0.05, dx+s*0.88,FL+1.4,0.17); b(fF,cream,0.34,0.05,0.05,dx+s*0.88,FL+1.75,0.21); lantern(fF, dx+s*1.55, 2.75); win(fF, dx+s*3.3,1.95,0.95,1.55,2); }

  // ================= bay window on the other half of the front =================
  { const z = -5.75, w = 3.7, d = 0.95;
    stone(XF-0.1,XF+d,0.05,1.55,z-w/2,z+w/2,0.32,'XzZ');
    b(undefined, sageBody, d+0.1,2.2,w, XF+d/2-0.05,2.6,z); b(undefined, conc, d+0.2,0.12,w+0.3, XF+d/2,1.6,z);
    const bf = face(XF+d,z,Q); win(bf,0,1.95,1.05,1.5,3); b(bf,cream,w+0.1,0.22,0.12,0,3.7,0.05);
    for(const s of [-1,1]){ b(bf,cream,0.2,2.1,0.14,s*(w/2-0.05),2.7,0.04); const sf = face(XF+d/2,z+s*w/2,s>0?0:Math.PI); win(sf,0,1.95,0.6,1.5,1); }
    const g = group(XF-0.02,4.6,z); g.rotation.order='YXZ'; g.rotation.set(0.42,Q,0); const D = 1.75;
    b(g,cream,w+0.9,0.12,D,0,-0.06,D/2);
    for(let i=0;i<4;i++){ let u = -w/2-0.45; const e = -u; while(u<e-0.01){ let q = 0.8+R(); if(e-u-q<0.6) q = e-u; const t = b(g,pick(roofM),q-0.02,0.09,0.5,u+q/2,0.05,(i+0.5)*D/4); t.rotation.x=-0.07; u += q; } }
    for(const s of [-1,1]) b(g,cream,0.12,0.3,D+0.1,s*(w/2+0.47),-0.03,D/2+0.05);
    for(let i=0;i<8;i++) b(g,cream,0.11,0.18,0.8,-w/2-0.2+i*(w+0.4)/7,-0.2,D-0.25);
  }
  win(fF, 0.35,1.95,0.9,1.55,1);

  // ================= side and rear walls =================
  win(fR,-2.9,1.95,0.95,1.55,2); win(fR,0.1,1.95,0.95,1.55,2); win(fR,3.0,1.95,0.95,1.55,2);
  win(fL,-2.7,1.95,0.95,1.55,3); win(fL,0.9,2.3,0.8,1.15,1); win(fL,3.0,1.95,0.95,1.55,2);
  win(fB,-6.2,1.95,0.95,1.55,2); win(fB,-2.3,1.95,1.0,1.55,3); win(fB,1.5,2.3,0.85,1.15,1); win(fB,6.8,1.95,0.95,1.55,2);
  { const x = 4.2; b(fB,cream,1.5,2.65,0.16,x,FL+1.3,0.09); b(fB,cream,1.75,0.18,0.24,x,FL+2.66,0.13); b(fB,wood,1.05,2.3,0.1,x,FL+1.17,0.17); b(fB,glass,0.75,0.95,0.05,x,FL+1.65,0.23); b(fB,cream,0.05,0.95,0.04,x,FL+1.65,0.26); b(fB,cream,0.75,0.05,0.04,x,FL+1.65,0.26); lantern(fB,x-1.15,2.7);
    for(let i=0;i<4;i++) b(fB,conc,1.9,0.6-0.15*i,0.32,x,0.05+(0.6-0.15*i)/2,0.16+i*0.28); }
  // gutters' downpipes at the four corners, gas meter, vents and skylights
  for(const [x,z] of [[XF-0.35,HW],[XB+0.35,HW],[XF-0.35,-HW],[XB+0.35,-HW]]){ const s = Math.sign(z); add(cyl(0.06,0.06,3.9,8), cream, x,2.15,z+s*0.18); for(const y of [1.0,2.6]) b(undefined, cream, 0.18,0.06,0.14, x,y,z+s*0.14); }
  b(fL,steel,0.5,0.6,0.25,-0.9,1.15,0.2); b(fL,steel,0.06,0.9,0.06,-0.9,0.5,0.2);
  const onRoof = (x,z,fn) => { const g = group(x,RY+0.2-S*Math.abs(z),z); g.rotation.x = Math.sign(z)*ANG; fn(g); };
  for(const x of [-4.4,1.7]) onRoof(x>0?1.6:-3.9,-7.4,g => { b(g,cream,1.3,0.2,1.5,0,0.12,0); b(g,glass,1.08,0.06,1.28,0,0.23,0); b(g,cream,0.06,0.05,1.28,0,0.27,0); });
  for(const [x,z] of [[2.6,-3.4],[-5.6,4.0],[1.6,7.6]]){ const y = RY+0.2-S*Math.abs(z); add(cyl(0.09,0.09,0.75,8), steel, x,y+0.3,z); add(cyl(0.16,0.2,0.08,8), dark, x,y+0.1,z); }
  for(const z of [-3.6,3.6]) { const y = PR+0.2-S*1.0; b(undefined, roofDk, 0.6,0.34,0.7, PX-1.05,y+0.18,z); b(undefined, dark, 0.7,0.06,0.8, PX-1.05,y+0.38,z); }
}});
