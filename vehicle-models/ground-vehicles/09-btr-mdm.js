// BTR-MDM Rakushka: airborne carrier on the BMD-4M chassis with a raised troop casemate.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'btr-mdm', nation:'Russia', name:'BTR-MDM Rakushka', role:'Airborne armoured personnel carrier', build(K){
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
  const G = paint(0x545b3e), P1 = paint(0x4d5439), P2 = paint(0x474e35), W = paint(0x474e36), ALU = paint(0x4d5439,{flatShading:false});
  // =====================================================================
  // HULL (BMD-4M family): 6 m amphibious tub, five road wheels on hydropneumatic arms, drive at the rear
  // =====================================================================
  const DECK=1.46, GX=1.62, SL=.36, GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL, HW=1.47, RR=-2.98, NX=3.0;
  extrude([[RR,.6],[RR+.18,.44],[2.35,.44],[NX,.9],[NX,.97],[RR,.97]],1.98,G,0,undefined,.012);
  extrude([[RR,.955],[NX,.955],[GX,DECK],[RR+.06,DECK],[RR,DECK-.07]],HW*2,G,0,undefined,.012);
  fuse([at(bx(.014,.012,2.86),GX,DECK+.002,0),at(bx(4.5,.012,.014),-.68,DECK,1.455),at(bx(4.5,.012,.014),-.68,DECK,-1.455),at(bx(.014,.014,2.86),NX,.962,0)],P1);
  SIDES.forEach(sd => {
    extrude([[RR-.05,.945],[2.68,.945],[2.98,.9],[2.99,.915],[2.68,.96],[RR-.05,.96]],.5,P1,sd*1.31,undefined,0);
    put(bx(.02,.24,.4),RUB,2.95,.8,sd*1.31,undefined,0,0,.15); put(bx(.02,.34,.4),RUB,RR-.035,.78,sd*1.31);
  });
  // ---------- glacis: trim vane folded flat, lamps, hooks ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  add(bx(.92,.022,1.86,.008),P1,.92,.035,0,GF); fuse([-.8,-.4,0,.4,.8].map(z=>at(bx(.86,.02,.03),.92,.054,z)).concat([.5,.92,1.34].map(x=>at(bx(.03,.02,1.82),x,.054,0))),P1,GF);
  [-.75,-.25,.25,.75].forEach(z=>{ put(cy(.017,.017,.15,10),STEEL,1.4,.04,z,GF,HP); add(bx(.09,.02,.1),P1,1.35,.05,z,GF); });
  SIDES.forEach(sd=>{ rod([.42,.05,sd*.97],[1.12,.05,sd*.97],.013,STEEL,GF); add(bx(.07,.05,.06),P2,.42,.028,sd*.97,GF); add(bx(.07,.05,.06),P2,1.12,.035,sd*.97,GF); add(bx(.05,.05,.12),P2,.44,.04,sd*.6,GF); });
  bolts(row(-1.38,1.38,16,z=>[.05,.004,z]),'y',STEEL,GF,.011);
  SIDES.forEach(sd=>{ light(2.42,glY(2.42)+.15,sd*1.24,sd,P1,undefined,sd<0); add(bx(.07,.05,.06,.01),P1,2.12,glY(2.12)+.02,sd*1.4); add(bx(.01,.03,.045),LAMP,2.16,glY(2.12)+.025,sd*1.4); hook(2.99,.8,sd*.68,1,P1);
    // parachute-rig lashing rings at the hull corners
    [[2.86,.985,1.34],[RR+.1,DECK+.0,1.36]].forEach(([x,y,z])=>{ add(bx(.12,.03,.1,.008),P2,x,y+.01,sd*z); put(tor(.045,.013,6,16),STEEL,x,y+.05,sd*z,undefined,0,HP); }); });
  put(bx(.025,.56,1.6,.01),P1,2.7,.665,0,undefined,0,0,-.955); bolts(row(-.85,.85,10,z=>[NX+.013,.935,z]),'x',STEEL);
  // ---------- hull sides ----------
  SIDES.forEach(sd=>{ const z=sd*HW;
    towCable([[-1.55,1.12,z+sd*.03],[-.8,1.075,z+sd*.03],[.1,1.085,z+sd*.03],[.9,1.075,z+sd*.03],[1.5,1.11,z+sd*.03]]); [-1.2,-.4,.4,1.15].forEach(x=>add(bx(.03,.05,.05),STEEL,x,1.08,z+sd*.018));
    fuse([1.4,.5,-.75,-1.85].map(x=>at(bx(.012,.44,.008),x,1.2,z+sd*.003)),P2); bolts(row(-2.8,1.45,20,x=>[x,1.418,z+sd*.006]),'z',STEEL,undefined,.01);
    [-.35,-1.15].forEach(x=>{ put(cy(.07,.08,.03,20),P1,x,1.24,z+sd*.012,undefined,sd*HP); put(cy(.034,.034,.05,14),STEEL,x,1.24,z+sd*.03,undefined,sd*HP); add(bx(.19,.07,.05,.01),P1,x,1.375,z+sd*.012); add(bx(.13,.032,.01),GLASS,x,1.375,z+sd*.04); });
    grab([.9,1.31,z],[1.1,1.31,z],[0,0,sd*.03],STEEL);
    // short rubberised skirts under the fender edge, unit stripe on the fender lip
    for(let i=0;i<6;i++){ const x=2.12-i*.87; add(bx(.855,.17,.016,.005),P1,x,.865,sd*1.545); bolts(row(-.36,.36,4,v=>[x+v,.92,sd*1.558]),'z',STEEL,undefined,.01); add(bx(.85,.09,.012),RUB,x,.745,sd*1.542); }
    fuse([1.8,.6,-.6,-1.8,-2.7].map(x=>at(bx(.03,.06,.09),x,.93,sd*1.505)),P2);
    add(bx(5.4,.045,.012),TEAM,-.15,.985,sd*(HW+.008));
  });
  // exhaust outlet low on the left rear, sooted
  add(bx(.62,.24,.05,.01),P1,-2.42,1.2,-HW-.015); add(bx(.54,.17,.01),GAP,-2.42,1.2,-HW-.043); for(let i=0;i<6;i++) put(bx(.54,.018,.03),SOOT,-2.42,1.13+i*.029,-HW-.046,undefined,-.6);
  add(bx(.56,.006,.26),SOOT,-2.42,DECK+.003,-1.3);
  // ---------- water jets, lamps, hooks on the stern plate ----------
  SIDES.forEach(sd=>{
    put(cy(.19,.19,.1,28),P2,RR-.04,.72,sd*.7,undefined,0,0,HP); put(cy(.157,.157,.012,28),GAP,RR-.092,.72,sd*.7,undefined,0,0,HP); fuse(row(-.11,.11,5,k=>at(bx(.014,+(2*Math.sqrt(.157*.157-k*k)).toFixed(3),.012),RR-.1,.72,sd*.7+k)),STEEL); put(bx(.02,.24,.36,.006),P1,RR-.13,.865,sd*.7,undefined,0,0,-.5); add(bx(.05,.04,.28),STEEL,RR-.03,.94,sd*.7);
    add(bx(.05,.09,.16,.01),P1,RR-.02,1.3,sd*1.24); add(bx(.012,.055,.055),TAIL,RR-.05,1.3,sd*1.27); add(bx(.012,.055,.055),LAMP,RR-.05,1.3,sd*1.2); grab([RR-.01,1.24,sd*1.13],[RR-.01,1.24,sd*1.35],[-.07,0,0],STEEL);
    hook(RR-.02,.58,sd*.3,-1,P1); add(bx(.14,.02,.34,.004),STEEL,RR-.07,.985,sd*.3); });
  runningGear({tz:1.31,tw:.38,pitch:.142,wr:.31,tyre:.12,wo:.085,gd:.1,io:.08,rk:.75,wx:[1.98,1.05,.12,-.81,-1.74],id:[2.56,.58,.24],sp:[-2.45,.58,.26],rr:[1.45,.4,-.6,-1.6],ry:.775,rin:.06,sag:.03,wm:W,bolts:8,ribs:6,teeth:13,pads:true});
  // ---------- forward crew: driver on the centreline, bow machine-gun in a ball mount to the right ----------
  hatch(1.34,DECK,0,.24,G,undefined,PI); [-.5,0,.5].forEach(a=>scope(1.3+Math.cos(a)*.36,DECK-.015,Math.sin(a)*.36,a,P1,undefined,.14));
  SIDES.forEach(sd=>{ const x=2.02, y=glY(x), z=sd*1.02; if(sd<0) return panel(1.36,DECK,z,.38,.5,G); frustum([[x-.17,z-.13],[x-.17,z+.13],[x+.22,z+.11],[x+.22,z-.11]],[[x-.1,z-.1],[x-.1,z+.1],[x+.1,z+.08],[x+.1,z-.08]],y-.09,y+.12,G);
    put(new THREE.SphereGeometry(.058,18,12),P2,x+.16,y+.045,z); put(cy(.011,.013,.4,10),STEEL,x+.42,y+.058,z,undefined,0,0,HP); put(cy(.018,.014,.07,12),STEEL,x+.64,y+.058,z,undefined,0,0,HP); put(cy(.022,.022,.15,12),STEEL,x+.28,y+.055,z,undefined,0,0,HP);
    hatch(1.34,DECK,.86,.21,G,undefined,PI); [-.3,.3].forEach(a=>scope(1.32+Math.cos(a)*.33,DECK-.01,.86+Math.sin(a)*.33,a,P1,undefined,.12)); });
  // ---------- casemate: raised troop compartment, narrowing to a passage over the engine ----------
  const RF=DECK+.46, SB=1.42, ST=1.2;      // roof height, half-widths at foot and roof edge
  frustum([[1.0,-SB+.12],[1.0,SB-.12],[.8,SB],[-1.62,SB],[-1.62,-SB],[.8,-SB]],[[.62,-ST+.12],[.62,ST-.12],[.46,ST],[-1.58,ST],[-1.58,-ST],[.46,-ST]],DECK-.01,RF,G);
  frustum([[-1.55,-.84],[-1.55,.84],[RR+.01,.84],[RR+.01,-.84]],[[-1.55,-.74],[-1.55,.74],[RR+.03,.74],[RR+.03,-.74]],DECK-.01,RF-.002,G);
  const sl=Math.atan((SB-ST)/.46), side=(x,y,sd)=>{ const g=group(x,DECK+y,sd*(SB-(SB-ST)*y/.46)); g.rotation.x=-sd*sl; return g; };   // frame on the leaning side wall
  fuse([at(bx(.012,.01,2.38),.4,RF+.002,0),at(bx(2.02,.01,.012),-.56,RF+.002,1.19),at(bx(2.02,.01,.012),-.56,RF+.002,-1.19),at(bx(1.4,.01,.012),-2.25,RF,.73),at(bx(1.4,.01,.012),-2.25,RF,-.73)],P1);
  // front plate: bolted access panels, grab rails, spare links and a vision block over the driver
  { const F=group(.81,DECK+.23,0); F.rotation.z=Math.atan(.38/.46); [-.72,.72].forEach(z=>{ add(bx(.01,.4,.62),GAP,-.001,0,z,F); add(bx(.018,.38,.6,.006),G,.004,0,z,F); bolts([-.15,.15].flatMap(y=>row(-.25,.25,5,k=>[.015,y,z+k])),'x',STEEL,F,.01); });
    [-.13,.0,.13].forEach(y=>{ add(bx(.045,.1,.3,.008),LINK,.03,y,0,F); fuse([-.1,.1].map(z=>at(bx(.03,.03,.07),.06,y,z)),LINK,F); }); fuse([-.17,.17].map(z=>at(bx(.03,.46,.025),.02,0,z)),STEEL,F); [-1,1].forEach(sd=>grab([.01,.02,sd*.62],[.01,.02,sd*.82],[.04,0,0],STEEL,F)); add(bx(.012,.01,2.1),P1,.003,-.27,0,F); }
  SIDES.forEach(sd=>{ const S=side(-.4,.24,sd);
    [-.75,.05,.8].forEach(x=>{ add(bx(.012,.42,.008),P2,x,0,sd*.003,S); });
    [[-.35,.06],[.45,.06]].forEach(([x,y])=>{ put(cy(.07,.08,.03,20),P1,x,y-.06,sd*.012,S,sd*HP); put(cy(.034,.034,.05,14),STEEL,x,y-.06,sd*.03,S,sd*HP); add(bx(.19,.07,.05,.01),P1,x,y+.07,sd*.012,S); add(bx(.13,.032,.01),GLASS,x,y+.07,sd*.04,S); });
    bolts(row(-1.1,1.15,13,x=>[x,.2,sd*.006]),'z',STEEL,S,.01); bolts(row(-1.1,1.15,13,x=>[x,-.21,sd*.006]),'z',STEEL,S,.01);
    [.62,-.95].forEach(x=>grab([x-.09,.13,0],[x+.09,.13,0],[0,0,sd*.035],STEEL,S));
    // engine louvres flanking the passage, filler caps
    grille(-1.98,DECK,sd*1.15,.56,.5,9,P1); grille(-2.6,DECK,sd*1.15,.56,.5,9,P1); put(cy(.05,.055,.03,18),P2,RR+.02+.08,DECK+.015,sd*1.0);
    // lower band of louvred stowage on the casemate's rear face, stern door leaf
    add(bx(.03,.3,.28,.008),P1,-1.62,DECK+.2,sd*1.08); bolts([[-1.64,DECK+.1,sd*1.0],[-1.64,DECK+.3,sd*1.0],[-1.64,DECK+.1,sd*1.16],[-1.64,DECK+.3,sd*1.16]],'x',STEEL,undefined,.01); });
  // stern: one wide door with its vision block, roof flap above it, ladder rungs and jerrycans
  { const x=RR-.012; add(bx(.045,.8,1.16,.012),G,x,1.46,0); fuse([at(bx(.012,.7,.035),x-.024,1.46,-.3),at(bx(.012,.7,.035),x-.024,1.46,.3),at(bx(.012,.035,1.06),x-.024,1.2,0)],P1); [-.4,.4].forEach(z=>put(cy(.024,.024,.16,10),STEEL,x-.015,1.88,z,undefined,HP)); rod([x-.055,1.4,-.12],[x-.055,1.4,.12],.013,STEEL); fuse([-.12,.12].map(z=>at(bx(.05,.02,.02),x-.035,1.4,z)),STEEL); add(bx(.03,.055,.16),P1,x-.03,1.68,.1); add(bx(.01,.03,.12),GLASS,x-.048,1.68,.1); put(cy(.045,.05,.03,16),P1,x-.03,1.55,-.12,undefined,0,0,HP);
    bolts([1.09,1.83].flatMap(y=>row(-.52,.52,8,k=>[x-.024,y,k])).concat([-.55,.55].flatMap(z=>row(1.2,1.72,4,y=>[x-.024,y,z]))),'x',STEEL,undefined,.01);
    SIDES.forEach(sd=>{ add(bx(.2,.32,.3,.02),P2,RR-.1,1.2,sd*.94); fuse([at(bx(.012,.26,.012),RR-.205,1.2,sd*.94-.07),at(bx(.012,.26,.012),RR-.205,1.2,sd*.94+.07),at(cy(.03,.03,.03,10),RR-.08,1.37,sd*.94+.07)],P1); add(bx(.21,.02,.32),STEEL,RR-.1,1.27,sd*.94); });
    add(bx(1.0,.022,1.14,.008),G,-2.42,RF+.01,0); [-.36,.36].forEach(z=>put(cy(.02,.02,.16,10),STEEL,-1.9,RF+.02,z,undefined,HP)); fuse([-.4,0,.4].map(z=>at(bx(.94,.016,.03),-2.42,RF+.026,z)),P1); grab([-2.8,RF+.02,-.08],[-2.8,RF+.02,.08],[0,.03,0],STEEL); }
  // ---------- roof: commander's machine-gun cupola, gunner and troop hatches ----------
  const C=group(.02,RF,.62);
  put(cy(.36,.4,.09,32),G,0,.045,0,C); hatch(-.03,.085,0,.24,G,C,PI); [-1.3,-.65,.65,1.3].forEach(a=>scope(Math.cos(a)*.34,.07,Math.sin(a)*.34,a,P1,C,.12));
  add(bx(.18,.26,.2,.018),G,.42,.17,-.02,C); add(bx(.012,.1,.12),GLASS,.515,.21,-.02,C); add(bx(.21,.012,.23),P1,.425,.305,-.02,C); put(lathe([[0,-.09],[.055,-.085],[.085,-.035],[.09,.035],[.085,.04]],22),P1,.42,.22,-.24,C,0,0,-HP); put(cy(.08,.08,.012,22),DARK,.452,.22,-.24,C,0,0,HP); add(bx(.05,.16,.05),STEEL,.39,.08,-.24,C);
  { const g=group(.4,.17,.24,C); add(bx(.1,.16,.14,.012),P1,-.02,-.05,0,g); add(bx(.44,.08,.07,.01),STEEL,-.02,.05,0,g); put(cy(.018,.02,.5,12),STEEL,.42,.055,0,g,0,0,-HP); put(cy(.012,.012,.12,10),STEEL,.72,.055,0,g,0,0,HP); put(cy(.02,.015,.07,12),STEEL,.79,.055,0,g,0,0,HP); add(bx(.2,.13,.1,.01),P2,-.06,.02,.09,g); add(bx(.21,.012,.11),P1,-.06,.09,.09,g); }
  hatch(.02,RF,-.6,.235,G,undefined,PI); [-.6,0,.6].forEach(a=>scope(.02+Math.cos(a)*.34,RF,-.6+Math.sin(a)*.34,a,P1,undefined,.12));
  SIDES.forEach(sd=>{ const x=-.98,z=sd*.58; add(bx(.76,.03,.62,.01),P1,x,RF+.012,z); add(bx(.7,.03,.56,.012),G,x,RF+.035,z); fuse([-.2,.2].map(k=>at(bx(.03,.014,.5),x+k,RF+.054,z)),P1); fuse([-.22,.22].map(k=>at(cy(.019,.019,.12,10),x+k,RF+.04,z+sd*.3,0,0,HP)),STEEL); grab([x-.07,RF+.05,z-sd*.18],[x+.07,RF+.05,z-sd*.18],[0,.03,0],STEEL); scope(-.5,RF,sd*.58,0,P1,undefined,.13);
    smoke(.5,RF+.1,sd*1.02,sd*.5,3,1,P1); put(tor(.036,.011,6,14),STEEL,.3,RF+.03,sd*1.06,undefined,0,HP); put(tor(.036,.011,6,14),STEEL,-1.5,RF+.03,sd*1.08,undefined,0,HP); });
  put(lathe([[.11,0],[.11,.035],[.08,.06],[0,.07]],20),P1,-.34,RF,0); put(cy(.05,.055,.03,18),P2,-1.45,RF+.012,0);
  panel(-1.62,RF,0,.3,.9,G); whip(-1.48,RF-.01,-1.0,1.7); whip(-1.48,RF-.01,1.0,1.4); cable([[-.34,RF+.012,-.11],[-.42,RF+.012,-.25],[-.44,RF+.012,-.95],[-.9,RF+.012,-1.02],[-1.42,RF+.012,-1.0]],.008,RUB,undefined,24);
  // lashed kit: canvas roll and net on the left, tools and the recognition cloth on the right
  put(cy(.095,.095,.9,16),CANV,-2.2,RF+.115,-.6,undefined,0,0,HP); [-2.5,-2.2,-1.9].forEach(x=>put(tor(.098,.007,5,18),RUB,x,RF+.115,-.6,undefined,0,HP)); fuse([-2.5,-1.9].map(x=>at(bx(.04,.03,.2),x,RF+.012,-.6)),STEEL);
  bin(.42,DECK,1.38,.36,.16,.12,1,G); tools(-2.3,RF+.015,.44,0);
  cloth(.5,.62,TEAM,-1.0,RF+.062,.58,undefined,0,.003); [-1.17,-.83].forEach(x=>add(bx(.02,.008,.66),RUB,x,RF+.073,.58));
}});
