// Makran 8x8 carrier: rebuilt BTR-60 hull with bolted side armour and an angular unmanned turret with a 30 mm cannon.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-makran', nation:'Iran', name:'Makran', role:'Wheeled carrier (8x8) with an unmanned 30 mm turret', build(K){
  const {THREE, add, box, extrude, frustum, group, paint, M, mats} = K;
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
  const STEEL = M(0x45423b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x453d33, {roughness:.68, metalness:.3}), GAP = M(0x17140f), ROPE = M(0x4f483c, {roughness:.7}), WOOD = M(0x5c4a34, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x7d6c48, {roughness:.95}), CANV2 = paint(0x6d5d3e, {roughness:.95}), PALE = M(0xd8d0bc), SOOT = M(0x1d1a16, {roughness:.95});
  // ========== IRANIAN ARMY DESERT CAMOUFLAGE: large soft patches, sand 61%, red-brown 29%, olive 10%, sprayed edges. Copy the CAMO line, G / GS and drape() for every land vehicle; drape() goes last ==========
  const CAMO = (o={}, SAND='#b89c69', BROWN='#69482f', OLIVE='#666440', cover=[.29,.10], seed=5) => { const m = K.camo([SAND], Object.assign({scale:.8, seed, color:new THREE.Color(1,1,1)}, o)), cv = m.map.image, n = cv.width, c2 = cv.getContext('2d'), im = c2.getImageData(0,0,n,n), C = [SAND,BROWN,OLIVE].map(h => K.lin(h).convertLinearToSRGB()); let s = seed*7919; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const field = () => { const w = []; for(let i=0;i<=4;i++) for(let j=-5;j<=5;j++){ const q = Math.hypot(i*1.35,j); if((i||j>0) && q>1.3 && q<4.4) w.push([i,j,(.4+r())*(q<3.3?1:.45),r()*6.283]); if(i>2&&Math.abs(j)>3) w.push([i*2,j*2,.16*r(),r()*6.283]); } const t = Float32Array.from({length:n}, (_,k) => Math.sin(k/n*Math.PI*2)), f = new Float32Array(n*n); w.forEach(([i,j,a,p]) => { const o = Math.round(p/6.283*n), e = n-1; for(let y=0,q=0;y<n;y++) for(let x=0;x<n;x++) f[q++] += a*t[(i*x+j*y+o)&e]; }); return f; };
    const mask = (f,k) => { const e = Float32Array.from(f).sort(), t = e[Math.floor(n*n*(1-k))], d = (e[Math.floor(n*n*.9)]-e[Math.floor(n*n*.1)])*.012; return f.map(v => Math.min(1,Math.max(0,(v-t)/d+.5))); }, A = mask(field(),cover[0]), B = mask(field(),cover[1]*1.35);
    const px = im.data, [c0,c1,c3] = C.map(c => [c.r*255,c.g*255,c.b*255]); for(let i=0;i<n*n;i++){ const v = .95+r()*.05, a = A[i], b = B[i]*(1-a); for(let j=0;j<3;j++) px[i*4+j] = v*(c0[j]*(1-a-b)+c1[j]*a+c3[j]*b); } c2.putImageData(im,0,0); return m; };
  const G = CAMO(), GS = CAMO({flatShading:false});                                             // flat plates / rounded shapes
  const P = paint(0xa88d5f), PS = paint(0xa88d5f, {flatShading:false}), P2 = paint(0x77604a), W = paint(0x8f7850);   // plain sand fittings, brown fittings, wheels
  // ---------- shared fittings and running gear ----------
  // soft kit: stuffed bag or bundled net, straps round it
  function bag(x,y,z,l,h,w,mat,par,ry=0,straps=2,amp=.03){ const g=group(x,y,z,par); g.rotation.y=ry; const b=new THREE.BoxGeometry(l,h,w,8,5,6), p=b.attributes.position, s=(x*7+z*3)%6;
    for(let i=0;i<p.count;i++){ const a=p.getX(i)/(l/2), c=p.getY(i)/(h/2), d=p.getZ(i)/(w/2), k=1/Math.pow(Math.pow(Math.abs(a),5)+Math.pow(Math.abs(c),5)+Math.pow(Math.abs(d),5),.2)*Math.max(Math.abs(a),Math.abs(c),Math.abs(d)); const n=1-amp+amp*Math.sin(a*4.1+s)*Math.cos(d*3.7+c*2.3+s)*1.6; p.setXYZ(i,a*k*n*l/2,c*k*n*h/2,d*k*n*w/2); }
    b.computeVertexNormals(); add(b,mat,0,h/2,0,g); if(straps){ const c=Array.from({length:21},(_,i)=>{ const t=i/20*PI*2, u=Math.cos(t), v=Math.sin(t), k=1/Math.pow(Math.pow(Math.abs(u),5)+Math.pow(Math.abs(v),5),.2); return V(0,h/2+v*k*h*.497,u*k*w*.497); }); const G1=row(-l*.27,l*.27,Math.max(2,straps),k=>k).flatMap(k=>c.slice(0,-1).map((p,i)=>{ const q=c[i+1], m=p.clone().add(q).multiplyScalar(.5), d=q.clone().sub(p); return at(bx(.03,.014,.075),k,m.y,m.z,-Math.atan2(d.y,d.z),0,0); })); fuse(G1,RUB,g); } return g; }
  // gun tube along +x from a to b, radii ra -> rb
  const tubeIn=(par,y=0,z=0)=>(a,b,ra,rb,m,s=20,yy=y,zz=z)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,yy,zz,par,0,0,-HP);
  const ring=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  function solid(B,T0,mat,par){ const n=B.length, c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); if(u.lengthSq()<1e-12) return; w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // face = four corners [bottom start, bottom end, top end, top start]; inside = any point behind it
  function facet(q,inside){ const Q=q.map(p=>V(...p)), X=Q[1].clone().sub(Q[0]).normalize(), N=X.clone().cross(Q[3].clone().sub(Q[0])).normalize(); if(N.dot(Q[0].clone().sub(V(...inside)))<0) N.negate(); const Y=N.clone().cross(X).normalize(); if(Y.dot(Q[3].clone().sub(Q[0]))<0) Y.negate();
    const pt=(u,v,h=0)=>Q[0].clone().lerp(Q[1],u).lerp(Q[3].clone().lerp(Q[2],u),v).addScaledVector(N,h);
    return {N,X,Y,pt}; }
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17,face-.055],[.165,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01),face-.047,Math.sin(a)*(rim*.72+.01)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]],28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112,face+.096,Math.sin(a)*.112); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158,face+.03,Math.sin(a)*.158); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; const p=(a,m)=>add(a,m,0,0,0,o);
    p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); return g; }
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
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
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
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // lay the pattern over the finished model so patches run on from plate to plate
  function drape(ox=0,oz=0){
    K.root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    K.root.traverse(o => {
      if(!o.isMesh || (o.material !== G && o.material !== GS)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), q = g.attributes.position, uv = new Float32Array(q.count*2);
      for(let i=0;i<q.count;i+=3){
        const t = [a,b,c].map((v,k) => v.fromBufferAttribute(q,i+k).applyMatrix4(o.matrixWorld));
        n.copy(b).sub(a).cross(p.copy(c).sub(a)).normalize();
        const up = Math.abs(n.y) > .55, side = Math.abs(n.z) >= Math.abs(n.x);
        t.forEach((v,k) => { const h = 1.55-v.y; uv[(i+k)*2] = ox + (up||side ? v.x : v.x+Math.sign(n.x)*h); uv[(i+k)*2+1] = oz + (up||!side ? v.z : v.z+Math.sign(n.z)*h); });
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); o.geometry = g;
    });
  }
  // hull number in Persian digits, thin painted strokes. c = middle, u = reading direction, v = up the letters, h = height
  function number(str,h,c,u,v,mat,par){
    const D={'۱':[.42,[[.08,1],[.22,.66],[.24,0]]],'۲':[.72,[[.06,1],[.22,.62],[.24,0]],[[.17,.72],[.34,.66],[.54,.74],[.60,1]]],'۳':[.86,[[.06,1],[.22,.62],[.24,0]],[[.17,.70],[.30,.66],[.40,.74],[.43,.95]],[[.43,.80],[.52,.67],[.66,.72],[.74,1]]],'۷':[.80,[[.04,1],[.36,0],[.68,1]]],'۸':[.80,[[.04,0],[.36,1],[.68,0]]]};
    const L=[...str].reduce((a,k)=>a+D[k][0],0)-.12, U=V(...u).normalize(), W=V(...v).normalize(), N=U.clone().cross(W).normalize(); W.copy(N).cross(U); const B=new THREE.Matrix4().makeBasis(U,W,N).setPosition(...c), out=[]; let x0=-L/2;
    [...str].forEach(k=>{ const [w,...S]=D[k]; S.forEach(q=>q.forEach(([x,y],i)=>{ const a=[(x0+x)*h,(y-.5)*h]; out.push(at(cy(+(.065*h).toFixed(4),+(.065*h).toFixed(4),.006,8),a[0],a[1],.006,HP)); if(i){ const [px,py]=q[i-1], b=[(x0+px)*h,(py-.5)*h], l=Math.hypot(a[0]-b[0],a[1]-b[1]); out.push(at(bx(+l.toFixed(4),+(.13*h).toFixed(4),.006),(a[0]+b[0])/2,(a[1]+b[1])/2,.006,0,0,Math.atan2(a[1]-b[1],a[0]-b[0]))); } })); x0+=w; });
    out.forEach(e=>e.m.premultiply(B)); return fuse(out,mat,par);
  }
  // day and night sight head in an armoured box: hooded window pair
  function sightHead(par,x,y,z,l,h,w,mat){ const g=group(x,y,z,par); add(bx(l,h,w,.02),mat,0,h/2,0,g); add(bx(.012,h*.62,w*.80),GAP,l/2+.004,h*.52,0,g); add(bx(.012,h*.46,w*.36),GLASS,l/2+.010,h*.52,-w*.18,g); put(cy(w*.13,w*.13,.014,18),GLASS,l/2+.010,h*.52,w*.20,g,0,0,HP); add(bx(l+.10,.014,w+.02),P,.05,h+.005,0,g); SIDES.forEach(s=>add(bx(.10,h*.8,.012),P,l/2+.05,h*.55,s*w*.5,g)); bolts([-l*.36,l*.2].flatMap(k=>[[k,h+.016,-w*.36],[k,h+.016,w*.36]]),'y',STEEL,g,.011); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});
  // =====================================================================
  // HULL (BTR-60 family): 7.6 m boat-shaped hull, widest at the waist, sides leaning in to a narrow roof
  // =====================================================================
  const YB=.5, YW=1.25, YM=1.6, YR=1.95, fw=(YM-YW)/(YR-YW);
  const WAIST=[[-3.72,1.36],[2.72,1.42],[3.8,.8]], ROOFP=[[-3.5,.97],[2.28,1.0],[2.5,.8]], MIDP=[[-3.72+.22*fw,1.36-.39*fw],[2.72-.2*fw,1.42-.42*fw],[2.98,.86]];
  frustum(ring(WAIST),ring(MIDP),YW,YM,G); frustum(ring(MIDP),ring(ROOFP),YM,YR,G);
  frustum(ring([[-3.64,1.27],[2.68,1.33],[3.72,.76]]),ring(WAIST),1.14,YW,G);                         // waist underside
  frustum(ring([[-3.42,.72],[2.55,.72],[3.0,.5]]),ring([[-3.64,.82],[2.68,.82],[3.72,.72]]),YB,1.15,G); // tub between the wheels
  frustum(ring([[-.22,.8],[.36,.8]]),ring([[-.24,1.3],[.4,1.3]]),.66,1.15,G);                       // belly side between the second and third axles
  frustum(ring([[-3.3,.72],[-2.82,.72]]),ring([[-3.62,1.27],[-2.78,1.27]]),.78,1.15,G);
  frustum(ring([[2.96,.5],[3.02,.5]]),ring([[2.94,1.08],[3.45,.84]]),.72,1.15,G);
  const cl=v=>Math.max(0,Math.min(1,v)), zW=x=>1.36+.06*cl((x+3.72)/6.44), zR=x=>.97+.03*cl((x+3.5)/5.78), sZ=(x,y)=>zW(x)+(zR(x)-zW(x))*(y-YW)/(YR-YW), sA=Math.atan(.4/(YR-YW));
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(x,y)); g.rotation.x=-sd*sA; return g; };              // frame on the upper side: +y up the plate, sd*z outward
  const AG=Math.atan2(YM-YW,3.8-2.98), AW=Math.atan2(YR-YM,2.98-2.5);
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };
  // welds
  fuse([at(bx(5.76,.012,.012),-.6,YR+.001,.985),at(bx(5.76,.012,.012),-.6,YR+.001,-.985),at(bx(.014,.012,1.6),2.5,YR,0),at(bx(.014,.014,1.7),2.98,YM+.002,0)],P);
  SIDES.forEach(sd=>beam([-3.7,YW,sd*1.362],[2.7,YW,sd*1.422],.018,.018,P));
  // ---------- wheels, axles, arms ----------
  const AX=[2.35,1.0,-.86,-2.21], WZ=1.205, WH=makeWheel({r:.56,w:.33,rim:.262,lugs:22,studs:14,wm:W});
  AX.forEach((x,i)=>SIDES.forEach(sd=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP);
    put(cy(.1,.12,.22,18),W,x,.56,sd*.97,undefined,HP); put(cy(.055,.055,.4,14),STEEL,x,.56,sd*.82,undefined,HP);
    beam([x,.47,sd*.96],[x-.02,.6,sd*.74],.07,.12,W); beam([x,.68,sd*.95],[x,.82,sd*.76],.05,.1,W); rod([x-.16,.55,sd*.95],[x-.16,1.12,sd*.88],.036,STEEL,undefined,14); rod([x-.16,.55,sd*.95],[x-.16,.82,sd*.915],.05,W,undefined,14); if(i<2) rod([x+.17,.56,sd*.95],[x+.17,1.12,sd*.88],.036,STEEL,undefined,14);
    // mud flap / arch lip over each wheel
    put(bx(1.14,.014,.36),DARK,x,1.145,sd*1.1); }));
  add(bx(5.4,.1,.3,.02),DARK,0,.47,0); AX.forEach(x=>add(bx(.4,.14,.4,.03),W,x,.47,0));
  // ---------- bow: folded trim vane, hooks, winch, lamps ----------
  const GF=front(3.39,YW+.175,AG);
  add(bx(.74,.022,1.5,.008),G,-.02,.03,0,GF); fuse([-.6,-.3,0,.3,.6].map(z=>at(bx(.7,.02,.028),-.02,.049,z)).concat([at(bx(.03,.02,1.46),-.34,.049,0),at(bx(.03,.02,1.46),.3,.049,0)]),P,GF); [-.55,0,.55].forEach(z=>put(cy(.017,.017,.16,10),STEEL,.36,.035,z,GF,HP)); SIDES.forEach(sd=>rod([-.3,.045,sd*.8],[.2,.045,sd*.77],.012,STEEL,GF));
  bolts(row(-.75,.75,10,z=>[-.42,.004,z]),'y',STEEL,GF,.011);
  SIDES.forEach(sd=>hook(3.6,1.02,sd*.5,1,P)); add(bx(.1,.17,.3,.02),P,3.55,1.02,0); add(bx(.012,.07,.2),GAP,3.602,1.02,0); fuse([-.1,.1].map(z=>at(cy(.014,.014,.1,8),3.605,1.02,z)),STEEL);
  put(bx(.02,.46,1.0,.006),P,3.38,.835,0,undefined,0,0,-.88); bolts(row(-.42,.42,6,z=>[3.52,.985,z]),'x',STEEL);
  SIDES.forEach(sd=>{ // lamp clusters in wire guards on the bow shoulders
    light(3.12,1.72,sd*1.0,sd,P,undefined,sd<0); add(bx(.16,.05,.16,.01),P,3.09,1.565,sd*1.0); add(bx(.07,.05,.06,.01),P,3.05,1.38,sd*1.24); add(bx(.012,.03,.045),LAMP,3.09,1.385,sd*1.24); });
  // bow quarter plates: weld edges, step rungs, bolt rows
  SIDES.forEach(sd=>{ beam([2.72,YW,sd*1.425],[2.51,YM,sd*1.217],.014,.014,P); beam([2.51,YM,sd*1.217],[2.29,YR,sd*1.003],.014,.014,P); beam([2.72,YW,sd*1.424],[3.8,YW,sd*.804],.016,.016,P);
    [[2.93,1.36,1.215],[2.8,1.52,1.135]].forEach(([x,y,z])=>{ const p=[x+.09,y,sd*(z-.055)], q=[x-.09,y,sd*(z+.05)]; grab(p,q,[.03,.012,sd*.045],STEEL); }); });
  // ---------- windscreens with their armoured shutters propped open, periscope row above ----------
  const WS=front(2.74,YM+.175,AW), WL=Math.hypot(.48,.35);
  SIDES.forEach(sd=>{ const z=sd*.4; add(bx(.4,.012,.56,.004),P,.0,.006,z,WS); add(bx(.31,.012,.46),GAP,.0,.012,z,WS); add(bx(.27,.012,.42),GLASS,.0,.016,z,WS); fuse([at(bx(.34,.03,.03),0,.016,z-.245),at(bx(.34,.03,.03),0,.016,z+.245),at(bx(.03,.03,.5),.17,.016,z),at(bx(.03,.03,.5),-.17,.016,z)],P,WS); rod([.13,.034,z-.02],[-.08,.03,z+.12],.006,DARK,WS); rod([-.08,.036,z-.02],[-.08,.036,z+.2],.005,RUB,WS); 
    const sh=group(-.225,.03,z,WS); sh.rotation.z=1.0+AW; add(bx(.36,.018,.54,.006),G,.18,0,0,sh); fuse([at(bx(.3,.014,.03),.18,-.014,-.16),at(bx(.3,.014,.03),.18,-.014,.16)],P,sh); put(cy(.017,.017,.5,10),STEEL,0,0,0,sh,HP); rod([-.1,.03,z+sd*.27],[-.08,.27,z+sd*.27],.008,STEEL,WS); });
  // ---------- roof ----------
  SIDES.forEach(sd=>{ hatch(1.98,YR,sd*.47,.25,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.98+Math.cos(a)*.37,YR,sd*.47+Math.sin(a)*.37,a,P,undefined,.14)); scope(1.98,YR,sd*.86,sd*HP,P,undefined,.13);
    // square troop hatches behind the turret
    const x=-.72,z=sd*.46; add(bx(.7,.03,.62,.01),P,x,YR+.012,z); add(bx(.64,.03,.56,.012),G,x,YR+.036,z); fuse([-.18,.18].map(k=>at(bx(.03,.014,.5),x+k,YR+.055,z)),P); fuse([-.2,.2].map(k=>at(cy(.019,.019,.12,10),x+k,YR+.04,z+sd*.3,0,0,HP)),STEEL); grab([x-.07,YR+.05,z-sd*.18],[x+.07,YR+.05,z-sd*.18],[0,.03,0],STEEL); scope(-.28,YR,sd*.52,0,P,undefined,.13);
    // engine deck: bolted covers, intake louvres
    grille(-1.62,YR,sd*.6,.5,.62,8,P); panel(-2.24,YR,sd*.47,.62,.82,G); grille(-2.98,YR,sd*.47,.66,.84,11,P); grab([-2.24,YR+.02,sd*.3-.07],[-2.24,YR+.02,sd*.3+.07],[0,.04,0],STEEL);
    [2.35,-1.2,-3.4].forEach((x,i)=>put(tor(.036,.011,6,14),STEEL,x,YR+.03,sd*.88,undefined,0,HP)); });
  put(cy(.055,.06,.03,18),P2,-1.62,YR+.015,0); put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P,1.45,YR,0);
  put(lathe([[0,-.09],[.06,-.085],[.09,-.035],[.095,.035],[.09,.04]],22),P,2.36,YR+.2,.62,undefined,0,0,-HP); put(cy(.085,.085,.012,22),DARK,2.392,YR+.2,.62,undefined,0,0,HP); add(bx(.05,.14,.05),STEEL,2.34,YR+.07,.62);
  whip(-1.22,YR,-.78,1.7); whip(1.55,YR,.86,1.4);
  put(cy(.085,.085,1.1,16),CANV,-1.22,YR+.1,.08,undefined,HP); [-.3,.08,.46].forEach(z=>put(tor(.088,.007,5,18),RUB,-1.22,YR+.1,z));
  // ---------- sides: two-part door, firing ports, stowage, cable, exhaust ----------
  SIDES.forEach(sd=>{ const D=side(.12,YW+.36,sd), o=sd;
    add(bx(.66,.52,.012),GAP,0,0,o*.004,D); add(bx(.63,.49,.035,.01),G,0,0,o*.016,D); fuse([at(bx(.03,.44,.014),-.22,0,o*.037),at(bx(.03,.44,.014),.22,0,o*.037)],P,D); fuse([-.16,.16].map(y=>at(cy(.02,.02,.12,10),.34,y,o*.03)),STEEL,D); grab([-.25,-.07,o*.03],[-.25,.07,o*.03],[0,0,o*.03],STEEL,D); put(cy(.065,.075,.03,20),P,.0,-.04,o*.036,D,sd*HP); put(cy(.034,.034,.05,14),STEEL,.0,-.04,o*.054,D,sd*HP); add(bx(.18,.06,.05,.01),P,.0,.14,o*.034,D); add(bx(.13,.03,.01),GLASS,.0,.14,o*.062,D);
    // step rungs and a stowage tray between the second and third wheels
    add(bx(.56,.03,.16,.006),P,.07,1.10,sd*1.36); fuse([.86,.99].map(y=>at(bx(.44,.026,.05),.07,y,sd*1.27)).concat([-.13,.27].map(x=>at(bx(.03,.30,.03),x,.97,sd*1.27))),STEEL);
    // round firing ports with vision blocks over them
    [1.62,1.04,-.62,-1.22].forEach(x=>{ const S=side(x,YW+.4,sd); add(bx(.50,.54,.036,.008),G,0,-.02,o*.006,S); bolts([-.21,.21].flatMap(k=>[-.24,.20].map(y=>[k,y,o*.030])),'z',STEEL,S,.013); put(cy(.07,.08,.03,20),P,0,-.05,o*.034,S,sd*HP); put(cy(.034,.034,.05,14),STEEL,0,-.05,o*.052,S,sd*HP); add(bx(.19,.07,.05,.01),P,0,.11,o*.034,S); add(bx(.13,.032,.01),GLASS,0,.11,o*.062,S); });
    // plate joints and bolt rows
    [2.0,.62,-.92,-1.6,-2.75].forEach(x=>add(bx(.012,.76,.008),P,0,0,o*.003,side(x,YW+.35,sd)));
    { const S=side(-.5,YR-.05,sd); bolts(row(-2.7,2.6,26,x=>[x,0,o*.0]),'z',STEEL,S,.01); }
    [2.2,.85,-.95,-2.0].forEach(x=>grab([-.1,0,0],[.1,0,0],[0,0,o*.035],STEEL,side(x,YR-.1,sd)));
    // tow cable along the waist, pioneer tools on the left, bins at the back
    { const p=(x,y,k=.028)=>[x,y,sd*(sZ(x,y)+k)]; if(sd>0) towCable([p(-1.5,1.42),p(-1.9,1.35),p(-2.5,1.35),p(-3.0,1.36),p(-3.4,1.42)]); else { const S=side(-2.2,1.42,sd); rod([-.5,0,o*.03],[.35,0,o*.03],.016,WOOD,S); add(bx(.26,.19,.012),STEEL,.46,0,o*.03,S); rod([-.6,-.09,o*.03],[.4,-.09,o*.03],.012,STEEL,S); [-.35,.2].forEach(x=>add(bx(.03,.17,.04),STEEL,x,-.03,o*.02,S)); } [-1.75,-2.6,-3.2].forEach(x=>sd>0&&add(bx(.03,.06,.05),STEEL,0,0,o*.018,side(x,1.355,sd))); }
    { const S=side(-2.12,1.72,sd); add(bx(.78,.28,.13,.014),G,0,0,o*.06,S); add(bx(.8,.03,.145,.008),P,0,.14,o*.062,S); fuse([-.26,.26].map(k=>at(bx(.03,.07,.014),k,.1,o*.13)),STEEL,S); fuse([at(bx(.68,.012,.008),0,-.05,o*.126),at(bx(.68,.012,.008),0,.03,o*.126)],G,S); }
    // exhaust silencer in a pierced shield on the rear quarter
    { const S=side(-3.06,1.72,sd); put(cy(.075,.075,.66,20),SOOT,0,0,o*.1,S,0,0,HP); put(cy(.045,.045,.16,16),SOOT,-.4,.0,o*.1,S,0,0,HP); put(cy(.034,.034,.012,16),GAP,-.482,0,o*.1,S,0,0,HP); add(bx(.62,.012,.16),P,0,.1,o*.09,S); add(bx(.62,.17,.012),P,0,.015,o*.186,S); for(let i=0;i<5;i++) add(bx(.075,.022,.006),GAP,-.24+i*.12,.05,o*.193,S); for(let i=0;i<5;i++) add(bx(.075,.022,.006),GAP,-.24+i*.12,-.01,o*.193,S); [-.28,.28].forEach(x=>add(bx(.03,.2,.18),P,x,0,o*.09,S)); }
    // unit stripe painted along the waist, broken only by the door
    { const y=1.305; [[-3.62,2.62]].forEach(([a,b])=>{ const S=side((a+b)/2,y-.012,sd); S.rotation.order='YXZ'; S.rotation.y=-sd*Math.atan(.06/6.44); add(bx(+(b-a).toFixed(3),.045,.01),TEAM,0,0,o*.004,S); }); }
    // mud flaps
    put(bx(.02,.3,.36),RUB,-2.84,.96,sd*1.13); put(bx(.02,.2,.34),RUB,3.0,1.06,sd*1.1); });
  // ---------- stern: water-jet door, lamps, ladder, hooks, spare can ----------
  const RA=Math.atan(.22/(YR-YW)), SF=group(-3.61,1.6,0); SF.rotation.z=-RA;
  [-1,1].forEach(sd=>{ add(bx(.03,.5,.86,.008),G,-.012,.02,sd*.47,SF); fuse([-.25,.25].map(z=>at(bx(.014,.44,.03),-.03,.02,sd*.47+z)),P,SF); bolts([-.2,.24].flatMap(y=>row(-.38,.38,6,k=>[-.03,y,sd*.47+k])),'x',STEEL,SF,.01); put(cy(.02,.02,.16,10),STEEL,-.02,.28,sd*.47,SF,HP); grab([-.028,-.05,sd*.47-.08],[-.028,-.05,sd*.47+.08],[-.03,0,0],STEEL,SF);
    add(bx(.05,.09,.16,.01),P,-.04,-.29,sd*1.12,SF); add(bx(.012,.055,.055),TAIL,-.07,-.29,sd*1.15,SF); add(bx(.012,.055,.055),LAMP,-.07,-.29,sd*1.08,SF); hook(-3.6,.98,sd*.62,-1,P); [0,1].forEach(i=>add(bx(.1,.02,.22),STEEL,-3.72+i*.03,1.18+i*0-.0,sd*(.95+i*0))); });
  put(cy(.29,.29,.1,30),P2,-3.62,.93,0,undefined,0,0,HP); put(cy(.24,.24,.014,30),GAP,-3.675,.93,0,undefined,0,0,HP); fuse(row(-.18,.18,6,k=>at(bx(.014,+(2*Math.sqrt(.24*.24-k*k)).toFixed(3),.012),-3.684,.93,k)),STEEL); SIDES.forEach(sd=>put(bx(.02,.5,.26,.006),P,-3.72,.93,sd*.4,undefined,0,sd*.5)); 
  put(cy(.07,.078,1.8,14),WOOD,-3.86,1.27,0,undefined,HP); [-.6,.6].forEach(z=>{ put(tor(.082,.007,5,18),STEEL,-3.86,1.27,z); add(bx(.16,.05,.05),STEEL,-3.76,1.2,z); });

  // hull numbers on the bow quarter plates
  SIDES.forEach(s=>number('۸۱۷',.21,[0,0,s*.013],[s,0,0],[0,1,0],PALE,side(2.34,YW+.30,s)));
  // =====================================================================
  // TURRET: unmanned, long arrow plan with undercut flanks, cannon in an armoured trough, sight tower, ammunition bustle
  // =====================================================================
  const T=group(.66,YR,0), RF=.62; T.userData.part='T';
  put(cy(.80,.82,.05,40),P,0,.025,0,T); put(cy(.62,.70,.12,40),GAP,0,.08,0,T); bolts(Array.from({length:20},(_,i)=>[Math.cos(i*PI/10)*.76,.05,Math.sin(i*PI/10)*.76]),'y',STEEL,T,.011);
  { const lo=[[-.96,.52],[.30,.62],[.86,.27]], mid=[[-1.18,.66],[.36,.86],[1.10,.30]], hi=[[-1.08,.50],[.16,.58],[.52,.24]];
    frustum(ring(lo),ring(mid),.10,.28,G,T); frustum(ring(mid),ring(hi),.28,RF,G,T);
    SIDES.forEach(s=>{ beam([-1.18,.28,s*.662],[.36,.28,s*.862],.014,.014,P,T); beam([.36,.28,s*.862],[1.10,.28,s*.302],.014,.014,P,T); beam([.36,.28,s*.862],[.16,RF,s*.582],.012,.012,P,T); beam([-1.08,RF,s*.50],[.16,RF,s*.58],.012,.012,P,T);
      // stand-off plates on the cheeks and flanks
      const mix=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), quad=(A,B,C2,D2,s0,e0,n)=>{ const F=facet([mix(A,B,s0),mix(A,B,e0),mix(D2,C2,e0),mix(D2,C2,s0)],[0,.3,0]), g=(u,v,h)=>F.pt(u,v,h); solid([g(.03,.08,-.004),g(.97,.08,-.004),g(.97,.90,-.004),g(.03,.90,-.004)],[g(.05,.12,.040),g(.95,.12,.040),g(.95,.86,.040),g(.05,.86,.040)],G,T); fuse([[.12,.22],[.88,.22],[.12,.76],[.88,.76]].map(([u,v])=>{ const p=g(u,v,.044), q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),F.N); return {g:cy(.013,.013,.018,6),m:new THREE.Matrix4().compose(p,q,V(1,1,1))}; }),STEEL,T); };
      const a=[1.10,.28,s*.30], b=[.36,.28,s*.86], c=[.16,RF,s*.58], d=[.52,RF,s*.24], e=[-1.18,.28,s*.66], f=[-1.08,RF,s*.50];
      quad(a,b,c,d,0,1); quad(b,e,f,c,0,.5); quad(b,e,f,c,.5,1); });
  }
  SIDES.forEach(s=>smoke(-.78,.40,s*.80,s*1.0,3,2,P,T));
  // cannon: trough, sleeve, long barrel, muzzle brake; coaxial machine gun
  const GN=group(.50,.44,0,T), tube=tubeIn(GN); GN.userData.part='GN';
  extrude([[-.16,-.17],[.62,-.13],[.70,-.03],[.66,.10],[.34,.19],[-.16,.21]],.40,G,0,GN,.02); SIDES.forEach(s=>bolts([[.0,.10],[.28,.10],[.0,-.09],[.40,-.07]].map(([x,y])=>[x,y,s*.205]),'z',STEEL,GN,.012)); add(bx(.10,.17,.20,.03),CANV,.70,.02,0,GN);
  tube(.72,1.10,.066,.058,P); [.80,.90,1.0].forEach(x=>tube(x-.010,x+.010,.070,.070,STEEL)); tube(1.10,2.70,.036,.028,STEEL,16); [1.45,2.05].forEach(x=>tube(x-.02,x+.02,.042,.042,STEEL)); tube(2.68,2.94,.044,.044,STEEL,16); fuse([0,1,2].map(i=>at(bx(.02,.052,.092),2.74+i*.06,0,0)),DARK,GN); tube(2.935,2.946,.018,.018,GAP,12).name='muzzle';
  fuse([rodAt(V(1.08,.055,0),V(2.05,.050,0),.008,6),rodAt(V(1.08,-.055,.0),V(2.05,-.050,0),.008,6)],STEEL,GN); tube(.60,.94,.024,.024,STEEL,12,.02,.14); tube(.94,1.16,.012,.011,STEEL,10,.02,.14);
  // sight tower with an armoured hood, right rear; laser and wind heads, aerials
  { const g=group(-.36,RF,.26,T); put(cy(.17,.20,.08,26),P,0,.04,0,g); put(cy(.14,.14,.05,24),STEEL,0,.10,0,g); sightHead(g,.02,.12,0,.36,.34,.38,G); }
  sightHead(T,.16,RF-.01,-.30,.30,.20,.24,G);
  panel(-.72,RF-.002,-.12,.44,.46,G,T); grab([-.72,RF+.02,-.20],[-.72,RF+.02,-.04],[0,.035,0],STEEL,T); panel(-.28,RF-.002,-.16,.34,.38,G,T);
  // ammunition bustle with a mesh of straps, recognition cloth
  add(bx(.46,.34,.98,.02),G,-1.36,.37,0,T); add(bx(.48,.022,1.0,.008),P,-1.36,.545,0,T); fuse([-.30,.30].map(z=>at(bx(.014,.07,.03),-1.598,.47,z)),STEEL,T); fuse([.28,.38].map(y=>at(bx(.01,.012,.86),-1.593,y,0)),P,T);
  cloth(.42,.46,TEAM,-1.36,.566,-.20,T,.02,.003); [-.36,-.04].forEach(z=>add(bx(.47,.008,.02),RUB,-1.36,.577,z,T)); bag(-1.36,.556,.28,.38,.16,.34,CANV,T,.02,1);
  put(cy(.018,.025,.05,12),DARK,-.98,RF+.02,-.36,T); put(cy(.009,.009,.34,8),STEEL,-.98,RF+.19,-.36,T); put(cy(.024,.024,.06,12),DARK,-.98,RF+.37,-.36,T); whip(-.98,RF-.01,.36,1.4,T);
  drape(1,1);
}});
