// EBRC Jaguar: 6x6 armoured reconnaissance and tank-hunting vehicle, 40 mm gun and twin Akeron MP missile pod.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-jaguar', nation:'France', name:'EBRC Jaguar', role:'Tank hunter, 40 mm gun and Akeron missiles (6×6)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K, SEED = 8;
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
  // HULL: long low box on three wide-spaced axles, sharp bow, sides leaning in over the wheels
  // =====================================================================
  const AX=[2.28,.10,-1.92], WR=.625, WZ=1.235, YB=.78, YL=1.42, YR=1.80, HW=1.415, RW=1.14, XT=-3.44, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN);
  const XN=3.52, YN=1.16, XG=2.42, sZ=y=>HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const arch=(cx,r,y0=YB)=>{ const q=[]; const t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.76; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  // bow narrows ahead of the front wheels
  const tap=x=>1-.27*Math.pow(Math.max(0,(x-2.75)/.77),1.1), bend=m=>{ const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,(p.getZ(i)+m.position.z)*tap(p.getX(i)+m.position.x)-m.position.z); m.geometry.computeVertexNormals(); return m; };
  const yG=x=>YR-(x-XG)*(YR-YN)/(XN-XG), GA=Math.atan2(YR-YN,XN-XG);
  bend(extrude([[3.28,.86],[3.44,1.02],[3.36,yG(3.36)-.06],[3.08,YL-.02],[2.85,YL],[XT,YL],[XT,.98],[XT+.16,YB],...arch(AX[2],.735).reverse(),...arch(AX[1],.735).reverse(),...arch(AX[0],.745).reverse(),[3.12,YB]],HW*2,G,0,undefined,0));
  frustum(ring([[-3.10,.40],[2.7,.40],[3.05,.32]]),ring([[-3.32,.76],[2.9,.76],[3.25,.62]]),.52,1.12,G); add(bx(6.2,.30,1.62),DARK,-.20,1.24,0);
  { const top=x=>yG(x), S=(x)=>{ const y=Math.min(YR,top(x)), t=tap(x), w=sZ(Math.max(y,YL-.10))*t, b=Math.min(YL,y-.03), wb=(y>YL?HW:Math.min(HW,sZ(y)))*t; return [x,[[b,-Math.max(wb,w)],[y-.02,-w],[y,-w+.03],[y,w-.03],[y-.02,w],[b,Math.max(wb,w)]]]; };
    skin([XG,2.7,2.95,3.15,3.35,XN-.02].map(S),G); }
  frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT+.16,RW],[XG+.01,RW]]),YL,YR,G);
  frustum(ring([[3.0,.70],[3.44,.62]]),ring([[3.0,.98],[XN-.03,.96]]),.74,1.14,G);
  const YT=YR, glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-GA; return g; };
  SIDES.forEach(sd=>{ beam([XT,YL,sd*HW],[2.78,YL,sd*HW],.018,.018,P1); beam([XT+.16,YR,sd*RW],[XG,YR,sd*RW],.016,.016,P1); beam([XT,YL,sd*HW],[XT+.16,YR,sd*RW],.018,.018,P1); beam([XG,YR,sd*RW],[2.95,yG(2.95),sd*sZ(yG(2.95))*tap(2.95)],.016,.016,P1); }); fuse([at(bx(.02,.012,2.2),XG,YR,0)],P1);

  // ---------- bow: bolted glacis plates, driver's hood with three windows, lamps, hooks ----------
  { const A=glac(3.16); SIDES.forEach(s=>{ add(bx(.52,.030,.76,.008),GP,.02,.012,s*.46,A); bolts([-.20,0,.20].flatMap(x=>[-.32,0,.32].map(z=>[x+.02,.030,s*.46+z])),'y',STEEL,A,.013); put(tor(.036,.012,6,14),STEEL,-.18,.05,s*.70,A,0,HP); });
    // driver's hood: angular box with armoured windows, hatch behind it
    const y0=YR-.02; frustum([[2.10,-.46],[2.80,-.40],[2.80,.40],[2.10,.46]],[[2.10,-.40],[2.42,-.33],[2.42,.33],[2.10,.40]],yG(2.80)-.03,2.00,G);
    const d0=yG(2.80)-.03, H=face(2.61,(d0+2.00)/2,Math.atan2(2.00-d0,.38)); add(bx(.33,.030,.62,.006),P1,-.01,.010,0,H); add(bx(.25,.012,.54),GAP,-.01,.024,0,H); add(bx(.21,.014,.50),GLASS,-.01,.029,0,H); bolts(row(-.27,.27,7,k=>[-.155,.028,k]).concat(row(-.27,.27,7,k=>[.135,.028,k])),'y',STEEL,H,.010); rod([.13,.045,-.10],[-.06,.045,.08],.007,DARK,H,6); rod([-.13,.046,.02],[.02,.046,.16],.007,RUB,H,6);
    SIDES.forEach(s=>{ const g=group(2.40,1.875,s*.408); g.rotation.x=-s*.24; g.rotation.y=s*-.06; add(bx(.34,.17,.03,.005),P1,0,.005,s*.012,g); add(bx(.27,.105,.012),GAP,0,.005,s*.026,g); add(bx(.24,.080,.014),GLASS,0,.005,s*.030,g); bolts([-.14,0,.14].flatMap(x=>[-.066,.076].map(y=>[x,y,s*.028])),'z',STEEL,g,.009); });
    hatch(2.12,1.955,0,.24,GP,undefined,PI); add(bx(.30,.18,.92,.01),G,2.02,1.88,0); }
  add(bx(.012,.16,1.36),GAP,3.500,1.06,0); put(bx(.05,.22,1.44,.008),P1,3.475,1.06,0); fuse([-.45,-.15,.15,.45].map(z=>at(bx(.03,.17,.03),3.508,1.06,z)),P1);
  SIDES.forEach(sd=>{ const z=sd*.86; // lamp nacelle on the bow shoulder
    extrude([[3.02,1.04],[3.44,1.04],[3.47,1.20],[3.42,1.34],[3.02,1.44]],.34,P1,z,undefined,.012); add(bx(.012,.19,.28),GAP,3.462,1.18,z); put(cy(.064,.064,.04,22),STEEL,3.47,1.19,z-sd*.055,undefined,0,0,HP); put(lathe([[0,.013],[.03,.010],[.054,-.002],[.057,-.013]],20),LAMP,3.492,1.19,z-sd*.055,undefined,0,0,-HP); put(cy(.036,.036,.03,16),M(0x5a3d20,{roughness:.4}),3.47,1.225,z+sd*.070,undefined,0,0,HP); put(cy(.030,.030,.03,16),LAMP,3.47,1.145,z+sd*.070,undefined,0,0,HP);
    fuse([-.06,.0,.06].map(k=>at(cy(.007,.007,.30,6),3.53,1.185+k,z,HP)).concat([-.14,0,.14].map(k=>at(bx(.08,.15,.012),3.495,1.185,z+k))),STEEL);
    [-.028,.028].forEach(k=>add(bx(.14,.14,.022,.004),STEEL,3.50,.88,sd*.50+k)); put(tor(.054,.016,8,18,PI*1.35),STEEL,3.555,.84,sd*.50,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,3.54,.89,sd*.50,undefined,HP);
    // mirrors
    rod([2.92,1.50,sd*1.12],[3.02,1.60,sd*1.38],.012,STEEL,undefined,8); rod([3.02,1.54,sd*1.38],[3.02,1.88,sd*1.38],.011,STEEL,undefined,8); rod([2.60,1.70,sd*1.10],[3.02,1.82,sd*1.38],.011,STEEL,undefined,8); put(bx(.055,.26,.17,.012),DARK,3.03,1.73,sd*1.38,undefined,0,sd*.2); put(bx(.008,.21,.13),GLASS,2.998,1.73,sd*1.375,undefined,0,sd*.2); });
  add(bx(.008,.080,.44),PALE,3.512,.985,0).position.y=.93; fuse([-.17,-.11,-.05,.01,.07,.12,.17].map((z,i)=>at(bx(.004,.048,i%2?.028:.013),3.518,.93,z)),DARK); add(bx(.10,.12,.46,.01),P1,3.46,.93,0);
  towCable([[3.50,.93,.44],[3.545,.90,.25],[3.55,.885,0],[3.545,.90,-.25],[3.50,.93,-.44]]);

  // =====================================================================
  // SIDES: armour cassettes above the belt, lockers between the wheels, steps
  // =====================================================================
  SIDES.forEach(sd=>{ const o=sd, uH=(YR-YL)/Math.cos(SA), yU=(YL+YR)/2;
    [[1.93,.92],[.96,.94],[-.02,.94],[-1.00,.94]].forEach(([x,w])=>{ const S=side(x,yU,sd); add(bx(w+.016,uH-.05,.012),GAP,0,0,o*.004,S); add(bx(w-.010,uH-.075,.055,.010),G,0,0,o*.028,S); bolts([-w/2+.06,0,w/2-.06].flatMap(a=>[-uH/2+.135,uH/2-.09].map(b=>[a,b,o*.058])),'z',STEEL,S,.014); });
    // engine-room side: intake louvres and exhaust shroud
    { const S=side(-1.92,yU,sd); add(bx(.80,.36,.034,.006),P1,0,0,o*.014,S); add(bx(.70,.28,.012),GAP,0,0,o*.030,S); for(let i=0;i<15;i++) put(bx(.022,.27,.020),P1,-.32+i*.0457,0,o*.036,S,0,o*.5); bolts([-.37,0,.37].flatMap(a=>[-.16,.16].map(b=>[a,b,o*.032])),'z',STEEL,S,.011); }
    if(sd>0){ const S=side(-2.86,yU,sd); put(cy(.085,.085,.74,20),SOOT,0,0,o*.115,S,0,0,HP); put(cy(.052,.052,.20,16),SOOT,-.45,0,o*.115,S,0,0,HP); put(cy(.042,.042,.012,16),GAP,-.553,0,o*.115,S,0,0,HP); add(bx(.68,.21,.014),P1,0,.0,o*.212,S); add(bx(.68,.014,.20),P1,0,.108,o*.11,S); [-.31,0,.31].forEach(k=>add(bx(.028,.215,.20),P1,k,0,o*.11,S)); fuse(Array.from({length:14},(_,i)=>at(bx(.022,.13,.006),-.286+i*.044,0,o*.221)),GAP,S); }
    else { const S=side(-2.82,yU,sd); add(bx(.86,.32,.17,.014),GP,0,0,o*.080,S); add(bx(.88,.030,.185,.008),P1,0,.16,o*.082,S); fuse([-.28,.28].map(k=>at(bx(.034,.08,.016),k,.11,o*.170)),STEEL,S); fuse([at(bx(.74,.014,.010),0,-.06,o*.167),at(bx(.74,.014,.010),0,.03,o*.167)],P1,S); }
    // lockers between the wheels, with grab handles and a step under each
    [[1.19,.60],[-.91,.44]].forEach(([x,w],i)=>{ const S=low(x,1.09,sd); add(bx(w,.56,.012),GAP,0,0,o*.004,S); add(bx(w-.03,.53,.040,.008),G,0,0,o*.022,S); fuse([at(bx(w*.8,.018,.012),0,.10,o*.045),at(bx(w*.8,.018,.012),0,-.12,o*.045)],P1,S); fuse([-.32,.32].map(k=>at(bx(.034,.08,.018),k*w,.21,o*.046)),STEEL,S); fuse([-.32,.32].map(k=>at(cy(.016,.016,.11,8),k*w,-.25,o*.040,0,0,HP)),STEEL,S); grab([-.08,.0,o*.04],[.08,.0,o*.04],[0,0,o*.035],STEEL,S);
      rod([x-w/2+.04,.60,sd*1.38],[x+w/2-.04,.60,sd*1.38],.022,DARK,undefined,10); [-1,1].forEach(k=>rod([x+k*(w/2-.06),.60,sd*1.38],[x+k*(w/2-.06),.82,sd*1.28],.018,STEEL,undefined,8)); fuse(row(x-w/2+.08,x+w/2-.08,6,q=>at(bx(.03,.018,.12),q,.612,sd*1.32)),STEEL); });
    { const S=low(-2.98,1.10,sd); add(bx(.50,.42,.030,.006),G,0,.03,o*.014,S); bolts([-.20,0,.20].flatMap(a=>[-.13,.19].map(b=>[a,b,o*.030])),'z',STEEL,S,.013); }
    // arch lips, rubber skirts, mud flaps
    AX.forEach((cx,i)=>{ const r=i?.735:.745, f=m=>i?m:bend(m); f(extrude([...arch(cx,r+.085),...arch(cx,r).reverse()],.09,P1,sd*(HW+.032),undefined,.010)); f(extrude([...arch(cx,r+.045),...arch(cx,r-.01).reverse()],.12,RUB,sd*(HW+.026),undefined,.004)); bolts(arch(cx,r+.063).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.080)*tap(x)]),'z',STEEL,undefined,.012); put(bx(.022,.42,.38,.004),RUB,cx-.785,.66,sd*1.21,undefined,0,0,-.05); });
    // slim stripe on the belt
    [[1.93,.92],[.96,.94],[-.02,.94],[-1.00,.94]].forEach(([x,w])=>add(bx(w-.03,.045,.010),TEAM,0,-uH/2+.080,o*.057,side(x,yU,sd)));
    [2.2,.4,-2.35].forEach(x=>{ put(tor(.040,.013,6,14),STEEL,x,YR+.035,sd*1.03,undefined,0,HP); });
  });
  // tools on the left deck edge, tow bar on the right
  { const g=group(1.06,YR+.03,-1.03); rod([-.50,0,0],[.36,0,0],.017,WOOD,g); add(bx(.26,.012,.19,.003),STEEL,.47,0,0,g); rod([-.48,0,.075],[.36,0,.075],.012,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.05,.16),STEEL,k,-.005,.03,g)); }
  { const z=1.03; rod([1.55,YR+.04,z],[.30,YR+.04,z],.026,P2,undefined,12); [1.55,.30].forEach(x=>put(tor(.042,.015,6,14),STEEL,x+(x>1?.04:-.04),YR+.04,z,undefined,HP)); [1.3,.55].forEach(x=>add(bx(.04,.07,.08),STEEL,x,YR+.03,z)); }

  // ---------- rear deck: radiator grilles, engine covers, vents ----------
  SIDES.forEach(s=>{ grille(-2.86,YR,s*.50,.62,.86,12,P1); panel(-2.18,YR-.002,s*.52,.56,.80,GP); grab([-2.18,YR+.02,s*.30-.07],[-2.18,YR+.02,s*.30+.07],[0,.04,0],STEEL); put(lathe([[.10,0],[.10,.035],[.07,.055],[0,.064]],20),P1,1.62,YR-.002,s*.72); });
  put(cy(.10,.10,1.60,18),CANV,-3.20,YR+.095,0,undefined,HP); [-.6,-.2,.2,.6].forEach(z=>put(tor(.103,.008,5,18),RUB,-3.20,YR+.095,z)); [-.81,.81].forEach(z=>put(tor(.054,.014,5,16),CANV2,-3.20,YR+.095,z));
  whip(-2.50,YR-.01,1.0,1.7);

  // =====================================================================
  // TAIL: radiator outlet, bins, cans, lamps, hooks
  // =====================================================================
  { const x=XT; put(bx(.05,.46,1.30,.008),P1,x-.012,1.18,0); add(bx(.014,.37,1.18),GAP,x-.036,1.18,0); fuse(Array.from({length:8},(_,i)=>at(bx(.05,.012,1.18),x-.048,1.02+i*.046,0,0,0,.55)),P1); fuse([-.38,0,.38].map(z=>at(bx(.045,.37,.03),x-.046,1.18,z)),P1);
    const RA=Math.atan(.16/(YR-YL)), U=group(x+.08,(YL+YR)/2,0); U.rotation.z=-RA; add(bx(.03,.33,1.50,.006),G,-.014,0,0,U); bolts([-.12,.12].flatMap(y=>row(-.70,.70,8,z=>[-.030,y,z])),'x',STEEL,U,.013); fuse([-.4,.4].map(z=>at(bx(.016,.28,.03),-.030,0,z)),P1,U);
    SIDES.forEach(sd=>{ const z=sd*.94; add(bx(.20,.38,.40,.012),G,x-.06,1.24,z); add(bx(.012,.33,.35),GAP,x-.162,1.24,z); add(bx(.022,.31,.33,.006),GP,x-.168,1.24,z); fuse([1.14,1.34].map(y=>at(cy(.018,.018,.10,10),x-.178,y,z+sd*.165)),STEEL); grab([x-.18,1.19,z-sd*.10],[x-.18,1.29,z-sd*.10],[-.03,0,0],STEEL);
      add(bx(.08,.30,.17,.012),P1,x-.03,1.22,sd*1.27); [[.09,TAIL],[.01,M(0x5a3d20,{roughness:.4})],[-.07,LAMP]].forEach(([y,m])=>put(cy(.036,.036,.02,16),m,x-.078,1.22+y,sd*1.27,undefined,0,0,HP)); fuse([-.078,.078].map(k=>at(bx(.05,.30,.010),x-.095,1.22,sd*1.27+k)).concat([-.13,.13].map(y=>at(bx(.010,.010,.17),x-.118,1.22+y,sd*1.27))),STEEL);
      hook(x-.04,.90,sd*.62,-1,P1); add(bx(.16,.05,.40,.008),STEEL,x-.05,.99,sd*1.0); }); 
    add(bx(.10,.20,1.7,.012),G,x+.06,.90,0); put(cy(.06,.07,.14,16),STEEL,x-.05,.90,0,undefined,0,0,HP); put(tor(.055,.020,8,16),STEEL,x-.135,.90,0,undefined,HP); }

  // =====================================================================
  // CHASSIS
  // =====================================================================
  const WH=makeWheel({r:WR,w:.38,rim:.285,hub:1.05,lugs:20,studs:14,wm:W});
  rod([2.2,.72,0],[-1.9,.72,0],.05,STEEL,undefined,12);
  AX.forEach((cx,k)=>{ put(lathe([[0,-.20],[.12,-.18],[.19,-.06],[.19,.06],[.12,.18],[0,.20]],20),W,cx,.68,0,undefined,HP);
    SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); rod([cx,.68,sd*.14],[cx,WR,sd*1.10],.040,STEEL,undefined,12); put(cy(.12,.145,.22,18),W,cx,WR,sd*1.02,undefined,HP);
      beam([cx+.22,.60,sd*.42],[cx,.49,sd*1.04],.07,.09,W); beam([cx-.22,.60,sd*.42],[cx,.49,sd*1.04],.07,.09,W); beam([cx+.16,.92,sd*.44],[cx,.80,sd*1.02],.055,.08,W); beam([cx-.16,.92,sd*.44],[cx,.80,sd*1.02],.055,.08,W);
      rod([cx-.07,.54,sd*.90],[cx-.07,1.22,sd*.80],.042,STEEL,undefined,12); for(let i=0;i<7;i++) put(tor(.080,.015,6,16),W,cx-.07,.72+i*.062,sd*(.873-i*.009),undefined,HP+.1); }); });

  // =====================================================================
  // TURRET: two-man, faceted, 40 mm gun in front, missile pod on the right, sights and light mount on top
  // =====================================================================
  const TX=-.18, T=group(TX,YR,0), RF=.62; T.userData.part='T';
  put(cy(.98,1.0,.05,44),P1,TX,YR+.015,0); bolts(Array.from({length:26},(_,i)=>[TX+Math.cos(i*PI/13)*.965,YR+.044,Math.sin(i*PI/13)*.965]),'y',STEEL,undefined,.013);
  put(cy(.90,.90,.07,40),GAP,0,.05,0,T);
  const P0=[[-1.42,.66],[-.95,.88],[.42,.88],[1.12,.46]], PM=[[-1.56,.74],[-1.02,1.00],[.50,1.00],[1.26,.52]], PT=[[-1.50,.60],[-.98,.76],[.30,.74],[.86,.40]];
  frustum(ring(P0),ring(PM),.07,.26,G,T); frustum(ring(PM),ring(PT),.26,RF,G,T);
  SIDES.forEach(sd=>{ // weld beads and add-on plates standing off the cheeks and flanks
    PM.slice(0,-1).forEach((p,i)=>{ const q=PM[i+1]; beam([p[0],.262,sd*p[1]],[q[0],.262,sd*q[1]],.014,.014,P1,T); }); PT.slice(0,-1).forEach((p,i)=>{ const q=PT[i+1]; beam([p[0],RF,sd*p[1]],[q[0],RF,sd*q[1]],.014,.014,P1,T); });
    const L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
    [[PM[2],PM[3],PT[2],PT[3],.05,.95],[PM[1],PM[2],PT[1],PT[2],.03,.48],[PM[1],PM[2],PT[1],PT[2],.52,.97]].forEach(([p,q,u,v,s,e])=>{ const out=.055, n=(()=>{ const dx=q[0]-p[0], dz=q[1]-p[1], l=Math.hypot(dx,dz); return [-dz/l*Math.sign(dx)*1,dx/l*Math.sign(dx)]; })(), f=([x,z],k)=>[x+n[0]*k,(z+n[1]*k)*sd], B0=L2(p,q,s),B1=L2(p,q,e),A0=L2(u,v,s),A1=L2(u,v,e), C0=L2(B0,A0,.90), C1=L2(B1,A1,.90);
      frustum([f(B0,-.03),f(B0,out),f(B1,out),f(B1,-.03)],[f(C0,-.03),f(C0,out),f(C1,out),f(C1,-.03)],.285,.585,GP,T); bolts([[.10,.15],[.5,.15],[.90,.15],[.10,.85],[.5,.85],[.90,.85]].map(([a,h])=>{ const c=f(L2(L2(B0,B1,a),L2(C0,C1,a),h),out); return [c[0],.285+.30*h+.004,c[1]]; }),'y',STEEL,T,.016); });
    // four smoke tubes at each rear quarter
    { const g=group(-1.18,.34,sd*.98,T); g.rotation.y=-sd*1.15; add(bx(.05,.12,.48,.008),P1,-.03,-.03,0,g); for(let i=0;i<4;i++){ const q=(i-1.5)*.115; put(cy(.050,.050,.24,14),P1,.05,.045,q,g,0,0,-.95); put(cy(.053,.053,.024,14),RUB,.146,.113,q,g,0,0,-.95); } }
    put(tor(.036,.012,6,14),STEEL,.42,RF+.03,sd*.58,T); });

  // ---------- 40 mm gun: armoured mantlet box, recoil sleeve, long tapered barrel ----------
  const GN=group(1.02,.35,0,T); GN.userData.part='GN';
  const tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  frustum([[-.12,-.30],[.34,-.21],[.34,.21],[-.12,.30]],[[-.12,-.27],[.24,-.19],[.24,.19],[-.12,.27]],-.20,.22,G,GN); add(bx(.10,.32,.40,.012),P1,.32,0,0,GN); bolts([-.13,.13].flatMap(y=>[-.16,0,.16].map(z=>[.374,y,z])),'x',STEEL,GN,.014);
  tube(.36,.44,.135,.135,STEEL,0,0,24); tube(.44,1.02,.108,.100,P1,0,0,22); [.50,.98].forEach(x=>tube(x-.022,x+.022,.116,.116,STEEL,0,0,22)); fuse(Array.from({length:8},(_,i)=>at(bx(.36,.012,.022),.74,Math.cos(i*PI/4)*.105,Math.sin(i*PI/4)*.105,i*PI/4)),P2,GN);
  tube(1.02,1.10,.082,.070,STEEL); tube(1.10,3.18,.058,.046,STEEL,0,0,18); [1.55,2.10,2.65].forEach(x=>tube(x-.018,x+.018,.062,.062,P2,0,0,18)); tube(3.18,3.44,.066,.066,STEEL,0,0,18); fuse([0,1,2].map(i=>at(bx(.030,.075,.136),3.235+i*.070,0,0)),GAP,GN); tube(3.435,3.446,.030,.030,GAP,0,0,14); add(bx(.05,.05,.04),STEEL,3.10,.060,0,GN);
  // coaxial 7.62 beside it
  tube(.30,.46,.030,.030,STEEL,.06,.16,12); tube(.46,.78,.014,.012,STEEL,.06,.16,10); tube(.74,.82,.020,.020,DARK,.06,.16,12);

  // ---------- missile pod: twin Akeron MP tubes in an armoured box raised on the right flank ----------
  { const px=-.14, py=.70, pz=1.20; // arm and trunnion
    add(bx(.34,.20,.30,.012),P1,px,.42,.96,T); extrude([[px-.22,.34],[px+.22,.34],[px+.13,.78],[px-.13,.78]],.09,GP,1.01,T,.010); put(cy(.09,.09,.10,20),STEEL,px,.70,1.05,T,HP);
    const g=group(px,py,pz,T), L=1.62, h=.36, w=.44; g.rotation.z=.05;
    extrude([[-L/2,-h/2+.05],[-L/2+.05,-h/2],[L/2-.05,-h/2],[L/2,-h/2+.03],[L/2,h/2-.06],[L/2-.10,h/2],[-L/2+.05,h/2],[-L/2,h/2-.05]],w,G,0,g,.018);
    add(bx(L-.28,.022,.20,.004),GP,-.02,h/2+.008,-.11,g); add(bx(L-.28,.022,.20,.004),GP,-.02,h/2+.008,.11,g); fuse([-.52,-.18,.16,.50].map(x=>at(bx(.028,.030,w+.02),x,h/2+.012,0)),P1,g); fuse([-.52,-.18,.16,.50].map(x=>at(bx(.028,h-.02,.020),x,0,w/2+.004)),P1,g); add(bx(.30,.10,.012),P2,.33,.07,w/2+.004,g); add(bx(L-.46,.030,.010),TEAM,-.06,-.075,w/2+.012,g);
    bolts([-.68,-.35,0,.33,.62].flatMap(x=>[-.13,.13].map(y=>[x,y,w/2+.004])),'z',STEEL,g,.011);
    add(bx(.014,h-.05,w-.05),GAP,L/2-.002,-.012,0,g); SIDES.forEach(s=>{ put(lathe([[.070,-.05],[.098,-.05],[.098,.035],[.088,.045],[.074,.045],[.070,.035],[.070,-.05]],24),P1,L/2+.0,-.012,s*.106,g,0,0,-HP); put(cy(.071,.071,.02,22),SOOT,L/2-.004,-.012,s*.106,g,0,0,HP); put(lathe([[0,.040],[.024,.032],[.040,.012],[.044,-.02]],16),GLASS,L/2+.004,-.012,s*.106,g,0,0,-HP);
      put(cy(.090,.090,.05,22),P2,-L/2-.012,0,s*.106,g,0,0,HP); put(cy(.070,.070,.012,20),SOOT,-L/2-.040,0,s*.106,g,0,0,HP); });
    // blast-cover flap folded up over the muzzles
    { const f=group(L/2-.03,h/2+.0,0,g); f.rotation.z=.62; add(bx(.20,.018,w-.04,.004),GP,.10,.010,0,f); fuse([-.12,.12].map(z=>at(bx(.18,.014,.024),.10,.024,z)),P1,f); put(cy(.014,.014,w-.06,8),STEEL,0,0,0,f,HP); }
    cable([[px-.30,.56,.80],[px-.36,.70,.94],[px-.34,.72,1.02]],.016,DARK,T,14); }

  // ---------- roof: hatches, panoramic sight, gunner's sight, light remote mount ----------
  hatch(-.42,RF-.02,.36,.25,GP,T,PI); [-.5,.2,.9].forEach(a=>scope(-.42+Math.cos(a)*.36,RF-.005,.36+Math.sin(a)*.36,a,P1,T,.13)); hatch(-.30,RF-.02,-.36,.25,GP,T,PI); [-.9,-.2,.5].forEach(a=>scope(-.30+Math.cos(a)*.36,RF-.005,-.36+Math.sin(a)*.36,a,P1,T,.13));
  { const x=.44,z=-.36; put(cy(.15,.17,.10,24),P1,x,RF+.04,z,T); put(cy(.115,.115,.10,24),STEEL,x,RF+.13,z,T); const g=group(x,RF+.17,z,T); add(bx(.32,.30,.32,.03),GP,0,.15,0,g); add(bx(.34,.022,.34,.006),P1,0,.305,0,g); add(bx(.012,.22,.25),GAP,.162,.15,0,g); put(cy(.066,.066,.02,20),GLASS,.170,.175,-.045,g,0,0,HP); put(cy(.036,.036,.02,16),GLASS,.170,.10,.065,g,0,0,HP); put(cy(.026,.026,.02,14),GLASS,.170,.21,.075,g,0,0,HP); fuse([-.10,-.03,.04].map(k=>at(bx(.18,.014,.010),-.02,.15+k,.164)).concat([-.10,-.03,.04].map(k=>at(bx(.18,.014,.010),-.02,.15+k,-.164))),P1,g); }
  { const x=.44,z=.34; add(bx(.42,.22,.32,.016),GP,x,RF+.09,z,T); add(bx(.012,.15,.24),GAP,x+.212,RF+.10,z,T); add(bx(.012,.12,.20),GLASS,x+.217,RF+.10,z,T); put(bx(.12,.014,.32),P1,x+.25,RF+.205,z,T,0,0,.12); SIDES.forEach(k=>put(bx(.15,.18,.014),P1,x+.27,RF+.10,z+k*.175,T,0,-k*.35)); bolts([-.15,.15].flatMap(a=>[-.12,.12].map(b=>[x+a,RF+.205,z+b])),'y',STEEL,T,.011); }
  { // 7.62 mm remote mount on the bustle
    const g=group(-1.08,RF,-.30,T); put(cy(.17,.19,.05,24),P1,0,.02,0,g); put(cy(.09,.10,.14,18),STEEL,0,.11,0,g); SIDES.forEach(s=>extrude([[-.09,.16],[.10,.16],[.07,.40],[-.06,.40]],.030,GP,s*.10,g,.005)); add(bx(.24,.05,.26,.008),P1,0,.17,0,g);
    add(bx(.46,.085,.065,.008),STEEL,.05,.36,0,g); add(bx(.18,.022,.07),STEEL,.02,.41,0,g); const t=(a,b,ra,rb,m)=>put(cy(rb,ra,+(b-a).toFixed(4),12),m,(a+b)/2,.365,0,g,0,0,-HP); t(.28,.86,.016,.013,STEEL); t(.40,.62,.026,.026,DARK); t(.84,.95,.022,.022,DARK); add(bx(.26,.20,.16,.010),P2,-.02,.32,-.20,g); fuse([at(bx(.27,.014,.17),-.02,.42,-.20)],P1,g); add(bx(.20,.17,.15,.012),GP,.06,.36,.20,g); add(bx(.010,.12,.11),GLASS,.163,.365,.20,g); put(cy(.020,.020,.30,10),STEEL,.02,.36,.0,g,HP); }
  // bustle: rack with lashed bags, wind sensor, laser warners, aerials, recognition panel
  { const x0=-1.54, x1=-1.94; [.10,.28,.46].forEach(y=>{ rod([x0+.02,y,-.72],[x1,y,-.62],.013,STEEL,T); rod([x1,y,-.62],[x1,y,.62],.013,STEEL,T); rod([x1,y,.62],[x0+.02,y,.72],.013,STEEL,T); }); [-.62,-.21,.21,.62].forEach(z=>rod([x1,.10,z],[x1,.46,z],.012,STEEL,T)); fuse([-.45,-.15,.15,.45].map(z=>at(bx(.40,.014,.03),-1.75,.10,z)),STEEL,T);
    put(cy(.11,.11,.72,16),CANV,-1.74,.225,-.20,T,HP); [-.44,-.20,.04].forEach(z=>put(tor(.113,.008,5,18),RUB,-1.74,.225,z,T)); add(bx(.28,.24,.36,.03),CANV2,-1.74,.235,.42,T); fuse([.32,.52].map(z=>at(bx(.29,.25,.024),-1.74,.236,z)),CANV,T); put(cy(.075,.075,.90,14),CANV2,-1.74,.40,-.05,T,HP); [-.35,.25].forEach(z=>put(tor(.078,.007,5,16),RUB,-1.74,.40,z,T)); }
  cloth(.44,.46,TEAM,-1.10,RF+.020,.28,T,0,.003); [-.17,.17].forEach(k=>add(bx(.02,.010,.50),RUB,-1.10+k,RF+.031,.28,T));
  put(cy(.018,.025,.05,12),DARK,-1.38,RF+.02,.0,T); put(cy(.010,.010,.34,8),STEEL,-1.38,RF+.19,.0,T); put(cy(.026,.026,.07,12),DARK,-1.38,RF+.38,.0,T);
  SIDES.forEach(sd=>{ add(bx(.09,.07,.09,.01),DARK,.74,RF+.03,sd*.30,T); add(bx(.012,.035,.06),GLASS,.788,RF+.035,sd*.30,T); whip(-1.42,RF-.02,sd*.50,1.15,T); });
  bolts(row(-.60,.60,9,z=>[.02,RF+.006,z]).concat(row(-.55,.55,8,z=>[-.80,RF+.006,z])),'y',STEEL,T,.012);
  wrapCamo(HW,YR+.3,3.5,3,1);
}});
