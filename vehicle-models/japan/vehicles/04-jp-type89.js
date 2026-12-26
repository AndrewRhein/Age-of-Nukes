// Type 89 infantry fighting vehicle (JGSDF): six road wheels, 35 mm cannon, a heavy missile launcher box on each turret side.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type89', nation:'Japan', name:'Type 89', role:'Infantry fighting vehicle — 35 mm cannon, two anti-tank missile launchers', build(K){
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
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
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
  // =====================================================================
  // HULL: 6.8 m, long low glacis, upright belt with the upper sides leaning in; engine front left, driver front right, troop bay behind
  // =====================================================================
  const DECK=1.74, YB=1.3, GX=1.75, SL=.436, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, HW=1.5, HR=1.3, RR=-3.29, NX=3.4;
  extrude([[RR+.02,.68],[RR+.24,.45],[2.55,.45],[3.38,.94],[3.38,1.02],[RR+.02,1.02]],1.98,G,0,undefined,.012);
  extrude([[RR,.99],[NX,.99],[NX,1.02],[2.758,YB],[RR,YB]],HW*2,G,0,undefined,.01);
  solid([[RR,YB,HW],[2.758,YB,HW]],[[RR+.08,DECK,HR],[GX,DECK,HR]],G);
  const sA=Math.atan((HW-HR)/(DECK-YB)), sZ=y=>HW-(y-YB)*(HW-HR)/(DECK-YB);
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*sA; return g; };
  SIDES.forEach(sd=>{ // welds, fenders, mud flaps, tow hooks, lamps
    beam([RR,YB,sd*HW],[2.758,YB,sd*HW],.016,.016,P1); beam([RR+.08,DECK,sd*HR],[GX,DECK,sd*HR],.014,.014,P1); beam([GX,DECK,sd*HR],[2.758,YB,sd*HW],.014,.014,P1);
    extrude([[RR-.02,.985],[3.0,.985],[3.36,.93],[3.41,.8],[3.425,.805],[3.385,.945],[3.02,1.004],[RR-.02,1.004]],.6,P1,sd*1.29,undefined,0);
    put(bx(.02,.26,.5),RUB,3.4,.69,sd*1.3,undefined,0,0,.08); put(bx(.02,.36,.5),RUB,RR-.01,.82,sd*1.3); hook(3.4,.8,sd*.68,1,P1);
    lampBox(2.86,glY(2.86)+.17,sd*1.18); add(bx(.07,.05,.06,.01),P1,3.12,glY(3.12)+.045,sd*1.4); add(bx(.01,.03,.045),AMB,3.16,glY(3.12)+.05,sd*1.4);
    [1.62,-3.14].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DECK+.03,sd*1.2,undefined,0,HP)); });
  add(bx(.014,.012,HR*2),P1,GX,DECK+.003,0); add(bx(.04,.04,2.98),P1,NX,1.01,0); add(bx(.012,.01,HR*2),P1,-1.12,DECK+.002,0);
  // ---------- glacis: transmission cover, engine access left, splash rail ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  panel(.62,0,-.5,.78,1.3,G,GF); fuse([-.42,0,.42].map(k=>at(cy(.02,.02,.14,10),.2,.02,-.5+k,HP)),STEEL,GF); [-.85,-.15].forEach(z=>grab([.86,.02,z-.07],[.86,.02,z+.07],[0,.035,0],STEEL,GF));
  panel(.56,0,.86,.62,.72,G,GF); grab([.62,.02,.79],[.62,.02,.93],[0,.035,0],STEEL,GF); put(bx(.022,.08,2.6,.006),P1,1.08,.035,0,GF,0,0,.2); [-1.1,-.55,0,.55,1.1].forEach(z=>add(bx(.08,.05,.014),P1,1.04,.02,z,GF));
  panel(1.36,0,0,.4,1.7,G,GF); bolts(row(-1.2,1.2,13,z=>[1.66,.003,z]),'y',STEEL,GF,.012);
  bolts(row(-.8,.8,9,z=>[3.05,.76,z]),'x',STEEL); { const s=.49/.83, a=Math.atan(s); const F=group(2.965,.69,0); F.rotation.z=a; add(bx(.62,.03,1.7,.008),G,0,-.012,0,F); bolts(row(-.76,.76,9,z=>[.26,-.03,z]).concat(row(-.76,.76,9,z=>[-.26,-.03,z])),'y',STEEL,F); }
  // ---------- roof: driver front right with a second seat behind, engine louvres left, troop hatches aft ----------
  hatch(1.32,DECK-.005,.78,.26,G,undefined,PI*.6); [-.55,0,.55].forEach(a=>scope(1.32+Math.cos(a)*.38,DECK-.01,.78+Math.sin(a)*.38,a,P1,undefined,.16));
  hatch(.62,DECK-.005,1.0,.19,G,undefined,PI); [-.3,.5].forEach(a=>scope(.62+Math.cos(a)*.29,DECK-.01,1.0+Math.sin(a)*.27,a,P1,undefined,.12));
  grille(1.4,DECK,-.62,.5,1.16,11,G); panel(.96,DECK,-.7,.28,.96,G); put(cy(.06,.065,.03,18),P1,.94,DECK+.03,-1.02); put(cy(.075,.08,.035,20),P1,1.36,DECK+.02,.18);
  SIDES.forEach(sd=>{ const x=-2.25, z=sd*.56; // two long roof doors over the troop bay, folding outward
    add(bx(1.5,.012,.92),GAP,x,DECK+.006,z); add(bx(1.46,.045,.88,.012),G,x,DECK+.028,z); fuse([-.5,.5].map(k=>at(bx(.05,.016,.78),x+k,DECK+.057,z)),P1); fuse([-.55,0,.55].map(k=>at(cy(.024,.024,.18,10),x+k,DECK+.04,z+sd*.46,0,0,HP)),STEEL);
    [-.45,.45].forEach(k=>grab([x+k-.08,DECK+.05,sd*.2],[x+k+.08,DECK+.05,sd*.2],[0,.035,0],STEEL)); bolts(row(-.64,.64,7,k=>[x+k,DECK+.052,z+sd*.38]),'y',STEEL,undefined,.01);
    cloth(.6,.66,TEAM,x,DECK+.064,z); [-.2,.2].forEach(k=>add(bx(.022,.008,.7),RUB,x+k,DECK+.078,z));
    [-.55,0,.55].forEach(k=>scope(x+k,DECK-.005,sd*1.18,sd*HP,P1,undefined,.14)); });
  panel(-1.3,DECK,0,.24,1.5,G); put(lathe([[.13,0],[.13,.03],[.09,.04],[.09,.07],[.15,.075],[.15,.095],[.09,.12],[0,.125]],24),P1,-3.16,DECK,0); whip(-3.12,DECK,-1.0,2.1);
  roll(-3.17,DECK+.095,.62,.74,.09,BAG); roll(-3.17,DECK+.095,-.5,.6,.085,NET);
  // ---------- leaning upper sides: ball firing ports with vision blocks, exhaust left, lockers, number ----------
  const port=(x,sd)=>{ const S=side(x,1.5,sd), o=sd; add(bx(.34,.3,.03,.01),P1,0,0,o*.012,S); put(cy(.085,.1,.05,20),G,0,-.03,o*.04,S,o*HP); put(cy(.05,.05,.05,16),STEEL,0,-.03,o*.055,S,HP); put(cy(.022,.022,.06,10),GAP,0,-.03,o*.06,S,HP); bolts([-.14,.14].flatMap(k=>[-.12,.12].map(y=>[k,y,o*.03])),'z',STEEL,S,.011); };
  [-1.35,-2.1,-2.85].forEach(x=>port(x,1)); [-1.75,-2.6].forEach(x=>port(x,-1));
  { const S=side(1.1,1.52,-1); add(bx(.95,.32,.05,.012),P1,0,0,-.02,S); add(bx(.85,.24,.012),SOOT,0,0,-.047,S); for(let k=0;k<10;k++) put(bx(.03,.24,.035),P1,-.38+k*.085,0,-.052,S,0,-.5); bolts(row(-.42,.42,6,k=>[k,.14,-.046]).concat(row(-.42,.42,6,k=>[k,-.14,-.046])),'z',STEEL,S,.011);
    const Q=side(-.1,1.51,-1); add(bx(1.05,.32,.12,.014),G,0,0,-.05,Q); add(bx(1.07,.026,.135,.006),P1,0,.16,-.05,Q); fuse([-.36,.36].map(k=>at(bx(.03,.08,.014),k,.11,-.114)),STEEL,Q); fuse([-.09,.03].map(y=>at(bx(.94,.012,.008),0,y,-.11)),G,Q); }
  { const S=side(.75,1.51,1); add(bx(1.0,.32,.12,.014),G,0,0,.05,S); add(bx(1.02,.026,.135,.006),P1,0,.16,.05,S); fuse([-.34,.34].map(k=>at(bx(.03,.08,.014),k,.11,.114)),STEEL,S); fuse([-.09,.03].map(y=>at(bx(.9,.012,.008),0,y,.11)),G,S);
    const Q=side(1.75,1.46,1); rod([-.38,-.04,.03],[.34,-.04,.03],.016,WOOD,Q); add(bx(.2,.18,.012),STEEL,.42,-.04,.03,Q); rod([-.36,.07,.03],[.36,.07,.03],.013,STEEL,Q); [-.22,.2].forEach(k=>add(bx(.03,.2,.045),STEEL,k,.01,.012,Q)); }
  number('208',-.42,0,.012,1,side(0,1.51,1),.24); number('208',-1.12,0,-.012,-1,side(0,1.51,-1),.24);
  SIDES.forEach(sd=>{ // unbroken stripe on the belt, cable below the roof edge, skirts with rubber hem
    add(bx(6.05,.075,.012),TEAM,-.33,1.15,sd*(HW+.004)); bolts(row(-3.2,2.5,20,x=>[x,1.245,sd*HW]),'z',STEEL,undefined,.011); fuse([at(bx(6.0,.012,.012),-.33,1.06,sd*HW)],P1);
    towCable([[1.45,DECK+.025,sd*1.24],[.7,DECK+.022,sd*(sd>0?1.255:1.25)],[-.6,DECK+.022,sd*1.25],[-1.8,DECK+.02,sd*1.275],[-3.0,DECK+.022,sd*1.25]]); [.95,-.35,-1.55,-2.6].forEach(x=>add(bx(.03,.04,.06),STEEL,x,DECK+.012,sd*1.262));
    extrude([[2.62,.66],[3.02,.72],[3.28,.88],[3.28,.95],[3.0,.995],[2.62,.995]],.026,G,sd*1.572,undefined,.005); bolts([[2.7,.95],[3.05,.94],[2.7,.72],[3.0,.78]].map(([x,y])=>[x,y,sd*1.587]),'z',STEEL);
    for(let i=0;i<6;i++){ const x=2.12-i*.98; add(bx(.965,.34,.026,.006),G,x,.825,sd*1.572); fuse([-.32,.32].map(k=>at(bx(.024,.3,.012),x+k,.825,sd*1.588)),G); fuse([at(bx(.5,.012,.008),x,.86,sd*1.586)],G); bolts(row(-.4,.4,5,v=>[x+v,.96,sd*1.588]),'z',STEEL,undefined,.012); add(bx(.95,.12,.013),RUB,x,.605,sd*1.57); fuse(row(-.4,.4,4,v=>at(bx(.05,.03,.008),x+v,.65,sd*1.579)),STEEL); } });
  // ---------- rear: two wide crew doors with firing port, stowage bins, lamps, tow gear ----------
  { const x=RR; add(bx(.02,1.06,1.52),GAP,x,1.17,0);
    SIDES.forEach(sd=>{ const z=sd*.38; add(bx(.075,1.0,.72,.014),G,x-.025,1.17,z); fuse([.8,1.54].map(y=>at(bx(.016,.045,.62),x-.066,y,z)),P1); [.86,1.17,1.48].forEach(y=>put(cy(.026,.026,.14,12),STEEL,x-.05,y,sd*.765)); add(bx(.05,.08,.2,.01),P1,x-.075,1.46,z); add(bx(.01,.036,.14),GLASS,x-.102,1.46,z);
      rod([x-.1,1.02,sd*.09],[x-.1,1.22,sd*.09],.013,STEEL); [1.02,1.22].forEach(y=>add(bx(.05,.025,.025),STEEL,x-.075,y,sd*.09)); bolts(row(-.28,.28,5,k=>[x-.062,.72,z+k]),'x',STEEL,undefined,.011);
      const b=sd*1.1; add(bx(.24,.46,.56,.016),G,x-.1,1.36,b); add(bx(.26,.024,.58,.005),P1,x-.1,1.6,b); fuse([-.18,.18].map(k=>at(bx(.014,.08,.03),x-.226,1.52,b+k)),STEEL); fuse([1.24,1.36,1.46].map(y=>at(bx(.01,.012,.48),x-.222,y,b)),P1);
      add(bx(.05,.08,.18,.01),P1,x-.01,1.07,sd*1.28); add(bx(.012,.05,.06),TAIL,x-.04,1.07,sd*1.32); add(bx(.012,.05,.05),AMB,x-.04,1.07,sd*1.24); hook(x,.78,sd*.8,-1,P1); });
    put(cy(.08,.09,.03,20),P1,x-.07,1.2,.38,undefined,0,0,HP); put(cy(.036,.036,.04,14),STEEL,x-.09,1.2,.38,undefined,0,0,HP); add(bx(.12,.05,1.0,.01),STEEL,x-.05,.63,0); [-.4,.4].forEach(z=>add(bx(.05,.12,.06),P1,x-.0,.66,z)); }

  runningGear({drive:'front',tz:1.3,tw:.45,pitch:.142,wr:.31,tyre:.14,wo:.098,gd:.12,io:.1,rk:.8,wx:[2.16,1.34,.5,-.34,-1.18,-2.02],id:[-2.82,.6,.25],sp:[2.86,.67,.24],rr:[1.75,-.05,-1.75],ry:.84,rin:.07,sag:.022,wm:W,bolts:8,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // TURRET: two-man welded box, steep front plates, one long missile launcher box on each flank
  // =====================================================================
  const T=group(-.25,1.74,0), RF=.62;
  put(cy(1.08,1.1,.06,44),P1,0,.03,0,T); put(cy(1.03,1.03,.08,44),GAP,0,.04,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.09,.045,Math.sin(i*PI/14)*1.09]),'y',STEEL,T,.01);
  frustum(mir([[1.2,.36],[.72,.98],[-.95,1.0],[-1.2,.82]]),mir([[.62,.34],[.36,.78],[-.92,.82],[-1.12,.7]]),.06,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd];
    // spaced plate on the sloping cheek
    { const b0=[1.25,.4],b1=[.8,1.0],t0=[.76,.38],t1=[.5,.82], i=k=>[k[0]-.14,k[1]*.9]; block([i(b0),b0,b1,i(b1)].map(f),[i(t0),t0,t1,i(t1)].map(f),.1,.54,G,T); bolts([[.1,.14],[.5,.14],[.9,.14],[.1,.86],[.9,.86]].map(([a,h])=>{ const c=L2(L2(b0,b1,a),L2(t0,t1,a),h); return [c[0],.1+.44*h+.004,c[1]*sd]; }),'y',STEEL,T,.013); }
    // launcher: long square box with hinged front and rear covers, ribs, strap bands, on two brackets off the turret wall
    const LB=group(-.28,.4,sd*1.2,T);
    add(bx(1.62,.4,.4,.02),G,0,0,0,LB); [-.66,-.05,.56].forEach(x=>add(bx(.05,.424,.424,.008),P1,x,0,0,LB)); fuse([-.1,.08].map(y=>at(bx(1.5,.014,.01),0,y,sd*.203)),P1,LB); fuse([-.1,.1].map(z=>at(bx(1.5,.01,.014),0,.203,z)),P1,LB);
    add(bx(.05,.43,.43,.012),P1,.83,0,0,LB); add(bx(.012,.33,.33),G,.857,0,0,LB); put(cy(.022,.022,.4,10),STEEL,.835,.222,0,LB,HP); fuse([-.12,.12].map(z=>at(bx(.02,.07,.03),.862,-.17,z)),STEEL,LB); bolts([-.14,.14].flatMap(y=>[-.14,.14].map(z=>[.864,y,z])),'x',STEEL,LB,.01);
    add(bx(.05,.43,.43,.012),P1,-.83,0,0,LB); add(bx(.012,.3,.3),SOOT,-.857,0,0,LB); fuse([-.09,0,.09].map(y=>at(bx(.02,.02,.3),-.862,y,0)),P1,LB); [-.4,.3].forEach(x=>{ add(bx(.12,.16,.3,.01),P1,x,-.06,-sd*.26,LB); }); grab([-.42,.2,0],[-.2,.2,0],[0,.035,0],STEEL,LB);
    fuse([.42,.58].map(x=>at(cy(.012,.012,.03,8),x,.21,sd*.13)),STEEL,LB);
    smoke(.72,.33,sd*1.12,sd*.95,4,1,P1,T); [.3,-.98].forEach(x=>put(tor(.034,.011,6,14),STEEL,x,RF+.028,sd*.66,T)); });
  // cannon: squared mantlet with a cloth cover, stepped recoil sleeve, long thin tube with a perforated brake; coaxial machine gun
  const GN=group(.8,.33,0,T);
  extrude([[-.12,-.24],[.36,-.24],[.52,-.13],[.52,.14],[.3,.25],[-.12,.25]],.62,G,0,GN,.018); add(bx(.09,.25,.3,.045),BAG,.55,0,0,GN); [0,1].forEach(i=>add(bx(.012,.26,.31),CANV2,.54+i*.03,0,0,GN)); bolts([-.23,.23].flatMap(z=>[-.08,.09].map(y=>[.525,y,z])),'x',STEEL,GN,.012);
  const tube=(a,b,ra,rb,m,y=0,z=0,s=22)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  tube(.56,.98,.092,.088,GS); tube(.98,1.03,.088,.062,GS); tube(1.0,1.36,.062,.058,STEEL); fuse([0,1,2,3,4,5].map(i=>at(cy(.067,.067,.018,18),1.06+i*.05,0,0,0,0,HP)),STEEL,GN); tube(1.36,2.56,.046,.036,STEEL); tube(1.4,1.44,.056,.056,STEEL);
  tube(2.54,2.86,.05,.05,STEEL); tube(2.54,2.57,.056,.056,STEEL); tube(2.83,2.86,.056,.056,STEEL); tube(2.855,2.864,.0175,.0175,GAP); fuse([0,1,2].flatMap(k=>Array.from({length:8},(_,i)=>{ const q=i/8*PI*2; return at(cy(.013,.013,.01,8),2.62+k*.075,Math.cos(q)*.048,Math.sin(q)*.048,q,0,0); })),GAP,GN);
  tube(.4,.84,.02,.016,STEEL,.02,-.22,12); add(bx(.06,.1,.1,.01),P1,.5,.02,-.22,GN);
  // roof: gunner left and commander right, each behind a large boxed sight
  gunSight(.22,RF-.05,-.44,G,T); { const g=group(.24,RF-.02,.42,T); add(bx(.44,.33,.36,.018),G,0,.165,0,g); add(bx(.012,.19,.26),GAP,.222,.19,0,g); add(bx(.012,.13,.19),GLASS,.228,.19,0,g); put(bx(.13,.012,.36),P1,.27,.325,0,g,0,0,.1); SIDES.forEach(s=>add(bx(.1,.2,.012),P1,.265,.21,s*.17,g)); bolts([-.16,.16].flatMap(a=>[-.13,.13].map(b=>[a,.335,b])),'y',STEEL,g,.01); }
  hatch(-.38,RF,-.42,.24,G,T,PI); [-1.6,-.5,.4].forEach(a=>scope(-.38+Math.cos(a)*.34,RF,-.42+Math.sin(a)*.34,a,P1,T,.12));
  const CU=group(-.4,RF,.4,T); put(cy(.33,.36,.09,32),G,0,.045,0,CU); hatch(-.02,.085,0,.23,G,CU,PI); for(let i=0;i<7;i++){ const a=-1.6+i*.5; scope(Math.cos(a)*.31,.07,Math.sin(a)*.31,a,P1,CU,.11); }
  windMast(-.98,RF,.0,T); whip(-1.02,RF-.01,-.55,1.9,T); whip(-1.02,RF-.01,.55,1.5,T); put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P1,-.78,RF,0,T); cable([[-.02,RF+.012,-.2],[-.3,RF+.012,-.02],[-.7,RF+.012,-.14],[-.98,RF+.012,-.45]],.008,RUB,T,16);
  fuse([at(bx(.012,.01,1.5),-.84,RF+.002,0),at(bx(1.2,.01,.012),-.25,RF+.002,0)],P1,T);
  // rear: locker and a shallow basket
  add(bx(.28,.38,1.2,.02),G,-1.28,.36,0,T); add(bx(.3,.022,1.22,.008),P1,-1.28,.555,0,T); add(bx(.22,.012,.74),TEAM,-1.28,.57,0,T); fuse([-.38,.38].map(z=>at(bx(.014,.08,.03),-1.428,.5,z)),STEEL,T);
  basket([[-1.12,.78],[-1.4,.8],[-1.72,.72],[-1.72,-.72],[-1.4,-.8],[-1.12,-.78]],[.2,.34,.48],.18,T); fuse(row(-.66,.66,7,z=>rodAt(V(-1.38,.2,z),V(-1.72,.2,z),.011,6)),P1,T); roll(-1.57,.32,-.3,.7,.11,BAG,T); add(bx(.24,.2,.46,.025),NET,-1.57,.31,.38,T);
  JG.project();
}});
