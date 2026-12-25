// Iranian bazaar (ir-shop-mainstreet), 4 × 4 tiles: the counterpart of the Main Street Block on the same plan.
// Kept: a corner block of side-by-side shops with goods at the pavement, each part with its own height and roof, the square clock tower on the corner house,
// the low stock rooms behind.
// Iranian: a covered bazaar. Rows of brick domes with skylights round one great turquoise dome over the crossing, deep pointed shop vaults with carpets, brass
// trays and heaps of spice, a tall tiled gate with the board بازار (bazaar), a big pointed vault for the carpet hall (فرش, carpets), and the clock tower is a wind tower.
{
const X0=-21, X1=12, Z0=-16, Z1=16, AD=1.3, AH=5.7, E=8.4;            // block, depth of the shop vaults, their arch, wall top of the bazaar
const CX=2, CZ=5.2, GT=7.6, CT=14.2;                                   // corner house: inner edges, top of its shops, top of the house
const DZ=-5.2, DH=6.2;                                                // carpet hall: inner edge, height of its vault
const GW=9.8, GH=19.4, GAW=5.6, GAH=11.0;                             // gate
const TW=5.0, TC=[X1-TW/2,Z1-TW/2], TT=35.2, TD=23.0;                 // clock tower: width, middle, top, middle of the clock
const BIG=[-12.6,2.4,5.3], DR=2.4;                                     // great dome: middle, radius; radius of the small ones
const DOMES=[[-18,11.4],[-12.6,11.4],[-7.2,11.4],[-1.8,11.4],[-18,-6.8],[-12.6,-6.8],[-7.2,-6.8],[-18,-12.2],[-12.6,-12.2],[-7.2,-12.2],[-2.6,-12.2],[-3.8,5.6],[-3.8,-.6]];
const LT=[255,226,160], BRASS=[[226,172,64],[206,146,46],[240,196,92]], COPPER=[176,96,52], SPICE=[[206,60,36],[236,170,40],[226,118,34],[150,150,52],[122,46,84],[244,206,96],[168,48,40],[112,74,44]];
const RF={ m:{kind:'flat',x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,over:.12,p:.7,bh:.3,t:1.7}, c:{kind:'flat',x0:CX,x1:X1,z0:CZ,z1:Z1,y:CT,over:.3,p:.8,bh:.34,t:1.7,merlons:{w:1.35,h:1.05}} };
const hall={x0:0,x1:X1,z0:Z0,z1:DZ};

const kit=H=>{ const C=IR(H), {flip}=C, {m,R,PI,THREE,bb,at,cy,GEO,shade,pick,mesh,face,block}=H, L=[],Q=[],T=[], FX=face('x',X1-AD), FZ=face('z',Z1-AD), OX=face('x',X1), OZ=face('z',Z1), N=flip(face('z',Z0)), W=flip(face('x',X0));
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(T.length) mesh(T,C.TM()); L.length=Q.length=T.length=0; };
  // rows of shops: [plane, from, to, number of vaults, height, what they sell]
  const ROWS=[[FZ,X0,CX,4,E,['spice','brass','spice','brass']],[FZ,CX,X1,2,GT,['brass','spice']],[FX,CZ-.2,Z1,2,GT,['spice','brass']],[FX,Z0,DZ,2,E,['carpet','brass']]];
  const mid=([F,a,b,n],i)=>{ const e=(b-a-.9)/n; return a+.9+(e-.9)/2+i*e; };
  // rolled carpets leaning in the corner, heaps of spice in copper bowls, brass trays and ewers
  const cone=(x,y,z,r,h,q)=>L.push([at(new THREE.ConeGeometry(r,h,10),x,y+h/2,z),shade(q,.1)]), bowl=(x,y,z,r)=>{ L.push([at(cy(r*1.05,r*.7,.34,12),x,y+.17,z),shade(COPPER,.12)]); };
  const P=(F,s,d)=>F.ax==='x'?[F.p+d,s]:[s,F.p+d];
  const goods=(F,s,kind,k)=>{ if(kind==='carpet'){ C.carpet(C.off(F,AD-.35),s,3.05,3.3,4.7,{seed:k}); [-1,1].forEach(e=>{ for(let i=0;i<2;i++){ const [x,z]=P(F,s+e*(1.15+i*.62),AD+.55); L.push([at(cy(.29,.29,2.3-i*.5,10),x,(2.3-i*.5)/2,z),shade([C.CARP[0],C.TEAL[1],C.OCHRE[1],[116,30,46]][(k+i+(e>0?2:0))%4],.1)],[at(cy(.31,.31,.2,10),x,2.3-i*.5-.3,z),C.CREAM[0]]); } }); return; }
    for(let j=0;j<3;j++) F.bb(L,s-1.75,s+1.75,0,1.7-j*.55,.5+j*.75,1.22+j*.75,shade(C.WALNUT[2],.12));
    if(kind==='spice'){ for(let j=0;j<3;j++) for(let i=0;i<4;i++){ const [x,z]=P(F,s-1.3+i*.87,.86+j*.75),y=1.7-j*.55; bowl(x,y,z,.4); cone(x,y+.32,z,.41,.62,SPICE[(i*3+j*2+k*3)%SPICE.length]); } }
    else { for(let j=0;j<3;j++) for(let i=0;i<4;i++){ const [x,z]=P(F,s-1.3+i*.87,.86+j*.75),y=1.7-j*.55,q=pick(BRASS); if((i+j)%2){ L.push([at(new THREE.SphereGeometry(.36,9,7),x,y+.36,z),shade(q,.08)],[at(cy(.1,.16,.55,8),x,y+.9,z),shade(q,.08)],[at(cy(.2,.1,.14,8),x,y+1.2,z),shade(q,.08)]); } else L.push([at(cy(.4,.28,.6,10),x,y+.3,z),shade(q,.1)],[at(cy(.44,.44,.09,10),x,y+.62,z),shade(q,.08)]); }
      [[-1.1,4.0,.62],[.1,4.45,.78],[1.25,4.0,.62]].forEach(([o,y,r])=>[[r,.1,0],[r*.72,.17,2],[r*.3,.24,1]].forEach(([a,d,i])=>{ const g=F.ax==='x'?at(cy(a,a,.08,18),F.p+AD-.5+d,y,s+o,0,0,PI/2):at(cy(a,a,.08,18),s+o,y,F.p+AD-.5+d,PI/2); Q.push([g,BRASS[i]]); })); } };
  // o: raw brick, glass, goods, n = vaults built so far
  const shops=({raw=0,glass=1,sell=1,top=1}={})=>{ ROWS.forEach(([F,a,b,n,h,G],r)=>{ C.arcade(F,a,b,n,0,top?h:AH+.5,{d:AD,ah:AH,pier:.9,warm:.55,back:glass?'glass':'dark',cols:raw?C.RAW:C.BUFF,...(raw?{ring:C.RAW,tile:0,band:0}:{})}); if(sell) G.forEach((g,i)=>goods(F,mid(ROWS[r],i),g,(r*2+i)%4)); }); if(!top) return; [[face('z',Z0),X1-AD,X1,E],[face('x',X0),Z1-AD,Z1,E]].forEach(([F,p,q,h])=>C.wall(flip(F),p,q,.02,h,'buff',{cols:raw?C.RAW:C.BUFF})); };
  // carpets hung from the roof edge over the piers between the shops
  const rugs=()=>{ const G=C.off(FZ,AD),e=(CX-X0-.9)/4; for(let i=0;i<4;i++){ const s=X0+.45+i*e+(i?0:1.1); C.carpet(G,s,6.75,2.7,4.3,{seed:(i*3+2)%4,d0:.3}); } const F=C.off(FX,AD); C.carpet(F,(Z0+DZ)/2,3.6,2.7,4.4,{seed:0,d0:.3}); };
  const core=(h=E,c=CT)=>{ block(X0,X1-AD,Z0,Z1-AD,0,h,m.black); if(c>GT) block(CX,X1-.02,CZ,Z1-.02,GT,c,m.black); };
  const back=(h=E,o={})=>{ C.wall(N,X0,X1-AD,.02,h,'buff',{k:1.2,...o}); C.wall(W,Z0,Z1-AD,.02,h,'buff',{k:1.2,...o}); };
  // upper floor of the corner house: pale stone, coloured glass, one great carpet a side
  const UPX=[[CZ+1.35,10.3]], UPZ=[[CX+1.3,10.3]];
  const upper=({glass=1,rug=1,raw=0,h=CT}={})=>{ const k=raw?{cols:C.RAW}:{}, kd=raw?'buff':'trav', hx=[...C.holes(UPX,1.5,3.6)], hz=[...C.holes(UPZ,1.5,3.6)]; C.wall(OX,CZ,Z1,GT,h,kd,{...k,holes:h>12?hx:[]}); C.wall(OZ,CX,X1,GT,h,kd,{...k,holes:h>12?hz:[]}); C.wall(flip(face('z',CZ)),CX,X1,GT,h,kd,k); C.wall(flip(face('x',CX)),CZ,Z1,GT,h,kd,k); if(h>12){ const o=glass?{style:'orosi'}:{glass:0,tile:raw?0:1}; C.windows(OX,UPX,1.5,3.6,o); C.windows(OZ,UPZ,1.5,3.6,o); } if(!raw&&h===CT){ C.frieze(OX,CZ,Z1,CT-.75,{h:.95}); C.frieze(OZ,CX,X1,CT-.75,{h:.95}); } if(rug){ C.carpet(OX,9.6,10.1,3.5,5.6,{seed:0,d0:.3}); C.carpet(OZ,6.1,10.1,3.5,5.6,{seed:1,d0:.3}); [[OX,9.6],[OZ,6.1]].forEach(([F,s])=>F.bb(L,s-2.0,s+2.0,12.9,13.15,0,.5,C.WALNUT[0])); } };
  const gate=o=>C.iwan(FX,0,GW,GH,{d:AD+.9,bk:1.6,yb:E+.6,b:1.15,aw:GAW,ah:GAH,...o});
  const vault=o=>C.barrel(hall.x0,hall.x1,hall.z0,hall.z1,E,{ax:'x',n:1,h:DH,...o});
  const hallwall=(o={})=>{ C.wall(flip(face('x',hall.x0)),hall.z0,hall.z1,E,E+.5,'buff',o); };
  const dial=(F,c,yc,k=1)=>{ const d=F.sg===-1?-1:1,dr=(F.ax==='x'?-1:1)*d,fc=(r,h,o)=>F.ax==='x'?at(cy(r,r,h,28),F.p+d*o,yc,c,0,0,PI/2):at(cy(r,r,h,28),c,yc,F.p+d*o,PI/2,0,0); L.push([fc(2.05,.16,.22),C.K(C.CREAM[1],k)],[fc(1.84,.1,.3),C.K(C.TURQ[1],k)]); Q.push([fc(1.55,.1,.34),C.K([250,244,226],k)]); for(let i=0;i<12;i++){ const t=i/12*2*PI,s=c+Math.sin(t)*1.28,y=yc+Math.cos(t)*1.28; F.bb(L,s-.1,s+.1,y-.1,y+.1,.38,.44,[30,30,32]); } F.bar(L,[c,yc],[c,yc+1.1],.17,.5,[28,28,30]); F.bar(L,[c,yc],[c+dr*.75,yc-.3],.2,.5,[28,28,30]); };
  // clock tower: brick with glazed diamonds, a clock on each side in a tiled field, the head of a wind tower
  const tower=()=>{ const o={x0:X1-TW,x1:X1,z0:Z1-TW,z1:Z1}; C.badgir(TC[0],TC[1],TT,{w:TW-.1,y0:CT-.2,kind:'buff',slots:4,head:.4,band:1}); [[OX,o.z0,o.z1],[OZ,o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b],i)=>{ const c=(a+b)/2; if(i<2){ C.wall(F,a,b,CT+1.6,TD-2.6,'buff',{glaze:3,k:.8}); F.bx(a+.1,b-.1,TD-2.45,TD+2.45,0,.1,m.black); C.tile(F,a+.1,b-.1,TD-2.45,TD+2.45,{pat:'star',size:1.6,d0:.1}); [TD-2.55,TD+2.5].forEach(y=>F.bb(L,a,b,y-.1,y+.1,0,.4,C.CREAM[1])); } dial(F,c,TD); }); };
  const slab=(mt=m.slab)=>{ block(X0,X1,Z0,Z1,0,.4,mt); };
  return {rugs,C,L,Q,T,flush,flip,FX,FZ,OX,OZ,N,W,ROWS,mid,goods,shops,core,back,upper,gate,vault,hallwall,tower,dial,slab,cone}; };

registerBuilding({ id:'ir-shop-mainstreet', name:'Iranian Bazaar', role:'Covered bazaar with vaulted shops, domes and a clock tower · 4 × 4 tiles', dist:90, ty:13, seed:1151,

build(H){
  const K=kit(H), {C,L,Q,OX,OZ}=K, {m,block,unit}=H; K.core(); K.shops(); K.rugs(); K.back();
  C.seamroof(RF.m); const y=E+.05; C.dome(BIG[0],BIG[1],y,BIG[2],{drum:2.7,h:6.6}); DOMES.forEach(([x,z])=>C.dome(x,z,y,DR,{h:3.0,drum:1.0,cols:'brick',eye:1,wins:0,tile:0}));
  K.hallwall(); K.vault({lights:3,ends:'tile'}); C.carpet(C.off(OX,.2),(Z0+DZ)/2,E+2.6,2.7,3.9,{seed:2}); C.hsign(OX,(Z0+DZ)/2,AH+1.45,'فرش',{size:1.1,pad:.42});
  K.upper(); { const t=C.seamroof(RF.c).top; C.evapcoolers(4.4,8.2,t,{n:2,k:1.35}); C.evapcoolers(9.6,7.6,t,{n:2,ax:'x',k:1.35}); C.watertanks(4,13.4,t,{n:1,k:1.3}); }
  K.gate({merlons:1,team:1}); C.hsign(H.face('x',X1+.9),0,GAH+3.1,'بازار',{size:2.15,pad:.42}); K.tower(); K.flush();
},

// 1: one slab for the block, piers of the shop vaults rising in raw brick, footings of the tower and the gate, bricks and tiles on site
build1(H){
  const K=kit(H), {C,L,ROWS}=K, {m,block,bb,shade,pick,siteboard,face}=H; K.slab(); C.paving(L,{x0:X0,x1:X1,z0:Z0,z1:Z1},.36,.46,{t:2.4,cols:C.CONCS});
  ROWS.forEach(([F,a,b,n],r)=>{ const e=(b-a-.9)/n; for(let i=0;i<=n;i++){ const s=a+i*e,h=[2.8,2.2,2.6,1.8][r]-(i%2)*.7; F.bx(s+.05,s+.85,.4,h-.05,0,AD-.05,m.slab); C.wall(C.off(F,AD),s,s+.9,.4,h,'buff',{cols:C.RAW}); C.wall(F.ax==='x'?face('z',s+.9):face('x',s+.9),F.p,F.p+AD,.4,h,'buff',{cols:C.RAW}); } });
  const w=(F,a,b,h)=>{ F.bx(a+.05,b-.05,.4,h-.05,-.5,-.02,m.slab); C.wall(F,a,b,.4,h,'buff',{cols:C.RAW}); }; w(K.N,X0,X1-AD,2.2); w(K.W,Z0,Z1-AD,1.9); w(K.FX,-4.6,-2.9,3.4); w(K.FX,2.9,4.6,3.0);
  C.cframe({x0:X1-TW+.2,x1:X1-AD-.3,z0:Z1-TW+.2,z1:Z1-AD-.3},[12],{y0:.4,nx:1,nz:1,upto:.36,w:.6}); C.cframe({x0:X0+2,x1:1,z0:-14,z1:12},[E],{y0:.4,nx:4,nz:4,upto:.22,w:.6});
  [[-14,-9],[-9,-9],[-14,3],[-3,4]].forEach(([x,z],i)=>{ bb(L,x-1.3,x+1.3,.46,.6,z-1.1,z+1.1,[176,134,84]); for(let k=0;k<3;k++) for(let a=0;a<3;a++) for(let b=0;b<2;b++) bb(L,x-1.25+a*.84,x-.45+a*.84,.62+k*.44,1.04+k*.44,z-1.05+b*1.05,z-.04+b*1.05,shade(pick(i===1?C.TURQ:C.RAW),.14)); }); for(let i=0;i<8;i++) bb(L,-1,7,.5+(i>>2)*.15,.6+(i>>2)*.15,-12+(i%4)*.3,-11.9+(i%4)*.3,shade(C.REBAR,.25)); K.flush(); siteboard(X1+.9,0,0);
},

// 2: shop vaults standing in raw brick, ribs of the domes and of the carpet hall, gate and tower in rough brick, frame of the corner house
build2(H){
  const K=kit(H), {C,L}=K, {m,block,siteboard,scaffold,face}=H; K.slab(); block(X0+.1,X1-AD-.1,Z0+.1,Z1-AD-.1,.4,E-.5,m.black); K.shops({raw:1,glass:0,sell:0,top:0}); K.back(E,{cols:C.RAW});
  C.roofframe({...RF.m,part:.55,prop:.3}); C.dome(BIG[0],BIG[1],E+.05,BIG[2],{drum:2.7,h:6.6,part:'frame',share:.3}); DOMES.forEach(([x,z],i)=>C.dome(x,z,E+.05,DR,{h:3.0,drum:1.0,part:'frame',share:i%3?.45:.1,wins:0,tile:0}));
  K.vault({part:'frame',share:.25}); C.cframe({x0:CX+.4,x1:X1-.4,z0:CZ+.4,z1:Z1-.4},[CT-.4],{y0:GT-1.2,nx:3,nz:3,w:.6,slabs:0,props:0}); C.roofframe({...RF.c,part:.35,prop:2.4,merlons:0}); K.gate({part:'frame'}); C.badgir(TC[0],TC[1],TT,{w:TW-.1,y0:CT-.2,kind:'buff',slots:4,head:.4,part:'frame'}); scaffold(face('z',Z1),X0+1,-5,E+1,.2); siteboard(X1+.9,8,0); K.flush();
},

// 3: closed in, small domes half bare, the great dome in brick, gate tiled half way, no goods, no clocks
build3(H){
  const K=kit(H), {C,L}=K, {scaffold,siteboard,face,m,block}=H; K.core(); K.shops({glass:0,sell:0}); K.back(); C.seamroof({...RF.m,band:0}); C.dome(BIG[0],BIG[1],E+.05,BIG[2],{drum:2.7,h:6.6,cols:C.RAW,pattern:0,fin:0}); DOMES.forEach(([x,z],i)=>i%3===1?C.dome(x,z,E+.05,DR,{h:3.0,drum:1.0,part:'frame',share:.6,wins:0,tile:0}):C.dome(x,z,E+.05,DR,{h:3.0,drum:1.0,cols:'brick',eye:1,wins:0,tile:0}));
  K.hallwall(); K.vault({part:'frame',share:.7}); K.upper({glass:0,rug:0}); C.roofframe({...RF.c,part:.6,prop:.3,merlons:0}); K.gate({tiled:.5}); C.badgir(TC[0],TC[1],TT,{w:TW-.1,y0:CT-.2,kind:'buff',slots:4,head:.4,tile:0,poles:0}); scaffold(face('z',Z1),CX+.4,X1-TW,CT-1,.3); scaffold(face('x',X1),Z0+.4,DZ-.4,E+2,.3); siteboard(X1+1.2,6.2,0); K.flush();
},

// hit: domes burst, the great dome split open, half the gate, tower broken off with one clock hanging, carpets burnt in the vaults
destroyed1(H){
  const K=kit(H), {C,L,Q,FX,FZ,OX,OZ,flip,ROWS,mid}=K, {m,face,block,rubble,scorch,bb,shade,pick}=H, BB=C.soot(C.BUFF), BT=C.soot(C.TRAV), HP={cols:C.HEAP}; scorch(X0,X1+1,Z0,Z1+1); K.slab(m.dark); block(X0+1,X1-AD-1,Z0+1,Z1-AD-1,.3,3.2,m.dark);
  const hs=[s=>s<-9?7.6-Math.abs(s+15)*.12:s<-3?5.0+Math.sin(s*2)*.6:7.4,s=>GT-.3,s=>GT-.3,s=>s<-11?7.8:4.8+Math.sin(s*2)*.7];
  ROWS.forEach((r,j)=>{ const [F,a,b,n]=r,G=C.off(F,AD),P=[...Array(n)].map((_,i)=>[mid(r,i),0]),w=(b-a-.9)/n-.9; F.bx(a+.3,b-.3,.2,4.4,-.5,-.1,m.dark); C.brokenwall(G,a,b,hs[j],{t:.9,holes:C.archholes(P,w,AH)}); C.archwins(G,P.filter((p,i)=>hs[j](p[0])>6.2),w,AH,{fill:'dark',glass:0,sill:0,burnt:1}); });
  C.brokenwall(K.N,X0,X1-AD,s=>7.4-Math.abs(Math.sin(s*.4))*2.4); C.brokenwall(K.W,Z0,Z1-AD,s=>7.2-Math.abs(Math.sin(s*.35))*2.2); C.brokenroof({...RF.m,y:E-1.6,over:-1.4,keep:.5,drop:6});
  C.dome(BIG[0],BIG[1],E-1.6,BIG[2],{drum:2.7,h:6.6,part:'broken'}); DOMES.forEach(([x,z],i)=>{ if(i%4!==2) C.dome(x,z,E-1.5-(i%3)*.5,DR,{h:3.0,drum:1.0,part:'broken',cols:'brick'}); }); K.vault({part:'broken',ends:0});
  block(CX+.6,X1-.8,CZ+.6,Z1-.8,GT-1,CT-3,m.dark); C.brokenwall(OX,CZ,Z1,s=>CT-.4-Math.max(0,8-s)*1.6,{kind:'trav',cols:BT,y0:GT-.4,holes:C.holes([[CZ+1.5,10.3]],1.5,3.6)}); C.brokenwall(OZ,CX,X1,s=>CT-Math.max(0,6-s)*1.2,{kind:'trav',cols:BT,y0:GT-.4,holes:C.holes([[CX+1.4,10.3]],1.5,3.6)}); C.brokenwall(flip(face('z',CZ)),CX,X1,s=>CT-3,{kind:'trav',cols:BT,y0:GT-1}); C.brokenwall(flip(face('x',CX)),CZ,Z1,s=>CT-3.4,{kind:'trav',cols:BT,y0:GT-1});
  K.gate({part:'broken'}); C.badgir(TC[0],TC[1],TT-1,{w:TW-.1,y0:CT-1.2,kind:'buff',part:'broken'}); K.dial(OX,TC[1]+.3,CT+3.4,.7); { const F=OX; F.bb(L,6,9.6,GT+.1,GT+.4,.1,.2,[40,50,120]); }
  rubble(X0+.6,X1-2,Z0+.6,Z1-2,3.6,260,{ember:.08,...HP}); C.sherds(X1-1.4,X1+1.5,-5,6,46,{h:.8,k:1.3}); for(let i=0;i<12;i++){ const x=-16+i*2.3; bb(L,x,x+1.2,.1,.5,Z1+.1,Z1+1.1,shade(C.K(pick([C.CARP[0],C.TEAL[1],C.OCHRE[0],COPPER]),.6),.2)); } C.teamline(C.off(FZ,AD),X0+1,X0+6,7.0,{d:.2}); K.flush();
},

// low heap of brick with two shop vaults, a scale of the great dome, a pier of the gate and the stump of the tower with its clock on the ground
destroyed2(H){
  const K=kit(H), {C,L,Q,FX,FZ,OX,OZ,flip,ROWS,mid}=K, {m,face,block,rubble,scorch}=H, HP={cols:C.HEAP}; scorch(X0,X1+1,Z0,Z1+1); K.slab(m.dark);
  ROWS.forEach((r,j)=>{ const [F,a,b,n]=r,G=C.off(F,AD),P=[...Array(n)].map((_,i)=>[mid(r,i),0]),w=(b-a-.9)/n-.9,keep=[1,9,0,1][j]; C.brokenwall(G,a,b,s=>Math.abs(s-(P[keep]?P[keep][0]:99))<3?6.4:1.6+1.2*Math.sin(s*.9+j),{t:.9,holes:C.archholes(P,w,AH)}); if(P[keep]) C.archwins(G,[P[keep]],w,AH,{fill:'dark',glass:0,sill:0,burnt:1}); });
  C.brokenwall(K.N,X0,X1-AD,s=>1.8+Math.sin(s*.5)*1.4); C.brokenwall(K.W,Z0,Z1-AD,s=>1.8+Math.sin(s*.4)*1.4); rubble(X0+.4,X1-.6,Z0+.4,Z1-.6,5.2,760,HP); [[face('z',-4),-19,0],[face('x',-6),-14,12],[face('z',8),-18,-6]].forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>2.8+Math.sin(s*.8+i)*1.7,{})); rubble(CX,X1-.5,CZ,Z1-.5,4.2,160,HP); rubble(X0+2,-2,-8,8,3.4,160,HP);
  C.lay(()=>C.dome(0,0,0,BIG[2],{drum:.6,h:6.6,part:'broken'}),[BIG[0]+1,1.6,BIG[1]],[.35,.3,-.25]); [[-15,11],[-14,-9],[2,-11]].forEach(([x,z],i)=>C.lay(()=>C.dome(0,0,0,DR,{h:3.0,drum:.4,part:'broken',cols:'brick'}),[x,1.2,z],[.3-i*.3,i,.3]));
  { const F=face('x',X1+.9); H.block(X1-AD,X1+.8,-4.7,-2.9,0,5.4,m.dark); C.brokenwall(F,-4.8,-2.8,s=>6.8-(s+4.8)*.8,{kind:'tile',pat:'chain',t:.6}); C.brokenwall(face('z',-2.8),X1-AD,X1+.9,s=>5.4,{t:.5}); } C.lay(()=>C.badgir(0,0,14,{w:TW-.1,kind:'buff',part:'broken'}),[TC[0],0,TC[1]]); C.sherds(X1-3,X1+1.4,-5,6,60,{h:1.4,k:1.3});
  C.lay(()=>{ K.dial(face('z',0),0,0,.8); K.flush(); },[X1-2,1.9,7.6],[-1.1,.6,0]); K.flush();
}});
}
