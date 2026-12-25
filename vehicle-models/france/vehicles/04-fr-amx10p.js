// AMX-10P: tracked amphibious infantry fighting vehicle, boat bow with folded trim vane, two-man turret with 20 mm gun and two Milan missiles.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-amx10p', nation:'France', name:'AMX-10P', role:'Tracked infantry fighting vehicle, 20 mm gun and Milan missiles', build(K){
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

  // ---------- running gear ----------
  // sprocket at the front (sp), idler at the back (id). cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...c.sp), spr = C(...c.id);
    const tangent = (a,b) => { const L=Math.hypot(b.x-a.x,b.y-a.y), th=Math.atan2(b.y-a.y,b.x-a.x)+Math.asin((a.r-b.r)/L); return th-HP; };
    const pts = [], on = (k,a) => pts.push([k.x+k.r*Math.cos(a), k.y+k.r*Math.sin(a)]);
    const arc = (k,a0,a1) => { while(a1<a0) a1+=PI*2; for(let i=0;i<=16;i++) on(k,a0+(a1-a0)*i/16); };
    const n0=tangent(rear,front), n1=tangent(front,idl), n3=tangent(spr,rear);
    arc(front,n0,n1); arc(idl,n1,HP);
    const top = [[idl.x,idl.y+idl.r], ...c.rr.map(x=>[x,c.ry+OFF]), [spr.x,spr.y+spr.r]];
    for(let i=0;i<top.length-1;i++) for(let k=1;k<=12;k++){ const t=k/12, L=top[i][0]-top[i+1][0]; pts.push([top[i][0]+(top[i+1][0]-top[i][0])*t, top[i][1]+(top[i+1][1]-top[i][1])*t - c.sag*L*4*t*(1-t)]); }
    arc(spr,HP,n3); arc(rear,n3,n0+PI*2); pts.push(pts[0]);
    const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const total=len[len.length-1], n=Math.round(total/c.pitch), step=total/n;
    const posAt = s => { s=((s%total)+total)%total; let i=1; while(i<len.length-1 && len[i]<s) i++; const t=(s-len[i-1])/Math.max(1e-6,len[i]-len[i-1]); return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t, pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t]; };
    // one link: shoe body, twin ribs, end connectors, guide horn. -y is the ground side
    const w=c.tw, p=step;
    const linkG = fuse([ at(bx(p*.8,.03,w*.86),0,-.004,0), at(bx(p*.2,.03,w*.8),-p*.22,-.022,0), at(bx(p*.2,.03,w*.8),p*.2,-.022,0),
      at(cy(.017,.017,w*.97,8),-p*.46,.0,0,HP), at(bx(p*.5,.04,.045),p*.46,0,w*.46), at(bx(p*.5,.04,.045),p*.46,0,-w*.46),
      at(bx(p*.35,.075,.028),0,.045,.0), at(bx(p*.5,.022,.10),0,.018,w*.27), at(bx(p*.5,.022,.10),0,.018,-w*.27) ]);
    const padG = c.pads && fuse([ at(bx(p*.62,.02,w*.34),0,-.036,w*.21), at(bx(p*.62,.02,w*.34),0,-.036,-w*.21) ]);
    // wheel pieces (lathe axis +y = outboard)
    const R=c.wr, tw=.14, o=.10;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe([[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*.105, tw/2+.0, Math.sin(a)*.105); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]],18);
    const teeth=c.teeth||14, gs=new THREE.Shape(), r0=c.sp[2];
    for(let i=0;i<teeth;i++){ const a=i/teeth*PI*2, s=PI/teeth; [[-.62,r0-.035],[-.3,r0+.05],[.3,r0+.05],[.62,r0-.035]].forEach(([k,r],j)=>{ const q=a+k*s; (i||j)?gs.lineTo(Math.cos(q)*r,Math.sin(q)*r):gs.moveTo(Math.cos(q)*r,Math.sin(q)*r); }); }
    for(let i=0;i<7;i++){ const a=i/7*PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r0*.66,Math.sin(a)*r0*.66,.036,0,PI*2,true); gs.holes.push(h); }
    const gearG = new THREE.ExtrudeGeometry(gs,{depth:.035,bevelEnabled:false,curveSegments:8}); gearG.translate(0,0,-.0175);
    const sHubG = lathe([[r0*.86,-.02],[r0*.8,.0],[.17,.03],[.15,.075],[.11,.095],[.105,.115],[0,.12]],20);
    const ir=c.id[2], idG = lathe([[ir-.03,-.045],[ir,-.045],[ir,.045],[ir-.03,.045],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    SIDES.forEach(sd => {
      const z=sd*c.tz, face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,RUB,x,wy,z+sd*o,undefined,face); put(tyreG,RUB,x,wy,z-sd*o,undefined,face);
        put(discG,c.wm,x,wy,z+sd*o,undefined,face); put(backG,c.wm,x,wy,z-sd*o,undefined,face); put(discG,c.wm,x,wy,z-sd*o,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*o,undefined,face); put(hubG,c.wm,x,wy,z+sd*(o+.075),undefined,face); put(boltG,STEEL,x,wy,z+sd*o,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.20,undefined,HP);
        beam([x,wy,z-sd*.26],[x+.27,wy+.16,z-sd*.26],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.27,undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.23],[x+.33,wy+.42,z-sd*.23],.035,STEEL,undefined,10);  // damper
      });
      [-.12,.12].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.22,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.13,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.24,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.10,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.10,undefined,k*HP); });
      put(cy(.055,.055,.50,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.26],[c.id[0]+.3,c.id[1]+.06,z-sd*.26],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
    });
  }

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
  // HULL: narrow tub between the tracks, boat bow, full-width upper box over the tracks
  // =====================================================================
  const YS=1.10, YL=1.44, YR=1.88, HW=1.35, RW=1.21, XT=-2.76, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN), XN=2.80, YN=1.24, XG=1.36;
  const sZ=y=>y<YL?HW:HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const tap=x=>1-.09*Math.pow(Math.max(0,(x-2.1)/.70),1.2), yG=x=>YR-(x-XG)*(YR-YN)/(XN-XG), GA=Math.atan2(YR-YN,XN-XG), glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-GA; return g; };
  // tub with the raked lower bow
  extrude([[XT,.96],[-2.42,.46],[1.62,.46],[2.62,1.02],[2.74,1.16],[XT,1.16]],1.80,G,0,undefined,.012);
  { const S=x=>{ const y=Math.min(YR,yG(x)), t=tap(x), w=sZ(y)*t, b=Math.min(YL,y-.03); return [x,[[YS,-HW*t],[b,-Math.max(w,sZ(b)*t)],[y-.02,-w],[y,-w+.03],[y,w-.03],[y-.02,w],[b,Math.max(w,sZ(b)*t)],[YS,HW*t]]]; }; skin([XG,1.7,2.1,2.4,2.62,XN-.02].map(S),G); }
  frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT,HW],[XG+.01,HW]]),YS,YL+.004,G); frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT+.07,RW],[XG+.01,RW]]),YL,YR,G);
  SIDES.forEach(sd=>{ beam([XT,YL,sd*HW],[2.30,YL,sd*HW],.016,.016,P1); beam([XT+.07,YR,sd*RW],[XG,YR,sd*RW],.016,.016,P1); beam([XT,YL,sd*HW],[XT+.07,YR,sd*RW],.016,.016,P1); beam([XG,YR,sd*RW],[2.34,yG(2.34),sd*sZ(yG(2.34))*tap(2.34)],.016,.016,P1);
    // track guard lip with its brackets, curved front mudguard, rubber flaps
    add(bx(5.10,.022,.05),P1,-.20,YS+.006,sd*(HW+.010)); fuse(row(-2.6,2.1,9,x=>at(bx(.02,.10,.42),x,YS-.03,sd*1.13)),P1);
    add(bx(.035,.045,.42),P1,2.79,1.125,sd*1.02); put(bx(.018,.30,.42,.003),RUB,2.80,.965,sd*1.02,undefined,0,0,.06); bolts(row(.86,1.18,5,z=>[2.812,1.125,sd*z]),'x',STEEL); put(bx(.018,.34,.44,.003),RUB,XT-.02,.94,sd*1.12); bolts(row(.95,1.29,4,z=>[XT-.032,1.06,sd*z]),'x',STEEL); });
  fuse([at(bx(.016,.014,2.40),XG,YR+.001,0),at(bx(.016,.016,2.30),XN-.02,YN,0)],P1);
  // lower bow: bolted wear plate, tow eyes, shackles, cable
  { const g=group(2.14,.752,0), a=Math.atan2(.56,1.0); g.rotation.z=a-HP; put(bx(.030,.96,1.50,.008),P1,.012,0,0,g); fuse([-.62,-.21,.21,.62].map(z=>at(bx(.03,.84,.04),.032,0,z)),P1,g); bolts([-.42,0,.42].flatMap(y=>row(-.70,.70,6,z=>[.032,y,z])),'x',STEEL,g); }
  SIDES.forEach(sd=>{ [-.028,.028].forEach(k=>add(bx(.18,.14,.022,.004),STEEL,2.72,1.06,sd*.62+k)); put(tor(.054,.016,8,18,PI*1.35),STEEL,2.795,1.02,sd*.62,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,2.78,1.07,sd*.62,undefined,HP); });

  // ---------- glacis: folded trim vane, engine cover on the right, driver on the left ----------
  { const A=glac(2.28); add(bx(.84,.012,2.06),GAP,-.02,.020,0,A); add(bx(.82,.028,2.04,.006),G,-.02,.040,0,A); fuse([-.86,-.43,0,.43,.86].map(z=>at(bx(.76,.026,.034),-.02,.064,z)).concat([-.36,.0,.36].map(x=>at(bx(.030,.018,1.96),x-.02,.060,0))),P1,A);
    fuse([-.90,-.45,0,.45,.90].map(z=>at(cy(.022,.022,.14,10),.415,.030,z,HP)),STEEL,A); [-.80,.80].forEach(z=>{ rod([-.40,.075,z],[.30,.075,z*.94],.013,STEEL,A); put(cy(.028,.028,.05,12),STEEL,-.40,.06,z,A); }); bolts([-.36,.32].flatMap(x=>row(-.96,.96,9,z=>[x,.056,z])),'y',STEEL,A,.011); [-.2,.2].forEach(z=>grab([-.41,.05,z-.06],[-.41,.05,z+.06],[0,.04,0],STEEL,A));
    const B=glac(1.60,0); add(bx(.44,.010,1.10),GAP,-.02,.002,.55,B); add(bx(.42,.028,1.08,.008),GP,-.02,.014,.55,B); grille(-.03,.026,.50,.30,.80,7,P1,B); bolts(row(-.48,.48,8,z=>[.17,.028,.55+z]),'y',STEEL,B,.012);
    const h=group(1.24,YR,-.60); put(cy(.35,.39,.10,30),G,0,.03,0,h); hatch(0,.065,0,.26,GP,h,PI*.5); [-.62,0,.62].forEach(a=>{ const q=group(Math.cos(a)*.40,-.01,Math.sin(a)*.42,h); q.rotation.y=-a; add(bx(.13,.15,.20,.012),P1,0,.06,0,q); add(bx(.012,.068,.155),GLASS,.068,.085,0,q); add(bx(.17,.012,.22),P1,.012,.140,0,q); }); }
  // lamps on the bow corners, mirrors
  SIDES.forEach(sd=>{ light(2.56,yG(2.56)+.20,sd*1.02,sd,P1,undefined,sd<0); add(bx(.09,.06,.10,.01),P1,2.58,yG(2.58)+.035,sd*.82); add(bx(.012,.035,.07),LAMP,2.63,yG(2.58)+.04,sd*.82); add(bx(.08,.05,.09,.01),P1,2.60,yG(2.60)+.03,sd*1.17); add(bx(.012,.03,.06),TAIL,2.644,yG(2.60)+.032,sd*1.17);
    const mx=1.95, my=yG(1.95); rod([mx,my-.02,sd*1.08],[mx+.02,my+.36,sd*1.17],.011,STEEL,undefined,8); put(bx(.045,.17,.13,.010),DARK,mx+.03,my+.42,sd*1.18,undefined,0,sd*.2); put(bx(.008,.13,.10),GLASS,mx+.004,my+.42,sd*1.177,undefined,0,sd*.2); });

  // =====================================================================
  // SIDES: bolted belt, lockers, exhaust, tools, spare track, firing ports
  // =====================================================================
  const uH=(YR-YL)/Math.cos(SA), yU=(YL+YR)/2;
  SIDES.forEach(sd=>{ const o=sd;
    { const S=low(0,(YS+YL)/2,sd); [[1.72,.86],[.82,.90],[-.10,.90],[-1.02,.90],[-1.98,.98]].forEach(([x,w],i)=>{ add(bx(w+.014,.30,.010),GAP,x,.0,o*.003,S); add(bx(w-.008,.285,.026,.006),i%2?GP:G,x,0,o*.014,S); bolts([-w/2+.06,-w/6,w/6,w/2-.06].flatMap(a=>[-.10,.105].map(b=>[x+a,b,o*.029])),'z',STEEL,S,.013); add(bx(w-.02,.040,.010),TEAM,x,.030,o*.028,S); }); }
    if(sd>0){ // exhaust box and louvre beside the engine
      const S=side(1.02,yU,sd); add(bx(.70,.32,.060,.010),P1,0,0,o*.026,S); add(bx(.60,.23,.012),GAP,0,0,o*.056,S); fuse(Array.from({length:12},(_,i)=>at(bx(.024,.22,.022),-.275+i*.050,0,o*.064,0,o*.5)),P1,S); bolts([-.32,0,.32].flatMap(a=>[-.135,.135].map(b=>[a,b,o*.058])),'z',STEEL,S,.011);
      const E=group(0,0,-o*.062,side(.38,yU,sd)); put(cy(.075,.075,.44,18),SOOT,0,.02,o*.080,E,0,0,HP); put(cy(.045,.045,.14,14),SOOT,-.28,.02,o*.080,E,0,0,HP); put(cy(.036,.036,.012,14),GAP,-.353,.02,o*.080,E,0,0,HP); add(bx(.42,.19,.014),P1,0,.02,o*.165,E); add(bx(.42,.014,.16),P1,0,.118,o*.085,E); [-.19,.19].forEach(k=>add(bx(.024,.19,.16),P1,k,.02,o*.085,E)); fuse(Array.from({length:9},(_,i)=>at(bx(.022,.12,.006),-.168+i*.042,.02,o*.173)),GAP,E); }
    else { const S=group(0,0,-o*.050,side(.80,yU,sd)); add(bx(.80,.28,.16,.014),GP,0,-.02,o*.075,S); add(bx(.82,.030,.175,.008),P1,0,.12,o*.077,S); fuse([-.26,.26].map(k=>at(bx(.034,.08,.016),k,.07,o*.160)),STEEL,S); fuse([-.09,.0].map(y=>at(bx(.68,.014,.010),0,y,o*.157)),P1,S); }
    // troop compartment: firing ports with vision blocks above
    [-1.02,-1.92].forEach(x=>{ const S=side(x,yU,sd); add(bx(.74,.32,.020,.006),G,0,0,o*.010,S); bolts([-.33,0,.33].flatMap(a=>[-.13,.13].map(b=>[a,b,o*.022])),'z',STEEL,S,.012); [-.18,.18].forEach(k=>{ put(cy(.055,.062,.04,18),P1,k,-.03,o*.030,S,HP); put(cy(.026,.026,.05,12),DARK,k,-.03,o*.036,S,HP); add(bx(.10,.05,.03,.006),P1,k,.095,o*.030,S); add(bx(.075,.026,.010),GLASS,k,.095,o*.046,S); }); });
    { const S=side(-.44,yU,sd); if(sd>0) fuse([0,1,2].map(i=>at(bx(.12,.26,.05,.0),-.14+i*.14,0,o*.030)).concat([-.09,.09].map(y=>at(bx(.42,.03,.02),0,y,o*.06))),LINK,S); else { add(bx(.30,.22,.05,.01),P2,0,0,o*.03,S); fuse([-.06,.06].map(k=>at(bx(.02,.23,.055),k,0,o*.031)),CANV,S); } }
    [1.2,-.62,-2.6].forEach(x=>put(tor(.038,.013,6,14),STEEL,x,YR+.032,sd*1.12,undefined,0,HP));
    rod([-.72,YR+.09,sd*1.12],[-2.50,YR+.09,sd*1.12],.012,STEEL,undefined,8); fuse([-.72,-1.31,-1.90,-2.50].map(x=>rodAt(V(x,YR-.01,sd*1.12),V(x,YR+.09,sd*1.12),.011,8)),STEEL);
  });
  { const z=-1.05, y=YR+.02; towCable([[.92,y,-.98],[.60,y,z-.02],[-.0,y,z-.05],[-.50,y,z-.02],[-.62,y,-.92]]); [.5,0,-.4].forEach(x=>add(bx(.03,.045,.06),STEEL,x,YR+.012,z-.04)); }
  { const g=group(.42,YR+.03,1.08); rod([-.46,0,0],[.36,0,0],.016,WOOD,g); add(bx(.24,.012,.17,.003),STEEL,.46,0,0,g); rod([-.46,0,-.08],[.36,0,-.08],.012,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.05,.15),STEEL,k,-.005,-.03,g)); }

  // =====================================================================
  // ROOF: troop hatches with periscopes, lashed kit
  // =====================================================================
  SIDES.forEach(s=>{ const x=-1.70,z=s*.40; add(bx(1.06,.034,.72,.010),P1,x,YR+.010,z); add(bx(1.00,.038,.66,.012),GP,x,YR+.040,z); fuse([-.30,0,.30].map(k=>at(bx(.034,.016,.56),x+k,YR+.064,z)),P1); fuse([-.34,.34].map(k=>at(cy(.022,.022,.14,10),x+k,YR+.044,z+s*.36,0,0,HP)),STEEL); grab([x-.09,YR+.056,z-s*.24],[x+.09,YR+.056,z-s*.24],[0,.04,0],STEEL); if(s<0) cloth(.38,.42,TEAM,x+.02,YR+.074,z,undefined,0,.003); [-.35,.35].forEach(k=>scope(x+k,YR-.005,s*.94,s*HP,P1,undefined,.15)); });
  [-.30,.30].forEach(z=>scope(-2.42,YR-.005,z,PI,P1,undefined,.16)); roll(-2.58,YR+.075,0,1.35,.075,CANV); put(lathe([[.09,0],[.09,.035],[.06,.055],[0,.064]],18),P1,.98,YR-.002,.10); panel(.92,YR-.002,.62,.34,.60,GP);
  bolts(row(-2.55,1.25,18,x=>[x,YR+.004,1.18]).concat(row(-2.55,1.25,18,x=>[x,YR+.004,-1.18])),'y',STEEL,undefined,.011); whip(-2.36,YR-.01,.98,1.7);

  // =====================================================================
  // TAIL: ramp with two doors, water-jet outlets low on each side, lamps, cans
  // =====================================================================
  { const x=XT, H=1.14, U=group(x-.0,1.32,0); add(bx(.014,H,1.60),GAP,-.004,-.03,0,U); add(bx(.055,H-.03,1.57,.010),G,-.026,-.03,0,U); bolts(row(-.5,.45,6,y=>[-.056,y,.75]).concat(row(-.5,.45,6,y=>[-.056,y,-.75])),'x',STEEL,U,.012);
    SIDES.forEach(s=>{ const z=s*.36; add(bx(.012,.90,.62),GAP,-.056,-.02,z,U); add(bx(.030,.875,.595,.008),GP,-.066,-.02,z,U); put(cy(.062,.070,.04,18),P1,-.095,.18,z,U,0,0,HP); put(cy(.028,.028,.05,12),DARK,-.105,.18,z,U,0,0,HP); add(bx(.03,.055,.15,.006),P1,-.094,.33,z,U); add(bx(.012,.030,.12),GLASS,-.111,.33,z,U); fuse([-.32,.28].map(y=>at(cy(.022,.022,.13,10),-.084,y,s*.675)),STEEL,U); add(bx(.022,.06,.15),DARK,-.09,-.08,s*.14,U); grab([-.09,-.08,s*.10],[-.09,-.08,s*.20],[-.03,0,0],STEEL,U); fuse([-.36,-.22].map(y=>at(bx(.014,.020,.50),-.085,y,z)),P1,U);
      // water jet: duct mouth with a hinged deflector, set in the sponson end
      const jz=s*1.09; add(bx(.14,.30,.44,.012),P1,x-.05,1.25,jz); put(lathe([[.105,-.06],[.140,-.06],[.140,.05],[.125,.06],[.108,.055],[.105,-.06]],24),STEEL,x-.14,1.25,jz,undefined,0,0,HP); put(cy(.106,.106,.02,22),GAP,x-.13,1.25,jz,undefined,0,0,HP); fuse([-.05,.0,.05].map(k=>at(bx(.012,.20,.010),x-.170,1.25,jz+k)),STEEL); put(bx(.18,.016,.32,.004),GP,x-.17,1.425,jz,undefined,0,0,-.35); fuse([-.11,.11].map(k=>at(cy(.018,.018,.05,10),x-.095,1.42,jz+k,HP)),STEEL); bolts([[1.13,-.18],[1.13,.18],[1.37,-.18],[1.37,.18]].map(([y,k])=>[x-.128,y,jz+k]),'x',STEEL,undefined,.012);
      add(bx(.07,.24,.16,.010),P1,x-.02,1.64,s*1.12); [[.065,TAIL],[-.005,M(0x5a3d20,{roughness:.4})],[-.07,LAMP]].forEach(([y,m])=>put(cy(.032,.032,.02,14),m,x-.062,1.64+y,s*1.12,undefined,0,0,HP)); fuse([-.07,.07].map(k=>at(bx(.05,.24,.010),x-.075,1.64,s*1.12+k)).concat([-.11,.11].map(y=>at(bx(.010,.010,.15),x-.097,1.64+y,s*1.12))),STEEL);
      rod([x-.06,.92,s*.84],[x+.01,1.70,s*.86],.022,STEEL,undefined,10); hook(x+.02,.80,s*.66,-1,P1); fuse([-.60,.60].map(z=>at(cy(.034,.034,.20,12),x-.03,.74,z,HP)),STEEL); });
    put(cy(.05,.06,.12,14),STEEL,x+.10,.62,0,undefined,0,0,HP); put(tor(.05,.018,8,14),STEEL,x+.01,.62,0,undefined,HP); }

  // =====================================================================
  // RUNNING GEAR: five wheels a side, sprocket in front, three return rollers
  // =====================================================================
  runningGear({tz:1.150,tw:.40,pitch:.135,wr:.31,wx:[1.52,.78,.04,-.70,-1.44],sp:[2.26,.80,.235],id:[-2.20,.72,.23],rr:[1.15,.02,-1.10],ry:1.00,rin:.06,sag:.02,wm:W,bolts:8,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // TURRET: two-man, low and faceted, 20 mm gun, a Milan tube on each shoulder
  // =====================================================================
  const TX=-.12, T=group(TX,YR,0), RF=.50; T.userData.part='T';
  put(cy(.95,.97,.045,42),P1,TX,YR+.012,0); bolts(Array.from({length:24},(_,i)=>[TX+Math.cos(i*PI/12)*.935,YR+.040,Math.sin(i*PI/12)*.935]),'y',STEEL,undefined,.012); put(cy(.86,.86,.06,40),GAP,0,.045,0,T);
  const P0=[[-.92,.40],[-.52,.80],[.40,.80],[.94,.40]], PM=[[-.98,.43],[-.55,.86],[.43,.86],[1.02,.43]], PT=[[-.76,.34],[-.42,.64],[.20,.62],[.46,.32]];
  frustum(ring(P0),ring(PM),.06,.16,G,T); frustum(ring(PM),ring(PT),.16,RF,G,T);
  SIDES.forEach(sd=>{ PM.slice(0,-1).forEach((p,i)=>{ const q=PM[i+1], u=PT[i], v=PT[i+1]; beam([p[0],.162,sd*p[1]],[q[0],.162,sd*q[1]],.013,.013,P1,T); beam([u[0],RF,sd*u[1]],[v[0],RF,sd*v[1]],.013,.013,P1,T); if(i) beam([p[0],.162,sd*p[1]],[u[0],RF,sd*u[1]],.013,.013,P1,T); });
    // applique plate on flank and cheek
    const mix=(p,q,t)=>[p[0]+(q[0]-p[0])*t,p[1]+(q[1]-p[1])*t]; [[1,2,.06,.94],[2,3,.08,.92]].forEach(([i,j,s,e])=>{ const dx=PM[j][0]-PM[i][0], dz=PM[j][1]-PM[i][1], l=Math.hypot(dx,dz), n=[-dz/l,dx/l], f=(p,k)=>[p[0]+n[0]*k,(p[1]+n[1]*k)*sd], a=mix(PM[i],PM[j],s), b=mix(PM[i],PM[j],e), a2=mix(a,mix(PT[i],PT[j],s),.84), b2=mix(b,mix(PT[i],PT[j],e),.84), a1=mix(a,mix(PT[i],PT[j],s),.62), b1=mix(b,mix(PT[i],PT[j],e),.62), k=.035;
      slab([f(a,-.03),f(a,k),f(b,k),f(b,-.03)],[f(a2,-.03),f(a1,k),f(b1,k),f(b2,-.03)],.185,.445,GP,T); bolts([[.08,.16],[.5,.16],[.92,.16],[.08,.84],[.5,.84],[.92,.84]].map(([t,h])=>{ const c=f(mix(mix(a,b,t),mix(a1,b1,t),h),k); return [c[0],.185+.26*h+.004,c[1]]; }),'y',STEEL,T,.014); });
    smoke(-.72,.28,sd*.76,sd*2.0,2,1,P1,T,.042); put(tor(.034,.011,6,14),STEEL,.18,RF+.028,sd*.50,T);
    // Milan: launch tube with flared ends on a bracket, guidance box inboard
    { const g=group(-.06,.60,sd*.80,T); g.rotation.z=.05; put(lathe([[.060,-.62],[.088,-.62],[.090,-.56],[.070,-.50],[.064,-.46],[.064,.46],[.070,.49],[.082,.53],[.082,.62],[.066,.62]],22),CANV2,0,.10,0,g,0,0,-HP); put(cy(.076,.076,.012,20),SOOT,.615,.10,0,g,0,0,HP); put(cy(.080,.080,.012,20),SOOT,-.612,.10,0,g,0,0,HP); fuse([-.36,-.02,.32].map(x=>at(tor(.066,.009,6,18),x,.10,0,0,HP)),STEEL,g); fuse([at(bx(.70,.018,.05),-.02,.022,0),at(bx(.05,.05,.12),-.30,.035,0),at(bx(.05,.05,.12),.24,.035,0),at(bx(.05,.16,.06),-.06,-.06,-sd*.02)],P1,g);
      put(cy(.045,.055,.16,16),P1,-.06,-.08,-sd*.03,g); add(bx(.30,.15,.13,.012),GP,.02,.12,-sd*.155,g); put(cy(.040,.040,.02,16),GLASS,.175,.135,-sd*.155,g,0,0,HP); add(bx(.32,.012,.15),P1,.02,.200,-sd*.155,g); add(bx(.10,.04,.12),STEEL,.02,.05,-sd*.09,g); } });
  // ---------- 20 mm gun in a boxed cradle ----------
  const GN=group(.80,.31,0,T); GN.userData.part='GN'; const tube=tubeIn(GN);
  frustum([[-.12,-.20],[.26,-.14],[.26,.14],[-.12,.20]],[[-.12,-.17],[.16,-.12],[.16,.12],[-.12,.17]],-.12,.15,G,GN); add(bx(.34,.14,.16,.012),P1,.36,.0,0,GN); fuse([.24,.36,.48].map(x=>at(bx(.024,.155,.175),x,0,0)),P2,GN);
  tube(.52,.62,.052,.042,STEEL); tube(.62,1.02,.034,.031,STEEL,16); tube(1.02,1.74,.024,.021,STEEL,14); [1.02,1.38].forEach(x=>tube(x-.014,x+.014,.033,.033,P2,14)); tube(1.72,1.92,.035,.038,DARK,14); fuse([0,1,2].map(i=>at(bx(.026,.044,.084),1.765+i*.050,0,0)),GAP,GN); tube(1.915,1.926,.017,.017,GAP,12); tube(.22,.40,.022,.022,STEEL,12,.02,.125); tube(.40,.72,.011,.010,STEEL,10,.02,.125);
  // ---------- roof: two hatches, sights, lamp, rack ----------
  hatch(-.32,RF-.01,.33,.22,GP,T,PI); [-.75,-.05,.65].forEach(a=>scope(-.32+Math.cos(a)*.32,RF,.33+Math.sin(a)*.32,a,P1,T,.13)); hatch(-.32,RF-.01,-.33,.22,GP,T,PI); [-.65,.05,.75].forEach(a=>scope(-.32+Math.cos(a)*.32,RF,-.33+Math.sin(a)*.32,a,P1,T,.13));
  { const g=group(.24,RF-.06,-.22,T); add(bx(.30,.26,.26,.016),GP,0,.12,0,g); add(bx(.012,.14,.19),GAP,.152,.15,0,g); add(bx(.012,.10,.15),GLASS,.158,.155,0,g); put(bx(.13,.012,.28),P1,.18,.255,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.12,.16,.012),P1,.20,.15,k*.142,g,0,-k*.3)); }
  { const g=group(.22,RF,.24,T); put(cy(.09,.11,.07,20),P1,0,.02,0,g); add(bx(.17,.14,.17,.018),GP,0,.12,0,g); add(bx(.012,.08,.10),GLASS,.087,.13,0,g); add(bx(.20,.012,.19),P1,.012,.195,0,g); }
  { const x0=-.86, x1=-1.18; [.10,.26,.40].forEach(y=>{ rod([x0+.06,y,-.42],[x1,y,-.40],.011,STEEL,T); rod([x1,y,-.40],[x1,y,.40],.011,STEEL,T); rod([x1,y,.40],[x0+.06,y,.42],.011,STEEL,T); }); fuse([-.40,0,.40].map(z=>rodAt(V(x1,.10,z),V(x1,.40,z),.010,8)).concat([-.25,.25].map(z=>at(bx(.34,.014,.03),-1.02,.10,z))),STEEL,T); roll(-1.05,.20,-.04,.70,.085,CANV,T); }
  cloth(.26,.30,TEAM,-.60,RF+.012,0,T,0,.003); whip(-.70,RF-.02,.24,1.2,T);
  wrapCamo(HW,YR+.3,2.8,4.1,.5);
}});
