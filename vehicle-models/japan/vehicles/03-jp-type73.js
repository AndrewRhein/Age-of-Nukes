// Type 73 armoured personnel carrier (JGSDF): 5.8 m low aluminium box on five road wheels without return rollers, 12.7 mm gun on a small cupola.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type73', nation:'Japan', name:'Type 73 APC', role:'Armoured personnel carrier — tracked, 12.7 mm gun on a turning mount', build(K){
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
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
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

  // ---------- running gear ----------
  // cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082, tw = c.tyre||.185, WO = c.wo||.125, inz = WO+tw/2, gd = c.gd||.15, io = c.io||.12, rk = c.rk||1, FC = c.drive==='front'?c.sp:c.id, RC = c.drive==='front'?c.id:c.sp;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...FC), spr = C(...RC);
    const tangent = (a,b) => { const L=Math.hypot(b.x-a.x,b.y-a.y), th=Math.atan2(b.y-a.y,b.x-a.x)+Math.asin((a.r-b.r)/L); return th-HP; };
    const pts = [], on = (k,a) => pts.push([k.x+k.r*Math.cos(a), k.y+k.r*Math.sin(a)]);
    const arc = (k,a0,a1) => { while(a1<a0) a1+=PI*2; for(let i=0;i<=16;i++) on(k,a0+(a1-a0)*i/16); };
    const n0=tangent(rear,front), n1=tangent(front,idl), n3=tangent(spr,rear);
    arc(front,n0,n1); arc(idl,n1,HP);
    const top = [[idl.x,idl.y+idl.r], ...c.rr.map(x=>[x,c.ry+OFF]), [spr.x,spr.y+spr.r]];
    for(let i=0;i<top.length-1;i++) for(let k=1;k<=12;k++){ const t=k/12, L=top[i][0]-top[i+1][0]; pts.push([top[i][0]+(top[i+1][0]-top[i][0])*t, top[i][1]+(top[i+1][1]-top[i][1])*t - c.sag*L*4*t*(1-t)]); }
    arc(spr,HP,n3); arc(rear,n3,n0+PI*2); pts.push(pts[0]);
    const len=[0]; for(let i=1;i<pts.length;i++) len.push(len[i-1]+Math.hypot(pts[i][0]-pts[i-1][0],pts[i][1]-pts[i-1][1]));
    const total=len[len.length-1], n=Math.round(total/c.pitch), step=total/n;
    const posAt = s => { s=((s%total)+total)%total; let i=1; while(i<len.length-1 && len[i]<s) i++; const t=(s-len[i-1])/Math.max(1e-6,len[i]-len[i-1]); return [pts[i-1][0]+(pts[i][0]-pts[i-1][0])*t, pts[i-1][1]+(pts[i][1]-pts[i-1][1])*t]; };
    // one link: shoe body, twin ribs, end connectors, guide horn. -y is the ground side
    const w=c.tw, p=step;
    const linkG = fuse([ at(bx(p*.8,.03,w*.86),0,-.004,0), at(bx(p*.2,.03,w*.8),-p*.22,-.022,0), at(bx(p*.2,.03,w*.8),p*.2,-.022,0),
      at(cy(.017,.017,w*.97,8),-p*.46,.0,0,HP), at(bx(p*.5,.04,.045),p*.46,0,w*.46), at(bx(p*.5,.04,.045),p*.46,0,-w*.46),
      at(bx(p*.35,.075,.028),0,.045,.0), at(bx(p*.5,.022,.10),0,.018,w*.27), at(bx(p*.5,.022,.10),0,.018,-w*.27) ]);
    const padG = c.pads && fuse([ at(bx(p*.62,.02,w*.34),0,-.036,w*.21), at(bx(p*.62,.02,w*.34),0,-.036,-w*.21) ]);
    // wheel pieces (lathe axis +y = outboard)
    const R=c.wr;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe([[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*.105, tw/2+.0, Math.sin(a)*.105); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]].map(([r,y])=>[r*rk,y*rk]),18);
    const teeth=c.teeth||14, gs=new THREE.Shape(), r0=c.sp[2];
    for(let i=0;i<teeth;i++){ const a=i/teeth*PI*2, s=PI/teeth; [[-.62,r0-.035],[-.3,r0+.05],[.3,r0+.05],[.62,r0-.035]].forEach(([k,r],j)=>{ const q=a+k*s; (i||j)?gs.lineTo(Math.cos(q)*r,Math.sin(q)*r):gs.moveTo(Math.cos(q)*r,Math.sin(q)*r); }); }
    for(let i=0;i<7;i++){ const a=i/7*PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r0*.66,Math.sin(a)*r0*.66,.036,0,PI*2,true); gs.holes.push(h); }
    const gearG = new THREE.ExtrudeGeometry(gs,{depth:.035,bevelEnabled:false,curveSegments:8}); gearG.translate(0,0,-.0175);
    const sHubG = lathe([[r0*.86,-.02],[r0*.8,.0],[.17,.03],[.15,.075],[.11,.095],[.105,.115],[0,.12]],20);
    const ir=c.id[2], idG = lathe([[ir-.03,-.045],[ir,-.045],[ir,.045],[ir-.03,.045],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    SIDES.forEach(sd => {
      const z=sd*c.tz, face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,RUB,x,wy,z+sd*WO,undefined,face); put(tyreG,RUB,x,wy,z-sd*WO,undefined,face);
        put(discG,c.wm,x,wy,z+sd*WO,undefined,face); put(backG,c.wm,x,wy,z-sd*WO,undefined,face); put(discG,c.wm,x,wy,z-sd*WO,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*WO,undefined,face); put(hubG,c.wm,x,wy,z+sd*(inz+.008),undefined,face); put(boltG,STEEL,x,wy,z+sd*WO,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*(inz-.02),undefined,HP);
        beam([x,wy,z-sd*(inz+.09)],[x+.27,wy+.16,z-sd*(inz+.09)],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*(inz+.1),undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*(inz+.05)],[x+.33,wy+.42,z-sd*(inz+.05)],.035,STEEL,undefined,10);  // damper
      });
      [-gd,gd].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,+(gd*2-.02).toFixed(3),20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*(gd+.02),undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*(gd+.12),undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*io,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*io,undefined,k*HP); });
      put(cy(.055,.055,+(c.tw+.06).toFixed(3),12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); { const ax=z-sd*(c.tw/2+.01), k=c.drive==='front'?.3:-.3; beam([c.id[0],c.id[1],ax],[c.id[0]+k,c.id[1]+.06,ax],.11,.07,c.wm); }
      if(!c.noroll) c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115*rk,z-sd*c.rin,undefined,face); put(cy(.035*rk,.035*rk,.3,10),STEEL,x,c.ry-.115*rk,z-sd*(c.tw/2-.04),undefined,HP); });
    });
  }

  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  function tools2(g,x,y,z){ rod([x-.3,y+.03,z-.2],[x+.3,y+.03,z-.2],.016,WOOD,g); add(bx(.05,.03,.17),STEEL,x+.26,y+.035,z-.2,g); rod([x-.32,y+.028,z],[x+.32,y+.028,z],.013,STEEL,g); [-.2,.12].forEach(k=>add(bx(.03,.035,.3),STEEL,x+k,y+.02,z-.1,g)); }
  // =====================================================================
  // HULL: 5.8 m long, 2.85 m wide, roof at 1.7 m. Sharp nose, upright belt over the tracks, upper sides leaning in
  // =====================================================================
  const YR=1.7, YC=1.24, YB=.92, ZS=1.4, ZR=1.2, NX=2.8, NY=1.0, XR=1.72, SL=(YR-NY)/(NX-XR), GA=Math.atan(SL), RR=-2.78, glY=x=>NY+(NX-x)*SL, gx=y=>NX-(y-NY)/SL;
  extrude([[RR+.04,.66],[RR+.24,.4],[2.15,.4],[2.74,.88],[2.74,.98],[RR+.04,.98]],1.94,G,0,undefined,.012);
  solid([[RR+.03,YB,ZS],[2.62,YB,ZS],[2.72,YB,ZS-.05]],[[RR,NY,ZS],[2.7,NY,ZS],[NX,NY,ZS-.05]],G);
  solid([[RR,NY,ZS],[2.7,NY,ZS],[NX,NY,ZS-.05]],[[RR+.02,YC,ZS],[gx(YC)-.1,YC,ZS],[gx(YC),YC,ZS-.05]],G);
  solid([[RR+.02,YC,ZS],[gx(YC)-.1,YC,ZS],[gx(YC),YC,ZS-.05]],[[RR+.16,YR,ZR],[XR-.05,YR,ZR],[XR,YR,ZR-.05]],G);
  const cA=Math.atan((ZS-ZR)/(YR-YC)), sZ=y=>y<YC?ZS:ZS-(y-YC)*(ZS-ZR)/(YR-YC);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); if(y>YC) g.rotation.x=-sd*cA; return g; };
  SIDES.forEach(sd=>{ beam([RR+.02,YC,sd*ZS],[gx(YC)-.1,YC,sd*ZS],.014,.014,P1); beam([RR+.16,YR,sd*ZR],[XR-.05,YR,sd*ZR],.014,.014,P1); beam([XR,YR,sd*(ZR-.05)],[gx(YC),YC,sd*(ZS-.05)],.014,.014,P1); beam([gx(YC),YC,sd*(ZS-.05)],[NX,NY,sd*(ZS-.05)],.014,.014,P1); beam([RR+.02,YC,sd*ZS],[RR+.16,YR,sd*ZR],.014,.014,P1); });
  add(bx(.03,.03,2.7,.006),P1,NX-.008,NY,0); fuse([at(bx(.014,.012,2.3),XR,YR,0),at(bx(.014,.012,2.36),-.5,YR+.002,0)],P1); bolts(row(-1.1,1.1,15,z=>[XR-.06,YR+.004,z]).concat(row(-1.12,1.12,15,z=>[-.44,YR+.004,z])),'y',STEEL,undefined,.011);
  { const a=Math.atan2(.48,.59), F=group(2.46,.64,0); F.rotation.z=a; add(bx(.64,.026,1.78,.008),G,0,-.014,0,F); bolts(row(-.8,.8,10,z=>[.27,-.034,z]).concat(row(-.8,.8,10,z=>[-.26,-.034,z])),'y',STEEL,F); [-.42,.42].forEach(z=>{ add(bx(.2,.01,.26),P1,0,-.03,z,F); }); }
  // ---------- glacis: folded trim vane across the lower half, access plates, bow machine gun on the left ----------
  const GF=front(XR,YR,GA), LG=Math.hypot(NX-XR,YR-NY);
  add(bx(.62,.024,2.36,.008),P1,.88,.05,0,GF); fuse(row(-1.05,1.05,6,z=>at(bx(.58,.022,.035),.88,.072,z)).concat([.6,1.16].map(x=>at(bx(.03,.022,2.34),x,.072,0))),P1,GF);
  [-.95,-.32,.32,.95].forEach(z=>{ put(cy(.018,.018,.16,10),STEEL,1.2,.05,z,GF,HP); add(bx(.07,.06,.09),P1,1.13,.02,z,GF); add(bx(.07,.06,.07),P1,.62,.02,z,GF); }); add(bx(.5,.008,.36),TEAM,.88,.066,0,GF);
  SIDES.forEach(sd=>rod([.52,.085,sd*.74],[1.16,.085,sd*.5],.013,STEEL,GF));
  panel(.31,0,.62,.4,.78,G,GF); [.45,.8].forEach(z=>grab([.42,.02,z-.06],[.42,.02,z+.06],[0,.035,0],STEEL,GF)); panel(.31,0,-.06,.4,.36,G,GF); bolts(row(-1.15,1.15,14,z=>[.05,.004,z]),'y',STEEL,GF,.011);
  { const b=group(.3,.0,-.68,GF); put(cy(.21,.24,.07,26),G,0,.03,0,b); put(cy(.17,.17,.03,26),GAP,0,.06,0,b); bolts(Array.from({length:10},(_,i)=>[Math.cos(i*PI/5)*.192,.068,Math.sin(i*PI/5)*.192]),'y',STEEL,b,.011);
    put(new THREE.SphereGeometry(.14,20,12),GS,0,.02,0,b); const e=group(0,.07,0,b); e.rotation.z=GA; put(cy(.034,.034,.2,16),STEEL,.16,.02,0,e,0,0,HP); put(cy(.02,.02,.3,14),STEEL,.32,.02,0,e,0,0,HP); put(cy(.026,.026,.07,14),STEEL,.46,.02,0,e,0,0,HP); put(cy(.009,.009,.012,10),GAP,.498,.02,0,e,0,0,HP); put(cy(.018,.018,.02,12),GLASS,.13,.07,.05,e,0,0,HP); }
  SIDES.forEach(sd=>{ add(bx(.18,.08,.42,.012),P1,2.02,glY(2.02)+.025,sd*1.08); lampBox(2.02,glY(2.02)+.15,sd*1.08); add(bx(.08,.05,.07,.01),P1,2.2,glY(2.2)+.0,sd*1.3); add(bx(.012,.034,.05),AMB,2.243,glY(2.2)+.005,sd*1.3);
    hook(2.7,.78,sd*.62,1,P1); [1.6,RR+.28].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,YR+.028,sd*1.1,undefined,0,HP));
    cable([[1.66,YR-.05,sd*1.18],[1.74,YR+.08,sd*1.26],[1.74,YR+.16,sd*1.3]],.012,STEEL,undefined,12); add(bx(.035,.2,.13,.01),P1,1.74,YR+.24,sd*1.3); add(bx(.006,.17,.105),GLASS,1.72,YR+.24,sd*1.3);
    // track guards and flaps
    extrude([[RR+.02,.905],[2.45,.905],[2.78,.84],[2.79,.855],[2.46,.925],[RR+.02,.925]],.44,P1,sd*1.18,undefined,0); put(bx(.018,.24,.4),RUB,2.77,.74,sd*1.18,undefined,0,0,.15); put(bx(.018,.34,.4),RUB,RR+.03,.75,sd*1.18); });
  put(cy(.045,.045,.12,14),STEEL,2.76,.8,0,undefined,0,0,HP); add(bx(.1,.15,.22,.02),P1,2.68,.79,0);
  // ---------- roof: driver right, bow gunner left, commander's cupola between and behind, engine louvres left ----------
  hatch(1.36,YR,.68,.26,G,undefined,PI*.7); [-.6,0,.6].forEach(a=>scope(1.36+Math.cos(a)*.38,YR,.68+Math.sin(a)*.38,a,P1,undefined,.15));
  hatch(1.36,YR,-.7,.24,G,undefined,PI*1.3); [-.5,.2].forEach(a=>scope(1.36+Math.cos(a)*.36,YR,-.7+Math.sin(a)*.36,a,P1,undefined,.14));
  { const C=group(.86,YR,-.02); put(cy(.34,.38,.14,32),GS,0,.07,0,C); hatch(-.02,.13,0,.23,G,C,PI); for(let i=0;i<6;i++){ const a=-1.75+i*.7; scope(Math.cos(a)*.32,.12,Math.sin(a)*.32,a,P1,C,.12); } }
  grille(.52,YR,-.74,.56,.72,11,G); grille(-.1,YR,-.74,.5,.72,10,G); panel(-.12,YR,-.14,.5,.36,G); put(cy(.065,.07,.03,18),P1,.88,YR+.012,-.6); put(cy(.055,.06,.03,18),P1,.88,YR+.012,-.86);
  // troop compartment: two long hatches a side by side, the right one carries the recognition cloth
  SIDES.forEach(sd=>{ const x=-1.42, z=sd*.52; add(bx(1.36,.012,.86),GAP,x,YR+.005,z); add(bx(1.32,.04,.82,.01),G,x,YR+.024,z); fuse([-.46,0,.46].map(k=>at(bx(.05,.016,.72),x+k,YR+.05,z)),P1); fuse([-.46,0,.46].map(k=>at(cy(.022,.022,.16,10),x+k,YR+.035,z+sd*.43,0,0,HP)),STEEL); grab([x-.08,YR+.045,sd*.18],[x+.08,YR+.045,sd*.18],[0,.035,0],STEEL);
    bolts(row(-.58,.58,6,k=>[x+k,YR+.047,z+sd*.36]),'y',STEEL,undefined,.01); [-.38,.38].forEach(k=>scope(x+k,YR,sd*1.06,sd*HP,P1,undefined,.13)); smoke(-2.36,YR+.1,sd*.98,sd*.12,3,1,P1); });
  add(bx(.38,.01,.6),TEAM,-1.19,YR+.05,.52); add(bx(.38,.01,.6),TEAM,-1.65,YR+.05,.52);
  put(lathe([[.13,0],[.13,.03],[.09,.04],[.09,.07],[.15,.075],[.15,.095],[.09,.12],[0,.125]],24),P1,-2.36,YR,0); roll(-2.38,YR+.105,-.5,.62,.1,BAG); add(bx(.3,.15,.44,.03),NET,-2.38,YR+.07,.48); [.36,.6].forEach(z=>add(bx(.315,.158,.03),RUB,-2.38,YR+.072,z));
  whip(-2.5,YR,-1.06,2.1); whip(-.42,YR,-1.08,1.6);
  // ---------- leaning upper sides and belt ----------
  SIDES.forEach(sd=>{ const o=sd, P=(x,y,k=.03)=>[x,y,sd*(sZ(y)+k)];
    // T-shaped firing ports: vision slit over a round plug
    [-.95,-1.9].forEach(x=>{ const S=side(x,1.48,sd); add(bx(.3,.085,.05,.01),P1,0,.1,o*.016,S); add(bx(.21,.036,.01),GLASS,0,.1,o*.043,S); add(bx(.1,.2,.035,.008),P1,0,-.04,o*.01,S); put(cy(.046,.05,.04,18),P1,0,-.08,o*.03,S,o*HP); put(cy(.024,.024,.05,12),STEEL,0,-.08,o*.045,S,o*HP); bolts([-.12,.12].map(k=>[k,.1,o*.04]),'z',STEEL,S,.009); });
    bolts(row(-2.5,1.75,24,x=>P(x,YR-.04,.001)),'z',STEEL,undefined,.01); bolts(row(-2.6,2.1,26,x=>[x,1.185,sd*(ZS+.002)]),'z',STEEL,undefined,.01); fuse([1.0,-.5,-2.38].map(x=>at(bx(.012,.48,.008),x,(YR+YC)/2,sd*((ZS+ZR)/2+.002),-sd*cA)),P1);
    [1.52,-2.5].forEach(x=>grab([-.1,0,0],[.1,0,0],[0,0,o*.045],STEEL,side(x,1.6,sd)));
    add(bx(5.36,.07,.022),TEAM,-.05,1.075,sd*(ZS+.004)); fuse([at(bx(5.3,.012,.012),-.06,1.13,sd*ZS)],P1);
    if(sd<0){ // exhaust and cooling outlet beside the engine
      const S=side(.22,1.47,sd); add(bx(.98,.32,.05,.01),P1,0,0,o*.02,S); add(bx(.88,.24,.012),SOOT,0,0,o*.047,S); for(let k=0;k<10;k++) put(bx(.03,.24,.04),P1,-.4+k*.089,0,o*.055,S,0,-.5); bolts(row(-.44,.44,6,k=>[k,.14,o*.046]).concat(row(-.44,.44,6,k=>[k,-.14,o*.046])),'z',STEEL,S,.011); put(cy(.05,.05,.14,16),SOOT,.62,.0,o*.05,S,HP); put(cy(.04,.04,.012,16),GAP,.62,0,o*.122,S,HP);
      const R=side(-1.42,1.3,sd); rod([-.52,0,o*.04],[.42,0,o*.04],.016,WOOD,R); add(bx(.24,.13,.012),STEEL,.5,0,o*.04,R); [-.3,.25].forEach(x=>add(bx(.03,.06,.05),STEEL,x,0,o*.02,R)); }
    else { const L=side(.55,1.46,sd); add(bx(.7,.3,.13,.014),G,0,0,o*.055,L); add(bx(.72,.024,.145,.006),P1,0,.15,o*.055,L); fuse([-.22,.22].map(k=>at(bx(.03,.08,.014),k,.1,o*.126)),STEEL,L); fuse([-.08,.03].map(y=>at(bx(.62,.012,.008),0,y,o*.121)),G,L);
      towCable([P(.1,1.58),P(-.2,1.38),P(-.9,1.32),P(-1.6,1.31),P(-2.2,1.36)]); [-.2,-1.1,-2.15].forEach((x,i)=>add(bx(.03,.07,.06),STEEL,0,0,.02,side(x,i<2?1.34:1.35,sd))); rod([1.65,1.4,sd*1.35],[1.0,1.4,sd*1.35],.013,STEEL); [1.55,1.1].forEach(x=>add(bx(.03,.05,.05),STEEL,x,1.4,sd*1.335)); }
    number('362',0,.02,o*.004,sd,side(-1.42,1.475,sd),.2); });
  // ---------- side skirts: short plates with a rubber hem just over the wheels ----------
  SIDES.forEach(sd=>{ for(let i=0;i<6;i++){ const x=2.03-i*.88; add(bx(.865,.17,.016,.005),P1,x,.865,sd*1.425); fuse([-.28,.28].map(k=>at(bx(.02,.15,.01),x+k,.865,sd*1.436)),P1); bolts(row(-.38,.38,5,v=>[x+v,.93,sd*1.437]),'z',STEEL,undefined,.011); add(bx(.855,.06,.012),RUB,x,.76,sd*1.423); }
    fuse(row(2.3,-2.6,8,x=>at(bx(.03,.05,.07),x,.94,sd*1.402)),P1); });
  // ---------- stern: twin doors with ports, step, bins, lamps ----------
  { const x=RR; add(bx(.02,.96,1.36),GAP,x+.02,1.1,0); SIDES.forEach(sd=>{ const z=sd*.335; add(bx(.07,.92,.645,.012),G,x+.0,1.1,z); fuse([.72,1.44].map(y=>at(bx(.02,.045,.55),x-.042,y,z)),P1); [.82,1.36].forEach(y=>{ put(cy(.026,.026,.16,12),STEEL,x-.03,y,sd*.68); add(bx(.03,.06,.2),P1,x-.04,y,sd*.58); });
      put(cy(.07,.08,.03,20),P1,x-.045,1.2,z,undefined,0,0,HP); put(cy(.03,.03,.04,14),STEEL,x-.065,1.2,z,undefined,0,0,HP); add(bx(.05,.08,.2,.01),P1,x-.05,1.34,z); add(bx(.01,.034,.14),GLASS,x-.078,1.34,z); rod([x-.07,.92,sd*.09],[x-.07,1.12,sd*.09],.013,STEEL); [.92,1.12].forEach(y=>add(bx(.05,.028,.028),STEEL,x-.05,y,sd*.09));
      add(bx(.16,.34,.42,.016),G,x-.04,1.12,sd*1.0); add(bx(.18,.022,.44,.005),P1,x-.04,1.3,sd*1.0); fuse([-.12,.12].map(k=>at(bx(.014,.07,.028),x-.126,1.24,sd*1.0+k)),STEEL); fuse([1.03,1.13].map(y=>at(bx(.01,.012,.36),x-.123,y,sd*1.0)),P1);
      add(bx(.05,.09,.2,.01),P1,x+.05,1.42,sd*1.06); add(bx(.012,.055,.07),TAIL,x+.022,1.42,sd*1.11); add(bx(.012,.055,.06),AMB,x+.022,1.42,sd*1.02); hook(x+.03,.62,sd*.74,-1,P1); });
    add(bx(.16,.03,1.0,.006),P1,x-.03,.58,0); fuse([-.36,.36].map(z=>at(bx(.12,.12,.03),x+.02,.59,z)),P1); bolts(row(-1.05,1.05,12,z=>[x+.12,1.6,z]),'x',STEEL); put(cy(.045,.045,.14,14),STEEL,x+.02,.48,0,undefined,0,0,HP); }
  runningGear({drive:'front',tz:1.18,tw:.36,pitch:.14,wr:.335,tyre:.11,wo:.08,gd:.095,io:.075,rk:.75,wx:[1.52,.72,-.08,-.88,-1.68],id:[-2.36,.55,.24],sp:[2.28,.62,.235],rr:[.72,-.08,-.88],noroll:true,ry:.752,rin:.05,sag:.01,wm:W,bolts:8,ribs:6,teeth:12,pads:true});
  // =====================================================================
  // GUN CUPOLA: low turning ring with its own hatch, 12.7 mm M2 on a cradle beside the gunner's sight
  // =====================================================================
  const T=group(.36,1.7,.62);
  put(cy(.42,.46,.07,36),GS,0,.035,0,T); put(cy(.4,.4,.05,36),GAP,0,.085,0,T); put(cy(.41,.42,.07,36),GS,0,.14,0,T); bolts(Array.from({length:14},(_,i)=>[Math.cos(i*PI/7)*.435,.074,Math.sin(i*PI/7)*.435]),'y',STEEL,T,.01);
  hatch(-.12,.17,0,.23,G,T,PI); [-2.1,-1.3,1.3,2.1].forEach(a=>scope(Math.cos(a)*.35,.17,Math.sin(a)*.35,a,P1,T,.11));
  add(bx(.2,.14,.16,.014),P1,.26,.235,.2,T); add(bx(.012,.075,.1),GLASS,.362,.245,.2,T); add(bx(.23,.012,.18),P1,.27,.31,.2,T);
  add(bx(.24,.05,.2,.01),P1,.27,.195,-.02,T); [-.075,.075].forEach(k=>extrude([[-.1,0],[.1,0],[.05,.22],[-.05,.22]],.018,P1,k-.02,T,0).position.set(.29,.2,k-.02)); put(cy(.022,.022,.2,12),STEEL,.29,.39,-.02,T,HP);
  SIDES.forEach(sd=>{ block([[.44,sd*.14],[.4,sd*.36],[.375,sd*.355],[.41,sd*.14]],[[.4,sd*.14],[.36,sd*.34],[.335,sd*.335],[.37,sd*.14]],.13,.5,G,T); bolts([.2,.44].flatMap(y=>[.18,.31].map(z=>[.425-(y-.13)*.1-(z-.14)*.18,y,sd*z])),'x',STEEL,T,.012); rod([.36,.36,sd*.28],[.12,.17,sd*.3],.01,STEEL,T,6); });
  const GN=group(.29,.4,-.02,T); m2(GN,P1,-1); put(cy(.018,.018,.16,12),STEEL,0,-.02,0,GN,HP); add(bx(.3,.03,.1,.006),P1,-.02,-.08,0,GN); rod([.02,-.08,.0],[.34,-.045,.0],.016,STEEL,GN);
  JG.project();
}});
