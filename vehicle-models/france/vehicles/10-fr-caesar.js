// CAESAR: 155 mm L/52 gun on a 6x6 truck, armoured cab and crew cabin, ammunition boxes, turning gun mount over the rear bed, rear spade.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-caesar', nation:'France', name:'CAESAR', role:'Self-propelled 155 mm gun on a truck (6×6)', build(K){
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
  // CHASSIS: ladder frame, three axles, tanks and boxes hung on the rails
  // =====================================================================
  const AX=[3.48,-1.42,-2.84], WR=.625, WZ=1.025, HW=1.235, BED=1.44, YR=2.78, XF=4.80;
  const arch=archOf(WR,1.02);
  SIDES.forEach(sd=>{ extrude([[-4.50,.96],[4.45,.96],[4.45,1.20],[-4.50,1.20]],.09,P2,sd*.42,undefined,0); [.05,.65,-3.6,-4.2,1.6].forEach(x=>bolts([[x-.07,1.02],[x+.07,1.02],[x-.07,1.14],[x+.07,1.14]].map(([a,b])=>[a,b,sd*.47]),'z',STEEL,undefined,.014)); });
  fuse([4.3,2.4,1.2,0,-.7,-2.13,-3.6,-4.45].map(x=>at(bx(.12,.20,.80),x,1.08,0)),P2); rod([3.3,.86,0],[-2.8,.72,0],.055,STEEL,undefined,12); add(bx(1.5,.62,.64,.03),DARK,3.0,1.08,0); add(bx(.7,.40,.5,.03),STEEL,1.2,.92,0);
  const WH=makeWheel({r:WR,w:.38,rim:.285,hub:1.0,lugs:20,studs:14,wm:W,face:.09});
  AX.forEach((cx,k)=>{ put(lathe([[0,-.24],[.13,-.21],[.21,-.06],[.21,.06],[.13,.21],[0,.24]],20),W,cx,.66,k?.06:-.12,undefined,HP); SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP); put(cy(.085,.11,.64,16),W,cx,WR+.02,sd*.50,undefined,HP); put(cy(.15,.17,.14,18),STEEL,cx,WR,sd*.82,undefined,HP);
    const hs=k?.0:.86; if(!k){ fuse([0,1,2,3].map(i=>at(bx(1.30-i*.26,.024,.09),cx,.80+i*.026,sd*.52)),STEEL); [-.62,.62].forEach(q=>beam([cx+q,.80,sd*.52],[cx+q*.98,1.0,sd*.50],.05,.07,STEEL)); [-.09,.09].forEach(q=>add(bx(.03,.30,.13),STEEL,cx+q,.78,sd*.52)); rod([cx+.20,.66,sd*.62],[cx+.30,1.16,sd*.50],.038,STEEL,undefined,12); } }); });
  SIDES.forEach(sd=>{ fuse([0,1,2,3,4].map(i=>at(bx(1.52-i*.26,.026,.10),-2.13,.80+i*.028,sd*.54)),STEEL); add(bx(.26,.26,.16,.02),W,-2.13,.96,sd*.52); [-1.42,-2.84].forEach(x=>add(bx(.18,.16,.14,.01),STEEL,x,.76,sd*.55)); [-1.42,-2.84].forEach(x=>beam([-2.13,.70,sd*.62],[x,.58,sd*.62],.06,.05,W)); });
  // fuel tank left, battery and tool box right, air bottles
  { const z=-.86; add(bx(1.20,.50,.62,.05),P1,.16,.84,z); fuse([-.36,.36].map(k=>at(bx(.05,.52,.64),.16+k,.84,z)),STEEL); put(cy(.055,.055,.05,16),DARK,.56,1.11,z-.12); [-.36,.36].forEach(k=>add(bx(.07,.10,.20),STEEL,.16+k,1.10,-.52)); rod([-.40,.57,-1.19],[.72,.57,-1.19],.014,STEEL); }
  { const z=.88; add(bx(.74,.50,.56,.02),G,.36,.84,z); [.12,.60,-.31].forEach(x=>add(bx(.07,.10,.26),STEEL,x,1.10,.54)); add(bx(.70,.44,.02,.005),GP,.36,.84,z+.285); fuse([-.25,.25].map(k=>at(bx(.034,.08,.018),.36+k,1.03,z+.30)),STEEL); [-.30,-.56].forEach(x=>put(cy(.115,.115,.60,18),P1,x+.12,.84,z-.05,undefined,HP)); fuse([-.22,.22].map(k=>at(bx(.58,.03,.03),-.31,.96,z-.05+k)),STEEL); }

  // =====================================================================
  // CAB: flat-fronted armoured cab over the front axle
  // =====================================================================
  const YW=1.86, XB=2.42, RW=1.165, XR=4.52, WA=Math.atan2(YR-YW,XF-XR), xs=y=>XF-(y-YW)*(XF-XR)/(YR-YW), sZ=y=>y<YW?HW:HW-(HW-RW)*(y-YW)/(YR-YW), SA=Math.atan((HW-RW)/(YR-YW)), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=y<YW?0:-sd*SA; return g; };
  extrude([[XF-.06,1.02],[XF,1.12],[XF,YW],[XB,YW],[XB,1.02],...arch(AX[0],.76).reverse()],HW*2,G,0,undefined,.012);
  frustum(ring([[XB,HW],[XF,HW]]),ring([[XB,RW],[XR,RW]]),YW-.002,YR,G); frustum(ring([[XB+.03,RW-.03],[XR-.02,RW-.03]]),ring([[XB+.07,RW-.12],[XR-.12,RW-.12]]),YR,YR+.035,G);
  SIDES.forEach(sd=>{ beam([XB,YW,sd*HW],[XF,YW,sd*HW],.018,.018,P1); beam([XF,YW,sd*HW],[XR,YR,sd*RW],.024,.024,P1); beam([XB,YR,sd*RW],[XR,YR,sd*RW],.016,.016,P1); });
  // windscreen: two armoured panes in bolted frames, wipers, sun visor
  { const WS=face((XF+XR)/2,(YW+YR)/2,WA), L=Math.hypot(YR-YW,XF-XR); SIDES.forEach(sd=>{ const z=sd*.55, l=.62, w=.96, x0=-.03; add(bx(l+.12,.036,w+.11,.008),P1,x0,.012,z,WS); add(bx(l,.012,w),GAP,x0,.030,z,WS); add(bx(l-.06,.016,w-.06),GLASS,x0,.036,z,WS); bolts(row(-.48,.48,9,k=>[x0-l/2-.030,.036,z+k]).concat(row(-.48,.48,9,k=>[x0+l/2+.030,.036,z+k])).concat(row(-.22,.22,4,k=>[x0+k,.036,z-w/2-.028])).concat(row(-.22,.22,4,k=>[x0+k,.036,z+w/2+.028])),'y',STEEL,WS,.012);
      const wz=z-sd*.18; rod([x0+l/2,.056,wz],[x0-.08,.058,wz+sd*.22],.008,DARK,WS,6); rod([x0-.24,.056,wz+sd*.12],[x0+.08,.056,wz+sd*.32],.008,RUB,WS,6); put(cy(.022,.026,.06,10),DARK,x0+l/2+.015,.035,wz,WS); });
    put(bx(.13,.020,2.06,.004),P1,XR+.045,YR+.012,0,undefined,0,0,-.18); }
  // front: intake louvres, badge-free panel, lamps in a heavy bumper, tow gear, winch
  { const x=XF; add(bx(.030,.52,1.56,.008),P1,x+.010,1.54,0); add(bx(.014,.40,1.42),GAP,x+.026,1.53,0); fuse(Array.from({length:8},(_,i)=>at(bx(.05,.014,1.42),x+.038,1.355+i*.050,0,0,0,-.55)),P1); fuse([-.47,0,.47].map(z=>at(bx(.045,.40,.03),x+.036,1.53,z)),P1); bolts(row(-.73,.73,9,z=>[x+.028,1.775,z]).concat(row(-.73,.73,9,z=>[x+.028,1.295,z])),'x',STEEL,undefined,.012);
    extrude([[4.62,.70],[4.86,.70],[4.95,.80],[4.95,1.08],[4.88,1.16],[4.62,1.16]],2.46,P1,0,undefined,.014); extrude([[4.30,.86],[4.64,.74],[4.64,1.10],[4.30,1.10]],2.40,P1,0,undefined,.010); add(bx(.016,.20,.86),GAP,4.948,.95,0); fuse(row(-.36,.36,7,z=>at(bx(.02,.19,.018),4.954,.95,z)),P1);
    SIDES.forEach(sd=>{ const z=sd*.90; add(bx(.014,.20,.40),GAP,4.948,.96,z); put(cy(.080,.080,.03,22),STEEL,4.952,.965,z-sd*.09,undefined,0,0,HP); put(lathe([[0,.014],[.04,.010],[.066,-.003],[.070,-.015]],20),LAMP,4.968,.965,z-sd*.09,undefined,0,0,-HP); put(cy(.044,.044,.03,16),M(0x5a3d20,{roughness:.4}),4.952,1.00,z+sd*.07,undefined,0,0,HP); put(cy(.036,.036,.03,16),LAMP,4.952,.91,z+sd*.07,undefined,0,0,HP); fuse([-.06,.0,.06].map(k=>at(cy(.007,.007,.42,6),5.000,.96+k,z,HP)).concat([-.20,0,.20].map(k=>at(bx(.06,.16,.012),4.974,.96,z+k))),STEEL);
      [-.028,.028].forEach(k=>add(bx(.13,.13,.022,.004),STEEL,4.965,.80,sd*.58+k)); put(tor(.052,.016,8,18,PI*1.35),STEEL,4.985,.76,sd*.58,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,4.985,.81,sd*.58,undefined,HP);
      add(bx(.20,.022,.44),STEEL,4.80,1.172,sd*.86); fuse(row(4.72,4.88,5,q=>at(bx(.014,.014,.42),q,1.188,sd*.86)),STEEL); grab([XF+.01,1.40,sd*1.02],[XF+.01,1.72,sd*1.02],[.05,0,0],STEEL); grab([XF+.01,1.90,sd*.62-.10],[XF+.01,1.90,sd*.62+.10],[.05,0,0],STEEL);
      // mirrors on tube arms
      rod([4.70,1.98,sd*1.22],[4.98,2.02,sd*1.31],.014,STEEL,undefined,8); rod([4.52,2.66,sd*1.16],[4.94,2.62,sd*1.31],.014,STEEL,undefined,8); rod([4.98,1.98,sd*1.31],[4.94,2.68,sd*1.31],.012,STEEL,undefined,8); put(bx(.07,.38,.20,.014),DARK,4.95,2.42,sd*1.305,undefined,0,sd*.2); put(bx(.008,.32,.16),GLASS,4.912,2.42,sd*1.30,undefined,0,sd*.2); put(bx(.06,.15,.18,.012),DARK,4.97,2.12,sd*1.305,undefined,0,sd*.2); });
    add(bx(.008,.080,.40),PALE,XF+.032,1.22,0).position.x=4.90; fuse([-.15,-.09,-.03,.03,.09,.15].map((z,i)=>at(bx(.004,.048,i%2?.026:.012),4.906,1.22,z)),DARK); add(bx(.12,.10,.44,.008),P1,4.84,1.22,0); }

  // ---------- cab doors, steps, arch flares ----------
  function pane(S,o,w,h,x=0,y=0){ add(bx(w+.11,h+.11,.034,.006),P1,x,y,o*.034,S); add(bx(w,h,.012),GAP,x,y,o*.050,S); add(bx(w-.045,h-.045,.014),GLASS,x,y,o*.055,S);
    bolts(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[x+k,y+h/2+.028,o*.054]).concat(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[x+k,y-h/2-.028,o*.054])).concat([[x-w/2-.028,y,o*.054],[x+w/2+.028,y,o*.054]]),'z',STEEL,S,.010); }
  function door(x,w,sd,win){ const o=sd, L=side(x,1.62,sd), U=side(x,2.30,sd); add(bx(w+.022,.46,.010),GAP,0,.01,o*.003,L); add(bx(w,.45,.034,.006),G,0,.01,o*.018,L); add(bx(w+.022,.84,.010),GAP,0,-.01,o*.003,U); add(bx(w,.83,.034,.006),G,0,-.01,o*.018,U); pane(U,o,win[0],win[1],win[2],win[3]);
    bolts([-w/2+.05,w/2-.05].flatMap(a=>[-.14,.0,.15].map(b=>[a,b,o*.038])),'z',STEEL,L,.013); add(bx(.22,.075,.02,.005),DARK,-w/2+.18,.12,o*.040,L); grab([-w/2+.10,.12,o*.04],[-w/2+.26,.12,o*.04],[0,0,o*.035],STEEL,L); fuse([-.12,.14].map(y=>at(cy(.026,.026,.14,10),w/2+.012,y,o*.034)),STEEL,L); fuse([-.30,.26].map(y=>at(cy(.026,.026,.14,10),w/2+.012,y,o*.034)),STEEL,U); add(bx(w*.8,.018,.012),P1,0,-.10,o*.038,L); grab([-w/2-.09,-.36,0],[-w/2-.09,.22,0],[0,0,o*.05],STEEL,U); }
  SIDES.forEach(sd=>{ const o=sd; door(3.86,1.02,sd,[.72,.46,.04,.08]);
    { const S=side(2.86,2.30,sd); add(bx(.66,.80,.030,.006),GP,0,-.01,o*.014,S); bolts([-.28,0,.28].flatMap(a=>[-.34,0,.33].filter(b=>a||b).map(b=>[a,b,o*.030])),'z',STEEL,S,.014); const L=side(2.86,1.62,sd); add(bx(.66,.40,.030,.006),GP,0,.02,o*.014,L); bolts([-.28,0,.28].flatMap(a=>[-.13,.16].map(b=>[a,b,o*.030])),'z',STEEL,L,.014); }
    extrude([...arch(AX[0],.76+.06),...arch(AX[0],.76-.01).reverse()],.10,P1,sd*(HW+.012),undefined,.010); extrude([...arch(AX[0],.76+.025),...arch(AX[0],.76-.03).reverse()],.12,RUB,sd*(HW+.006),undefined,.004); bolts(arch(AX[0],.76+.035).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.064)]),'z',STEEL,undefined,.012); put(bx(.022,.42,.38,.004),RUB,2.655,.82,sd*1.02,undefined,0,0,-.05); add(bx(.05,.04,.60),STEEL,2.66,1.03,sd*.90);
    // steps below the crew door
    [.60,.90].forEach(y=>{ add(bx(.46,.025,.18),STEEL,1.72,y,sd*1.10); fuse(row(1.54,1.90,7,q=>at(bx(.014,.014,.17),q,y+.018,sd*1.10)),STEEL); }); [1.50,1.94].forEach(x=>rod([x,.60,sd*1.16],[x,1.16,sd*1.10],.016,STEEL,undefined,8));
    add(bx(1.02,.048,.010),TEAM,3.86,1.80,o*(HW+.038)); add(bx(.64,.048,.010),TEAM,2.86,1.80,o*(HW+.031)); });

  // =====================================================================
  // CREW CABIN: separate armoured box behind the cab, door and small window each side
  // =====================================================================
  const CX=1.70, CL=1.26, x0=CX-CL/2, x1=CX+CL/2; frustum(ring([[x0,HW],[x1,HW]]),ring([[x0,HW],[x1,HW]]),1.22,YW,G); frustum(ring([[x0,HW],[x1,HW]]),ring([[x0+.02,RW],[x1-.02,RW]]),YW-.002,YR,G); frustum(ring([[x0+.04,RW-.03],[x1-.04,RW-.03]]),ring([[x0+.08,RW-.10],[x1-.08,RW-.10]]),YR,YR+.035,G);
  add(bx(.12,1.30,2.10),DARK,2.375,2.02,0); fuse([1.45,1.80,2.15,2.50].map(y=>at(bx(.10,.05,2.16),2.375,y,0)),RUB);
  SIDES.forEach(sd=>{ door(CX,.86,sd,[.44,.30,.02,.14]); [x0,x1].forEach(x=>beam([x,1.24,sd*HW],[x,YW,sd*HW],.018,.018,P1)); beam([x0,YR,sd*RW],[x1,YR,sd*RW],.016,.016,P1); add(bx(.86,.048,.010),TEAM,CX,1.80,sd*(HW+.038)); bolts([x0+.09,x1-.09].flatMap(x=>[1.36,1.52,1.68].map(y=>[x,y,sd*(HW+.004)])),'z',STEEL,undefined,.014); });
  // cab and cabin roofs: hatches, lifting eyes, smoke tubes, work lamps. Nothing stands higher than the level barrel
  { const y=YR+.02; hatch(3.42,y,.60,.27,GP,undefined,PI); hatch(3.42,y,-.60,.27,GP,undefined,PI); [-.6,0,.6].forEach(a=>scope(3.42+Math.cos(a)*.40,y,.60+Math.sin(a)*.40,a,P1,undefined,.14)); panel(3.96,y+.006,0,.44,.70,GP); panel(2.80,y+.006,0,.36,.70,GP);
    SIDES.forEach(s=>{ [4.30,2.56,2.20,1.20].forEach(x=>put(tor(.040,.013,6,14),STEEL,x,y+.035,s*.98,undefined,0,HP)); add(bx(.09,.09,.17,.012),DARK,4.42,y+.055,s*.76); add(bx(.012,.065,.14),LAMP,4.468,y+.055,s*.76); smoke(4.22,y+.05,s*.98,s*.5,3,1,P1,undefined,.040); });
    { const z=.62; add(bx(.72,.13,.70,.02),G,1.70,y+.075,z); [1.70].forEach(x=>{ put(cy(.20,.20,.014,24),GAP,x,y+.144,z); fuse([.06,.12,.18].map(r=>at(tor(r,.005,5,22),x,y+.150,z,HP)).concat([0,1,2,3].map(i=>at(bx(.40,.008,.010),x,y+.150,z,0,i*PI/4))),STEEL); }); fuse(Array.from({length:8},(_,i)=>at(bx(.012,.07,.05),2.062,y+.08,z-.28+i*.08)),GAP); }
    add(bx(.64,.030,.66,.008),P1,1.70,y+.018,-.62); cloth(.46,.56,TEAM,1.70,y+.046,-.62,undefined,0,.003); bolts(row(-1.0,1.0,12,z=>[2.18,y+.020,z]).concat(row(-1.0,1.0,12,z=>[1.20,y+.020,z])).concat(row(-1.0,1.0,12,z=>[2.52,y+.020,z])),'y',STEEL,undefined,.011); }

  // =====================================================================
  // MID SECTION: spare wheel and air filter behind the cabin, ammunition boxes on the bed
  // =====================================================================
  add(bx(5.62,.10,.98),P2,-1.66,BED-.18,0); add(bx(2.28,.06,2.40,.008),P2,-.13,BED-.03,0); fuse(row(-1.1,.9,6,x=>at(bx(.08,.14,2.30),x,BED-.12,0)),P2);
  { const g=group(.80,BED+.62,-.52); g.rotation.y=HP; const o=group(0,0,0,g); o.rotation.x=HP; [[WH.casing,RUB],[WH.tread,TREAD],[WH.side,RUB],[WH.rimG,W],[WH.backG,W],[WH.boltG,STEEL],[WH.slotG,GAP]].forEach(([a,m])=>add(a,m,0,0,0,o)); [-.30,.30].forEach(k=>beam([1.02,BED,-.52+k],[1.02,BED+1.10,-.52+k*.5],.05,.05,STEEL)); rod([1.02,BED+.62,-.52],[.72,BED+.62,-.52],.05,STEEL,undefined,14); }
  { put(cy(.21,.21,.74,22),P1,.80,BED+.74,.80); put(cy(.23,.21,.07,22),P2,.80,BED+1.13,.80); put(cy(.09,.09,.42,16),P1,.80,BED+.20,.80); [.50,.98].forEach(y=>put(tor(.214,.010,6,24),STEEL,.80,BED+y,.80,undefined,HP)); put(cy(.065,.065,1.10,16),SOOT,.84,BED+.60,.32); put(cy(.075,.085,.10,16),SOOT,.84,BED+1.16,.32); fuse(row(.15,.85,8,y=>at(tor(.080,.006,5,16),.84,BED+y,.32,HP)),P1); }
  SIDES.forEach(sd=>{ const o=sd, z=sd*.745, X=-.38, L=1.66, H=.92, B=BED; // stowage for shells and charges
    add(bx(L,H,.94,.014),G,X,B+H/2,z); add(bx(L+.03,.040,.97,.010),GP,X,B+H+.015,z); fuse([-.55,0,.55].map(k=>at(bx(.05,.022,.92),X+k,B+H+.044,z)),P1); fuse([-.62,-.2,.2,.62].map(k=>at(cy(.020,.020,.12,10),X+k,B+H+.010,z-o*.485,0,0,HP)),STEEL);
    const S=group(X,B+H/2,sd*1.215); [[-.555,.20,.53,.46],[0,.20,.53,.46],[.555,.20,.53,.46],[-.415,-.255,.80,.36],[.415,-.255,.80,.36]].forEach(([x,y,w,h],i)=>{ add(bx(w,h,.010),GAP,x,y,o*.003,S); add(bx(w-.026,h-.026,.026,.005),i%2?GP:G,x,y,o*.015,S); fuse([-.28,.28].map(k=>at(bx(.034,.075,.018),x+k*w,y+h/2-.06,o*.034)),STEEL,S); fuse([at(bx(w*.76,.014,.010),x,y+.02,o*.030),at(bx(w*.76,.014,.010),x,y-h*.26,o*.030)],P1,S); grab([x-.07,y-.04,o*.028],[x+.07,y-.04,o*.028],[0,0,o*.03],STEEL,S); }); add(bx(L-.03,.040,.010),TEAM,0,-.045,o*.030,S); add(bx(L-.03,.050,.012),P1,0,-.045,o*.022,S);
    bolts(row(-.76,.76,9,k=>[X+k,B+H+.040,z+o*.44]),'y',STEEL,undefined,.012); { const R=group(X-L/2,B+H/2,z); add(bx(.026,.70,.74,.006),GP,-.012,0,0,R); bolts([-.31,.31].flatMap(y=>[-.32,0,.32].map(k=>[-.026,y,k])),'x',STEEL,R,.013); fuse([-.15,.15].map(y=>at(bx(.014,.018,.62),-.028,y,0)),P1,R); }
    if(sd>0) roll(X-.04,B+H+.125,z,1.25,.085,CANV,undefined,true); else { add(bx(.56,.15,.36,.03),CANV2,X+.42,B+H+.105,z); fuse([-.17,.17].map(k=>at(bx(.024,.16,.37),X+.42+k,B+H+.106,z)),CANV); add(bx(.60,.13,.30,.01),P2,X-.36,B+H+.095,z); fuse([-.18,.18].map(k=>at(bx(.03,.14,.31),X-.36+k,B+H+.096,z)),P1); } });
  // water cans and wheel chocks between the frame and the boxes, brake lines along the rails
  can(1.02,BED-.02,1.06,P2,undefined,HP); can(1.02,BED-.02,.88,P2,undefined,HP); [.72,1.18].forEach(z=>add(bx(.40,.03,.03),STEEL,1.0,BED+.16,z));
  SIDES.forEach(sd=>{ const q=group(-.38,1.13,sd*1.02); extrude([[-.16,-.10],[.16,-.10],[-.10,.12]],.16,P2,sd*.06,q,.006); add(bx(.05,.16,.10),STEEL,-.02,.12,0,q); cable([[2.2,1.02,sd*.49],[1.0,1.00,sd*.50],[-.6,1.02,sd*.49],[-2.0,1.16,sd*.49],[-3.9,1.05,sd*.49]],.014,RUB); [1.8,.9,-.7,-3.4].forEach(x=>add(bx(.03,.06,.04),STEEL,x,1.05,sd*.485)); });
  // folded barrel rest between the boxes
  { const x=.36, y=BED+.02; SIDES.forEach(s=>{ beam([x,y,s*.22],[x-.03,y+.98,s*.15],.07,.05,P1); rod([x-.42,y,s*.20],[x-.04,y+.60,s*.17],.020,STEEL); }); add(bx(.08,.06,.36,.01),P1,x-.03,y+.98,0); add(bx(.07,.05,.42),P1,x-.01,y+.45,0); [-.17,.17].forEach(s=>beam([x-.03,y+1.0,s],[x-.30,y+1.06,s*.95],.05,.04,STEEL)); }

  // =====================================================================
  // REAR BED: tread-plate platform, mudguards, folding side platforms, spade and rams
  // =====================================================================
  add(bx(3.18,.060,2.30,.010),P2,-2.86,BED-.03,0); fuse(row(-1.4,-4.3,24,x=>at(bx(.018,.010,2.20),x,BED+.004,0)),P1); fuse([-1.5,-2.1,-2.9,-3.6,-4.3].map(x=>at(bx(.10,.16,2.16),x,BED-.13,0)),P2);
  SIDES.forEach(sd=>{ const z=sd*1.02; add(bx(3.12,.030,.42,.006),P1,-2.14,BED-.075,z); put(bx(.34,.028,.42,.004),P1,-.46,BED-.17,z,undefined,0,0,-.62); put(bx(.022,.50,.40,.004),RUB,-3.66,.98,z,undefined,0,0,-.04); fuse([-3.64,-.66].map(x=>at(bx(.05,.05,.62),x,BED-.18,sd*.72)),STEEL); [-1.42,-2.84].forEach(x=>add(bx(.05,.20,.05),STEEL,x,BED-.16,sd*.90)); put(bx(.022,.46,.40,.004),RUB,-.62,.92,z,undefined,0,0,.04);
    // folded platform: hinged grating standing against the bed edge
    { const S=group(-2.56,BED+.17,sd*1.20); S.rotation.x=sd*.06; add(bx(2.10,.030,.028),P1,0,.15,0,S); add(bx(2.10,.030,.028),P1,0,-.15,0,S); fuse(row(-1.04,1.04,15,k=>at(bx(.018,.30,.020),k,0,0)).concat([-.07,.0,.07].map(y=>at(bx(2.08,.010,.014),0,y,0))),STEEL,S); fuse([-.8,0,.8].map(k=>at(cy(.024,.024,.16,10),k,-.165,0,0,0,HP)),STEEL,S); add(bx(1.9,.036,.010),TEAM,0,.15,sd*.018,S); }
    // tail lamps, steps, hooks
    { const x=-4.46; add(bx(.10,.22,.36,.012),P1,x,1.10,sd*.98); beam([x+.02,1.12,sd*.46],[x+.02,1.12,sd*.84],.06,.05,P1); add(bx(.06,.24,.05),P1,x+.02,1.30,sd*.98); [[-.11,TAIL],[0,M(0x5a3d20,{roughness:.4})],[.11,LAMP]].forEach(([k,m])=>put(cy(.042,.042,.02,16),m,x-.058,1.11,sd*.98+sd*k,undefined,0,0,HP)); fuse([-.055,.055].map(k=>at(bx(.010,.010,.35),x-.095,1.11+k,sd*.98)).concat([-.17,0,.17].map(k=>at(bx(.06,.13,.010),x-.075,1.11,sd*.98+k))),STEEL); }
    { const S=group(-4.12,.80,sd*1.10); add(bx(.44,.024,.18),STEEL,0,-.16,0,S); fuse(row(-.18,.18,6,k=>at(bx(.014,.014,.17),k,-.14,0)),STEEL,S); [-.20,.20].forEach(k=>rod([k,-.16,sd*.06],[k,.56,sd*.0],.016,STEEL,S)); }
    // spade arms and hydraulic rams
    beam([-4.18,1.02,sd*.60],[-4.78,.78,sd*.62],.17,.10,P1); put(cy(.075,.075,.20,16),STEEL,-4.18,1.02,sd*.60,undefined,HP); rod([-4.10,1.34,sd*.60],[-4.45,1.10,sd*.61],.060,P1,undefined,14); rod([-4.42,1.12,sd*.61],[-4.76,.89,sd*.62],.034,STEEL,undefined,12); });
  // blade: curved plate with stiffening ribs and toothed lower edge
  { const g=group(-4.80,.80,0); g.rotation.z=.16; extrude([[-.05,-.40],[.02,-.42],[.045,-.10],[.045,.26],[-.02,.36],[-.055,.34],[-.010,.20],[-.012,-.12]],2.16,G,0,g,.008); [-.98,-.62,-.22,.22,.62,.98].forEach(z=>extrude([[-.045,-.30],[-.10,-.18],[-.11,.18],[-.045,.30]],.030,P1,z,g,0)); fuse(row(-.95,.95,9,z=>at(bx(.05,.10,.12),-.03,-.43,z,0,0,.2)),STEEL,g); add(bx(.10,.05,2.0),P1,-.075,.0,0,g); }
  add(bx(.14,.20,1.10,.01),P2,-4.46,1.08,0);

  // =====================================================================
  // GUN MOUNT: turntable over the rear axles, side cheeks, layer's station, shell rammer
  // =====================================================================
  const TX=-2.80, TY=1.72, T=group(TX,BED,0); T.userData.part='T';
  put(cy(.92,.95,.05,44),P1,TX,BED+.018,0); bolts(Array.from({length:26},(_,i)=>[TX+Math.cos(i*PI/13)*.90,BED+.048,Math.sin(i*PI/13)*.90]),'y',STEEL,undefined,.014);
  put(cy(.80,.84,.09,40),P1,0,.075,0,T); put(cy(.70,.76,.10,36),P2,0,.16,0,T); bolts(Array.from({length:20},(_,i)=>[Math.cos(i*PI/10)*.77,.128,Math.sin(i*PI/10)*.77]),'y',STEEL,T,.013);
  SIDES.forEach(s=>{ extrude([[-.78,.12],[.72,.12],[.74,.34],[.40,1.10],[.30,1.72],[.18,1.90],[-.18,1.90],[-.34,1.70],[-.52,1.05],[-.80,.40]],.13,G,s*.50,T,.014); extrude([[-.52,.26],[.46,.26],[.24,1.00],[-.32,1.00]],.020,GP,s*.572,T,.004); fuse([at(bx(.90,.030,.05),-.02,.22,s*.585),at(cy(.020,.020,.76,8),.12,.62,s*.590,0,0,.42)],P1,T);
    put(cy(.17,.17,.07,24),P1,0,TY,s*.585,T,HP); put(cy(.115,.115,.05,20),STEEL,0,TY,s*.625,T,HP); bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.142,TY+Math.sin(i*PI/4)*.142,s*.622]),'z',STEEL,T,.013); bolts([[-.62,.30],[-.62,.48],[.56,.30],[.50,.48],[-.42,1.16],[.30,1.16]].map(([a,b])=>[a,b,s*.570]),'z',STEEL,T,.015);
    // balancing cylinders from the front of the mount up to the cradle
    rod([.62,.40,s*.34],[.98,1.02,s*.33],.075,P1,T,16); rod([.95,.97,s*.33],[1.24,1.47,s*.32],.042,STEEL,T,12); put(cy(.085,.085,.14,16),STEEL,.62,.40,s*.36,T,HP); });
  add(bx(.10,.72,.90,.010),P1,.42,.52,0,T); add(bx(.10,.90,.90,.010),P1,-.56,.62,0,T); add(bx(.80,.10,.90),P2,-.05,.28,0,T); fuse([.50,.80].map(y=>at(bx(.012,.05,.84),-.618,y,0)),P1,T);
  // layer's station on the left: seat platform, control desk with screen, direct sight
  { const z=-.86; add(bx(.80,.030,.40,.004),STEEL,-.25,.17,z+.03,T); fuse(row(-.60,.10,8,x=>at(bx(.014,.014,.38),x,.19,z+.03)),P1,T); add(bx(.34,.44,.30,.016),GP,-.02,1.12,-.76,T); put(bx(.012,.18,.22),GLASS,-.196,1.18,-.76,T); add(bx(.10,.30,.10),P1,-.02,.86,-.68,T); fuse([1.00,1.05].map(y=>at(bx(.014,.022,.18),-.194,y,-.76)),STEEL,T); add(bx(.22,.26,.20,.014),G,.12,1.62,-.76,T); add(bx(.012,.12,.12),GLASS,.234,1.65,-.76,T); add(bx(.24,.012,.22),P1,.13,1.756,-.76,T); add(bx(.12,.08,.10),STEEL,.10,1.50,-.66,T); cable([[-.10,.92,-.72],[-.30,.60,-.70],[-.34,.34,-.62],[-.20,.24,-.50]],.014,RUB,T,16);
    [-.62,.12].forEach(x=>rod([x,.18,z-.17],[x,.96,z-.17],.014,STEEL,T)); rod([-.62,.96,z-.17],[.12,.96,z-.17],.014,STEEL,T); rod([-.62,.58,z-.17],[.12,.58,z-.17],.012,STEEL,T); add(bx(.26,.05,.28,.012),DARK,-.48,.62,-.82,T); put(cy(.025,.025,.42,10),STEEL,-.48,.40,-.82,T); }
  // shell rammer and power pack on the right
  { const z=.86; add(bx(.62,.46,.36,.018),G,-.16,.46,.80,T); add(bx(.012,.34,.28),GAP,-.476,.46,.80,T); fuse(row(.34,.58,6,y=>at(bx(.030,.012,.27),-.484,y,.80,0,0,.5)),P1,T); add(bx(.50,.34,.016,.004),GP,-.16,.46,.985,T); bolts([-.20,.20].flatMap(a=>[-.12,.12].map(b=>[-.16+a,.46+b,.996])),'z',STEEL,T,.012); add(bx(.70,.030,.44),STEEL,-.16,.19,.80,T); 
    beam([-.30,.92,.74],[-.98,1.36,.66],.12,.10,P1,T); put(cy(.09,.09,.16,16),STEEL,-.30,.90,.74,T,HP); add(bx(.12,.30,.12),P1,-.30,.78,.74,T); put(cy(.07,.07,.16,16),STEEL,-.98,1.36,.64,T,HP); extrude([[-1.62,1.30],[-.72,1.30],[-.72,1.31],[-1.62,1.31]],.22,STEEL,.62,T,.004); SIDES.forEach(k=>add(bx(.90,.09,.020),P1,-1.17,1.38,.62+k*.12,T)); cable([[-.30,.66,.94],[-.52,.90,.90],[-.70,1.16,.78],[-.96,1.32,.76]],.014,RUB,T,16); cable([[-.22,.68,.90],[-.44,.96,.86],[-.66,1.20,.74],[-.92,1.38,.74]],.012,RUB,T,16); }
  SIDES.forEach(s=>whip(-.62,1.06,s*.42,1.9,T));

  // ---------- 155 mm L/52: cradle, recoil cylinders, long tapered tube, two-baffle brake ----------
  const GN=group(0,TY,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), GS=paint(0x525c3a,{flatShading:false}), GS2=paint(0x4c5536,{flatShading:false});
  extrude([[-.86,-.23],[1.50,-.23],[1.92,-.17],[1.92,-.08],[-.86,-.08]],.46,G,0,GN,.014); SIDES.forEach(s=>{ extrude([[-.86,-.21],[1.34,-.21],[1.62,-.05],[1.62,.07],[-.70,.10],[-.86,.0]],.060,G,s*.225,GN,.010); bolts(row(-.70,1.40,9,x=>[x,-.12,s*.260]),'z',STEEL,GN,.014); fuse([-.4,.2,.8,1.3].map(x=>at(bx(.05,.24,.03),x,-.06,s*.262)),P1,GN); put(cy(.12,.12,.12,20),STEEL,0,0,s*.30,GN,HP);
    tube(-.72,1.62,.070,.070,GS2,18,.215,s*.115); tube(1.60,1.70,.055,.055,STEEL,16,.215,s*.115); [-.60,.20,1.0,1.52].forEach(x=>tube(x-.020,x+.020,.078,.078,STEEL,18,.215,s*.115)); });
  [-.55,.30,1.45].forEach(x=>add(bx(.07,.20,.42,.010),P1,x,.16,0,GN)); tube(-.88,1.76,.185,.180,GS,24); tube(1.74,1.86,.200,.200,STEEL,24);
  tube(1.86,3.10,.168,.156,GS,24); tube(3.10,5.00,.152,.136,GS,24); tube(5.00,7.22,.134,.116,GS,24); [2.30,3.10,4.05,5.00,6.05].forEach(x=>{ const r=.174-.0100*(x-1.86); tube(x-.022,x+.022,r,r,STEEL,24); }); fuse([at(bx(4.2,.006,.012),4.10,.150,0,0,0,-.0088)],GAP,GN);
  { const X=7.20; tube(X-.06,X+.06,.124,.136,STEEL,24); tube(X+.04,X+.70,.090,.090,GAP,20); [[X+.04,X+.15,.165],[X+.34,X+.44,.172],[X+.62,X+.74,.165]].forEach(([a,b,r])=>tube(a,b,r,r*.97,STEEL,24)); SIDES.forEach(k=>{ put(bx(.62,.060,.21,.010),STEEL,X+.38,k*.125,0,GN); [X+.25,X+.53].forEach(x=>put(bx(.022,.22,.15),STEEL,x,0,k*.125,GN,0,-k*.6)); }); tube(X+.735,X+.750,.080,.080,GAP,20); }
  // breech ring, wedge, loading tray, firing lead, muzzle-velocity radar above the cradle
  add(bx(.44,.46,.48,.020),G,-1.04,0,0,GN); add(bx(.20,.52,.30,.012),STEEL,-1.08,.0,0,GN); put(cy(.10,.10,.03,22),GAP,-1.268,0,0,GN,0,0,HP); add(bx(.10,.12,.10,.01),STEEL,-1.0,.27,.12,GN); rod([-1.02,.20,-.27],[-1.02,-.18,-.30],.020,STEEL,GN); bolts([-.17,.17].flatMap(y=>[-.18,.18].map(z=>[-1.264,y,z])),'x',STEEL,GN,.018); add(bx(.62,.025,.26,.004),STEEL,-1.50,-.20,0,GN); SIDES.forEach(k=>add(bx(.62,.07,.018),P1,-1.50,-.175,k*.13,GN)); fuse([-1.24,-1.72].map(x=>at(bx(.03,.05,.27),x,-.215,0)),P1,GN);
  { add(bx(.30,.15,.24,.014),GP,1.10,.36,0,GN); add(bx(.012,.11,.19),DARK,1.254,.365,0,GN); add(bx(.32,.012,.26),P1,1.10,.441,0,GN); add(bx(.16,.10,.16),STEEL,1.08,.27,0,GN); cable([[.95,.36,.06],[.60,.30,.03],[.10,.29,.0],[-.40,.30,.03],[-.62,.24,.10]],.012,RUB,GN,20); }
  wrapCamo(HW,YR+.3,4.8,5.5,2.6);
}});
