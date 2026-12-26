// Type 74 tank (JGSDF): smooth cast turret, five large road wheels without return rollers, 105 mm gun with a searchlight beside it.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type74', nation:'Japan', name:'Type 74', role:'Light tank — 105 mm rifled gun, cast turret', build(K){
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
  // smooth cast shape from stacked rings [[x,z],...] at given heights, closed on top
  function loft(rings, ys, mat, par){
    const n = rings[0].length, P=[], U=[], I=[];
    rings.forEach((r,k) => r.forEach(([x,z]) => { P.push(x,ys[k],z); U.push(x+z*.55, ys[k]+z*.9); }));
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, a=k*n+i, b=k*n+j, c=a+n, d=b+n; I.push(a,c,b, b,c,d); }
    const t = rings.length-1, c0 = P.length/3; P.push(0,ys[t],0); U.push(0,ys[t]);
    for(let i=0;i<n;i++) I.push(t*n+i, c0, t*n+(i+1)%n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
    return add(g, mat, 0,0,0, par);
  }
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  function bin(x,y,z,l,h,w,out,mat,par,lines=true){
    add(bx(l,h-.02,w,.02),mat,x,y+(h-.02)/2,z,par); add(bx(l+.014,.03,w+.014,.012),mat,x,y+h-.015,z,par);
    if(lines){ const e=z+out*(w/2+.008);
      fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL,par);
      fuse([-.3,.3].map(k=>at(cy(.01,.01,.07,6),x+k*l,y+h+.003,z-out*(w/2-.004),0,0,HP)),STEEL,par);
      fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-out*.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-out*.004)],mat,par); }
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
  panel(1.72,DECK,.5,.5,.66,G); grab([1.72,DECK+.02,.43],[1.72,DECK+.02,.57],[0,.04,0],STEEL); put(cy(.075,.08,.035,20),P1,1.45,DECK+.02,.02);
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
    number('38',-1.02,y+.1,z+sd*.222,sd,undefined,.15); });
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
  // TURRET: one smooth casting, pointed in front and rounded behind, sloping in all round to a flat roof
  // =====================================================================
  const T=group(.1,1.35,0), RF=.87;
  put(cy(1.06,1.09,.06,44),P1,0,.02,0,T); put(cy(1.02,1.02,.1,44),GAP,0,.05,0,T);
  const pw=(v,e)=>Math.sign(v)*Math.pow(Math.abs(v),e), ring=([y,f,r,w])=>Array.from({length:56},(_,i)=>{ const a=i/56*PI*2, c=Math.cos(a), s=Math.sin(a); return c>0?[f*pw(c,1.2),w*pw(s,.96)]:[r*pw(c,.88),w*pw(s,.92)]; });
  const CAST=[[.05,1.2,1.2,1.0],[.1,1.33,1.3,1.06],[.18,1.44,1.38,1.1],[.28,1.46,1.42,1.12],[.38,1.36,1.42,1.09],[.5,1.16,1.38,1.02],[.62,.93,1.3,.91],[.73,.73,1.2,.79],[.81,.58,1.11,.69],[.855,.46,1.03,.6],[RF,.36,.96,.52],[RF+.001,.2,.7,.35]];
  loft(CAST.map(ring),CAST.map(q=>q[0]),GS,T);
  const wall=(a,y)=>{ let k=1; while(k<CAST.length-1&&CAST[k][0]<y) k++; const A=CAST[k-1],B=CAST[k],t=(y-A[0])/(B[0]-A[0]), q=A.map((v,i)=>v+(B[i]-v)*t), c=Math.cos(a), s=Math.sin(a); return c>0?[q[1]*pw(c,1.2),q[3]*pw(s,.96)]:[q[2]*pw(c,.88),q[3]*pw(s,.92)]; };
  SIDES.forEach(sd=>{ [.95,2.45].forEach(a=>{ const [x,z]=wall(a,.62); put(tor(.045,.015,6,14),STEEL,x,.65,z*sd,T,0,HP); });
    const [sx,sz]=wall(1.72,.45); smoke(sx,.5,sd*(sz+.06),sd*1.25,3,1,P1,T);
    const L=[1.25,1.42].map(a=>wall(a,.42)); grab([L[0][0],.42,sd*(L[0][1]-.01)],[L[1][0],.42,sd*(L[1][1]-.01)],[0,.02,sd*.06],STEEL,T);
    // stowage box hung on the flank behind the dischargers
    add(bx(.5,.3,.16,.016),G,-.72,.37,sd*1.08,T); add(bx(.52,.024,.18,.008),P1,-.72,.525,sd*1.08,T); fuse([-.16,.16].map(k=>at(bx(.03,.08,.014),-.72+k,.47,sd*1.166)),STEEL,T); add(bx(.4,.08,.14),P1,-.72,.36,sd*.97,T); });
  // gun: cast mantlet with cloth cover, bare tapering tube, bore evacuator beyond the middle; white-light and infrared searchlight to its left
  const GN=group(1.1,.38,0,T);
  extrude([[-.12,-.22],[.3,-.24],[.5,-.13],[.5,.14],[.26,.26],[-.12,.25]],.6,G,0,GN,.05); add(bx(.1,.27,.36,.05),BAG,.53,0,0,GN); [0,1].forEach(i=>add(bx(.012,.285,.37),CANV2,.515+i*.034,0,0,GN)); bolts([-.23,.23].flatMap(z=>[-.08,.1].map(y=>[.505,y,z])),'x',STEEL,GN,.014);
  { const tube=(a,b,ra,rb,m,s=26)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP);
    tube(.5,.78,.115,.11,GS); tube(.78,.82,.118,.118,STEEL); tube(.82,2.62,.1,.084,GS); tube(2.6,2.68,.085,.117,GS); tube(2.68,3.24,.119,.119,GS); tube(3.24,3.33,.119,.08,GS); [2.68,3.24].forEach(x=>tube(x-.012,x+.012,.123,.123,STEEL)); tube(3.3,4.64,.079,.069,GS); tube(4.6,4.76,.076,.076,STEEL); tube(4.745,4.763,.0525,.0525,GAP,20);
    fuse([at(bx(.05,.04,.03),4.56,.076,0)],STEEL,GN); }
  { const g=group(.3,.16,-.72,GN); add(bx(.34,.52,.56,.03),G,0,.04,0,g); add(bx(.06,.56,.6,.016),P1,.18,.04,0,g); add(bx(.012,.46,.5),GAP,.212,.04,0,g); put(cy(.215,.215,.014,28),GLASS,.215,.04,0,g,0,0,HP); put(tor(.222,.014,8,28),P1,.222,.04,0,g,0,HP); add(bx(.02,.46,.02),P1,.228,.04,0,g); [-.12,.12].forEach(z=>add(bx(.02,.38,.016),P1,.228,.04,z,g));
    put(cy(.13,.17,.12,20),P1,-.2,.04,0,g,0,0,HP); add(bx(.24,.03,.4),P1,-.02,.315,0,g); for(let i=0;i<4;i++) add(bx(.02,.05,.38),P1,-.1+i*.06,.335,0,g);
    add(bx(.2,.1,.2,.012),P1,-.04,-.13,.36,g); add(bx(.2,.06,.16,.01),P1,-.04,.08,.34,g); SIDES.forEach(s=>put(cy(.03,.03,.04,12),STEEL,-.04,.04,s*.29,g,HP)); cable([[-.25,.0,.0],[-.34,-.12,.12],[-.3,-.16,.3]],.013,RUB,g,14); }
  put(cy(.024,.024,.1,12),STEEL,.5,.02,.24,GN,0,0,HP);
  // roof: commander right on a cast cupola, gunner's sight ahead of it, loader left, 12.7 mm gun between
  const CU=group(-.3,RF,.42,T); put(cy(.39,.5,.34,32),GS,0,-.09,0,CU); put(cy(.36,.38,.06,32),G,0,.1,0,CU); hatch(-.03,.12,0,.25,G,CU,PI); for(let i=0;i<7;i++){ const a=-1.5+i*.5; scope(Math.cos(a)*.35,.08,Math.sin(a)*.35,a,P1,CU,.13); }
  put(cy(.35,.42,.22,32),GS,-.34,RF-.06,-.44,T); hatch(-.34,RF+.04,-.44,.25,G,T,PI); [-.4,.5].forEach(a=>scope(-.34+Math.cos(a)*.35,RF-.02,-.44+Math.sin(a)*.35,a,P1,T,.13));
  { const g=group(.26,RF-.2,.4,T); add(bx(.34,.42,.34,.02),G,0,.17,0,g); add(bx(.012,.15,.24),GAP,.172,.27,0,g); add(bx(.012,.1,.19),GLASS,.178,.27,0,g); put(bx(.12,.012,.34),P1,.21,.375,0,g,0,0,.12); bolts([-.12,.12].flatMap(a=>[-.12,.12].map(b=>[a,.385,b])),'y',STEEL,g,.01); }
  put(cy(.07,.09,.08,18),P1,.3,RF-.03,-.32,T); put(cy(.055,.055,.07,18),GLASS,.3,RF+.03,-.32,T); put(cy(.075,.075,.016,18),P1,.3,RF+.072,-.32,T);
  put(cy(.05,.07,.2,14),STEEL,-.12,RF+.09,-.0,T); add(bx(.16,.04,.12,.01),P1,-.12,RF+.2,0,T); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,-.12,RF+.26,k,T));
  const HMG=group(-.12,RF+.3,0,T); HMG.rotation.z=.04; m2(HMG,P1,-1);
  put(lathe([[.13,0],[.13,.04],[.1,.07],[0,.08]],20),P1,-.72,RF-.005,0,T); 
  // recognition cloth over the rear roof, aerials, basket wrapped round the back of the casting
  cloth(.24,.62,TEAM,-.93,RF-.0,0,T,0,.002); SIDES.forEach(sd=>{ const [x,z]=wall(2.62,.7); whip(x,.68,z*sd,sd>0?1.8:2.1,T); });
  basket([[-.98,1.1],[-1.4,1.02],[-1.72,.74],[-1.86,.34],[-1.86,-.34],[-1.72,-.74],[-1.4,-1.02],[-.98,-1.1]],[.17,.32,.47,.6],.17,T);
  fuse([...row(-.7,.7,9,z=>rodAt(V(-1.3,.17,z),V(-1.84+Math.max(0,Math.abs(z)-.34)*.3,.17,z),.011,6)),...SIDES.flatMap(s=>[-1.02,-1.2].map(x=>rodAt(V(x,.17,s*.85),V(x,.17,s*1.08),.011,6)))],P1,T);
  roll(-1.62,.33,-.3,.72,.12,BAG,T); add(bx(.3,.24,.46,.025),NET,-1.6,.31,.36,T); roll(-1.6,.53,-.12,.6,.085,NET,T); add(bx(.26,.28,.16,.02),P1,-1.45,.32,.76,T); add(bx(.26,.28,.16,.02),P1,-1.45,.32,-.8,T);
  JG.project();
}});
