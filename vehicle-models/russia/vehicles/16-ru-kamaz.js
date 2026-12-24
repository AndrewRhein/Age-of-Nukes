// KamAZ-5350 "Mustang": 6x6 army cargo truck, forward-control cab, steel platform with a canvas tilt over hoops.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-kamaz', nation:'Russia', name:'KamAZ-5350', role:'Army cargo truck (6×6)', build(K){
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
  function light(x,y,z,sd,mat,par,cover){ // headlamp in a wire guard
    put(lathe([[0,-.08],[.05,-.075],[.078,-.03],[.082,.03],[.076,.034]],18),mat,x,y,z,par,0,0,-HP); put(cy(.074,.074,.012,18),cover?DARK:LAMP,x+.028,y,z,par,0,0,HP);
    add(bx(.05,.1,.04),STEEL,x-.02,y-.1,z,par);
    const pts=[]; [-.1,.1].forEach(k=>pts.push(rodAt(V(x+.05,y-.14,z+k),V(x+.09,y+.07,z+k),.008,6),rodAt(V(x+.09,y+.07,z+k),V(x-.06,y+.11,z+k),.008,6),rodAt(V(x-.06,y+.11,z+k),V(x-.09,y-.13,z+k),.008,6)));
    pts.push(rodAt(V(x+.09,y+.07,z-.1),V(x+.09,y+.07,z+.1),.008,6),rodAt(V(x+.075,y-.03,z-.1),V(x+.075,y-.03,z+.1),.008,6),rodAt(V(x-.06,y+.11,z-.1),V(x-.06,y+.11,z+.1),.008,6));
    fuse(pts,STEEL,par);
  }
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

  // army green, cab and body from the same paint shop
  const G = paint(0x5d663f), P1 = paint(0x535c38), P2 = paint(0x454d31), W = paint(0x4a5235), AMB = M(0x7a4d1c,{roughness:.4}), TILT = paint(0x5f6146,{roughness:.96,side:THREE.DoubleSide,flatShading:false}), TILT2 = paint(0x54573d,{roughness:.96}), PLANK = M(0x5b503c,{roughness:.95});

  // =====================================================================
  // CHASSIS: ladder frame, 6x6 on 425/85 R21 tyres, leaf springs
  // =====================================================================
  const X0=-3.04, AX=[5.4+X0,-.98,-2.3], WZ=1.02, WR=.625, WH=makeWheel({r:WR,w:.42,rim:.28,lugs:20,studs:10,wm:W});
  SIDES.forEach(s=>{ add(bx(7.2,.24,.08,.01),P2,-.1,1.0,s*.41); add(bx(7.2,.02,.15),P2,-.1,1.125,s*.39); bolts(row(-3.6,3.4,28,x=>[x,1.0,s*.456]),'z',STEEL); });
  [3.2,1.5,.6,-.2,-1.64,-2.9,-3.66].forEach(x=>add(bx(.1,.2,.8),P2,x,1.0,0));
  AX.forEach((x,i)=>{ SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.15,.2,18),W,x,WR,s*.75,undefined,HP); });
    put(cy(.085,.085,1.5,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.21,18,12),W,x,WR,.08); put(cy(.15,.15,.12,18),W,x+.2,WR+.02,.08,undefined,0,0,HP); bolts(Array.from({length:8},(_,k)=>[x+.265,WR+.02+Math.cos(k*PI/4)*.12,.08+Math.sin(k*PI/4)*.12]),'x',STEEL); });
  SIDES.forEach(s=>{ fuse([0,1,2,3,4].map(k=>at(bx(1.35-k*.2,.018,.09),AX[0],.86-k*.02,s*.56)),STEEL); [-.62,.62].forEach(k=>add(bx(.07,.2,.14),P2,AX[0]+k,.92,s*.5)); add(bx(.12,.16,.12),STEEL,AX[0],.73,s*.56); rod([AX[0]+.16,WR,s*.64],[AX[0]+.1,1.1,s*.48],.035,P2,undefined,12);
    fuse([0,1,2,3,4,5].map(k=>at(bx(1.4-k*.17,.02,.09),-1.64,.72+k*.021,s*.56)),STEEL); put(cy(.1,.1,.26,20),P2,-1.64,.86,s*.54,undefined,HP); add(bx(.24,.24,.1,.012),P2,-1.64,.94,s*.47); [AX[1],AX[2]].forEach(x=>add(bx(.16,.12,.12,.01),P2,x,.72,s*.56)); });
  rod([2.2,.7,.08],[1.05,.78,.08],.045,STEEL,undefined,14); rod([.45,.78,.08],[-.8,.66,.08],.05,STEEL,undefined,14); rod([-1.1,.65,.08],[-2.1,.65,.08],.045,STEEL,undefined,14); add(bx(.6,.4,.5,.04),W,.75,.8,.05); add(bx(1.0,.44,.56,.05),W,2.3,.98,0);
  // rolled mudguards; the cab block uses the same sheet round its arch
  const guard=(()=>{ const R=.735, t=.012, p=[]; for(let i=0;i<=18;i++){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*R,Math.sin(a)*R)); } for(let i=18;i>=0;i--){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*(R-t),Math.sin(a)*(R-t))); } const g=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:.5,bevelEnabled:false}); g.translate(0,0,-.25); return g; })();
  SIDES.forEach(s=>{ // flat-topped guards over the bogie
    extrude([[-3.13,.86],[-2.97,1.31],[-.31,1.31],[-.15,.9],[-.165,.89],[-.32,1.295],[-2.96,1.295],[-3.115,.85]],.5,P2,s*1.0,undefined,0); add(bx(.012,.36,.46),RUB,-3.13,.68,s*1.0); add(bx(.012,.3,.46),RUB,-.16,.74,s*1.0); });

  // =====================================================================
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

  // ---------- between cab and body: spare wheel, air intake, exhaust, tanks ----------
  { const s=group(1.235,1.2,-.32); placeWheel(WH,0,0,1,s,HP,.4); [-.6,.6].forEach(z=>add(bx(.07,1.5,.07,.01),P2,-.27,.62,z,s)); add(bx(.07,.07,1.27,.01),P2,-.27,1.34,0,s); put(cy(.03,.03,.3,12),STEEL,-.12,1.36,0,s,0,0,HP); rod([-.1,1.35,0],[-.02,.9,0],.008,STEEL,s,6); add(bx(.5,.05,1.3,.01),P2,-.05,-.06,0,s); }
  put(cy(.1,.1,1.3,20),P2,1.31,2.2,.98); put(lathe([[.1,0],[.15,.02],[.15,.16],[.12,.2],[0,.22]],22),P2,1.31,2.84,.98); [1.9,2.6].forEach(y=>add(bx(.24,.04,.06),STEEL,1.41,y,.98)); put(cy(.17,.17,.44,22),P1,1.26,1.5,.92); put(tor(.172,.007,5,22),STEEL,1.26,1.6,.92,undefined,HP); add(bx(.4,.05,.5),P2,1.26,1.26,.8);
  // fuel tank right, batteries and air bottles left, silencer
  add(bx(1.0,.52,.5,.09),P1,.62,.88,.94); [.3,.94].forEach(x=>fuse([at(bx(.045,.53,.012),x,.88,1.194),at(bx(.045,.012,.5),x,1.143,.94)],STEEL)); put(cy(.05,.055,.05,18),STEEL,.7,1.16,1.02); add(bx(.9,.05,.4),P2,.62,1.12,.62);
  add(bx(.62,.42,.42,.02),P1,.86,.92,-.98); fuse([-.2,.2].map(k=>at(bx(.03,.08,.014),.86+k,1.04,-1.196)),STEEL); fuse([.88,1.0].map(y=>at(bx(.52,.012,.01),.86,y,-1.193)),P1); [0,1,2].forEach(i=>{ put(cy(.11,.11,.54,18),P2,.36-(i>1?.24:0),.76+(i%2)*.25,-.92,undefined,HP); put(cy(.03,.03,.03,10),STEEL,.36-(i>1?.24:0),.76+(i%2)*.25,-1.2,undefined,HP); }); add(bx(.7,.05,.5),P2,.4,1.13,-.75);
  put(cy(.14,.14,.7,20),SOOT,1.62,.6,.42,undefined,0,0,HP); rod([1.28,.6,.42],[1.02,.52,.6],.035,SOOT,undefined,12); rod([1.02,.52,.6],[1.0,.52,1.1],.035,SOOT,undefined,12); add(bx(.05,.4,.3),P2,1.62,.8,.42);

  // =====================================================================
  // CARGO BODY: pressed steel platform with drop sides
  // =====================================================================
  const BF=.97, BR=-3.86, FL=1.45, SH=.6, BW=1.235, L=BF-BR, MX=(BF+BR)/2, TOP=FL+SH;
  [-.41,.41].forEach(z=>add(bx(L-.1,.12,.08),P2,MX,1.2,z)); row(BF-.2,BR+.2,8,x=>add(bx(.07,.12,2.3),P2,x,1.33,0)); add(bx(L,.06,BW*2-.04),P1,MX,FL-.03,0); add(bx(L-.1,.012,BW*2-.14),PLANK,MX,FL+.006,0);
  // side boards: three leaves a side with pressed ribs, posts, hinges, latches
  const sideBoard=(x,w,y,h,zf,s)=>{ add(bx(w,h,.035,.008),G,x,y,zf); fuse(row(-h*.3,h*.3,3,k=>at(bx(w*.92,h*.16,.012),x,y+k,zf+s*.022)),G); fuse(row(-w*.36,w*.36,3,k=>at(cy(.014,.014,.1,8),x+k,y-h/2-.005,zf+s*.022,0,0,HP)),STEEL); };
  SIDES.forEach(s=>{ [[.17,1.5],[-1.445,1.5],[-3.06,1.5]].forEach(([x,w])=>sideBoard(x,w,FL+SH/2,SH-.02,s*BW,s)); [BF-.03,-.64,-2.25,BR+.03].forEach(x=>{ add(bx(.075,SH+.12,.07,.008),P1,x,FL+SH/2-.02,s*(BW-.005)); add(bx(.05,.1,.02),STEEL,x,TOP-.1,s*(BW+.035)); });
    add(bx(L,.05,.012),P1,MX,FL-.03,s*(BW-.012)); add(bx(L-.06,.045,.01),TEAM,MX,FL-.033,s*(BW-.005)); [.5,-1.44,-3.4].forEach(x=>add(bx(.07,.035,.014),AMB,x,FL-.09,s*(BW-.03))); fuse(row(BF-.2,BR+.2,8,x=>at(bx(.05,.1,.03),x,1.34,s*(BW-.07))),P2); });
  add(bx(.035,SH,BW*2-.02,.008),G,BF,FL+SH/2,0);
  { const g=group(BR,0,0); add(bx(.035,SH-.02,BW*2-.1,.008),G,0,FL+SH/2,0,g); fuse(row(-.18,.18,3,k=>at(bx(.012,.09,2.2),-.022,FL+SH/2+k,0)),G,g); fuse([-.8,0,.8].map(z=>at(cy(.014,.014,.12,8),-.022,FL,z,HP)),STEEL,g); SIDES.forEach(s=>{ add(bx(.03,.14,.05),STEEL,-.03,TOP-.12,s*1.12,g); cable([[-.02,TOP-.1,s*1.08],[-.05,FL+.24,s*1.0],[-.03,FL+.05,s*1.08]],.008,STEEL,g,12); }); 
    // folding step, crew grab bars
    fuse([-.2,.2].map(k=>rodAt(V(-.05,FL-.02,.5+k),V(-.05,.92,.5+k),.012,8)).concat([.94,1.16,1.38].map(y=>rodAt(V(-.05,y,.3),V(-.05,y,.7),.012,8)),[-.2,.2].map(k=>rodAt(V(-.05,FL-.04,.5+k),V(.03,FL-.04,.5+k),.012,8))),STEEL,g); }
  // number stencilled on the door boards: plain bars, no insignia
  // ---------- tilt: canvas over six hoops, drawn in between them ----------
  const HOOPS=row(BF-.02,BR+.06,6,x=>x), CREST=3.27, prof=[]; // half profile, side foot to crest: [z, y]
  { const zs=BW+.012, yt=2.96, r=.24; prof.push([zs+.012,TOP-.16],[zs+.006,TOP+.05],[zs-.01,2.35],[zs-.03,2.62],[zs-.05,yt-r]); for(let i=1;i<=5;i++){ const a=i/5*1.3; prof.push([zs-.05-r+r*Math.cos(a),yt-r+r*Math.sin(a)*1.12]); } [.66,.33,0].forEach((k,i)=>{ const z0=prof[9][0]; prof.push([z0*k,CREST-(CREST-prof[9][1])*k*k]); }); }
  const PR=[...prof,...prof.slice(0,-1).reverse().map(([z,y])=>[-z,y])], NS=60, ease=(a,b,v)=>{ const t=Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
  // cloth sheet over the hoops from x0 to x1; off = lift, amp = sag between hoops, [j0,j1] = part of the profile
  const skin=(m,x0,x1,n,off=0,amp=1,j0=0,j1=PR.length-1)=>{ const P=[],U=[],I=[],w=j1-j0+1;
    for(let i=0;i<=n;i++) for(let j=j0;j<=j1;j++){ const x=x0+(x1-x0)*i/n, u=Math.max(0,Math.min(5,(HOOPS[0]-x)/(HOOPS[0]-HOOPS[5])*5)), [z,y]=PR[j], c=ease(TOP,TOP+.25,y), sag=Math.pow(Math.abs(Math.sin(u*PI)),.8)*amp*c, e=ease(.7,1.15,Math.abs(z)), up=ease(2.6,3.05,y);
      P.push(x, y-.05*sag*up+off*up+.005*c*Math.sin(x*15+j*.8), z-Math.sign(z)*(.045*sag*e-off*e)); U.push(x*.6,y+z); }
    for(let i=0;i<n;i++) for(let j=0;j<w-1;j++){ const a=i*w+j,b=a+w; I.push(a,b+1,b,a,a+1,b+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,m); };
  skin(TILT,BF+.03,BR+.02,NS); HOOPS.forEach((x,i)=>skin(TILT2,x+.03,x-.03,1,.006,0));
  // front wall of the tilt with a small flap window
  { const sh=new THREE.Shape(PR.map(([z,y])=>new THREE.Vector2(-z,y))), g=new THREE.ExtrudeGeometry(sh,{depth:.012,bevelEnabled:false}); g.rotateY(HP); add(g,TILT2,BF+.02,0,0); add(bx(.012,.3,.5),RUB,BF+.04,2.55,-.0); fuse([at(bx(.014,.03,.56),BF+.044,2.71,0),at(bx(.014,.03,.56),BF+.044,2.39,0)],TILT2); }
  // side flaps rolled over small windows, eyelets, lashing rope
  SIDES.forEach(s=>{ [.17,-1.445,-3.06].forEach((x,i)=>{ const z=s*(BW-.035); add(bx(.54,.3,.012),RUB,x-.02,2.5,z+s*.012); fuse([at(bx(.6,.028,.014),x-.02,2.66,z+s*.016),at(bx(.6,.028,.014),x-.02,2.34,z+s*.022),at(bx(.028,.34,.014),x-.32,2.5,z+s*.018),at(bx(.028,.34,.014),x+.28,2.5,z+s*.018)],TILT2); put(cy(.03,.03,.56,10),TILT2,x-.02,2.69,z+s*.028,undefined,0,0,HP); });
    const n=33, z=s*(BW+.034); cable(Array.from({length:n},(_,i)=>[BF-.05-(L-.1)*i/(n-1),TOP-(i%2?.2:.05),z]),.007,ROPE,undefined,96); fuse(row(BF-.05,BR+.05,17,x=>at(cy(.016,.016,.012,10),x,TOP-.05,z-s*.004,HP)),STEEL); fuse(row(BF-.2,BR+.2,16,x=>at(bx(.02,.04,.02),x,TOP-.2,z-s*.01)),STEEL);
    // straps over the roof corner
    HOOPS.slice(1,5).forEach(x=>{ rod([x,2.7,s*(BW-.03)],[x,TOP-.02,s*(BW+.02)],.006,ROPE,undefined,5); }); });
  // open tail: rolled curtain, end hoop, benches and crates inside
  put(cy(.075,.075,2.2,14),TILT2,BR+.0,2.98,0,undefined,HP); [-.7,0,.7].forEach(z=>{ put(tor(.08,.01,5,14),RUB,BR,2.98,z); add(bx(.012,.26,.03),RUB,BR-.075,2.9,z); });
  { const z=BW-.05; fuse([rodAt(V(BR+.06,TOP-.1,z),V(BR+.06,2.75,z-.02),.018,8),rodAt(V(BR+.06,TOP-.1,-z),V(BR+.06,2.75,-z+.02),.018,8),rodAt(V(BR+.06,2.75,z-.02),V(BR+.06,2.98,z-.25),.018,8),rodAt(V(BR+.06,2.75,-z+.02),V(BR+.06,2.98,-z+.25),.018,8)],STEEL); SIDES.forEach(s=>put(bx(.05,1.0,.2),TILT2,BR+.03,2.42,s*(BW-.1),undefined,0,s*.3)); }
  { const g=new THREE.ExtrudeGeometry(new THREE.Shape(PR.map(([z,y])=>new THREE.Vector2(-z*.93,2+(y-2)*.93))),{depth:.012,bevelEnabled:false}); g.rotateY(HP); add(g,GAP,-2.3,0,0); } SIDES.forEach(s=>{ add(bx(1.4,.03,.34),PLANK,-3.1,1.92,s*.98); [-3.6,-2.7].forEach(x=>add(bx(.04,.45,.3),P2,x,1.68,s*.98)); });
  [[-3.2,1.62,.1,.7],[-3.2,1.95,.12,.66],[-3.25,1.6,-.48,.6]].forEach(([x,y,z,w])=>{ add(bx(w,.3,.46,.01),P1,x,y,z); fuse([-.25,.25].map(k=>at(bx(.03,.31,.47),x+k,y,z)),PLANK); });
  // tail: bumper beam, lamps, towing hook, number board, chock
  add(bx(.12,.2,2.3,.012),P2,-3.78,1.0,0); SIDES.forEach(s=>{ add(bx(.05,.13,.4,.01),DARK,-3.86,1.0,s*.9); [[-.12,TAIL],[-.01,AMB],[.1,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.09),m,-3.888,1.0,s*.9+k)); add(bx(.012,.44,.46),RUB,-3.72,.76,s*1.0); add(bx(.1,.3,.06),P2,-3.72,1.2,s*.41); });
  add(bx(.12,.16,.16,.012),STEEL,-3.86,.94,0); put(tor(.055,.02,8,18),STEEL,-3.92,.94,0,undefined,HP); add(bx(.012,.11,.46),PALE,-3.846,1.04,-.4); tools2(); 
  function tools2(){ const y=1.26; SIDES.forEach(s=>{ const z=s*(BW-.02); if(s<0){ rod([-2.9,y,z],[-1.9,y,z],.016,WOOD); add(bx(.24,.19,.012),STEEL,-3.02,y,z); rod([-1.6,y,z],[-.6,y,z],.012,STEEL); [-2.6,-2.1,-1.4,-.8].forEach(x=>add(bx(.03,.12,.03),STEEL,x,y+.03,z)); } }); }
  { const m=skin(TEAM,-2.1,-2.62,8,.012,1,11,13); m.name='mark'; }
  // stowage under the body: tool locker, jerry cans, wheel chocks, tow bar
  add(bx(.5,.3,.7,.015),P1,-3.35,1.0,0);
  SIDES.forEach(s=>{ [0,1].forEach(i=>{ const x=.02-i*.0, z=s*(.62+i*.2); if(s<0) return; add(bx(.17,.44,.17,.025),P1,.02,.98,z); fuse([-.05,.05].map(k=>at(cy(.01,.01,.15,8),.02+k,1.215,z,HP)),P1); put(cy(.025,.025,.03,10),STEEL,.07,1.21,z); add(bx(.19,.02,.19),STEEL,.02,.9,z); }); add(bx(.22,.05,.5),P2,.02,.745,s*.7);
    rod([BR+.3,1.15,s*.47],[BR+1.3,1.15,s*.47],.02,STEEL); fuse(row(BR+.35,BR+1.25,3,x=>at(bx(.03,.05,.1),x,1.15,s*.46)),STEEL); });
}});
