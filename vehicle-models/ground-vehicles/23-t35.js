// T-35 heavy tank, 1936 build: riveted and welded plate hull 9.7 m long, main turret with 76 mm KT-28 on a raised
// platform, two 45 mm and two machine-gun turrets set diagonally around it, deep side screens over small bogie wheels.
// Axes: +X front, +Y up, +Z right. Units = metres. Modelling helpers shared with the T-90M.
registerVehicle({ id:'t35', nation:'Soviet Union', name:'T-35', role:'Soviet five-turret heavy tank (1930s)', build(K){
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
    const OFF=.045, wy = c.wr+(c.lift||.082);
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
    const R=c.wr, tw=c.wt||.185, dw=c.dw||.125, inn=c.tw/2+.02, TY=c.steel?LINK:RUB;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe(c.disc ? c.disc(R,tw) : [[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = c.ribs && fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*(c.br||.105), tw/2+(c.by||0), Math.sin(a)*(c.br||.105)); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]],18);
    const teeth=c.teeth||14, gs=new THREE.Shape(), r0=c.sp[2];
    for(let i=0;i<teeth;i++){ const a=i/teeth*PI*2, s=PI/teeth; [[-.62,r0-.035],[-.3,r0+.05],[.3,r0+.05],[.62,r0-.035]].forEach(([k,r],j)=>{ const q=a+k*s; (i||j)?gs.lineTo(Math.cos(q)*r,Math.sin(q)*r):gs.moveTo(Math.cos(q)*r,Math.sin(q)*r); }); }
    for(let i=0;i<7;i++){ const a=i/7*PI*2, h=new THREE.Path(); h.absarc(Math.cos(a)*r0*.66,Math.sin(a)*r0*.66,.036,0,PI*2,true); gs.holes.push(h); }
    const gearG = new THREE.ExtrudeGeometry(gs,{depth:.035,bevelEnabled:false,curveSegments:8}); gearG.translate(0,0,-.0175);
    const sHubG = lathe([[r0*.86,-.02],[r0*.8,.0],[.17,.03],[.15,.075],[.11,.095],[.105,.115],[0,.12]],20);
    const ir=c.id[2], idG = lathe([[ir-.03,-.045],[ir,-.045],[ir,.045],[ir-.03,.045],[ir-.045,.012],[.12,.0],[.095,.045],[.08,.06],[0,.062]],24);
    const idRib = fuse(Array.from({length:8},(_,i)=>({g:bx(+(ir-.15).toFixed(3),.03,.02), m:new THREE.Matrix4().makeRotationY(i/8*PI*2).multiply(new THREE.Matrix4().makeTranslation((ir+.08)/2,.015,0))})));
    (c.units||SIDES.map(k=>[k*c.tz,k])).forEach(([z,sd]) => {
      const face=sd*HP;
      for(let i=0;i<n;i++){ const u=(i+.35)*step, a=posAt(u-step*.5), b=posAt(u+step*.5), th=Math.atan2(b[1]-a[1],b[0]-a[0]), q=[(a[0]+b[0])/2,(a[1]+b[1])/2];
        const m=put(linkG,LINK,q[0],q[1],z,undefined,0,0,th); m.name='track'; if(padG) put(padG,RUB,q[0],q[1],z,undefined,0,0,th).name='track'; }
      c.wx.forEach((x,i) => {
        put(tyreG,TY,x,wy,z+sd*dw,undefined,face); put(tyreG,TY,x,wy,z-sd*dw,undefined,face);
        put(discG,c.wm,x,wy,z+sd*dw,undefined,face); put(backG,c.wm,x,wy,z-sd*dw,undefined,face); put(discG,c.wm,x,wy,z-sd*dw,undefined,face);
        if(ribG) put(ribG,c.wm,x,wy,z+sd*dw,undefined,face); put(hubG,c.wm,x,wy,z+sd*(dw+tw/2+.0075),undefined,face); put(boltG,STEEL,x,wy,z+sd*dw,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*(inn-.1),undefined,HP);
        beam([x,wy,z-sd*inn],[x+.27,wy+.16,z-sd*inn],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*(inn+.01),undefined,HP);
        if(!c.nodamp&&(i<2||i===5)) rod([x+.03,wy+.05,z-sd*(inn+.08)],[x+.33,wy+.42,z-sd*(inn+.08)],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*inn,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*inn],[c.id[0]-.3,c.id[1]+.06,z-sd*inn],.11,.07,c.wm);
      if(!c.noroll) c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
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
  // two-faced armour wedge (upper and lower plates meeting at a nose edge), plan quads i0,i1 inner / o0,o1 outer
  function wedge(i0,i1,o0,o1,yb,ym,yt,kb,kt,mat,par){
    const mix=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t], mid=[i0,o0,o1,i1];
    frustum([i0,mix(i0,o0,kb),mix(i1,o1,kb),i1],mid,yb,ym,mat,par); frustum(mid,[i0,mix(i0,o0,kt),mix(i1,o1,kt),i1],ym,yt,mat,par);
    // cover bolts on the sloped upper plate and a lifting ring
    const pt=(u,v)=>{ const m=mix(o0,o1,u), t=mix(mix(i0,o0,kt),mix(i1,o1,kt),u); return [m[0]+(t[0]-m[0])*v, ym+(yt-ym)*v+.004, m[1]+(t[1]-m[1])*v]; };
    bolts([[.1,.1],[.5,.1],[.9,.1],[.1,.9],[.9,.9]].map(([u,v])=>pt(u,v)),'y',STEEL,par,.012);
  }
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
  // flat armour plate frame: +x from a to b, +y = plate normal
  function face(a,b,c){ const A=V(...a), u=V(...b).sub(A).normalize(), n=u.clone().cross(V(...c).sub(A)).normalize(); if(n.y<0) n.negate();
    const g=group(...a); g.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(u,n,u.clone().cross(n))); return g; }
  // turned gun tube along +x from [radius, x] stations
  const barrel = (pts,mat,par,s=26) => put(lathe(pts,s),mat,0,0,0,par,0,0,-HP);
  // slotted muzzle brake openings: rings of narrow ports either side of the tube
  function ports(x0,n,dx,r,par,len=.05){ const l=[]; for(let i=0;i<n;i++) for(let k=0;k<10;k++){ const a=(k<5?0:PI)+((k%5)-2)*.46, m=new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(x0+i*dx,0,r)); l.push({g:bx(dx*.42,len,.012),m}); } fuse(l,GAP,par); }
  // belt-fed medium machine gun barrel in its armoured sleeve, along +x
  const mgun = (x,y,z,par,r=.02,L=.42) => { put(cy(r*1.7,r*1.9,L*.45,14),STEEL,x+L*.22,y,z,par,0,0,-HP); put(cy(r,r,L,12),STEEL,x+L*.5,y,z,par,0,0,-HP); put(cy(r*1.3,r*.9,.05,12),DARK,x+L,y,z,par,0,0,HP); };
  const {plate} = K;
  const G = paint(0x596141), GS = paint(0x596141,{flatShading:false}), E = paint(0x535b3b), W = paint(0x4c5339), MUFF = M(0x37312a,{roughness:.95,flatShading:false});
  const rv = (a,b,n,dir,par,mat=G,r=.011) => bolts(Array.from({length:n},(_,i)=>{ const t=i/(n-1); return [a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]; }),dir,mat,par,r);
  const ring = (R,y,n,par,skip=()=>false,out=true) => fuse(Array.from({length:n},(_,i)=>i/n*PI*2).filter(a=>!skip(a>PI?a-2*PI:a)).map(a=>({g:cy(.011,.011,.018,6), m:new THREE.Matrix4().makeRotationY(-a).multiply(new THREE.Matrix4().makeTranslation(R,y,0)).multiply(new THREE.Matrix4().makeRotationZ(out?HP:0))})),G,par);
  // =====================================================================
  // HULL
  // =====================================================================
  const RF=1.85, FY=1.5;
  extrude([[-4.5,.66],[-4.25,.53],[3.86,.53],[4.5,.92],[4.55,1.2],[4.2,1.5],[-4.5,1.5]],1.98,G,0,undefined,.01);
  extrude([[-4.46,1.48],[4.22,1.48],[3.5,RF],[-4.12,RF],[-4.46,1.66]],1.96,G,0,undefined,.01);
  const PED=[[-.86,-.97],[1.18,-.97],[1.46,-.62],[1.46,.62],[1.18,.97],[-.86,.97],[-1.1,.62],[-1.1,-.62]];
  frustum(PED.map(([x,z])=>[x*1.02,z]),PED.map(([x,z])=>[x,z*.97]),RF-.01,2.12,G);
  SIDES.forEach(sd=>{
    rv([3.45,RF+.004,sd*.93],[-4.05,RF+.004,sd*.93],58,'y'); rv([3.6,1.545,sd*.985],[-4.4,1.545,sd*.985],62,'z'); rv([3.4,1.8,sd*.985],[-4.05,1.8,sd*.985],58,'z');
    [2.9,1.5,-1.15,-2.9].forEach(x=>{ add(bx(.05,.3,.008),G,x,1.68,sd*.984); rv([x,1.58,sd*.99],[x,1.78,sd*.99],4,'z'); });
    rv([1.1,2.125,sd*.88],[-.8,2.125,sd*.88],15,'y'); rv([1.1,1.92,sd*.972],[-.8,1.92,sd*.972],15,'z'); rv([1.1,2.06,sd*.958],[-.8,2.06,sd*.958],15,'z');
    [[2.95,.05],[.2,.05]].forEach(([x])=>{ put(cy(.05,.055,.03,16),G,x,1.7,sd*.995,undefined,HP); put(cy(.012,.012,.04,8),STEEL,x,1.7,sd*1.005,undefined,HP); });
    [2.1,-1.7].forEach(x=>grab([x-.13,1.73,sd*.98],[x+.13,1.73,sd*.98],[0,0,sd*.05],STEEL));
  });
  [2.98,1.52,-1.16,-2.86].forEach(x=>{ add(bx(.045,.008,1.92),G,x,RF+.004,0); rv([x,RF+.01,-.85],[x,RF+.01,.85],15,'y'); });
  // driver's cabin in the bow
  { const a=[[4.24,-.43],[4.24,.43],[3.2,.43],[3.2,-.43]]; frustum(a,[[4.2,-.41],[4.2,.41],[3.2,.41],[3.2,-.41]],1.48,1.99,G); add(bx(1.04,.014,.86),G,3.69,1.995,0);
    add(bx(.03,.27,.44,.008),G,4.235,1.79,0); add(bx(.012,.022,.26),GAP,4.252,1.83,0); add(bx(.012,.05,.14),GLASS,4.247,1.76,0); fuse([-.15,.15].map(z=>at(cy(.014,.014,.1,8),4.245,1.935,z,HP)),STEEL); grab([4.25,1.69,-.07],[4.25,1.69,.07],[.03,0,0],STEEL);
    rv([4.235,1.53,-.38],[4.235,1.53,.38],8,'x'); rv([4.215,1.965,-.38],[4.215,1.965,.38],8,'x'); SIDES.forEach(sd=>{ rv([4.12,1.95,sd*.413],[3.3,1.95,sd*.413],9,'z'); rv([4.12,1.89,sd*.42],[4.12,1.56,sd*.43],4,'z'); });
    put(bx(.5,.025,.56,.006),G,3.66,2.008,0); fuse([-.18,.18].map(z=>at(cy(.013,.013,.1,8),3.42,2.02,z,HP)),STEEL); scope(4.02,2.0,-.22,0,G,undefined,.13); grab([3.72,2.02,.12],[3.84,2.02,.12],[0,.03,0],STEEL); }
  // bow plates: seams, rivets, hooks, horn, spare links
  rv([4.555,1.16,-.92],[4.555,1.16,.92],18,'x'); rv([4.5,.98,-.92],[4.5,.98,.92],18,'x'); [-.68,.68].forEach(z=>{ hook(4.55,1.02,z,1,G); }); add(bx(.012,.2,.34),G,4.53,.98,0);
  { const P=group(4.22,1.48,0); P.rotation.z=-Math.atan2(RF-1.48,.72); [-.7,.7].forEach(z=>{ [-.62,-.46,-.3].forEach(x=>{ add(bx(.15,.032,.4),LINK,x,.018,z,P); add(bx(.05,.06,.03),LINK,x,.045,z,P); }); [-.12,.12].forEach(k=>add(bx(.52,.012,.03),STEEL,-.46,.042,z+k,P)); rv([-.08,.004,z-.24],[-.08,.004,z+.24],5,'y',P); }); }
  // ---------- fenders, lamps, stowage ----------
  SIDES.forEach(sd=>{
    add(bx(8.3,.016,.63),G,-.05,FY+.008,sd*1.31); add(bx(8.3,.04,.012),G,-.05,FY-.008,sd*1.622); rv([4.0,FY+.018,sd*1.58],[-4.1,FY+.018,sd*1.58],62,'y');
    { const f=(k,cx)=>{ const a=r=>Array.from({length:10},(_,i)=>[cx+k*Math.sin(i/9*1.05)*r,.89+Math.cos(i/9*1.05)*r]); return [...a(.612),...a(.627).reverse()]; }; extrude(f(1,4.08),.63,GS,sd*1.31,undefined,0); extrude(f(-1,-4.18),.63,GS,sd*1.31,undefined,0); }
    [3.3,1.1,-1.1,-3.3].forEach(x=>add(bx(.03,.1,.56),G,x,1.44,sd*1.3));
    light(3.98,1.71,sd*1.34,sd,G,undefined,false); cable([[3.92,1.66,sd*1.34],[3.7,1.53,sd*1.25],[3.45,1.53,sd*1.05],[3.4,1.62,sd*.98]],.008,RUB,undefined,14);
    // steel tow cable hung along the superstructure
    towCable([[2.5,1.6,sd*1.03],[2.0,1.535,sd*1.06],[.6,1.535,sd*1.08],[-1.2,1.535,sd*1.07],[-2.4,1.535,sd*1.05],[-2.75,1.6,sd*1.02]]); [1.7,.4,-1.0,-2.2].forEach(x=>add(bx(.03,.04,.07),STEEL,x,1.53,sd*1.07));
    // smoke-generator boxes amidships, tool bins either side
    { const x=.18; frustum([[x+.62,sd*1.16],[x+.62,sd*1.58],[x-.62,sd*1.58],[x-.62,sd*1.16]],[[x+.6,sd*1.16],[x+.6,sd*1.52],[x-.6,sd*1.52],[x-.6,sd*1.16]],FY+.014,1.83,G); rv([x+.55,1.76,sd*1.54],[x-.55,1.76,sd*1.54],10,'z'); rv([x+.55,1.57,sd*1.575],[x-.55,1.57,sd*1.575],10,'z'); add(bx(1.23,.012,.38),G,x,1.836,sd*1.34); put(cy(.04,.045,.05,14),G,x+.35,1.85,sd*1.34); }
    bin(sd>0?1.62:1.7,FY+.016,sd*1.37,.92,.27,.36,sd,E); bin(-1.72,FY+.016,sd*1.37,.84,.25,.34,sd,G);
    fuse([[3.0],[-3.85]].map(([x])=>at(tor(.04,.011,6,14),x,FY+.055,sd*1.56)),STEEL);
  });
  tools(2.72,FY+.018,1.36,.02); { const g=group(2.75,FY+.02,-1.36); add(bx(.62,.012,.11),STEEL,0,.03,.08,g); add(bx(.13,.03,.13),WOOD,.36,.03,.08,g); put(cy(.06,.075,.3,16),E,-.1,.08,-.1,g,0,0,HP); put(cy(.03,.03,.2,12),STEEL,.14,.08,-.1,g,0,0,HP); [-.24,.16].forEach(k=>add(bx(.03,.14,.03),STEEL,k,.07,-.1,g)); }
  [-2.42,-2.62,-2.82].forEach(x=>{ add(bx(.15,.032,.42),LINK,x,FY+.034,-1.34); add(bx(.05,.06,.03),LINK,x,FY+.06,-1.34); }); add(bx(.6,.012,.03),STEEL,-2.62,FY+.058,-1.46);
  put(cy(.085,.085,.8,14),CANV,-2.62,FY+.1,1.36,undefined,0,0,HP); [-.25,.25].forEach(k=>put(tor(.088,.007,5,16),RUB,-2.62+k,FY+.1,1.36,undefined,0,HP));

  // ---------- side screens: six plates with cover strips, mud slots and access flaps ----------
  SIDES.forEach(sd=>{ const z=sd*1.6, f=sd*1.612;
    { const p=[[-3.78,.5],[3.35,.5]]; for(let i=1;i<=12;i++){ const a=i/12*HP; p.push([3.35+Math.sin(a)*.62,1.12-Math.cos(a)*.62]); } p.push([3.97,1.49],[-3.78,1.49]); extrude(p,.016,G,z,undefined,0); }
    const w=1.2, x0=-3.72;
    for(let i=0;i<6;i++){ const a=x0+i*w, m=a+w/2; if(i) { add(bx(.075,.97,.01),G,a,.995,f); rv([a-.022,.55,f+sd*.006],[a-.022,1.42,f+sd*.006],11,'z'); rv([a+.022,.55,f+sd*.006],[a+.022,1.42,f+sd*.006],11,'z'); }
      add(bx(.4,.1,.006),GAP,m,.655,f-sd*.002); fuse([at(bx(.44,.014,.016),m,.712,f),at(bx(.44,.014,.016),m,.598,f)],G);
      if(i%2){ add(bx(.34,.3,.012),E,m,1.12,f); bolts([[m-.13,1.23,f+sd*.008],[m+.13,1.23,f+sd*.008],[m-.13,1.01,f+sd*.008],[m+.13,1.01,f+sd*.008]],'z',STEEL); fuse([-.1,.1].map(k=>at(cy(.011,.011,.07,8),m+k,1.275,f+sd*.004,0,0,HP)),STEEL); }
      rv([a+.08,1.36,f],[a+w-.08,1.36,f],10,'z'); }
    rv([-3.7,.53,f],[3.4,.53,f],56,'z'); { const p=[]; for(let i=1;i<=9;i++){ const a=i/9*HP; p.push([3.35+Math.sin(a)*.585,1.12-Math.cos(a)*.585,f]); } bolts(p,'z',G,undefined,.011); }
    add(bx(7.76,.022,.02),G,.09,1.47,f);
    // slim recognition line under the fender edge
    add(bx(7.7,.045,.008),TEAM,.1,1.44,f+sd*.006);
  });
  runningGear({tz:1.29,tw:.52,pitch:.16,lift:.089,wr:.25,wt:.09,dw:.115,wx:[3.02,2.3,1.42,.7,-.18,-.9,-1.78,-2.5],id:[4.02,.84,.33],sp:[-4.04,.84,.33],rr:[3.05,1.85,.65,-.55,-1.75,-2.95],ry:1.14,rin:.02,sag:.016,nodamp:true,wm:W,bolts:6,br:.09,ribs:0,teeth:15});
  SIDES.forEach(sd=>[2.66,1.06,-.54,-2.14].forEach(x=>{ add(bx(.8,.1,.09,.015),W,x,.42,sd*1.53); put(cy(.06,.06,.4,14),STEEL,x,.5,sd*1.35,undefined,HP); [-.1,.1].forEach(k=>put(cy(.055,.055,.34,12),STEEL,x+k,.68,sd*1.53)); }));

  // =====================================================================
  // MAIN TURRET (76.2 mm KT-28)
  // =====================================================================
  const drumT=(R,h,g)=>{ put(lathe([[R+.07,0],[R+.07,.04],[R+.02,.05],[R+.02,.07],[R,.075],[R-.012,h-.03],[R-.03,h],[0,h+.012]],48),GS,0,0,0,g); };
  const port=(R,y,a,g)=>{ const q=group(Math.cos(a)*R,y,Math.sin(a)*R,g); q.rotation.y=-a; add(bx(.03,.09,.2,.008),G,0,0,0,q); add(bx(.008,.016,.13),GAP,.017,.01,0,q); };
  const plug=(R,y,a,g)=>{ const q=group(Math.cos(a)*R,y,Math.sin(a)*R,g); q.rotation.y=-a; put(cy(.045,.05,.04,16),G,.005,0,0,q,0,0,HP); put(cy(.011,.011,.05,8),STEEL,.015,0,0,q,0,0,HP); };
  const T=group(.2,2.12,0), TH=.84;
  drumT(.95,TH,T); ring(1.0,.045,44,T,undefined,false); ring(.952,.13,52,T,a=>Math.abs(a)<.42||Math.abs(a)>2.5); ring(.94,.77,52,T,a=>Math.abs(a)>2.5||Math.abs(a)<.35);
  [.9,1.9,-.9,-1.9].forEach(a=>{ const q=group(Math.cos(a)*.948,.44,Math.sin(a)*.948,T); q.rotation.y=-a; add(bx(.01,.68,.07),G,0,0,0,q); rv([.004,-.3,-.02],[.004,.3,-.02],9,'x',q); });
  // rear niche with its door and ball mount
  extrude([[-.72,.1],[-1.3,.1],[-1.34,.14],[-1.34,TH-.05],[-1.3,TH],[-.72,TH]],1.06,G,0,T,.02); rv([-1.25,TH+.004,-.48],[-1.25,TH+.004,.48],9,'y',T); SIDES.forEach(sd=>{ rv([-.92,.74,sd*.53],[-1.28,.74,sd*.53],5,'z',T); rv([-.92,.17,sd*.53],[-1.28,.17,sd*.53],5,'z',T); rv([-.8,TH+.004,sd*.48],[-1.2,TH+.004,sd*.48],5,'y',T); });
  add(bx(.014,.54,.6),G,-1.345,.44,0,T); bolts([[-1.353,.66,-.24],[-1.353,.66,.24],[-1.353,.22,-.24],[-1.353,.22,.24],[-1.353,.44,-.26],[-1.353,.44,.26]],'x',STEEL,T); { const b=group(-1.33,.47,0,T); b.rotation.y=PI; put(new THREE.SphereGeometry(.085,18,12),GS,0,0,0,b); mgun(.06,0,0,b,.014,.36); }
  // gun: curved mantlet in a framed opening, recoil jacket, stubby tube
  const GN=group(.82,.47,0,T);
  add(bx(.2,.58,.74,.02),G,.06,0,0,GN); put(cy(.25,.25,.6,28),GS,.12,0,0,GN,HP); [-.33,.33].forEach(z=>add(bx(.26,.52,.03,.008),G,.16,0,z,GN)); bolts([-.24,-.08,.08,.24].flatMap(y=>[[.165,y,-.355],[.165,y,.355]]),'x',G,GN);
  barrel([[.17,.3],[.17,.4],[.13,.43],[.128,.86],[.118,.89],[.085,.9],[.075,.93],[.062,1.5],[.062,1.58],[.072,1.59],[.072,1.68],[.04,1.68],[.038,1.6],[0,1.58]],GS,GN); put(cy(.037,.037,.01,16),GAP,1.677,0,0,GN,0,0,HP); [.46,.84].forEach(x=>put(cy(.133,.133,.02,24),STEEL,x,0,0,GN,0,0,HP)); put(cy(.04,.04,.42,14),G,.62,.13,0,GN,0,0,HP);
  { const a=.62, b=group(Math.cos(a)*.95,.47,Math.sin(a)*.95,T); b.rotation.y=-a; put(cy(.13,.14,.04,20),G,0,0,0,b,0,0,HP); put(new THREE.SphereGeometry(.085,18,12),GS,.03,0,0,b); mgun(.08,0,0,b,.014,.4); }
  [1.35,2.2,-1.35,-2.2].forEach(a=>port(.952,.52,a,T)); [1.6,-1.6].forEach(a=>plug(.952,.33,a,T));
  // roof: two hatches, armoured periscopes, ventilator, folded anti-aircraft mount
  [-.42,.42].forEach(z=>hatch(-.28,TH,z,.25,G,T,PI)); [[.36,-.42],[.36,.42]].forEach(([x,z])=>{ put(cy(.085,.1,.06,20),G,x,TH+.03,z,T); put(cy(.065,.07,.17,20),G,x,TH+.13,z,T); add(bx(.012,.05,.07),GLASS,x+.066,TH+.17,z,T); put(cy(.075,.075,.014,20),G,x,TH+.222,z,T); });
  put(lathe([[.15,0],[.15,.03],[.11,.07],[0,.085]],24),G,.12,TH+.004,0,T); [[.62,.0],[-.75,.55],[-.75,-.55]].forEach(([x,z])=>put(tor(.045,.013,6,14),STEEL,x,TH+.045,z,T)); put(bx(.012,.006,1.3),G,.0,TH+.008,0,T); 
  { const m=group(-.28,TH+.1,.42,T); put(tor(.29,.013,8,30),STEEL,0,0,0,m,HP); rod([-.29,0,0],[-.34,.26,0],.014,STEEL,m); const d=group(-.34,.28,0,m); d.rotation.z=.12; add(bx(.42,.07,.05,.008),STEEL,0,0,0,d); put(cy(.022,.026,.2,14),STEEL,.3,0,0,d,0,0,-HP); put(cy(.013,.013,.4,12),STEEL,.52,0,0,d,0,0,HP); put(cy(.022,.017,.05,12),DARK,.72,0,0,d,0,0,HP); put(cy(.095,.095,.045,22),STEEL,-.02,.06,0,d); rod([-.2,0,0],[-.42,-.03,0],.012,STEEL,d); add(bx(.03,.1,.025),DARK,-.14,-.07,0,d); }
  // hand-rail aerial on insulated posts
  put(tor(1.12,.014,8,72),STEEL,0,TH+.03,0,T,HP); for(let i=0;i<8;i++){ const a=(i+.5)*PI/4, c=Math.cos(a), s=Math.sin(a), back=c<-.8, r=back?1.12:.94; rod(back?[c*r,TH-.02,s*r]:[c*r,.68,s*r],back?[c*1.12,TH+.03,s*1.12]:[c*1.12,TH+.03,s*1.12],.01,STEEL,T); put(cy(.02,.02,.05,10),RUB,c*1.12,TH+.03,s*1.12,T); }
  // painted recognition band round the turret, broken at gun and niche
  [[.36+HP-2.45,1.95],[-(.36+HP-2.45)-1.95+PI*2,1.95]].forEach(([t,l])=>add(new THREE.CylinderGeometry(.9545,.9565,.06,40,1,true,t<0?t+PI*2:t,l),TEAM,0,.645,0,T));
  SIDES.forEach(sd=>add(bx(.42,.06,.006),TEAM,-1.1,.645,sd*.5325,T));

  // =====================================================================
  // 45 mm turrets (front right, rear left) and machine-gun turrets (front left, rear right)
  // =====================================================================
  function medium(x,z,ry){ const g=group(x,RF,z); g.rotation.y=ry; const h=.62, R=.58;
    put(cy(.68,.7,.05,40),G,0,.02,0,g); ring(.66,.05,30,g,undefined,false); const t=group(0,.04,0,g); drumT(R,h,t); ring(R+.002,.13,34,t,a=>Math.abs(a)<.45||Math.abs(a)>2.5); ring(R-.008,h-.07,34,t,a=>Math.abs(a)<.4||Math.abs(a)>2.5);
    extrude([[-.42,.14],[-.84,.16],[-.88,.2],[-.88,h-.05],[-.84,h],[-.42,h]],.66,G,0,t,.015); SIDES.forEach(sd=>rv([-.6,h-.06,sd*.33],[-.83,h-.06,sd*.33],4,'z',t)); rv([-.883,h-.06,-.28],[-.883,h-.06,.28],6,'x',t); add(bx(.012,.3,.4),G,-.884,.38,0,t);
    add(bx(.16,.36,.46,.015),G,.54,.33,0,t); put(cy(.17,.17,.36,24),GS,.58,.33,0,t,HP); bolts([[.625,.47,-.2],[.625,.47,.2],[.625,.19,-.2],[.625,.19,.2]],'x',G,t);
    const n=group(.62,.33,0,t); barrel([[.085,.1],[.085,.2],[.066,.22],[.064,.5],[.045,.52],[.04,.9],[.033,1.48],[.04,1.49],[.04,1.55],[.024,1.55],[.022,1.5],[0,1.49]],GS,n,20); put(cy(.022,.022,.01,14),GAP,1.548,0,0,n,0,0,HP); mgun(.12,0,.12,n,.012,.26);
    hatch(-.16,h,0,.24,G,t,PI); [[.3,-.24],[.3,.22]].forEach(([a,b])=>{ put(cy(.05,.06,.14,18),G,a,h+.07,b,t); add(bx(.01,.04,.05),GLASS,a+.052,h+.1,b,t); put(cy(.06,.06,.012,18),G,a,h+.146,b,t); });
    [1.2,-1.2].forEach(a=>port(R,.4,a,t)); [1.75,-1.75].forEach(a=>plug(R,.3,a,t)); SIDES.forEach(sd=>grab([-.5,.5,sd*.33],[-.8,.5,sd*.33],[0,0,sd*.05],STEEL,t)); put(tor(.035,.011,6,12),STEEL,.02,h+.04,.42,t); put(tor(.035,.011,6,12),STEEL,.02,h+.04,-.42,t); }
  medium(2.2,.36,.1); medium(-1.72,-.36,PI-.22);
  function small(x,z,ry){ const g=group(x,RF,z); g.rotation.y=ry; const h=.56, R=.43;
    put(cy(.52,.54,.05,36),G,0,.02,0,g); ring(.5,.05,24,g,undefined,false); const t=group(0,.04,0,g); drumT(R,h,t); ring(R+.002,.13,26,t); ring(R-.008,h-.06,26,t);
    const b=group(R-.01,.33,0,t); put(cy(.13,.14,.05,22),G,0,0,0,b,0,0,HP); put(new THREE.SphereGeometry(.085,18,12),GS,.03,0,0,b); mgun(.08,0,0,b,.014,.44); bolts(Array.from({length:6},(_,i)=>[.028,Math.cos(i*PI/3)*.115,Math.sin(i*PI/3)*.115]),'x',STEEL,b,.009);
    hatch(-.08,h,0,.2,G,t,PI); put(cy(.045,.055,.12,16),G,.26,h+.06,-.14,t); add(bx(.01,.035,.045),GLASS,.308,h+.09,-.14,t); [1.15,-1.15,PI].forEach(a=>port(R,.4,a,t)); }
  small(2.42,-.52,-.12); small(-2.22,.5,PI+.25);

  // =====================================================================
  // ENGINE DECK AND STERN
  // =====================================================================
  grille(-3.12,RF,-.6,.44,.6,8,G); grille(-3.12,RF,.6,.44,.6,8,G); panel(-3.12,RF,0,.44,.46,G); grab([-3.18,RF+.02,0],[-3.06,RF+.02,0],[0,.04,0],STEEL);
  // cooling-fan outlet under a round guard
  put(cy(.33,.34,.05,36),G,-3.74,RF+.02,0); put(cy(.3,.3,.052,36),GAP,-3.74,RF+.022,0); fuse([...[.09,.17,.25].map(r=>at(tor(r,.008,5,32),-3.74,RF+.055,0,HP)),...Array.from({length:4},(_,i)=>at(bx(.62,.012,.018),-3.74,RF+.053,0,0,i*PI/4))],G); bolts(Array.from({length:12},(_,i)=>[-3.74+Math.cos(i*PI/6)*.315,RF+.05,Math.sin(i*PI/6)*.315]),'y',STEEL);
  // silencers along both sides of the deck, pipes turned out over the stern
  SIDES.forEach(sd=>{ const z=sd*.68, y=RF+.13; put(lathe([[0,-.36],[.1,-.36],[.115,-.345],[.115,.345],[.1,.36],[0,.36]],24),MUFF,-3.78,y,z,undefined,0,0,HP); [-.22,.22].forEach(k=>{ put(tor(.117,.008,5,24),STEEL,-3.78+k,y,z,undefined,0,HP); add(bx(.05,.05,.16),STEEL,-3.78+k,RF+.02,z); });
    cable([[-4.1,y,z],[-4.3,y,z],[-4.45,y-.05,z],[-4.62,y-.2,z]],.035,MUFF,undefined,20); put(cy(.028,.028,.01,14),SOOT,-4.622,y-.205,z,undefined,0,0,.7-HP); rod([-3.45,y,z],[-3.3,RF,z+sd*.05],.035,MUFF,undefined,12);
    put(cy(.065,.07,.03,18),G,-2.84,RF+.015,sd*.82); put(tor(.04,.012,6,14),STEEL,-4.05,RF+.035,sd*.88); });
  { const P=group(-4.12,RF,0); P.rotation.z=Math.atan2(.19,.34); for(let i=0;i<4;i++) put(bx(.06,.01,1.0),G,-.07-i*.075,.03,0,P,0,0,-.35); add(bx(.32,.012,1.02),GAP,-.18,.004,0,P); [-.52,.52].forEach(z=>add(bx(.34,.04,.03),G,-.18,.02,z,P)); add(bx(.34,.006,.5),SOOT,-.18,.012,0,P); }
  rv([-4.505,1.44,-.92],[-4.505,1.44,.92],18,'x'); rv([-4.505,.74,-.92],[-4.505,.74,.92],18,'x'); add(bx(.014,.48,.74),G,-4.505,1.08,0); bolts([-.3,-.1,.1,.3].flatMap(z=>[[-4.515,1.28,z],[-4.515,.88,z]]),'x',STEEL); [-.7,.7].forEach(z=>hook(-4.53,.86,z,-1,G)); add(bx(.14,.1,.14,.015),STEEL,-4.55,.72,0);
  [-.8,.8].forEach(z=>{ add(bx(.05,.1,.12,.01),G,-4.52,1.3,z); add(bx(.012,.06,.08),TAIL,-4.55,1.3,z); });
  // recognition cloth lashed over the forward deck behind the main turret
  cloth(.5,.72,TEAM,-2.62,RF+.022,-.05,undefined,.03); [-2.76,-2.48].forEach(x=>add(bx(.02,.008,.86),RUB,x,RF+.034,-.05));
}});
