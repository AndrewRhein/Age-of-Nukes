// 9K51M Tornado-G: 122 mm rocket launcher on the Ural-4320 6x6. Long bonnet, steel cab, forty separate tubes on a turntable.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'tornado-g', nation:'Russia', name:'9K51M Tornado-G', role:'122 mm multiple rocket launcher (Ural 6×6)', build(K){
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
  const TREAD=M(0x2b2824,{roughness:.96});

  // ---------- shared fittings ----------
  // cloth panel lying over something, gently rumpled
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // bolted deck plate
  function panel(x,y,z,l,w,mat,par){ add(bx(l+.024,.006,w+.024),GAP,x,y+.002,z,par); add(bx(l,.018,w),mat,x,y+.01,z,par);
    const p=[]; [-1,1].forEach(s=>{ row(-l/2+.05,l/2-.05,Math.max(3,Math.round(l/.22)),v=>p.push([x+v,y+.022,z+s*(w/2-.04)])); row(-w/2+.04,w/2-.04,Math.max(3,Math.round(w/.22)),v=>p.push([x+s*(l/2-.04),y+.022,z+v])); }); bolts(p,'y',STEEL,par,.011); }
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
  // surface frame: local +z points away from the plate (heading ry), y runs up it, tilt leans the plate back
  const face = (x,y,z,ry,tilt,par) => { const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(-(tilt||0),ry,0); return g; };
  const outward = sd => sd>0 ? 0 : Math.PI;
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
  const G = paint(0x565f3d), GS = paint(0x565f3d,{flatShading:false}), E = paint(0x4d5636), P1 = paint(0x474f2f), W = paint(0x4b5434,{flatShading:false}), BLK = paint(0x2f312a), AMB = M(0x8a5a22,{roughness:.4}), CHR = M(0x8b8d88,{roughness:.35,metalness:.5}), TREADP = paint(0x4a4f3a);
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>a+(b-a)*t;
  // squeeze a mesh in plan so its width follows f(x)
  const taper = (m,f) => { const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,p.getZ(i)*f(p.getX(i))); m.geometry.computeVertexNormals(); return m; };

  // =====================================================================
  // CHASSIS: channel frame, three driven axles, leaf springs, shafts
  // =====================================================================
  const R=.625, AX=[2.42,-1.08,-2.48], WZ=1.0, FY=.98, FZ=.43;
  SIDES.forEach(sd=>{ add(bx(7.1,.22,.012),BLK,-.12,FY,sd*FZ); [-.105,.105].forEach(k=>add(bx(7.1,.012,.08),BLK,-.12,FY+k,sd*(FZ-.035))); bolts(row(-3.5,3.3,40,x=>[x,FY+(Math.round(x*7)%2?.05:-.05),sd*(FZ+.008)]),'z',STEEL,undefined,.01); });
  [3.38,2.0,.9,-.3,-1.78,-3.0,-3.62].forEach(x=>add(bx(.09,.18,.82,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.37,rim:.262,lugs:20,skew:.5,studs:10,face:.07,wm:W});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>placeWheel(WH,x,sd*WZ,sd,undefined,0,((i+(sd>0?1:0))*HP))); 
    put(cy(.07,.07,1.62,16),BLK,x,R,0,undefined,HP); put(lathe([[0,-.2],[.1,-.18],[.19,-.08],[.2,.0],[.19,.08],[.1,.18],[0,.2]],24),BLK,x,R,.1,undefined,0,0,HP); put(cy(.17,.17,.05,24),STEEL,x+.0,R,.1,undefined,HP); SIDES.forEach(sd=>put(cy(.13,.15,.1,20),BLK,x,R,sd*.78,undefined,HP)); });
  SIDES.forEach(sd=>{ // springs: stacked leaves, hangers, dampers
    for(let i=0;i<7;i++){ const l=1.4-i*.17; add(bx(l,.013,.08),STEEL,2.42,.775-i*.0145,sd*.5); add(bx(1.5-i*.17,.014,.09),STEEL,-1.78,.86-i*.0155,sd*.56); }
    [1.76,3.08].forEach(x=>add(bx(.07,.2,.08,.01),BLK,x,.85,sd*.5)); add(bx(.12,.2,.12,.01),BLK,2.42,.72,sd*.5); put(cy(.1,.1,.24,20),BLK,-1.78,.82,sd*.55,undefined,HP); add(bx(.22,.2,.1,.012),BLK,-1.78,.92,sd*.48); [-1.08,-2.48].forEach(x=>add(bx(.16,.14,.12,.01),BLK,x,.74,sd*.56)); rod([2.52,.68,sd*.62],[2.72,1.12,sd*.5],.035,BLK,undefined,14);
    [-1.08,-2.48].forEach(x=>rod([-1.78,.72,sd*.5],[x,.55,sd*.4],.028,BLK,undefined,12)); });
  rod([2.2,.66,.1],[.95,.8,.1],.04,BLK,undefined,14); rod([.35,.8,.1],[-.88,.66,.1],.045,BLK,undefined,14); rod([-1.28,.65,.1],[-2.28,.65,.1],.045,BLK,undefined,14); add(bx(.56,.36,.44,.03),BLK,.64,.82,.08); add(bx(.8,.42,.5,.04),BLK,2.3,.95,0);

  // =====================================================================
  // NOSE: channel bumper, slab wings with cut arches, tapering bonnet
  // =====================================================================
  add(bx(.012,.24,2.42),G,3.69,.88,0); [-.114,.114].forEach(k=>add(bx(.13,.012,2.42),G,3.63,.88+k,0)); SIDES.forEach(sd=>{ put(bx(.012,.24,.16),G,3.655,.88,sd*1.27,undefined,0,-sd*-.55); add(bx(.36,.18,.07,.01),BLK,3.5,.95,sd*FZ);
    fuse([at(bx(.16,.07,.05),3.75,.88,sd*.62)],STEEL); put(tor(.05,.018,8,16,PI*1.5),STEEL,3.84,.88,sd*.62,undefined,HP,0,-.8); bolts([[3.7,.95,sd*.5],[3.7,.81,sd*.5],[3.7,.95,sd*.74],[3.7,.81,sd*.74]],'x',STEEL); });
  add(bx(.02,.11,.5),PALE,3.7,.88,-.0); put(cy(.07,.07,.5,18),ROPE,3.5,.92,0,undefined,HP); add(bx(.3,.03,1.4),G,3.52,1.02,0);
  const bw=x=>mix(.60,.485,Math.max(0,Math.min(1,(x-1.68)/1.8)));
  taper(extrude([[1.66,1.12],[3.44,1.12],[3.48,1.17],[3.455,1.68],[3.38,1.755],[2.8,1.815],[1.66,1.9]],2,G,0,undefined,.03),bw);
  // grille panel: slotted face with a frame, lamp-free centre
  add(bx(.012,.5,.86),GAP,3.482,1.42,0); fuse(row(-.4,.4,15,z=>at(bx(.03,.49,.02),3.49,1.42,z)),G); fuse([at(bx(.045,.035,.94),3.487,1.675,0),at(bx(.045,.05,.94),3.487,1.165,0),at(bx(.045,.52,.035),3.487,1.42,.455),at(bx(.045,.52,.035),3.487,1.42,-.455),at(bx(.04,.025,.86),3.49,1.42,0)],G);
  // bonnet: centre hinge, side louvres, catches, handle
  beam([1.68,1.905,0],[2.8,1.822,0],.02,.03,P1); beam([2.8,1.822,0],[3.38,1.762,0],.02,.03,P1); [-.3,.3].forEach(z=>beam([1.72,1.9,z],[2.8,1.818,z*.9],.014,.05,G));
  SIDES.forEach(sd=>{ const S=x=>sd*(bw(x)+.004); beam([1.7,1.73,S(1.7)],[3.42,1.62,S(3.42)],.014,.014,GAP); for(let i=0;i<9;i++){ const x=1.86+i*.075; add(bx(.05,.2,.01),GAP,x,1.58,S(x)); put(bx(.05,.2,.012),G,x,1.58,S(x)+sd*.012,undefined,0,sd*.4); } [2.75,3.25].forEach(x=>{ add(bx(.03,.12,.02),STEEL,x,1.665,S(x)+sd*.008); put(cy(.012,.012,.05,8),STEEL,x,1.61,S(x)+sd*.015,undefined,0,0,HP); });
    // wing: flat top, sloped nose, circular arch
    const arc=Array.from({length:19},(_,i)=>{ const a=.42+(PI-.84)*i/18; return [2.42+Math.cos(a)*.79,.62+Math.sin(a)*.79]; });
    extrude([[1.5,.94],[1.5,1.475],[3.12,1.475],[3.5,1.4],[3.6,1.3],[3.6,1.0],[3.56,.94],...arc],.7,G,sd*.87,undefined,.018);
    fuse(row(0,1,2,k=>at(bx(1.7,.012,.02),2.3,1.478,sd*(k?1.19:.6))),P1);
    const lipP=arc.map(([x,y])=>[2.42+(x-2.42)*.985,.62+(y-.62)*.985,sd*1.225]); cable(lipP,.012,G,undefined,30);
    // headlamp in a bezel, indicator, blackout lamp, marker post
    put(lathe([[.0,-.06],[.11,-.05],[.118,.015],[.105,.025],[.1,.012]],28),G,3.61,1.18,sd*.93,undefined,0,0,-HP); put(lathe([[.1,0],[.07,.022],[0,.03]],24),LAMP,3.615,1.18,sd*.93,undefined,0,0,-HP); add(bx(.05,.07,.13,.01),BLK,3.6,1.36,sd*1.09); add(bx(.012,.05,.05),AMB,3.63,1.36,sd*1.12); add(bx(.012,.05,.05),LAMP,3.63,1.36,sd*1.06);
    fuse([rodAt(V(3.68,1.03,sd*.82),V(3.68,1.33,sd*.82),.007,6),rodAt(V(3.68,1.03,sd*1.04),V(3.68,1.33,sd*1.04),.007,6),rodAt(V(3.68,1.18,sd*.82),V(3.68,1.18,sd*1.04),.007,6),...[.82,1.04].flatMap(z=>[1.03,1.33].map(y=>rodAt(V(3.59,y,sd*z),V(3.68,y,sd*z),.007,6)))],STEEL);
    rod([3.3,1.45,sd*1.2],[3.34,1.95,sd*1.22],.007,DARK,undefined,6); put(cy(.014,.014,.03,8),PALE,3.34,1.95,sd*1.22);
    put(bx(.02,.42,.5),RUB,1.52,.76,sd*.96); });

  // =====================================================================
  // CAB: pressed-steel shell, real window reveals, curved roof
  // =====================================================================
  const CF=1.68, CB=.34, CS=1.88, CR=2.5, HWc=1.13, sl=.14, sw=.055;
  add(bx(CF-CB,CS-1.12,HWc*2,.03),G,(CF+CB)/2,(CS+1.12)/2,0);
  frustum(ring([[CF-.035,HWc-.04],[CB+.03,HWc-.04]]),ring([[CF-.035-sl,HWc-.04-sw],[CB+.05,HWc-.04-sw]]),CS-.01,CR,GLASS);
  // crowned roof with drip rail
  { const rr=(a,b,k)=>{ const o=[]; [[1,1],[-1,1],[-1,-1],[1,-1]].forEach(([p,q],j)=>{ for(let i=0;i<=4;i++){ const t=(j*90+i*22.5)*PI/180; o.push([.94+p*(a-k)+Math.cos(t)*k*1, q*(b-k)+Math.sin(t)*k]); } }); return o; };
    const lay=[[CR-.01,.635,1.075,.08],[CR+.045,.64,1.08,.09],[CR+.085,.6,1.03,.12],[CR+.115,.5,.9,.16],[CR+.128,.3,.6,.16]]; lay.slice(1).forEach((l,i)=>frustum(rr(...lay[i].slice(1)),rr(...l.slice(1)),lay[i][0],l[0],GS)); add(bx(.44,.02,.9),GS,.94,CR+.12,0);
    SIDES.forEach(sd=>add(bx(1.24,.016,.024),P1,.93,CR+.01,sd*1.085)); add(bx(.05,.016,2.1),P1,1.585,CR+.012,0); }
  // windscreen: posts, header, centre bar, rubber, wipers; door and rear pillars
  SIDES.forEach(sd=>{ const z0=sd*(HWc-.035), z1=sd*(HWc-.035-sw); beam([CF-.02,CS,z0],[CF-.02-sl,CR,z1],.075,.075,G); beam([CF-.32,CS,z0],[CF-.36,CR,z1],.05,.05,G); beam([.62,CS,z0],[.63,CR,z1],.09,.05,G); beam([CB+.04,CS,z0],[CB+.06,CR,z1],.1,.06,G); beam([CB+.02,CR-.02,z1],[CF-sl,CR-.02,z1],.07,.05,G); beam([CB+.02,CS+.02,z0],[CF-.03,CS+.02,z0],.06,.05,G);
    // wind-down pane bars and quarter-light
    beam([.66,CS+.05,sd*(HWc-.034)],[1.34,CS+.05,sd*(HWc-.034)],.02,.02,RUB); beam([.67,CR-.06,z1],[1.31,CR-.06,z1],.02,.02,RUB); });
  add(bx(.05,.05,2.14),G,CF-.02-sl,CR-.02,0); add(bx(.05,.07,2.18),G,CF-.02,CS+.02,0); beam([CF-.015,CS,0],[CF-.015-sl,CR,0],.03,.05,G);
  { const WS=(z)=>{ const g=group(CF-.012-.0,CS+.05,z); g.rotation.z=Math.atan(sl/(CR-CS)); return g; }; SIDES.forEach(sd=>{ const g=WS(sd*.53); fuse([at(bx(.014,.022,.96),0,.012,0),at(bx(.014,.022,.96),0,.52,0),at(bx(.014,.52,.022),0,.265,.475),at(bx(.014,.52,.022),0,.265,-.475)],RUB,g); rod([.02,-.02,-sd*.1],[.02,.38,sd*.12],.006,DARK,g,6); rod([.018,.14,-sd*.01+.05],[.018,.46,sd*.1+.06],.007,RUB,g,6); }); }
  // back wall: window, ribs
  { const g=face(CB,1.8,0,-HP,0); [-.6,0,.6].forEach(x=>add(bx(.05,.9,.02,.006),G,x,-.2,.006,g)); add(bx(1.0,.26,.03),G,0,.4,.0,g); add(bx(.9,.2,.012),GLASS,0,.42,.02,g); beam([CB+.05,CR-.06,-1.06],[CB+.05,CR-.06,1.06],.1,.06,G); beam([CB+.02,CS+.04,-1.1],[CB+.02,CS+.04,1.1],.1,.05,G); }
  SIDES.forEach(sd=>{ const g=face(1.0,1.5,sd*HWc,outward(sd),0), f=sd;                                        // local x runs to the front on the right side
    fuse([at(bx(.012,.72,.008),.36*f,-.01,.002),at(bx(.012,.72,.008),-.38*f,-.01,.002),at(bx(.75,.012,.008),-.01*f,-.37,.002)],GAP,g); fuse([at(bx(.56,.02,.012),-.01*f,.1,.004),at(bx(.56,.02,.012),-.01*f,-.24,.004),at(bx(.02,.34,.012),.27*f,-.07,.004),at(bx(.02,.34,.012),-.29*f,-.07,.004)],G,g);
    fuse([.2,-.2].map(y=>at(cy(.017,.017,.1,10),.385*f,y,.014)),STEEL,g); fuse([at(cy(.022,.022,.03,12),-.27*f,.2,.015,HP),at(bx(.13,.022,.014),-.22*f,.2,.035)],CHR,g); rod([-.46*f,-.3,.05],[-.46*f,.3,.05],.012,STEEL,g); [-.3,.3].forEach(y=>rod([-.46*f,y,0],[-.46*f,y,.05],.01,STEEL,g));
    // steps, mirrors
    fuse([at(bx(.44,.02,.2),1.0,.93,sd*1.02),at(bx(.44,.02,.2),1.0,.58,sd*1.04),at(bx(.03,.56,.03),.8,.84,sd*1.0),at(bx(.03,.56,.03),1.2,.84,sd*1.0)],BLK); fuse(row(-.17,.17,5,k=>at(bx(.012,.012,.18),1+k,.594,sd*1.04)),STEEL);
    rod([1.62,1.98,sd*1.12],[1.76,2.05,sd*1.36],.011,STEEL); rod([1.5,2.46,sd*1.05],[1.76,2.36,sd*1.36],.011,STEEL); rod([1.76,1.98,sd*1.36],[1.76,2.42,sd*1.36],.01,STEEL); add(bx(.035,.32,.19,.012),BLK,1.775,2.2,sd*1.36); add(bx(.006,.29,.165),GLASS,1.755,2.2,sd*1.36);
    // recognition bar across the door foot, carried on along the platform edge
    add(bx(.72,.05,.012),TEAM,.99,1.19,sd*(HWc+.004)); });
  // roof: hatch, marker lamps, satellite antennas, whip, painted recognition panel
  [-.3,0,.3].forEach(z=>{ add(bx(.07,.035,.07,.01),AMB,1.42,CR+.095,z); }); put(cy(.075,.08,.045,24),PALE,.62,CR+.14,.36); put(cy(.075,.08,.045,24),PALE,.62,CR+.14,-.36); whip(.5,CR+.08,-.78,1.5); put(cy(.2,.215,.03,28),GS,1.08,CR+.135,.52); put(lathe([[.18,0],[.18,.02],[.14,.035],[0,.04]],28),GS,1.08,CR+.15,.52);
  add(bx(.42,.008,.62),TEAM,1.0,CR+.134,-.24);

  // ---------- behind the cab: spare wheel on its hoist, tanks, boxes ----------
  { const s=group(.04,1.18,-.42); placeWheel(WH,0,0,1,s,HP,.4); [-.72,.02].forEach(z=>add(bx(.07,1.3,.06,.01),BLK,-.19,1.68,z)); add(bx(.07,.06,.8,.01),BLK,-.19,2.3,-.35); add(bx(.5,.06,.86,.01),BLK,.02,1.14,-.35); rod([-.19,2.3,-.35],[.1,2.36,-.42],.02,STEEL); }
  { locker(face(.02,1.62,.42,0,0),.4,.86,.5,G); }                                                                 // power unit housing
  // fuel tank left, batteries and tool box right, air bottles
  { const x=.1, z=-.86; add(bx(.92,.5,.46,.07),G,x,.86,z); [-.3,.3].forEach(k=>{ fuse([at(bx(.045,.51,.012),x+k,.86,z-.234),at(bx(.045,.012,.47),x+k,1.113,z)],STEEL); }); put(cy(.05,.055,.05,18),STEEL,x+.05,1.13,z-.1); add(bx(.9,.05,.2),BLK,x,.6,z+.1); [-.3,.3].forEach(k=>add(bx(.06,.4,.08),BLK,x+k,.9,-.55)); }
  { const g=face(.12,.88,.62,0,0); locker(g,.86,.44,.46,G); } put(cy(.11,.11,.7,20),BLK,.12,.56,.72,undefined,0,0,HP); put(cy(.11,.11,.7,20),BLK,1.0,.74,-.6,undefined,0,0,HP); [.75,1.25].forEach(x=>{ add(bx(.04,.2,.16),BLK,x,.84,-.52); put(tor(.113,.007,5,18),STEEL,x,.74,-.6,undefined,0,HP); });
  put(cy(.13,.13,.62,22),SOOT,1.35,.62,.62,undefined,0,0,HP); rod([1.05,.62,.62],[.72,.58,.86],.035,SOOT,undefined,14); rod([.72,.58,.86],[.7,.58,1.12],.035,SOOT,undefined,14); rod([1.65,.66,.62],[2.0,.86,.4],.035,SOOT,undefined,14);

  // =====================================================================
  // PLATFORM: flat rear guards with folded edges, stowage, tail
  // =====================================================================
  const DK=1.36;
  SIDES.forEach(sd=>{ add(bx(3.3,.1,.09),BLK,-1.98,1.14,sd*FZ);
    // rear guard: flat top dropping at each end
    extrude([[-3.58,1.06],[-3.36,DK],[-.36,DK],[-.16,1.1],[-.175,1.09],[-.37,DK-.016],[-3.35,DK-.016],[-3.565,1.05]],.72,G,sd*.86,undefined,0); add(bx(3.0,.06,.012),G,-1.86,DK-.03,sd*1.222); fuse([-.36,-1.1,-1.86,-2.6,-3.36].map(x=>at(bx(.03,.012,.68),x,DK+.004,sd*.86)),P1); [-.6,-1.78,-3.1].forEach(x=>{ add(bx(.05,.05,.74),BLK,x,DK-.045,sd*.8); beam([x,1.1,sd*.47],[x,DK-.06,sd*.9],.04,.04,BLK); });
    add(bx(3.0,.05,.012),TEAM,-1.86,DK-.03,sd*1.23);
    put(bx(.02,.46,.46),RUB,-3.6,.84,sd*.98); put(bx(.02,.3,.46),RUB,-.15,.98,sd*.98);
    // lamps, reflectors, rear stabiliser jack folded against the frame
    add(bx(.06,.12,.34,.01),BLK,-3.7,1.04,sd*.98); add(bx(.012,.08,.09),TAIL,-3.733,1.04,sd*.9); add(bx(.012,.08,.09),AMB,-3.733,1.04,sd*1.0); add(bx(.012,.08,.07),LAMP,-3.733,1.04,sd*1.09);
    put(cy(.06,.06,.5,18),G,-3.42,.86,sd*.6); put(cy(.036,.036,.16,14),STEEL,-3.42,.55,sd*.6); put(lathe([[0,0],[.12,0],[.125,.015],[.05,.045],[0,.045]],22),STEEL,-3.42,.44,sd*.6); add(bx(.18,.16,.16,.012),BLK,-3.42,1.0,sd*.55); });
  add(bx(3.2,.014,.92),TREADP,-1.98,DK-.05,0); add(bx(.09,.2,2.1,.012),G,-3.66,1.0,0); add(bx(.12,.16,.16,.012),STEEL,-3.74,.98,0); put(tor(.055,.02,8,18),STEEL,-3.84,.98,0,undefined,HP); add(bx(.012,.11,.4),PALE,-3.71,1.02,-.5); bolts(row(-1,1,10,z=>[-3.71,.93,z]),'x',STEEL);
  // lockers and jerry cans on the guards; tools clipped along the edge
  SIDES.forEach(sd=>{ locker(face(-3.05,DK+.13,sd*.7,outward(sd),0),.56,.26,.42,G); });
  [0,1].forEach(i=>{ const z=.78+i*.2; add(bx(.34,.44,.15,.03),E,-.62,DK+.22,z); fuse([-.09,0,.09].map(k=>at(cy(.01,.01,.09,8),-.62+k,DK+.47,z,HP)),E); put(cy(.026,.026,.03,12),STEEL,-.74,DK+.46,z); add(bx(.36,.02,.16),STEEL,-.62,DK+.24,z); });
  { const z=-1.05; rod([-1.5,DK+.02,z],[-.62,DK+.02,z],.016,WOOD); add(bx(.27,.012,.2),STEEL,-.5,DK+.014,z); rod([-1.6,DK+.018,z+.13],[-.5,DK+.018,z+.13],.012,STEEL); [-1.35,-.8].forEach(x=>add(bx(.03,.035,.22),STEEL,x,DK+.015,z+.06)); }

  // =====================================================================
  // LAUNCHER: turntable, traversing base, cradle, forty tubes in four rows
  // =====================================================================
  const T=group(-1.98,DK-.04,0);
  put(cy(.62,.66,.1,40),P1,0,.05,0,T); put(cy(.57,.57,.08,40),STEEL,0,.13,0,T); bolts(Array.from({length:20},(_,i)=>[Math.cos(i*PI/10)*.6,.105,Math.sin(i*PI/10)*.6]),'y',STEEL,T,.012); put(cy(.61,.61,.05,40),G,0,.19,0,T);
  extrude([[-.78,.2],[.7,.2],[.62,.4],[-.3,.46],[-.78,.46]],.84,G,0,T,.02);
  const PX=-.62, PY=.86;
  SIDES.forEach(sd=>{ extrude([[-.86,.22],[-.1,.22],[-.42,.95],[-.8,.95]],.05,G,sd*.45,T,.008); fuse([at(bx(.5,.03,.08),-.5,.5,sd*.5),at(bx(.03,.6,.08),-.62,.56,sd*.5)],G,T); put(cy(.075,.075,.05,22),STEEL,PX,PY,sd*.5,T,HP); });
  { const g=face(.1,.32,.42,0,0,T); locker(g,.5,.2,.12,E); const h=face(.2,.33,-.42,PI,0,T); add(bx(.36,.24,.16,.012),E,0,0,.08,h); put(tor(.1,.01,6,22),STEEL,-.02,0,.21,h); put(cy(.014,.014,.08,10),STEEL,-.02,0,.18,h,HP); fuse([0,1,2].map(i=>({g:bx(.19,.012,.008),m:new THREE.Matrix4().makeTranslation(-.02,0,.21).multiply(new THREE.Matrix4().makeRotationZ(i*PI/3))})),STEEL,h); }
  const B=group(PX,PY,0,T), L0=-.7, L1=2.32, TL=L1-L0, TP=.156, ty=r=>.22+r*TP, tz=c=>(c-4.5)*TP;
  // cradle: longerons, cross members, tray, equilibrator
  SIDES.forEach(sd=>{ add(bx(2.7,.1,.06,.008),G,.8,.02,sd*.4,B); fuse(row(-.4,2.0,6,x=>at(bx(.03,.09,.02),x,.02,sd*.44)),G,B); }); row(-.45,2.05,5,x=>add(bx(.07,.07,1.5,.008),G,x,.09,0,B));
  put(cy(.05,.05,.9,20),GS,.95,-.12,0,B,0,0,HP); rod([.5,-.12,0],[.05,-.42,0],.03,STEEL,B,14); add(bx(.1,.16,.12,.01),G,1.35,-.06,0,B);
  SIDES.forEach(sd=>{ rod([.62-PX*0,-.44,sd*.26],[1.5,-.02,sd*.34],.04,G,B,16); rod([1.1,-.21,sd*.3],[1.6,.02,sd*.35],.025,LAMP,B,14); });
  // tubes: steel, open at both ends, each with a mouth ring and rear contact block
  const ro=.0665, ri=.0612, tubeG=lathe([[ri,.0],[ri,TL],[ro+.004,TL],[ro+.004,TL-.05],[ro,TL-.055],[ro,.09],[ro+.005,.085],[ro+.005,0],[ri,0]],18), boreG=cy(ri,ri,.01,18), TUBE=paint(0x505938,{flatShading:false});
  for(let r=0;r<4;r++) for(let c=0;c<10;c++) put(tubeG,TUBE,L0,ty(r),tz(c),B,0,0,-HP);
  for(let r=0;r<4;r++) fuse(Array.from({length:10},(_,c)=>[at(boreG,L1-.1,ty(r),tz(c),0,0,HP),at(boreG,L0+.03,ty(r),tz(c),0,0,HP)]).flat(),GAP,B);
  // clamping frames: three bolted hoops with spacers between the rows
  [-.42,.8,2.02].forEach(x=>{ const w=5*TP+.02, y0=ty(0)-ro-.012, y1=ty(3)+ro+.012; fuse([at(bx(.07,.02,w*2),x,y0,0),at(bx(.07,.02,w*2),x,y1,0),at(bx(.07,y1-y0,.02),x,(y0+y1)/2,w),at(bx(.07,y1-y0,.02),x,(y0+y1)/2,-w),...[0,1,2].map(r=>at(bx(.05,.014,w*2),x,ty(r)+TP/2,0))],G,B); SIDES.forEach(sd=>{ add(bx(.1,.05,.05,.006),STEEL,x,y1+.012,sd*(w-.03),B); put(tor(.03,.009,6,12),STEEL,x,y1+.045,sd*(w-.03),B); add(bx(.1,.05,.05,.006),STEEL,x,y0-.0,sd*(w-.0),B); }); bolts(row(-.65,.65,8,z=>[x,y1+.014,z]),'y',STEEL,B,.01); });
  // igniter loom along the breeches, sight bracket
  for(let r=0;r<4;r++) cable([[L0+.06,ty(r)+.07,-.76],[L0+.04,ty(r)+.075,-.3],[L0+.04,ty(r)+.075,.3],[L0+.06,ty(r)+.07,.76]],.007,RUB,B,20); SIDES.forEach(sd=>cable([[L0+.06,ty(3)+.07,sd*.76],[L0+.1,ty(1),sd*.81],[L0+.3,.06,sd*.7],[-.1,-.0,sd*.46]],.012,RUB,B,24));
  { rod([.3,.02,-.44],[.3,.02,-.9],.022,STEEL,B,12); add(bx(.12,.16,.1,.012),E,.3,.08,-.92,B); put(cy(.03,.035,.12,16),DARK,.3,.22,-.92,B); add(bx(.08,.07,.06,.01),DARK,.31,.31,-.92,B); add(bx(.006,.03,.03),GLASS,.353,.315,-.92,B); }
  // travel rest at the front of the platform
  SIDES.forEach(sd=>{ beam([-.42,DK-.04,sd*.5],[-.42,2.17,sd*.42],.06,.05,G); rod([-.95,DK-.03,sd*.5],[-.44,1.95,sd*.44],.016,STEEL); }); add(bx(.09,.06,1.0,.01),G,-.42,2.17,0); add(bx(.1,.02,.8),RUB,-.42,2.205,0);
  // ---------- small service fittings ----------
  AX.forEach(x=>SIDES.forEach(sd=>{ put(cy(.075,.075,.09,18),BLK,x+.2,R+.12,sd*.6,undefined,0,0,HP); rod([x+.2,R+.02,sd*.6],[x,R,sd*.62],.016,STEEL); cable([[x+.24,R+.14,sd*.6],[x+.32,R+.28,sd*.52],[x+.3,FY-.04,sd*(FZ+.01)]],.009,RUB,undefined,14); }));   // brake chambers and hoses
  SIDES.forEach(sd=>{ cable([[1.6,FY+.06,sd*(FZ+.02)],[.4,FY+.04,sd*(FZ+.025)],[-1.6,FY+.05,sd*(FZ+.02)],[-3.5,FY+.04,sd*(FZ+.02)]],.009,STEEL,undefined,30);                                   // pipe run on the frame
    bolts(row(.42,1.5,9,x=>[x,CR+.03,sd*1.075]),'z',STEEL,undefined,.007); bolts(row(1.7,3.05,9,x=>[x,1.48,sd*1.16]),'y',STEEL,undefined,.009); bolts(row(-3.3,-.42,16,x=>[x,DK+.004,sd*1.19]),'y',STEEL,undefined,.009);
    grab([1.62,1.55,sd*1.0],[1.62,1.8,sd*1.0],[.06,0,0],STEEL); put(tor(.035,.01,6,14),STEEL,3.55,1.3,sd*1.0,undefined,0,HP); add(bx(.05,.05,.012),TAIL,-3.6,1.14,sd*1.21); add(bx(.07,.04,.03,.006),AMB,1.56,1.62,sd*1.14);
    rod([-3.66,.92,sd*.95],[-3.45,1.1,sd*.6],.014,STEEL); [-.95,-1.55,-2.2].forEach(x=>put(tor(.028,.008,6,12),STEEL,x,DK+.012,sd*1.1,undefined,HP)); });
  fuse(row(-3.4,-.5,18,x=>at(bx(.016,.006,.86),x,DK-.041,0)),TREADP); grab([3.3,1.765,-.12],[3.3,1.765,.12],[0,.04,0],STEEL); put(cy(.03,.03,.03,14),STEEL,2.6,1.835,.0);
}});
