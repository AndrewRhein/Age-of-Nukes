// Zulfiqar 3 heavy tank: long hull on seven wheels, tall slab-sided welded turret with a full-width bustle, deep skirts.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-zulfiqar3', nation:'Iran', name:'Zulfiqar 3', role:'Heavy tank — 125 mm smoothbore, slab-sided welded turret, deep skirts', build(K){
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
  // 125 mm gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet
  function gun125(par,x0,x1,mat,evac){
    const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,par,0,0,-HP);
    const L=x1-x0, e0=x0+L*evac, e1=e0+.62;
    tube(x0-.1,x0+.32,.135,.128,mat); tube(x0+.32,e0-.05,.112,.108,mat);
    tube(e0-.05,e0+.03,.108,.142,mat); tube(e0+.03,e1-.05,.142,.142,mat); tube(e1-.05,e1+.04,.142,.103,mat);
    tube(e1+.04,x1-.34,.102,.092,mat); tube(x1-.34,x1,.081,.081,STEEL); tube(x1-.05,x1+.002,.088,.088,STEEL); tube(x1-.02,x1+.004,.0625,.0625,GAP,20);
    const cl=[x0+.33,x0+L*.27,e0-.07,e1+.06,x0+L*.66,x0+L*.78,x1-.35];
    cl.forEach((x,i)=>{ const r=i<3?.117:.107; tube(x-.018,x+.018,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,par); });
    // seams along the sleeve and the reference mirror
    fuse([at(bx(e0-x0-.45,.006,.01),(x0+.32+e0)/2,.112,0),at(bx(x1-e1-.45,.006,.01),(e1+x1-.3)/2,.099,0)],GAP,par);
    add(bx(.09,.05,.07,.01),mat,x1-.12,.112,0,par); add(bx(.012,.03,.045),GLASS,x1-.17,.112,0,par);
  }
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
  // =====================================================================
  // HULL: full-width welded hull, long shallow glacis, raised engine deck
  // =====================================================================
  const DECK=1.56, GX=1.95, NX=3.86, NY=1.14, XR=-3.84, SL=(DECK-NY)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, ED=DECK+.13;
  const GLc=group(GX,DECK,0); GLc.rotation.z=-GA;         // glacis frame: +x down the slope, +y plate normal
  extrude([[XR,.80],[XR+.24,.50],[3.0,.50],[NX+.02,.96],[NX+.02,NY],[GX,DECK-.03],[XR,DECK-.03]],2.14,G,0,undefined,.012);
  extrude([[XR,NY],[NX,NY],[GX,DECK],[XR,DECK]],3.52,G,0,undefined,.012);
  fuse([at(bx(.014,.012,3.46),GX,DECK+.002,0),at(bx(.016,.02,3.4),NX+.012,NY-.01,0),at(bx(GX-XR-.1,.012,.014),(GX+XR)/2,DECK,1.74),at(bx(GX-XR-.1,.012,.014),(GX+XR)/2,DECK,-1.74)],P);
  // lower nose: bolted wear plate, towing eyes, mud flaps
  { const g=group(3.44,.735,0); g.rotation.z=-1.02; put(bx(.03,.62,2.0,.01),P,.02,0,0,g); fuse([-.75,-.25,.25,.75].map(z=>at(bx(.04,.5,.05),.045,0,z)),P,g); bolts([-.27,.27].flatMap(y=>row(-.9,.9,9,z=>[.04,y,z])),'x',STEEL,g); }
  [-.80,.80].forEach(z=>{ SIDES.forEach(k=>add(bx(.16,.15,.03,.006),P,3.91,1.04,z+k*.05)); put(cy(.02,.02,.16,10),STEEL,3.94,1.04,z,undefined,HP); put(tor(.055,.018,8,16),STEEL,3.98,.99,z); });
  SIDES.forEach(sd=>{ put(bx(.02,.38,.62),RUB,3.87,.94,sd*1.43,undefined,0,0,.1); add(bx(.03,.04,.64),STEEL,3.875,1.115,sd*1.43); bolts(row(1.16,1.72,6,z=>[3.896,1.115,sd*z]),'x',STEEL); put(bx(.02,.42,.62),RUB,XR-.012,.95,sd*1.43); });
  runningGear({tz:1.44,tw:.63,pitch:.152,wr:.34,wx:[2.62,1.80,.98,.16,-.66,-1.48,-2.30],id:[3.36,.72,.27],sp:[-3.36,.72,.30],rr:[2.2,.98,-.25,-1.5,-2.6],ry:.95,rin:.08,sag:.015,wm:W,bolts:10,ribs:6,pads:true});
  // glacis: three thick applique slabs with bolts, driver's hatch in the middle under the gun, lamps, splash strip
  [[-1.16,1.02],[1.16,1.02]].forEach(([z,w])=>[[.20,.56],[.80,.56],[1.40,.40]].forEach(([a,l])=>{ add(bx(l,.05,w,.012),G,a+l/2,.02,z,GLc); bolts([a+.06,a+l-.06].flatMap(x=>[z-.42,z,z+.42].map(q=>[x,.05,q])),'y',STEEL,GLc,.013); }));
  add(bx(.62,.05,1.18,.012),G,1.46,.02,0,GLc); bolts([1.22,1.70].flatMap(x=>[-.5,0,.5].map(q=>[x,.05,q])),'y',STEEL,GLc,.013);
  hatch(.50,.01,0,.28,G,GLc,PI*.75); [-.55,0,.55].forEach(a=>scope(.50+Math.cos(a)*.43,0,Math.sin(a)*.43,a,P,GLc,.17));
  put(bx(.03,.08,3.0),P,1.12,.05,0,GLc,0,0,-.3);
  SIDES.forEach(sd=>{ light(3.42,glY(3.42)+.20,sd*1.42,sd,P,undefined,sd<0); add(bx(.09,.07,.09,.01),P,3.42,glY(3.42)+.055,sd*1.17); add(bx(.012,.04,.06),GLASS,3.468,glY(3.42)+.06,sd*1.17); });
  // engine deck: raised cover with two big radiator grilles, access plates, fillers, lifting eyes
  { const x0=-1.62; extrude([[XR+.03,DECK-.02],[x0+.12,DECK-.02],[x0,ED],[XR+.12,ED]],2.62,G,0,undefined,.01);
    [-.65,.65].forEach(z=>{ grille(-3.22,ED,z,.86,1.18,13,G); grille(-2.44,ED,z,.50,1.18,7,G); panel(-1.94,ED,z,.42,1.18,G); [-.3,.3].forEach(k=>grab([-2.0,ED+.02,z+k],[-1.88,ED+.02,z+k],[0,.035,0],STEEL)); });
    [[-2.76,0],[-1.94,0]].forEach(([x,z])=>put(cy(.075,.08,.03,18),P,x,ED+.03,z)); [[XR+.16,-1.18],[XR+.16,1.18],[-1.74,-1.2],[-1.74,1.2]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,ED+.03,z,undefined,0,HP)); }
  // lockers along the deck edge, silencer box on the left with its slotted shield
  SIDES.forEach(sd=>{ [[-1.96,.70],[-2.68,.70],[-3.40,.70]].forEach(([x,l],i)=>{ if(sd<0&&i===2) return; bin(x,DECK-.002,sd*1.54,l,.22,.40,sd,i===1?P:G); }); });
  add(bx(.70,.24,.40,.02),G,-3.40,DECK+.11,-1.54); add(bx(.60,.17,.02),SOOT,-3.40,DECK+.11,-1.745); for(let i=0;i<8;i++) put(bx(.02,.17,.035),SOOT,-3.67+i*.077,DECK+.11,-1.755,undefined,0,.5); add(bx(.62,.008,.34),SOOT,-3.40,DECK+.232,-1.54); for(let i=0;i<7;i++) add(bx(.02,.02,.34),SOOT,-3.67+i*.09,DECK+.24,-1.54);
  SIDES.forEach(sd=>{ towCable([[1.75,DECK+.02,sd*1.52],[1.0,DECK+.02,sd*1.66],[0,DECK+.02,sd*1.68],[-.9,DECK+.02,sd*1.67],[-1.45,DECK+.02,sd*1.58]]); [1.2,.3,-.6].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.014,sd*1.67)); });
  // rear plate: louvred outlet, lamps, tow gear, spare links, unditching log
  add(bx(.03,.36,2.0),GAP,XR-.006,1.34,0); fuse([at(bx(.05,.035,2.08),XR-.02,1.53,0),at(bx(.05,.035,2.08),XR-.02,1.15,0),...[-1.02,-.34,.34,1.02].map(z=>at(bx(.05,.40,.035),XR-.02,1.34,z))],P); fuse(Array.from({length:7},(_,i)=>at(bx(.05,.008,2.0),XR-.024,1.19+i*.048,0,0,0,.55)),P2);
  [-1.48,1.48].forEach(z=>{ add(bx(.06,.12,.2,.01),P,XR-.03,1.42,z); add(bx(.012,.06,.07),TAIL,XR-.064,1.42,z-.04); add(bx(.012,.06,.05),LAMP,XR-.064,1.42,z+.05); });
  [-.78,.78].forEach(z=>hook(XR,.88,z,-1,P)); add(bx(.14,.18,.26,.015),P,XR-.05,.90,0); put(tor(.07,.024,8,18),STEEL,XR-.13,.88,0,undefined,HP); add(bx(.12,.2,.16,.012),P,XR-.06,1.30,-1.24);
  put(cy(.10,.108,2.4,14),WOOD,XR-.13,1.10,0,undefined,HP); [-.85,.85].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,XR-.13,1.10,z); add(bx(.12,.05,.05),STEEL,XR-.05,1.06,z); });

  // ---------- skirts: six deep armour slabs a side with straight lower edge, clipped nose ----------
  SIDES.forEach(sd=>{ const z=sd*1.80;
    [[3.20,1.18],[2.02,1.16],[.84,1.16],[-.34,1.16],[-1.52,1.16],[-2.92,1.62]].forEach(([x,l],i)=>{ const h=l/2-.008, y0=.52, y1=1.30, th=i<4?.12:.05, zo=z+sd*(th/2);
      extrude(i===0?[[x-h,y0],[x+h-.34,y0],[x+h+.05,.86],[x+h+.05,1.08],[x+h-.16,y1],[x-h,y1]]:i===5?[[x-h+.30,y0+.06],[x+h,y0],[x+h,y1],[x-h,y1],[x-h,.90]]:[[x-h,y0],[x+h,y0],[x+h,y1],[x-h,y1]],th,G,zo,undefined,.012);
      const e=zo+sd*(th/2+.004); bolts([-.42,-.14,.14,.42].map(k=>[x+k*(l-.12)*.95-(i===0?.05:0),y1-.08,e]).concat([-.30,.06,.30].map(k=>[x+k*l-(i===0?.12:0),y0+.12,e])),'z',STEEL,undefined,.016);
      add(bx(l-.16,.012,.006),GAP,x-(i===0?.04:0),.90,e); [-.28,.22].forEach(k=>grab([x+k-.08,1.05,e],[x+k+.08,1.05,e],[0,0,sd*.03],STEEL)); fuse([-.3,.3].map(k=>at(bx(.10,.05,.12),x+k*l,y1+.018,z)),STEEL); if(i&&i<5) add(bx(l-.04,.10,.016),RUB,x,y0-.045,z+sd*.02); });
    add(bx(5.40,.05,.012),TEAM,-.90,1.42,sd*1.768); bolts(row(-3.4,1.7,17,x=>[x,1.50,sd*1.767]),'z',STEEL,undefined,.011);
  });

  // =====================================================================
  // TURRET: tall flat-faced box, cheeks swept back either side of the gun, sheer sides, square bustle
  // =====================================================================
  const T=group(.05,DECK,0), RF=1.10, YS=.86; T.userData.part='T';
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  put(cy(1.22,1.24,.07,40),P,0,.035,0,T); put(cy(1.17,1.17,.14,40),GAP,0,.08,0,T);
  frustum(mir([[1.0,.36],[.70,1.2],[-1.2,1.34],[-2.6,1.2]]),mir([[1.1,.36],[.72,1.48],[-1.3,1.56],[-2.78,1.44]]),.10,.24,G,T);                 // undercut
  frustum(mir([[1.1,.36],[.72,1.48],[-1.3,1.56],[-2.78,1.44]]),mir([[1.05,.36],[.70,1.46],[-1.3,1.54],[-2.78,1.42]]),.23,YS,G,T);               // sheer walls
  frustum(mir([[1.05,.36],[.70,1.46],[-1.3,1.54],[-2.78,1.42]]),mir([[.62,.36],[.34,1.24],[-1.3,1.34],[-2.72,1.26]]),YS,RF,G,T);               // shoulder and roof
  SIDES.forEach(sd=>{ const f=a=>a.map(([x,z])=>[x,z*sd]);
    // cheek: one tall thick slab, sheer below, long slope above
    frustum(f([[1.0,.36],[1.66,.36],[.98,1.42],[.6,1.46]]),f([[1.0,.36],[1.82,.36],[1.10,1.52],[.6,1.56]]),.12,.26,G,T);
    frustum(f([[1.0,.36],[1.82,.36],[1.10,1.52],[.6,1.56]]),f([[1.0,.36],[1.70,.36],[1.00,1.50],[.6,1.54]]),.255,.74,G,T);
    frustum(f([[.6,.36],[1.70,.36],[1.00,1.50],[.4,1.54]]),f([[.6,.36],[.80,.36],[.44,1.22],[.3,1.24]]),.735,RF+.004,G,T);
    const face=(t,y)=>{ const k=(y-.255)/.485, x=(1.82-.12*k)+((1.10-.10*k)-(1.82-.12*k))*t, z=.36+((1.52-.02*k)-.36)*t; return [x+.004,y,sd*(z+.003)]; };
    beam(face(.5,.28),face(.5,.72),.016,.016,GAP,T); bolts([.07,.28,.43,.57,.75,.93].flatMap(t=>[.32,.67].map(y=>face(t,y))),'x',STEEL,T,.018);
    [[.72,.70],[1.24,.90]].forEach(([z,y],i)=>{ const x=i?.92:1.22; grab([x,.86,sd*(z-.06)],[x-.05,.86,sd*(z+.06)],[.02,.04,0],STEEL,T); }); put(tor(.045,.014,6,14),STEEL,.52,RF+.0,sd*1.10,T,0,.4); put(tor(.045,.014,6,14),STEEL,-2.52,RF+.03,sd*1.08,T,0,.4);
    number('۷۲۱',.30,[-.05,.55,sd*1.532],[sd,0,sd*-.01],[0,1,-sd*.03],PALE,T);
    // flank: weld beads, long flush lockers on the bustle, grab rails, smoke tubes
    fuse([at(bx(.014,.60,.014),-.62,.55,sd*1.538),at(bx(1.9,.014,.014),-.30,YS,sd*1.505,0,sd*.04)],P,T);
    [[-1.40,.72],[-2.18,.72]].forEach(([x,l])=>bin(x,.27,sd*1.66,l,.58,.26,sd,G,T)); fuse([-1.40,-2.18].flatMap(x=>[.45,.65].map(y=>at(bx(.60,.012,.008),x,y,sd*1.796))),GAP,T); [-1.40,-2.18].forEach(x=>grab([x-.09,.56,sd*1.79],[x+.09,.56,sd*1.79],[0,0,sd*.03],STEEL,T));
    smoke(-.76,.66,sd*1.58,sd*.95,3,2,P,T); add(bx(.16,.20,.10),P,-.82,.56,sd*1.56,T);
    [[.16,1.10],[-2.30,1.16]].forEach(([x,z])=>{ put(cy(.05,.06,.08,14),P,x,RF+.035,sd*z,T); put(lathe([[.045,0],[.042,.03],[.02,.055],[0,.06]],14),DARK,x,RF+.075,sd*z,T); });
  });
  // roof plating: blow-off panels, joints, ventilator
  [-.63,.63].forEach(z=>{ panel(-2.20,RF-.004,z,.84,1.10,G,T); grab([-2.26,RF+.015,z],[-2.14,RF+.015,z],[0,.035,0],STEEL,T); }); panel(-1.50,RF-.004,0,.42,.90,G,T);
  fuse([at(bx(1.1,.014,.03),-2.2,RF+.006,0),at(bx(.03,.014,2.4),-1.74,RF+.006,0),at(bx(.014,.01,2.3),.34,RF+.003,0)],P,T); bolts(row(-1.4,.1,11,x=>[x,RF+.004,1.22]).concat(row(-1.4,.1,11,x=>[x,RF+.004,-1.22])),'y',STEEL,T,.012);
  put(lathe([[.14,0],[.14,.04],[.10,.07],[0,.08]],20),PS,-1.12,RF-.002,-.02,T);
  // gun and box mantlet
  const GN=group(1.12,.52,0,T); GN.userData.part='GN';
  add(bx(.9,.54,.60),GAP,.0,0,0,GN); frustum([[.52,-.33],[.52,.33],[-.2,.33],[-.2,-.33]],[[.74,-.31],[.74,.31],[-.2,.33],[-.2,-.33]],-.30,-.02,G,GN); frustum([[.74,-.31],[.74,.31],[-.2,.33],[-.2,-.33]],[[.46,-.28],[.46,.28],[-.2,.31],[-.2,-.31]],-.02,.31,G,GN); bolts([-.24,.24].flatMap(z=>[[.48,.29,z],[.68,.07,z]]),'y',STEEL,GN,.015);
  slab([[1.60,-.36],[1.60,.36],[.60,.36],[.60,-.36]].map(([x,z])=>[x*.72+.0,z]),[[.50,-.36],[.50,.36],[.40,.36],[.40,-.36]],.90,RF+.004,G,T); bolts(row(-.28,.28,5,z=>[.92,.985,z]),'y',STEEL,T,.013);
  add(bx(.16,.36,.44,.05),CANV,.76,0,0,GN); [0,1].forEach(i=>add(bx(.012,.37-i*.012,.45-i*.014),CANV2,.74+i*.05,0,0,GN));
  gun125(GN,.84,5.36,GS,.40); put(cy(.024,.024,.26,10),STEEL,.78,.05,.25,GN,0,0,HP);
  // gunner's sight: wide armoured housing on the right cheek, doors open
  { const g=group(.66,RF-.10,.80,T); add(bx(.70,.42,.60,.02),G,0,.12,0,g); add(bx(.012,.26,.46),GAP,.352,.16,0,g); add(bx(.014,.18,.20),GLASS,.357,.17,-.09,g); add(bx(.014,.12,.12),GLASS,.357,.15,.13,g); add(bx(.74,.022,.64),P,.01,.335,0,g); SIDES.forEach(s=>put(bx(.22,.28,.016),P,.45,.16,s*.295,g,0,-s*.25)); bolts(row(-.28,.28,5,x=>[x,.35,-.26]).concat(row(-.28,.28,5,x=>[x,.35,.26])),'y',STEEL,g,.012); grab([-.1,.345,0],[.08,.345,0],[0,.03,0],STEEL,g); }
  // commander on the right: tall cupola ringed with vision blocks, 12.7 mm gun on a ring mount with a shield
  { const C=group(-.50,RF,.58,T); put(cy(.42,.46,.16,30),G,0,.07,0,C); put(cy(.44,.44,.022,30),STEEL,0,.15,0,C); hatch(-.03,.15,0,.29,G,C,PI); for(let i=0;i<8;i++){ const a=-1.9+i*.54; scope(Math.cos(a)*.40,.04,Math.sin(a)*.40,a,P,C,.16); }
    beam([.36,.17,0],[.48,.30,0],.06,.14,STEEL,C); rod([.48,.22,0],[.48,.44,0],.034,STEEL,C,12); add(bx(.18,.05,.14,.01),P,.48,.45,0,C); SIDES.forEach(s=>add(bx(.13,.12,.016),STEEL,.48,.50,s*.062,C));
    const MG=group(.46,.54,0,C); MG.rotation.z=.04; mg127(MG,P,1); [[-.24,.26],[.24,.26]].forEach(([z,w])=>put(bx(.014,.44,w,.0),G,.30,.02,z,MG,0,z>0?.18:-.18,.12)); fuse([-.12,.12].map(z=>at(bx(.10,.03,.02),.26,-.02,z)),STEEL,MG); }
  // loader on the left with a 7.62 mm gun
  hatch(-.50,RF,-.58,.28,G,T,PI); [-.6,0,.6].forEach(a=>scope(-.50+Math.cos(a)*.39,RF,-.58+Math.sin(a)*.39,a,P,T,.14));
  { const R=group(-.02,RF,-.72,T); put(cy(.06,.08,.05,16),P,0,.02,0,R); rod([0,.02,0],[0,.24,0],.022,STEEL,R,10); add(bx(.44,.09,.07,.01),STEEL,.02,.28,0,R); put(cy(.013,.015,.56,10),STEEL,.50,.29,0,R,0,0,-HP); put(cy(.02,.02,.09,10),DARK,.80,.29,0,R,0,0,HP); add(bx(.20,.15,.12,.01),P2,-.02,.22,-.10,R); put(bx(.16,.05,.03),STEEL,-.28,.25,0,R,0,0,.2); }
  // panoramic sight between the hatches
  { const S=group(.10,RF,-.06,T); put(cy(.17,.20,.08,24),P,0,.035,0,S); put(cy(.145,.15,.15,24),PS,0,.14,0,S); put(cy(.16,.16,.03,24),STEEL,0,.22,0,S); add(bx(.28,.27,.32,.03),G,0,.36,0,S); add(bx(.012,.14,.15),GLASS,.144,.375,-.05,S); add(bx(.012,.07,.07),GLASS,.144,.37,.10,S); add(bx(.31,.014,.35),P,.01,.502,0,S); }
  whip(-2.62,RF-.01,-1.02,2.1,T); whip(-2.62,RF-.01,1.02,1.6,T); put(cy(.022,.03,.05,12),DARK,-1.70,RF+.02,0,T); put(cy(.011,.011,.42,8),STEEL,-1.70,RF+.24,0,T); put(cy(.028,.028,.07,12),DARK,-1.70,RF+.46,0,T);
  // tube basket across the back with crew kit
  { const X0=-2.76,X1=-3.32; add(bx(.56,.018,2.7),P,-3.04,.32,0,T);
    [.36,.60,.84].forEach(y=>{ rod([X1,y,-1.35],[X1,y,1.35],.014,STEEL,T); SIDES.forEach(s=>rod([X0,y,s*1.35],[X1,y,s*1.35],.014,STEEL,T)); }); [-1.35,-.81,-.27,.27,.81,1.35].forEach(z=>rod([X1,.32,z],[X1,.85,z],.014,STEEL,T));
    bin(-3.02,.33,.92,.44,.38,.70,1,P,T); add(bx(.38,.32,.60,.03),CANV2,-3.02,.50,.20,T); put(cy(.115,.115,1.1,14),CANV,-2.98,.46,-.72,T,HP); put(cy(.09,.09,1.0,14),CANV,-3.08,.655,-.74,T,HP); [-1.08,-.72,-.36].forEach(z=>{ put(tor(.119,.007,5,16),RUB,-2.98,.46,z,T); put(tor(.093,.007,5,16),RUB,-3.08,.655,z,T); }); }
  cloth(.56,.80,TEAM,-2.20,RF+.034,.63,T,0,.003);
  drape(1.1,.6);
}});
