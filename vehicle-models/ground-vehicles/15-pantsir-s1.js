// Pantsir-S1: gun and missile air-defence module on the KamAZ-6560 8x8 truck.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'pantsir-s1', nation:'Russia', name:'Pantsir-S1', role:'Self-propelled gun and missile air-defence system', build(K){
  const {THREE, add, box, extrude, frustum, group, paint, M, mats} = K;
  const PI = Math.PI, HP = PI/2, SIDES = [-1, 1];
  const V = (x,y,z) => new THREE.Vector3(x,y,z);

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
  // vision block: hooded housing with a dark prism facing direction a
  function scope(x,y,z,a,mat,par,w=.15){ const g=group(x,y,z,par); g.rotation.y=-a; add(bx(.1,.07,w,.012),mat,0,.035,0,g); add(bx(.012,.036,w*.8),GLASS,.052,.037,0,g); add(bx(.13,.01,w+.02),mat,.012,.075,0,g); }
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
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
  // plain protective green, fittings a shade apart
  const G = paint(0x666f49), P1 = paint(0x5c6542), P2 = paint(0x4f573a), W = paint(0x4c5438), TUBE = paint(0x6a734d,{flatShading:false}), FACE = M(0x3a3f33,{roughness:.85}), AMB = M(0x7a4d1c,{roughness:.4}), HW = 1.27;

  // =====================================================================
  // CHASSIS: ladder frame, four driven axles, lugged 425/85 R21 tyres
  // =====================================================================
  const AX=[5.4,3.42,-1.55,-3.0], WZ=1.045, WR=.64, WH=makeWheel({r:WR,w:.42,rim:.29,lugs:20,studs:10,wm:W});
  SIDES.forEach(s=>{ add(bx(12.0,.26,.09,.012),P2,.55,1.05,s*.42); add(bx(12.0,.02,.16),P2,.55,1.185,s*.4); bolts(row(-5.2,6.2,30,x=>[x,1.05,s*.472]),'z',STEEL); });
  [6.3,4.4,2.4,1.0,-.4,-2.28,-4.2,-5.3].forEach(x=>add(bx(.12,.2,.8),P2,x,1.03,0));
  AX.forEach((x,i)=>{
    SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP);
      put(cy(.13,.15,.2,18),W,x,WR,s*.77,undefined,HP);
      fuse([0,1,2,3].map(k=>at(bx(1.25-k*.24,.02,.09),x,.86+k*-.022,s*.6)),STEEL); add(bx(.12,.16,.12),STEEL,x,.76,s*.6); [-.6,.6].forEach(k=>add(bx(.07,.2,.14),P2,x+k,.95,s*.55));
      rod([x+.16,WR+.02,s*.68],[x+.1,1.16,s*.5],.035,P2,undefined,12); });
    put(cy(.085,.085,1.5,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.22,18,12),W,x,WR,.08); put(cy(.15,.15,.12,18),W,x+.2,WR+.02,.08,undefined,0,0,HP); bolts(Array.from({length:8},(_,k)=>[x+.265,WR+.02+Math.cos(k*PI/4)*.12,.08+Math.sin(k*PI/4)*.12]),'x',STEEL);
    if(i<2){ rod([x-.24,WR-.05,-.74],[x-.24,WR-.05,.74],.022,STEEL); rod([x-.24,WR-.05,s0(-1)],[x,WR,s0(-1)],.03,STEEL); }
  });
  function s0(s){ return s*.74; }
  rod([5.2,.8,-.7],[3.5,.8,-.7],.022,STEEL);
  [[5.2,3.6],[3.2,1.1],[.7,-1.35],[-1.75,-2.8]].forEach(([p,q])=>{ rod([p,.72,.08],[q,.72,.08],.05,STEEL,undefined,14); }); add(bx(.5,.36,.5,.04),W,.9,.78,.04);
  // mudguards: rolled sheet with a lipped edge
  const guard=(()=>{ const R=.735, t=.012, p=[]; for(let i=0;i<=18;i++){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*R,Math.sin(a)*R)); } for(let i=18;i>=0;i--){ const a=.2+(PI-.4)*i/18; p.push(new THREE.Vector2(Math.cos(a)*(R-t),Math.sin(a)*(R-t))); } const g=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:.5,bevelEnabled:false}); g.translate(0,0,-.25); return g; })();
  AX.slice(1).forEach((x,i)=>SIDES.forEach(s=>{ add(guard,P2,x,WR,s*1.045); add(guard,DARK,x,WR+.004,s*1.065).scale.set(1.004,1.004,.06); add(bx(.04,.03,.6),STEEL,x-.3,1.3,s*.75); add(bx(.04,.03,.6),STEEL,x+.3,1.3,s*.75);
    if(i!==1) put(bx(.012,.34,.46),RUB,x-.76,.62,s*1.045); }));

  // =====================================================================
  // CAB: flat-fronted KamAZ forward-control cab
  // =====================================================================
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

  // =====================================================================
  // POWER AND EQUIPMENT MODULE behind the cab
  // =====================================================================
  const E0=1.75,E1=4.22,ET=2.96; loft([[1.4,E0,E1,HW,.05],[ET-.05,E0,E1,HW,.05],[ET,E0+.05,E1-.05,HW-.05,.05]],G);
  add(bx(.14,1.5,1.0,.02),P1,4.3,2.1,.1); put(cy(.1,.1,1.1,20),P2,4.38,2.36,-.95); put(lathe([[.1,0],[.15,.02],[.15,.16],[.12,.2],[0,.22]],22),P2,4.38,2.9,-.95); [2.0,2.7].forEach(y=>add(bx(.06,.04,.24),STEEL,4.26,y,-.95));  // air intake riser
  { const X=4.36,Z=1.0; put(cy(.07,.07,.95,18),SOOT,X,2.3,Z); put(cy(.095,.095,.6,20),P2,X,2.3,Z); fuse(row(-.22,.22,6,k=>at(bx(.012,.03,.1),X+.09,2.3+k,Z)),GAP); put(cy(.06,.06,.18,16),SOOT,X-.05,2.83,Z,undefined,0,0,.5); [2.05,2.55].forEach(y=>add(bx(.1,.03,.05),STEEL,4.26,y,Z)); }
  SIDES.forEach(s=>{ const z=s*HW;
    if(s<0){ louvre(3.72,2.36,z,.72,.7,11,s,P1); door(2.93,2.2,z,.74,1.2,s,G,undefined,3); door(2.12,2.36,z,.62,.86,s,G); louvre(2.12,1.68,z,.56,.3,5,s,P1); door(3.72,1.71,z,.76,.44,s,G,undefined,1); }
    else { door(3.72,2.3,z,.74,1.0,s,G,undefined,3); louvre(3.72,1.62,z,.7,.26,4,s,P1); door(2.93,2.2,z,.7,1.26,s,G,undefined,0); add(bx(.32,.26,.016),RUB,2.93,2.6,z+s*.022); add(bx(.27,.21,.012),GLASS,2.93,2.6,z+s*.028); grab([2.68,2.0,z+s*.02],[2.68,2.22,z+s*.02],[0,0,s*.04],STEEL); louvre(2.12,2.5,z,.6,.6,9,s,P1); door(2.12,1.82,z,.62,.6,s,G); }
    fuse([at(bx(E1-E0-.1,.03,.012),(E0+E1)/2,2.87,z+s*.004),at(bx(E1-E0-.1,.03,.012),(E0+E1)/2,1.44,z+s*.004)],P1); bolts(row(E0+.1,E1-.1,16,x=>[x,2.87,z+s*.012]),'z',STEEL,undefined,.01);
    [E0+.12,E1-.12].forEach(x=>eye(x,ET-.01,s*1.12)); });
  // climbing rungs at the rear corner, roof plant
  [1.7,1.98,2.26,2.54,2.8].forEach(y=>grab([E0,y,.72],[E0,y,1.06],[-.07,0,0],STEEL));
  grille(3.7,ET,-.55,.8,1.05,12,P1); grille(3.7,ET,.62,.8,.8,12,P1); { const g=group(2.55,ET,-.62); add(bx(.86,.2,.78,.03),G,0,.1,0,g); add(bx(.78,.012,.7),P1,0,.205,0,g); put(cy(.26,.26,.02,28),GAP,0,.212,0,g); fuse([.08,.15,.22].map(r=>at(tor(r,.005,5,28),0,.226,0,HP)).concat([0,1,2].map(i=>at(bx(.52,.006,.01),0,.226,0,0,i*PI/3))),STEEL,g); put(tor(.265,.012,6,28),P1,0,.222,0,g,HP); [-.43,.43].forEach(x=>fuse(row(-.26,.26,6,k=>at(bx(.008,.1,.05),x,.1,k)),GAP,g)); }
  hatch(2.18,ET,.28,.25,G); put(cy(.09,.1,.05,22),P2,2.0,ET+.02,-1.05); put(lathe([[.075,0],[.075,.03],[.045,.06],[0,.068]],20),PALE,2.0,ET+.04,-1.05); whip(1.92,ET,1.08,1.75); whip(4.0,ET,1.12,1.5);
  cloth(.62,.86,TEAM,2.72,ET+.035,.76,undefined,0,.003); [-.22,.22].forEach(k=>add(bx(.02,.008,.9),RUB,2.72+k,ET+.047,.76));

  // =====================================================================
  // LOWER BODY: turret deck over the bogie, side lockers, tanks, jacks
  // =====================================================================
  const D=2.14, B0=-5.62; loft([[1.4,B0,E0+.02,HW,.04],[D-.03,B0,E0+.02,HW,.04],[D,B0+.03,E0+.02,HW-.03,.04]],G);
  add(bx(7.2,.16,1.1),P2,-1.9,1.32,0);
  SIDES.forEach(s=>{ const z=s*HW;
    [[1.28,.8],[.42,.8],[-.44,.8],[-1.3,.8],[-2.16,.8],[-3.02,.8],[-3.88,.8]].forEach(([x,w],i)=>{ if(i===4&&s>0||i===1&&s<0) louvre(x,1.76,z,w-.1,.44,7,s,P1); else door(x,1.76,z,w,.52,s,G,undefined,i%2?2:1); });
    louvre(-4.75,1.76,z,.74,.46,8,s,P1); fuse([at(bx(7.2,.024,.014),-1.95,1.44,z+s*.005)],P1); bolts(row(-5.5,1.6,34,x=>[x,1.47,z+s*.005]),'z',STEEL,undefined,.01);
    // unit stripe, one thin painted line right along the body
    add(bx(7.2,.045,.01),TEAM,-1.95,2.075,z+s*.003); add(bx(2.36,.045,.01),TEAM,(E0+E1)/2,2.92-.0,z+s*.001-s*.004);
    add(bx(.42,.16,.008),TEAM,5.75,1.82,s*1.2375);
    // deck-edge rail on short stanchions, folded cable
    const y=D+.05; fuse([rodAt(V(-5.4,D+.2,s*1.19),V(-3.95,D+.2,s*1.19),.012,8),...[-5.4,-4.68,-3.95].map(x=>rodAt(V(x,D-.02,s*1.19),V(x,D+.2,s*1.19),.012,8))],STEEL);
    [1.4,-.6,-3.6].forEach(x=>eye(x,D-.008,s*1.16));
    // side marker lamps
    [1.7,-1.0,-5.35].forEach(x=>add(bx(.07,.035,.014),AMB,x,1.52,z+s*.008));
    // lockers slung between the second and third axles
    add(bx(1.0,.62,.5,.025),G,-.16+.02,1.08,s*1.0); door(-.14,1.08,s*1.25,.9,.52,s,G);
    // fuel tank (left) and battery / air chest (right), strapped to the frame
    if(s<0){ put(cy(.3,.3,1.12,28),P2,1.12,1.04,s*.95,undefined,0,0,HP); [.76,1.48].forEach(x=>{ put(tor(.303,.008,5,28),STEEL,x,1.04,s*.95,undefined,0,HP); add(bx(.05,.12,.4),P2,x,1.33,s*.85); }); put(cy(.05,.05,.05,16),STEEL,1.35,1.3,s*1.08); [.56,1.68].forEach(x=>put(cy(.27,.27,.02,28),P1,x,1.04,s*.95,undefined,0,0,HP)); }
    else { add(bx(.62,.5,.46,.02),P1,1.36,1.1,s*1.0); fuse([-.2,.2].map(k=>at(bx(.03,.08,.014),1.36+k,1.2,s*1.236)),STEEL); [0,1].forEach(i=>{ put(cy(.12,.12,.5,20),P2,.76,.95+i*.27,s*1.05,undefined,HP); put(cy(.03,.03,.03,10),STEEL,.76,.95+i*.27,s*1.32,undefined,HP); }); [.62,.9].forEach(x=>add(bx(.02,.56,.05),STEEL,x,1.1,s*1.05)); }
    add(bx(.75,.44,.48,.02),G,-4.32,1.18,s*1.0); door(-4.32,1.18,s*1.24,.66,.36,s,G,undefined,1);
    // hydraulic levelling jacks, stowed
    [2.25,-5.12].forEach(x=>{ add(bx(.3,.3,.4,.02),P2,x,1.27,s*.98); put(cy(.1,.1,.72,20),P1,x,1.04,s*1.06); put(cy(.115,.115,.05,20),P2,x,.7,s*1.06); put(cy(.065,.065,.14,18),LAMP,x,.63,s*1.06); put(lathe([[0,0],[.2,0],[.2,.025],[.07,.07],[0,.07]],24),P2,x,.5,s*1.06); cable([[x+.09,1.25,s*1.1],[x+.17,1.0,s*1.14],[x+.13,.8,s*1.1],[x+.08,.76,s*1.08]],.012,RUB,undefined,14); });
  });
  // turret deck: tread plates, rear equipment, net roll, tools
  SIDES.forEach(s=>{ panel(.95,D,s*.62,1.3,1.0,P1); panel(-4.05,D,s*.9,.5,.4,P1); });
  { const g=group(-4.92,D,0); add(bx(1.02,.32,1.5,.025),G,0,.16,0,g); grille(.12,.32,0,.6,1.2,9,P1,g); put(cy(.075,.075,.18,18),SOOT,-.36,.38,.5,g); put(cy(.085,.085,.02,18),P2,-.36,.44,.5,g); put(cy(.06,.06,.012,18),GAP,-.36,.474,.5,g); SIDES.forEach(s=>louvre(0,.17,s*.75,.8,.2,4,s,P1,g)); }
  put(cy(.11,.11,1.7,18),CANV,-4.18,D+.1,0,undefined,HP); [-.6,0,.6].forEach(z=>put(tor(.114,.007,5,18),RUB,-4.18,D+.1,z)); tools(.7,D+.012,-1.02,0);
  { const g=group(1.02,D+.225,0); g.rotation.x=-HP; placeWheel(WH,0,0,1,g).position.y=0; [0,PI/2].forEach(a=>{ const q=add(bx(1.34,.012,.05),STEEL,1.02,D+.455,0); q.rotation.y=a+.4; }); }
  // rear face: lamps, ladder, coupling, spare track of cable
  door2(-.62); door2(.62);
  function door2(z){ add(bx(.008,.56,.86),GAP,B0-.002,1.78,z); add(bx(.022,.54,.84),G,B0-.01,1.78,z); fuse([1.66,1.9].map(y=>at(bx(.01,.024,.68),B0-.024,y,z)),G); fuse([-.3,.3].map(k=>at(bx(.014,.06,.035),B0-.026,1.57,z+k)),STEEL); }
  add(bx(.16,.2,2.3,.02),P2,B0+.02,1.16,0); SIDES.forEach(s=>{ add(bx(.05,.12,.36,.01),DARK,B0-.08,1.16,s*.92); [[-.12,TAIL],[-.02,AMB],[.08,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.085),m,B0-.11,1.16,s*.92+k)); add(bx(.014,.44,.46),RUB,B0+.02,.87,s*1.0); hook(B0-.1,1.0,s*.42,-1,P2); });
  fuse([-.17,.17].map(k=>rodAt(V(B0-.07,.62,k),V(B0-.07,2.2,k),.014,8)).concat(row(.7,2.1,6,y=>rodAt(V(B0-.07,y,-.17),V(B0-.07,y,.17),.012,8)),[1.45,2.1].flatMap(y=>[-.17,.17].map(k=>rodAt(V(B0+.01,y,k),V(B0-.07,y,k),.012,8)))),STEEL);

  // =====================================================================
  // COMBAT MODULE
  // =====================================================================
  const T=group(-2.35,D,0);
  put(cy(1.12,1.14,.05,44),P1,0,.02,0,T); put(cy(1.0,1.0,.1,44),GAP,0,.07,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.07,.05,Math.sin(i*PI/14)*1.07]),'y',STEEL,T,.012);
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], TR=1.3;
  frustum(mir([[.98,.5],[.72,.74],[-1.0,.74],[-1.3,.56]]),mir([[1.0,.5],[.74,.76],[-1.02,.76],[-1.34,.58]]),.11,.62,G,T);
  frustum(mir([[1.0,.5],[.74,.76],[-1.02,.76],[-1.34,.58]]),mir([[.82,.4],[.62,.58],[-.95,.58],[-1.18,.46]]),.62,TR,G,T);
  SIDES.forEach(s=>{ const L=Math.atan(.18/.68); // side plates: hatches, bolts, lifting eyes, handrails
    const U=group(-.15,.96,s*.67,T); U.rotation.x=-s*L; door(-.42,0,0,.52,.44,s,G,U,1); louvre(-.92,0,0,.3,.4,6,s,P1,U); add(bx(1.6,.012,.01),P1,.0,-.35,s*.002,U);
    bolts(row(-1.0,.6,12,x=>[x,.18,s*.755]),'z',STEEL,T,.011); door(-.62,.38,s*.75,.6,.34,s,G,T,1); eye(.5,TR,s*.46,T,0); eye(-.9,TR,s*.46,T,0); });
  // rear electronics pack with cooling louvres
  add(bx(.34,.86,.98,.025),G,-1.4,.72,0,T); add(bx(.008,.62,.8),GAP,-1.572,.74,0,T); for(let i=0;i<9;i++) put(bx(.006,.05,.78),P1,-1.582,.47+i*.068,0,T,0,0,-.6); fuse([at(bx(.03,.03,.86),-1.58,1.06,0),at(bx(.03,.03,.86),-1.58,.42,0),...[-.42,0,.42].map(z=>at(bx(.03,.65,.03),-1.58,.74,z))],P1,T);
  // engagement radar: faceted phased-array face on the turret front
  { const g=group(.98,.86,0,T); add(bx(.34,.82,.82,.03),G,-.02,-.05,0,g); add(bx(.14,1.0,.96,.02),P1,.14,0,0,g);
    const oc=(a,b,c)=>[[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]];
    slab(oc(.6,.68,.27),.15,.2,.02,0,G,g); slab(oc(.565,.645,.255),.02,.35,.02,0,P1,g); slab(oc(.52,.6,.235),.012,.368,.02,0,FACE,g);
    fuse([...row(-.36,.36,5,k=>at(bx(.004,1.0,.006),.381,.02,k)),...row(-.4,.4,5,k=>at(bx(.004,.006,.86),.381,.02+k,0))],P2,g); bolts(Array.from({length:18},(_,i)=>{ const a=i/18*PI*2; return [.372,.02+Math.sin(a)*.6*(.94),Math.cos(a)*.535]; }),'x',STEEL,g,.011);
    fuse([-.4,0,.4].map(k=>at(bx(.13,.03,.9),.14,k,0)),P1,g); SIDES.forEach(s=>{ rod([-.1,.42,s*.36],[.22,.56,s*.36],.022,STEEL,g); add(bx(.1,.16,.1,.012),P1,.24,-.62,s*.34,g); add(bx(.01,.11,.07),FACE,.296,-.62,s*.34,g); }); }
  // electro-optical head on the roof, right of the array
  { const g=group(.42,TR,.3,T); put(cy(.15,.17,.08,26),P1,0,.03,0,g); [-.21,.21].forEach(z=>add(bx(.16,.34,.04,.01),P1,0,.22,z,g)); add(bx(.18,.05,.44),P1,0,.08,0,g); add(bx(.4,.28,.34,.025),G,.03,.26,0,g); put(cy(.09,.09,.02,24),GAP,.235,.27,-.06,g,0,0,HP); put(cy(.075,.075,.02,24),GLASS,.242,.27,-.06,g,0,0,HP); put(cy(.045,.045,.02,18),GLASS,.236,.22,.1,g,0,0,HP); add(bx(.1,.01,.36),P1,.26,.41,0,g); }
  hatch(.28,TR,-.26,.21,G,T); [-.6,.2].forEach(a=>scope(.28+Math.cos(a)*.31,TR,-.26+Math.sin(a)*.31,a,P1,T,.11));
  cloth(.52,.62,TEAM,-.2,TR+.02,0,T,0,.002);
  // search radar: slab antenna on a tilting head over the turret rear
  put(cy(.25,.29,.1,30),P1,-.72,TR+.04,0,T); put(cy(.17,.19,.24,26),P2,-.72,TR+.2,0,T); put(cy(.22,.22,.06,28),P1,-.72,TR+.34,0,T); bolts(Array.from({length:12},(_,i)=>[-.72+Math.cos(i*PI/6)*.26,TR+.095,Math.sin(i*PI/6)*.26]),'y',STEEL,T,.01);
  const SR=group(-.72,TR+.36,0,T);
  add(bx(.26,.1,1.0,.015),P1,0,.05,0,SR); SIDES.forEach(s=>{ add(bx(.16,.36,.05,.01),P1,0,.24,s*.44,SR); put(cy(.05,.05,.08,16),STEEL,0,.36,s*.44,SR,HP); rod([-.1,.1,s*.3],[-.17,.5,s*.3],.022,STEEL,SR,10); });
  const AN=group(0,.44,0,SR); AN.rotation.z=.22;
  add(bx(.13,.82,1.96,.025),G,.02,.12,0,AN); add(bx(.012,.72,1.84),FACE,.09,.12,0,AN); fuse([...row(-.74,.74,6,z=>at(bx(.004,.72,.007),.098,.12,z)),at(bx(.004,.007,1.84),.098,.0,0),at(bx(.004,.007,1.84),.098,.24,0)],P2,AN);
  fuse([...row(-.85,.85,6,z=>at(bx(.06,.76,.025),-.07,.12,z)),at(bx(.06,.03,1.8),-.07,-.12,0),at(bx(.06,.03,1.8),-.07,.36,0)],P1,AN); add(bx(.07,.05,1.5,.01),P2,.02,.555,0,AN); [-.5,.5].forEach(z=>add(bx(.1,.24,.3,.012),P1,-.1,.1,z,AN)); cable([[-.1,0,.1],[-.17,-.12,.16],[-.12,-.3,.1],[-.02,-.42,0]],.014,RUB,AN,14);
  whip(-1.05,TR-.03,-.36,1.55,T); cable([[-.95,TR+.01,.3],[-.6,TR+.012,.42],[-.1,TR+.012,.44],[.3,TR+.01,.48]],.011,RUB,T,16);
  // geometry shared by both weapon arms
  const TL=3.12, canG=lathe([[0,-TL/2],[.074,-TL/2],[.08,-TL/2+.02],[.08,-TL/2+.1],[.086,-TL/2+.12],[.086,-TL/2+.17],[.08,-TL/2+.19],[.08,.1],[.086,.12],[.086,.18],[.08,.2],[.08,TL/2-.16],[.088,TL/2-.14],[.088,TL/2-.03],[.08,TL/2-.015],[.06,TL/2],[0,TL/2+.006]],22);
  SIDES.forEach(s=>{
    // trunnion housing on the turret wall
    frustum([[-.36,s*.5],[-.36,s*.8],[.36,s*.8],[.36,s*.5]],[[-.22,s*.5],[-.22,s*.76],[.22,s*.76],[.22,s*.5]],.5,1.12,G,T); put(cy(.15,.15,.28,24),P1,0,.84,s*.84,T,HP);
    const P=group(0,.84,s*.95,T); P.rotation.z=.12;
    // 6 containers:
    [.17,.36].forEach(z=>[-.02,.17,.36].forEach(y=>put(canG,TUBE,.1,y,s*z,P,0,0,-HP)));
    // gun cradle below
    const gz=s*.24, gt=(a,b,ra,rb,m,y,n=16)=>put(cy(rb,ra,+(b-a).toFixed(4),n),m,(a+b)/2,y,gz,P,0,0,-HP);
    add(bx(1.05,.27,.2,.02),STEEL,-.12,-.32,gz,P); add(bx(.3,.2,.16,.015),DARK,-.78,-.31,gz,P); add(bx(.24,.32,.25,.015),P1,.42,-.32,gz,P);
    [-.255,-.385].forEach(y=>{ gt(.4,.72,.052,.05,P2,y,18); gt(.72,1.95,.036,.034,STEEL,y); gt(1.95,2.78,.026,.023,STEEL,y); gt(2.78,2.84,.03,.036,STEEL,y); gt(2.84,3.02,.036,.043,DARK,y); gt(3.015,3.024,.03,.03,GAP,y); });
    [1.1,1.93,2.6].forEach(x=>add(bx(.045,.22,.085,.01),STEEL,x,-.32,gz,P)); rod([.7,-.32,gz+s*.05],[1.9,-.32,gz+s*.045],.011,STEEL,P); add(bx(.1,.06,.05),DARK,2.72,-.32,gz,P);
    // case ejector
    put(bx(.2,.16,.13),DARK,-.35,-.51,gz,P,0,0,.3); put(cy(.19,.19,.1,26),P1,0,0,-s*.03,P,HP); bolts(Array.from({length:10},(_,i)=>[Math.cos(i*PI/5)*.15,Math.sin(i*PI/5)*.15,s*.03]),'z',STEEL,P,.011);
    extrude([[-1.0,-.12],[.95,-.12],[.95,.42],[.6,.47],[-.7,.47],[-1.0,.36]],.04,G,s*.04,P,.008); add(bx(1.5,.05,.42,.01),G,-.1,-.145,s*.24,P); beam([-.45,-.15,s*.24],[.35,-.18,s*.24],.09,.12,P1,P);
    fuse([-.7,-.1,.5].map(x=>at(bx(.05,.52,.02),x,.17,s*.066)),P1,P);
    [-1.12,-.22,.72,1.32].forEach(x=>{ fuse([at(bx(.05,.012,.4),x,.455,s*.265),at(bx(.05,.012,.4),x,-.113,s*.265),at(bx(.05,.58,.012),x,.17,s*.456),at(bx(.05,.58,.012),x,.17,s*.074),at(bx(.05,.5,.012),x,.17,s*.265)],P1,P); add(bx(.07,.035,.05),STEEL,x,.47,s*.16,P); });
    // ammunition feed from the turret, hoses, recognition flash on the outer band
    { const pts=[[-.25,-.3,s*.14],[-.32,-.26,s*.02],[-.36,-.12,-s*.1],[-.36,.0,-s*.2]]; for(let i=0;i<9;i++){ const t=i/8*3, k=Math.min(2,Math.floor(t)), f=t-k; add(bx(.2,.045,.07),DARK,...[0,1,2].map(j=>pts[k][j]+(pts[k+1][j]-pts[k][j])*f),P); } }
    cable([[.5,-.2,s*.34],[.2,-.12,s*.4],[-.3,-.16,s*.36],[-.6,-.22,s*.3]],.012,RUB,P,14); add(bx(.34,.09,.006),TEAM,-.67,.462-.29,s*.4475,P); add(bx(.4,.12,.01),P1,-.67,.172,s*.442,P);
  });
}});
