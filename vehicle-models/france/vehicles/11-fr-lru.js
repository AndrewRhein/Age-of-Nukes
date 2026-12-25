// LRU: tracked rocket launcher (M270A1 family). Low armoured cab in front, turning launcher module with two pods of six tubes behind.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-lru', nation:'France', name:'LRU', role:'Tracked rocket launcher, two pods of six guided rockets', build(K){
  const {THREE, root, add, box, extrude, frustum, group, paint, M, mats} = K, SEED = 32;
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
  // three-tone camouflage: main plates, and the same pattern a shade darker for bolted-on panels. Small parts stay green. GS is the smooth-shaded version for cast shapes
  const CAMO = c => K.camo(['#525c3a','#5b4531','#2b2b25','#525c3a'], {scale:.9, seed:SEED, color:new THREE.Color(c,c,c)});
  const G = CAMO(1), GP = CAMO(.86), GS = Object.assign(CAMO(1),{flatShading:false}), P1 = paint('#4c5536'), P2 = paint('#444c31'), W = paint('#475033');
  // camouflage runs across the whole machine as if sprayed on: patches wrap from the roof down the sides and ends
  function wrapCamo(hw,yt,hl,ox=0,oz=0,CX=0){
    root.updateMatrixWorld(true); const a=V(0,0,0), b=V(0,0,0), c=V(0,0,0), n=V(0,0,0), e=V(0,0,0);
    root.traverse(o=>{ if(!o.isMesh||(o.material!==G&&o.material!==GP&&o.material!==GS)) return;
      const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone(), p=g.attributes.position, uv=new Float32Array(p.count*2);
      for(let i=0;i<p.count;i+=3){ const q=[a,b,c].map((v,k)=>v.fromBufferAttribute(p,i+k).applyMatrix4(o.matrixWorld)); n.subVectors(b,a).cross(e.subVectors(c,a));
        const X=Math.abs(n.x), Y=Math.abs(n.y)*1.05, Z=Math.abs(n.z);
        q.forEach((v,k)=>{ let s=v.x, t=v.z; if(o.material===GS){ const l=Math.hypot(s-CX,t)||1, h=yt-v.y; s+=(s-CX)/l*h; t+=t/l*h; } else if(Z>=X&&Z>=Y) t=Math.sign(n.z)*(hw+yt-v.y); else if(X>Y) s=Math.sign(n.x)*(hl+yt-v.y); uv[(i+k)*2]=s+ox; uv[(i+k)*2+1]=t+oz; }); }
      g.setAttribute('uv',new THREE.BufferAttribute(uv,2)); o.geometry=g; });
  }
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------

  // flat-faceted skin through matching cross-sections: [x, [[y,z],...]] listed rear to front, closed at both ends
  function skin(secs, mat, par){
    const P=[], n=secs[0][1].length, tri=(a,b,c)=>P.push(...a,...b,...c), pt=(s,i)=>[s[0],s[1][i%n][0],s[1][i%n][1]];
    for(let k=0;k<secs.length-1;k++) for(let i=0;i<n;i++){ const a=pt(secs[k],i), b=pt(secs[k],i+1), c=pt(secs[k+1],i), d=pt(secs[k+1],i+1); tri(a,b,c); tri(b,d,c); }
    const L=secs[secs.length-1]; for(let i=1;i<n-1;i++){ tri(pt(secs[0],0),pt(secs[0],i+1),pt(secs[0],i)); tri(pt(L,0),pt(L,i),pt(L,i+1)); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals();
    const u=[]; for(let i=0;i<P.length;i+=3) u.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(u,2)); return add(g,mat,0,0,0,par);
  }
  const face=(x,y,a,par)=>{ const g=group(x,y,0,par); g.rotation.z=-a; return g; };       // plate frame: +x down the plate, +y out
  // wheel arch outline (flattened circle) from belly line to belly line
  // gun tube along +x from a to b, radii ra -> rb

  // ---------- running gear ----------
  // sprocket at the front (sp), idler at the back (id). cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082;
    const C = (x,y,r) => ({x,y,r:r+OFF});
    const rear = C(c.wx[c.wx.length-1],wy,c.wr), front = C(c.wx[0],wy,c.wr), idl = C(...c.sp), spr = C(...c.id);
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
    const R=c.wr, tw=.17, o=.12;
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
        put(tyreG,RUB,x,wy,z+sd*o,undefined,face); put(tyreG,RUB,x,wy,z-sd*o,undefined,face);
        put(discG,c.wm,x,wy,z+sd*o,undefined,face); put(backG,c.wm,x,wy,z-sd*o,undefined,face); put(discG,c.wm,x,wy,z-sd*o,undefined,face);
        put(ribG,c.wm,x,wy,z+sd*o,undefined,face); put(hubG,c.wm,x,wy,z+sd*(o+.075),undefined,face); put(boltG,STEEL,x,wy,z+sd*o,undefined,face,0,0);
        put(cy(.06,.06,.3,12),STEEL,x,wy,z-sd*.20,undefined,HP);
        beam([x,wy,z-sd*.26],[x+.27,wy+.16,z-sd*.26],.1,.07,c.wm);                                   // trailing arm
        put(cy(.09,.09,.1,14),c.wm,x+.27,wy+.16,z-sd*.27,undefined,HP);
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.23],[x+.33,wy+.42,z-sd*.23],.035,STEEL,undefined,10);  // damper
      });
      [-.12,.12].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.22,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.13,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.24,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.10,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.10,undefined,k*HP); });
      put(cy(.055,.055,.50,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.26],[c.id[0]+.3,c.id[1]+.06,z-sd*.26],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
    });
  }
  const TUBE=paint('#8a866c',{flatShading:false}), POD=paint('#77735a');
  // =====================================================================
  // CHASSIS: tub between the tracks, shallow sponsons, flat rear deck
  // =====================================================================
  const YD=1.34, YS=1.06, HW=1.45, XR=-3.36, XC=1.64, XN=3.42;
  extrude([[XR+.02,.90],[XR+.36,.44],[2.35,.44],[3.12,.80],[3.30,1.08],[XR,1.08]],1.86,G,0,undefined,.014);
  extrude([[XR,YS],[3.16,YS],[3.30,1.14],[3.30,YD],[XR,YD]],HW*2,G,0,undefined,.014);
  { const g=group(2.735,.62,0), a=Math.atan2(.36,.77); g.rotation.z=a-HP; put(bx(.026,.74,1.62,.008),P1,.014,0,0,g); fuse([-.62,-.21,.21,.62].map(z=>at(bx(.03,.62,.04),.032,0,z)),P1,g); bolts([-.30,.30].flatMap(y=>row(-.74,.74,8,z=>[.032,y,z])),'x',STEEL,g); }
  SIDES.forEach(sd=>{ const z=sd*(HW+.004);
    // sponson: stowage doors, stripe, hinges, rubber edge
    [[-2.92,.70],[-2.16,.76],[-1.36,.76],[-.56,.76],[.24,.76],[1.04,.76]].forEach(([x,w],i)=>{ add(bx(w-.02,.235,.010),GAP,x,YS+.140,z); add(bx(w-.045,.215,.022,.005),i%2?GP:G,x,YS+.140,z+sd*.008); bolts([-w/2+.07,w/2-.07].flatMap(a=>[YS+.065,YS+.215].map(y=>[x+a,y,z+sd*.022])),'z',STEEL,undefined,.011); if(i%2) grab([x-.07,YS+.10,z+sd*.018],[x+.07,YS+.10,z+sd*.018],[0,0,sd*.03],STEEL); else fuse([-.22,.22].map(k=>at(bx(.034,.07,.014),x+k,YS+.22,z+sd*.024)),STEEL); fuse([.08,.16].map(y=>at(bx(w-.16,.012,.010),x,YS+y,z+sd*.020)),P1); });
    add(bx(6.30,.030,.030),P1,-.16,YS+.004,z); add(bx(6.10,.030,.024),P1,-.30,YD-.010,z); add(bx(4.70,.12,.014),RUB,-.90,YS-.055,sd*1.44); bolts(row(-3.1,1.3,14,x=>[x,YS-.02,sd*1.452]),'z',STEEL,undefined,.010);
    // front mudguard and flap, rear flap
    { const q=[[2.60,YS+.02],[3.10,YS+.02],[3.36,YS-.10],[3.42,YS-.28]]; extrude([...q,...q.slice().reverse().map(([x,y],i)=>[x-(i<2?.022:0),y-(i<2?.006:.022)])],.56,G,sd*1.17,undefined,0); } put(bx(.016,.22,.54,.003),RUB,3.425,.70,sd*1.17,undefined,0,0,-.05); bolts(row(-.22,.22,5,k=>[3.43,.80,sd*1.17+k]),'x',STEEL);
    put(bx(.016,.34,.54,.003),RUB,XR-.012,.88,sd*1.17); bolts(row(-.22,.22,5,k=>[XR-.024,1.02,sd*1.17+k]),'x',STEEL);
    [-.030,.030].forEach(k=>add(bx(.20,.16,.024,.004),P1,3.24,.94,sd*.60+k)); put(tor(.058,.017,8,18),STEEL,3.345,.90,sd*.60); put(cy(.016,.016,.12,8),STEEL,3.32,.95,sd*.60,undefined,HP); });
  // tail: lamps, hooks, step, spare track, hitch, power inlet
  { const x=XR; add(bx(.05,.40,1.84,.012),P1,x-.0,.86,0); fuse([-.60,0,.60].map(z=>at(bx(.04,.36,.04),x-.03,.86,z)),P1); bolts(row(-.84,.84,9,z=>[x-.028,1.01,z]),'x',STEEL);
    SIDES.forEach(sd=>{ add(bx(.09,.15,.26,.012),P1,x-.045,1.20,sd*1.20); add(bx(.012,.08,.09),TAIL,x-.094,1.20,sd*1.20-.055); add(bx(.012,.08,.07),LAMP,x-.094,1.20,sd*1.20+.06); hook(x-.05,.80,sd*.66,-1,P1); add(bx(.05,.18,.55,.01),GP,x-.02,1.20,sd*.72); grab([x-.045,1.20,sd*.64],[x-.045,1.20,sd*.80],[-.03,0,0],STEEL); });
    add(bx(.14,.18,.28,.015),P1,x-.05,.76,0); put(tor(.065,.022,8,18),STEEL,x-.14,.74,0,undefined,HP); { for(let i=0;i<3;i++) add(bx(.045,.15,.24,.008),LINK,x-.045,1.20,-.27+i*.27); add(bx(.015,.03,.86),STEEL,x-.072,1.20,0); } }
  // deck: tread plates, lifting eyes, service boxes along the edges behind the cab
  [[-2.90,.56],[-2.90,-.56],[.86,.62],[.86,-.62]].forEach(([x,z])=>panel(x,YD-.004,z,.60,.96,GP)); [-3.20,1.42].forEach(x=>SIDES.forEach(sd=>put(tor(.042,.014,6,14),STEEL,x,YD+.030,sd*1.32,undefined,0,HP)));

  // =====================================================================
  // CAB: full width, raked windscreen behind louvred shutters, flat roof lower than the launcher
  // =====================================================================
  const YC=2.22, XW=2.64, XB=3.20, YB=1.60, sl=Math.atan2(YC-YB,XB-XW), wAt=y=>y<YB?HW-.01:HW-.01-(y-YB)*.20, top=x=>x<XW?YC:x<XB?YC-(x-XW)*(YC-YB)/(XB-XW):YB-(x-XB)*(YB-1.24)/(XN-XB), SLA=Math.atan(.20);
  { const S=x=>{ const y=top(x), t=1-.10*Math.pow(Math.max(0,(x-2.9)/.52),1.3), b=Math.min(YB,y-.04); return [x,[[1.18,-wAt(0)*t],[b,-wAt(b)*t],[y-.03,-wAt(y)*t-.004],[y,-wAt(y)*t+.04],[y,wAt(y)*t-.04],[y-.03,wAt(y)*t+.004],[b,wAt(b)*t],[1.18,wAt(0)*t]]]; }; skin([XC,2.1,XW,2.92,XB,3.32,XN].map(S),G); }
  fuse([at(bx(.018,.014,2.50),XW,YC+.001,0),at(bx(.018,.016,2.56),XB+.004,YB+.002,0)],P1);
  // windscreen: three armoured panes in frames with half-open louvre shutters above
  { const W3=face((XW+XB)/2,(YC+YB)/2,sl); add(bx(.70,.030,2.46,.008),GP,.02,.010,0,W3); [-.80,0,.80].forEach(z=>{ add(bx(.50,.012,.68),GAP,.02,.028,z,W3); add(bx(.44,.014,.62),GLASS,.02,.034,z,W3); fuse([at(bx(.05,.040,.74),-.235,.036,z),at(bx(.05,.040,.74),.275,.036,z),at(bx(.52,.040,.05),.02,.036,z-.345),at(bx(.52,.040,.05),.02,.036,z+.345)],P1,W3);
      fuse(row(-.13,.17,4,x=>at(bx(.045,.008,.62),x,.062,z,0,0,-.75)),P2,W3); bolts([-.235,.02,.275].flatMap(x=>[-.345,.345].map(k=>[x,.060,z+k])),'y',STEEL,W3,.012);
      rod([.24,.06,z-.18],[.06,.075,z+.10],.007,DARK,W3,6); }); bolts(row(-1.14,1.14,12,z=>[-.32,.028,z]),'y',STEEL,W3,.012); }
  // nose plate: grille, tow plate, lamps in guards
  { const N=face((XB+XN)/2,(YB+1.24)/2,Math.atan2(YB-1.24,XN-XB)); add(bx(.36,.024,1.90,.006),P1,0,.010,0,N); grille(0,.018,.44,.24,.80,6,P2,N); add(bx(.24,.020,.70,.006),GP,0,.026,-.46,N); bolts([-.09,.09].flatMap(x=>[-.76,-.46,-.16].map(z=>[x,.038,z])),'y',STEEL,N,.012); }
  SIDES.forEach(sd=>{ light(3.46,1.42,sd*1.12,sd,P1,undefined,sd<0); add(bx(.10,.12,.14,.01),P1,3.36,1.30,sd*1.12); add(bx(.07,.07,.12,.01),P1,3.34,1.42,sd*.93); add(bx(.012,.04,.08),M(0x5a3d20,{roughness:.4}),3.38,1.42,sd*.93);
    // door with window, hinges, handle, step and grab bars
    const D=group(2.12,(YB+YC)/2,sd*(wAt((YB+YC)/2)+.0)); D.rotation.x=-sd*SLA; add(bx(.86,.58,.012),GAP,0,-.02,sd*.006,D); add(bx(.83,.56,.034,.008),GP,0,-.02,sd*.018,D); add(bx(.44,.26,.012),GAP,.10,.09,sd*.038,D); add(bx(.40,.22,.012),GLASS,.10,.09,sd*.042,D); fuse([at(bx(.48,.04,.03),.10,.225,sd*.040),at(bx(.48,.04,.03),.10,-.045,sd*.040),at(bx(.04,.30,.03),-.13,.09,sd*.040),at(bx(.04,.30,.03),.33,.09,sd*.040)],P1,D); fuse([-.22,.18].map(y=>at(cy(.022,.022,.13,10),.43,y,sd*.036)),STEEL,D); add(bx(.16,.05,.02),DARK,-.29,-.16,sd*.040,D); grab([-.36,-.18,sd*.03],[-.24,-.18,sd*.03],[0,0,sd*.035],STEEL,D); bolts(row(-.36,.36,6,x=>[x,-.27,sd*.038]),'z',STEEL,D,.011);
    { const L=group(2.12,1.46,sd*(HW-.006)); add(bx(.83,.22,.030,.006),G,0,0,sd*.012,L); bolts([-.36,-.12,.12,.36].flatMap(x=>[-.075,.075].map(y=>[x,y,sd*.029])),'z',STEEL,L,.012); }
    add(bx(.40,.26,.024,.006),GP,2.82,1.44,sd*(HW-.012)); fuse(row(-.14,.14,6,k=>at(bx(.014,.18,.030),2.82+k,1.44,sd*(HW-.006))),P1);
    rod([1.76,1.42,sd*(HW+.05)],[1.76,2.06,sd*(HW-.05)],.012,STEEL,undefined,8); fuse([[1.43,.05],[2.05,-.05]].map(([y,k])=>rodAt(V(1.76,y,sd*(HW+k)),V(1.76,y,sd*(HW-.12)),.011,6)),STEEL);
    { const x=2.12, z=sd*(HW+.03); rod([x-.17,.74,z],[x+.17,.74,z],.014,STEEL,undefined,8); [-.17,.17].forEach(k=>rod([x+k,.74,z],[x+k,1.12,sd*(HW-.0)],.012,STEEL,undefined,8)); }
    // mirrors on tubular arms
    { const x=2.86, y=1.96; rod([x-.10,y+.12,sd*1.32],[x+.12,y+.18,sd*1.50],.012,STEEL,undefined,8); rod([x+.05,y-.32,sd*1.40],[x+.12,y-.24,sd*1.50],.012,STEEL,undefined,8); rod([x+.12,y-.24,sd*1.50],[x+.12,y+.20,sd*1.50],.011,STEEL,undefined,8); put(bx(.055,.30,.17,.012),DARK,x+.13,y-.02,sd*1.485,undefined,0,sd*.2); put(bx(.008,.25,.13),GLASS,x+.098,y-.02,sd*1.480,undefined,0,sd*.2); } });
  // roof: hatch on the right, ventilator, folded aerials, rail, stowed net
  hatch(2.10,YC-.004,.62,.29,GP,undefined,PI); [-.5,.1,.7].forEach(a=>scope(2.10+Math.cos(a)*.40,YC-.006,.62+Math.sin(a)*.40,a,P1,undefined,.14)); panel(2.08,YC-.004,-.64,.66,.74,GP); cloth(.44,.54,TEAM,2.08,YC+.028,-.64,undefined,0,.003); put(lathe([[.12,0],[.12,.045],[.08,.07],[0,.08]],20),P1,2.34,YC-.004,.02); add(bx(.22,.09,.26,.012),P1,1.86,YC+.04,.0); fuse(row(-.08,.08,4,z=>at(bx(.17,.012,.024),1.86,YC+.088,z)),GAP);
  bolts(row(-1.18,1.18,14,z=>[1.70,YC+.004,z]).concat(row(1.8,2.55,6,x=>[x,YC+.004,1.24]),row(1.8,2.55,6,x=>[x,YC+.004,-1.24])),'y',STEEL,undefined,.011); whip(1.80,YC-.01,-1.10,1.5); whip(1.80,YC-.01,1.10,1.2);
  // back wall of the cab: louvred intake, exhaust, spare cans
  { add(bx(.030,.52,1.60,.008),P1,XC-.010,1.84,0); fuse(Array.from({length:8},(_,i)=>at(bx(.026,.030,.70),XC-.030,1.64+i*.058,.38,0,0,-.5)),P2); add(bx(.05,.42,.60,.01),GP,XC-.025,1.84,-.42); bolts([-.66,-.18].flatMap(z=>[1.68,2.0].map(y=>[XC-.054,y,z])),'x',STEEL); rod([XC-.02,1.44,1.24],[XC-.02,2.10,1.18],.055,SOOT,undefined,16); add(bx(.012,.46,.13),P1,XC-.082,1.78,1.21); }

  // =====================================================================
  // LAUNCHER MODULE: turntable, base frame, raising box hinged at the rear
  // =====================================================================
  const TX=-1.36, T=group(TX,YD,0); T.userData.part='T';
  put(cy(1.14,1.16,.045,44),P1,TX,YD+.010,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.10,YD+.036,Math.sin(i*PI/14)*1.10]),'y',STEEL,undefined,.012); put(cy(1.03,1.03,.09,42),GAP,0,.055,0,T);
  extrude([[-1.98,.10],[1.30,.10],[1.52,.17],[1.52,.27],[-1.98,.27]],1.70,G,0,T,.012); add(bx(3.4,.05,2.10,.01),G,-.24,.20,0,T);
  SIDES.forEach(s=>{ // base frame: side beams, hydraulic pack, electronics boxes, cables
    beam([-2.00,.24,s*1.12],[1.50,.24,s*1.12],.10,.14,P1,T); bolts(row(-1.8,1.4,12,x=>[x,.24,s*1.196]),'z',STEEL,T,.012); [[-.86,.62],[-.10,.70],[.72,.72]].forEach(([x,l],i)=>{ add(bx(l,.16,.20,.012),i===1?G:GP,x,.21,s*1.27,T); fuse([-.3,.3].map(k=>at(bx(.03,.06,.014),x+k*l,.25,s*1.376)),STEEL,T); add(bx(l+.012,.016,.21),P1,x,.294,s*1.27,T); });
    cable([[-1.7,.31,s*.9],[-1.0,.32,s*.96],[.2,.31,s*.94],[1.2,.31,s*.90]],.018,RUB,T,24);
    // hinge lugs at the rear
    [.94,1.16].forEach(z=>extrude([[-2.10,.18],[-1.62,.18],[-1.76,.44],[-1.86,.50],[-1.98,.50],[-2.08,.42]],.05,P1,s*z,T,.008)); });
  const HX=-1.92, HY=.40, GN=group(HX,HY,0,T); GN.userData.part='GN';                                 // hinge line
  put(cy(.055,.055,2.42,16),STEEL,0,0,0,GN,HP); SIDES.forEach(s=>put(cy(.09,.09,.05,18),P1,0,0,s*1.215,GN,HP));
  const X0=-.12, X1=4.34, Y0=.0, Y1=.86, BW=1.31, xm=(X0+X1)/2, L=X1-X0;
  // box shell: floor frame, side walls, roof with a lip over the tube mouths, centre wall
  add(bx(L-.16,.05,2*BW-.06,.01),G,xm-.02,Y0+.0,0,GN); fuse([.5,1.4,2.3,3.2,4.0].map(x=>at(bx(.10,.09,2.44),x,-.055,0)),P1,GN); SIDES.forEach(s=>beam([.0,-.055,s*.86],[4.1,-.055,s*.86],.09,.12,P1,GN));
  extrude([[X0,Y1-.03],[X1+.05,Y1-.03],[X1+.05,Y1],[X1-.02,Y1+.04],[X0,Y1+.04]],2*BW,G,0,GN,.010); extrude([[X0+.10,Y0],[X1-.08,Y0],[X1+.02,Y1],[X0,Y1]],.06,G,0,GN,0);
  SIDES.forEach(s=>{ extrude([[X0+.10,Y0-.02],[X1-.08,Y0-.02],[X1+.02,Y1],[X0,Y1]],.050,G,s*(BW-.025),GN,.008); const z=s*(BW+.004);
    // side wall: pressed frames, bolted panels, handles, lamp
    fuse([.02,.90,1.78,2.66,3.54,4.12].map(x=>at(bx(.055,.82,.040),x,.42,z+s*.012)).concat([at(bx(4.10,.045,.036),2.07,.045,z+s*.012),at(bx(4.24,.045,.036),2.10,.81,z+s*.012)]),P1,GN); [.46,1.34,2.22,3.10,3.83].forEach((x,i)=>{ const w=i<4?.76:.46; add(bx(w,.62,.016,.004),i%2?GP:G,x,.43,z+s*.006,GN); bolts([-w/2+.05,w/2-.05].flatMap(a=>[.17,.43,.69].map(y=>[x+a,y,z+s*.016])),'z',STEEL,GN,.012); });
    [1.34,3.10].forEach(x=>grab([x-.10,.43,z+s*.012],[x+.10,.43,z+s*.012],[0,0,s*.035],STEEL,GN)); add(bx(3.92,.040,.010),TEAM,2.10,.81,z+s*.032,GN); add(bx(.10,.06,.04,.008),P1,4.12,.70,z+s*.045,GN); });
  // roof: raised ribs, panels, lifting eyes, handrails
  fuse([.02,.75,1.48,2.21,2.94,3.67,4.30].map(x=>at(bx(.05,.030,2.56),x,Y1+.050,0)).concat([-1.24,-.03,.03,1.24].map(z=>at(bx(4.36,.028,.045),2.14,Y1+.050,z))),P1,GN); [.385,1.115,1.845,2.575,3.305,3.985].forEach((x,i)=>SIDES.forEach(s=>{ add(bx(i<5?.60:.50,.014,1.06),(i+(s>0?1:0))%2?GP:G,x,Y1+.046,s*.63,GN); bolts([-.24,.24].flatMap(a=>[-.46,0,.46].map(b=>[x+a*(i<5?1:.85),Y1+.058,s*.63+b])),'y',STEEL,GN,.012); })); SIDES.forEach(s=>{ [.28,4.06].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,Y1+.085,s*1.14,GN,0,HP)); rod([.9,Y1+.13,s*1.24],[3.4,Y1+.13,s*1.24],.011,STEEL,GN,8); fuse([.9,1.73,2.57,3.4].map(x=>rodAt(V(x,Y1+.03,s*1.24),V(x,Y1+.13,s*1.24),.010,6)),STEEL,GN); });
  cloth(.42,.62,TEAM,1.115,Y1+.066,.63,GN,0,.002);
  // ---------- pods: moulded frame plates with six real openings, tube rims, tubes seen between the frames ----------
  const PW=1.10, PH=.80, tz=[-.27,.27], ty=[.150,.415,.680], R=.118, PZ=.655;
  const plateG=(()=>{ const s=new THREE.Shape(); [[-PW/2,0],[PW/2,0],[PW/2,PH],[-PW/2,PH]].forEach(([a,b],i)=>i?s.lineTo(a,b):s.moveTo(a,b)); tz.forEach(a=>ty.forEach(b=>{ const h=new THREE.Path(); h.absarc(a,b-.015,R,0,PI*2,true); s.holes.push(h); })); const g=new THREE.ExtrudeGeometry(s,{depth:.09,bevelEnabled:false,curveSegments:10}); g.rotateY(HP); return g; })();
  const TI=M(0x15140f,{side:THREE.DoubleSide,roughness:.95}), boreG=new THREE.CylinderGeometry(R,R,.62,20,1,true);
  SIDES.forEach(s=>{ const p=group(0,.03,s*PZ,GN);
    [[X1+.015,1],[X0+.03,-1]].forEach(([x,f])=>{ put(plateG,POD,x-(f>0?.09:0),0,0,p); tz.forEach(z=>ty.forEach(y=>{ put(boreG,TI,x-f*.33,y-.015,z,p,0,0,HP); put(cy(R,R,.012,18),GAP,x-f*.46,y-.015,z,p,0,0,HP); put(tor(R+.008,.011,6,22),TUBE,x+f*.002,y-.015,z,p,0,HP); })); bolts([-.51,0,.51].flatMap(z=>[.03,.28,.52,.77].map(y=>[x+f*.004,y,z])),'x',STEEL,p,.011); if(f>0) fuse([.268,.532].map(y=>at(bx(.02,.012,1.02),x+.006,y,0)),P2,p); });
    add(bx(3.10,.72,1.00),P2,2.07,.40,0,p); fuse([1.0,2.1,3.2].map(x=>at(bx(.08,PH,PW),x,PH/2,0)),P2,p); });
  // hoists: twin booms under the roof lip with hook blocks
  SIDES.forEach(s=>{ add(bx(.30,.055,.09,.008),P1,X1-.04,Y1-.020,s*PZ,GN); put(cy(.036,.036,.07,14),STEEL,X1+.085,Y1-.045,s*PZ,GN,HP); });
  // raising cylinders between the base frame and the box
  SIDES.forEach(s=>{ rod([.95,.24,s*.62],[-.35,.33,s*.62],.060,P1,T,16); rod([-.35,.33,s*.62],[-.62,.35,s*.62],.036,LAMP,T,14); put(cy(.075,.075,.16,16),STEEL,.95,.24,s*.62,T,HP); });
  // rear end of the module: control box, cable loops
  { add(bx(.16,.30,.34,.012),P1,X0+.02,.40,0,GN); cable([[-1.9,.36,.30],[-2.08,.44,.22],[-2.10,.66,.12],[-2.04,.80,.02]],.018,RUB,T,16); }

  runningGear({tz:1.175,tw:.53,pitch:.15,wr:.305,wx:[2.12,1.26,.40,-.46,-1.32,-2.18],sp:[2.96,.72,.245],id:[-2.92,.66,.235],rr:[1.70,.0,-1.75],ry:.93,rin:.06,sag:.012,wm:W,bolts:10,ribs:6,teeth:12,pads:true});
  wrapCamo(HW,YD+.6,3.4,1.0,.6);
}});
