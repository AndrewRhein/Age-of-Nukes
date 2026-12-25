// Iranian headquarters (ir-hq), 5 × 5 tiles: the same plan as `hq`. Kept: tall command tower with the glazed operations floor and an antenna mast,
// four-storey staff wing with a raised pavilion, entrance in front of it, dishes and radome on the signals wing, vehicle wing with two bays,
// forecourt with the flag, path, booth and boom.
// Iranian: a big turquoise dome with a white and ochre net on a tiled drum over the pavilion, a tall tiled portal as the entrance with the board ستاد
// (headquarters), buff brick with glazed diamonds, two floors of deep pointed bays, tile friezes and stepped merlons, a round brick broadcast tower
// with a round pod and a tile ring, brick domes on the vehicle wing, a turquoise pool in the forecourt.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-23.3, MX1=-6, MZ0=-22.8, MZ1=22.6, MH=17.6;         // main staff wing
const MF=[4.4,8.8,13.2,MH], FR0=9.0, FR1=15.7, EG=.8;          // its floors; deep bays from, to, depth
const RX0=-6, RX1=8.5, RZ0=-22.8, RZ1=-10, RH=13.2;            // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=22.8, GH=9.2;                // vehicle wing
const TX=13, TZ=-16, TR=4.5, TR1=3.3, TS=31;                   // tower: middle, radius at foot and top, top of the shaft
const BX0=6.5, BX1=20, BZ0=-23, BZ1=-9, BH=6.2;                // tower plinth
const OR=6.9, OY0=33.4, OY1=40;                                // pod: radius, floor, roof
const MTOP=62;                                                 // antenna mast
const VZ0=-7.2, VZ1=7.2, VX1=-5.4, VH=21.4;                    // raised pavilion under the dome
const DX=-14.3, DR=6.5, DD=3.2;                                // dome: middle, radius, height of its drum
const PW=13.8, PH=23.4, PD=4.6;                                // portal: width, height, how far it stands out
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, pav={x0:MX0+.4,x1:VX1,z0:VZ0,z1:VZ1}, sig={x0:RX0,x1:RX1,z0:RZ0,z1:RZ1}, veh={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, pli={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1};
const RF={ main:{kind:'flat',...main,y:MH,over:.95,p:.95,ax:'z',merlons:{w:1.7,h:1.3}}, pav:{kind:'flat',...pav,y:VH,over:.4,p:.9,frieze:1.1}, sig:{kind:'flat',...sig,y:RH,over:.95,p:.9,merlons:{w:1.7,h:1.2}}, veh:{kind:'flat',...veh,y:GH,over:.35,p:.9,merlons:{w:1.6,h:1.1}}, pli:{kind:'flat',...pli,y:BH,over:.35,p:.75,bh:.34} };
const DK=[52,60,66], LT=[255,226,160], SOOTRING=[[150,134,108],[126,110,86]], DOORS=[[12.5,16.5],[17.5,21.5]];

const kit=H=>{
  const C=IR(H), {flip}=C, {m,bb,shade,pick,face,mesh,block,at,cy,bg,GEO,THREE,add,PI}=H;
  // one front: pointed arches, pointed windows, two floors of deep bays, a band of tile. n = bays; glass 0 = openings only
  const front=(F,a,b,n,{top=MH,skip=[],far=0,glass=1,upper=1,nx,tile=1}={})=>{ const S=C.spread(a+.3,b-.3,n), ok=(s,y)=>!skip.some(([p,q,u,v])=>s+1.2>p&&s-1.2<q&&y>u&&y<v), A=S.filter(s=>ok(s,1)).map(s=>[s,.9]), W=S.filter(s=>ok(s,6.7)).map(s=>[s,6.75]), hi=top>14, t=hi?FR0:Math.min(FR0,top);
    C.archwins(F,A,2.4,3.5,{glass,warm:.2,frame:!far}); C.windows(F,W,1.8,2.5,{glass,frame:!far}); C.wall(F,a,b,.02,.8,'base',{holes:skip}); C.wall(F,a,b,.8,t,'buff',{glaze:far?0:1,holes:[...skip,...C.archholes(A,2.4,3.5),...C.holes(W,1.8,2.5)]});
    if(top<=FR0) return; const e=hi?FR1:top-1.5; if(upper) C.eggcrate(F,a,b,FR0,e,{nx:nx||Math.round((b-a)/2.75),ny:hi?2:1,d:far?.4:EG,cols:C.TRAV,glass}); C.wall(F,a,b,e,top,'buff',{}); if(tile&&!far) C.frieze(F,a,b,(e+top-.1)/2+.05,{h:1.15,d:.55,size:1.15}); };
  const cornerpost=(L,x,z,i,j,y0=FR0-.05,y1=FR1+.05)=>{ for(let y=y0;y<y1-.1;y+=1.7) bb(L,Math.min(x-.1*i,x+EG*i),Math.max(x-.1*i,x+EG*i),y+.015,Math.min(y1,y+1.7)-.015,Math.min(z-.1*j,z+EG*j),Math.max(z-.1*j,z+EG*j),shade(pick(C.TRAV),.1)); };
  const FP=face('x',VX1), portal=(o={})=>{ const h=C.iwan(FP,0,PW,PH,{d:PD,bk:1.3,yb:VH,b:1.55,aw:8.6,ah:14.6,...o}); H.stairs(face('x',VX1+PD),-5.2,5.2,0,2,.22,.7,C.TRAV[1]); return h; };
  const plinth=(glass=1)=>{ const P=[-20.2,-16,-11.8].map(s=>[s,.8]), PZ=[9.4,13.3,17.2].map(s=>[s,.8]); C.box(pli,.02,BH,'buff',{hx:C.archholes(P,2.8,4.1),hz:C.archholes(PZ,2.8,4.1)}); C.archwins(face('x',BX1),P,2.8,4.1,{glass,warm:.35}); C.archwins(face('z',BZ1),PZ,2.8,4.1,{glass,warm:.3}); };
  // round brick shaft with glazed diamonds, four strips of slot windows
  const shaft=(y1=TS+.6,{glaze=5,slots=1}={})=>{ C.shell(C.conemap(TX,TZ,TR,TR1,BH,TS),0,2*PI*TR,BH,y1,{closed:1,glaze,len:1.1,h:.55}); const r=y=>TR+(TR1-TR)*(y-BH)/(TS-BH); add(cy(r(y1)-.08,TR-.08,y1-BH,20),m.black,TX,(BH+y1)/2,TZ); if(slots){ const L=[],G=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI; for(let y=BH+2;y<y1-2.6;y+=3.4){ const R1=r(y+1)+.1; L.push([at(GEO(.16,2.4,.95),TX+Math.cos(a)*R1,y+1.2,TZ+Math.sin(a)*R1,0,-a,0),C.CREAM[1]]); G.push([at(GEO(.2,2.0,.6),TX+Math.cos(a)*(R1+.02),y+1.2,TZ+Math.sin(a)*(R1+.02),0,-a,0),shade(pick(H.GLASS),.3)]); } } mesh(L); mesh(G,m.pane); } };
  // the round pod, drawn round the middle (x, z), y = 0 at its floor
  const pod=(x,z,y,{part='done'}={})=>{ const br=part==='broken',L=[],T=br?C.soot(C.TRAV):C.TRAV,ring=(r,a,b,cols,o={})=>C.shell(C.cylmap(x,z,r),0,2*PI*r,y+a,y+b,{closed:1,len:1.3,h:b-a,cols,v:.1,...o}), rough=br?(u,v)=>Math.sin(u*.9)+Math.sin(u*2.3+v)>-.9:null;
    C.shell(C.conemap(x,z,TR1+.3,OR+.1,y-3,y),0,2*PI*(TR1+.3),y-3,y,{closed:1,len:.95,h:1.5,cols:T,v:.1}); add(cy(OR,TR1+.2,3,20),m.black,x,y-1.5,z); ring(OR+.25,0,.6,T); add(cy(OR-.1,OR-.1,OY1-OY0,24),br?m.dark:m.black,x,y+(OY1-OY0)/2,z);
    C.shell(C.cylmap(x,z,OR-.1),0,2*PI*OR,y+.7,y+3.1,{closed:1,len:1.25,h:1.2,cols:br?[[40,42,42],[24,24,24]]:H.GLASS,v:.4,back:0,mt:m.pane,k1:.04}); C.shell(C.cylmap(x,z,OR-.1),0,2*PI*OR,y+4.9,y+6.2,{closed:1,len:1.25,h:1.3,cols:br?[[40,42,42],[24,24,24]]:[...H.GLASS,H.WARM[0]],v:.4,back:0,mt:m.pane,k1:.04});
    ring(OR+.3,3.1,4.9,T,{h:1.8}); C.tiles(C.cylmap(x,z,OR+.46),[0,2*PI*(OR+.46),y+3.3,y+4.7],{pat:'star',size:1.7,ny:1,burnt:br,on:rough}); [3.15,4.85].forEach(o=>C.hoop(L,x,z,y+o,.24,OR+.62,br?SOOTRING[1]:C.CREAM[0],.6)); C.hoop(L,x,z,y+.6,.2,OR+.6,br?SOOTRING[1]:C.CREAM[1],.6); mesh(L);
    const yr=y+OY1-OY0; ring(OR+.3,OY1-OY0-.35,OY1-OY0+.7,br?C.soot(C.BUFF):C.BUFF,{h:.5,on:rough}); { const o={x0:x-OR,x1:x+OR,z0:z-OR,z1:z+OR,r:OR},K=[]; C.solid(o,yr-.1,yr-.02,br?m.dark:m.slab); C.paving(K,o,yr-.02,yr+.08,{t:2.2,cols:br?C.soot(C.STRAW):C.STRAW,on:br?(u,v)=>Math.sin(u*9)+Math.cos(v*7+u*5)>-.3:null}); mesh(K); } if(!br) C.teamring(x,z,OR+.42,yr+.2,{h:.42}); return yr+.1; };
  const mast=y=>{ const A=[],{lattice}=H; C.shell(C.cylmap(TX,TZ,2.3),0,2*PI*2.3,y,y+3,{closed:1,len:1,h:.5}); add(cy(2.25,2.25,3,16),m.black,TX,y+1.5,TZ); C.tiles(C.cylmap(TX,TZ,2.46),[0,2*PI*2.46,y+1.7,y+2.8],{pat:'chain',size:1.1,ny:1}); { const L=[]; L.push([at(cy(2.7,2.7,.3,20),TX,y+3.1,TZ),C.CREAM[1]],[at(cy(2.3,2.5,.5,20),TX,y+3.45,TZ),shade(C.STRAW[0],.1)],[at(cy(.9,1.1,.7,12),TX,y+3.9,TZ),C.BASE[1]]); mesh(L); } const K=y+3.7; lattice(A,[TX,K,TZ],[TX,MTOP-4,TZ],[1,0,0],[0,0,1],.6,[214,220,222],.11); A.push([bg([TX,MTOP-4,TZ],[TX,MTOP,TZ],.14,.08,6),[214,220,222]]);
    [51,55.5].forEach((q,k)=>{ const r=2.4-k*.9; A.push([bg([TX-r,q,TZ],[TX+r,q,TZ],.08,.08,4),[200,204,206]],[bg([TX,q,TZ-r],[TX,q,TZ+r],.08,.08,4),[200,204,206]]); [[-r,0],[r,0],[0,-r],[0,r]].forEach(([a,b])=>A.push([bg([TX+a,q-1.6,TZ+b],[TX+a,q+.4,TZ+b],.06,.06,5),[200,204,206]])); }); mesh(A); H.bx(TX-.74,TX+.74,48,48.6,TZ-.74,TZ+.74,m.team); add(new THREE.SphereGeometry(.32,8,6),m.flame,TX,MTOP+.2,TZ); };
  const pavwalls=(top=VH)=>{ [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>{ C.wall(F,pav.x0,VX1,MH,top,'buff',{glaze:3}); C.wall(F,MX1,VX1,.02,MH,'buff',{}); }); C.wall(flip(face('x',pav.x0)),VZ0,VZ1,MH,top,'buff',{}); C.wall(FP,VZ0,VZ1,.02,top,'buff',{}); };
  const sigend=(y1=RH)=>C.wall(face('x',RX1),RZ0,RZ1,BH,y1,'buff',{});
  return {C,flip,front,cornerpost,portal,plinth,shaft,pod,mast,pavwalls,sigend,FP};
};

registerBuilding({ id:'ir-hq', name:'Iranian Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const T=kit(H), {C,flip}=T, {m,bg,bb,bx,shade,face,hazard,unit,mesh,block,dishAt,shutter,flag,BLU,c8,drum,tufts}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- main staff wing: brick with arches below, deep pointed bays above, merlons along the roof ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1);
    T.front(FX,MZ0,VZ0,4,{nx:6}); T.front(FX,VZ1,MZ1,4,{nx:6}); T.front(FZ,MX0,MX1,5,{skip:[[-16,-13,0,4.4]]}); T.front(flip(face('x',MX0)),MZ0,MZ1,11,{far:1}); T.front(flip(face('z',MZ0)),MX0,MX1,4,{far:1});
    T.cornerpost(L,MX1,MZ1,1,1); T.cornerpost(L,MX0,MZ1,-1,1);
    const y=C.seamroof(RF.main).top; C.evapcoolers(-9.6,14.6,y,{n:3,k:1.5}); C.evapcoolers(-19.6,14.6,y,{n:3,k:1.5}); C.skydome(-14.6,14.6,y,2.7,{cols:'brick'}); C.watertanks(-20.6,-12.4,y,{n:2,k:1.35}); C.aerials(-21.4,-20.4,y,{n:3,h:5.5,ax:'x'});
    dishAt(-11.6,y+.1,-18,2.5,-2.0,-.7); dishAt(-11.4,y+.1,-12.2,1.9,-2.2,-.6);
    C.doors(FZ,-14.5,1.9,3.2); C.brow(FZ,-16,-13,3.7,{d:1.4}); [-17.4,-10.6].forEach(x=>lampAt(FZ,x,4.75)); }

  // ---------- pavilion with the dome, the tiled portal in front ----------
  { block(pav.x0,VX1,VZ0,VZ1,0,VH,m.slab); T.pavwalls(); const y=C.seamroof(RF.pav).top; C.dome(DX,0,y,DR,{drum:DD}); T.portal({team:1,merlons:1}); C.hsign(face('x',VX1+PD+.1),0,18.55,'ستاد',{size:2.75,pad:.5}); [-6.1,6.1].forEach(z=>lampAt(face('x',VX1+PD+.1),z,5.4)); [-1,1].forEach(e=>C.planter(VX1+PD+1.1,e*8.2,{kind:'cypress',w:1.5,h:1.1,plant:6.4})); }

  // ---------- signals wing: three storeys, big dish and a small turquoise dome as the radome ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); T.sigend(); T.front(face('z',RZ1),RX0,RX1,4,{top:RH,nx:5}); T.front(flip(face('z',RZ0)),RX0,RX1,4,{top:RH,far:1});
    const y=C.seamroof(RF.sig).top; dishAt(2.8,y+.1,-16.8,3.5,-1.9,-.75); block(1.2,4.4,-18.4,-15.2,y,y+1.3,m.steel); C.dome(-2.9,-18,y,2.3,{drum:1,wins:0}); C.evapcoolers(-3.6,-12.8,y,{n:2,ax:'x',k:1.3}); [-1,5].forEach(x=>lampAt(face('z',RZ1),x,4.75)); }

  // ---------- command tower: arcaded plinth, round brick shaft, round pod, mast ----------
  { T.plinth(); C.seamroof(RF.pli); lampAt(face('x',BX1),-14,5.5); lampAt(face('x',BX1),-18.1,5.5); T.shaft(); const y=T.pod(TX,TZ,OY0); T.mast(y); C.evapcoolers(17.4,-14.2,y,{n:1,k:1.2}); C.evapcoolers(10.4,-11.4,y,{n:1,ax:'x',k:1.2}); dishAt(8.6,y+.1,-19.2,1.5,-2.1,-.5); [[17,-20.4],[7.6,-14.4]].forEach(([x,z])=>L.push([bg([x,y,z],[x,y+5.5,z],.08,.04,5),[96,102,106]])); }

  // ---------- vehicle wing: two pointed bays on the sunlit end, brick domes with skylights on the roof ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    DOORS.forEach(([a,b],i)=>{ const c=(a+b)/2; C.archwins(FX,[[c,.02]],b-a,6,{fill:'dark',sill:0,rw:.42}); if(!i) shutter(FX,a+.05,b-.05,.1,3.7,[44,140,130]); else { FX.bx(a+.05,b-.05,3.0,3.7,0,.3,m.dark); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); } }); hazard(FX,16.72,17.28,0,3.6,0,.55,1); hazard(FX,11.7,12.1,0,3.6,0,.55,1); hazard(FX,21.9,22.3,0,3.6,0,.55,1);
    H.truck(GX1+1.4,19.5,0,[196,168,118],'tarp'); C.wall(FX,GZ0,GZ1,.02,GH,'buff',{holes:DOORS.map(([a,b])=>[a,b,0,6.1])}); C.frieze(FX,GZ0,GZ1,7.9,{h:1.15,d:.3,size:1.15});
    { const A=C.spread(GX0+.4,GX1-.3,5).map(s=>[s,.9]); C.archwins(FZ,A,2.6,4.9,{ny:3}); C.wall(FZ,GX0,GX1,.02,GH,'buff',{glaze:1,holes:C.archholes(A,2.6,4.9)}); C.frieze(FZ,GX0,GX1,7.9,{h:1.15,d:.3,size:1.15}); C.wall(flip(face('z',GZ0)),GX0,GX1,.02,GH,'buff',{}); }
    const y=C.seamroof(RF.veh).top; [-2.4,3.4,9.2].forEach(x=>C.skydome(x,16.9,y,2.35,{cols:'brick'}));
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12.2+j*2.5+.03,12.2+(j+1)*2.5-.03,shade(C.BASE[1],.2)); mesh(S); } }

  // ---------- forecourt: path, pool, flag mast, booth and boom, low wall with merlons ----------
  { const S=[],X=VX1+PD+1.6; for(let i=0;i<13;i++) for(let j=0;j<2;j++) bb(S,X+i*1.5+.03,X+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade(j%2===i%2?C.TRAV[1]:C.BASE[2],.12));
    [[-8.4,-3.2]].forEach(([a,b])=>{ bb(S,VX1+PD+2,20.6,0,.3,a,a+.25,C.TRAV[0]); bb(S,VX1+PD+2,20.6,0,.3,b-.25,b,C.TRAV[0]); });
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.TRAV[1]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,C.TURQ[1]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    C.pool(3.2,9.4,3.6,8.6); C.gatehouse(face('x',22.9),-5.2,2.9,2.9,3.2,{boomlen:5.4,side:1}); { const F=face('x',22.8); block(22.2,22.75,3.4,9.6,0,1.7,m.black); C.wall(F,3.4,9.6,.02,1.7,'buff',{}); C.wall(face('z',9.6),22.2,22.8,.02,1.7,'buff',{}); C.merlons(F,3.4,9.6,1.7,{w:1.2,h:.9,d:.5}); } }
  { const P=[]; drum(P,22.4,-9.2,[196,168,118]); drum(P,21.4,-8.4,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-23.4,23.8],[23,22.6],[23.4,-22.8],[-6.6,-23.4],[6.5,10.4]]);
},

// 1: slabs, first courses of brick, the ring of the tower, columns starting, bricks and tiles on site
build1(H){
  const T=kit(H), {C}=T, {m,block,face,siteboard,mesh,bb,shade,pick,YEL,cy,at}=H, L=[];
  [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab)); block(MX1,VX1+PD,-PW/2,PW/2,0,.45,m.slab);
  T.shaft(8.6,{glaze:0,slots:0}); C.hoop(L,TX,TZ,9,.8,TR+.1,[222,160,38],.6); L.push([at(cy(TR,TR,BH,20),TX,BH/2,TZ),C.RAW[1]]);
  C.cframe({x0:MX0+.4,x1:MX1-.4,z0:MZ0+.4,z1:MZ1-.4},[4.4],{y0:.5,nz:9,upto:.72}); C.cframe({x0:GX0+.4,x1:GX1-.4,z0:GZ0+.4,z1:GZ1-.4},[4.6],{y0:.5,upto:.6});
  const w=(F,a,b,h)=>{ C.wall(F,a,b,.02,Math.min(h,.8),'base',{}); if(h>.8) C.wall(F,a,b,.8,h,'buff',{cols:C.RAW}); }; w(face('x',BX1),BZ0,BZ1,2.5); w(face('z',BZ1),BX0,BX1,1.7); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,1.65,m.slab); w(face('z',MZ1),MX0,MX1,1.7); block(MX0+.3,MX1-.05,MZ1-.7,MZ1-.02,.4,1.65,m.slab); w(face('x',GX1),GZ0,GZ1,.75);
  [-1,1].forEach(e=>{ const a=e<0?-PW/2:4.3,b=e<0?-4.3:PW/2; block(VX1,VX1+PD-.05,a+.05,b-.05,.4,2.6,m.black); C.wall(face('x',VX1+PD),a,b,.45,2.7,'buff',{cols:C.RAW}); C.wall(face('z',b),VX1,VX1+PD,.45,2.7,'buff',{cols:C.RAW}); });
  for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,6+i*.24,6.1+i*.24,.3+k*.2,.42+k*.2,-6.6,-.4,shade(C.REBAR,.3)); [-5.6,-1.4].forEach(z=>bb(L,5.8,7.9,0,.3,z-.15,z+.15,[150,116,74])); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,6+i*1.5,7.3+i*1.5,.1+k*.62,.66+k*.62,3.6+j*1.3,4.75+j*1.3,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,12+i*.8,12.7+i*.8,k*.34,k*.34+.3,4,5.6,shade(pick(i%2?C.TURQ:C.TEAL),.14));
  [[MX1-.2,MZ1-.2],[RX1,RZ1],[GX1,GZ0]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,1.9,z-.12,z+.12,YEL)); mesh(L); siteboard(20.6,2,0);
},

// 2: skeletons of every wing, brick climbing the ground floor, the portal in raw brick, wooden ribs of the dome, tower shaft with its yellow form, crane
build2(H){
  const T=kit(H), {C}=T, {m,block,face,siteboard,scaffold,mesh,bb,bg,shade,lattice,add,cy}=H;
  [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab));
  T.shaft(27,{glaze:0}); { const L=[]; C.hoop(L,TX,TZ,28.6,3.2,TR1+.7,[222,160,38],1.4); C.hoop(L,TX,TZ,27,.4,TR1+.9,[60,64,66],1.4); mesh(L); }
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}); C.cframe(inn(main),MF.slice(0,3),{y0:.4,nz:10,nx:4}); C.cframe(inn(main),[13.2,MH-.4],{y0:13.2,nz:10,nx:4,slabs:0}); C.roofframe({...RF.main,part:.3,over:.5}); C.cframe({...inn(pav),z0:VZ0,z1:VZ1},[MH,VH],{y0:MH,nz:3,nx:4,slabs:0}); C.roofframe({...RF.pav,part:1,prop:1}); C.dome(DX,0,VH+.1,DR,{drum:DD,part:'frame',share:.3});
  T.portal({part:'frame'}); block(MX1,VX1,-PW/2,PW/2,.4,MH,m.black);
  C.cframe(inn(sig),[4.4,8.8],{y0:.4}); C.cframe(inn(sig),[RH-.4],{y0:8.8,slabs:0}); C.roofframe({...RF.sig,over:.4}); C.cframe(inn(veh),[4.7,GH-.4],{y0:.4,slabs:0}); C.roofframe({...RF.veh,part:.4}); C.cframe(inn(pli),[BH],{y0:.4});
  // brick going up round the ground floors, arches turned but empty
  [[face('x',MX1),VZ1,MZ1,4],[face('z',MZ1),MX0,MX1,5],[face('z',RZ1),RX0,RX1,4]].forEach(([F,a,b,n])=>{ const A=C.spread(a+.3,b-.3,n).map(s=>[s,.9]); C.archwins(F,A,2.4,3.5,{glass:0,tile:0,cols:C.RAW,ring:C.RAW}); C.wall(F,a,b,.02,4.7,'buff',{cols:C.RAW,holes:C.archholes(A,2.4,3.5)}); }); C.wall(face('x',BX1),BZ0,BZ1,.02,3.4,'buff',{cols:C.RAW}); C.wall(face('z',BZ1),BX0,BX1,.02,3.4,'buff',{cols:C.RAW}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,3.2,m.slab); block(MX0+.5,MX1-.05,MZ1-.6,MZ1-.04,.4,4.6,m.slab); block(MX1-.6,MX1-.04,VZ1,MZ1-.05,.4,4.6,m.slab); block(RX0,RX1,RZ1-.6,RZ1-.04,.4,4.6,m.slab); block(GX1-.6,GX1-.04,GZ0,GZ1,.4,2.1,m.slab); C.wall(face('x',GX1),GZ0,GZ1,.02,2.2,'buff',{cols:C.RAW,holes:DOORS.map(([a,b])=>[a,b,0,6])}); DOORS.forEach(([a,b])=>face('x',GX1).bx(a,b,.4,2.15,-.1,.05,m.black));
  scaffold(face('z',GZ1),GX0+.3,GX1-.3,GH-1); scaffold(face('x',VX1+PD),-PW/2,-4.5,PH*.8,.4);
  { const K=[],X=5.2,Z=-8.4,top=37; lattice(K,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(K,[X-5,top+1,Z],[X+15,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(K,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[140,138,130]); bb(K,X-5.6,X-3.4,top-.6,top+1.6,Z-1,Z+1,[176,174,166]); bb(K,X+.6,X+2,top-1.6,top+.2,Z-1.6,Z-.4,[222,160,38]);
    const hx=X+13; K.push([bg([hx,top+.4,Z],[hx,20,Z],.06,.06,4),[40,40,40]]); for(let k=0;k<3;k++) bb(K,hx-1.6,hx+1.6,18.4+k*.75,19.1+k*.75,Z-1.1,Z+1.1,shade(C.RAW[k],.1)); mesh(K); add(cy(.25,.25,.4,8),m.team,X,top+2.1,Z); add(cy(.12,.12,.6,6),m.steel,X,top+1.6,Z); }
  siteboard(20.6,2,0);
},

// 3: wings faced except one half of the forecourt front, portal tiled half way up, dome closed in bare brick up to its last ring, pod as a bare ring, no mast, no roof gear
build3(H){
  const T=kit(H), {C,flip}=T, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick,at,cy,PI}=H, L=[];
  block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1); T.front(FX,MZ0,VZ0,4,{nx:6}); T.front(face('z',MZ1),MX0,MX1,5); T.front(FX,VZ1,MZ1,4,{glass:0,upper:0,tile:0}); FX.bx(VZ1,MZ1,FR0,FR1,-.02,.04,m.black); C.eggcrate(FX,VZ1,MZ1,FR0,FR0+(FR1-FR0)/2,{nx:6,ny:1,d:EG,cols:C.TRAV,glass:0,tile:0}); T.cornerpost(L,MX1,MZ1,1,1); T.cornerpost(L,MX0,MZ1,-1,1); scaffold(FX,GZ0+.4,MZ1-.4,MH-1,.9); C.seamroof({...RF.main,merlons:0});
  block(pav.x0,VX1,VZ0,VZ1,0,VH,m.slab); T.pavwalls(); C.seamroof({...RF.pav,frieze:0}); C.dome(DX,0,VH+.14,DR,{drum:DD,part:'frame',share:.72}); T.portal({tiled:.55}); scaffold(face('x',VX1+PD),4.6,PW/2,PH-1.6,.4);
  block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); T.sigend(); T.front(face('z',RZ1),RX0,RX1,4,{top:RH,nx:5}); C.seamroof({...RF.sig,merlons:0});
  block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); { const F=face('x',GX1),G=face('z',GZ1),A=C.spread(GX0+.4,GX1-.3,5).map(s=>[s,.9]); C.archwins(F,DOORS.map(([a,b])=>[(a+b)/2,.02]),4,6,{fill:'dark',sill:0,rw:.42}); C.wall(F,GZ0,GZ1,.02,GH,'buff',{holes:DOORS.map(([a,b])=>[a,b,0,6.1])}); C.archwins(G,A,2.6,4.9,{ny:3}); C.wall(G,GX0,GX1,.02,GH,'buff',{glaze:1,holes:C.archholes(A,2.6,4.9)}); } { const y=C.seamroof({...RF.veh,merlons:0}).top; C.skydome(-2.4,16.9,y,2.35,{cols:'brick'}); [3.4,9.2].forEach(x=>C.dome(x,16.9,y,2.35,{h:2.3,drum:.35,part:'frame',share:.4,wins:0,tile:0})); }
  T.plinth(); C.seamroof({...RF.pli,band:0}); T.shaft();
  { L.push([at(cy(OR,TR1+.3,3,20),TX,OY0-1.5,TZ),C.CONCS[1]],[at(cy(OR+.2,OR+.2,.6,24),TX,OY0+.3,TZ),C.CONCS[2]],[at(cy(2.6,2.6,6,14),TX,OY0+3.4,TZ),C.RAW[1]]); for(let i=0;i<12;i++){ const a=i/12*2*PI; bb(L,TX+Math.cos(a)*(OR-.5)-.24,TX+Math.cos(a)*(OR-.5)+.24,OY0+.5,OY1-.2,TZ+Math.sin(a)*(OR-.5)-.24,TZ+Math.sin(a)*(OR-.5)+.24,shade(pick(C.CONCS),.1)); } C.hoop(L,TX,TZ,OY0+4,.5,OR,C.CONCS[2],1.2,24); L.push([at(cy(OR+.1,OR+.1,.5,24),TX,OY1,TZ),C.CONCS[0]]); for(let i=0;i<18;i++){ const a=i/18*2*PI; bb(L,TX+Math.cos(a)*(OR-.4)-.04,TX+Math.cos(a)*(OR-.4)+.04,OY1,OY1+1.2,TZ+Math.sin(a)*(OR-.4)-.04,TZ+Math.sin(a)*(OR-.4)+.04,C.REBAR); } }
  mesh(L); siteboard(20.6,2,0);
},

// hit: brick walls torn, bays broken, the dome burst open on its drum, half the portal down, the tower snapped below its pod, which lies in the forecourt with the mast
destroyed1(H){
  const T=kit(H), {C,flip}=T, {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade}=H, BS=C.soot(C.BUFF), HP={cols:C.HEAP}, L=[];
  scorch(MX0,23,MZ0,MZ1); [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab));
  const hx=s=>s<0?13-Math.abs(s+13)*.3:12.5-Math.abs(s-15)*.3, hz=s=>12.6-Math.abs(s+15)*.35, FX=face('x',MX1), FZ=face('z',MZ1);
  // walls with the arches still standing in them
  const torn=(F,a,b,n,hf)=>{ const S=C.spread(a+.3,b-.3,n),A=S.filter(s=>hf(s)>5).map(s=>[s,.9]),W=S.filter(s=>hf(s)>8.6).map(s=>[s,6.75]); C.archwins(F,A,2.4,3.5,{glass:0,burnt:1}); C.windows(F,W,1.8,2.5,{glass:0,burnt:1}); C.brokenwall(F,a,b,s=>Math.min(hf(s),8.9),{holes:[...C.archholes(A,2.4,3.5),...C.holes(W,1.8,2.5)],t:.6,rough:.5}); };
  torn(FX,MZ0,VZ0,4,hx); torn(FX,VZ1,MZ1,4,hx); torn(FZ,MX0,MX1,5,hz); [[FX,MZ0,VZ0,6],[FX,VZ1,MZ1,6],[FZ,MX0,MX1,6]].forEach(([F,a,b,n],i)=>C.eggcrate(F,a,b,FR0-.2,FR1-.6,{nx:n,ny:2,d:EG,glass:0,cols:C.soot(C.TRAV),gone:[.34,.45,.34][i]}));
  C.cframe({x0:MX0+.5,x1:MX1-.5,z0:MZ0+.5,z1:MZ1-.5},[8.8,14],{y0:.4,nx:4,nz:8,slabs:0,props:0,upto:.99}); broken(face('x',MX0+.6),MZ0,MZ1,s=>15.4-Math.abs(s)*.12,{cols:BS}); broken(face('z',MZ0+.6),MX0,MX1,s=>15.6,{cols:BS}); C.brokenroof({...RF.main,y:MH-3.4,over:.4,keep:.5,drop:9});
  // pavilion and dome: the drum stands, the shell is open to the sky; the portal has lost one shoulder
  block(pav.x0+.6,VX1-.4,VZ0+.6,VZ1-.6,.4,VH-2.2,m.dark); [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>C.brokenwall(F,pav.x0,VX1,s=>VH-1.4-Math.abs(s+17)*.12,{t:.5,rough:.7})); C.brokenwall(face('x',VX1),VZ0,VZ1,s=>VH-1.6,{t:.4,rough:.6}); C.dome(DX,0,VH-2.2,DR,{drum:DD,part:'broken'}); T.portal({part:'broken'});
  C.brokenwall(face('z',RZ1),RX0,RX1,s=>9.4-Math.abs(s-1)*.4,{holes:C.archholes([[-4.1,.9],[-.6,.9],[2.9,.9]],2.4,3.5)}); C.archwins(face('z',RZ1),[[-4.1,.9],[-.6,.9],[2.9,.9]],2.4,3.5,{glass:0,burnt:1}); broken(face('z',RZ0+.6),RX0,RX1,s=>11.5,{cols:BS}); C.brokenroof({...RF.sig,y:RH-3.6,over:.4,keep:.45,drop:9});
  // tower: round shaft standing to about 28 m
  C.shell(C.conemap(TX,TZ,TR,TR1,BH,TS),0,2*Math.PI*TR,.4,29,{closed:1,glaze:5,gq:[[40,120,112]],gc:C.soot(C.TEAL),cols:C.soot(C.BUFF),len:1.1,h:.55,k0:-.5,back:0,on:(u,v)=>v<25.5+3*Math.sin(u*.45+.6)+1.2*Math.sin(u*1.7)}); H.add(H.cy(TR1+.1,TR-.5,23,18),m.dark,TX,11.7,TZ);
  C.brokenwall(face('x',BX1),BZ0,BZ1,s=>5.6-Math.abs(s+16)*.12,{holes:C.archholes([[-20.2,.8],[-16,.8]],2.8,4.1)}); C.archwins(face('x',BX1),[[-20.2,.8],[-16,.8]],2.8,4.1,{glass:0,burnt:1}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>4.4); C.solid(pli,.4,3,m.dark,-.7);
  // the pod and the mast lie from the tower foot into the forecourt
  C.lay(()=>T.pod(0,0,0,{part:'broken'}),[12.6,5.6,-1.6],[.98,.5,-.28],.92); bb(L,8.6,16,0,2.4,-6.6,-1.4,[90,80,64]); H.lattice(L,[16.4,1.6,4.6],[20.6,1.0,9.6],[0,1,0],[.8,0,-.6],.55,[176,178,176],.12); C.sherds(6,20,-3,9,46,{h:.6,k:1.5});
  C.brokenwall(face('x',GX1),GZ0,GZ1,s=>s>12&&s<17?6.6:7-Math.abs(s-19)*.4,{holes:[[...DOORS[0],0,6]]}); C.archwins(face('x',GX1),[[14.5,.02]],4,6,{glass:0,burnt:1,sill:0}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>6.8-Math.abs(s-4)*.24,{holes:C.archholes([[-.1,.9],[3.6,.9]],2.6,4.9)}); C.archwins(face('z',GZ1),[[-.1,.9],[3.6,.9]],2.6,4.9,{glass:0,burnt:1}); broken(face('z',GZ0+.6),GX0,GX1,s=>7.4,{cols:BS}); C.brokenroof({...RF.veh,y:GH-2.4,keep:.5,drop:6});
  L.push([bg([FLX+6,0,FLZ+6],[FLX+6,7,FLZ+6],.13,.13,8),[200,204,206]],[bg([FLX+6,7,FLZ+6],[FLX+8.6,8.6,FLZ+8],.12,.12,8),[200,204,206]]); mesh(L); C.teamline(face('z',GZ1),GX0+.6,GX0+3.4,6.2,{d:.3}); C.evapcoolers(-9.4,17,11.4,{n:2,k:1.4,burnt:1});
  rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,6,260,{ember:.1,...HP}); rubble(RX0,RX1,RZ0,RZ1,3.6,110,{ember:.08,...HP}); rubble(BX0,BX1+1,BZ0,BZ1+1,3,110,{ember:.1,...HP}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3,90,HP); rubble(VX1+PD-1.5,VX1+PD+3,1,PW/2+1,2.2,50,HP);
},

// low heap of brick and turquoise tile; the tower stump, one pier of the portal and a piece of the dome still mark the place
destroyed2(H){
  const T=kit(H), {C}=T, {m,block,face,broken,rubble,scorch,mesh,bb,PI}=H, BS=C.soot(C.BUFF), HP={cols:C.HEAP};
  scorch(MX0,23,MZ0,MZ1); broken(face('x',MX0+.6),MZ0,MZ1,s=>2.2+1.5*Math.sin(s*.33+1),{cols:BS}); broken(face('z',MZ0+.6),MX0,RX1,s=>2+1.6*Math.sin(s*.4),{cols:BS});
  C.shell(C.conemap(TX,TZ,TR,TR1,BH,TS),0,2*PI*TR,.1,10,{closed:1,glaze:5,gq:[[40,120,112]],gc:C.soot(C.TEAL),cols:BS,len:1.1,h:.55,k0:-.5,back:0,on:(u,v)=>v<7+2.4*Math.sin(u*.45+2.4)+.8*Math.sin(u*1.7)}); H.add(H.cy(TR-.5,TR-.4,4.6,18),m.dark,TX,2.4,TZ);
  [[face('x',MX1),VZ1+2,GZ0,1.8],[face('z',MZ1),MX0,-11,2],[face('x',BX1),BZ0,-14,1.8]].forEach(([F,a,b,h])=>C.brokenwall(F,a,b,s=>h,{t:.7,rough:.5}));
  { const F=face('x',VX1+PD); block(VX1,VX1+PD-.1,-PW/2+.1,-4.5,0,6.4,m.dark); C.brokenwall(F,-PW/2,-4.3,s=>7.6-Math.abs(s+6)*.8,{kind:'tile',pat:'chain',t:.6}); C.brokenwall(face('z',-4.3),VX1,VX1+PD,s=>6.6,{t:.6}); }
  rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.8,320,HP); rubble(RX0,BX1,RZ0,BZ1,4.2,200,HP); rubble(GX0,GX1,GZ0,GZ1,2.4,120,HP); rubble(MX1,VX1+PD+3.5,-4,8,2,70,HP);
  C.lay(()=>C.dome(0,0,0,5.2,{drum:0,part:'broken',core:0}),[-10.4,2.6,3.6],[.5,.3,-.42],.82); C.sherds(-20,6,-8,18,120,{h:2.6,k:1.7}); C.sherds(4,20,-6,9,60,{h:.5,k:1.5});
  C.lay(()=>{ C.solid({x0:-5,x1:5,z0:-5,z1:5,r:5},0,.5,m.dark); C.shell(C.cylmap(0,0,5.1),0,2*PI*5.1,.1,1.5,{closed:1,len:1.2,h:.7,cols:C.soot(C.TRAV)}); C.tiles(C.cylmap(0,0,5.3),[0,2*PI*5.3,.2,1.4],{pat:'star',size:1.7,ny:1,burnt:1}); },[12.6,1.4,-1],[.32,.4,-.14]);
  const L=[]; bb(L,9.6,15.6,0,1.2,-4,2,[84,76,62]); H.lattice(L,[13,1.0,4],[3.8,1.0,9],[0,1,0],[1,0,1].map(v=>v*.707),.5,[130,130,126],.11); mesh(L);
}});
}
