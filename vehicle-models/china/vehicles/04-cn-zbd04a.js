// ZBD-04A tracked infantry fighting vehicle: 100 mm launcher and 30 mm cannon in one mantlet, bolt-on armour, six road wheels.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'cn-zbd04a', nation:'China', name:'ZBD-04A', role:'Infantry fighting vehicle — 100 mm and 30 mm twin guns', build(K){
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
  // whip aerial on a sprung base
  function whip(x,y,z,h,par){ put(cy(.045,.055,.05,14),DARK,x,y+.02,z,par); put(cy(.022,.03,.13,10),RUB,x,y+.1,z,par); put(cy(.003,.007,h,6),DARK,x-.0,y+.16+h/2,z,par); }
  // smoke grenade tubes in a row on a bracket. dir a (plan), elevated 45 degrees
  function smoke(x,y,z,a,n,rows,mat,par){ const g=group(x,y,z,par); g.rotation.y=-a;
    for(let r=0;r<rows;r++){ add(bx(.03,.05,n*.115,.01),mat,-.02-r*.1,-.03+r*.1,0,g);
      for(let i=0;i<n;i++){ const q=(i-(n-1)/2)*.112; put(cy(.043,.043,.2,14),mat,.035-r*.1,.03+r*.1,q,g,0,0,-.85); put(cy(.046,.046,.022,14),RUB,.111-r*.1,.096+r*.1,q,g,0,0,-.85); } }
    add(bx(.05,.12+rows*.05,n*.07),STEEL,-.09,-.01,0,g); }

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

  // gunner's sight in an armoured box: bolted roof, hinged door folded out, two windows
  function gunSight(x,y,z,mat,par){ const g=group(x,y,z,par); add(bx(.5,.34,.4,.018),mat,0,.17,0,g); add(bx(.012,.2,.28),GAP,.252,.19,0,g); add(bx(.012,.13,.12),GLASS,.258,.21,-.06,g); add(bx(.012,.09,.08),GLASS,.258,.2,.08,g); put(bx(.16,.012,.38),mat,.31,.335,0,g,0,0,.12); put(bx(.2,.26,.014),mat,.33,.18,-.21,g,0,.2); bolts(row(-.2,.2,5,v=>[v,.345,-.16]).concat(row(-.2,.2,5,v=>[v,.345,.16])),'y',STEEL,g,.01); add(bx(.54,.03,.44),mat,0,.015,0,g); grab([-.08,.34,0],[.08,.34,0],[0,.03,0],STEEL,g); }
  // digital three-tone woodland scheme: 8 cm square cells, projected from world space so it runs across plates
  const camoTex = (() => { const n=64, a=document.createElement('canvas'); a.width=a.height=512; const g=a.getContext('2d'); let s=5113; const r=()=>(s=(s*16807)%2147483647)/2147483647;
    const field=(fx,fy)=>{ const L=Array.from({length:fx*fy},r), f=t=>t*t*(3-2*t); return (x,y)=>{ const u=x/n*fx, v=y/n*fy, i=Math.floor(u), j=Math.floor(v), p=f(u-i), q=f(v-j), k=(c,d)=>L[(d%fy)*fx+c%fx]; return (k(i,j)*(1-p)+k(i+1,j)*p)*(1-q)+(k(i,j+1)*(1-p)+k(i+1,j+1)*p)*q; }; };
    const d1=field(6,9), d2=field(15,21), e1=field(5,8), e2=field(16,20), f1=field(9,13);
    for(let y=0;y<n;y++) for(let x=0;x<n;x++){ const d=d1(x,y)*.72+d2(x,y)*.28+(r()-.5)*.05, e=e1(x,y)*.72+e2(x,y)*.28+(r()-.5)*.05;
      g.fillStyle = d>.6?'#2b3126':e>.62?'#5f5a43':f1(x,y)>.72?'#4b523a':'#414931'; g.fillRect(x*8,y*8,8,8); }
    const t=new THREE.CanvasTexture(a); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.encoding=THREE.sRGBEncoding; t.anisotropy=4; t.repeat.set(.19,.19); return t; })();
  const cam = o => { const m=M(0xffffff,Object.assign({map:camoTex,vertexColors:true},o)); m.color.setRGB(1,1,1); m.userData.ao=true; return m; };
  const G = cam({}), GS = cam({flatShading:false}), P1 = paint(0x525a3c), W = paint(0x4d5639), BAG = paint(0x565640,{roughness:.95}), NET = paint(0x434a33,{roughness:.98});
  const mir=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()], L2=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
  // tubular stowage basket round the bustle: plan points, rail heights
  function basket(pts,ys,gap,par){ const L=[], r=.0125;
    for(let i=0;i<pts.length-1;i++){ const p=pts[i], q=pts[i+1], d=Math.hypot(q[0]-p[0],q[1]-p[1]), n=Math.max(1,Math.round(d/gap));
      ys.forEach(y=>L.push(rodAt(V(p[0],y,p[1]),V(q[0],y,q[1]),r,6)));
      for(let k=0;k<n+(i===pts.length-2?1:0);k++){ const t=k/n, m=L2(p,q,t); L.push(rodAt(V(m[0],ys[0],m[1]),V(m[0],ys[ys.length-1],m[1]),r,6)); } }
    fuse(L,P1,par); }
  // stencilled vehicle number on a vertical side wall, seven-segment strokes
  function number(txt,x,y,z,sd,par,h=.24){ const S={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'}, w=h*.5, t=h*.14, L=[];
    [...txt].forEach((c,i)=>{ const o=sd*(i-(txt.length-1)/2)*h*.78; [...S[c]].forEach(k=>{ const [u,v,l,m]={a:[0,h/2,w,t],g:[0,0,w,t],d:[0,-h/2,w,t],b:[w/2,h/4,t,h*.42],c:[w/2,-h/4,t,h*.42],f:[-w/2,h/4,t,h*.42],e:[-w/2,-h/4,t,h*.42]}[k]; L.push(at(bx(l,m,.004),x+o+sd*u,y+v,z)); }); });
    fuse(L,PALE,par); }
  // rolled bedding or netting tied with two straps, axis along z (or x when turned)
  function roll(x,y,z,l,r,mat,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; put(lathe([[0,-l/2],[r*.8,-l/2+.004],[r,-l/2+.03],[r*.97,-l*.2],[r*1.02,0],[r*.97,l*.22],[r,l/2-.03],[r*.8,l/2-.004],[0,l/2]],16),mat,0,0,0,g,HP); [-.3,.3].forEach(k=>put(tor(r*1.02,.007,5,16),RUB,0,0,k*l,g)); }
  // laser warning receiver: small drum with slit windows
  function warner(x,y,z,par){ put(cy(.055,.065,.1,16),P1,x,y+.04,z,par); put(cy(.057,.057,.028,16),GLASS,x,y+.06,z,par); put(cy(.062,.062,.012,16),P1,x,y+.095,z,par); }
  // commander's panoramic sight: pedestal, rotating head with a hooded window
  function panorama(x,y,z,par,S=1){ const g=group(x,y,z,par); put(cy(.15*S,.17*S,.14,24),P1,0,.07,0,g); put(cy(.125*S,.125*S,.05,24),STEEL,0,.16,0,g);
    put(lathe([[0,0],[.165*S,0],[.175*S,.02],[.175*S,.26],[.15*S,.3],[0,.31]],24),GS,0,.18,0,g); add(bx(.08,.24,.25*S,.012),P1,.145*S,.32,0,g); add(bx(.012,.14,.16*S),GLASS,.145*S+.044,.335,.02,g); add(bx(.012,.045,.05),GLASS,.145*S+.044,.235,-.06,g); add(bx(.12,.012,.27*S),P1,.165*S,.447,0,g);
    bolts(Array.from({length:8},(_,i)=>[Math.cos(i*PI/4)*.145*S,.145,Math.sin(i*PI/4)*.145*S]),'y',STEEL,g,.009); }
  function windMast(x,y,z,par){ put(cy(.03,.04,.06,12),DARK,x,y+.02,z,par); put(cy(.011,.014,.5,8),STEEL,x,y+.29,z,par); put(cy(.032,.032,.08,14),DARK,x,y+.55,z,par); put(cy(.04,.04,.01,14),P1,x,y+.594,z,par); }
  function lampBox(x,y,z){ // twin headlamps in an open steel box guard
    add(bx(.14,.035,.4,.008),P1,x-.02,y-.085,z); [-.09,.09].forEach(k=>{ put(lathe([[0,-.07],[.045,-.065],[.07,-.02],[.074,.03],[.068,.034]],18),P1,x,y,z+k,undefined,0,0,-HP); put(cy(.066,.066,.012,18),k<0?LAMP:DARK,x+.027,y,z+k,undefined,0,0,HP); });
    const L=[]; [-.2,0,.2].forEach(k=>{ L.push(rodAt(V(x+.08,y-.1,z+k),V(x+.08,y+.09,z+k),.008,6),rodAt(V(x+.08,y+.09,z+k),V(x-.09,y+.09,z+k),.008,6),rodAt(V(x-.09,y+.09,z+k),V(x-.09,y-.1,z+k),.008,6)); }); [[.08,.09],[-.09,.09],[.08,0]].forEach(([a,b])=>L.push(rodAt(V(x+a,y+b,z-.2),V(x+a,y+b,z+.2),.008,6))); fuse(L,STEEL); }
  function projectCamo(){ K.root.updateMatrixWorld(true); const Q=[V(0,0,0),V(0,0,0),V(0,0,0)], n=V(0,0,0), u=V(0,0,0);
    K.root.traverse(o=>{ if(!o.isMesh||o.material.map!==camoTex) return; const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let f=0;f<p.count;f+=3){ for(let k=0;k<3;k++) Q[k].fromBufferAttribute(p,f+k).applyMatrix4(o.matrixWorld); n.subVectors(Q[1],Q[0]).cross(u.subVectors(Q[2],Q[0])); const ax=Math.abs(n.x), ay=Math.abs(n.y), az=Math.abs(n.z);
        Q.forEach((q,k)=>{ const s=ay>=ax*.6&&ay>=az*.6?[q.x,q.z]:ax>az?[q.z,q.y]:[q.x,q.y+1.4]; uv[(f+k)*2]=s[0]; uv[(f+k)*2+1]=s[1]; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; }); }
  // =====================================================================
  // HULL: 7.2 m tall-sided box, long low glacis, engine front right, troop bay behind, bolt-on side armour
  // =====================================================================
  const DECK=1.74, GX=1.86, NX=3.56, BASE=1.02, SL=(DECK-BASE)/(NX-GX), GA=Math.atan(SL), glY = x => DECK-(x-GX)*SL, HW=1.47, RR=-3.56, P2=paint(0x475033);
  extrude([[RR+.02,.66],[RR+.2,.46],[2.7,.46],[3.52,.96],[3.52,1.03],[RR+.02,1.03]],2.0,G,0,undefined,.012);
  extrude([[RR,BASE],[NX,BASE],[GX,DECK],[RR+.1,DECK],[RR,DECK-.1]],HW*2,G,0,undefined,.012);
  fuse([at(bx(.014,.012,2.88),GX,DECK+.004,0),at(bx(.014,.012,2.88),-1.62,DECK+.004,0),at(bx(5.2,.012,.014),-.82,DECK+.003,1.44),at(bx(5.2,.012,.014),-.82,DECK+.003,-1.44),at(bx(.05,.05,2.9),NX-.01,BASE+.01,0)],P1);
  SIDES.forEach(sd => { extrude([[RR-.02,1.005],[3.12,1.005],[3.48,.94],[3.49,.955],[3.12,1.022],[RR-.02,1.022]],.56,P1,sd*1.35,undefined,0);
    put(bx(.02,.28,.46),RUB,3.47,.82,sd*1.35,undefined,0,0,.15); put(bx(.02,.36,.46),RUB,RR-.01,.83,sd*1.35); });
  // ---------- glacis: bolt-on armour blocks left, engine access and radiator louvres right ----------
  const GF=group(GX,DECK,0); GF.rotation.z=-GA;
  [[1.0,1.36],[1.4,1.76]].forEach(([a,b])=>[-1.15,-.69,-.23,.23,.69,1.15].forEach(z=>{ add(bx(b-a,.07,.435,.014),G,(a+b)/2,.035,z,GF); bolts([[a+.05,.072,z-.17],[a+.05,.072,z+.17],[b-.05,.072,z-.17],[b-.05,.072,z+.17]],'y',STEEL,GF,.012); }));
  panel(.5,0,.62,.72,1.3,G,GF); [.3,.95].forEach(z=>grab([.46,.02,z-.07],[.46,.02,z+.07],[0,.035,0],STEEL,GF)); fuse([-.45,0,.45].map(k=>at(cy(.02,.02,.14,10),.11,.02,.62+k,HP)),STEEL,GF);
  panel(.6,0,-1.06,.5,.55,G,GF); add(bx(.03,.09,2.8,.006),G,.93,.04,0,GF);
  put(bx(.025,.66,1.8,.01),P1,3.14,.72,0,undefined,0,0,-1.02); bolts(row(-.9,.9,10,z=>[3.53,.99,z]),'x',STEEL);
  SIDES.forEach(sd=>{ lampBox(2.62,glY(2.62)+.16,sd*1.2); hook(3.5,.82,sd*.72,1,P1); add(bx(.07,.05,.06,.01),P1,3.2,glY(3.2)+.1,sd*1.3); add(bx(.01,.03,.045),LAMP,3.24,glY(3.2)+.105,sd*1.3); });
  // ---------- roof: driver left, power pack right, troop hatches aft ----------
  hatch(1.42,DECK,-.92,.27,G,undefined,PI*.75); [-.55,0,.55].forEach(a=>scope(1.42+Math.cos(a)*.39,DECK,-.92+Math.sin(a)*.39,a,P1,undefined,.15));
  hatch(.62,DECK,-1.13,.2,G,undefined,PI); scope(.92,DECK,-1.13,0,P1,undefined,.14);
  grille(1.48,DECK,.62,.5,1.3,10,P1); panel(1.02,DECK,.86,.3,.9,G); SIDES.forEach(sd=>[1.76,-3.34].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,DECK+.03,sd*1.38,undefined,0,HP)));
  SIDES.forEach(sd=>{ const x=-2.45, z=sd*.6; add(bx(1.2,.012,.92),GAP,x,DECK+.006,z); add(bx(1.16,.04,.88,.01),G,x,DECK+.025,z); fuse([-.4,.4].map(k=>at(bx(.05,.016,.78),x+k,DECK+.052,z)),P1); fuse([-.4,0,.4].map(k=>at(cy(.022,.022,.16,10),x+k,DECK+.035,z+sd*.46,0,0,HP)),STEEL);
    grab([x-.08,DECK+.045,sd*.27],[x+.08,DECK+.045,sd*.27],[0,.035,0],STEEL); bolts(row(-.5,.5,6,k=>[x+k,DECK+.047,z+sd*.38]),'y',STEEL,undefined,.01);
    cloth(.56,.7,TEAM,x,DECK+.058,z); [-.18,.18].forEach(k=>add(bx(.022,.008,.76),RUB,x+k,DECK+.072,z));
    [-.36,.36].forEach(k=>scope(x+k,DECK,sd*1.3,sd*HP,P1,undefined,.13)); panel(-1.42,DECK,sd*1.18,.3,.36,G); });
  put(lathe([[.13,0],[.13,.03],[.09,.04],[.09,.07],[.15,.075],[.15,.095],[.09,.12],[0,.125]],24),P1,-3.28,DECK,.0);
  roll(-3.3,DECK+.105,-.72,.9,.1,BAG); roll(-3.3,DECK+.105,.72,.8,.1,NET); whip(-3.3,DECK,-1.32,2.0); tools(.45,DECK,1.2,0);
  // ---------- side armour: two rows of bolted plates standing off the hull, number, unit stripe ----------
  SIDES.forEach(sd=>{ const z=sd*HW;
    const n=6, x0=1.52, w=.83;
    for(let i=0;i<n;i++){ const x=x0-i*w; if(sd>0&&i===0){ // engine exhaust and cooling outlet
        add(bx(.78,.44,.07,.012),P1,x,1.42,z+sd*.03); add(bx(.68,.34,.012),SOOT,x,1.42,z+sd*.066); for(let k=0;k<8;k++) put(bx(.03,.34,.04),P1,x-.3+k*.086,1.42,z+sd*.07,undefined,0,.5); continue; }
      add(bx(w-.02,.55,.075,.014),G,x,1.415,z+sd*.036); bolts([1.2,1.62].flatMap(y=>[-.33,0,.33].map(k=>[x+k,y,z+sd*.076])),'z',STEEL,undefined,.014); }
    add(bx(.5,.5,.03,.008),G,-3.26,1.39,z+sd*.014); extrude([[1.97,1.16],[3.0,1.16],[2.2,1.52],[1.97,1.6]],.07,G,z+sd*.03,undefined,.01); bolts([[2.05,1.24],[2.75,1.22],[2.08,1.5],[2.4,1.36]].map(([x,y])=>[x,y,z+sd*.068]),'z',STEEL);
    add(bx(6.55,.055,.012),TEAM,-.2,1.082,z+sd*.014);
    number('527',-1.0,1.41,z+sd*.077,sd,undefined,.26);
    fuse([-.02,-2.5].map(x=>at(bx(.2,.08,.05),x,1.66,z+sd*.03)),P1); 
    // skirts: steel plates with a rubber hem
    for(let i=0;i<7;i++){ const x=2.72-i*.92; add(bx(.905,.33,.024,.006),G,x,.88,sd*1.625); fuse([-.3,.3].map(k=>at(bx(.022,.29,.012),x+k,.88,sd*1.641)),P1); bolts(row(-.38,.38,4,v=>[x+v,1.01,sd*1.642]),'z',STEEL,undefined,.012); add(bx(.89,.1,.013),RUB,x,.675,sd*1.62); }
    towCable([[-.1,DECK+.025,sd*1.36],[-.6,DECK+.02,sd*1.37],[-1.3,DECK+.02,sd*1.4],[-2.2,DECK+.02,sd*1.41],[-3.1,DECK+.025,sd*1.4]]); [-.5,-1.6,-2.8].forEach(x=>add(bx(.03,.04,.06),STEEL,x,DECK+.012,sd*1.4)); });

  // ---------- rear: powered door, stowage bins, lamps, tow gear ----------
  { const x=RR; add(bx(.02,1.06,1.3),GAP,x+.0,1.16,0); add(bx(.08,1.0,1.24,.014),G,x-.025,1.16,0); fuse([.82,1.5].map(y=>at(bx(.02,.05,1.1),x-.07,y,0)).concat([-.4,.4].map(z=>at(bx(.02,.6,.05),x-.07,1.16,z))),P1);
    [-.45,.45].forEach(z=>put(cy(.035,.035,.24,14),STEEL,x-.04,.66,z,undefined,HP)); put(cy(.08,.09,.03,20),P1,x-.07,1.26,0,undefined,0,0,HP); put(cy(.036,.036,.04,14),STEEL,x-.09,1.26,0,undefined,0,0,HP); add(bx(.06,.09,.22,.01),P1,x-.075,1.42,0); add(bx(.01,.04,.15),GLASS,x-.107,1.42,0);
    rod([x-.1,1.0,-.2],[x-.1,1.0,.2],.014,STEEL); [-.2,.2].forEach(z=>add(bx(.06,.03,.03),STEEL,x-.08,1.0,z)); bolts(row(-.52,.52,8,z=>[x-.066,1.6,z]),'x',STEEL,undefined,.011);
    SIDES.forEach(sd=>{ const z=sd*1.06; add(bx(.28,.5,.62,.016),G,x-.12,1.3,z); add(bx(.3,.022,.64,.005),P1,x-.12,1.56,z); fuse([-.2,.2].map(k=>at(bx(.014,.08,.03),x-.266,1.47,z+k)),STEEL); fuse([1.16,1.28,1.4].map(y=>at(bx(.01,.012,.54),x-.263,y,z)),P1);
      add(bx(.05,.08,.18,.01),P1,x-.0,1.0,sd*1.26); add(bx(.012,.05,.06),TAIL,x-.03,1.0,sd*1.3); add(bx(.012,.05,.05),LAMP,x-.03,1.0,sd*1.22); hook(x,.76,sd*.82,-1,P1); }); }

  runningGear({drive:'front',tz:1.36,tw:.38,pitch:.142,wr:.31,tyre:.12,wo:.085,gd:.1,io:.08,rk:.8,wx:[2.22,1.4,.58,-.24,-1.06,-1.88],id:[-2.86,.6,.25],sp:[2.94,.66,.24],rr:[1.75,-.05,-1.75],ry:.83,rin:.06,sag:.025,wm:W,bolts:8,ribs:6,teeth:13,pads:true});

  // =====================================================================
  // TURRET: angular welded box with bolt-on armour, 100 mm launcher and 30 mm cannon in one mantlet
  // =====================================================================
  const T=group(-.3,1.74,0), RF=.62;
  put(cy(1.12,1.14,.06,44),P1,0,.03,0,T); put(cy(1.06,1.06,.08,44),GAP,0,.04,0,T);
  frustum(mir([[1.02,.42],[.62,1.0],[-.86,1.06],[-1.16,.86]]),mir([[.78,.38],[.42,.8],[-.84,.88],[-1.1,.74]]),.07,RF,G,T);
  // applique: two wedge modules on each front cheek, two flat ones along each flank
  SIDES.forEach(sd=>{ const f=([x,z])=>[x,z*sd], b0=[1.24,.44],b1=[.74,1.13], t0=[.9,.4],t1=[.5,.86], c0=[.7,1.15],c1=[-.8,1.2],d0=[.46,.9],d1=[-.78,.97];
    [[b0,b1,t0,t1,.02,.49],[b0,b1,t0,t1,.51,.99],[c0,c1,d0,d1,.0,.49],[c0,c1,d0,d1,.51,1]].forEach(([p,q,u,v,s,e])=>{ const B0=L2(p,q,s),B1=L2(p,q,e),A0=L2(u,v,s),A1=L2(u,v,e), i=k=>[k[0]*.7,k[1]*.7]; frustum([f(i(B0)),f(B0),f(B1),f(i(B1))],[f(i(A0)),f(A0),f(A1),f(i(A1))],.1,.56,G,T);
      bolts([[.1,.14],[.9,.14],[.1,.86],[.9,.86]].map(([a,h])=>{ const lo=L2(B0,B1,a), hi=L2(A0,A1,a), c=L2(lo,hi,h); return [c[0],.1+.46*h+.004,c[1]*sd]; }),'y',STEEL,T,.013); });
    smoke(-.62,.42,sd*1.13,sd*1.0,3,1,P1,T); [.3,-.95].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,RF+.03,sd*.7,T)); warner(.42,RF,sd*.66,T); });
  const GN=group(.96,.33,0,T);
  add(bx(.26,.42,.84,.03),G,.04,0,0,GN); add(bx(.2,.34,.7,.05),BAG,.22,0,0,GN); [0,1,2].forEach(i=>add(bx(.01,.352-i*.01,.712-i*.012),NET,.17+i*.05,0,0,GN)); add(bx(.05,.3,.64,.02),P1,.33,0,0,GN); bolts([-.27,.27].flatMap(z=>[-.11,.11].map(y=>[.358,y,z])),'x',STEEL,GN,.011);
  const tube=(a,b,ra,rb,m,y=0,z=0,s=22)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,y,z,GN,0,0,-HP);
  // 100 mm: thin-walled tube with a painted sleeve at the root
  tube(.33,.86,.1,.092,GS); tube(.86,.9,.099,.099,STEEL); tube(.9,2.94,.075,.067,GS); tube(2.86,2.97,.074,.074,STEEL); tube(2.95,2.975,.05,.05,GAP);
  // 30 mm to its right: ribbed root, clamps to the big tube, muzzle brake
  tube(.33,.78,.05,.044,STEEL,.01,.2); fuse([0,1,2,3,4].map(i=>at(cy(.054,.054,.02,16),.42+i*.07,.01,.2,0,0,HP)),STEEL,GN); tube(.78,2.5,.025,.021,STEEL,.01,.2,14); tube(2.5,2.66,.034,.034,STEEL,.01,.2,14); fuse([0,1].map(i=>at(bx(.018,.05,.075),2.55+i*.05,.01,.2)),DARK,GN);
  [1.2,2.05].forEach(x=>{ add(bx(.035,.03,.13),STEEL,x,.012,.12,GN); put(cy(.034,.034,.035,14),STEEL,x,.01,.2,GN,0,0,HP); put(cy(.08,.08,.035,20),STEEL,x,0,0,GN,0,0,HP); });
  tube(.33,.74,.02,.016,STEEL,-.02,-.23,12); add(bx(.06,.09,.09,.01),P1,.36,-.02,-.23,GN);
  // roof: gunner left with a boxed sight, commander right with a panoramic sight
  gunSight(.24,RF,-.44,G,T);
  hatch(-.36,RF,-.44,.24,G,T,PI); [-1.6,-.5,.3].forEach(a=>scope(-.36+Math.cos(a)*.34,RF,-.44+Math.sin(a)*.34,a,P1,T,.12));
  const CU=group(-.36,RF,.42,T); put(cy(.34,.38,.08,32),G,0,.04,0,CU); hatch(-.02,.075,0,.24,G,CU,PI); for(let i=0;i<6;i++){ const a=-1.6+i*.6; scope(Math.cos(a)*.32,.06,Math.sin(a)*.32,a,P1,CU,.11); }
  panorama(.22,RF,.36,T,.86);
  put(lathe([[.1,0],[.1,.03],[.07,.05],[0,.058]],20),P1,-.7,RF,0,T); windMast(-.96,RF,0,T); whip(-1.0,RF-.01,-.6,1.9,T); whip(-1.0,RF-.01,.6,1.5,T); cable([[.0,RF+.012,-.2],[-.3,RF+.012,-.06],[-.7,RF+.012,-.16],[-.98,RF+.012,-.5]],.008,RUB,T,16);
  fuse([at(bx(.012,.01,1.6),-.78,RF+.002,0),at(bx(1.0,.01,.012),-.3,RF+.002,0)],P1,T);
  // bustle bin and basket
  add(bx(.3,.36,1.3,.02),G,-1.26,.36,0,T); add(bx(.32,.022,1.32,.008),P1,-1.26,.545,0,T);
  basket([[-1.05,.86],[-1.2,1.0],[-1.72,.84],[-1.72,-.84],[-1.2,-1.0],[-1.05,-.86]],[.2,.32,.44,.56],.17,T); fuse(row(-.76,.76,8,z=>rodAt(V(-1.38,.2,z),V(-1.72,.2,z),.011,6)),P1,T);
  roll(-1.56,.32,-.36,.76,.115,BAG,T); add(bx(.26,.2,.5,.025),NET,-1.56,.31,.4,T);
  add(bx(.24,.014,.6,.004),TEAM,-1.26,.562,0,T);
  projectCamo();
}});
