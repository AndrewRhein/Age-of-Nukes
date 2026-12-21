registerVehicle({ id:'depot-rts', name:'Warehouse (standalone)', nation:'United States', role:'Stores gathered resources', build(K){
  const {THREE, add, box, cyl, extrude, plate, frustum, group, paint, camo, M, mats, team} = K;
  const PI = Math.PI;

  // ---------- helpers ----------
  function B(x0,x1,y0,y1,z0,z1,mat,bev=0.04,parent){
    return add(box(x1-x0,y1-y0,z1-z0,bev), mat, (x0+x1)/2,(y0+y1)/2,(z0+z1)/2, parent);
  }
  function VC(r,y0,y1,mat,x,z,seg=10,r2){ return add(cyl(r, r2===undefined?r:r2, y1-y0, seg), mat, x,(y0+y1)/2,z); }
  function XC(r,x0,x1,mat,y,z,seg=10){ const m=add(cyl(r,r,x1-x0,seg),mat,(x0+x1)/2,y,z); m.rotation.z=PI/2; return m; }
  function ZC(r,z0,z1,mat,x,y,seg=10){ const m=add(cyl(r,r,z1-z0,seg),mat,x,y,(z0+z1)/2); m.rotation.x=PI/2; return m; }
  function ROD(a,b,r,mat,seg=6){
    const va=new THREE.Vector3(...a), vb=new THREE.Vector3(...b), d=vb.clone().sub(va), L=d.length();
    const m=add(cyl(r,r,L,seg),mat,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2);
    m.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), d.normalize());
    return m;
  }
  // face frame: u runs along the wall, n is the distance out from the wall plane (positive = outside)
  const face = (axis, p, s) => ({axis, p, s});
  const nw = (F,n) => F.p + F.s*n;
  function FB(F,u0,u1,y0,y1,n0,n1,mat,bev=0.03){
    const a=nw(F,n0), b=nw(F,n1), w0=Math.min(a,b), w1=Math.max(a,b);
    return F.axis==='z' ? B(u0,u1,y0,y1,w0,w1,mat,bev) : B(w0,w1,y0,y1,u0,u1,mat,bev);
  }
  const FP = (F,u,n) => F.axis==='z' ? [u, nw(F,n)] : [nw(F,n), u];
  function FV(F,r,y0,y1,u,n,mat,seg=10){ const [x,z]=FP(F,u,n); return VC(r,y0,y1,mat,x,z,seg); }
  function FN(F,r,n0,n1,u,y,mat,seg=8){ const a=nw(F,n0), b=nw(F,n1);
    return F.axis==='z' ? ZC(r,Math.min(a,b),Math.max(a,b),mat,u,y,seg) : XC(r,Math.min(a,b),Math.max(a,b),mat,y,u,seg); }
  function FU(F,r,u0,u1,y,n,mat,seg=6){ const w=nw(F,n);
    return F.axis==='z' ? XC(r,u0,u1,mat,y,w,seg) : ZC(r,u0,u1,mat,w,y,seg); }
  function FR(F,a,b,r,mat){ const pa=FP(F,a[0],a[2]), pb=FP(F,b[0],b[2]); return ROD([pa[0],a[1],pa[1]],[pb[0],b[1],pb[1]],r,mat); }

  // ---------- materials ----------
  const padM = paint(0xb3afa5), padEdge = paint(0x9c988f);
  const panelM = paint(0xd8d1c2), baseM = paint(0x8e8a82), revealM = M(0x56534e), coreM = M(0x3e3c39);
  const copingM = M(0x9ea4a8, {roughness:0.6}), alum = M(0xa7adb2, {roughness:0.5}), darkAlum = M(0x3e4246, {roughness:0.6});
  const roofM = paint(0xb4b3ad), roofEdge = M(0xb9b8b2), walkPad = M(0x8b8d8f);
  const glass = mats.glass, glassL = M(0x8fb6c8, {roughness:0.3}), skyM = M(0xdde6e8,{roughness:0.3}), skyM2 = M(0xeef3f4,{roughness:0.3});
  const white = M(0xeceae4), yellow = M(0xe2b521), gasY = M(0xd9b62a), red = mats.red, green = M(0x2fa84f);
  const doorM = paint(0xc8ccce), manDoorM = paint(0x9aa1a6), sealM = M(0x202020), rubber = mats.rubber, steel = mats.steel, dark = mats.dark;
  const rtuM = paint(0xc7c4ba), spandM = M(0x4d555c), lamp = mats.lamp;
  const T = team;

  // ---------- plan ----------
  // lot X[-25,25] Z[-17,17] (front +X). One big warehouse fills it; thin pad right under it.
  const G = 0.15;                                   // pad top
  const BX0=-23, BX1=23, BZ0=-14.3, BZ1=14.3;       // warehouse walls
  const WT=0.32, RH=15.2, PH=16.0;                  // wall thickness, roof, parapet top (1.5x a real 10.6 m)
  const OX0=13.4, OX1=23.7, OZ0=3.0, OZ1=15.0;       // office block (front-right corner, stands proud)
  const OG=13.4, OH=19.4;                           // office glazing top, office parapet top
  const DH = G+1.22;                                // dock floor height

  // pad + chamfered edge strip
  B(-24.6,24.6,0,G,-16.6,16.6,padM,0.03);
  B(-24.75,24.75,0,G*0.6,-16.75,16.75,padEdge,0.02);
  // foundation plinth strip under walls
  B(BX0-0.15,BX1+0.15,G-0.02,G+0.14,BZ0-0.15,BZ1+0.15,padEdge,0.02);

  // ---------- warehouse shell ----------
  B(BX0+WT-0.03,BX1-WT+0.03,G,RH,BZ0+WT-0.03,BZ1-WT+0.03,coreM,0.02);        // dark core (shows in joints)
  B(BX0+WT-0.05,BX1-WT+0.05,RH-0.1,RH+0.06,BZ0+WT-0.05,BZ1-WT+0.05,roofM,0.02); // roof membrane

  const FZm = face('z',BZ0,-1), FZp = face('z',BZ1,1), FXm = face('x',BX0,-1), FXp = face('x',BX1,1);
  const panels = [];
  function wall(F, u0, u1, n){
    const w = (u1-u0)/n;
    for(let i=0;i<n;i++){
      const a0=u0+i*w, a1=a0+w, g=0.04, A0=a0+g, A1=a1-g;
      FB(F,A0,A1,G,PH,-WT,0,panelM,0.06);                          // tilt-up panel
      FB(F,A0+0.02,A1-0.02,G,1.45,-0.01,0.018,baseM,0.01);          // painted base band
      for(const y of [1.45,6.2,12.75,14.95]) FB(F,A0+0.02,A1-0.02,y,y+0.08,-0.01,0.02,revealM,0.005); // reveals
      FB(F,A0+0.02,A1-0.02,13.15,14.35,-0.01,0.04,T,0.01);          // team band
      // lifting-insert patches near the top
      for(const du of [0.3,0.7]) for(const yy of [15.4,3.6]){ const [x,z]=FP(F,a0+du*w,0.0); const d=add(cyl(0.07,0.07,0.07,8),revealM,x,yy,z); if(F.axis==='z') d.rotation.x=PI/2; else d.rotation.z=PI/2; }
      panels.push({F,a0,a1,mid:(a0+a1)/2,w,i,n});
    }
  }
  wall(FZm, BX0, BX1, 11);
  wall(FZp, BX0, OX0, 9);
  wall(FXp, BZ0+WT, OZ0, 4);
  wall(FXm, BZ0+WT, BZ1-WT, 7);
  // parapet coping
  B(BX0-0.06,BX0+WT+0.06,PH,PH+0.1,BZ0-0.06,BZ1+0.06,copingM,0.02);
  B(BX1-WT-0.06,BX1+0.06,PH,PH+0.1,BZ0-0.06,OZ0,copingM,0.02);
  B(BX0-0.06,BX1+0.06,PH,PH+0.1,BZ0-0.06,BZ0+WT+0.06,copingM,0.02);
  B(BX0-0.06,OX0,PH,PH+0.1,BZ1-WT-0.06,BZ1+0.06,copingM,0.02);

  // ---------- clerestory windows (two rows, every panel without a drive-in door below) ----------
  for(const p of panels){
    const {F,mid} = p, half = Math.min(1.45, p.w/2-0.55);
    for(const [y0,y1] of [[8.0,9.3],[10.3,11.6]]){
      FB(F,mid-half-0.07,mid+half+0.07,y0-0.05,y1+0.05,-0.01,0.05,darkAlum,0.01);
      FB(F,mid-half,mid+half,y0,y1,0.03,0.07,glass,0.005);
      FB(F,mid-half-0.12,mid+half+0.12,y0-0.15,y0-0.05,-0.01,0.12,white,0.01);  // sill
      FB(F,mid-half-0.1,mid+half+0.1,y1+0.05,y1+0.13,-0.01,0.07,revealM,0.005);    // head flashing
      for(const dm of [-half/3,half/3]) FB(F,mid+dm-0.03,mid+dm+0.03,y0,y1,0.05,0.09,darkAlum,0.004); // mullions
    }
  }

  // ---------- loading docks on both long sides ----------
  function dock(F, uc){
    FB(F,uc-1.5,uc+1.5,G,DH,-0.02,0.12,padEdge,0.02);                         // dock face
    FB(F,uc-1.48,uc-1.36,DH,DH+3.1,-0.02,0.1,steel,0.01);                      // frame
    FB(F,uc+1.36,uc+1.48,DH,DH+3.1,-0.02,0.1,steel,0.01);
    FB(F,uc-1.48,uc+1.48,DH+3.0,DH+3.12,-0.02,0.1,steel,0.01);
    FB(F,uc-1.36,uc+1.36,DH,DH+3.0,-0.02,0.07,doorM,0.02);                     // sectional door
    for(const s2 of [-1,1]) FB(F,uc+s2*1.33-0.04,uc+s2*1.33+0.04,DH,DH+3.0,0.05,0.1,sealM,0.004); // jamb brush seals
    for(let k=1;k<6;k++) FB(F,uc-1.34,uc+1.34,DH+k*0.5-0.02,DH+k*0.5+0.02,0.06,0.085,revealM,0.005);
    for(let k=0;k<4;k++){ const wz=uc-1.0+k*0.667; FB(F,wz-0.22,wz+0.22,DH+2.1,DH+2.35,0.06,0.09,glass,0.005); }
    FB(F,uc-0.12,uc+0.12,DH+0.15,DH+0.3,0.06,0.1,dark,0.005);                 // handle
    // foam dock shelter
    FB(F,uc-1.75,uc-1.4,DH-0.15,DH+3.3,0.01,0.42,sealM,0.04);
    FB(F,uc+1.4,uc+1.75,DH-0.15,DH+3.3,0.01,0.42,sealM,0.04);
    FB(F,uc-1.75,uc+1.75,DH+3.05,DH+3.6,0.01,0.5,sealM,0.04);
    FB(F,uc-1.6,uc+1.6,DH+3.22,DH+3.34,0.49,0.51,yellow,0.005);
    for(const s of [-1,1]) FB(F,uc+s*1.575-0.04,uc+s*1.575+0.04,DH+0.2,DH+2.9,0.41,0.43,yellow,0.004);
    // leveller lip
    FB(F,uc-1.05,uc+1.05,DH-0.07,DH,-0.02,0.32,steel,0.01);
    FB(F,uc-1.05,uc+1.05,DH-0.12,DH-0.06,0.26,0.33,yellow,0.005);
    for(let k=-3;k<=3;k++) FB(F,uc+k*0.28-0.02,uc+k*0.28+0.02,DH,DH+0.015,0.0,0.3,dark,0.003);
    // bumpers
    for(const s of [-1,1]){
      FB(F,uc+s*1.12-0.14,uc+s*1.12+0.14,DH-0.6,DH-0.1,0.1,0.26,rubber,0.02);
      for(let k=0;k<3;k++) FB(F,uc+s*1.12-0.13,uc+s*1.12+0.13,DH-0.55+k*0.16,DH-0.51+k*0.16,0.25,0.27,dark,0.003);
    }
    // vehicle restraint
    FB(F,uc-0.35,uc+0.35,0.32,0.64,0.1,0.32,yellow,0.02);
    FB(F,uc-0.12,uc+0.12,0.36,0.56,0.3,0.45,dark,0.01);
    // dock light on swing arm
    const lu = uc+1.86;
    FB(F,lu-0.08,lu+0.08,DH+2.2,DH+2.6,-0.01,0.08,dark,0.01);
    FN(F,0.03,0.05,1.0,lu,DH+2.45,dark,6);
    FB(F,lu-0.09,lu+0.09,DH+2.3,DH+2.5,0.9,1.15,dark,0.02);
    FB(F,lu-0.06,lu+0.06,DH+2.25,DH+2.31,0.95,1.1,lamp,0.005);
    // traffic light
    FB(F,uc-1.95,uc-1.79,DH+1.1,DH+1.6,-0.01,0.1,dark,0.01);
    FB(F,uc-1.91,uc-1.83,DH+1.4,DH+1.5,0.09,0.12,red,0.005);
    FB(F,uc-1.91,uc-1.83,DH+1.2,DH+1.3,0.09,0.12,green,0.005);
    // team placard
    FB(F,uc-0.3,uc+0.3,DH+3.68,DH+4.02,-0.01,0.04,T,0.01);
    // canopy hung on tie rods
    FB(F,uc-1.8,uc+1.8,5.58,5.74,0,1.7,copingM,0.02);
    FB(F,uc-1.8,uc+1.8,5.48,5.82,1.56,1.72,copingM,0.01);
    for(const s of [-1,1]){
      FR(F,[uc+s*1.45,5.74,1.6],[uc+s*1.45,7.25,0.03],0.035,steel);
      FB(F,uc+s*1.45-0.08,uc+s*1.45+0.08,7.12,7.36,-0.01,0.08,steel,0.01);
    }
  }
  function manDoor(F, uc, withCanopy=true){
    FB(F,uc-0.6,uc+0.6,G,2.45,-0.02,0.08,darkAlum,0.01);
    FB(F,uc-0.5,uc+0.5,G,2.33,0.05,0.1,manDoorM,0.01);
    FB(F,uc-0.15,uc+0.15,1.5,1.95,0.08,0.11,glass,0.004);
    FB(F,uc+0.3,uc+0.42,1.0,1.08,0.09,0.15,steel,0.004);
    FB(F,uc-0.45,uc+0.45,G,G+0.25,0.09,0.12,steel,0.004);                     // kick plate
    if(withCanopy){
      FB(F,uc-0.85,uc+0.85,2.75,2.86,-0.01,1.0,copingM,0.01);
      for(const s of [-1,1]) FR(F,[uc+s*0.7,2.86,0.9],[uc+s*0.7,3.8,0.02],0.025,steel);
    }
    FB(F,uc-0.12,uc+0.12,2.95,3.2,-0.01,0.14,dark,0.01);                      // door light
    FB(F,uc-0.09,uc+0.09,2.92,2.96,0.02,0.12,lamp,0.004);
  }

  const dockPanels = [];
  panels.forEach(p => {
    if(p.F===FZm && p.i>=1 && p.i<=9){ dock(p.F,p.mid); dockPanels.push(p); }
    if(p.F===FZp && p.i>=1 && p.i<=7){ dock(p.F,p.mid); dockPanels.push(p); }
  });
  manDoor(FZm, panels.find(p=>p.F===FZm&&p.i===0).mid);
  manDoor(FZm, panels.find(p=>p.F===FZm&&p.i===10).mid);
  manDoor(FZp, panels.find(p=>p.F===FZp&&p.i===0).mid);
  manDoor(FZp, panels.find(p=>p.F===FZp&&p.i===8).mid);
  manDoor(FXp, panels.find(p=>p.F===FXp&&p.i===1).mid);
  manDoor(FXm, panels.find(p=>p.F===FXm&&p.i===1).mid);

  // ---------- drive-in doors on the rear ----------
  for(const i of [3,5]){
    const p = panels.find(q=>q.F===FXm&&q.i===i), F=FXm, uc=p.mid, DW=1.85, DT=G+5.0;
    FB(F,uc-DW-0.14,uc-DW,G,DT+0.14,-0.02,0.12,steel,0.01);
    FB(F,uc+DW,uc+DW+0.14,G,DT+0.14,-0.02,0.12,steel,0.01);
    FB(F,uc-DW-0.14,uc+DW+0.14,DT,DT+0.14,-0.02,0.12,steel,0.01);
    FB(F,uc-DW,uc+DW,G,DT,-0.02,0.07,doorM,0.02);
    for(let k=1;k<10;k++) FB(F,uc-DW+0.02,uc+DW-0.02,G+k*0.5-0.02,G+k*0.5+0.02,0.06,0.085,revealM,0.005);
    for(let k=0;k<5;k++){ const wz=uc-1.4+k*0.7; FB(F,wz-0.24,wz+0.24,G+3.1,G+3.4,0.06,0.09,glass,0.005); }
    FB(F,uc-DW-0.05,uc+DW+0.05,DT+0.14,DT+0.75,-0.01,0.35,darkAlum,0.02);     // coil hood
    // jamb guards + pipe bollards
    for(const s of [-1,1]){
      FB(F,uc+s*(DW+0.14)-0.08,uc+s*(DW+0.14)+0.08,G,1.3,-0.01,0.2,yellow,0.01);
      FV(F,0.15,G,G+1.15,uc+s*(DW+0.45),0.45,yellow,12);
      FV(F,0.16,G+1.15,G+1.2,uc+s*(DW+0.45),0.45,yellow,12);
      for(let k=0;k<4;k++) FB(F,uc+s*(DW+0.14)-0.085,uc+s*(DW+0.14)+0.085,0.35+k*0.25,0.45+k*0.25,0.15,0.21,dark,0.004);
    }
    FB(F,uc-0.6,uc+0.6,DT+0.85,DT+1.25,-0.01,0.04,T,0.01);                    // team placard
    FB(F,uc-0.25,uc+0.25,DT+1.4,DT+1.7,-0.01,0.18,dark,0.01);                 // flood light
    FB(F,uc-0.2,uc+0.2,DT+1.36,DT+1.41,0.02,0.16,lamp,0.004);
  }

  // ---------- wall packs + downspouts ----------
  function wallPack(F,u,y){
    FB(F,u-0.2,u+0.2,y,y+0.32,-0.01,0.18,dark,0.02);
    FB(F,u-0.16,u+0.16,y-0.04,y+0.01,0.03,0.16,lamp,0.005);
    FV(F,0.02,y+0.32,y+0.9,u,0.04,steel,6);                                      // conduit
  }
  panels.forEach(p => {
    if(p.F===FXm && (p.i===3||p.i===5)) return;
    wallPack(p.F,p.mid,7.5);
  });
  function downspout(F,u){
    FB(F,u-0.2,u+0.2,15.0,15.25,-0.05,0.24,copingM,0.01);                      // scupper
    FB(F,u-0.27,u+0.27,14.3,15.0,0.0,0.42,copingM,0.02);                       // conductor head
    FB(F,u-0.1,u+0.1,0.5,14.35,0.1,0.3,copingM,0.02);                          // pipe
    for(let y=1.6;y<14;y+=2.4) FB(F,u-0.14,u+0.14,y,y+0.06,0.0,0.33,steel,0.005);
    FB(F,u-0.1,u+0.1,G+0.05,0.55,0.1,0.55,copingM,0.02);                       // shoe
    FB(F,u-0.25,u+0.25,G,G+0.07,0.3,1.0,padEdge,0.01);                         // splash block
  }
  // long sides: at panel joints between docks (every second joint)
  for(const F of [FZm,FZp]){
    const ps = panels.filter(p=>p.F===F);
    ps.forEach((p,i) => { if(i>0 && i%2===1) downspout(F,p.a0); });
  }
  downspout(FXm, panels.filter(p=>p.F===FXm)[2].a0);
  downspout(FXm, panels.filter(p=>p.F===FXm)[5].a1);

  // ---------- rear roof ladder with cage ----------
  {
    const F=FXm, u=panels.find(p=>p.F===FXm&&p.i===0).mid+0.6, n0=0.2;
    for(const s of [-1,1]){
      FB(F,u+s*0.25-0.03,u+s*0.25+0.03,G+2.4,PH+1.1,n0-0.03,n0+0.03,steel,0.005);
      for(let y=G+3.0;y<PH;y+=2.0) FB(F,u+s*0.25-0.04,u+s*0.25+0.04,y,y+0.06,-0.01,n0,steel,0.005);
      FB(F,u+s*0.25-0.03,u+s*0.25+0.03,PH+1.05,PH+1.11,-0.45,n0+0.03,steel,0.005); // goose-neck over coping
      FB(F,u+s*0.25-0.03,u+s*0.25+0.03,PH+0.1,PH+1.1,-0.45,-0.39,steel,0.005);
    }
    for(let y=G+2.7;y<PH+0.9;y+=0.3) FU(F,0.018,u-0.25,u+0.25,y,n0,steel,5);
    // security door at the bottom of the ladder
    FB(F,u-0.35,u+0.35,G+2.4,G+4.6,n0+0.04,n0+0.08,M(0x6b7075),0.005);
    // cage hoops + straps
    for(let y=G+4.8;y<PH+0.5;y+=1.2){
      FB(F,u-0.38,u+0.38,y,y+0.05,0.9,0.95,steel,0.004);
      for(const s of [-1,1]) FB(F,u+s*0.38-0.025,u+s*0.38+0.025,y,y+0.05,n0,0.95,steel,0.004);
    }
    for(const du of [-0.38,0,0.38]) FB(F,u+du-0.02,u+du+0.02,G+4.8,PH+0.55,du===0?0.9:0.55,du===0?0.95:0.6,steel,0.003);
  }

  // ---------- rear wall services: electrical gear, gas meter ----------
  {
    const F=FXm, p6=panels.find(p=>p.F===FXm&&p.i===6), uc=p6.mid;
    FB(F,uc-1.3,uc+0.4,G,2.3,-0.01,0.45,M(0x7d8287),0.02);                     // switchboard
    for(let k=0;k<4;k++) FB(F,uc-1.25+k*0.41,uc-0.88+k*0.41,G+0.15,2.15,0.44,0.47,M(0x6f7479),0.005);
    for(let k=0;k<3;k++) FB(F,uc+0.7+k*0.35,uc+0.98+k*0.35,1.2,1.65,-0.01,0.18,M(0x8c9196),0.01); // meters
    for(let k=0;k<3;k++) FV(F,0.06,1.65,2.3,uc+0.84+k*0.35,0.09,M(0x8c9196),8);
    FB(F,uc+0.6,uc+1.75,2.3,2.4,-0.01,0.14,steel,0.005);
    for(const du of [-1.0,-0.6,-0.2]) FV(F,0.05,2.3,12.6,uc+du,0.07,steel,6);    // conduits up the wall
    FB(F,uc-1.15,uc-0.05,12.6,12.7,-0.01,0.12,steel,0.005);
    const p1=panels.find(p=>p.F===FXm&&p.i===2), ug=p1.mid;
    FV(F,0.07,G,1.1,ug-0.6,0.25,gasY,8); FN(F,0.06,0.0,0.25,ug-0.6,1.05,gasY,8);
    FB(F,ug-0.45,ug-0.05,0.6,1.05,-0.01,0.3,M(0x8c9196),0.02);
    FV(F,0.07,G,0.6,ug-0.25,0.15,gasY,8);
    FV(F,0.06,1.05,14.6,ug+0.2,0.12,gasY,8);                                      // gas riser to roof
    FN(F,0.06,0.0,0.12,ug+0.2,1.0,gasY,8);
    for(let y=3;y<14;y+=2.5) FB(F,ug+0.1,ug+0.3,y,y+0.06,-0.01,0.2,steel,0.004);
    FB(F,ug+0.08,ug+0.32,14.5,14.7,0.0,0.2,steel,0.005);
  }

  // ---------- office block (front-right corner) ----------
  const glzX = OX1-0.1, glzZ = OZ1-0.1;
  B(OX0,glzX,G,OG,OZ0,glzZ,glass,0.02);                                   // glazing volume
  // piers
  B(OX1-0.85,OX1+0.05,G,OG+0.05,OZ1-0.85,OZ1+0.05,panelM,0.05);
  B(OX1-0.85,OX1+0.05,G,OG+0.05,OZ0-0.12,OZ0+0.7,panelM,0.05);
  B(OX0-0.12,OX0+0.7,G,OG+0.05,OZ1-0.85,OZ1+0.05,panelM,0.05);
  // fascia (parapet walls)
  B(OX0-0.06,OX1+0.06,OG,OH,OZ0-0.06,OZ1+0.06,panelM,0.06);
  B(OX0+0.25,OX1-0.25,OH-0.02,OH+0.04,OZ0+0.25,OZ1-0.25,roofM,0.02);     // office roof
  // coping ring (forms a low parapet)
  B(OX0-0.1,OX1+0.1,OH,OH+0.55,OZ0-0.1,OZ0+0.25,copingM,0.02);
  B(OX0-0.1,OX1+0.1,OH,OH+0.55,OZ1-0.25,OZ1+0.1,copingM,0.02);
  B(OX0-0.1,OX0+0.25,OH,OH+0.55,OZ0-0.1,OZ1+0.1,copingM,0.02);
  B(OX1-0.25,OX1+0.1,OH,OH+0.55,OZ0-0.1,OZ1+0.1,copingM,0.02);
  // fascia bands, reveals and team band on all four sides
  const OF = [face('x',OX1+0.06,1), face('z',OZ1+0.06,1), face('x',OX0-0.06,-1), face('z',OZ0-0.06,-1)];
  OF.forEach((F,k) => {
    const [u0,u1] = F.axis==='x' ? [OZ0,OZ1] : [OX0,OX1];
    FB(F,u0+0.1,u1-0.1,16.55,17.75,-0.01,0.04,T,0.01);
    for(const y of [14.3,16.2,18.1]) FB(F,u0+0.1,u1-0.1,y,y+0.08,-0.01,0.02,revealM,0.005);
    // ribbon window above the curtain wall (outer faces) / above the warehouse roof (inner faces)
    const yr = k<2 ? 14.6 : 18.35;
    if(k<2){
      FB(F,u0+0.6,u1-0.6,yr-0.05,yr+1.35,-0.01,0.05,darkAlum,0.01);
      FB(F,u0+0.65,u1-0.65,yr,yr+1.3,0.03,0.07,glass,0.005);
      for(let u=u0+1.6;u<u1-0.9;u+=1.5) FB(F,u-0.04,u+0.04,yr,yr+1.3,0.05,0.09,darkAlum,0.004);
    }
    // vertical fascia seams
    for(let u=u0+2.6;u<u1-1;u+=2.6) FB(F,u-0.03,u+0.03,OG,16.55,-0.01,0.02,revealM,0.004);
  });
  // curtain walls on the two outer faces
  const CW = [[face('x',glzX,1), OZ0+0.7, OZ1-0.85], [face('z',glzZ,1), OX0+0.7, OX1-0.85]];
  for(const [F,u0,u1] of CW){
    const n = Math.round((u1-u0)/1.5), du=(u1-u0)/n;
    for(let k=0;k<=n;k++) FB(F,u0+k*du-0.06,u0+k*du+0.06,G,OG,-0.03,0.1,darkAlum,0.01);       // mullions
    for(const yf of [G,4.55,8.95]){
      FB(F,u0,u1,yf+3.55,yf+4.4,-0.02,0.08,spandM,0.01);                          // spandrel
      FB(F,u0,u1,yf+1.35,yf+1.42,-0.02,0.07,darkAlum,0.005);                       // transom
      if(yf>G){                                                                     // sunshade + brackets
        FB(F,u0,u1,yf+3.45,yf+3.53,0.1,0.95,alum,0.01);
        for(let k=0;k<=n;k+=2) FB(F,u0+k*du-0.03,u0+k*du+0.03,yf+3.3,yf+3.53,0.08,0.92,darkAlum,0.004);
      }
    }
    FB(F,u0,u1,G,G+0.22,-0.02,0.08,darkAlum,0.005);                                // sill
  }
  // entrance on the front face of the office
  {
    const F = face('x',glzX,1), z0=7.6, z1=10.4;
    FB(F,z0,z1,G,3.2,-0.02,0.16,darkAlum,0.01);
    FB(F,z0+0.08,(z0+z1)/2-0.03,G+0.05,2.9,0.12,0.2,glassL,0.005);
    FB(F,(z0+z1)/2+0.03,z1-0.08,G+0.05,2.9,0.12,0.2,glassL,0.005);
    FB(F,z0+0.08,z1-0.08,2.9,3.15,0.12,0.2,darkAlum,0.005);
    for(const s of [-1,1]) FB(F,(z0+z1)/2+s*0.22-0.03,(z0+z1)/2+s*0.22+0.03,0.9,1.8,0.18,0.25,M(0xc4c8cc,{roughness:0.35}),0.004);
    // cantilevered canopy on tie rods
    FB(F,z0-1.0,z1+1.0,3.55,3.75,0.0,1.4,copingM,0.02);
    FB(F,z0-1.0,z1+1.0,3.45,3.82,1.25,1.4,darkAlum,0.01);
    for(const z of [z0-0.6,z1+0.6]){ FR(F,[z,3.75,1.2],[z,5.4,0.02],0.04,steel); FB(F,z-0.09,z+0.09,5.25,5.5,-0.01,0.1,steel,0.01); }
    FB(F,z0-1.0,z1+1.0,3.82,3.92,1.25,1.4,T,0.005);                             // team trim on canopy
    for(const z of [z0+0.2,(z0+z1)/2,z1-0.2]) for(const n of [0.45,1.0]) { const [x,zz]=FP(F,z,n); VC(0.1,3.48,3.56,lamp,x,zz,8); }
    // blank sign panel on the fascia
    const Fs = face('x',OX1+0.06,1);
    FB(Fs,6.0,12.0,13.55,14.15,-0.01,0.05,white,0.01);
    FB(Fs,6.1,11.9,13.62,14.08,0.04,0.06,M(0xb9bec2),0.005);
  }
  // office rooftop: units, screen, hatch
  {
    const R = OH+0.04;
    for(const [x,z] of [[16.2,10.5],[20.6,10.5]]){
      B(x-1.6,x+1.6,R-0.02,R+0.3,z-1.0,z+1.0,roofEdge,0.02);
      B(x-1.45,x+1.45,R+0.3,R+1.45,z-0.85,z+0.85,rtuM,0.05);
      for(const dx of [-0.6,0.6]){ VC(0.36,R+1.45,R+1.52,dark,x+dx,z,14); VC(0.38,R+1.52,R+1.56,steel,x+dx,z,14); }
      for(let k=0;k<5;k++) B(x-1.46,x-1.43,R+0.45+k*0.18,R+0.55+k*0.18,z-0.7,z+0.7,steel,0.003);
    }
    // louvred screen wall on posts
    for(let x=14.6;x<23.0;x+=1.6) B(x-0.06,x+0.06,R,R+2.0,7.6,7.72,steel,0.01);
    for(let k=0;k<6;k++) B(14.6,22.2,R+0.35+k*0.3,R+0.48+k*0.3,7.72,7.8,copingM,0.005);
    // roof hatch
    B(15.0,15.9,R,R+0.45,4.6,5.5,copingM,0.02);
    B(14.95,15.95,R+0.45,R+0.52,4.55,5.55,M(0x8b9094),0.02);
    // vent stacks
    for(const [x,z] of [[22.3,4.3],[18.4,4.6],[21.0,5.6]]){ VC(0.08,R,R+0.9,dark,x,z,8); VC(0.13,R+0.9,R+1.0,dark,x,z,8); }
  }

  // ---------- warehouse roof: skylights, units, fans, gas line, hatch ----------
  const R = RH+0.06;
  for(const x of [-19.5,-15.5,-11.5,-7.5,-3.5,0.5,4.5,8.5,12.5,16.5,20.5]) for(const z of [-11,-6.5,6.5,11]){
    if(x>11 && z>2) continue;
    B(x-0.75,x+0.75,R-0.02,R+0.32,z-1.4,z+1.4,roofEdge,0.03);
    B(x-0.65,x+0.65,R+0.32,R+0.44,z-1.3,z+1.3,skyM,0.03);
    B(x-0.52,x+0.52,R+0.44,R+0.54,z-1.15,z+1.15,skyM2,0.03);
    for(const dz of [-0.65,0,0.65]) B(x-0.67,x+0.67,R+0.42,R+0.46,z+dz-0.03,z+dz+0.03,alum,0.004);
  }
  function rtu(x,z){
    const L=3.4, Wd=1.9;
    B(x-L/2-0.12,x+L/2+0.12,R-0.02,R+0.35,z-Wd/2-0.12,z+Wd/2+0.12,roofEdge,0.02);  // curb
    B(x-L/2,x+L/2,R+0.35,R+1.65,z-Wd/2,z+Wd/2,rtuM,0.05);
    B(x-L/2+0.05,x-0.15,R+1.65,R+1.72,z-Wd/2+0.05,z+Wd/2-0.05,rtuM,0.02);
    for(const dx of [L*0.17, L*0.38]){
      VC(0.4,R+1.65,R+1.72,dark,x+dx,z,14);
      VC(0.42,R+1.72,R+1.76,steel,x+dx,z,14);
      B(x+dx-0.42,x+dx+0.42,R+1.76,R+1.79,z-0.02,z+0.02,steel,0.003);
      B(x+dx-0.02,x+dx+0.02,R+1.76,R+1.79,z-0.42,z+0.42,steel,0.003);
    }
    // louvres + access panels on both long sides
    for(const s of [-1,1]){
      const zf = z+s*Wd/2;
      for(let k=0;k<5;k++) B(x+0.2,x+L/2-0.15,R+0.55+k*0.2,R+0.63+k*0.2,Math.min(zf,zf+s*0.03),Math.max(zf,zf+s*0.03),steel,0.003);
      B(x-L/2+0.15,x-0.2,R+0.5,R+1.5,Math.min(zf,zf+s*0.025),Math.max(zf,zf+s*0.025),M(0xb5b2a8),0.005);
      B(x-0.5,x-0.38,R+0.95,R+1.05,Math.min(zf,zf+s*0.06),Math.max(zf,zf+s*0.06),steel,0.003);
    }
    // disconnect box + walk pad
    B(x-L/2-0.08,x-L/2+0.02,R+0.6,R+1.0,z-0.2,z+0.2,M(0x8c9196),0.01);
    B(x-L/2-1.6,x-L/2-0.12,R-0.02,R+0.04,z-0.5,z+0.5,walkPad,0.01);
  }
  const RTUS = [-19,-13,-7,-1,5,10.5];
  RTUS.forEach(x => rtu(x,0));
  // gas line on pipe supports along the roof, with drops to each unit
  const gz = 2.0, gy = R+0.42;
  XC(0.06,-21.8,11.8,gasY,gy,gz,8);
  for(let x=-21.5;x<=11.6;x+=2.2){ B(x-0.12,x+0.12,R-0.02,R+0.1,gz-0.18,gz+0.18,M(0x2f3133),0.01); VC(0.03,R+0.1,gy-0.05,steel,x,gz,6); B(x-0.07,x+0.07,gy-0.08,gy-0.04,gz-0.1,gz+0.1,steel,0.003); }
  RTUS.forEach(x => { ZC(0.045,1.05,gz,gasY,x+0.8,gy,8); VC(0.045,R+0.9,gy,gasY,x+0.8,1.05,8); B(x+0.7,x+0.9,R+0.95,R+1.15,1.0,1.12,M(0x8c9196),0.004); });
  // riser from the rear wall up over the parapet to the gas line
  {
    const ug = panels.find(p=>p.F===FXm&&p.i===2).mid + 0.2;
    const xw = BX0-0.12;
    VC(0.06,14.6,PH+0.55,gasY,xw,ug,8);
    XC(0.06,xw,BX0+1.0,gasY,PH+0.55,ug,8);
    VC(0.06,gy,PH+0.55,gasY,BX0+1.0,ug,8);
    B(BX0+0.8,BX0+1.2,R-0.02,R+0.1,ug-0.2,ug+0.2,M(0x2f3133),0.01);
    if(Math.abs(ug-gz)>0.1) ZC(0.06,Math.min(ug,gz),Math.max(ug,gz),gasY,BX0+1.0,gy,8);
    XC(0.06,BX0+1.0,-21.8,gasY,gy,gz,8);
  }
  // mushroom exhaust fans near the long parapets
  for(const x of [-17.5,-9.5,-1.5,6.5]) for(const z of [-13.2,13.2]){
    B(x-0.45,x+0.45,R-0.02,R+0.3,z-0.45,z+0.45,roofEdge,0.02);
    VC(0.3,R+0.3,R+0.75,M(0x9aa0a4),x,z,12);
    VC(0.55,R+0.75,R+0.9,M(0xa8aeb2),x,z,12,0.6);
    VC(0.2,R+0.9,R+1.05,M(0xa8aeb2),x,z,10,0.55);
  }
  // roof drains and walkway pads
  for(const x of [-15,-3,9]) for(const z of [-8.8,8.8]){ VC(0.22,R-0.02,R+0.04,dark,x,z,10); VC(0.14,R+0.04,R+0.14,steel,x,z,8); }
  B(-21.9,-13.5,R-0.02,R+0.04,-3.5,-2.8,walkPad,0.01);
  // roof hatch near the ladder with safety rail
  {
    const hz = panels.find(p=>p.F===FXm&&p.i===0).mid + 0.6, hx = BX0+2.2;
    B(hx-0.5,hx+0.5,R-0.02,R+0.5,hz+0.8,hz+1.8,copingM,0.02);
    B(hx-0.55,hx+0.55,R+0.5,R+0.57,hz+0.75,hz+1.85,M(0x8b9094),0.02);
    for(const [x,z] of [[hx-0.7,hz+0.6],[hx+0.7,hz+0.6],[hx-0.7,hz+2.0],[hx+0.7,hz+2.0]]) VC(0.03,R,R+1.07,yellow,x,z,6);
    XC(0.03,hx-0.7,hx+0.7,yellow,R+1.07,hz+0.6,6); XC(0.03,hx-0.7,hx+0.7,yellow,R+1.07,hz+2.0,6);
    ZC(0.03,hz+0.6,hz+2.0,yellow,hx-0.7,R+1.07,6); ZC(0.03,hz+0.6,hz+2.0,yellow,hx+0.7,R+1.07,6);
    XC(0.025,hx-0.7,hx+0.7,yellow,R+0.6,hz+2.0,6);
    // walk pad from the ladder to the hatch
    B(BX0+WT,hx-0.5,R-0.02,R+0.04,hz-0.35,hz+0.35,walkPad,0.01);
  }

  // ---------- extra roof and wall detail ----------
  // membrane seams across the roof
  for(let x=BX0+2.0;x<BX1-0.5;x+=3.0){
    const z1 = x>OX0-0.1 ? OZ0 : BZ1-WT;
    B(x-0.04,x+0.04,R-0.01,R+0.012,BZ0+WT,z1,roofEdge,0.003);
  }
  // coping cover plates
  for(let x=BX0+1.5;x<BX1-0.5;x+=3.0){
    B(x-0.08,x+0.08,PH+0.1,PH+0.13,BZ0-0.08,BZ0+WT+0.08,alum,0.004);
    if(x<OX0-0.3) B(x-0.08,x+0.08,PH+0.1,PH+0.13,BZ1-WT-0.08,BZ1+0.08,alum,0.004);
  }
  for(let z=BZ0+1.5;z<BZ1-0.5;z+=3.0){
    B(BX0-0.08,BX0+WT+0.08,PH+0.1,PH+0.13,z-0.08,z+0.08,alum,0.004);
    if(z<OZ0-0.3) B(BX1-WT-0.08,BX1+0.08,PH+0.1,PH+0.13,z-0.08,z+0.08,alum,0.004);
  }
  // lightning air terminals along the parapet
  function airTerm(x,z){ B(x-0.07,x+0.07,PH+0.1,PH+0.16,z-0.07,z+0.07,steel,0.005); VC(0.012,PH+0.16,PH+0.9,brassM,x,z,5); }
  const brassM = mats.brass;
  for(let x=BX0+3.0;x<BX1-1;x+=6.0){ airTerm(x,BZ0+WT/2); if(x<OX0-0.5) airTerm(x,BZ1-WT/2); }
  for(let z=BZ0+4.5;z<BZ1-1;z+=6.0){ airTerm(BX0+WT/2,z); if(z<OZ0-0.5) airTerm(BX1-WT/2,z); }
  // gravity relief vents
  for(let x=-20.5;x<=10;x+=5) for(const z of [-3.8,3.8]){
    B(x-0.4,x+0.4,R-0.02,R+0.3,z-0.4,z+0.4,roofEdge,0.02);
    B(x-0.5,x+0.5,R+0.3,R+0.62,z-0.5,z+0.5,M(0x9aa0a4),0.03);
  }
  // unit conduits + condensate drains
  RTUS.forEach(x => { VC(0.025,R,R+0.6,steel,x-1.75,-0.12,6); VC(0.03,R,R+0.45,M(0xe8e6e0),x+1.2,-1.0,6); });
  // fire department connection, alarm bell, key box on the front wall
  {
    const F=FXp, pf=panels.find(p=>p.F===FXp&&p.i===2), u=pf.mid;
    FN(F,0.1,-0.01,0.35,u,0.95,red,10);
    FB(F,u-0.32,u+0.32,0.82,1.08,0.3,0.45,brassM,0.02);
    for(const s2 of [-1,1]) FN(F,0.07,0.45,0.58,u+s2*0.2,0.95,brassM,10);
    FB(F,u-0.35,u+0.35,1.35,1.75,-0.01,0.03,white,0.005);
    FN(F,0.22,-0.01,0.12,u,3.3,red,14);
    FB(F,u+0.6,u+0.85,1.6,1.9,-0.01,0.12,dark,0.01);
    FB(F,u-0.85,u-0.6,3.1,3.4,-0.01,0.1,red,0.01);
  }
  downspout(FXp, panels.filter(p=>p.F===FXp)[1].a0);
  downspout(FXp, panels.filter(p=>p.F===FXp)[3].a0);
  // pipe bollards guarding every man door
  for(const [F,i] of [[FZm,0],[FZm,10],[FZp,0],[FZp,8],[FXp,1],[FXm,1]]){
    const u = panels.find(p=>p.F===F&&p.i===i).mid;
    for(const s2 of [-1,1]){ FV(F,0.1,G,G+1.0,u+s2*0.95,0.35,yellow,10); FV(F,0.11,G+1.0,G+1.05,u+s2*0.95,0.35,yellow,10); }
  }
  // wheel-chock signs on each dock face
  dockPanels.forEach(p => { FB(p.F,p.mid+0.55,p.mid+0.9,0.3,0.68,0.1,0.15,yellow,0.005); FB(p.F,p.mid+0.57,p.mid+0.88,0.45,0.53,0.14,0.16,dark,0.003); });
  // satellite dish on the office roof
  {
    const x=22.4, z=13.7, y0=OH+0.04;
    B(x-0.4,x+0.4,y0,y0+0.1,z-0.4,z+0.4,walkPad,0.01);
    VC(0.05,y0+0.1,y0+1.0,steel,x,z,8);
    const d = add(cyl(0.55,0.15,0.18,16), M(0xe3e3de), x+0.1, y0+1.2, z-0.1); d.rotation.z = 0.9; d.rotation.y = 0.6;
    ROD([x,y0+0.9,z],[x+0.12,y0+1.12,z-0.1],0.03,steel);
    ROD([x+0.1,y0+1.2,z-0.1],[x-0.25,y0+1.5,z+0.15],0.015,steel);
    B(x-0.3,x-0.2,y0+1.45,y0+1.58,z+0.1,z+0.2,dark,0.01);
  }
  // team-colour roof markers on the parapet tops at each corner (read from above)
  for(const [x,z] of [[BX0+0.16,BZ0+1.2],[BX0+0.16,BZ1-1.2],[BX1-0.16,BZ0+1.2]]) B(x-0.17,x+0.17,PH+0.1,PH+0.14,z-1.0,z+1.0,T,0.005);
}});
