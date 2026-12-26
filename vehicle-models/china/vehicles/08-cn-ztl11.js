// ZTL-11: 8x8 assault gun on the ZBL-08 chassis, 105 mm gun in a large turret set behind mid hull.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-ztl11', nation:'China', name:'ZTL-11', role:'Tank destroyer — 8×8 assault gun, 105 mm gun', build(K){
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
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function wedge(i0,i1,o0,o1,yb,ym,yt,kb,kt,mat,par){
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], mid=[i0,o0,o1,i1];
    frustum([i0,mix(i0,o0,kb),mix(i1,o1,kb),i1],mid,yb,ym,mat,par); frustum(mid,[i0,mix(i0,o0,kt),mix(i1,o1,kt),i1],ym,yt,mat,par);
    // cover bolts on the sloped upper plate and a lifting ring
    const pt=(u,v)=>{ const m=mix(o0,o1,u), t=mix(mix(i0,o0,kt),mix(i1,o1,kt),u); return [m[0]+(t[0]-m[0])*v, ym+(yt-ym)*v+.004, m[1]+(t[1]-m[1])*v]; };
    bolts([[.1,.1],[.5,.1],[.9,.1],[.1,.9],[.9,.9]].map(([u,v])=>pt(u,v)),'y',STEEL,par,.012);
  }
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
  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  function gunSight(x,y,z,mat,par){ const g=group(x,y,z,par); add(bx(.5,.34,.4,.018),mat,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),mat,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),mat,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),mat,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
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
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
  }
  function gunTube(par,x0,x1,mat,evac,S=1){
    const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb*S,ra*S,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,par,0,0,-HP);
    const L=x1-x0, e0=x0+L*evac, e1=e0+.62;
    tube(x0-.1,x0+.32,.135,.128,mat); tube(x0+.32,e0-.05,.112,.108,mat);
    tube(e0-.05,e0+.03,.108,.142,mat); tube(e0+.03,e1-.05,.142,.142,mat); tube(e1-.05,e1+.04,.142,.103,mat);
    tube(e1+.04,x1-.34,.102,.092,mat); tube(x1-.34,x1,.081,.081,STEEL); tube(x1-.05,x1+.002,.088,.088,STEEL); tube(x1-.02,x1+.004,.0625,.0625,GAP,20);
    const cl=[x0+.33,x0+L*.27,e0-.07,e1+.06,x0+L*.66,x0+L*.78,x1-.35];
    cl.forEach((x,i)=>{ const r=(i<3?.117:.107)*S; tube(x-.018,x+.018,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,par); });
    // seams along the sleeve and the reference mirror
    fuse([at(bx(e0-x0-.45,.006,.01),(x0+.32+e0)/2,.112*S,0),at(bx(x1-e1-.45,.006,.01),(e1+x1-.3)/2,.099*S,0)],GAP,par);
    add(bx(.09,.05,.07,.01),mat,x1-.12,.112*S,0,par); add(bx(.012,.03,.045),GLASS,x1-.17,.112*S,0,par);
  }
  // =====================================================================
  // Hull shared with the ZBL-08: 8.0 m long, 2.95 m wide. Sharp wedge bow, long glacis, straight sides leaning in to the roof
  // =====================================================================
  const YW=1.3, YR=2.05, AX=[2.72,1.24,-.84,-2.36], NX=4.0, NY=1.16;
  solid([[-3.9,1.18,1.36],[2.5,1.18,1.4],[3.84,1.04,1.0]],[[-3.97,YW,1.42],[2.55,YW,1.47],[NX,NY,1.06]],G);
  solid([[-3.97,YW,1.42],[2.55,YW,1.47],[NX,NY,1.06]],[[-3.88,YR,1.12],[1.95,YR,1.17],[2.06,YR-.01,1.02]],G);
  solid([[-3.55,.46,.7],[2.75,.46,.7],[3.0,.52,.62]],[[-3.86,1.19,.84],[2.9,1.19,.84],[3.84,1.06,.84]],G);
  solid([[.52,.66,.8],[-.12,.66,.8]],[[.58,1.2,1.38],[-.18,1.2,1.38]],G); solid([[-3.02,.8,.8],[-3.62,.8,.8]],[[-2.98,1.2,1.36],[-3.89,1.2,1.35]],G); solid([[3.36,.84,.7],[3.3,.84,.7]],[[3.82,1.08,1.0],[3.32,1.14,1.14]],G);
  const zW=x=>1.42+.05*(x+3.97)/6.52, zR=x=>1.12+.05*(x+3.88)/5.83, sZ=(x,y)=>zW(x)+(zR(x)-zW(x))*(y-YW)/(YR-YW), sA=Math.atan(.3/.75);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(x,y)); g.rotation.x=-sd*sA; return g; };
  const GA=Math.atan2(YR-.01-NY,NX-2.06), glY=x=>NY+(NX-x)*Math.tan(GA);
  // welds
  SIDES.forEach(sd=>{ beam([-3.95,YW,sd*1.422],[2.55,YW,sd*1.472],.018,.018,P1); beam([2.55,YW,sd*1.472],[NX,NY,sd*1.062],.018,.018,P1); beam([-3.86,YR,sd*1.12],[1.95,YR,sd*1.17],.014,.014,P1); beam([1.95,YR,sd*1.17],[2.06,YR-.01,sd*1.02],.014,.014,P1); beam([2.06,YR-.01,sd*1.02],[NX,NY,sd*1.062],.014,.014,P1); });
  add(bx(.014,.014,2.04),P1,2.06,YR-.006,0); add(bx(.02,.02,2.12),P1,NX,NY,0);
  // ---------- wheels, axles, arms ----------
  const WH=makeWheel({r:.58,w:.36,rim:.27,lugs:22,studs:14,wm:W});
  AX.forEach((x,i)=>SIDES.forEach(sd=>{ placeWheel(WH,x,sd*1.22,sd,undefined,0,(i+(sd>0?1:0))*HP);
    put(cy(.1,.12,.2,18),W,x,.58,sd*.98,undefined,HP); put(cy(.055,.055,.4,14),STEEL,x,.58,sd*.82,undefined,HP);
    beam([x,.48,sd*.98],[x-.02,.6,sd*.7],.07,.12,W); beam([x,.7,sd*.98],[x,.84,sd*.74],.05,.1,W); rod([x-.17,.56,sd*.96],[x-.17,1.18,sd*.9],.038,STEEL,undefined,14); rod([x-.17,.56,sd*.96],[x-.17,.84,sd*.93],.052,W,undefined,14); if(i<2) rod([x+.18,.58,sd*.96],[x+.18,1.18,sd*.9],.036,STEEL,undefined,14); }));
  add(bx(5.9,.1,.3,.02),DARK,.1,.44,0); AX.forEach(x=>add(bx(.4,.14,.42,.03),W,x,.45,0));
  // ---------- glacis: folded trim vane, lamps, hooks, engine access ----------
  const GF=front(3.42,glY(3.42),GA);
  add(bx(.86,.024,1.86,.008),G,0,.03,0,GF); fuse([-.8,-.4,0,.4,.8].map(z=>at(bx(.8,.02,.03),0,.05,z)).concat([-.39,.39].map(x=>at(bx(.03,.02,1.82),x,.05,0))),P1,GF); [-.7,0,.7].forEach(z=>put(cy(.018,.018,.18,10),STEEL,.44,.035,z,GF,HP)); SIDES.forEach(sd=>rod([-.38,.06,sd*.6],[.3,.06,sd*.72],.013,STEEL,GF));
  bolts(row(-.9,.9,12,z=>[-.52,.004,z]),'y',STEEL,GF,.011); add(bx(.014,.01,2.06),P1,-.56,.002,0,GF);
  const GU=front(2.5,glY(2.5),GA);
  add(bx(.7,.006,1.04),GAP,.0,.002,.44,GU); add(bx(.676,.024,1.016,.006),G,0,.01,.44,GU); bolts(row(-.28,.28,4,x=>[x,.025,-.03]).concat(row(-.28,.28,4,x=>[x,.025,.91]),row(.1,.78,4,z=>[-.31,.025,z]),row(.1,.78,4,z=>[.31,.025,z])),'y',STEEL,GU,.011); [.2,.68].forEach(z=>grab([.0,.022,z-.07],[.0,.022,z+.07],[0,.04,0],STEEL,GU));
  tools2(GU,-.02,.0,-.56);
  SIDES.forEach(sd=>{ light(3.06,glY(3.06)+.2,sd*1.0,sd,P1,undefined,sd<0); add(bx(.2,.1,.15,.01),P1,3.03,glY(3.06)+.05,sd*1.0); hook(3.66,.86,sd*.52,1,P1); add(bx(.08,.05,.07,.01),P1,2.9,1.42,sd*1.27); add(bx(.012,.034,.05),LAMP,2.945,1.425,sd*1.27); });
  put(bx(.02,.62,1.2,.006),P1,3.44,.82,0,undefined,0,0,-.98); bolts(row(-.52,.52,7,z=>[3.63,.94,z]),'x',STEEL);
  // bow quarters: climbing rungs, marker wire, hull bolts; lower bow: towing eye, inspection plate
  SIDES.forEach(sd=>{ [[3.16,1.36],[2.86,1.5]].forEach(([x,y])=>{ const t=(x-2.55)/1.45, z=1.47-.41*t-(y-1.3+.14*t)*.42; grab([x+.09,y,sd*(z-.035)],[x-.09,y,sd*(z+.02)],[.025,.012,sd*.05],STEEL); });
    [3.3,3.62].forEach(x=>put(cy(.03,.03,.02,12),STEEL,x,glY(x)+.008,sd*.99,undefined,0,0,-GA)); });
  put(cy(.05,.05,.12,14),STEEL,3.72,.95,0,undefined,0,0,HP); add(bx(.1,.16,.26,.02),P1,3.62,.95,0);
  // ---------- roof: driver and commander on the left, power pack on the right ----------
  hatch(1.62,YR-.005,-.62,.27,G,undefined,PI); [-.62,0,.62].forEach(a=>scope(1.62+Math.cos(a)*.41,YR-.01,-.62+Math.sin(a)*.41,a,P1,undefined,.17));
  grille(1.52,YR,.52,.56,1.0,11,P1); grille(.92,YR,.58,.34,.86,7,P1); panel(1.86,YR,.52,.1,1.0,G); put(cy(.07,.075,.03,18),P1,.66,YR+.012,.2); put(cy(.06,.065,.03,18),P1,1.2,YR+.012,-.1);
  SIDES.forEach(sd=>{ // ammunition loading covers in the rear roof, team panels ahead of the turret
    panel(-3.3,YR,sd*.52,.42,.84,G); grab([-3.3,YR+.02,sd*.52-.07],[-3.3,YR+.02,sd*.52+.07],[0,.03,0],STEEL); add(bx(.42,.014,.34),TEAM,.4,YR+.006,sd*.94); bolts([-.17,.17].flatMap(a=>[-.13,.13].map(b=>[.4+a,YR+.016,sd*.94+b])),'y',STEEL,undefined,.01);
    [1.78,-3.75].forEach(x=>put(tor(.038,.012,6,14),STEEL,x,YR+.03,sd*1.04,undefined,0,HP)); });
  roll(-3.7,YR+.09,-.42,.7,.09,BAG); roll(-3.7,YR+.09,.42,.62,.085,NET);
  // ---------- sides ----------
  SIDES.forEach(sd=>{ const o=sd;
    // add-on armour plates with standing joints, bolted at the edges
    [[1.36,1.0],[.31,1.02],[-.76,1.04],[-1.83,1.02],[-2.88,1.0]].forEach(([x,l],i)=>{ const S=side(x,1.665,sd); add(bx(l+.03,.7,.012),GAP,0,0,o*.0,S); add(bx(l,.68,.034,.008),G,0,0,o*.013,S); bolts(row(-l/2+.07,l/2-.07,5,v=>[v,.3,o*.032]).concat(row(-l/2+.07,l/2-.07,5,v=>[v,-.29,o*.032])),'z',STEEL,S,.012);
      if(i>=2){ // plain stowage lockers where the infantry carrier has firing ports
        add(bx(.84,.36,.15,.014),G,0,.04,o*.1,S); add(bx(.86,.03,.165,.008),P1,0,.21,o*.1,S); fuse([-.28,.28].map(k=>at(bx(.03,.08,.014),k,.16,o*.178)),STEEL,S); fuse([-.1,.04].map(k=>at(bx(.74,.012,.008),0,k,o*.175)),G,S); } });
    [1.6,.55,-.5].forEach(x=>grab([-.12,0,0],[.12,0,0],[0,0,o*.05],STEEL,side(x,YR-.05,sd)));
    // team band low on the belt, unbroken
    { const m=beam([-3.92,1.235,sd*1.403],[2.5,1.235,sd*1.449],.075,.022,TEAM); }
    if(sd>0){ // exhaust: silencer in a slotted shield on the right, below the engine grilles
      const S=side(1.38,1.72,sd); put(cy(.09,.09,.8,20),SOOT,0,0,o*.13,S,0,0,HP); put(cy(.05,.05,.16,16),SOOT,-.46,0,o*.13,S,0,0,HP); put(cy(.038,.038,.012,16),GAP,-.542,0,o*.13,S,0,0,HP); add(bx(.86,.012,.24),P1,0,.115,o*.12,S); add(bx(.86,.012,.24),P1,0,-.115,o*.12,S); for(let k=0;k<9;k++) add(bx(.05,.22,.012),P1,-.4+k*.1,0,o*.24,S);
      number('527',.31,-.02,o*.034,sd,side(0,1.665,sd),.24);
      const p=(x,y,k=.05)=>[x,y,sd*(sZ(x,y)+k)]; towCable([p(-.3,1.42),p(-.8,1.37),p(-1.7,1.36),p(-2.6,1.37),p(-3.2,1.44)]); [-.75,-1.7,-2.6].forEach(x=>add(bx(.03,.06,.07),STEEL,0,0,o*.025,side(x,1.375,sd))); }
    else { const S=side(1.36,1.66,sd); add(bx(.86,.34,.15,.014),G,0,-.02,o*.1,S); add(bx(.88,.03,.165,.008),P1,0,.15,o*.1,S); fuse([-.28,.28].map(k=>at(bx(.03,.08,.014),k,.1,o*.178)),STEEL,S); fuse([-.1,0].map(k=>at(bx(.76,.012,.008),0,k,o*.175)),G,S);
      number('527',.31,-.02,o*.034,sd,side(0,1.665,sd),.24); const R=side(-1.9,1.4,sd); rod([-.6,0,o*.06],[.4,0,o*.06],.016,WOOD,R); add(bx(.26,.18,.012),STEEL,.5,.0,o*.06,R); [-.4,.2].forEach(x=>add(bx(.03,.05,.05),STEEL,x,0,o*.04,R)); }
    // rear corner: stowage locker
    { const S=side(-3.65,1.68,sd); add(bx(.44,.6,.13,.014),G,0,0,o*.06,S); add(bx(.46,.03,.145,.008),P1,0,.3,o*.06,S); fuse([-.14,.14].map(k=>at(bx(.03,.08,.014),k,.24,o*.13)),STEEL,S); fuse([-.12,.06].map(k=>at(bx(.36,.012,.008),0,k,o*.127)),G,S); }
  });
  // ---------- stern: crew door, stowage boxes either side, fuel cans, lamps ----------
  { const Rr=group(-3.94,1.6,0); Rr.rotation.z=-Math.atan(.09/.75);
    add(bx(.02,.78,.74),GAP,-.0,-.02,0,Rr); add(bx(.05,.75,.71,.012),G,-.02,-.02,0,Rr); [-.24,.24].forEach(y=>put(cy(.022,.022,.13,10),STEEL,-.04,y,.38,Rr)); add(bx(.03,.04,.18),STEEL,-.055,-.06,-.22,Rr); add(bx(.05,.07,.2,.01),P1,-.06,.22,0,Rr); add(bx(.01,.034,.14),GLASS,-.088,.22,0,Rr); fuse([-.25,.25].map(y=>at(bx(.02,.025,.56),-.05,y,0)),G,Rr);
    SIDES.forEach(sd=>{ const z=sd*.74; add(bx(.16,.5,.56,.018),G,-.08,.08,z,Rr); add(bx(.175,.03,.58,.01),P1,-.08,.33,z,Rr); fuse([-.17,.17].map(k=>at(bx(.014,.09,.03),-.166,.27,z+k)),STEEL,Rr); fuse([-.12,.08].map(y=>at(bx(.008,.012,.46),-.163,y,z)),P1,Rr);
      add(bx(.18,.02,.5),P1,-.08,-.4,z,Rr); [-.12,.12].forEach(k=>{ add(bx(.13,.11,.2,.02),P1,-.085,-.335,z+k,Rr); add(bx(.016,.115,.206),RUB,-.085,-.335,z+k,Rr); }); });
    bolts(row(-1,1,13,z=>[-.004,.4,z]),'x',STEEL,Rr); }
  SIDES.forEach(sd=>{ add(bx(.05,.26,.13,.01),P1,-3.965,1.5,sd*1.15); [0,1,2].forEach(i=>put(cy(.036,.036,.014,14),i===1?M2:TAIL,-3.995,1.58-i*.08,sd*1.15,undefined,0,0,HP)); hook(-3.7,.76,sd*.5,-1,P1); add(bx(.02,.36,.4),RUB,-3.86,1.02,sd*1.16); });
  add(bx(.24,.03,.7),STEEL,-3.94,1.13,0); [-.3,.3].forEach(z=>beam([-3.8,.98,z],[-4.03,1.12,z],.03,.03,STEEL)); put(cy(.05,.05,.16,14),STEEL,-3.8,.84,0,undefined,0,0,HP);
  // =====================================================================
  // TURRET: long welded wedge with a deep bustle, 105 mm gun with sleeve, evacuator and perforated brake
  // =====================================================================
  const T=group(-.85,2.05,0), RF=.76;
  put(cy(1.07,1.09,.07,44),G,0,.025,0,T); put(cy(1.04,1.04,.1,44),GAP,0,.04,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.075,.062,Math.sin(i*PI/14)*1.075]),'y',STEEL,T,.01);
  frustum(mir([[1.25,.4],[.6,1.04],[-1.2,1.1],[-1.8,.92]]),mir([[1.0,.36],[.45,.9],[-1.15,.96],[-1.74,.84]]),.075,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], A=[1.62,.34],B=[.6,1.32],C=[-1.02,1.3], a=[.98,.34],b=[.36,.94],c=[-1.02,.98],b1=[.38,.92];
    [[0,.49],[.505,1]].forEach(([s,t])=>wedge(f(L2(a,b,s)),f(L2(a,b,t)),f(L2(A,B,s)),f(L2(A,B,t)),.09,.3,.745,.75,.3,G,T));
    [[.02,.49],[.505,1]].forEach(([s,t])=>wedge(f(L2(b1,c,s)),f(L2(b1,c,t)),f(L2(B,C,s)),f(L2(B,C,t)),.1,.32,.72,.85,.5,G,T));
    smoke(-1.16,.5,sd*1.14,sd*1.2,4,1,P1,T);
    // bustle lockers
    add(bx(.52,.42,.2,.018),G,-1.56,.4,sd*1.06,T); add(bx(.535,.03,.215,.01),P1,-1.56,.62,sd*1.06,T); fuse([-.15,.15].map(k=>at(bx(.03,.08,.014),-1.56+k,.57,sd*1.166)),STEEL,T); fuse([.3,.44].map(y=>at(bx(.44,.012,.008),-1.56,y,sd*1.162)),P1,T);
    [.3,-1.0].forEach(x=>put(tor(.038,.012,6,14),STEEL,x,RF+.03,sd*.82,T)); warner(-1.02,RF,sd*.66,T);
    grab([-.1,RF,sd*.86],[.2,RF,sd*.86],[0,.045,0],STEEL,T); });
  // gun and mantlet
  const GN=group(1.0,.38,0,T);
  extrude([[-.1,-.26],[.42,-.26],[.78,-.15],[.78,.15],[.4,.31],[-.1,.31]],.52,G,0,GN,.018); add(bx(.1,.28,.32,.05),BAG,.81,0,0,GN); [0,1].forEach(i=>add(bx(.012,.29,.33),CANV2,.795+i*.035,0,0,GN)); bolts([-.17,.17].flatMap(z=>[-.09,.09].map(y=>[.785,y,z])),'x',STEEL,GN);
  gunTube(GN,.9,4.72,GS,.42,.86);
  { const tube=(a,b,r,m,s=24)=>put(cy(r,r,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP); tube(4.68,5.06,.088,STEEL); tube(4.68,4.72,.096,STEEL); tube(5.02,5.06,.093,STEEL); tube(5.05,5.064,.0525,GAP,20);
    fuse([0,1,2,3].flatMap(k=>Array.from({length:10},(_,i)=>{ const q=i/10*PI*2+(k%2)*.314; return at(cy(.017,.017,.012,10),4.77+k*.068,Math.cos(q)*.085,Math.sin(q)*.085,q,0,0); })),GAP,GN); }
  put(cy(.02,.02,.16,10),STEEL,.83,-.02,.2,GN,0,0,HP); put(cy(.03,.03,.1,12),P1,.76,-.02,.2,GN,0,0,HP);
  // roof: gunner's sight and hatch left, commander's cupola, panoramic sight and 12.7 mm gun right
  gunSight(.2,RF,-.46,G,T); hatch(-.45,RF,-.46,.25,G,T,PI); [-.5,.1,.7].forEach(a=>scope(-.45+Math.cos(a)*.35,RF,-.46+Math.sin(a)*.35,a,P1,T,.12));
  const CU=group(-.45,RF,.46,T);
  put(cy(.36,.4,.11,32),G,0,.055,0,CU); hatch(0,.11,0,.25,G,CU,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.34,.09,Math.sin(a)*.34,a,P1,CU,.12); }
  panorama(.2,RF,.4,T,.88);
  put(tor(.4,.017,6,32),STEEL,0,.11,0,CU,HP); put(cy(.03,.04,.26,12),STEEL,.28,.23,.3,CU); add(bx(.16,.04,.12,.01),P1,.28,.35,.3,CU); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,.28,.41,.3+k,CU));
  const HMG=group(.28,.44,.3,CU); HMG.rotation.z=.05; kord(HMG,P1,1);
  put(lathe([[.13,0],[.13,.04],[.09,.07],[0,.08]],20),P1,-1.02,RF,.0,T); windMast(-1.66,RF,0,T); whip(-1.64,RF-.01,-.7,2.0,T); whip(-1.64,RF-.01,.7,1.6,T);
  add(bx(.2,.1,.24,.012),P1,-1.0,RF+.045,-.32,T); cable([[-.75,RF+.01,-.14],[-.9,RF+.012,-.2],[-1.0,RF+.02,-.3]],.008,RUB,T,14);
  fuse([at(bx(.012,.01,1.7),-.86,RF+.002,0),at(bx(.6,.01,.012),-1.4,RF+.002,-.0),at(bx(.012,.01,1.3),.52,RF+.002,0)],P1,T);
  add(bx(.42,.02,1.2),P1,-1.36,RF+.006,0,T); cloth(.38,1.12,TEAM,-1.36,RF+.03,0,T,0,.003); [-.32,.32].forEach(z=>add(bx(.42,.008,.022),RUB,-1.36,RF+.043,z,T));
  // stowage basket round the bustle
  basket([[-1.76,.95],[-2.3,.88],[-2.3,-.88],[-1.76,-.95]],[.2,.33,.46,.6],.2,T); fuse(row(-.78,.78,8,z=>rodAt(V(-1.7,.2,z),V(-2.3,.2,z),.011,6)),P1,T);
  roll(-2.02,.33,-.42,.8,.12,BAG,T); add(bx(.36,.24,.42,.025),NET,-2.02,.33,.28,T); add(bx(.28,.3,.18,.02),P1,-2.02,.36,.66,T); roll(-2.04,.55,-.36,.66,.09,NET,T);
  projectCamo();
}});
