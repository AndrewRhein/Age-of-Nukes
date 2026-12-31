// 9K720 Iskander-M launcher: MZKT-7930 8x8 truck, long armoured box body, roof doors swung open, one missile on its rail.
// T: launcher base at the tail, origin on the turning axis at deck height. GN: missile, cradle and rail, origin at the erector hinge.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-iskander', nation:'Russia', name:'Iskander-M', role:'Ballistic missile launcher (MZKT-7930 8×8)', build(K){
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
  const G = paint(0x646d47), P1 = paint(0x5a6340), P2 = paint(0x4d5538), W = paint(0x4a5237), AMB = M(0x7a4d1c,{roughness:.4});
  const MIS = paint(0x6b6f58,{flatShading:false}), MIS2 = paint(0x585d48,{flatShading:false}), INN = paint(0x474e35), CHR = M(0x7c8079,{roughness:.4,metalness:.35});
  const HW = 1.5, DK = 1.7;

  // =====================================================================
  // CHASSIS: MZKT-7930, axles in two pairs, 1.5 m tyres
  // =====================================================================
  const AX=[4.55,2.35,-1.15,-3.35], WR=.75, WZ=1.21, WH=makeWheel({r:WR,w:.54,rim:.34,lugs:22,studs:14,wm:W,face:.12});
  SIDES.forEach(s=>{ add(bx(12.5,.32,.1,.012),P2,-.1,1.2,s*.48); add(bx(12.5,.02,.18),P2,-.1,1.365,s*.46); bolts(row(-6.1,5.9,34,x=>[x,1.2,s*.538]),'z',STEEL); });
  [5.9,3.45,.6,-.2,-2.25,-4.6,-6.2].forEach(x=>add(bx(.14,.26,.9),P2,x,1.18,0));
  const guard=(()=>{ const R=.87, t=.014, p=[]; for(let i=0;i<=18;i++){ const a=.16+(PI-.32)*i/18; p.push(new THREE.Vector2(Math.cos(a)*R,Math.sin(a)*R)); } for(let i=18;i>=0;i--){ const a=.16+(PI-.32)*i/18; p.push(new THREE.Vector2(Math.cos(a)*(R-t),Math.sin(a)*(R-t))); } const g=new THREE.ExtrudeGeometry(new THREE.Shape(p),{depth:.6,bevelEnabled:false}); g.translate(0,0,-.3); return g; })();
  AX.forEach((x,i)=>{
    SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.15,.18,.24,18),W,x,WR,s*.84,undefined,HP);
      [-.22,.22].forEach(k=>{ rod([x+k,WR-.12,s*.88],[x+k*1.5,.82,s*.38],.04,P2,undefined,10); rod([x+k,WR+.18,s*.88],[x+k*1.5,1.05,s*.44],.034,P2,undefined,10); });
      put(cy(.055,.055,.46,14),STEEL,x+.27,1.08,s*.72,undefined,s*.3); add(guard,P2,x,WR,s*1.19); add(guard,DARK,x,WR+.004,s*1.215).scale.set(1.004,1.004,.08); });
    put(cy(.085,.085,1.6,14),W,x,WR,0,undefined,HP); add(bx(.56,.42,.54,.05),W,x,.88,0);
  });
  [[4.25,2.65],[2.05,-.85],[-1.45,-3.05]].forEach(([p,q])=>rod([p,.9,.06],[q,.9,.06],.06,STEEL,undefined,14)); add(bx(.8,.46,.66,.05),W,.6,.94,.04);
  SIDES.forEach(s=>[AX[1]-.9,AX[3]-.9].forEach(x=>add(bx(.012,.42,.54),RUB,x,.88,s*1.19)));

  // =====================================================================
  // CAB: full width, flat front, tall split screen, two doors a side
  // =====================================================================
  loft([[1.6,3.72,6.3,1.47,.06],[1.68,3.7,6.34,1.5,.08],[2.14,3.7,6.36,1.5,.09],[2.92,3.7,6.14,1.42,.1],[3.03,3.76,6.04,1.36,.12],[3.075,3.95,5.86,1.2,.14]],G);
  loft([[.86,5.46,6.32,1.42,.08],[.94,5.46,6.38,1.48,.09],[1.62,5.46,6.38,1.5,.09]],G); add(bx(1.7,.5,1.7),P2,4.6,1.42,0);
  const FA=Math.atan(.22/.78), WS=group(6.255,2.53,0); WS.rotation.z=FA;
  { const o=(w,h,r)=>{ const p=[]; [[w-r,h-r,0],[-w+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]].forEach(([cx,cy2,q])=>{ for(let i=0;i<=4;i++){ const a=(q+i/4)*HP; p.push([cx+r*Math.cos(a),cy2+r*Math.sin(a)]); } }); return p; };
    SIDES.forEach(s=>{ slab(o(.645,.37,.07),.012,.004,.0,s*.68,RUB,WS); slab(o(.605,.33,.05),.01,.014,.0,s*.68,GLASS,WS); put(cy(.018,.022,.03,10),DARK,.025,-.4,s*.42,WS,0,0,HP); rod([.035,-.39,s*.42],[.03,.05,s*.7],.007,DARK,WS); rod([.03,-.2,s*.54],[.03,.26,s*.85],.006,RUB,WS); }); }
  put(bx(.26,.014,2.6),P2,6.2,2.97,0,undefined,0,0,-.3); row(-1.2,1.2,5,z=>add(bx(.18,.02,.025),P2,6.13,2.96,z));
  // nose: slatted intake, washer flap, square lamp bezels, deep bumper
  add(bx(.012,.4,1.5),GAP,6.378,1.62,0); fuse(row(-.16,.16,6,k=>at(bx(.024,.03,1.48),6.392,1.62+k,0)),P1); fuse([at(bx(.03,.036,1.58),6.39,1.83,0),at(bx(.03,.036,1.58),6.39,1.41,0),...[-.78,0,.78].map(z=>at(bx(.03,.45,.036),6.39,1.62,z))],P1); [-.5,.5].forEach(z=>grab([6.37,1.97,z-.16],[6.37,1.97,z+.16],[.05,0,0],STEEL));
  add(bx(.24,.36,2.9,.04),P1,6.38,1.02,0); add(bx(.012,.012,2.8),GAP,6.503,1.1,0); add(bx(.012,.1,.5),PALE,6.505,1.0,0);
  SIDES.forEach(s=>{ add(bx(.04,.26,.5,.012),P2,6.38,1.42,s*1.12); add(bx(.012,.2,.44),GAP,6.402,1.42,s*1.12); [1.02,1.22].forEach(z=>put(lathe([[0,-.03],[.076,-.02],[.082,.012],[.07,.02],[0,.026]],20),LAMP,6.408,1.42,s*z,undefined,0,0,-HP));
    fuse([1.35,1.49].map(y=>rodAt(V(6.45,y,s*.9),V(6.45,y,s*1.34),.007,6)).concat([.9,1.12,1.34].map(z=>rodAt(V(6.45,1.32,s*z),V(6.45,1.52,s*z),.007,6)),[.9,1.34].map(z=>at(bx(.06,.02,.02),6.42,1.42,s*z))),STEEL);
    add(bx(.014,.07,.14),AMB,6.504,1.1,s*1.3); add(bx(.012,.05,.08),AMB,6.17,2.86,s*1.2); hook(6.52,.9,s*.62,1,P2);
    // doors, framed side glass, mirrors, steps
    const U=group(0,2.14,s*1.5); U.rotation.x=-s*Math.atan(.08/.78);
    fuse([at(bx(.012,.5,.008),6.16,1.88,s*1.502),at(bx(.012,.5,.008),5.02,1.88,s*1.502),at(bx(.012,.5,.008),3.86,1.88,s*1.502),at(bx(2.3,.012,.008),5.01,1.66,s*1.5)],GAP); fuse([at(bx(.012,.74,.008),5.02,.37,s*.001),at(bx(.012,.74,.008),3.86,.37,s*.001),at(bx(.012,.76,.008),6.06,.37,s*.001,0,0,.26),at(bx(2.06,.012,.008),4.9,.74,s*.001)],GAP,U);
    { const f=(g2,m,d)=>add(g2,m,0,0,s*d-.006,U), sh=p=>new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:.012,bevelEnabled:false});
      f(sh([[5.12,.1],[6.06,.1],[5.93,.66],[5.12,.66]]),RUB,.003); f(sh([[5.16,.14],[5.68,.14],[5.68,.62],[5.16,.62]]),GLASS,.009); f(sh([[5.72,.14],[6.01,.14],[5.9,.62],[5.72,.62]]),GLASS,.009);
      f(sh([[4.02,.1],[4.92,.1],[4.92,.66],[4.02,.66]]),RUB,.003); f(sh([[4.06,.14],[4.88,.14],[4.88,.62],[4.06,.62]]),GLASS,.009); }
    [5.2,4.04].forEach(x=>add(bx(.15,.035,.03,.008),DARK,x,2.04,s*1.512)); [6.18,5.04].forEach(x=>[1.76,2.05].forEach(y=>put(cy(.018,.018,.11,10),P1,x,y,s*1.505))); [4.93,3.78].forEach(x=>grab([x,1.74,s*1.5],[x,2.1,s*1.5],[0,0,s*.05],STEEL));
    add(bx(2.6,.05,.012),TEAM,5.02,1.74,s*1.502);
    rod([6.12,2.84,s*1.4],[6.32,2.9,s*1.66],.013,DARK); rod([6.3,2.12,s*1.48],[6.34,2.14,s*1.66],.013,DARK); rod([6.33,2.14,s*1.66],[6.32,2.9,s*1.66],.013,DARK); add(bx(.07,.42,.21,.025),DARK,6.32,2.62,s*1.66); add(bx(.006,.38,.18),GLASS,6.282,2.62,s*1.66); add(bx(.07,.16,.19,.02),DARK,6.33,2.28,s*1.66);
    [.62,.9].forEach(y=>add(bx(.42,.02,.24),STEEL,5.72,y,s*1.34)); [5.54,5.9].forEach(x=>add(bx(.03,.5,.02),STEEL,x,.84,s*1.36)); });
  // cab roof: hatches, air conditioner, recognition panel, lamps, aerials
  hatch(5.3,3.07,.72,.27,G); hatch(4.25,3.07,.72,.27,G); add(bx(.62,.014,.7),TEAM,5.25,3.082,-.45); { const g=group(4.3,3.07,-.5); add(bx(.78,.2,1.0,.03),G,0,.09,0,g); grille(0,.19,0,.56,.8,8,P1,g); }
  [-.4,0,.4].forEach(z=>add(bx(.07,.04,.1,.01),AMB,5.84,3.08,z)); SIDES.forEach(s=>add(bx(.07,.04,.1,.01),AMB,5.86,3.06,s*1.1)); whip(3.92,3.04,1.18,1.7); whip(3.92,3.04,-1.18,1.3);

  // =====================================================================
  // ENGINE BAY
  // =====================================================================
  loft([[1.62,2.16,3.68,HW-.04,.05],[2.66,2.16,3.68,HW-.04,.05],[2.74,2.24,3.62,HW-.12,.06]],G); add(bx(1.6,.3,1.3),P2,2.95,1.46,0);
  grille(3.0,2.74,.1,.9,1.7,13,P1); SIDES.forEach(s=>{ const z=s*(HW-.04); louvre(3.05,2.16,z,1.0,.74,11,s,P1); door(2.36,2.16,z,.28,.74,s,G,undefined,0); fuse([at(bx(1.4,.024,.012),2.92,2.62,z+s*.004)],P1); });
  put(cy(.1,.1,.5,18),SOOT,2.42,2.86,-1.1); put(cy(.12,.12,.34,18),P1,2.42,2.84,-1.1); put(cy(.15,.15,.24,20),P2,2.42,2.86,1.08); put(lathe([[.15,0],[.2,.02],[.2,.13],[.16,.18],[0,.2]],22),P2,2.42,2.97,1.08);

  // =====================================================================
  // LAUNCHER BODY: long armoured box, high walls, fixed front hood
  // =====================================================================
  const X1=2.1, X0=-6.45, WT=2.3, L=X1-X0, MX=(X0+X1)/2;
  loft([[1.5,X0,X1,HW,.04],[DK,X0,X1,HW,.04]],G); add(bx(L-.3,.16,1.2),P2,MX,1.44,0);
  SIDES.forEach(s=>{ const z=s*HW; add(bx(L,WT-DK+.02,.07,.01),G,MX,(DK+WT)/2,s*(HW-.035)); add(bx(L,.05,.12,.01),P1,MX,WT,s*(HW-.05));
    fuse(row(X0+.12,X1-.12,13,x=>at(bx(.06,WT-DK-.06,.03),x,(DK+WT)/2,z+s*.006)),P1); fuse([at(bx(L-.1,.024,.02),MX,2.06,z+s*.004)],P1); bolts(row(X0+.1,X1-.1,46,x=>[x,1.62,z+s*.004]),'z',STEEL,undefined,.011);
    add(bx(L-.1,.055,.012),TEAM,MX,1.75,z+s*.016); fuse(row(X0+.2,X1-1.0,16,x=>at(bx(.03,WT-DK-.04,.03),x,(DK+WT)/2,s*(HW-.08))),INN);
    [1.7,-.3,-2.4,-5.0].forEach(x=>add(bx(.07,.035,.014),AMB,x,1.54,z+s*.006)); });
  add(bx(L-.2,.012,2.7),DARK,MX,DK+.008,0); fuse(row(X0+.5,X1-1.1,9,x=>at(bx(.08,.04,2.7),x,DK+.03,0)),INN);
  // fixed hood ahead of the missile's nose, folded like the doors
  const RP=[[0,0],[.16,.42],[.56,.66],[1.44,.74]], hood=[...RP.map(([w,h])=>[-(HW-.02)+w,WT+h]),...RP.slice().reverse().map(([w,h])=>[(HW-.02)-w,WT+h]),[HW-.02,DK],[-HW+.02,DK]];
  slab(hood,.42,X1-.44,0,0,G); slab(hood.map(([z,y])=>[z*1.004,y+.012]),.06,X1-.5,0,0,P1); slab(hood.map(([z,y])=>[z*.86,DK+(y-DK)*.88]),.02,X1-.515,0,0,GAP); cloth(.34,.9,TEAM,X1-.24,WT+.755,0,undefined,0,.001);
  put(cy(.13,.14,.05,20),P1,X1-.22,WT+.7,.85); put(lathe([[.11,0],[.11,.05],[.08,.1],[0,.115]],20),PALE,X1-.22,WT+.72,.85);
  // roof doors: four leaves a side, hinged on the wall tops and swung outward, ribs and rams showing
  const DX=row(X0+.12,X1-.52,5,x=>x), TH=1.66;
  SIDES.forEach(s=>{ for(let i=0;i<4;i++){ const a=DX[i]+.015, b=DX[i+1]-.015, w=b-a, c=(a+b)/2, D=group(0,WT+.03,s*(HW-.02)); D.rotation.x=s*TH;
      const t=.045, sh=[...RP,...RP.slice().reverse().map(([u,v])=>[u+(v>.7?0:.03),v-t])].map(([u,v])=>[-s*u,v]); slab(s>0?sh:sh.slice().reverse(),w,a,0,0,G,D);
      fuse(row(a+.1,b-.1,5,x=>[at(bx(.05,.05,.9),x,.645,-s*1.0,s*-.09)]).flat(),INN,D); fuse(row(a+.1,b-.1,5,x=>[at(bx(.05,.05,.44),x,.49,-s*.37,s*.54)]).flat(),INN,D); add(bx(w-.06,.06,.05),INN,c,.67,-s*1.38,D); add(bx(w-.06,.05,.05),INN,c,.575,-s*.6,D);
      fuse(row(a+.3,b-.3,2,x=>[at(bx(.3,.03,.03),x,.76,-s*1.1),at(bx(.1,.06,.06),x,.77,-s*1.4)]).flat(),STEEL,D); fuse([at(bx(w-.2,.012,.03),c,.742,-s*1.2,s*.09),at(bx(w-.2,.012,.03),c,.7,-s*.75,s*.09)],P1,D);
      fuse([a+.25,c,b-.25].map(x=>at(cy(.04,.04,.22,12),x,WT+.03,s*(HW-.005),0,0,HP)),STEEL);
      [a+.45,b-.45].forEach(x=>{ rod([x,1.95,s*(HW-.12)],[x,2.42,s*(HW+.08)],.04,P1,undefined,12); rod([x,2.42,s*(HW+.08)],[x,2.82,s*(HW+.26)],.024,CHR,undefined,10); add(bx(.12,.12,.1,.01),P2,x,1.95,s*(HW-.12)); add(bx(.12,.1,.1,.01),P2,x,2.83,s*(HW+.27)); }); } });

  // =====================================================================
  // UNDER THE BODY: tanks, lockers, generator, levelling jacks, tail
  // =====================================================================
  SIDES.forEach(s=>{ const jack=x=>{ add(bx(.3,.24,.6,.02),P2,x,1.38,s*1.1); put(cy(.12,.12,.8,20),P1,x,1.12,s*1.3); put(cy(.135,.135,.05,20),P2,x,.74,s*1.3); put(cy(.075,.075,.16,16),CHR,x,.66,s*1.3); put(lathe([[0,0],[.25,0],[.25,.03],[.09,.08],[0,.08]],24),P2,x,.5,s*1.3); cable([[x+.12,1.4,s*1.28],[x+.2,1.1,s*1.36],[x+.13,.84,s*1.34]],.012,RUB,undefined,12); };
    jack(-.0+.05); jack(-5.95);
    if(s<0){ add(bx(1.0,.6,.62,.1),P1,.92,1.12,s*1.14); [.6,1.24].forEach(x=>fuse([at(bx(.05,.61,.012),x,1.12,s*1.454),at(bx(.05,.012,.6),x,1.424,s*1.14)],STEEL)); put(cy(.055,.06,.05,18),STEEL,1.1,1.44,s*1.3); [.62,1.22].forEach(x=>add(bx(.06,.1,.5),P2,x,1.46,s*.95)); }
    else { add(bx(1.05,.66,.6,.02),G,.92,1.16,s*1.16); [.66,1.18].forEach(x=>door(x,1.16,s*1.46,.48,.56,s,G)); }
    add(bx(1.32,.72,.6,.02),G,-5.05,1.14,s*1.16); if(s<0){ [-4.72,-5.38].forEach(x=>door(x,1.14,s*1.46,.6,.6,s,G)); } else { louvre(-4.72,1.14,s*1.46,.54,.56,8,s,P1); door(-5.38,1.14,s*1.46,.6,.6,s,G,undefined,1); }
    hookT(s); });
  function hookT(s){ add(bx(.05,.13,.44,.01),DARK,X0-.03,1.18,s*1.12); [[-.14,TAIL],[-.02,AMB],[.1,TAIL]].forEach(([k,m])=>add(bx(.012,.09,.1),m,X0-.058,1.18,s*1.12+k)); hook(X0-.02,1.0,s*.5,-1,P2); add(bx(.012,.05,.12),TAIL,X0-.03,2.2,s*1.34); }
  add(bx(.18,.3,2.7,.02),P2,X0+.05,1.2,0); add(bx(.06,WT-DK,2.9,.01),G,X0+.03,(DK+WT)/2,0); fuse([-.9,-.3,.3,.9].map(z=>at(bx(.03,WT-DK-.06,.06),X0-.004,2.0,z)).concat([at(bx(.03,.04,2.7),X0-.004,2.0,0)]),P1);
  fuse([-.17,.17].map(k=>rodAt(V(X0-.07,.72,.85+k),V(X0-.07,2.2,.85+k),.014,8)).concat(row(.8,2.1,6,y=>rodAt(V(X0-.07,y,.68),V(X0-.07,y,1.02),.013,8)),[-.17,.17].flatMap(k=>[1.3,2.15].map(y=>rodAt(V(X0-.07,y,.85+k),V(X0+.02,y,.85+k),.012,8)))),STEEL);
  // tools and tow rope on the left wall
  { const z=-(HW+.05); rod([-3.2,2.17,z],[-2.0,2.17,z],.017,WOOD); add(bx(.24,.17,.014),STEEL,-1.9,2.17,z); rod([-3.3,1.93,z],[-1.9,1.93,z],.014,STEEL); [-2.9,-2.2].forEach(x=>add(bx(.035,.34,.05),STEEL,x,2.05,z+.015)); }
  cable([[-4.6,2.16,HW+.05],[-3.8,1.94,HW+.055],[-2.6,1.93,HW+.055],[-1.8,2.16,HW+.05]],.017,ROPE); [-4.4,-3.2,-2.0].forEach(x=>add(bx(.035,.3,.06),STEEL,x,2.04,HW+.03));

  // =====================================================================
  // LAUNCHER: base at the tail, erector rail and one 9M723 missile, 7.3 m
  // =====================================================================
  const T=group(-5.55,DK,0); T.userData.part='T';
  put(cy(.74,.78,.07,36),P1,0,.05,0,T); put(cy(.68,.68,.05,36),STEEL,0,.1,0,T); bolts(Array.from({length:22},(_,i)=>[Math.cos(i*PI/11)*.715,.09,Math.sin(i*PI/11)*.715]),'y',STEEL,T,.013);
  SIDES.forEach(s=>{ extrude([[-.62,.1],[.34,.1],[-.12,.68],[-.5,.68]],.09,P1,s*.52,T,.012); put(cy(.13,.13,.05,20),STEEL,-.3,.5,s*.585,T,HP); add(bx(.7,.04,.16),P1,-.15,.13,s*.57,T); });
  const GN=group(-.3,.5,0,T); GN.userData.part='GN';
  put(cy(.08,.08,1.2,18),STEEL,0,0,0,GN,HP); const MY=.62, R0=.46;                            // missile axis above the hinge
  extrude([[-.18,-.1],[.4,-.16],[4.7,-.08],[5.1,.02],[5.1,.1],[-.18,.1]],.34,G,0,GN,.015); SIDES.forEach(s=>{ add(bx(5.2,.05,.06,.01),P1,2.45,.1,s*.22,GN); fuse(row(.3,4.7,9,x=>at(bx(.05,.18,.03),x,0,s*.18)),P1,GN); cable([[.1,.02,s*.24],[1.2,.05,s*.21],[3.2,.05,s*.21],[4.8,.06,s*.2]],.014,RUB,GN,20); });
  [.5,2.5,4.55].forEach(x=>{ add(bx(.16,.14,.7,.012),P1,x,.12,0,GN); SIDES.forEach(s=>{ beam([x,.12,s*.32],[x,.5,s*.5],.16,.07,P1,GN); add(bx(.18,.16,.08,.01),STEEL,x,.56,s*.5,GN); }); put(tor(R0+.012,.014,6,28),STEEL,x,MY,0,GN,0,HP); });
  const B0=.16;
  put(lathe([[0,0],[.3,0],[.36,.03],[R0-.02,.05],[R0,.1],[R0,4.2]],36),MIS,B0,MY,0,GN,0,0,-HP); put(lathe(Array.from({length:15},(_,i)=>{ const t=i/14; return [Math.max(.004,R0*Math.pow(1-t,.62)*(1-.06*Math.sin(t*PI))),4.2+3.1*t]; }),36),MIS2,B0,MY,0,GN,0,0,-HP);
  put(cy(.2,.27,.16,24),SOOT,B0-.05,MY,0,GN,0,0,HP); put(cy(.22,.22,.01,24),GAP,B0-.135,MY,0,GN,0,0,HP);
  [.62,1.6,3.3,4.2,5.2].forEach(x=>{ const t=(x-4.2)/3.1, r=x<=4.2?R0:R0*Math.pow(1-t,.62)*(1-.06*Math.sin(t*PI)); put(tor(r+.001,.006,5,36),GAP,B0+x,MY,0,GN,0,HP); });
  // cable ducts, four swept tail fins, inspection covers, seams
  [PI*.25,-PI*.25].forEach(a=>{ const g=group(B0,MY,0,GN); g.rotation.x=a; add(bx(3.4,.04,.1,.012),MIS2,2.4,R0+.012,0,g); });
  [0,1,2,3].forEach(i=>{ const g=group(B0+.1,MY,0,GN); g.rotation.x=PI/4+i*HP; const f=new THREE.ExtrudeGeometry(new THREE.Shape([[0,R0-.03],[.52,R0-.03],[.2,R0+.27],[.0,R0+.27]].map(p=>new THREE.Vector2(...p))),{depth:.03,bevelEnabled:false}); f.translate(0,0,-.015); add(f,MIS2,0,0,0,g); });
  bolts(Array.from({length:20},(_,i)=>[B0+.66,MY+Math.cos(i*PI/10)*(R0+.003),Math.sin(i*PI/10)*(R0+.003)]),'x',STEEL,GN,.012);
  // lifting lugs, umbilical socket and stowage rings along the missile
  [1.1,2.9,3.9].forEach(x=>[-.5,.5].forEach(a=>{ const g=group(B0+x,MY,0,GN); g.rotation.x=a; add(bx(.09,.03,.05,.006),STEEL,0,R0+.01,0,g); put(tor(.025,.007,5,12),STEEL,0,R0+.035,0,g); })); put(cy(.06,.06,.03,14),STEEL,B0+.95,MY,R0,GN,HP); put(cy(.06,.06,.03,14),STEEL,B0+.95,MY,-R0,GN,HP);
  // deck fittings: tie-down eyes, cable trays, junction boxes along the walls
  SIDES.forEach(s=>{ row(-5.8,1.0,7,x=>eye(x,DK+.0,s*1.12)); add(bx(6.2,.07,.12),INN,-2.2,DK+.05,s*1.3); [-4.4,-2.6,-.8,.6].forEach(x=>{ add(bx(.34,.26,.14,.015),P1,x,DK+.3,s*1.34); cable([[x,DK+.2,s*1.3],[x+.1,DK+.08,s*1.1],[x+.3,DK+.05,s*.6]],.014,RUB,undefined,12); }); });
  // erector rams lying along the bed on both sides of the rail
  SIDES.forEach(s=>{ rod([-3.2,DK+.18,s*.75],[-4.6,DK+.28,s*.72],.1,P1,undefined,16); rod([-4.6,DK+.28,s*.72],[-5.4,DK+.34,s*.7],.055,CHR,undefined,14); add(bx(.26,.24,.24,.02),P2,-3.15,DK+.14,s*.75); add(bx(.2,.2,.2,.02),P2,-5.42,DK+.32,s*.7); });
  [-.6,1.1].forEach(x=>{ add(bx(.1,.34,.9,.01),P1,x,DK+.18,0); add(bx(.12,.03,.6),RUB,x,DK+.36,0); });
}});
