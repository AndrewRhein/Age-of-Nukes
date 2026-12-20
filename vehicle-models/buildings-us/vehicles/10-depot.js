registerVehicle({ id:'depot', name:'Warehouse', nation:'United States', role:'Stores gathered resources', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- helpers ----------
  // box from extents
  function B(x0,x1,y0,y1,z0,z1,mat,bev=0.04,parent){
    const w=x1-x0,h=y1-y0,d=z1-z0;
    return add(box(w,h,d,bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2, parent);
  }
  // box from centre + size
  function C(w,h,d,mat,x,y,z,parent,bev=0.04){ return add(box(w,h,d,bev), mat, x,y,z, parent); }
  // vertical cylinder from y0 to y1
  function VC(r,y0,y1,mat,x,z,parent,seg=10,r2){ return add(cyl(r, r2===undefined?r:r2, y1-y0, seg), mat, x,(y0+y1)/2,z,parent); }
  // cylinder along X / Z
  function XC(r,x0,x1,mat,y,z,parent,seg=10){ const m=add(cyl(r,r,x1-x0,seg),mat,(x0+x1)/2,y,z,parent); m.rotation.z=PI/2; return m; }
  function ZC(r,z0,z1,mat,x,y,parent,seg=10){ const m=add(cyl(r,r,z1-z0,seg),mat,x,y,(z0+z1)/2,parent); m.rotation.x=PI/2; return m; }
  // rod between two points
  function ROD(a,b,r,mat,parent,seg=6){
    const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), d=vb.clone().sub(va), L=d.length();
    const m=add(cyl(r,r,L,seg),mat,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,parent);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
    return m;
  }

  // ---------- materials ----------
  const asphalt = M(0x3d3f42), asphalt2 = M(0x46484b);
  const walk = paint(0xbdb8ad), apron = paint(0xa9a59b), curbM = paint(0xc9c5ba);
  const panelM = paint(0xd8d1c2), baseM = paint(0x8e8a82), revealM = M(0x56534e), coreM = M(0x4a4844);
  const copingM = M(0x9ea4a8, {roughness:0.6}), alum = M(0xa7adb2, {roughness:0.5}), darkAlum = M(0x3e4246, {roughness:0.6});
  const roofM = paint(0xb9b8b1), roofEdge = M(0xb9b8b2);
  const glass = mats.glass, glassL = M(0x8fb6c8, {roughness:0.3});
  const white = M(0xeceae4), yellow = M(0xe2b521), lineY = M(0xd8b22e), red = mats.red;
  const doorM = paint(0xc8ccce), sealM = M(0x202020), rubber = mats.rubber, steel = mats.steel, dark = mats.dark;
  const T = team;

  // ---------- site plan ----------
  // lot X[-25,25] (front +X), Z[-17,17]. Building X[-4,19] Z[-11.5,4.5]; truck court behind (−X); truck lane along −Z; staff parking along +Z.
  const LX0=-25, LX1=25, LZ0=-17, LZ1=17, G=0.1; // G = lot surface height
  const BX0=-4, BX1=19, BZ0=-11.5, BZ1=4.5, WT=0.25, RH=9.9, PH=10.6; // walls, roof, parapet

  // lot surface
  B(LX0,LX1,0,G,LZ0,LZ1,asphalt,0.02);
  // concrete dock apron
  B(-16,BX0,G-0.02,G+0.02,BZ0-0.5,BZ1+0.5,apron,0.01);
  // building foundation strip / slab edge
  B(BX0-0.15,BX1+0.15,G-0.02,G+0.12,BZ0-0.15,BZ1+0.15,walk,0.02);

  // ---------- warehouse shell ----------
  // dark core (shows in panel joints)
  B(BX0+WT-0.02,BX1-WT+0.02,G,RH,BZ0+WT-0.02,BZ1-WT+0.02,coreM,0.02);
  // roof membrane
  B(BX0+WT-0.05,BX1-WT+0.05,RH-0.1,RH+0.06,BZ0+WT-0.05,BZ1-WT+0.05,roofM,0.02);

  // office corner (front-right): glazed 2-storey block, taller parapet
  const OX0=12.5, OX1=19.6, OZ0=-1.2, OZ1=5.1, OG=8.2, OH=11.4;

  // tilt-up panel walls. face: 'x+','x-','z+','z-'; spans along the face; each panel gets base band, reveals, team accent band
  const panelsAll=[];
  function wallFace(face, spans){
    for(const [a0,a1] of spans){
      const g=0.035; // half joint
      let m;
      if(face==='x+'||face==='x-'){
        const xo = face==='x+'?BX1:BX0, xi = face==='x+'?BX1-WT:BX0+WT, s = face==='x+'?1:-1;
        m=B(Math.min(xo,xi),Math.max(xo,xi),G,PH,a0+g,a1-g,panelM,0.05);
        const fx=xo+s*0.015, x0=Math.min(xo-s*0.01,fx+s*0.01), x1=Math.max(xo-s*0.01,fx+s*0.01);
        B(x0,x1,G,1.35,a0+g+0.02,a1-g-0.02,baseM,0.01);           // painted base band
        B(x0,x1,1.35,1.43,a0+g+0.02,a1-g-0.02,revealM,0.005);    // reveal
        B(x0,x1,5.6,5.68,a0+g+0.02,a1-g-0.02,revealM,0.005);     // reveal
        B(Math.min(xo-s*0.01,xo+s*0.03),Math.max(xo-s*0.01,xo+s*0.03),8.55,9.25,a0+g+0.02,a1-g-0.02,T,0.01); // team accent band
        B(x0,x1,9.55,9.62,a0+g+0.02,a1-g-0.02,revealM,0.005);
        panelsAll.push({face,a0,a1,xo,s});
      } else {
        const zo = face==='z+'?BZ1:BZ0, zi = face==='z+'?BZ1-WT:BZ0+WT, s = face==='z+'?1:-1;
        m=B(a0+g,a1-g,G,PH,Math.min(zo,zi),Math.max(zo,zi),panelM,0.05);
        const fz=zo+s*0.015, z0=Math.min(zo-s*0.01,fz+s*0.01), z1=Math.max(zo-s*0.01,fz+s*0.01);
        B(a0+g+0.02,a1-g-0.02,G,1.35,z0,z1,baseM,0.01);
        B(a0+g+0.02,a1-g-0.02,1.35,1.43,z0,z1,revealM,0.005);
        B(a0+g+0.02,a1-g-0.02,5.6,5.68,z0,z1,revealM,0.005);
        B(a0+g+0.02,a1-g-0.02,8.55,9.25,Math.min(zo-s*0.01,zo+s*0.03),Math.max(zo-s*0.01,zo+s*0.03),T,0.01);
        B(a0+g+0.02,a1-g-0.02,9.55,9.62,z0,z1,revealM,0.005);
        panelsAll.push({face,a0,a1,zo,s});
      }
    }
  }
  wallFace('x-', [[-11.5,-7.5],[-7.5,-3.5],[-3.5,0.5],[0.5,4.5]]);
  wallFace('x+', [[-11.5,-6.25],[-6.25,OZ0]]);
  wallFace('z-', [[-4,1.75],[1.75,7.5],[7.5,13.25],[13.25,19]]);
  wallFace('z+', [[-4,1.5],[1.5,7],[7,OX0]]);
  // metal coping caps on parapet
  B(BX0-0.05,BX0+WT+0.05,PH,PH+0.08,BZ0-0.05,BZ1+0.05,copingM,0.02);
  B(BX1-WT-0.05,BX1+0.05,PH,PH+0.08,BZ0-0.05,OZ0,copingM,0.02);
  B(BX0-0.05,BX1+0.05,PH,PH+0.08,BZ0-0.05,BZ0+WT+0.05,copingM,0.02);
  B(BX0-0.05,OX0,PH,PH+0.08,BZ1-WT-0.05,BZ1+0.05,copingM,0.02);

  // office block
  B(OX0,OX1-0.06,G,OG,OZ0,OZ1-0.06,glass,0.02);                 // glazing volume
  B(OX0-0.05,OX1,OG,OH,OZ0-0.05,OZ1,panelM,0.05);               // solid fascia above glazing
  B(OX0+0.3,OX1-0.3,OH-0.05,OH+0.02,OZ0+0.25,OZ1-0.3,roofM,0.02); // office roof
  // fascia team bands (all four sides)
  B(OX1-0.01,OX1+0.04,9.6,10.4,OZ0+0.2,OZ1-0.2,T,0.01);
  B(OX0+0.2,OX1-0.2,9.6,10.4,OZ1-0.01,OZ1+0.04,T,0.01);
  B(OX0+0.2,OX1-0.2,9.6,10.4,OZ0-0.1,OZ0-0.05,T,0.01);
  B(OX0-0.1,OX0-0.05,10.65,11.15,OZ0+0.2,OZ1-0.2,T,0.01);
  // office coping
  B(OX0-0.1,OX1+0.05,OH,OH+0.1,OZ0-0.1,OZ1+0.05,copingM,0.02);

  // ================= STAGE 2: main features =================
  const chrome = M(0xc4c8cc, {roughness:0.35}), wood = M(0xb08d5a), woodD = M(0x8d6d42);
  const DH = G+1.22; // dock floor height

  // ---------- loading docks (rear wall, facing −X) ----------
  const DOCKS = [-9.5,-5.5,-1.5,2.5];
  DOCKS.forEach((zc,i) => {
    const xf = BX0; // wall face
    // dock wall below door: concrete face + bumpers
    B(xf-0.12,xf+0.02,G,DH,zc-1.5,zc+1.5,walk,0.02);
    // door frame (steel angle) and door
    B(xf-0.1,xf+0.02,DH,DH+3.1,zc-1.48,zc-1.36,steel,0.01);
    B(xf-0.1,xf+0.02,DH,DH+3.1,zc+1.36,zc+1.48,steel,0.01);
    B(xf-0.1,xf+0.02,DH+3.0,DH+3.12,zc-1.48,zc+1.48,steel,0.01);
    B(xf-0.07,xf+0.02,DH,DH+3.0,zc-1.36,zc+1.36,doorM,0.02);
    for(let k=1;k<6;k++) B(xf-0.085,xf-0.06,DH+k*0.5-0.02,DH+k*0.5+0.02,zc-1.34,zc+1.34,revealM,0.005);
    for(let k=0;k<4;k++){ const wz = zc-1.0+k*0.667; B(xf-0.09,xf-0.06,DH+2.1,DH+2.35,wz-0.22,wz+0.22,glass,0.005); }
    // dock seals (foam pads)
    B(xf-0.38,xf-0.01,DH-0.15,DH+3.3,zc-1.72,zc-1.4,sealM,0.04);
    B(xf-0.38,xf-0.01,DH-0.15,DH+3.3,zc+1.4,zc+1.72,sealM,0.04);
    B(xf-0.45,xf-0.01,DH+3.05,DH+3.55,zc-1.72,zc+1.72,sealM,0.04);
    B(xf-0.46,xf-0.44,DH+3.2,DH+3.3,zc-1.6,zc+1.6,yellow,0.005); // guide stripe on head pad
    // leveler lip and edge
    B(xf-0.3,xf+0.02,DH-0.07,DH,zc-1.05,zc+1.05,steel,0.01);
    B(xf-0.31,xf-0.24,DH-0.12,DH-0.06,zc-1.05,zc+1.05,yellow,0.005);
    // bumpers
    for(const s of [-1,1]){
      B(xf-0.25,xf-0.1,DH-0.55,DH-0.1,zc+s*1.12-0.14,zc+s*1.12+0.14,rubber,0.02);
      for(let k=0;k<3;k++) B(xf-0.26,xf-0.24,DH-0.5+k*0.15,DH-0.46+k*0.15,zc+s*1.12-0.13,zc+s*1.12+0.13,dark,0.003);
    }
    // vehicle restraint
    B(xf-0.32,xf-0.1,0.3,0.62,zc-0.35,zc+0.35,yellow,0.02);
    B(xf-0.45,xf-0.3,0.35,0.55,zc-0.12,zc+0.12,dark,0.01);
    // dock light on swing arm
    const lz = zc+1.92;
    B(xf-0.08,xf+0.01,DH+2.2,DH+2.6,lz-0.08,lz+0.08,dark,0.01);
    XC(0.03,xf-1.0,xf-0.05,dark,DH+2.45,lz);
    C(0.25,0.18,0.18,dark,xf-1.05,DH+2.4,lz,undefined,0.02);
    C(0.04,0.12,0.12,mats.lamp,xf-1.19,DH+2.38,lz,undefined,0.01);
    // dock number placard (team colour)
    B(xf-0.04,xf+0.01,DH+3.65,DH+4.05,zc-0.25,zc+0.25,T,0.01);
    B(xf-0.05,xf-0.035,DH+3.75,DH+3.95,zc-0.08+ (i%2)*0.02,zc+0.08,white,0.003);
    // red/green traffic light
    B(xf-0.1,xf+0.01,DH+1.1,DH+1.6,zc-1.95,zc-1.78,dark,0.01);
    C(0.03,0.09,0.09,red,xf-0.115,DH+1.45,zc-1.865,undefined,0.005);
    C(0.03,0.09,0.09,M(0x2fa84f),xf-0.115,DH+1.25,zc-1.865,undefined,0.005);
    // wheel guides on apron
    for(const s of [-1,1]){
      XC(0.07,xf-4.2,xf-0.6,yellow,G+0.1,zc+s*1.62);
      for(const gx of [xf-4.0,xf-2.4,xf-0.8]) B(gx-0.07,gx+0.07,G,G+0.12,zc+s*1.62-0.1,zc+s*1.62+0.1,steel,0.01);
    }
  });
  // dock canopy above doors
  B(BX0-1.6,BX0,5.55,5.72,BZ0+0.4,BZ1-0.4,copingM,0.02);
  B(BX0-1.65,BX0-1.5,5.45,5.8,BZ0+0.4,BZ1-0.4,copingM,0.01);
  for(const z of [BZ0+0.6,-7.5,-3.5,0.5,BZ1-0.6]){
    ROD([BX0-1.55,5.72,z],[BX0-0.02,7.2,z],0.035,steel);
    B(BX0-0.08,BX0+0.01,7.1,7.3,z-0.08,z+0.08,steel,0.01);
  }

  // ---------- semi trucks backed into docks ----------
  function semi(zc, cabCol, seed, gx=BX0-0.37, rot=PI, withTractor=true){
    const g = group(gx, G, zc); g.rotation.y = rot;
    const TL=14.6, yF=1.22, yT=4.05, hw=1.3;
    const trailerM = paint(0xdedcd6), cabM = paint(cabCol), railM = M(0x6d7175);
    // van body
    B(0.02,TL,yF+0.12,yT,-hw,hw,trailerM,0.05,g);
    B(0,TL,yF-0.05,yF+0.22,-hw-0.03,hw+0.03,railM,0.02,g);
    B(0,TL,yT-0.12,yT+0.03,-hw-0.02,hw+0.02,alum,0.02,g);
    for(let x=1.2;x<TL-0.3;x+=1.22) for(const s of [-1,1]) B(x-0.03,x+0.03,yF+0.22,yT-0.12,s*hw-0.01,s*hw+0.012*s+0.0001*s,alum,0.004,g);
    // team band + blank signage panel along both sides
    for(const s of [-1,1]){
      B(1.6,TL-1.2,yF+0.7,yF+1.0,Math.min(s*hw-0.01,s*hw+s*0.02),Math.max(s*hw-0.01,s*hw+s*0.02),T,0.005,g);
      B(4.5,10.5,yF+1.35,yF+2.35,Math.min(s*hw-0.01,s*hw+s*0.018),Math.max(s*hw-0.01,s*hw+s*0.018),white,0.005,g);
      // side marker lamps
      for(const x of [0.3,TL/2,TL-0.3]) B(x-0.05,x+0.05,yF+0.02,yF+0.12,s*hw+s*0.02-0.02,s*hw+s*0.02+0.02,M(0xe08a1e),0.005,g);
    }
    // front corner posts
    B(TL-0.08,TL+0.02,yF,yT,-hw-0.02,-hw+0.08,railM,0.01,g); B(TL-0.08,TL+0.02,yF,yT,hw-0.08,hw+0.02,railM,0.01,g);
    // rear frame, doors, lock rods, hinges
    B(-0.08,0.06,yF-0.05,yT+0.03,-hw-0.03,-hw+0.1,railM,0.01,g);
    B(-0.08,0.06,yF-0.05,yT+0.03,hw-0.1,hw+0.03,railM,0.01,g);
    B(-0.08,0.06,yT-0.15,yT+0.03,-hw,hw,railM,0.01,g);
    B(-0.06,0.04,yF+0.05,yT-0.15,-hw+0.1,-0.01,trailerM,0.01,g);
    B(-0.06,0.04,yF+0.05,yT-0.15,0.01,hw-0.1,trailerM,0.01,g);
    for(const z of [-0.95,-0.35,0.35,0.95]){
      VC(0.022,yF+0.1,yT-0.2,steel,-0.085,z,g,6);
      for(const y of [yF+0.7,yF+1.7]) B(-0.12,-0.05,y-0.04,y+0.04,z-0.06,z+0.06,steel,0.005,g);
    }
    for(const s of [-1,1]) for(const y of [yF+0.35,yF+1.2,yF+2.0,yT-0.45]) B(-0.11,-0.04,y-0.06,y+0.06,s*(hw-0.08)-0.06,s*(hw-0.08)+0.06,steel,0.005,g);
    // light bar + lamps
    B(-0.07,0.02,yF-0.32,yF-0.05,-hw+0.05,hw-0.05,dark,0.01,g);
    for(const z of [-1.0,-0.7,0.7,1.0]) B(-0.09,-0.06,yF-0.25,yF-0.12,z-0.08,z+0.08,red,0.005,g);
    // underride guard
    B(-0.14,0.0,0.42,0.58,-1.15,1.15,steel,0.01,g);
    for(const z of [-0.75,0.75]) B(-0.08,0.06,0.5,yF-0.3,z-0.05,z+0.05,steel,0.01,g);
    // underframe rails and crossmembers
    for(const z of [-0.45,0.45]) B(0.3,TL-0.3,yF-0.32,yF-0.04,z-0.07,z+0.07,dark,0.01,g);
    for(let x=4.5;x<TL-1;x+=1.1) B(x-0.04,x+0.04,yF-0.2,yF-0.04,-hw+0.05,hw-0.05,dark,0.005,g);
    // tandem slider + axles + tyres
    B(1.0,3.7,yF-0.55,yF-0.04,-0.55,0.55,dark,0.02,g);
    for(const ax of [1.7,3.0]){
      ZC(0.07,-1.0,1.0,steel,ax,0.5,g,8);
      for(const s of [-1,1]){
        B(ax-0.35,ax+0.35,0.55,yF-0.5,s*0.45-0.08,s*0.45+0.08,dark,0.01,g); // spring hanger
        for(const zt of [0.84,1.14]){ ZC(0.5,s*zt-0.135,s*zt+0.135,rubber,ax,0.5,g,14); }
        ZC(0.3,s*1.275-0.02,s*1.275+0.02,chrome,ax,0.5,g,12);
        ZC(0.11,s*1.29-0.02,s*1.29+0.04,steel,ax,0.5,g,8);
        ZC(0.3,s*0.71-0.03,s*0.71+0.0,dark,ax,0.5,g,10);
      }
    }
    for(const s of [-1,1]){
      B(0.66,0.7,0.18,0.92,s*0.75,s*1.25,rubber,0.005,g);
      B(0.62,0.74,0.9,yF-0.3,s*1.0-0.04,s*1.0+0.04,steel,0.005,g);
      B(0.62,0.74,0.9,0.98,-1.25,1.25,steel,0.005,g);
    }
    // landing gear
    const lx = TL-2.9;
    for(const s of [-1,1]){
      B(lx-0.08,lx+0.08,0.14,yF-0.04,s*0.85-0.07,s*0.85+0.07,steel,0.01,g);
      B(lx-0.2,lx+0.2,0.0,0.14,s*0.85-0.16,s*0.85+0.16,dark,0.01,g);
    }
    B(lx-0.05,lx+0.05,0.55,0.62,-0.85,0.85,steel,0.005,g);
    ROD([lx,0.6,-0.8],[lx+0.6,yF-0.1,-0.45],0.03,steel,g);
    ROD([lx,0.6,0.8],[lx+0.6,yF-0.1,0.45],0.03,steel,g);
    ZC(0.03,-1.15,-0.92,steel,lx,0.85,g,6);

    if(!withTractor){ // dropped trailer: landing-gear pads + chocks
      for(const sd of [-1,1]) B(1.0,1.25,0,0.18,sd*1.14-0.12,sd*1.14+0.12,yellow,0.01,g);
      return g; }
    // ----- tractor (day cab conventional) -----
    const cabX0=15.0, cabX1=17.0;
    for(const z of [-0.44,0.44]) B(12.6,19.05,0.8,1.05,z-0.07,z+0.07,dark,0.01,g);
    for(const x of [12.8,14.6,16.4,18.6]) B(x-0.05,x+0.05,0.82,1.02,-0.44,0.44,dark,0.005,g);
    // fifth wheel
    B(13.25,14.05,1.05,1.12,-0.55,0.55,dark,0.01,g);
    B(13.3,14.0,1.12,yF-0.04,-0.45,0.45,M(0x2b2b2b),0.03,g);
    // drive axles and duals
    for(const ax of [13.0,14.35]){
      ZC(0.08,-1.0,1.0,steel,ax,0.52,g,8);
      B(ax-0.35,ax+0.35,0.6,0.85,-0.55,0.55,dark,0.01,g);
      for(const s of [-1,1]){
        for(const zt of [0.8,1.1]) ZC(0.52,s*zt-0.135,s*zt+0.135,rubber,ax,0.52,g,14);
        ZC(0.31,s*1.235-0.02,s*1.235+0.02,chrome,ax,0.52,g,12);
        ZC(0.12,s*1.25-0.02,s*1.25+0.05,steel,ax,0.52,g,8);
      }
    }
    for(const s of [-1,1]){
      B(12.5,12.56,0.15,0.9,s*0.7,s*1.25,rubber,0.005,g);
      B(12.5,12.62,0.88,0.97,s*0.45,s*1.25,steel,0.005,g);
    }
    B(13.0,14.4,1.1,1.14,-1.25,-0.6,dark,0.005,g); B(13.0,14.4,1.1,1.14,0.6,1.25,dark,0.005,g); // quarter fenders
    for(const s of [-1,1]) for(const x of [13.0,14.35]) B(x-0.03,x+0.03,1.04,1.12,s*0.5,s*0.62,dark,0.004,g);
    // deck plate
    B(14.1,15.0,1.05,1.1,-0.55,0.55,M(0x55595c),0.005,g);
    // cab
    B(cabX0,cabX1,1.3,3.35,-1.2,1.2,cabM,0.09,g);
    B(cabX0+0.1,cabX1-0.1,3.33,3.42,-1.1,1.1,cabM,0.03,g);
    // roof fairing
    extrude([[cabX0,3.35],[16.75,3.35],[15.35,3.98],[cabX0,3.98]],2.2,cabM,0,g,0.04);
    // windshield + side windows
    extrude([[16.97,2.3],[17.08,2.3],[16.95,3.2],[16.88,3.2]],2.1,glass,0,g,0.01);
    for(const s of [-1,1]){
      B(15.9,16.85,2.35,3.15,s*1.19-0.025,s*1.19+0.025,glass,0.005,g);
      B(15.75,15.8,1.45,3.2,s*1.19-0.02,s*1.19+0.02,M(0x333333),0.004,g); // door seam
      B(16.55,16.75,2.0,2.06,s*1.2-0.02,s*1.2+0.03,chrome,0.004,g);       // handle
      // mirror
      B(16.85,16.92,2.5,2.56,s*1.15,s*1.5,chrome,0.005,g);
      B(16.82,16.95,2.35,2.95,s*1.48-0.06,s*1.48+0.06,dark,0.01,g);
      // steps
      B(15.9,16.7,0.62,0.7,s*1.14-0.12,s*1.14+0.12,M(0x8a8e92),0.005,g);
      B(15.9,16.7,1.0,1.06,s*1.18-0.08,s*1.18+0.08,M(0x8a8e92),0.005,g);
      // fuel tank + straps
      XC(0.32,14.9,16.0,chrome,0.95,s*0.95,g,12);
      for(const x of [15.1,15.8]){ B(x-0.04,x+0.04,0.6,1.3,s*0.95-0.33,s*0.95+0.33,dark,0.005,g); B(x-0.04,x+0.04,0.85,1.0,s*0.5,s*0.66,dark,0.005,g); }
      // exhaust stack + heat shield + bracket
      VC(0.09,1.3,4.15,chrome,14.88,s*1.02,g,8);
      VC(0.115,2.4,3.3,M(0xd0d3d6),14.88,s*1.02,g,8);
      B(14.9,15.02,2.9,3.0,s*1.02-0.05,s*1.02+0.05,steel,0.005,g);
      // air cleaner
      VC(0.2,1.7,2.75,chrome,cabX1+0.02,s*1.12,g,10);
      // fender over steer wheel
      extrude([[17.15,0.95],[17.35,1.45],[18.55,1.55],[18.98,1.2],[18.98,0.98],[18.7,1.2],[17.5,1.25]],0.34,cabM,s*1.1,g,0.03);
      B(18.9,19.0,1.25,1.45,s*0.96,s*1.24,mats.lamp,0.01,g);
      B(18.93,19.01,1.1,1.2,s*1.0,s*1.2,M(0xe08a1e),0.005,g);
    }
    // hood + grille + bumper
    extrude([[cabX1-0.02,1.3],[18.95,1.2],[19.02,2.05],[18.7,2.3],[cabX1-0.02,2.38]],1.9,cabM,0,g,0.06);
    B(18.98,19.1,1.15,2.1,-0.62,0.62,chrome,0.02,g);
    for(let y=1.25;y<2.05;y+=0.15) B(19.08,19.13,y,y+0.05,-0.56,0.56,dark,0.004,g);
    B(19.0,19.35,0.6,1.08,-1.25,1.25,chrome,0.05,g);
    // steer axle + tyres
    const sx = 18.05;
    ZC(0.08,-0.95,0.95,steel,sx,0.52,g,8);
    B(sx-0.5,sx+0.5,0.6,0.82,-0.5,0.5,dark,0.01,g);
    for(const s of [-1,1]){
      ZC(0.52,s*1.05-0.15,s*1.05+0.15,rubber,sx,0.52,g,14);
      ZC(0.3,s*1.2-0.01,s*1.2+0.03,chrome,sx,0.52,g,12);
      ZC(0.1,s*1.22,s*1.26,steel,sx,0.52,g,8);
      for(let k=0;k<8;k++){ const a=k/8*PI*2; ZC(0.025,s*1.2,s*1.24,steel,sx+Math.cos(a)*0.18,0.52+Math.sin(a)*0.18,g,6); }
    }
    // cab marker lights + horn
    for(const z of [-0.6,-0.3,0,0.3,0.6]) B(16.9,16.97,3.36,3.44,z-0.05,z+0.05,M(0xe08a1e),0.004,g);
    ZC(0.04,-0.5,0.5,chrome,15.6,3.47,g,6);
    B(15.55,15.65,3.4,3.46,-0.4,-0.3,chrome,0.004,g); B(15.55,15.65,3.4,3.46,0.3,0.4,chrome,0.004,g);
    // team-colour cab stripe
    for(const s of [-1,1]) B(cabX0+0.05,cabX1-0.05,1.9,2.05,Math.min(s*1.2,s*1.225),Math.max(s*1.2,s*1.225),T,0.004,g);
    return g;
  }

  // ---------- office glazing: mullions, spandrels, entrance ----------
  const OGX = OX1-0.06, OGZ = OZ1-0.06;
  const mz = [OZ0, 0.36, 1.92, 3.48, OGZ], mx = [OX0, 13.91, 15.32, 16.73, 18.14, OGX];
  mz.forEach(z => B(OGX-0.03,OGX+0.09,G,OG,z-0.06,z+0.06,darkAlum,0.01));
  mx.forEach(x => B(x-0.06,x+0.06,G,OG,OGZ-0.03,OGZ+0.09,darkAlum,0.01));
  for(const [y0,y1,mat] of [[G,G+0.2,darkAlum],[3.85,4.55,M(0x5b6166)],[7.9,OG,darkAlum],[6.1,6.18,darkAlum]]){
    B(OGX-0.02,OGX+0.07,y0,y1,OZ0,OGZ,mat,0.01);
    B(OX0,OGX,y0,y1,OGZ-0.02,OGZ+0.07,mat,0.01);
  }
  // door-head transoms (except entrance bay)
  B(OGX-0.02,OGX+0.06,2.95,3.03,OZ0,1.92,darkAlum,0.005); B(OGX-0.02,OGX+0.06,2.95,3.03,3.48,OGZ,darkAlum,0.005);
  B(OX0,OGX,2.95,3.03,OGZ-0.02,OGZ+0.06,darkAlum,0.005);
  // entrance: double glass doors
  B(OGX,OGX+0.14,G,3.0,1.92,3.48,darkAlum,0.01);
  B(OGX+0.1,OGX+0.18,G+0.05,2.75,1.98,2.68,glassL,0.005);
  B(OGX+0.1,OGX+0.18,G+0.05,2.75,2.72,3.42,glassL,0.005);
  B(OGX+0.16,OGX+0.2,2.75,3.0,1.98,3.42,darkAlum,0.005);
  for(const z of [2.6,2.8]) B(OGX+0.18,OGX+0.24,1.0,1.1,z-0.03,z+0.03,chrome,0.004);
  B(OGX+0.18,OGX+0.24,1.05,1.1,2.1,2.6,chrome,0.004); B(OGX+0.18,OGX+0.24,1.05,1.1,2.8,3.3,chrome,0.004);
  // entrance canopy (cantilevered, hung on tie rods)
  B(OGX+0.08,22.3,3.4,3.58,1.0,4.4,copingM,0.02);
  B(22.2,22.36,3.32,3.66,1.0,4.4,darkAlum,0.01);
  B(OGX+0.08,22.36,3.32,3.66,0.95,1.05,darkAlum,0.01); B(OGX+0.08,22.36,3.32,3.66,4.35,4.45,darkAlum,0.01);
  for(const z of [1.4,4.0]){ ROD([22.15,3.6,z],[OGX+0.1,5.7,z],0.035,steel); B(OGX+0.06,OGX+0.14,5.6,5.8,z-0.08,z+0.08,steel,0.01); }
  for(const x of [20.3,21.4]) for(const z of [1.9,3.5]) VC(0.09,3.33,3.4,mats.lamp,x,z,undefined,8);
  // address/blank sign panel on fascia
  B(OX1+0.03,OX1+0.08,8.55,9.3,0.3,3.9,white,0.01);

  // ---------- clerestory windows ----------
  for(const p of panelsAll){
    if(p.face==='x-') continue;
    const mid=(p.a0+p.a1)/2, half=Math.min(1.6,(p.a1-p.a0)/2-0.7);
    if(p.face==='x+'){
      const x=p.xo;
      B(x-0.01,x+0.05,6.55,7.6,mid-half-0.06,mid+half+0.06,darkAlum,0.01);
      B(x+0.03,x+0.07,6.6,7.55,mid-half,mid+half,glass,0.005);
      B(x-0.01,x+0.11,6.47,6.57,mid-half-0.1,mid+half+0.1,curbM,0.01);
      B(x+0.05,x+0.09,6.6,7.55,mid-0.03,mid+0.03,darkAlum,0.004);
    } else {
      const z=p.zo, s=p.s;
      const zz=(a,b)=>[Math.min(z+s*a,z+s*b),Math.max(z+s*a,z+s*b)];
      B(mid-half-0.06,mid+half+0.06,6.55,7.6,...zz(-0.01,0.05),darkAlum,0.01);
      B(mid-half,mid+half,6.6,7.55,...zz(0.03,0.07),glass,0.005);
      B(mid-half-0.1,mid+half+0.1,6.47,6.57,...zz(-0.01,0.11),curbM,0.01);
      B(mid-0.03,mid+0.03,6.6,7.55,...zz(0.05,0.09),darkAlum,0.004);
    }
  }

  // ---------- scuppers + downspouts ----------
  function downspout(x, s){
    const z = s>0?BZ1:BZ0, zz=(a,b)=>[Math.min(z+s*a,z+s*b),Math.max(z+s*a,z+s*b)];
    B(x-0.18,x+0.18,9.95,10.18,...zz(-0.05,0.22),copingM,0.01);
    B(x-0.26,x+0.26,9.2,9.9,...zz(0.0,0.4),copingM,0.02);
    B(x-0.1,x+0.1,0.42,9.25,...zz(0.1,0.3),copingM,0.02);
    for(let y=1.5;y<9;y+=2.4) B(x-0.13,x+0.13,y,y+0.06,...zz(0.0,0.33),steel,0.005);
    B(x-0.1,x+0.1,G+0.05,0.48,...zz(0.1,0.55),copingM,0.02);
    B(x-0.25,x+0.25,G,G+0.07,...zz(0.35,1.0),walk,0.01);   // splash block
  }
  [-1.5,4.6,10.4,16.1].forEach(x => downspout(x,-1));
  [-1.2,4.2,9.7].forEach(x => downspout(x,1));

  // ---------- roof: skylights, rooftop units, fans, hatch ----------
  const R = RH+0.06;
  for(const x of [-1.6,1.6,4.8,8.0]) for(const z of [-8.2,-3.6,1.0]){
    B(x-0.7,x+0.7,R-0.02,R+0.32,z-1.3,z+1.3,roofEdge,0.03);
    B(x-0.6,x+0.6,R+0.32,R+0.42,z-1.2,z+1.2,M(0xdde6e8,{roughness:0.3}),0.03);
    B(x-0.5,x+0.5,R+0.42,R+0.5,z-1.1,z+1.1,M(0xeef3f4,{roughness:0.3}),0.03);
    for(const dz of [-0.6,0.6]) B(x-0.62,x+0.62,R+0.4,R+0.44,z+dz-0.03,z+dz+0.03,alum,0.004);
  }
  const rtuM = paint(0xc7c4ba);
  function rtu(x,z,big){
    const L = big?3.2:2.6, Wd = big?1.8:1.5;
    B(x-L/2-0.1,x+L/2+0.1,R-0.02,R+0.35,z-Wd/2-0.1,z+Wd/2+0.1,roofEdge,0.02);
    B(x-L/2,x+L/2,R+0.35,R+1.55,z-Wd/2,z+Wd/2,rtuM,0.05);
    B(x-L/2+0.05,x-0.1,R+1.55,R+1.62,z-Wd/2+0.05,z+Wd/2-0.05,rtuM,0.02);
    // condenser fans
    for(const dx of [L*0.18, L*0.4]){
      VC(0.38,R+1.55,R+1.62,dark,x+dx,z,undefined,14);
      VC(0.4,R+1.62,R+1.66,steel,x+dx,z,undefined,14);
      B(x+dx-0.4,x+dx+0.4,R+1.66,R+1.69,z-0.02,z+0.02,steel,0.003);
      B(x+dx-0.02,x+dx+0.02,R+1.66,R+1.69,z-0.4,z+0.4,steel,0.003);
    }
    // condenser coil louvers on both long sides
    for(const sd of [-1,1]) for(let k=0;k<6;k++){ const y = R+0.5+k*0.17; B(x+0.05,x+L/2-0.1,y,y+0.06,Math.min(z+sd*Wd/2,z+sd*(Wd/2+0.03)),Math.max(z+sd*Wd/2,z+sd*(Wd/2+0.03)),M(0x8e8b84),0.004); }
    // access panels + disconnect + gas drop
    for(const dx of [-L*0.4,-L*0.2]) B(x+dx-0.22,x+dx+0.22,R+0.45,R+1.4,z-Wd/2-0.02,z-Wd/2+0.01,M(0xb4b1a7),0.005);
    B(x-L/2-0.12,x-L/2+0.01,R+0.7,R+1.1,z-0.2,z+0.1,M(0x7c7f80),0.01);
    VC(0.035,R,R+0.9,M(0xd2b23a),x-L/2-0.06,z+0.45,undefined,6);
    XC(0.035,x-L/2-0.08,x-L/2+0.02,M(0xd2b23a),R+0.88,z+0.45,undefined,6);
    // exhaust hood
    B(x-L/2+0.3,x-L/2+0.9,R+0.9,R+1.4,z+Wd/2,z+Wd/2+0.25,rtuM,0.02);
  }
  rtu(11.0,-9.0,true); rtu(15.6,-8.6,true); rtu(15.6,-4.4,false); rtu(11.0,-4.6,false); rtu(5.0,-10.2,false); rtu(-1.4,3.2,false);
  // gas line on pipe supports feeding RTUs
  const gasM = M(0xd2b23a);
  XC(0.04,-2.6,15.0,gasM,R+0.3,-6.3,undefined,6);
  for(let x=-2.4;x<15;x+=1.8){ B(x-0.12,x+0.12,R-0.02,R+0.1,-6.45,-6.15,dark,0.01); B(x-0.03,x+0.03,R+0.1,R+0.28,-6.33,-6.27,dark,0.005); }
  ZC(0.04,-6.3,-5.2,gasM,15.0,R+0.3,undefined,6);  ZC(0.04,-8.0,-6.3,gasM,11.0,R+0.3,undefined,6); ZC(0.04,-6.3,-5.4,gasM,11.0,R+0.3,undefined,6);
  // gas riser up the -Z wall at rear
  B(-2.65,-2.55,R+0.25,R+0.35,-11.3,-6.3,gasM,0.005);
  // exhaust fans
  for(const [x,z] of [[-2.2,-5.8],[3.2,-5.8],[6.4,-5.8],[9.6,3.0],[3.2,3.2],[6.4,3.2]]){
    B(x-0.45,x+0.45,R-0.02,R+0.3,z-0.45,z+0.45,roofEdge,0.02);
    VC(0.3,R+0.3,R+0.7,alum,x,z,undefined,10);
    VC(0.5,R+0.7,R+0.85,alum,x,z,undefined,10,0.42);
    VC(0.06,R+0.85,R+0.95,steel,x,z,undefined,6);
  }
  // roof hatch with safety rail
  B(-2.9,-1.9,R-0.02,R+0.45,-10.6,-9.4,roofEdge,0.02);
  B(-2.95,-1.85,R+0.45,R+0.52,-10.65,-9.35,M(0x8f9396),0.01);
  for(const [x,z] of [[-3.1,-10.8],[-1.7,-10.8],[-3.1,-9.2],[-1.7,-9.2]]) VC(0.03,R,R+1.07,yellow,x,z,undefined,6);
  B(-3.13,-1.67,R+1.02,R+1.08,-10.83,-10.77,yellow,0.005); B(-3.13,-1.67,R+1.02,R+1.08,-9.23,-9.17,yellow,0.005);
  B(-3.13,-3.07,R+1.02,R+1.08,-10.83,-9.17,yellow,0.005);
  // office roof: small RTU
  B(14.5,17.0,OH,OH+0.25,1.0,3.0,roofEdge,0.02); B(14.6,16.9,OH+0.25,OH+1.1,1.1,2.9,rtuM,0.04);
  VC(0.35,OH+1.1,OH+1.16,dark,16.2,2.0,undefined,12);


  // ================= STAGE 3: site, props, detail =================
  const grass = paint(0x5d7a39), mulch = M(0x5b4130), leaf = paint(0x3f6b2b), leaf2 = paint(0x4f7d33), bark = M(0x5a4532);
  const galv = M(0x9aa1a5,{roughness:0.5}), mesh = M(0x8d969b,{transparent:true, opacity:0.24, depthWrite:false, side:THREE.DoubleSide, roughness:0.6});
  const lineW = M(0xe9e7df), adaBlue = M(0x2a5db0);

  // ---------- sidewalks, curbs, planting ----------
  B(BX0,OX1+0.6,G-0.01,G+0.15,BZ1-0.05,6.25,walk,0.02);           // walk along +Z face
  B(BX0,OX1+0.6,G-0.01,G+0.17,6.2,6.38,curbM,0.02);                // curb
  B(OX1-0.05,23.0,G-0.01,G+0.15,-1.6,6.38,walk,0.02);              // entrance plaza
  for(let x=OX1+0.6;x<23;x+=1.2) B(x-0.01,x+0.01,G+0.15,G+0.155,-1.55,6.3,revealM,0.002);
  B(19.15,23.0,G-0.01,G+0.12,-11.25,-1.6,grass,0.02);              // front lawn bed
  B(19.25,19.95,G+0.1,G+0.15,-11.15,-1.7,mulch,0.01);              // mulch strip at wall
  B(22.95,23.12,G-0.01,G+0.17,-11.3,-1.55,curbM,0.02);
  B(19.1,23.12,G-0.01,G+0.17,-11.4,-11.22,curbM,0.02);
  // public sidewalk + street grass strip + driveway aprons
  B(23.4,24.95,G-0.01,G+0.13,-11.4,6.3,walk,0.02);
  B(23.4,24.95,G-0.01,G+0.13,11.6,17,walk,0.02);
  for(let z=-10.6;z<6;z+=1.5) B(23.4,24.95,G+0.13,G+0.135,z-0.01,z+0.01,revealM,0.002);
  B(23.1,23.4,G-0.01,G+0.12,-11.4,6.3,grass,0.01); B(23.1,23.4,G-0.01,G+0.12,11.6,17,grass,0.01);
  B(22.5,25,G-0.01,G+0.04,-17,-11.4,apron,0.01); B(22.5,25,G-0.01,G+0.04,6.3,11.6,apron,0.01);
  // parking: stall curb strip + lawn along +Z lot line
  B(-3.4,23.1,G-0.01,G+0.17,16.55,16.7,curbM,0.02);
  B(-3.4,23.1,G-0.01,G+0.12,16.7,17,grass,0.01);
  // shrubs and trees
  const ico = new THREE.IcosahedronGeometry(1,0);
  function shrub(x,z,r,mat=leaf){ const m=add(ico,mat,x,G+0.1+r*0.6,z); m.scale.set(r,r*0.75,r); m.rotation.y=x*1.7+z; return m; }
  function tree(x,z,h=6){
    VC(0.13,G,G+h*0.55,bark,x,z,undefined,7,0.16);
    const a=add(ico,leaf,x,G+h*0.62,z); a.scale.set(1.6,1.3,1.6);
    const b=add(ico,leaf2,x+0.5,G+h*0.8,z-0.3); b.scale.set(1.15,1.0,1.15); b.rotation.y=0.6;
    const c=add(ico,leaf,x-0.4,G+h*0.9,z+0.35); c.scale.set(0.9,0.85,0.9); c.rotation.y=1.3;
    VC(0.5,G+0.1,G+0.14,mulch,x,z,undefined,10);
  }
  for(let z=-10.6;z<-2.2;z+=1.05) shrub(19.65,z,0.42,(Math.round(z*3)%2)?leaf:leaf2);
  for(const z of [-10.2,-8.6,-4.4,-2.6]) shrub(22.3,z,0.5,leaf2);
  tree(21.6,-9.6,6.5); tree(21.6,-3.3,5.8);
  tree(22.95,14.2,5.5);
  // landscape island at the end of the stall row
  B(-2.45,0.15,G-0.01,G+0.17,11.7,16.55,curbM,0.02); B(-2.3,0.0,G+0.1,G+0.2,11.85,16.4,grass,0.01);
  tree(-1.15,14.6,6.2); shrub(-1.6,12.5,0.4,leaf2); shrub(-0.6,12.6,0.35);

  // ---------- monument sign (blank panel + team band) ----------
  B(21.6,22.7,G+0.1,G+0.7,-7.6,-5.0,M(0x6f6a62),0.03);
  B(21.85,22.45,G+0.7,G+2.1,-7.4,-5.2,white,0.03);
  B(21.82,22.48,G+1.55,G+1.85,-7.42,-5.18,T,0.01);
  B(21.8,22.5,G+2.1,G+2.22,-7.45,-5.15,copingM,0.01);
  B(21.82,22.48,G+0.85,G+1.0,-7.0,-5.6,M(0x55595c),0.005);
  for(const z of [-7.2,-5.4]) { VC(0.05,G+0.1,G+0.25,dark,22.9,z,undefined,6); B(22.82,22.98,G+0.25,G+0.33,z-0.06,z+0.06,dark,0.005); }

  // ---------- pavement markings ----------
  // staff parking stalls
  const SX0 = -2.5, SW = 2.75;
  for(let k=1;k<=9;k++){ const x=SX0+k*SW; B(x-0.06,x+0.06,G,G+0.012,11.6,16.55,lineW,0.002); }
  for(let k=1;k<9;k++){ if(k===8) continue; const x=SX0+k*SW+SW/2; B(x-0.9,x+0.9,G,G+0.15,15.95,16.2,curbM,0.02); }
  // accessible stall: blue symbol plate + hatched aisle + sign
  { const x=SX0+7*SW+SW/2; B(x-0.6,x+0.6,G,G+0.014,13.4,14.6,adaBlue,0.002); B(x-0.3,x+0.3,G,G+0.016,13.7,14.3,lineW,0.002);
    VC(0.04,G,G+2.3,galv,x,16.45,undefined,6); B(x-0.25,x+0.25,G+1.7,G+2.25,16.38,16.42,adaBlue,0.005); }
  for(let k=0;k<6;k++){ const z=11.9+k*0.8; const m=add(box(2.6,0.012,0.1,0.002),lineW,SX0+8*SW+SW/2,G+0.006,z); m.rotation.y=0.7; }
  B(SX0+8*SW+0.1,SX0+9*SW-0.1,G,G+0.012,11.6,11.72,lineW,0.002);
  // aisle arrows
  for(const x of [2.0,12.0]){ B(x-1.2,x+0.6,G,G+0.012,8.85,9.0,lineW,0.002); const m=add(box(0.7,0.012,0.12,0.002),lineW,x+0.85,G+0.006,8.75); m.rotation.y=0.6; const n=add(box(0.7,0.012,0.12,0.002),lineW,x+0.85,G+0.006,9.1); n.rotation.y=-0.6; }
  // fire lane: red curb paint along office walk
  for(let x=0;x<18;x+=2) B(x,x+1.6,G+0.17,G+0.18,6.2,6.38,red,0.002);
  // crosswalk to entrance
  for(let k=0;k<6;k++){ const x=19.9+k*0.55; B(x-0.18,x+0.18,G,G+0.012,6.5,11.5,lineW,0.002); }
  // truck lane edge + dashed centre line + stop bar
  B(-3.8,22.4,G,G+0.012,-16.3,-16.18,lineW,0.002);
  for(let x=-2;x<21;x+=4) B(x,x+2.2,G,G+0.012,-14.35,-14.23,lineY,0.002);
  B(19.6,19.85,G,G+0.012,-16.2,-12.2,lineW,0.002);
  // dock lane stripes in truck court
  for(const z of [-11.5,-7.5,-3.5,0.5,4.5]) B(-20,BX0-0.5,G+0.02,G+0.032,z-0.07,z+0.07,lineY,0.002);
  B(-20.15,-20.0,G+0.02,G+0.032,-11.5,4.5,lineY,0.002);
  // no-parking hatch in court corner
  for(let k=0;k<5;k++){ const m=add(box(2.4,0.012,0.12,0.002),lineY,-20+k*0.8,G+0.006,-14.6); m.rotation.y=0.8; }

  // ---------- chain-link fence + gates ----------
  function fence(x0,z0,x1,z1,h=1.9){
    const L=Math.hypot(x1-x0,z1-z0), n=Math.max(1,Math.ceil(L/2.6)), ang=Math.atan2(-(z1-z0),x1-x0);
    for(let i=0;i<=n;i++){ const t=i/n, x=x0+(x1-x0)*t, z=z0+(z1-z0)*t;
      VC(0.045,G,G+h+0.05,galv,x,z,undefined,6); VC(0.06,G+h+0.03,G+h+0.1,galv,x,z,undefined,6); }
    const mx=(x0+x1)/2, mz=(z0+z1)/2;
    const r1=add(box(L,0.06,0.06,0.01),galv,mx,G+h-0.02,mz); r1.rotation.y=ang;
    const r2=add(box(L,0.03,0.03,0.005),galv,mx,G+0.12,mz); r2.rotation.y=ang;
    const ms=add(box(L,h-0.12,0.02,0.002),mesh,mx,G+0.06+(h-0.12)/2+0.03,mz); ms.rotation.y=ang;
  }
  fence(-24.85,-16.85,-24.85,16.85);               // rear lot line
  fence(-24.85,-16.85,21.3,-16.85);                // -Z lot line (truck side)
  fence(-24.85,16.85,-3.6,16.85);                  // +Z lot line (court part)
  fence(-3.6,6.45,-3.6,9.0); fence(-3.6,13.5,-3.6,16.85); // court / parking divider (gate gap)
  fence(21.3,-16.85,21.3,-16.3); fence(21.3,-11.9,21.3,-11.7,1.9);
  // sliding gate across truck lane (closed back, open)
  VC(0.08,G,G+2.2,galv,21.3,-16.25,undefined,8); VC(0.08,G,G+2.2,galv,21.3,-11.9,undefined,8);
  {
    for(const [hz,dir] of [[-16.25,1],[-11.9,-1]]){ const gg=group(21.3,0,hz); gg.rotation.y=-dir*1.79;
      // leaf runs along local +Z*dir... build along local x then rotate
      B(0.06,2.15,G+0.15,G+0.2,-0.03,0.03,galv,0.005,gg); B(0.06,2.15,G+1.95,G+2.0,-0.03,0.03,galv,0.005,gg);
      for(const x of [0.06,1.1,2.15]) B(x-0.03,x+0.03,G+0.15,G+2.0,-0.03,0.03,galv,0.005,gg);
      B(0.08,2.13,G+0.2,G+1.95,-0.01,0.01,mesh,0.002,gg);
      ROD([0.1,G+0.2,0],[2.1,G+1.95,0],0.018,galv,gg);
      B(0.0,0.12,G+0.9,G+1.05,-0.06,0.06,dark,0.005,gg); }
    const gx=21.55;
    // gate operator + keypad gooseneck
    B(21.7,22.4,G,G+0.1,-16.75,-15.9,walk,0.01); B(21.8,22.3,G+0.1,G+0.85,-16.6,-16.05,M(0x6c7073),0.03);
    VC(0.05,G,G+1.0,galv,23.0,-13.2,undefined,6); ROD([23.0,G+1.0,-13.2],[23.0,G+1.35,-13.6],0.05,galv); B(22.92,23.08,G+1.25,G+1.55,-13.75,-13.55,dark,0.01);
  }
  // divider swing gate (open)
  VC(0.07,G,G+2.0,galv,-3.6,9.0,undefined,8); VC(0.07,G,G+2.0,galv,-3.6,13.5,undefined,8);
  { const gm=group(-3.6,0,9.0); gm.rotation.y=-1.2;
    B(0.0,2.2,G+0.15,G+0.2,-0.03,0.03,galv,0.005,gm); B(0.0,2.2,G+1.8,G+1.85,-0.03,0.03,galv,0.005,gm);
    B(2.15,2.2,G+0.15,G+1.85,-0.03,0.03,galv,0.005,gm); B(0.05,2.15,G+0.2,G+1.8,-0.01,0.01,mesh,0.002,gm); }

  // ---------- light poles + wall packs ----------
  function pole(x,z,dirs){
    VC(0.3,G,G+0.75,walk,x,z,undefined,10);
    for(const [dx,dz] of [[-0.2,-0.2],[0.2,-0.2],[-0.2,0.2],[0.2,0.2]]) VC(0.03,G+0.75,G+0.85,steel,x+dx,z+dz,undefined,6);
    B(x-0.22,x+0.22,G+0.75,G+0.8,z-0.22,z+0.22,steel,0.01);
    B(x-0.08,x+0.08,G+0.8,G+9.0,z-0.08,z+0.08,M(0x4b4f52),0.02);
    B(x-0.11,x+0.11,G+1.2,G+1.45,z-0.11,z+0.11,M(0x4b4f52),0.01);
    for(const [dx,dz] of dirs){
      B(Math.min(x,x+dx*1.2),Math.max(x,x+dx*1.2)+(dx?0:0.08)-(dx?0:0.08),G+8.75,G+8.85,Math.min(z,z+dz*1.2)-(dz?0:0.04),Math.max(z,z+dz*1.2)+(dz?0:0.04),M(0x4b4f52),0.01);
      B(x+dx*1.2-0.35,x+dx*1.2+0.35,G+8.65,G+8.85,z+dz*1.2-0.3,z+dz*1.2+0.3,M(0x3b3e41),0.02);
      B(x+dx*1.2-0.28,x+dx*1.2+0.28,G+8.62,G+8.66,z+dz*1.2-0.23,z+dz*1.2+0.23,mats.lamp,0.005);
    }
  }
  pole(5.5,16.66,[[0,-1]]); pole(15.0,16.66,[[0,-1]]);
  pole(-24.4,-9.0,[[1,0]]); pole(-24.4,8.5,[[1,0]]); pole(-12.0,16.4,[[0,-1],[1,0]]); pole(10.0,-16.4,[[0,1]]);
  function wallpack(x,y,z,face){
    if(face==='z-'||face==='z+'){ const s=face==='z+'?1:-1, z0=z, z1=z+s*0.3;
      B(x-0.2,x+0.2,y,y+0.3,Math.min(z0,z1),Math.max(z0,z1),M(0x3b3e41),0.02);
      B(x-0.15,x+0.15,y-0.02,y+0.02,Math.min(z0,z1)+0.03,Math.max(z0,z1)-0.03,mats.lamp,0.005);
    } else { const s=face==='x+'?1:-1, x0=x, x1=x+s*0.3;
      B(Math.min(x0,x1),Math.max(x0,x1),y,y+0.3,z-0.2,z+0.2,M(0x3b3e41),0.02);
      B(Math.min(x0,x1)+0.03,Math.max(x0,x1)-0.03,y-0.02,y+0.02,z-0.15,z+0.15,mats.lamp,0.005); }
  }
  for(const x of [1.75,7.5,13.25]) wallpack(x,6.2,BZ0,'z-');
  for(const x of [1.5,7.0]) wallpack(x,6.2,BZ1,'z+');
  for(const z of [-7.5,-3.5,0.5]) wallpack(BX0,7.6,z,'x-');
  wallpack(BX1,6.2,-6.25,'x+');

  // ---------- man doors with stoops + hood lights ----------
  function manDoor(x,z,face){
    const s = face==='z+'?1:-1, zz=(a,b)=>[Math.min(z+s*a,z+s*b),Math.max(z+s*a,z+s*b)];
    B(x-0.55,x+0.55,G,2.35,...zz(-0.02,0.06),darkAlum,0.01);
    B(x-0.47,x+0.47,G+0.05,2.25,...zz(0.03,0.08),T,0.01);
    B(x+0.25,x+0.4,1.0,1.1,...zz(0.07,0.13),chrome,0.004);
    B(x-0.15,x+0.15,1.5,1.9,...zz(0.07,0.09),glass,0.003);
    B(x-0.9,x+0.9,G,G+0.18,...zz(0.0,1.3),walk,0.02);
    B(x-0.2,x+0.2,2.5,2.75,...zz(0.0,0.25),M(0x3b3e41),0.02);
    B(x-0.6,x+0.6,2.4,2.47,...zz(0.0,0.5),copingM,0.01);
  }
  manDoor(8.4,BZ0,'z-'); manDoor(16.1+1.3,BZ0,'z-'); manDoor(-2.6,BZ1,'z+');

  // ---------- utilities ----------
  // electrical service gear on -Z wall
  B(13.6,15.4,G,G+0.12,BZ0-1.1,BZ0,walk,0.01);
  B(13.7,15.3,G+0.12,2.2,BZ0-0.6,BZ0+0.01,M(0x8d9297),0.03);
  for(const x of [14.1,14.5,14.9]) B(x-0.17,x+0.17,0.5,2.0,BZ0-0.62,BZ0-0.59,M(0x7c8186),0.005);
  B(15.5,15.8,1.3,1.7,BZ0-0.18,BZ0+0.01,M(0x8d9297),0.01); VC(0.1,1.4,1.6,glassL,15.65,BZ0-0.22,undefined,10).rotation.x=PI/2;
  for(const x of [13.9,14.5,15.1]) B(x-0.05,x+0.05,2.2,9.4,BZ0-0.12,BZ0+0.01,steel,0.005); // conduits up the wall
  // gas meter
  B(-0.2,0.6,G,G+0.1,BZ0-0.7,BZ0,walk,0.01); B(0.0,0.4,0.6,1.0,BZ0-0.35,BZ0-0.05,M(0x9fa4a7),0.02);
  VC(0.04,G+0.1,1.4,gasM,0.2,BZ0-0.15,undefined,6); VC(0.04,G+0.1,1.4,gasM,0.45,BZ0-0.15,undefined,6);
  // fire department connection + knox box on front wall
  B(BX1,BX1+0.15,0.8,1.05,-9.6,-9.0,M(0xa8392a),0.01);
  for(const z of [-9.45,-9.15]) XC(0.06,BX1+0.15,BX1+0.3,mats.brass,0.92,z,undefined,8);
  B(BX1,BX1+0.12,1.6,1.85,-8.6,-8.4,M(0x2a2a2a),0.01);
  // backflow preventer in front lawn
  B(20.6,21.8,G+0.1,G+0.2,-11.0,-10.3,walk,0.01);
  for(const x of [20.8,21.6]) VC(0.07,G+0.2,G+0.9,M(0xa8392a),x,-10.65,undefined,8);
  XC(0.08,20.8,21.6,M(0xa8392a),G+0.9,-10.65,undefined,8);
  B(21.05,21.35,G+0.75,G+1.05,-10.8,-10.5,M(0x2f6e45),0.01);
  // pad-mount transformer (court side) with bollards
  B(-8.2,-5.8,G,G+0.12,-15.9,-13.6,walk,0.01);
  B(-7.9,-6.1,G+0.12,G+1.5,-15.6,-13.9,M(0x2f5a3a),0.04);
  B(-7.95,-6.05,G+1.5,G+1.56,-15.65,-13.85,M(0x2f5a3a),0.01);
  for(let k=0;k<5;k++) B(-7.94,-7.9,G+0.4+k*0.18,G+0.48+k*0.18,-15.3,-14.2,M(0x264a30),0.004);
  // pipe bollards
  const bollards = [[-8.5,-13.2],[-5.5,-13.2],[-8.7,-16.0],[-4.4,-12.0],[-4.4,4.95],[22.7,-0.8],[22.7,1.4],[22.7,3.6],[22.7,5.7],
    [13.3,BZ0-1.35],[15.8,BZ0-1.35],[-0.6,BZ0-1.0],[1.0,BZ0-1.0],[-4.45,-7.5],[-4.45,-3.5],[-4.45,0.5],[22.2,-16.2],[22.2,-12.3]];
  for(const [x,z] of bollards){ VC(0.11,G,G+1.15,yellow,x,z,undefined,10); VC(0.115,G+1.15,G+1.22,yellow,x,z,undefined,10,0.06); B(x-0.115,x+0.115,G+0.75,G+0.82,z-0.115,z+0.115,M(0x222222),0.003); }

  // ---------- exterior roof ladder with cage (-Z wall, rear) ----------
  { const lx=-2.6, z=BZ0, top=PH+1.0;
    for(const dx of [-0.25,0.25]) B(lx+dx-0.03,lx+dx+0.03,G+0.1,top,z-0.2,z-0.14,galv,0.005);
    for(const dx of [-0.25,0.25]) for(const y of [1.5,4.5,7.5,10.2]) B(lx+dx-0.03,lx+dx+0.03,y,y+0.06,z-0.17,z+0.01,galv,0.003);
    for(let y=G+0.4;y<top;y+=0.3) B(lx-0.25,lx+0.25,y,y+0.03,z-0.18,z-0.16,galv,0.002);
    for(let y=2.6;y<top;y+=0.9){ B(lx-0.38,lx+0.38,y,y+0.04,z-0.95,z-0.9,galv,0.003); B(lx-0.38,lx-0.34,y,y+0.04,z-0.95,z-0.16,galv,0.003); B(lx+0.34,lx+0.38,y,y+0.04,z-0.95,z-0.16,galv,0.003); }
    for(const dx of [-0.36,0,0.36]) B(lx+dx-0.02,lx+dx+0.02,2.6,top,z-0.94,z-0.9,galv,0.002);
    // walk-through rails over the parapet
    for(const dx of [-0.25,0.25]) B(lx+dx-0.03,lx+dx+0.03,PH,top,z-0.2,z+0.6,galv,0.004);
    B(lx-0.3,lx+0.3,PH-0.01,PH+0.1,z-0.2,z+0.6,M(0x8f9396),0.01);
    // locked ladder guard
    B(lx-0.32,lx+0.32,G+0.5,2.4,z-0.3,z-0.24,M(0x8f9396),0.005);
  }

  // ---------- pallets, loads, forklift, pallet jack ----------
  function pallet(x,y,z,rot=0,parent){
    const p=group(x,y,z,parent); p.rotation.y=rot;
    for(const dx of [-0.52,0,0.52]) B(dx-0.07,dx+0.07,0,0.02,-0.5,0.5,woodD,0.004,p);
    for(const dz of [-0.44,0,0.44]) B(-0.6,0.6,0.02,0.12,dz-0.05,dz+0.05,wood,0.006,p);
    for(const dx of [-0.54,-0.27,0,0.27,0.54]) B(dx-0.055,dx+0.055,0.12,0.144,-0.5,0.5,wood,0.004,p);
    return p;
  }
  const wrap = M(0xd7d4c8), carton = paint(0xb5905f);
  function load(p, h, kind){
    if(kind===0){ B(-0.58,0.58,0.144,0.144+h,-0.48,0.48,wrap,0.04,p); for(const dz of [-0.3,0.3]) B(-0.6,0.6,0.144+h*0.3,0.144+h*0.3+0.03,dz-0.02,dz+0.02,M(0x2c2c2c),0.004,p); }
    else { const nx=2, nz=2, ny=Math.max(1,Math.round(h/0.38));
      for(let a=0;a<nx;a++) for(let b=0;b<nz;b++) for(let c=0;c<ny;c++) B(-0.57+a*0.57+0.01,-0.57+(a+1)*0.57-0.01,0.144+c*0.38+0.005,0.144+(c+1)*0.38-0.005,-0.47+b*0.47+0.01,-0.47+(b+1)*0.47-0.01,carton,0.02,p); }
  }
  // empty pallet stacks near the dumpster corner
  for(const [x,z,n] of [[-5.4,6.4,9],[-6.8,6.4,7],[-5.4,7.8,11],[-6.8,7.8,5],[-8.2,6.4,8]]) for(let i=0;i<n;i++) pallet(x,G+i*0.145,z,(i%3)*0.03);
  // loaded pallets staged on the apron
  { const p1=pallet(-5.4,G+0.02,-9.0,PI/2); load(p1,1.3,0);
    const p2=pallet(-5.4,G+0.02,-10.4,PI/2); load(p2,1.1,1);
    const p3=pallet(-6.8,G+0.02,-10.4,PI/2); load(p3,0.75,1);
    const p4=pallet(-5.4,G+0.02,0.6,0); load(p4,1.2,0);
    const p5=pallet(-6.8,G+0.02,0.6,0.05); load(p5,0.75,1); }
  // forklift (propane counterbalance), forks toward the dock
  { const f=group(-9.7,G,-8.9); const fy=M(0xe2a91c), fk=M(0x2e3032);
    B(-1.2,0.55,0.25,1.05,-0.55,0.55,fy,0.06,f);
    B(-1.55,-0.95,0.2,1.25,-0.56,0.56,fk,0.08,f);
    B(-0.75,-0.25,1.05,1.45,-0.3,0.3,fk,0.06,f); B(-0.8,-0.68,1.3,1.9,-0.3,0.3,fk,0.04,f);
    for(const [x,r,w] of [[0.3,0.32,0.24],[-1.05,0.27,0.2]]) for(const s of [-1,1]){ ZC(r,s*0.52-w/2,s*0.52+w/2,rubber,x,r,f,12); ZC(r*0.5,s*(0.52+w/2)-0.01,s*(0.52+w/2)+0.02,fy,x,r,f,8); }
    for(const x of [-0.95,0.35]) for(const s of [-1,1]) B(x-0.04,x+0.04,1.0,2.15,s*0.5-0.04,s*0.5+0.04,fk,0.01,f);
    B(-1.0,0.42,2.1,2.18,-0.56,0.56,fk,0.01,f);
    for(let x=-0.8;x<0.4;x+=0.2) B(x-0.02,x+0.02,2.18,2.22,-0.5,0.5,fk,0.003,f);
    ROD([0.1,1.05,0],[-0.15,1.6,0],0.03,fk,f);
    { const w=add(new THREE.TorusGeometry(0.16,0.025,6,12),fk,-0.17,1.63,0,f); w.rotation.y=PI/2; w.rotation.x=0.5; }
    ZC(0.17,-0.38,0.38,M(0xdfe2e4),-1.35,1.48,f,12); B(-1.4,-1.3,1.25,1.33,-0.3,0.3,fk,0.005,f);
    for(const s of [-1,1]) B(0.58,0.68,0.08,2.4,s*0.33-0.05,s*0.33+0.05,fk,0.01,f);
    for(const y of [0.3,1.3,2.3]) B(0.58,0.68,y,y+0.08,-0.38,0.38,fk,0.01,f);
    B(0.55,0.62,0.8,1.0,-0.2,0.2,fk,0.01,f);
    B(0.68,0.76,0.12,1.05,-0.48,0.48,fk,0.01,f);
    for(const s of [-1,1]){ B(0.76,1.95,0.12,0.17,s*0.28-0.05,s*0.28+0.05,fk,0.005,f); B(0.74,0.8,0.12,0.9,s*0.28-0.05,s*0.28+0.05,fk,0.005,f); }
    B(-0.5,-0.2,0.9,1.06,0.55,0.58,M(0x2e3032),0.005,f); // step
    VC(0.05,2.22,2.32,M(0xe08a1e),-0.8,0,f,8);
    const pp=pallet(1.4,0.17,0,0,f); load(pp,0.9,1);
  }
  // pallet jack
  { const j=group(-7.9,G,-1.0); j.rotation.y=0.4; const jm=M(0xb8342a);
    for(const s of [-1,1]) B(0,1.15,0.04,0.12,s*0.2-0.08,s*0.2+0.08,jm,0.01,j);
    B(-0.25,0.02,0.04,0.35,-0.3,0.3,jm,0.02,j); ROD([-0.15,0.35,0],[-0.55,1.15,0],0.03,jm,j); B(-0.62,-0.48,1.12,1.18,-0.15,0.15,dark,0.005,j);
    for(const s of [-1,1]) ZC(0.04,s*0.2-0.04,s*0.2+0.04,dark,1.05,0.04,j,6); ZC(0.08,-0.12,0.12,dark,-0.12,0.08,j,8); }

  // ---------- dumpster enclosure ----------
  { const ex0=-9.6, ex1=-4.6, ez0=13.6, ez1=16.6, cmu=paint(0x9a958b);
    B(ex0-0.3,ex1+0.3,G,G+0.12,ez0-1.0,ez1,walk,0.01);
    B(ex0,ex1,G+0.12,2.0,ez1-0.2,ez1,cmu,0.02); B(ex0,ex0+0.2,G+0.12,2.0,ez0,ez1,cmu,0.02); B(ex1-0.2,ex1,G+0.12,2.0,ez0,ez1,cmu,0.02);
    B(ex0-0.03,ex1+0.03,2.0,2.08,ez1-0.23,ez1+0.03,curbM,0.01); B(ex0-0.03,ex0+0.23,2.0,2.08,ez0,ez1,curbM,0.01); B(ex1-0.23,ex1+0.03,2.0,2.08,ez0,ez1,curbM,0.01);
    for(let y=0.5;y<2;y+=0.4){ B(ex0-0.01,ex0+0.21,y,y+0.02,ez0,ez1,revealM,0.002); B(ex1-0.21,ex1+0.01,y,y+0.02,ez0,ez1,revealM,0.002); }
    // open steel gates
    for(const [hx,rot] of [[ex0+0.1,0.9],[ex1-0.1,PI-0.9]]){ VC(0.06,G,2.0,steel,hx,ez0,undefined,8); const gg=group(hx,0,ez0); gg.rotation.y=rot;
      B(0.05,2.3,G+0.2,1.8,-0.03,0.03,M(0x4e5357),0.01,gg); for(let x=0.3;x<2.3;x+=0.35) B(x-0.02,x+0.02,G+0.2,1.8,-0.05,-0.03,M(0x5d6266),0.003,gg); }
    // two front-load dumpsters
    for(const [x,col] of [[-8.3,0x2f5d8a],[-5.9,0x3a6b3c]]){
      const dm=M(col); B(x-1.0,x+1.0,G+0.22,G+1.35,ez1-2.0,ez1-0.3,dm,0.04);
      B(x-1.02,x+1.02,G+1.35,G+1.48,ez1-2.05,ez1-0.25,M(0x222222),0.02);
      for(const dx of [-0.85,0.85]) { VC(0.06,G+0.12,G+0.24,dark,x+dx,ez1-0.5,undefined,8); VC(0.06,G+0.12,G+0.24,dark,x+dx,ez1-1.8,undefined,8); }
      for(const dx of [-1.02,1.02]) B(x+dx-0.04,x+dx+0.04,G+0.7,G+0.95,ez1-1.9,ez1-0.4,steel,0.005);
      B(x-0.6,x+0.6,G+0.6,G+0.9,ez1-2.02,ez1-1.99,white,0.004);
    }
  }


  // ---------- staff cars ----------
  function car(x,z,col,kind,flip){
    const c=group(x,G,z); c.rotation.y = flip? PI/2 : -PI/2; // local +x = nose
    const bm=paint(col), tr=M(0x2a2a2a), gl=M(0x25343d,{roughness:0.3});
    const L = kind==='suv'?4.8:kind==='truck'?5.6:4.7, Wd = kind==='suv'?1.95:kind==='truck'?2.0:1.84, hb = kind==='sedan'?0.95:1.15;
    B(-L/2,L/2,0.32,hb,-Wd/2,Wd/2,bm,0.1,c);
    B(-L/2-0.04,-L/2+0.25,0.3,0.6,-Wd/2,Wd/2,tr,0.04,c); B(L/2-0.25,L/2+0.04,0.3,0.6,-Wd/2,Wd/2,tr,0.04,c);
    if(kind==='truck'){
      B(-0.2,1.3,hb,hb+0.75,-Wd/2+0.08,Wd/2-0.08,bm,0.08,c);
      B(1.28,1.34,hb+0.08,hb+0.68,-Wd/2+0.15,Wd/2-0.15,gl,0.01,c);
      B(-0.24,-0.18,hb+0.1,hb+0.65,-Wd/2+0.15,Wd/2-0.15,gl,0.01,c);
      for(const sd of [-1,1]) B(0.0,1.2,hb+0.1,hb+0.65,sd*(Wd/2-0.08)-0.02,sd*(Wd/2-0.08)+0.02,gl,0.005,c);
      B(-L/2+0.05,-0.3,hb-0.05,hb+0.02,-Wd/2+0.12,Wd/2-0.12,M(0x222222),0.01,c); // bed floor
      for(const sd of [-1,1]) B(-L/2,-0.25,hb,hb+0.45,sd*Wd/2-0.06*sd-0.04,sd*Wd/2-0.06*sd+0.04,bm,0.02,c);
      B(-L/2,-L/2+0.08,hb,hb+0.45,-Wd/2,Wd/2,bm,0.02,c);
    } else {
      const c0 = kind==='suv'?-L/2+0.3:-1.3, c1 = kind==='suv'?0.9:0.8, ch = kind==='suv'?0.8:0.55;
      frustum([[c0,-Wd/2+0.06],[c1+0.45,-Wd/2+0.06],[c1+0.45,Wd/2-0.06],[c0,Wd/2-0.06]],[[c0+0.25,-Wd/2+0.2],[c1-0.1,-Wd/2+0.2],[c1-0.1,Wd/2-0.2],[c0+0.25,Wd/2-0.2]],hb-0.01,hb+ch,gl,c);
      B(c0+0.3,c1-0.15,hb+ch-0.02,hb+ch+0.05,-Wd/2+0.22,Wd/2-0.22,bm,0.03,c);
      for(const sd of [-1,1]) B((c0+c1)/2-0.03,(c0+c1)/2+0.03,hb,hb+ch-0.05,sd*(Wd/2-0.12)-0.05,sd*(Wd/2-0.12)+0.05,bm,0.01,c); // B-pillar
      if(kind==='suv') for(const sd of [-1,1]) B(c0+0.4,c1-0.3,hb+ch+0.05,hb+ch+0.1,sd*0.6-0.03,sd*0.6+0.03,M(0x333333),0.005,c);
    }
    for(const sd of [-1,1]){
      B(L/2-0.05,L/2+0.02,hb-0.3,hb-0.12,sd*(Wd/2-0.35)-0.2,sd*(Wd/2-0.35)+0.2,mats.lamp,0.01,c);
      B(-L/2-0.02,-L/2+0.05,hb-0.3,hb-0.12,sd*(Wd/2-0.3)-0.18,sd*(Wd/2-0.3)+0.18,red,0.01,c);
      B(0.35,0.55,hb+0.05,hb+0.2,sd*(Wd/2)-0.05,sd*(Wd/2)+0.12*sd+0.05,bm,0.01,c); // mirror
      for(const wx of [L/2-0.85, -L/2+0.85]){ ZC(0.34,sd*(Wd/2-0.17)-0.13,sd*(Wd/2-0.17)+0.13,rubber,wx,0.34,c,12); ZC(0.2,sd*(Wd/2-0.04)-0.015,sd*(Wd/2-0.04)+0.015,chrome,wx,0.34,c,10); }
      B(-0.3,-0.26,0.45,hb-0.1,sd*Wd/2-0.01,sd*Wd/2+0.01,M(0x333333),0.003,c); // door seam
    }
    B(L/2-0.02,L/2+0.03,0.45,0.62,-0.4,0.4,M(0x1c1c1c),0.005,c); // grille
    return c;
  }
  const carSpots = [[1,0x9aa0a6,'sedan'],[2,0x2c3e5c,'suv'],[3,0xe8e6e1,'truck'],[5,0x8a1f1f,'sedan'],[6,0x3d4a3a,'suv'],[7,0x1d1d1f,'sedan']];
  for(const [k,col,kind] of carSpots) car(SX0+k*SW+SW/2, 14.15, col, kind, false);
  car(SX0+4*SW+SW/2, 14.15, 0xb7b3a8, 'suv', false);

  // ---------- yard truck (terminal tractor) ----------
  { const y=group(-14.5,G,-12.0); y.rotation.y = 0.35; const ym=paint(0xd9a21c);
    for(const z of [-0.4,0.4]) B(-2.0,2.4,0.55,0.8,z-0.07,z+0.07,dark,0.01,y);
    // single-seat offset cab on the left
    B(0.6,2.1,0.8,2.85,0.05,1.2,ym,0.07,y);
    B(2.08,2.12,1.75,2.7,0.15,1.1,glass,0.005,y); B(0.58,0.62,1.75,2.7,0.15,1.1,glass,0.005,y);
    B(0.8,1.9,1.75,2.7,1.18,1.22,glass,0.005,y); B(0.8,1.9,1.75,2.7,0.03,0.07,glass,0.005,y);
    B(0.55,2.15,2.85,2.95,0.0,1.25,ym,0.02,y);
    VC(0.05,2.95,3.05,M(0xe08a1e),1.4,0.6,y,8);
    // engine hood on the right
    B(1.0,2.4,0.8,1.6,-1.15,0.0,ym,0.05,y);
    B(2.38,2.44,0.9,1.5,-1.0,-0.2,dark,0.01,y);
    VC(0.07,1.6,2.9,M(0x333333),1.3,-0.95,y,8);
    // fifth wheel deck with lift
    B(-1.8,0.5,0.8,0.9,-0.9,0.9,M(0x55595c),0.01,y);
    B(-1.4,-0.2,0.9,1.05,-0.6,0.6,dark,0.02,y);
    for(const s of [-1,1]) ROD([-0.8,0.85,s*0.4],[-0.6,1.0,s*0.3],0.06,chrome,y);
    // wheels: single front, dual rear
    for(const s of [-1,1]){ ZC(0.5,s*1.0-0.15,s*1.0+0.15,rubber,1.7,0.5,y,14); ZC(0.27,s*1.15-0.01,s*1.15+0.02,steel,1.7,0.5,y,10);
      for(const zt of [0.7,1.0]) ZC(0.5,s*zt-0.14,s*zt+0.14,rubber,-1.0,0.5,y,14); ZC(0.27,s*1.14-0.01,s*1.14+0.02,steel,-1.0,0.5,y,10);
      B(-1.6,-0.4,1.0,1.06,s*0.55,s*1.2,dark,0.005,y); }
    ZC(0.07,-0.9,0.9,steel,1.7,0.5,y,8); ZC(0.07,-0.9,0.9,steel,-1.0,0.5,y,8);
    B(2.4,2.6,0.4,0.75,-1.15,1.2,dark,0.02,y);
    for(const s of [-1,1]) B(2.38,2.45,0.95,1.1,s*0.85-0.12,s*0.85+0.12,mats.lamp,0.005,y);
    for(const s of [-1,1]) B(-2.05,-1.98,0.6,0.75,s*0.55-0.08,s*0.55+0.08,red,0.005,y);
  }

  // ---------- tilt-up lifting-insert patches + brace inserts on every panel ----------
  const patchM = M(0xcac3b3);
  for(const p of panelsAll){
    const n = Math.max(2, Math.round((p.a1-p.a0)/2));
    for(let i=0;i<n;i++){ const a = p.a0 + (i+0.5)*(p.a1-p.a0)/n;
      for(const y of [3.1,7.95]){
        if(p.face==='x+'||p.face==='x-'){ const x=p.xo; B(Math.min(x,x+p.s*0.012),Math.max(x,x+p.s*0.012),y-0.07,y+0.07,a-0.07,a+0.07,patchM,0.003); }
        else { const z=p.zo; B(a-0.07,a+0.07,y-0.07,y+0.07,Math.min(z,z+p.s*0.012),Math.max(z,z+p.s*0.012),patchM,0.003); }
      }
    }
  }

  // ---------- break area at the office: bench, picnic table, bike rack, bins, flagpole ----------
  { const bx=21.0;
    // benches
    for(const z of [-0.6,5.4]){ for(const dx of [-0.7,0.7]) B(bx+dx-0.05,bx+dx+0.05,G+0.15,G+0.6,z-0.2,z+0.2,dark,0.005); B(bx-0.9,bx+0.9,G+0.55,G+0.62,z-0.22,z+0.22,M(0x7a5b3a),0.01); B(bx-0.9,bx+0.9,G+0.7,G+1.0,z+0.18,z+0.24,M(0x7a5b3a),0.01); B(bx-0.06+0.7,bx+0.06+0.7,G+0.6,G+1.0,z+0.18,z+0.24,dark,0.003); B(bx-0.06-0.7,bx+0.06-0.7,G+0.6,G+1.0,z+0.18,z+0.24,dark,0.003); }
    // trash + ash receptacle
    VC(0.3,G+0.15,G+1.05,M(0x3b3e41),22.4,0.4,undefined,10); VC(0.32,G+1.05,G+1.15,M(0x2f3134),22.4,0.4,undefined,10);
    VC(0.15,G+0.15,G+0.95,M(0x8a8e92),22.4,4.6,undefined,8);
    // bike rack (inverted-U hoops)
    for(let k=0;k<4;k++){ const z=-1.25+0; const x=19.9+k*0.55; ROD([x,G+0.15,4.9],[x,G+0.95,4.9],0.03,galv); ROD([x,G+0.15,5.6],[x,G+0.95,5.6],0.03,galv); B(x-0.03,x+0.03,G+0.92,G+0.98,4.88,5.62,galv,0.005); }
    // flagpole with plain team-colour banner
    VC(0.35,G+0.12,G+0.3,walk,22.6,-0.9-0.0+0.0,undefined,10);
    VC(0.07,G+0.3,G+9.5,M(0xc9cdd1),22.6,-0.9,undefined,8,0.09);
    add(new THREE.SphereGeometry(0.12,8,6),mats.brass,22.6,G+9.6,-0.9);
    B(22.62,22.66,G+8.05,G+9.35,-0.95,-2.9,T,0.005);
    B(22.62,22.67,G+8.7,G+8.85,-0.95,-2.9,white,0.003);
    ROD([22.6,G+9.35,-0.9],[22.6,G+1.2,-0.97],0.008,M(0xeeeeee),undefined,4);
    B(22.55,22.65,G+1.1,G+1.3,-1.0,-0.95,steel,0.005);
  }
  // shrubs beside the entrance plaza and along the office walk
  for(const z of [-1.1,6.0]) for(const x of [20.0]) shrub(x,z,0.35,leaf2);

  // ---------- security cameras on building corners ----------
  for(const [x,z,ax,az] of [[BX0,BZ0,-1,-1],[BX0,BZ1,-1,1],[BX1,BZ0,1,-1],[12.3,BZ1,-1,1]]){
    B(x+ax*0.0-0.1,x+ax*0.0+0.1,8.0,8.25,z-0.1,z+0.1,M(0xe9e9e6),0.02);
    ROD([x,8.1,z],[x+ax*0.45,8.05,z+az*0.45],0.03,M(0xe9e9e6));
    const h=C(0.35,0.16,0.16,M(0xe9e9e6),x+ax*0.55,8.0,z+az*0.55,undefined,0.03); h.rotation.y=Math.atan2(-az,ax);
  }
  // roof drains (overflow) on the membrane
  for(const [x,z] of [[0,-10.8],[6,-10.8],[12,-10.8],[0,3.8],[6,3.8]]) { VC(0.25,R-0.04,R+0.03,M(0x55595c),x,z,undefined,10); VC(0.18,R+0.03,R+0.2,M(0x3b3e41),x,z,undefined,10); }
  // walkway pads on roof to the units
  for(let x=-2.2;x<14.5;x+=1.0) B(x-0.42,x+0.42,R-0.02,R+0.04,-7.1,-6.6,M(0x9b9a94),0.01);

  semi(-5.5, 0xe8e6e1, 1);
  semi(2.5, 0x7f2a22, 2);
  semi(11.9, 0, 3, -24.2, 0, false);   // dropped trailer in the yard

  // ---------- EV chargers at the stall heads ----------
  for(const k of [1,2]){ const x=SX0+k*SW+0.05;
    B(x-0.35,x+0.35,G,G+0.15,16.2,16.55,walk,0.01);
    B(x-0.2,x+0.2,G+0.15,G+1.6,16.3,16.5,M(0xe8e8e4),0.04);
    B(x-0.15,x+0.15,G+1.1,G+1.45,16.28,16.3,M(0x1d2a33),0.005);
    B(x-0.21,x+0.21,G+1.6,G+1.68,16.28,16.52,T,0.01);
    B(x+0.2,x+0.3,G+0.8,G+1.0,16.35,16.45,dark,0.005);
    ROD([x+0.3,G+0.9,16.4],[x+0.45,G+0.3,16.25],0.025,dark);
    VC(0.11,G,G+1.1,yellow,x-0.55,16.1,undefined,8); VC(0.11,G,G+1.1,yellow,x+0.65,16.1,undefined,8); }

  // ---------- intake / exhaust louvers high on the -Z and front walls ----------
  for(const [x,z,s] of [[4.6,BZ0,-1],[10.4,BZ0,-1],[4.2,BZ1,1]]){
    const zz=(a,b)=>[Math.min(z+s*a,z+s*b),Math.max(z+s*a,z+s*b)];
    B(x-0.85+1.6,x+0.85+1.6,3.6,4.8,...zz(-0.01,0.06),darkAlum,0.01);
    for(let k=0;k<6;k++) B(x-0.78+1.6,x+0.78+1.6,3.7+k*0.18,3.78+k*0.18,...zz(0.04,0.1),M(0x6c7176),0.003);
  }
  // apron control joints
  for(let x=-15;x<-4.5;x+=3.5) B(x-0.02,x+0.02,G+0.02,G+0.026,BZ0-0.5,BZ1+0.5,revealM,0.002);
  for(let z=-10;z<5;z+=4) B(-16,BX0,G+0.02,G+0.026,z-0.02,z+0.02,revealM,0.002);
  // hose bibs + downspout boots (yellow guards)
  for(const x of [-1.5,4.6,10.4,16.1]){ B(x-0.16,x+0.16,G,0.9,BZ0-0.42,BZ0-0.02,yellow,0.02); }
  for(const x of [-1.2,4.2,9.7]){ B(x-0.16,x+0.16,G+0.15,0.9,BZ1+0.02,BZ1+0.42,yellow,0.02); }
  // forklift propane cylinder cage
  { const px0=-6.7, px1=-4.7, pz0=9.7, pz1=10.5, cg=M(0x8f969b);
    B(px0-0.1,px1+0.1,G,G+0.1,pz0-0.1,pz1+0.1,walk,0.01);
    for(const x of [px0,px1]) for(const z of [pz0,pz1]) B(x-0.04,x+0.04,G+0.1,G+1.9,z-0.04,z+0.04,cg,0.005);
    for(const y of [G+0.1,G+1.0,G+1.88]){ B(px0,px1,y,y+0.05,pz0-0.03,pz0+0.03,cg,0.004); B(px0,px1,y,y+0.05,pz1-0.03,pz1+0.03,cg,0.004); B(px0-0.03,px0+0.03,y,y+0.05,pz0,pz1,cg,0.004); B(px1-0.03,px1+0.03,y,y+0.05,pz0,pz1,cg,0.004); }
    B(px0,px1,G+1.93,G+1.98,pz0,pz1,cg,0.005);
    for(const x of [px0+0.03,px1-0.03]) B(x-0.005,x+0.005,G+0.15,G+1.85,pz0,pz1,mesh,0.001);
    B(px0,px1,G+0.15,G+1.85,pz1-0.005,pz1+0.005,mesh,0.001);
    for(let k=0;k<4;k++){ const x=px0+0.3+k*0.47; ZC(0.15,pz0+0.05,pz0+0.75,M(0xdfe2e4),x,G+0.27,undefined,10); ZC(0.15,pz0+0.05,pz0+0.75,M(0xdfe2e4),x,G+1.17,undefined,10); }
    B(px0+0.4,px1-0.4,G+0.95,G+1.25,pz0-0.06,pz0-0.03,red,0.004);
  }
  // wheeled trash / recycling carts by the rear man door
  for(const [x,col] of [[-1.4,0x2f3a44],[-0.6,0x2c5a8a],[0.2,0x2f3a44]]){
    const cm=M(col); B(x-0.3,x+0.3,G+0.15,G+1.0,BZ1+0.55,BZ1+1.25,cm,0.04); B(x-0.33,x+0.33,G+1.0,G+1.07,BZ1+0.5,BZ1+1.3,cm,0.02);
    B(x-0.28,x+0.28,G+0.9,G+0.97,BZ1+0.45,BZ1+0.52,cm,0.01);
    for(const dx of [-0.22,0.22]) XC(0.09,x+dx-0.04,x+dx+0.04,dark,G+0.24,BZ1+0.6,undefined,8);
  }
  // 'receiving' sign blank above the dock canopy (team-colour edged)
  B(BX0-0.06,BX0+0.01,6.3,7.0,-6.0,-1.0,white,0.01); B(BX0-0.07,BX0-0.05,6.3,6.42,-6.0,-1.0,T,0.004);
}});
