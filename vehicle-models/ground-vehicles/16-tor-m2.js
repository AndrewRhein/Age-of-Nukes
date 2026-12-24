// Tor-M2 (9K332): short-range air-defence vehicle, slab-sided radar turret on the GM-355 tracked chassis.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'tor-m2', nation:'Russia', name:'Tor-M2', role:'Short-range surface-to-air missile system (tracked)', build(K){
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
  const camoTex = (() => { const n=128, a=document.createElement('canvas'); a.width=a.height=n; const g=a.getContext('2d'); let s=7321; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    g.fillStyle='#474d36'; g.fillRect(0,0,n,n);
    [['#5c5841',7,9,17],['#353a2b',9,8,16]].forEach(([c,k,lo,hi])=>{ g.fillStyle=c; for(let i=0;i<k;i++){ const x=r()*n,y=r()*n,R=lo+r()*(hi-lo),t=r()*3, P=Array.from({length:14},(_,j)=>{ const q=j/14*PI*2, d=R*(.7+r()*.5); return [Math.cos(q)*d*1.7,Math.sin(q)*d*.75]; });
      [-n,0,n].forEach(ox=>[-n,0,n].forEach(oy=>{ g.save(); g.translate(x+ox,y+oy); g.rotate(t); g.beginPath(); P.forEach((p,j)=>{ const q=P[(j+1)%14], mx=(p[0]+q[0])/2, my=(p[1]+q[1])/2; j?g.quadraticCurveTo(p[0],p[1],mx,my):g.moveTo(mx,my); }); g.closePath(); g.fill(); g.restore(); })); } });
    const b=document.createElement('canvas'); b.width=b.height=512; const h=b.getContext('2d'); h.imageSmoothingEnabled=true; h.drawImage(a,0,0,512,512);
    const t=new THREE.CanvasTexture(b); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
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
  const G = cam({}), P1 = paint(0x565e41), P2 = paint(0x4b5238), W = paint(0x4c5439), FACE = M(0x4a503f,{roughness:.85}), AMB = M(0x7a4d1c,{roughness:.4});

  // =====================================================================
  // HULL: long low tub, sponsons out over the tracks, full-width sloped bow
  // =====================================================================
  const D=1.9, GX=2.3, NX=3.62, NY=1.16, HW=1.6, B0=-3.66, GA=Math.atan((D-NY)/(NX-GX)), GL=Math.hypot(D-NY,NX-GX), gy=x=>D-(x-GX)*Math.tan(GA);
  extrude([[-3.5,.5],[B0+.02,.72],[B0+.02,1.14],[3.56,1.14],[3.6,1.04],[3.02,.47]],2.1,G,0,undefined,.012);
  extrude([[B0,1.13],[NX-.05,1.13],[NX,NY],[GX,D],[B0+.05,D],[B0,D-.05]],HW*2,G,0,undefined,.015);
  fuse([at(bx(.014,.012,3.1),GX,D+.002,0),...SIDES.map(s=>at(bx(5.9,.012,.014),-.66,D+.001,s*1.57))],P1);
  SIDES.forEach(s=>{ add(bx(7.2,.016,.5),P1,-.05,1.124,s*1.37); put(bx(.014,.34,.44),RUB,3.5,.98,s*1.37,undefined,0,0,.2); add(bx(.014,.42,.44),RUB,B0-.0,.94,s*1.37); fuse([2.9,1.7,.5,-.7,-1.9,-3.1].map(x=>at(bx(.03,.06,.42),x,1.095,s*1.36)),P2); });
  // ---------- bow: shutters over three windscreens, access plate, lamps, tow gear ----------
  const GF=group(GX,D,0); GF.rotation.z=-GA;                                             // +x runs down the slope, +y stands off it
  [-1.12,-.66,-.2].forEach(z=>{ add(bx(.4,.02,.4,.006),P1,.36,.008,z,GF); add(bx(.31,.012,.32),GAP,.37,.014,z,GF); add(bx(.27,.012,.28),GLASS,.37,.019,z,GF); fuse([at(bx(.34,.03,.024),.37,.02,z-.17),at(bx(.34,.03,.024),.37,.02,z+.17),at(bx(.024,.03,.36),.535,.02,z),at(bx(.024,.03,.36),.205,.02,z)],P1,GF); rod([.51,.036,z],[.3,.036,z+.09],.005,DARK,GF);
    const sh=group(.16,.035,z,GF); sh.rotation.z=1.0+GA; add(bx(.34,.018,.38,.005),G,.17,0,0,sh); fuse([-.1,.1].map(k=>at(bx(.28,.014,.025),.17,-.013,k)),P1,sh); put(cy(.015,.015,.36,10),STEEL,0,0,0,sh,HP); rod([.22,.02,z+.2],[.05,.24,z+.2],.007,STEEL,GF); });
  panel(.62,0,.72,.8,1.1,G,GF); grab([.62,.02,.62],[.62,.02,.82],[0,.03,0],STEEL,GF); panel(1.12,0,-.6,.44,1.2,G,GF);
  bolts(row(-1.5,1.5,18,z=>[GL-.05,.004,z]),'y',STEEL,GF,.012); fuse([at(bx(.03,.05,3.0),GL-.16,.025,0)],P1,GF);
  SIDES.forEach(s=>{ light(3.12,gy(3.12)+.17,s*1.34,s,P1,undefined,s<0); add(bx(.07,.05,.06,.01),P1,3.3,gy(3.3)+.02,s*1.08); add(bx(.01,.03,.045),AMB,3.34,gy(3.3)+.025,s*1.08); hook(3.62,.95,s*.72,1,P1); eye(GX-.12,D-.008,s*1.46); });
  put(bx(.025,.68,1.8,.01),P1,3.33,.77,0,undefined,0,0,-.78); bolts(row(-.9,.9,10,z=>[3.6,1.08,z]),'x',STEEL); towCable([[3.66,1.02,-.6],[3.7,.9,-.3],[3.71,.87,0],[3.7,.9,.3],[3.66,1.02,.6]]);
  // ---------- fore deck ----------
  hatch(1.72,D,-.8,.27,G); [-.55,0,.55].forEach(a=>scope(1.72+Math.cos(a)*.4,D,-.8+Math.sin(a)*.4,a,P1)); hatch(1.72,D,.82,.27,G); [-.4,.4].forEach(a=>scope(1.72+Math.cos(a)*.4,D,.82+Math.sin(a)*.4,a,P1));
  panel(1.78,D,.02,.6,.62,P1); put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P1,1.22,D,1.38); put(cy(.06,.065,.03,18),P2,1.2,D+.012,-1.4); SIDES.forEach(s=>scope(1.7,D,s*1.36,s*HP,P1,undefined,.13));
  // ---------- engine deck behind the turret ----------
  SIDES.forEach(s=>{ grille(-3.06,D,s*.62,.82,1.0,13,P1); panel(-3.08,D,s*1.36,.7,.34,G); eye(-3.5,D-.008,s*1.46); }); put(cy(.06,.065,.03,18),P2,-2.52,D+.012,1.42);
  whip(-3.45,D,1.32,1.5);
  // ---------- hull sides ----------
  SIDES.forEach(s=>{ const z=s*HW;
    add(bx(5.72,.045,.01),TEAM,-.72,1.815,z+s*.003);                                                  // unit stripe
    bolts(row(-3.5,2.1,30,x=>[x,1.17,z+s*.004]),'z',STEEL,undefined,.01); fuse([1.9,.62,-.7,-2.05].map(x=>at(bx(.012,.6,.008),x,1.46,z+s*.002)),P2); bolts([...row(2.35,3.45,7,x=>[x,1.17,z+s*.004])],'z',STEEL,undefined,.01);
    bin(1.26,1.25,s*1.7,1.0,.36,.2,s,G); bin(-1.38,1.25,s*1.7,1.05,.36,.2,s,G); door(2.36,1.42,z,.5,.34,s,G,undefined,1);
    if(s<0){ add(bx(.86,.34,.11,.012),P1,-2.75,1.44,z+s*.05); louvre(-2.75,1.44,z+s*.105,.74,.24,6,s,P1); add(bx(.7,.012,.09),SOOT,-2.8,1.614,z+s*.05); }
    else { louvre(-2.7,1.44,z,.8,.34,7,s,P1); }
    // tow cable, pioneer tools
    if(s>0) towCable([[-.72,1.66,z+.03],[-.3,1.56,z+.03],[.1,1.54,z+.03],[.5,1.57,z+.03],[.72,1.7,z+.03]]); else { rod([-.72,1.5,z-.03],[.35,1.5,z-.03],.017,WOOD); add(bx(.26,.19,.012),STEEL,.46,1.5,z-.03); rod([-.72,1.38,z-.03],[.5,1.38,z-.03],.012,STEEL); [-.5,.2].forEach(x=>add(bx(.03,.2,.04),STEEL,x,1.44,z-.018)); }
    [2.75,-3.52].forEach(x=>add(bx(.06,.035,.014),AMB,x,1.3,z+s*.006)); });
  // ---------- stern ----------
  add(bx(.012,.92,.86),GAP,B0-.002,1.24,-.12); add(bx(.035,.89,.83,.008),G,B0-.012,1.24,-.12); fuse([1.0,1.5].map(y=>at(bx(.014,.03,.72),B0-.034,y,-.12)),P1); fuse([1.0,1.5].map(y=>at(cy(.022,.022,.14,10),B0-.025,y,-.57)),STEEL); grab([B0-.03,1.2,.18],[B0-.03,1.36,.18],[-.04,0,0],STEEL); bolts([...row(-.46,.22,6,k=>[B0-.032,1.64,k]),...row(-.46,.22,6,k=>[B0-.032,.84,k])],'x',STEEL,undefined,.01);
  SIDES.forEach(s=>{ hook(B0-.02,.72,s*.8,-1,P1); add(bx(.05,.1,.2,.01),P1,B0-.02,1.68,s*1.36); add(bx(.012,.055,.06),TAIL,B0-.05,1.68,s*1.41); add(bx(.012,.055,.06),AMB,B0-.05,1.68,s*1.31); add(bx(.2,.36,.5,.015),G,B0-.09,1.32,s*(s>0?.82:1.1)); fuse([-.14,.14].map(k=>at(bx(.014,.07,.03),B0-.196,1.42,s*(s>0?.82:1.1)+k)),STEEL); });
  runningGear({tz:1.34,tw:.4,pitch:.135,wr:.32,tyre:.13,wo:.09,gd:.11,io:.085,rk:.8,wx:[2.42,1.46,.5,-.46,-1.42,-2.38],id:[3.2,.66,.27],sp:[-3.2,.66,.28],rr:[2.0,.95,-.1,-1.15,-2.2],ry:.95,rin:.06,sag:.022,wm:W,bolts:10,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // TURRET: tall antenna and launcher post turning on the hull roof
  // =====================================================================
  const T=group(-.6,D,0), TH=1.93;
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  put(cy(1.36,1.38,.05,48),P1,0,.02,0,T); put(cy(1.24,1.24,.1,48),GAP,0,.06,0,T); bolts(Array.from({length:32},(_,i)=>[Math.cos(i*PI/16)*1.32,.05,Math.sin(i*PI/16)*1.32]),'y',STEEL,T,.012);
  // plan outlines at the foot, shoulder and roof
  const O0=[[1.22,.72],[.86,1.2],[-1.6,1.24],[-1.84,1.02]], O1=[[1.24,.72],[.88,1.22],[-1.62,1.26],[-1.86,1.04]], O2=[[1.1,.7],[.8,1.06],[-1.56,1.08],[-1.76,.92]];
  frustum(mir(O0),mir(O1),.1,.98,G,T); frustum(mir(O1),mir(O2),.98,TH,G,T);
  const lean=Math.atan(.17/(TH-.98)), side=(x,y,s)=>{ const g=group(x,y,s*(y<.98?1.236+(y-.1)*.02:1.25-(y-.98)*.179),T); g.rotation.x=y<.98?s*.02:-s*lean; return g; };
  fuse(SIDES.flatMap(s=>[at(bx(2.48,.014,.014),-.37,.98,s*1.244),at(bx(2.36,.014,.014),-.38,TH,s*1.066)]),P1,T); fuse([at(bx(.014,.014,1.4),1.1,TH,0),at(bx(.014,.014,1.84),-1.76,TH,0)],P1,T);
  SIDES.forEach(s=>{ const U=side(-.4,1.44,s), L=side(-.4,.54,s);
    // equipment doors, louvres, bolt rows
    door(-.72,.0,0,.7,.66,s,G,U,3); door(.12,.0,0,.76,.66,s,G,U,3); door(.86,.04,0,.44,.56,s,G,U,1); 
    bolts([...row(-1.1,1.16,16,x=>[x,.43,s*.004]),...row(-1.1,1.16,16,x=>[x,-.42,s*.004])],'z',STEEL,U,.01);
    louvre(-.82,.0,0,.56,.5,9,s,P1,L); door(.0,.0,0,.84,.56,s,G,L,2);
    // boarding rungs, rails, lifting eyes
    [-.32,-.06,.2].forEach(y=>grab([.72,y,s*.002],[1.0,y,s*.002],[0,0,s*.07],STEEL,L)); [-.24,.1].forEach(y=>grab([1.0,y,s*.002],[1.17,y,s*.002],[0,0,s*.06],STEEL,U)); fuse([rodAt(V(-1.0,.36,s*.05),V(.4,.36,s*.05),.01,8),...[-1.0,-.3,.4].map(x=>rodAt(V(x,.36,0),V(x,.36,s*.05),.009,6))],STEEL,U);
    [.66,-1.42].forEach(x=>eye(x,TH-.008,s*.98,T,0));
    // cable conduit up the rear quarter
    cable([[-1.45,.12,s*1.25],[-1.47,.6,s*1.27],[-1.46,1.0,s*1.27],[-1.42,1.5,s*1.18],[-1.36,TH+.01,s*1.06],[-1.28,TH+.015,s*.94]],.016,RUB,T,30); fuse([.35,.8].map(y=>at(bx(.06,.02,.05),-1.465,y,s*1.262)),STEEL,T);
    // recognition panel on the upper wall
    add(bx(.5,.2,.006),TEAM,-.72,.0,s*.03,U); });
  // ---------- tracking radar: faceted phased array on the front ----------
  const FL=Math.atan(.14/(TH-.98)), RA=group(1.2,1.12,0,T); RA.rotation.z=.07;
  { const oc=(a,b,c)=>[[a,-b+c],[a,b-c],[a-c,b],[-a+c,b],[-a,b-c],[-a,-b+c],[-a+c,-b],[a-c,-b]];
    add(bx(.2,1.36,1.3,.02),P1,-.02,0,0,RA); slab(oc(.8,.78,.26),.16,.05,.02,0,G,RA); slab(oc(.765,.745,.248),.02,.21,.02,0,P1,RA); slab(oc(.7,.68,.225),.014,.226,.02,0,FACE,RA);
    fuse([...row(-.6,.6,13,k=>at(bx(.004,+(2*Math.min(.68,.68+.475-Math.abs(k))-.02).toFixed(2),.005),.2405,.02,k)),...row(-.6,.6,13,k=>at(bx(.004,.005,+(2*Math.min(.7,.7+.455-Math.abs(k))-.02).toFixed(2)),.2405,.02+k,0))],P2,RA);
    const e=[]; [[.785,-.765+.26],[.785,.765-.26],[.785-.26,.765],[-.785+.26,.765],[-.785,.765-.26],[-.785,-.765+.26],[-.785+.26,-.765],[.785-.26,-.765]].forEach((p,i,a)=>{ const q=a[(i+1)%8]; [.12,.5,.88].forEach(t=>e.push([.232,.02+(p[1]+(q[1]-p[1])*t)*.945,(p[0]+(q[0]-p[0])*t)*.945])); }); bolts(e,'x',STEEL,RA,.011);
    // missile capture and guidance aerials round the main face
    SIDES.forEach(s=>{ add(bx(.16,.28,.2,.015),P1,.0,-.55,s*.84,RA); put(cy(.075,.08,.05,22),P2,.1,-.55,s*.84,RA,0,0,-HP); put(cy(.062,.062,.014,22),FACE,.128,-.55,s*.84,RA,0,0,-HP); add(bx(.12,.2,.14,.012),P1,.0,.36,s*.85,RA); add(bx(.01,.14,.09),FACE,.062,.36,s*.85,RA); });
    add(bx(.2,.13,.62,.015),G,.08,.86,0,RA); add(bx(.01,.08,.54),FACE,.182,.86,0,RA); }
  add(bx(.3,.2,.9,.02),G,1.14,.24,0,T); [-.28,0,.28].forEach(z=>add(bx(.01,.1,.14),z?FACE:GLASS,1.294,.24,z,T));
  // ---------- roof: two blocks of eight launch canisters ----------
  SIDES.forEach(s=>{ const x0=-.42,z=s*.36; add(bx(1.42,.06,.68,.012),P1,x0,TH+.02,z,T); add(bx(1.36,.012,.62),GAP,x0,TH+.052,z,T);
    for(let i=0;i<4;i++) [-.155,.155].forEach(k=>{ const x=x0-.51+i*.34; put(lathe([[.145,0],[.145,.03],[.13,.045],[.05,.05],[.045,.06],[0,.062]],26),G,x,TH+.052,z+k,T); fuse([at(bx(.05,.03,.05),x-.15,TH+.075,z+k)],STEEL,T); });
    fuse([at(bx(1.36,.024,.016),x0,TH+.062,z),...[-.34,0,.34].map(k=>at(bx(.016,.024,.62),x0+k,TH+.062,z))],P1,T); bolts([...row(-.66,.66,8,k=>[x0+k,TH+.052,z+.325]),...row(-.66,.66,8,k=>[x0+k,TH+.052,z-.325])],'y',STEEL,T,.01); });
  // electro-optical head, front left
  { const g=group(.7,TH,-.66,T); put(cy(.19,.21,.06,28),P1,0,.03,0,g); put(cy(.14,.14,.1,24),P2,0,.1,0,g); add(bx(.42,.3,.4,.025),G,0,.3,0,g); put(cy(.1,.1,.02,26),GAP,.212,.32,-.07,g,0,0,HP); put(cy(.085,.085,.02,26),GLASS,.22,.32,-.07,g,0,0,HP); put(cy(.05,.05,.02,20),GLASS,.214,.27,.11,g,0,0,HP); put(bx(.12,.01,.42),P1,.25,.455,0,g,0,0,.1); SIDES.forEach(s=>add(bx(.1,.26,.012),P1,.25,.32,s*.2,g)); bolts([-.14,.14].flatMap(x=>[-.14,.14].map(z=>[x,.452,z])),'y',STEEL,g,.01); }
  hatch(.66,TH,.62,.23,G,T); [-.6,0,.6].forEach(a=>scope(.66+Math.cos(a)*.33,TH,.62+Math.sin(a)*.33,a,P1,T,.12)); put(lathe([[.075,0],[.075,.03],[.045,.06],[0,.068]],20),PALE,.72,TH,.1,T);
  cloth(.44,.44,TEAM,-1.0,TH+.02,.86,T,0,.002);
  // ---------- search radar raised on its folding frame ----------
  const HX=-1.42; SIDES.forEach(s=>{ add(bx(.36,.12,.1,.012),P1,HX,TH+.05,s*.5,T); put(cy(.05,.05,.16,18),STEEL,HX,TH+.12,s*.5,T,HP); beam([HX,TH+.12,s*.5],[HX+.08,TH+.5,s*.3],.09,.07,P1,T); beam([-1.06,TH+.06,s*.56],[HX+.02,TH+.3,s*.46],.045,.045,STEEL,T); add(bx(.1,.08,.1,.01),P1,-1.06,TH+.05,s*.56,T); });
  put(cy(.026,.026,1.1,12),STEEL,HX,TH+.12,0,T,HP); add(bx(.34,.1,.8,.015),P1,HX+.08,TH+.54,0,T); put(cy(.2,.22,.08,28),P2,HX+.08,TH+.62,0,T);
  const SR=group(HX+.08,TH+.66,0,T); SR.name='searchRadar'; put(cy(.17,.17,.06,28),P1,0,.02,0,SR); SIDES.forEach(s=>add(bx(.14,.24,.05,.01),P1,-.0,.15,s*.3,SR)); add(bx(.16,.05,.65),P1,0,.05,0,SR); put(cy(.03,.03,.7,14),STEEL,0,.22,0,SR,HP);
  { const A=group(.02,.26,0,SR); A.rotation.z=.3; const o=[[1.16,.04],[1.16,.62],[1.0,.8],[-1.0,.8],[-1.16,.62],[-1.16,.04],[-1.0,-.1],[1.0,-.1]];
    slab(o,.09,-.02,0,0,G,A); slab(o.map(([a,b])=>[a*.965,.35+(b-.35)*.93]),.012,.07,0,0,FACE,A);
    fuse(row(-.02,.72,15,y=>at(bx(.014,.018,y>.62||y<.03?2.0:2.2),.086,y,0)),P2,A); fuse([-.74,0,.74].map(z=>at(bx(.016,.78,.02),.09,.35,z)),P1,A);
    fuse([...row(-.96,.96,7,z=>at(bx(.07,.8,.02),-.05,.35,z)),at(bx(.07,.025,2.1),-.05,.12,0),at(bx(.07,.025,2.1),-.05,.58,0)],P1,A); SIDES.forEach(s=>rod([-.09,.5,s*.3],[-.1,-.05,s*.3],.02,STEEL,A,10));
    add(bx(.1,.06,1.7,.01),P2,.03,.83,0,A); add(bx(.12,.2,.34,.012),P1,-.09,.3,0,A); cable([[-.12,.22,0],[-.2,.08,.05],[-.16,-.08,.06],[-.05,-.2,.02]],.014,RUB,A,14); }
  // ---------- turret rear: generator pack, exhaust, aerials ----------
  add(bx(.3,1.1,1.5,.025),G,-1.96,.78,0,T); for(let i=0;i<2;i++){ const z=i?.36:-.36; door(0,0,0,.6,.86,-1,G,(()=>{ const g=group(-2.11,.78,z,T); g.rotation.y=HP; return g; })(),3); }
  put(cy(.085,.085,.34,20),SOOT,-1.96,1.48,-.5,T); put(cy(.11,.11,.2,20),P2,-1.96,1.42,-.5,T); put(cy(.1,.1,.012,20),DARK,-1.94,1.68,-.5,T,0,0,.3); add(bx(.26,.2,.5,.015),P1,-1.95,1.43,.3,T); 
  whip(-1.56,TH-.01,-.8,1.5,T); put(cy(.1,.1,1.2,18),CANV,-1.98,1.43+.2,.1,T,HP); [-.3,.1,.5].forEach(z=>put(tor(.103,.007,5,18),RUB,-1.98,1.63,z,T));
  // project the scheme so patches run on across neighbouring plates
  K.root.updateMatrixWorld(true);
  { const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
}});
