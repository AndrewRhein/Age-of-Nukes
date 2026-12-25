// Nebo-M radar vehicle: metre-band array on a folding mast, BAZ-6909 8x8 truck, equipment cabin behind the engine bay.
// T: the turntable with mast and array, origin on the turning axis at deck height.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-radar', nation:'Russia', name:'Nebo-M', role:'Early-warning radar vehicle (BAZ-6909 8×8)', build(K){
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

  // plain protective green, fittings a shade apart
  const G = paint(0x646d47), P1 = paint(0x5a6340), P2 = paint(0x4d5538), W = paint(0x4a5237), AMB = M(0x7a4d1c,{roughness:.4}), EL = paint(0x8b9078), FACE = M(0x3a3f33,{roughness:.85});
  const HW = 1.3, DK = 1.62;

  // =====================================================================
  // CHASSIS: BAZ-6909, four evenly paired driven axles on 1300 mm tyres
  // =====================================================================
  const AX=[3.28,1.18,-2.2,-4.3], WR=.65, WZ=1.115, WH=makeWheel({r:WR,w:.5,rim:.29,lugs:20,studs:12,wm:W,face:.12});
  SIDES.forEach(s=>{ add(bx(10.7,.28,.09,.012),P2,.05,1.12,s*.45); add(bx(10.7,.02,.16),P2,.05,1.265,s*.43); bolts(row(-5.1,5.1,30,x=>[x,1.12,s*.502]),'z',STEEL); });
  [5.1,4.2,2.3,.2,-1.0,-3.25,-5.2].forEach(x=>add(bx(.12,.22,.86),P2,x,1.1,0));
  const guard=(()=>{ const R=.78, t=.012, p=[]; for(let i=0;i<=18;i++){ const a=.12+(PI-.24)*i/18; p.push(new THREE.Vector2(Math.cos(a)*R,Math.sin(a)*R)); } for(let i=18;i>=0;i--){ const a=.12+(PI-.24)*i/18; p.push(new THREE.Vector2(Math.cos(a)*(R-t),Math.sin(a)*(R-t))); } const g=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:.56,bevelEnabled:false}); g.translate(0,0,-.28); return g; })();
  AX.forEach((x,i)=>{
    SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.16,.22,18),W,x,WR,s*.78,undefined,HP);
      // independent suspension: double wishbones, torsion housing, damper
      [-.2,.2].forEach(k=>{ rod([x+k,WR-.1,s*.82],[x+k*1.5,.72,s*.36],.035,P2,undefined,10); rod([x+k,WR+.16,s*.82],[x+k*1.5,.96,s*.42],.03,P2,undefined,10); });
      put(cy(.05,.05,.4,14),STEEL,x+.24,.98,s*.68,undefined,s*.3); add(guard,P2,x,WR,s*1.05); add(guard,DARK,x,WR+.004,s*1.075).scale.set(1.004,1.004,.08); add(bx(.04,.03,.6),STEEL,x,1.42,s*.78); });
    put(cy(.075,.075,1.5,14),W,x,WR,0,undefined,HP); add(bx(.5,.38,.5,.05),W,x,.76,0);
  });
  [[3.0,1.5],[.9,-1.9],[-2.5,-4.0]].forEach(([p,q])=>rod([p,.78,.06],[q,.78,.06],.055,STEEL,undefined,14)); add(bx(.7,.42,.6,.05),W,.0,.84,.04);
  SIDES.forEach(s=>{ rod([3.0,.6,s*.8],[1.0,.6,s*.8],.02,STEEL); add(bx(.012,.36,.5),RUB,AX[3]-.8,.72,s*1.06); add(bx(.012,.34,.5),RUB,AX[1]-.8,.74,s*1.06); });

  // =====================================================================
  // CAB: wide, low, flat-fronted, ahead of the first axle
  // =====================================================================
  loft([[.74,4.03,5.47,1.28,.08],[.8,4.0,5.52,1.31,.1],[1.72,4.0,5.58,1.34,.11],[2.58,3.98,5.24,1.25,.11],[2.7,4.02,5.13,1.2,.12],[2.76,4.14,4.98,1.08,.14],[2.775,4.3,4.8,.9,.14]],G);
  const FA=Math.atan(.34/.86), WS=group(5.41,2.16,0); WS.rotation.z=FA;
  { const o=(w,h,r)=>{ const p=[]; [[w-r,h-r,0],[-w+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]].forEach(([cx,cy2,q])=>{ for(let i=0;i<=4;i++){ const a=(q+i/4)*HP; p.push([cx+r*Math.cos(a),cy2+r*Math.sin(a)]); } }); return p; };
    SIDES.forEach(s=>{ slab(o(.565,.37,.07),.012,.004,.02,s*.6,RUB,WS); slab(o(.525,.33,.05),.01,.014,.02,s*.6,GLASS,WS); put(cy(.018,.022,.03,10),DARK,.025,-.39,s*.35,WS,0,0,HP); rod([.035,-.38,s*.35],[.03,.05,s*.62],.007,DARK,WS); rod([.03,-.2,s*.47],[.03,.26,s*.76],.006,RUB,WS); }); add(bx(.02,.78,.035),G,.012,.02,0,WS); }
  put(bx(.24,.012,2.3),P2,5.3,2.63,0,undefined,0,0,-.3); [-1.05,-.35,.35,1.05].forEach(z=>add(bx(.16,.02,.025),P2,5.24,2.62,z));
  // nose: pressed panel, washer flap, lamps in square bezels, bumper
  fuse([at(bx(.012,.024,2.3),5.578,1.6,0),at(bx(.012,.024,1.5),5.567,1.44,0),at(bx(.012,.024,1.5),5.56,1.3,0)],P1); add(bx(.008,.2,.5),GAP,5.566,1.37,0); fuse(row(-.07,.07,4,k=>at(bx(.016,.024,.48),5.572,1.37+k,0)),P1);
  [-.75,.75].forEach(z=>grab([5.57,1.66,z-.14],[5.57,1.66,z+.14],[.05,0,0],STEEL));
  add(bx(.2,.36,2.62,.04),P1,5.53,.94,0); add(bx(.012,.012,2.56),GAP,5.634,1.05,0);
  SIDES.forEach(s=>{ add(bx(.04,.26,.52,.012),P2,5.56,1.32,s*1.0); add(bx(.012,.2,.46),GAP,5.584,1.32,s*1.0); [.89,1.11].forEach(z=>{ put(lathe([[0,-.03],[.08,-.02],[.086,.012],[.072,.02],[0,.026]],22),LAMP,5.592,1.32,s*z,undefined,0,0,-HP); });
    fuse([1.24,1.32,1.4].map(y=>rodAt(V(5.632,y,s*.76),V(5.632,y,s*1.24),.006,6)).concat([.76,1.24].map(z=>rodAt(V(5.632,1.22,s*z),V(5.632,1.42,s*z),.006,6)),[.76,1.24].map(z=>at(bx(.06,.02,.02),5.605,1.32,s*z))),STEEL);
    add(bx(.014,.07,.14),AMB,5.633,.98,s*1.12); add(bx(.014,.09,.18),LAMP,5.633,.88,s*.95); add(bx(.12,.12,.09,.01),STEEL,5.65,.86,s*.5); put(tor(.05,.018,8,16),STEEL,5.7,.86,s*.5,undefined,HP);
    // side: door ahead of the wheel, framed glass, mirrors, steps
    const U=group(0,1.72,s*1.34); U.rotation.x=-s*Math.atan(.09/.86);
    fuse([at(bx(.01,.78,.008),5.36,1.33,s*1.333),at(bx(.01,.78,.008),4.2,1.33,s*1.333),at(bx(1.16,.01,.008),4.78,.94,s*1.324)],GAP); fuse([at(bx(.01,.8,.008),4.2,.41,s*.001),at(bx(.86,.01,.008),4.63,.81,s*.001),at(bx(.01,.84,.008),5.21,.41,s*.001,0,0,.37)],GAP,U);
    { const f=(g2,m,d)=>add(g2,m,0,0,s*d-.006,U), sh=p=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:.012,bevelEnabled:false}); return g; }; f(sh([[4.27,.08],[5.3,.08],[5.08,.68],[4.27,.68]]),RUB,.003); f(sh([[4.31,.12],[4.86,.12],[4.86,.64],[4.31,.64]]),GLASS,.009); f(sh([[4.9,.12],[5.24,.12],[5.05,.64],[4.9,.64]]),GLASS,.009); }
    add(bx(.14,.035,.03,.008),DARK,4.36,1.6,s*1.352); [1.1,1.55].forEach(y=>put(cy(.018,.018,.11,10),P1,5.38,y,s*1.345)); grab([4.1,1.2,s*1.336],[4.1,1.66,s*1.34],[0,0,s*.05],STEEL);
    add(bx(1.5,.045,.01),TEAM,4.78,1.76-.06,s*1.342); fuse([at(bx(.96,.02,.01),4.78,1.44,s*1.342),at(bx(.96,.02,.01),4.78,1.12,s*1.336)],P1);
    rod([5.2,2.5,s*1.24],[5.4,2.55,s*1.44],.012,DARK); rod([5.42,1.8,s*1.32],[5.42,1.84,s*1.44],.012,DARK); rod([5.41,1.84,s*1.44],[5.4,2.55,s*1.44],.012,DARK); add(bx(.07,.38,.19,.025),DARK,5.4,2.26,s*1.43); add(bx(.006,.34,.16),GLASS,5.362,2.26,s*1.43); add(bx(.07,.15,.17,.02),DARK,5.41,1.96,s*1.43);
    [.42,.62].forEach(y=>add(bx(.5,.02,.2),STEEL,4.7,y,s*1.2)); [4.5,4.9].forEach(x=>add(bx(.03,.4,.02),STEEL,x,.6,s*1.2)); });
  add(bx(.7,.03,.7,.01),P1,4.52,2.79,.35); add(bx(.62,.03,.62,.012),G,4.52,2.815,.35); grab([4.74,2.825,.27],[4.74,2.825,.43],[0,.025,0],STEEL); [-.24,0,.24].forEach(z=>add(bx(.07,.035,.1,.01),AMB,5.0,2.77,z)); SIDES.forEach(s=>add(bx(.07,.035,.1,.01),AMB,4.98,2.76,s*.96));
  add(bx(.46,.01,.62),TEAM,4.52,2.782,-.42); whip(4.12,2.72,-.98,1.6);

  // =====================================================================
  // ENGINE BAY AND EQUIPMENT CABIN
  // =====================================================================
  loft([[1.44,2.02,3.92,HW,.05],[2.42,2.02,3.92,HW,.05],[2.47,2.07,3.88,HW-.05,.05]],G); add(bx(1.7,.2,1.2),P2,3.0,1.36,0);
  grille(3.3,2.47,0,.95,1.7,14,P1); put(cy(.13,.13,.3,20),P2,2.36,2.6,-.92); put(lathe([[.13,0],[.18,.02],[.18,.12],[.14,.16],[0,.18]],22),P2,2.36,2.74,-.92); put(cy(.1,.1,.62,18),SOOT,2.42,2.62,.8,undefined,HP); put(cy(.05,.05,.2,14),SOOT,2.42,2.62,1.18,undefined,HP); [.6,1.0].forEach(z=>put(tor(.103,.007,5,18),STEEL,2.42,2.62,z));
  SIDES.forEach(s=>{ const z=s*HW; louvre(3.3,1.98,z,.98,.66,10,s,P1); door(2.4,1.98,z,.58,.72,s,G,undefined,2); fuse([at(bx(1.8,.024,.012),2.97,2.37,z+s*.004)],P1); });
  const E0=-.62,E1=1.95,ET=2.98; loft([[1.44,E0,E1,HW,.05],[ET-.06,E0,E1,HW,.05],[ET,E0+.06,E1-.06,HW-.06,.05]],G);
  SIDES.forEach(s=>{ const z=s*HW;
    if(s>0){ door(.62,2.18,z,.68,1.3,s,G,undefined,0); add(bx(.34,.28,.016),RUB,.62,2.55,z+s*.022); add(bx(.29,.23,.012),GLASS,.62,2.55,z+s*.028); grab([.36,1.95,z+s*.02],[.36,2.2,z+s*.02],[0,0,s*.04],STEEL); louvre(1.45,2.46,z,.62,.54,8,s,P1); door(1.45,1.85,z,.64,.46,s,G); door(-.2,2.2,z,.56,.9,s,G,undefined,3);
      const l=[-.17,.17].map(k=>rodAt(V(.62+k,1.46,s*1.36),V(.62+k,.62,s*1.36),.013,8)).concat(row(.68,1.4,4,y=>rodAt(V(.45,y,s*1.36),V(.79,y,s*1.36),.012,8)),[-.17,.17].map(k=>rodAt(V(.62+k,1.46,s*1.36),V(.62+k,1.46,s*1.28),.012,8))); fuse(l,STEEL); }
    else { [1.45,.65,-.15].forEach((x,i)=>{ door(x,2.4,z,.68,.72,s,G,undefined,i===1?0:2); door(x,1.76,z,.68,.4,s,G,undefined,1); }); louvre(.65,2.42,z+s*.018,.52,.5,8,s,P1); }
    fuse([at(bx(E1-E0-.1,.03,.012),(E0+E1)/2,2.9,z+s*.004),at(bx(E1-E0-.1,.03,.012),(E0+E1)/2,1.48,z+s*.004)],P1); bolts(row(E0+.1,E1-.1,16,x=>[x,2.9,z+s*.012]),'z',STEEL,undefined,.01); add(bx(E1-E0-.08,.045,.01),TEAM,(E0+E1)/2,2.845,z+s*.003); [E0+.13,E1-.13].forEach(x=>eye(x,ET-.01,s*1.14)); });
  { const g=group(1.35,ET,.55); add(bx(.8,.2,.8,.03),G,0,.08,0,g); put(cy(.27,.27,.02,28),GAP,0,.186,0,g); fuse([.08,.16,.24].map(r=>at(tor(r,.005,5,28),0,.198,0,HP)),P1,g); }
  grille(1.35,ET,-.6,.8,.7,9,P1); hatch(.2,ET,.6,.24,G); cloth(.56,.8,TEAM,.2,ET+.02,-.55,undefined,0,.002); [2.0,2.32,2.64,2.9].forEach(y=>grab([E0,y,.7],[E0,y,1.05],[-.07,0,0],STEEL)); add(bx(.012,1.0,.8),P1,E0-.004,2.3,-.5); louvre2();
  function louvre2(){ for(let i=0;i<9;i++) put(bx(.02,.05,.7),P1,E0-.014,1.92+i*.095,-.5,undefined,0,0,.5); }

  // =====================================================================
  // REAR DECK: lockers, generator, levelling jacks, rear face
  // =====================================================================
  const B0=-5.56; loft([[1.44,B0,E0+.02,HW,.04],[DK-.03,B0,E0+.02,HW,.04],[DK,B0+.03,E0+.02,HW-.03,.04]],G); add(bx(4.8,.14,1.1),P2,-3.1,1.36,0);
  SIDES.forEach(s=>{ const z=s*HW; add(bx(4.8,.045,.01),TEAM,-3.1,1.555,z+s*.003); bolts(row(-5.4,-.8,28,x=>[x,1.48,z+s*.004]),'z',STEEL,undefined,.01);
    // lockers between the axle pairs
    add(bx(1.6,.72,.5,.025),G,-.52,1.06,s*1.04); [-.92,-.12].forEach(x=>door(x,1.06,s*1.29,.7,.6,s,G)); 
    fuse([rodAt(V(-5.35,DK+.2,s*1.22),V(-3.95,DK+.2,s*1.22),.012,8),...[-5.35,-4.65,-3.95].map(x=>rodAt(V(x,DK-.02,s*1.22),V(x,DK+.2,s*1.22),.012,8))],STEEL); [-.95,-3.7].forEach(x=>eye(x,DK-.008,s*1.18));
    // stowed levelling jacks: cross tube, ram, foot
    [2.24,-3.25,-5.3].forEach(x=>{ const o=x>0?1.18:1.2; add(bx(.24,.22,.5,.02),P2,x,1.26,s*(o-.24)); put(cy(.095,.095,.7,18),P1,x,1.08,s*o); put(cy(.11,.11,.05,18),P2,x,.74,s*o); put(cy(.06,.06,.14,16),LAMP,x,.67,s*o); put(lathe([[0,0],[.19,0],[.19,.025],[.07,.07],[0,.07]],22),P2,x,.55,s*o); });
    [1.7,-1.7,-5.4].forEach(x=>add(bx(.07,.035,.014),AMB,x,1.47,z+s*.008));
    add(bx(.05,.12,.4,.01),DARK,B0-.03,1.22,s*.94); [[-.13,TAIL],[-.02,AMB],[.09,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.09),m,B0-.058,1.22,s*.94+k)); hook(B0-.02,1.08,s*.45,-1,P2); panel(-1.0,DK,s*.75,.5,.6,P1); });
  add(bx(.16,.24,2.4,.02),P2,B0+.03,1.24,0); fuse([-.17,.17].map(k=>rodAt(V(B0-.06,.62,k),V(B0-.06,1.62,k),.013,8)).concat(row(.7,1.55,5,y=>rodAt(V(B0-.06,y,-.17),V(B0-.06,y,.17),.012,8)),[-.17,.17].map(k=>rodAt(V(B0-.06,1.5,k),V(B0+.02,1.5,k),.012,8))),STEEL);
  { const g=group(-4.98,DK,0); add(bx(.86,.42,1.6,.025),G,0,.21,0,g); grille(.05,.42,.3,.6,.8,9,P1,g); put(cy(.07,.07,.16,18),SOOT,-.2,.48,-.45,g); put(cy(.08,.08,.02,18),P2,-.2,.55,-.45,g); SIDES.forEach(s=>louvre(0,.22,s*.8,.6,.26,5,s,P1,g)); }

  // =====================================================================
  // ANTENNA: turntable, equipment box, folding mast, metre-band array
  // =====================================================================
  const T=group(-2.55,DK,0); T.userData.part='T';
  put(cy(1.0,1.03,.06,40),P1,0,.03,0,T); put(cy(.9,.9,.1,40),GAP,0,.09,0,T); put(cy(.95,.95,.07,40),G,0,.16,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*.965,.065,Math.sin(i*PI/14)*.965]),'y',STEEL,T,.012);
  add(bx(.9,.62,1.3,.03),G,-.62,.5,0,T); SIDES.forEach(s=>door(-.62,.5,s*.65,.66,.46,s,G,T,1)); grille(-.62,.81,-.3,.6,.5,7,P1,T); put(cy(.09,.09,.02,18),P1,-.62,.82,.35,T); add(bx(.012,.46,1.0),P1,-1.074,.5,0,T); fuse(row(-.17,.17,5,k=>at(bx(.014,.03,.92),-1.08,.5+k,0)),GAP,T);
  // mast: paired side cheeks, tapered box column, rams, ladder rungs
  SIDES.forEach(s=>extrude([[-.1,.19],[.68,.19],[.5,.98],[.12,.98]],.07,P1,s*.33,T,.01)); put(cy(.08,.08,.82,18),STEEL,.31,.82,0,T,HP); SIDES.forEach(s=>put(cy(.11,.11,.04,18),P2,.31,.82,s*.385,T,HP));
  extrude([[.1,.6],[.52,.6],[.45,2.62],[.17,2.62]],.52,G,0,T,.03); fuse(row(1.1,2.4,5,y=>at(bx(.02,.05,.44),.51-(y-.6)*.035,y,0)),P1,T); SIDES.forEach(s=>{ fuse([at(bx(.03,1.8,.03),.2,1.62,s*.265,0,0,-.03),at(bx(.03,1.8,.03),.42,1.62,s*.265,0,0,.03),...row(1.05,2.4,4,y=>at(bx(.24,.03,.03),.31,y,s*.265))],P1,T);
    rod([-.3,.78,s*.36],[-.02,1.55,s*.32],.06,P2,T,14); rod([-.02,1.55,s*.32],[.16,2.08,s*.29],.035,LAMP,T,12); put(cy(.05,.05,.16,14),STEEL,.18,2.12,s*.29,T,HP); put(cy(.05,.05,.12,14),STEEL,-.3,.8,s*.36,T,HP); });
  put(cy(.07,.07,.8,18),STEEL,.31,2.66,0,T,HP); add(bx(.34,.3,.62,.03),P1,.32,2.72,0,T);
  cable([[-.4,.8,.12],[-.2,1.3,.1],[.05,1.9,.1],[.06,2.6,.1],[.2,3.0,.1]],.026,RUB,T,26); cable([[-.4,.8,-.1],[-.22,1.3,-.08],[.04,1.9,-.08],[.05,2.6,-.08],[.2,3.1,-.12]],.02,RUB,T,26);
  const AN=group(.62,3.22,0,T); AN.rotation.z=.11;
  // back structure: two box girders, vertical module beams, lattice bracing, hinges where the wings fold
  const AW=2.86, AH=1.42, CZ=row(-2.6,2.6,9,z=>z), RY=row(-1.26,1.26,7,y=>y), EZ=row(-2.6,2.6,13,z=>z);
  [-.62,.62].forEach(y=>add(bx(.12,.12,AW*2,.015),G,-.3,y,0,AN)); rod([-.3,-.5,0],[-.32,.55,0],.07,P1,AN,14); [[-.3,-.62],[-.3,.62]].forEach(([x,y])=>add(bx(.2,.2,.7,.02),P1,x,y,0,AN)); 
  SIDES.forEach(s=>{ rod([-.3,-.42,s*.14],[-.44,-.6,s*.2],.05,P1,AN,12); beam([-.3,-.56,s*.35],[-.42,.56,s*.35],.06,.05,P1,AN); });
  CZ.forEach(z=>{ add(bx(.12,AH*2,.1,.012),G,-.16,0,z,AN); fuse([-1.1,-.4,.4,1.1].map(y=>at(bx(.04,.2,.12),-.235,y,z)),P1,AN); });
  fuse(CZ.slice(0,-1).flatMap((z,i)=>{ const q=CZ[i+1], u=i%2?1:-1; return [rodAt(V(-.24,-.62*u,z),V(-.24,.62*u,q),.013,6),rodAt(V(-.2,1.38*u,z),V(-.2,.62*u,q),.011,6),rodAt(V(-.2,-1.38*u,z),V(-.2,-.62*u,q),.011,6)]; }),P2,AN);
  SIDES.forEach(s=>{ [-.62,.62].forEach(y=>{ put(cy(.045,.045,.22,14),STEEL,-.38,y,s*.98,AN); add(bx(.05,.17,.24,.008),P1,-.37,y,s*.98,AN); }); rod([-.42,.2,s*.42],[-.42,.52,s*1.4],.03,P2,AN,12); rod([-.42,.36,s*.9],[-.42,.52,s*1.4],.018,LAMP,AN,10); add(bx(.05,.08,.1),P2,-.4,.55,s*1.42,AN); add(bx(.18,.2,.06),P1,-.34,.2,s*.4,AN); });
  // seven rows of short Yagi dipoles: carrier tube, boom, reflector, driven bar, director, feed box
  RY.forEach((y,r)=>{ add(bx(.05,.05,AW*2),P1,-.08,y,0,AN);
    fuse(EZ.map(z=>at(bx(.4,.03,.03),.14,y,z)),EL,AN); fuse(EZ.map(z=>at(cy(.017,.017,.37,8),.12,y,z,HP)),EL,AN); fuse(EZ.map(z=>at(cy(.015,.015,.31,8),.32,y,z,HP)),EL,AN); fuse(EZ.map(z=>at(bx(.06,.06,.07),.0,y,z)),P2,AN); });
  add(bx(.04,.04,AW*2),G,-.12,AH,0,AN); add(bx(.04,.04,AW*2),G,-.12,-AH,0,AN); SIDES.forEach(s=>{ add(bx(.05,AH*2+.04,.05),G,-.1,0,s*AW,AN); add(bx(.012,.5,.16),TEAM,-.225,.05,s*(AW-.26),AN); SIDES.forEach(q=>cable([[-.24,q*1.25,s*2.5],[-.27,q*.7,s*2.2],[-.38,q*.52,s*1.4],[-.38,q*.3,s*.5],[-.36,q*.1,s*.1]],.012,RUB,AN,22)); });
  // positioning aerials along the top edge
  add(bx(.1,.06,1.0,.01),P1,-.14,AH+.04,0,AN); [-.42,0,.42].forEach(z=>put(lathe([[.07,0],[.07,.03],[.045,.06],[0,.068]],18),PALE,-.14,AH+.07,z,AN));
}});
