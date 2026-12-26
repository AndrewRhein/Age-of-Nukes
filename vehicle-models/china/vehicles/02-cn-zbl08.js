// ZBL-08
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-zbl08', nation:'China', name:'ZBL-08', role:'Light armoured vehicle — 8×8, 30 mm gun and guided missiles', build(K){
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
  // =====================================================================
  // ZBL-08 hull: 8.0 m long, 2.95 m wide. Sharp wedge bow, long glacis, straight sides leaning in to the roof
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
  hatch(.8,YR-.005,-.7,.25,G,undefined,PI); [-1.3,-.5,.3].forEach(a=>scope(.8+Math.cos(a)*.38,YR-.01,-.7+Math.sin(a)*.38,a,P1,undefined,.13));
  grille(1.52,YR,.52,.56,1.0,11,P1); grille(.92,YR,.58,.34,.86,7,P1); panel(1.86,YR,.52,.1,1.0,G); put(cy(.07,.075,.03,18),P1,.66,YR+.012,.2); put(cy(.06,.065,.03,18),P1,1.2,YR+.012,-.1);
  SIDES.forEach(sd=>{ // four troop hatches in the rear roof
    [-1.98,-2.92].forEach((x,i)=>{ const z=sd*.5; add(bx(.82,.03,.8,.01),P1,x,YR+.012,z); add(bx(.76,.03,.74,.012),G,x,YR+.036,z); fuse([-.22,.22].map(k=>at(bx(.03,.014,.66),x+k,YR+.055,z)),G); fuse([-.24,.24].map(k=>at(cy(.02,.02,.13,10),x+k,YR+.04,z+sd*.39,0,0,HP)),STEEL); grab([x-.07,YR+.05,z-sd*.24],[x+.07,YR+.05,z-sd*.24],[0,.03,0],STEEL); scope(x,YR,sd*1.0,sd*HP,P1,undefined,.13); });
    [1.78,-1.3,-3.7].forEach(x=>put(tor(.038,.012,6,14),STEEL,x,YR+.03,sd*1.04,undefined,0,HP)); });
  add(bx(.44,.008,.6),TEAM,-2.92,YR+.066,-.5); add(bx(.44,.008,.6),TEAM,-2.92,YR+.066,.5);
  whip(-3.62,YR,-.92,1.9); whip(-3.62,YR,.92,1.5); put(lathe([[.11,0],[.11,.04],[.08,.06],[0,.07]],20),P1,-3.6,YR,0); roll(-3.56,YR+.1,-.42,.7,.1,BAG); roll(-3.56,YR+.1,.42,.62,.095,NET);
  // ---------- sides ----------
  SIDES.forEach(sd=>{ const o=sd;
    // add-on armour plates with standing joints, bolted at the edges
    [[1.36,1.0],[.31,1.02],[-.76,1.04],[-1.83,1.02],[-2.88,1.0]].forEach(([x,l],i)=>{ const S=side(x,1.665,sd); add(bx(l+.03,.7,.012),GAP,0,0,o*.0,S); add(bx(l,.68,.034,.008),G,0,0,o*.013,S); bolts(row(-l/2+.07,l/2-.07,5,v=>[v,.3,o*.032]).concat(row(-l/2+.07,l/2-.07,5,v=>[v,-.29,o*.032])),'z',STEEL,S,.012);
      if(i>=2){ put(cy(.075,.085,.03,20),P1,0,-.04,o*.04,S,sd*HP); put(cy(.036,.036,.05,14),STEEL,0,-.04,o*.058,S,sd*HP); add(bx(.2,.075,.06,.01),P1,0,.13,o*.045,S); add(bx(.14,.034,.01),GLASS,0,.13,o*.078,S); } });
    [1.6,.55,-.5].forEach(x=>grab([-.12,0,0],[.12,0,0],[0,0,o*.05],STEEL,side(x,YR-.05,sd)));
    // team band low on the belt, unbroken
    { const m=beam([-3.92,1.235,sd*1.403],[2.5,1.235,sd*1.449],.075,.022,TEAM); }
    if(sd>0){ // exhaust: silencer in a slotted shield on the right, below the engine grilles
      const S=side(1.38,1.72,sd); put(cy(.09,.09,.8,20),SOOT,0,0,o*.13,S,0,0,HP); put(cy(.05,.05,.16,16),SOOT,-.46,0,o*.13,S,0,0,HP); put(cy(.038,.038,.012,16),GAP,-.542,0,o*.13,S,0,0,HP); add(bx(.86,.012,.24),P1,0,.115,o*.12,S); add(bx(.86,.012,.24),P1,0,-.115,o*.12,S); for(let k=0;k<9;k++) add(bx(.05,.22,.012),P1,-.4+k*.1,0,o*.24,S);
      number('236',.31,-.02,o*.034,sd,side(0,1.665,sd),.24);
      const p=(x,y,k=.05)=>[x,y,sd*(sZ(x,y)+k)]; towCable([p(-.3,1.42),p(-.8,1.37),p(-1.7,1.36),p(-2.6,1.37),p(-3.2,1.44)]); [-.75,-1.7,-2.6].forEach(x=>add(bx(.03,.06,.07),STEEL,0,0,o*.025,side(x,1.375,sd))); }
    else { const S=side(1.36,1.66,sd); add(bx(.86,.34,.15,.014),G,0,-.02,o*.1,S); add(bx(.88,.03,.165,.008),P1,0,.15,o*.1,S); fuse([-.28,.28].map(k=>at(bx(.03,.08,.014),k,.1,o*.178)),STEEL,S); fuse([-.1,0].map(k=>at(bx(.76,.012,.008),0,k,o*.175)),G,S);
      number('236',.31,-.02,o*.034,sd,side(0,1.665,sd),.24); const R=side(-1.9,1.4,sd); rod([-.6,0,o*.06],[.4,0,o*.06],.016,WOOD,R); add(bx(.26,.18,.012),STEEL,.5,.0,o*.06,R); [-.4,.2].forEach(x=>add(bx(.03,.05,.05),STEEL,x,0,o*.04,R)); }
    // rear corner: stowage locker
    { const S=side(-3.65,1.68,sd); add(bx(.44,.6,.13,.014),G,0,0,o*.06,S); add(bx(.46,.03,.145,.008),P1,0,.3,o*.06,S); fuse([-.14,.14].map(k=>at(bx(.03,.08,.014),k,.24,o*.13)),STEEL,S); fuse([-.12,.06].map(k=>at(bx(.36,.012,.008),0,k,o*.127)),G,S); }
  });
  // ---------- stern: ramp with a door in it, water propellers, lamps ----------
  { const Rr=group(-3.94,1.6,0); Rr.rotation.z=-Math.atan(.09/.75);
    add(bx(.014,.98,1.56),GAP,-.0,-.02,0,Rr); add(bx(.07,.95,1.53,.012),G,-.02,-.02,0,Rr); add(bx(.02,.76,.7),GAP,-.052,.0,0,Rr); add(bx(.04,.73,.67,.01),G,-.055,.0,0,Rr); [-.24,.24].forEach(y=>put(cy(.022,.022,.12,10),STEEL,-.07,y,.37,Rr)); add(bx(.03,.04,.16),STEEL,-.085,-.05,-.22,Rr); add(bx(.06,.07,.2,.01),P1,-.09,.24,0,Rr); add(bx(.01,.034,.14),GLASS,-.122,.24,0,Rr);
    fuse([-.58,.58].map(z=>at(bx(.03,.8,.06),-.06,-.02,z)),G,Rr); bolts(row(-.7,.7,9,z=>[-.058,.42,z]),'x',STEEL,Rr); [-.5,.5].forEach(z=>put(cy(.03,.03,.22,12),STEEL,-.03,-.5,z,Rr,HP)); }
  SIDES.forEach(sd=>{ const z=sd*.98; put(lathe([[.2,-.12],[.235,-.12],[.24,.0],[.225,.12],[.205,.12],[.2,-.12]],28),P1,-3.9,1.0,z,undefined,0,0,HP); put(cy(.05,.06,.3,14),STEEL,-3.84,1.0,z,undefined,0,0,HP); for(let k=0;k<4;k++){ const g=group(-3.92,1.0,z); g.rotation.x=k*HP+.3; put(bx(.012,.15,.1),STEEL,0,.115,0,g,0,.6); } fuse([0,1,2].map(k=>rodAt(V(-3.98,1.0,z),V(-3.98,1.0+Math.cos(k*2.094)*.22,z+Math.sin(k*2.094)*.22),.009,6)),STEEL); add(bx(.34,.14,.12),P1,-3.74,1.14,z);
    add(bx(.05,.26,.13,.01),P1,-3.965,1.5,sd*1.12); [0,1,2].forEach(i=>put(cy(.036,.036,.014,14),i===1?M2:TAIL,-3.995,1.58-i*.08,sd*1.12,undefined,0,0,HP)); hook(-3.7,.76,sd*.5,-1,P1); });
  // =====================================================================
  // TURRET: welded wedge box, 30 mm gun, guided missile on a rail either side
  // =====================================================================
  const T=group(-.45,2.05,0), RF=.6;
  put(cy(.95,.97,.06,40),G,0,.025,0,T); put(cy(.9,.9,.08,40),GAP,0,.04,0,T); bolts(Array.from({length:24},(_,i)=>[Math.cos(i*PI/12)*.93,.055,Math.sin(i*PI/12)*.93]),'y',STEEL,T,.01);
  frustum(mir([[1.06,.36],[.56,.9],[-.78,.94],[-1.1,.72]].reverse()),mir([[.66,.34],[.34,.68],[-.74,.74],[-.98,.6]].reverse()),.075,RF,G,T);
  SIDES.forEach(sd=>{ // applique plates on the cheeks and flanks
    const f=([x,z])=>[x,z*sd]; wedge(f([.5,.34]),f([.3,.6]),f([1.12,.38]),f([.63,.93]),.09,.14,.56,.95,.12,G,T); wedge(f([.3,.62]),f([-.68,.66]),f([.54,.95]),f([-.74,.99]),.09,.14,.55,.95,.18,G,T);
    smoke(.12,.3,sd*.95,sd*1.0,3,1,P1,T); [.2,-.7].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,RF+.03,sd*.6,T)); warner(-.88,RF-.02,sd*.55,T);
    // missile on its launch rail
    const z=sd*1.13; beam([-.32,.5,sd*.72],[-.32,.56,z],.07,.08,P1,T); add(bx(.16,.12,.1,.012),P1,-.32,.55,z,T); add(bx(.98,.035,.05,.006),STEEL,-.22,.62,z,T); put(lathe([[0,-.42],[.05,-.42],[.06,-.4],[.06,.22],[.055,.3],[.03,.4],[.008,.46],[0,.47]],18),P1,-.2,.7,z,T,0,0,-HP); for(let k=0;k<4;k++){ const g=group(-.48,.7,z,T); g.rotation.x=k*HP+PI/4; put(bx(.2,.13,.008),P1,-.02,.115,0,g,0,0,.0); } [.0,.24].forEach(k=>put(cy(.0615,.0615,.02,18),DARK,-.2+k,.7,z,T,0,0,HP)); });
  const GN=group(.72,.33,0,T);
  extrude([[-.1,-.2],[.26,-.2],[.42,-.1],[.42,.1],[.22,.23],[-.1,.23]],.44,G,0,GN,.016); add(bx(.08,.22,.24,.03),BAG,.44,0,0,GN); bolts([-.15,.15].flatMap(z=>[-.06,.06].map(y=>[.425,y,z])),'x',STEEL,GN,.011);
  { const tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
    tube(.44,.92,.066,.056,P1); tube(.9,.97,.06,.06,STEEL); tube(.97,2.75,.034,.024,STEEL,0,0,16); tube(2.75,3.0,.04,.04,STEEL,0,0,16); fuse([0,1,2].map(i=>at(bx(.02,.06,.084),2.8+i*.06,0,0)),GAP,GN); [1.4,2.1].forEach(x=>tube(x-.02,x+.02,.038,.038,STEEL)); fuse([rodAt(V(.92,.052,0),V(2.1,.04,0),.007,6),rodAt(V(.92,-.05,.02),V(2.1,-.04,0),.007,6)],STEEL,GN);
    tube(.38,.72,.026,.026,STEEL,-.04,.16,12); tube(.72,1.0,.013,.012,STEEL,-.04,.16,10); tube(.98,1.06,.019,.019,STEEL,-.04,.16,12); }
  gunSight(.2,RF,-.36,G,T); panorama(-.05,RF,.4,T,.72);
  hatch(-.46,RF,-.34,.23,G,T,PI); hatch(-.5,RF,.34,.23,G,T,PI); [-.6,.2,1].forEach(a=>scope(-.46+Math.cos(a)*.34,RF-.005,-.34+Math.sin(a)*.34,a,P1,T,.11)); [-1,-.1,.8].forEach(a=>scope(-.5+Math.cos(a)*.34,RF-.005,.34+Math.sin(a)*.34,a,P1,T,.11)); windMast(-.86,RF,0,T); add(bx(.014,.01,1.3),P1,.12,RF+.002,0,T);
  // roof fittings: ventilator, access covers, sight wiring, grab rails
  put(lathe([[.1,0],[.1,.035],[.07,.055],[0,.06]],20),P1,-.12,RF,0,T); add(bx(.2,.05,.12,.01),P1,.22,RF+.02,.1,T); cable([[.0,RF+.01,.02],[-.2,RF+.012,.12],[-.4,RF+.012,.02],[-.8,RF+.012,.0]],.008,RUB,T,16);
  SIDES.forEach(sd=>{ grab([-.35,RF,sd*.68],[-.1,RF,sd*.68],[0,.045,0],STEEL,T); bolts(row(-.65,.2,6,x=>[x,RF+.003,sd*.7]),'y',STEEL,T,.01); });
  // rear stowage rack
  basket([[-1.0,.66],[-1.42,.6],[-1.42,-.6],[-1.0,-.66]],[.2,.32,.46],.2,T); fuse(row(-.55,.55,6,z=>rodAt(V(-.98,.2,z),V(-1.42,.2,z),.011,6)),P1,T); roll(-1.2,.31,-.18,.7,.11,BAG,T); add(bx(.3,.2,.34,.02),NET,-1.2,.31,.38,T);
  projectCamo();
}});
