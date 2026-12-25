// SLC-7: mobile L-band surveillance radar on an 8x8 truck. Tilted flat phased array on a turntable, shelter behind the cab.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-radar', nation:'China', name:'SLC-7 radar truck', role:'Mobile radar — 8×8 truck with a turning flat phased-array antenna', build(K){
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
  // =====================================================================
  // CHASSIS: deep channel frame, 2 + 2 driven axles
  // =====================================================================
  const R=.68, AX=[3.62,1.42,-2.7,-4.75], WZ=1.25, FY=1.12, FZ=.46;
  SIDES.forEach(sd=>{ add(bx(11.5,.3,.014),BLK,-.15,FY,sd*FZ); [-.145,.145].forEach(k=>add(bx(11.5,.014,.1),BLK,-.15,FY+k,sd*(FZ-.045))); bolts(row(-5.7,5.4,52,x=>[x,FY+(Math.round(x*7)%2?.075:-.075),sd*(FZ+.009)]),'z',STEEL,undefined,.011); });
  [5.3,4.6,2.5,.6,-.6,-1.7,-3.7,-5.7].forEach(x=>add(bx(.1,.24,.9,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.48,rim:.29,lugs:22,skew:.46,studs:14,face:.1,wm:WS});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP);
      beam([x-.7,.98,sd*.5],[x,.6,sd*.8],.09,.1,BLK); add(bx(.16,.2,.14,.01),BLK,x-.7,1.0,sd*.52); put(cy(.1,.11,.34,20),RUB,x-.02,.98,sd*.64); rod([x+.2,.62,sd*.8],[x+.34,1.22,sd*.56],.045,BLK,undefined,14); rod([x+.2,.62,sd*.8],[x+.27,.92,sd*.68],.03,STEEL,undefined,12); add(bx(.3,.1,.26,.012),BLK,x,1.16,sd*.6); });
    axle(x,R,WZ,FZ,FY); });
  rod([3.4,.72,.1],[1.65,.72,.1],.05,BLK,undefined,14); rod([1.2,.72,.1],[.35,.86,.1],.05,BLK,undefined,14); add(bx(.9,.44,.56,.04),BLK,-.05,.92,.06); rod([-.45,.86,.1],[-2.45,.7,.1],.055,BLK,undefined,14); rod([-2.95,.7,.1],[-4.5,.7,.1],.05,BLK,undefined,14); add(bx(1.6,.5,.66,.05),BLK,2.4,1.1,0);
  // arch of a wheel as a list of points, front to back or back to front
  const arch=(x,r,a0,a1,n=20)=>row(0,1,n,t=>[x+Math.cos(mix(a0,a1,t))*r,R+Math.sin(mix(a0,a1,t))*r]);

  // =====================================================================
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
    add(bx(2.88,.06,.016),TEAM,4.48,1.575,sd*(HW+.004)); number('826',4.98,1.36,sd*(HW+.006),sd,undefined,.2); });
  // roof: two hatches, sensors, conditioner, recognition panel
  hatch(4.95,CR+.14,-.62,.26,G,undefined,PI); hatch(3.7,CR+.14,.66,.26,G,undefined,PI); add(bx(.62,.14,.78,.03),P1,3.72,CR+.215,-.62); grille(3.72,CR+.285,-.62,.46,.6,8,P1); add(bx(.62,.014,.72),TEAM,4.62,CR+.153,.36);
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
  // DECK: plated platform, mudguards, lockers, stabilising jacks
  // =====================================================================
  const DK=1.54, D0=1.4, D1=-5.95, DL=D0-D1, DC=(D0+D1)/2;
  add(bx(DL,.05,2.94),G,DC,DK-.025,0); SIDES.forEach(sd=>{ add(bx(DL,.16,.05,.008),G,DC,DK-.08,sd*1.475); add(bx(DL-.04,.06,.014),TEAM,DC,DK-.07,sd*1.503); add(bx(DL,.17,.12),BLK,DC,1.36,sd*FZ); [D0-.05,-.35,-1.7,-3.72,-5.6].forEach(x=>{ add(bx(.08,.1,.98),BLK,x,1.44,sd*.98); beam([x,1.14,sd*.5],[x,1.42,sd*1.2],.05,.05,BLK); });
    // tread plates with bolted edges along the walkways
    for(let i=0;i<6;i++){ const x=.72-i*1.2; add(bx(1.14,.012,.3),P1,x,DK+.004,sd*1.31); fuse(row(-.5,.5,9,k=>at(bx(.05,.006,.24),x+k,DK+.012,sd*1.31)),P1); bolts(row(-.52,.52,4,k=>[x+k,DK+.008,sd*1.44]),'y',STEEL,undefined,.01); }
    // guards over the wheels and between them
    [AX[1],AX[2],AX[3]].forEach((x,i)=>{ const o=arch(x,.8,.28,PI-.28,16), n=arch(x,.785,PI-.28,.28,16); if(i) extrude([...o,...n].reverse(),.52,DARK,sd*WZ,undefined,0); });
    [[1.42-.86,.0],[-1.82,.0],[-3.72,.0],[-5.62,0]].forEach(([x])=>put(bx(.02,.62,.5),RUB,x,1.13,sd*1.2)); });
  // lockers amidships, fuel tank, spare can rack
  SIDES.forEach(sd=>{ [[-.5,1.9]].forEach(([x,w])=>{ locker(face(x,1.13,sd*.78,outward(sd)),w,.5,.36,G); add(bx(w*.8,.08,.5),BLK,x,1.42,sd*.86); });
    // jack: housing on an outrigger beam, ram, foot plate drawn up
    const jack=(x,z)=>{ add(bx(.26,.24,.9,.012),P1,x,1.28,sd*(z-.45)); put(cy(.12,.12,.8,24),P1,x,1.06,sd*z); [.72,1.38].forEach(y=>put(cy(.135,.135,.05,24),STEEL,x,y,sd*z)); put(cy(.075,.075,.22,18),LAMP,x,.58,sd*z); put(lathe([[0,0],[.21,0],[.22,.025],[.1,.075],[0,.075]],26),DARK,x,.42,sd*z); bolts(Array.from({length:8},(_,i)=>[x+Math.cos(i*PI/4)*.115,1.41,sd*z+Math.sin(i*PI/4)*.115]),'y',STEEL,undefined,.01); cable([[x+.1,1.36,sd*(z-.05)],[x+.2,1.44,sd*(z-.25)],[x+.16,1.42,sd*(z-.6)]],.013,RUB,undefined,14); };
    jack(-5.82,1.22);
    // forward outrigger: hinge post at the front, box arm folded back along the chassis, jack at its tip
    { const z=sd*1.32; add(bx(.24,.5,.5,.012),P1,.44,1.17,sd*1.16); put(cy(.075,.075,.62,18),STEEL,.44,1.13,z); [.88,1.4].forEach(y=>put(cy(.11,.11,.05,20),P1,.44,y,z));
      add(bx(1.75,.24,.17,.014),G,-.46,1.13,z); add(bx(.34,.19,.13,.01),P1,-1.42,1.13,z); fuse([-.9,-.1].map(x=>at(bx(.05,.27,.2),x,1.13,z)),P1); bolts(row(-1.2,.25,8,x=>[x,1.2,z+sd*.088]),'z',STEEL,undefined,.011);
      put(cy(.1,.1,.74,22),P1,-1.62,1.12,z); [.78,1.44].forEach(y=>put(cy(.115,.115,.05,22),STEEL,-1.62,y,z)); put(cy(.06,.06,.2,16),LAMP,-1.62,.68,z); put(lathe([[0,0],[.17,0],[.18,.025],[.09,.07],[0,.07]],24),DARK,-1.62,.54,z);
      cable([[-1.6,1.4,z-sd*.1],[-1.2,1.3,z-sd*.12],[-.4,1.31,z-sd*.05],[.3,1.3,z-sd*.1]],.012,RUB,undefined,20); rod([-1.0,1.29,z-sd*.02],[.2,1.29,z-sd*.02],.025,STEEL,undefined,10); } });
  // tail: beam, lamps, tow gear, ladder, control box
  add(bx(.1,.26,2.9,.012),P1,-5.98,1.32,0); SIDES.forEach(sd=>{ tail(-6.05,1.33,sd*1.14); add(bx(.05,.16,.12,.01),STEEL,-6.05,1.24,sd*.42); put(tor(.055,.018,8,16),STEEL,-6.1,1.22,sd*.42,undefined,0,HP); add(bx(.012,.05,.1),TAIL,-6.035,1.42,sd*1.4); });
  add(bx(.18,.2,.24,.014),STEEL,-6.05,1.26,0); put(tor(.06,.022,8,18),STEEL,-6.17,1.26,0,undefined,HP); add(bx(.012,.11,.42),PALE,-6.035,1.38,.66); bolts(row(-1.3,1.3,12,z=>[-6.035,1.215,z]),'x',STEEL);
  { const z=-.74; [-.17,.17].forEach(k=>rod([-6.07,.7,z+k],[-6.07,1.28,z+k],.016,STEEL)); [.72,.9,1.08].forEach(y=>rod([-6.07,y,z-.17],[-6.07,y,z+.17],.014,STEEL)); }
  { const g=face(-5.4,DK+.2,1.26,0); add(bx(.44,.4,.26,.014),P1,0,0,0,g); add(bx(.36,.3,.014,.004),G,0,0,.135,g); fuse([at(cy(.016,.016,.05,10),-.12,0,.15,HP)],STEEL,g); }
  roll(-5.35,DK+.12,-1.3,.7,.11,NET,undefined,HP);
  // cable reel and earthing spikes on the tail, tow cable along the deck edge
  { const x=-5.7, y=DK+.3; put(cy(.12,.12,.8,18),RUB,x,y,0,undefined,HP); put(tor(.12,.028,6,20),RUB,x,y,-.1,undefined); fuse(row(-.34,.34,13,z=>at(tor(.135,.024,6,20),x,y,z)),RUB); [-.42,.42].forEach(z=>{ put(cy(.23,.23,.025,24),P1,x,y,z,undefined,HP); beam([x-.14,DK,z*1.13],[x,y,z*1.13],.04,.03,STEEL); beam([x+.14,DK,z*1.13],[x,y,z*1.13],.04,.03,STEEL); }); put(cy(.02,.02,1.08,10),STEEL,x,y,0,undefined,HP); }
  towCable([[-5.0,DK+.03,1.3],[-4.2,DK+.03,1.4],[-3.1,DK+.03,1.3],[-1.9,DK+.03,1.38]]); [-4.5,-2.5].forEach(x=>add(bx(.03,.05,.16),STEEL,x,DK+.03,1.35));
  { const z=-1.33; rod([-3.0,DK+.045,z],[-2.0,DK+.045,z],.017,WOOD); add(bx(.27,.012,.17),STEEL,-1.86,DK+.035,z); rod([-3.1,DK+.04,z+.1],[-1.85,DK+.04,z+.1],.013,STEEL); [-2.8,-2.2].forEach(x=>add(bx(.03,.05,.2),STEEL,x,DK+.025,z+.05)); }

  // =====================================================================
  // EQUIPMENT SHELTER: ribbed box, side door, conditioners, roof rails
  // =====================================================================
  const S0=1.02, S1=-1.36, SL=S0-S1, SX=(S0+S1)/2, SB=DK+.1, SH=1.9, SW=2.62, SY=SB+SH/2, ST=SB+SH;
  add(bx(SL,SH,SW,.045),G,SX,SY,0); [S0-.2,SX,S1+.2].forEach(x=>add(bx(.12,.12,SW-.1),BLK,x,DK+.05,0));
  // corner posts, castings and edge rails standing proud of the skin
  [S0-.04,S1+.04].forEach(x=>SIDES.forEach(sd=>{ add(bx(.1,SH-.2,.1,.01),G,x,SY,sd*(SW/2-.035)); [SB+.06,ST-.05].forEach(y=>{ add(bx(.15,.14,.15,.012),P1,x,y,sd*(SW/2-.05)); put(cy(.032,.032,.006,14),GAP,x,y,sd*(SW/2+.027),undefined,HP); }); }));
  SIDES.forEach(sd=>{ [SB+.05,ST-.04].forEach(y=>add(bx(SL-.2,.08,.07,.008),G,SX,y,sd*(SW/2-.015))); [S0+.0,S1-.0].forEach(x=>[SB+.05,ST-.04].forEach(y=>add(bx(.06,.08,SW-.25,.008),G,x,y,0)));
    bolts(row(S1+.18,S0-.18,14,x=>[x,ST-.04,sd*(SW/2+.024)]).concat(row(S1+.18,S0-.18,14,x=>[x,SB+.05,sd*(SW/2+.024)])),'z',STEEL,undefined,.01); });
  // right side: crew door with step and window; left side: conditioner louvres and connector panel
  { const g=face(SX,SY,SW/2,0); door(g,.78,1.6,G,-.62,-.02); add(bx(.36,.26,.02,.006),P1,-.62,.46,.034,g); add(bx(.3,.2,.01),GLASS,-.62,.46,.044,g); grab([-1.1,-.35,0],[-1.1,.35,0],[0,0,.055],STEEL,g);
    fuse([.05,.5,.98].map(x=>at(bx(.045,SH-.24,.03),x,0,.01)),G,g); door(g,.36,.5,G,.27,.4); door(g,.4,.5,G,.74,.4); add(bx(.8,.5,.02,.006),P1,.51,-.4,.01,g);
    fuse([0,1,2].flatMap(i=>[0,1,2,3].map(j=>at(cy(.036,.04,.05,14),.25+j*.17,-.56+i*.15,.04,HP))),STEEL,g); bolts(row(.16,.86,6,x=>[x,-.19,.022]).concat(row(.16,.86,6,x=>[x,-.62,.022])),'z',STEEL,g,.009);
    add(bx(.6,.05,.02),TEAM,.52,.72,.018,g); }
  { const g=face(SX,SY,-SW/2,PI); fuse([-1.0,-.32,.36,1.0].map(x=>at(bx(.045,SH-.24,.03),x,0,.01)),G,g);
    [[-.66,.3],[.02,.3]].forEach(([x,y])=>{ add(bx(.58,.7,.16,.016),P1,x,y,.08,g); add(bx(.5,.5,.01),GAP,x,y-.04,.162,g); put(cy(.21,.21,.012,28),DARK,x,y-.04,.166,g,HP); fuse(row(.05,.24,5,r=>at(tor(+r.toFixed(3),.005,5,28),x,y-.04,.176)).concat([0,1,2].map(i=>at(bx(.49,.012,.008),x,y-.04,.174,0,0,i*PI/3))),STEEL,g); fuse(row(-.2,.2,5,k=>at(bx(.05,.012,.02),x+k,y+.28,.165)),GAP,g); });
    door(g,.56,.5,G,-.66,-.5); door(g,.56,.5,G,.02,-.5); door(g,.44,1.3,G,.68,0); add(bx(.6,.05,.02),TEAM,-.32,.74,.018,g); }
  // boarding ladder hung beside the door, front and rear walls
  fuse([...[-.16,.16].map(k=>rodAt(V(.88+k,DK-.02,SW/2+.08),V(.88+k,DK+1.0,SW/2+.08),.016,8)),...row(.1,.9,4,y=>rodAt(V(.72,DK+y,SW/2+.08),V(1.04,DK+y,SW/2+.08),.013,8)),rodAt(V(.88-.16,DK+.7,SW/2),V(.88-.16,DK+.7,SW/2+.08),.012,6),rodAt(V(.88+.16,DK+.7,SW/2),V(.88+.16,DK+.7,SW/2+.08),.012,6)],STEEL);
  { const g=face(S1,SY,0,-HP); fuse([-.62,0,.62].map(x=>at(bx(.045,SH-.24,.03),x,0,.01)),G,g); door(g,.5,.7,G,-.31,.3); locker(g,.5,.4,.14,P1,.31,-.4); [-.9,-1.0,-1.1].forEach((x,i)=>cable([[x,.6,.03],[x,0,.05],[x+.02,-.8,.05],[x+.1,-1.0,.25],[x+.3,-1.02,.7]],.019,RUB,g,24)); add(bx(.36,.2,.09,.01),P1,-1.0,.68,.04,g); }
  // roof: walkway, hatch, exhaust cowls, rail, wind mast, aerials, recognition panel
  add(bx(.9,.014,.8),TEAM,-.72,ST+.005,-.62); panel(-.72,ST-.002,.62,.95,.84,G); panel(.42,ST-.002,-.62,.9,.84,G); hatch(.42,ST-.004,.62,.27,G,undefined,PI);
  SIDES.forEach(sd=>{ const z=sd*(SW/2-.07); fuse([rodAt(V(S1+.12,ST+.16,z),V(S0-.12,ST+.16,z),.013,6),...row(S1+.12,S0-.12,6,x=>rodAt(V(x,ST-.02,z),V(x,ST+.16,z),.012,6))],STEEL); });
  [[.72,-.0],[-.1,0]].forEach(([x,z])=>{ put(cy(.13,.15,.08,20),P1,x,ST+.03,z); put(lathe([[0,.03],[.18,.03],[.19,.05],[.15,.1],[0,.12]],24),P1,x,ST+.06,z); });
  whip(S0-.2,ST,1.02,1.9); whip(S0-.2,ST,-1.02,1.9); put(cy(.02,.026,.9,10),STEEL,-1.16,ST+.44,1.12); add(bx(.03,.03,.36),STEEL,-1.16,ST+.88,1.12); [-.16,.16].forEach(k=>put(cy(.04,.04,.07,14),DARK,-1.16,ST+.92,1.12+k)); put(lathe([[.0,.1],[.07,.07],[.1,0],[0,0]].reverse(),20),PALE,-1.12,ST,-1.1).material=BAG;

  // =====================================================================
  // RADAR: turntable, trunnion frames, tilted flat phased array
  // =====================================================================
  const T=group(-3.9,1.54,0);
  put(cy(1.06,1.1,.08,48),P1,0,.03,0,T); put(cy(1.0,1.0,.07,48),STEEL,0,.09,0,T); bolts(Array.from({length:32},(_,i)=>[Math.cos(i*PI/16)*1.04,.075,Math.sin(i*PI/16)*1.04]),'y',STEEL,T,.013);
  extrude([[-1.45,.12],[1.02,.12],[1.02,.3],[-1.45,.3]],1.96,G,0,T,.02); fuse(row(-1.25,.85,8,x=>at(bx(.05,.012,1.8),x,.306,0)),P1,T);
  const HX=.78, HYY=1.16, TILT=.36, pw=(x,y)=>[HX+x*Math.cos(TILT)-y*Math.sin(TILT), HYY+x*Math.sin(TILT)+y*Math.cos(TILT)];
  SIDES.forEach(sd=>{ // trunnion frame, stiffeners, hinge pin, elevation ram with hoses
    extrude([[-.25,.28],[1.02,.28],[1.0,HYY+.02],[.88,HYY+.14],[.66,HYY+.14],[.54,HYY]],.09,G,sd*.92,T,.012); fuse([at(bx(.95,.05,.13),.45,.34,sd*.92),at(bx(.05,.85,.13),.98,.72,sd*.92)],G,T); beam([-.12,.42,sd*.92],[.58,1.02,sd*.92],.05,.13,G,T);
    put(cy(.13,.13,.17,24),P1,HX,HYY,sd*.92,T,HP); put(cy(.075,.075,.24,20),STEEL,HX,HYY,sd*.92,T,HP); bolts(Array.from({length:6},(_,i)=>[HX+Math.cos(i*PI/3)*.1,HYY+Math.sin(i*PI/3)*.1,sd*1.008]),'z',STEEL,T,.011);
    const a=[-1.22,.44], b=pw(-.4,2.75), m=[a[0]+(b[0]-a[0])*.56,a[1]+(b[1]-a[1])*.56]; rod([...a,sd*.8],[...m,sd*.8],.085,P1,T,20); rod([...m,sd*.8],[...b,sd*.8],.05,LAMP,T,18); put(cy(.105,.105,.06,20),STEEL,0,0,0,T).position.set(m[0],m[1],sd*.8); T.children[T.children.length-1].rotation.z=-Math.atan2(b[0]-a[0],b[1]-a[1]);
    add(bx(.24,.22,.22,.014),P1,-1.22,.39,sd*.8,T); put(cy(.05,.05,.3,16),STEEL,a[0],a[1],sd*.8,T,HP); cable([[m[0]-.07,m[1]-.12,sd*.74],[-1.02,1.0,sd*.68],[-1.1,.5,sd*.64],[-.95,.33,sd*.6]],.014,RUB,T,20); });
  // power and cooling cabinets on the turntable
  add(bx(.78,1.05,1.16,.02),G,-.72,.82,0,T); { const g=face(-1.11,.82,0,-HP,0,T); door(g,.5,.88,G,-.28,0); door(g,.5,.88,G,.28,0); } grille(-.72,1.345,0,.6,.9,9,P1,T); SIDES.forEach(sd=>{ const g=face(-.72,.82,sd*.58,outward(sd),0,T); add(bx(.56,.5,.012),GAP,0,.12,.003,g); fuse(row(-.1,.34,9,y=>at(bx(.56,.035,.012),0,y,.014,-.5)),P1,g); });
  add(bx(.5,.36,.7,.018),P1,.35,.48,0,T); fuse([-.24,0,.24].map(z=>at(cy(.05,.05,.12,14),.35,.7,z)),STEEL,T); [-.24,0,.24].forEach(z=>cable([[.35,.74,z],[.36,1.0,z],[.5,1.2,z*1.1],[.4,1.55,z*1.2]],.028,RUB,T,16));
  // ---------- antenna: local x out of the face, y up the panel ----------
  const PAN=group(HX,HYY,0,T); PAN.rotation.z=TILT;
  const AH=4.3, CW=2.84, WW=.76, ZW=CW/2+.03+WW/2, FACE=paint(0x747963,{roughness:.8}), BACK=paint(0x7a8263), FACE2=paint(0x6a705a,{roughness:.8}), SLOT=M(0x484d3c,{roughness:.9});
  add(bx(.24,AH,CW,.02),G,-.14,AH/2,0,PAN); add(bx(.012,AH-.1,CW-.1),GAP,-.016,AH/2,0,PAN); SIDES.forEach(sd=>{ add(bx(.18,AH,WW,.02),G,-.11,AH/2,sd*ZW,PAN); add(bx(.012,AH-.1,WW-.08),GAP,-.016,AH/2,sd*ZW,PAN); });
  // face tiles with radiating slots
  const ROWS=9, th=(AH-.16)/ROWS, tileC=(CW-.16)/6, tileW=(WW-.12)/2, cols=[...row(-2.5,2.5,6,k=>[k*tileC,tileC]),...SIDES.flatMap(sd=>[-.5,.5].map(k=>[sd*ZW+k*tileW,tileW]))];
  for(let r=0;r<ROWS;r++){ const y=.08+th*(r+.5); cols.forEach(([z,w],c)=>add(bx(.026,+(th-.014).toFixed(4),+(w-.014).toFixed(4)),(r*3+c*5)%7<2?FACE2:FACE,.0,y,z,PAN));
    fuse(cols.flatMap(([z,w])=>[-.36,-.18,0,.18,.36].flatMap(k=>[-.25,.25].map(q=>at(bx(.004,.012,+(w*.36).toFixed(3)),.0145,y+k*th,z+q*w*.92)))),SLOT,PAN); }
  // frame bars and bolts round every section
  [[0,CW],[-ZW,WW],[ZW,WW]].forEach(([z,w])=>{ SIDES.forEach(k=>{ add(bx(.07,AH+.02,.055,.008),G,-.005,AH/2,z+k*(w/2-.025),PAN); add(bx(.07,.06,w,.008),G,-.005,AH/2+k*(AH/2-.03),z,PAN); });
    bolts(SIDES.flatMap(k=>row(.12,AH-.12,14,y=>[.034,y,z+k*(w/2-.025)])),'x',STEEL,PAN,.01); bolts(SIDES.flatMap(k=>row(-w/2+.1,w/2-.1,Math.round(w/.24),v=>[.034,AH/2+k*(AH/2-.03),z+v])),'x',STEEL,PAN,.01); });
  // back: ribs, chords, module cabinets with fans, coolant pipes
  fuse([-1.34,-.5,.5,1.34].map(z=>at(bx(.14,AH-.04,.07),-.32,AH/2,z)),G,PAN); fuse([.08,1.05,2.05,3.05,AH-.08].map(y=>at(bx(.11,.08,CW-.1),-.305,y,0)),G,PAN);
  SIDES.forEach(sd=>{ fuse([.08,.86,1.65,2.45,3.3,AH-.08].map(y=>at(bx(.08,.06,WW-.04),-.235,y,sd*ZW)).concat([at(bx(.08,AH-.04,.06),-.235,AH/2,sd*(ZW+WW/2-.05)),at(bx(.08,AH-.04,.06),-.235,AH/2,sd*(ZW-WW/2+.09))]),G,PAN);
    // folding hinges and lock rams of the side wings
    [.45,1.45,2.6,3.75].forEach(y=>{ put(cy(.04,.04,.24,14),STEEL,-.27,y,sd*(CW/2+.015),PAN); add(bx(.03,.2,.3,.006),P1,-.25,y,sd*(CW/2+.015),PAN); }); [.95,3.2].forEach(y=>{ rod([-.36,y,sd*1.0],[-.33,y,sd*1.5],.035,P1,PAN,14); rod([-.33,y,sd*1.48],[-.27,y,sd*2.0],.02,LAMP,PAN,10); add(bx(.1,.1,.08),P1,-.27,y,sd*2.0,PAN); add(bx(.12,.12,.08),P1,-.32,y,sd*.98,PAN); });
    [.56,1.55,2.55,3.6].forEach((y,i)=>{ const g=face(-.26,y,sd*.92,-HP,0,PAN), h=.76; add(bx(.66,h,.16,.016),BACK,0,0,.08,g); add(bx(.6,h*.55,.012),GAP,0,-.12,.163,g); [-.15,.15].forEach(k=>{ put(cy(.125,.125,.014,22),DARK,k,-.12,.168,g,HP); fuse([.04,.08,.122].map(r=>at(tor(r,.005,5,20),k,-.12,.178)).concat([at(bx(.25,.01,.008),k,-.12,.177),at(bx(.01,.25,.008),k,-.12,.177)]),STEEL,g); }); fuse(row(-.24,.24,6,k=>at(bx(.05,.02,.02),k,.26,.165)),STEEL,g); });
    [0,1].forEach(i=>cable([[-.3,.2,sd*(.2+i*.08)],[-.36,.6,sd*(.24+i*.08)],[-.36,2.2,sd*(.24+i*.08)],[-.36,3.9,sd*(.24+i*.08)],[-.3,4.05,sd*(.42+i*.05)]],.022,i?STEEL:RUB,PAN,34)); add(bx(.2,.2,.22,.014),P1,-.36,2.75,sd*.8,PAN); });
  { const g=face(-.26,0,0,-HP,0,PAN); [.55,1.55,3.6].forEach(y=>{ add(bx(.3,.6,.1,.012),BACK,0,y,.05,g); fuse(row(-.08,.08,3,k=>at(cy(.022,.022,.05,12),k,y-.2,.115,HP)),STEEL,g); }); }
  // recognition band across the back, serial plate, lifting eyes, top interrogator bar and lamps
  add(bx(.012,.13,CW-.06),TEAM,-.363,AH-.42,0,PAN).position.x=-.4; [-1.34,-.5,.5,1.34].forEach(z=>add(bx(.04,.13,.05),G,-.385,AH-.42,z,PAN)); SIDES.forEach(sd=>add(bx(.182,.05,WW),TEAM,-.11,AH+.018,sd*ZW,PAN));
  [-1.2,1.2].forEach(z=>put(tor(.055,.016,8,16),STEEL,-.17,AH+.04,z,PAN,0,HP));
  { const y=AH+.3; add(bx(.12,.26,2.0,.014),G,-.08,y,0,PAN); add(bx(.02,.2,1.92,.004),FACE,-.012,y,0,PAN); fuse(row(-.88,.88,12,z=>at(bx(.012,.15,.016),.002,y,z)),SLOT,PAN); [-.7,0,.7].forEach(z=>add(bx(.1,.24,.08,.01),P1,-.12,AH+.1,z,PAN)); fuse(row(-.8,.8,5,z=>at(bx(.05,.27,.04),-.15,y,z)),P1,PAN); cable([[-.15,y-.05,.3],[-.24,AH+.1,.32],[-.3,AH-.15,.3],[-.32,AH-.5,.33]],.014,RUB,PAN,16); }
  SIDES.forEach(sd=>{ put(cy(.03,.035,.08,14),STEEL,-.11,AH+.05,sd*(ZW+.2),PAN); put(lathe([[0,.1],[.03,.085],[.036,.05],[.036,0],[0,0]].reverse(),14),TAIL,-.11,AH+.085,sd*(ZW+.2),PAN); });
  projectCamo();
}});
