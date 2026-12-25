// Plasan SandCat: 4x4 armoured patrol car on a Ford truck frame, sharply faceted body, small remote station with a 12.7 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'il-sandcat', nation:'Israel', name:'Plasan SandCat', role:'Armoured patrol car with a remote 12.7 mm gun (4×4)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K;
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
  const LINK = M(0x37332c, {roughness:.86, metalness:.12}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x5f5b45, {roughness:.95}), CANV2 = paint(0x676349, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);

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
  // plain Sinai grey: body, small parts, anti-slip deck patches a shade darker, running gear
  const G = paint('#7a765c'), P1 = paint('#6d6950'), GP = paint('#75715a'), SLIP = paint('#58564a', {roughness:.98}), W = paint('#6d6950');
  const P2 = P1, PS = paint('#7a765c', {flatShading:false});
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, hs=c.hub||1, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17*hs,face-.055],[.165*hs,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01*hs),face-.047,Math.sin(a)*(rim*.72+.01*hs)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]].map(([a,b])=>[a*hs,b]),28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112*hs,face+.096,Math.sin(a)*.112*hs); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158*hs,face+.03,Math.sin(a)*.158*hs); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; const p=(a,m)=>add(a,m,0,0,0,o);
    p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});
  // 12.7 mm Browning M2: flat receiver, pierced barrel sleeve, heavy barrel, spade grips, ammunition box. origin at the trunnion, muzzle +x
  function m2hb(par,mat,ammoSide=1,grips=true,can=true){
    add(bx(.62,.125,.085,.01),STEEL,-.05,0,0,par); add(bx(.36,.028,.10),STEEL,.02,.074,0,par); fuse([at(bx(.10,.05,.10),.20,.085,0),at(bx(.03,.05,.012),-.22,.10,0),at(bx(.05,.02,.12),-.1,-.02,0)],STEEL,par);
    const t=(a,b,ra,rb,m,s=14)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,.01,0,par,0,0,-HP);
    t(.25,.54,.041,.041,STEEL,16); fuse([0,1,2,3].flatMap(i=>[at(cy(.013,.013,.088,8),.30+i*.06,.01,0,HP),at(cy(.013,.013,.088,8),.30+i*.06,.01,0)]),GAP,par);
    t(.54,1.42,.024,.020,STEEL); t(1.42,1.50,.031,.036,DARK); add(bx(.012,.045,.012),STEEL,.50,.065,0,par);
    if(can){ add(bx(.30,.21,.17,.012),mat,.04,-.06,ammoSide*.19,par); add(bx(.31,.016,.18),mat,.04,.052,ammoSide*.19,par); fuse([at(bx(.03,.07,.014),.04,.02,ammoSide*.28),at(bx(.24,.012,.01),.04,-.06,ammoSide*.278)],STEEL,par); add(bx(.10,.03,.10),STEEL,.08,.062,ammoSide*.08,par); }
    if(grips) fuse([at(bx(.03,.10,.16),-.375,0,0), at(cy(.014,.014,.13,8),-.46,0,.06), at(cy(.014,.014,.13,8),-.46,0,-.06), at(bx(.08,.02,.03),-.42,.05,.06),at(bx(.08,.02,.03),-.42,.05,-.06),at(bx(.08,.02,.03),-.42,-.05,.06),at(bx(.08,.02,.03),-.42,-.05,-.06)],STEEL,par);
    if(can) fuse(Array.from({length:6},(_,i)=>at(cy(.0085,.0085,.11,6),.06,.070-i*i*.0025,ammoSide*(.055+i*.02),0,0,HP)),mats.brass,par);
  }
  const CHR = M(0x63665f,{roughness:.4,metalness:.35});
  const ring=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  // flat-faceted skin through matching cross-sections: [x, [[y,z],...]] listed rear to front, closed at both ends
  function skin(secs, mat, par){
    const P=[], n=secs[0][1].length, tri=(a,b,c)=>P.push(...a,...b,...c), pt=(s,i)=>[s[0],s[1][i%n][0],s[1][i%n][1]];
    for(let k=0;k<secs.length-1;k++) for(let i=0;i<n;i++){ const a=pt(secs[k],i), b=pt(secs[k],i+1), c=pt(secs[k+1],i), d=pt(secs[k+1],i+1); tri(a,b,c); tri(b,d,c); }
    const L=secs[secs.length-1]; for(let i=1;i<n-1;i++){ tri(pt(secs[0],0),pt(secs[0],i+1),pt(secs[0],i)); tri(pt(L,0),pt(L,i),pt(L,i+1)); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    const u=[]; for(let i=0;i<P.length;i+=3) u.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return add(g,mat,0,0,0,par);
  }
  const face=(x,y,a,par)=>{ const g=group(x,y,0,par); g.rotation.z=-a; return g; };       // plate frame: +x down the plate, +y out
  // smoke dischargers: n tubes on a bracket, facing plan angle a
  function smoke(x,y,z,a,n,rows,mat,par,r=.046){ const g=group(x,y,z,par), p=r*2.45; g.rotation.y=-a;
    for(let q=0;q<rows;q++){ add(bx(.04,.06,n*p,.008),mat,-.03-q*.1,-.03+q*.1,0,g); for(let i=0;i<n;i++){ const k=(i-(n-1)/2)*p; put(cy(r,r,.22,14),mat,.04-q*.1,.04+q*.1,k,g,0,0,-.9); put(cy(r+.003,r+.003,.024,14),RUB,.124-q*.1,.107+q*.1,k,g,0,0,-.9); } }
    add(bx(.05,.12+rows*.05,n*p*.6),STEEL,-.09,-.01,0,g); }
  // rolled tarpaulin with straps, lying along z (or x)
  function roll(x,y,z,l,r,m,par,alongX,n=3){ put(cy(r,r,l,16),m,x,y,z,par,alongX?0:HP,0,alongX?HP:0); const L=[],E=[]; row(-l*.36,l*.36,n,k=>L.push(alongX?at(tor(r+.003,.007,5,16),x+k,y,z,0,HP):at(tor(r+.003,.007,5,16),x,y,z+k))); fuse(L,RUB,par);
    [-1,1].forEach(k=>E.push(alongX?at(tor(r*.52,.013,5,14),x+k*l/2,y,z,0,HP):at(tor(r*.52,.013,5,14),x,y,z+k*l/2))); fuse(E,m===CANV?CANV2:CANV,par); }
  // jerrycan standing upright, ribs and three-bar handle
  function can(x,y,z,m,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.42,.15,.02),m,0,.21,0,g); fuse([at(bx(.24,.012,.156),0,.13,0),at(bx(.24,.012,.156),0,.29,0),at(bx(.2,.03,.02),0,.45,0),at(bx(.2,.03,.02),0,.45,.05),at(bx(.2,.03,.02),0,.45,-.05),at(cy(.03,.03,.05,10),.13,.44,0)],P1,g); }
  // gun tube along +x from a to b, radii ra -> rb
  const tubeIn=(par,y=0,z=0)=>(a,b,ra,rb,m,s=20,yy=y,zz=z)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,yy,zz,par,0,0,-HP);

  // leaning armour slab between two four-point outlines; faces are turned outward from the true centre
  function slab(bot,top,y0,y1,mat,par){ const n=bot.length, B=bot.map(([x,z])=>V(x,y0,z)), T0=top.map(([x,z])=>V(x,y1,z)), c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // ---------- faceted armour: solids between two outlines in space, plates laid on any flat face ----------
  function solid(B,T0,mat,par){ const n=B.length, c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); if(u.lengthSq()<1e-12) return; w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // face = four corners [bottom start, bottom end, top end, top start]; inside = any point behind it
  function facet(q,inside){ const Q=q.map(p=>V(...p)), X=Q[1].clone().sub(Q[0]).normalize(), N=X.clone().cross(Q[3].clone().sub(Q[0])).normalize(); if(N.dot(Q[0].clone().sub(V(...inside)))<0) N.negate(); const Y=N.clone().cross(X).normalize(); if(Y.dot(Q[3].clone().sub(Q[0]))<0) Y.negate();
    const pt=(u,v,h=0)=>Q[0].clone().lerp(Q[1],u).lerp(Q[3].clone().lerp(Q[2],u),v).addScaledVector(N,h);
    return {N,X,Y,pt}; }
  // armour plate of thickness th over part of a facet, chamfered, with a dark joint under it and bolts at the corners
  function tile(F,u0,u1,v0,v1,th,mat,par,o={}){ const gap=o.gap===undefined?.012:o.gap, h0=o.h||0, c=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>F.pt(u,v)), m=c.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.25);
    const ins=(k,h)=>c.map(p=>{ const d=m.clone().sub(p), l=d.length(); return p.clone().addScaledVector(d,k*1.4/l).addScaledVector(F.N,h); });
    if(!o.nogap) solid(ins(gap*.2,h0-.01),ins(gap*.2,h0+.004),GAP,par);
    solid(ins(gap,h0-.01),ins(gap,h0+th*.6),mat,par); solid(ins(gap,h0+th*.6),ins(gap+Math.min(.014,th*.5),h0+th),mat,par);
    if(o.bolts!==0) boltsN(ins(gap+(o.bi||.055),h0+th+.004),F.N,o.br||.016,par);
    return {m, at:(a,b,h=0)=>m.clone().addScaledVector(F.X,a).addScaledVector(F.Y,b).addScaledVector(F.N,h0+th+h)}; }
  // bolt heads standing on direction N
  const boltsN=(pts,N,r,par,mat=STEEL)=>{ const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),N); return fuse(pts.map(p=>({g:cy(r,r,.018,6),m:new THREE.Matrix4().compose(p,q,V(1,1,1))})),mat,par); };
  // group whose +x runs along the facet, +y stands out of it
  function onFacet(F,p,par){ const g=group(p.x,p.y,p.z,par), Z=F.X.clone().cross(F.N); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.X,F.N,Z)); return g; }
  // soft kit: stuffed bag or bundled net, straps round it
  function bag(x,y,z,l,h,w,mat,par,ry=0,straps=2,amp=.03){ const g=group(x,y,z,par); g.rotation.y=ry; const b=new THREE.BoxGeometry(l,h,w,8,5,6), p=b.attributes.position, s=(x*7+z*3)%6;
    for(let i=0;i<p.count;i++){ const a=p.getX(i)/(l/2), c=p.getY(i)/(h/2), d=p.getZ(i)/(w/2), k=1/Math.pow(Math.pow(Math.abs(a),5)+Math.pow(Math.abs(c),5)+Math.pow(Math.abs(d),5),.2)*Math.max(Math.abs(a),Math.abs(c),Math.abs(d)); const n=1-amp+amp*Math.sin(a*4.1+s)*Math.cos(d*3.7+c*2.3+s)*1.6; p.setXYZ(i,a*k*n*l/2,c*k*n*h/2,d*k*n*w/2); }
    b.computeVertexNormals(); add(b,mat,0,h/2,0,g); if(straps){ const c=Array.from({length:21},(_,i)=>{ const t=i/20*PI*2, u=Math.cos(t), v=Math.sin(t), k=1/Math.pow(Math.pow(Math.abs(u),5)+Math.pow(Math.abs(v),5),.2); return V(0,h/2+v*k*h*.497,u*k*w*.497); }); const G1=row(-l*.27,l*.27,Math.max(2,straps),k=>k).flatMap(k=>c.slice(0,-1).map((p,i)=>{ const q=c[i+1], m=p.clone().add(q).multiplyScalar(.5), d=q.clone().sub(p); return at(bx(.03,.014,.075),k,m.y,m.z,-Math.atan2(d.y,d.z),0,0); })); fuse(G1,RUB,g); } return g; }

  // =====================================================================
  // BODY: upright lower sides, cabin leaning in hard above the waist, chamfered roof edge, falling bonnet
  // =====================================================================
  const AX=[1.72,-1.60], WR=.505, WZ=.90, YB=.64, YW=1.30, YR=2.03, YT=2.13, HW=1.06, RW=.86, TW=.74, XT=-2.72, WX0=1.03, WX1=.30, XF=2.52;
  const arch=(cx,r,y0=YB)=>{ const q=[], t0=Math.asin(Math.max(-1,(y0-WR)/r)), a0=[t0,.62,1.02,PI-1.02,PI-.62,PI-t0]; return a0.map((a,i)=>[cx+Math.cos(a)*r*(i===2||i===3?1.02:1.03),i===0||i===5?y0:WR+Math.sin(a)*r*(i===2||i===3?1.13:1.06)]); };   // faceted wheel arch
  const yS=x=>x<WX0?YW:YW-(x-WX0)*.075;                                  // waist line, falling over the wings
  extrude([[XF-.04,.86],[XF,1.02],[XF-.04,yS(XF)],[WX0,YW],[XT,YW],[XT,.80],[XT+.14,YB],...arch(AX[1],.61).reverse(),...arch(AX[0],.61).reverse(),[XF-.10,.74]],HW*2,G,0,undefined,.016);
  add(bx(4.75,.56,1.12),DARK,-.1,.93,0);
  const SA=Math.atan((HW-RW)/(YR-YW)), uH=(YR-YW)/Math.cos(SA), yU=(YW+YR)/2, sZ=y=>HW-(HW-RW)*(y-YW)/(YR-YW), RL=.20;
  frustum(ring([[XT,HW],[WX0,HW]]),ring([[XT+RL,RW],[WX1,RW]]),YW,YR,G);
  frustum(ring([[XT+RL,RW],[WX1,RW]]),ring([[XT+RL+.10,TW],[WX1-.12,TW]]),YR,YT,G);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  SIDES.forEach(sd=>{ beam([XT,YW,sd*HW],[WX0,YW,sd*HW],.016,.018,P1); beam([WX0,YW,sd*HW],[WX1,YR,sd*RW],.020,.020,P1); beam([XT,YW,sd*HW],[XT+RL,YR,sd*RW],.018,.018,P1); beam([XT+RL,YR,sd*RW],[WX1,YR,sd*RW],.014,.014,P1); beam([XT+RL+.1,YT,sd*TW],[WX1-.12,YT,sd*TW],.012,.012,P1); });

  // ---------- bonnet: faceted hump between flat wings ----------
  const BS=(x,y0,y1,w0,w1)=>[x,[[y0-.12,-w0],[y0,-w0],[y1-.03,-w1],[y1,-w1*.62],[y1,w1*.62],[y1-.03,w1],[y0,w0],[y0-.12,w0]]];
  skin([BS(.98,YW+.01,1.46,.93,.74),BS(1.75,1.25,1.385,.88,.70),BS(2.36,1.195,1.285,.80,.64),BS(2.56,1.15,1.19,.74,.58)],G);
  { const BN=face(1.62,1.398,.098);
    SIDES.forEach(s=>{ add(bx(.42,.012,.30),GAP,-.10,.004,s*.27,BN); add(bx(.46,.022,.018),P1,-.10,.010,s*.115,BN); add(bx(.46,.022,.018),P1,-.10,.010,s*.425,BN); [-.225,.225].forEach(k=>add(bx(.018,.022,.32),P1,-.10+k,.010,s*.27,BN)); fuse(Array.from({length:7},(_,i)=>at(bx(.045,.006,.29),-.285+i*.062,.014,s*.27,0,0,.42)),P1,BN);
      fuse([at(bx(.006,.006,.60),.46,.002,s*.30),at(bx(1.0,.006,.006),-.02,-.001,s*.50)],GAP,BN); put(tor(.026,.008,6,12),STEEL,.62,-.004,s*.42,BN); [1.30,2.12].forEach(x=>{ add(bx(.05,.09,.02,.004),STEEL,x,yS(x)+.03,s*.885); });
      beam([1.05,yS(1.05)+.004,s*1.0],[2.46,yS(2.46)+.004,s*1.0],.010,.018,P1); put(tor(.026,.008,6,12),STEEL,2.30,yS(2.3)+.02,s*.96,undefined,0,HP); });
    bolts(row(-.62,.62,9,z=>[-.50,.006,z]),'y',STEEL,BN,.009); }

  // ---------- face: slatted guard between twin lamps, angular bumper with a winch ----------
  { const x=XF+.02, F=group(x,1.035,0); add(bx(.05,.30,2.02,.010),G,-.02,-.01,0,F); add(bx(.014,.22,1.02),GAP,.010,.0,0,F); fuse(Array.from({length:5},(_,i)=>at(bx(.030,.020,1.02),.022,-.085+i*.043,0,0,0,-.5)),P1,F); fuse([-.52,-.26,0,.26,.52].map(z=>at(bx(.030,.24,.026),.022,0,z)),P1,F); bolts(row(-.48,.48,7,z=>[.010,.13,z]),'x',STEEL,F,.010);
    SIDES.forEach(sd=>{ const z=sd*.76; add(bx(.045,.21,.40,.008),P1,.012,0,z,F); add(bx(.012,.175,.36),GAP,.036,0,z,F); [-.09,.09].forEach((k,i)=>{ put(cy(.074,.074,.03,22),DARK,.044,0,z+k,F,0,0,HP); put(lathe([[0,.012],[.04,.008],[.064,-.006],[.067,-.018]],22),LAMP,.066,0,z+k,F,0,0,-HP); put(tor(.069,.007,6,24),STEEL,.064,0,z+k,F,0,HP); }); add(bx(.05,.08,.10,.006),M(0x5a3d20,{roughness:.4}),.0,0,sd*1.0,F);
      fuse([-.18,0,.18].map(k=>at(bx(.008,.20,.008),.105,0,z+k)).concat([-.055,.055].map(y=>at(bx(.008,.008,.38),.105,y,z)),[-.18,.18].map(k=>at(bx(.07,.008,.008),.07,.09,z+k))),STEEL,F); });
    add(bx(.10,.05,2.04,.01),P1,XF-.02,1.195,0).rotation.z=-.3; }
  { const y=.70; slab(ring([[2.30,1.06],[2.44,1.06],[2.64,.72],[2.64,.36]]).filter(p=>1),ring([[2.30,1.06],[2.44,1.06],[2.66,.72],[2.66,.36]]),y-.13,y+.14,P1); add(bx(.10,.15,.60,.008),DARK,2.62,y+.01,0);
    put(cy(.060,.060,.36,18),ROPE,2.60,y+.10,0,undefined,HP); SIDES.forEach(s=>{ put(cy(.085,.085,.02,18),STEEL,2.60,y+.10,s*.19,undefined,HP); add(bx(.16,.16,.12,.01),DARK,2.60,y+.10,s*.26); }); [-.10,.10].forEach(z=>put(cy(.018,.018,.10,12),STEEL,2.685,y+.02,z)); [-.04,.04].forEach(k=>put(cy(.016,.016,.19,12),STEEL,2.685,y+.02+k,0,undefined,HP)); put(tor(.032,.011,8,14,PI*1.55),STEEL,2.715,y-.02,.03,undefined,0,0,-.6);
    SIDES.forEach(sd=>{ [-.022,.022].forEach(k=>add(bx(.09,.10,.018,.004),STEEL,2.68,y-.02,sd*.52+k)); put(tor(.040,.013,8,16,PI*1.35),STEEL,2.705,y-.055,sd*.52,undefined,0,0,PI*.85); put(cy(.012,.012,.09,8),STEEL,2.70,y-.01,sd*.52,undefined,HP); const g=group(2.55,y+.01,sd*.90); g.rotation.y=-sd*1.02; put(cy(.052,.052,.03,18),DARK,.015,0,0,g,0,0,HP); put(cy(.043,.043,.012,18),LAMP,.032,0,0,g,0,0,HP); bolts([[.01,.09,-.13],[.01,.09,.13],[.01,-.09,-.13],[.01,-.09,.13]],'x',STEEL,g,.011);
      rod([2.66,y+.12,sd*.40],[2.64,1.20,sd*.40],.019,STEEL,undefined,12); rod([2.64,1.16,sd*.40],[2.52,1.13,sd*.40],.012,STEEL,undefined,8); }); rod([2.645,1.16,-.56],[2.645,1.16,.56],.017,STEEL,undefined,12); rod([2.655,.98,-.40],[2.655,.98,.40],.013,STEEL,undefined,10);
    put(bx(.56,.025,1.05,.004),P1,2.24,.585,0,undefined,0,0,.30); fuse([-.36,0,.36].map(z=>at(bx(.52,.03,.03),2.24,.565,z,0,0,.30)),P1); }

  // ---------- windscreen: two raked armoured panes ----------
  { const WA=Math.atan2(YR-YW,WX0-WX1), W0=face((WX0+WX1)/2,yU,WA), l=.72, w=.72;
    SIDES.forEach(sd=>{ const z=sd*.405, x0=-.06; add(bx(l+.09,.03,w+.08,.008),P1,x0,.012,z,W0); add(bx(l,.012,w),GAP,x0,.026,z,W0); add(bx(l-.04,.014,w-.04),GLASS,x0,.031,z,W0);
      bolts(row(-.34,.34,7,k=>[x0-l/2-.022,.031,z+k]).concat(row(-.34,.34,7,k=>[x0+l/2+.022,.031,z+k]),[-.2,0,.2].flatMap(k=>[[x0+k,.031,z-w/2-.020],[x0+k,.031,z+w/2+.020]])),'y',STEEL,W0,.009);
      const wz=z-sd*.20; rod([x0+l/2+.03,.05,wz],[x0+.02,.052,wz+sd*.22],.006,DARK,W0,6); rod([x0-.10,.05,wz+sd*.12],[x0+.16,.05,wz+sd*.32],.006,RUB,W0,6); put(cy(.018,.022,.05,10),DARK,x0+l/2+.035,.035,wz,W0); });
    put(bx(.12,.016,1.60,.004),P1,WX1-.05,YR+.055,0,undefined,0,0,-.70); }

  // =====================================================================
  // SIDES: two doors each, firing ports, steps, faceted wheel flares
  // =====================================================================
  const grow=(p,d)=>{ const c=p.reduce((a,q)=>[a[0]+q[0]/p.length,a[1]+q[1]/p.length],[0,0]); return p.map(([x,y])=>[x+Math.sign(x-c[0])*d,y+Math.sign(y-c[1])*d]); };
  function pane(S,o,p,port){ extrude(grow(p,.045),.03,P1,o*.014,S,.004); extrude(p,.012,GAP,o*.028,S,0); extrude(grow(p,-.018),.012,GLASS,o*.033,S,0); const b=[], q=grow(p,.024); q.forEach((a,i)=>{ const c=q[(i+1)%q.length], n=Math.max(2,Math.round(Math.hypot(c[0]-a[0],c[1]-a[1])/.13)); for(let k=0;k<n;k++) b.push([a[0]+(c[0]-a[0])*k/n,a[1]+(c[1]-a[1])*k/n,o*.031]); }); bolts(b,'z',STEEL,S,.009);
    if(port){ put(cy(.048,.054,.022,18),P1,port[0],port[1],o*.044,S,o*HP); put(cy(.028,.028,.03,14),STEEL,port[0],port[1],o*.056,S,o*HP); } }
  SIDES.forEach(sd=>{ const o=sd, pil=v=>WX0-(WX0-WX1)*(v/uH+.5);
    // front door
    { const U=side(0,yU,sd), b=-uH/2+.012, t=uH/2-.05, q=[[-.02,b],[pil(b)-.05,b],[pil(t)-.05,t],[-.02,t]]; extrude(grow(q,.010),.008,GAP,o*.002,U,0); extrude(q,.026,G,o*.012,U,.004); pane(U,o*1,[[.08,-.20],[pil(-.20)-.17,-.20],[pil(.24)-.17,.24],[.08,.24]].map(([x,y])=>[x,y]),[.16,-.135]); put(cy(.020,.020,.12,10),STEEL,.02,t-.02,o*.03,U,0,0,HP);
      const D=low(.44,1.00,sd); add(bx(.93,.55,.008),GAP,0,.01,o*.002,D); add(bx(.905,.525,.026,.006),G,0,.01,o*.012,D); fuse([at(bx(.72,.018,.012),0,.14,o*.027),at(bx(.72,.018,.012),0,-.17,o*.027)],P1,D); add(bx(.19,.07,.016,.004),DARK,-.31,.20,o*.029,D); grab([-.375,.20,o*.030],[-.245,.20,o*.030],[0,0,o*.032],STEEL,D); fuse([-.16,.20].map(y=>at(cy(.021,.021,.12,10),.455,y,o*.026)),STEEL,D); fuse([-.16,.20].map(y=>at(bx(.14,.045,.012),.385,y,o*.029)),P1,D); }
    // rear door
    { const U=side(-.53,yU,sd), b=-uH/2+.012, t=uH/2-.05, q=[[-.47,b],[.47,b],[.47,t],[-.47,t]]; extrude(grow(q,.010),.008,GAP,o*.002,U,0); extrude(q,.026,G,o*.012,U,.004); pane(U,o,[[-.36,-.20],[.36,-.20],[.36,.24],[-.36,.24]],[-.27,-.135]); fuse([-.30,.30].map(k=>at(cy(.020,.020,.12,10),k,t-.01,o*.026,0,0,HP)),STEEL,U);
      const D=low(-.40,1.00,sd); extrude([[-.34,-.265],[.35,-.265],[.35,.275],[-.60,.275],[-.60,-.03]].map(([x,y])=>[x,y+.0]),.008,GAP,o*.002,D,0); extrude([[-.333,-.253],[.338,-.253],[.338,.263],[-.588,.263],[-.588,-.026]],.026,G,o*.012,D,.004); fuse([at(bx(.70,.018,.012),-.10,.10,o*.027),at(bx(.52,.018,.012),.02,-.16,o*.027)],P1,D); add(bx(.19,.07,.016,.004),DARK,-.16,.19,o*.029,D); grab([-.225,.19,o*.030],[-.095,.19,o*.030],[0,0,o*.032],STEEL,D); }
    // rear quarter: small window, vent
    { const S=side(-1.43,yU,sd); pane(S,o,[[-.29,-.14],[.29,-.14],[.29,.23],[-.29,.23]],[-.0,-.245]); const R=side(-2.10,yU,sd); add(bx(.34,.34,.022,.006),P1,0,.02,o*.010,R); fuse(Array.from({length:6},(_,i)=>at(bx(.25,.014,.012),0,-.10+i*.045,o*.022)),GAP,R); bolts([-.145,.145].flatMap(a=>[-.12,.16].map(b=>[a,b,o*.022])),'z',STEEL,R,.009); add(bx(.010,uH-.08,.008),GAP,-.10-1.0+.0,0,o*.002,side(-.0,yU,sd)); }
    // slim team stripe on the waist
    [[.86,-.02],[-.06,-1.00],[-1.05,-2.68]].forEach(([a,b],i)=>add(bx(a-b-.01,.040,.010),TEAM,(a+b)/2,1.235,sd*(HW+(i<2?.026:.004))));
    // mirrors
    { const x=.92; put(cy(.026,.026,.05,12),STEEL,x+.05,1.40,sd*1.03,undefined,HP); rod([x+.05,1.40,sd*1.04],[x+.13,1.47,sd*1.15],.012,STEEL,undefined,8); rod([x+.13,1.45,sd*1.15],[x+.12,1.80,sd*1.15],.011,STEEL,undefined,8); rod([x-.24,1.72,sd*.94],[x+.12,1.75,sd*1.15],.010,STEEL,undefined,8); put(bx(.05,.27,.15,.012),DARK,x+.11,1.64,sd*1.15,undefined,0,sd*.2); put(bx(.008,.22,.115),GLASS,x+.082,1.64,sd*1.15,undefined,0,sd*.2); }
    // step boards between the axles
    rod([.98,.47,sd*1.04],[-.84,.47,sd*1.04],.028,DARK,undefined,12); rod([.98,.47,sd*.95],[-.84,.47,sd*.95],.020,DARK,undefined,10); [.80,.08,-.66].forEach(x=>beam([x,.47,sd*1.04],[x,.66,sd*.86],.04,.05,STEEL)); fuse(row(.86,-.72,14,x=>at(bx(.04,.016,.11),x,.484,sd*.995)),STEEL);
    // flares, flaps
    AX.forEach(cx=>{ extrude([...arch(cx,.70),...arch(cx,.612).reverse()],.10,P1,sd*(HW+.028),undefined,.010); extrude([...arch(cx,.645),...arch(cx,.606).reverse()],.13,RUB,sd*(HW+.022),undefined,.004); bolts(arch(cx,.665).flatMap((p,i,a)=>i<5?[[.25,.75].map(t=>[p[0]+(a[i+1][0]-p[0])*t,p[1]+(a[i+1][1]-p[1])*t,sd*(HW+.080)])].flat():[]),'z',STEEL,undefined,.010); put(bx(.02,.34,.32,.004),RUB,cx-.66,.50,sd*.92,undefined,0,0,-.05); });
    // filler, tail locker
    { const L=low(-2.49,1.02,sd); add(bx(.36,.34,.010),GAP,0,0,o*.003,L); add(bx(.34,.32,.026,.006),P1,0,0,o*.012,L); fuse([-.11,.11].map(k=>at(bx(.03,.06,.014),k,.13,o*.028)),STEEL,L); fuse([at(bx(.26,.014,.010),0,.04,o*.026),at(bx(.26,.014,.010),0,-.08,o*.026)],P1,L); }
  });

  // =====================================================================
  // TAIL: one wide door with a window, spare wheel, jerrycans, lamps
  // =====================================================================
  const WH=makeWheel({r:WR,w:.33,rim:.255,lugs:20,studs:10,wm:W,hub:.9}), RA=Math.atan(RL/(YR-YW));
  { const U=group(XT+RL/2,yU,.0); U.rotation.z=-RA; add(bx(.012,uH-.05,1.42),GAP,-.003,-.01,0,U); add(bx(.03,uH-.075,1.39,.006),G,-.014,-.01,0,U); const w=[-.36,.36]; w.forEach(z=>{ add(bx(.03,.42,.56,.006),P1,-.034,.05,z,U); add(bx(.012,.34,.48),GAP,-.048,.05,z,U); add(bx(.012,.31,.45),GLASS,-.053,.05,z,U); bolts(row(-.24,.24,5,k=>[-.050,.24,z+k]).concat(row(-.24,.24,5,k=>[-.050,-.14,z+k])),'x',STEEL,U,.009); });
    add(bx(.012,.48,1.42),GAP,XT-.003,1.04,0); add(bx(.03,.455,1.39,.006),G,XT-.014,1.04,0); fuse([.90,1.18].map(y=>at(cy(.022,.022,.14,10),XT-.03,y,-.74)).concat([1.42,1.80].map(y=>at(cy(.022,.022,.14,10),XT-.01+(y-YW)*RL/(YR-YW),y,-.74))),STEEL);
    placeWheel(WH,0,0,1).position.set(XT-.20,1.22,.30); K.root.children[K.root.children.length-1].rotation.set(0,-HP,0); put(cy(.11,.11,.10,18),STEEL,XT-.05,1.22,.30,undefined,0,0,HP); beam([XT-.045,1.22,.72],[XT-.045,1.22,-.10],.08,.05,P1); beam([XT-.045,.88,.30],[XT-.045,1.26,.30],.08,.05,P1);
    can(XT-.12,.90,-.42,P1,undefined,HP); add(bx(.20,.03,.38),STEEL,XT-.11,.89,-.42); add(bx(.012,.03,.37),STEEL,XT-.20,1.10,-.42); fuse([-.6,-.24].map(z=>at(bx(.20,.03,.012),XT-.10,1.10,z)),STEEL); 
    SIDES.forEach(sd=>{ add(bx(.06,.24,.14,.01),P1,XT-.02,1.02,sd*.93); [[.07,TAIL],[0,M(0x5a3d20,{roughness:.4})],[-.07,LAMP]].forEach(([y,m])=>put(cy(.03,.03,.02,16),m,XT-.055,1.02+y,sd*.93,undefined,0,0,HP)); fuse([-.056,.056].map(k=>at(bx(.05,.25,.008),XT-.065,1.02,sd*.93+k)),STEEL); add(bx(.16,.14,.62,.012),P1,XT-.02,.70,sd*.70); hook(XT-.12,.69,sd*.62,-1,P1); fuse(row(-.24,.24,6,k=>at(bx(.13,.01,.02),XT-.02,.775,sd*.70+k)),STEEL); });
    add(bx(.15,.13,.8,.01),P1,XT-.0,.69,0); put(cy(.05,.06,.12,16),STEEL,XT-.10,.69,0,undefined,0,0,HP); put(tor(.05,.018,8,16),STEEL,XT-.165,.69,0,undefined,HP); }

  // =====================================================================
  // UNDERSIDE: truck frame, live axles on leaf springs
  // =====================================================================
  [-.40,.40].forEach(z=>add(bx(4.7,.14,.07),DARK,-.15,.60,z)); [2.0,1.0,.2,-.7,-2.1].forEach(x=>add(bx(.08,.1,.8),DARK,x,.60,0)); rod([1.70,.54,0],[-1.55,.54,0],.04,STEEL,undefined,12); add(bx(.60,.24,.40,.03),STEEL,.45,.58,0); add(bx(.9,.22,.26,.03),DARK,-.2,.56,.62); rod([.3,.54,-.72],[-.6,.54,-.72],.07,SOOT,undefined,18); rod([-.55,.54,-.72],[-.66,.55,-1.02],.03,SOOT,undefined,12);
  AX.forEach((cx,k)=>{ put(lathe([[0,-.17],[.10,-.15],[.165,-.05],[.165,.05],[.10,.15],[0,.17]],20),W,cx,WR,.0,undefined,HP); put(cy(.055,.055,1.44,14),W,cx,WR,0,undefined,HP);
    SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); put(cy(.10,.12,.18,18),W,cx,WR,sd*.70,undefined,HP); [-1,1].forEach(q=>fuse([0,1,2].map(i=>({g:bx(.62-i*.14,.014,.07),m:at(null,cx+q*(.30-i*.05),WR+.085-i*.016,sd*.52,0,0,-q*.13).m})),STEEL)); add(bx(.10,.10,.10),STEEL,cx,WR+.055,sd*.52); rod([cx-.07,WR,sd*.60],[cx-.13,.98,sd*.52],.030,STEEL,undefined,12); }); });

  // =====================================================================
  // ROOF: hatch, cooler, rack with kit, jammer tubes, aerials
  // =====================================================================
  const TX=-.32;
  { const x=-1.40,z=.36; add(bx(.62,.03,.58,.008),P1,x,YT+.012,z); add(bx(.56,.03,.52,.012),GP,x,YT+.038,z); fuse([-.16,.16].map(k=>at(cy(.018,.018,.12,10),x+k,YT+.04,z-.29,0,0,HP)),STEEL); grab([x-.07,YT+.05,z+.18],[x+.07,YT+.05,z+.18],[0,.035,0],STEEL); cloth(.30,.34,TEAM,x,YT+.066,z-.02,undefined,0,.003); }
  { const x=-1.40,z=-.36; add(bx(.58,.15,.52,.03),G,x,YT+.075,z); add(bx(.60,.02,.54),P1,x,YT+.03,z); [-.135,.135].forEach(k=>{ put(cy(.10,.10,.014,22),GAP,x+k,YT+.156,z); fuse([.03,.06,.088].map(r=>at(tor(r,.004,5,20),x+k,YT+.166,z,HP)).concat([0,1,2].map(i=>at(bx(.20,.006,.008),x+k,YT+.166,z,0,i*PI/3))),STEEL); }); fuse(Array.from({length:7},(_,i)=>at(bx(.012,.08,.03),x+.292,YT+.08,z-.19+i*.063)),GAP); }
  { const x0=-1.80,x1=-2.36,L=[]; [.05,.20].forEach(y=>{ L.push(rodAt(V(x0,YT+y,-.68),V(x0,YT+y,.68),.012),rodAt(V(x1,YT+y,-.68),V(x1,YT+y,.68),.012)); SIDES.forEach(s=>L.push(rodAt(V(x0,YT+y,s*.68),V(x1,YT+y,s*.68),.012))); }); [-.68,-.23,.23,.68].forEach(z=>[x0,x1].forEach(x=>L.push(rodAt(V(x,YT-.02,z),V(x,YT+.20,z),.011)))); fuse(L,P1); fuse(row(-.55,.55,6,z=>at(bx(.56,.012,.04),(x0+x1)/2,YT+.05,z)),P1); bag(-2.08,YT+.055,-.40,.38,.24,.46,CANV,undefined,0,2); bag(-2.08,YT+.055,.10,.36,.20,.42,CANV2,undefined,.06,2); roll(-2.08,YT+.14,.48,.40,.08,CANV,undefined,true,2); }
  SIDES.forEach(sd=>{ const z=sd*.68; rod([.02,YT+.075,z],[-1.75,YT+.075,z],.013,STEEL,undefined,8); fuse([.02,-.55,-1.15,-1.75].map(x=>rodAt(V(x,YT-.01,z),V(x,YT+.075,z),.010)),STEEL); 
    smoke(.02,YR+.10,sd*.84,sd*.55,3,1,P1,undefined,.036); add(bx(.14,.10,.14),P1,-.05,YR+.045,sd*.80); });
  bolts(row(-.64,.64,9,z=>[-.94,YT+.004,z]).concat(row(-.64,.64,9,z=>[.10,YT+.004,z])),'y',STEEL,undefined,.009); fuse([at(bx(.03,.007,1.44),-.94,YT+.001,0),at(bx(.03,.007,1.44),.10,YT+.001,0)],P1);
  [[-2.38,.50,.60],[-2.38,-.50,.60]].forEach(([x,z,h])=>{ put(cy(.05,.06,.06,14),DARK,x,YT+.02,z); put(cy(.034,.034,h,14),P1,x,YT+.04+h/2,z); put(cy(.036,.030,.03,14),DARK,x,YT+.05+h,z); });   // jammer aerials in fat covers
  whip(-1.75,YT-.005,-.70,1.35); whip(-1.75,YT-.005,.70,1.1);

  // anti-slip patches, search lamp, tools along the left rail, tie-down eyes, tow cable on the bumper, tail grips
  [[.09,0,.10,1.0],[-.80,.46,.20,.34],[-.80,-.46,.20,.34]].forEach(([x,z,l,w])=>add(bx(l,.008,w),SLIP,x,YT+.003,z)); SIDES.forEach(s=>add(bx(.60,.008,.10),SLIP,1.62,yS(1.62)+.006,s*.985).rotation.z=-.075);
  { const g=group(-.92,YT+.03,-.58); rod([-.46,0,0],[.36,0,0],.016,WOOD,g); add(bx(.25,.012,.17,.003),STEEL,.46,0,.02,g); rod([-.44,0,-.05],[.2,0,-.05],.010,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.045,.12),STEEL,k,-.005,-.02,g)); }
  { const x=.10,z=.56; add(bx(.05,.07,.05),STEEL,x-.02,YT+.03,z); put(lathe([[0,-.08],[.05,-.07],[.062,-.03],[.066,.03],[.062,.035]],20),P1,x,YT+.115,z,undefined,0,0,-HP); put(cy(.058,.058,.012,20),LAMP,x+.028,YT+.115,z,undefined,0,0,HP); }
  SIDES.forEach(s=>[[.0,.60],[-2.42,.62]].forEach(([x,z])=>put(tor(.034,.011,6,14),STEEL,x,YT+.02,s*z,undefined,0,.6)));
  cable([[2.68,.66,.52],[2.71,.60,.32],[2.71,.575,0],[2.71,.60,-.32],[2.68,.66,-.52]],.015,ROPE);
  SIDES.forEach(s=>grab([XT-.0,1.20,s*.88],[XT-.0,1.20,s*1.0],[-.05,0,0],STEEL));
  // =====================================================================
  // REMOTE STATION: ring, fork, 12.7 mm gun, ammunition box left, sight box right
  // =====================================================================
  put(cy(.36,.38,.04,36),P1,TX,YT+.015,0); bolts(Array.from({length:18},(_,i)=>[TX+Math.cos(i*PI/9)*.345,YT+.038,Math.sin(i*PI/9)*.345]),'y',STEEL,undefined,.010);
  const T=group(TX,YT+.03,0); T.userData.part='T';
  put(cy(.29,.31,.05,32),G,0,.03,0,T); put(cy(.20,.24,.11,24),P1,0,.10,0,T); add(bx(.42,.05,.44,.012),G,0,.165,0,T); SIDES.forEach(s=>{ extrude([[-.17,.18],[.15,.18],[.09,.47],[-.10,.47]],.030,G,s*.185,T,.004); put(cy(.050,.050,.03,16),STEEL,0,.40,s*.21,T,HP); bolts([[-.11,.24],[.09,.24],[-.06,.43]].map(([a,b])=>[a,b,s*.202]),'z',STEEL,T,.010); });
  add(bx(.10,.20,.10,.01),P1,-.17,.27,0,T); cable([[-.12,.30,-.10],[-.26,.22,-.14],[-.24,.10,-.10],[-.20,.05,-.06]],.012,RUB,T,14);
  const GN=group(0,.40,0,T); GN.userData.part='GN';
  put(cy(.028,.028,.40,14),STEEL,0,0,0,GN,HP); add(bx(.66,.030,.15,.006),P1,.05,-.075,0,GN); SIDES.forEach(s=>add(bx(.50,.12,.014,.0),P1,.03,-.02,s*.075,GN)); m2hb(GN,P1,1,false,false); put(bx(.30,.05,.16,.008),P1,.14,.105,0,GN,0,0,0);
  add(bx(.36,.26,.17,.014),G,-.02,-.04,-.31,GN); add(bx(.38,.020,.19,.004),P1,-.02,.095,-.31,GN); fuse([-.11,.11].map(k=>at(bx(.03,.06,.012),-.02+k,.06,-.40)),STEEL,GN); put(bx(.14,.05,.18,.006),STEEL,.02,.075,-.16,GN,.25); fuse([at(cy(.03,.03,.14,12),-.02,-.02,-.215,HP)],STEEL,GN);
  { const g=group(.03,.0,.33,GN); add(bx(.30,.25,.20,.018),G,0,.0,0,g); add(bx(.012,.10,.12),GLASS,.152,.045,0,g); add(bx(.012,.055,.055),GLASS,.152,-.065,-.045,g); add(bx(.012,.045,.045),GLASS,.152,-.065,.045,g); add(bx(.36,.014,.23,.004),P1,.02,.135,0,g); fuse([at(cy(.03,.03,.14,12),-.03,0,-.125,HP)],STEEL,g); bolts([[-.10,.06],[.08,.06],[-.10,-.08],[.08,-.08]].map(([a,b])=>[a,b,.104]),'z',STEEL,g,.010); }
}});
