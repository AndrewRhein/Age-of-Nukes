// Type 89 (ZSD-89) tracked armoured personnel carrier: low box hull, five road wheels, shielded 12.7 mm gun on the roof.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-type63a', nation:'China', name:'Type 89 APC', role:'Armoured personnel carrier — tracked, shielded 12.7 mm gun', build(K){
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
    const OFF=.045, wy = c.wr+.082, tw = c.tyre||.185, WO = c.wo||.125, inz = WO+tw/2, gd = c.gd||.15, io = c.io||.12, rk = c.rk||1, FC = c.drive==='front'?c.sp:c.id, RC = c.drive==='front'?c.id:c.sp;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...FC), spr = C(...RC);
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
    const R=c.wr;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe([[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*.105, tw/2+.0, Math.sin(a)*.105); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]].map(([r,y])=>[r*rk,y*rk]),18);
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
        put(tyreG,RUB,x,wy,z+sd*WO,undefined,face); put(tyreG,RUB,x,wy,z-sd*WO,undefined,face);
        put(discG,c.wm,x,wy,z+sd*WO,undefined,face); put(backG,c.wm,x,wy,z-sd*WO,undefined,face); put(discG,c.wm,x,wy,z-sd*WO,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*WO,undefined,face); put(hubG,c.wm,x,wy,z+sd*(inz+.008),undefined,face); put(boltG,STEEL,x,wy,z+sd*WO,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*(inz-.02),undefined,HP);
        beam([x,wy,z-sd*(inz+.09)],[x+.27,wy+.16,z-sd*(inz+.09)],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*(inz+.1),undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*(inz+.05)],[x+.33,wy+.42,z-sd*(inz+.05)],.035,STEEL,undefined,10);  // damper
      });
      [-gd,gd].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,+(gd*2-.02).toFixed(3),20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*(gd+.02),undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*(gd+.12),undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*io,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*io,undefined,k*HP); });
      put(cy(.055,.055,+(c.tw+.06).toFixed(3),12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); { const ax=z-sd*(c.tw/2+.01), k=c.drive==='front'?.3:-.3; beam([c.id[0],c.id[1],ax],[c.id[0]+k,c.id[1]+.06,ax],.11,.07,c.wm); }
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115*rk,z-sd*c.rin,undefined,face); put(cy(.035*rk,.035*rk,.3,10),STEEL,x,c.ry-.115*rk,z-sd*(c.tw/2-.04),undefined,HP); });
    });
  }

  // ---------- fittings ----------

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

  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
  }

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

  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }


  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
  // =====================================================================
  // HULL: 6.6 m low box, pointed nose, sides leaning slightly inwards, engine front right, flat roof
  // =====================================================================
  const DECK=1.86, BASE=1.04, GX=1.86, NX=3.3, HW=1.5, TW=1.39, RR=-3.3, GA=Math.atan((DECK-BASE)/(NX-GX)), LEAN=Math.atan((HW-TW)/(DECK-BASE)), P2=paint(0x475033);
  const glY = x => DECK-(x-GX)*Math.tan(GA);
  extrude([[RR+.03,.68],[RR+.2,.45],[2.5,.45],[3.26,.98],[3.26,1.05],[RR+.03,1.05]],2.0,G,0,undefined,.012);
  frustum([[RR,-HW],[RR,HW],[NX,HW],[NX,-HW]],[[RR+.03,-TW],[RR+.03,TW],[GX,TW],[GX,-TW]],BASE,DECK,G);
  add(bx(.05,.05,2.96,.01),P1,NX-.015,BASE+.005,0);
  fuse([at(bx(.014,.012,2.74),GX,DECK+.002,0),at(bx(.014,.012,2.74),-.98,DECK+.002,0),at(bx(5.1,.012,.014),-.7,DECK,TW-.02),at(bx(5.1,.012,.014),-.7,DECK,-TW+.02)],P1);
  bolts(row(-1.3,1.3,18,z=>[GX-.06,DECK+.004,z]).concat(row(-1.3,1.3,18,z=>[-.92,DECK+.004,z])),'y',STEEL,undefined,.011);
  put(bx(.025,.6,1.75,.01),P1,2.905,.72,0,undefined,0,0,-.96); bolts(row(-.85,.85,10,z=>[3.09,.87,z]),'x',STEEL);
  // ---------- glacis: folded trim vane, lamps, tow hooks ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  add(bx(.82,.024,2.3,.008),P1,1.16,.045,0,GF); fuse([-1.0,-.5,0,.5,1.0].map(z=>at(bx(.78,.022,.035),1.16,.066,z)).concat([.77,1.16,1.55].map(x=>at(bx(.03,.022,2.28),x,.066,0))),P1,GF);
  [-.95,-.32,.32,.95].forEach(z=>{ put(cy(.018,.018,.16,10),STEEL,1.6,.045,z,GF,HP); add(bx(.09,.05,.1),P2,1.52,.03,z,GF); add(bx(.07,.05,.07),P2,.74,.02,z,GF); });
  [-.25,.25].forEach(z=>add(bx(.34,.008,.44),TEAM,.965,.06,z,GF));
  SIDES.forEach(sd=>{ rod([.3,.05,sd*1.22],[1.5,.05,sd*1.22],.014,STEEL,GF); [.3,1.5].forEach(x=>add(bx(.06,.06,.06),P2,x,.028,sd*1.22,GF)); });
  panel(.36,0,.55,.52,.98,G,GF); grab([.3,.02,.55],[.44,.02,.55],[0,.035,0],STEEL,GF); panel(.36,0,-.62,.46,.6,G,GF);
  SIDES.forEach(sd=>{ light(2.36,glY(2.36)+.2,sd*1.12,sd,P1,undefined,sd<0); light(2.36,glY(2.36)+.2,sd*.88,sd,P1,undefined,sd>0); add(bx(.12,.05,.44,.01),P1,2.35,glY(2.36)+.045,sd*1.0);
    hook(3.24,.84,sd*.7,1,P1); add(bx(.07,.05,.06,.01),P1,2.7,glY(2.7)+.02,sd*1.36); add(bx(.01,.03,.045),LAMP,2.74,glY(2.7)+.025,sd*1.36); });
  SIDES.forEach(sd => { // track guards with rubber flaps
    extrude([[RR-.02,1.025],[2.95,1.025],[3.3,.96],[3.31,.975],[2.95,1.042],[RR-.02,1.042]],.52,P1,sd*1.29,undefined,0);
    put(bx(.02,.26,.42),RUB,3.29,.85,sd*1.29,undefined,0,0,.15); put(bx(.02,.36,.42),RUB,RR-.01,.85,sd*1.29); });

  // ---------- roof: driver, commander, engine louvres ----------
  hatch(1.36,DECK,-.86,.27,G,undefined,PI*.75); [-.55,0,.55].forEach(a=>scope(1.36+Math.cos(a)*.39,DECK,-.86+Math.sin(a)*.39,a,P1,undefined,.15));
  { const C=group(.56,DECK,-.86); put(cy(.35,.39,.12,32),G,0,.06,0,C); hatch(-.02,.115,0,.24,G,C,PI); for(let i=0;i<6;i++){ const a=-1.75+i*.7; scope(Math.cos(a)*.33,.1,Math.sin(a)*.33,a,P1,C,.12); }
    add(bx(.2,.17,.2,.016),G,.5,.08,.16,C); add(bx(.012,.09,.13),GLASS,.602,.1,.16,C); add(bx(.23,.012,.23),P1,.505,.17,.16,C); }
  grille(1.4,DECK,.66,.62,1.1,12,P1); grille(.7,DECK,.66,.56,1.1,11,P1); panel(.18,DECK,.78,.36,.86,G); [[.18,.5],[.18,1.02]].forEach(([x,z])=>grab([x,DECK+.02,z-.06],[x,DECK+.02,z+.06],[0,.035,0],STEEL));
  put(cy(.07,.075,.03,18),P2,.98,DECK+.015,1.28); put(cy(.06,.065,.03,18),P2,.3,DECK+.015,-.3);
  // troop roof: two long hatches with torsion hinges, one carrying the recognition cloth
  SIDES.forEach(sd=>{ const x=-1.86, z=sd*.62; add(bx(1.26,.012,.9),GAP,x,DECK+.005,z); add(bx(1.22,.04,.86,.01),G,x,DECK+.024,z); fuse([-.42,.42].map(k=>at(bx(.05,.016,.76),x+k,DECK+.05,z)),P1); fuse([-.42,0,.42].map(k=>at(cy(.022,.022,.16,10),x+k,DECK+.035,z+sd*.45,0,0,HP)),STEEL);
    grab([x-.08,DECK+.045,sd*.27],[x+.08,DECK+.045,sd*.27],[0,.035,0],STEEL); bolts(row(-.52,.52,6,k=>[x+k,DECK+.047,z+sd*.38]),'y',STEEL,undefined,.01);
    [-.36,.36].forEach(k=>scope(x+k,DECK,sd*1.26,sd*HP,P1,undefined,.13)); put(tor(.036,.011,6,14),STEEL,1.72,DECK+.03,sd*1.28,undefined,0,HP); put(tor(.036,.011,6,14),STEEL,-3.12,DECK+.03,sd*1.28,undefined,0,HP); });
  cloth(.62,.74,TEAM,-1.86,DECK+.058,.62); [-.2,.2].forEach(k=>add(bx(.022,.008,.8),RUB,-1.86+k,DECK+.072,.62));
  put(lathe([[.15,0],[.15,.03],[.1,.04],[.1,.07],[.17,.075],[.17,.095],[.1,.125],[0,.13]],24),P1,-2.8,DECK,0); // mushroom ventilator
  roll(-2.86,DECK+.115,-.78,.9,.115,BAG,undefined); add(bx(.34,.16,.62,.03),NET,-2.9,DECK+.08,.72); [.55,.9].forEach(z=>add(bx(.355,.17,.03),RUB,-2.9,DECK+.083,z));
  whip(-3.12,DECK,-1.1,2.2); whip(.02,DECK,-1.2,1.6); tools(-.45,DECK,1.17,0);

  // ---------- leaning hull sides ----------
  SIDES.forEach(sd=>{ const S=group(0,BASE,sd*HW); S.rotation.x=-sd*LEAN; const o=sd; // S: y up the plate, z outwards*sd
    [.1,-1.3,-2.15].forEach(x=>{ put(cy(.075,.085,.03,20),P1,x,.42,o*.012,S,o*HP); put(cy(.036,.036,.05,14),STEEL,x,.42,o*.03,S,o*HP); add(bx(.22,.09,.06,.01),P1,x,.62,o*.02,S); add(bx(.15,.04,.01),GLASS,x,.62,o*.052,S); });
    fuse([1.82,.78,-.98,-2.6].map(x=>at(bx(.012,.8,.008),x,.41,o*.003)),P2,S); bolts(row(-3.2,1.7,24,x=>[x,.78,o*.006]),'z',STEEL,S,.01); bolts(row(-3.2,2.5,26,x=>[x,.17,o*.006]),'z',STEEL,S,.01);
    add(bx(6.2,.07,.012),TEAM,-.17,.075,o*.006,S);
    [-.25,-2.95].forEach(x=>grab([x-.1,.7,0],[x+.1,.7,0],[0,0,o*.035],STEEL,S));
    if(sd>0){ // exhaust box and intake louvre by the engine
      add(bx(.86,.3,.07,.012),P1,1.3,.45,o*.03,S); add(bx(.76,.22,.012),SOOT,1.3,.45,o*.066,S); for(let i=0;i<8;i++) put(bx(.03,.22,.035),P1,.98+i*.092,.45,o*.07,S,0,.5); put(cy(.05,.05,.12,16),SOOT,.66,.45,o*.05,S,HP); }
    else { add(bx(.5,.3,.16,.02),G,1.3,.36,o*.08,S); fuse([-.15,.15].map(k=>at(bx(.03,.07,.014),1.3+k,.45,o*.166)),STEEL,S); add(bx(.52,.02,.18,.004),P1,1.3,.515,o*.082,S);
      rod([-.55,.3,o*.035],[-2.75,.3,o*.035],.017,WOOD,S); [-.75,-1.7,-2.6].forEach(x=>add(bx(.04,.06,.05),STEEL,x,.3,o*.025,S)); }
    cable(sd>0?[[.35,.3,.03],[-.6,.25,.03],[-1.7,.26,.03],[-2.8,.3,.03]]:[[.75,.22,-.03],[.2,.2,-.03],[-1.2,.2,-.03],[-2.8,.24,-.03]],.016,ROPE,S,40); (sd>0?[.33,-.9,-2.78]:[.72,-1.2,-2.78]).forEach(x=>add(bx(.05,.07,.05),STEEL,x,sd>0?.28:.22,o*.02,S));
    number('418',-.6,.46,o*.006,sd,S,.24);
    smoke(1.62,DECK-.02+.08,sd*1.27,sd*.35,4,1,P1); });
  // ---------- thin side skirts ----------
  SIDES.forEach(sd=>{ for(let i=0;i<6;i++){ const x=2.35-i*.98; add(bx(.965,.24,.016,.005),P1,x,.92,sd*1.545); fuse([-.32,0,.32].map(k=>at(bx(.02,.21,.01),x+k,.92,sd*1.556)),P1); bolts(row(-.42,.42,5,v=>[x+v,1.015,sd*1.557]),'z',STEEL,undefined,.011); add(bx(.955,.07,.012),RUB,x,.785,sd*1.543); }
    fuse(row(2.7,-2.9,7,x=>at(bx(.03,.05,.1),x,1.015,sd*1.505)),P2); });

  // ---------- rear: one wide door, stowage bins, lamps ----------
  { const x=RR; add(bx(.02,1.2,1.22),GAP,x,1.2,0); add(bx(.07,1.14,1.16,.014),G,x-.02,1.2,0); fuse([.8,1.62].map(y=>at(bx(.02,.05,1.04),x-.062,y,0)),P1);
    [.86,1.52].forEach(y=>{ put(cy(.03,.03,.18,12),STEEL,x-.05,y,.62); add(bx(.03,.07,.26),P1,x-.06,y,.5); });
    put(cy(.08,.09,.03,20),P1,x-.065,1.36,0,undefined,0,0,HP); put(cy(.036,.036,.04,14),STEEL,x-.085,1.36,0,undefined,0,0,HP); add(bx(.06,.09,.22,.01),P1,x-.07,1.54,0); add(bx(.01,.04,.15),GLASS,x-.102,1.54,0);
    rod([x-.09,1.05,-.44],[x-.09,1.35,-.44],.014,STEEL); [1.05,1.35].forEach(y=>add(bx(.06,.03,.03),STEEL,x-.07,y,-.44)); bolts([.72,1.7].flatMap(y=>row(-.5,.5,8,z=>[x-.056,y,z])),'x',STEEL,undefined,.01);
    add(bx(.2,.03,1.1,.006),P1,x-.05,.6,0); fuse([-.4,.4].map(z=>at(bx(.12,.12,.03),x-.0,.61,z)),P1);
    SIDES.forEach(sd=>{ add(bx(.2,.44,.52,.016),G,x-.08,1.31,sd*1.02); add(bx(.22,.022,.54,.005),P1,x-.08,1.54,sd*1.02); fuse([-.16,.16].map(k=>at(bx(.014,.08,.03),x-.186,1.45,sd*1.02+k)),STEEL); fuse([at(bx(.01,.012,.46),x-.183,1.2,sd*1.02),at(bx(.01,.012,.46),x-.183,1.33,sd*1.02)],P1);
      add(bx(.06,.09,.18,.01),P1,x,1.68,sd*1.1); add(bx(.012,.055,.06),TAIL,x-.032,1.68,sd*1.14); add(bx(.012,.055,.05),LAMP,x-.032,1.68,sd*1.06); hook(x+.0,.78,sd*.8,-1,P1); }); }

  runningGear({drive:'front',tz:1.27,tw:.36,pitch:.14,wr:.36,tyre:.11,wo:.08,gd:.095,io:.075,rk:.75,wx:[1.86,1.0,.14,-.72,-1.58],id:[-2.62,.62,.25],sp:[2.68,.7,.24],rr:[1.6,.05,-1.4],ry:.94,rin:.05,sag:.012,wm:W,bolts:8,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // GUN STATION: low ring and hatch, three-sided shield, 12.7 mm gun on a cradle
  // =====================================================================
  const T=group(-.36,1.86,0);
  put(cy(.56,.6,.06,40),G,0,.03,0,T); put(cy(.53,.53,.05,40),GAP,0,.07,0,T); put(cy(.55,.55,.045,40),P1,0,.105,0,T); bolts(Array.from({length:16},(_,i)=>[Math.cos(i*PI/8)*.57,.062,Math.sin(i*PI/8)*.57]),'y',STEEL,T,.01);
  hatch(-.12,.12,0,.31,G,T,PI); [-2.2,2.2].forEach(a=>scope(-.0+Math.cos(a)*.47,.12,Math.sin(a)*.47,a,P1,T,.12));
  // cradle posts from the ring
  put(cy(.06,.09,.14,18),P1,.42,.19,0,T); add(bx(.2,.05,.2,.01),P1,.4,.27,0,T); [-.07,.07].forEach(z=>add(bx(.13,.24,.016),P1,.38,.39,z,T)); put(cy(.02,.02,.19,12),STEEL,.38,.45,0,T,HP);
  // shield plates: two swept front plates with a gun slot, cheek plates, stays
  // flat plate through four corners, thickness t towards the inside point
  function board(a,b,c,d,t,mat,par){ const Q=[a,b,c,d].map(p=>V(...p)), n=V(0,0,0).subVectors(Q[2],Q[0]).cross(V(0,0,0).subVectors(Q[3],Q[1])).normalize(); if(n.x*1+n.z*Math.sign(Q[1].z)<0) n.negate();
    const R=Q.map(q=>q.clone().addScaledVector(n,-t)), m=[...Q,...R].reduce((u,q)=>u.add(q),V(0,0,0)).multiplyScalar(1/8), P=[], N=[];
    const tri=(e,f,g,w)=>{ const k=V(0,0,0).subVectors(f,e).cross(V(0,0,0).subVectors(g,e)).normalize(); const o=w||V(0,0,0).add(e).add(f).add(g).multiplyScalar(1/3).sub(m), L=k.dot(o)<0?(k.negate(),[e,g,f]):[e,f,g]; L.forEach(q=>{ P.push(q.x,q.y,q.z); N.push(k.x,k.y,k.z); }); };
    const back=n.clone().negate(); tri(Q[0],Q[1],Q[2],n); tri(Q[0],Q[2],Q[3],n); tri(R[0],R[1],R[2],back); tri(R[0],R[2],R[3],back); for(let i=0;i<4;i++){ const k=(i+1)%4; tri(Q[i],Q[k],R[k]); tri(Q[i],R[k],R[i]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(N,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Float32Array(P.length/3*2),2)); return add(g,mat,0,0,0,par); }
  const mixP=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t), onB=(q,u,v)=>mixP(mixP(q[0],q[1],u),mixP(q[3],q[2],u),v);
  SIDES.forEach(sd=>{ const F=[[.78,.12,sd*.075],[.62,.12,sd*.52],[.5,.71,sd*.47],[.66,.75,sd*.075]], C=[[.62,.12,sd*.52],[.0,.12,sd*.61],[.05,.64,sd*.56],[.5,.71,sd*.47]];
    board(...F,.018,G,T); board(...C,.016,G,T); rod(F[1],F[2],.012,P1,T);
    fuse([rodAt(V(.6,.28,sd*.4),V(.3,.12,sd*.4),.013,6),rodAt(V(.54,.58,sd*.38),V(.1,.12,sd*.46),.013,6),rodAt(V(.1,.5,sd*.56),V(-.1,.12,sd*.5),.013,6)],STEEL,T);
    bolts([[.1,.1],[.9,.1],[.1,.9],[.9,.9],[.5,.1],[.5,.92]].map(([u,v])=>onB(F,u,v)),'x',STEEL,T,.012); bolts([[.12,.12],[.9,.12],[.12,.88],[.88,.88]].map(([u,v])=>onB(C,u,v)),'z',STEEL,T,.012);
    const w=onB(F,.5,.66); add(bx(.04,.09,.17,.006),P1,w[0],w[1],w[2],T).rotation.y=-sd*.36; const h=add(bx(.012,.04,.12),GLASS,w[0]+.02,w[1],w[2]+sd*.007,T); h.rotation.y=-sd*.36; });
  board([.78,.12,-.075],[.78,.12,.075],[.742,.31,.075],[.742,.31,-.075],.016,G,T); board([.692,.56,-.075],[.692,.56,.075],[.66,.75,.075],[.66,.75,-.075],.016,G,T);
  const GN=group(.38,.45,0,T);
  kord(GN,P1,1); put(cy(.02,.02,.16,12),STEEL,0,-.02,0,GN,HP);
  [-.05,.05].forEach(z=>rod([-.24,.02,z],[-.42,-.02,z*1.6],.011,STEEL,GN)); [-.08,.08].forEach(z=>rod([-.42,-.07,z],[-.42,.05,z],.015,RUB,GN)); rod([-.42,-.0,-.09],[-.42,-.0,.09],.01,STEEL,GN);
  projectCamo();
}});
