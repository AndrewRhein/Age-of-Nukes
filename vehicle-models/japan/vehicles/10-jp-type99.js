// Type 99 155 mm self-propelled howitzer (JGSDF): front-engined hull on seven road wheels, tall wedge-fronted turret at the rear, long gun with a slotted brake.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type99', nation:'Japan', name:'Type 99 howitzer', role:'Self-propelled artillery — 155 mm howitzer, automatic loader', build(K){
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
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // laser warning receiver: small drum with slit windows
  function warner(x,y,z,par){ put(cy(.055,.065,.1,16),P1,x,y+.04,z,par); put(cy(.057,.057,.028,16),GLASS,x,y+.06,z,par); put(cy(.062,.062,.012,16),P1,x,y+.095,z,par); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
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
  // HULL: 6.8 m, long low glacis over the engine, full-width sponsons whose upper sides lean in, fighting compartment behind
  // =====================================================================
  const DECK=1.56, YB=1.2, GX=1.55, NX=3.38, SL=(DECK-.98)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, HW=1.54, HR=1.46, RR=-3.42;
  extrude([[RR+.02,.68],[RR+.22,.44],[2.72,.44],[3.34,.84],[3.38,.98],[RR+.02,1.02]],2.02,G,0,undefined,.012);
  extrude([[RR,.98],[NX,.96],[NX-.02,.99],[NX-(YB-.98)/SL,YB],[RR,YB]],HW*2,G,0,undefined,.01);
  solid([[RR,YB,HW],[NX-(YB-.98)/SL,YB,HW]],[[RR+.04,DECK,HR],[GX,DECK,HR]],G);
  const LEAN=Math.atan((HW-HR)/(DECK-YB)), sZ=y=>HW-Math.max(0,y-YB)*(HW-HR)/(DECK-YB), wall=(x,y,sd)=>face(x,y,sd*sZ(y),outward(sd),y>YB?LEAN:0);
  SIDES.forEach(sd=>{ // seams, fenders, flaps, hooks, lamps, rings
    beam([RR+.04,DECK,sd*HR],[GX,DECK,sd*HR],.014,.014,P1); beam([GX,DECK,sd*HR],[NX-(YB-.98)/SL,YB,sd*HW],.014,.014,P1); beam([RR,YB,sd*HW],[2.6,YB,sd*HW],.014,.014,P1);
    extrude([[3.1,.965],[3.36,.95],[3.5,.86],[3.545,.72],[3.558,.724],[3.518,.875],[3.37,.975],[3.1,.99]],.56,P1,sd*1.25,undefined,0); put(bx(.02,.26,.5),RUB,3.54,.63,sd*1.25,undefined,0,0,.06); put(bx(.02,.4,.52),RUB,RR-.006,.8,sd*1.25);
    [2.7,1.7,.7,-.3,-1.3,-2.3].forEach(x=>add(bx(.02,.09,.4),P1,x,.93,sd*1.28)); hook(3.4,.82,sd*.7,1,P1); hook(RR,.68,sd*.72,-1,P1);
    lampBox(2.96,glY(2.96)+.19,sd*1.18); add(bx(.16,.1,.34,.01),P1,2.92,glY(2.92)+.04,sd*1.18); add(bx(.07,.05,.06,.01),P1,3.2,glY(3.2)+.03,sd*1.44); add(bx(.01,.03,.045),AMB,3.24,glY(3.2)+.035,sd*1.44);
    [1.46,-3.28].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,sd*1.38,undefined,0,HP)); });
  add(bx(.014,.012,HR*2),P1,GX,DECK+.003,0); put(cy(.05,.05,.14,14),STEEL,3.4,.68,0,undefined,0,0,HP);
  { const a=Math.atan(.4/.62), F=group(3.03,.64,0); F.rotation.z=a; add(bx(.66,.03,1.8,.008),G,0,-.014,0,F); bolts(row(-.8,.8,9,z=>[.28,-.032,z]).concat(row(-.8,.8,9,z=>[-.28,-.032,z])),'y',STEEL,F); fuse([-.45,.45].map(z=>at(bx(.6,.04,.05),0,-.04,z)),P1,F); }
  // ---------- glacis: engine covers, louvred intake right, splash rail, spare links, folded travel lock ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  panel(.52,0,-.88,.74,.86,G,GF); panel(1.32,0,-.62,.62,1.3,G,GF); panel(1.32,0,.76,.62,1.1,G,GF); [[.7,-1.05],[.7,-.7],[1.5,-1.0],[1.5,-.3],[1.5,.5],[1.5,1.0]].forEach(([x,z])=>grab([x,.02,z-.07],[x,.02,z+.07],[0,.035,0],STEEL,GF));
  grille(.5,0,.84,.72,.94,13,G,GF); put(bx(.022,.08,2.7,.006),P1,1.76,.035,0,GF,0,0,.2); [-1.1,-.55,0,.55,1.1].forEach(z=>add(bx(.08,.05,.014),P1,1.72,.02,z,GF));
  // travel lock: A-frame lying forward, jaw with rubber pads and clamp
  SIDES.forEach(sd=>{ add(bx(.14,.1,.1,.012),STEEL,.3,.04,sd*.31,GF); put(cy(.03,.03,.16,14),STEEL,.3,.075,sd*.31,GF,HP); beam([.3,.08,sd*.31],[1.0,.1,sd*.17],.06,.07,P1,GF); }); [.55,.82].forEach((x,i)=>add(bx(.05,.05,.5-i*.12,.01),P1,x,.09,0,GF)); put(tor(.17,.034,8,24,PI),P1,1.18,.11,0,GF,HP,0,HP); put(tor(.145,.014,6,24,PI),RUB,1.18,.11,0,GF,HP,0,HP); add(bx(.1,.07,.4,.012),P1,1.01,.1,0,GF); add(bx(.08,.05,.07,.01),STEEL,1.18,.11,.21,GF);
  // ---------- forward roof: driver right behind the engine, armoured cooling louvres left ----------
  hatch(1.2,DECK-.005,1.0,.26,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.2+Math.cos(a)*.39,DECK-.01,1.0+Math.sin(a)*.36,a,P1,undefined,.16)); grille(1.12,DECK,-.86,.6,.96,11,G); panel(1.12,DECK,.12,.6,.62,G); put(cy(.065,.07,.03,18),P1,.72,DECK+.012,-1.3);
  SIDES.forEach(sd=>add(bx(.4,.014,.24),TEAM,.62,DECK+.007,sd*1.24));
  // ---------- upper sides: exhaust left front, lockers, tools, stripe along the sponson ----------
  { const S=wall(1.28,1.38,-1); add(bx(.9,.26,.08,.012),P1,0,0,.03,S); add(bx(.8,.19,.012),SOOT,0,0,.07,S); for(let k=0;k<10;k++) put(bx(.03,.19,.035),P1,-.38+k*.085,0,.076,S,0,.5); bolts(row(-.41,.41,6,k=>[k,.112,.07]).concat(row(-.41,.41,6,k=>[k,-.112,.07])),'z',STEEL,S,.011); }
  SIDES.forEach(sd=>{ (sd>0?[.95,-.05,-1.05,-2.05,-2.95]:[.25,-.75,-1.75,-2.75]).forEach((x,i)=>{ const S=wall(x,1.38,sd); if(sd>0&&i===1){ rod([-.4,.05,.03],[.34,.05,.03],.016,WOOD,S); add(bx(.2,.18,.012),STEEL,.4,.04,.03,S); rod([-.4,-.07,.03],[.4,-.07,.03],.013,STEEL,S); [-.24,.18].forEach(k=>add(bx(.03,.22,.045),STEEL,k,0,.012,S)); } else locker(S,i===4?.7:.9,.29,.08,G); });
    add(bx(6.4,.07,.012),TEAM,-.2,1.085,sd*(HW+.004)); bolts(row(-3.3,2.5,20,x=>[x,1.165,sd*HW]),'z',STEEL,undefined,.011); });
  towCable([[2.9,glY(2.9)+.03,.2],[2.6,glY(2.6)+.05,.34],[2.2,glY(2.2)+.05,.3],[1.8,glY(1.8)+.05,.38],[1.5,DECK+.04,.5],[.86,DECK+.04,.52]]);
  // ---------- rear plate: ammunition transfer door with conveyor sill, lockers, lamps ----------
  { const g=face(RR,1.13,0,-HP,0); door(g,1.0,.7,G); add(bx(.2,.07,.05,.01),P1,0,.22,.05,g); add(bx(.14,.034,.01),GLASS,0,.22,.078,g); add(bx(1.0,.04,.22),STEEL,0,-.42,.1,g); fuse(row(-.4,.4,7,z=>at(cy(.018,.018,.2,10),z,-.392,.1,HP)),STEEL,g);
    SIDES.forEach(k=>{ locker(g,.52,.4,.2,G,k*.84,.16); add(bx(.44,.02,.14),P1,k*.84,-.08,.07,g); add(bx(.32,.12,.12,.02),P1,k*.84,-.02,.07,g); add(bx(.12,.14,.06,.01),P1,k*1.34,.24,.03,g); put(cy(.034,.034,.014,14),TAIL,k*1.34,.27,.064,g,HP); put(cy(.03,.03,.014,14),LAMP,k*1.34,.2,.064,g,HP); }); }
  put(cy(.05,.05,.16,14),STEEL,RR-.04,.6,0,undefined,0,0,HP);

  runningGear({drive:'front',tz:1.27,tw:.49,pitch:.145,wr:.31,tyre:.16,wo:.108,gd:.13,io:.11,rk:.8,wx:[2.32,1.52,.72,-.08,-.88,-1.68,-2.48],id:[-3.05,.6,.24],sp:[2.98,.66,.25],rr:[1.92,.32,-1.28],ry:.83,rin:.07,sag:.018,wm:W,bolts:8,ribs:6,teeth:13,pads:true});
  // shallow skirts: bolted plates over the return run, wheels left open
  SIDES.forEach(sd=>{ const z=sd*1.552; for(let i=0;i<7;i++){ const x=2.42-i*.94; add(bx(.922,.23,.02,.005),G,x,.9,z); fuse([-.3,.3].map(k=>at(bx(.022,.19,.01),x+k,.9,z+sd*.013)),G); bolts(row(-.39,.39,4,v=>[x+v,.985,z+sd*.013]),'z',STEEL); add(bx(.9,.07,.012),RUB,x,.76,z-sd*.002); } });

  // =====================================================================
  // TURRET: full-width slab house, single long wedge in front running from belt to roof, flanks leaning in, deep overhang behind
  // =====================================================================
  const T=group(-1.2,1.56,0), YM=.42, RF=1.42, ZL=1.54, ZT=1.38, TA=Math.atan((ZL-ZT)/(RF-YM));
  put(cy(1.28,1.31,.12,44),P1,0,.05,0,T); put(cy(1.24,1.24,.15,44),GAP,0,.06,0,T);
  const b0=[[1.72,.62],[1.36,1.42],[-2.2,1.48],[-2.3,1.36]], b1=[[1.92,.62],[1.5,ZL],[-2.3,ZL],[-2.42,1.42]], b2=[[.78,.58],[.52,ZT],[-2.26,ZT],[-2.36,1.28]];
  block(mir(b0),mir(b1),.12,YM,G,T); block(mir(b1),mir(b2),YM,RF,G,T);
  SIDES.forEach(sd=>{ const P=(b,i,y)=>[b[i][0],y,sd*b[i][1]]; [[P(b1,0,YM),P(b1,1,YM)],[P(b1,1,YM),P(b1,2,YM)],[P(b1,0,YM),P(b2,0,RF)],[P(b1,1,YM),P(b2,1,RF)],[P(b2,0,RF),P(b2,1,RF)],[P(b2,1,RF),P(b2,2,RF)],[P(b1,2,YM),P(b2,2,RF)]].forEach(([a,b])=>beam(a,b,.016,.016,P1,T)); });
  add(bx(.014,.014,1.16),P1,.78,RF,0,T);
  const side=(x,y,sd)=>face(x,y,sd*(ZL-(ZL-ZT)*(y-YM)/(RF-YM)),outward(sd),TA,T);
  // sloping cheeks: two bolted add-on plates each side of the gun, smoke tubes on the shoulder
  SIDES.forEach(sd=>{ const f=(u,v)=>{ const lo=[1.92-.42*u,.62+.92*u], hi=[.78-.26*u,.58+.8*u]; return V(lo[0]+(hi[0]-lo[0])*v,YM+(RF-YM)*v,sd*(lo[1]+(hi[1]-lo[1])*v)); };
    [[.05,.48],[.52,.95]].forEach(([a,b])=>[[.05,.5],[.54,.95]].forEach(([c,d])=>{ const q=[f(a,c),f(b,c),f(b,d),f(a,d)], n=q[1].clone().sub(q[0]).cross(q[3].clone().sub(q[0])).normalize(); if(n.x<0) n.negate(); const P=[], o=q.map(p=>p.clone().addScaledVector(n,.03)), i0=q.map(p=>p.clone().addScaledVector(n,-.01)), tri=(x,y,z)=>{ const c0=q[0].clone().add(q[2]).multiplyScalar(.5), m=y.clone().sub(x).cross(z.clone().sub(x)); if(m.dot(x.clone().sub(c0))<0) [y,z]=[z,y]; [x,y,z].forEach(p=>P.push(p.x,p.y,p.z)); };
      tri(o[0],o[1],o[2]); tri(o[0],o[2],o[3]); for(let i=0;i<4;i++){ const j=(i+1)%4; tri(i0[i],i0[j],o[j]); tri(i0[i],o[j],o[i]); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); add(g,G,0,0,0,T);
      const e=(u,v)=>f(a+(b-a)*u,c+(d-c)*v).addScaledVector(n,.034); bolts([[.12,.12],[.88,.12],[.12,.88],[.88,.88]].map(([u,v])=>e(u,v).toArray()),'y',STEEL,T,.014); }));
    smoke(1.33,.74,sd*1.37,sd*.9,4,1,P1,T); });
  SIDES.forEach(sd=>{
    // crew door with hinges and vision slit, forward on the flank
    { const g=side(.32,.8,sd); add(bx(.82,.86,.05,.012),G,0,0,.01,g); const d=group(0,0,.036,g); door(d,.7,.76,G); add(bx(.2,.07,.05,.01),P1,.02,.22,.045,d); add(bx(.14,.035,.01),GLASS,.02,.22,.073,d); grab([-.46,-.22,-.02],[-.46,.22,-.02],[0,0,.06],STEEL,d); }
    { const g=side(-.62,.78,sd); if(sd<0) louvre(g,.66,.6,10,G); else door(g,.66,.66,G); }
    // long stowage boxes along the bustle, number on the last one
    { const g=side(-1.62,.72,sd); locker(g,1.12,.42,.16,G); number('241',.0,-.02,.17,1,g,.22); const h=side(-1.62,1.13,sd); locker(h,1.12,.26,.12,G); }
    fuse([at(bx(3.4,.012,.012),-.5,YM+.1,sd*(ZL-.014))],P1,T); { const g=side(-.6,1.31,sd); grab([-.55,0,0],[.5,0,0],[0,0,.05],STEEL,g); }
    [.4,-1.0,-2.14].forEach(x=>put(tor(.042,.013,6,14),STEEL,x,RF+.03,sd*1.28,T));
    bolts(row(-2.1,1.3,16,x=>[x,.34,sd*(x>1.2?1.51:1.525)]),'z',STEEL,T,.012); });
  // ---------- gun: deep armoured shroud, cloth gaiter, recoil cradle, plain stepped tube, long slotted brake ----------
  const GN=group(1.42,.68,0,T);
  extrude([[-.4,-.44],[.5,-.4],[.72,-.24],[.72,.2],[.3,.44],[-.4,.72]],1.1,G,0,GN,.03); SIDES.forEach(k=>{ bolts([[.5,-.25],[.58,.0],[.4,.25]].map(([x,y])=>[x,y,k*.555]),'z',STEEL,GN); });
  add(bx(.14,.46,.54,.06),CANV,.77,-.01,0,GN); [0,1,2].forEach(i=>add(bx(.012,.474,.554),CANV2,.73+i*.04,-.01,0,GN));
  { const tube=(a,b,ra,rb,m,y=0,z=0,s=26)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP), M1=7.5;
    tube(.76,2.0,.2,.19,GS); tube(2.0,2.12,.19,.155,GS); [1.0,1.5,1.98].forEach(x=>{ tube(x-.022,x+.022,.206,.204,STEEL); add(bx(.05,.12,.28,.01),P1,x,.18,0,GN); });
    SIDES.forEach(k=>{ tube(.76,1.86,.058,.058,GS,.235,k*.105,18); tube(1.86,1.94,.044,.044,STEEL,.235,k*.105,16); }); tube(.76,1.62,.05,.05,GS,-.23,0,18); tube(1.62,1.7,.036,.036,STEEL,-.23,0,14);
    // tube in three steps with sleeve clamps
    tube(2.1,3.7,.145,.132,GS); tube(3.7,3.74,.14,.14,STEEL); tube(3.74,5.3,.126,.114,GS); tube(5.3,5.34,.122,.122,STEEL); tube(5.34,6.62,.11,.102,GS); [2.6,3.2,4.3,4.85,5.9].forEach(x=>{ const r=.148-(x-2.1)*.0098; tube(x-.016,x+.016,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,GN); });
    fuse([at(bx(1.5,.006,.012),2.9,.14,0,0,0,-.008),at(bx(1.46,.006,.012),4.52,.121,0,0,0,-.0077)],GAP,GN);
    // brake: thick sleeve with six slanted vents a side
    tube(6.58,6.7,.112,.146,STEEL); tube(6.7,7.44,.148,.148,STEEL,0,0,28); tube(7.44,M1,.148,.13,STEEL); tube(M1-.004,M1+.004,.0775,.0775,GAP,0,0,22); [6.72,7.42].forEach(x=>tube(x-.016,x+.016,.156,.156,DARK,0,0,28));
    SIDES.forEach(k=>{ for(let i=0;i<6;i++){ const x=6.8+i*.108; put(bx(.052,.17,.05),GAP,x,0,k*.127,GN,0,0,-.18); put(bx(.014,.18,.05),DARK,x+.036,0,k*.135,GN,0,0,-.18); } });
    add(bx(.24,.12,.18,.015),P1,1.24,.345,0,GN); add(bx(.012,.08,.14),GLASS,1.364,.35,0,GN); }
  // ---------- roof: commander right with the heavy gun on his ring, gunner left, sights, cooling units, loading gear covers ----------
  { const C=group(.04,RF,.76,T); put(cy(.41,.45,.14,34),G,0,.07,0,C); hatch(0,.135,0,.28,G,C,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.38,.12,Math.sin(a)*.38,a,P1,C,.12); }
    put(tor(.44,.018,6,32),STEEL,0,.14,0,C,HP); put(cy(.03,.04,.24,12),STEEL,.4,.25,-.18,C); add(bx(.16,.04,.12,.01),P1,.4,.36,-.18,C); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,.4,.42,-.18+k,C)); const HMG=group(.4,.46,-.18,C); HMG.rotation.z=.04; m2(HMG,P1,1);
    // shield plates either side of the gun
    SIDES.forEach(k=>put(bx(.016,.34,.26,.004),G,.52,.47,-.18+k*.22,C,0,k*.25,.14)); add(bx(.08,.03,.5),STEEL,.47,.36,-.18,C); }
  hatch(-.14,RF,-.78,.27,G,T,PI); [-.5,.05,.6].forEach(a=>scope(-.14+Math.cos(a)*.38,RF,-.78+Math.sin(a)*.38,a,P1,T,.13));
  { const g=group(.4,RF-.02,-.86,T); add(bx(.36,.3,.36,.018),G,0,.15,0,g); add(bx(.012,.19,.26),GAP,.182,.17,0,g); add(bx(.012,.13,.18),GLASS,.188,.18,0,g); put(bx(.15,.012,.36),P1,.23,.305,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.15,.22,.012),P1,.24,.17,k*.2,g,0,-k*.25)); bolts([-.14,.14].flatMap(k=>[[k,.305,-.14],[k,.305,.14]]),'y',STEEL,g,.01); }
  SIDES.forEach(s=>{ panel(-1.18,RF,s*.86,.7,.76,G,T); [-.18,.18].forEach(z=>grab([-1.0,RF+.02,s*.86+z-.06],[-1.0,RF+.02,s*.86+z+.06],[0,.04,0],STEEL,T)); });
  panel(-1.05,RF,0,1.0,.72,G,T); fuse([-.3,0,.3].map(x=>at(bx(.03,.02,.6),-1.05+x,RF+.028,0)),P1,T); put(cy(.13,.14,.05,24),P1,-.32,RF+.02,-.12,T); put(cy(.1,.1,.02,24),GAP,-.32,RF+.048,-.12,T); put(cy(.15,.15,.014,24),P1,-.32,RF+.075,-.12,T); fuse([0,1,2,3].map(i=>at(cy(.01,.01,.06,6),-.32+Math.cos(i*HP)*.115,RF+.05,-.12+Math.sin(i*HP)*.115)),STEEL,T);
  add(bx(.5,.18,1.1,.02),G,-1.92,RF+.09,-.62,T); add(bx(.52,.016,1.12),P1,-1.92,RF+.185,-.62,T); SIDES.forEach(k=>{ const z=-.62+k*.27; put(cy(.19,.19,.02,28),GAP,-1.92,RF+.195,z,T); fuse([.06,.12,.17].map(r=>at(tor(r,.006,5,24),-1.92,RF+.208,z,HP)).concat([0,HP].map(a=>at(bx(.37,.01,.02),-1.92,RF+.206,z,0,a))),P1,T); }); { const g=face(-1.67,RF+.09,-.62,HP,0,T); louvre(g,.94,.12,4,P1); }
  cloth(.5,1.0,TEAM,-1.92,RF+.012,.62,T,0,.003); [.36,.88].forEach(z=>add(bx(.54,.008,.022),RUB,-1.92,RF+.026,z,T));
  fuse([at(bx(.012,.01,2.7),-.68,RF+.002,0),at(bx(.012,.01,2.7),-1.6,RF+.002,0)],P1,T);
  whip(-2.24,RF-.01,-1.18,2.0,T); whip(-2.24,RF-.01,1.18,1.6,T); windMast(-2.26,RF-.01,.02,T); SIDES.forEach(s=>warner(.62,RF-.01,s*1.2,T)); cable([[.3,RF+.02,-.62],[.05,RF+.014,-.36],[-.4,RF+.014,-.34],[-.5,RF+.014,-.1]],.012,RUB,T,16);
  // ---------- turret back: charge port, big lockers, bed rolls on a rail ----------
  { const g=face(-2.39,.76,0,-HP,.03,T); door(g,.8,.76,G); put(cy(.13,.13,.03,26),P1,0,-.08,.04,g,HP); put(cy(.1,.1,.02,24),STEEL,0,-.08,.06,g,HP); SIDES.forEach(k=>{ locker(g,.74,.56,.3,G,k*.86,.14); locker(g,.74,.26,.26,G,k*.86,-.3); }); rod([-1.2,.5,.12],[1.2,.5,.12],.013,STEEL,g); [-1.2,-.42,.42,1.2].forEach(x=>rod([x,.5,-.02],[x,.5,.12],.011,STEEL,g)); }
  SIDES.forEach(sd=>roll(-2.58,1.28,sd*.84,.7,.085,sd>0?NET:BAG,T));
  JG.project();
}});
