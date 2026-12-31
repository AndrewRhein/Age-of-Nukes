// DF-21D launcher: 10x10 heavy truck with one long sealed launch canister lying level over the cab.
// T: erector base at the tail, origin on the turning axis at deck height. GN: canister and cradle, origin at the erector hinge.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-df21d', nation:'China', name:'DF-21D', role:'Anti-ship ballistic missile launcher (10×10)', build(K){
  const {THREE, box, paint, M, mats} = K; let ROOT = K.root;   // default parent of every part below
  const add = (g,m,x=0,y=0,z=0,p) => K.add(g,m,x,y,z,p||ROOT), group = (x=0,y=0,z=0,p) => K.group(x,y,z,p||ROOT);
  const extrude = (a,d,m,z=0,p,b=.05) => K.extrude(a,d,m,z,p||ROOT,b), frustum = (a,b,y0,y1,m,p) => K.frustum(a,b,y0,y1,m,p||ROOT);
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
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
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
  const BLK = paint(0x2f312a), AMB = M(0x7d5a2a,{roughness:.4}), WS = paint(0x4d5639,{flatShading:false});
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>a+(b-a)*t;
  // one driven axle: tube, differential, drums, brake chambers with hoses
  function axle(x,R,wz,FZ,FY){ put(cy(.075,.075,wz*1.64,16),BLK,x,R,0,undefined,HP); put(lathe([[0,-.2],[.1,-.18],[.19,-.08],[.2,.0],[.19,.08],[.1,.18],[0,.2]],24),BLK,x,R,.1,undefined,0,0,HP); put(cy(.17,.17,.05,24),STEEL,x,R,.1,undefined,HP);
    SIDES.forEach(sd=>{ put(cy(.15,.17,.12,20),BLK,x,R,sd*(wz-.24),undefined,HP); put(cy(.075,.075,.1,18),BLK,x+.2,R+.12,sd*(wz-.42),undefined,0,0,HP); rod([x+.2,R+.02,sd*(wz-.42)],[x,R,sd*(wz-.4)],.018,STEEL); cable([[x+.24,R+.14,sd*(wz-.42)],[x+.32,R+.26,sd*(FZ+.08)],[x+.3,FY-.04,sd*(FZ+.01)]],.009,RUB,undefined,14); }); }
  // lamp cluster on the tail
  function tail(x,y,z){ add(bx(.06,.12,.36,.01),BLK,x,y,z); [TAIL,AMB,LAMP].forEach((m,i)=>add(bx(.012,.08,.09),m,x-.033,y,z-.11+i*.11)); }
  // jerrycan standing on a rack
  function can(x,y,z,mat,ry=0,par){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.44,.15,.03),mat,0,.22,0,g); fuse([-.09,0,.09].map(k=>at(cy(.01,.01,.09,8),k,.465,0,HP)),mat,g); put(cy(.026,.026,.05,12),STEEL,-.12,.455,0,g); add(bx(.35,.02,.16),STEEL,0,.24,0,g); }
  const CAN = paint(0x59614a,{flatShading:false}), CAN2 = paint(0x4b523c,{flatShading:false}), CHR = M(0x7c8079,{roughness:.4,metalness:.35});
  // =====================================================================
  // CHASSIS: deep channel frame, two axles in front, three close together at the rear
  // =====================================================================
  const OX=1.36; ROOT=group(OX,0,0);                                                            // cab end is modelled in its own frame, 1.36 m ahead of the centre
  const R=.68, AX=[3.62,1.42,-3.55,-5.0,-6.45], WZ=1.25, FY=1.12, FZ=.46;
  SIDES.forEach(sd=>{ add(bx(14.4,.32,.014),BLK,-1.6,FY,sd*FZ); [-.155,.155].forEach(k=>add(bx(14.4,.014,.1),BLK,-1.6,FY+k,sd*(FZ-.045))); bolts(row(-8.6,5.4,62,x=>[x,FY+(Math.round(x*7)%2?.075:-.075),sd*(FZ+.009)]),'z',STEEL,undefined,.011); });
  [5.3,4.6,2.5,.6,-.8,-2.4,-4.3,-5.7,-7.4,-8.5].forEach(x=>add(bx(.1,.26,.9,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.48,rim:.29,lugs:22,skew:.46,studs:14,face:.1,wm:WS});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP);
      beam([x-.66,.98,sd*.5],[x,.6,sd*.8],.09,.1,BLK); add(bx(.16,.2,.14,.01),BLK,x-.66,1.0,sd*.52); put(cy(.1,.11,.34,20),RUB,x-.02,.98,sd*.64); rod([x+.2,.62,sd*.8],[x+.34,1.22,sd*.56],.045,BLK,undefined,14); add(bx(.3,.1,.26,.012),BLK,x,1.16,sd*.6); });
    axle(x,R,WZ,FZ,FY); });
  [[3.4,1.65],[1.2,.35],[-.45,-3.3],[-3.8,-4.75],[-5.25,-6.2]].forEach(([a,b])=>rod([a,.75,.1],[b,.75,.1],.05,BLK,undefined,14)); add(bx(.9,.44,.56,.04),BLK,-.05,.92,.06); add(bx(1.6,.5,.66,.05),BLK,2.4,1.1,0);
  const arch=(x,r,a0,a1,n=20)=>row(0,1,n,t=>[x+Math.cos(mix(a0,a1,t))*r,R+Math.sin(mix(a0,a1,t))*r]);

  // CAB: wide low forward cab, raked split screen, two doors a side
  // =====================================================================
  const CF=5.96, CB=3.04, CS=1.8, CR=2.64, HW=1.5, sl=.46, sw=.1, AR=.85;
  { const a0=PI-Math.asin((1.3-R)/AR), a1=Math.asin((.88-R)/AR), arc=arch(AX[0],AR,a0,a1);
    extrude([[CB,1.3],...arc,[5.72,.88],[5.93,1.06],[CF+.04,1.62],[CF-.02,CS],[CB,CS]].reverse(),HW*2,G,0,undefined,.035);
    SIDES.forEach(sd=>cable(arc.map(([x,y])=>[AX[0]+(x-AX[0])*.99,R+(y-R)*.99,sd*(HW+.002)]),.02,RUB,undefined,30)); }
  frustum(ring([[CF-.08,HW-.05],[CB+.03,HW-.05]]),ring([[CF-.08-sl,HW-.05-sw],[CB+.05,HW-.05-sw]]),CS-.01,CR,GLASS);
  { const x1=CF-.04-sl, lay=[[CR-.04,CB,x1,1.42,.08],[CR+.05,CB,x1+.03,1.425,.08],[CR+.12,CB+.05,x1-.07,1.35,.1],[CR+.15,CB+.2,x1-.3,1.2,.12]];
    const rr=([,a,b,w,k])=>{ const o=[]; [[b,1],[a,1],[a,-1],[b,-1]].forEach(([x,q],j)=>{ const p=x===b?1:-1; for(let i=0;i<=3;i++){ const t=(j*90+i*30)*PI/180; o.push([x-p*k+Math.cos(t)*k,q*(w-k)+Math.sin(t)*k]); } }); return o; };
    lay.slice(1).forEach((l,i)=>frustum(rr(lay[i]),rr(l),lay[i][0],l[0],G)); SIDES.forEach(sd=>add(bx(2.3,.02,.03),P1,4.25,CR-.0,sd*1.43)); }
  SIDES.forEach(sd=>{ const z0=sd*(HW-.045), z1=sd*(HW-.045-sw); beam([CF-.06,CS,z0],[CF-.06-sl,CR,z1],.13,.1,G); beam([4.44,CS,z0],[4.42,CR,z1],.24,.07,G); beam([CB+.1,CS,z0],[CB+.12,CR,z1],.24,.07,G); beam([CB+.03,CR-.04,z1],[CF-sl-.06,CR-.04,z1],.12,.07,G); beam([CB+.03,CS+.03,z0],[CF-.06,CS+.03,z0],.1,.07,G);
    beam([5.3,CS+.05,z0*1.003],[5.22,CR-.06,z1*1.003],.035,.03,RUB); [[4.58,5.62],[3.3,4.3]].forEach(([a,b])=>beam([a,CS+.09,z0*1.002],[b,CS+.09,z0*1.002],.022,.022,RUB)); });
  add(bx(.08,.09,2.7),G,CF-.05-sl,CR-.03,0); add(bx(.1,.1,2.88),G,CF-.06,CS+.02,0); beam([CF-.06,CS,0],[CF-.06-sl,CR,0],.05,.11,G);
  { const g=group(CF-.063,CS+.07,0); g.rotation.z=Math.atan(sl/(CR-CS)); SIDES.forEach(sd=>{ const z=sd*.7; fuse([at(bx(.03,.035,1.24),0,.01,z),at(bx(.03,.035,1.16),0,.8,z),at(bx(.03,.8,.035),0,.4,z+.6-.02),at(bx(.03,.8,.035),0,.4,z-.6+.02)],RUB,g); put(cy(.02,.02,.04,10),DARK,.02,-.02,z-.2,g,0,0,HP); rod([.03,-.01,z-.2],[.03,.48,z+.1],.007,DARK,g,6); rod([.024,.2,z-.03],[.024,.74,z+.22],.008,RUB,g,6); }); }
  // nose: access panel, slotted intake, grab rails, lamps in the bumper
  { const g=face(CF+.054,1.36,0,HP,-.0); g.rotation.x=.135;
    add(bx(2.1,.34,.02),GAP,0,.0,-.005,g); fuse(row(-.13,.13,6,y=>at(bx(2.06,.026,.036),0,y,.01,-.3)),P1,g); fuse([at(bx(2.18,.045,.05),0,.185,.006),at(bx(2.18,.045,.05),0,-.185,.006),...[-1.07,-.36,.36,1.07].map(x=>at(bx(.045,.4,.05),x,0,.006))],G,g); bolts(row(-1.0,1.0,9,x=>[x,.185,.032]).concat(row(-1.0,1.0,9,x=>[x,-.185,.032])),'z',STEEL,g,.009);
    [-.7,.7].forEach(x=>grab([x-.2,.29,-.0],[x+.2,.29,-.0],[0,.0,.055],STEEL,g)); SIDES.forEach(k=>{ add(bx(.12,.07,.03,.006),AMB,k*1.32,.05,.0,g); rod([k*1.24,-.1,.05],[k*1.24,.27,.05],.012,STEEL,g); [-.1,.27].forEach(y=>rod([k*1.24,y,-.02],[k*1.24,y,.05],.01,STEEL,g)); }); }
  solid([[5.55,.62,1.44],[5.86,.62,1.42],[6.08,.62,1.06]],[[5.55,1.04,1.5],[5.9,1.04,1.48],[6.13,1.04,1.1]],P1); solid([[5.5,.5,.8],[5.85,.52,.8]],[[5.5,.64,1.2],[6.05,.63,1.02]],P1);
  SIDES.forEach(sd=>{ const z=sd*.82; add(bx(.012,.25,.44),GAP,6.108,.83,z); [-.1,.1].forEach(k=>{ put(lathe([[.088,-.02],[.098,.0],[.09,.02],[.08,.012]],22),P1,6.112,.84,z+k,undefined,0,0,-HP); put(cy(.082,.082,.014,20),LAMP,6.114,.84,z+k,undefined,0,0,HP); });
    fuse([...[-.21,0,.21].map(k=>rodAt(V(6.16,.71,z+k),V(6.16,.97,z+k),.007,6)),...[.71,.97].flatMap(y=>[rodAt(V(6.16,y,z-.21),V(6.16,y,z+.21),.007,6),rodAt(V(6.09,y,z-.21),V(6.16,y,z-.21),.007,6),rodAt(V(6.09,y,z+.21),V(6.16,y,z+.21),.007,6)])],STEEL);
    put(tor(.06,.022,8,16,PI*1.5),STEEL,6.18,.78,sd*.42,undefined,0,0,-.8); add(bx(.06,.16,.14,.01),STEEL,6.11,.8,sd*.42); { const g=group(6.02,.85,sd*1.29); g.rotation.y=-sd*Math.atan2(.23,.38); add(bx(.03,.07,.17,.006),AMB,-.0,0,0,g); }
    rod([5.95,1.02,sd*1.36],[5.98,1.62,sd*1.4],.007,DARK,undefined,6); put(cy(.015,.015,.04,8),PALE,5.98,1.63,sd*1.4); });
  add(bx(.014,.12,.46),PALE,6.112,.88,0); bolts([-.6,-.2,.2,.6].flatMap(z=>[.68,.98].map(y=>[6.11,y,z*.9])),'x',STEEL); add(bx(.26,.02,1.8),DARK,5.98,1.05,0); fuse(row(-.85,.85,28,z=>at(bx(.22,.01,.012),5.98,1.063,z)),STEEL);
  // cab sides
  SIDES.forEach(sd=>{ const g=face(4.5,1.5,sd*HW,outward(sd)), f=sd;
    fuse([at(bx(.013,.94,.008),1.2*f,-.14,.002),at(bx(.013,.94,.008),.02*f,-.02+.0,.002),at(bx(.013,.42,.008),-.1*f,.1,.002),at(bx(.013,.5,.008),-1.28*f,.05,.002),at(bx(1.18,.013,.008),.61*f,-.58,.002)],GAP,g);
    fuse([at(bx(.9,.022,.014),.62*f,.16,.004),at(bx(.9,.022,.014),.62*f,-.2,.004),at(bx(.022,.38,.014),1.07*f,-.02,.004),at(bx(.022,.38,.014),.17*f,-.02,.004),at(bx(.96,.022,.014),-.7*f,.2,.004)],G,g);
    fuse([[1.21,.15],[1.21,-.45],[-.09,.2],[-.09,.02]].map(([x,y])=>at(cy(.02,.02,.13,10),x*f,y,.014)),STEEL,g); fuse([[.14,.06],[-1.18,.12]].flatMap(([x,y])=>[at(cy(.024,.024,.03,12),x*f,y,.015,HP),at(bx(.15,.026,.016),(x+.06)*f,y,.036)]),STEEL,g);
    [1.32,-1.38].forEach(x=>{ rod([x*f,-.3,.05],[x*f,.26,.05],.012,STEEL,g); [-.3,.26].forEach(y=>rod([x*f,y,0],[x*f,y,.05],.01,STEEL,g)); });
    // folding steps under the front door
    fuse([at(bx(.5,.025,.2),5.0,.56,sd*1.4),at(bx(.03,.36,.03),4.78,.73,sd*1.36),at(bx(.03,.36,.03),5.22,.73,sd*1.36),at(bx(.5,.03,.05),5.0,.9,sd*1.36)],BLK); fuse(row(-.2,.2,6,k=>at(bx(.012,.012,.18),5+k,.578,sd*1.4)),STEEL);
    rod([5.72,1.84,sd*1.46],[5.95,1.9,sd*1.7],.013,STEEL); rod([5.45,2.6,sd*1.36],[5.95,2.48,sd*1.7],.013,STEEL); rod([5.95,1.86,sd*1.7],[5.95,2.52,sd*1.7],.012,STEEL); add(bx(.05,.4,.22,.016),BLK,5.965,2.27,sd*1.7); add(bx(.006,.36,.19),GLASS,5.938,2.27,sd*1.7); add(bx(.05,.16,.22,.016),BLK,5.965,1.96,sd*1.7); add(bx(.006,.13,.19),GLASS,5.938,1.96,sd*1.7);
    add(bx(2.88,.06,.016),TEAM,4.48,1.575,sd*(HW+.004)); number('217',4.98,1.36,sd*(HW+.006),sd,undefined,.2); });
  // roof: two hatches, sensors, conditioner, recognition panel
  hatch(4.95,CR+.14,-.62,.26,G,undefined,PI); hatch(3.7,CR+.14,.66,.26,G,undefined,PI); add(bx(.62,.14,.78,.03),P1,3.72,CR+.215,-.62); grille(3.72,CR+.285,-.62,.46,.6,8,P1);
  put(cy(.12,.13,.05,24),P1,5.12,CR+.15,.1); put(lathe([[.11,0],[.115,.06],[.08,.11],[0,.125]],24),PALE,5.12,CR+.17,.1).material=BAG; [-1.0,-.5,.5,1.0].forEach(z=>add(bx(.07,.045,.1,.01),AMB,5.38,CR+.09,z)); SIDES.forEach(sd=>{ whip(3.2,CR+.12,sd*1.16,sd>0?1.7:1.3); [5.0,3.5].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,CR+.15,sd*1.2,undefined,0,HP)); });
  bolts(row(3.35,5.1,10,x=>[x,CR+.153,1.12]).concat(row(3.35,5.1,10,x=>[x,CR+.153,-1.12])),'y',STEEL,undefined,.011);

  // =====================================================================
  // ENGINE HOUSE behind the cab: louvred sides, deck grilles, exhaust, intake
  // =====================================================================
  const EB=1.42, EF=2.98, EY=2.46;
  { const a0=Math.asin((1.0-R)/AR), arc=arch(AX[1],AR,a0,HP,12);
    extrude([[EF,1.0],[EF-.03,EY-.11],[EF-.11,EY-.03],[EB+.13,EY-.03],[EB+.03,EY-.15],...arc.slice().reverse()].reverse(),2.94,G,0,undefined,.03); add(bx(.08,.9,2.5),DARK,3.01,1.95,0);
    SIDES.forEach(sd=>{ const g=face(2.2,2.0,sd*1.47,outward(sd)), f=sd;
      add(bx(1.0,.5,.012),GAP,.1*f,.05,.002,g); for(let i=0;i<8;i++) put(bx(.98,.045,.012),G,.1*f,-.16+i*.06,.016,g,-.5); fuse([at(bx(1.06,.04,.04),.1*f,.32,.014),at(bx(1.06,.04,.04),.1*f,-.22,.014),at(bx(.04,.56,.04),.62*f,.05,.014),at(bx(.04,.56,.04),-.42*f,.05,.014),at(bx(.03,.52,.036),.1*f,.05,.014)],G,g); bolts(row(-.4,.6,7,x=>[x*f,.32,.036]).concat(row(-.4,.6,7,x=>[x*f,-.22,.036])),'z',STEEL,g,.01);
      add(bx(1.5,.06,.016),TEAM,.02*f,-.425,.004,g); [-.55,.7].forEach(x=>grab([x*f,-.2,0],[x*f,.2,0],[0,0,.05],STEEL,g)); add(bx(.4,.26,.02,.006),G,.52*f,-.72,.005,g); bolts([.36,.68].flatMap(x=>[-.62,-.82].map(y=>[x*f,y,.016])),'z',STEEL,g,.009); });
    grille(2.45,EY,.0,.7,1.7,13,P1); panel(1.82,EY,-.42,.42,.8,G); panel(1.82,EY,.52,.42,.86,G); SIDES.forEach(sd=>[1.6,2.86].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,EY+.03,sd*1.3,undefined,0,HP)));
    // exhaust stack left, cyclone intake right
    const ex=1.31; put(cy(.1,.1,.9,22),SOOT,ex,2.1,-1.2); put(cy(.115,.115,.7,22),P1,ex,2.08,-1.2); fuse(Array.from({length:14},(_,i)=>at(bx(.02,.5,.012),ex+Math.cos(i*PI/7)*.116,2.08,-1.2+Math.sin(i*PI/7)*.116,0,-i*PI/7+HP)),GAP); put(cy(.085,.085,.01,20),GAP,ex,2.555,-1.2); rod([ex,1.7,-1.2],[1.5,1.62,-1.0],.07,SOOT,undefined,14);
    put(cy(.17,.17,.62,26),P1,ex-.02,1.9,1.2); put(lathe([[.12,0],[.12,.1],[.2,.12],[.21,.15],[.21,.3],[.17,.34],[0,.35]],26),P1,ex-.02,2.19,1.2); fuse(Array.from({length:14},(_,i)=>at(bx(.012,.12,.014),ex-.02+Math.cos(i*PI/7)*.212,2.42,1.2+Math.sin(i*PI/7)*.212)),STEEL); [1.75,2.05].forEach(y=>put(tor(.172,.008,5,22),STEEL,ex-.02,y,1.2,undefined,HP)); }

  // =====================================================================

  // =====================================================================
  // DECK: plated platform, mudguards, equipment cabinets, lockers, jacks
  // =====================================================================
  const DK=1.54, D0=1.4, D1=-8.7, DL=D0-D1, DC=(D0+D1)/2;
  add(bx(DL,.05,2.94),G,DC,DK-.025,0);
  SIDES.forEach(sd=>{ add(bx(DL,.18,.05,.008),G,DC,DK-.09,sd*1.475); add(bx(DL-.04,.06,.014),TEAM,DC,DK-.07,sd*1.503); add(bx(DL,.17,.12),BLK,DC,1.36,sd*FZ); [D0-.05,-.35,-1.7,-2.75,-4.27,-5.72,-7.25,-8.4].forEach(x=>{ add(bx(.08,.1,.98),BLK,x,1.44,sd*.98); beam([x,1.14,sd*.5],[x,1.42,sd*1.2],.05,.05,BLK); });
    for(let i=0;i<8;i++){ const x=.75-i*1.22; add(bx(1.16,.012,.3),P1,x,DK+.004,sd*1.31); fuse(row(-.5,.5,9,k=>at(bx(.05,.006,.24),x+k,DK+.012,sd*1.31)),P1); bolts(row(-.52,.52,4,k=>[x+k,DK+.008,sd*1.44]),'y',STEEL,undefined,.01); }
    AX.slice(2).forEach(x=>{ const o=arch(x,.77,.32,PI-.32,16), n=arch(x,.755,PI-.32,.32,16); extrude([...o,...n].reverse(),.52,DARK,sd*WZ,undefined,0); }); [.56,-2.72,-7.3].forEach(x=>add(bx(.02,.62,.5),RUB,x,1.13,sd*1.2));
    // lockers and tank amidships, tail locker
    [[.2,.6],[-1.45,.78],[-2.28,.7]].forEach(([x,w])=>{ locker(face(x,1.1,sd*.98,outward(sd)),w,.62,.5,G); add(bx(w*.8,.08,.5),BLK,x,1.42,sd*.86); }); locker(face(-7.72,1.12,sd*.98,outward(sd)),.6,.56,.5,G); add(bx(.5,.1,.5),BLK,-7.72,1.42,sd*.86);
    const jack=(x,z)=>{ add(bx(.28,.24,.9,.012),P1,x,1.28,sd*(z-.45)); put(cy(.13,.13,.8,24),P1,x,1.06,sd*z); [.72,1.38].forEach(y=>put(cy(.145,.145,.05,24),STEEL,x,y,sd*z)); put(cy(.08,.08,.22,18),CHR,x,.58,sd*z); put(lathe([[0,0],[.24,0],[.25,.025],[.1,.075],[0,.075]],26),DARK,x,.42,sd*z); cable([[x+.1,1.36,sd*(z-.05)],[x+.2,1.44,sd*(z-.25)],[x+.16,1.42,sd*(z-.6)]],.013,RUB,undefined,14); };
    jack(-.5,1.24); jack(-8.3,1.22); });
  // low cabinets under the canister: generator, cooling plant, launch electronics
  { const c=(x,l,h,w)=>{ add(bx(l,h,w,.025),G,x,DK+h/2,0); fuse([at(bx(l-.06,.03,w+.02),x,DK+h-.05,0),at(bx(l-.06,.03,w+.02),x,DK+.05,0)],P1); };
    c(.35,1.7,.98,2.3); c(-1.6,1.9,.86,2.2); c(-3.35,1.3,.62,2.1); 
    SIDES.forEach(sd=>{ const g=face(.35,DK+.49,sd*1.15,outward(sd)); add(bx(.8,.62,.012),GAP,-.36*sd,0,.003,g); for(let i=0;i<9;i++) put(bx(.78,.05,.012),P1,-.36*sd,-.27+i*.067,.016,g,-.5); fuse([at(bx(.86,.04,.04),-.36*sd,.33,.012),at(bx(.86,.04,.04),-.36*sd,-.33,.012),at(bx(.04,.66,.04),-.36*sd+.41,0,.012),at(bx(.04,.66,.04),-.36*sd-.41,0,.012)],G,g); door(g,.56,.7,G,.46*sd,0);
      const h=face(-1.6,DK+.43,sd*1.1,outward(sd)); [-.62,0,.62].forEach(x=>door(h,.54,.62,G,x,0)); const k=face(-3.35,DK+.31,sd*1.05,outward(sd)); [-.32,.32].forEach(x=>door(k,.54,.44,G,x,0)); }); }
  // travel rest just behind the cab, bridging the canister
  { const x=1.34; SIDES.forEach(sd=>{ beam([x,DK-.02,sd*1.28],[x,2.95,sd*1.02],.16,.12,P1); rod([x-.7,DK+.95,sd*1.05],[x-.06,2.7,sd*1.05],.03,STEEL,undefined,12); }); add(bx(.18,.12,2.2,.012),P1,x,2.86,0); SIDES.forEach(sd=>put(bx(.16,.05,.6,.008),RUB,x,2.98,sd*.5,undefined,-sd*.62)); }
  // tail: beam, lamps, tow gear, ladder
  add(bx(.1,.28,2.9,.012),P1,-8.72,1.32,0); SIDES.forEach(sd=>{ tail(-8.79,1.33,sd*1.14); add(bx(.05,.16,.12,.01),STEEL,-8.79,1.24,sd*.42); put(tor(.055,.018,8,16),STEEL,-8.84,1.22,sd*.42,undefined,0,HP); add(bx(.012,.05,.1),TAIL,-8.775,1.44,sd*1.4); });
  add(bx(.18,.2,.24,.014),STEEL,-8.78,1.26,0); put(tor(.06,.022,8,18),STEEL,-8.88,1.26,0,undefined,HP); bolts(row(-1.3,1.3,12,z=>[-8.775,1.215,z]),'x',STEEL); fuse([-.17,.17].map(k=>rodAt(V(-8.82,.7,-.8+k),V(-8.82,1.5,-.8+k),.015,8)).concat([.76,.94,1.12,1.3,1.46].map(y=>rodAt(V(-8.82,y,-.97),V(-8.82,y,-.63),.014,8))),STEEL);
  roll(-4.6,DK+.12,-1.28,.8,.11,NET,undefined,HP); roll(-5.9,DK+.12,1.28,.7,.11,BAG,undefined,HP); can(-3.9,DK+.01,1.3,P1); can(-4.3,DK+.01,1.3,P1);
  towCable([[-7.6,DK+.03,-1.3],[-7.0,DK+.03,-1.4],[-6.3,DK+.03,-1.3],[-5.6,DK+.03,-1.38]]);
  ROOT=K.root;

  // =====================================================================
  // LAUNCHER: erector base with trunnions, cradle, canister 12.6 m long
  // =====================================================================
  const T=group(-6.35,DK,0); T.userData.part='T';
  put(cy(.9,.94,.08,44),P1,0,.03,0,T); put(cy(.84,.84,.06,44),STEEL,0,.09,0,T); bolts(Array.from({length:26},(_,i)=>[Math.cos(i*PI/13)*.885,.075,Math.sin(i*PI/13)*.885]),'y',STEEL,T,.013);
  SIDES.forEach(sd=>{ extrude([[-1.0,.1],[.7,.1],[.62,.24],[-.32,1.04],[-.72,1.04],[-1.02,.7]],.12,G,sd*.62,T,.015); fuse([at(bx(1.6,.05,.08),-.16,.14,sd*.71),at(bx(.05,.8,.08),-.52,.5,sd*.7),at(bx(.05,.5,.08),-.05,.36,sd*.7)],P1,T); put(cy(.17,.17,.08,24),STEEL,-.5,.8,sd*.7,T,HP); put(cy(.09,.09,.12,16),P1,-.5,.8,sd*.73,T,HP); });
  add(bx(.9,.3,1.1,.02),P1,-.3,.26,0,T);
  const GN=group(-.5,.8,0,T); GN.userData.part='GN';
  const CY=1.36, CR0=.8, L0=-.62, L1=11.98;                                                   // canister axis above the hinge, radius, ends
  put(cy(.1,.1,1.5,18),STEEL,0,0,0,GN,HP);
  // cradle: twin box longerons, cross members, saddles
  SIDES.forEach(sd=>{ add(bx(9.0,.24,.16,.015),P1,4.2,.36,sd*.44,GN); extrude([[-.24,-.16],[.24,-.16],[1.0,.26],[1.0,.46],[-.3,.46]],.14,G,sd*.44,GN,.012); fuse(row(.6,8.4,14,x=>at(bx(.04,.24,.04),x,.36,sd*.53)),P1,GN); cable([[.2,.24,sd*.56],[2.0,.5,sd*.54],[5,.5,sd*.54],[8.5,.5,sd*.5]],.02,RUB,GN,26); });
  row(.4,8.5,9,x=>add(bx(.12,.16,.9,.01),P1,x,.36,0,GN));
  [.5,2.7,4.9,7.1,8.4].forEach(x=>{ extrude2(x); }); function extrude2(x){ const p=[[-.72,.44],[.72,.44],[.76,.95]]; for(let i=0;i<=12;i++){ const a=-.62-(PI-1.24)*i/12; p.push([Math.cos(a)*(CR0+.0),CY+Math.sin(a)*(CR0+.0)]); } p.push([-.76,.95]); const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([z,y])=>new THREE.Vector2(-z,y))),{depth:.12,bevelEnabled:false}); g.rotateY(HP); add(g,P1,x-.06,0,0,GN); }
  // erector rams: heavy tubes under the cradle, moving with it
  SIDES.forEach(sd=>{ rod([.7,.2,sd*.2],[4.6,.24,sd*.2],.11,P1,GN,20); rod([4.6,.24,sd*.2],[5.4,.26,sd*.2],.065,CHR,GN,16); add(bx(.2,.24,.22,.02),P1,5.42,.28,sd*.2,GN); });
  const ax=(g,m,x,y=CY,z=0)=>put(g,m,x,y,z,GN,0,0,-HP);
  ax(lathe([[0,0],[CR0-.12,0],[CR0-.04,.04],[CR0,.12],[CR0,L1-L0-.4],[CR0-.01,L1-L0-.36]],44),CAN,L0).name='canister';
  // front cover: shallow dome with clamp ring; rear closure with sockets
  ax(lathe([[CR0+.07,-.06],[CR0+.07,.1],[CR0+.0,.14],[CR0-.05,.24],[CR0*.7,.36],[CR0*.35,.42],[0,.44]],44),CAN2,L1-.42); fuse(Array.from({length:18},(_,i)=>{ const a=i*PI/9; return at(bx(.17,.07,.09),L1-.4,CY+Math.cos(a)*(CR0+.085),Math.sin(a)*(CR0+.085),a); }),STEEL,GN);
  put(tor(CR0*.7,.012,5,40),CAN,L1-.06,CY,0,GN,0,HP); fuse([0,1].map(i=>at(bx(.02,1.0,.05),L1+.0,CY,0,i*HP)),CAN,GN);
  bolts(Array.from({length:16},(_,i)=>[L0-.01,CY+Math.cos(i*PI/8)*.6,Math.sin(i*PI/8)*.6]),'x',STEEL,GN,.02); add(bx(.12,.4,.5,.02),P1,L0-.05,CY-.1,0,GN); [-.16,0,.16].forEach(z=>put(cy(.05,.05,.08,14),STEEL,L0-.13,CY-.1,z,GN,0,0,HP)); cable([[L0-.14,CY-.1,.16],[L0-.24,CY-.5,.3],[-.35,.5,.4],[.1,.2,.42]],.03,RUB,GN,20); cable([[L0-.14,CY-.1,-.16],[L0-.24,CY-.5,-.3],[-.35,.5,-.4],[.1,.2,-.42]],.03,RUB,GN,20);
  // hoops: paired flanges at the joints, plain bands between them, longitudinal ribs
  [.1,3.3,6.5,9.7].forEach(x=>{ [-.07,.07].forEach(k=>ax(lathe([[CR0-.02,-.03],[CR0+.075,-.03],[CR0+.075,.03],[CR0-.02,.03]],44),CAN2,x+k)); fuse(Array.from({length:20},(_,i)=>{ const a=i*PI/10; return at(cy(.018,.018,.24,6),x,CY+Math.cos(a)*(CR0+.05),Math.sin(a)*(CR0+.05),0,0,HP); }),STEEL,GN); });
  [1.2,2.25,4.35,5.45,7.55,8.65,10.6].forEach(x=>ax(lathe([[CR0-.01,-.05],[CR0+.03,-.05],[CR0+.03,.05],[CR0-.01,.05]],44),CAN,x));
  [-.9,-.45,.45,.9].forEach(a=>{ const g=group(0,CY,0,GN); g.rotation.x=a; fuse([[.2,3.2],[3.4,6.4],[6.6,9.6],[9.85,11.4]].map(([p,q])=>at(bx(q-p-.1,.035,.05),(p+q)/2,CR0+.012,0)),CAN2,g); });
  // conditioning duct and cable tray along the flanks, lifting lugs, team panel, serial
  SIDES.forEach(sd=>{ add(bx(8.8,.2,.16,.025),CAN2,5.0,CY-.12,sd*(CR0+.06),GN); fuse(row(.9,9.1,10,x=>at(bx(.05,.23,.19),x,CY-.12,sd*(CR0+.06))),STEEL,GN); put(cy(.075,.075,.5,16),CAN2,.45,CY-.12,sd*(CR0+.06),GN,0,0,HP);
    [1.75,8.1].forEach(x=>{ const g=group(x,CY,0,GN); g.rotation.x=sd*.62; add(bx(.22,.06,.12,.01),STEEL,0,CR0+.02,0,g); put(tor(.055,.018,7,16),STEEL,0,CR0+.08,0,g); });
    const n=group(10.1,CY+.1,sd*(CR0+.012),GN); n.scale.setScalar(1); number('217',0,0,0,sd,n,.3); [2.7,7.1].forEach(x=>{ const g=face(x,CY+.24,sd*(CR0-.02),outward(sd),-.3,GN); add(bx(.4,.3,.03,.008),CAN2,0,0,.02,g); bolts([-.16,.16].flatMap(a=>[-.11,.11].map(b=>[a,b,.038])),'z',STEEL,g,.012); }); });
  { const P=[],U=[],I=[],n=8; for(let i=0;i<=n;i++){ const a=-.42+.84*i/n; [4.55,5.3].forEach(x=>{ P.push(x,CY+Math.cos(a)*(CR0+.012),Math.sin(a)*(CR0+.012)); U.push(x,a); }); } for(let i=0;i<n;i++){ const a=i*2; I.push(a,a+2,a+1,a+1,a+2,a+3); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); add(g,TEAM,0,0,0,GN); }
  projectCamo();
}});
