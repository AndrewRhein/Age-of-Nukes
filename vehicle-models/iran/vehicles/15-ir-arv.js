// Armoured recovery vehicle on the T-72 hull: slewing crane folded along the right side, main winch, dozer blade, tow bar, cargo platform.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-arv', nation:'Iran', name:'T-72 recovery vehicle', role:'Armoured recovery vehicle — crane, winch, dozer blade', build(K){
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
  // flat-bar cage: thin horizontal slats on posts between plan points
  function slat(p,q,y0,y1,n,posts,mat,par){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]), a=-Math.atan2(q[1]-p[1],q[0]-p[0]), cx=(p[0]+q[0])/2, cz=(p[1]+q[1])/2;
    for(let i=0;i<n;i++) put(bx(+L.toFixed(3),.028,.007),mat,cx,y0+(y1-y0)*i/(n-1),cz,par,0,a,0);
    for(let i=0;i<posts;i++){ const t=i/(posts-1); put(bx(.022,y1-y0+.03,.022),mat,p[0]+(q[0]-p[0])*t,(y0+y1)/2,p[1]+(q[1]-p[1])*t,par,0,a,0); }
  }
  function light(x,y,z,sd,mat,par,cover){ // headlamp in a wire guard
    put(lathe([[0,-.08],[.05,-.075],[.078,-.03],[.082,.03],[.076,.034]],18),mat,x,y,z,par,0,0,-HP); put(cy(.074,.074,.012,18),cover?DARK:LAMP,x+.028,y,z,par,0,0,HP);
    add(bx(.05,.1,.04),STEEL,x-.02,y-.1,z,par);
    const pts=[]; [-.1,.1].forEach(k=>pts.push(rodAt(V(x+.05,y-.14,z+k),V(x+.09,y+.07,z+k),.008,6),rodAt(V(x+.09,y+.07,z+k),V(x-.06,y+.11,z+k),.008,6),rodAt(V(x-.06,y+.11,z+k),V(x-.09,y-.13,z+k),.008,6)));
    pts.push(rodAt(V(x+.09,y+.07,z-.1),V(x+.09,y+.07,z+.1),.008,6),rodAt(V(x+.075,y-.03,z-.1),V(x+.075,y-.03,z+.1),.008,6),rodAt(V(x-.06,y+.11,z-.1),V(x-.06,y+.11,z+.1),.008,6));
    fuse(pts,STEEL,par);
  }
  function hook(x,y,z,f,mat){ add(bx(.12,.16,.12,.015),mat,x,y,z); put(tor(.055,.02,8,14,PI*1.5),STEEL,x+f*.08,y,z,undefined,0,f>0?0:PI,-.8); put(cy(.014,.014,.13,8),STEEL,x+f*.06,y+.06,z,undefined,HP); }
  function drum(x,y,z,mat){
    put(lathe([[0,-.43],[.255,-.43],[.262,-.44],[.283,-.44],[.283,-.16],[.292,-.15],[.292,-.13],[.283,-.12],[.283,.12],[.292,.13],[.292,.15],[.283,.16],[.283,.44],[.262,.44],[.255,.43],[0,.43]],28),mat,x,y,z,undefined,HP);
    put(cy(.028,.028,.02,10),STEEL,x+.05,y+.17,z+.435,undefined,HP);
    [-.27,.27].forEach(k=>{ put(tor(.292,.008,5,28),STEEL,x,y,z+k); beam([x+.02,y-.3,z+k],[-3.33,y-.32,z+k],.05,.03,STEEL); beam([x+.02,y-.3,z+k],[-3.33,y-.02,z+k],.03,.02,STEEL); add(bx(.03,.42,.05),STEEL,-3.35,y-.17,z+k); });
  }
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
  // T-72 hull: 6.7 m tub, 22 degree glacis, fenders. gl = glacis frame: +x down the slope, +y plate normal
  const DECK=1.40, GX=2.18, SL=.4, GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL, GLc = group(GX,DECK,0); GLc.rotation.z=-GA;
  function t72tub(){
    extrude([[-3.33,.66],[-3.2,.49],[2.72,.49],[3.34,.9],[3.34,.925],[2.2,1.375],[-3.33,1.375]],2.16,G,0,undefined,.012);
    extrude([[-3.34,1.06],[3.03,1.06],[GX,DECK],[-3.34,DECK]],2.62,G,0,undefined,.01);
    SIDES.forEach(sd => {
      extrude([[-3.42,1.1],[3.0,1.1],[3.0,1.114],[-3.42,1.114]],.5,G,sd*1.53,undefined,0);
      extrude([[2.98,1.1],[3.3,1.045],[3.43,.96],[3.44,.97],[3.3,1.06],[2.98,1.114]],.68,G,sd*1.44,undefined,0);
      [2.6,1.3,0,-1.3,-2.6].forEach(x=>add(bx(.02,.1,.4),P,x,1.05,sd*1.5));
      put(bx(.02,.32,.62),RUB,3.43,.82,sd*1.43,undefined,0,0,.12); put(bx(.02,.4,.6),RUB,-3.42,.9,sd*1.42);
      bolts(row(1.16,1.7,6,z=>[3.44,.95,sd*z]),'x',STEEL);
    });
    fuse([at(bx(.014,.012,2.6),GX,DECK+.002,0),at(bx(.014,.014,2.14),3.35,.915,0),at(bx(5.4,.012,.014),-.55,DECK,1.31),at(bx(5.4,.012,.014),-.55,DECK,-1.31)],P);
    runningGear({tz:1.395,tw:.58,pitch:.137,wr:.375,wx:[2.2,1.36,.5,-.36,-1.22,-2.07],id:[2.98,.62,.25],sp:[-2.92,.66,.29],rr:[1.55,.05,-1.5],ry:.915,rin:.08,sag:.028,wm:W,bolts:10,ribs:8});
  }
  // hull number in Persian digits, thin painted strokes. c = middle, u = reading direction, v = up the letters, h = height
  function number(str,h,c,u,v,mat,par){
    const D={'۱':[.42,[[.08,1],[.22,.66],[.24,0]]],'۲':[.72,[[.06,1],[.22,.62],[.24,0]],[[.17,.72],[.34,.66],[.54,.74],[.60,1]]],'۳':[.86,[[.06,1],[.22,.62],[.24,0]],[[.17,.70],[.30,.66],[.40,.74],[.43,.95]],[[.43,.80],[.52,.67],[.66,.72],[.74,1]]],'۷':[.80,[[.04,1],[.36,0],[.68,1]]],'۸':[.80,[[.04,0],[.36,1],[.68,0]]]};
    const L=[...str].reduce((a,k)=>a+D[k][0],0)-.12, U=V(...u).normalize(), W=V(...v).normalize(), N=U.clone().cross(W).normalize(); W.copy(N).cross(U); const B=new THREE.Matrix4().makeBasis(U,W,N).setPosition(...c), out=[]; let x0=-L/2;
    [...str].forEach(k=>{ const [w,...S]=D[k]; S.forEach(q=>q.forEach(([x,y],i)=>{ const a=[(x0+x)*h,(y-.5)*h]; out.push(at(cy(+(.065*h).toFixed(4),+(.065*h).toFixed(4),.006,8),a[0],a[1],.006,HP)); if(i){ const [px,py]=q[i-1], b=[(x0+px)*h,(py-.5)*h], l=Math.hypot(a[0]-b[0],a[1]-b[1]); out.push(at(bx(+l.toFixed(4),+(.13*h).toFixed(4),.006),(a[0]+b[0])/2,(a[1]+b[1])/2,.006,0,0,Math.atan2(a[1]-b[1],a[0]-b[0]))); } })); x0+=w; });
    out.forEach(e=>e.m.premultiply(B)); return fuse(out,mat,par);
  }
  // swap left and right of everything built so far: every mesh is laid down in hull space with z reversed (no turning parts here)
  function mirrorAll(){
    K.root.updateMatrixWorld(true); const list=[]; K.root.traverse(o=>{ if(o.isMesh) list.push(o); }); const v=V(0,0,0), nm=new THREE.Matrix3();
    list.forEach(o=>{ const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, q=g.attributes.normal, u=g.attributes.uv; nm.getNormalMatrix(o.matrixWorld);
      for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); p.setXYZ(i,v.x,v.y,-v.z); if(q){ v.fromBufferAttribute(q,i).applyMatrix3(nm).normalize(); q.setXYZ(i,v.x,v.y,-v.z); } }
      const swap=(a,n)=>{ if(a) for(let i=0;i<a.count;i+=3) for(let k=0;k<n;k++){ const t=a.array[(i+1)*n+k]; a.array[(i+1)*n+k]=a.array[(i+2)*n+k]; a.array[(i+2)*n+k]=t; } }; swap(p,3); swap(q,3); swap(u,2);
      const m=new THREE.Mesh(g,o.material); m.name=o.name; m.castShadow=m.receiveShadow=true; o.userData.gone=true; o.userData.copy=m; });
    [...K.root.children].forEach(c=>K.root.remove(c)); list.forEach(o=>K.root.add(o.userData.copy));
  }
  // =====================================================================
  // HULL (T-72 family), reactive skirts like the Karrar
  // =====================================================================
  const CHR=M(0x7d7a70,{roughness:.3,metalness:.55}), OLD=PS;
  t72tub();
  SIDES.forEach(sd=>{ const z=sd*1.735;
    for(let i=0;i<9;i++){ const x=2.62-i*.70, l=.685; add(bx(l,.46,.022,.006),i<5?P:G,x,.88,z); add(bx(l-.02,.15,.014),RUB,x,.60,z-sd*.004); put(cy(.014,.014,.2,8),STEEL,x,1.115,z+sd*.012,undefined,0,0,HP);
      if(i<5) [-.171,.171].forEach(k=>{ add(bx(.33,.40,.08,.014),G,x+k,.885,z+sd*.050); bolts([[x+k-.13,1.03,z+sd*.092],[x+k+.13,1.03,z+sd*.092],[x+k-.13,.74,z+sd*.092],[x+k+.13,.74,z+sd*.092]],'z',STEEL,undefined,.012); grab([x+k-.05,.92,z+sd*.09],[x+k+.05,.92,z+sd*.09],[0,0,sd*.022],STEEL); });
      else { fuse([-.22,.22].map(k=>at(bx(.03,.42,.012),x+k,.88,z+sd*.014)),P); bolts(row(x-.28,x+.28,5,v=>[v,.70,z+sd*.014]),'z',STEEL,undefined,.011); } }
    add(bx(6.24,.045,.012),TEAM,-.20,1.125,sd*1.750); });

  // =====================================================================
  // DOZER BLADE: 3.1 m wide, raised to its travel position in front of the nose
  // =====================================================================
  const B=group(3.6,.80,0); B.rotation.z=.10;
  { const p=[], n=8, R=.62, a0=-.62, a1=.66; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; p.push([.55-Math.cos(a)*R+.13, Math.sin(a)*R]); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; p.push([.55-Math.cos(a)*(R+.035)+.13, Math.sin(a)*(R+.012)]); }
    extrude(p,3.1,G,0,B,0);
    // cutting edge in bolted segments, top spill plate, end cheeks
    for(let i=0;i<5;i++){ const z=-1.24+i*.62; put(bx(.03,.17,.606,.005),STEEL,.215,-.385,z,B,0,0,.62); bolts([-.2,0,.2].map(k=>[.236,-.36,z+k]),'x',STEEL,B,.015); }
    put(bx(.03,.08,3.1,.006),P,.225,.405,0,B,0,0,-.75);
    SIDES.forEach(s=>extrude([[.08,-.37],[.24,-.4],[.3,-.25],[.16,0],[.26,.36],[.17,.4],[.02,.12],[.02,-.12]],.025,P,s*1.55,B,0));
    // back: stiffening box beams and ribs
    add(bx(.09,.12,2.9,.01),P,-.03,.18,0,B); add(bx(.09,.12,2.9,.01),P,-.03,-.17,0,B);
    [-1.4,-.95,-.32,.32,.95,1.4].forEach(z=>extrude([[-.06,-.24],[.09,-.36],[.09,.36],[-.06,.25]],.022,P,z,B,0));
    // front face: wear strips
    fuse([-1.05,-.35,.35,1.05].map(z=>at(bx(.012,.42,.05),.066,0,z)),P,B);
    // depth marks: thin stakes at both ends
    SIDES.forEach(s=>{ rod([.2,.38,s*1.46],[.2,.66,s*1.46],.009,STEEL,B,6); put(cy(.02,.02,.03,8),PALE,.2,.66,s*1.46,B); });
  }
  SIDES.forEach(sd=>{ // push arms, lift rams, brackets
    beam([3.56,.62,sd*.72],[2.72,.56,sd*.72],.15,.1,G); put(cy(.075,.075,.18,14),STEEL,2.8,.565,sd*.72,undefined,HP); put(cy(.05,.05,.17,12),STEEL,3.5,.62,sd*.72,undefined,HP);
    const a=[2.74,glY(2.74)+.13,sd*.72], b=[3.18,1.13,sd*.72], c=[3.55,1.01,sd*.72];
    rod(a,b,.062,G,undefined,14); rod(b,c,.034,CHR,undefined,12); put(cy(.069,.069,.05,14),STEEL,b[0]-.01,b[1]+.003,b[2],undefined,0,0,-HP-.28);
    SIDES.forEach(k=>add(bx(.17,.2,.025),G,2.72,glY(2.72)+.08,sd*.72+k*.075)); put(cy(.028,.028,.22,10),STEEL,2.74,glY(2.74)+.13,sd*.72,undefined,HP); put(cy(.028,.028,.2,10),STEEL,3.54,1.01,sd*.72,undefined,HP); add(bx(.08,.1,.2),G,3.56,.98,sd*.72);
    cable([[2.8,glY(2.8)+.2,sd*.69],[2.65,glY(2.6)+.16,sd*.6],[2.4,glY(2.4)+.03,sd*.6],[2.12,DECK+.02,sd*.62]],.012,RUB,undefined,16);
    light(2.55,glY(2.55)+.24,sd*1.08,sd,G,undefined,sd<0); add(bx(.1,.05,.12),P,2.53,glY(2.53)+.03,sd*1.08);
    hook(3.36,.80,sd*.42,1,G);
  });
  // glacis: weld-on tread strips, spare links, stowed snatch block
  add(bx(.03,.05,1.05),P,.98,.02,0,GLc);

  // =====================================================================
  // CREW SUPERSTRUCTURE: low welded box, offset to the right to clear the crane
  // =====================================================================
  const YT=2.06, F0=2.14, F1=1.50, R0=-.98, R1=-.93, ZL=-.70, ZR=1.31;
  frustum([[F0,ZL],[F0,ZR],[R0,ZR],[R0,ZL]],[[F1,ZL+.05],[F1,ZR-.12],[R1,ZR-.12],[R1,ZL+.05]],DECK-.02,YT,G);
  fuse([at(bx(F1-R1,.014,.016),(F1+R1)/2,YT,ZR-.12),at(bx(F1-R1,.014,.016),(F1+R1)/2,YT,ZL+.05),at(bx(.016,.014,ZR-ZL-.17),F1,YT,(ZL+ZR-.07)/2),at(bx(.016,.014,ZR-ZL-.17),R1,YT,(ZL+ZR-.07)/2),at(bx(F0-R0,.016,.018),(F0+R0)/2,DECK+.004,ZR),at(bx(F0-R0,.016,.018),(F0+R0)/2,DECK+.004,ZL),at(bx(.02,.018,ZR-ZL),F0,DECK+.004,(ZL+ZR)/2)],P);
  const FA=Math.atan2(YT-DECK,F0-F1), FP=group((F0+F1)/2,(DECK+YT)/2,(ZL+ZR)/2); FP.rotation.z=-FA;      // front plate frame: +x down, +y out
  const RT=group(0,YT,0);
  { // driver's armoured shutter and wide block, applique, winch opening with roller fairlead
    const dz=-.62; add(bx(.34,.03,.56,.008),P,-.04,.012,dz+.02,FP); add(bx(.12,.05,.46,.01),G,-.09,.045,dz+.02,FP); add(bx(.07,.012,.38),GLASS,-.09,.073,dz+.02,FP); bolts([[-.18,.03,dz-.2],[-.18,.03,dz+.24],[.1,.03,dz-.2],[.1,.03,dz+.24]],'y',STEEL,FP,.012);
    add(bx(.46,.05,.6,.01),P,-.06,.02,.62,FP); bolts([-.23,.11].flatMap(x=>[.36,.62,.88].map(z=>[x,.05,z])),'y',STEEL,FP,.013);
    [-.28,.28].forEach(k=>grab([-.02,.045,.62+k*.55-.05],[-.02,.045,.62+k*.55+.05],[0,.035,0],STEEL,FP));
    // main winch fairlead
    const w=group(2.2,DECK,.24); add(bx(.36,.24,.5,.015),G,-.02,.1,0,w); add(bx(.012,.15,.32),GAP,.164,.11,0,w); [-.15,.15].forEach(z=>put(cy(.032,.032,.2,14),STEEL,.18,.11,z,w)); [.035,.19].forEach(y=>put(cy(.026,.026,.3,14),STEEL,.19,y,0,w,HP)); SIDES.forEach(s=>add(bx(.09,.24,.02),P,.19,.11,s*.19,w)); bolts([-.2,.2].flatMap(z=>[[-.12,.226,z],[.1,.226,z]]),'y',STEEL,w,.012);
  }
  // main winch rope over the glacis to a heavy snatch block lashed on the nose plate
  cable([[2.38,1.5,.24],[2.52,1.43,.25],[2.7,glY(2.7)+.05,.2],[2.86,glY(2.86)+.04,.05]],.019,ROPE,undefined,20);
  { const s=group(.78,.05,-.02,GLc); [-.045,.045].forEach(y=>put(bx(.46,.018,.33,.004),P,.0,y+.02,0,s)); put(cy(.145,.145,.07,24),STEEL,-.03,.02,0,s); put(cy(.03,.03,.15,12),STEEL,-.03,.02,0,s); put(tor(.055,.02,8,16),STEEL,.2,.02,0,s,HP);  put(tor(.05,.018,8,16),STEEL,-.2,.02,0,s,HP); }
  [[.10,-.92],[.10,.92],[.40,-.92],[.40,.92],[.40,.58],[.10,.58]].forEach(([a,z])=>brick(a+.14,.012,z,.28,.055,.32,G,GLc));
  // ---------- roof: commander's cupola with the 12.7 mm gun, driver's and fitter's hatches ----------
  hatch(1.2,0,-.28,.25,G,RT,PI); [-.6,0,.6].forEach(a=>scope(1.2+Math.cos(a)*.36,0,-.28+Math.sin(a)*.36,a,P,RT,.15));
  { const C=group(.62,0,.70,RT);
    put(cy(.37,.42,.13,32),G,0,.06,0,C); put(cy(.395,.395,.02,32),STEEL,0,.085,0,C); hatch(-.02,.125,0,.25,G,C,PI);
    for(let i=0;i<6;i++){ const a=-1.25+i*.5; scope(Math.cos(a)*.33,.115,Math.sin(a)*.33,a,P,C,.12); }
    bolts(Array.from({length:18},(_,i)=>[Math.cos(i*PI/9)*.4,.0+.03,Math.sin(i*PI/9)*.4]),'y',STEEL,C,.011);
    // pintle arm and gun
    beam([.33,.12,0],[.44,.24,0],.05,.12,STEEL,C); rod([.44,.16,0],[.44,.36,0],.032,STEEL,C,12); add(bx(.16,.05,.13,.01),G,.44,.37,0,C); SIDES.forEach(s=>add(bx(.12,.1,.014),STEEL,.44,.42,s*.058,C));
    const MG=group(.42,.45,0,C); MG.rotation.z=.04; mg127(MG,P,1);
    put(lathe([[0,-.07],[.08,-.055],[.095,.04],[.088,.046]],18),G,.2,.2,-.42,C,0,0,-HP); put(cy(.084,.084,.01,18),LAMP,.24,.2,-.42,C,0,0,HP); add(bx(.05,.14,.05),STEEL,.18,.08,-.41,C); }
  { const x=-.36,z=.02; add(bx(.68,.035,.66,.01),P,x,.012,z,RT); add(bx(.6,.035,.58,.012),G,x,.04,z,RT); fuse([-.17,.17].map(k=>at(bx(.03,.014,.5),x+k,.062,z)),P,RT); fuse([-.18,.18].map(k=>at(cy(.02,.02,.13,10),x+k,.045,z-.32,0,0,HP)),STEEL,RT); grab([x-.08,.055,z+.2],[x+.08,.055,z+.2],[0,.035,0],STEEL,RT); }
  put(lathe([[.13,0],[.13,.05],[.1,.08],[0,.095]],22),G,.2,0,-.36,RT); [-.42,-.1].forEach(z=>put(cy(.05,.055,.03,16),STEEL,-.0+.12,.015,z-.02,RT));
  cloth(.4,.46,TEAM,-.36,.071,.02,RT,0,.003);
  [[1.45,1.08],[-.82,1.08],[-.82,-.54],[1.45,-.54]].forEach(([x,z])=>put(tor(.042,.013,6,14),STEEL,x,.03,z,RT,0,.5));
  whip(-.72,YT,.86,1.7);
  put(cy(.018,.024,.06,12),DARK,-.72,YT+.02,-.42); put(cy(.009,.009,.3,8),STEEL,-.72,YT+.18,-.42); put(cy(.026,.026,.06,12),DARK,-.72,YT+.34,-.42);
  // roof load: coiled wire rope and a tarpaulin roll strapped behind the cupola
  put(cy(.1,.1,1.05,16),CANV,-.72+.0,YT+.1,.2,undefined,HP); [-.2,.2,.6].forEach(z=>put(tor(.104,.008,5,18),RUB,-.72,YT+.1,z));
  // roof plating: joint strips with bolt rows, periscopes to the flanks, stowage bin and hand rails
  fuse([at(bx(.05,.008,1.72),.07,.004,.28),at(bx(1.45,.008,.05),.8,.004,.22)],P,RT); bolts(row(-.5,1.1,14,z=>[.055,.012,z]).concat(row(.2,1.45,9,x=>[x,.012,.205])),'y',STEEL,RT,.01);
  bolts(row(-.85,1.5,18,x=>[x,.008,1.15]).concat(row(-.85,1.5,18,x=>[x,.008,-.61])),'y',STEEL,RT,.01);
  scope(-.1,0,1.02,HP,P,RT,.15); scope(-.5,0,1.02,HP,P,RT,.15); scope(.75,0,-.5,-HP,P,RT,.15);
  bin(.42,YT,-.02+.0,.42,.16,.3,1,G); [[1.38,.9],[1.38,.35]].forEach(([x,z])=>grab([x,.0,z-.09],[x,.0,z+.09],[0,.045,0],STEEL,RT));
  // ---------- superstructure walls ----------
  const SA=Math.atan(.12/(YT-DECK)), wall=(x,y)=>{ const g=group(x,y,ZR-(y-DECK)*(.12/(YT-DECK))); g.rotation.x=-SA; return g; };      // right wall frame: +z outward
  { const q=wall(.55,1.76);
    [-.78,-.40,-.02,.36].forEach(x=>{ const w=group(x,0,0,q); w.rotation.x=HP; brick(0,.012,0,.35,.09,.44,G,w); }); bolts(row(-1.35,.8,13,x=>[x,.26,.004]),'z',STEEL,q,.011);
    const r=wall(-.62,1.72); put(cy(.075,.085,.03,20),P,0,.02,.012,r,HP); put(cy(.036,.036,.05,14),STEEL,0,.02,.03,r,HP); add(bx(.18,.07,.05,.01),P,0,.155,.012,r); add(bx(.13,.032,.01),GLASS,0,.155,.04,r); }
  // left wall: hydraulic valve chest and hose run beside the crane
  { const z=ZL-.02; add(bx(.62,.34,.16,.015),G,.05,1.62,z-.06); fuse([-.2,0,.2].map(k=>at(cy(.012,.012,.12,8),.05+k,1.84,z-.06)),STEEL); fuse([-.2,0,.2].map(k=>at(cy(.022,.022,.03,10),.05+k,1.9,z-.06)),DARK); fuse([-.2,.2].map(k=>at(bx(.03,.06,.014),.05+k,1.72,z-.146)),STEEL);
    [0,1,2].forEach(i=>cable([[.38,1.5+i*.05,z-.06],[.6,1.48+i*.05,z-.1],[.85,1.5+i*.05,z-.22],[1.0,1.52+i*.05,z-.32]],.014,RUB,undefined,14)); }
  // rear wall of the box: door plate and bolts
  add(bx(.02,.36,.7,.005),P,R1-.03,1.72,.32); bolts(row(0,.64,6,z=>[R1-.045,1.87,z]).concat(row(0,.64,6,z=>[R1-.045,1.57,z])),'x',STEEL,undefined,.011);

  // =====================================================================
  // CRANE: slewing column at the left front, box jib folded back along the left side
  // =====================================================================
  const CX=1.42, CZ=-1.17, PY=2.10;
  add(bx(1.0,.34,.82,.02),G,CX,1.25,CZ-.09);                                                   // foundation box across fender and deck edge
  fuse([-.36,0,.36].map(x=>at(bx(.03,.26,.02),CX+x,1.25,CZ-.505)),P);
  put(cy(.40,.42,.07,36),P,CX,1.45,CZ); put(cy(.385,.385,.05,36),STEEL,CX,1.505,CZ); bolts(Array.from({length:20},(_,i)=>[CX+Math.cos(i*PI/10)*.375,1.535,CZ+Math.sin(i*PI/10)*.375]),'y',STEEL,undefined,.014);
  put(lathe([[.35,0],[.35,.06],[.31,.1],[.28,.32],[.3,.36],[0,.36]],30),GS,CX,1.525,CZ);
  SIDES.forEach(s=>{ extrude([[-.3,1.8],[.24,1.8],[.26,1.92],[.14,2.2],[.05,2.235],[-.06,2.235],[-.16,2.16],[-.34,1.92]].map(([x,y])=>[x+CX,y]),.045,G,CZ+s*.24,undefined,.006); put(cy(.085,.085,.03,18),STEEL,CX,PY,CZ+s*.275,undefined,HP); bolts(Array.from({length:6},(_,i)=>[CX+Math.cos(i*PI/3)*.06,PY+Math.sin(i*PI/3)*.06,CZ+s*.293]),'z',DARK,undefined,.01); });
  add(bx(.5,.05,.46,.01),P,CX-.03,1.86,CZ);
  put(cy(.11,.11,.24,18),STEEL,CX+.4,1.66,CZ+.02); put(cy(.075,.075,.14,14),DARK,CX+.4,1.84,CZ+.02); add(bx(.2,.08,.2,.01),P,CX+.36,1.54,CZ+.02);     // slew motor
  const J=group(CX,PY,CZ), JB=group(0,0,0,J); J.rotation.y=PI; JB.rotation.z=-.055;            // jib frame: +x runs aft along the jib
  extrude([[-.2,-.13],[-.06,-.2],[.95,-.215],[2.7,-.145],[2.7,.13],[.35,.19],[-.12,.16],[-.2,.08]],.40,G,0,JB,.012);
  SIDES.forEach(s=>{ // flank doublers, weld seams, hose run
    extrude([[-.12,-.12],[.1,-.165],[.92,-.175],[1.25,-.05],[1.1,.06],[.3,.13],[-.08,.11]],.012,P,s*.206,JB,0);
    fuse([1.55,1.95,2.35].map(x=>at(bx(.03,+(.30-(x-1.55)*.05).toFixed(3),.014),x,-.012,s*.204)),P,JB);
    bolts(row(.15,.85,6,x=>[x,-.12,s*.216]),'z',STEEL,JB,.012); });
  cable([[.1,.02,-.225],[.6,.09,-.225],[1.6,.06,-.215],[2.6,.05,-.215]],.013,RUB,JB,24); cable([[.1,-.03,-.225],[.6,.05,-.225],[1.6,.02,-.215],[2.6,.01,-.215]],.013,RUB,JB,24); fuse([.8,1.4,2.0,2.5].map(x=>at(bx(.04,.09,.03),x,.045,-.212)),STEEL,JB);
  add(bx(.09,.34,.46,.012),P,2.68,-.008,0,JB); bolts([-.12,.12].flatMap(y=>[-.19,.19].map(z=>[2.73,y-.008,z])),'x',STEEL,JB,.013);                                     // jib collar
  add(bx(1.3,.225,.28,.012),GS,3.32,-.008,0,JB); add(bx(1.2,.012,.05),STEEL,3.32,.104,0,JB);                                                        // telescoping section
  // jib head: cheeks, two sheaves, hook block drawn up and lashed
  SIDES.forEach(s=>extrude([[3.82,-.13],[4.2,-.25],[4.36,-.2],[4.4,-.04],[4.28,.13],[3.82,.12]],.025,G,s*.152,JB,0)); [-.055,.055].forEach(z=>{ put(cy(.125,.125,.035,24),STEEL,4.22,-.06,z,JB,HP); put(tor(.118,.014,6,24),DARK,4.22,-.06,z,JB); }); put(cy(.03,.03,.35,12),STEEL,4.22,-.06,0,JB,HP); put(cy(.09,.09,.18,18),STEEL,3.95,.09,0,JB,HP);
  [-.05,.05].forEach(z=>rod([4.33,-.1,z],[4.16,-.3,z],.011,ROPE,JB,6));
  { const h=group(4.12,-.34,0,JB); SIDES.forEach(s=>add(bx(.24,.15,.02,.004),P,0,0,s*.075,h)); put(cy(.08,.08,.11,20),STEEL,0,.01,0,h,HP); put(cy(.024,.024,.2,10),STEEL,0,.01,0,h,HP); rod([0,-.06,0],[0,-.14,0],.028,STEEL,h,10); put(tor(.062,.022,8,18,PI*1.5),STEEL,0,-.19,0,h,0,0,-PI*.9); }
  // jib ram, winch drum on the heel, rope to the head
  SIDES.forEach(s=>{ rod([.28,-.31,s*.09],[.95,-.29,s*.09],.05,GS,JB,14); rod([.95,-.29,s*.09],[1.28,-.235,s*.09],.027,CHR,JB,12); }); rod([.12,-.31,0],[.32,-.31,0],.06,STEEL,JB,12); add(bx(.12,.09,.26,.01),P,1.3,-.2,0,JB); add(bx(.1,.12,.3,.01),P,.22,-.29,0,JB);
  { const d=group(.42,.28,0,JB); put(cy(.09,.09,.22,20),ROPE,0,0,0,d,HP); fuse([-.09,-.055,-.02,.015,.05,.085].map(z=>at(tor(.092,.008,5,20),0,0,z)),ROPE,d); SIDES.forEach(s=>{ put(cy(.135,.135,.018,24),STEEL,0,0,s*.12,d,HP); extrude([[-.13,-.12],[.13,-.12],[.05,.03],[-.05,.03]],.016,G,s*.14,d,0); }); put(cy(.06,.06,.1,14),DARK,0,0,.19,d,HP); rod([.02,.085,0],[3.5,-.1,0],.009,ROPE,d,6); }
  fuse([1.35,2.68].map(x=>at(bx(.03,.1,.12),x,.2-(x-.35)*.026,0)),P,JB);
  add(bx(1.6,.012,.05),GAP,1.9,.156-.012,.11,JB).rotation.z=-.026;
  // travel cradle on the left fender with its strap
  { const x=-2.02; add(bx(.1,.42,.09,.01),G,x,1.53,CZ-.17); add(bx(.1,.34,.09,.01),G,x,1.56,CZ+.17); add(bx(.12,.05,.5,.01),P,x,1.735,CZ); add(bx(.12,.03,.36),RUB,x,1.768,CZ); add(bx(.06,.32,.012),CANV,x,1.90,CZ-.208); add(bx(.06,.32,.012),CANV,x,1.90,CZ+.208); add(bx(.06,.012,.42),CANV,x,2.052,CZ); beam([x+.4,DECK,CZ+.17],[x+.03,1.7,CZ+.17],.04,.04,G); }

  // =====================================================================
  // FENDERS: welding set and bins on the left under the jib, fuel cells on the right
  // =====================================================================
  [[2.44,.78],[.42,.9],[-.55,.94],[-1.38,.62],[-2.86,.78]].forEach(([x,l],i)=>bin(x,1.114,-1.5,l,i===3||i===4?.2:.27,.38,-1,i===2?P:G));
  [[2.36,.86],[1.42,.94],[.44,.94],[-.54,.94]].forEach(([x,l])=>cell(x,1.114,1.51,l,.235,.37,1,G));
  bin(-1.5,1.114,1.51,.9,.27,.38,1,G); bin(-2.45,1.114,1.51,.9,.27,.38,1,P); bin(-3.13,1.114,1.51,.4,.2,.37,1,G);
  // welding panel: louvred box with cable reel
  { const x=.42,z=-1.5; add(bx(.7,.22,.3,.015),G,x,1.5,z+.04); for(let i=0;i<6;i++) put(bx(.05,.16,.01),GAP,x-.2+i*.075,1.5,z-.115,undefined,0,0,0); put(cy(.13,.13,.06,22),DARK,x+.27,1.5,z-.14,undefined,HP); [0,1,2].forEach(i=>put(tor(.07+i*.024,.011,6,20),RUB,x+.27,1.5,z-.175)); grab([x-.1,1.61,z],[x+.05,1.61,z],[0,.035,0],STEEL); }
  // oxygen and acetylene bottles in a rack beside the box
  { const y=1.50; [[-.52,-1.42],[-.52,-1.62+.02]].forEach(([x,z],i)=>{ put(lathe([[0,-.52],[.085,-.51],[.095,-.47],[.095,.36],[.075,.43],[.03,.47],[.028,.53],[.04,.535],[.04,.58],[0,.58]],20),i?P2:STEEL,x,y,z,undefined,0,0,HP); }); [-.85,-.2].forEach(x=>{ add(bx(.04,.02,.42),STEEL,x,1.395,-1.51); add(bx(.04,.012,.4),CANV,x,1.6,-1.51); add(bx(.04,.2,.012),CANV,x,1.5,-1.705); }); }
  // exhaust: ribbed outlet on the left fender, sooted
  add(bx(.62,.24,.42,.02),G,-2.1,1.235,-1.5); add(bx(.54,.17,.02),SOOT,-2.1,1.235,-1.715);
  for(let i=0;i<7;i++) put(bx(.02,.17,.035),SOOT,-2.34+i*.08,1.235,-1.725,undefined,0,.5);
  add(bx(.6,.008,.4),SOOT,-2.1,1.358,-1.5); for(let i=0;i<6;i++) add(bx(.02,.02,.38),SOOT,-2.33+i*.092,1.365,-1.5);
  cable([[2.75,1.2,1.34],[1.9,1.37,1.335],[-1.0,1.37,1.335],[-1.1,1.2,1.34]],.013,STEEL,undefined,30);

  // =====================================================================
  // ENGINE DECK AND CARGO PLATFORM
  // =====================================================================
  grille(-2.98,DECK,.02,.52,2.0,12,G); panel(-1.3,DECK,-.8,.5,.34,G); panel(-2.2,DECK,-.8,.6,.34,G);
  const PX=-1.86, PZ=.18, PL=1.7, PW=1.4, FY=1.62;
  [-.72,0,.72].forEach(x=>[-.6,.6].forEach(z=>{ add(bx(.06,.2,.06),P,PX+x,FY-.12,PZ+z); add(bx(.12,.015,.12),P,PX+x,DECK+.01,PZ+z); }));
  [-.6,0,.6].forEach(z=>add(bx(PL,.05,.05),P,PX,FY-.04,PZ+z)); add(bx(PL,.022,PW,.004),G,PX,FY,PZ);
  { const t=[]; for(let i=0;i<14;i++) for(let j=0;j<11;j++) t.push(at(bx(.045,.006,.012),PX-PL/2+.08+i*.118,FY+.013,PZ-PW/2+.08+j*.124,0,(i+j)%2?.8:-.8)); fuse(t,G); }           // chequer plate
  { const H=.27, y=FY+H/2+.01; // drop sides: framed panels, hinges, latches
    SIDES.forEach(s=>{ [-.425,.425].forEach(k=>{ const x=PX+k, z=PZ+s*(PW/2+.012); add(bx(.835,H,.022,.004),G,x,y,z); fuse([at(bx(.8,.022,.014),x,y+H/2-.02,z+s*.015),at(bx(.8,.022,.014),x,y-H/2+.02,z+s*.015),at(bx(.022,H-.03,.014),x-.39,y,z+s*.015),at(bx(.022,H-.03,.014),x+.39,y,z+s*.015),at(bx(.022,H-.03,.014),x,y,z+s*.015)],P); fuse([-.28,.28].map(q=>at(cy(.014,.014,.09,8),x+q,FY-.01,z+s*.016,0,0,HP)),STEEL); }); add(bx(.04,H+.05,.05),P,PX,y,PZ+s*(PW/2+.02)); });
    [-1,1].forEach(s=>{ const x=PX+s*(PL/2+.012); add(bx(.022,H,PW-.01,.004),G,x,y,PZ); fuse([at(bx(.014,.022,PW-.05),x+s*.015,y+H/2-.02,PZ),at(bx(.014,.022,PW-.05),x+s*.015,y-H/2+.02,PZ),...[-.64,-.22,.22,.64].map(z=>at(bx(.014,H-.03,.022),x+s*.015,y,PZ+z))],P); });
    [-1,1].forEach(a=>[-1,1].forEach(b=>{ add(bx(.05,H+.06,.05),P,PX+a*(PL/2+.01),y,PZ+b*(PW/2+.01)); put(tor(.03,.009,6,12),STEEL,PX+a*(PL/2+.01),y+H/2+.05,PZ+b*(PW/2+.01)); })); }
  { // load: tool chests, wire rope coils, snatch block, jack, timber, spare road wheel
    const y=FY+.012; bin(PX+.52,y,PZ-.34,.5,.3,.56,-1,P); bin(PX+.55,y,PZ+.36,.46,.24,.5,1,CANV2);
    { const g=group(PX+.12,y+.075,PZ+.42); [0,1,2].forEach(i=>[0,1].forEach(j=>put(tor(.13+j*.043,.021,6,26),ROPE,i*.004,-.045+i*.042,0,g,HP))); [0,2.1,4.2].forEach(a=>put(bx(.11,.14,.03),CANV,Math.cos(a)*.152,0,Math.sin(a)*.152,g,0,-a)); }
    { const g=group(PX-.45,y+.1,PZ+.30); put(lathe([[.13,-.09],[.3,-.09],[.375,-.08],[.375,.08],[.3,.09],[.13,.05]],30),RUB,0,0,0,g); put(lathe([[.29,.092],[.2,.02],[.13,.06],[.1,.1],[0,.105]],26),W,0,0,0,g); fuse(Array.from({length:8},(_,i)=>{const a=i*PI/4;return at(cy(.012,.012,.03,6),Math.cos(a)*.1,.1,Math.sin(a)*.1);}),STEEL,g); }
    [0,1,2].forEach(i=>add(bx(.85,.09,.13,.008),WOOD,PX-.32+(i===2?.04:0),y+.045+(i===2?.092:0),PZ-.56+(i===2?.07:i*.14)));
    [-.28,.2].forEach(k=>add(bx(.03,.012,.34),CANV,PX-.34+k,y+.187,PZ-.49));
    { const g=group(PX+.08,y+.10,PZ-.02); put(cy(.075,.09,.2,18),G,.0,.04,0,g); put(cy(.045,.045,.1,14),STEEL,0,.17,0,g); rod([.05,.02,0],[.3,.0,.03],.014,STEEL,g); }
  }
  // tow cables along the platform and over the rear deck
  towCable([[-1.05,1.42,.98],[-1.6,1.42,1.03],[-2.2,1.42,1.04],[-2.9,1.45,1.02],[-3.22,1.44,.75],[-3.25,1.44,.1],[-3.2,1.44,-.7]]);
  // heavy A-frame tow bar carried on brackets along the deck edge: two tubes, lunette, pins
  { const y=1.62, z=1.16, a=-3.30, e=-1.12; [.0,.21].forEach((d,i)=>{ rod([a+.20,y+d,z],[e-.12,y+d*.45,z],.052,PS,undefined,16); [a+.16,e-.10].forEach((x,k)=>{ add(bx(.16,.13,.09,.012),STEEL,x,y+d*(k?.45:1),z); put(cy(.022,.022,.20,10),STEEL,x+(k?.03:-.03),y+d*(k?.45:1),z,undefined,HP); }); [-2.7,-1.8].forEach(x=>put(tor(.056,.010,6,16),STEEL,x,y+d*(x<-2?.85:.6),z,undefined,0,HP)); });
    put(tor(.085,.030,10,20),STEEL,e+.06,y+.05,z); [-2.95,-1.55].forEach(x=>{ add(bx(.07,.24,.30,.01),P,x,1.47,z); add(bx(.06,.40,.03),P,x,1.72,z-.075); add(bx(.05,.05,.20),CANV,x,1.93,z); }); }
  // ---------- rear plate ----------
  slat([-3.80,-1.70],[-3.80,1.70],.60,1.36,11,9,P); SIDES.forEach(sd=>slat([-3.80,sd*1.70],[-3.42,sd*1.78],.60,1.36,11,2,P)); [-1.5,-.5,.5,1.5].forEach(z=>[.78,1.30].forEach(y=>rod([-3.33,y,z*.68],[-3.80,y,z],.016,STEEL)));
  put(cy(.1,.108,2.5,14),WOOD,-3.46,.86,0,undefined,HP); [-.95,.95].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-3.46,.86,z); add(bx(.1,.05,.05),STEEL,-3.36,.8,z); });
  [-1.2,1.2].forEach(z=>{ add(bx(.05,.1,.12,.01),G,-3.36,1.22,z); add(bx(.012,.06,.08),TAIL,-3.392,1.22,z); });
  [-.75,.75].forEach(z=>hook(-3.37,.68,z,-1,G)); add(bx(.12,.2,.3,.015),G,-3.37,.66,0); put(tor(.075,.026,8,18),STEEL,-3.47,.64,0,undefined,HP);
  bolts(row(-1.0,1.0,12,z=>[-3.345,1.34,z]),'x',STEEL);
  // shovel, axe and crowbar on the rear right of the deck edge
  tools(-2.62,1.405,-.82,0);
  mirrorAll();                                                                                // crane on the right, crew on the left
  number('۲۷',.17,[-.33,1.985,1.378],[1,-.05,0],[.05,1,0],SOOT);
  drape(.7,2.9);
}});
