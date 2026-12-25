// French hospital (fr-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall ward block with the raised helipad on its roof and
// the lift core beside it, the low emergency wing with the ambulance canopy on the sunlit side, the entrance hall on the shaded front, the
// plant block with its flue, the liquid oxygen tank, and the plain green plus on a white board (never a red cross, as in the US building).
// French: a regional hospital in pale yellow brick with cream stone strips and window frames, a steep slate roof with dormers round the helipad, the plus
// signs on stone gables, a new white emergency wing with long glass bands under HÔPITAL, a stone entrance hall with three arches, a glass and
// iron canopy and a clock, a round brick stack with cream rings, a white ambulance with a yellow stripe.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31, WE=27.1;        // ward block: roof deck and eave of the slate
const FL=[10,14.2,18.4,22.6,26.8];                             // ward floor levels above the podium
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10;                  // emergency wing
const CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.6;                     // ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                // plant block
const AX0=-14.9, AX1=-1, AZ0=7, AZ1=14.1, AH=9, AE=7.1;          // entrance hall: roof deck and eave
const HCX=-8, HGW=3.1, HARC=[-12.7,-8,-3.3].map(x=>[x,.6]), HAW=2.5, HAH=5.2;   // hall: centre of the clock gable, half width, arches
const GZ=[-15.1,-8], GX=[-15.1,-8], GH=31.3, GD=.55;            // stone gables that carry the plus signs: span on each front, top, depth
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.8;                 // helipad: centre, radius, deck height
const LX0=-5.4, LX1=-1.2, LZ0=2.6, LZ1=6.8, LH=WH+6.2;         // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                     // liquid oxygen tank
const WSX=[0,1,2,3,4,5].map(i=>-13.2+i*3.55), WPX=[-7.65,-4.3,-.7,2.85,6.45];      // ward windows and stone strips on the sunlit face
const WSZ=[-13.2,-9.9,-6.1,-2.8], WPZ=[-7.65,-4.45,-1.45];                       // and on the shaded face
const EDOOR=[0,4.2], EW=[-4.6,-1.9,6.6,9.4,12.2,14.0], EU=[-4.6,-1.9,.8,3.6,6.6,9.4,12.2];          // emergency wing: doors, windows below and above
const roofs=C=>{ const g={mat:'slate'}; return {
  ward:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:WH-WE,run:1.15,over:.5,kind:'skirt',s:.8,...g},
  hall:{x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AE,h:2.5,run:1.2,over:.4,kind:'skirt',fine:.85,s:.7,...g},
  core:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LH-1,h:2.3,over:.45,kind:'hip',fine:.8,s:.6,band:1,...g} }; };

const PB=[[230,206,160],[221,196,149],[237,214,172],[213,187,140],[226,201,162]], PBK={cols:PB,len:1.5,h:.62,v:.16};
const GREEN=[46,156,98], WT=[236,236,228], DK=[52,60,66], LT=[255,226,160], WHT=[[234,232,225],[226,225,218],[240,238,232],[222,221,214]];

const kit=H=>{
  const C=FR(H), {THREE,m,PI,mesh,face,shade,pick,bb,bg,at,cy,GEO,add,block,STEEL,YEL}=H, flip=C.flip;
  const plus=(F,c,y,s,d=.3)=>{ const L=[],G=[]; F.bb(L,c-s/2,c+s/2,y-s/2,y+s/2,d,d+.2,WT); F.bb(L,c-s/2-.18,c+s/2+.18,y-s/2-.18,y+s/2+.18,d-.05,d+.12,[128,142,136]); mesh(L); const a=s*.17,b=s*.4; F.bb(G,c-a,c+a,y-b,y+b,d+.2,d+.34,GREEN); F.bb(G,c-b,c+b,y-a,y+a,d+.2,d+.34,GREEN); mesh(G,m.sign); };
  const pale=(F,a,b,y0,y1,o={})=>C.brick(F,a+.02,b-.02,y0,y1,{...PBK,band:C.CREAM,...o});
  // one front of the ward block from y0 up to y1: pale brick, a tall window in every bay, stone strips between, a stone course over each second floor
  const ward=(F,a,b,S,Pl,y0,y1,{sign=1,warm=.16,trims=1}={})=>{ const P=[],lim=sign?-7.8:-99; FL.slice(0,4).forEach(y=>{ if(y<y0-.6||y+3.6>y1) return; S.forEach(s=>{ if(s>lim) P.push([s,y+2.15]); }); });
    C.fenetres(F,P,1.55,2.6,{warm,k:.85}); pale(F,Math.max(a,sign?-8:a),b,y0,y1,{holes:C.holes(P,1.55,2.6)}); if(trims){ C.chaine(F,sign?Pl:[a+.5,...Pl],y0+.1,WE-.75,{w:1.0,d:.32,h:.74}); [FL[1],FL[3]].filter(y=>y>y0+1).forEach(y=>C.stringcourse(F,sign?-8:a,b,y-.1,{h:.36,d:.36})); C.cornice(F,a,b,WE-.05,{h:.9,d:.5,bs:1}); } };
  // stone gable that carries the plus: stands before the eave, two windows to a floor below the board
  const gable=(F,[a,b],y0,{glass=1,top=GH,pl=1}={})=>{ const c=(a+b)/2,X=F.ax==='x',back=y=>X?block(WX1-2.4,WX1+GD,a,b,y,top,m.slab):block(a,b,WZ1-2.4,WZ1+GD,y,top,m.slab),P=[]; X?block(WX1,WX1+GD,a,b,y0,WE,m.slab):block(a,b,WZ1,WZ1+GD,y0,WE,m.slab); back(WE-.1); FL.slice(0,3).filter(y=>y>=y0-.5).forEach(y=>[c-1.65,c+1.65].forEach(s=>P.push([s,y+2.15]))); const G=face(F.ax,F.p+GD); if(glass) C.fenetres(G,P,1.55,2.6,{warm:.16,k:.85}); else P.forEach(([s,y])=>G.bx(s-.78,s+.78,y-1.3,y+1.3,0,.05,m.black)); C.wall(G,a,b,y0,top-.1,'ashlar',{holes:C.holes(P,1.55,2.6)}); [[b,1],[a,-1]].forEach(([p,e])=>{ const E=X?face('z',p):face('x',p); const f=e>0?E:flip(E),q=F.p; C.wall(f,q,q+GD,y0,WE,'ashlar',{len:.8}); C.wall(f,q-2.3,q+GD,WE,top-.1,'ashlar'); });
    C.chaine(G,[a+.5,b-.5],y0+.1,top-1,{w:.95,d:.34,h:.74}); if(pl){ C.cornice(G,a,b,top,{h:.9,d:.5,bs:.9,e0:1,e1:1}); C.pediment(G,a-.1,b+.1,top,1.9,{d:.35}); const g=H.extrude([[a,top-.05],[b,top-.05],[c,top+1.75]].map(([s,y])=>[X?-s:s,y]),2.6,m.slab,0,H.root,0); if(X){ g.rotation.y=PI/2; g.position.x=WX1+GD-1.32; } else g.position.z=WZ1+GD-1.32; plus(G,c,27.0,5.3,.05); } };
  // white emergency wing: panels, long glass bands, zinc fins
  const wing=({glass=1}={})=>{ const FX=face('x',EX1), FZ=face('z',EZ1), up=[-6,EZ1-.6,5.9,8.2], lo=[[-6,-.8,1.6,3.8],[5.1,EZ1-.6,1.6,3.8]], uz=[EX0+.6,EX1-.6,5.9,8.2], lz=[EX0+.6,EX1-.6,1.6,3.8], d=[EDOOR[0]-.3,EDOOR[1]+.3,0,3.7], L=[], g=(F,q,n)=>{ if(glass){ H.glaze(F,...q,n,1,{warm:.2,fr:0}); } else F.bx(...q,0,.05,m.black); F.bb(L,q[0]-.2,q[1]+.2,q[2]-.28,q[2],0,.5,C.ZINC[2]); F.bb(L,q[0]-.2,q[1]+.2,q[3],q[3]+.24,0,.42,C.ZINC[1]); for(let i=0;i<=n;i+=2){ const s=q[0]+(q[1]-q[0])*i/n; F.bb(L,s-.07,s+.07,q[2],q[3],0,.36,C.ZINC[2]); } };
    g(FX,up,14); lo.forEach((q,i)=>g(FX,q,i?8:4)); g(FZ,uz,6); g(FZ,lz,6); mesh(L); const o={cols:WHT,tw:1.7,th:1.15}; C.wall(FX,EZ0,EZ1,.05,EH-.05,'blanc',{...o,holes:[d,up,...lo]}); C.wall(FZ,EX0,EX1,.05,EH-.05,'blanc',{...o,holes:[uz,lz]}); };
  // entrance hall front: channelled stone, three arches, a gable with a clock over the middle one
  const hall=({glass=1,top=1}={})=>{ const F=face('z',AZ1),hs=C.archholes(HARC,HAW,HAH),a=HCX-HGW,b=HCX+HGW; C.archwins(F,HARC,HAW,HAH,{nx:3,ny:4,warm:.4,sill:0,glass}); C.wall(F,AX0,AX1,.05,AE-.05,'refend',{h:.66,holes:hs}); C.wall(flip(face('x',AX0)),AZ0,AZ1,.05,AE-.05,'refend',{h:.66}); if(!top) return; const G=face('z',AZ1+.5); block(a,b,AZ1-2.6,AZ1+.5,AE-.6,AH+1.9,m.slab); C.wall(G,a,b,AE-.5,AH+1.9,'ashlar'); [flip(face('x',a)),face('x',b)].forEach(E=>C.wall(E,AZ1-2.5,AZ1+.5,AE-.5,AH+1.9,'ashlar')); C.stringcourse(G,a,b,AE-.45,{h:.4,d:.4}); C.cornice(G,a,b,AH+2,{h:.6,d:.4,brackets:0,e0:1,e1:1}); C.pediment(G,a-.1,b+.1,AH+2,1.5,{d:.3}); H.extrude([[a,AH+1.9],[b,AH+1.9],[HCX,AH+3.3]],2.8,m.slab,AZ1-1,H.root,0); C.horloge(G,HCX,AE+1.75,1.45); };
  // round concrete deck with ring, the letter H turned to the camera, rim lights
  const deckB=(grp,{k=1,burnt=0,n=20}={})=>{ const D=[],M=[],put=g=>g, wq=burnt?[206,206,200]:[242,243,238]; for(let j=0;j<3;j++) for(let i=0;i<n;i++){ if(burnt&&i>n-4) continue; const t0=i/n*2*PI,r1=(j+1)*HPR*k/3-.05; D.push([new THREE.CylinderGeometry(r1,r1,.22+(2-j)*.012,2,1,false,t0+.01,2*PI/n-.02),shade(burnt?[82,85,86]:[98,106,110],.2)]); }
    for(let i=0;i<24;i++){ if(burnt&&i>20) continue; const t=(i+.5)/24*2*PI; M.push([at(GEO(1.3,.06,.36),Math.sin(t)*(HPR*k-1.25),.15,Math.cos(t)*(HPR*k-1.25),0,t,0),wq]); }
    // strokes in a frame turned 45 degrees: u to the right on screen, v up
    const q=Math.SQRT1_2, st=(u0,v0,u1,v1,w=.56)=>{ const l=Math.hypot(u1-u0,v1-v0)+w*.8,u=(u0+u1)/2,v=(v0+v1)/2,an=Math.atan2(v1-v0,u1-u0); M.push([at(GEO(l,.06,w),(u-v)*q,.17,(-u-v)*q,0,PI/4+an,0),wq]); };
    st(-1.45,-2.3,-1.45,2.3,.66); st(1.45,-2.3,1.45,2.3,.66); st(-1.45,0,1.45,0,.66);
    add(H.merge(D),m.any,0,0,0,grp); add(H.merge(M),m.sign,0,0,0,grp); };
  const table=(L,y1,{legs=8}={})=>{ [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.0],[0,5.0],[-5.0,0],[5.0,0]].slice(0,legs).forEach(([a,b])=>L.push([bg([HPX+a,WH-.1,HPZ+b],[HPX+a,y1,HPZ+b],.22,.22,6),STEEL[1]])); };
  const louv=(F,a,b,y0,y1)=>{ const L=[]; F.bx(a,b,y0,y1,0,.08,m.black); for(let y=y0+.1;y<y1-.1;y+=.32) F.bb(L,a+.05,b-.05,y,y+.16,.06,.3,[132,140,144]); [[a-.25,a],[b,b+.25]].forEach(([p,q])=>F.bb(L,p,q,y0-.2,y1+.2,0,.34,C.ST)); mesh(L); };
  const LV={x:[-14.2,-7.4],z:[1,10.6],y:[8.2,11.8]}, gate=[-13.4,-9.6];
  const plantwall=(y1,o={})=>{ const FX=face('x',PX1),FZ=face('z',PZ1),b=[5.2,12.9].filter(v=>v<y1),h=y1>12; if(h){ louv(FX,...LV.x,...LV.y); louv(FZ,...LV.z,...LV.y); }
    pale(FX,PZ0,PZ1,.05,y1,{bands:b,holes:[[gate[0]-.3,gate[1]+.3,0,4.7],[-8.5,-7.1,1.2,3.4],[LV.x[0]-.2,LV.x[1]+.2,LV.y[0]-.2,LV.y[1]+.2]]}); pale(FZ,PX0,PX1,.05,y1,{bands:b,holes:[[LV.z[0]-.2,LV.z[1]+.2,LV.y[0]-.2,LV.y[1]+.2]]}); pale(flip(face('z',PZ0)),PX0,PX1,.05,y1,{bands:b}); };
  return {C,flip,plus,pale,ward,gable,wing,hall,deckB,table,louv,plantwall,gate,RF:roofs(C)}; };

registerBuilding({ id:'fr-hospital', name:'French Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,flat,silo,YEL,BLU,drum,tufts,wheels,place,stairs}=H;
  const K=kit(H), {C,flip,plus,pale,RF}=K, L=[], Q=[];   // trims and lamps, merged at the end
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block: pale brick, stone strips, a framed window in every bay, slate roof with dormers, plus signs on stone gables ----------
  { block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0));
    K.ward(FX,WZ0,WZ1,WSX,WPX,EH,WE-.05); K.ward(FZ,WX0,WX1,WSZ,WPZ,AE,WE-.05); K.gable(FX,GZ,PH); K.gable(FZ,GX,AE);
    [[BX,WZ0,WZ1,WSX,WPX],[BZ,WX0,WX1,WSZ,WPZ]].forEach(([F,a,b,S,Pl])=>{ K.ward(F,a,b,S,Pl,FL[0]-.1,WE-.05,{sign:0}); const P=C.grid(S,[3.2,7.2]); C.fenetres(F,P,1.55,2.5,{warm:.1,k:.85}); C.wall(F,a,b,.02,1.2,'refend',{h:.6}); pale(F,a,b,1.2,FL[0]-.1,{holes:C.holes(P,1.55,2.5)}); });
    const y=C.seamroof(RF.ward).top; [-5.6,-1.6,2.4,5.6].forEach(s=>C.lucarne(RF.ward,'x+',s,{t:.1,w:1.55,h:2.4})); [-5.6,-2.7].forEach(s=>C.lucarne(RF.ward,'z+',s,{t:.1,w:1.55,h:2.4})); C.spread(WZ0,WZ1,5).forEach(s=>C.lucarne(RF.ward,'x-',s,{t:.1,w:1.55,h:2.4})); C.spread(WX0,WX1,3).forEach(s=>C.lucarne(RF.ward,'z-',s,{t:.1,w:1.55,h:2.4}));
    unit(-12.2,y-.02,-12.2,2.4,1.2,2.4,2); unit(-4.6,y-.02,-12.6,2.0,1.2,2.2); C.downpipe(FX,[-7.4],EH+1.2,WE-1.2,{d:.5}); }

  // ---------- helipad: raised round deck on a steel table above the ward roof ----------
  { add(cy(HPR+.15,HPR+.15,.5,32),m.dark,HPX,HPY-.32,HPZ); K.deckB(H.group(HPX,HPY,HPZ));
    for(let i=0;i<16;i++){ const t=i/16*2*PI; add(new THREE.SphereGeometry(.16,6,4),m.lamp,HPX+Math.sin(t)*(HPR+.1),HPY+.2,HPZ+Math.cos(t)*(HPR+.1)).name='padLamp'+(i%4); }
    const N=[]; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; N.push([at(GEO(1.18,.08,1.1),HPX+Math.sin(t)*(HPR+.55),HPY-.05,HPZ+Math.cos(t)*(HPR+.55),.28,t,0),shade(i%4<2?[226,176,58]:[214,212,204],.15)]); } mesh(N);
    const S=[]; K.table(S,HPY-.5); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>{ S.push([bg([HPX+a,WH+.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.1,.1,4),STEEL[0]],[bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,WH+.6,HPZ+d],.1,.1,4),STEEL[0]]); }); mesh(S,m.beam);
    const R=[]; bb(R,LX0+.2,LX1-.2,HPY-.2,HPY+.05,LZ0-3.2,LZ0,[120,126,130]); [LX0+.2,LX1-.2].forEach(x=>{ [.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-3.2],[x,HPY+h,LZ0],.05,.05,4),YEL])); }); mesh(R);
    { const x=-14.0,z=-14.0; add(bg([x,WH+.3,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- lift and stair core: tallest mass, small slate roof, aerial ----------
  { const T=LH-1; block(LX0,LX1,LZ0,LZ1,WH-.5,T,m.slab); const FX=face('x',LX1), FZ=face('z',LZ1), c=(LZ0+LZ1)/2, W=[[c,WH+3.3]]; C.fenetres(FX,W,1.5,2.0,{warm:.5,k:.8}); pale(FX,LZ0,LZ1,WH-.4,T-.05,{holes:C.holes(W,1.5,2)}); pale(FZ,LX0,LX1,WH-.4,T-.05); pale(flip(face('x',LX0)),LZ0,LZ1,WH-.4,T-.05); pale(flip(face('z',LZ0)),LX0,LX1,WH-.4,T-.05); [[FX,LZ0,LZ1],[FZ,LX0,LX1]].forEach(([F,a,b])=>{ C.chaine(F,[a+.42,b-.42],WH-.3,T-.5,{w:.85,d:.3,h:.62}); C.cornice(F,a,b,T-.05,{h:.5,d:.35,brackets:0}); });
    C.seamroof(RF.core); const Fn=flip(face('z',LZ0)); Fn.bb(L,LX0+1,LX1-1,HPY,HPY+2.0,0,.3,C.PINE); const ax=(LX0+LX1)/2; add(bg([ax,LH+.9,c],[ax,LH+7,c],.09,.06,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,ax,LH+7.1,c); }

  // ---------- emergency wing: new white block with long glass bands, name board on the roof edge, ambulance canopy on the sunlit side ----------
  { block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1); K.wing();
    glaze(FX,EDOOR[0],EDOOR[1],.1,3.3,4,1,{warm:.45}); FX.bb(L,EDOOR[0]-.3,EDOOR[1]+.3,3.3,3.7,0,.4,WT); const y=flat(EX0,EX1,EZ0,EZ1,EH,{p:.8,o:.3}); trim(FX,EZ0,EZ1+.3,EH+.35,.42); trim(FZ,EX0,EX1+.3,EH+.35,.42);
    { const S=[]; for(let i=0;i<4;i++) bb(S,EX1-.75,EX1-.45,y,y+3.2,1.2+i*3.6-.13,1.2+i*3.6+.13,C.IRON[0]); mesh(S); C.hsign(face('x',EX1-.5),6.6,y+2.35,'HÔPITAL',{size:1.55,pad:.55}); }
    { const G=[]; for(let i=0;i<2;i++) for(let j=0;j<6;j++) bb(G,EX0+2+i*1.3,EX0+3.15+i*1.3,y,y+.5,1.4+j*1.25,2.5+j*1.25,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.8,EX0+4.8,y,y+.3,1.2,9.2,[150,152,150]); } unit(4.6,y,-3.4,2.4,1.2,2.6,2); unit(2.6,y,12,2.2,1.1,2.0);
    // canopy: slab on round columns, fascia with the plus sign, lamps under it
    { const c=[],nx=5,nz=9; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=EX1+i*(CX1-EX1)/nx,b=CZ0+j*(CZ1-CZ0)/nz; bb(c,a+.04,a+(CX1-EX1)/nx-.04,CH+.6,CH+.72,b+.04,b+(CZ1-CZ0)/nz-.04,shade(pick(WHT),.1)); if(!i) bb(c,EX1,CX1,CH+.72,CH+.84,b-.06,b+.06,C.ZINC[2]); } mesh(c);
      bx(EX1,CX1,CH,CH+.6,CZ0,CZ1,m.slab); const FC=face('x',CX1), Fz=face('z',CZ1); C.stringcourse(FC,CZ0-.1,CZ1+.3,CH+.45,{h:1.1,d:.3}); C.stringcourse(Fz,EX1,CX1+.3,CH+.45,{h:1.1,d:.3}); trim(FC,CZ0,CZ1,CH+.45,.45); plus(FC,(CZ0+CZ1)/2,CH+2.4,2.8,.0); bb(L,CX1-.15,CX1+.15,CH+.85,CH+1.05,(CZ0+CZ1)/2-.6,(CZ0+CZ1)/2+.6,DK);
      const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>{ for(let j=0;j<4;j++) P.push([at(cy(.35,.36,CH/4-.02,12),CX1-.6,(j+.5)*CH/4,z),shade(WT,.05)]); P.push([at(GEO(1.0,.3,1.0),CX1-.6,.15,z),C.STONE],[at(GEO(.95,.3,.95),CX1-.6,CH-.15,z),WT]); }); mesh(P);
      [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>bx(EX1+1,CX1-1.5,CH-.12,CH,z-.25,z+.25,m.lamp));
      const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([150,150,146],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,[226,222,208])); mesh(B); }
    // ambulance backed up to the doors: tall van body, short blunt nose, yellow stripe
    { const A=[],x=13.0,z=2.1,w=[236,236,230]; bb(A,-3.0,.3,.55,3.0,-1.15,1.15,w); bb(A,.3,1.1,.55,2.7,-1.12,1.12,w); bb(A,1.1,2.0,.55,1.65,-1.08,1.08,w); A.push([at(GEO(.12,1.2,2.0),1.22,2.1,0,0,0,.35),[84,128,140]]); bb(A,-3.05,2.02,1.2,1.55,-1.17,1.17,[236,190,40]); bb(A,-2.6,-1.7,1.75,2.6,1.16,1.2,[84,128,140]); bb(A,.4,1.0,1.6,2.4,1.13,1.17,[84,128,140]);
      for(let i=0;i<3;i++) bb(A,-3.0+i*1.1,-1.96+i*1.1,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,2.0,2.1,.8,1.1,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[1.2,-1.05],[1.2,1.05]],.5,.32); place(A,x,z,PI);
      { const a=[],b=[]; bb(a,-.6,.2,3.0,3.24,-.8,.8,[90,170,255]); bb(b,-.6,.2,3.0,3.24,-.8,.8,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }

  // ---------- entrance hall: three stone arches, glass and iron canopy, clock gable, slate roof ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const FZ=face('z',AZ1); K.hall(); C.seamroof(RF.hall); C.lucarne(RF.hall,'z+',-13.1,{t:.1,w:1.3,h:1.75}); C.lucarne(RF.hall,'z+',-2.9,{t:.1,w:1.3,h:1.75}); stairs(FZ,HCX-2.4,HCX+2.4,0,2,.3,.34); C.marquise(FZ,HCX-2.2,HCX+2.2,4.9,{d:1.1}); C.doors(FZ,HCX,1.7,2.7,{y0:.6}); [-10.35,-5.65].forEach(s=>lampAt(FZ,s,4.4)); C.downpipe(FZ,[AX1-.5],.1,AE-.8,{d:.45}); }

  // ---------- plant block: pale brick, louvres, green gate, chillers, one round brick stack and a slim flue ----------
  { block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1), [g0,g1]=K.gate; K.plantwall(PH-.05); shutter(FX,g0,g1,.1,4.4,[92,132,112]); FX.bb(L,g0-.3,g1+.3,4.4,4.75,0,.4,C.ST); [[g0-.3,g0],[g1,g1+.3]].forEach(([a,b])=>FX.bb(L,a,b,0,4.4,0,.34,C.ST)); glaze(FX,-8.4,-7.2,1.3,3.3,1,1,{fr:0});
    const y=flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); trim(FX,PZ0-.3,PZ1+.3,PH+.45,.4); C.cornice(FX,PZ0,PZ1,PH-.1,{h:.7,d:.42}); unit(2.8,y,-10.8,3.4,1.5,4.6,2); unit(6.8,y,-11.4,2.8,1.4,3.8,2); C.bstack(10.2,-13.0,25.5,1.0,{y0:y,band:0}); H.stack(8.0,-13.9,20.5,.35,{y0:y,band:0}); C.downpipe(FX,[-6.9],.1,PH-1.2,{d:.42}); lampAt(FX,-11.5,5.6);
    }

  // ---------- liquid oxygen tank in its fenced compound ----------
  { silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[230,234,234],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,[160,160,156]); T.push([at(cy(1.24,1.24,.5,14),OXX,5.6,OXZ),[70,130,176]]);
    for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]);
    for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); mesh(T); }

  mesh(L); mesh(Q,m.sign);
  { const P=[]; [[13.3,-14.6],[13.3,-13.2]].forEach(([x,z])=>{ bb(P,x-.6,x+.6,0,.15,z-.6,z+.6,[176,140,90]); bb(P,x-.55,x+.55,.15,1.2,z-.55,z+.55,shade([214,206,186],.2)); }); drum(P,13.6,-6.2,BLU); mesh(P); }
  tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
},

// 1: podium slab, stone plinth, lift core starting, first columns, bricks and materials on site
build1(H){
  const {m,block,face,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, K=kit(H), {C,pale}=K;
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); 
  block(LX0,LX1,LZ0,LZ1,.6,4.6,m.slab); pale(face('x',LX1),LZ0,LZ1,.6,4.6); pale(face('z',LZ1),LX0,LX1,.6,4.6);
  const L=[]; for(let x=WX0+.6;x<=WX1-.5;x+=3.4) for(let z=WZ0+.6;z<=WZ1-.5;z+=3.6){ bb(L,x-.3,x+.3,.6,x<-8?3.8:2.2,z-.3,z+.3,shade(pick(CONC),.2)); [-.15,.15].forEach(o=>bb(L,x+o-.03,x+o+.03,x<-8?3.8:2.2,x<-8?4.6:3.2,z-.03,z+.03,[120,80,60])); }
  steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PH,{nx:4,nz:2,floors:3,upto:.3}); C.wall(face('z',EZ1),EX0,EX1,.02,1.0,'blanc'); block(EX0,EX1,EZ1-.5,EZ1,.3,.95,m.slab); C.wall(face('x',EX1),5,EZ1,.02,1.0,'blanc'); block(EX1-.5,EX1,5,EZ1,.3,.95,m.slab);
  for(let i=0;i<6;i++) bb(L,2,9,.4+(i>>1)*.4,.75+(i>>1)*.4,-4+(i%2)*.6,-3.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[11.6,-3],[11.6,0],[3,10]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,.56,z-1.1,z+1.1,[176,134,84]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-1+j*.68,x-.36+j*.68,.58+i*.4,.94+i*.4,z-1,z+1,shade(pick(PB),.16)); });
  [[EX0+.4,EZ1-1],[CX1-.3,EZ1-.4],[CX1-.3,EZ0+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(14.4,11.6);
},

// 2: ward frame up floor by floor, brick infill, rafters of the ward roof, podium frames, hall piers rising, tower crane
build2(H){
  const {m,block,face,CONC,siteboard,steelframe,scaffold,mesh,bb,shade,pick,lattice,add,cy,at}=H, K=kit(H), {C,pale}=K;
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); 
  const L=[]; for(let x=WX0+.4;x<=WX1-.3;x+=3.4) for(let z=WZ0+.4;z<=WZ1-.3;z+=3.6){ if(x>WX0+1&&x<WX1-1&&z>WZ0+1&&z<WZ1-1) continue; bb(L,x-.3,x+.3,.6,x<-8?FL[4]+1.2:FL[4],z-.3,z+.3,shade(pick(CONC),.15)); }
  [5,...FL.slice(0,4)].forEach(y=>{ for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,y-.35,y,WZ0+j*(WZ1-WZ0)/6+.03,WZ0+(j+1)*(WZ1-WZ0)/6-.03,shade([168,166,160],.1)); });
  for(let i=0;i<4;i++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,FL[4]-.35,FL[4],WZ0+.03,-4,shade([168,166,160],.1)); mesh(L);
  block(LX0,LX1,LZ0,LZ1,.6,FL[4]+2.4,m.slab); pale(face('x',LX1),LZ0,LZ1,FL[1],FL[4]+2.4); pale(face('z',LZ1),LX0,LX1,FL[1],FL[4]+2.4);
  // lower floors walled in: two storeys of pale brick with frames, one with bare openings above
  const FX=face('x',WX1), FZ=face('z',WZ1); block(WX1-.5,WX1-.02,WZ0,WZ1,.6,FL[3],m.slab); block(WX0,WX1,WZ1-.5,WZ1-.02,.6,FL[3],m.slab); K.ward(FX,WZ0,WZ1,WSX,WPX,EH,FL[2],{sign:0,trims:0}); K.ward(FZ,WX0,WX1,WSZ,WPZ,AE,FL[2],{sign:0,trims:0}); [[FX,WZ0,WZ1,WSX],[FZ,WX0,WX1,WSZ]].forEach(([F,a,b,S])=>{ const P=S.map(s=>[s,FL[2]+2.25]),k=[]; P.forEach(([s,y])=>F.bb(k,s-.8,s+.8,y-1.2,y+1.2,0,.05,[18,18,18])); mesh(k); pale(F,a,b,FL[2],FL[3],{holes:C.holes(P,1.6,2.4)}); pale(F,a,b,.6,F===FX?EH:AE); }); { const T=[]; for(let i=0;i<=4;i++) bb(T,WX0+.2+i*3.35-.02,WX0+.6+i*3.35,FL[3],WE,WZ1-.6,WZ1-.2,shade(C.WOOD[i%3],.1)); for(let i=0;i<=6;i++) bb(T,WX1-.6,WX1-.2,FL[3],WE,WZ0+.2+i*3.55,WZ0+.6+i*3.55,shade(C.WOOD[i%3],.1)); mesh(T); } C.roofframe({...K.RF.ward,deck:0,step:2});
  { const F=face('z',AZ1),e=[AX0,...HARC.flatMap(p=>[p[0]-HAW/2,p[0]+HAW/2]),AX1]; for(let i=0;i<e.length;i+=2) block(e[i],e[i+1],AZ1-.6,AZ1-.02,.2,3.9,m.slab); C.wall(F,AX0,AX1,.05,4,'refend',{h:.66,holes:HARC.map(p=>[p[0]-HAW/2,p[0]+HAW/2,0,9])}); } { const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>P.push([at(cy(.35,.35,CH,10),CX1-.6,CH/2+.4,z),WT])); for(let k=0;k<4;k++) bb(P,10.5,13.6,.4+k*.4,.76+k*.4,10.5,12.6,shade(pick(PB),.1)); mesh(P); }
  steelframe(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,EH,{nx:3,nz:4,floors:2}); steelframe(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PH,{nx:4,nz:2,floors:3}); block(PX1-.45,PX1-.02,PZ0,-13.7,.3,5,m.slab); block(PX1-.45,PX1-.02,-9.3,PZ1,.3,5,m.slab); block(PX1-.45,PX1-.02,PZ0,PZ1,4.7,5,m.slab); K.plantwall(5); block(PX0,PX1,PZ1-.45,PZ1-.02,.3,4.9,m.slab); block(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,4.9,5.2,m.deck);
  { const c=[],X=-13.6,Z=14.2,top=WH+9; lattice(c,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(c,[X,top+1,Z+1],[X,top+1,Z-21],[1,0,0],[0,1,0],.6,[222,160,38],.11); bb(c,X-1.2,X+1.2,0,.6,Z-1.2,Z+1.2,[140,138,130]); bb(c,X-1,X+1,top+.2,top+1.8,Z+.2,Z+1.7,[200,200,196]); bb(c,X-.5,X+.5,top-.4,top+1.2,Z-1.2,Z-.2,[222,160,38]);
    c.push([H.bg([X,top+.5,Z-14],[X,WH+2.5,Z-14],.06,.06,4),[40,40,40]]); for(let i=0;i<3;i++) bb(c,X-.9,X+.9,WH+1.2+i*.42,WH+1.58+i*.42,Z-14.8,Z-13.2,shade(pick(PB),.1)); mesh(c); add(cy(.24,.24,.4,8),m.team,X,top+1.95,Z+1); }
  scaffold(face('z',EZ1),EX0+.3,EX1-.3,EH-1); siteboard(14.4,11.6);
},

// 3: walls up, stone gables without their plus, slate half laid, helipad table without its deck, canopy frame, hall without its clock gable
build3(H){
  const {m,block,face,siteboard,scaffold,glaze,mesh,bb,bg,shade,pick,flat,trim,STEEL,CONC,unit,at,cy,GEO}=H, K=kit(H), {C,flip,pale,RF}=K, dark=(F,P,w,h)=>{ const k=[]; P.forEach(([s,y])=>F.bb(k,s-w/2,s+w/2,y-h/2,y+h/2,0,.06,[18,18,18])); mesh(k); };
  block(WX0,WX1,WZ0,WZ1,0,WE-.05,m.slab); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0));
  [[FX,WZ0,WZ1,WSX,WPX,EH],[FZ,WX0,WX1,WSZ,WPZ,AE],[BX,WZ0,WZ1,WSX,WPX,FL[0]-.1],[BZ,WX0,WX1,WSZ,WPZ,FL[0]-.1]].forEach(([F,a,b,S,Pl,y0],k)=>{ K.ward(F,a,b,S,Pl,y0,WE-.05,{sign:k<2?1:0,warm:0}); if(k>1) pale(F,a,b,.05,FL[0]-.1); }); K.gable(FX,GZ,PH,{glass:0,pl:0}); K.gable(FZ,GX,AE,{glass:0,pl:0});
  C.roofframe({...RF.ward,deck:0,part:(id,u,v)=>id==='x-'||id==='z-'||(id==='z+'&&u>.5)}); { const D=[]; for(let i=0;i<6;i++) for(let j=0;j<9;j++) bb(D,WX0+.6+i*2.13+.03,WX0+.6+(i+1)*2.13-.03,WH-.1,WH+.1,WZ0+.6+j*2.31+.03,WZ0+.6+(j+1)*2.31-.03,shade([168,166,160],.12)); K.table(D,HPY-.5,{legs:4}); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>D.push([bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.16,.16,4),STEEL[0]])); mesh(D); }
  scaffold(FZ,WX0+.4,WX1-.4,WH-1.4); block(LX0,LX1,LZ0,LZ1,WE,LH-1,m.slab); pale(face('x',LX1),LZ0,LZ1,WH-1,LH-1); pale(face('z',LZ1),LX0,LX1,WH-1,LH-1); C.roofframe(RF.core);
  // emergency wing rendered, windows in above, dark openings below, canopy columns and frame
  block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); K.wing({glass:0}); face('x',EX1).bx(EDOOR[0]-.3,EDOOR[1]+.3,.05,3.6,0,.06,m.black); flat(EX0,EX1,EZ0,EZ1,EH,{p:.8,o:.3});
  { const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>P.push([at(cy(.35,.35,CH,10),CX1-.6,CH/2,z),WT])); [[EX1,CX1,CZ0,CZ0+.3],[EX1,CX1,CZ1-.3,CZ1],[EX1,CX1,1.25,1.55],[CX1-.8,CX1-.4,CZ0,CZ1]].forEach(([a,b,c,d])=>bb(P,a,b,CH,CH+.5,c,d,STEEL[0])); block(EX1,CX1,EZ0+1,CZ1,0,.12,m.slab); mesh(P); }
  block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); K.plantwall(PH-.05); { const F=face('x',PX1); F.bx(...K.gate,.05,4.4,0,.06,m.black); F.bx(-8.4,-7.2,1.3,3.3,0,.06,m.black); } flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); unit(2.8,PH+.12,-10.8,3.4,1.5,4.6,2);
  // entrance hall in stone with open arches, rafters on
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); K.hall({glass:0,top:0}); C.roofframe({...RF.hall,deck:0});
  siteboard(14.4,11.6,0);
},

// 1: hit: ward torn open from the top, helipad deck with its H tipped off its table, canopy down on the bay, porch broken, banded stack snapped
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,GEO}=H, K=kit(H), {C,flip,RF}=K, o={kind:'brick',cols:[...C.burn(PB),[150,130,98],[128,110,84]],t:.6}, L=[];
  scorch(-15.6,15.6,-15.6,15.6); block(WX0+.7,WX1-.7,WZ0+.7,WZ1-.7,0,9,m.dark);
  const hx=s=>s<-8?28-Math.abs(s+12)*.8:s<0?19+(s+8)*.4:14-s*.5, hz=s=>s<-9?26:16+Math.abs(s+5)*.7;
  // white window frames round black holes, and what is left of the pilasters
  const front=(F,S,Pl,hf,y0)=>{ const P=[]; FL.forEach(y=>S.forEach(s=>{ if(y>y0-1&&hf(s)>y+4.6) P.push([s,y+2.25]); })); const B=[],W=[],q=()=>shade([186,184,172],.2); P.forEach(([s,y])=>{ F.bb(B,s-.9,s+.9,y-1.25,y+1.25,-.62,-.5,[14,13,12]); [-1,1].forEach(e=>F.bb(W,s+e*1.0-.13,s+e*1.0+.13,y-1.35,y+1.35,.05,.4,q())); F.bb(W,s-1.2,s+1.2,y+1.25,y+1.5,.05,.44,q()); F.bb(W,s-1.2,s+1.2,y-1.5,y-1.25,.05,.46,q()); }); if(B.length){ mesh(B); mesh(W); } Pl.forEach(s=>{ const h=hf(s)-2.2; if(h>y0+3) C.chaine(F,[s],y0+.3,h,{w:1.0,d:.44,h:.74,q:[166,156,134]}); }); return C.holes(P,1.6,2.4); };
  { const FX=face('x',WX1), FZ=face('z',WZ1); C.brokenwall(FX,WZ0,WZ1,hx,{...o,holes:front(FX,WSX,WPX,hx,EH)}); C.brokenwall(FZ,WX0,WX1,hz,{...o,holes:front(FZ,WSZ,WPZ,hz,AE)}); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>27-Math.abs(s+4)*.5,o); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>29-Math.abs(s+8)*.6,o); }
  [FL[0],FL[1],FL[2]].forEach((y,k)=>bb(L,WX0+.4,WX1-.6-k*2,y-.35,y,WZ0+.4,WZ1-.6-k*3,shade([90,86,82],.2))); for(let i=0;i<5;i++) L.push([bg([WX0+1+i*2.6,FL[2],WZ0+1],[WX0+2+i*2.6,FL[3]+1.5,WZ0+2+i*.7],.18,.18,4),[84,70,62]]);
  [[-4.2,-4.2],[-4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,FL[2]-.2,HPZ+b],[HPX+a+.6,HPY-2.6,HPZ+b],.22,.22,6),[70,72,74]]));
  { const g=H.group(HPX+1.6,24.5,HPZ+1); g.rotation.set(.18,0,-.62); K.deckB(g,{burnt:1}); }
  // emergency wing ragged, canopy fallen on one side, two red letters fallen against the wall, burnt ambulance shell
  block(EX0,EX1,EZ0,EZ1,0,.5,m.slab); const wo={kind:'blanc',t:.6}, FE=face('x',EX1), FG=face('z',EZ1), eh=[[-6,-.8,1.6,3.8],[5.1,EZ1-.6,1.6,3.8],[-6,EZ1-.6,5.9,8.2],[EDOOR[0],EDOOR[1],0,3.6]], gh=[[EX0+.6,EX1-.6,1.6,3.8]]; C.brokenwall(FE,EZ0,EZ1,s=>s<0?7.5:s<5?3:8.9-Math.abs(s-11)*.5,{...wo,holes:eh}); C.brokenwall(FG,EX0,EX1,s=>7-Math.abs(s-4)*.5,{...wo,holes:gh}); C.brokenwall(face('x',EX0+.6),WZ1,EZ1,s=>8.2,o);
  C.hsign(H.face('x',EX1+.35),10.9,2.0,'HÔPI',{size:1.5,pad:.3,bg:[26,52,40],q:[150,144,128],frame:[120,114,100]}); C.brokenroof({...RF.ward,x0:WX0,x1:-9.4,z0:WZ0,z1:-8.4,y:WE-1.4,keep:.65,drop:7});
  { const c=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) if((i*7+j*3)%11) c.push([at(GEO(1.25,.45,2.2),EX1+.8+i*1.2*Math.cos(.62),3.6-i*1.2*Math.sin(.62)+H.J(.3),CZ0+1.1+j*2.25,H.J(.2),H.J(.2),-.62),shade(pick([[120,118,114],[96,94,90],[140,138,132]]),.2)]); c.push([at(cy(.35,.35,3.4,10),CX1-.6,1.7,CZ0+.6),[200,200,190]]); c.push([at(cy(.35,.35,5.2,10),CX1-1.6,.4,(CZ0+CZ1)/2,0,0,1.45),[180,180,172]]);
    bb(c,10.6,15.6,.4,2.6,1,3.2,[60,58,56]); bb(c,9.6,10.6,.4,1.6,1.1,3.1,[48,46,44]); mesh(c); }
  // boiler house shell, stack snapped halfway with its top on the ground
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); C.brokenwall(face('x',PX1),PZ0,PZ1,s=>s<-11?11:7,{...o,holes:[[...K.gate,0,4.4]]}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>9-Math.abs(s-5)*.6,o); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>11,o); C.bstack(10.2,-13.0,17.5,1.0,{part:'broken'});
  { for(let i=0;i<5;i++) L.push([bg([12.9,.9,-13+i*1.3],[13.1,.9,-11.75+i*1.3],.78,.78,12),shade(i%3===2?[176,166,142]:[142,88,64],.2)]); }
  // entrance hall and porch: two columns stand, the pediment lies on the steps
  block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); C.brokenwall(face('z',AZ1),AX0,AX1,s=>s>-11.5&&s<-4.5?8.2-Math.abs(s+9)*.6:6-Math.abs(s+12)*.25,{kind:'refend',holes:C.archholes(HARC,HAW,HAH)}); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>5.5,{kind:'refend'}); C.brokenroof({...RF.hall,y:AE-1.3,keep:.4,drop:4}); C.horloge(face('x',EX1+.5),6.6,1.75,1.4,{q:[150,142,124]}); C.tilefall(WX0+1,WX1-1,WZ0+1,WZ1-1,60,'slate',9);
  H.silo(OXX,OXZ,1.15,5.2,{y0:0,q:[120,118,114],rows:3,n:14,dome:0}); trim(face('z',WZ1),WX0+.2,WX0+5.4,21.6,.3);
  rubble(WX0+.7,WX1-.7,WZ0+.7,WZ1-.7,13,170,{ember:.1}); rubble(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,3.2,110,{ember:.08}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,3,80,{cols:[...C.burn(PB),...BURNT]}); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,1.6,60); mesh(L);
},

// 2: low heap; the helipad disc with its H lies on top, the green plus board, the arch stumps in the rubble
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bg,at,GEO,shade,BURNT}=H, K=kit(H), {C}=K, o={kind:'brick',cols:[...C.burn(PB),[150,130,98]]}, HP=[...C.burn(PB),[196,170,124],[198,190,170],[70,78,90],[120,126,130],[84,80,76]];
  scorch(-15.6,15.6,-15.6,15.6); block(WX0,WX1,WZ0,WZ1,0,.3,m.rub); block(EX0,EX1,EZ0,EZ1,0,.2,m.rub); block(PX0,PX1,PZ0,PZ1,0,.2,m.rub); block(AX0,AX1,AZ0,AZ1,0,.2,m.rub);
  C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>5.2-Math.abs(s+4)*.15,o); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>5.6,o); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>3.2,o); C.brokenwall(face('x',EX1),EZ0,EZ1,s=>1.6,{...o,rough:.8}); C.brokenwall(face('z',EZ1),EX0,EX1,s=>1.4,{...o,rough:.8});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,5.8,360,{cols:HP}); rubble(EX0,15.2,EZ0,EZ1,2.4,200,{cols:HP}); rubble(PX0,PX1,PZ0,PZ1,2.2,130,{cols:[...C.burn(PB),...BURNT]}); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,1.4,90,{cols:HP}); C.tilefall(WX0+2,WX1-1,WZ0+2,WZ1-2,80,'slate',4.4); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.8+Math.sin(s*1.6)*.7,{kind:'refend',holes:HARC.map(p=>[p[0]-1.2,p[0]+1.2,0,5])});
  { const g=H.group(HPX+.5,4.6,HPZ+1.5); g.rotation.set(.12,0,-.22); K.deckB(g,{k:.92,burnt:1}); }
  { const L=[]; L.push([at(GEO(.3,4,4),8,2.2,9,0,.3,.5),[226,228,220]],[at(GEO(.34,.9,3.2),8.1,2.28,9.05,0,.3,.5),GREEN],[at(GEO(.34,3.2,.9),8.1,2.28,9.05,0,.3,.5),GREEN]);  for(let i=0;i<4;i++) L.push([bg([12.9,.8,-13+i*1.3],[13.1,.8,-11.75+i*1.3],.75,.75,12),shade(i%3===2?[176,166,142]:[142,88,64],.2)]); mesh(L); }
}});
}
