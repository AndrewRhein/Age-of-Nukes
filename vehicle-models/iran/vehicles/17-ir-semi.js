// The classic Iranian highway truck: an old round-nosed, bonneted 6x4 tractor in orange-red with chrome, a painted front visor and roof crest, patterned mud flaps, pulling a 40 ft container.
// Groups: cab (wheel_1..6), airlines (inside cab), trailer (pivot = kingpin; wheel_7..12; container, door_left/door_right hinged at the rear corners).
// The container stands wholly above y = 1.32 and the trailer frame wholly below it, so the game can show the truck with or without its load.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-semi', nation:'Iran', name:'Iranian semi', role:'Round-nosed highway truck with a container trailer, carries trade goods between cities', build(K){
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

  // colours: orange-red cab with cream and turquoise paintwork over a dark red chassis, weathered turquoise container
  const RED = paint(0xb0431f,{roughness:.5,flatShading:false}), REDF = paint(0xb0431f,{roughness:.55}), RED2 = paint(0x8a3218,{roughness:.6}), CREAM = paint(0xd8cba6,{roughness:.6}), TURQ = paint(0x2c7f80,{roughness:.6}), SAFF = paint(0xc8932f,{roughness:.6}), NAVY = paint(0x27405e,{roughness:.6}), SEA = paint(0x3a6765,{roughness:.7}), SEA2 = paint(0x305856,{roughness:.75}), LET = M(0xdccfa9,{roughness:.8});
  const CHR = M(0xb4b6b4,{roughness:.28,metalness:.55,flatShading:false});
  const BLK = M(0x1d1f20,{roughness:.6}), BLKS = M(0x1d1f20,{roughness:.55,flatShading:false}), GRY = M(0x5b5f60), ALU = M(0x9a9e9f,{roughness:.45,metalness:.35}), FRM = M(0x4a2a20), PLT = M(0xb0923c,{roughness:.6});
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
    const z=zs[zs.length-1]; add(discG(f),CREAM,0,z,0,o); fuse(Array.from({length:10},(_,i)=>{ const a=i/10*PI*2; return at(cy(.02,.02,.006,10),Math.cos(a)*.218,z+f+.03,Math.sin(a)*.218); }),GAP,o); fuse(Array.from({length:10},(_,i)=>{ const a=(i+.5)/10*PI*2; return at(cy(.014,.014,.045,6),Math.cos(a)*.165,z+f+.055,Math.sin(a)*.165); }),STEEL,o);
    put(lathe([[.118,-.02],[.115,.05],[.1,.09],[.05,.1],[0,.1]],22),REDF,0,z+f+.02,0,o); return g; }

  // ---------- painted patterns: thin flat shapes fused by colour, laid on any panel. local x across, y up, z out ----------
  const poly=(p,d=.012)=>memo('po'+p.map(q=>q.map(v=>v.toFixed(3))),()=>new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1]))),{depth:d,bevelEnabled:false}));
  // paisley (boteh): fat drop with a curled tip; k = -1 mirrors it
  const boteh=(r,k=1)=>{ const p=[]; for(let i=0;i<=14;i++){ const a=PI*1.06+i/14*PI*1.02; p.push([Math.cos(a)*r*.62,Math.sin(a)*r*.62-r*.35]); } p.push([r*.60,r*.12],[r*.40,r*.52],[r*.52,r*.86],[r*.80,r*.80],[r*.56,r*1.10],[r*.12,r*1.0],[-r*.18,r*.62],[-r*.50,r*.10]); return k>0?p:p.map(([x,y])=>[-x,y]).reverse(); };
  const star=(r,n=8,q=.62)=>Array.from({length:n*2},(_,i)=>{ const a=i*PI/n+PI/n/2; return [Math.cos(a)*r*(i%2?q:1),Math.sin(a)*r*(i%2?q:1)]; });
  const dia=(w,h)=>[[-w/2,0],[0,-h/2],[w/2,0],[0,h/2]];
  const paintOn=(list,mat,par)=>fuse(list.map(([p,x,y,z=0])=>at(poly(p),x,y,z)),mat,par);
  // mud flap with a painted border, a paisley and a zigzag foot, facing backwards; x = face, y = middle
  function flap(x,y,w,h,z,par){ add(bx(.014,h,w),RUB,x,y,z,par); const g=group(x-.006,y,z,par); g.rotation.y=-HP; const W=w/2-.03,H=h/2-.03;
    fuse([at(bx(w-.05,.022,.012),0,H,.004),at(bx(w-.05,.022,.012),0,-H,.004),at(bx(.022,h-.06,.012),W,0,.004),at(bx(.022,h-.06,.012),-W,0,.004)],CREAM,g); paintOn([[boteh(.125,1),-.105,.03]].concat([[boteh(.125,-1),.105,.03]]),SAFF,g); paintOn([[boteh(.060,1),-.115,.005,.010],[boteh(.060,-1),.115,.005,.010]],NAVY,g); paintOn(row(-W+.06,W-.06,5,k=>[dia(.075,.075),k,-H+.055]),CREAM,g); }

  // =====================================================================
  // TRACTOR: 6x4 chassis, front axle under the cab, two drive axles behind
  // =====================================================================
  const XF=7.02, XD=[3.66,2.32], CB=5.42;
  SIDES.forEach(s=>{ add(bx(6.30,.27,.08,.01),FRM,4.81,.93,s*.4,cab); bolts(row(1.8,5.4,20,(x)=>x).map((x,i)=>[x,.93+(i%2?.07:-.07),s*.446]),'z',STEEL,cab); fuse([0,1,2].map(k=>at(bx(1.7-k*.3,.022,.09),XF,.74-k*.024,s*.45)),STEEL,cab); [-.8,.8].forEach(k=>add(bx(.08,.2,.1),FRM,XF+k*.95,.82,s*.44,cab)); });
  [1.75,2.99,4.4,5.4,7.90].forEach(x=>add(bx(.1,.22,.76),FRM,x,.93,0,cab));
  [XF,...XD].forEach((x,i)=>{ put(cy(.075,.075,1.9,14),GRY,x,WR+(i?0:-.03),0,cab,HP); if(!i) SIDES.forEach(s=>add(bx(.14,.2,.12,.01),STEEL,x,.6,s*.45,cab)); SIDES.forEach(s=>wheel(x,s,cab,!!i,i?.3:.36)); });
  XD.forEach(x=>{ put(new THREE.SphereGeometry(.24,18,12),GRY,x,WR,0,cab); put(cy(.13,.16,.2,18),GRY,x+.24,WR,0,cab,0,0,HP); SIDES.forEach(s=>{ [-.34,.34].forEach(k=>{ put(cy(.13,.11,.24,18),RUB,x+k,.72,s*.42,cab); put(cy(.135,.135,.02,18),STEEL,x+k,.85,s*.42,cab); }); add(bx(.95,.07,.1,.01),STEEL,x,.58,s*.42,cab); rod([x+.2,.6,s*.5],[x+.40,1.0,s*.46],.035,STEEL,cab,12); }); });
  rod([XD[1]+.3,WR,0],[XD[0]-.2,WR,0],.050,STEEL,cab,14); rod([XD[0]+.3,WR+.02,0],[5.5,.82,0],.055,STEEL,cab,14); add(bx(1.5,.5,.62,.06),FRM,6.9,.92,0,cab);
  // mudguards: one long black guard over both drive wheels each side, flaps
  SIDES.forEach(s=>{ const p=[], a1=XD[0], a0=XD[1], R1=.62; for(let a=10;a<=90;a+=10) p.push([a1+R1*Math.cos(a*PI/180),WR+R1*Math.sin(a*PI/180)]); p.push([a1-.30,WR+.60],[(a0+a1)/2+.12,WR+.44],[(a0+a1)/2-.12,WR+.44],[a0+.30,WR+.60]); for(let a=90;a<=170;a+=10) p.push([a0+R1*Math.cos(a*PI/180),WR+R1*Math.sin(a*PI/180)]);
    const q=p.map(([x,y])=>[x,y-.018]).reverse(); extrude([...p,...q],.66,REDF,s*.93,cab,0); [a1+.30,a1-.30,a0+.30,a0-.30].forEach(x=>rod([x,1.02,s*.44],[x,1.04,s*.75],.018,STEEL,cab)); flap(a0-.62,.42,.62,.46,s*.93,cab); });
  // fuel tank right, silencer and battery box left
  { const x0=4.46, x1=5.62, xm=(x0+x1)/2; add(bx(x1-x0,.58,.6,.1),M(0x6f7375,{roughness:.5,metalness:.3}),xm,.74,.86,cab); [4.68,5.04,5.40].forEach(x=>fuse([at(bx(.05,.6,.012),x,.74,1.166),at(bx(.05,.012,.6),x,1.036,.86)],STEEL,cab)); put(cy(.06,.065,.05,18),BLK,5.22,1.05,.98,cab); fuse(row(4.6,5.4,6,x=>at(bx(.07,.012,.4),x,1.04,.84)),GRY,cab);
    add(bx(.60,.6,.62,.03),BLK,5.32,.75,-.86,cab); fuse(row(-.18,.18,5,k=>at(bx(.50,.02,.012),5.32,.75+k,-1.174)),GRY,cab); add(bx(.52,.56,.6,.03),GRY,4.74,.75,-.86,cab); fuse([-.16,.16].map(k=>at(bx(.03,.5,.012),4.74+k,.75,-1.164)),STEEL,cab); add(bx(1.16,.03,.62),GRY,xm,1.06,-.86,cab); fuse(row(4.6,5.5,7,x=>at(bx(.08,.012,.5),x,1.08,-.86)),BLK,cab);
    SIDES.forEach(s=>[4.62,5.04,5.45].forEach(x=>add(bx(.07,.12,.36,.008),FRM,x,.86,s*.52,cab))); }
  // catwalk, fifth wheel, tail lamps
  add(bx(.95,.03,.72,.005),GRY,4.92,1.09,0,cab); fuse(row(4.52,5.32,7,x=>at(bx(.05,.014,.62),x,1.108,0)),ALU,cab); [KP-.42,KP+.42].forEach(x=>add(bx(.14,.1,.9,.01),STEEL,x,1.09,0,cab)); [-.36,.36].forEach(z=>add(bx(.5,.12,.08,.01),STEEL,KP,1.12,z,cab));
  K.plate([[KP+.45,-.3],[KP+.45,.3],[KP+.2,.44],[KP-.3,.42],[KP-.52,.28],[KP-.12,.07],[KP-.12,-.07],[KP-.52,-.28],[KP-.3,-.42],[KP+.2,-.44]],1.17,1.235,BLK,cab,.01);
  add(bx(.08,.22,2.3,.012),FRM,1.64,.93,0,cab); SIDES.forEach(s=>{ add(bx(.06,.14,.4,.012),BLK,1.59,.93,s*.92,cab); [[-.13,REDL],[-.02,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.1,.09),m,1.558,.93,s*.92+k,cab)); }); add(bx(.012,.11,.5),PLT,1.596,.93,0,cab);
  // =====================================================================
  // CAB: short round-shouldered steel cab behind a snub bonnet with swept fenders
  // =====================================================================
  // smooth skin through closed rings; ends capped flat
  function shell(R,mat,par,cap0=true,cap1=true){ const n=R[0].length, P=[], I=[]; R.forEach(r=>r.forEach(p=>P.push(...p))); for(let k=0;k<R.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, a=k*n+i, b=k*n+j, c=a+n, d=b+n; I.push(a,b,c,b,d,c); }
    const add1=(I)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setIndex(I); g.computeVertexNormals(); const u=[]; for(let i=0;i<P.length;i+=3) u.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return add(g,mat,0,0,0,par); };
    add1(I); const C=[]; if(cap0) for(let i=1;i<n-1;i++) C.push(0,i+1,i); if(cap1){ const o=(R.length-1)*n; for(let i=1;i<n-1;i++) C.push(o,o+i,o+i+1); } if(C.length) add1(C); }
  // plan ring of a body with rounded corners at height y: back x0, front x1, half width w, front radius rf, back radius rb
  const plan=(y,x0,x1,w,rf,rb)=>{ const p=[]; [[x1-rf,w-rf,0,rf],[x0+rb,w-rb,1,rb],[x0+rb,-w+rb,2,rb],[x1-rf,-w+rf,3,rf]].forEach(([cx,cz,q,r])=>{ for(let i=0;i<=6;i++){ const a=(q+i/6)*HP; p.push([cx+r*Math.cos(a),y,cz+r*Math.sin(a)]); } }); return p.reverse(); };
  const HW=1.17, YB=1.02, YW=1.86, YR=2.66, XW=6.80, XR=6.56, RW=1.07;
  shell([plan(YB,CB+.02,XW,HW-.03,.10,.08),plan(YB+.05,CB,XW,HW,.12,.10),plan(YW-.06,CB,XW,HW,.14,.10),plan(YW,CB,XW-.01,HW-.008,.16,.10),plan(YR-.10,CB+.04,XR,RW,.22,.16),plan(YR,CB+.07,XR-.05,RW-.05,.24,.18),plan(YR+.07,CB+.16,XR-.16,RW-.15,.26,.20),plan(YR+.11,CB+.34,XR-.36,RW-.36,.26,.20)],RED,cab);
  const SA=Math.atan((HW-RW)/(YR-.10-YW)), WA=Math.atan2(XW-XR,YR-.10-YW);
  // cream band below the belt line with a chrome strip each side of it, team stripe under the door sill
  SIDES.forEach(s=>{ wall(CB+.10,XW-.16,1.66,1.80,s*(HW-.002),s*(HW+.006),CREAM,cab); [1.655,1.805].forEach(y=>wall(CB+.08,XW-.14,y-.009,y+.009,s*(HW-.002),s*(HW+.014),CHR,cab)); wall(CB+.10,XW-.46,1.115,1.165,s*(HW-.002),s*(HW+.010),TEAM,cab); });
  // windscreen: wide curved-corner pane in a rubber seal, thin centre bar, wipers; small wrap panes in the corners
  { const WS=group((XW+XR)/2+.004,(YW+YR-.10)/2,0,cab); WS.rotation.z=WA; const rr=(w,h,r,d)=>{ const p=[]; [[w-r,h-r,0],[-w+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]].forEach(([a,b,q])=>{ for(let i=0;i<=4;i++) p.push([a+r*Math.cos((q+i/4)*HP),b+r*Math.sin((q+i/4)*HP)]); }); return poly(p,d); };
    put(rr(.86,.325,.10,.020),RUB,.0,0,0,WS,0,HP); put(rr(.83,.295,.08,.014),GLASS,.012,0,0,WS,0,HP); add(bx(.016,.60,.030),CHR,.024,0,0,WS); [-.45,.45].forEach(z=>{ put(cy(.016,.020,.03,10),DARK,.02,-.335,z-.1,WS,0,0,HP); rod([.034,-.33,z-.1],[.034,.02,z+.14],.007,DARK,WS); rod([.032,-.14,z-.02],[.032,.18,z+.26],.007,RUB,WS); });
    // fringe of little tassels hanging inside along the top of the screen
    fuse(row(-.76,.76,20,z=>at(bx(.008,.050,.040),.030,.262,z)),SAFF,WS); add(bx(.010,.022,1.60),RED2,.032,.292,0,WS); }
  // doors, side glass, rear quarter pane, handles, hinges, steps, fuel filler
  SIDES.forEach(s=>{ const L=group(0,0,s*HW,cab), U=group(0,YW,s*(HW-.006),cab); U.rotation.x=-s*SA; const ol=(p,d)=>{ const g=poly(p,d); return g; }, lay=(p,d,m,z,g)=>{ const q=add(ol(p,d),m,0,0,s>0?z:-z-d,g); return q; };
    lay([[5.62,1.10],[6.20,1.10],[6.42,1.26],[6.50,1.46],[6.50,1.85],[5.62,1.85]],.006,GAP,.0,L); lay([[5.632,1.112],[6.195,1.112],[6.41,1.268],[6.488,1.465],[6.488,1.85],[5.632,1.85]],.012,REDF,.0,L); wall(5.64,6.48,1.66,1.80,s*(HW+.002),s*(HW+.016),CREAM,cab); [1.655,1.805].forEach(y=>wall(5.64,6.48,y-.009,y+.009,s*(HW+.0),s*(HW+.022),CHR,cab)); wall(5.66,6.18,1.115,1.165,s*(HW+.0),s*(HW+.018),TEAM,cab);
    wall(5.60,6.52,1.836,1.862,s*(HW-.03),s*(HW+.020),RUB,cab); lay([[5.64,.04],[6.50,.04],[6.34,.62],[5.64,.62]],.012,RUB,.0,U); lay([[5.675,.075],[6.455,.075],[6.315,.585],[5.675,.585]],.012,GLASS,.006,U); add(bx(.020,.52,.012),RUB,6.20,.33,s*.016,U); 
    add(bx(.15,.030,.030,.006),CHR,5.74,1.60,s*.024,L); fuse([1.28,1.60].map(y=>at(cy(.018,.018,.10,10),6.50,y,s*.012)),REDF,L); grab([5.56,1.50,s*.0],[5.56,2.10,s*-.02],[0,0,s*.06],CHR,L);
    // painted door panel: cream frame, paisley pair round an eight-pointed star
    { const D=group(6.02,1.40,s*(HW+.013),cab); if(s<0) D.rotation.y=PI; const k=s; fuse([at(bx(.62,.020,.010),0,.205,.004),at(bx(.62,.020,.010),0,-.205,.004),at(bx(.020,.41,.010),.30,0,.004),at(bx(.020,.41,.010),-.30,0,.004)],CREAM,D); paintOn([[star(.105),0,0]],SAFF,D); paintOn([[star(.058),0,0,.008]],TURQ,D); paintOn([[boteh(.105,1),-.195,-.01],[boteh(.105,-1),.195,-.01]],CREAM,D); paintOn([[boteh(.052,1),-.203,-.030,.008],[boteh(.052,-1),.203,-.030,.008]],TURQ,D); }
    // steps: two treads in a painted skirt between fender and tank
    add(bx(.52,.40,.10,.02),RED2,6.12,.84,s*1.02,cab); [.52,.78].forEach(y=>{ add(bx(.46,.026,.20),STEEL,6.06,y,s*1.08,cab); fuse(row(-.18,.18,6,q=>at(bx(.016,.012,.19),6.06+q,y+.018,s*1.08)),CHR,cab); }); [-.2,.2].forEach(k=>rod([6.06+k,.52,s*1.0],[6.06+k,1.02,s*1.0],.016,STEEL,cab));
    // mirrors: tall chrome-backed pairs on tube arms
    rod([6.62,1.95,s*1.12],[6.92,1.98,s*1.33],.012,CHR,cab); rod([6.52,2.50,s*1.06],[6.92,2.46,s*1.33],.012,CHR,cab); rod([6.92,1.94,s*1.33],[6.92,2.50,s*1.33],.011,CHR,cab); put(bx(.045,.40,.20,.016),CHR,6.93,2.22,s*1.335,cab,0,s*.2); put(bx(.008,.35,.165),GLASS,6.902,2.22,s*1.330,cab,0,s*.2); });
  // ---------- bonnet: snub, domed, narrowing to a flat round-cornered nose ----------
  const XN=8.12, bw2=x=>{ const t=Math.max(0,(x-6.74)/(XN-6.74)); return .80-.16*Math.pow(t,1.5)-(t>.9?.05*Math.pow((t-.9)/.1,2):0); }, bt=x=>{ const t=Math.max(0,(x-6.74)/(XN-6.74)); return 1.86-.13*t-.09*t*t-(t>.86?.11*Math.pow((t-.86)/.14,2):0); };
  const bon=(x,o=0)=>{ const w=bw2(x)+o, t=bt(x)+o, y0=.92, p=[]; for(let i=0;i<=22;i++){ const a=PI-i/22*PI, c=Math.cos(a), q=Math.sin(a), e=2/3.4; p.push([x,y0+(t-y0)*(Math.pow(Math.abs(q),e)),Math.sign(c)*w*Math.pow(Math.abs(c),e)]); } return p; };
  shell([6.70,6.9,7.1,7.3,7.5,7.7,7.85,7.95,8.03,8.08,XN].map(x=>bon(x)),RED,cab,false,true);
  // centre hinge strip, side louvres, bonnet catches, chrome spear along each flank
  { const top=[]; for(let i=0;i<8;i++){ const x=6.80+i*.17; top.push(rodAt(V(x,bt(x)-.002,0),V(x+.17,bt(x+.17)-.002,0),.013,6)); } fuse(top,CHR,cab); put(lathe([[0,.10],[.018,.07],[.026,.0],[.030,-.02],[0,-.03]],14),CHR,8.02,bt(8.02)+.05,0,cab); 
    SIDES.forEach(s=>{ const z=x=>s*(bw2(x)-.004); fuse(row(6.92,7.42,8,x=>at(bx(.026,.20,.030),x,1.56,z(x),0,s*.0,-.18)),GAP,cab); fuse(row(6.95,7.45,8,x=>at(bx(.016,.21,.034),x-.006,1.56,z(x)+s*.004,0,0,-.18)),RED2,cab); fuse([7.60,6.84].map(x=>at(bx(.05,.09,.03),x,1.50,z(x)+s*.006)),CHR,cab); }); }
  // grille: wide rounded chrome frame, dark well, horizontal chrome bars, painted cream surround
  { const NF=group(XN,1.27,0,cab); NF.rotation.y=HP; const oval=(w,h,e=3.2)=>Array.from({length:32},(_,i)=>{ const a=i/32*PI*2, c=Math.cos(a), q=Math.sin(a); return [Math.sign(c)*w*Math.pow(Math.abs(c),2/e),Math.sign(q)*h*Math.pow(Math.abs(q),2/e)]; });
    add(poly(oval(.555,.300),.012),CREAM,0,-.02,0,NF); add(poly(oval(.520,.265),.030),CHR,0,-.02,0,NF); add(poly(oval(.485,.232),.034),GAP,0,-.02,0,NF); fuse(row(-.185,.145,8,y=>{ const w=.475*Math.pow(1-Math.pow(Math.abs(y+.02)/.232,3.2),1/3.2); return at(bx(+(w*2).toFixed(3),.017,.020),0,y,.040); }),CHR,NF); fuse([-.24,0,.24].map(x=>at(bx(.014,.42,.016),x,-.02,.036)),CHR,NF); }
  // ---------- fenders: swept pontoons over the front wheels, chrome lamp bezels ----------
  const FT=x=>{ const k=[[6.30,1.06],[6.46,1.26],[6.66,1.39],[6.90,1.45],[7.16,1.46],[7.44,1.42],[7.70,1.33],[7.90,1.19],[8.02,1.02],[8.06,.90]]; for(let i=0;i<k.length-1;i++) if(x<=k[i+1][0]) return k[i][1]+(k[i+1][1]-k[i][1])*(x-k[i][0])/(k[i+1][0]-k[i][0]); return .9; };
  const FB=x=>{ const d=Math.abs(x-XF); return d<.62?Math.max(.70,WR+Math.sqrt(.62*.62-d*d)):.70; };
  SIDES.forEach(s=>{ const Zo=1.20, Zi=.50, sec=x=>{ const t=FT(x), b=Math.min(FB(x),t-.05), h=t-b, r=[[Zi,b],[Zi,t+.02],[.78,t+.01],[.95,t-.012],[1.07,t-.05*Math.min(1,h/.2)],[1.15,t-.13*Math.min(1,h/.24)],[1.19,t-.22*Math.min(1,h/.34)],[Zo,b+.04*Math.min(1,h/.3)],[Zo-.02,b]]; const q=r.map(([z,y])=>[x,y,s*z]); return s>0?q.reverse():q; };
    const xs=[]; for(let x=6.30;x<8.061;x+=.055) xs.push(x); xs.push(8.06); shell(xs.map(sec).map(r=>r.slice().reverse()),RED,cab);
    // wheel-arch lip in chrome, headlamp in a deep chrome bezel, amber lamp on top, marker whisker
    const lip=[]; for(let a=8;a<=172;a+=8){ const c=Math.cos(a*PI/180), n=Math.sin(a*PI/180); lip.push([XF+.625*c,WR+.625*n,s*(Zo+.002)]); } cable(lip,.014,CHR,cab,40);
    const lx=8.055, ly=1.085, lz=s*.92; put(lathe([[0,-.34],[.08,-.32],[.128,-.16],[.140,.03],[.150,.045],[.140,.060],[.112,.062],[.108,.050]],26),CHR,lx,ly,lz,cab,0,0,-HP); put(lathe([[.112,.040],[.095,.062],[.05,.080],[0,.086]],22),LAMP,lx,ly,lz,cab,0,0,-HP); put(cy(.052,.060,.06,16),CHR,7.74,FT(7.74)+.02,s*.98,cab); put(lathe([[.048,0],[.040,.045],[0,.062]],16),AMB,7.74,FT(7.74)+.048,s*.98,cab); put(cy(.009,.009,.44,8),CHR,7.86,1.42,s*1.12,cab); put(new THREE.SphereGeometry(.026,10,8),CREAM,7.86,1.65,s*1.12,cab); });
  // bumper: heavy steel channel with turned-back ends, chrome top edge, painted diamonds, plate, fog lamps, tow eyes
  { const q=[[8.10,-1.23],[8.24,-1.05],[8.27,-.60],[8.27,.60],[8.24,1.05],[8.10,1.23],[7.94,1.24],[7.94,1.19],[8.06,1.16],[8.14,1.0],[8.14,-1.0],[8.06,-1.16],[7.94,-1.19],[7.94,-1.24]]; K.plate(q,.56,.86,CREAM,cab,.012); K.plate(q.map(([x,z])=>[x+.006,z]),.858,.880,CHR,cab,.004); K.plate(q.map(([x,z])=>[x+.006,z]),.540,.562,CHR,cab,.004);
    const B=group(8.275,.71,0,cab); B.rotation.y=HP; const ks=[-.52,-.38,.38,.52]; paintOn(ks.map((k,i)=>[dia(.13,.20),k,0]),TURQ,B); paintOn(ks.map(k=>[dia(.06,.095),k,0,.008]),SAFF,B); add(bx(.012,.115,.52),PLT,8.285,.71,0,cab); SIDES.forEach(s=>{ put(lathe([[0,-.06],[.06,-.05],[.078,.01],[.074,.022],[0,.030]],18),CHR,8.27,.71,s*.80,cab,0,0,-HP); put(cy(.062,.062,.010,16),AMB,8.304,.71,s*.80,cab,0,0,HP); [-.025,.025].forEach(k=>add(bx(.12,.10,.020),STEEL,8.27,.50,s*.42+k,cab)); add(bx(.24,.12,.08),FRM,7.98,.76,s*.40,cab); }); }
  // ---------- painted front visor: tilted board over the screen with triangles, diamonds and a scalloped edge ----------
  { const VZ=1.09, VS=group(6.60,2.60,0,cab); VS.rotation.z=-.50; add(bx(.42,.018,VZ*2,.004),REDF,.17,.0,0,VS); fuse([at(bx(.020,.024,VZ*2),.38,0,0),at(bx(.020,.024,VZ*2),-.03,.004,0)],CHR,VS);
    const F2=group(.17,.010,0,VS); F2.rotation.set(-HP,0,-HP,'YXZ'); F2.rotation.set(0,0,0); const lay=(p,x,z,y=0)=>({g:poly(p),m:new THREE.Matrix4().makeTranslation(x,.008+y,z).multiply(new THREE.Matrix4().makeBasis(V(0,0,1),V(-1,0,0),V(0,-1,0)))});
    fuse(row(-.98,.98,11,z=>lay([[-.085,-.07],[.085,-.07],[0,.10]],.29,z,.004)),CREAM,VS); fuse(row(-.88,.88,10,z=>lay(dia(.13,.15),.10,z,.004)),TURQ,VS); fuse(row(-.88,.88,10,z=>lay(dia(.06,.075),.10,z,.012)),SAFF,VS); fuse(row(-.99,.99,14,z=>lay([[-.066,.03],[-.05,-.03],[0,-.058],[.05,-.03],[.066,.03]],.40,z,-.012)),SAFF,VS); [-.80,0,.80].forEach(z=>rod([.05,-.01,z],[.10,-.20,z*.98],.009,CHR,VS));
    // cab roof crest: arched board on two stays, turquoise arches in a cream frame, five amber lamps on the rim
    const CX=6.30, C0=YR+.10, prof=[]; for(let i=0;i<=20;i++){ const z=-1+i/10; prof.push([z*1.02,.30+.17*Math.pow(Math.cos(z*HP),.8)]); } const O=[[-1.02,0],[1.02,0],...prof.slice().reverse()], CR=group(CX,C0,0,cab); CR.rotation.y=HP; CR.rotation.order='YXZ'; CR.rotation.x=-.10;
    add(poly(O,.030),REDF,0,0,0,CR); const inn=O.map(([x,y])=>[x*.962,.025+y*.90]); add(poly(inn,.010),CREAM,0,0,.028,CR); add(poly(O.map(([x,y])=>[x*.935,.045+y*.82]),.010),TURQ,0,0,.034,CR);
    const arch2=(w,h)=>[[-w/2,0],[w/2,0],[w/2,h*.55],[w*.32,h*.80],[0,h],[-w*.32,h*.80],[-w/2,h*.55]]; paintOn([-.80,-.60,-.40,.40,.60,.80].map(x=>[arch2(.155,.26),x,.05,.040]),CREAM,CR); paintOn([-.80,-.60,-.40,.40,.60,.80].map(x=>[arch2(.095,.17),x,.07,.048]),RED2,CR); paintOn([[star(.165,8,.70),0,.225,.040]],SAFF,CR); paintOn([[star(.105,8,.70),0,.225,.048]],CREAM,CR); paintOn([[star(.055,8,.70),0,.225,.056]],RED2,CR); paintOn([[boteh(.10,1),-.235,.17,.040],[boteh(.10,-1),.235,.17,.040]],CREAM,CR);
    [-.86,-.44,0,.44,.86].forEach(z=>{ const y=.30+.17*Math.pow(Math.cos(z/1.02*HP),.8); put(cy(.030,.036,.05,12),CHR,z,y+.015,.016,CR); put(lathe([[.030,0],[.026,.030],[0,.042]],12),AMB,z,y+.038,.016,CR); }); SIDES.forEach(s=>rod([-.0+CX-.02,C0+.26,s*.80],[CX-.42,C0-.02,s*.74],.012,CHR,cab)); }
  // roof rack behind the crest: tube rails, bedding roll, water can, twin chrome horns; team panel on the roof
  { const y=YR+.11; [.14,.24].forEach(k=>{ fuse([rodAt(V(5.60,y+k,-.86),V(6.18,y+k,-.86),.012,8),rodAt(V(5.60,y+k,.86),V(6.18,y+k,.86),.012,8),rodAt(V(5.60,y+k,-.86),V(5.60,y+k,.86),.012,8)],CHR,cab); }); fuse([[5.60,-.86],[5.89,-.86],[6.18,-.86],[5.60,.86],[5.89,.86],[6.18,.86],[5.60,-.3],[5.60,.3]].map(([x,z])=>rodAt(V(x,y-.10,z),V(x,y+.25,z),.012,8)),CHR,cab); fuse([5.64,5.80,5.96,6.12].map(x=>at(bx(.05,.018,1.74),x,y+.02,0)),STEEL,cab);
    put(cy(.13,.13,1.0,18),CANV2,5.78,y+.155,-.26,cab,HP); fuse([-.56,-.26,.04].map(z=>at(tor(.133,.010,5,18),5.78,y+.155,z)),RED2,cab); add(bx(.34,.24,.44,.03),TURQ,5.82,y+.145,.55,cab); put(cy(.04,.04,.05,12),STEEL,5.90,y+.285,.55,cab); add(bx(.30,.012,.62),TEAM,6.04,y+.036,-.20,cab);
    SIDES.forEach(s=>{ put(lathe([[.014,-.26],[.018,.05],[.034,.16],[.066,.24],[.060,.24],[0,.18]],16),CHR,6.44,y+.02,s*.34,cab,0,0,-HP); add(bx(.05,.10,.05),STEEL,6.34,y-.04,s*.34,cab); }); whipA(5.52,YR-.02,-1.02); }
  function whipA(x,y,z){ put(cy(.018,.022,.10,10),DARK,x,y,z,cab); put(cy(.003,.005,.95,6),DARK,x-.02,y+.5,z,cab); }
  // back of the cab: window with bars, chrome exhaust stack with a perforated guard, cooler, painted board
  { add(bx(.012,.42,1.0,.004),RUB,CB+.012,2.22,0,cab); add(bx(.012,.36,.94),GLASS,CB+.004,2.22,0,cab); fuse([-.3,0,.3].map(z=>at(bx(.016,.42,.02),CB-.004,2.22,z)),CHR,cab); const E=group(CB-.004,1.36,.52,cab); E.rotation.y=-HP; [0].forEach(()=>{ add(bx(.86,.34,.010),CREAM,-.52,.0,.002,E); paintOn([[star(.13),-.52,0,.006]],RED2,E); paintOn([[star(.07),-.52,0,.014]],SAFF,E); paintOn([[boteh(.10,1),-.78,-.01,.006],[boteh(.10,-1),-.26,-.01,.006]],TURQ,E); });
    const ex=5.26, ez=.98; rod([ex,1.10,ez],[ex,3.42,ez],.055,CHR,cab,16); put(cy(.055,.055,.18,16),CHR,ex-.05,3.47,ez,cab,0,0,.6); put(cy(.098,.098,1.25,20),CHR,ex,2.05,ez,cab); fuse(row(1.52,2.58,8,y=>at(tor(.100,.007,5,18),ex,y,ez,HP)),STEEL,cab); [1.55,2.50].forEach(y=>add(bx(.16,.04,.05),STEEL,ex+.10,y,ez,cab)); rod([ex,1.12,ez],[ex-.05,.86,.62],.05,SOOT,cab,12);
    put(cy(.085,.085,1.10,18),RED2,5.28,2.20,-.98,cab); put(lathe([[.085,0],[.15,.02],[.15,.16],[.10,.21],[0,.23]],20),CHR,5.28,2.74,-.98,cab); [1.80,2.55].forEach(y=>add(bx(.16,.04,.05),STEEL,5.38,y,-.98,cab)); put(cy(.13,.13,.46,20),RED2,5.28,1.44,-.98,cab); }
  // back wall: small window, ribs, connector board, coiled air and power lines to the trailer
   add(bx(.06,.22,.7,.01),BLK,CB-.03,1.62,0,cab); 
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
  { const x=TB+.02; add(bx(.06,.16,2.36,.01),FRM,x,1.10,0,trl); SIDES.forEach(s=>{ add(bx(.05,.14,.46,.01),BLK,x-.05,1.10,s*.94,trl); [[-.15,REDL],[-.03,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.10,.1),m,x-.080,1.10,s*.94+k,trl)); add(bx(.07,.48,.08),FRM,x+.10,.84,s*.52,trl); flap(-7.06,.46,.44,.52,s*1.03,trl); add(bx(.05,.46,.05),STEEL,-7.04,.90,s*1.03,trl); add(bx(.05,.05,.52),STEEL,-7.04,1.10,s*.82,trl); }); add(bx(.1,.12,2.36,.01),FRM,x+.07,.60,0,trl); add(bx(.012,.11,.5),PLT,x-.034,1.10,0,trl); fuse(row(-1.05,1.05,8,z=>at(bx(.008,.08,.14),x+.016,.60,z)),REDL,trl); }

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

  // painted word, already joined and in reading order from left to right as it appears; each part = outline followed by its holes, 100 units = 1 letter height
  const [WL,WG]=[326,[[[80,3,72,-4,56,-9,40,-11,21,-9,10,-2,6,9,9,20,27,20,24,15,25,5,33,2,46,2,61,7,65,11,63,15,46,23,41,28,40,33,43,40,50,44,57,46,71,46,77,44,83,39,86,32,71,32,69,34,60,35,57,31,72,25,78,20,82,11,82,7]],[[141,1,138,-5,131,-14,121,-19,107,-23,88,-24,88,-12,111,-9,122,0,125,6,125,21,123,27,140,27,143,18,148,13,155,12,155,0]],[[171,-10,178,-10,178,-17,171,-17]],[[182,10,180,4,176,1,153,0,153,12,161,13,165,18,166,29,183,29]],[[222,0,225,6,225,21,223,27,240,27,243,14,242,3,238,-5,231,-14,221,-19,207,-23,188,-24,188,-12,211,-9]],[[258,76,276,76,276,18,281,13,289,12,289,0,266,1,262,4,259,10]],[[305,-10,312,-10,312,-17,305,-17]],[[316,10,314,4,310,1,287,0,287,12,295,13,299,18,300,29,317,29]]]];
  const fa=memo('fa',()=>fuse(WG.map(c=>{ const v=p=>Array.from({length:p.length/2},(_,i)=>new THREE.Vector2(p[2*i]-WL/2,p[2*i+1])), sh=new THREE.Shape(v(c[0])); c.slice(1).forEach(h=>sh.holes.push(new THREE.Path(v(h)))); return at(new THREE.ExtrudeGeometry(sh,{depth:1,bevelEnabled:false}),0,0,0); })));
  SIDES.forEach(s=>{ const z=s*(W-.036), F=Y0+.98, m=add(fa,LET,MX,F,z,box40); m.scale.set(.0128,.0128,.026); m.rotation.y=s>0?0:PI;
    // border: cream lines with a row of diamonds, star and paisleys at both ends of the word
    const b=group(MX,0,z,box40); if(s<0) b.rotation.y=PI; fuse([Y0+.30,Y0+.56,Y1-.22,Y1-.48].map(y=>at(bx(LEN-.7,.045,.030),0,y,.012)),LET,b); const D=[]; [Y0+.43,Y1-.35].forEach(y=>row(-LEN/2+.65,LEN/2-.65,24,x=>D.push([dia(.24,.17),x,y,.014]))); paintOn(D.filter((_,i)=>i%2),SAFF,b); paintOn(D.filter((_,i)=>!(i%2)),REDF,b);
    [-1,1].forEach(k=>{ const x=k*4.05; paintOn([[star(.52,8,.68),x,(Y0+Y1)/2,.012]],LET,b); paintOn([[star(.37,8,.68),x,(Y0+Y1)/2,.024]],REDF,b); paintOn([[star(.18,8,.68),x,(Y0+Y1)/2,.036]],SAFF,b); paintOn([[boteh(.36,-k),x-k*.95,(Y0+Y1)/2-.04,.012],[boteh(.36,k),x+k*.95,(Y0+Y1)/2-.04,.012]],LET,b); paintOn([[boteh(.19,-k),x-k*.95+k*.03,(Y0+Y1)/2-.10,.024],[boteh(.19,k),x+k*.95-k*.03,(Y0+Y1)/2-.10,.024]],REDF,b); }); });
}});
