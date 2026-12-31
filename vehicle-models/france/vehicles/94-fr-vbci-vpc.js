// VBCI command post: the 8x8 hull of 02-fr-vbci without its gun turret. Raised map-room box on the rear roof, six tall whip aerials,
// telescopic mast, flat satellite panel on a turning pedestal (group T, axis at (-.30, 2.74, .52), no gun), camouflage-net rolls.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-vbci-vpc', nation:'France', name:'VBCI command post', role:'Armoured command post with satellite link (8×8)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K, SEED = 32;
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

  const NET=paint(0x454c30,{roughness:.98}), NET2=paint(0x5f6640,{roughness:.98}), PANEL=M(0x9a9f98,{roughness:.55}), SEAMP=M(0x6c716b);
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
  const CAMO = c => K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], {scale:.9, seed:SEED, color:new THREE.Color(c,c,c)});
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

  // wheel arch outline (flattened circle) from belly line to belly line
  const archOf=(WR,YB)=>(cx,r,y0=YB)=>{ const q=[], t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.76; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  // axle: differential, half shaft, wishbones, coil spring
  function axle(cx,WR,WZ,k=1){ put(lathe([[0,-.20],[.12,-.18],[.19,-.06],[.19,.06],[.12,.18],[0,.20]],20),W,cx,WR+.05,0,undefined,HP);
    SIDES.forEach(sd=>{ rod([cx,WR+.05,sd*.14],[cx,WR,sd*(WZ-.14)],.040,STEEL,undefined,12); put(cy(.12,.145,.22,18),W,cx,WR,sd*(WZ-.215),undefined,HP);
      [-1,1].forEach(q=>{ beam([cx+q*.22,WR-.03,sd*.42],[cx,WR-.135,sd*(WZ-.20)],.07,.09,W); beam([cx+q*.16,WR+.28,sd*.44],[cx,WR+.175,sd*(WZ-.215)],.055,.08,W); });
      rod([cx-.07,WR-.085,sd*(WZ-.335)],[cx-.07,WR+.595,sd*(WZ-.435)],.042,STEEL,undefined,12); fuse(Array.from({length:7},(_,i)=>at(tor(.080,.015,6,14),cx-.07,WR+.095+i*.062,sd*(WZ-.36-i*.009),HP+.1)),W); }); }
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

  // =====================================================================
  // HULL: tall box on four axles, long glacis, sides leaning in a little above the wheels
  // =====================================================================
  const AX=[2.58,1.12,-.76,-2.22], WR=.625, WZ=1.24, AR=.69, YB=.80, YL=1.44, YR=2.16, HW=1.42, RW=1.29, XT=-3.68, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN);
  const XN=3.74, YN=1.26, XG=1.98, arch=archOf(WR,YB), sZ=y=>HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const tap=x=>1-.20*Math.pow(Math.max(0,(x-2.95)/.79),1.15), bend=m=>{ const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,(p.getZ(i)+m.position.z)*tap(p.getX(i)+m.position.x)-m.position.z); m.geometry.computeVertexNormals(); return m; };
  const yG=x=>YR-(x-XG)*(YR-YN)/(XN-XG), GA=Math.atan2(YR-YN,XN-XG), glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-GA; return g; };
  bend(extrude([[3.42,.88],[XN-.04,1.14],[XN-.04,YN],[3.55,yG(3.55)-.03],[3.30,YL-.01],[3.05,YL],[XT,YL],[XT,.98],[XT+.16,YB],...AX.slice().reverse().flatMap(x=>arch(x,AR).reverse()),[3.32,YB]],HW*2,G,0,undefined,0));
  frustum(ring([[-3.35,.40],[2.9,.40],[3.3,.34]]),ring([[-3.60,.72],[3.1,.72],[3.5,.60]]),.50,1.14,G); add(bx(6.7,.34,1.62),DARK,-.10,1.24,0);
  { const S=x=>{ const y=Math.min(YR,yG(x)), t=tap(x), w=sZ(Math.max(y,YL-.08))*t, b=Math.min(YL,y-.03), wb=(y>YL?HW:Math.min(HW,sZ(y)))*t; return [x,[[b,-Math.max(wb,w)],[y-.02,-w],[y,-w+.03],[y,w-.03],[y-.02,w],[b,Math.max(wb,w)]]]; }; skin([XG,2.4,2.8,3.1,3.35,3.55,XN-.02].map(S),G); }
  const RL=.10; frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT+RL,RW],[XG+.01,RW]]),YL,YR,G);
  frustum(ring([[3.2,.74],[3.62,.68]]),ring([[3.2,1.04],[XN-.03,1.04]]),.74,1.22,G);
  SIDES.forEach(sd=>{ beam([XT,YL,sd*HW],[3.0,YL,sd*HW],.018,.018,P1); beam([XT+RL,YR,sd*RW],[XG,YR,sd*RW],.016,.016,P1); beam([XT,YL,sd*HW],[XT+RL,YR,sd*RW],.018,.018,P1); beam([XG,YR,sd*RW],[3.1,yG(3.1),sd*sZ(yG(3.1))*tap(3.1)],.016,.016,P1); }); add(bx(.02,.012,2.54),P1,XG,YR,0);

  // ---------- glacis: bolted plates, engine cover and intake on the right, driver on the left ----------
  { const A=glac(3.18); [-.70,0,.70].forEach(z=>{ add(bx(.80,.036,.66,.008),z?GP:G,0,.014,z*.99,A); bolts([-.33,0,.33].flatMap(x=>[-.27,0,.27].filter(q=>x||q).map(q=>[x,.036,z*.99+q])),'y',STEEL,A,.014); }); [-.98,.98].forEach(z=>put(tor(.040,.013,6,14),STEEL,.10,.05,z,A,0,HP));
    const B=glac(2.38); add(bx(.72,.010,1.06),GAP,0,.002,.62,B); add(bx(.70,.030,1.04,.008),GP,0,.014,.62,B); grille(-.02,.028,.62,.46,.74,11,P1,B); bolts(row(-.46,.46,8,z=>[.31,.030,.62+z]).concat(row(-.46,.46,8,z=>[-.31,.030,.62+z])),'y',STEEL,B,.012); [.30,.94].forEach(z=>grab([.27,.028,z-.06],[.27,.028,z+.06],[0,.035,0],STEEL,B));
    put(bx(.03,.09,2.3,.004),P1,2.80,yG(2.80)+.035,0,undefined,0,0,-GA+.35); bolts(row(-1.05,1.05,12,z=>[.415,.012,z]),'y',STEEL,B,.011);
    // driver: raised hatch ring on the break of the slope, three hooded vision blocks
    const D=glac(2.24,-.66); put(cy(.36,.40,.10,30),G,-.02,.03,0,D); const h=group(1.92,YR,-.66); put(cy(.37,.39,.07,30),G,0,.02,0,h); hatch(0,.05,0,.28,GP,h,PI*.5); [-.62,0,.62].forEach(a=>{ const q=group(Math.cos(a)*.44,-.03-.05*Math.cos(a),Math.sin(a)*.46,h); q.rotation.y=-a; add(bx(.15,.17,.22,.012),P1,0,.07,0,q); add(bx(.012,.075,.17),GLASS,.078,.095,0,q); add(bx(.19,.012,.24),P1,.012,.160,0,q); }); }
  // ---------- nose: lamp nacelles, shackles, plate, cable ----------
  add(bx(.05,.22,1.56,.008),P1,3.70,1.10,0); fuse([-.6,-.2,.2,.6].map(z=>at(bx(.04,.18,.03),3.735,1.10,z)),P1); bolts(row(-.70,.70,8,z=>[3.728,1.17,z]).concat(row(-.70,.70,8,z=>[3.728,1.03,z])),'x',STEEL,undefined,.013);
  SIDES.forEach(sd=>{ const z=sd*.98;
    extrude([[3.36,1.22],[3.60,1.22],[3.62,1.40],[3.56,1.50],[3.30,1.54]],.30,P1,z,undefined,.012); add(bx(.012,.20,.24),GAP,3.612,1.35,z); put(cy(.066,.066,.04,20),STEEL,3.62,1.37,z-sd*.045,undefined,0,0,HP); put(lathe([[0,.013],[.03,.010],[.056,-.002],[.059,-.013]],20),LAMP,3.642,1.37,z-sd*.045,undefined,0,0,-HP); put(cy(.032,.032,.03,14),M(0x5a3d20,{roughness:.4}),3.62,1.40,z+sd*.075,undefined,0,0,HP); put(cy(.028,.028,.03,14),LAMP,3.62,1.32,z+sd*.075,undefined,0,0,HP);
    fuse([-.06,0,.06].map(k=>at(cy(.007,.007,.27,6),3.685,1.36+k,z,HP)).concat([-.13,0,.13].map(k=>at(bx(.09,.15,.012),3.645,1.36,z+k))),STEEL);
    [-.028,.028].forEach(k=>add(bx(.16,.15,.022,.004),STEEL,3.72,.93,sd*.56+k)); put(tor(.056,.016,8,18,PI*1.35),STEEL,3.775,.89,sd*.56,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,3.76,.94,sd*.56,undefined,HP);
    const mx=2.72, my=yG(mx); rod([mx,my,sd*1.12],[mx+.10,my+.18,sd*1.34],.012,STEEL,undefined,8); rod([mx+.10,my+.10,sd*1.34],[mx+.10,my+.50,sd*1.34],.011,STEEL,undefined,8); rod([mx-.38,my+.17,sd*1.06],[mx+.10,my+.42,sd*1.34],.011,STEEL,undefined,8); put(bx(.055,.28,.18,.012),DARK,mx+.11,my+.34,sd*1.34,undefined,0,sd*.2); put(bx(.008,.23,.14),GLASS,mx+.078,my+.34,sd*1.335,undefined,0,sd*.2); });
  add(bx(.008,.085,.46),PALE,3.560+.17,.93,0); fuse([-.17,-.11,-.05,.01,.07,.12,.17].map((z,i)=>at(bx(.004,.050,i%2?.028:.013),3.736,.93,z)),DARK); add(bx(.12,.12,.50,.01),P1,3.67,.93,0);
  towCable([[3.72,1.00,.50],[3.775,.975,.28],[3.78,.965,0],[3.775,.975,-.28],[3.72,1.00,-.50]]);

  // =====================================================================
  // SIDES: thick bolted armour modules, a second row of plates between the wheels
  // =====================================================================
  const uH=(YR-YL)/Math.cos(SA), yU=(YL+YR)/2, MODS=[[1.60,.72],[.86,.74],[.11,.74],[-.64,.74],[-1.39,.74],[-2.14,.74]];
  SIDES.forEach(sd=>{ const o=sd;
    MODS.forEach(([x,w],i)=>{ const S=side(x,yU,sd); if(sd>0&&i===0) return;
      add(bx(w+.016,uH-.03,.012),GAP,0,0,o*.004,S); extrude([[-w/2+.006,-uH/2+.03],[w/2-.006,-uH/2+.03],[w/2-.006,uH/2-.05],[w/2-.04,uH/2-.02],[-w/2+.04,uH/2-.02],[-w/2+.006,uH/2-.05]],.085,G,o*.042,S,.014);
      bolts([-w/2+.08,0,w/2-.08].flatMap(a=>[-uH/2+.17,-.0,uH/2-.09].filter(b=>a||b).map(b=>[a,b,o*.086])),'z',STEEL,S,.017); fuse([-.26,.26].map(k=>at(bx(.09,.035,.06,.0),k*w/.74,uH/2-.005,o*.035)),STEEL,S);
      add(bx(w-.03,.045,.010),TEAM,0,-uH/2+.085,o*.086,S); if(i===3) grab([-.16,.10,o*.085],[.16,.10,o*.085],[0,0,o*.035],STEEL,S); });
    // engine side, right: shrouded exhaust and cooling louvre
    if(sd>0){ const S=side(1.60,yU,sd); add(bx(.72,.64,.040,.008),P1,0,0,o*.016,S); add(bx(.62,.40,.012),GAP,0,.08,o*.034,S); fuse(Array.from({length:13},(_,i)=>at(bx(.026,.38,.022),-.29+i*.0483,.08,o*.042,0,o*.5)),P1,S); bolts([-.33,0,.33].flatMap(a=>[-.16,.29].map(b=>[a,b,o*.036])),'z',STEEL,S,.012); add(bx(.70,.045,.010),TEAM,0,-uH/2+.085,o*.040,S);
      const E=side(2.28,1.76,sd); put(cy(.075,.075,.52,18),SOOT,0,-.02,o*.075,E,0,0,HP); add(bx(.50,.19,.014),P1,0,-.02,o*.160,E); add(bx(.50,.014,.15),P1,0,.078,o*.085,E); [-.22,.22].forEach(k=>add(bx(.024,.195,.15),P1,k,-.02,o*.085,E)); fuse(Array.from({length:10},(_,i)=>at(bx(.022,.12,.006),-.198+i*.044,-.02,o*.168)),GAP,E); }
    else { const E=side(2.26,1.78,sd); add(bx(.46,.24,.11,.012),GP,0,-.04,o*.055,E); add(bx(.48,.026,.125,.006),P1,0,.08,o*.057,E); fuse([-.14,.14].map(k=>at(bx(.03,.07,.014),k,.05,o*.115)),STEEL,E); }
    // rear quarter: tool locker and vent
    { const S=side(-3.06,yU,sd); add(bx(1.00,uH-.06,.010),GAP,0,0,o*.004,S); add(bx(.98,uH-.09,.060,.010),G,0,0,o*.030,S); add(bx(.60,.36,.012),GAP,.10,.05,o*.060,S); add(bx(.57,.33,.024,.006),GP,.10,.05,o*.070,S); fuse([-.10,.30].map(k=>at(bx(.034,.08,.016),k,.19,o*.088)),STEEL,S); fuse([-.06,.05].map(y=>at(bx(.46,.014,.010),.10,y,o*.084)),P1,S); bolts([-.44,-.28,.46].flatMap(a=>[-.18,.0,.24].map(b=>[a,b,o*.062])),'z',STEEL,S,.014); add(bx(.96,.045,.010),TEAM,0,-uH/2+.085,o*.062,S); }
    // step lockers in the gaps between the wheels and behind the last axle
    [[.18,.46],[-3.27,.62]].forEach(([x,w],i)=>{ const S=low(x,1.12,sd); add(bx(w,.56,.012),GAP,0,0,o*.004,S); add(bx(w-.03,.53,.050,.010),G,0,0,o*.026,S); fuse([at(bx(w*.8,.018,.012),0,.08,o*.055),at(bx(w*.8,.018,.012),0,-.12,o*.055)],P1,S); fuse([-.32,.32].map(k=>at(bx(.034,.08,.018),k*w,.21,o*.056)),STEEL,S); if(!i) grab([-.08,-.02,o*.05],[.08,-.02,o*.05],[0,0,o*.035],STEEL,S); });
    { const x=.18; rod([x-.24,.58,sd*1.36],[x+.24,.58,sd*1.36],.022,DARK,undefined,10); [-1,1].forEach(k=>rod([x+k*.20,.58,sd*1.36],[x+k*.20,.84,sd*1.28],.018,STEEL,undefined,8)); fuse(row(x-.18,x+.18,5,q=>at(bx(.03,.018,.12),q,.592,sd*1.31)),STEEL); }
    { const S=low(3.40,1.24,sd); }
    // arch lips, rubber skirts, mud flaps
    AX.forEach((cx,i)=>{ const f=m=>i?m:bend(m); f(extrude([...arch(cx,AR+.055),...arch(cx,AR-.01).reverse()],.09,P1,sd*(HW+.030),undefined,.008)); f(extrude([...arch(cx,AR+.022),...arch(cx,AR-.025).reverse()],.11,RUB,sd*(HW+.026),undefined,.004)); bolts(arch(cx,AR+.035).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.076)*tap(x)]),'z',STEEL,undefined,.011); if(i===1||i===3) put(bx(.022,.42,.38,.004),RUB,cx-.735,.64,sd*1.21,undefined,0,0,-.05); });
    [1.9,-.3,-3.4].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,YR+.035,sd*1.19,undefined,0,HP));
    rod([-1.35,YR+.11,sd*1.17],[-3.30,YR+.11,sd*1.17],.014,STEEL,undefined,8); fuse([-1.35,-2.0,-2.65,-3.30].map(x=>rodAt(V(x,YR-.01,sd*1.17),V(x,YR+.11,sd*1.17),.012,8)),STEEL);
  });
  // tow cable hung under the left modules
  { const f=(x,y)=>[x,y,-(HW+.040)]; cable([f(.48,1.405),f(.30,1.385),f(.18,1.38),f(.02,1.385),f(-.16,1.405)],.016,ROPE); [.50,-.18].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,1.405,-(HW+.040))); [.40,-.08].forEach(x=>add(bx(.03,.05,.05),STEEL,x,1.395,-(HW+.026))); }

  // =====================================================================
  // ROOF: commander's cupola, troop doors, air conditioning, lashed kit
  // =====================================================================
  { const C=group(1.10,YR,-.78); put(cy(.37,.41,.10,30),G,0,.045,0,C); hatch(0,.085,0,.27,GP,C,PI); for(let i=0;i<7;i++){ const a=-1.8+i*.6; scope(Math.cos(a)*.37,.07,Math.sin(a)*.37,a,P1,C,.14); } }
  { const x=-3.14; add(bx(.52,.19,1.10,.03),G,x,YR+.10,.34); add(bx(.54,.022,1.12),P1,x,YR+.03,.34); [.08,.60].forEach(z=>{ put(cy(.175,.175,.016,24),GAP,x,YR+.198,z); fuse([.05,.10,.155].map(r=>at(tor(r,.005,5,20),x,YR+.208,z,HP)).concat([0,1,2,3].map(i=>at(bx(.35,.008,.010),x,YR+.208,z,0,i*PI/4))),STEEL); }); fuse(Array.from({length:12},(_,i)=>at(bx(.012,.10,.045),x+.262,YR+.105,-.10+i*.080)),GAP); }
  can(-3.24,YR-.005,-.42,P2,undefined,HP); can(-3.24,YR-.005,-.62,P2,undefined,HP); add(bx(.44,.03,.46),STEEL,-3.24,YR+.008,-.52); fuse([.10,.25].flatMap(y=>[-3.45,-3.03].map(x=>rodAt(V(x,YR+y,-.74),V(x,YR+y,-.30),.010,6)).concat([-.74,-.30].map(z=>rodAt(V(-3.45,YR+y,z),V(-3.03,YR+y,z),.010,6)))).concat([[-3.45,-.74],[-3.45,-.30],[-3.03,-.74],[-3.03,-.30]].map(([x,z])=>rodAt(V(x,YR,z),V(x,YR+.26,z),.011,6))),STEEL);
  add(bx(.30,.22,.62,.03),CANV2,-3.18,YR+.10,-.96); fuse([-1.14,-.80].map(z=>at(bx(.31,.23,.024),-3.18,YR+.102,z)),CANV);
  { const g=group(1.58,YR+.03,.92); rod([-.46,0,0],[.36,0,0],.017,WOOD,g); add(bx(.26,.012,.19,.003),STEEL,.46,0,0,g); rod([-.46,0,.08],[.36,0,.08],.012,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.05,.16),STEEL,k,-.005,.03,g)); }
  panel(1.50,YR-.002,.42,.56,.72,GP); put(lathe([[.10,0],[.10,.035],[.07,.055],[0,.064]],20),P1,1.10,YR-.002,.98);
  bolts(row(-3.3,1.8,24,x=>[x,YR+.004,1.25]).concat(row(-3.3,1.8,24,x=>[x,YR+.004,-1.25])),'y',STEEL,undefined,.012);

  // =====================================================================
  // TAIL: full-width ramp with a door in it, side bins, lamps, hooks
  // =====================================================================
  { const x=XT, H=1.36, U=group(x+.02,1.44,0); U.rotation.z=-.06; add(bx(.014,H,1.66),GAP,-.012,0,0,U); add(bx(.07,H-.03,1.62,.010),G,-.036,0,0,U); add(bx(.012,1.10,.80),GAP,-.074,-.02,-.10,U); add(bx(.034,1.07,.77,.008),GP,-.084,-.02,-.10,U);
    add(bx(.034,.20,.32,.006),P1,-.106,.30,-.10,U); add(bx(.012,.13,.25),GLASS,-.126,.30,-.10,U); fuse([-.36,.32].map(y=>at(cy(.024,.024,.15,10),-.105,y,.31)),STEEL,U); add(bx(.03,.08,.20),DARK,-.108,-.04,-.36,U); grab([-.11,-.04,-.44],[-.11,-.04,-.28],[-.035,0,0],STEEL,U); fuse([-.45,-.22,.08].map(y=>at(bx(.016,.022,.68),-.106,y,-.10)),P1,U);
    fuse([-.74,.52,.74].map(z=>at(bx(.026,H-.10,.05),-.078,0,z)).concat([at(bx(.026,.05,1.56),-.078,.63,0),at(bx(.026,.05,1.56),-.078,-.63,0)]),P1,U); bolts(row(-.6,.6,7,y=>[-.094,y,.74]).concat(row(-.6,.6,7,y=>[-.094,y,-.74])),'x',STEEL,U,.013);
    fuse([-.62,-.2,.2,.62].map(z=>at(cy(.040,.040,.20,12),x-.05,.76,z,HP)),STEEL); 
    SIDES.forEach(sd=>{ const z=sd*1.115; add(bx(.24,.78,.44,.014),G,x-.05,1.72,z); add(bx(.012,.71,.38),GAP,x-.172,1.72,z); add(bx(.026,.69,.36,.006),GP,x-.178,1.72,z); fuse([1.52,1.92].map(y=>at(cy(.020,.020,.12,10),x-.192,y,z+sd*.18)),STEEL); grab([x-.19,1.66,z-sd*.12],[x-.19,1.80,z-sd*.12],[-.03,0,0],STEEL); fuse([1.48,1.96].map(y=>at(bx(.012,.016,.29),x-.193,y,z)),P1);
      add(bx(.10,.32,.20,.012),P1,x-.03,1.13,sd*1.24); [[.10,TAIL],[.01,M(0x5a3d20,{roughness:.4})],[-.08,LAMP]].forEach(([y,m])=>put(cy(.040,.040,.02,16),m,x-.088,1.13+y,sd*1.24,undefined,0,0,HP)); fuse([-.09,0,.09].map(k=>at(bx(.05,.32,.010),x-.105,1.13,sd*1.24+k)).concat([-.14,.14].map(y=>at(bx(.010,.010,.19),x-.128,1.13+y,sd*1.24))),STEEL);
      rod([x-.09,1.00,sd*.90],[x-.09,1.62,sd*.88],.026,STEEL,undefined,10); rod([x-.09,.92,sd*.90],[x-.09,1.30,sd*.89],.040,P1,undefined,12); hook(x-.05,.90,sd*1.0,-1,P1); add(bx(.12,.12,.40,.01),P1,x+.03,.88,sd*1.05); });
    put(cy(.06,.07,.14,16),STEEL,x-.06,.70,0,undefined,0,0,HP); add(bx(.24,.16,.40,.012),P1,x+.08,.70,0); put(tor(.055,.020,8,16),STEEL,x-.150,.70,0,undefined,HP); }

  // =====================================================================
  // CHASSIS
  // =====================================================================
  const WH=makeWheel({r:WR,w:.38,rim:.285,hub:1.05,lugs:20,studs:14,wm:W});
  rod([2.5,.72,0],[-2.2,.72,0],.05,STEEL,undefined,12);
  AX.forEach((cx,k)=>{ axle(cx,WR,WZ); SIDES.forEach(sd=>placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP)); });

  // =====================================================================
  // COMMAND BOX: raised rear roof, leaning walls, bolted side panels, front window slits, equipment on top
  // =====================================================================
  const XF=.62, XR=-2.80, BH=.56, BW=1.17, BT=1.07, YT=YR+BH, bz=y=>BW-(BW-BT)*(y-YR)/BH, BA=Math.atan((BW-BT)/BH);
  slab([[XR,-BW],[XF,-BW],[XF,BW],[XR,BW]],[[XR+.06,-BT],[XF-.34,-BT],[XF-.34,BT],[XR+.06,BT]],YR-.01,YT,G); add(bx(XF-XR+.10,.03,BW*2+.10),P1,(XF+XR)/2,YR+.012,0); add(bx(XF-XR-.36,.022,BT*2+.05,.006),P1,(XF+XR)/2-.14,YT+.006,0);
  SIDES.forEach(sd=>{ const o=sd; beam([XF-.34,YT,sd*BT],[XF,YR,sd*BW],.022,.022,P1); beam([XR+.06,YT,sd*BT],[XR,YR,sd*BW],.022,.022,P1);
    [[.0,.62],[-.70,.66],[-1.42,.66],[-2.14,.66]].forEach(([x,w],i)=>{ const S=group(x-.12,YR+BH/2,sd*bz(YR+BH/2)); S.rotation.x=-sd*BA; add(bx(w+.014,BH-.06,.010),GAP,0,0,o*.003,S); add(bx(w-.012,BH-.09,.045,.010),i%2?GP:G,0,0,o*.022,S); bolts([-w/2+.06,w/2-.06].flatMap(a=>[-.17,.0,.17].map(b=>[a,b,o*.046])),'z',STEEL,S,.013);
      if(i===1||i===3){ add(bx(.42,.26,.012),GAP,0,.02,o*.046,S); fuse(Array.from({length:8},(_,k)=>at(bx(.38,.012,.03),0,-.08+k*.029,o*.052,-o*.6)),P1,S); } else { add(bx(.36,.24,.022,.006),P1,0,.02,o*.052,S); fuse([-.11,.11].map(k=>at(bx(.03,.06,.014),k,.13,o*.066)),STEEL,S); grab([-.06,-.04,o*.06],[.06,-.04,o*.06],[0,0,o*.03],STEEL,S); } });
    // lashing rail along the roof edge
    rod([XF-.45,YT+.10,sd*(BT-.03)],[XR+.14,YT+.10,sd*(BT-.03)],.013,STEEL,undefined,8); fuse(row(XF-.45,XR+.14,6,x=>rodAt(V(x,YT-.01,sd*(BT-.03)),V(x,YT+.10,sd*(BT-.03)),.011,8)),STEEL);
    // camouflage-net rolls strapped along the roof edge and on the hull shoulder
    netRoll(-1.55,YT+.115,sd*.86,1.9,.125); smoke(XF-.05,YR+.26,sd*1.00,sd*.55,3,2,P1,undefined,.044); add(bx(.16,.16,.16),P1,XF-.16,YR+.20,sd*.98);
    put(tor(.036,.012,6,14),STEEL,XF-.42,YT+.03,sd*.80); });
  function netRoll(x,y,z,l,rr){ put(lathe([[0,-l/2],[rr*.75,-l/2+.004],[rr,-l/2+.05],[rr*.95,-l*.3],[rr*1.05,-l*.12],[rr*.96,l*.05],[rr*1.05,l*.24],[rr*.97,l*.4],[rr,l/2-.05],[rr*.75,l/2-.004],[0,l/2]],14),NET,x,y,z,undefined,0,0,HP); let q=7; const rn=()=>(q=q*48271%2147483647)/2147483647; q=Math.round(1000+Math.abs(z*1000)+x*100);
    [NET2,CANV].forEach((m,k)=>fuse(Array.from({length:26},()=>{ const a=rn()*PI*2, u=(rn()-.5)*(l-.1); return at(bx(.09,.008,.05),x+u,y+Math.sin(a)*rr*1.03,z+Math.cos(a)*rr*1.03,-a+HP,rn(),0); }),m)); fuse(row(-l*.36,l*.36,4,k=>at(tor(rr*1.06,.008,5,16),x+k,y,z,0,HP)),RUB); }
  // sloping front: two armoured windows, lamp bar
  { const a=Math.atan2(.34,BH), S=group(XF-.17,YR+BH/2,0); S.rotation.z=a; SIDES.forEach(k=>{ add(bx(.05,.30,.66,.010),P1,.012,.02,k*.44,S); add(bx(.012,.20,.54),GAP,.036,.03,k*.44,S); add(bx(.012,.165,.50),GLASS,.042,.03,k*.44,S); bolts([-.29,.29].flatMap(z=>[-.10,.14].map(y=>[.038,y,k*.44+z])),'x',STEEL,S,.010); }); bolts(row(-1.0,1.0,11,z=>[.006,-.25,z]),'x',STEEL,S,.012); }
  // roof of the box: hatch, equipment cases, cooling unit, cable runs, recognition panel
  hatch(-1.05,YT+.012,-.34,.27,GP,undefined,PI); [-.6,0,.6].forEach(a=>scope(-1.05+Math.cos(a)*.38,YT+.01,-.34+Math.sin(a)*.38,a,P1,undefined,.13)); cloth(.52,.56,TEAM,-1.72,YT+.026,-.32,undefined,0,.003);
  add(bx(.56,.22,.44,.016),GP,-2.32,YT+.12,-.40); add(bx(.58,.018,.46),P1,-2.32,YT+.235,-.40); fuse(Array.from({length:7},(_,i)=>at(bx(.012,.14,.03),-2.032,YT+.12,-.55+i*.05)),GAP); grab([-2.42,YT+.245,-.40],[-2.22,YT+.245,-.40],[0,.03,0],STEEL);
  add(bx(.62,.20,.52,.016),G,-2.30,YT+.11,.34); put(cy(.19,.19,.014,24),GAP,-2.30,YT+.215,.34); fuse([.06,.12,.175].map(r=>at(tor(r,.005,5,20),-2.30,YT+.225,.34,HP)).concat([0,1,2,3].map(i=>at(bx(.38,.008,.010),-2.30,YT+.225,.34,0,i*PI/4))),STEEL);
  put(lathe([[.13,0],[.13,.05],[.10,.09],[.05,.115],[0,.12]],20),PALE,-1.52,YT+.01,.42); put(lathe([[.13,0],[.13,.05],[.10,.09],[.05,.115],[0,.12]],20),PALE,-1.52,YT+.01,.14); [.42,.14].forEach(z=>put(cy(.15,.16,.02,20),P1,-1.52,YT+.018,z));
  [0,.05,.10].forEach(k=>cable([[-.62,YT+.03,.42+k],[-.95,YT+.028,.52+k],[-1.6,YT+.028,.60+k*.6],[-2.0,YT+.06,.36+k]],.012,RUB)); bolts(row(XF-.42,XR+.12,16,x=>[x,YT+.02,1.045]).concat(row(XF-.42,XR+.12,16,x=>[x,YT+.02,-1.045])),'y',STEEL,undefined,.010);
  // six whip aerials on sprung bases, stepped heights
  [[-2.66,YT,.62,2.9],[-2.66,YT,-.70,2.6],[-.02,YT,-.92,2.3],[.02,YT,.98,1.9],[-3.42,YR-.01,1.12,2.7],[.98,YR-.01,1.10,1.7]].forEach(([x,y,z,h])=>{ add(bx(.17,.05,.17,.008),P1,x,y+.02,z); whip(x,y+.03,z,h); });
  // telescopic mast: foot bracket on the left wall, four sections, stays, head with a panel aerial pair
  { const x=-3.02, z=-1.02, y0=YR; add(bx(.34,.10,.34,.012),P1,x,y0+.04,z); [[.085,.0,.95],[.068,.92,.70],[.052,1.58,.62],[.038,2.16,.58]].forEach(([q,a,h],i)=>{ put(cy(q,q,h,18),i%2?P1:G,x,y0+.08+a+h/2,z); put(cy(q+.016,q+.016,.05,18),STEEL,x,y0+.08+a+h-.02,z); }); beam([XR+.05,YR+.40,-.98],[x+.02,YR+.40,z],.06,.05,P1); beam([x+.16,YR+.06,z+.10],[x+.02,YR+.72,z+.02],.03,.03,STEEL);
    const H=group(x,y0+2.84,z); add(bx(.10,.12,.10,.01),P1,0,.0,0,H); rod([0,.03,-.34],[0,.03,.34],.018,STEEL,H,10); [-.30,.30].forEach(k=>{ add(bx(.07,.36,.15,.012),PALE,.03,.10,k,H); add(bx(.03,.30,.05),P1,-.02,.10,k,H); }); put(cy(.012,.016,.55,8),DARK,0,.34,0,H); put(cy(.05,.05,.10,14),PALE,0,.62,0,H);
    cable([[x+.05,y0+.14,z+.12],[x+.13,y0+.8,z+.03],[x+.08,y0+1.7,z],[x+.05,y0+2.8,z]],.010,RUB); [[-2.75,YT,-.95],[-3.60,YR,-.75],[-2.72,YT,-.55]].forEach(p=>rod(p,[x,y0+2.18,z],.004,DARK,undefined,5)); }
  // =====================================================================
  // SATELLITE PANEL: turning pedestal, fork, flat tilted array
  // =====================================================================
  const TX=-.30, TZ=.52, T=group(TX,YT+.02,TZ); T.userData.part='T';
  put(cy(.30,.33,.05,30),P1,TX,YT+.02,TZ); put(cy(.26,.28,.07,30),STEEL,0,.05,0,T); bolts(Array.from({length:12},(_,i)=>[Math.cos(i*PI/6)*.235,.09,Math.sin(i*PI/6)*.235]),'y',STEEL,T,.010); put(cy(.12,.16,.22,20),G,0,.19,0,T); add(bx(.20,.10,.62,.014),P1,0,.33,0,T); SIDES.forEach(k=>{ beam([0,.33,k*.29],[.02,.66,k*.29],.10,.045,G,T); put(cy(.055,.055,.07,18),STEEL,.02,.66,k*.30,T,HP); }); rod([-.10,.36,0],[-.16,.72,0],.022,LAMP,T,12); add(bx(.18,.16,.24,.012),P1,-.16,.30,.0,T);
  { const A=group(.03,.68,0,T); A.rotation.z=.66; add(bx(.075,.84,1.06,.014),G,.02,.06,0,A); add(bx(.020,.79,1.01,.004),PANEL,.064,.06,0,A); fuse(row(-.42,.42,8,z=>at(bx(.008,.78,.008),.076,.06,z)).concat(row(-.28,.40,7,y=>at(bx(.008,.008,1.0),.076,y,0))),SEAMP,A); fuse([at(bx(.03,.86,.03),.05,.06,.53),at(bx(.03,.86,.03),.05,.06,-.53),at(bx(.03,.03,1.08),.05,.48,0),at(bx(.03,.03,1.08),.05,-.36,0)],P1,A);
    fuse([-.3,0,.3].map(z=>at(bx(.05,.72,.05),-.035,.06,z)).concat([-.2,.3].map(y=>at(bx(.05,.05,.92),-.035,y,0))),P1,A); add(bx(.12,.24,.34,.012),GP,-.09,.06,0,A); [-.42,.42].forEach(z=>grab([-.02,.0,z],[-.02,.16,z],[-.05,0,0],STEEL,A)); cable([[-.12,-.02,.1],[-.24,-.22,.12],[-.20,-.42,.06]],.014,RUB,A,16); }
  wrapCamo(HW,YR+.3,3.7,1.2,2.4);
}});
