// Panhard VBL Ultima: 4x4 amphibious scout car with a shielded 12.7 mm gun on the roof ring.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-vbl', nation:'France', name:'Panhard VBL Ultima', role:'Armoured scout car (4×4)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K, SEED = 1;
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
  // three-tone camouflage: main plates, and the same pattern a shade darker for bolted-on panels. Small parts stay green
  const CAMO = c => K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], {scale:1.0, seed:SEED, color:new THREE.Color(c,c,c)});
  const G = CAMO(1), GP = CAMO(.86), P1 = paint('#4c5536'), P2 = paint('#444c31'), W = paint('#475033');
  // camouflage runs across the whole machine as if sprayed on: patches wrap from the roof down the sides and ends
  function wrapCamo(hw,yt,hl,ox=0,oz=0){
    root.updateMatrixWorld(true); const a=V(0,0,0), b=V(0,0,0), c=V(0,0,0), n=V(0,0,0), e=V(0,0,0);
    root.traverse(o=>{ if(!o.isMesh||(o.material!==G&&o.material!==GP)) return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i+=3){ const q=[a,b,c].map((v,k)=>v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld)); n.subVectors(b,a).cross(e.subVectors(c,a));
        const X=Math.abs(n.x), Y=Math.abs(n.y)*1.05, Z=Math.abs(n.z);
        q.forEach((v,k)=>{ let s=v.x, t=v.z; if(Z>=X&&Z>=Y) t=Math.sign(n.z)*(hw+yt-v.y); else if(X>Y) s=Math.sign(n.x)*(hl+yt-v.y); uv[(i+k)*2]=s+ox; uv[(i+k)*2+1]=t+oz; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; });
  }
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


  // =====================================================================
  // HULL: watertight boat-shaped shell, widest at the belt line, 2.45 m wheelbase
  // =====================================================================
  const AX=[1.20,-1.25], WR=.43, WZ=.80, YB=.50, YL=1.02, YR=1.69, HW=1.01, LEAN=.36, XT=-1.93, XN=1.94;
  const sZ=y=>HW-LEAN*(y-YL), lZ=y=>HW-.02-.20*(YL-y), tap=x=>1-.13*Math.pow(Math.max(0,(x-.9)/1.04),1.4), SA=Math.atan(LEAN), LA=-Math.atan(.20);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; };                 // frame on the sloped upper side
  const low=(x,y,sd)=>{ const g=group(x,y,sd*lZ(y)); g.rotation.x=-sd*LA; return g; };                  // frame on the lower side, which tucks under
  const arch=(cx,r,y0=YB)=>{ const q=[]; const t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.80; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  // bend a flat-sided extrusion to the tucked-under lower side and the tapered bow
  const tuck=m=>{ const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++){ const x=p.getX(i)+m.position.x, y=p.getY(i)+m.position.y, z=p.getZ(i)+m.position.z; p.setZ(i,z*(lZ(Math.min(y,YL))/(HW-.02))*tap(x)-m.position.z); } m.geometry.computeVertexNormals(); return m; };
  tuck(extrude([[1.93,.74],[XN,.90],[1.90,.945],[.95,YL],[XT,YL],[-1.90,.80],[-1.80,YB+.04],...arch(AX[1],.535).reverse(),...arch(AX[0],.535).reverse(),[1.80,.60]],(HW-.02)*2,G,0,undefined,0));
  add(bx(3.4,.46,1.10),DARK,-.03,.76,0);                                                                 // wheel wells and floor
  frustum([[-1.75,-.55],[1.5,-.55],[1.5,.55],[-1.75,.55]],[[-1.86,-.62],[1.80,-.62],[1.80,.62],[-1.86,.62]],.38,.60,G);
  // cabin, belt and bow
  const RW=sZ(YR), WX0=.97, WX1=.49, WYB=1.21, WA=Math.atan2(YR-WYB,WX0-WX1), xs=y=>WX0-(y-WYB)*(WX0-WX1)/(YR-WYB), xr=y=>XT+.20*(y-YL)/(YR-YL);
  frustum(ring([[xr(YL),sZ(YL)],[xs(YL),sZ(YL)]]),ring([[xr(YR),RW],[xs(YR),RW]]),YL,YR,G);
  frustum(ring([[xr(YR),RW],[xs(YR),RW]]),ring([[xr(YR)+.04,RW-.05],[xs(YR)-.05,RW-.05]]),YR,YR+.02,G);
  const YT=YR+.02;
  const yB=x=>1.215-(x-.95)*.262, BS=x=>{ const t=tap(x), y=yB(x), b=x>1.88?.90:YL-.04*Math.max(0,(x-.95)), w=sZ(y)*t, wb=sZ(b)*t; return [x,[[b,-wb],[y-.018,-w],[y,-w+.03],[y,w-.03],[y-.018,w],[b,wb]]]; };
  skin([.90,1.15,1.4,1.65,1.86,1.935].map(BS),G);
  const BA=Math.atan(.262), bon=(x,z=0)=>{ const g=group(x,yB(x),z); g.rotation.z=-BA; return g; };
  // weld beads
  SIDES.forEach(sd=>{ beam([XT+.01,YL,sd*(HW+.0)],[.92,YL,sd*HW],.016,.016,P1); beam([xr(YR),YR,sd*RW],[xs(YR),YR,sd*RW],.014,.014,P1); beam([xs(1.215),1.215,sd*sZ(1.215)],[xs(YR),YR,sd*RW],.02,.02,P1); beam([xr(YL),YL,sd*HW],[xr(YR),YR,sd*RW],.016,.016,P1);
    const w=x=>sZ(yB(x)-.018)*tap(x), b=x=>sZ(YL-.04*(x-.95))*tap(x); [[.95,1.4],[1.4,1.88]].forEach(([p,q])=>{ beam([p,yB(p)-.01,sd*w(p)],[q,yB(q)-.01,sd*w(q)],.012,.012,P1); }); });

  // ---------- bonnet: engine cover, radiator louvres, folded wave board ----------
  { const E=bon(1.36), g=grille; add(bx(.80,.008,1.36),GAP,.0,.001,0,E); add(bx(.785,.022,1.345,.006),GP,.0,.008,0,E);
    g(-.10,.018,.33,.46,.52,9,P1,E); g(-.10,.018,-.30,.46,.46,9,P1,E);
    fuse([-.42,0,.42].map(z=>at(cy(.017,.017,.15,8),-.40,.018,z,HP)),STEEL,E); SIDES.forEach(s=>{ grab([.25,.018,s*.40-.07],[.25,.018,s*.40+.07],[0,.03,0],STEEL,E); fuse([-.25,.25].map(x=>at(bx(.09,.022,.045),x,.018,s*.685)),STEEL,E); put(tor(.026,.008,6,12),STEEL,.33,.03,s*.58,E,0,HP); });
    bolts(row(-.62,.62,12,z=>[.365,.022,z]).concat(row(-.62,.62,12,z=>[-.365,.022,z])),'y',STEEL,E,.009);
    // wave board lying flat on the nose
    const B=bon(1.835); add(bx(.155,.016,1.42,.004),GP,0,.022,0,B); fuse([at(bx(.02,.014,1.40),-.06,.035,0),at(bx(.02,.014,1.40),.06,.035,0),...[-.5,0,.5].map(z=>at(bx(.13,.014,.025),0,.035,z))],P1,B); fuse([-.55,-.18,.18,.55].map(z=>at(cy(.014,.014,.12,8),.085,.018,z,HP)),STEEL,B); }
  // bow band: recessed lamps behind bars, tow eyes, number plate
  { const x=XN-.004; add(bx(.012,.07,.52,.002),DARK,x+.004,.825,0); add(bx(.006,.052,.48),PALE,x+.012,.825,0); fuse([-.17,-.11,-.05,.0,.06,.12,.17].map((z,i)=>at(bx(.004,.032,i%3?.022:.010),x+.0155,.825,z)),DARK);
    SIDES.forEach(sd=>{ const z=sd*.60; put(bx(.05,.165,.36,.01),P1,x-.012,.825,z); add(bx(.012,.135,.33),GAP,x+.012,.825,z); put(cy(.060,.060,.03,22),STEEL,x+.016,.828,z-sd*.075,undefined,0,0,HP); put(lathe([[0,.012],[.03,.009],[.050,-.002],[.053,-.012]],20),LAMP,x+.032,.828,z-sd*.075,undefined,0,0,-HP);
      put(cy(.036,.036,.025,18),M(0x5a3d20,{roughness:.4}),x+.018,.845,z+sd*.045,undefined,0,0,HP); put(cy(.028,.028,.025,16),LAMP,x+.018,.79,z+sd*.115,undefined,0,0,HP);
      fuse([-.055,0,.055].map(k=>at(cy(.006,.006,.34,6),x+.062,.828+k,z,HP)).concat([-.16,.02,.16].map(k=>at(bx(.05,.13,.010),x+.036,.828,z+k))),STEEL);
      [-.022,.022].forEach(k=>add(bx(.10,.09,.016,.003),STEEL,x+.035,.68,sd*.40+k)); put(tor(.036,.011,8,16),STEEL,x+.080,.655,sd*.40,undefined,0,0,.4); put(cy(.011,.011,.08,8),STEEL,x+.055,.685,sd*.40,undefined,HP); });
    bolts(row(-.32,.32,6,z=>[1.915,.70,z]),'x',STEEL,undefined,.010); }
  // towing rope looped across the bow
  cable([[1.955,.735,.36],[1.975,.70,.18],[1.975,.69,0],[1.975,.70,-.18],[1.955,.735,-.36]],.011,ROPE,undefined,24);

  // ---------- windscreen: two flat armoured panes ----------
  const WL=Math.hypot(YR-WYB,WX0-WX1), WS=face((WX0+WX1)/2,(WYB+YR)/2,WA);
  SIDES.forEach(sd=>{ const z=sd*.375, l=.46, w=.60, x0=.005; add(bx(l+.09,.03,w+.09,.008),P1,x0,.012,z,WS); add(bx(l,.012,w),GAP,x0,.026,z,WS); add(bx(l-.05,.014,w-.05),GLASS,x0,.031,z,WS);
    bolts(row(-.30,.30,7,k=>[x0-l/2-.024,.032,z+k]).concat(row(-.30,.30,7,k=>[x0+l/2+.024,.032,z+k])).concat([-.12,.12].flatMap(k=>[[x0+k,.032,z-w/2-.024],[x0+k,.032,z+w/2+.024]])),'y',STEEL,WS,.009);
    const wz=z-sd*.12; rod([x0+l/2,.05,wz],[x0-.08,.052,wz+sd*.16],.006,DARK,WS,6); rod([x0-.18,.05,wz+sd*.10],[x0+.02,.05,wz+sd*.22],.006,RUB,WS,6); put(cy(.016,.02,.05,10),DARK,x0+l/2+.01,.035,wz,WS); });
  put(bx(.10,.016,1.46,.004),P1,WX1+.05,YR+.012,0,undefined,0,0,-.14);

  // =====================================================================
  // SIDES: one door each side, rear quarter window, stowage, flares
  // =====================================================================
  function pane(S,o,w,h){ add(bx(w+.09,h+.09,.03,.006),P1,0,0,o*.012,S); add(bx(w,h,.012),GAP,0,0,o*.026,S); add(bx(w-.035,h-.035,.014),GLASS,0,0,o*.030,S);
    bolts(row(-w/2,w/2,Math.max(3,Math.round(w/.10)),k=>[k,h/2+.023,o*.030]).concat(row(-w/2,w/2,Math.max(3,Math.round(w/.10)),k=>[k,-h/2-.023,o*.030])).concat([[-w/2-.023,0,o*.030],[w/2+.023,0,o*.030]]),'z',STEEL,S,.008); }
  SIDES.forEach(sd=>{ const o=sd, dx=.055, dw=.90, yU=(YL+YR)/2, uH=(YR-YL)/Math.cos(SA);
    // door: lower half tucks under, upper half leans in with the window
    { const D=low(dx,.79,sd); add(bx(dw+.02,.43,.008),GAP,0,.0,o*.003,D); add(bx(dw-.012,.41,.026,.006),G,0,0,o*.012,D); fuse([at(bx(.74,.016,.012),0,.10,o*.027),at(bx(.74,.016,.012),0,-.12,o*.027),at(bx(.016,.236,.012),-.36,-.01,o*.027),at(bx(.016,.236,.012),.36,-.01,o*.027)],P1,D);
      add(bx(.17,.06,.016,.004),DARK,-.32,.155,o*.028,D); grab([-.38,.155,o*.03],[-.26,.155,o*.03],[0,0,o*.028],STEEL,D); fuse([-.12,.13].map(y=>at(cy(.020,.020,.11,10),dw/2+.01,y,o*.028)),STEEL,D); fuse([-.12,.13].map(y=>at(bx(.14,.045,.012),dw/2-.06,y,o*.029)),P1,D); }
    { const U=side(dx,yU,sd), H=uH/2, p=[[-dw/2,-H+.012],[dw/2,-H+.012],[dw/2,-.10],[.02,H-.04],[-dw/2,H-.04]].map(([x,y])=>[x,y]), q=p.map(([x,y])=>[x+(x>.02?.012:x<0?-.012:0),y+(y>0?.012:-.010)]); extrude(q,.008,GAP,o*.003,U,0); extrude(p,.026,G,o*.012,U,.004);
      const w1=[[-.34,-.14],[.32,-.14],[.32,-.075],[.02,.215],[-.34,.215]], c=[-.03,.05], sc=(k)=>w1.map(([x,y])=>[c[0]+(x-c[0])*k,c[1]+(y-c[1])*k*1.02]);
      extrude(sc(1.16),.03,P1,o*.030,U,.004); extrude(sc(1),.012,GAP,o*.045,U,0); extrude(sc(.92),.012,GLASS,o*.050,U,0);
      bolts([[-.365,-.05],[-.365,.05],[-.365,.15],[-.25,.243],[-.10,.243],[-.25,-.166],[-.05,-.166],[.15,-.166],[.29,-.166],[.17,.115]].map(([x,y])=>[x,y,o*.048]),'z',STEEL,U,.008);
      rod([-.42,H-.02,o*.018],[.0,H-.02,o*.018],.010,P1,U,6); }
    // rear quarter: small window, louvre, joints and bolts
    pane(side(-1.03,1.38,sd),o,.40,.24); [-.44,-1.42].forEach(x=>add(bx(.010,uH-.04,.008),P2,0,0,o*.003,side(x,yU,sd)));
    { const S=side(-.95,YR-.03,sd); bolts(row(-.70,1.30,18,x=>[x,0,0]),'z',STEEL,S,.008); }
    if(sd>0){ const S=side(-1.62,1.38,sd); add(bx(.24,.30,.02,.005),P1,0,0,o*.010,S); for(let i=0;i<7;i++) put(bx(.18,.018,.012),GAP,0,-.11+i*.036,o*.022,S,o*.4); }
    else { const S=side(-1.60,1.36,sd); add(bx(.28,.34,.12,.012),GP,0,0,o*.055,S); add(bx(.295,.025,.132,.006),P1,0,.17,o*.057,S); fuse([-.08,.08].map(k=>at(bx(.026,.06,.012),k,.12,o*.12)),STEEL,S); }
    // tucked lower side behind the door: filler and stowage locker ahead of the rear wheel
    { const S=low(-.55,.80,sd); add(bx(.10,.32,.03,.006),P1,-.02,0,o*.010,S); if(sd>0) put(cy(.055,.06,.025,18),P1,-.0,.12,o*.03,S,HP); }
    // rubber wheel flares
    AX.forEach(cx=>{ const p=[...arch(cx,.60),...arch(cx,.535).reverse()]; tuck(extrude(p,.05,P1,sd*(HW-.005),undefined,.008)); tuck(extrude([...arch(cx,.565),...arch(cx,.53).reverse()],.09,RUB,sd*(HW+.005),undefined,.004));
      bolts(arch(cx,.585).filter((_,i)=>i%2).map(([x,y])=>[x,y,sd*(lZ(Math.min(y,YL))*tap(x)+.020)]),'z',STEEL,undefined,.008); put(bx(.018,.24,.24,.004),RUB,cx-.545,.40,sd*.80,undefined,0,0,-.08); });
    // slim side stripe under the windows, broken at the door
    [[-.42,-1.88],[.49,-.38]].forEach(([a,b],i)=>add(bx(a-b,.036,.010),TEAM,(a+b)/2,.045,o*(i?.028:.004),side(0,YL,sd)));
    // mirrors on tube arms
    { const x=.80; put(cy(.022,.022,.05,12),STEEL,x+.02,1.27,sd*.935,undefined,HP); rod([x+.02,1.26,sd*.93],[x+.08,1.34,sd*1.06],.010,STEEL,undefined,8); rod([x-.16,1.56,sd*.80],[x+.07,1.57,sd*1.06],.010,STEEL,undefined,8); rod([x+.08,1.34,sd*1.06],[x+.07,1.60,sd*1.06],.009,STEEL,undefined,8); put(bx(.045,.22,.125,.01),DARK,x+.06,1.47,sd*1.055,undefined,0,sd*.2); put(bx(.008,.18,.095),GLASS,x+.035,1.47,sd*1.055,undefined,0,sd*.2); }
  });
  // pioneer tools along the right belt, exhaust on the left quarter
  { const S=side(-.96,1.115,1); rod([-.42,0,.03],[.28,0,.03],.014,WOOD,S); add(bx(.20,.15,.012,.003),STEEL,.36,0,.03,S); rod([-.40,.045,.03],[.30,.045,.03],.010,STEEL,S); [-.28,.15].forEach(k=>add(bx(.026,.12,.04),STEEL,k,.02,.018,S)); }
  { const S=side(-.93,1.15,-1); put(cy(.045,.045,.62,18),SOOT,0,0,-.055,S,0,0,HP); put(cy(.028,.028,.16,14),SOOT,-.36,.01,-.055,S,0,0,HP); put(cy(.022,.022,.008,14),GAP,-.443,.01,-.055,S,0,0,HP); add(bx(.54,.115,.010),P1,0,.0,-.112,S); fuse(Array.from({length:12},(_,i)=>at(bx(.020,.075,.006),-.225+i*.041,0,-.118)),GAP,S); fuse([-.25,0,.25].map(k=>at(bx(.024,.115,.12),k,0,-.056)),P1,S); }

  // =====================================================================
  // TAIL: single door with its window, jerry cans, lamps, water screw
  // =====================================================================
  const RA=Math.atan(.20/(YR-YL)), RR=(y,z)=>{ const g=group(xr(y),y,z); g.rotation.z=-RA; return g; };
  { const U=RR((YL+YR)/2-.005,0); add(bx(.010,.66,.78),GAP,-.003,0,0,U); add(bx(.028,.645,.765,.006),G,-.014,0,0,U); add(bx(.03,.32,.44,.006),P1,-.034,.09,0,U); add(bx(.012,.24,.36),GAP,-.048,.09,0,U); add(bx(.012,.21,.33),GLASS,-.053,.09,0,U); bolts(row(-.19,.19,5,k=>[-.050,.23,k]).concat(row(-.19,.19,5,k=>[-.050,-.05,k])),'x',STEEL,U,.008);
    fuse([-.2,.2].map(y=>at(cy(.020,.020,.12,10),-.02,y,.40)),STEEL,U); fuse([-.2,.2].map(y=>at(bx(.012,.045,.14),-.032,y,.32)),P1,U); add(bx(.016,.055,.15),DARK,-.034,-.17,-.28,U); grab([-.034,-.17,-.34],[-.034,-.17,-.22],[-.028,0,0],STEEL,U); }
  add(bx(.012,.34,.76),GAP,XT+.012,.86,0).rotation.z=.06; { const g=group(XT+.004,.86,0); g.rotation.z=.10; add(bx(.03,.32,.745,.006),G,0,0,0,g); fuse([at(bx(.014,.02,.66),-.018,.09,0),at(bx(.014,.02,.66),-.018,-.09,0)],P1,g); }
  SIDES.forEach(sd=>{ const z=sd*.60, x=xr(1.32)-.10; // can in its cradle
    add(bx(.145,.36,.29,.018),P2,x,1.32,z); fuse([at(bx(.150,.018,.30),x,1.22,z),at(bx(.150,.018,.30),x,1.41,z),at(bx(.012,.30,.020),x-.074,1.32,z,.65),at(bx(.012,.30,.020),x-.074,1.32,z,-.65)],P1); fuse([-.045,0,.045].map(k=>at(bx(.018,.02,.15),x+k,1.525,z)),STEEL); put(cy(.024,.024,.04,12),STEEL,x,1.515,z+.105); add(bx(.18,.028,.33),STEEL,x+.01,1.13,z); fuse([at(bx(.008,.10,.33),x-.078,1.17,z),at(bx(.012,.025,.31),x-.076,1.37,z)],STEEL); add(bx(.12,.03,.04),STEEL,x+.10,1.44,z);
    add(bx(.05,.10,.26,.01),P1,XT-.005,.93,sd*.74); [[-.075,TAIL],[0,M(0x5a3d20,{roughness:.4})],[.075,LAMP]].forEach(([k,m])=>put(cy(.028,.028,.018,16),m,XT-.034,.93,sd*.74+k,undefined,0,0,HP)); fuse([-.12,-.04,.04,.12].map(k=>at(bx(.05,.10,.008),XT-.045,.93,sd*.74+k)).concat([at(bx(.008,.008,.25),XT-.068,.96,sd*.74),at(bx(.008,.008,.25),XT-.068,.90,sd*.74)]),STEEL);
    hook(XT+.05,.66,sd*.48,-1,P1); });
  add(bx(.06,.05,.09),STEEL,XT+.0,.55,0); put(tor(.12,.012,6,26),P1,XT-.03,.47,0,undefined,0,HP); fuse([0,1,2,3].map(i=>{ const a=i*HP+.4; return at(bx(.012,.10,.05),XT-.03,.47+Math.cos(a)*.06,Math.sin(a)*.06,a,.5); }),STEEL); put(cy(.018,.018,.20,10),STEEL,XT+.05,.47,0,undefined,0,0,HP); fuse([0,1,2].map(i=>at(bx(.02,.24,.014),XT-.01,.47,0,i*PI/3)),P1);

  // wheels and running gear: trailing arms, coil and damper, drive shafts, skid plate
  const WH=makeWheel({r:WR,w:.26,rim:.225,hub:.74,face:.07,lugs:20,studs:10,wm:W});
  rod([1.15,.50,0],[-1.2,.50,0],.03,STEEL,undefined,12);
  AX.forEach((cx,k)=>{ put(lathe([[0,-.13],[.08,-.11],[.12,-.04],[.12,.04],[.08,.11],[0,.13]],18),W,cx,.46,0,undefined,HP);
    SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); rod([cx,.46,sd*.10],[cx,WR,sd*.72],.026,STEEL,undefined,12); put(cy(.08,.10,.14,16),W,cx,WR,sd*.66,undefined,HP);
      beam([cx-.42,.54,sd*.58],[cx,.42,sd*.64],.07,.05,W); beam([cx+.15,.40,sd*.36],[cx,.36,sd*.64],.045,.06,W); rod([cx-.06,.42,sd*.60],[cx-.06,.86,sd*.52],.026,STEEL,undefined,12); for(let i=0;i<6;i++) put(tor(.054,.010,6,16),W,cx-.06,.56+i*.05,sd*(.575-i*.008),undefined,HP+.15); }); });

  // =====================================================================
  // ROOF: driver's hatch, rear hatch, smoke tubes, rails, lashed kit
  // =====================================================================
  const TX=-.60;
  hatch(.14,YT-.03,-.36,.20,GP,undefined,PI); [-.5,0,.5].forEach(a=>scope(.14+Math.cos(a)*.285,YT-.012,-.36+Math.sin(a)*.285,a,P1,undefined,.11));
  panel(.17,YT-.004,.38,.36,.44,GP); put(lathe([[.075,0],[.075,.03],[.055,.045],[0,.052]],18),P1,.17,YT+.012,.38);
  { const x=-1.42,z=0; add(bx(.36,.026,.66,.008),P1,x,YT+.008,z); add(bx(.31,.028,.60,.010),GP,x,YT+.030,z); fuse([-.22,.22].map(k=>at(cy(.016,.016,.11,10),x-.165,YT+.03,z+k,HP)),STEEL); grab([x+.10,YT+.04,z-.22],[x+.10,YT+.04,z-.10],[0,.03,0],STEEL); cloth(.22,.30,TEAM,x,YT+.055,z+.06,undefined,0,.002); }
  SIDES.forEach(sd=>{ const z=sd*.68; rod([-.02,YT+.065,z],[-1.62,YT+.065,z],.012,STEEL,undefined,8); [-.02,-.55,-1.08,-1.62].forEach(x=>rod([x,YT-.02,z],[x,YT+.065,z],.010,STEEL,undefined,8)); put(tor(.030,.010,6,14),STEEL,.30,YT+.014,sd*.62,undefined,0,.6);
    // three smoke tubes on a bracket at each front corner
    { const g=group(.33,YT+.045,sd*.60); g.rotation.y=-sd*.55; add(bx(.03,.06,.30,.006),P1,-.02,-.01,0,g); [-.10,0,.10].forEach(q=>{ put(cy(.038,.038,.17,14),P1,.03,.035,q,g,0,0,-.95); put(cy(.041,.041,.02,14),RUB,.098,.083,q,g,0,0,-.95); }); }
    put(cy(.050,.050,.26,14),CANV,-1.62,YT+.05,sd*.47,undefined,HP); [-.08,.08].forEach(k=>put(tor(.052,.006,5,16),RUB,-1.62,YT+.05,sd*.47+k)); });
  whip(-1.60,YT-.01,.66,1.35); whip(-1.60,YT-.01,-.66,1.05);
  bolts(row(-.62,.62,10,z=>[-.08,YT+.004,z]).concat(row(-.62,.62,10,z=>[-1.14,YT+.004,z])),'y',STEEL,undefined,.008); fuse([at(bx(.03,.006,1.40),-.08,YT,0),at(bx(.03,.006,1.40),-1.14,YT,0)],P1);

  // =====================================================================
  // GUN RING: open hatch ring, split lid, wrap-round shield and 12.7 mm gun
  // =====================================================================
  put(cy(.485,.50,.03,40),P1,TX,YT+.010,0); bolts(Array.from({length:20},(_,i)=>[TX+Math.cos(i*PI/10)*.468,YT+.028,Math.sin(i*PI/10)*.468]),'y',STEEL,undefined,.009);
  const T=group(TX,YT+.025,0); T.userData.part='T';
  put(lathe([[.37,.0],[.445,.0],[.45,.02],[.45,.065],[.43,.08],[.385,.08],[.37,.065],[.37,.0]],40),P1,0,0,0,T); put(cy(.372,.372,.02,36),GAP,0,.002,0,T); put(tor(.372,.020,8,36),RUB,0,.080,0,T,HP);
  fuse(Array.from({length:26},(_,i)=>{ const a=i/26*PI*2; return at(bx(.018,.018,.026),Math.cos(a)*.452,.042,Math.sin(a)*.452,0,-a); }),STEEL,T);
  add(bx(.24,.03,.28,.008),CANV2,-.12,.020,0,T); [-.12,.12].forEach(z=>add(bx(.56,.006,.03),CANV,-.06,.028,z,T));
  SIDES.forEach(s=>{ const g=group(-.36,.08,s*.26,T); g.rotation.y=s*.62; const L=group(0,0,0,g); L.rotation.z=.30; add(bx(.022,.30,.40,.005),GP,0,.16,0,L); fuse([at(bx(.012,.020,.36),.016,.05,0),at(bx(.012,.020,.36),.016,.27,0),at(bx(.012,.24,.020),.016,.16,-.165),at(bx(.012,.24,.020),.016,.16,.165)],P1,L); bolts([[-.016,.05,-.17],[-.016,.05,.17],[-.016,.27,-.16],[-.016,.27,.16]],'x',STEEL,L,.010); put(cy(.016,.016,.36,10),STEEL,0,0,0,g,HP); });
  const PX=.42, PY=.36;
  add(bx(.18,.045,.30,.008),STEEL,.415,.085,0,T); put(cy(.045,.06,.16,16),P1,PX,.165,0,T); put(cy(.056,.056,.03,16),STEEL,PX,.245,0,T); SIDES.forEach(s=>extrude([[-.05,.245],[.08,.245],[.045,.395],[-.035,.395]].map(([x,y])=>[x+PX,y]),.014,P1,s*.070,T,0)); put(cy(.016,.016,.18,10),STEEL,PX,PY,0,T,HP);
  // shield: front plates with a gun slot and small windows, cheek plates swept back round the gunner
  { const sx=PX+.27, plate2=(g,h,w,z0,win)=>{ add(bx(.016,h,w,.003),GP,0,0,z0,g); fuse([at(bx(.014,.018,w-.02),.012,h/2-.014,z0),at(bx(.014,.018,w-.02),.012,-h/2+.014,z0)],P1,g); if(win){ add(bx(.024,.13,.19,.004),P1,.006,.09,z0,g); add(bx(.012,.095,.155),GLASS,.018,.09,z0,g); add(bx(.012,.095,.155),GLASS,-.010,.09,z0,g); } bolts([-h/2+.05,h/2-.05].flatMap(y=>[-w/2+.03,w/2-.03].map(z=>[.012,y,z0+z])),'x',STEEL,g,.010); };
    SIDES.forEach(s=>{ const g=group(sx,.37,s*.225,T); g.rotation.z=.18; plate2(g,.44,.27,0,true);
      const c=group(sx-.004,.37,s*.36,T); c.rotation.order='YZX'; c.rotation.z=.18; c.rotation.y=s*.90; plate2(c,.42,.30,s*.15,true);
      const e=group(sx-.004-.30*Math.sin(.90),.37,s*(.36+.30*Math.cos(.90)),T); e.rotation.order='YZX'; e.rotation.z=.14; e.rotation.y=s*1.45; plate2(e,.38,.30,s*.15,false);
      beam([.44,.10,s*.12],[sx-.03,.22,s*.20],.028,.028,STEEL,T); beam([.10,.07,s*.42],[sx-.30,.24,s*.53],.025,.025,STEEL,T); });
    const g=group(sx+.02,.37,0,T); g.rotation.z=.18; add(bx(.014,.10,.20,.003),GP,0,-.170,0,g); add(bx(.014,.07,.20,.003),GP,0,.185,0,g); }
  const GN=group(PX,PY,0,T); GN.userData.part='GN'; const g12=group(0,0,0,GN); g12.scale.set(1.06,1.12,1.12); m2hb(g12,P1,1);
  // spare ammunition boxes strapped behind the ring, roof wiring conduit, lifting eyes, door steps
  SIDES.forEach(sd=>{ const x=-1.13, z=sd*.50; add(bx(.15,.17,.26,.010),P2,x,YT+.085,z); add(bx(.16,.02,.27,.005),P1,x,YT+.175,z); fuse([at(bx(.166,.180,.022),x,YT+.09,z-.07),at(bx(.166,.180,.022),x,YT+.09,z+.07)],CANV); grab([x,YT+.18,z-.05],[x,YT+.18,z+.05],[0,.025,0],STEEL);
    [.62,-1.72].forEach(x=>{ const S=side(x,1.56,sd); add(bx(.07,.07,.012),P1,0,0,sd*.006,S); put(tor(.026,.009,6,12),STEEL,0,-.01,sd*.018,S,.3); });
    rod([.36,.42,sd*.86],[-.28,.42,sd*.86],.016,STEEL,undefined,8); [.36,.04,-.28].forEach(x=>rod([x,.42,sd*.86],[x,.56,sd*.80],.013,STEEL,undefined,8)); fuse(row(-.22,.30,7,x=>at(bx(.02,.012,.08),x,.425,sd*.835)),STEEL);
    fuse(row(-.1,.1,3,k=>at(bx(.05,.028,.018),.055+k*3.2,1.665,sd*(sZ(1.665)+.012))),P1); });
  cable([[.02,YT+.012,.60],[-.02,YT+.012,.36],[-.10,YT+.012,.20],[-.10,YT+.012,-.08]],.010,DARK,undefined,20); fuse([[-.0,.45],[-.10,.05]].map(([x,z])=>at(bx(.05,.016,.03),x,YT+.014,z)),STEEL);
  // camouflage net rolled across the scuttle, held by two straps
  put(cy(.052,.052,1.18,14),CANV2,1.015,1.245,0,undefined,HP); [-.46,0,.46].forEach(z=>put(tor(.054,.007,5,16),RUB,1.015,1.245,z)); [-.60,.60].forEach(z=>put(tor(.028,.012,5,14),CANV,1.015,1.245,z*.985));
  wrapCamo(HW,YT,1.95,1.3,.7);
}});
