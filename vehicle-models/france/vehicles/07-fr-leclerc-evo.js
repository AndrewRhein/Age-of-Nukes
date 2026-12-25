// Leclerc Evolution heavy tank (prototype): 140 mm ASCALON in a new wedge turret, 30 mm remote mount, active protection, composite skirts.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-leclerc-evo', nation:'France', name:'Leclerc Évolution', role:'Heavy tank — 140 mm ASCALON gun, 30 mm remote mount, active protection', build(K){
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
  const STEEL = M(0x3d3f3b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x47433b, {roughness:.68, metalness:.3}), GAP = M(0x15160f), ROPE = M(0x4b4841, {roughness:.7}), WOOD = M(0x574a38, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x4d4a36, {roughness:.95}), CANV2 = paint(0x55523f, {roughness:.95}), SOOT = M(0x1b1a18, {roughness:.95}), PALE = M(0xb9b6a8);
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
  function hook(x,y,z,f,mat){ add(bx(.12,.16,.12,.015),mat,x,y,z); put(tor(.055,.02,8,14,PI*1.5),STEEL,x+f*.08,y,z,undefined,0,f>0?0:PI,-.8); put(cy(.014,.014,.13,8),STEEL,x+f*.06,y+.06,z,undefined,HP); }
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

  // ---------- French three-tone camouflage. All big panels share one drawing laid over the whole machine ----------
  // green is laid once more over the brown and black so that it leads; full-strength colour keeps it level with the plain green fittings
  const CAMO = (o={}) => K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], Object.assign({scale:.9, seed:32, color:new THREE.Color(1,1,1)}, o));
  const G = CAMO(), GS = CAMO({flatShading:false});
  const P = paint(0x525c3a), PS = paint(0x525c3a, {flatShading:false}), P2 = paint(0x4b5535), W = paint(0x4a5335);
  // lay the pattern over the finished model so patches run on from plate to plate
  function drape(){
    K.root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    K.root.traverse(o => {
      if(!o.isMesh || (o.material !== G && o.material !== GS)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), q = g.attributes.position, uv = new Float32Array(q.count*2);
      for(let i=0;i<q.count;i+=3){
        const t = [a,b,c].map((v,k) => v.fromBufferAttribute(q,i+k).applyMatrix4(o.matrixWorld));
        n.copy(b).sub(a).cross(p.copy(c).sub(a)).normalize();
        const up = Math.abs(n.y) > .55, side = Math.abs(n.z) >= Math.abs(n.x);
        t.forEach((v,k) => { const h = 1.55-v.y; uv[(i+k)*2] = up||side ? v.x : v.x+Math.sign(n.x)*h; uv[(i+k)*2+1] = up||!side ? v.z : v.z+Math.sign(n.z)*h; });
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); o.geometry = g;
    });
  }
  // =====================================================================
  // HULL (Leclerc family): low full-width hull, shallow glacis, raised engine deck
  // =====================================================================
  const DECK=1.50, GX=1.85, NX=3.40, NY=1.06, SL=(DECK-NY)/(NX-GX), GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL, ED=DECK+.09;
  const GLc = group(GX,DECK,0); GLc.rotation.z=-GA;         // glacis frame: +x down the slope, +y plate normal
  function hull(xr, gearCfg){
    extrude([[xr,.78],[xr+.22,.47],[2.66,.47],[NX+.02,.92],[NX+.02,NY],[GX,DECK-.03],[xr,DECK-.03]],2.06,G,0,undefined,.012);
    extrude([[xr,NY],[NX,NY],[GX,DECK],[xr,DECK]],3.30,G,0,undefined,.012);
    fuse([at(bx(.014,.012,3.26),GX,DECK+.002,0),at(bx(.016,.02,3.2),NX+.012,NY-.01,0),at(bx(GX-xr-.1,.012,.014),(GX+xr)/2,DECK,1.63),at(bx(GX-xr-.1,.012,.014),(GX+xr)/2,DECK,-1.63)],P);
    // lower nose: bolted wear plate, stiffeners, towing eyes with shackles
    { const g=group(3.04,.695,0); g.rotation.z=-.98; put(bx(.03,.62,1.94,.01),P,.02,0,0,g); fuse([-.72,-.24,.24,.72].map(z=>at(bx(.04,.5,.05),.045,0,z)),P,g); bolts([-.27,.27].flatMap(y=>row(-.88,.88,9,z=>[.04,y,z])),'x',STEEL,g); }
    [-.74,.74].forEach(z=>{ SIDES.forEach(k=>add(bx(.16,.15,.03,.006),P,3.45,.98,z+k*.05)); put(cy(.02,.02,.16,10),STEEL,3.48,.98,z,undefined,HP); put(tor(.055,.018,8,16),STEEL,3.52,.93,z,undefined,0,0,0); });
    // rubber mud flaps with their retaining strips
    SIDES.forEach(sd=>{ put(bx(.02,.38,.58),RUB,3.41,.88,sd*1.35,undefined,0,0,.1); add(bx(.03,.04,.6),STEEL,3.415,1.045,sd*1.35); bolts(row(1.1,1.6,6,z=>[3.436,1.045,sd*z]),'x',STEEL); put(bx(.02,.42,.58),RUB,xr-.012,.92,sd*1.35); });
    runningGear(gearCfg);
  }
  const GEAR = {tz:1.35,tw:.6,pitch:.15,wr:.35,wx:[2.08,1.22,.36,-.5,-1.36,-2.2],id:[2.93,.68,.27],sp:[-2.93,.68,.28],rr:[1.65,.36,-.93,-2.1],ry:.925,rin:.08,sag:.02,wm:W,bolts:10,ribs:6,pads:true};
  // lamp cluster let into each front corner: guarded headlamp, blackout lamp, indicator, mirror stalk
  function lamps(x=3.0,z=1.36){ SIDES.forEach(sd=>{ light(x,glY(x)+.17,sd*z,sd,P,undefined,sd<0); add(bx(.09,.07,.09,.01),P,x-.03,glY(x)+.05,sd*(z-.2)); add(bx(.012,.04,.06),GLASS,x+.02,glY(x)+.055,sd*(z-.2));
    add(bx(.08,.06,.1,.01),P,x+.02,glY(x)+.035,sd*(z+.2)); add(bx(.012,.035,.07),TAIL,x+.065,glY(x)+.035,sd*(z+.2)); }); }
  // driver's station on the left of the glacis: hatch, three periscopes, splash strip
  function driver(sd,s=.56){ hatch(s,0,sd*.62,.27,G,GLc,PI*.5*sd+PI); [-.5,0,.5].forEach(a=>scope(s+Math.cos(a)*.42,0,sd*.62+Math.sin(a)*.42,a,P,GLc,.17)); }
  // engine deck: two radiator grilles, turbine access plates, lifting eyes, side bins
  function engineDeck(x0,xr,bins=true){
    extrude([[xr+.03,DECK-.02],[x0+.10,DECK-.02],[x0,ED],[xr+.10,ED]],2.42,G,0,undefined,.01);
    const L=x0-xr, a=xr+.62;
    [-.6,.6].forEach(z=>grille(a,ED,z,.82,1.08,12,G)); [-.6,.6].forEach(z=>panel(a+.78,ED,z,.56,1.08,G)); if(L>2.0) panel(x0-.24,ED,0,.3,2.2,G);
    [[a+.78,-.6],[a+.78,.6]].forEach(([x,z])=>[-.3,.3].forEach(k=>grab([x-.06,ED+.02,z+k],[x+.06,ED+.02,z+k],[0,.035,0],STEEL)));
    put(cy(.075,.08,.03,18),P,a+.6,ED+.03,0); put(cy(.075,.08,.03,18),P,a+.95,ED+.03,0);
    [[xr+.14,-1.1],[xr+.14,1.1],[x0-.08,-1.12],[x0-.08,1.12]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,ED+.03,z,undefined,0,HP));
    if(bins) SIDES.forEach(sd=>{ const n=Math.max(2,Math.round(L/.72)), l=(L-.1)/n; for(let i=0;i<n;i++) bin(x0-.05-l*(i+.5),DECK-.002,sd*1.43,l-.03,.17,.38,sd,G); });
  }
  // rear plate: full-width louvred outlet, lamps, tow gear, telephone box, spare links
  function rearPlate(xr){
    add(bx(.03,.40,1.9),GAP,xr-.006,1.24,0); fuse([at(bx(.05,.035,1.98),xr-.02,1.45,0),at(bx(.05,.035,1.98),xr-.02,1.03,0),...[-.97,-.32,.32,.97].map(z=>at(bx(.05,.44,.035),xr-.02,1.24,z))],P);
    fuse(Array.from({length:8},(_,i)=>at(bx(.05,.008,1.9),xr-.024,1.07+i*.048,0,0,0,.55)),P2);
    [-1.42,1.42].forEach(z=>{ add(bx(.06,.12,.2,.01),P,xr-.03,1.34,z); add(bx(.012,.06,.07),TAIL,xr-.064,1.34,z-.04); add(bx(.012,.06,.05),LAMP,xr-.064,1.34,z+.05); });
    add(bx(.12,.2,.16,.012),P,xr-.06,1.2,-1.22); add(bx(.012,.15,.12),P2,xr-.124,1.2,-1.22);
    [-.74,.74].forEach(z=>hook(xr-.0,.84,z,-1,P)); add(bx(.14,.18,.26,.015),P,xr-.05,.86,0); put(tor(.07,.024,8,18),STEEL,xr-.13,.84,0,undefined,HP);
    bolts(row(-.95,.95,10,z=>[xr-.01,.965,z]),'x',STEEL);
  }
  const XR=-3.36, RAD = M(0x3b4033,{roughness:.55});
  hull(XR, GEAR);
  lamps(3.04,1.42); engineDeck(-1.62, XR); rearPlate(XR);
  // two crew hatches in the hull, driver on the left
  SIDES.forEach(sd=>driver(sd,.80));
  // glacis: thick composite tiles in two rows, chin wedge over the nose
  [[-1.33,.5],[-.0,.36],[1.33,.5]].forEach(([z,w])=>{ add(bx(1.02,.10,w,.018),G,.60,.04,z,GLc); bolts([.16,.6,1.04].flatMap(x=>[-1,1].map(k=>[x,.094,z+k*(w/2-.06)])),'y',STEEL,GLc,.015); grab([.5,.09,z],[.7,.09,z],[0,.03,0],STEEL,GLc); });
  [-.98,-.33,.33,.98].forEach((z,i)=>{ add(bx(.36,.10,.62,.018),G,1.36,.045,z,GLc); bolts([1.23,1.49].flatMap(x=>[-.24,.24].map(k=>[x,.099,z+k])),'y',STEEL,GLc,.015); });
  [-.79,0,.79].forEach(z=>{ extrude([[3.36,.74],[3.60,.92],[3.56,1.06],[3.36,1.10]],.77,G,z,undefined,.015); bolts([-.3,0,.3].map(k=>[3.595,.98,z+k]),'x',STEEL,undefined,.016); });
  SIDES.forEach(sd=>{ towCable([[1.7,DECK+.02,sd*1.46],[1.0,DECK+.02,sd*1.57],[0,DECK+.02,sd*1.58],[-1.0,DECK+.02,sd*1.57],[-1.5,DECK+.02,sd*1.5]]); [1.3,.4,-.5,-1.3].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.014,sd*1.565)); });
  slat([XR-.27,-1.7],[XR-.27,-.55],.62,1.44,12,4,P); slat([XR-.27,.55],[XR-.27,1.7],.62,1.44,12,4,P);
  [-1.5,-.6,.6,1.5].forEach(z=>[.75,1.38].forEach(y=>rod([XR,y,z],[XR-.27,y,z],.014,STEEL)));

  // ---------- skirts: deep two-faced composite modules along the whole side ----------
  SIDES.forEach(sd=>{ const q=(x0,x1,z0,z1)=>[[x0,sd*z0],[x1,sd*z0],[x1,sd*z1],[x0,sd*z1]], Y0=.44,YM=.80,Y1=1.27;
    for(let i=0;i<6;i++){ const l=.985, x1=3.36-i*l, x0=x1-l+.014, n=i?0:.20, xm=(x0+x1)/2-n/2;
      frustum([[x0,sd*1.67],[x1-n,sd*1.67],[x1-n,sd*1.79],[x0,sd*1.79]],q(x0,x1,1.67,1.92),Y0,YM,G); frustum(q(x0,x1,1.67,1.92),[[x0,sd*1.67],[x1-n,sd*1.67],[x1-n,sd*1.81],[x0,sd*1.81]],YM,Y1,G);
      const up=(x,v)=>[x,YM+(Y1-YM)*v,sd*(1.92-.11*v+.003)], lo=(x,v)=>[x,YM-(YM-Y0)*v,sd*(1.92-.13*v+.003)];
      bolts([x0+.08,xm,x1-n-.08].flatMap(x=>[up(x,.14),up(x,.86),lo(x,.2),lo(x,.82)]),'z',STEEL,undefined,.017);
      grab(up(xm-.3,.62),up(xm-.14,.62),[0,0,sd*.035],STEEL); grab(up(xm+.14,.62),up(xm+.3,.62),[0,0,sd*.035],STEEL);
      beam(up(xm,.05),up(xm,.95),.012,.008,GAP); fuse([-.3,.3].map(k=>at(bx(.1,.05,.12),xm+k,1.285,sd*1.71)),STEEL);
      if(i) add(bx(l-.04,.09,.016),RUB,(x0+x1)/2,.41,sd*1.72); }
    add(bx(.78,.56,.02),G,-2.95,.98,sd*1.665); slat([-2.58,sd*1.80],[-3.40,sd*1.80],.50,1.25,11,4,P); [-2.75,-3.25].forEach(x=>[.8,1.17].forEach(y=>add(bx(.03,.03,.14),STEEL,x,y,sd*1.735)));
    add(bx(4.95,.05,.012),TEAM,-.85,1.385,sd*1.657);
  });

  // =====================================================================
  // TURRET: tall arrow-nosed shell, deep add-on wedges, long bustle
  // =====================================================================
  const T=group(-.22,DECK,0), RF=1.17; T.userData.part='T';
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  put(cy(1.18,1.2,.06,40),P,0,.03,0,T); put(cy(1.14,1.14,.14,40),GAP,0,.08,0,T);
  frustum(mir([[1.25,.36],[.6,1.15],[-1.5,1.15],[-2.7,.95]]),mir([[1.3,.36],[.6,1.30],[-1.6,1.36],[-3.0,1.22]]),.09,.30,G,T);
  frustum(mir([[1.3,.36],[.6,1.30],[-1.6,1.36],[-3.0,1.22]]),mir([[1.3,.36],[.6,1.30],[-1.6,1.36],[-3.0,1.22]]),.29,.82,G,T);
  frustum(mir([[1.3,.36],[.6,1.30],[-1.6,1.36],[-3.0,1.22]]),mir([[.95,.36],[.3,1.08],[-1.6,1.14],[-2.9,1.06]]),.82,RF,G,T);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], A=[2.55,.38],B=[1.0,1.70],a=[1.25,.38],b=[.45,1.26];
    [[0,.495],[.505,1]].forEach(([s,t])=>wedge(f(L2(a,b,s)),f(L2(a,b,t)),f(L2(A,B,s)),f(L2(A,B,t)),.19,.52,1.10,.62,.26,G,T));
    // flank armour: two-faced slabs carried on from the wedge
    [[.98,.24],[.22,-.52],[-.54,-1.28]].forEach(([x1,x0],i)=>{ const xb=i?x1:x1-.0, q=(z0,z1)=>[[x0,sd*z0],[i?x1:.45,sd*z0],[x1,sd*z1],[x0,sd*z1]], q2=(z0,z1)=>[[x0,sd*z0],[i?x1:.45,sd*z0],[i?x1:.72,sd*z1],[x0,sd*z1]];
      frustum(q2(1.24,1.42),q(1.24,1.70),.16,.50,G,T); frustum(q(1.24,1.70),q2(1.16,1.44),.50,1.02,G,T);
      const p=(x,v)=>[x,.50+.52*v,sd*(1.70-.26*v+.004)], xm=(x0+(i?x1:.8))/2; bolts([x0+.08,xm,(i?x1:.8)-.08].flatMap(x=>[p(x,.1),p(x,.9)]),'z',STEEL,T,.016); grab(p(xm-.2,.6),p(xm-.04,.6),[0,0,sd*.035],STEEL,T); });
    // active protection: trainable launcher in an armoured pod on each flank
    { const g=group(-1.72,.0,sd*1.38,T); add(bx(.80,.44,.36,.02),G,0,.54,.02*sd,g); add(bx(.7,.03,.34),P,0,.775,0,g); put(cy(.17,.19,.07,24),STEEL,0,.81,0,g); const h=group(0,.99,0,g); h.rotation.y=-sd*.95; add(bx(.12,.34,.46,.015),P,-.09,0,0,h); SIDES.forEach(k=>{ add(bx(.20,.30,.20,.015),G,.05,.01,k*.115,h); add(bx(.012,.23,.15),DARK,.154,.01,k*.115,h); }); add(bx(.26,.02,.48),P,.02,.18,0,h); bolts([-.3,0,.3].flatMap(x=>[[x,.69,sd*.205],[x,.4,sd*.205]]),'z',STEEL,g,.014); }
    // flat radar panels: front shoulders and bustle corners
    { const r=group(.46,1.04,sd*1.18,T); r.rotation.order='YXZ'; r.rotation.y=-sd*.85; add(bx(.26,.34,.46,.015),G,0,.06,0,r); add(bx(.014,.26,.36),RAD,.132,.07,0,r); bolts([-.14,.2].flatMap(y=>[-.2,.2].map(z=>[.134,.06+y*.95,z])),'x',STEEL,r,.01); add(bx(.3,.016,.5),P,0,.236,0,r); }
    { const r=group(-2.88,.98,sd*1.12,T); r.rotation.y=-sd*2.35; add(bx(.24,.34,.44,.015),G,0,.06,0,r); add(bx(.014,.26,.34),RAD,.122,.07,0,r); add(bx(.28,.016,.48),P,0,.236,0,r); }
    // smoke launchers and lockers on the bustle flank
    add(bx(.62,.05,.24,.01),P,-2.48,.34,sd*1.36,T); smoke(-2.48,.50,sd*1.36,sd*1.45,5,2,P,T);
    put(tor(.04,.013,6,14),STEEL,-2.3,RF+.03,sd*.9,T,0,.4); put(tor(.04,.013,6,14),STEEL,.35,RF+.03,sd*.8,T,0,.4);
  });
  // gun: broad recoil shroud, faceted sleeve, slotted muzzle brake
  const GN=group(1.25,.58,0,T); GN.userData.part='GN';
  add(bx(.7,.60,.62),GAP,-.1,0,0,GN);
  { const ring=(x,w,h,c)=>[[-w,-h+c],[-w,h-c],[-w+c,h],[w-c,h],[w,h-c],[w,-h+c],[w-c,-h],[-w+c,-h]].map(([z,y])=>[x,y,z]);
    const taper=(A,B,mat)=>{ const pos=[]; const n=A.length, tri=(...v)=>v.forEach(p=>pos.push(...p)); for(let i=0;i<n;i++){ const j=(i+1)%n; tri(A[i],A[j],B[j]); tri(A[i],B[j],B[i]); } for(let i=1;i<n-1;i++){ tri(B[0],B[i],B[i+1]); tri(A[0],A[i+1],A[i]); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(pos.length/3*2),2)); g.computeVertexNormals(); return add(g,mat,0,0,0,GN); };
    taper(ring(.1,.33,.32,.09),ring(1.15,.31,.29,.09),G); taper(ring(1.15,.29,.27,.09),ring(2.25,.215,.205,.07),G); taper(ring(2.25,.19,.18,.06),ring(2.36,.19,.18,.06),STEEL);
    bolts([.25,.65,1.05].flatMap(x=>[-.2,.2].map(z=>[x,.32-(x-.1)*.028,z])),'y',STEEL,GN,.016); bolts([1.28,1.7,2.12].flatMap(x=>[-.12,.12].map(z=>[x,.27-(x-1.15)*.059,z])),'y',STEEL,GN,.014);
    SIDES.forEach(s=>{ bolts([.3,.65,1.0].map(x=>[x,.12,s*(.33-(x-.1)*.019)]),'z',STEEL,GN,.016); put(cy(.035,.035,1.0,10),STEEL,1.72,-.1,s*.255,GN,0,s*.07,HP); });
    taper(ring(2.36,.158,.155,.05),ring(4.1,.142,.14,.046),G); taper(ring(4.1,.142,.14,.046),ring(5.85,.122,.12,.04),G);
    [2.95,3.55,4.1,4.7,5.3,5.84].forEach(x=>{ const w=.158-(x-2.36)*.0103+.008; taper(ring(x-.02,w,w-.002,.05),ring(x+.02,w,w-.002,.05),STEEL); });
    const tube=(a,b,ra,rb,m,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP), x1=6.62;
    tube(5.85,6.12,.098,.096,STEEL); tube(6.10,x1,.128,.128,STEEL); tube(x1-.02,x1+.004,.072,.072,GAP,16); tube(6.08,6.14,.138,.138,STEEL); tube(x1-.05,x1+.002,.138,.138,STEEL);
    SIDES.forEach(s=>fuse([0,1,2].map(i=>at(bx(.075,.13,.02),6.22+i*.12,0,s*.122)),GAP,GN)); fuse([0,1,2].map(i=>at(bx(.075,.02,.10),6.22+i*.12,.122,0)),GAP,GN);
    add(bx(.10,.07,.08,.01),P,5.72,.155,0,GN); add(bx(.012,.04,.05),GLASS,5.665,.16,0,GN); }
  frustum([[1.0,-.37],[1.0,.37],[1.95,.37],[1.95,-.37]],[[.8,-.37],[.8,.37],[1.45,.37],[1.45,-.37]],.93,1.14,G,T); bolts([1.1,1.38].flatMap(x=>[-.3,0,.3].map(z=>[x,1.145,z])),'y',STEEL,T,.014); put(cy(.024,.024,.34,10),STEEL,2.0,.72,.44,T,0,0,HP); add(bx(.5,.12,.12,.01),P,1.65,.72,.44,T);
  // roof plating
  panel(-2.5,RF-.004,0,.62,1.5,G,T); panel(.62,RF-.004,0,.34,.5,G,T); fuse([at(bx(.03,.014,2.1),-2.12,RF+.006,0),at(bx(.014,.01,2.1),.15,RF+.003,0)],P,T);
  bolts(row(-1.9,.1,13,x=>[x,RF+.004,1.02]).concat(row(-1.9,.1,13,x=>[x,RF+.004,-1.02])),'y',STEEL,T,.011);
  // gunner's sight, armoured, on the right
  { const g=group(.55,RF-.06,.56,T); add(bx(.52,.36,.42,.018),G,0,.16,0,g); add(bx(.012,.22,.32),GAP,.262,.18,0,g); add(bx(.014,.15,.15),GLASS,.267,.19,-.06,g); add(bx(.014,.1,.1),GLASS,.267,.17,.09,g); add(bx(.58,.02,.46),P,.02,.345,0,g); SIDES.forEach(s=>put(bx(.17,.24,.016),P,.33,.18,s*.21,g,0,-s*.25)); bolts(row(-.2,.2,4,x=>[x,.358,-.18]).concat(row(-.2,.2,4,x=>[x,.358,.18])),'y',STEEL,g,.011); }
  // commander: hatch, vision blocks, tall panoramic sight
  { const C=group(-.42,RF,-.60,T); put(cy(.36,.39,.07,28),G,0,.03,0,C); hatch(0,.065,0,.27,G,C,PI); for(let i=0;i<7;i++){ const a=-1.5+i*.5; scope(Math.cos(a)*.38,.04,Math.sin(a)*.38,a,P,C,.14); }
    const S=group(.78,0,.04,C); put(cy(.19,.22,.08,24),P,0,.03,0,S); put(cy(.16,.17,.18,24),PS,0,.15,0,S); put(cy(.175,.175,.03,24),STEEL,0,.25,0,S); add(bx(.32,.30,.36,.04),G,0,.42,0,S); add(bx(.012,.17,.17),GLASS,.164,.44,-.06,S); add(bx(.012,.09,.09),GLASS,.164,.43,.11,S); add(bx(.35,.014,.39),P,.01,.577,0,S); }
  hatch(-.42,RF,.60,.27,G,T,PI); [-.5,.1,.7].forEach(a=>scope(-.42+Math.cos(a)*.38,RF,.60+Math.sin(a)*.38,a,P,T,.14));
  // 30 mm remote mount on the roof centre line
  { const R=group(-1.42,RF,0,T); put(cy(.46,.49,.07,32),P,0,.03,0,R); bolts(Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.43,.07,Math.sin(i*PI/8)*.43]),'y',STEEL,R,.014); put(cy(.36,.38,.08,28),STEEL,0,.10,0,R); add(bx(.74,.09,.72,.015),G,-.04,.18,0,R);
    SIDES.forEach(s=>{ extrude([[-.30,.2],[.24,.2],[.20,.46],[.08,.62],[-.10,.62],[-.26,.46]],.05,G,s*.20,R,.008); put(cy(.075,.075,.03,16),STEEL,0,.50,s*.235,R,HP); });
    const U=group(0,.50,0,R); add(bx(.80,.20,.24,.02),G,-.02,0,0,U); add(bx(.34,.14,.18,.015),STEEL,.50,0,0,U); put(cy(.05,.055,.5,14),STEEL,.86,0,0,U,0,0,-HP); put(cy(.029,.034,1.25,12),STEEL,1.70,0,0,U,0,0,-HP); put(cy(.052,.052,.17,14),STEEL,2.36,0,0,U,0,0,HP); fuse([-.04,.03].map(k=>at(bx(.03,.11,.11),2.36+k,0,0)),DARK,U); put(cy(.03,.03,.01,12),GAP,2.446,0,0,U,0,0,HP); put(cy(.022,.022,.55,10),STEEL,.80,-.07,0,U,0,0,HP);
    add(bx(.62,.36,.26,.02),G,-.04,.40,.38,R); add(bx(.64,.016,.28),P,-.04,.586,.38,R); fuse([-.2,0,.2].map(k=>at(bx(.02,.3,.012),-.04+k,.4,.514)),P,R); add(bx(.16,.05,.16),STEEL,.05,.5,.2,R);                                       // 150-round box
    add(bx(.34,.28,.24,.02),G,.06,.42,-.37,R); add(bx(.012,.13,.13),GLASS,.234,.45,-.37,R); add(bx(.012,.05,.08),GLASS,.234,.34,-.37,R); add(bx(.38,.014,.27),P,.08,.567,-.37,R); }
  // flush three-cell launcher and jammer aerial block at the back of the roof
  { const g=group(-2.52,RF+.02,-.56,T); add(bx(.5,.09,.62,.012),G,0,.03,0,g); [-.2,0,.2].forEach(z=>{ add(bx(.42,.02,.17),P,0,.085,z,g); add(bx(.05,.02,.06),STEEL,-.22,.098,z,g); }); }
  { const g=group(-2.62,RF,.06,T); add(bx(.2,.18,.3,.015),P,0,.1,0,g); [-.09,0,.09].forEach(z=>put(cy(.016,.02,.3,8),DARK,0,.33,z,g)); }
  whip(-2.80,RF-.01,-.78,2.1,T); whip(-2.80,RF-.01,.86,1.6,T); put(cy(.022,.03,.05,12),DARK,-2.1,RF+.02,-.55,T); put(cy(.011,.011,.42,8),STEEL,-2.1,RF+.24,-.55,T); put(cy(.028,.028,.07,12),DARK,-2.1,RF+.46,-.55,T);
  cable([[-1.85,RF+.012,-.12],[-2.1,RF+.016,-.16],[-2.5,RF+.024,-.18],[-2.78,RF+.012,-.74]],.009,RUB,T,14);
  // bustle back: loading door and a closed stowage pannier
  add(bx(.03,.46,.62,.006),P,-3.01,.60,0,T); bolts([-.26,0,.26].flatMap(z=>[[-3.03,.79,z],[-3.03,.41,z]]),'x',STEEL,T); grab([-3.025,.62,-.08],[-3.025,.62,.08],[-.03,0,0],STEEL,T);
  SIDES.forEach(s=>{ add(bx(.30,.46,.68,.02),G,-3.14,.58,s*.74,T); add(bx(.32,.02,.70),P,-3.14,.815,s*.74,T); fuse([.47,.66].map(y=>at(bx(.008,.012,.6),-3.294,y,s*.74)),GAP,T); fuse([-.2,.2].map(k=>at(bx(.014,.07,.03),-3.296,.77,s*.74+k)),STEEL,T); });
  cloth(.46,.62,TEAM,-2.5,RF+.036,.60,T,0,.003);
  drape();
}});
