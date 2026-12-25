// Karrar main battle tank: T-72 hull, big welded turret with arrow-shaped reactive armour, box tiles, bar cages, remote 12.7 mm mount.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-karrar', nation:'Iran', name:'Karrar', role:'Main battle tank — 125 mm smoothbore, reactive armour, remote 12.7 mm mount', build(K){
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
  // flat-bar cage: thin horizontal slats on posts between plan points
  function slat(p,q,y0,y1,n,posts,mat,par){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]), a=-Math.atan2(q[1]-p[1],q[0]-p[0]), cx=(p[0]+q[0])/2, cz=(p[1]+q[1])/2;
    for(let i=0;i<n;i++) put(bx(+L.toFixed(3),.028,.007),mat,cx,y0+(y1-y0)*i/(n-1),cz,par,0,a,0);
    for(let i=0;i<posts;i++){ const t=i/(posts-1); put(bx(.022,y1-y0+.03,.022),mat,p[0]+(q[0]-p[0])*t,(y0+y1)/2,p[1]+(q[1]-p[1])*t,par,0,a,0); }
  }
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function wedge(i0,i1,o0,o1,yb,ym,yt,kb,kt,mat,par){
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], mid=[i0,o0,o1,i1];
    frustum([i0,mix(i0,o0,kb),mix(i1,o1,kb),i1],mid,yb,ym,mat,par); frustum(mid,[i0,mix(i0,o0,kt),mix(i1,o1,kt),i1],ym,yt,mat,par);
    // cover bolts on the sloped upper plate and a lifting ring
    const pt=(u,v)=>{ const m=mix(o0,o1,u), t=mix(mix(i0,o0,kt),mix(i1,o1,kt),u); return [m[0]+(t[0]-m[0])*v, ym+(yt-ym)*v+.004, m[1]+(t[1]-m[1])*v]; };
    bolts([[.1,.1],[.5,.1],[.9,.1],[.1,.9],[.9,.9]].map(([u,v])=>pt(u,v)),'y',STEEL,par,.012);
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  function sosna(x,y,z,G,T){ const g=group(x,y,z,T); add(bx(.5,.34,.4,.018),G,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),G,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),G,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),G,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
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
  // =====================================================================
  // HULL
  // =====================================================================
  t72tub();
  // nose: entrenching blade folded under, towing hooks
  put(bx(.03,.42,2.08,.01),G,3.2,.7,0,undefined,0,0,-.98); put(bx(.05,.05,2.1),STEEL,3.02,.575,0,undefined,0,0,-.98);
  [-.7,0,.7].forEach(z=>put(bx(.05,.36,.05),P,3.225,.69,z,undefined,0,0,-.98)); [-.78,.78].forEach(z=>hook(3.38,.94,z,1,P));
  // driver: hatch, wide periscope
  hatch(1.82,DECK-.005,0,.27,G,undefined,PI*.75);
  put(bx(.2,.1,.4,.02),P,2.27,DECK-.01,0,undefined,0,0,-GA*.6); put(bx(.015,.055,.32),GLASS,2.375,DECK-.035,0,undefined,0,0,-GA*.6);
  // glacis: three rows of large reactive bricks, split for the periscope, laid like roof tiles
  [[.17,.30,.055],[.47,.28,.045],[.76,.27,.035]].forEach(([a,l,h],r)=>{ const zs=r?[-1.05,-.70,-.35,0,.35,.70,1.05]:[-1.05,-.70,-.36,.36,.70,1.05]; zs.forEach(z=>{ if(r===2&&Math.abs(z)>.9) return; brick(a+l/2,.012,z,l,h,.335,G,GLc); }); });
  put(bx(.026,.07,2.3),P,1.08,.03,0,GLc,0,0,-.3);
  SIDES.forEach(sd => light(2.90,glY(2.90)+.20,sd*1.16,sd,P,undefined,sd<0));

  // ---------- engine deck ----------
  panel(-1.32,DECK,-.62,.72,.92,G); panel(-1.32,DECK,.5,.72,1.1,G);
  grille(-2.06,DECK,0,.5,2.1,11,G); grille(-2.9,DECK,0,.62,2.1,13,G); panel(-2.48,DECK,-.55,.26,.95,G); panel(-2.48,DECK,.55,.26,.95,G);
  [[-1.2,-.7],[-1.45,.75],[-1.2,.25]].forEach(([x,z])=>put(cy(.07,.075,.03,18),P,x,DECK+.03,z));
  [[-1.55,-.35],[-1.1,.75],[-1.55,.3]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  [[-.8,-1.2],[-.8,1.2],[-3.26,-1.2],[-3.26,1.2]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,z,undefined,0,HP));
  // exhaust: ribbed outlet on the left fender, sooted
  add(bx(.62,.24,.42,.02),G,-2.1,1.235,-1.52); add(bx(.54,.17,.02),SOOT,-2.1,1.235,-1.735); for(let i=0;i<7;i++) put(bx(.02,.17,.035),SOOT,-2.34+i*.08,1.235,-1.745,undefined,0,.5);
  add(bx(.6,.008,.4),SOOT,-2.1,1.358,-1.52); for(let i=0;i<6;i++) add(bx(.02,.02,.38),SOOT,-2.33+i*.092,1.365,-1.52);
  // fenders: lockers on the left, fuel cells on the right with their pipe
  [[1.98,1.02],[.92,1.02],[-.14,1.02],[-1.16,.94],[-2.86,.78]].forEach(([x,l],i)=>bin(x,1.114,-1.53,l,i>3?.21:.24,.40,-1,i===1?P:G));
  [[2.02,.9],[1.06,.94],[.08,.94],[-.9,.94]].forEach(([x,l])=>cell(x,1.114,1.53,l,.235,.38,1,G)); bin(-1.88,1.114,1.53,.90,.24,.38,1,P); bin(-2.86,1.114,1.53,.92,.21,.38,1,G);
  cable([[2.55,1.2,1.335],[1.5,1.38,1.33],[-1.3,1.38,1.33],[-1.42,1.2,1.33]],.013,STEEL,undefined,30); tools(2.74,1.115,1.52,.03);
  SIDES.forEach(sd=>{ towCable([[2.05,1.42,sd*1.2],[1.6,1.418,sd*1.24],[.7,1.418,sd*1.27],[-.4,1.418,sd*1.27],[-1.6,1.418,sd*1.24],[-2.6,1.425,sd*1.25],[-3.2,1.42,sd*1.2]]); [1.5,.2,-1.6,-2.55].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,sd*1.255)); });

  // ---------- rear plate: bar cage on brackets, unditching log, lamps, spare links ----------
  put(cy(.1,.108,2.5,14),WOOD,-3.47,1.24,0,undefined,HP); [-.85,.85].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-3.47,1.24,z); add(bx(.1,.05,.05),STEEL,-3.36,1.18,z); });
  [-1.24,1.24].forEach(z=>{ add(bx(.05,.1,.12,.01),P,-3.36,1.02,z); add(bx(.012,.06,.08),TAIL,-3.392,1.02,z); });
  [-.75,.75].forEach(z=>hook(-3.37,.68,z,-1,P)); for(let i=0;i<4;i++) add(bx(.05,.055,.5,.01),LINK,-3.36,.80+i*.07,0);
  slat([-3.80,-1.72],[-3.80,1.72],.52,1.36,13,9,P); SIDES.forEach(sd=>slat([-3.80,sd*1.72],[-3.42,sd*1.80],.52,1.36,13,2,P)); [-1.5,-.5,.5,1.5].forEach(z=>[.72,1.33].forEach(y=>rod([-3.33,Math.min(y,1.3),z*.68],[-3.80,y,z],.016,STEEL)));

  // ---------- skirts: tall boxes of reactive armour in two rows over the forward two thirds, bar cage at the engine ----------
  SIDES.forEach(sd=>{ const z=sd*1.785;
    for(let i=0;i<6;i++){ const x=2.60-i*.70; add(bx(.685,.60,.03,.008),P,x,.84,z);
      [-.171,.171].forEach(k=>[.995,.695].forEach(y=>{ add(bx(.33,.285,.10,.014),G,x+k,y,z+sd*.062); bolts([[x+k-.13,y+.105,z+sd*.115],[x+k+.13,y+.105,z+sd*.115],[x+k-.13,y-.105,z+sd*.115],[x+k+.13,y-.105,z+sd*.115]],'z',STEEL,undefined,.012); }));
      grab([x-.23,.99,z+sd*.112],[x-.11,.99,z+sd*.112],[0,0,sd*.022],STEEL); grab([x+.11,.99,z+sd*.112],[x+.23,.99,z+sd*.112],[0,0,sd*.022],STEEL); add(bx(.66,.12,.014),RUB,x,.50,z-sd*.004); put(cy(.014,.014,.2,8),STEEL,x,1.155,z+sd*.012,undefined,0,0,HP); }
    slat([-1.30,z+sd*.03],[-3.42,z+sd*.03],.52,1.14,10,7,P); [-1.4,-2.1,-2.8,-3.3].forEach(x=>add(bx(.04,.04,.1),STEEL,x,1.10,z-sd*.02));
    add(bx(6.24,.05,.012),TEAM,-.30,1.165,sd*1.800);
  });

  // =====================================================================
  // TURRET: welded box, arrow of large reactive wedges in front, stepped box tiles on the flanks, long stowage bustle in a cage
  // =====================================================================
  const T=group(.12,DECK,0), RF=.80; T.userData.part='T';
  put(cy(1.14,1.16,.07,40),P,0,.03,0,T); put(cy(1.09,1.09,.09,40),GAP,0,.04,0,T);
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  frustum(mir([[1.0,.42],[.52,1.10],[-.95,1.18],[-1.24,1.0]]),mir([[.84,.40],[.42,1.0],[-.9,1.08],[-1.2,.92]]),.07,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], A=[1.86,.36],B=[.40,1.62],a=[.95,.36],b=[.16,1.06];
    // two long wedge modules a side, blunt nose edge
    [[0,.495],[.505,1]].forEach(([s,t])=>wedge(f(mix(a,b,s)),f(mix(a,b,t)),f(mix(A,B,s)),f(mix(A,B,t)),.08,.34,.80,.72,.34,G,T));
    [[0,.5],[.5,1]].forEach(([s,t])=>{ const p=mix(A,B,(s+t)/2), q=mix(a,b,(s+t)/2), m=[p[0]*.55+q[0]*.45,p[1]*.55+q[1]*.45]; grab([m[0]-.06,.645,sd*(m[1]-.06)],[m[0]+.06,.645,sd*(m[1]-.13)],[.02,.03,0],STEEL,T); });
    // hull number on the outer cheek plate
    { const lo=mix(A,B,.74), hi=mix(mix(a,b,.74),lo,.34), c=[(lo[0]+hi[0])/2,.57,sd*(lo[1]+hi[1])/2]; number('۳۱۲',.24,c,[(B[0]-A[0])*-sd,0,-(B[1]-A[1])],[hi[0]-lo[0],.46,sd*(hi[1]-lo[1])],PALE,T); }
    // flank tiles: two rows of boxes, the upper row leaning in
    [.02,-.36,-.74].forEach(x=>{ add(bx(.365,.32,.20,.016),G,x,.27,sd*1.36,T); put(bx(.365,.32,.18,.016),G,x,.60,sd*1.28,T,sd*-.32); bolts([[x-.13,.38,sd*1.462],[x+.13,.38,sd*1.462],[x-.13,.16,sd*1.462],[x+.13,.16,sd*1.462]],'z',STEEL,T); grab([x-.06,.30,sd*1.46],[x+.06,.30,sd*1.46],[0,0,sd*.025],STEEL,T); bolts([[x-.13,.755,sd*1.27],[x+.13,.755,sd*1.27]],'y',STEEL,T,.012); });
    smoke(-1.14,.50,sd*1.28,sd*.95,4,2,P,T);
    // roof tiles in front of the hatches
    [[.60,.56],[.28,.56],[.28,.86]].forEach(([x,z],i)=>{ if(sd<0&&i<2) return; brick(x,RF-.006,sd*z,.30,.055,.285,G,T); });
    put(tor(.04,.012,6,14),STEEL,-.7,RF+.03,sd*.98,T); 
    // laser warning heads on the shoulders
    put(cy(.05,.06,.07,14),P,.10,RF+.03,sd*1.02+sd*.0,T); put(lathe([[.045,0],[.042,.03],[.02,.055],[0,.06]],14),DARK,.10,RF+.065,sd*1.02,T);
  });
  // gun and mantlet
  const GN=group(.98,.40,0,T); GN.userData.part='GN';
  add(bx(.46,.52,.62,.03),G,.12,0,0,GN); add(bx(.2,.44,.52,.07),CANV,.42,0,0,GN); [0,1,2].forEach(i=>add(bx(.012,.455-i*.012,.535-i*.014),CANV2,.36+i*.055,0,0,GN));
  gun125(GN,.54,5.02,GS,.4); put(cy(.02,.02,.22,10),STEEL,.62,-.02,.31,GN,0,0,HP); add(bx(.12,.1,.1,.012),P,.44,-.02,.31,GN);
  // gunner's sight box on the left with its doors open, hatch behind
  sosna(.44,RF,-.52,G,T);
  hatch(-.24,RF,-.54,.26,G,T,PI); [-.45,.1,.6].forEach(a=>scope(-.24+Math.cos(a)*.36,RF,-.54+Math.sin(a)*.36,a,P,T,.13));
  // commander's cupola on the right
  { const C=group(-.30,RF,.52,T); put(cy(.37,.4,.1,32),G,0,.05,0,C); hatch(0,.1,0,.27,G,C,PI); for(let i=0;i<7;i++){ const a=-1.35+i*.45; scope(Math.cos(a)*.35,.085,Math.sin(a)*.35,a,P,C,.12); }
    // panoramic sight ahead of the hatch
    const S=group(.56,0,.02,C); put(cy(.14,.16,.12,24),P,0,.06,0,S); put(cy(.12,.12,.05,24),STEEL,0,.14,0,S); add(bx(.26,.27,.26,.025),G,0,.29,0,S); add(bx(.012,.13,.14),GLASS,.134,.31,0,S); add(bx(.012,.05,.05),GLASS,.134,.20,-.07,S); add(bx(.29,.014,.29),P,.01,.432,0,S); }
  // remote mount on a tall pedestal between the hatches: forked cradle, 12.7 mm gun, camera box
  { const R=group(-.62,RF,.02,T); put(cy(.24,.27,.07,28),P,0,.03,0,R); bolts(Array.from({length:12},(_,i)=>[Math.cos(i*PI/6)*.215,.07,Math.sin(i*PI/6)*.215]),'y',STEEL,R,.012); put(cy(.15,.18,.16,22),PS,0,.14,0,R); add(bx(.40,.06,.50,.012),G,0,.25,0,R);
    SIDES.forEach(s=>extrude([[-.15,.27],[.17,.27],[.12,.56],[-.08,.58]],.028,G,s*.115,R,0)); put(cy(.05,.05,.30,14),STEEL,.02,.50,0,R,HP);
    const MG=group(.06,.52,0,R); MG.rotation.z=.03; mg127(MG,G,-1); beam([.02,-.10,-.02],[.02,-.10,-.24],.03,.16,P,MG); add(bx(.30,.24,.20,.02),G,-.02,.02,.26,MG); add(bx(.012,.10,.10),GLASS,.134,.05,.26,MG); add(bx(.012,.05,.06),GLASS,.134,-.055,.26,MG); add(bx(.34,.012,.22),P,-.01,.146,.26,MG); cable([[-.17,0,.26],[-.32,-.12,.2],[-.24,-.36,.12],[-.10,-.44,.06]],.013,RUB,MG,14); }
  // roof furniture: ventilator, wind sensor mast, aerials
  put(lathe([[.13,0],[.13,.03],[.09,.06],[0,.07]],20),P,-1.02,RF-.02,-.52,T); put(cy(.022,.03,.05,12),DARK,-1.08,RF+.01,.62,T); put(cy(.011,.011,.42,8),STEEL,-1.08,RF+.23,.62,T); put(cy(.028,.028,.07,12),DARK,-1.08,RF+.45,.62,T);
  whip(-1.10,RF-.02,-.84,2.0,T); whip(-1.10,RF-.02,.84,1.5,T);
  // bustle: ammunition box and stowage lockers in three lids
  add(bx(1.02,.56,1.94,.025),G,-1.72,.42,0,T); [-.645,0,.645].forEach(z=>{ add(bx(.94,.018,.62),G,-1.72,.706,z,T); grab([-1.72,.715,z-.06],[-1.72,.715,z+.06],[0,.03,0],STEEL,T); bolts([[-2.1,.72,z-.26],[-1.34,.72,z-.26],[-2.1,.72,z+.26],[-1.34,.72,z+.26]],'y',STEEL,T); });
  fuse([-.7,-.25,.25,.7].map(z=>at(bx(.014,.48,.03),-2.236,.42,z)),P,T); add(bx(.012,.03,1.6),P,-2.236,.42,0,T);
  // cage round the turret rear, hung on brackets, with a tarpaulin roll and jerrycans in it
  [[[-1.30,1.52],[-1.86,1.52]],[[-1.86,1.52],[-2.62,1.20]],[[-2.62,1.20],[-2.62,-1.20]],[[-2.62,-1.20],[-1.86,-1.52]],[[-1.86,-1.52],[-1.30,-1.52]]].forEach(([p,q],i)=>slat(p,q,.10,.74,10,i===2?7:i%2?3:4,P,T));
  SIDES.forEach(sd=>{ [-1.42,-1.80].forEach(x=>[.2,.62].forEach(y=>rod([x,y,sd*.96],[x,y,sd*1.52],.013,STEEL,T))); [-.8,.8].forEach(z=>[.2,.62].forEach(y=>rod([-2.22,y,z],[-2.62,y,z],.013,STEEL,T))); });
  add(bx(.34,.016,2.0),P,-2.42,.18,0,T); put(cy(.12,.12,1.15,16),CANV,-2.42,.31,-.38,T,HP); [-.75,-.38,0].forEach(z=>put(tor(.123,.008,5,18),RUB,-2.42,.31,z,T)); [.42,.62,.82].forEach(z=>{ add(bx(.32,.44,.16,.03),P2,-2.42,.41,z,T); add(bx(.20,.03,.05),P2,-2.42,.65,z,T); });
  cloth(.50,.62,TEAM,-1.74,.728,.62,T,.03);
  drape(3.4,2.2);
}});
