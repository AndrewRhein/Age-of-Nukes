// Tosan light tank: Scorpion family hull, small and low, five wheels a side, faceted turret with a 90 mm gun.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-tosan', nation:'Iran', name:'Tosan', role:'Light tank, 90 mm gun', build(K){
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
  const STEEL = M(0x45423b, {roughness:.62}), DARK = mats.dark, RUB = M(0x211f1d, {roughness:.92}), GLASS = mats.glass, TEAM = mats.team;
  const LINK = M(0x453d33, {roughness:.68, metalness:.3}), GAP = M(0x17140f), ROPE = M(0x4f483c, {roughness:.7}), WOOD = M(0x5c4a34, {roughness:.95});
  const LAMP = M(0x8f938f, {roughness:.25, metalness:.4}), TAIL = M(0x4a1712, {roughness:.4}), CANV = paint(0x7d6c48, {roughness:.95}), CANV2 = paint(0x6d5d3e, {roughness:.95}), PALE = M(0xd8d0bc), SOOT = M(0x1d1a16, {roughness:.95});
  // ========== IRANIAN ARMY DESERT CAMOUFLAGE: large soft patches, sand 61%, red-brown 29%, olive 10%, sprayed edges. Copy the CAMO line, G / GS and drape() for every land vehicle; drape() goes last ==========
  const CAMO = (o={}, SAND='#b89c69', BROWN='#69482f', OLIVE='#666440', cover=[.29,.10], seed=5) => { const m = K.camo([SAND], Object.assign({scale:.8, seed, color:new THREE.Color(1,1,1)}, o)), cv = m.map.image, n = cv.width, c2 = cv.getContext('2d'), im = c2.getImageData(0,0,n,n), C = [SAND,BROWN,OLIVE].map(h => K.lin(h).convertLinearToSRGB()); let s = seed*7919; const r = () => (s = (s*16807)%2147483647)/2147483647;
    const field = () => { const w = []; for(let i=0;i<=4;i++) for(let j=-5;j<=5;j++){ const q = Math.hypot(i*1.35,j); if((i||j>0) && q>1.3 && q<4.4) w.push([i,j,(.4+r())*(q<3.3?1:.45),r()*6.283]); if(i>2&&Math.abs(j)>3) w.push([i*2,j*2,.16*r(),r()*6.283]); } const t = Float32Array.from({length:n}, (_,k) => Math.sin(k/n*Math.PI*2)), f = new Float32Array(n*n); w.forEach(([i,j,a,p]) => { const o = Math.round(p/6.283*n), e = n-1; for(let y=0,q=0;y<n;y++) for(let x=0;x<n;x++) f[q++] += a*t[(i*x+j*y+o)&e]; }); return f; };
    const mask = (f,k) => { const e = Float32Array.from(f).sort(), t = e[Math.floor(n*n*(1-k))], d = (e[Math.floor(n*n*.9)]-e[Math.floor(n*n*.1)])*.012; return f.map(v => Math.min(1,Math.max(0,(v-t)/d+.5))); }, A = mask(field(),cover[0]), B = mask(field(),cover[1]*1.35);
    const px = im.data, [c0,c1,c3] = C.map(c => [c.r*255,c.g*255,c.b*255]); for(let i=0;i<n*n;i++){ const v = .95+r()*.05, a = A[i], b = B[i]*(1-a); for(let j=0;j<3;j++) px[i*4+j] = v*(c0[j]*(1-a-b)+c1[j]*a+c3[j]*b); } c2.putImageData(im,0,0); return m; };
  const G = CAMO(), GS = CAMO({flatShading:false});                                             // flat plates / rounded shapes
  const P = paint(0xa88d5f), PS = paint(0xa88d5f, {flatShading:false}), P2 = paint(0x77604a), W = paint(0x8f7850);   // plain sand fittings, brown fittings, wheels
  // ---------- shared fittings and running gear ----------
  // rolled tarpaulin with straps, lying along z (or x)
  function roll(x,y,z,l,r,m,par,alongX,n=3){ put(cy(r,r,l,16),m,x,y,z,par,alongX?0:HP,0,alongX?HP:0); const L=[],E=[]; row(-l*.36,l*.36,n,k=>L.push(alongX?at(tor(r+.003,.007,5,16),x+k,y,z,0,HP):at(tor(r+.003,.007,5,16),x,y,z+k))); fuse(L,RUB,par);
    [-1,1].forEach(k=>E.push(alongX?at(tor(r*.52,.013,5,14),x+k*l/2,y,z,0,HP):at(tor(r*.52,.013,5,14),x,y,z+k*l/2))); fuse(E,m===CANV?CANV2:CANV,par); }
  // jerrycan standing upright, ribs and three-bar handle
  function can(x,y,z,m,par,ry=0){ const g=group(x,y,z,par); g.rotation.y=ry; add(bx(.34,.42,.15,.02),m,0,.21,0,g); fuse([at(bx(.24,.012,.156),0,.13,0),at(bx(.24,.012,.156),0,.29,0),at(bx(.2,.03,.02),0,.45,0),at(bx(.2,.03,.02),0,.45,.05),at(bx(.2,.03,.02),0,.45,-.05),at(cy(.03,.03,.05,10),.13,.44,0)],P,g); }
  // gun tube along +x from a to b, radii ra -> rb
  const tubeIn=(par,y=0,z=0)=>(a,b,ra,rb,m,s=20,yy=y,zz=z)=>put(cy(rb,ra,+(b-a).toFixed(4),s),m,(a+b)/2,yy,zz,par,0,0,-HP);
  const ring=a=>[...a.map(([x,z])=>[x,-z]),...a.slice().reverse()];
  function solid(B,T0,mat,par){ const n=B.length, c=V(0,0,0), P=[], u=V(0,0,0), v=V(0,0,0), w=V(0,0,0); [...B,...T0].forEach(p=>c.add(p)); c.multiplyScalar(1/(2*n));
    const tri=(a,b,d)=>{ u.subVectors(b,a); v.subVectors(d,a); u.cross(v); if(u.lengthSq()<1e-12) return; w.copy(a).add(b).add(d).multiplyScalar(1/3).sub(c); (u.dot(w)<0?[a,d,b]:[a,b,d]).forEach(p=>P.push(p.x,p.y,p.z)); };
    for(let i=0;i<n;i++){ const j=(i+1)%n; tri(B[i],B[j],T0[j]); tri(B[i],T0[j],T0[i]); } for(let i=1;i<n-1;i++){ tri(T0[0],T0[i],T0[i+1]); tri(B[0],B[i],B[i+1]); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); const U=[]; for(let i=0;i<P.length;i+=3) U.push(P[i]+P[i+2]*.7,P[i+1]+P[i+2]*.7); g.setAttribute('uv',new THREE.Float32BufferAttribute(U,2)); return add(g,mat,0,0,0,par); }
  // face = four corners [bottom start, bottom end, top end, top start]; inside = any point behind it
  function facet(q,inside){ const Q=q.map(p=>V(...p)), X=Q[1].clone().sub(Q[0]).normalize(), N=X.clone().cross(Q[3].clone().sub(Q[0])).normalize(); if(N.dot(Q[0].clone().sub(V(...inside)))<0) N.negate(); const Y=N.clone().cross(X).normalize(); if(Y.dot(Q[3].clone().sub(Q[0]))<0) Y.negate();
    const pt=(u,v,h=0)=>Q[0].clone().lerp(Q[1],u).lerp(Q[3].clone().lerp(Q[2],u),v).addScaledVector(N,h);
    return {N,X,Y,pt}; }
  function mag58(par){ add(bx(.42,.09,.065,.008),STEEL,.02,0,0,par); add(bx(.20,.028,.06),STEEL,-.02,.056,0,par); put(cy(.012,.014,.54,10),STEEL,.48,.012,0,par,0,0,-HP); put(cy(.019,.019,.09,10),DARK,.77,.012,0,par,0,0,HP); put(bx(.24,.095,.034,.006),WOOD,-.31,-.012,0,par,0,0,.08); add(bx(.16,.14,.11,.008),P,.02,-.03,.11,par); add(bx(.012,.045,.012),STEEL,.70,.045,0,par); fuse([at(bx(.03,.10,.03),-.14,-.08,0,0,0,.2),at(bx(.012,.05,.012),.24,.04,0)],DARK,par); }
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
  // lay the pattern over the finished model so patches run on from plate to plate
  function drape(ox=0,oz=0){
    K.root.updateMatrixWorld(true);
    const p = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(), n = new THREE.Vector3();
    K.root.traverse(o => {
      if(!o.isMesh || (o.material !== G && o.material !== GS)) return;
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone(), q = g.attributes.position, uv = new Float32Array(q.count*2);
      for(let i=0;i<q.count;i+=3){
        const t = [a,b,c].map((v,k) => v.fromBufferAttribute(q,i+k).applyMatrix4(o.matrixWorld));
        n.copy(b).sub(a).cross(p.copy(c).sub(a)).normalize();
        const up = Math.abs(n.y) > .55, side = Math.abs(n.z) >= Math.abs(n.x);
        t.forEach((v,k) => { const h = 1.55-v.y; uv[(i+k)*2] = ox + (up||side ? v.x : v.x+Math.sign(n.x)*h); uv[(i+k)*2+1] = oz + (up||!side ? v.z : v.z+Math.sign(n.z)*h); });
      }
      g.setAttribute('uv', new THREE.BufferAttribute(uv,2)); o.geometry = g;
    });
  }
  // hull number in Persian digits, thin painted strokes. c = middle, u = reading direction, v = up the letters, h = height
  function number(str,h,c,u,v,mat,par){
    const D={'۱':[.42,[[.08,1],[.22,.66],[.24,0]]],'۲':[.72,[[.06,1],[.22,.62],[.24,0]],[[.17,.72],[.34,.66],[.54,.74],[.60,1]]],'۳':[.86,[[.06,1],[.22,.62],[.24,0]],[[.17,.70],[.30,.66],[.40,.74],[.43,.95]],[[.43,.80],[.52,.67],[.66,.72],[.74,1]]],'۷':[.80,[[.04,1],[.36,0],[.68,1]]],'۸':[.80,[[.04,0],[.36,1],[.68,0]]]};
    const L=[...str].reduce((a,k)=>a+D[k][0],0)-.12, U=V(...u).normalize(), W=V(...v).normalize(), N=U.clone().cross(W).normalize(); W.copy(N).cross(U); const B=new THREE.Matrix4().makeBasis(U,W,N).setPosition(...c), out=[]; let x0=-L/2;
    [...str].forEach(k=>{ const [w,...S]=D[k]; S.forEach(q=>q.forEach(([x,y],i)=>{ const a=[(x0+x)*h,(y-.5)*h]; out.push(at(cy(+(.065*h).toFixed(4),+(.065*h).toFixed(4),.006,8),a[0],a[1],.006,HP)); if(i){ const [px,py]=q[i-1], b=[(x0+px)*h,(py-.5)*h], l=Math.hypot(a[0]-b[0],a[1]-b[1]); out.push(at(bx(+l.toFixed(4),+(.13*h).toFixed(4),.006),(a[0]+b[0])/2,(a[1]+b[1])/2,.006,0,0,Math.atan2(a[1]-b[1],a[0]-b[0]))); } })); x0+=w; });
    out.forEach(e=>e.m.premultiply(B)); return fuse(out,mat,par);
  }
  // day and night sight head in an armoured box: hooded window pair
  function sightHead(par,x,y,z,l,h,w,mat){ const g=group(x,y,z,par); add(bx(l,h,w,.02),mat,0,h/2,0,g); add(bx(.012,h*.62,w*.80),GAP,l/2+.004,h*.52,0,g); add(bx(.012,h*.46,w*.36),GLASS,l/2+.010,h*.52,-w*.18,g); put(cy(w*.13,w*.13,.014,18),GLASS,l/2+.010,h*.52,w*.20,g,0,0,HP); add(bx(l+.10,.014,w+.02),P,.05,h+.005,0,g); SIDES.forEach(s=>add(bx(.10,h*.8,.012),P,l/2+.05,h*.55,s*w*.5,g)); bolts([-l*.36,l*.2].flatMap(k=>[[k,h+.016,-w*.36],[k,h+.016,w*.36]]),'y',STEEL,g,.011); return g; }
  // =====================================================================
  // HULL: narrow tub, full-width upper hull with a long shallow glacis, engine front right, driver front left
  // =====================================================================
  const YD=1.34, YS=.90, HW=1.045, XR=-2.30, GX=.92, NX=2.28, NY=.93, SL=(YD-NY)/(NX-GX), GA=Math.atan(SL), glY=x=>YD-(x-GX)*SL;
  extrude([[XR+.03,.62],[XR+.18,.36],[1.52,.36],[2.16,.70],[2.26,.92],[XR+.03,.92]],1.22,G,0,undefined,.012);
  extrude([[XR,YS],[2.12,YS],[NX,NY],[GX,YD],[XR+.05,YD]],HW*2,G,0,undefined,.014);
  fuse([at(bx(.014,.010,HW*2-.05),GX,YD+.001,0),at(bx(.016,.018,HW*2-.1),NX+.002,NY-.006,0),...SIDES.flatMap(s=>[at(bx(GX-XR-.1,.012,.014),(GX+XR)/2,YD,s*(HW-.012)),at(bx(4.3,.026,.018),-.08,YS+.030,s*HW)])],P);
  const GF=group(GX,YD,0); GF.rotation.z=-GA; const L=x=>(x-GX)/Math.cos(GA);
  // rounded nose plate with stiffeners, mudguards, hooks
  put(bx(.022,.44,1.12,.006),P,1.88,.52,0,undefined,0,0,-1.07); fuse([-.42,0,.42].map(z=>at(bx(.03,.40,.035),1.89,.505,z,0,0,-1.07)),P); [-.44,.44].forEach(z=>hook(2.25,.78,z,1,P));
  SIDES.forEach(s=>{ put(bx(.02,.30,.40),RUB,2.26,.80,s*.86,undefined,0,0,.16); put(bx(.02,.36,.40),RUB,XR-.01,.74,s*.86); bolts(row(-2.15,1.95,20,x=>[x,YS+.030,s*(HW+.009)]),'z',STEEL,undefined,.010); });
  // glacis: louvred engine hatch on the right, access plate, lamps, spare links, splash strip
  add(bx(.98,.022,.98,.006),G,.62,.012,.44,GF); add(bx(.70,.012,.76),GAP,.62,.026,.46,GF); for(let i=0;i<13;i++) put(bx(.034,.007,.74),P,.30+i*.053,.036,.46,GF,0,0,.35); fuse([at(bx(.03,.03,.82),.26,.034,.46),at(bx(.03,.03,.82),.98,.034,.46),at(bx(.72,.03,.03),.62,.034,.07),at(bx(.72,.03,.03),.62,.034,.85),at(bx(.72,.026,.02),.62,.034,.46)],P,GF); bolts(row(.0,.88,8,z=>[.17,.026,z]).concat(row(.0,.88,8,z=>[1.07,.026,z])),'y',STEEL,GF,.011); fuse([.18,.70].map(z=>at(cy(.02,.02,.14,10),.11,.03,z,HP)),STEEL,GF);
  put(bx(.026,.08,1.9,.004),P,1.16,.035,0,GF,0,0,-.35);
  { const g=group(.92,.014,-.52,GF); for(let i=0;i<6;i++) fuse([at(bx(.11,.034,.105),0,.012,-.33+i*.132),at(bx(.045,.05,.08),0,.028,-.33+i*.132),at(cy(.012,.012,.125,8),-.056,.012,-.33+i*.132,HP)],LINK,g); fuse([-.04,.04].map(x=>at(bx(.02,.012,.84),x,.040,0)),STEEL,g); }
  SIDES.forEach(s=>{ light(1.98,glY(1.98)+.17,s*.84,s,P,undefined,s<0); add(bx(.07,.05,.06,.01),P,2.06,glY(2.06)+.03,s*.60); add(bx(.012,.03,.045),LAMP,2.10,glY(2.06)+.035,s*.60); put(tor(.036,.011,6,14),STEEL,.08,.03,s*.98,GF,0,HP); });
  // driver: hatch and one wide periscope
  hatch(.74,YD-.004,-.56,.225,G,undefined,PI); put(bx(.12,.10,.34,.012),P,1.08,YD-.02,-.56,undefined,0,0,-GA*.4); put(bx(.012,.05,.27),GLASS,1.146,YD-.030,-.56,undefined,0,0,-GA*.4); [-1.1,1.0].forEach(a=>scope(.74+Math.cos(a)*.33,YD,-.56+Math.sin(a)*.33,a,P,undefined,.12));
  // right roof edge: intake louvres, long exhaust under a pierced guard
  grille(.52,YD,.46,.44,.66,8,P); { const z=.92; put(cy(.070,.070,1.05,18),SOOT,.10,YD+.10,z,undefined,0,0,HP); put(cy(.046,.046,.20,14),SOOT,-.50,YD+.10,z,undefined,0,0,HP); put(cy(.036,.036,.012,14),GAP,-.602,YD+.10,z,undefined,0,0,HP); add(bx(.92,.012,.19),P,.12,YD+.185,z); SIDES.forEach(k=>add(bx(.92,.11,.012),P,.12,YD+.125,z+k*.092)); fuse(row(-.24,.48,7,x=>at(bx(.06,.014,.10),x,YD+.186,z)),GAP); fuse(row(-.24,.48,7,x=>at(bx(.06,.030,.012),x,YD+.13,z+.094)),GAP); fuse([-.32,.12,.56].map(x=>at(bx(.03,.17,.18),x,YD+.085,z)),P); }
  // hull rear roof: ventilator, eyes, bin, cable
  put(lathe([[.10,0],[.10,.04],[.07,.07],[0,.08]],20),P,-2.02,YD-.002,.0); [[-2.18,.92],[-2.18,-.92]].forEach(([x,z])=>put(tor(.036,.011,6,14),STEEL,x,YD+.03,z,undefined,0,HP)); panel(-2.02,YD-.002,-.50,.34,.50,G); panel(-2.02,YD-.002,.50,.34,.50,G);
  tools(.10,YD,-.92,0); whip(-2.16,YD-.01,-.72,1.5);
  // sides: lockers over the tracks, cable, recognition stripe
  SIDES.forEach(s=>{ const z=s*(HW+.004); [[-1.72,.86],[-.78,.86]].forEach(([x,l],i)=>{ add(bx(l+.02,.30,.010),GAP,x,1.13,z); add(bx(l,.28,.036,.010),G,x,1.13,z+s*.012); fuse([-.28,.28].map(k=>at(bx(.03,.07,.014),x+k*l,1.215,z+s*.035)),STEEL); fuse([at(bx(l*.86,.014,.010),x,1.12,z+s*.031),at(bx(l*.86,.014,.010),x,1.05,z+s*.031)],P); });
    fuse([-.28,.36,1.0].map(x=>at(bx(.012,.36,.010),x,1.12,z)),P); towCable([[-.20,1.24,s*(HW+.020)],[.1,1.10,s*(HW+.020)],[.55,1.08,s*(HW+.020)],[1.0,1.12,s*(HW+.020)]]); [.1,.75].forEach(x=>add(bx(.03,.05,.05),STEEL,x,1.09,s*(HW+.012)));
    add(bx(4.22,.042,.012),TEAM,-.10,.960,s*(HW+.010)); });
  // rear plate: crew door, lamps, hooks, jerrycans in a rack
  add(bx(.012,.40,.62),GAP,XR-.002,1.12,0); add(bx(.035,.37,.59,.008),G,XR-.018,1.12,0); fuse([-.13,.13].map(y=>at(cy(.02,.02,.12,10),XR-.035,1.12+y,.32)),STEEL); grab([XR-.03,1.06,-.20],[XR-.03,1.20,-.20],[-.035,0,0],STEEL); fuse([-.12,.12].map(z=>at(bx(.014,.30,.03),XR-.040,1.12,z)),P);
  SIDES.forEach(s=>{ add(bx(.05,.10,.17,.01),P,XR-.012,1.02,s*.96); add(bx(.012,.06,.06),TAIL,XR-.040,1.02,s*.99); add(bx(.012,.06,.05),LAMP,XR-.040,1.02,s*.92); hook(XR+.0,.66,s*.42,-1,P); can(XR-.085,.94,s*.62,s>0?P:P2,undefined,HP); add(bx(.18,.020,.38),P,XR-.085,.935,s*.62); add(bx(.012,.03,.38),P,XR-.170,1.12,s*.62); });
  runningGear({tz:.865,tw:.40,pitch:.115,wr:.285,tyre:.13,wo:.082,gd:.10,io:.075,drive:'front',wx:[1.36,.68,0,-.68,-1.36],id:[-1.94,.50,.19],sp:[1.92,.555,.205],rr:[],ry:.7,rin:.06,sag:.014,wm:W,bolts:8,ribs:6,teeth:11});

  // =====================================================================
  // TURRET: low faceted box set well back, narrow gun face, bustle bin
  // =====================================================================
  const TX=-.72, T=group(TX,YD,0), RF=.62; T.userData.part='T';
  put(cy(.86,.88,.05,42),P,0,.02,0,T); put(cy(.80,.80,.08,42),GAP,0,.035,0,T);
  { const lo=[[-.86,.62],[-.62,.84],[.34,.86],[.86,.36]], mid=[[-.90,.64],[-.64,.90],[.36,.92],[.94,.36]], hi=[[-.80,.50],[-.56,.68],[.14,.66],[.40,.30]];
    frustum(ring(lo),ring(mid),.06,.24,G,T); frustum(ring(mid),ring(hi),.24,RF,G,T);
    SIDES.forEach(s=>{ [[mid[1],hi[1]],[mid[2],hi[2]],[mid[3],hi[3]]].forEach(([a,b])=>beam([a[0],.24,s*a[1]],[b[0],RF,s*b[1]],.014,.014,P,T)); beam([-.64,.24,s*.902],[.36,.24,s*.922],.014,.014,P,T); beam([-.56,RF,s*.68],[.14,RF,s*.66],.012,.012,P,T);
      // flank: bolted plate, lifting eye, number
      const F=facet([[-.60,.26,s*.90],[.32,.26,s*.915],[.14,RF,s*.66],[-.54,RF,s*.68]],[0,.3,0]), g=(u,v,h)=>F.pt(u,v,h); solid([g(.06,.12,-.004),g(.60,.12,-.004),g(.60,.88,-.004),g(.06,.88,-.004)],[g(.075,.15,.022),g(.585,.15,.022),g(.585,.85,.022),g(.075,.85,.022)],G,T);
      const c=g(.33,.5,.036), w=g(.33,.9,0).sub(g(.33,.1,0)); number('۷۳',.21,[c.x,c.y,c.z],[s,0,0],[w.x,w.y,w.z],PALE,T); [[.10,.22],[.56,.22],[.10,.78],[.56,.78]].forEach(([u,v])=>{ const p=g(u,v,.026); put(cy(.013,.013,.018,6),STEEL,p.x,p.y,p.z,T,s*.95); });
      smoke(.36,.31,s*.79,s*.75,4,1,P,T); put(tor(.036,.012,6,14),STEEL,-.40,RF+.02,s*.60,T); }); }
  // 90 mm gun: rounded mantlet, canvas collar, stepped tube, fume ring, two-baffle brake
  const GN=group(.70,.33,0,T), tube=tubeIn(GN); GN.userData.part='GN';
  extrude([[-.18,-.20],[.12,-.21],[.24,-.10],[.24,.10],[.10,.22],[-.24,.24]],.62,G,0,GN,.022); SIDES.forEach(s=>bolts([[-.06,.12],[.10,.0],[-.06,-.12]].map(([x,y])=>[x,y,s*.316]),'z',STEEL,GN,.013)); add(bx(.10,.26,.28,.05),CANV,.28,0,0,GN); [0,1].forEach(i=>add(bx(.010,.272,.292),CANV2,.265+i*.035,0,0,GN));
  tube(.30,.62,.092,.088,G); tube(.60,.64,.098,.098,STEEL); tube(.64,1.70,.074,.064,G); [1.0,1.36].forEach(x=>tube(x-.014,x+.014,.076,.076,STEEL)); tube(1.70,2.42,.062,.057,G); tube(1.68,1.73,.072,.072,STEEL);
  tube(2.40,2.48,.066,.074,STEEL); tube(2.46,2.78,.048,.048,GAP,16); [2.48,2.61,2.75].forEach(x=>tube(x-.020,x+.024,.112,.106,STEEL,22)); SIDES.forEach(k=>put(bx(.29,.036,.13,.008),STEEL,2.62,k*.082,0,GN)); tube(2.774,2.786,.047,.047,GAP,18).name='muzzle';
  tube(.22,.50,.016,.014,STEEL,12,.02,.22); add(bx(.10,.12,.10,.01),P,.18,.02,.22,GN); add(bx(.10,.10,.10,.01),P,.18,.03,-.22,GN); add(bx(.012,.06,.06),GLASS,.234,.03,-.22,GN);
  // gunner's sight box, commander's cupola on the left with a light machine gun, loader's hatch right
  sightHead(T,.20,RF-.012,.40,.30,.21,.26,G); 
  put(cy(.29,.32,.07,30),G,-.24,RF+.025,-.32,T); hatch(-.25,RF+.05,-.32,.205,G,T,PI); [-1.3,-.65,0,.65,1.3].forEach(a=>scope(-.24+Math.cos(a)*.28,RF+.045,-.32+Math.sin(a)*.28,a,P,T,.11));
  hatch(-.36,RF,.34,.21,G,T,PI); [-.6,.5].forEach(a=>scope(-.36+Math.cos(a)*.31,RF,.34+Math.sin(a)*.31,a,P,T,.12));
  { const g=group(.10,RF,-.20,T); put(cy(.05,.07,.06,14),P,0,.02,0,g); put(cy(.022,.022,.22,12),STEEL,0,.14,0,g); const m=group(0,.29,0,g); add(bx(.10,.07,.07,.006),STEEL,0,-.06,0,m); mag58(m); }
  whip(-.70,RF-.01,.42,1.6,T); put(cy(.018,.025,.05,12),DARK,.18,RF+.02,.08,T); put(cy(.009,.009,.26,8),STEEL,.18,RF+.16,.08,T); put(cy(.022,.022,.06,12),DARK,.18,RF+.30,.08,T);
  // bustle: filter box and wire basket with kit, recognition cloth
  add(bx(.34,.36,1.16,.02),G,-1.02,.36,0,T); add(bx(.36,.022,1.18,.008),P,-1.02,.55,0,T); fuse([-.38,.38].map(z=>at(bx(.014,.07,.03),-1.20,.48,z)),STEEL,T); fuse([.24,.34].map(y=>at(bx(.01,.012,1.0),-1.194,y,0)),P,T); cloth(.32,.44,TEAM,-1.02,.572,-.30,T,.02,.003); [-.44,-.16].forEach(z=>add(bx(.37,.008,.02),RUB,-1.02,.583,z,T)); roll(-1.02,.645,.28,.54,.075,CANV,T,false,2);
  drape(3.6,1.4);
}});
