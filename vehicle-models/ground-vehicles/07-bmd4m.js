// BMD-4M: airborne IFV, welded aluminium boat hull with the Bakhcha-U 100 mm / 30 mm turret.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'bmd4m', nation:'Russia', name:'BMD-4M', role:'Airborne infantry fighting vehicle', build(K){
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
  // soft-edged three-tone scheme, drawn small and enlarged so the patch edges feather, then projected from world space
  const camoTex = (() => { const n=128, a=document.createElement('canvas'); a.width=a.height=n; const g=a.getContext('2d'); let s=40961; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    g.fillStyle='#4b5138'; g.fillRect(0,0,n,n);
    [['#5f5b42',7,9,17],['#383a2c',9,8,16]].forEach(([c,k,lo,hi])=>{ g.fillStyle=c; for(let i=0;i<k;i++){ const x=r()*n,y=r()*n,R=lo+r()*(hi-lo),t=r()*3, P=Array.from({length:14},(_,j)=>{ const q=j/14*PI*2, d=R*(.7+r()*.5); return [Math.cos(q)*d*1.7,Math.sin(q)*d*.75]; });
      [-n,0,n].forEach(ox=>[-n,0,n].forEach(oy=>{ g.save(); g.translate(x+ox,y+oy); g.rotate(t); g.beginPath(); P.forEach((p,j)=>{ const q=P[(j+1)%14], mx=(p[0]+q[0])/2, my=(p[1]+q[1])/2; j?g.quadraticCurveTo(p[0],p[1],mx,my):g.moveTo(mx,my); }); g.closePath(); g.fill(); g.restore(); })); } });
    const b=document.createElement('canvas'); b.width=b.height=512; const h=b.getContext('2d'); h.imageSmoothingEnabled=true; h.drawImage(a,0,0,512,512);
    const t=new THREE.CanvasTexture(b); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), GS = cam({flatShading:false}), E = G, P1 = paint(0x565e41), P2 = paint(0x4b5238), W = paint(0x4c5439), ALU = paint(0x565e41,{flatShading:false});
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
  // ---------- crew stations: driver on the centreline, a gunner either side, bow PKT on the left ----------
  hatch(1.2,DECK,0,.24,G,undefined,PI); [-.5,0,.5].forEach(a=>scope(1.2+Math.cos(a)*.36,DECK,Math.sin(a)*.36,a,P1,undefined,.14));
  SIDES.forEach(sd=>{ hatch(1.14,DECK,sd*.88,.22,G,undefined,PI); [-.4,.3].forEach(a=>scope(1.14+Math.cos(a)*.34,DECK,sd*.88+Math.sin(a)*.34,a,P1,undefined,.13)); scope(1.1,DECK,sd*1.3,sd*HP,P1,undefined,.13); });
  { const x=2.02, y=glY(x), z=-1.1; frustum([[x-.17,z-.13],[x-.17,z+.13],[x+.22,z+.11],[x+.22,z-.11]],[[x-.1,z-.1],[x-.1,z+.1],[x+.1,z+.08],[x+.1,z-.08]],y-.09,y+.12,G);
    put(new THREE.SphereGeometry(.058,18,12),P2,x+.16,y+.045,z); put(cy(.011,.013,.4,10),STEEL,x+.42,y+.058,z,undefined,0,0,HP); put(cy(.018,.014,.07,12),STEEL,x+.64,y+.058,z,undefined,0,0,HP); put(cy(.022,.022,.15,12),STEEL,x+.28,y+.055,z,undefined,0,0,HP); }
  // ---------- raised troop compartment over the engine, roof hatches, louvres ----------
  const TOP=DECK+.19;
  frustum([[-1.02,-.86],[-1.02,.86],[RR+.02,.86],[RR+.02,-.86]],[[-1.24,-.77],[-1.24,.77],[RR+.04,.77],[RR+.04,-.77]],DECK-.01,TOP,G);
  SIDES.forEach(sd=>{ grille(-1.72,DECK,sd*1.16,.62,.5,10,P1); grille(-2.42,DECK,sd*1.16,.62,.5,10,P1); put(cy(.055,.06,.03,18),P2,-2.84,DECK+.02,sd*1.12);
    add(bx(1.28,.022,.7,.008),G,-2.2,TOP+.011,sd*.37); fuse([-2.65,-2.2,-1.75].map(x=>at(cy(.019,.019,.14,10),x,TOP+.02,sd*.735,0,0,HP)),STEEL); fuse([-2.5,-1.9].map(x=>at(bx(.03,.016,.56),x,TOP+.026,sd*.37)),P1);
    grab([-2.28,TOP+.02,sd*.12],[-2.12,TOP+.02,sd*.12],[0,.03,0],STEEL); scope(-1.35,TOP-.01,sd*.42,0,P1,undefined,.13);
    // twin stern doors
    const x=RR-.012,z=sd*.36; add(bx(.045,.56,.62,.01),G,x,1.31,z); add(bx(.012,.55,.012),GAP,x-.024,1.31,sd*.012); [1.14,1.48].forEach(y=>put(cy(.02,.02,.12,10),STEEL,x-.02,y,sd*.69)); rod([x-.05,1.2,z-sd*.13],[x-.05,1.36,z-sd*.13],.012,STEEL); put(cy(.045,.05,.03,16),P1,x-.03,1.32,z+sd*.09,undefined,0,0,HP); add(bx(.03,.05,.14),P1,x-.03,1.5,z); add(bx(.01,.028,.1),GLASS,x-.048,1.5,z);
    bolts([1.06,1.56].flatMap(y=>row(-.25,.25,5,k=>[x-.024,y,z+k])),'x',STEEL,undefined,.01);
    add(bx(.2,.32,.3,.02),P2,RR-.1,1.2,sd*.94); fuse([at(bx(.012,.26,.012),RR-.205,1.2,sd*.94-.07),at(bx(.012,.26,.012),RR-.205,1.2,sd*.94+.07),at(cy(.03,.03,.03,10),RR-.08,1.37,sd*.94+.07)],P1); add(bx(.21,.02,.32),STEEL,RR-.1,1.27,sd*.94); });
  bolts([...row(-2.8,-1.6,9,x=>[x,TOP+.004,0]),...row(-1.36,1.36,13,z=>[-.94,DECK+.004,z])],'y',STEEL);
  tools(.55,DECK,1.3,0); bin(-.35,DECK,1.31,.7,.15,.26,1,G); bin(-.3,DECK,-1.31,.78,.15,.26,-1,G); bin(.45,DECK,-1.31,.56,.15,.26,-1,G);
  put(cy(.095,.095,.95,16),CANV,-1.45,TOP+.1,0,undefined,HP); [-.34,0,.34].forEach(z=>put(tor(.098,.007,5,18),RUB,-1.45,TOP+.1,z)); 
  whip(-2.86,DECK,-1.05,1.7);

  // =====================================================================
  // TURRET: Bakhcha-U, long flat-sided wedge with the 100 mm launcher and 30 mm cannon in one mantlet
  // =====================================================================
  const T=group(.16,DECK,0), RF=.55;
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  put(cy(1.04,1.06,.06,44),P1,0,.03,0,T); put(cy(1.0,1.0,.08,44),GAP,0,.04,0,T);
  frustum(mir([[1.12,.4],[.62,.94],[-.82,1.02],[-1.12,.8]]),mir([[.86,.38],[.42,.76],[-.76,.84],[-1.02,.68]]),.07,RF,G,T);
  const L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], b0=[1.2,.42],b1=[.67,1.0],b2=[-.3,1.055], t0=[1.0,.41],t1=[.53,.86],t2=[-.3,.935];
    [[b0,b1,t0,t1,.02,.98],[b1,b2,t1,t2,.02,.49],[b1,b2,t1,t2,.51,.99]].forEach(([p,q,u,v,s,e])=>{ const B0=L2(p,q,s),B1=L2(p,q,e),A0=L2(u,v,s),A1=L2(u,v,e), i=k=>[k[0]*.6,k[1]*.6]; frustum([f(i(B0)),f(B0),f(B1),f(i(B1))],[f(i(A0)),f(A0),f(A1),f(i(A1))],.1,.45,G,T);
      bolts([[.12,.15],[.88,.15],[.12,.85],[.88,.85]].map(([a,h])=>{ const lo=L2(B0,B1,a), hi=L2(A0,A1,a), c=L2(lo,hi,h); return [c[0],.1+.35*h+.004,c[1]*sd]; }),'y',STEEL,T,.012); });
    smoke(-.6,.34,sd*1.06,sd*1.0,3,1,P1,T);
    [.3,-.86].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,RF+.02,sd*.62,T)); });
  const GN=group(1.02,.31,0,T);
  add(bx(.24,.42,.8,.03),G,.04,0,0,GN); add(bx(.2,.36,.68,.05),CANV,.22,0,0,GN); [0,1,2].forEach(i=>add(bx(.01,.372-i*.01,.692-i*.012),CANV2,.17+i*.05,0,0,GN)); add(bx(.05,.3,.62,.02),P1,.33,0,0,GN);
  const tube=(a,b,ra,rb,m,y=0,z=0,s=22)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  tube(.33,.82,.098,.09,ALU); tube(.82,.86,.097,.097,STEEL); tube(.86,2.9,.074,.066,STEEL); tube(2.86,2.94,.073,.073,STEEL); tube(2.92,2.945,.05,.05,GAP);
  tube(.33,.75,.05,.044,STEEL,.01,.2); tube(.75,2.5,.024,.02,STEEL,.01,.2,14); tube(2.5,2.64,.033,.033,STEEL,.01,.2,14); fuse([0,1].map(i=>at(bx(.018,.05,.07),2.545+i*.045,.01,.2)),DARK,GN); [1.15,2.0].forEach(x=>{ add(bx(.035,.03,.13),STEEL,x,.012,.12,GN); put(cy(.032,.032,.035,14),STEEL,x,.01,.2,GN,0,0,HP); });
  tube(.33,.72,.02,.016,STEEL,-.02,-.23,12); add(bx(.06,.09,.09,.01),P1,.36,-.02,-.23,GN);
  // roof: gunner's armoured sight on the left, commander's hatch and panoramic head on the right
  { const g=group(.3,RF,-.42,T); add(bx(.46,.3,.36,.016),G,0,.15,0,g); add(bx(.012,.18,.25),GAP,.232,.165,0,g); add(bx(.012,.13,.18),GLASS,.237,.17,0,g); put(bx(.14,.01,.34),P1,.27,.298,0,g,0,0,.12); SIDES.forEach(k=>put(bx(.17,.23,.012),P1,.3,.155,k*.2,g,0,-k*.3)); bolts([-.18,0,.18].flatMap(k=>[[k,.305,-.15],[k,.305,.15]]),'y',STEEL,g,.01); }
  hatch(-.3,RF,-.42,.235,G,T,PI); [-1.6,-.6,.35].forEach(a=>scope(-.3+Math.cos(a)*.33,RF,-.42+Math.sin(a)*.33,a,P1,T,.12));
  hatch(-.14,RF,.42,.235,G,T,PI); [-1.2,-.6,0,.6,1.2].forEach(a=>scope(-.14+Math.cos(a)*.34,RF,.42+Math.sin(a)*.34,a,P1,T,.11));
  { const g=group(-.7,RF,.36,T); put(cy(.13,.16,.12,24),P1,0,.06,0,g); put(cy(.11,.11,.05,24),STEEL,0,.14,0,g); add(bx(.28,.27,.3,.024),G,0,.3,0,g); add(bx(.012,.16,.19),GAP,.142,.31,0,g); add(bx(.012,.12,.15),GLASS,.147,.315,0,g); add(bx(.31,.013,.33),P1,.005,.442,0,g); bolts([[-.1,.452,-.12],[-.1,.452,.12],[.1,.452,-.12],[.1,.452,.12]],'y',STEEL,g,.009); }
  put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P1,-.62,RF,-.02,T); put(cy(.02,.028,.05,12),DARK,-.92,RF+.02,.0,T); put(cy(.01,.01,.36,8),STEEL,-.92,RF+.2,0,T); put(cy(.026,.026,.06,12),DARK,-.92,RF+.4,0,T);
  whip(-.92,RF-.01,-.5,1.7,T); cable([[.06,RF+.012,-.14],[-.2,RF+.012,-.02],[-.6,RF+.012,-.18],[-.88,RF+.012,-.42]],.008,RUB,T,16);
  add(bx(.3,.36,1.24,.02),G,-1.2,.3,0,T); add(bx(.32,.022,1.26,.008),P1,-1.2,.485,0,T); fuse([-.4,.4].map(z=>at(bx(.014,.07,.03),-1.358,.42,z)),STEEL,T); fuse([at(bx(.01,.012,1.1),-1.353,.2,0),at(bx(.01,.012,1.1),-1.353,.3,0)],P1,T);
  cloth(.3,.86,TEAM,-1.2,.505,.06,T,.02,.003); [-.24,.36].forEach(z=>add(bx(.33,.008,.02),RUB,-1.2,.516,z,T));

  // project the scheme so patches run on across neighbouring plates
  K.root.updateMatrixWorld(true);
  { const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
}});
