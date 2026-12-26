// Type 11 armoured recovery vehicle (JGSDF): Type 10 tank hull with a tall crew house, slewing crane at the right front, dozer blade and winch.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type11-arv', nation:'Japan', name:'Type 11 recovery vehicle', role:'Recovery vehicle — crane, winch and dozer blade on the Type 10 hull', build(K){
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

  // ---------- running gear ----------
  // cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  let WG;
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...c.id), spr = C(...c.sp);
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
    const R=c.wr, tw=.185;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe([[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*.105, tw/2+.0, Math.sin(a)*.105); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]],18);
    const teeth=c.teeth||14, gs=new THREE.Shape(), r0=c.sp[2];
    for(let i=0;i<teeth;i++){ const a=i/teeth*PI*2, s=PI/teeth; [[-.62,r0-.035],[-.3,r0+.05],[.3,r0+.05],[.62,r0-.035]].forEach(([k,r],j)=>{ const q=a+k*s; (i||j)?gs.lineTo(Math.cos(q)*r,Math.sin(q)*r):gs.moveTo(Math.cos(q)*r,Math.sin(q)*r); }); }
    for(let i=0;i<7;i++){ const a=i/7*PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r0*.66,Math.sin(a)*r0*.66,.036,0,PI*2,true); gs.holes.push(h); }
    const gearG = new THREE.ExtrudeGeometry(gs,{depth:.035,bevelEnabled:false,curveSegments:8}); gearG.translate(0,0,-.0175);
    const sHubG = lathe([[r0*.86,-.02],[r0*.8,.0],[.17,.03],[.15,.075],[.11,.095],[.105,.115],[0,.12]],20);
    const ir=c.id[2], idG = lathe([[ir-.03,-.045],[ir,-.045],[ir,.045],[ir-.03,.045],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    WG={tyreG,discG,backG,ribG,hubG,boltG,linkG};
    SIDES.forEach(sd => {
      const z=sd*c.tz, face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,RUB,x,wy,z+sd*.125,undefined,face); put(tyreG,RUB,x,wy,z-sd*.125,undefined,face);
        put(discG,c.wm,x,wy,z+sd*.125,undefined,face); put(backG,c.wm,x,wy,z-sd*.125,undefined,face); put(discG,c.wm,x,wy,z-sd*.125,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*.125,undefined,face); put(hubG,c.wm,x,wy,z+sd*.225,undefined,face); put(boltG,STEEL,x,wy,z+sd*.125,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.24,undefined,HP);
        beam([x,wy,z-sd*.31],[x+.27,wy+.16,z-sd*.31],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.32,undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.27],[x+.33,wy+.42,z-sd*.27],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.29,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]-.3,c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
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
  // =====================================================================
  // HULL: Type 10 tank hull, full-width sponsons, bolted glacis slabs
  // =====================================================================
  const DECK=1.32, GX=2.34, SL=.325, GA=Math.atan(SL), RR=-3.52;
  extrude([[RR,.72],[-3.32,.45],[2.85,.45],[3.5,.84],[3.5,.93],[2.34,1.3],[RR,1.3]],1.98,G,0,undefined,.012);
  extrude([[RR,1.0],[3.3,1.0],[GX,DECK],[RR,DECK]],3.08,G,0,undefined,.01);
  SIDES.forEach(sd=>{ // fender tips dropping over the idlers, mud flaps, towing hooks
    extrude([[3.26,.985],[3.44,.95],[3.55,.86],[3.565,.87],[3.46,.97],[3.26,1.01]],.6,G,sd*1.27,undefined,0);
    put(bx(.02,.3,.56),RUB,3.545,.73,sd*1.27,undefined,0,0,.1); put(bx(.02,.46,.56),RUB,RR-.01,.8,sd*1.27);
    bolts(row(1.03,1.5,5,z=>[3.55,.855,sd*z]),'x',STEEL); hook(3.53,.86,sd*.72,1,P1);
    put(tor(.042,.012,6,14),STEEL,2.2,DECK+.03,sd*1.42,undefined,0,HP); put(tor(.042,.012,6,14),STEEL,RR+.14,DECK+.03,sd*1.42,undefined,0,HP);
  });
  const GL=group(GX,DECK,0); GL.rotation.z=-GA; // glacis frame: x runs down the slope
  [[-1.04,-.36],[-.34,.34],[.36,1.04]].forEach(([a,b],i)=>{ [[.06,.52],[.54,1.0]].forEach(([p,q],j)=>{ add(bx(+(q-p).toFixed(3),.05,+(b-a).toFixed(3),.012),G,(p+q)/2,.022,(a+b)/2,GL);
    bolts([p+.05,q-.05].flatMap(x=>row(a+.06,b-.06,4,z=>[x,.049,z])),'y',STEEL,GL,.012); }); });
  put(bx(.022,.075,2.1),P1,1.06,.035,0,GL,0,0,.2); [-.9,-.45,0,.45,.9].forEach(z=>add(bx(.09,.05,.014),P1,1.02,.02,z,GL));
  put(bx(.03,.42,1.9,.01),G,3.24,.63,0,undefined,0,0,-1.03); fuse([-.62,.62].map(z=>at(bx(.05,.36,.05),3.26,.625,z,0,0,-1.03)),P1); add(bx(.014,.014,1.96),GAP,3.505,.93,0);
  SIDES.forEach(sd=>{ lampBox(3.2,1.17,sd*1.28); add(bx(.08,.05,.07,.01),P1,2.86,1.18,sd*1.45); add(bx(.012,.035,.05),AMB,2.905,1.18,sd*1.45); });
  // winch fairlead with rollers on the glacis, shackles, rope run out to its hook on the blade
  add(bx(.44,.24,.72,.02),G,.7,.15,0,GL); add(bx(.48,.03,.76,.008),P1,.69,.275,0,GL); add(bx(.02,.17,.5),GAP,.926,.16,0,GL); [-.27,.27].forEach(z=>{ put(cy(.035,.035,.2,14),STEEL,.955,.16,z,GL); add(bx(.09,.03,.1),P1,.945,.265,z,GL); add(bx(.09,.03,.1),P1,.945,.055,z,GL); }); [.08,.24].forEach(y=>put(cy(.03,.03,.5,14),STEEL,.96,y,0,GL,HP));
  bolts([.54,.7,.86].flatMap(x=>[-.32,.32].map(z=>[x,.292,z])),'y',STEEL,GL); [-.62,-.88].forEach(z=>{ put(tor(.08,.023,8,18,PI*1.35),STEEL,.72,.07,z,GL,HP,0,-.55); put(cy(.021,.021,.19,10),STEEL,.62,.075,z,GL,HP); });
  for(let i=0;i<4;i++) add(WG_LINK(),LINK,.36+i*.155,.085,.82,GL); add(bx(.74,.02,.05),STEEL,.6,.115,.82,GL); [.24,.96].forEach(x=>add(bx(.03,.09,.56),P1,x,.08,.82,GL));
  cable([[3.27,1.17,0],[3.45,1.17,.03],[3.62,1.19,.1],[3.74,1.23,.2]],.0165,ROPE,undefined,26); add(bx(.12,.07,.08,.012),STEEL,3.74,1.24,.22); put(tor(.055,.019,8,16,PI*1.5),STEEL,3.79,1.23,.31,undefined,HP);
  function WG_LINK(){ return memo('spareLink',()=>fuse([at(bx(.12,.03,.45),0,0,0),at(bx(.03,.03,.42),-.033,.018,0),at(bx(.03,.03,.42),.03,.018,0),at(cy(.017,.017,.5,8),-.07,.0,0,HP),at(bx(.075,.04,.045),.07,0,.24),at(bx(.075,.04,.045),.07,0,-.24)])); }

  // ---------- dozer blade: curved mouldboard, ribs, push arms, lift rams, width rods ----------
  { const O=-.19, F=row(0,1,9,t=>{ const a=-.62+t*1.24; return [4.0+O+.62*(1-Math.cos(a))*.75,.86+.6*Math.sin(a)]; }), Bk=F.map(([x,y])=>[x-.045,y]).reverse(), HWB=1.62;
    extrude([...F,...Bk].reverse(),HWB*2,G,0,undefined,.008); add(bx(.05,.15,HWB*2,.01),STEEL,F[0][0]+.012,F[0][1]-.02,0); bolts(row(-1.5,1.5,16,z=>[F[0][0]+.04,F[0][1]+.01,z]),'x',STEEL,undefined,.016);
    SIDES.forEach(sd=>{ extrude([...F.map(([x,y])=>[x+.02,y]),...F.map(([x,y])=>[Math.min(x-.16,3.9+O),y]).reverse()].reverse(),.035,G,sd*(HWB-.02),undefined,0); put(bx(.04,.3,.22,.01),STEEL,F[1][0]+.03,F[1][1]-.02,sd*1.49); });
    fuse([-1.2,-.72,-.24,.24,.72,1.2].map(z=>at(bx(.1,.66,.035),3.915+O,.86,z)),G); fuse([.62,.88,1.12].map(y=>at(bx(.11,.05,HWB*2-.1),3.91+O,y,0)),G);
    SIDES.forEach(sd=>{ beam([3.1,.6,sd*.88],[3.94+O,.64,sd*.88],.17,.13,P1); put(cy(.09,.09,.24,20),STEEL,3.16,.6,sd*.88,undefined,HP); [.77,.99].forEach(k=>add(bx(.24,.26,.05,.01),P1,3.17,.62,sd*k));
      rod([3.36,1.05,sd*.52],[3.55,1.0,sd*.52],.052,P1,undefined,18); rod([3.53,1.005,sd*.52],[3.92+O,.95,sd*.52],.032,LAMP,undefined,14); add(bx(.14,.14,.2,.012),P1,3.34,1.04,sd*.52); add(bx(.07,.13,.18,.01),P1,3.89+O,.95,sd*.52); cable([[3.4,1.09,sd*.56],[3.44,1.13,sd*.68],[3.3,1.1,sd*.8]],.011,RUB,undefined,14);
      rod([4.03+O,1.14,sd*1.48],[4.03+O,1.7,sd*1.48],.007,DARK,undefined,6); put(cy(.018,.018,.05,8),PALE,4.03+O,1.71,sd*1.48); });
    add(bx(.012,.07,2.96),TEAM,F[8][0]+.014,F[8][1]-.07,0).rotation.z=-.5; [-1.0,1.0].forEach(z=>put(tor(.05,.016,8,16),STEEL,F[8][0]-.02,F[8][1]+.035,z)); }

  // ---------- engine deck ----------
  panel(-1.72,DECK,-.72,.5,1.2,G); panel(-1.72,DECK,.72,.5,1.2,G);
  grille(-2.3,DECK,0,.5,2.5,11,G); panel(-2.66,DECK,0,.14,2.6,G); SIDES.forEach(sd=>grille(-3.1,DECK,sd*.84,.62,1.16,13,G)); panel(-3.1,DECK,0,.62,.4,G);
  [[-3.2,.0],[-1.7,-.4],[-1.62,.9]].forEach(([x,z])=>put(cy(.065,.07,.03,18),P1,x,DECK+.03,z)); [[-1.8,-1.0],[-1.8,.55],[-2.98,0]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  // ---------- rear plate: louvred exhaust each side, telephone, lamps, spare links ----------
  SIDES.forEach(sd=>{ add(bx(.14,.34,.66,.02),P1,RR-.05,1.12,sd*1.13); add(bx(.02,.26,.56),SOOT,RR-.12,1.12,sd*1.13); for(let i=0;i<7;i++) put(bx(.05,.012,.56),P1,RR-.125,1.01+i*.037,sd*1.13,undefined,0,0,-.5);
    add(bx(.05,.09,.13,.01),P1,RR-.02,1.2,sd*.68); add(bx(.012,.055,.09),TAIL,RR-.05,1.2,sd*.68); hook(RR-.04,.68,sd*.7,-1,P1); });
  for(let i=0;i<5;i++) add(bx(.05,.12,.055,.01),LINK,RR-.02,1.17,-.32+i*.075); add(bx(.12,.24,.22,.015),P1,RR-.05,1.12,.36); add(bx(.012,.16,.015),STEEL,RR-.115,1.12,.42);
  bolts(row(-.9,.9,10,z=>[RR-.01,.96,z]),'x',STEEL); put(cy(.05,.05,.16,14),STEEL,RR-.06,.7,0,undefined,0,0,HP); add(bx(.05,.18,.2,.01),P1,RR-.01,.7,0); add(bx(.03,.22,.5,.01),G,RR-.01,.8,-.36);

  runningGear({tz:1.27,tw:.52,pitch:.15,wr:.36,wx:[2.12,1.1,.06,-.98,-2.04],id:[3.1,.67,.25],sp:[-3.04,.68,.29],rr:[1.6,.0,-1.5],ry:.94,rin:.08,sag:.022,wm:W,bolts:10,ribs:6});

  // ---------- side skirts: armour boxes forward, thin plates aft, deep rubber hem to the hubs ----------
  SIDES.forEach(sd=>{ const z=sd*1.555, o=z+sd*.045;
    [[3.02,.8],[2.2,.8],[1.38,.8]].forEach(([x,l],i)=>{ if(i) add(bx(l,.46,.075,.018),G,x,1.045,o); else extrude([[-.4,-.23],[.22,-.23],[.4,-.06],[.4,.02],[.12,.23],[-.4,.23]],.075,G,0,undefined,.014).position.set(x,1.045,o);
      fuse([at(bx(l*(i?.8:.5),.01,.006),x-(i?0:.1),.93,o+sd*.039),at(bx(.01,.4,.006),x-.1,1.045,o+sd*.039)],GAP); bolts([-.32,i?.32:.06].flatMap(k=>[1.2,.88].map(y=>[x+k,y,o+sd*.038])),'z',STEEL); grab([x-.2,1.1,o+sd*.036],[x-.08,1.1,o+sd*.036],[0,0,sd*.022],STEEL); });
    for(let i=0;i<5;i++){ const x=.58-i*.79; add(bx(.775,.42,.03,.008),G,x,1.065,z+sd*.012); fuse([-.24,.24].map(k=>at(bx(.022,.38,.012),x+k,1.065,z+sd*.03)),G); bolts(row(-.33,.33,4,v=>[x+v,1.235,z+sd*.03]),'z',STEEL); put(cy(.014,.014,.2,8),STEEL,x,1.285,z+sd*.02,undefined,0,0,HP); }
    for(let i=0;i<8;i++){ const x=2.42-i*.77-(i>2?.02:0); add(bx(.75,.3,.016),RUB,x,.74,z+sd*.01); fuse([-.3,0,.3].map(k=>at(bx(.03,.05,.008),x+k,.868,z+sd*.02)),STEEL); }
    add(bx(3.93,.07,.03),TEAM,-.985,1.175,sd*1.632); add(bx(2.26,.07,.012),TEAM,2.11,1.175,sd*1.643);
    for(let i=0;i<8;i++) add(bx(.05,.05,.075),P1,2.4-i*.68,1.175,sd*1.59);
  });

  // =====================================================================
  // CREW HOUSE: tall welded box on the left and centre, two-step front, chamfered roof edges
  // =====================================================================
  const HF=2.36, HM=2.0, HN=1.42, HB=-1.32, HL=-1.5, HR=.48, Y0=DECK-.01, Y1=1.9, Y2=2.38, RT=.4, RL=-1.2;
  block([[HF,HL],[HF,HR],[HB,HR],[HB,HL]],[[HM,HL],[HM,HR],[HB,HR],[HB,HL]],Y0,Y1,G); block([[HM,HL],[HM,HR],[HB,HR],[HB,HL]],[[HN,RL],[HN,RT],[HB+.08,RT],[HB+.08,RL]],Y1,Y2,G);
  fuse([[[HF,Y0,HL],[HM,Y1,HL]],[[HF,Y0,HR],[HM,Y1,HR]],[[HM,Y1,HL],[HN,Y2,RL]],[[HM,Y1,HR],[HN,Y2,RT]],[[HB,Y0,HL],[HB,Y1,HL]],[[HB,Y1,HL],[HB+.08,Y2,RL]],[[HB,Y1,HR],[HB+.08,Y2,RT]],[[HM,Y1,HL],[HB,Y1,HL]],[[HM,Y1,HL],[HM,Y1,HR]],[[HN,Y2,RL],[HN,Y2,RT]],[[HN,Y2,RL],[HB+.08,Y2,RL]],[[HB+.08,Y2,RL],[HB+.08,Y2,RT]],[[HN,Y2,RT],[HB+.08,Y2,RT]]].map(([a,b])=>rodAt(V(...a),V(...b),.011,6)),G);
  [[1.2,-1.05],[1.2,.28],[-1.05,-1.05],[-1.05,.28]].forEach(([x,z])=>put(tor(.042,.013,6,14),STEEL,x,Y2+.03,z));
  // front plates: bolted armour slabs below, two armoured windows with raised shutters above
  { const h=Y1-Y0, A=Math.atan2(HF-HM,h), g=group((HF+HM)/2,(Y0+Y1)/2,-.51); g.rotation.z=A-HP;                       // +y out of the plate, +x down it
    [[-.94,-.33],[-.31,.31],[.33,.94]].forEach(([a,b])=>{ add(bx(.58,.05,+(b-a).toFixed(3),.012),G,0,.022,(a+b)/2,g); bolts([-.23,.23].flatMap(x=>row(a+.07,b-.07,4,z=>[x,.049,z])),'y',STEEL,g,.012); }); rod([.0,.09,-.86],[.0,.09,-.42],.018,STEEL,g,10); [-.8,-.48].forEach(z=>add(bx(.05,.08,.04),STEEL,0,.06,z,g)); add(bx(.2,.1,.24,.012),P1,.1,.09,.62,g); add(bx(.12,.012,.17),GLASS,.1,.143,.62,g);
    const u=group((HM+HN)/2,(Y1+Y2)/2,-.4); u.rotation.z=Math.atan2(HM-HN,Y2-Y1)-HP;
    [-.4,.4].forEach(z=>{ add(bx(.36,.035,.62,.01),P1,.04,.018,z,u); add(bx(.17,.012,.48),GLASS,.05,.04,z,u); put(bx(.24,.03,.6,.008),P1,-.2,.105,z,u,0,0,.62); fuse([-.22,.22].map(k=>at(cy(.016,.016,.12,8),-.12,.05,z+k,HP)),STEEL,u); bolts([-.27,.27].flatMap(k=>[-.04,.14,.19].map(x=>[x,.04,z+k])),'y',STEEL,u,.01); rod([.12,.052,z+.1],[-.02,.052,z-.12],.007,RUB,u,6); }); }
  function smoke(x,y,z,a,n){ const g=group(x,y,z); g.rotation.y=-a; add(bx(.05,.16,n*.115,.01),P1,-.05,-.04,0,g); for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),P1,.04,.03,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.115,.096,q,g,0,0,-.85); } }
  smoke(1.6,2.31,-1.12,-.35,4); smoke(1.6,2.31,.34,.3,3);
  // left wall: bolted modules, crew door, handrail, number
  { const g=group(.0,1.61,HL); [[1.42,.72],[.66,.76],[-1.0,.56]].forEach(([x,w])=>{ add(bx(w,.5,.06,.014),G,x,0,-.028,g); bolts([-1,1].flatMap(k=>[-.19,.0,.19].map(y=>[x+k*(w/2-.06),y,-.062])),'z',STEEL,g,.012); });
    add(bx(.76,.54,.012),GAP,-.24,0,-.004,g); add(bx(.72,.5,.05,.014),G,-.24,0,-.026,g); fuse([.16,-.16].map(y=>at(cy(.022,.022,.13,10),.13,y,-.055)),STEEL,g); fuse([at(cy(.024,.024,.04,12),-.5,.02,-.06,HP),at(bx(.15,.026,.018),-.44,.02,-.08)],STEEL,g); fuse([at(bx(.5,.018,.012),-.2,.17,-.055),at(bx(.5,.018,.012),-.2,-.17,-.055)],G,g); }
  number('84',.66,1.61,-1.562,-1,undefined,.24);
  { const m=(Y1+Y2)/2, z=(HL+RL)/2; [[1.2,.4],[-.9,-.1]].forEach(([a,b])=>grab([a,m+.02,z-.0],[b,m+.02,z-.0],[0,.035,-.055],STEEL)); put(cy(.04,.04,.06,14),P1,.15,m,z-.02,undefined,HP); }
  // towing A-frame carried on brackets low along the left sponson
  { const y=1.4, z=-1.585; [0,.085].forEach(k=>rod([1.9,y-.03+k*.0,z+k-.03],[-1.28,y-.03,z+k*.6-.03],.032,P1,undefined,12)); [1.92,-1.3].forEach(x=>add(bx(.12,.09,.13,.012),STEEL,x,y-.03,z+.0)); [1.0,-.7].forEach(x=>add(bx(.05,.1,.16),STEEL,x,y-.03,z+.03)); }
  // roof: driver's hatch, commander's cupola with the 12.7 mm gun, crew hatch, ventilators, aerials, recognition panel
  hatch(1.0,Y2-.005,-.78,.26,G,undefined,PI); [-.4,0,.4].forEach(a=>scope(1.0+Math.cos(a)*.38,Y2-.005,-.78+Math.sin(a)*.42,a,P1,undefined,.15));
  const CU=group(.3,Y2,-.08); put(cy(.37,.41,.13,32),G,0,.06,0,CU); hatch(0,.12,0,.26,G,CU,PI); for(let i=0;i<9;i++){ const a=-1.8+i*.45; scope(Math.cos(a)*.35,.1,Math.sin(a)*.35,a,P1,CU,.12); } put(tor(.41,.016,6,32),STEEL,0,.12,0,CU,HP);
  put(cy(.03,.04,.3,12),STEEL,.41,.25,0,CU); add(bx(.16,.04,.12,.01),P1,.41,.39,0,CU); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,.41,.45,k,CU)); add(bx(.07,.05,.09),STEEL,.41,.13,0,CU);
  const HMG=group(.41,.49,0,CU); HMG.rotation.z=.04; m2(HMG,P1,-1);
  hatch(-.55,Y2-.005,-.76,.26,G,undefined,PI); put(lathe([[.14,0],[.14,.05],[.1,.08],[0,.09]],20),P1,.4,Y2,-.86); add(bx(.6,.012,.66),TEAM,-.62,Y2+.004,.02); fuse([at(bx(.012,.01,1.5),.72,Y2+.002,-.4),at(bx(1.9,.01,.012),-.2,Y2+.002,-.47)],GAP);
  whip(-1.1,Y2,-.86,2.0); whip(-1.1,Y2,.1,1.6); add(bx(.2,.1,.24,.012),P1,1.18,Y2+.045,.12); add(bx(.012,.06,.17),GLASS,1.283,Y2+.05,.12); put(cy(.05,.06,.1,16),P1,1.24,Y2+.04,-.24); put(cy(.052,.052,.028,16),GLASS,1.24,Y2+.06,-.24);
  // rear wall: hatch, gas bottles for the cutting torch, jerrycan
  { const x=HB; add(bx(.03,.62,.58,.012),G,x-.01,1.74,-.95); fuse([1.55,1.94].map(y=>at(cy(.02,.02,.12,10),x-.035,y,-.65)),STEEL); add(bx(.02,.025,.14),STEEL,x-.045,1.74,-1.12);
    [0,1].forEach(i=>{ const z=-.44+i*.22; put(lathe([[0,0],[.085,.01],[.095,.03],[.095,.6],[.07,.68],[.03,.71],[.03,.77],[0,.77]],18),i?P1:STEEL,x-.105,DECK+.01,z); put(cy(.04,.04,.03,12),STEEL,x-.105,DECK+.77,z); }); [1.5,1.86].forEach(y=>add(bx(.21,.03,.46,.008),STEEL,x-.1,y,-.33)); add(bx(.18,.42,.34,.03),P1,x-.095,DECK+.23,.16); fuse([-.1,0,.1].map(k=>at(cy(.01,.01,.12,8),x-.09,DECK+.465,.16+k)),STEEL); add(bx(.2,.02,.36),STEEL,x-.095,DECK+.25,.16); }

  // ---------- repair tray over the engine deck: railed frame, spare road wheels, jack blocks, netting ----------
  { const xA=-1.62, xB=-2.5, y=DECK+.07; fuse([[xA,-1.3],[xA,.42],[xB,-1.3],[xB,.42]].map(([x,z])=>at(bx(.05,.09,.05),x,DECK+.04,z)).concat([xA,xB].map(x=>at(bx(.06,.05,1.8),x,y,-.44)),[-1.32,.44].map(z=>at(bx(.94,.05,.05),(xA+xB)/2,y,z))),P1); fuse(row(-1.22,.34,13,z=>at(bx(.86,.012,.03),(xA+xB)/2,y+.02,z)),P1);
    basket([[xA,-1.33],[xB,-1.33],[xB,.45],[xA,.45]],[y+.02,y+.14,y+.27],.22);
    const spare=(x,h,z)=>{ const g=group(x,h,z); g.rotation.y=.3; [-.125,.125].forEach(q=>{ add(WG.tyreG,RUB,0,q,0,g); add(WG.discG,W,0,q,0,g); add(WG.backG,W,0,q,0,g); }); add(WG.ribG,W,0,.125,0,g); add(WG.hubG,W,0,.225,0,g); add(WG.boltG,STEEL,0,.125,0,g); };
    spare(-2.06,y+.245,-.86); add(bx(.8,.012,.045),RUB,-2.06,y+.485,-.86); fuse([-.4,.4].map(k=>at(bx(.012,.46,.045),-2.06+k,y+.255,-.86)),RUB);
    add(bx(.6,.2,.22,.012),WOOD,-2.1,y+.125,-.3); add(bx(.54,.14,.2,.01),WOOD,-2.08,y+.295,-.3); [-.16,.16].forEach(k=>add(bx(.03,.36,.23),RUB,-2.09+k,y+.19,-.3)); add(bx(.5,.3,.38,.03),BAG,-2.06,y+.17,.12); fuse([-.14,.14].map(k=>at(bx(.03,.31,.39),-2.06+k,y+.175,.12)),RUB); }
  towCable([[-1.45,1.355,-1.44],[-2.2,1.36,-1.46],[-3.0,1.36,-1.44],[-3.38,1.36,-1.2],[-3.4,1.36,-.2]]); [-1.8,-2.8].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,-1.45));

  // =====================================================================
  // CRANE: slewing column at the right front, three-section box jib stowed to the rear
  // =====================================================================
  const CX=1.72, CZ=1.02;
  block([[CX-.52,.5],[CX+.56,.5],[CX+.56,1.53],[CX-.52,1.53]],[[CX-.46,.5],[CX+.42,.5],[CX+.42,1.48],[CX-.46,1.48]],DECK-.01,1.52,G); put(cy(.42,.44,.07,40),STEEL,CX,1.55,CZ); bolts(Array.from({length:20},(_,i)=>[CX+Math.cos(i*PI/10)*.4,1.59,CZ+Math.sin(i*PI/10)*.4]),'y',STEEL); bolts(row(CX-.4,CX+.36,5,x=>[x,1.4,1.51]),'z',STEEL);
  const crane=group(CX,1.58,CZ); crane.name='crane';
  put(cy(.36,.38,.1,36),P1,0,.05,0,crane); put(lathe([[.34,.08],[.32,.14],[.3,.2],[.29,.42],[0,.42]],32),GS,0,0,0,crane); SIDES.forEach(s=>{ extrude([[-.32,.2],[.26,.18],[.34,.6],[.26,.92],[.04,.92],[-.12,.52],[-.36,.4]],.055,G,s*.21,crane,.008); put(cy(.1,.1,.07,20),P1,.15,.78,s*.245,crane,HP); put(cy(.055,.055,.09,16),STEEL,.15,.78,s*.245,crane,HP); bolts(Array.from({length:6},(_,i)=>[.15+Math.cos(i*PI/3)*.08,.78+Math.sin(i*PI/3)*.08,s*.282]),'z',STEEL,crane,.009); });
  add(bx(.36,.28,.12,.012),P1,.04,.27,.31,crane); put(cy(.09,.09,.2,18),P1,.02,.25,-.32,crane,HP); cable([[.02,.4,.3],[.2,.55,.28],[.26,.7,.17]],.014,RUB,crane,16); cable([[-.06,.4,.3],[.1,.56,.3],[.2,.76,.18]],.014,RUB,crane,16);
  // jib runs towards -x: three nested sections, wear collars, rope guides, head sheaves, hook block
  const J=group(.15,.78,0,crane); J.rotation.z=.01;
  extrude([[.12,-.16],[-2.95,-.19],[-2.95,.13],[-.2,.19],[.12,.14]].reverse(),.3,G,0,J,.012); fuse(SIDES.flatMap(s=>[at(bx(2.8,.035,.02),-1.5,.1,s*.155),at(bx(2.8,.035,.02),-1.5,-.13,s*.155)]),G,J); [-2.92,-1.95,-.95].forEach(x=>add(bx(.09,.37,.35,.01),P1,x,-.02,0,J));
  add(bx(1.0,.26,.24,.012),P1,-3.3,-.03,0,J); add(bx(.06,.31,.29,.01),STEEL,-3.66,-.03,0,J); add(bx(.5,.2,.18,.012),P1,-3.88,-.03,0,J); add(bx(.05,.25,.23,.01),STEEL,-4.03,-.03,0,J); SIDES.forEach(s=>extrude([[-4.46,-.22],[-4.33,-.28],[-4.1,-.14],[-4.06,.1],[-4.33,.16],[-4.46,.06]],.025,P1,s*.1,J,0));
  const sheave=lathe([[0,-.03],[.1,-.03],[.105,-.02],[.085,0],[.105,.02],[.1,.03],[0,.03]],22); [-.045,.045].forEach(k=>{ put(sheave,STEEL,-4.35,-.12,k,J,HP); put(sheave,STEEL,-4.31,.08,k,J,HP); }); [[-4.35,-.12],[-4.31,.08]].forEach(([x,y])=>put(cy(.022,.022,.25,10),STEEL,x,y,0,J,HP));
  [-.045,.045].forEach(k=>{ rod([-.25,.31,k],[-4.31,.185,k],.0085,ROPE,J,6); rod([-4.43,-.14,k],[-4.36,-.36,k*.8],.0085,ROPE,J,6); }); [[-.95,.2],[-1.95,.18],[-2.92,.16]].forEach(([x,y])=>add(bx(.05,.13,.17),P1,x,y+.02,0,J));
  add(bx(.14,.22,.16,.02),P1,-4.35,-.45,0,J); put(cy(.075,.075,.17,18),STEEL,-4.35,-.41,0,J,HP); put(tor(.06,.024,8,18,PI*1.5),STEEL,-4.35,-.62,0,J,0,0,-.4); rod([-4.35,-.53,0],[-4.35,-.6,0],.03,STEEL,J,10);
  put(cy(.12,.12,.24,22),ROPE,-.18,.31,0,J,HP); fuse(row(-.1,.1,9,z=>at(tor(.121,.012,6,22),-.18,.31,z)),ROPE,J); SIDES.forEach(s=>{ put(cy(.165,.165,.022,24),P1,-.18,.31,s*.135,J,HP); add(bx(.12,.2,.03),P1,-.18,.23,s*.155,J); }); put(cy(.08,.08,.18,18),P1,-.18,.31,.24,J,HP);
  add(bx(.9,.01,.2),TEAM,-1.45,.175,0,J).rotation.z=.022; SIDES.forEach(s=>add(bx(1.5,.05,.008),TEAM,-1.45,-.02,s*.156,J)); rod([-.1,-.4,0],[-.85,-.27,0],.075,P1,J,20); rod([-.83,-.273,0],[-1.32,-.2,0],.045,LAMP,J,16); add(bx(.14,.12,.2,.012),P1,-1.34,-.21,0,J); add(bx(.12,.22,.36,.012),P1,-.1,-.36,0,J); cable([[.02,.06,.17],[-.8,.03,.18],[-1.9,.0,.18],[-2.9,.0,.185]],.012,RUB,J,30);
  // travel lock on the engine deck
  { const x=-1.78, yT=2.08; SIDES.forEach(s=>beam([x,DECK,CZ+s*.22],[x,yT-.04,CZ+s*.18],.09,.05,P1)); beam([x-.42,DECK+.02,CZ],[x,1.8,CZ],.05,.05,P1); add(bx(.14,.05,.48,.008),STEEL,x,yT-.0,CZ); SIDES.forEach(s=>add(bx(.12,.3,.03),STEEL,x,yT+.14,CZ+s*.2)); add(bx(.6,.025,.54),P1,x-.16,DECK+.012,CZ); add(bx(.05,.05,.42),STEEL,x,1.76,CZ); }
  // tool chests on the right sponson under the jib
  function bin(x,y,z,l,h,w){ add(bx(l,h-.02,w,.02),G,x,y+(h-.02)/2,z); add(bx(l+.014,.03,w+.014,.012),G,x,y+h-.015,z); const e=z+w/2+.008; fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL); fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-.004)],G); }
  bin(.7,DECK-.005,1.02,.9,.42,.96); bin(-.26,DECK-.005,1.02,.94,.42,.96); bin(-1.1,DECK-.005,1.08,.62,.34,.84); put(cy(.13,.13,.07,22),P1,.86,DECK+.45,1.1); put(cy(.05,.05,.1,14),STEEL,.86,DECK+.46,1.1);
  { const g=group(-.2,DECK+.415,1.2); rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g); [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  roll(-1.1,DECK+.46,1.12,.6,.12,NET); panel(-2.7,DECK+.02,1.0,.36,.7,G);
  JG.project();
}});
