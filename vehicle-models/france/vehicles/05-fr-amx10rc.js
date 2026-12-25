// AMX-10 RCR: 6x6 skid-steered wheeled light tank, big welded turret with 105 mm gun, add-on armour and infrared jammer.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-amx10rc', nation:'France', name:'AMX-10 RCR', role:'Wheeled light tank, 105 mm gun (6×6)', build(K){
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
  // HULL: low tub, sponsons cut away over six big wheels, long shallow bow
  // =====================================================================
  const AX=[1.80,.22,-1.36], WR=.625, WZ=1.255, AR=.715, YB=.98, YL=1.30, YR=1.58, HW=1.41, RW=1.27, XT=-3.10, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN), XN=3.14, YN=1.12, XG=1.50;
  const arch=archOf(WR,YB), sZ=y=>y<YL?HW:HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const tap=x=>1-.24*Math.pow(Math.max(0,(x-2.25)/.89),1.2), bend=m=>{ const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,(p.getZ(i)+m.position.z)*tap(p.getX(i)+m.position.x)-m.position.z); m.geometry.computeVertexNormals(); return m; };
  const yG=x=>YR-(x-XG)*(YR-YN)/(XN-XG), GA=Math.atan2(YR-YN,XN-XG), glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-GA; return g; };
  bend(extrude([[2.88,YB],[XN-.05,1.04],[XN-.05,YN-.01],[2.70,YL-.05],[2.45,YL],[XT,YL],[XT,YB],...AX.slice().reverse().flatMap(x=>arch(x,AR).reverse())],HW*2,G,0,undefined,0));
  // tub between the wheels with the raked boat bow
  extrude([[XT,.92],[-2.72,.44],[1.98,.44],[2.96,.98],[XN-.06,1.08],[XT,1.10]],1.70,G,0,undefined,.012);
  { const S=x=>{ const y=Math.min(YR,yG(x)), t=tap(x), w=sZ(y)*t, b=Math.min(YL,y-.02); return [x,[[b-.02,-sZ(b)*t],[y-.015,-w],[y,-w+.03],[y,w-.03],[y-.015,w],[b-.02,sZ(b)*t]]]; }; skin([XG,1.9,2.25,2.5,2.75,2.95,XN-.02].map(S),G); }
  frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT+.07,RW],[XG+.01,RW]]),YL,YR,G);
  SIDES.forEach(sd=>{ beam([XT,YL,sd*HW],[2.40,YL,sd*HW],.016,.016,P1); beam([XT+.07,YR,sd*RW],[XG,YR,sd*RW],.015,.015,P1); beam([XT,YL,sd*HW],[XT+.07,YR,sd*RW],.016,.016,P1); beam([XG,YR,sd*RW],[2.30,yG(2.30),sd*sZ(yG(2.30))*tap(2.30)],.015,.015,P1); });
  fuse([at(bx(.016,.014,2.52),XG,YR+.001,0)],P1);
  // ---------- glacis: bolted add-on plates, driver on the left, lamps, spare wheel chains ----------
  { const A=glac(2.62), pl=(x,z,l,w,m,g)=>{ add(bx(l,.034,w,.008),m,x,.014,z,g); bolts([-l/2+.06,l/2-.06].flatMap(a=>row(-w/2+.07,w/2-.07,3,b=>[x+a,.034,z+b])),'y',STEEL,g,.014); }; pl(-.02,-.60,.62,.58,G,A); pl(-.02,0,.62,.58,GP,A); pl(-.02,.60,.62,.58,G,A);
    const B=glac(1.95); pl(.0,.38,.56,.62,G,B); pl(.0,.92,.56,.42,GP,B); put(bx(.026,.075,2.2,.004),P1,2.30,yG(2.30)+.030,0,undefined,0,0,-GA+.35);
    [-.93,.93].forEach(z=>put(tor(.040,.013,6,14),STEEL,-.18,.045,z,A,0,HP));
    const h=group(1.44,YR,-.62); put(cy(.35,.39,.10,30),G,0,.03,0,h); hatch(0,.065,0,.26,GP,h,PI*.5); [-.62,0,.62].forEach(a=>{ const q=group(Math.cos(a)*.40,-.01,Math.sin(a)*.42,h); q.rotation.y=-a; add(bx(.13,.15,.20,.012),P1,0,.06,0,q); add(bx(.012,.068,.155),GLASS,.068,.085,0,q); add(bx(.17,.012,.22),P1,.012,.140,0,q); }); }
  // bow face: bolted plate, shackles, plate, tow cable
  { const g=group(2.47,.715,0), a=Math.atan2(.54,.98); g.rotation.z=a-HP; put(bx(.030,.92,1.46,.008),P1,.012,0,0,g); fuse([-.60,-.20,.20,.60].map(z=>at(bx(.03,.82,.04),.032,0,z)),P1,g); bolts([-.40,0,.40].flatMap(y=>row(-.68,.68,6,z=>[.032,y,z])),'x',STEEL,g); }
  SIDES.forEach(sd=>{ [-.028,.028].forEach(k=>add(bx(.18,.14,.022,.004),STEEL,3.06,1.00,sd*.62+k)); put(tor(.054,.016,8,18,PI*1.35),STEEL,3.135,.955,sd*.62,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,3.12,1.005,sd*.62,undefined,HP);
    light(2.78,yG(2.78)+.20,sd*.96,sd,P1,undefined,sd<0); add(bx(.09,.06,.10,.01),P1,2.82,yG(2.82)+.035,sd*.76); add(bx(.012,.035,.07),LAMP,2.87,yG(2.82)+.04,sd*.76);
    const mx=2.06, my=yG(mx); rod([mx,my-.02,sd*1.14],[mx+.02,my+.40,sd*1.24],.011,STEEL,undefined,8); put(bx(.045,.19,.14,.010),DARK,mx+.03,my+.47,sd*1.25,undefined,0,sd*.2); put(bx(.008,.15,.11),GLASS,mx+.004,my+.47,sd*1.247,undefined,0,sd*.2); });
  add(bx(.008,.075,.42),PALE,XN-.018,1.045,0); fuse([-.15,-.09,-.03,.03,.09,.15].map((z,i)=>at(bx(.004,.045,i%2?.026:.012),XN-.012,1.045,z)),DARK);
  towCable([[3.06,.94,.50],[3.115,.915,.28],[3.12,.905,0],[3.115,.915,-.28],[3.06,.94,-.50]]);

  // =====================================================================
  // SIDES: add-on plates on the sponson, lockers, exhaust, gear between the wheels
  // =====================================================================
  const uH=(YR-YL)/Math.cos(SA), yU=(YL+YR)/2, EDGE=[2.42,1.48,.55,-.38,-1.31,-2.24,-3.06];
  SIDES.forEach(sd=>{ const o=sd;
    for(let i=0;i<6;i++){ const a=EDGE[i], b=EDGE[i+1], x=(a+b)/2, w=a-b, S=low(x,YL+.005,sd); // sponson edge plates carry the slim stripe
      add(bx(w-.012,.115,.050,.008),i%2?GP:G,0,-.02,o*.020,S); bolts([-w/2+.08,0,w/2-.08].map(k=>[k,-.055,o*.047]),'z',STEEL,S,.013); add(bx(w-.03,.036,.010),TEAM,0,.010,o*.044,S); }
    if(sd>0) [[.98,.84],[.06,.84]].forEach(([x,w],i)=>{ const S=side(x,yU,sd); add(bx(w,.22,.13,.012),GP,0,.01,o*.055,S); add(bx(w+.014,.026,.145,.008),P1,0,.115,o*.057,S); fuse([-.3,.3].map(k=>at(bx(.032,.07,.014),k*w,.07,o*.124)),STEEL,S); fuse([-.05,.02].map(y=>at(bx(w*.82,.012,.008),0,y,o*.121)),P1,S); });
    else { const S=side(.52,yU,sd); add(bx(1.70,.20,.020,.006),G,0,0,o*.012,S); bolts(row(-.8,.8,7,x=>[x,.07,o*.024]).concat(row(-.8,.8,7,x=>[x,-.07,o*.024])),'z',STEEL,S,.012); fuse([0,1,2,3].map(i=>at(bx(.12,.19,.05),-.72+i*.135,0,o*.040)).concat([-.06,.06].map(y=>at(bx(.55,.026,.02),-.52,y,o*.068))),LINK,S); rod([-.10,.0,o*.045],[.75,.0,o*.045],.018,WOOD,S); [.05,.55].forEach(k=>add(bx(.03,.07,.05),STEEL,k,0,o*.035,S)); }
    // engine bay: louvres, exhaust shroud
    { const S=side(-2.30,yU,sd); add(bx(1.10,.24,.036,.006),P1,0,0,o*.014,S); add(bx(.98,.165,.012),GAP,0,0,o*.034,S); fuse(Array.from({length:20},(_,i)=>at(bx(.024,.155,.020),-.465+i*.049,0,o*.040,0,o*.5)),P1,S); bolts([-.51,0,.51].flatMap(a=>[-.10,.10].map(b=>[a,b,o*.034])),'z',STEEL,S,.011); }
    if(sd<0){ const E=side(-1.30,yU,sd); put(cy(.070,.070,.62,18),SOOT,0,.02,o*.075,E,0,0,HP); put(cy(.045,.045,.16,14),SOOT,-.38,.02,o*.075,E,0,0,HP); put(cy(.036,.036,.012,14),GAP,-.463,.02,o*.075,E,0,0,HP); add(bx(.60,.18,.014),P1,0,.02,o*.152,E); add(bx(.60,.014,.14),P1,0,.112,o*.080,E); [-.28,.28].forEach(k=>add(bx(.024,.18,.14),P1,k,.02,o*.080,E)); fuse(Array.from({length:12},(_,i)=>at(bx(.022,.11,.006),-.242+i*.044,.02,o*.160)),GAP,E); }
    else { const S=side(-1.12,yU,sd); add(bx(.80,.20,.024,.006),G,0,0,o*.012,S); bolts([-.36,0,.36].flatMap(a=>[-.07,.07].map(b=>[a,b,o*.026])),'z',STEEL,S,.012); }
    // tub side between the wheels: suspension housings, step, drive cover
    [1.01,-.57].forEach(x=>{ add(bx(.30,.44,.16,.014),G,x,.80,sd*.91); bolts([-.10,.10].flatMap(a=>[.66,.80,.94].map(y=>[x+a,y,sd*.995])),'z',STEEL,undefined,.013); rod([x-.15,.56,sd*1.33],[x+.15,.56,sd*1.33],.020,DARK,undefined,10); [-.13,.13].forEach(k=>rod([x+k,.56,sd*1.33],[x+k,.72,sd*.98],.016,STEEL,undefined,8)); });
    add(bx(.56,.34,.14,.012),GP,-2.52,.86,sd*.90); bolts([-.22,0,.22].flatMap(a=>[.75,.97].map(y=>[-2.52+a,y,sd*.975])),'z',STEEL,undefined,.013);
    // arch lips and mud flaps
    AX.forEach(cx=>{ bend(extrude([...arch(cx,AR+.050,YB+.012),...arch(cx,AR-.012,YB+.012).reverse()],.07,P1,sd*(HW+.018),undefined,.008)); bolts(arch(cx,AR+.026).slice(1,-1).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.056)*tap(x)]),'z',STEEL,undefined,.011); });
    put(bx(.020,.44,.40,.004),RUB,-2.12,.78,sd*1.20,undefined,0,0,-.04); put(bx(.020,.36,.30,.004),RUB,2.72,.86,sd*1.04,undefined,0,0,.10);
    [1.35,-.40,-2.95].forEach(x=>put(tor(.040,.013,6,14),STEEL,x,YR+.032,sd*1.17,undefined,0,HP));
  });
  // ---------- deck kit: tow cable on the left, tools and tow bar on the right ----------
  { const z=-1.17, y=YR+.02; towCable([[1.30,y,-1.08],[1.05,y,z],[.35,y,z-.02],[-.5,y,z-.02],[-1.30,y,z],[-1.52,y,-1.08]]); [1.0,.3,-.4,-1.1].forEach(x=>add(bx(.03,.045,.06),STEEL,x,YR+.012,z-.01)); }
  { const g=group(.72,YR+.03,1.17); rod([-.50,0,0],[.34,0,0],.017,WOOD,g); add(bx(.26,.012,.18,.003),STEEL,.45,0,0,g); rod([-.48,0,-.075],[.36,0,-.075],.012,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.05,.15),STEEL,k,-.005,-.03,g)); }
  { const z=1.16; rod([-.35,YR+.04,z],[-1.55,YR+.04,z],.024,P2,undefined,12); [-.31,-1.59].forEach(x=>put(tor(.040,.014,6,14),STEEL,x,YR+.04,z,undefined,HP)); [-.60,-1.30].forEach(x=>add(bx(.04,.07,.08),STEEL,x,YR+.025,z)); }
  roll(-2.98,YR+.075,0,1.50,.080,CANV); add(bx(.05,.03,1.40),P1,-2.98,YR+.012,0);
  { const s=glac(1.90,-.05); s.position.z=-.10; fuse([0,1,2,3].map(i=>at(bx(.17,.045,.13),-.02,.045,-.27+i*.15)),LINK,s); add(bx(.03,.012,.66),STEEL,-.02,.072,-.045,s); }
  [[-1.72,1.02],[-1.72,-1.02]].forEach(([x,z])=>{ put(cy(.075,.085,.03,18),P1,x,YR+.012,z); put(cy(.055,.055,.03,14),STEEL,x,YR+.035,z); });
  // ---------- rear deck ----------
  SIDES.forEach(s=>{ grille(-2.66,YR,s*.50,.58,.86,11,P1); panel(-2.04,YR-.002,s*.50,.50,.84,GP); grab([-2.04,YR+.02,s*.30-.07],[-2.04,YR+.02,s*.30+.07],[0,.04,0],STEEL); });
  put(lathe([[.10,0],[.10,.035],[.07,.055],[0,.064]],20),P1,1.36,YR-.002,.62); panel(1.34,YR-.002,.10,.24,.50,GP);
  bolts(row(-2.95,1.40,22,x=>[x,YR+.004,1.235]).concat(row(-2.95,1.40,22,x=>[x,YR+.004,-1.235])),'y',STEEL,undefined,.011);

  // =====================================================================
  // TAIL: outlet, bins, cans, lamps, hooks
  // =====================================================================
  { const x=XT; put(bx(.05,.36,1.24,.008),P1,x-.012,1.30,0); add(bx(.014,.28,1.12),GAP,x-.036,1.30,0); fuse(Array.from({length:6},(_,i)=>at(bx(.05,.012,1.12),x-.048,1.19+i*.045,0,0,0,.55)),P1); fuse([-.36,0,.36].map(z=>at(bx(.045,.28,.03),x-.046,1.30,z)),P1); add(bx(.10,.12,2.62,.012),G,x+.03,1.06,0);
    SIDES.forEach(sd=>{ const z=sd*.88; add(bx(.18,.34,.40,.012),G,x-.07,1.32,z); add(bx(.012,.29,.35),GAP,x-.162,1.32,z); add(bx(.022,.27,.33,.006),GP,x-.168,1.32,z); fuse([1.24,1.40].map(y=>at(cy(.018,.018,.10,10),x-.178,y,z+sd*.165)),STEEL); grab([x-.18,1.28,z-sd*.10],[x-.18,1.36,z-sd*.10],[-.03,0,0],STEEL);
      add(bx(.08,.26,.17,.012),P1,x-.03,1.30,sd*1.20); [[.08,TAIL],[.0,M(0x5a3d20,{roughness:.4})],[-.075,LAMP]].forEach(([y,m])=>put(cy(.034,.034,.02,16),m,x-.078,1.30+y,sd*1.20,undefined,0,0,HP)); fuse([-.078,.078].map(k=>at(bx(.05,.26,.010),x-.090,1.30,sd*1.20+k)).concat([-.12,.12].map(y=>at(bx(.010,.010,.17),x-.112,1.30+y,sd*1.20))),STEEL);
      hook(x+.02,.86,sd*.60,-1,P1); });
    SIDES.forEach(s=>{ const g=group(x-.14,1.02,s*.53); add(bx(.20,.03,.38),STEEL,0,.01,0,g); can(0,.02,-.09,P2,g,0); can(0,.02,.09,P2,g,0); fuse([.16,.32].map(y=>at(bx(.02,.025,.40),-.18,y,0)).concat([-.19,.19].map(z=>at(bx(.20,.025,.02),-.09,.32,z))),STEEL,g); });
    put(cy(.06,.07,.14,16),STEEL,x+.04,.82,0,undefined,0,0,HP); put(tor(.055,.020,8,16),STEEL,x-.045,.82,0,undefined,HP); }

  // =====================================================================
  // CHASSIS: six identical wheels on trailing arms, no steering
  // =====================================================================
  const WH=makeWheel({r:WR,w:.40,rim:.285,hub:1.12,lugs:20,studs:14,wm:W,face:.085});
  AX.forEach((cx,k)=>SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); put(cy(.13,.16,.24,18),W,cx,WR,sd*1.02,undefined,HP); beam([cx+.02,WR,sd*.98],[cx+.50,.74,sd*.94],.17,.13,W); put(cy(.12,.12,.22,18),STEEL,cx+.50,.74,sd*.90,undefined,HP); rod([cx,WR,sd*.80],[cx,WR,sd*1.0],.05,STEEL,undefined,12); rod([cx+.10,WR+.10,sd*.95],[cx+.26,1.16,sd*.92],.040,STEEL,undefined,12); }));

  // =====================================================================
  // TURRET: big three-man welded turret, wedge front, applique modules, stowage bustle
  // =====================================================================
  const TX=-.22, T=group(TX,YR,0), RF=.70; T.userData.part='T';
  put(cy(1.06,1.09,.05,44),P1,TX,YR+.015,0); bolts(Array.from({length:26},(_,i)=>[TX+Math.cos(i*PI/13)*1.05,YR+.044,Math.sin(i*PI/13)*1.05]),'y',STEEL,undefined,.013); put(cy(1.0,1.0,.07,40),GAP,0,.05,0,T);
  const P0=[[-1.40,.62],[-.95,.94],[.48,.94],[1.26,.42]], PM=[[-1.56,.70],[-1.02,1.08],[.52,1.08],[1.44,.46]], PT=[[-1.46,.58],[-.96,.86],[.22,.84],[.74,.36]];
  frustum(ring(P0),ring(PM),.07,.24,G,T); frustum(ring(PM),ring(PT),.24,RF,G,T);
  const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t];
  SIDES.forEach(sd=>{ PM.slice(0,-1).forEach((p,i)=>{ const q=PM[i+1]; beam([p[0],.242,sd*p[1]],[q[0],.242,sd*q[1]],.014,.014,P1,T); beam([PT[i][0],RF,sd*PT[i][1]],[PT[i+1][0],RF,sd*PT[i+1][1]],.014,.014,P1,T); });
    // applique: two thick blocks on the cheek, two on the flank, standing off the welded shell
    [[2,3,.04,.48,.075],[2,3,.53,.97,.075],[1,2,.50,.97,.060],[1,2,.03,.47,.060]].forEach(([i,j,s,e,k],n0)=>{ const dx=PM[j][0]-PM[i][0], dz=PM[j][1]-PM[i][1], l=Math.hypot(dx,dz), n=[-dz/l,dx/l], f=(p,d)=>[p[0]+n[0]*d,(p[1]+n[1]*d)*sd], a=mix(PM[i],PM[j],s), b=mix(PM[i],PM[j],e), a2=mix(a,mix(PT[i],PT[j],s),.88), b2=mix(b,mix(PT[i],PT[j],e),.88), a1=mix(a,mix(PT[i],PT[j],s),.36), b1=mix(b,mix(PT[i],PT[j],e),.36);
      slab([f(a,-.03),f(a,k),f(b,k),f(b,-.03)],[f(a2,-.03),f(a1,k),f(b1,k),f(b2,-.03)],.255,.655,n0%2?GP:G,T); bolts([[.10,.14],[.5,.14],[.90,.14],[.10,.86],[.5,.86],[.90,.86]].map(([t,h])=>{ const c=f(mix(mix(a,b,t),mix(a1,b1,t),h),k); return [c[0],.255+.40*h+.004,c[1]]; }),'y',STEEL,T,.016); });
    { [-.62,.12].forEach(x=>grab([x-.09,.50,sd*1.055],[x+.09,.50,sd*1.055],[0,0,sd*.035],STEEL,T)); fuse([-.62,.12].map(x=>at(bx(.58,.012,.008),x,.36,sd*1.122)),GAP,T); }
    fuse(row(-.86,.36,7,x=>at(bx(.05,.030,.05),x,.668,sd*.965)),STEEL,T);
    // smoke tubes, tie-downs, laser warners
    smoke(-1.30,.42,sd*.96,sd*1.7,3,2,P1,T,.046); add(bx(.26,.14,.14),P1,-1.24,.38,sd*.86,T); put(tor(.038,.013,6,14),STEEL,.36,RF+.03,sd*.66,T); [[.52,.42],[-1.36,.50]].forEach(([x,z])=>{ put(cy(.040,.050,.07,14),P1,x,RF+.03,sd*z,T); put(lathe([[.036,0],[.034,.03],[.02,.05],[0,.055]],14),DARK,x,RF+.065,sd*z,T); });
    whip(-1.34,RF-.02,sd*.36,1.5,T); });
  // ---------- 105 mm gun: mantlet with canvas gaiter, thermal sleeve, single-baffle muzzle brake ----------
  const GN=group(1.06,.42,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), GS=paint(0x525c3a,{flatShading:false});
  add(bx(.50,.38,.66),GAP,.02,0,0,GN); extrude([[-.10,-.25],[.36,-.22],[.50,-.10],[.50,.10],[.34,.24],[-.14,.26]],.62,G,0,GN,.020); SIDES.forEach(k=>{ extrude([[-.05,-.27],[.30,-.25],[.30,.17],[-.05,.28]],.040,P1,k*.335,GN,.006); bolts([[.05,-.16],[.22,-.16],[.05,.14]].map(([x,y])=>[x,y,k*.360]),'z',STEEL,GN,.013); });
  tube(.48,.62,.165,.150,CANV,22); [.51,.55,.59].forEach(x=>tube(x-.010,x+.010,.170,.170,CANV2,22)); tube(.60,.68,.135,.135,STEEL,22); tube(.68,1.35,.112,.104,GS); tube(1.35,2.45,.096,.090,GS); tube(2.45,3.55,.088,.082,GS); tube(3.55,4.72,.078,.070,GS); [1.35,1.90,2.45,3.00,3.55,4.10].forEach((x,i)=>{ const r=i<3?.104:.092; tube(x-.016,x+.016,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,GN); }); fuse([at(bx(3.2,.006,.010),2.95,.092,0,0,0,-.007)],GAP,GN);
  { const X=4.70; tube(X,X+.08,.085,.092,STEEL); tube(X+.06,X+.15,.112,.112,STEEL,22); tube(X+.13,X+.36,.062,.062,GAP,18); SIDES.forEach(k=>{ put(bx(.24,.050,.150,.008),STEEL,X+.245,k*.088,0,GN); put(bx(.020,.150,.110),STEEL,X+.24,0,k*.090,GN,0,-k*.6); }); tube(X+.32,X+.42,.112,.104,STEEL,22); tube(X+.41,X+.425,.056,.056,GAP,18); tube(X+.12,X+.15,.116,.116,DARK,22); }
  tube(.40,.60,.026,.026,STEEL,12,.05,.225); tube(.60,.90,.013,.011,STEEL,10,.05,.225); tube(.88,.97,.019,.019,DARK,10,.05,.225);
  // ---------- roof: commander right, loader left, sights, jammer ----------
  { const C=group(-.34,RF,.44,T); put(cy(.38,.42,.10,32),G,0,.04,0,C); hatch(0,.085,0,.27,GP,C,PI); for(let i=0;i<7;i++){ const a=-1.7+i*.57; scope(Math.cos(a)*.39,.065,Math.sin(a)*.39,a,P1,C,.14); }
    const S=group(.56,.0,-.40,C); put(cy(.13,.16,.09,22),P1,0,.03,0,S); put(cy(.10,.10,.08,20),STEEL,0,.11,0,S); add(bx(.28,.24,.27,.025),GP,0,.25,0,S); add(bx(.012,.16,.20),GAP,.142,.25,0,S); put(cy(.052,.052,.02,18),GLASS,.148,.27,-.035,S,0,0,HP); put(cy(.030,.030,.02,14),GLASS,.148,.22,.060,S,0,0,HP); add(bx(.30,.014,.29),P1,.01,.378,0,S); }
  hatch(-.38,RF-.01,-.42,.26,GP,T,PI); [-.55,.15].forEach(a=>scope(-.38+Math.cos(a)*.37,RF,-.42+Math.sin(a)*.37,a,P1,T,.14));
  { // gunner's sight in an armoured hood on the right cheek
    const g=group(.42,RF-.12,.50,T); add(bx(.46,.34,.36,.016),G,0,.16,0,g); add(bx(.012,.18,.27),GAP,.232,.20,0,g); add(bx(.012,.13,.12),GLASS,.238,.205,-.055,g); add(bx(.012,.09,.08),GLASS,.238,.20,.075,g); put(bx(.18,.014,.38),P1,.28,.335,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.16,.22,.014),P1,.30,.20,k*.195,g,0,-k*.35)); bolts([-.17,.13].flatMap(a=>[-.13,.13].map(b=>[a,.334,b])),'y',STEEL,g,.011); }
  { // infrared jammer: finned box with a dark ribbed window, raised on the left front corner
    const g=group(.40,RF,-.52,T); g.rotation.y=.10; add(bx(.26,.10,.24,.010),P1,-.02,.03,0,g); add(bx(.42,.30,.36,.020),GP,0,.22,0,g); add(bx(.014,.24,.30),GAP,.212,.22,0,g); add(bx(.014,.21,.27),M(0x2a1512,{roughness:.25}),.218,.22,0,g); fuse(row(-.10,.10,5,y=>at(bx(.018,.010,.28),.224,.22+y,0)).concat(row(-.12,.12,4,z=>at(bx(.018,.22,.010),.224,.22,z))),STEEL,g); fuse(row(-.13,.11,7,x=>at(bx(.012,.24,.03),x-.02,.22,-.190)).concat(row(-.13,.11,7,x=>at(bx(.012,.24,.03),x-.02,.22,.190))),P1,g); add(bx(.46,.016,.38),P1,.015,.378,0,g); cable([[-.21,.15,.05],[-.32,.05,.06],[-.40,.012,.0],[-.55,.010,-.02]],.012,RUB,g,14); }
  { // 7.62 mm gun on the loader's ring
    const g=group(-.16,RF,-.70,T); put(cy(.030,.045,.24,14),STEEL,0,.10,0,g); add(bx(.10,.05,.07),STEEL,0,.225,0,g); add(bx(.44,.085,.065,.008),STEEL,.05,.285,0,g); add(bx(.18,.022,.06),STEEL,.0,.335,0,g); put(cy(.013,.015,.50,10),STEEL,.50,.295,0,g,0,0,-HP); put(cy(.021,.021,.09,10),DARK,.77,.295,0,g,0,0,HP); add(bx(.18,.10,.04,.01),RUB,-.25,.275,0,g); add(bx(.16,.16,.11,.010),P2,.03,.24,-.10,g); }
  panel(-.98,RF-.004,.42,.36,.54,GP,T); cloth(.34,.40,TEAM,-.98,RF+.030,.42,T,0,.003); put(lathe([[.13,0],[.13,.045],[.09,.08],[0,.092]],22),P1,-.98,RF-.004,-.30,T); put(cy(.018,.025,.05,12),DARK,-1.16,RF+.02,.0,T); put(cy(.010,.010,.34,8),STEEL,-1.16,RF+.19,.0,T); put(cy(.026,.026,.07,12),DARK,-1.16,RF+.38,.0,T);
  bolts(row(-.50,.50,8,z=>[-1.38,RF+.004,z]).concat(row(-.86,.10,7,x=>[x,RF+.004,.80])).concat(row(-.86,.10,7,x=>[x,RF+.004,-.80])),'y',STEEL,T,.011);
  // bustle: bin and rail rack with lashed bags
  { const x0=-1.52, x1=-2.02; [.14,.32,.50].forEach(y=>{ rod([x0,y,-.78],[x1,y,-.70],.013,STEEL,T); rod([x1,y,-.70],[x1,y,.70],.013,STEEL,T); rod([x1,y,.70],[x0,y,.78],.013,STEEL,T); }); fuse([-.70,-.24,.24,.70].map(z=>rodAt(V(x1,.14,z),V(x1,.50,z),.012,8)).concat([-.5,-.17,.17,.5].map(z=>at(bx(.50,.014,.03),-1.77,.14,z))),STEEL,T);
    bin(-1.76,.15,.44,.40,.30,.46,1,GP,T,false); fuse([.30,.58].map(z=>at(bx(.41,.31,.022),-1.76,.302,z)),CANV,T); roll(-1.68,.25,-.24,.76,.10,CANV,T); roll(-1.86,.24,-.24,.70,.085,CANV2,T); roll(-1.77,.42,-.24,.80,.090,CANV,T); }
  wrapCamo(HW,YR+.3,3.1,2.2,3.3);
}});
