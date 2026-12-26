// Komatsu LAV light armoured vehicle (JGSDF): 4.4 m four-door 4x4, short sloping bonnet, faceted cab, roof ring with folding leaves and a 12.7 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-lav', nation:'Japan', name:'Komatsu LAV', role:'Recon vehicle — light armoured 4×4, 12.7 mm roof gun', build(K){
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
  // ---------- armour tile laid on any sloped facet. q = 4 corners (low-left, low-right, high-right, high-left), u/v = share of the facet covered ----------
  const G=JG.G, GS=JG.GS, P1=JG.GREEN, PB=JG.BROWN, W=JG.GREEN, BAG=paint(0x565640,{roughness:.95}), NET=paint(0x434a33,{roughness:.98}), AMB=M(0x7a4d1c,{roughness:.4});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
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
  // HULL: 4.4 m long, 2.04 m wide, 1.85 m to the roof. Flat welded plates, widest at the belt line
  // =====================================================================
  const FX=1.3, RX=-1.32, BY=1.12, RD=1.84, ZB=1.0, ZT=.79, WR=.47, SA=Math.atan((ZB-ZT)/(RD-BY)), UP=(RD-BY)/Math.cos(SA);
  const WH=makeWheel({r:WR,w:.3,rim:.262,lugs:22,studs:8,skew:.34,face:.05,wm:W});
  // ---------- floor, suspension, wheels ----------
  solid([[-1.85,.46,.3],[1.75,.46,.3]],[[-2.05,.7,.66],[2.02,.7,.66]],DARK);
  [FX,RX].forEach(x=>{ add(bx(.32,.22,.34,.04),W,x,WR,0); SIDES.forEach(sd=>{ placeWheel(WH,x,sd*.85,sd,undefined,0,(x>0?0:HP)+(sd>0?PI:0)); put(cy(.13,.14,.12,20),W,x,WR,sd*.69,undefined,HP);
    rod([x,WR,.12*sd],[x,WR,sd*.72],.032,STEEL,undefined,12); [-.16,.16].forEach(k=>beam([x+k,.46,sd*.3],[x+k*.3,.36,sd*.7],.045,.055,W)); rod([x+.05,.4,sd*.62],[x+.05,.9,sd*.56],.03,STEEL,undefined,12); fuse(row(.58,.86,6,y=>at(tor(.06,.011,6,14),x+.05,y,sd*(.62-(y-.4)*.12),HP)),DARK);
    put(cy(.018,.018,.18,8),STEEL,x-.1,WR,sd*.6,undefined,HP); }); });
  // ---------- side walls with six-sided wheel openings, inner hull ----------
  solid([[-2.1,.66,.66],[2.08,.66,.66]],[[-2.14,BY,.68],[2.12,BY,.68]],G);
  const AR=.56, arch=cx=>[2.93,2.42,1.95,1.19,.72,.21].map(a=>[cx+Math.cos(a)*AR,WR+Math.sin(a)*AR]);
  SIDES.forEach(sd=>{
    extrude([[-2.15,BY],[-2.12,.72],...arch(RX),[RX+AR-.01,.5],[FX-AR+.01,.5],...arch(FX),[2.06,.78],[2.13,.94],[2.1,BY]].reverse(),.33,G,sd*.835,undefined,.014);
    [FX,RX].forEach(x=>{ const p=arch(x), o=p.map(([a,b])=>[x+(a-x)*1.085,WR+(b-WR)*1.085]); extrude([...p,...o.reverse()],.045,P1,sd*1.0,undefined,.006); extrude([...p.map(([a,b])=>[x+(a-x)*.995,WR+(b-WR)*.995]),...p.slice().reverse().map(([a,b])=>[x+(a-x)*.97,WR+(b-WR)*.97])],.32,GAP,sd*.84,undefined,0);
      bolts(p.map(([a,b])=>[x+(a-x)*1.045,WR+(b-WR)*1.045,sd*1.022]),'z',STEEL,undefined,.011); });
    put(bx(.014,.34,.28),RUB,RX-.6,.53,sd*.85,undefined,0,0,-.08); put(bx(.014,.3,.28),RUB,FX-.575,.55,sd*.85,undefined,0,0,-.08);
  });
  // ---------- bonnet: shallow wedge with bevelled edges ----------
  solid([[.9,BY-.01,ZB-.01],[2.0,BY-.01,ZB-.01],[2.12,BY-.01,.9]],[[.9,1.31,.83],[2.0,1.15,.8],[2.06,1.14,.76]],G);
  const HA=Math.atan2(.16,1.1), HD=front(1.5,1.223,HA);
  fuse([at(bx(.012,.008,1.62),-.42,.002,0),at(bx(.94,.008,.012),.05,.002,.62),at(bx(.94,.008,.012),.05,.002,-.62)],GAP,HD);
  add(bx(.9,.022,1.2,.008),G,.05,.008,0,HD); grille(.1,.018,.3,.46,.44,9,P1,HD); grille(-.18,.018,-.32,.3,.42,6,P1,HD); panel(.24,.012,-.32,.36,.46,G,HD);
  add(bx(.34,.012,.4),TEAM,.24,.034,-.32,HD); bolts(row(-.35,.45,6,x=>[x,.02,-.57]).concat(row(-.35,.45,6,x=>[x,.02,.57])),'y',STEEL,HD,.01);
  SIDES.forEach(sd=>{ fuse([-.36,.3].map(k=>at(bx(.08,.03,.05),k,.016,sd*.62)),STEEL,HD); put(tor(.032,.01,6,14),STEEL,.5,.028,sd*.7,HD,0,HP); grab([.42,.018,sd*.42-.06],[.42,.018,sd*.42+.06],[0,.03,0],STEEL,HD); });
  // ---------- nose: narrow slotted grille between recessed lamps, deep bumper ----------
  add(bx(.03,.24,.98),GAP,2.115,.98,0); fuse(row(.885,1.075,6,y=>at(bx(.05,.016,.98),2.125,y,0,0,0,-.5)),P1); fuse([-.5,-.17,.17,.5].map(z=>at(bx(.055,.25,.03),2.13,.98,z)).concat([.855,1.105].map(y=>at(bx(.055,.03,1.03),2.13,y,0))),P1);
  SIDES.forEach(sd=>{ const z=sd*.73; add(bx(.05,.27,.36,.01),P1,2.115,.975,z); add(bx(.012,.22,.31),GAP,2.143,.975,z);
    put(lathe([[.085,-.02],[.095,0],[.086,.02],[.078,.012]],22),P1,2.15,.99,z-sd*.05,undefined,0,0,-HP); put(cy(.08,.08,.014,22),LAMP,2.15,.99,z-sd*.05,undefined,0,0,HP); add(bx(.014,.09,.075),AMB,2.15,1.01,z+sd*.1); add(bx(.014,.045,.075),LAMP,2.15,.92,z+sd*.1);
    fuse([-.14,-.05,.05,.14].map(k=>rodAt(V(2.19,.86,z+k),V(2.19,1.09,z+k),.006,6)).concat([.86,1.09].flatMap(y=>[rodAt(V(2.19,y,z-.16),V(2.19,y,z+.16),.006,6),rodAt(V(2.12,y,z-.16),V(2.19,y,z-.16),.006,6),rodAt(V(2.12,y,z+.16),V(2.19,y,z+.16),.006,6)])),STEEL);
    hook(2.07,.6,sd*.48,1,P1); add(bx(.1,.04,.055,.008),P1,1.98,1.175,sd*.9); put(cy(.02,.02,.045,12),AMB,1.98,1.21,sd*.9);
    rod([2.18,.8,sd*.9],[2.19,1.3,sd*.92],.006,DARK,undefined,6); put(cy(.012,.012,.03,8),PALE,2.19,1.31,sd*.92); });
  solid([[1.95,.55,.92],[2.12,.55,.86]],[[1.95,.8,1.0],[2.17,.8,.9],[2.2,.8,.7]],P1); put(bx(.02,.28,1.3,.006),P1,1.96,.5,0,undefined,0,0,-.9);
  bolts([-.72,-.3,.3,.72].flatMap(z=>[.62,.74].map(y=>[2.165+(y-.62)*.1,y,z])),'x',STEEL); add(bx(.014,.1,.3),PALE,2.2,.69,0); put(cy(.03,.03,.1,12),STEEL,2.2,.62,.0,undefined,0,0,HP); add(bx(.16,.014,1.3),DARK,2.08,.806,0);
  // ---------- cab: raked two-pane windscreen, leaning sides, sloping stern ----------
  const WX=1.13, WT=.45; // screen foot at the belt, screen top at the roof
  solid([[-2.13,BY-.005,ZB],[.88,BY-.005,ZB],[WX,BY-.005,.8]],[[-1.72,RD,ZT],[.38,RD,ZT],[WT,RD,.68]],G);
  const AW=Math.atan2(RD-BY,WX-WT), WS=front((WX+WT)/2-.055,(RD+BY)/2+.058,AW);
  SIDES.forEach(sd=>{ const z=sd*.355; add(bx(.6,.045,.66,.012),P1,-.05,.01,z,WS); add(bx(.49,.012,.56),GAP,-.05,.034,z,WS); add(bx(.45,.012,.52),GLASS,-.05,.039,z,WS); bolts([-.32,.22].flatMap(x=>[-.27,-.09,.09,.27].map(k=>[x,.035,z+k])),'y',STEEL,WS,.009);
    rod([.24,.05,z+.1],[-.12,.05,z-.12],.007,DARK,WS); rod([.02,.05,z-.2],[-.24,.05,z-.03],.008,RUB,WS); put(cy(.02,.02,.03,10),DARK,.24,.045,z+.1,WS); });
  // the welded corner plates beside the screen, roof edge
  SIDES.forEach(sd=>{ beam([.88,BY,sd*ZB],[.38,RD,sd*ZT],.014,.014,P1); beam([-1.72,RD,sd*ZT],[.38,RD,sd*ZT],.014,.014,P1); beam([-2.13,BY,sd*ZB],[-1.72,RD,sd*ZT],.014,.014,P1); });
  add(bx(.1,.02,1.36),P1,.43,RD+.006,0);
  const up=(x,sd)=>{ const g=group(x,BY,sd*ZB); g.rotation.x=-sd*SA; return g; };   // frame on the leaning cab side, y up the plate
  const inset=(p,k)=>{ const cx=p.reduce((a,q)=>a+q[0],0)/p.length, cv=p.reduce((a,q)=>a+q[1],0)/p.length; return p.map(([x,y])=>[x-Math.sign(x-cx)*k,y-Math.sign(y-cv)*k]); };
  SIDES.forEach(sd=>{ const o=sd, US=up(0,sd);
    const DU=[[[.72,.015],[.33,.69],[-.03,.69],[-.03,.015]],[[-.07,.015],[-.07,.69],[-.8,.69],[-.8,.015]]], WN=[[[.5,.17],[.3,.55],[.05,.55],[.05,.17]],[[-.2,.17],[-.2,.55],[-.62,.55],[-.62,.17]]];
    DU.forEach((p,i)=>{ extrude(p,.012,GAP,o*.002,US,0); extrude(inset(p,.012),.04,G,o*.012,US,.006); extrude(WN[i],.045,P1,o*.032,US,.01); extrude(inset(WN[i],.045),.012,GAP,o*.054,US,0); extrude(inset(WN[i],.056),.012,GLASS,o*.057,US,0);
      const a=Math.min(...WN[i].map(q=>q[0])), b=i?-.2:.3; bolts(row(a+.04,b-.04,4,v=>[v,.193,o*.055]).concat(row(a+.04,b-.05,4,v=>[v,.53,o*.055])),'z',STEEL,US,.008);
      [.07,.6].forEach(y=>put(cy(.018,.018,.12,10),STEEL,i?-.09:.665-y*.55,y,o*.034,US)); });
    // lower leaves, handles, sill step
    [[-.01,.7],[-.755,-.05]].forEach(([a,b],i)=>{ const c=(a+b)/2,l=b-a; add(bx(l,.5,.012),GAP,c,.84,sd*(ZB+.001)); add(bx(l-.026,.475,.035,.006),G,c,.843,sd*(ZB+.008)); add(bx(l-.2,.17,.02,.006),G,c,.74,sd*(ZB+.028));
      add(bx(.16,.045,.035,.008),DARK,a+.13,1.03,sd*(ZB+.026)); put(cy(.017,.017,.012,10),STEEL,a+.28,1.03,sd*(ZB+.026),undefined,HP); [.68,.98].forEach(y=>put(cy(.02,.02,.12,10),STEEL,b-.006,y,sd*(ZB+.022))); bolts([-1,1].flatMap(k=>[.66,.82].map(y=>[c+k*(l/2-.07),y,sd*(ZB+.028)])),'z',STEEL,undefined,.01); });
    add(bx(1.28,.03,.16,.008),DARK,0,.46,sd*.92); fuse(row(-.6,.6,11,x=>at(bx(.026,.012,.14),x,.479,sd*.92)),STEEL); [-.5,.5].forEach(x=>add(bx(.04,.1,.06),DARK,x,.5,sd*.86));
    // blank quarter plate with a stiffener, lifting eye, smoke dischargers on the roof corner
    fuse([at(bx(.012,.62,.008),-.86,.35,o*.003)],P1,US); add(bx(.5,.32,.03,.008),G,-1.22,.3,o*.012,US); bolts([-1.42,-1.22,-1.02].flatMap(x=>[.18,.42].map(y=>[x,y,o*.028])),'z',STEEL,US,.011);
    smoke(-1.5,RD+.09,sd*.6,sd*.55,4,1,P1); [.24,-1.62].forEach(x=>put(tor(.032,.01,6,14),STEEL,x,RD+.028,sd*.72,undefined,0,HP)); [-.95,.02].forEach(x=>grab([x-.1,RD,sd*.74],[x+.1,RD,sd*.74],[0,.035,0],STEEL));
    // mirror on two stays
    { const x=.93,z=sd*1.2; rod([.95,1.2,sd*.93],[x,1.27,z],.01,STEEL); rod([.62,1.52,sd*.87],[x,1.53,z],.01,STEEL); rod([x,1.25,z],[x,1.57,z],.011,STEEL); add(bx(.05,.28,.17,.016),P1,x+.012,1.4,z); add(bx(.008,.24,.135),GLASS,x-.018,1.4,z); }
    // unbroken team band along the belt, number, reflectors
    add(bx(4.06,.06,.026),TEAM,-.02,BY-.028,sd*(ZB+.018)); number('31',.34,.925,sd*(ZB+.03),sd,undefined,.12);
    add(bx(.06,.03,.01),AMB,1.98,1.0,sd*(ZB+.004)); add(bx(.06,.03,.01),TAIL,-2.08,.82,sd*(ZB+.002));
    [FX,RX].forEach(x=>cable([[x-.1,.96,sd*.62],[x-.15,.8,sd*.66],[x-.1,.6,sd*.68],[x-.03,.5,sd*.69]],.009,RUB,undefined,14));
  });
  put(cy(.065,.065,.03,20),P1,-1.62,1.38,.957,undefined,HP-SA); put(cy(.026,.026,.05,10),STEEL,-1.62,1.38,.962,undefined,HP-SA);
  { const S=up(-1.2,-1); rod([-.42,.55,-.03],[.36,.55,-.03],.014,WOOD,S); add(bx(.2,.15,.012),STEEL,.42,.55,-.03,S); [-.25,.2].forEach(x=>add(bx(.028,.05,.045),STEEL,x,.55,-.016,S)); }
  // exhaust under the left sill, out ahead of the rear wheel
  rod([.6,.5,-.56],[-.55,.5,-.6],.06,SOOT,undefined,16); rod([-.55,.5,-.6],[-.7,.5,-.99],.032,SOOT,undefined,12);
  // ---------- roof ----------
  bolts(row(-1.6,.3,11,x=>[x,RD+.004,.755]).concat(row(-1.6,.3,11,x=>[x,RD+.004,-.755]),row(-.6,.6,7,z=>[-1.68,RD+.004,z])),'y',STEEL,undefined,.01);
  whip(-1.62,RD,-.42,1.8); whip(-1.62,RD,.42,1.4); put(lathe([[.065,0],[.065,.03],[.045,.055],[0,.06]],20),BAG,.2,RD,-.5); add(bx(.14,.08,.18,.01),P1,.28,RD+.04,.5); add(bx(.012,.04,.13),GLASS,.355,RD+.042,.5);
  roll(-1.38,RD+.09,.02,.62,.09,NET); fuse([-.24,.24].map(z=>at(bx(.24,.012,.03),-1.38,RD+.006,z)),STEEL); add(bx(.26,.01,.5),TEAM,-1.13,RD+.007,0);
  { const x=.3,z=0; put(cy(.018,.026,.06,10),STEEL,x,RD+.03,z-.24); put(lathe([[0,-.06],[.045,-.055],[.062,-.02],[.066,.03],[.06,.034]],18),P1,x,RD+.11,z-.24,undefined,0,0,-HP); put(cy(.059,.059,.012,18),LAMP,x+.026,RD+.11,z-.24,undefined,0,0,HP); }
  // ---------- stern: sloping upper plate, centre door, jerrycans, lamps ----------
  const RA=Math.atan2(.41,RD-BY), RU=group(-1.925,(RD+BY)/2,0); RU.rotation.z=-RA;   // x out of the plate is -x
  add(bx(.012,.66,.86),GAP,.0,0,0,RU); add(bx(.045,.63,.83,.01),G,-.014,0,0,RU); add(bx(.045,.32,.46,.01),P1,-.038,.09,0,RU); add(bx(.012,.22,.36),GAP,-.06,.09,0,RU); add(bx(.012,.19,.33),GLASS,-.064,.09,0,RU); bolts([-.19,.19].flatMap(z=>[-.03,.21].map(y=>[-.06,y,z])),'x',STEEL,RU,.009);
  [-.24,0,.24].forEach(z=>put(cy(.02,.02,.12,10),STEEL,-.03,.325,z,RU,HP)); grab([-.036,-.22,-.1],[-.036,-.22,.1],[-.04,0,0],STEEL,RU);
  add(bx(.012,.42,.9),GAP,-2.143,.9,0); add(bx(.045,.395,.87,.01),G,-2.15,.9,0); fuse([-.3,0,.3].map(z=>at(bx(.02,.32,.05),-2.177,.9,z)),G); grab([-2.17,1.04,-.09],[-2.17,1.04,.09],[-.035,0,0],STEEL);
  SIDES.forEach(sd=>{ const z=sd*.7; add(bx(.13,.34,.3,.03),sd>0?P1:BAG,-2.2,.97,z); [.88,1.05].forEach(y=>add(bx(.142,.016,.312),RUB,-2.2,y,z)); add(bx(.15,.03,.34),P1,-2.2,.79,z); put(cy(.022,.022,.04,10),STEEL,-2.2,1.155,z+.08); add(bx(.1,.02,.1),P1,-2.2,1.15,z-.05); [-.155,.155].forEach(k=>add(bx(.08,.12,.012),P1,-2.18,.85,z+k));
    add(bx(.03,.22,.11,.01),P1,-2.15,.86,sd*.93); [0,1,2].forEach(i=>put(cy(.03,.03,.014,14),i===1?AMB:TAIL,-2.17,.93-i*.068,sd*.93,undefined,0,0,HP)); hook(-2.1,.56,sd*.46,-1,P1); put(bx(.05,.26,.04,.006),P1,-1.99,1.36,sd*.72,undefined,0,0,-RA); });
  add(bx(.12,.13,1.8,.015),P1,-2.13,.645,0); put(cy(.045,.045,.1,14),STEEL,-2.22,.645,0,undefined,0,0,HP); add(bx(.012,.1,.3),PALE,-2.195,.66,-.52);
  // =====================================================================
  // ROOF STATION: turning ring, front shield with a gun slot, hatch leaves raised as side armour, 12.7 mm M2
  // =====================================================================
  const T=group(-.38,1.84,0);
  put(cy(.45,.48,.055,36),P1,0,.027,0,T); put(tor(.42,.02,8,36),STEEL,0,.06,0,T,HP); put(cy(.37,.37,.012,32),GAP,0,.056,0,T); bolts(Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.45,.056,Math.sin(i*PI/8)*.45]),'y',STEEL,T,.009); add(bx(.2,.03,.28,.006),CANV,-.1,.07,0,T);
  SIDES.forEach(sd=>{
    const leaf=(p,q,h,lean,win)=>{ const L=+Math.hypot(q[0]-p[0],q[1]-p[1]).toFixed(3), g=group((p[0]+q[0])/2,.055,(p[1]+q[1])/2*sd,T); g.rotation.order='YXZ'; g.rotation.y=-Math.atan2((q[1]-p[1])*sd,q[0]-p[0]); g.rotation.x=sd*lean;
      add(bx(L,h,.02,.004),G,0,h/2,0,g); if(win){ add(bx(+(L*.66).toFixed(3),.17,.055,.008),P1,0,h*.62,0,g); add(bx(+(L*.52).toFixed(3),.115,.062),GLASS,0,h*.62,0,g); } bolts([-1,1].flatMap(k=>[.05,h-.04].map(y=>[k*(L/2-.04),y,0])),'z',STEEL,g,.013); };
    leaf([.58,.075],[.53,.36],.44,0,true); leaf([.525,.365],[.2,.5],.4,0,false);
    // hatch leaf standing on its hinges: bevelled plate, ribs, stay
    const H=group(-.12,.07,sd*.47,T); H.rotation.x=sd*.2; extrude([[-.36,0],[.31,0],[.31,.3],[.22,.38],[-.27,.38],[-.36,.3]],.026,G,0,H,.004); extrude([[-.26,.06],[.21,.06],[.21,.27],[.16,.31],[-.21,.31],[-.26,.27]],.012,P1,-sd*.018,H,0); fuse([-.24,.2].map(k=>at(cy(.02,.02,.12,10),k,.0,0,0,0,HP)),STEEL,H); bolts([-.3,-.02,.25].flatMap(x=>[.04,.33].map(y=>[Math.max(-.27,Math.min(.22,x)),y,0])),'z',STEEL,H,.016);
    rod([-.3,.3,sd*.51],[-.36,.06,sd*.3],.009,STEEL,T,6); beam([.1,.07,sd*.4],[.52,.075,sd*.3],.03,.045,P1,T); });
  put(cy(.05,.06,.05,16),P1,.4,.085,0,T); put(cy(.028,.034,.18,14),STEEL,.4,.19,0,T); add(bx(.17,.03,.13,.006),P1,.4,.28,0,T); [-.058,.058].forEach(k=>add(bx(.13,.11,.014),P1,.4,.335,k,T)); add(bx(.34,.03,.1,.006),P1,.24,.08,0,T);
  const GN=group(.4,.37,0,T); m2(GN,P1,1); put(cy(.015,.015,.14,8),STEEL,0,0,0,GN,HP);
  // ---------- small fittings: tie-down rings, firing ports in the door glass, ammunition boxes, periscopes, brackets, bonnet stops ----------
  SIDES.forEach(sd=>{ const US=up(0,sd), o=sd; [.18,-.41].forEach(x=>{ put(cy(.045,.05,.03,18),P1,x,.3,o*.066,US,HP); put(cy(.024,.024,.05,12),STEEL,x,.3,o*.08,US,HP); });
    [-1.85,-1.2,-.55,.1].forEach((x,i)=>{ if(i) put(tor(.024,.008,6,12),STEEL,x,RD-.012,sd*(ZT+.018),undefined,HP); }); [1.72,.98,-1.0,-1.78].forEach(x=>{ add(bx(.05,.035,.03,.006),P1,x,1.045,sd*(ZB+.016)); put(cy(.01,.01,.03,8),STEEL,x,1.045,sd*(ZB+.034),undefined,HP); });
    [-.4,.4].forEach(x=>{ rod([x,.62,sd*.985],[x,.48,sd*.96],.012,STEEL); put(cy(.016,.016,.03,8),STEEL,x,.6,sd*1.02,undefined,HP); });
    add(bx(.3,.018,.11),DARK,1.55,BY+.03,sd*.93); fuse(row(1.42,1.68,6,x=>at(bx(.012,.012,.1),x,BY+.043,sd*.93)),STEEL);
    [.62,-.62].forEach(x=>add(bx(.05,.04,.04,.006),RUB,.55*Math.sign(x)-.06,.025,sd*.52,HD)); put(cy(.026,.026,.03,12),STEEL,.02,.03,sd*.66,HD); add(bx(.05,.012,.1),STEEL,-.38,.026,sd*.3,HD);
    add(bx(.4,.17,.18,.02),DARK,-.3,.56,sd*.72); [-.42,-.18].forEach(x=>add(bx(.024,.18,.19),STEEL,x,.56,sd*.72)); add(bx(.1,.06,.12,.01),P1,-1.62,RD+.028,sd*.17); add(bx(.012,.03,.09),GLASS,-1.672,RD+.032,sd*.17);
    put(bx(.02,.1,.05),STEEL,-2.176,.98,sd*.38); put(cy(.03,.03,.014,14),TAIL,-2.2,.66,sd*.74,undefined,0,0,HP); [-.62,-.38].forEach(z=>add(bx(.03,.06,.02),STEEL,-2.17,1.05,z*sd)); });
  [[-.16,-.3],[-.34,-.26]].forEach(([x,z])=>{ add(bx(.17,.14,.09,.01),P1,x,.13,z,T); add(bx(.18,.018,.1),P1,x,.205,z,T); grab([x-.04,.21,z],[x+.04,.21,z],[0,.02,0],STEEL,T); });
  add(bx(.04,.13,.24),CANV,-.42,.15,0,T); rod([-.42,.07,-.1],[-.42,.2,-.1],.01,STEEL,T); rod([-.42,.07,.1],[-.42,.2,.1],.01,STEEL,T);
  // underbody and small ironwork: coil springs' seats, brake calipers, hub plugs, battery box, wiper motors, screen hinges, louvre rail, gutter clips
  [FX,RX].forEach(x=>SIDES.forEach(sd=>{ add(bx(.09,.13,.06,.01),STEEL,x+.17,WR+.05,sd*.66); put(cy(.07,.07,.02,16),STEEL,x+.05,.89,sd*.565,undefined,.12); put(cy(.016,.016,.03,8),STEEL,x-.18,WR+.02,sd*.66,undefined,HP); }));
  SIDES.forEach(sd=>{ [-.55,.05,.6].forEach(x=>put(cy(.013,.013,.03,8),STEEL,x,.515,sd*1.0,undefined,HP)); [.86,.5].forEach(z=>add(bx(.035,.05,.05,.006),STEEL,1.12-(z<.6?0:.01),BY+.075+(z<.6?.13:.03),sd*(z-.06)));
    [-.28,.2].forEach(k=>put(cy(.014,.014,.1,8),STEEL,.28,.035,sd*.355+k,WS,HP)); [-1.45,-1.1].forEach(x=>add(bx(.03,.05,.05,.006),STEEL,x,RD+.02,sd*.5)); add(bx(.2,.02,.03),P1,-1.9,1.5,sd*.83).rotation.z=RA*0+1.05;
    put(tor(.03,.009,6,14),STEEL,-2.2,.645,sd*.62,undefined,0,HP); add(bx(.05,.05,.07,.008),P1,-2.12,1.13,sd*.4); [.3,-.3].forEach(x=>add(bx(.02,.3,.012),P1,x*1.15,.64,sd*(ZB+.018))); });
  Array.from({length:8},(_,i)=>{ const a=i*PI/4+.2; add(bx(.03,.025,.05,.005),STEEL,Math.cos(a)*.465,.066,Math.sin(a)*.465,T).rotation.y=-a; }); put(cy(.012,.012,.14,8),STEEL,.47,.13,.12,T); put(cy(.022,.022,.03,12),DARK,.47,.21,.12,T);
  JG.project();
}});
