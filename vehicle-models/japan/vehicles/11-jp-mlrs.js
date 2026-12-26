// JGSDF M270 multiple launch rocket system: low tracked carrier, wedge-nosed armoured cab across the front, box launcher with two six-tube pods behind.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-mlrs', nation:'Japan', name:'M270 MLRS', role:'Long-range rocket artillery — twelve 227 mm rockets in two pods', build(K){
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
    const top = [[idl.x,idl.y+idl.r], ...(c.ride||c.rr).map(x=>[x,c.ry+OFF]), [spr.x,spr.y+spr.r]];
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
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115*rk,z-sd*c.rin,undefined,face); put(cy(.035*rk,.035*rk,.3,10),STEEL,x,c.ry-.115*rk,z-sd*(c.tw/2-.04),undefined,HP); });
    });
  }
  // ---------- fittings ----------
  // round crew hatch with hinge, handle, locking bolts
  function hatch(x,y,z,r,mat,par,hinge=PI){
    put(cy(r+.045,r+.06,.05,28),mat,x,y+.02,z,par); put(lathe([[r,0],[r,.03],[r-.03,.05],[0,.062]],28),mat,x,y+.04,z,par);
    const hx=Math.cos(hinge), hz=Math.sin(hinge); put(bx(.1,.05,.18,.012),mat,x+hx*(r+.03),y+.06,z+hz*(r+.03),par,0,-hinge,0); put(cy(.016,.016,.2,8),STEEL,x+hx*(r+.07),y+.075,z+hz*(r+.07),par,HP,0,-hinge);
    grab([x-.06,y+.095,z-.07],[x-.06,y+.095,z+.07],[0,.03,0],STEEL,par);
    bolts(Array.from({length:10},(_,i)=>[x+Math.cos(i*PI/5)*(r+.03),y+.047,z+Math.sin(i*PI/5)*(r+.03)]),'y',STEEL,par,.01);
  }
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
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
  function lampBox(x,y,z){ // twin headlamps in an open steel box guard
    add(bx(.14,.035,.4,.008),P1,x-.02,y-.085,z); [-.09,.09].forEach(k=>{ put(lathe([[0,-.07],[.045,-.065],[.07,-.02],[.074,.03],[.068,.034]],18),P1,x,y,z+k,undefined,0,0,-HP); put(cy(.066,.066,.012,18),k<0?LAMP:DARK,x+.027,y,z+k,undefined,0,0,HP); });
    const L=[]; [-.2,0,.2].forEach(k=>{ L.push(rodAt(V(x+.08,y-.1,z+k),V(x+.08,y+.09,z+k),.008,6),rodAt(V(x+.08,y+.09,z+k),V(x-.09,y+.09,z+k),.008,6),rodAt(V(x-.09,y+.09,z+k),V(x-.09,y-.1,z+k),.008,6)); }); [[.08,.09],[-.09,.09],[.08,0]].forEach(([a,b])=>L.push(rodAt(V(x+a,y+b,z-.2),V(x+a,y+b,z+.2),.008,6))); fuse(L,STEEL); }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
  // flat-bar cage: thin horizontal slats on posts between plan points
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function light(x,y,z,sd,mat,par,cover){ // headlamp in a wire guard
    put(lathe([[0,-.08],[.05,-.075],[.078,-.03],[.082,.03],[.076,.034]],18),mat,x,y,z,par,0,0,-HP); put(cy(.074,.074,.012,18),cover?DARK:LAMP,x+.028,y,z,par,0,0,HP);
    add(bx(.05,.1,.04),STEEL,x-.02,y-.1,z,par);
    const pts=[]; [-.1,.1].forEach(k=>pts.push(rodAt(V(x+.05,y-.14,z+k),V(x+.09,y+.07,z+k),.008,6),rodAt(V(x+.09,y+.07,z+k),V(x-.06,y+.11,z+k),.008,6),rodAt(V(x-.06,y+.11,z+k),V(x-.09,y-.13,z+k),.008,6)));
    pts.push(rodAt(V(x+.09,y+.07,z-.1),V(x+.09,y+.07,z+.1),.008,6),rodAt(V(x+.075,y-.03,z-.1),V(x+.075,y-.03,z+.1),.008,6),rodAt(V(x-.06,y+.11,z-.1),V(x-.06,y+.11,z+.1),.008,6));
    fuse(pts,STEEL,par);
  }
  // =====================================================================
  // surface frame: local +z points away from the plate (heading ry), y runs up it, tilt leans the plate back
  const face = (x,y,z,ry,tilt,par) => { const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(-(tilt||0),ry,0); return g; };
  const outward = sd => sd>0 ? 0 : Math.PI;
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
  // upright louvred intake on a face frame
  function louvre(g,w,h,n,mat,x=0,y=0){
    add(bx(w,h,.012),GAP,x,y,.004,g); fuse([at(bx(w+.04,.03,.034),x,y+h/2,.014),at(bx(w+.04,.03,.034),x,y-h/2,.014),at(bx(.03,h,.034),x-w/2,y,.014),at(bx(.03,h,.034),x+w/2,y,.014)],mat,g);
    for(let i=0;i<n;i++) put(bx(w-.03,.007,+(h/n*.8).toFixed(4)),mat,x,y-h/2+h*(i+.5)/n,.016,g,.75);
  }
  // =====================================================================
  // CARRIER: 6.9 m, shallow tub between the tracks, flat deck, six small road wheels, front drive
  // =====================================================================
  const DK=1.2, RR=-3.2, HW=1.44;
  extrude([[RR,.7],[RR+.2,.46],[2.5,.46],[3.1,.8],[3.16,1.02],[RR,1.02]],1.94,G,0,undefined,.012);
  extrude([[RR,.99],[3.12,.99],[3.12,DK],[RR,DK]],HW*2,G,0,undefined,.01);
  SIDES.forEach(sd=>{
    extrude([[3.08,.99],[3.3,.965],[3.42,.86],[3.45,.72],[3.463,.724],[3.435,.87],[3.31,.985],[3.08,1.01]],.5,P1,sd*1.18,undefined,0); put(bx(.02,.24,.46),RUB,3.45,.62,sd*1.18,undefined,0,0,.06); put(bx(.02,.4,.48),RUB,RR-.006,.82,sd*1.2);
    [2.6,1.6,.6,-.4,-1.4,-2.4].forEach(x=>add(bx(.02,.08,.36),P1,x,.955,sd*1.2)); hook(3.2,.78,sd*.66,1,P1); hook(RR,.68,sd*.7,-1,P1);
    add(bx(6.24,.066,.012),TEAM,-.04,1.06,sd*(HW+.004)); bolts(row(-3.05,2.95,22,x=>[x,1.145,sd*HW]),'z',STEEL,undefined,.011); });
  put(cy(.05,.05,.16,14),STEEL,3.2,.66,0,undefined,0,0,HP);
  { const a=Math.atan(.34/.6), F=group(2.8,.63,0); F.rotation.z=a; add(bx(.62,.03,1.74,.008),G,0,-.014,0,F); bolts(row(-.78,.78,9,z=>[.26,-.032,z]).concat(row(-.78,.78,9,z=>[-.26,-.032,z])),'y',STEEL,F); }
  // =====================================================================
  // CAB: aluminium armour, three crew abreast; short upright chin, long raked screen under raised louvred shutters
  // =====================================================================
  const CB=1.42, CR=2.52, W0=1.4, W1=1.24, WY=1.5, NX=3.34, WX=3.42, TX=2.56, WA=Math.atan((WX-TX)/(CR-WY));   // WA = rake of the screen from upright
  block(mir([[NX,1.34],[CB,1.34]]),mir([[WX,W0],[CB,W0]]),1.06,WY,G); block(mir([[WX,W0],[CB,W0]]),mir([[TX,W1],[CB+.04,W1]]),WY,CR,G);
  add(bx(.05,.05,2.8,.008),P1,WX-.0,WY,0); SIDES.forEach(sd=>{ beam([WX,WY,sd*W0],[TX,CR,sd*W1],.03,.03,P1); beam([TX,CR,sd*W1],[CB+.04,CR,sd*W1],.02,.02,P1); beam([WX,WY,sd*W0],[CB,WY,sd*W0],.016,.016,P1); beam([CB,WY,sd*W0],[CB+.04,CR,sd*W1],.02,.02,P1); }); add(bx(.02,.02,W1*2),P1,TX,CR,0);
  // screen: three armoured windows with frames, wipers, shutters hinged up over the roof edge
  { const S=face((WX+TX)/2,(WY+CR)/2,0,HP,WA); [[-.78,.66],[0,.7],[.78,.66]].forEach(([z,w],i)=>{ add(bx(w+.06,.62,.05,.01),P1,z,.17,.012,S); add(bx(w-.04,.52,.012),GAP,z,.17,.036,S); add(bx(w-.08,.47,.014),GLASS,z,.17,.04,S); bolts(row(-w/2+.02,w/2-.02,5,k=>[z+k,.46,.04]).concat(row(-w/2+.02,w/2-.02,5,k=>[z+k,-.12,.04])),'z',STEEL,S,.011);
      rod([z-.12,-.13,.055],[z+.1,.22,.055],.008,DARK,S); add(bx(.012,.36,.014),RUB,z+.1,.2,.054,S); put(cy(.022,.022,.05,12),DARK,z-.12,-.13,.05,S,HP);
      // shutter: slatted armour leaf held open on two stays
      const H=group(z,.69,.035,S); H.rotation.x=WA-HP; add(bx(w+.04,.03,.03),STEEL,0,0,0,H); [-1,1].forEach(k=>add(bx(.035,.44,.03),P1,k*(w/2),.23,0,H)); add(bx(w+.03,.035,.03),P1,0,.44,0,H); for(let j=0;j<5;j++) put(bx(w-.03,.062,.012),G,0,.06+j*.076,0,H,.5); [-.2,.2].forEach(k=>put(cy(.018,.018,.12,10),STEEL,k,-.005,.012,H,0,0,HP)); [-1,1].forEach(k=>add(bx(.05,.05,.07),RUB,k*(w/2),.4,-.03,H)); });
    // lower brow: bolted armour band, grab rails, recognition panel strips
    add(bx(2.5,.3,.025,.006),G,0,-.42,.008,S); bolts(row(-1.18,1.18,12,x=>[x,-.31,.024]).concat(row(-1.18,1.18,12,x=>[x,-.53,.024])),'z',STEEL,S,.012); SIDES.forEach(k=>{ grab([k*.95-.16,-.42,.02],[k*.95+.16,-.42,.02],[0,0,.05],STEEL,S); }); }
  // chin: headlamp clusters, louvred intake, tow cable, generic number
  SIDES.forEach(sd=>{ lampBox(3.47,1.38,sd*1.06); add(bx(.2,.05,.44,.01),P1,3.4,1.27,sd*1.06); add(bx(.05,.06,.08,.01),P1,3.4,1.42,sd*1.32); add(bx(.012,.035,.055),AMB,3.43,1.42,sd*1.32); });
  { const g=face(3.385,1.27,0,HP,-.17); add(bx(1.0,.26,.012),GAP,0,0,.004,g); for(let i=0;i<5;i++) put(bx(.98,.045,.01),G,0,-.1+i*.05,.018,g,-.5); fuse([at(bx(1.05,.03,.04),0,.14,.014),at(bx(1.05,.03,.04),0,-.14,.014),at(bx(.03,.3,.04),-.51,0,.014),at(bx(.03,.3,.04),.51,0,.014),at(bx(.025,.27,.036),0,0,.014)],G,g); }
  cable([[3.36,1.14,-.8],[3.42,1.05,-.4],[3.42,1.04,.3],[3.36,1.12,.8]],.017,ROPE,undefined,30);
  // doors: window under a hinged shutter, hinges, lever, step, mirror
  const LEAN=Math.atan((W0-W1)/(CR-WY));
  SIDES.forEach(sd=>{ const g=face(2.12,2.0,sd*(W0-(W0-W1)*(2.0-WY)/(CR-WY)),outward(sd),LEAN), f=sd;
    add(bx(1.0,.95,.012),GAP,-.06*f,-.0,.002,g); add(bx(.97,.92,.035,.01),G,-.06*f,0,.014,g); add(bx(.5,.4,.03,.008),P1,.1*f,.18,.036,g); add(bx(.4,.3,.014),GLASS,.1*f,.18,.05,g); fuse([0,1,2,3,4].map(i=>at(bx(.42,.035,.01),.1*f,.05+i*.065,.064,.5)),G,g); bolts([-.2,0,.2].flatMap(k=>[[.1*f+k,.365,.05],[.1*f+k,-.005,.05]]),'z',STEEL,g,.01);
    fuse([.3,-.3].map(y=>at(cy(.024,.024,.16,12),.45*f,y,.036)),STEEL,g); fuse([at(cy(.028,.028,.05,12),-.4*f,-.1,.05,HP),at(bx(.17,.026,.016),-.33*f,-.1,.076)],STEEL,g); fuse([at(bx(.8,.02,.012),-.06*f,-.2,.034),at(bx(.8,.02,.012),-.06*f,-.4,.034)],G,g); number('351',-.1*f,-.3,.04,1,g,.15);
    grab([-.58*f,-.3,.0],[-.58*f,.3,0],[0,0,.06],STEEL,g);
    fuse([at(bx(.46,.025,.16),2.15,1.02,sd*1.5),at(bx(.03,.14,.03),1.95,1.08,sd*1.46),at(bx(.03,.14,.03),2.35,1.08,sd*1.46)],P1);
    rod([2.78,2.2,sd*1.25],[2.94,2.28,sd*1.55],.012,STEEL); rod([2.86,1.94,sd*1.3],[2.94,2.0,sd*1.55],.012,STEEL); rod([2.94,1.94,sd*1.55],[2.94,2.34,sd*1.55],.011,STEEL); add(bx(.04,.32,.18,.014),DARK,2.95,2.14,sd*1.55); add(bx(.006,.28,.15),GLASS,2.927,2.14,sd*1.55); });
  // roof: hatch, ventilator, recognition panels, aerials
  hatch(1.77,CR-.005,.62,.26,G,undefined,PI); panel(1.78,CR,-.62,.5,.62,G); put(lathe([[.14,0],[.14,.04],[.1,.05],[.1,.08],[.16,.085],[.16,.11],[.1,.13],[0,.135]],24),P1,1.78,CR+.015,-.62);
  add(bx(.54,.012,.46),TEAM,1.78,CR+.006,0); SIDES.forEach(sd=>{ whip(1.56,CR-.005,sd*1.1,sd>0?1.7:2.0); [1.62,2.0].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,CR+.03,sd*1.12,undefined,0,HP)); }); bolts(row(1.55,2.45,7,x=>[x,CR+.004,1.18]).concat(row(1.55,2.45,7,x=>[x,CR+.004,-1.18])),'y',STEEL,undefined,.011);
  // engine bay behind and beneath the cab: louvred side housings, exhaust, coolant fillers
  add(bx(.44,.5,2.5,.02),G,1.2,1.44,0); grille(1.18,1.69,0,.32,2.3,6,G); SIDES.forEach(sd=>{ const g=face(1.18,1.46,sd*1.25,outward(sd),0); louvre(g,.34,.36,7,G); });
  { put(cy(.075,.075,.5,20),SOOT,1.06,1.9,-1.05); put(cy(.095,.095,.36,20),P1,1.06,1.88,-1.05); put(cy(.06,.06,.012,18),GAP,1.06,2.152,-1.05); }
  // rear deck: tread strips, lockers, rear plate
  SIDES.forEach(sd=>{ for(let i=0;i<4;i++){ const x=.42-i*.98; add(bx(.92,.012,.3),P1,x,DK+.004,sd*1.25); fuse(row(-.4,.4,7,k=>at(bx(.05,.006,.24),x+k,DK+.012,sd*1.25)),P1); bolts(row(-.42,.42,4,k=>[x+k,DK+.008,sd*1.41]),'y',STEEL,undefined,.01); } });
  { const g=face(RR,1.0,0,-HP,0); [-.42,.42].forEach(z=>door(g,.7,.34,G,z,0)); SIDES.forEach(k=>{ locker(g,.42,.34,.16,G,k*1.1,-.02); add(bx(.2,.09,.05,.01),P1,k*1.28,.26-.05,.02,g); put(cy(.03,.03,.014,14),TAIL,k*1.32,.21,.05,g,HP); put(cy(.03,.03,.014,14),LAMP,k*1.24,.21,.05,g,HP); }); }

  runningGear({drive:'front',tz:1.2,tw:.5,pitch:.15,wr:.3,tyre:.15,wo:.105,gd:.13,io:.11,rk:.75,wx:[2.02,1.18,.34,-.5,-1.34,-2.16],id:[-2.8,.6,.25],sp:[2.74,.67,.24],rr:[1.6,-.1,-1.75],ry:.83,rin:.07,sag:.02,wm:W,bolts:8,ribs:6,teeth:12,pads:true});

  // =====================================================================
  // LAUNCHER: turntable with side beams, armoured cage open in front, a sealed six-tube pod in each half
  // =====================================================================
  const T=group(-1.35,1.2,0), PX=-1.62, PY=.24;
  put(cy(1.0,1.03,.06,48),P1,0,.03,0,T); put(cy(.95,.95,.06,48),STEEL,0,.06,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*.98,.065,Math.sin(i*PI/14)*.98]),'y',STEEL,T,.013);
  extrude([[-1.7,.07],[1.7,.07],[1.8,.12],[1.8,.17],[-1.7,.19]],1.5,G,0,T,.012);
  SIDES.forEach(s=>{ extrude([[-1.86,.07],[-1.1,.07],[-1.42,.36],[-1.8,.36],[-1.86,.3]],.09,G,s*.82,T,.01); put(cy(.1,.1,.06,24),STEEL,PX,PY,s*.89,T,HP); bolts(Array.from({length:6},(_,i)=>[PX+Math.cos(i*PI/3)*.08,PY+Math.sin(i*PI/3)*.08,s*.925]),'z',STEEL,T,.01);
    put(cy(.075,.075,1.5,20),P1,.7,.215,s*.55,T,0,0,HP); put(cy(.048,.048,.5,18),LAMP,-.3,.215,s*.55,T,0,0,HP); add(bx(.16,.14,.18,.012),P1,1.5,.2,s*.55,T); add(bx(.16,.14,.18,.012),P1,-.58,.2,s*.55,T); add(bx(.16,.13,.22,.01),P1,1.6,.2,s*1.0,T); add(bx(.5,.06,.4,.01),P1,1.5,.14,s*.9,T); add(bx(.17,.02,.24),RUB,1.6,.27,s*1.0,T); });
  const B=group(PX,PY,0,T);
  const X0=-.3, X1=3.86, BL=X1-X0, XC=(X0+X1)/2, Y0=.045, Y1=1.12, ZO=1.46, PH=.86, PW=1.2, PB0=Y0+.05, cy0=PB0+PH/2;
  // cage: floor, roof cover, side armour leaning back at the muzzle end, centre web
  add(bx(BL,.04,ZO*2-.04),G,XC,Y0+.02,0,B); add(bx(BL-.34,.04,ZO*2-.3),G,XC-.17,Y1-.02,0,B); add(bx(BL-.3,PH+.06,.05),P1,XC-.12,cy0,0,B);
  SIDES.forEach(s=>{ const z=s*(ZO-.03); extrude([[X0,Y0],[X1-.02,Y0],[X1-.34,Y1-.16],[X0,Y1-.16]],.05,G,z,B,0); 
    { const P=(x,y,zz)=>[x,y,s*zz], a=P(X0,Y1-.16,ZO-.005), b=P(X1-.34,Y1-.16,ZO-.005), c=P(X1-.34,Y1,ZO-.16), d=P(X0,Y1,ZO-.16); block([[X0,s*(ZO-.05)],[X1-.34,s*(ZO-.05)],[X1-.34,s*(ZO-.005)],[X0,s*(ZO-.005)]],[[X0,s*(ZO-.22)],[X1-.34,s*(ZO-.22)],[X1-.34,s*(ZO-.16)],[X0,s*(ZO-.16)]],Y1-.16,Y1,G,B); beam(a,b,.02,.02,P1,B); beam(d,c,.02,.02,P1,B); }
    // pressed panels, posts, hinged access doors, handrails, tie-downs
    const F=face(0,0,s*(ZO-.005),outward(s),0,B), f=s; [[.2,.8],[1.06,.84],[1.95,.84],[2.82,.8]].forEach(([x,w],i)=>{ add(bx(w+.02,.72,.008),GAP,x*f,.5,.002,F); add(bx(w,.7,.022,.005),G,x*f,.5,.01,F); if(i===1||i===2) fuse([-.3,.3].map(k=>at(bx(.026,.64,.012),(x+k)*f,.5,.026)).concat([at(bx(w-.1,.026,.012),x*f,.5,.026)]),G,F); else { beam([(x-w/2+.06)*f,.2,.024],[(x+w/2-.06)*f,.8,.024],.03,.014,G,F); beam([(x-w/2+.06)*f,.8,.024],[(x+w/2-.06)*f,.2,.024],.03,.014,G,F); } bolts([-.42,-.2,.2,.42].flatMap(k=>[[(x+k*w*1.08)*f,.81,.024],[(x+k*w*1.08)*f,.19,.024]]),'z',STEEL,F,.011); });
    fuse([-.24,.63,1.505,2.39,3.27].map(x=>at(bx(.05,.88,.05),x*f,.5,.022)),P1,F); add(bx(BL-.1,.06,.05,.006),P1,(XC-.02)*f,.085,.02,F); add(bx(BL-.5,.05,.05,.006),P1,(XC-.2)*f,.93,.02,F);
    [.63,2.39].forEach(x=>put(tor(.045,.013,6,14),STEEL,x*f,1.0,.05,F,0,HP)); beam([X1-.05,Y0+.04,s*ZO],[X1-.35,Y1-.18,s*ZO],.05,.045,P1,B);
    // roof plates, rails, eyes, hoist boom housings
    const zr=s*.68; [[.28,.98],[1.32,.98],[2.98,.84]].forEach(([x,l])=>{ panel(x,Y1,zr,l,1.1,G,B); [-.3,.3].forEach(k=>grab([x+k,Y1+.02,zr+s*.42-.07],[x+k,Y1+.02,zr+s*.42+.07],[0,.04,0],STEEL,B)); }); add(bx(.62,.012,1.12),TEAM,2.2,Y1+.004,zr,B); fuse([-.2,.2].map(k=>at(bx(.024,.008,1.12),2.2+k,Y1+.012,zr)),RUB,B);
    [-.18,1.83,3.44].forEach(x=>put(tor(.045,.014,6,14),STEEL,x,Y1+.045,s*1.24,B));
    add(bx(3.7,.03,.07,.006),P1,1.7,Y1+.012,s*.05,B); add(bx(.5,.12,.13,.012),G,3.48,Y1+.045,zr,B); put(cy(.06,.06,.1,18),STEEL,3.68,Y1+.02,zr,B,HP); put(tor(.045,.013,7,14,PI*1.5),STEEL,3.68,Y1-.085,zr,B); rod([3.68,Y1-.045,zr],[3.68,Y1+.0,zr],.01,STEEL,B); bolts([3.3,3.44,3.58].map(x=>[x,Y1+.108,zr]),'y',STEEL,B,.011); });
  // ---------- pods: ribbed glass-fibre tubes in a light frame, domed covers in front, flat ones behind ----------
  const POD=paint(0x5d5b48), COV=paint(0x6d6952,{flatShading:false}), RT=.158, dome=lathe([[.146,0],[.142,.01],[.11,.032],[.06,.046],[0,.05]],24), rim=lathe([[.176,-.02],[.172,.02],[.146,.02],[.146,-.02]],24), tubeG=cy(.158,.158,.5,24);
  SIDES.forEach(s=>{ const pz=s*.735, E=X1-.2;
    add(bx(E-X0-.42,PH-.04,PW-.04,.02),POD,(X0+E)/2-.17,cy0,pz,B);
    // frame at the muzzle, end bulkhead, corner rails
    fuse([at(bx(.05,.05,PW),E-.04,PB0+.025,pz),at(bx(.05,.05,PW),E-.04,PB0+PH-.025,pz),at(bx(.05,PH,.045),E-.04,cy0,pz-PW/2+.022),at(bx(.05,PH,.045),E-.04,cy0,pz+PW/2-.022),at(bx(.05,.035,PW),E-.05,cy0,pz),...[-1,1].map(k=>at(bx(.05,PH,.03),E-.05,cy0,pz+k*.193))],P1,B);
    fuse([-1,1].flatMap(a=>[-1,1].map(b=>at(bx(.5,.04,.04),E-.28,cy0+a*(PH/2-.02),pz+b*(PW/2-.02)))),P1,B);
    [-1,0,1].forEach(c=>[-1,1].forEach(r=>{ const y=cy0+r*.205, z=pz+c*.385; put(tubeG,POD,E-.3,y,z,B,0,0,HP); [.12,.3,.46].forEach(d=>put(tor(.16,.009,5,22),POD,E-d,y,z,B,0,HP)); put(rim,P1,E-.03,y,z,B,0,0,-HP); put(dome,COV,E-.022,y,z,B,0,0,-HP); fuse([0,1,2].map(i=>at(bx(.008,.2,.01),E+.024,y,z,i*PI/3)),P1,B);
      // blast end
      put(rim,P1,X0+.02,y,z,B,0,0,HP); put(dome,COV,X0+.015,y,z,B,0,0,HP); put(cy(.03,.03,.04,12),STEEL,X0-.045,y,z,B,0,0,HP); }));
    bolts(Array.from({length:8},(_,i)=>[E-.012,PB0+(i<4?.025:PH-.025),pz+(i%4-1.5)*.34]),'x',STEEL,B,.012);
    // back frame and firing looms
    fuse([at(bx(.06,.05,PW+.1),X0,PB0,pz),at(bx(.06,.05,PW+.1),X0,PB0+PH,pz),at(bx(.05,PH,.05),X0,cy0,pz-PW/2),at(bx(.05,PH,.05),X0,cy0,pz+PW/2),at(bx(.05,.03,PW),X0,cy0,pz)],P1,B); cable([[X0-.04,cy0-.2,pz-.385],[X0-.1,cy0-.03,pz-.2],[X0-.09,cy0,pz],[X0-.08,Y0+.03,pz-s*.4],[X0+.05,Y0-.02,s*.4]],.014,RUB,B,24);
    // under-frame of the cage
    add(bx(3.9,.08,.12,.01),P1,1.85,.0,s*.72,B); add(bx(.3,.2,.07,.01),P1,0,.0,s*.76,B); fuse(row(-.1,3.6,9,x=>at(bx(.03,.07,.2),x,.0,s*.72)),P1,B); });
  put(cy(.065,.065,1.72,20),STEEL,0,0,0,B,HP); [.5,1.5,2.6,3.5].forEach(x=>add(bx(.1,.06,2.7,.008),P1,x,.015,0,B));
  add(bx(.16,.5,.3,.014),P1,X0-.0,cy0+.04,0,B);
  JG.project();
}});
