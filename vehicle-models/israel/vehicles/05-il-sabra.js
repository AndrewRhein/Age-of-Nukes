// Sabra light tank (Elbit): long low ASCOD-type hull with the engine in front, seven small road wheels, flat angular turret amidships, 105 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'il-sabra', nation:'Israel', name:'Sabra', role:'Light tank, 105 mm gun on a long tracked hull', build(K){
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
  // ---------- running gear ----------
  // cfg.fwd: drive sprocket in front, idler behind. cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...(c.fwd?c.sp:c.id)), spr = C(...(c.fwd?c.id:c.sp));   // idl = front end of the loop, spr = rear end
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
    const R=c.wr, tw=.185;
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
        put(tyreG,RUB,x,wy,z+sd*.125,undefined,face); put(tyreG,RUB,x,wy,z-sd*.125,undefined,face);
        put(discG,c.wm,x,wy,z+sd*.125,undefined,face); put(backG,c.wm,x,wy,z-sd*.125,undefined,face); put(discG,c.wm,x,wy,z-sd*.125,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*.125,undefined,face); put(hubG,c.wm,x,wy,z+sd*.225,undefined,face); put(boltG,STEEL,x,wy,z+sd*.125,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.24,undefined,HP);
        beam([x,wy,z-sd*.31],[x+.27,wy+.16,z-sd*.31],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.32,undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.27],[x+.33,wy+.42,z-sd*.27],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.29,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]-.3,c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
    });
  }


  // =====================================================================
  // HULL: long shallow glacis, sponson sides leaning in, thin skirts, ramp in the tail
  // =====================================================================
  const YD=1.68, XR=-3.42, XG=1.46, XN=3.42, YN=1.00, SL=(YD-YN)/(XN-XG), GA=Math.atan(SL), glY=x=>x<XG?YD:YD-(x-XG)*SL, YS=1.15;
  const wTop=x=>x<XG?1.27:1.27+(x-XG)/(XN-XG)*.21, wSh=x=>1.535;
  const GL=group(XG,YD,0); GL.rotation.z=-GA; const onGl=x=>(x-XG)/Math.cos(GA);
  function hull(){
    extrude([[XR,.82],[XR+.30,.45],[2.86,.45],[3.30,.74],[XN-.02,.92],[XN,YN],[2.8,1.12],[XR,1.12]],2.0,G,0,undefined,.014);
    { const S=x=>{ const y=glY(x), b=Math.min(1.06,y-.09), s=Math.min(YS,y-.035), a=wSh(x), t=wTop(x); return [x,[[b,-a+.02],[s,-a],[y,-t],[y,t],[s,a],[b,a-.02]]]; }; skin([XR,-1.5,.2,XG,2.1,2.8,XN].map(S),G); }
    fuse([at(bx(.016,.016,2.92),XN+.004,YN-.012,0),at(bx(.014,.010,2.50),XG,YD+.001,0)],P1);
    // lower nose plate, towing eyes, tow bar brackets
    { const g=group(3.09,.605,0), a=Math.atan2(.29,.44); g.rotation.z=a-HP; put(bx(.028,.48,1.80,.008),P1,.004,0,0,g); fuse([-.7,-.24,.24,.7].map(z=>at(bx(.03,.42,.045),.026,0,z)),P1,g); bolts([-.19,.19].flatMap(y=>row(-.82,.82,9,z=>[.024,y,z])),'x',STEEL,g); }
    SIDES.forEach(sd=>{ [-.034,.034].forEach(k=>add(bx(.19,.16,.026,.005),P1,XN+.0,.88,sd*.66+k)); put(tor(.056,.017,8,18),STEEL,XN+.07,.825,sd*.66); put(cy(.018,.018,.12,8),STEEL,XN+.05,.88,sd*.66,undefined,HP);
      put(bx(.018,.30,.50),RUB,XN-.055,.80,sd*1.28,undefined,0,0,.10); add(bx(.03,.04,.52),STEEL,XN-.045,.935,sd*1.28); put(bx(.018,.44,.50),RUB,XR-.012,.86,sd*1.28); bolts(row(-.20,.20,5,k=>[XR-.026,1.03,sd*1.28+k]),'x',STEEL); });
    // headlamps let into the front corners in armoured boxes
    SIDES.forEach(sd=>{ const x=onGl(3.16), z=sd*1.24; extrude([[-.20,0],[.15,0],[.15,.10],[.11,.15],[-.08,.15]],.38,G,z,GL,.012).position.x=x; add(bx(.012,.10,.31),GAP,x+.152,.052,z,GL); [[-.085,LAMP,.042],[.01,DARK,.034]].forEach(([k,m,r])=>put(cy(r,r,.03,16),m,x+.156,.053,z+sd*k,GL,0,0,HP)); add(bx(.02,.05,.06),TAIL,x+.156,.053,z+sd*.095,GL); fuse([-.12,-.04,.04,.12].map(k=>at(bx(.045,.115,.010),x+.170,.055,z+k)).concat([at(bx(.012,.010,.32),x+.184,.108,z)]),STEEL,GL);
      rod([x-.26,0,z],[x-.26,.30,z+sd*.05],.010,STEEL,GL); put(bx(.03,.17,.12,.008),DARK,x-.26,.33,z+sd*.05,GL,0,sd*.15); });
    // left glacis: add-on armour, driver under a hatch with three periscopes; trim vane bar
    [[2.26,2.86]].forEach(([a,b])=>[[-1.18,-.62],[-.60,-.04],[-.02,.54],[.56,1.12]].forEach(([p,q],i)=>{ const l=onGl(b)-onGl(a), x=onGl((a+b)/2), z=(p+q)/2; add(bx(l,.012,q-p),GAP,x,.004,z,GL); add(bx(l-.02,.050,q-p-.02,.010),i%2?GP:G,x,.030,z,GL); bolts([-l/2+.06,l/2-.06].flatMap(u=>[p+.06,q-.06].map(w=>[x+u,.058,w])),'y',STEEL,GL,.015); }));
    put(bx(.028,.08,2.02,.004),P1,onGl(2.94),.036,-.0,GL,0,0,-.3); fuse([-.8,-.3,.3,.8].map(z=>at(bx(.10,.05,.016),onGl(2.94)-.05,.026,z)),P1,GL);
    { const x=onGl(1.86), z=-.72; put(cy(.35,.40,.08,28),G,x,.018,z,GL); hatch(x,.05,z,.27,GP,GL,PI*.5); [-.62,0,.62].forEach(a=>scope(x+Math.cos(a)*.40,-.008,z+Math.sin(a)*.40,a,P1,GL,.17)); }
    { const L=[], x=onGl(3.10); for(let i=0;i<10;i++) L.push(at(bx(.15,.045,.130),x,.030,-.70+i*.155),at(cy(.016,.016,.145,8),x+.08,.030,-.70+i*.155,HP),at(bx(.045,.045,.028),x,.065,-.70+i*.155)); fuse(L,LINK,GL); }
    { const p=[[1.62,-1.22],[1.9,-1.31],[2.4,-1.33],[2.8,-1.26],[2.95,-.98]].map(([x,z])=>[onGl(x),.026,z]); cable(p,.015,ROPE,GL,36); [p[0],p[4]].forEach(q=>put(tor(.045,.014,6,14),STEEL,...q,GL,HP)); [2.1,2.62].forEach(x=>add(bx(.04,.035,.08),STEEL,onGl(x),.014,-1.315,GL)); }
    add(bx(.44,.012,.32),SLIP,onGl(1.80),.004,-.18,GL);
    // power pack on the right: hinged cover with louvres; exhaust in the right flank
    { const a=onGl(1.52), b=onGl(2.22); add(bx(b-a,.045,1.22,.010),GP,(a+b)/2,.018,.52,GL); grille((a+b)/2,.042,.52,.52,1.02,8,P1,GL); bolts([a+.04,b-.04].flatMap(x=>row(-.04,1.08,7,z=>[x,.044,z])),'y',STEEL,GL,.012); [.0,1.04].forEach(z=>grab([a+.22,.045,z],[a+.40,.045,z],[0,.03,0],STEEL,GL)); }
    // engine deck between glacis and turret
    grille(1.04,YD,.62,.44,.86,7,P1); panel(1.04,YD-.002,-.42,.48,.80,GP); SIDES.forEach(s=>put(tor(.042,.014,6,14),STEEL,1.34,YD+.032,s*1.16,undefined,0,HP));
    // sponson flanks: bolted flat armour modules leaning with the side
    SIDES.forEach(sd=>{ const F=facet([[1.40,YS,sd*1.535],[-3.36,YS,sd*1.535],[-3.36,YD,sd*1.27],[1.40,YD,sd*1.27]],[-1,1.2,0]); row(0,5,6,i=>i).forEach(i=>{ const a=i/6+.004, b=(i+1)/6-.004; if(sd>0&&i===0) return; const t=tile(F,a,b,.08,.92,.045,i%2?GP:G,undefined,{br:.014,bi:.05}), g=onFacet(F,t.at(0,0,0)); if(i%2) grab([-.09,0,0],[.09,0,0],[0,.032,0],STEEL,g); else fuse([-.20,.20].map(k=>at(bx(.05,.012,.32),k,.004,0)),P1,g); });
      // front corner, right side: armoured exhaust with slats
      if(sd>0){ const g=onFacet(F,F.pt(.085,.5)); add(bx(.72,.10,.42,.014),G,0,.04,0,g); add(bx(.62,.012,.32),GAP,0,.088,0,g); fuse(Array.from({length:9},(_,i)=>at(bx(.030,.040,.32),-.27+i*.068,.095,0,0,0,.6)),SOOT,g); } });
    // skirts: thin plates with a rubber lower half, team line along the top
    SIDES.forEach(sd=>{ const z=sd*1.560, n=7, a0=3.16, l=(a0-XR-.03)/n; for(let i=0;i<n;i++){ const b=a0-i*l-.007, a=b-l+.014, x=(a+b)/2, y1=1.17, y0=.86; extrude(i===0?[[a,y0],[b-.16,y0],[b+.10,1.0],[b+.10,1.06],[b-.02,y1-.03],[a,y1]]:[[a,y0],[b,y0],[b,y1],[a,y1]],.030,i%2?GP:G,z,undefined,.006);
        add(bx(l-.02-(i?0:.18),.17,.016,.003),RUB,x-(i?0:.09),y0-.075,z-sd*.006); bolts([-.38,-.13,.13,.38].map(k=>[x+k*l,y0+.05,z+sd*.018]).concat([-.36,.0,.34].map(k=>[x+k*l,y1-.095,z+sd*.018])),'z',STEEL,undefined,.013); grab([x-.07,1.0,z+sd*.013],[x+.07,1.0,z+sd*.013],[0,0,sd*.030],STEEL); add(bx(.09,.05,.05),STEEL,x,y1-.03,z-sd*.025); if(i) add(bx(l-.02,.030,.008),TEAM,x,y1-.022,z+sd*.016); } });
    // rear roof: ammunition hatch, panels, fuel fillers, tow cable, bags in a low rail
    panel(-2.72,YD-.002,-.62,.72,.66,GP); panel(-2.72,YD-.002,.62,.72,.66,GP); [-.62,.62].forEach(z=>grab([-2.80,YD+.02,z],[-2.64,YD+.02,z],[0,.035,0],STEEL)); add(bx(.60,.010,.34),SLIP,-2.72,YD+.004,0); SIDES.forEach(s=>{ put(cy(.080,.085,.035,18),P1,-2.18,YD+.012,s*1.12); put(tor(.042,.014,6,14),STEEL,-3.28,YD+.032,s*1.14,undefined,0,HP); }); bolts(row(-1.18,1.18,14,z=>[XR+.05,YD+.004,z]),'y',STEEL);
    towCable([[1.30,YD+.02,-1.20],[.6,YD+.018,-1.235],[-.6,YD+.018,-1.235],[-1.8,YD+.018,-1.235],[-2.9,YD+.018,-1.22]]); [.9,-.2,-1.3,-2.4].forEach(x=>add(bx(.05,.045,.06),STEEL,x,YD+.012,-1.225));
    // tail: ramp with a door in it, stowage boxes both sides, lamps, hooks, pintle
    { const x=XR; add(bx(.014,.92,1.36),GAP,x-.004,1.14,0); add(bx(.07,.88,1.32,.014),G,x-.036,1.14,0); add(bx(.012,.70,.62),GAP,x-.072,1.18,-.22); add(bx(.030,.68,.60,.006),GP,x-.080,1.18,-.22); fuse([.98,1.40].map(y=>at(cy(.022,.022,.12,10),x-.095,y,.10)),STEEL); grab([x-.095,1.14,-.44],[x-.095,1.28,-.44],[-.035,0,0],STEEL); fuse([-.56,.56].map(z=>at(cy(.034,.034,.14,12),x-.05,.70,z,HP)),STEEL); fuse([.86,1.18,1.48].map(y=>at(bx(.026,.030,.40),x-.082,y,.38)),P1); scope(x-.02,1.60,.40,PI,P1,undefined,.17);
      SIDES.forEach(sd=>{ const z=sd*1.05; add(bx(.34,.52,.62,.016),G,x-.16,1.32,z); add(bx(.36,.030,.64,.008),P1,x-.16,1.585,z); add(bx(.014,.42,.54),GAP,x-.332,1.31,z); add(bx(.022,.40,.52,.005),GP,x-.340,1.31,z); fuse([1.20,1.42].map(y=>at(cy(.016,.016,.09,10),x-.355,y,z+sd*.25)),STEEL); grab([x-.352,1.26,z-sd*.17],[x-.352,1.38,z-sd*.17],[-.03,0,0],STEEL); fuse([-.10,.0].map(k=>at(bx(.010,.012,.40),x-.354,1.31+k,z)),P1);
        add(bx(.10,.12,.22,.010),P1,x-.06,.985,sd*1.18); [[-.05,TAIL],[.05,LAMP]].forEach(([k,m])=>put(cy(.036,.036,.02,14),m,x-.115,.985,sd*1.18+k,undefined,0,0,HP)); hook(x+.02,.74,sd*.78,-1,P1); }); add(bx(.12,.16,.24,.012),P1,x-.02,.62,0); put(tor(.062,.022,8,18),STEEL,x-.10,.61,0,undefined,HP); }
    runningGear({fwd:true,tz:1.27,tw:.50,pitch:.150,wr:.300,wx:[2.26,1.48,.70,-.08,-.86,-1.64,-2.42],sp:[2.98,.74,.265],id:[-3.06,.68,.245],rr:[2.0,.9,-.3,-1.5,-2.5],ry:.955,rin:.06,sag:.010,wm:W,bolts:8,ribs:6,pads:true,teeth:11});
  }
  hull();

  // =====================================================================
  // TURRET: low, flat plates only, blunt arrow nose, upright flanks, long bustle with a bag rack
  // =====================================================================
  const TX=-.52; put(cy(1.02,1.04,.05,44),P1,TX,YD+.018,0); bolts(Array.from({length:26},(_,i)=>[TX+Math.cos(i*PI/13)*.99,YD+.048,Math.sin(i*PI/13)*.99]),'y',STEEL,undefined,.012);
  const T=group(TX,YD,0); T.userData.part='T'; put(cy(.95,.95,.12,40),GAP,0,.08,0,T);
  const RF=.76, YK=.24, SLOT=.33, LOW=[[1.58,.56],[.86,1.20],[-1.18,1.27],[-1.98,1.08]], TOP=[[.76,.50],[.40,.90],[-1.16,1.05],[-1.92,.94]], UND=[[1.26,.50],[.78,1.04],[-1.10,1.10],[-1.60,.98]];
  const sideFace=(A,B,ya,yb,i,sd)=>[[A[i][0],ya,sd*A[i][1]],[A[i+1][0],ya,sd*A[i+1][1]],[B[i+1][0],yb,sd*B[i+1][1]],[B[i][0],yb,sd*B[i][1]]];
  function turretBody(){
    SIDES.forEach(sd=>{ const h=o=>[...o,[o[3][0],SLOT-.01],[o[0][0],SLOT-.01]].map(([x,z])=>[x,z*sd]); slab(h(LOW),h(TOP),YK,RF,G,T); slab(h(UND),h(LOW),.065,YK,G,T); LOW.slice(0,-1).forEach((p,i)=>{ const q=LOW[i+1]; beam([p[0],YK,sd*p[1]],[q[0],YK,sd*q[1]],.016,.016,P1,T); });
      const c=[-.4,.4,sd*.4], F=[0,1,2].map(i=>facet(sideFace(LOW,TOP,YK,RF,i,sd),c)), N=facet([[LOW[0][0],YK,sd*SLOT],[LOW[0][0],YK,sd*LOW[0][1]],[TOP[0][0],RF,sd*TOP[0][1]],[TOP[0][0],RF,sd*SLOT]],c);
      tile(N,.04,.96,.03,.96,.035,GP,T,{br:.013,bi:.05}); { const t=tile(F[0],.02,.98,.04,.95,.050,G,T,{br:.017,bi:.06}); boltsN([t.at(-.10,-.24,.004),t.at(.10,-.24,.004),t.at(.0,.20,.004)],F[0].N,.014,T); }
      [[.012,.33],[.34,.66],[.67,.988]].forEach(([a,b],i)=>{ const t=tile(F[1],a,b,.04,.95,.050,i%2?GP:G,T,{br:.016,bi:.06}), g=onFacet(F[1],t.at(0,0,0),T); if(i===1) grab([-.09,0,0],[.09,0,0],[0,.032,0],STEEL,g); else fuse([at(bx(.42,.010,.014),0,.004,-.08),at(bx(.42,.010,.014),0,.004,.08)],P1,g); });
      { const t=tile(F[2],.03,.97,.05,.94,.035,GP,T,{br:.013}), g=onFacet(F[2],t.at(0,0,0),T); fuse([-.22,.22].flatMap(k=>[at(bx(.034,.018,.08),k,.008,-.17),at(bx(.034,.018,.06),k,.008,.17)]),STEEL,g); grab([-.06,0,.06],[.06,0,.06],[0,.03,0],STEEL,g); }
      [[.52,.78],[-1.76,.86]].forEach(([x,z])=>put(tor(.040,.014,6,14),STEEL,x,RF+.030,sd*z,T,0,.4)); });
    add(bx(2.52,RF-.10,SLOT*2+.02),G,-.70,(RF+.10)/2,0,T); add(bx(.08,.46,1.92),G,-1.95,.46,0,T); fuse([at(bx(2.40,.010,.012),-.66,RF+.002,SLOT),at(bx(2.40,.010,.012),-.66,RF+.002,-SLOT)],P1,T); bolts(row(-.84,.84,11,z=>[-1.84,RF+.004,z]),'y',STEEL,T,.012);
  }
  function turretGun(){ const GN=group(.72,.42,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), x1=4.62;
    add(bx(.60,.44,.62),GAP,-.08,0,0,GN); extrude([[-.10,-.24],[.96,-.24],[1.14,-.10],[1.12,.11],[.34,.33],[-.10,.33]],.60,G,0,GN,.016); { const t=Math.atan2(.22,.78), g=group(.73,.22,0,GN); g.rotation.z=-t; add(bx(.66,.022,.52,.006),GP,0,.012,0,g); bolts([-.28,0,.28].flatMap(x=>[-.21,.21].map(z=>[x,.026,z])),'y',STEEL,g,.014); }
    add(bx(.03,.17,.34,.006),P1,1.125,0,0,GN); bolts([-.06,.06].flatMap(y=>[-.14,.14].map(z=>[1.142,y,z])),'x',STEEL,GN,.012); put(cy(.022,.022,.12,10),STEEL,1.15,.02,.225,GN,0,0,HP); put(cy(.030,.030,.03,12),GAP,1.13,.02,.225,GN,0,0,HP);
    // 105 mm tube: recoil collar, sleeve in sections, bore evacuator past the middle, plain muzzle with a reference mirror
    tube(1.10,1.34,.145,.125,PS); tube(1.32,1.40,.128,.128,STEEL); tube(1.40,2.68,.094,.090,PS); tube(2.68,2.77,.092,.124,PS); tube(2.77,3.36,.126,.126,PS); tube(3.36,3.45,.124,.090,PS); tube(3.45,x1-.20,.088,.080,PS); tube(x1-.20,x1,.066,.066,STEEL); tube(x1-.045,x1+.002,.075,.075,STEEL); tube(x1-.02,x1+.004,.0525,.0525,GAP,16);
    [[1.82,.095],[2.26,.094],[2.72,.110],[3.06,.127],[3.41,.108],[3.86,.088],[x1-.22,.083]].forEach(([x,r])=>{ tube(x-.013,x+.013,r+.004,r+.004,P1); add(bx(.030,.026,.026),STEEL,x,r+.008,0,GN); }); add(bx(.11,.045,.07,.008),P1,x1-.10,.086,0,GN); add(bx(.012,.03,.045),GLASS,x1-.157,.088,0,GN); }
  function turretRoof(){
    // gunner's sight on the right in an armoured housing with open doors
    { const g=group(.22,RF-.10,.58,T); add(bx(.46,.40,.40,.016),G,0,.12,0,g); add(bx(.012,.19,.32),GAP,.232,.20,0,g); add(bx(.012,.14,.15),GLASS,.238,.20,-.06,g); add(bx(.012,.09,.09),GLASS,.238,.195,.09,g); add(bx(.52,.022,.47,.005),P1,.03,.33,0,g); SIDES.forEach(s=>put(bx(.15,.20,.016),P1,.300,.19,s*.205,g,0,-s*.25)); bolts([-.18,.0,.18].flatMap(x=>[-.18,.18].map(z=>[x,.344,z])),'y',STEEL,g,.011); }
    // commander's hatch on the right, panoramic sight ahead of it on the centre line
    { const C=group(-.62,RF,.50,T); put(cy(.38,.42,.08,30),G,0,.035,0,C); hatch(0,.065,0,.28,GP,C,PI); for(let i=0;i<8;i++){ const a=-1.92+i*.55; scope(Math.cos(a)*.37,.035,Math.sin(a)*.37,a,P1,C,.14); } }
    { const S=group(-.10,RF,.02,T); put(cy(.18,.20,.06,24),P1,0,.025,0,S); put(cy(.15,.16,.10,22),PS,0,.10,0,S); put(cy(.162,.162,.025,22),STEEL,0,.16,0,S); add(bx(.28,.25,.29,.035),G,0,.30,0,S); add(bx(.012,.13,.13),GLASS,.143,.31,-.05,S); add(bx(.012,.07,.07),GLASS,.143,.305,.085,S); add(bx(.31,.015,.32,.004),P1,.01,.432,0,S); fuse([-1,1].map(s=>at(cy(.042,.042,.02,12),0,.30,s*.153,HP)),STEEL,S); }
    // loader's hatch and a remote 7.62 mm mount on the left
    hatch(-.76,RF-.005,-.54,.25,GP,T,PI); [-.6,0,.6].forEach(a=>scope(-.76+Math.cos(a)*.36,RF-.01,-.54+Math.sin(a)*.36,a,P1,T,.13));
    { const g=group(-.12,RF,-.56,T); put(cy(.16,.18,.05,22),P1,0,.02,0,g); put(cy(.12,.13,.08,20),PS,0,.085,0,g); SIDES.forEach(k=>add(bx(.16,.24,.026,.006),P1,0,.23,k*.085,g)); const w=group(.02,.29,0,g); add(bx(.44,.09,.07,.008),STEEL,0,0,0,w); put(cy(.013,.015,.56,10),STEEL,.48,.012,0,w,0,0,-HP); put(cy(.020,.020,.09,10),DARK,.78,.012,0,w,0,0,HP); add(bx(.24,.16,.14,.010),P1,-.02,-.02,.17,w); add(bx(.18,.15,.13,.012),G,.04,.02,-.165,w); add(bx(.010,.09,.08),GLASS,.134,.025,-.165,w); put(cy(.024,.024,.30,10),STEEL,0,-.01,0,w,HP); }
    // laser warners, ventilator, panels, patches, aerials, weather mast
    [[.50,.80,-.5],[-1.86,.80,-2.4]].forEach(([x,z,a])=>SIDES.forEach(s=>{ const g=group(x,RF-.03,s*z,T); g.rotation.y=s*a; put(cy(.042,.050,.05,14),P1,0,.03,0,g); add(bx(.09,.08,.09,.010),P1,0,.09,0,g); add(bx(.010,.045,.055),GLASS,.047,.095,0,g); }));
    panel(-1.46,RF-.004,.44,.56,.66,GP,T); panel(-1.46,RF-.004,-.44,.56,.66,GP,T); add(bx(.40,.010,.30),SLIP,-1.46,RF+.020,.44,T); cloth(.36,.48,TEAM,-1.46,RF+.032,-.44,T,0,.002); put(lathe([[.10,0],[.10,.04],[.07,.07],[0,.08]],18),P1,-1.10,RF,.0,T);
    whip(-1.80,RF-.02,-.62,1.8,T); whip(-1.80,RF-.02,.62,1.4,T); rod([-1.28,RF,.02],[-1.28,RF+.36,.02],.010,STEEL,T); put(cy(.026,.026,.07,12),DARK,-1.28,RF+.39,.02,T);
    SIDES.forEach(sd=>{ const g=group(.58,.50,sd*1.10,T); g.rotation.y=-sd*.80; add(bx(.24,.04,.44,.006),P1,-.02,-.05,0,g); add(bx(.03,.22,.44,.006),P1,-.13,.06,0,g); smoke(-.01,.02,0,0,4,2,P1,g,.038); });
  }
  function rack(){ const X0=-1.98, X1=-2.44, a=.24, b=.60, Z=.96, r=.012, L=[]; [a,(a+b)/2,b].forEach(y=>{ L.push(rodAt(V(X1,y,-Z),V(X1,y,Z),r,8)); SIDES.forEach(s=>L.push(rodAt(V(X0,y,s*Z),V(X1,y,s*Z),r,8))); }); row(-Z,Z,8,z=>L.push(rodAt(V(X1,a,z),V(X1,b,z),r*.85,8))); fuse(L,P1,T); fuse(row(X0-.03,X1+.03,5,x=>at(bx(.05,.014,1.92),x,a,0)).concat([-1,0,1].map(z=>at(bx(.46,.014,.04),(X0+X1)/2,a-.006,z*.9))),P1,T);
    bag(-2.22,a+.01,-.62,.36,.32,.54,CANV,T,0,2); bag(-2.22,a+.01,.0,.36,.28,.46,CANV2,T,.06,2); can(-2.21,a+.01,.42,P1,T,0); can(-2.21,a+.01,.60,P1,T,0); roll(-2.22,b+.0,-.36,.96,.075,CANV2,T); }
  turretBody(); turretGun(); turretRoof(); rack();
}});
