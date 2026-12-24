// KamAZ-54901 long-haul tractor (4x2) with a three-axle box trailer.
// Groups: cab (wheel_1..4), airlines (inside cab), trailer (pivot = kingpin; wheel_5..10; door_left/door_right hinged at the rear corners).
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-semi', nation:'Russia', name:'KamAZ-54901', role:'Long-haul semi with a box trailer, carries trade goods between cities', build(K){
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

  // works-fleet colours: muted orange cab, pale grey box trailer
  const ORG = paint(0xb8622f,{roughness:.55}), ORG2 = paint(0x9a512a,{roughness:.6}), WHT = paint(0xdddcd5), WHT2 = paint(0xc3c3bc), BLK = M(0x1d1f20,{roughness:.6}), GRY = M(0x5b5f60), ALU = M(0x9a9e9f,{roughness:.45,metalness:.35}), INK = M(0x2f3b45), FRM = M(0x33322f);
  const AMB = M(0x9a5a1c,{roughness:.4}), REDL = M(0x7a1f18,{roughness:.4});
  const cab = group(); cab.name='cab';
  // group whose pivot is (x,y,z) but whose children are authored in world coordinates
  const pivot = (name,x,y,z,par) => { const g=group(x,y,z,par); g.name=name; return group(-x,-y,-z,g); };
  const KP = 3.35, trl = pivot('trailer',KP,1.25,0,K.root);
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
  // TRACTOR: 4x2 chassis, front axle under the cab, drive axle behind
  // =====================================================================
  const XF=6.75, XD=2.97;
  SIDES.forEach(s=>{ add(bx(5.5,.27,.08,.01),FRM,4.85,.93,s*.4,cab); bolts(row(2.2,5.4,18,x=>[x,.93+(Math.round(x*9)%2?.07:-.07),s*.446]),'z',STEEL,cab); fuse([0,1,2].map(k=>at(bx(1.7-k*.3,.022,.09),XF,.74-k*.024,s*.45)),STEEL,cab); [-.8,.8].forEach(k=>add(bx(.08,.2,.1),FRM,XF+k*.95,.82,s*.44,cab)); });
  [2.15,2.6,3.6,4.6,5.6,7.4].forEach(x=>add(bx(.1,.22,.76),FRM,x,.93,0,cab));
  [XF,XD].forEach((x,i)=>{ put(cy(.075,.075,1.9,14),GRY,x,WR+(i?0:-.03),0,cab,HP); if(!i) SIDES.forEach(s=>add(bx(.14,.2,.12,.01),STEEL,x,.6,s*.45,cab)); SIDES.forEach(s=>wheel(x,s,cab,!!i,i?.3:.36)); });
  { put(new THREE.SphereGeometry(.24,18,12),GRY,XD,WR,0,cab); put(cy(.13,.16,.2,18),GRY,XD+.24,WR,0,cab,0,0,HP); rod([XD+.3,WR+.02,0],[5.4,.82,0],.055,STEEL,cab,14); add(bx(1.5,.6,.62,.06),FRM,6.3,.95,0,cab);
    SIDES.forEach(s=>{ [-.36,.36].forEach(k=>{ put(cy(.13,.11,.24,18),RUB,XD+k,.72,s*.42,cab); put(cy(.135,.135,.02,18),STEEL,XD+k,.85,s*.42,cab); }); add(bx(1.0,.07,.1,.01),STEEL,XD,.58,s*.42,cab); rod([XD+.2,.6,s*.5],[XD+.42,1.0,s*.46],.035,STEEL,cab,12); }); }
  // three-piece mudguards over the drive wheels
  SIDES.forEach(s=>{ const p=[],q=[]; for(let a=12;a<=168;a+=12){ const c=Math.cos(a*PI/180),n=Math.sin(a*PI/180); p.push([XD+.62*c,WR+.62*n]); q.unshift([XD+.605*c,WR+.605*n]); } extrude([...p,...q],.66,BLK,s*.93,cab,0); [.35,-.35].forEach(k=>rod([XD+k,1.02,s*.44],[XD+k,1.02,s*.75],.018,STEEL,cab)); add(bx(.012,.4,.62),RUB,XD-.63,.44,s*.93,cab); });
  // fuel tank right, silencer and battery box left, side skirts between the axles
  { const x0=3.72,x1=5.42; add(bx(x1-x0,.58,.6,.1),ALU,(x0+x1)/2,.74,.86,cab); [3.98,4.57,5.16].forEach(x=>fuse([at(bx(.05,.6,.012),x,.74,1.166),at(bx(.05,.012,.6),x,1.036,.86)],STEEL,cab)); put(cy(.06,.065,.05,18),BLK,5.0,1.05,.98,cab); fuse(row(3.9,5.2,9,x=>at(bx(.07,.012,.4),x,1.04,.84)),GRY,cab);
    add(bx(.78,.6,.62,.03),BLK,5.02,.75,-.86,cab); fuse(row(-.18,.18,5,k=>at(bx(.66,.02,.012),5.02,.75+k,-1.174)),GRY,cab); add(bx(.8,.56,.6,.03),GRY,4.12,.75,-.86,cab); fuse([-.25,.25].map(k=>at(bx(.03,.5,.012),4.12+k,.75,-1.164)),STEEL,cab); add(bx(1.7,.03,.62),GRY,4.57,1.06,-.86,cab); fuse(row(3.8,5.35,10,x=>at(bx(.08,.012,.5),x,1.08,-.86)),BLK,cab); }
  SIDES.forEach(s=>[3.95,4.4,4.85,5.2].forEach(x=>add(bx(.07,.12,.36,.008),FRM,x,.86,s*.52,cab)));   // tank and box brackets
  // catwalk, fifth wheel
  add(bx(1.3,.03,.72,.005),GRY,4.7,1.09,0,cab); fuse(row(4.15,5.25,9,x=>at(bx(.05,.014,.62),x,1.108,0)),ALU,cab); [2.9,3.8].forEach(x=>add(bx(.14,.1,.9,.01),STEEL,x,1.09,0,cab)); [-.36,.36].forEach(z=>add(bx(.5,.12,.08,.01),STEEL,KP,1.12,z,cab));
  K.plate([[KP+.45,-.3],[KP+.45,.3],[KP+.2,.44],[KP-.3,.42],[KP-.52,.28],[KP-.12,.07],[KP-.12,-.07],[KP-.52,-.28],[KP-.3,-.42],[KP+.2,-.44]],1.17,1.235,BLK,cab,.01);
  add(bx(.08,.22,2.3,.012),FRM,2.1,.93,0,cab); SIDES.forEach(s=>{ add(bx(.06,.14,.4,.012),BLK,2.05,.93,s*.92,cab); [[-.13,REDL],[-.02,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.1,.09),m,2.018,.93,s*.92+k,cab)); }); add(bx(.012,.11,.5),WHT,2.056,.93,0,cab);

  // =====================================================================
  // CAB: tall flat-floor sleeper with raised roof, black grille mask
  // =====================================================================
  const CB=5.62, CF=7.93, HZ=1.25;
  loft([[.98,CB,CF-.1,HZ-.03,.1],[1.12,CB,CF-.03,HZ,.14],[1.95,CB,CF,HZ,.16],[2.95,CB,CF-.33,HZ-.02,.17],[3.3,CB,CF-.5,HZ-.05,.2],[3.62,CB,CF-.92,HZ-.13,.24],[3.8,CB+.06,CF-1.3,HZ-.28,.24],[3.85,CB+.25,CF-1.6,HZ-.5,.24]],ORG,cab,6);
  const FA=Math.atan(.33/1.0), WS=group(CF-.16,2.45,0,cab); WS.rotation.z=FA;
  const rr=(w,h,r,w2=w)=>{ const p=[]; [[w2-r,h-r,0],[-w2+r,h-r,1],[-w+r,-h+r,2],[w-r,-h+r,3]].forEach(([cx,cc,q])=>{ for(let i=0;i<=4;i++){ const a=(q+i/4)*HP; p.push([cx+r*Math.cos(a),cc+r*Math.sin(a)]); } }); return p; };
  slab(rr(1.17,.5,.12,1.12),.02,.0,0,0,BLK,WS); slab(rr(1.12,.45,.1,1.07),.012,.014,.01,0,GLASS,WS);
  [[-.35,-.75],[.2,-.2],[.75,.35]].forEach(([a,b])=>{ put(cy(.02,.024,.03,10),BLK,.035,-.46,a,WS,0,0,HP); rod([.04,-.45,a],[.036,-.1,b],.007,BLK,WS); rod([.034,-.3,(a+b)/2-.2],[.034,.12,b-.1],.007,RUB,WS); });
  // sun visor, roof spoiler lamps, clearance lights
  { const m=extrude([[CF-.36,3.06],[CF-.06,2.9],[CF-.045,2.92],[CF-.34,3.1]],2.24,BLK,0,cab,.01); m.name='visor'; } [-.95,-.45,0,.45,.95].forEach(z=>add(bx(.05,.03,.12,.008),AMB,CF-.44,3.34,z,cab)); SIDES.forEach(s=>add(bx(.05,.09,.3,.012),LAMP,CF-.55,3.42,s*.7,cab).rotation.z=.4);
  // grille mask: dark trapezoid, bright chevron bar, horizontal slats, lettering strip
  slab([[-1.0,.33],[-1.08,-.02],[-.86,-.52],[.86,-.52],[1.08,-.02],[1.0,.33]],.02,CF-.012,1.6,0,BLK,cab); 
  fuse(row(-.42,.02,6,k=>at(bx(.03,.034,1.74+k*.35),CF+.014,1.6+k,0)),GRY,cab); fuse([at(bx(.03,.028,1.96),CF+.014,1.78,0),...SIDES.map(s=>at(bx(.03,.026,.3),CF+.014,1.665,s*.95,s*-.92,0,0))],ALU,cab); fuse(row(-.42,.42,6,z=>at(bx(.012,.06,.09),CF+.012,1.855,z)),ALU,cab);
  // bumper with swept headlamps and lower intake
  loft([[.36,7.2,CF+.1,1.16,.14],[.42,7.2,CF+.17,1.2,.16],[.8,7.2,CF+.2,1.25,.2],[1.04,7.2,CF+.13,1.25,.2]],ORG,cab,6); add(bx(.02,.24,1.1),BLK,CF+.186,.62,0,cab); fuse(row(-.08,.08,3,k=>at(bx(.02,.02,1.06),CF+.198,.62+k,0)),GRY,cab); add(bx(.012,.11,.5),WHT,CF+.205,.83,0,cab); add(bx(.6,.05,2.1),BLK,7.75,.34,0,cab);
  SIDES.forEach(s=>{ const g=group(CF+.06,.9,s*1.02,cab); g.rotation.y=-s*.42; add(bx(.16,.24,.5,.03),BLK,.03,0,0,g); [-.12,.06].forEach(k=>put(cy(.075,.075,.012,20),LAMP,.115,0,s*k,g,0,0,HP)); add(bx(.012,.03,.44),PALE,.114,-.095,0,g); add(bx(.012,.16,.05),AMB,.113,.01,s*.2,g); put(cy(.05,.05,.012,16),LAMP,CF+.19,.52,s*.82,cab,0,0,HP); });
  SIDES.forEach(s=>{ const z=s*HZ, arcP=(r,a0,a1,n=12)=>row(a0,a1,n,a=>[XF+Math.cos(a)*r,WR+Math.sin(a)*r]);
    // wheel-arch sill panel cut round the tyre, entry steps ahead of it
    extrude([[5.66,1.02],[5.66,.86],...arcP(.62,2.62,.42,14),[7.34,.5],[7.6,.42],[7.75,.42],[7.75,1.04]],.2,ORG2,s*(HZ-.11),cab,.012); cable(arcP(.625,2.6,.44,14).map(([x,y])=>[x,y,z]),.016,BLK,cab,24);
    extrude([...arcP(.6,2.7,.35,14),...arcP(.62,.35,2.7,14)],.4,BLK,s*(HZ-.24),cab,0); [.5,.74].forEach(y=>{ add(bx(.34,.1,.03),GAP,7.46,y+.05,z*.996,cab); add(bx(.34,.022,.14),ALU,7.46,y,s*(HZ-.05),cab); });
    // door seams, glass, handle, hinges, grab rail
    fuse([at(bx(.012,1.0,.01),6.5,1.55,z*1.0005),at(bx(.012,.9,.01),7.62,1.52,z*1.0005),at(bx(1.12,.012,.01),7.06,1.07,z*1.0005),at(bx(.012,.86,.01),6.5,2.46,z*.9945),at(bx(.9,.012,.01),6.95,2.9,z*.985)],GAP,cab);
    { const sh=(p,d,m)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:.012,bevelEnabled:false}); const o=add(g,m,0,2.05,s*(HZ+d)-.006,cab); o.rotation.x=-s*.02; return o; }; sh([[6.58,-.05],[7.68,.08],[7.46,.8],[6.58,.8]],.002,BLK); sh([[6.63,.02],[7.6,.13],[7.42,.75],[6.63,.75]],.008,GLASS); }
    add(bx(.2,.045,.03,.01),BLK,6.66,1.86,s*(HZ+.012),cab); [1.3,1.75].forEach(y=>put(cy(.016,.016,.1,10),ORG2,7.63,y,s*(HZ+.005),cab)); grab([6.44,1.5,z],[6.44,2.5,s*(HZ-.012)],[0,0,s*.05],BLK,cab); fuse([1.28,1.42].map(y=>at(bx(1.9,.012,.012),6.66,y,z)),ORG2,cab);
    // slim fleet stripe
    wall(CB+.05,7.75,1.6,1.655,z-s*.004,z+s*.006,TEAM,cab);
    // sleeper locker, rear air deflector fin, mirrors, fender lamp
    fuse([at(bx(.62,.012,.01),6.03,1.12,z),at(bx(.62,.012,.01),6.03,1.52,z),at(bx(.012,.4,.01),5.72,1.32,z),at(bx(.012,.4,.01),6.34,1.32,z)],GAP,cab); add(bx(.1,.03,.02),BLK,6.03,1.46,s*(HZ+.006),cab);
    extrude([[5.32,1.15],[5.64,1.15],[5.64,3.5],[5.45,3.42],[5.32,3.1]],.035,ORG,s*(HZ-.035),cab,.01); [1.6,2.5,3.1].forEach(y=>rod([5.36,y,s*(HZ-.05)],[5.62,y,s*(HZ-.2)],.012,STEEL,cab));
    rod([7.52,2.86,s*(HZ-.03)],[7.62,2.86,s*(HZ+.2)],.02,BLK,cab); rod([7.66,2.05,s*(HZ-.02)],[7.66,2.1,s*(HZ+.2)],.02,BLK,cab); add(bx(.12,.5,.24,.04),BLK,7.62,2.62,s*(HZ+.2),cab); add(bx(.12,.28,.24,.04),BLK,7.64,2.2,s*(HZ+.2),cab); add(bx(.006,.42,.19),GLASS,7.557,2.62,s*(HZ+.2),cab); add(bx(.006,.2,.19),GLASS,7.577,2.2,s*(HZ+.2),cab); rod([7.64,2.05,s*(HZ+.12)],[7.6,2.88,s*(HZ+.12)],.018,BLK,cab);
    add(bx(.09,.04,.015),AMB,6.06,.98,s*(HZ+.0),cab); });
  // roof: vent hatch, deflector blade up to trailer height, air horns, aerials, team panel
  extrude([[5.66,3.8],[6.6,3.8],[6.5,3.86],[5.72,3.985],[5.66,3.985]],1.5,ORG,0,cab,.02); add(bx(.5,.02,.5,.006),ORG2,6.05,3.945,0,cab).rotation.z=-.16;
  SIDES.forEach(s=>{ const h=put(lathe([[.012,-.25],[.016,.05],[.03,.16],[.06,.24],[.055,.24],[.0,.18]],16),ALU,6.62,3.83,s*.55,cab,0,0,-HP); add(bx(.05,.09,.05),STEEL,6.5,3.79,s*.55,cab); rod([5.95,3.8,s*.72],[5.75,4.0-.02,s*.74],.006,BLK,cab); });
  wall(6.3,6.62,3.846,3.856,-.42,.42,TEAM,cab);
  // back wall: ribs, connector board, coiled air and power lines to the trailer
  fuse(row(-.95,.95,7,z=>at(bx(.02,2.3,.05),CB-.006,2.35,z)),ORG2,cab); add(bx(.06,.22,.7,.01),BLK,CB-.03,1.62,0,cab); [1.2,3.2].forEach(y=>add(bx(.05,.05,.1),STEEL,CB-.02,y,.5,cab));
  const TX=5.05; const air=group(0,0,0,cab); air.name='airlines'; [[-.24,mats.red],[0,mats.dark],[.24,M(0x3a4a5c)]].forEach(([z,m])=>{ const c=[]; for(let i=0;i<=40;i++){ const t=i/40, a=t*11*PI, r=.05*Math.min(1,8*t,8*(1-t)); c.push([CB-.06-(CB-.06-TX-.02)*t, 1.62+.1*t-.42*Math.sin(t*PI)+r*Math.cos(a), z+r*Math.sin(a)]); } cable(c,.014,m,air,90); });

  // =====================================================================
  // TRAILER: 13.6 m insulated box on three single-tyred axles
  // =====================================================================
  const TB=TX-13.45, Y0=1.32, Y1=3.98, W=1.275, LEN=TX-TB, MX=(TX+TB)/2;
  add(bx(LEN-.06,Y1-Y0-.08,W*2-.04),WHT,MX,(Y0+Y1)/2+.02,0,trl);
  // floor and roof rails, corner posts, panel seams with rivet rows
  SIDES.forEach(s=>{ wall(TB,TX,Y0+.0,Y0+.17,s*(W-.07),s*(W+.004),ALU,trl); wall(TB,TX,Y1-.11,Y1,s*(W-.09),s*(W+.004),ALU,trl); [TB+.06,TX-.06].forEach(x=>wall(x-.06,x+.06,Y0,Y1,s*(W-.1),s*(W+.008),ALU,trl,.01));
    fuse(row(TB+.6,TX-.55,13,x=>at(bx(.05,Y1-Y0-.28,.01),x,(Y0+Y1)/2+.03,s*(W-.017))),WHT2,trl); fuse(row(TB+.6,TX-.55,13,x=>x).flatMap(x=>row(Y0+.3,Y1-.2,7,y=>at(cy(.008,.008,.008,6),x,y,s*(W-.01),HP))),GRY,trl);
    // slim fleet stripe low on the wall, reflective tape on the floor rail, marker lamps
    wall(TB+.12,TX-.12,1.66,1.72,s*(W-.02),s*(W-.004),TEAM,trl); fuse(row(TB+.4,TX-.4,12,x=>at(bx(.5,.045,.006),x,Y0+.1,s*(W+.005))),PALE,trl); fuse(row(TB+.5,TX-.5,6,x=>at(bx(.09,.04,.016),x,Y0+.04,s*(W+.008))),AMB,trl);
    // frame rail, outriggers, cycle guard bars, landing legs, pallet box
    wall(TB+.1,-1.7,1.03,1.31,s*.44,s*.56,FRM,trl); wall(-1.75,TX-.2,1.2,1.31,s*.44,s*.56,FRM,trl); add(bx(1.0,.2,.1),FRM,-1.55,1.17,s*.5,trl); fuse(row(TB+.4,TX-.4,20,x=>at(bx(.05,.09,.72),x,1.275,s*.9)),FRM,trl);
    fuse([.55,.88].map(y=>at(bx(4.1,.1,.03),-1.4,y,s*(W-.05))),ALU,trl); [-3.1,-1.4,.3].forEach(x=>add(bx(.06,.85,.05),STEEL,x,.88,s*(W-.09),trl));
    const lz=s*.78; add(bx(.16,.62,.16,.01),GRY,1.0,1.0,lz,trl); add(bx(.12,.36,.12),STEEL,1.0,.6,lz,trl); add(bx(.3,.03,.26,.005),STEEL,1.0,.42,lz,trl); rod([1.0,.85,lz],[.35,1.24,lz*.7],.025,STEEL,trl); });
  put(cy(.03,.03,1.56,10),STEEL,1.0,.95,0,trl,HP); rod([1.0,.95,.8],[1.0,.95,1.12],.016,STEEL,trl,6); rod([1.0,.95,1.11],[1.0,.75,1.11],.014,STEEL,trl,6); fuse(row(TB+.4,TX-.5,20,x=>at(bx(.06,.08,1.0),x,1.27,0)),FRM,trl);
  add(bx(2.0,.05,1.3,.01),STEEL,KP+.1,1.272,0,trl); put(cy(.045,.045,.12,12),STEEL,KP,1.2,0,trl);
  // spare wheel cradle, air tanks, tool box under the floor
  { const g=group(-.55,1.0,0,trl); add(tyre(.36),RUB,0,0,0,g); add(backG,GRY,0,0,0,g); put(cy(.27,.27,.05,24),GRY,0,-.06,0,g); [-.35,.35].forEach(k=>{ add(bx(.05,.03,1.1),STEEL,k,-.2,0,g); SIDES.forEach(s=>add(bx(.05,.45,.03),STEEL,k,.02,s*.53,g)); }); }
  [-2.35,-2.75].forEach(x=>put(cy(.13,.13,.86,18),GRY,x,1.03,0,trl,HP)); add(bx(.7,.42,.42,.02),BLK,-2.2,1.05,-.95,trl); fuse([-.2,.2].map(k=>at(bx(.03,.09,.014),-2.2+k,1.15,-1.166)),STEEL,trl); { const g=group(2.05,1.02,.86,trl); add(bx(.62,.42,.5,.02),BLK,0,0,0,g); fuse([-.18,.18].map(k=>at(bx(.03,.09,.014),k,.1,.256)),STEEL,g); }
  // bogie: three axles, air bags, single guards
  [-4.05,-5.36,-6.67].forEach(x=>{ put(cy(.07,.07,1.7,14),GRY,x,WR,0,trl,HP); SIDES.forEach(s=>{ wheel(x,s,trl,false,.37); add(bx(.62,.06,.09,.01),STEEL,x+.2,.62,s*.5,trl); add(bx(.09,.42,.1),FRM,x+.48,.86,s*.5,trl); put(cy(.13,.12,.32,18),RUB,x-.2,.86,s*.5,trl); put(cy(.14,.14,.02,18),STEEL,x-.2,1.02,s*.5,trl);
    const p=[],q=[]; for(let a=32;a<=148;a+=11.6){ const c=Math.cos(a*PI/180),n=Math.sin(a*PI/180); p.push([x+.6*c,WR+.585*n]); q.unshift([x+.588*c,WR+.572*n]); } extrude([...p,...q],.4,BLK,s*1.05,trl,0); add(bx(.05,.24,.05),STEEL,x,1.17,s*.98,trl); }); });
  // roof: edge trim, seam battens, small recognition panel; front wall: ribs, lamps
  wall(TB+.06,TX-.06,Y1-.05,Y1+.012,-W+.08,W-.08,WHT,trl); fuse(row(TB+.6,TX-.55,13,x=>at(bx(.05,.01,W*2-.2),x,Y1+.016,0)),WHT2,trl); wall(1.1,2.9,Y1+.012,Y1+.024,-.35,.35,TEAM,trl);
  fuse(row(-1.0,1.0,5,z=>at(bx(.02,Y1-Y0-.3,.06),TX-.022,(Y0+Y1)/2,z)),WHT2,trl); add(bx(.05,.24,.8,.01),STEEL,TX-.0,1.72,0,trl); SIDES.forEach(s=>add(bx(.02,.05,.12),AMB,TX-.02,Y1-.2,s*1.0,trl));

  // invented lettering ГРУЗ as thin raised strokes: stroke outlines in a 1 x 1 cell
  const stroke=.2, GL={ 'Г':[[[0,0],[stroke,0],[stroke,1-stroke],[.78,1-stroke],[.78,1],[0,1]]], 'Р':[[[0,0],[stroke,0],[stroke,1],[0,1]],[[stroke,1-stroke*.9],[.62,1-stroke*.9],[.62,1],[stroke,1]],[[stroke,.4],[.62,.4],[.62,.4+stroke*.9],[stroke,.4+stroke*.9]],[[.6,.4],[.72,.44],[.8,.54],[.8,.86],[.72,.96],[.6,1]]],
    'У':[[[0,1],[.23,1],[.5,.5],[.4,.33]],[[.6,1],[.82,1],[.36,0],[.13,0]]], 'З':[[[.04,.82],[.14,.95],[.3,1],[.3,.81],[.16,.74]],[[.28,.81],[.52,.81],[.52,1],[.28,1]],[[.5,1],[.68,.95],[.74,.84],[.74,.66],[.66,.55],[.5,.6]],[[.24,.42],[.52,.42],[.6,.52],[.52,.6],[.24,.6]],[[.5,.42],[.66,.49],[.78,.36],[.78,.16],[.7,.05],[.52,0]],[[.28,0],[.54,0],[.54,.19],[.28,.19]],[[.0,.18],[.12,.05],[.3,0],[.3,.19],[.14,.27]]] };
  function word(str,h,x,y,z,s,m,par,pitch=1){ const L=[]; let u=0; const w=str.length*h*pitch; [...str].forEach(c=>{ GL[c].forEach(p=>{ const q=p.map(([a,b])=>new THREE.Vector2(a*h*.92+u-w/2,b*h)), g=new THREE.ExtrudeGeometry(new THREE.Shape(q),{depth:.01,bevelEnabled:false}); L.push({g,m:new THREE.Matrix4().compose(V(x,y,z),new THREE.Quaternion().setFromEuler(new THREE.Euler(0,s>0?0:PI,0)),V(1,1,1))}); }); u+=h*pitch; }); return fuse(L,m,par); }
  SIDES.forEach(s=>{ word('ГРУЗ',.95,-1.2,2.3,s*(W-.018),s,INK,trl,1.02); wall(TB+.9,-3.6,2.72,2.78,s*(W-.02),s*(W-.004),INK,trl); wall(.95,TX-.75,2.72,2.78,s*(W-.02),s*(W-.004),INK,trl); });

  // rear: frame, two hinged doors, lock bars, lamps, underrun bar
  wall(TB-.03,TB+.05,Y0-.04,Y0+.16,-W,W,ALU,trl); wall(TB-.03,TB+.05,Y1-.12,Y1,-W,W,ALU,trl);
  SIDES.forEach(s=>{ const d=pivot(s>0?'door_right':'door_left',TB-.02,2.65,s*(W-.04),trl); wall(TB-.03,TB+.04,Y0+.16,Y1-.12,s*.008,s*(W-.03),WHT,d); fuse([.35,.92].flatMap(z=>[rodAt(V(TB-.06,Y0+.08,s*z),V(TB-.06,Y1-.04,s*z),.016,8),...[1.62,2.3,3.0,3.7].map(y=>at(bx(.05,.05,.09),TB-.05,y,s*z)),at(bx(.02,.04,.3),TB-.085,1.9,s*(z-.12))]),ALU,d); fuse([1.7,2.3,2.95,3.6].map(y=>at(bx(.03,.09,.2),TB-.035,y,s*(W-.1))),STEEL,d); wall(TB-.036,TB-.02,2.08,2.13,s*.03,s*(W-.12),TEAM,d); 
    add(bx(.05,.16,.46,.01),BLK,TB+.02,1.13,s*.98,trl); [[-.15,REDL],[-.03,AMB],[.09,REDL]].forEach(([k,m])=>add(bx(.012,.11,.1),m,TB-.008,1.13,s*.98+k,trl)); add(bx(.03,.05,.12),REDL,TB-.035,Y1-.06,s*1.1,trl); add(bx(.07,.55,.08),FRM,TB+.12,.98,s*.5,trl); add(bx(.012,.42,.42),RUB,-7.42,.5,s*1.05,trl); add(bx(.05,.55,.05),STEEL,-7.4,.95,s*1.05,trl); });
  add(bx(.1,.12,2.4,.01),FRM,TB+.09,.62,0,trl); add(bx(.012,.11,.5),WHT,TB+.006,1.13,0,trl); fuse(row(-1.05,1.05,8,z=>at(bx(.008,.08,.14),TB+.036,.62,z)),REDL,trl); add(bx(.06,.05,1.9),FRM,TB+.06,1.22,0,trl);
}});
