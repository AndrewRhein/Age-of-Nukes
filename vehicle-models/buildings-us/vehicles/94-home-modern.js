registerVehicle({ id:'home-modern', name:'Modern House', nation:'United States', role:'Stacked contemporary home with solar roof and glass-railed terraces', build(K){
  const {THREE, add, box, cyl, frustum, group, paint, M, mats, team} = K;
  const white=paint(0xf4f2ec), white2=M(0xdcd9d0), seam=M(0xb9b6ac), grass=paint(0x5c8f3c), conc=M(0xcfcabd), conc2=M(0xbdb8ab), char=M(0x33363a), alu=M(0x8e9498,{roughness:.6}),
    WOOD=[M(0xa9672f),M(0x9a5a28),M(0xb67339),M(0x8e5226)], woodD=M(0x6a3c1c), STONE=[M(0x55585c),M(0x4a4d51),M(0x616468),M(0x6b6c6c)], gd=M(0x3c3f43),
    GL=[mats.glass,M(0x2b6482,{roughness:.3}),M(0x183f56,{roughness:.35}),M(0x3a7690,{roughness:.3})], rail=M(0x9cc7d3,{roughness:.25,transparent:true,opacity:.5}), lamp=M(0xffe2a0),
    roofG=paint(0xa9aaa6), gravel=paint(0x8d8b84), cell=M(0x15223a,{roughness:.35}), cell2=M(0x1d2f50,{roughness:.35}), line=M(0xc9d2da), water=M(0x35b3c4,{roughness:.2});
  let sd=23; const rnd=()=>(sd=(sd*16807)%2147483647)/2147483647, any=a=>a[(rnd()*a.length)|0];
  const GC={}, memo=(k,f)=>GC[k]||(GC[k]=f()), B=(w,h,d,b=0)=>memo([w,h,d,b].map(v=>v.toFixed(3)).join(),()=>box(w,h,d,b)), C=(r,h,s=10)=>memo('c'+[r,h,s],()=>cyl(r,r,h,s));
  // box from its min and max corners
  const bx=(x0,x1,y0,y1,z0,z1,mat,b=.02,p)=>add(B(x1-x0,y1-y0,z1-z0,b),mat,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,p);
  const ROT={'+X':Math.PI/2,'-X':-Math.PI/2,'+Z':0,'-Z':Math.PI};
  // wall frame: origin at wall centre, local +z out of the wall, local x along it
  const on=(s,a,y,off)=>{ const g=s[1]=='X'?group(off,y,a):group(a,y,off); g.rotation.y=ROT[s]; return g; };

  // big glazing: dark frame, separate panes, mullions
  function glaze(g,w,h,cols,rows=1,o={}){
    add(B(w,h,.08),char,0,h/2,.04,g); const cw=(w-.1)/cols, tr=o.tr||0, hs=rows==2?[h*.28,h*.72-.1]:[h-.1];
    let y=.05; for(const rh of hs){ for(let i=0;i<cols;i++) add(B(cw-.07,rh-.06,.04),any(GL),-w/2+.05+(i+.5)*cw,y+rh/2,.1,g); y+=rh; }
    for(let i=0;i<=cols;i++) add(B(.07,h,.09),char,-w/2+.05+i*cw-(i==0?.015:i==cols?-.015:0),h/2,.12,g);
    for(const yy of rows==2?[.04,h*.28+.05,h-.04]:[.04,h-.04]) add(B(w,.08,.1),char,0,yy,.125,g);
    if(o.handles) for(let i=1;i<cols;i+=2) for(const s of [-1,1]) add(B(.03,.6,.05),alu,-w/2+.05+i*cw+s*.09,1.05,.18,g);
    if(o.sill) add(B(w+.16,.07,.22),alu,0,-.03,.11,g);
  }
  // timber board cladding
  function boards(g,w,h,sp=.2,d=.06){ add(B(w,h,.03),woodD,0,h/2,.015,g); const n=Math.round(w/sp), st=w/n; for(let i=0;i<n;i++) add(B(st-.045,h,d),any(WOOD),-w/2+(i+.5)*st,h/2,.02+d/2,g); }
  // split-stone cladding: staggered courses
  function stone(g,w,h,ch=.35,L=.95){ const n=Math.round(h/ch), c=h/n; for(let r=0;r<n;r++){ let x=-w/2, k=r%2?.5:1; while(x<w/2-.01){ let l=Math.min(L*k*(.85+rnd()*.35),w/2-x); if(w/2-x-l<.3) l=w/2-x; k=1; add(B(l-.03,c-.03,.07),any(STONE),x+l/2,(r+.5)*c,.035,g); x+=l; } } }
  // frameless glass balustrade along x or z
  function balus(x0,z0,x1,z1,y,h=1.0){ const dx=x1-x0, dz=z1-z0, L=Math.hypot(dx,dz), n=Math.max(1,Math.round(L/1.35)), alongZ=Math.abs(dz)>Math.abs(dx);
    const S=(l,hh,t)=>alongZ?B(t,hh,l):B(l,hh,t);
    add(S(L,.12,.1),alu,(x0+x1)/2,y+.06,(z0+z1)/2); add(S(L+.05,.06,.08),char,(x0+x1)/2,y+h,(z0+z1)/2);
    for(let i=0;i<n;i++) add(S(L/n-.08,h-.14,.03),rail,x0+dx*(i+.5)/n,y+h/2+.02,z0+dz*(i+.5)/n);
    for(let i=0;i<=n;i++) add(B(.06,h,.06),alu,x0+dx*i/n,y+h/2,z0+dz*i/n); }
  // timber deck, boards along z
  function deck(x0,x1,z0,z1,y){ bx(x0,x1,y-.03,y+.03,z0,z1,woodD,0); const n=Math.round((x1-x0)/.27), st=(x1-x0)/n; for(let i=0;i<n;i++) add(B(st-.035,.05,z1-z0),any(WOOD),x0+(i+.5)*st,y+.055,(z0+z1)/2); }
  const team3=(s,a0,a1,y,off,h)=>{ const g=on(s,(a0+a1)/2,y,off), w=a1-a0, n=Math.max(1,Math.round(w/2.1)); for(let i=0;i<n;i++) add(B(w/n-.05,h,.07),team,-w/2+(i+.5)*w/n,0,.035,g); };
  const spot=(x,y,z)=>{ add(C(.1,.05),lamp,x,y,z); };
  const upDown=g=>{ add(B(.12,.34,.14),char,0,0,.07,g); add(B(.08,.03,.1),lamp,0,.18,.07,g); add(B(.08,.03,.1),lamp,0,-.18,.07,g); };

  // ---------- pad ----------
  bx(-6.99,6.99,0,.12,-9.99,9.99,grass);
  bx(-6.6,3.9,.1,.2,-8.9,9.7,conc);
  for(let i=0;i<3;i++) for(let j=0;j<4;j++) bx(3.92+i*1.02,4.9+i*1.02,.1,.18,5.0+j*1.08,6.04+j*1.08,(i+j)%2?conc:conc2);
  for(let i=0;i<4;i++) bx(3.95+i*.76,4.6+i*.76,.1,.2,1.3,3.7,i%2?conc:conc2);

  for(let i=0;i<3;i++) for(let j=0;j<9;j++) bx(3.92+i*.92,4.79+i*.92,.1,.2,-8.75+j*1.08,-7.72+j*1.08,(i*2+j)%3?conc:conc2);
  // ---------- levels ----------
  const A={x0:-6.2,x1:3.6,z0:-8.5,z1:9.4,y:3.5}, F={x0:-6.5,x1:6.7,z0:-9.75,z1:3.2,y0:3.5,y1:7.1}, U={x0:-6.0,x1:2.4,z0:-4.4,z1:7.6,y0:7.1,y1:10.6};
  bx(A.x0,A.x1,.15,A.y,A.z0,A.z1,gd);
  // ground floor cladding
  stone(on('-Z',(A.x0+A.x1)/2,.2,A.z0),A.x1-A.x0,3.28); stone(on('+Z',(A.x0+A.x1)/2,.2,A.z1),A.x1-A.x0,2.85);
  stone(on('-X',6.9,.2,A.x0),5.0,2.85); stone(on('-X',-7.4,.2,A.x0),2.2,3.28);
  glaze(on('+X',-3.75,.2,A.x1),9.3,3.2,7,2,{handles:1}); stone(on('+X',1.15,.2,A.x1),.5,3.28);
  { const g=on('+X',2.95,.2,A.x1); boards(g,3.1,3.28); add(B(1.75,2.85,.1),char,-.25,1.42,.1,g); add(B(1.5,2.7,.08),team,-.25,1.38,.16,g); for(const y of [.55,1.1,1.65,2.2]) add(B(.9,.05,.04),alu,-.4,y,.21,g); add(B(.06,1.7,.1),alu,.3,1.35,.25,g); add(B(.45,2.75,.1),GL[1],1.0,1.42,.1,g); upDown(on('+X',2.0,2.0,A.x1+.08)); bx(A.x1,A.x1+1.0,.1,.27,2.0,4.4,conc2); }
  { const g=on('+X',6.95,.2,A.x1); add(B(4.9,2.85,.05),white2,0,1.42,.025,g); add(B(4.15,2.6,.08),char,0,1.3,.06,g); for(let r=0;r<5;r++) for(let c=0;c<4;c++) add(B(.96,.46,.05),r==4||c==3?GL[(r+c)%4]:alu,-1.5+c*1.0,.3+r*.5,.12,g); for(const s of [-1,1]) upDown(on('+X',6.95+s*2.25,1.9,A.x1+.05)); }
  glaze(on('-X',-1.0,.2,A.x0),10.4,3.2,8,2,{handles:1});
  for(const x of [-4.6,-1.3,2.0]) glaze(on('+Z',x,1.45,A.z1+.05),2.1,1.0,3,1,{sill:1}); for(const x of [-4.3,.3]) glaze(on('-Z',x,.9,A.z0-.05),1.0,2.1,1,2,{sill:1});
  glaze(on('-X',7.0,1.3,A.x0-.05),2.6,1.15,3,1,{sill:1});
  // garage-roof slab: white fascia with team stripe, lower terrace
  bx(A.x0-.25,A.x1+.35,A.y-.35,A.y+.3,F.z1-.1,A.z1+.3,white); 
  team3('+Z',A.x0-.15,A.x1+.25,A.y-.02,A.z1+.3,.32); team3('+X',F.z1+.1,A.z1+.2,A.y-.02,A.x1+.35,.32); team3('-X',F.z1+.1,A.z1+.2,A.y-.02,A.x0-.25,.32);
  deck(A.x0+.05,A.x1+.1,F.z1+.1,A.z1+.05,A.y+.32);
  balus(A.x1+.22,F.z1+.15,A.x1+.22,A.z1+.17,A.y+.3); balus(A.x0-.12,A.z1+.17,A.x1+.22,A.z1+.17,A.y+.3); balus(A.x0-.12,F.z1+.15,A.x0-.12,A.z1+.17,A.y+.3);

  // ---------- first floor: white picture-frame box, cantilevered over the entrance ----------
  const gx=F.x1-1.15, fz=(F.z0+F.z1)/2, fw=F.z1-F.z0;
  bx(F.x0+.3,gx,F.y0+.05,F.y1-.05,F.z0+.05,F.z1-.05,white,0);
  bx(F.x0,F.x1,F.y1-.42,F.y1+.12,F.z0,F.z1,white); bx(F.x0,F.x1,F.y0-.02,F.y0+.4,F.z0,F.z1,white); bx(F.x0,F.x1,F.y0+.3,F.y1-.3,F.z0,F.z0+.4,white); bx(F.x0,F.x1,F.y0+.3,F.y1-.3,F.z1-.4,F.z1,white);
  for(let i=0;i<11;i++) bx(A.x1+.1,F.x1-.12,F.y0-.07,F.y0,A.z0+.1+i*1.06,A.z0+1.13+i*1.06,WOOD[i%4],0);
  for(let i=0;i<7;i++) spot(5.2,F.y0-.09,-7.6+i*1.65);
  glaze(on('+X',-4.7,F.y0+.4,gx),8.2,2.78,6,1,{handles:1}); boards(on('+X',1.1,F.y0+.4,gx),3.35,2.78); glaze(on('+X',1.1,F.y0+.8,gx+.06),1.1,1.9,1,2,{sill:1}); 
  balus(F.x1-.12,F.z0+.45,F.x1-.12,F.z1-.45,F.y0+.4,.95); for(let i=0;i<6;i++) spot(gx+.6,F.y1-.43,-8.6+i*2.1);
  team3('+X',F.z0+.05,F.z1-.05,F.y1-.15,F.x1,.3); team3('-X',F.z0+.05,F.z1-.05,F.y1-.15,F.x0,.3); team3('-Z',F.x0+.05,F.x1-.05,F.y1-.15,F.z0,.3);
  // rear: ribbon glazing behind timber fins
  glaze(on('-X',fz,F.y0+.42,F.x0+.3),fw-.85,2.74,9,1); for(let i=0;i<38;i++) if(i%19<12) bx(F.x0+.02,F.x0+.24,F.y0+.4,F.y1-.42,F.z0+.62+i*.32,F.z0+.7+i*.32,any(WOOD),0);
  // side wall: slot windows, timber panel, render joints
  glaze(on('-Z',3.0,4.4,F.z0),4.6,1.3,5,1,{sill:1}); boards(on('-Z',-2.0,F.y0+.42,F.z0),2.6,2.7); glaze(on('-Z',-2.0,4.3,F.z0-.03),1.4,1.8,2,1,{sill:1}); glaze(on('-Z',-5.0,4.9,F.z0),1.6,.8,2,1,{sill:1});
  for(const x of [-3.7,.3,5.9]) bx(x-.02,x+.02,F.y0+.4,F.y1-.45,F.z0-.03,F.z0+.05,seam,0);
  // terrace side: sliding doors
  glaze(on('+Z',-2.6,A.y+.38,F.z1),5.6,2.75,5,1,{handles:1}); for(const x of [.75,2.0]) upDown(on('+Z',x,5.4,F.z1)); 
  glaze(on('+Z',4.15,4.3,F.z1),2.4,1.7,3,1,{sill:1}); for(const x of [2.65,5.6]) bx(x-.02,x+.02,F.y0+.4,F.y1-.45,F.z1-.02,F.z1+.03,seam,0);
  bx(1.35,1.39,F.y0+.4,F.y1-.45,F.z1-.02,F.z1+.03,seam,0);

  // ---------- upper terrace on top of the white box ----------
  const ty=F.y1+.14; deck(U.x1+.05,F.x1-.3,F.z0+.3,F.z1-.3,ty); deck(-2.35,U.x1+.05,F.z0+.3,U.z0-.1,ty); bx(F.x0+.3,-2.4,ty-.05,ty+.04,F.z0+.3,U.z0,gravel,0);
  balus(F.x1-.15,F.z0+.15,F.x1-.15,F.z1-.15,F.y1+.1); balus(F.x0+.15,F.z0+.15,F.x1-.15,F.z0+.15,F.y1+.1); balus(U.x1+.1,F.z1-.15,F.x1-.15,F.z1-.15,F.y1+.1); balus(F.x0+.15,F.z0+.15,F.x0+.15,U.z0-.2,F.y1+.1);
  // pergola standing on the terrace corner
  { const x0=-1.9,x1=5.4,z0=-9.1,z1=-5.0,y=9.75; for(const x of [x0,(x0+x1)/2,x1]) for(const z of [z0,z1]){ bx(x-.08,x+.08,ty,y,z-.08,z+.08,char,0); bx(x-.17,x+.17,ty+.05,ty+.14,z-.17,z+.17,alu,0); }
    for(const z of [z0,z1]) bx(x0-.25,x1+.25,y,y+.2,z-.07,z+.07,char,0); for(const x of [x0,(x0+x1)/2,x1]) bx(x-.07,x+.07,y,y+.18,z0,z1,char,0);
    for(let i=0;i<27;i++) bx(x0-.2+i*.29,x0-.1+i*.29,y+.18,y+.4,z0-.3,z1+.3,WOOD[i%4],0); }

  // ---------- top floor: timber box laid across, flying over the lower terrace ----------
  const uz=(U.z0+U.z1)/2, ul=U.z1-U.z0, ux=(U.x0+U.x1)/2, uw=U.x1-U.x0, ge=U.z1-.9;
  bx(U.x0+.05,U.x1-.05,U.y0,U.y1-.1,U.z0+.05,ge,woodD,0);
  bx(U.x0,U.x1,U.y0-.03,U.y0+.32,F.z1-.05,U.z1,char); bx(U.x0,U.x1,U.y1-.4,U.y1,U.z0,U.z1,char); bx(U.x0,U.x0+.3,U.y0+.3,U.y1-.3,ge-.1,U.z1,WOOD[1]); bx(U.x1-.3,U.x1,U.y0+.3,U.y1-.3,ge-.1,U.z1,WOOD[1]);
  for(let i=0;i<16;i++) bx(U.x0+.12+i*.51,U.x0+.59+i*.51,U.y0-.09,U.y0-.02,F.z1+.04,U.z1-.08,WOOD[(i*3)%4],0); for(let i=0;i<4;i++) for(const z of [4.6,6.4]) spot(-4.8+i*2,U.y0-.11,z);
  glaze(on('+Z',ux,U.y0+.32,ge),uw-.6,2.78,5,1,{handles:1}); balus(U.x0+.32,U.z1-.12,U.x1-.32,U.z1-.12,U.y0+.32,.95);
  // front: sliders to the terrace, batten screen
  boards(on('+X',5.2,U.y0+.3,U.x1-.05),4.75,2.8,.19,.09); boards(on('+X',-3.95,U.y0+.02,U.x1-.05),.9,3.08,.19,.09); glaze(on('+X',-.35,U.y0+.18,U.x1-.05),6.3,2.9,5,1,{handles:1}); glaze(on('+X',5.0,U.y0+.95,U.x1+.03),2.2,1.5,2,1,{sill:1});
  bx(U.x1-.05,U.x1+1.5,U.y1-.5,U.y1-.32,-3.6,2.9,white); for(let i=0;i<4;i++) spot(U.x1+.9,U.y1-.52,-2.8+i*1.65); 
  boards(on('-X',uz,U.y0+.02,U.x0+.05),ul-.02,3.08,.19,.09); for(const z of [-2.6,.4,3.4,6.0]) glaze(on('-X',z,U.y0+.75,U.x0-.03),z==.4?2.4:1.5,1.75,z==.4?3:2,1,{sill:1});
  boards(on('-Z',(U.x1-2.4)/2,U.y0+.1,U.z0+.05),U.x1+2.35,3.0,.19,.09); glaze(on('-Z',.2,U.y0+.18,U.z0-.03),2.6,2.4,3,1,{handles:1});
  for(const x of [U.x0+.35,U.x1-.35]){ bx(x-.09,x+.09,A.y+.3,U.y0+.02,U.z1-.75,U.z1-.57,alu,0); bx(x-.2,x+.2,A.y+.36,A.y+.46,U.z1-.86,U.z1-.46,char,0); }
  // roof: parapet with team stripe, solar array, plant
  team3('+X',U.z0+.02,U.z1-.02,U.y1-.17,U.x1,.36); team3('-X',U.z0+.02,U.z1-.02,U.y1-.17,U.x0,.36); team3('+Z',U.x0+.02,U.x1-.02,U.y1-.17,U.z1,.36); team3('-Z',-2.35,U.x1-.02,U.y1-.17,U.z0,.36);
  bx(U.x0+.2,U.x1-.2,U.y1-.05,U.y1+.06,U.z0+.2,U.z1-.2,roofG,0);
  bx(U.x0-.05,U.x0+.25,U.y1,U.y1+.26,U.z0,U.z1+.05,white); bx(U.x1-.25,U.x1+.05,U.y1,U.y1+.26,U.z0,U.z1+.05,white); bx(U.x0+.2,U.x1-.2,U.y1,U.y1+.26,U.z1-.25,U.z1+.05,white); bx(U.x0+.2,U.x1-.2,U.y1,U.y1+.26,U.z0,U.z0+.28,white);
  { const ry=U.y1+.06, pw=1.18, pd=1.95, t=.24; for(let r=0;r<3;r++){ const cx=U.x0+1.62+r*2.55; for(let i=0;i<7;i++){ const z=-1.0+i*(pw+.04), g=group(cx,ry+.42,z); g.rotation.z=-t;
        add(B(pd,.07,pw),line,0,0,0,g); for(let a=0;a<3;a++) for(let b=0;b<2;b++) add(B(pd/3-.06,.04,pw/2-.055),(a+b+i)%2?cell:cell2,(a-1)*(pd/3-.01),.04,(b-.5)*(pw/2-.01),g); }
      for(let i=0;i<=7;i+=1){ const z=-1.6+i*(pw+.04); bx(cx-.9,cx+.95,ry-.02,ry+.06,z-.04,z+.04,alu,0); bx(cx-.78,cx-.7,ry,ry+.58,z-.04,z+.04,alu,0); bx(cx+.7,cx+.78,ry,ry+.24,z-.04,z+.04,alu,0); } }
    for(const x of [-1.2,.6]){ const z=-3.1; bx(x-.6,x+.6,ry,ry+.85,z-.5,z+.5,white2); for(let i=0;i<5;i++) bx(x-.5,x+.5,ry+.14+i*.13,ry+.2+i*.13,z+.48,z+.54,char,0); add(C(.38,.06,14),char,x,ry+.87,z); add(C(.09,.05),alu,x,ry+.92,z); for(let i=0;i<3;i++) add(B(.7,.03,.09),alu,x,ry+.91,z).rotation.y=i*Math.PI/3; bx(x-.65,x+.65,ry-.03,ry+.05,z-.6,z+.6,char,0); }
    bx(1.35,1.95,ry,ry+.3,-3.5,-2.7,white2); bx(1.42,1.88,ry+.28,ry+.34,-3.43,-2.77,GL[3],0); add(C(.08,.6),alu,-2.1,ry+.28,-2.4); add(C(.13,.08),char,-2.1,ry+.6,-2.4); }

  for(let i=1;i<8;i++) bx(U.x0+.25,U.x1-.25,U.y1+.05,U.y1+.09,U.z0+.2+i*1.4,U.z0+.24+i*1.4,seam,0);   // membrane seams
  for(const [x,z] of [[2.42,F.z1-.02]]) bx(x,F.x1+.03,F.y1+.1,F.y1+.14,z-.3,z+.05,alu,0);

  // ---------- stone stair tower: the tallest element ----------
  { const x0=-6.05,x1=-2.45,z0=-7.6,z1=-4.35,h=13.0, cx=(x0+x1)/2, cz=(z0+z1)/2; bx(x0,x1,F.y1,h,z0,z1,gd,0);
    stone(on('+X',cz,F.y1+.18,x1),z1-z0,h-F.y1-.2); stone(on('-X',cz,F.y1+.18,x0),z1-z0,h-F.y1-.2); stone(on('-Z',cx,F.y1+.18,z0),x1-x0,h-F.y1-.2); stone(on('+Z',cx,U.y1+.3,z1),x1-x0,h-U.y1-.32);
    glaze(on('+X',cz-.75,F.y1+.2,x1+.05),1.0,2.4,1,1,{}); glaze(on('-Z',cx,F.y1+1.0,z0-.05),.8,3.9,1,2); glaze(on('-X',cz,F.y1+1.0,x0+-.05),.8,3.9,1,2); 
    for(const [s,a,o,w] of [['+X',cz,x1+.05,z1-z0+.16],['-X',cz,x0-.05,z1-z0+.16],['+Z',cx,z1+.05,x1-x0+.1],['-Z',cx,z0-.05,x1-x0+.1]]) add(B(w,.85,.08),team,0,h-.62,.04,on(s,a,0,o));
    bx(x0-.4,x1+.4,h,h+.22,z0-.4,z1+.4,white); bx(x0-.15,x1+.15,h+.2,h+.27,z0-.15,z1+.15,roofG,0); bx(cx-.7,cx+.7,h+.2,h+.42,cz-.7,cz+.7,white2); bx(cx-.58,cx+.58,h+.4,h+.47,cz-.58,cz+.58,GL[3],0); bx(cx-.03,cx+.03,h+.4,h+.5,cz-.58,cz+.58,alu,0);
    for(const d of [0,.5]){ add(C(.15,1.0,12),alu,x0+.45,h+.7,z0+.45+d); add(C(.2,.08,12),char,x0+.45,h+1.22,z0+.45+d); add(C(.24,.05,12),char,x0+.45,h+1.34,z0+.45+d); add(C(.05,.2,6),char,x0+.45,h+1.27,z0+.45+d); } }

  // plunge pool on the lower terrace, skylights, downpipes
  { const x0=.1,x1=3.4,z0=7.85,z1=9.3,y=A.y+.38; bx(x0,x1,y,y+.55,z0,z1,white); bx(x0+.2,x1-.2,y+.5,y+.58,z0+.2,z1-.2,water,0); for(const z of [z0+.12,z1-.12]) bx(x0,x1,y+.54,y+.62,z-.13,z+.13,conc2,0); for(const x of [x0+.12,x1-.12]) bx(x-.13,x+.13,y+.54,y+.62,z0+.24,z1-.24,conc2,0); bx(x0-.4,x0+.02,y,y+.28,z0+.3,z1-.3,WOOD[0]); for(const z of [8.25,8.7]) { bx(x0+.1,x0+.14,y+.6,y+1.1,z-.02,z+.02,alu,0); bx(x0+.1,x0+.5,y+1.06,y+1.1,z-.02,z+.02,alu,0); bx(x0+.46,x0+.5,y+.55,y+1.1,z-.02,z+.02,alu,0);} }
  for(const x of [-5.4]) for(const z of [-9.0,-8.2]){ bx(x-.6,x+1.8,ty,ty+.2,z-.3,z+.3,white2); bx(x-.52,x+1.72,ty+.18,ty+.25,z-.22,z+.22,GL[3],0); }
  for(const z of [F.z0+.25,F.z1-.2]){ bx(F.x0-.1,F.x0,F.y0+.02,F.y1-.35,z-.05,z+.05,alu,0); }
}});
