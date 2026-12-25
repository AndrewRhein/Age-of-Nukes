// Raad-2 self-propelled howitzer: long hull on seven wheels a side, very large turret at the rear, 155 mm gun with fume extractor and double-baffle muzzle brake.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-raad2', nation:'Iran', name:'Raad-2', role:'Tracked 155 mm self-propelled howitzer', build(K){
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
  // soft kit: stuffed bag or bundled net, straps round it
  function bag(x,y,z,l,h,w,mat,par,ry=0,straps=2,amp=.03){ const g=group(x,y,z,par); g.rotation.y=ry; const b=new THREE.BoxGeometry(l,h,w,8,5,6), p=b.attributes.position, s=(x*7+z*3)%6;
    for(let i=0;i<p.count;i++){ const a=p.getX(i)/(l/2), c=p.getY(i)/(h/2), d=p.getZ(i)/(w/2), k=1/Math.pow(Math.pow(Math.abs(a),5)+Math.pow(Math.abs(c),5)+Math.pow(Math.abs(d),5),.2)*Math.max(Math.abs(a),Math.abs(c),Math.abs(d)); const n=1-amp+amp*Math.sin(a*4.1+s)*Math.cos(d*3.7+c*2.3+s)*1.6; p.setXYZ(i,a*k*n*l/2,c*k*n*h/2,d*k*n*w/2); }
    b.computeVertexNormals(); add(b,mat,0,h/2,0,g); if(straps){ const c=Array.from({length:21},(_,i)=>{ const t=i/20*PI*2, u=Math.cos(t), v=Math.sin(t), k=1/Math.pow(Math.pow(Math.abs(u),5)+Math.pow(Math.abs(v),5),.2); return V(0,h/2+v*k*h*.497,u*k*w*.497); }); const G1=row(-l*.27,l*.27,Math.max(2,straps),k=>k).flatMap(k=>c.slice(0,-1).map((p,i)=>{ const q=c[i+1], m=p.clone().add(q).multiplyScalar(.5), d=q.clone().sub(p); return at(bx(.03,.014,.075),k,m.y,m.z,-Math.atan2(d.y,d.z),0,0); })); fuse(G1,RUB,g); } return g; }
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
  // surface frame: local +z points away from the plate (heading ry), y runs up it, tilt leans the plate back
  const face = (x,y,z,ry,tilt,par) => { const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.set(-(tilt||0),ry,0); return g; };
  const outward = sd => sd>0 ? 0 : Math.PI;
  // flush access door on a face frame: shadow gap, leaf, pressed ribs, hinges, lever
  function door(g,w,h,mat,x=0,y=0){
    add(bx(w+.03,h+.03,.012),GAP,x,y,.004,g); add(bx(w,h,.03,.01),mat,x,y,.016,g);
    fuse([at(bx(w*.8,.022,.012),x,y+h*.36,.034),at(bx(w*.8,.022,.012),x,y-h*.36,.034),at(bx(.022,h*.72,.012),x-w*.4,y,.034),at(bx(.022,h*.72,.012),x+w*.4,y,.034)],mat,g);
    fuse([-.3,.3].map(k=>at(cy(.019,.019,.12,10),x+w/2+.012,y+k*h,.03)),STEEL,g);
    fuse([at(cy(.026,.026,.05,12),x-w*.31,y,.045,HP),at(bx(.022,.15,.016),x-w*.31,y-.05,.07)],STEEL,g);
    bolts(row(-h*.42,h*.42,5,k=>[x+w*.46,y+k,.032]),'z',STEEL,g,.009);
  }
  // stowage locker standing off a face frame, lid overlapping the front, two hasps
  function locker(g,w,h,d,mat,x=0,y=0){
    add(bx(w,h-.02,d,.016),mat,x,y-.01,d/2,g); add(bx(w+.016,.05,d+.016,.01),mat,x,y+h/2-.022,d/2,g);
    fuse([-.3,.3].map(k=>at(bx(.03,.08,.014),x+k*w,y+h/2-.07,d+.012)),STEEL,g);
    fuse([at(bx(w*.84,.013,.008),x,y-h*.05,d+.003),at(bx(w*.84,.013,.008),x,y-h*.28,d+.003)],mat,g);
  }
  // upright louvred intake on a face frame
  function louvre(g,w,h,n,mat,x=0,y=0){
    add(bx(w,h,.012),GAP,x,y,.004,g); fuse([at(bx(w+.04,.03,.034),x,y+h/2,.014),at(bx(w+.04,.03,.034),x,y-h/2,.014),at(bx(.03,h,.034),x-w/2,y,.014),at(bx(.03,h,.034),x+w/2,y,.014)],mat,g);
    for(let i=0;i<n;i++) put(bx(w-.03,.007,+(h/n*.8).toFixed(4)),mat,x,y-h/2+h*(i+.5)/n,.016,g,.75);
  }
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
  // DShKM 12.7 mm machine gun: slab receiver, round feed cover, finned barrel, gas tube, bell muzzle brake, ammunition box. origin at the trunnion, muzzle +x
  function mg127(par,mat,s=1){
    add(bx(.62,.12,.09,.01),STEEL,-.02,0,0,par); put(cy(.075,.075,.11,16),STEEL,.10,.055,0,par,HP); add(bx(.16,.03,.10),STEEL,-.10,.07,0,par); put(cy(.036,.036,.16,14),STEEL,.36,.01,0,par,0,0,HP);
    put(cy(.019,.024,.90,12),STEEL,.88,.01,0,par,0,0,-HP); fuse(row(.44,.86,13,x=>at(cy(.031,.031,.012,12),x,.01,0,0,0,HP)),STEEL,par); put(cy(.012,.012,.62,8),STEEL,.70,-.036,0,par,0,0,HP); add(bx(.05,.075,.04),STEEL,1.02,-.012,0,par);
    put(cy(.042,.026,.13,14),DARK,1.38,.01,0,par,0,0,-HP); fuse([0,1].map(i=>at(bx(.012,.05,.088),1.35+i*.035,.01,0)),DARK,par); add(bx(.012,.07,.012),STEEL,1.24,.05,0,par);
    add(bx(.36,.24,.15,.012),mat,-.02,-.05,s*.19,par); add(bx(.37,.014,.16),mat,-.02,.075,s*.19,par); fuse([-.12,.08].map(x=>at(bx(.02,.20,.006),x,-.05,s*.268)),STEEL,par); add(bx(.13,.035,.12),STEEL,.08,.05,s*.09,par);
    fuse([at(cy(.013,.013,.16,8),-.36,.03,.0,HP),at(bx(.08,.05,.03),-.33,0,0)],STEEL,par);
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
  // HULL: narrow tub, sponsons over the tracks, sloped nose, driver front left, engine front right
  // =====================================================================
  const YD=1.70, YS=1.03, HW=1.62, XR=-3.16, GX=2.02, NX=3.22, NY=1.12, SL=(YD-NY)/(NX-GX), GA=Math.atan(SL), glY=x=>YD-(x-GX)*SL, L=x=>(x-GX)/Math.cos(GA);
  extrude([[XR+.02,.72],[XR+.22,.45],[2.30,.45],[3.06,.86],[3.16,1.08],[XR+.02,1.08]],2.10,G,0,undefined,.012);
  extrude([[XR,YS],[3.02,YS],[NX,NY],[GX,YD],[XR+.04,YD]],HW*2,G,0,undefined,.016);
  fuse([at(bx(.014,.010,HW*2-.05),GX,YD+.001,0),at(bx(.016,.02,HW*2-.1),NX+.003,NY-.008,0),...SIDES.flatMap(s=>[at(bx(GX-XR-.1,.012,.014),(GX+XR)/2,YD,s*(HW-.014)),at(bx(6.1,.030,.022),-.06,YS+.035,s*HW)])],P);
  // lower nose with stiffeners and hooks, mudguards, rear flaps
  put(bx(.024,.72,1.9,.006),P,2.72,.655,0,undefined,0,0,-1.075); fuse([-.75,-.25,.25,.75].map(z=>at(bx(.035,.68,.04),2.735,.64,z,0,0,-1.075)),P); [-.72,.72].forEach(z=>hook(3.18,.94,z,1,P));
  SIDES.forEach(s=>{ put(bx(.02,.34,.50),RUB,3.17,.86,s*1.34,undefined,0,0,.12); put(bx(.02,.42,.50),RUB,XR-.01,.86,s*1.34); bolts(row(-3.0,2.9,26,x=>[x,YS+.035,s*(HW+.011)]),'z',STEEL,undefined,.011); });
  const GF=group(GX,YD,0); GF.rotation.z=-GA;
  // glacis: transmission door on the right, spare links on the left, lamps behind guards, splash strip, cable
  add(bx(.96,.030,1.24,.010),G,.62,.012,.72,GF); bolts([.20,1.04].flatMap(x=>row(.18,1.26,7,z=>[x,.030,z])),'y',STEEL,GF,.013); fuse([.38,1.06].map(z=>at(cy(.022,.022,.16,10),.12,.030,z,HP)),STEEL,GF); [.50,.94].forEach(z=>grab([.72,.026,z-.06],[.72,.026,z+.06],[0,.035,0],STEEL,GF)); fuse([.40,.84].map(x=>at(bx(.03,.016,1.06),x,.032,.72)),P,GF);
  { const g=group(.66,.014,-.76,GF); [-.12,.12].forEach(x=>{ for(let i=0;i<7;i++) fuse([at(bx(.14,.036,.132),x,.014,-.48+i*.16),at(bx(.05,.05,.10),x,.032,-.48+i*.16),at(cy(.014,.014,.15,8),x-.072,.014,-.48+i*.16,HP)],LINK,g); }); [-.42,.42].forEach(z=>add(bx(.46,.02,.03),STEEL,0,.050,z,g)); }
  put(bx(.028,.10,2.7,.004),P,1.14,.045,0,GF,0,0,-.35);
  SIDES.forEach(s=>{ light(2.98,glY(2.98)+.19,s*1.32,s,P,undefined,s<0); add(bx(.09,.07,.09,.01),P,2.96,glY(2.96)+.05,s*1.06); add(bx(.012,.045,.065),LAMP,3.01,glY(2.96)+.055,s*1.06); put(tor(.042,.013,6,14),STEEL,.10,.03,s*1.48,GF,0,HP); });
  // driver, radiator and exhaust louvres on the front deck
  hatch(1.50,YD-.005,-.92,.27,G,undefined,PI); [-1.0,-.35,.3,.95].forEach(a=>scope(1.50+Math.cos(a)*.37,YD,-.92+Math.sin(a)*.37,a,P,undefined,.15));
  grille(1.42,YD,.72,.86,1.10,14,P); panel(1.44,YD-.002,-.18,.70,.46,G); { const g=group(1.42,YD,1.44); add(bx(.80,.10,.18,.014),P,0,.05,0,g); add(bx(.70,.012,.12),SOOT,0,.104,0,g); fuse(row(-.28,.28,7,x=>at(bx(.014,.03,.13),x,.112,0)),SOOT,g); }
  put(cy(.07,.075,.03,18),P,1.60,YD+.012,-1.44); [[1.90,1.50],[1.90,-1.50]].forEach(([x,z])=>put(tor(.042,.013,6,14),STEEL,x,YD+.032,z,undefined,0,HP));
  // sides: flush lockers, tools, cable, recognition stripe, hull number
  SIDES.forEach(s=>{ [1.62,.62,-.38,-1.38,-2.44].forEach((x,i)=>{ const g=face(x,1.40,s*HW,outward(s),0), w=i>3?.96:.88; if(i===1) return; add(bx(w+.03,.42,.010),GAP,0,0,.002,g); add(bx(w,.39,.024,.008),G,0,0,.012,g); fuse([-.32,.32].map(k=>at(bx(.03,.07,.014),k*w,-.12,.028)),STEEL,g); fuse([-.34,.34].map(k=>at(cy(.012,.012,.11,8),k*w,.195,.022,0,0,HP)),STEEL,g); fuse([at(bx(w*.84,.013,.008),0,.06,.026),at(bx(w*.84,.013,.008),0,-.05,.026)],P,g); });
    fuse([2.12,1.12,.12,-.88,-1.90].map(x=>at(bx(.012,.62,.010),x,1.40,s*(HW+.004))),P);
    number('۲۳۸',.30,[.62,1.42,s*(HW+.006)],[s,0,0],[0,1,0],PALE);
    towCable([[2.45,1.22,s*(HW+.03)],[2.0,1.135,s*(HW+.03)],[.6,1.125,s*(HW+.03)],[-1.2,1.125,s*(HW+.03)],[-2.5,1.135,s*(HW+.03)],[-2.95,1.22,s*(HW+.03)]]); [1.7,.4,-1.0,-2.3].forEach(x=>add(bx(.03,.06,.06),STEEL,x,1.13,s*(HW+.02)));
    add(bx(5.06,.050,.012),TEAM,-.55,1.655,s*(HW+.008)); });
  // rear: crew door, folded spades, lamps, hooks, lockers
  { const g=face(XR,1.36,0,-HP,0); door(g,.96,.58,G); } SIDES.forEach(s=>{ const z=s*.98; put(bx(.05,.62,.60,.010),G,XR-.12,1.02,z,undefined,0,0,-.12); fuse([-.2,0,.2].map(k=>at(bx(.045,.58,.045),XR-.155,1.02,z+k,0,0,-.12)),P); add(bx(.06,.07,.64),STEEL,XR-.085,.70,z); [-.22,.22].forEach(k=>rod([XR+.02,1.38,z+k],[XR-.13,1.20,z+k],.020,STEEL)); fuse([-.26,.26].map(k=>at(cy(.032,.032,.10,12),XR-.05,.74,z+k,HP)),STEEL);
    add(bx(.06,.12,.22,.01),P,XR-.015,1.56,s*1.46); add(bx(.012,.07,.08),TAIL,XR-.050,1.56,s*1.50); add(bx(.012,.07,.06),LAMP,XR-.050,1.56,s*1.41); hook(XR-.02,.76,s*.46,-1,P); });
  runningGear({tz:1.335,tw:.46,pitch:.150,wr:.315,tyre:.15,wo:.098,gd:.12,io:.09,drive:'front',pads:true,wx:[2.16,1.44,.72,0,-.72,-1.44,-2.16],id:[-2.80,.60,.235],sp:[2.78,.665,.255],rr:[],ry:.9,rin:.08,sag:.012,wm:W,bolts:10,ribs:5,teeth:12});

  // =====================================================================
  // TURRET: huge welded box over the rear half, slab cheeks, upper flanks leaning in
  // =====================================================================
  const TX=-1.22, T=group(TX,YD,0), YB=.10, YM=.42, RF=1.12, ZL=1.56, ZT=1.36, TA=Math.atan((ZL-ZT)/(RF-YM)); T.userData.part='T';
  put(cy(1.30,1.33,.11,46),P,0,.045,0,T); put(cy(1.26,1.26,.13,46),GAP,0,.05,0,T);
  const mid=[[1.62,.70],[1.02,ZL],[-1.86,ZL],[-2.04,1.38]], lo=[[1.52,.66],[.96,1.50],[-1.82,1.50],[-1.98,1.32]], hi=[[1.12,.62],[.66,ZT],[-1.82,ZT],[-2.00,1.20]];
  frustum(ring(lo),ring(mid),YB,YM,G,T); frustum(ring(mid),ring(hi),YM,RF,G,T);
  SIDES.forEach(s=>{ beam([1.02,YM,s*ZL],[-1.86,YM,s*ZL],.016,.016,P,T); beam([1.62,YM,s*.70],[1.02,YM,s*ZL],.016,.016,P,T); beam([1.62,YM,s*.70],[1.12,RF,s*.62],.014,.014,P,T); beam([1.02,YM,s*ZL],[.66,RF,s*ZT],.014,.014,P,T); beam([.66,RF,s*ZT],[-1.82,RF,s*ZT],.014,.014,P,T); beam([1.12,RF,s*.62],[.66,RF,s*ZT],.014,.014,P,T); });
  const flank=(x,y,s)=>face(x,y,s*(ZL-(ZL-ZT)*(y-YM)/(RF-YM)),outward(s),TA,T);
  SIDES.forEach(s=>{
    // big crew door, locker, louvred bay, rolled net on brackets under the roof edge
    { const g=flank(-.06,.77,s); door(g,.80,.56,G); add(bx(.18,.06,.05,.01),P,0,.16,.045,g); add(bx(.13,.032,.01),GLASS,0,.16,.073,g); grab([-.52,-.2,.0],[-.52,.2,.0],[0,0,.05],STEEL,g); }
    { const g=flank(-1.02,.76,s); locker(g,.80,.44,.20,G,0,0); } { const g=flank(-1.62,.76,s); s<0?louvre(g,.32,.46,9,P):door(g,.32,.46,G); }
    [.42,-.55,-1.76].forEach(x=>put(tor(.046,.014,6,14),STEEL,x,RF+.035,s*1.24,T));
    // cheek: bolted plate, smoke tubes
    { const A=[1.62,YM,s*.70], B=[1.02,YM,s*ZL], C2=[.66,RF,s*ZT], D2=[1.12,RF,s*.62], F=facet([A,B,C2,D2],[0,.5,0]), g=(u,v,h)=>F.pt(u,v,h); solid([g(.08,.10,-.004),g(.92,.10,-.004),g(.92,.90,-.004),g(.08,.90,-.004)],[g(.10,.13,.030),g(.90,.13,.030),g(.90,.87,.030),g(.10,.87,.030)],G,T); fuse([[.16,.2],[.5,.2],[.84,.2],[.16,.8],[.5,.8],[.84,.8]].map(([u,v])=>({g:cy(.015,.015,.020,6),m:new THREE.Matrix4().compose(g(u,v,.034),new THREE.Quaternion().setFromUnitVectors(V(0,1,0),F.N),V(1,1,1))})),STEEL,T); }
    smoke(1.20,.30,s*1.36,s*.80,4,1,P,T);
  });
  // =====================================================================
  // GUN: rounded shield, recoil housing, stepped tube, fume extractor, muzzle brake; travel lock on the glacis
  // =====================================================================
  const GN=group(1.36,.60,0,T), tube=tubeIn(GN); GN.userData.part='GN';
  extrude([[-.30,-.42],[.24,-.40],[.40,-.22],[.42,.18],[.22,.38],[-.40,.46]],1.12,G,0,GN,.03); SIDES.forEach(k=>bolts([[-.12,.26],[.12,.22],[.28,.0],[.14,-.24],[-.12,-.26]].map(([x,y])=>[x,y,k*.568]),'z',STEEL,GN,.015)); add(bx(.14,.46,.52,.06),CANV,.47,0,0,GN); [0,1,2].forEach(i=>add(bx(.012,.474,.534),CANV2,.43+i*.040,0,0,GN));
  tube(.52,1.22,.200,.190,G,24); tube(1.20,1.26,.206,.206,STEEL,24); [.70,.96].forEach(x=>tube(x-.02,x+.02,.206,.206,STEEL,24)); SIDES.forEach(k=>{ tube(.50,1.10,.058,.058,G,16,.215,k*.11); tube(1.10,1.16,.046,.046,STEEL,16,.215,k*.11); }); [.62,.92].forEach(x=>add(bx(.05,.12,.30,.01),P,x,.17,0,GN));
  tube(1.24,2.70,.142,.128,G,24); [1.70,2.18].forEach(x=>tube(x-.018,x+.018,.146,.146,STEEL,24));
  tube(2.66,2.76,.130,.190,G,24); tube(2.76,3.46,.190,.190,G,28); tube(3.46,3.56,.190,.122,G,24); [2.80,3.42].forEach(x=>tube(x-.014,x+.014,.196,.196,STEEL,28)); bolts(Array.from({length:8},(_,i)=>[2.86,Math.cos(i*PI/4)*.19,Math.sin(i*PI/4)*.19]),'x',STEEL,GN,.013);
  tube(3.54,4.92,.120,.104,G,24); [4.10,4.55].forEach(x=>tube(x-.014,x+.014,.120,.120,STEEL,24));
  // double-baffle brake: three flared collars joined top and bottom, open at the sides
  tube(4.84,4.98,.112,.150,STEEL,24); tube(4.96,5.54,.088,.088,GAP,20); [[4.98,.185],[5.24,.205],[5.50,.195]].forEach(([x,r])=>tube(x-.030,x+.040,r,r*.94,STEEL,26)); SIDES.forEach(k=>put(bx(.56,.055,.25,.012),STEEL,5.24,k*.145,0,GN)); [5.11,5.37].forEach(x=>SIDES.forEach(k=>put(bx(.018,.24,.11),STEEL,x,0,k*.125,GN,0,-k*.45))); tube(5.535,5.552,.082,.082,GAP,20).name='muzzle';
  // travel lock folded forward flat on the glacis, clear of the gun
  { const g=group(.22,.03,-.02,GF); SIDES.forEach(s=>{ add(bx(.12,.07,.16,.012),STEEL,0,.02,s*.13,g); beam([0,.045,s*.13],[.62,.055,s*.075],.05,.045,P,g); }); add(bx(.06,.045,.24,.01),P,.34,.05,0,g); put(tor(.135,.024,8,24,PI*1.15),P,.78,.060,0,g,HP,0,PI*.92); add(bx(.05,.06,.10,.01),STEEL,1.0,.03,0,g); }
  // =====================================================================
  // ROOF
  // =====================================================================
  // commander right with the 12.7 mm gun on a pintle, gunner left, sights
  { const C=group(-.10,RF,.70,T); put(cy(.42,.45,.12,34),G,0,.06,0,C); hatch(0,.115,0,.29,G,C,PI); for(let i=0;i<7;i++){ const a=-1.35+i*.45; scope(Math.cos(a)*.39,.10,Math.sin(a)*.39,a,P,C,.12); }
    put(cy(.06,.08,.24,18),STEEL,.40,.20,-.02,C); extrude([[-.10,.30],[.12,.30],[.08,.48],[-.05,.48]],.16,G,.0,group(.40,0,-.02,C),.01); const m=group(.41,.52,-.02,C); m.rotation.z=.03; mg127(m,P,1); }
  hatch(-.20,RF,-.72,.28,G,T,PI); [-.6,0,.6].forEach(a=>scope(-.20+Math.cos(a)*.39,RF,-.72+Math.sin(a)*.39,a,P,T,.13));
  sightHead(T,.52,RF-.03,-.86,.42,.34,.36,G); { const g=group(.62,RF-.02,-.34,T); put(cy(.14,.16,.12,26),P,0,.05,0,g); put(cy(.11,.11,.16,24),G,0,.18,0,g); put(lathe([[.11,0],[.11,.02],[.08,.06],[0,.075]],24),P,0,.26,0,g); add(bx(.012,.08,.10),GLASS,.11,.19,0,g); }
  // roof plates, ventilator dome, loading hatch, filter housing
  put(cy(.36,.38,.04,36),P,-.92,RF+.018,.0,T); put(lathe([[.32,0],[.32,.07],[.29,.11],[.18,.15],[0,.165]],36),GS,-.92,RF+.03,.0,T); bolts(Array.from({length:14},(_,i)=>[-.92+Math.cos(i*PI/7)*.35,RF+.045,Math.sin(i*PI/7)*.35]),'y',STEEL,T,.011);
  panel(-.94,RF-.002,-.86,.66,.60,G,T); panel(-1.62,RF-.002,.78,.38,.80,G,T); grille(-1.62,RF,-.66,.36,.74,7,P,T); fuse([at(bx(.012,.010,2.5),-.52,RF+.002,0),at(bx(.012,.010,2.5),-1.34,RF+.002,0)],P,T);
  add(bx(.48,.05,.66,.01),CANV,-.98,RF+.02,.78,T); cloth(.52,.72,TEAM,-.98,RF+.057,.78,T,.02,.003); [.54,1.02].forEach(z=>add(bx(.58,.008,.022),RUB,-.98,RF+.069,z,T));
  whip(-1.86,RF-.01,-1.10,1.8,T); whip(-1.86,RF-.01,1.10,1.4,T);
  // =====================================================================
  // TURRET REAR: twin loading doors, lockers, tube rack with nets and cans
  // =====================================================================
  { const g=face(-2.02,.66,0,-HP,-.055,T); [-.36,.36].forEach(k=>door(g,.66,.74,G,k,0)); [-1.02,1.02].forEach(k=>locker(g,.42,.66,.18,G,k,-.02)); }
  { const X=-2.36, z=1.24, a=.16; fuse([rodAt(V(X,a,-z),V(X,a,z),.014,8),rodAt(V(X,a+.22,-z),V(X,a+.22,z),.014,8),...SIDES.flatMap(s=>[rodAt(V(-1.98,a,s*z),V(X,a,s*z),.014,8),rodAt(V(-1.98,a+.22,s*z),V(X,a+.22,s*z),.014,8)]),...row(-z,z,8,k=>rodAt(V(X,a,k),V(X,a+.22,k),.012,8)),...[-.85,-.28,.28,.85].map(k=>rodAt(V(-1.94,a-.005,k),V(X,a-.005,k),.014,8))],P,T); add(bx(.32,.012,2.44),P,-2.18,a+.004,0,T);
    roll(-2.18,a+.12,-.55,1.20,.105,CANV,T,false,4); roll(-2.18,a+.12,.52,.62,.10,CANV2,T,false,2); bag(-2.18,a+.01,1.02,.26,.26,.34,CANV,T,0,1); }
  drape(4.4,5.1);
}});
