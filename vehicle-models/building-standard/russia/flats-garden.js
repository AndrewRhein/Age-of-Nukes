// Russian Garden Apartments (`ru-flats-garden`), 4 × 4 tiles. Suburban walk-up flats round a green court.
// Counterpart of buildings/flats-garden.js: same two four-storey wings, five-storey corner pavilion, clubhouse, court and beds.
// Russian version: a khrushchevka of 1960. Buff silicate brick, plain white windows, low hipped roofs of pale grey sheet with
// attic windows and a crop of aerials, small balconies with fronts in every colour, glazed stair strips and green porches.
{
// Shared by every state, as in the US file. Units are metres.
const FL=3.2, P0=.9, E=P0+4*FL, RISE=3.6;                        // storey, ground floor level, wing eave, wing roof rise
const PX0=-20, PX1=-8, PZ0=-20, PZ1=-8, PE=P0+5*FL+.4, PR=6.2;      // corner pavilion: 5 storeys, pyramid roof
const WX0=-20, WX1=-8, WZ0=-8, WZ1=20;                             // west wing, ridge along z, court face at x=WX1
const NX0=-8, NX1=20, NZ0=-20, NZ1=-8;                             // north wing, ridge along x, court face at z=NZ1
const WB=[3,7], NB=[4,8];                                          // breezeways: z span in the west wing, x span in the north wing
const BAYW=[10.2,15.8], BAYN=[12.2,17.8], BD=1.3;                  // gabled bays on the court faces and how far they stand out
const CU=4.0, CUY=PE+PR-1.6;                                       // cupola size and base height
const CX0=5, CX1=14, CZ0=7, CZ1=16, CH=5.4;                         // clubhouse in the court
const wy=f=>P0+f*FL+1.65;                                          // window centre of floor f
const BUFF=[[232,221,196],[223,211,185],[238,229,206],[214,201,175]], DARKB=[[176,150,118],[166,141,110],[184,158,126]], PLIN=[[142,142,136],[132,132,127],[151,151,145]];
const ROOFG=[[118,127,133],[108,117,123],[129,137,142],[99,109,116],[122,130,135]], GRN=[54,122,82], GRNL=[[60,130,88],[52,116,78],[68,138,95]], W=[238,236,228], DK=[52,58,64], CON=[[178,176,170],[168,166,160],[186,184,178]];
const BC=[[214,116,52],[62,138,146],[226,182,74],[92,150,86],[190,72,52],[120,160,196]];   // balcony fronts
const RH=2.5, PH=3.1, WR0=-7.3;                                    // low roof rises
const RFS=()=>({ W:{x0:WX0,x1:WX1,z0:WR0,z1:WZ1,y:E,h:RH,ax:'z',over:.75,cols:ROOFG}, N:{x0:WR0,x1:NX1,z0:NZ0,z1:NZ1,y:E,h:RH,ax:'x',over:.75,cols:ROOFG}, P:{x0:PX0,x1:PX1,z0:PZ0,z1:PZ1,y:PE,h:PH,over:.75,cols:ROOFG}, C:{x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CH,h:2.3,over:.8,cols:null} });
const BT0=PE+PH-1.2, BT1=BT0+3.0, BTR=1.3, MAST=30.6;             // attic booth on the pavilion and its aerial mast
const ST=[(WB[0]+WB[1])/2,(BAYW[0]+BAYW[1])/2], SN=[(NB[0]+NB[1])/2,(BAYN[0]+BAYN[1])/2];   // stair strips, one in each US breezeway and bay
const WH=1.6, YS=[0,1,2,3].map(f=>wy(f));
// openings of every face: [window columns, balcony columns]
const FC={ WX:[[-6.2,-3.2,8.5],[.1,17.9]], NZ:[[-6.0,-3.0,9.9],[1.0]], WZ:[[-17.9,-10.1],[-14]], NXs:[[-17.9,-10.1],[-14]] };
// rubble heap like the kit's, but every chunk is lifted so nothing sinks below the grass (keeps the ruin on the ground)
const heap=(H,x0,x1,z0,z1,h,n,{cols=null,ember=.04}={})=>{ const {R,J,PI,at,GEO,shade,pick,mesh,m,BURNT}=H, C=cols||[...BURNT,[150,146,138],[132,120,106]], L=[],Q=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
  for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+1+(x1-x0-2)*u,z=z0+1+(z1-z0-2)*v,f=Math.sin(PI*u)*Math.sin(PI*v),y=h*f*(.25+R()*.6),k=R(); const g=k<.5?GEO(.6+R()*1.5,.18+R()*.25,.5+R()*1.1):k<.8?GEO(.35+R()*.8,.3+R()*.6,.35+R()*.8):GEO(1.4+R()*2,.2,.2); L.push([up(at(g,x,Math.max(.15,y),z,J(.9),R()*3,J(.9))),k>=.8?shade([112,70,50],.4):shade(pick(C),.35)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,Math.max(.15,y)+.3,z,0,R()*3,0),[255,122,32]]); }
  for(let i=0;i<14;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4,hh=h*.5*Math.sin(PI*u)*Math.sin(PI*v)+.2; L.push([at(GEO((x1-x0)/4,hh,(z1-z0)/4),x0+(x1-x0)*u,hh/2,z0+(z1-z0)*v,0,J(.5),0),shade([70,66,62],.3)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); };
const kit=H=>{
  const C=RU(H), {m,R,bb,shade,pick,mesh,face,at,GEO,bg}=H, flip=C.flip;
  const br=(F,s0,s1,y0,y1,holes=[],o={})=>C.brick(F,s0,s1,y0,y1,{cols:BUFF,len:1.25,h:.48,holes,d1:.11,v:.11,gap:.04,...o});
  const plinth=(F,s0,s1,holes=[])=>C.wall(F,s0,s1,.04,P0,'grey',{cols:PLIN,tw:1.4,th:.9,holes});
  // a storeyed brick face: plinth, brick, plain white windows, balcony stacks on the three upper floors, a belt of darker brick at each floor
  const front=(F,s0,s1,yT,cols,bal,{ys=YS,w=1.7,skip=[],warm=.14,balc=1,brick=1,d=1.25,glazed=.34}={})=>{ const P=C.grid([...cols],ys), B0=bal.map(s=>[s,ys[0]]), all=[...P,...B0]; C.windows(F,all,w,WH,{style:'plain',nx:3,k:.8,warm});
    const doors=bal.flatMap(s=>ys.slice(1).map(y=>[s-1.3,s+1.3,y-1.65,y+.85])), hs=[...C.holes(all,w,WH),...doors,...skip]; if(brick){ br(F,s0+.02,s1-.02,P0,yT-.2,hs,{bands:ys.map((_,f)=>P0+f*FL+.25),band:DARKB}); if(!skip.some(([a,b])=>a<=s0&&b>=s1)) plinth(F,s0,s1,skip); const L=[],y0=Math.max(P0,...skip.filter(([a,b])=>a<=s0&&b>=s1).map(q=>q[3])); [s0,s1].forEach(s=>{ for(let y=y0;y<yT-.25;y+=1.44) F.bb(L,s-.14,s+.14,y+.02,Math.min(yT-.2,y+1.44)-.02,-.14,.15,shade(BUFF[1],.08)); }); mesh(L); }
    if(doors.length){ C.windows(F,bal.flatMap(s=>ys.slice(1).map(y=>[s+.38,y])),1.6,1.5,{style:'plain',nx:2,k:.7,warm}); C.windows(F,bal.flatMap(s=>ys.slice(1).map(y=>[s-.85,y-.35])),.75,2.2,{style:'plain',nx:1,k:.7,warm}); const L=[]; doors.forEach(([a,b,c])=>{ F.bb(L,a,b,c,c+.86,0,.09,shade(BUFF[3],.06)); if(balc) [a,b].forEach(s=>F.bb(L,s-.12,s+.12,c-.34,c-.1,-.4,d-.2,shade(CON[0],.08))); }); mesh(L); } if(balc) bal.forEach((s,i)=>C.balconies(F,[s],ys.slice(1).map(y=>y-1.65),{w:3.0,d,h:2.45,cols:[0,1,2,3,4].map(k=>BC[[0,3,1,2,4,5][(k+i*2+Math.round(Math.abs(s)+F.p)+60)%6]]),glazed})); };
  // green timber porch over an entrance: posts, lattice sides, lean-to metal roof, two steps
  const porch=(F,s,out=0,{d=2.3,w=3.5}={})=>{ const L=[],q=()=>shade(pick(GRNL),.1); [-1,1].forEach(k=>{ const p=s+k*(w/2-.12); F.bb(L,p-.12,p+.12,0,2.9,out+d-.24,out+d,q()); for(let i=0;i<9;i++) F.bb(L,p-.05,p+.05,.75+0*i,2.2,out+.1+i*(d-.3)/9,out+.2+i*(d-.3)/9,q()); [.7,2.2].forEach(y=>F.bb(L,p-.08,p+.08,y,y+.12,out,out+d,q())); F.bb(L,p-.06,p+.06,.0,.7,out,out+d,shade(PLIN[0],.1)); });
      F.bb(L,s-w/2,s+w/2,2.85,3.15,out+d-.2,out+d+.02,q()); const n=9; for(let i=0;i<n;i++) F.bb(L,s-w/2+w*i/n+.04,s-w/2+w*(i+1)/n-.04,3.15,3.5,out+d-.16,out+d-.02,q()); F.bb(L,s-w/2+.1,s+w/2-.1,0,.16,out,out+d+.3,shade(CON[0],.08)); mesh(L);
      const p=(k,dd,y)=>F.ax==='x'?[F.p+dd,y,k]:[k,y,F.p+dd], a=s-w/2-.3,b=s+w/2+.3; C.seamroof(F.ax==='x'?{kind:'lean',A:p(b,out+d+.35,3.45),B:p(a,out+d+.35,3.45),C:p(a,out-.05,4.2),D:p(b,out-.05,4.2),cols:C.GREEN,band:0,snow:0,s:.6,tw:.7,th:1.6,trim:GRN}:{kind:'lean',A:p(a,out+d+.35,3.45),B:p(b,out+d+.35,3.45),C:p(b,out-.05,4.2),D:p(a,out-.05,4.2),cols:C.GREEN,band:0,snow:0,s:.6,tw:.7,th:1.6,trim:GRN}); };
  const strip=(F,c,w,yT,d,door=1)=>C.stairtower(F,c-w/2,c+w/2,yT,{d,floor:FL,cols:[[216,212,200],[206,202,190],[224,220,209]],q:W,door,roof:1});
  const aerial=(L,x,y,z,h=2.8,t=0)=>{ const q=[150,154,156]; L.push([bg([x,y,z],[x,y+h,z],.055,.045,5),[84,90,94]]); [.6,.78,.94].forEach((f,k)=>{ const l=1.7-k*.35; L.push([at(GEO(t?.05:l,.05,t?l:.05),x,y+h*f,z),q]); for(let i=-2;i<=2;i++) L.push([at(GEO(t?.8-k*.12:.045,.045,t?.045:.8-k*.12),x+(t?0:i*l/4.4),y+h*f,z+(t?i*l/4.4:0)),q]); }); };
  const vent=(L,x,y,z)=>{ for(let j=0;j<4;j++) for(let i=0;i<2;i++) bb(L,x-.5+i*.5+.02,x+i*.5-.02,y+j*.42,y+j*.42+.39,z-.42,z+.42,shade(pick(DARKB),.12)); bb(L,x-.7,x+.7,y+1.85,y+1.98,z-.6,z+.6,[120,126,128]); bb(L,x-.4,x+.4,y+1.6,y+1.86,z-.34,z+.34,[34,36,38]); };
  const hedge=(x0,x1,z0,z1,h=.9)=>{ const L=[],n=Math.max(1,Math.round((x1-x0)*(z1-z0)*1.6)); for(let i=0;i<n;i++){ const s=.4+R()*.32; L.push([at(GEO(s,s,s),x0+R()*(x1-x0),.2+R()*(h-.3),z0+R()*(z1-z0),R()*3,R()*3,R()*3),shade([62,110,44],.6)]); } mesh(L,m.leaf); };
  return {C,flip,br,plinth,front,porch,strip,aerial,vent,hedge};
};
const slab=(H)=>{ const L=[]; [[WX0-.15,WX1+.15,WZ0,WZ1+.15],[NX0,NX1+.15,NZ0-.15,NZ1+.15],[PX0-.15,PX1,PZ0-.15,PZ1]].forEach(([a,b,c,d])=>H.bb(L,a,b,0,.3,c,d,[136,134,128])); H.mesh(L); };
const cores=(H,hW=E,hN=E,hP=PE)=>{ const {block,m}=H; block(PX0,PX1,PZ0,PZ1,0,hP,m.slab); block(WX0,WX1,WZ0,WZ1,0,hW,m.slab); block(NX0,NX1,NZ0,NZ1,0,hN,m.slab); };

function walls(H,K,o={}){
  const {face,block,m}=H, {C,flip,front,strip,porch,br}=K, bal=o.s3?0:1;
  { const F=face('x',WX1); front(F,WZ0,WZ1,E,FC.WX[0],FC.WX[1],{skip:[[ST[0]-1.9,ST[0]+1.9,0,99],[BAYW[0],BAYW[1],0,99]]}); strip(F,ST[0],3.8,E-.3,.35); if(!o.s3) porch(F,ST[0],.35);
    block(WX1,WX1+BD,BAYW[0],BAYW[1],0,E+.9,m.slab); const G=face('x',WX1+BD); bay(G,BAYW,ST[1],'x',WX1); if(!o.s3) porch(G,ST[1],.25); }
  { const F=face('z',WZ1), B=flip(face('x',WX0)); front(F,WX0,WX1,E,FC.WZ[0],FC.WZ[1],{balc:bal}); front(B,WZ0,WZ1,E,C.spread(WZ0,WZ1,7),[],{w:1.5}); C.downpipe(F,[WX0+.5,WX1-.5],.1,E-.6); C.downpipe(face('x',WX1),[WZ1-.35],.1,E-.6); }
  { const F=face('z',NZ1); front(F,NX0,NX1,E,FC.NZ[0],FC.NZ[1],{balc:bal,skip:[[SN[0]-1.9,SN[0]+1.9,0,99],[BAYN[0],BAYN[1],0,99]]}); strip(F,SN[0],3.8,E-.3,.35); if(!o.s3) porch(F,SN[0],.35);
    block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,E+.9,m.slab); const G=face('z',NZ1+BD); bay(G,BAYN,SN[1],'z',NZ1); if(!o.s3) porch(G,SN[1],.25); }
  { const F=face('x',NX1), B=flip(face('z',NZ0)); front(F,NZ0,NZ1,E,FC.NXs[0],FC.NXs[1],{balc:bal,brick:1}); front(B,NX0,NX1,E,C.spread(NX0,NX1,7),[],{w:1.5}); C.downpipe(F,[NZ0+.5,NZ1-.5],.1,E-.6); }
  // projecting stair bay: brick cheeks, glazed strip, a flat parapet above the eave
  function bay(G,[a,b],c,ax,p0){ const hs=[[c-1.9,c+1.9,0,99]]; br(G,a+.02,b-.02,P0,E+.7,hs); K.plinth(G,a,b,hs); strip(G,c,3.8,E+.2,.25); [a,b].forEach(s=>{ const S0=face(ax==='x'?'z':'x',s),S=s<c?flip(S0):S0; H.skin(S,p0+.02,p0+BD-.02,P0,E+.7,{tw:1.3,th:.96,cols:BUFF,mt:m.any}); K.plinth(S,p0,p0+BD); });
    const L=[]; G.bb(L,a-.15,b+.15,E+.68,E+.98,-2.2,.22,[150,156,158]); G.bb(L,a+.2,b-.2,E+.98,E+1.06,-2.0,.05,[104,110,114]); H.mesh(L); H.trim(G,a+.2,b-.2,E+.42,.3); }
  { const Y5=[0,1,2,3,4].map(wy); [[face('x',PX1),PZ0,PZ1],[face('z',PZ1),PX0,PX1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b],i)=>front(F,a,b,PE,C.spread(a,b,3),[],{ys:Y5,skip:i<2?[[a,b,0,E-.4]]:[]})); }
}

registerBuilding({ id:'ru-flats-garden', name:'Russian Garden Apartments', role:'Suburban walk-up flats round a green court · 4 × 4 tiles', dist:104, ty:11, seed:102,

build(H){ drawAll(H,{}); },
// 1: foundations poured, the first brick courses on the west wing and pavilion, brick and floor slabs stacked in the court
build1(H){
  const {m,block,face,skin,siteboard,bb,mesh,shade,pick,YEL}=H, K=kit(H), {C,flip,br}=K, conc={tw:2.3,th:.85,cols:CON,mt:m.any};
  [[PX0,PX1,PZ0,PZ1],[WX0,WX1,WZ0,WZ1],[NX0,NX1,NZ0,NZ1],[CX0,CX1,CZ0,CZ1]].forEach(([a,b,c,d],i)=>{ const y=i<3?P0:.4; block(a,b,c,d,0,y,m.slab); skin(face('x',b),c+.05,d-.05,.02,y,conc); skin(face('z',d),a+.05,b-.05,.02,y,conc); skin(flip(face('x',a)),c+.05,d-.05,.02,y,conc); skin(flip(face('z',c)),a+.05,b-.05,.02,y,conc); });
  block(WX1,WX1+BD,BAYW[0],BAYW[1],0,P0,m.slab); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,P0,m.slab);
  const low=(x0,x1,z0,z1,h)=>{ [[x0,x1,z0,z0+.5],[x0,x1,z1-.5,z1],[x0,x0+.5,z0,z1],[x1-.5,x1,z0,z1]].forEach(([a,b,c,d])=>H.bx(a,b,P0,P0+h,c,d,m.slab)); const t=s=>P0+h-.35+Math.sin(s*1.1)*.35; [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1],[flip(face('x',x1-.5)),z0,z1],[flip(face('z',z1-.5)),x0,x1]].forEach(([F,a,b])=>br(F,a,b,P0,P0+h+.1,[],{})); };
  low(PX0,PX1,PZ0,PZ1,2.1); low(WX0,WX1,WZ0,6,1.4); low(NX0,4,NZ0,NZ1,.9);
  { const L=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++) for(let k=0;k<3;k++) bb(L,-2+i*2.1+(j>1?5:0)*0,-.3+i*2.1,.18+k*.42,.56+k*.42,-4.6+j*1.2,-3.6+j*1.2,shade(pick(BUFF),.16)); for(let i=0;i<4;i++) bb(L,-2.1+i*2.1,-.2+i*2.1,0,.16,-4.7,.1,[150,116,78]); for(let k=0;k<6;k++) bb(L,-3.5,2.5,.15+k*.34,.42+k*.34,3,5.6,shade(CON[k%3],.08)); for(let k=0;k<4;k++) bb(L,-4.4,-3.6+k*0,.0,.15,3,5.6,[120,96,70]);
    [[CX0+.3,CZ0+.3],[CX1-.3,CZ0+.3],[CX0+.3,CZ1-.3],[CX1-.3,CZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); }
  siteboard(17,4,0);
},
// 2: brick shells: west wing and pavilion to the eaves under bare rafters, north wing at the third floor with its slabs showing
build2(H){
  const {m,block,face,skin,siteboard,scaffold,bb,mesh,shade,pick,lattice,bg,YEL}=H, K=kit(H), {C,flip,br,plinth}=K, RF=RFS();
  cores(H,E-.3,P0+2*FL,PE-.3); block(CX0,CX1,CZ0,CZ1,0,.4,m.slab); block(WX1,WX1+BD,BAYW[0],BAYW[1],0,E-1,m.slab); block(BAYN[0],BAYN[1],NZ1,NZ1+BD,0,P0+1.4*FL,m.slab);
  const open=(F,a,b,yT,cols,ys,w=1.7,skip=[])=>{ const P=C.grid(cols,ys.filter(y=>y+WH/2<yT-.1)), L=[]; P.forEach(([s,y])=>F.bb(L,s-w/2,s+w/2,y-WH/2,y+WH/2,0,.05,[22,24,26])); skip.forEach(([p,q,u,v])=>F.bb(L,p,q,Math.max(.1,u),Math.min(yT,v),0,.05,[30,32,34])); mesh(L); br(F,a+.02,b-.02,P0,yT,[...C.holes(P,w,WH),...skip]); plinth(F,a,b,skip);
    const S=[]; for(let f=1;P0+f*FL<yT-.2;f++) for(let s=a;s<b-.1;s+=2.4) F.bb(S,s+.03,Math.min(b,s+2.4)-.03,P0+f*FL-.2,P0+f*FL+.05,.05,.22,shade(CON[(f+Math.round(s))%3<0?0:(f+Math.round(Math.abs(s)))%3],.06)); mesh(S); };
  open(face('x',WX1),WZ0,WZ1,E-.2,[...FC.WX[0],...FC.WX[1]],YS,1.7,[[ST[0]-1.2,ST[0]+1.2,P0,E-1],[BAYW[0],BAYW[1],0,99]]); open(face('x',WX1+BD),BAYW[0],BAYW[1],E-1,[],YS,1.7,[[ST[1]-1.2,ST[1]+1.2,P0,E-1.6]]); open(face('z',WZ1),WX0,WX1,E-.2,[...FC.WZ[0],...FC.WZ[1]],YS); open(flip(face('x',WX0)),WZ0,WZ1,E-.2,C.spread(WZ0,WZ1,7),YS,1.5);
  const nT=P0+2*FL+1.1; open(face('z',NZ1),NX0,NX1,nT,[...FC.NZ[0],...FC.NZ[1]],YS,1.7,[[SN[0]-1.2,SN[0]+1.2,P0,99],[BAYN[0],BAYN[1],0,99]]); open(face('z',NZ1+BD),BAYN[0],BAYN[1],P0+1.4*FL,[],YS,1.7,[[SN[1]-1.2,SN[1]+1.2,P0,99]]); open(face('x',NX1),NZ0,NZ1,nT,[...FC.NXs[0],...FC.NXs[1]],YS); open(flip(face('z',NZ0)),NX0,NX1,nT,C.spread(NX0,NX1,7),YS,1.5);
  [[face('x',PX1),PZ0,PZ1],[face('z',PZ1),PX0,PX1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>open(F,a,b,PE-.2,C.spread(a,b,3),[0,1,2,3,4].map(wy)));
  // hollow slabs laid over the north wing, inner cross walls standing on them
  { const L=[],y=P0+2*FL; for(let x=NX0+.6;x<NX1-1.6;x+=1.5) for(const [a,b] of [[NZ0+.6,-14.1],[-13.9,NZ1-.6]]) bb(L,x,x+1.42,y,y+.28,a,b,shade(pick(CON),.12)); [-3,3.4,8.6,14.4].forEach((x,i)=>{ for(let z=NZ0+.6;z<NZ1-1.4;z+=1.3) for(let j=0;j<(i%2?2:3);j++) bb(L,x-.2,x+.2,y+.28+j*.5,y+.76+j*.5,z+.03,z+1.27,shade(pick(BUFF),.14)); }); mesh(L); }
  C.roofframe({...RF.W,part:.0}); C.roofframe({...RF.P,part:.0});
  scaffold(face('z',NZ1+BD),NX0+.5,NX1-.3,P0+2*FL+.6,.4); siteboard(17,4,0);
  { const L=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) for(let k=0;k<3;k++) bb(L,1+i*2.1,2.7+i*2.1,.05+k*.42,.44+k*.42,2+j*1.2,3+j*1.2,shade(pick(BUFF),.16)); mesh(L); }
},
// 3: closed in: west wing and pavilion roofed, north roof half sheeted, end balconies and porches still missing, booth a bare frame
build3(H){ drawAll(H,{s3:1}); },

// destroyed 1: roofs burnt through, buff brick sooty and torn to ragged heights with empty windows, coloured balcony
// fronts still hanging on, the attic booth and its mast thrown down into the court
destroyed1(H){
  const {m,face,bb,mesh,shade,pick,rubble,scorch,trim,at,GEO,add,bg,J,R}=H, K=kit(H), {C,flip}=K, RF=RFS(), BB=C.burn(BUFF).concat([[150,138,116],[138,126,105]]);
  scorch(WX0,WX1+2,WZ0,WZ1); scorch(NX0,NX1,NZ0,NZ1+2); scorch(PX0,PX1,PZ0,PZ1); scorch(CX0-1,CX1+3,CZ0-1,CZ1+1);
  { const V=[]; [[WX0+.7,WX1-.7,WZ0,WZ1-.7],[NX0,NX1-.7,NZ0+.7,NZ1-.7],[PX0+.7,PX1-.7,PZ0+.7,PZ1-.7]].forEach(([a,b,c,d],i)=>{ bb(V,a,b,0,i===1?4.4:i?9.5:7.2,c,d,[30,28,26]); }); mesh(V); }
  const wl=(F,a,b,hf,cols,ys,w=1.7,skip=[])=>{ const P=C.grid(cols,ys), hs=[...C.holes(P,w,WH),...skip], top=C.brokenwall(F,a,b,hf,{cols:BB,holes:hs,t:.6,rough:1.1}), L=[],Q=[]; P.forEach(([s,y],i)=>{ if(top(s)<y+.4) return; [-1,1].forEach(k=>F.bb(L,s+k*(w/2)-.07,s+k*(w/2)+.07,y-WH/2,Math.min(top(s),y+WH/2),.02,.2,shade([150,146,136],.12))); F.bb(L,s-w/2-.1,s+w/2+.1,y-WH/2-.12,y-WH/2+.04,.02,.28,shade([134,130,122],.1)); if(i%3) F.bb(L,s-.05,s+.05,y-WH/2,y+.2,.02,.14,shade([140,136,126],.1)); if(top(s)>y+1.4) F.bb(Q,s-w/2,s+w/2,y+WH/2,y+WH/2+.5,.14,.2,[40,37,34]); }); if(L.length) mesh(L); if(Q.length) mesh(Q); };
  const sw=s=>Math.sin(s*.7)*1.0+Math.sin(s*.23)*1.8;
  wl(face('x',WX1),WZ0,WZ1,s=>10.8+sw(s)-(s>2&&s<8?4.5:0),[...FC.WX[0],...FC.WX[1]],YS); wl(face('z',WZ1),WX0,WX1,s=>12.4+Math.sin(s*.9),[...FC.WZ[0],...FC.WZ[1]],YS); wl(flip(face('x',WX0)),WZ0,WZ1,s=>11+sw(s),C.spread(WZ0,WZ1,7),YS,1.5);
  wl(face('z',NZ1),NX0,NX1,s=>7.4+sw(s),[...FC.NZ[0],...FC.NZ[1]],YS); wl(face('x',NX1),NZ0,NZ1,s=>10.6+Math.sin(s*.8)*1.6,[...FC.NXs[0],...FC.NXs[1]],YS); wl(flip(face('z',NZ0)),NX0,NX1,s=>8.6+sw(s),C.spread(NX0,NX1,7),YS,1.5);
  wl(face('x',WX1+BD),BAYW[0],BAYW[1],s=>8+Math.sin(s*2)*1.4,[],YS,1.7,[[ST[1]-1.1,ST[1]+1.1,0,6.8]]); wl(face('z',NZ1+BD),BAYN[0],BAYN[1],s=>6.2+Math.sin(s*2)*1.4,[],YS,1.7,[[SN[1]-1.1,SN[1]+1.1,0,5]]);
  { const S=[]; [[face('z',BAYW[1]),WX1,WX1+BD,7],[face('x',BAYN[1]),NZ1,NZ1+BD,5.6]].forEach(([F,a,b,h])=>C.brokenwall(F,a,b,()=>h,{cols:BB,t:.5})); }
  [[face('x',PX1),PZ0,PZ1],[face('z',PZ1),PX0,PX1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b],i)=>wl(F,a,b,s=>15.2+sw(s)*.6-(i<1?1.2:0),C.spread(a,b,3),[0,1,2,3,4].map(wy)));
  C.brokenroof({...RF.W,y:E-1.5,keep:.42}); C.brokenroof({...RF.P,y:PE-1.6,keep:.34});
  // balconies that still hang on, their fronts sooty
  const bc=BC.map(q=>q.map(v=>v*.6+14)); [[face('z',WZ1),-14,[1,2]],[face('x',WX1),.1,[1,2]],[face('x',WX1),17.9,[1,2]],[face('x',NX1),-14,[1,2]]].forEach(([F,s,fs],i)=>C.balconies(F,[s],fs.map(f=>P0+f*FL),{w:3,d:1.25,cols:[bc[i],bc[(i+3)%6]],glazed:0})); { const L=[]; [[face('z',WZ1),-14],[face('x',WX1),.1],[face('x',WX1),17.9],[face('x',NX1),-14]].forEach(([F,s])=>[1,2].forEach(f=>[-1.2,1.2].forEach(k=>F.bb(L,s+k-.12,s+k+.12,P0+f*FL-.36,P0+f*FL-.1,-.4,1.0,[96,92,86])))); mesh(L); }
  // booth and mast across the court
  { const g=H.group(-3.6,1.5,-3.2); g.rotation.set(.2,.7,1.15); const L=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) for(let e=0;e<2;e++) L.push([at(GEO(.96,.46,.2),e?0:-1.5+i,-1.2+j*.5,e?0:1.9),shade(pick(BB),.2)]); L.push([GEO(3.8,3,3.7),[96,90,82]],[at(GEO(4.6,.3,4.6),0,1.7,0),[92,98,100]]); add(H.merge(L),m.any,0,0,0,g); const M=[]; lat(H,M,[-1,1.0,-.5],[6.4,.5,3.2],.4,[84,88,90]); mesh(M); }
  { const P=[]; [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>C.brokenwall(F,a,b,s=>1.6+Math.max(0,Math.sin(s*1.3))*1.6,{cols:BB,t:.5,rough:.6})); [CZ0+.6,CZ1-.6].forEach(z=>bb(P,CX1+3.3,CX1+3.6,0,3,z-.15,z+.15,[44,70,52])); mesh(P); C.sheetfall(CX0,CX1,CZ0,CZ1,12,C.GREEN,1.0); }
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,8.4,120,{ember:.08}); rubble(NX0+.5,NX1-.5,NZ0+.5,NZ1-.5,7.4,260,{ember:.08,cols:[...BB,[70,66,62],[90,84,76]]}); C.sheetfall(NX0+3,NX1-1,NZ1+1,-3,16,ROOFG,.3); rubble(CX0,CX1,CZ0,CZ1,1.4,40);
  { const L=[]; for(let i=0;i<9;i++){ const x=-5+i*2.9; L.push([bg([x,4.6+J(1),NZ0+1.2],[x+J(2.4),7.6+J(1),-13+J(2)],.13,.13,4),[42,37,33]]); } mesh(L); }
  trim(face('x',NX1),NZ0+1,NZ0+5.0,8.6,.3); trim(face('z',WZ1),WX0+1,WX0+5,11.6,.3);
},
// destroyed 2: low heaps on the L of the wings, buff brick stubs, the booth and mast, one stair flight
destroyed2(H){
  const {m,face,bb,mesh,shade,pick,scorch,at,GEO,add,R,J}=H, K=kit(H), {C,flip}=K, BB=C.burn(BUFF).concat([[140,128,106]]);
  scorch(WX0,WX1+2,WZ0,WZ1); scorch(NX0,NX1,NZ0,NZ1+2); scorch(PX0,PX1,PZ0,PZ1); scorch(CX0-1,CX1+1,CZ0-1,CZ1+1);
  const b=(F,s0,s1,f)=>C.brokenwall(F,s0,s1,f,{cols:BB,t:.6,rough:.8});
  b(face('x',WX1),WZ0,WZ1,s=>1.2+Math.max(0,Math.sin(s*.4))*2.4); b(face('z',NZ1),NX0,NX1,s=>1+Math.max(0,Math.sin(s*.5+1))*2.2); b(face('x',PX1),PZ0,PZ1,s=>3+Math.sin(s)); b(face('z',PZ1),PX0,PX1,s=>2.8+Math.sin(s*1.3)*.9); b(flip(face('x',WX0)),PZ0,WZ1,s=>1.6+Math.sin(s*.6)); b(flip(face('z',NZ0)),PX0,NX1,s=>1.6+Math.sin(s*.5)); b(face('z',WZ1),WX0,WX1,s=>1.8+Math.sin(s)*.8); b(face('x',NX1),NZ0,NZ1,s=>1.7+Math.sin(s*.9)*.8);
  const hc=[...BB,[150,146,138],[120,112,98]]; heap(H,WX0,WX1,WZ0,WZ1,2.4,220,{cols:hc}); heap(H,NX0,NX1,NZ0,NZ1,2.4,220,{cols:hc}); heap(H,PX0,PX1,PZ0,PZ1,3.2,130,{cols:hc}); heap(H,CX0,CX1,CZ0,CZ1,1.1,50,{cols:hc});
  C.sheetfall(WX0,WX1,WZ0,WZ1,14,ROOFG,1.6); C.sheetfall(NX0,NX1,NZ0,NZ1,14,ROOFG,1.6); C.sheetfall(CX0,CX1,CZ0,CZ1,8,C.GREEN,.8);
  { const L=[]; for(let i=0;i<16;i++) L.push([at(GEO(1.2+R(),.1,.9),(i%2?-6+R()*4:R()*18),.25+R()*.4,(i%2?R()*18:-6+R()*3),J(.4),R()*3,J(.4)),shade(pick(BC).map(v=>v*.62+12),.2)]); lat(H,L,[-6.5,.5,-2.5],[1.5,.4,1.6],.4,[74,78,80]); mesh(L); }
  { const L=[],z0=WB[0]+.7,z1=WB[1]-.7; for(let k=0;k<14;k++){ const t=k/14; bb(L,WX1-1.5,WX1-.3,.25+t*2.9,.37+t*2.9,z0+(z1-z0)*t,z0+(z1-z0)*(t+1/14),[150,148,144]); } L.push([H.bg([WX1-.25,.2,z0],[WX1-.25,3.1,z1],.09,.09,4),[110,108,104]]); mesh(L); }
},
}); 
// square lattice mast between two points
function lat(H,L,a,b,w,q){ const {bg}=H,n=Math.max(3,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1],b[2]-a[2])/.9)),P=(t,i,j)=>{ const v=b[1]-a[1]>2; return v?[a[0]+(b[0]-a[0])*t+i*w,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t+j*w]:[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+i*w,a[2]+(b[2]-a[2])*t+j*w]; }; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j],k,A)=>{ L.push([bg(P(0,i,j),P(1,i,j),.06,.06,4),q]); const [i2,j2]=A[(k+1)%4]; for(let s=0;s<n;s++) L.push([bg(P(s/n,s%2?i:i2,s%2?j:j2),P((s+1)/n,s%2?i2:i,s%2?j2:j),.035,.035,4),q]); }); }

// the finished house; o.s3 = construction stage 3
function drawAll(H,o){
  const {m,face,block,bb,shade,pick,mesh,trim,at,GEO,add,THREE,bg}=H, K=kit(H), {C,flip,br,plinth,aerial,vent,hedge}=K, RF=RFS(), s3=o.s3;
  cores(H); slab(H); walls(H,K,o);
  C.seamroof({...RF.W,snow:'rail'}); C.seamroof({...RF.P,snow:'rail'}); if(s3) C.roofframe({...RF.N,part:.45}); else C.seamroof({...RF.N,snow:'rail'});
  // attic windows where the US house has dormers and solar panels
  [-2.6,13.4].forEach(z=>C.dormer(RF.W,'x+',z,{t:.3,w:1.5,h:1.35})); if(!s3) [0,9.8].forEach(x=>C.dormer(RF.N,'z+',x,{t:.3,w:1.5,h:1.35}));
  // ---------- attic booth on the pavilion with the house's big aerial mast ----------
  { const cx=(PX0+PX1)/2,cz=(PZ0+PZ1)/2,h=CU/2; if(s3){ const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b])=>bb(L,cx+a*h-.12,cx+a*h+.12,BT0,BT1,cz+b*h-.12,cz+b*h+.12,C.WOOD[0])); mesh(L); C.roofframe({x0:cx-h,x1:cx+h,z0:cz-h,z1:cz+h,y:BT1,h:BTR,over:.4,s:.6}); }
    else { block(cx-h,cx+h,cz-h,cz+h,BT0-1,BT1,m.slab); [[face('x',cx+h),cz],[face('z',cz+h),cx],[flip(face('x',cx-h)),cz],[flip(face('z',cz-h)),cx]].forEach(([F,c])=>{ const P=[[c-.9,BT1-1.05],[c+.9,BT1-1.05]]; C.windows(F,P,1.1,1.1,{style:'plain',nx:2,k:.7}); br(F,c-h,c+h,BT0-.8,BT1,C.holes(P,1.1,1.1),{len:.9}); });
      C.seamroof({x0:cx-h,x1:cx+h,z0:cz-h,z1:cz+h,y:BT1,h:BTR,over:.4,cols:ROOFG,s:.7,tw:.7,th:1.6,snow:0});
      const L=[],y0=BT1+BTR-.3; lat(H,L,[cx,y0,cz],[cx,MAST-1.6,cz],.3,[196,70,52]); L.push([bg([cx,MAST-1.7,cz],[cx,MAST,cz],.07,.05,5),[90,96,100]]); [[.45,2.6],[.68,2.1],[.92,1.6]].forEach(([t,l],k)=>{ const y=y0+(MAST-1.6-y0)*t; for(const e of [0,1]){ L.push([at(GEO(e?.07:l,.07,e?l:.07),cx,y+e*.25,cz),[176,180,180]]); for(let i=-3;i<=3;i++) L.push([at(GEO(e?.9-k*.14:.05,.05,e?.05:.9-k*.14),cx+(e?0:i*l/6.4),y+e*.25,cz+(e?i*l/6.4:0)),[176,180,180]]); } });
      [[-4.6,-4.6],[4.6,-4.6],[4.6,4.6],[-4.6,4.6]].forEach(([a,b])=>L.push([bg([cx,MAST-3,cz],[cx+a,PE+PH*.24,cz+b],.03,.03,4),[90,96,100]])); mesh(L); add(new THREE.SphereGeometry(.2,6,4),m.lamp,cx,MAST+.05,cz); } }
  // ---------- brick vents and aerials along the ridges ----------
  if(!s3){ const L=[],y=E+RH; [[-14,1.6],[-14,9.4],[1.6,-14],[8.6,-14]].forEach(([x,z])=>vent(L,x,y-.7,z)); [[-14,-1.4,3.2,1],[-14,5.6,2.6,0],[-14,12.4,3,1],[-15.6,-4,2.4,0],[-2.6,-14,3,0],[5.2,-14,2.6,1],[12.4,-14,3.2,0]].forEach(([x,z,h,t])=>aerial(L,x,y-(Math.abs(x+14)>1&&x<-9?.7:.1),z,h,t)); mesh(L); C.satdish(face('x',NX1),[[-16.1,P0+3*FL+.4]]); C.satdish(face('z',WZ1),[[-11.7,P0+2*FL+.4]]); }
  // ---------- clubhouse: brick piers and tall glass, green metal hip roof, sign, green trellis on the sunny side ----------
  { const x0=CX0,x1=CX1,z0=CZ0,z1=CZ1,ch=CH; block(x0,x1,z0,z1,0,ch,m.slab); const FX=face('x',x1),FZ=face('z',z1),BX=flip(face('x',x0)),BZ=flip(face('z',z0)),L=[];
    [[FX,z0,z1],[FZ,x0,x1]].forEach(([F,a,b],j)=>{ const n=3,w=(b-a)/n,hs=[]; for(let i=0;i<n;i++){ const p=a+i*w+.5,q=a+(i+1)*w-.5; hs.push([p,q,.6,3.75]); if(s3) F.bx(p,q,.6,3.75,0,.06,m.black); else H.glaze(F,p,q,.6,3.7,3,2,{warm:.22,fr:0}); F.bb(L,p-.08,q+.08,3.68,3.86,0,.26,W); F.bb(L,p-.08,q+.08,.45,.62,0,.34,W); [p,q,(p+q)/2].forEach(s=>F.bb(L,s-.06,s+.06,.6,3.7,0,.24,W)); } br(F,a,b,.05,ch-.2,hs); if(!s3&&!j) C.hsign(F,(a+b)/2,4.5,'КЛУБ',{size:.72,bg:[46,104,72],pad:.7}); });
    [[BX,z0,z1],[BZ,x0,x1]].forEach(([F,a,b])=>{ const P=C.grid([a+(b-a)*.28,a+(b-a)*.72],[2.5]); C.windows(F,P,1.6,1.7,{style:'plain',nx:3,k:.8}); br(F,a,b,.05,ch-.2,C.holes(P,1.6,1.7)); }); mesh(L);
    if(s3) C.roofframe({...RF.C,cols:C.GREEN}); else C.seamroof({...RF.C,cols:C.GREEN,s:.8});
    if(!s3){ const P=[],V=[]; [z0+.6,(z0+z1)/2,z1-.6].forEach(z=>bb(P,x1+3.3,x1+3.6,0,3.3,z-.15,z+.15,pick(GRNL))); bb(P,x1+3.2,x1+3.7,3.3,3.55,z0,z1,GRN); for(let i=0;i<9;i++) bb(P,x1,x1+4.0,3.55,3.75,z0+.4+i*(z1-z0-.8)/8-.07,z0+.4+i*(z1-z0-.8)/8+.07,shade(pick(GRNL),.1)); for(let i=0;i<14;i++) if(i!==6&&i!==7) bb(P,x1+3.4,x1+3.5,.1,1.1,z0+.8+i*(z1-z0-1.6)/13-.05,z0+.8+i*(z1-z0-1.6)/13+.05,shade(pick(GRNL),.1)); bb(P,x1+3.38,x1+3.52,1.05,1.17,z0+.6,z1-.6,GRN); mesh(P);
      for(let i=0;i<34;i++){ const s=.3+H.R()*.25; V.push([at(GEO(s,s,s),x1+3.45+(H.R()-.5)*.5,.6+H.R()*3.1,z0+.6+Math.floor(H.R()*3)*(z1-z0-1.2)/2+(H.R()-.5)*.6,H.R()*3,H.R()*3,0),shade([70,120,48],.5)]); } mesh(V,m.leaf); const Q=[]; for(let i=0;i<5;i++) for(let j=0;j<7;j++) bb(Q,x1+.2+i*.75+.03,x1+.2+(i+1)*.75-.03,0,.08,z0+.2+j*(z1-z0-.4)/7+.03,z0+.2+(j+1)*(z1-z0-.4)/7-.03,shade([186,184,176],.12)); mesh(Q); } }
  if(s3){ H.scaffold(face('x',NX1),NZ0+.4,NZ1-.4,E-1.5,.4); H.siteboard(17,4,0); return; }
  // ---------- court: paths, hedges and allotment beds as in the US court ----------
  { const L=[],G=[]; for(let i=0;i<8;i++) bb(L,WX1+BD+3.2+i*1.0+.04,WX1+BD+3.2+(i+1)*1.0-.04,0,.06,(BAYW[0]+BAYW[1])/2-.7,(BAYW[0]+BAYW[1])/2+.7,shade([196,192,182],.08));
    for(let i=0;i<13;i++) bb(L,(BAYN[0]+BAYN[1])/2+.8,(BAYN[0]+BAYN[1])/2+2.2,0,.06,NZ1+BD+.4+i*1.0+.04,NZ1+BD+.4+(i+1)*1.0-.04,shade([196,192,182],.08));
    // raised timber beds with green rows
    [[-1.5,-2.5],[3,-2.5],[-1.5,1.6],[3,1.6]].forEach(([x,z])=>{ bb(L,x-1.8,x+1.8,0,.5,z-1.1,z+1.1,shade([150,108,70],.15)); bb(L,x-1.6,x+1.6,.5,.56,z-.9,z+.9,[84,64,46]); for(let r=0;r<3;r++) for(let k=0;k<6;k++){ const s=.3+H.R()*.2; G.push([at(GEO(s,s,s),x-1.35+k*.54,.7,z-.6+r*.6,H.R()*3,H.R()*3,0),shade(r===1?[96,140,56]:[70,122,48],.4)]); } });
    mesh(L); mesh(G,m.leaf); }
  hedge(WX1+.3,WX1+1.2,WZ0+.6,WB[0]-.4); hedge(WX1+.3,WX1+1.2,WB[1]+.4,BAYW[0]-.3); hedge(WX1+BD+.3,WX1+BD+1.0,BAYW[1]+.2,WZ1-.3);
  hedge(NX0+.6,NB[0]-.4,NZ1+.3,NZ1+1.2); hedge(NB[1]+.4,BAYN[0]-.3,NZ1+.3,NZ1+1.2); hedge(BAYN[1]+.3,NX1-.4,NZ1+.3,NZ1+1.2);
}
}
