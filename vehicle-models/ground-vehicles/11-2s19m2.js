// 2S19M2 Msta-S: 152 mm self-propelled howitzer. Slab-sided turret on a T-80 running gear.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'2s19m2', nation:'Russia', name:'2S19M2 Msta-S', role:'152 mm self-propelled howitzer', build(K){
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
  const G = paint(0x545d3a), GS = paint(0x545d3a,{flatShading:false}), E = paint(0x4e5736), P1 = paint(0x49522f), W = paint(0x4a5236);
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];

  // =====================================================================
  // HULL: 7 m tub, long shallow glacis, sponsons carried out over the tracks
  // =====================================================================
  const DECK=1.5, GX=2.05, SL=.4, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL;
  extrude([[-3.4,.68],[-3.24,.47],[2.76,.47],[3.36,.9],[3.38,.95],[2.1,1.46],[-3.42,1.46]],2.16,G,0,undefined,.012);
  extrude([[-3.44,1.07],[3.1,1.07],[GX,DECK],[-3.44,DECK]],3.38,G,0,undefined,.012);
  SIDES.forEach(sd=>{
    extrude([[3.02,1.09],[3.3,1.04],[3.47,.93],[3.48,.94],[3.32,1.058],[3.02,1.11]],.68,G,sd*1.39,undefined,0);        // front mudguard
    put(bx(.02,.3,.6),RUB,3.46,.8,sd*1.4,undefined,0,0,.12); put(bx(.02,.42,.6),RUB,-3.46,.88,sd*1.4); bolts(row(1.14,1.66,6,z=>[-3.452,1.12,sd*z]),'x',STEEL);
    add(bx(6.4,.03,.02),G,-.3,1.1,sd*1.7); add(bx(5.4,.012,.014),P1,-.7,DECK,sd*1.685);
    [2.4,1.2,0,-1.2,-2.4].forEach(x=>add(bx(.02,.12,.34),P1,x,1.02,sd*1.52));
  });
  fuse([at(bx(.014,.012,3.3),GX,DECK+.002,0),at(bx(.014,.014,2.1),3.375,.945,0),at(bx(.012,.012,3.3),-2.62,DECK+.002,0)],P1);
  // dozer blade folded under the nose, with its rams
  put(bx(.03,.44,2.5,.01),G,3.26,.69,0,undefined,0,0,-.86); put(bx(.05,.05,2.52),STEEL,3.09,.545,0,undefined,0,0,-.86); [-1.0,-.5,0,.5,1.0].forEach(z=>put(bx(.05,.38,.04),P1,3.29,.68,z,undefined,0,0,-.86));
  SIDES.forEach(sd=>{ rod([2.7,.62,sd*.6],[3.2,.7,sd*.6],.04,STEEL,undefined,12); hook(3.4,.95,sd*.78,1,P1); });
  // glacis: weld-on strips, spare links, splash board
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  SIDES.forEach(sd=>{ put(bx(.022,.075,.86),G,.5,.035,sd*.38,GL,0,sd*.32); light(2.98,glY(2.98)+.2,sd*1.36,sd,G,undefined,sd<0); add(bx(.06,.06,.07,.01),P1,3.06,glY(3.06)+.05,sd*1.12); add(bx(.012,.035,.05),LAMP,3.094,glY(3.06)+.055,sd*1.12);
    [0,1,2].forEach(i=>{ const z=sd*(.68+i*.16); add(bx(.5,.045,.137,.012),LINK,1.0,.03,z,GL); fuse([at(bx(.44,.02,.03),1.0,.056,z-.03),at(bx(.44,.02,.03),1.0,.056,z+.03)],LINK,GL); }); add(bx(.03,.03,.52),STEEL,1.0,.07,sd*.84,GL);
    grab([.18,.0,sd*1.2],[.18,.0,sd*1.4],[0,.05,0],STEEL,GL); });
  bolts(row(-1.5,1.5,14,z=>[.06,.004,z]),'y',STEEL,GL,.011);
  // driver, centre front
  hatch(1.75,DECK-.005,0,.26,G,undefined,PI*.5); [-.45,0,.45].forEach(a=>scope(1.72+Math.cos(a)*.4,DECK-.01-(a?0:.02),Math.sin(a)*.42,a,G,undefined,.15));
  // hull roof ahead of the turret and engine deck behind it
  SIDES.forEach(sd=>{ panel(1.72,DECK,sd*.86,.44,.52,G); put(cy(.06,.065,.03,18),P1,1.66,DECK+.035,sd*1.32); put(tor(.04,.012,6,14),STEEL,1.95,DECK+.03,sd*1.55,undefined,0,HP); put(tor(.04,.012,6,14),STEEL,-3.34,DECK+.03,sd*1.52,undefined,0,HP);
    panel(-2.98,DECK,sd*1.4,.6,.4,G); });
  grille(-3.02,DECK,0,.68,2.2,14,G);
  tools(1.1,DECK+.0,1.64,0);
  // exhaust outlet, left sponson
  { const g=face(-2.35,1.29,-1.69,PI,0); add(bx(.66,.26,.1,.014),G,0,0,.05,g); add(bx(.58,.19,.02),SOOT,0,0,.1,g); for(let i=0;i<7;i++) put(bx(.02,.19,.05),SOOT,-.25+i*.083,0,.11,g,0,.5); add(bx(.74,.02,.13),SOOT,0,.14,.06,g); }
  // stowage lockers let into the sponsons, hull numbers left off
  SIDES.forEach(sd=>{ (sd>0?[1.2,.1,-1.0,-2.1]:[1.2,.1,-1.0]).forEach(x=>{ const g=face(x,1.295,sd*1.69,outward(sd),0); add(bx(.86,.27,.008),GAP,0,0,.002,g); add(bx(.84,.25,.02,.006),G,0,0,.01,g); fuse([-.28,.28].map(k=>at(bx(.03,.06,.014),k,-.07,.024)),STEEL,g); fuse([-.3,.3].map(k=>at(cy(.011,.011,.1,8),k,.125,.022,0,0,HP)),STEEL,g); add(bx(.7,.012,.008),G,0,.01,.022,g); }); 
    // recognition stripe along the sponson foot
    add(bx(6.05,.05,.03),TEAM,-.36,1.14,sd*1.703); });
  // rear plate: log, hooks, lamps, spare links
  put(cy(.1,.108,2.8,14),WOOD,-3.58,.98,0,undefined,HP); [-1,1].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-3.58,.98,z); add(bx(.14,.05,.05),STEEL,-3.47,.9,z); });
  SIDES.forEach(sd=>{ hook(-3.44,.7,sd*.75,-1,G); add(bx(.05,.11,.2,.01),G,-3.46,1.34,sd*1.5); add(bx(.012,.07,.07),TAIL,-3.49,1.34,sd*1.54); add(bx(.012,.05,.05),LAMP,-3.49,1.34,sd*1.45); });
  [-.36,.36].forEach(z=>{ const g=face(-3.44,1.3,z,-HP,0); door(g,.62,.26,G); }); bolts(row(-1.05,1.05,12,z=>[-3.45,1.12,z]),'x',STEEL); add(bx(.16,.12,.2,.02),STEEL,-3.46,.66,0); 

  // ---------- running gear and skirts ----------
  runningGear({tz:1.395,tw:.58,pitch:.164,pads:true,wr:.335,wx:[2.36,1.5,.6,-.3,-1.2,-2.1],id:[3.0,.6,.24],sp:[-3.02,.64,.28],rr:[1.95,1.05,.1,-.85,-1.8],ry:.9,rin:.12,sag:.02,wm:W,bolts:12,ribs:10});
  SIDES.forEach(sd=>{ skirtRow([2.33,1.44,.55,-.34,-1.23,-2.12,-3.01],.89,1.09,.36,sd*1.755,sd,[G,G,E]); [2.6,1,-.6,-2.2].forEach(x=>add(bx(.05,.04,.09),STEEL,x,1.085,sd*1.73)); });

  // =====================================================================
  // TURRET: tall welded box with a sloped upper brow, ring centre behind mid hull
  // =====================================================================
  const T=group(-.6,DECK,0), YB=.12, YM=.72, RF=1.32, ZL=1.56, ZT=1.49, TA=Math.atan((ZL-ZT)/(RF-YM));
  put(cy(1.24,1.27,.13,44),P1,0,.055,0,T); put(cy(1.2,1.2,.15,44),GAP,0,.06,0,T);
  const rb=[[1.78,.62],[1.12,ZL],[-1.98,ZL],[-2.16,1.38]], rm=[[1.72,.62],[1.05,ZL],[-1.98,ZL],[-2.16,1.38]], rt=[[1.12,.6],[.55,ZT],[-1.96,ZT],[-2.12,1.33]];
  frustum(ring(rb),ring(rm),YB,YM,G,T); frustum(ring(rm),ring(rt),YM,RF,G,T);
  // welds along the brow, roof edge and corners
  SIDES.forEach(sd=>{ beam([1.05,YM,sd*ZL],[-1.98,YM,sd*ZL],.014,.014,P1,T); beam([1.72,YM,sd*.62],[1.05,YM,sd*ZL],.014,.014,P1,T); beam([1.72,YM,sd*.62],[1.12,RF,sd*.6],.014,.014,P1,T); beam([1.05,YM,sd*ZL],[.55,RF,sd*ZT],.014,.014,P1,T); beam([.55,RF,sd*ZT],[-1.96,RF,sd*ZT],.012,.012,P1,T); });
  const side=(x,y,sd)=>face(x,y,sd*(y<YM?ZL:ZL-(ZL-ZT)*(y-YM)/(RF-YM)),outward(sd),y<YM?0:TA,T);
  SIDES.forEach(sd=>{
    // crew door in a raised coaming, step and rails
    { const g=face(-.1,.7,sd*(ZL-.03),outward(sd),0,T); add(bx(.92,.98,.07,.012),G,0,0,.03,g); const d=group(0,0,.066,g); door(d,.78,.84,G); add(bx(.2,.07,.05,.01),P1,.02,.28,.045,d); add(bx(.14,.035,.01),GLASS,.02,.28,.073,d); put(cy(.05,.058,.03,18),P1,.02,.12,.04,d,HP); grab([-.52,-.25,-.02],[-.52,.25,-.02],[0,0,.06],STEEL,d); add(bx(.3,.02,.12),STEEL,0,-.44,.06,d); }
    // rear service door and louvred bay
    { const g=side(-1.0,.42,sd); door(g,.62,.46,G); const h=side(-1.62,.42,sd); sd<0?louvre(h,.44,.44,9,G):door(h,.44,.46,G); }
    // lockers on the upper flank
    { const g=side(-1.14,1.03,sd); locker(g,.66,.36,.2,G,.0,0); const h=side(-1.72,1.03,sd); locker(h,.42,.36,.2,E,0,0); }
    // tow cable slung along the lower edge
    { const z=sd*(ZL+.03); cable([[.95,.2,z],[.5,.185,z],[-.3,.155,z+sd*.0],[-1.1,.16,z],[-1.8,.2,z]],.017,ROPE,T,40); [[.95,.2],[-1.8,.2]].forEach(([x,y])=>put(tor(.05,.015,6,14),STEEL,x,y,z,T)); [.45,-.35,-1.1,-1.55].forEach(x=>add(bx(.03,.06,.06),STEEL,x,.17,sd*(ZL+.02),T)); }
    // upper hand rail and lifting eyes
    { const g=side(-.05,1.25,sd); grab([-.35,0,0],[.35,0,0],[0,0,.05],STEEL,g); [.42,-1.2,-1.9].forEach(x=>put(tor(.042,.013,6,14),STEEL,x,RF+.03,sd*1.4,T)); }
    // front cheek: bolted plate and smoke tubes on a bracket
    { const ry=HP-sd*Math.atan2(1.72-1.05,ZL-.62), g=face(1.425,.42,sd*1.1,ry,.055,T); add(bx(.86,.5,.03,.01),G,0,0,.012,g); bolts([-.38,0,.38].flatMap(k=>[[k,.2,.03],[k,-.2,.03]]),'z',STEEL,g); }
    smoke(1.2,.83,sd*1.21,sd*.72,3,2,G,T);
  });
  // gun: hooded mantlet, canvas gaiter, 47-calibre ordnance with travel lock on the glacis
  const GN=group(1.5,.72,0,T);
  extrude([[-.3,-.46],[.3,-.42],[.46,-.24],[.46,.2],[.2,.44],[-.42,.5]],1.02,G,0,GN,.03);
  SIDES.forEach(k=>{ extrude([[-.1,-.5],[.24,-.48],[.24,.3],[-.1,.52]],.05,P1,k*.56,GN,.008); bolts([[.36,-.3],[.4,0]].map(([x,y])=>[x,y,k*.505]),'z',STEEL,GN); });
  add(bx(.16,.5,.56,.06),CANV,.52,0,0,GN); [0,1,2].forEach(i=>add(bx(.012,.514,.574),CANV2,.47+i*.045,0,0,GN));
  howitzer(GN,.58,7.24,GS,{ev:.44,el:.8,er:.185,cr:1.15,bl:.78,n:5,br:.18});
  { const x=3.02, yb=glY(x), yc=DECK+.72; SIDES.forEach(sd=>{ add(bx(.18,.08,.1,.012),STEEL,x,yb+.03,sd*.36); beam([x,yb+.05,sd*.36],[x-.02,yc-.16,sd*.17],.07,.05,G); rod([x-.62,glY(x-.62)+.03,sd*.3],[x-.03,yb+.62,sd*.24],.018,STEEL); });
    add(bx(.09,.06,.5,.012),G,x,yb+.42,0); put(tor(.155,.028,8,24),G,x-.02,yc,0,undefined,0,HP); add(bx(.1,.07,.3,.012),G,x-.02,yc-.17,0); SIDES.forEach(sd=>put(cy(.014,.014,.14,8),STEEL,x-.02,yc+.0,sd*.18,undefined,0,0,HP)); }
  // ---------- roof ----------
  // commander's cupola with the remote 12.7 mm mount, right
  { const C=group(.2,RF,.72,T); put(cy(.4,.43,.12,34),G,0,.06,0,C); hatch(0,.115,0,.28,G,C,PI); for(let i=0;i<7;i++){ const a=-1.35+i*.45; scope(Math.cos(a)*.37,.1,Math.sin(a)*.37,a,G,C,.12); }
    put(cy(.05,.07,.2,18),STEEL,.32,.22,-.32,C); add(bx(.26,.05,.2,.01),G,.32,.34,-.32,C); [-.075,.075].forEach(k=>add(bx(.2,.14,.02),G,.32,.41,-.32+k,C)); const MG=group(.34,.47,-.32,C); MG.rotation.z=.04; kord(MG,G,1); add(bx(.16,.1,.1,.012),G,.1,.03,-.12,MG); put(cy(.03,.03,.012,14),GLASS,.186,.03,-.12,MG,0,0,HP); }
  // gunner: hatch, direct-fire sight in an armoured box, panoramic laying sight
  hatch(-.02,RF,-.8,.27,G,T,PI); [-.5,.05,.6].forEach(a=>scope(-.02+Math.cos(a)*.38,RF,-.8+Math.sin(a)*.38,a,G,T,.13));
  { const g=group(.68,RF-.04,-.98,T); add(bx(.44,.38,.36,.018),G,0,.19,0,g); add(bx(.012,.22,.26),GAP,.222,.22,0,g); add(bx(.012,.16,.18),GLASS,.228,.23,0,g); put(bx(.16,.012,.36),G,.28,.385,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.17,.26,.012),G,.29,.21,k*.2,g,0,-k*.25)); bolts([-.17,.17].flatMap(k=>[[k,.385,-.14],[k,.385,.14]]),'y',STEEL,g,.01); }
  { const g=group(.62,RF-.02,-.42,T); put(cy(.13,.15,.12,26),G,0,.06,0,g); put(cy(.1,.1,.18,24),P1,0,.2,0,g); put(lathe([[.1,0],[.1,.02],[.07,.06],[0,.075]],24),G,0,.29,0,g); add(bx(.012,.09,.1),GLASS,.1,.21,0,g); }
  // fan housing: shallow dome on a flanged ring
  put(cy(.42,.44,.04,40),P1,-.86,RF+.018,-.1,T); put(lathe([[.38,0],[.38,.07],[.35,.11],[.22,.155],[0,.17]],40),GS,-.86,RF+.03,-.1,T); bolts(Array.from({length:16},(_,i)=>[-.86+Math.cos(i*PI/8)*.4,RF+.045,-.1+Math.sin(i*PI/8)*.4]),'y',STEEL,T,.011);
  // loader's hatch, filter housing, bolted roof plates, louvres
  hatch(-.92,RF,.92,.27,G,T,PI); scope(-.5,RF,.98,0,G,T,.14); panel(-.86,RF,-.98,.7,.62,G,T);
  add(bx(.56,.2,.52,.02),G,-1.72,RF+.1,-.3,T); { const g=face(-1.44,RF+.1,-.3,HP,0,T); louvre(g,.38,.12,4,G); } add(bx(.58,.016,.54),P1,-1.72,RF+.205,-.3,T);
  grille(-1.7,RF,1.08,.42,.5,8,G,T); grille(-1.7,RF,-1.06,.42,.5,8,G,T);
  fuse([at(bx(.012,.01,2.9),-.38,RF+.002,0),at(bx(.012,.01,2.9),-1.34,RF+.002,0),at(bx(1.9,.01,.012),-1.0,RF+.002,.52)],P1,T);
  put(cy(.07,.075,.05,20),PALE,-1.2,RF+.03,.18,T); put(cy(.018,.025,.05,12),DARK,-2.0,RF+.02,.72,T); put(cy(.01,.01,.36,8),STEEL,-2.0,RF+.2,.72,T); put(cy(.026,.026,.07,12),DARK,-2.0,RF+.4,.72,T);
  whip(-2.0,RF-.01,-1.36,1.7,T); whip(-2.0,RF-.01,1.36,1.4,T); cable([[-2.0,RF+.012,1.3],[-1.9,RF+.012,.9],[-1.98,RF+.012,.74]],.008,RUB,T,14);
  put(cy(.085,.085,1.1,14),CANV,-1.38,RF+.1,-.9,T,HP); [-1.25,-.9,-.55].forEach(z=>put(tor(.088,.007,5,16),RUB,-1.38,RF+.1,z,T)); add(bx(.05,.03,.9),P1,-1.38,RF+.012,-.9,T);
  add(bx(.46,.05,.66,.01),CANV,-1.64,RF+.02,.45,T); cloth(.5,.72,TEAM,-1.64,RF+.057,.45,T,.02,.003); [.2,.7].forEach(z=>add(bx(.56,.008,.022),RUB,-1.64,RF+.069,z,T));
  // ---------- turret rear: loading hatch with the folded conveyor, bin, door, rail ----------
  { const g=face(-2.15,.72,0,-HP,.0,T);                                             // local x = towards vehicle right... -z world
    door(g,.7,.86,G,-.05,0); add(bx(.44,.34,.02,.006),P1,-.82,-.32,.012,g);
    locker(g,.72,.5,.3,G,.92,.12); locker(g,.72,.26,.26,E,.92,-.32);
    // conveyor: two channel rails, rollers, chain guard
    [-.17,.17].forEach(k=>add(bx(.035,1.14,.08,.006),STEEL,-.86+k,.02,.2,g)); for(let i=0;i<11;i++) put(cy(.018,.018,.32,10),LINK,-.86,-.5+i*.104,.215,g,0,0,HP); [-.45,.5].forEach(y=>[-.17,.17].forEach(k=>add(bx(.03,.05,.2),STEEL,-.86+k,y,.1,g))); add(bx(.4,.12,.14,.014),G,-.86,.62,.2,g); put(cy(.05,.05,.12,16),STEEL,-.62,.62,.2,g,0,0,HP);
    rod([-1.3,.52,.1],[1.3,.52,.1],.013,STEEL,g); [-1.3,-.45,.35,1.3].forEach(x=>rod([x,.52,-.02],[x,.52,.1],.011,STEEL,g)); }
}});
