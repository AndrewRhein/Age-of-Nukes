// Chinese artillery factory (cn-works), 4 × 4 tiles: the same plan as `works`. Kept: long barrel-vaulted boring hall with its fan window, tall
// heat-treatment tower with a gun barrel hanging in the glazed slot and the crane arm, low shell shop, and the sunlit pad where a towed howitzer
// is put together under the yellow gantry. Chinese: the vault ends in rounded "wok-ear" gable walls with a tiled coping, grey brick halls, a pair of
// great studded red doors under the plaque 军工厂, a green tile roof on the crane house with a second eave below it, tiled eaves round
// the shell shop, red window frames, grey-green vault sheets.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI4=()=>Math.PI/4;
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32;                // heat-treatment tower
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;          // shell shop
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                   // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;   // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis (raised), hoist travel, gantry half span, gantry beam
const RIBX=[-18,-14,-10,-6,-2,2,5.6];                         // vault rib positions

const HY=TH+3.8, FLU=TX0-2.7;                                 // crane house eave, tower flue
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  crane:{x0:TX0-.6,x1:TX1+.6,z0:TZ0-.6,z1:TZ1+.6,y:HY,h:2.9,over:1.15,lift:1.15,tg:.4,ins:2.3,kind:'hipgable',ax:'z',...g},
  tier:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TH-1.9,h:1.8,run:.1,over:1.5,lift:.9,kind:'skirt',deck:0,...g},
  shop:{x0:SX0,x1:SX1,z0:SZ0,z1:SZ1,y:SE+.1,h:1.3,run:1.2,over:.8,lift:.75,kind:'skirt',...g}}; };
// grey-green cast on the sheets drawn by fn, as on the other Chinese industrial roofs
const tint=(H,fn,k=[.68,.84,.72])=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>{ const c=o.geometry&&o.geometry.attributes.color; if(c) for(let i=0;i<c.count;i++) c.setXYZ(i,c.getX(i)*k[0],c.getY(i)*k[1],c.getZ(i)*k[2]); }); };
const white=(H,C)=>({tw:1.8,th:1.3,cols:C.WHITEPANEL,mt:H.m.any});

registerBuilding({ id:'cn-works', name:'Chinese Artillery Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the gantry hoist lowers the barrel toward the cradle and lifts it again, the chain paying out with it
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0];
  const {skin,CONC,CLAD,STEEL,WARM,GLASS,THREE,add,extrude,group,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,stack,pipe,YEL,BLU,RED,c8,drum,rounds,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)}), panels=white(H,C);
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160];

  // ---------- boring hall: walls to the eaves, curved sheet roof, steel buttresses ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.slab); tint(H,()=>vault(VX0,VX1,VZ0,VZ1,VE,VR,'x',m.clad,{n:14,ov:.3})); wokgable(H,C,VX1+.05); wokgable(H,C,VX0-.05);
    const FZ=face('z',VZ1), NZ=flip(face('z',VZ0)), EX=face('x',VX1), WX=flip(face('x',VX0));
    C.wall(FZ,VX0+.1,VX1-.1,.05,1.6,'base'); C.wall(FZ,VX0+.1,VX1-.1,1.6,VE-.05,'greybrick',{len:1.2,h:.5,holes:[[VX0+.6,VX1-.6,9.4,12.4]]}); glaze(FZ,VX0+.7,VX1-.7,9.5,12.3,26,2,{warm:.16,fr:0}); { const L=[]; for(let i=0;i<=13;i++){ const x=VX0+.7+i*(VX1-VX0-1.4)/13; FZ.bb(L,x-.13,x+.13,9.5,12.3,.05,.42,shade(RD,.12)); } [9.5,12.3].forEach(y=>FZ.bb(L,VX0+.6,VX1-.6,y-.11,y+.11,0,.44,shade(RD,.12))); mesh(L); }
    C.wall(NZ,VX0+.1,VX1-.1,.05,VE-.05,'greybrick',{len:1.2,h:.5}); C.wall(WX,VZ0+.1,VZ1-.1,.05,VE-.05,'greybrick',{len:1.2,h:.5}); trim(FZ,VX0,VX1,8.7,.55);
    const arch=z=>VE+VR*Math.sqrt(Math.max(0,1-((z-VC)/VHW)**2))-.35, fan=[]; { const n=9,rr=VHW-1.1; for(let i=0;i<n;i++){ const s0=VC-rr+i*(2*rr/n),s1=s0+2*rr/n,lim=Math.sqrt(Math.max(0,1-(((s0+s1)/2-VC)/rr)**2))*VR*.92; fan.push([s0,s1,VE+.4,VE+.6+Math.floor(lim/1.45)*1.45]); } }
    C.wall(WX,VZ0+.1,VZ1-.1,VE,VE+VR,'greybrick',{top:arch}); C.wall(EX,VZ0+.1,VZ1-.1,VE+.3,VE+VR,'greybrick',{top:arch,holes:fan});
    // +X end: concrete plinth, barrel door, fan window in the arch
    C.wall(EX,VZ0+.1,VZ1-.1,.05,1.6,'base',{holes:[[DZ0-.8,DZ1+.8,0,DH+.8]]}); C.wall(EX,VZ0+.1,VZ1-.1,1.6,VE+.3,'greybrick',{len:1.2,h:.5,holes:[[DZ0-.8,DZ1+.8,0,DH+.8]]});
    C.reddoors(EX,VC,DZ1-DZ0-.1,DH-.3); C.hsign(EX,VC,11.05,'军工厂',{size:1.75}); hazard(EX,DZ0-.6,DZ0,0,DH+.1,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,DH+.1,0,.6,1); EX.bx(DZ0-.9,DZ1+.9,DH,DH+.7,0,.95,m.steel); trim(EX,VZ0,VZ1,VE-.4,.55);
    { const P=[],B=[],n=9,rr=VHW-1.1; EX.bx(VC-rr,VC+rr,VE+.2,VE+.5,.1,.5,m.steel); for(let i=0;i<n;i++) for(let j=0;j<4;j++){ const s0=VC-rr+i*(2*rr/n),s1=s0+2*rr/n,y0=VE+.55+j*1.45,y1=y0+1.4,sm=(s0+s1)/2,lim=Math.sqrt(Math.max(0,1-((sm-VC)/rr)**2))*VR*.92; if(y1-VE>lim) continue; EX.bb(P,s0+.1,s1-.1,y0+.08,y1-.08,.15,.24,shade(pick(H.R()<.12?WARM:GLASS),.35)); }
      EX.bx(VC-rr+.2,VC+rr-.2,VE+.5,VE+VR*.8,.02,.12,m.black); mesh(P,m.pane); for(let k=0;k<14;k++){ const a=k/13*PI,b=(k+1)/13*PI; if(k<13) EX.bar(B,[VC-Math.cos(a)*rr,VE+.4+Math.sin(a)*VR*.93],[VC-Math.cos(b)*rr,VE+.4+Math.sin(b)*VR*.93],.35,.4,shade(RD,.1)); } for(let i=2;i<n;i+=2){ const s=VC-rr+i*(2*rr/n); EX.bb(B,s-.11,s+.11,VE+.5,VE+.5+Math.sqrt(Math.max(0,1-((s-VC)/rr)**2))*VR*.88,.1,.42,shade(RD,.12)); } EX.bb(B,VC-rr*.86,VC+rr*.86,VE+3.3,VE+3.52,.1,.42,shade(RD,.12)); mesh(B); }
    // buttresses down the shaded long side and rib caps over the vault
    const L=[]; RIBX.forEach(x=>{ FZ.bb(L,x-.3,x+.3,0,VE+.2,0,.7,STEEL[1]); FZ.bb(L,x-.42,x+.42,0,.5,0,.9,[150,148,142]); }); RIBX.forEach(x=>{ for(let k=0;k<14;k++){ const a=k/14*PI,b=(k+1)/14*PI; L.push([bg([x,VE+.15+Math.sin(a)*VR+.3,VC-Math.cos(a)*VHW],[x,VE+.15+Math.sin(b)*VR+.3,VC-Math.cos(b)*VHW],.18,.18,4),STEEL[0]]); } }); mesh(L,m.beam);
    // ridge vent and skylight strips on the crown
    const S=[]; for(let i=0;i<9;i++) bb(S,VX0+1.2+i*2.9,VX0+3.4+i*2.9,VE+VR+.25,VE+VR+1.05,VC-.7,VC+.7,i%2?[176,184,188]:[160,168,172]); bb(S,VX0+1,VX1-1.6,VE+VR+1.05,VE+VR+1.25,VC-.9,VC+.9,STEEL[1]); mesh(S);
    const K=[]; for(let i=0;i<10;i++){ const x=VX0+1.6+i*2.5,a=.48*PI; [-1,1].forEach(s=>K.push([at(GEO(2.0,.14,1.1),x,VE+Math.sin(a)*VR+.42,VC+s*Math.cos(a)*VHW,s*-.12,0,0),shade(pick([[86,122,134],[70,104,118],[96,134,144]]),.3)])); } }

  // ---------- heat-treatment tower: concrete shaft, glazed slot with a barrel hanging inside, crane house on top ----------
  { const slot=[TZ0+1.9,TZ1-2.5,4.5,TH-2.6], RX=TX1-1.8, zc=(slot[0]+slot[1])/2; const FX=face('x',TX1), FZ=face('z',TZ1), B=flip(face('x',TX0)), N=flip(face('z',TZ0)); C.tileroof({...RF.tier,band:0});
    block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,slot[0],0,TH,m.slab); block(RX,TX1,slot[1],TZ1,0,TH,m.slab); block(RX,TX1,slot[0],slot[1],0,slot[2],m.slab); block(RX,TX1,slot[0],slot[1],slot[3],TH,m.slab);
    bx(RX,RX+.2,slot[2],slot[3],slot[0],slot[1],m.inC); bx(RX,TX1,slot[2],slot[2]+.15,slot[0],slot[1],m.inC);
    skin(FX,TZ0+.1,TZ1-.1,.05,TH-.1,{...panels,holes:[[slot[0]-.1,slot[1]+.1,slot[2]-.1,slot[3]+.1]]}); skin(FZ,TX0+.1,TX1-.1,VE+VR-1,TH-.1,panels); skin(B,TZ0+.1,TZ1-.1,.05,TH-.1,panels); skin(N,TX0+.1,TX1-.1,.05,TH-.1,panels);
    // thin glazing over the slot: a pane grid with wide gaps so the barrel reads through it
    { const G=[]; [slot[0],slot[1]].forEach(s=>FX.bb(G,s-.24,s+.24,slot[2],slot[3],0,.45,shade(RD,.1))); for(let yy=slot[2];yy<=slot[3]+.01;yy+=(slot[3]-slot[2])/7) FX.bb(G,slot[0],slot[1],yy-.1,yy+.1,0,.4,shade(RD,.1)); FX.bb(G,zc-.06,zc+.06,slot[2],slot[3],0,.3,shade(RD,.1)); mesh(G); }
    // the hanging barrel, glowing at its lower end where it leaves the furnace, on a two-fall hook
    add(cy(.5,.5,slot[3]-slot[2]-6,14),m.dark,TX1-.9,(slot[2]+slot[3])/2+1.4,zc); add(cy(.56,.6,2.4,14),m.flame,TX1-.9,slot[2]+2.9,zc); add(cy(.62,.62,.5,14),m.steel,TX1-.9,slot[3]-2.6,zc);
    [-.25,.25].forEach(o=>bar([TX1-.9,slot[3]-2.4,zc+o],[TX1-.9,slot[3]+.2,zc+o],.05,m.dark)); { const Q=[]; bb(Q,RX+.3,RX+.5,slot[2]+.3,slot[2]+1.4,slot[0]+.2,slot[1]-.2,[255,150,60]); for(let yy=slot[2]+5;yy<slot[3];yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,slot[0]+.3,slot[1]-.3,[255,236,190]); mesh(Q,m.sign); }
    // floor ledges and corner fins in pale metal
    { const L=[]; for(let yy=6.4;yy<TH-3;yy+=6.4){ FX.bb(L,TZ0-.1,slot[0]-.2,yy-.15,yy+.15,0,.5,W); FX.bb(L,slot[1]+.2,TZ1+.1,yy-.15,yy+.15,0,.5,W); if(yy>VE+VR) FZ.bb(L,TX0-.1,TX1+.1,yy-.15,yy+.15,0,.5,W); } [[TX1,TZ1],[TX1,TZ0]].forEach(([x,z])=>bb(L,x-.25,x+.28,0,TH,z-.28,z+.25,W)); bb(L,TX0-.25,TX0+.28,VE+VR-1,TH,TZ1-.28,TZ1+.25,W); mesh(L); }
    // furnace annex at the foot of the tower: low louvred block with a short flue
    { const x0=TX1,x1=VX1-.4,z0=TZ0+.6,z1=VZ0,h=6.4; block(x0,x1,z0,z1,0,h,m.slab); const ff=flat(x0,x1,z0,z1,h,{p:.6}); const AX=face('x',x1); C.wall(AX,z0+.1,z1-.1,.05,h-.1,'greybrick',{holes:[[z0+1,z0+4.6,1.4,5.2]]}); C.wall(flip(face('z',z0)),x0+.1,x1-.1,.05,h-.1,'greybrick');
      const L=[]; for(let i=0;i<7;i++) AX.bb(L,z0+1,z0+4.6,1.5+i*.53,1.8+i*.53,.1,.5,[150,156,158]); AX.bx(z0+.9,z0+4.7,1.3,5.3,0,.15,m.black); mesh(L); trim(AX,z0,z1,h-.5,.45); stack(x0+1.6,z0+1.6,h+6,.6,{y0:ff,band:0,q:[176,178,174]}); unit(x1-1.8,ff,z1-1.8,2.0,1.0,2.0,1); }
    // crane house overhanging the shaft, team band, warning light, flue
    const y=TH; block(TX0-.6,TX1+.6,TZ0-.6,TZ1+.6,y,HY,m.slab); const CX=face('x',TX1+.6), CZ=face('z',TZ1+.6);
    skin(CX,TZ0-.5,TZ1+.5,y+.05,HY-.1,{...panels,holes:[[TZ0+.4,TZ1-.4,y+.4,y+2.6]]}); skin(CZ,TX0-.5,TX1+.5,y+.05,HY-.1,{...panels,holes:[[TX0+.4,TX1-.4,y+.4,y+2.6]]}); C.latwin(CX,TZ0+.5,TZ1-.5,y+.5,y+2.5,{nx:6,ny:1}); C.latwin(CZ,TX0+.5,TX1-.5,y+.5,y+2.5,{nx:6,ny:1});
    skin(flip(face('x',TX0-.6)),TZ0-.5,TZ1+.5,y+.05,HY-.1,panels); skin(flip(face('z',TZ0-.6)),TX0-.5,TX1+.5,y+.05,HY-.1,panels);
    C.tileroof({...RF.crane,brackets:1,beasts:1}); trim(FX,TZ0,TZ1,VE+VR+1.2,.4);
    { const L=[],zc=(TZ0+TZ1)/2-.6; bb(L,TX1-1,TX1+3.2,y+2.9,y+3.7,zc-.35,zc+.35,[222,160,38]); bb(L,TX1+2.2,TX1+3.0,y+2.2,y+2.9,zc-.5,zc+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.2,zc+o],[TX1+2.6,y-3.2,zc+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,zc-.3,zc+.3,[222,160,38]); L.push([bg([TX1-1,y+3.7,zc],[TX1+3.2,y+3.7,zc],.08,.08,4),[30,28,26]]); mesh(L); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,TX1+3.1,y+3.9,(TZ0+TZ1)/2-.6);
    stack(FLU,TZ0+2.2,TH+7,1.0,{q:[196,192,180]}); add(cy(1.09,1.09,1.0,14),m.W(0x8c2a20,{}),FLU,TH+2.6,TZ0+2.2); const L=[]; [8,16,24].forEach(yy=>bb(L,FLU+.6,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,STEEL[0])); mesh(L);
    // cable tray and ladder up the sunny face
    const Q=[]; for(let yy=.5;yy<TH-2.4;yy+=.55) FX.bb(Q,TZ1-1.6,TZ1-.8,yy,yy+.09,.3,.42,DK); [TZ1-1.65,TZ1-.8].forEach(s=>FX.bb(Q,s,s+.1,.3,TH-2.2,.28,.44,DK)); [6,12,18,24].forEach(yy=>FX.bb(Q,TZ1-1.9,TZ1-.5,yy,yy+.12,.2,1.0,YEL)); mesh(Q); }

  // ---------- shell shop: low concrete block on the shaded side, ribbon window, roof plant ----------
  { block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); const yy=C.tileroof(RF.shop).top; const FZ=face('z',SZ1), FX=face('x',SX1);
    const Wz=[[SX0+.7,-4.0,4.3,6.9],[-9.4,-7,0,3.1]]; C.wall(FZ,SX0+.1,SX1-.1,.05,SE,'greybrick',{holes:Wz}); C.latwin(FZ,SX0+.9,-4.2,4.5,6.7,{nx:12,ny:1,warm:.25});
    C.wall(FX,SZ0+.1,SZ1-.1,.05,SE,'greybrick',{holes:[[SZ0+1.2,SZ1-1.2,0,5.6]]}); shutter(FX,SZ0+1.4,SZ1-1.4,.1,5.4,[150,52,40]); hazard(FX,SZ0+.8,SZ0+1.4,0,5.5,0,.55,1); hazard(FX,SZ1-1.4,SZ1-.8,0,5.5,0,.55,1); FX.bx(SZ0+.6,SZ1-.6,5.4,6.0,0,.9,m.steel);
    posts(FZ,[SX0+.3,SX1-.3],0,SE,.26,.42);
    const L=[],Q=[]; C.reddoors(FZ,-8.2,1.7,2.6); C.pent(FZ,-9.8,-6.6,3.1,1.2,{h:.55,cols:C.GREEN_TILE,tw:.7}); FZ.bb(L,-9.5,-6.9,0,.2,0,1.2,[190,190,184]);
    [-15,-3].forEach(s=>{ FZ.bb(L,s-.4,s+.4,3.4,3.7,0,.9,DK); FZ.bb(Q,s-.32,s+.32,3.28,3.4,.12,.84,LT); }); FZ.bb(L,SX0+.6,-4.0,4.1,4.35,0,.55,W);
    // sign: pale shell silhouette on a dark board
    FZ.bx(-3.6,-.9,4.4,7.4,.05,.3,m.black); FZ.bb(Q,-2.6,-1.9,4.8,6.4,.32,.46,[150,144,128]); FZ.bb(Q,-2.5,-2.0,6.4,6.8,.32,.46,[150,144,128]); FZ.bb(Q,-2.4,-2.1,6.8,7.0,.32,.46,[150,144,128]); FZ.bb(Q,-2.7,-1.8,4.8,5.0,.32,.5,[120,110,90]);
    mesh(L); mesh(Q,m.sign); unit(-15.4,yy,11.8,2.8,1.3,2.8,2); C.solarheater(-8.6,yy,11.8,{n:1,w:3.2}); C.solarheater(-5.0,yy,11.8,{n:1,w:3.2}); }

  // ---------- assembly pad: a towed howitzer being put together under a gantry hoist ----------
  piece(H,'full');

  // ---------- finish: downpipes, gutters, lamps, shell racks ----------
  { const L=[],Q=[],FZ=face('z',VZ1); [VX0+.4,-8,4].forEach(x=>pipe(L,[[x,VE,VZ1+.45],[x,SE+.2,VZ1+.45]],.13,W)); FZ.bb(L,VX0,VX1,VE-.15,VE+.15,0,.6,W);
    const EX=face('x',VX1); [DZ0-1.6,DZ1+1.6].forEach(s=>{ EX.bb(L,s-.4,s+.4,DH+1.2,DH+1.5,0,.9,DK); EX.bb(Q,s-.32,s+.32,DH+1.08,DH+1.2,.12,.84,LT); });
    [[VX1+.2,VZ1+.2],[VX1+.2,VZ0-.2]].forEach(([x,z])=>bb(L,x-.2,x+.2,0,VE+.4,z-.2,z+.2,W)); mesh(L); mesh(Q,m.sign);
    // shells on pallets beside the shop door
    const P=[]; rounds(P,SX1+2.4,SZ1-1.6); rounds(P,SX1+4.8,SZ1-1.6,1.2);
    drum(P,PX0+.8,PZ0-.9,BLU); drum(P,PX0+2.0,PZ0-.8,RED); drum(P,SX1+1.2,SZ1-.8,BLU); mesh(P); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]); }

  function bar(a,b,r,mt=m.steel){ if(b) add(bg(a,b,r,r,8),mt); }
},

// 1: slabs, tower foundation and first lift of its walls, first steel of the hall, barrel blanks on site
build1(H){
  const C=CN(H), {m,block,face,skin,siteboard,steelframe,mesh,bb,cy,at,PI,shade,pick,YEL,PRIMER}=H, CONC=C.GREYBRICK, panels=white(H,C);
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab);
  block(TX0,TX1,TZ0,TZ1,0,4.2,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,4.1,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,4.1,panels);
  const L=[]; RIBX.forEach(x=>[VZ0+.3,VZ1-.3].forEach(z=>{ bb(L,x-.25,x+.25,.5,2.6,z-.25,z+.25,shade(pick(PRIMER),.2)); bb(L,x-.5,x+.5,.5,.75,z-.5,z+.5,[150,148,142]); }));
  for(let i=0;i<3;i++) L.push([at(cy(.62,.62,9,14),11.8,.7+i*.02,PZ0+1+i*1.4,0,0,-PI/2),[132,138,142]]); [[PX0+1.8,PZ0+1],[PX0+7.8,PZ0+1]].forEach(([x,z])=>[0,1,2].forEach(i=>bb(L,x-.2,x+.2,0,.6,z+i*1.4-.5,z+i*1.4+.5,[110,96,78])));
  for(let k=0;k<5;k++) bb(L,-14,-6,.5+k*.3,.76+k*.3,VZ1-3,VZ1-1,shade(pick(CONC),.2)); // pallets of roof tile, the two red door leaves on trestles
  [-17,-14.4].forEach(x=>{ for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x+i*.5,x+.45+i*.5,.5+j*.42,.88+j*.42,10,12,shade(pick(C.GREEN_TILE),.25)); }); for(let k=0;k<2;k++) for(let i=0;i<7;i++) bb(L,-9+i*1.1,-7.94+i*1.1,.5+k*.4,.78+k*.4,10,13.2,shade(C.RED[2],.15));
  mesh(L); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 2: arch ribs of the hall up, tower shaft half height in scaffold, shop frame, assembly pad poured with its jack stands
build2(H){
  const C=CN(H), RF=roofs(C), {m,block,face,skin,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER,PI}=H, panels=white(H,C);
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); piece(H,'b2');
  ribs(H,RIBX,PRIMER,1); C.wall(face('z',VZ1),VX0+.1,VX1-.1,.05,1.6,'base'); C.wall(face('z',VZ1),VX0+.1,-6,1.6,4.6,'greybrick',{len:1.2,h:.5});
  block(TX0,TX1,TZ0,TZ1,0,17,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,17,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,17,panels); scaffold(face('x',TX1),TZ0,TZ1,18.5);
  steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:5,nz:2,floors:1}); C.roofframe({...RF.shop,deck:0}); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 3: vault sheeted over most of the hall, the sun end still open ribs; tower at full height, no crane house; gantry up, bare carriage on its stands
build3(H){
  const C=CN(H), RF=roofs(C), {m,block,face,skin,siteboard,scaffold,vault,glaze,trim,flat,shutter,hazard,extrude,add,cy,mesh,bb,shade,PI,PRIMER}=H, panels=white(H,C), flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  block(VX0,VX1,VZ0,VZ1,0,.5,m.slab); block(VX0,-2,VZ0,VZ1,.5,VE,m.slab); tint(H,()=>vault(VX0,-2,VZ0,VZ1,VE,VR,'x',m.clad,{n:14,ov:.3,ends:0})); wokgable(H,C,VX0-.05); ribs(H,[-2,2,6],PRIMER,1);
  const FZ=face('z',VZ1); C.wall(FZ,VX0+.1,VX1-.1,.05,1.6,'base'); C.wall(FZ,VX0+.1,-2.1,1.6,VE-.05,'greybrick',{len:1.2,h:.5,holes:[[VX0+.6,-2.6,9.4,12.4]]}); glaze(FZ,VX0+.7,-2.7,9.5,12.3,18,2,{warm:.1}); scaffold(FZ,-2,VX1,VE-1);
  block(TX0,TX1,TZ0,TZ1,0,TH,m.slab); skin(face('x',TX1),TZ0+.1,TZ1-.1,.05,TH-.1,panels); skin(face('z',TZ1),TX0+.1,TX1-.1,.05,TH-.1,panels); C.tileroof({...RF.tier,band:0}); block(TX0-.6,TX1+.6,TZ0-.6,TZ1+.6,TH-.1,TH+.3,m.slab);
  // crane house: posts, wall plates and the bare roof carpentry
  { const L=[],q=()=>shade([168,84,52],.2); [TX0-.4,(TX0+TX1)/2,TX1+.4].forEach(x=>[TZ0-.4,(TZ0+TZ1)/2,TZ1+.4].forEach(z=>bb(L,x-.2,x+.2,TH+.3,HY+.1,z-.2,z+.2,q()))); [TX0-.4,TX1+.4].forEach(x=>bb(L,x-.2,x+.2,HY-.4,HY+.1,TZ0-.4,TZ1+.4,q())); [TZ0-.4,TZ1+.4].forEach(z=>bb(L,TX0-.4,TX1+.4,HY-.4,HY+.1,z-.2,z+.2,q())); mesh(L); C.roofframe({...RF.crane,part:.3}); }
  // dark opening of the barrel slot, not glazed yet
  face('x',TX1).bx(TZ0+1.9,TZ1-2.5,4.5,TH-2.6,.02,.3,m.black);
  block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); C.wall(face('z',SZ1),SX0+.1,SX1-.1,.05,SE,'greybrick',{holes:[[SX0+.7,-4.0,4.3,6.9]]}); face('z',SZ1).bx(SX0+.7,-4.0,4.3,6.9,0,.06,m.black); C.wall(face('x',SX1),SZ0+.1,SZ1-.1,.05,SE,'greybrick',{holes:[[SZ0+1.4,SZ1-1.4,0,5.4]]}); face('x',SX1).bx(SZ0+1.4,SZ1-1.4,.05,5.4,0,.06,m.black); C.roofframe({...RF.shop,part:.55});
  piece(H,'b3'); siteboard(VX1+1.2,VZ1+1.6,0);
},

// 1: vault blown off down to three bent ribs, walls ragged, tower snapped, the gantry down and the half-built gun dropped on the pad
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,bg,cy,at,add,group,PI,BURNT,shade,pick,extrude}=H, C=CN(H), RF=roofs(C), BB=[[96,98,96],[78,80,80],[110,110,106],[64,62,60]], WB=[[132,130,124],[108,106,100],[90,86,82],[74,70,66]], flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(VX0,PX1,TZ0,SZ1); ribs(H,[-14,-6,2],[[70,62,56],[58,52,48]],.72);
  broken(face('z',VZ1),VX0,VX1,s=>9-Math.abs(s+6)*.3,{cols:BB}); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>11,{cols:BB}); broken(flip(face('x',VX0+.4)),VZ0,VZ1,s=>s<.5?VE+.3+VR*Math.sqrt(Math.max(0,1-((s-VC)/VHW)**2)):12.5,{cols:BB}); broken(face('x',VX1),VZ0,VZ1,s=>s>DZ0-.6&&s<DZ1+.6?0:8,{cols:BB});
  trim(face('z',VZ1),VX0+.2,-12,7,.3); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,3.8,170,{ember:.1});
  // tower broken off with a ragged crown
  block(TX0,TX1,TZ0,TZ1,0,15,m.rub); broken(face('x',TX1),TZ0,TZ1,s=>18+Math.sin(s*1.3)*2.4,{cols:WB}); broken(face('z',TZ1),TX0,TX1,s=>17-Math.abs(s+2)*.8,{cols:WB}); broken(flip(face('x',TX0)),TZ0,TZ1,s=>21,{cols:WB}); broken(flip(face('z',TZ0)),TX0,TX1,s=>20,{cols:WB});
  broken(face('z',SZ1),SX0,SX1,s=>5.5-Math.abs(s+10)*.2,{cols:BB}); broken(face('x',SX1),SZ0,SZ1,s=>4.4,{cols:BB}); rubble(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,2.4,90,{ember:.1});
  // crane house roof slumped onto the broken shaft, torn eaves on the shop, one end gable still arched, a red door leaf hanging in its frame
  C.brokenroof({...RF.crane,x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:17.6,h:3.2,sag:1.1,keep:.5,drop:17}); C.brokenroof({...RF.shop,y:5,sag:.4,keep:.4,drop:4.8}); wokgable(H,C,VX0+.2,.42); C.tilefall(TX1,PX0-.4,TZ0+1,-6.4,40,C.GREEN_TILE); C.tilefall(SX0,SX1,SZ1-1,SZ1+1,60,C.GREEN_TILE);
  { const L=[]; for(let i=0;i<4;i++) bb(L,VX1-.1,VX1+.2,0,7.4-i*.9,DZ1-.8-i*.8,DZ1-.04-i*.8,shade([98,32,26],.2)); mesh(L); }
  // gantry toppled across the pad, the barrel dropped beside the carriage, the carriage tipped off its stands
  piece(H,'d1');
},

// 2: low heap; the tower stump, part of its tile roof and the barrel lying in the rubble are what is left
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bg}=H, C=CN(H), RF=roofs(C), flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  scorch(VX0,PX1,TZ0,SZ1); rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.2,200); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,1.6,90); broken(flip(face('z',VZ0+.4)),VX0,VX1,s=>2.2); broken(flip(face('x',VX0+.4)),VZ0,VZ1,s=>2.4);
  block(TX0,TX1,TZ0,TZ1,0,4.5,m.rub); broken(face('x',TX1),TZ0,TZ1,s=>6+Math.sin(s)*1.2); broken(face('z',TZ1),TX0,TX1,s=>5.6); rubble(TX0-1,TX1+1,TZ0-1,TZ1+1,2.4,50);
  C.brokenroof({x0:-13,x1:-6,z0:-5,z1:3,y:1.9,h:2.6,over:1.0,lift:1,kind:'hipgable',ax:'z',cols:C.GREEN_TILE,keep:.55,sag:.9,drop:1.9}); C.tilefall(SX0+1,SX1,SZ0+1,SZ1,90,C.GREEN_TILE,1.4); C.tilefall(-5,VX1,-5,6,50,C.GREEN_TILE,1.6);
  block(PX0,PX1,PZ0,PZ1,0,.3,m.rub); const L=[]; L.push([bg([GX-1.2,.75,GZ+1.8],[GX+1.6,.6,GZ-5.6],.42,.32,12),[70,72,72]],[bg([GX-1.4,.85,GZ+2.4],[GX-1.1,.8,GZ+1.6],.55,.55,12),[60,60,58]]); mesh(L); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,1.4,60);
}});

// The gun on the assembly pad: a towed howitzer along z, muzzle toward -z. st: b2 stands only, b3 bare carriage under
// the gantry, full: barrel hanging from the hoist over the cradle (group 'hoist', chain 'chain'), d1 knocked down.
function piece(H,st){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,PI,c8,wheel,block}=H;
  const OL=[104,116,76], OD=[86,96,62], DK=[52,58,62], ST=[150,156,160], burnt=st==='d1', q=c=>burnt?shade([74,70,66],.15):shade(c,.08);
  block(PX0,PX1,PZ0,PZ1,0,burnt?.3:.4,burnt?m.rub:m.slab); const y0=burnt?.3:.4, Yt=y0;
  if(!burnt){ const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([166,164,158],.15)); 
    // painted bay lines and hazard corners
    [[PX0+.4,PZ0+.4],[PX1-.4,PZ0+.4],[PX1-.4,PZ1-.4],[PX0+.4,PZ1-.4]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,y0+.1,y0+.14,z-.06,z+.06,YEL); bb(L,x-.06,x+.06,y0+.1,y0+.14,z-.3,z+.3,YEL); }); mesh(L); }
  const n0=H.root.children.length; core();
  // everything of the gun is drawn at real size, then scaled up about its centre on the pad
  { const r=H.root, k=r.children.slice(n0), g=new THREE.Group(); g.position.set(GX,Yt,GZ); g.scale.setScalar(GK); k.forEach(o=>{ r.remove(o); o.position.x-=GX; o.position.y-=Yt; o.position.z-=GZ; o.userData.y0=o.position.y; g.add(o); }); r.add(g); }
  finish();
  function core(){ const L=[], tz=GZ+4.4;
  // screw jack stands under the saddle and A-trestles under the trails
  const jack=(x,z,h)=>{ bb(L,x-.32,x+.32,Yt,Yt+.12,z-.32,z+.32,q(YEL)); L.push([at(cy(.13,.2,h-.3,8),x,Yt+.12+(h-.3)/2,z),q(YEL)]); bb(L,x-.22,x+.22,Yt+h-.18,Yt+h,z-.22,z+.22,q(DK)); };
  const trestle=(x,z,h)=>{ [-.55,.55].forEach(o=>L.push([bg([x+o,Yt,z-.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)],[bg([x+o,Yt,z+.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)])); bb(L,x-.4,x+.4,Yt+h-.06,Yt+h+.08,z-.12,z+.12,q(DK)); };
  if(st==='b2'){ [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt))); [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62));
    // carriage parts waiting on the pad
    for(let k=0;k<2;k++) L.push([bg([GX-3.0+k*.9,Yt+.3,GZ+4.6],[GX-3.0+k*.9,Yt+.3,GZ],.28,.28,4),shade(pick(PRIMER),.15)]); mesh(L); return; }
  const sad=burnt?[0,-(SY-.3)+.55,.32]:[0,0,0];   // tipped saddle: dropped off its jacks and rolled
  // saddle (lower carriage) on jacks, bare axle stubs with hubs: the wheels are off
  const S=[]; if(!burnt) [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt)));
  bb(S,-1.25,1.25,0,.8,-1.2,1.0,q(OL)); bb(S,-1.32,1.32,.8,.95,-1.3,1.1,q(OD)); bb(S,-.7,.7,-.25,0,-.6,.4,q(DK));
  [-1,1].forEach(s=>{ S.push([at(cy(.16,.16,.75,10),s*1.62,-.2,-.1,0,0,PI/2),q(ST)],[at(cy(.42,.42,.16,14),s*2.02,-.2,-.1,0,0,PI/2),q(DK)]); for(let k=0;k<6;k++){ const a=k/6*2*PI; S.push([at(cy(.05,.05,.1,6),s*2.12,-.2+Math.sin(a)*.28,-.1+Math.cos(a)*.28,0,0,PI/2),q(ST)]); } });
  // split trails toward +z: one painted, one still in red primer
  [-1,1].forEach(s=>{ const c=s<0?OL:PRIMER[0]; S.push([bg([s*.8,.5,.9],[s*(burnt?1.8:2.1),(burnt?-.9:-.1),4.6],.3,.24,4),q(c)]); S.push([at(GEO(.9,.7,.12),s*(burnt?1.8:2.15),(burnt?-1.0:-.3),4.95),q(DK)]); });
  if(!burnt){ [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62)); mesh(L); }
  // cheeks and cradle with recoil cylinders (not in b3)
  if(st!=='b3'){ [-1,1].forEach(s=>bb(S,s*.62-.12,s*.62+.12,.95,CY-SY+.2,-1.0,.7,q(OD))); [-1,1].forEach(s=>S.push([at(cy(.3,.3,.3,12),s*.8,CY-SY-.25,-.3,0,0,PI/2),q(DK)]));
    bb(S,-.5,.5,CY-SY-.55,CY-SY-.05,-3.6,1.2,q(DK)); [-.32,.32].forEach(o=>S.push([at(cy(.17,.17,4.0,10),o,CY-SY+.12,-1.4,PI/2,0,0),burnt?q(ST):[214,218,216]]));
    // elevating gear quadrant on the left cheek
    S.push([at(cy(.7,.7,.1,16,1),-.78,CY-SY-.6,-.1,0,0,PI/2),q(DK)]); }
  const sg=mesh(S); sg.position.set(GX,SY+sad[1],GZ); sg.rotation.z=sad[2];
  // the gantry: two A-frame legs on castors, a yellow box beam with a team band, a trolley and chain hoist
  const gz=GZ-2.3, G=[];
  if(!burnt){ [-1,1].forEach(s=>{ const x=GX+s*GAX; [-1.5,1.5].forEach(o=>G.push([bg([x,Yt+.5,gz+o],[x,GBY-.2,gz],.17,.17,6),YEL])); bb(G,x-.25,x+.25,Yt+.35,Yt+.6,gz-1.8,gz+1.8,YEL); [-1.6,1.6].forEach(o=>G.push([at(cy(.18,.18,.16,10),x,Yt+.2,gz+o,PI/2,0,0),DK])); G.push([bg([x,Yt+2.8,gz-1.0],[x,Yt+2.8,gz+1.0],.06,.06,4),YEL]); });
    bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.2,GBY+.5,gz-.3,gz+.3,YEL); bb(G,GX-GAX-.6,GX+GAX+.6,GBY+.5,GBY+.62,gz-.36,gz+.36,shade(YEL,.05)); bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.32,GBY-.2,gz-.36,gz+.36,shade(YEL,.05));
    for(let i=0;i<5;i++){ const x=GX-GAX+.4+i*(2*GAX-.8)/4; [-1,1].forEach(o=>bb(G,x-.05,x+.05,GBY-.2,GBY+.5,gz+o*.31-.03,gz+o*.31+.03,shade(YEL,.12))); }
    // trolley and chain hoist body
    bb(G,GX-.6,GX+.6,GBY-.45,GBY-.2,gz-.5,gz+.5,DK); bb(G,GX-.4,GX+.4,GBY-1.3,GBY-.45,gz-.42,gz+.42,[208,150,40]); bb(G,GX+.4,GX+.75,GBY-1.1,GBY-.6,gz-.25,gz+.25,DK);
    if(st==='b3'){ mesh(G); bx(GX-1.4,GX+1.4,GBY-.05,GBY+.35,gz+.31,gz+.36,m.team); return; }
    mesh(G); bx(GX-1.4,GX+1.4,GBY-.05,GBY+.35,gz+.31,gz+.36,m.team);
    // chain from the hoist to the hook, scaled by the anim
    const top=GBY-1.3, hookY=BY+1.5, len=top-hookY, C=[]; C.push([at(cy(.045,.045,1,5),0,-.5,0),[60,58,54]],[at(cy(.045,.045,1,5),.12,-.5,0),[60,58,54]]); const ch=mesh(C); ch.name='chain'; ch.position.set(GX,top,gz); ch.scale.y=len; ch.userData.len=len;
    // hook block, spreader bar, slings and the barrel: one group the anim lowers
    const hg=group(0,0,0); hg.name='hoist'; const B=[];
    bb(B,GX-.26,GX+.26,hookY-.5,hookY,gz-.2,gz+.2,[208,150,40]); B.push([at(new THREE.TorusGeometry(.18,.06,6,10,PI*1.4),GX,hookY-.65,gz),[60,58,54]]);
    bb(B,GX-.1,GX+.1,BY+.9,BY+1.05,gz-1.9,gz+1.9,DK); [-1.8,1.8].forEach(o=>{ B.push([bg([GX,hookY-.7,gz],[GX,BY+1.05,gz+o],.04,.04,4),[60,58,54]],[bg([GX,BY+.9,gz+o],[GX,BY+.25,gz+o],.09,.09,4),[214,140,40]]); });
    // barrel: open breech ring at the back, plain muzzle (the brake is still on the pallet)
    const z0=GZ+1.6, z1=GZ-5.4, BS=[178,184,186]; B.push([at(cy(.34,.38,z0-z1-.6,18),GX,BY,(z0+z1)/2-.3,PI/2,0,0),BS]); for(let k=0;k<3;k++) B.push([at(cy(.42,.42,.22,18),GX,BY,GZ-.6-k*1.0,PI/2,0,0),[140,146,150]]);
    B.push([at(cy(.6,.6,.8,18),GX,BY,z0-.4,PI/2,0,0),[120,126,130]],[at(cy(.32,.32,.08,14),GX,BY,z0+.02,PI/2,0,0),[18,18,18]],[at(cy(.31,.31,.1,16),GX,BY,z1+.05,PI/2,0,0),[60,62,60]]);
    B.push([at(cy(.44,.44,.14,18),GX,BY,GZ-4.6,PI/2,0,0),[222,160,38]]); // yellow inspection tag near the muzzle
    add(H.merge(B),m.any,0,0,0,hg);
  } else {
    // gantry down: one leg still up, the beam slid off it to the pad, the barrel dropped across the trails
    G.push([bg([GX+GAX,Yt,gz-1.5],[GX+GAX,GBY-.6,gz],.17,.17,6),[96,90,70]],[bg([GX+GAX,Yt,gz+1.5],[GX+GAX,GBY-.6,gz],.17,.17,6),[96,90,70]]);
    G.push([bg([GX+GAX,GBY-.4,gz],[GX-GAX-.4,Yt+.3,gz+2.4],.32,.32,4),[104,92,62]],[bg([GX-GAX,Yt+.2,gz-1.6],[GX-GAX-1.2,Yt+.4,gz+1.2],.17,.17,6),[84,80,70]]);
     G.push([bg([GX+1.6,Yt+.35,GZ+3.4],[GX-1.0,Yt+.3,GZ-3.6],.3,.27,14),[70,72,70]],[bg([GX+1.75,Yt+.4,GZ+3.9],[GX+1.6,Yt+.4,GZ+3.4],.5,.5,14),[56,56,54]]); mesh(G); }
  }
  function finish(){ const P=[]; 
    // wheels off and stacked, muzzle brake and breech block on a pallet
    if(st!=='d1') wheel(P,PX1-1.6,PZ1-1.6,2); else wheel(P,PX1-1.4,PZ1-1.8,1);
    { const px=PX1-1.9,pz=PZ1-5.0; bb(P,px-1.4,px+1.4,Yt,Yt+.25,pz-.9,pz+.9,[150,120,84]); bb(P,px-1.2,px,Yt+.25,Yt+.95,pz-.7,pz+.7,q(OD)); [-.5,.5].forEach(o=>bb(P,px-1.05,px-.15,Yt+.4,Yt+.8,pz+o-.12,pz+o+.12,q(DK))); bb(P,px+.3,px+1.1,Yt+.25,Yt+.85,pz-.5,pz+.5,q(ST)); }
    // floodlight mast on the far corner, cable reel to the hoist
    if(!burnt){ P.push([bg([PX1-.6,0,PZ0-.6],[PX1-.6,10,PZ0-.6],.17,.11,8),[196,204,208]]); bb(P,PX1-.95,PX1-.25,0,.35,PZ0-.95,PZ0-.25,[180,180,174]); bb(P,PX1-.85,PX1-.25,9.9,10.4,PZ0-1.45,PZ0+.25,[60,68,74]); }
    mesh(P); if(!burnt){ const Q=[]; bb(Q,PX1-.95,PX1-.85,9.98,10.32,PZ0-1.35,PZ0+.15,[255,240,200]); mesh(Q,m.sign); } }
}

// rounded "wok-ear" gable: a tiled coping that follows the vault's end wall and curls up at the feet. keep < 1 leaves only part of it, sooty
function wokgable(H,C,x,keep=1){ const {bg,mesh,shade,pick,PI,GEO,at}=H, L=[], n=26, N=keep<1?C.BURNTILE(C.GREEN_TILE):C.GREEN_TILE, A=VHW+.2, B=VR+.42, P=(a,l=0)=>[VE+.15+Math.sin(a)*(B+l),VC-Math.cos(a)*(A+l)], m=Math.round(n*keep), w=.62;
  for(let i=0;i<m;i++){ const a=i/n*PI,b=(i+1)/n*PI,c=(a+b)/2,p=P(a),q=P(b),k=P(c,.14),t=shade(pick(N),.3),l=Math.hypot(q[0]-p[0],q[1]-p[1]);
    // wall band under the coping, pan, a roll across the wall top, the ridge roll along it
    const box=(sx,sy,lift,col)=>{ const e=P(c,lift); L.push([at(GEO(sx,sy,l+.04),x,e[0],e[1],Math.atan2(-(q[0]-p[0]),q[1]-p[1])),col]); }; box(.7,.8,-.42,shade(keep<1?[92,90,86]:[232,229,220],.12)); box(2*w,.16,.03,t.map(v=>v*.62));
    L.push([bg([x-w,k[0]-.05,k[1]],[x+w,k[0]-.05,k[1]],.17,.17,6),t]); [-1,1].forEach(s=>L.push([bg([x+s*w,k[0]-.05,k[1]],[x+s*(w+.12),k[0]-.05,k[1]],.2,.2,6),t.map(v=>Math.min(255,v*1.25+8))])); const u=P(a,.34),v=P(b,.34); L.push([bg([x,u[0],u[1]],[x,v[0],v[1]],.2,.2,6),shade(N[2],.2)]); }
  // curled feet
  [[0,-1],[PI,1]].forEach(([a,s])=>{ if(keep<1&&a) return; const p=P(a,.2); for(let i=0;i<3;i++) L.push([bg([x,p[0]-.1+i*i*.13,p[1]+s*i*.3],[x,p[0]-.1+(i+1)*(i+1)*.13,p[1]+s*(i+1)*.3],.26-i*.04,.22-i*.04,6),shade(N[2],.15)]); for(let i=0;i<2;i++) L.push([bg([x-w,p[0]-.1+i*.2,p[1]+s*(.15+i*.35)],[x+w,p[0]-.1+i*.2,p[1]+s*(.15+i*.35)],.17,.17,6),shade(pick(N),.25)]); });
  mesh(L); }

// arch ribs of the hall: columns to the eaves and a curved rib over; upto cuts the curve short (for wreckage)
function ribs(H,X,cols,upto){ const {mesh,bb,bg,shade,pick,PI}=H, L=[]; X.forEach((x,i)=>{ [VZ0+.25,VZ1-.25].forEach(z=>bb(L,x-.25,x+.25,0,VE,z-.25,z+.25,shade(pick(cols),.2))); const n=14, m=upto<1?Math.round(n*upto*(i%2?.55:1)):n;
  for(let k=0;k<m;k++){ const a=k/n*PI,b=(k+1)/n*PI; L.push([bg([x,VE+Math.sin(a)*VR,VC-Math.cos(a)*(VHW-.4)],[x,VE+Math.sin(b)*VR,VC-Math.cos(b)*(VHW-.4)],.24,.24,4),shade(pick(cols),.2)]); } bb(L,x-.18,x+.18,VE-.5,VE-.1,VZ0,VZ1,shade(pick(cols),.2)); }); if(upto>=1) for(const z of [VZ0+.25,VZ1-.25]) bb(L,X[0],X[X.length-1],VE-.5,VE-.1,z-.18,z+.18,shade(pick(cols),.2)); mesh(L); }
}
