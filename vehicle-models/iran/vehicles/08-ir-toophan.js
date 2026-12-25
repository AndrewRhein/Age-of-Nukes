// Boragh missile carrier: the Boragh hull with an armoured box of four Toophan (TOW type) missiles raised on a turntable.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ir-toophan', nation:'Iran', name:'Boragh Toophan carrier', role:'Tank destroyer, four Toophan guided missiles in a raised box', build(K){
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
  // bolted deck plate
  function panel(x,y,z,l,w,mat,par){ add(bx(l+.024,.006,w+.024),GAP,x,y+.002,z,par); add(bx(l,.018,w),mat,x,y+.01,z,par);
    const p=[]; [-1,1].forEach(s=>{ row(-l/2+.05,l/2-.05,Math.max(3,Math.round(l/.22)),v=>p.push([x+v,y+.022,z+s*(w/2-.04)])); row(-w/2+.04,w/2-.04,Math.max(3,Math.round(w/.22)),v=>p.push([x+s*(l/2-.04),y+.022,z+v])); }); bolts(p,'y',STEEL,par,.011); }
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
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
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // BMP type hull shared by the Boragh, the Toophan carrier and the BMP-2: sharp nose, long ribbed glacis, sides leaning in above the fenders, six wheels, front drive
  function bmpHull(o){
    const FY=1.03, DECK=1.62, GX=1.5, NX=3.34, RR=-3.20, SL=(DECK-FY)/(NX-GX), GA=Math.atan(SL), glY=x=>DECK-(x-GX)*SL, B=1.46, TZ=1.2, SA=Math.atan((B-TZ)/(DECK-FY)), FW=o.fw||1.53;
    extrude([[RR,.62],[RR+.16,.44],[2.35,.44],[NX-.03,.96],[NX-.03,FY],[RR,FY]],1.96,G,0,undefined,.012);
    frustum([[NX,-B+.05],[NX,B-.05],[2.6,B],[RR,B],[RR,-B],[2.6,-B]],[[GX,-TZ],[GX,TZ],[GX-.02,TZ],[RR+.05,TZ],[RR+.05,-TZ],[GX-.02,-TZ]],FY,DECK,G);
    extrude([[RR-.03,FY-.045],[2.9,FY-.045],[NX+.03,FY-.075],[NX+.03,FY-.05],[2.9,FY+.005],[RR-.03,FY+.005]],FW*2,G,0,undefined,0);
    fuse([at(bx(.014,.012,2.38),GX,DECK+.001,0),at(bx(4.7,.012,.014),-.87,DECK,TZ),at(bx(4.7,.012,.014),-.87,DECK,-TZ),at(bx(.014,.014,2.8),NX-.01,FY+.004,0)],P);
    const onSide=(g,mat,x,y,sd,off=0,par)=>{ const h=B-(y-FY)*Math.tan(SA); return put(g,mat,x,y+Math.sin(SA)*off,sd*(h+Math.cos(SA)*off),par,-sd*SA); }, sideZ=y=>B-(y-FY)*Math.tan(SA);
    // glacis: trim vane with pressed ribs, engine hatch with louvres, transmission plate, lamps, hooks
    const GF=group(GX,DECK,0); GF.rotation.z=-GA;
    add(bx(.92,.018,2.1,.006),G,1.36,.03,0,GF); fuse(row(.96,1.76,8,x=>at(bx(.035,.024,2.02),x,.046,0)),G,GF);
    [-.8,0,.8].forEach(z=>{ put(cy(.018,.018,.18,10),STEEL,1.85,.035,z,GF,HP); add(bx(.08,.02,.1),P,1.8,.05,z,GF); }); SIDES.forEach(sd=>rod([.7,.045,sd*1.09],[1.5,.045,sd*1.09],.012,STEEL,GF));
    add(bx(.72,.02,1.18,.006),G,.5,.012,.56,GF); add(bx(.44,.012,.8),GAP,.5,.026,.62,GF); for(let i=0;i<9;i++) put(bx(.03,.007,.78),P,.3+i*.05,.036,.62,GF,0,0,.35); fuse([at(bx(.03,.03,.86),.27,.034,.62),at(bx(.03,.03,.86),.73,.034,.62),at(bx(.46,.03,.03),.5,.034,.21),at(bx(.46,.03,.03),.5,.034,1.03),at(bx(.46,.026,.02),.5,.034,.62)],P,GF);
    bolts([...row(.02,1.1,8,z=>[.18,.026,z]),...row(.02,1.1,8,z=>[.83,.026,z])],'y',STEEL,GF,.011); fuse([.2,.85].map(z=>at(cy(.018,.018,.14,10),.13,.03,z,HP)),STEEL,GF);
    add(bx(.4,.018,.5,.005),G,.62,.01,-.72,GF); bolts([-.92,-.72,-.52].flatMap(z=>[[.46,.024,z],[.78,.024,z]]),'y',STEEL,GF,.011);
    SIDES.forEach(sd=>{ light(2.06,glY(2.06)+.15,sd*1.2,sd,P,undefined,sd<0); add(bx(.06,.05,.05,.01),P,2.5,glY(2.5)+.02,sd*1.24); add(bx(.01,.03,.04),LAMP,2.535,glY(2.5)+.025,sd*1.24); hook(3.2,.86,sd*.62,1,P); put(bx(.018,.22,.32),RUB,NX,.86,sd*1.3,undefined,0,0,.12); put(bx(.018,.34,.32),RUB,RR-.03,.83,sd*1.3); });
    // driver, left front; radiator louvres and the sooted exhaust at the right
    hatch(1.12,DECK,-.62,.235,G,undefined,PI*.6); [-.55,0,.55].forEach(a=>scope(1.12+Math.cos(a)*.36,DECK,-.62+Math.sin(a)*.36,a,P,undefined,.14));
    grille(1.0,DECK,.62,.56,.86,10,P); add(bx(.42,.05,.2,.012),P,.92,DECK+.02,1.1); add(bx(.36,.012,.14),SOOT,.92,DECK+.05,1.1); for(let i=0;i<5;i++) add(bx(.01,.03,.14),SOOT,.78+i*.07,DECK+.055,1.1);
    [-1.08,1.08].forEach(z=>put(tor(.036,.011,6,14),STEEL,1.38,DECK+.03,z,undefined,0,HP));
    // sides: firing ports with vision blocks, plate joints, tow cable
    SIDES.forEach(sd=>{
      o.ports.forEach(x=>{ onSide(cy(.07,.08,.03,20),P,x,1.33,sd,.01).rotation.x+=sd*HP; onSide(cy(.036,.036,.05,14),STEEL,x,1.33,sd,.03).rotation.x+=sd*HP; onSide(bx(.19,.07,.05,.01),P,x,1.51,sd,.005); onSide(bx(.13,.034,.01),GLASS,x,1.51,sd,.032); });
      onSide(bx(.5,.3,.012,.003),G,1.0,1.3,sd,.004); bolts([[.8,1.18],[1.2,1.18],[.8,1.42],[1.2,1.42]].map(([x,y])=>[x,y,sd*(sideZ(y)+.014)]),'z',STEEL); fuse([.35,-.36,-1.1,-1.9,-2.7].map(x=>at(bx(.012,.6,.008),x,1.32,sd*(sideZ(1.32)+.002),-sd*SA)),P);
      towCable([[-2.7,1.12,sd*1.45],[-2.0,1.1,sd*1.46],[-.6,1.1,sd*1.46],[.5,1.1,sd*1.46],[1.5,1.14,sd*1.44]]); [-2.3,-1.0,.1,1.1].forEach(x=>add(bx(.03,.05,.06),STEEL,x,1.1,sd*1.445)); });
    // rear: two doors that are also fuel cells, lamps, hooks, steps, lockers
    SIDES.forEach(sd=>{ const z=sd*.43; add(bx(.05,.86,.8,.01),G,RR-.012,1.14,z); add(bx(.17,.76,.68,.03),GS,RR-.1,1.14,z); fuse([-.2,0,.2].map(k=>at(bx(.012,.6,.03),RR-.186,1.12,z+k)),P); add(bx(.012,.86,.012),GAP,RR-.036,1.14,sd*.014); [.86,1.4].forEach(y=>put(cy(.024,.024,.13,10),STEEL,RR-.03,y,sd*.85)); rod([RR-.21,1.14,sd*.13],[RR-.21,1.32,sd*.13],.012,STEEL); [1.14,1.32].forEach(y=>rod([RR-.18,y,sd*.13],[RR-.21,y,sd*.13],.01,STEEL)); put(cy(.04,.045,.02,16),STEEL,RR-.19,1.45,z+sd*.16,undefined,0,0,HP);
      add(bx(.05,.09,.16,.01),P,RR+.0,1.46,sd*1.0); add(bx(.012,.055,.055),TAIL,RR-.03,1.46,sd*1.03); add(bx(.012,.055,.055),LAMP,RR-.03,1.46,sd*.96); hook(RR-.03,.66,sd*.62,-1,P); add(bx(.16,.018,.34,.004),STEEL,RR-.09,.68,z);
      add(bx(.16,.3,.34,.014),P,RR-.06,1.2,sd*1.13); fuse([-.1,.1].map(k=>at(bx(.014,.06,.03),RR-.146,1.28,sd*1.13+k)),STEEL); });
    add(bx(.05,.04,.1),GLASS,RR-.19,1.46,-.5);
    runningGear({tz:1.27,tw:.3,pitch:.128,wr:.3,tyre:.1,wo:.064,gd:.08,io:.065,rk:.75,drive:'front',wx:[2.02,1.24,.46,-.38,-1.16,-1.94],id:[-2.78,.58,.24],sp:[2.78,.62,.25],rr:[1.55,.2,-1.3],ry:.8,rin:.05,sag:.032,wm:W,bolts:6,ribs:6,teeth:12});
    return {FY,DECK,GX,NX,RR,GA,glY,B,TZ,SA,onSide,sideZ,GF,FW};
  }
  // Boragh troop compartment: a raised box on the rear two thirds of the hull with a sloped front plate, roof hatches added by the caller
  function boraghTop(H,RY){
    const X0=.30, X1=-.02, XB=H.RR+.04, X2=H.RR+.10, Z0=1.205, Z1=1.10, A=Math.atan2(RY-H.DECK,X0-X1), SB=Math.atan((Z0-Z1)/(RY-H.DECK));
    frustum([[X0,-Z0],[X0,Z0],[XB,Z0],[XB,-Z0]],[[X1,-Z1],[X1,Z1],[X2,Z1],[X2,-Z1]],H.DECK-.01,RY,G);
    fuse([at(bx(.014,.012,Z1*2),X1,RY+.001,0),at(bx(.014,.012,Z1*2),X2,RY+.001,0),...SIDES.map(s=>at(bx(X1-X2,.012,.014),(X1+X2)/2,RY,s*Z1))],P);
    // vision blocks in the sloped front, bolt row at its foot, side vision blocks, rear plate hinge line
    const F=group((X0+X1)/2,(H.DECK+RY)/2,0); F.rotation.z=-A; [-.78,.78].forEach(z=>{ add(bx(.16,.05,.30,.01),P,.0,.02,z,F); add(bx(.07,.012,.22),GLASS,.03,.050,z,F); }); bolts(row(-1.05,1.05,12,z=>[.15,.006,z]),'y',STEEL,F,.011);
    SIDES.forEach(s=>{ const y=(H.DECK+RY)/2, z=(Z0+Z1)/2; bolts(row(-3.05,-.1,15,x=>[x,H.DECK+.035,s*(Z0-.008)]),'z',STEEL,undefined,.011);
      [-.75,-1.55,-2.35].forEach(x=>{ put(bx(.22,.09,.05,.01),P,x,y+.01,s*z,undefined,-s*SB); put(bx(.16,.045,.012),GLASS,x,y+.02,s*(z+.026),undefined,-s*SB); });
      [-.35,-1.95,-3.0].forEach(x=>put(tor(.036,.011,6,14),STEEL,x,RY+.03,s*.98,undefined,0,HP)); });
    return {X1,X2,Z1,RY};
  }
  // pressed-steel side skirts hung under the fender: x stations, panel width, top y, height, distance out. Ribs, bolts, pull handles, rubber lip
  function skirt(xs,w,yt,h,z){
    SIDES.forEach(s=>xs.forEach((x,i)=>{ add(bx(w-.015,h,.022,.006),G,x,yt-h/2,s*z); fuse([at(bx(w*.86,.035,.014),x,yt-h*.34,s*(z+.014)),at(bx(w*.86,.035,.014),x,yt-h*.72,s*(z+.014)),...[-.41,.41].map(k=>at(bx(.03,h*.84,.012),x+k*w,yt-h*.5,s*(z+.013)))],P); bolts(row(-.38,.38,5,k=>[x+k*w,yt-.035,s*(z+.015)]),'z',STEEL,undefined,.011);
      if(i%2) grab([x-.07,yt-h*.52,s*(z+.01)],[x+.07,yt-h*.52,s*(z+.01)],[0,0,s*.03],STEEL); add(bx(w-.02,.07,.012),RUB,x,yt-h-.03,s*(z-.004)); }));
  }
  // side rail of round tube on posts standing on a roof edge
  function rail(x0,x1,y,z,h,n,mat,par){ fuse([rodAt(V(x0,y+h,z),V(x1,y+h,z),.013,8),rodAt(V(x0,y+h*.5,z),V(x1,y+h*.5,z),.010,8),...row(x0,x1,n,x=>rodAt(V(x,y-.02,z),V(x,y+h,z),.012,8))],mat,par); }
  // Toophan (TOW type) launch tube along +x: ribbed glass-fibre tube, end rings, dark mouth. x0..x1, tube radius r. last = piece called muzzle
  function tow(par,x0,x1,y,z,r,mat,name){ put(cy(r,r,+(x1-x0).toFixed(3),22),mat,(x0+x1)/2,y,z,par,0,0,HP); fuse([x0+.02,x0+.30,(x0+x1)/2,x1-.30,x1-.02].map(x=>at(cy(r+.010,r+.010,.035,22),x,y,z,0,0,HP)),P2,par); const m=put(cy(r-.014,r-.014,.012,20),GAP,x1+.003,y,z,par,0,0,HP); if(name) m.name='muzzle'; put(cy(r-.014,r-.014,.012,20),RUB,x0-.003,y,z,par,0,0,HP); }
  // day and night sight head in an armoured box: hooded window pair
  function sightHead(par,x,y,z,l,h,w,mat){ const g=group(x,y,z,par); add(bx(l,h,w,.02),mat,0,h/2,0,g); add(bx(.012,h*.62,w*.80),GAP,l/2+.004,h*.52,0,g); add(bx(.012,h*.46,w*.36),GLASS,l/2+.010,h*.52,-w*.18,g); put(cy(w*.13,w*.13,.014,18),GLASS,l/2+.010,h*.52,w*.20,g,0,0,HP); add(bx(l+.10,.014,w+.02),P,.05,h+.005,0,g); SIDES.forEach(s=>add(bx(.10,h*.8,.012),P,l/2+.05,h*.55,s*w*.5,g)); bolts([-l*.36,l*.2].flatMap(k=>[[k,h+.016,-w*.36],[k,h+.016,w*.36]]),'y',STEEL,g,.011); return g; }
  // =====================================================================
  // HULL, as the Boragh
  // =====================================================================
  const H=bmpHull({fw:1.555,ports:[-1.5,-2.28]}), RY=1.90, D=H.DECK;
  boraghTop(H,RY);
  skirt(Array.from({length:7},(_,i)=>2.56-i*.86),.86,1.0,.32,1.575);
  SIDES.forEach(s=>add(bx(6.05,.045,.012),TEAM,-.2,1.012,s*1.567));
  SIDES.forEach(s=>number('۷۲۱',.24,[.62,1.33,s*(H.sideZ(1.33)+.013)],[s,0,0],[0,Math.cos(H.SA),-s*Math.sin(H.SA)],PALE));
  tools(.86,D+.01,-1.08,0);
  // stowage box in place of the second forward firing port
  SIDES.forEach(s=>{ const p=H.onSide(bx(.72,.2,.12,.012),P,-.62,1.33,s,.06); fuse([-.22,.22].map(k=>at(bx(.03,.06,.014),k,.05,s*.066)),STEEL,p); add(bx(.735,.02,.13),P,0,.09,0,p); });

  // =====================================================================
  // ROOF: commander's cupola, reload hatch, two spare missiles in their tubes
  // =====================================================================
  const TUBE=paint(0x6c6a48,{flatShading:false});
  put(cy(.31,.34,.08,30),G,-.32,RY+.03,.74); hatch(-.32,RY+.06,.74,.22,G,undefined,PI*.5); [-1.2,-.6,0,.6,1.2].forEach(a=>scope(-.32+Math.cos(a)*.30,RY+.06,.74+Math.sin(a)*.30,a,P,undefined,.12));
  hatch(-.34,RY,-.74,.21,G,undefined,PI*1.5); [-.5,.2].forEach(a=>scope(-.34+Math.cos(a)*.31,RY,-.74+Math.sin(a)*.31,a,P,undefined,.12));
  { const x=-2.66; add(bx(.86,.035,1.02,.008),P,x,RY+.014,0); [-.25,.25].forEach(z=>{ add(bx(.80,.03,.47,.010),G,x,RY+.044,z); fuse([-.25,.25].map(k=>at(bx(.035,.016,.40),x+k,RY+.062,z)),P); }); fuse([-.3,.3].flatMap(k=>[-1,1].map(s=>at(cy(.022,.022,.14,10),x+k,RY+.045,s*.50,0,0,HP))),STEEL); [-.10,.10].forEach(z=>grab([x-.07,RY+.058,z],[x+.07,RY+.058,z],[0,.035,0],STEEL)); cloth(.60,.36,TEAM,x,RY+.078,-.25,undefined,0,.003); [-.2,.2].forEach(k=>add(bx(.02,.008,.40),RUB,x+k,RY+.089,-.25)); }
  // spare rounds lie along the right roof edge in cradles, kit in the left rail
  [[.80,.13],[1.00,.36]].slice(0,1).forEach(()=>{ [0,1].forEach(i=>{ const g=group(-2.25,RY+.145,.72+i*.27); tow(g,-.80,.80,0,0,.110,TUBE); }); fuse([-2.85,-2.25,-1.65].flatMap(x=>[at(bx(.05,.06,.56),x,RY+.02,.86),at(bx(.035,.010,.52),x,RY+.262,.86)]),P); });
  rail(-1.05,-3.05,RY,-1.075,.24,6,P); bag(-1.32,RY,-.90,.46,.24,.27,CANV,undefined,.02,2); bag(-1.84,RY,-.90,.46,.26,.27,CANV2,undefined,-.03,2); roll(-2.52,RY+.10,-.90,.82,.09,CANV,undefined,true,3);
  whip(-3.04,RY,-.66,1.6);

  // =====================================================================
  // LAUNCHER: turntable, two stout arms, sight head on its own post, box of four tubes
  // =====================================================================
  const TX=-1.38; put(cy(.62,.65,.05,38),P,TX,RY+.02,0); bolts(Array.from({length:18},(_,i)=>[TX+Math.cos(i*PI/9)*.62,RY+.05,Math.sin(i*PI/9)*.62]),'y',STEEL,undefined,.012);
  const T=group(TX,RY,0); T.userData.part='T';
  put(cy(.54,.58,.14,36),G,0,.11,0,T); put(cy(.565,.565,.022,36),STEEL,0,.055,0,T); add(bx(.70,.16,.62,.02),G,-.02,.25,0,T); add(bx(.30,.12,.50,.012),P,-.42,.24,0,T); add(bx(.26,.012,.40),P2,-.42,.306,0,T);
  const HX=.02, HY=.74;
  SIDES.forEach(s=>{ const z=s*.27; extrude([[-.32,.30],[.24,.30],[.13,.78],[.0,.84],[-.13,.78]],.09,G,z,T,.012); fuse([at(bx(.05,.40,.012),-.10,.54,z+s*.048,0,0,-.22),at(bx(.05,.40,.012),.08,.54,z+s*.048,0,0,.12)],P,T); put(cy(.075,.075,.05,18),STEEL,HX,HY,z+s*.055,T,HP); bolts([[-.22,.36],[.14,.36],[-.04,.36]].map(([x,y])=>[x,y,z+s*.05]),'z',STEEL,T); });
  rod([-.30,.34,0],[-.40,.66,0],.045,P,T,14); rod([-.38,.60,0],[-.47,.86,0],.028,STEEL,T,12); add(bx(.12,.08,.12,.01),P,-.30,.33,0,T);
  cable([[-.42,.30,.16],[-.58,.42,.18],[-.66,.66,.16],[-.72,.90,.12]],.022,RUB,T,20); cable([[-.46,.30,-.14],[-.64,.42,-.16],[-.70,.70,-.14],[-.74,.96,-.10]],.018,RUB,T,20);
  // sight head and its post, front left
  put(cy(.055,.075,.26,16),P,.30,.42,-.66,T); beam([.10,.26,-.30],[.30,.33,-.66],.09,.12,G,T); put(cy(.12,.12,.05,22),STEEL,.30,.56,-.66,T); sightHead(T,.34,.58,-.66,.50,.34,.40,G); cable([[.10,.72,-.66],[-.06,.50,-.60],[-.10,.34,-.40]],.014,RUB,T,14);
  // box
  const GN=group(HX,HY,0,T); GN.userData.part='GN'; const X0=-.80, X1=.86, W0=.94, H0=.80, Y0=.0, YC=Y0+H0/2+.02, PZ=.205, PY=.185;
  add(bx(X1-X0,H0,W0,.045),G,(X0+X1)/2,YC,0,GN); put(cy(.06,.06,.46,14),P,0,0,0,GN,HP); fuse([-.15,.15].map(z=>at(bx(.60,.08,.08),0,.0,z)),P,GN);
  add(bx(.012,H0-.12,W0-.12),GAP,X1+.004,YC,0,GN); fuse([at(bx(.10,H0-.02,.05),X1+.03,YC,-W0/2+.045),at(bx(.10,H0-.02,.05),X1+.03,YC,W0/2-.045),at(bx(.10,.05,W0-.04),X1+.03,YC+H0/2-.045,0),at(bx(.10,.05,W0-.04),X1+.03,YC-H0/2+.045,0),at(bx(.08,H0-.1,.035),X1+.02,YC,0),at(bx(.08,.035,W0-.1),X1+.02,YC,0)],P,GN);
  SIDES.forEach(s=>[-1,1].forEach(k=>{ const y=YC+k*PY,z=s*PZ, g=group(0,0,0,GN); put(cy(.150,.150,.34,24),TUBE,X1+.06,y,z,g,0,0,HP); put(tor(.143,.017,8,24),STEEL,X1+.23,y,z,g,0,HP); const m=put(cy(.134,.134,.012,22),GAP,X1+.226,y,z,g,0,0,HP); if(s<0&&k>0) m.name='muzzle'; put(lathe([[.090,0],[.082,.05],[.060,.10],[.030,.13],[.012,.21],[0,.215]],16),P2,X1+.06,y,z,g,0,0,-HP); }));
  // lid swung up over the mouths, strongbacks, lifting eyes, side plates
  { const g=group(X1+.02,YC+H0/2+.02,0,GN); g.rotation.z=.30; add(bx(.40,.022,W0-.02,.006),G,.20,.0,0,g); fuse([-.3,0,.3].map(z=>at(bx(.34,.016,.035),.20,.018,z)),P,g); fuse([-.32,.32].map(z=>at(cy(.022,.022,.14,10),0,.004,z,HP)),STEEL,g); } SIDES.forEach(s=>rod([X1-.04,YC+H0/2-.12,s*(W0/2+.02)],[X1+.32,YC+H0/2+.12,s*(W0/2-.01)],.011,STEEL,GN));
  const yt=YC+H0/2; fuse([-.40,.40].map(x=>at(bx(.06,.028,W0+.03),x,yt+.006,0)).concat([-.40,.40].flatMap(x=>SIDES.map(s=>at(bx(.06,H0+.02,.022),x,YC,s*(W0/2+.004))))),P,GN); panel(0,yt-.002,0,.54,.62,G,GN); add(bx(.40,.014,.42),TEAM,0,yt+.022,0,GN); [-.62,.64].forEach(x=>SIDES.forEach(s=>put(tor(.038,.012,6,14),STEEL,x,yt+.03,s*.36,GN,0,HP)));
  SIDES.forEach(s=>{ const z=s*(W0/2+.008); add(bx(.70,.56,.020,.005),G,0,YC,z,GN); bolts([-.31,.31].flatMap(k=>[-.24,0,.24].map(y=>[k,YC+y,z+s*.014])),'z',STEEL,GN,.013); grab([-.62,YC-.12,z],[-.62,YC+.12,z],[0,0,s*.04],STEEL,GN); grab([.62,YC-.12,z],[.62,YC+.12,z],[0,0,s*.04],STEEL,GN); });
  { const C=[],B=[]; SIDES.forEach(s=>[-1,1].forEach(k=>{ C.push(at(cy(.150,.150,.05,22),X0-.01,YC+k*PY,s*PZ,0,0,HP)); B.push(at(tor(.105,.009,5,20),X0-.036,YC+k*PY,s*PZ,0,HP),at(cy(.026,.026,.03,8),X0-.04,YC+k*PY,s*PZ,0,0,HP)); })); fuse(C,P2,GN); fuse(B,STEEL,GN); }
  drape(5.2,1.7);
}});
