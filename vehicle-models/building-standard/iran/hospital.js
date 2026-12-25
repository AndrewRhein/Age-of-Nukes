// Iranian hospital (ir-hospital), 3 × 3 tiles: the same plan as `hospital`. Kept: the tall white ward block with the raised round helipad on
// its roof and the lift core beside it, the low emergency wing with the ambulance canopy to the sun, the entrance hall, the plant block with two
// flues, the oxygen tank, green boards on both fronts of the ward (a plain white H).
// Iranian: every ward floor is a row of deep pointed travertine bays with turquoise corners, the entrance hall has a tall tiled portal and a turquoise dome,
// the ambulances drive under three pointed vaults with tiled ends, a roof garden with a turquoise pool and pomegranate pots, stepped merlons, coolers,
// a brick plant block with two round brick flues, the board بیمارستان (hospital).
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, WX0=-15, WX1=-1.7, WZ0=-15, WZ1=6.4, WH=31;             // ward block
const FL=[10,13.9,17.8,21.7,25.6], FT=29.5, BD=.7, SX=-8.6, SZ=-8.8;   // ward floors above the podium, end of the bays, their depth; where the bays start on each front
const EX0=-1, EX1=9, EZ0=-6.5, EZ1=15, EH=10;                          // emergency wing
const CX1=15.4, CZ0=-5.4, CZ1=8.2, CH=5.4, CV=2.5;                          // ambulance canopy
const PX0=-1, PX1=12, PZ0=-15, PZ1=-6.5, PH=14;                        // plant block
const AX0=-15, AX1=-1, AZ0=7, AZ1=13.8, AH=9;                         // entrance hall
const HPX=-8.2, HPZ=-4.2, HPR=6.2, HPY=WH+2.6;                         // helipad: centre, radius, deck height
const LX0=-6, LX1=WX1-.4, LZ0=2.2, LZ1=WZ1-.4, LH=WH+6.2;            // lift and stair core, tallest mass
const OXX=14.1, OXZ=-11.6;                                             // liquid oxygen tank
const PX=-8.2, PW=7.6, PT=12, PD=1.3, DR0=3.1;                          // tiled portal of the entrance: middle, width, height, depth; radius of the dome behind it
const GREEN=[46,156,98], DK=[52,60,66], LT=[255,226,160];
const ward={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, er={x0:EX0,x1:EX1,z0:EZ0,z1:EZ1}, core={x0:LX0,x1:LX1,z0:LZ0,z1:LZ1}, plant={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}, ent={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1-PD};
const AF=AZ1-PD, CN={x0:EX1,x1:CX1,z0:CZ0,z1:CZ1};
const RF={ ward:{kind:'flat',...ward,y:WH,over:.75,p:.9,ax:'z',merlons:{w:1.6,h:1.2}}, er:{kind:'flat',...er,y:EH,over:.25,p:.9,ax:'z'}, core:{kind:'flat',...core,y:LH,over:.25,p:.6,bh:.3,t:1.6,merlons:{w:1.2,h:.9}}, plant:{kind:'flat',...plant,y:PH,over:.3,p:.9,ax:'x'}, ent:{kind:'flat',...ent,y:AH,over:.2,p:.7,ax:'x',bh:.32}, can:{kind:'vault',...CN,y:CH,h:CV,ax:'x',n:3,ov:.25} };

const kit=H=>{
  const C=IR(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,glaze,add,YEL,STEEL}=H;
  C.TRAV.splice(0,4,[246,242,232],[238,233,221],[251,248,240],[231,226,213]);   // whiter travertine, for this building only
  RF.ward.cols=RF.core.cols=RF.er.cols=RF.ent.cols=C.TRAV; RF.ward.merlons.cols=RF.core.merlons.cols=C.TRAV;
  // green tile board with a plain white H, cream and turquoise frame
  const hboard=(F,c,y,s,d=.1)=>{ const L=[],G=[],n=4; for(let i=0;i<n;i++) for(let j=0;j<n;j++) F.bb(G,c-s/2+i*s/n+.01,c-s/2+(i+1)*s/n-.01,y-s/2+j*s/n+.01,y-s/2+(j+1)*s/n-.01,d,d+.2,shade(GREEN,.08)); [[.2,.36,C.CREAM[0]],[.5,.26,C.TURQ[1]]].forEach(([e,k,q])=>F.bb(L,c-s/2-e,c+s/2+e,y-s/2-e,y+s/2+e,d-.12,d+k-.24,q)); mesh(L); const a=s*.3,w=s*.17,b=s*.36; [[c-a,c-a+w,y-b,y+b],[c+a-w,c+a,y-b,y+b],[c-a+w,c+a-w,y-w*.5,y+w*.5]].forEach(q=>F.bb(G,...q,d+.2,d+.36,[255,253,244])); mesh(G,m.sign); };
  const corner=(y0,y1,cols=C.TRAV)=>{ const L=[]; for(let y=y0;y<y1-.1;y+=1.95) bb(L,WX1-.1,WX1+BD,y+.012,Math.min(y1,y+1.95)-.012,WZ1-.1,WZ1+BD,shade(pick(cols),.1)); mesh(L); };
  // ward: rows of deep pointed bays, a smooth travertine strip with a tall window beside them. n = floors finished, glass 0 = dark
  const wardwall=(n=5,{glass=1}={})=>{ const top=n<5?FL[n]:WH, FX=face('x',WX1), FZ=face('z',WZ1), e=n<5?top:FT, W1=[[-11.8,15.6]], W2=[[-12,11.4]], full=n>3; block(WX0,WX1,WZ0,WZ1,0,top,m.black);
    C.wall(FX,WZ0,WZ1,.02,FL[0],'trav'); C.wall(FZ,WX0,WX1,.02,FL[0],'trav'); C.eggcrate(FX,SX,WZ1,FL[0],e,{nx:5,ny:n,d:BD,t:.5,cols:C.TRAV,glass,warm:.2}); C.eggcrate(FZ,SZ,WX1,FL[0],e,{nx:3,ny:n,d:BD,t:.44,cols:C.TRAV,glass,warm:.2}); corner(FL[0],e);
    if(full){ C.archwins(FX,W1,2.7,7.6,{glass,nx:3,ny:4}); C.archwins(FZ,W2,2.7,11.6,{glass,nx:3,ny:6,warm:.3}); } C.wall(FX,WZ0,SX,FL[0],top,'trav',{holes:full?C.archholes(W1,2.7,7.6):[]}); C.wall(FZ,WX0,SZ,FL[0],top,'trav',{holes:full?C.archholes(W2,2.7,11.6):[]});
    if(n>4){ C.wall(FX,SX,WZ1,FT,WH,'trav'); C.wall(FZ,SZ,WX1,FT,WH,'trav'); C.frieze(FX,WZ0,WZ1+BD,WH-.75,{h:1.05,d:BD,size:1.05}); C.frieze(FZ,WX0,WX1+BD,WH-.75,{h:1.05,d:BD,size:1.05}); } C.wall(flip(face('x',WX0)),WZ0,WZ1,.02,top,'trav',{k:1.2}); C.wall(flip(face('z',WZ0)),WX0,WX1,.02,top,'trav',{k:1.2}); };
  // helipad: round deck in rings, touchdown ring and a plain H, lights in four groups, sloped net, steel table
  const table=(L,{legs=1}={})=>{ const T=[[-4.2,-4.2],[4.2,-4.2],[-4.2,4.2],[4.2,4.2],[0,-5.4],[0,5.4],[-5.4,0],[5.4,0]]; T.slice(0,legs?8:4).forEach(([a,b])=>L.push([bg([HPX+a,WH+.1,HPZ+b],[HPX+a,HPY-.5,HPZ+b],.22,.22,6),C.WHITEB[1]])); [[-4.2,-4.2,4.2,-4.2],[4.2,-4.2,4.2,4.2],[4.2,4.2,-4.2,4.2],[-4.2,4.2,-4.2,-4.2]].forEach(([a,b,c,d])=>L.push([bg([HPX+a,HPY-.6,HPZ+b],[HPX+c,HPY-.6,HPZ+d],.16,.16,4),C.CONCS[1]],[bg([HPX+a,WH+.3,HPZ+b],[HPX+c,HPY-.7,HPZ+d],.1,.1,4),C.CONCS[1]])); };
  const deck=(g,o,{burnt=0,n=20,skip=()=>false,k=1}={})=>{ const D=[],M=[],q=burnt?[72,72,70]:[112,112,106]; for(let j=0;j<3;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const r1=(j+1)*HPR*k/3-.05,t0=i/n*2*PI; D.push([new THREE.CylinderGeometry(r1,r1,.22+(2-j)*.012,2,1,false,t0+.01,2*PI/n-.02),shade(q,.2)]); } add(H.merge(D),m.any,o[0],o[1],o[2],g); const w=burnt?[186,184,174]:[242,243,238]; for(let i=0;i<24;i++){ if(burnt&&i%4===0) continue; const t=(i+.5)/24*2*PI; M.push([at(GEO(1.3*k,.06,.4),Math.sin(t)*(HPR*k-1.2),.17,Math.cos(t)*(HPR*k-1.2),0,t,0),w]); } [[-1.5,-1.05,-2.1,2.1],[1.05,1.5,-2.1,2.1],[-1.05,1.05,-.24,.24]].forEach(([a,b,c,d])=>M.push([at(GEO((d-c)*k,.06,(b-a)*k),(c+d)/2*k,.18,(a+b)/2*k),w])); add(H.merge(M),burnt?m.any:m.sign,o[0],o[1],o[2],g); };
  const helipad=()=>{ deck(undefined,[HPX,HPY,HPZ]); add(cy(HPR+.15,HPR+.15,.5,32),m.dark,HPX,HPY-.32,HPZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; add(new THREE.SphereGeometry(.16,6,4),m.lamp,HPX+Math.sin(t)*(HPR+.1),HPY+.2,HPZ+Math.cos(t)*(HPR+.1)).name='padLamp'+(i%4); } const N=[],S=[]; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; N.push([at(GEO(1.18,.08,1.0),HPX+Math.sin(t)*(HPR+.5),HPY-.05,HPZ+Math.cos(t)*(HPR+.5),.28,t,0),shade(i%2?C.TURQ[1]:C.CREAM[0],.08)]); } mesh(N); table(S); mesh(S);
    const R=[]; bb(R,LX0+.5,LX1-1.2,HPY-.2,HPY+.05,LZ0-2.4,LZ0,[150,156,156]); [LX0+.5,LX1-1.2].forEach(x=>[.55,1.1].forEach(h=>R.push([bg([x,HPY+h,LZ0-2.4],[x,HPY+h,LZ0],.05,.05,4),YEL]))); mesh(R); };
  // lift core: travertine with a pointed window on each front
  const liftcore=(glass=1)=>{ const A=[[(LZ0+LZ1)/2,WH+1.4]],B=[[(LX0+LX1)/2,WH+1.4]]; C.box(core,WH+.1,LH,'trav',{core:m.black,hx:C.archholes(A,1.6,3),hz:C.archholes(B,1.6,3)}); C.archwins(face('x',LX1),A,1.6,3,{glass,warm:.5}); C.archwins(face('z',LZ1),B,1.6,3,{glass,warm:.5}); C.doors(flip(face('z',LZ0)),(LX0+LX1)/2-.3,1.3,2.4,{y0:HPY-.1}); };
  // emergency wing: pointed windows and a band of tile, wide arched doors under the vaults, a raised board over them
  const erwall=(glass=1)=>{ const FX=face('x',EX1),FZ=face('z',EZ1),A=[[-4,.9],[5.9,.9],[9.7,.9],[12.9,.9]],D=[[1.4,.05]],B=C.spread(EX0+.3,EX1-.3,3).map(s=>[s,.9]); block(EX0,EX1,EZ0,EZ1,0,EH,m.black); C.archwins(FX,A,2.1,5.4,{glass,warm:.25,ny:3}); C.archwins(FX,D,4,5.2,{glass,warm:.6,sill:0,ny:3}); C.archwins(FZ,B,2.1,5.4,{glass,warm:.25,ny:3}); C.wall(FX,EZ0,EZ1,.02,EH,'trav',{holes:[...C.archholes(A,2.1,5.4),...C.archholes(D,4,5.2)]}); C.wall(FZ,EX0,EX1,.02,EH,'trav',{holes:C.archholes(B,2.1,5.4)}); if(glass){ C.frieze(FZ,EX0,EX1,8.2,{h:1.05,d:.25,size:1.05}); C.frieze(FX,EZ0,EZ1,8.2,{h:1.05,d:.25,size:1.05}); } };
  // ambulance canopy: three pointed vaults on slim columns, tiled gables to the sun
  const e3=(CZ1-CZ0)/3, posts=[0,1,2,3].map(i=>[CX1-.5,CZ0+.35+i*(CZ1-CZ0-.7)/3]), canopy=(done=1)=>{ const L=[]; posts.forEach(([x,z])=>{ L.push([at(cy(.42,.42,.5,12),x,.25,z),C.TRAV[1]],[at(cy(.27,.3,CH-1,12),x,(CH-.4)/2,z),C.TRAV[2]],[at(cy(.55,.3,.5,12),x,CH-.55,z),C.TURQ[1]]); }); if(done){ for(const z of posts.map(p=>p[1])) for(let x=EX1;x<CX1-.2;x+=1.6) bb(L,x+.01,Math.min(CX1,x+1.59),CH-.35,CH+.12,z-.3,z+.3,shade(pick(C.TRAV),.08)); } mesh(L); if(!done) return; C.barrel(CN.x0,CN.x1,CN.z0,CN.z1,CH+.1,{ax:'x',n:3,h:CV,kind:'trav',pattern:'ribs',ends:'tile',ov:.25,k:.8,team:1}); };
  // entrance hall: tiled portal, two windows, dome over it
  const entrance=(glass=1,{portal={}}={})=>{ const F=face('z',AF),X=flip(face('x',AX0)),P=[[AX0+1.7,1],[AX1-1.6,1]]; block(AX0,AX1,AZ0,AF,0,AH,m.black); C.archwins(F,P,1.7,5,{glass,warm:.3,ny:3}); const h=C.iwan(F,PX,PW,PT,{d:PD,bk:.8,yb:AH+.6,b:.85,aw:4.6,ah:8.4,n:3,...portal}); C.wall(F,AX0,AX1,.02,AH,'trav',{holes:[h,...C.archholes(P,1.7,5)]}); C.wall(X,AZ0,AF,.02,AH,'trav'); };
  const dome=(o={})=>C.dome(PX,(AZ0+AF)/2-.3,AH+.05,DR0-.2,{drum:1.5,...o});
  const plantwall=(glass=1,{raw=0}={})=>{ const FX=face('x',PX1),FZ=face('z',PZ1),D=[-14.2,-8.8,0,5.0],U=[[-13,7.6],[-9.4,7.6]],V=[[3.4+EX1-3,7.6]]; block(PX0,PX1,PZ0,PZ1,0,PH,m.black); C.archwins(FX,U,2.4,4.2,{fill:'dark'}); C.archwins(FZ,V,1.8,4.2,{fill:'dark'}); if(glass){ U.forEach(([s])=>C.louvres(FX,s-1.15,s+1.15,7.7,10.3)); } C.wall(FX,PZ0,PZ1,.02,PH,'buff',{glaze:raw?0:1,holes:[D,...C.archholes(U,2.4,4.2)]}); C.wall(FZ,PX0,PX1,.02,PH,'buff',{glaze:raw?0:1,holes:C.archholes(V,1.8,4.2)}); C.wall(flip(face('z',PZ0)),PX0,PX1,.02,PH,'buff',{k:1.2}); if(glass) C.frieze(FX,PZ0,PZ1,12.9,{h:.95,d:.25,size:.95}); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const slabs=(mt=m.slab)=>{ block(WX0,WX1,WZ0,WZ1,0,.6,mt); block(EX0,CX1,CZ0,CZ1,0,.3,mt); block(EX0,EX1,EZ0,EZ1,0,.4,mt); block(PX0,PX1,PZ0,PZ1,0,.4,mt); block(AX0,AX1,AZ0,AZ1,0,.3,mt); };
  return {C,flip,hboard,wardwall,corner,table,deck,helipad,liftcore,erwall,canopy,entrance,dome,plantwall,inn,slabs};
};

registerBuilding({ id:'ir-hospital', name:'Iranian Hospital', role:'Heals infantry and crews · 3 × 3 tiles', dist:100, ty:15, seed:73,
// the helipad's rim lights run round the deck, one in four dark at a time, and the ambulance's roof bar flashes blue
anim:{ frames:8, fps:6, run(root,t){ const f=Math.round(t*8)%8; root.traverse(o=>{ const r=/^padLamp(\d)$/.exec(o.name); if(r) o.visible=+r[1]!==f%4; if(o.name==='barOn') o.visible=f%2===0; if(o.name==='barOff') o.visible=f%2===1; }); } },

build(H){
  const K=kit(H), {C}=K, {THREE,add,m,cy,at,bg,bb,shade,pick,face,unit,mesh,GEO,block,pipe,silo,stack,shutter,hazard,YEL,BLU,drum,wheels,place,stairs,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- ward block, helipad and lift core ----------
  { K.wardwall(); K.hboard(face('x',WX1),-11.8,26.4,4.8); K.hboard(face('z',WZ1),-12,26.4,4.8); const y=C.seamroof(RF.ward).top; K.helipad(); C.evapcoolers(-11.4,4.4,y,{n:2,ax:'x',k:1.25}); C.watertanks(-13.4,-1.4,y,{n:1,k:1.2}); unit(-9.4,y,-13,2.4,1.2,2.2); C.evapcoolers(-4.4,-12.8,y,{n:2,ax:'x',k:1.25}); K.liftcore(); const t=C.seamroof(RF.core).top; add(bg([LX0+1,t,LZ1-1],[LX0+1,t+6,LZ1-1],.07,.05,6),m.steel); add(new THREE.SphereGeometry(.2,6,4),m.lamp,LX0+1,t+6.1,LZ1-1); C.watertanks(-3.2,3.9,t,{n:1,k:1});
    { const x=-14.2,z=-14.2,W=[]; add(bg([x,WH+.9,z],[x,WH+7,z],.08,.08,6),m.steel); for(let i=0;i<5;i++){ const r=.45-i*.06; W.push([at(cy(r,r-.05,.7,10),x+.2+i*.68,WH+6.5-i*.08,z+.2,0,0,-PI/2-.1),i%2?[240,240,236]:[226,104,40]]); } mesh(W); } }

  // ---------- emergency wing: board, vaults over the ambulance bay, roof garden with a pool ----------
  { K.erwall(); const FX=face('x',EX1), y=C.seamroof(RF.er).top, w=13.6, T='بیمارستان'; block(EX1-.6,EX1+.2,1.4-w/2,1.4+w/2,EH-.6,EH+3.3,m.white); C.hsign(face('x',EX1+.2),1.4,EH+1.35,T,{size:(w-.4)/(C.textw(T,1)+.8),pad:.4}); C.wall(C.flip(face('x',EX1-.62)),1.4-w/2,1.4+w/2,y,EH+3.3,'trav'); C.merlons(face('x',EX1+.2),1.4-w/2,1.4+w/2,EH+3.3,{w:1.2,h:.9,d:.7,cols:C.TRAV});
    C.pool(1.2,5.6,8.4,12.4,{y:y-.1,h:.5}); [[.6,14],[6.9,13.6],[6.9,9]].forEach(([x,z])=>C.planter(x,z,{y:y-.05,w:1.35})); C.planter(.6,7.4,{kind:'cypress',y:y-.05,w:1.1,plant:4}); C.evapcoolers(3.4,-3,y,{n:3,k:1.3}); C.evapcoolers(6.4,-3,y,{n:2,k:1.3});
    K.canopy(); [CZ0+2.3,1.4,CZ1-2.3].forEach(z=>H.bx(EX1+1,CX1-1.8,CH+.9,CH+1,z-.25,z+.25,m.lamp)); lampAt(face('z',EZ1),2.4,7); lampAt(FX,11.3,7);
    { const B=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(B,EX1+.05+i*1.28,EX1+1.28*(i+1)-.03,0,.12,CZ0-.3+j*2.3+.03,CZ0-.3+(j+1)*2.3-.03,shade(pick(C.TRAV),.12)); [CZ0+.3,1.4,CZ1-.3].forEach(z=>bb(B,EX1+.8,CX1-.4,.12,.15,z-.08,z+.08,YEL)); mesh(B); }
    { const A=[],x=13.0,z=2.1; bb(A,-3.0,-.1,.55,3.0,-1.15,1.15,[238,239,235]); bb(A,-.1,1.6,.55,2.2,-1.1,1.1,[238,239,235]); bb(A,.9,1.65,1.4,2.1,-1.0,1.0,[84,128,140]); bb(A,-3.05,1.7,1.1,1.5,-1.2,1.2,GREEN); bb(A,-2.6,-1.7,1.6,2.6,1.16,1.2,[84,128,140]); for(let i=0;i<3;i++) bb(A,-3.0+i*.98,-2.12+i*.98,3.0,3.06,-1.1,1.1,[214,216,212]); bb(A,1.6,1.72,.7,1.0,-.9,.9,[230,220,180]); wheels(A,[[-2.2,-1.05],[-2.2,1.05],[.8,-1.05],[.8,1.05]],.5,.32); place(A,x,z,PI);
      const a=[],b=[]; bb(a,-2.2,-1.0,3.0,3.2,-.6,.6,[90,170,255]); bb(b,-2.2,-1.0,3.0,3.2,-.6,.6,[40,110,180]); const g=mesh(a,m.sign), d=mesh(b); [g,d].forEach(o=>{ o.position.set(x,0,z); o.rotation.y=PI; }); g.name='barOn'; d.name='barOff'; g.visible=false; } }

  // ---------- entrance hall: tiled portal and dome ----------
  { K.entrance(1,{portal:{team:1,merlons:1}}); C.seamroof(RF.ent); K.dome(); stairs(face('z',AZ1),PX-2.8,PX+2.8,0,2,.16,.6,C.TRAV[1]); C.planter(PX+4.9,14.2,{kind:'cypress',plant:5,w:1.3}); C.planter(PX-4.9,14.2,{kind:'cypress',plant:5,w:1.3}); lampAt(face('z',AF),AX1-1.6,7); }

  // ---------- plant block, oxygen tank ----------
  { K.plantwall(); const FX=face('x',PX1), y=C.seamroof(RF.plant).top; shutter(FX,-13.4,-9.6,.1,4.4,[44,140,130]); hazard(FX,-14,-13.4,0,4.5,0,.55,1); hazard(FX,-9.6,-9,0,4.5,0,.55,1); FX.bx(-14.2,-8.8,4.4,4.9,0,.9,m.steel); C.doors(FX,-7.7,1.1,2.4); unit(2.6,y,-10.8,3.4,1.6,5.0,2); C.evapcoolers(9.6,-9.4,y,{n:2,k:1.3}); C.watertanks(6.6,-9.4,y,{n:2,k:1.2}); [[10.4,25,.85],[8,23,.75]].forEach(([x,h,r])=>C.bstack(x,-13.4,h,r,{y0:y-.2,rings:[.55],band:0})); lampAt(FX,-11.5,5.4);
    silo(OXX,OXZ,1.15,8.6,{y0:.9,q:[238,240,236],rows:5,n:14}); const T=[]; [[-.8,-.8],[.8,-.8],[-.8,.8],[.8,.8]].forEach(([a,b])=>T.push([bg([OXX+a,0,OXZ+b],[OXX+a*.6,1.1,OXZ+b*.6],.12,.12,6),[200,204,204]])); bb(T,PX1+.2,15.8,0,.18,PZ0+.2,PZ1-1.2,C.BETON[1]); for(let i=0;i<4;i++) bb(T,PX1+.6,PX1+1.0,.2,4.2,-8.8+i*.55,-8.55+i*.55,[200,206,208]); for(let z=PZ0+.4;z<=PZ1-1.2;z+=1.6) T.push([bg([15.6,.1,z],[15.6,2.2,z],.05,.05,4),[150,156,156]]); [.9,2.1].forEach(h=>T.push([bg([15.6,h,PZ0+.4],[15.6,h,PZ1-1.2],.04,.04,4),[150,156,156]])); [[13.3,-14.4]].forEach(([x,z])=>{ bb(T,x-.6,x+.6,.18,.33,z-.6,z+.6,[176,140,90]); bb(T,x-.55,x+.55,.33,1.38,z-.55,z+.55,shade([214,206,186],.2)); }); drum(T,13.6,-6.2,[196,176,136]); mesh(T); }
  mesh(L); mesh(Q,m.sign); tufts([[15.6,12],[-15.4,15.2],[15.4,-15.2],[9.6,15.4]]);
},

// 1: podium slab, lift core starting, first concrete columns, first courses of the entrance and the plant block, bricks and tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,shade,pick,YEL,block,face}=H, L=[], raw=(F,a,b,h)=>C.wall(F,a,b,.02,h,'buff',{cols:C.RAW}); K.slabs(); C.box(core,.6,4.6,'conc',{core:m.slab,len:1.5,h:1}); C.cframe(K.inn(ward,.4),[5],{y0:.6,nx:4,nz:6,upto:.62,w:.6}); C.cframe(K.inn(plant,.4),[4.6],{y0:.4,upto:.5,w:.55});
  raw(face('z',EZ1),EX0,EX1,1.9); raw(face('x',EX1),CZ1,EZ1,1.9); block(EX0,EX1-.02,EZ1-.5,EZ1-.02,.3,1.8,m.slab); block(EX1-.5,EX1-.02,CZ1,EZ1,.3,1.8,m.slab); [[PX-PW/2,PX-2.4],[PX+2.4,PX+PW/2]].forEach(([a,b])=>{ block(a+.05,b-.05,AF-.4,AZ1-.05,.2,3,m.black); raw(face('z',AZ1),a,b,3.1); C.wall(face('x',b),AF-.4,AZ1,.02,3.1,'buff',{cols:C.RAW}); });
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,.4+i*1.5,1.8+i*1.5,.42+k*.55,.93+k*.55,-3+j*1.3,-1.8+j*1.3,shade(pick(C.RAW),.12)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,5.6+i*.9,6.4+i*.9,.42+k*.4,.78+k*.4,1.6,3.6,shade(pick(i%2?C.TURQ:C.TEAL),.14)); for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,1.4+i*.24,1.5+i*.24,.7+k*.2,.82+k*.2,1.4,7.2,shade(C.REBAR,.3)); [2.6,6].forEach(z=>bb(L,1.2,3.2,.4,.7,z-.15,z+.15,[150,116,74]));
  [[CX1-.3,CZ1-.3],[CX1-.3,CZ0+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,.3,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(14.4,10.8,0);
},

// 2: ward skeleton floor by floor with two floors of pointed bays closed, podium skeletons, portal in raw brick with the ribs of the dome behind, columns of the canopy, tower crane
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bb,bg,shade,lattice,add,cy,face}=H; K.slabs();
  K.wardwall(2,{glass:0}); C.cframe(K.inn(ward,.4),FL.slice(2),{y0:FL[2]-3.9,nx:4,nz:6,w:.6}); C.cframe(K.inn(ward,.4),[WH-.4],{y0:FL[4],nx:4,nz:6,w:.6,slabs:0,props:0}); C.roofframe({...RF.ward,part:.35}); C.box(core,FL[2],WH+2.6,'conc',{core:m.slab,len:1.5,h:1});
  C.cframe(K.inn(er),[5.2],{y0:.4,nx:3,nz:5}); C.cframe(K.inn(er),[EH-.4],{y0:5.2,nx:3,nz:5,slabs:0,props:0}); C.roofframe({...RF.er,part:.3}); C.cframe(K.inn(plant),[4.8,9.4],{y0:.4,nx:3,nz:2}); C.cframe(K.inn(plant),[PH-.4],{y0:9.4,nx:3,nz:2,slabs:0,props:0}); C.roofframe({...RF.plant,part:.4}); K.canopy(0); C.roofframe({...RF.can,part:.35});
  K.entrance(0,{portal:{part:'frame'}}); C.roofframe({...RF.ent,part:1,prop:.4}); K.dome({part:'frame',share:.3});
  { const A=[],X=11.6,Z=-3.4,top=WH+9; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(A,[X+4,top+1,Z],[X-20,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); bb(A,X+2.2,X+4.4,top+.2,top+1.8,Z-1,Z+1,[200,200,196]); bb(A,X-1.2,X-.2,top-.4,top+1.2,Z-.5,Z+.5,[222,160,38]); A.push([bg([X-14,top+.5,Z],[X-14,WH+4.2,Z],.06,.06,4),[40,40,40]]); bb(A,X-15.2,X-12.8,WH+3,WH+4.2,Z-.9,Z+.9,shade(C.RAW[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,X+3,top+1.95,Z); }
  scaffold(face('z',EZ1),EX0+.3,EX1-.3,EH-1); siteboard(14.4,10.8,0);
},

// 3: four floors of bays closed with dark openings, top floor open, helipad table up but no deck, portal tiled half way, dome in bare brick, canopy vaults in brick
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,unit,face}=H; K.slabs(); K.wardwall(4,{glass:0}); C.solid(K.inn(ward,1.4),FL[4],WH-.6,m.black); C.cframe(K.inn(ward,.4),[WH-.3],{y0:FL[4],nx:4,nz:6,w:.6,slabs:0,props:0}); C.roofframe({...RF.ward,part:.7,prop:2.6}); { const L=[]; K.table(L,{legs:0}); mesh(L); } K.liftcore(0); C.seamroof({...RF.core,band:0,merlons:0});
  K.erwall(0); C.seamroof(RF.er); K.canopy(0); C.roofframe({...RF.can,part:.6}); K.entrance(0,{portal:{tiled:.55}}); C.seamroof({...RF.ent,band:0}); K.dome({part:'frame',share:.72}); K.plantwall(0,{raw:1}); C.seamroof(RF.plant); unit(2.6,PH+.14,-10.8,3.4,1.6,5.0,2);
  scaffold(face('z',WZ1),WX0+.4,-9.6,WH-1.4,.7); siteboard(14.4,10.8,0);
},

// hit: ward torn open from the top with its lower bays still standing, helipad deck tipped off its table, dome burst, portal broken, canopy vaults down on the bay
destroyed1(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,bb,bg,at,cy,GEO,shade,pick,J}=H, L=[], BW=C.soot(C.TRAV), BB=C.soot(C.BETON), HP={cols:[...C.HEAP,...BW]}, w={glass:0,burnt:1};
  scorch(-15.6,15.6,-15.6,15.6); K.slabs(m.deck); C.solid(ward,.4,FL[0]+.4,m.dark,-.5); const FX=face('x',WX1), FZ=face('z',WZ1);
  C.brokenwall(FX,WZ0,SX,s=>27.5-Math.abs(s+12)*.8,{kind:'trav',t:.6,holes:C.archholes([[-11.8,15.6]],2.7,7.6)}); C.archwins(FX,[[-11.8,15.6]],2.7,7.6,w); C.brokenwall(FZ,WX0,SZ,s=>25.5-Math.abs(s+13)*.5,{kind:'trav',t:.6,holes:C.archholes([[-12,11.4]],2.7,11.6)}); C.archwins(FZ,[[-12,11.4]],2.7,11.6,w); C.brokenwall(FX,SX,WZ1,s=>FL[0]+.4,{kind:'trav',t:.6}); C.brokenwall(FZ,SZ,WX1,s=>FL[0]+.4,{kind:'trav',t:.6});
  C.eggcrate(FX,SX,WZ1,FL[0],FL[2],{nx:5,ny:2,d:BD,t:.5,cols:BW,glass:0,gone:.12}); C.eggcrate(FX,SX,SX+9,FL[2],FL[4],{nx:3,ny:2,d:BD,t:.5,cols:BW,glass:0,gone:.3}); C.eggcrate(FZ,SZ,WX1,FL[0],FL[2],{nx:3,ny:2,d:BD,t:.44,cols:BW,glass:0,gone:.12}); K.corner(FL[0],FL[2],BW); C.teamline(face('z',WZ1),WX0+.4,WX0+3.6,24.4,{d:.7});
  C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>27-Math.abs(s+4)*.5,{kind:'trav',t:.6}); C.brokenwall(face('z',WZ0+.6),WX0,WX1,s=>28.6-Math.abs(s+8)*.6,{kind:'trav',t:.6});
  FL.slice(0,4).forEach((y,k)=>{ for(let i=0;i<5;i++) for(let j=0;j<6-k;j++) if((i*5+j*3+k)%7) L.push([at(GEO(2.45,.34,3.3),WX0+1.8+i*2.4,y-.2+J(.2),WZ0+2.2+j*3.3,J(.07),0,J(.07)),shade(pick(BB),.2)]); }); C.cframe({x0:WX0+.8,x1:WX1-.9,z0:WZ0+.8,z1:-2.4},[14,18.2,22.4,25.6],{y0:.5,nx:3,nz:3,w:.55,slabs:0,props:0});
  [[-4.2,-4.2],[-4.2,4.2]].forEach(([a,b])=>L.push([bg([HPX+a,25,HPZ+b],[HPX+a+.6,HPY-2.6,HPZ+b],.22,.22,6),[120,120,114]])); { const g=H.group(HPX+1.6,24.8,HPZ+1); g.rotation.set(.18,0,-.62); K.deck(g,[0,0,0],{burnt:1,n:16,skip:(i,j)=>j===2&&i%7===5}); H.add(cy(HPR,HPR,.3,24),m.rub,0,-.3,0,g); }
  // emergency wing, vaults fallen, burnt ambulance
  { const F=face('x',EX1),A=[[-4,.9],[9.7,.9],[12.9,.9]],B=[[1.1,.9],[4,.9]]; C.archwins(F,A,2.1,5.4,w); C.brokenwall(F,EZ0,EZ1,s=>s<-1.6?7.8:s<6?3:8.8-Math.abs(s-11)*.3,{kind:'trav',t:.6,holes:C.archholes(A,2.1,5.4)}); C.archwins(face('z',EZ1),B,2.1,5.4,w); C.brokenwall(face('z',EZ1),EX0,EX1,s=>8-Math.abs(s-3)*.35,{kind:'trav',t:.6,holes:C.archholes(B,2.1,5.4)}); C.brokenwall(face('x',EX0+.6),WZ1,EZ1,s=>8.2,{kind:'trav'}); C.brokenroof({...RF.er,over:0,y:EH-3,keep:.42,drop:6}); K.canopy(0);
    C.lay(()=>C.barrel(-3,3,-2.2,2.2,0,{ax:'x',h:CV,kind:'trav',pattern:0,ends:'tile',ov:.2,k:.8,cols:BW}),[11.8,.5,-2.6],[.1,.12,.2]); C.brokenroof({...RF.can,z0:CZ1-4.6,n:1,y:CH-.6}); bb(L,10.2,15.2,.3,2.2,.8,3,[62,60,56]); bb(L,13.4,15,.3,1.8,.9,2.9,[50,48,46]); C.sherds(EX1,CX1,CZ0,CZ1,40,{h:.9,k:1.3}); }
  { const U=[[-13,7.6]],V=[[EX1+.4,7.6]]; C.brokenwall(face('x',PX1),PZ0,PZ1,s=>s<-11?12.4:6.8,{t:.6,holes:[[-14,-9,0,4.6],...C.archholes(U,2.4,4.2)]}); C.archwins(face('x',PX1),U,2.4,4.2,w); C.brokenwall(face('z',PZ1),PX0,PX1,s=>9.4-Math.abs(s-5)*.5,{t:.6}); C.brokenwall(face('z',PZ0+.6),PX0,PX1,s=>11,{t:.6}); C.brokenroof({...RF.plant,y:PH-4.2,keep:.42,drop:9}); C.bstack(10.4,-13.4,19,.85,{full:25,part:'broken'}); }
  { const F=face('z',AF); H.block(AX0+.5,AX1-.5,AZ0,AF-.6,.3,AH-1.6,m.dark); C.brokenwall(F,AX0,AX1,s=>7.4-Math.abs(s+8)*.2,{kind:'trav',t:.5}); C.iwan(F,PX,PW,PT,{d:PD,bk:.8,yb:AH-1,b:.85,aw:4.6,ah:8.4,part:'broken'}); K.dome({part:'broken'}); }
  H.silo(OXX,OXZ,1.15,5.2,{y0:0,q:[150,148,140],rows:3,n:14,dome:0}); mesh(L);
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,13,170,{ember:.1,...HP}); rubble(EX0+.4,EX1-.4,EZ0+.4,EZ1-.4,3.2,120,{ember:.08,...HP}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,3,80,HP);
},

// low heap of travertine and brick; the helipad disc lies on top, a few bays of the ward, a piece of the dome and the green H board in the rubble
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,GEO,shade}=H, BW=C.soot(C.TRAV), HP={cols:[...C.HEAP,...BW,[222,214,196]]};
  scorch(-15.6,15.6,-15.6,15.6); K.slabs(m.deck); C.brokenwall(face('x',WX0+.6),WZ0,WZ1,s=>4+1.6*Math.sin(s*.5),{kind:'trav',t:.6}); C.brokenwall(face('z',WZ0+.6),WX0,PX1,s=>3.4+1.8*Math.sin(s*.4+2),{kind:'trav',t:.6}); C.brokenwall(face('x',EX1),EZ0,EZ1,s=>1.2+1.2*Math.sin(s*.8),{kind:'trav'}); C.brokenwall(face('z',EZ1),EX0,EX1,s=>1.6+1.2*Math.sin(s),{kind:'trav'});
  H.block(SZ+.3,WX1-.1,WZ1-.8,WZ1,0,3.9,m.dark); C.eggcrate(face('z',WZ1),SZ,WX1,.3,4.4,{nx:3,ny:1,d:BD,t:.44,cols:BW,glass:0,gone:.2}); C.brokenwall(face('x',WX1),-2,WZ1+.4,s=>3.2+s*.25,{kind:'trav',t:.6});
  rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,5.8,260,HP); rubble(EX0,EX1,EZ0,EZ1,2.4,130,HP); rubble(EX1,CX1,CZ0,CZ1,1.6,60,HP); rubble(PX0,PX1,PZ0,PZ1,2.4,100,HP); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,1.6,80,HP);
  { const g=H.group(HPX+.5,4.4,HPZ-.5); g.rotation.set(.12,0,-.22); K.deck(g,[0,0,0],{burnt:1,n:16,k:.9,skip:(i,j)=>j===2&&(i===3||i===4)}); }
  C.lay(()=>C.dome(0,0,0,2.9,{drum:0,part:'broken',core:0}),[-8.6,1,10.6],[.5,.3,-.35],.95); C.sherds(-14,-2,8,15,46,{h:1.4,k:1.3}); C.sherds(EX0,CX1,-5,14,50,{h:1.6,k:1.3});
  { const L=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) L.push([GEO(.3,1.3,1.3).translate(0,-1.32+i*1.32,-1.32+j*1.32),shade(GREEN.map(a=>a*.8),.08)]); const q=[226,222,208]; L.push([GEO(.42,3,.62).translate(0,0,-.95),q],[GEO(.42,3,.62).translate(0,0,.95),q],[GEO(.42,.62,1.4),q]); const g=mesh(L); g.position.set(5.6,2.2,9); g.rotation.set(0,.3,.5); }
}});
}
