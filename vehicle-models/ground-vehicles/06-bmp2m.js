// BMP-2M Berezhok: BMP-2 hull with the upgraded turret: 30 mm cannon, AG-30M, two twin Kornet mounts.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'bmp2m', nation:'Russia', name:'BMP-2M Berezhok', role:'Upgraded infantry fighting vehicle — 30 mm cannon, AG-30, 4× Kornet ATGM', build(K){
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
  function loft(rings, ys, mat, par){
    const n = rings[0].length, P=[], U=[], I=[];
    rings.forEach((r,k) => r.forEach(([x,z]) => { P.push(x,ys[k],z); U.push(x+z*.55, ys[k]+z*.9); }));
    for(let k=0;k<rings.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n, a=k*n+i, b=k*n+j, c=a+n, d=b+n; I.push(a,c,b, b,c,d); }
    const t = rings.length-1, c0 = P.length/3; P.push(0,ys[t],0); U.push(0,ys[t]);
    for(let i=0;i<n;i++) I.push(t*n+i, c0, t*n+(i+1)%n);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P,3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(U,2)); g.setIndex(I); g.computeVertexNormals();
    return add(g, mat, 0,0,0, par);
  }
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  const G = paint(0x565d38), G2 = paint(0x4d5434,{flatShading:false}), GS = paint(0x565d38,{flatShading:false}), E = paint(0x505734), W = paint(0x4a5033), TUBE = paint(0x474d33,{flatShading:false});
  // =====================================================================
  // HULL: 6.7 m, sharp nose, long ribbed glacis, sides leaning in above the fenders
  // =====================================================================
  const FY=1.03, DECK=1.62, GX=1.5, NX=3.34, RR=-3.32, SL=(DECK-FY)/(NX-GX), GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL;
  const B=1.46, TZ=1.2, SA=Math.atan((B-TZ)/(DECK-FY));                       // side lean
  extrude([[RR,.62],[RR+.16,.44],[2.35,.44],[NX-.03,.96],[NX-.03,FY],[RR,FY]],1.96,G,0,undefined,.012);
  frustum([[NX,-B+.05],[NX,B-.05],[2.6,B],[RR,B],[RR,-B],[2.6,-B]],[[GX,-TZ],[GX,TZ],[GX-.02,TZ],[RR+.05,TZ],[RR+.05,-TZ],[GX-.02,-TZ]],FY,DECK,G);
  extrude([[RR-.03,FY-.045],[2.9,FY-.045],[NX+.03,FY-.075],[NX+.03,FY-.05],[2.9,FY+.005],[RR-.03,FY+.005]],3.06,G,0,undefined,0);
  fuse([at(bx(.014,.012,2.38),GX,DECK+.001,0),at(bx(4.7,.012,.014),-.87,DECK,TZ),at(bx(4.7,.012,.014),-.87,DECK,-TZ),at(bx(.014,.014,2.8),NX-.01,FY+.004,0)],G2);
  const onSide=(g,mat,x,y,sd,off=0,par)=>{ const h=B-(y-FY)*Math.tan(SA); return put(g,mat,x,y+Math.sin(SA)*off,sd*(h+Math.cos(SA)*off),par,-sd*SA); };
  // ---------- glacis ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  add(bx(.92,.018,2.1,.006),G2,1.36,.03,0,GF); fuse(row(.96,1.76,8,x=>at(bx(.035,.024,2.02),x,.046,0)),G2,GF);              // trim vane with pressed ribs
  [-.8,0,.8].forEach(z=>{ put(cy(.018,.018,.18,10),STEEL,1.85,.035,z,GF,HP); add(bx(.08,.02,.1),G2,1.8,.05,z,GF); }); SIDES.forEach(sd=>rod([.7,.045,sd*1.09],[1.5,.045,sd*1.09],.012,STEEL,GF));
  // engine hatch with its louvres to the right, transmission plate, tools
  add(bx(.72,.02,1.18,.006),G,.5,.012,.56,GF); add(bx(.44,.012,.8),GAP,.5,.026,.62,GF); for(let i=0;i<9;i++) put(bx(.03,.007,.78),G2,.3+i*.05,.036,.62,GF,0,0,.35); fuse([at(bx(.03,.03,.86),.27,.034,.62),at(bx(.03,.03,.86),.73,.034,.62),at(bx(.46,.03,.03),.5,.034,.21),at(bx(.46,.03,.03),.5,.034,1.03),at(bx(.46,.026,.02),.5,.034,.62)],G,GF);
  bolts([...row(.02,1.1,8,z=>[.18,.026,z]),...row(.02,1.1,8,z=>[.83,.026,z])],'y',STEEL,GF,.011); fuse([.2,.85].map(z=>at(cy(.018,.018,.14,10),.13,.03,z,HP)),STEEL,GF);
  add(bx(.4,.018,.5,.005),G,.62,.01,-.72,GF); bolts([-.92,-.72,-.52].flatMap(z=>[[.46,.024,z],[.78,.024,z]]),'y',STEEL,GF,.011);
  SIDES.forEach(sd=>{ light(2.06,glY(2.06)+.15,sd*1.2,sd,G,undefined,sd<0); add(bx(.06,.05,.05,.01),G,2.5,glY(2.5)+.02,sd*1.24); add(bx(.01,.03,.04),LAMP,2.535,glY(2.5)+.025,sd*1.24); hook(3.2,.86,sd*.62,1,G); put(bx(.018,.22,.32),RUB,NX,.86,sd*1.3,undefined,0,0,.12); put(bx(.018,.34,.32),RUB,RR-.03,.83,sd*1.3); });
  // ---------- driver (left front), infantry commander behind ----------
  hatch(1.12,DECK,-.62,.235,G,undefined,PI*.6); [-.55,0,.55].forEach(a=>scope(1.12+Math.cos(a)*.36,DECK,-.62+Math.sin(a)*.36,a,G2,undefined,.14));
  hatch(.38,DECK,-.86,.2,G,undefined,PI*1.5); put(cy(.075,.085,.1,18),G2,.68,DECK+.05,-.94); add(bx(.09,.09,.12,.01),G2,.68,DECK+.14,-.94); add(bx(.01,.05,.08),GLASS,.728,DECK+.145,-.94);
  // engine deck, right front: radiator louvres and the sooted exhaust
  grille(1.0,DECK,.62,.56,.86,10,G2); grille(.18,DECK,1.0,.62,.26,11,G2); add(bx(.42,.05,.2,.012),G2,.92,DECK+.02,1.1); add(bx(.36,.012,.14),SOOT,.92,DECK+.05,1.1); for(let i=0;i<5;i++) add(bx(.01,.03,.14),SOOT,.78+i*.07,DECK+.055,1.1);
  add(bx(.6,.005,.24),SOOT,.62,DECK+.003,1.08);
  // ---------- troop roof: four hatches in pairs, vents, spine ----------
  [-1.42,-2.34].forEach(x=>SIDES.forEach(sd=>{ add(bx(.8,.03,.62,.008),G,x,DECK+.012,sd*.5); add(bx(.72,.02,.54,.006),G,x,DECK+.034,sd*.5); fuse([-.24,.24].map(k=>at(cy(.02,.02,.12,10),x+k,DECK+.035,sd*.83,0,0,HP)),STEEL); grab([x-.06,DECK+.042,sd*.34],[x+.06,DECK+.042,sd*.34],[0,.03,0],STEEL); fuse([-.2,.2].map(k=>at(bx(.025,.014,.46),x+k,DECK+.048,sd*.5)),G); }));
  add(bx(2.1,.045,.2,.01),G2,-1.95,DECK+.02,0); bolts(row(-2.9,-1.0,10,x=>[x,DECK+.045,0]),'y',STEEL);
  put(lathe([[.12,0],[.12,.05],[.15,.06],[.15,.08],[.1,.11],[0,.12]],24),G2,-3.0,DECK,.0); [[-3.06,-1.0],[-.95,1.05],[-3.06,1.0]].forEach(([x,z])=>put(cy(.05,.055,.03,16),G2,x,DECK+.012,z)); [-1.08,1.08].forEach(z=>[1.38,-3.18].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DECK+.03,z,undefined,0,HP)));
  tools(-1.7,DECK,1.03,0);
  bin(-2.6,DECK,-1.03,.8,.15,.26,-1,E,undefined); put(cy(.09,.09,.9,16),CANV,-1.55,DECK+.09,-1.03,undefined,0,0,HP); [-1.85,-1.55,-1.25].forEach(x=>put(tor(.093,.007,5,18),RUB,x,DECK+.09,-1.03,undefined,0,HP));
  // ---------- sides: firing ports with vision blocks, cable, pressed skirts ----------
  SIDES.forEach(sd=>{
    [-.72,-1.5,-2.28].forEach(x=>{ onSide(cy(.07,.08,.03,20),G2,x,1.33,sd,.01).rotation.x+=sd*HP; onSide(cy(.036,.036,.05,14),STEEL,x,1.33,sd,.03).rotation.x+=sd*HP; onSide(bx(.19,.07,.05,.01),G2,x,1.51,sd,.005); onSide(bx(.13,.034,.01),GLASS,x,1.51,sd,.032); });
    onSide(bx(.5,.3,.012,.003),G2,1.0,1.3,sd,.004); bolts([[.8,1.18],[1.2,1.18],[.8,1.42],[1.2,1.42]].map(([x,y])=>[x,y,sd*(B-(y-FY)*Math.tan(SA)+.014)]),'z',STEEL); fuse([.35,-.36,-1.1,-1.9,-2.7].map(x=>{ const h=B-(1.32-FY)*Math.tan(SA); return at(bx(.012,.6,.008),x,1.32,sd*(h+.002),-sd*SA); }),G2);
    towCable([[-2.7,1.12,sd*1.45],[-2.0,1.1,sd*1.46],[-.6,1.1,sd*1.46],[.5,1.1,sd*1.46],[1.5,1.14,sd*1.44]]); [-2.3,-1.0,.1,1.1].forEach(x=>add(bx(.03,.05,.06),STEEL,x,1.1,sd*1.445));
    [.35].forEach(x=>{ const p=onSide(bx(.72,.2,.12,.012),E,x,1.33,sd,.06); fuse([-.22,.22].map(k=>at(bx(.03,.06,.014),k,.05,sd*.066)),STEEL,p); fuse([at(bx(.735,.02,.13),0,.09,0),at(bx(.62,.01,.006),0,-.04,sd*.062)],E,p); });
    for(let i=0;i<7;i++){ const x=2.56-i*.86; add(bx(.845,.24,.02,.005),G,x,.87,sd*1.525); add(bx(.74,.05,.014),G2,x,.9,sd*1.537); add(bx(.74,.03,.014),G2,x,.8,sd*1.537); bolts(row(-.36,.36,4,v=>[x+v,.965,sd*1.538]),'z',STEEL,undefined,.011); add(bx(.84,.05,.01),RUB,x,.735,sd*1.523); }
    add(bx(6.05,.045,.012),TEAM,-.2,1.007,sd*1.533);
  });

  // ---------- rear: bulged fuel-cell doors, lamps, hooks ----------
  SIDES.forEach(sd=>{ const z=sd*.43; add(bx(.05,.86,.8,.01),G,RR-.012,1.14,z); add(bx(.17,.76,.68,.03),GS,RR-.1,1.14,z); fuse([-.2,0,.2].map(k=>at(bx(.012,.6,.03),RR-.186,1.12,z+k)),G2); add(bx(.012,.86,.012),GAP,RR-.036,1.14,sd*.014); [.86,1.4].forEach(y=>put(cy(.024,.024,.13,10),STEEL,RR-.03,y,sd*.85)); rod([RR-.21,1.14,sd*.13],[RR-.21,1.32,sd*.13],.012,STEEL); [1.14,1.32].forEach(y=>rod([RR-.18,y,sd*.13],[RR-.21,y,sd*.13],.01,STEEL)); put(cy(.04,.045,.02,16),STEEL,RR-.19,1.45,z+sd*.16,undefined,0,0,HP);
    add(bx(.05,.09,.16,.01),G2,RR+.0,1.46,sd*1.0); add(bx(.012,.055,.055),TAIL,RR-.03,1.46,sd*1.03); add(bx(.012,.055,.055),LAMP,RR-.03,1.46,sd*.96); hook(RR-.03,.66,sd*.62,-1,G); add(bx(.16,.018,.34,.004),STEEL,RR-.09,.68,z);
    add(bx(.16,.3,.34,.014),E,RR-.06,1.2,sd*1.13); fuse([-.1,.1].map(k=>at(bx(.014,.06,.03),RR-.146,1.28,sd*1.13+k)),STEEL); });
  add(bx(.05,.04,.1),GLASS,RR-.19,1.46,-.5);
  whip(-3.12,DECK,-.98,1.7);

  runningGear({tz:1.27,tw:.3,pitch:.128,wr:.3,tyre:.1,wo:.064,gd:.08,io:.065,rk:.75,drive:'front',wx:[2.02,1.24,.46,-.38,-1.16,-1.94],id:[-2.78,.58,.24],sp:[2.78,.62,.25],rr:[1.55,.2,-1.3],ry:.8,rin:.05,sag:.032,wm:W,bolts:6,ribs:6,teeth:12});

  // =====================================================================
  // TURRET: low conical casting for two, with the upgrade kit bolted round it
  // =====================================================================
  const T=group(.18,DECK,0), RF=.5;
  put(cy(1.04,1.06,.05,48),G2,0,.02,0,T); put(cy(1.0,1.0,.08,48),GAP,0,.035,0,T);
  const ring=(r,fx,k)=>Array.from({length:48},(_,i)=>{ const a=i/48*PI*2, c=Math.cos(a), s=Math.sin(a), q=r/Math.pow(Math.pow(Math.abs(c),k)+Math.pow(Math.abs(s),k),1/k); return [c*q*(c>0?fx:1),s*q]; });
  loft([ring(.98,1.06,2.3),ring(1.0,1.06,2.3),ring(.78,.92,2.4),ring(.745,.9,2.4),ring(.72,.89,2.4)],[.06,.1,RF-.035,RF-.008,RF],GS,T);
  fuse([at(bx(1.2,.008,.012),-.05,RF+.002,0),at(bx(.012,.008,1.2),.28,RF+.002,0)],G2,T);
  bolts(Array.from({length:22},(_,i)=>[Math.cos(i/22*PI*2)*.665,RF+.004,Math.sin(i/22*PI*2)*.665]),'y',STEEL,T,.01);
  // 2A42 in a slotted mantlet
  const GN=group(.8,.29,0,T), tube=(a,b,ra,rb,m,y=0,z=0,s=20)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  frustum([[-.12,-.33],[-.12,.33],[.3,.25],[.3,-.25]],[[-.24,-.3],[-.24,.3],[.1,.22],[.1,-.22]],-.2,.18,G,GN); add(bx(.2,.25,.26,.03),G,.24,0,0,GN); add(bx(.05,.21,.22,.02),CANV,.36,0,0,GN);
  tube(.34,.62,.06,.056,STEEL); for(let i=0;i<7;i++) tube(.4+i*.034,.412+i*.034,.067,.067,STEEL); tube(.62,1.1,.042,.038,STEEL); tube(1.1,2.52,.03,.024,STEEL,0,0,16); tube(1.08,1.13,.045,.045,STEEL); tube(1.78,1.82,.034,.034,STEEL);
  tube(2.5,2.74,.036,.036,STEEL,0,0,16); fuse([0,1,2].map(i=>at(bx(.02,.045,.076),2.56+i*.06,0,0)),DARK,GN); tube(2.73,2.744,.016,.016,GAP,0,0,12);
  tube(.2,.56,.016,.013,STEEL,-.02,.19,12); add(bx(.05,.08,.08,.01),G2,.27,-.02,.19,GN);
  // smoke launchers on the cheeks
  SIDES.forEach(sd=>smoke(.5,.24,sd*.86,sd*.95,3,1,G2,T));
  // gunner's combined sight, armoured, with its shutter folded out
  { const g=group(.32,RF,-.34,T); add(bx(.42,.3,.34,.018),G,0,.15,0,g); add(bx(.012,.18,.25),GAP,.212,.17,0,g); add(bx(.012,.12,.1),GLASS,.218,.18,-.055,g); add(bx(.012,.08,.07),GLASS,.218,.17,.075,g); put(bx(.12,.01,.32),G,.25,.292,0,g,0,0,.12); put(bx(.16,.22,.012),G,.27,.16,-.18,g,0,.25); bolts([-.16,0,.16].flatMap(k=>[[k,.305,-.14],[k,.305,.14]]),'y',STEEL,g,.01); grab([-.07,.3,0],[.07,.3,0],[0,.03,0],STEEL,g); }
  hatch(-.2,RF,-.4,.215,G,T,PI); [-1.7,-.8].forEach(a=>scope(-.2+Math.cos(a)*.3,RF,-.4+Math.sin(a)*.3,a,G2,T,.12));
  // commander: cupola and stabilised panoramic sight
  put(cy(.29,.32,.06,30),G,-.12,RF+.02,.37,T); hatch(-.14,RF+.04,.37,.205,G,T,PI); [-.9,-.3,.3,.9].forEach(a=>scope(-.12+Math.cos(a)*.27,RF+.035,.37+Math.sin(a)*.27,a,G2,T,.11));
  put(cy(.1,.125,.12,24),G2,.38,RF+.05,.3,T); put(cy(.09,.09,.04,24),STEEL,.38,RF+.125,.3,T); add(bx(.22,.24,.23,.022),G,.38,RF+.265,.3,T); add(bx(.012,.13,.13),GLASS,.495,RF+.285,.3,T); add(bx(.012,.045,.05),GLASS,.495,RF+.185,.25,T); add(bx(.25,.012,.26),G2,.385,RF+.39,.3,T);
  // AG-30M grenade launcher in its own cradle at the turret rear
  { const g=group(-.62,RF,0,T); put(cy(.13,.15,.05,26),G2,0,.02,0,g); add(bx(.16,.14,.16,.012),G2,0,.11,0,g); [-.075,.075].forEach(z=>add(bx(.2,.12,.014),G2,.02,.21,z,g)); add(bx(.44,.11,.1,.012),STEEL,.04,.235,0,g); add(bx(.3,.02,.08),STEEL,.02,.3,0,g); put(cy(.027,.03,.26,16),STEEL,.38,.24,0,g,0,0,-HP); put(cy(.034,.034,.05,16),STEEL,.5,.24,0,g,0,0,HP); put(cy(.018,.018,.012,12),GAP,.522,.24,0,g,0,0,HP);
    put(cy(.13,.13,.13,26),E,.02,.22,.15,g,HP); put(cy(.135,.135,.015,26),G2,.02,.22,.215,g,HP); add(bx(.07,.03,.12),G2,.02,.35,.13,g); }
  // twin Kornet launchers on armoured arms either side
  SIDES.forEach(sd=>{ add(bx(.3,.2,.28,.02),G2,-.3,.34,sd*.84,T); put(cy(.07,.07,.24,20),STEEL,-.3,.38,sd*1.02,T,HP); const g=group(-.3,.42,sd*1.2,T); g.rotation.z=.05;
    add(bx(.62,.4,.03,.008),G,0,.02,-sd*.1,g); fuse([-.24,.24].map(x=>at(bx(.03,.42,.2),x,.02,0)),G2,g); add(bx(.62,.016,.2),G,0,.235,0,g);
    [-.075,.105].forEach(y=>{ put(cy(.076,.076,1.2,24),TUBE,.02,y,0,g,0,0,HP); [-.56,-.36,.4,.6].forEach(x=>put(cy(.084,.084,.03,24),x>.5||x<-.5?STEEL:TUBE,.02+x,y,0,g,0,0,HP)); put(cy(.07,.07,.012,22),RUB,.636,y,0,g,0,0,HP); put(cy(.06,.06,.012,22),GAP,-.576,y,0,g,0,0,HP); add(bx(.18,.03,.05),STEEL,-.12,y+.0,sd*.088,g); });
    cable([[-.35,-.05,-sd*.1],[-.42,-.1,-sd*.2],[-.35,-.08,-sd*.32]],.011,RUB,g,10); });
  // aerials, wind sensor, wiring
  whip(-.5,RF-.01,-.42,1.8,T); whip(-.5,RF-.01,.46,1.4,T); put(cy(.02,.028,.05,12),DARK,.08,RF+.02,0,T); put(cy(.01,.01,.3,8),STEEL,.08,RF+.18,0,T); put(cy(.024,.024,.06,12),DARK,.08,RF+.35,0,T);
  cable([[.15,RF+.01,-.2],[-.1,RF+.012,-.08],[-.4,RF+.012,-.2],[-.48,RF+.012,-.36]],.008,RUB,T,14);
  // rear bin with the recognition cloth strapped over the lid
  add(bx(.36,.32,1.1,.02),G,-1.06,.3,0,T); add(bx(.38,.022,1.12,.008),G2,-1.06,.465,0,T); SIDES.forEach(sd=>add(bx(.24,.05,.05),STEEL,-.84,.3,sd*.4,T)); fuse([-.36,.36].map(z=>at(bx(.014,.07,.03),-1.248,.4,z)),STEEL,T); fuse([.2,.3].map(y=>at(bx(.01,.012,1.0),-1.243,y,0)),G2,T);
  cloth(.34,.74,TEAM,-1.06,.487,-.1,T,.02,.003); [-.34,.14].forEach(z=>add(bx(.39,.008,.02),RUB,-1.06,.498,z,T));
}});
