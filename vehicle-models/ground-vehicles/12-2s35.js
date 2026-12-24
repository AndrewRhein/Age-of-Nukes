// 2S35 Koalitsiya-SV: 152 mm self-propelled howitzer. Unmanned faceted turret, three-man crew capsule in the bow, T-90 running gear.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'2s35', nation:'Russia', name:'2S35 Koalitsiya-SV', role:'152 mm self-propelled howitzer (automated turret)', build(K){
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

  // ---------- shared fittings ----------
  // cloth panel lying over something, gently rumpled
  function cloth(w,d,mat,x,y,z,par,ry=0,amp=.004){
    const g = new THREE.BoxGeometry(w,.014,d,14,1,10), p = g.attributes.position;
    for(let i=0;i<p.count;i++){ const a=p.getX(i), b=p.getZ(i); p.setY(i, p.getY(i) + amp*(Math.sin(a*9+b*13)+Math.sin(b*11-a*6)) - .05*Math.pow(Math.max(0,Math.abs(b)/(d/2)-.82)/.18,2)); p.setX(i, a+.008*Math.sin(b*23)); }
    g.computeVertexNormals(); return put(g,mat,x,y,z,par,0,ry,0);
  }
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
  // flat-bar cage: thin horizontal slats on posts between plan points
  function slat(p,q,y0,y1,n,posts,mat,par){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]), a=-Math.atan2(q[1]-p[1],q[0]-p[0]), cx=(p[0]+q[0])/2, cz=(p[1]+q[1])/2;
    for(let i=0;i<n;i++) put(bx(+L.toFixed(3),.028,.007),mat,cx,y0+(y1-y0)*i/(n-1),cz,par,0,a,0);
    for(let i=0;i<posts;i++){ const t=i/(posts-1); put(bx(.022,y1-y0+.03,.022),mat,p[0]+(q[0]-p[0])*t,(y0+y1)/2,p[1]+(q[1]-p[1])*t,par,0,a,0); }
  }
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
  // 152 mm ordnance: cradle, recoil cylinders, stepped tube, fume extractor, multi-baffle brake. axis +x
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
  // thin rubberised skirt panels hung from a rail, with bolts and a flexible lower lip
  function skirtRow(xs,w,yt,h,z,sd,mats2){
    xs.forEach((x,i)=>{ add(bx(w-.018,h,.02,.006),mats2[i%mats2.length],x,yt-h/2,z); add(bx(w-.03,.1,.012),RUB,x,yt-h-.045,z-sd*.004); bolts(row(-w*.42,w*.42,4,v=>[x+v,yt-.04,z+sd*.014]),'z',STEEL); fuse([-.28,.28].map(k=>at(bx(.022,h*.8,.01),x+k*w,yt-h*.5,z+sd*.012)),mats2[i%mats2.length]); });
  }
  // hand-sprayed disruptive paint: the kit's blotches softened by resampling; drape() lays it over the whole vehicle in metres
  function softCamo(cols,scale,seed){ const t=K.camoTex(cols,scale,seed), s=document.createElement('canvas'), n=t.image.width; s.width=s.height=72; const a=s.getContext('2d'), b=t.image.getContext('2d'); a.imageSmoothingQuality='high'; a.drawImage(t.image,0,0,72,72); b.imageSmoothingEnabled=true; b.imageSmoothingQuality='high'; b.drawImage(s,0,0,n,n); t.needsUpdate=true; return [true,false].map(flatShading=>{ const m=paint(0xffffff,{map:t,flatShading}); m.color.setRGB(1,1,1); return m; }); }
  function drape(mts){ const root=K.root; root.updateMatrixWorld(true); const v=V(0,0,0), nv=V(0,0,0), nm=new THREE.Matrix3(); root.traverse(o=>{ if(!o.isMesh||!mts.includes(o.material)) return; const g=o.geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, N=g.attributes.normal, u=new Float32Array(p.count*2); nm.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); u[i*2]=v.x+v.y*.35; u[i*2+1]=v.y*1.0+(v.z>0?1:-1)*Math.abs(v.z); } g.setAttribute('uv',new THREE.BufferAttribute(u,2)); }); }
  const [C,CS] = softCamo(['#545d3a','#5a5840','#3e432c'],1.25,9);
  const G = paint(0x525b39), E = paint(0x4c5535), P1 = paint(0x474f2f), W = paint(0x4a5236);
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], mix=(a,b,t)=>a+(b-a)*t;

  // =====================================================================
  // HULL: 7.3 m, wide bow capsule with a three-hatch roof, engine at the back
  // =====================================================================
  const DECK=1.5, GX=2.42, SL=.44, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL;
  extrude([[-3.62,.68],[-3.46,.48],[2.9,.48],[3.5,.9],[3.52,.96],[2.45,1.46],[-3.64,1.46]],2.16,C,0,undefined,.012);
  extrude([[-3.66,1.07],[3.38,1.07],[GX,DECK],[-3.66,DECK]],3.4,C,0,undefined,.012);
  SIDES.forEach(sd=>{
    extrude([[3.3,1.09],[3.5,1.04],[3.64,.93],[3.65,.94],[3.52,1.06],[3.3,1.11]],.68,C,sd*1.39,undefined,0);
    put(bx(.02,.3,.6),RUB,3.63,.8,sd*1.4,undefined,0,0,.12); put(bx(.02,.42,.6),RUB,-3.68,.88,sd*1.4); bolts(row(1.14,1.66,6,z=>[-3.672,1.12,sd*z]),'x',STEEL);
    add(bx(6.7,.03,.02),G,-.28,1.1,sd*1.71); [2.6,1.3,0,-1.3,-2.6].forEach(x=>add(bx(.02,.12,.34),P1,x,1.02,sd*1.52));
  });
  fuse([at(bx(.014,.012,3.3),GX,DECK+.002,0),at(bx(.014,.014,2.1),3.515,.955,0),at(bx(.012,.012,3.3),1.46,DECK+.002,0)],P1);
  // dozer blade tucked under the nose
  put(bx(.03,.44,2.5,.01),G,3.41,.7,0,undefined,0,0,-.86); put(bx(.05,.05,2.52),STEEL,3.24,.555,0,undefined,0,0,-.86); [-1,-.5,0,.5,1].forEach(z=>put(bx(.05,.38,.04),P1,3.44,.69,z,undefined,0,0,-.86));
  SIDES.forEach(sd=>{ rod([2.85,.62,sd*.6],[3.35,.71,sd*.6],.04,STEEL,undefined,12); hook(3.54,.95,sd*.78,1,P1); });
  // glacis: bolted composite plates in a staggered grid
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  [-.9,0,.9].forEach((z,i)=>{ const w=.86; add(bx(.62,.04,w,.012),C,.68,.018,z,GL); bolts([[.42,-.36],[.42,0],[.42,.36],[.94,-.36],[.94,0],[.94,.36]].map(([x,q])=>[x,.042,z+q]),'y',STEEL,GL); });
  SIDES.forEach(sd=>{ put(bx(.022,.08,.95),C,.22,.036,sd*.44,GL,0,sd*.2); light(3.2,glY(3.2)+.2,sd*1.46,sd,G,undefined,sd<0); add(bx(.06,.06,.07,.01),P1,3.3,glY(3.3)+.045,sd*1.22); add(bx(.012,.035,.05),LAMP,3.334,glY(3.3)+.05,sd*1.22); grab([.2,.0,sd*1.2],[.2,.0,sd*1.4],[0,.05,0],STEEL,GL); });
  // crew hatches side by side, each behind its own row of periscopes
  [-.98,0,.98].forEach((z,i)=>{ hatch(1.98,DECK-.005,z,.265,C,undefined,PI); (i===1?[-.5,0,.5]:[-.28,.28]).forEach(a=>scope(1.96+Math.cos(a)*.42,DECK-.012,z+Math.sin(a)*.44,a*.6,G,undefined,.16)); });
  SIDES.forEach(sd=>{ scope(1.98,DECK,sd*1.44,sd*HP,G,undefined,.15); add(bx(.16,.14,.14,.012),G,1.62,DECK+.07,sd*1.5); put(cy(.036,.036,.012,16),GLASS,1.704,DECK+.075,sd*1.5,undefined,0,0,HP); put(cy(.07,.075,.03,18),P1,1.6,DECK+.03,sd*.5);
    [2.28,-3.5].forEach(x=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,sd*1.58,undefined,0,HP)); });
  // engine deck and sponson lockers
  grille(-3.45,DECK,0,.3,2.3,6,G); SIDES.forEach(sd=>panel(-3.45,DECK,sd*1.42,.3,.36,G));
  { const g=face(-2.62,1.29,-1.7,PI,0); add(bx(.66,.26,.1,.014),G,0,0,.05,g); add(bx(.58,.19,.02),SOOT,0,0,.1,g); for(let i=0;i<7;i++) put(bx(.02,.19,.05),SOOT,-.25+i*.083,0,.11,g,0,.5); add(bx(.74,.02,.13),SOOT,0,.14,.06,g); }
  SIDES.forEach(sd=>{ (sd>0?[1.6,.5,-.6,-1.7,-2.8]:[1.6,.5,-.6,-1.7]).forEach(x=>{ const g=face(x,1.3,sd*1.7,outward(sd),0); add(bx(.88,.26,.008),GAP,0,0,.002,g); add(bx(.86,.24,.02,.006),C,0,0,.01,g); fuse([-.28,.28].map(k=>at(bx(.03,.06,.014),k,-.07,.024)),STEEL,g); fuse([-.3,.3].map(k=>at(cy(.011,.011,.1,8),k,.12,.022,0,0,HP)),STEEL,g); });
    add(bx(6.4,.05,.03),TEAM,-.36,1.14,sd*1.713); });                                                         // recognition stripe
  // rear plate: slat screen, lamps, hooks, spare links
  slat([-3.86,1.5],[-3.86,-1.5],.72,1.42,11,6,G); [-1.3,-.45,.45,1.3].forEach(z=>[.85,1.35].forEach(y=>rod([-3.6,y,z],[-3.86,y,z],.014,STEEL)));
  SIDES.forEach(sd=>{ hook(-3.66,.62,sd*.75,-1,G); add(bx(.05,.11,.14,.01),G,-3.68,1.36,sd*1.6); add(bx(.012,.07,.07),TAIL,-3.71,1.36,sd*1.6); });
  for(let i=0;i<4;i++) add(bx(.05,.055,.5,.01),LINK,-3.67,1.0+i*.07,0); { const g=face(-3.66,1.2,.9,-HP,0); door(g,.5,.34,G); }

  runningGear({tz:1.395,tw:.58,pitch:.137,pads:true,wr:.375,wx:[2.42,1.54,.66,-.22,-1.1,-1.98],id:[3.14,.64,.25],sp:[-3.05,.66,.29],rr:[1.75,.2,-1.4],ry:.915,rin:.08,sag:.026,wm:W,bolts:10,ribs:8});
  SIDES.forEach(sd=>{ const z=sd*1.77;
    for(let i=0;i<4;i++){ const x=2.62-i*.72; add(bx(.7,.42,.045,.012),i%2?C:C,x,.86,z); bolts([[-.3,1.02],[.3,1.02],[-.3,.7],[.3,.7]].map(([k,y])=>[x+k,y,z+sd*.026]),'z',STEEL); fuse([at(bx(.6,.014,.01),x,.86,z+sd*.024)],P1); add(bx(.69,.11,.012),RUB,x,.6,z-sd*.005); }
    skirtRow([-.27,-1.03],.76,1.08,.42,z,sd,[C]); slat([-1.44,z],[-3.5,z],.56,1.04,9,5,G); [2.6,1.2,-.4,-1.5,-2.5,-3.4].forEach(x=>add(bx(.05,.04,.1),STEEL,x,1.075,sd*1.73)); });

  // =====================================================================
  // TURRET: flared lower flank, inward-leaning upper armour, long bustle
  // =====================================================================
  const T=group(-.8,DECK,0), YB=.12, YM=.6, RF=1.42;
  put(cy(1.24,1.27,.13,44),P1,0,.055,0,T); put(cy(1.2,1.2,.15,44),GAP,0,.06,0,T);
  const rb=[[1.95,.66],[1.2,1.44],[-2.3,1.44],[-2.5,1.2]], rm=[[2.1,.68],[1.2,1.66],[-2.36,1.66],[-2.66,1.34]], rt=[[1.12,.56],[.5,1.27],[-2.3,1.3],[-2.52,1.06]];
  frustum(ring(rb),ring(rm),YB,YM,C,T); frustum(ring(rm),ring(rt),YM,RF,C,T);
  const zU=y=>mix(1.66,1.285,(y-YM)/(RF-YM)), TU=Math.atan(.375/(RF-YM)), TL=-Math.atan(.22/(YM-YB));
  const up=(x,y,sd)=>face(x,y,sd*zU(y),outward(sd),TU,T), low=(x,y,sd)=>face(x,y,sd*mix(1.44,1.66,(y-YB)/(YM-YB)),outward(sd),TL,T);
  SIDES.forEach(sd=>{
    const J=(a,b)=>beam(a,b,.014,.014,P1,T); J([1.2,YM,sd*1.66],[-2.36,YM,sd*1.66]); J([2.1,YM,sd*.68],[1.2,YM,sd*1.66]); J([2.1,YM,sd*.68],[1.12,RF,sd*.56]); J([1.2,YM,sd*1.66],[.5,RF,sd*1.27]); J([-2.36,YM,sd*1.66],[-2.3,RF,sd*1.3]);
    // bolted armour modules on the leaning flank
    [.28,-.62,-1.52].forEach((x,i)=>{ const g=up(x,1.0,sd); add(bx(.86,.68,.05,.014),C,0,0,.02,g); bolts([-.37,0,.37].flatMap(k=>[[k,.29,.047],[k,-.29,.047]]),'z',STEEL,g); [-.18,.18].forEach(k=>put(tor(.032,.01,6,12),STEEL,k,.2,.05,g,0,HP)); });
    { const g=up(-2.14,1.0,sd); louvre(g,.26,.5,10,G); }
    // lower flank: lockers, access door
    { const a=low(-1.5,.36,sd); locker(a,.78,.38,.22,G); const b=low(-.66,.36,sd); locker(b,.78,.38,.22,E); const d=low(.12,.36,sd); door(d,.6,.38,C); const h=low(-2.1,.36,sd); door(h,.3,.36,G); }
    grab([.62,YM+.02,sd*1.655],[.98,YM+.02,sd*1.655],[0,0,sd*.05],STEEL,T);
    // front cheek plates and smoke tubes
    { const ry=HP-sd*Math.atan2(.9,.98), g=face(1.6,.36,sd*1.115,ry,-.17,T); add(bx(1.08,.4,.03,.01),C,0,0,.012,g); bolts([-.46,0,.46].flatMap(k=>[[k,.15,.03],[k,-.15,.03]]),'z',STEEL,g); }
    { const g=face(1.235,1.0,sd*1.045,HP-sd*Math.atan2(.9,.98),.767,T); add(bx(.7,.8,.03,.01),C,0,0,.008,g); bolts([-.31,0,.31].flatMap(k=>[[k,.35,.025],[k,-.35,.025]]),'z',STEEL,g); }
    smoke(1.2,.98,sd*1.13,sd*.75,4,2,G,T);
    [.4,-1.0,-2.2].forEach(x=>put(tor(.042,.013,6,14),STEEL,x,RF+.03,sd*1.2,T));
  });
  // gun: broad mantlet block, gaiter, sleeved 52-calibre tube
  const GN=group(1.7,.68,0,T);
  extrude([[-.5,-.5],[.3,-.44],[.5,-.24],[.5,.2],[.1,.5],[-.7,.62]],1.06,C,0,GN,.03); SIDES.forEach(k=>{ extrude([[-.3,-.5],[.24,-.46],[.3,.1],[-.2,.6]],.05,P1,k*.58,GN,.008); bolts([[.4,-.26],[.43,.06]].map(([x,y])=>[x,y,k*.532]),'z',STEEL,GN); });
  add(bx(.18,.54,.6,.06),CANV,.56,0,0,GN); [0,1,2].forEach(i=>add(bx(.012,.554,.614),CANV2,.51+i*.045,0,0,GN));
  howitzer(GN,.64,8.2,CS,{ev:.44,el:0,er:0,cr:1.35,bl:1.0,n:7,br:.165}); add(bx(1.05,.1,.34,.03),C,1.1,-.2,0,GN); add(bx(.12,.08,.1,.012),G,7.0,.15,0,GN);
  { const x=3.2, yb=glY(x), yc=DECK+.68; SIDES.forEach(sd=>{ add(bx(.18,.08,.1,.012),STEEL,x,yb+.03,sd*.38); beam([x,yb+.05,sd*.38],[x-.02,yc-.16,sd*.17],.07,.05,G); rod([x-.62,glY(x-.62)+.04,sd*.3],[x-.03,yb+.62,sd*.25],.018,STEEL); });
    add(bx(.09,.06,.52,.012),G,x,yb+.42,0); put(tor(.155,.028,8,24),G,x-.02,yc,0,undefined,0,HP); add(bx(.1,.07,.3,.012),G,x-.02,yc-.17,0); SIDES.forEach(sd=>put(cy(.014,.014,.14,8),STEEL,x-.02,yc,sd*.18,undefined,0,0,HP)); }
  // ---------- roof ----------
  { const R=group(.18,RF,.62,T); put(cy(.27,.29,.06,34),P1,0,.03,0,R); put(cy(.16,.2,.12,26),G,0,.1,0,R); add(bx(.34,.06,.4,.012),G,0,.18,0,R); [-.09,.09].forEach(k=>add(bx(.26,.2,.022),G,.02,.29,k-.03,R)); const MG=group(.02,.34,-.03,R); MG.rotation.z=.04; kord(MG,G,1);
    add(bx(.22,.2,.18,.016),G,.06,.31,-.23,R); add(bx(.012,.12,.12),GLASS,.175,.32,-.23,R); add(bx(.25,.012,.2),P1,.07,.415,-.23,R); }                   // remote machine-gun mount
  { const S=group(.12,RF,-.55,T); put(cy(.19,.21,.1,28),G,0,.05,0,S); put(cy(.15,.15,.08,26),STEEL,0,.13,0,S); add(bx(.3,.32,.32,.03),G,0,.32,0,S); add(bx(.012,.17,.17),GLASS,.156,.35,.03,S); add(bx(.012,.05,.05),GLASS,.156,.23,-.09,S); add(bx(.33,.014,.35),P1,.01,.487,0,S); }   // panoramic sight
  { const g=group(.72,RF-.03,-.1,T); add(bx(.4,.26,.34,.018),G,0,.13,0,g); add(bx(.012,.15,.24),GAP,.202,.15,0,g); add(bx(.012,.11,.17),GLASS,.207,.155,0,g); put(bx(.14,.012,.34),G,.25,.265,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.15,.19,.012),G,.26,.14,k*.19,g,0,-k*.25)); }
  panel(-.62,RF,.55,.76,.86,C,T); panel(-.62,RF,-.55,.76,.86,C,T); grille(-1.4,RF,.66,.5,.74,9,G,T); panel(-1.4,RF,-.6,.5,.86,C,T);
  put(cy(.24,.26,.05,30),P1,-1.4,RF+.02,-.6,T); put(lathe([[.21,0],[.21,.05],[.17,.09],[0,.11]],30),CS,-1.4,RF+.04,-.6,T);
  [[-.62,.55],[-.62,-.55]].forEach(([x,z])=>{ grab([x-.08,RF+.02,z],[x+.08,RF+.02,z],[0,.035,0],STEEL,T); fuse([-.25,.25].map(k=>at(cy(.017,.017,.12,10),x-.39,RF+.022,z+k,HP)),STEEL,T); });
  fuse([at(bx(.012,.01,2.5),-.18,RF+.002,0),at(bx(.012,.01,2.5),-1.06,RF+.002,0),at(bx(.012,.01,2.5),-1.74,RF+.002,0)],P1,T);
  put(cy(.07,.075,.05,20),PALE,-1.05,RF+.03,.02,T); [[.42,1.02],[-2.25,1.08]].forEach(([x,z])=>SIDES.forEach(k=>{ add(bx(.12,.09,.12,.012),G,x,RF+.045,k*z,T); put(cy(.034,.036,.03,14),GLASS,x+(x>0?.02:-.02),RF+.1,k*z,T); }));
  put(cy(.018,.025,.05,12),DARK,-2.3,RF+.02,-.3,T); put(cy(.01,.01,.4,8),STEEL,-2.3,RF+.22,-.3,T); put(cy(.026,.026,.07,12),DARK,-2.3,RF+.44,-.3,T); put(bx(.12,.01,.04),DARK,-2.3,RF+.5,-.3,T);
  whip(-2.12,RF-.01,-.95,1.8,T); whip(-2.12,RF-.01,.95,1.4,T); cable([[-2.12,RF+.012,-.9],[-2.0,RF+.012,-.6],[-2.25,RF+.012,-.34]],.008,RUB,T,14);
  add(bx(.44,.05,.66,.01),CANV,-2.06,RF+.02,.26,T); cloth(.48,.74,TEAM,-2.06,RF+.057,.26,T,.02,.003); [0,.52].forEach(z=>add(bx(.54,.008,.022),RUB,-2.06,RF+.069,z,T));
  // ---------- turret rear: ammunition port, basket with tarpaulin and crates ----------
  { const g=face(-2.6,.9,0,-HP,.17,T); door(g,.66,.44,C,-.2,.08); door(g,.5,.44,G,.62,.08); bolts(row(-1,1,12,k=>[k,.4,.02]),'z',STEEL,g); }
  { const X0=-2.6,X1=-3.0; rod([X1,.62,-1.15],[X1,.62,1.15],.014,STEEL,T); rod([X1,.3,-1.15],[X1,.3,1.15],.014,STEEL,T); rod([X1,.46,-1.15],[X1,.46,1.15],.009,STEEL,T); row(-1.15,1.15,7,z=>{ rod([X1,.3,z],[X1,.62,z],.01,STEEL,T); rod([X0+.1,.3,z],[X1,.3,z],.01,STEEL,T); }); SIDES.forEach(k=>rod([X0,.62,k*1.15],[X1,.62,k*1.15],.014,STEEL,T)); add(bx(.36,.012,2.3),P1,-2.8,.305,0,T);
    put(cy(.12,.12,1.2,16),CANV,-2.8,.43,-.45,T,HP); [-.9,-.45,0].forEach(z=>put(tor(.123,.008,5,18),RUB,-2.8,.43,z,T)); add(bx(.26,.2,.5,.012),E,-2.8,.41,.55,T); add(bx(.27,.014,.51),P1,-2.8,.515,.55,T); }
  drape([C,CS]);
}});
