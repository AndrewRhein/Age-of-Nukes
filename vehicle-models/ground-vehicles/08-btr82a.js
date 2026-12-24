// BTR-82A: 8x8 armoured personnel carrier with the one-man 30 mm turret.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'btr82a', nation:'Russia', name:'BTR-82A', role:'Wheeled armoured personnel carrier (8×8)', build(K){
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
  // plain protective green, fittings a shade apart
  const G = paint(0x525a3b), P1 = paint(0x4c5437), P2 = paint(0x474f34), W = paint(0x464e34), ALU = paint(0x4c5437,{flatShading:false});
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17,face-.055],[.165,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01),face-.047,Math.sin(a)*(rim*.72+.01)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]],28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112,face+.096,Math.sin(a)*.112); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158,face+.03,Math.sin(a)*.158); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; const p=(a,m)=>add(a,m,0,0,0,o);
    p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});

  // =====================================================================
  // HULL: 7.6 m boat-shaped hull, widest at the waist, sides leaning in to a narrow roof
  // =====================================================================
  const YB=.5, YW=1.25, YM=1.6, YR=1.95, fw=(YM-YW)/(YR-YW);
  const WAIST=[[-3.72,1.36],[2.72,1.42],[3.8,.8]], ROOFP=[[-3.5,.97],[2.28,1.0],[2.5,.8]], MIDP=[[-3.72+.22*fw,1.36-.39*fw],[2.72-.2*fw,1.42-.42*fw],[2.98,.86]];
  const ring=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  frustum(ring(WAIST),ring(MIDP),YW,YM,G); frustum(ring(MIDP),ring(ROOFP),YM,YR,G);
  frustum(ring([[-3.64,1.27],[2.68,1.33],[3.72,.76]]),ring(WAIST),1.14,YW,G);                         // waist underside
  frustum(ring([[-3.42,.72],[2.55,.72],[3.0,.5]]),ring([[-3.64,.82],[2.68,.82],[3.72,.72]]),YB,1.15,G); // tub between the wheels
  frustum(ring([[-.22,.8],[.36,.8]]),ring([[-.24,1.3],[.4,1.3]]),.66,1.15,G);                       // belly side between the second and third axles
  frustum(ring([[-3.3,.72],[-2.82,.72]]),ring([[-3.62,1.27],[-2.78,1.27]]),.78,1.15,G);
  frustum(ring([[2.96,.5],[3.02,.5]]),ring([[2.94,1.08],[3.45,.84]]),.72,1.15,G);
  const cl=v=>Math.max(0,Math.min(1,v)), zW=x=>1.36+.06*cl((x+3.72)/6.44), zR=x=>.97+.03*cl((x+3.5)/5.78), sZ=(x,y)=>zW(x)+(zR(x)-zW(x))*(y-YW)/(YR-YW), sA=Math.atan(.4/(YR-YW));
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(x,y)); g.rotation.x=-sd*sA; return g; };              // frame on the upper side: +y up the plate, sd*z outward
  const AG=Math.atan2(YM-YW,3.8-2.98), AW=Math.atan2(YR-YM,2.98-2.5);
  const front=(x,y,a)=>{ const g=group(x,y,0); g.rotation.z=-a; return g; };
  // welds
  fuse([at(bx(5.76,.012,.012),-.6,YR+.001,.985),at(bx(5.76,.012,.012),-.6,YR+.001,-.985),at(bx(.014,.012,1.6),2.5,YR,0),at(bx(.014,.014,1.7),2.98,YM+.002,0)],P1);
  SIDES.forEach(sd=>beam([-3.7,YW,sd*1.362],[2.7,YW,sd*1.422],.018,.018,P1));
  // ---------- wheels, axles, arms ----------
  const AX=[2.35,1.0,-.86,-2.21], WZ=1.205, WH=makeWheel({r:.56,w:.33,rim:.262,lugs:22,studs:14,wm:W});
  AX.forEach((x,i)=>SIDES.forEach(sd=>{ placeWheel(WH,x,sd*WZ,sd,undefined,0,(i+(sd>0?1:0))*HP);
    put(cy(.1,.12,.22,18),W,x,.56,sd*.97,undefined,HP); put(cy(.055,.055,.4,14),STEEL,x,.56,sd*.82,undefined,HP);
    beam([x,.47,sd*.96],[x-.02,.6,sd*.74],.07,.12,W); beam([x,.68,sd*.95],[x,.82,sd*.76],.05,.1,W); rod([x-.16,.55,sd*.95],[x-.16,1.12,sd*.88],.036,STEEL,undefined,14); rod([x-.16,.55,sd*.95],[x-.16,.82,sd*.915],.05,W,undefined,14); if(i<2) rod([x+.17,.56,sd*.95],[x+.17,1.12,sd*.88],.036,STEEL,undefined,14);
    // mud flap / arch lip over each wheel
    put(bx(1.14,.014,.36),DARK,x,1.145,sd*1.1); }));
  add(bx(5.4,.1,.3,.02),DARK,0,.47,0); AX.forEach(x=>add(bx(.4,.14,.4,.03),W,x,.47,0));
  // ---------- bow: folded trim vane, hooks, winch, lamps ----------
  const GF=front(3.39,YW+.175,AG);
  add(bx(.74,.022,1.5,.008),P1,-.02,.03,0,GF); fuse([-.6,-.3,0,.3,.6].map(z=>at(bx(.7,.02,.028),-.02,.049,z)).concat([at(bx(.03,.02,1.46),-.34,.049,0),at(bx(.03,.02,1.46),.3,.049,0)]),P1,GF); [-.55,0,.55].forEach(z=>put(cy(.017,.017,.16,10),STEEL,.36,.035,z,GF,HP)); SIDES.forEach(sd=>rod([-.3,.045,sd*.8],[.2,.045,sd*.77],.012,STEEL,GF));
  bolts(row(-.75,.75,10,z=>[-.42,.004,z]),'y',STEEL,GF,.011);
  SIDES.forEach(sd=>hook(3.6,1.02,sd*.5,1,P1)); add(bx(.1,.17,.3,.02),P1,3.55,1.02,0); add(bx(.012,.07,.2),GAP,3.602,1.02,0); fuse([-.1,.1].map(z=>at(cy(.014,.014,.1,8),3.605,1.02,z)),STEEL);
  put(bx(.02,.46,1.0,.006),P1,3.38,.835,0,undefined,0,0,-.88); bolts(row(-.42,.42,6,z=>[3.52,.985,z]),'x',STEEL);
  SIDES.forEach(sd=>{ // lamp clusters in wire guards on the bow shoulders
    light(3.12,1.72,sd*1.0,sd,P1,undefined,sd<0); add(bx(.16,.05,.16,.01),P1,3.09,1.565,sd*1.0); add(bx(.07,.05,.06,.01),P1,3.05,1.38,sd*1.24); add(bx(.012,.03,.045),LAMP,3.09,1.385,sd*1.24); });
  // bow quarter plates: weld edges, step rungs, bolt rows
  SIDES.forEach(sd=>{ beam([2.72,YW,sd*1.425],[2.51,YM,sd*1.217],.014,.014,P1); beam([2.51,YM,sd*1.217],[2.29,YR,sd*1.003],.014,.014,P1); beam([2.72,YW,sd*1.424],[3.8,YW,sd*.804],.016,.016,P1);
    [[2.93,1.36,1.215],[2.8,1.52,1.135]].forEach(([x,y,z])=>{ const p=[x+.09,y,sd*(z-.055)], q=[x-.09,y,sd*(z+.05)]; grab(p,q,[.03,.012,sd*.045],STEEL); }); });
  // ---------- windscreens with their armoured shutters propped open, periscope row above ----------
  const WS=front(2.74,YM+.175,AW), WL=Math.hypot(.48,.35);
  SIDES.forEach(sd=>{ const z=sd*.4; add(bx(.4,.012,.56,.004),P1,.0,.006,z,WS); add(bx(.31,.012,.46),GAP,.0,.012,z,WS); add(bx(.27,.012,.42),GLASS,.0,.016,z,WS); fuse([at(bx(.34,.03,.03),0,.016,z-.245),at(bx(.34,.03,.03),0,.016,z+.245),at(bx(.03,.03,.5),.17,.016,z),at(bx(.03,.03,.5),-.17,.016,z)],P1,WS); rod([.13,.034,z-.02],[-.08,.03,z+.12],.006,DARK,WS); rod([-.08,.036,z-.02],[-.08,.036,z+.2],.005,RUB,WS); 
    const sh=group(-.225,.03,z,WS); sh.rotation.z=1.0+AW; add(bx(.36,.018,.54,.006),G,.18,0,0,sh); fuse([at(bx(.3,.014,.03),.18,-.014,-.16),at(bx(.3,.014,.03),.18,-.014,.16)],P1,sh); put(cy(.017,.017,.5,10),STEEL,0,0,0,sh,HP); rod([-.1,.03,z+sd*.27],[-.08,.27,z+sd*.27],.008,STEEL,WS); });
  // ---------- roof ----------
  SIDES.forEach(sd=>{ hatch(1.98,YR,sd*.47,.25,G,undefined,PI); [-.55,0,.55].forEach(a=>scope(1.98+Math.cos(a)*.37,YR,sd*.47+Math.sin(a)*.37,a,P1,undefined,.14)); scope(1.98,YR,sd*.86,sd*HP,P1,undefined,.13);
    // square troop hatches behind the turret
    const x=-.72,z=sd*.46; add(bx(.7,.03,.62,.01),P1,x,YR+.012,z); add(bx(.64,.03,.56,.012),G,x,YR+.036,z); fuse([-.18,.18].map(k=>at(bx(.03,.014,.5),x+k,YR+.055,z)),P1); fuse([-.2,.2].map(k=>at(cy(.019,.019,.12,10),x+k,YR+.04,z+sd*.3,0,0,HP)),STEEL); grab([x-.07,YR+.05,z-sd*.18],[x+.07,YR+.05,z-sd*.18],[0,.03,0],STEEL); scope(-.28,YR,sd*.52,0,P1,undefined,.13);
    // engine deck: bolted covers, intake louvres
    grille(-1.62,YR,sd*.6,.5,.62,8,P1); panel(-2.24,YR,sd*.47,.62,.82,G); grille(-2.98,YR,sd*.47,.66,.84,11,P1); grab([-2.24,YR+.02,sd*.3-.07],[-2.24,YR+.02,sd*.3+.07],[0,.04,0],STEEL);
    [2.35,-1.2,-3.4].forEach((x,i)=>put(tor(.036,.011,6,14),STEEL,x,YR+.03,sd*.88,undefined,0,HP)); });
  put(cy(.055,.06,.03,18),P2,-1.62,YR+.015,0); put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P1,1.45,YR,0);
  put(lathe([[0,-.09],[.06,-.085],[.09,-.035],[.095,.035],[.09,.04]],22),P1,2.36,YR+.2,.62,undefined,0,0,-HP); put(cy(.085,.085,.012,22),DARK,2.392,YR+.2,.62,undefined,0,0,HP); add(bx(.05,.14,.05),STEEL,2.34,YR+.07,.62);
  whip(-1.22,YR,-.78,1.7); whip(1.55,YR,.86,1.4);
  put(cy(.085,.085,1.1,16),CANV,-1.22,YR+.1,.08,undefined,HP); [-.3,.08,.46].forEach(z=>put(tor(.088,.007,5,18),RUB,-1.22,YR+.1,z));
  // ---------- sides: two-part door, firing ports, stowage, cable, exhaust ----------
  SIDES.forEach(sd=>{ const D=side(.08,YW+.32,sd), o=sd;
    add(bx(.74,.58,.012),GAP,0,0,o*.004,D); add(bx(.71,.55,.03,.01),G,0,0,o*.014,D); fuse([at(bx(.03,.5,.014),-.24,0,o*.033),at(bx(.03,.5,.014),.24,0,o*.033),at(bx(.5,.03,.014),0,-.16,o*.033)],P1,D); fuse([-.18,.18].map(y=>at(cy(.02,.02,.12,10),.37,y,o*.03)),STEEL,D); grab([-.27,.0,o*.03],[-.27,.14,o*.03],[0,0,o*.03],STEEL,D); put(cy(.065,.075,.03,20),P1,.02,.06,o*.032,D,sd*HP); put(cy(.034,.034,.05,14),STEEL,.02,.06,o*.05,D,sd*HP); add(bx(.18,.06,.05,.01),P1,.02,.185,o*.03,D); add(bx(.13,.03,.01),GLASS,.02,.185,o*.058,D);
    // lower leaf that drops as a step
    { const a=Math.atan2(.5,.49), g=group(.07,.905,sd*1.052); g.rotation.x=sd*a; add(bx(.56,.52,.03,.008),G,0,0,o*.012,g); fuse([at(bx(.46,.03,.02),0,-.12,o*.03),at(bx(.46,.03,.02),0,.05,o*.03)],P1,g); grab([-.08,.16,o*.02],[.08,.16,o*.02],[0,0,o*.03],STEEL,g); }
    // round firing ports with vision blocks over them
    [1.62,1.06,-.66,-1.2].forEach(x=>{ const S=side(x,YW+.4,sd); put(cy(.07,.08,.03,20),P1,0,-.05,o*.012,S,sd*HP); put(cy(.034,.034,.05,14),STEEL,0,-.05,o*.03,S,sd*HP); add(bx(.19,.07,.05,.01),P1,0,.11,o*.012,S); add(bx(.13,.032,.01),GLASS,0,.11,o*.04,S); });
    // plate joints and bolt rows
    [2.0,.62,-.44,-1.6,-2.75].forEach(x=>add(bx(.012,.76,.008),P2,0,0,o*.003,side(x,YW+.35,sd)));
    { const S=side(-.5,YR-.05,sd); bolts(row(-2.7,2.6,26,x=>[x,0,o*.0]),'z',STEEL,S,.01); }
    [2.2,.85,-.95,-2.0].forEach(x=>grab([-.1,0,0],[.1,0,0],[0,0,o*.035],STEEL,side(x,YR-.1,sd)));
    // tow cable along the waist, pioneer tools on the left, bins at the back
    { const p=(x,y,k=.028)=>[x,y,sd*(sZ(x,y)+k)]; if(sd>0) towCable([p(-1.5,1.42),p(-1.9,1.35),p(-2.5,1.35),p(-3.0,1.36),p(-3.4,1.42)]); else { const S=side(-2.2,1.42,sd); rod([-.5,0,o*.03],[.35,0,o*.03],.016,WOOD,S); add(bx(.26,.19,.012),STEEL,.46,0,o*.03,S); rod([-.6,-.09,o*.03],[.4,-.09,o*.03],.012,STEEL,S); [-.35,.2].forEach(x=>add(bx(.03,.17,.04),STEEL,x,-.03,o*.02,S)); } [-1.75,-2.6,-3.2].forEach(x=>sd>0&&add(bx(.03,.06,.05),STEEL,0,0,o*.018,side(x,1.355,sd))); }
    { const S=side(-2.12,1.72,sd); add(bx(.78,.28,.13,.014),G,0,0,o*.06,S); add(bx(.8,.03,.145,.008),P1,0,.14,o*.062,S); fuse([-.26,.26].map(k=>at(bx(.03,.07,.014),k,.1,o*.13)),STEEL,S); fuse([at(bx(.68,.012,.008),0,-.05,o*.126),at(bx(.68,.012,.008),0,.03,o*.126)],G,S); }
    // exhaust silencer in a pierced shield on the rear quarter
    { const S=side(-3.06,1.72,sd); put(cy(.075,.075,.66,20),SOOT,0,0,o*.1,S,0,0,HP); put(cy(.045,.045,.16,16),SOOT,-.4,.0,o*.1,S,0,0,HP); put(cy(.034,.034,.012,16),GAP,-.482,0,o*.1,S,0,0,HP); add(bx(.62,.012,.16),P1,0,.1,o*.09,S); add(bx(.62,.17,.012),P1,0,.015,o*.186,S); for(let i=0;i<5;i++) add(bx(.075,.022,.006),GAP,-.24+i*.12,.05,o*.193,S); for(let i=0;i<5;i++) add(bx(.075,.022,.006),GAP,-.24+i*.12,-.01,o*.193,S); [-.28,.28].forEach(x=>add(bx(.03,.2,.18),P1,x,0,o*.09,S)); }
    // unit stripe painted along the waist, broken only by the door
    { const y=1.305; [[.5,2.62],[-3.62,-.34]].forEach(([a,b])=>{ const S=side((a+b)/2,y,sd); S.rotation.order='YXZ'; S.rotation.y=-sd*Math.atan(.06/6.44); add(bx(+(b-a).toFixed(3),.045,.01),TEAM,0,0,o*.004,S); }); }
    // mud flaps
    put(bx(.02,.3,.36),RUB,-2.84,.96,sd*1.13); put(bx(.02,.2,.34),RUB,3.0,1.06,sd*1.1); });
  // ---------- stern: water-jet door, lamps, ladder, hooks, spare can ----------
  const RA=Math.atan(.22/(YR-YW)), SF=group(-3.61,1.6,0); SF.rotation.z=-RA;
  [-1,1].forEach(sd=>{ add(bx(.03,.5,.86,.008),G,-.012,.02,sd*.47,SF); fuse([-.25,.25].map(z=>at(bx(.014,.44,.03),-.03,.02,sd*.47+z)),P1,SF); bolts([-.2,.24].flatMap(y=>row(-.38,.38,6,k=>[-.03,y,sd*.47+k])),'x',STEEL,SF,.01); put(cy(.02,.02,.16,10),STEEL,-.02,.28,sd*.47,SF,HP); grab([-.028,-.05,sd*.47-.08],[-.028,-.05,sd*.47+.08],[-.03,0,0],STEEL,SF);
    add(bx(.05,.09,.16,.01),P1,-.04,-.29,sd*1.12,SF); add(bx(.012,.055,.055),TAIL,-.07,-.29,sd*1.15,SF); add(bx(.012,.055,.055),LAMP,-.07,-.29,sd*1.08,SF); hook(-3.6,.98,sd*.62,-1,P1); [0,1].forEach(i=>add(bx(.1,.02,.22),STEEL,-3.72+i*.03,1.18+i*0-.0,sd*(.95+i*0))); });
  put(cy(.29,.29,.1,30),P2,-3.62,.93,0,undefined,0,0,HP); put(cy(.24,.24,.014,30),GAP,-3.675,.93,0,undefined,0,0,HP); fuse(row(-.18,.18,6,k=>at(bx(.014,+(2*Math.sqrt(.24*.24-k*k)).toFixed(3),.012),-3.684,.93,k)),STEEL); SIDES.forEach(sd=>put(bx(.02,.5,.26,.006),P1,-3.72,.93,sd*.4,undefined,0,sd*.5)); 
  put(cy(.07,.078,1.8,14),WOOD,-3.86,1.27,0,undefined,HP); [-.6,.6].forEach(z=>{ put(tor(.082,.007,5,18),STEEL,-3.86,1.27,z); add(bx(.16,.05,.05),STEEL,-3.76,1.2,z); });

  // =====================================================================
  // TURRET: one-man BPPU mount, faceted cone with the 30 mm cannon slung in front
  // =====================================================================
  const T=group(.72,YR,0), RF=.44;
  put(cy(.8,.82,.05,40),P1,0,.025,0,T); put(cy(.74,.74,.07,40),GAP,0,.035,0,T); bolts(Array.from({length:20},(_,i)=>[Math.cos(i*PI/10)*.78,.05,Math.sin(i*PI/10)*.78]),'y',STEEL,T,.01);
  frustum(ring([[-.66,.34],[-.34,.66],[.36,.7],[.72,.36]]),ring([[-.5,.26],[-.27,.46],[.26,.48],[.48,.27]]),.06,RF,G,T);
  // applique plates standing off the front quarters
  const L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  SIDES.forEach(sd=>{ [[[.76,.4],[.4,.74],[.55,.32],[.31,.53],.03,.97],[[.38,.745],[-.32,.7],[.29,.535],[-.25,.5],.02,.98]].forEach(([p,q,u,v,s,e])=>{ const f=([x,z])=>[x,z*sd], i=k=>[k[0]*.7,k[1]*.7], B0=L2(p,q,s),B1=L2(p,q,e),A0=L2(u,v,s),A1=L2(u,v,e); frustum([f(i(B0)),f(B0),f(B1),f(i(B1))],[f(i(A0)),f(A0),f(A1),f(i(A1))],.09,.36,G,T); bolts([[.12,.18],[.5,.18],[.88,.18],[.15,.85],[.85,.85]].map(([a,h])=>{ const c=L2(L2(B0,B1,a),L2(A0,A1,a),h); return [c[0],.09+.27*h+.004,c[1]*sd]; }),'y',STEEL,T,.011); });
    smoke(-.6,.24,sd*.42,PI-sd*.45,3,1,P1,T); put(tor(.034,.01,6,14),STEEL,.2,RF+.02,sd*.38,T); });
  const GN=group(.62,.24,.03,T);
  add(bx(.24,.28,.34,.025),G,.06,0,0,GN); add(bx(.14,.22,.26,.04),CANV,.22,0,0,GN); [0,1].forEach(i=>add(bx(.01,.232,.272),CANV2,.19+i*.05,0,0,GN));
  const tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  tube(.28,.72,.062,.052,P1); tube(.7,.76,.058,.058,STEEL); tube(.76,2.72,.03,.021,STEEL,0,0,16); tube(2.72,2.94,.036,.036,STEEL,0,0,16); fuse([0,1,2].map(i=>at(bx(.018,.055,.076),2.77+i*.05,0,0)),DARK,GN); [1.25,1.95].forEach(x=>tube(x-.02,x+.02,.034,.034,STEEL));
  fuse([rodAt(V(.72,.045,0),V(1.95,.04,0),.007,6),rodAt(V(.72,-.045,.02),V(1.95,-.04,0),.007,6)],STEEL,GN);
  tube(.2,.55,.024,.024,STEEL,-.01,.2,12); tube(.55,.86,.012,.011,STEEL,-.01,.2,10); tube(.84,.92,.018,.018,STEEL,-.01,.2,12); add(bx(.12,.12,.1,.012),P1,.16,-.01,.2,GN);
  { const g=group(.14,RF,-.24,T); add(bx(.4,.25,.28,.016),G,0,.125,0,g); add(bx(.012,.15,.19),GAP,.202,.135,0,g); add(bx(.012,.11,.14),GLASS,.207,.14,0,g); put(bx(.12,.01,.27),P1,.23,.246,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.14,.19,.012),P1,.25,.13,k*.155,g,0,-k*.3)); bolts([-.15,.15].flatMap(k=>[[k,.255,-.11],[k,.255,.11]]),'y',STEEL,g,.009); }
  hatch(-.17,RF,.08,.21,G,T,PI); [-.3,.4,1.2].forEach(a=>scope(-.17+Math.cos(a)*.32,RF-.005,.08+Math.sin(a)*.32,a,P1,T,.11)); add(bx(.2,.06,.14,.01),P1,.32,RF+.03,.14,T);
  put(cy(.018,.025,.05,12),DARK,-.42,RF+.02,-.14,T); put(cy(.009,.009,.3,8),STEEL,-.42,RF+.17,-.14,T); put(cy(.024,.024,.06,12),DARK,-.42,RF+.33,-.14,T);
  cloth(.42,.5,TEAM,-.72,YR+.064,-.46,undefined,0,.003); [-.9,-.54].forEach(x=>add(bx(.02,.008,.54),RUB,x,YR+.075,-.46));
}});
