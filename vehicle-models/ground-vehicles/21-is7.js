// IS-7 (Object 260), Soviet super-heavy tank prototype, 1948: pike nose, side plates bent over the tracks,
// seven steel-rimmed wheels without return rollers, low cast turret, 130 mm S-70 with slotted muzzle brake.
// Axes: +X front, +Y up, +Z right. Units = metres. Modelling helpers shared with the T-90M.
registerVehicle({ id:'is7', nation:'Soviet Union', name:'IS-7', role:'Soviet super-heavy tank prototype (68 t, 1948)', build(K){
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
  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
  }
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
  const G = paint(0x58603f), GS = paint(0x58603f,{flatShading:false}), E = paint(0x525a3a), W = paint(0x4b5238);
  // =====================================================================
  // HULL: 7.3 m, roof 1.62 m, pike nose of two plates meeting on a ridge
  // =====================================================================
  const ROOF=1.62, FY=1.09, mir=a=>[...a,...a.slice().reverse().filter(p=>p[1]).map(([x,z])=>[x,-z])];
  frustum(mir([[2.72,0],[2.5,.95],[-3.12,.95]]), mir([[3.66,0],[3.122,.95],[-3.58,.95]]), .44, FY, G);
  frustum(mir([[3.66,0],[2.72,1.66],[-3.58,1.66]]), mir([[2.2,0],[1.44,1.34],[-3.42,1.34]]), FY, ROOF, G);
  const sz = y => 1.66-(y-FY)*.32/(ROOF-FY);
  // weld beads on the ridge, plate joints and roof
  rod([3.66,FY,0],[2.2,ROOF,0],.012,G); SIDES.forEach(sd=>{ rod([3.66,FY,0],[2.72,FY,sd*1.66],.011,G); rod([2.72,FY,sd*1.66],[1.44,ROOF,sd*1.34],.011,G); rod([2.2,ROOF,0],[1.44,ROOF,sd*1.34],.01,G); rod([1.44,ROOF,sd*1.34],[-3.42,ROOF,sd*1.34],.01,G); });
  rod([3.66,FY,0],[2.72,.46,0],.012,G);
  SIDES.forEach(sd => {
    // spare links and their retaining bar on each upper nose plate
    const P=face([3.66,FY,0],[2.72,FY,sd*1.66],[2.2,ROOF,0]);
    [.62,.78,.94].forEach(x=>{ add(bx(.135,.035,.56),LINK,x,.024,sd*.3,P); add(bx(.05,.07,.03),LINK,x,.055,sd*.3,P); fuse([-.26,.26].map(k=>at(bx(.09,.05,.05),x,.03,sd*.3+k)),LINK,P); });
    [.14,.46].forEach(k=>add(bx(.56,.016,.035),STEEL,.78,.05,sd*k,P)); bolts([[.52,.03,sd*.14],[1.04,.03,sd*.14],[.52,.03,sd*.46],[1.04,.03,sd*.46]],'y',STEEL,P);
    put(tor(.045,.014,8,16),STEEL,1.42,.035,sd*.42,P,0,0,0); put(tor(.045,.014,8,16),STEEL,.3,.035,sd*.52,P);
    hook(3.08,.78,sd*.62,1,G);
    // fender, rounded front mudguard, rear flap
    add(bx(6.3,.014,.34),G,-.45,FY+.004,sd*1.55); add(bx(6.3,.04,.012),G,-.45,FY-.012,sd*1.715);
    { const a=r=>Array.from({length:13},(_,i)=>[3.24+Math.sin(i/12*1.4)*r,.625+Math.cos(i/12*1.4)*r]); extrude([[2.2,1.085],...a(.46),...a(.475).reverse(),[2.2,1.1]],.73,GS,sd*1.355,undefined,0); }
    [2.62,3.2].forEach(x=>add(bx(.025,.012,.7),G,x,1.106,sd*1.355)); put(bx(.016,.2,.64),RUB,3.71,.62,sd*1.355,undefined,0,0,.1);
    put(bx(.018,.42,.66),RUB,-3.62,.88,sd*1.33); add(bx(.08,.012,.7),G,-3.6,FY,sd*1.35);
    light(3.12,1.29,sd*1.36,sd,G,undefined,sd<0); cable([[3.08,1.25,sd*1.36],[2.9,1.12,sd*1.4],[2.62,1.13,sd*1.45],[2.5,1.2,sd*1.5]],.008,RUB,undefined,14);
    // sheet-metal bins shaped to the leaning side plates
    [[1.62,.62],[.72,.62],[-.18,.62],[-1.08,.62]].forEach(([x,l],i)=>{ const a=x+.43,b=x-.43, m=i===2?E:G;
      frustum([[a,sd*1.44],[a,sd*1.715],[b,sd*1.715],[b,sd*1.44]],[[a,sd*1.4],[a,sd*1.6],[b,sd*1.6],[b,sd*1.4]],FY+.01,1.43,m); put(bx(.885,.016,.24),m,x,1.436,sd*1.5,undefined,sd*.06);
      const S=sd*.33; fuse([-.27,.27].map(k=>at(bx(.03,.07,.016),x+k,1.385,sd*1.622,-S)),STEEL); fuse([at(bx(.76,.012,.012),x,1.2,sd*1.682,-S),at(bx(.76,.012,.012),x,1.31,sd*1.645,-S)],m); fuse([-.3,.3].map(k=>at(cy(.01,.01,.08,6),x+k,1.448,sd*1.4,0,0,HP)),STEEL); });
    // armoured box with a forward-firing 7.62 mm gun on the rear fender
    frustum([[-1.62,sd*1.42],[-1.62,sd*1.7],[-2.42,sd*1.7],[-2.42,sd*1.42]],[[-1.7,sd*1.38],[-1.7,sd*1.62],[-2.38,sd*1.62],[-2.38,sd*1.38]],FY+.01,1.4,G); put(cy(.055,.06,.1,16),G,-1.6,1.25,sd*1.55,undefined,0,0,HP); mgun(-1.6,1.25,sd*1.55);
    bolts([[-1.8,1.41,sd*1.42],[-1.8,1.41,sd*1.58],[-2.28,1.41,sd*1.42],[-2.28,1.41,sd*1.58]],'y',STEEL); fuse([at(bx(.5,.012,.03),-2.04,1.4,sd*1.5)],STEEL);
    bin(-2.98,FY+.01,sd*1.57,.92,.25,.27,sd,E);
    // slim recognition line along the bent edge of the side plates
    add(bx(6.24,.045,.012),TEAM,-.45,FY+.032,sd*1.722);
    [1.9,.3,-1.3,-2.6].forEach(x=>grab([x-.12,1.55,sd*(sz(1.55)-.005)],[x+.12,1.55,sd*(sz(1.55)-.005)],[0,.012,sd*.05],STEEL));
    [2.55,1.0,-.6,-2.2,-3.4].forEach(x=>add(bx(.02,.1,.6),G,x,1.04,sd*1.36));
    towCable([[1.2,1.638,sd*1.26],[.6,1.638,sd*1.29],[-.8,1.638,sd*1.3],[-2.0,1.638,sd*1.29],[-3.2,1.64,sd*1.24]]); [.9,-.3,-1.5,-2.7].forEach(x=>add(bx(.03,.04,.07),STEEL,x,ROOF+.012,sd*1.28));
  });
  tools(2.12,1.125,1.53,.05);
  // driver: hatch and three periscopes behind the ridge
  hatch(1.72,ROOF-.005,0,.25,G,undefined,PI*.6); [-.42,0,.42].forEach(a=>scope(1.72+Math.cos(a)*.36,ROOF-.02,Math.sin(a)*.36,a,G,undefined,.12));
  add(bx(.12,.08,.1,.012),G,2.5,1.53,.2); put(cy(.035,.035,.012,14),RUB,2.565,1.54,.2,undefined,0,0,HP);
  // ---------- engine deck ----------
  panel(-2.3,ROOF,0,.72,.5,G); grille(-2.3,ROOF,-.72,.74,.8,12,G); grille(-2.3,ROOF,.72,.74,.8,12,G);
  grille(-3.12,ROOF,-.62,.46,1.1,9,G); grille(-3.12,ROOF,.62,.46,1.1,9,G); panel(-2.78,ROOF,0,.14,2.3,G);
  add(bx(.42,.006,1.0),SOOT,-3.12,ROOF+.011,-.62); add(bx(.42,.006,1.0),SOOT,-3.12,ROOF+.011,.62);
  [[-2.12,0],[-2.52,.1]].forEach(([x,z])=>put(cy(.07,.075,.03,18),G,x,ROOF+.03,z)); [[-2.3,-.16],[-2.3,.16]].forEach(([x,z])=>grab([x-.06,ROOF+.02,z],[x+.06,ROOF+.02,z],[0,.04,0],STEEL));
  [[-2.0,-1.2],[-2.0,1.2],[-3.34,-1.24],[-3.34,1.24]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,ROOF+.03,z,undefined,0,HP));
  // ---------- rear plate: smoke canisters, transmission cover, hooks, tail lamps ----------
  [-.78,.78].forEach(z=>{ put(lathe([[0,-.27],[.16,-.27],[.185,-.255],[.185,-.1],[.192,-.09],[.192,-.07],[.185,-.06],[.185,.255],[.16,.27],[0,.27]],24),E,-3.74,1.34,z,undefined,HP); [-.17,.17].forEach(k=>{ put(tor(.19,.007,5,24),STEEL,-3.74,1.34,z+k); beam([-3.52,1.18,z+k],[-3.8,1.15,z+k],.04,.03,STEEL); }); put(cy(.03,.03,.03,10),STEEL,-3.74,1.34,z+.285,undefined,HP); });
  put(bx(.02,.44,.9,.004),G,-3.455,.86,0,undefined,0,0,.62); bolts([-.4,-.2,0,.2,.4].flatMap(z=>[[-3.565,1.03,z],[-3.33,.7,z]]),'x',STEEL);
  [-.6,.6].forEach(z=>hook(-3.42,.72,z,-1,G)); add(bx(.16,.12,.18,.02),STEEL,-3.5,.92,0); put(tor(.055,.02,8,14),STEEL,-3.62,.92,0,undefined,HP);
  [-1.28,1.28].forEach(z=>{ add(bx(.05,.1,.12,.01),G,-3.6,1.2,z); add(bx(.012,.06,.08),TAIL,-3.63,1.2,z); });
  put(cy(.075,.075,1.0,14),CANV,-3.36,1.73,0,undefined,HP); [-.35,0,.35].forEach(z=>put(tor(.078,.007,5,16),RUB,-3.36,1.73,z));

  const wx=[2.42,1.6,.78,-.04,-.86,-1.68,-2.45];
  runningGear({tz:1.345,tw:.71,pitch:.165,wr:.365,wt:.2,dw:.15,lift:.088,wx,id:[3.08,.63,.3],sp:[-3.05,.66,.3],rr:wx,ry:.812,noroll:true,nodamp:true,sag:.012,wm:W,bolts:12,br:.2,by:.012,ribs:0,steel:true,teeth:14,
    disc:(R,t)=>[[R-.02,t/2-.004],[R-.045,t/2-.004],[R-.06,t/2-.035],[.25,t/2-.045],[.235,t/2+.006],[.16,t/2+.014],[.14,t/2+.03],[.1,t/2+.034],[0,t/2+.034]]});

  // =====================================================================
  // TURRET: one low casting, widest just above the ring
  // =====================================================================
  const T=group(-.1,ROOF,0);
  put(cy(1.2,1.22,.08,48),GAP,0,.03,0,T);
  const TC=casting([[.05,1.16,1.42,1.08],[.12,1.35,1.64,1.23],[.19,1.42,1.74,1.29],[.25,1.42,1.75,1.3],[.32,1.36,1.7,1.25],[.42,1.21,1.54,1.12],[.52,1.0,1.33,.95],[.6,.78,1.1,.76],[.66,.54,.84,.55],[.695,.32,.55,.34],[.71,.12,.25,.13]],2.25);
  TC.mesh(GS,T);
  // casting seam and roof plate weld
  TC.strip(0,PI*2,.243,.257,.005,G,T,90); { const p=Array.from({length:33},(_,i)=>{ const a=i/32*PI*2,x=-.32+Math.cos(a)*.98,z=Math.sin(a)*.72; return [x,TC.top(x,z)+.002,z]; }); cable(p,.008,GS,T,90); }
  // mantlet and 130 mm S-70
  const GN=group(1.02,.37,0,T);
  { const m=put(lathe([[0,-.6],[.16,-.6],[.27,-.54],[.315,-.4],[.33,-.2],[.335,0],[.33,.2],[.315,.4],[.27,.54],[.16,.6],[0,.6]],30),GS,.1,0,0,GN,HP); m.scale.set(1.15,1,1); }
  barrel([[.3,.3],[.3,.42],[.275,.5],[.235,.56],[.215,.7],[.205,.95],[.155,.97],[.15,1.7],[.142,2.4],[.135,2.42],[.125,3.6],[.112,5.7],[.112,5.76],[.14,5.77],[.142,5.8],[.142,6.42],[.13,6.46],[.13,6.5],[.07,6.5],[.066,6.4],[0,6.38]],GS,GN);
  put(cy(.064,.064,.01,20),GAP,6.497,0,0,GN,0,0,HP); ports(5.86,8,.072,.139,GN,.052);
  bolts(Array.from({length:12},(_,i)=>[.71,Math.cos(i*PI/6)*.222,Math.sin(i*PI/6)*.222]),'x',STEEL,GN,.012); [2.41,5.72].forEach((x,i)=>put(cy(i?.118:.155,i?.118:.155,.03,24),STEEL,x,0,0,GN,0,0,HP));
  add(bx(.16,.13,.14,.03),G,.42,.0,.42,GN); mgun(.46,0,.42,GN,.028,.75); [.36,.46].forEach(k=>{ put(cy(.04,.045,.1,14),G,.44,-.03,-k,GN,0,0,HP); mgun(.44,-.03,-k,GN,.015,.3); });
  put(cy(.035,.035,.02,14),GLASS,.465,.13,-.4,GN,0,0,HP);
  // gunner: sight head and hatch (left)
  { const s=TC.seat(.42,-.5,T,.25); add(bx(.34,.16,.24,.02),G,0,.04,0,s); add(bx(.012,.075,.15),GLASS,.172,.07,0,s); add(bx(.38,.012,.27),G,.015,.126,0,s); bolts([[-.12,.135,-.09],[-.12,.135,.09],[.12,.135,-.09],[.12,.135,.09]],'y',STEEL,s,.01); }
  { const s=TC.seat(-.08,-.5,T,.55); hatch(0,-.02,0,.23,G,s,PI); scope(.33,.0,-.06,0,G,s,.12); }
  // commander: cupola with vision blocks (right)
  { const s=TC.seat(-.1,.5,T,.35); put(cy(.33,.36,.16,32),G,0,.02,0,s); hatch(0,.09,0,.25,G,s,PI); for(let i=0;i<8;i++){ const a=i*PI/4; scope(Math.cos(a)*.31,.055,Math.sin(a)*.31,a,G,s,.11); } }
  // two loaders' hatches and the 14.5 mm anti-aircraft mount between them
  [-.44,.44].forEach(z=>{ const s=TC.seat(-.74,z,T,.7); hatch(0,-.02,0,.22,G,s,PI); });
  { const s=TC.seat(-1.12,0,T,.3); put(cy(.17,.19,.06,28),G,0,.01,0,s); put(cy(.055,.08,.34,18),G,0,.18,0,s); add(bx(.2,.05,.16,.01),G,0,.35,0,s); [-.07,.07].forEach(k=>add(bx(.16,.13,.02),G,0,.42,k,s));
    const m=group(.02,.46,0,s); m.rotation.z=.05; m.scale.set(1.28,1.15,1.15); kord(m,G,1); rod([-.05,.1,0],[-.4,.36,0],.016,STEEL,s); }
  // rear-facing 7.62 mm guns in armoured cases on the turret flanks
  SIDES.forEach(sd=>{ const s=TC.surf(sd*2.05,.34,.02).p, g=group(s[0],s[1],s[2],T); g.rotation.y=sd*.16; add(bx(.62,.17,.18,.03),G,0,.02,0,g); put(cy(.045,.05,.08,14),G,-.34,.02,0,g,0,0,HP); const b=group(-.36,.02,0,g); b.rotation.y=PI; mgun(0,0,0,b); bolts([[-.2,.11,0],[.2,.11,0]],'y',STEEL,g);
    // hand rails and lifting eyes
    [[.62,.98],[1.12,1.62]].forEach(([a,b])=>{ const f=t=>TC.surf(sd*t,.36,.055).p, q=t=>TC.surf(sd*t,.36,-.01).p; cable([0,.33,.66,1].map(k=>f(a+(b-a)*k)),.011,STEEL,T,14); [a,(a+b)/2,b].forEach(t=>rod(q(t),f(t),.009,STEEL,T,6)); });
    [.75,2.9].forEach(t=>{ const h=TC.side(sd*t,.45,T); put(tor(.045,.014,6,14),STEEL,.02,0,0,h); }); });
  { const s=TC.seat(.3,.1,T,.5); put(lathe([[.13,0],[.13,.035],[.09,.065],[0,.075]],22),G,0,-.01,0,s); }
  { const s=TC.seat(-.62,.86,T,0); whip(0,-.02,0,1.9,s); } cable([[-.62,.86],[-.75,.7],[-1.05,.62],[-1.25,.3]].map(([x,z])=>[x,TC.top(x,z)+.008,z]),.008,RUB,T,16);
  // recognition cloth lashed on the rear roof, spare-barrel canvas roll beside it
  TC.drape(-1.47,-1.04,-.78,-.2,TEAM,T); [-1.39,-1.12].forEach(x=>cable([-.8,-.6,-.4,-.2,-.14].map(z=>[x,TC.top(x,z)+.022,z]),.006,RUB,T,14));
}});
