// Renault GBC 180: 6x6 army cargo truck, short square cab over the front axle, steel drop sides, canvas cover on bows with the rear bays rolled up over the benches.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-gbc180', nation:'France', name:'Renault GBC 180', role:'Army cargo truck (6×6)', build(K){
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
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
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

  // leaning armour slab between two four-point outlines; faces are turned outward from the true centre
  function slab(bot,top,y0,y1,mat,par){ const n=bot.length, B=bot.map(([x,z])=>V(x,y0,z)), T0=top.map(([x,z])=>V(x,y1,z)), c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }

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
  function cut(pts,d,x,y,z,mat,par){ const g=memo('s'+pts+d,()=>{ const q=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),{depth:d,bevelEnabled:false}); q.rotateY(HP); return q; }); return add(g,mat,x,y,z,par); }
  // locker door on a side wall: shadow gap, pressed panel, hinges along the top, two latches. s = outward side
  function locker(x,y,zf,w,h,s,mat,par,ribs=2){
    add(bx(w+.018,h+.018,.008),GAP,x,y,zf+s*.002,par); add(bx(w,h,.022),mat,x,y,zf+s*.01,par);
    if(ribs) fuse((ribs>1?row(-h*.22,h*.22,ribs,k=>k):[0]).map(k=>at(bx(+(w*.8).toFixed(3),.022,.008),x,y+k,zf+s*.024)),mat,par);
    fuse([-.33,.33].flatMap(k=>[at(cy(.012,.012,.09,8),x+k*w,y+h/2+.004,zf+s*.018,0,0,HP),at(bx(.035,.06,.014),x+k*w,y-h/2+.05,zf+s*.026)]),STEEL,par);
  }
  const AMB=M(0x7a4d1c,{roughness:.4}), PLANK=M(0x5b4c37,{roughness:.95}), TILT=paint('#575a40',{roughness:.96,flatShading:false,side:THREE.DoubleSide}), TILT2=paint('#4c4f37',{roughness:.96,side:THREE.DoubleSide});

  // =====================================================================
  // CHASSIS: ladder frame, three driven axles on single 14.00 R20 tyres, leaf springs
  // =====================================================================
  const AX=[2.72,-1.04,-2.44], WR=.63, WZ=1.015, XF=3.84, HC=1.14, FL=1.42;
  SIDES.forEach(s=>{ add(bx(7.3,.24,.08,.01),P2,-.05,1.02,s*.41); add(bx(7.3,.02,.15),P2,-.05,1.145,s*.39); bolts(row(-3.5,3.4,28,x=>[x,1.02,s*.456]),'z',STEEL); });
  [3.3,1.5,.6,-.2,-1.74,-3.0,-3.62].forEach(x=>add(bx(.1,.2,.8),P2,x,1.02,0));
  const WH=makeWheel({r:WR,w:.37,rim:.285,lugs:18,studs:10,wm:W,face:.07});
  AX.forEach((x,i)=>{ SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.15,.2,18),W,x,WR,s*.75,undefined,HP); });
    put(cy(.085,.085,1.5,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.21,18,12),W,x,WR,.08); put(cy(.15,.15,.12,18),W,x+.2,WR+.02,.08,undefined,0,0,HP); bolts(Array.from({length:8},(_,k)=>[x+.265,WR+.02+Math.cos(k*PI/4)*.12,.08+Math.sin(k*PI/4)*.12]),'x',STEEL); });
  SIDES.forEach(s=>{ fuse([0,1,2,3,4].map(k=>at(bx(1.30-k*.2,.018,.09),AX[0],.88-k*.02,s*.56)),STEEL); [-.60,.60].forEach(k=>add(bx(.07,.2,.14),P2,AX[0]+k,.94,s*.5)); add(bx(.12,.16,.12),STEEL,AX[0],.75,s*.56); rod([AX[0]+.16,WR,s*.64],[AX[0]+.1,1.1,s*.48],.035,P2,undefined,12);
    fuse([0,1,2,3,4,5].map(k=>at(bx(1.4-k*.17,.02,.09),-1.74,.74+k*.021,s*.56)),STEEL); put(cy(.1,.1,.26,20),P2,-1.74,.88,s*.54,undefined,HP); add(bx(.24,.24,.1,.012),P2,-1.74,.96,s*.47); [AX[1],AX[2]].forEach(x=>add(bx(.16,.12,.12,.01),P2,x,.74,s*.56)); });
  rod([2.5,.7,.08],[1.05,.78,.08],.045,STEEL,undefined,14); rod([.45,.78,.08],[-.86,.66,.08],.05,STEEL,undefined,14); rod([-1.2,.65,.08],[-2.25,.65,.08],.045,STEEL,undefined,14); add(bx(.6,.4,.5,.04),W,.75,.8,.05); add(bx(1.3,.46,.56,.05),W,2.7,1.02,0);
  // angular mudguards over the bogie, rubber flaps
  SIDES.forEach(s=>{ extrude([[-3.28,.86],[-3.10,1.33],[-.38,1.33],[-.20,.9],[-.215,.89],[-.39,1.315],[-3.09,1.315],[-3.265,.85]],.44,P2,s*1.0,undefined,0); add(bx(.012,.36,.42),RUB,-3.28,.68,s*1.0); add(bx(.012,.3,.42),RUB,-.20,.76,s*1.0); });

  // =====================================================================
  // CAB: square steel cab, upright nose with a wide slatted grille, two flat windscreens under a visor
  // =====================================================================
  const XB=1.62, YW=1.98, YR=2.74, XR=3.52, XS=3.70, RW=1.08, arch=[[2.08,1.16],[2.14,1.36],[2.24,1.43],[3.20,1.43],[3.30,1.36],[3.38,1.12]];
  extrude([[XF-.10,1.12],[XF,1.20],[XF+.02,1.86],[XF-.04,1.955],[XS,YW],[XB,YW],[XB,1.16],...arch],HC*2,G,0,undefined,.02);
  slab([[XB,-HC],[XS,-HC],[XS,HC],[XB,HC]],[[XB,-RW],[XR,-RW],[XR,RW],[XB,RW]],YW-.004,YR,G); loft([[YR-.01,XB-.02,XR+.05,RW+.03,.06],[YR+.05,XB-.02,XR+.05,RW+.03,.06],[YR+.085,XB+.05,XR-.02,RW-.05,.06]],G,undefined,3);
  fuse(row(XB+.18,XR-.16,6,x=>at(bx(.05,.014,RW*2-.20),x,YR+.088,0)),GP);
  const WA=Math.atan2(XS-XR,YR-YW), SA=Math.atan((HC-RW)/(YR-YW)), WS=group((XS+XR)/2,(YW+YR)/2,0); WS.rotation.z=WA;            // windscreen plane: +x out, +y up
  SIDES.forEach(s=>{ const z=s*.525; add(bx(.030,.60,.98,.006),P1,.012,.0,z,WS); add(bx(.012,.53,.91),RUB,.026,.0,z,WS); add(bx(.012,.48,.86),GLASS,.032,.0,z,WS); bolts(row(-.42,.42,7,k=>[.030,.278,z+k]).concat(row(-.42,.42,7,k=>[.030,-.278,z+k])),'x',STEEL,WS,.009);
    put(cy(.018,.022,.03,10),DARK,.04,-.32,z-s*.12,WS,0,0,HP); rod([.050,-.31,z-s*.12],[.046,.04,z+s*.14],.007,DARK,WS); rod([.044,-.16,z-s*.02],[.044,.20,z+s*.24],.006,RUB,WS); });
  put(bx(.20,.014,2.04,.0),P1,XR+.11,YR-.012,0,undefined,0,0,-.30); [-.95,-.32,.32,.95].forEach(z=>add(bx(.12,.03,.022),P1,XR+.07,YR+.0,z));
  // nose: grille, bonnet flap, round lamps in cage guards, grab irons
  { const x=XF+.006; add(bx(.020,.50,1.36,.006),P1,x+.008,1.55,0); add(bx(.012,.42,1.26),GAP,x+.020,1.55,0); fuse(row(-.18,.18,8,k=>at(bx(.045,.020,1.26),x+.030,1.55+k,0,0,0,-.45)),P1); fuse([-.42,0,.42].map(z=>at(bx(.040,.42,.026),x+.030,1.55,z)),P1); bolts(row(-.64,.64,8,z=>[x+.022,1.785,z]).concat(row(-.64,.64,8,z=>[x+.022,1.315,z])),'x',STEEL,undefined,.010);
    add(bx(.008,.010,2.1),GAP,XF+.016,1.835,0); [-.50,.50].forEach(z=>grab([XF+.005,1.90,z-.11],[XF+.005,1.90,z+.11],[.05,0,0],STEEL));
    SIDES.forEach(s=>{ const z=s*.92; add(bx(.05,.40,.34,.012),P1,XF+.020,1.50,z); put(lathe([[.098,-.05],[.10,-.02],[.095,.02],[.06,.045],[.0,.05]],24),LAMP,XF+.055,1.53,z,undefined,0,0,-HP); put(tor(.105,.012,8,24),STEEL,XF+.055,1.53,z,undefined,0,HP); put(cy(.036,.036,.03,14),AMB,XF+.050,1.365,z+s*.07,undefined,0,0,HP); put(cy(.036,.036,.03,14),LAMP,XF+.050,1.365,z-s*.05,undefined,0,0,HP);
      fuse([-.09,0,.09].map(k=>rodAt(V(XF+.125,1.40,z+k),V(XF+.125,1.66,z+k),.006,6)).concat([1.40,1.53,1.66].map(y=>rodAt(V(XF+.125,y,z-.13),V(XF+.125,y,z+.13),.006,6)),[-.13,.13].flatMap(k=>[1.40,1.66].map(y=>rodAt(V(XF+.02,y,z+k),V(XF+.125,y,z+k),.006,6)))),STEEL); }); }
  // bumper: heavy channel with towing eyes, plate, steps
  extrude([[3.72,.80],[3.92,.80],[3.95,.84],[3.95,1.10],[3.92,1.14],[3.72,1.14]],2.40,P1,0,undefined,.012); add(bx(.012,.012,2.30),GAP,3.952,1.05,0); add(bx(.008,.10,.46),PALE,3.955,.94,.0); fuse([-.17,-.10,-.03,.04,.11,.18].map((z,i)=>at(bx(.004,.056,i%2?.028:.012),3.960,.94,z)),DARK); add(bx(.50,.10,2.1),P2,3.52,1.10,0);
  SIDES.forEach(s=>{ [-.028,.028].forEach(k=>add(bx(.11,.12,.022,.004),STEEL,3.96,.90,s*.56+k)); put(tor(.050,.016,8,18,PI*1.35),STEEL,3.985,.87,s*.56,undefined,0,0,PI*.85); bolts([.86,1.06].flatMap(y=>[.78,1.02].map(z=>[3.954,y,s*z])),'x',STEEL,undefined,.016); put(cy(.010,.010,.55,8),STEEL,3.90,1.40,s*1.14); put(cy(.022,.022,.03,10),PALE,3.90,1.68,s*1.14); });
  SIDES.forEach(s=>{ const o=s;
    // square front wings standing proud of the cab
    extrude([[1.98,1.02],[2.06,1.40],[2.18,1.50],[3.26,1.50],[3.40,1.42],[3.50,1.10],[3.47,1.09],[3.37,1.39],[3.25,1.465],[2.19,1.465],[2.09,1.38],[2.01,1.02]],.34,GP,s*1.055,undefined,.006); extrude([[2.10,1.18],[2.16,1.37],[2.25,1.44],[3.19,1.44],[3.29,1.37],[3.38,1.16],[3.34,1.16],[3.26,1.34],[3.17,1.40],[2.27,1.40],[2.19,1.34],[2.13,1.18]],.42,DARK,s*.98,undefined,0); bolts(row(2.24,3.20,8,x=>[x,1.51,s*1.18]),'y',STEEL,undefined,.010); add(bx(.012,.34,.34),RUB,2.0,.86,s*1.04);
    // door with cut-off lower front corner, sliding glass, vent pane, handle, hinges
    const L=group(0,0,s*(HC+.004)), U=group(0,YW,s*HC); U.rotation.x=-s*SA; const sh=(p,d)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(q=>new THREE.Vector2(...q))),{depth:d,bevelEnabled:false}); g.translate(0,0,-d/2); return g; };
    add(sh([[2.02,1.53],[3.19,1.53],[3.19,1.965],[2.02,1.965]],.010),GAP,0,0,o*.002,L); add(sh([[2.035,1.545],[3.175,1.545],[3.175,1.96],[2.035,1.96]],.026),G,0,0,o*.012,L); add(sh([[2.02,.0],[3.19,.0],[3.19,.10],[3.06,.71],[2.02,.71]],.010),GAP,0,0,o*.002,U); add(sh([[2.035,.0],[3.175,.0],[3.175,.10],[3.05,.70],[2.035,.70]],.026),G,0,0,o*.012,U);
    add(sh([[2.11,.10],[3.11,.10],[3.00,.63],[2.11,.63]],.012),RUB,0,0,o*.028,U); add(sh([[2.15,.14],[2.70,.14],[2.70,.59],[2.15,.59]],.012),GLASS,0,0,o*.034,U); add(sh([[2.74,.14],[3.06,.14],[2.97,.59],[2.74,.59]],.012),GLASS,0,0,o*.034,U);
    fuse([at(bx(.90,.016,.010),2.60,1.66,o*.028),at(bx(.90,.016,.010),2.60,1.82,o*.028)],GP,L); add(bx(.15,.035,.03,.008),DARK,2.17,1.90,o*.036,L); [1.62,1.88].forEach(y=>put(cy(.020,.020,.12,10),P1,3.20,y,o*.020,L)); put(cy(.018,.018,.12,10),P1,3.17,.22,o*.020,U); grab([1.90,1.56,0],[1.90,1.94,0],[0,0,o*.05],STEEL,L);
    add(sh([[1.70,.16],[1.93,.16],[1.93,.56],[1.70,.56]],.012),RUB,0,0,o*.006,U); add(sh([[1.73,.19],[1.90,.19],[1.90,.53],[1.73,.53]],.012),GLASS,0,0,o*.012,U); add(bx(2.0,.045,.010),TEAM,2.66,1.755,o*.028,L); 
    // mirror frame, steps, wing marker
    rod([3.52,2.62,s*1.07],[3.68,2.66,s*1.36],.012,DARK); rod([3.66,1.99,s*1.12],[3.70,2.02,s*1.36],.012,DARK); rod([3.70,2.02,s*1.36],[3.68,2.66,s*1.36],.012,DARK); add(bx(.06,.34,.19,.02),DARK,3.68,2.40,s*1.36); add(bx(.006,.30,.16),GLASS,3.647,2.40,s*1.36);
    [.60,.90].forEach(y=>{ add(bx(.36,.022,.18),STEEL,1.72,y,s*1.10); fuse(row(1.58,1.86,6,x=>at(bx(.014,.014,.17),x,y+.016,s*1.10)),STEEL); }); [1.55,1.89].forEach(x=>rod([x,.60,s*1.17],[x,1.20,s*1.12],.014,STEEL)); add(bx(.06,.05,.09,.008),AMB,3.33,1.53,s*1.16); });
  // roof: round observer's hatch, folded gun ring rail, clearance lamps, aerial, horn, team panel
  { const y=YR+.085; hatch(2.36,y,.46,.29,GP,undefined,PI); put(tor(.40,.016,8,30),STEEL,2.36,y+.045,.46,undefined,HP); fuse([0,1,2,3,4,5].map(i=>at(cy(.012,.012,.06,6),2.36+Math.cos(i*PI/3)*.40,y+.015,.46+Math.sin(i*PI/3)*.40)),STEEL); cloth(.50,.52,TEAM,2.62,y+.018,-.52,undefined,0,.002); panel(2.62,y-.012,-.52,.64,.66,GP); [-.85,0,.85].forEach(z=>add(bx(.07,.045,.10,.01),AMB,3.40,y+.012,z)); whip(1.76,y-.01,-.86,1.5); add(bx(.36,.10,.70,.02),CANV2,1.86,y+.05,-.36); fuse([-.2,.2].map(k=>at(bx(.37,.105,.024),1.86,y+.05,-.36+k)),RUB);
    put(lathe([[.016,-.14],[.018,.04],[.032,.10],[.060,.16],[.054,.16],[0,.12]],16),DARK,3.16,y+.075,-.02,undefined,0,0,-HP); add(bx(.05,.08,.05),STEEL,3.10,y+.03,-.02); }

  // =====================================================================
  // BETWEEN CAB AND BODY: spare wheel, raised air intake, exhaust stack, tank, batteries, bottles
  // =====================================================================
  { const s=group(1.40,1.10,.20); placeWheel(WH,0,0,1,s,HP,.4); [-.55,.55].forEach(z=>add(bx(.05,1.45,.06,.01),P2,-.13,.62,z,s)); add(bx(.05,.06,1.16,.01),P2,-.13,1.33,0,s); add(bx(.30,.05,1.2,.01),P2,.0,-.04,0,s); rod([-.10,1.32,0],[.06,.9,0],.008,STEEL,s,6); }
  put(cy(.09,.09,1.20,20),P1,1.42,2.08,-.98); put(lathe([[.09,0],[.145,.02],[.145,.15],[.11,.19],[0,.21]],22),P1,1.42,2.66,-.98); put(cy(.17,.17,.40,22),P1,1.42,1.42,-.92); put(tor(.172,.007,5,22),STEEL,1.42,1.50,-.92,undefined,HP); [1.8,2.5].forEach(y=>add(bx(.18,.04,.05),STEEL,1.52,y,-.98)); add(bx(.30,.05,.5),P2,1.42,1.20,-.78);
  put(cy(.055,.055,1.55,16),SOOT,1.44,2.02,1.05); put(cy(.065,.055,.10,16),SOOT,1.44,2.82,1.05); fuse(row(1.5,2.6,10,y=>at(tor(.058,.007,5,16),1.44,y,1.05,HP)),P1); [1.7,2.5].forEach(y=>add(bx(.18,.03,.05),STEEL,1.52,y,1.05)); rod([1.44,1.26,1.05],[1.30,1.0,.70],.05,SOOT,undefined,12); add(bx(.7,.26,.26,.05),SOOT,1.1,.94,.58);
  add(bx(.92,.50,.50,.07),P1,.60,.90,-.96); [.30,.90].forEach(x=>fuse([at(bx(.045,.51,.012),x,.90,-1.214),at(bx(.045,.012,.5),x,1.153,-.96)],STEEL)); put(cy(.05,.055,.05,18),STEEL,.68,1.17,-1.04); add(bx(.9,.05,.4),P2,.60,1.14,-.62);
  add(bx(.56,.42,.42,.02),G,.80,.92,1.0); fuse([-.18,.18].map(k=>at(bx(.03,.08,.014),.80+k,1.04,1.216)),STEEL); fuse([.86,.98].map(y=>at(bx(.46,.012,.01),.80,y,1.213)),P1); [0,1].forEach(i=>put(cy(.11,.11,.52,18),P2,.32,.78+i*.24,.96,undefined,HP)); add(bx(.9,.05,.5),P2,.56,1.14,.78);

  // =====================================================================
  // CARGO BODY: steel floor, four ribbed drop-side leaves a side
  // =====================================================================
  const BF=1.18, BR=-3.88, SH=.56, BW=1.235, LB=BF-BR, MX=(BF+BR)/2, TOP=FL+SH;
  [-.41,.41].forEach(z=>add(bx(LB-.1,.10,.08),P2,MX,1.19,z)); row(BF-.2,BR+.2,8,x=>add(bx(.07,.12,2.3),P2,x,1.30,0)); add(bx(LB,.06,BW*2-.04),P1,MX,FL-.03,0); add(bx(LB-.1,.012,BW*2-.14),PLANK,MX,FL+.006,0); fuse(row(-1.05,1.05,9,z=>at(bx(LB-.12,.006,.014),MX,FL+.014,z)),GAP);
  const lw=(LB-.12)/4;
  SIDES.forEach(s=>{ [0,1,2,3].forEach(i=>{ const x=BF-.06-lw*(i+.5), w=lw-.08, z=s*BW; add(bx(w,SH-.02,.035,.008),i%2?GP:G,x,FL+SH/2,z); fuse([-.19,-.065,.065,.19].map(k=>at(bx(w*.94,.035,.018),x,FL+SH/2+k,z+s*.022)),i%2?GP:G); fuse([-.34,.34].map(k=>at(cy(.014,.014,.1,8),x+k*w,FL,z+s*.022,0,0,HP)),STEEL); });
    [0,1,2,3,4].forEach(i=>{ const x=BF-.04-(LB-.08)*i/4; add(bx(.07,SH+.10,.07,.008),P1,x,FL+SH/2-.02,s*(BW-.005)); add(bx(.05,.10,.02),STEEL,x,TOP-.10,s*(BW+.035)); }); add(bx(LB,.05,.012),P1,MX,FL-.03,s*(BW-.012)); add(bx(LB-.06,.042,.01),TEAM,MX,FL-.033,s*(BW-.005)); [.7,-1.35,-3.5].forEach(x=>add(bx(.07,.035,.014),AMB,x,FL-.09,s*(BW-.03))); });
  add(bx(.035,SH,BW*2-.02,.008),G,BF,FL+SH/2,0);
  { const g=group(BR,0,0); add(bx(.035,SH-.02,BW*2-.1,.008),G,0,FL+SH/2,0,g); fuse([-.19,-.065,.065,.19].map(k=>at(bx(.018,.035,2.25),-.022,FL+SH/2+k,0)),G,g); fuse([-.8,0,.8].map(z=>at(cy(.014,.014,.12,8),-.022,FL,z,HP)),STEEL,g); SIDES.forEach(s=>{ add(bx(.03,.14,.05),STEEL,-.03,TOP-.12,s*1.12,g); cable([[-.02,TOP-.1,s*1.08],[-.05,FL+.24,s*1.0],[-.03,FL+.05,s*1.08]],.008,STEEL,g,12); });
    fuse([-.2,.2].map(k=>rodAt(V(-.05,FL-.02,-.5+k),V(-.05,.92,-.5+k),.012,8)).concat([.94,1.16,1.38].map(y=>rodAt(V(-.05,y,-.7),V(-.05,y,-.3),.012,8)),[-.2,.2].map(k=>rodAt(V(-.05,FL-.04,-.5+k),V(.03,FL-.04,-.5+k),.012,8))),STEEL,g); }

  // ---------- cover: canvas over six bows, sagging between them; the two rear bays are rolled up to show the benches ----------
  const BOWS=row(BF-.02,BR+.06,6,x=>x), CREST=3.27, prof=[];
  { const zs=BW+.012, yt=3.02, r=.20; prof.push([zs+.012,TOP-.14],[zs+.006,TOP+.06],[zs-.006,2.32],[zs-.016,2.60],[zs-.03,yt-r]); for(let i=1;i<=5;i++){ const a=i/5*1.32; prof.push([zs-.03-r+r*Math.cos(a),yt-r+r*Math.sin(a)*1.12]); } [.66,.33,0].forEach(k=>{ const z0=prof[9][0]; prof.push([z0*k,CREST-(CREST-prof[9][1])*k*k]); }); }
  const PR=[...prof,...prof.slice(0,-1).reverse().map(([z,y])=>[-z,y])], N1=PR.length-1, ease=(a,b,v)=>{ const t=Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
  // cloth sheet from x0 back to x1; off = lift, amp = sag between bows, [j0,j1] = part of the profile
  const sheet=(m,x0,x1,n,off=0,amp=1,j0=0,j1=N1)=>{ const P=[],U=[],I=[],w=j1-j0+1;
    for(let i=0;i<=n;i++) for(let j=j0;j<=j1;j++){ const x=x0+(x1-x0)*i/n, u=Math.max(0,Math.min(5,(BOWS[0]-x)/(BOWS[0]-BOWS[5])*5)), [z,y]=PR[j], c=ease(TOP,TOP+.25,y), sag=Math.pow(Math.abs(Math.sin(u*PI)),.8)*amp*c, e=ease(.7,1.15,Math.abs(z)), up=ease(2.6,3.05,y);
      P.push(x, y-.05*sag*up+off*up+.005*c*Math.sin(x*15+j*.8), z-Math.sign(z)*(.045*sag*e-off*e)); U.push(x*.6,y+z); }
    for(let i=0;i<n;i++) for(let j=0;j<w-1;j++){ const a=i*w+j,b=a+w; I.push(a,b+1,b,a,a+1,b+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,m); };
  const XO=BOWS[3]; sheet(TILT,BF+.03,XO,36); sheet(TILT,XO,BR+.02,24,0,1,3,N1-3); BOWS.forEach((x,i)=>i<4?sheet(TILT2,x+.03,x-.03,1,.006,0):sheet(TILT2,x+.03,x-.03,1,.006,0,3,N1-3));
  const wall=(x,m,k=1)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(PR.map(([z,y])=>new THREE.Vector2(-z*k,2+(y-2)*k))),{depth:.012,bevelEnabled:false}); g.rotateY(HP); return add(g,m,x,0,0); };
  wall(BF+.02,TILT2); wall(XO+.02,TILT2,.965); add(bx(.012,.3,.5),RUB,BF+.04,2.55,0); fuse([2.71,2.39].map(y=>at(bx(.014,.03,.56),BF+.044,y,0)),TILT2);
  SIDES.forEach(s=>{ const z=s*(BW+.034), n=21, x1=XO+.04, l=BF-.05-x1; cable(Array.from({length:n},(_,i)=>[BF-.05-l*i/(n-1),TOP-(i%2?.2:.05),z]),.007,ROPE,undefined,70); fuse(row(BF-.05,x1,11,x=>at(cy(.016,.016,.012,10),x,TOP-.05,z-s*.004,HP)),STEEL); fuse(row(BF-.15,x1,10,x=>at(bx(.02,.04,.02),x,TOP-.2,z-s*.01)),STEEL);
    [1,2].forEach(i=>rod([BOWS[i],2.7,s*(BW-.016)],[BOWS[i],TOP-.02,s*(BW+.02)],.006,ROPE,undefined,5));
    // rolled-up side curtain with straps, bare bows, slatted bench back and folding seat
    const rl=XO-BR-.06, rx=(XO+BR)/2; put(cy(.070,.070,rl,14),TILT2,rx,2.60,s*(BW+.012),undefined,0,0,HP); fuse(row(-rl*.42,rl*.42,5,k=>at(tor(.074,.009,5,14),rx+k,2.60,s*(BW+.012),0,HP)),RUB); [XO+.03,BR+.03].forEach(x=>put(cy(.050,.050,.02,12),CANV,x+(x>rx?-.06:.0),2.60,s*(BW+.012),undefined,0,0,HP));
    [3,4,5].forEach(i=>rod([BOWS[i],FL+.02,s*(BW-.04)],[BOWS[i],2.86,s*(BW-.05)],.020,P1,undefined,8));
    fuse([2.08,2.22,2.36].map(y=>at(bx(rl+.02,.085,.022),rx,y,s*(BW-.075))),PLANK); fuse([1.0,1.13,1.26].map(z0=>at(bx(rl,.026,.10),rx,1.86,s*(z0-.14))),PLANK); fuse(row(XO-.25,BR+.25,3,x=>at(bx(.04,.42,.28),x,1.64,s*.98)),P2); });
  // open tail: rolled curtain, end bow
  put(cy(.075,.075,2.2,14),TILT2,BR+.0,3.0,0,undefined,HP); [-.7,0,.7].forEach(z=>{ put(tor(.08,.01,5,14),RUB,BR,3.0,z); add(bx(.012,.26,.03),RUB,BR-.075,2.92,z); });
  { const z=BW-.05; fuse([rodAt(V(BR+.06,TOP-.1,z),V(BR+.06,2.80,z-.02),.020,8),rodAt(V(BR+.06,TOP-.1,-z),V(BR+.06,2.80,-z+.02),.020,8),rodAt(V(BR+.06,2.80,z-.02),V(BR+.06,3.02,z-.22),.020,8),rodAt(V(BR+.06,2.80,-z+.02),V(BR+.06,3.02,-z+.22),.020,8)],P1); }
  // load: crates and rolled bedding between the benches
  [[-3.2,1.58,.12,.72],[-3.18,1.90,.10,.64],[-2.36,1.58,-.10,.66]].forEach(([x,y,z,w],i)=>{ add(bx(w,.30,.48,.01),i%2?P1:P2,x,y,z); fuse([-.25,.25].map(k=>at(bx(.03,.31,.49),x+k,y,z)),PLANK); }); roll(-2.36,1.86,-.10,.70,.12,CANV,undefined,true,3); roll(-3.62,1.56,-.18,.86,.12,CANV2,undefined,false,3);
  { const m=sheet(TEAM,-.95,-1.55,10,.012,1,11,13); m.name='mark'; }

  // ---------- tail: beam, lamps, hitch, plate, tools along the frame ----------
  add(bx(.12,.2,2.3,.012),P2,-3.78,1.02,0); SIDES.forEach(s=>{ add(bx(.05,.13,.4,.01),DARK,-3.86,1.02,s*.9); [[-.12,TAIL],[-.01,AMB],[.1,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.09),m,-3.888,1.02,s*.9+k)); add(bx(.012,.40,.42),RUB,-3.72,.78,s*1.0); add(bx(.1,.3,.06),P2,-3.72,1.22,s*.41); });
  add(bx(.12,.16,.16,.012),STEEL,-3.86,.96,0); put(tor(.055,.02,8,18),STEEL,-3.92,.96,0,undefined,HP); add(bx(.012,.11,.46),PALE,-3.846,1.06,.4); fuse([-.17,-.10,-.03,.04,.11,.18].map((z,i)=>at(bx(.004,.056,i%2?.028:.012),-3.854,1.06,.4+z)),DARK);
  { const z=BW-.02,y=1.24; rod([-3.0,y,z],[-2.0,y,z],.016,WOOD); add(bx(.24,.19,.012),STEEL,-3.12,y,z); rod([-1.7,y,z],[-.7,y,z],.012,STEEL); [-2.7,-2.2,-1.5,-.9].forEach(x=>add(bx(.03,.12,.03),STEEL,x,y+.03,z)); [0,1].forEach(i=>can(.02-i*.20,.82,-1.06,P2,undefined,HP)); add(bx(.46,.04,.40),STEEL,-.08,.81,-1.04); [.10,-.26].forEach(x=>add(bx(.03,.40,.03),STEEL,x,1.0,-.86)); }
  // wheel chocks, air lines along the rails, brake hoses, first-aid box and extinguisher behind the cab, folded shovel on the door side
  SIDES.forEach(s=>{ const q=group(-.10,1.20,s*.60); extrude([[-.14,-.09],[.14,-.09],[-.09,.10]],.14,P2,0,q,.006); cable([[1.4,1.05,s*.49],[.5,1.03,s*.50],[-.6,1.06,s*.49],[-2.2,1.05,s*.49],[-3.4,1.08,s*.49]],.013,RUB); [1.1,.2,-.8,-2.0,-3.2].forEach(x=>add(bx(.03,.06,.04),STEEL,x,1.05,s*.485)); AX.forEach(x=>cable([[x-.30,1.02,s*.48],[x-.24,.88,s*.62],[x-.08,.74,s*.72]],.012,RUB,undefined,10));
    fuse(row(BF-.4,BR+.4,7,x=>at(cy(.012,.012,.12,6),x,1.33,s*(BW-.03),HP)).concat(row(BF-.4,BR+.4,7,x=>at(bx(.02,.05,.02),x,1.31,s*(BW+.03)))),STEEL); });
  put(cy(.060,.060,.34,14),TAIL,1.60,1.46,.72); put(cy(.03,.05,.05,12),DARK,1.60,1.655,.72); add(bx(.05,.05,.16),STEEL,1.60,1.46,.72); add(bx(.10,.18,.26,.01),P1,1.57,1.50,-.55);
  wrapCamo(HC,YR+.3,3.9,3.3,1.1);
}});
