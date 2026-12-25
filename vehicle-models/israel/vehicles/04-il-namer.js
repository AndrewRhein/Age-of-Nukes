// Namer IFV: Merkava hull with a tall troop box, unmanned 30 mm turret, Trophy protection, rear ramp.
// Axes: +X front, +Y up, +Z right. Units = metres. Helpers and Merkava hull shared with 06-il-merkava4.js.
registerVehicle({ id:'il-namer', nation:'Israel', name:'Namer', role:'Infantry fighting vehicle, 30 mm unmanned turret with Trophy', build(K){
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
  // HULL: long shallow glacis, raised engine cover on the right front, flat rear deck, door in the tail
  // =====================================================================
  const DECK=1.70, GX=.95, NX=3.96, NY=1.06, SL=(DECK-NY)/(NX-GX), GA=Math.atan(SL), glY=x=>x<GX?DECK:DECK-(x-GX)*SL;
  const XR=-3.28, HW=1.63, SZ=1.655, SPB=1.17;                      // rear plate, half width of the sponsons, inner face of the skirts, underside of the sponsons
  const GLc=group(GX,DECK,0); GLc.rotation.z=-GA;                 // glacis frame: +x down the slope, +y plate normal
  const onGl=x=>(x-GX)/Math.cos(GA);                              // world x -> distance down the glacis
  const GEAR={fwd:true,tz:1.31,tw:.64,pitch:.155,wr:.395,wx:[2.42,1.52,.62,-.28,-1.18,-2.08],sp:[3.24,.72,.31],id:[-2.86,.72,.30],rr:[1.97,1.07,-.10,-1.0,-1.9],ry:1.02,rin:.08,sag:.016,wm:W,bolts:10,ribs:8,pads:false,teeth:13};

  function hullShell(){
    extrude([[XR,.86],[XR+.3,.52],[3.02,.52],[NX-.10,.90],[NX,1.0],[NX,NY],[GX,DECK-.03],[XR,DECK-.03]],1.98,G,0,undefined,.012);
    extrude([[XR,SPB],[3.34,SPB],[NX,.97],[NX,NY],[GX,DECK],[XR,DECK]],HW*2,G,0,undefined,.014);
    fuse([at(bx(.014,.010,HW*2-.05),GX,DECK+.001,0),at(bx(.016,.02,HW*2-.1),NX+.006,NY-.012,0),...SIDES.map(s=>at(bx(GX-XR-.1,.012,.014),(GX+XR)/2,DECK,s*(HW-.02)))],P1);
    // lower nose: wear plate with stiffeners
    { const L=Math.hypot(.84,.38), g=group(3.44,.71,0); g.rotation.z=-Math.PI/2+Math.atan2(.38,.84); put(bx(.03,L-.06,1.9,.01),P1,.012,0,0,g); fuse([-.8,-.3,.3,.8].map(z=>at(bx(.03,L-.1,.05),.036,0,z)),P1,g); bolts([-.36,.36].flatMap(y=>row(-.86,.86,9,z=>[.032,y,z])),'x',STEEL,g); }
    // towing eyes with shackles
    [-.82,.82].forEach(z=>{ SIDES.forEach(k=>add(bx(.17,.17,.032,.006),P1,NX+.005,.96,z+k*.055)); put(cy(.022,.022,.17,10),STEEL,NX+.04,.96,z,undefined,HP); put(tor(.058,.019,8,16),STEEL,NX+.03,.90,z,undefined,0,HP); });
    // mud flaps front and rear
    SIDES.forEach(sd=>{ put(bx(.02,.34,.60),RUB,NX-.09,.86,sd*1.33,undefined,0,0,.12); add(bx(.03,.04,.62),STEEL,NX-.07,1.005,sd*1.33); put(bx(.02,.46,.62),RUB,XR-.012,.92,sd*1.34); });
  }

  // lamps let into the front corners, warning horn, folded gun lock
  function glacis(){
    SIDES.forEach(sd=>{ const x=onGl(3.70), z=sd*1.40;
      extrude([[-.20,0],[.17,0],[.17,.10],[.13,.155],[-.08,.155]],.40,G,z,GLc,.012).position.x=x; add(bx(.012,.105,.33),GAP,x+.172,.055,z,GLc);
      put(cy(.046,.046,.03,16),LAMP,x+.176,.056,z-sd*.09,GLc,0,0,HP); put(cy(.036,.036,.03,14),DARK,x+.176,.056,z+sd*.01,GLc,0,0,HP); add(bx(.02,.05,.07),TAIL,x+.176,.056,z+sd*.10,GLc);
      fuse([-.13,-.045,.045,.13].map(k=>at(bx(.05,.12,.010),x+.19,.058,z+k)).concat([at(bx(.012,.010,.34),x+.205,.112,z)]),STEEL,GLc);
      rod([x-.30,0,z],[x-.30,.30,z+sd*.05],.010,STEEL,GLc); put(bx(.03,.17,.12,.008),DARK,x-.30,.33,z+sd*.05,GLc,0,sd*.15); });
    // left glacis: three bolted armour plates and the driver
    [[2.20,2.72],[2.76,3.28]].forEach(([a,b])=>[[-1.52,-.86],[-.82,-.22]].forEach(([p,q])=>{ const l=onGl(b)-onGl(a), x=onGl((a+b)/2), z=(p+q)/2; add(bx(l-.01,.034,q-p-.02,.008),GP,x,.012,z,GLc); bolts([-l/2+.06,l/2-.06].flatMap(u=>[p+.07,z,q-.07].map(w=>[x+u,.032,w])),'y',STEEL,GLc,.014); }));
    add(bx(.34,.034,1.28,.008),GP,onGl(3.48),.012,-.52,GLc); bolts([-.12,.12].flatMap(u=>row(-1.08,.04,6,w=>[onGl(3.48)+u,.032,w])),'y',STEEL,GLc,.014); put(bx(.03,.075,2.36,.004),P1,onGl(3.30)+.02,.03,-.42,GLc,0,0,-.3);
    { const x=onGl(1.80), z=-.74; put(cy(.37,.42,.09,30),G,x,.02,z,GLc); hatch(x,.06,z,.29,GP,GLc,PI*.5); [-.62,0,.62].forEach(a=>scope(x+Math.cos(a)*.44,-.006,z+Math.sin(a)*.44,a,P1,GLc,.19)); }
    add(bx(.55,.012,.36),SLIP,onGl(1.72),.004,-1.42,GLc); add(bx(.62,.012,.30),SLIP,onGl(1.64),.004,-.16,GLc);
    // tow cable down the left edge
    { const y=.03, p=[[onGl(1.0),-1.50],[onGl(1.5),-1.58],[onGl(2.2),-1.59],[onGl(2.9),-1.59],[onGl(3.35),-1.52]].map(([x,z])=>[x,y,z]); cable(p,.017,ROPE,GLc,40); [p[0],p[4]].forEach(q=>put(tor(.05,.015,6,14),STEEL,...q,GLc,HP)); [1.3,2.0,2.55,3.1].forEach(x=>add(bx(.04,.04,.09),STEEL,onGl(x),.016,-1.585,GLc)); }
    // gun travel lock, folded on the centre line
    { const x=onGl(3.52), z=.30; SIDES.forEach(k=>{ add(bx(.10,.07,.03),P1,x+.14,.04,z+k*.13,GLc); rod([x+.14,.06,z+k*.13],[x-.22,.075,z+k*.06],.020,P1,GLc,10); }); put(tor(.10,.022,8,16,PI*1.1),P1,x-.30,.075,z,GLc,HP,0,-1.5); }
  }

  // raised armoured cover over the power pack: chamfered block, access panels, air intake, exhaust on the right side
  function engineCover(){
    const a=onGl(1.54), b=onGl(3.42), H=.165, z0=.02, z1=1.60;
    slab([[a,z0],[b,z0],[b,z1],[a,z1]],[[a+.10,z0+.07],[b-.42,z0+.07],[b-.42,z1-.05],[a+.10,z1-.05]],0,H,G,GLc);
    const y=H; panel(a+.50,y-.004,.42,.66,.58,GP,GLc); panel(a+1.18,y-.004,.42,.60,.58,GP,GLc);
    grille(a+.48,y,1.16,.62,.66,11,P1,GLc); grille(a+1.16,y,1.16,.58,.66,10,P1,GLc);
    [[a+.17,.12],[a+.17,1.50],[a+1.46,.12],[a+1.46,1.50]].forEach(([x,z])=>put(tor(.042,.013,6,14),STEEL,x,y+.03,z,GLc,0,HP));
    { const L=.42, t=Math.atan(H/L), g=group(b-.21,H/2,.80,GLc); g.rotation.z=-t; [[-.36],[.36]].forEach(([z])=>{ add(bx(.34,.024,.66,.006),GP,0,.012,z,g); bolts([-.12,.12].flatMap(u=>[-.27,0,.27].map(w=>[u,.028,z+w])),'y',STEEL,g,.013); }); }
    [.20,.62].forEach(z=>grab([a+.28,y+.018,z-.06],[a+.28,y+.018,z+.06],[0,.035,0],STEEL,GLc)); put(cy(.06,.065,.03,16),P1,a+.84,y+.012,.42,GLc);
    // exhaust and hot-air outlet: long louvred box on the right sponson
    { const x=1.72, y=1.36, l=.96, h=.23; add(bx(l,h,.13,.012),G,x,y-.01,HW+.03).rotation.z=-GA; const g=group(x,y-.01,HW+.09); g.rotation.z=-GA; add(bx(l-.08,h-.06,.012),GAP,0,0,.006,g); fuse(Array.from({length:15},(_,i)=>at(bx(.03,h-.07,.02),-.42+i*.06,0,.014,0,.6)),SOOT,g); }
  }

  // heavy side skirts in modules, hung on spring plates; the front one is cut back over the sprocket
  function skirts(){
    SIDES.forEach(sd=>{ const n=7, x1=3.80, x0=XR-.02, l=(x1-x0)/n;
      for(let i=0;i<n;i++){ const a=x1-l*(i+1)+.007, b=x1-l*i-.007, top=x=>Math.min(1.33,glY(x)-.10), lo=i?.56:.62, z=sd*(SZ+.075);
        const p=i?[[a,lo+.05],[a+.05,lo],[b-.05,lo],[b,lo+.05],[b,top(b)],[a,top(a)]]:[[a,.56],[b-.42,.56],[b,.86],[b,top(b)-.05],[b-.08,top(b-.08)],[a,top(a)]];
        extrude(p,.15,G,z,undefined,.016); const m=(a+b)/2, e=sd*(SZ+.151), yt=top(m);
        // raised inner plate, bolts, lifting handles, spring hangers
        const q=i?[[a+.10,.71],[b-.10,.71],[b-.10,top(b)-.13],[a+.10,top(a)-.13]]:[[a+.10,.71],[b-.44,.71],[b-.14,.90],[b-.14,top(b)-.13],[a+.10,top(a)-.13]]; extrude(q,.03,GP,sd*(SZ+.155),undefined,.006);
        bolts([[a+.055,.67],[a+.055,top(a)-.07],[m,top(m)-.065],[b-(i?.055:.48),i?.67:.62],[b-.055,top(b)-.08],[m-(i?0:.1),.625]].map(([u,v])=>[u,v,e+sd*.004]),'z',STEEL,undefined,.017);
        bolts([[a+.15,.77],[a+.15,top(a)-.19],[b-(i?.15:.42),.76],[b-.19,top(b)-.19]].map(([u,v])=>[u,v,e+sd*.022]),'z',STEEL,undefined,.012);
        [-.22,.12].forEach(k=>grab([m+k-(i?0:.1),yt-.24,e+sd*.018],[m+k+.12-(i?0:.1),yt-.24,e+sd*.018],[0,0,sd*.03],STEEL));
        fuse([-.3,.3].map(k=>at(bx(.10,.05,.16),m+k*l,top(m+k*l)-.012,sd*(SZ+.03))),STEEL); if(i) add(bx(l-.05,.06,.018),RUB,m,.545,sd*(SZ+.03)); } });
  }




  // =====================================================================
  // CREW BOX (Namer, Nemmera): full-width armoured box behind the engine, steep front, sides leaning in, thick bolted modules
  // =====================================================================
  const YW=1.42, ZW=1.63, ZT=1.50, XF=1.48, XTF=.80;
  function crewBox(XB,XB1,YT,cuts){
    frustum([[XB,-ZW],[XF,-ZW],[XF,ZW],[XB,ZW]],[[XB1,-ZT],[XTF,-ZT],[XTF,ZT],[XB1,ZT]],YW,YT,G);
    SIDES.forEach(s=>{ beam([XB1,YT,s*ZT],[XTF,YT,s*ZT],.018,.018,P1); beam([XTF,YT,s*ZT],[XF,YW,s*ZW],.018,.018,P1); beam([XB,YW,s*ZW],[XB1,YT,s*ZT],.018,.018,P1); }); add(bx(.018,.014,ZT*2),P1,XTF,YT,0);
    const c=[(XB+XF)/2,1.7,0], FR=facet([[XF,YW,-ZW],[XF,YW,ZW],[XTF,YT,ZT],[XTF,YT,-ZT]],c);
    // front: three thick plates; hooded day and thermal cameras for the driver, steps, lifting eyes
    [[.012,.345],[.345,.655],[.655,.988]].forEach(([a,b],i)=>{ const t=tile(FR,a,b,.24,.965,.085,G,undefined,{br:.019,bi:.08}); const g=onFacet(FR,t.at(0,0,0));
      if(i===0){ add(bx(.56,.03,.30,.006),GP,-.05,.012,-.10,g); [-.24,.02].forEach((k,j)=>{ add(bx(.20,.14,.20,.012),P1,k,.075,-.10,g); add(bx(.14,.014,.13),GLASS,k,.149,-.10,g); add(bx(.22,.09,.02),P1,k,.14,-.215,g); }); add(bx(.12,.08,.12,.01),P1,.24,.05,-.08,g); bolts([-.29,.19].flatMap(x=>[-.21,.01].map(z=>[x,.03,z])),'y',STEEL,g,.012); }
      if(i===1){ add(bx(.40,.02,.34,.004),GP,0,.006,0,g); bolts([-.16,.16].flatMap(x=>[-.13,.13].map(z=>[x,.022,z])),'y',STEEL,g,.013); }
      if(i===2){ [-.24,.24].forEach(k=>grab([k-.07,.0,.02],[k+.07,.0,.02],[0,.04,0],STEEL,g)); add(bx(.34,.012,.24),SLIP,0,.004,-.14,g); }
      [-.30,.30].forEach(k=>put(tor(.038,.012,6,14),STEEL,k,.03,-.30,g)); });
    // sides
    SIDES.forEach(s=>{ const F=facet([[XB,YW,s*ZW],[XF,YW,s*ZW],[XTF,YT,s*ZT],[XB1,YT,s*ZT]],c);
      cuts.forEach(([a,b],i)=>{ const t=tile(F,a,b,.07,.965,.115,G,undefined,{gap:.014,br:.020,bi:.085}); tile(F,a+.020,b-.020,.20,.84,.024,GP,undefined,{gap:.010,h:.112,nogap:true,br:.014,bi:.05});
        const g=onFacet(F,t.at(0,.12,.024)); if(i%2) [-.16,.10].forEach(k=>grab([k,0,0],[k+.12,0,0],[0,.035,0],STEEL,g)); else fuse([-.18,.18].map(k=>at(bx(.05,.014,.11),k,.004,0)),P1,g);
        const h=onFacet(F,F.pt((a+b)/2,.985,.03)); fuse([-.26,.26].map(k=>at(bx(.10,.12,.06),k,0,.0)),STEEL,h); });
      add(bx(XF-XR-.25,.042,.012),TEAM,(XF+XR)/2-.03,1.385,s*(HW+.004)); });
  }
  // flat radar panel of the protection system on its own bracket, facing plan angle a
  function radarPost(x,y,z,a,par,k=1){ const g=group(x,y,z,par); g.rotation.y=-a; g.scale.setScalar(k);
    add(bx(.20,.36,.40,.014),G,-.04,0,0,g); add(bx(.03,.40,.46,.008),P1,.075,0,0,g); add(bx(.014,.32,.38),M(0x4f4c3d,{roughness:.6}),.094,0,0,g); fuse([-.08,0,.08].map(q=>at(bx(.004,.008,.36),.102,q,0)),GAP,g); bolts([-.18,.18].flatMap(q=>[-.205,0,.205].map(w=>[.092,q,w])),'x',STEEL,g,.010); put(bx(.16,.016,.47),P1,.02,.208,0,g,0,0,-.06); }

  // =====================================================================
  // ROOF, TAIL
  // =====================================================================
  const YT=2.50, XB1=XR+.12, TX=-.52;
  function roof(){
    // crew hatches ahead of the turret: driver left, commander right
    hatch(.38,YT-.005,-.98,.27,GP,undefined,PI); [-.75,0,.75].forEach(a=>scope(.36+Math.cos(a)*.37,YT-.005,-.98+Math.sin(a)*.37,a,P1,undefined,.17));
    { const C=group(.30,YT,.98); put(cy(.38,.42,.09,30),G,0,.035,0,C); hatch(0,.07,0,.28,GP,C,PI); for(let i=0;i<8;i++){ const a=-2.4+i*.6; scope(Math.cos(a)*.40,.045,Math.sin(a)*.40,a,P1,C,.15); } }
    // two roof hatches for the troops, hinges outboard
    SIDES.forEach(s=>{ const x=-2.34,z=s*.50; add(bx(1.02,.04,.76,.010),P1,x,YT+.012,z); add(bx(.96,.046,.70,.014),GP,x,YT+.048,z); fuse([-.32,0,.32].map(k=>at(bx(.036,.018,.58),x+k,YT+.076,z)),P1); fuse([-.32,.32].map(k=>at(cy(.024,.024,.16,10),x+k,YT+.05,z+s*.38,0,0,HP)),STEEL); grab([x-.10,YT+.068,z-s*.26],[x+.10,YT+.068,z-s*.26],[0,.045,0],STEEL); bolts([-.45,.45].flatMap(k=>row(-.29,.29,5,q=>[x+k,YT+.072,z+q])),'y',STEEL,undefined,.012); });
    cloth(.46,.50,TEAM,-2.34,YT+.086,-.50,undefined,0,.003);
    // stowage racks on both roof edges with lashed kit
    SIDES.forEach(s=>{ const z0=s*1.02, z1=s*1.47, a=-1.72, b=-3.08; [.14,.28].forEach(y=>rod([a,YT+y,z1],[b,YT+y,z1],.013,P1)); fuse(row(a,b,6,x=>rodAt(V(x,YT-.01,z1),V(x,YT+.29,z1),.012,8)).concat(row(a,b,4,x=>at(bx(.03,.02,.44),x,YT+.008,s*1.25))),P1); [a,b].forEach(x=>rod([x,YT+.28,z1],[x,YT+.02,z0],.010,P1)); });
    bag(-2.02,YT+.015,-1.23,.60,.29,.40,CANV,undefined,.03,2); bag(-2.64,YT+.015,-1.22,.56,.25,.40,CANV2,undefined,-.04,2); roll(-2.36,YT+.35,-1.24,1.0,.085,CANV,undefined,true,3);
    can(-1.96,YT+.01,1.16,P1,undefined,0); can(-1.96,YT+.01,1.34,P1,undefined,0); bag(-2.52,YT+.015,1.24,.70,.27,.40,CANV,undefined,.04,2); bag(-2.94,YT+.015,1.24,.22,.30,.38,CANV2,undefined,0,2);
    SIDES.forEach(s=>{ [.66,-1.62].forEach(x=>put(tor(.045,.014,6,14),STEEL,x,YT+.035,s*1.40,undefined,0,HP)); add(bx(.62,.010,.30),SLIP,-.62,YT+.004,s*1.33); });
    bolts(row(-1.40,1.40,16,z=>[.74,YT+.004,z]).concat(row(-1.40,1.40,16,z=>[XB1+.05,YT+.004,z])),'y',STEEL,undefined,.012); put(lathe([[.12,0],[.12,.05],[.08,.08],[0,.09]],20),PS,.50,YT-.002,0);
    whip(XB1+.08,YT-.01,-.95,1.9); whip(XB1+.08,YT-.01,.95,1.5); put(cy(.05,.06,.06,14),DARK,.62,YT+.02,.45); put(cy(.012,.012,.36,8),STEEL,.62,YT+.2,.45); put(cy(.028,.028,.07,12),DARK,.62,YT+.40,.45);
  }
  // tail: wide ramp with a small door in it, louvred bins, lamps, jacks, hooks
  function tail(){
    const x=XR, H=1.56, U=group(x+.045,1.59,0); U.rotation.z=-.085;
    add(bx(.014,H,1.58),GAP,-.012,0,0,U); add(bx(.09,H-.03,1.54,.014),G,-.045,0,0,U); add(bx(.012,1.20,.80),GAP,-.092,-.02,0,U); add(bx(.036,1.17,.77,.008),GP,-.104,-.02,0,U); add(bx(.034,.22,.34,.006),P1,-.128,.36,0,U); add(bx(.012,.15,.27),GLASS,-.148,.36,0,U); fuse([-.40,.40].map(y=>at(cy(.026,.026,.16,10),-.126,y,.41)),STEEL,U); add(bx(.03,.09,.22),DARK,-.128,-.02,-.25,U); grab([-.13,-.02,-.33],[-.13,-.02,-.17],[-.035,0,0],STEEL,U); fuse([-.50,-.25,.10].map(y=>at(bx(.016,.022,.68),-.126,y,0)),P1,U);
    fuse([-.71,-.50,.50,.71].map(z=>at(bx(.028,H-.10,.05),-.098,0,z)).concat([at(bx(.028,.05,1.48),-.098,.72,0),at(bx(.028,.05,1.48),-.098,-.72,0)]),P1,U); bolts(row(-.66,.66,8,y=>[-.116,y,.71]).concat(row(-.66,.66,8,y=>[-.116,y,-.71])),'x',STEEL,U,.013); fuse([-.62,-.2,.2,.62].map(z=>at(cy(.042,.042,.20,12),x-.05,.82,z,HP)),STEEL);
    SIDES.forEach(sd=>{ const z=sd*1.225, w=.78, d=.33, xc=x-d/2+.02; add(bx(d,1.14,w,.016),G,xc,1.55,z); add(bx(d+.02,.035,w+.02,.008),P1,xc,2.125,z); const e=x-d+.016;
      add(bx(.012,.58,.66),GAP,e,1.77,z); add(bx(.024,.56,.64,.005),GP,e-.008,1.77,z); fuse([1.58,1.96].map(y=>at(cy(.018,.018,.10,10),e-.02,y,z+sd*.33)),STEEL); grab([e-.018,1.72,z-sd*.25],[e-.018,1.86,z-sd*.25],[-.03,0,0],STEEL); fuse([1.66,1.88].map(y=>at(bx(.012,.016,.52),e-.022,y,z)),P1);
      add(bx(.012,.32,.62),GAP,e,1.27,z); fuse(Array.from({length:6},(_,i)=>at(bx(.03,.010,.62),e-.010,1.15+i*.048,z,0,0,.6)),P1); fuse([1.10,1.44].map(y=>at(bx(.03,.025,.66),e-.008,y,z)),P1);
      add(bx(.10,.15,.34,.01),P1,e+.02,1.0,sd*1.40); [[-.09,TAIL],[.0,LAMP],[.09,TAIL]].forEach(([k,m])=>put(cy(.036,.036,.02,14),m,e-.034,1.0,sd*1.40+k,undefined,0,0,HP)); fuse([-.135,-.045,.045,.135].map(k=>at(bx(.05,.15,.008),e-.05,1.0,sd*1.40+k)),STEEL);
      bag(xc,2.14,z,.28,.26,.62,sd>0?CANV:CANV2,undefined,0,2); fuse([[-.15,-.36],[-.15,.36],[.0,.37]].map(([a,b])=>rodAt(V(xc+a,2.12,z+sd*b),V(xc+a,2.36,z+sd*b),.011,6)).concat([rodAt(V(xc-.15,2.36,z-sd*.36),V(xc-.15,2.36,z+sd*.36),.011,6),rodAt(V(xc-.15,2.25,z-sd*.36),V(xc-.15,2.25,z+sd*.36),.011,6)]),P1);
      rod([x-.10,1.02,sd*.70],[x-.06,1.62,sd*.69],.026,STEEL,undefined,10); hook(x-.02,.86,sd*.88,-1,P1); });
    add(bx(.13,.17,.26,.012),P1,x-.05,.68,0); put(tor(.07,.024,8,18),STEEL,x-.13,.67,0,undefined,HP);
  }
  runningGear(GEAR); hullShell(); glacis(); engineCover(); skirts();
  crewBox(XR,XB1,YT,[[.008,.168],[.168,.328],[.328,.488],[.488,.648],[.648,.808],[.808,.985]]); roof(); tail();

  // =====================================================================
  // TURRET: broad low unmanned wedge, 30 mm gun, two stabilised sights, Trophy on both flanks
  // =====================================================================
  const RF=.66, YR0=YT+.12, T=group(TX,YR0,0); T.userData.part='T';
  put(cy(.96,1.05,.15,42),G,TX,YT+.06,0); bolts(Array.from({length:24},(_,i)=>[TX+Math.cos(i*PI/12)*.94,YT+.138,Math.sin(i*PI/12)*.94]),'y',STEEL,undefined,.013); put(cy(.88,.88,.10,40),GAP,0,.06,0,T);
  const E0=[[1.60,.34],[.76,1.06],[-1.02,1.06],[-1.42,.80]], EU=[[1.32,.32],[.66,.90],[-.94,.90],[-1.26,.68]], ER=[[.66,.34],[.24,.80],[-.98,.84],[-1.34,.64]];
  frustum(ring(EU),ring(E0),.07,.24,G,T); frustum(ring(E0),ring(ER),.24,RF,G,T);
  // Trophy launcher: armoured housing with the turning head on top
  function trophy(x,y,z,sd,ry){
    const g=group(x,y,sd*z,T); g.rotation.y=sd*ry;
    slab([[-.42,-sd*.12],[.44,-sd*.12],[.40,sd*.23],[-.40,sd*.23]],[[-.40,-sd*.22],[.40,-sd*.22],[.33,sd*.13],[-.33,sd*.13]],.03,.40,G,g); add(bx(.86,.03,.40,.006),P1,0,.03,sd*.045,g);
    add(bx(.62,.012,.30),P1,0,.405,-sd*.04,g); put(cy(.135,.15,.06,22),STEEL,0,.43,-sd*.03,g);
    const h=group(0,.395,-sd*.03,g); h.rotation.y=-sd*.18; SIDES.forEach(k=>add(bx(.30,.26,.028,.006),P1,0,.13,k*.185,h)); add(bx(.40,.17,.33,.018),G,.03,.16,0,h); add(bx(.012,.125,.27),GAP,.232,.165,0,h); fuse([-.09,-.03,.03,.09].map(k=>at(bx(.02,.125,.012),.235,.165,k)).concat([at(bx(.02,.012,.27),.235,.165,0)]),P1,h); add(bx(.26,.02,.24,.005),P1,.0,.252,0,h); fuse([-1,1].map(k=>at(cy(.045,.045,.02,14),0,.16,k*.203,HP)),STEEL,h);
    bolts([[-.30,.14],[0,.14],[.30,.14]].map(([a,b])=>[a,b,sd*.195]),'z',STEEL,g,.015); bolts([[-.27,.31],[.27,.31]].map(([a,b])=>[a,b,sd*.165]),'z',STEEL,g,.015);
  }
  SIDES.forEach(sd=>{ for(let i=0;i<3;i++) beam([E0[i][0],.242,sd*E0[i][1]],[E0[i+1][0],.242,sd*E0[i+1][1]],.014,.014,P1,T);
    const F=i=>facet([[E0[i][0],.24,sd*E0[i][1]],[E0[i+1][0],.24,sd*E0[i+1][1]],[ER[i+1][0],RF,sd*ER[i+1][1]],[ER[i][0],RF,sd*ER[i][1]]],[-.2,.3,0]);
    [[.02,.50],[.50,.98]].forEach(([a,b],i)=>{ const t=tile(F(0),a,b,.04,.95,.055,G,T,{br:.016}); if(!i){ const g=onFacet(F(0),t.at(0,0,0),T); [-1,1].forEach(k=>put(tor(.034,.011,6,14),STEEL,k*.10,.02,0,g)); } }); { const t=tile(F(1),.01,.40,.05,.95,.05,G,T,{br:.015}), g=onFacet(F(1),t.at(0,.02,0),T); grab([-.08,0,0],[.08,0,0],[0,.03,0],STEEL,g); } tile(F(2),.03,.97,.05,.94,.03,GP,T,{br:.013});
    trophy(-.50,.16,.98,sd,0); radarPost(.68,.60,sd*.78,sd*.62,T,.86); radarPost(-1.16,.60,sd*.70,sd*2.45,T,.86);
    // smoke tubes low on the front quarter
    { const g=group(.44,.32,sd*1.04,T); add(bx(.34,.05,.18,.006),P1,0,-.09,0,g); smoke(.0,.02,sd*.05,sd*1.15,4,1,P1,g,.038); }
    put(tor(.036,.012,6,14),STEEL,-1.24,RF+.03,sd*.40,T,0,.5); });
  // 30 mm gun: boxy armoured cradle, long barrel in a braced sleeve, coaxial 7.62 mm gun
  { const GN=group(.72,.47,0,T); GN.userData.part='GN'; const tube=tubeIn(GN);
    add(bx(.44,.40,.62),GAP,.02,-.0,0,GN); extrude([[-.10,-.22],[.94,-.20],[1.08,-.07],[1.04,.09],[.44,.24],[-.10,.27]],.60,G,0,GN,.014); { const t=Math.atan2(.15,.60), g=group(.73,.172,0,GN); g.rotation.z=-t; add(bx(.54,.024,.50,.005),GP,0,.012,0,g); bolts([-.22,.22].flatMap(x=>[-.20,.20].map(z=>[x,.028,z])),'y',STEEL,g,.014); }
    SIDES.forEach(s=>{ bolts([[.0,.12],[.36,.12],[.78,-.02],[.0,-.14],[.70,-.14]].map(([a,b])=>[a,b,s*.304]),'z',STEEL,GN,.013); add(bx(.48,.012,.006),GAP,.32,-.02,s*.302,GN); });
    tube(1.00,1.16,.086,.074,STEEL); tube(1.14,1.72,.058,.050,STEEL,16); tube(1.72,3.16,.037,.032,STEEL,16); tube(1.70,1.76,.061,.061,P1,16); tube(2.42,2.46,.044,.044,P1,16); tube(3.14,3.40,.048,.052,DARK,16); fuse([0,1,2].map(i=>at(bx(.032,.054,.108),3.19+i*.062,0,0)),GAP,GN); tube(3.395,3.406,.024,.024,GAP,12); add(bx(.05,.05,.03),STEEL,3.02,.048,0,GN);
    fuse([rodAt(V(1.04,.12,.06),V(1.70,.060,0),.011,6),rodAt(V(1.04,.12,-.06),V(1.70,.060,0),.011,6)],STEEL,GN);
    tube(1.02,1.10,.026,.026,STEEL,12,.03,.205); tube(1.10,1.50,.013,.011,STEEL,10,.03,.205); tube(1.48,1.57,.019,.019,DARK,10,.03,.205); }
  // gunner's sight in a stepped armoured housing beside the gun, commander's panoramic sight on its drum
  { const g=group(.26,RF-.16,.52,T); add(bx(.50,.46,.40,.018),G,0,.10,0,g); add(bx(.012,.22,.32),GAP,.252,.20,0,g); add(bx(.014,.15,.15),GLASS,.258,.20,-.07,g); add(bx(.014,.10,.10),GLASS,.258,.19,.09,g); add(bx(.58,.022,.48,.005),P1,.03,.342,0,g); SIDES.forEach(s=>put(bx(.16,.23,.016),P1,.33,.20,s*.215,g,0,-s*.25)); bolts(row(-.20,.24,4,x=>[x,.358,-.19]).concat(row(-.20,.24,4,x=>[x,.358,.19])),'y',STEEL,g,.011); }
  { const S=group(-.42,RF,.06,T); put(cy(.21,.24,.07,26),P1,0,.03,0,S); put(cy(.17,.18,.12,24),PS,0,.12,0,S); put(cy(.185,.185,.03,24),STEEL,0,.19,0,S); add(bx(.33,.30,.36,.035),G,0,.355,0,S); add(bx(.012,.16,.16),GLASS,.170,.375,-.07,S); add(bx(.012,.09,.09),GLASS,.170,.37,.10,S); add(bx(.012,.05,.06),GLASS,.170,.26,.03,S); add(bx(.37,.016,.40,.004),P1,.01,.512,0,S); fuse([-1,1].map(s=>at(cy(.05,.05,.02,12),0,.355,s*.188,HP)),STEEL,S); }
  // roof: ammunition cover, flush lid over the folded Spike launcher, mortar tube, mast
  panel(-.02,RF-.004,-.46,.50,.54,GP,T); grab([-.08,RF+.016,-.46],[.04,RF+.016,-.46],[0,.03,0],STEEL,T); add(bx(.98,.10,.44,.02),G,-.72,RF+.045,-.52,T); add(bx(.92,.012,.38),GP,-.72,RF+.098,-.52,T); fuse([-.30,.30].map(k=>at(cy(.022,.022,.14,10),-.72+k,RF+.09,-.75,0,0,HP)),STEEL,T); bolts([-.40,0,.40].flatMap(x=>[-.15,.15].map(z=>[-.72+x,RF+.108,-.52+z])),'y',STEEL,T,.012);
  panel(-.94,RF-.004,.48,.52,.46,GP,T); cloth(.34,.36,TEAM,-.94,RF+.030,.48,T,0,.003);
  { const g=group(-1.10,RF,.05,T); put(cy(.09,.11,.05,18),P1,0,.02,0,g); put(cy(.038,.042,.36,14),STEEL,.05,.17,0,g,0,0,-.35); put(cy(.030,.030,.012,12),GAP,.112,.341,0,g,0,0,-.35); add(bx(.06,.10,.12),P1,.0,.07,0,g); }
  whip(-1.24,RF-.02,.52,1.2,T); cable([[-.42,RF+.03,.28],[-.60,RF+.012,.24],[-.9,RF+.012,.16],[-1.22,RF+.012,.40]],.009,RUB,T,14);
  // small rack behind the turret
  { const x0=-1.34, x1=-1.70; [.24,.40,.56].forEach(y=>{ rod([x0,y,-.70],[x1,y,-.64],.012,P1,T); rod([x1,y,-.64],[x1,y,.64],.012,P1,T); rod([x1,y,.64],[x0,y,.70],.012,P1,T); }); fuse([-.64,-.22,.22,.64].map(z=>rodAt(V(x1,.24,z),V(x1,.56,z),.011,8)).concat([-.45,0,.45].map(z=>at(bx(.38,.014,.03),-1.52,.24,z))),P1,T); bag(-1.52,.25,-.32,.28,.27,.54,CANV,T,0,2); bag(-1.52,.25,.30,.27,.24,.48,CANV2,T,.05,2); }

}});
