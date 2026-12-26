// Japanese cab-over tractor (4x2, full sleeper cab with a roof air deflector) and a 40 ft container on a tri-axle skeletal trailer.
// Groups: cab, trailer (chassis and wheels), cargo (the container; sits on the trailer's twist-locks, hide it to show the bare skeleton).
registerVehicle({ id:'jp-trade', name:'Trade Truck', nation:'Japan', role:'Cab-over semi with a 40 ft container, carries trade goods between cities',
build(K){
  const { THREE, root, mats, M, paint, add, box, cyl, group } = K, PI = Math.PI;
  const body = paint(0xc9c7bd), bodyD = paint(0x8f918d), plast = M(0x2b2e30), blk = M(0x141516), chrome = M(0xc3c9cc,{roughness:0.3}), alu = M(0x9da3a5,{roughness:0.45}), rim = M(0xb4b6b2), frameM = M(0x33302e), chas = paint(0x46505a), chasD = paint(0x353d45),
    amber = M(0xc07a1f,{emissive:0x2a1500}), redL = M(0xa5261b,{emissive:0x2a0300}), greenL = M(0x3f7a58), con = paint(0x623a30), conD = paint(0x4e2e27), pale = M(0xe2ded0), plateY = M(0xc79a30), plateG = M(0x2f5a45), team = mats.team, steel = mats.steel, glass = mats.glass;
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
        for(let k=0;k<8;k++){ const t=k/8*2*PI, n=add(nutG,steel,Math.cos(t)*.145,Math.sin(t)*.145,nz,g); n.rotation.x=PI/2; }
        for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, n=add(holeG,blk,Math.cos(t)*.222,Math.sin(t)*.222,hz,g); n.rotation.x=PI/2; }
        zc(.055,.03,0,0,s*(z+(dual?.11:.14)),dual?steel:chrome,g,12); }
      else zc(.29,.2,0,0,s*z,steel,g,16); });
    zc(.21,.16,0,0,s*(dual?.6:.86),frameM,g,16);
  }
  const axle = (x,par,w=1.7) => zc(.075,w,x,R,0,steel,par,10);

  // ================= TRACTOR: chassis, two axles =================
  const FA=6.08, RA=2.95;
  both(s => { BZ(s,1.75,7.05,.82,1.08,.36,.44,frameM,cab,.01); BZ(s,1.77,6.98,1.06,1.085,.3,.46,frameM,cab,0); });
  [1.8,2.3,3.7,4.5,5.3,6.85].forEach(x => B(x-.05,x+.05,.85,1.05,-.38,.38,frameM,cab,0));
  axle(FA,cab); both(s=>wheel(FA,s,false,cab));
  axle(RA,cab); { const d=add(new THREE.SphereGeometry(.25,12,8),steel,RA,R,0,cab); d.scale.x=.9; xc(.12,.34,RA+.25,R,0,steel,cab,10); } both(s=>wheel(RA,s,true,cab));
  both(s => { // air bags and trailing arms at the drive axle, leaf springs in front, dampers
    BZ(s,RA-.62,RA+.7,.66,.73,.46,.56,steel,cab,.01); [-.52,.52].forEach(d=>{ const a=add(cyl(.12,.13,.2,16),blk,RA+d,.8,s*.51,cab); a.name='airbag'; BZ(s,RA+d-.12,RA+d+.12,.89,.95,.42,.62,steel,cab,0); }); BZ(s,RA+.62,RA+.74,.66,.98,.44,.56,steel,cab,.01); rod([RA+.2,.62,s*.6],[RA+.34,1.0,s*.46],.032,blk,cab,8);
    for(let i=0;i<3;i++) BZ(s,FA-.7+i*.2,FA+.7-i*.2,.63+i*.03,.655+i*.03,.38,.46,steel,cab,0); [FA-.7,FA+.68].forEach(x=>BZ(s,x-.05,x+.05,.62,.88,.38,.46,steel,cab,0)); rod([FA+.2,.6,s*.6],[FA+.3,.98,s*.44],.032,blk,cab,8); });
  rod([RA+.2,R+.02,0],[4.8,.78,0],.055,steel,cab,10); B(4.8,6.5,.72,1.14,-.34,.34,blk,cab,.03);
  const lerpT=(t,y,k)=>{ if(y<=t[0][0]) return t[0][k]; for(let i=1;i<t.length;i++) if(y<=t[i][0]) return t[i-1][k]+(t[i][k]-t[i-1][k])*(y-t[i-1][0])/(t[i][0]-t[i-1][0]); return t[t.length-1][k]; };
  // [y, front x, half width, corner radius]: tall flat-faced cab, near-upright screen, plain roof under a separate air deflector
  const CAB=[[1.12,7.42,1.2,.15],[1.2,7.46,1.24,.17],[1.98,7.47,1.25,.18],[2.06,7.45,1.25,.18],[2.98,7.27,1.215,.18],[3.08,7.23,1.205,.18],[3.17,7.13,1.17,.22],[3.22,6.98,1.1,.28]];
  const BUM=[[.3,7.42,1.19,.18],[.37,7.5,1.23,.18],[.6,7.53,1.245,.18],[1.0,7.52,1.245,.18],[1.14,7.47,1.235,.17]];
  const CX0=5.14;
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
  loft(CAB,()=>CX0,body);
  loft(BUM,()=>6.78,body);
  // windscreen in a black surround, three wipers, narrow smoked visor
  skin(CAB,2.07,2.99,-.93,.93,.012,blk,20,2); skin(CAB,2.14,2.95,-.9,.9,.02,glass,20,2);
  [-.42,.02,.46].forEach(t=>{ const a=fp(CAB,2.11,t,.05), b=fp(CAB,2.56,t+.24,.045); rod(a,b,.011,blk,cab,5); const c=fp(CAB,2.34,t-.06,.043), d=fp(CAB,2.74,t+.4,.043); rod(c,d,.008,blk,cab,4); zc(.025,.05,...a,blk,cab,8); });
  { const o=[],n=12; const P=(i,k)=>{ const t=-.86+1.72*i/n; return k===0?fp(CAB,3.09,t,.0):k===1?fp(CAB,3.0,t,.17):k===2?fp(CAB,2.975,t,.16):fp(CAB,3.04,t,0); };
    for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const m=(k+1)%4; Q(o,P(i,k),P(i+1,k),P(i+1,m),P(i,m)); Q(o,P(i,m),P(i+1,m),P(i+1,k),P(i,k)); } add(geo(o),blk,0,0,0,cab); }
  // face: service lid with a bright bar, wide black grille with fine slats, mesh mouth in the bumper
  skin(CAB,1.86,1.875,-.9,.9,.01,blk,16); both(s=>[1.93].forEach(y=>skin(CAB,y,y+.03,s>0?.3:-.42,s>0?.42:-.3,.03,blk,2)));
  skin(CAB,1.2,1.66,-.7,.7,.014,blk,14); for(let i=0;i<4;i++) skin(CAB,1.245+i*.1,1.285+i*.1,-.66,.66,.032,plast,12); skin(CAB,1.655,1.7,-.7,.7,.036,chrome,12); skin(CAB,1.72,1.8,-.16,.16,.018,chrome,4); skin(CAB,1.735,1.785,-.14,.14,.024,blk,4);
  both(s=>skin(CAB,1.22,1.78,s>0?.79:-.97,s>0?.97:-.79,.012,bodyD,5)); // corner vanes
  skin(BUM,.46,.86,-.5,.5,.012,blk,10); for(let i=0;i<6;i++) skin(BUM,.49+i*.062,.515+i*.062,-.48,.48,.022,plast,8); skin(BUM,.31,.4,-.95,.95,.016,plast,16); skin(BUM,1.09,1.14,-.97,.97,.016,blk,18); [-.32,-.16,0,.16,.32].forEach(t=>skin(BUM,.47,.85,t-.006,t+.006,.026,plast,1));
  both(s=>{ const S=(y0,y1,a,b,o,m,n=5,ny=1)=>skin(BUM,y0,y1,s>0?a:-b,s>0?b:-a,o,m,n,ny); S(.68,1.05,.56,.97,.014,blk,8); S(.73,1.01,.59,.7,.024,mats.lamp,3); S(.73,1.01,.72,.8,.024,chrome,3); S(.73,1.01,.83,.95,.024,amber,4); S(1.02,1.04,.58,.9,.026,mats.lamp,6);
    S(.44,.6,.6,.8,.014,blk,3); const f=fp(BUM,.52,s*.7,.03), l=add(cyl(.05,.05,.03,14),mats.lamp,f[0],f[1],f[2],cab); l.rotation.z=PI/2; const tw=fp(BUM,.42,s*.36,.03); zc(.03,.04,...tw,steel,cab,8); });
  { const p=fp(BUM,.62,0,.03); B(p[0]-.01,p[0]+.015,.55,.72,-.2,.2,plateG,cab,0); for(let i=0;i<4;i++) B(p[0]+.013,p[0]+.02,.58,.65,-.13+i*.075,-.09+i*.075,pale,cab,0); B(p[0]+.013,p[0]+.02,.67,.7,-.09,.09,pale,cab,0); }
  // roof: three small speed lamps, team panel, aerial, hatch, and the raked air deflector standing on struts
  [-.45,0,.45].forEach(z=>{ B(6.86,6.98,3.2,3.27,z-.09,z+.09,plast,cab,.015); B(6.97,6.99,3.21,3.26,z-.07,z+.07,greenL,cab,0); });
  { const pr=[[6.62,3.24],[6.3,3.42],[5.86,3.64],[5.42,3.8],[5.2,3.84]], w=[1.0,1.06,1.1,1.12,1.12], o=[]; // curved shell with rounded shoulders
    const ringAt=(i,d)=>{ const [x,y]=pr[i], k=w[i]-d; return [[-k,-.3],[-k,-.1],[-k+.05,-.03],[-k+.14,0],[-k*.4,.03],[k*.4,.03],[k-.14,0],[k-.05,-.03],[k,-.1],[k,-.3]].map(([z,q])=>[x-(d?.02:0),Math.max(3.2,y+q-d),z]); };
    for(let i=0;i<4;i++){ const a=ringAt(i,0), b=ringAt(i+1,0), c=ringAt(i,.03), d=ringAt(i+1,.03); for(let k=0;k<9;k++){ Q(o,a[k],a[k+1],b[k+1],b[k]); Q(o,c[k+1],c[k],d[k],d[k+1]); } } const e=ringAt(4,0), f=ringAt(4,.03), g0=ringAt(0,0), g1=ringAt(0,.03); for(let k=0;k<9;k++){ Q(o,e[k],e[k+1],f[k+1],f[k]); Q(o,g0[k+1],g0[k],g1[k],g1[k+1]); } add(geo(o),body,0,0,0,cab);
    both(s=>{ BZ(s,5.2,5.24,3.2,3.78,.9,.98,steel,cab,0); rod([5.24,3.76,s*.5],[5.75,3.22,s*.5],.018,steel,cab,6); BZ(s,5.3,6.1,3.2,3.24,1.02,1.1,blk,cab,0); [5.4,6.0].forEach(x=>BZ(s,x-.05,x+.05,3.215,3.4,1.0,1.1,plast,cab,.01)); }); rod([5.22,3.74,-.95],[5.22,3.74,.95],.018,steel,cab,6);
    const tp=add(box(.62,.012,1.3,0),team,5.64,3.755,0,cab); tp.rotation.z=-.335; [-.5,.5].forEach(z=>{ const b=add(box(.66,.01,.02,0),bodyD,5.64,3.762,z,cab); b.rotation.z=-.335; }); }
  rod([6.7,3.2,-.86],[6.35,3.95,-.92],.007,blk,cab,4); add(cyl(.025,.03,.06,8),blk,6.7,3.22,-.86,cab); B(6.35,6.8,3.21,3.25,-.35,.35,plast,cab,.01);
  both(s=>{ // ---- cab sides ----
    side(s,[[6.3,2.08],[7.14,2.08],[7.0,2.9],[6.3,2.9]],.008,blk); side(s,[[6.35,2.13],[6.8,2.13],[6.8,2.85],[6.35,2.85]],.016,glass); side(s,[[6.84,2.13],[7.08,2.13],[6.96,2.85],[6.84,2.85]],.016,glass);
    side(s,[[5.5,2.3],[5.92,2.3],[5.92,2.7],[5.5,2.7]],.008,blk); side(s,[[5.54,2.34],[5.88,2.34],[5.88,2.66],[5.54,2.66]],.016,glass);
    line(s,6.24,1.16,6.24,2.97); line(s,6.24,2.97,7.06,2.97); line(s,7.06,2.97,7.24,2.04); line(s,7.24,2.04,7.24,1.16); // door cut
    side(s,[[6.31,1.9],[6.55,1.9],[6.55,1.98],[6.31,1.98]],.012,blk); side(s,[[6.33,1.92],[6.53,1.92],[6.53,1.955],[6.33,1.955]],.035,chrome);
    line(s,5.2,3.06,7.1,3.06,.012); line(s,5.2,1.98,6.24,1.98,.01); line(s,5.92,1.2,5.92,1.98,.01);
    if(s<0){ side(s,[[6.72,1.28],[7.12,1.28],[7.12,1.62],[6.72,1.62]],.008,blk); side(s,[[6.76,1.32],[7.08,1.32],[7.08,1.58],[6.76,1.58]],.016,glass); } else { side(s,[[6.4,1.3],[7.1,1.3],[7.1,1.33],[6.4,1.33]],.01,bodyD); } // low kerb window in the passenger door
    side(s,[[5.28,1.24],[5.86,1.24],[5.86,1.62],[5.28,1.62]],.007,bodyD); side(s,[[5.5,1.5],[5.66,1.5],[5.66,1.55],[5.5,1.55]],.02,blk); // locker
    side(s,[[5.16,1.7],[7.26,1.7],[7.26,1.82],[5.16,1.82]],.01,team);
    [1.45,2.45].forEach(y=>side(s,[[7.25,y],[7.29,y],[7.29,y+.1],[7.25,y+.1]],.01,plast)); side(s,[[7.27,1.36],[7.32,1.36],[7.32,1.5],[7.27,1.5]],.02,amber);
    rod([6.18,1.34,s*1.29],[6.18,2.5,s*1.27],.015,chrome,cab,6); [1.36,2.48].forEach(y=>rod([6.18,y,s*1.2],[6.18,y,s*1.29],.013,chrome,cab,6));
    // step well ahead of the wheel, arch, rear valance
    BZ(s,6.72,7.18,.38,1.14,.9,1.2,body,cab,.03); [.44,.76].forEach(y=>{ BZ(s,6.74,7.16,y,y+.035,1.1,1.24,alu,cab,.005); BZ(s,6.76,7.14,y+.05,y+.26,1.19,1.205,blk,cab,0); });
    { const o=[],n=12,P=(i,r,z)=>{ const a=(8+164*i/n)*PI/180; return [FA+r*Math.cos(a),R+r*Math.sin(a),s*z]; };
      for(let i=0;i<n;i++){ for(const [r0,r1,z0,z1] of [[.6,.6,.82,1.255],[.67,.67,.82,1.255],[.6,.67,1.255,1.255],[.6,.67,.82,.82]]){ const a=P(i,r0,z0),b=P(i+1,r0,z0),c=P(i+1,r1,z1),d=P(i,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } } add(geo(o),blk,0,0,0,cab); }
    BZ(s,5.16,5.44,.6,1.14,.9,1.22,blk,cab,.03); BZ(s,5.38,5.41,.2,.75,.86,1.22,mats.rubber,cab,0);
    // tall mirrors carried forward of the pillars on looped arms
    { const mx=7.42, mz=1.38; [2.14,2.9].forEach(y=>rod([7.3-(y-2.1)*.16,y,s*(wAt(y)-.06)],[mx,y+.02,s*mz],.018,blk,cab,6)); rod([mx,2.12,s*mz],[mx,2.94,s*mz],.018,blk,cab,6); BZ(s,mx-.04,mx+.08,2.42,2.88,1.29,1.49,blk,cab,.03); BZ(s,mx-.052,mx-.038,2.46,2.84,1.31,1.47,glass,cab,0); BZ(s,mx-.04,mx+.08,2.15,2.38,1.3,1.48,blk,cab,.03); BZ(s,mx-.052,mx-.038,2.18,2.35,1.32,1.46,glass,cab,0); }
    if(s<0){ rod([7.24,2.98,s*.92],[7.62,2.9,s*1.0],.014,blk,cab,6); rod([7.62,2.9,s*1.0],[7.64,2.76,s*1.0],.014,blk,cab,6); const m=add(new THREE.SphereGeometry(.13,16,8,0,2*PI,0,PI/2),blk,7.64,2.72,s*1.0,cab); m.scale.set(.8,.5,1.1); zc(.001,.001,7.64,2.72,s*1.0,blk,cab,4); add(cyl(.1,.1,.012,18),glass,7.64,2.716,s*1.0,cab); }
    // side fairing fin behind the cab
    { const p=[[5.15,1.2],[5.15,3.7],[4.86,3.55],[4.78,1.2]].map(q=>[q[0],q[1],s*(Math.min(1.2,wAt(q[1]))-.04)]), q2=p.map(q=>[q[0],q[1],q[2]-s*.04]), o=[]; Q(o,...p); Q(o,p[3],p[2],p[1],p[0]); Q(o,...q2); Q(o,q2[3],q2[2],q2[1],q2[0]); for(let i=0;i<4;i++){ const j=(i+1)%4; Q(o,p[i],p[j],q2[j],q2[i]); Q(o,q2[i],q2[j],p[j],p[i]); } add(geo(o),body,0,0,0,cab); rod([4.95,2.8,s*1.13],[5.16,2.8,s*.95],.015,steel,cab,6); rod([4.9,1.6,s*1.16],[5.16,1.6,s*.95],.015,steel,cab,6); }
    // drive wheel guard, flap, rear lamps, reflector
    { const o=[],n=10,P=(k,r,z)=>{ const a=(16+148*k/n)*PI/180; return [RA+r*Math.cos(a),R+r*Math.sin(a),s*z]; };
      for(let k=0;k<n;k++) for(const [r0,r1,z0,z1] of [[.585,.585,.6,1.25],[.612,.612,.6,1.25],[.56,.612,1.25,1.25],[.585,.612,.6,.6]]){ const a=P(k,r0,z0),b=P(k+1,r0,z0),c=P(k+1,r1,z1),d=P(k,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } add(geo(o),blk,0,0,0,cab); rod([RA,1.1,s*.42],[RA,1.1,s*1.15],.02,steel,cab,6); }
    BZ(s,2.25,2.28,.22,.86,.64,1.24,mats.rubber,cab,0); BZ(s,2.24,2.29,.8,.86,.4,1.24,steel,cab,0); BZ(s,2.235,2.25,.27,.33,.68,1.2,pale,cab,0); BZ(s,1.72,1.8,.86,1.0,.5,.98,blk,cab,.01); BZ(s,1.74,1.8,.88,.98,.4,.55,steel,cab,0); [.55,.69,.83].forEach((z,i)=>BZ(s,1.705,1.725,.88,.98,z,z+.12,i===2?amber:redL,cab,0));
  });
  // left: aluminium fuel tank with a tread step; right: silencer box, urea tank, battery box
  { const s=-1, z=-.86, T=(r,l,x,m)=>add(box(l,2*r,.66*r/.33,.09),m,x,.74,z,cab); T(.32,1.12,4.2,alu); [3.86,4.54].forEach(x=>{ T(.33,.05,x,steel); BZ(s,x-.03,x+.03,.95,1.02,.42,.7,steel,cab,0); }); T(.3,1.16,4.2,chrome); add(cyl(.06,.06,.06,12),blk,4.58,1.08,-.95,cab); BZ(s,3.7,4.7,1.055,1.075,.7,1.05,steel,cab,0); for(let i=0;i<6;i++) BZ(s,3.75+i*.16,3.82+i*.16,1.07,1.085,.72,1.03,alu,cab,0);
    B(4.28,4.94,.5,1.02,.5,1.16,alu,cab,.05); [4.4,4.55,4.7,4.85].forEach(x=>B(x-.01,x+.01,.56,.96,1.155,1.17,steel,cab,0)); B(3.68,4.2,.52,.98,.43,1.14,plast,cab,.04); add(cyl(.05,.05,.05,12),M(0x3a5f86),3.95,1.0,.95,cab); B(3.74,4.14,.7,.72,1.13,1.15,blk,cab,0); xc(.05,.3,5.05,.7,.7,steel,cab,10); }
  // behind the cab: upright intake duct, air cleaner, catwalk, air tanks, hose stand with coiled lines
  B(4.78,5.1,1.2,3.1,.62,1.0,plast,cab,.05); B(4.765,4.785,2.5,3.0,.66,.96,blk,cab,0); for(let i=0;i<6;i++) B(4.75,4.77,2.54+i*.07,2.57+i*.07,.67,.95,plast,cab,0); add(cyl(.18,.18,.6,18),plast,4.92,1.38,.4,cab); add(cyl(.19,.19,.04,18),steel,4.92,1.56,.4,cab); B(4.72,5.12,1.05,1.12,-.6,.7,steel,cab,0);
  B(3.6,4.72,1.085,1.11,-.6,.6,alu,cab,0); for(let i=0;i<9;i++) B(3.65+i*.12,3.7+i*.12,1.108,1.122,-.56,.56,steel,cab,0); [-.2,.2].forEach(z=>xc(.12,.7,4.1,.86,z,plast,cab,14)); B(5.0,5.15,1.25,1.55,-.7,-.3,steel,cab,.02);
  rod([4.68,1.1,-.3],[4.68,2.1,-.3],.025,steel,cab,6); rod([4.68,1.1,.3],[4.68,2.1,.3],.025,steel,cab,6); rod([4.68,2.1,-.32],[4.68,2.1,.32],.025,steel,cab,6);
  [[-.22,mats.red],[0,blk],[.22,plateY]].forEach(([z,m])=>{ const c=[]; for(let i=0;i<=60;i++){ const t=i/60,a=t*14*PI,r=.045*Math.min(1,8*t,8*(1-t)); c.push(new THREE.Vector3(4.68-.6*t,2.06-.63*t-.28*Math.sin(t*PI)+r*Math.cos(a),z+r*Math.sin(a))); } add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(c),110,.012,5),m,0,0,0,cab); });
  // fifth wheel
  { const D=.35; B(2.15+D,3.1+D,1.085,1.13,-.46,.46,steel,cab,.01); both(s=>BZ(s,2.45+D,2.95+D,1.12,1.2,.3,.4,steel,cab,.01)); K.plate([[3.1,-.3],[3.1,.3],[2.95,.44],[2.4,.44],[2.1,.3],[2.05,.12],[2.6,.06],[2.6,-.06],[2.05,-.12],[2.1,-.3],[2.4,-.44],[2.95,-.44]].map(([x,z])=>[x+D,z]),1.19,1.255,blk,cab,.01); }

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
  B(2.3,3.6,1.255,1.275,-.55,.55,steel,trailer,0); add(cyl(.045,.045,.1,12),chrome,3.05,1.21,0,trailer);
  const bolster=(x,w=.2)=>{ B(x-w/2,x+w/2,1.3,1.49,-1.2,1.2,chas,trailer,.01); both(s=>{ add(cyl(.045,.06,.09,10),steel,x,1.52,s*1.13,trailer); BZ(s,x-.09,x+.09,1.27,1.5,1.05,1.215,steel,trailer,.01); rod([x+.1,1.36,s*1.12],[x+.22,1.33,s*1.19],.012,mats.red,trailer,5); }); };
  [X1-.11,-2.2,X0+.11].forEach(x=>bolster(x));
  [1.0,-.6,-5.2].forEach(x=>{ B(x-.05,x+.05,1.33,1.47,-1.18,1.18,chas,trailer,0); });
  // front headboard plate with sockets and lamps
  B(X1-.0,X1+.05,1.28,1.5,-.95,.95,chas,trailer,.01); [-.2,0,.2].forEach(z=>zc(.035,.03,X1+.05,1.4,z,steel,trailer,10)); both(s=>BZ(s,X1+.04,X1+.07,1.38,1.44,.8,.92,pale,trailer,0));
  B(4.0,4.1,1.38,1.46,-.3,.3,steel,trailer,.01);
  // tri-axle bogie with leaf springs and equalisers, brake chambers
  const AX=[-4.35,-5.68,-7.01]; AX.forEach(x=>{ axle(x,trailer); both(s=>{ wheel(x,s,true,trailer); for(let i=0;i<4;i++) BZ(s,x-.52+i*.1,x+.52-i*.1,.62+i*.03,.645+i*.03,.46,.54,steel,trailer,0); BZ(s,x-.08,x+.08,.5,.76,.45,.55,frameM,trailer,.01); const c=add(cyl(.09,.09,.18,12),frameM,x+.17,.6,s*.3,trailer); c.rotation.z=PI/2; }); });
  [-3.69,-5.015,-6.345,-7.67].forEach(x=>both(s=>{ BZ(s,x-.07,x+.07,.62,1.08,.45,.55,chasD,trailer,.01); zc(.04,.14,x,.7,s*.5,steel,trailer,8); }));
  both(s=>{ // long mudguard plates above the bogie
    AX.forEach((x,i)=>{ const o=[],n=7,P=(k,r,z)=>{ const a=(28+124*k/n)*PI/180; return [x+r*1.02*Math.cos(a),R+r*Math.sin(a),s*z]; }; for(let k=0;k<n;k++) for(const [r0,r1,z0,z1] of [[.575,.575,.62,1.24],[.6,.6,.62,1.24],[.56,.6,1.24,1.24]]){ const a=P(k,r0,z0),b=P(k+1,r0,z0),c=P(k+1,r1,z1),d=P(k,r1,z1); Q(o,a,b,c,d); Q(o,d,c,b,a); } add(geo(o),blk,0,0,0,trailer); rod([x,1.105,s*.5],[x,1.105,s*1.15],.018,steel,trailer,6); });
    // landing legs
    const lz=s*.72, lx=.0; B(lx-.08,lx+.08,.72,1.44,lz-.08,lz+.08,chasD,trailer,.01); B(lx-.06,lx+.06,.4,.76,lz-.06,lz+.06,alu,trailer,.01); B(lx-.17,lx+.17,.34,.41,lz-.14,lz+.14,steel,trailer,.01); rod([lx,.95,lz],[lx-.75,1.3,s*.52],.025,steel,trailer,6);
    // side guards: two rails, three aluminium planks
    [.45,.68,.91].forEach(y=>BZ(s,-3.5,-.5,y,y+.11,1.17,1.205,alu,trailer,.005)); [-3.3,-2.1,-.75].forEach(x=>BZ(s,x-.05,x+.05,.7,.76,1.2,1.215,amber,trailer,0));
    [-3.1,-1.9,-.7].forEach(x=>{ BZ(s,x-.03,x+.03,.45,1.42,1.12,1.18,chasD,trailer,0); BZ(s,x-.03,x+.03,1.36,1.42,.5,1.18,chasD,trailer,0); });
    for(let i=0;i<4;i++){ const x=-7.7+i*3.1; if(i) BZ(s,x-.05,x+.05,1.36,1.42,1.17,1.225,amber,trailer,0); BZ(s,x-.03,x+.03,1.38,1.42,.5,1.18,chasD,trailer,0); }
    [-3.1,-1.9,-.7].forEach(x=>BZ(s,x-.05,x+.05,1.36,1.42,1.18,1.2,amber,trailer,0));
    // rear lamp boxes, flaps
    BZ(s,X0-.03,X0+.06,1.02,1.2,.55,1.18,blk,trailer,.01); [[.6,redL],[.76,redL],[.92,amber],[1.06,pale]].forEach(([z,m])=>BZ(s,X0-.045,X0-.025,1.05,1.17,z,z+.11,m,trailer,0)); BZ(s,X0+.0,X0+.05,1.18,1.32,.8,.9,steel,trailer,0);
    BZ(s,-7.79,-7.76,.2,1.0,.62,1.24,mats.rubber,trailer,0); BZ(s,-7.805,-7.79,.26,.32,.68,1.18,pale,trailer,0); BZ(s,-7.79,-7.74,.98,1.04,.5,1.2,steel,trailer,0);
    BZ(s,X0+.08,X0+.16,.5,1.15,.58,.66,chasD,trailer,0);
  });
  rod([.0,.88,-.72],[.0,.88,.72],.03,steel,trailer,8); rod([.0,1.1,.75],[.0,1.1,1.1],.016,alu,trailer,6); rod([.0,1.1,1.1],[.0,.85,1.1],.016,alu,trailer,6);
  B(X0,X0+.1,.46,.6,-1.18,1.18,steel,trailer,.01); both(s=>{ BZ(s,X0-.014,X0+.01,.78,.92,.42,1.1,plateY,trailer,0); for(let i=0;i<4;i++) BZ(s,X0-.02,X0-.01,.79,.91,.47+i*.165,.54+i*.165,mats.red,trailer,0); BZ(s,X0,X0+.04,.58,1.05,.7,.76,chasD,trailer,0); }); B(X0-.02,X0+.01,1.05,1.19,-.22,.22,plateG,trailer,0); for(let i=0;i<4;i++) B(X0-.026,X0-.018,1.08,1.14,-.15+i*.09,-.1+i*.09,pale,trailer,0); B(X0,X0+.06,1.04,1.24,-.3,.3,chasD,trailer,0);
  // under-chassis kit: two spare wheels, tool box, water tank for the brakes, air tanks, brake hoses
  [-.95,-2.15].forEach(x=>{ add(tyreG,mats.rubber,x,.72,0,trailer).rotation.x=PI/2; add(cyl(.27,.27,.12,18),rim,x,.72,0,trailer); [-.3,.3].forEach(d=>B(x+d-.02,x+d+.02,.56,.6,-.55,.55,steel,trailer,0)); [-.3,.3].forEach(d=>both(s=>BZ(s,x+d-.02,x+d+.02,.56,.96,.5,.55,steel,trailer,0))); });
  B(.45,.95,.72,1.22,.62,1.14,chasD,trailer,.02); B(.47,.93,.78,1.16,1.135,1.15,chas,trailer,0); B(.65,.75,.95,1.0,1.15,1.17,steel,trailer,0); B(.5,.9,1.2,1.4,.5,.75,steel,trailer,.01);
  { const t=add(cyl(.24,.24,.9,18),pale,.55,.95,-.86,trailer); t.rotation.z=PI/2; [.25,.85].forEach(x=>{ const r=add(cyl(.248,.248,.04,18),steel,x,.95,-.86,trailer); r.rotation.z=PI/2; B(x-.025,x+.025,1.1,1.42,-.9,-.5,steel,trailer,0); }); }
  [-2.95].forEach(x=>{ const t=add(cyl(.13,.13,.7,14),frameM,x,1.05,0,trailer); t.rotation.x=PI/2; }); chain([[3.95,1.36,.1],[1,1.34,.12],[.2,1.12,.12],[-3,1.15,.12],[-7,1.2,.12]],.014,blk,trailer,5); chain([[3.9,1.36,-.1],[1,1.34,-.12],[.2,1.12,-.12],[-7,1.2,-.12]],.014,mats.red,trailer,5);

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
  B(cx-1.4,cx+1.4,y0+H-.07,y0+H-.022,-W/2+.2,W/2-.2,team,cargo,0); // roof panel, visible from above
  both(s=>{ // doors: leaves, corrugation, four lock rods with cams and handles, hinges, vents
    BZ(s,X0+.03,X0+.07,y0+.13,y0+H-.12,.012,W/2-.13,con,cargo,.005); for(let i=0;i<4;i++) BZ(s,X0+.015,X0+.035,y0+.25+i*.56,y0+.6+i*.56,.06,W/2-.18,conD,cargo,0);
    [.28,.82].forEach(z=>{ rod([X0-.02,y0+.06,s*z],[X0-.02,y0+H-.06,s*z],.018,alu,cargo,8); [.08,.5,1.25,2.0,2.5].forEach(d=>BZ(s,X0-.035,X0+.03,y0+d-.03,y0+d+.03,z-.045,z+.045,steel,cargo,0)); BZ(s,X0-.045,X0-.02,y0+.95,y0+.985,z,z+.4,alu,cargo,0); });
    [.35,.95,1.6,2.2].forEach(d=>BZ(s,X0-.0,X0+.06,y0+d,y0+d+.12,W/2-.17,W/2-.06,steel,cargo,0)); BZ(s,cx+L*.38,cx+L*.38+.25,y0+H-.32,y0+H-.2,W/2-.045,W/2+.002,conD,cargo,0); });
  // ---- lettering: generic, painted strokes (a place name, "East Sea" region, and a box number) ----
  const GL={ to:[[.08,.86,.92,.86],[.5,1,.5,0],[.22,.71,.78,.71],[.22,.71,.22,.36],[.78,.71,.78,.36],[.22,.535,.78,.535],[.22,.36,.78,.36],[.46,.33,.06,.06],[.54,.33,.94,.06]],
    kai:[[.07,.95,.2,.84],[.02,.66,.16,.55],[.03,.04,.22,.36],[.46,1,.3,.76],[.4,.88,.96,.88],[.42,.7,.36,.12],[.42,.7,.88,.7],[.88,.7,.82,.0],[.82,.0,.72,.03],[.26,.41,.99,.41],[.36,.12,.96,.12],[.64,.63,.61,.5],[.61,.32,.58,.2]],
    '0':[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0]],'1':[[.3,0,.3,1]],'2':[[0,1,.6,1],[.6,1,.6,.5],[.6,.5,0,.5],[0,.5,0,0],[0,0,.6,0]],'4':[[0,1,0,.45],[0,.45,.6,.45],[.6,1,.6,0]],'5':[[.6,1,0,1],[0,1,0,.5],[0,.5,.6,.5],[.6,.5,.6,0],[.6,0,0,0]],'6':[[.6,1,0,1],[0,1,0,0],[0,0,.6,0],[.6,0,.6,.5],[.6,.5,0,.5]],'7':[[0,1,.6,1],[.6,1,.25,0]],'8':[[0,0,0,1],[0,1,.6,1],[.6,1,.6,0],[.6,0,0,0],[0,.5,.6,.5]],'3':[[0,1,.6,1],[.6,1,.6,0],[0,.5,.6,.5],[0,0,.6,0]] };
  function write(chars,x,y,h,w,adv,put){ const out=[]; chars.forEach((c,i)=>GL[c].forEach(q=>{ const a=[x+i*adv+q[0]*h,y+q[1]*h], b=[x+i*adv+q[2]*h,y+q[3]*h]; out.push([a,b]); })); out.forEach(([a,b])=>put(a,b,w)); }
  both(s=>{ const put=(a,b,w)=>{ const d=Math.hypot(b[0]-a[0],b[1]-a[1])+w*.8, m=add(new THREE.BoxGeometry(d,w,.012),pale,cx+s*(a[0]+b[0])/2,(a[1]+b[1])/2,s*(W/2-.018),cargo); m.rotation.z=s*Math.atan2(b[1]-a[1],b[0]-a[0]); };
    write(['to','kai'],-5.1,y0+.95,1.1,.08,1.42,put); write([...'7318046'],3.55,y0+2.02,.2,.028,.19,put); write([...'4510'],3.55,y0+1.7,.2,.028,.19,put); });
  { const put=(a,b,w)=>{ const d=Math.hypot(b[0]-a[0],b[1]-a[1])+w*.8, m=add(new THREE.BoxGeometry(.012,w,d),pale,X0+.008,(a[1]+b[1])/2,(a[0]+b[0])/2,cargo); m.rotation.x=-Math.atan2(b[1]-a[1],b[0]-a[0]); }; write([...'7318046'],-.0+.12,y0+2.2,.13,.02,.125,put); }
}});
