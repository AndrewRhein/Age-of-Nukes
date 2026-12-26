// Super heavy self-propelled gun: 203 mm L/60 in a big slab turret at the rear of a front-engined eight-wheel hull, folded travel lock, twin rear spades.
// Axes: +X front, +Y up, +Z right. Units = metres.
// T (turret ring) at (-1.75, 1.78, 0). GN (trunnion, child of T) at (1.50, 0.86, 0) -> world (-0.25, 2.64, 0). MUZZLE: GN (11.00, 0, 0) -> world (10.75, 2.64, 0)
// Spades are folded up against the hull: groups spade_r / spade_l, hinge line along z at (-5.42, 0.86). Travel lock lies on the glacis, hinge (2.98, 1.76).
registerVehicle({ id:'super-arty', nation:'Germany', name:'Super heavy howitzer', role:'Super heavy artillery — 203 mm L/60 gun, armoured turret, rear spades', build(K){
  // ######## GERMAN THREE-TONE CAMOUFLAGE (bronze green, leather brown, tar black) ########
  // DE.G (flat faces) / DE.GS (round parts) = camouflaged steel, DE.GREEN / DE.BROWN = small single-colour fittings.
  // DE.project() is the LAST line of build(K): patches run on from roof to wall to skirt. One tile covers 9 m.
  const DE = (() => { const {THREE,M,raw,GRAIN} = K, GRN=[55,64,46], BRN=[75,60,49], BLK=[33,34,32], N=512, TILE=9;
    let s=9029; const r=()=>(s=(s*16807)%2147483647)/2147483647, sm=t=>t*t*(3-2*t), cl=t=>Math.min(1,Math.max(0,t));
    const field=(a,b)=>{ const L=Array.from({length:a*b},r); return (x,y)=>{ const u=x/N*a, v=y/N*b, i=Math.floor(u), j=Math.floor(v), p=sm(u-i), q=sm(v-j), k=(c,d)=>L[((d%b)+b)%b*a+((c%a)+a)%a]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const f1=field(6,7), m1=field(13,15), f2=field(7,6), m2=field(15,13), edge=field(48,48), tone=field(20,20), cv=document.createElement('canvas'); cv.width=cv.height=N;
    const g=cv.getContext('2d'), im=g.createImageData(N,N);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const e=edge(x,y)*.04, a=sm(cl((f1(x,y)*.76+m1(x,y)*.2+e-.515)/.02)), b=sm(cl((f2(x,y)*.76+m2(x,y)*.2+e-.606)/.02)), w=.94+.09*tone(x,y)+.03*r(), i=(y*N+x)*4;
      for(let k=0;k<3;k++){ const c=GRN[k]+(BRN[k]-GRN[k])*a; im.data[i+k]=(c+(BLK[k]-c)*b)*w; } im.data[i+3]=255; }
    g.putImageData(im,0,0);
    const tex=new THREE.CanvasTexture(cv); tex.wrapS=tex.wrapT=THREE.RepeatWrapping; tex.encoding=THREE.sRGBEncoding; tex.anisotropy=4; tex.repeat.set(1/TILE,1/TILE);
    const mk=(map,c,o)=>{ const m=M(0xffffff,Object.assign({map,vertexColors:true},o)); m.color.copy(raw(c)); m.userData.ao=true; return m; }, rgb=a=>(a[0]<<16)+(a[1]<<8)+a[2];
    function project(){ const v=new THREE.Vector3(); K.root.updateMatrixWorld(true); K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==tex) return; const q=o.geometry=o.geometry.clone(), p=q.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); uv[i*2]=v.x-v.y*.9; uv[i*2+1]=v.z-v.y*.9; } q.setAttribute('uv',new THREE.BufferAttribute(uv,2)); }); }
    return {tex, project, G:mk(tex,0xffffff,{}), GS:mk(tex,0xffffff,{flatShading:false}), GREEN:mk(GRAIN,rgb(GRN),{}), BROWN:mk(GRAIN,rgb(BRN),{})}; })();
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
  const G=DE.G, GS=DE.GS, P1=DE.GREEN, PB=DE.BROWN, W=DE.GREEN, BAG=paint(0x565640,{roughness:.95}), NET=paint(0x434a33,{roughness:.98}), AMB=M(0x7a4d1c,{roughness:.4});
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
  function bin(x,y,z,l,h,w,out,mat,par,lines=true){
    add(bx(l,h-.02,w,.02),mat,x,y+(h-.02)/2,z,par); add(bx(l+.014,.03,w+.014,.012),mat,x,y+h-.015,z,par);
    if(lines){ const e=z+out*(w/2+.008);
      fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL,par);
      fuse([-.3,.3].map(k=>at(cy(.01,.01,.07,6),x+k*l,y+h+.003,z-out*(w/2-.004),0,0,HP)),STEEL,par);
      fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-out*.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-out*.004)],mat,par); }
  }
  function gunTube(par,x0,x1,mat,evac,S=1){
    const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb*S,ra*S,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,par,0,0,-HP);
    const L=x1-x0, e0=x0+L*evac, e1=e0+.62;
    tube(x0-.1,x0+.32,.135,.128,mat); tube(x0+.32,e0-.05,.112,.108,mat);
    tube(e0-.05,e0+.03,.108,.142,mat); tube(e0+.03,e1-.05,.142,.142,mat); tube(e1-.05,e1+.04,.142,.103,mat);
    tube(e1+.04,x1-.34,.102,.092,mat); tube(x1-.34,x1,.081,.081,STEEL); tube(x1-.05,x1+.002,.088,.088,STEEL); put(cy(.07,.07,.024,22),GAP,x1-.008,0,0,par,0,0,-HP);
    const cl=[x0+.33,x0+L*.27,e0-.07,e1+.06,x0+L*.66,x0+L*.78,x1-.35];
    cl.forEach((x,i)=>{ const r=(i<3?.1135:.1045)*S; tube(x-.014,x+.014,r,r,i%2?STEEL:P1); add(bx(.03,.03,.022),STEEL,x,r+.006,0,par); });
    // seams along the sleeve and the reference mirror
    fuse([at(bx(e0-x0-.45,.006,.01),(x0+.32+e0)/2,.112*S,0),at(bx(x1-e1-.45,.006,.01),(e1+x1-.3)/2,.099*S,0)],GAP,par);
    add(bx(.09,.05,.07,.01),mat,x1-.12,.112*S,0,par); add(bx(.012,.03,.045),GLASS,x1-.17,.112*S,0,par);
  }
  function gunSight(x,y,z,mat,par){ const g=group(x,y,z,par); add(bx(.5,.34,.4,.018),mat,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),mat,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),mat,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),mat,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
  function tile(q,u0,u1,v0,v1,t,mat,par,bolt=true,mid=[0,.25,0]){
    const [A,B,C,D]=q.map(p=>V(...p)), at2=(u,v)=>A.clone().lerp(B,u).lerp(D.clone().lerp(C,u),v);
    const n=B.clone().sub(A).cross(D.clone().sub(A)).normalize(), c=at2(.5,.5); if(n.dot(c.clone().sub(V(...mid)))<0) n.negate();
    const base=[at2(u0,v0),at2(u1,v0),at2(u1,v1),at2(u0,v1)], cc=base.reduce((a,b)=>a.add(b),V(0,0,0)).multiplyScalar(.25), ins=Math.min(t*.5,.02);
    const top=base.map(p=>p.clone().add(cc.clone().sub(p).normalize().multiplyScalar(ins)).addScaledVector(n,t)), low=base.map(p=>p.clone().addScaledVector(n,-.01)), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)), o=a.clone().add(b).add(d).multiplyScalar(1/3).sub(cc); if(m.dot(o)<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<4;i++){ const j=(i+1)%4; tri(low[i],low[j],top[j]); tri(low[i],top[j],top[i]); } tri(top[0],top[1],top[2]); tri(top[0],top[2],top[3]);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); const mesh=add(g,mat,0,0,0,par);
    if(bolt){ const Q=new THREE.Quaternion().setFromUnitVectors(V(0,1,0),n); fuse(top.map(p=>({g:cy(.013,.013,.018,6),m:new THREE.Matrix4().compose(p.clone().add(cc.clone().sub(p).normalize().multiplyScalar(.05)).addScaledVector(n,cc.clone().sub(base[0]).dot(n)*0+.004),Q,V(1,1,1))})),STEEL,par); }
    return mesh;
  }
  function basket(pts,ys,gap,par){ const L=[], r=.0125;
    for(let i=0;i<pts.length-1;i++){ const p=pts[i], q=pts[i+1], d=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.max(1,Math.round(d/gap));
      ys.forEach(y=>L.push(rodAt(V(p[0],y,p[1]),V(q[0],y,q[1]),r,6)));
      for(let k=0;k<n+(i===pts.length-2?1:0);k++){ const t=k/n, m=L2(p,q,t); L.push(rodAt(V(m[0],ys[0],m[1]),V(m[0],ys[ys.length-1],m[1]),r,6)); } }
    fuse(L,P1,par); }
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  // round radiator fan grille: well, rim, concentric rings and spokes
  function fanGrille(x,y,z,r,mat,par){ put(cy(r,r,.02,36),GAP,x,y+.006,z,par); put(tor(r,.032,8,40),mat,x,y+.02,z,par,HP); put(cy(r*.2,r*.22,.05,20),mat,x,y+.025,z,par);
    const L=[]; for(let q=r*.32;q<r-.04;q+=.062) L.push(at(tor(+q.toFixed(3),.011,5,36),x,y+.03,z,HP)); for(let i=0;i<4;i++) L.push(at(bx(r*2,.022,.022),x,y+.026,z,0,i*PI/4,0)); fuse(L,P1,par);
    bolts(Array.from({length:16},(_,i)=>[x+Math.cos(i*PI/8)*(r+.045),y+.012,z+Math.sin(i*PI/8)*(r+.045)]),'y',STEEL,par,.013); }
  // armoured block between two half-plan outlines (one side of the turret only)
  const wing=(lo,hi,y0,y1,sd,mat,par)=>block(lo.map(([x,z])=>[x,z*sd]),hi.map(([x,z])=>[x,z*sd]),y0,y1,mat,par);
  // =====================================================================
  // HULL: 10.4 m, engine and driver in front under a long glacis, full-width sponsons, turret over the rear half
  // =====================================================================
  const DECK=1.78, YB=1.32, GX=2.6, NX=5.12, SL=(DECK-1.08)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, HW=1.96, HR=1.88, RR=-5.3;
  extrude([[RR+.02,.78],[RR+.3,.5],[4.2,.5],[5.02,.94],[5.12,1.08],[RR+.02,1.12]],2.46,G,0,undefined,.012);
  extrude([[RR,1.12],[NX,1.06],[NX-.02,1.09],[NX-(YB-1.08)/SL,YB],[RR,YB]],HW*2,G,0,undefined,.01);
  solid([[RR,YB,HW],[NX-(YB-1.08)/SL,YB,HW]],[[RR+.04,DECK,HR],[GX,DECK,HR]],G);
  const LEAN=Math.atan((HW-HR)/(DECK-YB)), sZ=y=>HW-Math.max(0,y-YB)*(HW-HR)/(DECK-YB), wall=(x,y,sd)=>face(x,y,sd*sZ(y),outward(sd),y>YB?LEAN:0,undefined);
  SIDES.forEach(sd=>{
    beam([RR+.04,DECK,sd*HR],[GX,DECK,sd*HR],.016,.016,P1); beam([GX,DECK,sd*HR],[NX-(YB-1.08)/SL,YB,sd*HW],.016,.016,P1); beam([RR,YB,sd*HW],[4.2,YB,sd*HW],.016,.016,P1);
    extrude([[4.7,1.07],[5.1,1.05],[5.24,.95],[5.29,.8],[5.305,.8],[5.26,.965],[5.12,1.085],[4.7,1.1]],.68,P1,sd*1.6,undefined,0); put(bx(.022,.34,.62),RUB,5.29,.68,sd*1.6,undefined,0,0,.06); put(bx(.022,.5,.66),RUB,RR-.006,.86,sd*1.6); bolts(row(1.34,1.86,6,z=>[RR-.016,1.08,sd*z]),'x',STEEL);
    [4.3,3.2,2.1,1,-.1,-1.2,-2.3,-3.4,-4.4].forEach(x=>add(bx(.025,.1,.6),P1,x,1.07,sd*1.6)); hook(5.1,.9,sd*.86,1,P1); hook(RR,.72,sd*.42,-1,P1);
    lampBox(4.62,glY(4.62)+.21,sd*1.5); add(bx(.2,.12,.42,.01),P1,4.58,glY(4.58)+.04,sd*1.5); add(bx(.07,.05,.07,.01),P1,4.9,glY(4.9)+.03,sd*1.85); add(bx(.01,.03,.05),AMB,4.94,glY(4.9)+.036,sd*1.85);
    [2.46,-5.16].forEach(x=>put(tor(.05,.015,6,14),STEEL,x,DECK+.035,sd*1.76,undefined,0,HP)); });
  add(bx(.014,.012,HR*2),P1,GX,DECK+.003,0); put(cy(.06,.06,.18,14),STEEL,5.14,.8,0,undefined,0,0,HP); add(bx(.06,.22,.28,.01),P1,5.02,.82,0);
  { const a=Math.atan2(.44,.82), F=group(4.61,.72,0); F.rotation.z=a; add(bx(.82,.035,2.1,.008),G,0,-.016,0,F); bolts(row(-.95,.95,9,z=>[.35,-.036,z]).concat(row(-.95,.95,9,z=>[-.35,-.036,z])),'y',STEEL,F,.015); fuse([-.6,-.2,.2,.6].map(z=>at(bx(.74,.05,.05),0,-.045,z)),P1,F); }
  // ---------- glacis: power-pack covers, exhaust grille, splash rail, spare links, folded travel lock ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  panel(.62,0,-1.15,.9,1.1,G,GF); panel(1.66,0,-1.1,.9,1.2,G,GF); panel(1.66,0,1.1,.9,1.2,G,GF); grille(.62,0,1.15,.9,1.1,15,G,GF); panel(.62,0,0,.9,.86,G,GF); panel(1.66,0,0,.9,.8,G,GF);
  [[.8,-1.45],[.8,-.85],[1.9,-1.5],[1.9,-.75],[1.9,.75],[1.9,1.5]].forEach(([x,z])=>grab([x,.02,z-.08],[x,.02,z+.08],[0,.04,0],STEEL,GF)); put(bx(.024,.09,3.4,.006),P1,2.24,.04,0,GF,0,0,.2); [-1.5,-.9,-.3,.3,.9,1.5].forEach(z=>add(bx(.09,.06,.016),P1,2.19,.025,z,GF));
  // travel lock: heavy A-frame lying forward, lined jaw with clamp and bolt, hydraulic strut
  SIDES.forEach(sd=>{ add(bx(.18,.13,.13,.014),STEEL,.4,.05,sd*.42,GF); put(cy(.042,.042,.22,16),STEEL,.4,.11,sd*.42,GF,HP); beam([.4,.12,sd*.42],[1.42,.14,sd*.25],.09,.1,P1,GF); }); [.7,1.08].forEach((x,i)=>add(bx(.07,.07,.68-i*.13,.01),P1,x,.13,0,GF));
  put(tor(.25,.05,8,28,PI),P1,1.68,.15,0,GF,HP,0,HP); put(tor(.205,.02,6,28,PI),RUB,1.68,.15,0,GF,HP,0,HP); add(bx(.14,.1,.58,.014),P1,1.44,.14,0,GF); add(bx(.12,.08,.1,.01),STEEL,1.68,.15,.3,GF); add(bx(.12,.08,.1,.01),STEEL,1.68,.15,-.3,GF); put(cy(.02,.02,.2,10),STEEL,1.72,.16,.36,GF,HP); rod([.2,.05,0],[.66,.13,0],.035,STEEL,GF,12); rod([.62,.125,0],[1.06,.13,0],.022,STEEL,GF,10); add(bx(.1,.08,.12),P1,.17,.04,0,GF);
  // ---------- forward roof: driver right, cooling fan left, filters between ----------
  hatch(1.72,DECK-.005,1.2,.29,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.72+Math.cos(a)*.42,DECK-.01,1.2+Math.sin(a)*.4,a,P1,undefined,.17)); fanGrille(1.62,DECK,-1.08,.55,G); panel(1.62,DECK,.05,1.1,.9,G); [1.35,1.9].forEach(x=>grab([x,DECK+.02,-.1],[x,DECK+.02,.12],[0,.045,0],STEEL)); put(cy(.075,.08,.035,18),P1,.84,DECK+.014,-1.7); panel(.78,DECK,-1.05,.42,1.3,G); panel(.78,DECK,1.05,.42,1.3,G);
  SIDES.forEach(sd=>add(bx(.62,.014,.26),TEAM,2.2,DECK+.007,sd*1.7));
  // ---------- sponson sides: exhaust left, lockers, tools, stripe, partial skirts ----------
  { const S=wall(2.35,1.55,-1); add(bx(1.1,.32,.1,.014),P1,0,0,.035,S); add(bx(.98,.23,.012),SOOT,0,0,.085,S); for(let k=0;k<12;k++) put(bx(.035,.23,.04),P1,-.46+k*.084,0,.092,S,0,.5); bolts(row(-.5,.5,6,k=>[k,.138,.085]).concat(row(-.5,.5,6,k=>[k,-.138,.085])),'z',STEEL,S,.013); }
  SIDES.forEach(sd=>{ (sd>0?[2.35,1.2,.05,-1.1,-2.25,-3.4,-4.5]:[1.2,.05,-1.1,-2.25,-3.4,-4.5]).forEach((x,i)=>{ const S=wall(x,1.55,sd); if(x===1.2){ rod([-.45,.08,.035],[.36,.08,.035],.018,WOOD,S); add(bx(.22,.2,.012),STEEL,.44,.07,.035,S); rod([-.45,-.05,.035],[.4,-.05,.035],.016,WOOD,S); add(bx(.05,.16,.04),STEEL,.42,-.05,.035,S); rod([-.45,-.14,.03],[.46,-.14,.03],.015,STEEL,S); [-.26,.2].forEach(k=>add(bx(.035,.32,.05),STEEL,k,-.02,.014,S)); } else locker(S,1.04,.37,.09,G); });
    add(bx(9.0,.08,.012),TEAM,-.7,1.225,sd*(HW+.004)); bolts(row(-5.1,4.1,28,x=>[x,1.29,sd*HW]),'z',STEEL,undefined,.012);
    // light side skirt under the sponson, scalloped above the wheels
    for(let i=0;i<8;i++){ const x=3.72-i*1.1; add(bx(1.07,.3,.03,.006),G,x,1.0,sd*(HW-.005)); add(bx(1.05,.08,.016),RUB,x,.815,sd*(HW-.004)); bolts(row(-.42,.42,4,v=>[x+v,1.1,sd*(HW+.012)]),'z',STEEL); } });
  towCable([[4.4,glY(4.4)+.04,.98],[4.0,glY(4.0)+.06,1.75],[3.4,glY(3.4)+.06,1.78],[2.8,glY(2.8)+.06,1.76],[2.5,DECK+.045,1.45]]); [3.7,3.0].forEach(x=>add(bx(.035,.05,.08),STEEL,x,glY(x)+.03,1.77));
  // ---------- rear plate: ammunition door, conveyor sill, lamps ----------
  { const g=face(RR,1.33,0,-HP,0); door(g,1.1,.72,G); add(bx(.24,.08,.05,.01),P1,0,.22,.05,g); add(bx(.17,.036,.01),GLASS,0,.22,.078,g); add(bx(1.1,.05,.26),STEEL,0,-.44,.12,g); fuse(row(-.45,.45,8,z=>at(cy(.02,.02,.24,10),z,-.405,.12,HP)),STEEL,g); SIDES.forEach(k=>{ add(bx(.12,.24,.07,.01),P1,k*1.84,.24,.035,g); put(cy(.04,.04,.014,14),TAIL,k*1.84,.3,.074,g,HP); put(cy(.034,.034,.014,14),LAMP,k*1.84,.2,.074,g,HP); }); }
  put(cy(.065,.065,.2,14),STEEL,RR-.06,.66,0,undefined,0,0,HP); add(bx(.06,.22,.26,.01),P1,RR+.02,.66,0);
  // ---------- spades: curved blades folded up against the rear plate, arms, hinge brackets, hydraulic rams ----------
  const spade_r=group(-5.42,.86,1.22), spade_l=group(-5.42,.86,-1.22);
  [[spade_r,1],[spade_l,-1]].forEach(([S,sd])=>{ S.name=sd>0?'spade_r':'spade_l'; const z0=sd*1.22;
    put(cy(.055,.055,1.12,18),STEEL,0,0,0,S,HP); [-.36,.36].forEach(k=>{ extrude([[-.09,-.08],[.07,-.08],[.07,.1],[-.05,.86],[-.13,.86]],.08,P1,k,S,.008); put(cy(.1,.1,.09,20),P1,0,0,k,S,HP); });
    extrude([[-.1,.06],[-.13,.3],[-.17,.55],[-.24,.8],[-.33,.97],[-.36,.95],[-.28,.78],[-.215,.54],[-.18,.3],[-.15,.05]],1.12,G,0,S,.006);
    fuse(row(-.46,.46,5,z=>at(bx(.05,.6,.03),-.185,.4,z,0,0,.12)),P1,S); fuse(row(-.47,.47,6,z=>at(bx(.05,.13,.1),-.345,.99,z,0,0,.5)),STEEL,S); bolts([-.5,.5].flatMap(z=>[.15,.3,.45].map(y=>[-.165-y*.09,y,z])),'x',STEEL,S,.016);
    [-.5,.5].forEach(k=>{ add(bx(.2,.24,.07,.01),P1,RR-.05,.86,z0+k); bolts([.78,.94].map(y=>[RR-.02,y,z0+k+.0]),'x',STEEL,undefined,.016); });
    add(bx(.1,.16,.18,.012),P1,RR-.03,1.62,z0); put(cy(.035,.035,.22,14),STEEL,RR-.09,1.62,z0,undefined,HP); rod([RR-.09,1.62,z0],[RR-.12,1.24,z0],.05,P1,undefined,16); rod([RR-.12,1.26,z0],[RR-.15,1.02,z0],.03,LAMP,undefined,14); put(cy(.03,.03,.76,12),STEEL,-.035,.16,0,S,HP); });

  runningGear({drive:'front',tz:1.6,tw:.62,pitch:.17,pads:true,wr:.385,tyre:.18,wo:.125,wx:[3.55,2.53,1.51,.49,-.53,-1.55,-2.57,-3.59],sp:[4.42,.78,.34],id:[-4.52,.74,.31],rr:[2.9,1.3,-.3,-1.9,-3.4],ry:1.03,rin:.09,sag:.016,wm:W,bolts:12,ribs:8});

  // =====================================================================
  // TURRET: tall slab house, steep three-faced front, flanks leaning in above the belt, long shell bustle
  // =====================================================================
  const T=group(-1.75,1.78,0), YM=.58, RF=1.66, ZL=1.86, ZT=1.58, TA=Math.atan((ZL-ZT)/(RF-YM));
  put(cy(1.52,1.55,.13,48),P1,0,.05,0,T); put(cy(1.47,1.47,.16,48),GAP,0,.06,0,T);
  const b0=[[1.78,.7],[1.24,1.72],[-3.1,1.78],[-3.26,1.62]], b1=[[2.02,.7],[1.42,ZL],[-3.2,ZL],[-3.4,1.7]], b2=[[1.22,.66],[.78,ZT],[-3.14,ZT],[-3.32,1.44]];
  block(mir(b0),mir(b1),.12,YM,G,T); block(mir(b1),mir(b2),YM,RF,G,T);
  SIDES.forEach(sd=>{ const P=(b,i,y)=>[b[i][0],y,sd*b[i][1]], q=(b,i,y)=>P(b,i,y); [[P(b1,0,YM),P(b1,1,YM)],[P(b1,1,YM),P(b1,2,YM)],[P(b1,0,YM),P(b2,0,RF)],[P(b1,1,YM),P(b2,1,RF)],[P(b2,0,RF),P(b2,1,RF)],[P(b2,1,RF),P(b2,2,RF)],[P(b1,2,YM),P(b2,2,RF)]].forEach(([a,b])=>beam(a,b,.018,.018,P1,T));
    const up=[q(b1,0,YM),q(b1,1,YM),q(b2,1,RF),q(b2,0,RF)], dn=[q(b0,0,.12),q(b0,1,.12),q(b1,1,YM),q(b1,0,YM)]; [[.03,.48],[.52,.97]].forEach(([a,b])=>{ tile(up,a,b,.04,.48,.04,G,T); tile(up,a,b,.52,.95,.04,G,T); tile(dn,a,b,.08,.92,.025,G,T); });
    // smoke tubes on a shelf under the belt edge of the cheek
    smoke(1.5,.98,sd*1.62,sd*1.05,4,2,P1,T); beam([1.36,.93,sd*1.5],[1.46,.93,sd*1.62],.08,.3,P1,T); });
  add(bx(.014,.014,1.32),P1,1.22,RF,0,T);
  const side=(x,y,sd)=>face(x,y,sd*(ZL-(ZL-ZT)*(y-YM)/(RF-YM)),outward(sd),TA,T);
  SIDES.forEach(sd=>{
    { const g=side(.05,1.02,sd); add(bx(.96,1.0,.05,.012),G,0,0,.01,g); const d=group(0,0,.036,g); door(d,.82,.88,G); add(bx(.24,.08,.05,.01),P1,.02,.26,.045,d); add(bx(.17,.038,.01),GLASS,.02,.26,.073,d); grab([-.55,-.28,-.02],[-.55,.28,-.02],[0,0,.07],STEEL,d); add(bx(.7,.03,.2,.006),STEEL,0,-.54,.09,d); }
    { const g=side(-1.05,1.02,sd); if(sd<0) louvre(g,.8,.76,12,G); else { door(g,.8,.84,G); } }
    { const g=side(-1.98,.9,sd); locker(g,.88,.5,.2,G); const h=side(-2.78,.9,sd); locker(h,.66,.5,.2,G); number('203',0,-.03,.208,1,g,.26); const k=side(-2.4,1.4,sd); locker(k,1.52,.3,.15,G); }
    fuse([at(bx(4.5,.012,.012),-.9,YM+.1,sd*(ZL-.016))],P1,T); { const g=side(-.5,1.56,sd); grab([-1.0,0,0],[.9,0,0],[0,0,.055],STEEL,g); }
    [.6,-1.4,-3.0].forEach(x=>put(tor(.05,.015,6,14),STEEL,x,RF+.035,sd*1.48,T)); bolts(row(-3.0,1.15,22,x=>[x,.42,sd*1.82-sd*.005]),'z',STEEL,T,.013); });
  // ---------- gun: armoured shroud, gaiter, recoil cylinders in a cradle, three-step tube, fume extractor, long slotted brake ----------
  const GN=group(1.50,.86,0,T);
  extrude([[-.5,-.58],[.52,-.52],[.86,-.3],[.86,.3],[.4,.62],[-.5,.78]],1.28,G,0,GN,.03); SIDES.forEach(k=>bolts([[.5,-.38],[.7,0],[.42,.4],[.1,-.42],[.1,.55]].map(([x,y])=>[x,y,k*.645]),'z',STEEL,GN,.018)); bolts([-.5,-.25,.25,.5].flatMap(z=>[-.24,.24].map(y=>[.862,y,z])),'x',STEEL,GN,.018);
  add(bx(.16,.66,.78,.07),CANV,.92,.0,0,GN); [0,1,2].forEach(i=>add(bx(.014,.675,.795),CANV2,.88+i*.046,.0,0,GN));
  { const tube=(a,b,ra,rb,m,y=0,z=0,s=28)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP), M1=11.0;
    // cradle trough with four recoil and recuperator cylinders
    tube(.9,3.1,.27,.262,GS); tube(3.1,3.24,.262,.215,GS); [1.35,2.1,2.85].forEach(x=>{ tube(x-.028,x+.028,.283,.281,STEEL); add(bx(.07,.2,.42,.012),P1,x,.24,0,GN); add(bx(.07,.2,.42,.012),P1,x,-.24,0,GN); });
    SIDES.forEach(k=>{ [.31,-.31].forEach(y=>{ tube(.9,2.95,.078,.078,GS,y,k*.13,20); tube(2.95,3.06,.058,.058,STEEL,y,k*.13,18); }); }); add(bx(2.0,.05,.2,.008),P1,1.9,.31,0,GN);
    // tube
    tube(3.2,5.1,.212,.2,GS); tube(5.1,5.16,.21,.21,STEEL); tube(5.16,5.26,.196,.262,GS); tube(5.26,6.1,.262,.262,GS); tube(6.1,6.24,.262,.188,GS); [5.36,6.0].forEach(x=>tube(x-.016,x+.016,.27,.27,STEEL)); bolts(Array.from({length:6},(_,i)=>[5.68,Math.cos(i*PI/3)*.262,Math.sin(i*PI/3)*.262]),'y',STEEL,GN,.02);
    tube(6.24,8.0,.186,.172,GS); tube(8.0,8.06,.184,.184,STEEL); tube(8.06,9.7,.17,.158,GS); [3.7,4.4,6.8,7.4,8.6,9.2].forEach(x=>{ const r=x<5?.216-(x-3.2)*.006:.19-(x-6.24)*.0082; tube(x-.018,x+.018,r,r,STEEL); add(bx(.035,.035,.026),STEEL,x,r+.008,0,GN); });
    fuse([at(bx(1.8,.007,.014),4.15,.207,0,0,0,-.0063),at(bx(1.6,.007,.014),7.12,.18,0,0,0,-.008),at(bx(1.5,.007,.014),8.88,.165,0,0,0,-.0073)],GAP,GN);
    tube(9.66,9.82,.16,.22,STEEL); tube(9.82,10.9,.222,.222,STEEL); tube(10.9,M1,.222,.196,STEEL); put(cy(.1015,.1015,.024,26),GAP,M1-.008,0,0,GN,0,0,-HP); [9.86,10.88].forEach(x=>tube(x-.022,x+.022,.234,.234,DARK));
    SIDES.forEach(k=>{ for(let i=0;i<8;i++){ const x=9.985+i*.114; put(bx(.056,.25,.07),GAP,x,0,k*.193,GN,0,0,-.18); put(bx(.016,.265,.07),DARK,x+.038,0,k*.203,GN,0,0,-.18); } });
    add(bx(.3,.16,.24,.016),P1,.5,.66,.34,GN); add(bx(.012,.1,.18),GLASS,.655,.67,.34,GN); add(bx(.14,.1,.12,.01),P1,3.0,.3,0,GN); add(bx(.012,.05,.07),GLASS,3.075,.31,0,GN); }
  // ---------- roof: commander right with a ring gun, gunner left, sights, bomblet-proof studded mats, cooling unit ----------
  { const C=group(.1,RF,.84,T); put(cy(.45,.49,.15,34),G,0,.075,0,C); hatch(0,.145,0,.3,G,C,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.42,.13,Math.sin(a)*.42,a,P1,C,.13); }
    put(tor(.48,.02,6,32),STEEL,0,.15,0,C,HP); put(cy(.035,.045,.26,12),STEEL,.44,.26,-.2,C); add(bx(.18,.04,.13,.01),P1,.44,.38,-.2,C); [-.058,.058].forEach(k=>add(bx(.13,.11,.014),P1,.44,.44,-.2+k,C)); const HMG=group(.44,.48,-.2,C); HMG.rotation.z=.04; m2(HMG,P1,1); SIDES.forEach(k=>put(bx(.018,.38,.3,.004),G,.57,.49,-.2+k*.24,C,0,k*.25,.14)); add(bx(.09,.035,.54),STEEL,.52,.38,-.2,C); }
  hatch(-.1,RF,-.86,.3,G,T,PI); [-.5,.05,.6].forEach(a=>scope(-.1+Math.cos(a)*.42,RF,-.86+Math.sin(a)*.42,a,P1,T,.14)); gunSight(.56,RF-.01,-.92,G,T); panorama(.55,RF,.1,T,1.05); add(bx(.5,.05,.5,.012),P1,.55,RF+.01,.1,T);
  { const nub=new THREE.ConeGeometry(.034,.06,5), mat=(x,z,l,w)=>{ panel(x,RF,z,l,w,G,T); const L=[], nx=Math.round(l/.13)-1, nz=Math.round(w/.13)-1; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) L.push(at(nub,x-l/2+l*(i+1)/(nx+1),RF+.047,z-w/2+w*(j+1)/(nz+1))); fuse(L,P1,T); };
    SIDES.forEach(s=>{ mat(-.98,s*.98,.9,.96); mat(-1.98,s*.98,.9,.96); }); mat(-.98,0,.9,.86); }
  panel(-1.98,RF,0,.9,.86,G,T); [-2.2,-1.76].forEach(x=>grab([x,RF+.02,-.1],[x,RF+.02,.1],[0,.045,0],STEEL,T)); put(cy(.15,.16,.06,24),P1,-.28,RF+.02,-.05,T); put(cy(.12,.12,.02,24),GAP,-.28,RF+.055,-.05,T); put(cy(.17,.17,.016,24),P1,-.28,RF+.085,-.05,T); fuse([0,1,2,3].map(i=>at(cy(.012,.012,.07,6),-.28+Math.cos(i*HP)*.13,RF+.055,-.05+Math.sin(i*HP)*.13)),STEEL,T);
  add(bx(.56,.2,1.26,.02),G,-2.84,RF+.1,-.76,T); add(bx(.58,.018,1.28),P1,-2.84,RF+.205,-.76,T); SIDES.forEach(k=>{ const z=-.76+k*.31; put(cy(.22,.22,.02,28),GAP,-2.84,RF+.215,z,T); fuse([.07,.14,.2].map(r=>at(tor(r,.007,5,24),-2.84,RF+.228,z,HP)).concat([0,HP].map(a=>at(bx(.43,.01,.022),-2.84,RF+.226,z,0,a))),P1,T); }); { const g=face(-2.555,RF+.1,-.76,HP,0,T); louvre(g,1.08,.13,4,P1); }
  cloth(.56,1.16,TEAM,-2.84,RF+.012,.72,T,0,.003); [.42,1.02].forEach(z=>add(bx(.6,.008,.024),RUB,-2.84,RF+.026,z,T));
  whip(-3.18,RF-.01,-1.36,2.3,T); whip(-3.18,RF-.01,1.36,2.0,T); windMast(-3.2,RF-.01,.0,T); SIDES.forEach(s=>warner(1.0,RF-.01,s*.62,T)); cable([[.3,RF+.02,-.9],[.0,RF+.014,-.36],[-.4,RF+.03,-.3],[-.5,RF+.03,-.1]],.013,RUB,T,16);
  // ---------- turret back: shell port, lockers, bed rolls on a rail ----------
  { const g=face(-3.38,.92,0,-HP,.03,T); door(g,.96,.9,G); put(cy(.17,.17,.03,28),P1,0,-.1,.04,g,HP); put(cy(.13,.13,.02,26),STEEL,0,-.1,.06,g,HP); SIDES.forEach(k=>{ locker(g,.86,.6,.3,G,k*1.0,.18); locker(g,.86,.32,.26,G,k*1.0,-.32); }); rod([-1.4,.6,.14],[1.4,.6,.14],.015,STEEL,g); [-1.4,-.5,.5,1.4].forEach(x=>rod([x,.6,-.06],[x,.6,.14],.013,STEEL,g)); }
  SIDES.forEach(sd=>roll(-3.6,1.53,sd*.95,.8,.1,sd>0?NET:BAG,T));
  DE.project();
}});
