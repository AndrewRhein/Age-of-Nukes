// PLZ-05: 155 mm self-propelled howitzer. Front-engined tracked hull, big slab turret at the rear, 52-calibre gun.
registerVehicle({ id:'cn-plz05', nation:'China', name:'PLZ-05', role:'Self-propelled artillery — 155 mm howitzer', build(K){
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
    if(c.fd){ const t=c.id; c.id=c.sp; c.sp=t; }   // front drive: sprocket ahead, idler behind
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
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]+(c.fd?.3:-.3),c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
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
  // main gun: sleeve sections, clamps, bore evacuator, reference mirror, bored muzzle. origin at the trunnion, x0 = where the tube leaves the mantlet

  // flat-bar cage: thin horizontal slats on posts between plan points

  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer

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
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }

  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
  // =====================================================================
  // surface frame: local +z points away from the plate (heading ry), y runs up it, tilt leans the plate back
  const face = (x,y,z,ry,tilt,par) => { const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(-(tilt||0),ry,0); return g; };
  const outward = sd => sd>0 ? 0 : Math.PI;
  // flush access door on a face frame: shadow gap, leaf, pressed ribs, hinges, lever
  function door(g,w,h,mat,x=0,y=0){
    add(bx(w+.03,h+.03,.012),GAP,x,y,.004,g); add(bx(w,h,.03,.01),mat,x,y,.016,g);
    fuse([at(bx(w*.8,.022,.012),x,y+h*.36,.034),at(bx(w*.8,.022,.012),x,y-h*.36,.034),at(bx(.022,h*.72,.012),x-w*.4,y,.034),at(bx(.022,h*.72,.012),x+w*.4,y,.034)],mat,g);
    fuse([-.3,.3].map(k=>at(cy(.019,.019,.12,10),x+w/2+.012,y+k*h,.03)),STEEL,g);
    fuse([at(cy(.026,.026,.05,12),x-w*.31,y,.045,HP),at(bx(.022,.15,.016),x-w*.31,y-.05,.07)],STEEL,g);
    bolts(row(-h*.42,h*.42,5,k=>[x+w*.46,y+k,.032]),'z',STEEL,g,.009);
  }
  // stowage locker standing off a face frame, lid overlapping the front, two hasps
  function locker(g,w,h,d,mat,x=0,y=0){
    add(bx(w,h-.02,d,.016),mat,x,y-.01,d/2,g); add(bx(w+.016,.05,d+.016,.01),mat,x,y+h/2-.022,d/2,g);
    fuse([-.3,.3].map(k=>at(bx(.03,.08,.014),x+k*w,y+h/2-.07,d+.012)),STEEL,g);
    fuse([at(bx(w*.84,.013,.008),x,y-h*.05,d+.003),at(bx(w*.84,.013,.008),x,y-h*.28,d+.003)],mat,g);
  }
  // upright louvred intake on a face frame
  function louvre(g,w,h,n,mat,x=0,y=0){
    add(bx(w,h,.012),GAP,x,y,.004,g); fuse([at(bx(w+.04,.03,.034),x,y+h/2,.014),at(bx(w+.04,.03,.034),x,y-h/2,.014),at(bx(.03,h,.034),x-w/2,y,.014),at(bx(.03,h,.034),x+w/2,y,.014)],mat,g);
    for(let i=0;i<n;i++) put(bx(w-.03,.007,+(h/n*.8).toFixed(4)),mat,x,y-h/2+h*(i+.5)/n,.016,g,.75);
  }
  // 155 mm ordnance: cradle, recoil cylinders, stepped tube, fume extractor, multi-baffle brake. axis +x
  function howitzer(par,x0,x1,mat,o){
    const tube=(a,b,ra,rb,m,y=0,z=0,s=24)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,par,0,0,-HP), L=x1-x0, e0=x0+L*o.ev, e1=e0+o.el, bs=x1-o.bl, c1=x0+o.cr;
    tube(x0-.1,c1-.1,.215,.205,mat); tube(c1-.1,c1,.205,.165,mat); tube(c1-.02,c1+.03,.17,.17,STEEL);
    SIDES.forEach(k=>{ tube(x0-.1,c1-.16,.062,.062,mat,.225,k*.115,18); tube(c1-.16,c1-.1,.05,.05,STEEL,.225,k*.115,16); [.12,.45,.8].forEach(t=>tube(x0+t*o.cr-.018,x0+t*o.cr+.018,.069,.069,STEEL,.225,k*.115,18)); });
    [.12,.45,.8].forEach(t=>add(bx(.05,.12,.3,.01),mat,x0+t*o.cr,.17,0,par));
    if(!o.el){ tube(c1,bs-.05,.14,.108,mat,0,0,28); for(let i=1;i<6;i++){ const x=c1+(bs-c1)*i/6, r=.144-.032*i/6; tube(x-.018,x+.018,r+.004,r+.004,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.01,0,par); } fuse([at(bx(bs-c1-.3,.006,.012),(c1+bs)/2,.126,0,0,0,-.0066)],GAP,par); }
    else { tube(c1,e0,.142,.132,mat); [c1+(e0-c1)*.45].forEach(x=>tube(x-.025,x+.025,.148,.148,STEEL));
    tube(e0-.04,e0+.05,.14,o.er,mat); tube(e0+.05,e1-.05,o.er,o.er,mat,0,0,28); tube(e1-.05,e1+.05,o.er,.13,mat); [e0+.08,e1-.08].forEach(x=>tube(x-.014,x+.014,o.er+.006,o.er+.006,STEEL,0,0,28));
    bolts(Array.from({length:8},(_,i)=>[e0+.14,Math.cos(i*PI/4)*o.er,Math.sin(i*PI/4)*o.er]),'x',STEEL,par,.012);
    tube(e1+.03,bs-.05,.127,.11,mat); }
    tube(bs-.14,bs-.02,.118,.128,STEEL); tube(bs-.03,x1-.02,.088,.088,GAP,0,0,20);
    const n=o.n, p=o.bl/n; for(let i=0;i<=n;i++) tube(bs+i*p*.96-.0,bs+i*p*.96+.04,o.br,o.br*.97,STEEL,0,0,26);
    SIDES.forEach(k=>{ put(bx(o.bl,.045,o.br*1.25,.01),STEEL,bs+o.bl/2,k*o.br*.72,0,par); });
    for(let i=0;i<n;i++) SIDES.forEach(k=>put(bx(.016,o.br*1.3,o.br*.55),STEEL,bs+(i+.55)*p*.96+.02,0,k*o.br*.62,par,0,-k*.45));
    tube(x1-.045,x1+.004,o.br*.9,o.br*.82,STEEL); tube(x1-.0,x1+.008,.077,.077,GAP,0,0,20);
  }
  const ring = mir;
  // =====================================================================
  // HULL: 7.2 m tub, engine in front right, driver front left, long shallow glacis, sponsons over the tracks
  // =====================================================================
  const DECK=1.58, GX=1.8, SL=.34, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, HZ=1.62;
  extrude([[-3.55,.7],[-3.4,.47],[2.75,.47],[3.4,.9],[3.42,.95],[1.85,1.53],[-3.57,1.53]],2.1,G,0,undefined,.012);
  extrude([[-3.6,1.07],[3.29,1.07],[GX,DECK],[-3.6,DECK]],HZ*2,G,0,undefined,.012);
  SIDES.forEach(sd=>{
    extrude([[3.2,1.09],[3.44,1.03],[3.57,.92],[3.58,.93],[3.46,1.05],[3.2,1.115]],.6,G,sd*1.33,undefined,0);
    put(bx(.02,.3,.54),RUB,3.56,.79,sd*1.33,undefined,0,0,.12); put(bx(.02,.44,.54),RUB,-3.6,.87,sd*1.33);
    add(bx(.012,.012,.6),P1,-3.6,1.57,sd*1.3); [2.4,1.2,0,-1.2,-2.4].forEach(x=>add(bx(.02,.12,.34),P1,x,1.02,sd*1.44)); });
  fuse([at(bx(.014,.012,3.2),GX,DECK+.002,0),at(bx(.014,.014,2.04),3.415,.945,0),at(bx(1.0,.01,.012),1.3,DECK+.002,-.3)],P1);
  // lower bow plate with ribs, tow hooks, eye
  put(bx(.03,.42,2.0,.01),G,3.12,.69,0,undefined,0,0,-.98); [-.7,0,.7].forEach(z=>put(bx(.05,.36,.05),P1,3.145,.68,z,undefined,0,0,-.98)); SIDES.forEach(sd=>hook(3.42,.9,sd*.72,1,P1)); put(cy(.05,.05,.14,14),STEEL,3.42,.82,0,undefined,0,0,HP);
  // glacis: engine access cover, spare links, splash strip, tools, folded travel lock
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  add(bx(.86,.006,1.34),GAP,.62,.003,.72,GL); add(bx(.83,.03,1.31,.008),G,.62,.012,.72,GL); bolts(row(-.36,.36,5,x=>[.62+x,.03,.12]).concat(row(-.36,.36,5,x=>[.62+x,.03,1.32]),row(.2,1.24,6,z=>[.26,.03,z]),row(.2,1.24,6,z=>[.98,.03,z])),'y',STEEL,GL,.011); [.4,1.04].forEach(z=>grab([.62,.027,z-.07],[.62,.027,z+.07],[0,.04,0],STEEL,GL));
  SIDES.forEach(sd=>put(bx(.022,.075,1.3),G,.12,.035,sd*.68,GL,0,sd*.12));
  [0,1,2,3].forEach(i=>{ const z=-.72-i*.16; add(bx(.46,.045,.137,.012),LINK,1.0,.03,z,GL); fuse([-.03,.03].map(k=>at(bx(.4,.02,.03),1.0,.056,z+k)),LINK,GL); }); add(bx(.03,.03,.68),STEEL,1.0,.07,-.96,GL);
  rod([.36,.035,-.5],[.36,.035,-1.4],.016,WOOD,GL); add(bx(.2,.012,.24),STEEL,.36,.03,-1.42,GL); rod([.5,.03,-.5],[.5,.03,-1.5],.013,STEEL,GL); [-.7,-1.2].forEach(z=>add(bx(.26,.035,.03),STEEL,.43,.02,z,GL));
  // travel lock lying back on the glacis
  SIDES.forEach(sd=>{ add(bx(.12,.08,.09,.012),STEEL,1.56,.035,sd*.34,GL); beam([1.56,.07,sd*.34],[.98,.08,sd*.17],.05,.06,P1,GL); }); add(bx(.05,.05,.36,.01),P1,1.02,.08,0,GL); put(tor(.17,.028,8,24,PI),P1,.98,.085,0,GL,HP,0,HP); add(bx(.05,.05,.52,.01),P1,1.38,.075,0,GL);
  SIDES.forEach(sd=>{ light(3.02,glY(3.02)+.2,sd*1.3,sd,P1,undefined,sd<0); add(bx(.2,.08,.15,.01),P1,2.99,glY(2.99)+.04,sd*1.3); add(bx(.07,.06,.07,.01),P1,3.08,glY(3.08)+.04,sd*1.52); add(bx(.012,.035,.05),LAMP,3.12,glY(3.08)+.045,sd*1.52); });
  // driver front left; power pack louvres front right; deck round the turret
  hatch(1.32,DECK-.005,-.88,.27,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.32+Math.cos(a)*.41,DECK-.01,-.88+Math.sin(a)*.41,a,P1,undefined,.17));
  grille(1.36,DECK,.42,.66,1.1,13,P1); grille(1.36,DECK,1.27,.66,.44,13,P1); panel(.86,DECK,.72,.22,1.4,G); put(cy(.07,.075,.03,18),P1,1.4,DECK+.012,-1.42);
  SIDES.forEach(sd=>{ add(bx(.34,.014,.34),TEAM,.84,DECK+.03,sd*1.3); if(sd<0) add(bx(.36,.03,.36,.008),P1,.84,DECK+.01,sd*1.3); [1.74,-3.45].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,sd*1.54,undefined,0,HP)); });
  // sponson sides: exhaust on the right front, lockers let in behind, tow cable, team band along the foot
  { const g=face(1.05,1.36,HZ,0,0); add(bx(.8,.26,.1,.014),P1,0,0,.05,g); add(bx(.72,.19,.02),SOOT,0,0,.1,g); for(let i=0;i<9;i++) put(bx(.02,.19,.05),SOOT,-.32+i*.08,0,.11,g,0,.5); add(bx(.86,.02,.14),P1,0,.14,.06,g); }
  SIDES.forEach(sd=>{ (sd>0?[.05,-.93,-1.91,-2.89]:[1.03,.05,-.93,-1.91,-2.89]).forEach(x=>{ const g=face(x,1.365,sd*HZ,outward(sd),0); add(bx(.9,.33,.008),GAP,0,0,.002,g); add(bx(.88,.31,.02,.006),G,0,0,.01,g); fuse([-.28,.28].map(k=>at(bx(.03,.06,.014),k,-.1,.024)),STEEL,g); fuse([-.3,.3].map(k=>at(cy(.011,.011,.1,8),k,.155,.022,0,0,HP)),STEEL,g); add(bx(.74,.012,.008),G,0,.03,.022,g); });
    add(bx(6.56,.075,.03),TEAM,-.29,1.13,sd*(HZ+.012)); });
  towCable([[2.9,glY(2.9)+.03,-.62],[2.3,glY(2.3)+.03,-.5],[1.95,glY(1.95)+.03,-.44],[1.6,1.6,-.42],[1.2,1.6,-.44],[.95,1.6,-.6],[.86,1.6,-1.0]]);
  // rear plate: ammunition door, lockers, lamps, hooks
  { const g=face(-3.6,1.18,0,-HP,0); door(g,.84,.66,G); add(bx(.2,.07,.05,.01),P1,.0,.2,.05,g); add(bx(.14,.034,.01),GLASS,0,.2,.078,g); SIDES.forEach(k=>{ locker(g,.5,.38,.2,G,k*.76,.14); add(bx(.12,.14,.06,.01),P1,k*1.36,.24,.03,g); put(cy(.034,.034,.014,14),TAIL,k*1.36,.27,.064,g,HP); put(cy(.03,.03,.014,14),LAMP,k*1.36,.2,.064,g,HP); add(bx(.44,.02,.14),P1,k*.76,-.1,.07,g); add(bx(.3,.1,.12,.02),P1,k*.76,-.04,.07,g); }); bolts(row(-1.05,1.05,12,z=>[z,.37,.004]),'z',STEEL,g); add(bx(.8,.03,.2),STEEL,0,-.42,.09,g); }
  SIDES.forEach(sd=>hook(-3.58,.68,sd*.72,-1,P1)); put(cy(.05,.05,.16,14),STEEL,-3.58,.62,0,undefined,0,0,HP);

  // ---------- running gear and skirts ----------
  runningGear({fd:true,tz:1.33,tw:.54,pitch:.155,pads:true,wr:.335,wx:[2.4,1.5,.6,-.3,-1.2,-2.14],id:[3.06,.66,.28],sp:[-3.05,.6,.25],rr:[1.95,.6,-.8,-2.1],ry:.9,rin:.1,sag:.02,wm:W,bolts:10,ribs:8});
  SIDES.forEach(sd=>[2.42,1.46,.5,-.46,-1.42,-2.38,-3.16].forEach((x,i)=>{ const w=i===6?.6:.96, z=sd*1.655; add(bx(w-.018,.36,.02,.006),G,x,.91,z); add(bx(w-.03,.1,.012),RUB,x,.69,z-sd*.004); bolts(row(-w*.42,w*.42,4,v=>[x+v,1.05,z+sd*.014]),'z',STEEL); fuse([-.28,.28].map(k=>at(bx(.022,.29,.01),x+k*w,.9,z+sd*.012)),G); add(bx(.05,.05,.06),STEEL,x,1.075,sd*1.635); }));

  // =====================================================================
  // TURRET: tall welded slab box over the rear half, sloped brow, lockers on the flanks and back
  // =====================================================================
  const T=group(-1.05,1.58,0), YB=.14, YM=.62, RF=1.36, ZL=1.58, ZT=1.45, TA=Math.atan((ZL-ZT)/(RF-YM));
  put(cy(1.3,1.33,.15,44),P1,0,.07,0,T); put(cy(1.26,1.26,.17,44),GAP,0,.07,0,T);
  frustum(ring([[1.76,.72],[1.34,ZL],[-2.2,ZL],[-2.32,1.46]]),ring([[1.7,.72],[1.28,ZL],[-2.2,ZL],[-2.32,1.46]]),YB,YM,G,T);
  frustum(ring([[1.7,.72],[1.28,ZL],[-2.2,ZL],[-2.32,1.46]]),ring([[1.08,.68],[.78,ZT],[-2.18,ZT],[-2.28,1.36]]),YM,RF,G,T);
  SIDES.forEach(sd=>{ [[[1.28,YM,ZL],[-2.2,YM,ZL]],[[1.7,YM,.72],[1.28,YM,ZL]],[[1.7,YM,.72],[1.08,RF,.68]],[[1.28,YM,ZL],[.78,RF,ZT]],[[.78,RF,ZT],[-2.18,RF,ZT]],[[1.08,RF,.68],[.78,RF,ZT]]].forEach(([a,b])=>beam([a[0],a[1],sd*a[2]],[b[0],b[1],sd*b[2]],.014,.014,P1,T)); });
  add(bx(.014,.014,1.36),P1,1.08,RF,0,T);
  const side=(x,y,sd)=>face(x,y,sd*(y<YM?ZL:ZL-(ZL-ZT)*(y-YM)/(RF-YM)),outward(sd),y<YM?0:TA,T);
  SIDES.forEach(sd=>{
    // crew door in a raised coaming, step, rails
    { const g=face(.28,.68,sd*(ZL-.05),outward(sd),.06,T); add(bx(.88,1.0,.09,.012),G,0,0,.03,g); const d=group(0,0,.076,g); door(d,.74,.86,G); add(bx(.2,.07,.05,.01),P1,.02,.28,.045,d); add(bx(.14,.035,.01),GLASS,.02,.28,.073,d); put(cy(.05,.058,.03,18),P1,.02,.12,.04,d,HP); grab([-.5,-.25,-.02],[-.5,.25,-.02],[0,0,.06],STEEL,d); add(bx(.3,.02,.12),STEEL,0,-.46,.06,d); }
    // rear flank: ammunition door and louvred bay below, long lockers above
    { const g=side(-.68,.36,sd); door(g,.66,.42,G); const h=side(-1.5,.36,sd); sd<0?louvre(h,.62,.4,8,G):door(h,.66,.42,G); }
    { const g=side(-.72,.96,sd); locker(g,.78,.44,.14,G); const h=side(-1.62,.96,sd); locker(h,.78,.44,.14,G); fuse([-.3,.3].map(k=>at(bx(.03,.03,.13),k,-.23,.065)),STEEL,g); fuse([-.3,.3].map(k=>at(bx(.03,.03,.13),k,-.23,.065)),STEEL,h); }
    { const g=side(-1.62,.99,sd), n=group(0,0,.146,g); number('307',0,0,0,1,n,.22); }
    { const g=side(-.6,1.29,sd); grab([-.9,0,0],[-.2,0,0],[0,0,.05],STEEL,g); [.6,-1.0,-2.08].forEach(x=>put(tor(.042,.013,6,14),STEEL,x,RF+.03,sd*1.36,T)); }
    // bolted cheek plates, smoke tubes on the brow
    { const ry=HP-sd*Math.atan2(1.76-1.34,ZL-.72), g=face(1.53,.36,sd*1.15,ry,.1,T); add(bx(.78,.42,.03,.01),G,0,0,.012,g); bolts([-.34,0,.34].flatMap(k=>[[k,.17,.03],[k,-.17,.03]]),'z',STEEL,g); }
    smoke(1.28,.85,sd*1.18,sd*.5,4,1,P1,T); });
  // gun: hooded mantlet, canvas gaiter, 52-calibre ordnance
  const GN=group(1.4,.66,0,T);
  extrude([[-.3,-.46],[.42,-.42],[.58,-.24],[.58,.2],[.34,.42],[-.42,.5]],1.12,G,0,GN,.03);
  SIDES.forEach(k=>{ extrude([[-.1,-.5],[.3,-.46],[.3,.3],[-.1,.5]],.05,P1,k*.6,GN,.008); bolts([[.44,-.3],[.5,0]].map(([x,y])=>[x,y,k*.555]),'z',STEEL,GN); });
  add(bx(.16,.5,.56,.06),CANV,.64,0,0,GN); [0,1,2].forEach(i=>add(bx(.012,.514,.574),CANV2,.59+i*.045,0,0,GN));
  howitzer(GN,.7,7.5,GS,{ev:.36,el:.85,er:.185,cr:1.2,bl:.66,n:4,br:.158});
  add(bx(.26,.12,.2,.015),P1,.95,.36,0,GN); add(bx(.012,.08,.15),GLASS,1.083,.365,0,GN);                                   // muzzle velocity radar on the cradle
  // ---------- roof ----------
  { const C=group(.2,RF,.76,T); put(cy(.4,.43,.12,34),G,0,.06,0,C); hatch(0,.115,0,.28,G,C,PI); for(let i=0;i<8;i++){ const a=-1.57+i*.45; scope(Math.cos(a)*.37,.1,Math.sin(a)*.37,a,P1,C,.12); }
    put(tor(.43,.018,6,32),STEEL,0,.12,0,C,HP); put(cy(.03,.04,.24,12),STEEL,.33,.23,-.28,C); add(bx(.16,.04,.12,.01),P1,.33,.34,-.28,C); [-.055,.055].forEach(k=>add(bx(.12,.1,.014),P1,.33,.4,-.28+k,C)); const HMG=group(.33,.43,-.28,C); HMG.rotation.z=.04; kord(HMG,P1,1); }
  hatch(-.02,RF,-.8,.27,G,T,PI); [-.5,.05,.6].forEach(a=>scope(-.02+Math.cos(a)*.38,RF,-.8+Math.sin(a)*.38,a,P1,T,.13));
  { const g=group(.68,RF-.02,-.98,T); add(bx(.42,.34,.36,.018),G,0,.17,0,g); add(bx(.012,.2,.26),GAP,.212,.2,0,g); add(bx(.012,.14,.18),GLASS,.218,.21,0,g); put(bx(.16,.012,.36),P1,.27,.345,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.17,.24,.012),P1,.28,.19,k*.2,g,0,-k*.25)); bolts([-.17,.17].flatMap(k=>[[k,.345,-.14],[k,.345,.14]]),'y',STEEL,g,.01); }
  panorama(.66,RF,-.42,T,.72);
  // cooling unit, fan dome, bolted plates, loader's hatch, louvres
  add(bx(.62,.2,.8,.02),G,-1.72,RF+.1,.74,T); add(bx(.64,.016,.82),P1,-1.72,RF+.205,.74,T); { const g=face(-1.41,RF+.1,.74,HP,0,T); louvre(g,.66,.13,4,P1); } put(cy(.2,.2,.02,28),GAP,-1.72,RF+.215,.74,T); fuse([.06,.12,.18].map(r=>at(tor(r,.006,5,24),-1.72,RF+.228,.74,HP)).concat([0,HP].map(a=>at(bx(.4,.01,.02),-1.72,RF+.226,.74,0,a))),P1,T);
  put(cy(.32,.34,.04,36),P1,-.95,RF+.018,-.05,T); put(lathe([[.28,0],[.28,.06],[.25,.1],[.15,.13],[0,.14]],36),GS,-.95,RF+.03,-.05,T); bolts(Array.from({length:14},(_,i)=>[-.95+Math.cos(i*PI/7)*.305,RF+.042,-.05+Math.sin(i*PI/7)*.305]),'y',STEEL,T,.011);
  hatch(-.9,RF,.86,.26,G,T,PI); panel(-.95,RF,-.92,.7,.62,G,T); grab([-.95,RF+.02,-1.0],[-.95,RF+.02,-.84],[0,.04,0],STEEL,T);
  fuse([at(bx(.012,.01,2.8),-.45,RF+.002,0),at(bx(.012,.01,2.8),-1.37,RF+.002,0),at(bx(1.8,.01,.012),-.6,RF+.002,.33)],P1,T);
  add(bx(.56,.03,1.3),P1,-1.76,RF+.012,-.55,T); cloth(.5,1.22,TEAM,-1.76,RF+.042,-.55,T,0,.003); [-.9,-.2].forEach(z=>add(bx(.54,.008,.022),RUB,-1.76,RF+.055,z,T));
  whip(-2.12,RF-.01,-1.3,1.9,T); whip(-2.12,RF-.01,1.3,1.5,T); windMast(-2.12,RF,.12,T); [-.62,.62].forEach(z=>warner(.92,RF-.01,z*.6,T)); cable([[-2.1,RF+.012,1.24],[-1.38,RF+.012,1.2],[-1.32,RF+.012,.5],[-1.25,RF+.012,.1]],.008,RUB,T,16);
  // ---------- turret back: loading hatch, big lockers, rail, bed rolls ----------
  { const g=face(-2.31,.7,0,-HP,.03,T); door(g,.74,.86,G); SIDES.forEach(k=>{ locker(g,.8,.62,.34,G,k*.9,.18); locker(g,.8,.32,.3,G,k*.9,-.34); }); rod([-1.3,.58,.12],[1.3,.58,.12],.013,STEEL,g); [-1.3,-.45,.45,1.3].forEach(x=>rod([x,.58,-.02],[x,.58,.12],.011,STEEL,g)); add(bx(.2,.07,.05,.01),P1,0,.26,.05,g); }
  SIDES.forEach(sd=>roll(-2.5,1.27,sd*.9,.72,.085,sd>0?NET:BAG,T));
  projectCamo();
}});
