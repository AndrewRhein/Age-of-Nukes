// Type 100 heavy tank: unmanned turret, long 105 mm gun, hard-kill launchers. +X front, +Y up, +Z right, metres.
registerVehicle({ id:'cn-type100', nation:'China', name:'Type 100', role:'Heavy tank — 105 mm gun in an unmanned turret, active protection', build(K){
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
  const mir = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  const facet = (lo,hi,y0,y1,i,s) => [[lo[i][0],y0,lo[i][1]*s],[lo[i+1][0],y0,lo[i+1][1]*s],[hi[i+1][0],y1,hi[i+1][1]*s],[hi[i][0],y1,hi[i][1]*s]];
  const cam = o => { const m=M(0xffffff,Object.assign({map:CAM,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  // pixel camouflage: 9 cm cells, muted green ground with dark green and sand clusters
  const CAM = (() => { const N=72, a=document.createElement('canvas'); a.width=a.height=N; const g=a.getContext('2d'); let s=4177; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const field=c=>{ const v=Array.from({length:c*c},r), sm=t=>t*t*(3-2*t); return (x,y)=>{ const X=x/N*c,Y=y/N*c,i=Math.floor(X),j=Math.floor(Y),fx=sm(X-i),fy=sm(Y-j),q=(m,n)=>v[(m%c)+(n%c)*c]; return (q(i,j)*(1-fx)+q(i+1,j)*fx)*(1-fy)+(q(i,j+1)*(1-fx)+q(i+1,j+1)*fx)*fy; }; };
    const f1=field(6),f2=field(6),d1=field(18),d2=field(18);
    for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const A=f1(x,y)*.68+d1(x,y)*.22+r()*.1, B=f2(x,y)*.68+d2(x,y)*.22+r()*.1; g.fillStyle=A>.585?'#31382c':B>.6?'#67634b':B<.33?'#525a41':'#474e39'; g.fillRect(x,y,1,1); }
    const b=document.createElement('canvas'); b.width=b.height=576; const h=b.getContext('2d'); h.imageSmoothingEnabled=false; h.drawImage(a,0,0,576,576);
    const t=new THREE.CanvasTexture(b); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(1/6.5,1/6.5); return t; })();
  const G = cam({}), GS = cam({flatShading:false}), P1 = paint(0x565f42), P2 = paint(0x49523a), W = paint(0x474f38), FACE = M(0x3b403b,{roughness:.8}), AMB = M(0x7a4d1c,{roughness:.4});

  // =====================================================================
  // HULL: 7.2 m, crew capsule in the bow under a long shallow glacis, full-width sponsons, flat engine deck
  // =====================================================================
  const DECK=1.42, GX=1.95, NX=3.62, SL=(DECK-1.04)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, RR=-3.56;
  extrude([[RR+.04,.72],[RR+.24,.47],[2.72,.47],[3.54,.88],[3.6,1.0],[3.58,1.08],[RR+.04,1.08]],2.06,P2,0,undefined,.012);
  const hb=[[NX,1.08],[3.2,1.74],[RR,1.74]], ht=[[GX,1.04],[1.66,1.6],[RR+.07,1.6]];
  frustum(mir(hb),mir(ht),1.04,DECK,G);
  extrude([[RR,1.0],[3.18,1.0],[3.4,.96],[3.4,1.045],[RR,1.045]],3.46,P2,0,undefined,.008);
  // glacis: thick composite blocks in three columns, two rows, with the splash rail
  const GLA=[[NX,1.04,-1.08],[NX,1.04,1.08],[GX,DECK,1.04],[GX,DECK,-1.04]], HM=[0,.7,0];
  [[.015,.33],[.345,.655],[.67,.985]].forEach(([a,b],i)=>{ tile(GLA,a,b,.03,.4,.06,G,undefined,true,HM); tile(GLA,a,b,.43,.83,.06,i===1?P1:G,undefined,true,HM); });
  tile(GLA,.03,.97,.9,.93,.05,P1,undefined,false,HM);
  SIDES.forEach(s=>{ const c=facet(hb,ht,1.04,DECK,0,s); tile(c,.1,.9,.42,.88,.05,G,undefined,true,HM);
    // lamp cluster in an armoured recess on the bow shoulder
    const L=group(3.2,1.17,s*1.36); L.rotation.y=-s*.32; add(bx(.2,.13,.36,.014),P1,0,0,0,L); add(bx(.012,.09,.31),GAP,.102,0,0,L); [-.09,.03].forEach(z=>put(cy(.036,.036,.012,16),LAMP,.107,0,z,L,0,0,HP)); add(bx(.01,.05,.05),AMB,.107,0,.115,L);
    fuse([-.13,0,.13].map(z=>at(bx(.02,.012,.012),.12,0,z)).concat([at(bx(.014,.012,.36),.13,.04,0),at(bx(.014,.012,.36),.13,-.04,0)]),STEEL,L);
    hook(3.58,.86,s*.74,1,P1); put(bx(.02,.34,.58),RUB,3.43,.8,s*1.42,undefined,0,0,.14); add(bx(.02,.4,.58),RUB,RR-.0,.84,s*1.42);
    put(tor(.045,.013,6,14),STEEL,1.8,DECK+.035,s*1.42,undefined,0,HP); put(tor(.045,.013,6,14),STEEL,RR+.18,DECK+.035,s*1.45,undefined,0,HP); });
  bolts(row(-.95,.95,12,z=>[3.6,1.0,z]),'x',STEEL);
  // dozer lip and spare links across the lower nose
  put(bx(.03,.4,1.96,.01),P1,3.17,.66,0,undefined,0,0,-1.1); for(let i=0;i<5;i++) put(bx(.05,.1,.17,.012),LINK,3.36,.8,-.4+i*.2,undefined,0,0,-1.1);
  // ---------- crew capsule roof: two hatches, vision blocks, camera cluster ----------
  add(bx(1.0,.02,2.9,.006),P1,1.36,DECK+.008,0); bolts(row(-1.38,1.38,16,z=>[1.82,DECK+.02,z]).concat(row(-1.38,1.38,16,z=>[.9,DECK+.02,z])),'y',STEEL);
  SIDES.forEach(s=>{ hatch(1.28,DECK+.01,s*.72,.29,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.28+Math.cos(a)*.44,DECK+.01,s*.72+Math.sin(a)*.44,a,P1,undefined,.16)); scope(1.3,DECK+.01,s*1.2,s*HP,P1,undefined,.14); });
  add(bx(.24,.13,.3,.02),P1,1.62,DECK+.07,0); add(bx(.012,.07,.2),GLASS,1.744,DECK+.08,0); add(bx(.27,.012,.32),P1,1.63,DECK+.14,0); put(cy(.06,.065,.03,18),P2,1.2,DECK+.03,0);
  // ---------- engine deck: power pack behind the turret, battery bay either side ----------
  grille(-2.36,DECK,0,.5,2.0,11,P1); grille(-3.06,DECK,.0,.62,1.3,13,P1); SIDES.forEach(s=>{ grille(-3.06,DECK,s*1.12,.62,.62,13,P1); panel(-2.36,DECK,s*1.3,.5,.42,G); panel(-1.62,DECK,s*1.24,.8,.56,G); panel(.1,DECK,s*1.4,.9,.32,P1); panel(-.82,DECK,s*1.4,.7,.32,G); grab([-1.7,DECK+.02,s*1.2],[-1.54,DECK+.02,s*1.2],[0,.035,0],STEEL); put(cy(.065,.07,.03,18),P2,-2.42,DECK+.03,s*1.3); });
  fuse([at(bx(.014,.012,3.1),-1.98,DECK+.002,0),at(bx(.014,.012,3.1),-2.69,DECK+.002,0),at(bx(.014,.012,3.1),.72,DECK+.002,0)],P2);
  // ---------- sponson flanks: tiles, stripe, cable, stowage ----------
  SIDES.forEach(s=>{ const F0=facet(hb,ht,1.04,DECK,1,s), F=[[1.66,1.04,s*1.74],[RR+.07,1.04,s*1.74],[RR+.07,DECK,s*1.6],[1.66,DECK,s*1.6]], n=8; for(let i=0;i<n;i++) if(i!==5||s>0) tile(F,i/n+.004,(i+1)/n-.004,.24,.93,.035,i%3===1?P1:G,undefined,true,HM);
    tile(F0,.004,.996,.05,.17,.018,TEAM,undefined,false,HM);
    if(s<0){ tile(F,.63,.746,.24,.93,.02,P2,undefined,false,HM); tile(F,.64,.736,.32,.85,.026,SOOT,undefined,false,HM); for(let i=0;i<5;i++) tile(F,.64,.736,.34+i*.11,.385+i*.11,.045,P2,undefined,false,HM); }
    towCable([[1.5,1.44,s*1.56],[.8,1.44,s*1.575],[-.2,1.44,s*1.58],[-1.4,1.44,s*1.58],[-2.5,1.44,s*1.57],[-3.2,1.44,s*1.53]]); [1.1,.1,-.9,-1.9,-2.9].forEach(x=>add(bx(.03,.045,.07),STEEL,x,DECK+.014,s*1.575));
    // skirts: five thick wedge-faced modules, two plain plates by the sprocket, rubber hem
    const yt=1.03, z=s*1.75; for(let i=0;i<7;i++){ const x=2.78-i*.93, w=.905, hv=i<5;
      add(bx(w,.5,.03,.006),P2,x,yt-.25,z-s*.01); add(bx(w-.02,.13,.014),RUB,x,yt-.545,z-s*.012); bolts(row(-w*.42,w*.42,5,v=>[x+v,yt-.5,z+s*.002]),'z',STEEL);
      if(hv){ extrudeWedge(x,w,yt,z,s,i%3===2?P1:G); fuse([-.3,.3].map(k=>at(bx(.05,.05,.02),x+k*w,yt-.07,z+s*.075)),STEEL); bolts([-.44,-.15,.15,.44].map(k=>[x+k*w,yt-.38,z+s*.062]),'z',STEEL); add(bx(.012,.3,.012),GAP,x,yt-.24,z+s*.092); }
      else { add(bx(w-.05,.4,.03,.008),G,x,yt-.24,z+s*.02); fuse([-.3,0,.3].map(k=>at(bx(.025,.38,.012),x+k,yt-.24,z+s*.04)),P1); } } });
  function extrudeWedge(x,w,yt,z,s,mat){ const g=memo('wedge'+w+s,()=>{ const sh=new THREE.Shape([[-.01,-.46],[.045,-.46],[.095,-.25],[.095,-.17],[.05,-.01],[-.01,-.01]].map(p=>new THREE.Vector2(-p[0]*s,p[1]))); const q=new THREE.ExtrudeGeometry(sh,{depth:w-.012,bevelEnabled:false}); q.rotateY(HP); q.translate(-(w-.012)/2,0,0); return q; }); return add(g,mat,x,yt,z); }
  // ---------- stern plate: louvres, stowage, lamps, tow gear ----------
  add(bx(.03,.34,3.1,.006),P2,RR+.05,1.23,0); add(bx(.03,.24,1.5),GAP,RR+.028,1.24,0); for(let i=0;i<6;i++) put(bx(.012,.034,1.48),P1,RR+.018,1.145+i*.038,0,undefined,0,0,-.6); fuse([-.75,-.25,.25,.75].map(z=>at(bx(.03,.27,.03),RR+.016,1.24,z)),P1);
  SIDES.forEach(s=>{ add(bx(.24,.36,.56,.02),G,RR-.04,1.22,s*1.2); add(bx(.26,.02,.58),P1,RR-.04,1.41,s*1.2); fuse([-.17,.17].map(k=>at(bx(.016,.08,.035),RR-.166,1.34,s*1.2+k)),STEEL); fuse([1.12,1.22].map(y=>at(bx(.01,.012,.46),RR-.163,y,s*1.2)),P1);
    add(bx(.06,.11,.16,.01),P1,RR+.02,1.22,s*1.6); add(bx(.012,.06,.06),TAIL,RR-.014,1.22,s*1.64); add(bx(.012,.06,.05),AMB,RR-.014,1.22,s*1.57); hook(RR+.04,.72,s*.72,-1,P1); });
  add(bx(.16,.26,.36,.015),P1,RR-.0,.88,.05); add(bx(.05,.16,.5),LINK,RR+.02,.84,-.45); bolts(row(-.95,.95,12,z=>[RR+.034,1.05,z]),'x',STEEL); tools(-2.75,DECK+.0,-1.42,PI);

  runningGear({tz:1.4,tw:.56,pitch:.15,pads:true,wr:.36,wx:[2.36,1.43,.5,-.43,-1.36,-2.29],id:[3.06,.63,.25],sp:[-3.1,.64,.28],rr:[1.75,.1,-1.6],ry:.89,rin:.08,sag:.022,wm:W,bolts:10,ribs:6});

  // =====================================================================
  // TURRET: low unmanned wedge, no hatches, sensors and launchers round the roof
  // =====================================================================
  const T=group(-.4,DECK,0), RF=.66, YM=.27;
  const tb=[[1.15,.34],[.55,.98],[-1.0,1.08],[-1.62,.86]], tm=[[1.72,.36],[.72,1.2],[-1.08,1.32],[-2.02,1.04]], tt=[[.82,.35],[.28,.76],[-1.02,.92],[-1.86,.74]], TM=[-.2,.3,0];
  put(cy(1.2,1.22,.06,44),P1,0,.03,0,T); put(cy(1.14,1.14,.09,44),GAP,0,.045,0,T);
  frustum(mir(tb),mir(tm),.07,YM,P2,T); frustum(mir(tm),mir(tt),YM,RF,G,T);
  SIDES.forEach(s=>{ const f0=facet(tm,tt,YM,RF,0,s), f1=facet(tm,tt,YM,RF,1,s), f2=facet(tm,tt,YM,RF,2,s), l0=facet(tb,tm,.07,YM,0,s);
    // cheek armour in three slabs, lower chin plates, flank modules
    [[.01,.33],[.345,.66],[.675,.99]].forEach(([a,b],i)=>{ if(i<2) tile(f0,a,b,.04,.95,.075,i?P1:G,T,true,TM); tile(l0,a,b,.1,.96,.05,G,T,false,TM); });
    // phased-array panel set in the outer cheek
    const radar=(f,a,b,c,d)=>{ tile(f,a,b,c,d,.09,P1,T,true,TM); tile(f,a+(b-a)*.1,b-(b-a)*.1,c+(d-c)*.12,d-(d-c)*.12,.1,GAP,T,false,TM); tile(f,a+(b-a)*.14,b-(b-a)*.14,c+(d-c)*.17,d-(d-c)*.17,.108,FACE,T,false,TM); };
    radar(f0,.675,.99,.06,.93); radar(f2,.12,.62,.08,.92);
    tile(f1,.01,.3,.05,.94,.06,G,T,true,TM); tile(f1,.68,.99,.05,.94,.06,G,T,true,TM); tile(f1,.31,.67,.05,.94,.02,P2,T,false,TM); tile(f2,.65,.98,.08,.92,.04,G,T,true,TM);
    // smoke dischargers bedded in the flank
    smoke(-.2,.42,s*1.12,s*1.2,5,2,P1,T);
    put(tor(.04,.012,6,14),STEEL,.2,RF+.03,s*.62,T); put(tor(.04,.012,6,14),STEEL,-1.7,RF+.03,s*.62,T);
    // laser warner on the shoulder
    add(bx(.13,.1,.11,.014),P1,.42,RF-.0,s*.5,T); put(cy(.026,.026,.014,14),GLASS,.49,RF+.01,s*.5,T,0,0,HP);
    // hard-kill launcher: turntable, yoke and a twin-tube box laid out over the shoulder
    const A=group(-1.28,RF,s*.64,T); put(cy(.2,.23,.06,26),P1,0,.03,0,A); put(cy(.17,.17,.05,26),STEEL,0,.08,0,A); const H=group(0,.1,0,A); H.rotation.y=-s*.62;
    [-.23,.23].forEach(k=>add(bx(.2,.24,.03,.008),P1,-.02,.1,k,H)); put(cy(.05,.05,.52,16),STEEL,-.02,.17,0,H,HP); const X=group(-.02,.19,0,H); X.rotation.z=.42; X.scale.setScalar(.88);
    add(bx(.5,.23,.41,.02),G,0,0,0,X); add(bx(.4,.03,.36,.008),P1,-.02,.125,0,X); [-.1,.1].forEach(k=>{ put(cy(.088,.088,.1,22),P1,.28,0,k,X,0,0,HP); put(cy(.074,.074,.012,22),P2,.33,0,k,X,0,0,HP); put(cy(.07,.07,.05,18),STEEL,-.265,0,k,X,0,0,HP); }); bolts([[-.2,.115,-.17],[.2,.115,-.17],[-.2,.115,.17],[.2,.115,.17]],'y',STEEL,X,.011); cable([[-.1,.02,s*-.26],[-.24,.12,s*-.27],[-.26,.26,s*-.2]],.012,RUB,H,12); });
  // roof plates
  fuse([at(bx(.012,.012,1.42),.12,RF+.003,0),at(bx(.012,.012,1.62),-.78,RF+.003,0)],P2,T); panel(-.32,RF,0,.5,.44,P1,T); bolts(row(-.68,.68,9,z=>[.17,RF+.004,z]).concat(row(-.76,.76,9,z=>[-.73,RF+.004,z])),'y',STEEL,T);
  // ---------- gun ----------
  const GN=group(1.05,.34,0,T);
  extrude([[.1,-.22],[.72,-.2],[.94,-.1],[.94,.09],[.6,.23],[.1,.25]],.6,G,0,GN,.02); add(bx(.06,.24,.42,.02),P1,.95,-.005,0,GN); add(bx(.34,.03,.4),P1,.42,.245,0,GN); bolts([[.3,.262,-.15],[.3,.262,.15],[.54,.262,-.15],[.54,.262,.15]],'y',STEEL,GN);
  gun105(GN,.96,5.72);
  function gun105(par,x0,x1){ const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,par,0,0,-HP), e0=x0+1.75, e1=e0+.56;
    tube(x0-.02,x0+.3,.13,.112,P1); tube(x0+.3,e0-.05,.097,.093,GS); tube(e0-.05,e0+.03,.093,.128,GS); tube(e0+.03,e1-.04,.128,.128,GS); tube(e1-.04,e1+.05,.128,.09,GS); tube(e1+.05,x1-.32,.089,.08,GS); tube(x1-.32,x1,.069,.069,STEEL); tube(x1-.07,x1+.002,.077,.077,STEEL); tube(x1-.02,x1+.004,.0525,.0525,GAP,20);
    [x0+.31,x0+1.0,e0-.07,e1+.07,x1-1.5,x1-.9,x1-.33].forEach((x,i)=>{ const r=i<3?.103:.094; tube(x-.017,x+.017,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,par); });
    fuse([at(bx(e0-x0-.42,.006,.01),(x0+.3+e0)/2,.097,0),at(bx(x1-e1-.45,.006,.01),(e1+x1-.28)/2,.086,0)],GAP,par);
    add(bx(.1,.05,.07,.01),P1,x1-.13,.1,0,par); add(bx(.012,.03,.045),GLASS,x1-.185,.1,0,par); }
  // ---------- gunner's sight, panoramic sight, weapon station ----------
  sosna(.02,RF-.02,.4,P1,T);
  { const C=group(-.42,RF,.52,T); put(cy(.17,.2,.14,26),P1,0,.07,0,C); put(cy(.15,.15,.05,26),STEEL,0,.16,0,C); put(lathe([[.165,0],[.17,.02],[.17,.28],[.14,.32],[0,.33]],28),G,0,.185,0,C); add(bx(.1,.2,.2,.014),P1,.13,.34,0,C); add(bx(.012,.1,.15),GLASS,.182,.37,0,C); add(bx(.012,.05,.06),GLASS,.182,.28,-.04,C); }
  { const R=group(-.42,RF,-.38,T); put(cy(.24,.27,.06,30),P1,0,.03,0,R); put(cy(.2,.2,.07,30),STEEL,0,.09,0,R); add(bx(.36,.1,.36,.016),P1,-.02,.17,0,R); [-.15,.15].forEach(k=>add(bx(.24,.26,.035,.008),G,.02,.32,k,R));
    const RW=group(.06,.4,0,R); kord(RW,P1,-1); add(bx(.24,.17,.17,.014),G,.02,.03,.26,RW); add(bx(.012,.1,.12),GLASS,.146,.04,.26,RW); add(bx(.27,.012,.19),P1,.03,.12,.26,RW); add(bx(.05,.05,.12),STEEL,.0,.02,.14,RW); put(bx(.02,.34,.5,.006),P1,.24,-.02,-.02,RW,0,0,.25); }
  // mast, satellite dome, aerials, cable runs
  put(cy(.025,.035,.05,12),DARK,-1.5,RF+.02,0,T); put(cy(.012,.012,.42,8),STEEL,-1.5,RF+.24,0,T); put(cy(.03,.03,.07,12),DARK,-1.5,RF+.47,0,T); put(lathe([[.14,0],[.145,.05],[.11,.1],[0,.12]],24),P1,-1.08,RF,0,T); add(bx(.26,.09,.2,.012),P1,-1.6,RF+.045,.3,T);
  whip(-1.72,RF-.01,-.5,2.0,T); whip(-1.72,RF-.01,.58,1.6,T); cable([[-.75,RF+.012,-.4],[-1.0,RF+.012,-.2],[-1.35,RF+.012,-.16],[-1.62,RF+.012,-.38]],.009,RUB,T,16); cable([[-.6,RF+.012,.5],[-.9,RF+.012,.25],[-1.3,RF+.012,.2],[-1.5,RF+.012,.28]],.009,RUB,T,16);
  // bustle basket with stowage and the recognition cloth
  { const bz=.96, x0=-1.94, x1=-2.52; [.14,.32,.5].forEach(y=>{ [[[x0,y,-bz],[x1,y,-bz]],[[x1,y,-bz],[x1,y,bz]],[[x1,y,bz],[x0,y,bz]]].forEach(([p,q])=>rod(p,q,.012,STEEL,T,6)); }); row(-bz,bz,9,z=>z).forEach(z=>rod([x1,.13,z],[x1,.51,z],.01,STEEL,T,6)); SIDES.forEach(s=>rod([-2.22,.13,s*bz],[-2.22,.51,s*bz],.01,STEEL,T,6)); add(bx(.6,.014,1.92),P2,-2.22,.135,0,T);
    add(bx(.46,.34,.78,.03),P1,-2.21,.31,-.45,T); add(bx(.48,.02,.8),P2,-2.21,.485,-.45,T); add(bx(.46,.3,.84,.05),CANV,-2.2,.29,.46,T); put(cy(.09,.09,.86,16),CANV2,-2.12,.52,.46,T,HP); [.16,.46,.76].forEach(z=>put(tor(.093,.007,5,18),RUB,-2.12,.52,z,T)); cloth(.42,.7,TEAM,-2.21,.505,-.45,T,.02,.003); [-.65,-.25].forEach(z=>add(bx(.47,.008,.022),RUB,-2.21,.517,z,T)); }
  tile([[.2,RF,-.52],[.2,RF,-.12],[.46,RF,-.12],[.46,RF,-.52]],0,1,0,1,.012,TEAM,T,false,TM);

  // project the scheme in model space so patches run on across neighbouring plates at one scale
  K.root.updateMatrixWorld(true);
  { const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==CAM) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
}});
