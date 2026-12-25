// VBMR Griffon: 6x6 multi-role armoured personnel carrier with a remote 12.7 mm mount.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-griffon', nation:'France', name:'VBMR Griffon', role:'Armoured personnel carrier (6×6)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K, SEED = 3;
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
  // HULL: high box body on a 6x6 chassis, short sloping bonnet, tall armoured cab
  // =====================================================================
  const AX=[2.30,-.72,-2.24], WR=.625, WZ=1.055, YB=.80, YL=1.50, YR=2.70, HW=1.18, RW=1.06, XT=-3.56, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN);
  const sZ=y=>HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const arch=(cx,r,y0=YB)=>{ const q=[]; const t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.74; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  const XF=3.46, XB=2.72, YBN=1.90, WX0=2.66, WX1=2.04, WY1=2.66, WA=Math.atan2(WY1-YBN,WX0-WX1), xs=y=>WX0-(y-YBN)*(WX0-WX1)/(WY1-YBN);
  // lower sides with the wheel arches, mine-deflecting belly, wheel wells
  extrude([[3.42,.98],[XF,1.20],[3.42,YL],[XT,YL],[XT,.92],[XT+.10,YB],...arch(AX[2],.74).reverse(),...arch(AX[1],.74).reverse(),...arch(AX[0],.75).reverse(),[3.30,YB]],HW*2,G,0,undefined,.015);
  frustum(ring([[-3.40,.30],[3.05,.30]]),ring([[-3.50,.66],[3.28,.66]]),.62,1.15,DARK); add(bx(6.6,.36,1.36),DARK,-.15,1.30,0);
  // cabin and troop box in one shell, leaning in to the roof
  frustum(ring([[XT,HW],[xs(YL),HW]]),ring([[XT+.10,RW],[xs(YR),RW]]),YL,YR,G);
  const YT=YR+.035; frustum(ring([[XT+.10,RW],[xs(YR),RW]]),ring([[XT+.16,RW-.09],[xs(YR)-.09,RW-.09]]),YR,YT,G);
  // bonnet
  const BY=x=>YBN+.02-(x-2.6)*.36, BSX=(x,t)=>{ const y=BY(x), w=sZ(y)*t, b=HW*t; return [x,[[YL-.02,-b],[YL+.02,-b],[y-.05,-w],[y,-w+.07],[y,w-.07],[y-.05,w],[YL+.02,b],[YL-.02,b]]]; };
  skin([BSX(2.55,1),BSX(2.9,1),BSX(3.25,.985),BSX(3.44,.965)],G);
  const BA=Math.atan(.36), bon=(x,z=0)=>{ const g=group(x,BY(x),z); g.rotation.z=-BA; return g; };
  SIDES.forEach(sd=>{ beam([XT+.10,YR,sd*RW],[xs(YR),YR,sd*RW],.018,.018,P1); beam([XT,YL,sd*HW],[2.6,YL,sd*HW],.018,.018,P1); beam([xs(1.93),1.93,sd*sZ(1.93)],[xs(YR),YR,sd*RW],.022,.022,P1); beam([XT,YL,sd*HW],[XT+.10,YR,sd*RW],.018,.018,P1); beam([2.6,BY(2.6)-.05,sd*sZ(BY(2.6)-.05)],[3.25,BY(3.25)-.05,sd*sZ(BY(3.25)-.05)*.985],.014,.014,P1); });
  { const E=bon(3.02); add(bx(.70,.010,1.74),GAP,0,.0,0,E); add(bx(.68,.026,1.72,.008),GP,0,.012,0,E); grille(-.02,.024,.0,.40,.84,9,P1,E); fuse([-.62,-.2,.2,.62].map(z=>at(cy(.018,.018,.16,8),-.35,.024,z,HP)),STEEL,E);
    SIDES.forEach(s=>{ grab([.26,.024,s*.62-.08],[.26,.024,s*.62+.08],[0,.035,0],STEEL,E); fuse([at(bx(.10,.026,.05),.2,.022,s*.875),at(bx(.10,.026,.05),-.2,.022,s*.875)],STEEL,E); put(tor(.034,.011,6,14),STEEL,-.2,.05,s*.68,E,0,HP); }); bolts(row(-.8,.8,14,z=>[.31,.026,z]).concat(row(-.8,.8,14,z=>[-.31,.026,z])),'y',STEEL,E,.011); }

  // ---------- front: radiator guard, lamp nacelles, heavy bumper with winch ----------
  { const x=XF-.03; put(bx(.05,.46,1.24,.01),P1,x+.012,1.29,0); add(bx(.014,.39,1.16),GAP,x+.036,1.29,0); fuse(Array.from({length:8},(_,i)=>at(bx(.05,.012,1.16),x+.052,1.125+i*.047,0,0,0,-.55)),P1); fuse([-.36,0,.36].map(z=>at(bx(.045,.39,.028),x+.05,1.29,z)),P1); bolts(row(-.56,.56,9,z=>[x+.042,1.50,z]).concat(row(-.56,.56,9,z=>[x+.042,1.08,z])),'x',STEEL,undefined,.011);
    SIDES.forEach(sd=>{ const z=sd*.90; extrude([[3.30,1.06],[x+.06,1.06],[x+.075,1.32],[x+.0,1.47],[3.30,1.50]],.46,P1,z,undefined,.012); add(bx(.012,.20,.38),GAP,x+.074,1.20,z).rotation.z=-.06; put(cy(.080,.080,.04,22),STEEL,x+.08,1.205,z-sd*.09,undefined,0,0,HP); put(lathe([[0,.014],[.04,.010],[.066,-.003],[.070,-.015]],22),LAMP,x+.102,1.205,z-sd*.09,undefined,0,0,-HP);
      put(cy(.045,.045,.03,18),M(0x5a3d20,{roughness:.4}),x+.08,1.245,z+sd*.055,undefined,0,0,HP); put(cy(.036,.036,.03,16),LAMP,x+.08,1.155,z+sd*.055,undefined,0,0,HP); put(cy(.030,.030,.03,16),DARK,x+.08,1.205,z+sd*.145,undefined,0,0,HP);
      fuse([-.07,0,.07].map(k=>at(cy(.007,.007,.42,6),x+.150,1.205+k,z,HP)).concat([-.20,-.0,.20].map(k=>at(bx(.09,.17,.012),x+.105,1.205,z+k))),STEEL);
      // bumper horns, tow eyes, corner markers
      extrude([[3.22,.74],[3.66,.74],[3.76,.84],[3.76,1.00],[3.70,1.05],[3.22,1.05]],.62,P1,sd*.88,undefined,.014); [-.028,.028].forEach(k=>add(bx(.13,.13,.022,.004),STEEL,3.785,.87,sd*.62+k)); put(tor(.054,.016,8,18,PI*1.35),STEEL,3.82,.83,sd*.62,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,3.81,.88,sd*.62,undefined,HP);
      put(cy(.055,.055,.03,18),DARK,3.765,.93,sd*.98,undefined,0,0,HP); put(cy(.046,.046,.012,18),LAMP,3.782,.93,sd*.98,undefined,0,0,HP); bolts([[3.765,.97,sd*1.12],[3.765,.87,sd*1.12],[3.765,.97,sd*.80],[3.765,.87,sd*.80]],'x',STEEL,undefined,.013); fuse(row(3.34,3.64,6,q=>at(bx(.014,.014,.46),q,1.056,sd*.90)),STEEL);
      rod([3.70,1.02,sd*1.14],[3.72,1.62,sd*1.16],.007,STEEL,undefined,6); add(bx(.012,.07,.05),PALE,3.72,1.60,sd*1.16); });
    add(bx(.36,.24,1.16,.012),P1,3.52,.88,0); add(bx(.012,.11,.40),GAP,3.705,.90,0); [-.215,.215].forEach(z=>put(cy(.022,.022,.13,12),STEEL,3.71,.90,z)); [-.04,.04].forEach(k=>put(cy(.020,.020,.38,12),STEEL,3.712,.90+k,0,undefined,HP)); put(tor(.040,.014,8,14,PI*1.55),STEEL,3.76,.87,.05,undefined,0,0,-.6); rod([3.6,.90,.05],[3.75,.90,.05],.011,ROPE,undefined,6);
    add(bx(.008,.075,.32),PALE,3.708,.93,-.39); fuse([-.12,-.08,-.04,.0,.04,.08,.12].map((z,i)=>at(bx(.004,.045,i%2?.022:.011),3.713,.93,z-.39)),DARK);
    put(bx(.55,.03,1.5,.004),P1,3.28,.70,0,undefined,0,0,.42); }

  // ---------- windscreen: two big armoured panes, brow with work lamps ----------
  const WS=face((WX0+WX1)/2,(YBN+WY1)/2,WA), WL=Math.hypot(WY1-YBN,WX0-WX1);
  SIDES.forEach(sd=>{ const z=sd*.515, l=.76, w=.88, x0=.01; add(bx(l+.11,.034,w+.11,.008),P1,x0,.012,z,WS); add(bx(l,.012,w),GAP,x0,.028,z,WS); add(bx(l-.06,.016,w-.06),GLASS,x0,.034,z,WS);
    bolts(row(-.44,.44,9,k=>[x0-l/2-.028,.034,z+k]).concat(row(-.44,.44,9,k=>[x0+l/2+.028,.034,z+k])).concat(row(-.3,.3,6,k=>[x0+k,.034,z-w/2-.028])).concat(row(-.3,.3,6,k=>[x0+k,.034,z+w/2+.028])),'y',STEEL,WS,.011);
    const wz=z-sd*.16; rod([x0+l/2,.055,wz],[x0-.10,.056,wz+sd*.22],.008,DARK,WS,6); rod([x0-.28,.054,wz+sd*.12],[x0+.06,.054,wz+sd*.32],.008,RUB,WS,6); put(cy(.022,.026,.06,10),DARK,x0+l/2+.015,.035,wz,WS); });
  put(bx(.17,.024,1.96,.005),P1,WX1+.05,YR+.028,0,undefined,0,0,-.14); SIDES.forEach(s=>{ add(bx(.05,.07,.05),STEEL,WX1-.02,YR+.05,s*.80); add(bx(.09,.09,.17,.012),DARK,WX1+.01,YR+.115,s*.80); add(bx(.012,.065,.14),LAMP,WX1+.058,YR+.115,s*.80); });

  // =====================================================================
  // SIDES: cab doors, bolt-on armour panels, small windows, racks and lockers
  // =====================================================================
  function pane(S,o,w,h){ add(bx(w+.11,h+.11,.034,.006),P1,0,0,o*.034,S); add(bx(w,h,.012),GAP,0,0,o*.050,S); add(bx(w-.045,h-.045,.014),GLASS,0,0,o*.055,S);
    bolts(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[k,h/2+.028,o*.054]).concat(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[k,-h/2-.028,o*.054])).concat([[-w/2-.028,0,o*.054],[w/2+.028,0,o*.054]]),'z',STEEL,S,.010); }
  function plateOn(S,o,w,h){ add(bx(w+.018,h+.018,.010),GAP,0,0,o*.004,S); add(bx(w-.006,h-.006,.030,.006),G,0,0,o*.016,S); const n=Math.max(2,Math.round(h/.30)), m=Math.max(2,Math.round(w/.30)), p=[]; row(-h/2+.05,h/2-.05,n,y=>p.push([-w/2+.04,y,o*.033],[w/2-.04,y,o*.033])); if(m>2) row(-w/2+.04,w/2-.04,m,x=>p.push([x,h/2-.05,o*.033],[x,-h/2+.05,o*.033])); bolts(p,'z',STEEL,S,.014); }
  const kitbag=(S,x,y,z,l,r,m)=>{ put(cy(r,r,l,14),m,x,y,z,S,0,0,HP); [-.28,.28].forEach(k=>put(tor(r+.003,.007,5,16),RUB,x+k*l,y,z,S,0,HP)); [-1,1].forEach(k=>put(tor(r*.5,.012,5,12),m===CANV?CANV2:CANV,x+k*l/2,y,z,S,0,HP)); };
  SIDES.forEach(sd=>{ const o=sd, yU=(YL+YR)/2, uH=(YR-YL)/Math.cos(SA);
    // cab door: window cut back along the windscreen pillar
    { const dx=1.46, S=side(dx,yU,sd), H=uH/2, p=[[-.50,-H+.03],[.62,-H+.03],[.80,-.16],[.42,H-.08],[-.50,H-.08]], q=p.map(([x,y])=>[x*1.02+.004,y+(y>0?.014:-.014)]); extrude(q,.010,GAP,o*.004,S,0); extrude(p,.034,G,o*.018,S,.006);
      const w1=[[-.36,-.06],[.58,-.06],[.36,.42],[-.36,.42]], c=[.08,.17], sc=k=>w1.map(([x,y])=>[c[0]+(x-c[0])*k,c[1]+(y-c[1])*k*1.03]); extrude(sc(1.15),.034,P1,o*.046,S,.005); extrude(sc(1),.012,GAP,o*.063,S,0); extrude(sc(.93),.014,GLASS,o*.068,S,0);
      bolts([[-.39,0],[-.39,.12],[-.39,.24],[-.39,.36],[-.24,.453],[-.06,.453],[.12,.453],[.30,.453],[-.24,-.092],[0,-.092],[.24,-.092],[.48,-.092],[.55,.13],[.47,.30]].map(([x,y])=>[x,y,o*.066]),'z',STEEL,S,.010);
      add(bx(.24,.08,.02,.005),DARK,-.33,-.24,o*.045,S); grab([-.42,-.24,o*.045],[-.26,-.24,o*.045],[0,0,o*.035],STEEL,S); fuse([-.44,-.26].map(y=>at(cy(.026,.026,.15,10),.63,y,o*.036)),STEEL,S); fuse([-.44,-.26].map(y=>at(bx(.20,.06,.014),.52,y,o*.038)),P1,S); put(cy(.028,.028,.16,10),STEEL,-.05,H-.05,o*.03,S,0,0,HP); add(bx(.80,.018,.012),P1,.02,-.36,o*.038,S);
      grab([-.60,-.40,0],[-.60,.10,0],[0,0,o*.055],STEEL,S); }
    // troop box: bolted armour panels, the middle ones carrying small windows
    const PN=[[.50,.76],[-.32,.80],[-1.16,.80],[-1.98,.78],[-2.80,.80]]; PN.forEach(([x,w],i)=>{ const S=side(x-.02,2.13,sd); plateOn(S,o,w,1.00); if(i>0&&i<4){ const W2=side(x-.02,2.32,sd); pane(W2,o,.40,.27); } });
    { const S=side(.48,2.18,sd); if(sd>0){ add(bx(.50,.52,.05,.008),P1,0,0,o*.045,S); for(let i=0;i<11;i++) put(bx(.42,.022,.014),GAP,0,-.20+i*.040,o*.070,S,o*.4); bolts([-.225,.225].flatMap(x=>[-.23,0,.23].map(y=>[x,y,o*.072])),'z',STEEL,S,.011); } else { put(cy(.085,.085,.74,20),SOOT,0,.05,o*.13,S); put(cy(.05,.05,.24,16),SOOT,0,.50,o*.13,S); put(cy(.040,.040,.012,16),GAP,0,.624,o*.13,S); add(bx(.25,.62,.014),P1,0,.03,o*.232,S); [-.125,.125].forEach(k=>add(bx(.014,.62,.21),P1,k,.03,o*.13,S)); fuse(Array.from({length:12},(_,i)=>at(bx(.17,.018,.006),0,-.22+i*.045,o*.241)),GAP,S); } }
    // rack along the flank: tube rails with lashed bags and boxes
    { const S=side(-1.90,1.80,sd), z1=o*.165, L=1.32; [-.14,.03].forEach(y=>rod([-L,y,z1],[L,y,z1],.013,STEEL,S,8)); [-L,-L/2,0,L/2,L].forEach(x=>{ rod([x,-.15,o*.02],[x,-.15,z1],.012,STEEL,S,8); rod([x,-.15,z1],[x,.04,z1],.012,STEEL,S,8); rod([x,.03,z1],[x,.03,o*.03],.010,STEEL,S,8); }); add(bx(L*2,.012,.13),STEEL,0,-.150,o*.092,S); 
      if(sd>0){ kitbag(S,-.82,-.062,o*.092,.66,.074,CANV); kitbag(S,.02,-.066,o*.092,.62,.070,CANV2); add(bx(.46,.20,.125,.01),P2,.80,-.045,o*.092,S); fuse([-.14,.14].map(k=>at(bx(.022,.21,.133),.80+k,-.045,o*.092)),CANV,S); }
      else { [-.98,-.66].forEach(x=>{ add(bx(.29,.36,.125,.014),P2,x,.040,o*.092,S); fuse([at(bx(.30,.016,.132),x,-.03,o*.092),at(bx(.30,.016,.132),x,.12,o*.092)],P1,S); fuse([at(bx(.16,.018,.05),x,.245,o*.092)],STEEL,S); }); kitbag(S,-.05,-.060,o*.092,.72,.074,CANV); add(bx(.50,.16,.125,.01),P2,.80,-.065,o*.092,S); fuse([-.15,.15].map(k=>at(bx(.022,.17,.133),.80+k,-.065,o*.092)),CANV,S); } }
    // lower side: lockers between the first and second axles with a step
    [[1.10,.62],[.42,.62]].forEach(([x,w])=>{ const S=low(x,1.10,sd); add(bx(w,.60,.012),GAP,0,.02,o*.004,S); add(bx(w-.03,.57,.040,.008),G,0,.02,o*.022,S); fuse([at(bx(w*.8,.018,.012),0,.14,o*.045),at(bx(w*.8,.018,.012),0,-.10,o*.045)],P1,S); fuse([-.2,.2].map(k=>at(bx(.035,.09,.018),k,.25,o*.046)),STEEL,S); fuse([-.2,.2].map(k=>at(cy(.016,.016,.11,8),k,-.27,o*.040,0,0,HP)),STEEL,S); });
    rod([1.40,.66,sd*1.17],[.16,.66,sd*1.17],.026,DARK,undefined,12); rod([1.40,.66,sd*1.02],[.16,.66,sd*1.02],.020,DARK,undefined,10); [1.30,.78,.26].forEach(x=>beam([x,.66,sd*1.17],[x,.86,sd*.98],.05,.05,STEEL)); fuse(row(.24,1.32,11,x=>at(bx(.03,.02,.17),x,.672,sd*1.095)),STEEL);
    { const S=low(-3.27,1.14,sd); add(bx(.44,.50,.03,.006),G,0,0,o*.014,S); bolts([-.17,0,.17].flatMap(a=>[-.19,.19].map(b=>[a,b,o*.030])),'z',STEEL,S,.012); }
    // arch lips, rubber skirts, mud flaps
    AX.forEach((cx,i)=>{ const r=i?.74:.75; extrude([...arch(cx,r+.09),...arch(cx,r).reverse()],.09,P1,sd*(HW+.035),undefined,.010); extrude([...arch(cx,r+.045),...arch(cx,r-.01).reverse()],.12,RUB,sd*(HW+.030),undefined,.004); bolts(arch(cx,r+.065).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.083)]),'z',STEEL,undefined,.012); put(bx(.022,.44,.38,.004),RUB,cx-.79,.66,sd*1.03,undefined,0,0,-.05); });
    // slim stripe along the belt, broken at the door shuts
    [[2.42,2.10],[2.0,.98],[.90,-3.50]].forEach(([a,b],i)=>add(bx(a-b,.050,.010),TEAM,(a+b)/2,.035,o*(i===1?.038:.006),side(0,YL,sd)));
    // roof edge bolts, lifting eyes
    { const S=side(-.8,YR-.05,sd); bolts(row(-2.6,2.7,28,x=>[x,0,0]),'z',STEEL,S,.011); } [1.0,-.80,-3.2].forEach(x=>{ const S=side(x,YR-.055,sd); add(bx(.10,.08,.016),P1,0,-.02,o*.008,S); put(tor(.036,.012,6,14),STEEL,0,-.04,o*.026,S,.3); });
    // truck mirrors on tube arms
    { const x=2.36; rod([x-.06,2.02,sd*1.13],[x+.22,2.06,sd*1.30],.014,STEEL,undefined,8); rod([x-.32,2.50,sd*1.07],[x+.16,2.50,sd*1.30],.014,STEEL,undefined,8); rod([x+.22,2.02,sd*1.30],[x+.16,2.56,sd*1.30],.012,STEEL,undefined,8); put(bx(.07,.36,.21,.014),DARK,x+.18,2.33,sd*1.29,undefined,0,sd*.2); put(bx(.008,.30,.17),GLASS,x+.142,2.33,sd*1.285,undefined,0,sd*.2); put(bx(.06,.14,.19,.012),DARK,x+.20,2.09,sd*1.29,undefined,0,sd*.2); }
  });
  // tow cable hung along the left belt
  { const f=(x,y)=>[x,y,-(sZ(y)+.055)]; towCable([f(1.0,1.62),f(.5,1.565),f(-.0,1.56),f(-.40,1.62)]); }

  // =====================================================================
  // TAIL: ramp with its door, stowage bins, lamps, hooks
  // =====================================================================
  const RA=Math.atan(.10/(YR-YL)), U=group(XT+.05,2.06,0); U.rotation.z=-RA;
  add(bx(.014,1.12,1.42),GAP,-.004,-.0,0,U); add(bx(.05,1.09,1.39,.008),G,-.024,0,0,U); add(bx(.012,.92,.80),GAP,-.052,-.06,-.12,U); add(bx(.03,.90,.78,.006),GP,-.060,-.06,-.12,U); add(bx(.03,.30,.40,.006),P1,-.082,.18,-.12,U); add(bx(.012,.23,.33),GAP,-.098,.18,-.12,U); add(bx(.012,.20,.30),GLASS,-.103,.18,-.12,U); bolts(row(-.18,.18,5,k=>[-.100,.315,k-.12]).concat(row(-.18,.18,5,k=>[-.100,.045,k-.12])),'x',STEEL,U,.009);
  fuse([-.35,.25].map(y=>at(cy(.024,.024,.14,10),-.075,y,.29)),STEEL,U); add(bx(.02,.07,.18),DARK,-.082,-.18,-.38,U); grab([-.085,-.18,-.45],[-.085,-.18,-.31],[-.035,0,0],STEEL,U); fuse([-.45,0,.45].map(y=>at(bx(.016,.022,1.30),-.052,y,0)).filter((_,i)=>i!==1),P1,U); fuse([.36,.52,.66].map(z=>at(bx(.016,.94,.022),-.052,-.03,z)),P1,U);
  add(bx(.10,.44,1.38,.01),G,XT-.02,1.20,0); fuse([-.45,-.15,.15,.45].map(z=>at(bx(.02,.36,.03),XT-.075,1.20,z)),P1); fuse([-.55,0,.55].map(z=>at(cy(.035,.035,.24,12),XT-.05,1.46,z,HP)),STEEL); add(bx(.18,.05,1.30,.008),STEEL,XT-.07,.96,0); fuse(row(-.6,.6,14,z=>at(bx(.18,.016,.02),XT-.07,.992,z)),STEEL);
  SIDES.forEach(sd=>{ const z=sd*.915, x=XT-.085; add(bx(.22,.86,.36,.012),G,x+.06,2.02,z); add(bx(.012,.80,.31),GAP,x-.052,2.02,z); add(bx(.026,.78,.29,.006),GP,x-.058,2.02,z); fuse([1.80,2.24].map(y=>at(cy(.020,.020,.12,10),x-.07,y,z+sd*.15)),STEEL); grab([x-.07,1.95,z-sd*.09],[x-.07,2.09,z-sd*.09],[-.03,0,0],STEEL); fuse([at(bx(.012,.016,.24),x-.073,1.78,z),at(bx(.012,.016,.24),x-.073,2.26,z)],P1);
    add(bx(.10,.32,.20,.012),P1,XT-.04,1.32,sd*1.02); [[.10,TAIL],[.02,M(0x5a3d20,{roughness:.4})],[-.07,LAMP]].forEach(([y,m])=>put(cy(.040,.040,.02,16),m,XT-.098,1.32+y,sd*1.02,undefined,0,0,HP)); fuse([-.09,0,.09].map(k=>at(bx(.05,.32,.010),XT-.115,1.32,sd*1.02+k)).concat([-.14,.14].map(y=>at(bx(.010,.010,.19),XT-.138,1.32+y,sd*1.02))),STEEL);
    hook(XT-.05,.88,sd*.80,-1,P1); add(bx(.12,.20,.60,.012),P1,XT+.02,.86,sd*.85); });
  grab([XT+.06,2.62,-.5],[XT+.06,2.62,.5],[-.06,0,0],STEEL);

  // =====================================================================
  // CHASSIS: axles, wishbones, coil and damper, drive line
  // =====================================================================
  const WH=makeWheel({r:WR,w:.38,rim:.285,hub:1.05,lugs:20,studs:14,wm:W});
  rod([2.2,.72,0],[-2.2,.72,0],.05,STEEL,undefined,12); add(bx(.8,.34,.5,.03),STEEL,.7,.72,0);
  AX.forEach((cx,k)=>{ put(lathe([[0,-.20],[.12,-.18],[.19,-.06],[.19,.06],[.12,.18],[0,.20]],20),W,cx,.68,0,undefined,HP);
    SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); rod([cx,.68,sd*.14],[cx,WR,sd*.92],.040,STEEL,undefined,12); put(cy(.12,.145,.22,18),W,cx,WR,sd*.84,undefined,HP);
      beam([cx+.22,.58,sd*.42],[cx,.49,sd*.86],.07,.09,W); beam([cx-.22,.58,sd*.42],[cx,.49,sd*.86],.07,.09,W); beam([cx+.16,.90,sd*.44],[cx,.80,sd*.84],.055,.08,W); beam([cx-.16,.90,sd*.44],[cx,.80,sd*.84],.055,.08,W);
      rod([cx-.07,.54,sd*.72],[cx-.07,1.25,sd*.62],.042,STEEL,undefined,12); for(let i=0;i<7;i++) put(tor(.080,.015,6,16),W,cx-.07,.72+i*.065,sd*(.695-i*.009),undefined,HP+.1); }); });
  add(bx(1.0,.36,.34,.03),DARK,.75,.92,-.80); add(bx(1.0,.36,.34,.03),DARK,.75,.92,.80);

  // =====================================================================
  // ROOF: hatches, air conditioning, smoke dischargers, jammer aerials, lashed kit
  // =====================================================================
  hatch(1.36,YT-.03,-.58,.25,GP,undefined,PI); [-.6,0,.6].forEach(a=>scope(1.36+Math.cos(a)*.36,YT-.01,-.58+Math.sin(a)*.36,a,P1,undefined,.14)); panel(1.46,YT-.004,.56,.44,.52,GP); 
  [-.95,-1.95].forEach((x,i)=>SIDES.forEach(s=>{ const z=s*.43; add(bx(.78,.034,.70,.010),P1,x,YT+.012,z); add(bx(.72,.036,.64,.012),GP,x,YT+.044,z); fuse([-.20,.20].map(k=>at(bx(.034,.016,.54),x+k,YT+.066,z)),P1); fuse([-.22,.22].map(k=>at(cy(.022,.022,.14,10),x+k,YT+.046,z+s*.35,0,0,HP)),STEEL); grab([x-.08,YT+.06,z-s*.22],[x+.08,YT+.06,z-s*.22],[0,.04,0],STEEL); if(i&&s>0) cloth(.40,.44,TEAM,x,YT+.074,z,undefined,0,.003); }));
  // air conditioner with twin fans
  { const x=-2.86,z=0; add(bx(.62,.20,1.02,.03),G,x,YT+.10,z); add(bx(.64,.022,1.04),P1,x,YT+.035,z); [-.26,.26].forEach(k=>{ put(cy(.17,.17,.016,24),GAP,x,YT+.208,z+k); fuse([.05,.10,.15].map(r=>at(tor(r,.005,5,24),x,YT+.218,z+k,HP)).concat([0,1,2,3].map(i=>at(bx(.34,.008,.010),x,YT+.218,z+k,0,i*PI/4))),STEEL); }); for(let i=0;i<12;i++) add(bx(.012,.11,.04),GAP,x+.312,YT+.105,z-.42+i*.076); bolts([-.27,.27].flatMap(a=>[-.47,0,.47].map(b=>[x+a,YT+.203,z+b])),'y',STEEL,undefined,.012); }
  SIDES.forEach(sd=>{ // four smoke tubes at each front corner of the troop box, two at the tail
    [[1.86,.35,4],[-3.18,PI-.6,3]].forEach(([x,a,n])=>{ const g=group(x,YT+.07,sd*.84); g.rotation.y=-sd*a; add(bx(.05,.09,n*.115,.008),P1,-.03,-.03,0,g); for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.048,.048,.23,14),P1,.045,.045,q,g,0,0,-.90); put(cy(.051,.051,.024,14),RUB,.132,.114,q,g,0,0,-.90); } });
    const z=sd*.94; rod([.60,YT+.10,z],[-3.0,YT+.10,z],.016,STEEL,undefined,8); [.60,-.30,-1.20,-2.10,-3.0].forEach(x=>rod([x,YT-.02,z],[x,YT+.10,z],.013,STEEL,undefined,8));
    // jammer aerials: fat dielectric tubes on sprung bases
    [[-3.30,.60]].forEach(([x,q])=>{ put(cy(.055,.070,.07,16),DARK,x,YT+.03,sd*q); put(cy(.030,.036,.14,12),RUB,x,YT+.13,sd*q); put(cy(.036,.036,.72,14),P2,x,YT+.54,sd*q); put(cy(.040,.040,.03,14),DARK,x,YT+.90,sd*q); }); });
  whip(-2.40,YT-.01,.86,1.7); whip(-.42,YT-.01,-.86,1.4);
  put(cy(.105,.105,1.50,18),CANV,-1.45,YT+.10,0,undefined,HP); [-.55,0,.55].forEach(z=>put(tor(.108,.008,5,18),RUB,-1.45,YT+.10,z)); [-.76,.76].forEach(z=>put(tor(.056,.014,5,16),CANV2,-1.45,YT+.10,z));
  // shot detector: short mast with four microphones
  { const x=-.30,z=-.62; add(bx(.18,.05,.18,.008),P1,x,YT+.02,z); put(cy(.018,.022,.34,12),STEEL,x,YT+.20,z); fuse([0,1,2,3].map(i=>rodAt(V(x,YT+.30,z),V(x+Math.cos(i*HP+.78)*.13,YT+.36,z+Math.sin(i*HP+.78)*.13),.008,6)),STEEL); fuse([0,1,2,3].map(i=>at(new THREE.SphereGeometry(.026,10,8),x+Math.cos(i*HP+.78)*.13,YT+.37,z+Math.sin(i*HP+.78)*.13)),DARK); }
  fuse([at(bx(.05,.008,1.9),1.0,YT+.002,0),at(bx(.05,.008,1.9),-2.42,YT+.002,0)],P1); bolts(row(-.86,.86,14,z=>[1.0,YT+.010,z]).concat(row(-.86,.86,14,z=>[-2.42,YT+.010,z])),'y',STEEL,undefined,.011);
  { const g=group(-.55,YT+.03,.80); rod([-.46,0,0],[.36,0,0],.017,WOOD,g); add(bx(.26,.012,.18,.003),STEEL,.46,0,0,g); [-.3,.22].forEach(k=>add(bx(.03,.05,.10),STEEL,k,-.005,0,g)); }

  // =====================================================================
  // REMOTE MOUNT: turning base, fork, 12.7 mm gun, sight block, ammunition bin
  // =====================================================================
  const TX=.42; put(cy(.42,.45,.045,36),P1,TX,YT+.018,0); bolts(Array.from({length:18},(_,i)=>[TX+Math.cos(i*PI/9)*.405,YT+.044,Math.sin(i*PI/9)*.405]),'y',STEEL,undefined,.012);
  const T=group(TX,YT+.04,0); T.userData.part='T';
  put(lathe([[0,.0],[.36,.0],[.36,.05],[.31,.09],[.22,.10],[0,.10]],32),GP,0,0,0,T); put(cy(.17,.20,.10,24),P1,0,.14,0,T); add(bx(.46,.07,.44,.012),GP,-.02,.215,0,T);
  SIDES.forEach(s=>{ extrude([[-.17,.23],[.19,.23],[.13,.56],[-.04,.60],[-.12,.50]],.05,GP,s*.19,T,.008); put(cy(.062,.062,.03,18),STEEL,.04,.49,s*.225,T,HP); bolts([[-.10,.28,s*.219],[.12,.28,s*.219],[.09,.40,s*.219]],'z',STEEL,T,.012); });
  // ammunition bin on the left with its feed chute, electronics behind
  add(bx(.46,.30,.24,.014),GP,-.06,.38,-.36,T); add(bx(.47,.022,.25,.006),P1,-.06,.53,-.36,T); fuse([-.14,.14].map(k=>at(bx(.035,.09,.016),-.06+k,.48,-.488)),STEEL,T); add(bx(.10,.05,.30),STEEL,-.02,.235,-.30,T); add(bx(.22,.20,.34,.014),P1,-.34,.33,0,T); fuse(row(-.12,.12,6,z=>at(bx(.010,.14,.022),-.453,.33,z)),GAP,T); cable([[-.36,.24,.10],[-.30,.14,.24],[-.14,.10,.30]],.013,DARK,T,14); add(bx(.16,.05,.10),P1,-.24,.24,0,T);
  const GN=group(.04,.49,0,T); GN.userData.part='GN';
  add(bx(.60,.10,.16,.010),P1,.02,-.09,0,GN); put(cy(.030,.030,.40,12),STEEL,0,0,0,GN,HP); { const g=group(.08,.02,0,GN); g.scale.set(1.12,1.12,1.12); add(bx(.62,.125,.085,.01),STEEL,-.05,0,0,g); }
  { const g=group(.08,.02,0,GN); g.scale.set(1.14,1.18,1.18); m2hb(g,P1,1,false,false); }
  // sight block beside the gun: day camera, thermal imager, laser
  { const g=group(.10,.07,.42,GN); add(bx(.36,.27,.26,.018),GP,0,0,0,g); add(bx(.12,.03,.27,.005),P1,.20,.135,0,g); add(bx(.012,.20,.21),GAP,.181,0,0,g); put(cy(.058,.058,.02,20),GLASS,.190,.03,-.045,g,0,0,HP); put(cy(.034,.034,.02,16),GLASS,.190,-.05,.055,g,0,0,HP); put(cy(.022,.022,.02,14),GLASS,.190,.055,.060,g,0,0,HP); bolts([-.13,.13].flatMap(x=>[-.09,.09].map(z=>[x,.138,z])),'y',STEEL,g,.010); add(bx(.10,.08,.16),STEEL,-.10,-.10,-.17,g); }
  { const p=[]; for(let i=0;i<8;i++) p.push(at(cy(.010,.010,.13,6),.10,.02+.05*Math.sin(i*.4),-.08-i*.032,0,0,HP)); fuse(p,mats.brass,GN); }
  wrapCamo(HW,YT,3.6,3,1);
}});
