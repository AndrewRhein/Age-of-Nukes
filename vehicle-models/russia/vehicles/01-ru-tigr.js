// GAZ Tigr-M: 4x4 armoured scout car with a 12.7 mm Kord on the roof ring.
// Axes: +X front, +Y up, +Z right. Units = metres.
registerVehicle({ id:'ru-tigr', nation:'Russia', name:'GAZ Tigr-M', role:'Armoured scout car (4×4)', build(K){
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
  function tools(x,y,z,ry){ // shovel, axe and crowbar in clips
    const g=group(x,y,z); g.rotation.y=ry; rod([-.45,.03,0],[.3,.03,0],.017,WOOD,g); add(bx(.26,.012,.2),STEEL,.42,.025,0,g); rod([-.4,.03,.1],[.35,.03,.1],.015,WOOD,g); add(bx(.05,.03,.16),STEEL,.34,.035,.12,g); rod([-.5,.025,-.1],[.45,.025,-.1],.013,STEEL,g);
    [-.3,.15].forEach(k=>add(bx(.03,.035,.3),STEEL,k,.02,0,g)); }
  function towCable(pts,mat=ROPE){ cable(pts,.017,mat,undefined,50); [pts[0],pts[pts.length-1]].forEach(p=>put(tor(.05,.015,6,14),STEEL,p[0],p[1],p[2],undefined,HP)); }
  // plain protective green, fittings a shade apart
  const G = paint(0x4b5336), P1 = paint(0x454d32), P2 = paint(0x40472f), W = paint(0x424a31);
  // ---------- wheeled running gear (reusable): lugged tyre, split rim, hub reducer, tyre-pressure hose ----------
  // makeWheel({r,w,rim,lugs,skew,studs,wm}) builds shared geometry once; placeWheel(W,x,z,sd) puts one on the ground, outboard side = sd
  function makeWheel(c){
    const {r,w,rim}=c, h=w/2, n=c.lugs||24, sk=c.skew===undefined?.42:c.skew, d=.026, q=r-d, face=c.face===undefined?.1:c.face, p=PI*2/n, wd=PI*2*r/n;   // lathe axis +y = outboard
    const casing=lathe([[rim-.012,-h*.74],[rim+.012,-h*.8],[rim+.05,-h*.93],[(rim+r)/2,-h],[q-.05,-h*.95],[q-.012,-h*.84],[q,-h*.7],[q,h*.7],[q-.012,h*.84],[q-.05,h*.95],[(rim+r)/2,h],[rim+.05,h*.93],[rim+.012,h*.8],[rim-.012,h*.74]],40);
    const M4=(a,x,y,z,rx,rz)=>new THREE.Matrix4().makeRotationY(a).multiply(at(null,x,y,z,rx,0,rz).m), L=[];
    for(let i=0;i<n;i++) [-1,1].forEach(s=>{ const a=(i+(s>0?.5:0))*p;
      L.push({g:bx(d+.012,+(h*.86).toFixed(3),+(wd*.46).toFixed(3)),m:M4(a,r-d/2-.007,s*h*.44,0,s*sk,0)});                                                   // tread bar
      L.push({g:bx(.022,.075,+(wd*.44).toFixed(3)),m:M4(a+s*0+(-sk*h*.42/r),q-.034,s*h*.905,0,0,s*.62)}); });                                                                // shoulder block
    const tread=fuse(L);
    // raised moulding rings and lettering bars on the sidewall
    const mr=(rim+r)/2, side=fuse([at(tor(rim+.055,.005,5,40),0,h*.945,0,HP),at(tor(q-.055,.005,5,40),0,h*.955,0,HP),...Array.from({length:22},(_,i)=>{ const a=(i<11?i:i+7)*.17; return {g:bx(.03,.006,.018),m:M4(a,mr,h+.0,0,0,0)}; })]);
    const f=h*.74, rimG=lathe([[rim-.05,f-.09],[rim-.035,f-.03],[rim-.012,f-.012],[rim+.012,f+.012],[rim+.014,f+.03],[rim-.004,f+.032],[rim-.02,f+.012],[rim-.045,f-.004],[rim-.055,face-.03],[rim-.07,face-.045],[.17,face-.055],[.165,face-.03]],36);
    const backG=lathe([[.14,-.03],[rim-.05,-.05],[rim-.03,-f+.03],[rim+.012,-f-.02],[rim+.012,-f],[rim-.02,-f+.01]].reverse(),32);
    const boltG=fuse(Array.from({length:c.studs||12},(_,i)=>{ const a=i/(c.studs||12)*PI*2; return at(cy(.013,.013,.03,6),Math.cos(a)*(rim-.062),face-.028,Math.sin(a)*(rim-.062)); }));
    const slotG=fuse(Array.from({length:6},(_,i)=>{ const a=(i+.5)/6*PI*2; return at(cy(.03,.03,.008,16),Math.cos(a)*(rim*.72+.01),face-.047,Math.sin(a)*(rim*.72+.01)); }));
    // planetary hub reducer: stepped drum, bolted cover, filler plug
    const hubG=lathe([[.17,face-.07],[.168,face+.01],[.152,face+.03],[.145,face+.075],[.128,face+.09],[.085,face+.096],[.078,face+.116],[.03,face+.12],[0,face+.12]],28);
    const hubB=fuse(Array.from({length:12},(_,i)=>{ const a=i/12*PI*2; return at(cy(.009,.009,.02,6),Math.cos(a)*.112,face+.096,Math.sin(a)*.112); }).concat(Array.from({length:8},(_,i)=>{ const a=i/8*PI*2; return at(cy(.011,.011,.03,6),Math.cos(a)*.158,face+.03,Math.sin(a)*.158); })));
    // inflation hose from the hub to the valve on the rim, under a guard strap
    const v=(x,y)=>V(x,face+y,0), hose=new THREE.TubeGeometry(new THREE.CatmullRomCurve3([v(.02,.125),v(.09,.13),v(.17,.07),v(rim-.05,.0)]),14,.009,6), valve=fuse([at(cy(.022,.022,.03,12),.015,face+.13,0),at(cy(.018,.018,.05,10),rim-.045,face+.0,0),at(bx(.1,.006,.05),.19,face+.052,0,0,0,-.62)]);
    return {r,casing,tread,side,rimG,backG,boltG,slotG,hubG,hubB,hose,valve,wm:c.wm};
  }
  function placeWheel(W,x,z,sd,par,turn=0,spin=0){ const g=group(x,W.r,z,par); g.rotation.y=turn; const o=group(0,0,0,g); o.rotation.order='ZXY'; o.rotation.x=sd*HP; o.rotation.z=spin; const p=(a,m)=>add(a,m,0,0,0,o);
    p(W.casing,RUB); p(W.tread,TREAD); p(W.side,RUB); p(W.rimG,W.wm); p(W.backG,W.wm); p(W.boltG,STEEL); p(W.slotG,GAP); p(W.hubG,W.wm); p(W.hubB,STEEL); p(W.hose,RUB); p(W.valve,STEEL); return g; }
  const TREAD=M(0x2b2824,{roughness:.96});

  // 12.7 mm machine gun: receiver, ribbed barrel, muzzle brake, feed, ammunition box. origin at the trunnion, muzzle +x
  function kord(par,mat,ammoSide=1){
    add(bx(.52,.105,.085,.012),STEEL,.02,0,0,par); add(bx(.3,.03,.09),STEEL,-.02,.062,0,par); put(cy(.03,.03,.2,12),STEEL,.36,.005,0,par,0,0,HP);
    put(cy(.0165,.019,.92,12),STEEL,.9,.005,0,par,0,0,-HP); put(cy(.028,.028,.1,12),STEEL,1.38,.005,0,par,0,0,HP); fuse([0,1].map(i=>at(bx(.014,.04,.06),1.355+i*.04,.005,0)),DARK,par);
    put(cy(.011,.011,.5,8),STEEL,.62,-.035,0,par,0,0,HP); add(bx(.012,.05,.012),STEEL,1.26,.04,0,par);
    add(bx(.3,.2,.14,.012),mat,-.02,-.05,ammoSide*.17,par); add(bx(.31,.014,.15),mat,-.02,.055,ammoSide*.17,par); add(bx(.09,.03,.1),STEEL,.06,.03,ammoSide*.08,par);
    fuse([at(cy(.013,.013,.14,8),-.28,.03,0,HP), at(bx(.06,.05,.03),-.26,0,0)],STEEL,par);
  }
  const CHR = M(0x63665f,{roughness:.4,metalness:.35});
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

  // =====================================================================
  // BODY: welded armour shell on a ladder frame, 3.3 m wheelbase
  // =====================================================================
  const AX=[1.80,-1.50], WR=.55, WZ=.94, YB=.66, YW=1.44, YR=2.16, HW=1.09, RW=.93, XT=-2.42;
  // squarish wheel arch, front to rear seen from the side
  const arch=(cx,r,y0=YB)=>{ const q=[]; const t0=Math.asin(Math.max(-1,(y0-WR)/r)); for(let i=0;i<=12;i++){ const a=t0+(PI-2*t0)*i/12, c=Math.cos(a), s=Math.sin(a), e=.72; q.push([cx+Math.sign(c)*Math.pow(Math.abs(c),e)*r, WR+Math.sign(s)*Math.pow(Math.abs(s),e)*r]); } q[0][1]=y0; q[12][1]=y0; return q; };
  // lower sides, open at the wheels
  extrude([[2.56,.92],[2.60,1.10],[2.52,1.30],[.98,YW],[XT,YW],[XT,.78],[XT+.12,YB],...arch(AX[1],.66).reverse(),...arch(AX[0],.66).reverse(),[2.46,.78]],HW*2,G,0,undefined,.02);
  add(bx(4.9,.62,1.18),DARK,.02,.97,0);                                                    // engine bay and wheel wells
  // cabin above the waist
  const SA=Math.atan((HW-RW)/(YR-YW)), WX0=1.02, WX1=.64, WA=Math.atan2(YR-YW,WX0-WX1), sZ=y=>HW-(HW-RW)*(y-YW)/(YR-YW);
  frustum(ring([[XT,HW],[WX0,HW]]),ring([[XT+.10,RW],[WX1,RW]]),YW,YR,G);
  frustum(ring([[XT+.10,RW],[WX1,RW]]),ring([[XT+.15,RW-.06],[WX1-.06,RW-.06]]),YR,YR+.03,G);
  const YT=YR+.03;
  const side=(x,y,sd)=>{ const g=group(x,y,sd*sZ(y)); g.rotation.x=-sd*SA; return g; };                 // frame on the sloped upper side
  const low=(x,y,sd)=>group(x,y,sd*HW);                                                               // frame on the upright lower side
  // weld beads and roof edge
  SIDES.forEach(sd=>{ beam([XT+.1,YR,sd*RW],[WX1,YR,sd*RW],.016,.016,P1); beam([XT,YW,sd*HW],[WX0,YW,sd*HW],.018,.02,P1); beam([WX0,YW,sd*HW],[WX1,YR,sd*RW],.02,.02,P1); beam([XT,YW,sd*HW],[XT+.1,YR,sd*RW],.018,.018,P1); });

  // ---------- bonnet: raised armoured cover between flat wings ----------
  const BS=(x,y0,y1,w0,w1)=>[x,[[y0-.12,-w0],[y0,-w0],[y1-.02,-w1],[y1,-w1*.55],[y1,w1*.55],[y1-.02,w1],[y0,w0],[y0-.12,w0]]];
  skin([BS(.98,1.45,1.60,.84,.74),BS(1.9,1.38,1.535,.80,.70),BS(2.44,1.33,1.45,.76,.66),BS(2.60,1.27,1.34,.73,.63)],G);
  const BA=Math.atan2(1.60-1.49,1.36), BN=face(1.62,1.557,.075);
  { // centre rib, louvred outlets, hinge, catches, lifting eyes
    add(bx(1.28,.02,.05,.004),P1,-.0,.006,0,BN); 
    SIDES.forEach(s=>{ add(bx(.5,.012,.36),GAP,.05,.0,s*.31,BN); add(bx(.54,.022,.02),P1,.05,.008,s*.13,BN); add(bx(.54,.022,.02),P1,.05,.008,s*.49,BN); [-.27,.27].forEach(k=>add(bx(.02,.022,.38),P1,.05+k,.008,s*.31,BN)); for(let i=0;i<8;i++) put(bx(.045,.006,.34),P1,-.17+i*.062,.012,s*.31,BN,0,0,.42);
      fuse([-.5,.5].map(k=>at(cy(.016,.016,.14,8),-.6,.012,s*.3+k*.12,HP)),STEEL,BN); put(tor(.026,.008,6,12),STEEL,.62,-.0,s*.5,BN,HP*.2);
      bolts(row(-.55,.55,8,x=>[x,-.005,s*.64]),'y',STEEL,BN,.009);
      // side catches on the wing
      [1.35,2.2].forEach(x=>{ add(bx(.05,.1,.02,.004),STEEL,x,1.44,s*.80); add(bx(.03,.03,.03),STEEL,x,1.40,s*.815); }); }); }
  // wings: weld line, reflector, small tie-down loops
  SIDES.forEach(sd=>{ beam([2.52,1.305,sd*1.0],[1.02,1.443,sd*1.0],.012,.02,P1); [1.2,2.3].forEach(x=>put(tor(.026,.008,6,12),STEEL,x,1.463-(x-1.02)*.092,sd*.95,undefined,0,HP)); });

  // ---------- nose: slatted radiator guard, lamps in wire cages, winch bumper ----------
  add(bx(.03,.44,1.12,.006),P1,2.595,1.085,0); add(bx(.014,.36,1.02),GAP,2.612,1.085,0);
  fuse(Array.from({length:7},(_,i)=>at(bx(.03,.022,1.03),2.628,.935+i*.05,0,0,0,-.5)),P1); fuse([-.34,0,.34].map(z=>at(bx(.034,.37,.026),2.625,1.085,z)),P1);
  bolts(row(-.5,.5,8,z=>[2.614,1.29,z]).concat(row(-.5,.5,8,z=>[2.614,.88,z])),'x',STEEL,undefined,.01);
  SIDES.forEach(sd=>{ const z=sd*.80; add(bx(.07,.27,.36,.012),P1,2.585,1.10,z); put(cy(.098,.098,.05,24),DARK,2.62,1.115,z-sd*.05,undefined,0,0,HP); put(lathe([[0,.012],[.05,.008],[.085,-.006],[.088,-.02]],24),LAMP,2.645,1.115,z-sd*.05,undefined,0,0,-HP); put(tor(.092,.008,6,26),STEEL,2.648,1.115,z-sd*.05,undefined,0,HP);
    add(bx(.03,.1,.06,.006),M(0x5a3d20,{roughness:.4}),2.628,1.115,z+sd*.115); add(bx(.02,.05,.06),LAMP,2.628,1.02,z+sd*.115);
    const c=[]; [-.12,-.05,.02,.09,.16].forEach(k=>c.push(at(bx(.008,.27,.008),2.70,1.10,z+sd*k))); [.97,1.10,1.235].forEach(y=>{ c.push(at(bx(.008,.008,.30),2.70,y,z+sd*.02)); [-.12,.16].forEach(k=>c.push(at(bx(.11,.008,.008),2.648,y,z+sd*k))); }); fuse(c,STEEL); });
  // bumper beam with recessed winch
  { const y=.77; SIDES.forEach(sd=>{ extrude([[2.50,y-.13],[2.80,y-.13],[2.86,y-.07],[2.86,y+.09],[2.80,y+.12],[2.50,y+.12]],.70,P1,sd*.72,undefined,.012);
      extrude([[2.30,y-.10],[2.74,y-.10],[2.74,y+.10],[2.30,y+.10]],.10,P1,sd*1.08,undefined,.01);
      // shackle eyes, fog lamp, step grating
      [-.022,.022].forEach(k=>add(bx(.09,.10,.018,.004),STEEL,2.885,y-.02,sd*.50+k)); put(tor(.042,.013,8,16,PI*1.35),STEEL,2.915,y-.055,sd*.50,undefined,0,0,PI*.85); put(cy(.012,.012,.09,8),STEEL,2.905,y-.01,sd*.50,undefined,HP);
      put(cy(.058,.058,.03,20),DARK,2.866,y+.01,sd*.80,undefined,0,0,HP); put(cy(.049,.049,.012,20),LAMP,2.882,y+.01,sd*.80,undefined,0,0,HP); bolts([[2.866,y+.06,sd*.98],[2.866,y-.05,sd*.98],[2.866,y+.06,sd*.62],[2.866,y-.05,sd*.62]],'x',STEEL,undefined,.012);
      fuse(row(2.56,2.78,5,x=>at(bx(.012,.012,.5),x,y+.126,sd*.74)),STEEL); });
    add(bx(.28,.05,.78,.008),P1,2.66,y-.105,0); add(bx(.05,.26,.78),DARK,2.50,y,0);
    put(cy(.075,.075,.42,20),ROPE,2.66,y+.02,0,undefined,HP); fuse(row(-.19,.19,13,z=>at(tor(.077,.0085,5,20),2.66,y+.02,z)),ROPE); SIDES.forEach(s=>{ put(cy(.105,.105,.02,20),STEEL,2.66,y+.02,s*.215,undefined,HP); put(cy(.088,.088,.11,18),DARK,2.66,y+.02,s*.285,undefined,HP); }); fuse([.12,.02].map(k=>at(cy(.014,.014,.76,8),2.70,y+k-.0,0,HP)).slice(0,1),STEEL);
    // roller fairlead, rope end and hook
    add(bx(.022,.17,.36,.004),P1,2.845,y+.0,0); add(bx(.008,.07,.2),GAP,2.858,y,0); [-.115,.115].forEach(z=>put(cy(.02,.02,.11,12),STEEL,2.868,y,z)); [-.048,.048].forEach(k=>put(cy(.018,.018,.2,12),STEEL,2.868,y+k,0,undefined,HP));
    rod([2.72,y+.05,.05],[2.90,y+.0,.04],.009,ROPE,undefined,6); put(tor(.034,.012,8,14,PI*1.55),STEEL,2.91,y-.03,.04,undefined,0,0,-.6);
    // brush bar over the grille
    SIDES.forEach(s=>{ rod([2.76,y+.1,s*.40],[2.74,1.30,s*.40],.021,STEEL,undefined,12); rod([2.74,1.25,s*.40],[2.60,1.25,s*.40],.012,STEEL,undefined,8); }); rod([2.745,1.24,-.62],[2.745,1.24,.62],.019,STEEL,undefined,12); rod([2.755,1.02,-.40],[2.755,1.02,.40],.016,STEEL,undefined,12); }
  // skid plate
  put(bx(.62,.025,1.05,.004),P1,2.36,.62,0,undefined,0,0,.36); fuse([-.36,0,.36].map(z=>at(bx(.58,.03,.03),2.355,.603,z,0,0,.36)),P1);

  // ---------- windscreen: two flat armoured panes in bolted frames ----------
  const WL=Math.hypot(YR-YW,WX0-WX1), WS=face((WX0+WX1)/2,(YW+YR)/2,WA);
  SIDES.forEach(sd=>{ const z=sd*.445, l=.49, w=.76, x0=-.035; add(bx(l+.10,.03,w+.10,.008),P1,x0,.012,z,WS); add(bx(l,.012,w),GAP,x0,.026,z,WS); add(bx(l-.045,.014,w-.045),GLASS,x0,.031,z,WS);
    bolts(row(-.38,.38,8,k=>[x0-l/2-.026,.032,z+k]).concat(row(-.38,.38,8,k=>[x0+l/2+.026,.032,z+k])).concat([-.12,.12].flatMap(k=>[[x0+k,.032,z-w/2-.026],[x0+k,.032,z+w/2+.026]])),'y',STEEL,WS,.010);
    const wz=z-sd*.18; rod([x0+l/2+.0,.05,wz],[x0-.10,.052,wz+sd*.20],.006,DARK,WS,6); rod([x0-.20,.05,wz+sd*.13],[x0+.02,.05,wz+sd*.28],.006,RUB,WS,6); put(cy(.018,.022,.05,10),DARK,x0+l/2+.01,.035,wz,WS); });
  add(bx(WL-.06,.022,.05,.004),P1,0,.018,0,WS); put(bx(.10,.018,1.78,.004),P1,WX1+.055,YR+.0,0,undefined,0,0,-.12);
  // scuttle air intakes and washer jets
  SIDES.forEach(s=>{ add(bx(.07,.016,.42),GAP,1.045,1.602,s*.42); });

  // =====================================================================
  // SIDES: one door each side, two gun-port windows, flares, steps
  // =====================================================================
  function pane(S,o,w,h,port){ // framed armoured window. S = side frame, o = outward sign
    add(bx(w+.10,h+.10,.03,.006),P1,0,0,o*.012,S); add(bx(w,h,.012),GAP,0,0,o*.026,S); add(bx(w-.04,h-.04,.014),GLASS,0,0,o*.030,S);
    bolts(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[k,h/2+.026,o*.030]).concat(row(-w/2,w/2,Math.max(3,Math.round(w/.11)),k=>[k,-h/2-.026,o*.030])).concat([[-w/2-.026,0,o*.030],[w/2+.026,0,o*.030]]),'z',STEEL,S,.009);
    if(port){ put(cy(.062,.070,.03,20),P1,0,-h/2-.135,o*.014,S,o*HP); put(cy(.036,.036,.045,14),STEEL,0,-h/2-.135,o*.028,S,o*HP); add(bx(.018,.07,.012),STEEL,.0,-h/2-.135,o*.054,S); }
  }
  SIDES.forEach(sd=>{ const o=sd, HA=.40*0;
    // door: lower panel and sloping upper half with its window
    const dx=.36, dw=.90, yU=(YW+YR)/2, uH=(YR-YW)/Math.cos(SA);
    { const D=low(dx,1.075,sd); add(bx(dw+.02,.70,.008),GAP,0,0,o*.003,D); add(bx(dw-.012,.672,.026,.006),G,0,0,o*.014,D); fuse([at(bx(.74,.02,.012),0,.18,o*.029),at(bx(.74,.02,.012),0,-.22,o*.029),at(bx(.02,.38,.012),-.36,-.02,o*.029),at(bx(.02,.38,.012),.36,-.02,o*.029)],P1,D);
      add(bx(.19,.075,.016,.004),DARK,-.31,.265,o*.032,D); grab([-.375,.265,o*.032],[-.245,.265,o*.032],[0,0,o*.032],STEEL,D); put(cy(.013,.013,.02,8),STEEL,-.18,.265,o*.034,D,HP);
      fuse([-.2,.22].map(y=>at(cy(.022,.022,.13,10),dw/2+.012,y,o*.03)),STEEL,D); fuse([-.2,.22].map(y=>at(bx(.15,.05,.012),dw/2-.06,y,o*.031)),P1,D); }
    { const U=side(dx-.0,yU,sd); // the door top is cut back along the windscreen pillar
      const p=[[-dw/2,-uH/2+.012],[dw/2-.03,-uH/2+.012],[dw/2-.29,uH/2-.05],[-dw/2,uH/2-.05]], q=[[-dw/2-.012,-uH/2],[dw/2-.018,-uH/2],[dw/2-.278,uH/2-.036],[-dw/2-.012,uH/2-.036]]; extrude(q,.008,GAP,o*.003,U,0); extrude(p,.026,G,o*.014,U,.004);
      const W1=[[-.35,-.20],[.30,-.20],[.12,.21],[-.35,.21]], big=W1.map(([x,y])=>[x*1.0+(x>0?.05:-.05),y+(y>0?.045:-.045)]); extrude(big,.03,P1,o*.032,U,.004); extrude(W1,.012,GAP,o*.046,U,0); extrude(W1.map(([x,y])=>[x+(x>0?-.028:.025),y+(y>0?-.022:.022)]),.012,GLASS,o*.051,U,0);
      bolts([[-.37,-.1],[-.37,.1],[-.25,.232],[-.08,.232],[.08,.232],[-.25,-.222],[-.05,-.222],[.15,-.222],[.29,-.1],[.21,.08]].map(([x,y])=>[x,y,o*.049]),'z',STEEL,U,.009);
      put(cy(.022,.022,.13,10),STEEL,-.02,uH/2-.02,o*.02,U,0,0,HP); rod([-.36,uH/2-.01,o*.018],[.18,uH/2-.01,o*.018],.011,P1,U,6); }
    // body side windows, each with a firing port
    [-.62,-1.34].forEach(x=>pane(side(x,1.86,sd),o,.44,.30,true));
    { const S=side(-2.02,1.86,sd); add(bx(.34,.34,.022,.006),P1,0,0,o*.012,S); bolts([-.14,.14].flatMap(a=>[-.14,0,.14].map(b=>[a,b,o*.026])),'z',STEEL,S,.009); for(let i=0;i<5;i++) add(bx(.22,.012,.01),GAP,0,-.08+i*.04,o*.024,S); }
    // joints, drip rail, bolt row, grab rails
    [-.20,-.98,-1.72].forEach(x=>add(bx(.012,uH-.05,.008),P2,0,0,o*.003,side(x,yU,sd))); { const S=side(-.9,YR-.045,sd); bolts(row(-1.42,.7,20,x=>[x,0,o*.0]),'z',STEEL,S,.009); }
    grab([-.17,1.18,sd*(HW+.0)],[-.17,1.66,sd*sZ(1.66)],[0,.0,sd*.05],STEEL);
    // lower side: stowage lockers between the axles, filler, step tube and brackets
    { const L=low(-.44,1.10,sd); add(bx(.54,.46,.010),GAP,0,.02,o*.003,L); add(bx(.52,.44,.028,.006),P1,0,.02,o*.014,L); fuse([-.17,.17].map(k=>at(bx(.03,.07,.014),k,.21,o*.03)),STEEL,L); fuse([-.17,.17].map(k=>at(cy(.012,.012,.09,8),k,-.205,o*.028,0,0,HP)),STEEL,L); fuse([at(bx(.42,.014,.010),0,.08,o*.029),at(bx(.42,.014,.010),0,-.06,o*.029)],P1,L); }
    rod([.98,.50,sd*1.08],[-.72,.50,sd*1.08],.032,DARK,undefined,12); rod([.98,.50,sd*.98],[-.72,.50,sd*.98],.022,DARK,undefined,10); [.86,.3,-.2,-.62].forEach(x=>{ beam([x,.50,sd*1.08],[x,.68,sd*.88],.04,.05,STEEL); }); fuse(row(.72,-.02,6,x=>at(bx(.03,.02,.13),x,.515,sd*1.03)),STEEL);
    // wheel flares: folded lips over each arch
    AX.forEach(cx=>{ const a=arch(cx,.665), b=arch(cx,.76); const p=[...b,...a.slice().reverse()]; extrude(p,.10,P1,sd*(HW+.035),undefined,.012); extrude([...arch(cx,.70),...arch(cx,.665).reverse()],.14,RUB,sd*(HW+.03),undefined,.004); bolts(arch(cx,.735).filter((_,i)=>i%2).map(([x,y])=>[x,y,sd*(HW+.088)]),'z',STEEL,undefined,.010);
      put(bx(.02,.36,.32,.004),RUB,cx-.70,.56,sd*.96,undefined,0,0,-.05); });
    // slim side stripe: broken at the door shuts
    [[.80,-.08],[-.12,-2.38]].forEach(([a,b])=>add(bx(a-b,.042,.010),TEAM,(a+b)/2,1.40,sd*(HW+(a>.5?.034:.004))));
    // mirrors on tube arms, folded close
    { const x=.90; put(cy(.028,.028,.06,12),STEEL,x+.05,1.52,sd*1.075,undefined,HP); rod([x+.05,1.50,sd*1.07],[x+.16,1.56,sd*1.17],.012,STEEL,undefined,8); rod([x-.08,1.86,sd*1.00],[x+.14,1.87,sd*1.17],.012,STEEL,undefined,8); rod([x+.16,1.56,sd*1.17],[x+.14,1.92,sd*1.17],.011,STEEL,undefined,8); put(bx(.05,.27,.15,.012),DARK,x+.13,1.76,sd*1.17,undefined,0,sd*.2); put(bx(.008,.22,.115),GLASS,x+.102,1.76,sd*1.17,undefined,0,sd*.2); }
  });
  // snorkel up the right windscreen pillar with a cyclone head
  { const p=[[1.40,1.42,1.03],[1.28,1.50,1.075],[1.15,1.585,1.10],[1.06,1.72,1.085],[.84,2.10,1.04],[.80,2.20,1.035]]; add(bx(.24,.12,.12,.02),DARK,1.38,1.41,1.03); cable(p,.044,DARK,undefined,26); put(cy(.055,.055,.04,16),DARK,.80,2.21,1.035); put(cy(.088,.088,.13,20),DARK,.795,2.29,1.035); put(lathe([[.095,0],[.09,.03],[.05,.05],[0,.055]],20),DARK,.795,2.355,1.035); fuse(Array.from({length:12},(_,i)=>at(bx(.006,.10,.012),.795+Math.cos(i*PI/6)*.089,2.29,1.035+Math.sin(i*PI/6)*.089,0,-i*PI/6)),STEEL); [[1.0,1.82,1.07],[.87,2.04,1.04]].forEach(([x,y,z])=>add(bx(.05,.05,.12),STEEL,x,y,z-.05)); }

  // =====================================================================
  // TAIL: twin doors, spare wheel on its swing carrier, ladder, lamps
  // =====================================================================
  const RA=Math.atan(.10/(YR-YW));
  SIDES.forEach(sd=>{ const z=sd*.41; add(bx(.012,.60,.80),GAP,XT-.003,1.14,z); add(bx(.03,.58,.78,.006),G,XT-.014,1.14,z); const U=group(XT+.05,(YW+YR)/2,z); U.rotation.z=-RA; add(bx(.012,.66,.78),GAP,-.003,-.01,0,U); add(bx(.03,.64,.76,.006),G,-.014,-.01,0,U);
    add(bx(.03,.36,.46,.006),P1,-.036,.04,0,U); add(bx(.012,.28,.38),GAP,-.050,.04,0,U); add(bx(.012,.25,.35),GLASS,-.055,.04,0,U); bolts(row(-.2,.2,5,k=>[-.052,.20,k]).concat(row(-.2,.2,5,k=>[-.052,-.12,k])),'x',STEEL,U,.009);
    fuse([.98,1.32].map(y=>at(cy(.022,.022,.14,10),XT-.03,y,sd*.815)).concat([1.62,2.0].map(y=>at(cy(.022,.022,.14,10),XT+.02+(y-1.6)*.13,y,sd*.815))),STEEL);
    // lamp cluster, reflector, hook, mud flap
    add(bx(.06,.24,.13,.01),P1,XT-.02,1.02,sd*.99); [[.07,TAIL],[0,M(0x5a3d20,{roughness:.4})],[-.07,LAMP]].forEach(([y,m])=>put(cy(.03,.03,.02,16),m,XT-.055,1.02+y,sd*.99,undefined,0,0,HP)); fuse([-.052,.052].map(k=>at(bx(.008,.25,.008),XT-.085,1.02,sd*.99+k)).concat([-.11,0,.11].map(y=>at(bx(.05,.008,.11),XT-.065,1.02+y,sd*.99))),STEEL);
    add(bx(.20,.15,.62,.012),P1,XT-.03,.70,sd*.72); hook(XT-.16,.69,sd*.62,-1,P1); fuse(row(-.24,.24,6,k=>at(bx(.17,.01,.02),XT-.03,.78,sd*.72+k)),STEEL); });
  grab([XT-.03,1.28,-.08],[XT-.03,1.46,-.08],[-.045,0,0],STEEL); add(bx(.03,.05,.2),STEEL,XT-.03,1.2,-.09);
  put(cy(.05,.06,.12,16),STEEL,XT-.12,.70,0,undefined,0,0,HP); put(tor(.05,.018,8,16),STEEL,XT-.185,.70,0,undefined,HP); add(bx(.18,.13,.8,.01),P1,XT-.01,.69,0);
  // wheels
  const WH=makeWheel({r:WR,w:.335,rim:.262,lugs:20,studs:12,wm:W});
  { const g=placeWheel(WH,XT-.205,.44,1); g.position.set(XT-.205,1.32,.44); g.rotation.set(0,-HP,0); 
    put(cy(.12,.12,.10,18),STEEL,XT-.05,1.32,.44,undefined,0,0,HP); rod([XT-.05,.86,.80],[XT-.05,1.5,.80],.03,P1,undefined,12); beam([XT-.055,1.32,.80],[XT-.055,1.32,.30],.07,.04,P1); beam([XT-.055,1.0,.80],[XT-.055,1.28,.42],.05,.035,P1); }
  // jerry can and ladder on the left door
  { const x=XT-.12,y=1.08,z=-.46; add(bx(.15,.40,.32,.018),P2,x,y,z); fuse([at(bx(.156,.02,.33),x,y-.12,z),at(bx(.156,.02,.33),x,y+.10,z),at(bx(.012,.34,.022),x-.076,y,z,.65),at(bx(.012,.34,.022),x-.076,y,z,-.65)],P1); fuse([-.05,0,.05].map(k=>at(bx(.02,.02,.17),x+k*.9,y+.235,z)),STEEL); put(cy(.026,.026,.045,12),STEEL,x,y+.22,z+.12); add(bx(.19,.03,.37),STEEL,x+.01,y-.21,z); add(bx(.19,.02,.36),CANV,x+.01,y+.04,z).scale.set(.98,1,1.02); }
  { const z0=-.72,z1=-.98; [z0,z1].forEach(z=>{ rod([XT-.07,1.26,z],[XT+.03,YR-.02,z*.955],.013,STEEL,undefined,8); rod([XT+.03,YR-.02,z*.955],[XT+.18,YT+.02,z*.93],.013,STEEL,undefined,8); rod([XT-.07,1.28,z],[XT+.0,1.28,z],.011,STEEL,undefined,8); }); [1.36,1.58,1.80,2.02].forEach(y=>rod([XT-.07+(y-1.26)*.114,y,z0*(1-(y-1.26)*.05)],[XT-.07+(y-1.26)*.114,y,z1*(1-(y-1.26)*.05)],.011,STEEL,undefined,8)); }

  // =====================================================================
  // UNDERSIDE: ladder frame, hub reducers, wishbones, coil and damper
  // =====================================================================
  [-.40,.40].forEach(z=>add(bx(4.7,.14,.07),DARK,-.05,.62,z)); [2.0,1.3,.2,-.8,-1.9].forEach(x=>add(bx(.08,.1,.8),DARK,x,.62,0));
  rod([1.75,.60,0],[-1.45,.60,0],.04,STEEL,undefined,12); add(bx(.62,.26,.42,.03),STEEL,.35,.60,0); add(bx(1.0,.24,.3,.03),DARK,-.5,.58,.62); add(bx(.7,.22,.26,.03),DARK,-.4,.58,-.64);
  AX.forEach((cx,k)=>{ put(lathe([[0,-.17],[.10,-.15],[.16,-.05],[.16,.05],[.10,.15],[0,.17]],20),W,cx,.57,0,undefined,HP);
    SIDES.forEach(sd=>{ placeWheel(WH,cx,sd*WZ,sd,undefined,0,(k+(sd>0?1:0))*HP);
      rod([cx,.57,sd*.12],[cx,.55,sd*.80],.032,STEEL,undefined,12); put(cy(.10,.12,.2,18),W,cx,WR,sd*.74,undefined,HP);
      beam([cx+.17,.50,sd*.38],[cx,.43,sd*.76],.05,.07,W); beam([cx-.17,.50,sd*.38],[cx,.43,sd*.76],.05,.07,W); beam([cx+.13,.76,sd*.40],[cx,.70,sd*.74],.04,.06,W); beam([cx-.13,.76,sd*.40],[cx,.70,sd*.74],.04,.06,W);
      rod([cx-.05,.46,sd*.62],[cx-.05,1.0,sd*.54],.034,STEEL,undefined,12); for(let i=0;i<6;i++) put(tor(.066,.012,6,16),W,cx-.05,.60+i*.055,sd*(.60-i*.008),undefined,HP+.1);
      add(bx(.18,.14,.12),DARK,cx,1.0-.30,sd*.45); }); });
  // exhaust under the left sill
  rod([-.1,.56,-.80],[-.9,.56,-.80],.07,SOOT,undefined,18); rod([-.72,.56,-.80],[-.82,.57,-1.06],.032,SOOT,undefined,12); put(cy(.036,.036,.012,14),GAP,-.822,.571,-1.072,undefined,HP);

  // =====================================================================
  // ROOF: rear hatch, vents, rails, lashed kit
  // =====================================================================
  const TX=-.42;
  { const x=-1.62,z=.40; add(bx(.66,.03,.60,.008),P1,x,YT+.012,z); add(bx(.60,.03,.54,.012),G,x,YT+.038,z); fuse([-.17,.17].map(k=>at(bx(.03,.014,.46),x+k,YT+.058,z)),P1); fuse([-.18,.18].map(k=>at(cy(.018,.018,.12,10),x+k,YT+.04,z-.30,0,0,HP)),STEEL); grab([x-.07,YT+.05,z+.19],[x+.07,YT+.05,z+.19],[0,.035,0],STEEL); cloth(.30,.34,TEAM,x,YT+.066,z-.02,undefined,0,.003); }
  // air-conditioner housing and mushroom vents
  { const x=-1.62,z=-.42; add(bx(.62,.17,.60,.03),G,x,YT+.085,z); fuse([at(bx(.64,.02,.62),x,YT+.035,z)],P1); [-.14,.14].forEach(k=>{ put(cy(.105,.105,.014,24),GAP,x+k,YT+.176,z,undefined); fuse([.03,.06,.09].map(r=>at(tor(r,.004,5,22),x+k,YT+.186,z,HP)).concat([0,1,2].map(i=>at(bx(.21,.006,.008),x+k,YT+.186,z,0,i*PI/3))),STEEL); }); for(let i=0;i<8;i++) add(bx(.012,.09,.03),GAP,x+.312,YT+.09,z-.22+i*.063); bolts([-.27,.27].flatMap(a=>[-.26,.26].map(b=>[x+a,YT+.172,z+b])),'y',STEEL,undefined,.010); }
  [[-1.12,.62],[.36,-.58]].forEach(([x,z])=>put(lathe([[.095,0],[.095,.035],[.07,.055],[0,.066]],20),P1,x,YT-.002,z));
  SIDES.forEach(sd=>{ const z=sd*.835; rod([.18,YT+.085,z],[-2.16,YT+.085,z],.014,STEEL,undefined,8); [.18,-.42,-1.0,-1.6,-2.16].forEach(x=>rod([x,YT-.01,z],[x,YT+.085,z],.011,STEEL,undefined,8));
    [[.42,.72],[-2.1,.72]].forEach(([x,q])=>put(tor(.034,.011,6,14),STEEL,x,YT+.02,sd*q,undefined,0,.6)); });
  // rolled tarpaulin and a kit bag at the tail
  put(cy(.10,.10,1.12,18),CANV,-2.14,YT+.10,-.02,undefined,HP); [-.42,-.02,.38].forEach(z=>put(tor(.103,.008,5,18),RUB,-2.14,YT+.10,z)); [-.565,.545].forEach(z=>put(tor(.055,.012,5,16),CANV2,-2.14,YT+.10,z));
  // roof plate joints
  fuse([at(bx(.04,.007,1.66),-1.16,YT+.002,0),at(bx(.04,.007,1.66),.24,YT+.002,0)],P1); bolts(row(-.78,.78,12,z=>[-1.16,YT+.008,z]).concat(row(-.78,.78,12,z=>[.24,YT+.008,z])),'y',STEEL,undefined,.009);
  // shovel and crowbar clipped inside the left rail
  { const g=group(-.52,YT+.03,-.70); rod([-.46,0,0],[.36,0,0],.016,WOOD,g); add(bx(.25,.012,.17,.003),STEEL,.46,0,0,g); rod([-.44,0,-.055],[.2,0,-.055],.010,STEEL,g); [-.3,.22].forEach(k=>add(bx(.03,.045,.12),STEEL,k,-.005,-.02,g)); }
  // search lamp, aerials
  add(bx(.05,.06,.05),STEEL,.46,YT+.02,.60); put(lathe([[0,-.08],[.05,-.07],[.066,-.03],[.07,.03],[.066,.035]],22),P1,.48,YT+.105,.60,undefined,0,0,-HP); put(cy(.062,.062,.012,22),LAMP,.508,YT+.105,.60,undefined,0,0,HP);
  whip(-2.24,YT,.74,1.45); whip(-1.18,YT,-.76,1.15);

  // =====================================================================
  // GUN RING: turning hatch ring, folded lid halves, shield and 12.7 mm Kord
  // =====================================================================
  put(cy(.56,.58,.035,44),P1,TX,YT+.012,0); bolts(Array.from({length:22},(_,i)=>[TX+Math.cos(i*PI/11)*.545,YT+.032,Math.sin(i*PI/11)*.545]),'y',STEEL,undefined,.010);
  const T=group(TX,YT+.03,0); T.userData.part='T';
  put(lathe([[.43,.0],[.52,.0],[.525,.02],[.525,.07],[.505,.085],[.445,.085],[.43,.07],[.43,.0]],44),P1,0,0,0,T); put(cy(.432,.432,.02,40),GAP,0,.002,0,T);
  fuse(Array.from({length:28},(_,i)=>{ const a=i/28*PI*2; return at(bx(.022,.02,.03),Math.cos(a)*.527,.045,Math.sin(a)*.527,0,-a); }),STEEL,T);        // turning rack
  put(tor(.432,.022,8,40),RUB,0,.088,0,T,HP); add(bx(.12,.09,.10,.01),STEEL,-.10,.10,.47,T); put(cy(.012,.012,.12,8),STEEL,-.10,.19,.50,T); put(cy(.022,.022,.05,10),DARK,-.10,.25,.50,T);
  // seat strap and gunner's pad seen down the hatch
  add(bx(.26,.03,.30,.008),CANV2,-.12,.022,0,T); [-.12,.12].forEach(z=>add(bx(.62,.006,.03),CANV,-.08,.030,z,T));
  // lid halves standing open at the rear quarters, held by stays
  SIDES.forEach(s=>{ const g=group(-.42,.09,s*.30,T); g.rotation.y=s*.62; const L=group(0,0,0,g); L.rotation.z=.20; add(bx(.025,.36,.46,.006),G,0,.19,0,L); fuse([at(bx(.014,.022,.42),.018,.06,0),at(bx(.014,.022,.42),.018,.32,0),at(bx(.014,.28,.022),.018,.19,-.19),at(bx(.014,.28,.022),.018,.19,.19)],P1,L); bolts([[-.018,.06,-.2],[-.018,.06,.2],[-.018,.32,-.19],[-.018,.32,.19],[-.018,.19,0]],'x',STEEL,L,.011); put(cy(.018,.018,.42,10),STEEL,0,.0,0,g,HP); grab([.02,.2,-.07],[.02,.2,.07],[.035,0,0],STEEL,L); });
  // gun pedestal and cradle
  const PX=.40, PY=.36;
  add(bx(.20,.05,.30,.008),STEEL,.465,.095,0,T); put(cy(.050,.065,.16,16),P1,PX+.02,.17,0,T); put(cy(.062,.062,.03,16),STEEL,PX+.02,.25,0,T); SIDES.forEach(s=>extrude([[-.05,.245],[.09,.245],[.045,.395],[-.035,.395]].map(([x,y])=>[x+PX,y]),.014,P1,s*.066,T,0)); put(cy(.017,.017,.17,10),STEEL,PX,PY,0,T,HP);
  // shield: two front plates with a gun slot, cheek plates, sight window
  { const sx=PX+.33; SIDES.forEach(s=>{ const g=group(sx,.36,s*.245,T); g.rotation.z=.16; add(bx(.014,.40,.31,.003),G,0,-.01,0,g); fuse([at(bx(.014,.02,.29),.011,.175,0),at(bx(.014,.02,.29),.011,-.195,0)],P1,g); bolts([-.16,.14].flatMap(y=>[-.12,.12].map(z=>[.012,y,z])),'x',STEEL,g,.011);
      const c=group(sx-.005,.36,s*.395,T); c.rotation.z=.16; c.rotation.y=s*.95; c.rotation.order='YZX'; add(bx(.014,.38,.26,.003),G,.0,-.01,s*.13,c); fuse([at(bx(.014,.02,.24),.011,.165,s*.13),at(bx(.014,.02,.24),.011,-.185,s*.13)],P1,c);
      beam([.46,.12,s*.12],[sx-.03,.24,s*.22],.03,.03,STEEL,T); beam([PX+.02,.24,s*.05],[sx,.33,s*.16],.025,.025,STEEL,T); });
    { const g=group(sx+.02,.36,0,T); g.rotation.z=.16; add(bx(.014,.11,.20,.003),G,0,-.155,0,g); add(bx(.014,.075,.20,.003),G,0,.152,0,g); } }
  const GN=group(PX,PY,0,T); GN.userData.part='GN';
  kord(GN,P1,1); add(bx(.34,.03,.07,.006),P1,-.02,-.066,0,GN); fuse([at(bx(.05,.05,.02),-.12,.09,0),at(bx(.02,.04,.02),.12,.095,0)],STEEL,GN);
  { const p=[]; for(let i=0;i<7;i++) p.push(at(cy(.0085,.0085,.10,6),.045+i*.0,.052-i*.0,.075+i*.018,0,0,HP)); fuse(p,mats.brass,GN); }                         // belt into the feed tray
}});
