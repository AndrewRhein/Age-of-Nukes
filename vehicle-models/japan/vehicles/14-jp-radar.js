// J/TPS-P14 style mobile search radar: 8x8 carrier with a low cab ahead of the front axles, tall slotted-waveguide array on a turning pedestal.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-radar', nation:'Japan', name:'J/TPS-P14 radar truck', role:'Mobile search radar — 8×8 carrier, tall turning waveguide array', build(K){
  // ######## JGSDF TWO-TONE CAMOUFLAGE: copy this whole block to any Japanese ground vehicle ########
  // Use JG.G (flat faces) or JG.GS (round parts) for camouflaged steel, JG.GREEN / JG.BROWN for small single-colour
  // fittings, and call JG.project() as the LAST line of build(K). The pattern is projected from vehicle space in one
  // oblique direction, so patches run on from roof to wall to skirt without a break. One tile covers 7.5 m.
  const JG = (() => { const {THREE,M,raw,GRAIN} = K, GRN=[55,63,44], BRN=[74,61,47], N=512, TILE=7.5;
    let s=2027; const r=()=>(s=(s*16807)%2147483647)/2147483647, sm=t=>t*t*(3-2*t);
    const field=(a,b)=>{ const L=Array.from({length:a*b},r); return (x,y)=>{ const u=x/N*a, v=y/N*b, i=Math.floor(u), j=Math.floor(v), p=sm(u-i), q=sm(v-j), k=(c,d)=>L[((d%b)+b)%b*a+((c%a)+a)%a]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const big=field(5,6), mid=field(11,13), edge=field(46,46), tone=field(20,20), cv=document.createElement('canvas'); cv.width=cv.height=N;
    const g=cv.getContext('2d'), im=g.createImageData(N,N);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const f=big(x,y)*.74+mid(x,y)*.21+edge(x,y)*.05, t=sm(Math.min(1,Math.max(0,(f-.492)/.026))), w=.94+.09*tone(x,y)+.03*r(), i=(y*N+x)*4;
      for(let k=0;k<3;k++) im.data[i+k]=(GRN[k]+(BRN[k]-GRN[k])*t)*w; im.data[i+3]=255; }
    g.putImageData(im,0,0);
    const tex=new THREE.CanvasTexture(cv); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.encoding=THREE.sRGBEncoding; tex.anisotropy=4; tex.repeat.set(1/TILE,1/TILE);
    const mk=(map,c,o)=>{ const m=M(0xffffff,Object.assign({map,vertexColors:true},o)); m.color.copy(raw(c)); m.userData.ao=true; return m; }, rgb=a=>(a[0]<<16)+(a[1]<<8)+a[2];
    function project(){ const v=new THREE.Vector3(); K.root.updateMatrixWorld(true); K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==tex) return; const q=o.geometry=o.geometry.clone(), p=q.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); uv[i*2]=v.x-v.y; uv[i*2+1]=v.z-v.y; } q.setAttribute('uv',new THREE.BufferAttribute(uv,2)); }); }
    return {tex, project, G:mk(tex,0xffffff,{}), GS:mk(tex,0xffffff,{flatShading:false}), GREEN:mk(GRAIN,rgb(GRN),{}), BROWN:mk(GRAIN,rgb(BRN),{})}; })();
  // ######## end of the JGSDF camouflage block ########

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
  // ---------- materials shared by every part ----------
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x47433b, {roughness:.68, metalness:.3}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);
  // ---------- fittings ----------
  // round crew hatch with hinge, handle, locking bolts
  function hatch(x,y,z,r,mat,par,hinge=PI){
    put(cy(r+.045,r+.06,.05,28),mat,x,y+.02,z,par); put(lathe([[r,0],[r,.03],[r-.03,.05],[0,.062]],28),mat,x,y+.04,z,par);
    const hx=Math.cos(hinge), hz=Math.sin(hinge); put(bx(.1,.05,.18,.012),mat,x+hx*(r+.03),y+.06,z+hz*(r+.03),par,0,-hinge,0); put(cy(.016,.016,.2,8),STEEL,x+hx*(r+.07),y+.075,z+hz*(r+.07),par,HP,0,-hinge);
    grab([x-.06,y+.095,z-.07],[x-.06,y+.095,z+.07],[0,.03,0],STEEL,par);
    bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*(r+.03),y+.047,z+Math.sin(i*PI/5)*(r+.03)]),'y',STEEL,par,.01);
  }
  // vision block: hooded housing with a dark prism facing direction a
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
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
  const G=JG.G, GS=JG.GS, P1=JG.GREEN, PB=JG.BROWN, W=JG.GREEN, BAG=paint(0x565640,{roughness:.95}), NET=paint(0x434a33,{roughness:.98});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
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
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; wheelParts(W,o); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});
  function wheelParts(W,o){ const p=(a,m)=>add(a,m,0,0,0,o); p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  // frame on a wall: x along it, y up, z out of it
  const face=(x,y,z,ry,rx=0,par)=>{ const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(rx,ry,0); return g; };
  const outward = sd => sd>0 ? 0 : PI;
  // flush access door on a face frame: shadow gap, leaf, pressed ribs, hinges, lever
  function door(g,w,h,mat,x=0,y=0){
    add(bx(w+.03,h+.03,.012),GAP,x,y,.004,g); add(bx(w,h,.03,.01),mat,x,y,.016,g);
    fuse([at(bx(w*.8,.022,.012),x,y+h*.36,.034),at(bx(w*.8,.022,.012),x,y-h*.36,.034),at(bx(.022,h*.72,.012),x-w*.4,y,.034),at(bx(.022,h*.72,.012),x+w*.4,y,.034)],mat,g);
    fuse([-.3,.3].map(k=>at(cy(.019,.019,.12,10),x+w/2+.012,y+k*h,.03)),STEEL,g);
    fuse([at(cy(.026,.026,.05,12),x-w*.31,y,.045,HP),at(bx(.022,.15,.016),x-w*.31,y-.05,.07)],STEEL,g);
    bolts(row(-h*.42,h*.42,5,k=>[x+w*.46,y+k,.032]),'z',STEEL,g,.009);
  }
  // stowage locker standing off a face frame, lid overlapping the front, two hasps
  function locker(g,w,h,d,mat,x=0,y=0){
    add(bx(w,h-.02,d,.016),mat,x,y-.01,d/2,g); add(bx(w+.016,.05,d+.016,.01),mat,x,y+h/2-.022,d/2,g);
    fuse([-.3,.3].map(k=>at(bx(.03,.08,.014),x+k*w,y+h/2-.07,d+.012)),STEEL,g);
    fuse([at(bx(w*.84,.013,.008),x,y-h*.05,d+.003),at(bx(w*.84,.013,.008),x,y-h*.28,d+.003)],mat,g);
  }
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>a+(b-a)*t;
  // one driven axle: tube, differential, drums, brake chambers with hoses
  function axle(x,R,wz,FZ,FY){ put(cy(.075,.075,wz*1.64,16),BLK,x,R,0,undefined,HP); put(lathe([[0,-.2],[.1,-.18],[.19,-.08],[.2,.0],[.19,.08],[.1,.18],[0,.2]],24),BLK,x,R,.1,undefined,0,0,HP); put(cy(.17,.17,.05,24),STEEL,x,R,.1,undefined,HP);
    SIDES.forEach(sd=>{ put(cy(.15,.17,.12,20),BLK,x,R,sd*(wz-.24),undefined,HP); put(cy(.075,.075,.1,18),BLK,x+.2,R+.12,sd*(wz-.42),undefined,0,0,HP); rod([x+.2,R+.02,sd*(wz-.42)],[x,R,sd*(wz-.4)],.018,STEEL); cable([[x+.24,R+.14,sd*(wz-.42)],[x+.32,R+.26,sd*(FZ+.08)],[x+.3,FY-.04,sd*(FZ+.01)]],.009,RUB,undefined,14); }); }
  // lamp cluster on the tail
  function tail(x,y,z){ add(bx(.06,.12,.36,.01),BLK,x,y,z); [TAIL,AMB,LAMP].forEach((m,i)=>add(bx(.012,.08,.09),m,x-.033,y,z-.11+i*.11)); }
  // jerrycan standing on a rack
  const BLK = paint(0x2f312a), AMB = M(0x7d5a2a,{roughness:.4});
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // =====================================================================
  // CHASSIS: deep channel frame, 2 + 2 driven axles
  // =====================================================================
  const R=.66, AX=[3.42,1.86,-2.45,-3.98], WZ=1.2, FY=1.1, FZ=.46;
  SIDES.forEach(sd=>{ add(bx(10.6,.3,.014),BLK,.1,FY,sd*FZ); [-.145,.145].forEach(k=>add(bx(10.6,.014,.1),BLK,.1,FY+k,sd*(FZ-.045))); bolts(row(-5.1,5.3,48,x=>[x,FY+(Math.round(x*7)%2?.075:-.075),sd*(FZ+.009)]),'z',STEEL,undefined,.011); });
  [5.2,4.4,2.6,.8,-.4,-1.5,-3.2,-5.0].forEach(x=>add(bx(.1,.24,.9,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.46,rim:.29,lugs:22,skew:.46,studs:12,face:.09,wm:W});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP);
      beam([x-.68,.97,sd*.5],[x,.6,sd*.8],.09,.1,BLK); add(bx(.16,.2,.14,.01),BLK,x-.68,.99,sd*.52); put(cy(.1,.11,.34,20),RUB,x-.02,.97,sd*.64); rod([x+.2,.62,sd*.8],[x+.34,1.2,sd*.56],.045,BLK,undefined,14); rod([x+.2,.62,sd*.8],[x+.27,.92,sd*.68],.03,STEEL,undefined,12); add(bx(.3,.1,.26,.012),BLK,x,1.15,sd*.6); });
    axle(x,R,WZ,FZ,FY); });
  rod([3.2,.7,.1],[2.1,.7,.1],.05,BLK,undefined,14); rod([1.65,.7,.1],[.6,.84,.1],.05,BLK,undefined,14); add(bx(.9,.44,.56,.04),BLK,.2,.9,.06); rod([-.2,.84,.1],[-2.2,.68,.1],.055,BLK,undefined,14); rod([-2.7,.68,.1],[-3.75,.68,.1],.05,BLK,undefined,14); add(bx(1.7,.5,.66,.05),BLK,2.7,1.08,0);
  const arch=(x,r,a0,a1,n=20)=>row(0,1,n,t=>[x+Math.cos(mix(a0,a1,t))*r,R+Math.sin(mix(a0,a1,t))*r]);

  // =====================================================================
  // CAB: crane-carrier type, floor between the frame horns ahead of the wheels, tall raked glass
  // =====================================================================
  const CB=4.28, CF=5.86, CS=1.6, CR=2.46, HW=1.45, sl=.3, sw=.09, AR=.83;
  extrude([[CB,.92],[4.42,.7],[5.68,.7],[5.82,.86],[CF+.02,1.44],[CF-.02,CS],[CB,CS]].reverse(),HW*2,G,0,undefined,.035);
  frustum(ring([[CF-.08,HW-.05],[CB+.03,HW-.05]]),ring([[CF-.08-sl,HW-.05-sw],[CB+.05,HW-.05-sw]]),CS-.01,CR,GLASS);
  { const x1=CF-.04-sl, lay=[[CR-.05,CB,x1,HW-sw+.01,.08],[CR+.04,CB,x1+.03,HW-sw+.015,.08],[CR+.11,CB+.05,x1-.07,HW-sw-.06,.1],[CR+.14,CB+.18,x1-.26,HW-sw-.2,.12]];
    const rr=([,a,b,w,k])=>{ const o=[]; [[b,1],[a,1],[a,-1],[b,-1]].forEach(([x,q],j)=>{ const p=x===b?1:-1; for(let i=0;i<=3;i++){ const t=(j*90+i*30)*PI/180; o.push([x-p*k+Math.cos(t)*k,q*(w-k)+Math.sin(t)*k]); } }); return o; };
    lay.slice(1).forEach((l,i)=>frustum(rr(lay[i]),rr(l),lay[i][0],l[0],G)); SIDES.forEach(sd=>add(bx(1.2,.02,.03),P1,4.9,CR-.0,sd*(HW-sw+.02))); }
  add(bx(.08,CR-CS+.02,2.6),G,CB+.04,(CR+CS)/2,0);
  SIDES.forEach(sd=>{ const z0=sd*(HW-.045), z1=sd*(HW-.045-sw), wx=CF-.06; beam([wx,CS,z0],[wx-sl,CR,z1],.12,.1,G); beam([CB+.14,CS,z0],[CB+.15,CR,z1],.3,.07,G); beam([CB+.03,CR-.05,z1],[wx-sl,CR-.05,z1],.14,.07,G); beam([CB+.03,CS+.05,z0],[wx-.02,CS+.05,z0],.14,.07,G); beam([5.3,CS+.05,z0*1.003],[5.24,CR-.06,z1*1.003],.06,.05,G);
    fuse([rodAt(V(4.6,CS+.13,z0*1.014),V(5.26,CS+.13,z0*1.014),.012,6),rodAt(V(4.6,CR-.13,z1*1.02),V(5.23,CR-.13,z1*1.02),.012,6),rodAt(V(4.6,CS+.13,z0*1.014),V(4.6,CR-.13,z1*1.02),.012,6)],RUB); });
  add(bx(.08,.09,2.62),G,CF-.05-sl,CR-.03,0); add(bx(.1,.1,2.8),G,CF-.06,CS+.02,0); beam([CF-.055,CS,0],[CF-.055-sl,CR,0],.05,.07,G);
  { const g=group(CF-.058,CS+.07,0); g.rotation.z=Math.atan(sl/(CR-CS)); SIDES.forEach(sd=>{ const z=sd*.68; fuse([at(bx(.03,.035,1.24),0,.01,z),at(bx(.03,.035,1.16),0,.74,z),at(bx(.03,.74,.035),0,.37,z+.58),at(bx(.03,.74,.035),0,.37,z-.58)],RUB,g); put(cy(.02,.02,.05,10),DARK,.02,-.02,z-.2,g,0,0,HP); rod([.03,-.01,z-.2],[.03,.46,z+.1],.007,DARK,g,6); rod([.024,.2,z-.03],[.024,.7,z+.22],.008,RUB,g,6); }); }
  // nose: plain pressed panel with small intake, square lamps low in a steel bumper, grab rails
  { const g=face(CF+.044,1.32,0,HP); g.rotation.x=.05; add(bx(1.7,.3,.02),GAP,0,.04,-.005,g); fuse(row(-.07,.15,5,y=>at(bx(1.66,.026,.03),0,y,.008,-.3)),P1,g); fuse([at(bx(1.78,.04,.045),0,.2,.004),at(bx(1.78,.04,.045),0,-.12,.004),...[-.87,0,.87].map(x=>at(bx(.04,.36,.045),x,.04,.004))],G,g); bolts(row(-.8,.8,8,x=>[x,.2,.028]).concat(row(-.8,.8,8,x=>[x,-.12,.028])),'z',STEEL,g,.009);
    SIDES.forEach(k=>{ rod([k*1.12,-.16,.06],[k*1.12,.24,.05],.013,STEEL,g); [-.16,.24].forEach(y=>rod([k*1.12,y,-.02],[k*1.12,y,.06],.011,STEEL,g)); add(bx(.14,.09,.03,.006),AMB,k*1.32,.08,.0,g); }); }
  add(bx(.22,.36,2.9,.03),P1,5.9,.84,0); add(bx(.18,.014,2.2),DARK,5.9,1.025,0); fuse(row(-1.05,1.05,32,z=>at(bx(.16,.01,.012),5.9,1.035,z)),STEEL); solid([[5.5,.5,.9],[5.82,.52,.9]],[[5.5,.68,1.3],[5.96,.68,1.2]],P1);
  SIDES.forEach(sd=>{ const z=sd*1.04; add(bx(.014,.22,.52),GAP,6.012,.85,z); add(bx(.03,.17,.2,.01),LAMP,6.018,.85,z-sd*.11); add(bx(.03,.17,.2,.01),LAMP,6.018,.85,z+sd*.12); fuse([...[-.25,0,.25].map(k=>rodAt(V(6.07,.74,z+k),V(6.07,.96,z+k),.007,6)),...[.74,.96].flatMap(y=>[rodAt(V(6.07,y,z-.25),V(6.07,y,z+.25),.007,6),rodAt(V(6.0,y,z-.25),V(6.07,y,z-.25),.007,6),rodAt(V(6.0,y,z+.25),V(6.07,y,z+.25),.007,6)])],STEEL);
    hook(6.05,.76,sd*.5,1,P1); rod([5.84,1.02,sd*1.4],[5.87,1.62,sd*1.43],.007,DARK,undefined,6); put(cy(.015,.015,.04,8),PALE,5.87,1.63,sd*1.43); });
  add(bx(.014,.13,.46),PALE,6.013,.86,0); fuse(row(-.15,.15,4,z=>at(bx(.006,.08,.04),6.022,.86,z)),DARK);
  SIDES.forEach(sd=>{ const g=face(4.95,1.2,sd*HW,outward(sd)), f=sd; // door, handle, hinges, steps, mirrors, stripe
    fuse([at(bx(.013,.78,.008),.42*f,.0,.002),at(bx(.013,.78,.008),-.46*f,.0,.002),at(bx(.89,.013,.008),-.02*f,-.39,.002)],GAP,g); fuse([at(bx(.66,.02,.014),-.02*f,.17,.004),at(bx(.66,.02,.014),-.02*f,-.2,.004),at(bx(.02,.38,.014),.31*f,-.015,.004),at(bx(.02,.38,.014),-.35*f,-.015,.004)],G,g); fuse([.24,-.26].map(y=>at(cy(.02,.02,.13,10),.45*f,y,.014)),STEEL,g); fuse([at(cy(.024,.024,.03,12),-.36*f,.08,.015,HP),at(bx(.15,.026,.016),-.3*f,.08,.036)],STEEL,g);
    rod([-.58*f,-.2,.05],[-.58*f,.34,.05],.012,STEEL,g); [-.2,.34].forEach(y=>rod([-.58*f,y,0],[-.58*f,y,.05],.01,STEEL,g));
    fuse([at(bx(.5,.025,.2),4.95,.42,sd*1.34),at(bx(.03,.36,.03),4.73,.58,sd*1.32),at(bx(.03,.36,.03),5.17,.58,sd*1.32)],BLK); fuse(row(-.2,.2,6,k=>at(bx(.012,.012,.18),4.95+k,.438,sd*1.34)),STEEL);
    rod([5.7,1.68,sd*1.42],[5.98,1.74,sd*1.62],.013,STEEL); rod([5.5,2.42,sd*1.32],[5.98,2.36,sd*1.62],.013,STEEL); rod([5.98,1.7,sd*1.62],[5.98,2.4,sd*1.62],.012,STEEL); add(bx(.05,.4,.22,.016),BLK,5.995,2.14,sd*1.62); add(bx(.006,.36,.19),GLASS,5.968,2.14,sd*1.62); add(bx(.05,.16,.22,.016),BLK,5.995,1.83,sd*1.62); add(bx(.006,.13,.19),GLASS,5.968,1.83,sd*1.62);
    add(bx(1.5,.06,.016),TEAM,5.05,1.47,sd*(HW+.004)); number('71',4.93,1.17,sd*(HW+.006),sd,undefined,.18); });
  hatch(4.86,CR+.13,.6,.25,G,undefined,PI); add(bx(.58,.014,.66),TEAM,4.86,CR+.143,-.5); [-.95,-.5,.5,.95].forEach(z=>add(bx(.07,.045,.1,.01),AMB,5.42,CR+.1,z)); put(lathe([[.11,0],[.115,.05],[.08,.09],[0,.1]],24),BAG,5.16,CR+.13,.04); SIDES.forEach(sd=>[4.5,5.15].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,CR+.14,sd*1.08,undefined,0,HP)));

  // =====================================================================
  // ENGINE HOUSE: long low bonnet over both front axles
  // =====================================================================
  const EF=4.22, EB=.98, EY=2.02;
  { const a0=PI-Math.asin((1.0-R)/AR), k=Math.acos((AX[0]-AX[1])/2/AR), b0=Math.asin((1.0-R)/AR);
    extrude([[EF,1.0],[EF,EY-.1],[EF-.09,EY-.02],[EB+.1,EY-.02],[EB,EY-.12],[EB,1.0],...arch(AX[1],AR,a0,k,14),...arch(AX[0],AR,PI-k,b0,14)].reverse(),2.86,G,0,undefined,.03);
    AX.slice(0,2).forEach((x,i)=>{ const arc=i?arch(x,AR,a0,k,14):arch(x,AR,PI-k,b0,14); SIDES.forEach(sd=>cable(arc.map(([p,q])=>[x+(p-x)*.985,R+(q-R)*.985,sd*1.433]),.022,RUB,undefined,24)); }); }
  SIDES.forEach(sd=>{ const g=face(2.6,1.76,sd*1.43,outward(sd)), f=sd;
    [[-.85,.95],[.55,.95]].forEach(([x,w])=>{ add(bx(w,.26,.012),GAP,x*f,.05,.002,g); for(let i=0;i<5;i++) put(bx(w-.02,.04,.012),G,x*f,-.05+i*.052,.016,g,-.5); fuse([at(bx(w+.05,.035,.04),x*f,.19,.012),at(bx(w+.05,.035,.04),x*f,-.09,.012),at(bx(.035,.3,.04),(x-w/2)*f,.05,.012),at(bx(.035,.3,.04),(x+w/2)*f,.05,.012)],G,g); bolts(row(-w/2+.06,w/2-.06,5,k=>[x*f+k,.19,.034]),'z',STEEL,g,.009); });
    fuse([at(bx(.012,.5,.008),-.15*f,.0,.002),at(bx(.012,.5,.008),1.22*f,.0,.002)],GAP,g); [1.36,-.15].forEach(x=>grab([x*f+.06,.0,0],[x*f+.06,.16,0],[0,0,.045],STEEL,g)); add(bx(3.22,.06,.014),TEAM,0,-.29,.004,g); [EF-.15,2.45,EB+.15].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,EY+.02,sd*1.26,undefined,0,HP)); });
  grille(3.62,EY+.008,0,.8,1.9,14,P1); panel(2.72,EY+.008,-.62,.72,1.0,G); panel(2.72,EY+.008,.62,.72,1.0,G); fuse([at(bx(.012,.01,2.5),3.12,EY+.01,0),at(bx(.012,.01,2.5),2.3,EY+.01,0)],GAP); [3.2,2.25].forEach(x=>[-.9,.9].forEach(z=>grab([x,EY+.01,z-.09],[x,EY+.01,z+.09],[0,.04,0],STEEL))); { const x=1.82; [-.6,.6].forEach(z=>{ put(cy(.4,.42,.05,36),P1,x,EY,z); put(cy(.36,.36,.014,36),GAP,x,EY+.025,z); fuse([.09,.18,.27,.35].map(r=>at(tor(r,.006,5,30),x,EY+.035,z,HP)).concat([0,1,2,3].map(i=>at(bx(.72,.008,.012),x,EY+.035,z,0,i*PI/4))),STEEL); put(cy(.09,.09,.02,18),P1,x,EY+.035,z); }); }
  // exhaust stack left, intake cowl right, whip aerials
  put(cy(.085,.085,.85,22),SOOT,1.18,2.3,-1.2); put(cy(.1,.1,.55,22),P1,1.18,2.3,-1.2); fuse(Array.from({length:12},(_,i)=>at(bx(.02,.4,.012),1.18+Math.cos(i*PI/6)*.101,2.3,-1.2+Math.sin(i*PI/6)*.101,0,-i*PI/6+HP)),GAP); put(cy(.07,.07,.01,18),GAP,1.18,2.73,-1.2);
  put(cy(.13,.13,.35,24),P1,1.2,2.15,1.18); put(lathe([[.1,0],[.1,.06],[.18,.08],[.19,.1],[.19,.22],[.15,.26],[0,.27]],26),P1,1.2,2.3,1.18); fuse(Array.from({length:14},(_,i)=>at(bx(.012,.1,.014),1.2+Math.cos(i*PI/7)*.192,2.46,1.18+Math.sin(i*PI/7)*.192)),STEEL); whip(4.02,EY-.02,1.16,1.8); whip(4.02,EY-.02,-1.16,1.4);

  // =====================================================================
  // DECK: plated platform, guards, lockers, jacks
  // =====================================================================
  const DK=1.5, D0=.94, D1=-5.25, DL=D0-D1, DC=(D0+D1)/2;
  add(bx(DL,.05,2.86),G,DC,DK-.025,0); SIDES.forEach(sd=>{ add(bx(DL,.16,.05,.008),G,DC,DK-.08,sd*1.435); add(bx(DL-.04,.06,.014),TEAM,DC,DK-.07,sd*1.463); add(bx(DL,.19,.12),BLK,DC,1.34,sd*FZ); [D0-.06,-.2,-1.45,-3.2,-5.05].forEach(x=>{ add(bx(.08,.1,.96),BLK,x,1.42,sd*.95); beam([x,1.12,sd*.5],[x,1.4,sd*1.2],.05,.05,BLK); });
    for(let i=0;i<5;i++){ const x=.33-i*1.2; add(bx(1.14,.012,.26),P1,x,DK+.004,sd*1.29); fuse(row(-.5,.5,9,k=>at(bx(.05,.006,.2),x+k,DK+.012,sd*1.29)),P1); bolts(row(-.52,.52,4,k=>[x+k,DK+.008,sd*1.4]),'y',STEEL,undefined,.01); }
    [AX[2],AX[3]].forEach(x=>{ const o=arch(x,.785,.3,PI-.3,16), n=arch(x,.77,PI-.3,.3,16); extrude([...o,...n].reverse(),.5,DARK,sd*WZ,undefined,0); }); [-1.62,-4.85].forEach(x=>put(bx(.02,.62,.48),RUB,x,1.12,sd*1.18));
    locker(face(-.1,1.1,sd*.8,outward(sd)),1.15,.5,.34,G); add(bx(1.0,.1,.5),BLK,-.1,1.4,sd*.86);
    // jack: housing on an outrigger beam, ram, foot plate drawn up
    [[-5.08,1.2],[-1.14,1.24]].forEach(([x,z])=>{ add(bx(.24,.22,.9,.012),P1,x,1.26,sd*(z-.45)); put(cy(.115,.115,.8,24),P1,x,1.04,sd*z); [.7,1.36].forEach(y=>put(cy(.13,.13,.05,24),STEEL,x,y,sd*z)); put(cy(.07,.07,.22,18),LAMP,x,.57,sd*z); put(lathe([[0,0],[.2,0],[.21,.025],[.1,.075],[0,.075]],26),DARK,x,.41,sd*z); bolts(Array.from({length:8},(_,i)=>[x+Math.cos(i*PI/4)*.11,1.39,sd*z+Math.sin(i*PI/4)*.11]),'y',STEEL,undefined,.01); cable([[x+.1,1.34,sd*(z-.05)],[x+.2,1.42,sd*(z-.25)],[x+.16,1.4,sd*(z-.6)]],.013,RUB,undefined,14); }); });
  add(bx(.1,.26,2.82,.012),P1,-5.28,1.3,0); SIDES.forEach(sd=>{ tail(-5.35,1.31,sd*1.12); add(bx(.05,.16,.12,.01),STEEL,-5.35,1.22,sd*.42); put(tor(.055,.018,8,16),STEEL,-5.4,1.2,sd*.42,undefined,0,HP); add(bx(.012,.05,.1),TAIL,-5.335,1.4,sd*1.36); });
  add(bx(.18,.2,.24,.014),STEEL,-5.35,1.24,0); put(tor(.06,.022,8,18),STEEL,-5.47,1.24,0,undefined,HP); add(bx(.012,.11,.42),PALE,-5.335,1.36,.66); bolts(row(-1.3,1.3,12,z=>[-5.335,1.2,z]),'x',STEEL);
  { const z=-.72; [-.17,.17].forEach(k=>rod([-5.37,.62,z+k],[-5.37,1.26,z+k],.016,STEEL)); [.65,.84,1.04].forEach(y=>rod([-5.37,y,z-.17],[-5.37,y,z+.17],.014,STEEL)); }
  roll(-5.0,DK+.11,-1.12,.5,.1,NET,undefined,HP); { const x=-5.0,y=DK+.24,z=1.0; put(cy(.11,.11,.4,16),RUB,x,y,z,undefined,HP); fuse(row(-.16,.16,7,k=>at(tor(.125,.022,6,18),x,y,z+k)),RUB); [-.22,.22].forEach(k=>{ put(cy(.2,.2,.022,22),P1,x,y,z+k,undefined,HP); beam([x-.11,DK,z+k*1.1],[x,y,z+k*1.1],.035,.025,STEEL); beam([x+.11,DK,z+k*1.1],[x,y,z+k*1.1],.035,.025,STEEL); }); put(cy(.016,.016,.54,8),STEEL,x,y,z,undefined,HP); }

  // =====================================================================
  // POWER AND SIGNAL HOUSE: generator end with louvres, operator end with door
  // =====================================================================
  const S0=.8, S1=-1.36, SL=S0-S1, SX=(S0+S1)/2, SB=DK+.08, SH=1.52, SW=2.5, SY=SB+SH/2, ST=SB+SH;
  add(bx(SL,SH,SW,.045),G,SX,SY,0); [S0-.2,S1+.2].forEach(x=>add(bx(.14,.1,SW-.1),BLK,x,DK+.04,0));
  [S0-.04,S1+.04].forEach(x=>SIDES.forEach(sd=>{ add(bx(.09,SH-.16,.09,.01),G,x,SY,sd*(SW/2-.03)); [SB+.05,ST-.05].forEach(y=>{ add(bx(.14,.13,.14,.012),P1,x,y,sd*(SW/2-.045)); put(cy(.03,.03,.006,14),GAP,x,y,sd*(SW/2+.027),undefined,HP); }); }));
  SIDES.forEach(sd=>{ [SB+.05,ST-.04].forEach(y=>add(bx(SL-.2,.07,.06,.008),G,SX,y,sd*(SW/2-.01))); [S0,S1].forEach(x=>[SB+.05,ST-.04].forEach(y=>add(bx(.05,.07,SW-.25,.008),G,x,y,0))); bolts(row(S1+.18,S0-.18,13,x=>[x,ST-.04,sd*(SW/2+.022)]),'z',STEEL,undefined,.01);
    const g=face(SX,SY,sd*SW/2,outward(sd)), f=sd;
    if(sd>0){ door(g,.72,1.24,G,-.6,-.0); add(bx(.32,.2,.02,.006),P1,-.6,.36,.034,g); add(bx(.26,.14,.01),GLASS,-.6,.36,.044,g); grab([-1.03,-.3,0],[-1.03,.3,0],[0,0,.055],STEEL,g); }
    else { door(g,.44,.52,G,.32,.3); door(g,.44,.52,G,.8,.3); add(bx(.94,.46,.02,.006),P1,.56,-.36,.01,g); fuse([0,1,2].flatMap(i=>[0,1,2,3,4].map(j=>at(cy(.034,.038,.05,14),.23+j*.165,-.5+i*.14,.04,HP))),STEEL,g); }
    { const x=.52*f+(sd>0?.05:.02), w=.86; add(bx(w,1.1,.012),GAP,x,.0,.003,g); for(let i=0;i<15;i++) put(bx(w-.02,.05,.012),G,x,-.5+i*.072,.018,g,-.55); fuse([at(bx(w+.06,.045,.045),x,.57,.014),at(bx(w+.06,.045,.045),x,-.57,.014),...[-.5,0,.5].map(k=>at(bx(.04,1.16,.045),x+k*w,0,.014))],G,g); bolts(row(-.38,.38,6,k=>[x+k,.57,.038]).concat(row(-.38,.38,6,k=>[x+k,-.57,.038])),'z',STEEL,g,.01); } });
  { const g=face(S1,SY,0,-HP); door(g,.5,.8,G,-.5,.1); door(g,.5,.8,G,.5,.1); add(bx(.3,.4,.12,.014),P1,0,.1,.06,g); [-.09,0,.09].forEach(k=>cable([[k,-.1,.06],[k,-.4,.1],[k*1.1,-.66,.16],[k*1.4,-.78,.5],[k*1.5,-.79,.9]],.024,RUB,g,24)); }
  add(bx(.74,.014,.72),TEAM,-.86,ST+.005,-.66); { const x=.3; [-.6,.6].forEach(z=>{ put(cy(.32,.34,.07,32),P1,x,ST+.03,z); put(cy(.29,.29,.014,32),GAP,x,ST+.066,z); fuse([.08,.16,.24].map(r=>at(tor(r,.006,5,28),x,ST+.075,z,HP)).concat([0,1,2].map(i=>at(bx(.58,.008,.012),x,ST+.075,z,0,i*PI/3))),STEEL); }); } panel(-.86,ST-.002,.62,.8,.8,G); panel(-.25,ST-.002,0,.4,.5,G);
  fuse(SIDES.flatMap(sd=>[S0-.14,S1+.14].map(x=>at(tor(.045,.013,6,14),x,ST+.035,sd*(SW/2-.12),0,HP))),STEEL); put(cy(.055,.055,.34,16),SOOT,.66,ST+.14,0); put(cy(.07,.07,.2,16),P1,.66,ST+.13,0); put(cy(.045,.045,.01,14),GAP,.66,ST+.312,0);

  // =====================================================================
  // RADAR: round pedestal, yoke, tall array of horizontal slotted waveguides
  // =====================================================================
  const T=group(-3.3,1.5,0);
  put(cy(1.0,1.04,.08,48),P1,0,.03,0,T); put(cy(.94,.94,.07,48),STEEL,0,.09,0,T); bolts(Array.from({length:30},(_,i)=>[Math.cos(i*PI/15)*.99,.075,Math.sin(i*PI/15)*.99]),'y',STEEL,T,.013);
  put(lathe([[.86,.1],[.86,.16],[.68,.24],[.6,.34],[.58,.66],[.66,.72],[.66,.8],[0,.8]],44),GS,0,0,0,T); fuse(Array.from({length:12},(_,i)=>{ const a=i*PI/6; return {g:bx(.2,.42,.03),m:new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(.64,.36,0))}; }),G,T); bolts(Array.from({length:20},(_,i)=>[Math.cos(i*PI/10)*.62,.81,Math.sin(i*PI/10)*.62]),'y',STEEL,T,.012);
  extrude([[-1.0,.78],[.72,.78],[.72,.94],[-1.0,.94]],1.7,G,0,T,.02); add(bx(.62,.7,.9,.02),G,-.62,1.26,0,T); { const g=face(-.93,1.26,0,-HP,0,T); door(g,.38,.56,G,-.21,0); door(g,.38,.56,G,.21,0); } grille(-.62,1.61,0,.46,.7,7,P1,T);
  const HX=.52, HYY=1.32, TILT=.2, pw=(x,y)=>[HX+x*Math.cos(TILT)-y*Math.sin(TILT), HYY+x*Math.sin(TILT)+y*Math.cos(TILT)];
  SIDES.forEach(sd=>{ extrude([[-.2,.92],[.74,.92],[.72,HYY+.06],[.62,HYY+.15],[.42,HYY+.15],[.3,HYY+.02]],.09,G,sd*.86,T,.012); put(cy(.12,.12,.17,24),P1,HX,HYY,sd*.86,T,HP); put(cy(.07,.07,.24,20),STEEL,HX,HYY,sd*.86,T,HP); bolts(Array.from({length:6},(_,i)=>[HX+Math.cos(i*PI/3)*.095,HYY+Math.sin(i*PI/3)*.095,sd*.948]),'z',STEEL,T,.011);
    const a=[-.86,1.06], b=pw(-.34,2.1), m=[a[0]+(b[0]-a[0])*.56,a[1]+(b[1]-a[1])*.56]; rod([...a,sd*.72],[...m,sd*.72],.075,P1,T,20); rod([...m,sd*.72],[...b,sd*.72],.045,LAMP,T,18); add(bx(.22,.22,.2,.014),P1,a[0],1.0,sd*.72,T); put(cy(.045,.045,.26,16),STEEL,a[0],a[1],sd*.72,T,HP); cable([[m[0]-.06,m[1]-.1,sd*.66],[-.8,1.7,sd*.6],[-.78,1.3,sd*.54],[-.7,1.2,sd*.44]],.014,RUB,T,20); });
  [-.2,0,.2].forEach(z=>cable([[-.35,1.5,z],[-.1,1.62,z],[.12,1.6,z*1.1],[.2,1.9,z*1.2]],.028,RUB,T,16));
  // ---------- antenna: local x out of the face, y up the panel ----------
  const PAN=group(HX,HYY,0,T); PAN.rotation.z=TILT;
  const AH=4.9, AW=3.1, FACE=paint(0x747963,{roughness:.8}), FACE2=paint(0x6a705a,{roughness:.8}), BACK=JG.G, SLOT=M(0x3c4133,{roughness:.9});
  add(bx(.1,AH,AW,.015),G,-.1,AH/2,0,PAN); add(bx(.012,AH-.08,AW-.08),GAP,-.045,AH/2,0,PAN);
  { const N=27, ph=(AH-.2)/N, bar=bx(.075,+(ph*.62).toFixed(4),AW-.34,.012), slots=fuse(row(-1.28,1.28,27,z=>at(bx(.006,.014,.05),0,0,z,(Math.round(z*10.2)%2?.5:-.5)))); // each stick: waveguide with inclined slots
    for(let i=0;i<N;i++){ const y=.1+ph*(i+.5); add(bar,i%9===4?FACE2:FACE,.0,y,0,PAN); add(slots,SLOT,.039,y,0,PAN); add(bx(.05,.03,.05),STEEL,-.0,y,(i%2?1:-1)*(AW/2-.15),PAN); }
    SIDES.forEach(sd=>{ add(bx(.13,AH+.02,.07,.01),G,-.01,AH/2,sd*(AW/2-.035),PAN); add(bx(.07,AH-.14,.06,.01),FACE2,.0,AH/2,sd*(AW/2-.13),PAN); bolts(row(.12,AH-.12,20,y=>[.057,y,sd*(AW/2-.035)]),'x',STEEL,PAN,.011); add(bx(.014,AH-1.2,.03),TEAM,-.06,AH/2,sd*(AW/2+.008),PAN).scale.set(5,1,.5); });
    [.03,AH-.03].forEach(y=>{ add(bx(.13,.07,AW,.01),G,-.01,y,0,PAN); bolts(row(-1.4,1.4,14,z=>[.057,y,z]),'x',STEEL,PAN,.011); }); }
  // back: welded truss, transmitter modules, feed waveguides
  { const D=-.46, zs=[-1.38,-.5,.5,1.38], ys=row(.14,AH-.14,6,v=>v), Lm=[];
    zs.forEach(z=>{ Lm.push(at(bx(.09,AH-.06,.09),-.19,AH/2,z)); if(Math.abs(z)<1) Lm.push(at(bx(.08,AH-.5,.08),D,AH/2,z)); });
    ys.forEach((y,i)=>{ Lm.push(at(bx(.08,.08,AW-.2),-.19,y,0)); if(i>0&&i<5) Lm.push(at(bx(.07,.07,1.06),D,y,0)); }); fuse(Lm,G,PAN);
    const d=[]; zs.slice(1,3).forEach(z=>ys.slice(0,5).forEach((y,i)=>{ const y2=ys[i+1]; d.push(i%2?rodAt(V(-.2,y,z),V(D,y2>AH-.3?AH-.3:y2,z),.026,8):rodAt(V(D,y<.3?.3:y,z),V(-.2,y2,z),.026,8)); })); SIDES.forEach(sd=>ys.slice(0,5).forEach((y,i)=>d.push(rodAt(V(-.2,i%2?y:ys[i+1],sd*.5),V(-.2,i%2?ys[i+1]:y,sd*1.38),.024,8),rodAt(V(D,ys[Math.max(1,Math.min(4,i))],sd*.5),V(-.2,ys[Math.max(1,Math.min(4,i))],sd*1.38),.022,8)))); fuse(d,G,PAN);
    [.62,1.56,2.5,3.44].forEach((y,i)=>{ const g=face(-.46,y,0,-HP,0,PAN); add(bx(1.0,.7,.24,.016),BACK,0,.0,.0,g); add(bx(.7,.36,.012),GAP,0,-.08,.123,g); [-.17,.17].forEach(k=>{ put(cy(.14,.14,.014,22),DARK,k,-.08,.128,g,HP); fuse([.05,.095,.137].map(r=>at(tor(r,.005,5,20),k,-.08,.138)).concat([at(bx(.28,.01,.008),k,-.08,.137),at(bx(.01,.28,.008),k,-.08,.137)]),STEEL,g); }); fuse(row(-.28,.28,7,k=>at(bx(.05,.02,.02),k,.22,.125)),STEEL,g); });
    SIDES.forEach(sd=>{ [.55,1.5,2.45,3.4,4.2].forEach((y,i)=>add(bx(.16,.62,.66,.012),BACK,-.26,y,sd*.94,PAN)); [0,1].forEach(i=>cable([[-.3,.12,sd*(.3+i*.07)],[-.33,.5,sd*(.62+i*.06)],[-.34,2.2,sd*(.62+i*.06)],[-.34,AH-.8,sd*(.62+i*.06)],[-.24,AH-.4,sd*(.8+i*.06)]],.021,i?STEEL:RUB,PAN,34)); }); 
    add(bx(.014,.13,AW-.14),TEAM,-.24,AH-.62,0,PAN); add(bx(.12,.02,AW-.3),TEAM,-.09,AH+.012,0,PAN); }
  [-1.2,1.2].forEach(z=>put(tor(.055,.016,8,16),STEEL,-.19,AH+.04,z,PAN,0,HP));
  // interrogator bar on the top edge, obstruction lamps
  { const y=AH+.26; add(bx(.12,.22,2.3,.014),G,-.08,y,0,PAN); add(bx(.02,.17,2.22,.004),FACE,-.012,y,0,PAN); fuse(row(-1.0,1.0,14,z=>at(bx(.012,.13,.016),.002,y,z)),SLOT,PAN); [-.8,0,.8].forEach(z=>add(bx(.09,.2,.07,.01),P1,-.12,AH+.08,z,PAN)); cable([[-.14,y-.04,.3],[-.24,AH+.08,.32],[-.3,AH-.15,.3],[-.24,AH-.4,.33]],.014,RUB,PAN,16); }
  SIDES.forEach(sd=>{ put(cy(.03,.035,.08,14),STEEL,-.1,AH+.04,sd*(AW/2-.1),PAN); put(lathe([[0,0],[.036,0],[.036,.05],[.03,.085],[0,.1]],14),TAIL,-.1,AH+.075,sd*(AW/2-.1),PAN); });
  JG.project();
}});
