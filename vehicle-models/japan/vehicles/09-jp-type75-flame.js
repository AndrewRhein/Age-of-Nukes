// Type 75 130 mm multiple rocket launcher (JGSDF): Type 73 carrier hull on five road wheels, 30 tubes in a wide flat box over the rear roof.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type75-flame', nation:'Japan', name:'Type 75 rocket launcher', role:'Flame tank — 30 thermobaric 130 mm rockets in a box launcher', build(K){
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
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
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
  // =====================================================================
  // HULL: 5.8 m welded aluminium box, full width over the tracks, one straight sloping bow, driver right and bow gunner left
  // =====================================================================
  const DECK=1.6, YB=1.04, GX=1.72, NX=2.76, SL=(DECK-1.1)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, HW=1.36, HR=1.27, RR=-2.8;
  extrude([[RR+.02,.62],[RR+.2,.42],[2.12,.42],[2.72,.82],[2.74,1.08],[RR+.02,1.08]],1.86,G,0,undefined,.012);
  extrude([[RR,YB-.03],[NX-.02,YB-.03],[NX,YB+.0],[NX,1.1],[NX-.04,1.12],[RR,1.12]],HW*2,G,0,undefined,.01);
  solid([[RR,1.1,HW],[NX,1.1,HW]],[[RR+.05,DECK,HR],[GX,DECK,HR]],G);
  const LEAN=Math.atan((HW-HR)/(DECK-1.1)), sZ=y=>HW-Math.max(0,y-1.1)*(HW-HR)/(DECK-1.1), wall=(x,y,sd)=>face(x,y,sd*sZ(y),outward(sd),y>1.1?LEAN:0);
  SIDES.forEach(sd=>{ // weld seams, fender lips, mud flaps, tow hooks, lamps
    beam([RR,1.11,sd*HW],[NX,1.11,sd*HW],.016,.016,P1); beam([RR+.05,DECK,sd*HR],[GX,DECK,sd*HR],.014,.014,P1); beam([GX,DECK,sd*HR],[NX,1.1,sd*HW],.014,.014,P1);
    extrude([[2.5,1.0],[2.74,.98],[2.85,.9],[2.88,.78],[2.892,.784],[2.865,.915],[2.75,1.0],[2.5,1.02]],.44,P1,sd*1.17,undefined,0); put(bx(.018,.24,.4),RUB,2.875,.68,sd*1.17,undefined,0,0,.06); put(bx(.018,.34,.4),RUB,RR-.005,.86,sd*1.17);
    [2.2,1.3,.4,-.5,-1.4,-2.3].forEach(x=>add(bx(.018,.09,.34),P1,x,.985,sd*1.16));
    hook(2.76,.84,sd*.62,1,P1); lampBox(2.5,glY(2.5)+.2,sd*.98); add(bx(.14,.1,.32,.01),P1,2.46,glY(2.46)+.045,sd*.98); add(bx(.07,.05,.06,.01),P1,2.66,glY(2.66)+.03,sd*1.27); add(bx(.01,.03,.045),AMB,2.7,glY(2.66)+.035,sd*1.27);
    [1.6,-2.66].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DECK+.03,sd*1.18,undefined,0,HP)); });
  add(bx(.014,.012,HR*2),P1,GX,DECK+.003,0); add(bx(.012,.01,HR*2),P1,.26,DECK+.002,0); bolts(row(-1.2,1.2,15,z=>[NX+.002,1.07,z]),'x',STEEL);
  // lower bow: transmission cover with a ring of bolts, tow eye
  put(bx(.03,.5,1.7,.01),G,2.43,.62,0,undefined,0,0,-.98); bolts(row(-.76,.76,9,z=>[2.63,.7,z]),'x',STEEL); [-.55,0,.55].forEach(z=>put(bx(.05,.42,.045),P1,2.45,.61,z,undefined,0,0,-.98)); put(cy(.045,.045,.14,14),STEEL,2.76,.74,0,undefined,0,0,HP);
  // ---------- bow plate: folded wave board, ball-mounted machine gun left, headlamp conduits, spare links ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  add(bx(.44,.03,1.5,.008),G,.78,.03,.1,GF); fuse([-.62,-.2,.22,.64,.82].map(z=>at(bx(.4,.018,.03),.78,.05,z)),P1,GF); fuse([-.5,.1,.7].map(z=>at(cy(.018,.018,.16,10),1.02,.035,z,HP)),STEEL,GF); [-.3,.5].forEach(z=>grab([.6,.045,z-.07],[.6,.045,z+.07],[0,.035,0],STEEL,GF));
  { const S=group(.28,0,-.68,GF); put(cy(.2,.22,.05,28),P1,0,.02,0,S); put(lathe([[.17,0],[.165,.05],[.13,.1],[.07,.125],[0,.13]],26),GS,0,.03,0,S); bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.195,.05,Math.sin(i*PI/4)*.195]),'y',STEEL,S,.011);
    const Q=group(.03,.1,0,S); Q.rotation.z=GA; put(cy(.034,.034,.3,14),STEEL,.2,.0,0,Q,0,0,HP); fuse([0,1,2,3,4].map(i=>at(bx(.016,.07,.02),.13+i*.045,0,0)),GAP,Q); put(cy(.011,.013,.3,10),STEEL,.46,0,0,Q,0,0,-HP); put(cy(.018,.018,.03,10),STEEL,.6,0,0,Q,0,0,HP); }
  for(let i=0;i<4;i++) add(bx(.11,.04,.3,.01),LINK,.24+i*.0,.025,.02+0*i+(i-1.5)*.0+0,GF).position.set(.2+i*.125,.022,.98);
  add(bx(.5,.03,.03),STEEL,.39,.045,.98,GF); add(bx(.022,.06,2.3),P1,1.1,.03,0,GF);
  // ---------- roof: driver right, bow gunner left, commander's cupola between them, 12.7 mm gun ----------
  hatch(1.3,DECK-.005,.74,.25,G,undefined,PI*.6); [-.55,0,.55].forEach(a=>scope(1.3+Math.cos(a)*.36,DECK-.01,.74+Math.sin(a)*.36,a,P1,undefined,.16));
  hatch(1.3,DECK-.005,-.74,.25,G,undefined,-PI*.6); [-.4,.3].forEach(a=>scope(1.3+Math.cos(a)*.36,DECK-.01,-.74+Math.sin(a)*.36,a,P1,undefined,.15));
  { const CU=group(.72,DECK,0); put(cy(.36,.4,.16,32),G,0,.07,0,CU); hatch(-.04,.14,0,.24,G,CU,PI); for(let i=0;i<7;i++){ const a=-1.5+i*.5; scope(Math.cos(a)*.33,.13,Math.sin(a)*.33,a,P1,CU,.13); } bolts(Array.from({length:14},(_,i)=>[Math.cos(i*PI/7)*.385,.05,Math.sin(i*PI/7)*.385]),'y',STEEL,CU,.01); }
  put(cy(.05,.07,.26,14),STEEL,1.22,DECK+.12,.0); add(bx(.16,.04,.12,.01),P1,1.22,DECK+.26,0); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,1.22,DECK+.32,k)); const HMG=group(1.22,DECK+.36,0); HMG.rotation.z=.04; m2(HMG,P1,-1);
  grille(.62,DECK,-.86,.6,.62,10,G); panel(.62,DECK,.86,.6,.62,G); grab([.62,DECK+.02,.79],[.62,DECK+.02,.93],[0,.035,0],STEEL); put(cy(.055,.06,.03,18),P1,.98,DECK+.02,-.36); put(lathe([[.12,0],[.12,.03],[.08,.04],[.08,.07],[.13,.075],[.13,.095],[.08,.115],[0,.12]],22),P1,.92,DECK,.42);
  SIDES.forEach(sd=>{ add(bx(.36,.012,.34),TEAM,1.52,DECK+.006,sd*.32); });
  roll(.1,DECK+.1,.72,.8,.1,NET); roll(.1,DECK+.1,-.66,.7,.09,BAG); [.45,1.0,-.4,-.92].forEach(z=>add(bx(.26,.02,.04),STEEL,.1,DECK+.01,z)); add(bx(.3,.17,.36,.02),P1,.06,DECK+.09,0); add(bx(.32,.02,.38,.006),P1,.06,DECK+.18,0);
  // ---------- upper sides: exhaust left, lockers, tools, number, unbroken stripe along the fender ----------
  { const S=wall(.72,1.36,-1); add(bx(.86,.3,.07,.012),P1,0,0,.03,S); add(bx(.76,.22,.012),SOOT,0,0,.066,S); for(let k=0;k<9;k++) put(bx(.03,.22,.035),P1,-.34+k*.085,0,.072,S,0,.5); bolts(row(-.38,.38,6,k=>[k,.13,.066]).concat(row(-.38,.38,6,k=>[k,-.13,.066])),'z',STEEL,S,.011); }
  { const S=wall(-.36,1.35,-1); locker(S,.9,.34,.1,G); const Q=wall(.62,1.35,1); locker(Q,1.0,.34,.1,G); }
  SIDES.forEach(sd=>{ const D=wall(-1.95,1.35,sd); locker(D,.8,.34,.1,G); { const E0=wall(1.4,1.32,sd); add(bx(.46,.24,.02,.006),G,0,0,.01,E0); bolts([-.19,0,.19].flatMap(k=>[-.09,.09].map(y=>[k,y,.022])),'z',STEEL,E0,.011); }
    fuse(row(-2.4,1.5,3,x=>at(bx(.03,.44,.02),x,1.34,sd*(sZ(1.34)+.004),-sd*LEAN)),G);
    number('57',0,0,.006,1,wall(-1.31,1.36,sd),.22);
    add(bx(5.4,.066,.012),TEAM,-.02,1.066,sd*(HW+.004)); bolts(row(-2.65,2.6,18,x=>[x,1.145,sd*(HW-.006)]),'z',STEEL,undefined,.01); });
  { const Q=wall(-.62,1.36,1); rod([-.42,.06,.03],[.36,.06,.03],.016,WOOD,Q); add(bx(.2,.18,.012),STEEL,.42,.06,.03,Q); rod([-.4,-.06,.03],[.4,-.06,.03],.013,STEEL,Q); [-.24,.18].forEach(k=>add(bx(.03,.22,.045),STEEL,k,0,.012,Q)); }
  SIDES.forEach(sd=>{ towCable([[1.55,DECK+.02,sd*1.2],[.8,DECK+.022,sd*1.215],[-.5,DECK+.022,sd*1.21],[-1.7,DECK+.022,sd*1.215],[-2.6,DECK+.02,sd*1.17]]); [1.1,-.1,-1.4].forEach(x=>add(bx(.03,.04,.06),STEEL,x,DECK+.012,sd*1.212)); });
  // ---------- rear plate: loading door, lockers, cans, lamps ----------
  { const g=face(RR,1.12,0,-HP,0); door(g,.9,.72,G); add(bx(.2,.07,.05,.01),P1,0,.22,.05,g); add(bx(.14,.034,.01),GLASS,0,.22,.078,g); add(bx(.9,.03,.18),STEEL,0,-.44,.08,g);
    SIDES.forEach(k=>{ locker(g,.5,.34,.16,G,k*.8,.2); add(bx(.34,.44,.14,.03),P1,k*.72,-.24,.09,g); fuse([at(bx(.3,.02,.15),k*.72,-.12,.09),at(bx(.3,.02,.15),k*.72,-.36,.09)],STEEL,g); put(cy(.03,.03,.03,12),STEEL,k*.62,.0,.1,g);
      add(bx(.1,.14,.05,.01),P1,k*1.2,.18,.02,g); put(cy(.034,.034,.014,14),TAIL,k*1.2,.21,.05,g,HP); put(cy(.03,.03,.014,14),LAMP,k*1.2,.14,.05,g,HP); }); }
  SIDES.forEach(sd=>hook(RR,.66,sd*.62,-1,P1)); put(cy(.045,.045,.16,14),STEEL,RR-.04,.58,0,undefined,0,0,HP); whip(.98,DECK,-1.1,2.0);

  runningGear({drive:'front',tz:1.17,tw:.38,pitch:.13,wr:.32,tyre:.12,wo:.085,gd:.1,io:.085,wx:[1.72,.88,.04,-.8,-1.64],id:[-2.36,.6,.25],sp:[2.36,.69,.23],rr:[],ride:[1.72,.88,.04,-.8,-1.64],ry:.722,rin:.05,sag:.018,wm:W,bolts:8,ribs:6,teeth:12,pads:true});

  // =====================================================================
  // TURNTABLE: ring, low frame, two bearers with the elevation rams, sight post on the left
  // =====================================================================
  const T=group(-1.15,1.6,0), PX=-1.0, PY=.27;
  put(cy(.98,1.0,.05,44),P1,0,.02,0,T); put(cy(.93,.93,.07,44),STEEL,0,.04,0,T); bolts(Array.from({length:26},(_,i)=>[Math.cos(i*PI/13)*.955,.05,Math.sin(i*PI/13)*.955]),'y',STEEL,T,.012);
  add(bx(1.95,.1,1.5,.012),G,-.12,.11,0,T);
  SIDES.forEach(s=>{ extrude([[-1.18,.1],[-.42,.1],[-.8,.36],[-1.12,.36],[-1.18,.3]],.08,G,s*.72,T,.01); put(cy(.09,.09,.05,22),STEEL,PX,PY,s*.79,T,HP); bolts(Array.from({length:6},(_,i)=>[PX+Math.cos(i*PI/3)*.07,PY+Math.sin(i*PI/3)*.07,s*.82]),'z',STEEL,T,.01);
    put(cy(.055,.055,.8,18),P1,.28,.2,s*.42,T,0,0,HP); put(cy(.034,.034,.3,16),LAMP,-.26,.2,s*.42,T,0,0,HP); add(bx(.12,.1,.12,.01),P1,.7,.19,s*.42,T); add(bx(.12,.1,.12,.01),P1,-.42,.19,s*.42,T);
    add(bx(.12,.14,.18,.01),P1,.78,.2,s*.62,T); add(bx(.13,.025,.2),RUB,.78,.278,s*.62,T); });
  // sight post: bracket off the frame, drum, periscope head
  { const S=group(.62,.12,-1.2,T); add(bx(.2,.06,.56,.01),P1,0,-.01,.26,S); put(cy(.07,.09,.12,20),P1,0,.08,0,S); put(cy(.05,.05,.3,18),STEEL,0,.26,0,S); add(bx(.18,.2,.16,.014),P1,0,.48,0,S); put(cy(.045,.045,.05,18),STEEL,.1,.5,0,S,0,0,HP); put(cy(.036,.036,.012,18),GLASS,.13,.5,0,S,0,0,HP); put(cy(.03,.035,.1,14),RUB,-.12,.47,0,S,0,0,HP); put(cy(.06,.06,.02,18),STEEL,0,.35,0,S); put(cy(.05,.05,.03,16),DARK,0,.32,.08,S,HP); }
  // ---------- launcher pack: thirty tubes, three rows of ten, in a ribbed box open at the muzzles ----------
  const B=group(PX,PY,0,T);
  const X0=-.36, X1=1.92, BL=X1-X0, Y0=.055, HB=.7, HZ=1.09, PT=.2, RT=.083, tz=[...Array(10)].map((_,i)=>(i-4.5)*PT), ty=[-1,0,1].map(k=>Y0+HB/2+k*PT);
  const slabX=(z0,y0,z1,y1,holes,d,x,mat)=>{ const sh=new THREE.Shape([[-z0,y0],[-z1,y0],[-z1,y1],[-z0,y1]].map(p=>new THREE.Vector2(...p))); holes.forEach(h=>sh.holes.push(h)); const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:9}); g.rotateY(HP); return add(g,mat,x,0,0,B); };
  const circ=(z,y,r)=>{ const p=new THREE.Path(); p.absarc(-z,y,r,0,PI*2,true); return p; }, cells=tz.flatMap(z=>ty.map(y=>[z,y]));
  // skins
  add(bx(BL,.03,HZ*2),G,(X0+X1)/2,Y0+.015,0,B); add(bx(BL,.03,HZ*2),G,(X0+X1)/2,Y0+HB-.015,0,B); SIDES.forEach(s=>add(bx(BL,HB,.03),G,(X0+X1)/2,Y0+HB/2,s*(HZ-.015),B));
  slabX(-HZ+.02,Y0+.02,HZ-.02,Y0+HB-.02,cells.map(([z,y])=>circ(z,y,RT)),.03,X1-.1,P1); slabX(-HZ+.02,Y0+.02,HZ-.02,Y0+HB-.02,cells.map(([z,y])=>circ(z,y,.07)),.03,X0+.06,P1);
  const HEAT=paint(0x77766a), NOSE=M(0x74735f,{roughness:.6,flatShading:false}), lip=lathe([[.086,-.03],[.086,.05],[.082,.058],[.075,.058],[.071,.05],[.071,-.34]],18), nose=lathe([[.062,-.24],[.062,-.14],[.052,-.07],[.034,-.015],[.018,.012],[0,.016]],16), tail=lathe([[.066,-.02],[.066,.02],[.058,.03],[.03,.008],[.022,.024],[0,.024]],16);
  cells.forEach(([z,y])=>{ put(lip,HEAT,X1-.072,y,z,B,0,0,-HP); put(nose,NOSE,X1-.15,y,z,B,0,0,-HP); put(cy(.071,.071,.02,16),GAP,X1-.4,y,z,B,0,0,-HP); put(tail,P1,X0+.062,y,z,B,0,0,HP); });
  bolts(tz.slice(0,-1).flatMap(z=>ty.slice(0,-1).map(y=>[X1-.07,y+PT/2,z+PT/2])),'x',STEEL,B,.011);
  // frames round the box, ribs, corner angles, lifting eyes, access covers
  const FR=[X0+.03,X0+.47,X0+.91,X0+1.35,X0+1.79,X1-.03];
  FR.forEach((x,i)=>{ const w=i===0||i===5?.06:.04; fuse([at(bx(w,.05,HZ*2+.09),x,Y0+HB+.012,0),at(bx(w,.05,HZ*2+.09),x,Y0-.01,0),at(bx(w,HB+.04,.06),x,Y0+HB/2,HZ+.018),at(bx(w,HB+.04,.06),x,Y0+HB/2,-HZ-.018)],i%5?G:P1,B); bolts(row(-.95,.95,8,z=>[x,Y0+HB+.038,z]),'y',STEEL,B,.01); });
  SIDES.forEach(s=>{ [Y0+.02,Y0+HB-.02].forEach(y=>add(bx(BL,.045,.045,.006),P1,(X0+X1)/2,y,s*(HZ-.005),B));
    for(let i=0;i<5;i++){ const a=FR[i], b=FR[i+1], xm=(a+b)/2; if(i%2===0) beam([a+.03,Y0+.06,s*(HZ+.006)],[b-.03,Y0+HB-.06,s*(HZ+.006)],.03,.016,G,B); else { add(bx(b-a-.1,.42,.018,.004),G,xm,Y0+HB/2,s*(HZ+.004),B); bolts([-.13,.13].flatMap(k=>[-.17,0,.17].map(y=>[xm+k,Y0+HB/2+y,s*(HZ+.014)])),'z',STEEL,B,.01); } }
    [FR[1],FR[4]].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,Y0+HB+.07,s*.9,B)); grab([X1-.36,Y0+.3,s*(HZ+.012)],[X1-.16,Y0+.3,s*(HZ+.012)],[0,0,s*.045],STEEL,B); });
  add(bx(.36,.008,1.9),TEAM,(FR[2]+FR[3])/2,Y0+HB+.004,0,B); [[0,-.5],[0,.5],[1,-.5],[1,.5],[3,-.5],[3,.5],[4,-.5],[4,.5]].forEach(([i,z])=>{ add(bx(.34,.014,.84,.003),i===3?P1:G,(FR[i]+FR[i+1])/2,Y0+HB+.006,z,B); });
  // front lip, hinged weather cover folded back on the roof edge
  fuse([at(bx(.12,.018,HZ*2+.06),X1+.02,Y0+HB+.018,0,0,0,-.12)],P1,B); fuse(row(-.9,.9,5,z=>at(cy(.016,.016,.14,10),X1-.03,Y0+HB+.03,z,HP)),STEEL,B);
  // cradle: longerons, trunnion shaft, cross members, ram lugs, firing looms
  SIDES.forEach(s=>{ add(bx(2.0,.09,.1,.01),P1,.78,.02,s*.62,B); add(bx(.26,.16,.06,.01),P1,0,.0,s*.64,B); fuse(row(-.1,1.7,6,x=>at(bx(.025,.08,.14),x,.02,s*.62)),P1,B); });
  put(cy(.05,.05,1.56,18),STEEL,0,0,0,B,HP); [.4,1.0,1.6].forEach(x=>add(bx(.08,.06,1.2,.008),P1,x,.025,0,B));
  SIDES.forEach(s=>cable([[X0+.04,Y0+.14,s*.42],[X0-.05,Y0+.0,s*.44],[X0+.06,-.03,s*.42],[X0+.3,-.02,s*.38]],.016,RUB,B,16)); fuse(ty.map(y=>at(bx(.014,.018,1.96),X0+.035,y-.1,0)),RUB,B); add(bx(.07,.24,.3,.012),P1,X0+.0,Y0+HB/2,0,B);
  JG.project();
}});
