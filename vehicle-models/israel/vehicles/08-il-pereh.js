// Pereh: missile carrier disguised as a Magach tank. False gun on the turret, twelve-cell Spike NLOS launcher raised out of the roof, data-link mast.
// Axes: +X front, +Y up, +Z right. Units = metres.
// Shared with il-flame: the Magach hull, magachHull().
registerVehicle({ id:'il-pereh', nation:'Israel', name:'Pereh', role:'Missile carrier disguised as a tank, raised launcher for twelve Spike NLOS', build(K){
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
  // MAGACH HULL (M60 family): straight wedge glacis with bolted add-on armour, wide fenders with lockers,
  // six small road wheels showing under short skirts, louvred engine deck and louvred doors in the tail
  // =====================================================================
  const YD=1.62, YF=1.215, XR=-3.42, XG=1.62, XN=3.42, YN=1.02, SL=(YD-YN)/(XN-XG), GA=Math.atan(SL), glY=x=>x<XG?YD:YD-(x-XG)*SL;
  const GL=group(XG,YD,0); GL.rotation.z=-GA; const onGl=x=>(x-XG)/Math.cos(GA);        // glacis frame: +x down the slope, +y plate normal
  function magachHull(){
    extrude([[XR,.84],[XR+.34,.48],[2.42,.48],[3.02,.68],[XN-.03,.92],[XN,YN],[2.9,YF],[XR,YF]],2.02,G,0,undefined,.014);
    { const S=x=>{ const y=glY(x), k=Math.max(0,(x-1.3)/2.12), a=1.062-.05*k, b=1.01-.06*k; return [x,[[.98,-a],[Math.max(.985,y-.17),-a+.008],[y,-b],[y,b],[Math.max(.985,y-.17),a-.008],[.98,a]]]; }; skin([XR,-1.0,.6,XG,2.2,2.8,XN].map(S),G); }
    // lower nose: wear plate, stiffeners, towing eyes with shackles, mine-plough brackets
    { const g=group(2.74,.60,0), a=Math.atan2(.22,.62); g.rotation.z=a-HP; put(bx(.028,.60,1.80,.008),P1,.0,0,0,g); fuse([-.72,-.25,.25,.72].map(z=>at(bx(.03,.52,.045),.022,0,z)),P1,g); bolts([-.25,.25].flatMap(y=>row(-.84,.84,9,z=>[.020,y,z])),'x',STEEL,g); }
    SIDES.forEach(sd=>{ [-.034,.034].forEach(k=>add(bx(.22,.17,.028,.005),P1,XN+.01,.92,sd*.68+k)); put(tor(.060,.018,8,18),STEEL,XN+.08,.865,sd*.68); put(cy(.018,.018,.13,8),STEEL,XN+.06,.92,sd*.68,undefined,HP); add(bx(.07,.20,.26,.01),P1,XN-.055,.86,sd*.34); bolts([-.08,.08].flatMap(k=>[.80,.92].map(y=>[XN-.012,y,sd*.34+k])),'x',STEEL); });
    // glacis: thick bolted armour modules in two rows, cut out for the driver in the middle
    { const mod=(a,b,p,q,m)=>{ const x0=onGl(a), x1=onGl(b), l=x1-x0, x=(x0+x1)/2, z=(p+q)/2, w=q-p; add(bx(l,.012,w),GAP,x,.004,z,GL); add(bx(l-.022,.075,w-.022,.012),m,x,.042,z,GL); bolts([-l/2+.07,l/2-.07].flatMap(u=>[p+.07,q-.07].map(v=>[x+u,.084,v])),'y',STEEL,GL,.017); [-1,1].forEach(k=>put(tor(.030,.010,6,12),STEEL,x,.088,z+k*(w/2-.17),GL,0,HP,0)); };
      [[-.92,-.40],[.40,.92]].forEach(([p,q],i)=>mod(1.74,2.52,p,q,i?G:GP)); [[-.93,-.47],[-.46,0],[.01,.46],[.47,.93]].forEach(([p,q],i)=>mod(2.54,3.10,p,q,i%2?GP:G)); add(bx(.03,.10,1.84,.005),P1,onGl(3.16),.045,0,GL); fuse([-.7,-.25,.25,.7].map(z=>at(bx(.10,.06,.018),onGl(3.16)+.05,.03,z)),P1,GL);
      // two lengths of spare track across the toe of the plate
      const L=[]; for(let i=0;i<9;i++) L.push(at(bx(.17,.05,.145),onGl(3.30),.035,-.68+i*.17),at(cy(.018,.018,.16,8),onGl(3.30)+.09,.035,-.68+i*.17,HP),at(bx(.05,.05,.03),onGl(3.30),.075,-.68+i*.17)); fuse(L,LINK,GL); }
    // driver in the middle: low hatch, three periscopes
    { const x=onGl(2.24); put(cy(.33,.37,.08,28),G,x,.015,0,GL); hatch(x,.045,0,.25,GP,GL,HP); [-.6,0,.6].forEach(a=>scope(x+Math.cos(a)*.37,-.01,Math.sin(a)*.37,a,P1,GL,.17)); }
    // fenders: plate, valance, brackets, front guard rolled over the idler, rubber flaps
    SIDES.forEach(sd=>{ const z=sd*1.405, x1=2.64, L=x1-XR;
      add(bx(L,.022,.70),G,(x1+XR)/2,YF+.011,z); add(bx(L,.07,.016),P1,(x1+XR)/2,YF-.025,sd*1.757); fuse(row(-3.2,2.4,9,x=>at(bx(.018,.10,.60),x,YF-.05,sd*1.40)),P1);
      const q=[[2.62,YF+.022],[2.98,YF+.015],[3.20,YF-.06],[3.35,YF-.19],[3.40,.86]], w=.020; extrude([...q,...q.slice().reverse().map(([x,y],i)=>[x-w*(i<3?1:0),y-w*(i<3?.4:1)])],.69,G,z,undefined,0);
      put(bx(.016,.26,.66,.003),RUB,3.408,.76,z,undefined,0,0,-.05); bolts(row(-.28,.28,5,k=>[3.408,.875,z+k]),'x',STEEL); beam([3.05,YF-.08,sd*1.10],[3.30,YF-.20,sd*1.00],.03,.03,P1);
      put(bx(.016,.40,.68,.003),RUB,XR-.012,1.0,z); bolts(row(-.28,.28,5,k=>[XR-.024,1.16,z+k]),'x',STEEL); add(bx(.03,.05,.72),P1,XR,YF-.01,z);
      // lamp in its guard, marker lamp, mirror
      light(3.02,YF+.17,sd*1.34,sd,P1,undefined,sd<0); add(bx(.09,.07,.10,.01),P1,2.92,YF+.055,sd*1.64); add(bx(.012,.04,.07),TAIL,2.968,YF+.06,sd*1.64);
      rod([2.70,YF+.02,sd*1.65],[2.72,YF+.38,sd*1.69],.011,STEEL); put(bx(.045,.19,.15,.010),DARK,2.73,YF+.44,sd*1.69,undefined,0,sd*.2); put(bx(.008,.15,.12),GLASS,2.704,YF+.44,sd*1.687,undefined,0,sd*.2);
      [1.42,-3.24].forEach(x=>put(tor(.045,.015,6,14),STEEL,x,YD+.035,sd*.86,undefined,0,HP)); });
    // fender lockers, tall air cleaners with intake louvres amidships, tools, jerrycans, tow cable
    SIDES.forEach(sd=>{ const z=sd*1.40, y=YF+.022; [[2.12,.86],[1.20,.88],[.30,.84]].forEach(([x,l],i)=>bin(x,y,z,l,.29,.56,sd,i%2?G:GP));
      { const x=-.72, l=1.0; add(bx(l,.38,.62,.035),G,x,y+.19,z); add(bx(l+.02,.028,.64,.008),P1,x,y+.385,z); add(bx(.62,.20,.012),GAP,x-.10,y+.20,z+sd*.312); fuse(Array.from({length:7},(_,i)=>at(bx(.60,.010,.03),x-.10,y+.12+i*.028,z+sd*.318,sd*.6)),P1); fuse([-.40,.40].flatMap(k=>[at(bx(.03,.09,.02),x+k,y+.31,z+sd*.316)]),STEEL); put(cy(.055,.055,.10,14),STEEL,x+.40,y+.17,z+sd*.32,undefined,HP); add(bx(.42,.010,.44),SLIP,x-.04,y+.402,z); [-.30,.30].forEach(k=>grab([x+k-.06,y+.398,z],[x+k+.06,y+.398,z],[0,.03,0],STEEL)); }
      bin(-1.72,y,z,.86,.29,.56,sd,GP); bin(-2.98,y,z,.72,.29,.56,sd,G);
      [[2.12,.86],[.30,.84],[-2.98,.72]].forEach(([x,l])=>{ fuse([-.17,0,.17].map(k=>at(bx(l*.80,.010,.030),x,y+.294,z+k)),P1); fuse([-.30,.30].map(k=>at(bx(.035,.012,.585),x+k*l,y+.296,z)),RUB); }); add(bx(.62,.010,.40),SLIP,1.20,y+.294,-1.40); });
    tools(-2.44,YF+.03,1.50,0); tools(-2.44,YF+.03,1.24,PI); [0,1].forEach(i=>can(-2.32-i*.20,YF+.024,-1.40,P1,undefined,HP)); bag(1.20,YF+.31,1.43,.70,.17,.42,CANV,undefined,.04,2); roll(-1.72,YF+.40,-1.43,.78,.085,CANV2,undefined,true,2); roll(2.12,YF+.40,-1.44,.70,.075,CANV,undefined,true,2);
    towCable([[1.46,YD+.02,-.90],[.8,YD-.10,-1.105],[-.4,YD-.10,-1.105],[-1.4,YD-.10,-1.10],[-2.3,YD-.05,-1.07],[-3.05,YD+.02,-.95]]); [.7,-.5,-1.7].forEach(x=>add(bx(.05,.05,.05),STEEL,x,YD-.10,-1.10));
    // engine deck: three rows of transverse louvres, centre spine, fillers
    { const x0=-1.02, y=YD+.045; add(bx(x0-XR-.04,.055,1.94,.012),G,(x0+XR)/2+.01,YD+.018,0); [[-1.42,.62,7],[-2.12,.66,8],[-2.88,.74,9]].forEach(([x,l,n])=>[-.475,.475].forEach(z=>grille(x,y,z,l,.86,n,P1))); add(bx(2.30,.030,.055,.005),GP,-2.22,y+.014,0); put(cy(.080,.085,.035,18),P1,-1.77,y+.012,.93); put(cy(.080,.085,.035,18),P1,-1.77,y+.012,-.93); bolts(row(-.93,.93,12,z=>[x0-.04,y+.004,z]),'y',STEEL); }
    // tail: two big louvred doors, telephone box, lamps, hooks, pintle, guard bar
    { const x=XR; SIDES.forEach(sd=>{ const z=sd*.49; add(bx(.014,.56,.90),GAP,x-.006,1.27,z); fuse(Array.from({length:9},(_,i)=>at(bx(.055,.010,.88),x-.024,1.035+i*.059,z,0,0,.6)),P1); fuse([at(bx(.05,.60,.045),x-.024,1.27,z-.445),at(bx(.05,.60,.045),x-.024,1.27,z+.445),at(bx(.05,.045,.93),x-.024,1.555,z),at(bx(.05,.045,.93),x-.024,.985,z),at(bx(.045,.56,.025),x-.030,1.27,z)],G); fuse([1.10,1.44].map(y=>at(cy(.020,.020,.11,10),x-.05,y,z+sd*.45)),STEEL); grab([x-.05,1.22,z-sd*.40],[x-.05,1.34,z-sd*.40],[-.035,0,0],STEEL);
        add(bx(.09,.13,.24,.012),P1,x-.04,1.13,sd*1.42); add(bx(.012,.08,.08),TAIL,x-.090,1.13,sd*1.42-.05); add(bx(.012,.08,.06),LAMP,x-.090,1.13,sd*1.42+.05); hook(x-.0,.86,sd*.66,-1,P1); });
      add(bx(.13,.26,.20,.012),P1,x-.05,1.36,1.18); add(bx(.012,.20,.15),P2,x-.120,1.36,1.18); add(bx(.18,.20,.30,.015),P1,x-.03,.84,0); put(tor(.07,.024,8,18),STEEL,x-.14,.82,0,undefined,HP); }
    runningGear({tz:1.405,tw:.66,pitch:.157,wr:.335,wx:[2.04,1.20,.36,-.48,-1.32,-2.16],id:[2.92,.80,.27],sp:[-2.92,.80,.28],rr:[1.62,-.05,-1.75],ry:1.085,rin:.08,sag:.012,wm:W,bolts:10,ribs:6,pads:true,teeth:11});
    // short steel skirts in seven plates, rubber edge below, thin team line along the top
    SIDES.forEach(sd=>{ const z=sd*1.772, n=7, a0=2.78, l=(a0-XR-.02)/n; for(let i=0;i<n;i++){ const b=a0-i*l-.008, a=b-l+.016, x=(a+b)/2, y0=.80, y1=YF+.045;
        extrude(i===0?[[a,y0],[b-.10,y0],[b+.22,.98],[b+.22,y1-.10],[b+.06,y1],[a,y1]]:i===n-1?[[a+.24,y0],[b,y0],[b,y1],[a,y1],[a,.98]]:[[a,y0],[b,y0],[b,y1],[a,y1]],.034,i%2?GP:G,z,undefined,.007);
        if(i&&i<n-1) add(bx(l-.04,.10,.014),RUB,x,y0-.040,z-sd*.005); bolts([-.36,-.12,.12,.36].map(k=>[x+k*l,y1-.075,z+sd*.021]).concat([-.24,.32].map(k=>[x+k*l,y0+.09,z+sd*.021])),'z',STEEL,undefined,.014); fuse([-.25,.25].map(k=>at(bx(.05,.27,.012),x+k*l,1.00,z+sd*.021)),P1); grab([x-.07,1.02,z+sd*.016],[x+.07,1.02,z+sd*.016],[0,0,sd*.032],STEEL); add(bx(.10,.05,.06),STEEL,x,y1-.03,z-sd*.030);
        add(bx(l-.03,.030,.008),TEAM,x,y1-.020,z+sd*.018); } });
  }
  magachHull();
  // turret ring
  const TX=.22; put(cy(1.06,1.08,.05,44),P1,TX,YD+.018,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.03,YD+.048,Math.sin(i*PI/14)*1.03]),'y',STEEL,undefined,.012);
  const T=group(TX,YD,0); T.userData.part='T'; put(cy(1.0,1.0,.14,40),GAP,0,.09,0,T);
  // plan outline (right half, front to tail) at two heights -> closed half solid
  const halfOut=(o,sd)=>[...o,[o[o.length-1][0],0],[o[0][0],0]].map(([x,z])=>[x,z*sd]);
  // four corners of side face i between a lower and an upper outline
  const sideFace=(A,B,ya,yb,i,sd)=>[[A[i][0],ya,sd*A[i][1]],[A[i+1][0],ya,sd*A[i+1][1]],[B[i+1][0],yb,sd*B[i+1][1]],[B[i][0],yb,sd*B[i][1]]];

  // =====================================================================
  // TURRET: big slab-sided box of bolted armour, false gun in front, launcher raised out of the open roof
  // =====================================================================
  const RF=.93, Y0=.17, LOW=[[1.60,.36],[.98,1.30],[-.60,1.42],[-2.30,1.36]], TOP=[[1.22,.34],[.72,1.10],[-.62,1.27],[-2.24,1.22]], UND=[[1.36,.36],[.86,1.16],[-.60,1.26],[-2.10,1.20]];
  function turretBody(){
    SIDES.forEach(sd=>{ slab(halfOut(LOW,sd),halfOut(TOP,sd),Y0,RF,G,T); slab(halfOut(UND,sd),halfOut(LOW,sd),.075,Y0,G,T); LOW.slice(0,-1).forEach((p,i)=>{ const q=LOW[i+1]; beam([p[0],Y0,sd*p[1]],[q[0],Y0,sd*q[1]],.016,.016,P1,T); });
      const c=[-.5,.5,0], F=[0,1,2].map(i=>facet(sideFace(LOW,TOP,Y0,RF,i,sd),c));
      // cheek: two heavy modules; flank: tall modules with gaps
      [[.02,.50],[.51,.98]].forEach(([a,b],i)=>{ const t=tile(F[0],a,b,.04,.95,.085,i?G:GP,T,{br:.018,bi:.075}), g=onFacet(F[0],t.at(0,0,0),T); [-1,1].forEach(k=>put(tor(.036,.012,6,14),STEEL,k*.16,.02,-.20,g,0,0,0)); fuse([at(bx(.012,.012,.50),.0,.002,0)],P1,g); });
      [[.02,.50],[.51,.985]].forEach(([a,b],i)=>{ const t=tile(F[1],a,b,.05,.95,.070,i?GP:G,T,{br:.017,bi:.07}), g=onFacet(F[1],t.at(0,.10,0),T); grab([-.08,0,0],[.08,0,0],[0,.035,0],STEEL,g); bolts([[-.0,.004,-.20],[-.0,.004,.36]],'y',STEEL,g,.015); });
      // rear flank: three locker doors with hinges and hasps
      [[.02,.335],[.345,.66],[.67,.985]].forEach(([a,b],i)=>{ const t=tile(F[2],a,b,.05,.95,.040,i===1?G:GP,T,{br:.013}), g=onFacet(F[2],t.at(0,0,0),T); fuse([-.17,.17].flatMap(k=>[at(bx(.040,.018,.09),k,.006,-.27),at(bx(.034,.020,.07),k,.008,.27)]),STEEL,g); grab([-.07,.0,.08],[.07,.0,.08],[0,.03,0],STEEL,g); fuse([-.12,.0].map(z=>at(bx(.40,.008,.014),0,.004,z)),P1,g); });
      // lifting eyes, rail for bags along the roof edge
      [[.86,.98],[-2.12,1.08]].forEach(([x,z])=>put(tor(.045,.015,6,14),STEEL,x,RF+.035,sd*z,T,0,.4)); });
    // front plate over the false mantlet
    add(bx(.05,.030,.62),P1,1.22,RF-.005,0,T); bolts(row(-.28,.28,5,z=>[1.17,RF+.004,z]),'y',STEEL,T,.014);
    // tail: two doors to the electronics bay
    { const x=-2.33; add(bx(.05,.66,2.36,.012),G,-2.29,.53,0,T); SIDES.forEach(s=>{ add(bx(.014,.58,1.02),GAP,x+.012,.52,s*.55,T); add(bx(.028,.56,1.00,.006),GP,x,.52,s*.55,T); fuse([.34,.70].map(y=>at(cy(.020,.020,.10,10),x-.02,y,s*1.04)),STEEL,T); grab([x-.012,.46,s*.12],[x-.012,.60,s*.12],[-.03,0,0],STEEL,T); bolts([.28,.76].flatMap(y=>[.18,.55,.92].map(z=>[x-.016,y,s*z])),'x',STEEL,T,.013); });
      add(bx(.012,.24,.44),GAP,x-.014,.60,-.55,T); fuse(Array.from({length:6},(_,i)=>at(bx(.030,.008,.44),x-.024,.505+i*.038,-.55,0,0,.6)),P1,T); }
  }
  // false gun: mantlet with a canvas boot, plain tube with a sleeve like a 105 mm gun, blind muzzle
  function dummyGun(){ const g=group(1.42,.46,0,T), tube=tubeIn(g); extrude([[-.20,-.27],[.32,-.25],[.44,-.10],[.40,.15],[.20,.33],[-.20,.36]],.66,G,0,g,.018); bolts([-.24,.24].flatMap(z=>[[.02,.352,z],[.14,.348,z]]),'y',STEEL,g,.015); add(bx(.03,.24,.36,.006),P1,.43,-.0,0,g); bolts([-.08,.08].flatMap(y=>[-.14,.14].map(z=>[.448,y,z])),'x',STEEL,g,.013);
    SIDES.forEach(k=>{ put(tor(.040,.013,6,14),STEEL,-.02,.385,k*.12,g,0,HP); fuse([-.12,.0,.12].map(y=>at(bx(.42,.012,.012),.08,y+.02,k*.336)),P1,g); }); tube(.42,.60,.150,.135,CANV); fuse([.46,.51,.56].map(x=>at(tor(.140,.012,6,18),x,0,0,0,HP)),CANV2,g); tube(.58,1.50,.088,.084,PS); tube(1.50,1.56,.084,.112,PS); tube(1.56,2.04,.114,.114,PS); tube(2.04,2.10,.112,.082,PS); tube(2.10,2.96,.080,.074,PS); tube(2.92,2.98,.082,.082,P1); tube(2.965,2.985,.056,.056,STEEL,16); [.98,1.53,2.07,2.52].forEach((x,i)=>tube(x-.014,x+.014,(i%3?.120:.090),(i%3?.120:.090),P1)); }
  function turretRoof(){
    // open well: dark pit, coaming, rails; the two lids lie open on the roof on both sides
    const wx0=-1.96, wx1=.10, wz=.62, mx=(wx0+wx1)/2, L=wx1-wx0; add(bx(L,.010,wz*2),GAP,mx,RF+.004,0,T); fuse([at(bx(L+.08,.055,.035),mx,RF+.022,wz+.02),at(bx(L+.08,.055,.035),mx,RF+.022,-wz-.02),at(bx(.035,.055,wz*2),wx0-.02,RF+.022,0),at(bx(.035,.055,wz*2),wx1+.02,RF+.022,0)],P1,T);
    fuse([-.44,-.20,.20,.44].map(z=>at(bx(L-.1,.022,.035),mx,RF+.016,z)).concat(row(wx0+.2,wx1-.2,6,x=>at(bx(.04,.018,1.16),x,RF+.012,0))),STEEL,T); 
    SIDES.forEach(s=>{ const z=s*.94; [[-1.48,.90],[-.48,.90]].forEach(([x,l])=>{ add(bx(l,.022,.50,.004),GP,x,RF+.055,z,T); fuse([at(bx(l-.06,.030,.030),x,RF+.075,z-.17),at(bx(l-.06,.030,.030),x,RF+.075,z+.17),...[-.34,0,.34].map(k=>at(bx(.030,.030,.42),x+k,RF+.075,z))],P1,T); fuse([-.30,.30].map(k=>at(cy(.018,.018,.12,10),x+k,RF+.050,s*.675,0,0,HP)),STEEL,T); }); });
    // commander's low cupola on the right, second hatch and machine gun on the left
    { const C=group(.56,RF,.66,T); put(cy(.36,.40,.09,30),G,0,.035,0,C); hatch(0,.07,0,.25,GP,C,PI*.5); for(let i=0;i<7;i++){ const a=-1.3+i*.52; scope(Math.cos(a)*.33,.030,Math.sin(a)*.33,a,P1,C,.13); } }
    { const H=group(.50,RF,-.62,T); hatch(0,-.005,0,.25,GP,H,-HP); const g=group(.36,.32,-.06,H); g.rotation.y=.12; rod([0,-.31,0],[0,0,0],.022,STEEL,g,10); put(cy(.05,.06,.04,14),STEEL,0,-.31,0,g); add(bx(.44,.09,.07,.008),STEEL,.02,.03,0,g); add(bx(.20,.03,.06),STEEL,-.02,.088,0,g); put(cy(.012,.014,.52,10),STEEL,.48,.045,0,g,0,0,-HP); put(cy(.019,.019,.09,10),DARK,.76,.045,0,g,0,0,HP); put(bx(.26,.10,.035,.006),DARK,-.32,.015,0,g,0,0,.08); add(bx(.18,.15,.12,.008),P1,.03,0,-.12,g); }
    // panoramic sight between the hatches
    { const S=group(.88,RF,.04,T); put(cy(.15,.17,.06,24),P1,0,.025,0,S); put(cy(.12,.13,.08,22),PS,0,.09,0,S); add(bx(.25,.22,.26,.03),G,0,.235,0,S); add(bx(.012,.12,.12),GLASS,.128,.245,-.045,S); add(bx(.012,.06,.06),GLASS,.128,.24,.075,S); add(bx(.28,.014,.29,.004),P1,.01,.352,0,S); }
    // gunner's box sight on the right cheek, warning sensors at the corners
    [[1.02,.66,-.5],[-2.14,1.02,-2.4]].forEach(([x,z,a])=>SIDES.forEach(s=>{ const g=group(x,RF-.02,s*z,T); g.rotation.y=s*a; put(cy(.045,.055,.05,14),P1,0,.03,0,g); add(bx(.10,.09,.10,.012),P1,0,.095,0,g); add(bx(.010,.05,.06),GLASS,.052,.10,0,g); }));
    add(bx(.30,.010,.62),SLIP,-2.12,RF+.004,.52,T); cloth(.24,.50,TEAM,-2.12,RF+.022,.50,T,0,.002); whip(-2.10,RF-.02,1.12,2.0,T);
    SIDES.forEach(sd=>{ const p=[.52,1.03]; const g=group(1.36,.36,sd*1.06,T); g.rotation.y=-sd*.62; add(bx(.10,.05,.42,.006),P1,-.10,-.02,0,g); smoke(.0,.03,0,0,4,2,P1,g,.038); });
  }
  // data-link antenna: folding mast on the left of the tail with a flat array on a tilt head
  function dataLink(){ const m=group(-2.12,RF,-.62,T); add(bx(.34,.05,.40,.008),P1,0,.02,0,m); SIDES.forEach(k=>add(bx(.22,.24,.026,.006),P1,0,.14,k*.10,m)); put(cy(.030,.030,.26,12),STEEL,0,.20,0,m,HP); bolts([-.13,.13].flatMap(x=>[-.15,.15].map(z=>[x,.050,z])),'y',STEEL,m,.014);
    rod([0,.12,0],[0,1.18,0],.055,PS,m,16); rod([0,1.16,0],[0,1.86,0],.040,PS,m,16); put(cy(.066,.066,.06,16),STEEL,0,1.17,0,m); rod([.14,.06,0],[.05,.72,0],.022,STEEL,m,10); rod([.12,.04,0],[.095,.38,0],.034,P1,m,12); put(tor(.060,.010,6,14),STEEL,0,.72,0,m,HP);
    const h=group(0,1.92,0,m); put(cy(.075,.085,.10,18),P1,0,-.02,0,h); fuse([-.10,.10].map(z=>at(bx(.12,.22,.022),0,.08,z)),P1,h); put(cy(.022,.022,.30,10),STEEL,0,.12,0,h,HP); add(bx(.085,.56,.74,.014),G,.09,.16,0,h); add(bx(.012,.50,.68),M(0x4f4c3d,{roughness:.6}),.136,.16,0,h); fuse([...row(-.16,.16,4,y=>at(bx(.006,.008,.66),.143,.16+y,0)),...row(-.24,.24,5,z=>at(bx(.006,.48,.008),.143,.16,z))],GAP,h); bolts([-.265,.265].flatMap(y=>[-.35,0,.35].map(z=>[.136,.16+y,z])),'x',STEEL,h,.010); fuse(row(-.18,.18,5,y=>at(bx(.03,.016,.60),.040,.16+y,0)),P1,h); add(bx(.10,.16,.20,.01),P1,-.0,.16,.22,h);
    cable([[.02,1.92,.05],[-.05,1.6,.07],[-.06,1.0,.07],[-.05,.4,.08],[-.13,.03,.10]],.013,RUB,m,26); }
  // launcher: lifting frame belongs to the turret, the box of twelve Spike NLOS cells is the gun group
  const HX=-.92, HY=RF+.30;
  function liftFrame(){ SIDES.forEach(s=>{ const z=s*.44; beam([-1.72,RF+.04,z],[HX,HY,z],.11,.05,P1,T); beam([-1.30,RF+.04,z-s*.07],[HX+.42,HY,z-s*.07],.08,.04,P1,T); put(cy(.055,.055,.12,14),STEEL,-1.72,RF+.04,z,T,HP); put(cy(.050,.050,.12,14),STEEL,HX+.42,HY,z-s*.05,T,HP); add(bx(.14,.10,.10,.008),P1,-1.72,RF+.05,z,T);
      rod([-.14,RF+.03,s*.24],[HX+.52,HY-.02,s*.24],.026,STEEL,T,12); rod([-.10,RF+.02,s*.24],[-.26,RF+.15,s*.24],.045,P1,T,14); add(bx(.12,.07,.10,.008),P1,-.10,RF+.03,s*.24,T); });
    rod([HX,HY,-.50],[HX,HY,.50],.036,STEEL,T,14); rod([HX+.42,HY,-.42],[HX+.42,HY,.42],.026,STEEL,T,12); cable([[-1.80,RF+.02,.14],[-1.78,RF+.22,.12],[-1.62,RF+.40,.10],[-1.48,RF+.50,.10]],.030,RUB,T,20); cable([[-1.84,RF+.02,-.06],[-1.84,RF+.24,-.08],[-1.64,RF+.44,-.10],[-1.48,RF+.56,-.10]],.022,RUB,T,20); }
  function launcher(){
    const GN=group(HX,HY,0,T); GN.userData.part='GN'; const x0=-.66, x1=1.42, xs=1.26, yb=.07, h=.90, w=1.22, yc=yb+h/2, pz=.290, py=.275, NAV=M(0x5b5a4c,{roughness:.6});
    add(bx(xs-x0,h,w,.02),G,(xs+x0)/2,yc,0,GN); fuse([-.44,.44].map(z=>at(bx(1.5,.07,.10),.10,yb-.03,z)),P1,GN); put(cy(.055,.055,.96,14),P1,0,0,0,GN,HP);
    // cell mouths: dark wells behind an egg-crate frame, missile noses inside
    add(bx(.012,h-.03,w-.03),GAP,xs+.004,yc,0,GN); const X=(xs+x1)/2, D=x1-xs, E=[]; [-2,-1,0,1,2].forEach(i=>E.push(at(bx(D,h,Math.abs(i)===2?.045:.040),X,yc,i*pz))); [-1.5,-.5,.5,1.5].forEach(j=>E.push(at(bx(D-.006,Math.abs(j)>1?.055:.040,w-.05),X,yc+j*py,0))); fuse(E,G,GN);
    const nose=lathe([[.088,-.10],[.088,.0],[.080,.045],[.060,.078],[.034,.096],[0,.102]],18), eye=lathe([[.060,.0],[.050,.028],[.028,.046],[0,.052]],16), N=[],O=[],Q=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++){ const y=yc+(j-1)*py, z=(i-1.5)*pz; N.push(at(nose,xs+.02,y,z,0,0,-HP)); O.push(at(eye,xs+.080,y,z,0,0,-HP)); Q.push(at(tor(.104,.010,5,18),xs+.04,y,z,0,HP)); } fuse(N,NAV,GN); fuse(O,GLASS,GN); fuse(Q,STEEL,GN);
    // front and rear flanges, side ribs, armour panels, lifting eyes, cell numbers left off
    [[xs-.03,.035],[.62,.018],[-.02,.018],[x0+.03,.035]].forEach(([x,t])=>fuse([at(bx(.06,h+t*2,t),x,yc,w/2+t/2),at(bx(.06,h+t*2,t),x,yc,-w/2-t/2),at(bx(.06,t,w),x,yc+h/2+t/2,0),at(bx(.06,t,w),x,yc-h/2-t/2,0)],P1,GN));
    SIDES.forEach(s=>{ const z=s*(w/2+.008); [[.92,.52],[.30,.56],[-.32,.52]].forEach(([x,l],i)=>{ add(bx(l,h-.12,.020,.005),i===1?GP:G,x,yc,z,GN); fuse([at(bx(l-.10,.014,.012),x,yc+.13,z+s*.012),at(bx(l-.10,.014,.012),x,yc-.13,z+s*.012)],P1,GN); bolts([-l/2+.05,l/2-.05].flatMap(k=>[-.33,0,.33].map(y=>[x+k,yc+y,z+s*.012])),'z',STEEL,GN,.013); }); add(bx(1.70,.026,.008),TEAM,.32,yc+h/2-.030,s*(w/2+.021),GN);
      [.92,-.32].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,yc+h/2+.03,s*.48,GN,0,HP)); rod([-.50,yc-.30,z+s*.03],[1.10,yc-.30,z+s*.03],.014,STEEL,GN); fuse([-.45,.30,1.05].map(x=>at(bx(.03,.03,.05),x,yc-.30,z+s*.018)),STEEL,GN); });
    // top: two strongbacks, access plates, team panel; back: twelve blow-off caps and the cable box
    const yt=yc+h/2; fuse([-.30,.30].map(z=>at(bx(1.84,.030,.06),.30,yt+.012,z)),P1,GN); panel(.92,yt-.002,0,.46,.46,GP,GN); panel(-.32,yt-.002,0,.46,.46,GP,GN); add(bx(.44,.014,.46),TEAM,.30,yt+.006,0,GN); 
    { const x=x0-.004, C=[],B=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++){ C.push(at(cy(.106,.106,.03,20),x-.012,yc+(j-1)*py,(i-1.5)*pz,0,0,HP)); B.push(at(tor(.080,.007,5,18),x-.028,yc+(j-1)*py,(i-1.5)*pz,0,HP),at(cy(.020,.020,.02,8),x-.034,yc+(j-1)*py,(i-1.5)*pz,0,0,HP)); } fuse(C,P1,GN); fuse(B,STEEL,GN); add(bx(.10,.16,.34,.01),P1,x0+.02,yb-.005,0,GN); }
  }
  function basket(){ const X0=-2.32, X1=-2.86, a=.20, b=.62, Z=1.20, r=.013, L=[]; [a,(a+b)/2,b].forEach(y=>{ L.push(rodAt(V(X1,y,-Z),V(X1,y,Z),r,8)); SIDES.forEach(s=>L.push(rodAt(V(X0,y,s*Z),V(X1,y,s*Z),r,8))); }); row(-Z,Z,9,z=>L.push(rodAt(V(X1,a,z),V(X1,b,z),r*.85,8))); fuse(L,P1,T); fuse(row(X0-.04,X1+.04,5,x=>at(bx(.05,.014,2.40),x,a,0)).concat([-1,0,1].map(z=>at(bx(.54,.014,.04),(X0+X1)/2,a-.006,z*1.12))),P1,T);
    bag(-2.60,a+.01,-.86,.40,.36,.56,CANV,T,0,2); bag(-2.60,a+.01,-.26,.40,.30,.52,CANV2,T,.06,2); bag(-2.60,a+.01,.84,.42,.38,.58,CANV2,T,-.05,2); can(-2.58,a+.01,.26,P1,T,0); can(-2.58,a+.01,.44,P1,T,0); roll(-2.60,b+.02,-.56,1.10,.085,CANV,T); }
  turretBody(); dummyGun(); turretRoof(); dataLink(); liftFrame(); launcher(); basket();
}});
