// DCL armoured recovery vehicle on the lengthened Leclerc hull: crew box at the front left, 30 t crane on the right, dozer and earth-anchor blade, winch, work deck.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-dcl', nation:'France', name:'DCL', role:'Armoured recovery vehicle — crane, winch and anchor blade on the Leclerc hull', build(K){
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  function hook(x,y,z,f,mat){ add(bx(.12,.16,.12,.015),mat,x,y,z); put(tor(.055,.02,8,14,PI*1.5),STEEL,x+f*.08,y,z,undefined,0,f>0?0:PI,-.8); put(cy(.014,.014,.13,8),STEEL,x+f*.06,y+.06,z,undefined,HP); }
  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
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
  const XR=-4.22, CHR=M(0x63665f,{roughness:.4,metalness:.35});
  hull(XR, Object.assign({}, GEAR, {wx:[2.08,1.22,.36,-.5,-1.36,-2.22,-3.06], sp:[-3.79,.68,.28], rr:[1.65,.36,-.93,-2.2,-3.1]}));
  rearPlate(XR);

  // ---------- skirts: sheet plates the whole way, thicker modules at the front ----------
  SIDES.forEach(sd=>{ const z=sd*1.665;
    [[2.93,.80],[2.12,.80]].forEach(([x,l],i)=>{ const h=l/2-.008; extrude(i?[[x-h,.56],[x+h,.56],[x+h,1.20],[x-h,1.20]]:[[x-h,.56],[x+h-.24,.56],[x+h+.06,.86],[x+h+.06,1.0],[x+h-.18,1.20],[x-h,1.20]],.05,G,z+sd*.022,undefined,.008);
      bolts([[x-.33,1.13],[x,1.13],[x+.2,1.13],[x-.33,.63],[x+.1,.63]].map(([a,b])=>[a,b,z+sd*.05]),'z',STEEL,undefined,.014); grab([x-.1,1.0,z+sd*.045],[x+.06,1.0,z+sd*.045],[0,0,sd*.03],STEEL); });
    for(let i=0;i<7;i++){ const x=1.33-i*.785; add(bx(.77,.60,.022,.006),G,x,.90,z+sd*.016); add(bx(.755,.12,.014),RUB,x,.555,z+sd*.01);
      fuse([-.25,.25].map(k=>at(bx(.03,.52,.014),x+k,.9,z+sd*.032)),P); bolts(row(-.31,.31,5,v=>[x+v,1.16,z+sd*.032]),'z',STEEL); bolts(row(-.31,.31,5,v=>[x+v,.65,z+sd*.032]),'z',STEEL,undefined,.011); put(cy(.015,.015,.22,8),STEEL,x,1.21,z+sd*.026,undefined,0,0,HP); }
    add(bx(5.8,.05,.012),TEAM,-1.2,1.35,sd*1.657); bolts(row(-3.95,1.5,18,x=>[x,1.435,sd*1.657]),'z',STEEL,undefined,.011);
  });

  // =====================================================================
  // ANCHOR BLADE: 3.4 m wide, raised to its travel position ahead of the nose
  // =====================================================================
  const B=group(4.12,.92,0); B.rotation.z=.12;
  { const p=[], n=8, R=.62, a0=-.66, a1=.70; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; p.push([.68-Math.cos(a)*R, Math.sin(a)*R]); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; p.push([.68-Math.cos(a)*(R+.035), Math.sin(a)*(R+.012)]); }
    extrude(p,3.4,G,0,B,0);
    for(let i=0;i<5;i++){ const z=-1.36+i*.68; put(bx(.03,.17,.665,.005),STEEL,.215,-.415,z,B,0,0,.62); bolts([-.22,0,.22].map(k=>[.236,-.39,z+k]),'x',STEEL,B,.015); }
    put(bx(.03,.08,3.4,.006),P,.225,.435,0,B,0,0,-.75);
    SIDES.forEach(s=>extrude([[.08,-.40],[.24,-.43],[.3,-.25],[.16,0],[.26,.39],[.17,.43],[.02,.12],[.02,-.12]],.025,P,s*1.70,B,0));
    add(bx(.10,.13,3.1,.01),P,-.03,.20,0,B); add(bx(.10,.13,3.1,.01),P,-.03,-.18,0,B);
    [-1.5,-1.05,-.74,-.3,.3,.74,1.05,1.5].forEach(z=>extrude([[-.07,-.26],[.09,-.38],[.09,.38],[-.07,.27]],.022,P,z,B,0));
    fuse([-1.2,-.4,.4,1.2].map(z=>at(bx(.012,.44,.05),.066,0,z)),P,B);
    SIDES.forEach(s=>{ rod([.2,.40,s*1.6],[.2,.68,s*1.6],.009,STEEL,B,6); put(cy(.02,.02,.03,8),PALE,.2,.68,s*1.6,B); }); }
  SIDES.forEach(sd=>{ const z=sd*.92;
    beam([4.08,.74,z],[2.9,.64,z],.17,.11,G); put(cy(.08,.08,.2,14),STEEL,2.95,.645,z,undefined,HP); put(cy(.05,.05,.19,12),STEEL,4.03,.74,z,undefined,HP);
    const a=[2.95,glY(2.95)+.15,z], b=[3.48,1.24,z], c=[4.04,1.13,z];
    rod(a,b,.07,PS,undefined,14); rod(b,c,.038,CHR,undefined,12); put(cy(.078,.078,.05,14),STEEL,b[0]-.01,b[1]+.003,b[2],undefined,0,0,-HP-.2);
    SIDES.forEach(k=>add(bx(.18,.22,.025),P,2.93,glY(2.93)+.09,z+k*.085)); put(cy(.03,.03,.24,10),STEEL,2.95,glY(2.95)+.15,z,undefined,HP); put(cy(.03,.03,.22,10),STEEL,4.03,1.13,z,undefined,HP); add(bx(.09,.1,.22),P,4.06,1.10,z);
    cable([[3.0,glY(3.0)+.22,z-sd*.04],[2.85,glY(2.8)+.18,z-sd*.12],[2.6,glY(2.6)+.03,z-sd*.12],[2.32,glY(2.32)+.03,z-sd*.1]],.012,RUB,undefined,14);
    light(2.98,glY(2.98)+.20,sd*1.42,sd,P,undefined,sd<0); add(bx(.1,.05,.12),P,2.96,glY(2.96)+.02,sd*1.42); add(bx(.09,.07,.09,.01),P,2.95,glY(2.95)+.04,sd*1.18); add(bx(.012,.04,.06),TAIL,2.999,glY(2.95)+.045,sd*1.18); });
  // glacis: tread strips and spare links
  fuse([-1,1].flatMap(s=>[.55,.70,.85,1.0].map(x=>at(bx(.02,.014,.4),x,.007,s*1.28))),P,GLc); { const s=group(.98,.03,-.34,GLc); for(let i=0;i<4;i++) add(bx(.05,.05,.13,.008),LINK,0,.015,-.27+i*.18,s); add(bx(.03,.012,.75),STEEL,0,.045,0,s); }

  // =====================================================================
  // CREW BOX: tall welded superstructure on the front left and centre, leaving a bay on the right for the crane
  // =====================================================================
  const YT=2.52, F0=2.30, F1=1.86, R0=-.70, R1=-.62, ZL=-1.60, ZR=.52, H=YT-DECK;
  frustum([[F0,ZL],[F0,ZR],[R0,ZR],[R0,ZL]],[[F0,ZL],[F0,ZR],[R0,ZR],[R0,ZL]],DECK-.16,DECK+.14,G);
  frustum([[F0,ZL],[F0,ZR],[R0,ZR],[R0,ZL]],[[F1,ZL+.16],[F1,ZR],[R1,ZR],[R1,ZL+.16]],DECK+.135,YT,G);
  // lower shelf on the right that carries the crane, stepped down from the box
  frustum([[2.14,ZR-.02],[2.14,1.62],[R0,1.62],[R0,ZR-.02]],[[2.0,ZR-.02],[2.0,1.60],[R0,1.60],[R0,ZR-.02]],DECK-.1,DECK+.24,G);
  const YS=DECK+.24;
  fuse([at(bx(F1-R1,.014,.016),(F1+R1)/2,YT,ZR),at(bx(F1-R1,.014,.016),(F1+R1)/2,YT,ZL+.16),at(bx(.016,.014,ZR-ZL-.16),F1,YT,(ZL+ZR+.16)/2),at(bx(.016,.014,ZR-ZL-.16),R1,YT,(ZL+ZR+.16)/2),at(bx(F0-R0,.014,.016),(F0+R0)/2,DECK+.14,ZL)],P);
  // front plate: armoured vision blocks for driver and commander, wipers, bolted applique
  { const s=(F0-F1)/(YT-DECK-.14), FA=Math.atan(s), y0=2.10, FP=group(F0-(y0-DECK-.14)*s,y0,0); FP.rotation.z=FA;                                  // +x out of the plate, +y up it
    [-1.02,-.08].forEach(z=>{ add(bx(.05,.36,.70,.012),P,.015,.09,z,FP); add(bx(.012,.20,.54),GAP,.044,.10,z,FP); add(bx(.014,.165,.50),GLASS,.048,.10,z,FP); bolts([-.31,-.1,.1,.31].flatMap(k=>[[.042,.245,z+k],[.042,-.055,z+k]]),'x',STEEL,FP,.013);
      add(bx(.09,.02,.74),P,.05,.285,z,FP); rod([.062,-.03,z-.1],[.062,.16,z+.05],.007,STEEL,FP,6); });
    add(bx(.04,.24,1.86,.01),G,.01,-.30,-.54,FP); bolts(row(-1.38,.30,8,z=>[.032,-.22,z]).concat(row(-1.38,.30,8,z=>[.032,-.39,z])),'x',STEEL,FP,.014); }
  // main winch fairlead low in the front of the box, rope to a snatch block on the glacis
  { const w=group(2.32,DECK-.02,-.45); add(bx(.36,.26,.56,.015),G,0,.08,0,w); add(bx(.012,.16,.36),GAP,.184,.09,0,w); [-.17,.17].forEach(z=>put(cy(.032,.032,.22,14),STEEL,.20,.09,z,w)); [.01,.175].forEach(y=>put(cy(.026,.026,.34,14),STEEL,.21,y,0,w,HP)); SIDES.forEach(s=>add(bx(.09,.25,.02),P,.21,.09,s*.21,w)); }
  cable([[2.5,1.56,-.45],[2.62,1.45,-.40],[2.80,glY(2.80)+.06,-.05],[2.88,glY(2.88)+.05,.14]],.019,ROPE,undefined,18);
  { const s=group(1.10,.05,.34,GLc); [-.045,.045].forEach(y=>put(bx(.46,.018,.33,.004),P2,0,y+.02,0,s)); put(cy(.145,.145,.07,22),STEEL,-.03,.02,0,s); put(cy(.03,.03,.15,12),STEEL,-.03,.02,0,s); put(tor(.055,.02,8,16),STEEL,.2,.02,0,s,HP); put(tor(.05,.018,8,16),STEEL,-.2,.02,0,s,HP); }
  // left wall: door-sized service hatch, tow bars in clamps, ladder rungs. Wall leans in, so work in its own frame
  { const lean=Math.atan(.16/(H-.14)), y0=2.0, w=group(.6,y0,ZL+.16*(y0-DECK-.14)/(H-.14)); w.rotation.x=lean;                                      // -z outward
    [.30,.17].forEach(y=>{ rod([-1.1,y,-.06],[1.0,y,-.06],.036,P2,w,14); [-1,1].forEach(e=>{ const x=e>0?1.05:-1.15; put(tor(.045,.018,8,14),STEEL,x,y,-.06,w); }); }); [-.8,0,.7].forEach(x=>add(bx(.04,.26,.1,.006),P,x,.235,-.05,w));
    add(bx(.66,.36,.03,.008),P,-.70,-.10,-.012,w); bolts(row(-.96,-.44,5,x=>[x,.04,-.03]).concat(row(-.96,-.44,5,x=>[x,-.24,-.03])),'z',STEEL,w,.012); grab([-.78,-.1,-.025],[-.62,-.1,-.025],[0,0,-.035],STEEL,w);
    add(bx(.5,.3,.10,.012),G,.10,-.12,-.05,w); grab([.03,-.1,-.1],[.17,-.1,-.1],[0,0,-.03],STEEL,w); fuse([-.17,.17].map(k=>at(bx(.03,.06,.012),.10+k,0,-.104)),STEEL,w);
    [-.24,-.02,.2].forEach(y=>grab([.86,y,0],[1.12,y-.0,0],[0,0,-.07],STEEL,w)); }
  // smoke launchers on the front corners and the back of the roof
  const RT=group(0,YT,0);
  SIDES.forEach(s=>{ const z=s>0?.40:-1.30; smoke(1.62,.10,z,s*.55,5,1,P,RT); add(bx(.10,.05,.3),P,1.55,.02,z,RT); smoke(-.42,.10,z,s*2.55,5,1,P,RT); add(bx(.10,.05,.3),P,-.35,.02,z,RT); });
  // ---------- roof: commander's cupola with a 12.7 mm gun, driver's and fitter's hatches ----------
  { const C=group(.62,0,-.18,RT); put(cy(.40,.44,.10,32),G,0,.05,0,C); put(cy(.42,.42,.02,32),STEEL,0,.07,0,C); hatch(-.02,.095,0,.27,G,C,PI); for(let i=0;i<6;i++){ const a=-1.25+i*.5; scope(Math.cos(a)*.36,.085,Math.sin(a)*.36,a,P,C,.13); }
    beam([.36,.10,0],[.48,.24,0],.05,.12,STEEL,C); rod([.48,.16,0],[.48,.36,0],.032,STEEL,C,12); add(bx(.16,.05,.13,.01),P,.48,.37,0,C); SIDES.forEach(s=>add(bx(.12,.1,.014),STEEL,.48,.42,s*.058,C)); const MG=group(.46,.45,0,C); MG.rotation.z=.04; kord(MG,P,-1); }
  hatch(1.22,0,-1.05,.26,G,RT,PI); [-.6,0,.6].forEach(a=>scope(1.22+Math.cos(a)*.37,0,-1.05+Math.sin(a)*.37,a,P,RT,.15));
  { const x=.10,z=-1.08; add(bx(.68,.035,.60,.01),P,x,.012,z,RT); add(bx(.6,.035,.52,.012),G,x,.04,z,RT); fuse([-.17,.17].map(k=>at(bx(.03,.014,.44),x+k,.062,z)),P,RT); grab([x-.08,.055,z+.17],[x+.08,.055,z+.17],[0,.035,0],STEEL,RT); }
  cloth(.52,.62,TEAM,-.22,.016,-.22,RT,0,.003);
  put(lathe([[.12,0],[.12,.05],[.09,.08],[0,.095]],20),PS,.78,0,-.86,RT); put(cy(.022,.03,.05,12),DARK,-.5,.02,-.85,RT); put(cy(.011,.011,.34,8),STEEL,-.5,.2,-.85,RT); put(cy(.028,.028,.07,12),DARK,-.5,.38,-.85,RT);
  [[1.72,-.55],[-.48,-.60],[1.72,.1]].forEach(([x,z])=>put(tor(.042,.013,6,14),STEEL,x,.03,z,RT,0,.5)); whip(-.52,0,-1.05,1.9,RT);
  fuse([at(bx(.05,.008,1.9),-.04+.42,.004,-.48),at(bx(1.4,.008,.05),1.12,.004,-.66)],P,RT); bolts(row(-.5,1.75,20,x=>[x,.006,.46]).concat(row(-.5,1.75,20,x=>[x,.006,-1.38])),'y',STEEL,RT,.011);
  // swivelling work lamp and hand rail
  put(lathe([[0,-.07],[.08,-.055],[.095,.04],[.088,.046]],18),PS,1.66,.17,-.60,RT,0,0,-HP); put(cy(.084,.084,.01,18),LAMP,1.70,.17,-.60,RT,0,0,HP); add(bx(.05,.13,.05),STEEL,1.64,.065,-.60,RT);
  // rear wall: door and lamp bar
  add(bx(.03,.66,.62,.006),P,R1-.05,2.06,-.55); grab([R1-.065,2.1,-.35],[R1-.065,1.96,-.35],[-.035,0,0],STEEL); bolts([-.8,-.3].flatMap(z=>[1.8,2.06,2.32].map(y=>[R1-.066,y,z])),'x',STEEL,undefined,.013); SIDES.forEach(s=>{ add(bx(.08,.10,.14,.01),P,R1-.05,2.4,-.55+s*.72); add(bx(.012,.07,.10),LAMP,R1-.094,2.4,-.55+s*.72); });

  // =====================================================================
  // CRANE: slewing column on the front right, heavy box jib folded back past the roof to the tail
  // =====================================================================
  const CX=1.22, CZ=1.07, PY=2.60;
  put(cy(.50,.52,.08,36),P,CX,YS+.03,CZ); put(cy(.47,.47,.05,36),STEEL,CX,YS+.09,CZ); bolts(Array.from({length:20},(_,i)=>[CX+Math.cos(i*PI/10)*.465,YS+.125,CZ+Math.sin(i*PI/10)*.465]),'y',STEEL,undefined,.015);
  put(lathe([[.43,0],[.43,.06],[.38,.1],[.35,.30],[.37,.36],[0,.36]],30),GS,CX,YS+.11,CZ);
  SIDES.forEach(s=>{ extrude([[-.40,2.08],[.32,2.08],[.35,2.24],[.18,2.72],[.07,2.77],[-.08,2.77],[-.20,2.68],[-.46,2.28]].map(([x,y])=>[x+CX,y]),.055,G,CZ+s*.32,undefined,.008); put(cy(.11,.11,.035,18),STEEL,CX,PY,CZ+s*.36,undefined,HP); bolts(Array.from({length:6},(_,i)=>[CX+Math.cos(i*PI/3)*.08,PY+Math.sin(i*PI/3)*.08,CZ+s*.382]),'z',DARK,undefined,.012); });
  add(bx(.66,.06,.62,.01),P,CX-.04,2.14,CZ);
  put(cy(.12,.12,.26,16),STEEL,CX+.52,YS+.14,CZ-.12); put(cy(.08,.08,.14,14),DARK,CX+.52,YS+.32,CZ-.12);
  const J=group(CX,PY,CZ), JB=group(0,0,0,J); J.rotation.y=PI; JB.rotation.z=-.045;                                                               // jib frame: +x runs aft along the jib
  extrude([[-.28,-.17],[-.08,-.28],[1.2,-.30],[3.30,-.20],[3.30,.17],[.5,.26],[-.16,.22],[-.28,.12]],.52,G,0,JB,.014);
  SIDES.forEach(s=>{ extrude([[-.16,-.17],[.14,-.235],[1.15,-.25],[1.55,-.06],[1.35,.08],[.4,.18],[-.10,.15]],.014,P,s*.267,JB,0);
    fuse([1.85,2.3,2.75].map(x=>at(bx(.035,+(.42-(x-1.85)*.055).toFixed(3),.016),x,-.02,s*.266)),P,JB); bolts(row(.2,1.05,6,x=>[x,-.18,s*.28]),'z',STEEL,JB,.014); });
  [.10,.04,-.02].forEach((y,i)=>cable([[.12,y-.04,-.29],[.7,y,-.285],[1.9,y-.02,-.28],[3.2,y-.03,-.28]],.013,RUB,JB,18)); fuse([.95,1.6,2.45,3.1].map(x=>at(bx(.04,.18,.035),x,.03,-.275)),STEEL,JB);
  add(bx(.11,.44,.60,.012),P,3.28,-.014,0,JB); bolts([-.16,.16].flatMap(y=>[-.25,0,.25].map(z=>[3.34,y-.014,z])),'x',STEEL,JB,.015);
  add(bx(.95,.30,.38,.012),GS,3.78,-.014,0,JB); add(bx(.85,.012,.06),STEEL,3.78,.14,0,JB);
  // jib head: cheeks, sheaves, big hook block drawn up
  SIDES.forEach(s=>extrude([[4.12,-.17],[4.52,-.34],[4.76,-.28],[4.84,-.06],[4.68,.17],[4.12,.15]],.03,G,s*.20,JB,0)); [-.10,0,.10].forEach(z=>{ put(cy(.17,.17,.04,24),STEEL,4.58,-.08,z,JB,HP); put(tor(.16,.016,6,24),DARK,4.58,-.08,z,JB); }); put(cy(.038,.038,.45,12),STEEL,4.58,-.08,0,JB,HP); put(cy(.09,.09,.36,16),STEEL,4.26,.13,0,JB,HP);
  [-.09,.09].forEach(z=>rod([4.70,-.14,z],[4.60,-.44,z],.012,ROPE,JB,6));
  { const h=group(4.56,-.50,0,JB); SIDES.forEach(s=>add(bx(.32,.22,.025,.004),P,0,0,s*.11,h)); put(cy(.12,.12,.17,20),STEEL,0,.01,0,h,HP); put(cy(.03,.03,.28,10),STEEL,0,.01,0,h,HP); rod([0,-.08,0],[0,-.2,0],.036,STEEL,h,10); put(tor(.08,.028,8,18,PI*1.5),STEEL,0,-.27,0,h,0,0,-PI*.9); }
  // lift rams under the heel, rope drum on top
  SIDES.forEach(s=>{ rod([.30,-.42,s*.13],[1.15,-.38,s*.13],.065,PS,JB,14); rod([1.15,-.38,s*.13],[1.62,-.30,s*.13],.036,CHR,JB,12); }); add(bx(.14,.12,.38,.01),P,1.66,-.26,0,JB); add(bx(.12,.18,.42,.01),P,.26,-.36,0,JB);
  { const d=group(.62,.40,0,JB); put(cy(.12,.12,.30,20),ROPE,0,0,0,d,HP); fuse([-.12,-.08,-.04,0,.04,.08,.12].map(z=>at(tor(.123,.010,5,20),0,0,z)),ROPE,d); SIDES.forEach(s=>{ put(cy(.175,.175,.02,24),STEEL,0,0,s*.16,d,HP); extrude([[-.18,-.17],[.18,-.17],[.07,.04],[-.07,.04]],.02,G,s*.19,d,0); }); put(cy(.075,.075,.12,14),DARK,0,0,.25,d,HP); rod([.02,.115,0],[3.64,-.17,0],.010,ROPE,d,6); }
  add(bx(2.0,.012,.06),GAP,2.2,.205,.15,JB).rotation.z=-.032;
  // travel cradle near the tail
  { const x=-2.52; SIDES.forEach(s=>add(bx(.11,.70,.09,.01),G,x,1.86,CZ+s*.26)); add(bx(.13,.06,.70,.01),P,x,2.21,CZ); add(bx(.13,.035,.5),RUB,x,2.248,CZ); SIDES.forEach(s=>add(bx(.07,.44,.012),CANV,x,2.46,CZ+s*.272)); add(bx(.07,.012,.55),CANV,x,2.665,CZ); beam([x+.55,DECK,CZ-.26],[x+.03,2.14,CZ-.26],.05,.05,P); beam([x+.55,DECK,CZ+.26],[x+.03,2.14,CZ+.26],.05,.05,P); }

  // =====================================================================
  // SPARE-ENGINE DECK: raised platform with drop rails behind the box, engine bay grilles at the tail
  // =====================================================================
  extrude([[XR+.03,DECK-.02],[-3.12,DECK-.02],[-3.12,ED],[XR+.10,ED]],3.0,G,0,undefined,.01);
  [-.76,.76].forEach(z=>grille(XR+.62,ED,z,.86,1.32,13,G)); put(cy(.075,.08,.03,18),P,XR+.62,ED+.03,0); [[XR+.12,-1.4],[XR+.12,1.4]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,ED+.03,z,undefined,0,HP));
  const PX=-1.93, PZ=-.48, PL=2.28, PW=2.12, FY=1.80;
  [-1.04,0,1.04].forEach(x=>[-.94,0,.94].forEach(z=>{ add(bx(.08,.32,.08),P,PX+x,FY-.16,PZ+z); add(bx(.15,.015,.15),P,PX+x,DECK+.008,PZ+z); })); [-.94,0,.94].forEach(z=>add(bx(PL,.07,.06),P,PX,FY-.05,PZ+z)); add(bx(PL,.025,PW,.004),G,PX,FY,PZ);
  { const t=[]; for(let i=0;i<18;i++) for(let j=0;j<16;j++) t.push(at(bx(.05,.006,.012),PX-PL/2+.09+i*.123,FY+.015,PZ-PW/2+.1+j*.128,0,(i+j)%2?.8:-.8)); fuse(t,P); }          // chequer plate
  { const h=.30, y=FY+h/2+.012; // framed drop sides on the left, right and tail
    SIDES.forEach(s=>[-.57,.57].forEach(k=>{ const x=PX+k, z=PZ+s*(PW/2+.012); add(bx(1.12,h,.022,.004),G,x,y,z); fuse([at(bx(1.08,.025,.014),x,y+h/2-.02,z+s*.015),at(bx(1.08,.025,.014),x,y-h/2+.02,z+s*.015),...[-.53,-.18,.18,.53].map(q=>at(bx(.025,h-.03,.014),x+q,y,z+s*.015))],P); fuse([-.36,.36].map(q=>at(cy(.014,.014,.1,8),x+q,FY-.005,z+s*.016,0,0,HP)),STEEL); }));
    { const x=PX-PL/2-.012; add(bx(.022,h,PW-.01,.004),G,x,y,PZ); fuse([at(bx(.014,.025,PW-.05),x-.015,y+h/2-.02,PZ),at(bx(.014,.025,PW-.05),x-.015,y-h/2+.02,PZ),...[-1.0,-.5,0,.5,1.0].map(z=>at(bx(.014,h-.03,.025),x-.015,y,PZ+z))],P); }
    [-1,1].forEach(a=>[-1,1].forEach(b=>{ add(bx(.055,h+.07,.055),P,PX+a*(PL/2+.01),y,PZ+b*(PW/2+.01)); put(tor(.032,.010,6,12),STEEL,PX+a*(PL/2+.01),y+h/2+.06,PZ+b*(PW/2+.01)); })); }
  { // load: spare power pack under a cover, tool chests, rope coil, road wheel, timber
    const y=FY+.014; { const g=group(PX-.42,y,PZ-.02); fuse([-.42,.42].map(z=>at(bx(1.2,.07,.09),0,.035,z)).concat([-.5,.5].map(x=>at(bx(.08,.07,.94),x,.10,0))),STEEL,g); add(bx(1.0,.40,.86,.05),CANV2,-.02,.33,0,g); add(bx(.56,.18,.62,.05),CANV2,-.12,.58,0,g); cloth(1.06,.94,CANV2,-.02,.54,0,g,0,.012); [-.3,.22].forEach(x=>{ add(bx(.035,.42,.885),CANV,x,.34,0,g); add(bx(.035,.012,.66),CANV,x,.676,0,g); }); put(cy(.12,.12,.5,18),STEEL,.62,.30,.12,g,0,0,HP); put(cy(.15,.15,.04,18),DARK,.84,.30,.12,g,0,0,HP); add(bx(.2,.2,.24,.02),DARK,.58,.32,-.24,g); }
    bin(PX+.82,y,PZ-.70,.52,.34,.60,-1,G); bin(PX+.82,y,PZ+.0,.52,.28,.58,-1,P2);
    { const g=group(PX+.80,y+.075,PZ+.70); [0,1,2].forEach(i=>[0,1].forEach(j=>put(tor(.15+j*.045,.021,6,24),ROPE,i*.004,-.045+i*.042,0,g,HP))); [0,2.1,4.2].forEach(a=>put(bx(.11,.14,.03),CANV,Math.cos(a)*.172,0,Math.sin(a)*.172,g,0,-a)); }
    [0,1,2].forEach(i=>add(bx(1.5,.09,.13,.008),WOOD,PX-.28+(i===2?.05:0),y+.045+(i===2?.092:0),PZ+.70+(i===2?.07:i*.14))); [-.4,.4].forEach(k=>add(bx(.03,.012,.34),CANV,PX-.28+k,y+.187,PZ+.77));
    { const g=group(PX-.68,y+.10,PZ-.80); g.rotation.x=0; put(lathe([[.13,-.09],[.22,-.09],[.245,-.08],[.245,.08],[.22,.09],[.13,.05]],24),RUB,0,0,0,g); put(lathe([[.2,.092],[.15,.02],[.10,.06],[.08,.1],[0,.105]],22),W,0,0,0,g); } }
  // right side beneath the jib: gas bottles, welding set with cable reel, bins, hydraulic tank
  bin(-.02,YS,1.40,.62,.26,.36,1,G); bin(-.50,YS,1.40,.30,.22,.36,1,P2);
  { const y=1.66; [1.10,1.30].forEach((z,i)=>put(lathe([[0,-.62],[.085,-.61],[.095,-.57],[.095,.40],[.075,.48],[.03,.52],[.028,.58],[.04,.585],[.04,.63],[0,.63]],18),i?P2:STEEL,-1.42,y,z,undefined,0,0,HP)); [-1.85,-1.05].forEach(x=>{ add(bx(.05,.08,.48),P,x,1.535,1.20); add(bx(.04,.012,.44),CANV,x,1.76,1.20); add(bx(.04,.2,.012),CANV,x,1.66,1.41); }); }
  bin(-2.98,DECK-.004,1.36,.60,.34,.46,1,G); { add(bx(.44,.30,.40,.015),G,-2.16,DECK+.15,1.38); fuse(Array.from({length:6},(_,i)=>at(bx(.03,.18,.012),-2.3+i*.056,DECK+.16,1.584)),GAP); }
  // left sponson lockers under the platform, tow cable, tools
  [[-1.10,.76],[-1.90,.76],[-2.70,.76]].forEach(([x,l])=>{ add(bx(l,.24,.30,.015),G,x,DECK+.115,-1.47); fuse([-.26,.26].map(k=>at(bx(.03,.07,.014),x+k,DECK+.18,-1.628)),STEEL); add(bx(l-.1,.012,.008),GAP,x,DECK+.10,-1.622); });
  towCable([[-3.2,ED+.02,-1.30],[-3.7,ED+.02,-1.52],[-4.10,ED+.02,-1.2],[-4.14,ED+.02,0],[-4.10,ED+.02,1.2],[-3.7,ED+.02,1.52],[-3.2,ED+.02,1.40]]);
  // towing A-frame folded on the tail
  { const x=XR-.30; [-1,1].forEach(s=>rod([x,.80,s*.52],[x,1.52,s*.10],.045,P2,undefined,12)); put(tor(.09,.03,8,18),STEEL,x,1.60,0,undefined,0,HP); [-.52,.52].forEach(z=>{ put(cy(.07,.07,.10,14),STEEL,x,.78,z,undefined,HP); add(bx(.3,.08,.10),P,XR-.15,.84,z); }); rod([x,1.12,-.33],[x,1.12,.33],.03,P2,undefined,10); add(bx(.3,.07,.12),P,XR-.15,1.46,0); }
  tools(-3.0,ED+.01,-.55,HP);
  drape();
}});
