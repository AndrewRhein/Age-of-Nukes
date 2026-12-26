// Type 10 main battle tank (JGSDF): low hull on five road wheels, faceted bolt-on turret armour swept back from the gun, 120 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type10', nation:'Japan', name:'Type 10', role:'Main battle tank — 120 mm smoothbore, faceted modular armour', build(K){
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
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
  function gunTube(par,x0,x1,mat,evac,S=1){
    const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb*S,ra*S,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,par,0,0,-HP);
    const L=x1-x0, e0=x0+L*evac, e1=e0+.62;
    tube(x0-.1,x0+.32,.135,.128,mat); tube(x0+.32,e0-.05,.112,.108,mat);
    tube(e0-.05,e0+.03,.108,.142,mat); tube(e0+.03,e1-.05,.142,.142,mat); tube(e1-.05,e1+.04,.142,.103,mat);
    tube(e1+.04,x1-.34,.102,.092,mat); tube(x1-.34,x1,.081,.081,STEEL); tube(x1-.05,x1+.002,.088,.088,STEEL); tube(x1-.02,x1+.004,.0625,.0625,GAP,20);
    const cl=[x0+.33,x0+L*.27,e0-.07,e1+.06,x0+L*.66,x0+L*.78,x1-.35];
    cl.forEach((x,i)=>{ const r=(i<3?.117:.107)*S; tube(x-.018,x+.018,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,par); });
    // seams along the sleeve and the reference mirror
    fuse([at(bx(e0-x0-.45,.006,.01),(x0+.32+e0)/2,.112*S,0),at(bx(x1-e1-.45,.006,.01),(e1+x1-.3)/2,.099*S,0)],GAP,par);
    add(bx(.09,.05,.07,.01),mat,x1-.12,.112*S,0,par); add(bx(.012,.03,.045),GLASS,x1-.17,.112*S,0,par);
  }
  // solid between two plan outlines, wound from its true centre so strongly leaning blocks keep every face
  function block(lo,hi,y0,y1,mat,par){ const n=lo.length, B=lo.map(([x,z])=>V(x,y0,z)), T0=hi.map(([x,z])=>V(x,y1,z)), c=[...B,...T0].reduce((a,p)=>a.add(p),V(0,0,0)).multiplyScalar(.5/n), P=[];
    const tri=(a,b,d)=>{ const m=b.clone().sub(a).cross(d.clone().sub(a)); if(m.dot(a.clone().sub(c))<0) [b,d]=[d,b]; [a,b,d].forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function wedge(i0,i1,o0,o1,yb,ym,yt,kb,kt,mat,par){
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], mid=[i0,o0,o1,i1];
    block([i0,mix(i0,o0,kb),mix(i1,o1,kb),i1],mid,yb,ym,mat,par); block(mid,[i0,mix(i0,o0,kt),mix(i1,o1,kt),i1],ym,yt,mat,par);
    // cover bolts on the sloped upper plate and a lifting ring
    const pt=(u,v)=>{ const m=mix(o0,o1,u), t=mix(mix(i0,o0,kt),mix(i1,o1,kt),u); return [m[0]+(t[0]-m[0])*v, ym+(yt-ym)*v+.004, m[1]+(t[1]-m[1])*v]; };
    bolts([[.1,.1],[.5,.1],[.9,.1],[.1,.9],[.9,.9]].map(([u,v])=>pt(u,v)),'y',STEEL,par,.012);
  }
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
  // laser warning receiver: small drum with slit windows
  function warner(x,y,z,par){ put(cy(.055,.065,.1,16),P1,x,y+.04,z,par); put(cy(.057,.057,.028,16),GLASS,x,y+.06,z,par); put(cy(.062,.062,.012,16),P1,x,y+.095,z,par); }
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
  function lampBox(x,y,z){ // twin headlamps in an open steel box guard
    add(bx(.14,.035,.4,.008),P1,x-.02,y-.085,z); [-.09,.09].forEach(k=>{ put(lathe([[0,-.07],[.045,-.065],[.07,-.02],[.074,.03],[.068,.034]],18),P1,x,y,z+k,undefined,0,0,-HP); put(cy(.066,.066,.012,18),k<0?LAMP:DARK,x+.027,y,z+k,undefined,0,0,HP); });
    const L=[]; [-.2,0,.2].forEach(k=>{ L.push(rodAt(V(x+.08,y-.1,z+k),V(x+.08,y+.09,z+k),.008,6),rodAt(V(x+.08,y+.09,z+k),V(x-.09,y+.09,z+k),.008,6),rodAt(V(x-.09,y+.09,z+k),V(x-.09,y-.1,z+k),.008,6)); }); [[.08,.09],[-.09,.09],[.08,0]].forEach(([a,b])=>L.push(rodAt(V(x+a,y+b,z-.2),V(x+a,y+b,z+.2),.008,6))); fuse(L,STEEL); }
  // =====================================================================
  // HULL: 7.1 m, full-width sponsons, shallow glacis with bolted armour slabs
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
  // driver, left of the gun: hatch, periscopes, night camera
  hatch(1.98,DECK-.005,-.46,.25,G,undefined,PI*.6); [-.5,0,.5].forEach(a=>scope(1.98+Math.cos(a)*.36,DECK-.01,-.46+Math.sin(a)*.36,a*.8,P1,undefined,.16));
  panel(1.98,DECK,.5,.5,.62,G); add(bx(.1,.08,.12,.012),P1,2.3,DECK+.03,.02); add(bx(.012,.04,.07),GLASS,2.352,DECK+.035,.02);

  // ---------- engine deck ----------
  panel(-1.72,DECK,-.72,.5,1.2,G); panel(-1.72,DECK,.72,.5,1.2,G);
  grille(-2.3,DECK,0,.5,2.5,11,G); panel(-2.66,DECK,0,.14,2.6,G); SIDES.forEach(sd=>grille(-3.1,DECK,sd*.84,.62,1.16,13,G)); panel(-3.1,DECK,0,.62,.4,G);
  [[-3.2,.0],[-1.7,-.4],[-1.62,.9]].forEach(([x,z])=>put(cy(.065,.07,.03,18),P1,x,DECK+.03,z)); [[-1.8,-1.0],[-1.8,.55],[-2.98,0]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  // sponson tops along the turret: long low lockers and tie-down strips
  SIDES.forEach(sd=>{ [1.35,.62,-.11].forEach(x=>panel(x,DECK,sd*1.38,.68,.26,G)); fuse([at(bx(6.0,.012,.014),-.55,DECK+.002,sd*1.53)],P1);
    towCable([[2.0,1.355,sd*1.2],[1.3,1.36,sd*1.21],[.2,1.36,sd*1.21],[-1.0,1.36,sd*1.36],[-2.2,1.36,sd*1.4],[-3.2,1.36,sd*1.47]]); [1.6,.4,-1.0,-2.4].forEach((x,i)=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,sd*(i<2?1.2:1.37))); });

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
    add(bx(3.93,.07,.03),TEAM,-.985,1.175,sd*1.632); add(bx(2.26,.07,.012),TEAM,2.11,1.175,sd*1.643); add(bx(.5,.02,.24),TEAM,2.02,DECK+.012,sd*1.38);
    for(let i=0;i<8;i++) add(bx(.05,.05,.075),P1,2.4-i*.68,1.175,sd*1.59);
  });

  // =====================================================================
  // TURRET: narrow at the gun, cheeks swept back 45 degrees, long flat faceted sides, open rack behind
  // =====================================================================
  const T=group(.05,1.32,0), RF=.86;
  put(cy(1.1,1.12,.08,40),P1,0,.03,0,T); put(cy(1.07,1.07,.1,40),GAP,0,.04,0,T);
  frustum(mir([[1.05,.34],[.45,1.0],[-2.2,1.05]]),mir([[.95,.33],[.35,.92],[-2.16,.98]]),.08,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd];
    // cheek: a long sharp module by the gun, a second outboard, thin joints between
    const A=[1.72,.35],B=[.78,1.3], a=[1.0,.35], b=[.2,.92];
    [[0,.49],[.51,1]].forEach(([s,t])=>wedge(f(L2(a,b,s)),f(L2(a,b,t)),f(L2(A,B,s)),f(L2(A,B,t)),.09,.4,.855,.62,.1,G,T));
    // flank modules: upright lower wall, long chamfer up to the roof
    const C=[-2.26,1.38], c=[-2.2,.98], b1=[.18,.94];
    [[0,.235],[.245,.49],[.5,.745],[.755,1]].forEach(([s,t],i)=>{ const q=[L2(b1,c,s),L2(b1,c,t),L2(B,C,s),L2(B,C,t)].map(f); wedge(...q,.1,.5,.85,.86,.42,G,T);
      const m=L2(B,C,(s+t)/2), z=sd*(m[1]-.03); if(i) { fuse([at(bx(.5,.008,.008),m[0],.42,z+sd*.022),at(bx(.5,.008,.008),m[0],.2,z+sd*.006)],GAP,T); fuse([-.16,.16].map(k=>at(bx(.05,.06,.02),m[0]+k,.43,z+sd*.024)),STEEL,T); } });
    // smoke dischargers sunk in the first flank module: four tubes in an armoured box
    const S=group(.42,.3,sd*1.3,T); S.rotation.y=-sd*.95; add(bx(.12,.3,.4,.015),P1,0,0,0,S); add(bx(.012,.25,.35),GAP,.062,0,0,S); [-.085,.085].forEach(z=>[-.06,.06].forEach(y=>{ put(cy(.043,.043,.09,14),P1,.07,y,z,S,0,0,-HP); put(cy(.035,.035,.012,14),RUB,.115,y,z,S,0,0,-HP); }));
    [.05,-1.95].forEach(x=>warner(x,RF-.02,sd*.86,T)); [-.55,-1.55].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,RF+.03,sd*.84,T));
    number('12',-1.62,.3,sd*1.362,sd,T,.22);
  });
  const GN=group(1.0,.45,0,T);
  extrude([[-.1,-.32],[.5,-.32],[.86,-.16],[.86,.16],[.46,.37],[-.1,.37]],.6,G,0,GN,.02); add(bx(.1,.27,.3,.045),BAG,.89,0,0,GN); bolts([-.2,.2].flatMap(z=>[-.1,.1].map(y=>[.866,y,z])),'x',STEEL,GN);
  gunTube(GN,.98,4.66,GS,.35,.96); put(cy(.02,.02,.16,10),STEEL,.9,.0,.22,GN,0,0,HP);
  // gunner's sight sunk behind the left cheek, hatches side by side, tall panoramic sight right
  gunSight(.42,RF-.09,-.52,G,T); fuse([at(bx(.74,.05,.05),.42,RF+.02,-.76),at(bx(.74,.05,.05),.42,RF+.02,-.28)],P1,T);
  hatch(-.42,RF,-.46,.26,G,T,PI); [-.5,.1,.7].forEach(a=>scope(-.42+Math.cos(a)*.36,RF,-.46+Math.sin(a)*.36,a,P1,T,.13));
  const CU=group(-.46,RF,.46,T); put(cy(.37,.4,.09,32),G,0,.045,0,CU); hatch(0,.09,0,.26,G,CU,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.35,.07,Math.sin(a)*.35,a,P1,CU,.12); }
  add(bx(.38,.1,.42,.014),P1,.28,RF+.04,.56,T); panorama(.28,RF+.08,.56,T,.86);
  // 12.7 mm gun on a pintle between the hatches
  put(cy(.045,.06,.2,14),STEEL,-.28,RF+.09,0,T); add(bx(.16,.04,.12,.01),P1,-.28,RF+.2,0,T); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,-.28,RF+.26,k,T));
  const HMG=group(-.28,RF+.3,0,T); HMG.rotation.z=.04; m2(HMG,P1,-1);
  // roof plates, wind mast, data-link dome, aerials
  panel(.12,RF,0,.5,.44,G,T); panel(-1.35,RF,0,.62,1.3,G,T); [-.62,0,.62].forEach(z=>panel(-1.93,RF,z*.8,.36,.42,G,T));
  put(lathe([[.13,0],[.13,.04],[.1,.07],[0,.08]],20),P1,-.9,RF,-.06,T); windMast(-2.02,RF,0,T); whip(-2.05,RF-.01,-.7,2.0,T); whip(-2.05,RF-.01,.7,1.7,T);
  put(cy(.12,.13,.14,24),P1,-1.05,RF+.06,-.78,T); put(cy(.1,.1,.02,24),GLASS,-1.05,RF+.135,-.78,T); add(bx(.2,.1,.24,.012),P1,-1.02,RF+.04,.74,T);
  cable([[-.6,RF+.01,-.1],[-.9,RF+.012,-.3],[-1.0,RF+.02,-.66]],.008,RUB,T,14);
  add(bx(.5,.012,.84),TEAM,-1.35,RF+.022,0,T);
  // open rack across the bustle: rails, mesh floor, kit
  add(bx(.05,.6,1.9,.01),G,-2.21,.5,0,T); basket([[-2.2,1.3],[-2.72,1.24],[-2.72,-1.24],[-2.2,-1.3]],[.2,.36,.52,.68,.82],.16,T);
  fuse(row(-1.2,1.2,13,z=>rodAt(V(-2.2,.2,z),V(-2.72,.2,z),.011,6)),P1,T); add(bx(.5,.01,2.4),GAP,-2.46,.195,0,T);
  roll(-2.47,.34,-.66,.95,.13,BAG,T); add(bx(.4,.36,.52,.03),NET,-2.46,.39,.2,T); add(bx(.38,.3,.44,.014),P1,-2.46,.36,.82,T); add(bx(.36,.18,.6,.03),BAG,-2.46,.55,-.5,T); fuse([-.3,.3].map(k=>at(bx(.39,.012,.03),-2.46,.645,-.5+k*.6)),RUB,T);
  JG.project();
}});
