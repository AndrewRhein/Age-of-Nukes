// Iranian refinery (ir-refinery), 4 × 4 tiles: the same plan as `refinery`. Kept: the tall distillation columns with ring platforms, three white gas
// spheres on legs, the long pipe rack with turning fan coolers, the fired heater with two stacks, the lattice flare with its flame, the control house.
// Iranian: rings of star tile round the pale columns, a turquoise crown and a star belt on every sphere, a heater of red earth with giant pointed furnace
// bays under the board پالایشگاه (refinery), round brick stacks with rings of tile, a big gas flame, a brick control house with an open
// pointed arcade under a turquoise dome.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const COLS=[[12.4,-9.6,2.5,36],[17.2,-3.4,1.7,31],[7.2,-14.6,1.6,28],[16.8,-15.4,1.25,23]];   // columns: x, z, radius, height
const SPH=[[-5.8,13.4,4.2],[4.4,13.4,4.2],[14.6,13.4,4.2]], SL=3.6;                         // spheres: x, z, radius; leg height to the bottom
const RZ0=-1.2, RZ1=3.2, RX0=-19, RX1=19.2, TIERS=[5,7.6], RTOP=10.2;                        // pipe rack: depth, length, tiers
const FX0=-15.4, FX1=-4.6, FZ0=-17.6, FZ1=-7.2, FH=12, CVX=[-13.8,-6.0], CVZ=[-17.3,-7.5], CVH=18.4, STK=[[-12.2,-14.6],[-8.2,-14.6]], STH=33;   // heater
const FL=[-16.8,-5], FLH=42;                                                               // flare stack
const KX0=-19.4, KX1=-11, KZ0=8, KZ1=18.4, KH=7.2;                                            // control house

const WHT=[[238,228,204],[229,217,192],[245,236,214],[233,222,198]], ALU=[234,222,196], GRT=[150,126,92], FOOT=[204,184,144], SANDP=[222,170,92], GRNP=[40,166,152], TERR=[196,96,52];
const ST=[[138,104,64],[124,92,56],[152,116,74]];                                         // bronze brown steel
const RG={0:[[31.2,34.6,'star'],[16.6,20.2,'star'],[6.2,8,'diamond']],1:[[27,29.8,'star'],[16.8,19.6,'diamond']],2:[[24.4,26.8,'star'],[10.4,13,'diamond']],3:[[19.4,21.6,'star'],[10.4,12.6,'diamond']]};   // rings of tile on each column: from, to, pattern

// a distillation column: lapped insulation rings, skirt, ring platforms with rails, caged ladder, dome top
function column(H,[x,z,r,h],{upto=1,plats=1,burnt=0,top=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,YEL,BURNT}=H, hh=h*upto, L=[], q=burnt?[96,92,88]:ALU;
  L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),FOOT],[at(cy(r+.08,r+.25,3,16),x,1.8,z),burnt?[70,66,62]:H.C.TURQ[1]]);
  const C=H.C, k=COLS.findIndex(c=>c[0]===x), n=Math.round((hh-3.3)/1.5), e=(hh-3.3)/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,16),x,3.3+(j+.5)*e,z),shade(burnt?pick(BURNT):q,.16)]);
  add(cy(r-.08,r-.08,hh-3.3,14),m.black,x,3.3+(hh-3.3)/2,z);
  if(upto>=1&&top){ const g=new THREE.SphereGeometry(r,16,6,0,2*PI,0,PI/2); g.scale(1,.55,1); L.push([at(g,x,h,z),burnt?shade(q,.1):C.TURQ[1]]); L.push([bg([x,h+r*.5,z],[x,h+r*.5+1.4,z],.18,.18,6),[150,154,156]],[bg([x,h+r*.5+1.4,z],[x+1.4,h+r*.5+1.4,z],.1,.1,4),[150,154,156]]); }
  (RG[k]||[]).forEach(([a,b,pat])=>{ if(b>hh-.2) return; const R2=r+.12, U=2*PI*R2, E=[]; C.tiles(C.cylmap(x,z,R2),[0,U,a,b],{pat,nx:Math.max(3,Math.round(U/(b-a))),ny:1,dim:burnt?.6:1,on:burnt?(u,v)=>Math.sin(u*1.3+x)+Math.sin(v*1.9+z)>-.7:null}); [a-.12,b+.12].forEach(y=>E.push([at(cy(R2+.14,R2+.14,.3,22),x,y,z),burnt?[120,108,86]:C.CREAM[0]])); mesh(E); });
  // ring platforms facing the sun and the front, with rails
  if(plats){ const P=[]; for(let y=9;y<hh-2;y+=6.5){ const a0=-.3,a1=PI*1.15, k=10; for(let i=0;i<k;i++){ const t=a0+(a1-a0)*(i+.5)/k, w=(a1-a0)/k*(r+.9); P.push([at(GEO(w+.05,.16,1.5),x+Math.sin(t+PI/2)*(r+.75),y,z+Math.cos(t+PI/2)*(r+.75),0,t+PI/2,0),shade(GRT,.15)]);
      const u=t-(a1-a0)/k/2, v=t+(a1-a0)/k/2, R2=r+1.45, p=k2=>[x+Math.sin(k2+PI/2)*R2,0,z+Math.cos(k2+PI/2)*R2]; [.6,1.1].forEach(dy=>{ const A=p(u),B=p(v); A[1]=B[1]=y+dy; P.push([bg(A,B,.05,.05,4),burnt?[90,80,60]:YEL]); }); const A=p(u); P.push([bg([A[0],y,A[2]],[A[0],y+1.1,A[2]],.05,.05,4),burnt?[90,80,60]:YEL]); }
      P.push([bg([x+Math.sin(PI/2-.3)*(r+.4),y-.1,z+Math.cos(PI/2-.3)*(r+.4)],[x+Math.sin(PI/2-.3)*(r+.4),y-1.4,z+Math.cos(PI/2-.3)*(r+.4)],.08,.08,4),[84,90,94]]); }
    // caged ladder on the sun side
    const lx=x+r+.35; for(let y=3.6;y<hh-1;y+=.5) P.push([at(GEO(.12,.07,.8),lx,y,z),[52,60,66]]); [-.4,.4].forEach(o=>P.push([bg([lx,3.4,z+o],[lx,hh-1,z+o],.05,.05,4),[52,60,66]])); for(let y=6;y<hh-1;y+=1.4) P.push([at(GEO(.08,.08,1.3),lx+.7,y,z),[52,60,66]]); mesh(P); }
  mesh(L);
}
// sphere plates: rows j0..j1 counted from the top (9 rows pole to pole), tight joints, little shade change
function plates(H,x,c,z,r,j0,j1,burnt,skip){
  const {THREE,m,PI,mesh,shade,pick,at,add,BURNT}=H, D=[], n=18;
  for(let j=j0;j<j1;j++) for(let i=0;i<n;i++){ if(skip&&skip(i,j)) continue; const o=(j%2)*.5; D.push([at(new THREE.SphereGeometry(r,3,2,(i+o)/n*2*PI,2*PI/n*.975,j/9*PI+.008,PI/9*.97),x,c,z),shade(burnt?pick(BURNT):j<2?H.C.TURQ[(i+j)%4]:pick(WHT),burnt?.3:.1)]); }
  if(D.length){ mesh(D); add(new THREE.SphereGeometry(r*.985,24,12,0,2*PI,j0/9*PI,(j1-j0)/9*PI),m.black,x,c,z); }
}
// a spherical tank of lapped white plates on eight legs, with a team band at the equator, a meridian stair and a top platform
function sphere(H,[x,z,r],{burnt=0,band=1,upto=1,legs=1,stair=1}={}){
  const {THREE,m,PI,GEO,mesh,bg,bb,shade,pick,add,cy,at,dome,YEL,merge,BURNT}=H, c=SL+r, L=[];
  if(upto>0) plates(H,x,c,z,r,0,Math.round(9*upto),burnt);
  if(legs){ for(let i=0;i<8;i++){ const t=i/8*2*PI+PI/8, lx=x+Math.sin(t)*r*.97, lz=z+Math.cos(t)*r*.97; L.push([at(cy(.3,.3,c,8),lx,c/2,lz),burnt?[70,66,62]:shade(SANDP,.08)],[at(GEO(1,.5,1),lx,.25,lz),FOOT]);
      const u=(i+1)/8*2*PI+PI/8, mx=x+Math.sin(u)*r*.97, mz=z+Math.cos(u)*r*.97; L.push([bg([lx,.6,lz],[mx,c-r*.55,mz],.07,.07,4),[150,154,156]],[bg([mx,.6,mz],[lx,c-r*.55,lz],.07,.07,4),[150,154,156]]); } }
  if(band&&!burnt&&upto>=1){ const T=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI; T.push(at(GEO(2*(r+.08)*Math.tan(PI/24)-.1,.45,.14),x+Math.sin(t)*(r+.06),c,z+Math.cos(t)*(r+.06),0,t,0)); } add(merge(T),m.team); }
  if(stair&&upto>=1){ // stair up a meridian on the sun side, landing and rails on top
    const ph=PI/2-.15; for(let k=0;k<22;k++){ const a=(k/22)*1.32+.12, sx=x+Math.sin(a)*(r+.35)*Math.cos(.35), sz=z+Math.sin(a)*(r+.35)*Math.sin(.35)*-1, sy=c+Math.cos(a)*(r+.35); L.push([at(GEO(.9,.08,.6),sx,sy,sz,0,-.35,0),[110,118,122]]); }
    const S=[]; for(let k=0;k<=12;k++){ const a=(k/12)*1.38+.1; S.push([x+Math.sin(a)*(r+1),c+Math.cos(a)*(r+1)+.9,z-Math.sin(a)*(r+1)*.34]); } for(let k=0;k<12;k++) L.push([bg(S[k],S[k+1],.05,.05,4),burnt?[90,80,60]:YEL]);
    L.push([at(cy(1.4,1.4,.16,10),x,c+r+.1,z),shade(GRT,.1)]); for(let i=0;i<10;i++){ const t=i/10*2*PI,u=(i+1)/10*2*PI; L.push([bg([x+Math.sin(t)*1.4,c+r+1.1,z+Math.cos(t)*1.4],[x+Math.sin(u)*1.4,c+r+1.1,z+Math.cos(u)*1.4],.05,.05,4),burnt?[90,80,60]:YEL],[bg([x+Math.sin(t)*1.4,c+r+.1,z+Math.cos(t)*1.4],[x+Math.sin(t)*1.4,c+r+1.1,z+Math.cos(t)*1.4],.05,.05,4),burnt?[90,80,60]:YEL]); }
    L.push([at(GEO(.5,.6,.5),x,c+r+.5,z),[160,164,166]]); }
  if(!burnt&&upto>=1){ const C=H.C, M=(u,v,k)=>{ const a=u/r,p=v/r,q=r+k; return [x+Math.cos(a)*Math.cos(p)*q,c+Math.sin(p)*q,z+Math.sin(a)*Math.cos(p)*q]; }; C.tiles(M,[0,2*PI*r,r*.2,r*.78],{pat:'star',nx:10,ny:1,k:.1}); const E=[]; [.2,.78,-.13].forEach(p=>E.push([at(cy(Math.cos(p)*r+.17,Math.cos(p)*r+.17,.24,28),x,c+Math.sin(p)*r,z),C.CREAM[0]])); mesh(E); }
  if(L.length) mesh(L);
}
// the pipe rack: steel bents, tiers of pipes, cable tray; pipes:0 leaves it bare
function rack(H,{pipes=2,upto=1,cool=1,burnt=0,sag=null}={}){
  const {mesh,bb,bg,shade,pick,STEEL,unit,GEO,at,cy,THREE,m}=H, L=[], P=[], C=burnt?[[84,70,62],[70,60,54]]:ST, top=RTOP*upto;
  for(let x=RX0;x<=RX1+.01;x+=(RX1-RX0)/7){ const s=sag?sag(x):1; if(s<=0) continue; [RZ0,RZ1].forEach(z=>bb(L,x-.22,x+.22,0,top*s,z-.22,z+.22,shade(pick(C),.2))); [RZ0,RZ1].forEach(z=>bb(L,x-.5,x+.5,0,.35,z-.5,z+.5,FOOT)); TIERS.concat([RTOP]).forEach(y=>{ if(y<=top*s) bb(L,x-.2,x+.2,y-.35,y,RZ0-.3,RZ1+.3,shade(pick(C),.2)); }); if(top*s>TIERS[0]) L.push([bg([x,.4,RZ0],[x,TIERS[0]-.4,RZ1],.08,.08,4),C[0]]); }
  if(upto>=1) TIERS.forEach(y=>[RZ0,RZ1].forEach(z=>{ const n=7; for(let i=0;i<n;i++){ const a=RX0+(RX1-RX0)*i/n, b=a+(RX1-RX0)/n; const s=sag?Math.min(sag(a),sag(b)):1; if(s<1) continue; bb(L,a,b,y-.32,y-.04,z-.15,z+.15,shade(pick(C),.15)); } }));
  if(pipes){ const PIPE=[[GRNP,.42],[ALU,.3],[SANDP,.24],[TERR,.3],[GRNP,.55],[ALU,.22],[SANDP,.36],[ALU,.26]];
    TIERS.slice(0,pipes).forEach((y,k)=>{ let z=RZ0+.4; PIPE.forEach(([q,r],i)=>{ if(z+r>RZ1-.2) return; const segs=7; for(let s=0;s<segs;s++){ const a=RX0-.4+(RX1-RX0+.8)*s/segs, b=a+(RX1-RX0+.8)/segs; const sg=sag?Math.min(sag(a+.1),sag(b-.1)):1; if(sg<1) continue; P.push([bg([a,y+r,z+r],[b-.05,y+r,z+r],r,r,10),shade(burnt?[70,66,62]:q,.06)]); } z+=2*r+.14; }); });
    if(pipes>1&&!burnt){ bb(P,RX0,RX1,RTOP+.05,RTOP+.25,RZ0+.2,RZ0+1.2,[140,146,150]); for(let x=RX0;x<RX1;x+=.8) bb(P,x,x+.1,RTOP+.25,RTOP+.4,RZ0+.2,RZ0+1.2,[110,116,120]); } }
  if(L.length) mesh(L); if(P.length) mesh(P);
  // fin-fan air coolers riding on top of the rack
  if(cool&&upto>=1&&!burnt){ for(let x=-2.2;x<12;x+=4.6){ const B=[]; bb(B,x-2.1,x+2.1,RTOP,RTOP+1.2,RZ0-.4,RZ1+.4,[222,206,170]); for(let k=0;k<9;k++) bb(B,x-2,x+2,RTOP+.15+k*.12,RTOP+.2+k*.12,RZ0-.3,RZ1+.3,[178,158,118]); bb(B,x-2.2,x+2.2,RTOP+1.2,RTOP+1.4,RZ0-.5,RZ1+.5,WHT[0]); [RZ0+1,RZ1-1].forEach(z=>{ B.push([at(cy(.95,.95,.3,16),x,RTOP+1.55,z),[60,64,66]]); const Fn=[]; for(let k=0;k<4;k++) Fn.push([at(GEO(1.7,.08,.22),0,.2,0,0,k*Math.PI/4,0),[170,172,170]]); Fn.push([at(cy(.2,.2,.3,8),0,.25,0),[224,170,40]]); const g=H.group(x,RTOP+1.55,z); g.name='fan'; H.add(H.merge(Fn),m.any,0,0,0,g); }); mesh(B); } }
}
// lattice flare derrick with the riser inside, knock-out drum, burning tip
function flare(H,{upto=1,lit=1,burnt=0,bend=0}={}){
  const {THREE,m,PI,mesh,bg,bb,shade,add,cy,at,lattice,YEL}=H, [x,z]=FL, L=[], h=FLH*upto, q=burnt?[96,92,88]:[238,228,204], w0=2.2, w1=.9;
  const lg=[[1,1],[1,-1],[-1,-1],[-1,1]], lvl=Math.round(h/4); lg.forEach(([a,b],k)=>{ for(let i=0;i<lvl;i++){ const qq=burnt?q:i%3===1?GRNP:q, y0=i*h/lvl, y1=(i+1)*h/lvl, wA=w0+(w1-w0)*y0/FLH, wB=w0+(w1-w0)*y1/FLH, [c,d]=lg[(k+1)%4], bn=y=>bend&&y>bend?(y-bend)*.35:0; L.push([bg([x+a*wA+bn(y0),y0,z+b*wA],[x+a*wB+bn(y1),y1,z+b*wB],.18,.18,4),shade(qq,.1)],[bg([x+a*wA+bn(y0),y0,z+b*wA],[x+c*wB+bn(y1),y1,z+d*wB],.1,.1,4),shade(qq,.15)]); } });
  L.push([bg([x,0,z],[x+(bend&&h>bend?(h-bend)*.35:0),h,z],.45,.45,10),burnt?[70,66,62]:SANDP]);
  for(let y=10;y<h-2;y+=10){ const w=w0+(w1-w0)*y/FLH+.9; bb(L,x-w,x+w,y-.15,y,z-w,z+w,shade(GRT,.1)); [.6,1.1].forEach(dy=>[[1,1,1,-1],[1,-1,-1,-1],[-1,-1,-1,1],[-1,1,1,1]].forEach(([a,b,c,d])=>L.push([bg([x+a*w,y+dy,z+b*w],[x+c*w,y+dy,z+d*w],.05,.05,4),burnt?[90,80,60]:YEL]))); }
  for(let y=.6;y<h-1;y+=.5) bb(L,x+w0*.9-.4,x+w0*.9+.4,y,y+.07,z+.05,z+.15,[52,60,66]);
  if(upto>=1){ bb(L,x-1.3,x+1.3,h,h+.6,z-1.3,z+1.3,ST[1]); L.push([at(cy(.55,.7,2.4,12),x,h+1.8,z),burnt?[60,56,52]:[206,204,194]]); [0,PI/2,PI,1.5*PI].forEach(t=>L.push([bg([x+Math.sin(t)*.7,h+3,z+Math.cos(t)*.7],[x+Math.sin(t)*1.4,h+3.6,z+Math.cos(t)*1.4],.08,.08,4),[110,114,116]]));
    if(!burnt){ add(cy(w1+.45,w1+.45,1.3,12),m.team,x,h-3.4,z); add(cy(w1+.46,w1+.46,.6,12),m.signW,x,h-5,z); } }
  mesh(L);
  if(lit&&upto>=1&&!burnt){ const F=[]; [[0,2.0,5.4,0],[.8,1.3,3.8,.5],[-.7,1.1,3.2,-.4]].forEach(([o,r,hh,t])=>{ const g=new THREE.ConeGeometry(r,hh,7); g.rotateZ(t*.3-.25); g.translate(x+o-.4,h+3+hh/2,z+o*.3); F.push(g); }); const fg=H.group(x-.4,h+3,z); fg.name='flame'; add(H.merge(F),m.flame,-(x-.4),-(h+3),-z,fg); const G=new THREE.ConeGeometry(1.0,2.6,7); G.translate(x-.2,h+4.2,z); add(G,m.lamp,-(x-.4),-(h+3),-z,fg); }
  // knock-out drum at the base, on saddles
  const D=[]; D.push([at(cy(1.3,1.3,5.6,16),x+3.6,1.9,z+.8,PI/2),burnt?[80,76,72]:WHT[0]]); [-1.6,1.6].forEach(o=>bb(D,x+2.8,x+4.4,0,1,z+.8+o-.3,z+.8+o+.3,FOOT)); D.push([bg([x+3.6,3.2,z+.8],[x+3.6,4.6,z+.8],.35,.35,8),SANDP],[bg([x+3.6,4.6,z+.8],[x+.4,4.6,z+.8],.35,.35,8),SANDP]); mesh(D);
}


const heat={x0:FX0,x1:FX1,z0:FZ0,z1:FZ1}, conv={x0:CVX[0],x1:CVX[1],z0:CVZ[0],z1:CVZ[1]}, ctl={x0:KX0,x1:KX1,z0:KZ0,z1:KZ1}, inn={x0:KX0,x1:KX1-1.1,z0:KZ0,z1:KZ1-1.1}, DOME=[-15.4,13.4,3.6];     // control house, its core behind the arcade, its dome
const RF={ heat:{kind:'flat',...heat,y:FH,over:.35,p:.6,bh:.3,t:1.8}, conv:{kind:'flat',...conv,y:CVH,over:.3,p:.6,band:0,t:1.6}, ctl:{kind:'flat',...ctl,y:KH,over:.4,p:.8,bh:.36,t:1.9} };
const kit=H0=>{ const P=ST, H={...H0,PRIMER:P}, C=IR(H), {flip}=C, {face,m,mesh,bb,block,shade,pick}=H, HB={...H0,C,BURNT:[...C.soot(C.TRAV),[96,86,74],[74,68,60]]}; H0.C=C; RF.conv.cols=C.TRAV; RF.heat.cols=C.REDMUD;
  const X=face('x',FX1), Z=face('z',FZ1), AW=[2.35,7.6,1.7], PX=C.spread(FZ0+.3,FZ1-.3,3).map(s=>[s,AW[2]]), PZ=C.spread(FX0+.3,FX1-.3,3).map(s=>[s,AW[2]]);
  // fired heater: red earth on big blocks, three giant pointed furnace bays on each side, glowing behind the grid. h = wall height so far
  const heater=(h=FH,{lou=1,back=1,raw=0}={})=>{ const full=h>AW[1]+AW[2]; [[X,FZ0,FZ1,PX],[Z,FX0,FX1,PZ]].forEach(([F,a,b,p])=>{ const hs=full?C.archholes(p,AW[0],AW[1]):p.map(([s,y])=>[s-AW[0]/2,s+AW[0]/2,y,40]); if(full) C.archwins(F,p,AW[0],AW[1],raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass:lou,warm:.62,nx:2,ny:6}); C.wall(F,a,b,.02,1.6,'base',{}); C.wall(F,a,b,1.6,h,raw?'buff':'redmud',{holes:hs,...(raw?{cols:C.RAW}:{})}); if(h===FH&&!raw) C.frieze(F,a,b,FH-1.05,{h:1.1,d:.25,size:1.1}); }); if(back){ C.wall(flip(face('x',FX0)),FZ0,FZ1,.02,h,'redmud',{}); C.wall(flip(face('z',FZ0)),FX0,FX1,.02,h,'redmud',{}); } };
  // brick control house: a core behind an open pointed arcade, tile frieze, the dome on its drum
  const D=[-19,-17.4,0,2.8], control=(h=KH,{glass=1,raw=0}={})=>{ const o=raw?{cols:C.RAW}:{}; C.solid(h<KH?inn:ctl,0,h<KH?h:.05,m.black,-.05); if(h<KH){ C.box(inn,.02,h,'buff',{core:0,...o}); return; } C.solid(inn,0,h,m.black,-.05); C.box({...ctl,x1:KX1-1.1,z1:KZ1-1.1},.02,h,'buff',{core:0,k:1,glaze:raw?0:4,...o}); block(KX1-1.2,KX1-.02,KZ0+.02,KZ1-.02,5.6,h,m.black); block(KX0+.02,KX1-.02,KZ1-1.2,KZ1-.02,5.6,h,m.black); [[face('x',KX1-1.1),KZ0,KZ1,4],[face('z',KZ1-1.1),KX0,KX1,3]].forEach(([F,a,b,n])=>C.arcade(F,a,b,n,.02,h-.04,{d:1.1,pier:.62,ah:5.1,cols:raw?C.RAW:C.TRAV,ring:raw?C.RAW:C.CREAM,back:glass?'glass':'dark',warm:.4,tile:raw?0:1,band:raw?0:1,kind:raw?C.RAW:'buff'})); };
  const dome=(o={})=>C.dome(DOME[0],DOME[1],KH+(o.part?0:.2),DOME[2],{drum:1.7,...o});
  return {C,P,HB,flip,X,Z,PX,PZ,AW,heater,control,dome,D}; };

registerBuilding({ id:'ir-refinery', name:'Iranian Refinery', role:'Refines crude from connected oil fields · 4 × 4 tiles', dist:112, ty:22, seed:47,
// in the game the flare burns: the flame on the derrick tip flickers lower and back up and leans in the wind, and the
// fin-fan coolers on the rack turn (their blades repeat every eighth of a turn).
anim:{ frames:8, fps:6, run(root,t){ const a=2*Math.PI*t, f=root.getObjectByName('flame');
  const k=(1-Math.cos(a))/2, j=(1-Math.cos(2*a))/2; f.scale.set(1-.08*j,1-.22*k-.08*j,1-.08*j); f.rotation.z=-.14*Math.sin(a/2)*Math.sin(a/2)*(1+.4*Math.sin(a));
  root.traverse(o=>{ if(o.name==='fan') o.rotation.y=-Math.PI/4*t; }); } },

build(H){
  const K=kit(H), {C}=K, {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,unit,mesh,GEO,block,flat,pipe,stack,YEL,BLU,RED,c8,tufts,merge}=H;
  const DK=[52,60,66], LT=[255,226,160], L=[], Q=[];

  rack(H); flare(H); COLS.forEach(c=>column(H,c)); SPH.forEach(s=>sphere(H,s));

  // ---------- column structure: a steel frame tying the columns together, with decks and a stair ----------
  { const S=[], xs=[9.6,14.8], zs=[-12.4,-6.6]; xs.forEach(x=>zs.forEach(z=>bb(S,x-.2,x+.2,0,30,z-.2,z+.2,ST[1]))); [8,14.5,21,27.5].forEach((y,k)=>{ bb(S,xs[0],xs[1],y-.3,y,zs[0]-.15,zs[0]+.15,ST[0]); bb(S,xs[0],xs[1],y-.3,y,zs[1]-.15,zs[1]+.15,ST[0]); bb(S,xs[0]-.15,xs[0]+.15,y-.3,y,zs[0],zs[1],ST[0]); bb(S,xs[1]-.15,xs[1]+.15,y-.3,y,zs[0],zs[1],ST[0]); if(k<3) S.push([bg([xs[1],y,zs[1]],[xs[1],y+6.2,zs[0]],.09,.09,4),ST[2]]); });
    // overhead lines from the column tops down to the rack
    pipe(S,[[10.1,34.6,-9.6],[8.9,34.6,-9.6],[8.9,RTOP+.3,-9.6],[8.9,RTOP+.3,RZ0+.6]],.42,ALU); pipe(S,[[17.2,32.4,-3.4],[17.2,32.4,-2.2],[17.2,RTOP-.5,RZ0-.2]],.3,ALU); pipe(S,[[7.2,29,-14.6],[7.2,29,-12],[5.4,29,-12],[5.4,TIERS[1]+.4,RZ0+.2]],.3,ALU); pipe(S,[[16.8,23.6,-15.4],[19,23.6,-15.4],[19,TIERS[0]+.5,RZ0+.4]],.24,SANDP);
    // reboiler and reflux drums at the column feet
    S.push([at(cy(1,1,4.6,14),14.6,3.2,-4.2,0,0,PI/2),WHT[0]],[at(cy(.9,.9,4,14),9.6,2.6,-5.4,0,0,PI/2),WHT[0]]); [[12.6,-4.2],[16.6,-4.2],[7.9,-5.4],[11.3,-5.4]].forEach(([x,z])=>bb(S,x-.3,x+.3,0,2,z-.6,z+.6,FOOT));
    mesh(S); }

  // ---------- fired heater: red earth with glowing pointed bays, convection box with the board, two round brick stacks ----------
  { const P=[]; block(FX0+.02,FX1-.02,FZ0+.02,FZ1-.02,0,FH,m.black); K.heater(); C.flatroof(RF.heat);
    C.box(conv,FH,CVH,'trav',{core:m.black}); C.flatroof(RF.conv); C.merlons(conv,CVH+.6,{g:.3,w:1.5,h:1.1,cols:C.TRAV}); C.frieze(H.face('z',CVZ[1]),CVX[0],CVX[1],15.4,{h:2.6,d:.25,pat:'star',size:2.6}); C.hsign(H.face('x',CVX[1]),(CVZ[0]+CVZ[1])/2,15.5,'پالایشگاه',{size:1.42,pad:.36});
    STK.forEach(([x,z])=>C.bstack(x,z,STH,1.5,{y0:CVH,taper:.8,rings:[.36],band:1}));
    for(let y=1.8;y<FH;y+=.5) P.push([at(GEO(.12,.07,.8),FX1+.75,y,FZ1-1.5),[52,60,66]]); [-1.9,-1.1].forEach(o=>P.push([bg([FX1+.75,1.6,FZ1+o],[FX1+.75,FH+.6,FZ1+o],.05,.05,4),[52,60,66]])); mesh(P);
    pipe(L,[[FX1+.2,9,-12],[2,9,-12],[2,9,RZ0-.2],[2,TIERS[1]+.3,RZ0-.2]],.4,ALU); pipe(L,[[FX1+.2,3,-15],[0,3,-15],[0,3,RZ0-.4],[0,TIERS[0]+.3,RZ0-.4]],.32,SANDP); }

  // ---------- control house: brick with an open pointed arcade, turquoise dome, swamp coolers, antenna ----------
  { K.control(); const y=C.flatroof(RF.ctl).top; C.merlons(ctl,KH+.8,{g:.4,w:1.4,h:1.0}); K.dome(); C.doors(H.face('z',KZ1-1.1),KX0+1.9,1.3,2.6); C.evapcoolers(KX1-1.7,KZ0+1.4,y,{n:1,k:1.2}); C.evapcoolers(KX0+1.5,KZ0+1.4,y,{n:1,k:1.2});
    L.push([bg([KX0+1.0,y,9.9],[KX0+1.0,y+8.6,9.9],.1,.06,5),[190,180,160]]); [3,5.6,8].forEach(h=>L.push([bg([KX0+.3,y+h,9.9],[KX0+1.7,y+h,9.9],.05,.05,4),[190,180,160]])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,KX0+1.0,y+8.7,9.9); }

  // ---------- connections: lines from the spheres up into the rack, a branch rack along the front, pumps below ----------
  { SPH.forEach(([x,z,r],k)=>{ pipe(L,[[x-1.4,1.6,z-r*.4],[x-1.4,1.6,7.2],[x-1.4,TIERS[0]-.6,7.2],[x-1.4,TIERS[0]-.6,RZ1+.4]],.28,ALU); pipe(L,[[x+1.2,SL+.5,z-1],[x+1.2,2.4,6.4],[x+1.2,2.4,RZ1+.6],[x+1.2,TIERS[0]-.4,RZ1+.6]],.22,GRNP); });
    for(let x=-16;x<18;x+=4.2){ bb(L,x-.6,x+.6,0,.3,RZ0+.8,RZ1-.8,FOOT); bb(L,x-.5,x+.1,.3,1.1,RZ0+1.2,RZ1-1.2,GRNP); L.push([at(cy(.35,.35,.8,10),x+.5,.7,(RZ0+RZ1)/2,0,0,PI/2),[90,96,100]]); L.push([bg([x+.9,.7,(RZ0+RZ1)/2],[x+.9,TIERS[0]-.4,(RZ0+RZ1)/2],.14,.14,6),SANDP]); }
    // shell-and-tube exchangers stacked on a stand by the rack end
    { const x0=15.6,x1=20.2; [5.2,8.2].forEach(z=>{ [[x0+.3,z],[x1-.3,z]].forEach(([x,q])=>bb(L,x-.2,x+.2,0,4.6,q-.9,q+.9,ST[1])); bb(L,x0,x1,2.1,2.4,z-1,z+1,ST[0]); [1.2,3.5].forEach(y=>{ L.push([at(cy(.85,.85,4.2,14),(x0+x1)/2-.2,y+.15,z,0,0,PI/2),WHT[0]],[at(cy(.95,.95,.5,14),x1-.2,y+.15,z,0,0,PI/2),[160,166,170]],[at(new THREE.SphereGeometry(.85,12,6,0,2*PI,0,PI/2),x0-.1,y+.15,z,0,0,PI/2),WHT[0]]); }); bb(L,x0,x1,4.6,4.8,z-1,z+1,ST[0]); }); pipe(L,[[x1-.2,4.6,5.2],[x1-.2,6.2,5.2],[x1-.2,6.2,RZ1+.3],[x1-.6,TIERS[1]-.4,RZ1+.3]],.26,ALU); }
    // fire water hydrants and monitors, red, along the front
    [[-10.5,9],[9.5,8.8],[19.2,8.4]].forEach(([x,z])=>{ L.push([at(cy(.22,.26,1.4,8),x,.7,z),[206,52,40]],[at(cy(.3,.3,.2,8),x,1.45,z),[206,52,40]],[bg([x,1.6,z],[x+.6,2.1,z-.4],.08,.08,4),[206,52,40]]); }); }

  // ---------- finish: lamps on the rack and heater, a wind sock, little ground pads ----------
  { [RX0+5.4,RX0+16.2,RX0+27].forEach(x=>{ bb(L,x-.3,x+.3,RTOP+.6,RTOP+.9,RZ1+.1,RZ1+.8,DK); bb(Q,x-.25,x+.25,RTOP+.48,RTOP+.6,RZ1+.15,RZ1+.75,LT); bb(L,x-.06,x+.06,RTOP,RTOP+.9,RZ1+.1,RZ1+.25,DK); });
    L.push([bg([19.6,0,-19],[19.6,8,-19],.08,.06,5),[190,198,202]]); { const g=new THREE.ConeGeometry(.42,2.2,8); g.rotateZ(PI/2+.2); g.translate(18.5,7.7,-19); L.push([g,[236,120,40]]); }
    mesh(L); mesh(Q,m.sign); }
  tufts([[-19.6,6],[19.8,19],[-3,-19.6],[1.6,7.6],[-19.8,-8]]);
},

// 1: foundations: sphere footings, column pads and skirts, heater slab with the first concrete posts, rack footings with the first bents; pipe on site
build1(H){
  const K=kit(H), {C}=K, {m,block,bx,siteboard,mesh,bb,bg,shade,pick,cy,at}=H, L=[];
  SPH.forEach(([x,z,r])=>{ for(let i=0;i<8;i++){ const t=i/8*2*Math.PI+Math.PI/8,a=x+Math.sin(t)*r*.97,c=z+Math.cos(t)*r*.97; bb(L,a-.5,a+.5,0,.5,c-.5,c+.5,FOOT); bb(L,a-.3,a+.3,.5,2.4,c-.3,c+.3,shade(SANDP,.1)); bb(L,a-.05,a+.05,2.3,3.2,c-.05,c+.05,C.REBAR); } });
  COLS.forEach(([x,z,r])=>{ L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),FOOT],[at(cy(r+.08,r+.25,3,16),x,1.8,z),H.C.TURQ[1]]); });
  block(FX0-.2,FX1+.2,FZ0-.2,FZ1+.2,0,.8,m.slab); C.cframe({x0:FX0+.3,x1:FX1-.3,z0:FZ0+.3,z1:FZ1-.3},[FH],{y0:.7,nx:3,nz:3,upto:.34,w:.7}); C.solid(ctl,0,.5,m.slab); K.control(2.2,{raw:1}); for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-9.6+j*1.3,-8.5+j*1.3,.05+i*.3,.33+i*.3,5.2,6.9,shade(pick(j?C.TURQ:C.RAW),.12)); bx(FL[0]-2.6,FL[0]+2.6,0,.6,FL[1]-2.6,FL[1]+2.6,m.slab);
  rack(H,{pipes:0,upto:.55,cool:0,sag:x=>x<-3?1:0});
  for(let k=0;k<4;k++) for(let j=0;j<4-k;j++) L.push([bg([4,.4+k*.6,6.4+j*.62+k*.31],[14,.4+k*.6,6.4+j*.62+k*.31],.3,.3,8),shade([ALU,SANDP][k%2],.08)]); for(let i=0;i<6;i++) bb(L,-8,-2,.1+(i>>1)*.4,.45+(i>>1)*.4,5.4+(i%2)*.7,5.9+(i%2)*.7,shade(pick(ST),.15)); mesh(L); siteboard(19.2,6.4,0);
},

// 2: rack steel up and bare, main column standing two thirds with a crawler crane, spheres on legs with the lower plates, flare half up, concrete frame of the heater
build2(H){
  const K=kit(H), {C}=K, {m,block,face,siteboard,lattice,mesh,bb,bg,shade,YEL,THREE,at}=H, L=[];
  rack(H,{pipes:0,cool:0}); column(H,COLS[0],{upto:.62,plats:1}); column(H,COLS[1],{upto:.4,plats:0}); flare(H,{upto:.45,lit:0}); SPH.forEach((s,k)=>{ sphere(H,s,{upto:0,band:0,stair:0}); const [x,z,r]=s; plates(H,x,SL+r,z,r,k===0?3:5,9,0); });
  block(FX0-.2,FX1+.2,FZ0-.2,FZ1+.2,0,.8,m.slab); C.cframe({x0:FX0+.3,x1:FX1-.3,z0:FZ0+.3,z1:FZ1-.3},[5.4,FH],{y0:.7,nx:3,nz:3,w:.7,props:0,slabs:0}); [5.4,FH].forEach(y=>{ [FZ0+.35,FZ1-.35].forEach(z=>bb(L,FX0,FX1,y-.55,y,z-.3,z+.3,shade(C.BETON[0],.08))); [FX0+.35,FX1-.35].forEach(x=>bb(L,x-.3,x+.3,y-.55,y,FZ0,FZ1,shade(C.BETON[1],.08))); }); C.roofframe({...RF.heat,y:FH+.1,ax:'x',part:.45,prop:3}); { const o={glass:0,tile:0,cols:C.RAW,ring:C.RAW}; [[K.Z,FX0,FX1,K.PZ],[K.X,FZ0,FZ1,K.PX]].forEach(([F,a,b,p])=>{ C.archwins(F,p,K.AW[0],K.AW[1],o); C.wall(F,a,b,.8,1.7,'base',{}); C.wall(F,a,b,1.7,9.8,'redmud',{holes:C.archholes(p,K.AW[0],K.AW[1])}); }); block(FX0+.1,FX1-.1,FZ1-.4,FZ1-.03,.7,9.7,m.black); block(FX1-.4,FX1-.03,FZ0+.1,FZ1-.1,.7,9.7,m.black); }
  K.control(KH,{glass:0,raw:1}); C.roofframe({...RF.ctl,ax:'z',part:.4,prop:2.6}); K.dome({part:'frame',share:.3});
  // crawler crane lifting the next column section
  { const X=4,Z=-8; bb(L,X-2.6,X+2.6,0,1,Z-2.4,Z-1.2,[44,44,44]); bb(L,X-2.6,X+2.6,0,1,Z+1.2,Z+2.4,[44,44,44]); bb(L,X-2,X+2,1,3.2,Z-1.8,Z+1.8,YEL); bb(L,X-2.6,X-1,1.6,3.6,Z-1.6,Z+1.6,[60,64,66]); lattice(L,[X+1,3,Z],[X+8.4,34,Z],[0,0,1],[1,0,0],.45,[222,160,38],.1); L.push([bg([X+8.4,34,Z],[X+8.4,30,Z],.05,.05,4),[40,40,40]]); L.push([at(new THREE.CylinderGeometry(2.5,2.5,3.6,16),X+8.4,28,Z),WHT[0]]); }
  mesh(L); siteboard(19.2,6.4,0);
},

// 3: piping going on, columns up without their top platforms, spheres plated but one open at the top, flare up without its tip, heater closed without its windows, stacks half up
build3(H){
  const K=kit(H), {C}=K, {m,block,face,steelframe,siteboard,scaffold,mesh}=H;
  rack(H,{pipes:1,cool:0}); COLS.forEach((c,k)=>column(H,c,{top:k>0,upto:k?1:.9})); flare(H,{upto:.92,lit:0});
  SPH.forEach((s,k)=>{ if(k!==1) sphere(H,s,{band:0}); else { sphere(H,s,{upto:0,band:0,stair:0}); const [x,z,r]=s, c=SL+r; plates(H,x,c,z,r,2,9,0); scaffold(face('x',x+r+.2),z-3,z+3,c+2,.2); } });
  block(FX0+.02,FX1-.02,FZ0+.02,FZ1-.02,0,FH,m.black); K.heater(FH,{lou:0}); C.roofframe({...RF.heat,ax:'x',part:.7,prop:.3}); C.box(conv,FH,CVH-3,'trav',{core:m.black}); STK.forEach(([x,z],i)=>C.bstack(x,z,[27,22][i],1.5,{y0:CVH-3,taper:.8,rings:[.36],full:STH})); C.cframe({x0:CVX[0]+.3,x1:CVX[1]-.3,z0:CVZ[0]+.3,z1:CVZ[1]-.3},[CVH],{y0:FH,nx:2,nz:2,w:.4});
  K.control(KH,{glass:0}); C.flatroof(RF.ctl); K.dome({part:'frame',share:.72}); siteboard(19.2,6.4,0);
},

// hit hard: main column snapped with its top lying across the rack, one sphere burst open, flare bent, rack sagging, heater gutted, control house blown open
destroyed1(H){
  const K=kit(H), {C,HB}=K, {m,block,face,rubble,scorch,mesh,bg,shade,pick,stack}=H, L=[], HEAP={cols:C.HEAP};
  scorch(-20,20,-20,19); scorch(-8,20,-18,18);
  rack(HB,{pipes:2,cool:0,burnt:1,sag:x=>x>2&&x<9?0:1}); column(HB,COLS[0],{upto:.55,burnt:1,plats:0}); column(HB,COLS[1],{burnt:1,top:1}); column(HB,COLS[2],{burnt:1,upto:.7,plats:0}); column(HB,COLS[3],{burnt:1});
  { const n=10, A=[12.4,24,-9.6], B=[1.2,1.2,6]; for(let i=0;i<n;i++){ const p=A.map((a,k)=>a+(B[k]-a)*i/n), q=A.map((a,k)=>a+(B[k]-a)*(i+.92)/n); L.push([bg(p,q,2.5,2.5,16),shade(pick(HB.BURNT),.25)]); } }
  SPH.forEach((s,k)=>{ if(k===1){ sphere(HB,s,{upto:0,band:0,stair:0,burnt:1}); const [x,z,r]=s, c=SL+r; plates(HB,x,c,z,r,5,9,1,(i,j)=>j===5&&i%3===0); rubble(x-4,x+4,z-4,z+4,2,40,{ember:.1,...HEAP}); } else sphere(HB,s,{burnt:1,band:0,stair:k===2}); });
  flare(HB,{burnt:1,lit:0,upto:.7,bend:24});
  block(FX0-.2,FX1+.2,FZ0-.2,FZ1+.2,0,.8,m.deck); const o={kind:'redmud',y0:.7}; C.archwins(K.X,K.PX.slice(0,2),K.AW[0],K.AW[1],{glass:0,burnt:1}); C.archwins(K.Z,K.PZ.slice(0,2),K.AW[0],K.AW[1],{glass:0,burnt:1}); C.brokenwall(K.X,FZ0,FZ1,s=>s<-10.6?11-Math.abs(s+14)*.25:4.6+(s+7)*.5,{...o,holes:C.archholes(K.PX.slice(0,2),K.AW[0],K.AW[1])}); C.brokenwall(K.Z,FX0,FX1,s=>s<-8.2?10.6-Math.abs(s+12)*.2:4,{...o,holes:C.archholes(K.PZ.slice(0,2),K.AW[0],K.AW[1])}); C.brokenwall(C.flip(face('x',FX0)),FZ0,FZ1,s=>10.6,o); C.brokenwall(C.flip(face('z',FZ0)),FX0,FX1,s=>11.2,o);
  C.brokenroof({...RF.heat,y:FH-3,over:-.4,keep:.4,drop:8}); C.bstack(STK[0][0],STK[0][1],23,1.5,{part:'broken',y0:.8,taper:.8,full:STH}); rubble(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,3,80,{ember:.1,...HEAP});
  C.solid(ctl,0,.5,m.deck); { const FZ=face('z',KZ1-1.1), FX=face('x',KX1-1.1); C.arcade(FZ,KX0,KX0+5.8,2,.02,KH-.4,{d:1.1,pier:.62,ah:5.1,cols:C.soot(C.TRAV),back:'dark',burnt:1}); C.arcade(FX,KZ0,KZ0+5.4,2,.02,KH-.6,{d:1.1,pier:.62,ah:5.1,cols:C.soot(C.TRAV),back:'dark',burnt:1}); C.solid({...inn,x1:KX0+5.6,z1:KZ1-1.2},.4,5.6,m.black,-.1); const w={y0:.4}; C.brokenwall(C.flip(face('x',KX0)),KZ0,KZ1-1,s=>6.4,w); C.brokenwall(C.flip(face('z',KZ0)),KX0,KX1-1,s=>6.2,w); C.lay(()=>K.C.dome(0,0,0,DOME[2],{drum:1.2,part:'broken'}),[DOME[0]+.5,4.4,DOME[1]-.4],[.16,0,-.2]); C.sherds(KX0+1,KX1+1.5,KZ0+2,KZ1+.8,46,{h:.7,k:1.3}); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.6,80,HEAP); }
  rubble(-2,12,-6,8,2.6,120,{ember:.12,...HEAP}); mesh(L);
},

// low heap; the bowl of one sphere on its leg stubs and the foot of the main column are what is left
destroyed2(H){
  const K=kit(H), {C,HB}=K, {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,PI,cy,at}=H, L=[], BU=HB.BURNT, HEAP={cols:C.HEAP};
  scorch(-20,20,-20,19); scorch(-8,20,-18,18);
  { const [x,z,r]=SPH[2], c=r+.6; plates(HB,x,c,z,r,6,9,1,(i,j)=>j===6&&i%4===1); for(let i=0;i<8;i++){ const t=i/8*2*PI+PI/8; bb(L,x+Math.sin(t)*r*.97-.3,x+Math.sin(t)*r*.97+.3,0,1.2+(i%3)*.6,z+Math.cos(t)*r*.97-.3,z+Math.cos(t)*r*.97+.3,[104,94,78]); } }
  [[12.4,-9.6,2.5,6],[17.2,-3.4,1.7,3.6],[7.2,-14.6,1.6,4.4]].forEach(([x,z,r,h])=>{ L.push([at(cy(r+.5,r+.5,.8,10),x,.4,z),[130,122,106]]); for(let y=.8;y<h;y+=1.5) L.push([at(cy(r,r,1.4,16),x,y+.7,z),shade(pick(BU),.25)]); });
  L.push([bg([12,1.6,-6],[2,1.4,4],2.2,2.2,14),[112,106,98]]); L.push([bg([FL[0],0,FL[1]],[FL[0]+7,1.2,FL[1]+12],.6,.6,6),[112,106,94]]);
  block(FX0-.2,FX1+.2,FZ0-.2,FZ1+.2,0,.8,m.deck); C.solid(ctl,0,.4,m.deck); C.brokenwall(C.flip(face('x',FX0)),FZ0,FZ1,s=>3.2,{kind:'redmud'}); C.brokenwall(K.X,FZ0,FZ1,s=>2.6+1.6*Math.sin(s*.7),{kind:'redmud'}); C.brokenwall(face('z',KZ1),KX0,KX1-2.4,s=>1.9+Math.sin(s),{}); C.lay(()=>C.dome(0,0,0,3.1,{drum:.6,part:'broken'}),[DOME[0]+1.4,.2,DOME[1]+1],[.4,.5,-.5]); C.sherds(KX0+1,KX1+3,KZ0+2,KZ1+.8,60,{h:1.4,k:1.4});
  rubble(-19,19,RZ0-3,RZ1+3,2.6,260,HEAP); rubble(FX0,FX1,FZ0,FZ1,3.4,120,HEAP); rubble(-10,19,4,19,2.2,180,HEAP); rubble(4,19,-19,-2,2.8,160,HEAP); rubble(KX0,KX1,KZ0,KZ1,1.6,60,HEAP); mesh(L);
}});
}
