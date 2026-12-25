// AMX-30 DCA: self-propelled anti-aircraft gun. Ball-shaped turret with two 30 mm guns and a radar dish, on the AMX-30 hull.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'fr-amx30-dca', nation:'France', name:'AMX-30 DCA', role:'Self-propelled anti-aircraft gun, twin 30 mm with radar', build(K){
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
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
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

  const ring=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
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
  // smoke dischargers: n tubes on a bracket, facing plan angle a
  function smoke(x,y,z,a,n,rows,mat,par,r=.046){ const g=group(x,y,z,par), p=r*2.45; g.rotation.y=-a;
    for(let q=0;q<rows;q++){ add(bx(.04,.06,n*p,.008),mat,-.03-q*.1,-.03+q*.1,0,g); for(let i=0;i<n;i++){ const k=(i-(n-1)/2)*p; put(cy(r,r,.22,14),mat,.04-q*.1,.04+q*.1,k,g,0,0,-.9); put(cy(r+.003,r+.003,.024,14),RUB,.124-q*.1,.107+q*.1,k,g,0,0,-.9); } }
    add(bx(.05,.12+rows*.05,n*p*.6),STEEL,-.09,-.01,0,g); }
  // rolled tarpaulin with straps, lying along z (or x)
  function roll(x,y,z,l,r,m,par,alongX,n=3){ put(cy(r,r,l,16),m,x,y,z,par,alongX?0:HP,0,alongX?HP:0); const L=[],E=[]; row(-l*.36,l*.36,n,k=>L.push(alongX?at(tor(r+.003,.007,5,16),x+k,y,z,0,HP):at(tor(r+.003,.007,5,16),x,y,z+k))); fuse(L,RUB,par);
    [-1,1].forEach(k=>E.push(alongX?at(tor(r*.52,.013,5,14),x+k*l/2,y,z,0,HP):at(tor(r*.52,.013,5,14),x,y,z+k*l/2))); fuse(E,m===CANV?CANV2:CANV,par); }
  // jerrycan standing upright, ribs and three-bar handle
  function can(x,y,z,m,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.42,.15,.02),m,0,.21,0,g); fuse([at(bx(.24,.012,.156),0,.13,0),at(bx(.24,.012,.156),0,.29,0),at(bx(.2,.03,.02),0,.45,0),at(bx(.2,.03,.02),0,.45,.05),at(bx(.2,.03,.02),0,.45,-.05),at(cy(.03,.03,.05,10),.13,.44,0)],P1,g); }
  // gun tube along +x from a to b, radii ra -> rb
  const tubeIn=(par,y=0,z=0)=>(a,b,ra,rb,m,s=20,yy=y,zz=z)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,yy,zz,par,0,0,-HP);

  // leaning armour slab between two four-point outlines; faces are turned outward from the true centre
  function slab(bot,top,y0,y1,mat,par){ const n=bot.length, B=bot.map(([x,z])=>V(x,y0,z)), T0=top.map(([x,z])=>V(x,y1,z)), c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // ---------- running gear ----------
  // cfg: tz track centre, tw track width, pitch, wr wheel radius, wx wheel stations, id [x,y,r], sp [x,y,r], rr roller stations, ry roller top height, sag, bolts, ribs
  function runningGear(c){
    const OFF=.045, wy = c.wr+.082;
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
        if(i<2||i===c.wx.length-1) rod([x+.03,wy+.05,z-sd*.27],[x+.33,wy+.42,z-sd*.27],.035,STEEL,undefined,10);  // damper
      });
      [-.15,.15].forEach(dz => put(gearG,STEEL,c.sp[0],c.sp[1],z+dz));
      put(cy(r0-.07,r0-.07,.28,20),c.wm,c.sp[0],c.sp[1],z,undefined,HP); put(sHubG,c.wm,c.sp[0],c.sp[1],z+sd*.17,undefined,face);
      put(cy(.2,.24,.16,18),c.wm,c.sp[0],c.sp[1],z-sd*.29,undefined,-face);
      SIDES.forEach(k => { put(idG,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); put(idRib,c.wm,c.id[0],c.id[1],z+k*.12,undefined,k*HP); });
      put(cy(.055,.055,.62,12),STEEL,c.id[0],c.id[1],z-sd*.08,undefined,HP); beam([c.id[0],c.id[1],z-sd*.3],[c.id[0]-.3,c.id[1]+.06,z-sd*.3],.11,.07,c.wm);
      c.rr.forEach(x => { put(rollG,c.wm,x,c.ry-.115,z-sd*c.rin,undefined,face); put(cy(.035,.035,.3,10),STEEL,x,c.ry-.115,z-sd*.25,undefined,HP); });
    });
  }
  // =====================================================================
  // AMX-30 HULL: cast body between the tracks, long rounded glacis, full-length fenders with lockers
  // =====================================================================
  const PS1=paint('#4c5536',{flatShading:false}), PDISH=paint('#7f8068',{flatShading:false});
  const YD=1.52, YF=1.10, XR=-3.22, XG=1.42, XN=3.20, YN=1.00;
  const yG=x=>x<XG?YD:YD-(YD-YN)*Math.pow((x-XG)/(XN-XG),1.18), slope=x=>Math.atan2(yG(x-.05)-yG(x+.05),.1), glac=(x,z=0)=>{ const g=group(x,yG(x),z); g.rotation.z=-slope(x); return g; };
  extrude([[XR,.66],[XR+.24,.46],[2.30,.46],[3.02,.74],[3.24,.93],[XN+.02,YN],[2.8,YF],[XR,YF]],1.90,G,0,undefined,.014);
  { const S=x=>{ const y=yG(x), k=Math.max(0,(x-1.2)/2.0), w0=1.20-.26*Math.min(1,k*1.5), w2=1.04-.12*k, c=Math.min(.10,(y-.96)*.5); return [x,[[.98,-w0],[Math.max(1.0,y-.26),-w0+.02],[y-c,-w2-.02],[y,-w2+.10],[y,w2-.10],[y-c,w2+.02],[Math.max(1.0,y-.26),w0-.02],[.98,w0]]]; }; skin([XR+.04,-1.0,.9,XG,1.75,2.1,2.45,2.8,3.05,XN].map(S),G); }
  // nose: weld bead, bolted wear plate, towing eyes with shackles
  { const g=group(2.68,.605,0), a=Math.atan2(.28,.72); g.rotation.z=a-HP; put(bx(.026,.62,1.70,.008),P1,.012,0,0,g); fuse([-.66,-.22,.22,.66].map(z=>at(bx(.03,.52,.04),.030,0,z)),P1,g); bolts([-.26,.26].flatMap(y=>row(-.78,.78,8,z=>[.030,y,z])),'x',STEEL,g); }
  SIDES.forEach(sd=>{ [-.030,.030].forEach(k=>add(bx(.18,.15,.024,.004),P1,3.20,.90,sd*.62+k)); put(tor(.058,.017,8,18),STEEL,3.30,.86,sd*.62); put(cy(.016,.016,.12,8),STEEL,3.275,.91,sd*.62,undefined,HP); });
  // fenders: tread plate, valance, brackets, front guard rolled down over the idler, rubber flaps
  SIDES.forEach(sd=>{ const z=sd*1.245, L=2.52-XR;
    add(bx(L,.022,.61),G,(2.52+XR)/2,YF+.012,z); add(bx(L+.40,.085,.016),P1,(2.92+XR)/2,YF-.020,sd*1.545); fuse(row(-3.0,2.3,8,x=>at(bx(.018,.10,.50),x,YF-.05,sd*1.22)),P1);
    { const q=[[2.50,YF+.022],[2.86,YF+.020],[3.06,YF-.045],[3.20,YF-.165],[3.255,.80]], w=.020; extrude([...q,...q.slice().reverse().map(([x,y],i)=>[x-w*(i<3?1:0),y-w*(i<3?.4:1)])],.60,G,z,undefined,0); put(bx(.016,.24,.56,.003),RUB,3.262,.715,z,undefined,0,0,-.06); bolts(row(-.24,.24,5,k=>[3.262,.82,z+k]),'x',STEEL); beam([2.95,YF-.10,sd*1.0],[3.17,YF-.18,sd*.93],.03,.03,P1); }
    put(bx(.016,.36,.56,.003),RUB,XR-.012,.90,z); bolts(row(-.24,.24,5,k=>[XR-.024,1.04,z+k]),'x',STEEL); add(bx(.03,.05,.60),P1,XR,YF-.01,z);
    add(bx(5.70,.036,.010),TEAM,-.20,YF-.018,sd*1.555); bolts(row(-3.0,2.6,17,x=>[x,YF+.012,sd*1.553]),'z',STEEL,undefined,.010);
    // lifting eyes on the hull roof
    [1.10,-3.0].forEach(x=>put(tor(.042,.014,6,14),STEEL,x,YD+.030,sd*.80,undefined,0,HP)); });
  // lamps in guards on the glacis, small marker lamps on the fenders
  SIDES.forEach(sd=>{ light(2.74,yG(2.74)+.19,sd*.76,sd,P1,undefined,sd<0); add(bx(.09,.07,.09,.01),P1,2.72,yG(2.72)+.035,sd*.55); add(bx(.012,.04,.06),GLASS,2.768,yG(2.72)+.045,sd*.55); add(bx(.08,.07,.11,.01),P1,2.62,YF+.05,sd*1.40); add(bx(.012,.035,.08),TAIL,2.664,YF+.055,sd*1.40);
    rod([2.35,YF+.01,sd*1.46],[2.37,YF+.40,sd*1.50],.011,STEEL,undefined,8); put(bx(.045,.18,.14,.010),DARK,2.38,YF+.46,sd*1.50,undefined,0,sd*.2); put(bx(.008,.14,.11),GLASS,2.354,YF+.46,sd*1.497,undefined,0,sd*.2); });
  // driver on the left: hatch, three periscopes; bolted plate and splash rail beside him
  { const D=glac(1.80,-.46); put(cy(.33,.37,.08,28),G,0,.015,0,D); hatch(0,.045,0,.25,GP,D,-HP); [-.55,0,.55].forEach(a=>scope(Math.cos(a)*.41,-.01,Math.sin(a)*.41,a,P1,D,.17));
    const A=glac(1.86,.42); add(bx(.62,.010,.72),GAP,0,.004,0,A); add(bx(.60,.030,.70,.008),GP,0,.016,0,A); bolts([-.25,0,.25].flatMap(x=>[-.29,0,.29].filter(q=>x||q).map(q=>[x,.034,q])),'y',STEEL,A,.013); grab([-.06,.03,.12],[-.06,.03,-.12],[0,.04,0],STEEL,A);
    const B=glac(2.40); put(bx(.028,.085,1.70,.004),P1,0,.03,0,B,0,0,-.35); fuse([-.6,0,.6].map(z=>at(bx(.10,.05,.016),-.05,.02,z)),P1,B); put(lathe([[.075,0],[.075,.03],[.05,.05],[0,.056]],16),P1,-.30,0,-.02,B); }
  // tow cable looped down the right of the hull roof, clipped
  towCable([[2.62,yG(2.62)+.03,.86],[2.1,yG(2.1)+.03,.93],[1.5,YD+.02,.94],[.9,YD+.02,.97]]);
  // engine deck: transmission and radiator grilles, access plates, fillers
  function engineDeck30(x0=-1.08){ const y=YD+.002;
    add(bx(x0-XR-.06,.05,1.72,.012),G,(x0+XR)/2+.02,YD+.012,0); const Y=YD+.036;
    [-.43,.43].forEach(z=>grille(-2.78,Y,z,.66,.80,10,GP)); [-.43,.43].forEach(z=>grille(-2.02,Y,z,.54,.80,8,GP)); [-.43,.43].forEach(z=>panel(-1.44,Y,z,.48,.80,GP));
    [-.43,.43].forEach(z=>[-.25,.25].forEach(k=>grab([-1.52,Y+.02,z+k],[-1.40,Y+.02,z+k],[0,.035,0],STEEL))); put(cy(.075,.08,.03,18),P1,-1.72,Y+.01,0); put(cy(.065,.07,.03,18),P1,-2.40,Y+.01,0); }
  // silencer on a rear fender: ribbed drum under a slotted heat shield, outlet to the rear
  function silencer(sd,x=-2.58,l=.98){ const z=sd*1.32, y=YF+.19; put(cy(.125,.125,l-.08,20),SOOT,x,y,z,undefined,0,0,HP); add(bx(l,.018,.34),P1,x,y+.145,z); add(bx(l,.27,.014),P1,x,y+.005,z+sd*.165); fuse(Array.from({length:12},(_,i)=>at(bx(.030,.17,.006),x-l*.42+i*l*.0764,y+.0,z+sd*.174)).concat(Array.from({length:12},(_,i)=>at(bx(.030,.006,.22),x-l*.42+i*l*.0764,y+.155,z))),GAP);
    [-1,1].forEach(k=>add(bx(.022,.30,.33),P1,x+k*l*.5,y+.0,z)); rod([x-l*.45,y,z],[XR-.10,y+.02,z],.058,SOOT,undefined,16); put(cy(.046,.046,.012,14),GAP,XR-.106,y+.021,z,undefined,0,0,HP); rod([x+l*.42,y,z-sd*.02],[x+l*.42+.16,YD-.12,sd*1.04],.055,SOOT,undefined,14); }
  // tail plate: lamps, telephone box, tow hitch, spare track links, jerrycan rack
  { const x=XR; add(bx(.05,.78,1.86,.012),G,x+.03,1.09,0); fuse([-.62,0,.62].map(z=>at(bx(.05,.70,.04),x-.012,1.08,z)),P1); bolts(row(-.84,.84,9,z=>[x-.004,1.43,z]).concat(row(-.84,.84,9,z=>[x-.004,.76,z])),'x',STEEL);
    add(bx(.03,.30,.52),GAP,x-.006,1.18,.31); fuse(Array.from({length:6},(_,i)=>at(bx(.045,.008,.50),x-.018,1.06+i*.048,.31,0,0,.55)),P1); add(bx(.12,.24,.20,.012),P1,x-.055,1.22,-.42); add(bx(.012,.19,.15),P2,x-.120,1.22,-.42);
    SIDES.forEach(sd=>{ add(bx(.09,.13,.22,.012),P1,x-.05,1.36,sd*.80); add(bx(.012,.07,.08),TAIL,x-.100,1.36,sd*.80-.045); add(bx(.012,.07,.055),LAMP,x-.100,1.36,sd*.80+.05); hook(x-.05,.80,sd*.62,-1,P1); });
    add(bx(.16,.20,.30,.015),P1,x-.05,.80,0); put(tor(.07,.024,8,18),STEEL,x-.15,.78,0,undefined,HP); }
  runningGear({tz:1.265,tw:.57,pitch:.16,wr:.405,wx:[1.98,.95,-.08,-1.11,-2.14],id:[2.83,.72,.26],sp:[-2.84,.68,.28],rr:[2.3,1.45,.42,-.62,-1.6],ry:1.015,rin:.08,sag:.012,wm:W,bolts:12,ribs:5,pads:true});
  engineDeck30(); SIDES.forEach(sd=>silencer(sd));
  // fender lockers, open rack, tools, jerrycans
  SIDES.forEach(sd=>{ const z=sd*1.345; [[1.98,.66],[.98,.80]].forEach(([x,l],i)=>bin(x,YF+.022,z,l,.29,.38,sd,i?G:GP)); bin(.12,YF+.022,z,.80,.32,.38,sd,GP); [-1.12,-1.86].forEach((x,i)=>bin(x-(i?.0:.03),YF+.022,z,.66,.29,.38,sd,i?GP:G)); });
  can(-.56,YF+.02,1.36,P2); can(-.56,YF+.02,-1.36,P2); SIDES.forEach(sd=>fuse([at(bx(.38,.03,.012),-.56,YF+.25,sd*1.445),at(bx(.38,.03,.012),-.56,YF+.25,sd*1.275)],STEEL));
  SIDES.forEach(sd=>cloth(.50,.36,TEAM,-1.86,YF+.330,sd*1.345,undefined,0,.003));

  // =====================================================================
  // TURRET: a ball-shaped casting on a skirted ring, one gun drum each side of the front, radar on the rear roof
  // =====================================================================
  const TX=.10, T=group(TX,YD,0), RF=1.28; T.userData.part='T';
  put(cy(1.13,1.15,.05,44),P1,TX,YD+.012,0); bolts(Array.from({length:28},(_,i)=>[TX+Math.cos(i*PI/14)*1.115,YD+.042,Math.sin(i*PI/14)*1.115]),'y',STEEL,undefined,.012); put(cy(1.03,1.03,.10,42),GAP,0,.05,0,T);
  // welded collar: flat-sided body that carries the ball, lockers on its flanks
  const C0=[[-1.05,.62],[-.60,1.02],[.42,1.02],[.90,.74]], CM=[[-1.20,.74],[-.70,1.21],[.50,1.21],[1.02,.86]], CT=[[-1.12,.66],[-.64,1.08],[.42,1.08],[.88,.76]];
  frustum(ring(C0),ring(CM),.08,.26,G,T); frustum(ring(CM),ring(CM),.26,.52,G,T); frustum(ring(CM),ring(CT),.52,.72,G,T);
  SIDES.forEach(sd=>{ CM.slice(0,-1).forEach((p,i)=>{ const q=CM[i+1], u=CT[i], v=CT[i+1]; [.26,.52].forEach(y=>beam([p[0],y,sd*p[1]],[q[0],y,sd*q[1]],.014,.014,P1,T)); beam([u[0],.72,sd*u[1]],[v[0],.72,sd*v[1]],.014,.014,P1,T); beam([p[0],.26,sd*p[1]],[p[0],.52,sd*p[1]],.014,.014,P1,T); });
    // appliqué plates on the front quarters
    const cor=(i,l,y0,h,m)=>{ const p=CM[i], q=CM[i+1], dx=q[0]-p[0], dz=q[1]-p[1], g=group((p[0]+q[0])/2,y0,sd*(p[1]+q[1])/2,T); g.rotation.y=-Math.atan2(sd*dz,dx); add(bx(l,h,.034,.008),m,0,0,sd*.018,g); bolts([-l/2+.06,0,l/2-.06].flatMap(x=>[-h/2+.05,h/2-.05].map(y=>[x,y,sd*.037])),'z',STEEL,g,.013); return g; };
    cor(2,.54,.39,.24,GP); cor(0,.58,.39,.24,GP);
    // flank lockers with a grab rail over them
    [[.17,.56],[-.40,.54]].forEach(([x,l],i)=>{ add(bx(l,.36,.17,.014),i?GP:G,x,.42,sd*1.29,T); add(bx(l+.014,.022,.185,.006),P1,x,.605,sd*1.29,T); fuse([-.32,.32].map(k=>at(bx(.032,.08,.016),x+k*l,.56,sd*1.382)),STEEL,T); fuse([.34,.46].map(y=>at(bx(l*.84,.012,.010),x,y,sd*1.377)),P1,T); if(!i) grab([x-.07,.40,sd*1.375],[x+.07,.40,sd*1.375],[0,0,sd*.03],STEEL,T); });
  });
  // ball: super-ellipse section, slightly longer than wide
  const RB=1.06, KX=1.03, YC=.50, YT=1.20, prof=y=>RB*Math.pow(1-Math.pow(Math.abs(y-YC)/(y>YC?.80:.72),2.3),1/2.3);
  { const g=lathe([...Array.from({length:15},(_,i)=>{ const y=.10+(YT-.10)*i/14; return [prof(y),y]; }),[prof(YT)-.08,RF-.015],[prof(YT)-.13,RF],[0,RF]],44); g.scale(KX,1,1); add(g,GS,0,0,0,T); }
  const on=(a,y,o=0)=>[Math.cos(a)*(prof(y)+o)*KX,y,Math.sin(a)*(prof(y)+o)];
  // weld beads running up the casting, bolted roof ring, lifting eyes, handrails
  [.62,1.30,1.95,2.5].forEach(a=>SIDES.forEach(sd=>cable(Array.from({length:7},(_,i)=>on(sd*a,.70+.50*i/6,.002)),.010,P1,T,12)));
  cable(Array.from({length:33},(_,i)=>on(i/32*PI*2,YT-.02,.002)),.009,P1,T,64); bolts(Array.from({length:26},(_,i)=>on(i/26*PI*2,YT+.032,-.075)),'y',STEEL,T,.012);
  SIDES.forEach(sd=>{ const p=[1.02,1.22,1.42,1.62].map(a=>on(sd*a,1.02,.055)); cable(p,.011,STEEL,T,14); fuse([p[0],p[3]].map((q,i)=>rodAt(V(...q),V(...on(sd*(i?1.62:1.02),1.0,-.01)),.010,6)),STEEL,T); { const q=on(sd*2.02,1.02); put(tor(.040,.013,6,14),STEEL,q[0],q[1]+.03,q[2],T,0,.4); }
    // small bolted access plates let into the ball
    { const q=on(sd*1.62,.86), g=group(...q,T); g.rotation.order='YXZ'; g.rotation.y=-sd*1.62+HP*1; const f=group(0,0,0,g); f.rotation.x=-.42; add(bx(.34,.24,.030,.008),GP,0,.0,-.004,f); bolts([-.13,.13].flatMap(x=>[-.08,.08].map(y=>[x,y,.012])),'z',STEEL,f,.012); } });
  // ---------- guns: each in a drum mantlet set between fixed cheek plates ----------
  const GX=.72, GY=.60, GZ=.62, GN=group(GX,GY,0,T), DR=.47; GN.userData.part='GN';
  SIDES.forEach(sd=>{ const z=sd*GZ;
    // fixed cheeks: round-ended plates carrying the trunnion, with a hood above the slot
    [-1,1].forEach(k=>{ const q=[]; for(let i=0;i<=16;i++){ const a=-1.25+2.65*i/16; q.push([GX+Math.cos(a)*(DR+.05),GY+Math.sin(a)*(DR+.05)]); } q.push([.10,GY+.52],[.10,.14]); extrude(q,.060,G,z+k*.235,T,.012); put(cy(.13,.14,.03,22),P1,GX,GY,z+k*.275,T,HP); bolts(Array.from({length:8},(_,i)=>[GX+Math.cos(i*PI/4)*.105,GY+Math.sin(i*PI/4)*.105,z+k*.292]),'z',STEEL,T,.011);
      bolts(Array.from({length:7},(_,i)=>{ const a=-1.0+i*.36; return [GX+Math.cos(a)*(DR-.01),GY+Math.sin(a)*(DR-.01),z+k*.267]; }),'z',STEEL,T,.011); });
    add(bx(.62,.10,.41,.01),G,.36,.24,z,T);
    // drum: turns with the gun
    put(cy(DR,DR,.40,34),GS,0,0,z,GN,HP); fuse([-.16,.16].map(k=>at(tor(DR+.002,.008,5,34),0,0,z+k)),P1,GN); put(bx(.20,.34,.30,.02),GP,DR-.03,0,z,GN); add(bx(.030,.36,.32,.006),P1,DR+.075,0,z,GN); bolts([-.12,.12].flatMap(k=>[-.14,.14].map(y=>[DR+.094,y,z+k])),'x',STEEL,GN,.014);
    const tube=tubeIn(GN,0,z); tube(DR+.06,DR+.20,.095,.085,PS1,20); tube(DR+.19,DR+.62,.062,.060,STEEL,16); for(let i=0;i<9;i++) put(tor(.062,.010,5,16),DARK,DR+.23+i*.044,0,z,GN,0,HP); tube(DR+.60,DR+.70,.070,.066,P2,16);
    tube(DR+.70,1.75,.043,.038,STEEL,16); tube(1.75,2.24,.036,.033,STEEL,16); [1.30,1.75].forEach(x=>tube(x-.018,x+.018,.050,.050,P2,16));
    tube(2.22,2.50,.050,.054,DARK,16); fuse([0,1,2,3].flatMap(i=>[at(bx(.026,.115,.034),2.265+i*.056,0,z),at(bx(.026,.034,.115),2.265+i*.056,0,z)]),GAP,GN); tube(2.492,2.506,.026,.026,GAP,12);
    // case chute below the drum
    put(bx(.22,.12,.18,.01),P1,.92,.155,z,T,0,0,.5); put(bx(.02,.09,.14),GAP,1.03,.095,z,T,0,0,.5); });
  // sheer plate between the guns with the coaxial searchlight port and wiper
  slab([[.80,-.34],[1.20,-.34],[1.20,.34],[.80,.34]],[[.30,-.34],[.74,-.34],[.74,.34],[.30,.34]],.36,1.14,G,T); slab([[.75,-.34],[1.08,-.34],[1.08,.34],[.75,.34]],[[.80,-.34],[1.20,-.34],[1.20,.34],[.80,.34]],.10,.36,G,T);
  { const g=group(.975,.75,0,T); g.rotation.z=.533; add(bx(.030,.62,.52,.008),GP,.014,0,0,g); bolts([-.26,0,.26].flatMap(y=>[-.21,.21].map(z=>[.032,y,z])),'x',STEEL,g,.014); add(bx(.05,.16,.30,.01),P1,.035,.12,0,g); add(bx(.012,.10,.24),GLASS,.062,.12,0,g); grab([.03,-.14,-.09],[.03,-.14,.09],[.035,0,0],STEEL,g); }

  // ---------- roof: two crew hatches with vision blocks, sights ahead of them ----------
  SIDES.forEach(sd=>{ const z=sd*.40, x=.02; hatch(x,RF-.012,z,.235,GP,T,PI); (sd<0?[-1.2,-.6,0,.6]:[-.6,0,.6,1.2]).forEach(a=>scope(x+Math.cos(a)*.34,RF-.015,z+Math.sin(a)*.34,a,P1,T,.13)); });
  { const g=group(.50,RF-.06,-.30,T); put(cy(.12,.14,.10,22),P1,0,.04,0,g); add(bx(.26,.22,.26,.018),GP,.01,.19,0,g); add(bx(.012,.13,.18),GAP,.142,.20,0,g); add(bx(.012,.10,.14),GLASS,.148,.20,0,g); add(bx(.31,.014,.29),P1,.025,.308,0,g); }
  { const g=group(.50,RF-.06,.30,T); put(cy(.12,.14,.08,22),P1,0,.03,0,g); put(lathe([[0,-.13],[.09,-.12],[.10,-.05],[.10,.12],[.085,.12],[.08,.10],[0,.10]],20),P1,.0,.17,0,g,0,0,-HP); put(cy(.08,.08,.01,20),GLASS,.105,.17,0,g,0,0,HP); }
  // ---------- fire-control radar: armoured trough, turning pedestal, dish with feed ----------
  { const g=group(-.92,RF-.12,0,T); add(bx(.74,.30,1.0,.02),G,-.02,.06,0,g); fuse([at(bx(.76,.020,.05),-.02,.215,.48),at(bx(.76,.020,.05),-.02,.215,-.48),at(bx(.05,.020,.92),-.37,.215,0)],P1,g); add(bx(.60,.010,.80),GAP,-.02,.213,0,g); bolts(row(-.32,.28,5,x=>[x,.08,.502]).concat(row(-.32,.28,5,x=>[x,.08,-.502])),'z',STEEL,g,.012);
    put(cy(.17,.20,.12,26),P1,0,.27,0,g); put(cy(.13,.15,.12,24),P2,0,.38,0,g); bolts(Array.from({length:10},(_,i)=>[Math.cos(i*PI/5)*.18,.335,Math.sin(i*PI/5)*.18]),'y',STEEL,g,.010); add(bx(.18,.06,.46,.01),P1,0,.46,0,g); SIDES.forEach(k=>{ add(bx(.11,.30,.035,.008),P1,0,.60,k*.21,g); put(cy(.05,.05,.05,14),STEEL,0,.68,k*.225,g,HP); });
    const A=group(.02,.70,0,g); A.rotation.z=.36; const S=.52, z2=1.12; const dish=lathe([[0,-.02],[.12,-.014],[.24,.012],[.36,.056],[.46,.108],[S,.148],[S+.012,.152],[S+.012,.132],[.46,.085],[.36,.034],[.24,-.012],[.12,-.036],[0,-.044]],36); dish.scale(.92,1,z2); put(dish,PDISH,.05,.06,0,A,0,0,-HP);
    { const L=[]; for(let i=0;i<8;i++){ const a=i*PI/4; L.push(rodAt(V(.03,.06+Math.sin(a)*.10,Math.cos(a)*.10*z2),V(.13,.06+Math.sin(a)*.42*.92,Math.cos(a)*.42*z2),.013,6)); } fuse(L,P1,A); } { const t=tor(.27,.012,6,30); const m=put(t,P1,.058,.06,0,A,0,HP); m.scale.set(z2,.92,1); }
    add(bx(.20,.26,.36,.015),P1,-.07,.02,0,A); fuse([-.08,0,.08].map(k=>at(bx(.012,.20,.03),-.175,.02,k)),GAP,A);
    // feed horn on three struts
    put(cy(.045,.030,.10,14),P1,.46,.06,0,A,0,0,HP); put(cy(.047,.047,.012,14),GAP,.405,.06,0,A,0,0,HP); fuse([HP,HP+2.094,HP+4.189].map(a=>rodAt(V(.17,.06+Math.sin(a)*.42,Math.cos(a)*.48),V(.46,.06+Math.sin(a)*.03,Math.cos(a)*.03),.008,6)),STEEL,A); cable([[-.16,-.06,.06],[-.24,-.20,.08],[-.20,-.34,.08],[-.10,-.44,.06]],.012,RUB,A,14); }
  // ---------- flanks and rear: smoke dischargers, lockers, bustle basket, aerials ----------
  SIDES.forEach(sd=>{ smoke(.62,.80,sd*1.02,sd*.95,3,2,P1,T,.042); whip(-1.20,1.02,sd*.60,1.7,T); });
  add(bx(.62,.96,1.34,.022),G,-1.02,.62,0,T); SIDES.forEach(s=>{ bolts([.30,.62,.94].flatMap(y=>[-1.26,-1.02].map(x=>[x,y,s*.672])),'z',STEEL,T,.012); add(bx(.30,.40,.014),GP,-1.12,.80,s*.674,T); });
  add(bx(.16,.78,1.12,.022),G,-1.38,.56,0,T); add(bx(.012,.50,.46),GAP,-1.462,.56,-.27,T); add(bx(.026,.48,.44,.006),GP,-1.470,.56,-.27,T); add(bx(.012,.40,.44),GAP,-1.462,.60,.27,T); fuse(Array.from({length:8},(_,i)=>at(bx(.020,.030,.43),-1.468,.43+i*.048,.27,0,0,-.5)),P1,T); fuse([.40,.72].map(y=>at(cy(.020,.020,.12,10),-1.478,y,-.505)),STEEL,T); grab([-1.482,.50,-.12],[-1.482,.62,-.12],[-.03,0,0],STEEL,T); bolts([.30,.56,.82].flatMap(y=>[-.52,0,.52].map(z=>[-1.464,y,z])),'x',STEEL,T,.012);
  { const X0=-1.44, X1=-1.82; [.32,.48,.64].forEach(y=>{ rod([X1,y,-.70],[X1,y,.70],.012,STEEL,T); SIDES.forEach(s=>rod([X0,y,s*.54],[X1,y,s*.70],.012,STEEL,T)); }); fuse([-.70,-.35,0,.35,.70].map(z=>rodAt(V(X1,.31,z),V(X1,.65,z),.011,8)).concat([-.5,-.17,.17,.5].map(z=>at(bx(.40,.014,.03),-1.62,.315,z))),STEEL,T); roll(-1.63,.41,-.18,.92,.092,CANV,T); add(bx(.26,.24,.34,.03),CANV2,-1.63,.44,.48,T); fuse([.38,.58].map(z=>at(bx(.27,.25,.024),-1.63,.441,z)),CANV,T); }
  cable([[-.5,RF+.01,.30],[-.35,RF+.012,.0],[-.1,RF+.012,-.02],[.3,RF+.005,-.10],[.45,RF+.02,-.22]],.010,RUB,T,18);
  wrapCamo(1.2,YD+.6,2.9,.6,2.6,TX);
}});
