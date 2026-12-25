// Russian hospital (ru-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall ward block with the raised helipad on its roof and
// the lift core beside it, the low emergency wing with the ambulance canopy on the sunlit side, the entrance hall on the shaded front, the
// plant block with its flue, the liquid oxygen tank, and the plain green plus on a white board (never a red cross, as in the US building).
// Russian: a mint-green rendered city hospital with white giant pilasters, cornices and window frames, a grey sheet-metal eave, a white
// columned porch with a pediment, БОЛЬНИЦА in red letters along the roof edge, the letter В on the helipad, a brick boiler house with a
// banded stack, and a high-roofed ambulance with a red stripe.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31;                 // ward block
const FL=[10,14.2,18.4,22.6,26.8];                             // ward floor levels above the podium
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10;                  // emergency wing
const CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.6;                     // ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                // plant block
const AX0=-15, AX1=-1, AZ0=7, AZ1=12.6, AH=9;                    // entrance hall
const PZ=15.0, PCX=[-11.9,-9.3,-6.7,-4.1];                       // porch: front line and columns
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.8;                 // helipad: centre, radius, deck height
const LX0=-5.4, LX1=-1.2, LZ0=2.6, LZ1=6.8, LH=WH+6.2;         // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                     // liquid oxygen tank
const WSX=[0,1,2,3,4,5].map(i=>-12.85+i*3.6), WPX=[-14.45,-7.45,-.25,6.45];      // ward windows and pilasters on the sunlit face
const WSZ=[-12.9,-9.4,-6.0,-2.7], WPZ=[-14.45,-7.7,-1.45];                              // and on the shaded face
const EDOOR=[0,4.2], EW=[-4.6,-1.9,6.6,9.4,12.2,14.0], EU=[-4.6,-1.9,.8,3.6,6.6,9.4,12.2];          // emergency wing: doors, windows below and above
const roofs=C=>{ const g={cols:C.GREY}; return {
  ward:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WH,h:.95,run:.95,over:.5,kind:'skirt',snow:0,th:1.6,s:.8,...g},
  wing:{x0:EX0,x1:EX1,z0:EZ0,z1:EZ1,y:EH,h:1.0,run:1.0,over:.55,kind:'skirt',snow:0,th:1.6,s:.8,...g},
  hall:{x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AH,h:.9,run:.9,over:.4,kind:'skirt',snow:0,th:1.6,s:.8,...g},
  core:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LH,h:1.1,over:.5,kind:'hip',ins:2.4,tw:.7,th:1.6,s:.6,band:1,snow:0,...g} }; };

const MINT=[[150,198,172],[142,189,163],[160,207,182],[135,182,156]];
const GREEN=[46,156,98], WT=[236,236,228], DK=[52,60,66], LT=[255,226,160], RED2=[206,46,36], IRONQ=[[112,120,126],[101,109,115]];

const kit=H=>{
  const C=RU(H), {THREE,m,PI,mesh,face,shade,pick,bb,bg,at,cy,GEO,add,block,STEEL,YEL}=H, flip=C.flip;
  const plus=(F,c,y,s,d=.3)=>{ const L=[],G=[]; F.bb(L,c-s/2,c+s/2,y-s/2,y+s/2,d,d+.2,WT); F.bb(L,c-s/2-.18,c+s/2+.18,y-s/2-.18,y+s/2+.18,d-.05,d+.12,[128,142,136]); mesh(L); const a=s*.17,b=s*.4; F.bb(G,c-a,c+a,y-b,y+b,d+.2,d+.34,GREEN); F.bb(G,c-b,c+b,y-a,y+a,d+.2,d+.34,GREEN); mesh(G,m.sign); };
  const mint=(F,a,b,y0,y1,o={})=>C.wall(F,a+.02,b-.02,y0,y1,'white',{cols:MINT,...o});
  // one front of the ward block from y0 up to y1: a window under every pilaster bay on each floor, bays 0 and 1 of the top two floors left for the sign
  const ward=(F,a,b,S,Pl,y0,y1,{sign=1,glass=1,warm=.16,trims=1}={})=>{ const P=[]; FL.forEach((y,k)=>{ if(y<y0-.6||y+3.6>y1) return; S.forEach((s,i)=>{ if(sign&&k>2&&i<2) return; P.push([s,y+2.25]); }); });
    const lo=P.filter(p=>p[1]<FL[3]),hi=P.filter(p=>p[1]>=FL[3]); if(lo.length) C.windows(F,lo,1.6,2.4,{style:'plain',ny:3,warm:glass?warm:0}); if(hi.length) C.windows(F,hi,1.6,2.4,{style:'plain',ny:3,warm:glass?warm:0}); mint(F,a,b,y0,y1,{holes:C.holes(P,1.6,2.4)});
    if(trims){ C.pilasters(F,sign?Pl.slice(1):Pl,y0+.1,WH-1.0,{w:.85,d:.42}); if(sign) C.pilasters(F,[Pl[0]],y0+.1,FL[3]-.1,{w:.85,d:.42,cap:0}); C.stringcourse(F,a,b,FL[3]-.05,{h:.36,d:.36}); C.cornice(F,a,b,WH,{h:1.1,d:.45,bs:1.0}); } };
  // round concrete deck with ring, the letter В (for "вертолёт") turned to the camera, rim lights
  const deckB=(grp,{k=1,burnt=0,n=20}={})=>{ const D=[],M=[],put=g=>g, wq=burnt?[206,206,200]:[242,243,238]; for(let j=0;j<3;j++) for(let i=0;i<n;i++){ if(burnt&&i>n-4) continue; const t0=i/n*2*PI,r1=(j+1)*HPR*k/3-.05; D.push([new THREE.CylinderGeometry(r1,r1,.22+(2-j)*.012,2,1,false,t0+.01,2*PI/n-.02),shade(burnt?[82,85,86]:[98,106,110],.2)]); }
    for(let i=0;i<24;i++){ if(burnt&&i>20) continue; const t=(i+.5)/24*2*PI; M.push([at(GEO(1.3,.06,.36),Math.sin(t)*(HPR*k-1.25),.15,Math.cos(t)*(HPR*k-1.25),0,t,0),wq]); }
    // strokes in a frame turned 45 degrees: u to the right on screen, v up
    const q=Math.SQRT1_2, st=(u0,v0,u1,v1,w=.56)=>{ const l=Math.hypot(u1-u0,v1-v0)+w*.8,u=(u0+u1)/2,v=(v0+v1)/2,an=Math.atan2(v1-v0,u1-u0); M.push([at(GEO(l,.06,w),(u-v)*q,.17,(-u-v)*q,0,PI/4+an,0),wq]); };
    st(-1.35,-2.3,-1.35,2.3); st(-1.35,2.3,.55,2.3); st(-1.35,.1,.6,.1); st(-1.35,-2.3,.75,-2.3); st(.55,2.3,1.15,1.7); st(1.15,1.7,1.15,.7); st(1.15,.7,.6,.1); st(.6,.1,1.45,-.6); st(1.45,-.6,1.45,-1.6); st(1.45,-1.6,.75,-2.3);
    add(H.merge(D),m.any,0,0,0,grp); add(H.merge(M),m.sign,0,0,0,grp); };
  const table=(L,y1,{legs=8}={})=>{ [[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.0],[0,5.0],[-5.0,0],[5.0,0]].slice(0,legs).forEach(([a,b])=>L.push([bg([HPX+a,WH-.1,HPZ+b],[HPX+a,y1,HPZ+b],.22,.22,6),STEEL[1]])); };
  // round porch columns, h drums each out of 6
  const columns=(k=[6,6,6,6],q=WT)=>{ const L=[],dh=(AH-2.3-.9)/6; PCX.forEach((x,i)=>{ bb(L,x-.62,x+.62,.6,.9,PZ-1.35,PZ-.1,C.STONE); for(let j=0;j<k[i];j++) L.push([at(cy(.44-j*.012,.455-j*.012,dh-.03,14),x,.9+(j+.5)*dh,PZ-.72),shade(q,.06)]); if(k[i]===6) bb(L,x-.6,x+.6,AH-2.3,AH-1.95,PZ-1.3,PZ-.12,q); }); mesh(L); };
  const louv=(F,a,b,y0,y1)=>{ const L=[]; F.bx(a,b,y0,y1,0,.08,m.black); for(let y=y0+.1;y<y1-.1;y+=.32) F.bb(L,a+.05,b-.05,y,y+.16,.06,.3,[132,140,144]); [[a-.25,a],[b,b+.25]].forEach(([p,q])=>F.bb(L,p,q,y0-.2,y1+.2,0,.34,C.PALEBRICK[0])); mesh(L); };
  const LV={x:[-14.2,-7.4],z:[1,10.6],y:[8.2,11.8]}, gate=[-13.4,-9.6];
  const plantwall=(y1,o={})=>{ const FX=face('x',PX1),FZ=face('z',PZ1),b=[5.2,12.9].filter(v=>v<y1),h=y1>12; if(h){ louv(FX,...LV.x,...LV.y); louv(FZ,...LV.z,...LV.y); }
    C.brick(FX,PZ0+.02,PZ1-.02,.05,y1,{bands:b,holes:[[gate[0]-.3,gate[1]+.3,0,4.7],[-8.5,-7.1,1.2,3.4],[LV.x[0]-.2,LV.x[1]+.2,LV.y[0]-.2,LV.y[1]+.2]]}); C.brick(FZ,PX0+.02,PX1-.02,.05,y1,{bands:b,holes:[[LV.z[0]-.2,LV.z[1]+.2,LV.y[0]-.2,LV.y[1]+.2]]}); C.brick(flip(face('z',PZ0)),PX0,PX1,.05,y1,{bands:b}); };
  return {C,flip,plus,mint,ward,deckB,table,columns,louv,plantwall,gate,RF:roofs(C)}; };

registerBuilding({ id:'ru-hospital', name:'Russian Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,flat,silo,YEL,BLU,drum,tufts,wheels,place,stairs}=H;
  const K=kit(H), {C,flip,plus,mint,RF}=K, L=[], Q=[];   // trims and lamps, merged at the end
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block: mint render, white giant pilasters, a framed window in every bay ----------
  { block(WX0,WX1,WZ0,WZ1,0,WH,m.slab); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0));
    K.ward(FX,WZ0,WZ1,WSX,WPX,EH,WH-.05); K.ward(FZ,WX0,WX1,WSZ,WPZ,AH,WH-.05);
    [[BX,WZ0,WZ1,WSX,WPX],[BZ,WX0,WX1,WSZ,WPZ]].forEach(([F,a,b,S,Pl])=>{ K.ward(F,a,b,S,Pl,FL[0]-.1,WH-.05,{sign:0}); const P=C.grid(S,[3.4,7.6]); C.windows(F,P,1.6,2.3,{style:'plain',warm:.1}); C.rustic(F,a,b,.02,1.2,{h:.6}); mint(F,a,b,1.2,FL[0]-.1,{holes:C.holes(P,1.6,2.3)}); });
    plus(FX,WZ0+3.75,27.0,5.8); plus(FZ,WX0+3.75,27.0,5.8);
    const y=C.seamroof(RF.ward).top; unit(-12.6,y-.02,-12.4,2.6,1.2,2.6,2); unit(-3.4,y-.02,-12.6,2.0,1.2,2.2); C.downpipe(FX,[-7.45],EH+1.2,WH-1.4,{d:.62}); }

  // ---------- helipad: raised round deck on a steel table above the ward roof ----------
  { add(cy(HPR+.15,HPR+.15,.5,32),m.dark,HPX,HPY-.32,HPZ); K.deckB(H.group(HPX,HPY,HPZ));
    for(let i=0;i<16;i++){ const t=i/16*2*PI; add(new THREE.SphereGeometry(.16,6,4),m.lamp,HPX+Math.sin(t)*(HPR+.1),HPY+.2,HPZ+Math.cos(t)*(HPR+.1)).name='padLamp'+(i%4); }
    const N=[]; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; N.push([at(GEO(1.18,.08,1.1),HPX+Math.sin(t)*(HPR+.55),HPY-.05,HPZ+Math.cos(t)*(HPR+.55),.28,t,0),shade(i%4<2?[176,60,46]:[206,204,196],.15)]); } mesh(N);
    const S=[]; K.table(S,HPY-.5); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>{ S.push([bg([HPX+a,WH+.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.1,.1,4),STEEL[0]],[bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,WH+.6,HPZ+d],.1,.1,4),STEEL[0]]); }); mesh(S,m.beam);
    const R=[]; bb(R,LX0+.2,LX1-.2,HPY-.2,HPY+.05,LZ0-3.2,LZ0,[120,126,130]); [LX0+.2,LX1-.2].forEach(x=>{ [.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-3.2],[x,HPY+h,LZ0],.05,.05,4),YEL])); }); mesh(R);
    { const x=-14.0,z=-14.0; add(bg([x,WH+.3,z],[x,WH+7,z],.08,.08,6),m.steel); const W=[]; for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- lift and stair core: tallest mass, small hipped tin roof, aerial ----------
  { block(LX0,LX1,LZ0,LZ1,WH,LH,m.slab); const FX=face('x',LX1), FZ=face('z',LZ1), c=(LZ0+LZ1)/2, W=[[c,WH+3.9]]; C.windows(FX,W,1.7,1.7,{style:'class',warm:.5}); mint(FX,LZ0,LZ1,WH+.3,LH-.05,{holes:C.holes(W,1.7,1.7)}); mint(FZ,LX0,LX1,WH+.3,LH-.05); mint(flip(face('x',LX0)),LZ0,LZ1,WH+.3,LH-.05); mint(flip(face('z',LZ0)),LX0,LX1,WH+.3,LH-.05); [[FX,LZ0,LZ1],[FZ,LX0,LX1]].forEach(([F,a,b])=>{ C.pilasters(F,[a+.35,b-.35],WH+.5,LH-.6,{w:.6,d:.24}); C.cornice(F,a,b,LH,{h:.7,d:.4,bs:.8}); });
    C.seamroof(RF.core); const Fn=flip(face('z',LZ0)); Fn.bb(L,LX0+1,LX1-1,HPY,HPY+2.3,0,.3,[44,98,150]); const ax=(LX0+LX1)/2; add(bg([ax,LH+.9,c],[ax,LH+7,c],.09,.06,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,ax,LH+7.1,c); }

  // ---------- emergency wing: low mint block with white pilasters, name on the roof edge, ambulance canopy on the sunlit side ----------
  { block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); const FX=face('x',EX1), FZ=face('z',EZ1);
    glaze(FX,EDOOR[0],EDOOR[1],.1,3.3,4,1,{warm:.45}); FX.bb(L,EDOOR[0]-.3,EDOOR[1]+.3,3.3,3.7,0,.4,WT);
    const lo=EW.slice(0,5).map(s=>[s,2.75]), up=EU.map(s=>[s,7.0]), dh=[EDOOR[0]-.3,EDOOR[1]+.3,0,3.7]; C.windows(FX,lo,1.7,2.2,{style:'plain',warm:.25}); C.windows(FX,up,1.7,2.1,{style:'class',warm:.18}); C.rustic(FX,EZ0,EZ1,.02,1.0,{h:.5,holes:[dh]}); mint(FX,EZ0,EZ1,1.0,EH-.05,{holes:[dh,...C.holes(lo,1.7,2.2),...C.holes(up,1.7,2.1)]});
    const Z=C.grid([1.4,4.2,7.0],[2.75]), Zu=C.grid([1.4,4.2,7.0],[7.0]); C.windows(FZ,Z,1.7,2.2,{style:'plain',warm:.2}); C.windows(FZ,Zu,1.7,2.1,{style:'class',warm:.2}); C.rustic(FZ,EX0,EX1,.02,1.0,{h:.5}); mint(FZ,EX0,EX1,1.0,EH-.05,{holes:[...C.holes(Z,1.7,2.2),...C.holes(Zu,1.7,2.1)]});
    C.stringcourse(FX,EZ0,EZ1,4.95,{h:.38,d:.45}); C.stringcourse(FZ,EX0,EX1,4.95,{h:.38,d:.45}); C.pilasters(FX,[-3.25,5.1,8.0,10.8,14.55],5.15,EH-.85,{w:.7,d:.34}); C.pilasters(FZ,[-.5,2.8,5.6,8.55],5.15,EH-.85,{w:.7,d:.34}); C.cornice(FX,EZ0,EZ1,EH,{h:.9,d:.5,bs:1}); C.cornice(FZ,EX0,EX1,EH,{h:.9,d:.5,bs:1});
    const y=C.seamroof(RF.wing).top; C.roofsign(FX,4.6,y,'БОЛЬНИЦА',{size:2.5,foot:.5,back:.95,q:RED2}); C.downpipe(FZ,[8.0],.1,EH-1,{d:.5});
    { const G=[]; for(let i=0;i<2;i++) for(let j=0;j<6;j++) bb(G,EX0+2+i*1.3,EX0+3.15+i*1.3,y,y+.5,1.4+j*1.25,2.5+j*1.25,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.8,EX0+4.8,y,y+.3,1.2,9.2,[150,152,150]); } unit(4.6,y,-3.4,2.4,1.2,2.6,2); unit(3.6,y,12,2.2,1.1,2.0);
    // canopy: slab on round columns, fascia with the plus sign, lamps under it
    { const c=[],nx=5,nz=9; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=EX1+i*(CX1-EX1)/nx,b=CZ0+j*(CZ1-CZ0)/nz; bb(c,a+.04,a+(CX1-EX1)/nx-.04,CH+.6,CH+.72,b+.04,b+(CZ1-CZ0)/nz-.04,shade(pick(C.GREY),.14)); if(!i) bb(c,EX1,CX1,CH+.72,CH+.84,b-.06,b+.06,C.GREY[2]); } mesh(c);
      bx(EX1,CX1,CH,CH+.6,CZ0,CZ1,m.slab); const FC=face('x',CX1), Fz=face('z',CZ1); C.stringcourse(FC,CZ0-.1,CZ1+.3,CH+.45,{h:1.1,d:.3}); C.stringcourse(Fz,EX1,CX1+.3,CH+.45,{h:1.1,d:.3}); trim(FC,CZ0,CZ1,CH+.45,.45); plus(FC,(CZ0+CZ1)/2,CH+2.4,2.8,.0); bb(L,CX1-.15,CX1+.15,CH+.85,CH+1.05,(CZ0+CZ1)/2-.6,(CZ0+CZ1)/2+.6,DK);
      const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>{ for(let j=0;j<4;j++) P.push([at(cy(.35,.36,CH/4-.02,12),CX1-.6,(j+.5)*CH/4,z),shade(WT,.05)]); P.push([at(GEO(1.0,.3,1.0),CX1-.6,.15,z),C.STONE],[at(GEO(.95,.3,.95),CX1-.6,CH-.15,z),WT]); }); mesh(P);
      [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>bx(EX1+1,CX1-1.5,CH-.12,CH,z-.25,z+.25,m.lamp));
      const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([150,150,146],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,[226,222,208])); mesh(B); }
    // ambulance backed up to the doors: tall van body, short blunt nose, red stripe
    { const A=[],x=13.0,z=2.1,w=[236,236,230]; bb(A,-3.0,.3,.55,3.0,-1.15,1.15,w); bb(A,.3,1.1,.55,2.7,-1.12,1.12,w); bb(A,1.1,2.0,.55,1.65,-1.08,1.08,w); A.push([at(GEO(.12,1.2,2.0),1.22,2.1,0,0,0,.35),[84,128,140]]); bb(A,-3.05,2.02,1.2,1.55,-1.17,1.17,[200,44,36]); bb(A,-2.6,-1.7,1.75,2.6,1.16,1.2,[84,128,140]); bb(A,.4,1.0,1.6,2.4,1.13,1.17,[84,128,140]);
      for(let i=0;i<3;i++) bb(A,-3.0+i*1.1,-1.96+i*1.1,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,2.0,2.1,.8,1.1,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[1.2,-1.05],[1.2,1.05]],.5,.32); place(A,x,z,PI);
      { const a=[],b=[]; bb(a,-.6,.2,3.0,3.24,-.8,.8,[90,170,255]); bb(b,-.6,.2,3.0,3.24,-.8,.8,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } } }

  // ---------- entrance hall: tall arched windows, a white four-column porch with a pediment on the shaded side ----------
  { block(AX0,AX1,AZ0,AZ1,0,AH,m.slab); const FZ=face('z',AZ1), BX=flip(face('x',AX0)), P=[[-13.6,1.6],[-2.4,1.6]], D=[-9.3,-6.7].map(x=>[x+0,.65]), all=[[-8,.65]];
    C.archwins(FZ,P,1.7,5.6,{cols:MINT,ring:[WT],q:WT,warm:.3,nx:2,ny:4}); C.archwins(FZ,[[-10.9,.65],[-5.1,.65]],1.7,5.4,{cols:MINT,ring:[WT],q:WT,warm:.4,nx:2,ny:4,sill:0}); C.archwins(FZ,all,2.4,5.8,{cols:MINT,ring:[WT],q:WT,warm:.4,nx:3,ny:4,sill:0});
    const hs=[...C.archholes(P,1.7,5.6),...C.archholes([[-10.9,.65],[-5.1,.65]],1.7,5.4),...C.archholes(all,2.4,5.8)]; C.rustic(FZ,AX0,AX1,.02,1.0,{h:.5,holes:hs}); mint(FZ,AX0,AX1,1.0,AH-.05,{holes:hs}); C.doors(FZ,-8,1.9,2.9,{y0:.65,q:C.DOOR}); C.rustic(BX,AZ0,AZ1,.02,1.0,{h:.5}); mint(BX,AZ0,AZ1,1.0,AH-.05); C.cornice(FZ,AX0,AX1,AH,{h:.8,d:.4,bs:1}); C.pilasters(FZ,[AX0+.45,-12.35,-3.65,AX1-.5],1.0,AH-.8,{w:.6,d:.26});
    C.seamroof(RF.hall); const x0=-12.8,x1=-3.2; block(x0,x1,AZ1,PZ,0,.6,m.slab); stairs(FZ,x0+.4,x1-.4,PZ-AZ1,2,.3,.35); K.columns(); block(x0+.1,x1-.1,AZ1,PZ-.1,AH-1.95,AH-.9,m.slab); const G=face('z',PZ-.1); C.wall(G,x0+.1,x1-.1,AH-1.95,AH-.9,'white',{tw:1.3,th:.6}); [face('x',x1-.1),flip(face('x',x0+.1))].forEach(F=>C.wall(F,AZ1,PZ-.1,AH-1.95,AH-.9,'white',{tw:1.2,th:.6})); C.pediment(G,x0-.1,x1+.1,AH-.9,2.0,{d:.4,cols:MINT});
    { const cx=(x0+x1)/2,z0=AZ1-1.2,z1=PZ+.3,y=AH-.75; [[x1+.35,1],[x0-.35,-1]].forEach(([e])=>{ const A=[e,y,z1],B=[e,y,z0],Ct=[cx,y+2.2,z0],Dt=[cx,y+2.2,z1]; C.seamroof(e>cx?{kind:'lean',A,B,C:Ct,D:Dt,cols:C.GREY,band:0,snow:0,s:.5,th:2}:{kind:'lean',A:B,B:A,C:Dt,D:Ct,cols:C.GREY,band:0,snow:0,s:.5,th:2}); }); H.extrude([[x0,AH-.9],[x1,AH-.9],[cx,AH+1.0]],PZ-AZ1+.6,m.slab,(PZ+AZ1)/2-.45,H.root,0); }
    bb(Q,-8.4,-7.6,AH-2.25,AH-1.97,13.4,14.0,LT); }

  // ---------- boiler house: red brick with pale bands, louvres, green gate, chillers, one banded stack and a slim flue ----------
  { block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); const FX=face('x',PX1), FZ=face('z',PZ1), [g0,g1]=K.gate; K.plantwall(PH-.05); shutter(FX,g0,g1,.1,4.4,[92,132,112]); FX.bb(L,g0-.3,g1+.3,4.4,4.75,0,.4,C.PALEBRICK[0]); [[g0-.3,g0],[g1,g1+.3]].forEach(([a,b])=>FX.bb(L,a,b,0,4.4,0,.34,C.PALEBRICK[1])); glaze(FX,-8.4,-7.2,1.3,3.3,1,1,{fr:0});
    const y=flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); trim(FX,PZ0-.3,PZ1+.3,PH+.45,.4); C.cornice(FX,PZ0,PZ1,PH-.1,{h:.7,d:.42,q:C.PALEBRICK[0]}); unit(2.8,y,-10.8,3.4,1.5,4.6,2); unit(6.8,y,-11.4,2.8,1.4,3.8,2); C.stack(10.2,-13.2,25.5,.85,{y0:y,bands:5,band:0,ladder:0}); H.stack(8.4,-14,20.5,.35,{y0:y,band:0}); C.downpipe(FX,[-6.9],.1,PH-1.2,{d:.42}); lampAt(FX,-11.5,5.6);
    C.heatpipes([[PX1-.6,1.0,PZ1+.75],[EX1+1.2,1.0,PZ1+.75]],{r:.22,n:1,legs:2}); }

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
  const {m,block,face,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, K=kit(H), {C}=K;
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); block(-12.8,-3.2,AZ1,PZ,0,.3,m.slab);
  block(LX0,LX1,LZ0,LZ1,.6,4.6,m.slab); C.brick(face('x',LX1),LZ0,LZ1,.6,4.6,{}); C.brick(face('z',LZ1),LX0,LX1,.6,4.6,{});
  const L=[]; for(let x=WX0+.6;x<=WX1-.5;x+=3.4) for(let z=WZ0+.6;z<=WZ1-.5;z+=3.6){ bb(L,x-.3,x+.3,.6,x<-8?3.8:2.2,z-.3,z+.3,shade(pick(CONC),.2)); [-.15,.15].forEach(o=>bb(L,x+o-.03,x+o+.03,x<-8?3.8:2.2,x<-8?4.6:3.2,z-.03,z+.03,[120,80,60])); }
  steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PH,{nx:4,nz:2,floors:3,upto:.3}); C.rustic(face('z',EZ1),EX0,EX1,.02,1.0,{h:.5}); block(EX0,EX1,EZ1-.5,EZ1,.3,.95,m.slab); C.rustic(face('x',EX1),5,EZ1,.02,1.0,{h:.5}); block(EX1-.5,EX1,5,EZ1,.3,.95,m.slab);
  for(let i=0;i<6;i++) bb(L,2,9,.4+(i>>1)*.4,.75+(i>>1)*.4,-4+(i%2)*.6,-3.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[11.6,-3],[11.6,0],[3,10]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,.56,z-1.1,z+1.1,[176,134,84]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-1+j*.68,x-.36+j*.68,.58+i*.4,.94+i*.4,z-1,z+1,shade(pick(C.BRICK),.16)); });
  [[EX0+.4,EZ1-1],[CX1-.3,EZ1-.4],[CX1-.3,EZ0+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(14.4,11.6);
},

// 2: ward frame up floor by floor, brick infill then the first mint storeys, podium frames, porch columns rising, tower crane
build2(H){
  const {m,block,face,CONC,siteboard,steelframe,scaffold,mesh,bb,shade,pick,lattice,add,cy,at}=H, K=kit(H), {C}=K;
  block(WX0,WX1,WZ0,WZ1,0,.6,m.slab); block(EX0,CX1,EZ0,EZ1,0,.4,m.slab); block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); block(-12.8,-3.2,AZ1,PZ,0,.6,m.slab);
  const L=[]; for(let x=WX0+.4;x<=WX1-.3;x+=3.4) for(let z=WZ0+.4;z<=WZ1-.3;z+=3.6){ if(x>WX0+1&&x<WX1-1&&z>WZ0+1&&z<WZ1-1) continue; bb(L,x-.3,x+.3,.6,x<-8?FL[4]+1.2:FL[4],z-.3,z+.3,shade(pick(CONC),.15)); }
  [5,...FL.slice(0,4)].forEach(y=>{ for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,y-.35,y,WZ0+j*(WZ1-WZ0)/6+.03,WZ0+(j+1)*(WZ1-WZ0)/6-.03,shade([168,166,160],.1)); });
  for(let i=0;i<4;i++) bb(L,WX0+i*3.5+.03,WX0+(i+1)*3.5-.03,FL[4]-.35,FL[4],WZ0+.03,-4,shade([168,166,160],.1)); mesh(L);
  block(LX0,LX1,LZ0,LZ1,.6,FL[4]+2.4,m.slab); C.brick(face('x',LX1),LZ0,LZ1,FL[1],FL[4]+2.4,{}); C.brick(face('z',LZ1),LX0,LX1,FL[1],FL[4]+2.4,{});
  // lower floors walled in: two mint storeys with frames, one of bare brick above
  const FX=face('x',WX1), FZ=face('z',WZ1); block(WX1-.5,WX1-.02,WZ0,WZ1,.6,FL[3],m.slab); block(WX0,WX1,WZ1-.5,WZ1-.02,.6,FL[3],m.slab); K.ward(FX,WZ0,WZ1,WSX,WPX,EH,FL[2],{sign:0,glass:0,trims:0}); K.ward(FZ,WX0,WX1,WSZ,WPZ,AH,FL[2],{sign:0,glass:0,trims:0}); [[FX,WZ0,WZ1,WSX],[FZ,WX0,WX1,WSZ]].forEach(([F,a,b,S])=>{ const P=S.map(s=>[s,FL[2]+2.25]),k=[]; P.forEach(([s,y])=>F.bb(k,s-.8,s+.8,y-1.2,y+1.2,0,.05,[18,18,18])); mesh(k); C.brick(F,a,b,FL[2],FL[3],{holes:C.holes(P,1.6,2.4)}); C.brick(F,a,b,.6,F===FX?EH:AH,{}); });
  K.columns([6,6,4,2]); { const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>P.push([at(cy(.35,.35,CH,10),CX1-.6,CH/2+.4,z),WT])); for(let k=0;k<4;k++) bb(P,10.5,13.6,.4+k*.4,.76+k*.4,10.5,12.6,shade(pick(C.BRICK),.1)); mesh(P); }
  steelframe(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,EH,{nx:3,nz:4,floors:2}); C.roofframe({...RFw(K),deck:0,wood:0}); steelframe(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PH,{nx:4,nz:2,floors:3}); block(PX1-.45,PX1-.02,PZ0,-13.7,.3,5,m.slab); block(PX1-.45,PX1-.02,-9.3,PZ1,.3,5,m.slab); block(PX1-.45,PX1-.02,PZ0,PZ1,4.7,5,m.slab); K.plantwall(5); block(PX0,PX1,PZ1-.45,PZ1-.02,.3,4.9,m.slab); block(EX0+.3,EX1-.3,EZ0+.3,EZ1-.3,4.9,5.2,m.deck);
  function RFw(k){ return k.RF.wing; }
  { const c=[],X=-13.6,Z=14.2,top=WH+9; lattice(c,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(c,[X,top+1,Z+1],[X,top+1,Z-21],[1,0,0],[0,1,0],.6,[222,160,38],.11); bb(c,X-1.2,X+1.2,0,.6,Z-1.2,Z+1.2,[140,138,130]); bb(c,X-1,X+1,top+.2,top+1.8,Z+.2,Z+1.7,[200,200,196]); bb(c,X-.5,X+.5,top-.4,top+1.2,Z-1.2,Z-.2,[222,160,38]);
    c.push([H.bg([X,top+.5,Z-14],[X,WH+2.5,Z-14],.06,.06,4),[40,40,40]]); for(let i=0;i<3;i++) bb(c,X-.9,X+.9,WH+1.2+i*.42,WH+1.58+i*.42,Z-14.8,Z-13.2,shade(pick(C.BRICK),.1)); mesh(c); add(cy(.24,.24,.4,8),m.team,X,top+1.95,Z+1); }
  scaffold(face('z',EZ1),EX0+.3,EX1-.3,EH-1); siteboard(14.4,11.6);
},

// 3: rendered and glazed but for the top floor in bare brick, rafters on the eaves, helipad table without its deck, canopy frame, porch without its pediment
build3(H){
  const {m,block,face,siteboard,scaffold,glaze,mesh,bb,bg,shade,pick,flat,trim,STEEL,CONC,unit,at,cy,GEO}=H, K=kit(H), {C,flip,mint,RF}=K, dark=(F,P,w,h)=>{ const k=[]; P.forEach(([s,y])=>F.bb(k,s-w/2,s+w/2,y-h/2,y+h/2,0,.06,[18,18,18])); mesh(k); };
  block(WX0,WX1,WZ0,WZ1,0,WH-.05,m.slab); const FX=face('x',WX1), FZ=face('z',WZ1), BX=flip(face('x',WX0)), BZ=flip(face('z',WZ0));
  [[FX,WZ0,WZ1,WSX,WPX,EH],[FZ,WX0,WX1,WSZ,WPZ,AH],[BX,WZ0,WZ1,WSX,WPX,FL[0]-.1],[BZ,WX0,WX1,WSZ,WPZ,FL[0]-.1]].forEach(([F,a,b,S,Pl,y0],k)=>{ K.ward(F,a,b,S,Pl,y0,FL[4],{sign:0,glass:0,trims:0}); const P=S.filter((s,i)=>k>1||i>1).map(s=>[s,FL[4]+2.1]); dark(F,P,1.6,2.3); C.brick(F,a,b,FL[4],WH-.05,{holes:C.holes(P,1.6,2.3)}); C.pilasters(F,Pl,y0+.1,FL[4]-.1,{w:.8,d:.42,cap:0}); if(k>1) C.brick(F,a,b,.05,FL[0]-.1,{}); });
  C.roofframe({...RF.ward,deck:0}); { const D=[]; for(let i=0;i<6;i++) for(let j=0;j<9;j++) bb(D,WX0+.6+i*2.13+.03,WX0+.6+(i+1)*2.13-.03,WH-.1,WH+.1,WZ0+.6+j*2.31+.03,WZ0+.6+(j+1)*2.31-.03,shade([168,166,160],.12)); K.table(D,HPY-.5,{legs:4}); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>D.push([bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.16,.16,4),STEEL[0]])); mesh(D); }
  scaffold(FZ,WX0+.4,WX1-.4,WH-1.4); block(LX0,LX1,LZ0,LZ1,WH,LH,m.slab); C.brick(face('x',LX1),LZ0,LZ1,WH,LH,{}); C.brick(face('z',LZ1),LX0,LX1,WH,LH,{}); C.roofframe(RF.core);
  // emergency wing rendered, windows in above, dark openings below, canopy columns and frame
  block(EX0,EX1,EZ0,EZ1,0,EH,m.slab); { const F=face('x',EX1), G=face('z',EZ1), up=EU.map(s=>[s,7]), lo=EW.slice(0,5).map(s=>[s,2.75]), dh=[EDOOR[0]-.3,EDOOR[1]+.3,0,3.7]; F.bx(-.3,4.5,.05,3.6,0,.06,m.black); C.windows(F,up,1.7,2.1,{style:'plain',warm:0}); dark(F,lo,1.7,2.2); mint(F,EZ0,EZ1,.05,EH-.05,{holes:[dh,...C.holes(lo,1.7,2.2),...C.holes(up,1.7,2.1)]}); const Z=C.grid([1.4,4.2,7],[2.75,7]); C.windows(G,Z,1.7,2.1,{style:'plain',warm:0}); mint(G,EX0,EX1,.05,EH-.05,{holes:C.holes(Z,1.7,2.1)}); C.stringcourse(F,EZ0,EZ1,4.95,{h:.38,d:.45}); C.stringcourse(G,EX0,EX1,4.95,{h:.38,d:.45}); C.seamroof(RF.wing); }
  { const P=[]; [CZ0+.6,(CZ0+CZ1)/2,CZ1-.6].forEach(z=>P.push([at(cy(.35,.35,CH,10),CX1-.6,CH/2,z),WT])); [[EX1,CX1,CZ0,CZ0+.3],[EX1,CX1,CZ1-.3,CZ1],[EX1,CX1,1.25,1.55],[CX1-.8,CX1-.4,CZ0,CZ1]].forEach(([a,b,c,d])=>bb(P,a,b,CH,CH+.5,c,d,STEEL[0])); block(EX1,CX1,EZ0+1,CZ1,0,.12,m.slab); mesh(P); }
  block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); K.plantwall(PH-.05); { const F=face('x',PX1); F.bx(...K.gate,.05,4.4,0,.06,m.black); F.bx(-8.4,-7.2,1.3,3.3,0,.06,m.black); } flat(PX0,PX1,PZ0,PZ1,PH,{p:.9,o:.3}); unit(2.8,PH+.12,-10.8,3.4,1.5,4.6,2);
  // entrance hall in brick, columns up under a bare beam
  block(AX0,AX1,AZ0,AZ1,0,AH,m.slab); { const F=face('z',AZ1), hs=[[-14.45,-12.75,1.6,7.2],[-11.75,-10.05,.65,6],[-9.2,-6.8,.65,6.4],[-5.95,-4.25,.65,6],[-3.25,-1.55,1.6,7.2]]; hs.forEach(a=>F.bx(...a,0,.05,m.black)); C.brick(F,AX0,AX1,.05,AH,{holes:hs}); C.brick(flip(face('x',AX0)),AZ0,AZ1,.05,AH,{}); C.roofframe({...RF.hall,deck:0}); block(-12.8,-3.2,AZ1,PZ,0,.6,m.slab); K.columns(); block(-12.7,-3.3,AZ1,PZ-.1,AH-1.95,AH-1.5,m.slab); }
  siteboard(14.4,11.6,0);
},

// 1: hit: ward torn open from the top, helipad deck with its В tipped off its table, canopy down on the bay, porch broken, banded stack snapped
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,GEO}=H, K=kit(H), {C,flip,RF}=K, o={kind:MINT,t:.6}, L=[];
  scorch(-15.6,15.6,-15.6,15.6); block(WX0+.7,WX1-.7,WZ0+.7,WZ1-.7,0,9,m.dark);
  const hx=s=>s<-8?28-Math.abs(s+12)*.8:s<0?19+(s+8)*.4:14-s*.5, hz=s=>s<-9?26:16+Math.abs(s+5)*.7;
  // white window frames round black holes, and what is left of the pilasters
  const front=(F,S,Pl,hf,y0)=>{ const P=[]; FL.forEach(y=>S.forEach(s=>{ if(y>y0-1&&hf(s)>y+4.6) P.push([s,y+2.25]); })); const B=[],W=[],q=()=>shade([186,184,172],.2); P.forEach(([s,y])=>{ F.bb(B,s-.9,s+.9,y-1.25,y+1.25,-.62,-.5,[14,13,12]); [-1,1].forEach(e=>F.bb(W,s+e*1.0-.13,s+e*1.0+.13,y-1.35,y+1.35,.05,.4,q())); F.bb(W,s-1.2,s+1.2,y+1.25,y+1.5,.05,.44,q()); F.bb(W,s-1.2,s+1.2,y-1.5,y-1.25,.05,.46,q()); }); if(B.length){ mesh(B); mesh(W); } Pl.forEach(s=>{ const h=hf(s)-2.2; if(h>y0+3) C.pilasters(F,[s],y0+.3,h,{w:.8,d:.44,cap:0,q:[172,170,158]}); }); return C.holes(P,1.6,2.4); };
  { const FX=face('x',WX1), FZ=face('z',WZ1); C.brokenwall(FX,WZ0,WZ1,hx,{...o,holes:front(FX,WSX,WPX,hx,EH)}); C.brokenwall(FZ,WX0,WX1,hz,{...o,holes:front(FZ,WSZ,WPZ,hz,AH)}); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>27-Math.abs(s+4)*.5,o); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>29-Math.abs(s+8)*.6,o); }
  [FL[0],FL[1],FL[2]].forEach((y,k)=>bb(L,WX0+.4,WX1-.6-k*2,y-.35,y,WZ0+.4,WZ1-.6-k*3,shade([90,86,82],.2))); for(let i=0;i<5;i++) L.push([bg([WX0+1+i*2.6,FL[2],WZ0+1],[WX0+2+i*2.6,FL[3]+1.5,WZ0+2+i*.7],.18,.18,4),[84,70,62]]);
  [[-4.2,-4.2],[-4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,FL[2]-.2,HPZ+b],[HPX+a+.6,HPY-2.6,HPZ+b],.22,.22,6),[70,72,74]]));
  { const g=H.group(HPX+1.6,24.5,HPZ+1); g.rotation.set(.18,0,-.62); K.deckB(g,{burnt:1}); }
  // emergency wing ragged, canopy fallen on one side, two red letters fallen against the wall, burnt ambulance shell
  block(EX0,EX1,EZ0,EZ1,0,.5,m.slab); const FE=face('x',EX1), FG=face('z',EZ1), eh=[...C.holes([-4.6,6.6,9.4,12.2].map(s=>[s,2.75]),1.7,2.2),[EDOOR[0],EDOOR[1],0,3.6]], gh=C.holes([1.4,4.2,7].map(s=>[s,2.75]),1.7,2.2); C.brokenwall(FE,EZ0,EZ1,s=>s<0?7.5:s<5?3:8.4-Math.abs(s-11)*.5,{...o,holes:eh}); C.brokenwall(FG,EX0,EX1,s=>7-Math.abs(s-4)*.5,{...o,holes:gh}); C.brokenwall(face('x',EX0+.6),WZ1,EZ1,s=>8.2,o);
  { const T=[]; C.letters(T,H.face('x',EX1),11.2,5.5,'ЦА',2.0,[150,40,32],{d0:.3,d1:.5}); mesh(T); } C.brokenroof({...RF.wing,y:6.6,keep:.25,drop:6});
  { const c=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) if((i*7+j*3)%11) c.push([at(GEO(1.25,.45,2.2),EX1+.8+i*1.2*Math.cos(.62),3.6-i*1.2*Math.sin(.62)+H.J(.3),CZ0+1.1+j*2.25,H.J(.2),H.J(.2),-.62),shade(pick([[120,118,114],[96,94,90],[140,138,132]]),.2)]); c.push([at(cy(.35,.35,3.4,10),CX1-.6,1.7,CZ0+.6),[200,200,190]]); c.push([at(cy(.35,.35,5.2,10),CX1-1.6,.4,(CZ0+CZ1)/2,0,0,1.45),[180,180,172]]);
    bb(c,10.6,15.6,.4,2.6,1,3.2,[60,58,56]); bb(c,9.6,10.6,.4,1.6,1.1,3.1,[48,46,44]); mesh(c); }
  // boiler house shell, stack snapped halfway with its top on the ground
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); C.brokenwall(face('x',PX1),PZ0,PZ1,s=>s<-11?11:7,{bands:[5.2],holes:[[...K.gate,0,4.4]]}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>9-Math.abs(s-5)*.6,{bands:[5.2]}); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>11,{}); C.stack(10.2,-13.2,17.5,.85,{bands:5,band:0,part:'broken',ladder:0});
  { for(let i=0;i<5;i++) L.push([bg([12.9,.9,-13+i*1.3],[13.1,.9,-11.75+i*1.3],.78,.78,12),shade(i%2?[176,170,160]:[126,46,38],.2)]); }
  // entrance hall and porch: two columns stand, the pediment lies on the steps
  block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); block(-12.8,-3.2,AZ1,PZ,0,.6,m.slab); C.brokenwall(face('z',AZ1),AX0,AX1,s=>7.6-Math.abs(s+12)*.45,{...o,holes:[[-14.45,-12.75,1.6,6],[-11.75,-10.05,.65,5.6],[-9.2,-6.8,.65,4.4]]}); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>7.5,o); K.columns([6,4,1,2],[178,174,162]); { const T=[]; for(let i=0;i<4;i++) T.push([at(GEO(1.7,.7,1.4),-7+i*1.75,.95-i*.05,PZ-.2+H.J(.3),H.J(.3),H.J(.5),H.J(.3)),shade([182,178,166],.12)]); mesh(T); }
  H.silo(OXX,OXZ,1.15,5.2,{y0:0,q:[120,118,114],rows:3,n:14,dome:0}); trim(face('z',WZ1),WX0+.2,WX0+5.4,22.4,.3);
  rubble(WX0+.7,WX1-.7,WZ0+.7,WZ1-.7,13,170,{ember:.1}); rubble(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,3.2,110,{ember:.08}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,3,80,{cols:[...C.burn(C.BRICK),...BURNT]}); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,1.6,60); mesh(L);
},

// 2: low heap; the helipad disc with its В lies on top, the green plus board, a red letter and a column in the rubble
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bg,at,GEO,shade,BURNT}=H, K=kit(H), {C}=K, o={kind:MINT}, HP=[...C.burn(MINT),[150,172,158],[196,194,182],...C.burn(C.BRICK),[120,126,130],[84,80,76]];
  scorch(-15.6,15.6,-15.6,15.6); block(WX0,WX1,WZ0,WZ1,0,.3,m.rub); block(EX0,EX1,EZ0,EZ1,0,.2,m.rub); block(PX0,PX1,PZ0,PZ1,0,.2,m.rub); block(AX0,AX1,AZ0,AZ1,0,.2,m.rub);
  C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>5.2-Math.abs(s+4)*.15,o); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>5.6,o); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>3.2,{}); C.brokenwall(face('x',EX1),EZ0,EZ1,s=>1.6,{...o,rough:.8}); C.brokenwall(face('z',EZ1),EX0,EX1,s=>1.4,{...o,rough:.8});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,5.8,360,{cols:HP}); rubble(EX0,15.2,EZ0,EZ1,2.4,200,{cols:HP}); rubble(PX0,PX1,PZ0,PZ1,2.2,130,{cols:[...C.burn(C.BRICK),...BURNT]}); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,1.4,90,{cols:HP}); C.sheetfall(WX0+2,WX1-1,WZ0+2,WZ1-2,16,C.GREY,4);
  { const g=H.group(HPX+.5,4.6,HPZ+1.5); g.rotation.set(.12,0,-.22); K.deckB(g,{k:.92,burnt:1}); }
  { const L=[]; L.push([at(GEO(.3,4,4),8,2.2,9,0,.3,.5),[226,228,220]],[at(GEO(.34,.9,3.2),8.1,2.28,9.05,0,.3,.5),GREEN],[at(GEO(.34,3.2,.9),8.1,2.28,9.05,0,.3,.5),GREEN]); for(let i=0;i<4;i++) L.push([bg([-11+i*1.5,.6,PZ-.9+i*.1],[-9.6+i*1.5,.6,PZ-.8+i*.1],.45,.45,12),shade([180,176,164],.15)]); for(let i=0;i<4;i++) L.push([bg([12.9,.8,-13+i*1.3],[13.1,.8,-11.75+i*1.3],.75,.75,12),shade(i%2?[176,170,160]:[126,46,38],.2)]); mesh(L); }
}});
}
