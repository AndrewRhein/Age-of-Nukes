// Skyranger 30 on Boxer: air-defence turret on an 8x8 carrier. Tall unmanned turret with cut corners, flat radar panel on each corner, 30 mm revolver cannon, four-missile box on the left flank.
// T: turret on its axis (-1.30, 2.38, 0). GN: trunnion, child of T at (.62, .88, 0) -> world (-.68, 3.26, 0). MUZZLE: GN (3.63, 0, 0) -> world (2.95, 3.26, 0). Missile box mouths: T (.18, 1.12, -1.38).
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'de-skyranger30', nation:'Germany', name:'Skyranger 30', role:'Air-defence vehicle with a 30 mm airburst cannon and flat radar panels (8×8)', build(K){
  // German three-tone camouflage (bronze green, leather brown, tar black)
  // DE.G (flat faces) / DE.GS (round parts) = camouflaged steel, DE.GREEN / DE.BROWN = small single-colour fittings.
  // DE.project() is the LAST line of build(K): patches run on from roof to wall to skirt. One tile covers 9 m.
  const DE = (() => { const {THREE,M,raw,GRAIN} = K, GRN=[55,64,46], BRN=[75,60,49], BLK=[33,34,32], N=512, TILE=9;
    let s=4177; const r=()=>(s=(s*16807)%2147483647)/2147483647, sm=t=>t*t*(3-2*t), cl=t=>Math.min(1,Math.max(0,t));
    const field=(a,b)=>{ const L=Array.from({length:a*b},r); return (x,y)=>{ const u=x/N*a, v=y/N*b, i=Math.floor(u), j=Math.floor(v), p=sm(u-i), q=sm(v-j), k=(c,d)=>L[((d%b)+b)%b*a+((c%a)+a)%a]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const f1=field(6,7), m1=field(13,15), f2=field(7,6), m2=field(15,13), edge=field(48,48), tone=field(20,20), cv=document.createElement('canvas'); cv.width=cv.height=N;
    const g=cv.getContext('2d'), im=g.createImageData(N,N);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const e=edge(x,y)*.04, a=sm(cl((f1(x,y)*.76+m1(x,y)*.2+e-.515)/.02)), b=sm(cl((f2(x,y)*.76+m2(x,y)*.2+e-.606)/.02)), w=.94+.09*tone(x,y)+.03*r(), i=(y*N+x)*4;
      for(let k=0;k<3;k++){ const c=GRN[k]+(BRN[k]-GRN[k])*a; im.data[i+k]=(c+(BLK[k]-c)*b)*w; } im.data[i+3]=255; }
    g.putImageData(im,0,0);
    const tex=new THREE.CanvasTexture(cv); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.encoding=THREE.sRGBEncoding; tex.anisotropy=4; tex.repeat.set(1/TILE,1/TILE);
    const mk=(map,c,o)=>{ const m=M(0xffffff,Object.assign({map,vertexColors:true},o)); m.color.copy(raw(c)); m.userData.ao=true; return m; }, rgb=a=>(a[0]<<16)+(a[1]<<8)+a[2];
    function project(){ const v=new THREE.Vector3(); K.root.updateMatrixWorld(true); K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==tex) return; const q=o.geometry=o.geometry.clone(), p=q.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); uv[i*2]=v.x-v.y*.9; uv[i*2+1]=v.z-v.y*.9; } q.setAttribute('uv',new THREE.BufferAttribute(uv,2)); }); }
    return {tex, project, G:mk(tex,0xffffff,{}), GS:mk(tex,0xffffff,{flatShading:false}), GREEN:mk(GRAIN,rgb(GRN),{}), BROWN:mk(GRAIN,rgb(BRN),{})}; })();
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
  const G = DE.G, GP = DE.G, P1 = DE.GREEN, P2 = P1, W = DE.GREEN, PS = DE.GS, SLIP = paint('#33352c', {roughness:.98});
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

  // =====================================================================
  // HULL: Boxer. Drive module with a long flat nose, tall mission module behind a clear joint, big plain armour panels
  // =====================================================================
  const AX=[2.70,1.24,-.84,-2.30], WR=.66, WZ=1.225, AR=.70, YB=.86, YL=1.48, YR=2.38, HW=1.37, RW=1.23, XT=-3.82, LEAN=(HW-RW)/(YR-YL), SA=Math.atan(LEAN);
  const XN=3.90, XG=1.72, XK=2.30, YK=2.12, YN=1.46, arch=archOf(WR,YB), sZ=y=>HW-LEAN*(y-YL), side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; }, low=(x,y,sd)=>group(x,y,sd*HW);
  const tap=x=>1-.24*Math.pow(Math.max(0,(x-3.0)/.94),1.1), bend=m=>{ const p=m.geometry.attributes.position; for(let i=0;i<p.count;i++) p.setZ(i,(p.getZ(i)+m.position.z)*tap(p.getX(i)+m.position.x)-m.position.z); m.geometry.computeVertexNormals(); return m; };
  const S1=(YR-YK)/(XK-XG), S2=(YK-YN)/(XN-XK), yG=x=>x<XK?YR-(x-XG)*S1:YK-(x-XK)*S2, A1=Math.atan(S1), A2=Math.atan(S2), glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-(x<XK?A1:A2); return g; };
  bend(extrude([[3.50,.94],[XN-.04,1.20],[XN-.04,YN-.01],[3.72,yG(3.72)-.02],[3.0,YL],[XT,YL],[XT,1.04],[XT+.18,YB],...AX.slice().reverse().flatMap(x=>arch(x,AR).reverse()),[3.46,YB]],HW*2,G,0,undefined,0));
  frustum(ring([[-3.40,.30],[2.9,.30],[3.3,.24]]),ring([[-3.72,.70],[3.2,.70],[3.6,.58]]),.52,1.14,G); add(bx(6.9,.34,1.60),DARK,-.10,1.28,0);
  { const S=x=>{ const y=Math.min(YR,yG(x)), t=tap(x), w=sZ(Math.max(y,YL-.06))*t, b=Math.min(YL,y-.03), wb=(y>YL?HW:Math.min(HW,sZ(y)))*t; return [x,[[b,-Math.max(wb,w)],[y-.02,-w],[y,-w+.03],[y,w-.03],[y-.02,w],[b,Math.max(wb,w)]]]; }; skin([XG,XK,3.0,3.25,3.5,3.7,XN-.02].map(S),G); }
  const RL=.12; frustum(ring([[XT,HW],[XG+.01,HW]]),ring([[XT+RL,RW],[XG+.01,RW]]),YL,YR,G);
  frustum(ring([[3.28,.72],[3.76,.66]]),ring([[3.28,1.0],[XN-.04,1.0]]),.80,1.24,G);
  SIDES.forEach(sd=>{ beam([XT,YL,sd*HW],[3.0,YL,sd*HW],.018,.018,P1); beam([XT+RL,YR,sd*RW],[XG,YR,sd*RW],.016,.016,P1); beam([XT,YL,sd*HW],[XT+RL,YR,sd*RW],.018,.018,P1); beam([XG,YR,sd*RW],[XK,YK,sd*sZ(YK)],.016,.016,P1); beam([XK,YK,sd*sZ(YK)],[3.2,yG(3.2),sd*sZ(yG(3.2))*tap(3.2)],.016,.016,P1); }); add(bx(.02,.012,2.42),P1,XG,YR,0); add(bx(.030,.016,2.46),GAP,.56,YR,0); fuse([.50,.62].map(x=>at(bx(.05,.020,2.42),x,YR+.006,0)),P1); add(bx(.02,.012,2.54),P1,XK,YK,0);

  // ---------- nose: lower step bolted armour, upper step with vision blocks and the engine intake ----------
  { const A=glac(3.42); [[-.70,.62],[0,.70],[.70,.62]].forEach(([z,w],i)=>{ add(bx(.72,.05,w,.012),i===1?GP:G,-.02,.02,z,A); bolts([-.30,0,.28].flatMap(x=>[-w/2+.07,w/2-.07].map(q=>[x-.02,.049,z+q])),'y',STEEL,A,.015); }); [-.36,.36].forEach(z=>put(tor(.042,.014,6,14),STEEL,.42,.035,z,A,0,HP));
    const B=glac(2.80); add(bx(.36,.012,.95),SLIP,.0,.006,-.66,B); add(bx(.44,.036,1.10,.008),GP,-.0,.014,.60,B); [.34,.86].forEach(z=>grab([.06,.03,z-.06],[.06,.03,z+.06],[0,.035,0],STEEL,B)); bolts(row(-.48,.48,8,z=>[.18,.034,.60+z]).concat(row(-.48,.48,8,z=>[-.18,.034,.60+z])),'y',STEEL,B,.012);
    put(bx(.03,.10,2.1,.004),P1,3.02,yG(3.02)+.04,0,undefined,0,0,-A2+.35);
    const C=glac((XG+XK)/2+.02); grille(-.02,.004,-.60,.46,.94,12,P1,C); bolts(row(-.5,.5,9,z=>[.26,.008,-.60+z]),'y',STEEL,C,.011);
    // driver's three hooded vision blocks under the roof edge, armoured frame round them
    { const D=glac(2.02,.62); add(bx(.44,.05,1.00,.010),GP,0,.016,0,D); [-.32,0,.32].forEach((z,i)=>{ const q=group(.0,.03,z,D); q.rotation.z=A1; q.rotation.y=-(i-1)*.38; add(bx(.17,.22,.27,.014),P1,-.02,.06,0,q); add(bx(.012,.11,.21),GLASS,.068,.095,0,q); add(bx(.21,.014,.29),P1,.0,.178,0,q); }); } }
  { const h=group(1.34,YR,.66); put(cy(.37,.40,.08,30),G,0,.03,0,h); hatch(0,.065,0,.28,GP,h,PI); [-1.2,1.2,2.1,-2.1].forEach(a=>scope(Math.cos(a)*.42,.0,Math.sin(a)*.42,a,P1,h,.15)); }
  // ---------- lamps let into the corners, shackles, cable, mirrors, cameras ----------
  add(bx(.05,.24,1.40,.008),P1,3.90,1.13,0); fuse([-.55,-.18,.18,.55].map(z=>at(bx(.04,.20,.03),3.935,1.13,z)),P1); bolts(row(-.62,.62,8,z=>[3.928,1.21,z]).concat(row(-.62,.62,8,z=>[3.928,1.05,z])),'x',STEEL,undefined,.013);
  SIDES.forEach(sd=>{ const z=sd*.90, y0=yG(3.72);
    extrude([[3.52,yG(3.52)-.02],[3.84,yG(3.84)-.02],[3.85,yG(3.84)+.11],[3.80,yG(3.84)+.155],[3.52,yG(3.52)+.07]],.36,P1,z,undefined,.010); const y=yG(3.84)+.045; add(bx(.012,.105,.31),GAP,3.853,y,z); put(cy(.046,.046,.03,18),LAMP,3.858,y,z-sd*.085,undefined,0,0,HP); put(cy(.046,.046,.03,18),LAMP,3.858,y,z+sd*.015,undefined,0,0,HP); add(bx(.02,.055,.06),M(0x5a3d20,{roughness:.4}),3.858,y,z+sd*.10); fuse([-.12,-.035,.055,.13].map(k=>at(bx(.05,.115,.009),3.875,y,z+k)).concat([at(bx(.010,.010,.30),3.897,y+.04,z),at(bx(.010,.010,.30),3.897,y-.04,z)]),STEEL);
    [-.028,.028].forEach(k=>add(bx(.16,.15,.022,.004),STEEL,3.90,.96,sd*.50+k)); put(tor(.056,.016,8,18,PI*1.35),STEEL,3.955,.92,sd*.50,undefined,0,0,PI*.85); put(cy(.015,.015,.11,8),STEEL,3.94,.97,sd*.50,undefined,HP);
    const mx=2.62, my=yG(mx); rod([mx,my,sd*1.10],[mx+.12,my+.20,sd*1.34],.012,STEEL,undefined,8); rod([mx+.12,my+.12,sd*1.34],[mx+.12,my+.52,sd*1.34],.011,STEEL,undefined,8); rod([mx-.30,my+.30,sd*1.08],[mx+.12,my+.44,sd*1.34],.011,STEEL,undefined,8); put(bx(.055,.30,.18,.012),DARK,mx+.13,my+.36,sd*1.34,undefined,0,sd*.2); put(bx(.008,.25,.14),GLASS,mx+.098,my+.36,sd*1.335,undefined,0,sd*.2);
    add(bx(.10,.09,.10,.012),P1,XG-.10,YR+.045,sd*1.12); add(bx(.012,.05,.06),GLASS,XG-.048,YR+.05,sd*1.12); });
  add(bx(.12,.12,.46,.01),P1,3.85,.95,0); add(bx(.10,.09,.30,.01),P1,3.90,1.30,0); add(bx(.012,.05,.10),GLASS,3.952,1.30,-.06); add(bx(.012,.05,.08),GLASS,3.952,1.30,.07);
  towCable([[3.90,1.03,.44],[3.955,1.0,.26],[3.96,.99,0],[3.955,1.0,-.26],[3.90,1.03,-.44]]);

  // =====================================================================
  // SIDES: tall chamfered armour modules, thinner plates under them, lockers between the wheels
  // =====================================================================
  const uH=(YR-YL)/Math.cos(SA), yU=(YL+YR)/2, MW=1.14, MODS=Array.from({length:4},(_,i)=>1.11-i*MW);
  SIDES.forEach(sd=>{ const o=sd, F=facet([[XT,YL,sd*HW],[XG,YL,sd*HW],[XG,YR,sd*RW],[XT,YR,sd*RW]],[0,1.6,0]), fu=x=>(x-XT)/(XG-XT), z1=1.0;
    MODS.forEach((x,i)=>{ const exh=sd<0&&i===0; if(exh) return; const a=fu(x-MW/2), b=fu(x+MW/2), c=i===0?.10:0;
      // thick outer block with bevelled rim
      tile(F,a,b,.13,.985,.095,G,undefined,{gap:.016,br:.019,bi:.085}); const t=tile(F,a+.022,b-.022,.24,.88,.020,GP,undefined,{gap:.010,h:.09,nogap:true,br:.013,bi:.045});
      const g=onFacet(F,t.at(0,.10,0)); if(i%2) grab([-.10,0,0],[.10,0,0],[0,.035,0],STEEL,g); else grab([-.10,0,0],[.10,0,0],[0,.035,0],STEEL,g);
      const S=side(x,YR-.02,sd); fuse([-.25,.25].map(k=>at(bx(.09,.035,.09),k,.005,o*.035)),STEEL,S); });
    // team stripe on the narrow band under the modules
    add(bx(4.76,.044,.012),TEAM,-.48,YL+.055,sd*(sZ(YL+.055)+.004));
    // front right: hot-air outlet and shrouded exhaust, front left: locker
    if(sd<0){ const S=side(1.34,yU,sd); add(bx(.76,.70,.050,.010),P1,0,.04,o*.020,S); add(bx(.66,.50,.012),GAP,0,.08,o*.044,S); fuse(Array.from({length:14},(_,i)=>at(bx(.028,.48,.024),-.312+i*.048,.08,o*.052,0,o*.5)),P1,S); bolts([-.355,0,.355].flatMap(a=>[-.23,.37].map(b=>[a,b,o*.046])),'z',STEEL,S,.012);
      const E=side(2.12,1.76,sd); put(cy(.075,.075,.56,18),SOOT,0,-.04,o*.075,E,0,0,HP); add(bx(.54,.19,.014),P1,0,-.04,o*.160,E); add(bx(.54,.014,.15),P1,0,.058,o*.085,E); [-.24,.24].forEach(k=>add(bx(.024,.195,.15),P1,k,-.04,o*.085,E)); fuse(Array.from({length:11},(_,i)=>at(bx(.022,.12,.006),-.22+i*.044,-.04,o*.168)),GAP,E); }
    else { const E=side(2.28,1.76,sd); add(bx(.46,.26,.11,.012),GP,0,-.06,o*.055,E); add(bx(.48,.026,.125,.006),P1,0,.07,o*.057,E); fuse([-.14,.14].map(k=>at(bx(.03,.07,.014),k,.04,o*.115)),STEEL,E); }
    // tail quarter: tool locker with a jerrycan niche
    { const x=-3.33, S=side(x,yU,sd); add(bx(.82,uH-.06,.010),GAP,0,0,o*.004,S); add(bx(.80,uH-.09,.070,.010),G,0,0,o*.035,S); add(bx(.60,.44,.012),GAP,0,.10,o*.070,S); add(bx(.57,.41,.024,.006),GP,0,.10,o*.080,S); fuse([-.20,.20].map(k=>at(bx(.034,.08,.016),k,.29,o*.096)),STEEL,S); fuse([.0,.15].map(y=>at(bx(.46,.014,.010),0,y,o*.094)),P1,S); bolts([-.36,.36].flatMap(a=>[-.30,.0,.34].map(b=>[a,b,o*.072])),'z',STEEL,S,.014); }
    // lower lockers between the axle pairs and at the tail, folding step
    [[.20,.62],[-3.42,.66]].forEach(([x,w],i)=>{ const S=low(x,1.17,sd); add(bx(w,.54,.012),GAP,0,0,o*.004,S); add(bx(w-.03,.51,.060,.010),G,0,0,o*.030,S); fuse([at(bx(w*.8,.018,.012),0,.08,o*.064),at(bx(w*.8,.018,.012),0,-.12,o*.064)],P1,S); fuse([-.32,.32].map(k=>at(bx(.034,.08,.018),k*w,.20,o*.066)),STEEL,S); grab([-.08,-.02,o*.06],[.08,-.02,o*.06],[0,0,o*.035],STEEL,S); });
    { const x=.20; rod([x-.28,.62,sd*1.34],[x+.28,.62,sd*1.34],.022,DARK,undefined,10); [-1,1].forEach(k=>rod([x+k*.24,.62,sd*1.34],[x+k*.24,.92,sd*1.26],.018,STEEL,undefined,8)); fuse(row(x-.22,x+.22,6,q=>at(bx(.03,.018,.12),q,.632,sd*1.29)),STEEL); }
    AX.forEach((cx,i)=>{ const f=m=>i?m:bend(m); f(extrude([...arch(cx,AR+.055),...arch(cx,AR-.01).reverse()],.10,P1,sd*(HW+.032),undefined,.008)); f(extrude([...arch(cx,AR+.022),...arch(cx,AR-.025).reverse()],.12,RUB,sd*(HW+.028),undefined,.004)); bolts(arch(cx,AR+.035).filter((_,k)=>k%2).map(([x,y])=>[x,y,sd*(HW+.082)*tap(x)]),'z',STEEL,undefined,.011); if(i===1||i===3) put(bx(.022,.42,.38,.004),RUB,cx-.745,.68,sd*1.18,undefined,0,0,-.05); });
    [1.5,-3.0].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,YR+.035,sd*1.14,undefined,0,HP));
  });

  // =====================================================================
  // ROOF: troop doors, commander's hatch, cooler, kit
  // =====================================================================
  { const x=-3.42; add(bx(.52,.20,1.60,.03),G,x,YR+.10,0); add(bx(.54,.022,1.62),P1,x,YR+.03,0); [-.42,.42].forEach(z=>{ put(cy(.19,.19,.016,24),GAP,x,YR+.208,z); fuse([.05,.11,.17].map(r=>at(tor(r,.005,5,20),x,YR+.218,z,HP)).concat([0,1,2,3].map(i=>at(bx(.38,.008,.010),x,YR+.218,z,0,i*PI/4))),STEEL); }); fuse(Array.from({length:18},(_,i)=>at(bx(.012,.10,.045),x+.262,YR+.11,-.70+i*.082)),GAP); }
  panel(1.10,YR-.002,-.60,.90,1.02,GP); [-.84,-.36].forEach(z=>grab([1.04,YR+.018,z],[1.16,YR+.018,z],[0,.035,0],STEEL)); [[.30,-1.06],[.30,1.06],[-2.98,1.06]].forEach(([x,z])=>put(lathe([[.10,0],[.10,.035],[.07,.055],[0,.064]],20),P1,x,YR-.002,z)); cloth(.34,.50,TEAM,1.12,YR+.036,-.60,undefined,0,.002);
  SIDES.forEach(s=>{ add(bx(.80,.010,.26),SLIP,.02,YR+.004,s*1.06); bag(-3.42,YR,s*1.02,.44,.24,.32,s>0?CANV:CANV2,undefined,0,2); }); roll(.88,YR+.12,.72,.78,.10,CANV,undefined,false,3);
  { const g=group(1.05,YR+.03,1.10); rod([-.46,0,0],[.36,0,0],.017,WOOD,g); add(bx(.26,.012,.17,.003),STEEL,.40,0,0,g); rod([-.46,0,-.08],[.30,0,-.08],.012,STEEL,g); [-.3,.12].forEach(k=>add(bx(.03,.05,.16),STEEL,k,-.005,-.03,g)); }
  bolts(row(-3.55,1.75,24,x=>[x,YR+.004,1.19]).concat(row(-3.55,1.75,24,x=>[x,YR+.004,-1.19])),'y',STEEL,undefined,.012);
  whip(1.50,YR-.01,-1.06,1.6); [[-3.72,.0]].forEach(([x,z])=>{ put(cy(.05,.06,.06,14),DARK,x,YR+.02,z); put(cy(.034,.034,.60,14),P1,x,YR+.34,z); put(cy(.036,.030,.03,14),DARK,x,YR+.65,z); });

  // =====================================================================
  // TAIL: ramp with a door in it, side bins, lamps, hooks
  // =====================================================================
  { const x=XT, H=1.42, U=group(x+.03,1.55,0); U.rotation.z=-.09; add(bx(.014,H,1.58),GAP,-.012,0,0,U); add(bx(.08,H-.03,1.54,.012),G,-.040,0,0,U); add(bx(.012,1.12,.78),GAP,-.084,-.02,0,U); add(bx(.034,1.09,.75,.008),GP,-.094,-.02,0,U); add(bx(.034,.22,.34,.006),P1,-.116,.32,0,U); add(bx(.012,.15,.27),GLASS,-.136,.32,0,U); fuse([-.36,.36].map(y=>at(cy(.024,.024,.15,10),-.115,y,.40)),STEEL,U); add(bx(.03,.08,.20),DARK,-.118,-.02,-.25,U); grab([-.12,-.02,-.33],[-.12,-.02,-.17],[-.035,0,0],STEEL,U); fuse([-.45,-.22,.10].map(y=>at(bx(.016,.022,.66),-.116,y,0)),P1,U);
    fuse([-.70,-.50,.50,.70].map(z=>at(bx(.026,H-.10,.05),-.088,0,z)).concat([at(bx(.026,.05,1.48),-.088,.66,0),at(bx(.026,.05,1.48),-.088,-.66,0)]),P1,U); bolts(row(-.6,.6,7,y=>[-.104,y,.70]).concat(row(-.6,.6,7,y=>[-.104,y,-.70])),'x',STEEL,U,.013); fuse([-.62,-.2,.2,.62].map(z=>at(cy(.042,.042,.20,12),x-.05,.82,z,HP)),STEEL);
    SIDES.forEach(sd=>{ const z=sd*1.06; add(bx(.26,.80,.42,.014),G,x-.03,1.80,z); add(bx(.012,.73,.36),GAP,x-.162,1.80,z); add(bx(.026,.71,.34,.006),GP,x-.168,1.80,z); fuse([1.58,2.02].map(y=>at(cy(.020,.020,.12,10),x-.182,y,z+sd*.17)),STEEL); grab([x-.18,1.74,z-sd*.11],[x-.18,1.88,z-sd*.11],[-.03,0,0],STEEL); fuse([1.55,2.06].map(y=>at(bx(.012,.016,.27),x-.183,y,z)),P1);
      add(bx(.10,.32,.20,.012),P1,x-.03,1.20,sd*1.20); [[.10,TAIL],[.01,M(0x5a3d20,{roughness:.4})],[-.08,LAMP]].forEach(([y,m])=>put(cy(.040,.040,.02,16),m,x-.088,1.20+y,sd*1.20,undefined,0,0,HP)); fuse([-.09,0,.09].map(k=>at(bx(.05,.32,.010),x-.105,1.20,sd*1.20+k)).concat([-.14,.14].map(y=>at(bx(.010,.010,.19),x-.128,1.20+y,sd*1.20))),STEEL);
      rod([x-.09,1.06,sd*.88],[x-.07,1.66,sd*.86],.026,STEEL,undefined,10); rod([x-.09,.98,sd*.88],[x-.09,1.36,sd*.87],.040,P1,undefined,12); hook(x-.03,.95,sd*1.0,-1,P1); add(bx(.12,.12,.40,.01),P1,x+.05,.94,sd*1.02); });
    put(cy(.06,.07,.14,16),STEEL,x-.04,.76,0,undefined,0,0,HP); add(bx(.26,.16,.40,.012),P1,x+.10,.76,0); put(tor(.055,.020,8,16),STEEL,x-.130,.76,0,undefined,HP); }

  // =====================================================================
  // CHASSIS
  // =====================================================================
  const WH=makeWheel({r:WR,w:.40,rim:.29,hub:1.05,lugs:20,studs:14,wm:W});
  rod([2.6,.76,0],[-2.3,.76,0],.05,STEEL,undefined,12);
  AX.forEach((cx,k)=>{ axle(cx,WR,WZ); SIDES.forEach(sd=>placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP)); });

  // =====================================================================
  // TURRET: tall unmanned box with cut corners. Radar panel on each corner, cannon in a slot down the middle
  // =====================================================================
  const TX=-1.30, H0=.20, H1=.50, H2=1.40, T=group(TX,YR,0); T.userData.part='T';
  put(cy(1.06,1.10,.05,44),P1,TX,YR+.015,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.06,YR+.044,Math.sin(i*PI/14)*1.06]),'y',STEEL,undefined,.013); put(cy(.96,.96,.12,40),GAP,0,.08,0,T); put(cy(1.00,1.02,.07,40),P1,0,.155,0,T);
  const EA=[[1.12,.36],[.52,.92],[-1.02,.92],[-1.46,.56]], EB=[[1.30,.40],[.66,1.10],[-1.16,1.10],[-1.68,.66]], EC=[[1.02,.36],[.50,.92],[-1.08,.92],[-1.50,.56]];
  frustum(ring(EA),ring(EB),H0-.02,H1,G,T); frustum(ring(EB),ring(EC),H1,H2,G,T);
  const EF=i=>s=>facet([[EB[i][0],H1,s*EB[i][1]],[EB[i+1][0],H1,s*EB[i+1][1]],[EC[i+1][0],H2,s*EC[i+1][1]],[EC[i][0],H2,s*EC[i][1]]],[-.2,.8,0]);
  // flat radar face on a corner plate: frame, pale matt array, bolts, cooling slots under it
  const ARR=M(0x4b4d42,{roughness:.8}), radar=(F,s,k)=>{ const t=tile(F,.09,.91,.10,.93,.070,P1,T,{br:.016,bi:.045}), g=onFacet(F,t.at(0,0,0),T), w=k?.50:.56; add(bx(w+.05,.030,.56,.006),STEEL,0,.004,0,g); add(bx(w,.030,.51,.005),ARR,0,.018,0,g); fuse([at(bx(w-.02,.004,.006),0,.034,0),at(bx(.006,.004,.49),0,.034,0)],GAP,g); };
  SIDES.forEach(s=>{ for(let i=0;i<3;i++) beam([EB[i][0],H1,s*EB[i][1]],[EB[i+1][0],H1,s*EB[i+1][1]],.022,.022,P1,T);
    radar(EF(0)(s),s,0); radar(EF(2)(s),s,1);
    const F=EF(1)(s), L=s<0?[[.02,.36],[.36,.70]]:[[.02,.30],[.30,.62],[.62,.98]]; L.forEach(([a,b],i)=>{ const t=tile(F,a,b,.06,.94,.045,G,T,{br:.015}), g=onFacet(F,t.at(0,.02,0),T); grab([-.08,0,.14],[.08,0,.14],[0,.03,0],STEEL,g); if(i===1) fuse(row(-.16,.16,7,q=>at(bx(.030,.010,.20),q,.004,-.12)),GAP,g); });
    add(bx(1.50,.045,.012),TEAM,-.26,H1-.075,s*1.078,T).rotation.x=s*.54;
    [[.42,.80],[-1.00,.80]].forEach(([x,z])=>put(tor(.042,.014,6,14),STEEL,x,H2+.035,s*z,T,0,HP)); });
  { const F=facet([[EB[3][0],H1,-.66],[EB[3][0],H1,.66],[EC[3][0],H2,.56],[EC[3][0],H2,-.56]],[0,.8,0]); [[.03,.50],[.50,.97]].forEach(([a,b])=>{ const t=tile(F,a,b,.06,.94,.035,G,T,{br:.014}), g=onFacet(F,t.at(0,0,0),T); fuse(row(-.18,.18,6,q=>at(bx(.34,.012,.026),0,.004,q)),GAP,g); }); }
  // ---------- 30 mm revolver cannon ----------
  const GN=group(.62,.88,0,T); GN.userData.part='GN'; const tube=tubeIn(GN);
  frustum(ring([[1.14,.27],[1.40,.27]]),ring([[.98,.25],[1.14,.25]]),H1-.14,H2-.04,GAP,T); SIDES.forEach(s=>extrude([[.92,H1-.18],[1.46,H1-.10],[1.50,H1+.10],[1.16,H2+.015],[.86,H2+.015]],.075,G,s*.315,T,.010)); SIDES.forEach(s=>bolts([[1.38,H1+.02],[1.30,H1+.24],[1.18,H1+.46],[1.04,H1+.20]].map(([a,b])=>[a,b,s*.356]),'z',STEEL,T,.014));
  extrude([[.20,-.19],[.98,-.15],[1.12,-.05],[1.10,.09],[.86,.18],[.20,.21]],.42,P1,0,GN,.016); SIDES.forEach(s=>bolts([[.5,.12],[.86,.10],[.5,-.10],[.90,-.08]].map(([a,b])=>[a,b,s*.214]),'z',STEEL,GN,.013));
  tube(1.05,1.24,.105,.092,STEEL); tube(1.24,1.92,.074,.064,STEEL,18); fuse(row(1.32,1.84,6,x=>at(tor(.072,.008,5,18),x,0,0,0,HP)),P1,GN); tube(1.92,3.10,.048,.042,STEEL,16); tube(2.44,2.50,.058,.058,P1,16);
  // muzzle: coil housing that sets each round's fuse, then a slotted brake
  tube(3.04,3.12,.062,.078,DARK,18); tube(3.12,3.40,.086,.086,P1,20); fuse([3.14,3.26,3.38].map(x=>at(tor(.086,.009,5,20),x,0,0,0,HP)),STEEL,GN); add(bx(.22,.06,.07,.008),DARK,3.26,.095,0,GN); cable([[3.18,.11,.02],[2.6,.062,.03],[1.95,.085,.03],[1.30,.115,.04]],.011,RUB,GN,20); tube(3.40,3.62,.054,.060,DARK,16); fuse([3.45,3.51,3.57].map(x=>at(bx(.028,.045,.13),x,0,0)),GAP,GN); tube(3.615,3.626,.024,.024,GAP,12);
  // ---------- roof ----------
  const RF=H2; panel(-.62,RF-.004,.36,.70,.66,GP,T); panel(.10,RF-.004,-.40,.56,.56,GP,T); cloth(.46,.46,TEAM,-.62,RF+.030,.36,T,0,.002); bolts(row(-1.0,.4,12,x=>[x,RF+.004,.82]).concat(row(-1.0,.4,12,x=>[x,RF+.004,-.82])),'y',STEEL,T,.011);
  // tracking sight on its own pedestal, right front
  { const S=group(.30,RF,.42,T); put(cy(.19,.22,.08,24),P1,0,.035,0,S); put(cy(.15,.16,.12,22),STEEL,0,.12,0,S); add(bx(.36,.34,.40,.035),G,0,.34,0,S); add(bx(.38,.016,.44,.004),P1,.015,.515,0,S); add(bx(.012,.17,.17),GLASS,.182,.37,-.075,S); add(bx(.012,.10,.10),GLASS,.182,.36,.105,S); add(bx(.012,.06,.12),GLASS,.182,.24,.02,S); fuse([-1,1].map(k=>at(cy(.07,.07,.03,16),0,.34,k*.212,HP)),STEEL,S); }
  // round search head on a stub mast, left rear
  { const S=group(-.98,RF,-.30,T); put(cy(.16,.20,.06,22),P1,0,.03,0,S); put(cy(.085,.10,.26,18),P1,0,.18,0,S); put(cy(.15,.15,.20,24),DARK,0,.40,0,S); put(cy(.156,.156,.05,24),GLASS,0,.42,0,S); put(lathe([[.16,0],[.16,.03],[.10,.07],[0,.08]],22),P1,0,.50,0,S); }
  SIDES.forEach(s=>smoke(-.40,RF-.02,s*.90,s*1.15,4,1,P1,T,.040)); whip(-1.38,RF-.02,.42,1.5,T); whip(-1.36,RF-.02,-.52,1.2,T);
  // ---------- missile box on the left flank, on a hinged arm ----------
  { const g=group(-.66,1.02,-1.02,T); add(bx(.34,.30,.16,.012),P1,0,-.02,.0,g); put(cy(.085,.085,.20,18),STEEL,0,.0,-.12,g,HP);
    const b=group(.10,.10,-.36,g); add(bx(1.46,.44,.36,.022),G,0,0,0,b); fuse([-.56,0,.56].map(x=>at(bx(.05,.465,.385),x,0,0)),P1,b); [[-.105,-.085],[-.105,.085],[.105,-.085],[.105,.085]].forEach(([y,z])=>{ put(cy(.080,.080,.020,18),P1,.735,y,z,b,0,0,HP); put(cy(.066,.066,.020,18),GAP,.742,y,z,b,0,0,HP); put(lathe([[0,.028],[.030,.018],[.050,-.01]],16),M(0x4f5a5c,{roughness:.3}),.744,y,z,b,0,0,-HP); put(cy(.066,.066,.020,16),GAP,-.735,y,z,b,0,0,HP); });
    bolts([-.56,0,.56].flatMap(x=>[-.14,.14].map(z=>[x,.236,z])),'y',STEEL,b,.012); grab([-.34,.225,0],[-.18,.225,0],[0,.035,0],STEEL,b); grab([.18,.225,0],[.34,.225,0],[0,.035,0],STEEL,b); add(bx(.44,.012,.006),PALE,.28,.04,-.183,b); cable([[-.60,-.18,.10],[-.72,-.26,.20],[-.62,-.24,.34],[-.40,-.16,.40]],.015,RUB,b,14); }
  DE.project();
}});
