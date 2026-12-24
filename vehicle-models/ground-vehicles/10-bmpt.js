// BMPT Terminator: tank support vehicle on a T-90 chassis, twin 30 mm cannon and four missiles.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'bmpt', nation:'Russia', name:'BMPT Terminator', role:'Tank support fighting vehicle', build(K){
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
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[5],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...c.id), spr = C(...c.sp);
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
        if(i<2||i===5) rod([x+.03,wy+.05,z-sd*.27],[x+.33,wy+.42,z-sd*.27],.035,STEEL,undefined,10);  // damper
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
  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  function sosna(x,y,z,G,T){ const g=group(x,y,z,T); add(bx(.5,.34,.4,.018),G,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),G,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),G,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),G,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
  // soft-edged three-tone scheme, drawn small and enlarged so the patch edges feather, then projected from world space
  const camoTex = (() => { const n=128, a=document.createElement('canvas'); a.width=a.height=n; const g=a.getContext('2d'); let s=90017; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    g.fillStyle='#464d34'; g.fillRect(0,0,n,n);
    [['#6a6144',7,9,17],['#33372a',9,8,16]].forEach(([c,k,lo,hi])=>{ g.fillStyle=c; for(let i=0;i<k;i++){ const x=r()*n,y=r()*n,R=lo+r()*(hi-lo),t=r()*3, P=Array.from({length:14},(_,j)=>{ const q=j/14*PI*2, d=R*(.7+r()*.5); return [Math.cos(q)*d*1.7,Math.sin(q)*d*.75]; });
      [-n,0,n].forEach(ox=>[-n,0,n].forEach(oy=>{ g.save(); g.translate(x+ox,y+oy); g.rotate(t); g.beginPath(); P.forEach((p,j)=>{ const q=P[(j+1)%14], mx=(p[0]+q[0])/2, my=(p[1]+q[1])/2; j?g.quadraticCurveTo(p[0],p[1],mx,my):g.moveTo(mx,my); }); g.closePath(); g.fill(); g.restore(); })); } });
    const b=document.createElement('canvas'); b.width=b.height=512; const h=b.getContext('2d'); h.imageSmoothingEnabled=true; h.drawImage(a,0,0,512,512);
    const t=new THREE.CanvasTexture(b); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), E = G, P1 = paint(0x4f5738), W = paint(0x474f35);
  // =====================================================================
  // HULL (T-90A chassis): 6.7 m tub, 22 degree glacis, fenders with fuel cells on the right and bins on the left
  // =====================================================================
  const DECK=1.40, GX=2.18, SL=.4, GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL;
  extrude([[-3.33,.66],[-3.2,.49],[2.72,.49],[3.34,.9],[3.34,.925],[2.2,1.375],[-3.33,1.375]],2.16,G,0,undefined,.012);
  extrude([[-3.34,1.06],[3.03,1.06],[GX,DECK],[-3.34,DECK]],2.62,G,0,undefined,.01);
  SIDES.forEach(sd => {
    extrude([[-3.42,1.1],[3.0,1.1],[3.0,1.114],[-3.42,1.114]],.5,G,sd*1.53,undefined,0);
    extrude([[2.98,1.1],[3.3,1.045],[3.43,.96],[3.44,.97],[3.3,1.06],[2.98,1.114]],.68,G,sd*1.44,undefined,0);
    add(bx(6.42,.035,.012),G,-.21,1.095,sd*1.778);
    [2.6,1.3,0,-1.3,-2.6].forEach(x=>add(bx(.02,.1,.4),G,x,1.05,sd*1.5));                   // fender brackets
    put(bx(.02,.32,.62),RUB,3.43,.82,sd*1.43,undefined,0,0,.12); put(bx(.02,.4,.6),RUB,-3.42,.9,sd*1.42);
    bolts(row(1.16,1.7,6,z=>[3.44,.95,sd*z]),'x',STEEL);
  });
  // weld beads
  fuse([at(bx(.014,.012,2.6),GX,DECK+.002,0),at(bx(.014,.014,2.14),3.35,.915,0),at(bx(5.4,.012,.014),-.55,DECK,1.31),at(bx(5.4,.012,.014),-.55,DECK,-1.31)],G);
  // self-entrenching blade folded under the nose with its struts
  put(bx(.03,.42,2.08,.01),G,3.2,.7,0,undefined,0,0,-.98); put(bx(.05,.05,2.1),STEEL,3.02,.575,0,undefined,0,0,-.98);
  [-.7,0,.7].forEach(z=>put(bx(.05,.36,.05),G,3.225,.69,z,undefined,0,0,-.98));
  [-.78,.78].forEach(z=>hook(3.38,.94,z,1,G));
  // driver: hatch, wide periscope and splash strip
  hatch(1.82,DECK-.005,0,.27,G,undefined,PI*.75);
  put(bx(.2,.1,.4,.02),G,2.27,DECK-.01,0,undefined,0,0,-GA*.6); put(bx(.015,.055,.32),GLASS,2.375,DECK-.035,0,undefined,0,0,-GA*.6);
  const GLc = group(GX,DECK,0); GLc.rotation.z=-GA;         // glacis frame: +x down the slope, +y plate normal
  SIDES.forEach(sd => light(2.86,glY(2.86)+.19,sd*1.13,sd,G,undefined,sd<0));

  // ---------- engine deck ----------
  panel(-1.32,DECK,-.62,.72,.92,G); panel(-1.32,DECK,.5,.72,1.1,G);
  grille(-2.06,DECK,0,.5,2.1,11,G); grille(-2.9,DECK,0,.62,2.1,13,G);
  panel(-2.48,DECK,-.55,.26,.95,G); panel(-2.48,DECK,.55,.26,.95,G);
  [[-1.2,-.7],[-1.45,.75],[-1.2,.25]].forEach(([x,z])=>put(cy(.07,.075,.03,18),G,x,DECK+.03,z));
  [[-1.55,-.35],[-1.1,.75],[-1.55,.3]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL));
  [[-.8,-1.2],[-.8,1.2],[-3.26,-1.2],[-3.26,1.2]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,z,undefined,0,HP));
  // exhaust: ribbed outlet on the left fender, sooted
  add(bx(.62,.24,.42,.02),G,-2.1,1.235,-1.52); add(bx(.54,.17,.02),SOOT,-2.1,1.235,-1.735);
  for(let i=0;i<7;i++) put(bx(.02,.17,.035),SOOT,-2.34+i*.08,1.235,-1.745,undefined,0,.5);
  add(bx(.6,.008,.4),SOOT,-2.1,1.358,-1.52); for(let i=0;i<6;i++) add(bx(.02,.02,.38),SOOT,-2.33+i*.092,1.365,-1.52);
  // left fender bins, right fender fuel cells with their pipe
  [[.52,.86],[-.4,.86],[-1.28,.8],[-2.86,.78]].forEach(([x,l],i)=>bin(x,1.114,-1.53,l,i>2?.21:.225,.37,-1,i===1?E:G));
  [[.48,.94],[-.5,.94]].forEach(([x,l])=>cell(x,1.114,1.53,l,.225,.37,1,G));
  bin(-1.4,1.114,1.53,.76,.23,.37,1,G); bin(-2.3,1.114,1.53,.9,.2,.37,1,E);
  tools(-3.0,1.115,1.52,0);
  // tow cables along the hull edges
  SIDES.forEach(sd=>{ towCable([[2.35,1.37,sd*1.2],[1.6,1.418,sd*1.24],[.7,1.418,sd*1.27],[-.4,1.418,sd*1.27],[-1.6,1.418,sd*1.24],[-2.6,1.425,sd*1.25],[-3.2,1.42,sd*1.2]]); [1.5,.2,-1.6,-2.55].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,sd*1.255)); });

  // ---------- rear plate ----------
  put(cy(.1,.108,2.7,14),WOOD,-3.46,.86,0,undefined,HP); [-.95,.95].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-3.46,.86,z); add(bx(.1,.05,.05),STEEL,-3.36,.8,z); });
  [-1.2,1.2].forEach(z=>{ add(bx(.05,.1,.12,.01),G,-3.36,1.22,z); add(bx(.012,.06,.08),TAIL,-3.392,1.22,z); });
  [-.75,.75].forEach(z=>hook(-3.37,.68,z,-1,G)); for(let i=0;i<4;i++) add(bx(.05,.055,.5,.01),LINK,-3.36,1.0+i*.07,0);
  bolts(row(-1.0,1.0,12,z=>[-3.345,1.34,z]),'x',STEEL);

  runningGear({tz:1.395,tw:.58,pitch:.137,wr:.375,wx:[2.2,1.36,.5,-.36,-1.22,-2.07],id:[2.98,.62,.25],sp:[-2.92,.66,.29],rr:[1.55,.05,-1.5],ry:.915,rin:.08,sag:.028,wm:W,bolts:10,ribs:8});
  // glacis: Relikt plates in two rows, split round the driver's periscope, plus V splash strip
  [[.16,.36,.4],[.42,.86,.42],[.9,1.2,.29]].forEach(([a,b,w],r)=>{ const zs=r===0?[-1.0,-.57,.57,1.0]:[-1.0,-.6,-.2,.2,.6,1.0]; zs.forEach(z=>{ if(r===2&&Math.abs(z)===1.0) return; const l=b-a;
    add(bx(+l.toFixed(3),.07,.385,.014),(r+Math.round(z*5))%3?G:E,(a+b)/2,.04,z,GLc); bolts([[a+.05,.078,z-.15],[a+.05,.078,z+.15],[b-.05,.078,z-.15],[b-.05,.078,z+.15]],'y',STEEL,GLc); }); });
  // ---------- side skirts: armour boxes forward, fabric-backed plates amidships, slat screen at the engine ----------
  SIDES.forEach(sd=>{ const z=sd*1.785;
    for(let i=0;i<5;i++){ const x=2.62-i*.68; add(bx(.665,.5,.03,.008),G,x,.83,z); [-.165,.165].forEach(k=>{ add(bx(.315,.44,.085,.014),i===1?E:G,x+k,.84,z+sd*.055); add(bx(.25,.012,.006),GAP,x+k,.7,z+sd*.099); grab([x+k-.05,.93,z+sd*.097],[x+k+.05,.93,z+sd*.097],[0,0,sd*.02],STEEL); bolts([[x+k-.13,1.03,z+sd*.1],[x+k+.13,1.03,z+sd*.1],[x+k-.13,.65,z+sd*.1],[x+k+.13,.65,z+sd*.1]],'z',STEEL); }); add(bx(.64,.1,.014),RUB,x,.55,z-sd*.004); }
    for(let i=0;i<1;i++){ const x=-.78-i*.66; add(bx(.645,.52,.022,.006),i%2?G:E,x,.82,z); add(bx(.63,.1,.014),RUB,x,.53,z-sd*.004); fuse([-.2,.2].map(k=>at(bx(.02,.46,.012),x+k,.82,z+sd*.014)),G); bolts(row(-.27,.27,4,v=>[x+v,1.04,z+sd*.016]),'z',STEEL); put(cy(.014,.014,.2,8),STEEL,x,1.085,z+sd*.012,undefined,0,0,HP); }
    slat([-1.14,z+sd*.03],[-3.36,z+sd*.03],.5,1.07,10,6,G); [-1.2,-1.9,-2.6,-3.2].forEach(x=>add(bx(.04,.04,.1),STEEL,x,1.08,z-sd*.0));
    add(bx(6.3,.05,.012),TEAM,-.2,1.096,sd*1.8);
  });

  // bow gunners' sponsons: armoured boxes over the tracks with a 30 mm grenade launcher in each
  SIDES.forEach(sd=>{ const z=sd*1.54;
    extrude([[1.0,1.114],[2.5,1.114],[2.5,1.3],[2.22,1.56],[1.0,1.56]],.44,G,z,undefined,.01);
    const g=group(2.44,1.36,z); g.rotation.z=.04; add(bx(.22,.17,.24,.02),G,-.02,0,0,g); put(cy(.05,.055,.12,18),STEEL,.12,0,0,g,0,0,-HP); put(cy(.024,.026,.3,14),STEEL,.3,0,0,g,0,0,-HP); put(cy(.034,.034,.05,14),STEEL,.44,0,0,g,0,0,HP); put(cy(.018,.018,.006,12),GAP,.467,0,0,g,0,0,HP);
    hatch(1.38,1.56,sd*1.5,.17,G,undefined,PI); scope(1.8,1.555,sd*1.56,0,G,undefined,.15); scope(1.68,1.555,sd*1.4,0,G,undefined,.1);
    bolts(row(1.1,2.15,7,x=>[x,1.53,z+sd*.224]).concat(row(1.1,2.4,8,x=>[x,1.15,z+sd*.224])),'z',STEEL); add(bx(.012,.4,.008),G,1.62,1.33,z+sd*.223); grab([1.25,1.4,z+sd*.22],[1.45,1.4,z+sd*.22],[0,0,sd*.03],STEEL); });
  // slat screen across the stern and round the engine deck corners
  slat([-3.72,-1.5],[-3.72,1.5],.62,1.3,12,7,G); [-1.4,-.5,.5,1.4].forEach(z=>[.75,1.24].forEach(y=>rod([-3.34,y,z*.74],[-3.72,y,z],.014,STEEL)));

  // =====================================================================
  // TURRET: low armoured platform, twin 30 mm cannon on a raised cradle, two missile boxes a side
  // =====================================================================
  const T=group(.05,DECK,0), RF=.56;
  put(cy(1.1,1.12,.07,40),G,0,.03,0,T); put(cy(1.07,1.07,.09,40),GAP,0,.04,0,T);
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  frustum(mir([[1.0,.46],[.55,1.04],[-1.0,1.1],[-1.3,.86]]),mir([[.86,.42],[.44,.94],[-.94,1.0],[-1.22,.78]]),.08,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], A=[1.55,.36],B=[.62,1.3],a=[.9,.36],bq=[.34,.96];
    [[0,.325],[.34,.66],[.675,1]].forEach(([s,t],i)=>wedge(f(L2(a,bq,s)),f(L2(a,bq,t)),f(L2(A,B,s)),f(L2(A,B,t)),.08,.27,.54,.7,.42,i===1?E:G,T));
    [.28,-.1,-.48,-.86].forEach((x,i)=>{ put(bx(.365,.36,.11,.014),i%2?G:E,x,.31,sd*1.13,T,sd*-.14); bolts([[x-.14,.45,sd*1.17],[x+.14,.45,sd*1.17],[x-.14,.17,sd*1.21],[x+.14,.17,sd*1.21]],'z',STEEL,T); });
    smoke(-1.06,.42,sd*1.08,sd*1.0,6,1,G,T); });
  // gun cradle: two side cheeks, trunnion, the pair of 2A42s with ribbed roots and muzzle brakes
  SIDES.forEach(sd=>{ extrude([[-.5,RF-.01],[.42,RF-.01],[.3,RF+.44],[-.32,RF+.44]],.05,G,sd*.36,T,.008); put(cy(.09,.09,.05,20),P1,.05,RF+.26,sd*.4,T,HP); bolts(Array.from({length:6},(_,i)=>[.05+Math.cos(i*PI/3)*.065,RF+.26+Math.sin(i*PI/3)*.065,sd*.427]),'z',STEEL,T,.008); });
  const GN=group(.05,RF+.27,0,T); GN.rotation.z=.02;
  add(bx(1.05,.27,.6,.02),G,-.02,0,0,GN); add(bx(.3,.03,.5,.008),P1,-.3,.15,0,GN); add(bx(.36,.03,.5,.008),P1,.12,.15,0,GN); bolts([-.42,-.18,.0,.27].flatMap(x=>[-.2,.2].map(z=>[x,.17,z])),'y',STEEL,GN,.01); add(bx(.06,.3,.62,.012),P1,.53,0,0,GN);
  const tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  SIDES.forEach(k=>{ const z=k*.155; tube(.55,.86,.066,.058,P1,0,z); for(let i=0;i<4;i++) tube(.62+i*.06,.64+i*.06,.07,.07,STEEL,0,z); tube(.86,1.42,.036,.03,STEEL,0,z,16); tube(1.42,2.76,.027,.021,STEEL,0,z,16); tube(2.76,3.0,.034,.036,STEEL,0,z,16); fuse([0,1,2].map(i=>at(bx(.02,.052,.075),2.81+i*.055,0,z)),DARK,GN);
    cable([[-.2,.1,k*.31],[-.1,.02,k*.35],[-.2,-.12,k*.38],[-.35,-.25,k*.36]],.022,RUB,GN,14); });
  [1.1,1.85,2.5].forEach(x=>{ add(bx(.03,.025,.3),STEEL,x,0,0,GN); SIDES.forEach(k=>tube(x-.02,x+.02,.038,.038,STEEL,0,k*.155,16)); }); rod([.55,-.075,0],[1.85,-.02,0],.012,STEEL,GN);
  tube(.55,.95,.014,.013,STEEL,.1,0,10); tube(.55,.7,.026,.026,STEEL,.1,0,12);
  // missile boxes on elevating arms
  SIDES.forEach(sd=>{ const z=sd*1.16; beam([-.15,RF+.02,sd*.86],[-.15,RF+.22,sd*.9],.5,.07,G,T); put(cy(.1,.1,.3,20),P1,-.12,RF+.25,sd*.93,T,HP); rod([.14,RF,sd*.84],[.32,RF+.2,sd*.99],.026,STEEL,T,12);
    const B=group(-.12,RF+.27,z,T); B.rotation.z=.02;
    extrude([[-.98,-.2],[.86,-.2],[1.0,-.1],[1.0,.1],[.88,.2],[-.98,.2]],.36,G,0,B,.014); fuse([-.62,-.05,.52].map(x=>at(bx(.05,.425,.385),x,0,0)),P1,B); fuse([at(bx(1.7,.014,.03),-.1,.208,-.08),at(bx(1.7,.014,.03),-.1,.208,.08)],P1,B);
    [-.088,.088].forEach(k=>{ put(cy(.082,.082,.05,24),P1,1.02,0,k,B,0,0,HP); put(cy(.068,.068,.012,24),DARK,1.046,0,k,B,0,0,HP); put(cy(.012,.012,.02,8),STEEL,1.055,0,k,B,0,0,HP); put(cy(.075,.075,.05,22),STEEL,-1.0,0,k,B,0,0,HP); });
    bolts([-.85,-.4,.2,.75].flatMap(x=>[-.13,.13].map(y=>[x,y,sd*.182])),'z',STEEL,B); grab([-.35,.05,sd*.18],[-.15,.05,sd*.18],[0,0,sd*.03],STEEL,B);
    add(bx(1.5,.045,.01),TEAM,-.05,-.05,sd*.2,B); });
  // sights: gunner's armoured box to the left of the cradle, commander's panoramic mast at the right rear
  sosna(.42,RF-.01,-.64,G,T);
  { const g=group(-.72,RF,.52,T); put(cy(.21,.25,.1,28),G,0,.05,0,g); put(cy(.15,.17,.38,24),G,0,.27,0,g); put(cy(.125,.125,.06,24),STEEL,0,.48,0,g); add(bx(.36,.32,.34,.025),G,0,.665,0,g); add(bx(.012,.19,.22),GAP,.182,.68,0,g); add(bx(.012,.1,.17),GLASS,.187,.71,0,g); add(bx(.012,.05,.06),GLASS,.187,.615,.05,g); add(bx(.4,.014,.38),P1,.01,.833,0,g); SIDES.forEach(k=>add(bx(.1,.28,.012),P1,.22,.68,k*.165,g)); bolts([[-.14,.845,-.13],[-.14,.845,.13],[.14,.845,-.13],[.14,.845,.13]],'y',STEEL,g,.01); cable([[-.15,.6,.05],[-.24,.45,.08],[-.24,.15,.1],[-.22,.0,.12]],.014,RUB,g,14); }
  hatch(-.72,RF,-.1,.24,G,T,PI); [-.6,.6].forEach(a=>scope(-.72+Math.cos(a)*.36,RF,-.1+Math.sin(a)*.36,a,G,T,.12));
  hatch(-.36,RF,-.68,.235,G,T,PI); [-.4,.4].forEach(a=>scope(-.36+Math.cos(a)*.34,RF,-.68+Math.sin(a)*.34,a,G,T,.12));
  hatch(-.12,RF,.64,.2,G,T,PI); scope(.24,RF,.62,.2,G,T,.13);
  [[.62,-.28],[.62,.62]].forEach(([x,z])=>put(tor(.038,.011,6,14),STEEL,x,RF+.02,z,T)); put(bx(.1,.07,.1,.012),G,.7,RF+.03,.36,T,0,-.5);
  put(cy(.022,.03,.05,12),DARK,-1.08,RF+.02,-.42,T); put(cy(.011,.011,.42,8),STEEL,-1.08,RF+.24,-.42,T); put(cy(.028,.028,.07,12),DARK,-1.08,RF+.46,-.42,T);
  whip(-1.08,RF-.01,-.74,1.9,T); whip(-1.1,RF-.01,.18,1.5,T);
  // bustle bin, kit and recognition cloth
  add(bx(.55,.4,1.5,.02),G,-1.5,.31,0,T); [-.5,0,.5].forEach(z=>add(bx(.51,.016,.475),G,-1.5,.518,z,T)); fuse([-.6,-.2,.2,.6].map(z=>at(bx(.014,.34,.03),-1.78,.31,z)),P1,T);
  put(cy(.08,.08,.8,14),CANV,-1.38,.6,.4,T,HP); [.1,.4,.7].forEach(z=>put(tor(.083,.007,5,16),RUB,-1.38,.6,z,T));
  cloth(.42,.72,TEAM,-1.52,.537,-.36,T,.03); [-.6,-.12].forEach(z=>add(bx(.54,.008,.02),RUB,-1.5,.548,z,T));

  // project the scheme so patches run on across neighbouring plates
  K.root.updateMatrixWorld(true);
  { const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
}});
