// Chinese cab-over tractor (6x4, high-roof sleeper) with a 40 ft container on a tri-axle skeletal trailer.
// Groups: cab, trailer (chassis and wheels), cargo (the container; sits on the trailer's twist-locks, hide it to show the bare skeleton).
registerVehicle({ id:'cn-trade', name:'Trade Truck', nation:'China', role:'Cab-over semi with a 40 ft container, carries trade goods between cities',
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, group } = K, PI = Math.PI;
  const red = paint(0x96281e), redD = paint(0x6f211b), plast = M(0x2b2e30), blk = M(0x141516), chrome = M(0xc3c9cc,{roughness:0.3}), alu = M(0x9da3a5,{roughness:0.45}), rim = M(0xb4b6b2), frameM = M(0x33302e), chas = paint(0x5b4038), chasD = paint(0x46332d),
    amber = M(0xe0901f,{emissive:0x3a1c00}), redL = M(0xb5261b,{emissive:0x2a0300}), con = paint(0x44685e), conD = paint(0x3a5a51), pale = M(0xe2ded0), plateY = M(0xd9a92f), team = mats.team, steel = mats.steel, glass = mats.glass;
  const B = (x0,x1,y0,y1,z0,z1,mat,par,bev=0.02) => add(box(Math.abs(x1-x0),Math.abs(y1-y0),Math.abs(z1-z0),bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2, par);
  const BZ = (s,x0,x1,y0,y1,z0,z1,mat,par,bev) => B(x0,x1,y0,y1,s*z0,s*z1,mat,par,bev);
  const both = f => [1,-1].forEach(f);
  const V = p => new THREE.Vector3(...p);
  const rod = (a,b,r,mat,par,seg=8,r2=r) => { const A=V(a), D=V(b).sub(A), L=D.length(), m=add(cyl(r2,r,L,seg),mat,0,0,0,par);
    m.position.copy(A).addScaledVector(D,0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),D.normalize()); return m; };
  const chain = (p,r,mat,par,seg=6) => { for(let i=1;i<p.length;i++) rod(p[i-1],p[i],r,mat,par,seg); };
  const geo = pos => { const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); const uv=[]; for(let i=0;i<pos.length;i+=3) uv.push(pos[i]+pos[i+2],pos[i+1]); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.computeVertexNormals(); return g; };
  const join = list => { const pos=[]; list.forEach(([g,x=0,y=0,z=0])=>{ const p=(g.index?g.toNonIndexed():g).attributes.position; for(let i=0;i<p.count;i++) pos.push(p.getX(i)+x,p.getY(i)+y,p.getZ(i)+z); }); return geo(pos); };
  const Q = (o,a,b,c,d) => o.push(...a,...b,...c,...a,...c,...d);
  const zc = (r,l,x,y,z,mat,par,seg=16,r2=r) => { const m=add(cyl(r2,r,l,seg),mat,x,y,z,par); m.rotation.x=PI/2; return m; };
  const xc = (r,l,x,y,z,mat,par,seg=20) => { const m=add(cyl(r,r,l,seg),mat,x,y,z,par); m.rotation.z=PI/2; return m; };

  const cab = group(0,0,0); cab.name = 'cab';
  const trailer = group(0,0,0); trailer.name = 'trailer';
  const cargo = group(0,0,0); cargo.name = 'cargo';

  // ================= wheels =================
  const R = 0.515; let wn = 0;
  const lathe = (p,seg) => { const g=new THREE.LatheGeometry(p.map(q=>new THREE.Vector2(q[0],q[1])),seg); g.rotateX(PI/2); return g; };
  const tyreG = lathe([[.29,-.13],[.36,-.145],[.45,-.148],[.495,-.135],[.513,-.115],[.513,-.075],[.498,-.072],[.498,-.06],[.515,-.057],[.515,-.012],[.499,-.009],[.499,.009],[.515,.012],[.515,.057],[.498,.06],[.498,.072],[.513,.075],[.513,.115],[.495,.135],[.45,.148],[.36,.145],[.29,.13]],36);
  const rimF = lathe([[0,.13],[.08,.13],[.105,.1],[.17,.095],[.2,.05],[.24,.03],[.262,.1],[.285,.135],[.302,.14],[.302,.11],[.28,-.1]],28);  // front: bulged disc
  const rimR = lathe([[0,.1],[.1,.1],[.115,-.04],[.18,-.05],[.215,-.03],[.25,-.06],[.268,.1],[.285,.135],[.302,.14],[.302,.11],[.28,-.1]],28);  // dual: deep dish with hub
  const inner = lathe([[0,-.08],[.29,-.08]],16), nutG = cyl(.016,.016,.05,6), holeG = cyl(.027,.027,.03,8), lugG = box(.05,.03,.05,0);
  function wheel(x,s,dual,par){
    const g = group(x,R,0,par); g.name = 'wheel_'+(++wn);
    (dual?[.775,1.09]:[1.075]).forEach((z,i,a) => { add(tyreG,mats.rubber,0,0,s*z,g);
      const last=i===a.length-1; if(last){ const r=add(dual?rimR:rimF,rim,0,0,s*z,g); if(s<0) r.rotation.y=PI;
        const nz = s*(z+(dual?-.035:.105)), hz = s*(z+(dual?-.04:.045));
        for(let k=0;k<10;k++){ const t=k/10*2*PI, n=add(nutG,steel,Math.cos(t)*.145,Math.sin(t)*.145,nz,g); n.rotation.x=PI/2; }
        for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, n=add(holeG,blk,Math.cos(t)*.222,Math.sin(t)*.222,hz,g); n.rotation.x=PI/2; }
        zc(.055,.03,0,0,s*(z+(dual?.11:.14)),dual?steel:chrome,g,12); }
      else zc(.29,.2,0,0,s*z,steel,g,16); });
    zc(.21,.16,0,0,s*(dual?.6:.86),frameM,g,16);
  }
  const axle = (x,par,w=1.7) => zc(.075,w,x,R,0,steel,par,10);

  // ================= TRACTOR: chassis =================
  both(s => { BZ(s,1.1,7.5,.82,1.08,.36,.44,frameM,cab,.01); BZ(s,1.12,7.4,1.06,1.085,.3,.46,frameM,cab,0); });
  [1.15,1.85,2.52,3.2,4.1,5.0,6.1,7.3].forEach(x => B(x-.05,x+.05,.85,1.05,-.38,.38,frameM,cab,0));
  axle(6.5,cab); both(s=>wheel(6.5,s,false,cab));
  [3.2,1.85].forEach(x => { axle(x,cab); const d=add(new THREE.SphereGeometry(.25,12,8),steel,x,R,0,cab); d.scale.x=.9; xc(.12,.34,x+.25,R,0,steel,cab,10); both(s=>wheel(x,s,true,cab)); });
  both(s => { // drive bogie leaf pack on its trunnion, front springs
    for(let i=0;i<5;i++) BZ(s,2.525-.68+i*.11,2.525+.68-i*.11,.6+i*.035,.63+i*.035,.46,.55,steel,cab,0); zc(.1,.24,2.525,.72,s*.47,steel,cab,12);
    for(let i=0;i<3;i++) BZ(s,6.5-.7+i*.2,6.5+.7-i*.2,.63+i*.03,.655+i*.03,.38,.46,steel,cab,0); [5.8,7.18].forEach(x=>BZ(s,x-.05,x+.05,.62,.88,.38,.46,steel,cab,0)); });
  rod([3.4,R+.02,0],[5.2,.78,0],.055,steel,cab,10); B(5.2,6.9,.72,1.2,-.34,.34,blk,cab,.03);
  // ---- lofted cab shell: horizontal sections with rounded front corners ----
  const lerpT=(t,y,k)=>{ if(y<=t[0][0]) return t[0][k]; for(let i=1;i<t.length;i++) if(y<=t[i][0]) return t[i-1][k]+(t[i][k]-t[i-1][k])*(y-t[i-1][0])/(t[i][0]-t[i-1][0]); return t[t.length-1][k]; };
  // [y, front x, half width, corner radius]
  const CAB=[[1.18,7.88,1.2,.2],[1.26,7.92,1.24,.22],[2.02,7.93,1.25,.24],[2.12,7.9,1.25,.24],[3.02,7.6,1.2,.24],[3.14,7.53,1.19,.24],[3.42,7.2,1.15,.3],[3.62,6.86,1.09,.36],[3.73,6.5,1.02,.4],[3.78,6.1,.94,.4]];
  const BUM=[[.32,7.8,1.17,.26],[.4,7.93,1.22,.26],[.62,7.97,1.24,.26],[1.05,7.95,1.24,.24],[1.2,7.9,1.22,.22]];
  const NC=6;
  const fp=(T,y,t,off=0)=>{ const xf=lerpT(T,y,1), w=lerpT(T,y,2), r=lerpT(T,y,3), s=Math.sign(t)||1, a=Math.abs(t), k=w-r, bow=z=>.05*(z/w)*(z/w);
    if(a<=.8){ const z=a/.8*k; return [xf-bow(z)+off,y,s*z]; } const g=(a-.8)/.2*PI/2; return [xf-r+Math.cos(g)*(r+off)-bow(k)*Math.cos(g),y,s*(k+Math.sin(g)*(r+off))]; };
  const TS=[]; for(let i=0;i<=NC;i++) TS.push(-1+.2*i/NC); [-.5,-.2,.2,.5].forEach(t=>TS.push(t)); for(let i=0;i<=NC;i++) TS.push(.8+.2*i/NC);
  function loft(T,xr,mat){ const o=[], ring=q=>{ const y=q[0]; const p=TS.map(t=>fp(T,y,t)); return [[xr(y),y,-q[2]],...p,[xr(y),y,q[2]]]; }, L=T.map(ring), n=L[0].length;
    for(let k=0;k<L.length-1;k++) for(let i=0;i<n;i++){ const j=(i+1)%n; Q(o,L[k][j],L[k][i],L[k+1][i],L[k+1][j]); }
    const b=L[0], t=L[L.length-1]; for(let i=1;i<n-1;i++){ o.push(...b[0],...b[i],...b[i+1]); o.push(...t[0],...t[i+1],...t[i]); } return add(geo(o),mat,0,0,0,cab); }
  // thin panel that follows the front skin between two heights and two positions across
  function skin(T,y0,y1,t0,t1,off,mat,nt=12,ny=1){ const o=[], f=(i,j,d)=>fp(T,y0+(y1-y0)*j/ny,t0+(t1-t0)*i/nt,d);
    for(let i=0;i<nt;i++) for(let j=0;j<ny;j++) Q(o,f(i+1,j,off),f(i,j,off),f(i,j+1,off),f(i+1,j+1,off));
    for(let i=0;i<nt;i++){ Q(o,f(i,ny,off),f(i,ny,-.03),f(i+1,ny,-.03),f(i+1,ny,off)); Q(o,f(i+1,0,off),f(i+1,0,-.03),f(i,0,-.03),f(i,0,off)); }
    for(let j=0;j<ny;j++){ Q(o,f(0,j,off),f(0,j,-.03),f(0,j+1,-.03),f(0,j+1,off)); Q(o,f(nt,j+1,off),f(nt,j+1,-.03),f(nt,j,-.03),f(nt,j,off)); } return add(geo(o),mat,0,0,0,cab); }
  const wAt=y=>lerpT(CAB,y,2);
  // flat plate on the cab side: list of [x,y]
  const side=(s,p,off,mat)=>{ const o=[], a=p.map(q=>[q[0],q[1],s*(wAt(q[1])+off)]), b=p.map(q=>[q[0],q[1],s*(wAt(q[1])-.02)]), n=p.length, tri=(u,v,w)=>s>0?o.push(...u,...v,...w):o.push(...u,...w,...v);
    let ar=0; for(let i=0;i<n;i++){ const j=(i+1)%n; ar+=p[i][0]*p[j][1]-p[j][0]*p[i][1]; } if(ar<0){ a.reverse(); b.reverse(); }
    for(let i=1;i<n-1;i++) tri(a[0],a[i],a[i+1]); for(let i=0;i<n;i++){ const j=(i+1)%n; tri(b[i],b[j],a[j]); tri(b[i],a[j],a[i]); } return add(geo(o),mat,0,0,0,cab); };
  const line=(s,x0,y0,x1,y1,w=.014,mat=blk,off=.006)=>{ const L=Math.hypot(x1-x0,y1-y0), nx=-(y1-y0)/L*w/2, ny=(x1-x0)/L*w/2; return side(s,[[x0-nx,y0-ny],[x1-nx,y1-ny],[x1+nx,y1+ny],[x0+nx,y0+ny]],off,mat); };
  loft(CAB,y=>y>3.5?5.62+(y-3.5)*.5:5.56,red);
  loft(BUM,()=>7.2,redD);
  // windscreen, black visor, wipers
  skin(CAB,2.13,3.02,-.93,.93,.012,blk,20,2); skin(CAB,2.2,2.97,-.9,.9,.02,glass,20,2);
  [-.42,.02,.46].forEach(t=>{ const a=fp(CAB,2.17,t,.05), b=fp(CAB,2.62,t+.24,.045); rod(a,b,.011,blk,cab,5); const c=fp(CAB,2.4,t-.06,.043), d=fp(CAB,2.78,t+.4,.043); rod(c,d,.008,blk,cab,4); zc(.025,.05,...a,blk,cab,8); });
  { const o=[],n=12; const P=(i,k)=>{ const t=-.86+1.72*i/n; return k===0?fp(CAB,3.12,t,.0):k===1?fp(CAB,3.0,t,.3):k===2?fp(CAB,2.965,t,.29):fp(CAB,3.06,t,0); };
    for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const m=(k+1)%4; Q(o,P(i,k),P(i+1,k),P(i+1,m),P(i,m)); Q(o,P(i,m),P(i+1,m),P(i+1,k),P(i,k)); } add(geo(o),blk,0,0,0,cab);
    [-.8,-.5,0,.5,.8].forEach(t=>{ const p=fp(CAB,3.2,t,.015); B(p[0]-.05,p[0]+.03,p[1]-.02,p[1]+.05,p[2]-.07,p[2]+.07,amber,cab,.01); }); }
  // grille: black face, slats, bright frame; badge bar
  skin(CAB,1.24,2.0,-.72,.72,.014,blk,14); for(let i=0;i<5;i++) skin(CAB,1.31+i*.125,1.37+i*.125,-.66,.66,.032,plast,12);
  skin(CAB,1.92,1.975,-.72,.72,.036,chrome,12); skin(CAB,1.245,1.28,-.72,.72,.034,chrome,12); both(s=>skin(CAB,1.28,1.92,s>0?.695:-.72,s>0?.72:-.695,.034,chrome,1)); skin(CAB,1.55,1.72,-.09,.09,.046,chrome,2); skin(CAB,1.58,1.69,-.07,.07,.052,blk,2);
  // bumper: centre intake, headlamp pods wrapping the corners, fogs, plate, lower lip
  skin(BUM,.52,.86,-.52,.52,.012,blk,10); [.58,.67,.76].forEach(y=>skin(BUM,y,y+.03,-.5,.5,.024,plast,8)); skin(BUM,.33,.44,-.95,.95,.02,plast,16); skin(BUM,1.13,1.19,-.97,.97,.02,blk,18);
  both(s=>{ const S=(y0,y1,a,b,o,m,n=5,ny=1)=>skin(BUM,y0,y1,s>0?a:-b,s>0?b:-a,o,m,n,ny); S(.78,1.12,.56,.98,.014,blk,8); S(.84,1.07,.6,.76,.024,mats.lamp,3); S(.84,1.07,.775,.86,.024,chrome,3); S(.85,1.06,.875,.95,.024,amber,3); S(1.075,1.095,.6,.95,.028,mats.lamp,6);
    S(.5,.66,.6,.78,.014,blk,3); const f=fp(BUM,.58,s*.69,.03); const l=add(cyl(.055,.055,.03,14),mats.lamp,f[0],f[1],f[2],cab); l.rotation.z=PI/2; 
    const tw=fp(BUM,.72,s*.4,.03); zc(.03,.04,...tw,steel,cab,8); });
  { const p=fp(BUM,.7,0,.03); B(p[0]-.01,p[0]+.015,.61,.75,-.22,.22,plateY,cab,0); for(let i=0;i<6;i++) B(p[0]+.013,p[0]+.02,.65,.71,-.17+i*.062,-.145+i*.062,blk,cab,0); }
  // roof: hatch, team panel, horns, aerial, side deflectors behind the cab
  B(5.95,6.72,3.735,3.8,-.62,.62,team,cab,.02); B(5.7,5.9,3.7,3.77,-.5,.5,plast,cab,.01); 
  both(s=>{ const h=xc(.03,.42,6.95,3.72,s*.72,chrome,cab,12); const m=add(cyl(.032,.065,.12,14),chrome,7.2,3.72,s*.72,cab); m.rotation.z=PI/2; rod([6.8,3.72,s*.72],[6.8,3.55,s*.72],.02,steel,cab,6); rod([7.0,3.72,s*.72],[7.0,3.5,s*.72],.02,steel,cab,6); });
  rod([5.75,3.7,-.8],[5.55,4.3,-.8],.008,blk,cab,4); add(cyl(.025,.03,.06,8),blk,5.75,3.72,-.8,cab);
  both(s=>{ // ---- cab sides ----
    side(s,[[6.72,2.14],[7.56,2.14],[7.32,2.94],[6.72,2.94]],.008,blk); side(s,[[6.77,2.19],[7.2,2.19],[7.2,2.89],[6.77,2.89]],.016,glass); side(s,[[7.24,2.19],[7.5,2.19],[7.3,2.84],[7.24,2.89]],.016,glass);
    side(s,[[5.88,2.35],[6.38,2.35],[6.38,2.78],[5.88,2.78]],.008,blk); side(s,[[5.92,2.39],[6.34,2.39],[6.34,2.74],[5.92,2.74]],.016,glass);
    line(s,6.66,1.22,6.66,3.02); line(s,6.66,3.02,7.42,3.02); line(s,7.42,3.02,7.68,2.1); line(s,7.68,2.1,7.68,1.22); // door cut
    side(s,[[6.73,1.98],[6.97,1.98],[6.97,2.06],[6.73,2.06]],.012,blk); side(s,[[6.75,2.0],[6.95,2.0],[6.95,2.035],[6.75,2.035]],.035,chrome);
    line(s,5.62,3.16,7.45,3.16,.012); line(s,5.62,2.05,6.66,2.05,.01);
    side(s,[[5.72,1.3],[6.5,1.3],[6.5,1.72],[5.72,1.72]],.007,redD); line(s,5.72,1.72,6.5,1.72,.01); side(s,[[6.0,1.6],[6.2,1.6],[6.2,1.65],[6.0,1.65]],.02,blk); // locker
    side(s,[[5.57,1.8],[7.66,1.8],[7.66,1.94],[5.57,1.94]],.01,team);
    side(s,[[5.6,3.2],[7.0,3.2],[6.5,3.4],[5.6,3.4]],.008,pale);
    [1.5,2.5].forEach(y=>side(s,[[7.7,y],[7.76,y],[7.76,y+.1],[7.7,y+.1]],.01,plast));
    rod([6.6,1.4,s*1.29],[6.6,2.6,s*1.27],.015,chrome,cab,6); [1.42,2.58].forEach(y=>rod([6.6,y,s*1.2],[6.6,y,s*1.29],.013,chrome,cab,6));
    // lower side: step well ahead of the wheel, arch, rear valance
    BZ(s,7.12,7.6,.4,1.2,.9,1.2,redD,cab,.03); [.46,.78,1.08].forEach(y=>{ BZ(s,7.14,7.58,y,y+.035,1.1,1.24,alu,cab,.005); BZ(s,7.16,7.56,y+.05,y+.26,1.19,1.205,blk,cab,0); });
    { const o=[],n=12,P=(i,r,z)=>{ const a=(8+164*i/n)*PI/180; return [6.5+r*Math.cos(a),R+r*Math.sin(a),s*z]; };
      for(let i=0;i<n;i++){ for(const [r0,r1,z0,z1] of [[.6,.6,.82,1.25],[.68,.68,.82,1.25],[.6,.68,1.25,1.25],[.6,.68,.82,.82]]){ const a=P(i,r0,z0),b=P(i+1,r0,z0),c=P(i+1,r1,z1),d=P(i,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } } add(geo(o),blk,0,0,0,cab); }
    BZ(s,5.56,5.86,.62,1.2,.9,1.22,blk,cab,.03); BZ(s,5.8,5.83,.22,.75,.86,1.22,mats.rubber,cab,0);
    // mirrors on two arms; whole truck stays under 3 m wide
    [2.3,2.86].forEach(y=>rod([7.42-(y-2.3)*.12,y,s*(wAt(y)-.02)],[7.66,y+.03,s*1.36],.017,blk,cab,6)); BZ(s,7.6,7.74,2.42,2.94,1.27,1.47,blk,cab,.03); BZ(s,7.585,7.6,2.46,2.9,1.3,1.44,glass,cab,0); BZ(s,7.62,7.74,2.16,2.38,1.28,1.45,blk,cab,.03); BZ(s,7.605,7.62,2.19,2.35,1.3,1.43,glass,cab,0);
    // side deflector fin behind the cab
    { const p=[[5.56,1.3],[5.56,3.6],[5.3,3.45],[5.12,1.3]].map(q=>[q[0],q[1],s*(wAt(q[1])-.05)]), q2=p.map(q=>[q[0],q[1],q[2]-s*.04]), o=[]; Q(o,...p); Q(o,p[3],p[2],p[1],p[0]); Q(o,...q2); Q(o,q2[3],q2[2],q2[1],q2[0]); for(let i=0;i<4;i++){ const j=(i+1)%4; Q(o,p[i],p[j],q2[j],q2[i]); Q(o,q2[i],q2[j],p[j],p[i]); } add(geo(o),red,0,0,0,cab); rod([5.4,2.9,s*1.13],[5.58,2.9,s*.95],.015,steel,cab,6); rod([5.3,1.7,s*1.2],[5.58,1.7,s*.95],.015,steel,cab,6); }
    // drive-wheel guards: three-piece black arches, flaps with pale strip, tail lamps
    [3.2,1.85].forEach((x,i)=>{ const o=[],n=9,a0=i?18:22,a1=i?158:160,P=(k,r,z)=>{ const a=(a0+(a1-a0)*k/n)*PI/180; return [x+r*Math.cos(a),R+r*Math.sin(a),s*z]; };
      for(let k=0;k<n;k++) for(const [r0,r1,z0,z1] of [[.585,.585,.6,1.25],[.612,.612,.6,1.25],[.56,.612,1.25,1.25],[.585,.612,.6,.6]]){ const a=P(k,r0,z0),b=P(k+1,r0,z0),c=P(k+1,r1,z1),d=P(k,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } add(geo(o),blk,0,0,0,cab); rod([x,1.1,s*.42],[x,1.1,s*1.15],.02,steel,cab,6); });
    BZ(s,1.18,1.21,.22,.86,.64,1.24,mats.rubber,cab,0); BZ(s,1.17,1.22,.84,.9,.4,1.24,steel,cab,0); BZ(s,1.165,1.18,.27,.33,.68,1.2,pale,cab,0); BZ(s,1.06,1.14,.88,1.02,.62,1.05,blk,cab,.01); [.68,.8,.93].forEach((z,i)=>BZ(s,1.045,1.065,.9,1.0,z,z+.1,i===1?amber:redL,cab,0)); BZ(s,1.08,1.12,.9,.96,.4,.65,steel,cab,0);
  });
  // left: aluminium fuel tank; right: silencer box, urea tank, battery box
  { const s=-1, z=-.86; const T=(r,l,x,m)=>{ const o=add(box(l,2*r,.66*r/.33,.09),m,x,.74,z,cab); return o; }; T(.32,1.3,4.75,alu); [4.35,5.12].forEach(x=>{ T(.33,.05,x,steel); BZ(s,x-.03,x+.03,.95,1.02,.42,.7,steel,cab,0); }); T(.3,1.34,4.75,chrome); add(cyl(.06,.06,.06,12),blk,5.2,1.08,-.95,cab); BZ(s,4.2,5.3,1.055,1.075,.7,1.05,steel,cab,0); for(let i=0;i<6;i++) BZ(s,4.25+i*.18,4.32+i*.18,1.07,1.085,.72,1.03,alu,cab,0);
    B(4.7,5.42,.5,1.02,.5,1.16,alu,cab,.05); [4.82,4.98,5.14,5.3].forEach(x=>B(x-.01,x+.01,.56,.96,1.155,1.17,steel,cab,0)); B(4.12,4.62,.52,.98,.43,1.14,plast,cab,.04); add(cyl(.05,.05,.05,12),M(0x3a5f86),4.4,1.0,.95,cab); B(4.16,4.58,.7,.72,1.13,1.15,blk,cab,0); xc(.05,.3,5.55,.7,.7,steel,cab,10); }
  // behind the cab: snorkel air intake, catwalk, air tanks, hose stand with coiled lines
  B(5.2,5.5,1.25,3.3,.62,1.02,plast,cab,.05); B(5.18,5.2,2.6,3.2,.66,.98,blk,cab,0); for(let i=0;i<8;i++) B(5.165,5.185,2.63+i*.07,2.66+i*.07,.67,.97,plast,cab,0); add(cyl(.19,.19,.62,18),plast,5.32,1.3,.45,cab); add(cyl(.2,.2,.04,18),steel,5.32,1.5,.45,cab);
  B(3.95,5.1,1.085,1.11,-.6,.6,alu,cab,0); for(let i=0;i<9;i++) B(4.0+i*.12,4.05+i*.12,1.108,1.122,-.56,.56,steel,cab,0);
  [-.2,.2].forEach(z=>xc(.12,.7,4.5,.86,z,plast,cab,14)); B(5.45,5.56,1.3,1.6,-.7,-.3,steel,cab,.02);
  rod([5.05,1.1,-.3],[5.05,2.1,-.3],.025,steel,cab,6); rod([5.05,1.1,.3],[5.05,2.1,.3],.025,steel,cab,6); rod([5.05,2.1,-.32],[5.05,2.1,.32],.025,steel,cab,6);
  [[-.22,mats.red],[0,blk],[.22,plateY]].forEach(([z,m])=>{ const c=[]; for(let i=0;i<=60;i++){ const t=i/60,a=t*14*PI,r=.05*Math.min(1,8*t,8*(1-t)); c.push(new THREE.Vector3(5.05-.98*t,2.06-.62*t-.35*Math.sin(t*PI)+r*Math.cos(a),z+r*Math.sin(a))); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),110,.012,5),m,0,0,0,cab); });
  // fifth wheel
  B(2.15,3.1,1.085,1.13,-.46,.46,steel,cab,.01); both(s=>BZ(s,2.45,2.95,1.12,1.2,.3,.4,steel,cab,.01)); K.plate([[3.1,-.3],[3.1,.3],[2.95,.44],[2.4,.44],[2.1,.3],[2.05,.12],[2.6,.06],[2.6,-.06],[2.05,-.12],[2.1,-.3],[2.4,-.44],[2.95,-.44]],1.19,1.255,blk,cab,.01);

  // ================= SKELETAL TRAILER =================
  const X1=4.04, X0=-8.15, DY=1.5;
  const zb=.5;
  both(s=>{ // welded I-beams: shallow neck over the tractor, deep behind
    const web=[[3.95,1.27],[3.95,1.46],[X0+.05,1.46],[X0+.05,1.12],[-2.6,.94],[.35,.94],[.95,1.27]]; K.extrude(web,.03,chas,s*zb,trailer,0);
    BZ(s,X0+.05,3.95,1.44,1.47,zb-.08,zb+.08,chas,trailer,0); BZ(s,.93,3.95,1.258,1.285,zb-.08,zb+.08,chas,trailer,0); BZ(s,-2.6,.37,.925,.955,zb-.08,zb+.08,chas,trailer,0); rod([.36,.94,s*zb],[.95,1.27,s*zb],.035,chas,trailer,4); rod([-2.6,.94,s*zb],[X0+.1,1.12,s*zb],.035,chas,trailer,4);
    for(let i=0;i<13;i++){ const x=-7.4+i*.62; BZ(s,x-.008,x+.008,1.0+Math.max(0,(-x-4.5)*.04),1.45,zb+.01,zb+.075,chasD,trailer,0); }
  });
  // cross members and twist-lock bolsters
  for(let i=0;i<14;i++){ const x=-7.6+i*.62; if(x<.6) B(x-.03,x+.03,1.2,1.32,-zb,zb,chasD,trailer,0); } [1.4,2.0,3.2].forEach(x=>B(x-.03,x+.03,1.3,1.42,-zb,zb,chasD,trailer,0));
  B(1.9,3.4,1.255,1.275,-.55,.55,steel,trailer,0); add(cyl(.045,.045,.1,12),chrome,2.72,1.21,0,trailer);
  const bolster=(x,w=.2)=>{ B(x-w/2,x+w/2,1.3,1.49,-1.2,1.2,chas,trailer,.01); both(s=>{ add(cyl(.045,.06,.09,10),steel,x,1.52,s*1.13,trailer); BZ(s,x-.09,x+.09,1.27,1.5,1.05,1.215,steel,trailer,.01); rod([x+.1,1.36,s*1.12],[x+.22,1.33,s*1.19],.012,mats.red,trailer,5); }); };
  [X1-.11,-2.2,X0+.11].forEach(x=>bolster(x));
  [1.0,-.6,-5.2].forEach(x=>{ B(x-.05,x+.05,1.33,1.47,-1.18,1.18,chas,trailer,0); });
  // front headboard plate with sockets and lamps
  B(X1-.0,X1+.05,1.28,1.5,-.95,.95,chas,trailer,.01); [-.2,0,.2].forEach(z=>zc(.035,.03,X1+.05,1.4,z,steel,trailer,10)); both(s=>BZ(s,X1+.04,X1+.07,1.38,1.44,.8,.92,pale,trailer,0));
  B(4.0,4.1,1.38,1.46,-.3,.3,steel,trailer,.01);
  // tri-axle bogie with leaf springs and equalisers, brake chambers
  const AX=[-4.1,-5.41,-6.72]; AX.forEach(x=>{ axle(x,trailer); both(s=>{ wheel(x,s,true,trailer); for(let i=0;i<4;i++) BZ(s,x-.52+i*.1,x+.52-i*.1,.62+i*.03,.645+i*.03,.46,.54,steel,trailer,0); BZ(s,x-.08,x+.08,.5,.76,.45,.55,frameM,trailer,.01); const c=add(cyl(.09,.09,.18,12),frameM,x+.17,.6,s*.3,trailer); c.rotation.z=PI/2; }); });
  [-3.44,-4.75,-6.06,-7.38].forEach(x=>both(s=>{ BZ(s,x-.07,x+.07,.62,1.08,.45,.55,chasD,trailer,.01); zc(.04,.14,x,.7,s*.5,steel,trailer,8); }));
  both(s=>{ // long mudguard plates above the bogie
    AX.forEach((x,i)=>{ const o=[],n=7,P=(k,r,z)=>{ const a=(28+124*k/n)*PI/180; return [x+r*1.02*Math.cos(a),R+r*Math.sin(a),s*z]; }; for(let k=0;k<n;k++) for(const [r0,r1,z0,z1] of [[.575,.575,.62,1.24],[.6,.6,.62,1.24],[.56,.6,1.24,1.24]]){ const a=P(k,r0,z0),b=P(k+1,r0,z0),c=P(k+1,r1,z1),d=P(k,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } add(geo(o),blk,0,0,0,trailer); rod([x,1.105,s*.5],[x,1.105,s*1.15],.018,steel,trailer,6); });
    // landing legs
    const lz=s*.72, lx=.0; B(lx-.08,lx+.08,.72,1.44,lz-.08,lz+.08,chasD,trailer,.01); B(lx-.06,lx+.06,.4,.76,lz-.06,lz+.06,alu,trailer,.01); B(lx-.17,lx+.17,.34,.41,lz-.14,lz+.14,steel,trailer,.01); rod([lx,.95,lz],[lx-.75,1.3,s*.52],.025,steel,trailer,6);
    // side guards: two rails, striped
    [.6,.92].forEach(y=>BZ(s,-3.25,-.55,y,y+.09,1.17,1.21,pale,trailer,.005)); [.6].forEach(y=>{ for(let i=0;i<6;i++) BZ(s,-3.2+i*.46,-2.97+i*.46,y+.01,y+.08,1.2,1.218,mats.red,trailer,0); });
    [-3.1,-1.9,-.7].forEach(x=>{ BZ(s,x-.03,x+.03,.6,1.42,1.12,1.18,chasD,trailer,0); BZ(s,x-.03,x+.03,1.36,1.42,.5,1.18,chasD,trailer,0); });
    for(let i=0;i<4;i++){ const x=-7.7+i*3.1; if(i) BZ(s,x-.05,x+.05,1.36,1.42,1.17,1.225,amber,trailer,0); BZ(s,x-.03,x+.03,1.38,1.42,.5,1.18,chasD,trailer,0); }
    [-3.1,-1.9,-.7].forEach(x=>BZ(s,x-.05,x+.05,1.36,1.42,1.18,1.2,amber,trailer,0));
    // rear lamp boxes, flaps
    BZ(s,X0-.03,X0+.06,1.02,1.2,.55,1.18,blk,trailer,.01); [[.6,redL],[.76,redL],[.92,amber],[1.06,pale]].forEach(([z,m])=>BZ(s,X0-.045,X0-.025,1.05,1.17,z,z+.11,m,trailer,0)); BZ(s,X0+.0,X0+.05,1.18,1.32,.8,.9,steel,trailer,0);
    BZ(s,-7.5,-7.47,.2,1.0,.62,1.24,mats.rubber,trailer,0); BZ(s,-7.515,-7.5,.26,.32,.68,1.18,pale,trailer,0); BZ(s,-7.5,-7.45,.98,1.04,.5,1.2,steel,trailer,0);
    BZ(s,X0+.08,X0+.16,.5,1.15,.58,.66,chasD,trailer,0);
  });
  rod([.0,.88,-.72],[.0,.88,.72],.03,steel,trailer,8); rod([.0,1.1,.75],[.0,1.1,1.1],.016,alu,trailer,6); rod([.0,1.1,1.1],[.0,.85,1.1],.016,alu,trailer,6);
  B(X0,X0+.1,.46,.6,-1.18,1.18,pale,trailer,.01); for(let i=0;i<8;i++) B(X0-.012,X0+.002,.48,.58,-1.12+i*.3,-.97+i*.3,mats.red,trailer,0); B(X0-.02,X0+.01,1.05,1.19,-.24,.24,plateY,trailer,0); B(X0,X0+.06,1.04,1.24,-.3,.3,chasD,trailer,0);
  // under-chassis kit: two spare wheels, tool box, water tank for the brakes, air tanks, brake hoses
  [-.95,-2.15].forEach(x=>{ add(tyreG,mats.rubber,x,.72,0,trailer).rotation.x=PI/2; add(cyl(.27,.27,.12,18),rim,x,.72,0,trailer); [-.3,.3].forEach(d=>B(x+d-.02,x+d+.02,.56,.6,-.55,.55,steel,trailer,0)); [-.3,.3].forEach(d=>both(s=>BZ(s,x+d-.02,x+d+.02,.56,.96,.5,.55,steel,trailer,0))); });
  B(.45,.95,.72,1.22,.62,1.14,chasD,trailer,.02); B(.47,.93,.78,1.16,1.135,1.15,chas,trailer,0); B(.65,.75,.95,1.0,1.15,1.17,steel,trailer,0); B(.5,.9,1.2,1.4,.5,.75,steel,trailer,.01);
  { const t=add(cyl(.24,.24,.9,18),pale,.55,.95,-.86,trailer); t.rotation.z=PI/2; [.25,.85].forEach(x=>{ const r=add(cyl(.248,.248,.04,18),steel,x,.95,-.86,trailer); r.rotation.z=PI/2; B(x-.025,x+.025,1.1,1.42,-.9,-.5,steel,trailer,0); }); }
  [-2.95].forEach(x=>{ const t=add(cyl(.13,.13,.7,14),frameM,x,1.05,0,trailer); t.rotation.x=PI/2; }); chain([[3.9,1.36,.1],[1,1.34,.12],[.2,1.12,.12],[-3,1.15,.12],[-7,1.2,.12]],.014,blk,trailer,5); chain([[3.9,1.36,-.1],[1,1.34,-.12],[.2,1.12,-.12],[-7,1.2,-.12]],.014,mats.red,trailer,5);

  // ================= CONTAINER =================
  const L=12.19, W=2.438, H=2.59, cx=(X0+X1)/2, y0=DY; const BX=(w,h,d)=>new THREE.BoxGeometry(w,h,d);
  { const n=40,p=L-.34,st=p/n,zo=W/2-.02,zi=W/2-.056,a=[],b=[]; for(let i=0;i<n;i++){ const x=-p/2+i*st; a.push([x,zo],[x+st*.26,zo],[x+st*.5,zi],[x+st*.76,zi]); } a.push([p/2,zo]); a.forEach(q=>b.unshift([q[0],-q[1]]));
    const S=new THREE.Shape([...a,...b].map(q=>new THREE.Vector2(q[0],-q[1]))), g=new THREE.ExtrudeGeometry(S,{depth:H-.16,bevelEnabled:false}); g.rotateX(-PI/2); add(join([[g]]),con,cx,y0+.08,0,cargo);
    const Rf=[]; for(let i=0;i<n;i++) Rf.push([BX(st*.5,.022,W-.3),-p/2+(i+.5)*st,0,0]); add(join(Rf),con,cx,y0+H-.075,0,cargo); }
  both(s=>{ BZ(s,X0+.1,X1-.1,y0+.02,y0+.18,W/2-.08,W/2,conD,cargo,.01); BZ(s,X0+.1,X1-.1,y0+H-.12,y0+H-.02,W/2-.08,W/2,conD,cargo,.01);
    [X0,X1-.16].forEach(x=>{ BZ(s,x,x+.16,y0+.1,y0+H-.1,W/2-.14,W/2,conD,cargo,.01); [y0,y0+H-.12].forEach(y=>{ BZ(s,x-.002,x+.178,y,y+.12,W/2-.16,W/2+.002,steel,cargo,.01); BZ(s,x+.05,x+.13,y+.035,y+.085,W/2-.02,W/2+.006,blk,cargo,0); }); });
    [-1.02,1.02].forEach(d=>BZ(s,cx+d-.18,cx+d+.18,y0+.05,y0+.15,W/2-.02,W/2+.004,blk,cargo,0));  // fork pockets
    BZ(s,X0+.16,X1-.16,y0+.42,y0+.62,W/2-.045,W/2+.004,team,cargo,0); // one slim team stripe
  });
  [y0+.02,y0+H-.12].forEach(y=>[X0+.01,X1-.09].forEach(x=>B(x,x+.08,y,y+.1,-W/2+.1,W/2-.1,conD,cargo,.005)));
  for(let i=0;i<9;i++) B(X1-.07,X1-.02,y0+.12,y0+H-.12,-1.04+i*.245,-.92+i*.245,con,cargo,0);
  B(cx-1.7,cx+1.7,y0+H-.07,y0+H-.022,-W/2+.2,W/2-.2,team,cargo,0); // roof panel, visible from above
  both(s=>{ // doors: leaves, corrugation, four lock rods with cams and handles, hinges, vents
    BZ(s,X0+.03,X0+.07,y0+.13,y0+H-.12,.012,W/2-.13,con,cargo,.005); for(let i=0;i<4;i++) BZ(s,X0+.015,X0+.035,y0+.25+i*.56,y0+.6+i*.56,.06,W/2-.18,conD,cargo,0);
    [.28,.82].forEach(z=>{ rod([X0-.02,y0+.06,s*z],[X0-.02,y0+H-.06,s*z],.018,alu,cargo,8); [.08,.5,1.25,2.0,2.5].forEach(d=>BZ(s,X0-.035,X0+.03,y0+d-.03,y0+d+.03,z-.045,z+.045,steel,cargo,0)); BZ(s,X0-.045,X0-.02,y0+.95,y0+.985,z,z+.4,alu,cargo,0); });
    [.35,.95,1.6,2.2].forEach(d=>BZ(s,X0-.0,X0+.06,y0+d,y0+d+.12,W/2-.17,W/2-.06,steel,cargo,0)); BZ(s,cx+L*.38,cx+L*.38+.25,y0+H-.32,y0+H-.2,W/2-.045,W/2+.002,conD,cargo,0); });
  // ---- lettering: generic, painted strokes ("freight" and a box number) ----
  const GL={ huo:[[.3,1,.1,.72],[.22,.84,.22,.56],[.85,.96,.5,.74],[.5,1,.5,.62],[.5,.62,.9,.62],[.9,.62,.9,.7],[.25,.48,.25,.14],[.25,.48,.77,.48],[.77,.48,.77,.14],[.51,.4,.51,.2],[.51,.2,.1,0],[.55,.16,.92,0]],
    yun:[[.45,.9,.85,.9],[.36,.66,.95,.66],[.6,.66,.42,.32],[.42,.32,.88,.36],[.76,.5,.94,.24],[.1,.95,.2,.84],[.06,.62,.24,.62],[.24,.62,.16,.22],[.16,.22,.04,.08],[.16,.2,.36,.07],[.36,.07,.98,.05]],
    '0':[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0]],'1':[[.3,0,.3,1]],'2':[[0,1,.6,1],[.6,1,.6,.5],[.6,.5,0,.5],[0,.5,0,0],[0,0,.6,0]],'4':[[0,1,0,.45],[0,.45,.6,.45],[.6,1,.6,0]],'5':[[.6,1,0,1],[0,1,0,.5],[0,.5,.6,.5],[.6,.5,.6,0],[.6,0,0,0]],'6':[[.6,1,0,1],[0,1,0,0],[0,0,.6,0],[.6,0,.6,.5],[.6,.5,0,.5]],'7':[[0,1,.6,1],[.6,1,.25,0]],'8':[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0],[0,.5,.6,.5]],'9':[[.6,.5,0,.5],[0,.5,0,1],[0,1,.6,1],[.6,1,.6,0]] };
  function write(chars,x,y,h,w,adv,put){ const out=[]; chars.forEach((c,i)=>GL[c].forEach(q=>{ const a=[x+i*adv+q[0]*h,y+q[1]*h], b=[x+i*adv+q[2]*h,y+q[3]*h]; out.push([a,b]); })); out.forEach(([a,b])=>put(a,b,w)); }
  both(s=>{ const put=(a,b,w)=>{ const d=Math.hypot(b[0]-a[0],b[1]-a[1])+w*.8, m=add(new THREE.BoxGeometry(d,w,.012),pale,cx+s*(a[0]+b[0])/2,(a[1]+b[1])/2,s*(W/2-.018),cargo); m.rotation.z=s*Math.atan2(b[1]-a[1],b[0]-a[0]); };
    write(['huo','yun'],-5.2,y0+.98,1.05,.085,1.35,put); write([...'4052187'],3.55,y0+2.02,.2,.028,.19,put); write([...'4500'],3.55,y0+1.7,.2,.028,.19,put); });
  { const put=(a,b,w)=>{ const d=Math.hypot(b[0]-a[0],b[1]-a[1])+w*.8, m=add(new THREE.BoxGeometry(.012,w,d),pale,X0+.008,(a[1]+b[1])/2,(a[0]+b[0])/2,cargo); m.rotation.x=-Math.atan2(b[1]-a[1],b[0]-a[0]); }; write([...'4052187'],-.0+.12,y0+2.2,.13,.02,.125,put); }
}});
