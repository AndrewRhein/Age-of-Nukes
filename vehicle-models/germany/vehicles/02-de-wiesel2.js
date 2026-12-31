// Wiesel 1 MK20: two-man tankette carried by helicopter. 3.6 m long, 1.8 m wide, 1.9 m high, 20 mm cannon outside a one-man turret. Hatches, lamps, tools and cans are full size, so the hull reads as tiny.
// T: turret axis (-.50, 1.10, .15). GN: trunnion, child of T at (.10, .46, -.32) -> world (-.40, 1.56, -.17). MUZZLE: GN (2.16, 0, 0) -> world (1.76, 1.56, -.17).
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'de-wiesel2', nation:'Germany', name:'Wiesel', role:'Air-portable tankette with a 20 mm cannon', build(K){
  // ######## GERMAN THREE-TONE CAMOUFLAGE (bronze green, leather brown, tar black) ########
  // DE.G (flat faces) / DE.GS (round parts) = camouflaged steel, DE.GREEN / DE.BROWN = small single-colour fittings.
  // DE.project() is the LAST line of build(K): patches run on from roof to wall to skirt. One tile covers 5.2 m.
  const DE = (() => { const {THREE,M,raw,GRAIN} = K, GRN=[55,64,46], BRN=[75,60,49], BLK=[33,34,32], N=512, TILE=5.2;
    let s=4177; const r=()=>(s=(s*16807)%2147483647)/2147483647, sm=t=>t*t*(3-2*t), cl=t=>Math.min(1,Math.max(0,t));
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
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K;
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
    arc(spr,HP,n3); arc(rear,n3<0?n3+PI*2:n3,n0+PI*2); pts.push(pts[0]);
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
  // RUNNING GEAR: three road wheels, big trailing idler near the ground, sprocket in front. Built at twice size and halved
  // =====================================================================
  const RG=group(0,0,0);
  runningGear({tz:1.60,tw:.42,pitch:.125,pads:true,wr:.40,tyre:.15,wo:.105,io:.085,gd:.10,wx:[1.86,.76,-.34],id:[-2.02,.56,.45],sp:[2.74,.96,.31],teeth:12,rr:[1.20,-.30],ry:1.12,rin:.06,rk:.8,sag:.012,wm:W,bolts:8,ribs:6,drive:'front'});
  root.children.slice().forEach(o=>{ if(o!==RG) RG.add(o); }); RG.scale.setScalar(.5);

  // =====================================================================
  // HULL: 3.6 m long, 1.8 m wide. Everything a man handles is full size: hatches, lamps, spade, cans
  // =====================================================================
  const YD=1.10, Y0=.70, HB=-1.66;
  extrude([[1.74,.56],[1.52,.30],[-1.42,.27],[HB,.48],[HB,.74],[1.70,.74]],1.34,G,0,undefined,.010);
  block(mir([[HB,.88],[1.16,.88],[1.74,.66]]),mir([[HB+.03,.74],[.62,.74],[.74,.68]]),Y0,YD,G);
  const GA=Math.atan2(YD-Y0,1.0), gl=(x,z=0)=>{ const g=group(x,YD-(x-.74)*Math.tan(GA),z); g.rotation.z=-GA; return g; };
  SIDES.forEach(s=>{ beam([HB,Y0+.005,s*.88],[1.16,Y0+.005,s*.88],.016,.016,P1); beam([HB+.03,YD,s*.74],[.62,YD,s*.74],.014,.014,P1); });
  // front guards over the sprockets, rubber flaps, rear guards
  SIDES.forEach(s=>{ extrude([[1.10,.700],[1.10,.716],[1.52,.716],[1.79,.600],[1.79,.584],[1.51,.700]],.25,P1,s*.785,undefined,0); beam([1.20,.72,s*.79],[1.52,.72,s*.79],.012,.20,G); put(bx(.014,.17,.23,.002),RUB,1.785,.52,s*.785,undefined,0,0,.10); put(bx(.014,.22,.22,.002),RUB,HB-.01,.60,s*.785,undefined,0,0,-.04); bolts(row(1.14,1.48,4,x=>[x,.722,s*.875]),'y',STEEL,undefined,.009); });
  // nose plate: spare links, tow eyes, coupling
  add(bx(.05,.16,1.24,.008),P1,1.70,.63,0); fuse(row(-.42,.42,7,z=>at(bx(.045,.11,.105),1.745,.63,z)),LINK); fuse(row(-.42,.42,7,z=>at(cy(.011,.011,.12,8),1.755,.665,z,HP)),STEEL); add(bx(.02,.018,1.06),STEEL,1.772,.645,0);
  SIDES.forEach(s=>{ [-.022,.022].forEach(k=>add(bx(.12,.11,.016,.003),STEEL,1.70,.43,s*.50+k)); put(tor(.042,.013,8,16,PI*1.35),STEEL,1.765,.41,s*.50,undefined,0,0,PI*.85); put(cy(.012,.012,.08,8),STEEL,1.755,.44,s*.50,undefined,HP); });
  // big round headlamps on brackets, wire guards, driving lights, width rods
  SIDES.forEach(s=>{ const g=gl(1.42,s*.56); g.rotation.z=0; add(bx(.12,.06,.10,.01),P1,-.02,.03,0,g); put(lathe([[0,-.11],[.055,-.10],[.092,-.03],[.098,.03],[.090,.036]],20),P1,.02,.15,0,g,0,0,-HP); put(lathe([[0,.020],[.05,.014],[.086,0],[.086,-.01]],20),LAMP,.046,.15,0,g,0,0,-HP);
    const L=[]; [-.115,0,.115].forEach(k=>L.push(rodAt(V(.10,.03,k),V(.10,.27,k),.008,6),rodAt(V(.10,.27,k),V(-.08,.27,k),.008,6),rodAt(V(-.08,.27,k),V(-.10,.03,k),.008,6))); [[.10,.27],[.10,.15],[-.08,.27]].forEach(([a,b])=>L.push(rodAt(V(a,b,-.115),V(a,b,.115),.008,6))); fuse(L,STEEL,g);
    put(cy(.032,.032,.05,14),AMB,.04,.075,s*.15,g,0,0,HP); rod([1.60,.66,s*.86],[1.60,1.12,s*.88],.007,STEEL,undefined,6); put(new THREE.SphereGeometry(.014,10,8),PALE,1.60,1.13,s*.88); });

  // ---------- glacis: engine louvres left, armoured access plate right, spade and axe ----------
  { const A=gl(1.12,-.30); grille(-.10,.004,0,.46,.62,11,P1,A); bolts(row(-.30,.30,7,z=>[.16,.008,z]),'y',STEEL,A,.011);
    const B=gl(1.16,.32); add(bx(.62,.010,.58),GAP,0,.002,0,B); add(bx(.60,.026,.56,.006),G,0,.012,0,B); bolts([-.26,0,.26].flatMap(x=>[-.24,.24].map(z=>[x,.028,z])),'y',STEEL,B,.012); fuse([-.20,.20].map(z=>at(cy(.020,.020,.12,10),-.315,.02,z,HP)),STEEL,B);
    rod([-.40,.055,.10],[.22,.055,.10],.017,WOOD,B,8); add(bx(.25,.014,.20,.003),STEEL,.32,.050,.10,B); rod([-.32,.055,-.10],[.26,.055,-.10],.016,WOOD,B,8); add(bx(.055,.030,.17,.003),STEEL,.24,.060,-.12,B); [-.22,.08].forEach(x=>add(bx(.03,.05,.32),STEEL,x,.035,0,B)); }
  // ---------- driver: full-size hatch with three periscopes ----------
  { const x=.36,z=.36; hatch(x,YD-.01,z,.25,PB,undefined,HP); [-.62,0,.62].forEach(a=>scope(x+Math.cos(a)*.355,YD-.01,z+Math.sin(a)*.355,a,P1,undefined,.17)); }
  panel(.38,YD-.002,-.38,.50,.52,G); grab([.32,YD+.02,-.38],[.44,YD+.02,-.38],[0,.035,0],STEEL);

  // ---------- flanks: exhaust with a slotted shield on the left, kit on the right ----------
  const LA=Math.atan((.88-.74)/(YD-Y0)), flank=(x,y,s)=>{ const g=group(x,y,s*(.88-(y-Y0)*Math.tan(LA))); g.rotation.x=-s*LA; return g; };
  SIDES.forEach(s=>{ add(bx(2.66,.030,.010),TEAM,-.27,0,0,flank(0,.745,s)); bolts(row(-1.55,1.0,14,x=>[x,.09,s*.004]),'z',STEEL,flank(0,.75,s),.010); });
  { const s=-1, g=flank(.10,.93,s); put(cy(.062,.062,1.00,18),SOOT,-.05,0,s*.075,g,0,0,HP); add(bx(.92,.17,.012,.002),P1,-.03,0,s*.150,g); [.088,-.088].forEach(y=>add(bx(.92,.012,.14),P1,-.03,y,s*.080,g)); fuse(row(-.42,.36,14,x=>at(bx(.026,.115,.008),x,0,s*.157)),GAP,g); put(cy(.056,.066,.20,16),SOOT,-.62,.02,s*.085,g,0,0,HP+.3); put(cy(.044,.044,.012,14),GAP,-.722,.052,s*.085,g,0,0,HP+.3);
    const h=flank(-1.12,.92,s); add(bx(.62,.24,.13,.014),G,0,0,s*.060,h); add(bx(.635,.024,.145,.004),P1,0,.112,s*.060,h); fuse([-.2,.2].map(k=>at(bx(.034,.08,.014),k,.075,s*.130)),STEEL,h); }
  { const s=1, h=flank(-1.02,.92,s); add(bx(.86,.24,.14,.014),G,0,0,s*.064,h); add(bx(.875,.024,.155,.004),P1,0,.112,s*.064,h); fuse([-.28,0,.28].map(k=>at(bx(.034,.08,.014),k,.075,s*.138)),STEEL,h); fuse([.02,-.05].map(y=>at(bx(.74,.014,.008),0,y,s*.136)),P1,h);
    const k=flank(.10,.92,s); rod([-.52,.05,.035],[.46,.05,.035],.018,WOOD,k,8); put(tor(.055,.014,6,14),STEEL,-.53,.05,.035,k); rod([-.44,-.045,.035],[.56,-.045,.035],.014,STEEL,k,8); [-.30,.26].forEach(x=>add(bx(.035,.17,.05,.004),STEEL,x,0,.02,k)); }
  towCable([[1.02,YD-.11,.70],[.80,YD+.015,.67],[.62,YD+.02,.12],[.66,YD+.02,-.10],[.80,YD+.015,-.62],[1.02,YD-.11,-.70]]);

  // ---------- rear deck and tail: full-size cans, roll, door ----------
  bin(-1.39,YD,.36,.46,.24,.62,1,G,undefined,false); fuse([-.12,.12].map(k=>at(bx(.034,.09,.014),-1.625,YD+.19,.36+k*1.6)),STEEL); cloth(.36,.46,TEAM,-1.39,YD+.250,.36,undefined,0,.002);
  [-.12,-.30,-.48].forEach(z=>{ const g=group(-1.46,YD,z); add(bx(.34,.42,.15,.02),z<-.4?PB:P1,0,.21,0,g); fuse([at(bx(.24,.012,.156),0,.13,0),at(bx(.24,.012,.156),0,.29,0),at(bx(.2,.03,.02),0,.45,0),at(bx(.2,.03,.02),0,.45,.05),at(bx(.2,.03,.02),0,.45,-.05),at(cy(.03,.03,.05,10),.13,.44,0)],P1,g); }); fuse([at(bx(.37,.028,.58),-1.46,YD+.24,-.30),at(bx(.028,.028,.58),-1.64,YD+.08,-.30)],STEEL);
  roll(-1.10,YD+.10,-.36,.66,.095,BAG);
  { const T1=face(HB,.74,.0,-HP,0); door(T1,.56,.50,G,.10,-.02); add(bx(.26,.44,.10,.012),G,-.42,.0,.05,T1); add(bx(.27,.03,.115,.004),P1,-.42,.215,.05,T1); SIDES.forEach(s=>{ add(bx(.10,.17,.06,.008),P1,s*.70,.08,.03,T1); [[.045,TAIL],[-.03,AMB]].forEach(([y,m])=>put(cy(.030,.030,.02,14),m,s*.70,.08+y,.066,T1,HP)); [-.022,.022].forEach(k=>add(bx(.016,.10,.12,.003),STEEL,s*.44+k,-.36,.04,T1)); put(tor(.040,.012,8,16),STEEL,s*.44,-.39,.105,T1,0,HP); }); add(bx(.20,.10,.10,.01),P1,0,-.38,.04,T1); put(tor(.045,.015,8,16),STEEL,0,-.38,.10,T1,0,HP); }
  whip(-1.30,YD-.01,-.70,1.7); whip(-1.10,YD-.01,.70,1.3); SIDES.forEach(s=>[.84,-1.0].forEach(x=>put(tor(.034,.011,6,14),STEEL,x,(x>.7?YD-.045:YD)+.028,s*.62,undefined,0,HP)));

  // =====================================================================
  // TURRET: one man, set right of the centre line, gun outside on its left
  // =====================================================================
  const TX=-.50, TZ=.15, T=group(TX,YD,TZ); T.userData.part='T';
  put(cy(.55,.57,.035,40),P1,TX,YD+.012,TZ); bolts(Array.from({length:20},(_,i)=>[TX+Math.cos(i*PI/10)*.545,YD+.034,TZ+Math.sin(i*PI/10)*.545]),'y',STEEL,undefined,.010); put(cy(.49,.49,.05,36),GAP,0,.045,0,T);
  const TA=[[-.54,.30],[-.34,.50],[.22,.50],[.52,.24]], TB=[[-.44,.24],[-.28,.38],[.14,.38],[.34,.20]], q4=(i,s)=>[[TA[i][0],.06,s*TA[i][1]],[TA[i+1][0],.06,s*TA[i+1][1]],[TB[i+1][0],.40,s*TB[i+1][1]],[TB[i][0],.40,s*TB[i][1]]];
  block(mir(TA),mir(TB),.06,.40,G,T); SIDES.forEach(s=>[0,1,2].forEach(i=>tile(q4(i,s),.05,.95,.10,.90,.022,i===1?G:P1,T))); tile([[.52,.06,-.24],[.52,.06,.24],[.34,.40,.20],[.34,.40,-.20]],.05,.95,.10,.90,.022,G,T); tile([[-.54,.06,-.30],[-.54,.06,.30],[-.44,.40,.24],[-.44,.40,-.24]],.05,.95,.10,.90,.022,P1,T);
  hatch(-.13,.385,.08,.26,PB,T,PI); [1.25,2.2,-2.2].forEach(a=>scope(-.13+Math.cos(a)*.345,.385,.08+Math.sin(a)*.32,a,P1,T,.13));
  // gunner's day and night sight with open shutters
  { const S=group(.23,.39,.13,T); add(bx(.26,.36,.30,.018),G,0,.18,0,S); add(bx(.012,.20,.22),GAP,.132,.21,0,S); add(bx(.012,.13,.10),GLASS,.137,.225,-.045,S); add(bx(.012,.08,.06),GLASS,.137,.22,.065,S); add(bx(.32,.014,.33,.003),P1,.03,.370,0,S); [-1,1].forEach(k=>put(bx(.13,.21,.012),P1,.185,.21,k*.155,S,0,k*.25)); bolts([-.09,.09].flatMap(x=>[-.11,.11].map(z=>[x,.382,z])),'y',STEEL,S,.009); }
  SIDES.forEach(s=>smoke(-.30,.24,s*.52,s*1.25,3,1,P1,T)); whip(-.38,.38,-.12,1.0,T);
  // ammunition boxes left and right with feed chutes to the gun
  add(bx(.44,.28,.17,.014),G,-.20,.22,-.60,T); add(bx(.455,.026,.185,.004),P1,-.20,.36,-.60,T); fuse([-.12,.12].map(k=>at(bx(.03,.08,.014),-.20+k,.32,-.692)),STEEL,T); add(bx(.30,.05,.20),STEEL,-.20,.12,-.52,T);
  fuse(Array.from({length:7},(_,i)=>{ const t=i/6; return at(bx(.13,.030,.065),-.12,.38+Math.sin(t*PI)*.10+t*.05,-.60+t*.22,-.9+t*1.8); }),STEEL,T);
  // ---------- 20 mm cannon ----------
  const GN=group(.10,.46,-.32,T); GN.userData.part='GN'; const tb=(a,b,ra,rb,m,s=16)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP);
  [-.105,.105].forEach(z=>extrude([[-.12,.10],[.16,.10],[.10,.50],[-.06,.50]],.026,P1,-.32+z,T,.004)); put(cy(.036,.036,.25,16),STEEL,0,0,0,GN,HP);
  add(bx(.80,.135,.125,.012),STEEL,-.14,0,0,GN); add(bx(.30,.17,.155,.012),P1,-.02,.005,0,GN); add(bx(.18,.10,.10,.01),DARK,-.60,-.01,0,GN); add(bx(.66,.03,.09),P1,-.16,.078,0,GN); bolts(row(-.44,.18,6,x=>[x,.096,0]),'y',STEEL,GN,.009); extrude([[.12,-.085],[.52,-.055],[.52,.045],[.12,.085]],.13,G,0,GN,.008);
  tb(.50,.66,.052,.044,STEEL); tb(.66,1.02,.036,.032,STEEL); fuse(row(.70,.98,5,x=>at(tor(.036,.006,5,16),x,0,0,0,HP)),STEEL,GN); tb(1.02,2.00,.026,.022,STEEL); tb(1.96,2.16,.036,.038,DARK); fuse([2.00,2.06,2.12].map(x=>at(bx(.022,.034,.088),x,0,0)),GAP,GN); tb(2.155,2.164,.016,.016,GAP,10); add(bx(.04,.04,.02),STEEL,1.90,.036,0,GN); rod([.50,.075,.05],[1.02,.040,.02],.008,STEEL,GN,6);
  DE.project();
}});
