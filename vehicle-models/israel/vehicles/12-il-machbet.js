// Machbet: M113 hull with a one-man turret, 20 mm six-barrel gun, ranging radar and a four-tube Stinger pod.
// Axes: +X front, +Y up, +Z right. Units = metres. Helpers and Merkava hull shared with 06-il-merkava4.js.
registerVehicle({ id:'il-machbet', nation:'Israel', name:'Machbet', role:'Self-propelled anti-aircraft gun, 20 mm Gatling and four Stingers', build(K){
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
    const WD=.098, WT=.15, OFF=.045, wy = c.wr+.082;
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
    const R=c.wr, tw=WT;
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
    const ir=c.id[2], idG = lathe([[ir-.03,-.036],[ir,-.036],[ir,.036],[ir-.03,.036],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    SIDES.forEach(sd => {
      const z=sd*c.tz, face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,RUB,x,wy,z+sd*WD,undefined,face); put(tyreG,RUB,x,wy,z-sd*WD,undefined,face);
        put(discG,c.wm,x,wy,z+sd*WD,undefined,face); put(backG,c.wm,x,wy,z-sd*WD,undefined,face); put(discG,c.wm,x,wy,z-sd*WD,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*WD,undefined,face); put(hubG,c.wm,x,wy,z+sd*(WD+.1),undefined,face); put(boltG,STEEL,x,wy,z+sd*WD,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.24,undefined,HP);
        beam([x,wy,z-sd*.23],[x+.27,wy+.16,z-sd*.23],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.24,undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.23],[x+.24,wy+.34,z-sd*.23],.035,STEEL,undefined,10);  // damper
      });
      [-.11,.11].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.13,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.24,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.09,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.09,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]-.3,c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
    });
  }


  // =====================================================================
  // M113 HULL (Zelda, Machbet): aluminium box on five road wheels, engine front right, driver front left, ramp in the tail
  // =====================================================================
  const YT=1.84, YS=.93, HW=1.345, XR=-2.36, XG=1.44, NX=2.36, NY=.99, SL=(YT-NY)/(NX-XG), GA=Math.atan(SL), glY=x=>YT-(x-XG)*SL;
  const GLc=group(XG,YT,0); GLc.rotation.z=-GA; const onGl=x=>(x-XG)/Math.cos(GA);       // glacis frame: +x down the slope, +y plate normal
  const GEAR={fwd:true,tz:1.08,tw:.38,pitch:.150,wr:.305,wx:[1.34,.67,0,-.67,-1.34],sp:[1.99,.585,.225],id:[-1.99,.565,.205],rr:[],ry:.7,rin:.08,sag:.026,wm:W,bolts:8,ribs:5,pads:true,teeth:10};
  function hull113(){
    extrude([[XR+.02,.62],[XR+.24,.41],[1.72,.41],[2.24,.80],[2.30,.96],[XR+.02,.96]],1.74,G,0,undefined,.012);
    extrude([[XR,YS],[2.24,YS],[NX,NY],[XG,YT],[XR+.05,YT]],HW*2,G,0,undefined,.014);
    fuse([at(bx(.014,.010,HW*2-.05),XG,YT+.001,0),at(bx(.016,.02,HW*2-.1),NX+.004,NY-.008,0),...SIDES.flatMap(s=>[at(bx(XG-XR-.1,.012,.014),(XG+XR)/2,YT,s*(HW-.01)),at(bx(4.5,.030,.020),-.06,YS+.035,s*HW)])],P1);
    // lower nose: stiffeners, towing eyes with shackles; final drives beside it
    { const g=group(1.98,.605,0); g.rotation.z=-HP+Math.atan2(.52,.39)+.0; put(bx(.022,.58,1.56,.006),P1,.012,0,0,g); fuse([-.62,-.2,.2,.62].map(z=>at(bx(.03,.54,.04),.030,0,z)),P1,g); bolts([-.24,.24].flatMap(y=>row(-.72,.72,8,z=>[.026,y,z])),'x',STEEL,g,.012); }
    [-.62,.62].forEach(z=>{ SIDES.forEach(k=>add(bx(.14,.14,.026,.005),P1,NX-.03,.90,z+k*.045)); put(cy(.018,.018,.14,10),STEEL,NX+.0,.90,z,undefined,HP); put(tor(.048,.016,8,16),STEEL,NX,.85,z,undefined,0,HP); });
    SIDES.forEach(sd=>{ put(bx(.02,.26,.38),RUB,2.33,.83,sd*1.12,undefined,0,0,.1); put(bx(.02,.30,.38),RUB,XR-.01,.82,sd*1.12); put(cy(.17,.20,.10,18),W,1.99,.585,sd*.80,undefined,HP); bolts(row(-2.2,2.1,22,x=>[x,YS+.035,sd*(HW+.010)]),'z',STEEL,undefined,.010); });
  }
  // glacis: guarded lamps, power-pack door on the right, spare track across the left, folded splash plate
  function glacis113(){
    SIDES.forEach(sd=>{ light(2.06,glY(2.06)+.19,sd*1.10,sd,P1,undefined,sd<0); add(bx(.12,.10,.16,.01),P1,2.03,glY(2.03)+.03,sd*1.10); add(bx(.09,.08,.10,.01),P1,2.06,glY(2.06)+.05,sd*.87); add(bx(.012,.05,.07),TAIL,2.108,glY(2.06)+.055,sd*.87); put(tor(.040,.013,6,14),STEEL,.10,.03,sd*1.22,GLc,0,HP); });
    const L=onGl(NX); add(bx(.86,.030,1.02,.010),GP,.52,.012,.60,GLc); bolts([.13,.91].flatMap(x=>row(.14,1.06,6,z=>[x,.030,z])),'y',STEEL,GLc,.013); fuse([.30,.86].map(z=>at(cy(.022,.022,.16,10),.10,.030,z,HP)),STEEL,GLc); [.42,.80].forEach(z=>grab([.62,.026,z-.06],[.62,.026,z+.06],[0,.035,0],STEEL,GLc)); add(bx(.34,.010,.34),SLIP,.36,.030,.60,GLc);
    { const s=group(.56,.02,-.60,GLc); [-.10,.10].forEach(x=>{ for(let i=0;i<6;i++) fuse([at(bx(.13,.034,.125),x*1.0,.018,-.40+i*.16),at(bx(.05,.05,.10),x,.030,-.40+i*.16),at(cy(.014,.014,.15,8),x-.066,.018,-.40+i*.16,HP)],LINK,s); }); [-.42,.42].forEach(z=>add(bx(.42,.02,.03),STEEL,0,.052,z,s)); }
    put(bx(.03,.10,2.2,.004),P1,.90,.04,0,GLc,0,0,-.35);
    { const x=2.10; towCable([[x-.20,glY(x-.20)+.03,-.98],[x-.06,glY(x-.06)+.03,-.70],[x-.02,glY(x-.02)+.03,0],[x-.06,glY(x-.06)+.03,.55],[x-.16,glY(x-.16)+.03,.80]]); }
  }
  // roof furniture common to both: driver's hatch and periscopes, radiator and exhaust grilles, filler, eyes
  function roof113(small){
    hatch(.98,YT-.005,-.70,.27,GP,undefined,PI); [-1.0,-.35,.3,.95].forEach(a=>scope(.98+Math.cos(a)*.36,YT-.005,-.70+Math.sin(a)*.36,a,P1,undefined,.15));
    grille(1.06,YT,.62,.52,.92,10,P1); if(!small) panel(.60,YT-.002,.70,.30,.86,GP); { const g=group(.58,YT,1.10); put(cy(.055,.055,.20,14),SOOT,0,.09,0,g); put(cy(.062,.062,.03,14),SOOT,0,.19,0,g,0,0,.3); }
    put(cy(.075,.08,.03,18),P1,-.62,YT+.01,-1.12); put(cy(.055,.055,.03,16),GP,-.62,YT+.03,-1.12);
    [[1.34,1.24],[1.34,-1.24],[-2.20,1.24],[-2.20,-1.24]].forEach(([x,z])=>put(tor(.040,.013,6,14),STEEL,x,YT+.03,z,undefined,0,HP)); bolts(row(-1.25,1.25,14,z=>[1.38,YT+.004,z]).concat(row(-1.25,1.25,14,z=>[-2.27,YT+.004,z])),'y',STEEL,undefined,.011);
  }
  // tail: power ramp with a door, armoured fuel tanks each side, lamps, pintle
  function tail113(){
    const x=XR, U=group(x+.02,1.27,0); U.rotation.z=-.045; add(bx(.012,1.02,1.62),GAP,-.010,0,0,U); add(bx(.07,1.0,1.58,.012),G,-.035,0,0,U); add(bx(.012,.80,.64),GAP,-.074,0,-.32,U); add(bx(.030,.77,.61,.006),GP,-.084,0,-.32,U); fuse([-.26,.26].map(y=>at(cy(.022,.022,.14,10),-.102,y,-.64)),STEEL,U); grab([-.10,.04,-.08],[-.10,-.10,-.08],[-.035,0,0],STEEL,U); add(bx(.012,.05,.16),GLASS,-.100,.27,-.32,U);
    fuse([.14,.44,.72].map(z=>at(bx(.022,.90,.045),-.078,0,z)).concat([at(bx(.022,.045,.60),-.078,.42,.43),at(bx(.022,.045,.60),-.078,-.42,.43)]),P1,U); bolts(row(-.42,.42,6,y=>[-.074,y,.755]).concat(row(-.42,.42,6,y=>[-.074,y,-.755])),'x',STEEL,U,.012); fuse([-.6,-.2,.2,.6].map(z=>at(cy(.036,.036,.18,12),x-.04,.78,z,HP)),STEEL);
    SIDES.forEach(sd=>{ const z=sd*1.075; add(bx(.34,.80,.50,.03),G,x-.15,1.38,z); add(bx(.36,.03,.52,.008),P1,x-.15,1.70,z); fuse([1.12,1.60].map(y=>at(bx(.35,.030,.512),x-.15,y,z)),P1); put(cy(.05,.055,.03,16),P1,x-.17,1.795,z); add(bx(.014,.26,.30,.004),GP,x-.326,1.36,z); bolts([-.11,.11].flatMap(b=>[-.12,.12].map(c=>[x-.334,1.36+b,z+c])),'x',STEEL,undefined,.011);
      add(bx(.08,.12,.20,.01),P1,x-.05,.90,sd*1.20); add(bx(.012,.07,.08),TAIL,x-.094,.90,sd*1.20-.045); add(bx(.012,.07,.06),LAMP,x-.094,.90,sd*1.20+.05); hook(x-.02,.74,sd*.70,-1,P1); });
    add(bx(.12,.15,.22,.012),P1,x-.03,.62,0); put(tor(.060,.021,8,18),STEEL,x-.115,.61,0,undefined,HP);
  }
  // perforated steel sheet in the plane x-y with a rim: rows of drilled holes as one fused mesh a side. out = +1/-1 for the outer face
  function perf(w,h,mat,par,z,out,skipX=.05){ add(bx(w,h,.016,.003),mat,0,0,z,par); const H=[], p=.072, nx=Math.floor((w-2*skipX)/p), ny=Math.floor((h-.10)/p), hole=memo('hole',()=>new THREE.CircleGeometry(.0235,7));
    for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) H.push(at(hole,(i-(nx-1)/2)*p,(j-(ny-1)/2)*p,z+out*.0095,0,out>0?0:PI)); fuse(H,GAP,par); }

  // =====================================================================
  // SIDES AND LOAD: bolted armour boxes over the tracks, rubber skirt, lockers and kit on the roof
  // =====================================================================
  function sideBoxes(){ SIDES.forEach(sd=>{ const n=5, X0=-2.26, X1=1.60, l=(X1-X0)/n, th=.15, zc=sd*(HW+th/2), e=sd*(HW+th);
      for(let i=0;i<n;i++){ const x=X0+l*(i+.5), k=.035; extrude([[x-l/2+.008+k,1.03+k],[x+l/2-.008-k,1.03+k],[x+l/2-.008-k,1.70-k],[x-l/2+.008+k,1.70-k]],th,G,zc,undefined,.028); add(bx(l-.18,.40,.020,.005),GP,x,1.34,e+sd*.006); bolts([-1,1].flatMap(a=>[1.10,1.63].map(y=>[x+a*(l/2-.055),y,e+sd*.004])),'z',STEEL,undefined,.015); bolts([-1,1].flatMap(a=>[1.18,1.50].map(y=>[x+a*(l/2-.13),y,e+sd*.018])),'z',STEEL,undefined,.011);
        if(i%2) grab([x-.08,1.36,e+sd*.014],[x+.08,1.36,e+sd*.014],[0,0,sd*.032],STEEL); else fuse([-.16,.16].map(a=>at(bx(.034,.07,.016),x+a,1.50,e+sd*.018)),STEEL); fuse([-.24,.24].map(a=>at(bx(.07,.03,.15),x+a,1.705,zc)),STEEL); }
      extrude([[1.66,1.06],[2.12,1.06],[1.72,1.60],[1.66,1.60]],.11,G,sd*(HW+.055),undefined,.02); bolts([[1.72,1.12],[1.98,1.12],[1.72,1.50]].map(([a,b])=>[a,b,sd*(HW+.112)]),'z',STEEL,undefined,.014);
      add(bx(3.66,.040,.012),TEAM,-.42,1.768,sd*(HW+.004)); add(bx(4.15,.06,.030),P1,-.15,.995,sd*(HW+.015));
      row(-1.83,1.53,5,x=>add(bx(.80,.22,.014),RUB,x,.865,sd*(HW-.005))); }); }
  function load(){
    roll(.40,.12,.60,.92,.085,CANV2,GLc,false,3); bag(.66,.028,.60,.24,.17,.74,CANV,GLc,0,2);
    { const x=-1.86; add(bx(.72,.045,1.24,.010),P1,x,YT+.016,0); add(bx(.66,.050,1.16,.016),GP,x,YT+.054,0); fuse([-.20,.20].map(k=>at(bx(.036,.020,1.02),x+k,YT+.086,0)),P1); fuse([-.40,.40].map(z=>at(cy(.026,.026,.18,12),x-.36,YT+.050,z,HP)),STEEL); grab([x+.26,YT+.080,-.08],[x+.26,YT+.080,.08],[0,.045,0],STEEL); bolts([-.28,.28].flatMap(k=>row(-.52,.52,7,z=>[x+k,YT+.080,z])),'y',STEEL,undefined,.012); cloth(.42,.60,TEAM,x+.0,YT+.103,0,undefined,0,.003); }
    // ammunition lockers and kit along both edges
    SIDES.forEach(s=>{ bin(-1.88,YT-.002,s*1.06,.72,.27,.42,s,s>0?G:GP); bin(-1.20,YT-.002,s*1.16,.56,.24,.28,s,s>0?GP:G); });
    roll(-1.88,YT+.355,1.06,.74,.085,CANV,undefined,true,2); bag(-1.84,YT+.28,-1.06,.56,.24,.34,CANV2,undefined,.04,2); tools(.48,YT,-1.18,0); can(-.62,YT-.002,1.20,P1); whip(-2.20,YT-.01,.74,1.6);
  }
  // =====================================================================
  // TURRET: open-topped one-man mount; gun in the middle, radar on the right, Stinger pod on the left
  // =====================================================================
  const TX=-.18, T=group(TX,YT,0), RF=.62; T.userData.part='T';
  const E0=[[.98,.30],[.66,.82],[-.52,.90],[-.98,.56]], ET=[[.80,.28],[.56,.74],[-.50,.82],[-.90,.50]];
  function mount(){
    put(cy(.96,.99,.06,42),P1,TX,YT+.018,0); bolts(Array.from({length:24},(_,i)=>[TX+Math.cos(i*PI/12)*.955,YT+.052,Math.sin(i*PI/12)*.955]),'y',STEEL,undefined,.012); put(cy(.86,.86,.08,40),GAP,0,.07,0,T); put(cy(.92,.92,.03,40),STEEL,0,.115,0,T);
    frustum(ring(E0.map(([x,z])=>[x*.90,z*.90])),ring(E0),.12,.24,G,T); frustum(ring(E0),ring(ET),.24,RF,G,T);
    // open top: dark well, raised rim all round, gunner's seat, controls and floor kit
    frustum(ring(ET.map(([x,z])=>[x-.045*Math.sign(x),z-.045])),ring(ET.map(([x,z])=>[x-.045*Math.sign(x),z-.045])),RF-.01,RF+.004,GAP,T);
    SIDES.forEach(sd=>{ E0.slice(0,-1).forEach((p,i)=>{ const q=E0[i+1], u=ET[i], v=ET[i+1]; beam([p[0],.242,sd*p[1]],[q[0],.242,sd*q[1]],.014,.014,P1,T); beam([u[0]-.02,RF+.05,sd*(u[1]-.015)],[v[0]+.01,RF+.05,sd*(v[1]-.015)],.12,.034,G,T); beam([u[0]-.02,RF+.112,sd*(u[1]-.015)],[v[0]+.01,RF+.112,sd*(v[1]-.015)],.014,.046,P1,T);
        const F=facet([[p[0],.24,sd*p[1]],[q[0],.24,sd*q[1]],[v[0],RF,sd*v[1]],[u[0],RF,sd*u[1]]],[0,.3,0]); if(i===1) [[.02,.49],[.51,.98]].forEach(([a,b],j)=>{ const t=tile(F,a,b,.06,.94,.035,j?GP:G,T,{br:.013}), g=onFacet(F,t.at(0,.03,0),T); if(j) grab([-.07,0,0],[.07,0,0],[0,.03,0],STEEL,g); else fuse([-.12,.12].map(k=>at(bx(.034,.014,.08),k,.004,0)),STEEL,g); }); else tile(F,.04,.96,.06,.94,.03,G,T,{br:.013}); }); });
    add(bx(.034,.12,1.0,.004),G,-.89,RF+.05,0,T); add(bx(.046,.014,1.02),P1,-.89,RF+.112,0,T);
    // seat with a tall padded back, head rest, control handles, reflector sight on a post
    { const g=group(-.34,RF,-.16,T); add(bx(.34,.07,.38,.02),CANV,.02,.05,0,g); put(bx(.07,.46,.38,.02),CANV2,-.18,.26,0,g,0,0,.14); add(bx(.05,.12,.22,.02),CANV,-.235,.55,0,g); fuse([-1,1].map(s=>rodAt(V(-.12,.02,s*.17),V(-.245,.56,s*.09),.012,8)),STEEL,g); fuse([rodAt(V(.30,.0,0),V(.36,.24,0),.018,8),rodAt(V(.36,.24,-.12),V(.36,.24,.12),.013,8),at(cy(.018,.018,.10,10),.36,.27,-.12),at(cy(.018,.018,.10,10),.36,.27,.12)],STEEL,g);
      rod([.46,.0,.02],[.50,.42,.02],.016,STEEL,g,10); add(bx(.16,.13,.15,.012),P1,.50,.47,.02,g); add(bx(.012,.09,.11),GLASS,.584,.475,.02,g); put(bx(.010,.13,.11),GLASS,.46,.59,.02,g,0,0,-.6); add(bx(.05,.07,.11,.01),RUB,.405,.47,.02,g); }
    { const g=group(-.30,RF,.40,T); add(bx(.44,.20,.40,.015),P1,0,.09,0,g); add(bx(.40,.012,.36),GP,0,.195,0,g); bolts([-.17,.17].flatMap(x=>[-.15,.15].map(z=>[x,.204,z])),'y',STEEL,g,.011); add(bx(.012,.10,.22),GAP,-.223,.10,0,g); [.05,.15].forEach(z=>put(cy(.016,.016,.02,10),TAIL,-.232,.05,z-.10,g,0,0,HP)); }
  }
  // 20 mm six-barrel gun: barrels, clamps, rotor housing, drive, feed chute; trunnion between two cheek plates
  const GY=.62, GN=group(.42,GY,0,T); GN.userData.part='GN';
  function vulcan(){ const tube=tubeIn(GN), six=(r,q=0)=>Array.from({length:6},(_,i)=>[Math.cos(q+i*PI/3)*r,Math.sin(q+i*PI/3)*r]);
    SIDES.forEach(s=>{ extrude([[-.14,-.36],[.22,-.36],[.22,-.02],[.10,.14],[-.08,.14],[-.18,.0]].map(([x,y])=>[x+.42,y+GY]),.045,G,s*.215,T,.008); put(cy(.085,.095,.035,20),P1,.42,GY,s*.25,T,HP); bolts(Array.from({length:6},(_,i)=>[.42+Math.cos(i*PI/3)*.066,GY+Math.sin(i*PI/3)*.066,s*.270]),'z',STEEL,T,.010); });
    put(cy(.045,.045,.40,14),STEEL,0,0,0,GN,HP); add(bx(.62,.10,.26,.012),P1,.02,-.10,0,GN);
    tube(-.52,-.40,.085,.105,DARK,22); tube(-.40,.08,.125,.125,STEEL,24); tube(.07,.13,.140,.140,P1,24); tube(.12,.34,.120,.105,STEEL,24); [-.30,-.16,-.02].forEach(x=>put(tor(.127,.009,5,22),DARK,x,0,0,GN,0,HP)); put(cy(.050,.050,.24,14),DARK,-.36,.15,.0,GN,0,0,HP); add(bx(.18,.09,.10,.01),P1,-.12,.145,0,GN);
    fuse(six(.066).map(([y,z])=>at(cy(.0155,.0165,1.34,10),1.00,y,z,0,0,-HP)),STEEL,GN); tube(.33,1.60,.030,.030,GAP,10); [[.36,.05,.098],[.78,.035,.094],[1.22,.035,.094],[1.60,.05,.092]].forEach(([x,w,r])=>tube(x-w/2,x+w/2,r,r,DARK,22)); fuse(six(.066).map(([y,z])=>at(cy(.0215,.0215,.07,12),1.655,y,z,0,0,HP)),STEEL,GN); fuse(six(.066).map(([y,z])=>at(cy(.0110,.0110,.006,10),1.692,y,z,0,0,HP)),GAP,GN);
    rod([.12,-.14,.09],[.78,-.095,.03],.014,STEEL,GN,8); rod([.12,-.14,-.09],[.78,-.095,-.03],.014,STEEL,GN,8);
    // flexible feed chute over to the ammunition drum
    { const p=[[-.10,.02,.12],[-.14,.10,.26],[-.30,.10,.40],[-.46,.02,.46]], c=new THREE.CatmullRomCurve3(p.map(q=>V(...q))), L=[]; for(let i=0;i<=16;i++){ const a=c.getPoint(i/16), t=c.getTangent(i/16); L.push({g:bx(.022,.085,.13),m:new THREE.Matrix4().compose(a,new THREE.Quaternion().setFromUnitVectors(V(1,0,0),t),V(1,1,1))}); } fuse(L,P1,T).position.set(.42,GY+.02,0); } }
  // ranging radar on the right front corner: box, yoke, dish with a feed on three struts, facing the muzzle
  function radar(){ const g=group(.10,RF+.10,.66,T); add(bx(.40,.10,.30,.012),P1,0,.03,0,g); put(cy(.11,.13,.10,22),P1,0,.12,0,g); put(cy(.085,.085,.05,20),STEEL,0,.185,0,g); add(bx(.14,.04,.42,.008),P1,0,.215,0,g); SIDES.forEach(k=>{ add(bx(.10,.28,.03,.006),P1,0,.34,k*.20,g); put(cy(.045,.045,.05,14),STEEL,0,.41,k*.215,g,HP); });
    const A=group(.0,.42,0,g); A.rotation.z=.10; add(bx(.34,.26,.32,.02),G,-.06,0,0,A); fuse([-.08,0,.08].map(k=>at(bx(.012,.20,.03),-.235,0,k)),GAP,A); add(bx(.20,.014,.26),GP,-.06,.135,0,A); const S=.36, D=paint('#827e66',{flatShading:false});
    put(lathe([[0,-.02],[.10,-.012],[.20,.012],[.29,.050],[S,.092],[S+.012,.096],[S+.012,.078],[.29,.030],[.20,-.010],[.10,-.034],[0,-.042]],34),D,.17,0,0,A,0,0,-HP); put(tor(S+.004,.009,6,34),P1,.262,0,0,A,0,HP); fuse(Array.from({length:8},(_,i)=>{ const a=i*PI/4; return rodAt(V(.10,Math.sin(a)*.08,Math.cos(a)*.08),V(.215,Math.sin(a)*.29,Math.cos(a)*.29),.011,6); }),P1,A);
    put(cy(.034,.024,.08,14),P1,.46,0,0,A,0,0,HP); put(cy(.036,.036,.010,14),GAP,.415,0,0,A,0,0,HP); fuse([HP,HP+2.094,HP+4.189].map(a=>rodAt(V(.245,Math.sin(a)*.31,Math.cos(a)*.31),V(.46,Math.sin(a)*.025,Math.cos(a)*.025),.007,6)),STEEL,A); cable([[-.22,-.06,.06],[-.32,-.18,.08],[-.24,-.34,.08],[-.10,-.40,.05]],.012,RUB,A,14); }
  // four-tube Stinger pod on the left, raised on arms from the gun cradle so that it follows the barrel
  function stingers(){ const g=group(-.10,.46,-.74,GN); add(bx(.16,.10,.86,.012),P1,.10,-.36,.30,g); extrude([[-.10,-.40],[.26,-.40],[.18,-.13],[-.02,-.13]],.05,P1,.02,g,.006); extrude([[-.10,-.40],[.26,-.40],[.18,-.13],[-.02,-.13]],.05,P1,-.10,g,.006);
    const L=1.52, x0=-.72; [-.074,.074].forEach(y=>[-.074,.074].forEach(z=>{ const c=x0+L/2; put(cy(.056,.056,L,18),P1,c,y,z,g,0,0,HP); put(cy(.063,.063,.05,18),G,x0+L-.025,y,z,g,0,0,HP); put(cy(.063,.063,.05,18),G,x0+.025,y,z,g,0,0,HP); put(cy(.046,.046,.010,16),GAP,x0+L+.003,y,z,g,0,0,HP); put(cy(.046,.046,.010,16),RUB,x0-.003,y,z,g,0,0,HP); }));
    [-.50,.04,.56].forEach(x=>{ add(bx(.05,.31,.31,.008),G,x,0,0,g); bolts([-.12,.12].flatMap(y=>[-.12,.12].map(z=>[x+.026,y,z])),'x',STEEL,g,.009); }); add(bx(.44,.33,.32,.014),G,-.22,0,0,g); fuse([at(bx(.30,.012,.26),-.22,.168,0),at(bx(.30,.20,.010),-.22,0,-.163)],GP,g); add(bx(1.08,.022,.10,.005),P1,.03,.165,0,g); add(bx(.12,.10,.10,.01),P1,.34,.20,0,g); add(bx(.012,.065,.065),GLASS,.404,.20,0,g); grab([-.30,.175,.06],[-.14,.175,.06],[0,.035,0],STEEL,g); cable([[-.36,-.12,.14],[-.42,-.24,.22],[-.30,-.34,.32],[-.10,-.36,.44]],.012,RUB,g,14); }
  // rear of the mount: armoured power box, open rack, smoke tubes, aerial
  function rear(){ add(bx(.24,.52,.98,.02),G,-1.02,.46,0,T); add(bx(.26,.024,1.0,.006),P1,-1.02,.725,0,T); add(bx(.012,.34,.42),GAP,-1.143,.48,-.22,T); fuse(Array.from({length:7},(_,i)=>at(bx(.022,.028,.41),-1.150,.345+i*.046,-.22,0,0,-.5)),P1,T); add(bx(.022,.36,.40,.005),GP,-1.146,.48,.24,T); fuse([.36,.60].map(y=>at(cy(.018,.018,.11,10),-1.158,y,.45)),STEEL,T); grab([-1.158,.44,.10],[-1.158,.56,.10],[-.03,0,0],STEEL,T);
    SIDES.forEach(s=>smoke(.62,.40,s*.88,s*.75,3,1,P1,T,.040)); whip(-1.02,.72,.36,1.4,T); bag(-1.02,.735,-.16,.20,.20,.50,CANV,T,0,2); }
  runningGear(GEAR); hull113(); glacis113(); roof113(true); tail113(); sideBoxes(); load(); mount(); vulcan(); radar(); stingers(); rear();

}});
