// Aras gun truck: Iranian 4x4 army pickup with a twin ZU-23 cannon on a remote-controlled mount in the bed, electro-optic sight between the drums, no crew at the gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-zu23', nation:'Iran', name:'Aras ZU-23', role:'Anti-aircraft pickup — twin 23 mm', build(K){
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
  // CHASSIS: pickup frame, two driven axles, wide bar-tread tyres
  // =====================================================================
  const AX=[1.78,-1.50], WR=.455, WZ=.86, HW=.96, BY=1.20, YR=1.98, FL=1.00;
  const WH=makeWheel({r:WR,w:.30,rim:.235,hub:.66,lugs:20,studs:6,wm:W,face:.040,skew:.38});
  SIDES.forEach(s=>{ add(bx(5.0,.15,.08,.008),P2,-.05,.68,s*.46); bolts(row(-2.4,2.3,20,x=>[x,.70,s*.504]),'z',STEEL,undefined,.010); AX.forEach((x,i)=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.10,.12,.12,16),W,x,WR,s*.66,undefined,HP); fuse([0,1,2,3,4].map(k=>at(bx(1.2-k*.2,.014,.07),x,.615-k*.015,s*.54)),STEEL); [-.58,.58].forEach(k=>add(bx(.06,.12,.12),P2,x+k,.63,s*.50)); add(bx(.10,.15,.10),STEEL,x,.53,s*.54); rod([x-.12,WR,s*.58],[x-.18,.84,s*.48],.026,STEEL,undefined,10); }); });
  AX.forEach(x=>{ put(cy(.055,.055,1.5,12),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.155,16,10),W,x,WR,.12); }); fuse([2.3,1.0,0,-.9,-2.1,-2.5].map(x=>at(bx(.08,.12,.90),x,.68,0)),P2); add(bx(.60,.30,.40,.03),W,.55,.60,.05); rod([1.64,.48,.12],[.84,.58,.10],.030,STEEL,undefined,10); rod([.26,.58,.10],[-1.36,.48,.12],.034,STEEL,undefined,10); add(bx(1.0,.34,.70,.05),DARK,1.80,.84,0); add(bx(.80,.28,.46,.04),P2,-.55,.60,.60); add(bx(.70,.12,.32,.04),SOOT,-.60,.55,-.46); rod([-.95,.55,-.50],[-2.62,.52,-.62],.028,SOOT,undefined,10);

  // =====================================================================
  // BODY: broad flat bonnet, upright slotted nose with square lamps, square flared wings, single cab
  // =====================================================================
  const XB=-.52, XC=.98, XN=2.62, NY=1.12, arch=archOf(WR,.62), AR=.565;
  // front half: sides with the wheel cut out, bonnet with a raised centre
  extrude([[2.48,.70],[XN,.76],[XN,NY],[2.56,NY+.045],[XC,BY],[XB,BY],[XB,.62],...arch(AX[0],AR).reverse()],HW*2,G,0,undefined,.014);
  { const S=group((XC+2.56)/2,(BY+NY+.045)/2,0); S.rotation.z=-Math.atan2(BY-NY-.045,2.56-XC); extrude([[-.70,-.01],[.70,-.01],[.64,.035],[-.70,.050]],1.02,G,0,S,.012); [-.62,.62].forEach(z=>add(bx(1.50,.010,.012),GAP,0,.004,z*1.13,S)); add(bx(.010,.010,1.42),GAP,-.755,.004,0,S); grille(-.10,.048,0,.30,.50,6,P1,S); SIDES.forEach(s=>{ grab([.52,.030,s*.30],[.52,.030,s*.46],[0,.03,0],STEEL,S); add(bx(.07,.03,.05),STEEL,.68,.012,s*.62,S); add(bx(.40,.008,.18),SLIP,.0,.006,s*.84,S); }); }
  { const x=XN+.014; add(bx(.020,.30,1.42,.004),P1,x+.004,.945,0); add(bx(.010,.24,1.36),GAP,x+.012,.945,0); fuse(row(-.62,.62,15,z=>at(bx(.030,.24,.034),x+.022,.945,z)),P1); add(bx(.034,.050,1.40),P1,x+.022,.945,0);
    SIDES.forEach(s=>{ const z=s*.80; add(bx(.03,.22,.24,.006),P1,x+.006,.945,z); add(bx(.012,.18,.20),STEEL,x+.022,.945,z); add(bx(.012,.15,.17),LAMP,x+.029,.945,z); fuse([-.04,.04].map(k=>at(cy(.006,.006,.25,6),x+.055,.945+k,z,HP)).concat([-.12,.12].map(k=>at(bx(.06,.10,.010),x+.028,.945,z+k))),STEEL); add(bx(.05,.06,.12,.006),AMB,x-.0,1.075,z); }); }
  // steel bumper with a bull bar, winch window, towing eyes, plate
  extrude([[2.60,.50],[2.80,.50],[2.86,.58],[2.86,.74],[2.82,.78],[2.60,.78]],1.94,P1,0,undefined,.010); add(bx(.012,.13,.54),GAP,2.866,.67,0); put(cy(.050,.050,.46,14),STEEL,2.835,.67,0,undefined,HP); fuse(row(-.2,.2,11,z=>at(tor(.048,.008,5,14),2.835,.67,z)),ROPE);
  { const X=2.84; fuse([-.52,.52].flatMap(z=>[rodAt(V(X,.77,z),V(X-.01,1.20,z),.024,10),rodAt(V(X-.01,1.18,z),V(XN,1.10,z),.016,8)]).concat([rodAt(V(X-.01,1.20,-.52),V(X-.01,1.20,.52),.024,10),rodAt(V(X,.98,-.90),V(X,.98,.90),.019,8)],[-.90,.90].map(z=>rodAt(V(X,.98,z),V(X,.77,z),.019,8))),P1); [-.28,.28].forEach(z=>{ put(cy(.075,.075,.07,18),DARK,X+.01,1.285,z,undefined,0,0,HP); put(cy(.066,.066,.012,18),LAMP,X+.048,1.285,z,undefined,0,0,HP); }); }
  add(bx(.010,.09,.40),PALE,2.866,.555,0); digits('28937',.06,2.875,.555,0,HP,undefined,DARK); SIDES.forEach(s=>{ [-.022,.022].forEach(k=>add(bx(.09,.10,.016,.003),STEEL,2.885,.62,s*.66+k)); put(tor(.040,.013,8,16,PI*1.35),STEEL,2.915,.59,s*.66,undefined,0,0,PI*.85); beam([2.64,.64,s*.46],[2.40,.68,s*.46],.12,.07,P2); });
  SIDES.forEach(s=>{ // square front flare, mud flap, side step
    extrude([...arch(AX[0],AR+.05),...arch(AX[0],AR-.012).reverse()],.14,P1,s*(HW+.040),undefined,.010); bolts(arch(AX[0],AR+.02).filter((_,k)=>k%2).map(([x,y])=>[x,y,s*(HW+.112)]),'z',STEEL,undefined,.010); add(bx(.014,.24,.28),RUB,1.18,.52,s*.88);
    add(bx(1.40,.030,.20,.004),SLIP,.28,.56,s*1.0); fuse([-.3,.85].map(x=>at(bx(.05,.05,.40),x,.58,s*.78)),P2); rod([-.42,.57,s*1.105],[.98,.57,s*1.105],.016,STEEL); louvre(1.08+.0,1.02,s*(HW+.012),.17,.14,4,s,P1); });

  // cab: single row, raked two-pane screen, flat roof with a visor
  const X0=.98, X1=.58, XT=-.50, RW=.86, SA=Math.atan((HW-RW)/(YR-BY)), WA=Math.atan2(X0-X1,YR-BY);
  frustum(ring([[XB,HW],[X0,HW]]),ring([[XT,RW],[X1,RW]]),BY-.002,YR,G); loft([[YR-.012,XT-.02,X1+.03,RW+.018,.06],[YR+.025,XT-.02,X1+.03,RW+.018,.06],[YR+.060,XT+.05,X1-.06,RW-.06,.06]],G,undefined,3); fuse(row(XT+.18,X1-.22,4,x=>at(bx(.05,.012,RW*2-.30),x,YR+.062,0)),GP); put(bx(.18,.014,RW*2-.06),P1,X1+.10,YR+.006,0,undefined,0,0,-.22);
  { const S=group((X0+X1)/2,(BY+YR)/2,0); S.rotation.z=WA; add(bx(.026,.76,1.66,.004),RUB,.002,.0,0,S); SIDES.forEach(s=>{ add(bx(.012,.67,.76),GLASS,.018,.0,s*.405,S); put(cy(.016,.018,.03,10),DARK,.02,-.37,s*.50,S,0,0,HP); rod([.032,-.36,s*.50],[.030,-.02,s*.26],.007,DARK,S,6); rod([.028,-.20,s*.42],[.028,.14,s*.16],.006,RUB,S,6); }); add(bx(.018,.76,.05),G,.012,0,0,S); }
  SIDES.forEach(s=>{ const L=group(0,0,s*(HW+.002)), U=group(0,BY,s*HW); U.rotation.x=-s*SA;
    const lo=[[-.34,.68],[.88,.68],[.90,.90],[.90,BY],[-.34,BY]], up=[[-.34,0],[.90,0],[.565,.72],[-.34,.72]], ins=(p,d)=>{ const cx=p.reduce((a,q)=>a+q[0],0)/p.length, cy0=p.reduce((a,q)=>a+q[1],0)/p.length; return p.map(([x,y])=>[x-Math.sign(x-cx)*d,y-Math.sign(y-cy0)*d]); };
    add(cut(lo,.008),GAP,0,0,s*.002,L); add(cut(ins(lo,.014),.024),G,0,0,s*.011,L); add(cut(up,.008),GAP,0,0,s*.002,U); add(cut(ins(up,.014),.024),G,0,0,s*.011,U); add(cut([[-.27,.06],[.78,.06],[.52,.66],[-.27,.66]],.010),RUB,0,0,s*.024,U); add(cut([[-.245,.085],[.735,.085],[.50,.635],[-.245,.635]],.010),GLASS,0,0,s*.029,U); add(bx(.022,.55,.010),RUB,.42,.36,s*.033,U);
    fuse([.80,1.00].map(y=>at(bx(1.0,.014,.010),.27,y,s*.023)),P1,L); add(bx(.14,.040,.028,.006),DARK,-.20,1.13,s*.032,L); [.80,1.08].forEach(y=>put(cy(.016,.016,.10,8),P1,.915,y,s*.018,L)); add(bx(1.18,.042,.010),TEAM,.28,1.060,s*.025,L); digits('738',.15,.28,.90,s*.027,s>0?0:PI,L); grab([-.41,.92,0],[-.41,1.16,0],[0,0,s*.04],STEEL,L);
    rod([.92,BY+.10,s*.94],[1.08,BY+.18,s*1.16],.010,DARK); rod([.68,YR-.16,s*.87],[1.08,YR-.24,s*1.16],.010,DARK); rod([1.08,BY+.14,s*1.16],[1.08,YR-.20,s*1.16],.010,DARK); add(bx(.05,.30,.17,.012),DARK,1.08,1.56,s*1.16); add(bx(.005,.26,.14),GLASS,1.053,1.56,s*1.16); });
  add(bx(.020,.44,1.30),RUB,XT-.012,1.66,0); add(bx(.020,.38,1.24),GLASS,XT-.017,1.66,0); fuse(row(-.5,.5,6,z=>at(cy(.008,.008,.42,6),XT-.035,1.66,z)).concat([1.47,1.85].map(y=>at(cy(.008,.008,1.2,6),XT-.035,y,0,HP))),STEEL);
  // roof: team panel, lamp bar, horn, raised air intake up the right screen post, aerial on the wing
  cloth(.44,.62,TEAM,.02,YR+.078,.0,undefined,0,.002); [-.74,0,.74].forEach(z=>add(bx(.07,.04,.09,.010),AMB,.46,YR+.072,z)); whip(-.36,YR+.03,-.68,1.45); whip(1.12,1.19,-.84,1.2);
  put(cy(.045,.045,.96,14),DARK,.80,1.62,1.02,undefined,0,0,.45); put(cy(.050,.050,.20,14),DARK,1.06,1.16,1.00); put(cy(.075,.075,.13,16),DARK,.58,2.11,1.02); put(cy(.050,.075,.05,16),DARK,.58,2.20,1.02); add(bx(.05,.03,.18),STEEL,.63,1.94,.94);

  // =====================================================================
  // BED: low ribbed sides, tail gate, lockers, ready ammunition
  // =====================================================================
  const B0=-.60, B1=-2.72, BW=.98, TOP=FL+.40, LB=B0-B1, MX=(B0+B1)/2;
  add(bx(LB,.06,BW*2-.04),P1,MX,FL-.03,0); fuse(row(-.8,.8,9,z=>at(bx(LB-.06,.012,.05),MX,FL+.004,z)),P2); fuse(row(B0-.1,B1+.1,6,x=>at(bx(.07,.20,1.7),x,.86,0)),P2); add(bx(.04,.42,BW*2-.02,.008),G,B0,FL+.18,0); fuse([-.95,.95].map(z=>rodAt(V(B0-.02,FL,z),V(B0-.02,TOP+.0,z),.022,8)),P1);
  SIDES.forEach(s=>{ const z=s*BW, a=arch(AX[1],AR); extrude([[B0,.72],[B0,TOP],[B1,TOP],[B1,.72],...a.map(([x,y])=>[x,Math.max(y,.72)]).reverse()],.045,G,z,undefined,.006); add(bx(LB+.02,.045,.075,.008),P1,MX,TOP,z); fuse(row(B0-.12,B1+.12,8,x=>at(bx(.05,.24,.022),x,TOP-.16,z+s*.026)),G); add(bx(LB-.05,.042,.010),TEAM,MX,1.060,s*(BW+.030)); fuse(row(B0-.2,B1+.2,4,x=>at(tor(.028,.008,6,12),x,TOP-.05,z+s*.034)),STEEL);
    extrude([...arch(AX[1],AR+.05),...arch(AX[1],AR-.012).reverse()],.15,P1,s*(BW+.035),undefined,.010); bolts(arch(AX[1],AR+.02).filter((_,k)=>k%2).map(([x,y])=>[x,y,s*(BW+.112)]),'z',STEEL,undefined,.010); add(bx(.014,.26,.28),RUB,-2.14,.52,s*.88); add(bx(1.2,.26,.36,.04),DARK,AX[1],FL+.02,s*.80); });
  { const g=group(B1,0,0); add(bx(.045,.40,BW*2-.10,.008),G,0,FL+.18,0,g); fuse(row(-.75,.75,6,z=>at(bx(.022,.30,.05),-.028,FL+.18,z)).concat([.02,.34].map(k=>at(bx(.022,.04,BW*2-.14),-.028,FL+k,0))),G,g); SIDES.forEach(s=>{ add(bx(.03,.10,.05),STEEL,-.03,TOP-.06,s*.90,g); cable([[-.02,TOP-.06,s*.86],[-.04,FL+.18,s*.80],[-.03,FL+.02,s*.86]],.007,STEEL,g,12); add(bx(.05,.24,.10,.008),DARK,-.03,.84,s*.90,g); [[.07,TAIL],[0,AMB],[-.07,LAMP]].forEach(([k,m])=>add(bx(.012,.055,.08),m,-.060,.84+k,s*.90,g)); }); digits('738',.18,-.044,FL+.18,.0,-HP,g); }
  add(bx(.10,.16,1.9,.008),P1,B1-.04,.64,0); add(bx(.012,.09,.40),PALE,B1-.096,.65,.38); digits('28937',.06,B1-.105,.65,.38,-HP,undefined,DARK); add(bx(.12,.12,.12,.01),STEEL,B1-.12,.63,0); put(tor(.040,.014,8,16),STEEL,B1-.19,.63,0,undefined,HP); [-.62,.62].forEach(z=>hook(B1-.08,.62,z,-1,P2));
  // ammunition boxes and cans against the bulkhead, net roll across the tail
  SIDES.forEach(s=>{ [0,1].forEach(i=>{ const y=FL+.012+i*.21; add(bx(.24,.20,.46,.010),i?P1:P2,B0-.17,y+.10,s*.66); fuse([at(bx(.25,.014,.47),B0-.17,y+.165,s*.66),at(bx(.014,.05,.10),B0-.295,y+.12,s*.66)],STEEL); }); }); roll(-2.56,FL+.12,.0,1.5,.10,CANV,undefined,false,4); can(-2.33,FL,.80,P1,undefined,0); 

  // =====================================================================
  // TWIN ZU-23 ON A REMOTE MOUNT: turntable, box pedestal, drive units, sight ball, two long guns with their drums outboard
  // =====================================================================
  const TX=-1.62, T=group(TX,FL,0); T.userData.part='T';
  put(cy(.60,.63,.05,36),P1,TX,FL+.022,0); bolts(Array.from({length:16},(_,i)=>[TX+Math.cos(i*PI/8)*.575,FL+.052,Math.sin(i*PI/8)*.575]),'y',STEEL,undefined,.012); put(cy(.50,.50,.05,34),GAP,0,.065,0,T); put(cy(.53,.55,.09,34),G,0,.125,0,T);
  // pedestal: tapered welded column with doors, cable gland, slip-ring drum
  frustum(ring([[-.34,.27],[.26,.27]]),ring([[-.24,.20],[.18,.20]]),.165,.80,G,T); add(bx(.52,.07,.52,.010),P1,-.03,.82,0,T); SIDES.forEach(s=>{ const q=group(-.05,.46,s*.243,T); q.rotation.x=-s*.11; add(bx(.34,.44,.010),GAP,0,0,0,q); add(bx(.32,.42,.018),GP,0,0,s*.004,q); fuse([-.12,.12].map(k=>at(bx(.05,.03,.014),k,.17,s*.016)),STEEL,q); });
  [-.12,.0,.12].forEach(z=>cable([[-.32,.24,z],[-.46,.34,z*1.2],[-.44,.70,z*1.3],[-.26,.92,z]],.014,RUB,T,18));
  // control cabinet and battery on the turntable's back, folded gas struts
  add(bx(.26,.38,.50,.012),P1,-.50,.36,0,T); fuse(row(-.17,.17,8,k=>at(bx(.014,.20,.018),-.634,.38,k)),GAP,T); add(bx(.10,.09,.12,.01),STEEL,-.55,.59,.14,T); add(bx(.50,.05,.50),P2,-.38,.165,0,T);
  // yoke with two cheeks and the elevation drives
  const HX=.02, HY=1.24; SIDES.forEach(s=>{ extrude([[-.24,.84],[.20,.84],[.12,1.22],[.07,1.31],[-.03,1.31],[-.12,1.20]],.045,G,s*.185,T,.006); beam([-.20,.86,s*.215],[-.08,1.22,s*.215],.03,.03,P1,T); put(cy(.080,.080,.05,20),P1,HX,HY,s*.225,T,HP); bolts(Array.from({length:6},(_,i)=>[HX+Math.cos(i*PI/3)*.060,HY+Math.sin(i*PI/3)*.060,s*.252]),'z',STEEL,T,.008); }); add(bx(.18,.16,.12,.01),P1,-.16,.95,.0,T); put(cy(.055,.055,.22,16),STEEL,-.02,.93,0,T,HP);
  { const g=new THREE.TorusGeometry(.26,.016,6,18,1.5); put(g,STEEL,HX,HY,.12,T,0,0,-2.4); }
  const GN=group(HX,HY,0,T); GN.userData.part='GN';
  const GM=M(0x34342f,{roughness:.55,metalness:.3}); put(cy(.045,.045,.98,16),STEEL,0,0,0,GN,HP); add(bx(.44,.10,.30,.012),G,-.02,.0,0,GN); add(bx(.70,.055,.62,.008),P1,.02,-.075,0,GN); [.26,-.26].forEach(x=>add(bx(.07,.09,.78,.008),P1,x+.02,-.06,0,GN));
  // electro-optic sight on its own mast between the guns: camera ball, laser window, hood
  put(cy(.040,.050,.14,14),P1,-.02,.11,0,GN); add(bx(.32,.23,.27,.022),GP,.0,.28,0,GN); add(bx(.34,.018,.30),P1,.02,.405,0,GN); put(cy(.062,.062,.04,20),DARK,.165,.305,-.060,GN,0,0,HP); put(cy(.052,.052,.012,20),GLASS,.188,.305,-.060,GN,0,0,HP); put(cy(.036,.036,.04,16),DARK,.165,.310,.070,GN,0,0,HP); put(cy(.028,.028,.012,16),GLASS,.188,.310,.070,GN,0,0,HP); add(bx(.03,.05,.12),GLASS,.158,.205,.02,GN); cable([[-.15,.25,.05],[-.30,.20,.05],[-.28,.02,.03],[-.18,-.02,0]],.012,RUB,GN,14);
  const GZ=.34, L0=.42, L1=2.24;                                                                         // gun spacing, barrel root and muzzle
  SIDES.forEach(s=>{ const z=s*GZ, tube=tubeIn(GN,.02,z);
    add(bx(.78,.135,.115,.010),GM,-.10,.02,z,GN); add(bx(.34,.040,.125,.006),GM,.02,.100,z,GN); add(bx(.18,.100,.095,.008),GM,-.55,.02,z,GN); put(cy(.036,.036,.10,12),STEEL,-.68,.02,z,GN,0,0,HP); tube(.29,.46,.060,.052,GM,18); fuse([.33,.40].map(x=>at(tor(.056,.007,5,18),x,.02,z,0,HP)),STEEL,GN); bolts([-.40,-.24,-.08,.08,.22].map(x=>[x,.05,z+s*.060]),'z',STEEL,GN,.009);
    tube(L0,1.20,.036,.031,GM,16); tube(1.18,L1-.24,.029,.024,GM,16); tube(.40,.92,.014,.014,GM,10,-.045); add(bx(.05,.085,.040,.005),GM,.94,-.012,z,GN); add(bx(.10,.035,.030,.004),GM,.62,.062,z,GN); grab([.52,.06,z],[.76,.06,z],[0,.055,0],GM,GN);
    // conical flash hider, flared and slotted
    { const g=lathe([[.012,-.30],[.030,-.30],[.037,-.28],[.037,-.25],[.032,-.24],[.032,-.21],[.058,-.03],[.061,0],[.052,0],[.030,-.16],[.012,-.18]],18); const m=put(g,GM,L1,.02,z,GN,0,0,-HP); m.name='muzzle'; fuse([0,1,2,3,4].map(i=>{ const a=i/5*PI*2; return at(bx(.10,.012,.012),L1-.10,.02+Math.cos(a)*.046,z+Math.sin(a)*.046,a,0,0); }),STEEL,GN); }
    // large belt drum box outboard, curved feed chute, empty-case chute below
    const bz=s*(GZ+.275); add(bx(.50,.36,.24,.018),G,-.06,-.03,bz,GN); add(bx(.515,.024,.255),P1,-.06,.155,bz,GN); fuse([-.17,.17].flatMap(k=>[at(bx(.03,.37,.250),-.06+k,-.03,bz)]),P1,GN); locker(-.06,-.03,bz+s*.122,.26,.28,s,GP,GN,1); grab([-.14,.168,bz],[.02,.168,bz],[0,.04,0],STEEL,GN); add(bx(.40,.05,.30),P1,-.06,-.225,s*(GZ+.20),GN); beam([-.06,-.20,s*.28],[-.06,-.08,s*.24],.05,.30,P1,GN);
    // feed: rounds in a flexible steel chute arching from the box lid down into the receiver
    { const c=s*(GZ+.150), arcP=k=>{ const a=.12+k*(PI-.24); return [.135+Math.sin(a)*.085,c+s*Math.cos(a)*.125,a]; }; fuse(Array.from({length:9},(_,i)=>{ const [y,q,a]=arcP(i/8); return at(bx(.20,.020,.040),.02,y,q,s*(a-HP)); }),STEEL,GN); fuse(Array.from({length:8},(_,i)=>{ const [y,q]=arcP((i+.5)/8); return at(cy(.013,.013,.26,8),.03,y+.012,q,0,0,HP); }),mats.brass,GN); }
    cable([[-.30,-.05,s*.20],[-.46,-.02,s*.24],[-.60,.05,s*.30]],.011,RUB,GN,12); });
  // muzzle-end brace that ties the two barrels together, cocking cable drums at the back
  add(bx(.045,.030,.62),P1,.98,.02,0,GN); SIDES.forEach(s=>put(cy(.046,.046,.05,16),P1,.98,.02,s*GZ,GN,0,0,HP)); rod([.98,.02,0],[.22,-.03,0],.018,P1,GN,10);
  wrapCamo(HW,YR+.2,2.6,.9,.2);
}});
