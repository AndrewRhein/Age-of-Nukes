// Type 73 heavy truck (JGSDF, Isuzu SKW): 7.15 m six-wheel-drive cab-over with a canvas-topped cab, twin rear tyres and a dropside bed under a square canvas tilt.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type73-truck', nation:'Japan', name:'Type 73 Heavy Truck', role:'Transport truck — Isuzu 6×6, canvas cab top and cargo tilt', build(K){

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
  // ---------- materials shared by every part ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x47433b, {roughness:.68, metalness:.3}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);

  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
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
  // ---------- armour tile laid on any sloped facet. q = 4 corners (low-left, low-right, high-right, high-left), u/v = share of the facet covered ----------
  const G=paint(0x596042), P1=paint(0x50573c), W=paint(0x50573c,{flatShading:false}), BAG=paint(0x565640,{roughness:.95}), NET=paint(0x434a33,{roughness:.98}), AMB=M(0x7a4d1c,{roughness:.4});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }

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
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm,ctis:c.ctis};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; wheelParts(W,o); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});

  function wheelParts(W,o){ const p=(a,m)=>add(a,m,0,0,0,o); p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); if(W.ctis){ p(W.hose,RUB); p(W.valve,STEEL); } }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  function tools2(g,x,y,z){ rod([x-.3,y+.03,z-.2],[x+.3,y+.03,z-.2],.016,WOOD,g); add(bx(.05,.03,.17),STEEL,x+.26,y+.035,z-.2,g); rod([x-.32,y+.028,z],[x+.32,y+.028,z],.013,STEEL,g); [-.2,.12].forEach(k=>add(bx(.03,.035,.3),STEEL,x+k,y+.02,z-.1,g)); }
  // frame on a wall: x along it, y up, z out of it
  const face=(x,y,z,ry,rx=0,par)=>{ const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(rx,ry,0); return g; };
  const outward = sd => sd>0 ? 0 : PI;
  // flush access door on a face frame: shadow gap, leaf, pressed ribs, hinges, lever
  function door(g,w,h,mat,x=0,y=0){
    add(bx(w+.03,h+.03,.012),GAP,x,y,.004,g); add(bx(w,h,.03,.01),mat,x,y,.016,g);
    fuse([at(bx(w*.8,.022,.012),x,y+h*.36,.034),at(bx(w*.8,.022,.012),x,y-h*.36,.034),at(bx(.022,h*.72,.012),x-w*.4,y,.034),at(bx(.022,h*.72,.012),x+w*.4,y,.034)],mat,g);
    fuse([-.3,.3].map(k=>at(cy(.019,.019,.12,10),x+w/2+.012,y+k*h,.03)),STEEL,g);
    fuse([at(cy(.026,.026,.05,12),x-w*.31,y,.045,HP),at(bx(.022,.15,.016),x-w*.31,y-.05,.07)],STEEL,g);
    bolts(row(-h*.42,h*.42,5,k=>[x+w*.46,y+k,.032]),'z',STEEL,g,.009);
  }
  // stowage locker standing off a face frame, lid overlapping the front, two hasps
  function locker(g,w,h,d,mat,x=0,y=0){
    add(bx(w,h-.02,d,.016),mat,x,y-.01,d/2,g); add(bx(w+.016,.05,d+.016,.01),mat,x,y+h/2-.022,d/2,g);
    fuse([-.3,.3].map(k=>at(bx(.03,.08,.014),x+k*w,y+h/2-.07,d+.012)),STEEL,g);
    fuse([at(bx(w*.84,.013,.008),x,y-h*.05,d+.003),at(bx(w*.84,.013,.008),x,y-h*.28,d+.003)],mat,g);
  }
  // one driven axle: tube, differential, drums, brake chambers with hoses
  function axle(x,R,wz,FZ,FY){ put(cy(.075,.075,wz*1.64,16),BLK,x,R,0,undefined,HP); put(lathe([[0,-.2],[.1,-.18],[.19,-.08],[.2,.0],[.19,.08],[.1,.18],[0,.2]],24),BLK,x,R,.1,undefined,0,0,HP); put(cy(.17,.17,.05,24),STEEL,x,R,.1,undefined,HP);
    SIDES.forEach(sd=>{ put(cy(.15,.17,.12,20),BLK,x,R,sd*(wz-.24),undefined,HP); put(cy(.075,.075,.1,18),BLK,x+.2,R+.12,sd*(wz-.42),undefined,0,0,HP); rod([x+.2,R+.02,sd*(wz-.42)],[x,R,sd*(wz-.4)],.018,STEEL); cable([[x+.24,R+.14,sd*(wz-.42)],[x+.32,R+.26,sd*(FZ+.08)],[x+.3,FY-.04,sd*(FZ+.01)]],.009,RUB,undefined,14); }); }
  // lamp cluster on the tail
  function tail(x,y,z){ add(bx(.06,.12,.36,.01),BLK,x,y,z); [TAIL,AMB,LAMP].forEach((m,i)=>add(bx(.012,.08,.09),m,x-.033,y,z-.11+i*.11)); }
  // jerrycan standing on a rack
  function can(x,y,z,mat,ry=0,par){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.44,.15,.03),mat,0,.22,0,g); fuse([-.09,0,.09].map(k=>at(cy(.01,.01,.09,8),k,.465,0,HP)),mat,g); put(cy(.026,.026,.05,12),STEEL,-.12,.455,0,g); add(bx(.35,.02,.16),STEEL,0,.24,0,g); }
  const BLK = paint(0x2f312a), ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>a+(b-a)*t;
  // =====================================================================
  // CHASSIS: channel frame, three driven axles, leaf springs, single front and twin rear tyres
  // =====================================================================
  const R=.535, AX=[2.42,-1.02,-2.34], WZ=1.0, FY=.88, FZ=.42;
  SIDES.forEach(sd=>{ add(bx(6.8,.22,.012),BLK,-.06,FY,sd*FZ); [-.105,.105].forEach(k=>add(bx(6.8,.012,.08),BLK,-.06,FY+k,sd*(FZ-.035))); bolts(row(-3.3,3.2,34,x=>[x,FY+(Math.round(x*7)%2?.05:-.05),sd*(FZ+.008)]),'z',STEEL,undefined,.01); });
  [3.2,1.85,.8,-.2,-1.68,-2.8,-3.35].forEach(x=>add(bx(.09,.18,.82,.012),BLK,x,FY,0));
  const WF=makeWheel({r:R,w:.29,rim:.262,lugs:20,skew:.5,studs:10,face:.07,wm:W}), WR=makeWheel({r:R,w:.27,rim:.262,lugs:20,skew:.5,studs:10,face:-.035,wm:W});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>{ if(!i) placeWheel(WF,x,sd*WZ,sd,undefined,0,(sd>0?1:0)*HP); else { placeWheel(WR,x,sd*1.06,sd,undefined,0,(i+(sd>0?1:0))*HP); placeWheel(WR,x,sd*.745,-sd,undefined,0,i*HP); put(cy(.12,.12,.1,20),W,x,R,sd*1.125,undefined,HP); put(cy(.09,.105,.05,20),W,x,R,sd*1.19,undefined,HP); bolts(Array.from({length:8},(_,k)=>[x+Math.cos(k*PI/4)*.075,R+Math.sin(k*PI/4)*.075,sd*1.218]),'z',STEEL,undefined,.01); } }); axle(x,R,i?.9:WZ,FZ,FY); });
  SIDES.forEach(sd=>{ for(let i=0;i<7;i++){ add(bx(1.4-i*.16,.013,.08),STEEL,2.42,.7-i*.0145,sd*.5); add(bx(1.4-i*.16,.014,.09),STEEL,-1.68,.78-i*.0155,sd*.52); }
    [1.75,3.09].forEach(x=>add(bx(.07,.18,.08,.01),BLK,x,.77,sd*.5)); add(bx(.12,.18,.12,.01),BLK,2.42,.63,sd*.5); put(cy(.09,.09,.2,20),BLK,-1.68,.73,sd*.52,undefined,HP); add(bx(.22,.2,.1,.012),BLK,-1.68,.84,sd*.47); [-1.02,-2.34].forEach(x=>{ add(bx(.16,.13,.12,.01),BLK,x,.65,sd*.52); rod([-1.68,.63,sd*.48],[x,.47,sd*.4],.028,BLK,undefined,12); }); rod([2.54,.6,sd*.62],[2.72,1.0,sd*.5],.032,BLK,undefined,14); });
  rod([2.2,.56,.1],[1.0,.72,.1],.04,BLK,undefined,14); rod([.4,.7,.1],[-.85,.56,.1],.045,BLK,undefined,14); rod([-1.2,.55,.1],[-2.15,.55,.1],.045,BLK,undefined,14); add(bx(.6,.34,.44,.03),BLK,.7,.74,.08); add(bx(1.3,.44,.6,.05),BLK,2.5,.98,0);

  // =====================================================================
  // CAB: upright flat front, steel body to the sill, two-pane screen frame, canvas top and back over bows
  // =====================================================================
  const CF=3.4, CB=1.86, CS=1.86, CR=2.46, HW=1.2, sl=.1, sw=.035, DB=1.16, AR=.68;
  { const a0=PI-Math.asin((DB-R)/AR), a1=Math.asin((.93-R)/AR), arc=row(0,1,20,t=>[AX[0]+Math.cos(mix(a0,a1,t))*AR,R+Math.sin(mix(a0,a1,t))*AR]);
    extrude([[CB,DB],...arc,[3.34,.93],[CF,.98],[CF+.015,1.5],[CF,CS],[CB,CS]].reverse(),HW*2,G,0,undefined,.026);
    SIDES.forEach(sd=>{ cable(arc.map(([x,y])=>[AX[0]+(x-AX[0])*.99,R+(y-R)*.99,sd*(HW+.002)]),.017,RUB,undefined,30);
      extrude([[1.7,.76],[1.74,.98],[1.92,1.16],[2.02,1.2],[2.02,1.17],[1.94,1.13],[1.77,.96],[1.73,.76]],.4,DARK,sd*.98,undefined,0); put(bx(.018,.28,.38),RUB,1.715,.64,sd*.98); }); }
  // glass box, screen frame and door window frames
  frustum(ring([[CF-.04,HW-.04],[CB+.06,HW-.04]]),ring([[CF-.04-sl,HW-.04-sw],[CB+.09,HW-.04-sw]]),CS-.01,CR,GLASS);
  const cl=SIDES.map(sd=>sd), Z0=HW-.035, Z1=Z0-sw;
  SIDES.forEach(sd=>{ const z0=sd*Z0, z1=sd*Z1; beam([CF-.025,CS,z0],[CF-.025-sl,CR,z1],.075,.075,G); beam([2.3,CS,z0],[2.32,CR,z1],.07,.05,G); beam([3.24,CS+.02,sd*(Z0+.003)],[3.15,CR-.03,sd*(Z1+.003)],.045,.04,G); beam([2.3,CR-.03,z1],[CF-sl-.02,CR-.03,z1],.055,.05,G); beam([CB+.03,CS+.02,z0],[CF-.03,CS+.02,z0],.06,.05,G); beam([2.78,CS+.03,sd*(Z0+.004)],[2.78,CR-.04,sd*(Z1+.004)],.024,.026,RUB);
    beam([2.36,CS+.055,sd*(Z0+.006)],[3.2,CS+.055,sd*(Z0+.006)],.018,.018,RUB); });
  { const g=group(CF-.03,CS+.02,0); g.rotation.z=Math.atan(sl/(CR-CS)); [-1,1].forEach(s=>{ const z=s*.565; fuse([at(bx(.05,.06,1.1),0,.03,z),at(bx(.05,.06,1.1),0,.56,z),at(bx(.05,.56,.05),0,.3,z+.53),at(bx(.05,.56,.05),0,.3,z-.53)],G,g); fuse([at(bx(.018,.02,1.0),.02,.068,z),at(bx(.018,.02,1.0),.02,.522,z),at(bx(.018,.46,.02),.02,.295,z+.5),at(bx(.018,.46,.02),.02,.295,z-.5)],RUB,g);
      put(cy(.017,.017,.03,10),DARK,.03,.575,z,g,0,0,HP); rod([.036,.575,z],[.034,.33,z+s*.14],.006,DARK,g,6); rod([.034,.44,z-s*.05],[.034,.14,z+s*.22],.007,RUB,g,6); [-.4,.4].forEach(k=>add(bx(.03,.05,.07),STEEL,.01,-.0,z+k,g)); }); add(bx(.06,.58,.04),G,0,.3,0,g); }
  // canvas top: tensioned skin over bows, softly rounded edges, straps down to the body
  const TOP=paint(0x575a40,{roughness:.98,flatShading:false}), TOP2=paint(0x4d503a,{roughness:.98,flatShading:false});
  { const lay=[[CR-.05,CB-.0,CF-sl+.05,1.165,.07],[CR+.05,CB+.01,CF-sl+.055,1.16,.09],[CR+.115,CB+.05,CF-sl-.02,1.1,.14],[CR+.145,CB+.15,CF-sl-.15,.96,.18],[CR+.158,CB+.32,CF-sl-.36,.72,.2]];
    const rr=([,x0,x1,w,k])=>{ const o=[]; [[x1,1],[x0,1],[x0,-1],[x1,-1]].forEach(([x,q],j)=>{ const p=x===x1?1:-1; for(let i=0;i<=4;i++){ const t=(j*90+i*22.5)*PI/180; o.push([x-p*k+Math.cos(t)*k,q*(w-k)+Math.sin(t)*k]); } }); return o; };
    lay.slice(1).forEach((l,i)=>frustum(rr(lay[i]),rr(l),lay[i][0],l[0],TOP));
    // back curtain and rear quarters, with a small window
    extrude([[CB-.01,CS-.04],[CB+.46,CS-.04],[CB+.475,CR],[CB+.0,CR]],.012,TOP,1.166,undefined,0); extrude([[CB-.01,CS-.04],[CB+.46,CS-.04],[CB+.475,CR],[CB+.0,CR]],.012,TOP,-1.166,undefined,0); add(bx(.016,CR-CS+.06,2.34),TOP,CB-.002,(CR+CS)/2-.01,0); add(bx(.016,.3,.72),TOP2,CB-.012,2.2,0); add(bx(.012,.22,.62),GLASS,CB-.02,2.2,0);
    SIDES.forEach(sd=>{ fuse([.1,.38].map(k=>at(bx(.03,.62,.01),CB+k,2.15,sd*1.175)),TOP2); fuse([.1,.38].map(k=>at(bx(.05,.04,.014),CB+k,1.88,sd*1.184)),STEEL); add(bx(1.42,.022,.012),TOP2,2.56,CR-.03,sd*1.166); fuse(row(1.98,3.2,8,x=>at(cy(.011,.011,.014,10),x,CR-.0,sd*1.166,HP)),STEEL); });
    // bows showing through the cloth, centre seam
    [2.14,2.56,2.98].forEach(x=>{ const pts=[[-1.16,CR+.02],[-1.1,CR+.1],[-.94,CR+.142],[-.6,CR+.158],[0,CR+.16],[.6,CR+.158],[.94,CR+.142],[1.1,CR+.1],[1.16,CR+.02]]; cable(pts.map(([z,y])=>[x,y,z]),.012,TOP2,undefined,36); }); add(bx(.88,.008,.03),TOP2,2.6,CR+.16,-.33);
    add(bx(.44,.01,.6),TEAM,2.77,CR+.166,.0); [-.2,.2].forEach(z=>add(bx(.45,.008,.02),RUB,2.77,CR+.171,z)); }
  // ---------- front: screen-wide louvre, slotted radiator grille, rails, bumper with the lamps in it ----------
  { const g=face(CF+.043,1.42,0,HP);
    add(bx(1.24,.36,.02),GAP,0,-.14,0,g); fuse(row(-.62+.07,.62-.07,15,x=>at(bx(.026,.33,.03),x,-.14,.012,0,.25)),P1,g); fuse([at(bx(1.32,.04,.045),0,.06,.01),at(bx(1.32,.04,.045),0,-.34,.01),at(bx(.045,.42,.045),.65,-.14,.01),at(bx(.045,.42,.045),-.65,-.14,.01)],G,g);
    add(bx(1.7,.075,.012),GAP,0,.31,.0,g); fuse([-.022,.004,.03].map(y=>at(bx(1.68,.012,.03),0,.305+y,.01,-.4)),P1,g); fuse([at(bx(1.76,.016,.02),0,.355,.006),at(bx(1.76,.016,.02),0,.265,.006)],G,g); add(bx(2.1,.01,.01),GAP,0,.2,.002,g); add(bx(.5,.09,.014,.004),P1,0,.14,.002,g);
    [-.94,.94].forEach(k=>{ rod([k,-.2,.055],[k,.32,.05],.011,STEEL,g); [-.2,.32].forEach(y=>rod([k,y,-.02],[k,y,.05],.009,STEEL,g)); add(bx(.12,.07,.03,.006),AMB,k+Math.sign(k)*.13,-.02,.012,g); add(bx(.14,.09,.016),P1,k+Math.sign(k)*.13,-.02,.004,g); }); bolts([-.8,.8].flatMap(x=>[-.28,.14].map(y=>[x,y,.008])),'z',STEEL,g,.009); }
  extrude([[3.3,.54],[3.48,.54],[3.526,.59],[3.526,.87],[3.48,.91],[3.3,.91]],2.4,P1,0,undefined,.022); SIDES.forEach(sd=>{ add(bx(.4,.2,.07,.01),BLK,3.2,.82,sd*FZ); const z=sd*.86;
    add(bx(.012,.27,.4),GAP,3.555,.73,z); put(lathe([[.1,-.02],[.112,0],[.1,.02],[.092,.012]],26),P1,3.56,.735,z-sd*.06,undefined,0,0,-HP); put(cy(.094,.094,.014,24),LAMP,3.562,.735,z-sd*.06,undefined,0,0,HP); add(bx(.014,.1,.09),AMB,3.561,.77,z+sd*.13); add(bx(.014,.06,.09),LAMP,3.561,.67,z+sd*.13);
    fuse([...[-.2,-.07,.07,.2].map(k=>rodAt(V(3.6,.6,z+k),V(3.6,.86,z+k),.007,6)),...[.6,.86].flatMap(y=>[rodAt(V(3.6,y,z-.2),V(3.6,y,z+.2),.007,6),rodAt(V(3.54,y,z-.2),V(3.6,y,z-.2),.007,6),rodAt(V(3.54,y,z+.2),V(3.6,y,z+.2),.007,6)])],STEEL);
    put(tor(.05,.018,8,16,PI*1.5),STEEL,3.59,.7,sd*.44,undefined,0,0,-.8); add(bx(.05,.14,.12,.01),STEEL,3.55,.71,sd*.44); bolts([.62,.84].flatMap(y=>[.58,1.14].map(k=>[3.553,y,sd*k])),'x',STEEL); rod([3.5,.92,sd*1.12],[3.52,1.5,sd*1.14],.007,DARK,undefined,6); put(cy(.013,.013,.04,8),PALE,3.52,1.51,sd*1.14); });
  add(bx(.014,.11,.42),PALE,3.555,.75,0); add(bx(.14,.02,1.5),DARK,3.44,.938,0); fuse(row(-.7,.7,24,z=>at(bx(.12,.01,.012),3.44,.952,z)),STEEL); add(bx(.04,.08,.22,.01),STEEL,3.555,.61,0);
  // ---------- cab sides ----------
  SIDES.forEach(sd=>{ const g=face(2.76,1.5,sd*HW,outward(sd)), f=sd;
    fuse([at(bx(.012,.46,.008),.5*f,.12,.002),at(bx(.012,.6,.008),-.48*f,.06,.002),at(bx(.1,.012,.008),.45*f,-.11,.002),at(bx(.1,.012,.008),-.43*f,-.235,.002)],GAP,g); fuse([at(bx(.8,.018,.014),.01*f,.25,.004),at(bx(.8,.018,.014),.01*f,.04,.004),at(bx(.018,.23,.014),.41*f,.145,.004),at(bx(.018,.23,.014),-.39*f,.145,.004)],G,g);
    fuse([.27,-.02].map(y=>at(cy(.017,.017,.11,10),.515*f,y,.014)),STEEL,g); fuse([at(cy(.022,.022,.03,12),-.39*f,-.04,.015,HP),at(bx(.13,.024,.016),-.33*f,-.04,.035)],STEEL,g); rod([-.62*f,-.14,.055],[-.62*f,.3,.055],.012,STEEL,g); [-.14,.3].forEach(y=>rod([-.62*f,y,0],[-.62*f,y,.055],.01,STEEL,g));
    add(bx(1.5,.055,.014),TEAM,-.13*f,-.0,.003,g).position.set(-.12*f,-.03,.005); number('73',3.16,1.27,sd*(HW+.005),sd,undefined,.15);
    fuse([at(bx(.26,.02,.17),3.2,.5,sd*1.08),at(bx(.03,.34,.03),3.09,.66,sd*1.05),at(bx(.03,.34,.03),3.31,.66,sd*1.05),at(bx(.26,.03,.12),3.2,.84,sd*1.06)],BLK); fuse(row(-.1,.1,4,k=>at(bx(.012,.012,.15),3.2+k,.514,sd*1.08)),STEEL);
    rod([3.33,1.8,sd*1.18],[3.5,1.86,sd*1.36],.011,STEEL); rod([3.28,2.36,sd*1.15],[3.5,2.34,sd*1.36],.011,STEEL); rod([3.5,1.84,sd*1.36],[3.5,2.38,sd*1.36],.011,STEEL); add(bx(.045,.32,.18,.016),BLK,3.515,2.18,sd*1.36); add(bx(.006,.28,.15),GLASS,3.49,2.18,sd*1.36); add(bx(.045,.13,.16,.014),BLK,3.515,1.93,sd*1.36); add(bx(.006,.1,.13),GLASS,3.49,1.93,sd*1.36);
    add(bx(.07,.045,.03,.006),AMB,3.28,1.56,sd*1.212); });
  { const g=face(CB,1.5,0,-HP); [-.9,-.45,0,.45,.9].forEach(x=>add(bx(.05,.56,.03,.006),G,x,.04,.008,g)); [-.75,.75].forEach(z=>add(bx(.2,.14,.14,.012),BLK,1.82,1.12,z)); add(bx(.12,.2,1.9,.012),BLK,1.78,1.02,0); }
  whip(1.96,CS+.0,-1.24,1.9,(()=>{ add(bx(.12,.02,.14),P1,1.96,CS-.005,-1.24); return undefined; })());
  // ---------- between cab and bed: air cleaner, exhaust stack guard, spare wheel, tanks, boxes ----------
  { put(cy(.07,.07,.9,20),BLK,1.64,1.75,.98); put(lathe([[.07,0],[.14,.03],[.15,.06],[.15,.2],[.12,.24],[0,.26]],24),BLK,1.64,2.18,.98); fuse(Array.from({length:12},(_,i)=>at(bx(.012,.13,.012),1.64+Math.cos(i*PI/6)*.152,2.31,.98+Math.sin(i*PI/6)*.152)),STEEL); put(cy(.16,.16,.4,24),BLK,1.62,1.3,.9); put(tor(.163,.008,5,22),STEEL,1.62,1.38,.9,undefined,HP); add(bx(.18,.05,.4),BLK,1.68,1.1,.76); add(bx(.24,.05,.1),BLK,1.76,2.0,.98); }
  { const s=group(1.62,1.04,-.3); placeWheel(WF,0,0,1,s,HP,0); [-.72,.14].forEach(z=>add(bx(.05,1.2,.06,.01),BLK,1.795,1.6,z)); add(bx(.07,.05,.95,.01),BLK,1.795,2.2,-.28); rod([1.795,2.2,-.3],[1.62,2.24,-.3],.02,STEEL); rod([1.62,2.24,-.3],[1.61,1.7,-.3],.008,STEEL); add(bx(.36,.06,.9,.01),BLK,1.62,1.015,-.3); }
  { const x=.62,z=-.9; add(bx(1.1,.46,.46,.07),G,x,.74,z); [-.34,0,.34].forEach(k=>fuse([at(bx(.045,.47,.012),x+k,.74,z-.234),at(bx(.045,.012,.47),x+k,.973,z)],STEEL)); put(cy(.05,.055,.05,18),STEEL,x+.2,.99,z-.12); [-.34,.34].forEach(k=>add(bx(.06,.36,.12),BLK,x+k,.8,-.62)); add(bx(1.0,.04,.22),BLK,x,.5,z+.1); }
  locker(face(1.0,.74,.66,0),.52,.44,.46,G); locker(face(.36,.74,.66,0),.6,.44,.46,G); [.36,1.0].forEach(x=>add(bx(.06,.28,.28),BLK,x,.8,.56));
  put(cy(.11,.11,.6,22),SOOT,1.38,.62,.6,undefined,0,0,HP); rod([1.38,.62,.6],[1.44,.58,1.06],.034,SOOT,undefined,14); put(cy(.027,.027,.012,14),GAP,1.441,.579,1.064,undefined,HP-.1,0,0);
  SIDES.forEach(sd=>{ put(cy(.1,.1,.5,20),BLK,-.18,.62,sd*.6,undefined,0,0,HP); [-.34,-.02].forEach(x=>{ add(bx(.04,.2,.14),BLK,x,.74,sd*.53); put(tor(.103,.007,5,18),STEEL,x,.62,sd*.6,undefined,0,HP); }); });

  // =====================================================================
  // BED: steel dropsides on cross bearers, slatted floor
  // =====================================================================
  const X0=1.42, X1=-3.52, BL=X0-X1, XC=(X0+X1)/2, BY=1.27, BW=1.215;
  SIDES.forEach(sd=>{ add(bx(4.8,.12,.09),BLK,XC,1.06,sd*FZ); add(bx(BL,.13,.05,.008),P1,XC,BY-.05,sd*(BW-.02)); }); row(-3.35,1.25,10,x=>add(bx(.07,.11,2.36),BLK,x,1.165,0));
  add(bx(BL,.05,2.36),P1,XC,BY-.025,0); { const FL=paint(0x55523f,{roughness:.95}); for(let i=0;i<13;i++) add(bx(BL-.1,.022,.166),FL,XC,BY+.01,-1.08+i*.18); fuse([.6,-1.0,-2.6].flatMap(x=>row(-1.1,1.1,13,z=>at(cy(.01,.01,.006,6),x,BY+.023,z))),STEEL); }
  // headboard and tailgate with pressed panels
  add(bx(.05,.78,2.4,.008),G,X0-.0,BY+.4,0); fuse([-1.0,-.5,0,.5,1.0].map(z=>at(bx(.03,.7,.06),X0+.035,BY+.4,z)).concat([.05,.74].map(y=>at(bx(.04,.05,2.38),X0+.035,BY+y,0))),G);
  { const g=face(X1,BY+.33,0,-HP); add(bx(2.36,.62,.045,.006),G,0,0,0,g); fuse([at(bx(2.3,.05,.03),0,.27,.03),at(bx(2.3,.05,.03),0,-.27,.03),at(bx(2.3,.04,.026),0,0,.03),...row(-1.1,1.1,7,x=>at(bx(.05,.56,.03),x,0,.03))],G,g); fuse([-.9,-.3,.3,.9].map(x=>at(cy(.022,.022,.14,10),x,-.33,.02,0,0,HP)),STEEL,g); [-.6,.6].forEach(x=>{ fuse([at(bx(.03,.4,.012),x-.15,-.1,.055),at(bx(.03,.4,.012),x+.15,-.1,.055),at(cy(.012,.012,.3,8),x,-.29,.055,0,0,HP),at(cy(.012,.012,.3,8),x,-.05,.055,0,0,HP)],STEEL,g); }); [-1.14,1.14].forEach(x=>{ rod([x,.24,.045],[x,-.1,.045],.008,STEEL,g); put(cy(.02,.02,.05,10),STEEL,x,.24,.04,g,HP); }); number('73',0,.14,.05,1,g,.17); }
  SIDES.forEach(sd=>{ // three dropside leaves each side: ribs, hinges, latches, rope hooks
    [.6,-1.05,-2.7].forEach(x=>{ const g=face(x,BY+.33,sd*BW,outward(sd)); add(bx(1.57,.6,.035,.006),G,0,0,0,g); fuse([at(bx(1.55,.045,.026),0,.275,.022),at(bx(1.55,.045,.026),0,-.275,.022),at(bx(1.48,.05,.02),0,.13,.018),at(bx(1.48,.05,.02),0,0,.018),at(bx(1.48,.05,.02),0,-.13,.018),...[-.75,-.375,0,.375,.75].map(k=>at(bx(.045,.54,.022),k,0,.02))],G,g); fuse([-.6,0,.6].map(k=>at(cy(.02,.02,.12,10),k,-.325,.02,0,0,HP)).concat([-.6,0,.6].map(k=>at(bx(.05,.13,.012),k,-.27,.034))),STEEL,g); bolts([-.63,-.03,.57].map(k=>[k+.03,-.235,.04]),'z',STEEL,g,.009); });
    [X0-.01,-.225,-1.875,X1+.03].forEach(x=>{ add(bx(.07,.72,.07,.008),P1,x,BY+.33,sd*(BW-.005)); add(bx(.03,.12,.03),STEEL,x,BY+.56,sd*(BW+.035)); put(cy(.012,.012,.09,8),STEEL,x,BY+.5,sd*(BW+.05),undefined,0,0,HP); });
    fuse(row(1.25,-3.35,14,x=>at(bx(.025,.02,.04),x,BY-.02,sd*(BW+.02))),STEEL);
    add(bx(BL-.02,.06,.014),TEAM,XC,BY-.058,sd*(BW+.008));
    // folding troop benches against the sides
    fuse([.87,1.0,1.13].map(z=>at(bx(4.7,.028,.1),XC,BY+.45,sd*z)),WOOD); fuse([1.15,0,-1.05,-2.1,-3.2].map(x=>at(bx(.03,.44,.03),x,BY+.22,sd*.9)),STEEL);
    // rear mudguards and flaps, lamps, reflectors
    [AX[1],AX[2]].forEach(x=>{ const p=row(.5,PI-.5,13,a=>[x+Math.cos(a)*.6,R+Math.sin(a)*.6]), q=row(PI-.5,.5,13,a=>[x+Math.cos(a)*.587,R+Math.sin(a)*.587]); extrude([...p,...q].reverse(),.62,DARK,sd*.9,undefined,0); [-.2,.2].forEach(k=>rod([x+k,1.07,sd*.9],[x+k,1.2,sd*.9],.016,BLK)); });
    put(bx(.018,.44,.6),RUB,-3.12,.66,sd*.9); add(bx(.04,.36,.05),BLK,-3.12,1.0,sd*.9); tail(-3.5,1.02,sd*.93); add(bx(.05,.12,.05),BLK,-3.49,1.12,sd*.93); [.95,-.3,-3.0].forEach(x=>add(bx(.07,.035,.012),AMB,x,BY-.095,sd*(BW+.0)));
    add(bx(.012,.05,.1),TAIL,X1-.02,1.14,sd*1.14); });
  add(bx(.1,.15,2.0,.012),P1,-3.42,.8,0); add(bx(.14,.17,.2,.012),STEEL,-3.47,.82,0); put(tor(.055,.02,8,18),STEEL,-3.56,.82,0,undefined,HP); [-.42,.42].forEach(z=>{ add(bx(.04,.14,.1,.01),STEEL,-3.47,.82,z); put(tor(.045,.015,8,16),STEEL,-3.52,.79,z,undefined,0,HP); add(bx(.05,.2,.08),BLK,-3.4,.93,z); }); add(bx(.012,.11,.4),PALE,-3.475,.83,-.68);

  // =====================================================================
  // CARGO: canvas tilt over square-shouldered bows, and the stores under it
  // =====================================================================
  const cargo=group(0,0,0); cargo.name='cargo';
  const TILT=paint(0x575a40,{roughness:.98,flatShading:false}), LINING=M(0x3a3b2c,{roughness:.98,flatShading:false,side:THREE.BackSide}), TILT2=paint(0x4d503a,{roughness:.98,flatShading:false}), CRATE=paint(0x4f5337), CR2=paint(0x5c553f,{roughness:.95});
  const BOWS=row(X0+.0,X1+.02,6,x=>x), HEM=1.74;
  const half=[[1.262,HEM],[1.256,2.1],[1.246,2.45],[1.225,2.72],[1.13,2.89],[.94,2.965],[.5,3.02],[0,3.045]], ctr=new THREE.CatmullRomCurve3([...half.map(([z,y])=>V(0,y,z)),...half.slice(0,-1).reverse().map(([z,y])=>V(0,y,-z))]), NP=80, prof=ctr.getSpacedPoints(NP);
  const at1=s=>{ const f=Math.max(0,Math.min(NP-1e-6,s*NP)), i=Math.floor(f), t=f-i, p=prof[i], q=prof[i+1], y=mix(p.y,q.y,t), z=mix(p.z,q.z,t), l=Math.hypot(q.y-p.y,q.z-p.z); return [z,y,(q.y-p.y)/l,-(q.z-p.z)/l]; };   // z, y, outward normal
  // sag between the bows, fine puckers near the hem, diagonal tension folds
  const sag=(x,s)=>{ let i=0; while(i<BOWS.length-2&&x<BOWS[i+1]) i++; const t=(BOWS[i]-x)/(BOWS[i]-BOWS[i+1]), b=Math.pow(Math.max(0,Math.sin(Math.max(0,Math.min(1,t))*PI)),.8), top=1-Math.min(1,Math.abs(s-.5)/.24), edge=Math.max(0,1-Math.min(s,1-s)/.16);
    return -b*(.028+.036*Math.max(0,top))*Math.min(1,Math.min(s,1-s)/.1) + edge*.012*Math.sin(x*18+(s>.5?1:0)) + .006*Math.sin(x*7+s*26)*b + .005*Math.sin(x*13-s*41)*b + .004*Math.sin(s*60+x*3); };
  function skin(x0,x1,s0,s1,nx,ns,off,mat){ const P=[],U=[],I=[]; for(let i=0;i<=nx;i++) for(let j=0;j<=ns;j++){ const x=mix(x0,x1,i/nx), s=mix(s0,s1,j/ns), [z,y,nz,ny]=at1(s), d=sag(x,s)+off; P.push(x,y+ny*d,z+nz*d); U.push(x,s*5); } const w=ns+1; for(let i=0;i<nx;i++) for(let j=0;j<ns;j++){ const a=i*w+j; I.push(a,a+1,a+w,a+1,a+w+1,a+w); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,mat,0,0,0,cargo); }
  skin(X0+.05,X1-.02,0,1,110,72,0,TILT); skin(X0+.045,X1-.015,0,1,30,40,-.022,LINING).castShadow=false;
  // reinforcing bands over the bows, seams, hem
  BOWS.forEach(x=>{ const a=Math.min(x+.045,X0+.05), b=Math.max(x-.045,X1-.02); skin(a,b,0,1,2,72,.006,TILT2); }); [.0,1].forEach(e=>skin(X0+.05,X1-.02,e?.978:0,e?1:.022,110,2,.006,TILT2)); [.27,.73].forEach(s=>skin(X0+.05,X1-.02,s-.004,s+.004,110,1,.005,TILT2));
  // window flaps rolled up over dark mesh
  [.93,-.06,-1.05,-2.04,-3.03].forEach((x,i)=>{ if(!(i%2)) return; [.2,.8].forEach(s=>{ const k=s<.5?-1:1; skin(x+.3,x-.3,s-.047,s+.047,6,6,.007,TILT2); skin(x+.25,x-.25,s-.036,s+.036,6,4,.012,GAP); const [z,y]=at1(s-k*.052); put(cy(.03,.03,.62,12),TILT2,x,y,z+(z>0?.0:-.0),cargo,0,0,HP); [-.2,.2].forEach(d=>put(tor(.032,.006,5,12),ROPE,x+d,y,z,cargo,0,HP)); }); });
  // eyelets and lashing: rope zig-zags between the hem and the hooks on the bed rail
  SIDES.forEach(sd=>{ const L=[], E=[], n=22; for(let i=0;i<n;i++){ const a=mix(X0-.06,X1+.1,i/n), b=mix(X0-.06,X1+.1,(i+.5)/n), c=mix(X0-.06,X1+.1,(i+1)/n); L.push(rodAt(V(a,HEM+.03,sd*1.277),V(b,BY+.27,sd*1.265),.006,5),rodAt(V(b,BY+.27,sd*1.268),V(c,HEM+.03,sd*1.277),.006,5)); E.push(at(cy(.014,.014,.012,10),a,HEM+.03,sd*1.274,HP)); } fuse(L,ROPE,cargo); fuse(E,STEEL,cargo);
    fuse(row(0,21,22,i=>at(bx(.03,.02,.05),mix(X0-.06,X1+.1,(i+.5)/n),BY+.27,sd*1.245)),STEEL,cargo); });
  // front end closed; rear curtain rolled up under the last bow with its sides tied back
  const cap=(x,y0,mat)=>{ const p=prof.filter(q=>q.y>=y0).map(q=>new THREE.Vector2(-q.z*.992,q.y-.004)); const g=new THREE.ShapeGeometry(new THREE.Shape(p)); return put(g,mat,x,0,0,cargo,0,HP); };
  cap(X0+.045,HEM,TILT); fuse([-.8,0,.8].map(z=>at(bx(.008,1.2,.05),X0+.05,2.36,z)),TILT2,cargo); cap(X1-.012,2.7,TILT2);
  put(lathe([[0,-1.13],[.07,-1.12],[.09,-1.05],[.082,-.6],[.092,-.2],[.084,.3],[.092,.7],[.088,1.05],[.07,1.12],[0,1.13]],16),TILT,X1-.06,2.7,0,cargo,HP); [-.85,-.3,.3,.85].forEach(z=>{ put(tor(.094,.007,5,16),ROPE,X1-.06,2.7,z,cargo); rod([X1-.06,2.78,z],[X1-.02,2.95,z],.008,ROPE,cargo,6); });
  SIDES.forEach(sd=>{ put(lathe([[0,-.46],[.05,-.455],[.075,-.3],[.05,0],[.078,.25],[.06,.44],[0,.46]],14),TILT,X1-.0,2.2,sd*1.12,cargo); put(tor(.055,.008,5,14),ROPE,X1,2.2,sd*1.12,cargo,HP); });
  // bows seen from behind
  BOWS.slice(1).forEach(x=>{ const pts=prof.filter((_,i)=>i%4===0).map(q=>[x,q.y-.05,q.z*.965]); cable([[x,BY+.1,1.17],...pts,[x,BY+.1,-1.17]],.016,STEEL,cargo,40); });
  // stores: ammunition crates, a pallet of drums, sacks
  const crate=(x,y,z,l,h,w,m)=>{ add(bx(l,h,w,.012),m,x,y+h/2,z,cargo); fuse([-.32,.32].map(k=>at(bx(.05,h+.012,w+.02),x+k*l,y+h/2,z)),m,cargo); fuse([at(bx(.012,.05,.16),x-l/2-.012,y+h*.55,z),at(bx(.012,h+.0,.04),x-l/2-.006,y+h/2,z+w*.4),at(bx(.012,h,.04),x-l/2-.006,y+h/2,z-w*.4)],STEEL,cargo); };
  [-2.95,-1.93,.82].forEach((x,i)=>{ [-.56,0,.56].forEach((z,j)=>{ crate(x,BY+.02,z,.96,.4,.52,(i+j)%3?CRATE:CR2); if((i+j)%4) crate(x-.02,BY+.42,z*.98,.96,.38,.5,(i+j)%2?CRATE:CR2); }); });
  crate(-2.9,BY+.8,.28,.8,.34,.6,CRATE); [-.55,.0,.55].forEach(z=>{ put(cy(.27,.27,.86,22),P1,-.6,BY+.45,z,cargo); [.25,.6].forEach(y=>put(tor(.273,.01,5,22),P1,-.6,BY+y,z,cargo,HP)); });
  // recognition panel tied on the canvas roof
  skin(-.68,-1.42,.435,.565,16,12,.014,TEAM);
}});
