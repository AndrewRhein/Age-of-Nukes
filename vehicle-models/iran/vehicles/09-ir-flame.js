// Safir-74 flame tank (the flame gun is invented): T-55 hull and domed cast turret covered in reactive bricks, flame projector in place of the gun, armoured fuel drums on the tail.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-flame', nation:'Iran', name:'Safir-74 flame tank', role:'Flame tank on the T-55 hull, reactive bricks, armoured fuel drums', build(K){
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
  const STEEL = M(0x45423b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x453d33, {roughness:.68, metalness:.3}), GAP = M(0x17140f), ROPE = M(0x4f483c, {roughness:.7}), WOOD = M(0x5c4a34, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x7d6c48, {roughness:.95}), CANV2 = paint(0x6d5d3e, {roughness:.95}), PALE = M(0xd8d0bc), SOOT = M(0x1d1a16, {roughness:.95});
  // ========== IRANIAN ARMY DESERT CAMOUFLAGE: large soft patches, sand 61%, red-brown 29%, olive 10%, sprayed edges. Copy the CAMO line, G / GS and drape() for every land vehicle; drape() goes last ==========
  const CAMO = (o={}, SAND='#b89c69', BROWN='#69482f', OLIVE='#666440', cover=[.29,.10], seed=5) => { const m = K.camo([SAND], Object.assign({scale:.8, seed, color:new THREE.Color(1,1,1)}, o)), cv = m.map.image, n = cv.width, c2 = cv.getContext('2d'), im = c2.getImageData(0,0,n,n), C = [SAND,BROWN,OLIVE].map(h => K.lin(h).convertLinearToSRGB()); let s = seed*7919; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const field = () => { const w = []; for(let i=0;i<=4;i++) for(let j=-5;j<=5;j++){ const q = Math.hypot(i*1.35,j); if((i||j>0) && q>1.3 && q<4.4) w.push([i,j,(.4+r())*(q<3.3?1:.45),r()*6.283]); if(i>2&&Math.abs(j)>3) w.push([i*2,j*2,.16*r(),r()*6.283]); } const t = Float32Array.from({length:n}, (_,k) => Math.sin(k/n*Math.PI*2)), f = new Float32Array(n*n); w.forEach(([i,j,a,p]) => { const o = Math.round(p/6.283*n), e = n-1; for(let y=0,q=0;y<n;y++) for(let x=0;x<n;x++) f[q++] += a*t[(i*x+j*y+o)&e]; }); return f; };
    const mask = (f,k) => { const e = Float32Array.from(f).sort(), t = e[Math.floor(n*n*(1-k))], d = (e[Math.floor(n*n*.9)]-e[Math.floor(n*n*.1)])*.012; return f.map(v => Math.min(1,Math.max(0,(v-t)/d+.5))); }, A = mask(field(),cover[0]), B = mask(field(),cover[1]*1.35);
    const px = im.data, [c0,c1,c3] = C.map(c => [c.r*255,c.g*255,c.b*255]); for(let i=0;i<n*n;i++){ const v = .95+r()*.05, a = A[i], b = B[i]*(1-a); for(let j=0;j<3;j++) px[i*4+j] = v*(c0[j]*(1-a-b)+c1[j]*a+c3[j]*b); } c2.putImageData(im,0,0); return m; };
  const G = CAMO(), GS = CAMO({flatShading:false});                                             // flat plates / rounded shapes
  const P = paint(0xa88d5f), PS = paint(0xa88d5f, {flatShading:false}), P2 = paint(0x77604a), W = paint(0x8f7850);   // plain sand fittings, brown fittings, wheels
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
  // flat fuel cell with pressed ribs, filler cap and tie-down straps
  function cell(x,y,z,l,h,w,out,mat,par){
    add(bx(l,h,w,.035),mat,x,y+h/2,z,par);
    fuse([-.3,0,.3].map(k=>at(bx(.03,.012,w*.8),x+k*l,y+h+.002,z)),mat,par);
    fuse([-.42,.42].flatMap(k=>[at(bx(.03,.006,w+.012),x+k*l,y+h+.006,z),at(bx(.03,h,.006),x+k*l,y+h/2,z+out*(w/2+.004))]),STEEL,par);
    put(cy(.042,.046,.03,14),STEEL,x+l*.17,y+h+.012,z+out*w*.12,par);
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
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }
  function light(x,y,z,sd,mat,par,cover){ // headlamp in a wire guard
    put(lathe([[0,-.08],[.05,-.075],[.078,-.03],[.082,.03],[.076,.034]],18),mat,x,y,z,par,0,0,-HP); put(cy(.074,.074,.012,18),cover?DARK:LAMP,x+.028,y,z,par,0,0,HP);
    add(bx(.05,.1,.04),STEEL,x-.02,y-.1,z,par);
    const pts=[]; [-.1,.1].forEach(k=>pts.push(rodAt(V(x+.05,y-.14,z+k),V(x+.09,y+.07,z+k),.008,6),rodAt(V(x+.09,y+.07,z+k),V(x-.06,y+.11,z+k),.008,6),rodAt(V(x-.06,y+.11,z+k),V(x-.09,y-.13,z+k),.008,6)));
    pts.push(rodAt(V(x+.09,y+.07,z-.1),V(x+.09,y+.07,z+.1),.008,6),rodAt(V(x+.075,y-.03,z-.1),V(x+.075,y-.03,z+.1),.008,6),rodAt(V(x-.06,y+.11,z-.1),V(x-.06,y+.11,z+.1),.008,6));
    fuse(pts,STEEL,par);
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // leaning armour slab between two four-point outlines; faces are turned outward from the true centre
  function slab(bot,top,y0,y1,mat,par){ const n=bot.length, B=bot.map(([x,z])=>V(x,y0,z)), T0=top.map(([x,z])=>V(x,y1,z)), c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // gun tube along +x from a to b, radii ra -> rb
  const tubeIn=(par,y=0,z=0)=>(a,b,ra,rb,m,s=20,yy=y,zz=z)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,yy,zz,par,0,0,-HP);
  // lay the pattern over the finished model so patches run on from plate to plate
  function drape(ox=0,oz=0){
    K.root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    K.root.traverse(o => {
      if(!o.isMesh || (o.material !== G && o.material !== GS)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), q = g.attributes.position, uv = new Float32Array(q.count*2);
      for(let i=0;i<q.count;i+=3){
        const t = [a,b,c].map((v,k) => v.fromBufferAttribute(q,i+k).applyMatrix4(o.matrixWorld));
        n.copy(b).sub(a).cross(p.copy(c).sub(a)).normalize();
        const up = Math.abs(n.y) > .55, side = Math.abs(n.z) >= Math.abs(n.x);
        t.forEach((v,k) => { const h = 1.55-v.y; uv[(i+k)*2] = ox + (up||side ? v.x : v.x+Math.sign(n.x)*h); uv[(i+k)*2+1] = oz + (up||!side ? v.z : v.z+Math.sign(n.z)*h); });
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); o.geometry = g;
    });
  }
  // reactive armour brick: lidded box with two cover bolts and a lifting strap, standing on y = 0 of its parent
  function brick(x,y,z,l,h,w,mat,par){ add(bx(l,h,w,.012),mat,x,y+h/2,z,par); add(bx(l*.8,.008,w*.76),mat,x,y+h+.002,z,par); bolts([[x-l*.32,y+h+.009,z-w*.28],[x+l*.32,y+h+.009,z+w*.28]],'y',STEEL,par,.012); }
  // DShKM 12.7 mm machine gun: slab receiver, round feed cover, finned barrel, gas tube, bell muzzle brake, ammunition box. origin at the trunnion, muzzle +x
  function mg127(par,mat,s=1){
    add(bx(.62,.12,.09,.01),STEEL,-.02,0,0,par); put(cy(.075,.075,.11,16),STEEL,.10,.055,0,par,HP); add(bx(.16,.03,.10),STEEL,-.10,.07,0,par); put(cy(.036,.036,.16,14),STEEL,.36,.01,0,par,0,0,HP);
    put(cy(.019,.024,.90,12),STEEL,.88,.01,0,par,0,0,-HP); fuse(row(.44,.86,13,x=>at(cy(.031,.031,.012,12),x,.01,0,0,0,HP)),STEEL,par); put(cy(.012,.012,.62,8),STEEL,.70,-.036,0,par,0,0,HP); add(bx(.05,.075,.04),STEEL,1.02,-.012,0,par);
    put(cy(.042,.026,.13,14),DARK,1.38,.01,0,par,0,0,-HP); fuse([0,1].map(i=>at(bx(.012,.05,.088),1.35+i*.035,.01,0)),DARK,par); add(bx(.012,.07,.012),STEEL,1.24,.05,0,par);
    add(bx(.36,.24,.15,.012),mat,-.02,-.05,s*.19,par); add(bx(.37,.014,.16),mat,-.02,.075,s*.19,par); fuse([-.12,.08].map(x=>at(bx(.02,.20,.006),x,-.05,s*.268)),STEEL,par); add(bx(.13,.035,.12),STEEL,.08,.05,s*.09,par);
    fuse([at(cy(.013,.013,.16,8),-.36,.03,.0,HP),at(bx(.08,.05,.03),-.33,0,0)],STEEL,par);
  }
  // hull number in Persian digits, thin painted strokes. c = middle, u = reading direction, v = up the letters, h = height
  function number(str,h,c,u,v,mat,par){
    const D={'۱':[.42,[[.08,1],[.22,.66],[.24,0]]],'۲':[.72,[[.06,1],[.22,.62],[.24,0]],[[.17,.72],[.34,.66],[.54,.74],[.60,1]]],'۳':[.86,[[.06,1],[.22,.62],[.24,0]],[[.17,.70],[.30,.66],[.40,.74],[.43,.95]],[[.43,.80],[.52,.67],[.66,.72],[.74,1]]],'۷':[.80,[[.04,1],[.36,0],[.68,1]]],'۸':[.80,[[.04,0],[.36,1],[.68,0]]]};
    const L=[...str].reduce((a,k)=>a+D[k][0],0)-.12, U=V(...u).normalize(), W=V(...v).normalize(), N=U.clone().cross(W).normalize(); W.copy(N).cross(U); const B=new THREE.Matrix4().makeBasis(U,W,N).setPosition(...c), out=[]; let x0=-L/2;
    [...str].forEach(k=>{ const [w,...S]=D[k]; S.forEach(q=>q.forEach(([x,y],i)=>{ const a=[(x0+x)*h,(y-.5)*h]; out.push(at(cy(+(.065*h).toFixed(4),+(.065*h).toFixed(4),.006,8),a[0],a[1],.006,HP)); if(i){ const [px,py]=q[i-1], b=[(x0+px)*h,(py-.5)*h], l=Math.hypot(a[0]-b[0],a[1]-b[1]); out.push(at(bx(+l.toFixed(4),+(.13*h).toFixed(4),.006),(a[0]+b[0])/2,(a[1]+b[1])/2,.006,0,0,Math.atan2(a[1]-b[1],a[0]-b[0]))); } })); x0+=w; });
    out.forEach(e=>e.m.premultiply(B)); return fuse(out,mat,par);
  }
  const RED=M(0x6a2f22,{roughness:.8}), BURN=M(0x3a322b,{roughness:.6,metalness:.4}), HOSE=M(0x23211e,{roughness:.88});
  // =====================================================================
  // HULL (T-55): narrow welded tub between the tracks, steep glacis, flat fenders, five wheels with a gap behind the first
  // =====================================================================
  const YD=1.36, YF=1.06, XR=-3.02, GX=2.02, NX=3.02, NY=.80, SL=(YD-NY)/(NX-GX), GA=Math.atan(SL), glY=x=>x<GX?YD:YD-(x-GX)*SL;
  extrude([[XR,.62],[XR+.22,.44],[2.62,.44],[NX,NY-.02],[NX,NY],[GX,YD],[XR+.10,YD]],2.06,G,0,undefined,.014);
  extrude([[-1.0,YF-.10],[1.72,YF-.10],[1.62,YD],[-.9,YD]],2.46,G,0,undefined,.02);                                            // bulge under the turret ring
  fuse([at(bx(.014,.014,2.02),GX,YD+.002,0),at(bx(.02,.02,2.04),NX,NY-.01,0),at(bx(2.4,.014,.014),.4,YD,1.215),at(bx(2.4,.014,.014),.4,YD,-1.215)],P);
  const GLc=group(GX,YD,0); GLc.rotation.z=-GA;
  runningGear({tz:1.32,tw:.56,pitch:.137,wr:.405,wx:[1.98,.80,-.10,-1.00,-1.90],id:[2.70,.68,.25],sp:[-2.66,.66,.29],rr:[1.0,-.1,-1.2],ry:.905,rin:.08,sag:.012,wm:W,bolts:12,ribs:5});
  // nose: wear plate, towing hooks
  { const g=group(2.82,.60,0); g.rotation.z=Math.atan2(.34,.40)-HP; put(bx(.026,.42,1.7,.008),P,.012,0,0,g); fuse([-.66,-.22,.22,.66].map(z=>at(bx(.03,.36,.04),.030,0,z)),P,g); }
  [-.72,.72].forEach(z=>hook(3.03,.72,z,1,P));
  // glacis: three rows of reactive bricks, splash strip
  [[.16,.29],[.48,.29],[.80,.27]].forEach(([a,l])=>[-.84,-.505,-.17,.17,.505,.84].forEach(z=>brick(a+l/2,.012,z,l,.06,.32,G,GLc))); put(bx(.026,.07,2.0),P,.10,.03,0,GLc,0,0,-.3);
  // driver front left: hatch and two periscopes
  hatch(1.72,YD-.005,-.62,.25,G,undefined,PI*.75); [-.25,.25].forEach(a=>scope(1.72+Math.cos(a)*.36,YD-.01,-.62+Math.sin(a)*.36,a,P,undefined,.17));
  // fenders: tread plate, valance, front guards rolled over the idler, rubber flaps
  SIDES.forEach(sd=>{ const z=sd*1.335, L=2.52-XR;
    add(bx(L+.10,.022,.62),G,(2.52+XR)/2-.05,YF+.012,z); add(bx(L+.50,.085,.016),P,(2.92+XR)/2-.03,YF-.020,sd*1.640); fuse(row(-2.8,2.3,8,x=>at(bx(.018,.10,.50),x,YF-.05,sd*1.32)),P);
    { const q=[[2.50,YF+.022],[2.80,YF+.020],[3.00,YF-.045],[3.13,YF-.165],[3.18,.78]], w=.020; extrude([...q,...q.slice().reverse().map(([x,y],i)=>[x-w*(i<3?1:0),y-w*(i<3?.4:1)])],.60,G,z,undefined,0); put(bx(.016,.20,.56,.003),RUB,3.188,.69,z,undefined,0,0,-.06); bolts(row(-.24,.24,5,k=>[3.190,.80,z+k]),'x',STEEL); }
    put(bx(.016,.36,.56,.003),RUB,XR-.115,.88,z); bolts(row(-.24,.24,5,k=>[XR-.127,1.0,z+k]),'x',STEEL); add(bx(.03,.05,.60),P,XR-.10,YF-.01,z);
    light(2.70,YF+.20,sd*1.28,sd,P,undefined,sd<0); add(bx(.08,.07,.11,.01),P,2.62,YF+.05,sd*1.53); add(bx(.012,.035,.08),TAIL,2.664,YF+.055,sd*1.53);
    // skirts: five sprung plates with a rubber hem
    const zs=sd*1.665; [[2.16,1.02],[1.12,1.02],[.08,1.02],[-.96,1.02],[-2.14,1.30]].forEach(([x,l],i)=>{ const h=l/2-.008, y0=.68, y1=YF+.03;
      extrude(i===0?[[x-h,y0],[x+h-.24,y0],[x+h+.08,.88],[x+h+.08,y1-.06],[x+h-.03,y1],[x-h,y1]]:i===4?[[x-h+.26,y0],[x+h,y0],[x+h,y1],[x-h,y1],[x-h,.90]]:[[x-h,y0],[x+h,y0],[x+h,y1],[x-h,y1]],.040,G,zs,undefined,.008);
      if(i<4) add(bx(l-(i?.03:.36),.13,.014),RUB,x-(i?0:.15),y0-.055,zs-sd*.006); bolts([-.36,-.12,.12,.36].map(k=>[x+k*l,y1-.10,zs+sd*.025]).concat([-.30,.30].map(k=>[x+k*(l-.2),y0+.07,zs+sd*.025])),'z',STEEL,undefined,.014); fuse([-.22,.22].map(k=>at(bx(.05,.30,.014),x+k*l,.86,zs+sd*.024)),P); grab([x-.09,.93,zs+sd*.02],[x+.09,.93,zs+sd*.02],[0,0,sd*.035],STEEL); fuse([-.25,.25].map(k=>at(bx(.08,.05,.10),x+k*l,y1+.005,zs-sd*.02)),STEEL); });
    add(bx(5.2,.036,.012),TEAM,-.15,YF+.055,sd*1.688);
    [1.55,-2.86].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,YD+.030,sd*.92,undefined,0,HP)); });
  // fender load: fuel cells on the right, lockers and the silencer on the left
  [[1.72,.88],[.80,.88],[-.12,.88],[-1.04,.88]].forEach(([x,l])=>cell(x,YF+.022,1.36,l,.23,.42,1,G)); bin(-1.98,YF+.022,1.36,.90,.25,.42,1,P);
  [[1.72,.88],[.80,.88],[-.12,.88],[-1.04,.88]].forEach(([x,l],i)=>bin(x,YF+.022,-1.36,l,.25,.42,-1,i===1?P:G));
  add(bx(.74,.25,.42,.02),G,-1.98,YF+.15,-1.36); add(bx(.62,.17,.02),SOOT,-1.98,YF+.15,-1.575); for(let i=0;i<8;i++) put(bx(.02,.17,.035),SOOT,-2.25+i*.077,YF+.15,-1.585,undefined,0,.5); for(let i=0;i<7;i++) add(bx(.02,.02,.36),SOOT,-2.25+i*.09,YF+.28,-1.36);
  tools(-2.62,YF+.025,1.36,0);
  towCable([[1.55,YD+.02,-1.0],[1.35,YD-.05,-1.25],[.6,YD-.06,-1.262],[-.4,YD-.06,-1.262],[-1.0,YD-.02,-1.16],[-1.5,YD+.02,-.98],[-2.7,YD+.02,-.96]]);
  // engine deck: access plates, two louvred grilles, fillers
  panel(-1.18,YD,-.48,.50,.86,G); panel(-1.18,YD,.48,.50,.86,G); grille(-1.78,YD,0,.46,1.82,10,G); panel(-2.16,YD,0,.20,1.82,G); grille(-2.58,YD,0,.52,1.82,11,G);
  [[-1.18,-.48],[-1.18,.48]].forEach(([x,z])=>[-.2,.2].forEach(k=>grab([x-.06,YD+.02,z+k],[x+.06,YD+.02,z+k],[0,.035,0],STEEL))); [[-1.02,0],[-2.16,.6]].forEach(([x,z])=>put(cy(.07,.075,.03,18),P,x,YD+.03,z));
  // tail plate: lamps, hooks, hitch
  bolts(row(-.9,.9,9,z=>[XR-.004,1.20,z]),'x',STEEL); [-.62,0,.62].forEach(z=>add(bx(.05,.50,.04),P,XR-.012,.95,z)); [-.80,.80].forEach(z=>hook(XR,.66,z,-1,P)); add(bx(.12,.2,.3,.015),P,XR-.04,.66,0); put(tor(.075,.026,8,18),STEEL,XR-.14,.64,0,undefined,HP);
  [-1.5,1.5].forEach(z=>{ add(bx(.05,.1,.12,.01),P,XR-.12,YF+.08,z); add(bx(.012,.06,.08),TAIL,XR-.150,YF+.08,z); });

  // ---------- two armoured fuel drums on brackets across the tail, half wrapped in bolted plate ----------
  const FX=-3.16, FY=YD+.36, tankG=(r,l)=>lathe([[0,-l/2-.055],[r*.55,-l/2-.045],[r*.86,-l/2-.018],[r,-l/2+.03],[r,l/2-.03],[r*.86,l/2+.018],[r*.55,l/2+.045],[0,l/2+.055]],24);
  SIDES.forEach(s=>{ const r=.33, L=1.24, z0=s*.72;
    put(tankG(r,L),GS,FX,FY,z0,undefined,HP); fuse([-.46,0,.46].map(z=>at(tor(r+.008,.012,6,26),FX,FY,z0+z)),STEEL);
    fuse([-.44,.44].flatMap(z=>[at(bx(.42,.07,.05),FX,FY-r-.02,z0+z),at(bx(.09,.22,.05),FX-.21,FY-r+.08,z0+z,0,0,.45),at(bx(.09,.22,.05),FX+.21,FY-r+.08,z0+z,0,0,-.45)]),P); [-.44,.44].forEach(z=>{ beam([FX-.18,FY-r-.03,z0+z],[XR,1.02,z0+z],.07,.05,P); add(bx(.05,.30,.12,.006),P,XR-.02,1.10,z0+z); });
    { const q=[]; for(let k=0;k<=5;k++){ const a=.05+(PI-.1)*k/5; q.push([Math.cos(a)*(r+.085),Math.sin(a)*(r+.085)]); } const m=extrude([...q,...q.slice().reverse().map(([a,b])=>[a*.92,b*.92])],.84,G,0,undefined,0); m.position.set(FX,FY,z0); bolts([-.36,-.12,.12,.36].flatMap(z=>[.45,PI-.45].map(a=>[FX+Math.cos(a)*(r+.07),FY+Math.sin(a)*(r+.07),z0+z])),'y',STEEL,undefined,.014); }
    [-.18,.18].forEach(z=>{ put(cy(.065,.075,.05,16),P,FX,FY+r+.09,z0+z); put(cy(.050,.050,.03,14),z>0?STEEL:RED,FX,FY+r+.125,z0+z); });
    { const e=z0+s*(L/2+.06); put(cy(.052,.062,.05,14),STEEL,FX,FY,e,undefined,HP); put(tor(.060,.010,6,14),RED,FX,FY,e+s*.03); fuse([at(bx(.11,.010,.010),FX,FY,e+s*.03),at(bx(.010,.11,.010),FX,FY,e+s*.03)],RED); }
    cable([[FX+.14,FY-.26,s*1.00],[-2.86,YD+.06,s*1.0],[-2.5,YD+.045,s*1.0],[-1.6,YD+.045,s*1.0],[-1.0,YD+.04,s*1.0],[-.80,YD-.04,s*.98]],.036,HOSE,undefined,36); [-2.5,-1.9,-1.3].forEach(x=>add(bx(.05,.09,.10),STEEL,x,YD+.03,s*1.0)); });
  put(cy(.030,.030,.24,12),HOSE,FX,FY,0,undefined,HP); put(cy(.050,.050,.05,14),STEEL,FX,FY,0,undefined,HP);

  // =====================================================================
  // TURRET: cast dome, nearly round in plan, bricks fanned round the front
  // =====================================================================
  const TX=.42, T=group(TX,YD,0), RF=.80; T.userData.part='T';
  put(cy(1.06,1.08,.05,44),P,TX,YD+.012,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.045,YD+.042,Math.sin(i*PI/14)*1.045]),'y',STEEL,undefined,.012); put(cy(.95,.95,.10,42),GAP,0,.04,0,T);
  // dome profile: [height, share of the widest outline]
  const RY=[[.06,.93],[.14,.985],[.24,1],[.36,.965],[.48,.885],[.59,.77],[.68,.63],[.74,.49],[.78,.36]], NA=48;
  const outl=(a,k)=>{ const c=Math.cos(a), s=Math.sin(a), f=c>0?1.30:1.26, w=1.17, e=2.15, r=Math.pow(Math.pow(Math.abs(c)/f,e)+Math.pow(Math.abs(s)/w,e),-1/e); return [c*r*k-.10*(1-k),s*r*k]; };
  add((()=>{ const p=[],I=[]; RY.forEach(([y,k])=>{ for(let i=0;i<NA;i++){ const [x,z]=outl(i/NA*PI*2,k); p.push(x,y,z); } }); const t=p.length/3; p.push(-.10,RF,0);
    for(let j=0;j<RY.length-1;j++) for(let i=0;i<NA;i++){ const a=j*NA+i,b=j*NA+(i+1)%NA,c=a+NA,d=b+NA; I.push(a,c,b,b,c,d); } const l=(RY.length-1)*NA; for(let i=0;i<NA;i++) I.push(l+i,t,l+(i+1)%NA);
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(p.length/3*2,2)); g.setIndex(I); g.computeVertexNormals(); return g; })(),GS,0,0,0,T);
  // reactive bricks standing on the casting in two tiers, each on a stud frame
  const tile=(a,y,k,lean,w,h)=>{ const [x,z]=outl(a,k), g=group(x,y,z,T); g.rotation.order='YXZ'; g.rotation.y=-Math.atan2(Math.sin(a)/1.17,Math.cos(a)/1.28); const q=group(.055,0,0,g); q.rotation.z=lean; add(bx(.09,h,w,.012),G,.03,0,0,q); add(bx(.05,h*.6,w*.6),STEEL,-.03,0,0,q); add(bx(.008,h*.74,w*.78),G,.078,0,0,q); bolts([[.082,h*.36,-w*.38],[.082,h*.36,w*.38],[.082,-h*.36,-w*.38],[.082,-h*.36,w*.38]],'x',STEEL,q,.011); };
  SIDES.forEach(s=>{ [.40,.66,.92,1.18,1.44,1.70].forEach(a=>tile(s*a,.25,1.0,.10,.285,.27)); [.52,.85,1.18,1.51].forEach(a=>tile(s*a,.515,.86,.72,.275,.25)); });
  // ---------- flame projector ----------
  const GN=group(1.06,.34,0,T); GN.userData.part='GN'; const tube=tubeIn(GN), J=1.86, e=J-1.42;      // J = end of the finned jacket
  slab([[-.16,-.36],[.22,-.30],[.22,.30],[-.16,.36]],[[-.16,-.38],[.32,-.32],[.32,.32],[-.16,.38]],-.22,.02,G,GN); slab([[-.16,-.38],[.32,-.32],[.32,.32],[-.16,.38]],[[-.16,-.33],[.14,-.27],[.14,.27],[-.16,.33]],.02,.25,G,GN); bolts([-.22,.22].flatMap(z=>[[.30,.055,z],[.16,.24,z]]),'y',STEEL,GN,.016);
  tube(.20,.46,.225,.200,PS,26); bolts(Array.from({length:12},(_,i)=>[.465,Math.cos(i*PI/6)*.180,Math.sin(i*PI/6)*.180]),'x',STEEL,GN,.014);
  tube(.45,J,.155,.155,GS,26); fuse(Array.from({length:18},(_,i)=>at(tor(.161,.012,6,24),.55+i*.072,0,0,0,HP)),P2,GN); tube(J-.02,J+.06,.182,.182,STEEL,26); tube(J+.05,J+.56,.118,.112,BURN,22);
  { const n=10; fuse(Array.from({length:n},(_,i)=>{ const a=i/n*PI*2; return at(bx(.46,.014,.058),J+.30,Math.cos(a)*.176,Math.sin(a)*.176,a); }).concat([.13,.30,.48].map(x=>at(tor(.176,.013,6,24),J+x,0,0,0,HP))),BURN,GN); }
  put(lathe([[.112,0],[.176,.02],[.186,.10],[.215,.24],[.228,.25],[.226,.262],[.205,.255],[.165,.11],[.10,.06],[.0,.05]],24),SOOT,J+.50,0,0,GN,0,0,-HP); tube(J+.52,J+.68,.055,.045,STEEL,14); put(tor(.216,.012,6,26),BURN,J+.752,0,0,GN,0,HP).name='muzzle';
  // igniter: gas bottle, line and burner tip low on the right of the lip; heat shield over the jacket
  tube(.72,1.36,.055,.055,P2,16,-.145,.200); [.80,1.28].forEach(x=>add(bx(.035,.08,.10),STEEL,x,-.115,.165,GN)); tube(1.36,1.44,.030,.024,RED,12,-.145,.200); tube(1.42,J+.68,.018,.018,STEEL,10,-.145,.200); put(cy(.034,.026,.14,12),SOOT,J+.67,-.137,.190,GN,0,0,-HP+.12); fuse([1.60,J+.10,J+.46].map(x=>at(bx(.03,.05,.05),x,-.125,.180)),STEEL,GN);
  put(bx(1.30,.014,.20),P,1.13,.192,0,GN); fuse([.60,1.13,1.66].map(x=>at(bx(.03,.04,.16),x,.174,0)),STEEL,GN);
  // laser rangefinder box carried over the mantlet, infrared lamp beside it
  { const g=group(.20,.36,0,GN); add(bx(.40,.17,.24,.014),G,0,0,0,g); add(bx(.012,.10,.15),GLASS,.205,0,0,g); add(bx(.44,.012,.27),P,.01,.09,0,g); fuse([-.1,.1].map(x=>at(bx(.03,.06,.20),x,-.10,0)),STEEL,g); }
  { const g=group(.26,.12,.52,GN); put(lathe([[0,-.15],[.10,-.14],[.155,-.02],[.16,.06],[.152,.065]],22),PS,0,0,0,g,0,0,-HP); put(cy(.150,.150,.012,22),DARK,.052,0,0,g,0,0,HP); rod([-.06,-.02,-.05],[-.14,-.06,-.22],.022,STEEL,g,10); rod([-.06,.05,-.05],[-.14,.02,-.22],.018,STEEL,g,8); }
  // fuel hoses from the hull glands up the flanks to the projector
  SIDES.forEach(s=>{ cable([[-.98,.34,s*.80],[-.70,.46,s*1.02],[-.15,.72,s*.88],[.35,.74,s*.70],[.76,.70,s*.50],[1.0,.60,s*.36],[1.04,.52,s*.30]],.038,HOSE,T,40); put(cy(.060,.060,.10,14),STEEL,-.98,.33,s*.80,T,.8*s); [[-.45,.63,.95],[.12,.755,.79],[.60,.735,.58]].forEach(([x,y,z])=>add(bx(.06,.10,.10),STEEL,x,y-.03,s*z,T));
    cable([[.02,.20,s*.30],[.24,.20,s*.34],[.44,.12,s*.32],[.70,.02,s*.235],[1.10,.0,s*.205],[1.60,.0,s*.20],[J-.04,0,s*.195]],.034,HOSE,GN,30); [.8,1.2,1.6].forEach(x=>put(tor(.038,.010,6,12),STEEL,x,.004,s*.212,GN,0,HP)); put(cy(.048,.048,.10,14),STEEL,J-.03,0,s*.185,GN,0,0,HP); });
  // ---------- commander's cupola on the left, loader's hatch with the 12.7 mm gun on the right ----------
  { const C=group(-.34,RF-.10,-.44,T); put(cy(.35,.40,.18,30),GS,0,.05,0,C); put(cy(.33,.33,.03,30),STEEL,0,.15,0,C); hatch(0,.15,0,.24,G,C,PI); for(let i=0;i<6;i++){ const a=-1.3+i*.52; scope(Math.cos(a)*.33,.10,Math.sin(a)*.33,a,P,C,.13); } add(bx(.16,.14,.18,.014),P,.36,.20,0,C); add(bx(.012,.08,.12),GLASS,.445,.21,0,C); }
  { const C=group(-.34,RF-.10,.46,T); put(cy(.34,.39,.16,30),GS,0,.04,0,C); put(cy(.37,.37,.025,30),STEEL,0,.13,0,C); hatch(0,.13,0,.24,G,C,PI); beam([.30,.16,0],[.42,.28,0],.06,.14,STEEL,C); rod([.42,.20,0],[.42,.42,0],.032,STEEL,C,12); SIDES.forEach(s=>add(bx(.13,.12,.016),STEEL,.42,.48,s*.062,C)); const MG=group(.40,.52,0,C); MG.rotation.z=.05; mg127(MG,P,1); }
  { const g=group(.42,RF-.16,-.46,T); add(bx(.24,.24,.24,.016),G,0,.12,0,g); add(bx(.012,.13,.16),GAP,.122,.15,0,g); add(bx(.012,.10,.12),GLASS,.128,.15,0,g); add(bx(.28,.014,.27),P,.02,.248,0,g); }
  put(lathe([[.13,0],[.13,.05],[.09,.08],[0,.09]],20),PS,.10,RF-.035,.02,T);
  // stowage basket round the back of the dome: rails, lockers, canvas; smoke tubes on the flanks
  { const R=(a,r=1.62)=>[Math.cos(a)*r+.02,Math.sin(a)*r*.86], A=row(PI*.70,PI*1.30,7,a=>a);
    [.16,.36,.56].forEach(y=>cable(A.map(a=>{ const [x,z]=R(a); return [x,y,z]; }),.014,STEEL,T,30)); A.forEach(a=>{ const [x,z]=R(a), [u,w]=R(a,1.22); rod([x,.15,z],[x,.57,z],.014,STEEL,T); rod([u,.18,w],[x,.16,z],.014,STEEL,T); });
    [-.62,0,.62].forEach((z,i)=>{ const g=group(-1.40+Math.abs(z)*.19,.17,z,T); g.rotation.y=z*.55; if(i===1) add(bx(.24,.30,.52,.02),P2,0,.16,0,g); else add(bx(.24,.34,.50,.015),G,0,.18,0,g); }); put(cy(.09,.09,1.0,14),CANV,-1.36,.56,0,T,HP); [-.32,0,.32].forEach(z=>put(tor(.093,.007,5,16),RUB,-1.36,.56,z,T)); }
  SIDES.forEach(s=>{ smoke(-.42,.50,s*1.10,s*1.15,3,2,P,T); [on(s*2.2)].forEach(q=>put(tor(.042,.014,6,14),STEEL,q[0],q[1],q[2],T,0,.5)); }); function on(a){ const [x,z]=outl(a,.63); return [x,.70,z]; }
  number('۸۳',.17,[-1.98,YF+.13,1.572],[1,0,0],[0,1,0],SOOT); number('۸۳',.17,[-.12,YF+.13,-1.572],[-1,0,0],[0,1,0],SOOT);
  cloth(.40,.46,TEAM,-.86,RF-.085,.0,T,0,.002).rotation.z=.20; whip(-1.02,RF-.26,-.62,1.9,T); whip(-1.02,RF-.26,.62,1.5,T);
  drape(3.6,4.1);
}});
