// Shaanxi SX2190: 6x6 forward-control army truck, dropside bed under a canvas tilt.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-sx2190', nation:'China', name:'Shaanxi SX2190', role:'Transport truck — 6×6, canvas-covered cargo bed', build(K){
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
  // CHASSIS: channel frame, three driven axles, leaf springs
  // =====================================================================
  const R=.625, AX=[2.62,-1.2,-2.6], WZ=1.02, FY=1.0, FZ=.42;
  SIDES.forEach(sd=>{ add(bx(7.75,.24,.012),BLK,-.02,FY,sd*FZ); [-.115,.115].forEach(k=>add(bx(7.75,.012,.08),BLK,-.02,FY+k,sd*(FZ-.035))); bolts(row(-3.7,3.7,38,x=>[x,FY+(Math.round(x*7)%2?.055:-.055),sd*(FZ+.008)]),'z',STEEL,undefined,.01); });
  [3.7,2.0,.9,-.3,-1.9,-3.1,-3.8].forEach(x=>add(bx(.09,.19,.82,.012),BLK,x,FY,0));
  const WH=makeWheel({r:R,w:.37,rim:.262,lugs:20,skew:.5,studs:10,face:.07,wm:WS});
  AX.forEach((x,i)=>{ SIDES.forEach(sd=>placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP)); axle(x,R,WZ,FZ,FY); });
  SIDES.forEach(sd=>{ for(let i=0;i<7;i++){ add(bx(1.5-i*.17,.013,.08),STEEL,2.62,.8-i*.0145,sd*.5); add(bx(1.5-i*.17,.014,.09),STEEL,-1.9,.88-i*.0155,sd*.54); }
    [1.9,3.34].forEach(x=>add(bx(.07,.2,.08,.01),BLK,x,.87,sd*.5)); add(bx(.12,.2,.12,.01),BLK,2.62,.72,sd*.5); put(cy(.1,.1,.24,20),BLK,-1.9,.83,sd*.54,undefined,HP); add(bx(.22,.2,.1,.012),BLK,-1.9,.94,sd*.47); [-1.2,-2.6].forEach(x=>{ add(bx(.16,.14,.12,.01),BLK,x,.74,sd*.55); rod([-1.9,.72,sd*.5],[x,.55,sd*.4],.028,BLK,undefined,12); }); rod([2.74,.68,sd*.62],[2.94,1.12,sd*.5],.035,BLK,undefined,14); });
  rod([2.4,.66,.1],[1.1,.84,.1],.04,BLK,undefined,14); rod([.45,.8,.1],[-1.0,.66,.1],.045,BLK,undefined,14); rod([-1.4,.65,.1],[-2.4,.65,.1],.045,BLK,undefined,14); add(bx(.62,.36,.46,.03),BLK,.76,.84,.08); add(bx(1.5,.5,.6,.05),BLK,2.75,1.1,0);

  // =====================================================================
  // CAB: tall flat-fronted forward-control cab
  // =====================================================================
  const CF=3.98, CB=2.12, CS=2.02, CR=2.74, HW=1.2, sl=.15, sw=.06, DB=1.3;
  { const a0=PI-Math.asin((DB-R)/.8), a1=Math.asin((1.0-R)/.8), arc=row(0,1,20,t=>[AX[0]+Math.cos(mix(a0,a1,t))*.8,R+Math.sin(mix(a0,a1,t))*.8]);
    extrude([[CB,DB],...arc,[3.9,1.0],[CF,1.08],[CF+.02,1.55],[CF,CS],[CB,CS]].reverse(),HW*2,G,0,undefined,.028);
    SIDES.forEach(sd=>{ // rubber mudguard lip, outside and hanging behind the wheel
      cable(arc.map(([x,y])=>[AX[0]+(x-AX[0])*.99,R+(y-R)*.99,sd*(HW+.002)]),.018,RUB,undefined,30);
      extrude([[1.74,.86],[1.79,1.12],[2.02,1.3],[2.2,1.34],[2.2,1.31],[2.04,1.27],[1.82,1.1],[1.77,.86]],.44,DARK,sd*.98,undefined,0); put(bx(.018,.3,.42),RUB,1.755,.74,sd*.98); }); }
  frustum(ring([[CF-.04,HW-.045],[CB+.03,HW-.045]]),ring([[CF-.04-sl,HW-.045-sw],[CB+.06,HW-.045-sw]]),CS-.01,CR,GLASS);
  { const lay=[[CR-.02,CB+.02,CF-sl+.03,1.13,.1],[CR+.05,CB+.01,CF-sl+.05,1.145,.11],[CR+.13,CB+.05,CF-sl-.05,1.09,.14],[CR+.175,CB+.16,CF-sl-.22,.96,.18],[CR+.19,CB+.35,CF-sl-.45,.7,.18]];
    const rr=([,x0,x1,w,k])=>{ const o=[]; [[x1,1],[x0,1],[x0,-1],[x1,-1]].forEach(([x,q],j)=>{ const p=x===x1?1:-1; for(let i=0;i<=4;i++){ const t=(j*90+i*22.5)*PI/180; o.push([x-p*k+Math.cos(t)*k,q*(w-k)+Math.sin(t)*k]); } }); return o; };
    lay.slice(1).forEach((l,i)=>frustum(rr(lay[i]),rr(l),lay[i][0],l[0],GS)); SIDES.forEach(sd=>add(bx(1.62,.018,.026),P1,2.98,CR+.0,sd*1.145)); add(bx(.026,.018,1.96),P1,CF-sl+.05,CR+.0,0);
    // pressed ribs along the roof
    [-.68,.1].forEach(z=>add(bx(.95,.018,.05,.004),G,2.98,CR+.19,z)); }
  SIDES.forEach(sd=>{ const z0=sd*(HW-.04), z1=sd*(HW-.04-sw); beam([CF-.025,CS,z0],[CF-.025-sl,CR,z1],.085,.085,G); beam([2.42,CS,z0],[2.44,CR,z1],.62*.16,.055,G); beam([CB+.05,CS,z0],[CB+.07,CR,z1],.13,.06,G); beam([CB+.03,CR-.02,z1],[CF-sl,CR-.02,z1],.08,.055,G); beam([CB+.03,CS+.02,z0],[CF-.03,CS+.02,z0],.07,.055,G); beam([3.46,CS+.04,sd*(HW-.036)],[3.45,CR-.05,z1+sd*.004],.028,.028,RUB);
    beam([2.48,CS+.06,sd*(HW-.036)],[3.44,CS+.06,sd*(HW-.036)],.02,.02,RUB); });
  add(bx(.05,.06,2.18),G,CF-.02-sl,CR-.02,0); add(bx(.06,.08,2.3),G,CF-.025,CS+.02,0);
  { const g=group(CF-.032,CS+.06,0); g.rotation.z=Math.atan(sl/(CR-CS)); fuse([at(bx(.018,.024,2.12),0,.012,0),at(bx(.018,.024,2.06),0,.61,0),at(bx(.018,.6,.024),0,.31,1.05),at(bx(.018,.6,.024),0,.31,-1.05),at(bx(.018,.6,.02),0,.31,0)],RUB,g);
    [-.72,-.02,.62].forEach(z=>{ put(cy(.018,.018,.03,10),DARK,.02,-.015,z,g,0,0,HP); rod([.026,-.01,z],[.026,.36,z+.18],.006,DARK,g,6); rod([.022,.12,z+.1],[.022,.55,z+.24],.007,RUB,g,6); }); SIDES.forEach(sd=>add(bx(.012,.1,.5),DARK,-.01,.545,sd*.55,g)); }
  // front: badge-less upper panel, slotted grille, step and hand rails
  { const g=face(CF+.046,1.55,0,HP);
    add(bx(1.5,.44,.02),GAP,0,-.1,0,g); fuse(row(-.27,.08,7,y=>at(bx(1.46,.024,.034),0,y,.012,-.25)),P1,g); fuse([at(bx(1.58,.04,.045),0,.14,.01),at(bx(1.58,.04,.045),0,-.34,.01),at(bx(.045,.5,.045),.77,-.1,.01),at(bx(.045,.5,.045),-.77,-.1,.01),at(bx(.035,.44,.04),.26,-.1,.012),at(bx(.035,.44,.04),-.26,-.1,.012)],G,g);
    add(bx(1.9,.012,.012),GAP,0,.2,.0,g); add(bx(1.7,.1,.014,.004),P1,0,.32,-.002,g); fuse([-.8,.8].map(k=>at(cy(.018,.018,.12,10),k,.2,.012,0,0,HP)),STEEL,g); [-.98,.98].forEach(k=>{ rod([k,-.1,.05],[k,.36,.03],.011,STEEL,g); [-.1,.36].forEach(y=>rod([k,y,-.02],[k,y,.05],.009,STEEL,g)); });
    [-.62,.62].forEach(k=>grab([k-.13,.41,-.01],[k+.13,.41,-.01],[0,0,.05],STEEL,g)); add(bx(.14,.055,.02),AMB,1.05,-.2,.004,g); add(bx(.14,.055,.02),AMB,-1.05,-.2,.004,g); bolts([-.72,.72].flatMap(x=>[.29,.35].map(y=>[x,y,.008])),'z',STEEL,g,.008); }
  // bumper: heavy pressed steel with the headlamps let into it
  extrude([[3.86,.6],[4.1,.6],[4.16,.68],[4.16,1.0],[4.1,1.05],[3.86,1.05]],2.42,P1,0,undefined,.03); SIDES.forEach(sd=>{ add(bx(.34,.2,.07,.01),BLK,3.8,.95,sd*FZ);
    const z=sd*.88; add(bx(.012,.24,.44),GAP,4.163,.83,z); put(lathe([[.1,-.02],[.112,.0],[.1,.018],[.092,.01]],26),P1,4.168,.83,z-sd*.09,undefined,0,0,-HP); put(cy(.094,.094,.014,24),LAMP,4.17,.83,z-sd*.09,undefined,0,0,HP); add(bx(.014,.11,.11),LAMP,4.17,.86,z+sd*.12); add(bx(.014,.045,.11),AMB,4.17,.76,z+sd*.12);
    fuse([...[-.22,0,.22].map(k=>rodAt(V(4.21,.7,z+k),V(4.21,.96,z+k),.007,6)),...[.7,.96].flatMap(y=>[rodAt(V(4.21,y,z-.22),V(4.21,y,z+.22),.007,6),rodAt(V(4.15,y,z-.22),V(4.21,y,z-.22),.007,6),rodAt(V(4.15,y,z+.22),V(4.21,y,z+.22),.007,6)])],STEEL);
    put(tor(.055,.02,8,16,PI*1.5),STEEL,4.23,.8,sd*.42,undefined,0,0,-.8); add(bx(.05,.14,.12,.01),STEEL,4.17,.82,sd*.42); bolts([.72,.94].flatMap(y=>[.56,1.16].map(k=>[4.163,y,sd*k])),'x',STEEL); rod([4.12,1.04,sd*1.14],[4.14,1.62,sd*1.16],.007,DARK,undefined,6); put(cy(.014,.014,.04,8),PALE,4.14,1.63,sd*1.16); });
  add(bx(.014,.12,.46),PALE,4.165,.86,0); add(bx(.14,.022,1.6),DARK,4.05,1.058,0); fuse(row(-.75,.75,26,z=>at(bx(.12,.01,.012),4.05,1.073,z)),STEEL); add(bx(.04,.09,.24,.01),STEEL,4.165,.71,0);
  // cab sides: door joints, pressings, handle, rails, steps, mirrors
  SIDES.forEach(sd=>{ const g=face(2.94,1.6,sd*HW,outward(sd)), f=sd;
    fuse([at(bx(.012,.66,.008),.56*f,.09,.002),at(bx(.012,.7,.008),-.55*f,.07,.002),at(bx(.12,.012,.008),.5*f,-.24,.002),at(bx(.12,.012,.008),-.5*f,-.27,.002)],GAP,g); fuse([at(bx(.86,.02,.014),.02*f,.3,.004),at(bx(.86,.02,.014),.02*f,.08,.004),at(bx(.02,.23,.014),.45*f,.19,.004),at(bx(.02,.23,.014),-.41*f,.19,.004)],G,g);
    fuse([.32,.02].map(y=>at(cy(.018,.018,.11,10),.575*f,y,.014)),STEEL,g); fuse([at(cy(.022,.022,.03,12),-.44*f,.0,.015,HP),at(bx(.14,.024,.016),-.38*f,.0,.035)],STEEL,g);
    rod([-.66*f,-.18,.055],[-.66*f,.98,.0],.012,STEEL,g); rod([.68*f,-.1,.05],[.68*f,.36,.05],.012,STEEL,g); [-.1,.36].forEach(y=>rod([.68*f,y,0],[.68*f,y,.05],.01,STEEL,g)); rod([-.66*f,-.18,0],[-.66*f,-.18,.055],.01,STEEL,g);
    add(bx(1.74,.055,.014),TEAM,.05*f,-.115+.09*0,.003,g).position.set(-.0*f+.07*f,-.06,.004);
    number('48',3.62,1.38,sd*(HW+.006),sd,undefined,.17);
    // front step box beside the bumper
    add(bx(.3,.05,.2,.01),DARK,3.68,.99,sd*1.08); fuse([at(bx(.26,.02,.18),3.7,.64,sd*1.08),at(bx(.03,.4,.03),3.58,.82,sd*1.05),at(bx(.03,.4,.03),3.82,.82,sd*1.05)],BLK); fuse(row(-.1,.1,4,k=>at(bx(.012,.012,.16),3.7+k,.654,sd*1.08)),STEEL);
    // mirrors on a tubular loop
    rod([3.9,2.02,sd*1.17],[4.0,2.05,sd*1.42],.012,STEEL); rod([3.78,2.72,sd*1.12],[4.0,2.62,sd*1.42],.012,STEEL); rod([4.0,2.02,sd*1.42],[4.0,2.65,sd*1.42],.011,STEEL); add(bx(.045,.36,.2,.016),BLK,4.015,2.42,sd*1.42); add(bx(.006,.32,.17),GLASS,3.99,2.42,sd*1.42); add(bx(.045,.17,.2,.016),BLK,4.015,2.13,sd*1.42); add(bx(.006,.14,.17),GLASS,3.99,2.13,sd*1.42);
    add(bx(.08,.05,.03,.006),AMB,3.72,1.66,sd*1.212); });
  // cab back: window, ribs, locks
  { const g=face(CB,1.75,0,-HP); [-.9,-.45,0,.45,.9].forEach(x=>add(bx(.05,.62,.03,.006),G,x,-.1,.008,g)); add(bx(.8,.34,.02),RUB,0,.62,.0,g); add(bx(.74,.28,.02),GLASS,0,.62,.004,g); beam([CB+.05,CR-.06,-1.06],[CB+.05,CR-.06,1.06],.18,.07,G); beam([CB+.04,CS+.05,-1.12],[CB+.04,CS+.05,1.12],.14,.07,G); SIDES.forEach(sd=>add(bx(.05,.62,.55),G,CB+.045,2.37,sd*.8)); [-.8,.8].forEach(z=>add(bx(.18,.14,.14,.012),BLK,2.08,1.28,z)); add(bx(.12,.22,2.0,.012),BLK,2.02,1.16,0); }
  // roof: hatch, lamps, whip, recognition panel
  put(cy(.29,.3,.03,30),P1,2.92,CR+.195,.5); put(lathe([[.26,0],[.26,.025],[.22,.045],[0,.05]],30),G,2.92,CR+.205,.5); grab([2.86,CR+.25,.5],[2.98,CR+.25,.5],[0,.025,0],STEEL); add(bx(.14,.04,.06),STEEL,2.62,CR+.21,.5);
  [-.75,-.25,.25,.75].forEach(z=>add(bx(.06,.04,.09,.01),AMB,3.72,CR+.13,z)); whip(2.26,CR+.13,-.86,1.6);
  add(bx(.5,.012,.62),TEAM,2.98,CR+.203,-.27);
  // ---------- between cab and bed: air intake, spare wheel, tanks, boxes ----------
  { put(cy(.09,.09,1.5,20),BLK,1.93,2.0,.98); put(lathe([[.09,0],[.17,.03],[.18,.06],[.18,.24],[.15,.28],[0,.3]],24),BLK,1.93,2.74,.98); fuse(Array.from({length:12},(_,i)=>at(bx(.012,.16,.012),1.93+Math.cos(i*PI/6)*.182,2.88,.98+Math.sin(i*PI/6)*.182)),STEEL); put(cy(.19,.19,.42,24),BLK,1.88,1.45,.92); add(bx(.1,.06,.3),BLK,2.06,2.4,.98); put(tor(.193,.008,5,22),STEEL,1.88,1.52,.92,undefined,HP); }
  { const s=group(1.76,1.24,-.32); placeWheel(WH,0,0,1,s,HP,.4); [-.72,.16].forEach(z=>add(bx(.06,1.3,.06,.01),BLK,1.98,1.75,z)); add(bx(.08,.06,.95,.01),BLK,1.98,2.42,-.28); rod([1.98,2.42,-.32],[1.75,2.44,-.32],.02,STEEL); rod([1.75,2.44,-.32],[1.72,1.95,-.32],.008,STEEL); add(bx(.5,.06,.9,.01),BLK,1.8,1.17,-.3); }
  // fuel tank left, tool and battery boxes right, silencer
  { const x=.72,z=-.92; add(bx(1.25,.54,.5,.08),G,x,.88,z); [-.4,0,.4].forEach(k=>fuse([at(bx(.045,.55,.012),x+k,.88,z-.254),at(bx(.045,.012,.51),x+k,1.153,z)],STEEL)); put(cy(.05,.055,.05,18),STEEL,x+.2,1.17,z-.12); [-.4,.4].forEach(k=>add(bx(.06,.4,.1),BLK,x+k,.92,-.63)); add(bx(1.1,.05,.24),BLK,x,.6,z+.1); }
  { locker(face(1.12,.86,.68,0),.56,.5,.48,G); locker(face(.42,.86,.68,0),.62,.5,.48,G); [.42,1.12].forEach(x=>add(bx(.06,.3,.3),BLK,x,.92,.56)); }
  put(cy(.12,.12,.62,22),SOOT,1.5,.72,.62,undefined,0,0,HP); rod([1.5,.72,.62],[1.62,.68,1.08],.035,SOOT,undefined,14); put(cy(.028,.028,.012,14),GAP,1.624,.679,1.084,undefined,HP-.1,0,0);
  SIDES.forEach(sd=>{ put(cy(.11,.11,.72,20),BLK,-.36,.72,sd*.62,undefined,0,0,HP); [-.6,-.12].forEach(x=>{ add(bx(.04,.2,.16),BLK,x,.84,sd*.54); put(tor(.113,.007,5,18),STEEL,x,.72,sd*.62,undefined,0,HP); });
    // underrun rails between the axles
    [.62].forEach(y=>{ add(bx(.0+.9,.05,.03),P1,-.0-.02,.98,sd*1.16); add(bx(.9,.05,.03),P1,-.02,.76,sd*1.16); [-.36,.34].forEach(x=>{ add(bx(.04,.66,.04),BLK,x,1.05,sd*1.13); }); }); });

  // =====================================================================
  // BED: steel dropsides on cross bearers, slatted floor
  // =====================================================================
  const X0=1.5, X1=-4.0, BL=X0-X1, XC=(X0+X1)/2, BY=1.44, BW=1.22;
  SIDES.forEach(sd=>{ add(bx(5.3,.12,.09),BLK,XC,1.18,sd*FZ); add(bx(BL,.13,.05,.008),P1,XC,BY-.05,sd*(BW-.02)); }); row(-3.8,1.3,11,x=>add(bx(.07,.14,2.36),BLK,x,1.3,0));
  add(bx(BL,.05,2.36),P1,XC,BY-.025,0); { const FL=paint(0x55523f,{roughness:.95}); for(let i=0;i<13;i++) add(bx(BL-.1,.022,.166),FL,XC,BY+.01,-1.08+i*.18); fuse([.6,-1.2,-3.0].flatMap(x=>row(-1.1,1.1,13,z=>at(cy(.01,.01,.006,6),x,BY+.023,z))),STEEL); }
  // headboard and tailgate with pressed panels
  add(bx(.05,.78,2.4,.008),G,X0-.0,BY+.4,0); fuse([-1.0,-.5,0,.5,1.0].map(z=>at(bx(.03,.7,.06),X0+.035,BY+.4,z)).concat([.05,.74].map(y=>at(bx(.04,.05,2.38),X0+.035,BY+y,0))),G);
  { const g=face(X1,BY+.33,0,-HP); add(bx(2.36,.62,.045,.006),G,0,0,0,g); fuse([at(bx(2.3,.05,.03),0,.27,.03),at(bx(2.3,.05,.03),0,-.27,.03),at(bx(2.3,.04,.026),0,0,.03),...row(-1.1,1.1,7,x=>at(bx(.05,.56,.03),x,0,.03))],G,g); fuse([-.9,-.3,.3,.9].map(x=>at(cy(.022,.022,.14,10),x,-.33,.02,0,0,HP)),STEEL,g); [-.6,.6].forEach(x=>{ fuse([at(bx(.03,.4,.012),x-.15,-.1,.055),at(bx(.03,.4,.012),x+.15,-.1,.055),at(cy(.012,.012,.3,8),x,-.29,.055,0,0,HP),at(cy(.012,.012,.3,8),x,-.05,.055,0,0,HP)],STEEL,g); }); [-1.14,1.14].forEach(x=>{ rod([x,.24,.045],[x,-.1,.045],.008,STEEL,g); put(cy(.02,.02,.05,10),STEEL,x,.24,.04,g,HP); }); number('48',0,.14,.05,1,g,.17); }
  SIDES.forEach(sd=>{ // three dropside leaves each side: ribs, hinges, latches, rope hooks
    [.6,-1.25,-3.1].forEach(x=>{ const g=face(x,BY+.33,sd*BW,outward(sd)); add(bx(1.76,.6,.035,.006),G,0,0,0,g); fuse([at(bx(1.74,.045,.026),0,.275,.022),at(bx(1.74,.045,.026),0,-.275,.022),at(bx(1.64,.05,.02),0,.06,.018),at(bx(1.64,.05,.02),0,-.12,.018),...[-.84,-.42,0,.42,.84].map(k=>at(bx(.04,.54,.022),k,0,.02))],G,g); fuse([-.6,0,.6].map(k=>at(cy(.02,.02,.12,10),k,-.325,.02,0,0,HP)).concat([-.6,0,.6].map(k=>at(bx(.05,.13,.012),k,-.27,.034))),STEEL,g); bolts([-.63,-.03,.57].map(k=>[k+.03,-.235,.04]),'z',STEEL,g,.009); });
    [X0-.02,-.325,-2.175,X1+.03].forEach(x=>{ add(bx(.07,.72,.07,.008),P1,x,BY+.33,sd*(BW-.005)); add(bx(.03,.12,.03),STEEL,x,BY+.56,sd*(BW+.035)); put(cy(.012,.012,.09,8),STEEL,x,BY+.5,sd*(BW+.05),undefined,0,0,HP); });
    fuse(row(1.3,-3.8,15,x=>at(bx(.025,.02,.04),x,BY-.02,sd*(BW+.02))),STEEL);
    add(bx(BL-.02,.06,.014),TEAM,XC,BY-.058,sd*(BW+.008));
    // folding troop benches against the sides
    add(bx(5.2,.03,.3),P1,XC,BY+.45,sd*1.0); fuse([1.2,0,-1.25,-2.5,-3.7].map(x=>at(bx(.03,.44,.03),x,BY+.22,sd*.9)),STEEL);
    // rear mudguards and flaps, lamps, reflectors
    [AX[1],AX[2]].forEach(x=>{ const p=row(.45,PI-.45,13,a=>[x+Math.cos(a)*.71,R+Math.sin(a)*.71]), q=row(PI-.45,.45,13,a=>[x+Math.cos(a)*.695,R+Math.sin(a)*.695]); extrude([...p,...q].reverse(),.42,DARK,sd*WZ,undefined,0); [-.25,.25].forEach(k=>rod([x+k,1.27,sd*.9],[x+k,1.34,sd*.9],.016,BLK)); });
    put(bx(.018,.46,.42),RUB,-3.52,.72,sd*WZ); add(bx(.04,.56,.05),BLK,-3.52,1.16,sd*WZ); tail(-3.99,1.16,sd*.93); add(bx(.05,.1,.05),BLK,-3.98,1.26,sd*.93); [.95,-.33,-3.4].forEach(x=>add(bx(.07,.035,.012),AMB,x,1.33,sd*(BW+.0)));
    add(bx(.012,.05,.1),TAIL,-4.02,1.3,sd*1.12); });
  add(bx(.1,.16,2.1,.012),P1,-3.92,.96,0); add(bx(.14,.18,.2,.012),STEEL,-3.98,.98,0); put(tor(.055,.02,8,18),STEEL,-4.08,.98,0,undefined,HP); [-.42,.42].forEach(z=>{ add(bx(.04,.14,.1,.01),STEEL,-3.98,.98,z); put(tor(.045,.015,8,16),STEEL,-4.03,.95,z,undefined,0,HP); }); add(bx(.012,.11,.4),PALE,-3.975,1.0,-.68);
  // tools on the headboard side, jerrycans on a rack under the bed
  { const g=face(-.05,1.25,-1.0,PI); [-.2,.2].forEach(k=>add(bx(.03,.06,.3),BLK,k,-.0,.06,g)); }

  // =====================================================================
  // CARGO: canvas tilt over five bows, and the stores under it
  // =====================================================================
  const cargo=group(0,0,0); cargo.name='cargo';
  const TILT=paint(0x575a40,{roughness:.98,flatShading:false}), LINING=M(0x3a3b2c,{roughness:.98,flatShading:false,side:THREE.BackSide}), TILT2=paint(0x4d503a,{roughness:.98,flatShading:false}), CRATE=paint(0x4f5337), CR2=paint(0x5c553f,{roughness:.95});
  const BOWS=row(X0+.0,X1+.02,6,x=>x), HEM=1.9;
  const half=[[1.31,HEM],[1.295,2.2],[1.262,2.55],[1.21,2.84],[1.09,3.03],[.86,3.15],[.45,3.23],[0,3.255]], ctr=new THREE.CatmullRomCurve3([...half.map(([z,y])=>V(0,y,z)),...half.slice(0,-1).reverse().map(([z,y])=>V(0,y,-z))]), NP=80, prof=ctr.getSpacedPoints(NP);
  const at1=s=>{ const f=Math.max(0,Math.min(NP-1e-6,s*NP)), i=Math.floor(f), t=f-i, p=prof[i], q=prof[i+1], y=mix(p.y,q.y,t), z=mix(p.z,q.z,t), l=Math.hypot(q.y-p.y,q.z-p.z); return [z,y,(q.y-p.y)/l,-(q.z-p.z)/l]; };   // z, y, outward normal
  // sag between the bows, fine puckers near the hem, diagonal tension folds
  const sag=(x,s)=>{ let i=0; while(i<BOWS.length-2&&x<BOWS[i+1]) i++; const t=(BOWS[i]-x)/(BOWS[i]-BOWS[i+1]), b=Math.pow(Math.max(0,Math.sin(Math.max(0,Math.min(1,t))*PI)),.8), top=1-Math.min(1,Math.abs(s-.5)/.24), edge=Math.max(0,1-Math.min(s,1-s)/.16);
    return -b*(.028+.036*Math.max(0,top))*Math.min(1,Math.min(s,1-s)/.1) + edge*.012*Math.sin(x*18+(s>.5?1:0)) + .006*Math.sin(x*7+s*26)*b + .005*Math.sin(x*13-s*41)*b + .004*Math.sin(s*60+x*3); };
  function skin(x0,x1,s0,s1,nx,ns,off,mat){ const P=[],U=[],I=[]; for(let i=0;i<=nx;i++) for(let j=0;j<=ns;j++){ const x=mix(x0,x1,i/nx), s=mix(s0,s1,j/ns), [z,y,nz,ny]=at1(s), d=sag(x,s)+off; P.push(x,y+ny*d,z+nz*d); U.push(x,s*5); } const w=ns+1; for(let i=0;i<nx;i++) for(let j=0;j<ns;j++){ const a=i*w+j; I.push(a,a+1,a+w,a+1,a+w+1,a+w); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,mat,0,0,0,cargo); }
  skin(X0+.05,X1-.02,0,1,110,72,0,TILT); skin(X0+.045,X1-.015,0,1,30,40,-.022,LINING).castShadow=false;
  // reinforcing bands over the bows, seams, hem
  BOWS.forEach(x=>{ const a=Math.min(x+.045,X0+.05), b=Math.max(x-.045,X1-.02); skin(a,b,0,1,2,72,.006,TILT2); }); [.0,1].forEach(e=>skin(X0+.05,X1-.02,e?.978:0,e?1:.022,110,2,.006,TILT2)); [.27,.73].forEach(s=>skin(X0+.05,X1-.02,s-.004,s+.004,110,1,.005,TILT2));
  // window flaps rolled up over dark mesh
  [.95,-.2,-1.3,-2.4,-3.5].forEach((x,i)=>{ if(i%2) return; [.2,.8].forEach(s=>{ const k=s<.5?-1:1; skin(x+.3,x-.3,s-.047,s+.047,6,6,.007,TILT2); skin(x+.25,x-.25,s-.036,s+.036,6,4,.012,GAP); const [z,y]=at1(s-k*.052); put(cy(.03,.03,.62,12),TILT2,x,y,z+(z>0?.0:-.0),cargo,0,0,HP); [-.2,.2].forEach(d=>put(tor(.032,.006,5,12),ROPE,x+d,y,z,cargo,0,HP)); }); });
  // eyelets and lashing: rope zig-zags between the hem and the hooks on the bed rail
  SIDES.forEach(sd=>{ const L=[], E=[], n=22; for(let i=0;i<n;i++){ const a=mix(X0-.06,X1+.1,i/n), b=mix(X0-.06,X1+.1,(i+.5)/n), c=mix(X0-.06,X1+.1,(i+1)/n); L.push(rodAt(V(a,HEM+.03,sd*1.328),V(b,BY+.27,sd*1.265),.006,5),rodAt(V(b,BY+.27,sd*1.272),V(c,HEM+.03,sd*1.328),.006,5)); E.push(at(cy(.014,.014,.012,10),a,HEM+.03,sd*1.324,HP)); } fuse(L,ROPE,cargo); fuse(E,STEEL,cargo);
    fuse(row(0,21,22,i=>at(bx(.03,.02,.05),mix(X0-.06,X1+.1,(i+.5)/n),BY+.27,sd*1.245)),STEEL,cargo); });
  // front end closed; rear curtain rolled up under the last bow with its sides tied back
  const cap=(x,y0,mat)=>{ const p=prof.filter(q=>q.y>=y0).map(q=>new THREE.Vector2(-q.z*.992,q.y-.004)); const g=new THREE.ShapeGeometry(new THREE.Shape(p)); return put(g,mat,x,0,0,cargo,0,HP); };
  cap(X0+.045,HEM,TILT); fuse([-.8,0,.8].map(z=>at(bx(.008,1.2,.05),X0+.05,2.5,z)),TILT2,cargo); cap(X1-.012,2.86,TILT2);
  put(lathe([[0,-1.13],[.07,-1.12],[.09,-1.05],[.082,-.6],[.092,-.2],[.084,.3],[.092,.7],[.088,1.05],[.07,1.12],[0,1.13]],16),TILT,X1-.06,2.84,0,cargo,HP); [-.85,-.3,.3,.85].forEach(z=>{ put(tor(.094,.007,5,16),ROPE,X1-.06,2.84,z,cargo); rod([X1-.06,2.92,z],[X1-.02,3.1,z],.008,ROPE,cargo,6); });
  SIDES.forEach(sd=>{ put(lathe([[0,-.46],[.05,-.455],[.075,-.3],[.05,0],[.078,.25],[.06,.44],[0,.46]],14),TILT,X1-.0,2.36,sd*1.15,cargo); put(tor(.055,.008,5,14),ROPE,X1,2.36,sd*1.15,cargo,HP); });
  // bows seen from behind
  BOWS.slice(1).forEach(x=>{ const pts=prof.filter((_,i)=>i%4===0).map(q=>[x,q.y-.05,q.z*.965]); cable([[x,BY+.1,1.17],...pts,[x,BY+.1,-1.17]],.016,STEEL,cargo,40); });
  // stores: ammunition crates, a pallet of drums, sacks
  const crate=(x,y,z,l,h,w,m)=>{ add(bx(l,h,w,.012),m,x,y+h/2,z,cargo); fuse([-.32,.32].map(k=>at(bx(.05,h+.012,w+.02),x+k*l,y+h/2,z)),m,cargo); fuse([at(bx(.012,.05,.16),x-l/2-.012,y+h*.55,z),at(bx(.012,h+.0,.04),x-l/2-.006,y+h/2,z+w*.4),at(bx(.012,h,.04),x-l/2-.006,y+h/2,z-w*.4)],STEEL,cargo); };
  [-3.4,-2.35,-1.3,.8].forEach((x,i)=>{ [-.56,0,.56].forEach((z,j)=>{ crate(x,BY+.02,z,.96,.4,.52,(i+j)%3?CRATE:CR2); if((i+j)%4) crate(x-.02,BY+.42,z*.98,.96,.38,.5,(i+j)%2?CRATE:CR2); }); });
  crate(-3.35,BY+.8,.28,.8,.34,.6,CRATE); [-.55,.0,.55].forEach(z=>{ put(cy(.27,.27,.86,22),P1,-.25,BY+.45,z,cargo); [.25,.6].forEach(y=>put(tor(.273,.01,5,22),P1,-.25,BY+y,z,cargo,HP)); });
  // recognition panel tied on the canvas roof
  skin(-.35,-1.15,.435,.565,16,12,.014,TEAM);
  projectCamo();
}});
