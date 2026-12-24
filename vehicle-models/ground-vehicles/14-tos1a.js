// TOS-1A Solntsepyok: 24-tube 220 mm thermobaric launcher on a T-72 hull. Armoured pack of three rows of eight, laid forward for travel.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'tos1a', nation:'Russia', name:'TOS-1A Solntsepyok', role:'Heavy thermobaric rocket launcher on a tank chassis', build(K){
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
  // hand-sprayed disruptive paint: the kit's blotches softened by resampling; drape() lays it over the whole vehicle in metres
  function softCamo(cols,scale,seed){ const t=K.camoTex(cols,scale,seed), s=document.createElement('canvas'), n=t.image.width; s.width=s.height=72; const a=s.getContext('2d'), b=t.image.getContext('2d'); a.imageSmoothingQuality='high'; a.drawImage(t.image,0,0,72,72); b.imageSmoothingEnabled=true; b.imageSmoothingQuality='high'; b.drawImage(s,0,0,n,n); t.needsUpdate=true; return [true,false].map(flatShading=>{ const m=paint(0xffffff,{map:t,flatShading}); m.color.setRGB(1,1,1); return m; }); }
  function drape(mts){ const root=K.root; root.updateMatrixWorld(true); const v=V(0,0,0), nv=V(0,0,0), nm=new THREE.Matrix3(); root.traverse(o=>{ if(!o.isMesh||!mts.includes(o.material)) return; const g=o.geometry=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, N=g.attributes.normal, u=new Float32Array(p.count*2); nm.getNormalMatrix(o.matrixWorld);
    for(let i=0;i<p.count;i++){ v.fromBufferAttribute(p,i).applyMatrix4(o.matrixWorld); u[i*2]=v.x+v.y*.35; u[i*2+1]=v.y*1.0+(v.z>0?1:-1)*Math.abs(v.z); } g.setAttribute('uv',new THREE.BufferAttribute(u,2)); }); }
  const [C,CS] = softCamo(['#565f3c','#5e5b42','#3c3f2c'],1.25,23);
  const G = paint(0x545d3a), GS = paint(0x4f5937,{flatShading:false}), E = paint(0x4d5636), P1 = paint(0x474f2f), W = paint(0x4a5236);
  const ring = a => [...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];

  // =====================================================================
  // HULL (T-72): 22 degree glacis, fenders with bins on the left and fuel cells on the right
  // =====================================================================
  const DECK=1.40, GX=2.18, SL=.4, GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL;
  extrude([[-3.33,.66],[-3.2,.49],[2.72,.49],[3.34,.9],[3.34,.925],[2.2,1.375],[-3.33,1.375]],2.16,C,0,undefined,.012);
  extrude([[-3.34,1.06],[3.03,1.06],[GX,DECK],[-3.34,DECK]],2.62,C,0,undefined,.01);
  SIDES.forEach(sd=>{
    extrude([[-3.42,1.1],[3.0,1.1],[3.0,1.114],[-3.42,1.114]],.5,C,sd*1.53,undefined,0);
    extrude([[2.98,1.1],[3.3,1.045],[3.43,.96],[3.44,.97],[3.3,1.06],[2.98,1.114]],.68,C,sd*1.44,undefined,0);
    add(bx(6.42,.035,.012),G,-.21,1.095,sd*1.778); [2.6,1.3,0,-1.3,-2.6].forEach(x=>add(bx(.02,.1,.4),G,x,1.05,sd*1.5));
    put(bx(.02,.32,.62),RUB,3.43,.82,sd*1.43,undefined,0,0,.12); put(bx(.02,.4,.6),RUB,-3.42,.9,sd*1.42); bolts(row(1.16,1.7,6,z=>[3.44,.95,sd*z]),'x',STEEL);
  });
  fuse([at(bx(.014,.012,2.6),GX,DECK+.002,0),at(bx(.014,.014,2.14),3.35,.915,0),at(bx(5.4,.012,.014),-.55,DECK,1.31),at(bx(5.4,.012,.014),-.55,DECK,-1.31)],P1);
  put(bx(.03,.42,2.08,.01),G,3.2,.7,0,undefined,0,0,-.98); put(bx(.05,.05,2.1),STEEL,3.02,.575,0,undefined,0,0,-.98); [-.7,0,.7].forEach(z=>put(bx(.05,.36,.05),P1,3.225,.69,z,undefined,0,0,-.98)); [-.78,.78].forEach(z=>hook(3.38,.94,z,1,G));
  hatch(1.82,DECK-.005,0,.27,G,undefined,PI*.75); put(bx(.2,.1,.4,.02),G,2.27,DECK-.01,0,undefined,0,0,-GA*.6); put(bx(.015,.055,.32),GLASS,2.375,DECK-.035,0,undefined,0,0,-GA*.6);
  const GL=group(GX,DECK,0); GL.rotation.z=-GA;
  SIDES.forEach(sd=>light(2.86,glY(2.86)+.19,sd*1.13,sd,G,undefined,sd<0));
  // Kontakt bricks over the glacis
  [[.3,.27],[.59,.27],[.88,.27],[1.13,.2]].forEach(([x,l],r)=>[-1.02,-.68,-.34,0,.34,.68,1.02].forEach((z,i)=>{ if((r===0&&Math.abs(z)<.4)||(r>=2&&Math.abs(z)>1&&r===2)) return; add(bx(l,.075,.318,.012),(r*3+i)%5?G:E,x,.042,z,GL); bolts([[x,.082,z-.12],[x,.082,z+.12]],'y',STEEL,GL,.011); }));
  // engine deck
  panel(-1.32,DECK,-.62,.72,.92,C); panel(-1.32,DECK,.5,.72,1.1,C); grille(-2.06,DECK,0,.5,2.1,11,G); grille(-2.9,DECK,0,.62,2.1,13,G); panel(-2.48,DECK,-.55,.26,.95,C); panel(-2.48,DECK,.55,.26,.95,C);
  [[-1.2,-.7],[-1.45,.75],[-1.2,.25]].forEach(([x,z])=>put(cy(.07,.075,.03,18),G,x,DECK+.03,z)); [[-1.55,-.35],[-1.55,.3]].forEach(([x,z])=>grab([x,DECK+.02,z-.07],[x,DECK+.02,z+.07],[0,.04,0],STEEL)); [[-.8,-1.2],[-.8,1.2],[-3.26,-1.2],[-3.26,1.2]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,z,undefined,0,HP));
  add(bx(.62,.24,.42,.02),G,-2.1,1.235,-1.52); add(bx(.54,.17,.02),SOOT,-2.1,1.235,-1.735); for(let i=0;i<7;i++) put(bx(.02,.17,.035),SOOT,-2.34+i*.08,1.235,-1.745,undefined,0,.5); add(bx(.6,.008,.4),SOOT,-2.1,1.358,-1.52); for(let i=0;i<6;i++) add(bx(.02,.02,.38),SOOT,-2.33+i*.092,1.365,-1.52);
  [[2.18,.8],[1.3,.86],[.38,.86],[-.52,.84],[-1.34,.7],[-2.86,.78]].forEach(([x,l],i)=>bin(x,1.114,-1.53,l,i>4?.21:.225,.37,-1,C));
  [[2.02,.9],[1.06,.94],[.08,.94],[-.9,.94]].forEach(([x,l])=>cell(x,1.114,1.53,l,.225,.37,1,C)); bin(-1.86,1.114,1.53,.86,.23,.37,1,C); bin(-2.8,1.114,1.53,.86,.2,.37,1,G);
  cable([[2.55,1.2,1.335],[1.5,1.38,1.33],[-1.3,1.38,1.33],[-1.42,1.2,1.33]],.013,STEEL,undefined,30); tools(2.72,1.115,1.52,.03);
  SIDES.forEach(sd=>{ towCable([[2.35,1.37,sd*1.2],[1.6,1.418,sd*1.24],[.7,1.418,sd*1.27],[-.4,1.418,sd*1.27],[-1.6,1.418,sd*1.24],[-2.6,1.425,sd*1.25],[-3.2,1.42,sd*1.2]]); [1.5,.2,-1.6,-2.55].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.012,sd*1.255)); });
  // rear plate: unditching log, lamps and the two folded stabilising jacks
  put(cy(.1,.108,1.7,14),WOOD,-3.47,1.22,0,undefined,HP); [-.6,.6].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-3.47,1.22,z); add(bx(.14,.05,.05),STEEL,-3.38,1.15,z); });
  SIDES.forEach(sd=>{ const z=sd*1.02; add(bx(.18,.6,.3,.02),G,-3.42,1.0,z); beam([-3.46,1.26,z],[-3.86,1.18,z],.13,.14,G); put(cy(.075,.075,.62,20),GS,-3.86,.98,z); put(cy(.09,.09,.05,20),STEEL,-3.86,1.29,z); put(cy(.05,.05,.12,16),STEEL,-3.86,.62,z); put(lathe([[0,0],[.15,0],[.16,.02],[.15,.035],[.06,.06],[0,.06]],24),G,-3.86,.5,z); rod([-3.5,.8,z+.05],[-3.84,1.12,z+.09],.03,STEEL,undefined,12); cable([[-3.5,1.2,z-.08],[-3.66,1.34,z-.09],[-3.82,1.26,z-.05]],.011,RUB,undefined,14);
    add(bx(.05,.1,.12,.01),G,-3.36,1.24,sd*1.24); add(bx(.012,.06,.08),TAIL,-3.392,1.24,sd*1.24); hook(-3.37,.6,sd*.62,-1,G); });
  for(let i=0;i<4;i++) add(bx(.05,.055,.5,.01),LINK,-3.36,.8+i*.07,0); bolts(row(-.8,.8,9,z=>[-3.345,1.34,z]),'x',STEEL);
  runningGear({tz:1.395,tw:.58,pitch:.137,pads:true,wr:.375,wx:[2.2,1.36,.5,-.36,-1.22,-2.07],id:[2.98,.62,.25],sp:[-2.92,.66,.29],rr:[1.55,.05,-1.5],ry:.915,rin:.08,sag:.028,wm:W,bolts:10,ribs:8});
  // rubberised skirts with two light armour panels forward
  SIDES.forEach(sd=>{ const z=sd*1.785; for(let i=0;i<9;i++){ const x=2.62-i*.7; add(bx(.685,.5,.022,.006),C,x,.83,z); add(bx(.67,.1,.014),RUB,x,.54,z-sd*.004); fuse([-.22,.22].map(k=>at(bx(.02,.44,.012),x+k,.83,z+sd*.014)),C); bolts(row(-.29,.29,4,v=>[x+v,1.04,z+sd*.016]),'z',STEEL); put(cy(.014,.014,.2,8),STEEL,x,1.082,z+sd*.012,undefined,0,0,HP); }
    add(bx(6.3,.05,.012),TEAM,-.2,1.096,sd*1.8); });

  // =====================================================================
  // TURNTABLE: low plinth, trunnion cheeks, operators' sight housing behind the pack
  // =====================================================================
  const T=group(.12,DECK,0), PF=.3;
  put(cy(1.14,1.16,.07,44),P1,0,.03,0,T); put(cy(1.1,1.1,.09,44),GAP,0,.04,0,T); bolts(Array.from({length:28},(_,i)=>[Math.cos(i*PI/14)*1.13,.068,Math.sin(i*PI/14)*1.13]),'y',STEEL,T,.011);
  frustum(ring([[1.05,.5],[.62,1.1],[-.9,1.14],[-1.42,.95]]),ring([[.98,.48],[.56,1.04],[-.88,1.08],[-1.38,.9]]),.075,PF,C,T);
  const PX=-.12, PY=.56;
  SIDES.forEach(sd=>{ extrude([[PX-.4,PF-.02],[PX+.46,PF-.02],[PX+.15,PY+.12],[PX-.15,PY+.12]],.09,G,sd*.86,T,.012); fuse([at(bx(.03,.24,.1),PX-.17,PF+.1,sd*.94,0,0,-.35),at(bx(.03,.24,.1),PX+.19,PF+.1,sd*.94,0,0,.4)],G,T); put(cy(.1,.1,.05,24),STEEL,PX,PY,sd*.93,T,HP); bolts(Array.from({length:6},(_,i)=>[PX+Math.cos(i*PI/3)*.075,PY+Math.sin(i*PI/3)*.075,sd*.96]),'z',STEEL,T,.01);
    smoke(-1.08,PF+.13,sd*1.02,sd*1.5,3,1,G,T); });
  put(cy(.06,.06,1.8,18),STEEL,PX,PY,0,T,HP);
  // sight housing (left), rangefinder and computer housing (right), louvred APU between
  { const H=group(-1.02,PF,-.55,T); add(bx(.5,.44,.62,.025),C,0,.22,0,H); add(bx(.52,.016,.64),P1,0,.445,0,H); hatch(-.02,.445,.0,.2,G,H,PI); [-.6,.0,.6].forEach(a=>scope(-.02+Math.cos(a)*.3-.05,.44,Math.sin(a)*.3,a,G,H,.1)); const g=face(0,.22,-.312,PI,0,H); door(g,.36,.34,C); const r=face(-.252,.22,0,-HP,0,H); louvre(r,.42,.26,6,G); }
  { const H=group(-1.04,PF,.56,T); add(bx(.46,.36,.6,.025),C,0,.18,0,H); add(bx(.48,.016,.62),P1,0,.365,0,H); const r=face(-.232,.18,0,-HP,0,H); door(r,.44,.26,C); const g=face(0,.18,.302,0,0,H); door(g,.32,.26,C); put(cy(.018,.025,.05,12),DARK,-.1,.39,.15,H); put(cy(.01,.01,.5,8),STEEL,-.1,.65,.15,H); put(cy(.026,.026,.07,12),DARK,-.1,.93,.15,H); put(cy(.06,.065,.05,20),PALE,-.08,.395,-.16,H); }
  add(bx(.34,.24,.36,.02),G,-1.12,PF+.12,0,T); whip(-1.2,PF-.01,-.2,1.9,T); whip(-1.22,PF-.01,.21,1.5,T);
  cable([[-.98,PF+.2,.1],[-.8,PF+.34,.14],[-.55,PF+.36,.2],[-.24,PY+.2,.2]],.02,RUB,T,24); cable([[-.98,PF+.2,.02],[-.8,PF+.38,.0],[-.55,PF+.38,.0],[-.24,PY+.2,.02]],.02,RUB,T,24);

  // =====================================================================
  // LAUNCH PACK: 24 tubes, 3 rows of 8, inside a bolted armour jacket
  // =====================================================================
  const B=group(PX,PY,0,T); B.rotation.z=.018;
  const X0=-.16, X1=5.12, L=X1-X0, XM=(X0+X1)/2, TP=.272, HW=4*TP+.04, Y0=.1, Y1=Y0+3*TP+.08, WT=.075;
  add(bx(L-.3,Y1-Y0-.03,HW*2-.04),GAP,XM,(Y0+Y1)/2,0,B);
  // floor, roof and chamfered side walls
  add(bx(L,.05,HW*2+.1,.012),C,XM,Y0-.02,0,B); add(bx(L+.06,.05,HW*2-.14,.012),C,XM+.03,Y1+.03,0,B);
  SIDES.forEach(sd=>{ add(bx(L,Y1-Y0-.06,WT,.014),C,XM,(Y0+Y1)/2-.02,sd*(HW+WT/2),B); beam([X0,Y1+.0,sd*(HW-.015)],[X1+.05,Y1+.0,sd*(HW-.015)],.05,.05,C,B); const c=add(bx(L+.05,.05,.19,.01),C,XM+.02,Y1-.008,sd*(HW-.0),B); c.rotation.x=sd*.62;
    // bolted applique plates, strapped joints, lifting eyes, grab rails
    const g=face(XM,(Y0+Y1)/2-.02,sd*(HW+WT),outward(sd),0,B), n=5, w=(L-.1)/n;
    for(let i=0;i<n;i++){ const x=-L/2+.05+w*(i+.5); add(bx(w-.03,Y1-Y0-.16,.03,.01),C,x,0,.012,g); bolts([-.42,0,.42].flatMap(k=>[[x+k*w*.95,.32,.03],[x+k*w*.95,-.32,.03]]),'z',STEEL,g); }
    [-1.5,0,1.5].forEach(x=>put(tor(.045,.014,6,14),STEEL,x,.36,.05,g,0,HP)); [-.75,.75].forEach(x=>grab([x-.16,.2,.026],[x+.16,.2,.026],[0,0,.045],STEEL,g));
    add(bx(.5,.012,.005),G,0,-.12,.03,g);
    [X0+.6,X0+2.3,X1-.7].forEach(x=>put(tor(.045,.014,6,14),STEEL,x,Y1+.075,sd*(HW-.25),B)); });
  // roof seams, stiffening straps, hand rails, bolts
  fuse([1,2,3,4].map(i=>at(bx(.05,.012,HW*2-.18),X0+L*i/5,Y1+.058,0)),C,B); [1,2,3,4].forEach(i=>bolts(row(-HW+.16,HW-.16,8,z=>[X0+L*i/5,Y1+.066,z]),'y',STEEL,B,.011)); SIDES.forEach(sd=>bolts(row(X0+.12,X1-.1,24,x=>[x,Y1+.058,sd*(HW-.1)]),'y',STEEL,B,.011));
  [[.55,1.5],[2.9,3.9]].forEach(([a,b])=>SIDES.forEach(sd=>{ rod([X0+a,Y1+.12,sd*.62],[X0+b,Y1+.12,sd*.62],.011,STEEL,B); [a,b].forEach(x=>rod([X0+x,Y1+.05,sd*.62],[X0+x,Y1+.12,sd*.62],.011,STEEL,B)); }));
  // muzzles: thin steel lips over deep bores with the rocket noses just visible; breeches with latch bars and igniter leads
  const cz=c=>(c-3.5)*TP, ry=r=>Y0+.04+TP*(r+.5), R0=.128, R1=.113;
  const lip=lathe([[R1,-.24],[R1,.0],[R0,.0],[R0,-.24]],26), nose=lathe([[.107,-.24],[.104,-.2],[.085,-.12],[.055,-.075],[.03,-.06],[0,-.058]],22), capG=lathe([[.118,-.02],[.118,.03],[.1,.045],[.05,.05],[.045,.07],[0,.07]],22), NOSE=paint(0x4a4c3c,{flatShading:false}), LIP=paint(0x3f4632,{flatShading:false});
  add(bx(.03,Y1-Y0-.04,HW*2),P1,X1-.19,(Y0+Y1)/2,0,B);
  for(let r=0;r<3;r++) for(let c=0;c<8;c++){ put(lip,LIP,X1-.02,ry(r),cz(c),B,0,0,-HP); put(cy(R1,R1,.006,26),SOOT,X1-.172,ry(r),cz(c),B,0,0,HP); if((r*5+c*3)%7<5) put(nose,NOSE,X1-.02+.02,ry(r),cz(c),B,0,0,-HP); put(capG,LIP,X0+.02,ry(r),cz(c),B,0,0,HP); }
  fuse([0,1,2,3].map(r=>at(bx(.05,.022,HW*2),X1-.05,Y0+.04+TP*r,0)),G,B); fuse(Array.from({length:9},(_,c)=>at(bx(.05,3*TP,.014),X1-.05,Y0+.04+1.5*TP,(c-4)*TP)),G,B);
  add(bx(.03,Y1-Y0-.04,HW*2),P1,X0+.05,(Y0+Y1)/2,0,B); fuse([0,1,2].map(r=>at(bx(.02,.03,HW*2-.06),X0-.03,ry(r)-.0,0)),STEEL,B); for(let c=0;c<8;c++) cable([[X0+.0,ry(0),cz(c)+.05],[X0-.05,ry(0)+.13,cz(c)+.08],[X0-.05,ry(1)+.13,cz(c)+.08],[X0+.0,ry(2),cz(c)+.05]],.007,RUB,B,16);
  // underside: cradle beams, ram lugs; rams from the plinth nose
  SIDES.forEach(sd=>{ add(bx(3.4,.12,.12,.012),G,1.6,Y0-.09,sd*.55,B); add(bx(.26,.16,.2,.015),G,.02,Y0-.08,sd*.72,B); add(bx(.16,.14,.18,.012),G,1.62,Y0-.17,sd*.55,B); });
  SIDES.forEach(sd=>{ const a=[.62,PF+.0,sd*.55], b=[PX+1.62,PY+Y0-.2+.03,sd*.55], m=[a[0]+(b[0]-a[0])*.62,a[1]+(b[1]-a[1])*.62,a[2]]; rod(a,m,.062,G,T,20); rod(m,b,.036,LAMP,T,16); add(bx(.2,.12,.2,.015),G,.6,PF-.0,sd*.55,T); put(cy(.034,.034,.24,14),STEEL,b[0],b[1],b[2],T,HP); });
  // travel rest standing on the glacis under the pack
  { const x=2.62, yt=DECK+PY+Y0-.05+(x-.12-PX)*.018; SIDES.forEach(sd=>{ beam([x,glY(x)+.02,sd*.95],[x,yt-.04,sd*.62],.07,.06,G); add(bx(.2,.03,.16),STEEL,x,glY(x)+.085,sd*.95); rod([x-.3,glY(x-.3)+.03,sd*.95],[x-.02,yt-.2,sd*.72],.018,STEEL); }); add(bx(.12,.07,1.5,.012),G,x,yt-.02,0); add(bx(.13,.02,1.3),RUB,x,yt+.02,0); }
  // recognition cloth lashed on the pack roof
  cloth(.62,.95,TEAM,X0+2.2,Y1+.085,0,B,.02,.004); [-.3,.3].forEach(z=>add(bx(.72,.01,.024),RUB,X0+2.2,Y1+.098,z,B)); add(bx(.56,.03,.9),CANV,X0+2.2,Y1+.065,0,B);
  drape([C,CS]);
}});
