// Armory (game id `armory`), 3 × 3 tiles. Stores ammunition and missiles, researches weapon upgrades.
// Shape comes from the job: three precast concrete igloo magazines half buried in earth berms, each closed by a
// thick headwall with a heavy sliding blast door facing the sun; an open transfer shed with an overhead crane and a
// loading dock; a missile on its trailer at the open door, shells on pallets; four lightning masts with catenary wires.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const IX0=-16.4, IX1=2.6, IW=4.2, IR=5.8;                       // igloo arch: from the back wall to the headwall, half width, rise
const IZ=[-9.8,.2,10.2];                                         // igloo centre lines
const HW=4.65, HH=7.4, HT=1.1;                                    // headwall half width, height, thickness
const DW=2.1, DH=4.6;                                            // door opening half width and height
const BH=3.2;                                                    // earth berm height along the arches
const SX0=7.6, SX1=17, SZ0=-17, SZ1=-6.8, SE=8.8, SR=2.0;        // transfer shed
const MAST=[[-17.6,-14.6],[-17.6,16.2],[5.4,-14.6],[-4.2,16.7]], MH=16.5;   // lightning masts: galvanised lattice towers
const OX0=8.4, OX1=16.8, OZ0=-6.6, OZ1=-1.8, OE=7.4;             // two-storey munitions office annexed to the transfer shed
const TURF=[[116,128,52],[100,114,44],[128,138,60],[92,106,40],[108,122,48],[84,98,38]];
const SHELL=[[150,148,142],[140,138,133],[160,157,150],[132,131,127],[146,143,136]];
const ex=(t)=>[-Math.cos(t)*IW,Math.sin(t)*IR];                  // arch profile (z offset, height) at angle t

registerBuilding({ id:'armory', name:'Armory', role:'Stores munitions and researches weapon upgrades · 3 × 3 tiles', dist:90, ty:7, seed:88,

build(H){
  const {skin,CONC,STEEL,GLASS,WARM,THREE,add,extrude,root,m,PI,R,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,unit,mesh,GEO,block,flat,gable,pipe,rounds,c8,drum,wheels,YEL,RED,GRN,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, W=[214,220,222], DK=[52,60,66], LT=[255,226,160], OD=[[104,112,90],[96,104,84],[112,120,96]];
  const lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  IZ.forEach((cz,k)=>{ arch(H,cz); berm(H,cz,k); headwall(H,cz,k,k===1); });

  // ---------- transfer shed: open portal frames, sheeted back wall, overhead crane over a loading dock ----------
  { const FX=face('x',SX1); gable(SX0,SX1,SZ0,SZ1,SE,SR,'z',m.slab,{ov:.7,tw:1.4,th:1.7});
    const PZ=[SZ0+.3,-13.6,-10.2,SZ1-.3]; { const L=[]; PZ.forEach(z=>[SX0+.3,SX1-.3].forEach(x=>bb(L,x-.25,x+.25,0,SE,z-.25,z+.25,STEEL[0]))); [SX0+.3,SX1-.3].forEach(x=>bb(L,x-.3,x+.3,SE-.5,SE,SZ0,SZ1,STEEL[1])); PZ.forEach(z=>bb(L,SX0,SX1,SE-.45,SE-.05,z-.2,z+.2,STEEL[1])); mesh(L,m.beam); }
    block(SX0,SX1,SZ0,SZ0+.3,0,SE,m.slab); skin(face('z',SZ0+.3),SX0+.1,SX1-.1,.05,SE-.05,{tw:1.2}); skin(flip(face('z',SZ0)),SX0+.1,SX1-.1,.05,SE-.05,{tw:1.2});
    { const F=face('z',SZ1); skin(F,SX0+.5,SX1-.5,SE+.05,SE+SR-.1,{top:x=>SE+SR*(1-Math.abs(x-(SX0+SX1)/2)/((SX1-SX0)/2))-.15,tw:1.2}); } trim(FX,SZ0,SZ1,SE-.25,.55); trim(face('z',SZ1),SX0,SX1,SE-.25,.55);
    // dock: raised slab with a yellow edge, steps, shell pallets and crates on it
    { const L=[]; bb(L,SX0+.8,SX1-.5,0,1.2,SZ0+.6,SZ1-.6,[176,174,168]); for(let i=0;i<14;i++) bb(L,SX1-.55,SX1-.45,.05,1.15,SZ0+.6+i*.66,SZ0+1.2+i*.66,i%2?[26,24,20]:YEL); for(let i=0;i<3;i++) bb(L,SX1-.5,SX1-.5+.35*(3-i),0,.4*(i+1),-8.8,-7.4,[166,164,158]); mesh(L); const P=[]; [[10.2,-14.6],[12.6,-14.6],[10.2,-12.2]].forEach(([x,z])=>{ rounds(P,x,z); }); P.forEach(e=>e[0].translate(0,1.2,0)); mesh(P);
      const C=[]; for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<3;k++) bb(C,13.6+i*.9,14.4+i*.9,1.2+k*.5,1.66+k*.5,-15.8+j*1.3,-14.65+j*1.3,shade(pick(OD),.2)); mesh(C); }
    // overhead crane: rails on brackets, yellow bridge girder, hoist lifting a crate of shells
    { const L=[],Yq=[222,160,38],yr=SE-1.4; [SX0+.7,SX1-.7].forEach(x=>{ bb(L,x-.2,x+.2,yr-.4,yr,SZ0+.3,SZ1-.3,STEEL[1]); PZ.forEach(z=>bb(L,x-.2,x+.2,yr-1.0,yr-.4,z-.15,z+.15,STEEL[0])); }); const bz=-11.6; bb(L,SX0+.5,SX1-.5,yr,yr+.9,bz-.5,bz+.5,Yq); [SX0+.5,SX1-1.6].forEach(x=>bb(L,x,x+1.1,yr-.2,yr+.5,bz-.9,bz+.9,[60,64,66])); bb(L,11.4,12.6,yr-.7,yr,bz-.6,bz+.6,[60,64,66]); [-.25,.25].forEach(o=>L.push([bg([12+o,yr-.7,bz],[12+o,4.6,bz],.05,.05,4),[40,40,40]])); bb(L,11.6,12.4,4.1,4.6,bz-.3,bz+.3,YEL);
      [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([12+a*.9,3.2,bz+b*.7],[12,4.1,bz],.04,.04,3),[40,40,40]])); bb(L,11.0,13.0,2.6,2.8,bz-.9,bz+.9,[70,78,52]); for(let i=0;i<3;i++) for(let j=0;j<2;j++) L.push([at(cy(.22,.24,.5,9),11.5+i*.5,3.05,bz-.35+j*.7),[214,160,52]]); mesh(L); }
    { const L=[],Q=[]; lamp(L,Q,FX,-15.2,6.4); lamp(L,Q,FX,-9.0,6.4); pipe(L,[[SX1+.3,SE-.2,SZ0+.4],[SX1+.3,.2,SZ0+.4]],.13,W); mesh(L); mesh(Q,m.sign); } }

  // ---------- missile on its trailer, backing up to the open door; shells and crates along the apron ----------
  { const L=[],z=IZ[1],y=2.35,TR=[48,50,48]; bb(L,6.2,14.2,.95,1.3,z-1.25,z+1.25,TR); bb(L,14.2,16.4,.7,.95,z-.25,z+.25,TR); bb(L,16.2,16.6,.4,1.0,z-.4,z+.4,TR); [13.4].forEach(x=>[-1,1].forEach(o=>bb(L,x-.1,x+.1,0,1.0,z+o*.9-.1,z+o*.9+.1,DK))); wheels(L,[[6.9,z-1.05],[6.9,z+1.05],[8.0,z-1.05],[8.0,z+1.05],[9.1,z-1.05],[9.1,z+1.05]],.5,.4);
    [7.4,10.4,12.8].forEach(x=>{ bb(L,x-.3,x+.3,1.3,1.9,z-.9,z+.9,YEL); }); const BODY=[[118,128,100],[110,120,94],[124,134,106]]; for(let i=0;i<5;i++) L.push([at(cy(.72,.72,1.38,16),6.0+i*1.4+.7,y,z,0,0,PI/2),shade(pick(BODY),.1)]); [7.4,10.2].forEach(x=>L.push([at(cy(.74,.74,.12,16),x,y,z,0,0,PI/2),[30,30,28]]));
    L.push([at(new THREE.ConeGeometry(.72,2.0,16),14.0,y,z,0,0,-PI/2),[226,226,218]]); for(let k=0;k<4;k++){ const a=k*PI/2+PI/4; L.push([at(GEO(1.3,.08,1.0),6.4,y+Math.sin(a)*1.05,z+Math.cos(a)*1.05,a,0,0),[96,104,84]]); } mesh(L);
    const P=[]; [[5.2,-11.2],[5.2,-8.8],[7.4,-11.2]].forEach(([x,q])=>rounds(P,x,q)); [[5.4,9.6],[5.4,12.0]].forEach(([x,q])=>rounds(P,x,q,.8)); for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++) bb(P,6.4+i*.95,7.25+i*.95,.05+k*.5,.5+k*.5,13.2+j*1.25,14.3+j*1.25,shade(pick(OD),.2)); drum(P,5.0,-5.6,GRN); drum(P,6.2,-5.8,GRN); drum(P,5.6,-4.6,RED); rounds(P,9.6,12.6); rounds(P,9.6,15.0,.8); mesh(P); H.forklift(12.6,8.6,-.4); }

  // ---------- lightning masts: galvanised lattice towers with catenary wires over the magazines ----------
  MAST.forEach(([x,z])=>mast(H,x,z));
  { const L=[],sag=(a,b)=>{ const M=[(a[0]+b[0])/2,(a[1]+b[1])/2-1.4,(a[2]+b[2])/2]; L.push([bg(a,M,.045,.045,3),[44,44,44]],[bg(M,b,.045,.045,3),[44,44,44]]); }, T=MAST.map(([x,z])=>[x,MH-.3,z]); sag(T[0],T[2]); sag(T[1],T[3]); sag(T[0],T[1]); sag(T[2],T[3]); mesh(L); }
  office(H,'full');
  tufts([[4.2,16.6],[-8,16.4],[-12,15.6,.8],[-2,15.4,.8],[-14,-15.6,.8],[16.6,4.4],[2.8,-15.8],[-12,-16.4,1.2],[-4,-16.2],[-14,16.4,1.2]]);
},

// 1: floor slabs and the first precast arch segments, headwall footings with starter bars, segments stacked on site
build1(H){
  const {m,block,face,skin,siteboard,mesh,bb,shade,pick,CONC,PRIMER,YEL,STEEL}=H;
  IZ.forEach((cz,k)=>{ block(IX0,IX1+HT,cz-IW-.4,cz+IW+.4,0,.4,m.slab); arch(H,cz,{x0:IX0,x1:k===0?IX0+8:IX0+3.2,a0:0,a1:.22,y0:.4}); arch(H,cz,{x0:IX0,x1:k===0?IX0+8:IX0+3.2,a0:.78,a1:1,y0:.4}); const L=[]; for(let i=0;i<9;i++) bb(L,IX1+.2,IX1+.3,.4,2.6,cz-HW+.6+i*1.1,cz-HW+.7+i*1.1,[120,84,60]); bb(L,IX1,IX1+HT,0,.9,cz-HW,cz+HW,[176,174,168]); mesh(L); });
  const L=[]; for(let i=0;i<4;i++) for(let k=0;k<2;k++) bb(L,6+i*2.6,8.2+i*2.6,.05+k*.45,.45+k*.45,4.4,6.4,shade(pick(CONC),.15)); block(SX0,SX1,SZ0,SZ1,0,.3,m.slab); [SZ0+.3,-13.6,-10.2,SZ1-.3].forEach(z=>[SX0+.3,SX1-.3].forEach(x=>bb(L,x-.25,x+.25,.3,2.2,z-.25,z+.25,PRIMER[0])));
  MAST.forEach(([x,z])=>{ bb(L,x-.8,x+.8,0,.5,z-.8,z+.8,[176,174,168]); }); for(let i=0;i<6;i++) bb(L,8.6,15.6,.3+(i>>1)*.36,.62+(i>>1)*.36,2.4+(i%2)*.6,2.85+(i%2)*.6,shade(PRIMER[0],.3)); mesh(L); office(H,'b1'); siteboard(16.4,6,0);
},

// 2: arches assembled ring by ring (two complete, the third half way), headwall shuttering, shed frame up, masts standing
build2(H){
  const {m,block,face,skin,siteboard,scaffold,steelframe,mesh,bb,bg,shade,pick,CONC,PRIMER,YEL,STEEL}=H;
  IZ.forEach((cz,k)=>{ block(IX0-.4,IX1+HT,cz-IW-.4,cz+IW+.4,0,.4,m.slab); arch(H,cz,{x1:k===2?IX0+9.6:IX1,y0:.4}); const L=[]; bb(L,IX1,IX1+HT,0,k===2?2.0:HH*.6,cz-HW,cz+HW,[166,160,148]); for(let i=0;i<8;i++) bb(L,IX1+HT,IX1+HT+.12,0,(k===2?2.0:HH*.6)+.4,cz-HW+.3+i*1.3,cz-HW+1.2+i*1.3,shade([182,146,98],.2)); mesh(L); });
  block(SX0,SX1,SZ0,SZ1,0,.3,m.slab); steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,SE,{nx:1,nz:3,floors:1,cols:PRIMER});
  MAST.forEach(([x,z],i)=>mast(H,x,z,{top:i%2?MH*.55:MH*.8,bare:1})); office(H,'b2'); scaffold(face('x',IX1+HT),IZ[1]-HW,IZ[1]+HW,HH-1); siteboard(16.4,6,0);
},

// 3: arches closed and partly earthed, headwalls cast, one door missing, shed roof half sheeted, crane not yet hung, no wires
build3(H){
  const {m,block,face,skin,siteboard,scaffold,gable,roof,mesh,bb,bg,shade,pick,CONC,PRIMER,YEL,STEEL}=H;
  IZ.forEach((cz,k)=>{ arch(H,cz); berm(H,cz,k,k===2?.5:1); headwall(H,cz,k,0,k===1?'none':'closed'); });
  { const L=[],PZ=[SZ0+.3,-13.6,-10.2,SZ1-.3]; PZ.forEach(z=>[SX0+.3,SX1-.3].forEach(x=>bb(L,x-.25,x+.25,0,SE,z-.25,z+.25,STEEL[0]))); [SX0+.3,SX1-.3].forEach(x=>bb(L,x-.3,x+.3,SE-.5,SE,SZ0,SZ1,STEEL[1])); PZ.forEach(z=>{ bb(L,SX0,SX1,SE-.45,SE-.05,z-.2,z+.2,STEEL[1]); L.push([bg([SX0+.3,SE,z],[(SX0+SX1)/2,SE+SR,z],.18,.18,4),PRIMER[0]],[bg([(SX0+SX1)/2,SE+SR,z],[SX1-.3,SE,z],.18,.18,4),PRIMER[1]]); }); bb(L,SX0+.8,SX1-.5,0,1.2,SZ0+.6,SZ1-.6,[176,174,168]); mesh(L,m.beam);
    const k=SR/((SX1-SX0)/2),w=(SX1-SX0)/2+.7; roof([(SX0+SX1)/2,SE+SR,SZ0-.7],[0,0,SZ1-SZ0+1.4],[-w,-w*k,0],m.sheetZ,1.4,1.7); block(SX0,SX1,SZ0,SZ0+.3,0,SE,m.slab); skin(face('z',SZ0+.3),SX0+.1,SX1-.1,.05,SE-.05,{tw:1.2}); }
  MAST.forEach(([x,z])=>mast(H,x,z,{bare:1})); office(H,'b3'); scaffold(face('x',IX1+HT),IZ[1]-HW,IZ[1]+HW,HH-1); siteboard(16.4,6,0);
},

// 1: a magazine has gone up: the middle arch is torn open, its blast door blown out onto the apron; shed frame bent, roof gone, a mast down
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,trim}=H, BC=[[84,70,62],[70,60,54]];
  scorch(IX0-1,SX1,-16,16.4); IZ.forEach((cz,k)=>{ if(k===1){ block(IX0,IX1+HT,cz-IW-.4,cz+IW+.4,0,.4,m.slab); arch(H,cz,{x1:IX0+5,cols:BURNT}); arch(H,cz,{x0:IX0+5,a0:0,a1:.28,cols:BURNT}); arch(H,cz,{x0:IX0+5,a0:.72,a1:1,cols:BURNT}); berm(H,cz,k,1,1);
      broken(face('x',IX1+HT),cz-HW,cz+HW,s=>Math.abs(s-cz)<DW+.4?0:5.6-Math.abs(s-cz)*.35,{t:HT}); rubble(IX0+5,IX1,cz-IW,cz+IW,2.6,120,{ember:.14}); }
    else { arch(H,cz,{cols:k?CONC_B:CONC_B2}); berm(H,cz,k,1,1); headwall(H,cz,k,0,'closed',1); } });
  // the blast door lying flat on the apron, burnt shed frame, one mast toppled across the magazines
  { const L=[],cz=IZ[1]; bb(L,4.6,9.4,0,.6,cz-2.0,cz+3.0,[70,74,64]); for(let i=0;i<7;i++) bb(L,4.8+i*.65,5.2+i*.65,.6,.8,cz-1.9,cz+2.9,[60,64,56]); mesh(L); }
  { const L=[],PZ=[SZ0+.3,-13.6,-10.2,SZ1-.3]; PZ.forEach((z,i)=>[SX0+.3,SX1-.3].forEach((x,j)=>bb(L,x-.25,x+.25,0,[SE,SE*.7,SE*.5,SE*.8][i]-(j?1.4:0),z-.25,z+.25,BC[(i+j)%2]))); bb(L,SX0+.3,SX0+.6,SE-.5,SE,SZ0,-10,BC[0]); L.push([bg([SX1-.3,SE*.6,SZ0+.3],[SX1-1,1.2,-9],.25,.25,4),BC[1]]); bb(L,SX0+.8,SX1-.5,0,1.2,SZ0+.6,SZ1-.6,[120,116,108]); block(SX0,SX1,SZ0,SZ0+.3,0,.2,m.rub); mesh(L,m.beam);
    broken(face('z',SZ0+.3),SX0,SX1,s=>5-Math.abs(s-12)*.5); L.length=0; const Yq=[160,116,36]; L.push([bg([SX0+.8,1.2,-12.4],[SX1-.6,4.8,-10.6],.5,.4,4),Yq]); mesh(L); rubble(SX0+.6,SX1-.6,SZ0+.6,SZ1-.6,2.2,60); trim(face('x',SX1-.3),-16,-13,5,.2); }
  MAST.forEach(([x,z],i)=>{ if(i===2){ const L=[]; H.bb(L,x-.8,x+.8,0,.5,z-.8,z+.8,[140,136,130]); H.lattice(L,[x,.5,z],[x,3.4,z],[1,0,0],[0,0,1],.42,[120,120,116],.09); H.lattice(L,[x+.2,3.2,z+.4],[x-11.6,1.0,z+8.4],[0,1,0],[.586,0,.81],.42,[132,132,128],.09); mesh(L); } else mast(H,x,z,{bare:1,burnt:i===3}); }); office(H,'d1');
},

// 2: low heap; one arch stub and the headwall bases with a blast door lying flat
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,BURNT}=H;
  scorch(IX0-1,SX1,-16,16.4); IZ.forEach((cz,k)=>{ block(IX0,IX1+HT,cz-IW-.4,cz+IW+.4,0,.3,m.rub); berm(H,cz,k,.55,1); broken(face('x',IX1+HT),cz-HW,cz+HW,s=>1.6+(Math.abs(s-cz)>DW?1.2:0),{t:HT}); rubble(IX0+.4,IX1,cz-IW,cz+IW,3.0,230,{ember:.03}); arch(H,cz,{x0:IX0+(k?6:0),x1:IX0+(k?13:5),a1:.16,cols:BURNT}); arch(H,cz,{x0:IX0+(k?2:6),x1:IX1-3,a0:.86,cols:BURNT}); });
  arch(H,IZ[0],{x0:IX0,x1:IX0+4.8,a1:.22,cols:BURNT}); arch(H,IZ[0],{x0:IX0,x1:IX0+4.8,a0:.78,cols:BURNT});
  block(SX0,SX1,SZ0,SZ1,0,.3,m.rub); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,2.0,130); { const L=[],BC=[[84,70,62],[70,60,54]]; [[SX0+.3,SZ0+.3],[SX1-.3,SZ0+.3],[SX1-.3,SZ1-.3]].forEach(([x,z],i)=>bb(L,x-.25,x+.25,0,[3.2,2.0,2.6][i],z-.25,z+.25,BC[i%2])); L.push([bg([SX0+.8,.6,-12.4],[SX1-.6,1.6,-10.6],.5,.4,4),[150,110,40]]); mesh(L); }
  const L=[],cz=IZ[1]; bb(L,4.6,9.4,0,.6,cz-2.0,cz+3.0,[70,74,64]); for(let i=0;i<7;i++) bb(L,4.8+i*.65,5.2+i*.65,.6,.8,cz-1.9,cz+2.9,[60,64,56]); MAST.forEach(([x,z])=>bb(L,x-.8,x+.8,0,.5,z-.8,z+.8,[130,126,120])); H.lattice(L,[MAST[2][0],.6,MAST[2][1]],[MAST[2][0]-11.6,.6,MAST[2][1]+8.4],[0,1,0],[.586,0,.81],.42,[116,116,112],.09); mesh(L); office(H,'d2');
}});

const CONC_B=[[118,114,108],[104,100,96],[132,126,118],[96,92,88]], CONC_B2=[[126,122,116],[112,108,102],[140,134,126],[100,96,92]];

// one igloo: precast arch segments over a dark core, back wall, crown vents. Options cut it for the stages
function arch(H,cz,{x0=IX0,x1=IX1,a0=0,a1=1,cols=SHELL,y0=0}={}){ const {at,GEO,shade,pick,mesh,m,bb,extrude,root,PI,face,skin}=H; const n=14, len=x1-x0, rings=Math.max(1,Math.round(len/1.6)), w=len/rings, L=[];
  for(let i=Math.round(n*a0);i<Math.round(n*a1);i++){ const [z0,y0a]=ex(PI*i/n),[z1,y1a]=ex(PI*(i+1)/n), dz=z1-z0, dy=y1a-y0a, l=Math.hypot(dz,dy), f=Math.atan2(dy,dz);
    for(let j=0;j<rings;j++){ const x=x0+(j+.5)*w, y=(y0a+y1a)/2+.2*Math.cos(f), z=cz+(z0+z1)/2-.2*Math.sin(f); L.push([at(GEO(w-.1,.4,l+.05),x,y+y0,z,-f,0,0),shade(pick(cols),.22)]); } }
  mesh(L); if(a0===0&&a1===1){ const P=[]; for(let i=0;i<=n;i++){ const [z,y]=ex(PI*i/n); P.push([cz+z*.97,y*.97+y0]); } const g=extrude(P,len-.1,m.dark,0,root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2;
    if(x0===IX0){ const B={ax:'x',p:x0,bb:(L,a,b,c,d,e,f,q)=>face('x',x0).bb(L,a,b,c,d,-f,-e,q)}; skin(B,cz-IW+.1,cz+IW-.1,y0,IR+y0,{tw:2.3,th:1.5,cols,mt:m.any,top:z=>y0+IR*Math.sqrt(Math.max(0,1-((z-cz)/IW)**2))-.25}); }
    if(x1===IX1){ const V=[]; [IX0+3,IX0+9.5].forEach(x=>{ V.push([at(H.cy(.32,.32,1.2,10),x,IR+.6+y0,cz),[176,180,182]],[at(H.cy(.7,.5,.45,12),x,IR+1.3+y0,cz),[150,154,156]]); }); mesh(V); } } }

// earth berm filling between the arches and sloping off the outer sides, laid as small staggered turf pieces so no slope reads
// as one flat plane; outer ends held by low concrete retaining walls. h scales it for the stages, burnt darkens the turf
function berm(H,cz,k,h=1,burnt=0){ const {extrude,root,m,PI,face,skin,block,CONC,BURNT}=H, t=Math.asin(Math.min(1,BH*h/IR)), half=IW*Math.cos(t), top=BH*h, out=2.6*h, x0=IX0-.4, x1=IX1+.1;
  const cols=burnt?[[72,70,52],[60,58,44],[84,80,58],[52,50,40]]:TURF;
  const fill=(Q)=>{ const g=extrude(Q,x1-x0,m.rub,0,root,0); g.rotation.y=-PI/2; g.position.x=(x0+x1)/2; };
  const sod=(za,ya,zb,yb)=>{ const {at,GEO,shade,pick,mesh}=H, dz=zb-za, dy=yb-ya, l=Math.hypot(dz,dy), f=Math.atan2(dy,dz), sg=dz>=0?1:-1, nz=-dy/l*sg, ny=Math.abs(dz)/l, rows=Math.max(1,Math.round(l/1.25)), e=l/rows, n=Math.round((x1-x0)/1.55), w=(x1-x0)/n, L=[];
    for(let j=0;j<rows;j++) for(let i=-(j%2);i<n;i++){ const a=Math.max(x0,x0+(i+(j%2)/2)*w), b=Math.min(x1,x0+(i+1+(j%2)/2)*w); if(b-a<.3) continue; const u=(j+.5)/rows, z=za+dz*u+nz*.1, y=ya+dy*u+ny*.1;
      L.push([at(GEO(b-a-.1,.2,e+.04),(a+b)/2,y,z,-f+(H.R()-.5)*.07,(H.R()-.5)*.03,0),shade(pick(cols),.34)]); } mesh(L); };
  const wall=(zh,zl)=>{ const lo=Math.min(zh,zl), hi=Math.max(zh,zl), F=face('x',x1); skin(F,lo+.05,hi-.05,.05,top+.25,{tw:1.2,th:1.5,cols:burnt?BURNT:CONC,mt:m.any,top:z=>Math.min(top+.25,.6+top*(1-Math.abs(z-zh)/(hi-lo)))}); };
  if(k===0){ fill([[cz-IW-out,0],[cz-IW+.1,0],[cz-half,top],[cz-IW-.2,top]]); sod(cz-IW-out,0,cz-IW-.2,top); sod(cz-IW-.2,top,cz-half,top); wall(cz-HW,cz-IW-out); }
  if(k===2){ fill([[cz+IW-.1,0],[cz+IW+out,0],[cz+IW+.2,top],[cz+half,top]]); sod(cz+IW+out,0,cz+IW+.2,top); sod(cz+IW+.2,top,cz+half,top); wall(cz+HW,cz+IW+out); }
  if(k<2){ const n=IZ[k+1]; fill([[cz+IW-.1,0],[n-IW+.1,0],[n-half,top],[cz+half,top]]); sod(cz+half,top,n-half,top); } }

// lightning mast: square galvanised lattice on a concrete footing, white and team bands at the head, finial and warning lamp.
// top stops it part way for the stages, bare leaves off the bands
function mast(H,x,z,{top=MH,bare=0,burnt=0}={}){ const {bb,bg,lattice,mesh,bx,add,m,THREE}=H, L=[], q=burnt?[112,110,106]:[194,200,204];
  bb(L,x-.8,x+.8,0,.5,z-.8,z+.8,[176,174,168]); lattice(L,[x,.5,z],[x,top,z],[1,0,0],[0,0,1],.42,q,.09);
  if(top>=MH){ bb(L,x-.62,x+.62,MH-.1,MH+.12,z-.62,z+.62,[70,76,80]); L.push([bg([x,MH,z],[x,MH+2.6,z],.08,.03,5),[60,66,70]]); } mesh(L);
  if(top>=MH&&!bare){ bx(x-.55,x+.55,MH-2.4,MH-1.5,z-.55,z+.55,m.team); bx(x-.54,x+.54,MH-3.4,MH-2.4,z-.54,z+.54,m.signW); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,MH+.35,z); } }

// munitions office and inspection block: two floors of precast panels, ribbon windows, staff door with a lamp, roof plant.
// st picks the state: b1 slab and starter columns, b2 frame, b3 mostly clad, full, d1 burnt shell, d2 low stumps
function office(H,st){ const {block,face,skin,glaze,flat,trim,unit,pdoor,mesh,bb,bg,bx,m,CONC,BURNT,PRIMER,STEEL,shade,pick,steelframe,scaffold,broken,rubble,hazard}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const FX=face('x',OX1), FZ=face('z',OZ1), BX=flip(face('x',OX0)), BZ=flip(face('z',OZ0)), pan={tw:2.3,th:1.3,cols:CONC,mt:m.any}, W1=[1.2,3.0], W2=[4.9,6.7], DS=OZ0+1.5;
  if(st==='b1'){ const L=[]; block(OX0-.2,OX1+.2,OZ0-.2,OZ1+.2,0,.35,m.slab); [OX0+.2,(OX0+OX1)/2,OX1-.2].forEach(x=>[OZ0+.2,(OZ0+OZ1)/2,OZ1-.2].forEach(z=>bb(L,x-.2,x+.2,.35,1.4,z-.2,z+.2,shade(pick(PRIMER),.2)))); for(let i=0;i<3;i++) bb(L,10.4,15.6,.35+i*.4,.7+i*.4,OZ0+2.2+i*.1,OZ0+3.4-i*.1,shade(pick(CONC),.15)); mesh(L); return; }
  if(st==='d2'){ block(OX0,OX1,OZ0,OZ1,0,.3,m.rub); broken(FX,OZ0,OZ1,s=>1.2+(s-OZ0)*.2,{t:.4}); broken(BZ,OX0,OX1,s=>2.2-Math.abs(s-12)*.2,{t:.4}); rubble(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,2.2,110,{ember:.02}); return; }
  if(st==='d1'){ block(OX0,OX1,OZ0,OZ1,0,.3,m.rub); broken(FX,OZ0,OZ1,s=>s<-4.6?6.6:4.6-(s+4.6)*.9,{t:.4}); broken(FZ,OX0,OX1,s=>2.6+(OX1-s)*.45,{t:.4}); broken(BX,OZ0,OZ1,s=>6.8,{t:.4}); broken(BZ,OX0,OX1,s=>6.2-Math.abs(s-12)*.3,{t:.4});
    const L=[]; bb(L,OX0+.4,OX0+4.6,3.5,3.75,OZ0+.4,OZ1-.6,[84,80,76]); bb(L,OX0+4.4,OX1-.6,.4,3.7,OZ0+.6,OZ0+.9,[70,66,62]); mesh(L); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,2.4,90,{ember:.12}); return; }
  block(OX0,OX1,OZ0,OZ1,0,st==='b2'?.35:OE,m.slab);
  if(st==='b2'){ steelframe(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OE,{nx:2,nz:2,floors:2}); const L=[]; bb(L,OX0+.3,OX1-.3,OE/2-.2,OE/2+.05,OZ0+.3,OZ1-.3,[176,174,168]); mesh(L); skin(BZ,OX0+.1,OX1-.1,.05,3.0,pan); skin(BX,OZ0+.1,OZ1-.1,.05,4.4,pan); return; }
  const full=st==='full', DZ=(OZ0+OZ1)/2;
  skin(FX,OZ0+.1,OZ1-.1,.05,OE-.05,{...pan,holes:[[OZ0+.6,OZ1-.6,W2[0],W2[1]],[DZ-.95,DZ+.95,0,3.0]]});
  skin(FZ,OX0+.1,OX1-.1,.05,full?OE-.05:W2[0]-.4,{...pan,holes:[[OX0+.6,OX1-.6,W1[0],W1[1]],[OX0+.6,OX1-.6,W2[0],W2[1]]]});
  skin(BX,OZ0+.1,OZ1-.1,.05,OE-.05,pan); skin(BZ,OX0+.1,OX1-.1,.05,OE-.05,pan);
  glaze(FX,OZ0+.6,OZ1-.6,W2[0],W2[1],3,1,{warm:.25}); glaze(FZ,OX0+.6,OX1-.6,W1[0],W1[1],6,1,{warm:.15}); if(full) glaze(FZ,OX0+.6,OX1-.6,W2[0],W2[1],6,1,{warm:.2});
  pdoor(FX,DZ,[70,78,84],{w:1.5,h:2.6});
  { const L=[],Wq=[214,220,222]; [[FX,OZ1-.3,OZ1+.05],[FX,OZ0-.05,OZ0+.3],[FZ,OX1-.3,OX1+.05],[FZ,OX0-.05,OX0+.3]].forEach(([F,a,b])=>F.bb(L,a,b,0,OE,0,.3,Wq)); FZ.bb(L,OX0+.7,OX0+.95,.1,OE,.25,.5,Wq); mesh(L); }
  if(!full){ scaffold(FZ,OX0,OX1,OE-.5); return; }
  const y=flat(OX0,OX1,OZ0,OZ1,OE,{p:.8,o:.3}); unit(11.6,y,-4.2,2.4,1.1,2.4,1); unit(9.7,y,-4.6,1.6,.8,1.6,1);
  { const L=[]; bb(L,14.4,16.1,y,y+2.1,OZ0+.6,OZ0+2.4,[190,192,190]); bb(L,14.3,16.2,y+2.1,y+2.35,OZ0+.5,OZ0+2.5,[90,96,100]); L.push([bg([13.4,y,-2.6],[13.4,y+5.2,-2.6],.07,.04,5),[70,76,80]],[bg([13.4,y+3.6,-2.6],[14.6,y+3.6,-2.6],.04,.04,4),[70,76,80]]); mesh(L); }
  trim(FX,OZ0,OZ1,OE-.55,.45); trim(FZ,OX0,OX1,OE-.55,.45);
  { const L=[],Q=[]; FX.bb(L,DZ+1.1,DZ+1.8,2.6,2.88,0,.85,[52,60,66]); FX.bb(Q,DZ+1.17,DZ+1.73,2.48,2.6,.12,.78,[255,226,160]);
    FZ.bb(L,OX1-5.0,OX1-.9,3.3,4.4,0,.12,[34,38,42]); FZ.bb(Q,OX1-4.6,OX1-4.3,3.45,4.25,.12,.2,[240,244,244]); FZ.bb(Q,OX1-4.3,OX1-2.0,3.6,4.1,.12,.2,[226,226,218]); FZ.bb(Q,OX1-2.0,OX1-1.4,3.67,4.03,.12,.2,[226,170,40]); mesh(L); mesh(Q,m.sign); }
}

// headwall: thick panelled wall, wing walls, heavy sliding blast door (open on the middle magazine), number board, lamp, team trim
function headwall(H,cz,k,open,door='full',burnt=0){ const {block,face,skin,hazard,mesh,bb,shade,pick,m,trim,CONC,BURNT,extrude,root}=H, F=face('x',IX1+HT), cols=burnt?BURNT:CONC, DK=[52,60,66], LT=[255,226,160];
  block(IX1,IX1+HT,cz-HW,cz+HW,0,HH,m.slab); skin(F,cz-HW+.1,cz+HW-.1,.05,HH-.05,{tw:2.3,th:1.5,cols,mt:m.any,holes:[[cz-DW-.5,cz+DW+.5,0,DH+.7]]}); skin(face('z',cz+HW),IX1,IX1+HT,.05,HH-.05,{tw:1.1,th:1.5,cols,mt:m.any}); { const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); skin(fl(face('z',cz-HW)),IX1,IX1+HT,.05,HH-.05,{tw:1.1,th:1.5,cols,mt:m.any}); skin(fl(face('x',IX1)),cz-HW+.1,cz+HW-.1,.05,HH-.05,{tw:2.3,th:1.5,cols,mt:m.any}); }
  { const L=[],n=8; for(let i=0;i<n;i++) bb(L,IX1-.1,IX1+HT+.3,HH,HH+.5,cz-HW-.15+i*(2*HW+.3)/n+.04,cz-HW-.15+(i+1)*(2*HW+.3)/n-.04,shade(pick(cols),.12)); bb(L,IX1,IX1+HT+.2,HH-.05,HH+.02,cz-HW-.1,cz+HW+.1,[40,40,40]);
    [[cz-HW,cz-HW+.6],[cz+HW-.6,cz+HW]].forEach(([a,b])=>{ for(let st=0;st<4;st++){ const x0=IX1+HT+st*.62,hh=HH-1.8-st*1.3; for(let y=0;y<hh;y+=1.5) bb(L,x0+.03,x0+.6,y+.03,Math.min(hh,y+1.5),a,b,shade(pick(cols),.2)); bb(L,x0,x0+.62,hh,hh+.25,a-.05,b+.05,burnt?[100,96,92]:[196,194,188]); } }); mesh(L); }
  F.bx(cz-DW,cz+DW,0,DH,-.6,.02,m.black);
  if(door!=='none'){ const s0=open?cz-DW+3.2:cz-DW-.25, s1=s0+2*DW+.5, L=[], OD=burnt?[[72,74,66],[64,66,60]]:[[104,112,90],[96,104,84],[112,120,96]]; F.bb(L,s0,s1,.05,DH+.25,.3,.6,OD[0]); const n=8; for(let i=0;i<n;i++) F.bb(L,s0+.1,s1-.1,.2+i*(DH-.2)/n,.2+i*(DH-.2)/n+.32,.6,.78,shade(pick(OD),.15)); [s0+.1,s1-.25].forEach(s=>F.bb(L,s,s+.15,.05,DH+.25,.6,.82,OD[1])); F.bb(L,s0+.6,s0+1.0,2.0,2.4,.78,.9,[40,40,38]); mesh(L); }
  if(!burnt){ hazard(F,cz-DW-.5,cz-DW,0,DH+.2,0,.5,1); hazard(F,cz+DW,cz+DW+.5,0,DH+.2,0,.5,1); }
  { const L=[],Q=[]; F.bb(L,cz-DW-.7,cz+DW+3.4,DH+.25,DH+.75,0,.95,burnt?[70,68,64]:[70,78,84]); for(let i=0;i<5;i++) F.bb(L,cz-DW-.5+i*1.4,cz-DW-.3+i*1.4,DH+.75,DH+1.0,.2,.6,[60,66,70]);
    if(!burnt){ F.bb(L,cz-1.1,cz+1.1,DH+1.35,DH+2.35,0,.2,[34,38,42]); for(let i=0;i<=k;i++) F.bb(Q,cz-(k*.45)/2+i*.45-.12,cz-(k*.45)/2+i*.45+.12,DH+1.5,DH+2.2,.2,.28,[240,244,244]); F.bb(L,cz+DW+1.0,cz+DW+1.7,DH+1.5,DH+1.78,0,.85,DK); F.bb(Q,cz+DW+1.07,cz+DW+1.63,DH+1.38,DH+1.5,.12,.78,LT); }
    mesh(L); if(Q.length) mesh(Q,m.sign); }
  if(!burnt) trim(F,cz-HW,cz+HW,HH-.5,.4);
  if(open){ const P=[]; H.rounds(P,IX1+HT+1.3,cz-.9); mesh(P); } }
}
