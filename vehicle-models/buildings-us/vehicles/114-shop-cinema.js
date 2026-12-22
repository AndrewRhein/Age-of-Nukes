registerVehicle({ id:'shop-cinema', name:'Movie Palace', nation:'United States', role:'Art-deco cinema with a towering blade sign and glowing curved marquee', build(K){
  const {THREE, add, box, cyl, plate, group, paint, M, mats, team} = K, PI=Math.PI, D2=PI/180;
  const sand=paint(0xb98d5c), sandD=paint(0x9a7248), sandL=paint(0xcfa878), cream=paint(0xe6dabd), creamD=paint(0xc3b594), plum=paint(0x5a3040), plumD=paint(0x41212e), plumL=paint(0x74465a),
    wine=M(0x7d1230,{roughness:.55}), wineD=M(0x4c0a1e,{roughness:.7}), gold=M(0xd09a35,{roughness:.4,metalness:.15}), white=M(0xf8f1dc,{emissive:0xffe6ad,emissiveIntensity:.35}),
    neon=M(0xffdf7a,{emissive:0xffc23a,emissiveIntensity:.6}), bulb=M(0xffe9a6,{emissive:0xffcf5a,emissiveIntensity:.8}), amber=M(0xe8a13c,{emissive:0xb0641a,emissiveIntensity:.45}),
    black=M(0x1d1a1c), conc=paint(0xb5aea2), concD=paint(0x918a7f), grey=paint(0x9ea3a1), greyD=M(0x6d7371), glass=mats.glass, steel=mats.steel, dark=mats.dark;
  const G={}, B=(w,h,d,b=0)=>G[[w,h,d,b]]||(G[[w,h,d,b]]=box(w,h,d,b)), sph=new THREE.SphereGeometry(.16,6,5);
  const rect=(x0,x1,hz)=>[[x0,-hz],[x1,-hz],[x1,hz],[x0,hz]];

  // ---- block letters
  const r4=(x0,y0,x1,y1)=>[[x0,y0],[x1,y0],[x1,y1],[x0,y1]], C0=[[.2,0],[.5,0],[.7,.18],[.7,.36],[.49,.36],[.49,.27],[.42,.19],[.28,.19],[.21,.27],[.21,.73],[.28,.81],[.42,.81],[.49,.73],[.49,.64],[.7,.64],[.7,.82],[.5,1],[.2,1],[0,.82],[0,.18]];
  const LT={C:[.7,C0], I:[.7,[[.05,0],[.65,0],[.65,.18],[.46,.18],[.46,.82],[.65,.82],[.65,1],[.05,1],[.05,.82],[.24,.82],[.24,.18],[.05,.18]]], N:[.7,[[0,0],[.2,0],[.2,.6],[.5,0],[.7,0],[.7,1],[.5,1],[.5,.4],[.2,1],[0,1]]],
    E:[.7,[[.03,0],[.67,0],[.67,.19],[.24,.19],[.24,.41],[.58,.41],[.58,.59],[.24,.59],[.24,.81],[.67,.81],[.67,1],[.03,1]]], M:[.8,[[0,0],[.19,0],[.19,.6],[.4,.22],[.61,.6],[.61,0],[.8,0],[.8,1],[.61,1],[.4,.58],[.19,1],[0,1]]],
    A:[.76,[[0,0],[.2,0],[.26,.2],[.5,.2],[.56,0],[.76,0],[.49,1],[.27,1]],[[.31,.37],[.45,.37],[.38,.65]]], O:[.7,[[.2,0],[.5,0],[.7,.18],[.7,.82],[.5,1],[.2,1],[0,.82],[0,.18]],[[.28,.19],[.42,.19],[.5,.28],[.5,.72],[.42,.81],[.28,.81],[.2,.72],[.2,.28]]],
    W:[.86,[[.16,0],[.34,0],[.43,.38],[.52,0],[.7,0],[.86,1],[.67,1],[.59,.42],[.5,.8],[.36,.8],[.27,.42],[.19,1],[0,1]]], S:[.66,[[0,0],[.66,0],[.66,.59],[.2,.59],[.2,.81],[.66,.81],[.66,1],[0,1],[0,.41],[.46,.41],[.46,.19],[0,.19]]],
    H:[.7,[[0,0],[.2,0],[.2,.4],[.5,.4],[.5,0],[.7,0],[.7,1],[.5,1],[.5,.6],[.2,.6],[.2,1],[0,1]]], G:[.7,[[0,0],[.7,0],[.7,.54],[.38,.54],[.38,.37],[.5,.37],[.5,.19],[.2,.19],[.2,.81],[.7,.81],[.7,1],[0,1]]]};
  const LG={};
  function letter(c,h,sx,d,mat,x,y,z,par,bev=0){ const k=[c,h,sx,d,bev].join(); if(!LG[k]){ const V=q=>q.map(a=>new THREE.Vector2((a[0]-LT[c][0]/2)*h*sx,(a[1]-.5)*h)), s=new THREE.Shape(V(LT[c][1])); if(LT[c][2]) s.holes.push(new THREE.Path(V(LT[c][2])));
      LG[k]=new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev>0,bevelThickness:.02,bevelSize:bev,bevelSegments:1}); } return add(LG[k],mat,x,y,z,par); }

  // ---- curved front: circle about (CX,0); a = angle from +X toward +Z
  const CX=-1.85, R=18.35, arcPts=(r,a0,a1,n)=>Array.from({length:n+1},(_,i)=>{const a=(a0+(a1-a0)*i/n)*D2; return [CX+Math.cos(a)*r,Math.sin(a)*r];});
  const bow=(r,amax,y0,y1,mat,bx=7,bev=.04)=>plate([[bx,-Math.sin(amax*D2)*r],...arcPts(r,-amax,amax,32),[bx,Math.sin(amax*D2)*r]],y0,y1,mat,undefined,bev);
  const ring=(r0,r1,am,y0,y1,mat)=>plate([...arcPts(r1,-am,am,36),...arcPts(r0,am,-am,36)],y0,y1,mat,undefined,.03);
  const on=(a,r,y,geo,mat)=>{const m=add(geo,mat,CX+Math.cos(a*D2)*r,y,Math.sin(a*D2)*r); m.rotation.y=PI/2-a*D2; return m;};
  const sweep=(am,step,fn)=>{const n=Math.round(2*am/step); for(let i=0;i<=n;i++) fn(-am+2*am*i/n,i,n);};

  // ================= pad =================
  plate(rect(-21.9,21.9,15.95),0,.22,conc); for(let i=1;i<16;i++) add(B(.05,.03,31.6),concD,-21.9+i*2.74,.225,0);
  { const Y=.24; ring(R+.1,R+5.2,41,.2,.26,wine); sweep(40,4,a=>on(a,R+2.7,Y+.025,B(.08,.03,5),gold)); }

  // ================= windowless auditorium: three stepped tiers =================
  const X0=-21.2, X1=9, T=[[X0,X1,14.6,14.2],[-19.4,10.4,11,18.2],[-17.6,11.6,7.4,21.8]];
  plate(rect(X0-.15,X1,14.8),.2,1.5,sandD);
  T.forEach(([a,b,z,h],i)=>{ const y0=i?T[i-1][3]-.5:1.4; plate(rect(a,b,z),y0,h,i?sandL:sand);
    plate(rect(a-.12,b+.02,z+.12),h-1.75,h-.75,i===1?wine:team);            // team band on the lowest and highest tiers
    plate(rect(a-.2,b+.05,z+.2),h-.72,h-.45,gold); plate(rect(a-.32,b+.1,z+.32),h-.45,h+.42,cream); plate(rect(a+.35,b-.3,z-.35),h+.3,h+.5,plum);
    // parapet lips + standing seams
    const L=b-a; for(let x=a+1.1;x<b-.6;x+=1.15){ if(i===2) add(B(.09,.12,(z-.5)*2),plumD,x,h+.54,0); else [-1,1].forEach(k=>{const zi=T[i+1][2]; add(B(.09,.12,z-zi-.55),plumD,x,h+.54,k*(z+zi-.35)/2);}); }
    { const dt=B(.42,.34,.3,.03), n=Math.floor((L-1)/1.05); for(let j=0;j<=n;j++) [-1,1].forEach(k=>add(dt,creamD,a+.6+j*1.05,h-1.95,k*(z+.1))); const m=Math.floor((2*z-1)/1.05); for(let j=0;j<=m;j++) add(dt,creamD,a-.1,h-1.95,-m*.525+j*1.05); }
    // stepped deco blocks on every corner and in the middle of each side
    [-1,1].forEach(k=>{ [a+.9,(a+b)/2,b-1.6].forEach((x,j)=>{ if(j===2&&i) return; add(B(2.6,2.6,.7,.05),cream,x,h-.7,k*(z+.1)); add(B(1.8,3.6,.86,.05),creamD,x,h-.6,k*(z+.1)); add(B(.7,4.4,1.0,.05),gold,x,h-.55,k*(z+.1)); }); });
    [-.55,0,.55].forEach((f,j)=>{ add(B(.7,2.6,2.6,.05),cream,a-.1,h-.7,f*z*1.5*(j===1?0:1)); add(B(.9,3.5,1.2,.05),gold,a-.1,h-.6,f*z*1.5*(j===1?0:1)); });
  });
  // side walls: pilasters, stacked relief ribs, big CINEMA letters, exits
  [-1,1].forEach(k=>{ const z=k*14.6, S=group(-6.2,0,z); if(k<0) S.rotation.y=PI;
    const xs=[-14.6,-10.9,10.9,14.4]; xs.forEach(x=>{ add(B(1.1,12,.5,.06),sandL,x,6.4,.15,S); add(B(.5,11.6,.3,.04),cream,x,6.4,.42,S); });
    [-12.75,12.65].forEach(x=>{ for(let i=0;i<5;i++) add(B(.2,8.4,.26,.03),i===2?gold:sandD,x-1+i*.5,7.6,.08,S); add(B(2.7,.35,.5,.04),cream,x,12,.12,S); add(B(2.7,.35,.5,.04),cream,x,3.3,.12,S); });
    add(B(20.4,6.6,.24,.05),sandD,0,7.6,.06,S); [4.25,10.95].forEach(y=>{add(B(21,.34,.5,.04),gold,0,y,.12,S); add(B(21,.14,.36,0),cream,0,y+(y>7?.36:-.36),.1,S);});
    'CINEMA'.split('').forEach((c,i)=>{ letter(c,4.3,1,.16,wineD,-7.9+i*3.16,7.6,.16,S,.18); letter(c,4.3,1,.34,cream,-7.9+i*3.16,7.6,.2,S); });
    for(let x=-10;x<=10;x+=.62) [4.25,10.95].forEach(y=>add(sph,bulb,x,y,.4,S)); [-10.35,10.35].forEach(x=>{add(B(.34,6.9,.5,.04),gold,x,7.6,.12,S); for(let y=4.9;y<10.6;y+=.62) add(sph,bulb,x,y,.4,S);});
    for(let y=0;y<6;y++) for(let x=0;x<14;x++) if((x+y)%2) add(B(.72,.24,.1,0),sandD,-9.9+x*1.52+(y%2)*.1,1.72+y*.38,.03,S);
    [-7.5,7.5].forEach(x=>{ add(B(2.5,2.9,.3,.04),cream,x,1.75,.1,S); [-.52,.52].forEach(e=>{add(B(1,2.3,.16,.03),wine,x+e,1.4,.24,S); add(B(.7,.08,.1),gold,x+e,1.35,.35,S);}); add(B(2.9,.2,1.05,.04),plum,x,3.05,.55,S); add(B(2.9,.12,.1),gold,x,3.05,1.07,S); add(B(2.6,.16,1,.03),concD,x,.28,.55,S); add(B(.8,.34,.5,.02),amber,x,3.45,.1,S); });
    [-9.1,-3,3,9.1].forEach(x=>{ add(B(.24,.7,.3,.03),gold,x,3.0,.15,S); add(cyl(.28,.14,.45,10),white,x,3.4,.32,S); });
    // upper tier walls: vertical ribs
    for(let j=1;j<3;j++) for(let x=0;x<17;x++) add(B(.42,1.5,.26,.04),x%2?cream:sandD,-19+x*1.7+j*.9+1,T[j][3]-2.6,k*(T[j][2]+.03));
  });
  // rear wall: scenery door, exits, ribs, ladder, louvres
  { const x=X0; [-13.9,13.9].forEach(z=>{add(cyl(.13,.13,12.2,8),greyD,x-.22,6.35,z); add(B(.5,.5,.6,.03),greyD,x-.2,12.3,z); [2,5,8,11].forEach(y=>add(B(.4,.12,.4),steel,x-.15,y,z));});
    for(let i=0;i<13;i++) if(Math.abs(i-6)>1) add(B(.45,11,.7,.05),i%2?sandL:cream,x-.05,7,-13.2+i*2.2); add(B(.4,6,5.6,.05),cream,x-.05,3.2,0); add(B(.3,5.2,4.6,.03),wine,x-.18,2.9,0); for(let i=0;i<10;i++) add(B(.12,.08,4.5),wineD,x-.34,.7+i*.5,0);
    add(B(.8,.24,6,.04),plum,x-.3,6.35,0); [-1,1].forEach(k=>{ add(B(.5,1.6,1.7,.03),dark,x-.05,9.2,k*1.3); for(let i=0;i<7;i++) add(B(.12,.1,1.6),greyD,x-.3,8.55+i*.21,k*1.3); add(B(.3,2.5,1.3,.03),plum,x-.12,1.5,k*4.45); add(B(.55,.14,1.5,.03),cream,x-.3,2.9,k*4.45); });
    [-.28,.28].forEach(e=>add(B(.07,14.9,.07),steel,x-.62,7.75,7.7+e)); for(let y=.6;y<15;y+=.36) add(B(.05,.05,.56),steel,x-.62,y,7.7); [2,6,10,13.6].forEach(y=>[-.28,.28].forEach(e=>add(B(.6,.06,.06),steel,x-.35,y,7.7+e))); }

  // ================= rooftop plant =================
  const fan=(x,y,z,r)=>{add(cyl(r,r,.2,16),dark,x,y+.08,z); add(cyl(r*.3,r*.3,.26,8),gold,x,y+.1,z); [0,1].forEach(i=>add(B(+(r*1.8).toFixed(2),.05,.1),greyD,x,y+.2,z).rotation.y=i*PI/2+.5);};
  const unit=(x,y,z,w,h,d,n)=>{add(B(w+.3,.25,d+.3,.03),plumD,x,y+.1,z); add(B(w,h,d,.06),grey,x,y+.2+h/2,z); for(let i=0;i<n;i++) fan(x-w/2+(i+.5)*w/n,y+.2+h,z,Math.min(w/n,d)*.4); for(let i=0;i<5;i++) [-1,1].forEach(k=>add(B(w*.85,.08,.08),greyD,x,y+.45+i*h*.16,z+k*d/2));};
  [-1,1].forEach(k=>{ [-15,-7.5,2.5].forEach(x=>unit(x,14.65,k*12.9,3.6,1.3,1.8,2)); [-11.3,-2.4].forEach(x=>{add(cyl(.2,.2,1.2,8),greyD,x,15.2,k*12.9); add(cyl(.42,.2,.35,10),grey,x,15.9,k*12.9);}); [-15.5,-11.5,-3.5,.5].forEach(x=>{add(cyl(.45,.55,.7,12),greyD,x,18.95,k*9.2); add(new THREE.SphereGeometry(.62,12,8,0,PI*2,0,PI/2),grey,x,19.25,k*9.2);}); });
  unit(-13.6,22.25,0,4.6,1.9,4.2,2); [-1,1].forEach(k=>{unit(-6.6,22.25,k*3.4,4.2,1.4,2.4,2); add(B(4.6,.7,.9,.05),greyD,-9.8,22.75,k*2.2);});
  add(B(3,2.3,2.6,.05),sandL,-1.4,23.3,0); add(B(3.4,.24,3,.04),plum,-1.4,24.5,0); add(B(.12,1.9,.95,.03),wine,-2.95,23.25,0);

  // ================= curved front =================
  bow(R,53.2,.2,14.8,cream); bow(R+.18,53,.2,1.1,wineD);
  ring(R-.2,R+.35,52.6,8.5,9,gold); ring(R-.2,R+.3,52.6,12.9,13.8,team); ring(R-.2,R+.42,52.6,13.8,14.05,gold); ring(R-.8,R+.3,52.6,14.05,15.1,cream); bow(R-.9,51,14.7,14.95,plum);
  sweep(50,2.5,a=>on(a,R-3.6,15,B(.1,.12,5),plumD));
  sweep(51,2.55,(a,i)=>{ if(Math.abs(a)<10.5) return; on(a,R+.12,10.95,B(.36,3.9,.42,.05),i%2?cream:creamD); on(a+1.27,R+.02,10.95,B(.36,3.5,.12),i%4<2?amber:wine); on(a,R+.12,14.6,B(.55,1.5,.5,.05),i%2?gold:cream); });
  // stepped wings behind the blade
  [[5,15,6.6,17.6],[4.2,15.5,5.3,20.6],[3.4,15.9,4.1,24.2]].forEach(([a,b,z,h],i)=>{ plate(rect(a,b,z),14.5,h,i%2?creamD:cream); plate(rect(a-.15,b+.15,z+.15),h-.9,h-.6,gold); plate(rect(a-.2,b+.2,z+.2),h-.3,h+.25,i===2?team:cream); plate(rect(a+.3,b-.3,z-.3),h+.1,h+.32,plum);
    [-1,1].forEach(k=>{ for(let j=0;j<8;j++) add(B(.5,h-15.9-(i?i*2.9:0),.24,.04),j%2?wine:gold,a+1+j*1.3,(h+14.1+(i?i*2.9:0))/2+.2,k*(z+.05)); }); for(let e=-1;e<=1;e+=2) add(B(.3,h-15.6,.6,.04),gold,b+.02,(h+14.6)/2,e*(z-.7)); });

  // pylon roof: long skylight with glazing bars, seams and sun-ray fins
  add(B(7.4,.7,3.2,.08),cream,10.4,24.7,0); add(B(7,.3,2.8,.05),glass,10.4,25.05,0); for(let i=0;i<9;i++) add(B(.12,.2,2.9),gold,7.1+i*.82,25.15,0); add(B(7.1,.2,.14),gold,10.4,25.16,0);
  for(let i=0;i<10;i++) [-1,1].forEach(k=>add(B(.1,.1,1.9),plumD,4.6+i*1.15,24.55,k*2.75));

  // ================= marquee: glowing curved lightbox =================
  const MR=R+5.05, MA=41, Y0=4.7, Y1=8.1;
  ring(R-.3,MR-.25,MA,Y0+.1,Y1-.1,wine); ring(R-.2,MR-.6,MA-.7,Y0,Y0+.13,white);
  ring(MR-.4,MR-.12,MA-.4,Y0+.45,Y1-.45,white); [[Y0,Y0+.5],[Y1-.5,Y1]].forEach(([a,b],i)=>ring(MR-.6,MR+(i?.12:.05),MA,a,b,i?team:gold));
  ring(R,MR-.7,MA-1,Y1-.12,Y1+.03,plum); ring(MR-1.9,MR-1.6,MA-3,Y1,Y1+.22,neon); sweep(MA-2,3.1,a=>{if(Math.abs(a)>9) on(a,R+2.0,Y1+.05,B(.12,.14,3.6),gold);});
  sweep(MA-.8,1.6,a=>{on(a,MR+.02,Y0+.25,sph,bulb); on(a,MR+.1,Y1-.25,sph,bulb);});
  sweep(MA-3,3.4,a=>[1.1,2.4,3.7].forEach(d=>on(a,R+d,Y0-.02,sph,bulb)));
  [-1,1].forEach(k=>{ const g=group(CX+Math.cos(MA*D2)*(R+2.5),(Y0+Y1)/2,k*Math.sin(MA*D2)*(R+2.5)); g.rotation.y=k>0?-MA*D2:PI+MA*D2; add(B(4.7,2.5,.3,.04),white,0,0,0,g); [-1,1].forEach(e=>add(B(5,.4,.5,.04),gold,0,e*1.45,0,g));
      'NOW'.split('').forEach((c,i)=>letter(c,1.5,.9,.1,wine,-1.35+i*1.35,.05,.14,g)); });
  ['NOW','SHOWING'].forEach((w,s)=>{ const n=w.length,st=s?4.05:5.2,c=s?-23.4:23; w.split('').forEach((ch,i)=>{const a=c-(i-(n-1)/2)*st,g=group(CX+Math.cos(a*D2)*(MR-.13),(Y0+Y1)/2,Math.sin(a*D2)*(MR-.13)); g.rotation.y=PI/2-a*D2; letter(ch,1.85,.95,.12,wine,0,0,0,g);}); });
  // tie rods from facade to marquee
  [-34,-24,24,34].forEach(a=>{const g=group(CX+Math.cos(a*D2)*R,0,Math.sin(a*D2)*R); g.rotation.y=PI/2-a*D2; const l=Math.hypot(3.9,4.6),m=add(cyl(.09,.09,l,8),gold,0,(Y1+12.7)/2,1.95,g); m.rotation.x=-Math.atan2(3.9,4.6); add(cyl(.3,.3,.3,10),gold,0,12.6,.1,g).rotation.x=PI/2; add(cyl(.28,.28,.3,10),gold,0,Y1+.1,3.9,g);});

  // ================= lobby doors, poster cases, ticket booth =================
  sweep(49,7,(a,i,n)=>{ if(Math.abs(a)<2) return; const door=Math.abs(a)<30;
    if(door){ on(a,R+.06,2.55,B(2.0,4.0,.2,.03),glass); [-.98,0,.98].forEach(e=>on(a+e*3.1,R+.12,2.55,B(.14,4.1,.28,.03),gold)); on(a,R+.14,3.1,B(2.0,.14,.26),gold); on(a,R+.14,.75,B(2.0,.6,.24,.02),gold); [-.2,.2].forEach(e=>on(a+e*3.1,R+.3,1.7,B(.07,.9,.1),gold)); on(a,R+.16,3.85,B(1.7,.8,.1),amber); }
    else { on(a,R+.1,2.7,B(1.9,3.1,.3,.05),gold); on(a,R+.2,2.7,B(1.55,2.7,.22),i%2?wine:plumL); on(a,R+.26,3.2,B(1.0,1.0,.16,.03),i%2?amber:white); [2.2,1.9,1.62].forEach((y,j)=>on(a,R+.28,y,B(1.2-j*.25,.13,.1),white)); on(a,R+.2,4.35,B(1.9,.14,.5,.03),neon); }
    if(i<n) on(a+3.5,R+.12,2.6,B(.3,4.4,.36,.05),creamD); });
  { const x=R+CX+1.5; add(cyl(1.35,1.45,1.35,20),wine,x,.9,0); add(cyl(1.22,1.22,2.3,20),glass,x,2.6,0); for(let i=0;i<12;i++){const a=i*PI/6; add(B(.1,2.4,.1),gold,x+Math.cos(a)*1.24,2.6,Math.sin(a)*1.24);} add(cyl(1.5,1.4,.25,20),gold,x,1.6,0); add(cyl(1.55,1.45,.35,20),gold,x,3.85,0); add(cyl(.7,1.4,.75,20),wine,x,4.35,0); }

  // ================= CINEMA blade: wedge with two slanted faces =================
  { const V=[[21.45,0],[15.3,3.7],[15.3,-3.7]], y0=8.05, y1=29.6, ym=(y0+y1)/2, H=y1-y0, cx=17.2, sc=(k,p=V)=>p.map(([x,z])=>[cx+(x-cx)*k,z*k]);
    plate(V,y0,y1,wine); plate(sc(1.05),y0,y0+.6,gold); plate(sc(1.03),y1-.5,y1,gold);
    [[1.06,1.1,team],[.82,1.2,gold],[.64,1.3,team],[.42,1.3,gold],[.2,1.3,team]].reduce((y,[k,h,m])=>{plate(sc(k),y,y+h,m); return y+h-.03;},y1); add(cyl(.05,.12,2.2,8),gold,cx,36.6,0); add(new THREE.SphereGeometry(.34,10,8),bulb,cx,37.7,0);
    add(cyl(.42,.42,H,12),gold,21.3,ym,0); for(let y=y0+.9;y<y1-.4;y+=.62) add(sph,bulb,21.7,y,0);
    [1,-1].forEach(k=>{ const a=k>0?V[1]:V[0], b=k>0?V[0]:V[2], l=Math.hypot(b[0]-a[0],b[1]-a[1]), g=group((a[0]+b[0])/2,ym,(a[1]+b[1])/2); g.rotation.y=-Math.atan2(b[1]-a[1],b[0]-a[0]);
      const u=-k*.12; add(B(5.7,H-1.7,.2,.04),wineD,u,0,.06,g); [-1,1].forEach(e=>{ add(B(.34,H-1.2,.5,.05),gold,u+e*2.95,0,.12,g); add(B(.13,H-2.4,.16),neon,u+e*2.5,0,.2,g); for(let y=-H/2+1;y<H/2-.8;y+=.62) add(sph,bulb,u+e*2.95,y,.42,g); });
      'CINEMA'.split('').forEach((c,i)=>{const y=H/2-2.35-i*3.36; letter(c,2.85,c==='M'?1.55:1.65,.12,wine,u,y,.18,g,.16); letter(c,2.85,c==='M'?1.55:1.65,.4,neon,u,y,.24,g);}); });
    // back of the blade above the roofline
    add(B(.2,20,1.6,.03),team,15.25,19,0); for(let i=0;i<9;i++) add(B(.24,.14,7.1),gold,15.26,14.6+i*1.75,0); }
}});
