// Merkava Mk 5 Barak with an invented heavy kit: double-depth side modules, thick turret cheeks, slat armour, optics mast, four Trophy radars.
// Axes: +X front, +Y up, +Z right. Units = metres. Helpers and Merkava hull shared with 06-il-merkava4.js.
registerVehicle({ id:'il-barak', nation:'Israel', name:'Merkava Barak', role:'Heavy tank, 120 mm gun, add-on modular armour', build(K){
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



  // flat deck beside and behind the turret: fuel and ammunition covers, anti-slip patches, lifting eyes, tools
  function rearDeck(){
    [[.62,-1.18],[.30,1.36]].forEach(([x,z])=>{ put(cy(.10,.11,.03,20),P1,x,DECK+.012,z); put(cy(.075,.075,.05,18),GP,x,DECK+.022,z); add(bx(.13,.02,.03),STEEL,x,DECK+.052,z); }); bolts(row(-1.45,1.45,14,z=>[GX-.05,DECK+.004,z]),'y',STEEL,undefined,.012);
    [[.72,.95],[.72,-.60]].forEach(([x,z])=>add(bx(.34,.010,.50),SLIP,x,DECK+.004,z));
    SIDES.forEach(sd=>{ panel(-2.86,DECK-.002,sd*1.16,.62,.78,GP); [-2.1,-1.15,-.2].forEach(x=>add(bx(.80,.010,.34),SLIP,x,DECK+.004,sd*1.46)); put(cy(.085,.09,.035,18),P1,-2.36,DECK+.012,sd*1.44); put(tor(.045,.014,6,14),STEEL,XR+.12,DECK+.032,sd*1.52,undefined,0,HP); put(tor(.045,.014,6,14),STEEL,.62,DECK+.032,sd*1.52,undefined,0,HP); });
    panel(-2.86,DECK-.002,0,.62,1.24,GP); [-.35,.35].forEach(z=>grab([-2.92,DECK+.02,z],[-2.78,DECK+.02,z],[0,.035,0],STEEL)); bolts(row(-1.5,1.5,16,z=>[XR+.05,DECK+.004,z]),'y',STEEL,undefined,.012);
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
  // ADD-ON KIT, hull: double-depth side modules in two rows, nose blocks, slat cages round the tail
  // =====================================================================
  function heavySkirts(){
    const n=7, x1=3.80, x0=XR-.02, l=(x1-x0)/n, ZO=SZ+.15, TH=.19;
    SIDES.forEach(sd=>{ for(let i=0;i<n;i++){ const a=x1-l*(i+1)+.007, b=x1-l*i-.007, top=x=>Math.min(1.24,glY(x)-.10), lo=i?.56:.62, m=(a+b)/2;
        // inner skirt plate
        const p=i?[[a,lo+.05],[a+.05,lo],[b-.05,lo],[b,lo+.05],[b,top(b)],[a,top(a)]]:[[a,.56],[b-.42,.56],[b,.86],[b,top(b)-.05],[b-.08,top(b-.08)],[a,top(a)]];
        extrude(p,.15,G,sd*(SZ+.075),undefined,.016); if(i) add(bx(l-.05,.06,.018),RUB,m,.545,sd*(SZ+.03));
        // outer block: deep box with bevelled rim, face plate, lifting eyes, bolts
        const k=.055, q=i?[[a+k,.66+k],[b-k,.66+k],[b-k,top(b)-k+.02],[a+k,top(a)-k+.02]]:[[a+k,.66+k],[b-.42,.66+k],[b-.10,.92],[b-.10,top(b)-k-.02],[a+k,top(a)-k+.02]];
        extrude(q,TH,G,sd*(ZO+TH/2),undefined,.038); const e=sd*(ZO+TH), yt=top(m);
        const f=i?[[a+.13,.78],[b-.13,.78],[b-.13,top(b)-.12],[a+.13,top(a)-.12]]:[[a+.13,.78],[b-.44,.78],[b-.19,.96],[b-.19,top(b)-.15],[a+.13,top(a)-.12]]; extrude(f,.024,GP,e+sd*.006,undefined,.005);
        bolts([[a+.09,.74],[a+.09,top(a)-.08],[b-(i?.09:.44),.74],[b-(i?.09:.15),top(b)-.09],[m,.735],[m,yt-.075]].map(([u,v])=>[u,v,e+sd*.004]),'z',STEEL,undefined,.018);
        if(i) grab([m-.09,.98,e+sd*.016],[m+.09,.98,e+sd*.016],[0,0,sd*.035],STEEL); fuse([-.3,.3].map(w=>at(bx(.09,.035,.24),m+w*l,top(m+w*l)+.012,sd*(ZO+.02))),STEEL); }
      // upper row over the sponsons; the right front one leaves the exhaust outlet free
      const U=6, L=.74, X1=1.17; for(let i=0;i<U;i++){ const m=X1-L*(i+.5), z=sd*(HW+.155), e=sd*(HW+.31), k=.05; extrude([[m-L/2+k+.006,1.29+k],[m+L/2-k-.006,1.29+k],[m+L/2-k-.006,1.70-k],[m-L/2+k+.006,1.70-k]],.31,G,z,undefined,.036);
        add(bx(L-.20,.24,.024,.005),GP,m,1.495,e+sd*.006); bolts([-.31,.31].flatMap(a=>[1.365,1.625].map(y=>[m+a,y,e+sd*.004])),'z',STEEL,undefined,.017); if(i%2) grab([m-.09,1.50,e+sd*.016],[m+.09,1.50,e+sd*.016],[0,0,sd*.035],STEEL); else fuse([-.14,.14].map(a=>at(bx(.034,.08,.018),m+a,1.565,e+sd*.022)),STEEL); [-.22,.22].forEach(a=>put(tor(.036,.012,6,14),STEEL,m+a,1.715,z+sd*.04,undefined,0,HP*.0)); }
      // slim team stripe on a rail between the rows
      add(bx(U*L-.05,.044,.02),P1,X1-U*L/2,1.262,sd*(ZO+.10)); add(bx(U*L-.07,.040,.012),TEAM,X1-U*L/2,1.262,sd*(ZO+.114)); });
  }
  // extra blocks on the left glacis and along the lower nose
  function noseBlocks(){
    [[2.22,2.71],[2.78,3.27]].forEach(([a,b])=>[[-1.50,-.88],[-.80,-.24]].forEach(([p,q])=>{ const l=onGl(b)-onGl(a), x=onGl((a+b)/2), z=(p+q)/2; add(bx(l-.06,.13,q-p-.07,.03),G,x,.085,z,GLc); add(bx(l-.18,.02,q-p-.19,.005),GP,x,.155,z,GLc); bolts([-l/2+.065,l/2-.065].flatMap(u=>[p+.075,q-.075].map(w=>[x+u,.150,w])),'y',STEEL,GLc,.016); [-.12,.12].forEach(w=>put(tor(.034,.011,6,14),STEEL,x,.18,z+w,GLc,0,HP)); }));
    [-1.0,-.60,-.20].forEach(z=>{ add(bx(.24,.10,.36,.025),G,onGl(3.50),.075,z,GLc); bolts([-.07,.07].flatMap(u=>[-.12,.12].map(w=>[onGl(3.50)+u,.126,z+w])),'y',STEEL,GLc,.014); });
    { const g=group(3.46,.72,0); g.rotation.z=-Math.PI/2+Math.atan2(.38,.84); [-.46,.46].forEach(z=>{ put(bx(.10,.70,.60,.025),G,.09,0,z,g); bolts([-.27,0,.27].flatMap(y=>[-.23,.23].map(w=>[.142,y,z+w])),'x',STEEL,g,.015); }); }
  }
  // slat screen along a path of plan points: flat bars, uprights, stand-off struts back to points p-in
  function slats(path,y0,y1,n,par,back){ const B=[], U=[], C=[]; for(let i=0;i<path.length-1;i++){ const a=path[i], b=path[i+1], l=Math.hypot(b[0]-a[0],b[1]-a[1]), t=-Math.atan2(b[1]-a[1],b[0]-a[0]), k=Math.max(1,Math.round(l/.55));
      row(y0,y1,n,y=>B.push(at(bx(+l.toFixed(3),.040,.012),(a[0]+b[0])/2,y,(a[1]+b[1])/2,0,t,0))); for(let j=0;j<=k;j++){ const x=a[0]+(b[0]-a[0])*j/k, z=a[1]+(b[1]-a[1])*j/k; U.push(at(bx(.028,y1-y0+.05,.030),x,(y0+y1)/2,z,0,t,0)); } }
    back.forEach(([p,q])=>[y0+.04,y1-.04].forEach(y=>C.push(rodAt(V(p[0],y,p[1]),V(q[0],y,q[1]),.014,8)))); fuse(B,P1,par); fuse(U,P2,par); fuse(C,STEEL,par); }
  function tailCage(){ SIDES.forEach(s=>{ const xb=XR-.62, zo=s*1.93; slats([[XR+.16,zo],[xb+.10,zo],[xb,zo-s*.10],[xb,s*.62]],.74,1.66,10,undefined,[[[xb,s*1.62],[XR-.30,s*1.40]],[[xb,s*.80],[XR-.30,s*.82]],[[XR-.12,zo],[XR+.05,s*1.60]]]); }); }

  runningGear(GEAR); hullShell(); glacis(); engineCover(); heavySkirts(); noseBlocks(); rearDeck(); rearPlate(); tailCage();
  // =====================================================================
  // TURRET: broad arrowhead, knife edge low on the sides, plates sloping far back to a flat roof
  // =====================================================================
  // half outline of the knife edge from the slot at the front to the tail, and how far each face leans in by roof level
  const TX=-.64, YK=.30, RF=.96, SLOT=.36, EDGE=[[2.14,SLOT],[.52,1.43],[-.58,1.66],[-2.08,1.32]], LEANS=[.95,.56,.36];
  // lines moved inwards by d: new corner points of the half outline
  function inset(e,d){ const L=d.map((k,i)=>{ const [a,b]=[e[i],e[i+1]], l=Math.hypot(b[0]-a[0],b[1]-a[1]), nx=(b[1]-a[1])/l, nz=-(b[0]-a[0])/l; return [nx,nz,a[0]*nx+a[1]*nz-k]; });
    const X=(p,q)=>{ const D=p[0]*q[1]-p[1]*q[0]; return [(p[2]*q[1]-p[1]*q[2])/D,(p[0]*q[2]-p[2]*q[0])/D]; }, z0=e[0][1], xn=e[e.length-1][0], a=L[0], c=L[L.length-1]; return [[(a[2]-a[1]*z0)/a[0],z0],X(L[0],L[1]),X(L[1],L[2]),[xn,(c[2]-c[0]*xn)/c[1]]]; }
  const T=group(TX,DECK,0); T.userData.part='T';
  const ROOF=inset(EDGE,LEANS), UND=inset(EDGE,[.16,.14,.12]);


  // Trophy launcher: armoured housing with the turning head on top, blast plate behind it
  function trophy(F,sd){
    const g=group(-.99,YK+.02,sd*1.60,T); g.rotation.y=sd*.235;
    slab([[-.42,-sd*.12],[.44,-sd*.12],[.40,sd*.23],[-.40,sd*.23]],[[-.40,-sd*.22],[.40,-sd*.22],[.33,sd*.13],[-.33,sd*.13]],.03,.40,G,g); add(bx(.86,.03,.40,.006),P1,0,.03,sd*.045,g);
    add(bx(.62,.012,.30),P1,0,.405,-sd*.04,g); put(cy(.135,.15,.06,22),STEEL,0,.43,-sd*.03,g);
    const h=group(0,.395,-sd*.03,g); h.rotation.y=-sd*.18; SIDES.forEach(k=>add(bx(.30,.26,.028,.006),P1,0,.13,k*.185,h)); add(bx(.40,.17,.33,.018),G,.03,.16,0,h); add(bx(.012,.125,.27),GAP,.232,.165,0,h); fuse([-.09,-.03,.03,.09].map(k=>at(bx(.02,.125,.012),.235,.165,k)).concat([at(bx(.02,.012,.27),.235,.165,0)]),P1,h); add(bx(.26,.02,.24,.005),P1,.0,.252,0,h); fuse([-1,1].map(k=>at(cy(.045,.045,.02,14),0,.16,k*.203,HP)),STEEL,h);
    bolts([[-.30,.14],[0,.14],[.30,.14]].map(([a,b])=>[a,b,sd*.195]),'z',STEEL,g,.015); bolts([[-.27,.31],[.27,.31]].map(([a,b])=>[a,b,sd*.165]),'z',STEEL,g,.015);
  }
  // flat radar panel in a bolted frame, standing on a wedge so that it looks level
  function radar(F,u,v,sd,rear){ const p=F.pt(u,v,.20), a=Math.atan2(F.N.z,F.N.x)*1, g=group(p.x,p.y+.06,p.z,T); g.scale.setScalar(1.22); g.rotation.y=-a-(rear?-sd*.45:sd*.05);
    add(bx(.20,.34,.42,.014),G,-.03,.02,0,g); add(bx(.03,.40,.46,.008),P1,.075,.03,0,g); add(bx(.014,.32,.38),M(0x4f4c3d,{roughness:.6}),.094,.03,0,g); fuse([-.08,0,.08].map(y=>at(bx(.004,.008,.36),.102,.03+y,0)),GAP,g); bolts([-.17,.17].flatMap(y=>[-.205,0,.205].map(z=>[.092,.03+y*1.07,z])),'x',STEEL,g,.010); put(bx(.16,.016,.47),P1,.02,.238,0,g,0,0,-.06); }

  function turretGun(){
    // gun: wedge-shaped armoured mantlet riding in the slot, thick thermal sleeve with a bore evacuator, 12.7 mm gun on top
    const GN=group(.80,.47,0,T); GN.userData.part='GN'; add(bx(.7,.52,.66),GAP,-.12,0,0,GN);
    extrude([[-.35,-.30],[1.22,-.30],[1.46,-.12],[1.42,.13],[.55,.43],[-.35,.47]],.66,G,0,GN,.018);
    { const t=Math.atan2(.30,.87), g=group(.98,.285,0,GN); g.rotation.z=-t; add(bx(.80,.024,.58,.006),GP,-.01,.012,0,g); bolts([-.34,0,.32].flatMap(x=>[-.23,.23].map(z=>[x,.028,z])),'y',STEEL,g,.015); }
    add(bx(.03,.20,.40,.006),P1,1.445,0,0,GN); bolts([-.07,.07].flatMap(y=>[-.17,.17].map(z=>[1.462,y,z])),'x',STEEL,GN,.014); put(cy(.026,.026,.12,10),STEEL,1.46,.03,.245,GN,0,0,HP); put(cy(.034,.034,.03,12),GAP,1.45,.03,.245,GN,0,0,HP);
    const tube=tubeIn(GN), x1=5.28; tube(1.40,1.66,.185,.165,PS); tube(1.64,1.72,.172,.172,STEEL);
    tube(1.72,2.62,.130,.128,PS); tube(2.62,2.72,.128,.156,PS); tube(2.72,3.44,.158,.158,PS); tube(3.44,3.54,.156,.126,PS); tube(3.54,4.40,.124,.120,PS); tube(4.40,x1-.24,.118,.112,PS);
    tube(x1-.24,x1,.088,.088,STEEL); tube(x1-.05,x1+.002,.097,.097,STEEL); tube(x1-.02,x1+.004,.06,.06,GAP,16);
    [[2.18,.130],[2.70,.158],[3.08,.158],[3.46,.158],[3.98,.123],[4.42,.120],[x1-.26,.114]].forEach(([x,r])=>{ tube(x-.016,x+.016,r+.004,r+.004,P1); add(bx(.035,.03,.03),STEEL,x,r+.010,0,GN); });
    add(bx(.13,.055,.08,.01),P1,x1-.13,.112,0,GN); add(bx(.012,.035,.05),GLASS,x1-.197,.115,0,GN);
    // coaxial 12.7 mm gun on its cradle over the mantlet
    { const m=group(.72,.60,.0,GN); fuse([at(bx(.10,.16,.05),-.18,-.12,-.07),at(bx(.10,.16,.05),-.18,-.12,.07),at(bx(.10,.16,.05),.16,-.12,-.07),at(bx(.10,.16,.05),.16,-.12,.07),at(bx(.52,.03,.20),0,-.09,0)],STEEL,m); m2hb(m,P1,1,false,true); add(bx(.16,.10,.14,.008),STEEL,-.42,0,0,m); }
  }

  function turretRoof(){
    // gunner's sight on the right front: stepped armoured housing sunk into the wedge, doors open
    { const g=group(.36,RF-.16,.70,T); add(bx(.78,.62,.54,.02),G,0,.14,0,g); add(bx(.012,.27,.46),GAP,.392,.29,0,g); add(bx(.014,.19,.20),GLASS,.398,.28,-.10,g); add(bx(.014,.12,.13),GLASS,.398,.27,.13,g); add(bx(.84,.026,.64,.006),P1,.03,.462,0,g); SIDES.forEach(s=>put(bx(.22,.29,.018),P1,.49,.27,s*.29,g,0,-s*.25)); bolts(row(-.30,.34,6,x=>[x,.480,-.26]).concat(row(-.30,.34,6,x=>[x,.480,.26])),'y',STEEL,g,.012); grab([-.12,.475,0],[.08,.475,0],[0,.03,0],STEEL,g); }
    // commander: single large hatch on the right, ring of vision blocks, 7.62 mm gun on a pintle
    { const C=group(-.62,RF,.52,T); put(cy(.44,.48,.09,32),G,0,.04,0,C); hatch(0,.08,0,.33,GP,C,PI); for(let i=0;i<8;i++){ const a=-1.92+i*.55; scope(Math.cos(a)*.45,.05,Math.sin(a)*.45,a,P1,C,.17); }
      const g=group(.34,.30,.34,C); g.rotation.y=-.10; rod([0,-.27,0],[0,.0,0],.022,STEEL,g,10); add(bx(.44,.09,.07,.008),STEEL,.02,.03,0,g); add(bx(.20,.03,.06),STEEL,-.02,.088,0,g); put(cy(.012,.014,.52,10),STEEL,.48,.045,0,g,0,0,-HP); put(cy(.019,.019,.09,10),DARK,.76,.045,0,g,0,0,HP); put(bx(.26,.10,.035,.006),DARK,-.32,.015,0,g,0,0,.08); add(bx(.18,.15,.12,.008),P1,.03,.0,.12,g); add(bx(.012,.04,.012),STEEL,.70,.075,0,g); }
    // commander's panoramic sight: drum on a ring with a hooded window
    { const S=group(-.02,RF,.02,T); put(cy(.22,.25,.07,26),P1,0,.03,0,S); put(cy(.18,.19,.12,24),PS,0,.12,0,S); put(cy(.195,.195,.03,24),STEEL,0,.19,0,S); add(bx(.33,.28,.34,.04),G,0,.345,0,S); add(bx(.012,.15,.16),GLASS,.170,.36,-.06,S); add(bx(.012,.08,.08),GLASS,.170,.355,.10,S); add(bx(.37,.016,.38,.004),P1,.01,.492,0,S); fuse([-1,1].map(s=>at(cy(.05,.05,.02,12),0,.345,s*.178,HP)),STEEL,S); }
    // top armour on the left, panels, mortar port, anti-slip patches
    add(bx(1.02,.05,.60,.012),G,-.40,RF+.022,-.72,T); add(bx(.96,.012,.54),SLIP,-.40,RF+.050,-.72,T); bolts([-.46,-.15,.16,.46].flatMap(x=>[-.27,.27].map(z=>[-.40+x,RF+.056,-.72+z])),'y',STEEL,T,.014); [-.25,.25].forEach(k=>grab([-.40+k-.06,RF+.05,-.72],[-.40+k+.06,RF+.05,-.72],[0,.035,0],STEEL,T));
    put(cy(.085,.095,.05,20),P1,.26,RF+.02,-.52,T); put(cy(.06,.06,.03,16),GAP,.26,RF+.045,-.52,T); put(bx(.12,.02,.10,.004),STEEL,.18,RF+.05,-.52,T,0,0,.5);
    panel(-1.56,RF-.004,-.52,.80,.72,GP,T); panel(-1.56,RF-.004,.42,.80,.66,GP,T); [-.52,.42].forEach(z=>add(bx(.50,.010,.36),SLIP,-1.62,RF+.020,z,T));
    cloth(.46,.62,TEAM,-1.60,RF+.038,-.52,T,0,.003);
    fuse([at(bx(2.5,.010,.012),-.80,RF+.002,SLOT),at(bx(2.5,.010,.012),-.80,RF+.002,-SLOT)],P1,T); bolts(row(-.86,.86,11,z=>[-2.0,RF+.004,z]),'y',STEEL,T,.012);
    // aerials, met mast, satellite dome, cable runs
    whip(-1.98,RF-.02,-.86,2.0,T); whip(-1.98,RF-.02,.86,1.5,T); put(cy(.022,.03,.05,12),DARK,-1.30,RF+.02,0,T); put(cy(.011,.011,.40,8),STEEL,-1.30,RF+.23,0,T); put(cy(.028,.028,.07,12),DARK,-1.30,RF+.45,0,T); put(lathe([[.10,0],[.10,.04],[.07,.07],[0,.08]],18),PS,-1.16,RF+.0,-.18,T);
    cable([[-1.30,RF+.012,-.02],[-1.5,RF+.016,-.10],[-1.9,RF+.022,-.12],[-1.98,RF+.012,-.80]],.009,RUB,T,16);
    // smoke dischargers in an armoured tray on each cheek
    SIDES.forEach(sd=>{ const g=group(.14,.47,sd*1.60,T); g.rotation.y=-sd*.95; add(bx(.34,.04,.56,.006),P1,-.02,-.04,0,g); add(bx(.03,.27,.56,.006),P1,-.17,.08,0,g); [-.27,.27].forEach(k=>extrude([[-.18,-.05],[.15,-.05],[.13,.05],[.0,.22],[-.18,.22]],.02,G,k,g,.004)); smoke(-.02,.03,0,0,6,2,P1,g,.034); });
  }

  // stowage basket round the tail with the ball-and-chain curtain hanging under it
  function turretBasket(){
    const X0=-2.06, X1=-2.90, Y0=.34, Y1=.86, Z0=1.30, Z1=1.14, r=.014, c=[[X0,-Z0],[X1,-Z1],[X1,Z1],[X0,Z0]], L=[];
    [Y0,.60,Y1].forEach(y=>{ for(let i=0;i<3;i++) L.push(rodAt(V(c[i][0],y,c[i][1]),V(c[i+1][0],y,c[i+1][1]),r,8)); }); for(let i=0;i<=8;i++){ const z=-Z1+i*Z1/4; L.push(rodAt(V(X1,Y0,z),V(X1,Y1,z),r*.85,8)); } SIDES.forEach(s=>[.33,.66].forEach(t=>L.push(rodAt(V(X0+(X1-X0)*t,Y0,s*(Z0+(Z1-Z0)*t)),V(X0+(X1-X0)*t,Y1,s*(Z0+(Z1-Z0)*t)),r*.85,8)))); fuse(L,P1,T);
    fuse(row(X0-.02,X1+.04,7,x=>at(bx(.05,.014,2.30),x,Y0,0)).concat([-1,-.5,0,.5,1].map(z=>at(bx(.84,.014,.04),(X0+X1)/2,Y0-.006,z*1.08))),P1,T);
    fuse(row(.40,.82,6,y=>at(bx(.006,.012,2.26),X1+.006,y,0)).concat(row(-1.10,1.10,24,z=>at(bx(.006,.50,.010),X1+.006,.60,z))),P1,T);                      // wire mesh
    bag(-2.46,Y0+.01,-.80,.66,.40,.52,CANV,T,.05,2); bag(-2.48,Y0+.01,-.24,.62,.34,.44,CANV2,T,-.06,2); bag(-2.42,Y0+.01,.82,.60,.42,.50,CANV2,T,.08,2); roll(-2.32,.81,-.52,1.05,.085,CANV,T); can(-2.36,Y0+.01,.22,P1,T,0); can(-2.36,Y0+.01,.40,P1,T,0); bag(-2.66,Y0+.36,.80,.30,.17,.44,CANV,T,.3,2);
    // chains: three fused curtains, balls at two heights
    const path=[[-1.34,-1.44],[X0,-Z0-.0],[X1,-Z1],[X1,Z1],[X0,Z0],[-1.34,1.44]], S=[]; for(let i=0;i<5;i++){ const [a,b]=[path[i],path[i+1]], l=Math.hypot(b[0]-a[0],b[1]-a[1]), n=Math.round(l/.072); for(let k=0;k<n;k++) S.push([a[0]+(b[0]-a[0])*(k+.5)/n,a[1]+(b[1]-a[1])*(k+.5)/n]); }
    const ball=new THREE.SphereGeometry(.021,8,6), nS=S.length; for(let q=0;q<5;q++){ const seg=S.slice(Math.floor(nS*q/5),Math.floor(nS*(q+1)/5)); fuse(seg.flatMap(([x,z],i)=>{ const d=.02*Math.sin(i*2.3), y=.085+.035*(i%2); return [at(cy(.0055,.0055,Y0-y,5),x,(Y0+y)/2,z,d,0,d*.6),at(ball,x+d*-.08,y,z)]; }),STEEL,T); }
    for(let i=0;i<5;i++) beam([path[i][0],Y0-.01,path[i][1]],[path[i+1][0],Y0-.01,path[i+1][1]],.05,.02,P1,T);
  }


  // =====================================================================
  // ADD-ON KIT, turret: thick cheek blocks standing above the roof line, bigger radars, slat cage, optics mast
  // =====================================================================
  function turretBody(){
    const half=(o,sd)=>[...o,[-2.08,SLOT-.02]].map(([x,z])=>[x,z*sd]);
    put(cy(1.28,1.30,.05,44),P1,0,.025,0,T); put(cy(1.20,1.20,.10,44),GAP,0,.08,0,T);
    SIDES.forEach(sd=>{ slab(half(EDGE,sd),half(ROOF,sd),YK,RF,G,T); slab(half(UND,sd).map(([x,z])=>[Math.max(x,-1.30),z]),half(EDGE,sd).map(([x,z])=>[Math.max(x,-1.34),z]),.07,YK,G,T); });
    add(bx(2.55,RF-.12,SLOT*2+.02),G,-.80,(RF+.12)/2,0,T); add(bx(.10,.40,2.3),G,-2.05,.55,0,T); add(bx(.012,.012,SLOT*2),P1,.475,RF,0,T);
    SIDES.forEach(sd=>{ const c=[-.6,.4,0], q=(i)=>[[EDGE[i][0],YK,sd*EDGE[i][1]],[EDGE[i+1][0],YK,sd*EDGE[i+1][1]],[ROOF[i+1][0],RF,sd*ROOF[i+1][1]],[ROOF[i][0],RF,sd*ROOF[i][1]]];
      const F1=facet(q(0),c), F2=facet(q(1),c), F3=facet(q(2),c), block=(F,a,b,v0,v1,eyes)=>{ const t=tile(F,a,b,v0,v1,.20,G,T,{br:.020,bi:.085,gap:.018}); tile(F,a+.035,b-.035,v0+.12,v1-.12,.028,GP,T,{gap:.010,h:.198,nogap:true,br:.015,bi:.05}); const g=onFacet(F,t.at(0,0,.026),T); if(eyes) [-1,1].forEach(k=>put(tor(.040,.013,6,14),STEEL,k*.11,.02,0,g)); else grab([-.08,0,0],[.08,0,0],[0,.035,0],STEEL,g); return t; };
      block(F1,.015,.35,.0,1.10,1); block(F1,.35,.68,.0,1.10,1); block(F1,.68,.985,.0,1.12,0);
      block(F2,.03,.50,.0,1.16,1); block(F2,.50,.97,.0,1.16,0); block(F3,.52,.75,.02,1.16,0); block(F3,.75,.985,.02,1.16,0);
      trophy(F3,sd); radar(F1,.86,.78,sd); radar(F3,.90,.74,sd,true); });
    // roof blocks over the crew
    [[-1.02,-1.06],[-.42,-1.06]].forEach(([x,z])=>{ add(bx(.54,.11,.26,.025),G,x,RF+.05,z,T); bolts([-.19,.19].map(k=>[x+k,RF+.106,z]),'y',STEEL,T,.015); });
  }
  // second optics: telescopic mast on the left rear with a turning sight head
  function mast(){ const g=group(-1.24,RF,.06,T); put(cy(.19,.23,.09,26),P1,0,.04,0,g); bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.19,.092,Math.sin(i*PI/4)*.19]),'y',STEEL,g,.012); put(cy(.105,.115,.46,22),PS,0,.30,0,g); put(cy(.125,.125,.05,22),STEEL,0,.52,0,g); put(cy(.075,.075,.36,20),PS,0,.70,0,g); put(cy(.12,.10,.06,22),STEEL,0,.89,0,g);
    SIDES.forEach(s=>rod([-.16,.06,s*.10],[-.09,.50,s*.05],.014,STEEL,g,8)); cable([[-.20,.05,.02],[-.17,.25,.05],[-.14,.55,-.03],[-.10,.88,.02]],.011,RUB,g,18);
    const h=group(0,.92,0,g); add(bx(.36,.32,.42,.04),G,0,.16,0,h); add(bx(.012,.19,.19),GLASS,.184,.18,-.08,h); add(bx(.012,.11,.11),GLASS,.184,.20,.11,h); add(bx(.012,.06,.08),GLASS,.184,.07,.10,h); add(bx(.42,.018,.47,.004),P1,.015,.332,0,h); fuse([-1,1].map(s=>at(cy(.06,.06,.024,14),0,.16,s*.216,HP)),STEEL,h); fuse([-1,1].map(s=>at(bx(.10,.09,.05),0,.38,s*.12)),P1,h); fuse([-1,1].map(s=>at(bx(.012,.05,.035),.053,.385,s*.12)),GLASS,h); }
  function bustleCage(){ const Y0=.30, Y1=1.0; slats([[-1.90,-1.66],[-2.42,-1.60],[-3.10,-1.30],[-3.10,1.30],[-2.42,1.60],[-1.90,1.66]],Y0,Y1,8,T,[[[-3.10,-.9],[-2.90,-.9]],[[-3.10,0],[-2.90,0]],[[-3.10,.9],[-2.90,.9]],[[-2.42,-1.60],[-2.38,-1.20]],[[-2.42,1.60],[-2.38,1.20]],[[-1.95,-1.655],[-1.90,-1.40]],[[-1.95,1.655],[-1.90,1.40]]]); }

  turretBody(); turretGun(); turretRoof(); turretBasket(); mast(); bustleCage();

}});
