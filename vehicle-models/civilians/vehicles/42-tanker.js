// Fuel tanker: red cab-over tractor + chrome tank trailer. Groups cab and trailer both pivot at the kingpin (rotate about Y).
registerVehicle({ id:'tanker', nation:'United States', name:'Fuel Tanker', role:'Chrome tank semi-trailer hauling fuel', build(K){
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
  const red = paint(0xc22a1f,{roughness:.55}), redD = paint(0x8f1d16);
  const cab = group(3.3,0,0); cab.name = 'cab'; const C = group(-3.3,0,0,cab);           // both groups pivot on the kingpin
  const trailer = group(3.3,0,0); trailer.name = 'trailer'; const T = group(-3.3,0,0,trailer);

  // ================= CAB-OVER TRACTOR (flat nose) =================
  for(const s of [1,-1]){ B(6.9,.26,.1,steel,5.35,.86,s*.42,C); }
  for(const x of [2.1,4.6,5.6,6.6]) B(.14,.2,.8,steel,x,.86,0,C);
  // cab shell with wheel arch cut out
  const arch = []; for(let i=0;i<=8;i++){ const a = PI*i/8; arch.push([7.72+Math.cos(a)*.66, .6+Math.sin(a)*.66]); }
  extrude([[8.95,.66],[8.95,2.02],[8.74,3.2],[8.5,3.5],[6.7,3.62],[6.6,3.5],[6.6,.98],[7.06,.98],...arch.slice(0,-1).reverse(),[8.38,.66]], 2.44, red, 0, C, .06);
  B(1.7,.5,1.5,dark,7.7,1.0,0,C);
  cZ(.075,1.9,steel,7.72,.52,0,C);
  for(const s of [1,-1]){
    fender(7.72,s*1.13,.24,.72,0,PI,dark,C,.6);
    // team band round the cab + white pinstripes
    B(2.4,.34,.05,teamS,7.77,1.72,s*1.225,C); B(2.4,.05,.06,white,7.77,1.93,s*1.225,C); B(2.4,.05,.06,white,7.77,1.51,s*1.225,C);
    // door
    B(1.02,.04,.05,redD,8.12,3.22,s*1.225,C); for(const x of [7.6,8.62]) B(.035,1.9,.05,redD,x,2.26,s*1.225,C);
    extrude([[7.68,2.12],[8.54,2.12],[8.42,3.08],[7.68,3.08]], .06, glass, s*1.225, C, .02);
    B(.03,.96,.08,dark,8.18,2.6,s*1.225,C); B(.86,.05,.09,chrome,8.1,2.08,s*1.23,C);
    B(.2,.05,.07,chrome,7.76,1.4,s*1.25,C);
    // sleeper window + vent
    B(.46,.46,.06,glass,7.06,2.72,s*1.225,C); B(.54,.05,.08,chrome,7.06,2.98,s*1.225,C); B(.54,.05,.08,chrome,7.06,2.46,s*1.225,C);
    for(let i=0;i<4;i++) B(.4,.035,.06,dark,7.06,2.3-i*.07,s*1.225,C);
    // grab rails and steps
    rod([7.52,1.55,s*1.32],[7.52,2.75,s*1.32],.02,chrome,C); for(const y of [1.6,2.7]) rod([7.52,y,s*1.2],[7.52,y,s*1.32],.018,chrome,C);
    B(.4,.05,.2,chrome,8.66,.72,s*1.24,C); B(.36,.05,.16,chrome,8.66,1.06,s*1.28,C);
    // mirrors
    rod([8.62,3.05,s*1.2],[8.78,3.0,s*1.6],.022,chrome,C); rod([8.7,2.2,s*1.2],[8.78,2.25,s*1.6],.022,chrome,C);
    B(.1,.72,.26,chrome,8.8,2.62,s*1.6,C); B(.02,.62,.2,glass,8.745,2.62,s*1.6,C); cY(.1,.05,chrome,8.8,2.2,s*1.6,C);
    // headlights in chrome bezels
    B(.07,.34,.62,chrome,9.0,1.28,s*.88,C); for(const k of [0,1]){ cX(.125,.07,lamp,9.04,1.28,s*(.74+k*.28),C,14); } B(.06,.12,.12,amber,9.02,1.54,s*1.1,C);
    B(.05,.3,.07,amber,8.93,1.95,s*1.19,C);
    // stacks
    cY(.1,1.0,chrome,6.38,1.55,s*1.02,C,12); cY(.15,1.35,chrome,6.38,2.5,s*1.02,C,14); for(let i=0;i<7;i++) cY(.158,.05,alu,6.38,1.95+i*.18,s*1.02,C,14);
    cY(.085,.85,chrome,6.38,3.55,s*1.02,C,12); const e = cY(.085,.3,chrome,6.32,4.05,s*1.02,C,12); e.rotation.z = .5; const e2 = cY(.07,.02,dark,6.245,4.19,s*1.02,C,10); e2.rotation.z=.5;
    B(.3,.06,.12,steel,6.52,2.1,s*1.02,C); B(.3,.06,.12,steel,6.52,3.0,s*1.02,C); B(.34,.08,.6,steel,6.38,1.03,s*.8,C);
    // fuel tank with straps
    cX(.33,1.45,chrome,5.45,.72,s*.88,C,18); cX(.27,1.5,alu,5.45,.72,s*.88,C,16);
    for(const x of [4.95,5.95]){ cX(.345,.06,steel,x,.72,s*.88,C,18); } cY(.07,.08,redD,5.9,1.06,s*.95,C); B(1.0,.04,.24,steel,5.45,1.06,s*.8,C); B(.1,.12,.5,steel,5.45,.86,s*.6,C);
    // drive wheels, fenders
    for(const x of [3.95,2.62]) { fender(x,s*.92,.64,.62,.2,PI-.2,red,C); rod([x,1.15,s*.4],[x,1.15,s*.9],.035,steel,C); rod([x,.86,s*.42],[x,1.16,s*.42],.035,steel,C); }
    rod([2.05,.86,s*.4],[1.94,.92,s*1.2],.035,steel,C); flap(1.94,s*.94,C,.6,.6);
    // tail lamps
    B(.05,.13,.4,steel,1.88,.86,s*.36,C); for(const k of [0,1]) cX(.05,.05,k?amber:tail,1.84,.86,s*(.28+k*.16),C,8);
  }
  // nose: windscreen, grille, bumper, visor
  const ws = group(8.86,2.6,0,C); ws.rotation.z = .176;
  B(.06,1.0,2.16,dark,.045,0,0,ws); for(const s of [1,-1]){ B(.06,.88,.98,glass,.07,0,s*.52,ws); rod([.13,-.42,s*.2],[.12,.22,s*.62],.014,dark,ws); }
  B(.36,.07,2.3,teamS,.2,.6,0,ws).rotation.z = -.35;
  B(.05,.3,2.44,teamS,9.0,1.86,0,C); B(.06,.045,2.44,white,9.0,2.03,0,C); B(.06,.045,2.44,white,9.0,1.69,0,C);
  B(.06,.62,1.12,chrome,9.0,1.3,0,C); B(.06,.5,1.0,dark,9.015,1.3,0,C); for(let i=0;i<6;i++) B(.05,.035,1.0,chrome,9.04,1.1+i*.08,0,C); B(.06,.5,.05,chrome,9.05,1.3,0,C);
  B(.22,.34,2.5,chrome,9.0,.72,0,C,.06); B(.03,.12,.5,white,9.12,.72,0,C); for(const s of [1,-1]){ cX(.07,.04,amber,9.12,.72,s*.85,C,10); B(.08,.12,.05,steel,9.13,.62,s*.45,C); }
  B(.14,.1,1.9,steel,8.86,.56,0,C);
  // roof
  B(1.5,.07,1.7,teamS,7.55,3.6,0,C).rotation.z = -.066; for(let i=0;i<5;i++) B(.12,.09,.13,amber,8.42,3.56,-.9+i*.45,C);
  for(const s of [1,-1]){ cX(.045,.75,chrome,7.9,3.7,s*.35,C,8); const h = add(new THREE.CylinderGeometry(.1,.045,.2,10),chrome,8.36,3.7,s*.35,C); h.rotation.z=-PI/2; B(.05,.1,.05,steel,7.75,3.64,s*.35,C); }
  B(.5,.09,.5,white,7.2,3.67,0,C); rod([6.9,3.6,.9],[6.75,4.35,.98],.012,dark,C);
  // behind the cab: deck, air lines, fifth wheel
  B(1.2,.05,1.0,alu,5.3,1.0,0,C); for(let i=0;i<6;i++) B(.03,.03,1.0,steel,4.85+i*.18,1.03,0,C);
  B(.12,.9,.5,steel,6.5,1.4,0,C); [[mats.red,-.16],[mats.team,0],[amber,.16]].forEach(([m,z]) => { tube([[6.5,1.75,z],[6.15,1.5,z*1.4],[5.95,1.75,z*1.6],[5.8,1.45,z*1.4],[5.72,1.03,z]],.025,m,C,18); });
  cX(.16,.6,alu,5.0,.72,0,C); B(1.0,.12,.9,dark,3.3,1.1,0,C); B(.5,.1,.36,dark,2.62,1.06,0,C).rotation.z=.2; for(const s of [1,-1]) B(.4,.16,.1,steel,3.3,1.0,s*.4,C);
  axle(3.95,C); axle(2.62,C); rod([3.95,.56,0],[6.6,.8,0],.06,steel,C);
  for(const x of [3.95,2.62]) for(const s of [1,-1]) B(.16,.34,.12,steel,x,.7,s*.42,C);
  for(const s of [1,-1]) wheel(7.72,s*1.05,s,false,C);
  for(const x of [3.95,2.62]) for(const s of [1,-1]) wheel(x,s*.92,s,true,C);

  // ================= TANK TRAILER =================
  const cyT = 2.5, ry = 1.16, rz = 1.22, X0 = -8.45, X1 = 5.2;
  const cv = document.createElement('canvas'); cv.width = 4; cv.height = 256; { const g = cv.getContext('2d'), q = g.createLinearGradient(0,0,0,256);
    [[0,'#c9d3da'],[.05,'#eef4f8'],[.1,'#93a3b0'],[.17,'#6f808e'],[.2,'#e9f0f4'],[.27,'#ffffff'],[.36,'#a9b8c4'],[.5,'#8a98a4'],[.56,'#4f5a64'],[.68,'#87919a'],[.82,'#c0c6ca'],[1,'#7c8388']].forEach(([a,c]) => q.addColorStop(a,c)); g.fillStyle = q; g.fillRect(0,0,4,256); }
  const ct = new THREE.CanvasTexture(cv); ct.encoding = THREE.sRGBEncoding; const mirror = new THREE.MeshStandardMaterial({map:ct, roughness:.28, metalness:.12});
  const pt = (x,a,off=0,s=1) => [x, cyT+(ry+off)*Math.sin(a), s*(rz+off)*Math.cos(a)];
  surf(1,48,(u,v) => pt(X0+(X1-X0)*u, v*2*PI), mirror, T, [-1,cyT,0], (u,v) => [u,.5+.49*Math.sin(v*2*PI)]);
  for(const [x,d] of [[X1,1],[X0,-1]]) surf(8,36,(u,v) => { const f = u*PI/2, r = Math.cos(f*.995), a = v*2*PI; return [x+d*.36*Math.sin(f), cyT+ry*r*Math.sin(a), rz*r*Math.cos(a)]; }, mirror, T, [x-d*2,cyT,0], (u,v) => [u,.5+.49*Math.sin(v*2*PI)*Math.cos(u*PI/2)]);
  const hoop = (x,w,off,m) => { const g = cyl(1,1,w,40); g.rotateZ(PI/2); g.scale(1,ry+off,rz+off); return add(g,m,x,cyT,0,T); };
  const teamR = teamS;
  // side stripes in team colour, white edges, lettering
  for(const s of [1,-1]){
    const band = (x0,x1,a0,a1,off,m,uv) => surf(1,8,(u,v) => pt(x0+(x1-x0)*u, a0+(a1-a0)*v, off, s), m, T, [(x0+x1)/2,cyT,0], uv);
    band(X0+.05,X1-.05,-.3,.5,.016,teamR); band(X0+.05,X1-.05,.5,.56,.018,white); band(X0+.05,X1-.05,-.36,-.3,.018,white);
    band(-4.6,1.3,-.17,.37,.03,textMat('FLAMMABLE','#ffffff',1024,112),(u,v) => [s>0?u:1-u, v]);
  }
  for(const x of [X0+.02,X1-.02]) hoop(x,.1,.035,alu);
  for(const x of [-5.7,-4.05,.75,2.5]) hoop(x,.07,.035,alu);
  // hazard diamonds
  const placRed = M(0xd6231a,{roughness:.5});
  const placard = (x,y,z,rot,k=1) => { const g = group(x,y,z,T); g.rotation.y = rot; g.scale.setScalar(k);
    B(.8,.8,.14,white,0,0,0,g,.02).rotation.z = PI/4; B(.7,.7,.14,placRed,0,0,.02,g,.02).rotation.z = PI/4;
    const f = new THREE.Shape([[-.13,-.02],[-.19,.1],[-.13,.24],[-.08,.16],[0,.4],[.09,.2],[.13,.27],[.19,.1],[.12,-.02]].map(q => new THREE.Vector2(...q)));
    add(new THREE.ExtrudeGeometry(f,{depth:.03,bevelEnabled:false}), white, 0,0,.08, g); B(.36,.045,.03,white,0,-.09,.095,g);
    for(const [w,dy] of [[.14,-.2],[.14,-.29],[.14,-.38]]) B(w,.035,.03,white,0,dy,.095,g); for(const dy of [-.245,-.335]) B(.035,.09,.03,white,dy<-.3?.05:.05,dy,.095,g); };
  for(const s of [1,-1]) for(const x of [-6.95,3.85]) placard(x,cyT+.1,s*1.2,s>0?0:PI);
  placard(X0-.31,cyT+.1,-.24,-PI/2,1); 
  // rear lettering plate + team quarter bands on the rear dome
  for(const s of [1,-1]) B(.06,.3,.36,teamR,X0-.24,cyT+.1,s*.86,T).rotation.y = s*.4;
  // top: walkway, manholes, rollover rails, handrail
  const top = cyT+ry;
  B(13.2,.05,.62,alu,-1.6,top+.03,0,T); for(let i=0;i<26;i++) B(.03,.03,.62,steel,-8.0+i*.51,top+.06,0,T);
  for(const s of [1,-1]){ B(13.3,.17,.05,teamR,-1.6,top+.03,s*.52,T); }
  for(const x of [-7.1,-4.35,-1.6,1.15,3.85]){ cY(.36,.2,alu,x,top+.1,0,T,18); cY(.3,.1,chrome,x,top+.24,0,T,18); cY(.09,.08,steel,x,top+.31,0,T); B(.5,.05,.07,steel,x,top+.3,0,T);
    for(let i=0;i<6;i++){ const a = i*PI/3+.3; cY(.035,.08,steel,x+Math.cos(a)*.32,top+.22,Math.sin(a)*.32,T,6); }
    cY(.07,.16,mats.red,x+.58,top+.12,0,T,8); }
  for(let i=0;i<9;i++) rod([-7.9+i*1.5,top-.06,-.6],[-7.9+i*1.5,top+.62,-.66],.02,chrome,T); for(const y of [.32,.62]) rod([-7.9,top+y,-.6-.06*y/.62],[4.1,top+y,-.6-.06*y/.62],.022,chrome,T);
  // rear ladder
  for(const z of [.52,.96]) tube([[X0-.42,1.15,z],[X0-.44,2.4,z],[X0-.34,3.3,z*.93],[X0-.02,3.85,z*.8],[X0+.5,3.76,z*.72]],.028,chrome,T,16);
  for(let i=0;i<8;i++) { const y = 1.3+i*.29, x = X0-(y>2.9?.42-(y-2.9)*.14:.43); rod([x,y,.52-(y>2.9?.03:0)],[x,y,.96-(y>2.9?.05:0)],.02,chrome,T); }
  B(.4,.05,.05,steel,X0-.25,1.75,.74,T); 
  // frame, kingpin plate
  B(2.7,.12,1.3,steel,3.5,1.22,0,T); cY(.07,.2,steel,3.3,1.14,0,T); for(const x of [2.4,3.4,4.5]) for(const s of [1,-1]) B(.14,.4,.12,steel,x,1.42,s*.5,T);
  for(const s of [1,-1]){
    B(4.3,.2,.12,steel,-6.6,1.1,s*.5,T); for(const x of [-8.4,-7.4,-6.4,-5.4,-4.6]) B(.14,.44,.14,steel,x,1.32,s*.55,T);
    // hose tubes
    cX(.14,5.4,alu,-1.35,1.32,s*.98,T,14); for(const x of [-4.06,1.36]) cX(.155,.06,mats.red,x,1.32,s*.98,T,14); for(const x of [-3.4,-1.35,.7]){ cX(.152,.06,steel,x,1.32,s*.98,T,14); B(.1,.42,.12,steel,x,1.56,s*.92,T); }
    // landing gear
    B(.16,.75,.16,steel,1.15,.98,s*.62,T); B(.11,.42,.11,alu,1.15,.55,s*.62,T); B(.34,.05,.3,steel,1.15,.33,s*.62,T); rod([1.15,.8,s*.62],[2.25,1.25,s*.5],.03,steel,T);
    B(.2,.3,.2,steel,1.15,1.45,s*.6,T);
    // trailer wheels
    for(const x of [-6.05,-7.4]) fender(x,s*.94,.64,.68,x<-7?.5:.12,x<-7?PI-.12:PI-.5,teamR,T);
    B(.5,.05,.62,teamR,-6.72,1.04,s*.94,T); for(const x of [-6.05,-7.4]) B(.1,.1,.6,steel,x,1.14,s*.8,T);
    flap(-8.2,s*.94,T,.62,.56); B(.1,.08,.66,steel,-8.2,.9,s*.75,T);
    // rear lamps, conspicuity
    for(let i=0;i<3;i++) cX(.08,.05,i==1?lamp:tail,-8.93,1.02,s*(.62+i*.21),T,12);
    for(let i=0;i<3;i++) B(.04,.1,.2,i%2?white:tail,-8.96,.62,s*(.16+i*.22),T);
    for(let i=0;i<7;i++) B(.28,.07,.03,i%2?white:tail,-3.7+i*.8,1.32,s*1.12,T);
    for(const x of [-8.1,-1.6,4.7]) B(.12,.07,.06,amber,x,1.72,s*(x===-1.6?.95:.92),T);
    rod([-8.7,1.0,s*.35],[-8.88,.62,s*.45],.045,steel,T);
  }
  rod([1.15,.85,-.62],[1.15,.85,.62],.035,steel,T);
  B(.16,.24,2.36,alu,-8.83,1.02,0,T); B(.5,.16,1.0,steel,-8.55,1.08,0,T); B(.1,.12,1.6,alu,-8.9,.62,0,T);
  B(.05,.16,.34,white,-8.94,1.02,0,T);
  axle(-6.05,T,1.8); axle(-7.4,T,1.8); for(const x of [-6.05,-7.4]) for(const s of [1,-1]){ B(.9,.1,.12,steel,x+.1,.72,s*.42,T); cY(.12,.36,rubber,x-.2,.9,s*.42,T); B(.14,.4,.12,steel,x+.45,.9,s*.42,T); }
  // belly: discharge manifold with coloured valve wheels
  B(2.5,.36,.5,steel,-1.4,1.24,0,T); cZ(.1,2.1,alu,-2.3,.98,0,T); 
  for(let i=0;i<4;i++){ const x = -2.3+i*.6; cY(.14,.34,alu,x,1.1,0,T); for(const s of [1,-1]){ const zz = s*.98; cZ(.075,1.1,alu,x,.98,s*.5,T); cZ(.13,.1,[mats.red,amber,mats.team,white][i],x,.98,s*1.04,T,14); cZ(.1,.06,chrome,x,.98,s*1.11,T,12); rod([x,1.0,s*.78],[x,1.22,s*.78],.03,steel,T); B(.2,.04,.06,mats.red,x+.06,1.2,s*.86,T); } }
  for(const s of [1,-1]){ B(2.3,.06,.12,steel,-1.4,.84,s*.95,T); for(const x of [-2.5,-.3]) B(.06,.5,.08,steel,x,1.08,s*.93,T); }
  // cabinets
  B(.8,.5,.4,alu,-3.75,.98,.6,T); B(.7,.4,.03,chrome,-3.75,.98,.81,T); B(.12,.05,.05,dark,-3.75,.98,.84,T); B(.1,.4,.3,steel,-3.75,1.32,.5,T);
  B(.5,.44,.36,mats.red,-3.75,1.0,-.6,T); B(.1,.4,.3,steel,-3.75,1.32,-.5,T); cY(.1,.4,white,-3.75,1.0,-.82,T);
  for(const s of [1,-1]) for(const x of [0,.5]) wheel(x?-6.05:-7.4,s*.94,s,true,T);
}});
