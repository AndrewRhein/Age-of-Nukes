// Reo: the IDF's bonneted 2.5-ton supply truck (M35 type), three axles with twin rear wheels, canvas cab top, slatted bed under a canvas tilt.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'il-reo', nation:'Israel', name:'Reo M35', role:'Supply truck (6×6)', build(K){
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
  // CHASSIS: ladder frame, bogie on inverted leaf springs, twin rear tyres
  // =====================================================================
  const AX=[2.40,-.96,-2.18], WR=.52, FY=.86, P3=paint('#646049'), PLANK=M(0x6a5a42,{roughness:.95}), TILT=paint(0x5f5b45,{roughness:.96,side:THREE.DoubleSide,flatShading:false}), TILT2=paint(0x565240,{roughness:.96,side:THREE.DoubleSide,flatShading:false}), XF=3.24, XR=-3.50;
  SIDES.forEach(s=>{ add(bx(6.50,.20,.07,.01),P3,-.20,FY,s*.39); bolts(row(-3.3,2.9,28,x=>[x,FY+.04,s*.428]),'z',STEEL,undefined,.011); }); fuse([2.95,1.7,.7,-.2,-1.57,-2.7,-3.38].map(x=>at(bx(.09,.17,.76),x,FY,0)),P3);
  const WA=makeWheel({r:WR,w:.25,rim:.262,hub:.72,lugs:20,studs:10,wm:W,face:.05,skew:.30}), WB=makeWheel({r:WR,w:.25,rim:.262,hub:.66,lugs:20,studs:10,wm:W,face:-.05,skew:.30});
  AX.forEach((x,i)=>{ SIDES.forEach(s=>{ if(!i) placeWheel(WA,x,s*.985,s,undefined,0,(s>0?1:0)*HP); else { placeWheel(WB,x,s*1.075,s,undefined,0,(i+(s>0?1:0))*HP); placeWheel(WB,x,s*.795,s,undefined,0,HP); put(cy(.10,.10,.26,16),W,x,WR,s*.95,undefined,HP); } put(cy(.12,.14,.16,18),W,x,WR,s*.62,undefined,HP); });
    put(cy(.070,.070,1.5,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.185,18,12),W,x,WR,.06); put(cy(.13,.13,.10,18),W,x+.17,WR+.02,.06,undefined,0,0,HP); });
  SIDES.forEach(s=>{ fuse([0,1,2,3,4].map(k=>at(bx(1.12-k*.18,.016,.07),AX[0],.735-k*.018,s*.50)),STEEL); [-.52,.52].forEach(k=>add(bx(.07,.16,.12),P3,AX[0]+k,.79,s*.45)); add(bx(.11,.14,.10),STEEL,AX[0],.63,s*.50); rod([AX[0]+.14,WR,s*.56],[AX[0]+.10,.92,s*.44],.030,P3,undefined,12);
    fuse([0,1,2,3,4,5].map(k=>at(bx(1.22-k*.15,.018,.08),-1.57,.62+k*.019,s*.50)),STEEL); put(cy(.085,.085,.22,20),P3,-1.57,.76,s*.48,undefined,HP); add(bx(.20,.20,.10,.012),P3,-1.57,.82,s*.42); [AX[1],AX[2]].forEach(x=>add(bx(.13,.10,.10,.01),P3,x,.62,s*.50)); });
  rod([2.2,.60,.06],[.9,.68,.06],.038,STEEL,undefined,14); rod([.5,.68,.06],[-.80,.56,.06],.042,STEEL,undefined,14); rod([-1.1,.55,.06],[-2.0,.55,.06],.038,STEEL,undefined,14); add(bx(.50,.34,.42,.04),W,.70,.70,.04); add(bx(1.1,.42,.50,.05),W,2.2,.92,0);

  // =====================================================================
  // BONNET: tapered nose, slatted radiator shell, brush guard with round lamps, flat-topped wings
  // =====================================================================
  const XC=1.40, XN=2.90, hw=x=>.64-.17*(x-XC)/(XN-XC), yt=x=>1.74-.07*(x-XC)/(XN-XC);
  skin([XC,1.75,2.1,2.5,XN].map(x=>{ const w=hw(x), y=yt(x); return [x,[[.92,-w],[y-.16,-w-.005],[y-.05,-w+.045],[y-.008,-w+.13],[y,0],[y-.008,w-.13],[y-.05,w-.045],[y-.16,w+.005],[.92,w]]]; }),G); 
  rod([XC+.02,yt(XC)+.002,0],[XN,yt(XN)+.002,0],.012,P1,undefined,8); [1.58,2.66].forEach(x=>SIDES.forEach(s=>put(cy(.014,.014,.10,8),STEEL,x,yt(x)+.004,s*.02,undefined,0,0,HP)));
  SIDES.forEach(s=>{ const a=Math.atan(.17/1.5), g=group(2.15,1.36,s*(hw(2.15)+.003)); g.rotation.y=s*a; add(bx(1.30,.30,.010),GAP,0,0,s*.001,g); add(bx(1.28,.28,.018,.004),G,0,0,s*.006,g); [-.36,.0,.36].forEach(k=>{ fuse(Array.from({length:5},(_,i)=>at(bx(.26,.012,.022),k,-.08+i*.040,s*.018,s*.5)),P1,g); }); fuse([-.58,.58].map(k=>at(bx(.05,.09,.022),k,.13,s*.016)),STEEL,g); });
  // radiator shell with upright slats
  { const x=XN; extrude([[x-.04,.80],[x+.07,.80],[x+.07,1.60],[x+.03,1.70],[x-.04,1.70]],1.06,G,0,undefined,.012); add(bx(.012,.70,.86),GAP,x+.074,1.20,0); fuse(row(-.40,.40,15,z=>at(bx(.030,.70,.016),x+.084,1.20,z)),P1); fuse([.83,1.20,1.57].map(y=>at(bx(.034,.026,.90),x+.084,y,0)),P1); add(bx(.05,.030,.90),P1,x+.08,.84,0); put(cy(.045,.05,.04,14),STEEL,x+.0,1.715,.0); }
  // front bumper, tow hooks, plate; brush guard bars on two uprights
  extrude([[XF-.10,.66],[XF-.02,.66],[XF,.68],[XF,.90],[XF-.02,.92],[XF-.10,.92]],2.36,P1,0,undefined,.010); SIDES.forEach(s=>{ beam([XF-.10,.80,s*.40],[2.80,.84,s*.40],.14,.07,P3); [-.024,.024].forEach(k=>add(bx(.10,.11,.020,.004),STEEL,XF+.03,.80,s*.62+k)); put(tor(.046,.015,8,18,PI*1.35),STEEL,XF+.06,.77,s*.62,undefined,0,0,PI*.85); bolts([.72,.86].flatMap(y=>[.36,.86].map(z=>[XF+.002,y,s*z])),'x',STEEL,undefined,.014); }); add(bx(.008,.09,.42),PALE,XF+.004,.79,0); fuse([-.15,-.09,-.03,.03,.09,.15].map((z,i)=>at(bx(.004,.050,i%2?.026:.012),XF+.009,.79,z)),DARK);
  { const x=XF-.06; fuse([-.94,-.46,.46,.94].map(z=>rodAt(V(x,.90,z),V(x,Math.abs(z)>.5?1.42:1.62,z),.017,8)).concat([1.02,1.17,1.32].map(y=>rodAt(V(x,y,-.94),V(x,y,.94),.015,8)),[rodAt(V(x,1.62,-.46),V(x,1.62,.46),.017,8),rodAt(V(x,1.47,-.46),V(x,1.47,.46),.015,8),rodAt(V(x,1.42,-.94),V(x,1.42,.94),.015,8)],[-.46,.46].map(z=>rodAt(V(x,1.55,z),V(XN+.05,1.55,z),.013,8))),P1); }
  SIDES.forEach(s=>{ const z=s*.70; add(bx(.05,.30,.36,.010),P1,XN+.05,1.18,z); add(bx(.07,.06,.10),P1,XN+.09,1.06,z); put(lathe([[0,-.10],[.075,-.085],[.108,-.02],[.112,.02],[.10,.028]],22),P1,XN+.18,1.20,z,undefined,0,0,-HP); put(lathe([[.100,.0],[.085,.024],[.045,.038],[0,.042]],22),LAMP,XN+.20,1.20,z,undefined,0,0,-HP); put(tor(.106,.010,6,24),STEEL,XN+.205,1.20,z,undefined,0,HP); put(cy(.034,.034,.04,14),AMB,XN+.09,1.36,z+s*.06,undefined,0,0,HP);
    // wing: flat top rolling down in front, inner apron, step at the back
    const p=[[1.44,.66],[1.50,.74],[1.70,.98],[1.86,1.20],[2.02,1.27],[2.74,1.27],[2.90,1.22],[3.01,1.10],[3.07,.92]], q=p.slice().reverse().map(([x,y],i)=>[x-(i<4?.020:0)+(i>5?.018:0),y-(i>1?.020:.004)]); extrude([...p,...q],.54,G,s*.935,undefined,0); extrude([[1.90,1.24],[2.74,1.24],[2.90,1.18],[3.0,1.0],[2.98,.86],[2.86,.86],[2.72,1.02],[2.10,1.02],[1.94,.90],[1.62,.90]],.024,P1,s*.672,undefined,0); beam([1.86,1.20,s*1.205],[2.06,1.268,s*1.205],.018,.018,P1); beam([2.02,1.268,s*1.205],[2.74,1.268,s*1.205],.018,.018,P1);
    { const a=extrude([[1.84,1.262],[2.84,1.262],[2.84,1.244],[1.84,1.244]],.24,G,s*.575,undefined,0); }
    bolts(row(1.98,2.74,6,x=>[x,1.274,s*.74]),'y',STEEL,undefined,.010); add(bx(.66,.012,.34),SLIP,2.38,1.277,s*1.0); put(cy(.010,.010,.42,8),STEEL,2.86,1.42,s*1.12); put(cy(.020,.020,.03,10),PALE,2.86,1.63,s*1.12); add(bx(.06,.05,.08,.008),AMB,2.80,1.29,s*1.02); });

  // =====================================================================
  // CAB: pressed steel tub with half doors, folding windscreen, canvas top with side curtains
  // =====================================================================
  const B0=.34, B1=1.46, HC=.965, YD=1.70;
  extrude([[B0,.94],[1.30,.94],[1.44,1.06],[B1,1.30],[B1,YD],[1.34,YD+.03],[B0,YD-.02]],HC*2,G,0,undefined,.014); skin([1.30,XC+.02,1.62,1.84].map(x=>{ const t=Math.max(0,(x-1.42)/.42), w=.93-(.93-hw(x))*t, y=1.76-(1.76-yt(x))*t; return [x,[[1.1,-w],[y-.10,-w],[y-.01,-w+.10],[y,0],[y-.01,w-.10],[y-.10,w],[1.1,w]]]; }),G);
  { const RK=.10, S=group(1.40,YD+.03,0); S.rotation.z=RK; const H=.60; fuse([[-.86,.05],[0,.05],[.86,.05]].map(([z,w])=>at(bx(.045,H,w),0,H/2,z)).concat([.025,H-.025].map(y=>at(bx(.045,.05,1.77),0,y,0))),P1,S); SIDES.forEach(s=>{ add(bx(.016,H-.10,.79),GLASS,0,H/2,s*.43,S); rod([.035,H-.04,s*.40],[.030,.16,s*.62],.007,DARK,S,6); put(cy(.026,.026,.05,10),DARK,.030,H-.03,s*.40,S,0,0,HP); rod([.028,.38,s*.44],[.028,.10,s*.68],.006,RUB,S,6); fuse([-.03,.03].map(k=>at(cy(.016,.016,.09,8),.0,-.0,s*.60+k,HP)),STEEL,S); }); }
  // canvas top, sagging between the bows; rear wall with a window
  const YT=2.40, topC=(m,x0,x1,d)=>{ const P=[],I=[],U=[],n=14,w=16; for(let i=0;i<=n;i++) for(let j=0;j<=w;j++){ const x=x0+(x1-x0)*i/n, a=(j/w-.5)*2, z=a*.965, e=Math.pow(Math.abs(a),4), sg=Math.pow(Math.abs(Math.sin(i/n*PI*2)),.8)*.022*(1-e); P.push(x,YT+d+.045*(1-a*a)-.06*e*e-sg+.004*Math.sin(x*17+z*9),z); U.push(x,z); } for(let i=0;i<n;i++) for(let j=0;j<w;j++){ const a=i*(w+1)+j,b=a+w+1; I.push(a,b,b+1,a,b+1,a+1); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,m); };
  topC(TILT,B0-.02,1.36,0); topC(TILT2,1.33,1.38,.006); topC(TILT2,.80,.86,.004); topC(TILT2,B0-.03,B0+.03,.006); add(bx(.03,.08,1.80),TILT2,1.365,YT-.03,0);
  SIDES.forEach(s=>{ const z=s*.955; add(bx(1.04,.10,.022),TILT2,.86,YT-.075,z);
    // upper door curtain with a clear window
    const sh=[[B0,YD-.02],[1.40,YD+.0],[1.34,YT-.03],[B0,YT-.03]]; add(cut(sh,.020),TILT,0,0,s*.945); add(cut([[.60,1.80],[1.29,1.80],[1.245,2.22],[.60,2.22]],.010),RUB,0,0,s*.957); add(cut([[.63,1.83],[1.255,1.83],[1.215,2.19],[.63,2.19]],.012),GLASS,0,0,s*.960); fuse([at(bx(.024,.60,.012),.52,2.04,s*.960),at(bx(.024,.60,.012),.42,2.04,s*.958)],TILT2);
    // steel half door
    const L=group(0,0,s*(HC+.002)); add(cut([[.50,1.02],[1.24,1.02],[1.36,1.16],[1.36,1.675],[.50,1.665]],.010),GAP,0,0,s*.002,L); add(cut([[.515,1.035],[1.232,1.035],[1.345,1.165],[1.345,1.665],[.515,1.655]],.026),G,0,0,s*.012,L); add(bx(.60,.30,.010,.0),GP,.92,1.36,s*.026,L); fuse([1.20,1.52].map(y=>at(bx(.60,.014,.012),.92,y,s*.028)),P1,L); add(bx(.14,.030,.03,.006),DARK,.63,1.58,s*.036,L); [1.24,1.56].forEach(y=>put(cy(.018,.018,.11,10),P1,1.365,y,s*.020,L)); add(bx(.84,.042,.010),TEAM,.93,1.615-.18+.02,s*.034,L); grab([.42,1.30,0],[.42,1.60,0],[0,0,s*.045],STEEL,L);
    // running board, mirror
    add(bx(1.02,.030,.24,.004),P1,.86,.70,s*1.05); fuse(row(.40,1.32,10,x=>at(bx(.014,.012,.22),x,.720,s*1.05)),STEEL); fuse([.48,1.24].map(x=>at(bx(.05,.24,.05),x,.80,s*.98)),P3); rod([1.40,1.72,s*.96],[1.58,1.86,s*1.22],.010,DARK); rod([1.38,2.24,s*.93],[1.58,2.20,s*1.22],.010,DARK); rod([1.58,1.84,s*1.22],[1.58,2.24,s*1.22],.010,DARK); add(bx(.045,.30,.17,.015),DARK,1.57,2.04,s*1.22); add(bx(.006,.26,.14),GLASS,1.545,2.04,s*1.22); });
  add(bx(.020,YT-YD,1.88),TILT,B0,(YT+YD)/2-.02,0); add(bx(.012,.24,.70),RUB,B0-.012,2.14,0); add(bx(.014,.19,.64),GLASS,B0-.016,2.14,0);
  cloth(.38,.46,TEAM,.60,YT+.052,.0,undefined,0,.002);
  // exhaust stack on the right, air cleaner on the left wing, aerial
  put(cy(.050,.050,1.36,16),SOOT,1.62,1.92,.86); put(cy(.075,.075,.62,18),SOOT,1.62,1.86,.86); fuse(row(1.60,2.12,7,y=>at(tor(.080,.006,5,18),1.62,y,.86,HP)),P1); put(cy(.050,.050,.14,14),SOOT,1.65,2.64,.86,undefined,0,0,.45); add(bx(.06,.04,.18),STEEL,1.62,1.62,.76); rod([1.62,1.26,.86],[1.72,1.10,.60],.045,SOOT,undefined,12);
  put(cy(.125,.125,.30,22),P1,1.98,1.44,-.84); put(cy(.145,.145,.06,22),P1,1.98,1.61,-.84); put(cy(.05,.05,.10,14),P1,1.98,1.69,-.84); put(tor(.128,.007,5,22),STEEL,1.98,1.48,-.84,undefined,HP); rod([1.98,1.40,-.74],[1.96,1.40,-.54],.045,RUB,undefined,14); whip(1.60,1.60,-.84,1.5);
  // under the cab: fuel tank right, battery and tool box left; spare wheel standing behind the cab
  add(bx(.74,.36,.42,.05),P1,.10,.72,.86); fuse([-.12,.32].flatMap(x=>[at(bx(.04,.37,.43),x,.72,.86),at(bx(.04,.10,.50),x,.92,.62)]),STEEL); put(cy(.045,.05,.05,16),DARK,.34,.925,.94); add(bx(.62,.34,.40,.02),G,.10,.74,-.88); fuse([-.16,.16].map(k=>at(bx(.03,.08,.014),.10+k,.84,-1.086)),STEEL); fuse([.70,.80].map(y=>at(bx(.50,.012,.010),.10,y,-1.084)),P1); add(bx(.60,.05,.50),P3,.10,.93,-.62);
  { const g=group(.17,1.58,-.30); g.rotation.y=HP; const o=group(0,0,0,g); o.rotation.x=HP; [[WA.casing,RUB],[WA.tread,TREAD],[WA.side,RUB],[WA.rimG,W],[WA.backG,W],[WA.boltG,STEEL],[WA.slotG,GAP]].forEach(([a,m])=>add(a,m,0,0,0,o)); add(bx(.26,.08,1.0),P3,.17,1.02,-.30); }
  [0,1].forEach(i=>can(.17,1.06,.62+i*.20,P1,undefined,0)); add(bx(.42,.06,.60),P3,.17,1.03,.68);

  // =====================================================================
  // CARGO BED: steel sides, slatted racks above, canvas tilt on five bows, open tail with the curtain rolled up
  // =====================================================================
  const BF=.00, BR=XR+.04, FL=1.22, BW=1.20, LB=BF-BR, MX=(BF+BR)/2, TOP=FL+.40, RT=2.08;
  [-.39,.39].forEach(z=>add(bx(LB-.1,.16,.08),P3,MX,1.03,z)); fuse(row(BF-.15,BR+.15,8,x=>at(bx(.07,.10,2.24),x,1.13,0)),P3); add(bx(LB,.06,BW*2-.04),P1,MX,FL-.03,0); add(bx(LB-.1,.012,BW*2-.14),PLANK,MX,FL+.006,0); fuse(row(-1.0,1.0,9,z=>at(bx(LB-.12,.006,.014),MX,FL+.014,z)),GAP);
  SIDES.forEach(s=>{ const z=s*BW; add(bx(LB,.40,.040,.008),G,MX,FL+.20,z); fuse([.06,.34].map(y=>at(bx(LB,.040,.030),MX,FL+y,z+s*.026)),G); fuse(row(BF-.10,BR+.10,9,x=>at(bx(.060,.40,.030),x,FL+.20,z+s*.026)),G); add(bx(LB-.04,.042,.010),TEAM,MX,FL-.028,s*(BW-.012)); add(bx(LB,.05,.030),P1,MX,FL-.03,s*(BW-.032)); bolts(row(BF-.10,BR+.10,18,x=>[x,FL+.20,z+s*.040]),'z',STEEL,undefined,.010);
    // troop-seat racks: stakes and boards with gaps
    fuse(row(BF-.08,BR+.10,6,x=>at(bx(.060,.92,.045),x,FL+.42,s*(BW-.050))),P1); fuse([1.72,1.87,2.02].map(y=>at(bx(LB-.06,.095,.024),MX,y,s*(BW-.020))),PLANK); bolts(row(BF-.08,BR+.10,6,x=>x).flatMap(x=>[1.72,1.87,2.02].map(y=>[x,y,s*(BW-.004)])),'z',STEEL,undefined,.011);
    // mudguard over the bogie, flaps, reflectors, lashing hooks
    fuse([[-.32,-.48],[-2.66,-2.82]].map(([a,b])=>at(bx(.02,.02,.02),(a+b)/2,1.10,s*1.0)),P1); add(bx(2.70,.022,.52),P1,-1.57,1.088,s*.94); add(bx(.014,.44,.52),RUB,-2.92,.86,s*.94); add(bx(.014,.30,.52),RUB,-.22,.93,s*.94); fuse(row(BF-.3,BR+.3,8,x=>at(bx(.020,.05,.022),x,FL+.02,z+s*.045)),STEEL); [-.2,-1.7,-3.3].forEach(x=>add(bx(.07,.035,.014),AMB,x,FL-.09,s*(BW-.03))); });
  add(bx(.035,.82,BW*2-.02,.008),G,BF,FL+.41,0); fuse([-.8,-.4,0,.4,.8].map(z=>at(bx(.03,.80,.05),BF+.026,FL+.41,z)),G);
  { const g=group(BR,0,0); add(bx(.035,.40,BW*2-.1,.008),G,0,FL+.20,0,g); fuse([.06,.34].map(y=>at(bx(.024,.040,2.24),-.022,FL+y,0)).concat(row(-1.05,1.05,7,z=>at(bx(.024,.36,.05),-.022,FL+.20,z))),G,g); fuse([-.8,0,.8].map(z=>at(cy(.014,.014,.12,8),-.022,FL,z,HP)),STEEL,g); SIDES.forEach(s=>{ add(bx(.03,.12,.05),STEEL,-.03,TOP-.08,s*1.10,g); cable([[-.02,TOP-.06,s*1.10],[-.06,FL+.20,s*1.0],[-.03,FL+.04,s*1.08]],.008,STEEL,g,12); });
    fuse([-.19,.19].map(k=>rodAt(V(-.055,FL+.02,-.5+k),V(-.055,.72,-.5+k),.012,8)).concat([.74,.94,1.14].map(y=>rodAt(V(-.055,y,-.69),V(-.055,y,-.31),.012,8)),[-.19,.19].map(k=>rodAt(V(-.055,FL+.02,-.5+k),V(.03,FL+.02,-.5+k),.012,8))),STEEL,g); }
  const NB=5, BOWS=row(BF+.0,BR+.05,NB,x=>x), CREST=2.88, prof=[];
  { const zs=BW+.016, yt2=2.66, r=.24; prof.push([zs+.010,1.94],[zs+.006,RT+.02],[zs-.004,2.20],[zs-.012,2.32],[zs-.022,yt2-r]); for(let i=1;i<=5;i++){ const a=i/5*1.30; prof.push([zs-.022-r+r*Math.cos(a),yt2-r+r*Math.sin(a)*1.10]); } [.66,.33,0].forEach(k=>{ const z0=prof[9][0]; prof.push([z0*k,CREST-(CREST-prof[9][1])*k*k]); }); }
  const PR=[...prof,...prof.slice(0,-1).reverse().map(([z,y])=>[-z,y])], N1=PR.length-1, ease=(a,b,v)=>{ const t=Math.max(0,Math.min(1,(v-a)/(b-a))); return t*t*(3-2*t); };
  const sheet=(m,x0,x1,n,off=0,amp=1,j0=0,j1=N1)=>{ const P=[],U=[],I=[],w=j1-j0+1;
    for(let i=0;i<=n;i++) for(let j=j0;j<=j1;j++){ const x=x0+(x1-x0)*i/n, u=Math.max(0,Math.min(NB-1,(BOWS[0]-x)/(BOWS[0]-BOWS[NB-1])*(NB-1))), [z,y]=PR[j], c=ease(RT,RT+.2,y), sag=Math.pow(Math.abs(Math.sin(u*PI)),.8)*amp*c, e=ease(.7,1.15,Math.abs(z)), up=ease(2.35,2.70,y);
      P.push(x,y-.055*sag*up+off*up+.005*c*Math.sin(x*15+j*.8)-(j===0||j===N1?.014*Math.abs(Math.sin(x*7.5)):0),z-Math.sign(z)*(.048*sag*e-off*e)); U.push(x*.6,y+z); }
    for(let i=0;i<n;i++) for(let j=0;j<w-1;j++){ const a=i*w+j,b=a+w; I.push(a,b+1,b,a,a+1,b+1); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,m); };
  sheet(TILT,BF+.04,BR-.02,56); BOWS.forEach(x=>sheet(TILT2,x+.03,x-.03,1,.006,0));
  { const g=new THREE.ExtrudeGeometry(new THREE.Shape(PR.map(([z,y])=>new THREE.Vector2(-z,y))),{depth:.012,bevelEnabled:false}); g.rotateY(HP); add(g,TILT2,BF+.03,0,0); add(bx(.012,.26,.46),RUB,BF+.05,2.44,0); }
  SIDES.forEach(s=>{ const z=s*(BW+.034), n=25; cable(Array.from({length:n},(_,i)=>[BF-.05-(LB-.1)*i/(n-1),i%2?1.70:1.97,z]),.007,ROPE,undefined,84); fuse(row(BF-.05,BR+.05,13,x=>at(cy(.016,.016,.012,10),x,1.97,z-s*.004,HP)),STEEL); [1,2,3].forEach(i=>rod([BOWS[i],2.50,s*(BW+.0)],[BOWS[i],1.60,s*(BW+.045)],.006,ROPE,undefined,5));
    fuse([0,1].map(i=>rodAt(V(BR+.05,FL+.02,s*(BW-.06)),V(BR+.05,2.50,s*(BW-.05)),.020,8)),P1); });
  // tail opening: rolled curtain, end bow, benches and load inside
{ const v=PR.filter(q=>q[1]>2.40), g=new THREE.ExtrudeGeometry(new THREE.Shape(v.map(([z,y])=>new THREE.Vector2(-z*.995,y-.004))),{depth:.014,bevelEnabled:false}); g.rotateY(HP); add(g,TILT2,BR-.015,0,0); } put(cy(.080,.080,2.24,14),TILT2,BR-.02,2.38,0,undefined,HP); [-.7,0,.7].forEach(z=>{ put(tor(.085,.01,5,14),RUB,BR-.02,2.38,z); add(bx(.012,.26,.03),RUB,BR-.022,2.52,z); });
  SIDES.forEach(s=>fuse([.86,.98,1.10].map(z=>at(bx(LB-.2,.026,.09),MX,1.66,s*z)),PLANK)); SIDES.forEach(s=>fuse(row(BF-.4,BR+.4,4,x=>at(bx(.04,.44,.26),x,1.44,s*.98)),P3));
  [[-3.0,1.23,.16,.70],[-3.02,1.54,.12,.62],[-2.2,1.23,-.10,.66]].forEach(([x,y,z,w],i)=>{ add(bx(w,.30,.50,.01),i%2?P1:P3,x,y+.15,z); fuse([-.25,.25].map(k=>at(bx(.03,.31,.51),x+k,y+.15,z)),PLANK); }); roll(-3.18,FL+.13,-.34,.44,.12,CANV,undefined,false,2); 
  { const m=sheet(TEAM,-1.03,-1.55,10,.012,1,11,13); m.name='mark'; }
  // tail beam, lamps, pintle, plate, tools along the frame
  add(bx(.10,.18,2.20,.012),P3,-3.42,.92,0); SIDES.forEach(s=>{ add(bx(.05,.12,.32,.01),DARK,-3.49,.92,s*.86); [[-.09,TAIL],[0,AMB],[.09,TAIL]].forEach(([k,m])=>add(bx(.012,.075,.07),m,-3.518,.92,s*.86+k)); [-.024,.024].forEach(k=>add(bx(.09,.10,.02),STEEL,-3.50,.92,s*.50+k)); put(tor(.045,.014,8,16),STEEL,-3.55,.90,s*.50); }); add(bx(.10,.14,.14,.012),STEEL,-3.50,.88,0); put(tor(.050,.018,8,18),STEEL,-3.555,.88,0,undefined,HP); add(bx(.012,.10,.42),PALE,-3.474,.96,.27); fuse([-.15,-.09,-.03,.03,.09,.15].map((z,i)=>at(bx(.004,.052,i%2?.026:.012),-3.482,.96,.27+z)),DARK);
  SIDES.forEach(s=>{ cable([[1.4,.90,s*.45],[.3,.88,s*.46],[-1.0,.91,s*.45],[-3.0,.90,s*.45]],.012,RUB); fuse([1.0,.0,-1.4,-2.8].map(x=>at(bx(.03,.05,.04),x,.90,s*.435)),STEEL); AX.forEach(x=>cable([[x-.26,.86,s*.44],[x-.20,.74,s*.54],[x-.07,.60,s*.60]],.011,RUB,undefined,10)); });
}});
