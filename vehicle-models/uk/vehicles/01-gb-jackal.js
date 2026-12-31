// Jackal 2: the SAS and reconnaissance patrol vehicle. Open 4x4 without doors or roof, tyres at the corners, tube frame carrying a .50 on a ring, every side hung with packs.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'gb-jackal', nation:'United Kingdom', name:'Jackal 2', role:'Desert patrol vehicle — ring-mounted .50 heavy machine gun', build(K){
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

  // ---------- materials: light stone with a few soft brown patches, plain stone running gear, faded canvas ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const GAP = M(0x15160f), ROPE = M(0x5a5344, {roughness:.8}), WOOD = M(0x5f4d35, {roughness:.95}), PLANK = M(0x6a5a42, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), AMB = M(0x5a3d20, {roughness:.4}), CANV = paint(0x7d6c48, {roughness:.95}), CANV2 = paint(0x6d5f40, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xd8d0bc);
  // ========== BRITISH DESERT PAINT: light stone, thin soft brown patches ==========
  const CAMO = (o={}, SAND='#b4a78b', BROWN='#80664a', OLIVE='#a39270', cover=[.17,.10], seed=11) => { const m = K.camo([SAND], Object.assign({scale:.8, seed, color:new THREE.Color(1,1,1)}, o)), cv = m.map.image, n = cv.width, c2 = cv.getContext('2d'), im = c2.getImageData(0,0,n,n), C = [SAND,BROWN,OLIVE].map(h => K.lin(h).convertLinearToSRGB()); let s = seed*7919; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const field = () => { const w = []; for(let i=0;i<=4;i++) for(let j=-5;j<=5;j++){ const q = Math.hypot(i*1.35,j); if((i||j>0) && q>1.3 && q<4.4) w.push([i,j,(.4+r())*(q<3.3?1:.45),r()*6.283]); if(i>2&&Math.abs(j)>3) w.push([i*2,j*2,.16*r(),r()*6.283]); } const t = Array.from({length:n}, (_,k) => Math.sin(k/n*Math.PI*2)), sn = k => t[((Math.round(k)%n)+n)%n], f = new Float32Array(n*n); w.forEach(([i,j,a,p]) => { const o = p/6.283*n; for(let y=0;y<n;y++) for(let x=0;x<n;x++) f[y*n+x] += a*sn(i*x+j*y+o); }); return f; };
    const mask = (f,k) => { const e = Float32Array.from(f).sort(), t = e[Math.floor(n*n*(1-k))], d = (e[Math.floor(n*n*.9)]-e[Math.floor(n*n*.1)])*.022; return f.map(v => Math.min(1,Math.max(0,(v-t)/d+.5))); }, A = mask(field(),cover[0]), B = mask(field(),cover[1]*1.35);
    for(let i=0;i<n*n;i++){ const v = .95+r()*.05, a = A[i], b = B[i]*(1-a); ['r','g','b'].forEach((k,j) => { im.data[i*4+j] = 255*v*(C[0][k]*(1-a-b)+C[1][k]*a+C[2][k]*b); }); } c2.putImageData(im,0,0); return m; };
  const G = CAMO(), GS = CAMO({flatShading:false});                                             // flat plates / rounded shapes
  const GP = CAMO({color:new THREE.Color(.87,.87,.87)}), P1 = paint('#a5987c'), P2 = paint('#7a6e57'), P3 = P2, W = paint('#8c7d60'), SLIP = paint('#6b5b43', {roughness:.98});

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
  // plain painted numbers built from strokes, x to the reader's right, standing out along z
  const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, SGP={a:[0,.5,1],d:[0,-.5,1],g:[0,0,1],b:[.28,.25,0],c:[.28,-.25,0],f:[-.28,.25,0],e:[-.28,-.25,0]};
  function num(str,h,x,y,z,ry,par,mat){ const g=group(x,y,z,par), L=[], w=h*.82; g.rotation.y=ry; [...str].forEach((c,i)=>[...SEG[c]].forEach(k=>{ const [a,b,f]=SGP[k]; L.push(at(f?bx(+(h*.68).toFixed(4),+(h*.13).toFixed(4),.006):bx(+(h*.13).toFixed(4),+(h*.56).toFixed(4),.006),(i-(str.length-1)/2)*w+a*h,b*h,0)); })); return fuse(L,mat,g); }
  const NET = paint('#6e6a48', {roughness:.98}), NET2 = paint('#8a7a55', {roughness:.98}), MTP = paint('#71694c', {roughness:.96}), MTP2 = paint('#5c5a3f', {roughness:.96}), GPMG = M(0x2c2c29,{roughness:.55,metalness:.3}), OLV = paint('#5a5c40'), ALU = M(0x85847a,{roughness:.6,metalness:.3});

  // =====================================================================
  // CHASSIS: deep box rails, long-travel suspension, big desert tyres right at the corners
  // =====================================================================
  const AX=[1.80,-1.42], WR=.53, WZ=.815;
  const WH=makeWheel({r:WR,w:.34,rim:.27,hub:.72,lugs:20,studs:10,wm:W,face:.04,skew:.40});
  SIDES.forEach(s=>{ add(bx(5.0,.17,.08,.008),P2,-.02,.83,s*.36); AX.forEach((x,i)=>placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP)); });
  AX.forEach(x=>axle(x,WR,WZ)); fuse([2.4,1.25,.4,-.5,-.9,-2.0,-2.45].map(x=>at(bx(.08,.14,.72),x,.83,0)),P2);
  // blast belly between the axles: shallow V plate
  skin([[-.88,[[.76,-.60],[.60,-.22],[.60,.22],[.76,.60],[.84,.60],[.84,-.60]]],[1.18,[[.76,-.60],[.60,-.22],[.60,.22],[.76,.60],[.84,.60],[.84,-.60]]]],P2); rod([1.6,.60,.06],[-1.2,.58,.06],.036,STEEL,undefined,10);

  // =====================================================================
  // NOSE: short sloped bonnet between flat cycle wings, open cab behind
  // =====================================================================
  const hood=x=>1.36-.26*Math.pow(Math.max(0,(x-1.15)/1.40),1.3);
  skin([1.02,1.35,1.7,2.05,2.35,2.56].map((x,i)=>{ const w=.60-.03*i, y=hood(x); return [x,[[.86,-w],[y-.10,-w],[y-.02,-w+.07],[y,0],[y-.02,w-.07],[y-.10,w],[.86,w]]]; }),G);
  { const g=group(1.62,1.293,0); g.rotation.z=-.185; panel(0,0,-.0,.62,.78,G,g); [-.24,.24].forEach(z=>grab([-.10,.02,z-.06],[-.10,.02,z+.06],[0,.03,0],STEEL,g)); }
  { const g=group(2.25,1.165,0); g.rotation.z=-.27; grille(0,.006,0,.34,.72,8,P1,g); }
  extrude([[2.54,.74],[2.62,.80],[2.62,1.08],[2.54,1.12]],.92,G,0,undefined,.010); add(bx(.012,.20,.56),GAP,2.624,.94,0); fuse(row(-.26,.26,9,z=>at(bx(.026,.20,.026),2.632,.94,z)),P1);
  // bumper, winch, tow eyes, bull bar with lamps
  add(bx(.13,.20,1.72,.02),P1,2.625,.70,0); add(bx(.012,.10,.50),GAP,2.692,.70,0); put(cy(.05,.05,.44,14),ROPE,2.66,.70,0,undefined,HP); [-.28,.28].forEach(z=>put(cy(.03,.03,.02,12),STEEL,2.69,.70,z,undefined,HP));
  SIDES.forEach(s=>{ put(tor(.045,.014,8,14),STEEL,2.68,.66,s*.70,undefined,0,HP); [-.02,.02].forEach(k=>add(bx(.05,.09,.012),STEEL,2.67,.70,s*.70+k)); light(2.60,1.10,s*.66,s,P1); add(bx(.05,.20,.05),P1,2.58,.92,s*.66); put(cy(.032,.032,.03,12),AMB,2.64,.86,s*.62,undefined,0,0,HP);
    fuse([rodAt(V(2.64,.78,s*.40),V(2.67,1.20,s*.40),.020,8),rodAt(V(2.67,1.20,s*.40),V(2.42,1.30,s*.42),.020,8),rodAt(V(2.42,1.30,s*.42),V(2.38,1.10,s*.44),.020,8)],P2); });
  fuse([rodAt(V(2.67,1.20,-.40),V(2.67,1.20,.40),.020,8)],P2);
  SIDES.forEach(s=>{
    // front cycle wings: flat plate with rolled edges, open to the wheel
    const p=[[1.10,.92],[1.16,1.10],[1.30,1.19],[2.16,1.19],[2.38,1.12],[2.50,.98]], q=p.slice().reverse().map(([x,y],i)=>[x-(i<3?.016:-.012),y-.020]); extrude([...p,...q],.44,G,s*.775,undefined,0); add(bx(.80,.010,.30),SLIP,1.72,1.196,s*.79); beam([1.30,1.185,s*.992],[2.16,1.185,s*.992],.030,.016,P1); fuse([1.32,1.74,2.14].map(x=>at(bx(.04,.05,.18),x,1.155,s*.64)),P2);
    // rear wings under the load bed, mud flaps
    extrude([[-.78,.96],[-.86,1.12],[-.98,1.20],[-1.88,1.20],[-2.02,1.12],[-2.10,.92],[-2.08,.92],[-2.0,1.10],[-1.87,1.178],[-.99,1.178],[-.88,1.10],[-.80,.96]],.40,P1,s*.79,undefined,0); add(bx(.014,.36,.34),RUB,-2.12,.74,s*.80); add(bx(.014,.26,.34),RUB,1.10,.80,s*.79); });

  // =====================================================================
  // OPEN CAB: armoured sills, dash, wheel on the right, two seats, engine deck behind
  // =====================================================================
  const HWc=.90;
  add(bx(1.98,.06,1.72),P2,.12,.86,0); extrude([[1.10,.84],[1.10,1.36],[1.00,1.40],[.90,1.38],[.86,1.20],[.86,.84]],1.24,P1,0,undefined,.010);
  SIDES.forEach(s=>{ // sill and applique armour plates with bolts, low enough to step over
    extrude([[1.10,.70],[1.08,1.06],[.72,1.06],[.66,1.12],[-.16,1.12],[-.20,1.42],[-.84,1.42],[-.84,.70]],.10,G,s*(HWc-.05),undefined,.010);
    [[.84,.60],[.24,.54],[-.50,.60]].forEach(([x,l],i)=>{ const h=i===2?.60:.30, y=i===2?1.10:.92; add(bx(l-.03,h+.02,.010),GAP,x,y,s*(HWc+.003)); add(bx(l-.05,h,.034,.006),G,x,y,s*(HWc+.018)); bolts([-1,1].flatMap(a=>[-1,1].map(b=>[x+a*(l/2-.08),y+b*(h/2-.05),s*(HWc+.037)])),'z',STEEL); });
    add(bx(1.70,.040,.010),TEAM,.12,.745,s*(HWc+.004)); fuse([at(bx(.42,.02,.16),.40,.62,s*.93),at(bx(.02,.14,.02),.22,.69,s*.90),at(bx(.02,.14,.02),.58,.69,s*.90)],STEEL);
    // seat: pan, back, head pad, harness
    const z=s*.44; add(bx(.52,.14,.50,.04),MTP2,.36,1.04,z); add(bx(.44,.16,.40,.02),P2,.36,.95,z); const b=group(.10,1.08,z); b.rotation.z=.16; add(bx(.12,.62,.48,.04),MTP2,0,.32,0,b); add(bx(.10,.20,.30,.03),MTP2,0,.74,0,b); fuse([-.12,.12].map(k=>at(bx(.012,.58,.045),.066,.32,k)),RUB,b);
    // small ballistic screen in front of each man
    const w=group(1.02,1.38,s*.34); w.rotation.z=.30; add(bx(.028,.30,.56,.004),P1,0,.15,0,w); add(bx(.034,.235,.49),GLASS,.0,.155,0,w); 
    // mirror
    rod([1.02,1.34,s*.60],[1.10,1.52,s*.99],.010,DARK); add(bx(.04,.22,.14,.012),DARK,1.10,1.60,s*.97); add(bx(.006,.18,.11),GLASS,1.078,1.60,s*.97); });
  { const g=group(.80,1.30,.44); g.rotation.z=.55; put(tor(.17,.014,8,22),DARK,0,0,0,g,HP); fuse([0,PI*2/3,PI*4/3].map(a=>at(bx(.16,.012,.022),Math.cos(a)*.08,0,Math.sin(a)*.08,0,-a)),DARK,g); rod([0,0,0],[.10,-.16,0],.018,DARK,g); }
  add(bx(.05,.16,.44),DARK,.868,1.27,.42); fuse([.30,.42,.54].map(z=>at(cy(.030,.030,.012,12),.838,1.29,z,0,0,HP)),LAMP); add(bx(.10,.20,.26,.01),OLV,.84,1.27,-.16); add(bx(.012,.13,.17),GLASS,.786,1.29,-.16); add(bx(.60,.24,.20,.02),P2,.42,1.02,0); rod([.52,1.12,.03],[.46,1.34,.05],.010,STEEL); put(new THREE.SphereGeometry(.024,10,8),RUB,.46,1.35,.05); bag(.26,1.14,0,.26,.16,.18,MTP,undefined,0,1);

  // =====================================================================
  // TUBE FRAME: roll hoops tied fore and aft, carrying the gun ring over the platform
  // =====================================================================
  const TX=-.66, TY=2.02, hp=.030, H1=x=>[[x,1.40,.84],[x,1.86,.80],[x-.0,TY-.05,.62]];
  { const L=[]; [-.10,-1.22].forEach(x=>SIDES.forEach(s=>{ const a=V(x,1.08,s*.84), b=V(x,1.78,s*.80), c=V(x,1.97,s*.60); L.push(rodAt(a,b,hp,10),rodAt(b,c,hp,10)); if(s>0) L.push(rodAt(c,V(x,1.97,-.60),hp,10)); }));
    SIDES.forEach(s=>{ L.push(rodAt(V(-.10,1.97,s*.60),V(-1.22,1.97,s*.60),hp,10),rodAt(V(-.10,1.78,s*.80),V(-1.22,1.78,s*.80),.022,8),rodAt(V(-.10,1.76,s*.80),V(-1.22,1.20,s*.84),.022,8),rodAt(V(-.10,1.78,s*.80),V(.98,1.36,s*.76),.024,8)); }); fuse(L,P1);
    fuse([[-.10,.60],[-.10,-.60],[-1.22,.60],[-1.22,-.60],[-.10,.80],[-.10,-.80],[-1.22,.80],[-1.22,-.80]].map(([x,z])=>at(new THREE.SphereGeometry(.040,10,8),x,Math.abs(z)<.7?1.97:1.78,z)),P1); }
  add(bx(.62,.05,1.10),P2,-.66,1.10,0); put(cy(.03,.03,.50,10),STEEL,-.66,1.33,0); put(cy(.19,.17,.07,16),MTP2,-.66,1.60,0);       // gunner's sling seat
  // =====================================================================
  // LOAD BED: tail engine box, side racks hung with bergens, cans, net rolls, sand ladders
  // =====================================================================
  add(bx(1.66,.08,1.36),P2,-1.86,1.20,0); add(bx(.16,.42,1.10,.02),G,-.98,1.36,0); extrude([[-2.44,.86],[-2.53,.92],[-2.53,1.44],[-2.48,1.46],[-2.42,1.40]],1.56,G,0,undefined,.010); add(bx(1.24,.36,1.06,.03),P2,-1.86,1.02,0);
  SIDES.forEach(s=>{ add(bx(1.62,.30,.045,.006),G,-1.80,1.34,s*.70); fuse([-1.05,-1.55,-2.05,-2.5].map(x=>at(bx(.05,.30,.03),x,1.34,s*.73)),P1); fuse([rodAt(V(-1.0,1.66,s*.74),V(-2.56,1.66,s*.74),.017,8)].concat([-1.0,-1.52,-2.04,-2.56].map(x=>rodAt(V(x,1.40,s*.74),V(x,1.66,s*.74),.015,8))),P2);
    louvre(-2.27,.97,s*.53,.30,.18,5,s,P2);
    // bergens hung outside the rack
    [[-1.20,.40,.46],[-1.66,.44,.50],[-2.14,.42,.46]].forEach(([x,l,h],i)=>{ const m=[MTP,OLV,MTP2][(i+(s>0?1:0))%3]; bag(x,1.24,s*.86,l,h,.25,m,undefined,0,2,.045); if(s<0) bag(x+.02,1.27,s*.955,l*.62,h*.45,.075,m,undefined,0,0); add(bx(l*.8,.05,.20),m,x,1.24+h,s*.85); });
    // sleeping mats rolled on the front plate of the platform
    roll(-.52,1.50,s*.88,.58,.075,s>0?NET2:CANV,undefined,true,2); });
  // tail: spare wheel, cans, lamps, step, plate
  { const g=group(-2.575,1.17,.30); g.rotation.y=-HP; placeWheel(WH,0,0,1,group(0,-WR,.0,g),0,.3); }
  [-.36,-.60].forEach(z=>{ can(-2.61,.94,z,OLV,undefined,HP); }); add(bx(.20,.025,.50),STEEL,-2.60,.935,-.48); fuse([at(bx(.012,.03,.50),-2.695,1.12,-.48),at(bx(.18,.03,.012),-2.61,1.12,-.73),at(bx(.18,.03,.012),-2.61,1.12,-.235)],STEEL);
  add(bx(.10,.16,1.60,.012),P1,-2.54,.74,0); SIDES.forEach(s=>{ [[.055,TAIL],[-.02,AMB]].forEach(([k,m])=>put(cy(.032,.032,.02,12),m,-2.595,.76+k,s*.68,undefined,0,0,HP)); put(tor(.04,.013,8,14),STEEL,-2.62,.70,s*.48,undefined,HP); });
  // cargo: ammunition boxes, packs, net rolls, cans and water, tied down
  bag(-1.22,1.24,-.32,.40,.42,.50,MTP,undefined,0,2,.05); bag(-1.26,1.24,.30,.44,.38,.54,OLV,undefined,.1,2,.05); [[-1.66,-.40],[-1.66,-.20],[-1.66,.0]].forEach(([x,z])=>can(x,1.24,z,P1,undefined,0)); [[-1.70,.30],[-1.70,.50]].forEach(([x,z],i)=>{ add(bx(.36,.22,.17,.012),OLV,x,1.35,z); add(bx(.36,.20,.17,.012),OLV,x+.02,1.57,z); fuse([at(bx(.10,.02,.03),x,1.685,z),at(bx(.03,.06,.012),x+.19,1.40,z)],STEEL); });
  bag(-2.10,1.24,-.26,.42,.46,.62,MTP2,undefined,.06,2,.05); bag(-2.12,1.24,.34,.40,.42,.50,MTP,undefined,-.08,2,.05); add(bx(.30,.34,1.0,.02),P2,-2.40,1.41,0); fuse([-.3,.3].map(z=>at(bx(.02,.10,.06),-2.245,1.48,z)),STEEL);
  // camouflage net bundles: lumpy rolls strapped across the top
  function netroll(x,y,l,r,m){ const g=new THREE.CylinderGeometry(r,r,l,18,14,false), p=g.attributes.position; for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getY(i), c=p.getZ(i), k=1+.12*Math.sin(b*19+a*31)*Math.cos(c*27-b*11)+.05*Math.sin(b*53+c*41); if(Math.hypot(a,c)>.01) p.setXYZ(i,a*k,b,c*k); } g.computeVertexNormals(); put(g,m,x,y,0,undefined,HP); fuse(row(-l*.34,l*.34,4,z=>at(tor(r+.012,.010,5,18),x,y,z)),RUB); }
  netroll(-2.36,1.72,1.36,.150,NET); netroll(-2.05,1.80,1.20,.125,NET2); cloth(.42,.56,TEAM,-1.24,1.672,-.30,undefined,.05,.006);
  // sand ladders along the left flank, shovel and pick on the right
  [[1,.992,ALU],[1,1.024,ALU]].forEach(([s,z,m],i)=>{ const y=1.46+i*.03, L=[]; [-.125,.125].forEach(k=>L.push(at(bx(1.42,.030,.026),-1.68,y+k,z))); row(-.66,.66,12,k=>L.push(at(bx(.024,.24,.018),-1.68+k,y,z))); fuse(L,m); });
  fuse([-1.16,-2.18].flatMap(x=>[at(bx(.035,.36,.008),x,1.47,1.042),at(bx(.035,.008,.30),x,1.65,.90)]),RUB);
  // left flank: shovel and pick over the packs' straps; tow rope looped on the bonnet, tools and rifles in the cab
  { const g=group(-1.70,1.71,-.80); rod([-.45,0,0],[.35,0,0],.016,WOOD,g); add(bx(.24,.012,.18),STEEL,.46,-.004,0,g); rod([-.4,.0,.07],[.42,0,.07],.015,WOOD,g); add(bx(.03,.03,.34),STEEL,.43,.0,.02,g); }
  cable([[2.44,1.14,-.36],[2.30,1.20,-.50],[1.80,1.34,-.50],[1.32,1.40,-.44],[1.20,1.41,-.20],[1.30,1.40,.10],[1.24,1.41,.36]],.016,ROPE,undefined,44);
  [-1,1].forEach(s=>{ const g=group(.62,1.30,s*.76); g.rotation.z=1.15; add(bx(.52,.06,.045,.006),GPMG,0,0,0,g); rod([.26,.01,0],[.50,.01,0],.010,GPMG,g); add(bx(.05,.13,.03),GPMG,-.10,-.08,0,g); add(bx(.18,.04,.04),GPMG,.02,.055,0,g); add(bx(.08,.05,.05),STEEL,-.22,-.05,0,g); });
  put(cy(.055,.055,.30,14),M(0x5e2119,{roughness:.6}),-.02,1.32,-.80); put(cy(.02,.03,.05,10),STEEL,-.02,1.49,-.80); [.95,1.25].forEach(x=>SIDES.forEach(s=>add(bx(.06,.05,.02),STEEL,x+.5,1.15,s*.60)));
  SIDES.forEach(s=>{ fuse([.70,.25,-.45].map(x=>at(bx(.04,.03,.05),x,s>0?.80:.80,s*.92)),STEEL); fuse(row(-.60,.60,7,k=>at(cy(.012,.012,.02,6),1.72+k,1.198,s*.965)),STEEL); fuse([[-.12,1.13],[.68,1.13]].map(([x,y])=>at(tor(.03,.008,6,12),x,y,s*.86,0,HP)),STEEL); });
  // aerials, smoke dischargers
  whip(-2.46,1.46,.72,1.7); whip(-.98,1.56,-.52,1.25); SIDES.forEach(s=>smoke(2.38,1.24,s*.62,s*.6,3,1,P1,undefined,.036));

  // =====================================================================
  // GPMG on the commander's swing arm (left): fixed, pointing ahead
  // =====================================================================
  { const g=group(1.14,1.66,-.46); rod([1.02,1.34,-.62],[1.08,1.60,-.46],.022,P1,undefined,10); put(cy(.026,.030,.10,12),STEEL,1.10,1.61,-.46); add(bx(.24,.035,.06),P1,.0,-.01,0,g); const t=tubeIn(g);
    add(bx(.42,.085,.055,.006),GPMG,-.10,.055,0,g); add(bx(.20,.030,.075),GPMG,-.05,.108,0,g); add(cut([[-.31,.09],[-.31,.03],[-.56,-.02],[-.56,.09]],.040),RUB,0,0,0,g); add(bx(.04,.11,.032),RUB,-.22,-.03,0,g); t(.10,.66,.014,.012,GPMG,12,.065); t(.10,.52,.010,.010,GPMG,8,.028); t(.62,.72,.018,.022,GPMG,12,.065); add(bx(.02,.05,.014),GPMG,.56,.10,0,g); fuse(row(.14,.44,8,x=>at(cy(.021,.021,.010,12),x,.065,0,0,0,HP)),GPMG,g);
    add(bx(.17,.14,.10,.01),OLV,-.02,.0,-.105,g); fuse(Array.from({length:6},(_,i)=>at(cy(.006,.006,.065,6),-.02,.075+Math.sin(i/5*PI)*.02,-.10+i*.013,0,0,HP)),mats.brass,g); }

  // =====================================================================
  // .50 HMG: ring, post, cradle, perforated jacket, ammunition box, two-piece shield
  // =====================================================================
  put(cy(.56,.56,.040,36),P1,TX,TY-.03,0).name='ringplate'; fuse([at(bx(1.16,.05,.10),TX,TY-.05,.52),at(bx(1.16,.05,.10),TX,TY-.05,-.52)],P1);
  const T=group(TX,TY,0); T.userData.part='T';
  put(cy(.40,.40,.012,30),GAP,0,.0,0,T); put(tor(.48,.038,8,36),P1,0,.030,0,T,HP); put(lathe([[.45,.0],[.45,.085],[.425,.085],[.425,.0]],32),P1,0,0,0,T); fuse(Array.from({length:14},(_,i)=>at(bx(.05,.03,.03),Math.cos(i*PI/7)*.48,.068,Math.sin(i*PI/7)*.48,0,-i*PI/7)),STEEL,T);
  add(bx(.22,.06,.28,.010),P1,.46,.08,0,T); put(cy(.045,.065,.26,14),P1,.46,.23,0,T); add(bx(.10,.06,.17,.008),P1,.46,.365,0,T); SIDES.forEach(s=>{ extrude([[.40,.36],[.52,.36],[.50,.55],[.42,.55]],.018,P1,s*.082,T,0); put(cy(.024,.024,.03,12),STEEL,.46,.50,s*.096,T,HP); rod([.46,.20,s*.02],[.12,.07,s*.44],.015,P1,T,8); });
  const GN=group(.46,.50,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), GM=GPMG;
  put(cy(.018,.018,.19,12),STEEL,0,0,0,GN,HP); add(bx(.46,.040,.095,.006),P1,-.06,-.030,0,GN); add(bx(.62,.115,.080,.008),GM,-.20,.050,0,GN); add(bx(.34,.028,.090,.006),GM,-.12,.118,0,GN); add(bx(.05,.12,.10,.008),GM,-.53,.050,0,GN); bolts([-.44,-.30,-.16,-.02].map(x=>[x,.06,.043]),'z',STEEL,GN,.008);
  SIDES.forEach(s=>{ rod([-.545,.08,s*.03],[-.63,.085,s*.075],.009,GM,GN,8); rod([-.545,.0,s*.03],[-.63,-.005,s*.075],.009,GM,GN,8); rod([-.63,-.02,s*.075],[-.63,.10,s*.075],.016,WOOD,GN,10); }); rod([-.10,.06,.045],[-.10,.06,.11],.012,GM,GN,8);
  tube(.10,.42,.036,.036,GM,16,.055); fuse([.16,.22,.28,.34].flatMap(x=>[0,1,2,3,4,5].map(i=>{ const a=i*PI/3+.3; return at(cy(.012,.012,.006,8),x,.055+Math.sin(a)*.036,Math.cos(a)*.036,Math.PI/2-a,0,0); })),GAP,GN); tube(.40,1.20,.021,.017,GM,14,.055); tube(1.16,1.30,.026,.030,GM,14,.055); add(bx(.03,.055,.012),GM,.40,.112,0,GN); add(bx(.06,.05,.05),GM,-.12,.155,0,GN); add(bx(.16,.05,.05,.01),DARK,-.10,.19,0,GN); put(cy(.022,.022,.01,12),GLASS,-.015,.19,0,GN,0,0,HP);
  add(bx(.34,.24,.17,.012),OLV,-.06,-.06,-.19,GN); add(bx(.35,.020,.18),OLV,-.06,.068,-.19,GN); add(bx(.12,.03,.12),STEEL,-.06,-.07,-.09,GN); fuse(Array.from({length:8},(_,i)=>at(cy(.010,.010,.13,8),-.05,.075+Math.sin(i/7*PI)*.035,-.18+i*.019,0,0,HP)),mats.brass,GN);
  // shield: two flat front plates leaning back, side wings, bolts
  SIDES.forEach(s=>{ const z=[.085,.46,.60], x=[.66,.60,.22], lean=.16, f=(x,y,z)=>V(x-lean*(y-.08)/.80,y,s*z), pl=(za,xa,zb,xb,y0,y1,yb,m)=>{ const o=.016; solid([f(xa,y0,za),f(xb,yb,zb),f(xb-o,yb,zb-.004),f(xa-o,y0,za)],[f(xa,y1,za),f(xb,y1-.05,zb),f(xb-o,y1-.05,zb-.004),f(xa-o,y1,za)],m,T); };
    pl(z[0],x[0],z[1],x[1],.12,.86,.12,G); pl(z[1]-.004,x[1]+.002,z[2],x[2],.12,.81,.18,G); const e=(...a)=>f(...a).toArray(); rod(e(x[1]+.004,.12,z[1]),e(x[1]+.004,.81,z[1]),.011,P1,T,8); rod(e(x[0]+.002,.86,z[0]),e(x[1]+.002,.81,z[1]),.010,P1,T,8); rod(e(x[1],.81,z[1]),e(x[2],.76,z[2]),.010,P1,T,8); rod(e(x[0]+.002,.12,z[0]),e(x[0]+.002,.86,z[0]),.010,P1,T,8);
    boltsN([[.20,.14],[.20,.34],[.74,.14],[.74,.34]].map(([y,q])=>f(x[0]-(q-.085)*.16+.004,y,q)),V(1,.2,s*.16).normalize(),.011,T); rod(e(x[1]-.02,.30,.36),[.34,.08,s*.34],.013,P1,T,8); rod(e(x[1]-.02,.62,.40),[.02,.08,s*.48],.012,P1,T,8); beam([.52,.10,s*.10],[.66,.13,s*.16],.03,.05,P1,T); });
  add(bx(.014,.05,.32),P1,.505,.86,0,T); add(bx(.012,.14,.17),P1,.632,.19,0,T);
  num('27',.20,-.52,1.20,HWc+.040,0,undefined,M(0x3b352a)); num('27',.20,-.52,1.20,-HWc-.040,PI,undefined,M(0x3b352a));
  wrapCamo(HWc,TY,2.6,1.3,2.1);
}});
