// Iranian power station (ir-power), 4 × 4 tiles: the same plan as `power`. Kept: two cooling towers at the back with the chimney between them,
// the long turbine hall with rooflights on its ridge and the yellow bolt to the sun, the taller boiler house with its open top and stair tower, the
// flue duct, the transformer yard with its gantry on the sunny side, the red aviation lights that flash.
// Iranian: three big rings of turquoise tile round each pale cooling tower, a brick hall with giant pointed bays under a pale pointed vault with turquoise
// ribs and a tiled gable, a boiler house in sand concrete with an open pointed loggia and merlons on top and the board نیروگاه (power station),
// the stair tower as a tall brick wind tower, a round brick chimney with rings of tile, a low brick yard wall with merlons.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, TA=[-11,-12.2], TB=[11,-12.2], T0=4.2, TT=36, TN=32, TROWS=18, RW=5.6, YW=26, TBB=17.3;   // towers: centres, shell foot and top, panels round, rows, waist
const tr=y=>RW*Math.sqrt(1+((y-YW)/TBB)**2), R0=tr(T0);                                         // shell radius at a height
const HX0=-12, HX1=9, HZ0=3, HZ1=15, HE=14.2, HV=4.8, ZC=(HZ0+HZ1)/2;                                   // turbine hall: box, springing and rise of the vault
const BX0=-22, BX1=-12, BZ0=-1, BZ1=15, BH=25, BT=31;                                           // boiler house: closed up to BH, open concrete frame to BT
const CX=0, CZ=-13.4, CH=50, CR=2.0, DUZ=1;                                                     // chimney
const YX0=11, YX1=22, YZ0=-1.5, YZ1=18.6, TRZ=13.2, TRX=[14.3,19.5];                            // transformer yard and the two transformers
const DZ=[4.4,8.4], DH=7.4;                                                                     // turbine hall door on +X
const BAYS=[-9.5,-4.1,1.3,6.5], BW=3.9, GY=[2.4,12.3];                                          // glass bays of the hall: middles, width, heights
const RINGS=[[28.8,33.4,'star',10],[19.6,22.8,'diamond',12],[7.6,12.0,'star',12]];                  // tile rings of the towers: from, to, pattern, repeats
const hall={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, boil={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1}, stair={x0:-21.6,x1:-17.6,z0:BZ1-.2,z1:BZ1+3.6}, SH=BT+4.6;
const RF={ hall:{kind:'vault',...hall,y:HE,h:HV,ax:'x',n:1}, boil:{kind:'flat',...boil,y:BT,over:.4,p:.8,ax:'z',merlons:{w:1.6,h:1.1}} };
const DK=[52,60,66], LT=[255,226,160], XF=[150,158,146];

// one cooling tower: lapped plates in and out, V legs, basin, rings of tile. rows/hf limit how much stands (hf(i) = rows left at panel i of TN); burnt uses scorched colours
function tower(H,C,cx,cz,{rows=TROWS,hf=null,burnt=0,band=1,rim=1,legs=1,form=0,core=1,water=1,tiled=1}={}){
  const {THREE,m,GEO,mesh,bg,shade,pick,add,cy,at}=H, n=TN, dh=(TT-T0)/TROWS, SK=burnt?C.soot(C.TRAV):[[228,214,186],[219,204,175],[236,223,197],[211,196,166]], BT1=burnt?C.soot(C.BETON):C.BETON, U=2*PI*RW, top=T0+rows*dh;
  const M=(u,v,k)=>{ const r=tr(v)+k,a=u/RW; return [cx+Math.cos(a)*r,v,cz+Math.sin(a)*r]; }, lim=u=>{ const i=Math.floor(((PI/2-u/RW)/(2*PI)*n)%n+n)%n; return T0+Math.min(rows,hf(i))*dh; }, on=hf?(u,v)=>v<lim(u):null;
  if(rows>0){ C.shell(M,0,U,T0,top,{closed:1,len:1.15,h:1.15,cols:SK,v:.12,gap:.06,k0:-.1,k1:.16,back:0,on}); C.shell(M,0,U,T0,top,{closed:1,len:1.4,h:1.8,cols:burnt?[[58,54,48],[48,44,40]]:[[150,139,116],[140,129,107]],v:.12,gap:0,k0:-.05,k1:-.34,back:0,on});
    if(tiled) RINGS.forEach(([a,b,pat,nx])=>{ if(!hf&&b>top-.4) return; const o2=hf?(u,v)=>v<lim(u)-.6&&Math.abs(Math.sin(Math.floor(u/1.3)*7.7+Math.floor(v/1.2)*3.1))>.3:null; C.tiles(M,[0,U,a,b],{pat,nx,ny:1,k:.24,lift:.06,burnt:0,dim:burnt?.66:1,on:o2}); const E=[]; if(!hf) [a-.18,b+.18].forEach(y=>C.hoop(E,cx,cz,y,.36,tr(y)+.42,C.CREAM[0],.4,40)); if(E.length) mesh(E); }); }
  if(legs){ const G=[], q=burnt?[88,82,72]:C.TRAV[1]; for(let i=0;i<n;i++){ const t=i/n*2*PI, s=PI/n, P=k=>[cx+Math.sin(k)*(R0+.1),.9,cz+Math.cos(k)*(R0+.1)], Tp=[cx+Math.sin(t)*R0,T0,cz+Math.cos(t)*R0]; G.push([bg(P(t-s),Tp,.24,.24,5),q],[bg(P(t+s),Tp,.24,.24,5),q]); }
    for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; G.push([at(GEO(2*R0*Math.tan(PI/n)+.05,.5,.7),cx+Math.sin(t)*R0,T0-.05,cz+Math.cos(t)*R0,0,t,0),shade(BT1[1],.06)]); } mesh(G); if(core) add(cy(R0-.9,R0-.9,T0-1,24),m.black,cx,(T0+1)/2,cz); }
  { const B=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI; B.push([at(GEO(2*(R0+.9)*Math.tan(PI/40)-.06,1.1,.5),cx+Math.sin(t)*(R0+.9),.55,cz+Math.cos(t)*(R0+.9),0,t,0),shade(pick(BT1),.1)]); } if(water||burnt) B.push([at(cy(R0+.7,R0+.7,.8,40),cx,.4,cz),burnt?[40,40,38]:[54,150,146]]); else { B.push([at(cy(R0+.7,R0+.7,.5,40),cx,.25,cz),[60,60,58]]); for(let a=-R0;a<R0;a+=2.3) for(let b=-R0;b<R0;b+=1.5) if(Math.hypot(a+1.15,b+.75)<R0) B.push([at(GEO(2.2,.3,1.4),cx+a+1.15,.6,cz+b+.75),shade(pick(C.CONCS),.12)]); } mesh(B); }
  if(rows>=TROWS-2&&!burnt){ const F=[]; F.push([at(cy(R0-1,R0-1,.2,24),cx,T0+.2,cz),[78,82,80]]); for(let k=-3;k<=3;k++) F.push([at(GEO(.2,.25,2*(R0-1.4)*Math.cos(Math.asin(Math.abs(k)/4.2))),cx+k*2,T0+.4,cz),[60,62,60]]); mesh(F); }
  if(rows>=TROWS&&rim){ const tp=tr(TT), Rm=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; Rm.push([at(GEO(2*(tp+.1)*Math.tan(PI/n)+.04,.6,.75),cx+Math.sin(t)*(tp+.05),TT+.25,cz+Math.cos(t)*(tp+.05),0,t,0),shade(i%2?C.TURQ[1]:C.CREAM[0],.06)]); } mesh(Rm);
    const Q=[]; [0,PI/2,PI,1.5*PI].forEach(t=>Q.push([at(GEO(.5,.4,.5),cx+Math.sin(t)*(tp+.05),TT+.7,cz+Math.cos(t)*(tp+.05)),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; add(H.merge(Q),m.sign,0,0,0,g); }
  if(band&&rows>=TROWS-1) C.teamring(cx,cz,tr(34.9)+.2,34.9,{h:.6,n:40});
  // climbing formwork: a yellow work ring and a dark shutter band round the top course
  if(form){ const y=T0+rows*dh, r=tr(y), F=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI,s=(k,h,d,e,dy,q)=>F.push([at(GEO(2*(r+k)*Math.tan(PI/n),h,d),cx+Math.sin(t)*(r+e),y+dy,cz+Math.cos(t)*(r+e),0,t,0),q]); s(.9,.14,1.2,.7,-.4,[196,150,92]); s(.3,1.6,.14,.25,.6,[60,64,66]); s(1.3,.12,.1,1.3,.6,[224,170,40]); } mesh(F); }
}

const kit=H=>{
  const C=IR(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bx,add,hazard,shutter,lattice,YEL}=H;
  RF.boil.cols=C.CONCS; RF.boil.merlons.cols=C.CONCS;
  const FX=face('x',HX1), FZ=face('z',HZ1), GX=face('x',BX1), GZ=face('z',BZ1);
  // long side of the hall: brick with four giant pointed bays and a band of tile. x0 = where the finished part starts
  const hallwall=(x0=HX0,{glass=1,raw=0,top=HE}={})=>{ const P=BAYS.filter(s=>s-BW/2>x0-.2).map(s=>[s,GY[0]]), h=GY[1]-GY[0], hs=C.archholes(P,BW,h); C.archwins(FZ,P,BW,h,raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.2,nx:4,ny:5}); C.wall(FZ,x0,HX1,.02,1.6,'base'); C.wall(FZ,x0,HX1,1.6,top,'buff',{cols:raw?C.RAW:C.BUFF,glaze:raw?0:1,holes:hs}); if(!raw) C.frieze(FZ,x0,HX1,HE-.75,{h:1,d:.3,size:1}); };
  const DM=(DZ[0]+DZ[1])/2, DW=DZ[1]-DZ[0], DOOR=C.archholes([[DM,.02]],DW,DH+.8);
  const hallfront=(raw=0)=>{ C.wall(FX,HZ0,HZ1,.02,1.6,'base',{holes:DOOR}); C.wall(FX,HZ0,HZ1,1.6,HE,'buff',{cols:raw?C.RAW:C.BUFF,glaze:raw?0:1,holes:DOOR}); C.wall(flip(face('z',HZ0)),HX0,HX1,.02,HE,'buff',{k:1.2}); };
  const doorframe=(open=0)=>{ C.archwins(FX,[[DM,.02]],DW,DH+.8,{fill:'dark',sill:0,rw:.42}); if(!open) shutter(FX,DZ[0]+.05,DZ[1]-.05,.1,DH-2,[44,140,130]); hazard(FX,DZ[0]-.6,DZ[0],0,DH-2,0,.6,1); hazard(FX,DZ[1],DZ[1]+.6,0,DH-2,0,.6,1); };
  // dark board with the yellow bolt
  const bolt=(y0=8.7,y1=13.3)=>{ const c=ZC,a=c-2.9,b=c+2.9,ym=(y0+y1)/2,L=[],K=[],S=[],n=5; for(let i=0;i<n;i++) for(let j=0;j<4;j++) FX.bb(K,a+i*(b-a)/n+.01,a+(i+1)*(b-a)/n-.01,y0+j*(y1-y0)/4+.01,y0+(j+1)*(y1-y0)/4-.01,.05,.3,shade([44,50,52],.1)); mesh(K); [[a-.3,b+.3,y1,y1+.3],[a-.3,b+.3,y0-.3,y0],[a-.3,a,y0,y1],[b,b+.3,y0,y1]].forEach(q=>FX.bb(L,...q,0,.48,C.CREAM[0])); [[a-.6,b+.6,y1+.3,y1+.6],[a-.6,b+.6,y0-.6,y0-.3],[a-.6,a-.3,y0-.3,y1+.3],[b+.3,b+.6,y0-.3,y1+.3]].forEach(q=>FX.bb(L,...q,0,.36,C.TURQ[1])); mesh(L); FX.bar(S,[c+1.4,y1-.55],[c-.4,ym+.3],.95,.2,[244,196,44]); FX.bar(S,[c-.95,ym+.4],[c+.95,ym-.4],.85,.2,[244,196,44]); FX.bar(S,[c+.4,ym-.3],[c-1.4,y0+.55],.95,.2,[244,196,44]); S.forEach(e=>e[0].translate(.32,0,0)); mesh(S,m.sign); };
  // boiler house, closed part up to h: sand concrete, tall pointed windows, a band of tile under the loggia
  const TW=[[-14.8,3.6]], UW=[[.9,4]], boiler=(h=BH,{win=1,raw=0}={})=>{ const hi=h>21, a=hi?C.archholes(TW,3.6,15.4):[], b=hi?C.archholes(UW,2.2,12):[]; if(hi){ C.archwins(GZ,TW,3.6,15.4,{glass:win,nx:3,ny:8,warm:.2}); C.archwins(GX,UW,2.2,12,{glass:win,nx:2,ny:6}); }
    C.wall(GZ,BX0,BX1,.02,h-.05,'conc',{holes:a}); C.wall(GX,BZ0,HZ0,.02,Math.min(h,HE),'conc',{holes:b}); if(h>HE) C.wall(GX,BZ0,BZ1,HE,h-.05,'conc',{holes:b}); C.wall(flip(face('x',BX0)),BZ0,BZ1,.02,h-.05,'conc',{k:1.2}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,h-.05,'conc',{k:1.2}); if(hi&&win){ [[GZ,BX0,BX1]].forEach(([F,p,q])=>C.frieze(F,p,q,h-.75,{h:1.15,d:.3,size:1.15})); } };
  // open loggia of pointed arches round the top floor, the boiler drum shows through it
  const loggia=()=>{ [[face('z',BZ1-.75),BX0+.05,BX1-.05,3],[face('x',BX1-.75),BZ0+.05,BZ1-.05,5],[flip(face('x',BX0+.75)),BZ0+.05,BZ1-.05,5],[flip(face('z',BZ0+.75)),BX0+.05,BX1-.05,3]].forEach(([F,p,q,n])=>C.eggcrate(F,p,q,BH+.1,BT,{nx:n,ny:1,d:.75,t:.7,glass:0,sill:0,cols:C.TRAV})); };
  // open concrete frame above it with the boiler drum, pipes, a mid floor with yellow rails
  const frame=(o={})=>{ const s={x0:BX0+.1,x1:BX1-.1,z0:BZ0+.1,z1:BZ1-.1}; C.cframe(s,[BT-.4],{y0:BH,nx:2,nz:4,w:.75,slabs:0,props:0,...o}); };
  const topgear=()=>{ const S=[],y=BH+.2,xm=(BX0+BX1)/2,zm=(BZ0+BZ1)/2,D=[]; [y,y+3.3].forEach((h,k)=>{ [.6,1.15].forEach(q=>{ S.push([bg([BX1-.1,h+q,BZ0],[BX1-.1,h+q,BZ1],.06,.06,4),YEL],[bg([BX0,h+q,BZ1-.1],[BX1,h+q,BZ1-.1],.06,.06,4),YEL]); }); if(k) for(let i=0;i<8;i++) bb(S,BX0+.5+i*1.15,BX0+1.55+i*1.15,h-.16,h,BZ0+.5,BZ1-.5,shade(C.TRAV[1],.15)); }); mesh(S);
    D.push([at(cy(1.35,1.35,10,18),xm,BT-2.2,zm,PI/2),[222,224,218]]); [-5,5].forEach(o=>D.push([at(new THREE.SphereGeometry(1.35,14,10),xm,BT-2.2,zm+o),[222,224,218]])); [-3.4,0,3.4].forEach(o=>[-1.6,1.6].forEach(p=>D.push([at(cy(.4,.4,BT-2.2-BH,10),xm+p,(BT-2.2+BH)/2,zm+o),shade(C.TRAV[0],.1)]))); mesh(D); };
  // stair tower: a brick wind tower with small windows up its front
  const SM=(stair.x0+stair.x1)/2, SZ=(stair.z0+stair.z1)/2, stairs=(part='done')=>{ C.badgir(SM,SZ,SH,{w:stair.x1-stair.x0,d:stair.z1-stair.z0,kind:'buff',slots:3,head:.3,part,k:1.25}); if(part!=='done') return; const F=face('z',stair.z1+.12); C.archwins(F,[8,13.4,18.8].map(y=>[SM,y]),1.3,3,{nx:2,ny:2,warm:.4}); C.archwins(F,[[SM,.05]],2,4,{fill:'dark',sill:0}); C.doors(F,SM,1.5,2.7); };
  // round brick chimney with rings of tile, platforms and a ladder. h = height reached
  const chimney=(h=CH,{done=1,part='done'}={})=>{ C.bstack(CX,CZ,h,CR,{full:CH,part,taper:.86,rings:done?[.6,.84]:[],band:0}); C.solid({x0:CX-2.7,x1:CX+2.7,z0:CZ-2.7,z1:CZ+2.7},0,1.4,m.slab); if(!done) return; C.teamring(CX,CZ,CR*.86+.08,h-2.7,{h:1.1,n:20});
    const K=[]; [36,CH-4.8].forEach(y=>{ const cr=CR*(1-.14*y/CH); K.push([at(cy(cr+1,cr+.9,.22,12),CX,y-.1,CZ),shade(C.TRAV[1],.1)]); for(let i=0;i<12;i++){ const t=i/12*2*PI,u=(i+1)/12*2*PI,r=cr+.95; [.6,1.1].forEach(q=>K.push([bg([CX+Math.sin(t)*r,y+q,CZ+Math.cos(t)*r],[CX+Math.sin(u)*r,y+q,CZ+Math.cos(u)*r],.05,.05,4),YEL])); K.push([bg([CX+Math.sin(t)*r,y,CZ+Math.cos(t)*r],[CX+Math.sin(t)*r,y+1.1,CZ+Math.cos(t)*r],.05,.05,4),YEL]); } }); for(let y=1.6;y<CH-.5;y+=.55) bb(K,CX+CR+.25,CX+CR+.4,y,y+.09,CZ-.4,CZ+.4,DK); [-.42,.42].forEach(o=>bb(K,CX+CR+.22,CX+CR+.42,1.4,CH-1,CZ+o-.06,CZ+o+.06,DK)); mesh(K); };
  // steel duct from the boiler house to the chimney on concrete legs
  const duct=()=>{ const L=[],y0=24.6,y1=27,z=DUZ,q=()=>shade(pick(C.TRAV),.1); for(let x=BX1;x<CX+1.2-.1;x+=1.32) bb(L,x+.02,Math.min(CX+1.2,x+1.3),y0,y1,z-1.2,z+1.2,q()); for(let s=CZ+CR;s<z-1.3;s+=1.36) bb(L,CX-1.2,CX+1.2,y0,y1,s+.02,Math.min(z-1.2,s+1.34),q()); for(let x=BX1+1.32;x<CX+1.2;x+=1.32) bb(L,x-.09,x+.09,y0-.12,y1+.12,z-1.32,z+1.32,C.K(C.TRAV[3],.8)); for(let s=CZ+CR+1.36;s<z-1.3;s+=1.36) bb(L,CX-1.32,CX+1.32,y0-.12,y1+.12,s-.09,s+.09,C.K(C.TRAV[3],.8)); [[-6,z],[CX,z]].forEach(([x,s])=>{ [-1,1].forEach(a=>{ for(let y=0;y<y0-.5;y+=2.5) bb(L,x+a*1.2-.32,x+a*1.2+.32,y+.01,Math.min(y0-.4,y+2.5)-.01,s-.4,s+.4,shade(pick(C.WHITEB),.1)); }); [8,16,y0-.4].forEach(y=>bb(L,x-1.5,x+1.5,y-.5,y,s-.35,s+.35,shade(C.WHITEB[1],.06))); bb(L,x-1.6,x+1.6,y0-.4,y0,s-1.4,s+1.4,C.WHITEB[2]); }); mesh(L); };
  const pads=()=>TRX.forEach(x=>bx(x-2.2,x+2.2,0,.6,TRZ-2.4,TRZ+2.4,m.slab));
  const xfm=(x,full=1)=>{ const z=TRZ,T=[]; bb(T,x-1.5,x+1.5,.6,4.0,z-1.8,z+1.8,XF); bb(T,x-1.6,x+1.6,4.0,4.25,z-1.9,z+1.9,C.K(XF,.86)); [-1,1].forEach(s=>{ for(let k=0;k<9;k++) bb(T,x-1.35+k*.32,x-1.27+k*.32,.9,3.7,z+s*1.8,z+s*2.55,C.K(XF,1.12)); bb(T,x-1.45,x+1.45,3.7,3.82,z+s*1.8,z+s*2.6,C.K(XF,.86)); }); if(full){ T.push([at(cy(.55,.55,3.2,12),x-.9,4.95,z,PI/2),[224,224,216]]); [-1.2,1.2].forEach(o=>T.push([bg([x-.9,4.2,z+o],[x-.9,4.5,z+o],.1,.1,4),C.K(XF,.8)])); [-1,0,1].forEach(o=>{ T.push([at(cy(.18,.22,3.2,10),x+.7,5.85,z+o*1.05),[206,170,130]]); for(let k=0;k<7;k++) T.push([at(cy(.36,.36,.12,10),x+.7,4.5+k*.42,z+o*1.05),[176,112,78]]); T.push([at(cy(.14,.14,.4,8),x+.7,7.6,z+o*1.05),[150,152,150]]); }); } mesh(T); };
  const yardwall=(gone=0)=>{ const F=face('z',YZ1),x0=YX0-.4; block(x0,YX1,YZ1-.6,YZ1-.05,0,gone?1.2:1.9,m.black); if(gone) C.brokenwall(F,x0,YX1,s=>1.9-Math.abs(Math.sin(s*.7))*.8,{t:.4}); else { C.wall(F,x0,YX1,.02,1.9,'buff'); C.wall(flip(face('z',YZ1-.62)),x0,YX1,.02,1.9,'buff'); C.merlons(F,x0,YX1,1.9,{w:1.3,h:.95,d:.6}); } };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const slabs=(mt=m.slab)=>{ block(HX0,HX1,HZ0,HZ1,0,.5,mt); block(BX0,BX1,BZ0,BZ1,0,.5,mt); };
  return {C,flip,FX,FZ,GX,GZ,hallwall,hallfront,doorframe,bolt,boiler,loggia,topgear,stairs,chimney,duct,pads,xfm,inn,slabs,yardwall,SM,SZ,DM};
};

registerBuilding({ id:'ir-power', name:'Iranian Power Station', role:'Makes power, factories work faster · 4 × 4 tiles', dist:122, ty:19, seed:83,
// in the game the red aviation lights round the chimney top and the two tower rims flash: on for a second, off for a second.
anim:{ frames:8, fps:4, run(root,t){ root.traverse(o=>{ if(o.name==='beacon') o.visible=t<.5; }); } },

build(H){
  const K=kit(H), {C,FX,FZ,GX}=K, {add,m,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,GEO,block,lattice,merge,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  tower(H,C,...TA); tower(H,C,...TB);

  // ---------- turbine hall: brick with giant pointed bays, pale vault with turquoise ribs, bolt over the door ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.black); K.hallwall(); K.hallfront(); K.doorframe(); K.bolt(); C.barrel(HX0,HX1,HZ0,HZ1,HE,{ax:'x',h:HV,kind:'trav',pattern:'ribs',ends:'tile',team:1,lights:0}); [-9,-3.9,1.2,6.2].forEach(x=>C.skydome(x,ZC,HE+HV-.35,1.15,{cols:'brick',drum:.6})); [-6.8,-1.4,4].forEach(s=>lampAt(FZ,s,2)); [HX0+.75,HX1-.75].forEach(s=>C.teamline(FZ,s-.6,s+.6,1.9,{d:.3})); C.teamline(FX,8.9,HZ1-.4,8.2,{d:.24}); C.teamline(FX,HZ0+.4,3.8,8.2,{d:.24});
    C.archwins(FX,[[HZ1-3,.05]],2.2,4,{fill:'dark',sill:0}); C.doors(FX,HZ1-3,1.6,2.8); bx(HX1,YX0+1,0,.12,DZ[0]-.4,DZ[1]+.4,m.slab); [DZ[0]+.9,DZ[1]-.9].forEach(z=>bb(L,HX1,YX0+1,.12,.3,z-.08,z+.08,[90,94,96])); }

  // ---------- boiler house: sand concrete, open pointed loggia with the drum, name board, wind tower with the stairs ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); K.boiler(); bx(BX0,BX1,BH-.1,BH+.15,BZ0,BZ1,m.deck); K.loggia(); K.topgear(); const y=C.seamroof(RF.boil).top; C.evapcoolers(-14.6,4.6,y,{n:3,k:1.45}); unit(-18.8,y,3.4,3,1.4,4,2); C.watertanks(-15,11.4,y,{n:2,k:1.35,ax:'x'}); C.aerials(-20.6,-.0,y,{n:2,h:4,ax:'z'});
    C.hsign(GX,7.4,BH-2.55,'نیروگاه',{size:2.75,pad:.42}); K.stairs(); }

  // ---------- flue duct and chimney between the towers ----------
  K.duct(); K.chimney(); { const A=[]; [[CX+CR,CZ],[CX-CR,CZ],[CX,CZ+CR]].forEach(([x,z])=>A.push([at(GEO(.4,.4,.4),x,CH-.6,z),[255,70,40]])); const g=H.group(0,0,0); g.name='beacon'; add(merge(A),m.sign,0,0,0,g); }

  // ---------- transformer yard: two transformers with a fire wall, breakers, switchgear gantry, low wall and fence ----------
  { K.pads(); TRX.forEach(x=>K.xfm(x)); { const x0=(TRX[0]+TRX[1])/2-.35,x1=x0+.7; block(x0,x1,TRZ-3,TRZ+3,0,6,m.slab); C.wall(face('z',TRZ+3),x0,x1,.05,6,'conc',{len:1}); C.wall(face('x',x1),TRZ-3,TRZ+3,.05,6,'conc'); bb(L,x0-.1,x1+.1,6,6.25,TRZ-3.1,TRZ+3.1,C.WHITEB[1]); }
    { const y=7.4,q=[176,190,196]; bb(L,HX1,TRX[1]-1.6,y,y+.9,TRZ-3.4,TRZ-2.6,q); for(let x=HX1+.6;x<TRX[1]-1.6;x+=.9) bb(L,x,x+.1,y-.05,y+.95,TRZ-3.45,TRZ-2.55,C.K(q,.75)); TRX.forEach(x=>bb(L,x-1.8,x-1.0,4.2,y,TRZ-3.4,TRZ-2.6,q)); [10.6,12.6,16.9].forEach(x=>bb(L,x-.12,x+.12,0,y,TRZ-3.12,TRZ-2.88,C.TRAV[3])); }
    { const z=1.2,xa=YX0+1.4,xb=YX1-.6,hG=15,G=[],W=[214,222,224]; [xa,xb].forEach(x=>lattice(G,[x,0,z],[x,hG,z],[1,0,0],[0,0,1],.55,W,.12)); lattice(G,[xa-.6,hG-.55,z],[xb+.6,hG-.55,z],[0,1,0],[0,0,1],.55,W,.12); [xa,xb].forEach(x=>bb(G,x-.9,x+.9,0,.4,z-.9,z+.9,C.BETON[1])); mesh(G);
      const P=[],ph=[xa+2.2,(xa+xb)/2,xb-2.2],IN=[176,112,78]; ph.forEach((x,k)=>{ for(let i=0;i<6;i++) P.push([at(cy(.3,.3,.12,10),x,hG-1.4-i*.34,z),IN]); P.push([bg([x,hG-1.1,z],[x,hG-3.4,z],.06,.06,4),[150,150,146]]); const bz=6.4; P.push([bg([x,hG-3.4,z],[x,6.4,bz],.06,.06,4),[60,60,58]],[at(GEO(.9,1.3,.9),x,2.6,bz),[186,196,200]],[at(cy(.14,.14,2,8),x,.95,bz),[150,152,150]]); for(let i=0;i<5;i++) P.push([at(cy(.3,.3,.12,10),x,3.4+i*.38,bz),IN]); P.push([bg([x,5.3,bz],[x,6.4,bz],.06,.06,4),[150,150,146]]); const T=TRX[k<2?0:1]+.7,Tz=TRZ+(k-1)*1.05; P.push([bg([x,6.4,bz],[T,7.8,Tz],.06,.06,4),[60,60,58]]); if(k===1) P.push([bg([x,6.4,bz],[TRX[1]+.7,7.8,TRZ],.06,.06,4),[60,60,58]]); }); ph.forEach(x=>P.push([bg([x,hG,z-.4],[x,hG+.9,z-.4],.08,.08,4),[200,200,194]])); mesh(P); }
    { const F=[],a=[YX1,YZ0],b=[YX1,YZ1-1],n=8; for(let i=0;i<=n;i++){ const z=a[1]+(b[1]-a[1])*i/n; F.push([bg([YX1,0,z],[YX1,2.3,z],.06,.06,4),[170,176,178]]); } [.1,1.2,2.25].forEach(h=>F.push([bg([a[0],h,a[1]],[b[0],h,b[1]],.04,.04,4),[170,176,178]])); mesh(F); K.yardwall(); } }
  mesh(L); mesh(Q,m.sign); tufts([[-22,19.2],[21.4,20.2],[3.2,-3.6],[-.4,16.4]]);
},

// 1: tower basins and leg rings poured, slabs with the first concrete columns and brick courses, chimney base, transformer pads, bars, bricks and tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,shade,pick,block}=H, L=[], raw=(F,a,b,h)=>{ C.wall(F,a,b,.02,Math.min(h,.9),'base'); if(h>.9) C.wall(F,a,b,.9,h,'buff',{cols:C.RAW}); };
  [TA,TB].forEach(([cx,cz],k)=>tower(H,C,cx,cz,{rows:0,legs:k===0,band:0,rim:0,core:0,water:0})); K.slabs(); K.pads(); C.cframe(K.inn(hall),[HE],{y0:.5,nx:4,nz:2,upto:.2,w:.7,slabs:0,props:0}); C.cframe(K.inn(boil),[BT],{y0:.5,nx:2,nz:4,upto:.13,w:.8,slabs:0,props:0});
  C.box(stair,.02,3.4,'buff',{cols:C.RAW,core:m.slab,hZ:0,k:1.2}); K.chimney(4,{done:0}); raw(K.FZ,HX0,HX1,2.2); block(HX0,HX1,HZ1-.5,HZ1-.02,.3,2.1,m.slab); raw(K.FX,HZ0,HZ1,1.6); block(HX1-.5,HX1-.02,HZ0,HZ1,.3,1.5,m.slab);
  for(let k=0;k<4;k++) for(let i=0;i<8;i++) bb(L,14+i*.26,14.1+i*.26,.3+k*.2,.42+k*.2,1,7.4,shade(C.REBAR,.3)); [2.4,6].forEach(z=>bb(L,13.8,16.2,0,.3,z-.15,z+.15,[150,116,74])); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-6+i*1.5,-4.6+i*1.5,.5+k*.6,1.06+k*.6,6+j*1.3,7.2+j*1.3,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,2+i*.9,2.8+i*.9,.5+k*.4,.86+k*.4,6,8,shade(pick(i%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(10.4,17.6,0);
},

// 2: first tower climbing with its formwork ring and the lowest ring of tile, second on its legs; skeletons of hall and boiler house, brick arches going up; chimney rising; crane between
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,lattice,mesh,bb,bg,shade,pick,YEL,block}=H, L=[];
  tower(H,C,...TA,{rows:8,band:0,rim:0,form:1,water:0}); tower(H,C,...TB,{rows:3,band:0,rim:0,form:1,water:0}); K.slabs(); K.pads();
  C.cframe(K.inn(hall),[HE-.3],{y0:.5,nx:4,nz:2,w:.75,slabs:0,props:0}); C.roofframe({...RF.hall,part:.25}); { const P=BAYS.map(s=>[s,GY[0]]); C.archwins(K.FZ,P.slice(0,2),BW,GY[1]-GY[0],{glass:0,tile:0,cols:C.RAW,ring:C.RAW}); C.wall(K.FZ,HX0,-1.4,.02,HE-.8,'buff',{cols:C.RAW,holes:C.archholes(P.slice(0,2),BW,GY[1]-GY[0])}); C.wall(K.FZ,-1.4,HX1,.02,2.4,'buff',{cols:C.RAW}); block(HX0+.1,-1.5,HZ1-.5,HZ1-.02,.3,HE-1,m.black); block(-1.5,HX1,HZ1-.5,HZ1-.02,.3,2.3,m.slab); C.wall(K.FX,HZ0,HZ1,.02,3.2,'buff',{cols:C.RAW,holes:[[...DZ,0,4]]}); block(HX1-.5,HX1-.02,HZ0,DZ[0],.3,3.1,m.slab); block(HX1-.5,HX1-.02,DZ[1],HZ1,.3,3.1,m.slab); } scaffold(K.FZ,-1,HX1-.4,HE-2);
  C.cframe(K.inn(boil),[8,16,BH],{y0:.5,nx:2,nz:4,w:.8,slabs:1}); C.cframe(K.inn(boil),[BT-.4],{y0:BH,nx:2,nz:4,w:.8,slabs:0,props:0}); C.roofframe({...RF.boil,part:0,prop:3}); C.box(stair,.02,19,'buff',{cols:C.RAW,core:m.black,hZ:0,k:1.2,hz:C.archholes([[K.SM,8],[K.SM,13.4]],1.3,3)});
  K.chimney(24,{done:0}); bb(L,CX-2.6,CX+2.6,23.4,23.7,CZ-2.6,CZ+2.6,[196,150,92]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([CX+a*2.4,23.7,CZ+b*2.4],[CX+a*2.4,25.3,CZ+b*2.4],.08,.08,4),YEL]));
  { const X=4.6,Z=-.6,h=40; lattice(L,[X,0,Z],[X,h,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(L,[X-6,h+1,Z],[X+12,h+1,Z],[0,1,0],[0,0,1],.7,[222,160,38],.11); bb(L,X-7,X-5,h-.6,h+1.6,Z-.9,Z+.9,[170,168,162]); bb(L,X-1.5,X+1.5,0,.6,Z-1.5,Z+1.5,[150,148,142]); L.push([bg([X+10,h+.4,Z],[X+10,26,Z],.05,.05,4),[40,40,40]]); bb(L,X+8.6,X+11.4,24.6,25.4,Z-1.2,Z+1.2,C.TURQ[0]); bb(L,X+9.5,X+10.5,25.4,26.2,Z-.5,Z+.5,YEL); }
  mesh(L); siteboard(10.4,17.6,0);
},

// 3: first tower nearly topped out with its tile, second half way; hall faced but for one bay, half of its vault turned; boiler house closed, loggia bare; transformers in, no gantry
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,block}=H;
  tower(H,C,...TA,{rows:TROWS-2,band:0,rim:0,form:1}); tower(H,C,...TB,{rows:10,band:0,rim:0,form:1}); K.slabs();
  block(HX0+.3,HX1-.02,HZ0,HZ1-.05,0,HE-.1,m.black); K.hallwall(-6.8,{glass:0}); { const P=[[BAYS[0],GY[0]]]; C.archwins(K.FZ,P,BW,GY[1]-GY[0],{glass:0,tile:0,cols:C.RAW,ring:C.RAW}); C.wall(K.FZ,HX0,-6.8,.02,HE,'buff',{cols:C.RAW,holes:C.archholes(P,BW,GY[1]-GY[0])}); } K.hallfront(); K.doorframe(1); C.roofframe({...RF.hall,part:.55}); scaffold(K.FZ,HX0+.4,-6.6,HE-2);
  block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); K.boiler(BH,{win:0}); H.bx(BX0,BX1,BH-.1,BH+.15,BZ0,BZ1,m.deck); C.cframe(K.inn(boil,.9),[BT-.4],{y0:BH,nx:2,nz:4,w:.75,slabs:0,props:0}); C.eggcrate(H.face('z',BZ1-.75),BX0+.05,BX1-.05,BH+.1,BT,{nx:3,ny:1,d:.75,t:.7,glass:0,sill:0,cols:C.RAW,ring:C.RAW,tile:0}); C.roofframe({...RF.boil,part:.4,prop:2.4}); K.stairs('frame'); K.chimney(CH-8,{done:0}); K.pads(); TRX.forEach(x=>K.xfm(x,0)); siteboard(10.4,17.6,0);
},

// hit hard: one tower torn open down one side, the other broken low, tile still on both; the vault broken; chimney snapped across the yard; wind tower split; gantry down
destroyed1(H){
  const K=kit(H), {C,flip,FX,FZ,GX,GZ}=K, {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,lattice,shade,pick}=H, L=[], HP={cols:C.HEAP};
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1);
  tower(H,C,...TA,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-6),TN-Math.abs(i-6)); return d<4?3+d*1.5:TROWS-(i%3)-(d<7?3:0); }}); tower(H,C,...TB,{burnt:1,band:0,rim:0,core:0,hf:i=>{ const d=Math.min(Math.abs(i-26),TN-Math.abs(i-26)); return 4+Math.round(d*.45)+(i%3); }});
  rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,3,120,{ember:.06,...HP}); rubble(TA[0]-2,TA[0]+9,TA[1]-1,TA[1]+9,2.6,80,{ember:.05,...HP}); C.sherds(TB[0]-8,TB[0]+9,TB[1]+2,TB[1]+12,46,{h:1.6,k:1.7}); K.slabs(m.deck);
  // hall: the arches still stand at both ends, the vault has fallen in
  { const hf=s=>s<-7?13.8:s<-1.6?11:s<4?6.4:13, h=GY[1]-GY[0], P=BAYS.filter(s=>hf(s)>7).map(s=>[s,GY[0]]); C.archwins(FZ,P.filter(([s])=>hf(s)>12.4),BW,h,{glass:0,burnt:1}); C.brokenwall(FZ,HX0,HX1,hf,{t:.6,holes:[...C.archholes(P,BW,h),[BAYS[2]-BW/2,BAYS[2]+BW/2,GY[0],14]]});
    C.archwins(FX,[[K.DM,.02]],DZ[1]-DZ[0],DH+.8,{glass:0,burnt:1,sill:0}); C.brokenwall(FX,HZ0,HZ1,s=>12.8-Math.abs(s-7)*.5,{t:.6,holes:C.archholes([[K.DM,.02]],DZ[1]-DZ[0],DH+.8)}); C.brokenwall(face('x',HX0+.5),HZ0,HZ1,s=>13); C.brokenwall(face('z',HZ0+.5),HX0,HX1,s=>14.6-Math.max(0,s)*.5); C.cframe({x0:HX0+.8,x1:HX1-.8,z0:HZ0+.8,z1:HZ1-.8},[13.4],{y0:.4,nx:4,nz:2,w:.7,slabs:0,props:0}); C.brokenroof({...RF.hall,y:HE-1.2,kind:'vault'}); C.teamline(FZ,HX0+.4,HX0+3.4,1.9,{d:.5}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4,150,{ember:.1,...HP}); }
  // boiler house: concrete torn, two bays of the loggia left; wind tower split
  { const h=[[-14.8,3.6]]; C.archwins(GZ,h,3.6,13,{glass:0,burnt:1}); C.brokenwall(GZ,BX0,BX1,s=>19.5-Math.abs(s+14)*.7,{kind:'conc',t:.6,holes:C.archholes(h,3.6,13)}); C.brokenwall(GX,BZ0,BZ1,s=>21-Math.abs(s-3)*.35,{kind:'conc',t:.6}); C.brokenwall(face('x',BX0+.5),BZ0,BZ1,s=>22,{kind:'conc'}); C.brokenwall(face('z',BZ0+.5),BX0,BX1,s=>22,{kind:'conc'}); C.cframe({x0:BX0+.8,x1:BX1-.8,z0:BZ0+.8,z1:BZ1-.8},[12,BH],{y0:.4,nx:2,nz:4,w:.75,slabs:0,props:0}); C.eggcrate(face('x',BX1-.75),BZ0,7,BH-1.4,BT-2,{nx:3,ny:1,d:.75,t:.7,glass:0,sill:0,cols:C.soot(C.TRAV),gone:.3}); C.brokenroof({...RF.boil,y:BH+.6,keep:.36,drop:9}); L.push([at(cy(1.35,1.35,9,16),-15.6,BH-1.6,8,PI/2+.3,0,.1),[108,104,96]]); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,4.5,110,{ember:.1,...HP}); K.stairs('broken'); }
  // chimney snapped, top lying across the yard with its tile rings
  C.shell(C.conemap(CX,CZ,CR,CR*.86,0,CH),0,2*PI*CR,.1,27,{closed:1,len:1.1,h:.62,cols:C.soot(C.BUFF),back:0,k0:-.3,on:(u,v)=>v<24.6+1.6*Math.sin(u)}); H.add(cy(CR-.4,CR-.25,23,14),m.dark,CX,11.5,CZ);
  C.lay(()=>{ C.shell(C.conemap(0,0,CR*.93,CR*.86,0,18),0,2*PI*CR*.93,0,18,{closed:1,len:1.1,h:.62,cols:C.soot(C.BUFF)}); [4,12].forEach(y=>C.tiles(C.cylmap(0,0,CR+.05),[0,2*PI*(CR+.05),y,y+1.3],{pat:'lattice',size:1.3,ny:1,dim:.7})); H.add(cy(CR*.84,CR*.9,17.8,14),m.dark,0,9,0); },[CX+3.4,1.9,CZ+3.4],[PI/2,.77,0]);
  K.pads(); TRX.forEach(x=>{ bb(L,x-1.5,x+1.5,.6,3.4,TRZ-1.8,TRZ+1.8,[62,62,60]); bb(L,x-1.5,x+1.2,3.4,3.8,TRZ-1.5,TRZ+1.2,[44,42,40]); [-1,1].forEach(s=>{ for(let k=0;k<7;k++) bb(L,x-1.35+k*.38,x-1.27+k*.38,.9,2.6+(k%3)*.4,TRZ+s*1.8,TRZ+s*2.5,[80,80,76]); }); });
  lattice(L,[YX0+1.4,0,1.2],[YX0+1.4,11,1.2],[1,0,0],[0,0,1],.55,[130,130,124],.11); lattice(L,[YX1-.6,.3,1.2],[YX1-3,1.6,12],[1,0,0],[0,0,1],.55,[130,130,124],.11); K.yardwall(1); mesh(L);
},

// low heap; two tiled ring stubs of the towers and the chimney base are what is left
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,rubble,scorch,mesh,bb,shade,pick,cy}=H, L=[], HP={cols:C.HEAP};
  scorch(-22,22,-21,19); scorch(HX0,HX1,HZ0,HZ1); tower(H,C,...TA,{burnt:1,band:0,rim:0,core:0,hf:i=>i>3&&i<20?1+(i%3===0?1:0):3+(i%3)}); tower(H,C,...TB,{burnt:1,band:0,rim:0,core:0,hf:i=>i>16||i<3?3+(i%4===0?1:0):(i%2)}); rubble(TA[0]-8,TA[0]+8,TA[1]-8,TA[1]+8,4.2,170,HP); rubble(TB[0]-8,TB[0]+8,TB[1]-8,TB[1]+8,4.2,170,HP);
  K.slabs(m.deck); C.brokenwall(face('z',HZ0+.5),HX0,HX1,s=>2.2+1.4*Math.sin(s*.5),{t:.6}); C.brokenwall(face('x',BX0+.6),BZ0,BZ1,s=>3+1.4*Math.sin(s*.6),{kind:'conc',t:.6}); C.brokenwall(face('z',HZ1),HX0,-3,s=>2.2+1.2*Math.sin(s),{t:.6}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.6+1.2*Math.sin(s),{kind:'conc',t:.6});
  rubble(BX0+.3,HX1-.3,BZ0+.3,HZ1-.3,3.6,340,HP); C.sherds(-20,20,-20,-3,110,{h:2.4,k:1.7}); C.sherds(-10,8,4,15,40,{h:2.4,k:1.6});
  C.shell(C.conemap(CX,CZ,CR,CR*.86,0,CH),0,2*PI*CR,.1,8,{closed:1,len:1.1,h:.62,cols:C.soot(C.BUFF),back:0,k0:-.3,on:(u,v)=>v<6.4+1.4*Math.sin(u)}); H.add(cy(CR-.3,CR-.25,5,14),m.dark,CX,2.6,CZ); K.pads(); TRX.forEach(x=>bb(L,x-1.4,x+1.3,.6,2.2,TRZ-1.6,TRZ+1.5,[52,50,48])); mesh(L);
}});
}
