// Nemmera: recovery vehicle on the Namer hull. Crew box in front, crane on the rear right with the jib over the roof, winch deck, dozer blade.
// Axes: +X front, +Y up, +Z right. Units = metres. Helpers and Merkava hull shared with 06-il-merkava4.js.
registerVehicle({ id:'il-nemmera', nation:'Israel', name:'Nemmera', role:'Armoured recovery vehicle with crane, winch and dozer blade', build(K){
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



  // tail: split door in the middle, a big louvred bin each side, lamps, hooks, telephone box
  function rearPlate(){
    const x=XR; add(bx(.012,.86,1.02),GAP,x-.006,1.20,0); add(bx(.06,.40,.96,.012),G,x-.03,1.41,0); add(bx(.06,.40,.96,.012),G,x-.03,.985,0); fuse([-.3,.3].flatMap(z=>[1.60,.79].map(y=>at(cy(.026,.026,.17,10),x-.05,y,z,HP))),STEEL); fuse([-.42,.42].flatMap(z=>[1.41,.985].map(y=>at(bx(.02,.34,.05),x-.066,y,z))),P1); add(bx(.03,.05,.36),STEEL,x-.07,1.22,0); grab([x-.06,1.36,-.12],[x-.06,1.36,.12],[-.04,0,0],STEEL); add(bx(.05,.012,1.10),P1,x-.03,1.655,0); fuse([-.53,.53].map(z=>at(bx(.05,.88,.035),x-.02,1.20,z)),P1); add(bx(.03,.012,.5),TAIL,x-.05,1.635,0).scale.set(1,1,.2);
    SIDES.forEach(sd=>{ const z=sd*1.115, w=1.04, d=.33, xc=x-d/2+.01; add(bx(d,.72,w,.016),G,xc,1.31,z); add(bx(d+.02,.035,w+.02,.008),P1,xc,1.675,z); const e=x-d+.006; add(bx(.012,.60,.44),GAP,e,1.29,z-sd*.25); add(bx(.022,.58,.42,.005),GP,e-.008,1.29,z-sd*.25); fuse([1.10,1.48].map(y=>at(cy(.018,.018,.10,10),e-.02,y,z-sd*.45)),STEEL); grab([e-.018,1.24,z-sd*.09],[e-.018,1.36,z-sd*.09],[-.03,0,0],STEEL);
      add(bx(.012,.34,.40),GAP,e,1.42,z+sd*.25); fuse(Array.from({length:7},(_,i)=>at(bx(.03,.010,.40),e-.010,1.275+i*.048,z+sd*.25,0,0,.6)),P1); fuse([at(bx(.03,.025,.44),e-.008,1.60,z+sd*.25),at(bx(.03,.025,.44),e-.008,1.24,z+sd*.25)],P1);
      add(bx(.05,.13,.30,.008),P1,e-.012,1.09,z+sd*.26); [[-.08,TAIL],[.0,LAMP],[.08,TAIL]].forEach(([k,m])=>put(cy(.032,.032,.02,14),m,e-.040,1.09,z+sd*(.26+k),undefined,0,0,HP)); fuse([-.12,-.04,.04,.12].map(k=>at(bx(.05,.13,.008),e-.05,1.09,z+sd*(.26+k))),STEEL);
      bolts(row(-.44,.44,7,k=>[e-.004,1.645,z+k]),'x',STEEL,undefined,.011); hook(x-.02,.88,sd*.72,-1,P1); });
    add(bx(.13,.17,.26,.012),P1,x-.05,.70,0); put(tor(.07,.024,8,18),STEEL,x-.13,.69,0,undefined,HP);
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
  // CREW BOX ROOF: driver's and commander's hatches, 12.7 mm gun behind a shield, kit
  // =====================================================================
  const YT=2.44, XB=-1.12, XB1=-1.04, CHR2=M(0x63665f,{roughness:.4,metalness:.35});
  function roof(){
    { const C=group(-.22,YT,-.52); put(cy(.42,.46,.10,32),G,0,.04,0,C); hatch(-.02,.085,0,.28,GP,C,PI); for(let i=0;i<7;i++){ const a=-1.5+i*.5; scope(Math.cos(a)*.42,.05,Math.sin(a)*.42,a,P1,C,.15); }
      put(cy(.06,.08,.30,16),STEEL,.50,.14,0,C); add(bx(.18,.06,.16,.01),P1,.50,.30,0,C); SIDES.forEach(s=>add(bx(.14,.16,.016),STEEL,.50,.38,s*.062,C)); const m=group(.52,.44,0,C); m.rotation.z=.03; m2hb(m,P1,-1);
      SIDES.forEach(s=>{ const q=group(.66,.46,s*.27,C); q.rotation.y=-s*.35; add(bx(.022,.42,.34,.004),G,0,0,0,q); bolts([-.17,.17].flatMap(y=>[-.13,.13].map(z=>[.014,y,z])),'x',STEEL,q,.011); rod([-.01,-.10,-s*.10],[-.12,-.14,-s*.22],.012,STEEL,q,8); }); }
    hatch(.44,YT-.005,-1.04,.26,GP,undefined,PI); [-.75,0,.75].forEach(a=>scope(.42+Math.cos(a)*.36,YT-.005,-1.04+Math.sin(a)*.36,a,P1,undefined,.16));
    add(bx(.66,.04,.56,.010),P1,-.62,YT+.012,-1.14); add(bx(.60,.044,.50,.012),GP,-.62,YT+.044,-1.14); fuse([-.17,.17].map(k=>at(bx(.03,.018,.40),-.62+k,YT+.072,-1.14)),P1);
    cloth(.50,.40,TEAM,-.62,YT+.084,-1.17,undefined,0,.003);
    bolts(row(-1.40,1.40,16,z=>[.74,YT+.004,z]).concat(row(-1.40,1.40,16,z=>[XB1+.05,YT+.004,z])),'y',STEEL,undefined,.012); put(lathe([[.12,0],[.12,.05],[.08,.08],[0,.09]],20),PS,-.72,YT-.002,.12);
    whip(XB1+.10,YT-.01,-1.36,1.9); put(cy(.05,.06,.06,14),DARK,.62,YT+.02,.32); put(cy(.012,.012,.36,8),STEEL,.62,YT+.2,.32); put(cy(.028,.028,.07,12),DARK,.62,YT+.40,.32);
    SIDES.forEach(s=>{ put(tor(.045,.014,6,14),STEEL,.62,YT+.035,s*1.42,undefined,0,HP); add(bx(.50,.010,.26),SLIP,.12,YT+.004,s*1.33); smoke(.62,YT+.09,s>0?.52:-1.38,s*.30,4,1,P1,undefined,.040); });
    // work lamp on a swivel, rear wall with door, lamps and rungs
    put(lathe([[0,-.07],[.08,-.055],[.095,.04],[.088,.046]],18),PS,-.94,YT+.20,.36,undefined,0,0,HP); put(cy(.084,.084,.01,18),LAMP,-.985,YT+.20,.36,undefined,0,0,HP); add(bx(.05,.18,.05),STEEL,-.93,YT+.08,.36);
    { const g=group(XB+.02,2.06,0); g.rotation.z=-.075; add(bx(.012,.66,.70),GAP,-.012,-.0,-.62,g); add(bx(.05,.64,.67,.008),GP,-.026,0,-.62,g); grab([-.05,.02,-.40],[-.05,-.14,-.40],[-.035,0,0],STEEL,g); fuse([-.20,.20].map(y=>at(cy(.020,.020,.12,10),-.055,y,-.97)),STEEL,g); add(bx(.05,.34,.46,.008),P1,-.02,.08,.12,g); fuse([-.02,.08,.18].map(y=>at(bx(.014,.014,.38),-.048,y,.12)),GAP,g); [-1.18,.60].forEach(z=>{ add(bx(.09,.11,.16,.01),P1,-.04,.24,z,g); add(bx(.012,.08,.12),LAMP,-.090,.24,z,g); }); }
  }

  // =====================================================================
  // DOZER BLADE: raised to its travel position ahead of the nose
  // =====================================================================
  function dozer(){
    const B=group(4.62,.98,0); B.rotation.z=.12; const W0=3.62;
    { const p=[], n=8, R=.62, a0=-.70, a1=.74; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; p.push([.68-Math.cos(a)*R, Math.sin(a)*R]); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; p.push([.68-Math.cos(a)*(R+.035), Math.sin(a)*(R+.012)]); }
      extrude(p,W0,G,0,B,0);
      for(let i=0;i<5;i++){ const z=-1.448+i*.724; put(bx(.03,.17,.71,.005),STEEL,.240,-.440,z,B,0,0,.66); bolts([-.24,0,.24].map(k=>[.262,-.415,z+k]),'x',STEEL,B,.015); }
      put(bx(.03,.08,W0,.006),P1,.245,.455,0,B,0,0,-.78);
      SIDES.forEach(s=>extrude([[.08,-.42],[.26,-.45],[.3,-.25],[.16,0],[.28,.41],[.18,.45],[.02,.12],[.02,-.12]],.025,P1,s*(W0/2),B,0));
      [.20,-.18].forEach(y=>add(bx(.10,.13,W0-.3,.01),P1,-.03,y,0,B)); [-1.6,-1.1,-.78,-.3,.3,.78,1.1,1.6].forEach(z=>extrude([[-.07,-.26],[.09,-.40],[.09,.40],[-.07,.27]],.022,P1,z,B,0)); fuse([-1.3,-.45,.45,1.3].map(z=>at(bx(.012,.46,.05),.066,0,z)),P1,B);
      SIDES.forEach(s=>{ rod([.2,.42,s*1.7],[.2,.72,s*1.7],.009,STEEL,B,6); put(cy(.02,.02,.03,8),PALE,.2,.72,s*1.7,B); }); }
    SIDES.forEach(sd=>{ const z=sd*.95;
      beam([4.58,.80,z],[3.30,.66,z],.18,.12,G); put(cy(.09,.09,.22,14),STEEL,3.36,.67,z,undefined,HP); put(cy(.05,.05,.20,12),STEEL,4.53,.80,z,undefined,HP);
      const x0=3.34, a=[x0,glY(x0)+.17,z], b=[3.96,1.36,z], c=[4.55,1.22,z];
      rod(a,b,.074,PS,undefined,14); rod(b,c,.040,CHR2,undefined,12); put(cy(.084,.084,.05,14),STEEL,b[0]-.01,b[1]+.003,b[2],undefined,0,0,-HP-.0);
      SIDES.forEach(k=>add(bx(.20,.24,.026),P1,x0-.02,glY(x0)+.10,z+k*.088)); put(cy(.03,.03,.25,10),STEEL,x0,glY(x0)+.17,z,undefined,HP); put(cy(.03,.03,.23,10),STEEL,4.54,1.22,z,undefined,HP); add(bx(.09,.1,.22),P1,4.57,1.19,z);
      cable([[x0+.05,glY(x0)+.24,z-sd*.04],[x0-.12,glY(x0)+.22,z-sd*.12],[x0-.36,glY(x0-.36)+(sd>0?.12:.05),z-sd*.12]],.012,RUB,undefined,14); });
  }

  // =====================================================================
  // CRANE: slewing column on the right rear, heavy box jib laid forward over the roof, hook hanging over the engine
  // =====================================================================
  function crane(){
    const CX=-1.92, CZ=.92, PY=2.86;
    put(cy(.52,.55,.09,36),P1,CX,DECK+.035,CZ); put(cy(.49,.49,.05,36),STEEL,CX,DECK+.10,CZ); bolts(Array.from({length:20},(_,i)=>[CX+Math.cos(i*PI/10)*.485,DECK+.135,CZ+Math.sin(i*PI/10)*.485]),'y',STEEL,undefined,.015);
    put(lathe([[.45,0],[.45,.06],[.40,.1],[.36,.46],[.38,.54],[0,.54]],30),PS,CX,DECK+.12,CZ); bolts(Array.from({length:12},(_,i)=>[CX+Math.cos(i*PI/6)*.425,DECK+.19,CZ+Math.sin(i*PI/6)*.425]),'y',STEEL,undefined,.012);
    SIDES.forEach(s=>{ extrude([[-.36,2.32],[.42,2.32],[.46,2.48],[.20,2.98],[.09,3.04],[-.08,3.04],[-.20,2.95],[-.40,2.52]].map(([x,y])=>[x+CX,y]),.06,G,CZ+s*.35,undefined,.008); put(cy(.12,.12,.035,18),STEEL,CX,PY,CZ+s*.39,undefined,HP); bolts(Array.from({length:6},(_,i)=>[CX+Math.cos(i*PI/3)*.085,PY+Math.sin(i*PI/3)*.085,CZ+s*.412]),'z',DARK,undefined,.012); });
    add(bx(.76,.07,.68,.01),P1,CX+.02,2.36,CZ);
    const J=group(CX,PY,CZ); J.rotation.z=.022;                     // jib frame: +x runs forward along the jib
    extrude([[-.62,-.14],[-.20,-.24],[1.3,-.27],[3.55,-.20],[3.55,.20],[.6,.28],[-.40,.24],[-.62,.14]],.56,G,0,J,.014);
    add(bx(.34,.34,.62,.02),GP,-.66,-.0,0,J); bolts([-.11,.11].flatMap(y=>[-.24,0,.24].map(z=>[-.83,y,z])),'x',STEEL,J,.015);
    SIDES.forEach(s=>{ extrude([[-.36,-.14],[.10,-.20],[1.25,-.22],[1.70,-.05],[1.45,.10],[.45,.20],[-.30,.17]],.016,P1,s*.287,J,0);
      fuse([2.0,2.5,3.0].map(x=>at(bx(.035,+(.41-(x-2.0)*.03).toFixed(3),.016),x,0,s*.286)),P1,J); bolts(row(.0,1.15,7,x=>[x,-.15,s*.30]),'z',STEEL,J,.014);
      // lift rams along both flanks
      rod([-.02,-.42,s*.40],[1.10,-.16,s*.40],.066,PS,J,16); rod([1.10,-.16,s*.40],[1.58,-.05,s*.40],.038,CHR2,J,12); put(cy(.07,.07,.13,16),STEEL,1.60,-.045,s*.35,J,HP); put(cy(.07,.07,.12,16),STEEL,-.02,-.42,s*.40,J,HP); add(bx(.16,.14,.12,.008),P1,-.02,-.44,s*.40,J); });
    [.11,.05,-.01].forEach((y,i)=>cable([[.12,y-.04,.31],[.8,y,.305],[2.1,y-.02,.30],[3.45,y-.03,.30]],.013,RUB,J,18)); fuse([1.05,1.75,2.65,3.3].map(x=>at(bx(.04,.18,.035),x,.03,.295)),STEEL,J);
    // telescoping sections
    add(bx(.12,.47,.64,.012),P1,3.53,0,0,J); bolts([-.18,.18].flatMap(y=>[-.26,0,.26].map(z=>[3.594,y,z])),'x',STEEL,J,.015); add(bx(.78,.33,.44,.012),PS,3.94,0,0,J); add(bx(.10,.38,.50,.010),P1,4.30,0,0,J); add(bx(.46,.27,.36,.012),PS,4.56,0,0,J); add(bx(.70,.012,.06),STEEL,3.92,.17,0,J);
    // head: cheeks, sheaves, hook block hanging
    SIDES.forEach(s=>extrude([[4.62,-.17],[4.96,-.36],[5.22,-.30],[5.30,-.06],[5.14,.19],[4.62,.15]],.034,G,s*.215,J,0)); [-.11,0,.11].forEach(z=>{ put(cy(.18,.18,.044,24),STEEL,5.03,-.08,z,J,HP); put(tor(.17,.016,6,24),DARK,5.03,-.08,z,J); }); put(cy(.04,.04,.49,12),STEEL,5.03,-.08,0,J,HP); put(cy(.09,.09,.38,16),STEEL,4.74,.13,0,J,HP);
    { const h=group(CX+5.19*Math.cos(.022),1.94,CZ); [-.10,.10].forEach(z=>SIDES.forEach(k=>rod([k*.085,.10,z],[k*.085-.03,.90,z],.011,ROPE,h,6))); SIDES.forEach(s=>add(bx(.36,.25,.028,.004),P1,0,.02,s*.12,h)); put(cy(.135,.135,.19,20),STEEL,0,.03,0,h,HP); put(cy(.035,.035,.30,10),STEEL,0,.03,0,h,HP); rod([0,-.08,0],[0,-.21,0],.040,STEEL,h,10); put(tor(.092,.032,8,18,PI*1.5),STEEL,0,-.29,0,h,0,0,-PI*.9); }
    // rope drum on the heel
    { const d=group(.42,.43,0,J); put(cy(.14,.14,.34,20),ROPE,0,0,0,d,HP); fuse([-.14,-.10,-.06,-.02,.02,.06,.10,.14].map(z=>at(tor(.143,.010,5,20),0,0,z)),ROPE,d); SIDES.forEach(s=>{ put(cy(.20,.20,.02,24),STEEL,0,0,s*.18,d,HP); extrude([[-.20,-.20],[.20,-.20],[.08,.05],[-.08,.05]],.022,G,s*.21,d,0); }); put(cy(.085,.085,.14,14),DARK,0,0,.28,d,HP); rod([.02,.135,0],[4.32,-.17,0],.010,ROPE,d,6); }
    // rest at the front edge of the roof
    { const x=.40; SIDES.forEach(s=>add(bx(.10,.20,.09,.01),P1,x,YT+.08,CZ+s*.26)); add(bx(.14,.06,.72,.01),P1,x,YT+.18,CZ); add(bx(.13,.05,.52),RUB,x,YT+.215,CZ); SIDES.forEach(s=>add(bx(.07,.52,.012),CANV,x,YT+.44,CZ+s*.292)); add(bx(.07,.012,.59),CANV,x,YT+.70,CZ); }
  }

  // =====================================================================
  // WORK DECK: big main winch in a frame, rope to the tail fairlead, lockers, tow bars, spare wheels
  // =====================================================================
  function workDeck(){
    // winch
    { const g=group(-1.98,DECK,-.42); add(bx(.86,.05,1.06,.01),P1,0,.02,0,g); put(cy(.27,.27,.62,28),ROPE,0,.36,0,g,HP); fuse(row(-.28,.28,15,z=>at(tor(.272,.018,6,26),0,.36,z)),ROPE,g); SIDES.forEach(s=>{ put(cy(.36,.36,.03,30),STEEL,0,.38,s*.33,g,HP); extrude([[-.36,.04],[.36,.04],[.30,.30],[.13,.56],[-.13,.56],[-.30,.30]],.04,G,s*.40,g,.006); put(cy(.10,.10,.05,18),STEEL,0,.36,s*.43,g,HP); bolts(Array.from({length:6},(_,i)=>[Math.cos(i*PI/3)*.17,.36+Math.sin(i*PI/3)*.17,s*.424]),'z',STEEL,g,.014); }); put(cy(.13,.13,.18,20),DARK,0,.36,-.52,g,HP); put(cy(.085,.085,.10,16),P1,0,.36,-.62,g,HP); [-.30,.30].forEach(x=>rod([x,.30,-.38],[x,.30,.38],.024,STEEL,g,10)); }
    // fairlead with rollers at the tail, rope down to a shackle
    { const g=group(-3.12,DECK,-.42); add(bx(.26,.34,.66,.012),G,0,.16,0,g); add(bx(.012,.18,.42),GAP,-.135,.18,0,g); [-.19,.19].forEach(z=>put(cy(.036,.036,.26,14),STEEL,-.16,.18,z,g)); [.07,.29].forEach(y=>put(cy(.030,.030,.42,14),STEEL,-.17,y,0,g,HP)); SIDES.forEach(s=>add(bx(.10,.30,.022),P1,-.16,.18,s*.24,g)); add(bx(.30,.02,.70),P1,0,.335,0,g); }
    rod([-2.0,DECK+.62,-.40],[-3.0,DECK+.19,-.42],.020,ROPE,undefined,8); cable([[-3.28,DECK+.19,-.42],[-3.38,DECK+.15,-.41],[-3.62,DECK+.09,-.36],[-3.70,1.42,-.30],[-3.70,1.14,-.28]],.020,ROPE,undefined,24); put(tor(.065,.022,8,16),STEEL,-3.70,1.08,-.28,undefined,0,HP);
    // left lockers with the tow bars strapped on their lids
    [-1.60,-2.32,-3.0].forEach((x,i)=>bin(x,DECK-.002,-1.36,i<2?.68:.58,.32,.46,-1,i%2?GP:G));
    [-1.48,-1.28].forEach(z=>{ rod([-3.05,DECK+.385,z],[-1.35,DECK+.385,z],.042,P1,undefined,14); [-3.14,-1.26].forEach(x=>put(tor(.056,.022,8,14),STEEL,x,DECK+.385,z,undefined,HP)); }); [-2.85,-2.2,-1.55].forEach(x=>add(bx(.05,.13,.34,.006),STEEL,x,DECK+.375,-1.38));
    // two spare road wheels lying flat, rope coil, jacks, toolbox behind the crane
    { const x=-2.86, z=1.10; [.09,.28].forEach(y=>{ put(lathe([[.13,-.07],[.33,-.09],[.392,-.08],[.395,.0],[.392,.08],[.33,.09],[.30,.03],[.15,.05],[.13,.08]],26),RUB,x,DECK+y,z); put(cy(.31,.31,.13,24),W,x,DECK+y,z); bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*.17,DECK+y+.07,z+Math.sin(i*PI/5)*.17]),'y',STEEL); put(cy(.09,.10,.06,16),STEEL,x,DECK+y+.08,z); }); put(cy(.03,.03,.46,10),STEEL,x,DECK+.22,z); add(bx(.10,.02,.70,.004),STEEL,x,DECK+.42,z); }
    add(bx(.54,.26,.40,.02),GP,-2.62,DECK+.12,.36); add(bx(.56,.028,.42,.008),P1,-2.62,DECK+.255,.36); fuse([-.16,.16].map(k=>at(bx(.034,.08,.016),-2.62+k,DECK+.21,.568)),STEEL); grab([-2.70,DECK+.27,.36],[-2.54,DECK+.27,.36],[0,.035,0],STEEL);
    fuse([0,1,2].map(i=>at(tor(.20-i*.018,.022,6,26),-3.06,DECK+.03+i*.036,.38,HP)),ROPE);
    // rail along both edges and the tail
    { const y=DECK, L=[]; [.22,.42].forEach(h=>{ L.push(rodAt(V(-1.45,y+h,1.60),V(-3.22,y+h,1.60),.013,8),rodAt(V(-3.22,y+h,1.60),V(-3.22,y+h,.05),.013,8)); }); row(-1.45,-3.22,5,x=>L.push(rodAt(V(x,y-.01,1.60),V(x,y+.43,1.60),.012,8))); [.05,.55,1.08].forEach(z=>L.push(rodAt(V(-3.22,y-.01,z),V(-3.22,y+.43,z),.012,8))); fuse(L,P1); }
    // A-shaped tow bar hung on the tail plate
    { const x=-3.73, a=V(x,.98,0); [-.44,.44].forEach(z=>{ const b=V(x+.0,1.80,z*1.35); fuse([rodAt(a,b,.036,12)],P1); put(tor(.052,.020,8,14),STEEL,b.x,b.y+.03,b.z,undefined,0,HP); beam([XR-.0,1.72,z*1.28],[x+.02,1.72,z*1.28],.05,.07,P1); }); rod([x,1.42,-.32],[x,1.42,.32],.024,P1); put(tor(.07,.026,8,16),STEEL,x,.93,0,undefined,0,HP); }
  }
  runningGear(GEAR); hullShell(); glacis(); engineCover(); skirts(); rearPlate();
  crewBox(XB,XB1,YT,[[.012,.34],[.34,.665],[.665,.985]]); roof(); dozer(); crane(); workDeck();
  // sponson lockers beside the work deck
  SIDES.forEach(sd=>[-1.62,-2.62].forEach((x,i)=>{ const l=.94; add(bx(l,.25,.026,.006),GP,x,1.545,sd*(HW+.008)); fuse([-.32,.32].map(k=>at(bx(.034,.07,.016),x+k*l,1.61,sd*(HW+.026))),STEEL); bolts([-l/2+.06,l/2-.06].flatMap(k=>[1.46,1.63].map(y=>[x+k,y,sd*(HW+.022)])),'z',STEEL,undefined,.012); }));

}});
