// Car ferry. ramp hinges with rotation.z (0 = level, about 1.2 = raised); hide ramp_cables while it moves.
registerVehicle({ id:'ferry', nation:'United States', name:'Car Ferry', role:'Roll-on car ferry with bow ramp', naval:true, draft:2.6, build(K){
  // ---- small helpers ----
  const {THREE,add,box,cyl,extrude,plate,frustum,group,mats,M,paint} = K, PI = Math.PI;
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
  const W = M(0xf4f2ea,{roughness:.6}), WS = M(0xf4f2ea,{roughness:.6,flatShading:false}), wd = M(0xd9d8d0), redH = M(0xa8321f,{roughness:.8,flatShading:false}), blk = M(0x1d2023,{flatShading:false}), deckC = M(0x565c5f), buff = M(0xb8925f), gdeck = M(0x5d7f74), yel = M(0xf2c21e,{roughness:.6}), org = M(0xf0701a,{roughness:.6}), T = mats.team;
  const YD = 5, YB = 6.2, S2 = 9.4, S3 = 12.4, S4 = 15.1, sm = t => { t = Math.max(0,Math.min(1,t)); return t*t*(3-2*t); };
  // ================= HULL =================
  const xs = y => -28+1.6*(1-Math.min(y/YD,1)), xb = y => 26-7*Math.pow(1-Math.min(y/YD,1),1.3);
  const hb = (u,y) => { const d = u<.08 ? 6.2+.8*Math.sin(u/.08*PI/2) : 7-2*sm((u-.72)/.28), k = u<.2 ? 3.5+2.3*u/.2 : 5.8-5.3*sm((u-.6)/.4); return k+(d-k)*Math.pow(Math.min(1,y/4),.6); };
  const hx = (u,y) => xs(y)+(xb(y)-xs(y))*u, uAt = x => (x+28)/54;
  for(const s of [1,-1]){
    for(const [y0,y1,m,n] of [[0,2.45,redH,5],[2.45,2.85,blk,1],[2.85,3.45,WS,2],[3.45,4.65,T,2],[4.65,YB,WS,2]]) surf(44,n,(u,v) => { const y = y0+(y1-y0)*v; return [hx(u,y),y,s*hb(u,y)]; }, m, undefined, [0,(y0+y1)/2,0]);
    surf(44,1,(u,v) => { const y = YD-.05+(YB-YD+.05)*v; return [hx(u,y),y,s*(hb(u,y)-.32)]; }, WS, undefined, [0,5.5,s*60]);
    surf(44,1,(u,v) => [hx(u,YB),YB,s*(hb(u,YB)-.32*v)], T, undefined, [0,0,s*6.8]);
    const line = (y,r,m,o=0) => tube(Array.from({length:23},(_,i) => { const u = i/22; return [hx(u,y),y,s*(hb(u,y)+o)]; }), r, m, undefined, 60);
    line(4.95,.15,blk,.02); line(2.88,.07,W); line(YB+.02,.07,W,-.05);
    for(let i=0;i<19;i++){ const x = -26+i*2.8, u = uAt(x); if(x>-23.5&&x<9.5) continue; B(.12,1.1,.22,wd,x,5.55,s*(hb(u,6)-.4)); }
    for(let i=0;i<14;i++) { const x = -22+i*2.4; const o = cZ(.24,.12,blk,x,3.15,s*(hb(uAt(x),3.15)+.0),undefined,12); cZ(.3,.06,W,x,3.15,s*(hb(uAt(x),3.15)),undefined,12); }
    for(let i=0;i<11;i++){ const x = -20+i*2.7; cY(.24,1.5,rubber,x,4.3,s*7.18,undefined,8).scale.set(1,1,.8); }
    // anchor and hawse
    { const x = 20.6, z = hb(.905,4)+.02; cZ(.42,.2,blk,x,4.35,s*z,undefined,14); rod([x,4.3,s*(z+.12)],[x,3.2,s*(z+.05)],.1,steel); B(1.1,.2,.24,steel,x,3.2,s*(z)); for(const d of [-.5,.5]) rod([x+d,3.2,s*z],[x+d*1.3,3.65,s*(z+.06)],.09,steel); }
    // draft marks, thruster mark
    for(let i=0;i<5;i++) B(.35,.1,.12,W,-24.5,.7+i*.42,s*(hb(uAt(-24.5),.7+i*.42)));
    cZ(.6,.3,blk,14.2,1.35,s*(hb(uAt(14.2)+.03,1.35)-.02),undefined,16);
    // screws and rudders
    rod([-20,1.3,s*2.2],[-25.6,1.2,s*2.2],.16,steel); cX(.32,.5,mats.brass,-25.5,1.2,s*2.2); for(let i=0;i<4;i++){ const g = group(-25.55,1.2,s*2.2); g.rotation.x = i*PI/2; B(.1,.85,.42,mats.brass,0,.55,0,g).rotation.y = .5; }
    B(1.0,2.0,.16,redH,-26.7,1.25,s*2.2); cY(.1,1.4,steel,-26.7,2.4,s*2.2);
  }
  surf(44,2,(u,v) => [hx(u,0),0,hb(u,0)*(2*v-1)], redH, undefined, [0,5,0]);
  for(const [y0,y1,m] of [[0,2.45,redH],[2.45,2.85,blk],[2.85,3.45,W],[3.45,4.65,T],[4.65,YD,W]]) for(const u of [0,1]) surf(3,2,(a,v) => { const y = y0+(y1-y0)*a; return [hx(u,y),y,hb(u,y)*(2*v-1)]; }, m, undefined, [0,(y0+y1)/2,0]);
  const poly = []; for(let i=0;i<=30;i++) poly.push([hx(i/30,YD),hb(i/30,YD)-.2]); for(let i=30;i>=0;i--) poly.push([hx(i/30,YD),-hb(i/30,YD)+.2]);
  plate(poly,YD-.25,YD,deckC,undefined,0);
  for(const s of [1,-1]) for(const x of [25.8,-27.8]) B(.4,1.35,.55,T,x,5.6,s*(hb(uAt(x),6)-.2));
  // ================= VEHICLE DECK MARKINGS =================
  for(const z of [-5,5]) B(51.5,.08,.2,yel,-.6,YD+.03,z*.92);
  for(const z of [-2.35,0,2.35]) for(let i=0;i<17;i++) B(1.9,.08,.18,W,-24.6+i*3.05,YD+.03,z);
  for(const z of [-3.5,-1.17,1.17,3.5]) for(const x of [13.5,20.5]){ B(1.7,.08,.24,W,x,YD+.03,z); add(new THREE.CylinderGeometry(.62,.62,.08,3),W,x+1.1,YD+.03,z).rotation.y = PI/2; }
  for(let i=0;i<9;i++) B(.9,.09,1.0,i%2?blk:yel,25.35,YD+.03,-4.4+i*1.1);
  // ================= BOW RAMP: `ramp` hinges on Z at the deck edge =================
  const ramp = group(26.05,YD-.02,0); ramp.name = 'ramp'; const RA = -.13; ramp.rotation.z = RA;
  B(6.4,.3,9.2,deckC,3.3,-.13,0,ramp); cZ(.2,9.4,steel,0,-.08,0,ramp); for(let i=0;i<13;i++) B(.12,.08,7.7,steel,.6+i*.44,.05,0,ramp);
  for(const s of [1,-1]){ B(6.4,.55,.22,T,3.3,.1,s*4.62,ramp); for(let i=0;i<8;i++) B(.8,.08,.5,i%2?blk:yel,.5+i*.8,.06,s*4.2,ramp); B(.5,.3,.3,yel,4.3,.45,s*4.62,ramp); for(const z of [1.2,3.2]) B(6.2,.3,.25,steel,3.2,-.4,s*z,ramp); }
  for(let i=0;i<9;i++) B(.9,.1,.96,i%2?W:mats.red,6.85,-.16,-4.2+i*1.05,ramp).rotation.z = -.12;
  const cables = group(); cables.name = 'ramp_cables';
  for(const s of [1,-1]){ const z = s*4.62;
    B(.9,5.4,.8,T,24.7,7.5,s*4.75,undefined,.1); B(1.1,.3,1.0,W,24.7,10.2,s*4.75); B(1.0,.3,.9,W,24.7,8.4,s*4.75); cZ(.42,.3,steel,25.1,9.6,z,undefined,14); cY(.12,.35,amber,24.7,10.5,s*4.75); B(.35,.3,.4,lamp,25.2,8.9,s*4.75); B(1.6,.6,.5,W,23.5,5.3,s*4.95);
    rod([25.45,9.6,z],[26.05+4.3*Math.cos(RA)-.6*Math.sin(RA),YD-.02+4.3*Math.sin(RA)+.6*Math.cos(RA),z],.07,steel,cables); cY(.09,2.8,chrome,25.25,7.0,s*4.75); }
  // ================= SIDE CASINGS carrying the passenger decks =================
  const rail = (pts,y,closed) => { const n = pts.length; for(let i=0;i<(closed?n:n-1);i++){ const a = pts[i], b = pts[(i+1)%n], L = Math.hypot(b[0]-a[0],b[1]-a[1]), k = Math.max(1,Math.round(L/1.9));
      for(let j=0;j<k;j++) cY(.045,1.05,W,a[0]+(b[0]-a[0])*j/k,y+.52,a[1]+(b[1]-a[1])*j/k,undefined,5); for(const h of [.38,.72,1.06]) rod([a[0],y+h,a[1]],[b[0],y+h,b[1]],h>1?.055:.035,W,undefined,5); }
    if(!closed) cY(.045,1.05,W,pts[n-1][0],y+.52,pts[n-1][1],undefined,5); };
  for(const s of [1,-1]){
    B(32,S2-YD,1.72,W,-7,(S2+YD)/2,s*6.1,undefined,.08);
    for(let i=0;i<10;i++){ const x = -21+i*3.1; B(2.1,1.5,.1,wd,x,7.6,s*6.98); B(1.8,1.2,.14,glass,x,7.6,s*6.99); }
    B(32.1,.22,.12,T,-7,8.85,s*7.0); B(32.1,.12,.1,wd,-7,6.6,s*7.0);
    for(let i=0;i<8;i++) B(1.0,.16,.12,lamp,-20.5+i*3.8,8.9,s*5.22); for(let i=0;i<5;i++) B(.9,2.0,.1,i%2?mats.red:T,-19+i*6,6.05,s*5.22);
    // boarding stairs beside the portal
    for(let i=0;i<13;i++) B(.42,.09,1.1,deckC,13.9-i*.36,YD+.35+i*.345,s*5.85); for(const d of [-.58,.58]) { rod([14.1,YD+.1,s*(5.85+d)],[9.3,S2+.2,s*(5.85+d)],.09,W); rod([14.1,YD+1.2,s*(5.85+d)],[9.3,S2+1.25,s*(5.85+d)],.045,W); for(let i=0;i<5;i++) cY(.04,1.1,W,13.7-i*.98,YD+.85+i*.93,s*(5.85+d),undefined,5); }
    // mooring bitts and winch on the open deck
    for(const x of [16.8,-25.6]){ B(1.3,.14,.6,blk,x,YD+.07,s*5.45); for(const d of [-.35,.35]){ cY(.17,.65,blk,x+d,YD+.4,s*5.45); cY(.22,.1,blk,x+d,YD+.74,s*5.45); } }
    B(1.5,.4,.9,W,19.2,YD+.2,s*5.0); cX(.42,1.0,org,19.2,YD+.62,s*5.0,undefined,12); for(const d of [-.55,.55]) cX(.55,.1,steel,19.2+d,YD+.62,s*5.0,undefined,14);
  }
  // portal header with hazard stripes, clearance lamps
  B(.7,1.1,14.1,W,9.15,S2-.3,0); for(let i=0;i<16;i++){ const b = B(.12,.6,.36,i%2?blk:yel,9.52,S2-.42,-4.8+i*.64); b.rotation.x = 0; b.scale.z = 1.78; } B(.6,1.0,14.1,W,-22.9,S2-.3,0);
  for(const z of [-3.5,-1.17,1.17,3.5]) { B(.2,.4,.4,M(0x2fbf5a),9.55,S2-1.0,z); B(.15,.25,.12,steel,9.5,S2-.8,z); }
  // stern door, raised shut
  B(.45,4.0,9.6,T,-27.5,YD+2,0); for(let i=0;i<9;i++) B(.25,3.8,.22,W,-27.75,YD+2,-4.4+i*1.1); for(const y of [.4,2,3.7]) B(.3,.22,9.6,W,-27.78,YD+y,0); for(const s of [1,-1]){ B(1.0,4.8,.8,W,-27.2,YD+2.4,s*5.2); cY(.12,.35,amber,-27.2,YD+4.95,s*5.2); rod([-27.0,YD+4.6,s*5.2],[-23.2,S2-.2,s*5.6],.09,W); }
  // ================= PASSENGER DECKS =================
  const slab = (x0,x1,y,w,m) => { B(x1-x0,.3,w*2,W,(x0+x1)/2,y+.15,0); for(const s of [1,-1]) B(x1-x0+.1,.36,.14,T,(x0+x1)/2,y+.13,s*w); for(const x of [x0,x1]) B(.14,.36,w*2+.1,T,x,y+.13,0); B(x1-x0-.5,.1,w*2-.5,m,(x0+x1)/2,y+.33,0); };
  slab(-23.4,9.6,S2,7.2,buff); slab(-21.6,8.6,S3,7.1,buff); slab(-14.2,6.4,S4,5.0,gdeck);
  const house = (x0,x1,y0,y1,w,ww,gap) => { B(x1-x0,y1-y0,w*2,W,(x0+x1)/2,(y0+y1)/2,0,undefined,.1); const wy = y0+(y1-y0)*.6, n = Math.floor((x1-x0-.8)/gap), nz = Math.floor((w*2-.8)/gap);
    for(const s of [1,-1]) for(let i=0;i<n;i++){ const x = (x0+x1)/2+(i-(n-1)/2)*gap; if(i%7==3){ B(.95,2.0,.12,T,x,y0+1.25,s*w); B(.4,.4,.16,glass,x,y0+1.75,s*w); } else { B(ww,1.05,.14,glass,x,wy,s*w); B(ww+.16,.1,.2,wd,x,wy-.58,s*w); } }
    for(const x of [x0,x1]) for(let i=0;i<nz;i++) B(.14,1.05,ww,glass,x,wy,(i-(nz-1)/2)*gap); };
  house(-19.8,7.4,S2+.3,S3,5.3,1.4,1.8); house(-12.6,5,S3+.3,S4,4.3,1.3,1.7);
  for(const s of [1,-1]) { for(let i=0;i<8;i++) cY(.1,S3-S2-.3,W,-21+i*4.15,(S2+S3+.3)/2,s*6.85,undefined,8); }
  rail([[9.4,7.0],[-23.2,7.0],[-23.2,-7.0],[9.4,-7.0]],S2+.35); rail([[9.4,-5.1],[9.4,5.1]],S2+.35);
  rail([[8.4,6.9],[-21.4,6.9],[-21.4,-6.9],[8.4,-6.9]],S3+.35,true); rail([[2.0,4.85],[-14,4.85],[-14,-4.85],[2.0,-4.85]],S4+.35);
  // sun deck: benches in rows, life rafts, stairs
  for(let i=0;i<4;i++) for(const z of [-2.6,0,2.6]){ const x = -20.2+i*1.75; B(.5,.1,2.0,T,x,S3+.8,z); B(.1,.5,2.0,T,x-.25,S3+1.05,z); for(const d of [-.8,.8]) B(.4,.45,.1,wd,x,S3+.57,z+d); }
  for(const z of [-3,-1,1,3]) B(.45,.4,1.4,wd,8.3,S2+.55,z);
  for(const s of [1,-1]){ for(let i=0;i<3;i++){ const x = 4.0+i*1.5; cX(.34,1.1,W,x,S3+.85,s*6.0,undefined,12); for(const d of [-.3,.3]) cX(.36,.07,T,x+d,S3+.85,s*6.0,undefined,12); B(.9,.3,.5,steel,x,S3+.45,s*6.0); }
    // lifeboats on davits
    for(const x of [-9.6,-2.6]){ const g = group(x,S3+1.95,s*6.25); const h = add(new THREE.SphereGeometry(1,16,8,0,PI*2,PI/2,PI/2),org,0,0,0,g); h.scale.set(2.6,.95,.95); const t = add(new THREE.SphereGeometry(1,16,6,0,PI*2,0,PI/2),org,0,0,0,g); t.scale.set(2.5,.75,.88); B(5.0,.14,1.8,W,0,0,0,g,.1).scale.x=.9; B(1.0,.45,.8,org,-1.1,.75,0,g); B(.06,.25,.6,glass,-.58,.78,0,g); for(let i=0;i<4;i++) for(const q of [1,-1]) B(.4,.2,.08,glass,-.6+i*.62,.38,q*.76,g);
      for(const d of [-1.9,1.9]){ tube([[x+d,S3+.3,s*4.75],[x+d,S3+2.6,s*4.8],[x+d,S3+3.35,s*5.5],[x+d,S3+3.2,s*6.25]],.12,W,undefined,12); rod([x+d,S3+3.2,s*6.25],[x+d,S3+1.9,s*6.25],.04,steel); B(.4,.7,.6,W,x+d,S3+.65,s*6.1); } }
    // stairs between decks (aft)
    const stair = (x0,y0,x1,y1,z) => { const n = 9; for(let i=0;i<n;i++) B(.36,.08,.9,deckC,x0+(x1-x0)*(i+.5)/n,y0+(y1-y0)*(i+.5)/n,z); for(const d of [-.48,.48]){ rod([x0,y0,z+d],[x1,y1,z+d],.07,W); rod([x0,y0+1,z+d],[x1,y1+1,z+d],.045,W); for(const k of [0,.5,1]) cY(.04,1,W,x0+(x1-x0)*k,y0+(y1-y0)*k+.5,z+d,undefined,5); } };
    stair(-16.6,S3+.35,-13.9,S4+.2,s*3.7); 
    for(const [x,y] of [[-6.1,S3+1.3],[4.2,S2+1.4],[-17,S2+1.4]]){ add(new THREE.TorusGeometry(.38,.11,6,16),org,x,y,s*(y>S3?4.42:5.42)); }
  }
  // ================= BRIDGE =================
  const BY = S4+.3;
  frustum([[-1.2,-3.9],[4.6,-3.9],[4.6,3.9],[-1.2,3.9]],[[-1.2,-3.9],[5.2,-3.9],[5.2,3.9],[-1.2,3.9]],BY,BY+2.75,W);
  frustum([[.4,-3.98],[4.92,-3.98],[4.92,3.98],[.4,3.98]],[[.4,-3.98],[5.2,-3.98],[5.2,3.98],[.4,3.98]],BY+1.2,BY+2.35,glass);
  for(let i=0;i<8;i++) rod([4.9,BY+1.15,-3.9+i*1.114],[5.22,BY+2.4,-3.9+i*1.114],.07,W); for(const s of [1,-1]){ for(let i=0;i<4;i++) rod([.5+i*1.35,BY+1.15,s*3.98],[.5+i*1.4,BY+2.4,s*3.98],.07,W); B(.95,2.0,.12,T,-.5,BY+1.05,s*3.92);
    B(2.6,.22,3.4,W,3.0,BY+.05,s*5.6); B(2.3,.06,3.2,buff,3.0,BY+.18,s*5.6); for(const x of [1.72,4.28]) B(.14,1.0,3.4,W,x,BY+.6,s*5.6); B(2.7,1.0,.14,T,3.0,BY+.6,s*7.28); B(.14,.35,3.3,T,4.36,BY+.75,s*5.6); rod([3.0,S3+.4,s*4.4],[3.0,BY,s*6.8],.12,W);
    B(.5,.7,.5,steel,3.6,BY+.55,s*6.6); cY(.05,1.0,W,2.0,BY+1.2,s*7.1); add(new THREE.SphereGeometry(.24,10,8),lamp,2.0,BY+1.8,s*7.1); B(.5,.5,.12,s>0?M(0x1fae4b):mats.red,3.6,BY+.65,s*7.38); }
  B(7.2,.28,8.6,W,2.05,BY+2.85,0); B(6.6,.12,8.0,T,2.05,BY+3.0,0); B(1.2,.2,1.2,W,3.6,BY+3.1,2.2); B(1.2,.2,1.2,W,3.6,BY+3.1,-2.2);
  const MY = BY+3; extrude([[.3,MY],[1.7,MY],[1.15,MY+4],[.7,MY+4]],.7,W,0); for(const [y,w] of [[1.7,3.4],[3.0,2.6]]) B(.3,.16,w,W,1.0,MY+y,0); 
  B(.9,.16,.9,W,1.5,MY+2.2,0); cY(.14,.4,steel,1.7,MY+2.45,0); B(.25,.2,3.0,T,1.7,MY+2.7,0); cY(.12,.4,steel,.95,MY+4.15,0); B(.2,.16,2.0,W,.95,MY+4.4,0); cY(.05,2.0,steel,.8,MY+5.0,0);
  for(const s of [1,-1]){ cY(.04,1.6,steel,1.0,MY+2.5,s*1.6); cY(.13,.25,s>0?mats.red:lamp,1.0,MY+3.2,s*1.2); cY(.3,.7,W,-.4,MY+.4,s*2.8); add(new THREE.SphereGeometry(.62,14,10),W,-.4,MY+1.0,s*2.8); cY(.035,3.2,steel,4.6,MY+1.6,s*3.6); B(.4,.4,.5,lamp,4.9,MY+.4,s*1.2); B(.2,.3,.2,steel,4.9,MY+.15,s*1.2); }
  // ================= TWIN FUNNELS =================
  for(const s of [1,-1]){ const z = s*2.9, F = (y0,y1,m,g=0) => { const o = y => -(y-BY)*.17, q = .14*(1); extrude([[-11.2+o(y0)-g,y0],[-7.4+o(y0)*1.5+g,y0],[-7.4+o(y1)*1.5+g,y1],[-11.2+o(y1)-g,y1]],1.9+g*2,m,z,undefined,.12); };
    F(BY-.05,BY+.5,W,.15); F(BY+.4,BY+3.3,T); F(BY+3.3,BY+3.9,W,.05); F(BY+3.9,BY+4.5,T); F(BY+4.5,BY+5.4,blk,.05);
    for(const d of [0,.75,1.5]){ const c = cY(.24,.8,steel,-11.2+d,BY+5.65,z,undefined,12); c.rotation.z = .2; cY(.18,.03,blk,-11.28+d,BY+6.05,z,undefined,10).rotation.z = .2; }
    for(let i=0;i<5;i++) B(1.4,.1,.1,blk,-9.7,BY+1.0+i*.24,z+s*.98); for(let i=0;i<9;i++) B(.06,.06,.5,W,-7.4-(1+i*.42)*.255+.06,BY+1+i*.42,z);
  }
  B(2.2,1.2,2.4,W,-9.3,BY+.6,0); B(.12,.7,2.0,wd,-8.15,BY+.7,0); B(1.6,.1,1.8,T,-9.3,BY+1.25,0);
  for(const z of [-2.2,2.2]) for(const x of [-5.2,-3.2]){ cY(.28,.9,W,x,BY+.5,z); const e = add(new THREE.SphereGeometry(.42,10,8),W,x+.1,BY+1.05,z); cX(.32,.12,T,x+.5,BY+1.05,z); }
  for(const x of [-5.4,-3.4]) B(1.3,.4,1.6,glass,x,BY+.2,0); B(1.6,.14,2.0,W,-5.4,BY+.08,0); B(1.6,.14,2.0,W,-3.4,BY+.08,0);
  // name boards on the promenade rails
  for(const s of [1,-1]){ B(11,1.25,.12,T,-7,S2+.95,s*7.1); const m = add(new THREE.PlaneGeometry(10.4,1.3),textMat('CAR FERRY','#f4f2ea',1024,128),-7,S2+.95,s*7.22); if(s<0) m.rotation.y = PI; }
  // stern light
  cY(.06,2.2,W,-23.1,S2+1.4,0); add(new THREE.SphereGeometry(.2,8,6),lamp,-23.1,S2+2.55,0);
}});
