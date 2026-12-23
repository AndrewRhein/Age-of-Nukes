// Artillery factory (game id `works`), 4 × 4 tiles. Bores and proofs gun barrels.
// Shape comes from the job: a long barrel-vaulted boring hall; a tall heat-treatment tower where barrels hang to be
// hardened; a low shell shop on the shaded side; and, in the sun, a huge finished barrel cocked up on a yellow proof mount.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI4=()=>Math.PI/4;
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32;                // heat-treatment tower
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;          // shell shop
const PX0=7.6, PX1=17, PZ0=VC-4.2, PZ1=VC+4.2;              // proof pad
const GX=10.6, GY=7.4, GZ=VC, EL=.5, GS=1.7, PH=2.8, YAW=Math.PI/5;     // gun trunnion, elevation, gun scale, pedestal height
const AMP=.35;                                                  // proof gun traverse in the anim
const RIBX=[-18,-14,-10,-6,-2,2,5.6];                         // vault rib positions

registerBuilding({ id:'works', name:'Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the proof gun traverses slowly on its turntable, cheeks, cradle, ram and barrel together, swinging
// its muzzle to one side and back as if being laid for a proof shot.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('traverse').rotation.y=YAW+AMP*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const {skin,CONC,CLAD,STEEL,WARM,GLASS,THREE,add,extrude,group,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,stack,pipe,YEL,BLU,RED,c8,drum,rounds,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)}), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];

  // ---------- boring hall: walls to the eaves, curved sheet roof, steel buttresses ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); vault(VX0,VX1,VZ0,VZ1,VE,VR,'x',m.clad,{n:14,ov:.5});
    const FZ=face('z',VZ1), NZ=flip(face('z',VZ0)), EX=face('x',VX1), WX=flip(face('x',VX0));
    skin(FZ,VX0+.1,VX1-.1,.05,2.2,panels); skin(FZ,VX0+.1,VX1-.1,2.25,VE-.05,{holes:[[VX0+.6,VX1-.6,9.4,12.4]]}); glaze(FZ,VX0+.7,VX1-.7,9.5,12.3,26,2,{warm:.16});
    skin(NZ,VX0+.1,VX1-.1,.05,VE-.05,{}); skin(WX,VZ0+.1,VZ1-.1,.05,VE-.05,{}); trim(FZ,VX0,VX1,8.7,.55);
    const arch=z=>VE+VR*Math.sqrt(Math.max(0,1-((z-VC)/VHW)**2))-.35, fan=[]; { const n=9,rr=VHW-1.1; for(let i=0;i<n;i++){ const s0=VC-rr+i*(2*rr/n),s1=s0+2*rr/n,lim=Math.sqrt(Math.max(0,1-(((s0+s1)/2-VC)/rr)**2))*VR*.92; fan.push([s0,s1,VE+.4,VE+.6+Math.floor(lim/1.45)*1.45]); } }
    skin(WX,VZ0+.3,VZ1-.3,VE,VE+VR,{top:arch}); skin(EX,VZ0+.3,VZ1-.3,VE+.3,VE+VR,{top:arch,holes:fan});
    // +X end: concrete plinth, barrel door, fan window in the arch
    skin(EX,VZ0+.1,VZ1-.1,.05,2.2,{...panels,holes:[[DZ0-.8,DZ1+.8,0,DH+.8]]}); skin(EX,VZ0+.1,VZ1-.1,2.25,VE+.3,{holes:[[DZ0-.8,DZ1+.8,0,DH+.8]]});
    shutter(EX,DZ0,DZ1,.1,DH,[170,176,172]); hazard(EX,DZ0-.6,DZ0,0,DH+.1,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,DH+.1,0,.6,1); EX.bx(DZ0-.9,DZ1+.9,DH,DH+.7,0,.95,m.steel); trim(EX,VZ0,VZ1,VE-.4,.55);
    { const P=[],B=[],n=9,rr=VHW-1.1; EX.bx(VC-rr,VC+rr,VE+.2,VE+.5,.1,.5,m.steel); for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const s0=VC-rr+i*(2*rr/n),s1=s0+2*rr/n,y0=VE+.55+j*1.45,y1=y0+1.4,sm=(s0+s1)/2,lim=Math.sqrt(Math.max(0,1-((sm-VC)/rr)**2))*VR*.92; if(y1-VE>lim) continue; EX.bb(P,s0+.1,s1-.1,y0+.08,y1-.08,.15,.24,shade(pick(H.R()<.12?WARM:GLASS),.35)); }
      EX.bx(VC-rr+.2,VC+rr-.2,VE+.5,VE+VR*.8,.02,.12,m.black); mesh(P,m.pane); for(let k=0;k<14;k++){ const a=k/13*PI,b=(k+1)/13*PI; if(k<13) EX.bar(B,[VC-Math.cos(a)*rr,VE+.4+Math.sin(a)*VR*.93],[VC-Math.cos(b)*rr,VE+.4+Math.sin(b)*VR*.93],.35,.4,W); } mesh(B); }
    // buttresses down the shaded long side and rib caps over the vault
    const L=[]; RIBX.forEach(x=>{ FZ.bb(L,x-.3,x+.3,0,VE+.2,0,.7,STEEL[1]); FZ.bb(L,x-.42,x+.42,0,.5,0,.9,[150,148,142]); }); RIBX.forEach(x=>{ for(let k=0;k<14;k++){ const a=k/14*PI,b=(k+1)/14*PI; L.push([bg([x,VE+.15+Math.sin(a)*VR+.3,VC-Math.cos(a)*VHW],[x,VE+.15+Math.sin(b)*VR+.3,VC-Math.cos(b)*VHW],.18,.18,4),STEEL[0]]); } }); mesh(L,m.beam);
    // ridge vent and skylight strips on the crown
    const S=[]; for(let i=0;i<9;i++) bb(S,VX0+1.2+i*2.9,VX0+3.4+i*2.9,VE+VR+.25,VE+VR+1.05,VC-.7,VC+.7,i%2?[176,184,188]:[160,168,172]); bb(S,VX0+1,VX1-1.6,VE+VR+1.05,VE+VR+1.25,VC-.9,VC+.9,STEEL[1]); mesh(S);
    const K=[]; for(let i=0;i<10;i++){ const x=VX0+1.6+i*2.5,a=.48*PI; [-1,1].forEach(s=>K.push([at(GEO(2.0,.14,1.1),x,VE+Math.sin(a)*VR+.42,VC+s*Math.cos(a)*VHW,s*-.12,0,0),shade(pick([[86,122,134],[70,104,118],[96,134,144]]),.3)])); } }

  // ---------- heat-treatment tower: concrete shaft, glazed slot with a barrel hanging inside, crane house on top ----------
  { const slot=[TZ0+1.9,TZ1-2.5,4.5,TH-2.6], RX=TX1-1.8, zc=(slot[0]+slot[1])/2; const FX=face('x',TX1), FZ=face('z',TZ1), B=flip(face('x',TX0)), N=flip(face('z',TZ0));
    block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,slot[0],0,TH,m.slab); block(RX,TX1,slot[1],TZ1,0,TH,m.slab); block(RX,TX1,slot[0],slot[1],0,slot[2],m.slab); block(RX,TX1,slot[0],slot[1],slot[3],TH,m.slab);
    bx(RX,RX+.2,slot[2],slot[3],slot[0],slot[1],m.inC); bx(RX,TX1,slot[2],slot[2]+.15,slot[0],slot[1],m.inC);
    skin(FX,TZ0+.1,TZ1-.1,.05,TH-.1,{...panels,holes:[[slot[0]-.1,slot[1]+.1,slot[2]-.1,slot[3]+.1]]}); skin(FZ,TX0+.1,TX1-.1,VE+VR-1,TH-.1,panels); skin(B,TZ0+.1,TZ1-.1,.05,TH-.1,panels); skin(N,TX0+.1,TX1-.1,.05,TH-.1,panels);
    // thin glazing over the slot: a pane grid with wide gaps so the barrel reads through it
    { const G=[]; [slot[0],slot[1]].forEach(s=>FX.bb(G,s-.2,s+.2,slot[2],slot[3],0,.45,W)); for(let yy=slot[2];yy<=slot[3]+.01;yy+=(slot[3]-slot[2])/7) FX.bb(G,slot[0],slot[1],yy-.1,yy+.1,0,.4,W); FX.bb(G,zc-.06,zc+.06,slot[2],slot[3],0,.3,W); mesh(G); }
    // the hanging barrel, glowing at its lower end where it leaves the furnace, on a two-fall hook
    add(cy(.5,.5,slot[3]-slot[2]-6,14),m.dark,TX1-.9,(slot[2]+slot[3])/2+1.4,zc); add(cy(.56,.6,2.4,14),m.flame,TX1-.9,slot[2]+2.9,zc); add(cy(.62,.62,.5,14),m.steel,TX1-.9,slot[3]-2.6,zc);
    [-.25,.25].forEach(o=>bar([TX1-.9,slot[3]-2.4,zc+o],[TX1-.9,slot[3]+.2,zc+o],.05,m.dark)); { const Q=[]; bb(Q,RX+.3,RX+.5,slot[2]+.3,slot[2]+1.4,slot[0]+.2,slot[1]-.2,[255,150,60]); for(let yy=slot[2]+5;yy<slot[3];yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,slot[0]+.3,slot[1]-.3,[255,236,190]); mesh(Q,m.sign); }
    // floor ledges and corner fins in pale metal
    { const L=[]; for(let yy=6.4;yy<TH;yy+=6.4){ FX.bb(L,TZ0-.1,slot[0]-.2,yy-.15,yy+.15,0,.5,W); FX.bb(L,slot[1]+.2,TZ1+.1,yy-.15,yy+.15,0,.5,W); if(yy>VE+VR) FZ.bb(L,TX0-.1,TX1+.1,yy-.15,yy+.15,0,.5,W); } [[TX1,TZ1],[TX1,TZ0]].forEach(([x,z])=>bb(L,x-.25,x+.28,0,TH,z-.28,z+.25,W)); bb(L,TX0-.25,TX0+.28,VE+VR-1,TH,TZ1-.28,TZ1+.25,W); mesh(L); }
    // furnace annex at the foot of the tower: low louvred block with a short flue
    { const x0=TX1,x1=VX1-.4,z0=TZ0+.6,z1=VZ0,h=6.4; block(x0,x1,z0,z1,0,h,m.slab); const ff=flat(x0,x1,z0,z1,h,{p:.6}); const AX=face('x',x1); skin(AX,z0+.1,z1-.1,.05,h-.1,{...panels,holes:[[z0+1,z0+4.6,1.4,5.2]]}); skin(flip(face('z',z0)),x0+.1,x1-.1,.05,h-.1,panels);
      const L=[]; for(let i=0;i<7;i++) AX.bb(L,z0+1,z0+4.6,1.5+i*.53,1.8+i*.53,.1,.5,[150,156,158]); AX.bx(z0+.9,z0+4.7,1.3,5.3,0,.15,m.black); mesh(L); trim(AX,z0,z1,h-.5,.45); stack(x0+1.6,z0+1.6,h+6,.6,{y0:ff,band:0,q:[176,178,174]}); unit(x1-1.8,ff,z1-1.8,2.0,1.0,2.0,1); }
    // crane house overhanging the shaft, team band, warning light, flue
    const y=TH; block(TX0-.6,TX1+.6,TZ0-.6,TZ1+.6,y,y+4.2,m.slab); const CX=face('x',TX1+.6), CZ=face('z',TZ1+.6);
    skin(CX,TZ0-.5,TZ1+.5,y+.05,y+4.1,{holes:[[TZ0+.4,TZ1-.4,y+1.6,y+3.2]]}); skin(CZ,TX0-.5,TX1+.5,y+.05,y+4.1,{holes:[[TX0+.4,TX1-.4,y+1.6,y+3.2]]}); glaze(CX,TZ0+.5,TZ1-.5,y+1.7,y+3.1,6,1,{warm:.2}); glaze(CZ,TX0+.5,TX1-.5,y+1.7,y+3.1,6,1,{warm:.2});
    skin(flip(face('x',TX0-.6)),TZ0-.5,TZ1+.5,y+.05,y+4.1,{}); skin(flip(face('z',TZ0-.6)),TX0-.5,TX1+.5,y+.05,y+4.1,{});
    const yt=flat(TX0-.6,TX1+.6,TZ0-.6,TZ1+.6,y+4.2,{p:.7}); trim(CX,TZ0-.6,TZ1+.6,y+.9,.4); trim(CZ,TX0-.6,TX1+.6,y+.9,.4); trim(FX,TZ0,TZ1,VE+VR+1.2,.4);
    unit((TX0+TX1)/2-1.2,yt,(TZ0+TZ1)/2,2.4,1.1,3.0,1); { const L=[],zc=(TZ0+TZ1)/2-.6; bb(L,TX1-1,TX1+3.2,y+2.9,y+3.7,zc-.35,zc+.35,[222,160,38]); bb(L,TX1+2.2,TX1+3.0,y+2.2,y+2.9,zc-.5,zc+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.2,zc+o],[TX1+2.6,y-3.2,zc+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,zc-.3,zc+.3,[222,160,38]); L.push([bg([TX1-1,y+3.7,zc],[TX1+3.2,y+3.7,zc],.08,.08,4),[30,28,26]]); mesh(L); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,TX1+.4,yt+.9,TZ1+.4);
    stack(TX0-1.4,TZ0+2.2,TH+7,1.0,{q:[170,172,168]}); const L=[]; [8,16,24,TH-1].forEach(yy=>bb(L,TX0-1.2,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,STEEL[0])); mesh(L);
    // cable tray and ladder up the sunny face
    const Q=[]; for(let yy=.5;yy<TH;yy+=.55) FX.bb(Q,TZ1-1.6,TZ1-.8,yy,yy+.09,.3,.42,DK); [TZ1-1.65,TZ1-.8].forEach(s=>FX.bb(Q,s,s+.1,.3,TH+.2,.28,.44,DK)); [6,12,18,24,30].forEach(yy=>FX.bb(Q,TZ1-1.9,TZ1-.5,yy,yy+.12,.2,1.0,YEL)); mesh(Q); }

  // ---------- shell shop: low concrete block on the shaded side, ribbon window, roof plant ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const yy=flat(SX0,SX1,SZ0,SZ1,SE,{p:.8}); const FZ=face('z',SZ1), FX=face('x',SX1);
    const Wz=[[SX0+.8,SX1-.8,4.4,6.8],[-9.4,-7,0,3.1]]; skin(FZ,SX0+.1,SX1-.1,.05,SE-.1,{...panels,holes:Wz}); glaze(FZ,SX0+.9,SX1-.9,4.5,6.7,18,2,{warm:.25});
    skin(FX,SZ0+.1,SZ1-.1,.05,SE-.1,{...panels,holes:[[SZ0+1.2,SZ1-1.2,0,5.6]]}); shutter(FX,SZ0+1.4,SZ1-1.4,.1,5.4,[176,120,60]); hazard(FX,SZ0+.8,SZ0+1.4,0,5.5,0,.55,1); hazard(FX,SZ1-1.4,SZ1-.8,0,5.5,0,.55,1); FX.bx(SZ0+.6,SZ1-.6,5.4,6.0,0,.9,m.steel);
    trim(FZ,SX0,SX1,SE+.4,.55); trim(FX,SZ0,SZ1,SE+.4,.55); posts(FZ,[SX0+.3,SX1-.3],0,SE,.26,.42);
    const L=[],Q=[]; FZ.bb(L,-9.3,-7.1,.1,3.0,0,.34,W); FZ.bb(L,-9.1,-7.3,.15,2.8,.2,.44,[44,98,150]); FZ.bb(L,-9.7,-6.7,3.2,3.4,0,1.5,DK); FZ.bb(L,-9.5,-6.9,0,.2,0,1.2,[190,190,184]);
    [-15,-3].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.4,3.7,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.28,3.4,.12,.84,LT); }); FZ.bb(L,SX0+.6,SX1-.6,4.1,4.35,0,.55,W);
    // sign: pale shell silhouette on a dark board
    FZ.bx(-3.6,-.9,4.4,7.4,.05,.3,m.black); FZ.bb(Q,-2.6,-1.9,4.8,6.4,.32,.46,[150,144,128]); FZ.bb(Q,-2.5,-2.0,6.4,6.8,.32,.46,[150,144,128]); FZ.bb(Q,-2.4,-2.1,6.8,7.0,.32,.46,[150,144,128]); FZ.bb(Q,-2.7,-1.8,4.8,5.0,.32,.5,[120,110,90]);
    mesh(L); mesh(Q,m.sign); unit(-15,yy,12,3.0,1.3,3.4,2); unit(-6,yy,12.4,2.4,1.1,2.6,1); }

  // ---------- proof pad: concrete plinth, yellow mount, cradle with recoil cylinders, the barrel cocked up into the sun ----------
  { block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); const L=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,PX0+i*(PX1-PX0)/4+.04,PX0+(i+1)*(PX1-PX0)/4-.04,.4,.52,PZ0+j*(PZ1-PZ0)/3+.04,PZ0+(j+1)*(PZ1-PZ0)/3-.04,shade([166,164,158],.15)); mesh(L);
    const n0=mount(H,0);
    // elevating ram from the turntable up under the cradle
    const ca=Math.cos(EL),sa=Math.sin(EL),P=(u,v)=>[GX+u*ca-v*sa,GY+u*sa+v*ca,GZ]; bar([GX+2.2,PH+.9,GZ],P(3.6,-1.4),.36,m.dark); bar(P(1.6,-1.3),P(3.6,-1.4),.24,m.steel);
    // the gun: breech ring, jacket with hoops, long tube, muzzle brake; cradle and recoil cylinders around it
    const g=group(GX,GY,GZ); g.rotation.z=EL; g.scale.setScalar(GS); spin(H,n0); const Bm=[],Y1=[222,160,38]; const seg=(x0,x1,r0,r1,q)=>Bm.push([at(cy(r1,r0,x1-x0,18),(x0+x1)/2,0,0,0,0,-PI/2),q]);
    seg(-3.6,-2.6,.95,.95,[96,102,106]); seg(-2.6,3.2,.82,.78,[104,116,76]); for(let k=0;k<5;k++) seg(-2.3+k*1.2,-2.0+k*1.2,.86,.86,[150,156,160]); seg(3.2,6.4,.62,.57,[108,120,78]); seg(6.4,9.6,.57,.52,[112,124,82]);
    seg(9.6,10.9,.74,.74,[112,118,120]); [9.9,10.5].forEach(x=>{ Bm.push([at(GEO(.32,.36,1.62),x,0,0),[24,22,20]]); }); seg(10.9,11.15,.46,.46,[40,40,40]);
    Bm.push([at(GEO(1.5,.5,.5),-3.9,-.5,0),[96,102,106]]); for(let i=0;i<6;i++) Bm.push([at(GEO(.22,.08,.9),8.0+i*.22,.58,0),i%2?[24,22,20]:Y1]);
    Bm.push([at(GEO(4.6,1.9,2.0),.2,0,0),[74,80,84]],[at(GEO(4.8,.3,2.2),.2,-.95,0),[60,66,70]]); [-.5,.5].forEach(o=>{ Bm.push([at(cy(.26,.26,5.2,12),.6,1.25,o,0,0,-PI/2),[196,200,198]],[at(cy(.32,.32,1.2,12),-1.6,1.25,o,0,0,-PI/2),Y1]); });
    add(H.merge(Bm),m.any,0,0,0,g); add(cy(.86,.86,.5,18).rotateZ(-PI/2),m.team,-1.2,0,0,g);
    // safety rail round the pad, instrument hut and its cable
    const R=[]; [[PX0+.2,PZ0+.2],[PX1-.2,PZ0+.2],[PX1-.2,PZ1-.2],[PX0+.2,PZ1-.2]].forEach(([x,z])=>c8(R,x,.4,z,.25,1.2,YEL)); [PZ0+.2,PZ1-.2].forEach(z=>[.8,1.4].forEach(h=>R.push([bg([PX0+.2,.4+h,z],[PX1-.2,.4+h,z],.06,.06,4),YEL])));
    bb(R,PX1-2.6,PX1-.5,.4,3.2,PZ0+.5,PZ0+2.2,[196,202,204]); bb(R,PX1-2.7,PX1-.4,3.2,3.45,PZ0+.4,PZ0+2.3,DK); bb(R,PX1-.5,PX1-.4,1.4,2.6,PZ0+.8,PZ0+1.9,[96,160,178]); R.push([bg([PX1-2.6,1,PZ0+1.4],[GX+1,2.4,GZ-2.8],.08,.08,4),[30,30,30]]); mesh(R);
    const T=[]; [VC-.75,VC+.75].forEach(z=>bb(T,VX1,PX0,0,.22,z-.09,z+.09,[90,94,96])); for(let x=VX1+.2;x<PX0;x+=.7) bb(T,x,x+.25,0,.1,VC-1.2,VC+1.2,[110,100,86]); mesh(T); }

  // ---------- finish: downpipes, gutters, lamps, shell racks ----------
  { const L=[],Q=[],FZ=face('z',VZ1); [VX0+.4,-8,4].forEach(x=>pipe(L,[[x,VE,VZ1+.45],[x,SE+.2,VZ1+.45]],.13,W)); FZ.bb(L,VX0,VX1,VE-.15,VE+.15,0,.6,W);
    const EX=face('x',VX1); [DZ0-1.6,DZ1+1.6].forEach(s=>{ EX.bb(L,s-.4,s+.4,DH+1.2,DH+1.5,0,.9,DK); EX.bb(Q,s-.32,s+.32,DH+1.08,DH+1.2,.12,.84,LT); });
    [[VX1+.2,VZ1+.2],[VX1+.2,VZ0-.2]].forEach(([x,z])=>bb(L,x-.2,x+.2,0,VE+.4,z-.2,z+.2,W)); mesh(L); mesh(Q,m.sign);
    // floodlight masts on the pad corners
    const F=[],G=[]; [[PX1-.6,PZ0-.6]].forEach(([x,z])=>{ F.push([bg([x,0,z],[x,10,z],.17,.11,8),[196,204,208]]); bb(F,x-.35,x+.35,0,.35,z-.35,z+.35,[180,180,174]); bb(F,x-.25,x+.35,9.9,10.4,z-.85,z+.85,[60,68,74]); bb(G,x-.45,x-.35,9.98,10.32,z-.75,z+.75,[255,240,200]); }); mesh(F); mesh(G,m.sign);
    // shells on pallets and a rack of big proof rounds beside the pad
    const P=[]; rounds(P,PX0+1.4,PZ1+1.6); rounds(P,PX0+3.8,PZ1+1.6); rounds(P,PX0+6.2,PZ1+1.7,1.2);
    { const x0=PX1-3.6,z=PZ1+2.0; [x0,x0+3.4].forEach(x=>[-.8,.8].forEach(o=>bb(P,x-.1,x+.1,0,2.4,z+o-.1,z+o+.1,[44,98,150]))); [.9,1.7].forEach(h=>[-.8,.8].forEach(o=>bb(P,x0-.1,x0+3.5,h,h+.12,z+o-.08,z+o+.08,[44,98,150])));
      [.9,1.7].forEach(h=>[-.45,0,.45].forEach(o=>{ P.push([at(cy(.2,.2,2.8,10),x0+1.7,h+.32,z+o,0,0,-PI/2),shade([200,160,64],.15)],[at(new THREE.ConeGeometry(.2,.7,10),x0+3.4,h+.32,z+o,0,0,-PI/2),[70,76,60]]); })); }
    drum(P,VX1+1.2,VZ0-1.2,BLU); drum(P,VX1+2.4,VZ0-1.0,RED); drum(P,SX1+1.2,SZ1-.8,BLU); mesh(P); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]); }

  function bar(a,b,r,mt=m.steel){ if(b) add(bg(a,b,r,r,8),mt); }
},

// 1: slabs, tower foundation and first lift of its walls, first steel of the hall, barrel blanks on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,cy,at,PI,shade,pick,YEL,PRIMER}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab);
  block(TX0,TX1,TZ0,TZ1,0,4.2,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,4.1,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,4.1,panels);
  const L=[]; RIBX.forEach(x=>[VZ0+.3,VZ1-.3].forEach(z=>{ bb(L,x-.25,x+.25,.5,2.6,z-.25,z+.25,shade(pick(PRIMER),.2)); bb(L,x-.5,x+.5,.5,.75,z-.5,z+.5,[150,148,142]); }));
  for(let i=0;i<3;i++) L.push([at(cy(.62,.62,9,14),11.8,.7+i*.02,PZ0+1+i*1.4,0,0,-PI/2),[132,138,142]]); [[PX0+1.8,PZ0+1],[PX0+7.8,PZ0+1]].forEach(([x,z])=>[0,1,2].forEach(i=>bb(L,x-.2,x+.2,0,.6,z+i*1.4-.5,z+i*1.4+.5,[110,96,78])));
  for(let k=0;k<5;k++) bb(L,-14,-6,.5+k*.3,.76+k*.3,VZ1-3,VZ1-1,shade(pick(CONC),.2)); mesh(L); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 2: arch ribs of the hall up, tower shaft half height in scaffold, shop frame, pad pedestal poured
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER,PI}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(GX-3.2,GX+2.6,GZ-2.8,GZ+2.8,.4,PH,m.slab);
  ribs(H,RIBX,PRIMER,1); skin(face('z',VZ1),VX0+.1,VX1-.1,.05,2.2,panels);
  block(TX0,TX1,TZ0,TZ1,0,17,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,17,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,17,panels); scaffold(face('x',TX1),TZ0,TZ1,18.5);
  steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:5,nz:2,floors:1}); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 3: vault sheeted over most of the hall, the sun end still open ribs; tower at full height, no crane house; mount without its gun
build3(H){
  const {m,block,face,skin,CONC,CLAD,siteboard,scaffold,vault,glaze,trim,flat,shutter,hazard,extrude,add,cy,mesh,bb,PI,PRIMER}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(VX0,-2,VZ0,VZ1,.5,VE,m.slab); vault(VX0,-2,VZ0,VZ1,VE,VR,'x',m.clad,{n:14,ov:.5,ends:0}); ribs(H,[-2,2,6],PRIMER,1);
  const FZ=face('z',VZ1); skin(FZ,VX0+.1,-2.1,.05,2.2,panels); skin(FZ,VX0+.1,-2.1,2.25,VE-.05,{holes:[[VX0+.6,-2.6,9.4,12.4]]}); glaze(FZ,VX0+.7,-2.7,9.5,12.3,18,2,{warm:.1}); skin(FZ,-2,VX1,.05,2.2,panels); scaffold(FZ,-2,VX1,VE-1);
  block(TX0,TX1,TZ0,TZ1,0,TH,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,TH-.1,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,TH-.1,panels); flat(TX0,TX1,TZ0,TZ1,TH,{p:.5});
  block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); flat(SX0,SX1,SZ0,SZ1,SE,{p:.8}); skin(face('z',SZ1),SX0+.1,SX1-.1,.05,SE-.1,panels); skin(face('x',SX1),SZ0+.1,SZ1-.1,.05,SE-.1,panels); trim(face('z',SZ1),SX0,SX1,SE+.4,.55);
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); mount(H,0); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 1: vault blown off down to three bent ribs, walls ragged, tower snapped, the barrel thrown off the mount across the pad
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,bg,cy,at,add,group,PI,BURNT,shade,pick,extrude}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(VX0,PX1,TZ0,SZ1); ribs(H,[-14,-6,2],[[70,62,56],[58,52,48]],.72);
  broken(face('z',VZ1),VX0,VX1,s=>9-Math.abs(s+6)*.3); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>11); broken(flip(face('x',VX0+.4)),VZ0,VZ1,s=>12); broken(face('x',VX1),VZ0,VZ1,s=>s>DZ0-.6&&s<DZ1+.6?0:8);
  trim(face('z',VZ1),VX0+.2,-12,7,.3); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,3.8,170,{ember:.1});
  // tower broken off with a ragged crown
  block(TX0,TX1,TZ0,TZ1,0,15,m.rub); broken(face('x',TX1),TZ0,TZ1,s=>18+Math.sin(s*1.3)*2.4); broken(face('z',TZ1),TX0,TX1,s=>17-Math.abs(s+2)*.8); broken(flip(face('x',TX0)),TZ0,TZ1,s=>21); broken(flip(face('z',TZ0)),TX0,TX1,s=>20);
  broken(face('z',SZ1),SX0,SX1,s=>5.5-Math.abs(s+10)*.2); broken(face('x',SX1),SZ0,SZ1,s=>4.4); rubble(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,2.4,90,{ember:.1});
  // mount knocked over, barrel lying on the pad tilted against it
  block(PX0,PX1,PZ0,PZ1,0,.3,m.rub); mount(H,1);
  const L=[]; L.push([bg([GX-4,PH+.9,GZ+.4],[GX+10.6,1.2,GZ+4],1.2,.8,14),[78,80,80]],[bg([GX+10.6,1.2,GZ+4],[GX+12.2,1.1,GZ+4.3],1.05,1.05,10),[50,50,50]],[bg([GX-5.4,PH+1.2,GZ+.1],[GX-4,PH+.9,GZ+.4],1.35,1.35,10),[60,62,62]]); mesh(L);
},

// 2: low heap; the tower stump and the barrel lying in the rubble are what is left
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bg}=H, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(VX0,PX1,TZ0,SZ1); rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.2,200); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,1.6,90); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>2.2); broken(flip(face('x',VX0+.4)),VZ0,VZ1,s=>2.4);
  block(TX0,TX1,TZ0,TZ1,0,4.5,m.rub); broken(face('x',TX1),TZ0,TZ1,s=>6+Math.sin(s)*1.2); broken(face('z',TZ1),TX0,TX1,s=>5.6); rubble(TX0-1,TX1+1,TZ0-1,TZ1+1,2.4,50);
  block(PX0,PX1,PZ0,PZ1,0,.3,m.rub); const L=[]; L.push([bg([GX-4.4,1.2,GZ-1],[GX+10.4,.9,GZ+3.4],1.2,.8,14),[70,72,72]]); mesh(L);
}});

// move every mesh added to the root since n0 into a group turned by YAW about the trunnion's foot
function spin(H,n0){ const r=H.root, k=r.children.slice(n0), g=new H.THREE.Group(); g.name='traverse'; g.position.set(GX,0,GZ); g.rotation.y=YAW; k.forEach(o=>{ r.remove(o); o.position.x-=GX; o.position.z-=GZ; g.add(o); }); r.add(g); }

// gun mount: pedestal, turntable, yellow cheeks with trunnion pins. burnt: dark, cheek tipped over
function mount(H,burnt){ const {m,block,skin,face,add,cy,extrude,mesh,at,GEO,CONC,PI}=H, Y=burnt?m.rub:m.yel, panels={tw:2.3,th:.95,cols:CONC,mt:m.any};
  block(GX-3.4,GX+3.4,GZ-3.4,GZ+3.4,.4,PH,burnt?m.rub:m.slab); if(!burnt){ skin(face('x',GX+3.4),GZ-3.3,GZ+3.3,.45,PH-.05,panels); skin(face('z',GZ+3.4),GX-3.3,GX+3.3,.45,PH-.05,panels); }
  const n1=H.root.children.length; add(cy(3.0,3.1,.5,24),burnt?m.rub:m.steel,GX-.2,PH+.25,GZ); add(cy(2.7,2.7,.2,24),m.dark,GX-.2,PH+.6,GZ);
  [-1,1].forEach(s=>{ if(burnt&&s>0) return; const g=extrude([[-3.0,0],[2.4,0],[1.3,GY-PH-.4],[-.9,GY-PH-.1]],.55,Y,GZ+s*1.75,undefined,.04); g.position.x=GX; g.position.y=PH+.7; if(!burnt) add(cy(.7,.7,.7,14).rotateX(PI/2),m.dark,GX,GY,GZ+s*2.0); });
  if(!burnt){ const C=[]; [-1,1].forEach(s=>{ for(let k=0;k<6;k++) C.push([at(GEO(.12,.6,.08),GX-2.0+k*.75,PH+1.6,GZ+s*2.05),[30,28,26]]); }); mesh(C); } return n1; }

// arch ribs of the hall: columns to the eaves and a curved rib over; upto cuts the curve short (for wreckage)
function ribs(H,X,cols,upto){ const {mesh,bb,bg,shade,pick,PI}=H, L=[]; X.forEach((x,i)=>{ [VZ0+.25,VZ1-.25].forEach(z=>bb(L,x-.25,x+.25,0,VE,z-.25,z+.25,shade(pick(cols),.2))); const n=14, m=upto<1?Math.round(n*upto*(i%2?.55:1)):n;
  for(let k=0;k<m;k++){ const a=k/n*PI,b=(k+1)/n*PI; L.push([bg([x,VE+Math.sin(a)*VR,VC-Math.cos(a)*(VHW-.4)],[x,VE+Math.sin(b)*VR,VC-Math.cos(b)*(VHW-.4)],.24,.24,4),shade(pick(cols),.2)]); } bb(L,x-.18,x+.18,VE-.5,VE-.1,VZ0,VZ1,shade(pick(cols),.2)); }); if(upto>=1) for(const z of [VZ0+.25,VZ1-.25]) bb(L,X[0],X[X.length-1],VE-.5,VE-.1,z-.18,z+.18,shade(pick(cols),.2)); mesh(L); }
}
