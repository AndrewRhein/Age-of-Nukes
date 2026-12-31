// 2S4 Tyulpan: 240 mm mortar carried on a GMZ tracked chassis, tube folded forward over the roof, round base plate folded up at the tail.
// T: mortar carriage, origin on its turning axis at roof height. GN: tube and cradle, origin at the breech hinge.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-tyulpan', nation:'Russia', name:'2S4 Tyulpan', role:'240 mm self-propelled siege mortar', build(K){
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
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[5],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...c.id), spr = C(...c.sp);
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
    const R=c.wr, tw=.185;
    const tyreG = lathe([[R-.075,-tw/2],[R-.02,-tw/2],[R,-tw/2+.02],[R,tw/2-.02],[R-.02,tw/2],[R-.06,tw/2-.004]],28);
    const discG = lathe([[R-.058,tw/2-.006],[R-.075,tw/2+.002],[R-.092,tw/2-.012],[R-.112,tw/2-.055],[R*.55,tw/2-.062],[.135,tw/2-.02],[.12,tw/2-.005],[0,tw/2-.005]],28);
    const backG = lathe([[0,-tw/2+.02],[R-.08,-tw/2+.02],[R-.07,-tw/2+.02]],24);
    const hubG = lathe([[.1,-.03],[.1,.022],[.088,.036],[.05,.043],[.045,.055],[0,.057]],16);
    const ribG = fuse(Array.from({length:c.ribs},(_,i)=>{ const a=i/c.ribs*PI*2, r=(R-.1+.13)/2, m=new THREE.Matrix4().makeRotationY(a).multiply(new THREE.Matrix4().makeTranslation(r,tw/2-.045,0)); return {g:bx(+(R-.23).toFixed(3),.04,.022), m}; }));
    const boltG = fuse(Array.from({length:c.bolts},(_,i)=>{ const a=i/c.bolts*PI*2; return at(cy(.011,.011,.02,6), Math.cos(a)*.105, tw/2+.0, Math.sin(a)*.105); }));
    const rollG = lathe([[0,-.1],[.105,-.1],[.115,-.09],[.115,-.03],[.07,-.025],[.07,.025],[.115,.03],[.115,.09],[.105,.1],[.05,.1],[.045,.115],[0,.115]],18);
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
        put(tyreG,RUB,x,wy,z+sd*.125,undefined,face); put(tyreG,RUB,x,wy,z-sd*.125,undefined,face);
        put(discG,c.wm,x,wy,z+sd*.125,undefined,face); put(backG,c.wm,x,wy,z-sd*.125,undefined,face); put(discG,c.wm,x,wy,z-sd*.125,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*.125,undefined,face); put(hubG,c.wm,x,wy,z+sd*.225,undefined,face); put(boltG,STEEL,x,wy,z+sd*.125,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.24,undefined,HP);
        beam([x,wy,z-sd*.31],[x+.27,wy+.16,z-sd*.31],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.32,undefined,HP);
        if(i<2||i===5) rod([x+.03,wy+.05,z-sd*.27],[x+.33,wy+.42,z-sd*.27],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.29,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]-.3,c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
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
  function light(x,y,z,sd,mat,par,cover){ // headlamp in a wire guard
    put(lathe([[0,-.08],[.05,-.075],[.078,-.03],[.082,.03],[.076,.034]],18),mat,x,y,z,par,0,0,-HP); put(cy(.074,.074,.012,18),cover?DARK:LAMP,x+.028,y,z,par,0,0,HP);
    add(bx(.05,.1,.04),STEEL,x-.02,y-.1,z,par);
    const pts=[]; [-.1,.1].forEach(k=>pts.push(rodAt(V(x+.05,y-.14,z+k),V(x+.09,y+.07,z+k),.008,6),rodAt(V(x+.09,y+.07,z+k),V(x-.06,y+.11,z+k),.008,6),rodAt(V(x-.06,y+.11,z+k),V(x-.09,y-.13,z+k),.008,6)));
    pts.push(rodAt(V(x+.09,y+.07,z-.1),V(x+.09,y+.07,z+.1),.008,6),rodAt(V(x+.075,y-.03,z-.1),V(x+.075,y-.03,z+.1),.008,6),rodAt(V(x-.06,y+.11,z-.1),V(x-.06,y+.11,z+.1),.008,6));
    fuse(pts,STEEL,par);
  }
  function hook(x,y,z,f,mat){ add(bx(.12,.16,.12,.015),mat,x,y,z); put(tor(.055,.02,8,14,PI*1.5),STEEL,x+f*.08,y,z,undefined,0,f>0?0:PI,-.8); put(cy(.014,.014,.13,8),STEEL,x+f*.06,y+.06,z,undefined,HP); }
  function drum(x,y,z,mat){
    put(lathe([[0,-.43],[.255,-.43],[.262,-.44],[.283,-.44],[.283,-.16],[.292,-.15],[.292,-.13],[.283,-.12],[.283,.12],[.292,.13],[.292,.15],[.283,.16],[.283,.44],[.262,.44],[.255,.43],[0,.43]],28),mat,x,y,z,undefined,HP);
    put(cy(.028,.028,.02,10),STEEL,x+.05,y+.17,z+.435,undefined,HP);
    [-.27,.27].forEach(k=>{ put(tor(.292,.008,5,28),STEEL,x,y,z+k); beam([x+.02,y-.3,z+k],[-3.33,y-.32,z+k],.05,.03,STEEL); beam([x+.02,y-.3,z+k],[-3.33,y-.02,z+k],.03,.02,STEEL); add(bx(.03,.42,.05),STEEL,-3.35,y-.17,z+k); });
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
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
  // plain protective green, fittings a shade apart
  const G = paint(0x5d663f), P1 = paint(0x535c38), P2 = paint(0x484f33), W = paint(0x4a5235), GS = paint(0x5d663f,{flatShading:false}), TUBE = paint(0x586140,{flatShading:false}), CHR = M(0x7c8079,{roughness:.4,metalness:.35});
  // =====================================================================
  // HULL: long flat-roofed casemate over the tracks, steep nose
  // =====================================================================
  const RF=1.9, HB=-3.62, HW=1.5;
  extrude([[HB,.66],[-3.45,.5],[3.35,.5],[4.12,.98],[4.12,1.1],[HB,1.1]],2.12,G,0,undefined,.012);
  extrude([[HB,1.06],[4.14,1.06],[4.16,1.16],[3.3,RF],[HB,RF]],HW*2,G,0,undefined,.025);
  const GA=Math.atan2(RF-1.16,.86), GP=group(3.73,1.53,0); GP.rotation.z=-GA;                                 // nose plate frame: +x down the slope, +y out
  runningGear({tz:1.31,tw:.46,pitch:.137,wr:.335,tyre:.11,wo:.075,gd:.09,io:.07,rk:.8,drive:'front',wx:[2.58,1.56,.54,-.48,-1.5,-2.52],id:[-3.28,.68,.27],sp:[3.48,.74,.28],rr:[1.9,.05,-1.8],ry:.92,rin:.05,sag:.028,wm:W,bolts:8,ribs:6});
  SIDES.forEach(s=>{ const z=s*HW;
    add(bx(7.6,.02,.1),P1,.2,1.075,s*(HW+.03)); put(bx(.02,.34,.5),RUB,4.13,.92,s*1.31,undefined,0,0,.1); add(bx(.02,.36,.5),RUB,HB-.01,.9,s*1.31);
    fuse([-3.0,-1.7,-.4,.9,2.2].map(x=>at(bx(.03,RF-1.16,.016),x,1.49,z+s*.004)),P1); bolts(row(HB+.1,3.1,40,x=>[x,1.84,z+s*.004]),'z',STEEL,undefined,.011); bolts(row(HB+.1,3.7,40,x=>[x,1.13,z+s*.004]),'z',STEEL,undefined,.011);
    add(bx(6.6,.05,.012),TEAM,-.25,1.76,z+s*.004);
    // stowage bins, spare links, tow rope, grab handles along the wall
    [[-3.12,.8],[-2.2,.86],[.35,.9]].forEach(([x,l],i)=>{ const g=group(x,1.36,z); add(bx(l,.36,.1,.015),i===1?P1:G,0,0,s*.05,g); add(bx(l+.014,.03,.114),i===1?P1:G,0,.18,s*.051,g); fuse([-.3,.3].map(k=>at(bx(.03,.08,.014),k*l,.12,s*.108)),STEEL,g); fuse([-.06,-.12].map(y=>at(bx(l*.86,.012,.01),0,y,s*.102)),P1,g); });
    { const g=group(-1.22,1.4,z+s*.03); for(let i=0;i<5;i++) add(bx(.125,.44,.055,.01),LINK,-.28+i*.14,0,0,g); [-.12,.12].forEach(y=>add(bx(.74,.03,.02),STEEL,0,y,s*.035,g)); }
    towCable([[1.0,1.24,z+s*.05],[1.7,1.42,z+s*.05],[2.5,1.38,z+s*.05],[3.2,1.24,z+s*.05]]); [1.35,2.1,2.85].forEach(x=>add(bx(.035,.14,.07),STEEL,x,1.38,z+s*.03));
    [-2.6,-.4,1.5].forEach(x=>grab([x-.12,1.66,z],[x+.12,1.66,z],[0,0,s*.05],STEEL)); });
  // exhaust on the right wall, sooted; filter housing on the left
  add(bx(.8,.3,.12,.015),G,2.15,1.62,HW+.05); add(bx(.7,.2,.02),SOOT,2.15,1.62,HW+.115); for(let i=0;i<8;i++) put(bx(.02,.2,.04),SOOT,1.85+i*.085,1.62,HW+.125,undefined,0,.5);
  // ---------- nose: headlamps, spray board, tow hooks, spare links, shallow dozer edge ----------
  SIDES.forEach(s=>{ light(3.62,1.86,s*1.2,s,G,undefined,s<0); add(bx(.1,.2,.1),P1,3.6,1.7,s*1.2); hook(4.14,.92,s*.72,1,G); const g=group(-.1,.02,s*.95,GP); });
  put(bx(.03,.1,2.9,.006),P1,.3,.05,0,GP,0,0,.25); { const g=group(.0,.03,.72,GP); for(let i=0;i<4;i++) add(bx(.115,.05,.48,.008),LINK,-.2+i*.13,.01,0,g); [-.12,.12].forEach(z=>add(bx(.56,.012,.03),STEEL,0,.042,z,g)); }
  fuse([-.36,-.26].map(x=>at(bx(.02,.014,2.8),x,.004,0)),P1,GP); { const g=group(-.02,.012,-.55,GP); add(bx(.62,.03,.78,.008),P1,0,0,0,g); bolts([-.26,0,.26].flatMap(x=>[-.34,.34].map(z=>[x,.02,z])),'y',STEEL,g,.013); }
  add(bx(.05,.24,2.5,.01),P1,4.16,.78,0); put(bx(.05,.14,2.5,.008),STEEL,4.2,.6,0,undefined,0,0,.4); [-.8,0,.8].forEach(z=>add(bx(.16,.14,.06),P2,4.1,.78,z));
  // ---------- driver's cab at the left front with two shuttered ports, commander's cupola behind it ----------
  const CZ=-.92; extrude([[3.42,RF-.12],[3.02,2.32],[2.1,2.36],[1.98,RF-.02]],1.1,G,CZ,undefined,.02);
  { const a=Math.atan2(2.32-1.78,.4), g=group(3.22,2.05,CZ); g.rotation.z=-a; [-.27,.27].forEach(z=>{ add(bx(.36,.02,.44),P1,0,.012,z,g); add(bx(.24,.016,.34),GLASS,.01,.028,z,g); put(bx(.3,.022,.44,.005),P1,-.3,.14,z,g,0,0,-.5-.3); put(cy(.018,.018,.42,8),STEEL,-.18,.03,z,g,HP); }); }
  add(bx(.34,.17,.012),GLASS,2.6,2.15,CZ-.553); fuse([at(bx(.42,.03,.02),2.6,2.25,CZ-.556),at(bx(.42,.03,.02),2.6,2.05,CZ-.556),at(bx(.03,.22,.02),2.4,2.15,CZ-.556),at(bx(.03,.22,.02),2.8,2.15,CZ-.556)],P1);
  [-.28,0,.28].forEach(z=>scope(2.94,2.33,CZ+z,0,P1,undefined,.16));
  { const C=group(2.42,2.36,CZ); put(cy(.36,.4,.16,28),GS,0,.06,0,C); put(cy(.38,.38,.02,28),STEEL,0,.1,0,C); hatch(-.02,.13,0,.25,G,C); for(let i=0;i<5;i++){ const a=-1.2+i*.6; scope(Math.cos(a)*.33,.13,Math.sin(a)*.33,a,P1,C,.13); }
    rod([.36,.1,.12],[.36,.4,.12],.03,STEEL,C,12); add(bx(.16,.05,.12,.01),G,.36,.4,.12,C); const g=group(.34,.48,.12,C); g.scale.setScalar(.82); kord(g,P1,1); }
  whip(2.02,2.33,CZ-.4,2.0); whip(1.6,RF,1.3,1.6);
  // ---------- roof: engine grilles on the right, ammunition hatches, travel lock, recognition panel ----------
  grille(2.6,RF,.72,1.0,1.4,12,P1); grille(1.4,RF,1.02,.9,.8,11,P1); panel(1.35,RF,-1.0,.9,.8,P1);
  SIDES.forEach(s=>{ [-.05,-1.35].forEach(x=>{ add(bx(1.16,.035,.74,.01),P1,x,RF+.012,s*1.06); add(bx(1.08,.035,.66,.012),G,x,RF+.042,s*1.06); fuse([-.36,.36].map(k=>at(cy(.022,.022,.16,10),x+k,RF+.05,s*1.41,0,0,HP)),STEEL); grab([x-.1,RF+.055,s*.86],[x+.1,RF+.055,s*.86],[0,.035,0],STEEL); fuse([-.3,.3].map(k=>at(bx(.03,.014,.56),x+k,RF+.064,s*1.06)),P1); }); [3.0,-.75,-2.05].forEach(x=>put(tor(.042,.013,6,14),STEEL,x,RF+.03,s*1.48,undefined,0,.5)); });
  cloth(.6,.5,TEAM,-.05,RF+.072,1.06,undefined,0,.003); cloth(.6,.5,TEAM,-1.35,RF+.072,-1.06,undefined,0,.003);
  { const x=.95; SIDES.forEach(s=>{ beam([x,RF,s*.46],[x,RF+.4,s*.36],.12,.07,P1); rod([x-.4,RF,s*.44],[x-.02,RF+.36,s*.36],.022,STEEL); }); add(bx(.14,.06,.8,.01),P1,x,RF+.32,0); add(bx(.14,.03,.5),RUB,x,RF+.35,0); }
  // ---------- tail: doors, lamps, folded crew platforms, loading crane ----------
  [-.42,.42].forEach(z=>{ add(bx(.012,.62,.72),GAP,HB-.004,1.5,z); add(bx(.03,.58,.68,.006),P1,HB-.016,1.5,z); fuse([-.2,.2].map(k=>at(cy(.02,.02,.12,10),HB-.03,1.5+k,z+Math.sign(z)*.34)),STEEL); grab([HB-.03,1.44,z-Math.sign(z)*.2],[HB-.03,1.58,z-Math.sign(z)*.2],[-.04,0,0],STEEL); });
  SIDES.forEach(s=>{ add(bx(.04,.12,.3,.01),DARK,HB-.02,1.7,s*1.3); add(bx(.012,.07,.1),TAIL,HB-.044,1.7,s*1.36); hook(HB-.03,.86,s*.75,-1,G);
    const g=group(HB-.05,1.25,s*1.22); add(bx(.04,.5,.56,.006),STEEL,0,0,0,g); fuse(row(-.2,.2,6,k=>at(bx(.014,.44,.02),-.026,0,k)),P1,g); });
  { const z=1.2,x=-3.2; put(cy(.15,.18,.1,18),P1,x,RF+.05,z); put(cy(.09,.11,.62,18),GS,x,RF+.36,z); beam([x-.1,RF+.62,z],[x+1.5,RF+.5,z],.15,.12,G); beam([x+.02,RF+.3,z],[x+.75,RF+.52,z],.06,.05,CHR); add(bx(.1,.3,.12),P1,x+1.35,RF+.36,z); put(cy(.07,.07,.1,16),STEEL,x+1.52,RF+.5,z,undefined,HP); rod([x+1.55,RF+.46,z],[x+1.55,RF+.22,z],.01,ROPE); put(tor(.045,.016,7,14,PI*1.5),STEEL,x+1.55,RF+.17,z); put(cy(.09,.09,.2,16),ROPE,x+.14,RF+.42,z,undefined,HP); }

  // =====================================================================
  // MORTAR CARRIAGE: ring, side cheeks, folded base plate on two arms
  // =====================================================================
  const T=group(-2.68,RF,0); T.userData.part='T';
  put(cy(.76,.8,.06,36),P1,0,.03,0,T); put(cy(.7,.7,.06,36),STEEL,0,.08,0,T); bolts(Array.from({length:22},(_,i)=>[Math.cos(i*PI/11)*.74,.065,Math.sin(i*PI/11)*.74]),'y',STEEL,T,.013);
  SIDES.forEach(s=>{ extrude([[-1.18,.1],[.62,.1],[.3,.42],[-.42,.86],[-.82,.86],[-1.24,.5]],.1,G,s*.54,T,.015); fuse([at(bx(1.5,.04,.05),-.3,.14,s*.61),at(bx(.05,.6,.05),-.62,.42,s*.61),at(bx(.05,.36,.05),-.1,.3,s*.61)],P1,T); put(cy(.17,.17,.07,24),STEEL,-.62,.62,s*.61,T,HP); put(cy(.09,.09,.1,18),P1,-.62,.62,s*.64,T,HP); bolts(Array.from({length:8},(_,i)=>[-.62+Math.cos(i*PI/4)*.13,.62+Math.sin(i*PI/4)*.13,s*.652]),'z',DARK,T,.012);
    // folding arms to the plate and their rams
    beam([-1.1,.42,s*.5],[-1.52,.36,s*.42],.24,.12,G,T); put(cy(.09,.09,.16,18),STEEL,-1.12,.42,s*.52,T,HP); rod([-.5,.24,s*.68],[-1.0,.2,s*.62],.05,P1,T,14); rod([-1.0,.2,s*.62],[-1.46,.16,s*.5],.028,CHR,T,12); });
  { const b=group(-1.58,.22,0,T); b.rotation.z=.05;                                          // plate standing upright: dished disc, cross ribs, spade ring, ball socket
    put(lathe([[0,-.02],[.88,-.02],[.92,.0],[.92,.05],[.86,.06],[.5,.1],[.3,.12],[0,.12]],36),GS,0,0,0,b,0,0,HP); put(tor(.89,.03,8,36),P1,.0,0,0,b,0,HP);
    fuse(Array.from({length:8},(_,i)=>{ const a=i*PI/4; return {g:bx(.13,.62,.05), m:new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(-.13,.52,0))}; }),P1,b); fuse(Array.from({length:8},(_,i)=>{ const a=i*PI/4+PI/8; return {g:bx(.1,.4,.035), m:new THREE.Matrix4().makeRotationX(a).multiply(new THREE.Matrix4().makeTranslation(.03,.62,0))}; }),P1,b);
    put(cy(.22,.26,.16,24),STEEL,-.13,0,0,b,0,0,HP); put(cy(.2,.24,.16,24),STEEL,.1,0,0,b,0,0,-HP); bolts(Array.from({length:16},(_,i)=>[-.066,Math.cos(i*PI/8)*.82,Math.sin(i*PI/8)*.82]),'x',STEEL,b,.016); SIDES.forEach(s=>grab([-.04,-.1,s*.72],[-.04,.1,s*.72],[-.06,0,0],STEEL,b)); }

  // =====================================================================
  // TUBE: 240 mm, breech-loaded, 5.3 m, in a box cradle with recuperators
  // =====================================================================
  const GN=group(-.62,.62,0,T); GN.userData.part='GN';
  put(cy(.1,.1,1.0,18),STEEL,0,0,0,GN,HP);
  put(lathe([[0,-.52],[.24,-.52],[.31,-.46],[.32,-.1],[.32,.3],[.29,.36],[.285,1.5],[.3,1.52],[.3,1.62],[.27,1.65],[.255,3.4],[.235,4.55],[.235,4.58],[.27,4.6],[.275,4.8],[.255,4.84],[.125,4.84],[.12,4.7]],32),TUBE,0,.02,0,GN,0,0,-HP).scale.set(1.2,1,1.2); put(cy(.146,.146,.02,24),GAP,4.72,.02,0,GN,0,0,HP); 
  [[-.3,.325],[.1,.325],[2.35,.272],[3.4,.262]].forEach(([x,r])=>put(tor(+(r*1.2).toFixed(3),.016,6,32),P1,x,.02,0,GN,0,HP));
  // breech ring with hinge and closing lever
  add(bx(.3,.62,.62,.05),P1,-.3,.02,0,GN); put(cy(.26,.26,.06,28),STEEL,-.53,.02,0,GN,0,0,HP); bolts(Array.from({length:10},(_,i)=>[-.565,.02+Math.cos(i*PI/5)*.21,Math.sin(i*PI/5)*.21]),'x',DARK,GN,.018); put(cy(.04,.04,.3,12),STEEL,-.46,.36,0,GN,HP); rod([-.46,.36,.17],[-.2,.5,.17],.02,STEEL,GN,8); put(new THREE.SphereGeometry(.035,10,8),DARK,-.2,.5,.17,GN);
  // cradle: sleeve box, side rails, twin recoil cylinders above, balancing springs at the sides
  add(bx(1.5,.24,.72,.03),G,.72,-.28,0,GN); SIDES.forEach(s=>{ add(bx(1.7,.42,.07,.012),G,.7,-.06,s*.385,GN); fuse(row(.1,1.4,4,x=>at(bx(.05,.4,.03),x,-.06,s*.425)),P1,GN);
    rod([.12,.42,s*.17],[2.1,.4,s*.17],.085,GS,GN,18); rod([2.1,.4,s*.17],[2.42,.39,s*.17],.04,CHR,GN,12); [.3,1.6].forEach(x=>put(tor(.088,.014,6,18),P1,x,.415,s*.17,GN,0,HP)); 
    rod([.2,-.14,s*.5],[1.75,-.12,s*.5],.065,P1,GN,16); rod([1.75,-.12,s*.5],[2.3,-.1,s*.42],.03,CHR,GN,12); });
  add(bx(.16,.62,.7,.02),P1,2.36,.12,0,GN); add(bx(.14,.84,.8,.02),P1,1.56,.04,0,GN); bolts([-.27,.27].flatMap(z=>[-.1,.1,.3].map(y=>[2.446,y,z])),'x',STEEL,GN,.015);
  { const g=group(.4,.16,-.52,GN); add(bx(.26,.24,.16,.015),P1,0,0,0,g); put(cy(.04,.04,.2,14),STEEL,.04,.18,0,g); add(bx(.12,.12,.12,.01),P1,.04,.3,0,g); add(bx(.012,.07,.08),GLASS,.106,.3,0,g); put(cy(.09,.09,.02,18),STEEL,-.02,.0,-.12,g,HP); }
  cable([[-.1,-.3,.3],[.4,-.42,.3],[1.2,-.42,.24],[2.0,-.2,.28],[2.3,.0,.3]],.016,RUB,GN,24); cable([[-.1,-.3,-.3],[.4,-.42,-.3],[1.2,-.42,-.24],[2.0,-.2,-.28],[2.3,.0,-.3]],.016,RUB,GN,24);
}});
