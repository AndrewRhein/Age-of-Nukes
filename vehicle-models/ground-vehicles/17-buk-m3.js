// Buk-M3 9A317M: self-propelled launcher with phased-array radar and six missile canisters on the GM-569 chassis.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'buk-m3', nation:'Russia', name:'Buk-M3 TELAR', role:'Medium-range surface-to-air missile launcher (tracked)', build(K){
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
    arc(spr,HP,n3); arc(rear,n3,n0); pts.push(pts[0]);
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
  // rounded-corner body lofted through plan outlines: levels = [y, x0, x1, half width, corner radius]
  function loft(levels, mat, par, seg=5){
    const rings=levels.map(([y,x0,x1,hz,r])=>{ const p=[]; [[x1-r,hz-r,0],[x0+r,hz-r,1],[x0+r,-hz+r,2],[x1-r,-hz+r,3]].forEach(([cx,cz,q])=>{ for(let i=0;i<=seg;i++){ const a=(q+i/seg)*HP; p.push(V(cx+r*Math.cos(a),y,cz+r*Math.sin(a))); } }); return p; });
    const P=[], n=rings[0].length, tri=(a,b,c)=>[a,b,c].forEach(v=>P.push(v.x,v.y,v.z));
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, A=rings[k], B=rings[k+1]; tri(A[i],B[i],B[j]); tri(A[i],B[j],A[j]); }
    const T=rings[rings.length-1], B=rings[0]; for(let i=1;i<n-1;i++){ tri(T[0],T[i+1],T[i]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    const uv=[]; for(let i=0;i<P.length;i+=3) uv.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); return add(g,mat,0,0,0,par);
  }
  // outline given as [z,y], thickness d along +x from x
  function slab(pts,d,x,y,z,mat,par){ const g=memo('s'+pts+d,()=>{ const q=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(p=>new THREE.Vector2(-p[0],p[1]))),{depth:d,bevelEnabled:false}); q.rotateY(HP); return q; }); return add(g,mat,x,y,z,par); }
  // locker door on a side wall: shadow gap, pressed panel, hinges along the top, two latches. s = outward side
  function door(x,y,zf,w,h,s,mat,par,ribs=2){
    add(bx(w+.018,h+.018,.008),GAP,x,y,zf+s*.002,par); add(bx(w,h,.022),mat,x,y,zf+s*.01,par);
    if(ribs) fuse((ribs>1?row(-h*.22,h*.22,ribs,k=>k):[0]).map(k=>at(bx(+(w*.8).toFixed(3),.022,.008),x,y+k,zf+s*.024)),mat,par);
    fuse([-.33,.33].flatMap(k=>[at(cy(.012,.012,.09,8),x+k*w,y+h/2+.004,zf+s*.018,0,0,HP),at(bx(.035,.06,.014),x+k*w,y-h/2+.05,zf+s*.026)]),STEEL,par);
  }
  // louvred panel on a side wall
  function louvre(x,y,zf,w,h,n,s,mat,par){
    add(bx(w,h,.01),GAP,x,y,zf+s*.004,par); fuse([at(bx(w+.05,.03,.03),x,y+h/2,zf+s*.012),at(bx(w+.05,.03,.03),x,y-h/2,zf+s*.012),at(bx(.03,h,.03),x-w/2,y,zf+s*.012),at(bx(.03,h,.03),x+w/2,y,zf+s*.012),at(bx(.02,h,.024),x,y,zf+s*.012)],mat,par);
    for(let i=0;i<n;i++) put(bx(w-.02,+(h/n*.62).toFixed(4),.006),mat,x,y-h/2+h*(i+.5)/n,zf+s*.014,par,s*.6);
  }
  const eye=(x,y,z,par,ry=HP)=>put(tor(.034,.01,6,14),STEEL,x,y+.028,z,par,0,ry);
  // plain protective green, fittings a shade apart, canisters slightly lighter and smoother
  const G = paint(0x666f49), P1 = paint(0x5c6542), P2 = paint(0x4f573a), W = paint(0x4c5438), CAN = paint(0x6b7450), CANR = paint(0x626b48,{flatShading:false}), FACE = M(0x4a503f,{roughness:.85}), AMB = M(0x7a4d1c,{roughness:.4});

  // =====================================================================
  // HULL: long flat-topped GM-569 carrier, sponsons over the tracks, shallow nose with a raised crew cab
  // =====================================================================
  const D=1.72, GX=2.55, NX=3.86, NY=1.14, HW=1.61, B0=-3.98, GA=Math.atan((D-NY)/(NX-GX)), GL=Math.hypot(D-NY,NX-GX), gy=x=>D-(x-GX)*Math.tan(GA);
  extrude([[-3.8,.5],[B0+.02,.74],[B0+.02,1.12],[3.8,1.12],[3.84,1.02],[3.25,.47]],2.1,G,0,undefined,.012);
  extrude([[B0,1.11],[NX-.05,1.11],[NX,NY],[GX,D],[B0+.05,D],[B0,D-.05]],HW*2,G,0,undefined,.015);
  fuse([at(bx(.014,.012,3.1),GX,D+.002,0),...SIDES.map(s=>at(bx(6.4,.012,.014),-.72,D+.001,s*1.58))],P1);
  SIDES.forEach(s=>{ add(bx(7.7,.016,.5),P1,-.08,1.104,s*1.38); put(bx(.014,.34,.44),RUB,3.72,.96,s*1.38,undefined,0,0,.2); add(bx(.014,.42,.44),RUB,B0,.92,s*1.38); fuse([3.1,1.85,.6,-.65,-1.9,-3.2].map(x=>at(bx(.03,.06,.42),x,1.075,s*1.37)),P2); });
  // ---------- crew cab: low wedge raised off the bow, two shuttered screens ----------
  const CT=D+.3, CF=2.98; frustum([[1.62,-1.3],[1.62,1.3],[3.2,1.3],[3.2,-1.3]],[[1.76,-1.16],[1.76,1.16],[2.72,1.16],[2.72,-1.16]],D-.34,CT,G);
  { const c0=(3.2-2.72)/(CT-D+.34), CA=Math.atan(c0), WS=group(3.2-(CT-.2-D+.34)*c0,CT-.2,0); WS.rotation.z=CA-HP;                 // +x down the screen plate, +y outward
    [-.62,.0,.62].forEach(z=>{ add(bx(.32,.012,.5),GAP,.0,.006,z,WS); add(bx(.27,.012,.45),GLASS,.0,.012,z,WS); fuse([at(bx(.34,.03,.026),0,.012,z-.255),at(bx(.34,.03,.026),0,.012,z+.255),at(bx(.026,.03,.52),.165,.012,z),at(bx(.026,.03,.52),-.165,.012,z)],P1,WS); rod([.13,.03,z],[-.1,.026,z+.12],.005,DARK,WS);
      const sh=group(-.19,.03,z,WS); sh.rotation.z=1.15+0.4; add(bx(.34,.018,.54,.005),G,.17,0,0,sh); fuse([-.16,.16].map(k=>at(bx(.28,.014,.03),.17,-.014,k)),P1,sh); put(cy(.016,.016,.52,10),STEEL,0,0,0,sh,HP); }); }
  SIDES.forEach(s=>{ hatch(2.18,CT,s*.62,.27,G); [-.6,0,.6].forEach(a=>scope(2.18+Math.cos(a)*.4,CT-.005,s*.62+Math.sin(a)*.4,a,P1,undefined,.14)); scope(2.12,CT-.005,s*1.06,s*HP,P1,undefined,.13);
    const S=group(2.3,D+.15,s*1.23); S.rotation.x=-s*Math.atan(.14/.64); door(-.12,-.02,s*.02,.44,.2,s,G,S,0); eye(1.84,CT-.008,s*1.0); });
  whip(1.86,CT,.02,1.4);
  // ---------- bow plate ----------
  const GF=group(GX,D,0); GF.rotation.z=-GA; panel(1.0,0,.0,.46,1.5,G,GF); bolts(row(-1.5,1.5,18,z=>[GL-.05,.004,z]),'y',STEEL,GF,.012); fuse([at(bx(.03,.06,3.0),GL-.17,.03,0)],P1,GF);
  SIDES.forEach(s=>{ light(3.4,gy(3.4)+.17,s*1.3,s,P1,undefined,s<0); add(bx(.07,.05,.06,.01),P1,3.52,gy(3.52)+.02,s*1.04); add(bx(.01,.03,.045),AMB,3.56,gy(3.52)+.025,s*1.04); hook(3.86,.93,s*.74,1,P1); });
  put(bx(.025,.7,1.8,.01),P1,3.555,.755,0,undefined,0,0,-.78); bolts(row(-.9,.9,10,z=>[3.84,1.06,z]),'x',STEEL); towCable([[3.9,1.0,-.62],[3.94,.88,-.3],[3.95,.85,0],[3.94,.88,.3],[3.9,1.0,.62]]);
  // ---------- deck: intakes ahead of the turret, engine louvres at the back ----------
  SIDES.forEach(s=>{ grille(1.2,D,s*1.02,.62,.8,10,P1); panel(-3.6,D,s*1.3,.5,.42,P1); grille(-3.5,D,s*.5,.66,.92,10,P1); [1.55,-3.86].forEach(x=>eye(x,D-.008,s*1.48)); });
  panel(1.2,D,0,.6,.9,P1); put(cy(.06,.065,.03,18),P2,.72,D+.012,1.46); whip(-3.84,D,-1.44,1.6);
  // ---------- hull sides ----------
  SIDES.forEach(s=>{ const z=s*HW;
    add(bx(6.3,.045,.01),TEAM,-.78,1.655,z+s*.003);
    bolts(row(-3.85,3.6,34,x=>[x,1.14,z+s*.004]),'z',STEEL,undefined,.01); fuse([2.0,.72,-.6,-1.95,-3.1].map(x=>at(bx(.012,.46,.008),x,1.38,z+s*.002)),P2);
    bin(1.36,1.2,s*1.7,1.1,.34,.18,s,G); bin(-1.28,1.2,s*1.7,1.15,.34,.18,s,G); door(2.42,1.36,z,.56,.3,s,G,undefined,1);
    if(s<0){ add(bx(.86,.3,.1,.012),P1,-2.52,1.37,z+s*.045); louvre(-2.52,1.37,z+s*.095,.74,.22,6,s,P1); add(bx(.7,.012,.08),SOOT,-2.56,1.526,z+s*.045); } else louvre(-2.52,1.37,z,.82,.32,7,s,P1);
    door(-3.52,1.36,z,.56,.3,s,G,undefined,1);
    if(s>0) towCable([[-.62,1.56,z+.03],[-.25,1.47,z+.03],[.05,1.45,z+.03],[.4,1.47,z+.03],[.74,1.56,z+.03]]); else { rod([-.62,1.45,z-.03],[.38,1.45,z-.03],.017,WOOD); add(bx(.26,.19,.012),STEEL,.5,1.45,z-.03); rod([-.62,1.33,z-.03],[.54,1.33,z-.03],.012,STEEL); [-.45,.22].forEach(x=>add(bx(.03,.2,.04),STEEL,x,1.39,z-.018)); }
    [3.05,-3.88].forEach(x=>add(bx(.06,.035,.014),AMB,x,1.3,z+s*.006)); });
  // ---------- stern: doors, lamps, levelling legs, spoil box ----------
  SIDES.forEach(s=>{ const z=s*.44; add(bx(.012,.74,.82),GAP,B0-.002,1.2,z); add(bx(.03,.71,.79,.006),G,B0-.012,1.2,z); fuse([.98,1.42].map(y=>at(bx(.014,.03,.68),B0-.03,y,z)),P1); fuse([.98,1.42].map(y=>at(cy(.022,.022,.14,10),B0-.02,y,s*.86)),STEEL); grab([B0-.026,1.14,s*.14],[B0-.026,1.3,s*.14],[-.04,0,0],STEEL);
    hook(B0-.02,.7,s*.78,-1,P1); add(bx(.05,.1,.2,.01),P1,B0-.02,1.6,s*1.42); add(bx(.012,.055,.06),TAIL,B0-.05,1.6,s*1.47); add(bx(.012,.055,.06),AMB,B0-.05,1.6,s*1.37); add(bx(.18,.34,.46,.015),G,B0-.08,1.3,s*1.2); fuse([-.13,.13].map(k=>at(bx(.014,.07,.03),B0-.176,1.4,s*1.2+k)),STEEL); fuse([at(bx(.19,.012,.48),B0-.08,1.38,s*1.2)],P1); });
  bolts(row(-.85,.85,12,z=>[B0-.004,1.62,z]),'x',STEEL,undefined,.011);
  runningGear({tz:1.35,tw:.4,pitch:.135,wr:.33,tyre:.13,wo:.09,gd:.11,io:.085,rk:.8,wx:[2.62,1.6,.58,-.44,-1.46,-2.48],id:[3.4,.66,.27],sp:[-3.42,.66,.28],rr:[2.1,.95,-.2,-1.3,-2.4],ry:.94,rin:.06,sag:.02,wm:W,bolts:10,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // TURRET: slab-sided equipment house, radar in the nose, canister cradle hinged at the tail
  // =====================================================================
  const T=group(-1.15,D,0), TH=.62;
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  put(cy(1.4,1.42,.05,48),P1,0,.02,0,T); put(cy(1.3,1.3,.1,48),GAP,0,.06,0,T); bolts(Array.from({length:32},(_,i)=>[Math.cos(i*PI/16)*1.36,.05,Math.sin(i*PI/16)*1.36]),'y',STEEL,T,.012);
  frustum(mir([[1.62,.86],[1.2,1.3],[-1.9,1.34],[-2.15,1.12]]),mir([[1.52,.84],[1.14,1.2],[-1.86,1.24],[-2.06,1.06]]),.1,TH,G,T);
  fuse([...SIDES.map(s=>at(bx(3.0,.014,.014),-.36,TH,s*1.215)),at(bx(.014,.014,1.66),1.52,TH,0),at(bx(.014,.014,2.1),-2.06,TH,0)],P1,T);
  SIDES.forEach(s=>{ const U=group(-.35,.36,s*1.271,T); U.rotation.x=-s*Math.atan(.1/.52); U.rotation.order='YXZ'; U.rotation.y=-s*-.013;
    door(-1.12,0,0,.7,.36,s,G,U,2); louvre(-.28,0,0,.66,.32,6,s,P1,U); door(.56,0,0,.74,.36,s,G,U,2); door(1.17,0,0,.32,.34,s,G,U,1); bolts(row(-1.45,1.4,20,x=>[x,.225,s*.004]),'z',STEEL,U,.01);
    [1.05,-1.72].forEach(x=>eye(x,TH-.008,s*1.1,T,0)); panel(.72,TH,s*.98,.7,.3,P1,T); });
  add(bx(.24,.36,1.5,.02),G,-2.18,.34,0,T); add(bx(.008,.26,1.36),GAP,-2.302,.34,0,T); for(let i=0;i<6;i++) put(bx(.006,.036,1.34),P1,-2.31,.23+i*.044,0,T,0,0,-.6); fuse([-.68,0,.68].map(z=>at(bx(.03,.3,.03),-2.305,.34,z)),P1,T);
  hatch(.96,TH,-.6,.22,G,T); [-.5,.3].forEach(a=>scope(.96+Math.cos(a)*.32,TH,-.6+Math.sin(a)*.32,a,P1,T,.11));
  // ---------- guidance radar: phased array in a deep faceted housing on the turret nose ----------
  { const RD=group(1.72,.66,0,T); RD.name='radar'; frustum([[-.36,-.52],[-.36,.52],[.1,.72],[.1,-.72]],[[-.3,-.52],[-.3,.52],[.06,.72],[.06,-.72]],-.5,.46,G,RD); add(bx(.3,.18,1.0,.02),P1,-.12,-.52,0,RD);
    const A=group(.1,.02,0,RD); A.rotation.z=.1; const oc=(a,b,c)=>[[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]];
    slab(oc(.92,.6,.16),.2,-.06,0,0,G,A); slab(oc(.88,.56,.15),.02,.14,0,0,P1,A); slab(oc(.82,.5,.13),.014,.156,0,0,FACE,A); fuse([...row(-.72,.72,13,k=>at(bx(.004,.86,.005),.1705,0,k)),...row(-.4,.4,8,k=>at(bx(.004,.005,1.5),.1705,k,0))],P2,A);
    bolts([...row(-.7,.7,10,z=>[.164,.53,z]),...row(-.7,.7,10,z=>[.164,-.53,z]),...SIDES.flatMap(s=>row(-.36,.36,6,y=>[.164,y,s*.85]))],'x',STEEL,A,.011);
    SIDES.forEach(s=>{ rod([-.26,.3,s*.42],[.02,.42,s*.62],.024,STEEL,RD,10); add(bx(.12,.24,.1,.012),P1,.02,-.1,s*.96,A); add(bx(.01,.17,.07),FACE,.086,-.1,s*.96,A); });
    // optical sight above the array
    add(bx(.3,.2,.32,.02),G,.0,.68,.52,A); add(bx(.012,.12,.13),GLASS,.152,.69,.46,A); put(cy(.045,.045,.014,18),GLASS,.152,.69,.6,A,0,0,HP); put(bx(.1,.01,.34),P1,.19,.785,.52,A,0,0,-.1); add(bx(.12,.08,.7,.012),P1,.02,.63,-.4,A); add(bx(.01,.05,.62),FACE,.082,.635,-.4,A);
    cable([[-.3,-.1,.3],[-.42,-.16,.36],[-.52,-.1,.4],[-.62,-.08,.42]],.018,RUB,RD,14); }
  // ---------- cradle and six canisters, raised a few degrees off the travel lock ----------
  const CR=group(-1.75,TH+.24,0,T); CR.name='launcher'; CR.rotation.z=.1;
  SIDES.forEach(s=>{ frustum([[-2.05,s*.6],[-2.05,s*.84],[-1.4,s*.84],[-1.4,s*.6]],[[-1.88,s*.62],[-1.88,s*.82],[-1.6,s*.82],[-1.6,s*.62]],TH-.02,TH+.3,G,T); put(cy(.09,.09,.32,22),STEEL,-1.75,TH+.24,s*.74,T,HP); put(cy(.12,.12,.03,22),P1,-1.75,TH+.24,s*.86,T,HP);
    add(bx(4.7,.16,.12,.012),P1,1.05,.1,s*.72,CR); fuse(row(-1.0,3.1,9,x=>at(bx(.02,.13,.17),x,.1,s*.72)),P2,CR); bolts(row(-1.1,3.2,18,x=>[x,.1,s*.784]),'z',STEEL,CR,.012);
    // elevation rams
    const a=[.35,TH+.02,s*.42]; add(bx(.22,.12,.2,.015),P1,a[0],a[1]+.03,a[2],T); rod([.35,TH+.1,s*.42],[-.42,TH+.34,s*.42],.055,P1,T,18); rod([-.4,TH+.33,s*.42],[-.72,TH+.43,s*.42],.034,LAMP,T,16); });
  [-1.1,.0,1.1,2.2,3.2].forEach(x=>add(bx(.14,.12,1.5,.01),P1,x,.1,0,CR)); put(cy(.1,.1,1.7,22),P1,0,0,0,CR,HP); { const y=.24; add(bx(.18,.36,1.0,.015),P1,.72,TH+.12,0,T); add(bx(.2,.03,1.04),RUB,.72,TH+.31,0,T); }
  // one canister: rounded-square tube with pressed frames, blow-off lids both ends
  const CL=5.5, CS=.33, sq=(h,r)=>{ const p=[]; [[h-r,h-r,0],[-h+r,h-r,1],[-h+r,-h+r,2],[h-r,-h+r,3]].forEach(([a,b,q])=>{ for(let i=0;i<=5;i++){ const t=(q+i/5)*HP; p.push([a+r*Math.cos(t),b+r*Math.sin(t)]); } }); return p; };
  const px=(p,d,x)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape(p.map(([a,b])=>new THREE.Vector2(-a,b))),{depth:d,bevelEnabled:false}); g.rotateY(HP); return at(g,x,0,0); };
  const tubeG=fuse([px(sq(CS-.02,.09),CL,-CL/2)]), frameG=fuse([...row(-CL/2+.02,CL/2-.08,11,x=>px(sq(CS,.1),.035,x)),px(sq(CS+.006,.1),.07,-CL/2-.01),px(sq(CS+.006,.1),.07,CL/2-.06)]);
  const lidG=fuse([px(sq(CS-.05,.08),.02,CL/2+.008),at(lathe([[.24,0],[.22,.018],[.1,.032],[0,.034]],28),CL/2+.026,0,0,0,0,-HP)]), rearG=fuse([px(sq(CS-.05,.08),.02,-CL/2-.026),at(lathe([[.24,0],[.22,.02],[0,.026]],28),-CL/2-.024,0,0,0,0,HP)]);
  const capB=fuse(Array.from({length:12},(_,i)=>[1,-1].map(k=>at(cy(.012,.012,.02,6),k*(CL/2+.032),Math.sin(i*PI/6)*.265,Math.cos(i*PI/6)*.265,0,0,HP))).flat());
  const railG=fuse([at(bx(CL-.3,.022,.03),0,CS-.004,.13),at(bx(CL-.3,.022,.03),0,CS-.004,-.13)]), clipG=fuse(row(-2.2,2.2,5,x=>at(bx(.09,.05,.05),x,0,CS+.012)).concat(row(-2.2,2.2,5,x=>at(bx(.09,.05,.05),x,0,-CS-.012))));
  const S0=group(1.12,.19,0,CR); [0,1].forEach(r=>[-1,0,1].forEach(c=>{ const g=group(0,CS+r*(CS*2+.05),c*(CS*2+.05),S0); add(tubeG,CAN,0,0,0,g); add(frameG,CANR,0,0,0,g); add(lidG,P1,0,0,0,g); add(rearG,P2,0,0,0,g); add(capB,STEEL,0,0,0,g); add(railG,P1,0,0,0,g); add(clipG,STEEL,0,0,0,g);
    if(r){ add(bx(.3,.05,.2,.01),P1,-1.9,CS+.02,0,g); [-2.3,2.0].forEach(x=>eye(x,CS-.01,0,g,0)); cable([[-1.75,CS+.02,.0],[-1.4,CS+.03,.05],[-.6,CS+.028,.05],[-.3,CS+.02,.0]],.012,RUB,g,14); } }));
  // clamp frames tying the stack to the cradle
  const SW=CS*3+.09, SH=CS*4+.05; [-1.9,-.2,1.5].forEach(x=>{ fuse([at(bx(.1,.03,SW*2),x,SH+.012,0),at(bx(.1,SH+.1,.03),x,SH/2-.03,SW-.01),at(bx(.1,SH+.1,.03),x,SH/2-.03,-SW+.01),at(bx(.1,.04,SW*2),x,-.015,0)],P1,S0); SIDES.forEach(s=>{ put(cy(.022,.022,.12,10),STEEL,x,SH*.52,s*(SW+.012),S0); add(bx(.05,.09,.03),STEEL,x,SH*.5,s*(SW+.018),S0); }); });
  // recognition band painted over the forward canisters and a slim line down the flanks
  [-1,0,1].forEach(c=>add(bx(.34,.006,.5),TEAM,2.2,SH-.018,c*(CS*2+.05),S0)); SIDES.forEach(s=>add(bx(.34,.36,.006),TEAM,2.2,CS*3+.05,s*(SW-.055),S0));
  // cables from the turret to the cradle, net roll behind the cab
  SIDES.forEach(s=>cable([[-1.2,TH+.01,s*.3],[-1.28,TH+.16,s*.3],[-1.2,TH+.3,s*.32],[-1.0,TH+.36,s*.34]],.018,RUB,T,14));
  put(cy(.1,.1,1.5,18),CANV,1.62,D+.1,0,undefined,HP); [-.5,0,.5].forEach(z=>put(tor(.103,.007,5,18),RUB,1.62,D+.1,z));
}});
