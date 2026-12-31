// Type 12 surface-to-ship missile launcher (JGSDF): 8x8 cab-forward truck, turning launcher with six long square canisters in two rows.
// Shots leave from the canister mouths, measured from the GN hinge: middle (5.09, 1.58, 0), columns z -.76 / 0 / +.76. GN hinge sits (-2.0, 1.02, 0) from T.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type12', nation:'Japan', name:'Type 12 SSM', role:'Shore missile truck — 8×8 carrier, six long-range anti-ship missiles', build(K){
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

  const {THREE, add, box, extrude, frustum, group, paint, M, mats, root} = K;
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
  // CHASSIS: channel frame, two steered axles in front, rear bogie, all driven
  // =====================================================================
  const R=.6, AX=[2.42,.86,-3.4,-4.9], WZ=1.03, FY=.96, FZ=.42;
  SIDES.forEach(sd=>{ add(bx(9.75,.24,.012),BLK,-1.25,FY,sd*FZ); [-.115,.115].forEach(k=>add(bx(9.75,.012,.08),BLK,-1.25,FY+k,sd*(FZ-.035))); bolts(row(-6,3.4,44,x=>[x,FY+(Math.round(x*7)%2?.06:-.06),sd*(FZ+.008)]),'z',STEEL,undefined,.01); });
  [3.5,1.65,.1,-1.2,-2.4,-4.15,-5.6,-6.05].forEach(x=>add(bx(.09,.2,.84,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.4,rim:.29,lugs:22,skew:.4,studs:10,face:.07,wm:W});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP)); axle(x,R,WZ,FZ,FY); });
  SIDES.forEach(sd=>{ // leaf packs, shock absorbers, bogie trunnion
    [0,1].forEach(j=>{ row(0,1,5,t=>add(bx(1.24-t*.85,.022,.08),STEEL,AX[j],.7+t*.1,sd*.52)); [-.62,.62].forEach(k=>add(bx(.07,.24,.1,.01),BLK,AX[j]+k,.8,sd*.5)); add(bx(.2,.14,.12),BLK,AX[j],.74,sd*.52); rod([AX[j]+.18,.64,sd*.62],[AX[j]+.3,1.1,sd*.48],.036,BLK,undefined,12); });
    row(0,1,6,t=>add(bx(1.45-t*.95,.024,.09),STEEL,-4.15,.62+t*.125,sd*.54)); put(cy(.09,.09,.2,18),BLK,-4.15,.74,sd*.52,undefined,HP); add(bx(.3,.3,.08,.012),BLK,-4.15,.84,sd*.47); });
  rod([2.3,.64,.1],[.95,.62,.1],.045,BLK,undefined,14); rod([.75,.66,.1],[-.5,.8,.08],.05,BLK,undefined,14); add(bx(.8,.4,.5,.04),BLK,-.85,.86,.06); rod([-1.2,.76,.1],[-3.25,.62,.1],.05,BLK,undefined,14); rod([-3.55,.62,.1],[-4.75,.62,.1],.045,BLK,undefined,14); add(bx(1.5,.46,.6,.05),BLK,2.5,.98,0);
  const arch=(x,r,a0,a1,n=20)=>row(0,1,n,t=>[x+Math.cos(mix(a0,a1,t))*r,R+Math.sin(mix(a0,a1,t))*r]);

  // =====================================================================
  // CAB: tall flat-faced steel cab over the front axle, split windscreen
  // =====================================================================
  const CB=1.62, CF=3.84, WB=3.8, CS=1.9, CR=2.78, HW=1.22, sl=.2, sw=.07, AR=.76;
  { const a0=PI-Math.asin((1.02-R)/AR), a1=Math.asin((.86-R)/AR), arc=arch(AX[0],AR,a0,a1);
    extrude([[CB,1.02],...arc,[3.76,.86],[CF,.94],[CF-.01,1.6],[WB+.01,CS-.04],[WB-.02,CS],[CB,CS]].reverse(),HW*2,G,0,undefined,.03);
    SIDES.forEach(sd=>{ cable(arc.map(([x,y])=>[AX[0]+(x-AX[0])*.985,R+(y-R)*.985,sd*(HW+.004)]),.024,RUB,undefined,30); }); }
  frustum(ring([[WB-.05,HW-.05],[CB+.03,HW-.05]]),ring([[WB-.05-sl,HW-.05-sw],[CB+.04,HW-.05-sw]]),CS-.01,CR,GLASS);
  { const x1=WB-.01-sl, lay=[[CR-.05,CB,x1,HW-sw+.01,.07],[CR+.03,CB,x1+.02,HW-sw+.015,.07],[CR+.09,CB+.05,x1-.06,HW-sw-.05,.09],[CR+.115,CB+.18,x1-.24,HW-sw-.18,.11]];
    const rr=([,a,b,w,k])=>{ const o=[]; [[b,1],[a,1],[a,-1],[b,-1]].forEach(([x,q],j)=>{ const p=x===b?1:-1; for(let i=0;i<=3;i++){ const t=(j*90+i*30)*PI/180; o.push([x-p*k+Math.cos(t)*k,q*(w-k)+Math.sin(t)*k]); } }); return o; };
    lay.slice(1).forEach((l,i)=>frustum(rr(lay[i]),rr(l),lay[i][0],l[0],G)); SIDES.forEach(sd=>add(bx(1.5,.02,.03),P1,2.4,CR-.01,sd*(HW-sw+.02))); }
  add(bx(.06,CR-CS,2.16),G,CB+.03,(CR+CS)/2,0); { const g=face(CB,2.34,0,-HP); add(bx(1.2,.4,.012),GAP,0,.04,.003,g); add(bx(1.12,.33,.012),GLASS,0,.04,.008,g); }
  SIDES.forEach(sd=>{ const z0=sd*(HW-.04), z1=sd*(HW-.04-sw), wx=WB-.03; beam([wx,CS,z0],[wx-sl,CR,z1],.11,.09,G); beam([CB+.13,CS,z0],[CB+.14,CR,z1],.24,.06,G); beam([CB+.03,CR-.04,z1],[wx-sl,CR-.04,z1],.1,.06,G); beam([CB+.03,CS+.02,z0],[wx,CS+.02,z0],.09,.06,G);
    beam([3.3,CS+.05,z0*1.004],[3.26,CR-.06,z1*1.004],.05,.04,G); beam([2.5,CS+.04,z0*1.004],[2.5,CR-.06,z1*1.004],.09,.055,G); beam([1.9,CS+.1,z0*1.0],[3.7,CS+.1,z0*1.0],.1,.055,G); beam([1.9,CR-.09,z1*1.012],[3.52,CR-.09,z1*1.012],.07,.05,G); beam([1.9,CS+.08,z0*1.002],[1.9,CR-.06,z1*1.002],.1,.055,G);
    fuse([rodAt(V(1.96,CS+.155,z0*1.018),V(3.24,CS+.155,z0*1.018),.011,6),rodAt(V(1.96,CR-.13,z1*1.022),V(3.22,CR-.13,z1*1.022),.011,6),rodAt(V(1.96,CS+.155,z0*1.018),V(1.96,CR-.13,z1*1.022),.011,6),rodAt(V(3.24,CS+.155,z0*1.018),V(3.22,CR-.13,z1*1.022),.011,6)],RUB); });
  add(bx(.07,.08,2.1),G,WB-.02-sl,CR-.03,0); add(bx(.09,.09,2.3),G,WB-.04,CS+.02,0); beam([WB-.03,CS,0],[WB-.03-sl,CR,0],.05,.08,G);
  { const g=group(WB-.03,CS+.06,0); g.rotation.z=Math.atan(sl/(CR-CS)); SIDES.forEach(sd=>{ const z=sd*.555; fuse([at(bx(.026,.03,.98),.0,.01,z),at(bx(.026,.03,.94),0,.65,z),at(bx(.026,.66,.03),0,.33,z+.475),at(bx(.026,.66,.03),0,.33,z-.475)],RUB,g); put(cy(.018,.018,.05,10),DARK,.02,-.02,z-.16,g,0,0,HP); rod([.03,-.01,z-.16],[.03,.36,z+.08],.007,DARK,g,6); rod([.024,.16,z-.03],[.024,.58,z+.16],.008,RUB,g,6); }); }
  // nose top: hinged service lid with louvres and handles. front: slatted intake between round lamps
  add(bx(.03,.05,2.3,.008),P1,CF-.0,1.62,0); fuse([-.62,.62].map(z=>at(bx(.02,.09,.5),CF+.0,1.76,z)),G);
  { const x=CF+.014; add(bx(.012,.4,1.28),GAP,x+.004,1.27,0); fuse(row(1.12,1.44,7,y=>at(bx(.045,.022,1.26),x+.018,y,0,0,0,-.35)),P1); fuse([1.06,1.485].map(y=>at(bx(.05,.04,1.36),x+.016,y,0)).concat([-.66,0,.66].map(z=>at(bx(.05,.44,.04),x+.016,1.27,z))),G);
    SIDES.forEach(sd=>{ const z=sd*.93; add(bx(.03,.3,.42,.008),P1,x+.008,1.27,z); put(lathe([[.1,-.02],[.115,.0],[.105,.03],[.092,.018]],24),STEEL,x+.02,1.28,z-sd*.06,undefined,0,0,-HP); put(cy(.095,.095,.018,22),LAMP,x+.024,1.28,z-sd*.06,undefined,0,0,HP); add(bx(.025,.12,.08,.008),AMB,x+.022,1.28,z+sd*.13);
      fuse([-.12,-.04,.04,.12].map(k=>rodAt(V(x+.075,1.14,z-sd*.06+k),V(x+.075,1.42,z-sd*.06+k),.006,6)).concat([1.14,1.42].flatMap(y=>[rodAt(V(x+.075,y,z-sd*.06-.12),V(x+.075,y,z-sd*.06+.12),.006,6),rodAt(V(x,y,z-sd*.06),V(x+.075,y,z-sd*.06),.006,6)])),STEEL); });
    bolts(row(-1.05,1.05,10,z=>[x+.012,1.555,z]),'x',STEEL,undefined,.01); }
  // bumper with tread top, hooks, plate, blackout lamp, marker rods
  add(bx(.2,.25,2.46,.025),P1,3.88,.83,0); add(bx(.16,.012,1.7),DARK,3.89,.96,0); fuse(row(-.8,.8,26,z=>at(bx(.14,.01,.012),3.89,.97,z)),STEEL); add(bx(.012,.13,.4),PALE,3.984,.83,0); fuse(row(-.13,.13,4,z=>at(bx(.006,.08,.035),3.992,.83,z)),DARK);
  SIDES.forEach(sd=>{ hook(4.0,.78,sd*.56,1,P1); add(bx(.03,.09,.16,.006),DARK,3.985,.85,sd*.98); put(cy(.036,.036,.012,14),LAMP,4.002,.85,sd*.98,undefined,0,0,HP); rod([3.86,.95,sd*1.18],[3.88,1.6,sd*1.2],.007,DARK,undefined,6); put(cy(.015,.015,.04,8),PALE,3.88,1.61,sd*1.2); });
  bolts([-.36,-.76,.36,.76].flatMap(z=>[.76,.9].map(y=>[3.984,y,z])),'x',STEEL);
  // cab sides: door, handle, hinges, steps, mirrors on tall frames, stripe
  SIDES.forEach(sd=>{ const g=face(3.02,1.5,sd*HW,outward(sd)), f=sd;
    fuse([at(bx(.013,.62,.008),.57*f,.03,.002),at(bx(.013,.62,.008),-.56*f,.03,.002),at(bx(1.14,.013,.008),.005*f,.33,.002)],GAP,g);
    fuse([at(bx(.86,.02,.014),0,.22,.004),at(bx(.4,.02,.014),-.2*f,.0,.004)],G,g); fuse([.24,-.06].map(y=>at(cy(.018,.018,.12,10),.6*f,y,.014)),STEEL,g); fuse([at(cy(.022,.022,.03,12),-.46*f,.13,.015,HP),at(bx(.14,.024,.016),-.4*f,.13,.036)],STEEL,g);
    rod([-.68*f,-.1,.05],[-.68*f,.68,-.0],.012,STEEL,g); rod([-.68*f,-.1,.05],[-.68*f,-.1,0],.01,STEEL,g);
    fuse([at(bx(.34,.025,.2),3.42,.5,sd*1.12),at(bx(.34,.025,.2),3.42,.78,sd*1.12),at(bx(.03,.56,.03),3.27,.76,sd*1.1),at(bx(.03,.56,.03),3.57,.76,sd*1.1)],BLK); fuse([.518,.798].flatMap(y=>row(-.12,.12,4,k=>at(bx(.012,.012,.18),3.42+k,y,sd*1.12))),STEEL);
    rod([3.74,1.96,sd*1.18],[3.88,1.98,sd*1.42],.012,STEEL); rod([3.56,2.7,sd*1.12],[3.88,2.62,sd*1.42],.012,STEEL); rod([3.88,1.94,sd*1.42],[3.88,2.66,sd*1.42],.012,STEEL); add(bx(.05,.36,.2,.016),BLK,3.895,2.42,sd*1.42); add(bx(.006,.32,.17),GLASS,3.868,2.42,sd*1.42); add(bx(.05,.14,.2,.016),BLK,3.895,2.12,sd*1.42); add(bx(.006,.11,.17),GLASS,3.868,2.12,sd*1.42);
    add(bx(2.1,.06,.014),TEAM,2.72,1.74,sd*(HW+.004)); number('61',2.12,1.5,sd*(HW+.004),sd,undefined,.15); add(bx(.06,.04,.02),AMB,3.74,1.5,sd*(HW+.006)); });
  // roof: crew hatch ring, marker lamps, aerials, recognition panel
  hatch(2.3,CR+.108,.45,.25,G,undefined,PI); add(bx(.62,.014,.6),TEAM,2.42,CR+.118,-.42); [-.72,-.24,.24,.72].forEach(z=>add(bx(.06,.04,.09,.01),AMB,3.42,CR+.09,z)); SIDES.forEach(sd=>[1.88,2.92].forEach(x=>put(tor(.034,.01,6,14),STEEL,x,CR+.115,sd*.88,undefined,0,HP))); bolts(row(1.9,2.85,8,x=>[x,CR+.118,.93]).concat(row(1.9,2.85,8,x=>[x,CR+.118,-.93])),'y',STEEL,undefined,.01);


  // =====================================================================
  // DECK: long platform, power unit behind the cab, lockers, four jacks
  // =====================================================================
  const DK=1.3, D0=1.5, D1=-6.2, DL=D0-D1, DC=(D0+D1)/2;
  add(bx(DL,.05,2.46),G,DC,DK-.025,0); SIDES.forEach(sd=>{ add(bx(DL,.14,.05,.008),G,DC,DK-.07,sd*1.235); add(bx(DL-.04,.06,.014),TEAM,DC,DK-.06,sd*1.263); add(bx(DL,.17,.1),BLK,DC,1.165,sd*FZ);
    [1.4,.1,-.4,-1.4,-2.5,-4.15,-5.6,-6.1].forEach(x=>add(bx(.07,.08,.8),BLK,x,1.22,sd*.82));
    for(let i=0;i<7;i++){ const x=.98-i*1.07; add(bx(1.0,.012,.24),P1,x,DK+.004,sd*1.09); fuse(row(-.44,.44,8,k=>at(bx(.045,.006,.19),x+k,DK+.012,sd*1.09)),P1); bolts(row(-.46,.46,4,k=>[x+k,DK+.008,sd*1.19]),'y',STEEL,undefined,.009); }
    add(bx(2.75,.02,.44),DARK,-4.15,1.235,sd*1.0); [-2.72,-5.58,.14].forEach(x=>put(bx(.018,.62,.42),RUB,x,.92,sd*1.02)); [-.36,-2.4,1.2].forEach(x=>add(bx(.06,.04,.014),AMB,x,DK-.13,sd*1.262));
    // lockers, fuel tank, air bottles between the axle pairs
    locker(face(-.95,.9,sd*.7,outward(sd)),1.15,.5,.5,G); add(bx(1.0,.1,.4),BLK,-.95,1.17,sd*.8);
    if(sd>0) locker(face(-2.08,.9,sd*.7,0),.92,.5,.5,G); else { add(bx(.92,.5,.5,.09),P1,-2.08,.88,-.93); [-2.36,-1.8].forEach(x=>{ add(bx(.04,.515,.515,.09),STEEL,x,.88,-.93); add(bx(.04,.16,.06),BLK,x,1.18,-.7); }); put(cy(.05,.05,.05,14),STEEL,-1.9,1.14,-1.08); } add(bx(.8,.08,.4),BLK,-2.08,1.17,sd*.8);
    // hydraulic jacks drawn up
    [[-.14,1.1],[-5.86,1.1]].forEach(([x,z])=>{ add(bx(.2,.18,.8,.012),P1,x,1.1,sd*(z-.4)); put(cy(.09,.09,.7,22),P1,x,.98,sd*z); [.68,1.26].forEach(y=>put(cy(.105,.105,.04,22),STEEL,x,y,sd*z)); put(cy(.055,.055,.16,16),LAMP,x,.58,sd*z); put(lathe([[0,0],[.19,0],[.2,.02],[.08,.06],[0,.06]],24),DARK,x,.45,sd*z); cable([[x+.08,1.22,sd*(z-.04)],[x+.16,1.2,sd*(z-.2)],[x+.12,1.17,sd*(z-.5)]],.011,RUB,undefined,14); }); });
  // power unit: louvred cabinet across the deck, exhaust, spare wheel
  function louvre(g,w,h,x){ add(bx(w,h,.012),GAP,x,0,.004,g); for(let i=0;i<8;i++) put(bx(w-.02,h/11,.01),P1,x,-h/2+h*(i+.5)/8,.02,g,-.55); fuse([at(bx(w+.05,.035,.04),x,h/2,.014),at(bx(w+.05,.035,.04),x,-h/2,.014),at(bx(.035,h,.04),x-w/2,0,.014),at(bx(.035,h,.04),x+w/2,0,.014)],G,g); }
  { const x=1.06, h=.92, y=DK+h/2; add(bx(.7,h,1.5,.025),G,x,y,.42); { const g=face(x-.35,y,.42,-HP); door(g,.62,.74,G,-.36); louvre(g,.6,.68,.36); } { const g=face(x,y,1.17,0); door(g,.52,.7,G,0); }
    grille(x,DK+h,.66,.5,.7,8,P1); put(cy(.05,.05,.3,16),SOOT,x+.12,DK+h+.13,-.12); put(cy(.065,.065,.2,16),P1,x+.12,DK+h+.1,-.12); put(cy(.04,.04,.01,14),GAP,x+.12,DK+h+.282,-.12); [-.25,.25].forEach(k=>[-.2,1.05].forEach(z=>put(tor(.034,.01,6,14),STEEL,x+k,DK+h+.025,z,undefined,0,HP)));
    const sp=group(1.06,DK+R+.02,-.74), o=group(0,0,0,sp); o.rotation.x=-HP; wheelParts(WH,o); beam([1.06,DK,-.5],[1.06,DK+1.1,-.5],.1,.05,STEEL); add(bx(.5,.05,.4),P1,1.06,DK+.015,-.74); rod([1.06,DK+.62,-.5],[1.06,DK+.62,-.94],.022,STEEL); }
  whip(1.3,DK+.9,1.05,2.0); whip(1.3,DK+.9,-.24,1.6);
  [[.3,.0,.6,1.5],[-.5,0,.6,1.5]].forEach(([x,z,l,w])=>panel(x,DK,z,l,w,G)); SIDES.forEach(sd=>[.55,-.7,-1.9,-4.3,-5.5].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DK+.03,sd*.9,undefined,HP-.5,0))); [0,.12].forEach(k=>cable([[.71,DK+.12,.1+k],[.5,DK+.05,.2+k],[-.8,DK+.03,.34+k],[-1.95,DK+.06,.2+k]],.022,RUB));
  // tail: beam, lamps, tow gear, ladder, cable reel, tools
  { const X=-6.2; add(bx(.1,.28,2.4,.012),P1,X-.02,1.12,0); SIDES.forEach(sd=>{ tail(X-.1,1.1,sd*.96); hook(X-.1,.98,sd*.42,-1,P1); add(bx(.012,.05,.09),TAIL,X-.077,1.22,sd*1.14); });
    add(bx(.16,.18,.22,.014),STEEL,X-.06,1.0,0); add(bx(.012,.1,.36),PALE,X-.078,1.17,.62); { const z=-.66; [-.16,.16].forEach(k=>rod([X-.1,.52,z+k],[X-.1,1.06,z+k],.014,STEEL)); [.55,.75,.95].forEach(y=>rod([X-.1,y,z-.16],[X-.1,y,z+.16],.012,STEEL)); } }
  { const x=-5.95, y=DK+.22, z=.92; put(cy(.1,.1,.36,16),RUB,x,y,z,undefined,HP); fuse(row(-.14,.14,7,k=>at(tor(.115,.02,6,18),x,y,z+k)),RUB); [-.2,.2].forEach(k=>{ put(cy(.18,.18,.02,22),P1,x,y,z+k,undefined,HP); beam([x-.1,DK,z+k*1.1],[x,y,z+k*1.1],.035,.025,STEEL); beam([x+.1,DK,z+k*1.1],[x,y,z+k*1.1],.035,.025,STEEL); }); put(cy(.015,.015,.5,8),STEEL,x,y,z,undefined,HP); }
  add(bx(.36,.28,.5,.014),P1,-5.95,DK+.14,-.9); add(bx(.38,.03,.52,.008),G,-5.95,DK+.29,-.9);
  [-1,1].forEach(s=>{ const z=1.08*s; if(s>0){ rod([-1.6,DK+.045,z],[-.7,DK+.045,z],.016,WOOD); add(bx(.25,.012,.16),STEEL,-.58,DK+.035,z); rod([-1.7,DK+.04,z-.1],[-.6,DK+.04,z-.1],.012,STEEL); [-1.4,-.9].forEach(x=>add(bx(.03,.05,.2),STEEL,x,DK+.025,z-.05)); } else roll(-.2,DK+.11,z+.06,.9,.1,NET,undefined,HP); });

  // =====================================================================
  // LAUNCHER: turntable, trunnion fork at the tail, long cradle, six square canisters in two rows of three
  // =====================================================================
  const T=group(-3.0,1.3,0); T.userData.part='T';
  put(cy(.98,1.02,.07,44),P1,0,.03,0,T); put(cy(.92,.92,.08,44),STEEL,0,.09,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*.96,.07,Math.sin(i*PI/14)*.96]),'y',STEEL,T,.012);
  extrude([[-2.42,.13],[1.3,.13],[1.45,.18],[1.45,.3],[-2.42,.3]],1.5,G,0,T,.015); fuse(row(-1.0,1.2,8,x=>at(bx(.045,.01,1.4),x,.304,0)),P1,T);
  const XB=-2.0, YB=1.02, W2=1.17;
  SIDES.forEach(sd=>{ extrude([[-2.42,.2],[-1.2,.2],[-1.8,YB+.12],[-1.9,YB+.17],[-2.1,YB+.17],[-2.2,YB+.1]],.09,G,sd*.8,T,.01); fuse([at(bx(1.15,.045,.13),-1.84,.29,sd*.8),at(bx(.045,.78,.13),-2.32,.62,sd*.8,0,0,-.2)],G,T); put(cy(.13,.13,.14,24),P1,XB,YB,sd*.83,T,HP); put(cy(.07,.07,.2,20),STEEL,XB,YB,sd*.83,T,HP); bolts(Array.from({length:6},(_,i)=>[XB+Math.cos(i*PI/3)*.1,YB+Math.sin(i*PI/3)*.1,sd*.905]),'z',STEEL,T,.01);
    // elevation rams, front rest posts
    const a=[.9,.38], b=[-.1,1.2], m=[.38,.8]; rod([...a,sd*.5],[...m,sd*.5],.08,P1,T,20); rod([...m,sd*.5],[...b,sd*.5],.05,LAMP,T,16); add(bx(.22,.18,.2,.012),P1,.9,.36,sd*.5,T); add(bx(.16,.14,.18,.012),P1,-.1,1.22,sd*.5,T); });
  add(bx(.7,.36,.42,.014),P1,-.62,.48,.0,T); fuse([-.2,0,.2].map(x=>at(cy(.032,.032,.05,14),-.62+x,.68,.0)),STEEL,T); [0,1,2].forEach(i=>cable([[-.82+i*.2,.69,0],[-1.1,.72,(i-1)*.08],[-1.5,.56,(i-1)*.1],[-1.85,.8,(i-1)*.12]],.02,RUB,T,18));
  const GN=group(XB,YB,0,T); GN.userData.part='GN';
  const B=group(0,0,0,GN); B.rotation.z=.12;                                                     // carried slightly nose-up
  const S=.7, P=.76, Q=.78, X0=-.62, X1=5.2, LL=X1-X0, XM=(X0+X1)/2, y0=.22;
  // cradle: two long beams, cross members, clamping frames over the bank
  SIDES.forEach(sd=>add(bx(LL-.5,.16,.12,.01),G,XM,.06,sd*.56,B)); fuse(row(X0+.3,X1-.35,7,x=>at(bx(.12,.08,2.28),x,.16,0)),P1,B); put(cy(.07,.07,1.6,20),STEEL,0,0,0,B,HP);
  [.35,2.35,4.35].forEach(x=>{ const h=2*Q+.02; fuse([at(bx(.12,.07,2.38),x,y0+h+.0,0),at(bx(.12,h+.06,.06),x,y0+h/2,W2),at(bx(.12,h+.06,.06),x,y0+h/2,-W2),at(bx(.09,.06,2.3),x,y0+Q-.04,0),...[-1,1].map(k=>at(bx(.09,h,.04),x,y0+h/2,k*P/2))],G,B); if(x<1) SIDES.forEach(k=>beam([-.1,.5,k*W2],[1.2,.06,k*.9],.05,.04,P1,B)); bolts([-1,1].flatMap(k=>row(.1,1.45,5,v=>[x,y0+v,k*(W2+.03)])),'z',STEEL,B,.012); });
  // canister: square tube with stiffening ribs, pale ribbed lid
  const tube=fuse([at(bx(LL-.06,S,S,.02),XM,0,0),...row(X0+.18,X1-.18,9,x=>at(bx(.05,S+.035,S+.035,.008),x,0,0)),...[-1,1].flatMap(a=>[at(bx(LL-.4,.03,.06),XM,a*(S/2+.008),0),at(bx(LL-.4,.06,.03),XM,0,a*(S/2+.008))])]);
  const LIDM=paint(0x74766a), lid=fuse([at(bx(.05,S+.03,S+.03,.01),0,0,0),at(bx(.03,S-.12,S-.12,.01),.03,0,0)]), rib=fuse([at(bx(.02,S*1.2,.035),.044,0,0,PI/4),at(bx(.02,S*1.2,.035),.044,0,0,-PI/4),at(cy(.08,.08,.03,18),.05,0,0,0,0,HP)]), bolt=fuse([-1,1].flatMap(a=>[-1,0,1].flatMap(b=>[at(cy(.013,.013,.02,6),.034,a*(S/2-.03),b*(S/2-.035),0,0,HP),at(cy(.013,.013,.02,6),.034,b*(S/2-.035),a*(S/2-.03),0,0,HP)]))), plug=fuse([at(cy(.05,.05,.07,16),0,0,0,0,0,HP),at(cy(.03,.03,.05,14),0,.12,.14,0,0,HP),at(bx(.05,.1,.14),0,-.15,0)]);
  [0,1].forEach(j=>[-1,0,1].forEach(c=>{ const y=y0+S/2+j*Q, z=c*P; add(tube,G,0,y,z,B); add(lid,LIDM,X1+.0,y,z,B); add(rib,P1,X1+.002,y,z,B); add(bolt,STEEL,X1,y,z,B); add(lid,P1,X0,y,z,B).rotation.y=PI; add(plug,STEEL,X0-.045,y,z,B);
    cable([[X0-.07,y,z],[X0-.17,y-.12,z*.85],[X0-.12,.1,z*.5],[-.45,-.04,z*.35]],.015,RUB,B,16);
    if(c){ fuse([.9,1.8,3.1,3.8].map(x=>at(bx(.05,.08,.02),x,y,c*(P+S/2+.024))),STEEL,B); grab([1.25,y+.08,c*(P+S/2)],[1.55,y+.08,c*(P+S/2)],[0,0,c*.05],STEEL,B); add(bx(.34,.16,.02,.004),P1,3.45,y-.16,c*(P+S/2+.01),B); number(String(c>0?2+j*2:1+j*2),4.8,y+.08,c*(P+S/2+.022),c,B,.17); }
    if(j) [1.3,3.4].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,y+S/2+.045,z,B)); }));
  SIDES.forEach(sd=>add(bx(3.7,.06,.012),TEAM,2.35,y0+Q-.04,sd*(P+S/2+.03),B)); add(bx(.4,.014,2.1),TEAM,2.9,y0+Q+S+.02,0,B);
  root.children.forEach(o=>{ o.position.x+=1.12; });
  JG.project();
}});
