// Israeli cab-over tractor (6x4) with a rounded modern sleeper cab, pulling a 40 ft container on a skeletal trailer.
// Groups: cab (wheel_1..6), airlines (inside cab), trailer (pivot = kingpin; wheel_7..12; container, door_left/door_right hinged at the rear corners).
// The container stands wholly above y = 1.32 and the trailer frame wholly below it, so the game can show the truck with or without its load.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'il-semi', nation:'Israel', name:'Israeli semi', role:'Cab-over semi with a container trailer, carries trade goods between cities', build(K){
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
  // outline given as [z,y], thickness d along +x from x
  function slab(pts,d,x,y,z,mat,par){ const g=memo('s'+pts+d,()=>{ const q=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),{depth:d,bevelEnabled:false}); q.rotateY(HP); return q; }); return add(g,mat,x,y,z,par); }
  // locker door on a side wall: shadow gap, pressed panel, hinges along the top, two latches. s = outward side
  function door(x,y,zf,w,h,s,mat,par,ribs=2){
    add(bx(w+.018,h+.018,.008),GAP,x,y,zf+s*.002,par); add(bx(w,h,.022),mat,x,y,zf+s*.01,par);
    if(ribs) fuse((ribs>1?row(-h*.22,h*.22,ribs,k=>k):[0]).map(k=>at(bx(+(w*.8).toFixed(3),.022,.008),x,y+k,zf+s*.024)),mat,par);
    fuse([-.33,.33].flatMap(k=>[at(cy(.012,.012,.09,8),x+k*w,y+h/2+.004,zf+s*.018,0,0,HP),at(bx(.035,.06,.014),x+k*w,y-h/2+.05,zf+s*.026)]),STEEL,par);
  }
  // louvred panel on a side wall

  // colours: warm white cab over a dark grey chassis, dull sea-green container
  const CW = paint(0xd3cfc2,{roughness:.5,flatShading:false}), CWF = paint(0xd3cfc2,{roughness:.55}), CW2 = paint(0xa9a69a,{roughness:.6}), SEA = paint(0x4a5f57,{roughness:.7}), SEA2 = paint(0x40534b,{roughness:.75}), LET = M(0xd6cfb8,{roughness:.8});
  const BLK = M(0x1d1f20,{roughness:.6}), BLKS = M(0x1d1f20,{roughness:.55,flatShading:false}), GRY = M(0x5b5f60), ALU = M(0x9a9e9f,{roughness:.45,metalness:.35}), FRM = M(0x33322f), PLT = M(0xb0923c,{roughness:.6});
  const AMB = M(0x9a5a1c,{roughness:.4}), REDL = M(0x7a1f18,{roughness:.4});
  const cab = group(); cab.name='cab';
  // group whose pivot is (x,y,z) but whose children are authored in world coordinates
  const pivot = (name,x,y,z,par) => { const g=group(x,y,z,par); g.name=name; return group(-x,-y,-z,g); };
  const KP = 2.98, trl = pivot('trailer',KP,1.25,0,K.root);
  const wall=(x0,x1,y0,y1,z0,z1,m,p,v=0)=>add(bx(+(x1-x0).toFixed(4),+(y1-y0).toFixed(4),+Math.abs(z1-z0).toFixed(4),v),m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);

  // ---------- road wheels: ribbed tyre, ventilated steel disc, nut ring, hub ----------
  const WR=.505; let wn=0;
  const tyre=w=>memo('ty'+w,()=>{ const h=w/2, q=WR, g=.012, p=[[.285,-h*.82],[.31,-h*.95],[.4,-h],[q-.05,-h*.97],[q-.012,-h*.84]]; const n=5; for(let i=0;i<n;i++){ const a=-h*.8+i*h*1.6/n, b=a+h*1.6/n; p.push([q,a+.006],[q,b-.006]); if(i<n-1) p.push([q-g,b-.004],[q-g,b+.004]); } p.push([q-.012,h*.84],[q-.05,h*.97],[.4,h],[.31,h*.95],[.285,h*.82]); return lathe(p,36); });
  const blocks=w=>memo('bl'+w,()=>fuse(Array.from({length:36},(_,i)=>[-1,1].map(s=>({g:bx(.05,.05,.012),m:new THREE.Matrix4().makeRotationY(i/36*PI*2).multiply(at(null,WR-.022,s*w*.425,0).m)}))).flat()));
  const discG=f=>memo('di'+f,()=>lathe([[.29,f<0?.0:.1],[.292,.135],[.27,.14],[.255,.1],[.235,f+.02],[.2,f+.035],[.13,f+.04],[.12,f+.02]],32)), backG=lathe([[.12,-.1],[.25,-.12],[.292,-.12],[.292,-.135]].reverse(),28);
  function wheel(x,s,par,dual,w){ const g=group(x,WR,0,par); g.name='wheel_'+(++wn); const o=group(0,0,0,g); o.rotation.x=s*HP; // local +y = outboard
    const zs=dual?[.77,1.09]:[1.27-w/2-.01], f=dual?-.06:.05;
    zs.forEach(z=>{ add(tyre(w),RUB,0,z,0,o); add(blocks(w),TREAD,0,z,0,o); add(backG,GRY,0,z,0,o); });
    const z=zs[zs.length-1]; add(discG(f),ALU,0,z,0,o); fuse(Array.from({length:10},(_,i)=>{ const a=i/10*PI*2; return at(cy(.02,.02,.006,10),Math.cos(a)*.218,z+f+.03,Math.sin(a)*.218); }),GAP,o); fuse(Array.from({length:10},(_,i)=>{ const a=(i+.5)/10*PI*2; return at(cy(.014,.014,.045,6),Math.cos(a)*.165,z+f+.055,Math.sin(a)*.165); }),STEEL,o);
    put(lathe([[.118,-.02],[.115,.05],[.1,.09],[.05,.1],[0,.1]],22),GRY,0,z+f+.02,0,o); return g; }

  // =====================================================================
  // TRACTOR: 6x4 chassis, front axle under the cab, two drive axles behind
  // =====================================================================
  const XF=6.72, XD=[3.66,2.32], HZ=1.245, CB=5.60;
  SIDES.forEach(s=>{ add(bx(5.95,.27,.08,.01),FRM,4.63,.93,s*.4,cab); bolts(row(1.8,5.4,20,(x)=>x).map((x,i)=>[x,.93+(i%2?.07:-.07),s*.446]),'z',STEEL,cab); fuse([0,1,2].map(k=>at(bx(1.7-k*.3,.022,.09),XF,.74-k*.024,s*.45)),STEEL,cab); [-.8,.8].forEach(k=>add(bx(.08,.2,.1),FRM,XF+k*.95,.82,s*.44,cab)); });
  [1.75,2.99,4.4,5.4,7.35].forEach(x=>add(bx(.1,.22,.76),FRM,x,.93,0,cab));
  [XF,...XD].forEach((x,i)=>{ put(cy(.075,.075,1.9,14),GRY,x,WR+(i?0:-.03),0,cab,HP); if(!i) SIDES.forEach(s=>add(bx(.14,.2,.12,.01),STEEL,x,.6,s*.45,cab)); SIDES.forEach(s=>wheel(x,s,cab,!!i,i?.3:.36)); });
  XD.forEach(x=>{ put(new THREE.SphereGeometry(.24,18,12),GRY,x,WR,0,cab); put(cy(.13,.16,.2,18),GRY,x+.24,WR,0,cab,0,0,HP); SIDES.forEach(s=>{ [-.34,.34].forEach(k=>{ put(cy(.13,.11,.24,18),RUB,x+k,.72,s*.42,cab); put(cy(.135,.135,.02,18),STEEL,x+k,.85,s*.42,cab); }); add(bx(.95,.07,.1,.01),STEEL,x,.58,s*.42,cab); rod([x+.2,.6,s*.5],[x+.40,1.0,s*.46],.035,STEEL,cab,12); }); });
  rod([XD[1]+.3,WR,0],[XD[0]-.2,WR,0],.050,STEEL,cab,14); rod([XD[0]+.3,WR+.02,0],[5.5,.82,0],.055,STEEL,cab,14); add(bx(1.5,.6,.62,.06),FRM,6.2,.95,0,cab);
  // mudguards: one long black guard over both drive wheels each side, flaps
  SIDES.forEach(s=>{ const p=[], a1=XD[0], a0=XD[1], R1=.62; for(let a=10;a<=90;a+=10) p.push([a1+R1*Math.cos(a*PI/180),WR+R1*Math.sin(a*PI/180)]); p.push([a1-.30,WR+.60],[(a0+a1)/2+.12,WR+.44],[(a0+a1)/2-.12,WR+.44],[a0+.30,WR+.60]); for(let a=90;a<=170;a+=10) p.push([a0+R1*Math.cos(a*PI/180),WR+R1*Math.sin(a*PI/180)]);
    const q=p.map(([x,y])=>[x,y-.018]).reverse(); extrude([...p,...q],.66,BLK,s*.93,cab,0); [a1+.30,a1-.30,a0+.30,a0-.30].forEach(x=>rod([x,1.02,s*.44],[x,1.04,s*.75],.018,STEEL,cab)); add(bx(.012,.42,.62),RUB,a0-.62,.42,s*.93,cab); });
  // fuel tank right, silencer and battery box left
  { const x0=4.46, x1=5.62, xm=(x0+x1)/2; add(bx(x1-x0,.58,.6,.1),ALU,xm,.74,.86,cab); [4.68,5.04,5.40].forEach(x=>fuse([at(bx(.05,.6,.012),x,.74,1.166),at(bx(.05,.012,.6),x,1.036,.86)],STEEL,cab)); put(cy(.06,.065,.05,18),BLK,5.22,1.05,.98,cab); fuse(row(4.6,5.4,6,x=>at(bx(.07,.012,.4),x,1.04,.84)),GRY,cab);
    add(bx(.60,.6,.62,.03),BLK,5.32,.75,-.86,cab); fuse(row(-.18,.18,5,k=>at(bx(.50,.02,.012),5.32,.75+k,-1.174)),GRY,cab); add(bx(.52,.56,.6,.03),GRY,4.74,.75,-.86,cab); fuse([-.16,.16].map(k=>at(bx(.03,.5,.012),4.74+k,.75,-1.164)),STEEL,cab); add(bx(1.16,.03,.62),GRY,xm,1.06,-.86,cab); fuse(row(4.6,5.5,7,x=>at(bx(.08,.012,.5),x,1.08,-.86)),BLK,cab);
    SIDES.forEach(s=>[4.62,5.04,5.45].forEach(x=>add(bx(.07,.12,.36,.008),FRM,x,.86,s*.52,cab))); }
  // catwalk, fifth wheel, tail lamps
  add(bx(.95,.03,.72,.005),GRY,4.92,1.09,0,cab); fuse(row(4.52,5.32,7,x=>at(bx(.05,.014,.62),x,1.108,0)),ALU,cab); [KP-.42,KP+.42].forEach(x=>add(bx(.14,.1,.9,.01),STEEL,x,1.09,0,cab)); [-.36,.36].forEach(z=>add(bx(.5,.12,.08,.01),STEEL,KP,1.12,z,cab));
  K.plate([[KP+.45,-.3],[KP+.45,.3],[KP+.2,.44],[KP-.3,.42],[KP-.52,.28],[KP-.12,.07],[KP-.12,-.07],[KP-.52,-.28],[KP-.3,-.42],[KP+.2,-.44]],1.17,1.235,BLK,cab,.01);
  add(bx(.08,.22,2.3,.012),FRM,1.64,.93,0,cab); SIDES.forEach(s=>{ add(bx(.06,.14,.4,.012),BLK,1.59,.93,s*.92,cab); [[-.13,REDL],[-.02,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.1,.09),m,1.558,.93,s*.92+k,cab)); }); add(bx(.012,.11,.5),PLT,1.596,.93,0,cab);

  // =====================================================================
  // CAB: tall sleeper with a softly rounded front, wrap-round windscreen, high roof
  // =====================================================================
  // body levels: [y, front x, half width, depth of the rounded nose]; between them the plan is a superellipse in front and straight behind
  const NE=4.4, LV=[[.98,7.84,1.21,.60],[1.12,7.91,1.24,.62],[1.95,7.95,HZ,.64],[3.02,7.64,1.215,.66],[3.18,7.55,1.205,.70],[3.42,7.36,1.17,.76],[3.64,7.08,1.11,.84],[3.80,6.74,1.03,.86],[3.90,6.34,.92,.80],[3.94,5.98,.80,.56]];
  const BP=[[.33,7.96,1.14,.52],[.42,8.03,1.20,.56],[.60,8.06,1.24,.58],[.92,8.05,1.25,.60],[1.05,7.97,1.248,.62]];
  const lev=(L,y)=>{ let k=0; while(k<L.length-2&&y>L[k+1][0]) k++; const a=L[k],b=L[k+1],t=(y-a[0])/(b[0]-a[0]); return a.map((v,i)=>v+(b[i]-v)*t); };
  const surf=(L,y,t)=>{ const [,xf,w,d]=lev(L,y), c=Math.abs(Math.cos(t*HP)), s=Math.sin(t*HP); return V(xf-d+d*Math.pow(c,2/NE),y,w*Math.sign(s)*Math.pow(Math.abs(s),2/NE)); };
  const mesh=(P,I,mat,par)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); const u=[]; for(let i=0;i<P.length;i+=3) u.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,mat,0,0,0,par); };
  function shell(L,xb,mat,par){ const P=[],I=[],nt=28,m=nt+3; L.forEach(([y,,w])=>{ P.push(xb,y,-w); for(let i=0;i<=nt;i++){ const p=surf(L,y,-1+2*i/nt); P.push(p.x,p.y,p.z); } P.push(xb,y,w); });
    for(let k=0;k<L.length-1;k++) for(let i=0;i<m-1;i++){ const a=k*m+i,b=a+1,c=a+m,d=c+1; I.push(a,c,b,b,c,d); } mesh(P,I,mat,par);
    // lids and back wall, flat
    const C=[],J=[], ring=k=>{ const s=C.length/3, q=P.slice(k*m*3,(k+1)*m*3); C.push(...q); return s; }; const t=ring(L.length-1), b=ring(0); for(let i=1;i<m-1;i++){ J.push(t,t+i+1,t+i); J.push(b,b+i,b+i+1); } const s=C.length/3; L.forEach(([y,,w])=>C.push(xb,y,-w,xb,y,w)); for(let k=0;k<L.length-1;k++){ const a=s+k*2; J.push(a,a+1,a+2,a+1,a+3,a+2); } mesh(C,J,mat,par); }
  // panel laid on the nose between two heights; f(v) gives the t range at height fraction v; edges sink into the body
  function patch(L,y0,y1,f,off,mat,ny=6,nt=16){ const P=[],I=[],m=nt+3; for(let j=-1;j<=ny+1;j++){ const v=Math.min(1,Math.max(0,j/ny)), y=y0+(y1-y0)*v, [a,b]=f(v); for(let i=-1;i<=nt+1;i++){ const u=Math.min(1,Math.max(0,i/nt)), t=a+(b-a)*u, e=.004, p=surf(L,y,t), q=surf(L,y,Math.min(.999,t+e)).sub(surf(L,y,Math.max(-.999,t-e))), r=surf(L,y+e,t).sub(surf(L,y-e,t)), n=r.clone().cross(q).normalize(); if(n.x<0) n.negate(); const rim=(i<0||i>nt||j<0||j>ny); p.addScaledVector(n,rim?-.02:off); P.push(p.x,p.y,p.z); } }
    for(let j=0;j<ny+2;j++) for(let i=0;i<m-1;i++){ const a=j*m+i,b=a+1,c=a+m,d=c+1; I.push(a,c,b,b,c,d); } return mesh(P,I,mat,cab); }
  const band=(L,y0,y1,t,off,mat,ny=1,nt=16)=>patch(L,y0,y1,()=>[-t,t],off,mat,ny,nt), both=(L,y0,y1,f,off,mat,ny=2,nt=6)=>{ patch(L,y0,y1,f,off,mat,ny,nt); patch(L,y0,y1,v=>f(v).map(q=>-q).reverse(),off,mat,ny,nt); };
  shell(LV,CB,CW,cab); shell(BP,7.0,CW,cab);
  // windscreen in a black surround running back into the pillars, wipers
  patch(LV,1.98,3.06,v=>[-.86+.02*v,.86-.02*v],.008,BLKS,8,26); patch(LV,2.06,2.98,v=>[-.70+.02*v,.70-.02*v],.016,mats.glass,8,24);
  { const WS=group(0,0,0,cab); [[-.70,-.10],[.05,.62]].forEach(([a,b])=>{ const p=surf(LV,2.05,.2), x=p.x+.028; put(cy(.02,.024,.04,10),BLK,x-.01,2.04,a,WS,0,0,HP); rod([x,2.045,a],[x-.085,2.33,b],.008,BLK,WS); rod([x-.03,2.14,b-.36],[x-.13,2.50,b+.18],.007,RUB,WS); }); }
  // smoked visor, roof lamps let into the brow, marker lamps
  band(LV,3.10,3.20,.80,.075,BLKS,2,20); both(LV,3.30,3.42,()=>[.22,.44],.010,BLKS); both(LV,3.32,3.40,()=>[.245,.415],.018,LAMP); [-.62,0,.62].forEach(z=>{ const p=surf(LV,3.60,z*.5); add(bx(.07,.035,.11,.008),AMB,p.x-.01,3.60,p.z,cab); });
  // nose: dark grille mask with a painted bar across, slim blades, seams
  patch(LV,1.14,1.60,v=>[-.60-.04*v,.60+.04*v],.010,BLKS,4,20); fuse([1.21,1.29,1.37,1.45,1.53].flatMap(y=>row(-.48,.48,12,t=>t).slice(0,-1).map((t,i)=>{ const a=surf(LV,y,t), b=surf(LV,y,t+.96/11); return {g:bx(+(a.distanceTo(b)+.012).toFixed(3),.030,.030),m:spanM(a,b,V(1,0,0))}; })),GRY,cab); band(LV,1.68,1.74,.52,.010,BLKS,1,18); band(LV,1.895,1.905,.90,.004,GAP,1,24); add(bx(.02,.07,.34,.006),ALU,surf(LV,1.80,0).x+.006,1.80,0,cab);
  // bumper: lower grille, lamp clusters wrapped round the corners, fog lamps, plate, step
  patch(BP,.44,.74,()=>[-.40,.40],.010,BLKS,3,14); fuse([.50,.56,.62,.68].map(y=>at(bx(.03,.020,1.44),8.068,y,0)),GRY,cab); add(bx(.012,.11,.52),PLT,8.080,.86,0,cab); fuse([-.18,-.12,-.03,.03,.12,.18].map((z,i)=>at(bx(.006,.06,i%2?.03:.016),8.087,.86,z)),BLK,cab);
  both(BP,.68,1.0,()=>[.46,.87],.010,BLKS,3,8); both(BP,.76,.92,()=>[.49,.62],.020,LAMP,2,4); both(BP,.76,.92,()=>[.64,.76],.020,LAMP,2,4); both(BP,.945,.975,()=>[.49,.85],.020,PALE,1,8); both(BP,.76,.92,()=>[.78,.845],.020,AMB,2,3); both(BP,.47,.57,()=>[.52,.62],.012,LAMP,1,4); band(BP,.335,.41,.88,.012,BLKS,1,24);
  SIDES.forEach(s=>{ const z=s*HZ, arcP=(r,a0,a1,n=12)=>row(a0,a1,n,a=>[XF+Math.cos(a)*r,WR+Math.sin(a)*r]);
    // sill panel cut round the tyre, entry steps ahead of it
    extrude([[CB+.04,1.02],[CB+.04,.78],...arcP(.62,2.72,.42,14),[7.30,.5],[7.38,.42],[7.42,.42],[7.42,1.02]],.2,CW2,s*(HZ-.11),cab,.012); extrude([...arcP(.60,2.7,.35,14),...arcP(.625,.35,2.7,14)],.4,BLK,s*(HZ-.24),cab,0); cable(arcP(.632,2.6,.44,14).map(([x,y])=>[x,y,z]),.018,BLK,cab,24); [.52,.76].forEach(y=>{ add(bx(.18,.11,.03),GAP,7.30,y+.05,z*.998,cab); add(bx(.18,.022,.12),ALU,7.30,y,s*(HZ-.05),cab); });
    // door seams, windows, handle, hinges, rail, stamped waist line
    fuse([at(bx(.012,1.0,.010),6.36,1.55,z*1.0005),at(bx(.012,.90,.010),7.30,1.50,z*1.0),at(bx(.94,.012,.010),6.83,1.07,z*1.0),at(bx(.012,.98,.010),6.36,2.47,z*.990),at(bx(.66,.012,.010),6.69,2.98,z*.977)],GAP,cab);
    { const sh=(p,d,m)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:.012,bevelEnabled:false}); const o=add(g,m,0,1.95,s*(HZ+d)-.006,cab); o.rotation.x=-s*Math.atan(.03/1.07); return o; }; sh([[6.42,.10],[7.0,.0],[7.30,.05],[7.22,.40],[7.00,.99],[6.42,.99]],.002,BLK); sh([[6.48,.16],[7.0,.065],[7.23,.11],[7.16,.40],[6.95,.93],[6.48,.93]],.008,GLASS); }
    // sleeper: small round-cornered window, locker, vents
    { const w=(x,y,l,h,m,d)=>add(bx(l,h,.014,.004),m,x,y,s*(HZ-.012-(y-1.95)*.028+d),cab); { const o=group(5.98,2.50,s*(HZ+.004),cab); o.rotation.x=-s*Math.atan(.03/1.07); add(bx(.36,.52,.05,.012),BLK,0,0,-s*.030,o); add(bx(.29,.45,.05,.010),GLASS,0,0,-s*.025,o); } fuse([at(bx(.56,.012,.010),5.98,1.10,z),at(bx(.56,.012,.010),5.98,1.58,z),at(bx(.012,.48,.010),5.70,1.34,z),at(bx(.012,.48,.010),6.26,1.34,z)],GAP,cab); add(bx(.10,.03,.02),BLK,5.98,1.51,s*(HZ+.006),cab); }
    add(bx(.20,.045,.03,.01),BLK,6.52,1.86,s*(HZ+.012),cab); [1.28,1.74].forEach(y=>put(cy(.016,.016,.1,10),CW2,7.32,y,s*(HZ+.002),cab)); grab([6.31,1.5,z],[6.31,2.5,s*(HZ-.012)],[0,0,s*.05],BLK,cab); fuse([1.76,1.80].map(y=>at(bx(1.60,.012,.012),6.46,y,z)),CW2,cab);
    wall(CB+.04,7.28,1.655,1.705,z-s*.004,z+s*.006,TEAM,cab);
    // side fins closing the gap to the container, mirrors on two arms, marker lamps
    extrude([[5.22,1.12],[5.62,1.12],[5.62,3.36],[5.50,3.36],[5.22,3.12]],.035,CWF,s*(HZ-.040),cab,.01); extrude([[5.22,1.12],[5.32,1.12],[5.32,3.21],[5.22,3.12]],.040,BLK,s*(HZ-.040),cab,.006); [1.6,2.3,3.0].forEach(y=>rod([5.30,y,s*(HZ-.05)],[5.62,y,s*(HZ-.2)],.012,STEEL,cab));
    rod([7.08,2.88,s*(HZ-.06)],[7.28,2.90,s*(HZ+.18)],.020,BLK,cab); rod([7.24,2.04,s*(HZ-.04)],[7.32,2.10,s*(HZ+.18)],.020,BLK,cab); { const m=group(7.30,2.46,s*(HZ+.17),cab); m.rotation.y=s*.12; add(bx(.12,.50,.23,.03),BLK,0,.20,0,m); add(bx(.12,.28,.23,.03),BLK,0,-.22,0,m); add(bx(.03,.80,.19,.01),CWF,.064,0,0,m); add(bx(.006,.42,.18),GLASS,-.063,.20,0,m); add(bx(.006,.20,.18),GLASS,-.063,-.22,0,m); }
    add(bx(.09,.04,.015),AMB,6.02,.98,s*(HZ+.0),cab); });
  // roof: air deflector up to container height, air-conditioning unit, twin horns, aerials, team panel
  extrude([[5.62,3.90],[6.26,3.90],[6.10,3.955],[5.74,4.00],[5.62,4.00]],1.36,CWF,0,cab,.02); wall(6.16,6.40,3.912,3.945,-.42,.42,TEAM,cab); SIDES.forEach(s=>{ put(lathe([[.012,-.22],[.016,.05],[.03,.14],[.055,.21],[.050,.21],[0,.16]],16),ALU,6.72,3.86,s*.46,cab,0,0,-HP); add(bx(.05,.10,.05),STEEL,6.62,3.81,s*.46,cab); rod([5.95,3.86,s*.72],[5.70,4.10,s*.74],.006,BLK,cab); rod([5.60,1.4,s*.95],[5.60,3.6,s*.95],.02,BLK,cab); });
  // back wall: ribs, connector board, coiled air and power lines to the trailer
  fuse(row(-.95,.95,7,z=>at(bx(.02,2.3,.05),CB-.006,2.35,z)),CW2,cab); add(bx(.06,.22,.7,.01),BLK,CB-.03,1.62,0,cab); [1.2,3.2].forEach(y=>add(bx(.05,.05,.1),STEEL,CB-.02,y,.5,cab));
  const TX=4.86, TB=TX-12.19, Y0=1.332, Y1=Y0+2.59, W=1.219, LEN=TX-TB, MX=(TX+TB)/2;
  const air=group(0,0,0,cab); air.name='airlines'; [[-.24,REDL],[0,mats.dark],[.24,M(0x3f4238)]].forEach(([z,m])=>{ const c=[]; for(let i=0;i<=40;i++){ const t=i/40, a=t*11*PI, r=.05*Math.min(1,8*t,8*(1-t)); c.push([CB-.06-(CB-.06-TX-.05)*t, 1.62-.42*t-.24*Math.sin(t*PI)+r*Math.cos(a), z+r*Math.sin(a)]); } cable(c,.014,m,air,90); });

  // =====================================================================
  // TRAILER: gooseneck skeletal frame on three single-tyred axles
  // =====================================================================
  const fx=(x0,x1,y0,y1,z0,z1,m=FRM,v=.008)=>wall(x0,x1,y0,y1,z0,z1,m,trl,v);
  SIDES.forEach(s=>{ fx(TB+.10,.95,.98,1.27,s*.46,s*.58); fx(.75,TX-.10,1.15,1.27,s*.46,s*.58); extrude([[.55,.98],[.95,.98],[1.55,1.15],[1.55,1.20],[.55,1.20]],.12,FRM,s*.52,trl,0); fuse([at(bx(LEN-.2,.020,.20),MX,1.262,s*.52),at(bx(.95-TB-.1,.020,.20),(TB+1.05)/2,.985,s*.52)],FRM,trl); fuse(row(TB+.5,.6,13,x=>at(bx(.016,.24,.10),x,1.12,s*.60)),FRM,trl);
    // outriggers and side guard bars, marker lamps, reflectors
    [-2.55,-1.35,-.15].forEach(x=>{ fx(x-.05,x+.05,1.06,1.20,s*.58,s*1.16); fx(x-.03,x+.03,.52,1.10,s*1.12,s*1.18,STEEL); }); [.56,.80,1.02].forEach(y=>fx(-2.85,.15,y-.05,y+.05,s*1.17,s*1.20,ALU,.004)); fuse([-2.4,-1.35,-.3].map(x=>at(bx(.10,.05,.014),x,1.02,s*1.205)),AMB,trl);
    // landing legs
    const lz=s*.80; add(bx(.16,.52,.16,.01),GRY,.62,.93,lz,trl); add(bx(.12,.34,.12),STEEL,.62,.56,lz,trl); add(bx(.30,.03,.26,.005),STEEL,.62,.40,lz,trl); fx(.54,.70,1.04,1.18,s*.56,s*.76); rod([.62,.80,lz],[.05,1.08,s*.60],.025,STEEL,trl); });
  // cross members, bolsters with twist locks, rubbing plate, kingpin
  fuse(row(TB+.7,4.2,11,x=>at(bx(.10,.12,.94),x,1.19,0)),FRM,trl); [TX-.10,.55,-.75,TB+.10].forEach((x,i)=>{ fx(x-.09,x+.09,1.13,1.285,-W+.02,W-.02); SIDES.forEach(s=>{ fx(x-.10,x+.10,1.12,1.305,s*(W-.20),s*(W-.01)); if(i===0||i===3){ put(cy(.035,.035,.10,12),STEEL,x,1.07,s*(W-.10),trl); rod([x,1.05,s*(W-.10)],[x+.16,1.05,s*(W-.06)],.012,STEEL,trl); } }); });
  add(bx(1.7,.05,1.2,.01),STEEL,KP+.1,1.262,0,trl); put(cy(.045,.045,.10,12),STEEL,KP,1.20,0,trl); put(cy(.03,.03,1.60,10),STEEL,.62,.95,0,trl,HP); rod([.62,.95,.8],[.62,.95,1.10],.016,STEEL,trl,6); rod([.62,.95,1.09],[.62,.75,1.09],.014,STEEL,trl,6); add(bx(.05,.10,.70,.008),BLK,TX-.02,1.20,0,trl);
  // air tanks, tool box, spare wheel under the frame
  [-2.05,-2.45].forEach(x=>put(cy(.13,.13,.86,18),GRY,x,1.02,0,trl,HP)); { const g=group(-1.45,.92,0,trl); add(tyre(.36),RUB,0,0,0,g); add(backG,GRY,0,0,0,g); put(cy(.27,.27,.05,24),GRY,0,-.06,0,g); [-.35,.35].forEach(k=>{ add(bx(.05,.03,1.1),STEEL,k,-.2,0,g); SIDES.forEach(s=>add(bx(.05,.36,.03),STEEL,k,.0,s*.53,g)); }); } { const g=group(-.45,.90,.84,trl); add(bx(.62,.40,.44,.02),BLK,0,0,0,g); fuse([-.18,.18].map(k=>at(bx(.03,.09,.014),k,.1,.226)),STEEL,g); add(bx(.40,.10,.10),STEEL,0,.18,-.18,g); }
  // bogie: three axles, air bags, single guards
  [-3.74,-5.05,-6.36].forEach(x=>{ put(cy(.07,.07,1.7,14),GRY,x,WR,0,trl,HP); SIDES.forEach(s=>{ wheel(x,s,trl,false,.37); add(bx(.62,.06,.09,.01),STEEL,x+.2,.62,s*.5,trl); add(bx(.09,.38,.1),FRM,x+.48,.82,s*.5,trl); put(cy(.13,.12,.30,18),RUB,x-.2,.80,s*.5,trl); put(cy(.14,.14,.02,18),STEEL,x-.2,.96,s*.5,trl);
    const p=[],q=[]; for(let a=32;a<=148;a+=11.6){ const c=Math.cos(a*PI/180),n=Math.sin(a*PI/180); p.push([x+.6*c,WR+.585*n]); q.unshift([x+.588*c,WR+.572*n]); } extrude([...p,...q],.4,BLK,s*1.03,trl,0); fx(x-.03,x+.03,1.07,1.13,s*.58,s*1.10,STEEL); }); });
  // tail: lamp board, underrun bar, plate, flaps
  { const x=TB+.02; add(bx(.06,.16,2.36,.01),FRM,x,1.10,0,trl); SIDES.forEach(s=>{ add(bx(.05,.14,.46,.01),BLK,x-.05,1.10,s*.94,trl); [[-.15,REDL],[-.03,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.10,.1),m,x-.080,1.10,s*.94+k,trl)); add(bx(.07,.48,.08),FRM,x+.10,.84,s*.52,trl); add(bx(.012,.42,.40),RUB,-7.06,.48,s*1.03,trl); add(bx(.05,.46,.05),STEEL,-7.04,.90,s*1.03,trl); add(bx(.05,.05,.52),STEEL,-7.04,1.10,s*.82,trl); }); add(bx(.1,.12,2.36,.01),FRM,x+.07,.60,0,trl); add(bx(.012,.11,.5),PLT,x-.034,1.10,0,trl); fuse(row(-1.05,1.05,8,z=>at(bx(.008,.08,.14),x+.016,.60,z)),REDL,trl); }

  // =====================================================================
  // CONTAINER: 40 ft corrugated steel box, painted lettering on the sides
  // =====================================================================
  const box40=group(0,0,0,trl); box40.name='container';
  const bw=(x0,x1,y0,y1,z0,z1,m=SEA2,v=.006)=>wall(x0,x1,y0,y1,z0,z1,m,box40,v);
  // corrugated sheet: trapezoid folds along u, standing height h
  const fold=(len,pitch,dep)=>{ const n=Math.round(len/pitch), p=len/n, a=[]; for(let i=0;i<n;i++){ const u=i*p; a.push([u,0],[u+p*.26,0],[u+p*.42,dep],[u+p*.84,dep]); } a.push([len,0]); return a; };
  function sheet(pts,h){ const s=new THREE.Shape([...pts.map(p=>new THREE.Vector2(p[0],p[1])),new THREE.Vector2(pts[pts.length-1][0],-.02),new THREE.Vector2(0,-.02)]); return new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}); }
  bw(TB+.06,TX-.06,Y0+.04,Y1-.06,-W+.07,W-.07,SEA2,0);
  { const f=fold(LEN-.24,.278,.034), g=sheet(f,Y1-Y0-.22); // u -> x, depth -> y, fold -> outwards
    SIDES.forEach(s=>{ const m=add(g,SEA,s>0?TB+.12:TX-.12,Y0+.15,s*(W-.050),box40); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(s,0,0),V(0,0,s),V(0,-1,0))); m.position.y=Y1-.07; });
    const e=add(sheet(fold(2*W-.24,.25,.030),Y1-Y0-.22),SEA,TX-.045,Y1-.07,W-.12,box40); e.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(0,0,-1),V(1,0,0),V(0,-1,0)));
    const r=add(sheet(fold(LEN-.24,.42,.020),2*W-.16),SEA,TB+.12,Y1-.026,-W+.08,box40); r.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(1,0,0),V(0,1,0),V(0,0,1))); }
  SIDES.forEach(s=>{ bw(TB+.02,TX-.02,Y0,Y0+.16,s*(W-.08),s*(W-.002)); bw(TB+.02,TX-.02,Y1-.08,Y1-.004,s*(W-.07),s*(W-.002)); [TB+.075,TX-.075].forEach(x=>{ bw(x-.072,x+.072,Y0+.05,Y1-.05,s*(W-.13),s*(W-.001)); [Y0+.059,Y1-.055].forEach(y=>{ bw(x-.088,x+.088,y-.059,y+.059,s*(W-.16),s*(W+.004),SEA2,.012); put(cy(.034,.034,.012,14),GAP,x,y,s*(W+.004),box40,HP).scale.set(1.5,1,1); }); });
    fuse([-1.0,1.0].map(k=>at(bx(.34,.095,.010),MX+k,Y0+.075,s*(W+.001))),GAP,box40); wall(TB+.20,MX-1.25,Y0+.050,Y0+.100,s*(W-.004),s*(W+.004),TEAM,box40); wall(MX+1.25,TX-.20,Y0+.050,Y0+.100,s*(W-.004),s*(W+.004),TEAM,box40); });
  [TB+.05,TX-.05].forEach(x=>{ bw(x-.045,x+.045,Y0,Y0+.14,-W+.1,W-.1); bw(x-.045,x+.045,Y1-.10,Y1-.004,-W+.1,W-.1); }); wall(1.6,3.2,Y1-.010,Y1+.006,-.36,.36,TEAM,box40);
  // rear doors: ribbed leaves, four lock bars with cams and handles, hinges, gasket line
  SIDES.forEach(s=>{ const d=pivot(s>0?'door_right':'door_left',TB+.01,2.6,s*(W-.12),box40), D=(x0,x1,y0,y1,z0,z1,m,v=.005)=>wall(x0,x1,y0,y1,z0,z1,m,d,v); D(TB-.005,TB+.045,Y0+.14,Y1-.10,s*.010,s*(W-.14),SEA); [Y0+.52,Y0+1.02,Y0+1.52,Y0+2.02].forEach(y=>D(TB-.022,TB+.01,y-.14,y+.14,s*.08,s*(W-.20),SEA)); fuse([.30,.86].flatMap(z=>[rodAt(V(TB-.050,Y0+.06,s*z),V(TB-.050,Y1-.04,s*z),.016,8),...[.30,.85,1.75,2.30].map(k=>at(bx(.045,.05,.09),TB-.040,Y0+k,s*z)),at(bx(.020,.035,.34),TB-.070,Y0+1.10+(z>.5?.14:0),s*(z+(z>.5?-.12:.12))),at(bx(.05,.07,.08),TB-.035,Y0+.075,s*z),at(bx(.05,.07,.08),TB-.035,Y1-.055,s*z)]),ALU,d); fuse([.35,.95,1.65,2.25].map(k=>at(bx(.03,.10,.16),TB-.010,Y0+k,s*(W-.17))),STEEL,d); });
  add(bx(.012,Y1-Y0-.26,.020),RUB,TB-.004,(Y0+Y1)/2+.02,0,box40); { const p=[]; for(let i=0;i<5;i++) p.push(at(bx(.006,.035,.30-(i%3)*.07),TB-.024,Y0+1.90+i*.07+(i>1?.02:0),.58)); fuse(p,LET,box40); }

  // painted word in block letters, stroke outlines in cells one unit high; the letters are listed as they are read, from right to left
  const bar=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]], GL={
    'ה':[.82,[bar(0,.80,.70,1),[[.60,0],[.80,0],[.80,.90],[.70,1],[.60,1]],bar(.02,0,.22,.58)]],
    'ו':[.36,[bar(0,.80,.26,1),[[.14,0],[.34,0],[.34,.90],[.25,1],[.14,1]]]],
    'ב':[.86,[bar(.02,.80,.58,1),[[.50,.10],[.70,.10],[.70,.88],[.58,1],[.50,1]],bar(0,0,.84,.20)]],
    'ל':[.74,[bar(0,.84,.20,1.38),bar(0,.80,.72,1),[[.72,.84],[.52,.84],[.52,.62],[.20,0],[.43,0],[.72,.58]]]],
    'ת':[.90,[bar(.10,.80,.78,1),[[.68,0],[.88,0],[.88,.90],[.78,1],[.68,1]],bar(.18,.10,.38,.90),bar(0,0,.38,.20)]] };
  function word(str,h,x,y,z,s,gap,m,par){ const cs=[...str].reverse(), w=cs.reduce((a,c)=>a+GL[c][0]*h+gap,-gap), L=[]; let u=-w/2; cs.forEach(c=>{ GL[c][1].forEach(p=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([a,b])=>new THREE.Vector2(a*h+u,b*h))),{depth:.026,bevelEnabled:false}); L.push({g,m:new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,s>0?0:PI,0)),V(1,1,1))}); }); u+=GL[c][0]*h+gap; }); return fuse(L,m,par); }
  SIDES.forEach(s=>{ word('הובלות',1.18,MX,Y0+.50,s*(W-.036),s,.24,LET,box40); wall(MX-3.4,MX+3.4,Y0+.30,Y0+.36,s*(W-.036),s*(W-.010),LET,box40);
    { const x=s>0?TX-.95:TB+.95, q=[]; for(let i=0;i<4;i++) q.push(at(bx(.66-(i%2)*.2,.05,.012),x,Y1-.30-i*.09,s*(W-.010))); fuse(q,LET,box40); } });
}});
