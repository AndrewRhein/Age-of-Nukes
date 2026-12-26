// Type 87 self-propelled anti-aircraft gun (JGSDF): Type 74 hull, big welded turret, a 35 mm cannon on each flank, dish and bar radars on the turret rear.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type87-aa', nation:'Japan', name:'Type 87 AA gun', role:'Mobile anti-aircraft gun — twin 35 mm cannon, search and tracking radar', build(K){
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
  // vision block: hooded housing with a dark prism facing direction a
  function scope(x,y,z,a,mat,par,w=.15){ const g=group(x,y,z,par); g.rotation.y=-a; add(bx(.1,.07,w,.012),mat,0,.035,0,g); add(bx(.012,.036,w*.8),GLASS,.052,.037,0,g); add(bx(.13,.01,w+.02),mat,.012,.075,0,g); }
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
  // cloth panel lying over something, gently rumpled
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
  // convex plate body from rings of half-outline points [x,y,z], mirrored left to right; ring points run rear/front in order
  function solid(bot,top,mat,par){ const ring=a=>[...a.map(([x,y,z])=>V(x,y,-z)),...a.slice().reverse().map(([x,y,z])=>V(x,y,z))], b=ring(bot), t=ring(top), n=b.length, c=V(0,0,0), pos=[]; [...b,...t].forEach(q=>c.add(q)); c.multiplyScalar(1/(2*n));
    const tri=(p,q,r)=>{ const k=q.clone().sub(p).cross(r.clone().sub(p)), m=p.clone().add(q).add(r).multiplyScalar(1/3).sub(c); (k.dot(m)<0?[p,r,q]:[p,q,r]).forEach(v=>pos.push(v.x,v.y,v.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],t[j]); tri(b[i],t[j],t[i]); } for(let i=1;i<n-1;i++){ tri(t[0],t[i],t[i+1]); tri(b[0],b[i],b[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=new Float32Array(pos.length/3*2); g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };                    // frame on a forward-sloping plate: +x down the slope, +y out of it
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  function bin(x,y,z,l,h,w,out,mat,par,lines=true){
    add(bx(l,h-.02,w,.02),mat,x,y+(h-.02)/2,z,par); add(bx(l+.014,.03,w+.014,.012),mat,x,y+h-.015,z,par);
    if(lines){ const e=z+out*(w/2+.008);
      fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL,par);
      fuse([-.3,.3].map(k=>at(cy(.01,.01,.07,6),x+k*l,y+h+.003,z-out*(w/2-.004),0,0,HP)),STEEL,par);
      fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-out*.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-out*.004)],mat,par); }
  }
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // laser warning receiver: small drum with slit windows
  function warner(x,y,z,par){ put(cy(.055,.065,.1,16),P1,x,y+.04,z,par); put(cy(.057,.057,.028,16),GLASS,x,y+.06,z,par); put(cy(.062,.062,.012,16),P1,x,y+.095,z,par); }
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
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
  // HULL: 6.7 m boat-shaped hull with a long shallow glacis, open running gear, stowage along the fenders, engine behind
  // =====================================================================
  const DECK=1.35, SL=.41, GX=2.155, GA=Math.atan(SL), RR=-3.35, FY=1.03, ZT=1.04, ZB=1.17;
  extrude([[RR,.76],[RR+.24,.42],[2.6,.42],[3.35,.83],[3.35,.86],[2.96,1.02],[RR,1.02]],1.98,G,0,undefined,.012);
  solid([[RR,1.02,ZB],[2.96,1.02,ZB]],[[RR+.05,DECK,ZT],[GX,DECK,ZT]],G);
  const sZ=y=>ZB-(y-1.02)*(ZB-ZT)/(DECK-1.02);
  SIDES.forEach(sd=>{ // fender shelf with turned edge, brackets, curved ends, mud flaps
    extrude([[-3.36,FY],[2.98,FY],[2.98,FY+.014],[-3.36,FY+.014]],.54,G,sd*1.32,undefined,0); extrude([[2.96,FY],[3.2,.985],[3.35,.88],[3.4,.79],[3.413,.794],[3.364,.89],[3.21,1.0],[2.96,FY+.015]],.56,G,sd*1.31,undefined,0);
    extrude([[-3.34,FY],[-3.44,.98],[-3.45,.985],[-3.35,FY+.014]],.54,G,sd*1.32,undefined,0); put(bx(.018,.26,.5),RUB,-3.44,.87,sd*1.31); put(bx(.018,.2,.5),RUB,3.4,.7,sd*1.31);
    add(bx(6.32,.062,.012),TEAM,-.19,FY-.012,sd*1.592); bolts(row(-3.2,2.8,16,x=>[x,FY-.012,sd*1.597]),'z',STEEL,undefined,.01); [2.6,1.6,.6,-.4,-1.4,-2.4,-3.2].forEach(x=>add(bx(.018,.075,.36),G,x,.992,sd*1.36));
    beam([RR+.05,DECK,sd*ZT],[GX,DECK,sd*ZT],.014,.014,P1); beam([GX,DECK,sd*ZT],[2.96,1.02,sd*ZB],.014,.014,P1); hook(3.34,.78,sd*.66,1,P1); });
  add(bx(.014,.012,ZT*2),P1,GX,DECK+.002,0); add(bx(.03,.03,1.96),P1,3.352,.845,0);
  // ---------- glacis: chevron splash board, lamp clusters, spare links, tow cable, driver at the left ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  SIDES.forEach(sd=>{ beam([.1,.03,0],[.44,.03,sd*.98],.075,.016,P1,GF); [.3,.75].forEach(k=>add(bx(.07,.045,.014),P1,.1+.34*k-.03,.02,sd*.98*k,GF)); });
  bolts(row(-1.0,1.0,13,z=>[1.22,.003,z]),'y',STEEL,GF,.012); for(let i=0;i<6;i++){ add(bx(.12,.045,.13,.01),LINK,.88,.022,-.36+i*.144,GF); } add(bx(.03,.055,.95),STEEL,.95,.025,0,GF); add(bx(.03,.055,.95),STEEL,.81,.025,0,GF);
  fuse([at(bx(.01,.01,2.1),.56,.001,0)],P1,GF); add(bx(.36,.02,.5,.006),G,.36,.01,.5,GF); bolts([-.14,.14].flatMap(a=>[-.2,0,.2].map(b=>[.36+a,.022,.5+b])),'y',STEEL,GF,.011);
  SIDES.forEach(sd=>{ lampBox(2.78,1.27,sd*.98); add(bx(.12,.1,.3,.01),P1,2.76,1.14,sd*.98); add(bx(.08,.05,.07,.01),P1,3.02,1.065,sd*1.45); add(bx(.012,.035,.05),AMB,3.065,1.068,sd*1.45); });
  hatch(1.72,DECK-.005,-.5,.27,G,undefined,PI*.6); [-.5,0,.5].forEach(a=>scope(1.72+Math.cos(a)*.38,DECK-.01,-.5+Math.sin(a)*.38,a*.8,P1,undefined,.17));
  grille(1.74,DECK,.52,.5,.7,9,G); { const S=face(1.98,DECK+.0,.52,HP,0); add(bx(.7,.05,.03,.006),P1,0,.025,0,S); } put(cy(.075,.08,.035,20),P1,1.45,DECK+.02,.02);
  // ---------- engine deck: covers behind the ring, broad radiator louvres, gearbox covers ----------
  panel(-1.42,DECK,-.5,.4,.9,G); panel(-1.42,DECK,.5,.4,.9,G); SIDES.forEach(sd=>grille(-2.02,DECK,sd*.51,.66,.92,13,G)); panel(-2.46,DECK,0,.14,1.94,G);
  SIDES.forEach(sd=>{ grille(-2.86,DECK,sd*.62,.54,.7,10,G); [-1.08,-3.2].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DECK+.03,sd*.92,undefined,0,HP)); }); panel(-2.86,DECK,0,.54,.46,G);
  put(cy(.065,.07,.03,18),P1,-1.4,DECK+.03,-.7); put(cy(.065,.07,.03,18),P1,-2.86,DECK+.03,.08); [[-1.42,.35],[-1.42,-.3],[-2.72,0]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  // ---------- fender stowage: bins, open racks, silencers at the rear ----------
  SIDES.forEach(sd=>{ const z=sd*1.36, y=FY+.014; bin(2.28,y,z,.8,.23,.42,sd,G); bin(1.42,y,z,.8,.23,.42,sd,G); bin(-1.02,y,z,.86,.23,.42,sd,G); bin(-1.88,y,z,.74,.23,.42,sd,sd>0?P1:G);
    add(bx(.6,.012,.28),TEAM,1.42,y+.235,z); [-.18,.18].forEach(k=>add(bx(.02,.008,.3),RUB,1.42+k,y+.243,z));
    // silencer under a slotted cover with the outlet turned aft
    const X=-2.72; put(cy(.1,.1,.72,20),SOOT,X,y+.125,z,undefined,0,0,HP); SIDES.forEach(k=>add(bx(.02,.24,.4,.004),P1,X+k*.38,y+.12,z)); for(let i=0;i<9;i++) add(bx(.045,.014,.4),P1,X-.34+i*.085,y+.24,z); for(let i=0;i<9;i++) add(bx(.045,.2,.014),P1,X-.34+i*.085,y+.12,z+sd*.2); add(bx(.8,.018,.03),P1,X,y+.232,z+sd*.2); add(bx(.8,.018,.03),P1,X,y+.232,z-sd*.2);
    put(cy(.05,.05,.3,16),SOOT,-3.2,y+.12,z,undefined,0,0,HP); put(cy(.038,.038,.012,16),GAP,-3.351,y+.12,z,undefined,0,0,HP); add(bx(.04,.12,.14),P1,-3.2,y+.05,z);
  });
  // tools and jack in the middle of the right fender, rolled net and track tools on the left
  { const y=FY+.02, z=1.36; rod([-.42,y+.05,z+.12],[.86,y+.05,z+.12],.017,WOOD); add(bx(.24,.014,.2),STEEL,.72,y+.045,z+.02); rod([-.42,y+.05,z+.02],[.5,y+.05,z+.02],.015,WOOD); add(bx(.05,.035,.17),STEEL,.44,y+.06,z+.0); rod([-.46,y+.05,z-.1],[.8,y+.05,z-.1],.014,STEEL); [-.25,.3,.7].forEach(x=>add(bx(.03,.06,.36),STEEL,x,y+.03,z)); }
  { const y=FY+.014, z=-1.36; roll(.55,y+.1,z,.62,.1,NET,undefined,HP); put(cy(.07,.09,.26,18),STEEL,-.02,y+.12,z,undefined); add(bx(.2,.03,.2,.006),STEEL,-.02,y+.015,z); put(cy(.04,.04,.1,14),STEEL,-.02,y+.27,z); add(bx(.26,.1,.26,.012),WOOD,-.34,y+.05,z); [.4,.7].forEach(x=>add(bx(.03,.02,.3),STEEL,x,y+.01,z)); }
  SIDES.forEach(sd=>towCable([[2.05,DECK+.02,sd*.98],[1.3,DECK-.05,sd*1.1],[.2,DECK-.09,sd*1.13],[-1.0,DECK-.05,sd*1.1],[-2.3,DECK+.012,sd*1.0],[-3.1,DECK+.022,sd*.98]]));
  // ---------- rear plate ----------
  add(bx(.05,.24,1.0,.01),P1,RR-.0,1.18,0); for(let i=0;i<6;i++) put(bx(.04,.012,.92),SOOT,RR-.03,1.09+i*.035,0,undefined,0,0,.5); bolts(row(-.95,.95,11,z=>[RR-.002,.95,z]),'x',STEEL); bolts(row(-.95,.95,11,z=>[RR+.03,1.32,z]),'x',STEEL);
  SIDES.forEach(sd=>{ add(bx(.06,.09,.13,.01),P1,RR+.0,1.2,sd*.86); add(bx(.012,.055,.09),TAIL,RR-.035,1.2,sd*.86); hook(RR-.02,.78,sd*.66,-1,P1); put(cy(.2,.22,.06,24),G,RR+.0,.84,sd*.32,undefined,0,0,HP); });
  put(cy(.05,.05,.16,14),STEEL,RR-.06,.68,0,undefined,0,0,HP); add(bx(.07,.18,.2,.01),P1,RR+.0,.68,0); add(bx(.12,.24,.2,.015),P1,RR-.0,1.18,.64);

  runningGear({tz:1.3,tw:.55,pitch:.15,wr:.4,tyre:.205,wo:.135,gd:.16,io:.13,wx:[2.1,1.1,.08,-.94,-1.96],id:[2.98,.63,.27],sp:[-2.9,.66,.27],rr:[],ride:[2.1,1.1,.08,-.94,-1.96],ry:.884,rin:.05,sag:.016,wm:W,bolts:10,ribs:8,pads:true});

  // =====================================================================
  // TURRET: tall welded house, narrow and sloping in front, wide equipment bay behind that carries both radars
  // =====================================================================
  const T=group(-.1,1.35,0), YM=.5, RF=1.3, TA=Math.atan(.1/.8), FACE=paint(0x6b6d5f,{roughness:.8});
  put(cy(1.12,1.15,.1,44),P1,0,.03,0,T); put(cy(1.08,1.08,.12,44),GAP,0,.05,0,T); bolts(Array.from({length:30},(_,i)=>[Math.cos(i*PI/15)*1.125,.085,Math.sin(i*PI/15)*1.125]),'y',STEEL,T,.012);
  // house: lower belt, then upper plates leaning in to the roof; brow slopes back at 45 degrees
  block(mir([[1.3,.5],[1.0,.86],[-1.0,.9]]),mir([[1.46,.52],[1.1,.92],[-1.0,.95]]),.1,YM,G,T);
  block(mir([[1.46,.52],[1.1,.92],[-1.0,.95]]),mir([[.72,.46],[.5,.8],[-1.0,.84]]),YM,RF,G,T);
  // bay: undercut below, overhanging the engine deck
  block(mir([[-.86,1.0],[-1.02,1.22],[-1.86,1.22],[-1.98,1.06]]),mir([[-.84,1.04],[-1.02,1.3],[-2.06,1.3],[-2.2,1.12]]),.14,YM,G,T);
  block(mir([[-.84,1.04],[-1.02,1.3],[-2.06,1.3],[-2.2,1.12]]),mir([[-.86,.98],[-1.02,1.2],[-2.04,1.2],[-2.16,1.06]]),YM,RF-.05,G,T);
  SIDES.forEach(sd=>[[[1.46,YM,.52],[1.1,YM,.92]],[[1.46,YM,.52],[.72,RF,.46]],[[1.1,YM,.92],[.5,RF,.8]],[[.72,RF,.46],[.5,RF,.8]],[[.5,RF,.8],[-1.0,RF,.84]],[[1.1,YM,.92],[-.9,YM,.948]],[[-1.02,YM,1.3],[-2.06,YM,1.3]],[[-1.02,RF-.05,1.2],[-2.04,RF-.05,1.2]],[[-2.06,YM,1.3],[-2.04,RF-.05,1.2]],[[-1.02,YM,1.3],[-1.02,RF-.05,1.2]],[[-1.02,YM,1.3],[-.84,YM,1.04]]].forEach(([a,b])=>beam([a[0],a[1],sd*a[2]],[b[0],b[1],sd*b[2]],.014,.014,P1,T)));
  add(bx(.014,.014,.92),P1,.72,RF,0,T); add(bx(.014,.014,1.04),P1,1.46,YM,0,T);
  // brow: bolted access plate, ventilator, two rows of lifting eyes
  { const g=face(1.09,(YM+RF)/2,0,HP,Math.atan(.74/.8),T); add(bx(.74,.66,.008),GAP,0,0,.004,g); add(bx(.72,.64,.022,.006),G,0,0,.012,g); bolts(row(-.32,.32,5,x=>[x,.28,.026]).concat(row(-.32,.32,5,x=>[x,-.28,.026]),row(-.2,.2,3,y=>[-.32,y,.026]),row(-.2,.2,3,y=>[.32,y,.026])),'z',STEEL,g,.012); [-.2,.2].forEach(x=>grab([x-.06,.1,.02],[x+.06,.1,.02],[0,0,.035],STEEL,g)); }
  // flanks of the bay: doors, louvres, long locker with the number, handrail
  SIDES.forEach(sd=>{ const f=face(-1.54,.86,sd*1.25,outward(sd),TA,T), k=sd;
    door(f,.4,.5,G,k*.25,0); if(sd>0) louvre(f,.4,.5,9,G,-.25,0); else door(f,.4,.5,G,.25,0);
    const l=face(-1.5,.33,sd*1.25,outward(sd),-.17,T); locker(l,.8,.25,.09,G); number('64',0,-.02,.098,1,l,.16);
    grab([-1.15,RF-.06,sd*1.16],[-1.85,RF-.06,sd*1.16],[0,.06,0],STEEL,T); [-1.1,-1.95].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,RF-.02,sd*1.1,T)); put(tor(.04,.012,6,14),STEEL,.36,RF+.03,sd*.72,T);
    // armoured ammunition ports beside the guns
    const w=face(-.45,.36,sd*.92,outward(sd),-.1,T); add(bx(.5,.34,.06,.01),G,0,0,.02,w); bolts([-.21,0,.21].flatMap(x=>[[x,.13,.056],[x,-.13,.056]]),'z',STEEL,w,.012);
    smoke(.96,.82,sd*.8,sd*.75,3,1,P1,T); });
  // ---------- crew roof: hatches side by side, periscopic optical sights in front of them ----------
  SIDES.forEach(s=>{ hatch(-.14,RF-.005,s*.42,.25,G,T,PI); [-.55,0,.55].forEach(a=>scope(-.14+Math.cos(a)*.37,RF-.01,s*.42+Math.sin(a)*.32,a,P1,T,.13)); });
  { const g=group(.5,RF-.04,.42,T); put(cy(.19,.21,.1,28),P1,0,.04,0,g); add(bx(.34,.34,.34,.022),G,0,.26,0,g); add(bx(.012,.24,.25),GAP,.172,.27,0,g); put(cy(.07,.07,.02,22),GLASS,.176,.31,-.04,g,0,0,HP); put(cy(.036,.036,.02,18),GLASS,.176,.2,.06,g,0,0,HP); put(bx(.14,.012,.34),P1,.22,.44,0,g,0,0,.1); bolts([-.13,.13].flatMap(a=>[-.13,.13].map(b=>[a,.435,b])),'y',STEEL,g,.01); }
  { const g=group(.5,RF-.04,-.42,T); put(cy(.16,.18,.1,28),P1,0,.04,0,g); add(bx(.28,.26,.26,.02),G,0,.22,0,g); add(bx(.012,.16,.18),GAP,.142,.23,0,g); put(cy(.055,.055,.02,20),GLASS,.146,.23,0,g,0,0,HP); put(bx(.12,.012,.26),P1,.18,.36,0,g,0,0,.1); }
  panel(.46,RF,0,.4,.4,G,T); fuse([at(bx(.012,.01,1.62),-.54,RF+.002,0),at(bx(.9,.01,.012),-.1,RF+.002,0)],P1,T);
  // ---------- tracking radar: round flat dish in a yoke on the front of the bay, looking forward ----------
  { const R=group(-.86,RF-.03,0,T); put(cy(.36,.4,.1,32),P1,0,.04,0,R); put(cy(.3,.3,.06,32),STEEL,0,.11,0,R); bolts(Array.from({length:14},(_,i)=>[Math.cos(i*PI/7)*.375,.095,Math.sin(i*PI/7)*.375]),'y',STEEL,R,.011); add(bx(.34,.16,.78,.02),G,-.02,.2,0,R);
    SIDES.forEach(s=>{ extrude([[-.17,.2],[.13,.2],[.09,.64],[-.09,.64]],.07,P1,s*.36,R,.01); put(cy(.085,.085,.06,20),STEEL,0,.55,s*.41,R,HP); });
    const D=group(0,.56,0,R); add(bx(.26,.36,.6,.03),G,-.04,0,0,D); add(bx(.18,.24,.36,.02),P1,-.24,0,0,D); put(lathe([[0,-.02],[.32,-.02],[.45,.08],[.475,.12],[.475,.17],[.455,.19]],40),GS,.08,0,0,D,0,0,-HP); put(lathe([[.456,.185],[.38,.215],[.2,.238],[0,.246]],40),FACE,.08,0,0,D,0,0,-HP); put(tor(.467,.012,6,40),P1,.262,0,0,D,0,HP);
    bolts(Array.from({length:18},(_,i)=>[.27,Math.sin(i*PI/9)*.463,Math.cos(i*PI/9)*.463]),'x',STEEL,D,.01); fuse([0,1,2,3,4,5].map(i=>{ const a=i*PI/3; return rodAt(V(.02,Math.cos(a)*.16,Math.sin(a)*.16),V(.15,Math.cos(a)*.42,Math.sin(a)*.42),.014,6); }),P1,D);
    cable([[-.28,.56,.1],[-.38,.4,.16],[-.3,.2,.2],[-.16,.16,.24]],.015,RUB,R,16); }
  // ---------- search radar: bar antenna turning on a mast behind the dish ----------
  { const S=group(-1.7,RF-.05,0,T); put(cy(.33,.37,.1,32),P1,0,.04,0,S); bolts(Array.from({length:14},(_,i)=>[Math.cos(i*PI/7)*.35,.095,Math.sin(i*PI/7)*.35]),'y',STEEL,S,.011); block(mir([[.24,.26],[-.24,.26]]),mir([[.14,.16],[-.16,.16]]),.08,1.02,G,S); SIDES.forEach(s=>{ const f=face(.0,.5,s*.215,outward(s),.106,S); add(bx(.22,.4,.02,.005),P1,0,0,.006,f); bolts([-.08,.08].flatMap(x=>[-.16,0,.16].map(y=>[x,y,.018])),'z',STEEL,f,.01); });
    rod([-.2,.1,.0],[-.46,-.02,0],.03,STEEL,S,10); put(cy(.2,.2,.08,28),STEEL,0,1.05,0,S); put(cy(.17,.19,.12,28),P1,0,1.14,0,S);
    const A=group(0,1.2,0,S); add(bx(.26,.14,.5,.016),P1,0,.05,0,A); SIDES.forEach(s=>beam([-.06,.1,s*.2],[-.05,.32,s*.5],.05,.05,P1,A));
    const Q=group(.05,.36,0,A); Q.rotation.z=.12; add(bx(.12,.46,2.0,.025),G,.03,0,0,Q); add(bx(.012,.37,1.9),FACE,.095,0,0,Q); fuse([...row(-.8,.8,9,z=>at(bx(.006,.37,.01),.102,0,z)),at(bx(.006,.01,1.9),.102,.06,0),at(bx(.006,.01,1.9),.102,-.06,0)],P1,Q);
    fuse([...row(-.9,.9,9,z=>at(bx(.05,.42,.024),-.05,0,z)),at(bx(.05,.028,1.92),-.05,-.16,0),at(bx(.05,.028,1.92),-.05,.16,0)],P1,Q); add(bx(.14,.24,.46,.014),P1,-.1,0,0,Q); add(bx(.08,.08,1.3,.012),P1,.03,.265,0,Q); add(bx(.012,.05,1.2),FACE,.074,.265,0,Q); SIDES.forEach(s=>add(bx(.03,.48,.03),P1,.03,0,s*1.005,Q));
    cable([[-.14,1.1,.1],[-.3,.9,.14],[-.28,.5,.18],[-.26,.12,.2]],.016,RUB,S,18); }
  // bay roof: recognition cloths, warning receivers, aerials, conduit
  SIDES.forEach(s=>{ cloth(.6,.42,TEAM,-1.5,RF-.034,s*.86,T,0,.002); [-.2,.2].forEach(k=>add(bx(.022,.008,.44),RUB,-1.5+k,RF-.022,s*.86,T)); warner(-1.0,RF-.05,s*1.08,T); whip(-2.02,RF-.06,s*1.0,s>0?1.6:2.0,T); });
  cable([[.4,RF+.03,.2],[.16,RF+.014,.1],[-.2,RF+.014,.04],[-.5,RF+.014,.1],[-.7,RF+.01,.3]],.012,RUB,T,24); [.1,-.3].forEach(x=>add(bx(.03,.03,.06),STEEL,x,RF+.012,.06,T));
  // rear of the bay: generator louvres, doors, net roll in brackets
  { const g=face(-2.185,.8,0,-HP,.05,T); louvre(g,.66,.56,9,G,-.62,0); door(g,.52,.6,G,.06,0); door(g,.46,.6,G,.68,0); }
  roll(-2.28,.3,0,1.7,.1,NET,T); [-.6,.6].forEach(z=>{ add(bx(.3,.03,.05),STEEL,-2.14,.21,z,T); add(bx(.03,.16,.05),STEEL,-2.385,.28,z,T); });
  // =====================================================================
  // GUNS: one 35 mm cannon in an armoured housing each side on a common trunnion shaft, elevating together
  // =====================================================================
  const GN=group(.12,.74,0,T);
  put(cy(.1,.1,2.2,18),STEEL,0,0,0,GN,HP);
  SIDES.forEach(s=>{ const Z=s*1.25, t=(a,b,ra,rb,m,y=0,n=20)=>put(cy(rb,ra,+(b-a).toFixed(4),n),m,(a+b)/2,y,Z,GN,0,0,-HP);
    put(cy(.25,.25,.12,28),P1,0,0,s*.98,GN,HP);
    // housing: rounded breech cover, long parallel sides, tapering snout
    extrude([[-.78,-.16],[-.5,-.27],[.6,-.27],[1.1,-.15],[1.1,.13],[.72,.25],[-.62,.25],[-.78,.12]],.42,G,Z,GN,.03);
    { const g=face(.02,0,s*1.462,outward(s),0,GN); add(bx(.96,.36,.008),GAP,0,-.005,0,g); add(bx(.94,.34,.022,.006),G,0,-.005,.008,g); bolts(row(-.42,.42,6,x=>[x,.13,.02]).concat(row(-.42,.42,6,x=>[x,-.14,.02])),'z',STEEL,g,.011); fuse([-.32,.32].map(k=>at(cy(.016,.016,.12,10),k,.17,.018,0,0,HP)),STEEL,g); put(cy(.11,.11,.03,24),P1,0,0,.022,g,HP); put(cy(.045,.045,.03,16),STEEL,0,0,.044,g,HP); }
    add(bx(.56,.016,.3,.004),G,-.1,.252,Z,GN); grab([-.2,.26,Z],[0,.26,Z],[0,.035,0],STEEL,GN); add(bx(.18,.01,.4),TEAM,.42,.254,Z,GN); fuse([-.52,.62].map(x=>at(tor(.028,.009,6,12),x,.27,Z)),STEEL,GN);
    for(let i=0;i<6;i++) add(bx(.24,.05,.07),DARK,-.52,-.26-i*.012,s*(1.2-i*.05),GN); add(bx(.26,.02,.16),GAP,-.1,-.276,Z,GN);
    // barrel: recoil collar, cooling-ribbed sleeve, stepped tube, brake, velocity coils
    add(bx(.07,.31,.35,.02),P1,1.12,-.01,Z,GN); t(1.1,1.3,.14,.12,P1); t(1.28,1.72,.092,.085,GS,0,24); t(1.7,1.76,.1,.1,STEEL); for(let i=0;i<7;i++) t(1.78+i*.055,1.81+i*.055,.07,.07,DARK); t(1.74,2.2,.056,.055,STEEL); t(2.17,2.22,.072,.072,STEEL);
    t(2.2,3.1,.053,.048,GS); t(3.08,3.13,.058,.058,STEEL); t(3.1,4.0,.047,.041,GS); t(3.96,4.04,.06,.06,STEEL);
    t(4.02,4.2,.062,.07,DARK); fuse([0,1,2].flatMap(i=>[0,1,2,3,4,5].map(k=>at(cy(.012,.012,.012,8),4.06+i*.05,Math.cos(k*PI/3)*.067,Z+Math.sin(k*PI/3)*.067,k*PI/3))),GAP,GN); [4.2,4.28,4.36].forEach(x=>t(x,x+.04,.086,.086,P1,0,24)); t(4.2,4.4,.074,.074,DARK); t(4.4,4.44,.066,.062,STEEL); t(4.436,4.45,.03,.03,GAP);
    rod([1.2,-.1,Z],[2.0,-.08,Z],.015,STEEL,GN); rod([4.24,-.09,Z],[2.2,-.066,Z],.009,RUB,GN); [2.7,3.5].forEach(x=>add(bx(.03,.05,.03),STEEL,x,-.056,Z,GN)); });
  JG.project();
}});
