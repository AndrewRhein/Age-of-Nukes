// Heavy flamethrower tank: Type 96 chassis with an armoured box of 22 thermobaric rocket tubes. +X front, +Y up, +Z right, metres.
registerVehicle({ id:'cn-flametank', nation:'China', name:'Type 96 heavy flamethrower', role:'Flame tank — 22 thermobaric rockets in an armoured launcher box', build(K){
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
      for(let i=0;i<n;i++){ const u=(i+.8)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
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
  // soft three-tone woodland scheme: muted green, dark green, sand
  const CAM = (() => { const n=128, a=document.createElement('canvas'); a.width=a.height=n; const g=a.getContext('2d'); let s=5231; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    g.fillStyle='#474f38'; g.fillRect(0,0,n,n);
    [['#645f46',7,8,16],['#30382b',9,8,16]].forEach(([c,k,lo,hi])=>{ g.fillStyle=c; for(let i=0;i<k;i++){ const x=r()*n,y=r()*n,R=lo+r()*(hi-lo),t=r()*3, P=Array.from({length:14},(_,j)=>{ const q=j/14*PI*2, d=R*(.65+r()*.55); return [Math.cos(q)*d*1.6,Math.sin(q)*d*.75]; });
      [-n,0,n].forEach(ox=>[-n,0,n].forEach(oy=>{ g.save(); g.translate(x+ox,y+oy); g.rotate(t); g.beginPath(); P.forEach((p,j)=>{ const q=P[(j+1)%14], mx=(p[0]+q[0])/2, my=(p[1]+q[1])/2; j?g.quadraticCurveTo(p[0],p[1],mx,my):g.moveTo(mx,my); }); g.closePath(); g.fill(); g.restore(); })); } });
    const b=document.createElement('canvas'); b.width=b.height=512; const h=b.getContext('2d'); h.imageSmoothingEnabled=true; h.drawImage(a,0,0,512,512);
    const t=new THREE.CanvasTexture(b); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(.24,.24); return t; })();
  const G = cam({}), E = G, P1 = paint(0x565e41), P2 = paint(0x49513a), W = paint(0x474f38), LOG = M(0x443a2c,{roughness:.95}), AMB = M(0x7a4d1c,{roughness:.4}), HEAT = paint(0x6a6a54), NOSE = M(0x74735f,{roughness:.6,flatShading:false}), RAM = M(0x8d9089,{roughness:.3,metalness:.5});

  // =====================================================================
  // HULL (Type 96 family): 6.4 m tub, flat sloped glacis with reactive blocks, driver on the left, bins along both fenders
  // =====================================================================
  const DECK=1.42, GX=2.06, SL=.42, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, RR=-3.2;
  extrude([[RR,.7],[RR+.16,.49],[2.55,.49],[3.16,.9],[3.16,.935],[2.06,1.395],[RR,1.395]],2.1,G,0,undefined,.012);
  extrude([[RR-.01,1.06],[2.9,1.06],[GX,DECK],[RR-.01,DECK]],2.56,G,0,undefined,.01);
  SIDES.forEach(s=>{
    extrude([[RR-.1,1.09],[2.85,1.09],[2.85,1.106],[RR-.1,1.106]],.5,P1,s*1.5,undefined,0); extrude([[2.84,1.09],[3.12,1.03],[3.26,.93],[3.27,.945],[3.13,1.05],[2.84,1.106]],.6,P1,s*1.43,undefined,0);
    [2.5,1.25,0,-1.25,-2.5].forEach(x=>add(bx(.02,.1,.4),P2,x,1.04,s*1.46)); put(bx(.02,.32,.56),RUB,3.26,.8,s*1.42,undefined,0,0,.12); put(bx(.02,.4,.56),RUB,RR-.09,.9,s*1.42);
    light(2.72,glY(2.72)+.19,s*1.1,s,P1,undefined,s<0); hook(3.2,.92,s*.76,1,P1); add(bx(.08,.06,.07,.01),P1,2.92,1.13,s*1.6); add(bx(.01,.035,.05),AMB,2.965,1.135,s*1.6);
  });
  fuse([at(bx(.014,.012,2.5),GX,DECK+.002,0),at(bx(5.2,.012,.014),-.55,DECK,1.28),at(bx(5.2,.012,.014),-.55,DECK,-1.28)],P2);
  const GLc=group(GX,DECK,0); GLc.rotation.z=-GA;
  [[.3,.62],[.65,.97]].forEach(([a,b],r)=>{ [-1.0,-.6,-.2,.2,.6,1.0].forEach((z,i)=>{ if(r&&Math.abs(z)>.9) return; add(bx(b-a-.02,.075,.385,.014),(i+r)%3?G:P1,(a+b)/2,.04,z,GLc); bolts([[a+.05,.08,z-.15],[a+.05,.08,z+.15],[b-.06,.08,z-.15],[b-.06,.08,z+.15]],'y',STEEL,GLc); }); });
  fuse([at(bx(.03,.09,2.3),.2,.04,0)],P1,GLc);
  put(bx(.03,.36,1.98,.01),P1,3.0,.66,0,undefined,0,0,-.95); for(let i=0;i<6;i++) add(bx(.05,.1,.17,.012),LINK,3.18,.92,-.5+i*.2);
  // driver, left; ventilator and stowed periscope covers, right
  hatch(1.74,DECK-.005,-.62,.27,G,undefined,PI*.8); [-.45,.0,.45].forEach(a=>scope(1.74+Math.cos(a)*.38,DECK-.005,-.62+Math.sin(a)*.38,a,P1,undefined,.14)); put(lathe([[.15,0],[.15,.04],[.1,.08],[0,.09]],22),P1,1.72,DECK-.005,.05); panel(1.62,DECK,.7,.6,.62,P1);
  // ---------- engine deck ----------
  panel(-1.62,DECK,-.62,.5,1.05,G); panel(-1.62,DECK,.62,.5,1.05,G); grille(-2.12,DECK,0,.4,2.1,9,P1); grille(-2.78,DECK,0,.66,2.1,14,P1); [[-1.55,-.6],[-1.55,.6]].forEach(([x,z])=>{ grab([x,DECK+.02,z-.08],[x,DECK+.02,z+.08],[0,.04,0],STEEL); put(cy(.065,.07,.03,18),P2,x-.12,DECK+.03,z+.3); });
  [[2.0,-1.18],[2.0,1.18],[-3.12,-1.18],[-3.12,1.18]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,z,undefined,0,HP));
  // fender stowage: bins left with the exhaust box, fuel cells right
  [[2.2,.8],[1.32,.86],[.42,.86],[-.48,.86],[-1.32,.74]].forEach(([x,l],i)=>bin(x,1.106,-1.51,l,.235,.37,-1,i%2?P1:G)); bin(-2.88,1.106,-1.51,.62,.22,.37,-1,G);
  [[2.1,.9],[1.14,.94],[.16,.94],[-.82,.94]].forEach(([x,l])=>cell(x,1.106,1.51,l,.235,.37,1,G)); bin(-1.8,1.106,1.51,.88,.235,.37,1,P1); bin(-2.76,1.106,1.51,.86,.22,.37,1,G); cable([[2.5,1.2,1.32],[1.5,1.38,1.31],[-1.2,1.38,1.31],[-1.32,1.2,1.31]],.013,STEEL,undefined,30);
  add(bx(.7,.23,.4,.02),P2,-2.12,1.225,-1.51); add(bx(.6,.16,.02),SOOT,-2.12,1.225,-1.715); for(let i=0;i<8;i++) put(bx(.02,.16,.035),SOOT,-2.4+i*.08,1.225,-1.725,undefined,0,.5); add(bx(.66,.008,.38),SOOT,-2.12,1.342,-1.51);
  SIDES.forEach(s=>{ towCable([[2.3,1.36,s*1.18],[1.5,1.436,s*1.21],[.4,1.436,s*1.23],[-.8,1.436,s*1.23],[-2.0,1.436,s*1.22],[-3.0,1.436,s*1.17]]); [1.4,.1,-1.3,-2.5].forEach(x=>add(bx(.03,.045,.07),STEEL,x,DECK+.012,s*1.225)); });
  // ---------- side skirts: reactive boxes forward, ribbed plates aft, one continuous stripe ----------
  SIDES.forEach(s=>{ const z=s*1.74; for(let i=0;i<7;i++){ const x=2.52-i*.85; add(bx(.832,.5,.022,.006),i%2?P1:G,x,.81,z); add(bx(.82,.12,.014),RUB,x,.51,z-s*.004); bolts(row(-.35,.35,5,v=>[x+v,1.02,z+s*.016]),'z',STEEL);
      if(i<4) [-.205,.205].forEach(k=>{ add(bx(.385,.4,.075,.014),(i+(k>0))%3?G:P1,x+k,.81,z+s*.05); add(bx(.3,.012,.006),GAP,x+k,.69,z+s*.089); bolts([[x+k-.15,.95,z+s*.09],[x+k+.15,.95,z+s*.09],[x+k-.15,.65,z+s*.09],[x+k+.15,.65,z+s*.09]],'z',STEEL); });
      else fuse([-.27,0,.27].map(k=>at(bx(.022,.44,.012),x+k,.8,z+s*.014)),P1); }
    add(bx(5.95,.05,.012),TEAM,-.02,1.075,s*1.755); });
  // ---------- stern: levelling jacks, lamps, spare links ----------
  SIDES.forEach(s=>{ const x=RR-.12, z=s*.98; add(bx(.14,.5,.26,.015),P1,RR-.05,1.12,z); put(cy(.085,.085,.62,22),P1,x-.06,1.14,z); put(cy(.095,.095,.05,22),STEEL,x-.06,.84,z); put(cy(.055,.055,.2,18),RAM,x-.06,.74,z); put(lathe([[.0,0],[.17,0],[.17,.03],[.07,.07],[0,.07]],22),P2,x-.06,.6,z); put(cy(.06,.075,.05,18),P2,x-.06,1.47,z); cable([[x-.02,1.38,z-s*.09],[x+.08,1.45,z-s*.22],[RR+.05,1.42,z-s*.3]],.013,RUB,undefined,14);
    add(bx(.05,.1,.13,.01),P1,RR-.09,1.2,s*1.5); add(bx(.012,.06,.08),TAIL,RR-.12,1.2,s*1.5); add(bx(.05,.03,.4),P1,RR-.06,1.15,s*1.36); hook(RR-.03,.7,s*.62,-1,P1); });
  add(bx(.03,.3,1.3),P1,RR-.015,1.2,0); for(let i=0;i<4;i++) add(bx(.05,.055,.5,.01),LINK,RR-.04,.86+i*.07,0); put(cy(.085,.092,1.5,16),LOG,RR-.12,1.28,0,undefined,HP); [-.55,.55].forEach(z=>{ put(tor(.095,.008,5,18),STEEL,RR-.12,1.28,z); add(bx(.1,.05,.05),STEEL,RR-.04,1.24,z); }); bolts(row(-.9,.9,11,z=>[RR-.004,1.36,z]),'x',STEEL);

  runningGear({tz:1.36,tw:.56,pitch:.137,wr:.385,wx:[2.12,1.3,.46,-.38,-1.22,-2.06],id:[2.84,.63,.25],sp:[-2.78,.66,.28],rr:[1.5,.05,-1.45],ry:.925,rin:.08,sag:.026,wm:W,bolts:10,ribs:8});

  // =====================================================================
  // TURNTABLE: low armoured deckhouse with yoke cheeks, day/night sight, smoke dischargers
  // =====================================================================
  const T=group(-.35,DECK,0), PX=-1.1, PY=.62;
  put(cy(1.16,1.18,.06,44),P1,0,.03,0,T); put(cy(1.1,1.1,.08,44),GAP,0,.05,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.12,.062,Math.sin(i*PI/14)*1.12]),'y',STEEL,T,.012);
  const h0=[[1.3,.6],[.9,1.02],[-1.35,1.08],[-1.55,.9]], h1=[[1.12,.56],[.82,.92],[-1.3,1.0],[-1.48,.86]];
  frustum(mir(h0),mir(h1),.08,.4,G,T); fuse([at(bx(1.9,.012,.012),-.2,.402,.5),at(bx(1.9,.012,.012),-.2,.402,-.5)],P2,T);
  SIDES.forEach(s=>{ const f0=facet(h0,h1,.08,.4,0,s), f1=facet(h0,h1,.08,.4,1,s); tile(f0,.04,.96,.08,.92,.05,G,T,true,[-.2,.2,0]); [[.02,.3],[.32,.62],[.64,.97]].forEach(([a,b],i)=>tile(f1,a,b,.08,.92,.045,i%2?P1:G,T,true,[-.2,.2,0]));
    // yoke cheek plates carrying the trunnions
    extrude([[-1.5,.3],[-.55,.3],[-.8,.7],[-.95,.8],[-1.28,.8],[-1.44,.66]],.09,G,s*.92,T,.012); put(cy(.15,.15,.05,26),P1,PX,PY,s*.985,T,HP); put(cy(.09,.09,.04,22),STEEL,PX,PY,s*1.02,T,HP); bolts(Array.from({length:8},(_,i)=>[PX+Math.cos(i*PI/4)*.122,PY+Math.sin(i*PI/4)*.122,s*1.014]),'z',STEEL,T);
    // elevation rams lying in the deckhouse roof
    add(bx(.2,.12,.18,.015),P1,.92,.42,s*.5,T); put(cy(.07,.07,1.15,20),P1,.32,.455,s*.5,T,0,0,HP); put(cy(.045,.045,.35,18),RAM,-.42,.455,s*.5,T,0,0,HP); add(bx(.16,.12,.16,.015),P1,-.6,.45,s*.5,T);
    smoke(.62,.3,s*1.05,s*1.0,4,1,P1,T); });
  // ---------- launcher pack ----------
  const B=group(PX,PY,0,T);
  const BL=4.25, X0=-.42, X1=X0+BL, H0=.0, HB=1.16, HW=1.42, CH=.24, PZ=.325, RT=.128, tubeZ=[], rowsY=[.245,.57,.895]; [-1,1].forEach(s=>[.19,.515,.84,1.165].forEach(k=>tubeZ.push(s*k)));
  const oct=(d,c)=>[[-HW+d,H0+d+.08],[-HW+d+.08,H0+d],[HW-d-.08,H0+d],[HW-d,H0+d+.08],[HW-d,H0+HB-d-c],[HW-d-c,H0+HB-d],[-HW+d+c,H0+HB-d],[-HW+d,H0+HB-d-c]];
  const slabX=(pts,holes,d,x,mat,par)=>{ const sh=new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))); (holes||[]).forEach(h=>sh.holes.push(h)); const g=new THREE.ExtrudeGeometry(sh,{depth:d,bevelEnabled:false,curveSegments:10}); g.rotateY(HP); return add(g,mat,x,0,0,par); };
  const circ=(z,y,r)=>{ const p=new THREE.Path(); p.absarc(-z,y,r,0,PI*2,true); return p; }, ringP=(d,c)=>new THREE.Path(oct(d,c).map(p=>new THREE.Vector2(-p[0],p[1])).reverse());
  slabX(oct(0,CH),[ringP(.045,CH*.96)],BL,X0,G,B);                                       // armour shell, open both ends
  const cells=tubeZ.flatMap(z=>rowsY.map(y=>[z,y])).filter(([z,y])=>!(Math.abs(z)>1.1&&y>.85));
  slabX(oct(.04,CH*.96),cells.map(([z,y])=>circ(z,y,RT)),.035,X1-.13,P2,B); slabX(oct(.04,CH*.96),null,.03,X0+.08,P2,B);
  // tubes: rolled lips, bores running back into shadow, rocket noses seated inside
  const lip=lathe([[.136,-.02],[.136,.045],[.128,.06],[.118,.06],[.112,.052],[.112,-.4]],24), nose=lathe([[.104,-.3],[.104,-.2],[.09,-.12],[.06,-.05],[.028,-.012],[.024,.02],[0,.022]],20), bore=cy(.112,.112,.02,20), rearC=lathe([[.122,0],[.118,.018],[.1,.03],[.055,.03],[.05,.02],[0,.02]],20);
  cells.forEach(([z,y])=>{ put(lip,HEAT,X1-.095,y,z,B,0,0,-HP); put(nose,NOSE,X1-.2,y,z,B,0,0,-HP); put(bore,GAP,X1-.49,y,z,B,0,0,-HP); put(rearC,P1,X0+.082,y,z,B,0,0,HP); });
  { const pc=[]; tubeZ.forEach(z=>rowsY.forEach(y=>{ if(!(Math.abs(z)>1.1&&y>.85)) pc.push([X1-.092,y-.1625,z],[X1-.092,y+.1625,z]); })); bolts(pc,'x',STEEL,B,.011); }
  add(bx(.05,HB-.1,.05),P1,X1-.09,HB/2,0,B);                                            // spine between the two halves
  // armour: bolted side plates in five panels, roof plates, frames, lifting eyes, hinged front hood lip
  const PN=5, pl=(BL-.12)/PN; for(let i=0;i<PN;i++){ const x=X0+.06+pl*(i+.5); SIDES.forEach(s=>{ add(bx(pl-.03,.68,.035,.008),i===2?P1:G,x,.47,s*(HW+.012),B); bolts(row(-pl*.42,pl*.42,4,v=>[x+v,.77,s*(HW+.034)]).concat(row(-pl*.42,pl*.42,4,v=>[x+v,.17,s*(HW+.034)])),'z',STEEL,B);
      const q=[[x-pl/2+.015,HB-CH,s*HW],[x+pl/2-.015,HB-CH,s*HW],[x+pl/2-.015,HB,s*(HW-CH)],[x-pl/2+.015,HB,s*(HW-CH)]]; tile(q,0,1,.08,.92,.025,G,B,true,[1.5,.5,0]);
      if(i!==3) tile([[x-pl/2+.015,HB,s*.03],[x+pl/2-.015,HB,s*.03],[x+pl/2-.015,HB,s*(HW-CH-.02)],[x-pl/2+.015,HB,s*(HW-CH-.02)]],0,1,0,1,.022,i===1&&s>0?P1:G,B,true,[1.5,.5,0]); else { add(bx(pl-.03,.022,HW-CH-.05),G,x,HB+.008,s*(HW-CH+.03)/2,B); add(bx(.34,.008,1.1),TEAM,x,HB+.022,s*.575,B); }
      if(i===0||i===4) put(tor(.045,.014,6,14),STEEL,x,HB+.05,s*.95,B); });
  }
  [X0+.03,X1-.03].forEach(x=>{ slabX(oct(-.025,CH),[ringP(.03,CH)],.06,x-.03,P1,B); });
  SIDES.forEach(s=>{ fuse([X0+pl+.06,X0+pl*2+.06,X0+pl*3+.06,X0+pl*4+.06].map(x=>at(bx(.05,.74,.05),x,.47,s*(HW+.02))),P2,B); add(bx(BL-.5,.05,.03),P1,X0+BL/2,.06,s*(HW+.012),B); [.5,2.2].forEach(x=>grab([x,.5,s*(HW+.03)],[x+.26,.5,s*(HW+.03)],[0,0,s*.045],STEEL,B));
    // under-frame rails, trunnion ears and the forward rest pads
    add(bx(3.5,.13,.14,.012),P1,1.2,-.05,s*.72,B); add(bx(.42,.3,.09,.012),P1,0,.02,s*.84,B); fuse(row(-.3,2.7,7,x=>at(bx(.03,.12,.2),x,-.05,s*.72)),P2,B); });
  put(cy(.075,.075,1.8,22),STEEL,0,0,0,B,HP); [.3,1.6,2.8].forEach(x=>add(bx(.12,.1,1.5,.01),P1,x,-.06,0,B));
  // travel rest on the hull nose of the turntable
  SIDES.forEach(s=>{ add(bx(.12,.2,.16,.012),P1,1.0,.46,s*.72,T); add(bx(.14,.03,.18),RUB,1.0,.555,s*.72,T); });
  // rear doors with latches and firing cables
  fuse([-.71,.71].flatMap(z=>[at(bx(.02,.03,1.2),X0+.06,.08,z),at(bx(.02,.03,1.0),X0+.06,HB-.09,z)]),P1,B); SIDES.forEach(s=>cable([[X0+.06,.12,s*.5],[X0-.08,-.02,s*.52],[X0-.02,-.16,s*.5],[X0+.15,-.2,s*.45]],.02,RUB,B,16));
  // sight head on the left front of the deckhouse, laser rangefinder, met mast and aerials on the turntable tail
  { const S=group(.35,.24,-1.58,T); add(bx(.5,.1,.62,.012),P1,0,-.05,.3,S); fuse([-.18,.18].map(k=>at(bx(.03,.2,.4),k,-.1,.3)),P2,S); put(cy(.15,.17,.1,26),P1,0,.04,0,S); put(cy(.12,.12,.12,26),STEEL,0,.13,0,S);
    add(bx(.42,.42,.34,.022),G,0,.38,0,S); add(bx(.012,.26,.26),GAP,.212,.4,0,S); put(cy(.075,.075,.014,20),GLASS,.219,.44,-.045,S,0,0,HP); put(cy(.042,.042,.014,18),GLASS,.219,.33,.06,S,0,0,HP); add(bx(.012,.05,.09),GLASS,.219,.47,.075,S); put(bx(.16,.012,.36),P1,.27,.59,0,S,0,0,.1); put(bx(.16,.36,.012),P1,.28,.39,-.18,S,0,.2); bolts(row(-.16,.16,4,v=>[v,.594,-.12]).concat(row(-.16,.16,4,v=>[v,.594,.12])),'y',STEEL,S,.011); grab([-.08,.59,0],[.08,.59,0],[0,.035,0],STEEL,S); cable([[-.2,.3,.05],[-.3,.12,.12],[-.24,0,.3],[-.2,-.02,.5]],.014,RUB,S,14); }
  put(cy(.022,.03,.05,12),DARK,-3.05,DECK+.02,.95); put(cy(.011,.011,.6,8),STEEL,-3.05,DECK+.33,.95); fuse([at(cy(.03,.03,.06,12),-3.05,DECK+.64,.95),at(bx(.16,.012,.012),-3.05,DECK+.55,.95)],DARK);
  whip(-3.0,DECK-.01,-1.15,2.3); whip(-3.0,DECK-.01,1.18,1.8);

  // project the scheme in model space so patches run on across neighbouring plates at one scale
  K.root.updateMatrixWorld(true);
  { const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==CAM) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
}});
