// Type 87 reconnaissance vehicle (JGSDF): 6.0 m six-wheeled armoured car, wedge bow with the driver's armoured window, two-man turret, 25 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type87-rcv', nation:'Japan', name:'Type 87 RCV', role:'Reconnaissance vehicle — 6×6 armoured car, 25 mm gun', build(K){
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

  // round crew hatch with hinge, handle, locking bolts
  function hatch(x,y,z,r,mat,par,hinge=PI){
    put(cy(r+.045,r+.06,.05,28),mat,x,y+.02,z,par); put(lathe([[r,0],[r,.03],[r-.03,.05],[0,.062]],28),mat,x,y+.04,z,par);
    const hx=Math.cos(hinge), hz=Math.sin(hinge); put(bx(.1,.05,.18,.012),mat,x+hx*(r+.03),y+.06,z+hz*(r+.03),par,0,-hinge,0); put(cy(.016,.016,.2,8),STEEL,x+hx*(r+.07),y+.075,z+hz*(r+.07),par,HP,0,-hinge);
    grab([x-.06,y+.095,z-.07],[x-.06,y+.095,z+.07],[0,.03,0],STEEL,par);
    bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*(r+.03),y+.047,z+Math.sin(i*PI/5)*(r+.03)]),'y',STEEL,par,.01);
  }
  // vision block: hooded housing with a dark prism facing direction a
  function scope(x,y,z,a,mat,par,w=.15){ const g=group(x,y,z,par); g.rotation.y=-a; add(bx(.1,.07,w,.012),mat,0,.035,0,g); add(bx(.012,.036,w*.8),GLASS,.052,.037,0,g); add(bx(.13,.01,w+.02),mat,.012,.075,0,g); }
  // 12.7 mm M2 Browning: receiver, perforated barrel support, plain heavy barrel, spade grips, ammunition box. origin at the trunnion, muzzle +x
  function m2(par,mat,ammoSide=1){
    add(bx(.5,.13,.085,.01),STEEL,-.04,0,0,par); add(bx(.34,.02,.095),STEEL,-.08,.072,0,par); put(cy(.036,.036,.24,14),STEEL,.33,.012,0,par,0,0,HP);
    fuse([0,1,2,3].flatMap(i=>[at(bx(.026,.024,.076),.25+i*.052,.012,0),at(bx(.026,.076,.024),.25+i*.052,.012,0)]),GAP,par);
    put(cy(.0165,.0195,.82,12),STEEL,.85,.012,0,par,0,0,-HP); put(cy(.021,.021,.05,12),STEEL,1.25,.012,0,par,0,0,HP); add(bx(.01,.04,.01),STEEL,1.2,.045,0,par); add(bx(.02,.05,.05),STEEL,-.16,.1,0,par);
    add(bx(.3,.2,.15,.012),mat,.02,-.05,ammoSide*.18,par); add(bx(.31,.014,.16),mat,.02,.055,ammoSide*.18,par); add(bx(.09,.03,.1),STEEL,.05,.04,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.13,8),-.37,-.0,.045),at(cy(.013,.013,.13,8),-.37,-.0,-.045),at(bx(.09,.02,.12),-.33,.05,0),at(bx(.09,.02,.12),-.33,-.05,0)],STEEL,par);
  }
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function wedge(i0,i1,o0,o1,yb,ym,yt,kb,kt,mat,par){
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], mid=[i0,o0,o1,i1];
    block([i0,mix(i0,o0,kb),mix(i1,o1,kb),i1],mid,yb,ym,mat,par); block(mid,[i0,mix(i0,o0,kt),mix(i1,o1,kt),i1],ym,yt,mat,par);
    // cover bolts on the sloped upper plate and a lifting ring
    const pt=(u,v)=>{ const m=mix(o0,o1,u), t=mix(mix(i0,o0,kt),mix(i1,o1,kt),u); return [m[0]+(t[0]-m[0])*v, ym+(yt-ym)*v+.004, m[1]+(t[1]-m[1])*v]; };
    bolts([[.1,.1],[.5,.1],[.9,.1],[.1,.9],[.9,.9]].map(([u,v])=>pt(u,v)),'y',STEEL,par,.012);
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
  // ---------- armour tile laid on any sloped facet. q = 4 corners (low-left, low-right, high-right, high-left), u/v = share of the facet covered ----------
  const G=JG.G, GS=JG.GS, P1=JG.GREEN, PB=JG.BROWN, W=JG.GREEN, BAG=paint(0x565640,{roughness:.95}), NET=paint(0x434a33,{roughness:.98}), AMB=M(0x7a4d1c,{roughness:.4});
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
  function lampBox(x,y,z){ // twin headlamps in an open steel box guard
    add(bx(.14,.035,.4,.008),P1,x-.02,y-.085,z); [-.09,.09].forEach(k=>{ put(lathe([[0,-.07],[.045,-.065],[.07,-.02],[.074,.03],[.068,.034]],18),P1,x,y,z+k,undefined,0,0,-HP); put(cy(.066,.066,.012,18),k<0?LAMP:DARK,x+.027,y,z+k,undefined,0,0,HP); });
    const L=[]; [-.2,0,.2].forEach(k=>{ L.push(rodAt(V(x+.08,y-.1,z+k),V(x+.08,y+.09,z+k),.008,6),rodAt(V(x+.08,y+.09,z+k),V(x-.09,y+.09,z+k),.008,6),rodAt(V(x-.09,y+.09,z+k),V(x-.09,y-.1,z+k),.008,6)); }); [[.08,.09],[-.09,.09],[.08,0]].forEach(([a,b])=>L.push(rodAt(V(x+a,y+b,z-.2),V(x+a,y+b,z+.2),.008,6))); fuse(L,STEEL); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }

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
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm,ctis:c.ctis};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; wheelParts(W,o); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});

  function wheelParts(W,o){ const p=(a,m)=>add(a,m,0,0,0,o); p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); if(W.ctis){ p(W.hose,RUB); p(W.valve,STEEL); } }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  function tools2(g,x,y,z){ rod([x-.3,y+.03,z-.2],[x+.3,y+.03,z-.2],.016,WOOD,g); add(bx(.05,.03,.17),STEEL,x+.26,y+.035,z-.2,g); rod([x-.32,y+.028,z],[x+.32,y+.028,z],.013,STEEL,g); [-.2,.12].forEach(k=>add(bx(.03,.035,.3),STEEL,x+k,y+.02,z-.1,g)); }
  // =====================================================================
  // HULL: 6.0 m, 2.48 m wide, three even axles. Wedge bow, upright belt over the wheels, long sides leaning in to the roof
  // =====================================================================
  const YR=1.76, YC=1.42, YB=1.16, ZS=1.215, ZR=1.0, NX=2.92, NY=1.2, XR=2.06, SL=(YR-NY)/(NX-XR), GA=Math.atan(SL), RR=-2.9, AX=[1.86,.22,-1.42], glY=x=>NY+(NX-x)*SL, gx=y=>NX-(y-NY)/SL;
  solid([[RR+.05,YB-.03,ZS],[2.5,YB-.03,ZS],[2.72,YB-.02,ZS-.14]],[[RR,NY,ZS],[2.42,NY,ZS],[NX,NY,ZS-.16]],G);
  solid([[RR,NY,ZS],[2.42,NY,ZS],[NX,NY,ZS-.16]],[[RR+.02,YC,ZS-.01],[2.2,YC,ZS-.01],[gx(YC),YC,ZS-.13]],G);
  solid([[RR+.02,YC,ZS-.01],[2.2,YC,ZS-.01],[gx(YC),YC,ZS-.13]],[[RR+.16,YR,ZR],[XR-.1,YR,ZR],[XR,YR,ZR-.1]],G);
  solid([[RR+.5,.5,.64],[2.1,.5,.64]],[[RR+.06,YB-.01,.8],[2.76,YB-.01,.8]],G);                       // boat-shaped tub between the wheels
  const cA=Math.atan((ZS-.01-ZR)/(YR-YC)), sZ=y=>y<YC?ZS-.01*Math.max(0,(y-NY)/(YC-NY)):ZS-.01-(y-YC)*(ZS-.01-ZR)/(YR-YC);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); if(y>YC) g.rotation.x=-sd*cA; return g; };
  // side walls down between the wheels, rubber lips over the openings
  [[-2.12,-2.78,.8],[-.36,-.84,.78],[1.28,.8,.78],[2.62,2.52,.98]].forEach(([b,a,y],i)=>SIDES.forEach(sd=>{ const w=(b-a)/2, c=(a+b)/2; extrude([[c-w-.14*(i<3&&i>0?1:0),YB],[c-w+(i?0:.1),y],[c+w,y],[c+w+(i<3?.14:.05),YB]].reverse(),.05,G,sd*(ZS-.03),undefined,.006); }));
  SIDES.forEach(sd=>{ AX.forEach(x=>cable(row(.17,.83,11,t=>[x+Math.cos(PI*t)*.67,Math.min(YB-.012,.56+Math.sin(PI*t)*.66),sd*(ZS-.004)]),.014,RUB,undefined,18));
    beam([RR+.02,YC,sd*(ZS-.01)],[2.2,YC,sd*(ZS-.01)],.014,.014,P1); beam([RR+.16,YR,sd*ZR],[XR-.1,YR,sd*ZR],.014,.014,P1); beam([XR,YR,sd*(ZR-.1)],[gx(YC),YC,sd*(ZS-.13)],.014,.014,P1); beam([gx(YC),YC,sd*(ZS-.13)],[NX,NY,sd*(ZS-.16)],.014,.014,P1); beam([XR-.1,YR,sd*ZR],[2.2,YC,sd*(ZS-.01)],.014,.014,P1); });
  add(bx(.02,.02,2.1),P1,NX,NY,0); add(bx(.014,.012,1.8),P1,XR,YR,0);
  // ---------- wheels, axles, springs ----------
  const WH=makeWheel({r:.56,w:.33,rim:.28,lugs:22,studs:10,skew:.4,face:.07,wm:W});
  AX.forEach((x,i)=>SIDES.forEach(sd=>{ placeWheel(WH,x,sd*1.065,sd,undefined,0,(i+(sd>0?1:0))*HP); put(cy(.12,.14,.16,18),W,x,.56,sd*.86,undefined,HP); put(cy(.055,.055,.4,14),STEEL,x,.56,sd*.7,undefined,HP);
    beam([x,.46,sd*.86],[x-.02,.58,sd*.6],.07,.12,W); rod([x-.17,.54,sd*.84],[x-.17,1.14,sd*.82],.036,STEEL,undefined,14); rod([x-.17,.54,sd*.84],[x-.17,.84,sd*.83],.05,W,undefined,14); beam([x+.16,.62,sd*.84],[x+.5,.94,sd*.8],.05,.07,W); }));
  add(bx(4.0,.09,.28,.02),DARK,.1,.47,0); AX.forEach(x=>add(bx(.38,.14,.4,.03),W,x,.5,0));
  // ---------- bow: lower plate, tow eyes, folded vane and lamps ----------
  { const a=Math.atan2(YB-.5,2.76-2.1), F=group(2.44,.83,0); F.rotation.z=a; add(bx(.66,.03,1.3,.008),G,.02,-.02,0,F); bolts(row(-.56,.56,7,z=>[.29,-.04,z]).concat(row(-.56,.56,7,z=>[-.25,-.04,z])),'y',STEEL,F); }
  SIDES.forEach(sd=>{ hook(2.68,.96,sd*.46,1,P1); }); put(cy(.045,.045,.12,14),STEEL,2.72,.96,0,undefined,0,0,HP); add(bx(.1,.16,.22,.02),P1,2.62,.96,0);
  const GF=front((NX+XR)/2,(NY+YR)/2,GA), HL=Math.hypot(NX-XR,YR-NY)/2;                              // glacis frame: +x runs down the plate
  panel(.2,0,0,.5,1.5,G,GF); fuse([-.55,0,.55].map(z=>at(cy(.02,.02,.14,10),-.06,.02,z,HP)),STEEL,GF); [-.3,.3].forEach(z=>grab([.38,.02,z-.07],[.38,.02,z+.07],[0,.035,0],STEEL,GF)); put(bx(.02,.06,1.9,.005),P1,.485,.025,0,GF,0,0,.2); bolts(row(-.9,.9,11,z=>[-HL+.05,.003,z]),'y',STEEL,GF,.01);
  tools2(GF,.2,.022,.5);
  // armoured windows either side: driver on the right, radio operator on the left. Thick frame, glass block, raised flap on two stays
  [[.52,.62],[-.52,.5]].forEach(([z,w],i)=>{ add(bx(.36,.07,w,.014),G,-.27,.03,z,GF); add(bx(.25,.012,w-.12),GAP,-.26,.068,z,GF); add(bx(.21,.014,w-.17),GLASS,-.26,.071,z,GF); bolts([-.41,-.12].flatMap(x=>row(z-w/2+.05,z+w/2-.05,4,k=>[x,.068,k])),'y',STEEL,GF,.01);
    const FL=group(-.44,.08,z,GF); FL.rotation.z=i?.55:.9; add(bx(.32,.026,w-.04,.006),G,.16,0,0,FL); fuse([-.36,.36].map(k=>at(cy(.02,.02,.1,10),0,0,k*w,HP)),STEEL,FL); fuse([at(bx(.03,.02,w*.7),.2,.02,0),at(bx(.22,.02,.03),.15,.02,w*.3),at(bx(.22,.02,.03),.15,.02,-w*.3)],P1,FL);
    const e=[-.44+Math.cos(i?.55:.9)*.26,.08+Math.sin(i?.55:.9)*.26]; [-1,1].forEach(k=>rod([e[0],e[1],z+k*w*.42],[-.16,.06,z+k*w*.42],.009,STEEL,GF,6)); });
  SIDES.forEach(sd=>{ add(bx(.18,.09,.36,.012),P1,2.54,glY(2.54)+.03,sd*.86); lampBox(2.54,glY(2.54)+.16,sd*.86); add(bx(.08,.055,.07,.01),P1,2.36,glY(2.36)-.06,sd*1.1); add(bx(.012,.036,.05),AMB,2.402,glY(2.36)-.055,sd*1.1);
    cable([[2.05,YR-.12,sd*1.03],[2.12,YR+.04,sd*1.14],[2.12,YR+.12,sd*1.18]],.012,STEEL,undefined,12); add(bx(.035,.2,.13,.01),P1,2.12,YR+.2,sd*1.18); add(bx(.006,.17,.105),GLASS,2.1,YR+.2,sd*1.18);
    [1.86,RR+.26].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,YR+.028,sd*.92,undefined,0,HP)); grab([2.44,YC-.1,sd*1.12],[2.6,YC-.14,sd*1.08],[0,0,sd*.05],STEEL); });
  // ---------- roof: two front hatches, engine louvres right rear, observer's hatch left rear ----------
  [[1.62,.5],[1.62,-.5]].forEach(([x,z])=>{ hatch(x,YR-.005,z,.26,G,undefined,PI*(z>0?.65:1.35)); [-.55,0,.55].forEach(a=>scope(x+Math.cos(a)*.38,YR-.01,z+Math.sin(a)*.38,a,P1,undefined,.14)); });
  hatch(-1.55,YR-.005,-.55,.27,G,undefined,PI); [2.4,3.1,3.9].forEach(a=>scope(-1.55+Math.cos(a)*.4,YR-.01,-.55+Math.sin(a)*.4,a,P1,undefined,.15));
  grille(-1.3,YR,.5,.58,.84,11,G); grille(-2.0,YR,.5,.62,.84,11,G); panel(-2.18,YR,-.5,.7,.82,G); [-.72,-.28].forEach(z=>grab([-2.42,YR+.02,z-.07],[-2.42,YR+.02,z+.07],[0,.03,0],STEEL));
  add(bx(.44,.012,.6),TEAM,-2.16,YR+.024,-.5); bolts([-.18,.18].flatMap(a=>[-.25,.25].map(b=>[-2.16+a,YR+.031,-.5+b])),'y',STEEL,undefined,.01); panel(-2.52,YR,.5,.22,.84,G);
  put(cy(.065,.07,.03,18),P1,-1.7,YR+.012,.0); put(cy(.055,.06,.03,18),P1,-2.0,YR+.012,0); put(lathe([[.1,0],[.1,.035],[.07,.055],[0,.06]],20),P1,1.86,YR,0); bolts(row(-.84,.84,11,z=>[RR+.2,YR+.003,z]),'y',STEEL,undefined,.01);
  whip(RR+.3,YR,-.86,1.9); whip(RR+.3,YR,.86,1.5);
  // ---------- sides ----------
  SIDES.forEach(sd=>{ const o=sd, P=(x,y,k=.03)=>[x,y,sd*(sZ(y)+k)];
    add(bx(5.28,.07,.02),TEAM,-.23,1.21,sd*(ZS+.004)); fuse([at(bx(5.0,.012,.012),-.3,1.262,sd*(ZS-.002))],P1);
    bolts(row(-2.7,2.0,24,x=>[x,1.395,sd*(ZS-.007)]),'z',STEEL,undefined,.01); bolts(row(-2.6,1.85,22,x=>P(x,YR-.035,.001)),'z',STEEL,undefined,.01);
    fuse([1.35,-.72,-2.3].map(x=>at(bx(.012,.36,.008),x,(YR+YC)/2,sd*((sZ(YR)+sZ(YC))/2+.002),-sd*cA)),P1);
    [2.0-.12,-2.55].forEach(x=>grab([-.12,.0,0],[.12,.0,0],[0,0,o*.05],STEEL,side(x,YR-.08,sd)));
    // vision block with its firing port aft
    { const S=side(-1.55,1.6,sd); add(bx(.24,.09,.06,.01),P1,0,.07,o*.02,S); add(bx(.17,.04,.01),GLASS,0,.07,o*.052,S); put(cy(.07,.08,.03,20),P1,0,-.06,o*.012,S,o*HP); put(cy(.034,.034,.05,14),STEEL,0,-.06,o*.03,S,o*HP); }
    if(sd<0){ // crew door on the left between the second and third axles, tools ahead of it
      const S=side(-.62,1.585,sd); add(bx(.66,.33,.012),GAP,0,0,o*.002,S); add(bx(.63,.31,.035,.008),G,0,0,o*.014,S); [-.1,.1].forEach(y=>put(cy(.02,.02,.1,10),STEEL,.325,y,o*.03,S)); fuse([at(cy(.024,.024,.05,12),-.2,0,o*.045,HP),at(bx(.14,.022,.016),-.15,0,o*.065)],STEEL,S); fuse([at(bx(.5,.02,.012),0,.11,o*.034),at(bx(.5,.02,.012),0,-.11,o*.034)],G,S); add(bx(.16,.07,.05,.01),P1,.1,.04,o*.04,S); add(bx(.11,.03,.01),GLASS,.1,.04,o*.067,S);
      add(bx(.3,.03,.12,.006),DARK,-.6,.8,sd*1.15); fuse(row(-.1,.1,4,k=>at(bx(.02,.012,.1),-.6+k,.82,sd*1.15)),STEEL);
      const R=side(.72,1.59,sd); rod([-.52,.07,o*.04],[.42,.07,o*.04],.016,WOOD,R); add(bx(.24,.17,.012),STEEL,.5,.07,o*.04,R); rod([-.5,-.06,o*.04],[.5,-.06,o*.04],.013,STEEL,R); [-.3,.25].forEach(x=>add(bx(.03,.22,.05),STEEL,x,.0,o*.02,R));
      const L=side(-2.35,1.59,sd); add(bx(.62,.28,.14,.014),G,0,0,o*.06,L); add(bx(.64,.025,.155,.007),P1,0,.14,o*.06,L); fuse([-.2,.2].map(k=>at(bx(.03,.08,.014),k,.09,o*.134)),STEEL,L); fuse([-.07,.03].map(y=>at(bx(.54,.012,.008),0,y,o*.131)),G,L); }
    else { // silencer in a slotted guard, tow cable, stowage bins
      const S=side(-2.2,1.58,sd); put(cy(.09,.09,.86,20),SOOT,0,0,o*.12,S,0,0,HP); put(cy(.045,.045,.16,16),SOOT,-.5,0,o*.12,S,0,0,HP); put(cy(.034,.034,.012,16),GAP,-.582,0,o*.12,S,0,0,HP); [-.115,.115].forEach(y=>add(bx(.92,.012,.23),P1,0,y,o*.115,S)); for(let k=0;k<10;k++) add(bx(.045,.22,.012),P1,-.42+k*.094,0,o*.228,S);
      towCable([P(1.75,1.62),P(1.4,1.52),P(.8,1.49),P(.2,1.5),P(-.16,1.62)]); [1.5,.8,.1].forEach((x,i)=>add(bx(.03,.06,.06),STEEL,0,0,.02,side(x,1.505,sd)));
      const L=side(-.72,1.59,sd); add(bx(.74,.28,.14,.014),G,0,0,o*.06,L); add(bx(.76,.025,.155,.007),P1,0,.14,o*.06,L); fuse([-.24,.24].map(k=>at(bx(.03,.08,.014),k,.09,o*.134)),STEEL,L); fuse([-.07,.03].map(y=>at(bx(.66,.012,.008),0,y,o*.131)),G,L); }
    number('254',1.05,1.325,sd*(ZS+.0),sd,undefined,.13);
    [2.15,-2.72].forEach(x=>add(bx(.07,.035,.012),x>0?AMB:TAIL,x,1.325,sd*(ZS-.002))); put(bx(.018,.42,.32),RUB,-2.2,.86,sd*1.06,undefined,0,0,-.06); });
  // ---------- stern: door on the left, radiator louvre on the right, lamps, cans ----------
  { const Rr=group(RR+.02,YC-.02,0), x=0; add(bx(.012,.5,.78),GAP,-.012,.0,-.48,Rr); add(bx(.05,.47,.75,.01),G,-.025,0,-.48,Rr); [-.15,.15].forEach(y=>put(cy(.021,.021,.11,10),STEEL,-.05,y,-.09,Rr)); add(bx(.03,.035,.17),STEEL,-.06,-.03,-.7,Rr); add(bx(.05,.07,.2,.01),P1,-.06,.13,-.48,Rr); add(bx(.01,.034,.14),GLASS,-.088,.13,-.48,Rr); fuse([-.19,.19].map(y=>at(bx(.02,.025,.62),-.052,y,-.48)),G,Rr);
    add(bx(.03,.44,.72,.01),P1,-.015,0,.48,Rr); add(bx(.012,.36,.64),GAP,-.03,0,.48,Rr); for(let i=0;i<8;i++) put(bx(.04,.012,.64),P1,-.035,-.155+i*.045,.48,Rr,0,0,-.5);
    SIDES.forEach(sd=>{ const z=sd*1.08; add(bx(.05,.25,.13,.01),P1,-.01,.02,z,Rr); [0,1,2].forEach(i=>put(cy(.034,.034,.014,14),i===1?AMB:TAIL,-.038,.1-i*.078,z,Rr,0,0,HP)); hook(RR+.24,.8,sd*.44,-1,P1);
      add(bx(.2,.025,.4),P1,RR-.03,1.075,sd*.62); [-.1,.1].forEach(k=>{ add(bx(.15,.3,.17,.025),k*sd>0?BAG:P1,RR-.035,1.0+.0,sd*.62+k); add(bx(.158,.02,.18),RUB,RR-.035,1.02,sd*.62+k); }); beam([RR+.14,.88,sd*.62],[RR-.1,.86,sd*.62],.03,.36,P1); });
    put(cy(.05,.05,.16,14),STEEL,RR+.2,.78,0,undefined,0,0,HP); add(bx(.05,.16,.2,.01),P1,RR+.27,.78,0); bolts(row(-.9,.9,11,z=>[RR+.09,1.62,z]),'x',STEEL); }
  // =====================================================================
  // TURRET: two-man welded box, flat faces leaning in, 25 mm gun in a tall mantlet, sight box on the right
  // =====================================================================
  const T=group(.12,1.76,0), RF=.68;
  put(cy(.88,.9,.06,40),P1,0,.025,0,T); put(cy(.84,.84,.09,40),GAP,0,.04,0,T); bolts(Array.from({length:24},(_,i)=>[Math.cos(i*PI/12)*.885,.058,Math.sin(i*PI/12)*.885]),'y',STEEL,T,.01);
  block(mir([[.98,.34],[.5,.88],[-.72,.92],[-1.08,.64]]),mir([[.62,.32],[.3,.66],[-.66,.7],[-.96,.52]]),.08,RF,G,T);
  // weld lines down the corners, roof plate joint
  SIDES.forEach(sd=>[[[.98,.34],[.62,.32]],[[.5,.88],[.3,.66]],[[-.72,.92],[-.66,.7]],[[-1.08,.64],[-.96,.52]]].forEach(([a,b])=>rod([a[0],.08,sd*a[1]],[b[0],RF,sd*b[1]],.009,P1,T,6)));
  SIDES.forEach(sd=>{ const LA=Math.atan(.22/.6), FS=(x,y)=>{ const g=group(x,y,sd*(.9-(y-.08)*.367),T); g.rotation.x=-sd*LA; g.rotation.y=0; return g; };
    // flank: bolted cover, smoke dischargers ahead, stowage box aft
    { const S=FS(-.14,.36); add(bx(.56,.38,.03,.008),G,0,0,sd*.012,S); bolts([-.23,0,.23].flatMap(x=>[-.15,.15].map(y=>[x,y,sd*.03])),'z',STEEL,S,.012); number('7',0,0,sd*.03,sd,S,.18); }
    { const S=FS(-.58,.36); add(bx(.32,.32,.13,.014),sd>0?P1:G,0,0,sd*.05,S); add(bx(.34,.024,.145,.006),P1,0,.16,sd*.05,S); fuse([-.09,.09].map(k=>at(bx(.026,.07,.014),k,.11,sd*.12)),STEEL,S); }
    smoke(.5,.34,sd*.8,sd*.72,3,1,P1,T); [.2,-.62].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,RF+.03,sd*.56,T)); grab([-.34,RF,sd*.62],[-.1,RF,sd*.62],[0,.045,0],STEEL,T); warner(-.86,RF-.02,sd*.42,T); bolts(row(-.6,.2,6,x=>[x,RF+.003,sd*.62]),'y',STEEL,T,.01); });
  const GN=group(.74,.33,0,T);
  extrude([[-.12,-.2],[.2,-.2],[.33,-.1],[.33,.12],[.16,.25],[-.12,.25]],.42,G,0,GN,.016); add(bx(.06,.2,.22,.03),BAG,.345,0,0,GN); bolts([-.15,.15].flatMap(z=>[-.06,.07].map(y=>[.335,y,z])),'x',STEEL,GN,.011); add(bx(.26,.02,.46,.004),P1,.0,.256,0,GN);
  { const tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
    tube(.35,.72,.062,.054,P1); tube(.7,.76,.058,.058,STEEL); tube(.76,1.95,.031,.022,STEEL,0,0,16); [1.1,1.6].forEach(x=>tube(x-.02,x+.02,.036,.036,STEEL)); tube(1.91,1.95,.032,.032,STEEL,0,0,16); tube(1.95,2.17,.036,.036,STEEL,0,0,16); tube(2.165,2.174,.0125,.0125,GAP,0,0,12); fuse([0,1,2].flatMap(i=>[at(bx(.026,.05,.076),1.99+i*.058,0,0),at(bx(.026,.076,.03),1.99+i*.058,0,0)]),GAP,GN); fuse([rodAt(V(.74,.048,0),V(1.6,.036,0),.007,6),rodAt(V(.74,-.046,0),V(1.6,-.036,0),.007,6)],STEEL,GN);
    tube(.3,.6,.024,.024,STEEL,-.03,-.145,12); tube(.6,.84,.012,.011,STEEL,-.03,-.145,10); tube(.82,.9,.018,.018,STEEL,-.03,-.145,12); }
  // roof: gunner's armoured sight box right front, both hatches, searchlight, wind of cable
  gunSight(.24,RF-.02,.36,G,T); add(bx(.24,.15,.3,.014),P1,.38,RF+.07,-.3,T); add(bx(.012,.08,.2),GLASS,.503,RF+.085,-.3,T); add(bx(.28,.012,.32),P1,.4,RF+.15,-.3,T);
  const CU=group(-.36,RF,.33,T); put(cy(.31,.34,.08,32),G,0,.04,0,CU); hatch(0,.075,0,.22,G,CU,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.295,.065,Math.sin(a)*.295,a,P1,CU,.11); }
  hatch(-.32,RF,-.33,.23,G,T,PI); [-.6,.1,.8].forEach(a=>scope(-.32+Math.cos(a)*.33,RF-.005,-.33+Math.sin(a)*.33,a,P1,T,.11));
  { const x=.0,z=.0; put(cy(.022,.03,.08,12),STEEL,x,RF+.03,z,T); put(lathe([[0,-.09],[.06,-.085],[.095,-.03],[.1,.04],[.092,.046]],20),P1,x,RF+.165,z,T,0,0,-HP); put(cy(.09,.09,.012,20),DARK,x+.037,RF+.165,z,T,0,0,HP); add(bx(.03,.05,.23),STEEL,x,RF+.085,z,T); [-.11,.11].forEach(k=>add(bx(.03,.12,.012),STEEL,x,RF+.13,z+k,T)); }
  put(lathe([[.09,0],[.09,.03],[.06,.05],[0,.055]],20),P1,-.74,RF,0,T); add(bx(.26,.01,.5),TEAM,-.78,RF+.006,-.22,T); whip(-.86,RF-.01,.2,1.3,T); cable([[.0,RF+.01,.06],[-.12,RF+.012,.02],[-.4,RF+.012,-.02],[-.66,RF+.012,.0]],.008,RUB,T,16);
  // rack behind the bustle
  basket([[-1.0,.56],[-1.36,.52],[-1.36,-.52],[-1.0,-.56]],[.18,.31,.45],.2,T); fuse(row(-.45,.45,6,z=>rodAt(V(-.98,.18,z),V(-1.36,.18,z),.011,6)),P1,T); roll(-1.17,.3,-.16,.62,.1,BAG,T); add(bx(.27,.2,.3,.02),NET,-1.17,.3,.33,T);
  // ---------- small fittings: brake hoses, belly plates, climbing irons, cover bolts, wiring, tie-down eyes, sight wipers ----------
  AX.forEach(x=>SIDES.forEach(sd=>{ cable([[x-.1,1.12,sd*.72],[x-.24,.96,sd*.8],[x-.16,.72,sd*.86],[x-.04,.62,sd*.88]],.01,RUB,undefined,14); put(cy(.2,.2,.045,22),DARK,x,.56,sd*.84,undefined,HP); }));
  SIDES.forEach(sd=>{ [1.7,1.0,-.1,-1.1,-1.95].forEach(x=>put(tor(.026,.008,6,12),STEEL,x,YR-.015,sd*(ZR+.02),undefined,HP)); [.95,-.62].forEach(x=>{ add(bx(.26,.025,.09,.004),P1,x,.8,sd*1.2); fuse([-.08,0,.08].map(k=>at(bx(.02,.012,.08),x+k,.817,sd*1.2)),STEEL); });
    [2.3,2.1].forEach((x,i)=>add(bx(.035,.03,.05,.006),STEEL,x,YC-.03,sd*(ZS-.02))); [1.62,-.86,-2.6].forEach(x=>put(cy(.03,.03,.016,12),STEEL,x,1.33,sd*(ZS-.0),undefined,HP));
    cable([[2.5,glY(2.5)+.06,sd*.7],[2.3,glY(2.3)+.02,sd*.86],[2.1,YR-.04,sd*.86]],.008,RUB,undefined,12); add(bx(.1,.05,.09,.008),P1,-2.62,YR+.02,sd*.1); add(bx(.06,.14,.02),STEEL,RR+.1,1.02,sd*.32);
    put(cy(.028,.028,.02,14),TAIL,RR-.03,1.2,sd*.95,undefined,0,0,HP); grab([RR+.07,1.68,sd*.72],[RR+.07,1.68,sd*.52],[-.05,0,0],STEEL); });
  [-.6,.1,.75].forEach(x=>add(bx(.42,.012,.5),P1,x+.2,.497,0)); add(bx(.09,.05,.16,.008),P1,.02,RF+.02,.63,T); [[.02,.36],[-.62,.3],[-.6,-.36]].forEach(([x,z])=>put(cy(.026,.026,.02,12),STEEL,x,RF+.006,z,T));
  JG.project();
}});
