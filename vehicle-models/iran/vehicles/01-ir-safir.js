// Safir: the Iranian army jeep. Long flat-sided bonnet between separate wings, slotted nose with round lamps, hard roof with a DShK 12.7 mm behind a folded shield on a ring.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-safir', nation:'Iran', name:'Safir', role:'Light scout car — 12.7 mm DShK', build(K){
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
  // CHASSIS: box rails, two live axles on leaf springs, narrow bar-tread tyres
  // =====================================================================
  const AX=[1.36,-1.26], WR=.42, WZ=.76, HW=.80, BY=1.17, YR=1.86;
  const WH=makeWheel({r:WR,w:.245,rim:.215,hub:.60,lugs:20,studs:6,wm:W,face:.035,skew:.36});
  SIDES.forEach(s=>{ add(bx(4.0,.12,.07,.008),P2,.02,.60,s*.38); AX.forEach((x,i)=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.09,.10,.10,16),W,x,WR,s*.60,undefined,HP); fuse([0,1,2,3].map(k=>at(bx(1.0-k*.2,.013,.06),x,.555-k*.014,s*.47)),STEEL); [-.48,.48].forEach(k=>add(bx(.05,.10,.10),P2,x+k,.57,s*.43)); add(bx(.09,.12,.09),STEEL,x,.47,s*.47); rod([x-.10,WR,s*.52],[x-.16,.72,s*.42],.022,STEEL,undefined,10); }); });
  AX.forEach(x=>{ put(cy(.045,.045,1.3,12),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.13,16,10),W,x,WR,.12); }); fuse([1.9,.7,-.3,-1.0,-1.9].map(x=>at(bx(.07,.10,.74),x,.60,0)),P2); add(bx(.50,.26,.34,.03),W,.35,.52,.05); rod([1.24,.44,.12],[.58,.50,.10],.025,STEEL,undefined,10); rod([.12,.50,.10],[-1.14,.44,.12],.028,STEEL,undefined,10); add(bx(.70,.10,.30,.04),SOOT,-.55,.50,-.36); rod([-.9,.50,-.38],[-2.02,.48,-.50],.024,SOOT,undefined,10); add(bx(.9,.30,.56,.05),DARK,1.35,.74,0); add(bx(.62,.24,.40,.04),P2,-.55,.52,.52);

  // =====================================================================
  // BODY: tub with cut-out arches, long bonnet, slotted grille shell, flat wings
  // =====================================================================
  const XB=-1.98, XC=.62, XN=2.02, arch=archOf(WR,.56), hw=x=>.625-.095*(x-XC)/(XN-XC), yt=x=>1.205-.055*(x-XC)/(XN-XC);
  extrude([[.60,.56],[.66,.66],[.66,BY-.02],[.60,BY],[XB,BY],[XB,.62],[XB+.05,.56],...arch(AX[1],.53).reverse()],HW*2,G,0,undefined,.010);
  skin([.60,.95,1.35,1.7,XN].map(x=>{ const w=hw(x), y=yt(x); return [x,[[.70,-w],[y-.13,-w-.004],[y-.04,-w+.03],[y-.006,-w+.10],[y+.004,0],[y-.006,w-.10],[y-.04,w-.03],[y-.13,w+.004],[.70,w]]]; }),G);
  // cowl widening from the bonnet to the tub, air scoop, bonnet strap, hinges, footman loops
  skin([.52,.62,.80].map((x,i)=>{ const w=[.80,.78,.63][i], y=[1.215,1.215,1.205][i]; return [x,[[.90,-w],[y-.07,-w],[y-.01,-w+.07],[y,0],[y-.01,w-.07],[y-.07,w],[.90,w]]]; }),G); add(bx(.012,.008,1.16),GAP,.84,1.205,0); rod([.86,1.208,0],[XN,yt(XN)+.004,0],.008,P1,undefined,8); [.92,1.86].forEach(x=>add(bx(.05,.012,.06),P1,x,yt(x)+.010,0));
  grille(.70,1.212,.0,.13,.62,4,P1); SIDES.forEach(s=>{ const g=group(1.34,1.02,s*(hw(1.34)+.004)); g.rotation.y=s*Math.atan(.095/1.4); add(bx(.74,.19,.010),GP,0,0,s*.002,g); fuse(Array.from({length:8},(_,i)=>at(bx(.026,.15,.006),-.30+i*.085,0,s*.007)),GAP,g); fuse(Array.from({length:8},(_,i)=>at(bx(.036,.15,.008),-.275+i*.085,0,s*.012,0,s*.35)),GP,g); add(bx(.05,.08,.024),STEEL,.50,.055,s*.008,g); add(bx(.05,.08,.024),STEEL,-.46,.055,s*.008,g); });
  { const x=XN; extrude([[x-.05,.64],[x+.035,.64],[x+.035,1.09],[x+.015,1.155],[x-.05,1.155]],1.26,G,0,undefined,.010); add(bx(.012,.36,.62),GAP,x+.042,.90,0); fuse(row(-.31,.31,9,z=>at(bx(.030,.36,.030),x+.052,.90,z)),P1); fuse([.72,1.08].map(y=>at(bx(.032,.024,.65),x+.052,y,0)),P1);
    SIDES.forEach(s=>{ const z=s*.455; put(cy(.112,.112,.03,24),P1,x+.045,.93,z,undefined,0,0,HP); put(lathe([[.098,.0],[.085,.022],[.045,.036],[0,.040]],22),LAMP,x+.055,.93,z,undefined,0,0,-HP); put(tor(.100,.010,6,24),STEEL,x+.060,.93,z,undefined,0,HP); fuse([-.05,.05].map(k=>at(cy(.005,.005,.22,6),x+.10,.93+k,z,HP)).concat([-.05,.05].map(k=>at(cy(.005,.005,.22,6),x+.10,.93,z+k)),[-.11,.11].map(k=>at(bx(.07,.012,.012),x+.07,.93,z+k))),STEEL); put(cy(.034,.034,.03,14),AMB,x+.045,.755,z,undefined,0,0,HP); });
    // brush guard: two hoops and cross bars in front of the grille
    const X=x+.17; fuse([-.34,.34].map(z=>rodAt(V(X,.66,z),V(X,1.10,z),.016,8)).concat([1.10].map(y=>rodAt(V(X,y,-.34),V(X,y,.34),.016,8)),[rodAt(V(X,.88,-.34),V(X,.88,.34),.012,8)],[-.34,.34].map(z=>rodAt(V(X,1.06,z),V(x+.02,1.10,z),.010,8))),P1); }
  // bumper with winch, towing eyes, plate
  extrude([[2.12,.52],[2.22,.52],[2.24,.54],[2.24,.68],[2.22,.70],[2.12,.70]],1.66,P1,0,undefined,.008); SIDES.forEach(s=>{ beam([2.14,.60,s*.38],[1.90,.60,s*.38],.10,.06,P2); [-.02,.02].forEach(k=>add(bx(.08,.09,.015,.003),STEEL,2.26,.60,s*.62+k)); put(tor(.036,.012,8,16,PI*1.35),STEEL,2.285,.575,s*.62,undefined,0,0,PI*.85); }); add(bx(.008,.08,.36),PALE,2.243,.61,0); digits('28937',.055,2.250,.61,0,HP,undefined,DARK); put(cy(.065,.065,.42,16),STEEL,2.08,.76,0,undefined,HP); fuse(row(-.16,.16,9,z=>at(tor(.066,.008,5,16),2.08,.76,z)),ROPE); [-.24,.24].forEach(z=>add(bx(.16,.17,.05,.008),P2,2.08,.77,z));
  SIDES.forEach(s=>{
    // wing: flat top rolled down in front, running back into the step
    const p=[[.70,.56],[.74,.66],[.84,.88],[.92,.99],[1.02,1.03],[1.70,1.03],[1.84,1.00],[1.94,.92],[1.98,.80]], q=p.slice().reverse().map(([x,y],i)=>[x-(i<4?.016:0)+(i>5?.014:0),y-(i>1?.016:.003)]); extrude([...p,...q],.34,G,s*.765,undefined,0); extrude([[.95,1.0],[1.72,1.0],[1.86,.94],[1.92,.82],[1.80,.82],[1.66,.88],[1.06,.88],[.90,.76],[.80,.70]],.018,P1,s*.625,undefined,0); beam([1.02,1.034,s*.930],[1.70,1.034,s*.930],.016,.016,P1); beam([.84,.885,s*.930],[1.0,1.022,s*.930],.016,.016,P1); beam([1.70,1.034,s*.930],[1.86,.990,s*.930],.016,.016,P1); add(bx(.44,.010,.24),SLIP,1.36,1.036,s*.77);
    put(cy(.007,.007,.40,8),STEEL,1.90,1.14,s*.90); put(cy(.016,.016,.025,10),PALE,1.90,1.35,s*.90); add(bx(.05,.04,.07,.008),AMB,1.76,1.045,s*.84);
    // running board, rear wing flare
    add(bx(1.30,.026,.20,.004),P1,.02,.54,s*.86); fuse(row(-.55,.60,11,x=>at(bx(.012,.010,.18),x,.558,s*.86)),STEEL); fuse([-.4,.45].map(x=>at(bx(.04,.05,.30),x,.55,s*.70)),P2);
    extrude([...arch(AX[1],.56),...arch(AX[1],.515).reverse()],.16,P1,s*.850,undefined,.008); bolts(arch(AX[1],.538).filter((_,k)=>k%2).map(([x,y])=>[x,y,s*.934]),'z',STEEL,undefined,.009); add(bx(.012,.22,.24),RUB,-1.86,.46,s*.79);
    // tub ribs, team stripe
    add(bx(2.56,.040,.010),TEAM,-.68,1.075,s*(HW+.004)); beam([.60,BY,s*HW],[XB,BY,s*HW],.018,.018,P1); });

  // =====================================================================
  // HARD TOP: upright two-pane windscreen, half doors with sliding glass, long rear side windows, flat ribbed roof
  // =====================================================================
  const X0=.58, X1=.40, XT=-1.94, RW=.735, SA=Math.atan((HW-RW)/(YR-BY)), WA=Math.atan2(X0-X1,YR-BY);
  frustum(ring([[XB,HW],[X0,HW]]),ring([[XT,RW],[X1,RW]]),BY-.002,YR,G); loft([[YR-.012,XT-.03,X1+.06,RW+.035,.05],[YR+.030,XT-.03,X1+.06,RW+.035,.05],[YR+.055,XT+.02,X1+.01,RW-.015,.05]],G,undefined,3); fuse([at(bx(X1-XT+.02,.016,.022),(X1+XT)/2,YR-.012,RW+.030),at(bx(X1-XT+.02,.016,.022),(X1+XT)/2,YR-.012,-RW-.030),at(bx(.022,.016,RW*2+.08),X1+.055,YR-.012,0)],P1); fuse(row(XT+.18,-1.20,4,x=>at(bx(.04,.012,RW*2-.16),x,YR+.056,0)).concat([at(bx(.04,.012,RW*2-.16),.20,YR+.056,0)]),GP);
  { const S=group((X0+X1)/2,(BY+YR)/2,0); S.rotation.z=WA; add(bx(.028,.56,1.40,.004),P1,.006,.0,0,S); SIDES.forEach(s=>{ add(bx(.012,.47,.63),RUB,.022,.0,s*.335,S); add(bx(.012,.43,.59),GLASS,.027,.0,s*.335,S); put(cy(.014,.016,.03,10),DARK,.03,.235,s*.30,S,0,0,HP); rod([.038,.225,s*.30],[.036,-.02,s*.46],.005,DARK,S,6); rod([.036,.10,s*.36],[.036,-.12,s*.52],.005,RUB,S,6); put(cy(.018,.018,.08,8),STEEL,-.005,-.31,s*.55,S,HP); }); bolts(row(-.62,.62,9,z=>[.022,.262,z]).concat(row(-.62,.62,9,z=>[.022,-.262,z])),'x',STEEL,S,.007); }
  SIDES.forEach(s=>{ const L=group(0,0,s*(HW+.002)), U=group(0,BY,s*HW); U.rotation.x=-s*SA;
    // front door: pressed steel, step in the front corner, sliding glass
    const lo=[[-.38,.66],[.28,.66],[.50,.86],[.50,BY],[-.38,BY]], lo2=[[-.365,.675],[.274,.675],[.485,.868],[.485,BY-.002],[-.365,BY-.002]], up=[[-.38,0],[.50,0],[.34,.65],[-.38,.65]], up2=[[-.365,0],[.483,0],[.327,.638],[-.365,.638]];
    add(cut(lo,.008),GAP,0,0,s*.002,L); add(cut(lo2,.022),G,0,0,s*.010,L); add(cut(up,.008),GAP,0,0,s*.002,U); add(cut(up2,.022),G,0,0,s*.010,U); add(cut([[-.32,.07],[.42,.07],[.295,.59],[-.32,.59]],.010),RUB,0,0,s*.022,U); add(cut([[-.295,.095],[.385,.095],[.275,.565],[-.295,.565]],.010),GLASS,0,0,s*.027,U); add(bx(.020,.49,.010),RUB,.04,.33,s*.031,U);
    add(bx(.56,.012,.010),P1,.0,.98,s*.021,L); add(bx(.56,.012,.010),P1,.0,.74,s*.021,L); digits('738',.17,.02,.86,s*.024,s>0?0:PI,L); add(bx(.11,.030,.026,.006),DARK,-.28,1.02,s*.030,L); [.78,1.02].forEach(y=>put(cy(.014,.014,.09,8),P1,y<.9?.42:.505,y,s*.016,L)); add(bx(.84,.040,.010),TEAM,.05,1.075,s*.022,L); grab([-.43,.86,0],[-.43,1.10,0],[0,0,s*.04],STEEL,L);
    // rear side window, two sliding panes; tub panel with pressed ribs
    add(cut([[-1.80,.10],[-.52,.10],[-.52,.57],[-1.76,.57]],.012),RUB,0,0,s*.006,U); [[-1.77,-1.17],[-1.14,-.55]].forEach(([a,b])=>add(cut([[a,.13],[b,.13],[b,.54],[a+(a<-1.5?.03:0),.54]],.012),GLASS,0,0,s*.011,U)); fuse([at(bx(1.36,.018,.016),-1.15,.085,s*.010),at(bx(1.32,.018,.016),-1.14,.588,s*.010)],P1,U);
    // mirror
    rod([.52,BY+.10,s*.79],[.66,BY+.16,s*1.00],.009,DARK); rod([.44,YR-.20,s*.76],[.66,YR-.26,s*1.00],.009,DARK); rod([.66,BY+.12,s*1.00],[.66,YR-.22,s*1.00],.009,DARK); add(bx(.045,.24,.15,.012),DARK,.66,1.43,s*1.00); add(bx(.005,.20,.12),GLASS,.636,1.43,s*1.00); });
  // left flank: pioneer tools; right flank: can in a cradle behind the door
  { const z=HW+.018; rod([-1.88,.86,-z],[-1.88+.0,.86,-z],.01,WOOD); }
  // tail: door with window, spare wheel on a bracket, lamps, bumperettes, cans, plate
  { const S=group((XB+XT)/2,(BY+YR)/2,0); S.rotation.z=-Math.atan2(XT-XB,YR-BY); add(bx(.020,.50,.92),RUB,-.008,0,0,S); add(bx(.020,.45,.87),GLASS,-.013,0,0,S); const x=XB-.002; add(bx(.008,.50,1.02),GAP,x,.89,0); add(bx(.022,.48,1.0),G,x-.008,.89,0); [-.44,.44].forEach(z=>add(bx(.026,.10,.05),STEEL,x-.014,.98,z));
    add(bx(.16,.30,.30,.01),P2,x-.06,.94,.06); const g=group(x-.21,.98,.06); g.rotation.y=-HP; placeWheel(WH,0,0,1,(()=>{ const q=group(0,-WR,0,g); return q; })(),0,.3); 
    extrude([[x-.10,.50],[x-.01,.50],[x-.01,.66],[x-.10,.66]],1.62,P1,0,undefined,.008); add(bx(.12,.12,.12,.01),STEEL,x-.13,.56,0); put(tor(.038,.013,8,16),STEEL,x-.20,.56,0,undefined,HP);
    SIDES.forEach(s=>{ add(bx(.05,.24,.11,.008),DARK,x-.02,.84,s*.70); [[.07,TAIL],[0,AMB],[-.07,LAMP]].forEach(([k,m])=>put(cy(.030,.030,.015,14),m,x-.050,.84+k,s*.70,undefined,0,0,HP)); }); add(bx(.008,.08,.34),PALE,x-.106,.58,.46); digits('28937',.052,x-.113,.58,.46,-HP,undefined,DARK);
    // cans on each side of the spare
    can(x-.12,.66,-.55,P1,undefined,HP); add(bx(.20,.02,.40),STEEL,x-.12,.665,-.55); fuse([at(bx(.012,.03,.40),x-.205,.84,-.55),at(bx(.20,.03,.012),x-.11,.84,-.75),at(bx(.20,.03,.012),x-.11,.84,-.35)],STEEL); }
  // roof load: net roll and bedding strapped behind the gun, team panel in front, aerial
  roll(-1.62,YR+.150,-.16,.94,.095,CANV,undefined,false,3); roll(-1.80,YR+.135,-.12,.78,.075,CANV2,undefined,false,3); fuse([-.62,.62].map(z=>rodAt(V(-1.90,YR+.14,z),V(-1.38,YR+.14,z),.010,6)).concat([-1.90,-1.38].map(x=>rodAt(V(x,YR+.14,-.62),V(x,YR+.14,.62),.010,6)),[-1.90,-1.38].flatMap(x=>[-.62,0,.62].map(z=>rodAt(V(x,YR+.03,z),V(x,YR+.14,z),.010,6)))),STEEL); cloth(.26,.54,TEAM,.24,YR+.068,-.30,undefined,0,.0015); can(-1.62,YR+.055,.46,P1,undefined,0); whip(.36,1.215,-.70,1.45);
  // tools clipped to the left side below the window: shovel and pick handle; sand channel on the right
  { const y=.945; rod([-1.02,y,-(HW+.030)],[-.52,y,-(HW+.030)],.014,WOOD); add(bx(.19,.15,.010),STEEL,-.52+.02-.0,y,-(HW+.024)); }

  // =====================================================================
  // DShK: ring over the open hatch, pedestal arm, cradle, finned barrel, folded shield with a sight slot
  // =====================================================================
  const TX=-.62, TY=YR+.055, T=group(TX,TY,0); T.userData.part='T';
  put(cy(.50,.52,.030,34),P1,TX,TY+.004,0); bolts(Array.from({length:18},(_,i)=>[TX+Math.cos(i*PI/9)*.485,TY+.020,Math.sin(i*PI/9)*.485]),'y',STEEL,undefined,.009);
  put(cy(.36,.36,.014,30),GAP,0,.050,0,T); put(tor(.42,.034,8,36),GP,0,.055,0,T,HP); put(lathe([[.385,.02],[.385,.085],[.365,.085],[.365,.02]],32),P1,0,.0,0,T); fuse(Array.from({length:12},(_,i)=>at(bx(.05,.03,.03),Math.cos(i*PI/6)*.42,.095,Math.sin(i*PI/6)*.42,0,-i*PI/6)),STEEL,T);
  // two hatch flaps standing open behind the ring
  SIDES.forEach(s=>{ const g=group(-.30,.09,s*.33,T); g.rotation.set(s*1.15,0,0); add(bx(.50,.020,.30,.006),GP,-.02,.0,s*.15,g); add(bx(.40,.026,.16),CANV2,-.02,-.018,s*.15,g); fuse([-.16,.12].map(k=>at(bx(.06,.030,.05),k,0,.0)),STEEL,g); });
  // gun arm: post at the front of the ring, fork, traverse brace
  add(bx(.22,.06,.26,.010),P1,.36,.10,0,T); put(cy(.045,.060,.24,14),P1,.36,.24,0,T); add(bx(.09,.07,.17,.008),P1,.36,.375,0,T); SIDES.forEach(s=>{ extrude([[.30,.36],[.42,.36],[.40,.53],[.32,.53]],.018,P1,s*.085,T,0); put(cy(.026,.026,.03,12),STEEL,.36,.49,s*.100,T,HP); rod([.36,.20,s*.02],[.05,.09,s*.34],.014,P1,T,8); });
  const HX=.36, HY=.49, GN=group(HX,HY,0,T); GN.userData.part='GN';
  const GM=M(0x34342f,{roughness:.55,metalness:.3}), tube=tubeIn(GN);
  put(cy(.020,.020,.19,12),STEEL,0,0,0,GN,HP); add(bx(.44,.045,.095,.006),P1,-.05,-.035,0,GN);                    // cradle
  add(bx(.56,.105,.085,.010),GM,-.17,.045,0,GN); add(bx(.30,.030,.092,.006),GM,-.13,.108,0,GN); add(bx(.14,.12,.10,.010),GM,.10,.045,0,GN); put(cy(.050,.050,.10,14),GM,-.02,.105,0,GN,HP); bolts([-.36,-.22,-.08].map(x=>[x,.060,.045]),'z',STEEL,GN,.009);
  add(bx(.05,.10,.10,.008),GM,-.465,.045,0,GN); SIDES.forEach(s=>{ rod([-.48,.075,s*.035],[-.55,.085,s*.085],.009,GM,GN,8); rod([-.48,.005,s*.035],[-.55,-.005,s*.085],.009,GM,GN,8); rod([-.55,-.02,s*.085],[-.55,.10,s*.085],.016,WOOD,GN,10); });
  tube(.16,.30,.040,.036,GM,16,.045); fuse(Array.from({length:22},(_,i)=>at(cy(.034,.034,.008,14),.30+i*.021,.045,0,0,0,HP)),GM,GN); const b1=tube(.28,1.16,.022,.018,GM,14,.045); tube(.18,.74,.013,.013,GM,10,-.012); add(bx(.035,.085,.030,.004),GM,.755,.015,0,GN);
  { const g=lathe([[.012,-.115],[.026,-.115],[.040,-.095],[.040,-.080],[.030,-.070],[.030,-.045],[.046,-.030],[.046,-.010],[.034,.0],[.034,.020],[.050,.040],[.050,.060],[.016,.060],[.012,.0]],16); const m=put(g,GM,1.20,.045,0,GN,0,0,-HP); m.name='muzzle'; m.scale.z=1; } rod([.98,.060,0],[.98,.135,0],.005,GM,GN,6); put(tor(.018,.003,5,12),GM,.98,.150,0,GN,0,HP); rod([-.30,.12,0],[-.30,.19,0],.006,GM,GN,6); put(tor(.060,.004,5,18),STEEL,-.30,.235,0,GN,0,HP); fuse([0,PI/2].map(a=>at(bx(.004,.12,.004),-.30,.235,0,a)),STEEL,GN);
  // belt box on the left with rounds climbing into the feed
  add(bx(.32,.22,.15,.010),P1,-.03,-.075,-.175,GN); add(bx(.33,.020,.16),P1,-.03,.042,-.175,GN); fuse([-.10,.10].map(k=>at(bx(.02,.10,.012),-.03+k,-.02,-.256)),STEEL,GN); add(bx(.10,.03,.10),STEEL,-.03,-.085,-.08,GN); fuse(Array.from({length:7},(_,i)=>at(cy(.010,.010,.13,8),-.02,.052+Math.sin(i/6*PI)*.038,-.16+i*.018,0,0,HP)),mats.brass,GN);
  // shield: two halves leaning back from the slot, wings swept to the rear, braces to the arm
  SIDES.forEach(s=>{ const z=[.075,.43,.62], x=[.60,.52,.18], lean=.10, pl=(za,xa,zb,xb,y0,y1,yb,m)=>{ const o=.014; const f=(x,y,z)=>V(x-lean*(y-.10)/.80,y,s*z); solid([f(xa,y0,za),f(xb,yb,zb),f(xb-o,yb,zb-.004),f(xa-o,y0,za)],[f(xa,y1,za),f(xb,y1-.05,zb),f(xb-o,y1-.05,zb-.004),f(xa-o,y1,za)],m,T); };
    pl(z[0],x[0],z[1],x[1],.13,.82,.13,G); pl(z[1]-.004,x[1]+.002,z[2],x[2],.13,.77,.22,G); const f=(x,y,z)=>[x-lean*(y-.10)/.80,y,s*z]; rod(f(x[1]+.004,.13,z[1]),f(x[1]+.004,.77,z[1]),.011,P1,T,8); rod(f(x[0]+.002,.82,z[0]),f(x[1]+.002,.77,z[1]),.010,P1,T,8); rod(f(x[1],.77,z[1]),f(x[2],.72,z[2]),.010,P1,T,8); rod(f(x[0]+.002,.13,z[0]),f(x[0]+.002,.82,z[0]),.010,P1,T,8);
    boltsN([[.20,.12],[.20,.30],[.72,.12],[.72,.30]].map(([y,q])=>V(...f(x[0]-(q-.075)*.225+.004,y,q))),V(1,.12,s*.22).normalize(),.011,T); boltsN([[.28,.35],[.64,.35]].map(([y,q])=>V(...f(.35+.006,y,.525+.004))),V(.5,.05,s*.87).normalize(),.011,T);
    rod(f(x[1]-.02,.30,.34),[.30,.12,s*.14],.012,P1,T,8); rod(f(x[1]-.02,.62,.36),[.02,.10,s*.38],.010,P1,T,8); add(bx(.03,.05,.16),P1,.565,.155,s*.17,T); beam([.44,.115,s*.10],[.60,.14,s*.13],.03,.05,P1,T); });
  add(bx(.012,.10,.15),P1,.555,.20,0,T); add(bx(.014,.05,.30),P1,.497,.83,0,T);
  wrapCamo(HW,YR+.2,2.2,3.0,1.2);
}});
