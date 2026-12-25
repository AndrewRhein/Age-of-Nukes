// Ground Master 200: medium-range air-defence radar on a 6x6 army truck, equipment cabin behind the cab, flat tilted antenna on a raised mast.
// T: the turning head with the antenna, origin on the turning axis at the top of the mast. It clears the cab, the cabin and the aerials all the way round.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-gm200', nation:'France', name:'Ground Master 200', role:'Air-defence radar on a truck (6×6)', build(K){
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
  // locker door on a side wall: shadow gap, pressed panel, hinges along the top, two latches. s = outward side
  function locker(x,y,zf,w,h,s,mat,par,ribs=2){
    add(bx(w+.018,h+.018,.008),GAP,x,y,zf+s*.002,par); add(bx(w,h,.022),mat,x,y,zf+s*.01,par);
    if(ribs) fuse((ribs>1?row(-h*.22,h*.22,ribs,k=>k):[0]).map(k=>at(bx(+(w*.8).toFixed(3),.022,.008),x,y+k,zf+s*.024)),mat,par);
    fuse([-.33,.33].flatMap(k=>[at(cy(.012,.012,.09,8),x+k*w,y+h/2+.004,zf+s*.018,0,0,HP),at(bx(.035,.06,.014),x+k*w,y-h/2+.05,zf+s*.026)]),STEEL,par);
  }
  // louvred panel on a side wall
  function louvre(x,y,zf,w,h,n,s,mat,par){
    add(bx(w,h,.01),GAP,x,y,zf+s*.004,par); fuse([at(bx(w+.05,.03,.03),x,y+h/2,zf+s*.012),at(bx(w+.05,.03,.03),x,y-h/2,zf+s*.012),at(bx(.03,h,.03),x-w/2,y,zf+s*.012),at(bx(.03,h,.03),x+w/2,y,zf+s*.012),at(bx(.02,h,.024),x,y,zf+s*.012)],mat,par);
    for(let i=0;i<n;i++) put(bx(w-.02,+(h/n*.62).toFixed(4),.006),mat,x,y-h/2+h*(i+.5)/n,zf+s*.014,par,s*.6);
  }
  const eye=(x,y,z,par,ry=HP)=>put(tor(.034,.01,6,14),STEEL,x,y+.028,z,par,0,ry);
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
    add(bx(1.02,.048,.010),TEAM,3.86,1.80,o*(HW+.038)); add(bx(.64,.048,.010),TEAM,2.86,1.80,o*(HW+.031)); });


  // =====================================================================
  // BEHIND THE CAB: snorkel, silencer, spare wheel lying in its cradle under the deck
  // =====================================================================
  add(bx(6.86,.10,.98),P2,-1.05,BED-.18,0); add(bx(.10,1.05,2.0),DARK,2.36,1.98,0); fuse([1.55,1.85,2.15,2.40].map(y=>at(bx(.08,.05,2.06),2.35,y,0)),RUB);
  put(cy(.10,.10,1.25,18),P1,2.26,2.05,-.98); put(lathe([[.10,0],[.155,.02],[.155,.15],[.12,.19],[0,.21]],20),P1,2.26,2.66,-.98); put(cy(.075,.075,1.45,16),SOOT,2.26,2.06,.99); put(cy(.09,.075,.12,16),SOOT,2.26,2.83,.99); fuse(row(1.5,2.6,9,y=>at(tor(.09,.006,5,16),2.26,y,.99,HP)),P1); [-.98,.99].forEach(z=>fuse([1.6,2.4].map(y=>at(bx(.05,.05,.24),2.32,y,z)),STEEL));
  can(1.02,.98,1.06,P2,undefined,HP); can(1.02,.98,.88,P2,undefined,HP); add(bx(.40,.04,.46),STEEL,1.02,.97,.97); add(bx(.05,.30,.05),STEEL,1.02,1.12,.70);

  // =====================================================================
  // EQUIPMENT CABIN: shelter with corner posts, entry door on the right, lockers on the left, cooling on the roof
  // =====================================================================
  const E0=-.52, E1=2.12, EY=BED-.02, ET=2.94, EM=(E0+E1)/2, EL=E1-E0, EZ=1.225;
  loft([[EY,E0,E1,EZ,.03],[ET-.05,E0,E1,EZ,.03],[ET,E0+.05,E1-.05,EZ-.05,.03]],G,undefined,2);
  SIDES.forEach(s=>{ const z=s*EZ;
    [E0+.05,E1-.05].forEach(x=>{ add(bx(.09,ET-EY-.05,.022,.004),P1,x,(EY+ET)/2-.02,z+s*.006); [EY+.07,ET-.10].forEach(y=>{ add(bx(.15,.13,.05,.008),P2,x+(x<EM?.03:-.03),y,z+s*.004); put(cy(.026,.026,.008,10),GAP,x+(x<EM?.03:-.03),y,z+s*.030,undefined,HP); }); });
    fuse([EY+.045,ET-.07].map(y=>at(bx(EL-.16,.07,.022),EM,y,z+s*.006)),P1); bolts(row(E0+.2,E1-.2,18,x=>[x,ET-.07,z+s*.020]).concat(row(E0+.2,E1-.2,18,x=>[x,EY+.045,z+s*.020])),'z',STEEL,undefined,.009);
    add(bx(EL-.22,.045,.010),TEAM,EM,1.80,z+s*.026); add(bx(EL-.20,.055,.024),P1,EM,1.80,z+s*.010);
    if(s>0){ locker(.52,2.16,z,.70,1.26,s,G,undefined,0); add(bx(.34,.26,.016),RUB,.52,2.52,z+s*.024); add(bx(.29,.21,.012),GLASS,.52,2.52,z+s*.030); grab([.26,1.96,z+s*.02],[.26,2.20,z+s*.02],[0,0,s*.045],STEEL); fuse([1.75,2.16,2.58].map(y=>at(cy(.022,.022,.13,10),.88,y,z+s*.024)),STEEL);
      louvre(1.50,2.42,z,.70,.62,9,s,P1); locker(1.50,1.62,z,.72,.24,s,GP,undefined,0); locker(-.14,2.28,z,.46,.72,s,GP,undefined,2); locker(-.14,1.62,z,.46,.24,s,GP,undefined,0);
      fuse([-.18,.18].map(k=>rodAt(V(.52+k,EY,s*1.31),V(.52+k,.62,s*1.31),.014,8)).concat(row(.68,1.34,4,y=>rodAt(V(.34,y,s*1.31),V(.70,y,s*1.31),.013,8)),[-.18,.18].map(k=>rodAt(V(.52+k,EY,s*1.31),V(.52+k,EY,s*1.18),.013,8))),STEEL); }
    else { [1.60,.80,.0].forEach((x,i)=>{ locker(x,2.33,z,.72,.74,s,i%2?GP:G,undefined,i===1?0:3); locker(x,1.62,z,.72,.24,s,i%2?G:GP,undefined,0); }); louvre(.80,2.33,z+s*.018,.54,.52,8,s,P1);
      // cable sockets behind a flap
      add(bx(.46,.26,.05,.006),P2,E0+.36,1.16,-1.17); fuse(row(-.15,.15,4,k=>at(cy(.035,.035,.05,12),E0+.36+k,1.17,-1.205,HP)),STEEL); add(bx(.10,.20,.10),P2,E0+.36,1.36,-1.14); } });
  // roof: cooling unit with two fans, hatch, team panel, lifting eyes
  { const g=group(1.42,ET,0); add(bx(1.02,.16,1.90,.025),G,0,.07,0,g); [-.48,.48].forEach(z=>{ put(cy(.33,.35,.04,28),P1,0,.165,z,g); put(cy(.30,.30,.014,26),GAP,0,.186,z,g); fuse([.08,.16,.24].map(r=>at(tor(r,.005,5,24),0,.194,z,HP)).concat([0,1,2,3].map(i=>at(bx(.60,.008,.010),0,.194,z,0,i*PI/4))),STEEL,g); }); SIDES.forEach(s=>fuse(row(-.42,.42,10,x=>at(bx(.05,.09,.012),x,.07,s*.955)),GAP,g)); }
  hatch(.42,ET-.01,.66,.25,GP); panel(.42,ET-.004,-.62,.62,.72,GP); cloth(.46,.56,TEAM,.42,ET+.030,-.62,undefined,0,.002); fuse(row(-1.08,1.08,11,z=>at(bx(.05,.012,.05),-.05,ET,z)),P1);
  SIDES.forEach(s=>[E0+.16,E1-.10].forEach(x=>eye(x,ET-.012,s*1.10)));
  // rear wall of the cabin: rungs and a cable drum
  fuse([1.72,2.02,2.32,2.62].map(y=>at(bx(.05,.022,.32),E0-.05,y,.92)).concat([1.72,2.02,2.32,2.62].flatMap(y=>[-.15,.15].map(k=>at(bx(.06,.022,.022),E0-.03,y,.92+k)))),STEEL);
  { const g=group(E0-.20,BED+.46,-.78); put(cy(.25,.25,.34,22),RUB,0,0,0,g,HP); SIDES.forEach(s=>{ put(cy(.33,.33,.022,24),P1,0,0,s*.19,g,HP); fuse([0,1,2].map(i=>at(bx(.60,.04,.012),0,0,s*.206,0,0,i*PI/3)),P2,g); beam([-.18,-.46,s*.24],[0,0,s*.24],.045,.03,STEEL,g); beam([.18,-.46,s*.24],[0,0,s*.24],.045,.03,STEEL,g); }); fuse([.10,-.02,-.14].map(k=>at(tor(.252,.013,6,24),0,0,k)),DARK,g); put(cy(.022,.022,.56,10),STEEL,0,0,0,g,HP); }

  // =====================================================================
  // REAR DECK: tread plate, generator, stowed levelling jacks, mudguards, tail
  // =====================================================================
  const B0=-4.52, DM=(B0+E0)/2, DL=E0-B0;
  add(bx(DL,.060,2.42,.010),P2,DM,BED-.03,0); fuse(row(-.75,-4.4,26,x=>at(bx(.018,.010,2.30),x,BED+.004,0)),P1); fuse([1.9,.9,0,-.7,-2.13,-3.55,-4.4].map(x=>at(bx(.10,.16,2.30),x,BED-.13,0)),P2);
  SIDES.forEach(sd=>{ const z=sd*1.02;
    add(bx(DL,.13,.05,.006),G,DM,BED-.055,sd*1.20); add(bx(DL-.10,.042,.010),TEAM,DM,BED-.035,sd*1.226); bolts(row(B0+.1,E0-.1,24,x=>[x,BED-.085,sd*1.225]),'z',STEEL,undefined,.010);
    add(bx(3.12,.030,.42,.006),P1,-2.14,BED-.17,z); put(bx(.34,.028,.42,.004),P1,-.46,BED-.26,z,undefined,0,0,-.62); put(bx(.022,.50,.40,.004),RUB,-3.72,.98,z,undefined,0,0,-.04); put(bx(.022,.42,.40,.004),RUB,-.60,.90,z,undefined,0,0,.04); [-1.42,-2.84].forEach(x=>add(bx(.05,.14,.05),STEEL,x,BED-.13,sd*.95));
    // levelling jacks: cross tube, ram, foot; stowed up
    [2.26,-4.14].forEach(x=>{ add(bx(.20,.18,.72,.012),P2,x,1.17,sd*.76); put(cy(.088,.088,.74,18),P1,x,1.10,sd*1.12); put(cy(.102,.102,.05,18),P2,x,1.47,sd*1.12); put(cy(.102,.102,.05,18),P2,x,.75,sd*1.12); put(cy(.056,.056,.16,14),LAMP,x,.67,sd*1.12); put(lathe([[0,0],[.17,0],[.17,.025],[.07,.07],[0,.07]],22),P2,x,.53,sd*1.12); bolts(Array.from({length:6},(_,i)=>[x+Math.cos(i*PI/3)*.13,.565,sd*1.12+Math.sin(i*PI/3)*.13]),'y',STEEL,undefined,.010); cable([[x-.06,1.36,sd*1.04],[x-.16,1.42,sd*.90],[x-.10,1.28,sd*.62]],.013,RUB,undefined,14); });
    // guard rail along the deck edge
    fuse([rodAt(V(-3.30,BED+.42,sd*1.17),V(-1.0,BED+.42,sd*1.17),.013,8),rodAt(V(-3.30,BED+.21,sd*1.17),V(-1.0,BED+.21,sd*1.17),.010,8),...[-3.30,-2.53,-1.77,-1.0].map(x=>rodAt(V(x,BED-.02,sd*1.17),V(x,BED+.42,sd*1.17),.013,8))],STEEL);
    { const x=-4.56; add(bx(.08,.22,.36,.012),P1,x,1.12,sd*.98); add(bx(.10,.20,.10),P1,x+.05,1.26,sd*.86); [[-.11,TAIL],[0,M(0x5a3d20,{roughness:.4})],[.11,LAMP]].forEach(([k,m])=>put(cy(.042,.042,.02,16),m,x-.048,1.13,sd*.98+sd*k,undefined,0,0,HP)); fuse([-.055,.055].map(k=>at(bx(.010,.010,.35),x-.080,1.13+k,sd*.98)).concat([-.17,0,.17].map(k=>at(bx(.05,.13,.010),x-.064,1.13,sd*.98+k))),STEEL); }
    hook(-4.56,1.06,sd*.46,-1,P2); });
  add(bx(.14,.22,1.10,.01),P2,-4.47,1.08,0); add(bx(.008,.10,.44),PALE,-4.566,1.27,0); fuse([-.17,-.10,-.03,.04,.11,.18].map((z,i)=>at(bx(.004,.056,i%2?.028:.012),-4.571,1.27,z)),DARK);
  fuse([-.17,.17].map(k=>rodAt(V(-4.58,.60,-.62+k*.0+k),V(-4.58,1.42,-.62+k),.013,8)).concat(row(.68,1.32,3,y=>rodAt(V(-4.58,y,-.79),V(-4.58,y,-.45),.012,8)),[-.17,.17].map(k=>rodAt(V(-4.58,1.40,-.62+k),V(-4.50,1.40,-.62+k),.012,8))),STEEL);
  // generator set across the tail
  { const g=group(-3.94,BED,0); add(bx(.98,.78,1.92,.025),G,0,.39,0,g); add(bx(1.00,.03,1.94,.008),GP,0,.785,0,g); grille(.08,.80,.42,.62,.78,9,P1,g); put(cy(.065,.065,.16,16),SOOT,-.28,.86,-.55,g); put(cy(.08,.08,.02,16),P2,-.28,.94,-.55,g); panel(.14,.80,-.44,.46,.52,GP,g);
    SIDES.forEach(s=>{ louvre(.02,.42,s*.96,.68,.46,7,s,P1,g); }); [-.60,0,.60].forEach(z=>{ add(bx(.012,.56,.52),GAP,-.486,.40,z,g); add(bx(.024,.54,.50,.005),z?G:GP,-.496,.40,z,g); fuse([-.17,.17].map(k=>at(bx(.016,.08,.03),-.512,.60,z+k)),STEEL,g); fuse([.30,.44].map(y=>at(bx(.010,.014,.38),-.510,y,z)),P1,g); }); }
  // cab roof: crew hatch, ventilator, folded camouflage net, work lamps, amber beacon
  { const y=YR+.02; hatch(3.42,y,.56,.27,GP,undefined,PI); panel(3.98,y+.006,0,.40,.80,GP); add(bx(.44,.10,.44,.02),GP,3.42,y+.055,-.56); fuse(row(-.15,.15,5,k=>at(bx(.05,.012,.38),3.42+k,y+.110,-.56)),GAP);
    roll(2.84,y+.095,-.02,1.50,.085,CANV,undefined,false,4); SIDES.forEach(s=>{ [4.30,2.56].forEach(x=>put(tor(.040,.013,6,14),STEEL,x,y+.035,s*.98,undefined,0,HP)); add(bx(.09,.09,.17,.012),DARK,4.42,y+.055,s*.76); add(bx(.012,.065,.14),LAMP,4.468,y+.055,s*.76); }); put(cy(.055,.06,.05,14),DARK,4.10,y+.04,.92); put(cy(.045,.05,.08,14),M(0x7a4d1c,{roughness:.4}),4.10,y+.10,.92); }
  // whip aerials low on the cab's rear corners, below the turning antenna
  SIDES.forEach(s=>whip(2.60,YR+.03,s*.92,.95)); whip(E0+.12,ET-.01,-1.04,.55);

  // =====================================================================
  // MAST: tilt frame, two square sections, side rams, cable chain. Fixed to the deck
  // =====================================================================
  const MX=-2.12, MT=3.28;
  add(bx(1.10,.10,1.30,.012),P1,MX,BED+.04,0); bolts([-.48,.48].flatMap(a=>row(-.56,.56,6,z=>[MX+a,BED+.098,z])),'y',STEEL,undefined,.016);
  SIDES.forEach(s=>{ extrude([[MX-.46,BED+.06],[MX+.46,BED+.06],[MX+.36,BED+.92],[MX-.30,BED+.92]],.07,P1,s*.44,undefined,.012); extrude([[MX-.30,BED+.16],[MX+.30,BED+.16],[MX+.24,BED+.62],[MX-.20,BED+.62]],.020,GP,s*.484,undefined,.004); put(cy(.13,.13,.07,22),P2,MX,BED+.74,s*.50,undefined,HP); put(cy(.075,.075,.10,18),STEEL,MX,BED+.74,s*.52,undefined,HP); bolts(Array.from({length:8},(_,i)=>[MX+Math.cos(i*PI/4)*.105,BED+.74+Math.sin(i*PI/4)*.105,s*.538]),'z',STEEL,undefined,.011);
    // tilt rams from the deck up to the mast
    put(cy(.07,.07,.18,16),STEEL,MX+.88,BED+.14,s*.30,undefined,HP); add(bx(.22,.14,.24,.01),P1,MX+.88,BED+.06,s*.30); rod([MX+.88,BED+.14,s*.30],[MX+.55,BED+.86,s*.30],.062,P1,undefined,14); rod([MX+.55,BED+.86,s*.30],[MX+.33,BED+1.34,s*.30],.036,LAMP,undefined,12); add(bx(.14,.14,.16,.01),P2,MX+.30,BED+1.36,s*.28); });
  add(bx(.62,1.52,.66,.03),G,MX,BED+.86,0); add(bx(.66,.09,.70,.012),P1,MX,BED+1.62,0); add(bx(.48,.44,.52,.025),GP,MX,3.04,0); fuse([.42,.80,1.18].map(y=>at(bx(.64,.035,.68),MX,BED+y,0)),P1);
  SIDES.forEach(s=>{ bolts([.32,.62,.98,1.32].flatMap(y=>[-.22,.22].map(x=>[MX+x,BED+y,s*.336])),'z',STEEL,undefined,.012); }); cable([[MX-.36,BED+.10,-.16],[MX-.46,BED+.50,-.16],[MX-.36,BED+1.0,-.16],[MX-.42,BED+1.5,-.16],[MX-.27,3.14,-.12]],.034,RUB,undefined,26); cable([[MX-.36,BED+.10,-.04],[MX-.48,BED+.56,-.04],[MX-.37,BED+1.05,-.04],[MX-.41,BED+1.5,-.04],[MX-.27,3.14,-.02]],.024,RUB,undefined,26); fuse([.30,.92,1.44].map(y=>at(bx(.10,.05,.28),MX-.34,BED+y,-.10)),STEEL);
  put(cy(.40,.34,.10,30),P1,MX,MT-.03,0); bolts(Array.from({length:16},(_,i)=>[MX+Math.cos(i*PI/8)*.37,MT+.022,Math.sin(i*PI/8)*.37]),'y',STEEL,undefined,.012);

  // =====================================================================
  // TURNING HEAD: rotary joint, yoke, flat antenna leaning back, interrogator bar along the top
  // =====================================================================
  const T=group(MX,MT,0); T.userData.part='T';
  put(cy(.33,.33,.10,30),GAP,0,.05,0,T); put(cy(.37,.40,.16,30),G,0,.15,0,T); fuse([.10,.20].map(y=>at(tor(.392,.012,6,30),0,y,0,HP)),P1,T); add(bx(.62,.14,1.10,.02),P1,.02,.28,0,T);
  SIDES.forEach(s=>{ extrude([[-.30,.30],[.32,.30],[.40,.62],[.30,.76],[.14,.74],[-.22,.44]],.08,G,s*.50,T,.012); put(cy(.10,.10,.06,20),P2,.28,.62,s*.56,T,HP); put(cy(.055,.055,.09,16),STEEL,.28,.62,s*.57,T,HP); });
  put(cy(.05,.05,1.12,16),STEEL,.28,.62,0,T,HP); add(bx(.34,.30,.62,.02),GP,-.20,.48,0,T); add(bx(.012,.20,.46),GAP,-.374,.48,0,T); fuse(row(.41,.55,5,y=>at(bx(.02,.010,.45),-.382,y,0)),P1,T);
  const LEAN=.30, AW=1.55, AH=1.30, AN=group(.28,.62,0,T); AN.rotation.z=LEAN;            // authored upright, x = 0 is the hinge plane, front face at x = .30
  const FACE=paint('#666d50',{roughness:.62}), Y0=.02, YC=Y0+AH, FX=.30;
  add(bx(.26,AH*2,AW*2,.03),G,FX-.13,YC,0,AN);                                                   // antenna body
  add(bx(.020,AH*2-.18,AW*2-.18,.004),GAP,FX+.004,YC,0,AN); add(bx(.030,AH*2-.22,AW*2-.22,.010),FACE,FX+.012,YC,0,AN);   // radome sheet in its bolted frame
  fuse([-.5,0,.5].map(k=>at(bx(.006,.012,AW*2-.24),FX+.026,YC+k*AH*1.16,0)).concat([-1,1].map(k=>at(bx(.006,AH*2-.24,.012),FX+.026,YC,k*.48))),P2,AN);
  bolts(row(-AW+.05,AW-.05,22,z=>[FX+.006,Y0+.045,z]).concat(row(-AW+.05,AW-.05,22,z=>[FX+.006,Y0+AH*2-.045,z])).concat([-1,1].flatMap(k=>row(Y0+.15,Y0+AH*2-.15,17,y=>[FX+.006,y,k*(AW-.045)]))),'x',STEEL,AN,.011);
  // back: ribs, electronics modules with cooling fins, fans, ducts, harness
  fuse([-AW+.06,-.98,-.42,.42,.98,AW-.06].map(z=>at(bx(.12,AH*2-.04,.07),-.01,YC,z)).concat([.08,.92,1.72,2.52].map(y=>at(bx(.12,.08,AW*2-.05),-.01,Y0+y,0))),P1,AN);
  [-1.24,-.70,.70,1.24].forEach((z,i)=>[.50,1.32,2.12].forEach((y,j)=>{ const w=i%3?.50:.44; add(bx(.16,.70,w,.010),(i+j)%2?GP:G,-.02,Y0+y,z,AN); fuse(row(-.28,.28,9,k=>at(bx(.03,.022,w-.08),-.110,Y0+y+k,z)),P2,AN); }));
  add(bx(.26,1.10,.74,.02),G,-.06,Y0+1.30,0,AN); [.98,1.62].forEach(y=>{ put(cy(.25,.27,.05,26),P1,-.205,Y0+y,0,AN,0,0,HP); put(cy(.225,.225,.014,24),GAP,-.232,Y0+y,0,AN,0,0,HP); fuse([.07,.14,.20].map(r=>at(tor(r,.005,5,22),-.240,Y0+y,0,0,HP)).concat([0,1,2].map(i=>at(bx(.012,.010,.44),-.240,Y0+y,0,i*PI/3))),STEEL,AN); });
  add(bx(.20,.56,.74,.02),GP,-.03,Y0+2.18,0,AN); fuse([-.20,0,.20].map(k=>at(bx(.03,.07,.05),-.142,Y0+2.18+k*.6,k*1.4)),STEEL,AN); SIDES.forEach(s=>{ cable([[-.12,Y0+.10,s*.12],[-.18,Y0+.42,s*.38],[-.16,Y0+1.2,s*.42],[-.16,Y0+2.2,s*.42],[-.10,Y0+2.5,s*.30]],.018,RUB,AN,24); cable([[-.14,Y0+.92,s*.42],[-.17,Y0+.96,s*.80],[-.16,Y0+.92,s*1.40]],.013,RUB,AN,14);
    add(bx(.24,.16,.12,.01),P2,.02,.04,s*.50,AN); beam([-.05,Y0+.86,s*.50],[-.05,Y0+.12,s*.50],.09,.07,P1,AN);
    // side faces: lifting handles, team line
    add(bx(.045,AH*1.5,.010),TEAM,FX-.10,YC,s*(AW+.004),AN); [.55,2.05].forEach(y=>{ grab([FX-.19,Y0+y-.11,s*AW],[FX-.19,Y0+y+.11,s*AW],[0,0,s*.05],STEEL,AN); put(cy(.04,.04,.05,14),STEEL,FX-.19,Y0+y+.28,s*(AW+.01),AN,HP); }); });
  // interrogator array: narrow bar on short posts above the main face, with its row of cover plates
  { const y=Y0+AH*2+.17; fuse([-1.05,-.35,.35,1.05].map(z=>at(bx(.10,.16,.09),FX-.14,y-.13,z)),P1,AN); add(bx(.20,.24,2.56,.02),G,FX-.13,y+.04,0,AN); add(bx(.016,.18,2.46,.004),FACE,FX-.022,y+.04,0,AN); fuse(row(-1.10,1.10,11,z=>at(bx(.008,.17,.010),FX-.012,y+.04,z)),P2,AN); add(bx(.12,.010,.80),TEAM,FX-.13,y+.166,0,AN); [-1.05,1.05].forEach(z=>eye(FX-.13,y+.155,z,AN)); }
  // tilt rams behind the panel
  SIDES.forEach(s=>{ rod([-.26,.36,s*.42],[-.24,.86,s*.45],.045,P1,T,12); rod([-.24,.86,s*.45],[-.115,1.22,s*.47],.026,LAMP,T,10); put(cy(.05,.05,.10,14),STEEL,-.26,.38,s*.42,T,HP); });
  wrapCamo(HW,YR+.3,4.8,5.5,2.6);
}});
