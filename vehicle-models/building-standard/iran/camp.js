// Iranian barracks (ir-camp), 4 × 4 tiles: the same plan as `camp`. Kept: the long five-storey dormitory with its rows of room windows and
// stair core with the chevrons, the four-storey second wing, the entrance in the corner, the mess hall, the two-door vehicle bay with a truck,
// the tall watch tower, the courtyard flag and the obstacle course.
// Iranian: buff brick with turquoise diamonds, pointed windows, tile friezes and stepped merlons; travertine galleries of deep pointed bays;
// a tall tiled portal with the board پادگان (barracks) in front of the mess hall with its brick domes; tiled vehicle gates; the watch tower
// is a brick wind tower with a glazed lookout under its slotted head.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.5, AZ1=13.5, AE=P0+5*FL+.9;                   // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.5, BZ1=-7, BE=P0+4*FL+.9;                         // dorm B: 4 floors, galleries to +Z
const LX0=-7, LX1=-2.7, LZ0=-7, LZ1=-1.5, LE=7.6, LD=1.2;                   // entrance: wall, depth of its arcade
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=15, MH=7.8, PW=11.6, PH=14.8, PD=1.3;     // mess hall under four domes; its portal: width, height, depth
const VX0=8, VX1=16.5, VZ0=-7.5, VZ1=2, VE=7.6, VR=9.2;                  // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TC=21.5, TCH=3.4, TB=2.45, TT=1.85, TTOP=31.4;                 // watch tower: centre, cab floor, cab height, half width at foot and top, top of the wind tower
const CORE=4.5, C0=CORE-1.5, C1=CORE+1.5, CY=AE+3.2;                         // stair core on dorm A's lit face
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                              // vehicle doors on the bay's +X face
const WW=1.5, WT=2.1, wy=f=>P0+f*FL+1.72, GF=P0+FL;                     // windows; top of the stone ground floor
const DAZ=[-.4,8.3,11.2], DAZU=[-5.4,-2.9], DAZT=[-15.0,-12.2,-9.4], DBZ=[-14.6,-11.75,-8.9];   // window columns: dorm A lit face, over the entrance, over dorm B, dorm B lit face
const MC=(MZ0+MZ1)/2, DOMES=[1.2,6.8].flatMap(x=>[MC-2.75,MC+2.75].map(z=>[x,z]));
const A={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, B={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1}, core={x0:AX1-3,x1:AX1+.9,z0:C0,z1:C1}, ent={x0:LX0,x1:LX1+LD,z0:LZ0,z1:LZ1}, bay={x0:VX0,x1:VX1,z0:VZ0,z1:VZ1}, cab={x0:TX-2.2,x1:TX+2.2,z0:TZ-2.2,z1:TZ+2.2}, mess={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1};
const RF={ A:{kind:'flat',...A,y:AE,over:.4,p:.9,ax:'z',frieze:.95,merlons:{w:1.5,h:1.1}}, B:{kind:'flat',...B,y:BE,over:.35,p:.85,merlons:{w:1.5,h:1.1}}, core:{kind:'flat',...core,y:CY,over:.18,p:.4,band:0,t:1.6}, ent:{kind:'flat',...ent,y:LE,over:.35,p:.7,merlons:{w:1.3,h:.9}}, bay:{kind:'flat',...bay,y:VE,over:.35,p:.75,merlons:{w:1.4,h:1}}, cab:{kind:'flat',...cab,y:TC+TCH,over:.5,p:.42,bh:.24,t:1.5},
  mess:{kind:'flat',...mess,y:MH,over:.3,p:.7} };
const DK=[52,60,66], LT=[255,226,160], Gv=[196,190,170], GATE={w:4.6,h:7.4,d:.65,bk:.5,b:.45,aw:3.5,ah:5.3,open:1,glaze:0};
const MA=[[-.1,.9],[8.2,.9]], MDR=[4.05];                                  // mess hall windows and door on the shaded side
const all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f])), five=[0,1,2,3,4], four=[0,1,2,3];

const kit=H=>{
  const C=IR(H), {flip}=C, {m,bb,bg,shade,pick,face,mesh,block,at,GEO}=H;
  // one front: brick with glazed diamonds, pointed windows from a list of [s, floor], cream course over the ground floor. kind 'conc' for the second wing
  const front=(F,s0,s1,top,P,{holes=[],warm=.14,glass=1,far=0,upto=top,kind='buff',cols}={})=>{ const W=P.map(([s,f])=>[s,wy(f)]).filter(([,y])=>y+WT/2<upto), hs=[...holes,...C.holes(W,WW,WT)], o={holes:hs,...(cols?{cols}:{})};
    if(W.length) C.windows(F,W,WW,WT,{k:.85,warm,glass,...(cols?{tile:0,cols,ring:cols}:{})});
    C.wall(F,s0,s1,.02,P0,'base',{holes:hs}); C.wall(F,s0,s1,P0,Math.min(GF-.15,upto),kind,o); if(upto>GF){ C.wall(F,s0,s1,GF+.15,upto-.02,kind,o); const L=[],H2=holes.filter(h=>h[2]<GF&&h[3]>GF); for(let s=s0;s<s1-.1;s+=2){ const a=s+.01,b=Math.min(s1,s+2)-.01; if(!H2.some(([p,q])=>b>p&&a<q)) F.bb(L,a,b,GF-.17,GF+.17,0,.36,shade(C.CREAM[1],.07)); } if(L.length) mesh(L); } };
  // stair core in pale concrete with a tall window, its housing above the roof and the three chevrons
  const stair=(done=1)=>{ const F=face('x',core.x1), S=[[CORE,P0+2.9]]; C.archwins(F,S,1.7,12,{glass:done,nx:2,ny:7,warm:.22}); block(core.x0,core.x1,C0,C1,0,CY,m.slab); C.box(core,.02,CY,'trav',{core:0,hx:[...C.archholes(S,1.7,12),[CORE-.95,CORE+.95,0,2.9]]});
    { const L=[]; F.bb(L,CORE-.95,CORE+.95,0,2.85,0,.2,C.WHT); F.bb(L,CORE-.7,CORE+.7,.05,2.6,.1,.28,C.GREENDK); mesh(L); C.brow(F,CORE-1.4,CORE+1.4,3.0,{d:1.3}); }
    if(done){ const E=[],K=[]; F.bb(E,C0+.12,C1-.12,AE-.9,AE+2.7,.05,.3,[46,50,48]); mesh(E); for(let i=0;i<3;i++){ const yy=AE-.4+i*.95; F.bar(K,[CORE-1.1,yy+.8],[CORE,yy],.34,.44,H.YEL); F.bar(K,[CORE,yy],[CORE+1.1,yy+.8],.34,.44,H.YEL); } mesh(K); } };
  // entrance: two tall stone arches
  const entrance=(done=1)=>{ block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); const F=face('x',LX1),G=face('z',LZ1); C.arcade(F,LZ0,LZ1,2,.3,LE-.3,{d:LD,pier:.85,ah:5.2,back:done?'glass':'dark',warm:.5}); block(LX1,LX1+LD+.4,LZ0+.1,LZ1+.1,0,.3,m.slab); const P=[[-5.1,1.1]]; C.archwins(G,P,1.7,4.6,{glass:done,warm:.3,ny:3}); C.wall(G,LX0,LX1+LD,.02,LE,'buff',{holes:C.archholes(P,1.7,4.6)}); H.stairs(face('x',LX1+LD+.3),LZ0+.8,LZ1-.8,0,1,.18,.5,C.JERP[1]); };
  // mess hall: brick with a row of tall pointed windows, the tiled portal on the sunny side
  const messwalls=(glass=1,{cols}={})=>{ const FX=face('x',MX1),FZ=face('z',MZ1),o=cols?{glass:0,tile:0,cols,ring:cols}:{glass,warm:.3,ny:3}, hs=[...C.archholes(MA,2.2,4.9),...C.archholes([[MDR[0],.05]],2.6,5.2)]; block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); C.archwins(FZ,MA,2.2,4.9,o); C.archwins(FZ,[[MDR[0],.05]],2.6,5.2,{...o,sill:0,fill:'dark'}); C.wall(FZ,MX0,MX1,.02,.8,'base',{holes:hs}); C.wall(FZ,MX0,MX1,.8,MH,'buff',{...(cols?{cols}:{}),holes:hs}); if(!cols){ C.frieze(FZ,MX0,MX1,MH-.85,{h:.95,d:.25}); if(glass) C.doors(FZ,MDR[0],1.8,2.7,{n:2}); }
    C.wall(flip(face('z',MZ0)),MX0,MX1,.02,MH,'buff',{}); C.wall(flip(face('x',MX0)),MZ0,MZ1,.02,MH,'buff',{}); C.wall(FX,MZ0,MZ1,.02,MH,'buff',{}); };
  const portal=(o={})=>{ C.iwan(face('x',MX1),MC,PW,PH,{d:PD,bk:1.6,yb:MH,b:1.0,aw:5.8,ah:8.0,...o}); if(o.part!=='broken') H.stairs(face('x',MX1+PD),MC-3.4,MC+3.4,0,1,.18,.6,C.TRAV[1]); };
  // the bay round its two doors
  const gates=(o={})=>[DOOR1,DOOR2].map(([a,b])=>C.iwan(face('x',VX1),(a+b)/2,GATE.w,GATE.h,{...GATE,...o})), DH=[DOOR1,DOOR2].map(([a,b])=>[a-.2,b+.2,0,5.4]), baywalls=(done=1)=>{ const FX=face('x',VX1),FZ=face('z',VZ1), P=[[14.4,1],[11.6,1]], hz=[...C.archholes(P,1.8,3.9),[8.3,10.3,0,2.95]]; C.wall(FX,VZ0,VZ1,.02,VE,'conc',{holes:DH}); C.archwins(FZ,P,1.8,3.9,{glass:done,warm:.2}); if(done) C.doors(FZ,9.3,1.5,2.6,{n:1}); else FZ.bx(8.3,10.3,.05,2.95,-.05,.05,m.black); C.wall(FZ,VX0,VX1,.02,VE,'conc',{holes:hz}); C.frieze(FZ,VX0,VX1,VE-1.0,{h:.9,d:.2}); [flip(face('x',VX0)),flip(face('z',VZ0))].forEach((F,i)=>C.wall(F,i?VX0:VZ0,i?VX1:VZ1,.02,VE,'conc',{})); };
  // brick shaft of the watch tower, leaning in a little; upto 0..1 of the height of the lookout
  const legs=(upto=1,{raw=0}={})=>{ const o={x0:TX-TB,x1:TX+TB,z0:TZ-TB,z1:TZ+TB}, y1=TC*upto; const t=C.batter(o,0,y1,{b:(TB-TT)/TC,kind:'buff',glaze:raw?0:5,...(raw?{cols:C.RAW}:{})}); if(raw) return; const L=[]; [face('x',TX+TB),face('z',TZ+TB)].forEach((F,k)=>{ const c=k?TX:TZ; [4,9.5,15].forEach(y=>{ const d=-(TB-TT)*y/TC; F.bb(L,c-.42,c+.42,y,y+2.3,d-.1,d+.22,C.CREAM[1]); F.bb(L,c-.24,c+.24,y+.15,y+2.1,d,d+.26,[22,24,26]); }); F.bb(L,c-TB-.12,c+TB+.12,0,.7,-.05,.25,C.BASE[1]); }); mesh(L); };
  // lay a part down and blacken it
  const fallen=(fn,p,r,k=.5)=>C.lay(fn,p,r).traverse(o=>{ const a=o.geometry&&o.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=k; a.needsUpdate=true; } });
  // the slotted head on the lookout
  const head=(o={})=>C.badgir(TX,TZ,TTOP,{y0:TC+TCH+.45,w:3.5,kind:'buff',head:.9,...o});
  const deck=()=>{ const D=[],Y0=TC; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(D,TX-3.3+i*1.1+.03,TX-2.2+i*1.1-.03,Y0-.35,Y0,TZ-3.3+j*1.1+.03,TZ-2.2+j*1.1-.03,shade([150,104,66],.16)); bb(D,TX-3.4,TX+3.4,Y0-.6,Y0-.35,TZ-3.4,TZ+3.4,C.WALNUT[0]); mesh(D); };
  const course=()=>{ const L=[],WD=[[186,140,88],[168,124,76],[200,156,100]]; [3.6,7.0].forEach(z=>L.push([bg([16.0,0,z],[16.0,3.6,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,15.85,16.05,.2+i*.48,.64+i*.48,3.7,6.9,shade(pick(WD),.2)); bb(L,16.05,17.0,2.3,2.45,3.6,7.0,Gv); [3.6,7.0].forEach(z=>L.push([bg([16.95,0,z],[16.95,2.4,z],.08,.08,4),Gv]));
    [8.6,13.8].forEach(z=>[13.6,16.6].forEach(x=>L.push([bg([x,0,z],[x,4.4,z],.14,.14,6),Gv]))); [13.6,16.6].forEach(x=>L.push([bg([x,4.4,8.6],[x,4.4,13.8],.13,.13,6),Gv])); [8.6,13.8].forEach(z=>L.push([bg([13.6,4.4,z],[16.6,4.4,z],.13,.13,6),Gv])); for(let i=0;i<=6;i++) L.push([bg([15.1,4.3,8.8+i*.82],[15.1,.2,8.8+i*.82],.05,.05,3),[170,146,98]]); for(let j=0;j<6;j++) L.push([bg([15.1,.5+j*.7,8.8],[15.1,.5+j*.7,13.6],.05,.05,3),[170,146,98]]); mesh(L); };
  const slabs=()=>{ [A,B].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.6,m.slab)); block(MX0,MX1,MZ0,MZ1,0,.4,m.slab); block(VX0,VX1,VZ0,VZ1,0,.4,m.slab); block(LX0,LX1+LD,LZ0,LZ1,0,.5,m.slab); };
  // low brick walls with merlons round the tower foot
  const lowwalls=({burnt=0,h=1.9}={})=>[[face('x',17),-15.8,-8.4],[face('z',-15.5),9.2,15.6]].forEach(([F,a,b])=>{ if(burnt) return C.brokenwall(F,a,b,s=>h*.8,{t:.5,rough:.5}); F.bx(a+.05,b-.05,0,h,-.55,-.02,m.black); C.wall(F,a,b,.02,h,'buff',{}); C.wall(flip(F.ax==='x'?face('x',16.45):face('z',-16.05)),a,b,.02,h,'buff',{}); C.merlons(F,a,b,h,{w:1.2,h:.9,d:.5}); });
  return {C,flip,front,stair,entrance,messwalls,portal,gates,baywalls,legs,head,fallen,deck,course,slabs,lowwalls,DH};
};

registerBuilding({ id:'ir-camp', name:'Iranian Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const K=kit(H), {C,flip}=K, {THREE,add,m,PI,cy,at,bg,bb,shade,face,trim,hazard,shutter,unit,mesh,GEO,block,stack,flag,truck,YEL,RED,c8,drum,tufts}=H, L=[], Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- dorm A: five floors, stone foot and sand walls, water heaters on the roof ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1); block(AX0,AX1,AZ0,AZ1,0,AE,m.slab);
    K.front(FX,AZ0,AZ1,AE,[...all(DAZ,five),...all(DAZU,[2,3,4]),...all(DAZT,[4])],{holes:[[C0,C1,0,AE+1]]}); K.front(FZ,AX0,AX1,AE,all([-10.7,-8.4],five)); K.front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,9),five),{far:1}); K.front(flip(face('z',AZ0)),AX0,AX1,AE,all([-15,-12.2,-9.4],five),{far:1}); K.stair();
    const y=C.seamroof(RF.A).top; C.evapcoolers(-9.6,-7,y,{n:2,k:1.45}); C.evapcoolers(-9.6,9.9,y,{n:2,k:1.45}); C.evapcoolers(-14.6,-9.4,y,{n:3,k:1.45}); C.evapcoolers(-14.6,8,y,{n:2,k:1.45}); C.watertanks(-14.4,1.6,y,{n:3,k:1.3}); C.watertanks(-9.6,-13.4,y,{n:1,k:1.3}); C.seamroof(RF.core); C.skydome((core.x0+core.x1)/2,CORE,CY+.1,1.35,{cols:'brick'});
    { const x=-16,z=-15; L.push([bg([x,y,z],[x,y+9,z],.13,.08,6),[196,204,208]]); [3,5.5,7.8].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),[60,66,70]])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+9.1,z); }
    // fire escape down the shaded end: steel flights and landings with doors
    { const G=[196,192,178],s0=-16.6,s1=-12.6,d0=.3,d1=1.5; for(let f=1;f<5;f++){ const yy=P0+f*FL; FZ.bb(L,s0,s1,yy-.14,yy,d0,d1,G); FZ.bb(L,s0-.05,s1+.05,yy+1.05,yy+1.15,d1-.08,d1,YEL); [s0,s1].forEach(s=>FZ.bb(L,s-.05,s+.05,yy,yy+1.1,d1-.08,d1,YEL)); FZ.bb(L,s0+.4,s0+1.4,yy,yy+2.3,0,.25,C.GREENDK);
        const a=f%2?s1:s0+.8,b=f%2?s0+.8:s1; for(let k=0;k<9;k++){ const t=k/9,ss=a+(b-a)*t,ys=yy-FL+t*FL; FZ.bb(L,Math.min(ss,ss+(b-a)/9)-.02,Math.max(ss,ss+(b-a)/9)+.02,ys,ys+.1,d0+.2,d1-.2,G); } FZ.bar(L,[a,yy-FL+1.0],[b,yy+1.0],.08,.08,YEL); }
      [s0,s1].forEach(s=>FZ.bb(L,s-.08,s+.08,0,AE-FL+1.2,d1-.12,d1+.04,DK)); } }

  // ---------- dorm B: white open galleries over the courtyard ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1), hs=[]; block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); hs.push(C.eggcrate(FZ,-1.3,BX1-.05,P0+FL,P0+2*FL,{nx:3,ny:1,d:.95,cols:C.TRAV,warm:.25}),C.eggcrate(FZ,BX0+.3,BX1-.05,P0+2*FL,P0+4*FL,{nx:5,ny:2,d:.95,cols:C.TRAV,warm:.25})); K.front(FZ,BX0,BX1,BE,all([.4,2.9,5.4],[0]),{holes:hs}); K.front(FX,BZ0,BZ1,BE,all(DBZ,four)); K.front(flip(face('z',BZ0)),BX0,BX1,BE,all([-5,-2.5,0,2.5,5],four),{far:1});
    const y=C.seamroof(RF.B).top; C.evapcoolers(4.4,-11.8,y,{n:2,k:1.45}); C.evapcoolers(-.2,-11.8,y,{n:2,k:1.45}); C.watertanks(-4.4,-13.6,y,{n:2,ax:'x',k:1.2}); }

  // ---------- entrance in the corner: two golden arches ----------
  { K.entrance(); const y=C.seamroof(RF.ent).top; C.skydome(-4.3,-4.2,y,1.6,{cols:'brick'}); }

  // ---------- mess hall: four brick domes behind the tall tiled portal with the name board ----------
  { K.messwalls(); K.portal({team:1,merlons:1}); C.hsign(face('x',MX1+PD+.1),MC,11.0,'پادگان',{size:1.72,pad:.45}); const y=C.seamroof(RF.mess).top; DOMES.forEach(([x,z])=>C.skydome(x,z,y,2.45,{cols:'brick'})); C.bstack(-.9,13.9,y+3.4,.5,{y0:y-.1,rings:[],band:0}); lamp(face('x',MX1+PD),MC-4.6,4.4); lamp(face('x',MX1+PD),MC+4.6,4.4); lamp(face('z',MZ1),2.0,4.2); }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab); block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const S=[]; for(let i=0;i<3;i++) bb(S,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(S,m.sign); }
    shutter(FX,DOOR1[0]-.15,DOOR1[1]+.15,.1,5.2,[44,140,130]); shutter(FX,DOOR2[0]-.15,DOOR2[1]+.15,4.2,5.2,[44,140,130]); K.gates(); { const GX=face('x',VX1+GATE.d); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(GX,a-.7,a-.16,0,2.6,0,.3,1); hazard(GX,b+.16,b+.7,0,2.6,0,.3,1); }); } K.baywalls(); lamp(face('z',VZ1),12.6,3.3); 
    const y=C.seamroof(RF.bay).top; C.evapcoolers(13.6,-4.6,y,{n:2,k:1.35}); C.watertanks(10,-5,y,{n:1,k:1.2}); C.skydome(11.8,-.4,y,1.8,{cols:'mud'}); for(let i=0;i<9;i++) bb(L,VX1+GATE.d,VX1+1.3,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([176,168,150],.2)); truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[150,142,112],'tarp'); }

  // ---------- watch tower: brick shaft, glazed lookout with a timber gallery, the slotted head of a wind tower on top ----------
  { K.legs(); K.deck(); const c=TX,e=TZ,Y0=TC; C.solid(cab,Y0,Y0+TCH,m.black,-.02); C.box(cab,Y0,Y0+1.1,'buff',{core:0}); C.glassband(cab,Y0+1.15,Y0+TCH-.45,{rows:1,w:.95,core:0,warm:.25,post:2}); C.ring(cab,Y0+1.1,{h:.2,d:.3,q:C.CREAM[0]}); C.ring(cab,Y0+TCH-.35,{h:.3,d:.3,q:C.TURQ[1]}); const yr=C.seamroof(RF.cab).top; K.head();
    const Rl=[]; [[-3.3,3.3,3.3,3.3],[3.3,3.3,-3.3,3.3],[-3.3,3.3,-3.3,-3.3],[-3.3,-3.3,-3.3,3.3]].forEach(([a,b,p,q])=>{ [.55,1.1].forEach(h=>Rl.push([bg([c+a,Y0+h,e+p],[c+b,Y0+h,e+q],.05,.05,4),YEL])); for(let t=0;t<=3;t++) Rl.push([bg([c+a+(b-a)*t/3,Y0,e+p+(q-p)*t/3],[c+a+(b-a)*t/3,Y0+1.1,e+p+(q-p)*t/3],.05,.05,4),YEL]); }); mesh(Rl);
    c8(L,c+3.0,Y0,e+3.0,.3,1.2,DK); L.push([at(cy(.4,.5,.8,12),c+3.0,Y0+1.6,e+3.0,PI/2,0,0),[60,66,70]]); add(cy(.36,.36,.12,12),m.lamp,c+3.0,Y0+1.6,e+3.44).rotation.x=PI/2; K.lowwalls(); }

  // ---------- courtyard flag and obstacle course ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  K.course(); C.downpipe(face('x',AX1),[AZ1-.45,-1.75],.1,AE-1); C.downpipe(face('z',VZ1),[VX1-.35],.1,VE-.7);  mesh(L); mesh(Q,m.sign);
  { const P=[]; drum(P,13.4,VZ1+.8,[150,142,112]); drum(P,14.8,VZ1+.8,[150,142,112]); drum(P,14.1,VZ1+2.0,RED); mesh(P); }
  tufts([[-1.2,1.6],[5.6,-5.6],[17,-7.4],[11.8,15.4],[-6.6,14.4]]);
},

// 1: slabs, first courses of golden stone, concrete columns with starter bars, tower footings, stone and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,mesh,bb,bg,shade,pick,YEL}=H; K.slabs();
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[AE],{y0:.6,nx:3,nz:7,upto:.16}); C.cframe({x0:BX0+.4,x1:BX1-.4,z0:BZ0+.4,z1:BZ1-.4},[BE],{y0:.6,nx:4,nz:2,upto:.13});
  const w=(F,a,b,h)=>{ C.wall(F,a,b,.02,.8,'base',{}); C.wall(F,a,b,.8,h,'buff',{cols:C.RAW}); }; w(face('x',AX1),-1.4,AZ1,1.4); block(AX1-.6,AX1-.02,-1.3,AZ1-.05,.5,1.35,m.slab); w(face('z',AZ1),AX0,AX1,2.1); block(AX0+.1,AX1-.05,AZ1-.6,AZ1-.02,.5,2.05,m.slab); w(face('x',MX1),MZ0,MZ1,.9); block(MX1-.6,MX1-.02,MZ0+.05,MZ1-.05,.3,.85,m.slab); w(face('z',MZ1),MX0,MX1,.9); block(MX0+.05,MX1-.05,MZ1-.6,MZ1-.02,.3,.85,m.slab);
  K.legs(.15,{raw:1}); { const F=face('x',MX1+PD); [-1,1].forEach(e=>{ const a=e<0?MC-PW/2:MC+2.9,b=e<0?MC-2.9:MC+PW/2; block(MX1,MX1+PD-.05,a+.05,b-.05,0,1.9,m.black); C.wall(F,a,b,.02,2,'buff',{cols:C.RAW}); C.wall(face('z',b),MX1,MX1+PD,.02,2,'buff',{cols:C.RAW}); }); } const L=[]; for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,1.0+i*1.5,2.3+i*1.5,.4+k*.62,.96+k*.62,6+j*1.3,7.15+j*1.3,shade(pick(j?C.RAW:i%2?C.TURQ:C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,1+k*.05,8.6,.42+k*.2,.52+k*.2,10.4+i*.26,10.5+i*.26,shade(C.REBAR,.3)); for(let i=0;i<6;i++) bb(L,13,16.6,.05+(i>>1)*.3,.33+(i>>1)*.3,8.6+(i%2)*1.7,10.2+(i%2)*1.7,shade(pick(C.WOOD),.2));
  [[MX1-.3,MZ0+.3],[VX1-.3,VZ0+.3],[VX1-.3,VZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(16.4,4.8,0);
},

// 2: concrete skeletons of both dorms, stone climbing the ground floor, first sand panels, sloped beams of the mess hall, tower legs to the top
build2(H){
  const K=kit(H), {C}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, inn=(o,g=.3)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}), fl=n=>[...Array(n)].map((_,f)=>P0+(f+1)*FL); K.slabs();
  C.cframe(inn(A),fl(5).slice(0,3),{y0:.6,nx:3,nz:8}); C.cframe(inn(A),[fl(5)[3],AE-.4],{y0:P0+3*FL,nx:3,nz:8,slabs:0,props:0}); C.roofframe({...RF.A,part:.35}); C.cframe(inn(B),fl(4).slice(0,3),{y0:.6,nx:4,nz:2}); C.cframe(inn(B),[BE-.4],{y0:P0+3*FL,nx:4,nz:2,slabs:0,props:0}); C.roofframe(RF.B); C.cframe(inn(ent),[3.9,LE],{y0:.4,nx:2,nz:2}); C.cframe(inn(core,.15),[CY],{y0:.6,nx:1,nz:1,slabs:0,props:0});
  block(AX1-.6,AX1-.02,-1.4,AZ1-.05,.5,GF-.3,m.slab); block(AX0+.1,AX1-.05,AZ1-.6,AZ1-.02,.5,P0+2*FL-.2,m.slab); block(BX0+.1,BX1-.05,BZ1-.6,BZ1-.02,.5,GF-.3,m.slab); block(BX1-.6,BX1-.02,BZ0+.05,BZ1-.05,.5,GF-.3,m.slab);
  K.front(face('x',AX1),-1.5,AZ1,AE,all(DAZ,[0]),{upto:GF-.1,glass:0,cols:C.RAW}); K.front(face('z',AZ1),AX0,AX1,AE,all([-10.7,-8.4],[0,1]),{upto:P0+2*FL,glass:0,cols:C.RAW}); K.front(face('z',BZ1),BX0,BX1,BE,all([.4,2.9,5.4],[0]),{upto:GF-.1,glass:0,cols:C.RAW}); K.front(face('x',BX1),BZ0,BZ1,BE,all(DBZ,[0]),{upto:GF-.1,glass:0,cols:C.RAW});
  C.cframe(inn(mess),[MH-.3],{y0:.4,nx:3,nz:3,slabs:0,props:0}); C.roofframe({...RF.mess,part:.3}); block(MX0+.1,MX1-.05,MZ1-.6,MZ1-.04,.3,3.8,m.slab); C.wall(face('z',MZ1),MX0,MX1,.02,4,'buff',{cols:C.RAW,holes:[...C.archholes(MA,2.2,4.9),...C.archholes([[MDR[0],.05]],2.6,5.2)]}); K.portal({part:'frame'}); DOMES.slice(0,2).forEach(([x,z])=>C.dome(x,z,MH+.2,2.45,{h:2.4,drum:.35,part:'frame',share:.15,wins:0,tile:0}));
  C.cframe(inn(bay),[VE-.3],{y0:.4,nx:2,nz:2,slabs:0,props:0}); C.roofframe(RF.bay); K.gates({part:'frame'}); K.legs(1,{raw:1}); K.deck(); scaffold(face('x',AX1),-1.2,AZ1,AE-2,1.0); siteboard(16.4,4.8,0);
},

// 3: dorms rendered except the top floors at the sunny end in bare block, galleries without glass, mess hall half roofed, cab as posts and slab, no heaters, name or net
build3(H){
  const K=kit(H), {C,flip}=K, {m,face,block,siteboard,scaffold,mesh,bb,shade,pick}=H, U=P0+3*FL;
  block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); { const F=face('x',AX1); K.front(F,AZ0,C0,AE,[...all([-.4],five),...all(DAZU,[2,3,4]),...all(DAZT,[4])]); K.front(F,C1,AZ1,AE,all([8.3,11.2],five),{upto:U}); K.front(face('z',AZ1),AX0,AX1,AE,all([-10.7,-8.4],five),{upto:U}); K.front(F,C1,AZ1,AE,[]  .concat(all([8.3,11.2],[3,4])),{glass:0,cols:C.RAW,holes:[[C1,AZ1,0,U]]}); K.front(face('z',AZ1),AX0,AX1,AE,all([-10.7,-8.4],[3,4]),{glass:0,cols:C.RAW,holes:[[AX0,AX1,0,U]]}); }
  C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AE,'buff',{}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'buff',{}); K.stair(0); C.roofframe({...RF.A,part:.6,merlons:0}); C.roofframe({...RF.core,part:.4,prop:.5}); scaffold(face('x',AX1),C1+.3,AZ1,AE-1.5);
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); { const F=face('z',BZ1),hs=[]; hs.push(C.eggcrate(F,-1.3,BX1-.05,P0+FL,P0+2*FL,{nx:3,ny:1,d:.95,cols:C.TRAV,glass:0,tile:0}),C.eggcrate(F,BX0+.3,BX1-.05,P0+2*FL,P0+4*FL,{nx:5,ny:2,d:.95,cols:C.TRAV,glass:0,tile:0})); hs.forEach(h=>F.bx(h[0],h[1],h[2],h[3]-.4,-.05,.03,m.black)); K.front(F,BX0,BX1,BE,all([.4,2.9,5.4],[0]),{holes:hs}); K.front(face('x',BX1),BZ0,BZ1,BE,all(DBZ,four)); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BE,'buff',{}); } C.seamroof({...RF.B,merlons:0});
  K.entrance(0); C.roofframe({...RF.ent,part:.4,prop:.6}); K.messwalls(0); C.seamroof(RF.mess); DOMES.forEach(([x,z],i)=>i<2?C.skydome(x,z,MH+.14,2.45,{cols:'brick'}):C.dome(x,z,MH+.14,2.45,{h:2.4,drum:.35,part:'frame',share:.45,wins:0,tile:0})); K.portal({tiled:.55}); scaffold(face('x',MX1+PD),MC+3.2,MC+PW/2,PH-1.4,.3);
  block(VX0,VX1-.8,VZ0,VZ1,0,VE,m.slab); block(VX1-.8,VX1,VZ0,VZ1,4.9,VE,m.slab); [[VZ0,DOOR1[0]],[DOOR1[1],DOOR2[0]],[DOOR2[1],VZ1]].forEach(([a,b])=>block(VX1-.8,VX1,a,b,0,4.9,m.slab)); [DOOR1,DOOR2].forEach(([a,b])=>{ block(VX1-.85,VX1-.8,a,b,0,4.9,m.inC); }); K.gates({tiled:.5}); K.baywalls(0); C.seamroof({...RF.bay,merlons:0});
  K.legs(); K.deck(); { const L=[]; C.segs(cab,-.25,2).forEach(s=>bb(L,s.a[0]-.14,s.a[0]+.14,TC,TC+TCH-.3,s.a[1]-.14,s.a[1]+.14,shade(pick(C.BETON),.1))); mesh(L); C.box(cab,TC,TC+1.1,'buff',{}); C.roofframe({...RF.cab,part:.5,prop:.5}); } siteboard(16.4,4.8,0);
},

// hit hard: roof slabs down in pieces, sand walls torn to the block with empty hooded windows, golden arches still standing, the tower snapped with its cab in the bay
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,block,broken,rubble,scorch,mesh,bb,bg,shade,pick}=H, BB=C.soot(C.BETON), BS=C.soot(C.JER), RING=[[150,130,96],[128,110,82]], HP={cols:C.HEAP};
  scorch(AX0,VX1,AZ0,MZ1); K.slabs(); C.cframe({x0:AX0+.5,x1:AX1-.5,z0:AZ0+.5,z1:AZ1-.5},[P0+FL,P0+2*FL,13],{y0:.6,nx:3,nz:7,slabs:0,props:0,upto:.99});
  const hA=s=>s<-1?15.2-Math.abs(s+9)*.15:s<6?12.4-Math.abs(s-3)*.4:s<9?8.4:14.6-Math.abs(s-12)*.8, hAz=s=>14.4-Math.abs(s+14)*.6, hB=s=>11.8-Math.abs(s-1)*.45, hBx=s=>11.6-Math.abs(s+12)*.4;
  // stone below, sand above, one torn outline; black windows in sooty hoods
  const torn=(F,a,b,hf,S,n)=>{ const P=S.flatMap(s=>[...Array(n).keys()].filter(f=>wy(f)+1.4<hf(s)).map(f=>[s,wy(f)])); if(P.length) C.windows(F,P,WW,WT,{k:.85,glass:0,burnt:1}); C.brokenwall(F,a,b,hf,{holes:C.holes(P,WW,WT),t:.55,rough:.6}); };
  torn(face('x',AX1),AZ0,AZ1,hA,DAZ,5); torn(face('z',AZ1),AX0,AX1,hAz,[-14.6,-10.7,-8.4],5); broken(face('x',AX0+.5),AZ0,AZ1,s=>15.4-Math.abs(s)*.12,{cols:BB}); broken(face('z',AZ0+.5),AX0,AX1,s=>15,{cols:BB}); torn(face('z',BZ1),BX0,BX1,hB,[.4,2.9,5.4],4); torn(face('x',BX1),BZ0,BZ1,hBx,DBZ,4); C.eggcrate(face('z',BZ1),BX0+.3,BX1-.05,P0+2*FL,P0+4*FL-.6,{nx:5,ny:2,d:.95,cols:C.soot(C.TRAV),glass:0,gone:.42}); broken(face('z',BZ0+.5),BX0,BX1,s=>11.6,{cols:BB});
  { const L=[]; [1,2,3].forEach(f=>{ for(let i=0;i<3;i++) for(let j=0;j<7;j++){ if((i*3+j*5+f)%4===0) continue; bb(L,AX0+.6+i*3.2,AX0+3.6+i*3.2,P0+f*FL-.4,P0+f*FL-.1,AZ0+.8+j*4.1,AZ0+4.6+j*4.1,shade([110,104,94],.25)); } });  mesh(L); }
  C.brokenroof({...RF.A,merlons:0,frieze:0,y:AE-2.6,keep:.5,drop:6}); C.brokenroof({...RF.B,merlons:0,y:BE-2.4,keep:.45,drop:5}); C.evapcoolers(-10.4,-6,AE-2.4,{n:3,k:1.4,burnt:1});
  // stair core stands as a torn concrete shaft
  C.brokenwall(face('x',core.x1),C0,C1,s=>16-Math.abs(s-3.4)*1.1,{kind:'trav',holes:[[CORE-.8,CORE+.8,4,12]]}); block(core.x0+.3,core.x1-.1,C0+.1,C1-.1,.4,13.4,m.dark);
  { C.arcade(face('x',LX1),LZ0,LZ1,2,.3,6.2,{d:LD,pier:.85,ah:5.2,back:'dark',burnt:1}); block(LX1-.6,LX1,LZ0+.1,LZ1-.1,.3,5.6,m.dark); rubble(LX0,LX1,LZ0,LZ1,3,40,HP); }
  // mess hall: half the portal stands, one dome is open to the sky, the others are down
  { const F=face('z',MZ1); C.archwins(F,[MA[0]],2.2,4.9,{glass:0,burnt:1}); C.archwins(F,[[MDR[0],.05]],2.6,5.2,{glass:0,burnt:1,sill:0}); C.brokenwall(F,MX0,MX1,s=>s<6?7-Math.abs(s-2)*.2:3.2,{holes:[...C.archholes([MA[0]],2.2,4.9),...C.archholes([[MDR[0],.05]],2.6,5.2)]}); block(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,.3,3.6,m.dark); K.portal({part:'broken'}); C.dome(DOMES[1][0],DOMES[1][1],4.6,2.45,{h:2.8,drum:.5,part:'broken',cols:'brick'}); C.sherds(MX1+.6,16.4,MZ0-.5,MZ1+.4,40,{h:.5,k:1.2}); }
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-3?5.6:2.2,{kind:'conc',holes:[[DOOR1[0],DOOR1[1],0,4.6]]}); C.brokenwall(face('z',VZ1),VX0,VX1,s=>s<10?4.6:2.4,{kind:'conc'}); C.teamline(face('x',AX1),-14.4,-9,13.4,{d:.3});
  // tower: the shaft stands to a third, the slotted head lies across the vehicle bay
  { [[face('x',TX+TB),TZ,0],[face('z',TZ+TB),TX,1],[flip(face('x',TX-TB)),TZ,2],[flip(face('z',TZ-TB)),TX,3]].forEach(([F,c,k])=>C.brokenwall(F,c-TB,c+TB,s=>[8.6,7.4,12,12.6][k]+Math.sin(s*1.7+k)*1.4,{t:.5,rough:.7})); block(TX-TB+.6,TX+TB-.6,TZ-TB+.6,TZ+TB-.6,0,6.4,m.dark);
    K.fallen(()=>{ C.badgir(0,0,10.6,{y0:0,w:3.5,kind:'buff',head:.6}); },[TX-.2,3.2,TZ+15],[-1.38,.25,.08]); const S=[]; bb(S,TX-2,TX+2.4,0,2.2,TZ+7,TZ+14.4,[92,80,62]); mesh(S); }
  K.lowwalls({burnt:1});
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,4.2,220,{ember:.1,...HP}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.2,120,{ember:.1,...HP}); rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,5,150,{ember:.1,...HP}); rubble(VX0+.5,VX1-.5,VZ0+.5,VZ1-.5,2.2,80,HP);
},

// low heap of sand render and golden stone; the stair core stub, one arch, two bent tower legs and the T-walls show where it stood
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,face,block,broken,rubble,scorch,mesh,bb,bg}=H, BB=C.soot(C.BETON), BS=C.soot(C.JER), HP={cols:C.HEAP};
  scorch(AX0,VX1,AZ0,MZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[MX0,MX1,MZ0,MZ1],[VX0,VX1,VZ0,VZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.25,m.rub));
  broken(face('x',AX0+.5),AZ0,AZ1,s=>2.4,{cols:BB}); broken(face('z',AZ0+.5),AX0,BX1,s=>2.2,{cols:BB}); C.brokenwall(face('x',AX1),AZ0,AZ1,s=>1.7,{kind:'stone'}); C.brokenwall(face('z',AZ1),AX0,AX1,s=>2,{kind:'stone'}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.5,{kind:'stone'}); C.brokenwall(face('z',MZ1),MX0,MX1,s=>1.3,{kind:'stone'});
  // one pier of the tiled portal and a piece of a dome
  { const F=face('x',MX1+PD),a=MC-PW/2,b=MC-2.9; block(MX1-.6,MX1+PD-.1,a+.1,b-.1,0,5.2,m.dark); C.brokenwall(F,a,b,s=>6.4-Math.abs(s-a-1)*.7,{kind:'tile',pat:'chain',t:.6}); C.brokenwall(face('z',b),MX1-.6,MX1+PD,s=>5.2,{t:.6}); C.sherds(MX0+2,MX1+3,MZ0,MZ1,70,{h:1.8,k:1.3}); C.lay(()=>C.dome(0,0,0,2.5,{h:3,drum:0,part:'broken',cols:'brick',core:0}),[3,1.4,11],[.4,.2,-.3]); }
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.4,300,HP); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,160,HP); rubble(MX0+.3,MX1-1.4,MZ0+.3,MZ1-.3,1.8,150,HP); rubble(VX0+.3,VX1-.3,VZ0+.3,VZ1-.3,1.6,110,HP);
  C.brokenwall(face('x',AX1+.9),C0,C1,s=>4.8,{kind:'trav',t:.8}); [[face('x',TX+TB),TZ,3.4],[face('z',TZ+TB),TX,2.8],[flip(face('x',TX-TB)),TZ,5.4],[flip(face('z',TZ-TB)),TX,5]].forEach(([F,c,h])=>C.brokenwall(F,c-TB,c+TB,s=>h,{t:.6,rough:.8}));
  K.fallen(()=>C.badgir(0,0,6.6,{w:3.3,kind:'buff',head:.8,poles:0}),[TX-.4,1.1,TZ+9.4],[1.5,.5,.05]); K.lowwalls({burnt:1,h:1.4});
}});
}
