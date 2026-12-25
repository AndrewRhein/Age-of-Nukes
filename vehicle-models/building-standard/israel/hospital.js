// Israeli hospital (il-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall white ward block with the raised round helipad on
// its roof and the lift core beside it, the low emergency wing with the ambulance canopy to the sun, the glass entrance hall, the plant block with two
// flues, the oxygen tank, the plain green plus on white boards.
// Israeli: Bauhaus white. The camera corners of ward, lift core and emergency wing are round and the window ribbons run round them, long balconies
// with rounded guards and dark shadow slots wrap the ward, a ladder window marks the stairs, the entrance stands on slim columns under a roof terrace
// with a pergola and bougainvillea, rows of solar water heaters, the boards בית חולים (hospital) and מיון (emergency).
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, WX0=-15, WX1=-1, WZ0=-15, WZ1=7, WH=31, WR=3.6;      // ward block, radius of its round corner
const FL=[10,14.2,18.4,22.6,26.8], RB=[1.35,3.45];                     // ward floor levels above the podium, window ribbon above a floor
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10, ER=3.2;                  // emergency wing
const CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.6;                             // ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                        // plant block
const AX0=-15, AX1=-1, AZ0=7, AZ1=13.8, AH=9, AG=12.2;                 // entrance hall, line of its glass behind the columns
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.6;                         // helipad: centre, radius, deck height
const LX0=-5.6, LX1=WX1-.5, LZ0=2.4, LZ1=WZ1-.5, LH=WH+6.2;            // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                             // liquid oxygen tank
const TS=-11.9;                                                        // ladder window of the stairs on the shaded face
const GREEN=[46,156,98], DK=[52,60,66], LT=[255,226,160];
const ward={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,r:{pp:WR}}, er={x0:EX0,x1:EX1,z0:EZ0,z1:EZ1,r:{pp:ER}}, core={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,r:{pp:WR-.5}}, plant={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}, ent={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,r:{np:2.6}};
const RF={ ward:{kind:'flat',...ward,y:WH,over:.3,p:1.0,ax:'z'}, er:{kind:'flat',...er,y:EH,over:.3,p:.9,ax:'z'}, core:{kind:'flat',...core,y:LH,over:.25,p:.6,bh:.3,t:1.6}, plant:{kind:'flat',...plant,y:PH,over:.3,p:.9,ax:'x'}, ent:{kind:'flat',...ent,y:AH,over:.2,p:.7,ax:'x',bh:.32} };

const kit=H=>{
  const C=IL(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,glaze,add,YEL,STEEL}=H;
  const plus=(F,c,y,s,d=.2)=>{ const L=[],G=[],n=4; for(let i=0;i<n;i++) for(let j=0;j<n;j++) F.bb(L,c-s/2+i*s/n+.01,c-s/2+(i+1)*s/n-.01,y-s/2+j*s/n+.01,y-s/2+(j+1)*s/n-.01,d,d+.2,shade([246,247,243],.05)); F.bb(L,c-s/2-.18,c+s/2+.18,y-s/2-.18,y+s/2+.18,d-.18,d+.08,[150,160,162]); mesh(L); const a=s*.15,b=s*.4; [[c-a,c+a,y-b,y+b],[c-b,c-a-.01,y-a,y+a],[c+a+.01,c+b,y-a,y+a]].forEach(q=>F.bb(G,...q,d+.2,d+.36,GREEN)); mesh(G,m.sign); };
  // white bands between the window ribbons of the ward, ribbons running round the round corner. n = floors finished, glass 0 = dark ribbons
  const wardwall=(n=5,{glass=1,bal=5,y0=.02}={})=>{ const top=n<5?FL[n]:WH, FZ=face('z',WZ1), hz=[]; C.solid(ward,0,top,m.black,-.03); if(n>2){ if(glass) hz.push(C.thermo(FZ,TS,AH+1.8,FL[2]+3.4,{w:2,d:.55,step:1.05,warm:.22})); else { hz.push([TS-1,TS+1,AH+1.8,FL[2]+3.4]); FZ.bx(TS-1,TS+1,AH+1.8,FL[2]+3.4,0,.05,m.black); } }
    let a=y0; const o={core:0,hz,len:1.7,h:1.25}; FL.slice(0,n).forEach((f,i)=>{ C.box(ward,a,f+RB[0],'white',{...o,h:i?1.05:1.25}); if(glass) C.glassband(ward,f+RB[0],f+RB[1],{rows:1,w:1.25,core:0,warm:.16,post:3}); a=f+RB[1]; }); C.box(ward,a,top,'white',o); C.wall(FZ,WX0,TS+2.2,FL[0],Math.min(top,FL[3]),'white',{...o,holes:hz}); C.solid({...ward,x0:WX0+.1,x1:-9.8,z0:WZ1-1,z1:WZ1+.015,r:0},FL[0]+.1,Math.min(top,FL[3])-.1,m.slab);
    FL.slice(0,Math.min(n,bal)).forEach((f,i)=>C.wrap(ward,f+.32,{d:1.15,h:1.0,slot:1,from:i<1?PZ1+1.2:-7.4,to:-8.9})); };
  // helipad: round deck in rings, touchdown ring and a plain H, lights in four groups, sloped net, steel table
  const table=(L,{legs=1}={})=>{ const T=[[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.4],[0,5.4],[-5.4,0],[5.4,0]]; T.slice(0,legs?8:4).forEach(([a,b])=>L.push([bg([HPX+a,WH+.1,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),C.WHITEB[1]])); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>L.push([bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.16,.16,4),C.STEELB[1]],[bg([HPX+a,WH+.3,HPZ+b],[HPX+c,HPY-.7,HPZ+d],.1,.1,4),C.STEELB[1]])); };
  const deck=(g,o,{burnt=0,n=20,skip=()=>false,k=1}={})=>{ const D=[],M=[],q=burnt?[72,72,70]:[104,112,114]; for(let j=0;j<3;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const r1=(j+1)*HPR*k/3-.05,t0=i/n*2*PI; D.push([new THREE.CylinderGeometry(r1,r1,.22+(2-j)*.012,2,1,false,t0+.01,2*PI/n-.02),shade(q,.2)]); } add(H.merge(D),m.any,o[0],o[1],o[2],g); const w=burnt?[186,184,174]:[242,243,238]; for(let i=0;i<24;i++){ if(burnt&&i%4===0) continue; const t=(i+.5)/24*2*PI; M.push([at(GEO(1.3*k,.06,.4),Math.sin(t)*(HPR*k-1.2),.17,Math.cos(t)*(HPR*k-1.2),0,t,0),w]); } [[-1.5,-1.05,-2.1,2.1],[1.05,1.5,-2.1,2.1],[-1.05,1.05,-.24,.24]].forEach(([a,b,c,d])=>M.push([at(GEO((d-c)*k,.06,(b-a)*k),(c+d)/2*k,.18,(a+b)/2*k),w])); add(H.merge(M),burnt?m.any:m.sign,o[0],o[1],o[2],g); };
  const helipad=()=>{ deck(undefined,[HPX,HPY,HPZ]); add(cy(HPR+.15,HPR+.15,.5,32),m.dark,HPX,HPY-.32,HPZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; add(new THREE.SphereGeometry(.16,6,4),m.lamp,HPX+Math.sin(t)*(HPR+.1),HPY+.2,HPZ+Math.cos(t)*(HPR+.1)).name='padLamp'+(i%4); } const N=[],S=[]; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; N.push([at(GEO(1.18,.08,1.0),HPX+Math.sin(t)*(HPR+.5),HPY-.05,HPZ+Math.cos(t)*(HPR+.5),.28,t,0),shade(C.WHITEB[1],.12)]); } mesh(N); table(S); mesh(S);
    const R=[]; bb(R,LX0+.5,LX1-1.2,HPY-.2,HPY+.05,LZ0-2.4,LZ0,[150,156,156]); [LX0+.5,LX1-1.2].forEach(x=>[.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-2.4],[x,HPY+h,LZ0],.05,.05,4),YEL]))); mesh(R); };
  // lift core: round corner over the round corner of the ward, two round windows and a window band under the roof
  const liftcore=(glass=1)=>{ C.solid(core,WH,LH,m.black,-.03); C.box(core,WH+.1,LH-2.4,'white',{core:0,len:1.4,h:1.1}); C.box(core,LH-1.0,LH,'white',{core:0,len:1.4}); if(glass){ C.glassband(core,LH-2.4,LH-1.0,{rows:1,w:1.1,core:0,warm:.35,post:2}); C.portholes(face('z',LZ1),[[-4.6,WH+2.4]],1.1); } const F=flip(face('z',LZ0)); C.doors(F,(LX0+LX1)/2-.3,1.3,2.4,{y0:HPY-.1}); };
  // emergency wing: white bands and ribbons round the corner, sliding doors under the canopy
  const DR=[0,4.2], erwall=(glass=1)=>{ const FX=face('x',EX1),FZ=face('z',EZ1),lx=[[DR[0]-.3,DR[1]+.3,0,3.7],[-5.6,-1.2,1.2,3.5],[5.4,EZ1-ER-.4,1.2,3.5]],lz=[[EX0+.8,EX1-ER-.3,1.2,3.5]]; C.solid(er,0,EH,m.black,-.03); C.box(er,.02,6.2,'white',{core:0,hx:lx,hz:lz,len:1.7}); C.box(er,8.5,EH,'white',{core:0,len:1.7}); if(glass){ C.glassband(er,6.2,8.5,{rows:1,w:1.25,core:0,warm:.18,post:3}); glaze(FX,DR[0],DR[1],.1,3.4,4,1,{warm:.5,fr:0}); lx.slice(1).forEach(q=>glaze(FX,...q,Math.round((q[1]-q[0])/1.2),1,{warm:.25,fr:0})); glaze(FZ,...lz[0],5,1,{warm:.25,fr:0}); } C.ring(er,6.1,{h:.26,d:.7,q:C.WHITEB[1],on:s=>s.side!=='x-'&&s.side!=='z-'}); C.brow(FX,-5.9,-.9,3.6,{d:.7}); C.brow(FX,5.2,EZ1-ER-.2,3.6,{d:.7}); C.brow(FZ,EX0+.6,EX1-ER-.1,3.6,{d:.7}); };
  // ambulance canopy: thin white slab with a round end on slim columns
  const can={x0:EX1,x1:CX1,z0:CZ0,z1:CZ1,r:{pp:2.2,pn:2.2}}, posts=[[CX1-1.3,CZ0+1.4],[CX1-.8,(CZ0+CZ1)/2],[CX1-1.3,CZ1-1.4]];
  const canopy=(done=1)=>{ C.pilotis(posts,0,CH,{r:.32}); if(!done) return; C.solid(can,CH,CH+.55,m.slab); const L=[]; C.paving(L,can,CH+.55,CH+.68,{t:1.5,cols:C.WHITEB,v:.1}); mesh(L); C.ring(can,CH+.4,{h:1.0,d:.24,q:C.WHITEB[2],on:s=>s.side!=='x-'}); C.teamband(can,CH+.42,{g:.22,h:.36,on:s=>s.side!=='x-'}); };
  // entrance hall: glass set back behind slim columns, white slab over it
  const entrance=(glass=1)=>{ const F=face('z',AG); block(AX0+.3,AX1,AZ0,AG-.05,0,AH-1.2,m.black); block(AX0,AX1,AZ0,AZ1,0,.3,m.slab); if(glass) glaze(F,AX0+.5,AX1-.1,.35,AH-1.7,11,4,{warm:.32,fr:0}); C.wall(flip(face('x',AX0+.3)),AZ0,AG,.3,AH-1.2,'white'); C.solid(ent,AH-1.7,AH-.2,m.slab); C.box(ent,AH-1.7,AH-.25,'white',{core:0,hZ:0,len:1.6}); C.pilotis([AX0+2.4,-9.6,-6.4,-2].map(x=>[x,AZ1-.7]),.3,AH-1.7,{r:.3}); };
  const plantwall=(glass=1)=>{ const FX=face('x',PX1),FZ=face('z',PZ1),D=[-14.2,-8.8,0,5.0],lx=[-14.2,-7.4,8.2,12.4],lz=[EX1+.4,PX1-.6,8.2,12.4],lz2=[.4,EX1-.4,11.2,12.9]; block(PX0,PX1,PZ0,PZ1,0,PH,m.slab); if(glass){ C.louvres(FX,...lx); C.louvres(FZ,...lz); C.louvres(FZ,...lz2); } else [[FX,lx],[FZ,lz],[FZ,lz2]].forEach(([F,q])=>F.bx(...q,0,.05,m.black)); C.wall(FX,PZ0,PZ1,.02,PH-.2,'sand',{holes:[D,lx]}); C.wall(FZ,PX0,PX1,.02,PH-.2,'sand',{holes:[lz,lz2]}); C.wall(flip(face('z',PZ0)),PX0,PX1,.02,PH-.2,'sand',{k:1.2}); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const slabs=(mt=m.slab)=>{ block(WX0,WX1,WZ0,WZ1,0,.6,mt); block(EX0,CX1,EZ0,EZ1-ER,0,.4,mt); block(EX0,EX1,EZ1-ER,EZ1,0,.4,mt); block(PX0,PX1,PZ0,PZ1,0,.4,mt); block(AX0,AX1,AZ0,AZ1,0,.3,mt); };
  return {C,flip,plus,wardwall,table,deck,helipad,liftcore,erwall,canopy,can,entrance,plantwall,inn,slabs};
};

registerBuilding({ id:'il-hospital', name:'Israeli Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const K=kit(H), {C}=K, {THREE,add,m,cy,at,bg,bb,shade,pick,face,unit,mesh,GEO,block,pipe,silo,stack,shutter,hazard,YEL,BLU,drum,wheels,place,stairs,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block, helipad and lift core ----------
  { K.wardwall(); K.plus(face('x',WX1),WZ0+3.5,27.3,5.8); K.plus(face('z',WZ1),WX0+3.2,27.3,5.8); [[C.flip(face('x',WX0)),WZ0,WZ1]].forEach(()=>{}); const y=C.seamroof(RF.ward).top; K.helipad(); C.solar(-11,4.9,y,{n:3,ax:'x',k:1.2}); C.coolers(-13.6,-12.6,y,{n:2,k:1.25}); unit(-9.4,y,-13,2.4,1.2,2.2); C.solar(-3.6,-12.6,y,{n:2,ax:'x',k:1.2}); K.liftcore(); const t=C.seamroof(RF.core).top; add(bg([LX0+1.2,t,LZ1-1.4],[LX0+1.2,t+7,LZ1-1.4],.07,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,LX0+1.2,t+7.1,LZ1-1.4); C.solar(-3.2,4,t,{n:1,k:1.1});
    { const x=-14.2,z=-14.2,W=[]; add(bg([x,WH+.9,z],[x,WH+7,z],.08,.08,6),m.steel); for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- emergency wing with the canopy, boards, ambulance ----------
  { K.erwall(); const FX=face('x',EX1), y=C.seamroof(RF.er).top; C.hsign(FX,2.3,8.0,'בית חולים',{size:1.5,pad:.6}); { const G=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(G,EX0+1.4+i*1.2,EX0+2.5+i*1.2,y,y+.45,2.2+j*1.2,3.3+j*1.2,shade([96,142,150],.3)); mesh(G,m.pane); bb(L,EX0+1.2,EX0+5.2,y,y+.28,2,7.1,C.WHITEB[1]); } C.solar(6.7,4.2,y,{n:3,k:1.3}); C.solar(2.8,12.4,y,{n:2,ax:'x',k:1.3}); C.coolers(6.6,-3.6,y,{n:3,k:1.25}); C.coolers(3,-3.6,y,{n:2,k:1.25});
    K.canopy(); const FC=face('x',CX1-.35); K.plus(FC,-1.7,CH+2.3,2.7,.0); C.hsign(FC,3.1,CH+2.3,'מיון',{size:1.28,pad:.55}); [-2.6,-.8,1.2,5].forEach(z=>L.push([bg([CX1-1.2,CH+.6,z],[CX1-.4,CH+2.2,z],.06,.06,4),DK])); [CZ0+2.5,(CZ0+CZ1)/2+1.6,CZ1-2.5].forEach(z=>H.bx(EX1+1,CX1-1.8,CH-.12,CH,z-.25,z+.25,m.lamp)); lampAt(face('z',EZ1),2,4.6); lampAt(FX,9.4,4.6);
    { const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade([170,164,150],.2)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,YEL)); mesh(B); }
    { const A=[],x=13.0,z=2.1; bb(A,-3.0,-.1,.55,3.0,-1.15,1.15,[238,239,235]); bb(A,-.1,1.6,.55,2.2,-1.1,1.1,[238,239,235]); bb(A,.9,1.65,1.4,2.1,-1.0,1.0,[84,128,140]); bb(A,-3.05,1.7,1.1,1.5,-1.2,1.2,GREEN); bb(A,-2.6,-1.7,1.6,2.6,1.16,1.2,[84,128,140]); for(let i=0;i<3;i++) bb(A,-3.0+i*.98,-2.12+i*.98,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,1.6,1.72,.7,1.0,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[.8,-1.05],[.8,1.05]],.5,.32); place(A,x,z,PI);
      const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[90,170,255]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } }

  // ---------- entrance hall: columns, glass, roof terrace with pergola ----------
  { K.entrance(); const y=C.seamroof(RF.ent).top; C.pergola(-13.2,-9.4,8.4,12.4,y,2.3,{ax:'x',vine:2}); add(cy(1.1,1.1,2.8,16),m.pane,-7.6,1.6,AG+.1); add(cy(1.2,1.2,.3,16),m.white,-7.6,3.1,AG+.1); stairs(face('z',AZ1),-10.4,-4.8,0,2,.14,.8,C.JERP[1]); C.planter(-2.6,15.0,{kind:'palm',plant:4.6,w:1.3,round:1}); }

  // ---------- plant block, oxygen tank ----------
  { K.plantwall(); const FX=face('x',PX1), y=C.seamroof(RF.plant).top; shutter(FX,-13.4,-9.6,.1,4.4,[152,172,182]); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel); C.doors(FX,-7.7,1.1,2.4); unit(2.6,y,-10.8,3.4,1.6,5.0,2); C.solar(9.4,-9.6,y,{n:2,k:1.3}); C.coolers(6.2,-10.4,y,{n:3,k:1.25}); [[10.6,24,.55],[9.1,22,.45]].forEach(([x,h,r])=>stack(x,-13.7,h,r,{y0:y,band:0,q:[228,226,216]})); lampAt(FX,-11.5,5.4);
    silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[238,240,236],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,C.BETON[1]); for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]); for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); [[13.3,-14.4]].forEach(([x,z])=>{ bb(T,x-.6,x+.6,.18,.33,z-.6,z+.6,[176,140,90]); bb(T,x-.55,x+.55,.33,1.38,z-.55,z+.55,shade([214,206,186],.2)); }); drum(T,13.6,-6.2,[196,176,136]); mesh(T); }
  mesh(L); mesh(Q,m.sign); tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
},

// 1: podium slab, lift core starting with its round corner, first concrete columns with starter bars, bars and blocks on site
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,shade,pick,YEL}=H, L=[]; K.slabs(); C.box(core,.6,4.6,'conc',{core:m.slab,len:1.5,h:1}); C.cframe(K.inn(ward,.4),[5],{y0:.6,nx:4,nz:6,upto:.62,w:.6}); C.cframe(K.inn(plant,.4),[4.6],{y0:.4,upto:.5,w:.55}); C.box({...er,x0:EX1-5,z0:EZ1-6},.4,1.9,'white',{core:m.slab,hX:0,hZ:0,len:1.6});
  for(let i=0;i<4;i++) for(let k=0;k<3;k++) for(let j=0;j<2;j++) bb(L,1+i*1.05,1.95+i*1.05,.42+k*.55,.93+k*.55,-3+j*1.2,-1.9+j*1.2,shade(pick(C.BLOCK).map(a=>a*1.4),.12)); for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,1.4+i*.24,1.5+i*.24,.7+k*.2,.82+k*.2,1.4,7.2,shade(C.REBAR,.3)); [2.6,6].forEach(z=>bb(L,1.2,3.2,.4,.7,z-.15,z+.15,[150,116,74]));
  [[EX0+.4,EZ1-.4],[CX1-.3,8.2],[CX1-.3,EZ0+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(14.4,10.8);
},

// 2: ward skeleton floor by floor with two white floors closed round the corner, podium skeletons, columns of the canopy, tower crane
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bb,bg,shade,pick,lattice,add,cy,face}=H; K.slabs();
  K.wardwall(2,{glass:0,bal:0}); C.cframe(K.inn(ward,.4),[...FL.slice(2)],{y0:FL[2]-4.2,nx:4,nz:6,w:.6}); C.cframe(K.inn(ward,.4),[WH-.4],{y0:FL[4],nx:4,nz:6,w:.6,slabs:0,props:0}); C.roofframe({...RF.ward,part:.35}); C.box(core,FL[2],WH+2.6,'conc',{core:m.slab,len:1.5,h:1});
  C.cframe(K.inn(er),[5.2],{y0:.4,nx:3,nz:5}); C.cframe(K.inn(er),[EH-.4],{y0:5.2,nx:3,nz:5,slabs:0,props:0}); C.roofframe({...RF.er,part:.3}); C.cframe(K.inn(plant),[4.8,9.4],{y0:.4,nx:3,nz:2}); C.cframe(K.inn(plant),[PH-.4],{y0:9.4,nx:3,nz:2,slabs:0,props:0}); C.roofframe({...RF.plant,part:.4}); K.canopy(0); C.pilotis([AX0+2.4,-9.6,-6.4,-2].map(x=>[x,AZ1-.7]),.3,AH-1.7,{r:.3}); C.roofframe({...RF.ent,y:AH-1,part:.3,prop:7});
  { const A=[],X=-13.6,Z=11,top=WH+9; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(A,[X,top+1,Z+3],[X,top+1,Z-19],[1,0,0],[0,1,0],.6,[222,160,38],.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); bb(A,X-1,X+1,top+.2,top+1.8,Z+1.5,Z+3.8,[200,200,196]); bb(A,X-.5,X+.5,top-.4,top+1.2,Z-1.2,Z-.2,[222,160,38]); A.push([bg([X,top+.5,Z-12],[X,WH+3.2,Z-12],.06,.06,4),[40,40,40]]); bb(A,X-.9,X+.9,WH+2,WH+3.2,Z-12.8,Z-11.2,shade(C.WHITEB[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,X,top+1.95,Z+2.6); }
  scaffold(face('z',EZ1),EX0+.3,EX1-ER,EH-1); siteboard(14.4,10.8);
},

// 3: four white floors closed with dark ribbons and the first balconies, top floor open, helipad table up but no deck, canopy without roof
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bb,shade,pick,face,unit}=H; K.slabs(); K.wardwall(4,{glass:0,bal:3}); C.solid(K.inn(ward,1.4),FL[4],WH-.6,m.black); C.cframe(K.inn(ward,.4),[WH-.3],{y0:FL[4],nx:4,nz:6,w:.6,slabs:0,props:0}); C.roofframe({...RF.ward,part:.7,prop:2.6}); { const L=[]; K.table(L,{legs:0}); mesh(L); } K.liftcore(0); C.seamroof({...RF.core,band:0});
  K.erwall(0); C.glassband(er,6.2,8.5,{rows:1,w:1.25,core:0,warm:.05}); face('x',EX1).bx(-.3,4.5,.05,3.7,-.05,.05,m.black); C.seamroof(RF.er); K.canopy(0); C.roofframe({kind:'flat',...K.can,y:CH+.5,over:0,p:0,part:.4,prop:CH}); K.entrance(0); C.roofframe({...RF.ent,part:.5,prop:.4}); K.plantwall(0); C.seamroof(RF.plant); unit(2.6,PH+.14,-10.8,3.4,1.6,5.0,2);
  scaffold(face('z',WZ1),WX0+.4,-9.6,WH-1.4,.7); siteboard(14.4,10.8);
},

// hit: ward torn open from the top with the round corner and its balconies still standing, helipad deck tipped off its table, canopy down on the bay
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,block,face,rubble,scorch,trim,mesh,bb,bg,at,cy,GEO,shade,pick,J}=H, L=[], BW=C.soot(C.WHITEB), BS=C.soot(C.SAND), BB=C.soot(C.BETON), HP={cols:[...BB,...BW]};
  scorch(-15.6,15.6,-15.6,15.6); K.slabs(m.deck); C.solid(ward,.4,FL[0]+.4,m.dark,-.5); const FX=face('x',WX1), FZ=face('z',WZ1);
  const hx=s=>s<-8?27.5-Math.abs(s+12)*.8:s<-2?20+(s+8)*.3:17.6, hz=s=>s<-9.4?25.5-Math.abs(s+13)*.5:15.5+(s+9)*.35, rib=(a,b)=>FL.map(f=>[a,b,f+RB[0],f+RB[1]]);
  C.brokenwall(FX,WZ0,WZ1-WR,hx,{kind:'white',t:.6,holes:rib(WZ0+.7,WZ1)}); C.brokenwall(FZ,WX0,WX1-WR,hz,{kind:'white',t:.6,holes:[...rib(-9.6,WX1),[TS-1,TS+1,AH+1.8,20]]});
  // round corner up to the third floor with two balconies
  { let a=.02; FL.slice(0,2).forEach(f=>{ C.roundwall(WX1-WR,WZ1-WR,WR,0,PI/2,a,f+RB[0],'white',{cols:BW,len:1.6,h:1.05}); C.roundwall(WX1-WR,WZ1-WR,WR-.6,0,PI/2,a,f+RB[0],'white',{cols:C.BLOCK,len:1.6,h:1.05}); a=f+RB[1]; }); C.roundwall(WX1-WR,WZ1-WR,WR,0,PI/2,a,20,'white',{cols:BW,len:1.4,h:1.0,rough:.3,top:t=>19.6-1.8*Math.abs(Math.sin(t*3))}); [.1,.75,1.45].forEach(t=>bb(L,WX1-WR+Math.cos(t)*3.1-.2,WX1-WR+Math.cos(t)*3.1+.2,.4,19,WZ1-WR+Math.sin(t)*3.1-.2,WZ1-WR+Math.sin(t)*3.1+.2,shade(BB[1],.1))); C.wrap(ward,FL[0]+.32,{d:1.15,h:1,from:-2.2,to:-7,cols:BW}); C.wrap(ward,FL[1]+.32,{d:1.15,h:1,from:1.2,to:-4.8,cols:BW}); }
  C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>27-Math.abs(s+4)*.5,{kind:'white',t:.6}); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>28.6-Math.abs(s+8)*.6,{kind:'white',t:.6});
  FL.slice(0,4).forEach((y,k)=>{ for(let i=0;i<5;i++) for(let j=0;j<6-k;j++) if((i*5+j*3+k)%7) L.push([at(GEO(2.5,.34,3.3),WX0+1.8+i*2.55,y-.2+J(.2),WZ0+2.2+j*3.4,J(.07),0,J(.07)),shade(pick(BB),.2)]); }); C.cframe({x0:WX0+.8,x1:WX1-.9,z0:WZ0+.8,z1:-2.4},[14,18.2,22.4,25.6],{y0:.5,nx:3,nz:3,w:.55,slabs:0,props:0});
  [[-4.2,-4.2],[-4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,25,HPZ+b],[HPX+a+.6,HPY-2.6,HPZ+b],.22,.22,6),[120,120,114]])); { const g=H.group(HPX+1.6,24.8,HPZ+1); g.rotation.set(.18,0,-.62); K.deck(g,[0,0,0],{burnt:1,n:16,skip:(i,j)=>j===2&&i%7===5}); H.add(cy(HPR,HPR,.3,24),m.rub,0,-.3,0,g); }
  // emergency wing, canopy fallen on one side, burnt ambulance
  { const F=face('x',EX1); C.brokenwall(F,EZ0,EZ1-ER,s=>s<0?7.6:s<5?3:8.6-Math.abs(s-11)*.4,{kind:'white',t:.6,holes:[[-5.6,-1.2,1.2,3.5],[5.4,EZ1-ER-.4,1.2,3.5]]}); C.brokenwall(face('z',EZ1),EX0,EX1-ER,s=>7.4-Math.abs(s-4)*.4,{kind:'white',t:.6,holes:[[EX0+.8,EX1-ER-.3,1.2,3.5]]}); C.roundwall(EX1-ER,EZ1-ER,ER,0,PI/2,.02,6.2,'white',{cols:BW}); C.roundwall(EX1-ER,EZ1-ER,ER-.5,0,PI/2,.02,6.1,'white',{cols:C.BLOCK}); C.brokenwall(face('x',EX0+.6),WZ1,EZ1,s=>8.2,{kind:'white'}); C.brokenroof({...RF.er,r:0,x1:EX1-2.6,z1:EZ1-2.6,over:0,y:EH-3,keep:.42,drop:6});
    const A=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) if((i*7+j*3)%11) A.push([at(GEO(1.25,.42,2.2),EX1+.8+i*1.0,3.6-i*.7+J(.3),CZ0+1.1+j*2.25,J(.2),J(.2),-.62),shade(pick(BW),.16)]); A.push([at(cy(.32,.32,3.4,12),CX1-1.3,1.7,CZ0+1.4),[200,198,188]],[at(cy(.32,.32,5.2,12),CX1-1.6,.42,1.4,0,0,1.45),[186,184,174]]); bb(A,10.2,15.4,.4,2.4,1,3.2,[62,60,56]); bb(A,13.6,15.2,.4,1.9,1.1,3.1,[50,48,46]); mesh(A); }
  C.brokenwall(face('x',PX1),PZ0,PZ1,s=>s<-11?10.8:6.4,{kind:'sand',t:.6,holes:[[-14,-9,0,4.6]]}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>9.4-Math.abs(s-5)*.5,{kind:'sand',t:.6}); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>11,{kind:'sand',t:.6}); C.brokenroof({...RF.plant,y:PH-4.2,keep:.42,drop:9}); H.stack(10.6,-13.7,19,.55,{band:0,q:[132,128,118]});
  C.pilotis([AX0+2.4,-9.6,-2].map(x=>[x,AZ1-.7]),.3,AH-2,{r:.3,q:BW}); C.brokenroof({...RF.ent,r:0,y:AH-2.6,keep:.5,drop:6}); H.silo(OXX,OXZ,1.15,5.2,{y0:0,q:[150,148,140],rows:3,n:14,dome:0}); mesh(L); trim(FZ,WX0+.2,WX0+5,21.4,.3);
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,13,170,{ember:.1,...HP}); rubble(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,3.2,120,{ember:.08,...HP}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,3,80,{cols:[...BB,...BS]}); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,1.8,70,HP);
},

// low heap of white render; the helipad disc lies on top, the round corner's stump and a green plus board in the rubble
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,at,GEO,shade,pick}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), HG={cols:[...BB,...BW,[222,218,206],[202,196,182]]};
  scorch(-15.6,15.6,-15.6,15.6); K.slabs(m.deck); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>5.2-Math.abs(s+4)*.15,{kind:'white',t:.6}); C.brokenwall(face('z',WZ0+.6),WX0,PX1,s=>s<0?5.6:3.2,{kind:'white',t:.6}); C.brokenwall(face('x',EX1),EZ0,EZ1-ER,s=>1.8,{kind:'white'}); C.roundwall(EX1-ER,EZ1-ER,ER,0,PI/2,.02,3.6,'white',{cols:BW,top:t=>1.6+1.8*Math.abs(Math.sin(t*2.6))}); C.roundwall(EX1-ER,EZ1-ER,ER-.5,0,PI/2,.02,3,'white',{cols:C.BLOCK,top:t=>1.2+1.5*Math.abs(Math.sin(t*2.6))}); C.roundwall(WX1-WR,WZ1-WR,WR,0,PI/2,.02,6,'white',{cols:BW,top:t=>3+2.4*Math.abs(Math.sin(t*2.2+.4))}); C.roundwall(WX1-WR,WZ1-WR,WR-.5,0,PI/2,.02,6,'white',{cols:C.BLOCK,top:t=>2.6+2.2*Math.abs(Math.sin(t*2.2+.4))});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,5.8,260,HG); rubble(EX0,EX1,EZ0,EZ1,2.4,130,HG); rubble(EX1,CX1,CZ0,CZ1,1.6,60,HG); rubble(PX0,PX1,PZ0,PZ1,2.4,100,HG); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,1.6,80,HG); C.pilotis([[AX0+2.4,AZ1-.7],[-6.4,AZ1-.7]],.3,2.8,{r:.3,q:BW});
  { const g=H.group(HPX+.5,4.4,HPZ+1.5); g.rotation.set(.12,0,-.22); K.deck(g,[0,0,0],{burnt:1,n:16,k:.9,skip:(i,j)=>j===2&&(i===3||i===4)}); }
  { const L=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) L.push([GEO(.3,1.3,1.3).translate(0,-1.32+i*1.32,-1.32+j*1.32),shade([228,228,220],.08)]); L.push([GEO(.4,3.2,1.1),GREEN],[GEO(.42,1.1,3.2),GREEN]); const g=mesh(L); g.position.set(5.6,2.2,9); g.rotation.set(0,.3,.5); }
}});
}
