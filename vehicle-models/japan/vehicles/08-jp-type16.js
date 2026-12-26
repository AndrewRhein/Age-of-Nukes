// Type 16 manoeuvre combat vehicle (JGSDF): 8x8 hull with upright sides, long slab-sided turret behind the middle, 105 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type16', nation:'Japan', name:'Type 16 MCV', role:'Tank destroyer — 8×8 manoeuvre combat vehicle, 105 mm gun', build(K){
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
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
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
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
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
  function tools2(g,x,y,z){ rod([x-.3,y+.03,z-.2],[x+.3,y+.03,z-.2],.016,WOOD,g); add(bx(.05,.03,.17),STEEL,x+.26,y+.035,z-.2,g); rod([x-.32,y+.028,z],[x+.32,y+.028,z],.013,STEEL,g); [-.2,.12].forEach(k=>add(bx(.03,.035,.3),STEEL,x+k,y+.02,z-.1,g)); }
  // =====================================================================
  // HULL: 7.5 m, eight wheels in two pairs, upright sides with a chamfer under the roof, shallow glacis, engine front left, driver front right
  // =====================================================================
  const YR=1.94, YC=1.56, YB=1.17, ZS=1.42, ZR=1.16, NX=3.72, NY=1.27, SL=.36, GA=Math.atan(SL), RR=-3.78, AX=[2.42,1.08,-.92,-2.34], glY=x=>NY+(NX-x)*SL, gx=y=>NX-(y-NY)/SL;
  solid([[RR+.03,YB,ZS],[3.36,YB,ZS]],[[RR,NY,ZS],[NX,NY,ZS-.12]],G); // belt and nose edge
  solid([[RR,NY,ZS],[2.7,NY,ZS],[NX,NY,ZS-.12]],[[RR+.03,YC,ZS],[2.7,YC,ZS],[gx(YC),YC,ZS-.06]],G);
  solid([[RR+.03,YC,ZS],[2.7,YC,ZS],[gx(YC),YC,ZS-.06]],[[RR+.12,YR,ZR],[gx(YR)-.02,YR,ZR],[gx(YR),YR,ZR-.06]],G);
  solid([[RR+.35,.56,.72],[2.9,.56,.72]],[[RR+.06,YB+.01,.84],[3.5,YB+.01,.84]],G);                          // tub between the wheels
  // side walls coming down between the wheels, with sloped wheel-arch edges
  [[RR+.04,-3.14,.02,.2],[-1.52,-1.74,.05,.05],[.36,-.2,.2,.2],[1.86,1.64,.05,.05],[3.42,3.2,.34,.03]].forEach(([a,b,u,v],i)=>{ const lo=Math.min(a,b), hi=Math.max(a,b), y=i===2?.72:i===0?.86:i===4?.92:.98; SIDES.forEach(sd=>extrude([[lo-(i===2?v:0),YB+.02],[lo+(i===2?.02:0),y],[hi-(i===0?.0:.02),y],[hi+(i===2?u:i===0?v:0),YB+.02]],.05,G,sd*(ZS-.03),undefined,.006)); });
  SIDES.forEach(sd=>AX.forEach(x=>{ const P=[]; for(let i=0;i<=10;i++){ const a=PI*(.14+.72*i/10); P.push([x+Math.cos(a)*.69,.58+Math.sin(a)*.66]); } cable(P.map(([a,b])=>[a,Math.min(b,YB+.012),sd*(ZS-.005)]),.014,RUB,undefined,18); }));
  const cA=Math.atan((ZS-ZR)/(YR-YC)), sZ=y=>y<YC?ZS:ZS-(y-YC)*(ZS-ZR)/(YR-YC);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); if(y>YC) g.rotation.x=-sd*cA; return g; };
  SIDES.forEach(sd=>{ beam([RR+.03,YC,sd*ZS],[2.7,YC,sd*ZS],.014,.014,P1); beam([RR+.12,YR,sd*ZR],[gx(YR)-.02,YR,sd*ZR],.014,.014,P1); beam([gx(YR),YR,sd*(ZR-.06)],[gx(YC),YC,sd*(ZS-.06)],.014,.014,P1); beam([gx(YC),YC,sd*(ZS-.06)],[NX,NY,sd*(ZS-.12)],.014,.014,P1); });
  add(bx(.02,.02,2.58),P1,NX,NY,0); add(bx(.014,.012,2.2),P1,gx(YR),YR,0);
  // ---------- wheels, axles, struts ----------
  const WH=makeWheel({r:.58,w:.38,rim:.29,lugs:24,studs:12,skew:.36,wm:W});
  AX.forEach((x,i)=>SIDES.forEach(sd=>{ placeWheel(WH,x,sd*1.27,sd,undefined,0,(i+(sd>0?1:0))*HP);
    put(cy(.1,.12,.2,18),W,x,.58,sd*1.02,undefined,HP); put(cy(.055,.055,.44,14),STEEL,x,.58,sd*.84,undefined,HP);
    beam([x,.48,sd*1.02],[x-.02,.62,sd*.7],.07,.12,W); beam([x,.7,sd*1.02],[x,.86,sd*.76],.05,.1,W); rod([x-.17,.56,sd*.99],[x-.17,1.17,sd*.93],.038,STEEL,undefined,14); rod([x-.17,.56,sd*.99],[x-.17,.86,sd*.96],.052,W,undefined,14); if(i<2) rod([x+.18,.58,sd*.99],[x+.18,1.17,sd*.93],.036,STEEL,undefined,14); }));
  add(bx(5.7,.1,.3,.02),DARK,0,.52,0); AX.forEach(x=>add(bx(.4,.14,.42,.03),W,x,.52,0));
  // ---------- nose and glacis ----------
  { const a=Math.atan2(NY-.56,NX-2.9); const F=group(3.31,.915,0); F.rotation.z=a; add(bx(.7,.03,1.6,.008),G,.02,-.02,0,F); bolts(row(-.7,.7,8,z=>[.3,-.04,z]).concat(row(-.7,.7,8,z=>[-.27,-.04,z])),'y',STEEL,F); }
  const GF=front(3.05,glY(3.05),GA);
  panel(-.05,0,-.52,.86,1.04,G,GF); fuse([-.36,0,.36].map(k=>at(cy(.02,.02,.14,10),-.48,.02,-.52+k,HP)),STEEL,GF); [-.8,-.24].forEach(z=>grab([.28,.02,z-.07],[.28,.02,z+.07],[0,.035,0],STEEL,GF));
  panel(.05,0,.52,.62,.86,G,GF); tools2(GF,.05,.02,.6); put(bx(.02,.07,2.3,.005),P1,.5,.03,0,GF,0,0,.2); [-1,-.5,0,.5,1].forEach(z=>add(bx(.07,.045,.014),P1,.46,.02,z,GF)); bolts(row(-1.1,1.1,12,z=>[.6,.003,z]),'y',STEEL,GF,.011);
  const GU=front(2.2,glY(2.2),GA); bolts(row(-1.0,1.0,11,z=>[.28,.003,z]),'y',STEEL,GU,.011); panel(.02,0,-.52,.4,1.04,G,GU);
  SIDES.forEach(sd=>{ // lamp clusters let into the nose corners, indicators, mirrors on stalks, tow eyes
    add(bx(.2,.1,.36,.012),P1,3.3,glY(3.3)+.03,sd*1.08); lampBox(3.3,glY(3.3)+.16,sd*1.08); add(bx(.08,.06,.08,.01),P1,2.95,glY(2.95)+.035,sd*1.27); add(bx(.012,.04,.055),AMB,2.995,glY(2.95)+.04,sd*1.27);
    cable([[2.42,glY(2.42)-.01,sd*1.25],[2.5,glY(2.42)+.16,sd*1.33],[2.5,glY(2.42)+.26,sd*1.37]],.012,STEEL,undefined,12); add(bx(.035,.2,.13,.01),P1,2.5,glY(2.42)+.32,sd*1.38); add(bx(.006,.17,.105),GLASS,2.48,glY(2.42)+.32,sd*1.38);
    hook(3.48,1.0,sd*.58,1,P1); put(tor(.036,.011,6,14),STEEL,1.78,YR+.028,sd*1.06,undefined,0,HP); put(tor(.036,.011,6,14),STEEL,RR+.2,YR+.028,sd*1.06,undefined,0,HP); });
  put(cy(.045,.045,.12,14),STEEL,3.5,1.0,0,undefined,0,0,HP); add(bx(.08,.16,.24,.02),P1,3.44,1.0,0);
  // ---------- roof: driver right, louvres over the engine left, lockers and covers aft ----------
  hatch(1.42,YR-.005,.6,.28,G,undefined,PI*.6); [-.6,0,.6].forEach(a=>scope(1.42+Math.cos(a)*.41,YR-.01,.6+Math.sin(a)*.41,a,P1,undefined,.18));
  grille(1.4,YR,-.52,.6,1.02,12,G); grille(.78,YR,-.6,.4,.84,8,G); panel(.72,YR,.62,.4,.62,G); put(cy(.07,.075,.03,18),P1,1.0,YR+.012,.04); put(cy(.06,.065,.03,18),P1,.62,YR+.03,.62);
  SIDES.forEach(sd=>{ panel(-3.2,YR,sd*.54,.62,.92,G); grab([-3.36,YR+.02,sd*.54-.07],[-3.36,YR+.02,sd*.54+.07],[0,.03,0],STEEL); add(bx(.36,.012,.62),TEAM,-3.14,YR+.024,sd*.54); bolts([-.14,.14].flatMap(a=>[-.27,.27].map(b=>[-3.14+a,YR+.031,sd*.54+b])),'y',STEEL,undefined,.01); });
  // ---------- sides ----------
  SIDES.forEach(sd=>{ const o=sd;
    add(bx(6.5,.075,.014),TEAM,-.5,1.235,sd*(ZS+.004)); fuse([at(bx(6.4,.014,.012),-.5,1.3,sd*ZS)],P1);
    // bolted applique on the upright wall, thin joints
    [2.2,1.17,.14,-.89,-1.92].forEach(x=>{ add(bx(1.03,.225,.012),GAP,x,1.43,o*(ZS+.002)); add(bx(1.0,.215,.034,.007),G,x,1.43,o*(ZS+.015)); bolts([-.43,-.15,.15,.43].flatMap(k=>[1.35,1.51].map(y=>[x+k,y,o*(ZS+.034)])),'z',STEEL,undefined,.011); });
    // chamfer: steps, tow cable, tools and lockers
    [2.05,.5,-3.45].forEach(x=>grab([-.12,.02,0],[.12,.02,0],[0,0,o*.05],STEEL,side(x,1.75,sd)));
    [[-1.0,1.0],[-2.12,1.0]].forEach(([x,l])=>{ const S=side(x,1.74,sd); add(bx(l,.3,.13,.014),G,0,0,o*.055,S); add(bx(l+.02,.026,.145,.007),P1,0,.15,o*.055,S); fuse([-.34,.34].map(k=>at(bx(.03,.08,.014),k*l,.1,o*.124)),STEEL,S); fuse([-.08,.03].map(y=>at(bx(l*.88,.012,.008),0,y,o*.121)),G,S); });
    if(sd<0){ // exhaust outlet of the engine bay in a slotted shield
      const S=side(1.42,1.75,sd); add(bx(.9,.32,.05,.01),P1,0,0,o*.02,S); add(bx(.8,.24,.012),SOOT,0,0,o*.047,S); for(let k=0;k<10;k++) put(bx(.03,.24,.04),P1,-.36+k*.08,0,o*.055,S,0,-.5); bolts(row(-.4,.4,6,k=>[k,.14,o*.046]).concat(row(-.4,.4,6,k=>[k,-.14,o*.046])),'z',STEEL,S,.011);
      const R=side(.1,1.74,sd); rod([-.52,-.05,o*.04],[.4,-.05,o*.04],.016,WOOD,R); add(bx(.24,.18,.012),STEEL,.5,-.05,o*.04,R); rod([-.5,.08,o*.04],[.45,.08,o*.04],.013,STEEL,R); [-.3,.25].forEach(x=>add(bx(.03,.24,.05),STEEL,x,.01,o*.02,R)); }
    else { const p=(x,y,k=.03)=>[x,y,sZ(y)+k]; towCable([p(1.75,1.86),p(1.3,1.74),p(.8,1.68),p(.1,1.67),p(-.38,1.76)]); [1.25,.72,.12].forEach((x,i)=>add(bx(.03,.07,.06),STEEL,0,0,.02,side(x,i?1.68:1.74,sd))); }
    number('16',-3.2,1.44,o*(ZS+.004),sd,undefined,.2);
    add(bx(.4,.2,.02,.005),G,-3.2,1.44,o*(ZS-.008)); });
  // ---------- stern: door, lockers, fuel cans, lamps ----------
  { const x=RR; add(bx(.02,.74,.8),GAP,x+.02,1.5,0); add(bx(.06,.7,.76,.012),G,x+.0,1.5,0); [1.28,1.72].forEach(y=>put(cy(.022,.022,.13,10),STEEL,x-.02,y,.41)); add(bx(.03,.04,.18),STEEL,x-.035,1.46,-.22); fuse([1.24,1.76].map(y=>at(bx(.02,.025,.62),x-.032,y,0)),G); add(bx(.05,.07,.2,.01),P1,x-.04,1.66,0); add(bx(.01,.034,.14),GLASS,x-.068,1.66,0);
    SIDES.forEach(sd=>{ const z=sd*.76; add(bx(.18,.44,.52,.018),G,x-.05,1.56,z); add(bx(.195,.026,.54,.008),P1,x-.05,1.78,z); fuse([-.16,.16].map(k=>at(bx(.014,.08,.03),x-.145,1.72,z+k)),STEEL); fuse([1.46,1.6].map(y=>at(bx(.008,.012,.44),x-.143,y,z)),P1);
      add(bx(.18,.02,.46),P1,x-.05,1.21,z); [-.115,.115].forEach(k=>{ add(bx(.13,.11,.2,.02),P1,x-.05,1.27,z+k); add(bx(.136,.03,.206),RUB,x-.05,1.27,z+k); });
      add(bx(.05,.26,.13,.01),P1,x-.005,1.44,sd*1.24); [0,1,2].forEach(i=>put(cy(.036,.036,.014,14),i===1?AMB:TAIL,x-.034,1.52-i*.08,sd*1.24,undefined,0,0,HP)); hook(x+.2,.84,sd*.5,-1,P1); add(bx(.02,.38,.4),RUB,x+.08,1.0,sd*1.2); });
    add(bx(.2,.03,.7),STEEL,x-.05,1.1,0); [-.3,.3].forEach(z=>beam([x+.14,.98,z],[x-.12,1.09,z],.03,.03,STEEL)); put(cy(.05,.05,.18,14),STEEL,x+.14,.9,0,undefined,0,0,HP); bolts(row(-1,1,13,z=>[x+.1,1.86,z]),'x',STEEL); }
  // =====================================================================
  // TURRET: narrow arrow front, long upright flanks carrying flat bolted modules, full-width bustle with a rack
  // =====================================================================
  const T=group(-.92,1.94,0), RF=.74;
  put(cy(1.06,1.08,.07,44),P1,0,.025,0,T); put(cy(1.02,1.02,.1,44),GAP,0,.04,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.068,.062,Math.sin(i*PI/14)*1.068]),'y',STEEL,T,.01);
  frustum(mir([[1.1,.32],[.62,1.0],[-1.75,1.04]]),mir([[.9,.32],[.46,.94],[-1.72,.98]]),.075,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd];
    wedge(...[[.98,.32],[.5,.92],[1.72,.33],[.84,1.24]].map(f),.09,.34,.73,.7,.06,G,T); // one long cheek a side
    { const lo=[1.62,.36], hi=[.86,1.18]; fuse([.33,.66].map(t=>{ const p=L2(lo,hi,t), q=L2([.96,.34],[.52,.9],t); return rodAt(V(p[0]-.02,.36,p[1]*sd),V(q[0]+.02,.728,q[1]*sd),.006,6); }),GAP,T); }
    // flat flank modules with recessed joints and corner bolts, sloping in slightly
    [[.49,.7],[-.27,.76],[-1.05,.76]].forEach(([x,l],i)=>{ const h=l/2; block([[x-h,.9],[x+h,.9],[x+h+(i?0:.03),1.24],[x-h,1.24]].map(f),[[x-h,.9],[x+h-(i?0:.1),.9],[x+h-(i?0:.08),1.14],[x-h,1.14]].map(f),.1,.7,G,T);
      const zz=y=>sd*(1.24-(y-.1)/.6*.1+.004); bolts([-.4,0,.4].flatMap(k=>[.17,.62].map(y=>[x+k*l*.95-(i?0:.03),y,zz(y)])),'z',STEEL,T,.013); });
    // smoke dischargers: four in a row on a shelf at the rear of the flank
    smoke(-1.62,.42,sd*1.14,sd*1.35,4,1,P1,T);
    [.3,-1.35].forEach(x=>put(tor(.038,.012,6,14),STEEL,x,RF+.03,sd*.86,T)); warner(-1.6,RF-.01,sd*.86,T); warner(.36,RF-.01,sd*.8,T); grab([-.5,RF-.01,sd*.9],[-.2,RF-.01,sd*.9],[0,.045,0],STEEL,T);
    const NB=group(-.27,.4,sd*1.194,T); NB.rotation.x=-sd*Math.atan(.1/.6); number('305',0,0,0,sd,NB,.2); });
  // gun and mantlet: sleeve, evacuator, long perforated brake
  const GN=group(1.0,.4,0,T);
  extrude([[-.1,-.28],[.4,-.28],[.72,-.15],[.72,.15],[.36,.3],[-.1,.32]],.54,G,0,GN,.018); add(bx(.1,.28,.32,.05),BAG,.75,0,0,GN); [0,1].forEach(i=>add(bx(.012,.29,.33),CANV2,.735+i*.035,0,0,GN)); bolts([-.18,.18].flatMap(z=>[-.09,.09].map(y=>[.725,y,z])),'x',STEEL,GN);
  gunTube(GN,.85,4.16,GS,.4,.82);
  { const tube=(a,b,r,m,s=24)=>put(cy(r,r,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP); tube(4.1,4.62,.08,STEEL); tube(4.1,4.14,.09,STEEL); tube(4.58,4.62,.086,STEEL); tube(4.61,4.624,.0525,GAP,20);
    fuse(Array.from({length:6},(_,k)=>k).flatMap(k=>Array.from({length:8},(_,i)=>{ const q=i/8*PI*2+k*.26; return at(cy(.014,.014,.012,10),4.19+k*.066,Math.cos(q)*.077,Math.sin(q)*.077,q,0,0); })),GAP,GN); }
  put(cy(.02,.02,.14,10),STEEL,.77,-.02,.2,GN,0,0,HP);
  // roof: gunner's sight and hatch left, commander's cupola and panoramic sight right, 12.7 mm gun on the loader's ring
  gunSight(.26,RF-.03,.44,G,T); panorama(.1,RF-.01,-.02,T,.8);
  const CU=group(-.5,RF,.46,T); put(cy(.36,.4,.1,32),G,0,.05,0,CU); hatch(0,.1,0,.25,G,CU,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.34,.08,Math.sin(a)*.34,a,P1,CU,.12); }
  hatch(-.46,RF,-.48,.27,G,T,PI); [-.5,.1,.7].forEach(a=>scope(-.46+Math.cos(a)*.37,RF,-.48+Math.sin(a)*.37,a,P1,T,.13)); panel(.22,RF,-.5,.42,.5,G,T);
  put(cy(.045,.06,.2,14),STEEL,-.5,RF+.09,-.01,T); add(bx(.16,.04,.12,.01),P1,-.5,RF+.2,-.01,T); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,-.5,RF+.26,-.01+k,T));
  const HMG=group(-.5,RF+.3,-.01,T); HMG.rotation.z=.04; m2(HMG,P1,-1);
  panel(-1.38,RF,-.5,.5,.74,G,T); panel(-1.38,RF,.5,.5,.74,G,T); add(bx(.3,.01,1.5),TEAM,-1.38,RF+.024,0,T); [-.42,.42].forEach(z=>add(bx(.32,.008,.022),RUB,-1.38,RF+.031,z,T));
  put(lathe([[.12,0],[.12,.04],[.09,.07],[0,.08]],20),P1,-1.02,RF,0,T); windMast(-1.68,RF,0,T); whip(-1.64,RF-.01,-.6,2.0,T); whip(-1.64,RF-.01,.6,1.6,T); add(bx(.2,.1,.22,.012),P1,-1.0,RF+.045,.62,T); cable([[-.85,RF+.01,-.1],[-.95,RF+.012,.1],[-1.0,RF+.02,.5]],.008,RUB,T,14);
  // rack across the bustle
  basket([[-1.74,1.02],[-2.2,1.0],[-2.2,-1.0],[-1.74,-1.02]],[.18,.31,.44,.57],.18,T); fuse(row(-.9,.9,9,z=>rodAt(V(-1.7,.18,z),V(-2.2,.18,z),.011,6)),P1,T);
  roll(-1.97,.31,-.5,.86,.12,BAG,T); add(bx(.34,.24,.44,.025),NET,-1.97,.31,.24,T); add(bx(.34,.3,.4,.016),P1,-1.96,.34,.72,T); add(bx(.355,.02,.415),P1,-1.96,.495,.72,T); roll(-1.98,.52,-.46,.66,.085,NET,T);
  JG.project();
}});
