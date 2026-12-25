// Type 654 armoured recovery vehicle: turretless tank chassis, slewing crane stowed along the right side, dozer blade, winch.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-arv', nation:'China', name:'Type 654 recovery vehicle', role:'Recovery vehicle — crane, winch and dozer blade on a tank chassis', build(K){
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
  let WG;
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
    WG={tyreG,discG,backG,ribG,hubG,boltG,linkG};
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
  // digital three-tone woodland scheme: 8 cm square cells, projected from world space so it runs across plates
  const camoTex = (() => { const n=64, a=document.createElement('canvas'); a.width=a.height=512; const g=a.getContext('2d'); let s=5113; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const field=(fx,fy)=>{ const L=Array.from({length:fx*fy},r), f=t=>t*t*(3-2*t); return (x,y)=>{ const u=x/n*fx, v=y/n*fy, i=Math.floor(u), j=Math.floor(v), p=f(u-i), q=f(v-j), k=(c,d)=>L[(d%fy)*fx+c%fx]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const d1=field(6,9), d2=field(15,21), e1=field(5,8), e2=field(16,20), f1=field(9,13);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d=d1(x,y)*.72+d2(x,y)*.28+(r()-.5)*.05, e=e1(x,y)*.72+e2(x,y)*.28+(r()-.5)*.05;
      g.fillStyle = d>.6?'#2b3126':e>.62?'#5f5a43':f1(x,y)>.72?'#4b523a':'#414931'; g.fillRect(x*8,y*8,8,8); }
    const t=new THREE.CanvasTexture(a); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), GS = cam({flatShading:false}), P1 = paint(0x525a3c), W = paint(0x4d5639), BAG = paint(0x565640,{roughness:.95}), NET = paint(0x434a33,{roughness:.98});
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
  function lampBox(x,y,z){ // twin headlamps in an open steel box guard
    add(bx(.14,.035,.4,.008),P1,x-.02,y-.085,z); [-.09,.09].forEach(k=>{ put(lathe([[0,-.07],[.045,-.065],[.07,-.02],[.074,.03],[.068,.034]],18),P1,x,y,z+k,undefined,0,0,-HP); put(cy(.066,.066,.012,18),k<0?LAMP:DARK,x+.027,y,z+k,undefined,0,0,HP); });
    const L=[]; [-.2,0,.2].forEach(k=>{ L.push(rodAt(V(x+.08,y-.1,z+k),V(x+.08,y+.09,z+k),.008,6),rodAt(V(x+.08,y+.09,z+k),V(x-.09,y+.09,z+k),.008,6),rodAt(V(x-.09,y+.09,z+k),V(x-.09,y-.1,z+k),.008,6)); }); [[.08,.09],[-.09,.09],[.08,0]].forEach(([a,b])=>L.push(rodAt(V(x+a,y+b,z-.2),V(x+a,y+b,z+.2),.008,6))); fuse(L,STEEL); }
  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
  // =====================================================================
  // HULL: tank tub, plain glacis, long engine deck
  // =====================================================================
  const DECK=1.42, GX=2.48, SL=.42, GA=Math.atan(SL);
  extrude([[-3.7,.7],[-3.5,.49],[3.05,.49],[3.68,.9],[3.68,.925],[2.5,1.395],[-3.7,1.395]],2.14,G,0,undefined,.012);
  extrude([[-3.71,1.06],[3.33,1.06],[GX,DECK],[-3.71,DECK]],2.66,G,0,undefined,.01);
  SIDES.forEach(sd => {
    extrude([[-3.74,1.1],[3.3,1.1],[3.3,1.114],[-3.74,1.114]],.5,G,sd*1.51,undefined,0);
    extrude([[3.28,1.1],[3.6,1.045],[3.74,.95],[3.75,.96],[3.6,1.06],[3.28,1.114]],.68,G,sd*1.42,undefined,0);
    add(bx(7.04,.035,.012),G,-.22,1.095,sd*1.756);
    [2.9,1.5,.1,-1.3,-2.9].forEach(x=>add(bx(.02,.1,.4),G,x,1.05,sd*1.48));
    put(bx(.02,.34,.62),RUB,3.735,.81,sd*1.41,undefined,0,0,.12); put(bx(.02,.42,.6),RUB,-3.73,.9,sd*1.41);
    bolts(row(1.14,1.68,6,z=>[3.75,.94,sd*z]),'x',STEEL); lampBox(3.32,1.25,sd*1.42);
  });
  fuse([at(bx(.014,.012,2.64),GX,DECK+.002,0),at(bx(.014,.014,2.12),3.69,.915,0),at(bx(3.4,.012,.014),-2.0,DECK,1.33),at(bx(3.4,.012,.014),-2.0,DECK,-1.33)],G);
  // glacis: winch fairlead with rollers, spare links, shackles, splash rib
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  const glLinks=[];
  add(bx(.46,.24,.74,.02),G,.72,.12,0,GL); add(bx(.5,.03,.78,.008),P1,.71,.245,0,GL); add(bx(.02,.17,.5),GAP,.956,.13,0,GL);
  [-.27,.27].forEach(z=>{ put(cy(.035,.035,.2,14),STEEL,.985,.13,z,GL); add(bx(.09,.03,.1),P1,.975,.235,z,GL); add(bx(.09,.03,.1),P1,.975,.025,z,GL); }); [.05,.21].forEach(y=>put(cy(.03,.03,.5,14),STEEL,.99,y,0,GL,HP));
  bolts([.54,.72,.9].flatMap(x=>[-.33,.33].map(z=>[x,.262,z])),'y',STEEL,GL); fuse([at(bx(.9,.018,.05),.52,.008,-.45),at(bx(.9,.018,.05),.52,.008,.45)],G,GL);
  for(let i=0;i<5;i++) glLinks.push([.28+i*.155,.045,.86]); [.22,.98].forEach(x=>add(bx(.03,.09,.62),P1,x,.04,.86,GL)); add(bx(.82,.02,.05),STEEL,.6,.075,.86,GL);
  [-.72,-1.0].forEach((z,i)=>{ put(tor(.085,.024,8,18,PI*1.35),STEEL,.72,.03,z,GL,HP,0,-.55); put(cy(.022,.022,.2,10),STEEL,.62,.035,z,GL,HP); }); put(cy(.15,.15,.09,24),P1,.38,.05,-.86,GL); put(tor(.13,.022,8,24),STEEL,.38,.08,-.86,GL,HP); put(cy(.04,.04,.12,12),STEEL,.38,.06,-.86,GL);
  // winch rope from the fairlead to its hook secured on the blade
  cable([[3.36,1.16,0],[3.58,1.17,.03],[3.8,1.2,.1],[3.93,1.24,.2]],.0165,ROPE,undefined,26); add(bx(.12,.07,.08,.012),STEEL,3.93,1.25,.22); put(tor(.055,.019,8,16,PI*1.5),STEEL,3.98,1.24,.31,undefined,HP);

  // ---------- dozer blade: curved mouldboard, ribs, push arms, lift rams ----------
  { const n=9, F=row(0,1,n,t=>{ const a=-.62+t*1.24; return [4.0+.62*(1-Math.cos(a))*.75,.86+.62*Math.sin(a)*1.02]; }), Bk=F.map(([x,y])=>[x-.045,y]).reverse();
    extrude([...F,...Bk].reverse(),3.3,G,0,undefined,.008); add(bx(.05,.15,3.3,.01),STEEL,F[0][0]+.012,F[0][1]-.02,0); bolts(row(-1.55,1.55,16,z=>[F[0][0]+.04,F[0][1]+.01,z]),'x',STEEL,undefined,.016);
    SIDES.forEach(sd=>{ extrude([...F.map(([x,y])=>[x+.02,y]),...F.map(([x,y])=>[Math.min(x-.16,3.9),y]).reverse()].reverse(),.035,G,sd*1.63,undefined,0); put(bx(.04,.3,.22,.01),STEEL,F[1][0]+.03,F[1][1]-.02,sd*1.52); });
    fuse([-1.2,-.72,-.24,.24,.72,1.2].map(z=>at(bx(.1,.66,.035),3.915,.86,z)),G); fuse([.62,.88,1.12].map(y=>at(bx(.11,.05,3.2),3.91,y,0)),G);
    SIDES.forEach(sd=>{ beam([3.28,.6,sd*.9],[3.94,.64,sd*.9],.17,.13,P1); put(cy(.09,.09,.24,20),STEEL,3.34,.6,sd*.9,undefined,HP); add(bx(.22,.26,.05,.01),P1,3.36,.62,sd*.79); add(bx(.22,.26,.05,.01),P1,3.36,.62,sd*1.01);
      rod([3.5,1.0,sd*.56],[3.72,.96,sd*.56],.055,P1,undefined,18); rod([3.7,.965,sd*.56],[3.92,.93,sd*.56],.032,LAMP,undefined,14); add(bx(.14,.14,.2,.012),P1,3.5,.99,sd*.56); add(bx(.07,.13,.18,.01),P1,3.89,.93,sd*.56); cable([[3.56,1.04,sd*.6],[3.6,1.1,sd*.72],[3.45,1.09,sd*.82]],.011,RUB,undefined,14);
      rod([4.02,1.15,sd*1.5],[4.02,1.72,sd*1.5],.007,DARK,undefined,6); put(cy(.018,.018,.05,8),PALE,4.02,1.73,sd*1.5); });
    add(bx(.012,.07,3.0),TEAM,F[8][0]+.012,F[8][1]-.07,0).rotation.z=-.5; [-1.0,1.0].forEach(z=>put(tor(.05,.016,8,16),STEEL,F[8][0]-.02,F[8][1]+.035,z)); [.9,1.2].forEach(z=>hook(3.72,.76,z*(z>1?-.0:.0)+(z>1?.26:-.26),1,P1)); }

  // ---------- engine deck ----------
  grille(-2.3,DECK,-.62,.62,1.05,12,G); grille(-2.3,DECK,.52,.62,.85,12,G); panel(-2.75,DECK,0,.16,2.2,G);
  SIDES.forEach(sd=>{ grille(-3.25,DECK,sd*.62,.72,1.1,14,G); put(tor(.04,.012,6,14),STEEL,-3.62,DECK+.03,sd*1.24,undefined,0,HP); });
  [[1.52,2.72],[1.52,1.84],[1.52,.96]].forEach(([,x])=>SIDES.forEach(sd=>bin(x,1.114,sd*1.52,.84,.22,.36,sd,G)));
  SIDES.forEach(sd=>{ [.02,-.96].forEach(x=>cell(x,1.114,sd*1.52,.94,.22,.36,sd,G)); bin(-1.9,1.114,sd*1.52,.84,.22,.36,sd,G); });
  bin(-3.32,1.114,1.52,.72,.22,.36,1,G); bin(-2.6,1.114,1.52,.5,.2,.36,1,P1);
  add(bx(.74,.25,.4,.02),P1,-2.82,1.235,-1.51); add(bx(.66,.18,.02),SOOT,-2.82,1.235,-1.715); for(let i=0;i<8;i++) put(bx(.02,.18,.035),SOOT,-3.1+i*.08,1.235,-1.725,undefined,0,.5);
  add(bx(.7,.008,.36),SOOT,-2.82,1.363,-1.51); for(let i=0;i<7;i++) add(bx(.02,.02,.36),P1,-3.1+i*.093,1.37,-1.51); bin(-3.47,1.114,-1.51,.42,.2,.36,-1,G);
  towCable([[-1.1,1.438,-1.27],[-1.8,1.438,-1.29],[-2.6,1.445,-1.24],[-3.3,1.445,-1.28],[-3.6,1.44,-1.1],[-3.62,1.44,-.4]]); [-1.5,-2.4,-3.1].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,-1.27));

  // ---------- rear plate ----------
  SIDES.forEach(sd=>{ add(bx(.03,.3,.8),GAP,-3.705,1.17,sd*.62); [-.4,.4].forEach(k=>add(bx(.06,.34,.03),P1,-3.72,1.17,sd*.62+k)); for(let i=0;i<7;i++) put(bx(.06,.012,.79),STEEL,-3.72,1.03+i*.046,sd*.62,undefined,0,0,-.5);
    add(bx(.05,.1,.14,.01),P1,-3.73,1.26,sd*1.2); add(bx(.012,.06,.1),TAIL,-3.76,1.26,sd*1.2); hook(-3.74,.74,sd*.75,-1,P1); });
  add(bx(.16,.26,.34,.014),P1,-3.76,.76,0); put(tor(.075,.028,8,20),STEEL,-3.9,.76,0,undefined,HP); bolts([-.12,.12].flatMap(z=>[.67,.85].map(y=>[-3.845,y,z])),'x',STEEL); bolts(row(-1.1,1.1,12,z=>[-3.71,1.375,z]),'x',STEEL);

  runningGear({tz:1.375,tw:.58,pitch:.15,wr:.375,wx:[2.45,1.52,.58,-.36,-1.3,-2.3],id:[3.27,.64,.26],sp:[-3.25,.67,.3],rr:[1.95,.6,-.8,-2.1],ry:.93,rin:.08,sag:.02,wm:W,bolts:10,ribs:6}); glLinks.forEach(([x,y,z])=>add(WG.linkG,LINK,x,y,z,GL));

  // ---------- skirts: plain plates with rubber hems ----------
  SIDES.forEach(sd=>{ const z=sd*1.76;
    for(let i=0;i<9;i++){ const x=2.96-i*.735; add(bx(.72,.42,.022,.006),G,x,.88,z); add(bx(.705,.1,.014),RUB,x,.635,z-sd*.004); fuse([-.21,.21].map(k=>at(bx(.022,.38,.012),x+k,.88,z+sd*.014)),G); bolts(row(-.3,.3,4,v=>[x+v,1.05,z+sd*.016]),'z',STEEL); put(cy(.014,.014,.2,8),STEEL,x,1.095,z+sd*.012,undefined,0,0,HP); }
    add(bx(6.9,.085,.012),TEAM,-.15,1.13,sd*1.768);
  });

  // =====================================================================
  // CREW HOUSE: welded box on the left and centre, crane shelf on the right
  // =====================================================================
  const HF=2.42, HB=-1.0, HL=-1.31, HR=.6, HT=2.3, TF=1.72, TB=-.92, TL=-1.17, TR0=.54;
  frustum([[HF,HL],[HF,HR],[HB,HR],[HB,HL]],[[TF,TL],[TF,TR0],[TB,TR0],[TB,TL]],DECK-.01,HT,G);
  const rise=HT-DECK+.01, FA=Math.atan2(HF-TF,rise), LA=Math.atan2(TL-HL,rise);
  // weld seams, lifting rings and front plate fittings
  fuse([rodAt(V(HF,DECK,HL),V(TF,HT,TL),.012,6),rodAt(V(HF,DECK,HR),V(TF,HT,TR0),.012,6),rodAt(V(HB,DECK,HL),V(TB,HT,TL),.012,6),rodAt(V(HB,DECK,HR),V(TB,HT,TR0),.012,6),rodAt(V(TF,HT,TL),V(TF,HT,TR0),.011,6),rodAt(V(TB,HT,TL),V(TB,HT,TR0),.011,6),rodAt(V(TF,HT,TL),V(TB,HT,TL),.011,6),rodAt(V(TF,HT,TR0),V(TB,HT,TR0),.011,6)],G);
  [[1.45,-1.02],[1.45,.42],[-.75,-1.02],[-.75,.42]].forEach(([x,z])=>put(tor(.045,.014,6,14),STEEL,x,HT+.035,z));
  { const g=group((HF+TF)/2,(DECK+HT)/2,-.36); g.rotation.z=FA-HP; // on the sloped front: +y out of the plate, +x down it
    [-.45,.42].forEach(z=>{ add(bx(.32,.035,.56,.01),P1,-.17,.018,z,g); add(bx(.13,.012,.4),GLASS,-.17,.04,z,g); add(bx(.05,.05,.6,.01),P1,-.35,.03,z,g); fuse([-.2,.2].map(k=>at(cy(.016,.016,.12,8),-.35,.06,z+k,HP)),STEEL,g); bolts([-.24,.24].flatMap(k=>[-.28,-.06].map(x=>[x,.04,z+k])),'y',STEEL,g,.01); });
    add(bx(.34,.03,.5,.01),G,.26,.012,-.42,g); bolts(row(-.62,-.22,4,z=>[.13,.03,z]).concat(row(-.62,-.22,4,z=>[.39,.03,z])),'y',STEEL,g,.011); rod([.3,.05,.12],[.3,.05,.7],.02,STEEL,g,10); [.2,.62].forEach(z=>add(bx(.05,.06,.04),STEEL,.3,.025,z,g)); }
  smoke(1.86,HT-.02,-1.02,-.35,4,2,P1); smoke(1.86,HT-.02,.38,.35,4,2,P1); [-1.02,.38].forEach(z=>add(bx(.22,.09,.4,.012),P1,1.72,HT-.02,z));
  // left wall: side door, handrail, tools and the folded towing A-frame on brackets
  { const g=group(0,(DECK+HT)/2,(HL+TL)/2); g.rotation.x=LA; // z out is negative
    add(bx(.72,.62,.012),GAP,.95,.04,-.004,g); add(bx(.68,.58,.035,.012),G,.95,.04,-.02,g); fuse([[1.3,.22],[1.3,-.16]].map(([x,y])=>at(cy(.022,.022,.14,10),x,y,-.03)),STEEL,g); add(bx(.16,.025,.02),STEEL,.72,.04,-.055,g); fuse([at(bx(.5,.02,.012),.95,.24,-.04),at(bx(.5,.02,.012),.95,-.16,-.04)],G,g);
    grab([.45,-.2,0],[.45,.26,0],[0,0,-.05],STEEL,g); }
  number('928',-.32,1.98,-1.262,-1); 
  { const z=-1.42, y=1.42; [[2.3,-1.5],[-.0,0]].slice(0,1).forEach(([a,b])=>{ rod([a,y,z],[b,y,z-.03],.045,P1,undefined,14); rod([a,y,z-.12],[b,y,z-.09],.045,P1,undefined,14); }); [2.3,-1.5].forEach(x=>{ add(bx(.16,.11,.24,.014),STEEL,x,y,z-.06); put(tor(.06,.022,8,16),STEEL,x+(x>0?.12:-.12),y,z-.06,undefined,HP); }); [1.6,.5,-.7].forEach(x=>{ add(bx(.05,.12,.32),STEEL,x,1.385,z-.06); }); }
  // roof: driver's hatch with periscopes, commander's cupola with 12.7 mm gun, crew hatch, ventilator, recognition panel
  hatch(1.22,HT-.005,-.78,.27,G,undefined,PI); [-.35,0,.35].forEach(a=>scope(1.22+Math.cos(a)*.4,HT-.005,-.78+Math.sin(a)*.44,a,P1,undefined,.16));
  const CU=group(.22,HT,-.0); put(cy(.38,.42,.14,32),G,0,.06,0,CU); hatch(0,.13,0,.27,G,CU,PI); for(let i=0;i<9;i++){ const a=-1.8+i*.45; scope(Math.cos(a)*.36,.11,Math.sin(a)*.36,a,P1,CU,.12); }
  put(tor(.42,.018,6,32),STEEL,0,.13,0,CU,HP); put(cy(.03,.04,.3,12),STEEL,.42,.27,0,CU); add(bx(.16,.04,.12,.01),P1,.42,.41,0,CU); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,.42,.47,k,CU)); add(bx(.07,.05,.09),STEEL,.42,.14,0,CU);
  const HMG=group(.42,.51,0,CU); HMG.rotation.z=.04; kord(HMG,P1,-1);
  hatch(-.5,HT-.005,-.72,.27,G,undefined,PI); put(lathe([[.15,0],[.15,.05],[.11,.08],[0,.09]],20),P1,.42,HT,-.84); warner(1.5,HT,-.3); whip(-.75,HT,.25,2.1); whip(-.78,HT,-.45,1.6);
  add(bx(.62,.012,.74),TEAM,-.42,HT+.004,.06); add(bx(.018,.04,1.2),G,1.62,HT+.015,-.3);
  fuse([at(bx(.012,.01,1.6),.78,HT+.002,-.32),at(bx(1.6,.01,.012),-.05,HT+.002,-.48)],G);
  SIDES.forEach((s,i)=>grab([i?-.9:.62,HT-.003,.5-i*.0],[i?-.5:1.05,HT-.003,.5],[0,.06,0],STEEL));
  // rear wall: door, jerrycans, gas bottles for cutting gear
  { const x=HB+.03; add(bx(.03,.62,.6,.012),G,x-.01,1.84,-.85); fuse([1.62,2.05].map(y=>at(cy(.02,.02,.12,10),x-.035,y,-.53)),STEEL); add(bx(.02,.025,.14),STEEL,x-.045,1.84,-1.03);
    [.0,.22].forEach(z=>{ put(lathe([[0,0],[.085,.01],[.095,.03],[.095,.62],[.07,.7],[.03,.73],[.03,.79],[0,.79]],18),z?P1:STEEL,x-.115,DECK+.02,z-.2); put(cy(.04,.04,.03,12),STEEL,x-.115,DECK+.8,z-.2); }); [1.6,1.98].forEach(y=>add(bx(.21,.03,.46,.008),STEEL,x-.105,y,-.09));
    add(bx(.2,.42,.34,.03),P1,x-.12,DECK+.24,.36); fuse([-.1,0,.1].map(k=>at(cy(.01,.01,.12,8),x-.12,DECK+.48,.36+k)),STEEL); add(bx(.22,.02,.36),STEEL,x-.12,DECK+.26,.36); }

  // ---------- work platform over the forward engine deck: railed tray with spare road wheels, jack, blocks ----------
  add(bx(.78,.05,2.0,.01),P1,-1.68,DECK+.055,-.28); fuse(row(-1.2,.65,14,z=>at(bx(.7,.008,.02),-1.68,DECK+.083,z)),STEEL); [-2.02,-1.34].forEach(x=>add(bx(.06,.06,1.9),STEEL,x,DECK+.02,-.28));
  basket([[-1.32,-1.27],[-2.06,-1.27],[-2.06,.71],[-1.32,.71]],[DECK+.09,DECK+.2,DECK+.31],.25);
  function spare(x,y,z,rx,rz){ const g=group(x,y,z); g.rotation.set(rx,.3,rz); [-.125,.125].forEach(q=>{ add(WG.tyreG,RUB,0,q,0,g); add(WG.discG,W,0,q,0,g); add(WG.backG,W,0,q,0,g); }); add(WG.ribG,W,0,.125,0,g); add(WG.hubG,W,0,.225,0,g); add(WG.boltG,STEEL,0,.125,0,g); }
  spare(-1.7,DECK+.302,-.84,0,0); spare(-1.7,DECK+.302,-.06,0,0); spare(-1.7,DECK+.736,-.84,0,0); [-.84,-.06].forEach((z,i)=>{ const y=DECK+(i?.545:.98); add(bx(.86,.012,.045),RUB,-1.7,y,z); fuse([-.425,.425].map(k=>at(bx(.012,y-DECK-.08,.045),-1.7+k,(y+DECK+.08)/2,z)),RUB); });
  add(bx(.5,.2,.22,.012),WOOD,-1.72,DECK+.18,.52); add(bx(.44,.13,.2,.01),WOOD,-1.7,DECK+.345,.52); [-.14,.14].forEach(k=>add(bx(.03,.36,.23),RUB,-1.71+k,DECK+.245,.52));

  // =====================================================================
  // CRANE: slewing column at the right front, box jib stowed to the rear
  // =====================================================================
  const CX=1.78, CZ=1.06, JY=2.5;
  frustum([[CX-.52,.58],[CX+.5,.58],[CX+.5,1.51],[CX-.52,1.51]],[[CX-.46,.58],[CX+.42,.58],[CX+.42,1.51],[CX-.46,1.51]],DECK-.01,1.6,G); put(cy(.42,.44,.07,40),STEEL,CX,1.63,CZ); bolts(Array.from({length:20},(_,i)=>[CX+Math.cos(i*PI/10)*.4,1.67,CZ+Math.sin(i*PI/10)*.4]),'y',STEEL);
  const crane=group(CX,1.66,CZ); crane.name='crane';
  put(cy(.35,.37,.1,36),P1,0,.05,0,crane); put(lathe([[.33,.08],[.3,.14],[.27,.2],[.26,.5],[0,.5]],32),GS,0,0,0,crane); SIDES.forEach(s=>{ extrude([[-.3,.32],[.24,.3],[.3,.72],[.22,1.0],[.02,1.0],[-.12,.62],[-.34,.5]],.05,G,s*.2,crane,.008); put(cy(.09,.09,.07,20),P1,.12,.86,s*.235,crane,HP); put(cy(.05,.05,.09,16),STEEL,.12,.86,s*.235,crane,HP); });
  add(bx(.34,.26,.12,.012),P1,.05,.35,-.3,crane); put(cy(.09,.09,.18,18),P1,-.02,.3,.3,crane,HP); cable([[.02,.42,.3],[.2,.6,.27],[.24,.78,.17]],.014,RUB,crane,16); cable([[-.04,.42,.3],[.1,.62,.29],[.2,.84,.18]],.014,RUB,crane,16);
  // jib: outer and inner box sections, wear collars, rope guides, head sheaves and hook block. runs towards -x
  const J=group(.12,.86,0,crane); J.rotation.z=.012;
  add(bx(3.75,.32,.27,.018),G,-1.72,0,0,J); fuse([at(bx(3.6,.04,.02),-1.72,.12,.14),at(bx(3.6,.04,.02),-1.72,.12,-.14),at(bx(3.6,.04,.02),-1.72,-.12,.14),at(bx(3.6,.04,.02),-1.72,-.12,-.14)],G,J); [-3.58,-2.4,-1.1,0].forEach(x=>add(bx(.09,.37,.32,.01),P1,x,0,0,J));
  add(bx(.72,.23,.19,.012),P1,-3.9,0,0,J); add(bx(.05,.29,.25,.01),STEEL,-4.1,0,0,J); SIDES.forEach(s=>extrude([[-4.55,-.2],[-4.42,-.26],[-4.18,-.12],[-4.14,.12],[-4.42,.18],[-4.55,.08]],.025,P1,s*.1,J,0));
  const sheave=lathe([[0,-.03],[.1,-.03],[.105,-.02],[.085,0],[.105,.02],[.1,.03],[0,.03]],22); [-.045,.045].forEach(k=>{ put(sheave,STEEL,-4.44,-.1,k,J,HP); put(sheave,STEEL,-4.4,.1,k,J,HP); }); put(cy(.022,.022,.25,10),STEEL,-4.44,-.1,0,J,HP); put(cy(.022,.022,.25,10),STEEL,-4.4,.1,0,J,HP);
  [-.045,.045].forEach(k=>{ rod([-.25,.3,k],[-4.4,.205,k],.0085,ROPE,J,6); rod([-4.52,-.12,k],[-4.45,-.34,k*.8],.0085,ROPE,J,6); }); [-1.1,-2.4,-3.58].forEach((x,i)=>{ add(bx(.05,.12-i*.02,.17),P1,x,.22-i*.012,0,J); });
  add(bx(.13,.2,.15,.02),P1,-4.44,-.42,0,J); put(cy(.075,.075,.16,18),STEEL,-4.44,-.38,0,J,HP); put(tor(.06,.024,8,18,PI*1.5),STEEL,-4.44,-.58,0,J,0,0,-.4); rod([-4.44,-.5,0],[-4.44,-.55,0],.03,STEEL,J,10); rod([-4.5,-.5,.0],[-4.05,-.13,0],.01,ROPE,J,6);
  // hoist drum on the jib root, lift ram beneath, stripe on the jib roof
  put(cy(.12,.12,.24,22),ROPE,-.18,.3,0,J,HP); fuse(row(-.1,.1,9,z=>at(tor(.121,.012,6,22),-.18,.3,z)),ROPE,J); SIDES.forEach(s=>{ put(cy(.165,.165,.022,24),P1,-.18,.3,s*.135,J,HP); add(bx(.12,.2,.03),P1,-.18,.22,s*.155,J); }); put(cy(.08,.08,.18,18),P1,-.18,.3,.24,J,HP);
  add(bx(.9,.01,.2),TEAM,-1.75,.164,0,J); rod([-.12,-.42,0],[-.95,-.27,0],.075,P1,J,20); rod([-.93,-.273,0],[-1.45,-.18,0],.045,LAMP,J,16); add(bx(.14,.12,.2,.012),P1,-1.47,-.19,0,J); cable([[-.4,-.44,.08],[-.2,-.5,.14],[.0,-.34,.2]],.012,RUB,J,14); fuse([-.8,-1.9,-3].map(x=>at(bx(.02,.03,.03),x,0,.15)),STEEL,J); cable([[.0,.08,.16],[-.8,.03,.165],[-2.2,.0,.165],[-3.5,.02,.175]],.012,RUB,J,30);
  // travel lock at the rear of the engine deck
  { const x=-1.98+.0, y1=2.33; SIDES.forEach(s=>beam([x-.36,DECK,CZ+s*.2],[x-.36,y1-.04,CZ+s*.17],.09,.05,P1)); beam([x-.7,DECK+.02,CZ],[x-.36,1.98,CZ],.05,.05,P1); add(bx(.14,.05,.46,.008),STEEL,x-.36,y1-.02,CZ); SIDES.forEach(s=>add(bx(.12,.34,.03),STEEL,x-.36,y1+.12,CZ+s*.19)); add(bx(.4,.025,.52),P1,x-.45,DECK+.01,CZ); bolts([-.16,.16].flatMap(a=>[-.22,.22].map(b=>[x-.45+a,DECK+.03,CZ+b])),'y',STEEL); add(bx(.05,.05,.42),STEEL,x-.36,1.95,CZ); }
  // right shelf under the jib: tool chests, snatch blocks, tools
  bin(.72,DECK-.005,.98,.88,.42,.6,1,G); bin(-.28,DECK-.005,.98,1.0,.42,.6,1,G); [[1.0,.98]].forEach(([x,z])=>{ put(cy(.13,.13,.07,22),P1,x,DECK+.455,z+.1); put(cy(.05,.05,.1,14),STEEL,x,DECK+.46,z+.1); });
  roll(-1.18,DECK+.13,1.05,.42,.13,NET,undefined); tools(-.2,DECK+.425,1.08,0);
  projectCamo();
}});
