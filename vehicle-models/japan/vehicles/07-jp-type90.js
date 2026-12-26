// Type 90 heavy tank (JGSDF): slab-sided box turret with a long bustle, 120 mm gun, six road wheels, mine roller mounts on the bow.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'jp-type90', nation:'Japan', name:'Type 90', role:'Heavy tank — 120 mm smoothbore, slab-sided box turret, mine roller mounts', build(K){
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
  // cloth panel lying over something, gently rumpled
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }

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
  // sheet-metal stowage bin with overlapping lid, hinges and hasps; y = underside
  function bin(x,y,z,l,h,w,out,mat,par,lines=true){
    add(bx(l,h-.02,w,.02),mat,x,y+(h-.02)/2,z,par); add(bx(l+.014,.03,w+.014,.012),mat,x,y+h-.015,z,par);
    if(lines){ const e=z+out*(w/2+.008);
      fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),x+k*l,y+h-.05,e)),STEEL,par);
      fuse([-.3,.3].map(k=>at(cy(.01,.01,.07,6),x+k*l,y+h+.003,z-out*(w/2-.004),0,0,HP)),STEEL,par);
      fuse([at(bx(l*.86,.012,.008),x,y+h*.3,e-out*.004),at(bx(l*.86,.012,.008),x,y+h*.62,e-out*.004)],mat,par); }
  }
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
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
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
  // HULL: 7.55 m, long flat glacis, wide fenders, heavy skirts
  // =====================================================================
  const DECK=1.42, GX=2.3, SL=.3, GA=Math.atan(SL), RR=-3.72;
  extrude([[RR,.74],[-3.5,.48],[3.0,.48],[3.72,.9],[3.72,1.0],[2.3,1.4],[RR,1.4]],2.08,G,0,undefined,.012);
  extrude([[RR,1.08],[3.42,1.08],[GX,DECK],[RR,DECK]],3.18,G,0,undefined,.01);
  SIDES.forEach(sd=>{
    extrude([[3.38,1.065],[3.6,1.03],[3.75,.92],[3.765,.93],[3.62,1.05],[3.38,1.09]],.66,G,sd*1.35,undefined,0);
    put(bx(.02,.34,.6),RUB,3.74,.78,sd*1.37,undefined,0,0,.1); put(bx(.02,.46,.6),RUB,RR-.01,.86,sd*1.37); bolts(row(1.1,1.62,6,z=>[3.748,.92,sd*z]),'x',STEEL);
    put(tor(.045,.013,6,14),STEEL,2.15,DECK+.03,sd*1.5,undefined,0,HP); put(tor(.045,.013,6,14),STEEL,RR+.15,DECK+.03,sd*1.5,undefined,0,HP); lampBox(3.32,1.26,sd*1.34); });
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  add(bx(1.34,.03,2.04,.01),G,.73,.008,0,GL); bolts([.1,1.36].flatMap(x=>row(-.96,.96,11,z=>[x,.026,z])).concat([-.98,.98].flatMap(z=>row(.24,1.22,5,x=>[x,.026,z]))),'y',STEEL,GL,.014);
  SIDES.forEach(sd=>put(bx(.022,.09,1.08),P1,.5,.05,sd*.52,GL,0,sd*.16,0)); // splash rail in a shallow V
  // tow cable and spare links stowed on the glacis
  for(let i=0;i<6;i++) add(bx(.13,.05,.22,.01),LINK,1.0,.045,-.6+i*.24,GL); add(bx(.03,.03,1.5),STEEL,1.08,.07,0,GL); add(bx(.03,.03,1.5),STEEL,.92,.07,0,GL);
  put(bx(.03,.44,2.0,.01),G,3.46,.68,0,undefined,0,0,-1.05);
  // ---------- mine roller mounts: a heavy forked bracket either side of the bow, pin, lock, chain post, cable socket ----------
  SIDES.forEach(sd=>{ const z=sd*.76; add(bx(.1,.38,.42,.015),P1,3.74,.86,z); bolts([-.17,.17].flatMap(k=>[.73,.86,.99].map(y=>[3.795,y,z+k])),'x',STEEL,undefined,.018);
    [-.1,.1].forEach(k=>extrude([[3.76,.72],[3.9,.75],[3.97,.84],[3.95,.93],[3.76,1.0]],.045,P1,z+k,undefined,.008)); put(cy(.038,.038,.33,14),STEEL,3.89,.84,z,undefined,HP); [-.17,.17].forEach(k=>put(cy(.055,.055,.018,14),STEEL,3.89,.84,z+k,undefined,HP));
    put(cy(.03,.036,.2,12),STEEL,3.5,1.14,z,undefined); put(tor(.045,.013,6,14),STEEL,3.5,1.25,z,undefined,0,HP); hook(3.72,.84,sd*.4,1,P1); });
  add(bx(.12,.12,.18,.012),P1,3.75,.92,0); put(cy(.03,.03,.05,12),STEEL,3.82,.92,-.04,undefined,0,0,HP); put(cy(.03,.03,.05,12),STEEL,3.82,.92,.04,undefined,0,0,HP); cable([[3.72,.96,.05],[3.66,1.05,.12],[3.4,1.13,.16],[3.05,1.23,.16]],.012,RUB,undefined,16);
  // driver left, blank ammunition plate right
  hatch(1.98,DECK-.005,-.62,.27,G,undefined,PI*.6); [-.5,0,.5].forEach(a=>scope(1.98+Math.cos(a)*.38,DECK-.01,-.62+Math.sin(a)*.38,a*.8,P1,undefined,.17)); panel(1.96,DECK,.58,.56,.9,G); put(cy(.09,.1,.04,18),P1,1.96,DECK+.035,.0);

  // ---------- engine deck: two big square radiator grilles, cross louvre at the tail ----------
  panel(-1.62,DECK,-.64,.52,1.18,G); panel(-1.62,DECK,.64,.52,1.18,G);
  SIDES.forEach(sd=>{ grille(-2.42,DECK,sd*.72,.92,1.24,16,G); [-.3,.3].forEach(k=>add(bx(.92,.028,.02),P1,-2.42,DECK+.03,sd*.72+k)); }); panel(-2.42,DECK,0,.92,.12,G);
  grille(-3.3,DECK,0,.5,2.5,9,G); panel(-2.97,DECK,0,.1,2.6,G);
  [[-1.5,-.4],[-1.74,.9],[-1.5,.3]].forEach(([x,z])=>put(cy(.07,.075,.03,18),P1,x,DECK+.03,z)); [[-1.74,-.9],[-1.5,.95],[-1.74,.35]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  SIDES.forEach(sd=>{ // fender boxes low beside the turret, tools and cables
    [1.55,.72].forEach(x=>panel(x,DECK,sd*1.46,.74,.22,G)); [-.35,-1.2].forEach(x=>panel(x,DECK,sd*1.5,.78,.14,P1));
    towCable([[-1.45,1.45,sd*1.38],[-2.0,1.455,sd*1.42],[-2.7,1.455,sd*1.42],[-3.3,1.455,sd*1.42],[-3.6,1.45,sd*1.36]]); [-1.8,-2.6,-3.3].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,sd*1.42)); });

  // ---------- rear plate: broad louvred exhausts, stowage boxes, telephone, lamps ----------
  SIDES.forEach(sd=>{ add(bx(.03,.3,.94),GAP,RR-.005,1.2,sd*.62); [-.47,.47].forEach(k=>add(bx(.07,.34,.03),P1,RR-.02,1.2,sd*.62+k)); for(let i=0;i<8;i++) put(bx(.07,.012,.93),P1,RR-.02,1.06+i*.04,sd*.62,undefined,0,0,-.5);
    add(bx(.05,.1,.14,.01),P1,RR-.02,1.27,sd*1.3); add(bx(.012,.06,.1),TAIL,RR-.05,1.27,sd*1.3); hook(RR-.03,.76,sd*.76,-1,P1); add(bx(.05,.055,.4,.01),LINK,RR-.02,.98,sd*.3); });
  add(bx(.12,.22,.2,.015),P1,RR-.05,.8,-.36); put(cy(.055,.055,.18,14),STEEL,RR-.07,.74,0,undefined,0,0,HP); add(bx(.05,.2,.22,.01),P1,RR-.01,.74,0); bolts(row(-1.0,1.0,12,z=>[RR-.01,1.39,z]),'x',STEEL);

  runningGear({tz:1.36,tw:.6,pitch:.155,wr:.365,wx:[2.5,1.56,.62,-.32,-1.26,-2.24],id:[3.3,.68,.27],sp:[-3.2,.71,.31],rr:[1.95,.2,-1.55],ry:.98,rin:.08,sag:.02,wm:W,bolts:10,ribs:8});

  // ---------- skirts: seven plain steel plates, front one cut back, wheels showing below ----------
  SIDES.forEach(sd=>{ const z=sd*1.66;
    extrude([[2.86,.72],[3.1,.72],[3.56,.96],[3.56,1.02],[3.36,1.24],[2.86,1.3]],.05,G,z+sd*.02,undefined,.012);
    for(let i=0;i<7;i++){ const x=2.38-i*.93, l=.915, th=i<2?.05:.026; add(bx(l,.56,th,.008),G,x,1.0,z+sd*(th/2-.005)); const o=z+sd*(th-.004);
      fuse([at(bx(.03,.5,.014),x-.22,1.0,o),at(bx(.03,.5,.014),x+.22,1.0,o),at(bx(l*.96,.014,.01),x,.735,o)],G); bolts(row(-.38,.38,5,v=>[x+v,1.25,o]).concat(row(-.38,.38,3,v=>[x+v,.77,o])),'z',STEEL);
      put(cy(.016,.016,.24,8),STEEL,x,1.29,z+sd*.012,undefined,0,0,HP); grab([x-.06,.88,o],[x+.06,.88,o],[0,0,sd*.024],STEEL); add(bx(.89,.07,.016),RUB,x,.695,z+sd*.004); }
    add(bx(6.4,.075,.012),TEAM,-.4,1.13,sd*1.717); for(let i=0;i<14;i++) add(bx(.05,.05,.055),P1,2.6-i*.465,1.13,sd*1.688);
    add(bx(.66,.008,.2),TEAM,1.55,DECK+.024,sd*1.46);
  });

  // =====================================================================
  // TURRET: a rectangular box. Upright front slabs, parallel upright sides, long square bustle
  // =====================================================================
  const T=group(.12,1.42,0), RF=.86;
  put(cy(1.16,1.18,.08,40),P1,0,.03,0,T); put(cy(1.13,1.13,.1,40),GAP,0,.04,0,T);
  const PL=[[1.5,.4],[1.34,1.32],[-1.0,1.4],[-2.2,1.26]], PT=[[1.42,.4],[1.27,1.27],[-1.0,1.34],[-2.18,1.2]];
  frustum(mir(PL),mir(PL),.09,.7,G,T); frustum(mir(PL),mir(PT),.7,RF,G,T); // walls, then a narrow roof bevel
  SIDES.forEach(sd=>{ const f=([x,z],y)=>[x,y,z*sd];
    // bolted slab on each front face and long cover plates on the sides
    tile([f(PL[0],.09),f(PL[1],.09),f(PL[1],.7),f(PL[0],.7)],.02,.98,.03,.96,.07,G,T);
    [[.02,.32],[.34,.64],[.66,.98]].forEach(([a,b])=>tile([f(PL[1],.09),f(PL[2],.09),f(PL[2],.7),f(PL[1],.7)],a,b,.04,.94,.03,G,T));
    tile([f(PL[2],.09),f(PL[3],.09),f(PL[3],.7),f(PL[2],.7)],.05,.95,.06,.92,.04,G,T);
    // flank stowage boxes low on the wall, smoke tubes in a triple row above
    [.72,.02].forEach(x=>bin(x,.14,sd*1.47,.6,.26,.18,sd,x>.5?G:P1,T)); smoke(-.62,.5,sd*1.49,sd*1.35,4,1,P1,T);
    rod([.95,.56,sd*1.37],[.95,.56,sd*1.42],.012,STEEL,T); grab([.75,.6,sd*1.37],[1.05,.6,sd*1.36],[0,0,sd*.04],STEEL,T);
    [1.05,-.75,-2.0].forEach(x=>put(tor(.045,.013,6,14),STEEL,x,RF+.03,sd*1.1,T)); number('305',.02,.55,sd*1.403,sd,T,.2);
  });
  const GN=group(1.05,.44,0,T);
  add(bx(.72,.66,.76,.03),G,.22,0,0,GN); extrude([[.55,-.27],[.82,-.17],[.82,.17],[.55,.29]],.6,G,0,GN,.02); add(bx(.1,.3,.34,.05),BAG,.84,0,0,GN); bolts([-.3,.3].flatMap(z=>[-.24,0,.24].map(y=>[.584,y,z])),'x',STEEL,GN);
  gunTube(GN,.92,4.68,GS,.36,1.02); put(cy(.022,.022,.2,10),STEEL,.66,.05,.31,GN,0,0,HP); add(bx(.2,.1,.2,.012),P1,.35,.37,0,GN); add(bx(.012,.05,.12),GLASS,.455,.375,0,GN);
  // roof: gunner's sight in a square armoured housing left, commander right with a low panoramic sight, gun between the hatches
  gunSight(.62,RF,-.62,G,T); add(bx(.62,.05,.56,.012),P1,.6,RF+.01,-.62,T);
  hatch(-.32,RF,-.62,.29,G,T,PI); [-.5,.1,.7].forEach(a=>scope(-.32+Math.cos(a)*.4,RF,-.62+Math.sin(a)*.4,a,P1,T,.14));
  const CU=group(-.36,RF,.62,T); put(cy(.42,.46,.13,32),G,0,.065,0,CU); hatch(0,.13,0,.29,G,CU,PI); for(let i=0;i<9;i++){ const a=-1.8+i*.45; scope(Math.cos(a)*.4,.1,Math.sin(a)*.4,a,P1,CU,.13); }
  add(bx(.46,.06,.46,.014),P1,.52,RF+.025,.66,T); panorama(.52,RF+.04,.66,T,.9);
  put(cy(.05,.07,.22,14),STEEL,-.18,RF+.1,.02,T); add(bx(.18,.04,.13,.01),P1,-.18,RF+.22,.02,T); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,-.18,RF+.28,.02+k,T)); const HMG=group(-.18,RF+.32,.02,T); HMG.rotation.z=.04; m2(HMG,P1,1);
  panel(.86,RF,0,.8,.5,G,T); warner(1.2,RF+.01,-.3,T); warner(1.2,RF+.01,.3,T);
  // bustle roof: three blow-off plates over the loader, recognition cloth, vent, mast, aerials
  [-.8,0,.8].forEach(z=>panel(-1.2,RF,z,.6,.74,G,T)); add(bx(.4,.016,2.2,.006),P1,-1.82,RF+.006,0,T); cloth(.36,1.9,TEAM,-1.82,RF+.024,0,T,0,0); [-.55,.55].forEach(z=>add(bx(.4,.008,.022),RUB,-1.82,RF+.036,z,T));
  put(lathe([[.15,0],[.15,.05],[.11,.08],[0,.09]],20),P1,-.72,RF,0,T); windMast(-2.08,RF,0,T); whip(-2.08,RF-.01,-.95,2.2,T); whip(-2.08,RF-.01,.95,2.2,T); add(bx(.22,.12,.3,.012),P1,-.78,RF+.05,1.0,T);
  cable([[-.62,RF+.01,.1],[-.7,RF+.012,.5],[-.76,RF+.02,.86]],.008,RUB,T,14);
  // square wire basket round the tail
  basket([[-1.5,1.32],[-1.6,1.52],[-2.72,1.42],[-2.72,-1.42],[-1.6,-1.52],[-1.5,-1.32]],[.16,.32,.48,.64,.78],.17,T);
  fuse([...row(-1.3,1.3,13,z=>rodAt(V(-2.18,.16,z),V(-2.72,.16,z),.011,6)),...SIDES.flatMap(s=>row(-1.65,-2.6,6,x=>rodAt(V(x,.16,s*1.2),V(x,.16,s*1.45),.011,6)))],P1,T);
  roll(-2.45,.31,-.72,1.05,.14,BAG,T); roll(-2.44,.31,.75,1.0,.14,NET,T); add(bx(.4,.24,.62,.03),NET,-2.45,.55,-.6,T); add(bx(.38,.3,.4,.014),P1,-2.45,.32,0,T); add(bx(.36,.2,.5,.03),BAG,-2.45,.53,.66,T); fuse([-.75,-.45,.5,.8].map(z=>at(bx(.41,.012,.03),-2.45,z<0?.672:.632,z)),RUB,T);
  JG.project();
}});
