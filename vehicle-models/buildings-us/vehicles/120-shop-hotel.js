registerVehicle({ id:'shop-hotel', name:'Roadside Hotel', nation:'United States', role:'L-shaped motor hotel with galleries, rooftop pool and starburst sign', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  const PI=Math.PI, cos=Math.cos, sin=Math.sin;
  const wall=paint(0xf0e2c4), wallD=paint(0xd9c6a0), white=paint(0xf7f3ea), slab=paint(0xe6ddcc), roofM=paint(0xc9775a), roofD=paint(0xa85d45), coral=paint(0xe0593a), teal=paint(0x2a9d94), tealD=paint(0x1f746e),
        padM=paint(0xc9c2b4), deckA=paint(0xe9dcc0), deckB=paint(0xd6bf98), stone=[paint(0xa87b58),paint(0x8f6547),paint(0xbd9470),paint(0x7a5640)], water=M(0x27b3ea,{roughness:.25}), waterL=M(0x7fdcf7,{roughness:.25}),
        yel=M(0xffc62e,{roughness:.5}), cream=M(0xfff6df), rail=M(0xf3efe4), st=M(0xaab2b6,{roughness:.5}), stD=M(0x5d666b), dk=M(0x2a2d30), lit=M(0xffe2a0), unit=paint(0xc2c6c4), wood=paint(0x9a6b42), glass=mats.glass;
  const gc={}, f2=v=>+v.toFixed(2);
  const B=(w,h,d,b=.03)=>{ const k=[f2(w),f2(h),f2(d),b]; return gc[k]||(gc[k]=box(k[0],k[1],k[2],b)); };
  const C=(a,b,h,s=10)=>gc['c'+[a,b,h,s]]||(gc['c'+[a,b,h,s]]=cyl(a,b,h,s));
  const face=(x,z,rot)=>{ const g=group(x,0,z); g.rotation.y=rot; return g; };   // +Z outward, +X along the wall
  const G={ H:[[[0,0],[.22,0],[.22,.4],[.52,.4],[.52,0],[.74,0],[.74,1],[.52,1],[.52,.6],[.22,.6],[.22,1],[0,1]]],
    O:[[[.2,0],[.6,0],[.8,.2],[.8,.8],[.6,1],[.2,1],[0,.8],[0,.2]],[[.28,.2],[.22,.28],[.22,.72],[.28,.8],[.52,.8],[.58,.72],[.58,.28],[.52,.2]]],
    T:[[[.27,0],[.49,0],[.49,.79],[.76,.79],[.76,1],[0,1],[0,.79],[.27,.79]]],
    E:[[[0,0],[.68,0],[.68,.2],[.22,.2],[.22,.41],[.58,.41],[.58,.6],[.22,.6],[.22,.8],[.68,.8],[.68,1],[0,1]]],
    L:[[[0,0],[.68,0],[.68,.21],[.22,.21],[.22,1],[0,1]]] };
  const wid=c=>Math.max(...G[c][0].map(q=>q[0])), lg={};
  function letter(c,h,d,mat,cx,y,z,p,sx=1){ const k=c+h+d+sx; if(!lg[k]){ const v=o=>o.map(q=>new THREE.Vector2((q[0]-wid(c)/2)*h*sx,q[1]*h)), s=new THREE.Shape(v(G[c][0])); G[c].slice(1).forEach(o=>s.holes.push(new THREE.Path(v(o)))); lg[k]=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:false}); } return add(lg[k],mat,cx,y,z,p); }

  // ---------- massing ----------
  const F=i=>i===0?.3:3.6+(i-1)*3, RF=F(6), PT=F(2);        // floor levels, roof, podium top
  const A0=-20, A1=-11, B0=-14, B1=-5, WX=12, WZ=11.6, PX=18, PZ=15;
  add(box(44,.3,32,.05),padM,0,.15,0);
  add(box(A1-A0,RF-.3,WZ-B0,.02),wall,(A0+A1)/2,(RF+.3)/2,(WZ+B0)/2);
  add(box(WX-A1+.2,RF-.32,B1-B0-.02,.02),wall,(WX+A1)/2-.1,(RF+.28)/2,(B0+B1)/2);
  add(box(PX-A1,PT-.3,PZ-B1,.02),wall,(PX+A1)/2,(PT+.3)/2,(PZ+B1)/2);
  add(box(PX-WX+.2,PT-.3,B1-B0+.1,.02),wall,(PX+WX)/2-.1,(PT+.3)/2,(B0+B1)/2);

  // ---------- rooms and galleries ----------
  function room(f,u,y,w,i,lvl){
    const d=(i+lvl)%2?coral:teal, x=u-w*.27;
    add(B(1.25,2.3,.12),white,x,y+1.15,.05,f); add(B(1.0,2.12,.1),d,x,y+1.07,.12,f); add(B(.09,.09,.12,0),yel,x+.36,y+1.05,.19,f);
    add(B(1.75,1.6,.12),white,u+w*.2,y+1.5,.05,f); add(B(1.5,1.35,.1,0),glass,u+w*.2,y+1.5,.1,f); add(B(.07,1.35,.08,0),white,u+w*.2,y+1.5,.15,f);
    add(B(.95,.5,.34),unit,u+w*.2,y+.36,.16,f); add(B(.2,.3,.2),lit,x+.85,y+2.0,.09,f);
  }
  function gallery(f,u0,u1,n,l0,l1,D,step){
    const w=(u1-u0)/n, L=u1-u0, c=(u0+u1)/2;
    for(let l=l0;l<=l1;l++){ const y=F(l);
      if(l>l0||l0===1) { add(B(L,.26,D),slab,c,y-.13+.02,D/2,f); add(B(L,.36,.12),white,c,y-.12,D+.03,f); 
        add(B(L,.1,.12),white,c,y+1.08,D-.06,f); add(B(L,.07,.08,0),rail,c,y+.18,D-.06,f);
        for(let k=0,m=Math.round(L/step);k<=m;k++) add(B(.06,.9,.06,0),rail,u0+.05+k*(L-.1)/m,y+.63,D-.06,f);
        for(let i=0;i<n;i++) if((i+l)%2===0) add(B(w*.42,.72,.07),i%3?teal:yel,u0+w*(i+.5),y+.62,D+.0,f); }
      for(let i=0;i<n;i++) room(f,u0+w*(i+.5),y+.02,w,i,l);
    }
    for(let i=0;i<=n;i++){ const y0=l0===1?.3:F(l0); add(B(.2,RF-y0,.2),white,Math.min(u1-.1,Math.max(u0+.1,u0+i*w)),(RF+y0)/2,D-.2,f); }
    if(l0===1) for(let i=0;i<n;i++) room(f,u0+w*(i+.5),.32,w,i,0);
  }
  gallery(face(A1,0,PI/2),-WZ,-B1-1.5,4,2,5,1.5,.36);      // courtyard side of rear block (u=-z)
  gallery(face(0,B1,0),A1+1.5,WX,5,2,5,1.5,.36);           // courtyard side of far block
  gallery(face(A0,0,-PI/2),B0,WZ,6,1,5,1.4,.7);            // rear
  gallery(face(0,B0,PI),-WX,-A0,8,1,5,1.4,.7);             // far long side
  for(let l=2;l<6;l++) add(B(1.6,.26,1.6),slab,A1+.8,F(l)-.1,B1+.8);
  for(let l=1;l<6;l++){ add(B(1.45,.26,1.45),slab,A0-.7,F(l)-.11,B0-.7); add(B(.1,1.1,1.4),teal,A0-1.4,F(l)+.5,B0-.7); add(B(1.4,1.1,.1),teal,A0-.7,F(l)+.5,B0-1.35); }
  add(B(.24,RF-.3,.24),white,A0-1.3,(RF+.3)/2,B0-1.25);

  // ---------- L-shaped roof: overhanging slab, team fascia, coral roofing ----------
  const pl=(p,y0,y1,m)=>K.plate(p,y0,y1,m,undefined,.03);
  const Lp=o=>[[A0-1.45-o,B0-1.45-o],[WX+.5+o,B0-1.45-o],[WX+.5+o,B1+1.6+o],[A1+1.6+o,B1+1.6+o],[A1+1.6+o,WZ+.2+o],[A0-1.45-o,WZ+.2+o]];
  pl(Lp(0),RF-.02,RF+.3,white); pl(Lp(.08),RF+.3,RF+1.15,team); pl(Lp(.2),RF+1.15,RF+1.4,white); pl(Lp(-.5),RF+1.4,RF+1.52,roofM);
  const RT=RF+1.5;
  for(let i=0;i<8;i++) add(B(9.6+1,.06,.1,0),roofD,(A0+A1)/2,RT+.03,-6+i*2.4);
  for(let i=0;i<9;i++) add(B(.1,.06,10.6,0),roofD,-9+i*2.4,RT+.03,(B0+B1)/2);
  const ac=(x,z,r)=>{ const g=group(x,RT,z); g.rotation.y=r; add(B(2.6,.2,1.9),stD,0,.1,0,g); add(B(2.4,1.2,1.7,.05),unit,0,.8,0,g); for(const s of [-1,1]){ add(C(.5,.5,.12,16),dk,s*.58,1.45,0,g); add(B(.9,.05,.07,0),st,s*.58,1.53,0,g); add(B(.07,.05,.9,0),st,s*.58,1.53,0,g); add(C(.12,.12,.1),st,s*.58,1.54,0,g);} for(let k=0;k<5;k++) add(B(2.0,.07,.06,0),stD,0,.45+k*.17,.87,g); };
  for(const z of [-3,1,5]) ac(-17.6,z,PI/2); for(const x of [-6.5,-1.5,3.5]) ac(x,-11.6,0);
  for(const [x,z] of [[-13.5,-2],[-13.5,2.5],[-13.5,7],[-7,-7.2],[-2,-7.2],[3,-7.2],[8,-7.2]]){ add(B(1.8,.3,1.8),white,x,RT+.12,z); add(B(1.45,.2,1.45),glass,x,RT+.33,z); }
  for(const [x,z] of [[-11.4,0],[-11.4,5],[-19,-7],[-4,-9.5],[1,-9.5],[6,-9.5],[8.5,-12]]){ add(C(.13,.13,.8),st,x,RT+.4,z); add(C(.24,.24,.12),stD,x,RT+.82,z); }
  // lift tower at the L corner
  add(box(5.6,3.4,5.2,.05),teal,-15.6,RT+1.7,-10.2); add(box(6.3,.35,5.9,.05),white,-15.6,RT+3.5,-10.2); add(box(5.5,.14,5.1,.03),roofM,-15.6,RT+3.72,-10.2);
  for(let i=0;i<8;i++) add(B(.16,3.0,.14,0),tealD,-18+i*.69,RT+1.6,-7.55); for(let i=0;i<7;i++) add(B(.14,3,.16,0),tealD,-12.75,RT+1.6,-12.4+i*.72);
  add(B(1,2.1,.2),white,-13.6,RT+1.05,-7.5); add(C(.08,.12,1.6),st,-17,RT+4.4,-11.5); add(C(.7,.7,.1,16),st,-17,RT+5.1,-11.5);

  // ---------- open zigzag stair tower on the near end of the rear block ----------
  { const z0=WZ, zc=13.55, x0=-20, x1=-11.4;
    for(const x of [x0,x1]) for(const z of [15.3]) add(B(.35,RF+.1,.35),white,x,(RF+.6)/2,z);
    for(let l=0;l<6;l++){ const y=F(l), y2=F(l+1), n=9, dir=l%2?-1:1, h=(y2-y)/n, z=l%2?14.35:12.55, a=dir>0?-18:-13.4;
      if(l>0){ add(B(2,.24,3.7),slab,l%2?-12.4:-19,y-.12,zc); add(B(8.9,.3,.14),white,-15.7,y-.1,15.4); add(B(2,.1,.1),yel,l%2?-12.4:-19,y+1.05,15.35); for(let k=0;k<5;k++) add(B(.06,1,.06,0),yel,(l%2?-13.3:-19.9)+k*.45,y+.5,15.35); }
      add(B(1.2,2.4,.14),white,l%2?-12.4:-19,y+1.2,WZ+.06); add(B(.95,2.15,.1),l%2?coral:teal,l%2?-12.4:-19,y+1.1,WZ+.14); add(B(1.5,1.4,.12),white,-15.7,y+1.6,WZ+.05); add(B(1.25,1.15,.1,0),glass,-15.7,y+1.6,WZ+.1);
      if(l===5) continue;
      for(let k=0;k<n;k++) add(B(.56,.2,1.6),slab,a+dir*(k+.5)*.51,y+h*(k+.6),z);
      const run=n*.51, len=Math.hypot(run,y2-y), an=dir*Math.atan2(y2-y,run), mx=a+dir*run/2;
      for(const s of [-.82,.82]){ add(B(len,.34,.1),coral,mx,(y+y2)/2-.02,z+s).rotation.z=an; add(B(len,.09,.09),yel,mx,(y+y2)/2+1.0,z+s).rotation.z=an; }
      for(let k=0;k<5;k++) add(B(.06,1,.06,0),yel,a+dir*(.3+k*1.0),y+(.3+k)*(y2-y)/run+.5,z+.82);
      add(B(2,.24,3.7),slab,dir>0?-12.4:-19,y2-.12,zc);
    }
    add(box(10.6,.35,4.1,.04),white,-15.7,RF+.18,13.6); add(box(10.7,.7,.2,.03),team,-15.7,RF+.65,15.55); for(const x of [-21,-10.4]) add(B(.2,.7,3.9),team,x,RF+.65,13.6); add(box(10.4,.12,3.7,.03),roofM,-15.7,RF+.4,13.6);
  }

  // ---------- podium: lobby front, stone wall, breeze blocks ----------
  { const f=face(0,PZ,0);                                               // long side facing +Z: u = x
    add(B(PX-A1+.2,.9,.24),team,(PX+A1)/2,PT-.55,.1,f); add(B(PX-A1+.4,.22,.5),white,(PX+A1)/2,PT-.02,.12,f); add(B(PX-A1+.2,.18,.36),white,(PX+A1)/2,PT-1.1,.12,f);
    for(let i=0;i<5;i++){ const u=-5.6+i*3.6; add(B(2.9,4.2,.14),white,u,2.9,.05,f); add(B(2.6,3.9,.12,0),glass,u,2.9,.1,f); for(const s of [-1,0,1]) add(B(.1,3.9,.1,0),white,u+s*.65,2.9,.16,f); add(B(2.6,.4,.12),i%2?coral:teal,u,2.7,.17,f); add(B(3.1,.18,.4),white,u,.75,.14,f); add(B(3.2,.14,.8),i%2?teal:coral,u,5.1,.36,f); }
    // breeze-block screen
    add(B(3.1,4.8,.1),tealD,-9.3,2.9,.05,f); for(let r=0;r<6;r++) for(let c=0;c<4;c++){ const x=-10.42+c*.75,y=.95+r*.78; const t=add(new THREE.TorusGeometry(.25,.07,5,8),white,x,y,.17,f); add(B(.74,.08,.2,0),white,x,y-.38,.16,f); add(B(.08,.74,.2,0),white,x-.36,y,.16,f); }
    // rubble stone pier at the street corner
    for(let r=0;r<9;r++) for(let c=0;c<4;c++) add(B(1.1+((r+c)%2)*.2,.52,.4+((r*3+c)%3)*.08,.07),stone[(r*5+c*3+(r>>1))%4],13.1+c*1.25+(r%2)*.25,.62+r*.535,.12,f);
  }
  { const f=face(PX,0,PI/2);                                            // street front, u = -z  (from -15 to 14)
    add(B(29.2,1.9,.24),wallD,-.5,PT-1.0,.1,f); add(B(29.5,.24,.5),white,-.5,PT+.0,.12,f); add(B(29.3,.2,.4),white,-.5,PT-1.95,.14,f);
    [...'HOTEL'].forEach((c,i)=>letter(c,1.5,.22,coral,-9.2+i*2.05,PT-1.76,.22,f,1.15));
    for(let i=0;i<8;i++){ const u=-13.4+i*2.1; if(i===4||i===3){ add(B(1.9,3,.12,0),glass,u,1.85,.1,f); for(const s of [-1,1]) add(B(.1,3,.16),yel,u+s*.92,1.85,.14,f); add(B(.08,1.1,.12),yel,u+(i===3?.7:-.7),1.6,.24,f); add(B(1.95,.14,.16),yel,u,3.4,.14,f); }
      else { add(B(1.9,3,.12,0),glass,u,2.05,.1,f); add(B(.12,3.3,.2),white,u-1.05,1.95,.12,f); add(B(1.95,.12,.16),white,u,2.7,.14,f); add(B(2.1,.35,.3),i%2?stone[0]:stone[1],u,.48,.12,f); } }
    for(let r=0;r<6;r++) for(let c=0;c<8;c++) add(B(1.0+((r+c)%2)*.2,.6,.36+((r*3+c)%3)*.08,.07),stone[(r*5+c*3+(r>>1))%4],4.6+c*1.18+(r%2)*.2,.62+r*.62,.12,f);
    // folded-plate canopy on tapered posts
    const n=8, W=17.6/n, top=4.55, lo=3.65, sl=Math.hypot(W/2,top-lo), an=Math.atan2(top-lo,W/2);
    for(let i=0;i<n;i++) for(const s of [-1,1]){ const u=-14.4+W*(i+.5)+s*W/4, p=add(B(sl+.12,.16,3.7),white,u,(top+lo)/2,1.85,f); p.rotation.z=-s*an; const q=add(B(sl+.14,.3,.14),team,u,(top+lo)/2,3.72,f); q.rotation.z=-s*an; }
    for(let i=0;i<=n;i+=2){ const u=Math.max(-14.2,Math.min(3,-14.4+W*i)); add(C(.2,.09,lo-.3,10),yel,u,(lo+.34)/2,3.35,f); add(C(.25,.3,.12,12),stD,u,.35,3.35,f); }
  }
  { const f=face(0,B0,PI); add(B(PX-WX,.9,.24),team,-(PX+WX)/2,PT-.55,.1,f); add(B(PX-WX+.2,.22,.5),white,-(PX+WX)/2,PT-.02,.12,f); for(const u of [-13.8,-16.3]){ add(B(1.7,2.6,.12),white,u,2.7,.05,f); add(B(1.45,2.3,.1,0),glass,u,2.7,.1,f); add(B(.08,2.3,.1,0),white,u,2.7,.15,f);} }

  // ---------- rooftop pool deck ----------
  { const y=PT+.1, x0=A1+1.5, x1=PX, z0=B1+1.5, z1=PZ;
    add(box(x1-x0,.2,z1-z0,.02),deckB,(x0+x1)/2,PT+.02,(z0+z1)/2);
    const nx=10,nz=7,tw=(x1-x0-.8)/nx,tz=(z1-z0-.8)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if((i+j)%2) add(B(tw-.06,.08,tz-.06,.02),deckA,x0+.4+tw*(i+.5),y+.04,z0+.4+tz*(j+.5));
    // kidney pool
    const cx=4.6, cz=5.2, out=o=>{ const p=[]; for(let i=0;i<56;i++){ const t=i/56*2*PI, a=9.6+o, b=5.7+o, bite=2.6*Math.exp(-Math.pow((((t-PI/2+PI*3)%(2*PI))-PI)/.55,2)); p.push([cx+a*cos(t)*(1+.0*t),cz-(b-bite)*sin(t)*(1+.14*cos(t))]); } return p; };
    const shp=(o,i)=>{ const s=new THREE.Shape(out(o).map(p=>new THREE.Vector2(p[0],-p[1]))); if(i!==undefined) s.holes.push(new THREE.Path(out(i).map(p=>new THREE.Vector2(p[0],-p[1])))); return s; };
    const flat=(s,h,m,y)=>{ const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false}); g.rotateX(-PI/2); return add(g,m,0,y,0); };
    flat(shp(0,-.02+.0-.55),.55,white,y-.02); flat(shp(.3,0),.2,coral,y-.02); flat(shp(-.5),.36,water,y-.02); flat(shp(-1.15,-1.4),.05,waterL,y+.33);
    for(let i=0;i<16;i++){ const a=i*2.4, r=1+(i%5)*1.0, m=add(B(1.5-(i%3)*.3,.05,.13,0),waterL,cx+cos(a)*r*1.35,y+.355,cz+.6+sin(a)*r*.62); m.rotation.y=(i%4-1.5)*.3; }
    // ladders
    for(const s of [-1,1]){ const g=group(cx+s*6.6,y,cz+(s>0?4.4:4.4)); for(const q of [-.3,.3]){ const t=add(new THREE.TorusGeometry(.5,.05,6,12,PI),st,q,.5,0,g); t.rotation.y=PI/2; add(C(.05,.05,.6,6),st,q,.25,.5,g); add(C(.05,.05,.6,6),st,q,.25,-.5,g);} }
    // diving board
    add(B(1.1,1.1,.9),teal,15.3,y+.5,5.2); add(B(4.2,.14,.9),white,13.7,y+1.15,5.2); for(const s of [-1,1]){ add(B(1.4,.07,.07),yel,15.2,y+1.95,5.2+s*.45); for(const q of [-.6,.6]) add(B(.07,.8,.07),yel,15.2+q,y+1.55,5.2+s*.45); }
    // spiral water slide beside the courtyard wall
    { const P=[], n=30; for(let i=0;i<=n;i++){ const t=i/n; P.push(new THREE.Vector3(-6.4+3.1*sin(t*PI*1.5)+t*3.3, 4.3-3.55*t, 9.6+2.4*cos(t*PI*1.5)-t*2.2)); }
      const arc=[]; for(let k=0;k<=8;k++){ const a=PI+k/8*PI; arc.push([cos(a)*.72,sin(a)*.6+.35]); } for(let k=8;k>=0;k--){ const a=PI+k/8*PI; arc.push([cos(a)*.6,sin(a)*.48+.35]); }
      const pos=[], fr=P.map((p,i)=>{ const d=P[Math.min(n,i+1)].clone().sub(P[Math.max(0,i-1)]).setY(0).normalize(); return arc.map(a=>[p.x-d.z*a[0],p.y+a[1],p.z+d.x*a[0]]); });
      for(let i=0;i<n;i++) for(let k=0;k<arc.length;k++){ const k2=(k+1)%arc.length,a=fr[i][k],b=fr[i][k2],c=fr[i+1][k2],d=fr[i+1][k]; pos.push(...a,...b,...c,...a,...c,...d); }
      const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); const S=add(g,M(0xffc62e,{side:THREE.DoubleSide,roughness:.4}),0,y,0);
      for(const i of [3,9,15,21,26]) add(C(.12,.12,P[i].y,8),st,P[i].x,y+P[i].y/2-.05,P[i].z);
      const tx=-7.6; add(B(2,.2,2),slab,tx,y+4.2,12.0); for(const a of [-.85,.85]) for(const b of [-.85,.85]) add(B(.18,6.2,.18),white,tx+a,y+3.1,12+b);
      add(new THREE.CylinderGeometry(.1,1.85,1.1,4),coral,tx,y+6.6,12).rotation.y=PI/4; add(new THREE.SphereGeometry(.2,8,6),yel,tx,y+7.2,12);
      for(let k=0;k<12;k++) add(B(1.2,.08,.12),st,tx,y+.3+k*.34,13.05); for(const s of [-.62,.62]) add(B(.1,5,.1),st,tx+s,y+2.5,13.05); for(const h of [4.8,5.2]){ add(B(.08,.08,1.7),yel,tx-.85,y+h,12); }
    }
    // glass guard rail
    const guard=(ax,az,bx,bz)=>{ const L=Math.hypot(bx-ax,bz-az), n=Math.round(L/1.9), r=Math.atan2(-(bz-az),bx-ax), g=group(ax,PT,az); g.rotation.y=r; add(B(L,.1,.14),white,L/2,1.25,0,g); for(let i=0;i<=n;i++) add(B(.12,1.2,.12),white,Math.min(L-.06,Math.max(.06,i*L/n)),.6,0,g); for(let i=0;i<n;i++) add(B(L/n-.06,.75,.06,0),i%2?waterL:team,(i+.5)*L/n,.68,0,g); };
    guard(-9.2,PZ-.15,PX-.1,PZ-.15); guard(PX-.12,PZ-.2,PX-.12,B1+.2);
    // striped cabana roof tight against the far block
    const cb=group(8.6,y,-1.9); for(const x of [-4.2,0,4.2]) add(B(.16,2.4,.16),white,x,1.2,1.0,cb); for(let i=0;i<12;i++){ const p=add(B(.76,.12,3.2),i%2?white:coral,-4.18+i*.76,2.62,-.1,cb); p.rotation.x=.16; add(B(.76,.4,.1),i%2?white:coral,-4.18+i*.76,2.2,1.5,cb); } add(B(8.4,1.1,.8),wood,0,.55,-.2,cb); add(B(8.7,.1,1.1),white,0,1.15,-.2,cb);
  }

  // ---------- end wall of far block + starburst sign ----------
  { const f=face(WX,0,PI/2); for(let l=2;l<6;l++) for(const u of [6.6,12.6]){ add(B(1.6,1.7,.12),white,u,F(l)+1.5,.05,f); add(B(1.35,1.45,.1,0),glass,u,F(l)+1.5,.1,f); add(B(.07,1.45,.08,0),white,u,F(l)+1.5,.15,f); }
    for(let r=0;r<22;r++) for(let c=0;c<3;c++) add(B(1.2+((r+c)%2)*.16,.52,.3+((r*3+c)%3)*.07,.06),stone[(r*5+c*3+(r>>1))%4],8.4+c*1.22+(r%2)*.12,PT+.35+r*.535,.1,f); }
  add(box(5.7,.12,8.4,.02),roofM,14.8,PT+.05,-9.5);
  { const S=group(15.3,0,-9.6), y0=PT+.5, h=2.75, st1=3.15, Y1=y0+st1*5+.55;
    add(B(6,.5,2.4),stD,-.2,PT+.3,0,S);
    add(box(4.4,Y1-y0+.4,1.2,.05),team,0,(Y1+y0)/2,0,S); add(box(.5,Y1-y0+2.6,1.6,.05),yel,2.4,(Y1+y0)/2+1,0,S); add(box(.4,Y1-y0+1,1.5,.05),coral,-2.35,(Y1+y0)/2-.1,0,S);
    for(const y of [y0+3,y0+8,y0+11]) add(B(1.2,.3,.4),st,-2.7,y,0,S);
    for(const s of [1,-1]){ const g=group(0,0,0,S); g.rotation.y=s>0?0:PI; [...'HOTEL'].forEach((c,i)=>letter(c,h,.26,cream,0,Y1-.3-(i+1)*st1+.2,.58,g,1.28));
      for(let i=0;i<22;i++) for(const q of [-1,1]) add(new THREE.SphereGeometry(.13,6,5),yel,q*1.95,y0+.4+i*(Y1-y0-.7)/21,.64,g); for(let i=0;i<8;i++) add(new THREE.SphereGeometry(.13,6,5),yel,-1.67+i*.48,Y1-.05,.64,g); }
    for(let i=0;i<13;i++){ const m=add(B(.14,.8,.8,.02),i%2?cream:coral,2.68,y0+1.2+i*1.32,0,S); m.rotation.x=PI/4; }
    // 3-D starburst
    const O=group(.3,Y1+2.6,0,S); add(new THREE.SphereGeometry(.95,16,12),coral,0,0,0,O); add(C(.25,.25,2.6),st,0,-1.4,0,O);
    const up=new THREE.Vector3(0,1,0), N=46, c1=new THREE.ConeGeometry(.2,1,6), sp=new THREE.SphereGeometry(.2,8,6);
    for(let i=0;i<N;i++){ const yy=1-2*(i+.5)/N, r=Math.sqrt(1-yy*yy), a=i*2.39996, d=new THREE.Vector3(r*cos(a),yy,r*sin(a)), L=i%3===0?3.3:i%3===1?2.5:2.0; const m=add(c1,i%3===0?yel:i%3===1?cream:coral,d.x*(.6+L/2-.3),d.y*(.6+L/2-.3),d.z*(.6+L/2-.3),O); m.scale.set(1.15,L-.0,1.15); m.quaternion.setFromUnitVectors(up,d); if(i%3===1) add(sp,yel,d.x*(L+.3),d.y*(L+.3),d.z*(L+.3),O); }
  }
}});
