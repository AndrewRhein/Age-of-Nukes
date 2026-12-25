// Ro'em (SIGMA 155): 155 mm L/52 howitzer on a 10x10 armoured truck, tall unmanned box turret over the three rear axles, barrel level over the cab, outriggers folded.
// T: the turret on its ring. GN: gun and cradle, origin at the trunnion.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'il-roem', nation:'Israel', name:"Ro'em", role:'Self-propelled 155 mm howitzer with an unmanned turret (10×10)', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K;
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
  const LINK = M(0x37332c, {roughness:.86, metalness:.12}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x5f5b45, {roughness:.95}), CANV2 = paint(0x676349, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);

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
  // plain Sinai grey: body, small parts, anti-slip deck patches a shade darker, running gear
  const G = paint('#7a765c'), P1 = paint('#6d6950'), GP = paint('#75715a'), SLIP = paint('#58564a', {roughness:.98}), W = paint('#6d6950');
  const P2 = P1, PS = paint('#7a765c', {flatShading:false});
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
  // wheel arch outline (flattened circle) from belly line to belly line
  const archOf=(WR,YB)=>(cx,r,y0=YB)=>{ const q=[], t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.76; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  // axle: differential, half shaft, wishbones, coil spring
  function axle(cx,WR,WZ,k=1){ put(lathe([[0,-.20],[.12,-.18],[.19,-.06],[.19,.06],[.12,.18],[0,.20]],20),W,cx,WR+.05,0,undefined,HP);
    SIDES.forEach(sd=>{ rod([cx,WR+.05,sd*.14],[cx,WR,sd*(WZ-.14)],.040,STEEL,undefined,12); put(cy(.12,.145,.22,18),W,cx,WR,sd*(WZ-.215),undefined,HP);
      [-1,1].forEach(q=>{ beam([cx+q*.22,WR-.03,sd*.42],[cx,WR-.135,sd*(WZ-.20)],.07,.09,W); beam([cx+q*.16,WR+.28,sd*.44],[cx,WR+.175,sd*(WZ-.215)],.055,.08,W); });
      rod([cx-.07,WR-.085,sd*(WZ-.335)],[cx-.07,WR+.595,sd*(WZ-.435)],.042,STEEL,undefined,12); fuse(Array.from({length:7},(_,i)=>at(tor(.080,.015,6,14),cx-.07,WR+.095+i*.062,sd*(WZ-.36-i*.009),HP+.1)),W); }); }
  // ---------- faceted armour: solids between two outlines in space, plates laid on any flat face ----------
  function solid(B,T0,mat,par){ const n=B.length, c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); if(u.lengthSq()<1e-12) return; w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // face = four corners [bottom start, bottom end, top end, top start]; inside = any point behind it
  function facet(q,inside){ const Q=q.map(p=>V(...p)), X=Q[1].clone().sub(Q[0]).normalize(), N=X.clone().cross(Q[3].clone().sub(Q[0])).normalize(); if(N.dot(Q[0].clone().sub(V(...inside)))<0) N.negate(); const Y=N.clone().cross(X).normalize(); if(Y.dot(Q[3].clone().sub(Q[0]))<0) Y.negate();
    const pt=(u,v,h=0)=>Q[0].clone().lerp(Q[1],u).lerp(Q[3].clone().lerp(Q[2],u),v).addScaledVector(N,h);
    return {N,X,Y,pt}; }
  // armour plate of thickness th over part of a facet, chamfered, with a dark joint under it and bolts at the corners
  function tile(F,u0,u1,v0,v1,th,mat,par,o={}){ const gap=o.gap===undefined?.012:o.gap, h0=o.h||0, c=[[u0,v0],[u1,v0],[u1,v1],[u0,v1]].map(([u,v])=>F.pt(u,v)), m=c.reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.25);
    const ins=(k,h)=>c.map(p=>{ const d=m.clone().sub(p), l=d.length(); return p.clone().addScaledVector(d,k*1.4/l).addScaledVector(F.N,h); });
    if(!o.nogap) solid(ins(gap*.2,h0-.01),ins(gap*.2,h0+.004),GAP,par);
    solid(ins(gap,h0-.01),ins(gap,h0+th*.6),mat,par); solid(ins(gap,h0+th*.6),ins(gap+Math.min(.014,th*.5),h0+th),mat,par);
    if(o.bolts!==0) boltsN(ins(gap+(o.bi||.055),h0+th+.004),F.N,o.br||.016,par);
    return {m, at:(a,b,h=0)=>m.clone().addScaledVector(F.X,a).addScaledVector(F.Y,b).addScaledVector(F.N,h0+th+h)}; }
  // bolt heads standing on direction N
  const boltsN=(pts,N,r,par,mat=STEEL)=>{ const q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),N); return fuse(pts.map(p=>({g:cy(r,r,.018,6),m:new THREE.Matrix4().compose(p,q,V(1,1,1))})),mat,par); };
  // group whose +x runs along the facet, +y stands out of it
  function onFacet(F,p,par){ const g=group(p.x,p.y,p.z,par), Z=F.X.clone().cross(F.N); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(F.X,F.N,Z)); return g; }
  // soft kit: stuffed bag or bundled net, straps round it
  function bag(x,y,z,l,h,w,mat,par,ry=0,straps=2,amp=.03){ const g=group(x,y,z,par); g.rotation.y=ry; const b=new THREE.BoxGeometry(l,h,w,8,5,6), p=b.attributes.position, s=(x*7+z*3)%6;
    for(let i=0;i<p.count;i++){ const a=p.getX(i)/(l/2), c=p.getY(i)/(h/2), d=p.getZ(i)/(w/2), k=1/Math.pow(Math.pow(Math.abs(a),5)+Math.pow(Math.abs(c),5)+Math.pow(Math.abs(d),5),.2)*Math.max(Math.abs(a),Math.abs(c),Math.abs(d)); const n=1-amp+amp*Math.sin(a*4.1+s)*Math.cos(d*3.7+c*2.3+s)*1.6; p.setXYZ(i,a*k*n*l/2,c*k*n*h/2,d*k*n*w/2); }
    b.computeVertexNormals(); add(b,mat,0,h/2,0,g); if(straps){ const c=Array.from({length:21},(_,i)=>{ const t=i/20*PI*2, u=Math.cos(t), v=Math.sin(t), k=1/Math.pow(Math.pow(Math.abs(u),5)+Math.pow(Math.abs(v),5),.2); return V(0,h/2+v*k*h*.497,u*k*w*.497); }); const G1=row(-l*.27,l*.27,Math.max(2,straps),k=>k).flatMap(k=>c.slice(0,-1).map((p,i)=>{ const q=c[i+1], m=p.clone().add(q).multiplyScalar(.5), d=q.clone().sub(p); return at(bx(.03,.014,.075),k,m.y,m.z,-Math.atan2(d.y,d.z),0,0); })); fuse(G1,RUB,g); } return g; }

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
  const AMB = M(0x5a3d20,{roughness:.4});
  // flat plate cut to an outline in the x-y plane, thickness d along z
  const cut=(p,d,holes=[])=>{ const s=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1]))); holes.forEach(h=>s.holes.push(h)); const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}); g.translate(0,0,-d/2); return g; };
  // =====================================================================
  // HEAVY TRUCK (shared by the launcher, the missile battery, the radar and the howitzer): ladder frame, paired driven axles, forward cab
  // =====================================================================
  const WR=.665, WZ=1.045, BED=1.50, P3=paint('#646049');
  const WH=makeWheel({r:WR,w:.42,rim:.29,hub:1.0,lugs:20,studs:14,wm:W,face:.08});
  // AX axles front to back, st = how many of them steer, x0/x1 frame ends
  function chassis(AX,st,x0,x1){ const L=x1-x0, xm=(x0+x1)/2, R=AX.slice(st);
    SIDES.forEach(s=>{ add(bx(L,.26,.09,.012),P3,xm,1.14,s*.43); fuse([1.268,1.012].map(y=>at(bx(L,.018,.16),xm,y,s*.41)),P3); bolts(row(x0+.2,x1-.2,34,x=>[x,1.19,s*.478]).concat(row(x0+.3,x1-.3,17,x=>[x,1.08,s*.478])),'z',STEEL,undefined,.013); });
    fuse(row(x0+.06,x1-.1,9,x=>at(bx(.12,.22,.84),x,1.14,0)),P3); add(bx(1.6,.56,.62,.03),DARK,AX[0]-.35,1.02,0); add(bx(.70,.42,.54,.04),W,(AX[st-1]+AX[st])/2+.5,.88,0); rod([AX[0]-.3,.86,0],[R[R.length-1],.74,0],.055,STEEL,undefined,12);
    AX.forEach((cx,k)=>{ put(lathe([[0,-.24],[.13,-.21],[.21,-.06],[.21,.06],[.13,.21],[0,.24]],20),W,cx,WR+.03,k<st?-.10:.05,undefined,HP);
      SIDES.forEach(s=>{ placeWheel(WH,cx,s*WZ,s,undefined,0,(k+(s>0?1:0))*HP); put(cy(.085,.11,.66,16),W,cx,WR+.02,s*.50,undefined,HP); put(cy(.15,.17,.14,18),STEEL,cx,WR,s*.80,undefined,HP);
        if(k<st){ fuse([0,1,2,3].map(i=>at(bx(1.24-i*.25,.024,.09),cx,.84+i*.026,s*.54)),STEEL); [-.59,.59].forEach(q=>beam([cx+q,.84,s*.54],[cx+q*.98,1.06,s*.50],.05,.07,STEEL)); [-.09,.09].forEach(q=>add(bx(.03,.30,.13),STEEL,cx+q,.82,s*.54)); rod([cx+.20,.70,s*.64],[cx+.30,1.20,s*.50],.038,STEEL,undefined,12); }
        cable([[cx-.30,1.06,s*.49],[cx-.24,.92,s*.63],[cx-.08,.77,s*.73]],.012,RUB,undefined,10); }); });
    for(let i=0;i<R.length-1;i++){ const m=(R[i]+R[i+1])/2, d=R[i]-R[i+1]; SIDES.forEach(s=>{ fuse([0,1,2,3,4].map(k=>at(bx(d+.06-k*.24,.026,.10),m,.84+k*.028,s*.56)),STEEL); add(bx(.26,.24,.16,.02),W,m,1.02,s*.53); [R[i],R[i+1]].forEach(x=>{ add(bx(.18,.16,.14,.01),STEEL,x,.80,s*.57); beam([m,.74,s*.64],[x,.62,s*.64],.06,.05,W); }); }); }
    SIDES.forEach(s=>{ cable([[x1-.6,1.08,s*.492],[1.0,1.06,s*.50],[-1.0,1.09,s*.492],[x0+.4,1.07,s*.492]],.014,RUB); fuse(row(x1-1,x0+.6,6,x=>at(bx(.03,.06,.04),x,1.08,s*.488)),STEEL); }); }
  // curved mudguard over one or more wheels, with stays and a rubber flap behind
  function guard(xa,xb,y,flap=true){ SIDES.forEach(s=>{ const p=[[xa,1.02],[xa-.07,y-.16],[xa-.20,y],[xb+.20,y],[xb+.07,y-.16],[xb,1.02]], q=p.slice().reverse().map(([x,v],i)=>[x+(i<2?.018:i>3?-.018:0),v-(i>1&&i<4?.018:.006)]); extrude([...p,...q],.46,P1,s*1.045,undefined,0); fuse([[xa-.09,1.24],[xb+.09,1.24]].map(([x,v])=>at(bx(.05,.05,.44),x,v,s*.68)),STEEL); bolts(row(xa-.24,xb+.24,Math.max(4,Math.round((xa-xb)/.4)),x=>[x,y+.004,s*1.20]),'y',STEEL,undefined,.010); if(flap) put(bx(.022,.44,.42,.004),RUB,xb-.006,.86,s*1.045,undefined,0,0,-.04); }); }
  // levelling leg: cross tube, ram, foot, stowed up
  function leg(x,z0=1.13,b=.72){ SIDES.forEach(s=>{ add(bx(.20,.18,b,.012),P3,x,1.18,s*(z0-b/2)); put(cy(.090,.090,.76,18),P1,x,1.12,s*z0); [1.49,.76].forEach(y=>put(cy(.104,.104,.05,18),P3,x,y,s*z0)); put(cy(.056,.056,.16,14),LAMP,x,.67,s*z0); put(lathe([[0,0],[.18,0],[.18,.025],[.07,.07],[0,.07]],22),P3,x,.53,s*z0); bolts(Array.from({length:6},(_,i)=>[x+Math.cos(i*PI/3)*.135,.565,s*z0+Math.sin(i*PI/3)*.135]),'y',STEEL,undefined,.010); cable([[x-.06,1.38,s*(z0-.08)],[x-.17,1.42,s*(z0-.24)],[x-.10,1.26,s*(z0-.50)]],.013,RUB,undefined,14); }); }
  // hinged box locker hung under the bed edge, door on the outer face
  function chest(x,l,s,y=.98,h=.56,m=G){ add(bx(l,h,.52,.02),m,x,y,s*.98); locker(x,y,s*1.24,l-.06,h-.06,s,GP,undefined,2); grab([x-.07,y-.05,s*1.26],[x+.07,y-.05,s*1.26],[0,0,s*.03],STEEL); fuse([-.34,.34].map(k=>at(bx(.06,.10,.30),x+k*l,1.25,s*.70)),STEEL); }
  function tank(x,l,s){ add(bx(l,.52,.54,.06),P1,x,.96,s*.96); fuse([-.32,.32].flatMap(k=>[at(bx(.05,.535,.555),x+k*l,.96,s*.96),at(bx(.05,.12,.30),x+k*l,1.24,s*.66)]),STEEL); put(cy(.055,.055,.05,16),DARK,x+l*.36,1.23,s*1.06); rod([x-l/2-.02,.68,s*1.235],[x+l/2+.02,.68,s*1.235],.014,STEEL); }
  // bed: steel floor with tread bars, side rail with stripe, cross beams
  function bed(xa,xb,stripe=true){ const m=(xa+xb)/2, L=xa-xb; add(bx(L,.060,2.46,.010),P1,m,BED-.03,0); add(bx(L,.16,.94),P3,m,BED-.13,0); fuse(row(xa-.12,xb+.12,Math.round(L/.14),x=>at(bx(.018,.010,2.32),x,BED+.004,0)),P3); fuse(row(xa-.1,xb+.1,Math.round(L/.75),x=>at(bx(.10,.15,2.34),x,BED-.13,0)),P3);
    SIDES.forEach(s=>{ add(bx(L,.13,.05,.006),G,m,BED-.055,s*1.235); if(stripe) add(bx(L-.10,.044,.010),TEAM,m,BED-.040,s*1.262); bolts(row(xb+.1,xa-.1,Math.round(L/.19),x=>[x,BED-.092,s*1.260]),'z',STEEL,undefined,.010); fuse(row(xa-.4,xb+.4,5,x=>at(tor(.034,.010,6,14),x,BED-.12,s*1.262)),STEEL); }); }
  // tail: cross beam, lamp clusters, hooks, plate, coupling
  function tail(x){ add(bx(.14,.24,1.10,.01),P3,x+.05,1.14,0); add(bx(.10,.18,2.40,.012),P1,x+.03,1.30,0); add(bx(.008,.10,.46),PALE,x-.024,1.32,.18); fuse([-.17,-.10,-.03,.04,.11,.18].map((z,i)=>at(bx(.004,.056,i%2?.028:.012),x-.029,1.32,.18+z)),DARK);
    SIDES.forEach(s=>{ add(bx(.08,.22,.36,.012),P1,x-.02,1.12,s*.98); [[-.11,TAIL],[0,AMB],[.11,LAMP]].forEach(([k,m])=>put(cy(.042,.042,.02,16),m,x-.066,1.13,s*.98+s*k,undefined,0,0,HP)); fuse([-.055,.055].map(k=>at(bx(.010,.010,.35),x-.100,1.13+k,s*.98)).concat([-.17,0,.17].map(k=>at(bx(.06,.13,.010),x-.082,1.13,s*.98+k))),STEEL); hook(x-.02,1.10,s*.46,-1,P3); });
    add(bx(.12,.16,.16,.012),STEEL,x-.03,1.10,0); put(tor(.055,.02,8,18),STEEL,x-.09,1.10,0,undefined,HP); }
  // ---------- armoured cab ----------
  // o: XF front, XB back, XR front of the roof, nb how far the nose leans back up to the belt, y1 height of the nose edge, ch corner cut, ax axle it stands over, win side glass [w,h,dx,dy], pane [height, width, count], soft = plain service cab with big glass
  function cab(o){ const {XF,XB,XR,nb,y1,ch,ax}=o, YW=o.YW||1.93, YR=o.YR||2.88, HW=1.265, RW=o.RW||1.17, XW=XF-nb, SA=Math.atan((HW-RW)/(YR-YW)), WA=Math.atan2(YR-YW,XW-XR), arch=archOf(WR,1.06), AR=.80, X2=ax+AR+.03, dx=XF-4.80;
    const sZ=y=>y<YW?HW:HW-(HW-RW)*(y-YW)/(YR-YW), side=(x,y,s)=>{ const g=group(x,y,s*sZ(y)); g.rotation.x=y<YW?0:-s*SA; return g; };
    extrude([[X2,1.06],[X2,YW],[XB,YW],[XB,1.06],...arch(ax,AR).reverse()],HW*2,G,0,undefined,0);
    frustum(ring([[X2-.01,HW],[XF-ch,HW],[XF,HW-ch]]),ring([[X2-.01,HW],[XW-ch,HW],[XW,HW-ch]]),y1,YW,G); frustum(ring([[X2-.01,HW-.03],[XF-.34,HW-.03],[XF-.24,HW-ch-.03]]),ring([[X2-.01,HW],[XF-ch,HW],[XF,HW-ch]]),1.0,y1,G);
    const cr=ch*.9; frustum(ring([[XB,HW],[XW-ch,HW],[XW,HW-ch]]),ring([[XB,RW],[XR-cr,RW],[XR,RW-cr]]),YW-.002,YR,G); frustum(ring([[XB+.03,RW-.03],[XR-cr-.02,RW-.03],[XR-.02,RW-cr-.02]]),ring([[XB+.08,RW-.11],[XR-cr-.08,RW-.11],[XR-.10,RW-cr-.08]]),YR,YR+.04,G);
    SIDES.forEach(s=>{ beam([XB,YW,s*HW],[XW-ch,YW,s*HW],.018,.018,P1); beam([XW-ch,YW,s*HW],[XR-cr,YR,s*RW],.022,.022,P1); if(ch) beam([XW,YW,s*(HW-ch)],[XR,YR,s*(RW-cr)],.020,.020,P1); beam([XB,YR,s*RW],[XR-cr,YR,s*RW],.016,.016,P1); });
    // windscreen
    { const WS=face((XW+XR)/2,(YW+YR)/2,WA), [ph,pw,n]=o.pane, sp=n===2?.02+pw/2+(o.soft?.0:.06):pw+.13, zs=n===2?[-sp,sp]:[-sp,0,sp], x0=-.01, k2=o.soft?.05:.12;
      zs.forEach((z,i)=>{ add(bx(ph+k2,.036,pw+k2-.01,.008),o.soft?RUB:P1,x0,.012,z,WS); add(bx(ph,.012,pw),GAP,x0,.030,z,WS); add(bx(ph-.05,.016,pw-.05),GLASS,x0,.036,z,WS); if(!o.soft) bolts(row(-pw/2,pw/2,7,k=>[x0-ph/2-.030,.036,z+k]).concat(row(-pw/2,pw/2,7,k=>[x0+ph/2+.030,.036,z+k]),row(-ph/2+.08,ph/2-.08,3,k=>[x0+k,.036,z-pw/2-.028]),row(-ph/2+.08,ph/2-.08,3,k=>[x0+k,.036,z+pw/2+.028])),'y',STEEL,WS,.012);
        const q=i<n/2?-1:1, wz=z-q*pw*.18; rod([x0+ph/2,.056,wz],[x0-ph*.12,.058,wz+q*pw*.22],.008,DARK,WS,6); rod([x0-ph*.36,.056,wz+q*pw*.10],[x0+ph*.12,.056,wz+q*pw*.32],.008,RUB,WS,6); put(cy(.022,.026,.06,10),DARK,x0+ph/2+.015,.035,wz,WS); });
      put(bx(o.soft?.26:.13,.020,(RW-cr)*2-.12,.004),P1,XR+(o.soft?.09:.045),YR+.012,0,undefined,0,0,-.20); if(o.soft) fuse([-.9,-.3,.3,.9].map(z=>at(bx(.16,.05,.022),XR+.03,YR+.0,z)),P1); }
    const N=face((XF+XW)/2,(y1+YW)/2,Math.atan2(YW-y1,nb)), NL=Math.hypot(YW-y1,nb);
    // mirrors on tube arms
    SIDES.forEach(s=>{ const mx=XW-ch-.06; rod([mx-.02,YW+.10,s*1.24],[mx+.16,YW+.14,s*1.40],.014,STEEL,undefined,8); rod([XR-cr-.06,YR-.14,s*(RW+.02)],[mx+.13,YR-.16,s*1.40],.014,STEEL,undefined,8); rod([mx+.16,YW+.10,s*1.40],[mx+.13,YR-.10,s*1.40],.012,STEEL,undefined,8); put(bx(.07,.38,.20,.014),DARK,mx+.14,YR-.40,s*1.395,undefined,0,s*.2); put(bx(.008,.32,.16),GLASS,mx+.102,YR-.40,s*1.390,undefined,0,s*.2); put(bx(.06,.15,.18,.012),DARK,mx+.15,YW+.24,s*1.395,undefined,0,s*.2); });
    // doors
    const pane=(S,s,w,h,x,y)=>{ const f=o.soft; add(bx(w+(f?.05:.11),h+(f?.05:.11),.034,.006),f?RUB:P1,x,y,s*.034,S); add(bx(w,h,.012),GAP,x,y,s*.050,S); add(bx(w-.045,h-.045,.014),GLASS,x,y,s*.055,S); if(!f){ const n=Math.max(3,Math.round(w/.11)); bolts(row(-w/2,w/2,n,k=>[x+k,y+h/2+.028,s*.054]).concat(row(-w/2,w/2,n,k=>[x+k,y-h/2-.028,s*.054]),[[x-w/2-.028,y,s*.054],[x+w/2+.028,y,s*.054]]),'z',STEEL,S,.010); } else add(bx(.022,h,.016),RUB,x+w*.22,y,s*.056,S); };
    const door=(x,w,s,win)=>{ const yb=arch(ax,AR+.02)[6][1], hl=YW-yb-.05, yl=(YW+yb)/2, hu=YR-YW-.09, L=side(x,yl,s), U=side(x,(YW+YR)/2,s); add(bx(w+.022,hl+.01,.010),GAP,0,0,s*.003,L); add(bx(w,hl,.034,.006),G,0,0,s*.018,L); add(bx(w+.022,hu+.01,.010),GAP,0,-.01,s*.003,U); add(bx(w,hu,.034,.006),G,0,-.01,s*.018,U); pane(U,s,...win);
      bolts([-w/2+.05,w/2-.05].flatMap(a=>[-.14,0,.14].map(b=>[a,b,s*.038])),'z',STEEL,L,.013); add(bx(.22,.070,.02,.005),DARK,-w/2+.18,.10,s*.040,L); grab([-w/2+.10,.10,s*.04],[-w/2+.26,.10,s*.04],[0,0,s*.035],STEEL,L); fuse([-.12,.12].map(y=>at(cy(.026,.026,.12,10),w/2+.012,y,s*.034)),STEEL,L); fuse([-.30,.26].map(y=>at(cy(.026,.026,.14,10),w/2+.012,y,s*.034)),STEEL,U); add(bx(w-.04,.048,.010),TEAM,0,-.10,s*.040,L); grab([-w/2-.08,-.34,0],[-w/2-.08,.24,0],[0,0,s*.05],STEEL,U); };
    SIDES.forEach(s=>{ door(o.dx,o.dw,s,o.win); const xe=o.dx-o.dw/2-.14, w=xe-XB-.03; // plate behind the door
      if(w>.2){ const c=(xe+XB)/2, S=side(c,(YW+YR)/2,s); add(bx(w,YR-YW-.12,.030,.006),GP,0,-.01,s*.014,S); if(w>.5) pane(S,s,Math.min(.44,w-.26),.30,0,.12); bolts([-w/2+.06,w/2-.06].flatMap(a=>[-.34,0,.32].map(b=>[a,b,s*.030])),'z',STEEL,S,.014); const L=side(c,YW-.21,s); add(bx(w,.34,.030,.006),GP,0,0,s*.014,L); bolts([-w/2+.06,w/2-.06].flatMap(a=>[-.12,.12].map(b=>[a,b,s*.030])),'z',STEEL,L,.014); add(bx(w-.04,.048,.010),TEAM,0,-.0,s*.032,L); }
      extrude([...arch(ax,AR+.06),...arch(ax,AR-.01).reverse()],.10,P1,s*(HW+.012),undefined,.010); extrude([...arch(ax,AR+.025),...arch(ax,AR-.03).reverse()],.12,RUB,s*(HW+.006),undefined,.004); bolts(arch(ax,AR+.035).filter((_,k)=>k%2).map(([x,y])=>[x,y,s*(HW+.064)]),'z',STEEL,undefined,.012);
      { const x=ax-AR-.10; [.62,.90].forEach(y=>{ add(bx(.34,.025,.18),STEEL,x-.12,y,s*1.14); fuse(row(-.13,.13,6,q=>at(bx(.014,.014,.17),x-.12+q,y+.018,s*1.14)),STEEL); }); [-.28,.04].forEach(k=>rod([x+k,.62,s*1.20],[x+k,1.10,s*1.20],.015,STEEL)); } });
    // bumper
    { const B=group(dx,0,0); if(o.bumper==='ram'){ extrude([[4.36,.74],[4.72,.68],[4.92,.86],[4.92,1.02],[4.78,1.14],[4.36,1.14]],2.40,P1,0,B,.014); fuse(row(-1.0,1.0,7,z=>at(bx(.10,.26,.03),4.90,.90,z,0,0,.2)),P1,B); rod([4.98,1.16,-.86],[4.98,1.16,.86],.036,P1,B,12); SIDES.forEach(s=>{ rod([4.98,1.16,s*.86],[4.84,1.06,s*1.12],.036,P1,B,12); rod([4.98,1.16,s*.40],[4.86,1.02,s*.40],.030,P1,B,10); }); }
      else { extrude([[4.62,.72],[4.86,.72],[4.95,.82],[4.95,1.10],[4.88,1.18],[4.62,1.18]],o.soft?2.52:2.44,P1,0,B,.014); extrude([[4.30,.86],[4.64,.74],[4.64,1.10],[4.30,1.10]],2.40,P1,0,B,.010); add(bx(.016,.18,.80),GAP,4.948,.95,0,B); fuse(row(-.34,.34,7,z=>at(bx(.02,.17,.018),4.954,.95,z)),P1,B); }
      const lx=o.bumper==='ram'?null:4.95; SIDES.forEach(s=>{ if(lx){ const z=s*.92; add(bx(.014,.20,.42),GAP,lx,.97,z,B); put(cy(.080,.080,.03,22),STEEL,lx+.004,.975,z-s*.09,B,0,0,HP); put(lathe([[0,.014],[.04,.010],[.066,-.003],[.070,-.015]],20),LAMP,lx+.020,.975,z-s*.09,B,0,0,-HP); put(cy(.044,.044,.03,16),AMB,lx+.004,1.01,z+s*.07,B,0,0,HP); put(cy(.036,.036,.03,16),LAMP,lx+.004,.92,z+s*.07,B,0,0,HP); fuse([-.06,0,.06].map(k=>at(cy(.007,.007,.42,6),lx+.050,.97+k,z,HP)).concat([-.20,0,.20].map(k=>at(bx(.06,.16,.012),lx+.026,.97,z+k))),STEEL,B); }
        const hx=lx?4.965:4.90; [-.028,.028].forEach(k=>add(bx(.15,.13,.022,.004),STEEL,hx,.81,s*.58+k,B)); put(tor(.052,.016,8,18,PI*1.35),STEEL,hx+.035,.77,s*.58,B,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,hx+.035,.82,s*.58,B,HP); }); }
    return {N,NL,sZ,side,YW,YR,HW,RW,XW,X2,B:dx}; }
  // round lamp in a cage on the nose plate N (its +y stands out of the plate)
  function noseLamp(N,x,z,s){ add(bx(.26,.05,.40,.012),P1,x,.02,z,N); [[-s*.09,.082,LAMP],[s*.10,.050,AMB]].forEach(([k,r,m])=>{ put(cy(r+.012,r+.012,.05,20),STEEL,x,.050,z+k,N); put(lathe([[0,.016],[r*.6,.012],[r,-.004],[r,-.012]],20),m,x,.082,z+k,N); }); fuse([-.07,0,.07].map(k=>at(cy(.007,.007,.42,6),x+k,.125,z,HP)).concat([-.205,0,.205].map(k=>at(bx(.17,.10,.012),x,.082,z+k))),STEEL,N); }

  // =====================================================================
  // TRUCK: five axles, three-man armoured cab kept low under the barrel, power pack, rear platform
  // =====================================================================
  const AX=[4.22,2.66,-1.30,-2.76,-4.22], X0=-5.56; chassis(AX,2,X0+.06,5.36);
  const C=cab({XF:5.74,XB:3.16,XR:5.12,nb:.20,y1:1.22,ch:.32,ax:4.22,dx:4.24,dw:1.02,win:[.60,.40,.03,.09],pane:[.56,.80,2],bumper:'heavy',YR:2.76,YW:1.88}), YR=C.YR;
  { const N=C.N; add(bx(.52,.030,.92,.008),P1,.0,.012,0,N); grille(.0,.026,0,.38,.78,7,P1,N); bolts([-.22,.22].flatMap(x=>row(-.41,.41,6,z=>[x,.032,z])),'y',STEEL,N,.012); SIDES.forEach(s=>{ add(bx(.44,.026,.30,.006),GP,.0,.012,s*.68,N); bolts([-.17,.17].flatMap(x=>[-.11,.11].map(z=>[x,.030,s*.68+z])),'y',STEEL,N,.013); grab([-.10,.02,s*.68],[.10,.02,s*.68],[0,.04,0],STEEL,N); add(bx(.20,.022,.40),STEEL,C.B+4.80,1.192,s*.84); }); towCable([[5.90,1.05,.40],[5.98,1.02,.24],[5.985,1.01,0],[5.98,1.02,-.24],[5.90,1.05,-.40]]); }
  // cab roof stays clear of the level barrel in the middle
  { const y=YR+.03; [-.66,.66].forEach(z=>{ hatch(4.28,y-.01,z,.25,GP,undefined,PI); [-.5,.5].forEach(a=>scope(4.28+Math.cos(a)*.38,y,z+Math.sin(a)*.38,a,P1,undefined,.13)); }); add(bx(.52,.026,.62,.008),P1,3.54,y+.010,.64); cloth(.38,.48,TEAM,3.54,y+.036,.64,undefined,0,.003); add(bx(.50,.10,.56,.02),G,3.54,y+.045,-.64); fuse(row(-.18,.18,5,k=>at(bx(.05,.012,.46),3.54+k,y+.098,-.64)),GAP);
    SIDES.forEach(s=>{ [4.78,3.28].forEach(x=>put(tor(.036,.012,6,14),STEEL,x,y+.030,s*.96,undefined,0,HP)); add(bx(.08,.08,.15,.012),DARK,4.94,y+.040,s*.62); add(bx(.012,.055,.12),LAMP,4.982,y+.040,s*.62); smoke(4.72,y+.04,s*.86,s*.5,3,1,P1,undefined,.036); }); whip(3.26,y-.01,-1.02,1.5); }

  // ---------- behind the cab: power pack low under the barrel, intake, exhaust, stowage ----------
  bed(3.02,X0); guard(3.46,1.86,1.385,false); guard(-.50,-5.02,1.385); tail(X0); tank(1.30,.86,-1); chest(1.32,.84,1,.96,.56,GP);
  { const x0=1.62, x1=2.84, m=(x0+x1)/2, z=1.21, h=1.06; loft([[BED-.03,x0,x1,z,.03],[BED+h-.05,x0,x1,z,.03],[BED+h,x0+.05,x1-.05,z-.05,.03]],G,undefined,2); add(bx(.34,.8,1.6),DARK,3.00,BED+.44,0); SIDES.forEach(s=>{ louvre(2.52,BED+.52,s*z,.46,.72,10,s,P1); locker(1.94,BED+.52,s*z,.52,.80,s,GP,undefined,3); eye(x0+.10,BED+h-.012,s*1.08); });
    const y=BED+h; [-.66,.66].forEach(k=>{ put(cy(.30,.32,.04,28),P1,m-.08,y+.012,k); put(cy(.27,.27,.014,26),GAP,m-.08,y+.034,k); fuse([.08,.15,.22].map(r=>at(tor(r,.005,5,24),m-.08,y+.042,k,HP)).concat([0,1,2,3].map(i=>at(bx(.54,.008,.010),m-.08,y+.042,k,0,i*PI/4))),STEEL); }); panel(m-.08,y,0,.90,.52,GP); put(cy(.075,.075,.34,16),SOOT,2.72,y+.14,1.02); put(cy(.09,.075,.08,16),SOOT,2.72,y+.33,1.02); put(lathe([[.10,-.06],[.10,.04],[.15,.06],[.15,.16],[.11,.20],[0,.215]],20),P1,2.70,y+.05,-1.00); }
  // open rack with a spare wheel, cans and rolled net
  { const x=1.02; const g=group(x,BED+.27,-.42); [[WH.casing,RUB],[WH.tread,TREAD],[WH.side,RUB],[WH.rimG,W],[WH.boltG,STEEL],[WH.slotG,GAP],[WH.hubG,W]].forEach(([a,mm])=>add(a,mm,0,0,0,g)); beam([x-.62,BED+.05,-.42],[x+.55,BED+.05,-.42],.08,.10,P3); rod([x,BED,-.42],[x,BED+.52,-.42],.03,STEEL,undefined,10); add(bx(.40,.03,.06),STEEL,x,BED+.525,-.42);
    [0,1].forEach(i=>can(1.36-i*.40,BED,1.10,P1)); bag(1.02,BED,.62,.90,.36,.46,CANV,undefined,0,2); roll(.42,BED+.12,.30,1.70,.115,CANV2,undefined,false,4); fuse([rodAt(V(1.55,BED+.52,1.20),V(.30,BED+.52,1.20),.013,8),rodAt(V(1.55,BED+.26,1.20),V(.30,BED+.26,1.20),.011,8),...[1.55,.92,.30].map(q=>rodAt(V(q,BED-.02,1.20),V(q,BED+.52,1.20),.013,8))],STEEL); }

  // ---------- outriggers: hinged box arms folded up against the frame, ram and square pad on each ----------
  [[.42,1],[-5.20,-1]].forEach(([x,f])=>SIDES.forEach(s=>{ add(bx(.42,.30,.50,.014),P1,x,1.16,s*.66); put(cy(.085,.085,.50,18),STEEL,x,1.10,s*.93,undefined,0,0,HP); const g=group(x,1.10,s*.93); g.rotation.x=s*.10; add(bx(.24,.62,.17,.012),G,0,-.10,s*.10,g); add(bx(.026,.46,.012),GP,-.06,-.10,s*.19,g); [-.13,.13].forEach(k=>add(bx(.022,.66,.21,.004),P1,k,-.10,s*.10,g)); bolts([-.34,.14].flatMap(y=>[-.07,.07].map(k=>[k,y,s*.188])),'z',STEEL,g,.013);
      put(cy(.060,.060,.16,14),LAMP,0,-.44,s*.10,g); add(bx(.46,.045,.36,.010),P3,0,-.52,s*.10,g); fuse([-.15,0,.15].map(k=>at(bx(.024,.07,.30),k,-.555,s*.10)),P3,g); cable([[.0,.22,s*.12],[-.18,.18,s*.18],[-.20,-.05,s*.18],[-.12,-.24,s*.18]],.012,RUB,g,12); }));
  // walkway edge and steps at the tail
  SIDES.forEach(s=>{ fuse(row(-4.86,-4.66,2,x=>x).flatMap(x=>[rodAt(V(x,.60,s*1.27),V(x,1.46,s*1.27),.013,8)]).concat([.62,.88,1.14].map(y=>rodAt(V(-4.86,y,s*1.27),V(-4.66,y,s*1.27),.012,8))),STEEL); });

  // =====================================================================
  // TURRET: no crew. Wedge-fronted gun house, taller square magazine block behind it with service doors
  // =====================================================================
  const TX=-2.62, T=group(TX,BED,0); T.userData.part='T'; const YH=2.02, YM=1.00, YG=2.00, YT=2.28, XM=-.52, XT=-2.74, HM=1.25;
  put(cy(1.10,1.14,.05,44),P1,TX,BED+.020,0); bolts(Array.from({length:30},(_,i)=>[TX+Math.cos(i*PI/15)*1.07,BED+.050,Math.sin(i*PI/15)*1.07]),'y',STEEL,undefined,.014); put(cy(1.0,1.0,.10,42),GAP,0,.09,0,T); put(cy(1.06,1.06,.07,42),P1,0,.165,0,T);
  const R0=[[1.50,.52],[1.02,1.00],[XM-.1,1.02]], R1=[[1.88,.58],[1.22,1.17],[XM-.1,1.17]], R2=[[1.22,.52],[.78,.98],[XM-.1,1.03]];
  frustum(ring(R0),ring(R1),.20,.56,G,T); frustum(ring(R1),ring(R1),.56,YM,G,T); frustum(ring(R1),ring(R2),YM,YH,G,T);
  frustum(ring([[XT+.30,1.04],[XM,1.04]]),ring([[XT,HM],[XM,HM]]),.20,.50,G,T); frustum(ring([[XT,HM],[XM,HM]]),ring([[XT,HM],[XM,HM]]),.50,YG,G,T); frustum(ring([[XT,HM],[XM,HM]]),ring([[XT+.12,1.03],[XM-.12,1.03]]),YG,YT,G,T);
  SIDES.forEach(s=>{ [YM,.56].forEach(y=>{ for(let i=0;i<2;i++) beam([R1[i][0],y,s*R1[i][1]],[R1[i+1][0],y,s*R1[i+1][1]],.016,.016,P1,T); }); beam([R2[0][0],YH,s*R2[0][1]],[R2[1][0],YH,s*R2[1][1]],.016,.016,P1,T); beam([R1[1][0],YM,s*R1[1][1]],[R2[1][0],YH,s*R2[1][1]],.018,.018,P1,T); [XT,XM].forEach(x=>beam([x,.50,s*HM],[x,YG,s*HM],.018,.018,P1,T)); [.50,YG].forEach(y=>beam([XT,y,s*HM],[XM,y,s*HM],.018,.018,P1,T)); beam([XT+.12,YT,s*1.03],[XM-.12,YT,s*1.03],.016,.016,P1,T);
    const F=i=>facet([[R1[i][0],YM,s*R1[i][1]],[R1[i+1][0],YM,s*R1[i+1][1]],[R2[i+1][0],YH,s*R2[i+1][1]],[R2[i][0],YH,s*R2[i][1]]],[-.2,.6,0]);
    // gun house: thick bolted armour on the front corner and the flank
    { const t=tile(F(0),.04,.96,.05,.95,.070,G,T,{br:.018,bi:.07}), g=onFacet(F(0),t.at(0,0,0),T); fuse([-.22,.0,.22].map(k=>at(bx(.42,.022,.035),0,.006,k)),P1,g); } [[.01,.40],[.415,.90]].forEach(([a2,b2],i)=>{ const t=tile(F(1),a2,b2,.05,.95,.060,i?GP:G,T,{br:.017,bi:.07}), g=onFacet(F(1),t.at(0,.10,0),T); grab([-.09,0,0],[.09,0,0],[0,.04,0],STEEL,g); });
    { const x=.40, w=1.36; add(bx(w,.34,.026,.006),GP,x,.78,s*1.180,T); bolts(row(-w/2+.08,w/2-.08,7,k=>[x+k,.90,s*1.194]).concat(row(-w/2+.08,w/2-.08,7,k=>[x+k,.66,s*1.194])),'z',STEEL,T,.014); add(bx(w-.10,.044,.010),TEAM,x,.78,s*1.196,T); }
    // magazine: two rows of doors either side of the stripe rail
    const z=s*HM; [-2.32,-1.63,-.94].forEach((x,i)=>{ locker(x,1.54,z,.62,.72,s,i%2?GP:G,T,i===1?0:3); if(i===1) louvre(x,1.54,z+s*.018,.48,.56,9,s,P1,T); locker(x,.76,z,.62,.32,s,i%2?G:GP,T,0); grab([x-.08,.74,z+s*.02],[x+.08,.74,z+s*.02],[0,0,s*.035],STEEL,T); }); add(bx(2.16,.10,.030,.006),P1,(XT+XM)/2,1.05,z+s*.010,T); add(bx(2.08,.044,.010),TEAM,(XT+XM)/2,1.05,z+s*.028,T); bolts(row(XT+.10,XM-.10,12,x=>[x,1.05+.036,z+s*.026]).concat(row(XT+.10,XM-.10,12,x=>[x,1.05-.036,z+s*.026])),'z',STEEL,T,.009);
    // smoke tubes, warning heads, lifting eyes
    { const g=group(.32,YH+.02,s*.80,T); add(bx(.40,.05,.24,.006),P1,-.02,-.0,0,g); smoke(.02,.08,s*.02,s*.85,4,2,P1,g,.038); } [XM-.26,XT+.26].forEach(x=>put(tor(.048,.016,6,14),STEEL,x,YT+.032,s*.92,T,0,HP)); put(tor(.045,.015,6,14),STEEL,.76,YH+.03,s*.60,T,0,HP); put(cy(.050,.060,.06,14),P1,XT+.24,YT+.02,s*.70,T); put(lathe([[.045,0],[.043,.035],[.022,.055],[0,.06]],14),DARK,XT+.24,YT+.05,s*.70,T); });
  // front wall of the magazine above the gun house roof
  bolts(row(-.90,.90,9,q=>[XM-.02,YG+.06,q]),'x',STEEL,T,.013);
  // rear wall: two magazine doors, lamps, ladder
  { [-1,1].forEach(k=>{ const q=k*.585; add(bx(.014,1.20,1.10),GAP,XT-.004,1.32,q,T); add(bx(.050,1.17,1.07,.010),k>0?GP:G,XT-.022,1.32,q,T); fuse([.98,1.32,1.66].map(y=>at(bx(.020,.035,.92),XT-.052,y,q)),P1,T); fuse([.92,1.70].map(y=>at(cy(.028,.028,.18,10),XT-.045,y,k*1.13)),STEEL,T); add(bx(.030,.34,.05),STEEL,XT-.062,1.32,k*.12,T); bolts([-.46,.46].flatMap(c=>[.80,1.15,1.49,1.84].map(y=>[XT-.048,y,q+c])),'x',STEEL,T,.014); }); fuse(row(.62,1.92,5,y=>at(bx(.05,.022,.30),XT-.085,y,.0)).concat([-.15,.15].map(q=>at(bx(.020,1.40,.022),XT-.085,1.27,q)),[.62,1.92].flatMap(y=>[-.15,.15].map(q=>at(bx(.09,.022,.022),XT-.045,y,q)))),STEEL,T); }
  // roofs: loading hatches, cooling unit, panoramic camera, wind mast, aerials, team panel
  { const y=YT; panel(-1.06,y,0,.78,1.76,GP,T); fuse([-.55,0,.55].map(z=>at(bx(.68,.024,.05),-1.06,y+.030,z)),P1,T); SIDES.forEach(s=>fuse([-1.32,-.80].map(x=>at(cy(.026,.026,.18,10),x,y+.030,s*.90,0,0,HP)),STEEL,T)); cloth(.46,.46,TEAM,-1.06,y+.052,-.275,T,0,.002);
    add(bx(.70,.18,1.30,.02),G,-2.02,y+.08,0,T); [-.33,.33].forEach(z=>{ put(cy(.26,.28,.03,26),P1,-2.02,y+.180,z,T); put(cy(.235,.235,.012,24),GAP,-2.02,y+.196,z,T); fuse([.07,.14,.20].map(r=>at(tor(r,.005,5,22),-2.02,y+.204,z,HP)).concat([0,1,2].map(i=>at(bx(.46,.008,.010),-2.02,y+.204,z,0,i*PI/3))),STEEL,T); }); SIDES.forEach(s=>fuse(row(-.28,.28,8,x=>at(bx(.045,.10,.012),-2.02+x,y+.09,s*.654)),GAP,T));
    put(cy(.05,.06,.05,12),DARK,-2.48,y+.02,.30,T); put(cy(.012,.014,.70,8),STEEL,-2.48,y+.37,.30,T); put(cy(.030,.030,.09,12),DARK,-2.48,y+.74,.30,T); whip(-2.48,y-.01,-.40,1.7,T);
    const h=YH; panel(.02,h,-.70,.66,.44,GP,T); grab([-.04,h+.016,-.70],[.08,h+.016,-.70],[0,.03,0],STEEL,T);
    { const g=group(-.18,h,.66,T); put(cy(.15,.18,.08,24),P1,0,.03,0,g); put(cy(.11,.12,.14,22),PS,0,.13,0,g); add(bx(.26,.26,.30,.03),G,0,.32,0,g); add(bx(.012,.13,.13),GLASS,.132,.34,-.05,g); add(bx(.012,.06,.07),GLASS,.132,.34,.08,g); add(bx(.30,.014,.33,.003),P1,.01,.455,0,g); } }

  // ---------- 155 mm L/52: armoured mantlet, cradle with recoil cylinders, long tapered tube, two-baffle brake ----------
  const GX=1.18, GY=1.72, GN=group(GX,GY,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), GR=paint('#75715a',{flatShading:false}), GR2=paint('#6d6950',{flatShading:false});
  // slot in the front plate and its side cheeks
  add(bx(.70,.98,.86),GAP,1.14,1.46,0,T); SIDES.forEach(s=>extrude([[.60,1.00],[1.92,1.00],[1.94,1.10],[1.56,2.00],[1.40,2.12],[.10,2.12],[.0,2.04],[.0,1.90],[.60,1.60]],.09,G,s*.475,T,.010)); SIDES.forEach(s=>{ bolts([[1.72,1.16],[1.56,1.62],[1.36,1.98],[1.05,2.04],[1.05,1.20]].map(([a,b])=>[a,b,s*.522]),'z',STEEL,T,.016); put(cy(.15,.15,.05,22),P1,GX,GY,s*.530,T,HP); put(cy(.09,.09,.04,18),STEEL,GX,GY,s*.560,T,HP); });
  extrude([[-.40,-.34],[.66,-.36],[1.30,-.24],[1.34,.02],[.98,.36],[.30,.42],[-.40,.42]],.80,G,0,GN,.016); SIDES.forEach(s=>{ bolts([[.10,.32],[.70,.32],[1.18,-.10],[.60,-.26],[.10,-.26]].map(([a,b])=>[a,b,s*.402]),'z',STEEL,GN,.016); extrude([[.06,-.18],[.62,-.18],[1.02,-.10],[.86,.22],[.06,.26]],.020,GP,s*.404,GN,.004); }); { const g=group(1.16,.19,0,GN); g.rotation.z=-Math.atan2(.34,.36); add(bx(.40,.022,.62,.006),GP,0,.012,0,g); bolts([-.15,.15].flatMap(x=>[-.25,0,.25].map(z=>[x,.026,z])),'y',STEEL,g,.015); }
  tube(1.20,1.98,.235,.215,GR,24); tube(1.96,2.06,.225,.225,STEEL,24); SIDES.forEach(s=>{ tube(1.10,2.30,.062,.062,GR2,16,-.20,s*.20); tube(2.28,2.38,.050,.050,STEEL,14,-.20,s*.20); }); add(bx(.10,.30,.56,.012),P1,2.10,-.10,0,GN); 
  tube(1.98,3.10,.172,.160,GR,24); tube(3.10,5.00,.155,.138,GR,24); tube(5.00,7.02,.136,.116,GR,24); [2.60,3.10,4.05,5.00,6.05].forEach(x=>{ const r=.174-.0100*(x-1.86); tube(x-.022,x+.022,r,r,STEEL,24); });
  { const X=7.00; tube(X-.06,X+.06,.124,.136,STEEL,24); tube(X+.04,X+.70,.090,.090,GAP,20); [[X+.04,X+.15,.165],[X+.34,X+.44,.172],[X+.62,X+.74,.165]].forEach(([a,b,r])=>tube(a,b,r,r*.97,STEEL,24)); SIDES.forEach(k=>{ put(bx(.62,.060,.21,.010),STEEL,X+.38,k*.125,0,GN); [X+.25,X+.53].forEach(x=>put(bx(.022,.22,.15),STEEL,x,0,k*.125,GN,0,-k*.6)); }); tube(X+.735,X+.750,.080,.080,GAP,20); }
  // muzzle-velocity radar above the mantlet, cable
  { add(bx(.26,.20,.24,.014),P1,.62,.50,0,GN); add(bx(.32,.16,.28,.014),GP,.66,.64,0,GN); add(bx(.012,.12,.22),DARK,.824,.645,0,GN); add(bx(.34,.012,.30),P1,.66,.726,0,GN); cable([[.52,.62,.10],[.30,.60,.16],[.10,.48,.18],[-.20,.42,.16]],.013,RUB,GN,14); }
}});
