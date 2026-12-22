registerVehicle({ id:'office-classical', name:'Bank & Trust Headquarters', nation:'United States', role:'Large office: limestone colonnade on all sides under a copper mansard roof', build(K){
  const {THREE, add, box, cyl, extrude, frustum, group, paint, M, mats} = K;
  // ---------- materials ----------
  const lime=paint(0xe6dac0), lime2=paint(0xd6c8aa), lime3=paint(0xbfb193), wallS=paint(0xcdbd9c), gran=paint(0x8d8a84), copper=paint(0x58a88d), copper2=paint(0x468f78), copperD=paint(0x357262),
    bronze=paint(0x6b4f2c), gold=M(0xe2b13c,{roughness:.45,metalness:.25}), roofG=paint(0xa9a69c), metal=paint(0xb4b7b6),
    glassA=M(0x2b6680,{roughness:.3}), glassB=M(0x1f4f66,{roughness:.3}), glassC=M(0x4d93a8,{roughness:.25}), lit=M(0xffdf9c,{emissive:0x5a3c10}), white=paint(0xf6f2e8);
  let sd=5; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647;
  const cache={}, bx=(w,h,d,b=.03)=>{ const k=[w,h,d,b].map(v=>v.toFixed(3)).join(); return cache[k]||(cache[k]=box(w,h,d,b)); };
  const put=(w,h,d,m,x,y,z,p,b)=>add(bx(w,h,d,b),m,x,y,z,p);
  const between=(x0,x1,y0,y1,z0,z1,m,b)=>put(x1-x0,y1-y0,z1-z0,m,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,undefined,b);
  // main block: centre cx, half sizes HX, HZ measured to the entablature face
  const cx=-1.65, HX=15.45, HZ=17.1, P=2.5, CT=18.5, FR=20.0, CO=22.0, AT=23.1, MB=27.4, MT=33.4, INS=4.6;
  const slab=(o,y0,y1,m,b)=>between(cx-HX-o,cx+HX+o,y0,y1,-HZ-o,HZ+o,m,b);       // ring-like slab offset o from the entablature face
  // ---------- pad, podium, grand stair ----------
  between(-18,18,0,.3,-18,18,paint(0xc9c3b4),.05);
  const SW=8.9, PX=17.7;
  between(-17.75,14,.3,.8,-17.6,17.6,gran); between(-17.65,14,.8,2.25,-17.45,17.45,lime2); between(-17.8,14,2.22,P,-17.65,17.65,lime);
  for(const e of [-1,1]){ const a=e<0?-17.6:SW, b=e<0?-SW:17.6; between(13.9,PX+.05,.3,.8,a,b,gran); between(13.9,PX-.05,.8,2.25,a+.1,b-.1,lime2); between(13.9,PX+.1,2.22,P,a,b,lime); }
  for(let i=0;i<13;i++) between(13.8,PX-.05-i*.285,.3+i*.169,.3+(i+1)*.169+(i===12?.003:0),-SW,SW,i%2?lime:white,.015);
  for(const z of [-3.6,3.6]){ for(let i=0;i<5;i++) put(.07,.95,.07,bronze,17.3-i*.8,.85+i*.48,z); const r=put(3.85,.08,.09,bronze,15.7,2.3,z,undefined,0); r.rotation.z=-.535; }
  // ---------- core walls ----------
  slab(-3.6,P-.1,CT+.2,wallS); slab(0,CT,CT+.55,lime); slab(.12,CT+.55,CT+1.15,lime); slab(.24,CT+1.15,FR,lime2); slab(0,FR,CO,lime);
  slab(.3,CO,CO+.25,lime2); slab(.75,CO+.5,CO+.85,lime); slab(.62,CO+.22,CO+.5,lime3); slab(.6,CO+.85,AT,lime2);
  slab(-2.3,AT-.05,MB-.5,lime2); slab(-2.0,AT,AT+.4,lime3); slab(-1.9,MB-.62,MB-.3,lime); slab(-1.55,MB-.3,MB,lime2);
  // ---------- column parts ----------
  const flute=(()=>{ const s=new THREE.Shape(), n=16; for(let i=0;i<n;i++) for(const [d,r] of [[0,.95],[.62,.95],[.81,.83]]){ const a=(i+d)/n*Math.PI*2, x=Math.cos(a)*r, y=Math.sin(a)*r; (i||d)?s.lineTo(x,y):s.moveTo(x,y); }
    const g=new THREE.ExtrudeGeometry(s,{depth:13.6,bevelEnabled:false}); g.rotateX(-Math.PI/2);
    const p=g.attributes.position; for(let i=0;i<p.count;i++){ const k=1-.13*Math.pow(Math.max(0,p.getY(i)/13.6),1.6); p.setX(i,p.getX(i)*k); p.setZ(i,p.getZ(i)*k); } g.computeVertexNormals(); return g; })();
  const tor1=cyl(1.12,1.22,.34,20), tor2=cyl(1.0,1.1,.26,20), neck=cyl(.93,.86,.3,18), ech=cyl(1.12,.9,.34,18), vol=cyl(.5,.5,2.1,14), eye=cyl(.17,.17,2.2,10);
  const column=(g,x,z)=>{ put(2.5,.45,2.5,lime2,x,P+.22,z,g); add(tor1,lime,x,P+.6,z,g); add(tor2,white,x,P+.88,z,g); add(flute,lime,x,P+1,z,g);
    add(neck,white,x,CT-1.4,z,g); add(ech,lime,x,CT-1.1,z,g); put(2.2,.34,1.9,white,x,CT-.62,z,g); put(2.4,.26,2.4,lime,x,CT-.16,z,g);
    for(const e of [-1,1]){ add(vol,lime,x+e*.98,CT-.85,z,g).rotation.x=Math.PI/2; add(eye,gold,x+e*.98,CT-.85,z,g).rotation.x=Math.PI/2; } };
  // ---------- block lettering ----------
  const F={B:'1111010001111101000111110',A:'0111010001111111000110001',N:'1000111001101011001110001',K:'1000110010111001001010001','&':'0110010010011011001001101',T:'1111100100001000010000100',R:'1111010001111101001010001',U:'1000110001100011000101110',S:'0111110000011100000111110'};
  const letters=(g,str,u,y,z,m)=>{ const w=u*6, x0=-(str.length*w-u)/2; [...str].forEach((c,k)=>{ const f=F[c]; if(!f) return; for(let r=0;r<5;r++){ let i=0; while(i<5){ if(f[r*5+i]!=='1'){ i++; continue; } let j=i; while(j<5&&f[r*5+j]==='1') j++; put((j-i)*u,u*1.02,.18,m,x0+k*w+(i+j)/2*u,y+(2-r)*u,z,g,0); i=j; } } }); };
  // ---------- four sides ----------
  const slope=Math.atan2(INS,MT-MB), SL=Math.hypot(INS,MT-MB), rib=cyl(.07,.07,1,6);
  const half=new THREE.CylinderGeometry(1.25,1.25,2.9,14,1,false,-Math.PI/2,Math.PI); half.rotateX(-Math.PI/2); 
  const halfW=new THREE.CylinderGeometry(.85,.85,.1,12,1,false,-Math.PI/2,Math.PI); halfW.rotateX(-Math.PI/2);
  const bal=cyl(.1,.13,.62,6);
  const balus=(g,x0,x1,y,z)=>{ const L=x1-x0, n=Math.max(1,Math.round(L/3.5)); put(L,.14,.36,lime2,(x0+x1)/2,y+.07,z,g); put(L,.16,.4,lime,(x0+x1)/2,y+.84,z,g);
    for(let i=0;i<=n;i++) put(.5,1.05,.5,lime,x0+L*i/n,y+.52,z,g); for(let i=0;i<n;i++){ const w=L/n-.6, k=Math.round(w/.55); for(let j=0;j<k;j++) add(bal,white,x0+L*i/n+.3+w*(j+.5)/k,y+.45,z,g); } };
  [['F',cx+HX,0,Math.PI/2,2*HZ,9],['R',cx-HX,0,-Math.PI/2,2*HZ,9],['P',cx,HZ,0,2*HX,8],['N',cx,-HZ,Math.PI,2*HX,8]].forEach(([id,X,Z,ry,L,nb])=>{
    const g=group(X,0,Z); g.rotation.y=ry; const front=id==='F', end=front||id==='R', CL=L-3, bw=CL/nb;
    for(let i=0;i<=nb;i++) if(end||(i>0&&i<nb)) column(g,-CL/2+i*bw,-1.5);
    // window bays behind the columns
    for(let i=0;i<nb;i++){ const x=-CL/2+(i+.5)*bw, w=1.9, door=front&&i>=3&&i<=5, zf=-3.6;
      if(Math.abs(x)>L/2-3.5) continue;
      for(const e of [-1,1]) put(.32,15,.3,lime,x+e*(w/2+.16),P+7.6,zf+.1,g); put(w+1,.4,.55,lime,x,P+15.2,zf+.2,g);
      for(let f=0;f<4;f++){ if(door&&f===0) continue; const y=P+.55+f*3.65, m=rnd()>.8?lit:rnd()>.5?glassA:glassB;
        put(w,2.75,.12,m,x,y+1.5,zf+.05,g); put(.1,2.75,.14,bronze,x,y+1.5,zf+.13,g,0); put(w,.1,.14,bronze,x,y+2.1,zf+.13,g,0);
        put(w,.82,.2,copperD,x,y+3.28,zf+.08,g); put(w-.7,.42,.1,gold,x,y+3.28,zf+.2,g); }
      if(door){ put(w+.9,3.9,.35,bronze,x,P+1.95,zf+.12,g); for(const e of [-1,1]){ put(.95,3.2,.16,copperD,x+e*.5,P+1.62,zf+.32,g); for(let k=0;k<3;k++) put(.65,.8,.08,gold,x+e*.5,P+.62+k*1.02,zf+.42,g); } put(w+.6,.3,.9,lime,x,P+3.95,zf+.4,g); }
      else put(w+.9,.5,.5,lime2,x,P+.25,zf+.2,g);
    }
    // frieze: team panels between triglyphs, dentils under the cornice
    const PW=11.2, nm=end?12:11, mw=(L-.5)/nm;
    for(let i=0;i<nm;i++){ const x=-L/2+.25+mw*(i+.5); if(front&&Math.abs(x)<PW) continue; put(mw-.95,1.5,.14,mats.team,x,FR+1,.06,g); put(1.0,1.0,.1,gold,x,FR+1,.15,g).rotation.z=Math.PI/4; }
    for(let i=0;i<=nm;i++){ const x=-L/2+.4+(L-.8)*i/nm; if(front&&Math.abs(x)<PW) continue; for(const d of [-.25,0,.25]) put(.18,1.8,.16,white,x+d,FR+1,.08,g); }
    if(front){ put(2*PW,1.85,.5,mats.team,0,FR+1,.1,g); letters(g,'BANK & TRUST',.285,FR+1,.42,white); }
    const nd=Math.round(L/.8); for(let i=0;i<nd;i++) put(.42,.32,.4,white,-L/2+(i+.5)*L/nd,CO+.36,.5,g,0);
    // balustrade on the cornice
    const bz=.3; if(front) for(const e of [-1,1]) balus(g,e<0?-L/2:PW+1.2,e<0?-PW-1.2:L/2,AT,bz); else balus(g,-L/2-.3,L/2+.3,AT,bz);
    // attic storey
    const AL=L-4.6, na=end?10:9;
    for(let i=0;i<na;i++){ const x=-AL/2+AL*(i+.5)/na; if(front&&Math.abs(x)<9.8) continue; put(1.9,2.2,.2,lime,x,AT+1.95,-2.28,g); put(1.4,1.7,.14,rnd()>.75?lit:glassA,x,AT+1.95,-2.2,g); put(.1,1.7,.12,bronze,x,AT+1.95,-2.12,g,0); put(1.4,.1,.12,bronze,x,AT+1.95,-2.12,g,0); put(2.1,.2,.5,white,x,AT+.8,-2.1,g); }
    for(let i=0;i<=na;i++){ const x=-AL/2+AL*i/na; if(front&&Math.abs(x)<9.8) continue; put(.7,3.3,.3,lime,x,AT+1.8,-2.2,g); }
    // mansard: standing seams, team band, dormers
    const mz=t=>-2-INS*t, my=t=>MB+(MT-MB)*t, ML=L-4, m0=group(0,MB,-2,g); m0.rotation.x=-slope;       // m0: y runs up the slope
    const ns=Math.round(ML/1.15);
    for(let i=1;i<ns;i++){ const x=-ML/2+ML*i/ns, t=Math.min(1,(ML/2-Math.abs(x))/INS), l=SL*t; if(l<.7) continue; put(.12,l-.05,.2,copper2,x,l/2,.02,m0,0); }
    for(const [a,b,m,h] of [[.70,.93,mats.team,.2]]){ const y0=SL*a,y1=SL*b, w0=ML-2*INS*b-.5, n=Math.round(w0/2.3); for(let i=0;i<n;i++) put(w0/n-.14,y1-y0,h,m,-w0/2+w0*(i+.5)/n,(y0+y1)/2,.09,m0); }
    put(ML-2*INS*.64,.18,.3,copperD,0,SL*.655,.08,m0);
    const dn=end?6:5; for(let i=0;i<dn;i++){ const x=(i-(dn-1)/2)*(end?4.5:4.7), d=group(x,MB,-2,g);
      put(2.2,2.3,2.7,lime,0,1.2,-1.45,d); put(1.7,1.9,.12,rnd()>.7?lit:glassA,0,1.25,-.06,d); put(.1,1.9,.12,white,0,1.25,.02,d,0); put(1.7,.1,.12,white,0,1.5,.02,d,0); put(2.5,.22,2.9,white,0,2.4,-1.4,d);
      add(half,copper2,0,2.5,-1.4,d); add(halfW,lime,0,2.5,.09,d); put(.34,.34,.12,gold,0,2.95,.16,d).rotation.z=Math.PI/4; put(2,.18,.4,white,0,.2,.02,d); }
    // crest rail round the flat top
    const TL=ML-2*INS; put(TL+.5,.4,.5,copperD,0,MT+.1,mz(1),g); const nc=Math.round(TL/.8); for(let i=0;i<nc;i++){ const x=-TL/2+TL*(i+.5)/nc; put(.12,.7,.12,gold,x,MT+.6,mz(1),g,0); put(.26,.26,.1,gold,x,MT+1.02,mz(1),g,0).rotation.z=Math.PI/4; } put(TL,.09,.1,copperD,0,MT+.75,mz(1),g,0);
    // basement windows
    if(!front) for(let i=0;i<nb;i++){ const x=-CL/2+(i+.5)*bw, z=id==='R'?.26:.36; put(1.7,.95,.16,gran,x,1.5,z,g); put(1.4,.7,.12,glassB,x,1.5,z+.07,g); for(const e of [-.45,0,.45]) put(.06,.7,.08,bronze,x+e,1.5,z+.14,g,0); }
  });
  // mansard body and hips
  const rect=o=>[[cx-HX+o,-HZ+o],[cx+HX-o,-HZ+o],[cx+HX-o,HZ-o],[cx-HX+o,HZ-o]];
  frustum(rect(2),rect(2+INS),MB-.02,MT,copper);
  for(const a of [-1,1]) for(const b of [-1,1]){ const p=new THREE.Vector3(cx+a*(HX-2),MB,b*(HZ-2)), q=new THREE.Vector3(cx+a*(HX-2-INS),MT,b*(HZ-2-INS)), d=q.clone().sub(p);
    const h=add(cyl(.2,.2,d.length(),8),copperD,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2); h.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),d.normalize());
    // corner urns on the cornice
    const ux=cx+a*(HX+.1), uz=b*(HZ+.1); put(1.3,1.5,1.3,lime,ux,AT+.75,uz); put(1.5,.2,1.5,white,ux,AT+1.55,uz); add(cyl(.2,.35,.35,10),gold,ux,AT+1.8,uz); add(cyl(.62,.22,.8,12),gold,ux,AT+2.35,uz); add(cyl(.2,.68,.35,12),gold,ux,AT+2.9,uz); add(new THREE.SphereGeometry(.2,8,6),gold,ux,AT+3.15,uz);
    // crest finials
    add(cyl(.12,.24,1.6,8),copperD,q.x,MT+.8,q.z); add(new THREE.SphereGeometry(.32,10,8),gold,q.x,MT+1.75,q.z);
  }
  // ---------- front pediment ----------
  { const g=group(cx+HX,AT-.15,0); g.rotation.y=Math.PI/2; const W=11.9, H=5.4, a=Math.atan2(H,W), Ls=Math.hypot(W,H);
    const tri=k=>[[-W*k,0],[W*k,0],[0,H*k]];
    extrude(tri(.97),5.2,lime2,-2.0,g);
    put(2*W+.6,.4,1.5,lime,0,.15,.25,g);
    for(const e of [-1,1]){ const r=group(e*W/2,H/2,0,g); r.rotation.z=-e*a; put(Ls+.5,.55,1.6,lime,0,.12,.35,r); put(Ls+.35,.3,6.4,copper,e*-.02,.5,-1.95,r); put(Ls+.3,.24,.3,white,0,-.25,.72,r);
      for(let i=0;i<12;i++) put(.14,.14,6.3,copper2,-Ls/2+.5+i*(Ls-.8)/11,.7,-1.95,r,0);
      for(let i=0;i<16;i++) put(.34,.26,.3,lime,-Ls/2+.9+i*(Ls-1.8)/15,-.34,.95,r,0);
      put(1.1,1.1,1.1,lime,e*W,.75,.4,g); add(cyl(.5,.2,.7,12),gold,e*W,1.65,.4,g); add(cyl(.15,.5,.35,12),gold,e*W,2.15,.4,g); }
    put(.5,.5,6.4,copperD,0,H+.55,-1.95,g); put(1.4,1,1.2,lime,0,H+.75,.4,g); add(new THREE.SphereGeometry(.55,14,10),gold,0,H+1.65,.4,g); 
    // gold coin medallion with a dollar sign
    const disc=(r,h,m,z)=>{ add(cyl(r,r,h,32),m,0,2.15,z,g).rotation.x=Math.PI/2; }; disc(1.75,.4,gold,.65); disc(1.45,.12,mats.team,.86);
    for(const [w,x,y] of [[1.1,0,.8],[1.1,0,0],[1.1,0,-.8]]) put(w,.26,.16,gold,x,2.15+y,.97,g); put(.26,.9,.16,gold,-.45,2.55,.97,g); put(.26,.9,.16,gold,.45,1.75,.97,g); put(.2,2.3,.14,gold,0,2.15,.99,g);
    for(const e of [-1,1]) for(let i=0;i<3;i++){ const h=1.9-i*.55; put(1.35,h,.25,white,e*(3+i*1.75),.35+h/2,.68,g); put(.85,h-.45,.1,lime3,e*(3+i*1.75),.35+h/2,.82,g); }
  }
  // ---------- flat top: glazed banking-hall lantern, plant ----------
  { const x0=cx-HX+2+INS, x1=cx+HX-2-INS, z1=HZ-2-INS; between(x0,x1,MT-.05,MT+.12,-z1,z1,roofG);
    const lx=5.6, lz=6.6; between(cx-lx,cx+lx,MT,MT+2,-lz,lz,lime2); between(cx-lx-.4,cx+lx+.4,MT+1.95,MT+2.3,-lz-.4,lz+.4,lime);
    for(const e of [-1,1]){ for(let i=0;i<6;i++){ const z=-lz+2*lz*(i+.5)/6, x=-lx+2*lx*(i+.5)/6; put(.14,1.25,1.6,glassC,cx+e*lx,MT+1.15,z); put(.2,1.25,.1,bronze,cx+e*(lx+.03),MT+1.15,z,undefined,0); put(1.4,1.25,.14,glassC,cx+x,MT+1.15,e*lz); put(.1,1.25,.2,bronze,cx+x,MT+1.15,e*(lz+.03),undefined,0); } }
    const ry=MT+2.3, rh=2.0, R=2.2;                                          // hipped glass roof with ridge along z
    frustum([[cx-lx,-lz],[cx+lx,-lz],[cx+lx,lz],[cx-lx,lz]],[[cx-.12,-R],[cx+.12,-R],[cx+.12,R],[cx-.12,R]],ry-.02,ry+rh,glassC);
    const V=(x,y,z)=>new THREE.Vector3(x,y,z), bar=(p,q,t,m)=>{ const d=q.clone().sub(p), h=add(new THREE.BoxGeometry(t,d.length(),t),m,(p.x+q.x)/2,(p.y+q.y)/2,(p.z+q.z)/2); h.quaternion.setFromUnitVectors(V(0,1,0),d.normalize()); };
    for(const a of [-1,1]){ for(const b of [-1,1]) bar(V(cx+a*lx,ry,b*lz),V(cx,ry+rh,b*R),.3,mats.team);
      for(let i=-4;i<=4;i++){ const z=i*1.45, t=Math.abs(z)<=R?1:(lz-Math.abs(z))/(lz-R); bar(V(cx+a*lx,ry,z),V(cx+a*lx*(1-t),ry+rh*t,z),.13,white); }
      for(let i=-3;i<=3;i++){ const x=i*1.4, t=1-Math.abs(x)/lx; bar(V(cx+x,ry,a*lz),V(cx+x,ry+rh*t,a*(lz-(lz-R)*t)),.13,white); } }
    bar(V(cx,ry+rh+.05,-R-.2),V(cx,ry+rh+.05,R+.2),.42,mats.team);
    const fan=cyl(.42,.42,.1,12);
    for(const e of [-1,1]) for(const x of [-5,-1.7,1.7,5]){ put(2.2,.9,1.3,metal,cx+x,MT+.55,e*8.6); for(const d of [-.52,.52]) add(fan,mats.dark,cx+x+d,MT+1.04,e*8.6); }
  }
  // ---------- terrace balustrades and stair lamps ----------
  for(const e of [-1,1]){ const g=group(PX-.25,0,0); g.rotation.y=Math.PI/2; balus(g,e<0?-17.2:SW+.9,e<0?-SW-.9:17.2,P,0);
    const lx=PX-.6, z=e*(SW+.6); put(1.2,1.1,1.2,lime,lx,P+.55,z); put(1.4,.2,1.4,white,lx,P+1.2,z); add(cyl(.14,.24,2.4,8),bronze,lx,P+2.5,z); put(.9,.12,.12,bronze,lx,P+3.4,z);
    for(const [dx,h] of [[-.42,3.75],[.42,3.75],[0,4.1]]) add(new THREE.SphereGeometry(.27,10,8),mats.lamp,lx+dx,P+h,z); }
}});
