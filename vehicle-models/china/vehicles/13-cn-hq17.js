// HQ-17A: short-range surface-to-air missile vehicle on a 6x6 wheeled carrier. Eight vertical launch cells in a turning turret.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-hq17', nation:'China', name:'HQ-17A', role:'Mobile SAM launcher — 6×6, eight vertical launch cells, search and tracking radar', build(K){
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
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8), SLAT = paint(0x3f4631), FACE = M(0x4b5142,{roughness:.8}), LID = paint(0x777a5e), AMB = M(0x7a4d1c,{roughness:.4});

  // ---------- fittings ----------
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  // flat fuel cell with pressed ribs, filler cap and tie-down straps
  // round crew hatch with hinge, handle, locking bolts
  function hatch(x,y,z,r,mat,par,hinge=PI){
    put(cy(r+.045,r+.06,.05,28),mat,x,y+.02,z,par); put(lathe([[r,0],[r,.03],[r-.03,.05],[0,.062]],28),mat,x,y+.04,z,par);
    const hx=Math.cos(hinge), hz=Math.sin(hinge); put(bx(.1,.05,.18,.012),mat,x+hx*(r+.03),y+.06,z+hz*(r+.03),par,0,-hinge,0); put(cy(.016,.016,.2,8),STEEL,x+hx*(r+.07),y+.075,z+hz*(r+.07),par,HP,0,-hinge);
    grab([x-.06,y+.095,z-.07],[x-.06,y+.095,z+.07],[0,.03,0],STEEL,par);
    bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*(r+.03),y+.047,z+Math.sin(i*PI/5)*(r+.03)]),'y',STEEL,par,.01);
  }
  // vision block: hooded housing with a dark prism facing direction a
  function scope(x,y,z,a,mat,par,w=.15){ const g=group(x,y,z,par); g.rotation.y=-a; add(bx(.1,.07,w,.012),mat,0,.035,0,g); add(bx(.012,.036,w*.8),GLASS,.052,.037,0,g); add(bx(.13,.01,w+.02),mat,.012,.075,0,g); }
  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
  // flat-bar cage: thin horizontal slats on posts between plan points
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
  // digital three-tone woodland scheme: 8 cm square cells, projected from world space so it runs across plates
  const camoTex = (() => { const n=64, a=document.createElement('canvas'); a.width=a.height=512; const g=a.getContext('2d'); let s=5113; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const field=(fx,fy)=>{ const L=Array.from({length:fx*fy},r), f=t=>t*t*(3-2*t); return (x,y)=>{ const u=x/n*fx, v=y/n*fy, i=Math.floor(u), j=Math.floor(v), p=f(u-i), q=f(v-j), k=(c,d)=>L[(d%fy)*fx+c%fx]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const d1=field(6,9), d2=field(15,21), e1=field(5,8), e2=field(16,20), f1=field(9,13);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d=d1(x,y)*.72+d2(x,y)*.28+(r()-.5)*.05, e=e1(x,y)*.72+e2(x,y)*.28+(r()-.5)*.05;
      g.fillStyle = d>.6?'#2b3126':e>.62?'#5f5a43':f1(x,y)>.72?'#4b523a':'#414931'; g.fillRect(x*8,y*8,8,8); }
    const t=new THREE.CanvasTexture(a); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), GS = cam({flatShading:false}), P1 = paint(0x525a3c), W = paint(0x4d5639), BAG = paint(0x565640,{roughness:.95}), NET = paint(0x434a33,{roughness:.98});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // tubular stowage basket round the bustle: plan points, rail heights
  function basket(pts,ys,gap,par){ const L=[], r=.0125;
    for(let i=0;i<pts.length-1;i++){ const p=pts[i], q=pts[i+1], d=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.max(1,Math.round(d/gap));
      ys.forEach(y=>L.push(rodAt(V(p[0],y,p[1]),V(q[0],y,q[1]),r,6)));
      for(let k=0;k<n+(i===pts.length-2?1:0);k++){ const t=k/n, m=L2(p,q,t); L.push(rodAt(V(m[0],ys[0],m[1]),V(m[0],ys[ys.length-1],m[1]),r,6)); } }
    fuse(L,P1,par); }
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
  // laser warning receiver: small drum with slit windows
  function warner(x,y,z,par){ put(cy(.055,.065,.1,16),P1,x,y+.04,z,par); put(cy(.057,.057,.028,16),GLASS,x,y+.06,z,par); put(cy(.062,.062,.012,16),P1,x,y+.095,z,par); }
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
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
  const M2=M(0x7d5a2a);
  function tools2(g,x,y,z){ rod([x-.3,y+.03,z-.2],[x+.3,y+.03,z-.2],.016,WOOD,g); add(bx(.05,.03,.17),STEEL,x+.26,y+.035,z-.2,g); rod([x-.32,y+.028,z],[x+.32,y+.028,z],.013,STEEL,g); [-.2,.12].forEach(k=>add(bx(.03,.035,.3),STEEL,x+k,y+.02,z-.1,g)); }
  // surface frame: local +z points away from the plate (heading ry), y runs up it, tilt leans the plate back
  const face = (x,y,z,ry,tilt,par) => { const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(-(tilt||0),ry,0); return g; };
  const outward = sd => sd>0 ? 0 : Math.PI;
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
  // upright louvred intake on a face frame
  function louvre(g,w,h,n,mat,x=0,y=0){
    add(bx(w,h,.012),GAP,x,y,.004,g); fuse([at(bx(w+.04,.03,.034),x,y+h/2,.014),at(bx(w+.04,.03,.034),x,y-h/2,.014),at(bx(.03,h,.034),x-w/2,y,.014),at(bx(.03,h,.034),x+w/2,y,.014)],mat,g);
    for(let i=0;i<n;i++) put(bx(w-.03,.007,+(h/n*.62).toFixed(4)),SLAT,x,y-h/2+h*(i+.5)/n,.014,g,.6);
  }
  function slab(pts,d,x,y,z,mat,par){ const g=memo('s'+pts+d,()=>{ const q=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),{depth:d,bevelEnabled:false}); q.rotateY(HP); return q; }); return add(g,mat,x,y,z,par); }
  const eye=(x,y,z,par,ry=HP)=>put(tor(.036,.011,6,14),STEEL,x,y+.03,z,par,0,ry);
  // =====================================================================
  // CARRIER: 8.7 m long, 2.8 m wide, three driven axles, one under the cab and two under the turret
  // =====================================================================
  const AX=[2.95,-.95,-2.75], WR=.64, WZ=1.17, D=1.95, HW=1.4, AR=.75;
  const WH=makeWheel({r:WR,w:.45,rim:.29,lugs:22,studs:14,wm:W});
  const arc=(cx,b)=>row(PI-b,b,17,a=>[cx+AR*Math.cos(a),WR+AR*Math.sin(a)]);
  // cab lower half, then the long body, each cut out over its wheels
  extrude([[2.2,1.12],...arc(2.95,.62).slice(0),[3.66,.86],[3.78,.7],[4.22,.7],[4.42,.98],[4.38,1.72],[2.16,1.72],[2.16,1.12]].filter((p,i,q)=>!i||Math.hypot(p[0]-q[i-1][0],p[1]-q[i-1][1])>.01),HW*2,G,0,undefined,.02);
  extrude([[-4.24,1.2],[-4.1,1.04],...arc(-2.75,.5),...arc(-.95,.42),[-.12,.74],[2.0,.74],[2.08,.86],[2.08,D],[-4.24,D]],HW*2,G,0,undefined,.02);
  add(bx(7.6,.3,.9,.03),DARK,-.05,.92,0); add(bx(.1,.9,2.3),DARK,2.12,1.4,0); add(bx(6.0,.02,1.9),DARK,-1.0,1.36,0);
  AX.forEach((x,i)=>{ put(cy(.09,.09,1.8,14),W,x,WR,0,undefined,HP); put(new THREE.SphereGeometry(.21,18,12),W,x,WR,.05); add(bx(1.3,.05,1.9),DARK,x,1.41,0);
    SIDES.forEach(s=>{ placeWheel(WH,x,s*WZ,s,undefined,0,(i+(s>0?1:0))*HP); put(cy(.13,.15,.2,18),W,x,WR,s*.9,undefined,HP); beam([x,.5,s*.92],[x-.02,.66,s*.45],.07,.14,W); rod([x-.2,.6,s*.86],[x-.2,1.36,s*.76],.045,STEEL,undefined,14); rod([x-.2,.6,s*.86],[x-.2,.95,s*.815],.062,W,undefined,14); rod([x+.2,.62,s*.86],[x+.2,1.36,s*.78],.036,STEEL,undefined,12);
      // rolled lip round the arch, mud flap
      const q=i?.46:.62, o=row(q,PI-q,19,a=>[x+(AR+.05)*Math.cos(a),WR+(AR+.05)*Math.sin(a)]), n=row(PI-q,q,19,a=>[x+(AR-.004)*Math.cos(a),WR+(AR-.004)*Math.sin(a)]); extrude([...o,...n],.05,P1,s*(HW+.004),undefined,.006); bolts(row(q+.1,PI-q-.1,9,a=>[x+(AR+.024)*Math.cos(a),WR+(AR+.024)*Math.sin(a),s*(HW+.03)]),'z',STEEL,undefined,.01); }); });
  [[2.75,-.75],[-1.15,-2.55]].forEach(([p,q])=>rod([p,.74,.05],[q,.74,.05],.05,STEEL,undefined,14)); SIDES.forEach(s=>{ put(bx(.014,.42,.42),RUB,-3.56,.76,s*1.15,undefined,0,0,-.08); put(bx(.014,.34,.42),RUB,2.16,.94,s*1.15); });
  // ---------- cab: armoured forward-control cab with two raked screens ----------
  const CY=1.72, CT=2.82, FT=3.98, FB=4.38, SA=Math.atan(.17/(CT-CY));
  solid([[FB,CY,1.24],[4.2,CY,1.4],[2.16,CY,1.4]],[[FT,CT,1.08],[3.84,CT,1.23],[2.2,CT,1.23]],G);
  { const FL=Math.hypot(CT-CY,FB-FT), F=front((FB+FT)/2,(CY+CT)/2,Math.atan2(CT-CY,FB-FT));                     // +x runs down the screen
    SIDES.forEach(s=>{ const z=s*.56; add(bx(.74,.05,1.02,.012),P1,-.1,.012,z,F); add(bx(.64,.012,.92),GAP,-.1,.038,z,F); add(bx(.6,.012,.88),GLASS,-.1,.043,z,F); bolts([-.44,.24].flatMap(x=>row(-.44,.44,6,k=>[x,.04,z+k])),'y',STEEL,F,.01); rod([.27,.055,z+.24],[-.2,.055,z-.12],.008,DARK,F); rod([.05,.056,z-.3],[-.36,.056,z-.02],.009,RUB,F); put(cy(.022,.022,.03,10),DARK,.27,.05,z+.24,F); });
    fuse([at(bx(.012,.012,2.2),.38,.002,0)],GAP,F); put(bx(.24,.014,2.12,.004),P1,-.52,.1,0,F,0,0,.35); [-.9,0,.9].forEach(z=>add(bx(.12,.07,.03),P1,-.5,.04,z,F)); }
  // nose: intake louvres, lamps, bumper, hooks, folded step, stencil
  add(bx(.012,.34,1.3),GAP,4.4,1.44,0); for(let i=0;i<7;i++) put(bx(.05,.014,1.28),P1,4.42,1.3+i*.048,0,undefined,0,0,-.5); fuse([at(bx(.05,.035,1.38),4.42,1.63,0),at(bx(.05,.035,1.38),4.42,1.255,0),...[-.67,0,.67].map(z=>at(bx(.05,.4,.035),4.42,1.44,z))],P1);
  add(bx(.2,.3,2.76,.03),P1,4.38,.92,0); add(bx(.014,.012,2.6),GAP,4.485,1.0,0); put(bx(.02,.34,2.2,.006),P1,4.25,.72,0,undefined,0,0,-.9);
  SIDES.forEach(s=>{ const z=s*1.04; add(bx(.04,.22,.5,.012),P1,4.42,1.33,z); [-.12,.1].forEach(k=>{ put(lathe([[.082,-.02],[.09,0],[.082,.02],[.075,.012]],20),P1,4.45,1.33,z+k,undefined,0,0,-HP); put(cy(.076,.076,.014,20),LAMP,4.45,1.33,z+k,undefined,0,0,HP); });
    fuse([1.27,1.33,1.39].map(y=>rodAt(V(4.49,y,z-.24),V(4.49,y,z+.24),.006,6)).concat([-.24,-.01,.24].map(k=>rodAt(V(4.49,1.23,z+k),V(4.49,1.43,z+k),.006,6)),[-.24,.24].map(k=>rodAt(V(4.43,1.33,z+k),V(4.49,1.33,z+k),.006,6))),STEEL);
    add(bx(.02,.05,.14),AMB,4.445,1.17,z); hook(4.52,.88,s*.62,1,P1); add(bx(.02,.12,.3),GAP,4.482,.92,s*1.1); put(cy(.05,.05,.014,16),LAMP,4.495,.92,s*1.1,undefined,0,0,HP); });
  put(cy(.05,.05,.12,14),STEEL,4.52,.86,0,undefined,0,0,HP); grab([4.4,1.2,-.35],[4.4,1.2,.35],[.06,0,0],STEEL);
  { const g=group(4.482,.92,0); g.rotation.y=HP; number('628',0,.02,.004,1,g,.14); }
  // cab sides: door with armoured glass, rear fixed window, steps, mirrors, rails
  SIDES.forEach(s=>{ const o=s, CS=group(0,CY,s*1.4); CS.rotation.x=-s*SA;
    [[3.42,1.02],[2.54,.62]].forEach(([x,w],i)=>{ if(!i){ add(bx(w+.03,.98,.012),GAP,x,.52,o*.002,CS); add(bx(w,.95,.04,.008),G,x,.52,o*.014,CS); add(bx(w+.03,.26,.012),GAP,x,1.6,o*(HW+.002)); add(bx(w,.25,.03,.006),G,x,1.6,o*(HW+.008)); }
      add(bx(w-.16,.54,.05,.012),P1,x,.66,o*(i?.012:.034),CS); add(bx(w-.27,.43,.012),GAP,x,.66,o*(i?.038:.06),CS); add(bx(w-.3,.4,.012),GLASS,x,.66,o*(i?.041:.063),CS); bolts(row(-(w/2-.12),w/2-.12,5,k=>[x+k,.42,o*(i?.036:.058)]).concat(row(-(w/2-.12),w/2-.12,5,k=>[x+k,.9,o*(i?.036:.058)])),'z',STEEL,CS,.01); });
    add(bx(.18,.05,.035,.008),DARK,3.04,.24,o*.036,CS); [.2,.86].forEach(y=>put(cy(.02,.02,.13,10),STEEL,3.94,y,o*.03,CS)); put(cy(.05,.055,.03,18),P1,2.54,.18,o*.012,CS,HP); grab([2.88,.2,o*.004],[2.88,.75,o*.004],[0,0,o*.055],STEEL,CS); add(bx(1.66,.025,.05),P1,3.0,CT-.01,s*1.225);
    add(bx(.3,.03,.16,.006),P1,3.92,.78,s*1.42); add(bx(.3,.03,.12,.006),P1,3.95,1.12,s*1.43); add(bx(.26,.025,.22),STEEL,2.12,1.14,s*1.28); add(bx(.05,.04,.03),AMB,4.1,1.62,s*1.41);
    { const x=4.32,zz=s*1.64; rod([4.12,2.62,s*1.2],[x,2.64,zz],.012,DARK); rod([4.22,1.98,s*1.34],[x,2.0,zz],.012,DARK); rod([x,1.96,zz],[x,2.68,zz],.013,DARK); add(bx(.07,.36,.2,.025),DARK,x-.0,2.42,zz); add(bx(.006,.32,.16),GLASS,x-.038,2.42,zz); add(bx(.07,.16,.18,.02),DARK,x,2.12,zz); }
    [2.32,3.7].forEach(x=>eye(x,CT-.005,s*1.12)); add(bx(.07,.035,.1,.01),AMB,3.84,CT+.01,s*.98); });
  // cab roof: two hatches, sight, aerials, cover panel
  hatch(3.2,CT-.005,-.5,.27,G,undefined,PI); hatch(3.2,CT-.005,.5,.27,G,undefined,PI); add(bx(.44,.012,.7),TEAM,2.52,CT+.007,.0); fuse([-.2,.2].map(k=>at(bx(.02,.01,.72),2.52+k,CT+.012,0)),P1); whip(2.34,CT,-.98,1.6); put(lathe([[.1,0],[.1,.04],[.075,.065],[0,.075]],22),P1,3.72,CT,0); fuse([at(bx(.012,.01,2.2),2.8,CT+.002,0),at(bx(.012,.01,2.0),3.6,CT+.002,0)],P1); bolts(row(-1.0,1.0,12,z=>[2.26,CT+.004,z]).concat(row(-.9,.9,10,z=>[3.88,CT+.004,z])),'y',STEEL,undefined,.011);
  // ---------- power house behind the cab: intake louvres, exhaust, fans ----------
  const E0=.86, E1=2.06, ET=2.58; solid([[E1,D-.01,1.38],[E0,D-.01,1.38]],[[E1,ET,1.3],[E0,ET,1.3]],G);
  SIDES.forEach(s=>{ const g=face(1.46,2.265,s*1.341,outward(s),Math.atan(.08/.63)); s<0?louvre(g,.98,.46,9,P1):(door(g,.5,.46,G,-.28),louvre(g,.46,.44,9,P1,.27)); [E0+.1,E1-.1].forEach(x=>eye(x,ET-.005,s*1.2)); });
  grille(1.66,ET,-.42,.56,1.3,11,P1); { const x=1.3,z=.78; put(cy(.29,.29,.03,30),P1,1.66,ET+.012,z); put(cy(.25,.25,.014,30),GAP,1.66,ET+.03,z); fuse([.08,.15,.22].map(r=>at(tor(r,.006,5,26),1.66,ET+.04,z,HP)).concat([0,1,2].map(i=>at(bx(.5,.008,.012),1.66,ET+.04,z,0,i*PI/3))),P1); }
  panel(1.1,ET,-.6,.34,.9,G); hatch(1.12,ET-.004,.1,.17,G,undefined,0); put(cy(.075,.075,.24,18),SOOT,1.08,ET+.1,.95); put(cy(.09,.09,.16,18),P1,1.08,ET+.07,.95); put(cy(.06,.06,.012,16),GAP,1.08,ET+.217,.95); whip(.98,ET,-1.14,1.7); { const g=face(E0,2.26,0,-HP,0); door(g,.7,.44,G,-.5); door(g,.7,.44,G,.5); }
  // ---------- body sides ----------
  SIDES.forEach(s=>{ const fx=(x,y)=>face(x,y,s*(HW+.002),outward(s),0);
    door(fx(1.6,1.36),.78,.98,G); s>0?louvre(fx(.75,1.6),.74,.46,8,P1):door(fx(.75,1.6),.74,.46,G); door(fx(.75,1.08),.74,.44,G); door(fx(.1,1.26),.34,.78,G);
    [[-.62,.78],[-1.52,.86],[-2.44,.8],[-3.3,.76]].forEach(([x,w],i)=>{ const g=fx(x,1.735); i===1?louvre(g,w,.27,5,P1):(add(bx(w+.02,.3,.008),GAP,0,0,.002,g),add(bx(w,.28,.022,.006),G,0,0,.01,g),fuse([-.3,.3].map(k=>at(bx(.03,.07,.014),k*w,-.09,.026)),STEEL,g),fuse([-.33,.33].map(k=>at(cy(.012,.012,.1,8),k*w,.14,.022,0,0,HP)),STEEL,g),add(bx(w*.8,.012,.008),G,0,.03,.022,g)); });
    { const g=fx(-3.98,1.5); add(bx(.42,.7,.008),GAP,0,0,.002,g); add(bx(.4,.68,.1,.014),G,0,0,.045,g); fuse([-.12,.12].map(k=>at(bx(.03,.08,.014),k,.24,.1)),STEEL,g); fuse([-.15,.02].map(k=>at(bx(.32,.012,.008),0,k,.098)),G,g); }
    // team line under the deck edge, unbroken from tail to cab
    add(bx(6.26,.05,.016),TEAM,-1.06,1.91,s*(HW+.006)); add(bx(2.12,.05,.016),TEAM,3.24,1.45+.0,s*(HW+.012)).position.y=1.415+.02; bolts(row(-3.7,1.9,24,x=>[x,1.885-.04,s*(HW+.004)]),'z',STEEL,undefined,.01);
    [1.95,.3,-1.0,-4.05].forEach(x=>x<.7&&eye(x,D-.005,s*1.3)); [1.98,-.28].forEach(x=>add(bx(.07,.035,.014),AMB,x,.95,s*(HW+.008)));
    // hydraulic levelling jacks, stowed
    [.0,-3.86].forEach(x=>{ put(cy(.085,.085,.56,20),P1,x,1.0,s*1.08); put(cy(.055,.055,.12,16),LAMP,x,.68,s*1.08); put(lathe([[0,0],[.17,0],[.17,.025],[.06,.06],[0,.06]],24),P1,x,.58,s*1.08); });
    // tools and tow cable on the deck edge
    if(s>0){ rod([.0,D+.03,1.3],[.7,D+.03,1.3],.016,WOOD); add(bx(.24,.012,.18),STEEL,.05,D+.026,1.26); } else rod([.0,D+.03,-1.3],[.72,D+.03,-1.3],.014,STEEL); [.2,.6].forEach(x=>add(bx(.03,.04,.08),STEEL,x,D+.02,s*1.3)); });
  panel(.5,D,-.7,.5,.7,G); panel(.5,D,.7,.5,.7,G); SIDES.forEach(s=>panel(-3.78,D,s*.85,.6,.7,G)); { const g=group(-3.7,D,0); add(bx(.6,.2,.7,.02),G,0,.1,0,g); grille(0,.2,0,.46,.56,7,P1,g); }
  // ---------- tail: doors, ladder, lamps, hooks, net roll ----------
  { const g=face(-4.262,1.56,0,-HP,0); door(g,.86,.6,G,-.72); door(g,.86,.6,G,.72); fuse([-.17,.17].map(k=>rodAt(V(k,-.5,.09),V(k,.5,.09),.014,8)).concat(row(-.42,.42,5,y=>rodAt(V(-.17,y,.09),V(.17,y,.09),.012,8)),[-.3,.34].flatMap(y=>[-.17,.17].map(k=>rodAt(V(k,y,0),V(k,y,.09),.012,8)))),STEEL,g); }
  add(bx(.16,.2,2.7,.02),P1,-4.24,1.1,0); SIDES.forEach(s=>{ add(bx(.05,.13,.4,.01),DARK,-4.34,1.1,s*1.1); [[-.13,TAIL],[-.02,AMB],[.09,TAIL]].forEach(([k,m])=>add(bx(.012,.08,.09),m,-4.37,1.1,s*1.1+k)); hook(-4.34,1.02,s*.55,-1,P1); }); put(cy(.05,.05,.2,14),STEEL,-4.36,1.02,0,undefined,0,0,HP); add(bx(.14,.18,.24,.015),STEEL,-4.32,1.02,0);
  roll(-4.12,D+.09,0,1.6,.09,NET);
  // =====================================================================
  // TURRET: tall slab-sided house, tracking radar on its face, launch cells through the middle, search radar at the back
  // =====================================================================
  const T=group(-1.35,1.95,0), YM=.86, TH=1.24;
  put(cy(1.32,1.34,.06,48),P1,0,.025,0,T); put(cy(1.22,1.22,.12,48),GAP,0,.07,0,T); bolts(Array.from({length:32},(_,i)=>[Math.cos(i*PI/16)*1.28,.06,Math.sin(i*PI/16)*1.28]),'y',STEEL,T,.012);
  frustum(mir([[1.46,.68],[1.2,1.1],[-1.5,1.14],[-1.74,.94]]),mir([[1.56,.7],[1.26,1.19],[-1.54,1.23],[-1.82,1.0]]),.12,YM,G,T);
  frustum(mir([[1.56,.7],[1.26,1.19],[-1.54,1.23],[-1.82,1.0]]),mir([[1.22,.62],[1.04,1.02],[-1.5,1.06],[-1.72,.9]]),YM,TH,G,T);
  SIDES.forEach(s=>{ [[[1.56,YM,.7],[1.26,YM,1.19]],[[1.26,YM,1.19],[-1.54,YM,1.23]],[[-1.54,YM,1.23],[-1.82,YM,1.0]],[[1.04,TH,1.02],[-1.5,TH,1.06]],[[1.22,TH,.62],[1.04,TH,1.02]],[[1.26,YM,1.19],[1.04,TH,1.02]],[[-1.5,TH,1.06],[-1.72,TH,.9]],[[-1.54,YM,1.23],[-1.5,TH,1.06]]].forEach(([a,b])=>beam([a[0],a[1],s*a[2]],[b[0],b[1],s*b[2]],.014,.014,P1,T));
    const f=x=>face(x,.49,s*(1.165+.0148*(.2-x)),outward(s),-Math.atan(.09/.74),T);
    { const g=f(.78); door(g,.62,.56,G); } { const g=f(.02); add(bx(.7,.6,.008),GAP,0,0,.002,g); add(bx(.68,.58,.022,.006),G,0,0,.01,g); number('628',0,0,.024,1,g,.24); bolts([-.3,0,.3].flatMap(x=>[-.25,.25].map(y=>[x,y,.026])),'z',STEEL,g,.011); } { const g=f(-.72); s>0?louvre(g,.6,.52,10,P1):door(g,.6,.56,G); } { const g=f(-1.27); door(g,.36,.56,G); }
    const u=face(-.2,1.05,s*1.125,outward(s),Math.atan(.17/.38),T); bolts(row(-1.15,1.15,14,x=>[x,-.12,.0]),'z',STEEL,u,.011); grab([-.9,.06,0],[-.3,.06,0],[0,0,.05],STEEL,u); grab([.3,.06,0],[.9,.06,0],[0,0,.05],STEEL,u);
    [.94,-1.4].forEach(x=>eye(x,TH-.005,s*.93,T,0)); smoke(1.47,.5,s*1.03,s*.75,3,1,P1,T); });
  // tracking radar: phased array in a faceted housing standing on the turret face
  { const R=group(1.42,.86,0,T); add(bx(.5,.95,.94,.03),G,-.06,.04,0,R); const A=group(.2,.18,0,R); A.rotation.z=.2; const oc=(a,b,c)=>[[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]];
    slab(oc(.6,.62,.2),.2,-.08,0,0,G,A); slab(oc(.57,.59,.19),.02,.12,0,0,P1,A); slab(oc(.52,.54,.17),.014,.136,0,0,FACE,A); fuse([...row(-.42,.42,8,k=>at(bx(.004,.98,.006),.1505,0,k)),...row(-.42,.42,8,k=>at(bx(.004,.006,.94),.1505,k,0))],P1,A); bolts(row(-.38,.38,7,z=>[.142,.565,z]).concat(row(-.38,.38,7,z=>[.142,-.565,z]),SIDES.flatMap(s=>row(-.38,.38,7,y=>[.142,y,s*.545]))),'x',STEEL,A,.011);
    fuse([-.36,0,.36].map(k=>at(bx(.05,.95,.05),-.1,0,k)),P1,A); SIDES.forEach(s=>{ rod([-.42,.36,s*.38],[.06,.62,s*.42],.024,STEEL,R,10); add(bx(.16,.2,.08,.012),P1,.05,.0,s*.63,A); }); cable([[-.1,.4,.3],[-.28,.54,.36],[-.42,.46,.4],[-.5,.38,.42]],.018,RUB,R,14); }
  // optical tracker beside the array
  { const g=group(1.06,TH-.03,-.78,T); put(cy(.12,.14,.1,24),P1,0,.04,0,g); [-.17,.17].forEach(z=>add(bx(.14,.28,.035,.01),P1,0,.2,z,g)); add(bx(.16,.05,.37),P1,0,.09,0,g); add(bx(.34,.24,.28,.022),G,.02,.24,0,g); put(cy(.075,.075,.02,22),GLASS,.194,.25,-.05,g,0,0,HP); put(cy(.036,.036,.02,16),GLASS,.194,.2,.08,g,0,0,HP); add(bx(.1,.01,.3),P1,.22,.37,0,g); }
  // ---------- launch block: eight upright cells, domed covers in two rows of four ----------
  const B=group(-.12,1.24,0,T);
  { const PX=.44, PZ=.66, BH=.3; add(bx(1.98,BH+.1,1.5,.025),G,0,BH/2-.05,0,B); add(bx(2.04,.05,1.56,.012),P1,0,.025,0,B); add(bx(1.88,.012,1.42),GAP,0,BH+.003,0,B);
    fuse([...[-2,-1,0,1,2].map(i=>at(bx(.045,.05,1.46),i*PX,BH+.012,0)),...[-1,0,1].map(k=>at(bx(1.84,.05,k?.045:.07),0,BH+.012,k*.71))],P1,B);
    const w=.365, d=.585, lidG=memo('lid',()=>fuse([at(bx(w,.05,d,.014),0,.028,0),at(bx(w-.07,.02,d-.07),0,.06,0)])), domeG=lathe([[.145,0],[.14,.014],[.1,.03],[0,.038]],26), ribG=fuse([at(bx(.024,.014,d-.1),-.158,.06,0),at(bx(.024,.014,d-.1),.158,.06,0),at(tor(.15,.007,5,26),0,.072,0,HP)]);
    const hw=fuse([...[-.11,.11].flatMap(k=>[at(cy(.02,.02,.09,10),k,.055,d/2+.012,0,0,HP),at(bx(.035,.014,.12),k,.062,d/2-.05)]),at(bx(.06,.03,.05),0,.05,-d/2+.006),...[-1,1].flatMap(a=>[-1,1].map(b=>at(cy(.011,.011,.02,6),a*.12,.075,b*.2)))]);
    [-1.5,-.5,.5,1.5].forEach(i=>SIDES.forEach(s=>{ const g=group(i*PX,BH+.012,s*.365,B); if(s<0) g.rotation.y=PI; add(lidG,LID,0,0,0,g); add(domeG,LID,0,.066,0,g); add(ribG,P1,0,0,0,g); add(hw,STEEL,0,0,0,g); }));
    SIDES.forEach(s=>{ bolts(row(-.9,.9,12,x=>[x,.2,s*.756]),'z',STEEL,B,.011); [-.66,-.22,.22,.66].forEach(x=>add(bx(.03,.22,.02),P1,x,.14,s*.755,B)); [-.86,.86].forEach(x=>eye(x,BH+.03,s*.71,B,0)); add(bx(1.7,.045,.012),TEAM,0,.07,s*.785,B); });
    cable([[-.95,.16,.3],[-1.06,.1,.34],[-1.12,.02,.36],[-1.2,.0,.38]],.018,RUB,B,14); }
  SIDES.forEach(s=>{ add(bx(.4,.012,.2),TEAM,-1.3,TH+.007,s*.86,T); });
  warner(.66,TH-.01,.92,T); warner(.66,TH-.01,-.96,T); whip(-1.58,TH-.01,-.84,1.7,T);
  // search radar: slab antenna on a turning mast over the turret rear
  put(cy(.24,.28,.1,32),P1,-1.42,TH+.04,0,T); put(cy(.18,.2,.34,28),G,-1.42,TH+.25,0,T); put(cy(.24,.24,.06,30),STEEL,-1.42,TH+.44,0,T); bolts(Array.from({length:12},(_,i)=>[-1.42+Math.cos(i*PI/6)*.255,TH+.095,Math.sin(i*PI/6)*.255]),'y',STEEL,T,.011);
  { const S=group(-1.42,TH+.47,0,T); add(bx(.28,.12,.8,.018),G,0,.06,0,S); SIDES.forEach(s=>{ add(bx(.18,.36,.06,.012),P1,0,.28,s*.34,S); put(cy(.055,.055,.05,18),STEEL,0,.4,s*.39,S,HP); rod([-.1,.11,s*.22],[-.15,.55,s*.22],.022,STEEL,S,10); });
    const A=group(0,.48,0,S); A.rotation.z=.2; add(bx(.13,.84,1.8,.03),G,.03,.16,0,A); add(bx(.012,.74,1.68),FACE,.1,.16,0,A); fuse([...row(-.7,.7,7,z=>at(bx(.006,.74,.01),.107,.16,z)),...row(-.1,.42,4,y=>at(bx(.006,.01,1.68),.107,y,0))],P1,A);
    fuse([...row(-.8,.8,6,z=>at(bx(.06,.8,.028),-.06,.16,z)),at(bx(.06,.03,1.7),-.06,-.14,0),at(bx(.06,.03,1.7),-.06,.46,0)],P1,A); add(bx(.1,.08,1.3,.012),P1,.03,.63,0,A); [-.45,0,.45].forEach(z=>add(bx(.012,.05,.34),FACE,.084,.63,z,A)); add(bx(.16,.3,.5,.015),P1,-.12,.14,0,A); SIDES.forEach(s=>add(bx(.09,.2,.24,.01),P1,-.09,.18,s*.52,A)); cable([[-.12,.08,.12],[-.22,.26,.16],[-.2,.42,.12],[-.12,.52,.08]],.015,RUB,S,14); }
  // turret back: cooling louvres
  { const g=face(-1.785,.5,0,-HP,-Math.atan(.08/.74),T); louvre(g,.84,.54,10,P1,-.44); door(g,.74,.56,G,.46); }
  projectCamo();
}});
