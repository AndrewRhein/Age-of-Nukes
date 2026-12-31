// Type 96 multi-purpose missile system launcher (JGSDF): wide low 4x4 Kokidosha with a raised six-tube box on the rear deck and a small sight mast.
// Shots leave from the tube mouths, measured from the GN hinge: middle (1.62, .06, 0), columns z -.29 / 0 / +.29, rows y -.085 / +.205. GN hinge sits (.12, 1.14, 0) from T.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-mpms', nation:'Japan', name:'Type 96 MPMS', role:'Multi-purpose missile carrier — 4×4 truck, six guided missiles', build(K){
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
  // RUNNING GEAR: portal axles, open wheel arches, 3.4 m wheelbase
  // =====================================================================
  const R=.47, FX=1.66, RX=-1.68, WZ=.89, HW=1.07, DK=1.02;
  const WH=makeWheel({r:R,w:.33,rim:.25,lugs:22,studs:8,skew:.36,face:.05,wm:W});
  SIDES.forEach(sd=>{ add(bx(4.7,.14,.09,.01),BLK,-.02,.66,sd*.4); [FX,RX].forEach((x,i)=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP); put(cy(.13,.14,.12,20),BLK,x,R+.06,sd*.7,undefined,HP); rod([x,R+.12,.12*sd],[x,R+.06,sd*.72],.034,STEEL,undefined,12);
    [-.18,.18].forEach(k=>{ beam([x+k,.56,sd*.36],[x+k*.3,.42,sd*.72],.045,.055,BLK); beam([x+k,.8,sd*.4],[x+k*.3,.72,sd*.72],.04,.05,BLK); }); rod([x+.06,.46,sd*.62],[x+.06,.98,sd*.54],.03,STEEL,undefined,12); fuse(row(.6,.88,6,y=>at(tor(.062,.012,6,14),x+.06,y,sd*(.62-(y-.4)*.12),HP)),DARK); }); });
  [FX,RX].forEach(x=>add(bx(.34,.24,.36,.04),BLK,x,.62,0)); rod([FX,.62,.05],[RX,.62,.05],.04,BLK,undefined,12); add(bx(.7,.3,.42,.05),BLK,.75,.66,0); [2.1,1.05,0,-1.05,-2.15].forEach(x=>add(bx(.08,.1,.8),BLK,x,.66,0));
  // =====================================================================
  // BODY: flat bonnet with sloping shoulders, cut square arches, open rear deck
  // =====================================================================
  const AR=.58, arch=cx=>[2.95,2.4,1.95,1.19,.74,.19].map(a=>[cx+Math.cos(a)*AR,R+Math.sin(a)*AR]);
  extrude([[-2.36,.72],[2.3,.72],[2.36,.98],[-2.36,.98]],1.3,G,0,undefined,.01);
  SIDES.forEach(sd=>{
    extrude([[-2.4,1.0],[-2.38,.7],...arch(RX),[RX+AR-.01,.52],[FX-AR+.01,.52],...arch(FX),[2.32,.72],[2.38,.9],[2.36,1.06],[.72,1.1],[-.62,1.1],[-.62,1.0]].reverse(),.42,G,sd*(HW-.21),undefined,.014);
    [FX,RX].forEach(x=>{ const p=arch(x), o=p.map(([a,b])=>[x+(a-x)*1.08,R+(b-R)*1.08]); extrude([...p,...o.reverse()],.05,RUB,sd*(HW+.012),undefined,.006); extrude([...p.map(([a,b])=>[x+(a-x)*.995,R+(b-R)*.995]),...p.slice().reverse().map(([a,b])=>[x+(a-x)*.97,R+(b-R)*.97])],.4,GAP,sd*(HW-.21),undefined,0); });
    put(bx(.014,.3,.3),RUB,RX-.62,.55,sd*WZ,undefined,0,0,-.08); put(bx(.014,.28,.3),RUB,FX-.6,.57,sd*WZ,undefined,0,0,-.08); });
  // bonnet: gently falling lid, shoulders, louvres, latches
  solid([[.72,1.08,HW-.02],[2.3,1.02,HW-.03],[2.38,1.0,.96]],[[.72,1.3,.8],[2.24,1.17,.76],[2.32,1.14,.7]],G);
  { const a=Math.atan2(.13,1.52), H=front(1.5,1.236,a); fuse([at(bx(.012,.008,1.5),-.68,.002,0),at(bx(1.42,.008,.012),.02,.002,.7),at(bx(1.42,.008,.012),.02,.002,-.7)],GAP,H); add(bx(1.36,.024,1.36,.008),G,.02,.008,0,H); grille(-.3,.02,0,.42,.86,8,P1,H); grille(.36,.02,.34,.4,.36,7,P1,H); panel(.36,.014,-.34,.4,.4,G,H); add(bx(.3,.012,.36),TEAM,.36,.036,-.34,H);
    bolts(row(-.6,.62,8,x=>[x,.022,.64]).concat(row(-.6,.62,8,x=>[x,.022,-.64])),'y',STEEL,H,.01); SIDES.forEach(sd=>{ fuse([-.4,.42].map(k=>at(bx(.1,.034,.05),k,.016,sd*.72)),RUB,H); put(tor(.032,.01,6,14),STEEL,.62,.03,sd*.56,H,0,HP); grab([-.62,.018,sd*.5-.07],[-.62,.018,sd*.5+.07],[0,.035,0],STEEL,H); }); }
  // face: vertical bars between round lamps, square indicators, deep bumper with hooks and bush guard
  { const x=2.36; add(bx(.03,.27,1.02),GAP,x-.0,.98,0); fuse(row(-.46,.46,11,z=>at(bx(.05,.26,.026),x+.012,.98,z)),P1); fuse([.845,1.115].map(y=>at(bx(.055,.035,1.1),x+.012,y,0)).concat([-.54,.54].map(z=>at(bx(.055,.3,.04),x+.012,.98,z))),G);
    SIDES.forEach(sd=>{ const z=sd*.77; add(bx(.05,.3,.4,.012),G,x-.0,.98,z); put(lathe([[.095,-.02],[.108,0],[.098,.025],[.088,.014]],22),P1,x+.03,1.0,z-sd*.05,undefined,0,0,-HP); put(cy(.09,.09,.014,22),LAMP,x+.034,1.0,z-sd*.05,undefined,0,0,HP); add(bx(.014,.08,.07),AMB,x+.03,1.03,z+sd*.12); add(bx(.014,.05,.07),LAMP,x+.03,.93,z+sd*.12);
      fuse([-.09,0,.09].map(k=>rodAt(V(x+.075,.88,z-sd*.05+k),V(x+.075,1.11,z-sd*.05+k),.006,6)).concat([.88,1.11].flatMap(y=>[rodAt(V(x+.075,y,z-.15),V(x+.075,y,z+.06),.006,6),rodAt(V(x,y,z-sd*.05),V(x+.075,y,z-sd*.05),.006,6)])),STEEL);
      hook(2.36,.6,sd*.52,1,P1); rod([2.44,.8,sd*.98],[2.45,1.36,sd*1.0],.006,DARK,undefined,6); put(cy(.012,.012,.03,8),PALE,2.45,1.37,sd*1.0); });
    add(bx(.16,.2,2.06,.025),P1,2.4,.7,0); add(bx(.13,.012,1.5),DARK,2.4,.806,0); add(bx(.012,.11,.34),PALE,2.486,.7,0); fuse(row(-.11,.11,4,z=>at(bx(.006,.07,.03),2.493,.7,z)),DARK); put(cy(.045,.045,.5,16),STEEL,2.36,.58,0,undefined,HP); }
  // =====================================================================
  // CAB: low and very wide, near-flat split screen, canvas-topped doors, hard roof
  // =====================================================================
  const CF=.86, CR=.46, CB=-.56, BY=1.1, RD=1.86, ZT=.88, SA=Math.atan((HW-.02-ZT)/(RD-BY));
  solid([[CB,BY-.01,HW-.03],[CF,BY-.01,HW-.03]],[[CB+.05,RD-.05,ZT-.03],[CR,RD-.05,ZT-.03]],GLASS); add(bx(1.0,.05,1.7,.02),G,-.03,RD-.03,0); solid([[CB+.03,RD-.06,ZT],[CR+.02,RD-.06,ZT]],[[CB+.09,RD+.02,ZT-.07],[CR-.06,RD+.02,ZT-.07]],G);
  SIDES.forEach(sd=>{ const zb=sd*(HW-.02), zt=sd*ZT; beam([CF,BY,zb],[CR,RD-.05,zt],.07,.07,G); beam([CB+.05,BY,zb],[CB+.09,RD-.05,zt],.16,.07,G); beam([CB,RD-.06,zt],[CR,RD-.06,zt],.07,.05,G); beam([.3,BY+.02,zb*1.004],[.24,RD-.07,zt*1.004],.05,.045,G); beam([CB,BY+.03,zb],[CF,BY+.03,zb],.09,.05,G);
    // door below the belt, side window rails, handle, hinges
    const g=face(.08,.86,sd*HW,outward(sd)), f=sd; add(bx(1.0,.5,.012),GAP,0,0,.002,g); add(bx(.97,.47,.03,.008),G,0,0,.012,g); fuse([at(bx(.7,.022,.014),0,.1,.03),at(bx(.7,.022,.014),0,-.12,.03),at(bx(.022,.24,.014),-.35,-.01,.03),at(bx(.022,.24,.014),.35,-.01,.03)],G,g); fuse([.16,-.16].map(y=>at(cy(.02,.02,.13,10),.49*f,y,.03)),STEEL,g); fuse([at(cy(.022,.022,.04,12),-.38*f,.17,.03,HP),at(bx(.14,.024,.016),-.32*f,.17,.05)],STEEL,g); number('72',-.02,-.0,.032,1,g,.13);
    { const w=group(0,BY,zb); w.rotation.x=-sd*SA; [[-.36,.2],[.36,.62]].forEach(([a,b],i)=>{ if(i) return; fuse([at(bx(b-a,.03,.02),(a+b)/2,.1,sd*.02),at(bx(b-a,.03,.02),(a+b)/2,.62,sd*.02),at(bx(.03,.52,.02),a,.36,sd*.02),at(bx(.03,.52,.02),b,.36,sd*.02)],RUB,w); }); }
    rod([.78,1.24,sd*1.02],[.92,1.3,sd*1.24],.011,STEEL); rod([.58,1.66,sd*.95],[.92,1.6,sd*1.24],.011,STEEL); rod([.92,1.27,sd*1.24],[.92,1.63,sd*1.24],.011,STEEL); add(bx(.05,.27,.18,.016),P1,.935,1.45,sd*1.24); add(bx(.008,.23,.145),GLASS,.905,1.45,sd*1.24);
    add(bx(1.1,.03,.14,.008),DARK,.0,.52,sd*1.0); fuse(row(-.5,.5,10,x=>at(bx(.026,.012,.12),x,.54,sd*1.0)),STEEL); [-.42,.42].forEach(x=>add(bx(.04,.14,.06),DARK,x,.58,sd*.95)); });
  { const a=Math.atan2(CF-CR,RD-.05-BY), S=face((CF+CR)/2,(BY+RD-.05)/2,0,HP,-a), h=(RD-.05-BY)/Math.cos(a); fuse([at(bx(1.98,.09,.05),0,-h/2+.05,.012),at(bx(1.74,.08,.05),0,h/2-.02,.012),at(bx(.06,h,.05),0,0,.012)],G,S);
    SIDES.forEach(k=>{ const z=k*.47; fuse([at(bx(.86,.022,.02),z,-h/2+.12,.034),at(bx(.8,.022,.02),z,h/2-.08,.034)],RUB,S); put(cy(.02,.02,.05,10),DARK,z-.1,-h/2+.07,.05,S,HP); rod([z-.1,-h/2+.07,.066],[z+.12,.06,.05],.007,DARK,S,6); rod([z+.0,-.2,.05],[z+.24,.22,.05],.008,RUB,S,6); }); bolts(row(-.9,.9,11,z=>[z,-h/2+.04,.036]),'z',STEEL,S,.009); }
  // rear wall of the cab, roof fittings
  { const g=face(CB+.03,1.5,0,-HP); add(bx(1.74,.7,.04,.008),G,0,-.02,.012,g); add(bx(.9,.3,.012),GAP,0,.1,.036,g); add(bx(.84,.25,.012),GLASS,0,.1,.04,g); }
  bolts(row(-.42,.36,6,x=>[x,RD+.022,.74]).concat(row(-.42,.36,6,x=>[x,RD+.022,-.74])),'y',STEEL,undefined,.01); add(bx(.36,.012,.5),TEAM,-.02,RD+.026,-.4); hatch(-.05,RD+.012,.36,.23,G,undefined,PI); SIDES.forEach(sd=>[.3,-.42].forEach(x=>put(tor(.032,.01,6,14),STEEL,x,RD+.045,sd*.7,undefined,0,HP)));
  // =====================================================================
  // REAR DECK: low sides, lockers, cables, tail
  // =====================================================================
  add(bx(1.82,.04,1.96),G,-1.48,DK,0); fuse(row(-2.3,-.66,14,x=>at(bx(.03,.01,1.2),x,DK+.024,0)),P1);
  SIDES.forEach(sd=>{ add(bx(1.82,.24,.05,.008),G,-1.49,DK+.11,sd*(HW-.03)); add(bx(1.86,.04,.08,.008),P1,-1.49,DK+.24,sd*(HW-.03)); const g=face(-1.49,DK+.1,sd*(HW-.005),outward(sd)); fuse(row(-.8,.8,6,x=>at(bx(.04,.2,.03),x,0,.01)),G,g); [-.55,.55].forEach(x=>put(tor(.03,.009,6,14),STEEL,x,.06,.04,g));
    locker(face(-2.12,DK+.2,sd*.72,outward(sd)),.42,.32,.3,G); add(bx(4.7,.055,.012),TEAM,0,.0,0).position.set(-.02,1.045,sd*(HW+.0)); add(bx(.05,.035,.012),AMB,2.12,.97,sd*(HW+.004)); add(bx(.05,.035,.012),TAIL,-2.3,.9,sd*(HW+.004)); });
  add(bx(.05,.3,2.0,.008),G,-2.38,DK+.1,0); { const g=face(-2.4,DK-.02,0,-HP); fuse([-.75,-.25,.25,.75].map(z=>at(bx(.05,.32,.03),z,.1,.012)),G,g); SIDES.forEach(k=>{ const z=k*.88; add(bx(.24,.13,.05,.01),BLK,z,-.16,.02,g); [TAIL,AMB,LAMP].forEach((m,i)=>put(cy(.032,.032,.014,14),m,z-.075+i*.075,-.16,.05,g,HP)); }); add(bx(.3,.1,.012),PALE,.45,-.16,.02,g); }
  add(bx(.1,.14,2.0,.015),P1,-2.42,.68,0); SIDES.forEach(sd=>hook(-2.37,.62,sd*.5,-1,P1)); add(bx(.12,.14,.16,.012),STEEL,-2.46,.68,0);
  { const g=group(-2.48,1.12,-.52); g.rotation.z=.04; add(bx(.13,.36,.3,.03),BAG,0,0,0,g); [-.1,.08].forEach(y=>add(bx(.142,.016,.312),RUB,0,y,0,g)); add(bx(.16,.03,.34),P1,.02,-.19,0,g); }
  whip(-.72,DK+.24,.98,1.9); whip(-.72,DK+.24,-.98,1.5); roll(-.72,DK+.13,0,.9,.09,NET);
  { const z=-(HW+.02); rod([-1.95,DK+.17,z],[-1.15,DK+.17,z],.014,WOOD); add(bx(.2,.14,.012),STEEL,-1.06,DK+.17,z); [-1.8,-1.3].forEach(x=>add(bx(.028,.05,.05),STEEL,x,DK+.17,z+.01)); }
  // small ironwork: tow cable, tie-downs, brake hoses, hinges, footman loops, rivet rows, spare coolant can, wheel chocks
  cable([[2.36,.86,-.62],[2.52,.8,-.35],[2.53,.79,.3],[2.36,.86,.62]],.013,ROPE,undefined,26);
  SIDES.forEach(sd=>{ [FX,RX].forEach(x=>{ cable([[x-.12,1.0,sd*.6],[x-.17,.82,sd*.66],[x-.12,.62,sd*.68],[x-.03,.52,sd*.7]],.009,RUB,undefined,14); add(bx(.09,.13,.06,.01),STEEL,x+.17,R+.05,sd*.7); put(cy(.03,.03,.02,14),STEEL,x-.16,R+.1,sd*.7,undefined,HP); });
    [-2.2,-1.75,-1.3,-.85].forEach(x=>{ put(tor(.026,.008,6,12),STEEL,x,DK+.045,sd*.86,undefined,HP-.4,0); add(bx(.07,.02,.05),STEEL,x,DK+.265,sd*(HW-.03)); }); [1.05,-.7,.62].forEach(x=>bolts([[x,1.0,sd*(HW+.002)],[x,.9,sd*(HW+.002)],[x,.8,sd*(HW+.002)]],'z',STEEL,undefined,.01));
    [.95,2.2].forEach(x=>{ add(bx(.05,.04,.06,.006),RUB,x,1.13,sd*.93); }); add(bx(.2,.014,.12),DARK,.98,1.185,sd*.95).rotation.x=sd*.7; put(cy(.02,.02,.045,12),AMB,2.24,1.1,sd*.94); add(bx(.3,.12,.16,.02),RUB,-2.0,DK+.08,sd*.42); fuse(row(-.12,.12,5,k=>at(bx(.02,.02,.16),-2.0+k,DK+.145,sd*.42)),RUB);
    rod([.6,1.12,sd*(HW-.03)],[.9,1.12,sd*(HW-.03)],.012,STEEL); [-.3,.15].forEach(x=>put(cy(.02,.02,.1,10),STEEL,x,RD-.02,sd*(ZT+.012),undefined,0,0,HP)); beam([-.4,BY+.12,sd*(HW-.0)],[-.4,RD-.12,sd*(ZT+.03)],.05,.035,G); });
  put(cy(.03,.03,.5,12),SOOT,-.55,.5,-.98,undefined,0,0,HP); put(cy(.09,.09,.7,18),BLK,.25,.5,-.62,undefined,0,0,HP);
  // =====================================================================
  // LAUNCHER: turntable, yoke column, six square-shouldered tubes in a light frame, sight mast on the left
  // =====================================================================
  const T=group(-1.5,DK+.02,0); T.userData.part='T';
  put(cy(.52,.55,.06,36),P1,0,.03,0,T); put(cy(.47,.47,.06,36),STEEL,0,.07,0,T); bolts(Array.from({length:18},(_,i)=>[Math.cos(i*PI/9)*.51,.06,Math.sin(i*PI/9)*.51]),'y',STEEL,T,.011);
  put(cy(.2,.3,.6,20),G,0,.38,0,T); fuse(Array.from({length:6},(_,i)=>{ const a=i*PI/3; return at(bx(.16,.34,.024),Math.cos(a)*.27,.26,Math.sin(a)*.27,0,-a,0); }),P1,T); put(cy(.26,.26,.06,24),P1,0,.7,0,T); add(bx(.5,.09,1.02,.015),G,.02,.76,0,T);
  const XH=.12, YH=1.14; SIDES.forEach(sd=>{ extrude([[-.22,.72],[.28,.72],[XH+.13,YH+.06],[XH+.06,YH+.12],[XH-.06,YH+.12],[XH-.13,YH+.06]],.06,G,sd*.52,T,.008); put(cy(.1,.1,.09,22),P1,XH,YH,sd*.55,T,HP); put(cy(.055,.055,.13,18),STEEL,XH,YH,sd*.55,T,HP); bolts(Array.from({length:6},(_,i)=>[XH+Math.cos(i*PI/3)*.075,YH+Math.sin(i*PI/3)*.075,sd*.6]),'z',STEEL,T,.009); });
  rod([-.14,.8,0],[.02,1.0,0],.045,P1,T,16); rod([-.12,.82,0],[.38,1.02,0],.028,LAMP,T,14); add(bx(.34,.26,.3,.012),P1,-.42,.86,.18,T); add(bx(.12,.2,.2,.01),P1,-.28,.78,.18,T); [0,1].forEach(i=>cable([[-.5,.98,.12+i*.1],[-.62,1.12,.08+i*.06],[-.5,1.2,0],[-.3,1.14,-.05]],.014,RUB,T,16));
  // sight mast on the turntable: folding tube, stabilised head with two windows
  { const z=-.82, x=-.12; add(bx(.14,.1,.42,.01),P1,x,.74,-.62,T); put(cy(.04,.05,1.35,16),P1,x,1.4,z,T); [.86,1.5,2.0].forEach(y=>put(cy(.055,.055,.05,16),STEEL,x,y,z,T)); add(bx(.26,.26,.3,.03),G,x+.02,2.2,z,T); add(bx(.012,.17,.12),GLASS,x+.155,2.21,z-.06,T); put(cy(.045,.045,.02,16),GLASS,x+.155,2.2,z+.08,T,0,0,HP); add(bx(.2,.02,.34,.006),P1,x+.05,2.34,z,T); cable([[x-.05,.8,z+.06],[x-.09,1.3,z+.04],[x-.09,1.9,z+.04],[x-.06,2.08,z+.02]],.012,RUB,T,18); }
  const GN=group(XH,YH,0,T); GN.userData.part='GN';
  { const X0=-.92, X1=1.56, S=.25, P=.29, y0=-.085, LL=X1-X0, XM=(X0+X1)/2, WD=P*3+.02, HT=P*2+.02, yc=y0+P/2;
    put(cy(.05,.05,1.0,18),STEEL,0,0,0,GN,HP); add(bx(1.5,.06,.7,.01),P1,.2,-.255,0,GN); add(bx(LL-.1,HT-.12,WD-.12),GAP,XM,yc,0,GN);
    const tube=fuse([at(bx(LL,S,S,.018),XM,0,0),...row(X0+.12,X1-.1,8,x=>at(bx(.035,S+.022,S+.022,.005),x,0,0))]), lid=fuse([at(bx(.03,S+.014,S+.014,.008),0,0,0),at(cy(.095,.095,.03,20),.018,0,0,0,0,HP)]), ring1=fuse([at(tor(.098,.009,6,22),.03,0,0,0,HP),...[-1,1].flatMap(a=>[-1,1].map(b=>at(cy(.01,.01,.02,6),.02,a*.105,b*.105,0,0,HP)))]), LIDM=paint(0x74766a);
    [0,1].forEach(j=>[-1,0,1].forEach(c=>{ const y=y0+j*P, z=c*P; add(tube,G,0,y,z,GN); add(lid,LIDM,X1+.005,y,z,GN); add(ring1,DARK,X1+.005,y,z,GN); add(lid,P1,X0-.005,y,z,GN).rotation.y=PI; put(cy(.03,.03,.05,12),STEEL,X0-.045,y,z,GN,0,0,HP); cable([[X0-.06,y,z],[X0-.14,y-.05,z*.8],[X0-.08,-.25,z*.5],[-.5,-.27,z*.35]],.01,RUB,GN,14); }));
    [-.6,.32,1.2].forEach(x=>{ fuse([at(bx(.07,.035,WD+.05),x,yc+HT/2+.012,0),at(bx(.07,.035,WD+.05),x,yc-HT/2-.012,0),at(bx(.07,HT+.06,.035),x,yc,WD/2+.012),at(bx(.07,HT+.06,.035),x,yc,-WD/2-.012)],P1,GN); bolts([-1,1].flatMap(k=>[-.2,0,.2].map(v=>[x,yc+v,k*(WD/2+.034)])),'z',STEEL,GN,.01); });
    SIDES.forEach(sd=>{ add(bx(.86,.045,.01),TEAM,.76,yc,sd*(WD/2+.006),GN); [-.3,.75].forEach(x=>grab([x-.1,yc+.13,sd*(WD/2)],[x+.1,yc+.13,sd*(WD/2)],[0,0,sd*.045],STEEL,GN)); [-.45,1.05].forEach(x=>put(tor(.03,.009,6,14),STEEL,x,yc+HT/2+.03,sd*.3,GN)); number(sd>0?'2':'1',1.38,yc+.14,sd*(WD/2+.008),sd,GN,.12); }); add(bx(.3,.012,.8),TEAM,.74,yc+HT/2+.004,0,GN); }
  JG.project();
}});
