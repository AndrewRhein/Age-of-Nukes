// Robot wolf: four-legged armed robot, 1.1 m long, 0.75 m high, walking, rifle module on its back.
// T: weapon module, origin on its turning axis on the back plate. GN: rifle, origin at the elevation hinge.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-robot-wolf', nation:'China', name:'Robot Wolf', role:'Armed four-legged scout robot', build(K){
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
  const BK=paint(0x2c2e2b,{flatShading:false}), BKF=paint(0x2c2e2b), GR=paint(0x5d6556), GRS=paint(0x5d6556,{flatShading:false}), GR2=paint(0x4a5145), ALU=M(0x6b6f6d,{roughness:.4,metalness:.45}), GUN=M(0x232423,{roughness:.55,metalness:.3}), LENS=M(0x15212b,{roughness:.12,metalness:.5});
  const cz=(a,b,h,m,x,y,z,par,s=20)=>put(cy(a,b,h,s),m,x,y,z,par,HP), cx=(a,b,h,m,x,y,z,par,s=18)=>put(cy(a,b,h,s),m,x,y,z,par,0,0,-HP);

  // =====================================================================
  // BODY: flat hull between the hips, grey-green armour covers over a black frame
  // =====================================================================
  const BY=.5;
  extrude([[-.44,-.045],[-.39,-.075],[.38,-.075],[.45,-.05],[.45,.035],[.38,.06],[-.39,.06],[-.44,.03]].map(([x,y])=>[x,y+BY]),.19,BKF,0,undefined,.012);
  extrude([[-.3,.05],[.3,.05],[.27,.092],[-.27,.092]].map(([x,y])=>[x,y+BY]),.18,GR,0,undefined,.01);
  SIDES.forEach(s=>{ extrude([[-.15,-.055],[.15,-.055],[.17,-.03],[.17,.045],[.14,.065],[-.14,.065],[-.17,.045],[-.17,-.03]].map(([x,y])=>[x,y+BY]),.03,GR,s*.105,undefined,.006);
    add(bx(.24,.012,.004),TEAM,0,BY+.036,s*.1205); fuse(row(-.09,.05,8,x=>at(bx(.006,.036,.004),x,BY-.012,s*.121)),GAP); bolts([[-.145,.045],[.145,.045],[-.145,-.035],[.145,-.035]].map(([x,y])=>[x,BY+y,s*.114]),'z',STEEL,undefined,.005);
    add(bx(.034,.026,.006),GAP,.1,BY-.018,s*.121); cz(.007,.007,.008,ALU,.1,BY-.018,s*.123,undefined,10);
    [-.33,.33].forEach(x=>grab([x-.03*Math.sign(x),BY+.056,s*.05],[x-.03*Math.sign(x),BY+.056,s*.05+.0001],[0,.001,0],STEEL)); });
  // back: cooling slots, battery door, carry handles, team panel
  fuse(row(-.24,-.17,6,x=>at(bx(.006,.004,.1),x,BY+.0985,0)),GAP); SIDES.forEach(s=>rodB([-.2,BY+.09,s*.082],[.2,BY+.09,s*.082])); function rodB(a,b){ fuse([rodAt(V(...a),V(a[0],a[1]+.026,a[2]),.005,8),rodAt(V(...b),V(b[0],b[1]+.026,b[2]),.005,8),rodAt(V(a[0],a[1]+.026,a[2]),V(b[0],b[1]+.026,b[2]),.005,8),rodAt(V(0,a[1],a[2]),V(0,a[1]+.026,a[2]),.004,8)],ALU); }
  add(bx(.08,.004,.1),TEAM,.225,BY+.1005,0);
  // belly pan and rear: charging socket, tail lamp, folded aerials
  add(bx(.44,.014,.15,.005),GR2,0,BY-.092,0); ROOT=group(-.082,0,0); add(bx(.02,.07,.13,.006),GR2,-.372,BY-.005,0); [-.03,.03].forEach(z=>cx(.013,.013,.012,GAP,-.386,BY-.005,z)); add(bx(.006,.01,.09),TAIL,-.384,BY+.022,0); ROOT=K.root; SIDES.forEach(s=>{ put(cy(.008,.01,.03,10),RUB,-.29,BY+.1,s*.07); put(cy(.002,.0035,.13,6),RUB,-.302,BY+.18,s*.07,undefined,0,0,.14); });

  ROOT=group(.09,0,0);
  // =====================================================================
  // SENSOR HEAD: wedge muzzle with stereo cameras, lidar drum on the brow
  // =====================================================================
  extrude([[.36,-.05],[.47,-.055],[.535,-.02],[.54,.012],[.5,.055],[.4,.072],[.36,.06]].map(([x,y])=>[x,y+BY+.02]),.15,GR,0,undefined,.012); cx(.062,.062,.05,BK,.365,BY+.01,0);
  { const g=group(.532,BY+.022,0); g.rotation.z=-.12; add(bx(.012,.052,.13,.004),GAP,.006,0,0,g); [-.042,.042].forEach(z=>{ cx(.018,.02,.014,BK,.014,.004,z,g); cx(.0135,.0135,.004,LENS,.0225,.004,z,g); }); cx(.01,.01,.01,LENS,.014,.006,0,g); [-.02,.02].forEach(z=>add(bx(.004,.006,.012),LAMP,.013,-.017,z,g)); }
  SIDES.forEach(s=>{ cz(.017,.017,.008,BK,.46,BY+.02,s*.077); cz(.012,.012,.004,LENS,.46,BY+.02,s*.082); add(bx(.05,.008,.004),TEAM,.41,BY+.055,s*.0755); });
  put(cy(.034,.038,.014,24),BK,.425,BY+.098,0); put(cy(.032,.032,.034,24),LENS,.425,BY+.121,0); put(lathe([[.034,0],[.034,.006],[.026,.013],[0,.014]],24),GRS,.425,BY+.138,0);

  ROOT=K.root;
  // =====================================================================
  // LEGS: hip motor, thigh with knee motor, tapered shin, rubber foot; caught in mid step
  // =====================================================================
  const TH=.235, SH=.245, HY=BY-.015, FR=.024;
  function leg(hx,s,fx,fy){ const z0=s*.145, z=s*.2, dx=fx-hx, dy=fy+FR-HY, d=Math.hypot(dx,dy), base=Math.atan2(dy,dx), k=Math.acos(Math.min(1,(TH*TH+d*d-SH*SH)/(2*TH*d))), a=base-k, kx=hx+Math.cos(a)*TH, ky=HY+Math.sin(a)*TH, b=Math.atan2(fy+FR-ky,fx-kx);
    // hip: roll motor on the hull, pitch motor drum outside it
    cx(.05,.05,.075,BK,hx-Math.sign(hx)*.0,HY,s*.12,undefined,24); [-.03,.03].forEach(q=>put(tor(.0505,.004,6,24),ALU,hx+q,HY,s*.12,undefined,0,HP)); cz(.056,.056,.05,BK,hx,HY,z0+s*.012,undefined,26); cz(.058,.054,.03,GRS,hx,HY,z+s*.012,undefined,26); cz(.034,.036,.008,BK,hx,HY,z+s*.03,undefined,22); bolts(Array.from({length:8},(_,i)=>[hx+Math.cos(i*PI/4)*.045,HY+Math.sin(i*PI/4)*.045,z+s*.021]),'z',STEEL,undefined,.004);
    // thigh: shell in two leaves with the drive rod in between
    const t=group(hx,HY,z); t.rotation.z=a; extrude([[-.02,-.05],[.06,-.05],[TH-.02,-.034],[TH+.02,-.02],[TH+.026,.012],[TH-.01,.03],[.06,.046],[-.02,.05]],.034,BK,0,t,.008); extrude([[.045,-.034],[TH-.045,-.022],[TH-.045,.018],[.045,.032]],.012,GR,s*.02,t,.003); fuse([.09,.12,.15].map(x=>at(bx(.005,.034,.003),x,0,s*.0275)),GAP,t); rod([.02,.054,0],[TH-.02,.036,0],.005,ALU,t,8); cable([[0,.03,-s*.018],[.08,.052,-s*.02],[.17,.04,-s*.02],[TH,.01,-s*.02]],.004,RUB,t,14);
    // knee and shin
    cz(.03,.03,.048,BK,kx,ky,z,undefined,22); cz(.02,.022,.056,ALU,kx,ky,z,undefined,16); cz(.032,.032,.006,GRS,kx,ky,z+s*.026,undefined,22);
    const q=group(kx,ky,z); q.rotation.z=b; put(lathe([[0,0],[.017,.0],[.02,.03],[.018,.08],[.0125,SH-.05],[.0125,SH-.02],[0,SH-.02]],16),GRS,0,0,0,q,0,0,-HP).scale.set(1.25,1,.95); add(bx(.09,.007,.012,.002),BK,.07,.0225,0,q); put(cy(.0155,.0155,.03,16),BK,SH-.045,0,0,q,0,0,HP); put(tor(.0155,.003,6,16),ALU,SH-.06,0,0,q,0,HP);
    put(new THREE.SphereGeometry(FR,18,12),RUB,fx,fy+FR,z); fuse([-.5,0,.5].map(e=>at(tor(FR-.0005,.0025,5,18),fx,fy+FR,z,0,e)),RUB); }
  leg(.27,1,.335,0); leg(.27,-1,.225,.055); leg(-.27,1,-.235,.045); leg(-.27,-1,-.31,0);

  // =====================================================================
  // WEAPON MODULE: ring, yoke, bullpup rifle with magazine and sight
  // =====================================================================
  const T=group(.0,BY+.098,0); T.userData.part='T';
  put(cy(.062,.066,.012,30),BK,0,.004,0,T); put(cy(.054,.054,.012,30),ALU,0,.014,0,T); add(bx(.12,.012,.1,.004),GR2,0,.024,0,T); bolts(Array.from({length:10},(_,i)=>[Math.cos(i*PI/5)*.058,.004,Math.sin(i*PI/5)*.058]),'y',STEEL,T,.0035);
  SIDES.forEach(s=>{ extrude([[-.045,.024],[.045,.024],[.02,.102],[-.02,.102]],.012,GR,s*.044,T,.002); cz(.015,.015,.008,ALU,0,.086,s*.053,T,16); }); add(bx(.05,.036,.03,.005),BK,-.02,.066,-.066,T); cz(.014,.014,.02,ALU,-.01,.07,-.086,T,14); cable([[-.05,.04,-.07],[-.1,.02,-.06],[-.13,.008,-.03],[-.14,-.002,0]],.004,RUB,T,14);
  const GN=group(0,.086,0,T); GN.userData.part='GN';
  // receiver, stock, handguard with rail, barrel, flash hider
  extrude([[-.24,-.03],[-.15,-.022],[-.13,-.026],[.1,-.026],[.12,-.018],[.12,.022],[-.12,.026],[-.24,.018]],.036,GUN,0,GN,.005); add(bx(.012,.056,.036,.004),RUB,-.246,-.006,0,GN); add(bx(.17,.036,.034,.007),BKF,.2,.002,0,GN); fuse(row(.14,.27,6,x=>at(bx(.012,.012,.037),x,.002,0)),GAP,GN);
  add(bx(.3,.007,.016),GUN,.12,.029,0,GN); fuse(row(-.02,.26,20,x=>at(bx(.006,.004,.018),x,.034,0)),GUN,GN); cx(.0085,.0095,.2,GUN,.37,.002,0,GN,14); cx(.013,.013,.045,GUN,.485,.002,0,GN,14); fuse([-.012,0,.012].map(k=>at(bx(.006,.028,.008),.485+k,.002,0)),GAP,GN); cx(.005,.005,.004,GAP,.508,.002,0,GN,12); add(bx(.012,.026,.012),GUN,.31,.02,0,GN); cx(.006,.006,.11,GUN,.33,.018,0,GN,10);
  // magazine box, ejection port, trigger actuator, sight with sun hood
  add(bx(.06,.06,.05,.006),GR2,-.075,-.02,.045,GN); add(bx(.03,.03,.04),GUN,-.075,-.01,.03,GN); add(bx(.045,.014,.002),GAP,-.02,.01,.019,GN); add(bx(.05,.03,.03,.004),BK,.03,-.03,0,GN);
  add(bx(.085,.034,.034,.005),GR,.02,.054,0,GN); add(bx(.05,.012,.02),GUN,.02,.036,0,GN); cx(.013,.013,.014,BK,.068,.056,.004,GN,16); cx(.0105,.0105,.003,LENS,.076,.056,.004,GN,16); add(bx(.004,.01,.01),LENS,.064,.044,-.01,GN); add(bx(.03,.004,.036),GR,.07,.074,0,GN); [-.1,.1].forEach(x=>add(bx(.014,.05,.044,.003),ALU,x,-.004,0,GN)); add(bx(.05,.003,.02),TEAM,-.17,.0235,0,GN);
}});
