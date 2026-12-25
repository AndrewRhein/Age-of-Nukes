// Meraj-4: phased-array surveillance radar. Iranian army 6x6 truck with an operators' cabin and a tall flat panel of antenna strips standing on a turntable.
// T: everything that turns (turntable, equipment base, yoke, panel), origin on the turning axis at deck height.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-meraj', nation:'Iran', name:'Meraj-4', role:'Long-range phased-array air-search radar on a truck (6×6)', build(K){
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

  // ---------- materials: desert camouflage in large soft patches (sand, red-brown, a little olive), plain sand running gear, dark canvas ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const GAP = M(0x15160f), ROPE = M(0x5a5344, {roughness:.8}), WOOD = M(0x5f4d35, {roughness:.95}), PLANK = M(0x6a5a42, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), AMB = M(0x5a3d20, {roughness:.4}), CANV = paint(0x7d6c48, {roughness:.95}), CANV2 = paint(0x6d5f40, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xd8d0bc);
  // ========== IRANIAN ARMY DESERT CAMOUFLAGE: large soft patches, sand 61%, red-brown 29%, olive 10%, sprayed edges. same CAMO line on every land vehicle ==========
  const CAMO = (o={}, SAND='#b89c69', BROWN='#6b4629', OLIVE='#666440', cover=[.29,.10], seed=5) => { const m = K.camo([SAND], Object.assign({scale:.8, seed, color:new THREE.Color(1,1,1)}, o)), cv = m.map.image, n = cv.width, c2 = cv.getContext('2d'), im = c2.getImageData(0,0,n,n), C = [SAND,BROWN,OLIVE].map(h => K.lin(h).convertLinearToSRGB()); let s = seed*7919; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const field = () => { const w = []; for(let i=0;i<=4;i++) for(let j=-5;j<=5;j++){ const q = Math.hypot(i*1.35,j); if((i||j>0) && q>1.3 && q<4.4) w.push([i,j,(.4+r())*(q<3.3?1:.45),r()*6.283]); if(i>2&&Math.abs(j)>3) w.push([i*2,j*2,.16*r(),r()*6.283]); } const t = Array.from({length:n}, (_,k) => Math.sin(k/n*Math.PI*2)), sn = k => t[((Math.round(k)%n)+n)%n], f = new Float32Array(n*n); w.forEach(([i,j,a,p]) => { const o = p/6.283*n; for(let y=0;y<n;y++) for(let x=0;x<n;x++) f[y*n+x] += a*sn(i*x+j*y+o); }); return f; };
    const mask = (f,k) => { const e = Float32Array.from(f).sort(), t = e[Math.floor(n*n*(1-k))], d = (e[Math.floor(n*n*.9)]-e[Math.floor(n*n*.1)])*.022; return f.map(v => Math.min(1,Math.max(0,(v-t)/d+.5))); }, A = mask(field(),cover[0]), B = mask(field(),cover[1]*1.35);
    for(let i=0;i<n*n;i++){ const v = .95+r()*.05, a = A[i], b = B[i]*(1-a); ['r','g','b'].forEach((k,j) => { im.data[i*4+j] = 255*v*(C[0][k]*(1-a-b)+C[1][k]*a+C[2][k]*b); }); } c2.putImageData(im,0,0); return m; };
  const G = CAMO(), GS = CAMO({flatShading:false});                                             // flat plates / rounded shapes
  const GP = CAMO({color:new THREE.Color(.87,.87,.87)}), P1 = paint('#a88d5f'), P2 = paint('#77604a'), P3 = P2, W = paint('#8f7850'), SLIP = paint('#6b5b43', {roughness:.98});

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
  // flat plate cut to an outline in the x-y plane, thickness d along z
  const cut=(p,d,holes=[])=>{ const s=new THREE.Shape(p.map(q=>new THREE.Vector2(q[0],q[1]))); holes.forEach(h=>s.holes.push(h)); const g=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false,curveSegments:10}); g.translate(0,0,-d/2); return g; };
  // camouflage runs across the whole machine as if sprayed on: patches wrap from the roof down the sides and ends
  function wrapCamo(hw,yt,hl,ox=0,oz=0){
    root.updateMatrixWorld(true); const a=V(0,0,0), b=V(0,0,0), c=V(0,0,0), n=V(0,0,0), e=V(0,0,0);
    root.traverse(o=>{ if(!o.isMesh||(o.material!==G&&o.material!==GS&&o.material!==GP)) return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i+=3){ const q=[a,b,c].map((v,k)=>v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld)); n.subVectors(b,a).cross(e.subVectors(c,a));
        const X=Math.abs(n.x), Y=Math.abs(n.y)*1.05, Z=Math.abs(n.z);
        q.forEach((v,k)=>{ let s=v.x, t=v.z; if(Z>=X&&Z>=Y) t=Math.sign(n.z)*(hw+yt-v.y); else if(X>Y) s=Math.sign(n.x)*(hl+yt-v.y); uv[(i+k)*2]=s+ox; uv[(i+k)*2+1]=t+oz; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; });
  }
  // hull number in Persian digits, laid as thin painted strokes in the local x-y plane (x to the reader's right), standing out along z
  const DIG={1:[[[.26,1],[.36,.6],[.36,0]]],2:[[[.10,1],[.21,.6],[.21,0]],[[.10,1],[.19,.74],[.40,.70],[.52,.96]]],3:[[[.04,1],[.14,.6],[.14,0]],[[.04,1],[.13,.74],[.25,.72],[.31,.92],[.37,.72],[.50,.72],[.58,1]]],7:[[[.02,1],[.30,0],[.58,1]]],8:[[[.02,0],[.30,1],[.58,0]]],9:[[[.46,.72],[.42,.92],[.28,1],[.13,.92],[.08,.76],[.14,.60],[.28,.54],[.46,.62]],[[.46,.80],[.47,.5],[.40,0]]]};
  function digits(str,h,x,y,z,ry,par,mat=PALE){ const g=group(x,y,z,par), L=[], w=h*.78, x0=-str.length*w/2; g.rotation.y=ry; [...str].forEach((c,i)=>DIG[c].forEach(p=>p.slice(1).forEach((q,k)=>{ const a=p[k], dx=(q[0]-a[0])*h, dy=(q[1]-a[1])*h; L.push(at(bx(+(Math.hypot(dx,dy)+h*.07).toFixed(4),+(h*.16).toFixed(4),.006),x0+i*w+(a[0]+q[0])/2*h+h*.09,((a[1]+q[1])/2-.5)*h,0,0,0,Math.atan2(dy,dx))); }))); return fuse(L,mat,g); }

  // =====================================================================
  // ARMY TRUCK (Neynava and Fajr-5 share it): ladder frame, driven axles on single tyres, square forward cab
  // =====================================================================
  const WR=.61, WZ=1.02, HW=1.23;
  const WH=makeWheel({r:WR,w:.38,rim:.275,hub:.95,lugs:18,studs:10,wm:W,face:.07});
  // AX = front axle, then the bogie pair; x0/x1 = frame ends
  function chassis(AX,x0,x1){ const L=x1-x0, xm=(x0+x1)/2, bg=(AX[1]+AX[2])/2, bs=AX[1]-AX[2];
    SIDES.forEach(s=>{ add(bx(L,.24,.08,.01),P2,xm,1.00,s*.42); fuse([1.118,.882].map(y=>at(bx(L,.018,.15),xm,y,s*.40)),P2); bolts(row(x0+.2,x1-.2,Math.round(L*4),x=>[x,1.05,s*.466]).concat(row(x0+.3,x1-.3,Math.round(L*2),x=>[x,.94,s*.466])),'z',STEEL); });
    fuse(row(x0+.1,x1-.2,8,x=>at(bx(.10,.20,.82),x,1.00,0)),P2);
    AX.forEach((x,i)=>{ SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.15,.20,18),W,x,WR,s*.75,undefined,HP); cable([[x-.30,.98,s*.48],[x-.24,.85,s*.62],[x-.08,.72,s*.72]],.012,RUB,undefined,10); });
      put(cy(.085,.085,1.5,14),W,x,WR,0,undefined,HP); put(lathe([[0,-.22],[.13,-.18],[.20,-.06],[.20,.06],[.13,.18],[0,.22]],20),W,x,WR,.08,undefined,HP); put(cy(.15,.15,.12,18),W,x+.2,WR+.02,.08,undefined,0,0,HP); });
    SIDES.forEach(s=>{ fuse([0,1,2,3,4].map(k=>at(bx(1.30-k*.2,.018,.09),AX[0],.86-k*.02,s*.56)),STEEL); [-.60,.60].forEach(k=>add(bx(.07,.2,.14),P2,AX[0]+k,.92,s*.5)); add(bx(.12,.16,.12),STEEL,AX[0],.73,s*.56); rod([AX[0]+.16,WR,s*.64],[AX[0]+.1,1.08,s*.48],.035,P2,undefined,12);
      fuse([0,1,2,3,4,5].map(k=>at(bx(bs+.02-k*.17,.02,.09),bg,.72+k*.021,s*.56)),STEEL); put(cy(.1,.1,.26,20),P2,bg,.86,s*.54,undefined,HP); add(bx(.24,.24,.1,.012),P2,bg,.94,s*.47); [AX[1],AX[2]].forEach(x=>add(bx(.16,.12,.12,.01),P2,x,.72,s*.56)); });
    const mx=AX[1]+(AX[0]-AX[1])*.48; add(bx(.62,.40,.50,.04),W,mx,.78,.05); rod([AX[0]-.2,.68,.08],[mx+.28,.76,.08],.045,STEEL,undefined,14); rod([mx-.28,.76,.08],[AX[1]+.18,.64,.08],.05,STEEL,undefined,14); rod([AX[1]-.2,.63,.08],[AX[2]+.18,.63,.08],.045,STEEL,undefined,14); add(bx(1.35,.46,.56,.05),W,AX[0],1.00,0);
    // mudguards over the bogie, rubber flaps, air lines
    SIDES.forEach(s=>{ const a=AX[2]-.80, b=AX[1]+.80; extrude([[a,.86],[a+.16,1.30],[b-.16,1.30],[b,.90],[b-.015,.89],[b-.17,1.282],[a+.17,1.282],[a+.015,.85]],.42,P1,s*1.02,undefined,0); add(bx(.014,.36,.42),RUB,a,.70,s*1.02); add(bx(.014,.28,.42),RUB,b,.78,s*1.02); fuse([a+.2,bg,b-.2].map(x=>at(bx(.05,.05,.46),x,1.26,s*.64)),STEEL);
      cable([[x1-1.8,1.03,s*.49],[mx,1.01,s*.50],[bg,1.04,s*.49],[x0+.4,1.05,s*.49]],.013,RUB); fuse(row(x1-2,x0+.6,5,x=>at(bx(.03,.06,.04),x,1.03,s*.480)),STEEL); }); }

  // cab: nose at local x = 0, axle 1.24 behind it; crew = a second row of doors behind the first
  function cab(X,o={}){ const C=group(X,0,0), B=o.crew?-3.06:-2.10, Y0=1.00, YW=1.90, YR=2.76, ch=.15, AXL=-1.24, AR=.76, RW=1.155, XS=-.03, XR=-.24, cr=.13, arch=archOf(WR,Y0), SA=Math.atan((HW-RW)/(YR-YW)), WA=Math.atan2(XS-XR,YR-YW);
    extrude([[-.42,Y0],[-.42,YW],[B,YW],[B,Y0],...arch(AXL,AR).reverse()],HW*2,G,0,C,0);
    frustum(ring([[-.43,HW],[-ch,HW],[0,HW-ch]]),ring([[-.43,HW],[-ch+XS,HW],[XS,HW-ch]]),Y0,YW,G,C);
    frustum(ring([[B,HW],[XS-ch,HW],[XS,HW-ch]]),ring([[B,RW],[XR-cr,RW],[XR,RW-cr]]),YW-.002,YR,G,C);
    frustum(ring([[B+.02,RW-.02],[XR-cr,RW-.02],[XR+.02,RW-cr-.02]]),ring([[B+.10,RW-.12],[XR-cr-.12,RW-.12],[XR-.10,RW-cr-.10]]),YR,YR+.07,G,C);
    fuse(row(B+.25,XR-.35,o.crew?8:5,x=>at(bx(.05,.014,RW*2-.36),x,YR+.074,0)),GP,C);
    SIDES.forEach(s=>{ beam([B,YW,s*HW],[XS-ch,YW,s*HW],.020,.020,P1,C); beam([B,YR,s*RW],[XR-cr,YR,s*RW],.028,.030,P1,C); beam([XS-ch,YW,s*HW],[XR-cr,YR,s*RW],.018,.018,P1,C); }); beam([XR,YR,-(RW-cr)],[XR,YR,RW-cr],.028,.030,P1,C);
    // wide windscreen in a rubber seal, thin centre bar, three wipers, outside sun visor
    const WS=group((XS+XR)/2,(YW+YR)/2,0,C); WS.rotation.z=WA;
    add(bx(.028,.66,1.98,.006),RUB,.004,.015,0,WS); add(bx(.012,.58,1.90),GLASS,.018,.015,0,WS); add(bx(.022,.64,.040),RUB,.018,.015,0,WS); [-.62,.02,.64].forEach(z=>{ put(cy(.018,.022,.03,10),DARK,.02,-.33,z-.10,WS,0,0,HP); rod([.034,-.32,z-.10],[.032,.02,z+.17],.008,DARK,WS); rod([.030,-.16,z-.04],[.030,.18,z+.30],.007,RUB,WS); });
    put(bx(.24,.016,2.02),P1,XR+.115,YR-.012,0,C,0,0,-.26); fuse([-.95,-.32,.32,.95].map(z=>at(bx(.14,.035,.022),XR+.07,YR+.006,z)),P1,C);
    // black slotted nose: five heavy horizontal bars, side louvres, name strip, hinge line
    const NA=Math.atan2(-XS,YW-Y0), N=group(XS/2,(YW+Y0)/2,0,C); N.rotation.z=NA; const NB=M(0x2a2824,{roughness:.8}), SB=M(0x4d473b,{roughness:.7});
    add(bx(.024,.66,1.72,.006),NB,.006,-.075,0,N); add(bx(.012,.56,1.62),GAP,.020,-.075,0,N); fuse(row(-.32,.17,6,y=>at(bx(.050,.046,1.66),.044,y,0,0,0,-.30)),SB,N); fuse([-.56,0,.56].map(z=>at(bx(.034,.56,.030),.030,-.075,z)),NB,N); fuse([-.40,.25].map(y=>at(bx(.05,.026,1.74),.030,y,0)).concat([-.86,.86].map(z=>at(bx(.05,.66,.026),.030,-.075,z))),P1,N); bolts(row(-.80,.80,9,z=>[.020,.275,z]),'x',STEEL,N,.010);
    add(bx(.014,.105,1.90,.004),P1,.006,.345,0,N); [-.66,.66].forEach(z=>grab([.012,.345,z-.12],[.012,.345,z+.12],[.055,0,0],STEEL,N)); digits('738',.085,.016,.345,0,HP,N);
    // steel bumper with square lamps behind bars, steps, towing eyes, number plate
    extrude([[-.38,.60],[.16,.60],[.24,.68],[.24,1.00],[.20,1.05],[-.38,1.05]],2.46,P1,0,C,.012); add(bx(.10,.02,2.30),SLIP,.12,1.056,0,C); add(bx(.012,.12,.54),PALE,.244,.80,0,C); digits('28937',.085,.252,.80,0,HP,C,DARK);
    SIDES.forEach(s=>{ const z=s*.90; add(bx(.016,.23,.46),GAP,.238,.84,z,C); add(bx(.03,.19,.24,.010),LAMP,.246,.84,z-s*.09,C); add(bx(.03,.12,.12,.008),AMB,.244,.87,z+s*.13,C); fuse([-.07,0,.07].map(k=>at(cy(.007,.007,.50,6),.300,.84+k,z,HP)).concat([-.24,.04,.24].map(k=>at(bx(.07,.20,.012),.268,.84,z+s*k))),STEEL,C);
      [-.028,.028].forEach(k=>add(bx(.13,.13,.022,.004),STEEL,.27,.70,s*.50+k,C)); put(tor(.050,.016,8,18,PI*1.35),STEEL,.305,.66,s*.50,C,0,0,PI*.85); bolts([.65,.96].flatMap(y=>[.36,1.18].map(z=>[.243,y,s*z])),'x',STEEL,C,.015); put(cy(.010,.010,.55,8),STEEL,.16,1.32,s*1.18,C); put(cy(.022,.022,.03,10),PALE,.16,1.60,s*1.18,C);
      // round fog lamp on the bumper
      put(lathe([[0,-.07],[.05,-.06],[.075,-.02],[.078,.02],[.070,.026]],18),P1,.15,1.155,s*.98,C,0,0,-HP); put(cy(.070,.070,.012,18),LAMP,.172,1.155,s*.98,C,0,0,HP); add(bx(.04,.06,.04),STEEL,.13,1.08,s*.98,C); });
    SIDES.forEach(s=>{
      // wheel arch lip, rubber edge, steps behind the bumper
      extrude([...arch(AXL,AR+.06),...arch(AXL,AR-.01).reverse()].map(([x,y])=>[Math.max(x,B+.004),y]),.10,P1,s*(HW+.012),C,.010); extrude([...arch(AXL,AR+.02),...arch(AXL,AR-.03).reverse()].map(([x,y])=>[Math.max(x,B+.004),y]),.12,RUB,s*(HW+.006),C,.004);
      add(bx(.24,.03,.16),SLIP,-.36,.74,s*1.12,C); add(bx(.05,.30,.05),P2,-.40,.86,s*1.0,C);
      const L=group(0,0,s*(HW+.002),C), U=group(0,YW,s*HW,C); U.rotation.x=-s*SA;
      const door=(xa,xb,cutF)=>{ const g=cutF?.10:0; add(cut([[xa,1.42],[xb,1.42],[xb,YW],[xa,YW]],.010),GAP,0,0,s*.002,L); add(cut([[xa+.012,1.432],[xb-.012,1.432],[xb-.012,YW],[xa+.012,YW]],.026),G,0,0,s*.012,L); add(cut([[xa,0],[xb,0],[xb-g*1.7,.79],[xa,.79]],.010),GAP,0,0,s*.002,U); add(cut([[xa+.012,0],[xb-.012,0],[xb-.012-g*1.7,.78],[xa+.012,.78]],.026),G,0,0,s*.012,U);
        add(cut([[xa+.07,.08],[xb-.07,.08],[xb-.07-g*1.45,.71],[xa+.07,.71]],.012),RUB,0,0,s*.026,U); add(cut([[xa+.10,.11],[xb-.10,.11],[xb-.10-g*1.35,.68],[xa+.10,.68]],.012),GLASS,0,0,s*.032,U); if(cutF) add(bx(.028,.60,.012),RUB,xb-.36,.40,s*.036,U);
        add(bx(.16,.045,.03,.008),DARK,xa+.15,1.80,s*.034,L); fuse([1.50,1.82].map(y=>at(cy(.020,.020,.12,10),xb+.012,y,s*.022)),P1,L); put(cy(.018,.018,.12,10),P1,xb-.01,.16,s*.022,U); fuse([1.52,1.60].map(y=>at(bx(xb-xa-.20,.014,.010),(xa+xb)/2,y,s*.026)),GP,L); grab([xa-.05,1.56,0],[xa-.05,1.88,0],[0,0,s*.05],STEEL,L); };
      door(-1.42,-.36,true); add(bx(1.0,.044,.010),TEAM,-.89,1.690,s*.028,L);
      if(o.crew){ door(-2.72,-1.70); add(bx(.98,.044,.010),TEAM,-2.21,1.690,s*.028,L); add(bx(.88,.36,.03,.008),GP,-2.50,1.20,s*.008,L); fuse([.62,.88].flatMap(y=>[at(bx(.40,.025,.17),-2.38,y,s*-.10)]),SLIP,L); fuse([-2.56,-2.20].map(x=>rodAt(V(x,.61,s*-.04),V(x,1.08,s*-.04),.014,8)),STEEL,L); }
      else { add(cut([[-1.96,.14],[-1.60,.14],[-1.60,.64],[-1.96,.64]],.012),RUB,0,0,s*.006,U); add(cut([[-1.93,.17],[-1.63,.17],[-1.63,.61],[-1.93,.61]],.012),GLASS,0,0,s*.012,U); louvre(-1.76,1.70,0,.40,.24,6,s,P1,L); add(bx(.50,.044,.010),TEAM,-1.76,1.52,s*.012,L); }
      // mirrors on tube arms, aerial, roof lamps
      rod([XS-.12,YW+.08,s*1.22],[.10,YW+.12,s*1.42],.013,DARK,C); rod([XR-.10,YR-.10,s*1.15],[.10,YR-.10,s*1.42],.013,DARK,C); rod([.10,YW+.10,s*1.42],[.10,YR-.08,s*1.42],.012,DARK,C); add(bx(.07,.40,.21,.018),DARK,.10,2.40,s*1.42,C); add(bx(.006,.35,.17),GLASS,.063,2.40,s*1.42,C); add(bx(.06,.15,.18,.012),DARK,.10,2.09,s*1.42,C); });
    [-.92,0,.92].forEach(z=>add(bx(.08,.05,.11,.012),AMB,XR-.10,YR+.075,z,C)); const y=YR+.07;
    { const g=group(-1.02,y,.46,C); hatch(0,0,0,.29,GP,g,PI); put(tor(.40,.016,8,30),STEEL,0,.045,0,g,HP); fuse([0,1,2,3,4,5].map(i=>at(cy(.012,.012,.06,6),Math.cos(i*PI/3)*.40,.015,Math.sin(i*PI/3)*.40)),STEEL,g); }
    panel(-1.02,y-.012,-.50,.66,.66,GP,C); cloth(.50,.52,TEAM,-1.02,y+.018,-.50,C,0,.002); whip(B+.18,y-.02,-.92,1.5,C);
    [-.09,.09].forEach(k=>{ put(lathe([[.016,-.20],[.018,.06],[.032,.14],[.060,.20],[.054,.20],[0,.16]],16),DARK,-.55,y+.07,k,C,0,0,-HP); }); add(bx(.05,.08,.24),STEEL,-.62,y+.03,0,C);
    roll(B+.28,y+.10,0,1.3,.11,CANV,C,false,4);
    return {C,B:X+B,y,YR}; }
  // tail: cross beam, lamp clusters, hooks, coupling, number plate
  function tail(x){ add(bx(.12,.22,2.34,.012),P2,x+.06,.98,0); SIDES.forEach(s=>{ add(bx(.06,.15,.44,.01),DARK,x-.03,.98,s*.90); [[-.13,TAIL],[0,AMB],[.13,TAIL]].forEach(([k,m])=>add(bx(.014,.09,.10),m,x-.064,.98,s*.90+k)); fuse([-.05,.05].map(k=>at(cy(.007,.007,.44,6),x-.10,.98+k,s*.90,HP)).concat([-.2,.2].map(k=>at(bx(.06,.14,.010),x-.078,.98,s*.90+k))),STEEL); hook(x-.02,.94,s*.42,-1,P2); });
    add(bx(.14,.18,.18,.012),STEEL,x-.02,.95,0); put(tor(.058,.02,8,18),STEEL,x-.10,.95,0,undefined,HP); add(bx(.012,.11,.50),PALE,x-.004,1.03,.0+.0); digits('28937',.075,x-.012,1.03,0,-HP,undefined,DARK); }
  // stowage hung on the frame: round-cornered fuel tank, ribbed box, upright air bottles
  function tank(x,l,s){ add(bx(l,.52,.52,.07),P1,x,.86,s*.96); fuse([-.32,.32].flatMap(k=>[at(bx(.045,.535,.535),x+k*l,.86,s*.96),at(bx(.045,.10,.34),x+k*l,1.13,s*.62)]),STEEL); put(cy(.050,.055,.05,18),STEEL,x+.1,1.14,s*1.04); }
  function chest(x,l,s,h=.46){ add(bx(l,h,.44,.02),G,x,.88,s*.98); locker(x,.88,s*1.20,l-.06,h-.06,s,GP,undefined,2); fuse([-.34,.34].map(k=>at(bx(.05,.10,.40),x+k*l,1.12,s*.70)),STEEL); }

  // =====================================================================
  // TRUCK: long frame, forward cab, flat deck, jacks, operators’ cabin
  // =====================================================================
  const AX=[3.78,-1.60,-3.00], X0=-4.70, BED=1.30, DX=2.62; chassis(AX,X0,4.78);
  const CB=cab(5.02);
  { put(cy(.058,.058,1.55,16),SOOT,DX+.17,2.10,1.10); put(cy(.058,.058,.16,14),SOOT,DX+.13,2.93,1.10,undefined,0,0,.5); put(cy(.085,.085,.90,18),SOOT,DX+.17,1.90,1.10); fuse(row(1.5,2.3,9,y=>at(tor(.088,.007,5,16),DX+.17,y,1.10,HP)),P1); add(bx(.10,.03,.10),STEEL,DX+.10,1.6,1.02); rod([DX+.17,1.34,1.10],[DX-.1,1.0,.70],.055,SOOT,undefined,12); add(bx(.8,.26,.26,.05),SOOT,DX-.5,.90,.60);
    put(cy(.09,.09,.95,20),P1,DX+.17,2.12,-1.04); put(lathe([[.09,0],[.140,.02],[.140,.16],[.10,.20],[0,.22]],22),P1,DX+.17,2.58,-1.04); put(cy(.15,.15,.46,22),P1,DX+.17,1.46,-1.02); add(bx(.30,.05,2.2),P2,DX+.18,BED-.02,0); }
  { const xa=DX, xb=X0-.05, m=(xa+xb)/2, L=xa-xb; add(bx(L,.05,2.44,.010),P1,m,BED-.025,0); add(bx(L,.14,.92),P2,m,BED-.115,0); fuse(row(xa-.12,xb+.12,Math.round(L/.14),x=>at(bx(.018,.010,2.30),x,BED+.004,0)),P2); fuse(row(xa-.1,xb+.1,9,x=>at(bx(.09,.12,2.34),x,BED-.11,0)),P2);
    SIDES.forEach(s=>{ add(bx(L,.15,.05,.006),G,m,BED-.06,s*1.225); add(bx(L-.10,.042,.010),TEAM,m,BED-.030,s*1.252); bolts(row(xb+.1,xa-.1,34,x=>[x,BED-.095,s*1.252]),'z',STEEL,undefined,.010); fuse(row(xa-.4,xb+.4,5,x=>at(tor(.034,.010,6,14),x,BED-.12,s*1.256)),STEEL); }); }
  const leg=(x)=>SIDES.forEach(s=>{ add(bx(.20,.18,.62,.012),P2,x,1.06,s*.86); put(cy(.095,.095,.78,18),P1,x,1.02,s*1.14); [1.40,.65].forEach(y=>put(cy(.108,.108,.05,18),P2,x,y,s*1.14)); put(cy(.058,.058,.18,14),LAMP,x,.55,s*1.14); put(lathe([[0,0],[.20,0],[.20,.025],[.07,.075],[0,.075]],22),P2,x,.40,s*1.14); cable([[x-.06,1.30,s*1.06],[x-.17,1.24,s*.94],[x-.10,1.10,s*.62]],.013,RUB,undefined,14); });
  leg(-.42); leg(-4.36); tail(X0-.04);
  tank(1.72,1.10,-1); chest(1.78,.96,1); chest(.62,.92,1); chest(.50,.92,-1);

  // =====================================================================
  // OPERATORS' CABIN: ribbed steel box, door with steps on the right, coolers, rails and hatch on the roof
  // =====================================================================
  const E0=-.10, E1=2.36, EY=BED-.02, ET=3.02, EM=(E0+E1)/2, EL=E1-E0, EZ=1.20;
  loft([[EY,E0,E1,EZ,.05],[ET-.06,E0,E1,EZ,.05],[ET,E0+.06,E1-.06,EZ-.06,.05]],G,undefined,3);
  SIDES.forEach(s=>{ const z=s*EZ; [E0+.05,E1-.05].forEach(x=>{ add(bx(.08,ET-EY-.10,.022,.004),P1,x,(EY+ET)/2-.02,z+s*.006); [EY+.07,ET-.12].forEach(y=>add(bx(.16,.14,.05,.008),P2,x+(x<EM?.03:-.03),y,z+s*.004)); });
    fuse([EY+.045,ET-.08].map(y=>at(bx(EL-.16,.07,.022),EM,y,z+s*.006)),P1); bolts(row(E0+.2,E1-.2,16,x=>[x,ET-.08,z+s*.020]).concat(row(E0+.2,E1-.2,16,x=>[x,EY+.045,z+s*.020])),'z',STEEL,undefined,.009); add(bx(EL-.22,.042,.012),TEAM,EM,1.62,z+s*.008);
    if(s>0){ locker(.52,2.26,z,.70,1.20,s,GP,undefined,0); add(bx(.36,.28,.016),RUB,.52,2.60,z+s*.024); add(bx(.31,.23,.012),GLASS,.52,2.60,z+s*.030); grab([.26,2.04,z+s*.02],[.26,2.28,z+s*.02],[0,0,s*.045],STEEL); fuse([1.82,2.26,2.70].map(y=>at(cy(.022,.022,.13,10),.88,y,z+s*.024)),STEEL); louvre(1.62,2.52,z,.90,.58,9,s,P1); locker(1.62,1.96,z,.92,.36,s,G,undefined,2);
      fuse([-.20,.20].map(k=>rodAt(V(.52+k,EY+.02,s*1.32),V(.52+k,.62,s*1.32),.014,8)).concat(row(.68,1.40,4,y=>rodAt(V(.32,y,s*1.32),V(.72,y,s*1.32),.013,8)),[-.20,.20].map(k=>rodAt(V(.52+k,EY+.04,s*1.32),V(.52+k,EY+.04,s*1.18),.013,8))),STEEL); }
    else { [1.88,1.13,.38].forEach((x,i)=>locker(x,2.36,z,.66,.96,s,i%2?GP:G,undefined,i===1?0:3)); louvre(1.13,2.36,z+s*.018,.50,.70,10,s,P1); } });
  { const x=1.72; add(bx(1.02,.18,1.98,.03),G,x,ET+.08,0); [-.50,.50].forEach(z=>{ put(cy(.35,.37,.04,28),P1,x,ET+.185,z); put(cy(.32,.32,.014,26),GAP,x,ET+.206,z); fuse([.09,.18,.27].map(r=>at(tor(r,.005,5,24),x,ET+.214,z,HP)).concat([0,1,2,3].map(i=>at(bx(.64,.008,.010),x,ET+.214,z,0,i*PI/4))),STEEL); }); SIDES.forEach(s=>fuse(row(-.40,.40,10,k=>at(bx(.05,.10,.012),x+k,ET+.09,s*.994)),GAP));
    hatch(.60,ET-.01,.55,.25,GP); panel(.60,ET-.004,-.50,.62,.72,GP); cloth(.46,.56,TEAM,.60,ET+.030,-.50,undefined,0,.002); SIDES.forEach(s=>{ [E0+.14,E1-.12].forEach(x=>eye(x,ET-.012,s*1.06)); fuse([rodAt(V(.05,ET+.14,s*1.05),V(1.12,ET+.14,s*1.05),.012,8),...[.05,.58,1.12].map(x=>rodAt(V(x,ET-.03,s*1.05),V(x,ET+.14,s*1.05),.012,8))],STEEL); }); }
  // rear wall: rungs, cable sockets, cable reel
  fuse([1.62,1.95,2.28,2.61].map(y=>at(bx(.05,.022,.32),E0-.05,y,.86)).concat([1.62,1.95,2.28,2.61].flatMap(y=>[-.15,.15].map(k=>at(bx(.06,.022,.022),E0-.03,y,.86+k)))),STEEL); add(bx(.06,.46,.80,.008),P1,E0-.02,2.20,-.20); fuse([-.26,-.09,.09,.26].flatMap(k=>[2.10,2.30].map(y=>at(cy(.045,.045,.05,12),E0-.06,y,-.20+k,0,0,HP))),STEEL);
  { const g=group(E0-.24,BED+.32,-.92); put(cy(.20,.20,.32,22),RUB,0,0,0,g,HP); SIDES.forEach(s=>{ put(cy(.28,.28,.022,24),P1,0,0,s*.18,g,HP); fuse([0,1,2].map(i=>at(bx(.50,.04,.012),0,0,s*.196,0,0,i*PI/3)),P2,g); beam([-.14,-.33,s*.225],[0,0,s*.225],.045,.03,STEEL,g); beam([.14,-.33,s*.225],[0,0,s*.225],.045,.03,STEEL,g); }); put(cy(.022,.022,.52,10),STEEL,0,0,0,g,HP); }
  SIDES.forEach(s=>can(-4.46,BED,s*1.04,P1)); roll(-4.60,BED+.115,0,1.30,.11,CANV,undefined,false,4);

  // =====================================================================
  // ANTENNA: turntable, equipment base, A-frame yoke with rams, tall flat array of horizontal strips
  // =====================================================================
  const TX=-2.52, T=group(TX,BED,0); T.userData.part='T';
  put(cy(1.06,1.10,.05,44),P1,TX,BED+.020,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.03,BED+.050,Math.sin(i*PI/14)*1.03]),'y',STEEL,undefined,.013); put(cy(.92,.92,.07,42),GAP,0,.075,0,T); put(cy(.98,1.0,.10,42),G,0,.150,0,T);
  add(bx(1.50,.46,1.56,.02),G,-.30,.43,0,T); add(bx(1.52,.03,1.58,.008),GP,-.30,.665,0,T); SIDES.forEach(s=>{ locker(-.66,.43,s*.78,.62,.34,s,GP,T,2); louvre(.06,.43,s*.78,.56,.32,6,s,P1,T); add(bx(1.40,.036,.010),TEAM,-.30,.640,s*.794,T); }); add(bx(.012,.32,1.24),GAP,-1.054,.43,0,T); fuse(row(.29,.57,6,y=>at(bx(.022,.012,1.22),-1.060,y,0)),P1,T);
  SIDES.forEach(s=>{ extrude([[-.30,.66],[.74,.66],[.76,.92],[.64,1.08],[.44,1.08],[.10,.86]],.10,G,s*.66,T,.012); bolts([[-.05,.74],[.22,.74],[.50,.74],[.46,.90]].map(([a,b])=>[a,b,s*.714]),'z',STEEL,T,.015); put(cy(.12,.12,.06,22),P1,.56,.95,s*.73,T,HP); put(cy(.065,.065,.08,16),STEEL,.56,.95,s*.75,T,HP); }); put(cy(.055,.055,1.48,16),STEEL,.56,.95,0,T,HP);
  const AN=group(.56,.95,0,T); AN.rotation.z=.17; const AW=1.46, AH=1.76, YC=AH-.10, FX=.12, FACE=paint('#b3a988',{roughness:.7}), FACE2=paint('#9d9374',{roughness:.7}), SEAM=paint('#5d563f');
  // frame: deep box with a raised rim, bolted all round; corners barely cut
  const O=(k)=>{ const w=AW-k, h=AH-k, c=Math.max(.03,.09-k*.4); return [[-w+c,-h],[w-c,-h],[w,-h+c],[w,h-c],[w-c,h],[-w+c,h],[-w,h-c],[-w,-h+c]]; }, pl=(k,d,m,x)=>{ const g=cut(O(k),d); g.rotateY(-HP); put(g,m,x,YC,0,AN); };
  pl(.0,.30,G,FX+.07); pl(.025,.05,P1,FX+.225); pl(.085,.02,GAP,FX+.243);
  bolts(O(.052).flatMap(([a,b],i,q)=>{ const n=q[(i+1)%8], m=Math.max(1,Math.round(Math.hypot(n[0]-a,n[1]-b)/.17)); return Array.from({length:m},(_,j)=>[FX+.255,YC+b+(n[1]-b)*j/m,a+(n[0]-a)*j/m]); }),'x',STEEL,AN,.012);
  // array: 3 x 4 modules, each a plate of horizontal antenna strips with small radiators
  { const nx=3, ny=4, mw=(AW-.10)*2/nx, mh=(AH-.10)*2/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const z=-AW+.10+mw*(i+.5), y=YC-AH+.10+mh*(j+.5), m=(i+j)%2?FACE:FACE2; add(bx(.034,mh-.030,mw-.030),m,FX+.258,y,z,AN);
      fuse(row(-mh/2+.075,mh/2-.075,9,k=>at(bx(.030,.034,mw-.075),FX+.286,y+k,z)),FACE,AN); fuse(row(-mh/2+.075,mh/2-.075,9,k=>k).flatMap(k=>row(-mw/2+.09,mw/2-.09,8,q=>at(bx(.010,.012,.050),FX+.305,y+k,z+q))),SEAM,AN); bolts([-1,1].flatMap(a=>[-1,1].map(b=>[FX+.280,y+a*(mh/2-.034),z+b*(mw/2-.034)])),'x',STEEL,AN,.011); } }
  // identification bar on top, on three posts
  { const y=YC+AH+.14; fuse([-.80,0,.80].map(z=>at(bx(.12,.18,.10),FX+.05,y-.09,z)),P1,AN); add(bx(.20,.20,2.30,.02),G,FX+.06,y+.05,0,AN); add(bx(.016,.14,2.20,.004),FACE,FX+.168,y+.05,0,AN); fuse(row(-.96,.96,12,z=>at(bx(.008,.13,.010),FX+.178,y+.05,z)),SEAM,AN); add(bx(.12,.010,.80),TEAM,FX+.06,y+.156,0,AN); [-1.0,1.0].forEach(z=>eye(FX+.06,y+.145,z,AN)); put(cy(.05,.055,.05,12),DARK,FX+.06,y+.17,.72,AN); put(cy(.04,.045,.07,12),AMB,FX+.06,y+.225,.72,AN); }
  // back: frame ribs, transmitter modules with fins, cooling pack with fans, ducts
  const BX=FX-.08; fuse([-AW+.06,-.92,-.42,.42,.92,AW-.06].map(z=>at(bx(.12,AH*2-.10,.07),BX-.05,YC,z)).concat([-1.62,-.82,0,.82,1.62].map(y=>at(bx(.12,.08,AW*2-.08),BX-.05,YC+y,0))),P1,AN);
  [-1.17,-.67,.67,1.17].forEach((z,i)=>[-1.22,-.41,.41,1.22].forEach((y,j)=>{ const w=i%3?.44:.40; add(bx(.18,.66,w,.010),(i+j)%2?GP:G,BX-.06,YC+y,z,AN); fuse(row(-.26,.26,8,k=>at(bx(.034,.022,w-.07),BX-.162,YC+y+k,z)),P1,AN); }));
  add(bx(.30,2.10,.74,.02),G,BX-.11,YC+.42,0,AN); [-.62,.06,.74].forEach(y=>{ put(cy(.27,.29,.05,26),P1,BX-.275,YC+.34+y,0,AN,0,0,HP); put(cy(.245,.245,.014,24),GAP,BX-.302,YC+.34+y,0,AN,0,0,HP); fuse([.07,.14,.21].map(r=>at(tor(r,.005,5,22),BX-.310,YC+.34+y,0,0,HP)).concat([0,1,2].map(i=>at(bx(.012,.010,.48),BX-.310,YC+.34+y,0,i*PI/3))),STEEL,AN); });
  SIDES.forEach(s=>{ cable([[BX-.10,YC-1.60,s*.14],[BX-.22,YC-1.2,s*.34],[BX-.20,YC-.2,s*.44],[BX-.20,YC+1.0,s*.44],[BX-.12,YC+1.55,s*.30]],.020,RUB,AN,26); add(bx(.045,AH*2-.50,.010),TEAM,FX+.10,YC,s*(AW+.004),AN); [-1.0,0,1.0].forEach(y=>grab([FX-.0,YC+y-.12,s*AW],[FX-.0,YC+y+.12,s*AW],[0,0,s*.05],STEEL,AN)); add(bx(.20,.28,.14,.01),P1,BX+.0,.08,s*.54,AN);
    // tilt rams from the base to the back of the frame
    put(cy(.065,.065,.12,14),STEEL,-.76,.76,s*.56,T,HP); add(bx(.20,.13,.18,.01),P1,-.76,.71,s*.56,T); rod([-.76,.76,s*.56],[-.38,1.42,s*.56],.056,P1,T,14); rod([-.39,1.40,s*.56],[.09,2.24,s*.56],.036,LAMP,T,12); });
  cable([[-.30,.66,0],[-.50,1.00,0],[-.30,1.45,0],[.0,1.60,0]],.034,RUB,T,18);
  wrapCamo(HW,CB.YR+.3,5.0,1.9,.4);
}});
