registerVehicle({ id:'office-drum', name:'Drum Office', nation:'United States', role:'Large office: round glass drum with vertical fins on a square stone base', build(K){
  const {THREE, add, box, cyl, group, paint, M, mats, team} = K;
  const PI=Math.PI, T=PI*2;
  // ---- materials
  const pad=paint(0xb9b2a2), joint=paint(0x9a9384), stone=paint(0xcdb58c), stoneD=paint(0xa98f68), stoneL=paint(0xe3d2ae),
        fin=paint(0xdcd8cd), slab=M(0x173f4e,{roughness:.4}), deck=paint(0xb3aa98), deckL=paint(0xcfc7b5), cap=paint(0xb9b4a7), bronze=paint(0x7d5230), bronzeD=paint(0x5d3b22),
        unit=paint(0xd2d3cd), g1=M(0x1f5a72,{roughness:.3}), g2=M(0x2f7f96,{roughness:.3}), g3=M(0x58a6b4,{roughness:.3}), warm=M(0xf0d08a,{roughness:.6}),
        steel=mats.steel, dark=mats.dark, glass=mats.glass, lamp=mats.lamp;
  const glassSet=[g1,g2,g1,g3,g2,g1,g2];
  // ---- helpers: put(geo) places at radius r / angle a (or square face k), with local +X facing outward
  const put=(g,m,r,y,a,along=0)=>{ const c=Math.cos(a), s=Math.sin(a), o=add(g,m, r*c-along*s, y, r*s+along*c); o.rotation.y=-a; return o; };
  const face=(k,g,m,out,y,along)=>put(g,m,out,y,k*PI/2,along);
  const ring=(ri,ro,y0,y1,mat,seg=80)=>add(new THREE.LatheGeometry([[ri,y0],[ro,y0],[ro,y1],[ri,y1],[ri,y0]].map(p=>new THREE.Vector2(p[0],p[1])),seg),mat);
  const drum=(r,y0,y1,mat,seg)=>add(cyl(r,r,y1-y0,seg),mat,0,(y0+y1)/2,0);

  // ================= PAD =================
  add(box(36,.3,36,.05),pad,0,.15,0);
  for(let i=-3;i<=3;i++) for(let k=0;k<4;k++) face(k,box(1.1,.04,.08,0),joint,17.35,.33,i*4.6);

  // ================= SQUARE STONE BASE  y .3 - 8.6 =================
  const H=16.1, B1=8.4, bay=4.5;
  add(box(H*2,B1-.3,H*2,.05),stoneD,0,(B1+.3)/2,0);
  const gPil=box(.75,6.5,1.05,.08), gPlin=box(.95,.9,1.3,.06), gCap=box(.95,.45,1.35,.06), gPane=box(.14,5.4,3.3,0), gMul=box(.16,5.4,.12,0),
        gTr=box(.16,.14,3.3,0), gSpan=box(.2,.75,3.3,.03), gSill=box(.5,.22,3.5,.03), gLin=box(.35,.4,3.5,.04), gKey=box(.5,.75,.55,.05), gDent=box(.3,.26,.36,0), gCourse=box(.8,.09,1.09,0), gLit=box(.17,1.1,1.0,0);
  for(let k=0;k<4;k++){
    face(k,box(.62,.75,33.2,.05),stoneD,H+.25,.68,0);
    for(let i=0;i<=7;i++){
      const z=(i-3.5)*bay;
      face(k,gPil,stoneL,H+.3,4.3,z); face(k,gPlin,stone,H+.35,.95,z); face(k,gCap,stone,H+.35,7.25,z);
      for(let j=0;j<5;j++) face(k,gCourse,stoneD,H+.3,2+j*1.05,z);
    }
    for(let i=0;i<7;i++){
      const z=(i-3)*bay, ent=k===0&&i>=2&&i<=4, svc=k===2&&(i===2||i===4);
      if(ent) continue;
      if(svc){
        face(k,box(.2,3.9,3.1,.03),steel,H+.08,2.3,z);
        for(let j=0;j<9;j++) face(k,box(.1,.07,2.95,0),unit,H+.2,.65+j*.42,z);
        face(k,box(.5,.35,3.5,.04),stone,H+.2,4.45,z);
        face(k,box(.14,2.2,3.3,0),g1,H+.07,5.75,z);
        for(const m of [-.8,0,.8]) face(k,box(.16,2.2,.12,0),fin,H+.12,5.75,z+m);
      } else {
        face(k,gPane,(i+k)%2?g1:g2,H+.07,4.05,z);
        for(const m of [-1.6,-.55,.55,1.6]) face(k,gMul,bronzeD,H+.13,4.05,z+m);
        for(const y of [2.6,5.3]) face(k,gTr,bronzeD,H+.14,y,z);
        face(k,gSpan,bronze,H+.15,4.0,z); face(k,gSill,stoneL,H+.25,1.25,z);
        if((i*3+k)%4===0) face(k,gLit,warm,H+.1,5.95,z+1.08*((i%3)-1));
      }
      face(k,gLin,stoneL,H+.2,6.9,z); face(k,gKey,stone,H+.3,7.0,z);
    }
    // entablature, team frieze, cornice with dentils
    face(k,box(.85,.35,33.9,.04),stoneL,H+.42,7.55,0);
    face(k,box(.6,.75,33.5,.03),team,H+.42,8.05,0);
    for(let i=0;i<42;i++) face(k,gDent,stoneL,H+.72,8.33,(i-20.5)*.8);
    face(k,box(1.0,.36,34.2,.08),stoneL,H+.5,8.6,0);
    // parapet and coping
    face(k,box(.45,.95,33.2,.04),stone,H+.25,9.2,0); face(k,box(.65,.18,33.4,.04),stoneL,H+.25,9.75,0);
    for(let i=0;i<=7;i++) face(k,box(.72,1.05,.9,.05),stoneL,H+.25,9.25,(i-3.5)*bay);
  }
  add(box(32.6,.3,32.6,.03),deck,0,8.55,0);
  // corner terraces: paving, pyramid skylights, vents
  const gPyr=new THREE.ConeGeometry(2.35,2.1,4,1), gPave=box(1.25,.06,1.25,0);
  for(const sx of [-1,1]) for(const sz of [-1,1]){
    for(let i=0;i<5;i++) for(let j=0;j<5;j++){ const x=15.1-i*1.35, z=15.1-j*1.35; if(Math.hypot(x,z)>17&&!(x>11.6&&z>11.6&&x<15&&z<15)) add(gPave,(i+j)%2?deckL:stoneL,sx*x,8.73,sz*z); }
    add(box(3.7,.5,3.7,.05),fin,sx*13.4,8.95,sz*13.4);
    const p=add(gPyr,g3,sx*13.4,10.25,sz*13.4); p.rotation.y=PI/4;
    for(let e=0;e<4;e++){ const a=PI/4+e*PI/2, L=Math.hypot(2.35,2.1), o=add(box(L,.1,.1,0),fin,sx*13.4+Math.cos(a)*1.175,10.25,sz*13.4+Math.sin(a)*1.175); o.rotation.set(0,-a,-Math.atan2(2.1,2.35),'YXZ'); }
    for(let q=0;q<2;q++){ const x=q?9.2:15.4, z=q?15.4:9.2; add(box(1.0,.9,1.0,.05),unit,sx*x,9.1,sz*z); add(cyl(.38,.38,.12,12),dark,sx*x,9.6,sz*z); }
  }
  // ---- entrance portal on the front
  {
    const w=bay*3-1.05;
    face(0,box(.16,6.4,w,0),g2,H+.08,3.8,0);
    for(let i=0;i<=10;i++) face(0,box(.22,6.4,.13,0),bronzeD,H+.15,3.8,(i-5)*w/10);
    for(const y of [3.05,5.0]) face(0,box(.24,.16,w,0),bronzeD,H+.16,y,0);
    for(const z of [-bay/2,bay/2]) face(0,box(.9,6.6,.95,.08),stoneL,H+.38,3.7,z);
    for(const z of [-bay,0,bay]){ // paired doors
      for(const s of [-1,1]){ face(0,box(.14,2.5,1.0,0),warm,H+.2,1.65,z+s*.55); face(0,box(.18,2.6,.09,0),bronze,H+.24,1.7,z+s*1.08); face(0,box(.12,1.0,.07,0),lamp,H+.32,1.65,z+s*.14); }
      face(0,box(.18,2.6,.08,0),bronze,H+.24,1.7,z); face(0,box(.18,.12,2.2,0),bronze,H+.24,2.95,z);
    }
    // canopy in team colour with bronze edge, on two brackets each side
    face(0,box(1.75,.45,w+1.6,.06),team,H+.95,3.55,0);
    face(0,box(1.3,.12,w+1.1,.03),fin,H+.97,3.84,0); face(0,box(1.8,.1,w+1.7,.03),bronze,H+.97,3.3,0);
    for(let i=0;i<8;i++) face(0,box(.3,.06,.3,0),lamp,H+1.2,3.23,(i-3.5)*1.6);
    face(0,box(1.3,.14,w+.6,.03),stoneL,H+.95,.37,0); 
  }

  // ================= DRUM  y 8.6 - 29.6, radius 15.4 =================
  const N=40, R=15.2, Y0=8.7, F=3.45, NF=6, Y1=Y0+F*NF, ap=R*Math.cos(PI/N), ch=2*R*Math.sin(PI/N);
  drum(R,Y0-.2,Y1,g1,N);
  ring(R-.5,R+.75,Y0-.1,Y0+.5,stoneL);
  const gP=box(.12,F-1.05,ch-.1,0), gS=box(.2,.72,ch,0), gM=box(.16,F-.8,.1,0), gT=box(.15,.08,ch-.2,0), gB=box(.08,.85,ch-.35,0);
  for(let f=0;f<NF;f++){
    const y=Y0+f*F; if(f) ring(R-.3,R+.36,y-.11,y+.11,fin,N);
    for(let i=0;i<N;i++){
      const a=(i+.5)*T/N, v=(i*7+f*5+i*f)%11;
      put(gS,slab,ap+.05,y+.45,a); put(gP,v===3?warm:glassSet[v%7],ap+.05,y+.82+(F-1.05)/2,a);
      put(gM,steel,ap+.09,y+F/2+.35,a); put(gT,steel,ap+.09,y+1.5,a);
    }
  }
  const gFin=box(1.15,Y1-Y0+1.1,.4,.06), gFoot=box(1.35,.7,.62,.06);
  for(let i=0;i<N;i++){ const a=i*T/N; put(gFin,fin,R+.45,(Y0+Y1)/2+.45,a); put(gFoot,stone,R+.42,Y0+.35,a); }
  // team ring and drum parapet
  ring(R-.6,R+.72,Y1-.25,Y1+1.15,team,N); ring(R-.8,R+1.08,Y1+1.15,Y1+1.4,cap,80);
  drum(R-.3,Y1-.1,Y1+.25,deck,N);

  // ================= STEPPED ROUND CROWN =================
  function tier(r,y0,h,n,roofMat,units){
    const a0=r*Math.cos(PI/n), c=2*r*Math.sin(PI/n);
    drum(r,y0,y0+h,g1,n);
    ring(r-.3,r+.4,y0,y0+.55,stone,n);
    const p=box(.11,h-1.0,c-.1,0), q=box(.75,h+.1,.42,.05), t=box(.15,.09,c-.1,0), m=box(.15,h-1,.09,0);
    for(let i=0;i<n;i++){
      const a=(i+.5)*T/n; put(p,(i*5%9)===2?warm:glassSet[(i*5)%7],a0+.05,y0+h/2,a); put(t,steel,a0+.09,y0+h*.6,a); put(m,steel,a0+.09,y0+h/2,a);
      put(q,stoneL,r+.2,y0+h/2,i*T/n);
    }
    ring(r-.6,r+.75,y0+h-.05,y0+h+.45,stoneL); ring(r-.45,r+.5,y0+h+.45,y0+h+.95,team,80); ring(r-.55,r+.6,y0+h+.95,y0+h+1.12,cap);
    drum(r-.3,y0+h-.05,y0+h+.3,roofMat,n);
    return y0+h+.3;
  }
  // deck rings: radial paver strips and railing posts on every terrace
  function terrace(rIn,rOut,y,n){
    const L=rOut-rIn, g=box(L,.05,.09,0), pave=box(L*.42,.06,.95,0);
    for(let i=0;i<n;i++){ const a=(i+.5)*T/n; put(g,joint,(rIn+rOut)/2,y+.02,a); if(i%2) put(pave,deckL,rOut-L*.3,y+.03,a+.5*T/n); }
  }
  const t1=Y1+.25; terrace(12.8,14.4,t1,60);
  const gU=box(1.0,.8,1.5,.05), gFan=cyl(.36,.36,.1,12), gLouv=box(.05,.07,1.3,0);
  const unitAt=(r,y,a)=>{ put(gU,unit,r,y+.4,a); for(const s of [-.38,.38]) put(gFan,dark,r,y+.83,a,s); for(let j=0;j<3;j++) put(gLouv,steel,r+.51,y+.22+j*.18,a); };
  for(let i=0;i<20;i++) if(i%5!==2) unitAt(13.7,t1,(i+.5)*T/20);
  const t2=tier(12.4,t1,3.5,32,deck); terrace(9.6,11.9,t2,44);
  for(let i=0;i<14;i++){ const a=(i+.5)*T/14; if(i%2) unitAt(10.6,t2,a); else { put(box(1.5,.35,1.9,.04),fin,10.6,t2+.17,a); put(box(1.25,.12,1.6,.02),g3,10.6,t2+.38,a); put(box(1.3,.06,.08,0),fin,10.6,t2+.46,a); } }
  const t3=tier(8.8,t2,2.9,24,deck); terrace(6.2,8.3,t3,28);
  for(let i=0;i<10;i++){ const a=(i+.5)*T/10; put(cyl(.16,.16,.7,8),steel,7.3,t3+.35,a); put(cyl(.3,.3,.14,8),unit,7.3,t3+.72,a); }
  // top lantern drum: bronze louvres and seamed cap with team segments
  const r3=5.7, h3=1.7; drum(r3,t3,t3+h3,bronzeD,32);
  for(let i=0;i<32;i++) put(box(.35,h3,.26,.03),bronze,r3+.08,t3+h3/2,i*T/32);
  for(let j=0;j<4;j++) ring(r3-.2,r3+.13,t3+.25+j*.38,t3+.37+j*.38,bronze,32);
  ring(r3-.5,r3+.65,t3+h3,t3+h3+.28,fin,48);
  const cy=t3+h3+.28, cr=r3+.45, ct=1.3, seg=T/16;
  for(let i=0;i<16;i++) add(new THREE.CylinderGeometry(1.2,cr,ct,3,1,false,i*seg,seg),i%4<2?team:bronze,0,cy+ct/2,0);
  const sl=Math.hypot(cr-1.2,ct), sa=Math.atan2(ct,cr-1.2);
  for(let i=0;i<16;i++){ const a=i*seg, o=add(box(sl,.14,.14,0),fin,Math.cos(a)*(cr+1.2)/2,cy+ct/2+.02,Math.sin(a)*(cr+1.2)/2); o.rotation.set(0,-a,-sa,'YXZ'); }
  add(cyl(1.3,1.3,.5,24),fin,0,cy+ct+.15,0); add(cyl(1.0,1.15,.35,24),g3,0,cy+ct+.55,0);
}});
