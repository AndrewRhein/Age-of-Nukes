// Crotale NG on the four-wheel P4R armoured vehicle: turret with eight missile canisters, tracking radar and optics between them, folded search radar on top.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-crotale', nation:'France', name:'Crotale NG', role:'Short-range air-defence missiles, eight VT-1 in canisters', build(K){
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
  // three-tone camouflage: main plates, and the same pattern a shade darker for bolted-on panels. Small parts stay green. GS is the smooth-shaded version for cast shapes
  const CAMO = c => K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], {scale:.9, seed:SEED, color:new THREE.Color(c,c,c)});
  const G = CAMO(1), GP = CAMO(.86), GS = Object.assign(CAMO(1),{flatShading:false}), P1 = paint('#4c5536'), P2 = paint('#444c31'), W = paint('#475033');
  // camouflage runs across the whole machine as if sprayed on: patches wrap from the roof down the sides and ends
  function wrapCamo(hw,yt,hl,ox=0,oz=0,CX=0){
    root.updateMatrixWorld(true); const a=V(0,0,0), b=V(0,0,0), c=V(0,0,0), n=V(0,0,0), e=V(0,0,0);
    root.traverse(o=>{ if(!o.isMesh||(o.material!==G&&o.material!==GP&&o.material!==GS)) return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i+=3){ const q=[a,b,c].map((v,k)=>v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld)); n.subVectors(b,a).cross(e.subVectors(c,a));
        const X=Math.abs(n.x), Y=Math.abs(n.y)*1.05, Z=Math.abs(n.z);
        q.forEach((v,k)=>{ let s=v.x, t=v.z; if(o.material===GS){ const l=Math.hypot(s-CX,t)||1, h=yt-v.y; s+=(s-CX)/l*h; t+=t/l*h; } else if(Z>=X&&Z>=Y) t=Math.sign(n.z)*(hw+yt-v.y); else if(X>Y) s=Math.sign(n.x)*(hl+yt-v.y); uv[(i+k)*2]=s+ox; uv[(i+k)*2+1]=t+oz; }); }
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
  // jerrycan standing upright, ribs and three-bar handle
  function can(x,y,z,m,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.42,.15,.02),m,0,.21,0,g); fuse([at(bx(.24,.012,.156),0,.13,0),at(bx(.24,.012,.156),0,.29,0),at(bx(.2,.03,.02),0,.45,0),at(bx(.2,.03,.02),0,.45,.05),at(bx(.2,.03,.02),0,.45,-.05),at(cy(.03,.03,.05,10),.13,.44,0)],P1,g); }
  // gun tube along +x from a to b, radii ra -> rb

  const CAN=paint('#5b613f'), CAP=paint('#77735a'), FACE=M(0x3e423b,{roughness:.8}), PDISH=paint('#7f8068',{flatShading:false}), AMB=M(0x5a3d20,{roughness:.4});
  // =====================================================================
  // HULL: welded box on two axles, crew cab in front, low deck for the turret behind it
  // =====================================================================
  const AX=[1.86,-1.80], WR=.62, WZ=1.12, AR=.70, YB=.66, YL=1.44, YD=1.66, YC=2.04, HW=1.32, XR=-3.08, XF=3.08, XC=.92, XW=2.02, XB=2.66, YW=1.50, arch=archOf(WR,YB);
  const LEAN=.17, SA=Math.atan(LEAN), sZ=y=>y<YL?HW:HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  extrude([[2.84,.80],[XF,1.10],[XF-.02,1.24],[2.80,YL],[XR,YL],[XR,1.0],[XR+.20,YB],...AX.slice().reverse().flatMap(x=>arch(x,AR).reverse()),[2.66,YB]],HW*2,G,0,undefined,0);
  frustum(ring([[-2.86,.42],[2.6,.42]]),ring([[-3.0,.66],[2.8,.66]]),.48,.98,G); add(bx(5.5,.40,1.36),DARK,0,1.16,0);
  frustum(ring([[XR,HW],[XC+.3,HW]]),ring([[XR+.05,sZ(YD)],[XC+.3,sZ(YD)]]),YL-.002,YD,G);
  const top=x=>x<1.04?YD+(YC-YD)*Math.max(0,(x-XC)/.12):x<XW?YC:x<XB?YC-(x-XW)*(YC-YW)/(XB-XW):YW-(x-XB)*(YW-1.22)/(XF-.02-XB), sl=Math.atan2(YC-YW,XB-XW);
  { const S=x=>{ const y=top(x), t=1-.07*Math.pow(Math.max(0,(x-2.5)/.56),1.3), b=Math.min(YL,y-.03), w=sZ(y)*t; return [x,[[1.18,-HW*t],[b,-sZ(b)*t],[y-.03,-w-.004],[y,-w+.04],[y,w-.04],[y-.03,w+.004],[b,sZ(b)*t],[1.18,HW*t]]]; }; skin([XC,1.04,1.5,XW,2.3,XB,2.9,XF-.02].map(S),G); }
  SIDES.forEach(sd=>{ beam([XR,YL,sd*HW],[2.72,YL,sd*HW],.016,.016,P1); beam([XR+.05,YD,sd*sZ(YD)],[XC,YD,sd*sZ(YD)],.016,.016,P1); beam([1.04,YC,sd*(sZ(YC)-.02)],[XW,YC,sd*(sZ(YC)-.02)],.018,.018,P1); }); fuse([at(bx(.018,.014,2.36),XW,YC+.001,0),at(bx(.018,.016,2.42),XB+.004,YW+.002,0)],P1);
  // ---------- windscreen: two armoured panes, wipers, folding shutters stowed above ----------
  { const W3=face((XW+XB)/2,(YC+YW)/2,sl); SIDES.forEach(s=>{ const z=s*.56; add(bx(.60,.026,1.02,.008),GP,0,.008,z,W3); add(bx(.50,.012,.90),GAP,.0,.024,z,W3); add(bx(.44,.014,.84),GLASS,.0,.030,z,W3); fuse([at(bx(.05,.040,.98),-.25,.032,z),at(bx(.05,.040,.98),.25,.032,z),at(bx(.50,.040,.05),0,.032,z-.465),at(bx(.50,.040,.05),0,.032,z+.465)],P1,W3); bolts([-.25,.25].flatMap(x=>[-.42,-.14,.14,.42].map(k=>[x,.056,z+k])),'y',STEEL,W3,.012); rod([.22,.055,z-.24],[-.10,.050,z+.12],.007,DARK,W3,6); rod([-.13,.050,z-.06],[-.06,.050,z+.28],.006,RUB,W3,6);
      put(bx(.20,.020,.92,.004),GP,-.375,.050,z,W3,0,0,-.25); fuse([-.34,.34].map(k=>at(cy(.018,.018,.12,10),-.285,.045,z+k,HP)),STEEL,W3); }); }
  // ---------- nose: engine-air grille, tow eyes, lamps, number plate ----------
  { const N=face((XB+XF-.02)/2,(YW+1.22)/2,Math.atan2(YW-1.22,XF-.02-XB)); add(bx(.40,.020,1.30,.006),P1,0,.006,0,N); grille(0,.014,0,.30,1.14,7,P2,N); bolts([-.17,.17].flatMap(x=>row(-.60,.60,5,z=>[x,.020,z])),'y',STEEL,N,.012); }
  add(bx(.05,.17,1.30,.008),P1,XF-.05,1.04,0,undefined); fuse([-.45,0,.45].map(z=>at(bx(.04,.15,.03),XF-.02,1.04,z)),P1); add(bx(.008,.085,.46),PALE,XF-.018+.012,1.035,.23); fuse([-.17,-.11,-.05,.01,.07,.12,.17].map((z,i)=>at(bx(.004,.050,i%2?.028:.013),XF-.001,1.035,.23+z)),DARK);
  SIDES.forEach(sd=>{ light(2.98,1.50,sd*.98,sd,P1,undefined,sd<0); add(bx(.10,.10,.12,.01),P1,2.90,1.37,sd*.98); add(bx(.07,.07,.10,.01),P1,3.02,1.29,sd*1.12); add(bx(.012,.04,.07),AMB,3.06,1.29,sd*1.12);
    [-.028,.028].forEach(k=>add(bx(.18,.15,.022,.004),P1,2.98,.90,sd*.56+k)); put(tor(.056,.016,8,18),STEEL,3.075,.86,sd*.56); put(cy(.015,.015,.11,8),STEEL,3.05,.91,sd*.56,undefined,HP);
    { const x=2.30, y=1.74; rod([x-.12,y+.12,sd*1.20],[x+.08,y+.16,sd*1.40],.012,STEEL,undefined,8); rod([x+.0,y-.24,sd*1.26],[x+.08,y-.20,sd*1.40],.011,STEEL,undefined,8); rod([x+.08,y-.20,sd*1.40],[x+.08,y+.18,sd*1.40],.011,STEEL,undefined,8); put(bx(.050,.27,.16,.012),DARK,x+.09,y-.01,sd*1.385,undefined,0,sd*.2); put(bx(.008,.22,.12),GLASS,x+.060,y-.01,sd*1.380,undefined,0,sd*.2); }
    // cab door with window, hinges, handle
    { const D=side(1.52,1.76,sd); add(bx(.80,.50,.012),GAP,0,0,sd*.002,D); add(bx(.77,.48,.032,.008),GP,0,0,sd*.014,D); add(bx(.42,.24,.012),GAP,.10,.07,sd*.032,D); add(bx(.38,.20,.012),GLASS,.10,.07,sd*.036,D); fuse([at(bx(.46,.035,.028),.10,.195,sd*.034),at(bx(.46,.035,.028),.10,-.055,sd*.034),at(bx(.035,.28,.028),-.12,.07,sd*.034),at(bx(.035,.28,.028),.32,.07,sd*.034)],P1,D); fuse([-.18,.16].map(y=>at(cy(.020,.020,.12,10),.40,y,sd*.030)),STEEL,D); add(bx(.15,.05,.02),DARK,-.27,-.14,sd*.034,D); grab([-.34,-.16,sd*.026],[-.22,-.16,sd*.026],[0,0,sd*.03],STEEL,D); bolts([-.36,-.18,0,.18,.36].map(x=>[x,-.21,sd*.032]),'z',STEEL,D,.011); }
    rod([1.02,1.50,sd*(HW+.03)],[1.02,1.94,sd*(HW-.03)],.011,STEEL,undefined,8); fuse([[1.51,.03],[1.93,-.03]].map(([y,k])=>rodAt(V(1.02,y,sd*(HW+k)),V(1.02,y,sd*(HW-.12)),.010,6)),STEEL);
    // arch lips and rubber skirts
    AX.forEach((cx,i)=>{ extrude([...arch(cx,AR+.055),...arch(cx,AR-.01).reverse()],.09,P1,sd*(HW+.026),undefined,.008); extrude([...arch(cx,AR+.022),...arch(cx,AR-.03).reverse()],.11,RUB,sd*(HW+.020),undefined,.004); bolts(arch(cx,AR+.034).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.072)]),'z',STEEL,undefined,.011); put(bx(.022,.34,.40,.004),RUB,cx-.74,.60,sd*1.10,undefined,0,0,-.05); });
    // flank between the wheels: lockers, vent, stripe, step
    [[.70,.62],[.02,.68],[-.68,.62]].forEach(([x,w],i)=>{ const S=low(x,1.05,sd); add(bx(w,.62,.012),GAP,0,0,sd*.002,S); add(bx(w-.025,.595,.040,.008),i%2?GP:G,0,0,sd*.018,S); if(i===1&&sd>0){ add(bx(.50,.30,.012),GAP,0,.08,sd*.038,S); fuse(Array.from({length:10},(_,k)=>at(bx(.026,.28,.020),-.225+k*.05,.08,sd*.044,0,sd*.5)),P1,S); } else { fuse([.02,-.12].map(y=>at(bx(w*.78,.016,.012),0,y,sd*.040)),P1,S); fuse([-.30,.30].map(k=>at(bx(.034,.08,.016),k*w,.20,sd*.042)),STEEL,S); grab([-.08,-.20,sd*.036],[.08,-.20,sd*.036],[0,0,sd*.032],STEEL,S); } bolts([-w/2+.05,w/2-.05].flatMap(a=>[-.25,.25].map(b=>[a,b,sd*.040])),'z',STEEL,S,.013); });
    add(bx(3.86,.044,.010),TEAM,-.98,YL+.105,sd*(sZ(YL+.105)+.006)).rotation.x=-sd*SA; bolts(row(-2.95,.80,16,x=>[x,YL+.045,sd*(HW-.004)]),'z',STEEL,undefined,.011);
    { const x=.70; rod([x-.20,.52,sd*1.27],[x+.20,.52,sd*1.27],.016,STEEL,undefined,8); [-.20,.20].forEach(k=>rod([x+k,.52,sd*1.27],[x+k,.78,sd*1.24],.013,STEEL,undefined,8)); }
    // levelling jack amidships: housing, ram, ground pad stowed clear of the ground
    { const x=-.26, z=sd*1.02; put(cy(.085,.085,.44,18),P2,x,.80,z); put(cy(.100,.100,.05,18),P1,x,.58,z); put(cy(.050,.050,.16,16),LAMP,x,.51,z); put(lathe([[0,0],[.17,0],[.17,.022],[.06,.06],[0,.06]],22),P2,x,.38,z); cable([[x+.08,.92,z],[x+.17,.74,z],[x+.12,.60,z]],.011,RUB,undefined,12); }
    { const S=low(-2.80,1.13,sd); add(bx(.44,.50,.034,.008),GP,0,0,sd*.012,S); fuse(Array.from({length:7},(_,k)=>at(bx(.34,.014,.016),0,-.15+k*.05,sd*.032)),P1,S); bolts([-.18,.18].flatMap(a=>[-.21,.21].map(b=>[a,b,sd*.030])),'z',STEEL,S,.012); }
    [.72,-2.98].forEach(x=>put(tor(.040,.013,6,14),STEEL,x,YD+.030,sd*1.18,undefined,0,HP)); });
  // cab roof: hatch, panel, ventilator, folded antennas
  hatch(1.50,YC-.004,-.56,.27,GP,undefined,PI); [-.6,0,.6].forEach(a=>scope(1.50+Math.cos(a)*.38,YC-.006,-.56+Math.sin(a)*.38,a,P1,undefined,.14)); panel(1.46,YC-.004,.56,.56,.62,GP); cloth(.40,.46,TEAM,1.46,YC+.028,.56,undefined,0,.003); put(lathe([[.10,0],[.10,.04],[.07,.06],[0,.07]],18),P1,1.24,YC-.004,0);
  whip(1.16,YC-.01,-1.08,1.6); bolts(row(-1.08,1.08,12,z=>[1.10,YC+.004,z]).concat(row(1.2,1.95,5,x=>[x,YC+.004,1.16]),row(1.2,1.95,5,x=>[x,YC+.004,-1.16])),'y',STEEL,undefined,.011);
  // back of the cab: vents and cable sockets
  add(bx(.05,.24,1.70,.008),P1,.93,1.86,0); fuse(Array.from({length:4},(_,i)=>at(bx(.022,.026,.60),.902,1.79+i*.050,.40,0,0,-.5)),P2);
  // turret deck: tread plates, edge rails, tools, tow cable on the left flank, conduit to the turret ring
  SIDES.forEach(sd=>{ panel(.58,YD-.004,sd*.82,.46,.56,GP); panel(-1.84,YD-.004,sd*.92,.36,.42,GP); rod([.62,YD+.10,sd*1.21],[-1.90,YD+.10,sd*1.21],.012,STEEL,undefined,8); fuse([.62,-.01,-.64,-1.27,-1.90].map(x=>rodAt(V(x,YD-.01,sd*1.21),V(x,YD+.10,sd*1.21),.011,8)),STEEL); bolts(row(-1.95,.75,14,x=>[x,YD+.004,sd*1.255]),'y',STEEL,undefined,.011); });
  panel(.58,YD-.004,0,.46,.90,GP); [-.16,.16].forEach(z=>cable([[.90,YD+.10,z],[.74,YD+.03,z],[.50,YD+.035,z*1.2],[.30,YD+.03,z*1.5]],.016,RUB,undefined,16));
  { const z=-(HW+.055), y=1.375; cable([[1.02,y,z],[.86,y-.02,z],[.30,y-.035,z],[-.30,y-.035,z],[-.86,y-.02,z],[-.98,y,z]],.016,ROPE); [1.03,-.99].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,y,z)); [.80,.02,-.76].forEach(x=>add(bx(.03,.05,.07),STEEL,x,y-.03,z+.02)); }
  { const z=HW+.055, y=1.385; rod([-.72,y,z],[.30,y,z],.016,WOOD); add(bx(.24,.17,.012,.003),STEEL,.40,y,z); rod([-.70,y-.055,z-.02],[.50,y-.055,z-.02],.012,STEEL); [-.50,.16].forEach(k=>add(bx(.03,.12,.07),STEEL,k,y-.02,z-.02)); }
  // ---------- power unit on the tail: grilles, exhaust, net roll, cans ----------
  { const g=group(-2.56,YD,0); add(bx(.90,.30,1.94,.022),G,0,.14,0,g); [-.48,.48].forEach(z=>{ grille(.02,.288,z,.66,.80,9,GP,g); add(bx(.62,.18,.012),GAP,0,.15,Math.sign(z)*.972,g); fuse(Array.from({length:9},(_,i)=>at(bx(.030,.17,.018),-.28+i*.07,.15,Math.sign(z)*.978,0,Math.sign(z)*.5)),P1,g); }); bolts([-.40,.40].flatMap(x=>row(-.88,.88,8,z=>[x,.293,z])),'y',STEEL,g,.011);
    put(cy(.060,.060,.30,16),SOOT,-.36,.36,-.03,g); put(cy(.070,.070,.02,16),P2,-.36,.48,-.03,g); put(cy(.046,.046,.012,14),GAP,-.36,.514,-.03,g); }
  SIDES.forEach(sd=>{ can(-2.34,YD-.005,sd*1.115,P2); can(-2.72,YD-.005,sd*1.115,P2); fuse([.14,.30].map(y=>at(bx(.80,.024,.010),-2.53,YD+y,sd*1.203)),STEEL); });
  // ---------- tail plate: door, lamps, hooks, third jack ----------
  { const x=XR; add(bx(.012,.60,.74),GAP,x-.002,1.18,.40); add(bx(.034,.58,.72,.008),GP,x-.014,1.18,.40); fuse([1.02,1.30].map(y=>at(bx(.014,.020,.58),x-.034,y,.40)),P1); grab([x-.03,1.16,.14],[x-.03,1.28,.14],[-.03,0,0],STEEL); fuse([.98,1.38].map(y=>at(cy(.020,.020,.12,10),x-.030,y,.755)),STEEL); add(bx(.05,.50,.72,.01),P1,x-.014,1.18,-.44); for(let i=0;i<6;i++) put(bx(.030,.035,.62),P2,x-.040,.99+i*.075,-.44,undefined,0,0,.5);
    SIDES.forEach(sd=>{ add(bx(.09,.30,.18,.012),P1,x-.03,1.18,sd*1.16); [[.09,TAIL],[.0,AMB],[-.09,LAMP]].forEach(([y,m])=>put(cy(.038,.038,.02,16),m,x-.084,1.18+y,sd*1.16,undefined,0,0,HP)); fuse([-.08,.08].map(k=>at(bx(.05,.30,.010),x-.10,1.18,sd*1.16+k)),STEEL); hook(x+.02,.80,sd*.80,-1,P1); });
    put(cy(.085,.085,.40,18),P2,x+.12,.82,0); put(cy(.050,.050,.18,16),LAMP,x+.12,.54,0); put(lathe([[0,0],[.17,0],[.17,.022],[.06,.06],[0,.06]],22),P2,x+.12,.40,0); }
  // axles and wheels
  const WH=makeWheel({r:WR,w:.40,rim:.285,hub:1.05,lugs:20,studs:14,wm:W}); rod([1.86,.70,0],[-1.8,.70,0],.05,STEEL,undefined,12);
  AX.forEach((cx,k)=>{ axle(cx,WR,WZ); SIDES.forEach(sd=>placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP)); });

  // =====================================================================
  // TURRET: narrow armoured body with radar and optics, four canisters on an arm each side
  // =====================================================================
  const TX=-.72, T=group(TX,YD,0), RF=1.22; T.userData.part='T';
  put(cy(.98,1.0,.05,42),P1,TX,YD+.012,0); bolts(Array.from({length:26},(_,i)=>[TX+Math.cos(i*PI/13)*.945,YD+.042,Math.sin(i*PI/13)*.945]),'y',STEEL,undefined,.012); put(cy(.88,.88,.09,40),GAP,0,.055,0,T);
  const B0=[[-.80,.44],[-.52,.68],[.42,.68],[.72,.44]], B1=[[-.86,.48],[-.56,.74],[.46,.74],[.78,.48]], B2=[[-.74,.42],[-.50,.50],[.40,.50],[.60,.42]];
  frustum(ring(B0),ring(B1),.08,.22,G,T); frustum(ring(B1),ring(B1),.22,.44,G,T); frustum(ring(B1),ring(B2),.44,.62,G,T); frustum(ring(B2),ring([[-.70,.40],[-.48,.48],[.36,.48],[.50,.40]]),.62,RF,G,T);
  SIDES.forEach(sd=>{ B1.slice(0,-1).forEach((p,i)=>{ const q=B1[i+1]; [.22,.44].forEach(y=>beam([p[0],y,sd*p[1]],[q[0],y,sd*q[1]],.013,.013,P1,T)); }); [[.20,.44],[-.28,.44]].forEach(([x,l],i)=>{ add(bx(l,.19,.030,.006),i?GP:G,x,.33,sd*.750,T); bolts([-l/2+.05,l/2-.05].flatMap(a=>[.265,.395].map(y=>[x+a,y,sd*.767])),'z',STEEL,T,.012); if(!i) grab([x-.07,.33,sd*.762],[x+.07,.33,sd*.762],[0,0,sd*.03],STEEL,T); }); });
  // rear of the body: electronics door, cooling fan, cable trunk
  add(bx(.24,.84,.78,.016),G,-.78,.78,0,T); add(bx(.012,.40,.34),GAP,-.902,.92,-.19,T); add(bx(.024,.38,.32,.006),GP,-.910,.92,-.19,T); put(cy(.15,.15,.016,22),GAP,-.902,.92,.19,T,0,0,HP); fuse([.05,.10,.145].map(q=>at(tor(q,.005,5,20),-.912,.92,.19,0,HP)).concat([0,1,2,3].map(i=>at(bx(.008,.30,.010),-.912,.92,.19,i*PI/4))),STEEL,T); fuse(Array.from({length:6},(_,i)=>at(bx(.018,.022,.62),-.906,.46+i*.044,0,0,0,-.5)),P1,T); bolts([.42,.72,1.14].flatMap(y=>[-.35,.35].map(z=>[-.904,y,z])),'x',STEEL,T,.012); cable([[-.88,.72,.30],[-1.0,.55,.30],[-.96,.34,.26],[-.80,.22,.22]],.020,RUB,T,14);
  // ---------- tracking radar: dish behind a rim on the turret front ----------
  { const g=group(.52,.94,-.0,T); add(bx(.16,.50,.62,.016),G,-.04,-.06,0,g); put(cy(.13,.15,.12,22),P1,.08,.06,0,g,0,0,-HP); const D=lathe([[0,0],[.12,.006],[.24,.030],[.34,.075],[.41,.130],[.425,.136],[.425,.108],[.34,.045],[.24,.002],[0,-.030]],34); put(D,PDISH,.14,.07,0,g,0,0,-HP); fuse(Array.from({length:8},(_,i)=>{ const a=i*PI/4; return rodAt(V(.10,.07+Math.sin(a)*.10,Math.cos(a)*.10),V(.225,.07+Math.sin(a)*.39,Math.cos(a)*.39),.012,6); }),P1,g);
    put(cy(.040,.055,.20,16),P1,.235,.07,0,g,0,0,-HP); put(cy(.085,.085,.018,22),P2,.345,.07,0,g,0,0,HP); fuse([HP,HP+2.094,HP+4.189].map(a=>rodAt(V(.26,.07+Math.sin(a)*.36,Math.cos(a)*.36),V(.345,.07+Math.sin(a)*.07,Math.cos(a)*.07),.007,6)),STEEL,g); }
  // optics: thermal camera and day camera heads below the dish, missile goniometer
  { add(bx(.24,.10,.94,.012),P1,.60,.545,0,T); SIDES.forEach(s=>{ const g=group(.70,.55,s*.40,T); add(bx(.32,.24,.22,.016),GP,0,0,0,g); if(s>0){ put(cy(.082,.082,.03,22),P2,.170,.01,0,g,0,0,HP); put(cy(.068,.068,.01,22),GLASS,.186,.01,0,g,0,0,HP); } else { add(bx(.012,.17,.16),GAP,.162,.0,0,g); put(cy(.050,.050,.012,18),GLASS,.170,.035,.025,g,0,0,HP); put(cy(.030,.030,.012,16),GLASS,.170,-.045,-.040,g,0,0,HP); } add(bx(.37,.012,.24),P1,.025,.126,0,g); bolts([-.12,.12].flatMap(x=>[-.08,.08].map(z=>[x,.136,z])),'y',STEEL,g,.010); }); cable([[.55,.46,-.30],[.66,.40,0],[.55,.46,.30]],.014,RUB,T,14); }
  // ---------- canisters: 2 x 2 on each side, in a braced cradle on the trunnion ----------
  const GN=group(-.06,.92,0,T); GN.userData.part='GN'; const CL=2.56, CX=.02, cr=.150, cz=[.80,1.115], cy2=[-.158,.158], F=CL/2;
  SIDES.forEach(s=>put(cy(.15,.15,.20,22),P1,-.06,.92,s*.53,T,HP));
  const oct=(q,l,f=8)=>{ const g=new THREE.CylinderGeometry(q,q,l,8); g.rotateY(PI/8); g.rotateZ(-HP); return g; }, tubeG=oct(cr/Math.cos(PI/8),CL), bandG=oct((cr+.010)/Math.cos(PI/8),.05), capG=oct((cr+.006)/Math.cos(PI/8),.07), lidG=oct((cr-.022)/Math.cos(PI/8),.02);
  const bandF=fuse([-.86,-.30,.30,.86].map(x=>at(bandG,x,0,0)));
  SIDES.forEach(s=>{ cz.forEach(z=>cy2.forEach((y,j)=>{ put(tubeG,CAN,CX,y,s*z,GN); put(bandF,P1,CX,y,s*z,GN); [-1,1].forEach(f=>{ put(capG,P2,CX+f*(F-.02),y,s*z,GN); put(lidG,CAP,CX+f*(F+.020),y,s*z,GN); fuse([at(bx(.012,.016,.22),CX+f*(F+.032),y,s*z),at(bx(.012,.22,.016),CX+f*(F+.032),y,s*z)],P2,GN); });
      if(z>1) fuse([-1.0,-.58,0,.58,1.0].map(x=>at(bx(.030,.10,.012),CX+x,y,s*(z+cr+.004))),STEEL,GN); }));
    // cradle: inner plate on the trunnion, end frames, top and bottom rails, clamps
    add(bx(1.70,.50,.045,.010),G,0,0,s*.622,GN); put(cy(.19,.19,.05,24),P1,0,0,s*.606,GN,HP); fuse([-.62,0,.62].map(x=>at(bx(.06,.62,.030),x,0,s*.640)),P1,GN); bolts([-.76,-.40,.40,.76].flatMap(x=>[-.18,.18].map(y=>[x,y,s*.640])),'z',STEEL,GN,.013);
    [-.62,.62].forEach(x=>fuse([at(bx(.055,.030,.68),x,.325,s*.955),at(bx(.055,.030,.68),x,-.325,s*.955),at(bx(.055,.67,.026),x,0,s*1.283),at(bx(.040,.60,.022),x,0,s*.957)],P1,GN)); [.345,-.345].forEach(y=>beam([-.90,y,s*.957],[.90,y,s*.957],.040,.060,P1,GN)); fuse([-.62,.62].flatMap(x=>[at(bx(.08,.05,.05),x,.345,s*1.24),at(bx(.08,.05,.05),x,-.345,s*1.24)]),STEEL,GN);
    cable([[-1.05,.20,s*.957],[-1.12,.05,s*.80],[-.95,-.06,s*.645],[-.70,-.05,s*.640]],.012,RUB,GN,14); cable([[-1.05,-.12,s*.957],[-1.10,-.16,s*.80],[-.92,-.16,s*.645],[-.70,-.12,s*.640]],.012,RUB,GN,14); });
  // ---------- roof: hatch plate, search radar folded flat on its turning mast ----------
  panel(-.34,RF-.004,0,.60,.70,GP,T); put(cy(.21,.24,.09,28),P1,-.22,RF+.045,0,T); put(cy(.15,.17,.12,24),P2,-.22,RF+.14,0,T); bolts(Array.from({length:10},(_,i)=>[-.22+Math.cos(i*PI/5)*.215,RF+.095,Math.sin(i*PI/5)*.215]),'y',STEEL,T,.010);
  { const g=group(-.22,RF+.20,0,T); add(bx(.34,.055,.70,.010),P1,0,.02,0,g); [-.30,.30].forEach(z=>{ add(bx(.14,.13,.040,.008),P1,-.22,.055,z,g); add(bx(.16,.09,.035,.008),P1,.18,.055,z,g); }); put(cy(.026,.026,.72,14),STEEL,-.24,.10,0,g,HP);
    const A=group(-.02,.135,0,g); A.rotation.z=.05; add(bx(.80,.085,1.72,.018),G,0,.02,0,A); add(bx(.71,.012,1.62),FACE,0,.066,0,A); fuse([-.62,-.41,-.21,0,.21,.41,.62].map(z=>at(bx(.71,.006,.008),0,.074,z)).concat([-.18,0,.18].map(x=>at(bx(.008,.006,1.62),x,.074,0))),P2,A); fuse([at(bx(.045,.020,1.74),.385,.068,0),at(bx(.045,.020,1.74),-.385,.068,0),at(bx(.80,.020,.045),0,.068,.845),at(bx(.80,.020,.045),0,.068,-.845)],P1,A); bolts([-.385,.385].flatMap(x=>row(-.78,.78,9,z=>[x,.082,z])),'y',STEEL,A,.010);
    fuse([-.6,-.2,.2,.6].map(z=>at(bx(.70,.045,.030),0,-.040,z)),P1,A); add(bx(.075,.060,1.30,.010),P2,.445,.035,0,A); cable([[-.34,-.03,.12],[-.42,-.10,.14],[-.30,-.15,.12],[-.12,-.14,.08]],.012,RUB,A,12); }
  whip(-.62,RF-.02,.30,1.0,T); SIDES.forEach(s=>{ put(tor(.036,.012,6,14),STEEL,.26,RF+.028,s*.38,T); put(tor(.036,.012,6,14),STEEL,-.62,RF+.028,s*.34*(s>0?.2:1),T); bolts(row(-.44,.34,6,x=>[x,1.12,s*.492]).concat(row(-.44,.34,6,x=>[x,.70,s*.498])),'z',STEEL,T,.011);
    // laser warning heads and steps on the lower body
    put(cy(.045,.055,.06,14),P1,.52,.65,s*.50,T); put(lathe([[.040,0],[.038,.03],[.02,.05],[0,.055]],14),DARK,.52,.68,s*.50,T); fuse([.14].map(y=>at(bx(.22,.016,.09),.0,y,s*.78)),STEEL,T); });
  wrapCamo(HW,YD+.6,3.1,2.0,1.4);
}});
