// Krasukha-4 jammer vehicle: KamAZ-6350 8x8 truck, equipment cabin, turning antenna post with three parabolic-section dishes.
// T: the antenna post, origin on the turning axis at deck height, dishes facing +X.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-krasukha', nation:'Russia', name:'Krasukha-4', role:'Radar jammer vehicle (KamAZ-6350 8×8)', build(K){
  const {THREE, box, paint, M, mats} = K;
  const PI = Math.PI, HP = PI/2, SIDES = [-1, 1];
  const V = (x,y,z) => new THREE.Vector3(x,y,z);
  let ROOT = K.root;                                                  // default parent of every part below
  const add = (g,m,x=0,y=0,z=0,p) => K.add(g,m,x,y,z,p||ROOT), group = (x=0,y=0,z=0,p) => K.group(x,y,z,p||ROOT);
  const extrude = (a,d,m,z=0,p,b=.05) => K.extrude(a,d,m,z,p||ROOT,b), frustum = (a,b,y0,y1,m,p) => K.frustum(a,b,y0,y1,m,p||ROOT);

  // ---------- modelling helpers: cached primitives, fused assemblies, rods, cables, lofts ----------
  const cache = {};
  const memo = (k, f) => cache[k] || (cache[k] = f());
  const bx = (w,h,d,v=0) => memo('b'+[w,h,d,v], () => v ? box(w,h,d,v) : new THREE.BoxGeometry(w,h,d));
  const cy = (a,b,h,s=18) => memo('c'+[a,b,h,s], () => new THREE.CylinderGeometry(a,b,h,s));
  const tor = (r,t,a=6,s=16,arc=PI*2) => memo('t'+[r,t,a,s,arc], () => new THREE.TorusGeometry(r,t,a,s,arc));
  const put = (g,mat,x,y,z,par,rx=0,ry=0,rz=0) => { const m = add(g,mat,x,y,z,par); m.rotation.set(rx,ry,rz); return m; };
  const at = (g,x,y,z,rx=0,ry=0,rz=0) => ({g, m:new THREE.Matrix4().compose(V(x,y,z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx,ry,rz)), V(1,1,1))});
  const spanM = (p,q,axis) => new THREE.Matrix4().compose(p.clone().add(q).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(axis, q.clone().sub(p).normalize()), V(1,1,1));
  const rodAt = (p,q,r,s=8) => ({g:cy(r,r,+p.distanceTo(q).toFixed(4),s), m:spanM(p,q,V(0,1,0))});
  function fuse(list, mat, par){
    const P=[], N=[], U=[];
    list.forEach(({g,m}) => { const q = (g.index ? g.toNonIndexed() : g.clone()).applyMatrix4(m);
      const a=q.attributes; for(let i=0;i<a.position.array.length;i++){ P.push(a.position.array[i]); N.push(a.normal.array[i]); } for(let i=0;i<a.uv.array.length;i++) U.push(a.uv.array[i]); });
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2));
    return mat ? add(g, mat, 0,0,0, par) : g;
  }
  const rod = (p,q,r,mat,par,s=8) => { const e = rodAt(V(...p),V(...q),r,s), m = add(e.g,mat,0,0,0,par); m.applyMatrix4(e.m); return m; };
  const beam = (p,q,h,w,mat,par) => { const a=V(...p), b=V(...q), m = add(bx(+a.distanceTo(b).toFixed(4),h,w), mat, (p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2, par); m.rotation.order='YZX'; m.rotation.y=-Math.atan2(b.z-a.z,b.x-a.x); m.rotation.z=Math.atan2(b.y-a.y, Math.hypot(b.x-a.x,b.z-a.z)); return m; };
  const cable = (pts,r,mat,par,n=30) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>V(...p))), n, r, 6), mat, 0,0,0, par);
  // bolt heads: one fused mesh per row. dir = axis they stand on
  const bolts = (pts,dir,mat,par,r=.013) => fuse(pts.map(p => at(cy(r,r,.018,6), p[0],p[1],p[2], dir==='z'?HP:0, 0, dir==='x'?HP:0)), mat, par);
  const row = (x0,x1,n,f) => Array.from({length:n}, (_,i) => f(x0+(x1-x0)*i/(n-1)));
  const grab = (p,q,up,mat,par) => { const a=V(...p), b=V(...q), u=V(...up); return fuse([rodAt(a,a.clone().add(u),.009,6), rodAt(b,b.clone().add(u),.009,6), rodAt(a.clone().add(u),b.clone().add(u),.009,6)], mat, par); };
  const lathe = (pts,s=24) => new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0],p[1])), s);
  // cloth panel lying over something, gently rumpled
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }

  // ---------- materials shared by every part ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x47433b, {roughness:.68, metalness:.3}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);

  // ---------- fittings ----------
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  function bin(x,y,z,l,h,w,out,mat,par,lines=true){
    add(bx(l,h-.02,w,.02),mat,x,y+(h-.02)/2,z,par); add(bx(l+.014,.03,w+.014,.012),mat,x,y+h-.015,z,par);
    if(lines){ const e=z+out*(w/2+.008);
      fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL,par);
      fuse([-.3,.3].map(k=>at(cy(.01,.01,.07,6),x+k*l,y+h+.003,z-out*(w/2-.004),0,0,HP)),STEEL,par);
      fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-out*.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-out*.004)],mat,par); }
  }
  // round crew hatch with hinge, handle, locking bolts
  function hatch(x,y,z,r,mat,par,hinge=PI){
    put(cy(r+.045,r+.06,.05,28),mat,x,y+.02,z,par); put(lathe([[r,0],[r,.03],[r-.03,.05],[0,.062]],28),mat,x,y+.04,z,par);
    const hx=Math.cos(hinge), hz=Math.sin(hinge); put(bx(.1,.05,.18,.012),mat,x+hx*(r+.03),y+.06,z+hz*(r+.03),par,0,-hinge,0); put(cy(.016,.016,.2,8),STEEL,x+hx*(r+.07),y+.075,z+hz*(r+.07),par,HP,0,-hinge);
    grab([x-.06,y+.095,z-.07],[x-.06,y+.095,z+.07],[0,.03,0],STEEL,par);
    bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*(r+.03),y+.047,z+Math.sin(i*PI/5)*(r+.03)]),'y',STEEL,par,.01);
  }
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
  function hook(x,y,z,f,mat){ add(bx(.12,.16,.12,.015),mat,x,y,z); put(tor(.055,.02,8,14,PI*1.5),STEEL,x+f*.08,y,z,undefined,0,f>0?0:PI,-.8); put(cy(.014,.014,.13,8),STEEL,x+f*.06,y+.06,z,undefined,HP); }
  // louvred grille: dark well, frame, thin angled blades. long axis z
  function grille(x,y,z,lx,lz,n,mat,par){
    add(bx(lx,.012,lz),GAP,x,y+.004,z,par);
    add(bx(.035,.034,lz+.03),mat,x-lx/2,y+.014,z,par); add(bx(.035,.034,lz+.03),mat,x+lx/2,y+.014,z,par); add(bx(lx,.034,.035),mat,x,y+.014,z-lz/2,par); add(bx(lx,.034,.035),mat,x,y+.014,z+lz/2,par);
    for(let i=0;i<n;i++) put(bx(+(lx/n*.5).toFixed(4),.007,lz-.03),mat,x-lx/2+lx*(i+.5)/n,y+.02,z,par,0,0,.32);
    const m=Math.max(1,Math.round(lz/.6)); for(let i=1;i<m;i++) add(bx(lx,.03,.02),mat,x,y+.02,z-lz/2+lz*i/m,par);
  }
  // bolted deck plate
  function panel(x,y,z,l,w,mat,par){ add(bx(l+.024,.006,w+.024),GAP,x,y+.002,z,par); add(bx(l,.018,w),mat,x,y+.01,z,par);
    const p=[]; [-1,1].forEach(s=>{ row(-l/2+.05,l/2-.05,Math.max(3,Math.round(l/.22)),v=>p.push([x+v,y+.022,z+s*(w/2-.04)])); row(-w/2+.04,w/2-.04,Math.max(3,Math.round(w/.22)),v=>p.push([x+s*(l/2-.04),y+.022,z+v])); }); bolts(p,'y',STEEL,par,.011); }
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17,face-.055],[.165,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01),face-.047,Math.sin(a)*(rim*.72+.01)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]],28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112,face+.096,Math.sin(a)*.112); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158,face+.03,Math.sin(a)*.158); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; const p=(a,m)=>add(a,m,0,0,0,o);
    p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});
  // rounded-corner body lofted through plan outlines: levels = [y, x0, x1, half width, corner radius]
  function loft(levels, mat, par, seg=5){
    const rings=levels.map(([y,x0,x1,hz,r])=>{ const p=[]; [[x1-r,hz-r,0],[x0+r,hz-r,1],[x0+r,-hz+r,2],[x1-r,-hz+r,3]].forEach(([cx,cz,q])=>{ for(let i=0;i<=seg;i++){ const a=(q+i/seg)*HP; p.push(V(cx+r*Math.cos(a),y,cz+r*Math.sin(a))); } }); return p; });
    const P=[], n=rings[0].length, tri=(a,b,c)=>[a,b,c].forEach(v=>P.push(v.x,v.y,v.z));
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, A=rings[k], B=rings[k+1]; tri(A[i],B[i],B[j]); tri(A[i],B[j],A[j]); }
    const T=rings[rings.length-1], B=rings[0]; for(let i=1;i<n-1;i++){ tri(T[0],T[i+1],T[i]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    const uv=[]; for(let i=0;i<P.length;i+=3) uv.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); return add(g,mat,0,0,0,par);
  }
  // outline given as [z,y], thickness d along +x from x
  function slab(pts,d,x,y,z,mat,par){ const g=memo('s'+pts+d,()=>{ const q=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),{depth:d,bevelEnabled:false}); q.rotateY(HP); return q; }); return add(g,mat,x,y,z,par); }
  // locker door on a side wall: shadow gap, pressed panel, hinges along the top, two latches. s = outward side
  function door(x,y,zf,w,h,s,mat,par,ribs=2){
    add(bx(w+.018,h+.018,.008),GAP,x,y,zf+s*.002,par); add(bx(w,h,.022),mat,x,y,zf+s*.01,par);
    if(ribs) fuse((ribs>1?row(-h*.22,h*.22,ribs,k=>k):[0]).map(k=>at(bx(+(w*.8).toFixed(3),.022,.008),x,y+k,zf+s*.024)),mat,par);
    fuse([-.33,.33].flatMap(k=>[at(cy(.012,.012,.09,8),x+k*w,y+h/2+.004,zf+s*.018,0,0,HP),at(bx(.035,.06,.014),x+k*w,y-h/2+.05,zf+s*.026)]),STEEL,par);
  }
  // louvred panel on a side wall
  function louvre(x,y,zf,w,h,n,s,mat,par){
    add(bx(w,h,.01),GAP,x,y,zf+s*.004,par); fuse([at(bx(w+.05,.03,.03),x,y+h/2,zf+s*.012),at(bx(w+.05,.03,.03),x,y-h/2,zf+s*.012),at(bx(.03,h,.03),x-w/2,y,zf+s*.012),at(bx(.03,h,.03),x+w/2,y,zf+s*.012),at(bx(.02,h,.024),x,y,zf+s*.012)],mat,par);
    for(let i=0;i<n;i++) put(bx(w-.02,+(h/n*.62).toFixed(4),.006),mat,x,y-h/2+h*(i+.5)/n,zf+s*.014,par,s*.6);
  }
  const eye=(x,y,z,par,ry=HP)=>put(tor(.034,.01,6,14),STEEL,x,y+.028,z,par,0,ry);

  // army green, cab and body from the same paint shop
  const G = paint(0x5d663f), P1 = paint(0x535c38), P2 = paint(0x454d31), W = paint(0x4a5235), AMB = M(0x7a4d1c,{roughness:.4});
  const DISH = paint(0x868a72,{flatShading:false,side:THREE.DoubleSide}), RIB = paint(0x5b6344), HORN = M(0x8a8c7c,{roughness:.5,metalness:.2}), CHR = M(0x7c8079,{roughness:.4,metalness:.35});

  // =====================================================================
  // CHASSIS: ladder frame, two steered axles in front, bogie at the rear, 425/85 R21 tyres
  // =====================================================================
  const X0=-1.44, AX=[5.4+X0,2.02,-1.98,-3.36], WZ=1.02, WR=.625, WH=makeWheel({r:WR,w:.42,rim:.28,lugs:20,studs:10,wm:W});
  SIDES.forEach(s=>{ add(bx(10.2,.26,.08,.01),P2,.0,1.0,s*.41); add(bx(10.2,.02,.15),P2,.0,1.135,s*.39); bolts(row(-5.0,4.8,38,x=>[x,1.0,s*.456]),'z',STEEL); });
  [4.8,3.0,1.1,.1,-1.0,-2.67,-4.2,-5.0].forEach(x=>add(bx(.1,.22,.8),P2,x,1.0,0));
  AX.forEach((x,i)=>{ SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.15,.2,18),W,x,WR,s*.75,undefined,HP);
      if(i<2){ fuse([0,1,2,3,4].map(k=>at(bx(1.35-k*.2,.018,.09),x,.86-k*.02,s*.56)),STEEL); [-.62,.62].forEach(k=>add(bx(.07,.2,.14),P2,x+k,.92,s*.5)); add(bx(.12,.16,.12),STEEL,x,.73,s*.56); rod([x+.16,WR,s*.64],[x+.1,1.1,s*.48],.035,P2,undefined,12); } });
    put(cy(.085,.085,1.5,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.21,18,12),W,x,WR,.08); put(cy(.15,.15,.12,18),W,x+.2,WR+.02,.08,undefined,0,0,HP); });
  SIDES.forEach(s=>{ const m=(AX[2]+AX[3])/2; fuse([0,1,2,3,4,5].map(k=>at(bx(1.46-k*.17,.02,.09),m,.72+k*.021,s*.56)),STEEL); put(cy(.1,.1,.26,20),P2,m,.86,s*.54,undefined,HP); add(bx(.24,.24,.1,.012),P2,m,.94,s*.47); [AX[2],AX[3]].forEach(x=>add(bx(.16,.12,.12,.01),P2,x,.72,s*.56)); });
  [[3.7,2.3],[1.75,.6],[.0,-1.75],[-2.2,-3.1]].forEach(([p,q])=>rod([p,.7,.08],[q,.7,.08],.048,STEEL,undefined,14)); add(bx(.7,.42,.52,.04),W,.3,.78,.05); add(bx(1.1,.46,.56,.05),W,3.7,1.0,0);
  const guard=(()=>{ const R=.735, t=.012, p=[]; for(let i=0;i<=18;i++){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*R,Math.sin(a)*R)); } for(let i=18;i>=0;i--){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*(R-t),Math.sin(a)*(R-t))); } const g=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:.5,bevelEnabled:false}); g.translate(0,0,-.25); return g; })();
  SIDES.forEach(s=>{ add(guard,P2,AX[1],WR,s*1.0); const a=AX[3]-.84, b=AX[2]+.84; extrude([[a,.86],[a+.16,1.31],[b-.16,1.31],[b,.9],[b-.015,.89],[b-.17,1.295],[a+.17,1.295],[a+.015,.85]],.5,P2,s*1.0,undefined,0); [a,b].forEach(x=>add(bx(.012,.36,.46),RUB,x,.7,s*1.0)); add(bx(.012,.34,.46),RUB,AX[1]-.76,.72,s*1.0); });

  // CAB: flat-fronted KamAZ forward-control cab
  // =====================================================================
  ROOT = group(X0,-.02,0);
  const cabG=loft([[1.29,4.58,6.76,1.19,.1],[1.34,4.55,6.79,1.225,.11],[2.12,4.55,6.8,1.24,.12],[2.84,4.55,6.62,1.18,.12],[2.93,4.6,6.55,1.13,.13],[2.985,4.72,6.42,1.0,.14],[3.0,4.9,6.25,.82,.14]],G);
  const FA=Math.atan(.18/.72), WS=group(6.71,2.48,0); WS.rotation.z=FA;                       // windscreen frame plane
  { const o=(w,h,r)=>{ const p=[]; [[w-r,h-r,0],[-w+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]].forEach(([cx,cy2,q])=>{ for(let i=0;i<=4;i++){ const a=(q+i/4)*HP; p.push([cx+r*Math.cos(a),cy2+r*Math.sin(a)]); } }); return p; };
    slab(o(1.07,.325,.09),.012,.002,.02,0,RUB,WS); SIDES.forEach(s=>slab(o(.505,.295,.07),.008,.01,.02,s*.525,GLASS,WS));
    SIDES.forEach(s=>{ put(cy(.018,.022,.03,10),DARK,.02,-.345,s*.3+.12,WS,0,0,HP); rod([.035,-.335,s*.3+.12],[.028,.02,s*.3-.2],.007,DARK,WS); rod([.026,-.2,s*.3-.33],[.026,.24,s*.3-.08],.006,RUB,WS); }); }
  put(bx(.26,.012,2.1),P2,6.68,2.905,0,undefined,0,0,-.22); [-1.0,-.35,.35,1.0].forEach(z=>add(bx(.16,.02,.025),P2,6.6,2.9,z));   // sun visor
  // grille panel, bonnet flap, marker lamps
  add(bx(.012,.42,1.76),GAP,6.796,1.62,0); fuse(row(-.17,.17,7,k=>at(bx(.022,.026,1.74),6.808,1.62+k,0)),P2); fuse([at(bx(.024,.034,1.82),6.806,1.84,0),at(bx(.024,.034,1.82),6.806,1.4,0),...[-.9,-.3,.3,.9].map(z=>at(bx(.024,.45,.03),6.807,1.62,z))],P1);
  add(bx(.006,.008,2.1),GAP,6.804,1.95,0); [-.55,.55].forEach(z=>grab([6.8,2.03,z-.12],[6.8,2.03,z+.12],[.05,0,0],STEEL)); SIDES.forEach(s=>add(bx(.02,.07,.1),AMB,6.79,1.62,s*1.04));
  // steel bumper with recessed lamps, steps, towing jaw
  add(bx(.24,.4,2.44,.04),P1,6.73,1.0,0); add(bx(.5,.16,2.3),P2,6.5,1.24,0); add(bx(.012,.012,2.4),GAP,6.856,1.16,0);
  SIDES.forEach(s=>{ add(bx(.016,.2,.48),GAP,6.852,1.02,s*.88); add(bx(.012,.15,.2),LAMP,6.862,1.02,s*.99); put(cy(.068,.068,.012,20),LAMP,6.862,1.02,s*.75,undefined,0,0,HP); fuse([.955,1.02,1.085].map(y=>at(bx(.008,.008,.48),6.885,y,s*.88)).concat([.65,.88,1.11].map(z=>at(bx(.04,.2,.01),6.87,1.02,s*z))),STEEL);
    add(bx(.014,.05,.1),AMB,6.856,.86,s*.95); hookT(s); add(bx(.5,.03,.24),P2,6.4,.79,s*1.12); add(bx(.44,.34,.03),P1,6.4,.95,s*1.215); add(bx(.3,.05,.02),GAP,6.4,1.02,s*1.232);
    // battered wheel-arch lip and rear quarter step under the cab
    add(guard,DARK,5.4,WR+.006,s*1.1).scale.set(1.0,1.0,.42); add(bx(.012,.36,.44),RUB,4.66,.74,s*1.05); });
  function hookT(s){ add(bx(.14,.1,.07,.01),STEEL,6.88,.92,s*.42); put(tor(.05,.018,8,16),STEEL,6.97,.92,s*.42,undefined,HP); }
  put(bx(.1,.16,.2,.015),STEEL,6.88,.88,0); put(cy(.02,.02,.24,10),STEEL,6.92,.92,0);
  // cab sides
  SIDES.forEach(s=>{ const z=y=>s*(y<2.12?1.24-(2.12-y)*.02:1.24-(y-2.12)*.0833), U=group(0,2.12,s*1.24); U.rotation.x=-s*Math.atan(.0833);
    // door shut lines: straight sides with the arch cut-out
    fuse([at(bx(.01,.74,.008),6.5,1.73,s*1.237),at(bx(.01,.5,.008),5.28,1.86,s*1.239),at(bx(.86,.01,.008),6.08,1.36,s*1.226),at(bx(.46,.01,.008),5.48,1.61,s*1.236,0,0,-.0)],GAP); fuse([at(bx(.01,.6,.008),5.28,.3,s*.001),at(bx(1.04,.01,.008),5.8,.61,s*.001),at(bx(.01,.5,.008),6.47,.32,s*.001,0,0,.2)],GAP,U);
    // framed door glass with quarter light, rear sleeper window
    add(bx(1.0,.5,.012),RUB,5.86,.335,s*.004,U); add(bx(.68,.44,.012),GLASS,5.74,.335,s*.008,U); { const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-.13,-.22],[.15,-.22],[.05,.22],[-.13,.22]].map(p=>new THREE.Vector2(...p))),{depth:.012,bevelEnabled:false}); add(g,GLASS,6.25,.335,s*.008-.006,U); }
    add(bx(.42,.4,.012),RUB,4.94,.35,s*.004,U); add(bx(.36,.34,.012),GLASS,4.94,.35,s*.008,U);
    add(bx(.14,.035,.03,.008),DARK,5.42,1.98,s*1.255); [1.55,1.95].forEach(y=>put(cy(.018,.018,.11,10),P1,6.53,y,z(y)+s*.01)); grab([5.18,1.62,s*1.236],[5.18,2.05,s*1.238],[0,0,s*.05],STEEL);
    fuse([at(bx(1.15,.02,.008),5.87,2.06,s*1.241),at(bx(.6,.02,.008),4.92,2.06,s*1.241)],P1); add(bx(.02,.05,.08),AMB,6.64,2.02,s*1.23);
    // mirrors on a tubular frame
    rod([6.6,2.72,s*1.17],[6.72,2.74,s*1.46],.012,DARK); rod([6.66,2.1,s*1.21],[6.72,2.12,s*1.46],.012,DARK); rod([6.72,2.12,s*1.46],[6.72,2.74,s*1.46],.012,DARK); add(bx(.07,.36,.19,.025),DARK,6.71,2.48,s*1.46); add(bx(.006,.32,.16),GLASS,6.673,2.48,s*1.46); add(bx(.07,.16,.17,.02),DARK,6.71,2.2,s*1.46);
    // steps behind the cab
    [.62,.95].forEach(y=>add(bx(.26,.02,.24),STEEL,4.4,y,s*1.13)); [4.28,4.52].forEach(x=>add(bx(.02,.7,.03),STEEL,x,.95,s*1.13)); add(bx(.28,.05,.75),P2,4.4,1.28,s*.86); });
  // cab roof: hatch, clearance lamps, horn, aerial
  add(bx(.74,.03,.74,.01),P1,5.45,3.005,.2); add(bx(.66,.03,.66,.012),G,5.45,3.03,.2); fuse([-.18,.18].map(k=>at(cy(.016,.016,.12,8),5.1,3.03,.2+k,HP)),STEEL); grab([5.7,3.04,.12],[5.7,3.04,.28],[0,.03,0],STEEL);
  [-.24,0,.24].forEach(z=>add(bx(.07,.035,.1,.01),AMB,6.36,3.0,z)); SIDES.forEach(s=>add(bx(.07,.035,.1,.01),AMB,6.42,2.985,s*.9)); whip(4.86,2.975,-.72,1.7); add(bx(.8,.012,.44),P2,5.4,3.0,-.52);
  add(bx(.46,.01,.5),TEAM,5.95,3.004,-.5);
  put(cy(.03,.035,.1,12),DARK,6.15,3.03,.72); put(lathe([[0,-.07],[.06,-.06],[.085,.02],[.078,.035],[0,.04]],20),G,6.17,3.13,.72,undefined,0,0,-HP+.1); put(cy(.07,.07,.01,18),LAMP,6.212,3.134,.72,undefined,0,0,HP+.1);
  fuse([rodAt(V(4.75,3.05,-.98),V(5.7,3.05,-.98),.011,8),...[4.75,5.22,5.7].map(x=>rodAt(V(x,2.92,-.98),V(x,3.05,-.98),.011,8))],STEEL);
  SIDES.forEach(s=>{ add(bx(1.7,.045,.01),TEAM,5.55,2.125-.01,s*1.243); add(bx(.05,.3,.03),PALE,6.85,1.36,s*1.2).scale.set(.3,1,.3); });
  ROOT = K.root;

  // =====================================================================
  // GAP BEHIND THE CAB: intake, exhaust, cooler; tanks and lockers under the body
  // =====================================================================
  const EB=2.52;
  put(cy(.1,.1,1.3,20),P2,2.8,2.2,.98); put(lathe([[.1,0],[.15,.02],[.15,.16],[.12,.2],[0,.22]],22),P2,2.8,2.84,.98); [1.7,2.6].forEach(y=>add(bx(.34,.04,.06),STEEL,2.68,y,.98)); put(cy(.16,.16,.44,22),P1,2.8,1.5,.92); add(bx(.36,.05,2.2),P2,2.78,1.24,0);
  put(cy(.075,.075,1.5,18),SOOT,2.8,2.1,-1.0); put(cy(.1,.1,.9,18),P1,2.8,2.0,-1.0); fuse(Array.from({length:12},(_,i)=>at(bx(.016,.7,.012),2.8+Math.cos(i*PI/6)*.101,2.0,-1.0+Math.sin(i*PI/6)*.101,0,-i*PI/6+HP)),GAP); add(bx(.26,1.3,1.4,.02),P1,2.8,1.95,0); 
  SIDES.forEach(s=>{ if(s>0){ add(bx(1.05,.54,.5,.09),P1,.62,.92,.95); [.3,.94].forEach(x=>fuse([at(bx(.045,.55,.012),x,.92,1.206),at(bx(.045,.012,.5),x,1.193,.95)],STEEL)); put(cy(.05,.055,.05,18),STEEL,.7,1.2,1.05); add(bx(.44,.5,.5,.02),G,-.32,.95,.96); door(-.32,.95,1.21,.38,.42,s,G); }
    else { add(bx(1.5,.54,.48,.02),G,.36,.95,-.97); [.74,-.02].forEach(x=>door(x,.95,-1.21,.68,.46,s,G)); }
    [.7,-.3].forEach(x=>add(bx(.08,.1,.6),P2,x,1.2,s*.7)); });

  // =====================================================================
  // EQUIPMENT CABIN: insulated box with doors, cooler, cable entry panel
  // =====================================================================
  const E0=-1.12, ET=3.16, HW=1.25;
  loft([[1.32,E0,EB,HW,.05],[ET-.07,E0,EB,HW,.05],[ET,E0+.07,EB-.07,HW-.07,.05]],G); add(bx(EB-E0,.12,1.1),P2,(E0+EB)/2,1.25,0);
  SIDES.forEach(s=>{ const z=s*HW;
    if(s>0){ door(1.95,2.2,z,.72,1.5,s,G,undefined,0); add(bx(.36,.28,.016),RUB,1.95,2.66,z+s*.022); add(bx(.31,.23,.012),GLASS,1.95,2.66,z+s*.028); grab([1.68,1.9,z+s*.02],[1.68,2.2,z+s*.02],[0,0,s*.04],STEEL); louvre(1.02,2.5,z,.7,.62,9,s,P1); door(1.02,1.76,z,.72,.56,s,G); door(.1,2.2,z,.78,1.3,s,G,undefined,3); door(-.72,2.5,z,.6,.7,s,G,undefined,2); door(-.72,1.76,z,.6,.5,s,G,undefined,1);
      fuse([-.18,.18].map(k=>rodAt(V(1.95+k,1.4,s*1.33),V(1.95+k,.62,s*1.33),.013,8)).concat(row(.68,1.3,4,y=>rodAt(V(1.77,y,s*1.33),V(2.13,y,s*1.33),.012,8)),[-.18,.18].map(k=>rodAt(V(1.95+k,1.4,s*1.33),V(1.95+k,1.4,s*1.24),.012,8))),STEEL); }
    else { [2.0,1.15,.3,-.62].forEach((x,i)=>{ door(x,2.42,z,.76,.86,s,G,undefined,i===2?0:2); door(x,1.68,z,.76,.42,s,G,undefined,1); }); louvre(.3,2.42,z+s*.018,.6,.6,9,s,P1); }
    fuse([at(bx(EB-E0-.1,.03,.012),(E0+EB)/2,3.05,z+s*.004),at(bx(EB-E0-.1,.03,.012),(E0+EB)/2,1.38,z+s*.004)],P1); bolts(row(E0+.1,EB-.1,20,x=>[x,3.05,z+s*.012]),'z',STEEL,undefined,.01); add(bx(EB-E0-.08,.045,.01),TEAM,(E0+EB)/2,2.975,z+s*.003); [E0+.14,EB-.14].forEach(x=>eye(x,ET-.01,s*1.08)); });
  { const g=group(1.75,ET,.5); add(bx(1.0,.24,.9,.03),G,0,.1,0,g); [-.24,.24].forEach(x=>{ put(cy(.2,.2,.02,26),GAP,x,.226,0,g); fuse([.06,.12,.18].map(r=>at(tor(r,.005,5,26),x,.238,0,HP)).concat([0,1,2].map(i=>at(bx(.36,.006,.012),x,.236,0,0,i*PI/3))),P1,g); }); louvre(0,.1,.45,.8,.14,3,1,P1,g); }
  hatch(.1,ET,.62,.24,G); grille(.45,ET,-.6,.8,.7,9,P1); cloth(.56,.8,TEAM,1.6,ET+.02,-.55,undefined,0,.002); whip(2.3,ET-.02,-1.05,1.6); whip(-.95,ET-.02,-1.05,1.2); { const g=group(-.7,ET,.1); put(cy(.03,.03,.3,12),STEEL,0,.15,0,g); put(lathe([[.13,0],[.13,.06],[.09,.12],[0,.14]],20),PALE,0,.3,0,g); }
  add(bx(.012,1.2,.9),P1,E0-.004,2.2,-.4); bolts(row(-.8,0,5,z=>[E0-.014,2.74,z]).concat(row(-.8,0,5,z=>[E0-.014,1.66,z])),'x',STEEL); fuse([-.7,-.5,-.3,-.1].flatMap(z=>[1.85,2.05].map(y=>at(cy(.045,.045,.05,12),E0-.02,y,z,0,0,HP))),STEEL); [1.8,2.12,2.44,2.76,3.05].forEach(y=>grab([E0,y,.6],[E0,y,.98],[-.07,0,0],STEEL));

  // =====================================================================
  // REAR DECK: low platform with lockers, rails, levelling jacks, tail lamps
  // =====================================================================
  const DK=1.5, B0=-5.35; loft([[1.32,B0,E0+.02,HW,.04],[DK-.03,B0,E0+.02,HW,.04],[DK,B0+.03,E0+.02,HW-.03,.04]],G); add(bx(4.0,.12,1.1),P2,-3.2,1.27,0);
  SIDES.forEach(s=>{ const z=s*HW; add(bx(4.1,.045,.01),TEAM,-3.25,1.435,z+s*.003); bolts(row(B0+.1,-1.25,24,x=>[x,1.37,z+s*.004]),'z',STEEL,undefined,.01);
    fuse([rodAt(V(-5.2,DK+.2,s*1.17),V(-4.3,DK+.2,s*1.17),.012,8),...[-5.2,-4.75,-4.3].map(x=>rodAt(V(x,DK-.02,s*1.17),V(x,DK+.2,s*1.17),.012,8))],STEEL); 
    [-.98+.0,-4.72].forEach(x=>{ add(bx(.24,.22,.5,.02),P2,x,1.18,s*.98); put(cy(.09,.09,.66,18),P1,x,1.0,s*1.16); put(cy(.105,.105,.05,18),P2,x,.68,s*1.16); put(cy(.058,.058,.14,16),CHR,x,.61,s*1.16); put(lathe([[0,0],[.18,0],[.18,.025],[.07,.07],[0,.07]],22),P2,x,.49,s*1.16); });
    [-1.5,-3.2,-5.1].forEach(x=>add(bx(.07,.035,.014),AMB,x,1.36,z+s*.008)); panel(-1.55,DK,s*.8,.6,.6,P1); panel(-4.95,DK,s*.75,.6,.7,P1);
    add(bx(.05,.12,.4,.01),DARK,B0-.03,1.14,s*.9); [[-.13,TAIL],[-.02,AMB],[.09,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.09),m,B0-.058,1.14,s*.9+k)); hook(B0-.02,1.02,s*.42,-1,P2); });
  add(bx(.16,.22,2.3,.02),P2,B0+.03,1.15,0); fuse([-.17,.17].map(k=>rodAt(V(B0-.06,.62,k),V(B0-.06,1.5,k),.013,8)).concat(row(.7,1.42,4,y=>rodAt(V(B0-.06,y,-.17),V(B0-.06,y,.17),.012,8)),[-.17,.17].map(k=>rodAt(V(B0-.06,1.4,k),V(B0+.02,1.4,k),.012,8))),STEEL);

  // =====================================================================
  // ANTENNA POST: turntable, drum, yoke and three dishes on tilting frames
  // =====================================================================
  const T=group(-3.2,DK,0); T.userData.part='T';
  put(cy(.94,.98,.06,40),P1,0,.03,0,T); put(cy(.86,.86,.08,40),GAP,0,.08,0,T); put(cy(.9,.9,.07,40),G,0,.14,0,T); bolts(Array.from({length:26},(_,i)=>[Math.cos(i*PI/13)*.92,.065,Math.sin(i*PI/13)*.92]),'y',STEEL,T,.012);
  put(lathe([[.52,0],[.52,.08],[.42,.14],[.4,.62],[.46,.68],[.46,.76],[0,.76]],32),G,0,.17,0,T); bolts(Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.47,.265,Math.sin(i*PI/8)*.47]),'y',STEEL,T,.012);
  SIDES.forEach(s=>{ add(bx(.62,.5,.4,.02),G,-.3,.42,s*.55,T); door(-.3,.42,s*.75,.5,.36,s,G,T,1); });
  // equipment block behind the dishes, amplifier boxes, cooling louvres
  add(bx(.62,2.2,.92,.03),G,-.46,2.0,0,T); SIDES.forEach(s=>{ louvre(-.46,2.55,s*.46,.42,.5,7,s,P1,T); door(-.46,1.8,s*.46,.46,.7,s,G,T,2); }); add(bx(.012,1.7,.7),P1,-.774,2.0,0,T); fuse(row(-.7,.7,9,k=>at(bx(.016,.05,.6),-.785,2.0+k,0,0,0,.0)),GAP,T); grille(-.46,3.1,0,.4,.66,6,P1,T);
  extrude([[-.75,.9],[.12,.9],[.02,3.2],[-.2,3.2]],.22,P1,0,T,.02); add(bx(.2,.2,2.1,.02),P1,.0,1.35,0,T); put(cy(.09,.09,2.3,18),STEEL,.05,1.35,0,T,HP); put(cy(.08,.08,.9,18),STEEL,.0,2.95,0,T,HP);
  // dish: trimmed paraboloid facing +x, rolled rim, ribbed back, feed horn on a bent waveguide
  function dish(w,h,f,par,n=14){
    const P=[],U=[],I=[], q=n+1, pt=(u,v)=>{ const z=w/2*u*Math.sqrt(1-.3*v*v), y=h/2*v*Math.sqrt(1-.3*u*u); return [(y*y+z*z)/(4*f),y,z]; };
    for(let i=0;i<=n;i++) for(let j=0;j<=n;j++){ const p=pt(i/n*2-1,j/n*2-1); P.push(...p); U.push(p[2],p[1]); }
    for(let i=0;i<n;i++) for(let j=0;j<n;j++){ const a=i*q+j,b=a+q; I.push(a,b,a+1, b,b+1,a+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); add(g,DISH,0,0,0,par);
    const rim=[]; for(let k=0;k<n*4;k++){ const e=Math.floor(k/n), t=(k%n)/n*2-1; rim.push(V(...pt(...[[t,-1],[1,t],[-t,1],[-1,-t]][e]))); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(rim,true),72,.022,6,true),RIB,0,0,0,par);
    // back ribs follow the bowl, tied by two rings of struts to the hub
    const L=[]; [-.62,-.2,.2,.62].forEach(c=>{ for(let k=0;k<8;k++){ const a=pt(c,k/4-1), b=pt(c,(k+1)/4-1); L.push(rodAt(V(a[0]-.035,a[1],a[2]),V(b[0]-.035,b[1],b[2]),.02,6)); const d=pt(k/4-1,c), e=pt((k+1)/4-1,c); L.push(rodAt(V(d[0]-.035,d[1],d[2]),V(e[0]-.035,e[1],e[2]),.02,6)); } }); fuse(L,RIB,par);
    put(cy(.13,.17,.14,18),P1,-.07,0,0,par,0,0,HP); add(bx(.12,.5,.3,.02),P1,-.13,0,0,par);
    // feed
    const F=f*.92; cable([[pt(0,-1)[0]+.02,-h/2*.98,0],[F*.62,-h*.44,0],[F+.04,-h*.2,0],[F+.05,-.05,0]],.026,HORN,par,20); put(cy(.055,.1,.16,12),HORN,F-.04,0,0,par,0,0,HP); add(bx(.1,.12,.12,.012),P1,F+.07,0,0,par); fuse([rodAt(V(...pt(-.75,-.75)),V(F+.05,-.02,-.03),.012,6),rodAt(V(...pt(.75,-.75)),V(F+.05,-.02,.03),.012,6),rodAt(V(...pt(0,1)),V(F+.05,.03,0),.012,6)],HORN,par);
  }
  SIDES.forEach(s=>{ const d=group(.42,1.42,s*.86,T); d.rotation.z=.12; d.rotation.y=-s*.05; dish(1.56,1.72,.62,d); SIDES.forEach(k=>add(bx(.34,.22,.05,.01),P1,-.3,0,k*.17,d)); rod([-.55,-.35,s*.2+0],[-.12,-.2,0],.03,CHR,d,10); rod([-.45,1.0-.1,s*.86],[.28,1.75,s*.86],.032,CHR,T,10); put(cy(.12,.12,.1,18),STEEL,.05,1.35,s*1.1,T,HP); });
  { const d=group(.4,3.02,0,T); d.rotation.z=.16; dish(2.3,1.36,.66,d,16); SIDES.forEach(k=>add(bx(.4,.22,.05,.01),P1,-.28,-.02,k*.17,d)); rod([-.4,-.5,0],[-.1,-.2,0],.035,CHR,d,10); }
  SIDES.forEach(s=>{ cable([[-.3,.66,s*.5],[-.1,1.0,s*.62],[.1,1.2,s*.8],[.28,1.4,s*.84]],.022,RUB,T,20); cable([[-.5,3.0,s*.3],[-.3,3.25,s*.3],[.0,3.2,s*.2],[.26,3.04,s*.06]],.02,RUB,T,20); rod([-.75,.95,s*.42],[-.3,.35,s*.5],.025,P1,T,8); });
  // cable drums, power sockets and a tool rack on the deck, lashing eyes along its edge
  SIDES.forEach(s=>{ const g=group(-1.62,DK+.3,s*.62); SIDES.forEach(k=>put(cy(.24,.24,.02,24),P1,0,0,k*.16,g,HP)); put(cy(.17,.17,.3,20),RUB,0,0,0,g,HP); fuse(row(-.12,.12,6,z=>at(tor(.172,.022,6,20),0,0,z)),RUB,g); add(bx(.44,.05,.4),P1,0,-.27,0,g); SIDES.forEach(k=>extrude([[-.2,-.26],[.2,-.26],[.04,.03],[-.04,.03]],.02,P1,k*.19,g,0));
    row(-5.1,-1.3,7,x=>eye(x,DK-.008,s*1.17)); [-2.35,-4.1].forEach(x=>{ add(bx(.3,.2,.14,.012),P1,x,DK+.09,s*1.1); put(cy(.035,.035,.04,12),STEEL,x-.07,DK+.11,s*1.18,undefined,HP); put(cy(.035,.035,.04,12),STEEL,x+.07,DK+.11,s*1.18,undefined,HP); cable([[x,DK+.12,s*1.03],[x-(x+3.2)*.3,DK+.03,s*.98],[x-(x+3.2)*.5,DK+.05,s*.86]],.02,RUB,undefined,14); }); });
  rod([-5.1,DK+.05,-.35],[-4.4,DK+.05,-.35],.017,WOOD); add(bx(.22,.012,.17),STEEL,-4.3,DK+.045,-.35); rod([-5.1,DK+.05,.3],[-4.2,DK+.05,.3],.014,STEEL); [-4.95,-4.5].forEach(x=>SIDES.forEach(s=>add(bx(.035,.05,.12),STEEL,x,DK+.025,s*.33)));
}});
