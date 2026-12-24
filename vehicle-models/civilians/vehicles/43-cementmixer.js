// Concrete mixer. drum spins with drum.rotation.x (its parent drum_mount holds the tilt); chute swings with rotation.y.
registerVehicle({ id:'cementmixer', nation:'United States', name:'Concrete Mixer', role:'Ready-mix truck with a spinning drum', build(K){
  // ---- small helpers ----
  const {THREE,add,box,cyl,extrude,group,mats,M,paint} = K, PI = Math.PI;
  const B = (w,h,d,m,x,y,z,p,b) => add(box(w,h,d,b), m, x, y, z, p);
  const cY = (r,h,m,x,y,z,p,s=10,r2=r) => add(cyl(r,r2,h,s), m, x, y, z, p);
  const cZ = (r,h,m,x,y,z,p,s=12) => { const o = add(cyl(r,r,h,s), m, x, y, z, p); o.rotation.x = PI/2; return o; };
  const cX = (r,h,m,x,y,z,p,s=12) => { const o = add(cyl(r,r,h,s), m, x, y, z, p); o.rotation.z = PI/2; return o; };
  const rod = (a,b,r,m,p,s=6) => { const A = new THREE.Vector3(...a), D = new THREE.Vector3(...b).sub(A), L = D.length();
    const o = add(cyl(r,r,L,s), m, (a[0]+b[0])/2, (a[1]+b[1])/2, (a[2]+b[2])/2, p); o.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), D.normalize()); return o; };
  const tube = (pts,r,m,p,n=20) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(q => new THREE.Vector3(...q))), n, r, 6), m, 0,0,0, p);
  // parametric skin, turned to face away from point c
  const surf = (nu,nv,f,m,p,c,uvf) => { const pos=[],uv=[],ix=[];
    for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ pos.push(...f(i/nu,j/nv)); uv.push(...(uvf ? uvf(i/nu,j/nv) : [i/nu,j/nv])); }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=i*(nv+1)+j,b=a+1,d=a+nv+1,e=d+1; ix.push(a,b,e,a,e,d); }
    const mid = Math.floor(nu/2)*(nv+1)+Math.floor(nv/2);
    const mk = () => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g; };
    let g = mk(); const N = g.attributes.normal;
    if(N.getX(mid)*(pos[mid*3]-c[0]) + N.getY(mid)*(pos[mid*3+1]-c[1]) + N.getZ(mid)*(pos[mid*3+2]-c[2]) < 0){ ix.reverse(); g = mk(); }
    return add(g, m, 0,0,0, p); };
  const teamS = mats.team;                                      // shared so the colour picker works
  const chrome = M(0xdfe5ea, {roughness:.35}), alu = M(0xa9b1b8, {roughness:.5}), amber = M(0xf2a01e, {roughness:.5}), tail = M(0xd0271a, {roughness:.5}), white = M(0xf3f1ea, {roughness:.6});
  const {steel,dark,rubber,glass,lamp} = mats;
  const textMat = (str,fg,w,h,font) => { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; const g = cv.getContext('2d');
    g.fillStyle = fg; g.font = font || `900 ${h*.86|0}px Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(str, w/2, h*.54, w*.98);
    const t = new THREE.CanvasTexture(cv); t.encoding = THREE.sRGBEncoding; t.anisotropy = 8; return new THREE.MeshStandardMaterial({map:t, alphaTest:.45, roughness:.6, side:THREE.DoubleSide}); };
  // wheel: group wheel_<n> at the hub, spins about its Z axis
  let wn = 0; const tyreGeo = (R,w) => { const n = 26, s = new THREE.Shape(), q = PI/n;
    for(let i=0;i<n;i++){ const a = -PI/2 + i*2*q; [[-.62,R],[.62,R],[.8,R-.028],[1.2,R-.028]].forEach(([k,r],j) => { const x = Math.cos(a+k*q)*r, y = Math.sin(a+k*q)*r; (i||j) ? s.lineTo(x,y) : s.moveTo(x,y); }); }
    const g = new THREE.ExtrudeGeometry(s, {depth:w, bevelEnabled:false}); g.translate(0,0,-w/2); return g; };
  const wheel = (x,z,s,dual,p,rim=chrome,R=.52) => { const g = group(x,R,z,p); g.name = 'wheel_' + (++wn); const w = .27;
    const zs = dual ? [-s*.17, s*.17] : [0];
    zs.forEach(o => { add(tyreGeo(R,w), rubber, 0,0,o, g); cZ(R*.93, w+.045, mats.track, 0,0,o, g, 24); });
    if(dual) cZ(R*.6, .3, steel, 0,0,0, g);
    const f = s*((dual?.17:0) + w/2 + .022);
    const t = add(new THREE.TorusGeometry(R*.62,.03,6,22), rim, 0,0,f, g);
    cZ(R*.6, .02, dual ? alu : rim, 0,0,f, g, 20);
    cZ(R*.36, .06, rim, 0,0,f+s*.02, g, 14); cZ(R*.2, .13, dual ? rim : alu, 0,0,f+s*.05, g, 10); cZ(R*.09,.16, mats.team, 0,0,f+s*.05,g,8);
    for(let i=0;i<8;i++){ const a = i*PI/4+.2; cZ(.022,.05, steel, Math.cos(a)*R*.3, Math.sin(a)*R*.3, f+s*.05, g, 6); }
    for(let i=0;i<6;i++){ const a = i*PI/3; cZ(.042,.025, dark, Math.cos(a)*R*.48, Math.sin(a)*R*.48, f+s*.005, g, 8); }
    return g; };
  const axle = (x,p,w=1.7,R=.52) => { cZ(.075,w,steel,x,R,0,p); const d = add(new THREE.SphereGeometry(.2,10,8), steel, x,R,0,p); return d; };
  // half-round wheel fender
  const fender = (x,z,w,r,a0,a1,m,p,y=.52) => { const n = 10, s = new THREE.Shape();
    for(let i=0;i<=n;i++){ const a = a0+(a1-a0)*i/n; s[i?'lineTo':'moveTo'](Math.cos(a)*r, Math.sin(a)*r); }
    for(let i=n;i>=0;i--){ const a = a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*(r-.04), Math.sin(a)*(r-.04)); }
    const g = new THREE.ExtrudeGeometry(s, {depth:w, bevelEnabled:false}); g.translate(0,0,-w/2); return add(g, m, x,y,z, p); };
  const flap = (x,z,p,h=.55,y=.5) => { B(.03,h,.6,rubber,x,y,z,p); B(.05,.06,.62,alu,x,y+h/2,z,p); B(.035,.09,.5,white,x-.01,y-h/2+.09,z,p); };
  const grn = paint(0x2f8a4e,{roughness:.55}), grnD = paint(0x1f5f37), drumW = M(0xf1eee4,{roughness:.5,flatShading:false}), drumT = mats.team, conc = M(0xa9a59b), chuteM = paint(0xd9d6cc,{roughness:.6}), org = M(0xf28a1c,{roughness:.6});
  const Y = .92;                                                 // frame height
  // ---- frame ----
  for(const s of [1,-1]) B(8.3,.26,.11,steel,.05,Y,s*.43); for(const x of [-4.0,-2.4,-.6,.6,1.8,3.0,4.1]) B(.14,.2,.8,steel,x,Y,0);
  // ---- conventional cab, short sloped hood ----
  extrude([[1.35,.9],[2.75,.9],[2.85,1.75],[2.5,2.72],[2.3,2.92],[1.45,2.92],[1.35,2.8]],2.2,grn,0,undefined,.06);
  extrude([[2.7,.92],[4.42,.92],[4.42,1.55],[4.2,1.72],[2.72,1.92]],1.36,grn,0,undefined,.08);
  extrude([[2.8,1.9],[4.2,1.72],[4.2,1.83],[2.8,2.03]],.62,mats.team,0,undefined,.02);
  B(1.0,.07,1.6,mats.team,1.9,2.95,0); for(let i=0;i<5;i++) B(.12,.09,.13,amber,2.3,2.96,-.86+i*.43);
  const ws = group(2.7,2.24,0); ws.rotation.z = .345; B(.06,.88,2.0,dark,.03,0,0,ws); for(const s of [1,-1]){ B(.06,.74,.9,glass,.055,0,s*.48,ws); rod([.11,-.38,s*.15],[.1,.15,s*.58],.014,dark,ws); }
  B(.3,.06,2.1,white,.2,.44,0,ws).rotation.z=-.45;
  // grille, bumper
  B(.08,.66,1.0,chrome,4.47,1.24,0); B(.05,.54,.86,dark,4.5,1.24,0); for(let i=0;i<7;i++) B(.05,.54,.035,chrome,4.525,1.24,-.36+i*.12);
  B(.24,.32,2.4,chrome,4.6,.64,0,undefined,.06); B(.03,.12,.46,white,4.73,.64,0); B(.3,.3,.9,steel,4.35,.78,0);
  for(const s of [1,-1]){
    // sculpted front fenders with headlights
    fender(3.55,s*.93,.5,.74,.05,PI-.02,grn,undefined,.52); B(.55,.5,.5,grn,4.4,1.0,s*.93,undefined,.08); B(.5,.14,.3,grn,3.5,1.2,s*.72);
    B(.06,.26,.42,chrome,4.69,1.05,s*.93); cX(.1,.06,lamp,4.72,1.06,s*.84,undefined,12); cX(.1,.06,lamp,4.72,1.06,s*1.03,undefined,12); B(.1,.08,.12,amber,4.55,1.28,s*1.0);
    cX(.05,.05,amber,4.73,.64,s*.8,undefined,8); B(.14,.1,.05,steel,4.74,.55,s*.5);
    for(let i=0;i<5;i++) B(.34,.03,.04,dark,3.3,1.25+i*.07,s*.685);
    // door, window, stripe
    B(1.3,.26,.05,mats.team,2.08,1.5,s*1.1); B(1.3,.04,.06,white,2.08,1.65,s*1.1); B(1.3,.04,.06,white,2.08,1.35,s*1.1);
    extrude([[1.68,1.84],[2.68,1.84],[2.42,2.62],[1.68,2.62]],.05,glass,s*1.105,undefined,.02); B(1.02,.05,.08,chrome,2.17,1.81,s*1.105); B(.03,.78,.07,dark,2.3,2.22,s*1.105);
    for(const x of [1.56,2.74]) B(.03,.9,.04,grnD,x,1.4,s*1.1); B(.18,.05,.06,chrome,1.72,1.72,s*1.12);
    rod([1.45,1.2,s*1.2],[1.45,2.5,s*1.2],.02,chrome); for(const y of [1.25,2.45]) rod([1.45,y,s*1.08],[1.45,y,s*1.2],.018,chrome);
    rod([2.55,2.55,s*1.08],[2.72,2.5,s*1.42],.02,chrome); rod([2.7,1.85,s*1.08],[2.74,1.9,s*1.42],.02,chrome); B(.09,.62,.24,chrome,2.74,2.2,s*1.42); B(.02,.54,.19,glass,2.69,2.2,s*1.42);
    // fuel tank steps
    cX(.3,1.25,chrome,2.05,.68,s*.84,undefined,16); for(const x of [1.6,2.5]) cX(.315,.06,steel,x,.68,s*.84,undefined,16); B(1.1,.05,.26,alu,2.05,.98,s*.98); B(.7,.05,.18,alu,2.05,.5,s*1.1); for(const x of [1.75,2.35]) B(.05,.3,.05,steel,x,.62,s*1.12); B(.1,.14,.4,steel,2.05,.88,s*.6);
    // rear fenders, steel deck, flaps
    for(const x of [-1.75,-3.05]) fender(x,s*.93,.66,.66,x<-2?.35:.12,x<-2?PI-.12:PI-.35,grn,undefined,.52);
    B(.42,.05,.64,grn,-2.4,1.06,s*.93); for(const x of [-1.2,-2.4,-3.65]) rod([x,Y,s*.42],[x,1.05,s*.9],.035,steel); flap(-3.72,s*.93,undefined,.55,.62);
    // side rail + reflectors
    B(2.0,.14,.08,mats.team,.15,.98,s*1.1); for(const x of [-.7,.95]) B(.08,.08,.66,steel,x,.96,s*.78); for(let i=0;i<4;i++) B(.24,.06,.03,i%2?white:tail,-.55+i*.46,.98,s*1.15);
    for(let k=0;k<2;k++) cX(.055,.05,k?amber:tail,-4.17,.92,s*(.3+k*.18),undefined,8); B(.05,.16,.5,steel,-4.13,.92,s*.4);
  }
  // spare chute sections stowed on the sides
  for(const s of [1,-1]) for(const k of [0,1]){ const g = group(-.35+k*.95-.12,.74,s*1.0); g.rotation.z = 0; const sh = []; for(let i=0;i<=8;i++){ const a = PI*i/8; sh.push([Math.cos(a)*.24,Math.sin(a)*.24]); } for(let i=8;i>=0;i--){ const a = PI*i/8; sh.push([Math.cos(a)*.2,Math.sin(a)*.2]); }
      const e = new THREE.ExtrudeGeometry(new THREE.Shape(sh.map(q => new THREE.Vector2(...q))),{depth:.85,bevelEnabled:false}); e.translate(0,0,-.425); e.rotateY(PI/2); add(e,chuteM,0,0,0,g); B(.05,.05,.5,steel,-.38,.01,0,g); B(.05,.05,.5,steel,.38,.01,0,g); rod([0,.0,-s*.1],[0,.2,-s*.1],.03,steel,g); }
  // exhaust stack and air cleaner behind the cab
  cY(.13,1.1,chrome,1.2,2.0,-1.0,undefined,12); cY(.07,1.2,chrome,1.2,3.0,-1.0,undefined,10); const ex = cY(.07,.26,chrome,1.14,3.68,-1.0,undefined,10); ex.rotation.z=.5; const ex2 = cY(.055,.02,dark,1.08,3.8,-1.0,undefined,8); ex2.rotation.z=.5; cY(.07,.7,chrome,1.2,1.15,-1.0); for(let i=0;i<5;i++) cY(.14,.04,alu,1.2,1.6+i*.2,-1.0,undefined,12); B(.12,.1,.7,steel,1.2,.95,-.75); B(.2,.05,.1,steel,1.3,2.3,-1.0);
  // water tank (team colour ends)
  cY(.27,1.1,chrome,1.05,1.75,.86,undefined,16); cY(.285,.12,mats.team,1.05,2.28,.86,undefined,16); cY(.285,.08,steel,1.05,1.24,.86,undefined,16); cY(.08,.08,steel,1.05,2.37,.86); B(.3,.1,.6,steel,1.05,1.15,.7); B(.1,.26,.3,steel,1.05,1.05,.5); tube([[1.05,1.5,1.12],[.85,1.25,1.16],[.3,1.12,1.12],[-.8,1.08,1.1]],.03,rubber);
  // ---- drum: mount holds the tilt, `drum` spins about its own X axis ----
  const TI = .235, ax = .82, ay = 2.02, dm = group(ax,ay,0); dm.name = 'drum_mount'; dm.rotation.z = -TI;
  const drum = group(0,0,0,dm); drum.name = 'drum';
  const prof = [[0,.42],[.12,.72],[.45,.98],[1.0,1.17],[1.5,1.23],[2.3,1.23],[2.8,1.15],[3.5,.92],[4.1,.7],[4.42,.6]], len = 4.42;
  const rad = t => { for(let i=1;i<prof.length;i++) if(t<=prof[i][0]){ const [a,b]=prof[i-1],[c,d]=prof[i]; return b+(d-b)*(t-a)/(c-a); } return .6; };
  const dp = (t,a,off=0) => [-t,(rad(t)+off)*Math.cos(a),(rad(t)+off)*Math.sin(a)];
  // rows sit on the profile's corners, so stripes hug the skin
  const rows = []; prof.forEach(([t],i) => { if(i){ const p = prof[i-1][0], n = Math.max(1,Math.round((t-p)/.08)); for(let k=1;k<=n;k++) rows.push(p+(t-p)*k/n); } else rows.push(t); });
  surf(rows.length-1,48,(u,v) => dp(rows[Math.round(u*(rows.length-1))],v*2*PI),drumW,drum,[-2,0,0]);
  const cap = cX(.42,.04,alu,.0,0,0,drum,24);
  const helix = (a0,w,off,m,tw=1.25) => surf(rows.length-2,Math.max(2,Math.round(w*12)),(u,v) => { const t = rows[1+Math.round(u*(rows.length-2))]; return dp(t,a0+tw*t+w*(.5-v),off); },m,drum,[-2.2,0,0]);
  const teamD = drumT;
  for(let k=0;k<3;k++){ helix(k*2*PI/3,.86,.022,teamD); helix(k*2*PI/3+PI/3,.16,.024,org); }
  // bolt ring, riding ring, access hatch
  cX(.52,.12,steel,.04,0,0,drum,18); for(let i=0;i<10;i++){ const a = i*PI/5; cX(.03,.05,chrome,.11,Math.cos(a)*.4,Math.sin(a)*.4,drum,6); } 
  { const g = cyl(1.0,1.0,.16,40); g.rotateZ(PI/2); add(g,steel,-3.5,0,0,drum); } { const g = cyl(.64,.64,.12,28,true); g.rotateZ(PI/2); add(g,alu,-4.4,0,0,drum); } cX(.54,.04,dark,-4.47,0,0,drum,24);
  { const g = group(-1.9,0,0,drum); g.rotation.x = 2.0; B(.6,.06,.44,alu,0,1.235,0,g); B(.5,.06,.34,steel,0,1.26,0,g); for(const [x,z] of [[-.24,.16],[.24,.16],[-.24,-.16],[.24,-.16]]) cY(.03,.05,chrome,x,1.3,z,g,6); }
  { const g = group(-1.9,0,0,drum); g.rotation.x = 2.0+PI; B(.6,.06,.44,alu,0,1.235,0,g); B(.5,.06,.34,steel,0,1.26,0,g); }
  // front pedestal and hydraulic motor
  extrude([[.55,1.0],[1.4,1.0],[1.18,2.3],[.92,2.3]],.5,steel,0); cX(.24,.5,org,1.05,ay+.0,0,undefined,14); for(const s of [1,-1]) rod([1.25,1.05,s*.42],[1.05,1.95,s*.18],.05,steel);
  tube([[1.12,2.1,.2],[1.25,1.7,.45],[1.1,1.2,.5]],.03,rubber); tube([[1.12,2.1,-.2],[1.25,1.7,-.45],[1.1,1.2,-.5]],.03,rubber);
  // rear pedestal with two rollers under the riding ring (t = 3.5)
  const rx = ax-3.5*Math.cos(TI), ryy = ay+3.5*Math.sin(TI);
  for(const s of [1,-1]){ const a = .62, R = 1.0+.15; const x = rx+Math.sin(TI)*-Math.cos(a)*R, y = ryy-Math.cos(TI)*Math.cos(a)*R, z = s*Math.sin(a)*R;
    const r = cX(.15,.24,alu,x,y,z,undefined,14); r.rotation.z = PI/2-TI; const r2 = cX(.05,.42,steel,x,y,z,undefined,8); r2.rotation.z = PI/2-TI;
    for(const d of [-.17,.17]) extrude([[x+d-.03,Y],[x+d+.03,Y],[x+d+.03,y+.1],[x+d-.03,y+.1]],.24,grn,z,undefined,.01); B(.5,.12,.5,steel,x,1.05,s*.55); }
  B(.42,.3,1.1,grn,rx-.24,1.1,0);
  // rear A-frame carrying the hopper
  const mx = ax-len*Math.cos(TI), my = ay+len*Math.sin(TI);
  for(const s of [1,-1]){ rod([-3.7,.95,s*.42],[mx-.05,3.62,s*.78],.065,grn,undefined,8); rod([-2.85,1.0,s*.42],[mx-.05,2.3,s*.72],.05,grn,undefined,8); B(.12,.12,.28,grn,mx-.05,3.55,s*.7); }
  rod([mx-.05,2.05,-.72],[mx-.05,2.05,.72],.05,grn);
  // charge hopper: open funnel above the drum mouth
  const quad = (a,b,c,d,m) => { const g = new THREE.BufferGeometry(); const n = [a,b,c,a,c,d].flat(); g.setAttribute('position',new THREE.Float32BufferAttribute(n,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(12).fill(0),2)); g.computeVertexNormals(); return add(g,m); };
  const hopM = M(0xf28a1c,{roughness:.6,side:THREE.DoubleSide}), hx = mx-.34, top = [[hx-.55,4.05,-.72],[hx+.5,4.05,-.72],[hx+.5,4.05,.72],[hx-.55,4.05,.72]], bot = [[hx-.2,3.15,-.3],[hx+.12,3.3,-.3],[hx+.12,3.3,.3],[hx-.2,3.15,.3]];
  for(let i=0;i<4;i++){ const j=(i+1)%4; quad(bot[i],bot[j],top[j],top[i],hopM); rod(top[i],top[j],.04,steel); rod(bot[i],top[i],.025,steel); }
  B(.3,.05,.56,conc,hx-.04,3.36,0);
  // collector: curved wrap either side of the drum mouth, narrowing down to the chute
  const colM = M(0xd9d6cc,{roughness:.6,side:THREE.DoubleSide}), cxr = mx-.12;
  surf(6,16,(u,v) => { const a = -PI/2-.25 + (PI+.5)*v, k = 1-u; const r = .3+.42*k; return [cxr-.02-.42*Math.cos(a)*(.75+.25*k)-.02, 1.95+1.2*k+0, Math.sin(a)*r]; }, colM, undefined, [cxr+.5,2.4,0]);
  for(const s of [1,-1]) rod([mx-.05,3.1,s*.75],[cxr-.0,3.12,s*.68],.03,steel);
  B(.1,.1,1.5,steel,mx-.05,3.1,0).visible = true;
  // ---- chute: pivots on the turntable under the collector (Y = swing, Z = raise) ----
  const hxC = cxr-.2; cY(.1,.6,steel,hxC+.22,1.2,0); cY(.2,.09,steel,hxC+.1,1.5,0,undefined,18); B(.5,.12,.3,steel,-3.95,1.0,0); B(.5,.1,.26,steel,hxC+.35,1.46,0);
  const ch = group(hxC,1.8,0); ch.name = 'chute'; const cg = group(0,0,0,ch); cg.rotation.z = .47;
  const trough = (x0,x1,r0,r1,m) => { surf(1,12,(u,v) => { const a = PI*v, r = r0+(r1-r0)*u; return [x0+(x1-x0)*u, .22-Math.sin(a)*r, Math.cos(a)*r]; }, m, cg, [(x0+x1)/2,.6,0]); for(const s of [1,-1]) rod([x0,.22,s*r0],[x1,.22,s*r1],.03,steel,cg); };
  trough(.22,-1.0,.36,.31,colM); trough(-.95,-1.9,.33,.28,colM); trough(.16,-1.84,.27,.23,M(0xa9a59b,{side:THREE.DoubleSide}));
  for(const x of [.15,-.95,-1.85]){ const r = x>0?.36:x>-1?.335:.285, p = []; for(let i=0;i<=10;i++){ const a = PI*i/10; p.push([x,.22-Math.sin(a)*(r+.01),Math.cos(a)*(r+.01)]); } tube(p,.028,x<-1?mats.team:steel,cg,14); }
  B(.7,.07,.1,steel,-.4,-.15,0,cg); rod([.05,-.06,0],[-1.0,-.13,0],.045,steel,cg);
  rod([.05,-.25,0],[-.75,-.45,0],.045,chrome,ch); rod([.0,-.03,0],[.05,-.28,0],.06,steel,ch); rod([-.7,-.44,0],[-.62,-.38,0],.06,steel,ch);
  for(const s of [1,-1]) { B(.4,.04,.04,mats.team,-1.6,.26,s*.31,cg); }
  // ladder and platform on the right side
  for(const z of [.0]){ const x0=-4.12, x1=-3.72; for(const x of [x0,x1]) rod([x,.7,1.12],[x,3.5,1.0],.028,chrome); for(let i=0;i<10;i++){ const y=.8+i*.28; rod([x0,y,1.12-(y-.7)*.043],[x1,y,1.12-(y-.7)*.043],.02,chrome); }
    B(.75,.05,.42,alu,-3.75,3.0,.86); rod([-3.92,.98,1.1],[-3.92,.98,.4],.035,steel); rod([mx-.05,3.0,.7],[-3.75,2.98,.8],.04,steel);
    for(const x of [-4.1,-3.4]) rod([x,3.0,1.04],[x,3.85,1.04],.022,chrome); rod([-4.1,3.85,1.04],[-3.4,3.85,1.04],.022,chrome); rod([-4.1,3.45,1.04],[-3.4,3.45,1.04],.018,chrome); }
  // rear bumper, lights, control box
  B(.12,.16,2.1,alu,-4.18,.66,0); for(let i=0;i<6;i++) B(.03,.1,.26,i%2?white:tail,-4.25,.66,-.75+i*.3); for(const s of [1,-1]) rod([-4.05,.9,s*.43],[-4.15,.68,s*.43],.045,steel);
  B(.3,.42,.3,org,-3.95,1.32,-.78); B(.06,.3,.06,steel,-3.95,1.05,-.6); rod([-3.95,1.0,-.78],[-3.95,.95,-.4],.035,steel); rod([-3.95,1.15,-.78],[-3.95,.95,-.78],.035,steel); for(let i=0;i<3;i++) rod([-4.02+i*.07,1.5,-.78],[-4.02+i*.07,1.64,-.8],.014,i%2?mats.red:dark);
  cY(.08,.14,amber,1.95,3.05,.55); cY(.08,.14,amber,1.95,3.05,-.55);
  axle(3.55); axle(-1.75); axle(-3.05); rod([-3.05,.55,0],[1.2,.8,0],.06,steel); for(const s of [1,-1]) for(const x of [-1.75,-3.05,3.55]){ B(.8,.1,.1,steel,x,.7,s*.43); B(.12,.28,.12,steel,x,.76,s*.43); }
  for(const s of [1,-1]) wheel(3.55,s*.98,s,false);
  for(const x of [-1.75,-3.05]) for(const s of [1,-1]) wheel(x,s*.92,s,true);
}});
