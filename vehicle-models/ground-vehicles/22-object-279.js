// Object 279, Soviet heavy tank prototype, 1959: saucer hull of four castings with a sharp rim, four tracks on
// two longitudinal beams, low hemispherical turret, 130 mm M-65 with bore evacuator and slotted brake.
// Axes: +X front, +Y up, +Z right. Units = metres. Modelling helpers shared with the T-90M.
registerVehicle({ id:'object-279', nation:'Soviet Union', name:'Object 279', role:'Soviet four-track heavy tank prototype (60 t, 1959)', build(K){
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
  // smooth cast shape from stacked rings [[x,z],...] at given heights, closed on top
  function loft(rings, ys, mat, par){
    const n = rings[0].length, P=[], U=[], I=[];
    rings.forEach((r,k) => r.forEach(([x,z]) => { P.push(x,ys[k],z); U.push(x+z*.55, ys[k]+z*.9); }));
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, a=k*n+i, b=k*n+j, c=a+n, d=b+n; I.push(a,c,b, b,c,d); }
    const t = rings.length-1, c0 = P.length/3; P.push(0,ys[t],0); U.push(0,ys[t]);
    for(let i=0;i<n;i++) I.push(t*n+i, c0, t*n+(i+1)%n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
    return add(g, mat, 0,0,0, par);
  }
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
    const OFF=.045, wy = c.wr+(c.lift||.082);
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
    const R=c.wr, tw=c.wt||.185, dw=c.dw||.125, inn=c.tw/2+.02, TY=c.steel?LINK:RUB;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe(c.disc ? c.disc(R,tw) : [[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = c.ribs && fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*(c.br||.105), tw/2+(c.by||0), Math.sin(a)*(c.br||.105)); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]],18);
    const teeth=c.teeth||14, gs=new THREE.Shape(), r0=c.sp[2];
    for(let i=0;i<teeth;i++){ const a=i/teeth*PI*2, s=PI/teeth; [[-.62,r0-.035],[-.3,r0+.05],[.3,r0+.05],[.62,r0-.035]].forEach(([k,r],j)=>{ const q=a+k*s; (i||j)?gs.lineTo(Math.cos(q)*r,Math.sin(q)*r):gs.moveTo(Math.cos(q)*r,Math.sin(q)*r); }); }
    for(let i=0;i<7;i++){ const a=i/7*PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r0*.66,Math.sin(a)*r0*.66,.036,0,PI*2,true); gs.holes.push(h); }
    const gearG = new THREE.ExtrudeGeometry(gs,{depth:.035,bevelEnabled:false,curveSegments:8}); gearG.translate(0,0,-.0175);
    const sHubG = lathe([[r0*.86,-.02],[r0*.8,.0],[.17,.03],[.15,.075],[.11,.095],[.105,.115],[0,.12]],20);
    const ir=c.id[2], idG = lathe([[ir-.03,-.045],[ir,-.045],[ir,.045],[ir-.03,.045],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    (c.units||SIDES.map(k=>[k*c.tz,k])).forEach(([z,sd]) => {
      const face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,TY,x,wy,z+sd*dw,undefined,face); put(tyreG,TY,x,wy,z-sd*dw,undefined,face);
        put(discG,c.wm,x,wy,z+sd*dw,undefined,face); put(backG,c.wm,x,wy,z-sd*dw,undefined,face); put(discG,c.wm,x,wy,z-sd*dw,undefined,face);
        if(ribG) put(ribG,c.wm,x,wy,z+sd*dw,undefined,face); put(hubG,c.wm,x,wy,z+sd*(dw+tw/2+.0075),undefined,face); put(boltG,STEEL,x,wy,z+sd*dw,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*(inn-.1),undefined,HP);
        beam([x,wy,z-sd*inn],[x+.27,wy+.16,z-sd*inn],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*(inn+.01),undefined,HP);
        if(!c.nodamp&&(i<2||i===5)) rod([x+.03,wy+.05,z-sd*(inn+.08)],[x+.33,wy+.42,z-sd*(inn+.08)],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*inn,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*inn],[c.id[0]-.3,c.id[1]+.06,z-sd*inn],.11,.07,c.wm);
      if(!c.noroll) c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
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
  // cast armour: stacked superellipse sections [y, front, rear, half-width]. gives surface points, normals and seats for fittings
  function casting(L, e, seg=64){
    const se=(c,k)=>Math.sign(c)*Math.pow(Math.abs(c),2/k);
    const prof=y=>{ if(y<=L[0][0]) return L[0]; for(let i=1;i<L.length;i++) if(y<=L[i][0]){ const A=L[i-1],B=L[i],t=(y-A[0])/(B[0]-A[0]); return A.map((v,k)=>v+(B[k]-v)*t); } return L[L.length-1]; };
    const pt=(th,p)=>{ const c=Math.cos(th), s=Math.sin(th); return [se(c,e)*(c>0?p[1]:p[2]), se(s,e)*p[3]]; };
    const wide=L.reduce((a,b)=>b[3]>=a[3]?b:a)[0], yt=L[L.length-1][0];
    const top=(x,z)=>{ let a=wide,b=yt; for(let i=0;i<22;i++){ const m=(a+b)/2,p=prof(m), k=Math.pow(Math.abs(x)/(x>0?p[1]:p[2]),e)+Math.pow(Math.abs(z)/p[3],e); if(k<1) a=m; else b=m; } return a; };
    const seat=(x,z,par,k=1)=>{ const d=.06, n=V((top(x-d,z)-top(x+d,z))*k,2*d,(top(x,z-d)-top(x,z+d))*k).normalize(), g=group(x,top(x,z),z,par); g.quaternion.setFromUnitVectors(V(0,1,0),n); return g; };
    const surf=(th,y,off=0)=>{ const p=pt(th,prof(y)), a=pt(th-.01,prof(y)), b=pt(th+.01,prof(y)); let nx=b[1]-a[1], nz=a[0]-b[0]; const l=Math.hypot(nx,nz); nx/=l; nz/=l;
      const u=pt(th,prof(y-.02)), w=pt(th,prof(y+.02)), tilt=Math.atan2(-((w[0]-u[0])*nx+(w[1]-u[1])*nz),.04); return {p:[p[0]+nx*off*Math.cos(tilt), y+off*Math.sin(tilt), p[1]+nz*off*Math.cos(tilt)], nx, nz, tilt}; };
    // side seat: local +x outward, +y up the surface, +z along the flank
    const side=(th,y,par,off=0)=>{ const s=surf(th,y,off), g=group(s.p[0],s.p[1],s.p[2],par); g.rotation.order='YZX'; g.rotation.y=Math.atan2(-s.nz,s.nx); g.rotation.z=s.tilt; return g; };
    const mesh=(mat,par)=>loft(L.map(p=>Array.from({length:seg},(_,i)=>pt(i/seg*PI*2,p))), L.map(p=>p[0]), mat, par);
    function grid(nu,nv,f,mat,par){ const P=[],U=[],I=[]; for(let i=0;i<=nu;i++) for(let j=0;j<=nv;j++){ const q=f(i/nu,j/nv); P.push(...q); U.push(q[0]+q[2]*.7,q[1]); }
      for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ const a=i*(nv+1)+j,b=a+1,c=a+nv+1,d=c+1; I.push(a,b,c,b,d,c); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals(); return add(g,mat,0,0,0,par); }
    const strip=(t0,t1,y0,y1,off,mat,par,n=60)=>grid(n,1,(u,v)=>surf(t0+(t1-t0)*u,y0+(y1-y0)*v,off).p,mat,par);
    const drape=(x0,x1,z0,z1,mat,par,off=.014)=>grid(16,12,(u,v)=>{ const x=x0+(x1-x0)*u+.01*Math.sin(v*17), z=z0+(z1-z0)*v+.01*Math.sin(u*13); return [x,top(x,z)+off+.004*Math.sin(u*21+v*9),z]; },mat,par);
    return {top,seat,surf,side,mesh,strip,drape,prof};
  }
  // flat armour plate frame: +x from a to b, +y = plate normal
  function face(a,b,c){ const A=V(...a), u=V(...b).sub(A).normalize(), n=u.clone().cross(V(...c).sub(A)).normalize(); if(n.y<0) n.negate();
    const g=group(...a); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,n,u.clone().cross(n))); return g; }
  // turned gun tube along +x from [radius, x] stations
  const barrel = (pts,mat,par,s=26) => put(lathe(pts,s),mat,0,0,0,par,0,0,-HP);
  // slotted muzzle brake openings: rings of narrow ports either side of the tube
  function ports(x0,n,dx,r,par,len=.05){ const l=[]; for(let i=0;i<n;i++) for(let k=0;k<10;k++){ const a=(k<5?0:PI)+((k%5)-2)*.46, m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x0+i*dx,0,r)); l.push({g:bx(dx*.42,len,.012),m}); } fuse(l,GAP,par); }
  // belt-fed medium machine gun barrel in its armoured sleeve, along +x
  const mgun = (x,y,z,par,r=.02,L=.42) => { put(cy(r*1.7,r*1.9,L*.45,14),STEEL,x+L*.22,y,z,par,0,0,-HP); put(cy(r,r,L,12),STEEL,x+L*.5,y,z,par,0,0,-HP); put(cy(r*1.3,r*.9,.05,12),DARK,x+L,y,z,par,0,0,HP); };
  const G = paint(0x545d3d), GS = paint(0x545d3d,{flatShading:false}), E = paint(0x4e5738), W = paint(0x485036);
  // =====================================================================
  // HULL SHELL: rim at 1.10 m, thin upper slopes, underside drawn in above the tracks
  // =====================================================================
  const DECK=1.62;
  const H=casting([[.87,.6,.6,.3],[.875,2.86,2.8,1.42],[.93,3.05,3.0,1.52],[1.02,3.3,3.28,1.645],[1.075,3.405,3.38,1.695],[1.1,3.42,3.4,1.7],[1.125,3.4,3.38,1.69],[1.18,3.27,3.29,1.625],[1.27,3.02,3.14,1.51],[1.38,2.68,2.98,1.37],[1.49,2.3,2.84,1.23],[1.57,1.98,2.74,1.12],[1.605,1.8,2.68,1.05],[1.62,1.55,2.55,.95],[DECK+.001,.4,.4,.3]],3.0,112);
  H.mesh(GS);
  // joints between the four castings and the edge of the bolted-on thin screens
  const over = (x,r,m)=>{ let zm=1.7; while(H.top(x,zm)<1.115&&zm>.2) zm-=.01; cable(Array.from({length:33},(_,i)=>{ const z=-zm+2*zm*i/32; return [x,H.top(x,z)+.001,z]; }),r,m,undefined,90); };
  over(1.42,.009,GS); over(-1.3,.009,GS);
  H.strip(0,PI*2,1.268,1.278,.004,GS,undefined,120); H.strip(0,PI*2,1.255,1.268,.002,GAP,undefined,120);
  SIDES.forEach(sd => {
    for(let i=0;i<15;i++){ const s=H.side(sd*(.22+i*.194),1.185,undefined,.001); add(bx(.004,.13,.009),GAP,0,0,0,s); }
    const p=[]; for(let i=0;i<34;i++){ const s=H.surf(sd*(.14+i*.087),1.232,.0).p; p.push(at(cy(.012,.012,.02,6),s[0],s[1],s[2])); } fuse(p,STEEL);
    // slim recognition line just above the rim
    H.strip(sd>0?.42:-2.72,sd>0?2.72:-.42,1.128,1.16,.006,TEAM,undefined,80);
  });

  // ---------- driver's station ----------
  hatch(1.72,1.575,0,.25,G,undefined,PI*.6); [-.5,0,.5].forEach(a=>{ const x=1.72+Math.cos(a)*.37, z=Math.sin(a)*.37; scope(x,H.top(x,z)-.015,z,a,G,undefined,.12); });
  // lamps in guards, standing on the front slope
  SIDES.forEach(sd=>{ const x=2.62,z=sd*.92,y=H.top(x,z); light(x,y+.17,z,sd,G,undefined,sd<0); add(bx(.12,.03,.24),G,x-.01,y+.015,z); cable([[x-.05,y+.1,z],[x-.2,H.top(x-.2,z)+.01,z],[x-.45,H.top(x-.45,z*.95)+.01,z*.95]],.008,RUB,undefined,14);
    const s=H.side(sd*.95,1.33); add(bx(.06,.05,.09,.01),G,.02,0,0,s); add(bx(.01,.03,.06),LAMP,.055,0,0,s);
    // towing eyes front and rear, lifting rings
    [.17,PI-.17].forEach(t=>{ const h=H.side(sd*t,1.02); add(bx(.1,.12,.1,.015),G,.03,-.02,0,h); put(tor(.05,.018,8,14),STEEL,.1,-.03,0,h,0,0,.4); });
    [.75,2.55].forEach(t=>{ const h=H.side(sd*t,1.46); put(tor(.042,.013,6,14),STEEL,.02,0,0,h); });
    // hand rails for climbing aboard
    [1.0,1.75,2.2].forEach(a=>{ const f=t=>H.surf(sd*t,1.4,.055).p, q=t=>H.surf(sd*t,1.4,-.005).p, b=a+.18; cable([0,.33,.66,1].map(k=>f(a+(b-a)*k)),.01,STEEL,undefined,10); [a,b].forEach(t=>rod(q(t),f(t),.009,STEEL,undefined,6)); });
    // tow cable round each flank
    { const P=[]; for(let i=0;i<=18;i++) P.push(H.surf(sd*(.72+i*.098),1.325,.02).p); towCable(P); [1,5,9,13,17].forEach(i=>{ const h=H.side(sd*(.72+i*.098),1.325); add(bx(.045,.055,.03),STEEL,.012,0,0,h); }); }
    const t=H.side(sd*2.42,1.17); add(bx(.03,.09,.11,.01),G,.012,.02,0,t); add(bx(.01,.055,.075),TAIL,.03,.02,0,t);
  });
  // spare links on the nose
  [-.36,.36].forEach(z=>{ const s=H.seat(2.62,z); [-.15,0,.15].forEach(x=>{ add(bx(.125,.032,.46),LINK,x,.018,0,s); add(bx(.05,.06,.028),LINK,x,.045,0,s); }); [-.15,.15].forEach(k=>add(bx(.46,.014,.03),STEEL,0,.042,k,s)); });
  // shovel, axe and crowbar strapped along the right shoulder; canvas roll on the left
  { const s=H.seat(.42,1.29); rod([-.5,.03,0],[.3,.03,0],.017,WOOD,s); put(bx(.25,.01,.18),STEEL,.42,.022,0,s); rod([-.5,.025,.13],[.45,.025,.13],.013,STEEL,s); [-.35,.1].forEach(k=>add(bx(.03,.035,.24),STEEL,k,.02,.05,s)); }

  // ---------- engine deck ----------
  panel(-1.36,DECK-.002,0,.12,1.7,G); grille(-1.7,DECK-.002,-.44,.46,.8,9,G); grille(-1.7,DECK-.002,.44,.46,.8,9,G); grille(-2.2,DECK-.004,0,.42,1.16,8,G);
  add(bx(.38,.005,1.05),SOOT,-2.2,DECK+.008,0);
  [[-1.36,-.6],[-1.36,.6],[-1.96,.72],[-1.96,-.72]].forEach(([x,z])=>put(cy(.065,.07,.03,18),G,x,H.top(x,z)+.012,z)); [-.3,.3].forEach(z=>grab([-1.36,DECK+.015,z-.06],[-1.36,DECK+.015,z+.06],[0,.035,0],STEEL));
  // exhaust outlets on the stern slope, sooted, with an access plate between them
  SIDES.forEach(sd=>{ const s=H.side(PI-sd*.3,1.4); add(bx(.09,.17,.42,.012),G,.02,0,0,s); add(bx(.012,.11,.34),SOOT,.063,0,0,s); fuse([0,1,2,3,4].map(i=>at(bx(.03,.11,.012),.068,0,-.13+i*.065)),SOOT,s); });
  { const s=H.side(PI,1.4); add(bx(.014,.2,.3),G,.006,0,0,s); bolts([[.014,.08,-.12],[.014,.08,.12],[.014,-.08,-.12],[.014,-.08,.12]],'x',STEEL,s); }
  { const s=H.seat(-2.62,0); put(cy(.08,.08,.95,16),CANV,0,.085,0,s,HP); [-.32,0,.32].forEach(z=>put(tor(.083,.007,5,16),RUB,0,.085,z,s)); }

  // ---------- four tracks on two hollow beams ----------
  SIDES.forEach(sd=>{ add(bx(5.0,.34,.13,.02),G,0,.5,sd*.93); bolts(row(-2.2,2.2,12,x=>[x,.62,sd*.93]),'z',STEEL); add(bx(.5,.3,.16),G,1.6,.76,sd*.93); add(bx(.5,.3,.16),G,-1.6,.76,sd*.93); });
  add(bx(4.7,.34,.5,.03),G,0,.72,0);
  const wx=[1.86,1.12,.38,-.36,-1.1,-1.84];
  runningGear({units:[[1.285,1],[.575,-1],[-1.285,-1],[-.575,1]],tw:.56,pitch:.137,lift:.086,wr:.28,wt:.17,dw:.115,wx,id:[2.47,.48,.275],sp:[-2.45,.51,.275],rr:[1.49,.01,-1.47],ry:.755,rin:.05,sag:.02,nodamp:true,wm:W,bolts:8,br:.105,ribs:0,teeth:13});

  // =====================================================================
  // TURRET: flattened hemispherical casting
  // =====================================================================
  const T=group(.12,DECK,0);
  put(cy(1.14,1.16,.08,48),GAP,0,.02,0,T);
  const TC=casting([[.03,1.12,1.12,1.06],[.09,1.29,1.29,1.2],[.16,1.36,1.36,1.27],[.24,1.35,1.35,1.26],[.35,1.25,1.26,1.18],[.46,1.07,1.09,1.02],[.55,.84,.87,.82],[.61,.6,.63,.6],[.645,.36,.38,.36],[.655,.12,.13,.12]],2.08);
  TC.mesh(GS,T); TC.strip(0,PI*2,.2,.212,.004,GS,T,90);
  cable(Array.from({length:33},(_,i)=>{ const a=i/32*PI*2,x=-.12+Math.cos(a)*.86,z=Math.sin(a)*.78; return [x,TC.top(x,z)+.002,z]; }),.007,GS,T,90);
  // mantlet, canvas boot and 130 mm M-65
  const GN=group(1.0,.33,0,T);
  { const m=put(lathe([[0,-.42],[.14,-.42],[.24,-.37],[.275,-.24],[.285,0],[.275,.24],[.24,.37],[.14,.42],[0,.42]],28),GS,.06,0,0,GN,HP); m.scale.set(1.2,1,1); }
  barrel([[.27,.2],[.27,.34],[.25,.36],[.26,.4],[.235,.43],[.245,.47],[.215,.5],[.22,.54],[.18,.57]],CANV,GN,24);
  barrel([[.165,.5],[.16,.62],[.135,.65],[.13,1.6],[.12,2.95],[.12,2.97],[.15,3.02],[.155,3.05],[.155,3.68],[.15,3.72],[.112,3.78],[.105,4.9],[.105,4.98],[.128,5.0],[.13,5.03],[.13,5.62],[.12,5.66],[.12,5.69],[.068,5.69],[.066,5.6],[0,5.58]],GS,GN);
  put(cy(.064,.064,.01,20),GAP,5.687,0,0,GN,0,0,HP); ports(5.09,7,.072,.127,GN,.046); [1.6,4.94].forEach((x,i)=>put(cy(i?.112:.137,i?.112:.137,.03,24),STEEL,x,0,0,GN,0,0,HP)); [3.09,3.64].forEach(x=>put(cy(.158,.158,.02,24),STEEL,x,0,0,GN,0,0,HP));
  add(bx(.14,.13,.13,.025),G,.32,.02,.3,GN); mgun(.36,.02,.3,GN,.026,.72);                       // coaxial 14.5 mm
  // infra-red searchlight on the mantlet's left, sight heads on the roof
  add(bx(.2,.05,.05),STEEL,.3,.1,-.36,GN); put(lathe([[0,-.09],[.09,-.085],[.125,-.03],[.13,.05],[.122,.055]],22),G,.42,.12,-.42,GN,0,0,-HP); put(cy(.12,.12,.012,22),GLASS,.462,.12,-.42,GN,0,0,HP);
  [[.55,-.44,.36,.24],[.5,.4,.26,.2]].forEach(([x,z,l,w],i)=>{ const s=TC.seat(x,z,T,.2); add(bx(l,.17,w,.02),G,0,.045,0,s); add(bx(.012,.08,w*.66),GLASS,l/2+.002,.075,0,s); add(bx(l+.04,.012,w+.03),G,.015,.136,0,s); bolts([[-.09,.145,-.07],[-.09,.145,.07],[.09,.145,-.07],[.09,.145,.07]],'y',STEEL,s,.01); });
  // commander's cupola (left), loader's hatch with mount ring (right)
  { const s=TC.seat(-.12,-.46,T,.35); put(cy(.33,.36,.15,32),G,0,.02,0,s); hatch(0,.085,0,.25,G,s,PI); for(let i=0;i<8;i++){ const a=i*PI/4; scope(Math.cos(a)*.31,.05,Math.sin(a)*.31,a,G,s,.11); }
    add(bx(.04,.05,.1),STEEL,.35,.14,.0,s); put(lathe([[0,-.05],[.06,-.045],[.078,0],[.075,.04]],18),G,.4,.19,0,s,0,0,-HP); put(cy(.07,.07,.01,18),GLASS,.435,.19,0,s,0,0,HP); }
  { const s=TC.seat(-.2,.48,T,.5); hatch(0,-.02,0,.25,G,s,PI); scope(.36,-.01,.04,0,G,s,.12); }
  // roof ventilator, aerial, ejection port, case hatch
  { const s=TC.seat(-.72,.02,T,.6); put(lathe([[.14,0],[.14,.035],[.1,.07],[0,.082]],22),G,0,-.01,0,s); }
  { const s=TC.seat(-.72,.66,T,0); whip(0,-.02,0,1.9,s); } cable([[-.72,.66],[-.62,.45],[-.66,.2]].map(([x,z])=>[x,TC.top(x,z)+.008,z]),.008,RUB,T,14);
  { const s=TC.seat(-1.0,.22,T,.95); put(cy(.13,.135,.02,24),G,0,.006,0,s); grab([-.05,.015,0],[.05,.015,0],[0,.03,0],STEEL,s); }
  SIDES.forEach(sd=>{ [[.7,1.05],[1.2,1.65],[1.95,2.4]].forEach(([a,b])=>{ const f=t=>TC.surf(sd*t,.33,.055).p, q=t=>TC.surf(sd*t,.33,-.01).p; cable([0,.33,.66,1].map(k=>f(a+(b-a)*k)),.011,STEEL,T,14); [a,(a+b)/2,b].forEach(t=>rod(q(t),f(t),.009,STEEL,T,6)); });
    [.72,2.12].forEach(t=>{ const h=TC.side(sd*t,.43,T); put(tor(.045,.014,6,14),STEEL,.02,0,0,h); }); });
  TC.drape(-1.02,-.58,-.74,-.2,TEAM,T); [-.94,-.66].forEach(x=>cable([-.77,-.6,-.4,-.2,-.14].map(z=>[x,TC.top(x,z)+.022,z]),.006,RUB,T,14));
}});
