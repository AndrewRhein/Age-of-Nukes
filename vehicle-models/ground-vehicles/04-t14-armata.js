// T-14 Armata: seven-wheel hull, crew capsule in the nose, unmanned turret with Afganit tubes.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'t14-armata', nation:'Russia', name:'T-14 Armata', role:'Next-generation main battle tank', build(K){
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
  // flat-bar cage: thin horizontal slats on posts between plan points
  function slat(p,q,y0,y1,n,posts,mat,par){
    const L=Math.hypot(q[0]-p[0],q[1]-p[1]), a=-Math.atan2(q[1]-p[1],q[0]-p[0]), cx=(p[0]+q[0])/2, cz=(p[1]+q[1])/2;
    for(let i=0;i<n;i++) put(bx(+L.toFixed(3),.028,.007),mat,cx,y0+(y1-y0)*i/(n-1),cz,par,0,a,0);
    for(let i=0;i<posts;i++){ const t=i/(posts-1); put(bx(.022,y1-y0+.03,.022),mat,p[0]+(q[0]-p[0])*t,(y0+y1)/2,p[1]+(q[1]-p[1])*t,par,0,a,0); }
  }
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
  function drum(x,y,z,mat,wall){
    put(lathe([[0,-.43],[.255,-.43],[.262,-.44],[.283,-.44],[.283,-.16],[.292,-.15],[.292,-.13],[.283,-.12],[.283,.12],[.292,.13],[.292,.15],[.283,.16],[.283,.44],[.262,.44],[.255,.43],[0,.43]],28),mat,x,y,z,undefined,HP);
    put(cy(.028,.028,.02,10),STEEL,x+.05,y+.17,z+.435,undefined,HP);
    [-.27,.27].forEach(k=>{ put(tor(.292,.008,5,28),STEEL,x,y,z+k); beam([x+.02,y-.3,z+k],[wall,y-.32,z+k],.05,.03,STEEL); beam([x+.02,y-.3,z+k],[wall,y-.02,z+k],.03,.02,STEEL); add(bx(.03,.42,.05),STEEL,wall-.02,y-.17,z+k); });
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
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  function sosna(x,y,z,G,T){ const g=group(x,y,z,T); add(bx(.5,.34,.4,.018),G,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),G,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),G,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),G,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
  const G = paint(0x525c3b), G2 = paint(0x4b5536,{flatShading:false}), GS = paint(0x525c3b,{flatShading:false}), E = paint(0x4c5638), W = paint(0x474f35), RAD = M(0x3b4033,{roughness:.55});
  // =====================================================================
  // HULL: 8.7 m, sponsons over the tracks, long shallow glacis
  // =====================================================================
  const DECK=1.60, GX=2.42, SL=.262, GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL;
  extrude([[-4.3,.66],[-4.1,.48],[3.55,.48],[4.28,.98],[4.28,1.09],[-4.3,1.09]],2.14,G,0,undefined,.012);
  extrude([[-4.34,1.07],[4.24,1.07],[4.35,1.095],[GX,DECK],[-4.2,DECK],[-4.34,1.54]],2.9,G,0,undefined,.01);
  // sponson edges, chamfered down to the skirt line
  SIDES.forEach(sd => {
    frustum([[-4.34,sd*1.4],[-4.34,sd*1.715],[4.2,sd*1.715],[4.33,sd*1.4]],[[-4.34,sd*1.4],[-4.34,sd*1.715],[3.42,sd*1.715],[3.42,sd*1.4]],1.07,1.335,G);
    frustum([[-4.34,sd*1.4],[-4.34,sd*1.715],[3.42,sd*1.715],[3.42,sd*1.4]],[[-4.25,sd*1.4],[-4.25,sd*1.5],[2.42,sd*1.5],[2.42,sd*1.4]],1.335,DECK-.004,G);
    put(bx(.02,.3,.58),RUB,4.3,.93,sd*1.42,undefined,0,0,.14); put(bx(.02,.42,.58),RUB,-4.33,.92,sd*1.42);
    bolts(row(1.18,1.66,6,z=>[4.315,1.05,sd*z]),'x',STEEL);
  });
  fuse([at(bx(.014,.012,2.86),GX,DECK+.002,0),at(bx(.014,.014,2.8),4.33,1.1,0),at(bx(6.5,.012,.014),-.85,DECK,1.45),at(bx(6.5,.012,.014),-.85,DECK,-1.45)],G);
  // lower nose: bolted plate, dozer blade, towing eyes
  put(bx(.03,.6,2.0,.01),G,3.93,.71,0,undefined,0,0,-.97); [-.7,0,.7].forEach(z=>put(bx(.05,.5,.05),G,3.955,.7,z,undefined,0,0,-.97)); bolts(row(-.95,.95,9,z=>[4.29,1.03,z]),'x',STEEL);
  [-.8,.8].forEach(z=>hook(4.33,.98,z,1,G));
  // glacis plates in their own frame: +x down the slope, +y plate normal
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  [[.1,.62,3],[.65,1.17,3],[1.2,1.72,3]].forEach(([a,b,n],r)=>{ const w=2.76/n; for(let i=0;i<n;i++){ const z=(i-(n-1)/2)*w, l=b-a, cx=(a+b)/2;
    add(bx(l,.035,w-.02,.01),(i+r)%3===1?E:G,cx,.014,z,GF);
    bolts([...row(z-w/2+.07,z+w/2-.07,5,q=>[a+.045,.034,q]),...row(z-w/2+.07,z+w/2-.07,5,q=>[b-.045,.034,q])],'y',STEEL,GF,.011);
    if(r===1) [-.2,.2].forEach(k=>grab([cx-.05,.032,z+k*w],[cx+.05,.032,z+k*w],[0,.025,0],STEEL,GF)); } });
  put(bx(.03,.07,2.6),G,.075,.03,0,GF,0,0,-.35);                                                        // splash strip
  // lamp clusters let into the glacis corners, side marker lights
  SIDES.forEach(sd => { light(3.72,glY(3.72)+.16,sd*1.24,sd,G,undefined,sd<0); add(bx(.09,.05,.07,.01),G,3.42,glY(3.42)+.03,sd*1.55); add(bx(.012,.03,.05),LAMP,3.47,glY(3.42)+.035,sd*1.55);
    put(bx(.12,.09,.1,.012),G,2.72,glY(2.72)+.05,sd*1.2,undefined); add(bx(.01,.05,.06),GLASS,2.783,glY(2.72)+.055,sd*1.2); });
  // crew capsule: two large hatches side by side, vision blocks along the glacis break
  add(bx(1.0,.03,2.5,.01),G,1.9,DECK+.01,0); bolts([...row(1.45,2.35,7,x=>[x,DECK+.026,1.2]),...row(1.45,2.35,7,x=>[x,DECK+.026,-1.2]),...row(-1.1,1.1,11,z=>[1.45,DECK+.026,z])],'y',STEEL);
  SIDES.forEach(sd => { hatch(1.83,DECK+.02,sd*.62,.3,G,undefined,PI); [-.6,0,.6].forEach(a=>scope(1.83+Math.cos(a)*.44,DECK+.02,sd*.62+Math.sin(a)*.44,a,G,undefined,.15)); });
  scope(2.3,DECK+.02,0,0,G,undefined,.24);

  // ---------- engine deck ----------
  grille(-3.05,DECK,-.72,.86,1.2,13,G); grille(-3.05,DECK,.72,.86,1.2,13,G); grille(-3.86,DECK,0,.5,2.3,9,G);
  panel(-3.54,DECK,-.7,.09,1.15,G); panel(-3.54,DECK,.7,.09,1.15,G); panel(1.1,DECK,-.95,.4,.62,G); panel(1.1,DECK,.95,.4,.62,G);
  [[-4.14,-1.25],[-4.14,1.25],[-2.5,-1.3],[-2.5,1.3],[1.3,-1.3],[1.3,1.3]].forEach(([x,z])=>put(tor(.04,.012,6,14),STEEL,x,DECK+.03,z,undefined,0,HP));
  [-1.25,1.25].forEach(z=>put(cy(.07,.075,.03,18),G,-4.16,DECK+.012,z*.4));
  // tow cables along the roof edge, tools
  SIDES.forEach(sd=>{ towCable([[1.05,DECK+.02,sd*1.41],[.3,DECK+.02,sd*1.44],[-1.2,DECK+.02,sd*1.44],[-2.6,DECK+.02,sd*1.44],[-3.7,DECK+.02,sd*1.42],[-4.1,DECK+.02,sd*1.36]]); [.6,-.6,-1.9,-3.2].forEach(x=>add(bx(.03,.04,.07),STEEL,x,DECK+.014,sd*1.44)); });
  // ---------- sides: heavy reactive modules forward, bar armour over the engine bay ----------
  SIDES.forEach(sd=>{ const z=sd*1.735;
    const N=7, P=.735; for(let i=0;i<N;i++){ const x=3.38-i*P, m=(i+(sd>0))%4===2?E:G;
      add(bx(P-.02,.64,.026,.008),G,x,.94,z);
      add(bx(P-.035,.355,.095,.02),m,x,1.10,z+sd*.055); add(bx(P-.035,.27,.08,.016),G,x,.765,z+sd*.048);
      add(bx(P-.12,.012,.006),GAP,x,1.0,z+sd*.104); add(bx(.012,.33,.006),GAP,x+.02,1.1,z+sd*.104);
      bolts([[x-.31,1.235],[x+.31,1.235],[x-.31,.965],[x+.31,.965]].map(([a,b])=>[a,b,z+sd*.106]),'z',STEEL); bolts([[x-.31,.86],[x+.31,.86],[x-.31,.67],[x+.31,.67]].map(([a,b])=>[a,b,z+sd*.092]),'z',STEEL);
      grab([x-.19,1.18,z+sd*.102],[x-.09,1.18,z+sd*.102],[0,0,sd*.022],STEEL); grab([x+.13,1.18,z+sd*.102],[x+.23,1.18,z+sd*.102],[0,0,sd*.022],STEEL);
      add(bx(P-.03,.13,.014),RUB,x,.565,z-sd*.004); put(cy(.013,.013,.24,8),STEEL,x,1.29,z+sd*.012,undefined,0,0,HP); }
    // tapered nose module over the idler
    extrude([[3.77,.68],[3.98,.74],[4.22,1.0],[4.1,1.13],[3.77,1.26]],.09,G,z+sd*.035,undefined,.014); bolts([[3.83,1.18],[4.08,1.06],[3.85,.76],[4.05,.86]].map(([a,b])=>[a,b,z+sd*.084]),'z',STEEL);
    // bars at the engine, on brackets, with the sooted exhaust behind them
    slat([-1.44,z+sd*.07],[-4.3,z+sd*.07],.62,1.24,12,7,G); [-1.55,-2.45,-3.35,-4.2].forEach(x=>{ add(bx(.03,.03,.12),STEEL,x,1.24,z+sd*.02); add(bx(.03,.03,.12),STEEL,x,1.09,z+sd*.02); });
    add(bx(2.84,.62,.02),G,-2.87,.96,z-sd*.012); add(bx(.62,.2,.03),SOOT,-3.1,1.2,z+sd*.0); for(let i=0;i<8;i++) put(bx(.014,.18,.04),SOOT,-3.36+i*.075,1.2,z+sd*.02,undefined,0,sd*.6);
    add(bx(2.8,.1,.014),RUB,-2.87,.6,z-sd*.006);
    add(bx(7.55,.05,.012),TEAM,-.4,1.318,sd*1.722);
    // sheet-metal bins sunk in the sponson shoulder
    [[.62,.9],[-.42,.9],[-1.46,.9]].forEach(([x,l])=>{ const m=add(bx(l,.012,.2),GAP,x,1.468,sd*1.608); m.rotation.x=sd*.89; const q=add(bx(l-.03,.018,.19),G,x,1.473,sd*1.612); q.rotation.x=sd*.89; [-.3,.3].forEach(k=>{ const h=add(bx(.05,.012,.04),STEEL,x+k*l,1.42,sd*1.665); h.rotation.x=sd*.89; }); });
  });

  // ---------- rear plate ----------
  drum(-4.66,1.52,-.52,G2,-4.33); drum(-4.66,1.52,.52,G2,-4.33);
  slat([-4.62,-1.62],[-4.62,1.62],.58,1.14,11,8,G); [-1.45,-.5,.5,1.45].forEach(z=>[.72,1.12].forEach(y=>rod([-4.28,y,z],[-4.62,y,z],.013,STEEL)));
  put(cy(.1,.108,2.6,14),WOOD,-4.45,1.0,0,undefined,HP); [-.95,.95].forEach(z=>{ put(tor(.112,.008,5,18),STEEL,-4.45,1.0,z); add(bx(.12,.05,.05),STEEL,-4.35,.93,z); });
  [-1.32,1.32].forEach(z=>{ add(bx(.05,.1,.14,.01),G,-4.36,1.4,z); add(bx(.012,.06,.1),TAIL,-4.39,1.4,z); }); [-.75,.75].forEach(z=>hook(-4.35,.74,z,-1,G));
  bolts(row(-1.2,1.2,13,z=>[-4.345,1.46,z]),'x',STEEL);

  runningGear({tz:1.4,tw:.54,pitch:.15,wr:.35,wx:[2.95,2.0,1.05,.1,-.85,-1.8,-2.75],id:[3.7,.68,.26],sp:[-3.62,.7,.29],rr:[2.4,.85,-.7,-2.2],ry:.94,rin:.08,sag:.025,wm:W,bolts:10,ribs:7,pads:true});

  // =====================================================================
  // TURRET (unmanned)
  // =====================================================================
  const T=group(-.75,DECK,0), RF=.93;
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  put(cy(1.2,1.22,.05,44),G,0,.025,0,T); put(cy(1.14,1.14,.08,44),GAP,0,.05,0,T);
  frustum(mir([[1.2,.36],[.85,.9],[-1.3,1.0],[-1.75,.8]]),mir([[1.35,.36],[1.0,1.08],[-1.5,1.16],[-2.0,.95]]),.07,.37,G,T);          // undercut
  frustum(mir([[1.4,.34],[1.05,1.16],[-.1,1.36],[-1.78,1.36],[-2.22,1.06]]),mir([[1.4,.34],[1.08,1.18],[-.1,1.41],[-1.8,1.41],[-2.27,1.1]]),.36,.52,G,T);
  frustum(mir([[1.4,.34],[1.08,1.18],[-.1,1.41],[-1.8,1.41],[-2.27,1.1]]),mir([[1.02,.34],[.72,.9],[-.2,1.1],[-1.74,1.12],[-2.12,.9]]),.52,RF,G,T);
  const L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  const sideTilt=Math.atan(.3/.41);
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], A=[2.2,.32],B=[1.02,1.46],a=[1.2,.32],b=[.55,1.12];
    [[0,.49],[.51,1]].forEach(([s,t],i)=>wedge(f(L2(a,b,s)),f(L2(a,b,t)),f(L2(A,B,s)),f(L2(A,B,t)),.3,.46,.92,.8,.3,i?E:G,T));
    // sloped side plates with seams and bolts
    [[.42,.62],[-.24,.62],[-.9,.62],[-1.5,.5]].forEach(([x,l],i)=>{ if(!i) return; const m=add(bx(l,.018,.42),i===2?E:G,x,.725,sd*1.262,T); m.rotation.x=sd*(HP-sideTilt); bolts([[x-l/2+.05,.575,sd*1.375],[x+l/2-.05,.575,sd*1.375],[x-l/2+.05,.87,sd*1.16],[x+l/2-.05,.87,sd*1.16]],'y',STEEL,T,.012); });
    // Afganit: five interceptor tubes low on each flank, fanned forward
    add(bx(1.75,.05,.2),G,.05,.11,sd*1.1,T);
    for(let i=0;i<5;i++){ const g=group(.78-i*.33,.24,sd*1.12,T); g.rotation.y=-sd*(1.0+i*.05); g.rotation.order='YXZ'; g.rotation.z=.04;
      put(cy(.078,.078,.62,20),G2,.16,0,0,g,0,0,HP); put(cy(.084,.084,.03,20),STEEL,.45,0,0,g,0,0,HP); put(cy(.069,.069,.012,20),DARK,.472,0,0,g,0,0,HP); put(cy(.084,.084,.025,20),G2,.2,0,0,g,0,0,HP); add(bx(.12,.1,.1),G,.0,-.07,0,g); }
    // flat radar panels: front corners and rear corners
    const fr=group(.7,.69,sd*1.14,T); fr.rotation.y=-sd*1.25; add(bx(.42,.33,.4,.012),G,0,0,0,fr); add(bx(.012,.25,.31),RAD,.212,0,0,fr); bolts([[.214,.145,-.18],[.214,.145,.18],[.214,-.145,-.18],[.214,-.145,.18]],'x',STEEL,fr,.01);
    const rr=group(-2.0,.7,sd*1.0,T); rr.rotation.y=-sd*2.45; add(bx(.2,.32,.36,.01),G,.11,0,0,rr); add(bx(.012,.25,.29),RAD,.16,0,0,rr);
    // laser / missile warning heads
    [[.6,.78],[-1.7,1.0]].forEach(([x,z])=>{ put(cy(.045,.055,.06,16),G,x,RF+.02,sd*z,T); put(lathe([[.04,0],[.038,.03],[.02,.05],[0,.055]],16),DARK,x,RF+.05,sd*z,T); });
    // trainable smoke launcher on a turntable
    put(cy(.17,.19,.05,28),G,-1.32,RF+.02,sd*.8,T); put(cy(.12,.12,.06,24),STEEL,-1.32,RF+.06,sd*.8,T); smoke(-1.3,RF+.17,sd*.8,sd*.75,4,2,G,T);
    // flush cassette of upward-firing screening charges
    add(bx(.34,.05,.24,.012),G,-.62,RF+.02,sd*.9,T); fuse(Array.from({length:12},(_,i)=>at(cy(.022,.022,.012,12),-.75+(i%6)*.052,RF+.05,sd*(.86+(i>5)*.075))),DARK,T);
    put(tor(.04,.012,6,14),STEEL,.35,RF+.03,sd*.75,T); put(tor(.04,.012,6,14),STEEL,-1.95,RF+.03,sd*.72,T);
  });
  // gun in its slot: cradle box, canvas gaiter, plain sleeve without a bore evacuator
  const GN=group(1.0,.55,0,T);
  add(bx(.9,.5,.6),GAP,.35,.02,0,GN); add(bx(.36,.42,.5,.03),G,.95,0,0,GN); add(bx(.12,.36,.42,.05),CANV,1.17,0,0,GN); [0,1].forEach(i=>add(bx(.012,.375-i*.02,.435-i*.02),CANV2,1.14+i*.05,0,0,GN));
  { const tube=(a,b,ra,rb,m,s=24)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,0,0,GN,0,0,-HP), x1=6.3;
    tube(1.15,1.6,.13,.125,GS); tube(1.6,2.9,.115,.112,GS); tube(2.9,4.2,.11,.107,GS); tube(4.2,x1-.36,.105,.1,GS); tube(x1-.36,x1,.084,.084,STEEL); tube(x1-.06,x1+.002,.09,.09,STEEL); tube(x1-.02,x1+.005,.0625,.0625,GAP,20);
    [1.62,2.28,2.9,3.56,4.2,4.85,5.45,x1-.37].forEach((x,i)=>{ const r=i<4?.119:.112; tube(x-.017,x+.017,r,r,STEEL); add(bx(.03,.03,.022),STEEL,x,r+.006,0,GN); });
    fuse([at(bx(4.2,.006,.01),3.8,.112,0)],GAP,GN); add(bx(.09,.05,.07,.01),G,x1-.13,.112,0,GN); add(bx(.012,.03,.045),GLASS,x1-.18,.112,0,GN); }
  put(cy(.018,.018,.3,10),STEEL,1.2,.12,.26,GN,0,0,HP);
  put(bx(.98,.03,.67,.01),G,1.52,.845,0,T,0,0,-.13); bolts([1.12,1.5,1.9].flatMap(x=>[-.27,.27].map(z=>[x,.865-(x-1.52)*.13,z])),'y',STEEL,T,.012);
  // roof: plates, sights, remote weapon station
  [[.35,0,.6,.7],[-1.1,0,.62,1.0],[-1.85,0,.38,1.3]].forEach(([x,z,l,w])=>panel(x,RF-.004,z,l,w,G,T));
  sosna(.42,RF,-.58,G,T);
  const RW=group(-.28,RF,.38,T);
  put(cy(.34,.37,.07,36),G,0,.03,0,RW); put(cy(.27,.29,.1,32),STEEL,0,.1,0,RW); add(bx(.52,.05,.56,.012),G,0,.17,0,RW);
  add(bx(.4,.4,.34,.025),G,.02,.4,-.1,RW); add(bx(.012,.17,.2),GLASS,.226,.47,-.13,RW); add(bx(.012,.08,.08),GLASS,.226,.31,-.03,RW); add(bx(.43,.014,.37),G,.02,.607,-.1,RW); put(bx(.12,.012,.32),G,.27,.58,-.1,RW,0,0,.12); bolts(row(-.14,.18,4,x=>[x,.616,-.24]).concat(row(-.14,.18,4,x=>[x,.616,.04])),'y',STEEL,RW,.01); grab([-.05,.61,-.1],[.09,.61,-.1],[0,.03,0],STEEL,RW);
  [.11,.25].forEach(z=>add(bx(.24,.24,.018),G,.02,.3,z,RW)); const MG=group(.05,.4,.18,RW); MG.rotation.z=.03; kord(MG,G,1);
  // sensors, aerials, cables
  put(cy(.022,.03,.05,12),DARK,-1.95,RF+.02,0,T); put(cy(.011,.011,.44,8),STEEL,-1.95,RF+.25,0,T); put(cy(.028,.028,.07,12),DARK,-1.95,RF+.48,0,T);
  whip(-1.98,RF-.01,-.6,1.9,T); whip(-1.98,RF-.01,.6,1.5,T);
  cable([[.15,RF+.01,-.55],[-.2,RF+.012,-.35],[-.8,RF+.012,-.3],[-1.6,RF+.012,-.45],[-1.93,RF+.012,-.55]],.009,RUB,T,20);
  // bustle rack: open tube frame with bars round it, kit rolls and a recognition cloth
  slat([-2.2,1.08],[-2.78,.95],.3,.8,7,3,G,T); slat([-2.2,-1.08],[-2.78,-.95],.3,.8,7,3,G,T); slat([-2.78,.95],[-2.78,-.95],.3,.8,7,6,G,T);
  add(bx(.56,.02,1.9),G,-2.5,.31,0,T); fuse([-.7,0,.7].map(z=>at(bx(.56,.03,.03),-2.5,.29,z)),STEEL,T); SIDES.forEach(sd=>[.32,.78].forEach(y=>rod([-2.1,y,sd*1.0],[-2.24,y,sd*1.07],.013,STEEL,T)));
  add(bx(.42,.34,.7,.03),CANV2,-2.48,.5,-.5,T); add(bx(.44,.24,.52,.02),G,-2.48,.44,.62,T); put(cy(.1,.1,.62,14),CANV,-2.5,.42,.06,T,HP); put(cy(.085,.085,.95,14),CANV,-2.4,.74,-.34,T,HP); [-.65,-.34,-.03].forEach(z=>put(tor(.088,.007,5,16),RUB,-2.4,.74,z,T));
  cloth(.4,.62,TEAM,-2.48,.585,.6,T,.04); [.4,.8].forEach(z=>add(bx(.46,.008,.022),RUB,-2.48,.598,z,T));
}});
