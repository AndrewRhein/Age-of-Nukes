// Israeli market street (il-shop-mainstreet), 4 × 4 tiles: the counterpart of the Main Street Block on the same plan.
// Kept: a corner block of side-by-side shops, each its own height and colour, big display windows under striped awnings, letter boards over them,
// the square clock tower on the corner house, the low stock rooms behind.
// Israeli: an open market. Stalls heaped with fruit and vegetables under the awnings, a pointed gateway with the big board שוק (market), a corner café in golden
// stone with green shutters, a white Bauhaus house with rounded balconies, painted houses, one red tile roof, a steel-roofed market hall, water heaters on every flat roof.
{
const GF=5.4, UF=4.3;                                     // ground floor and upper floor heights
const XF=12, ZF=16, X0=-20, Z0=-16;                       // street fronts (+X, +Z) and back edges
const CORAL=[[214,132,102],[204,121,92],[222,142,112],[196,112,84]], YEL1=[[232,190,104],[224,180,94],[238,200,118],[216,172,88]], SAGE=[[164,184,142],[155,175,133],[173,193,152],[146,166,126]], CR=[244,236,216];
const TURQ=[52,150,138], GRN=[44,96,70], BG={teal:[18,78,90],red:[150,48,38],green:[38,92,58],brown:[112,68,40]};
// houses: box, floors, wall top, wall, sign, awning stripes, windows
const BLD={
  A:{x0:-4,x1:XF,z0:7,z1:ZF,fl:3,top:GF+2*UF+.9,wall:'stone',sign:'קפה',bg:BG.brown,aw:[[176,52,40],CR],face:'xz',shut:GRN,balc:1},
  B:{x0:3,x1:XF,z0:-1,z1:7,fl:2,top:GF+UF+.9,wall:CORAL,sign:null,aw:[[230,150,44],CR],face:'x',shut:TURQ,gate:1},
  b:{x0:-4,x1:3,z0:-1,z1:7,fl:1,top:GF+.5,wall:CORAL,face:''},
  C:{x0:-4,x1:XF,z0:-9,z1:-1,fl:3,top:GF+2*UF+.9,wall:'white',sign:'מאפייה',bg:BG.teal,aw:[[40,126,104],CR],face:'x',rib:1},
  D:{x0:2,x1:XF,z0:Z0,z1:-9,fl:2,top:GF+UF+.4,wall:YEL1,sign:'פרחים',bg:BG.red,aw:[[196,62,96],CR],face:'x',shut:GRN,rail:1,roof:{h:2.7,kind:'hip',ax:'x',mat:'tile',band:1,over:.45}},
  d:{x0:-4,x1:2,z0:Z0,z1:-9,fl:1,top:GF+.3,wall:YEL1,face:''},
  E:{x0:-12,x1:-4,z0:6,z1:ZF,fl:2,top:GF+UF+.9,wall:SAGE,sign:'תבלינים',bg:BG.red,aw:[[226,168,48],CR],face:'z',shut:[232,226,206],rail:1},
  e:{x0:-12,x1:-4,z0:-2,z1:6,fl:1,top:GF+.7,wall:SAGE,face:''},
  F:{x0:X0,x1:-12,z0:-2,z1:ZF,fl:1,top:GF+1.7,wall:'sand',sign:'ירקות',bg:BG.green,aw:[[62,132,66],CR],face:'z',hall:1,roof:{h:2.3,kind:'gable',ax:'z',cols:null,gable:'render',band:1,over:.4}},
  G:{x0:X0,x1:-4,z0:Z0,z1:-2,fl:1,top:GF+.6,wall:'sand',face:''}};
const IDS='AbBCdDeEFG', TX0=7.6, TX1=XF, TZ0=11.6, TZ1=ZF, TY0=BLD.A.top, TY1=29.0, TB=32.0, TR=36.8, TC=[(TX0+TX1)/2,(TZ0+TZ1)/2];   // clock tower: shaft top, belfry top, roof peak
const LT=[255,226,160], WOODQ=[[178,132,82],[164,118,70],[192,148,96]], FRUIT=[[236,140,36],[206,52,38],[104,150,52],[240,204,70],[96,46,92],[168,190,72],[222,96,52],[70,116,48]];

const tools=H=>{ const {m,R,PI,THREE,bb,bg,at,cy,GEO,add,shade,pick,mesh,face,block,bx,glaze,trim}=H, C=IL(H), L=[],Q=[], fl=C.flip, GB=C.BLOCK.map(q=>C.K(q,1.45));
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  const pal=b=>Array.isArray(b.wall)?b.wall:b.wall==='stone'?C.JER:b.wall==='white'?C.WHITEB:C.SAND;
  const rf=(b,dy=0)=>{ const o={x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.top+dy,s:.75,fine:.85}; return b.roof?{...o,...b.roof,...(b.roof.mat?{}:{cols:C.STEELB,gcols:C.SAND})}:{kind:'flat',...o,over:.08,p:.75,bh:.34,t:1.7,cols:b.wall==='stone'?C.JERP:b.wall==='white'?C.WHITEB:pal(b).map(q=>C.K(q,1.08)),band:b.face?1:0}; };
  const wall=(F,b,s0,s1,y0,y1,o={})=>b.raw?C.wall(F,s0,s1,y0,y1,GB,{len:.95,h:.46,d1:.06,gap:.05,...o}):C.wall(F,s0,s1,y0,y1,b.wall,{k:b.wall==='stone'?.82:.85,...o});
  const awning=(F,s0,s1,y,d,[q,q2])=>C.awning(F,s0,s1,y,{d,q,q2,drop:.95});
  // sloping stall in front of a shop: three steps of crates full of produce
  const stall=(F,s0,s1,seed=0,{d0=.35,steps=3}={})=>{ const n=Math.max(2,Math.round((s1-s0)/.82)),e=(s1-s0)/n; for(let j=0;j<steps;j++){ const y=1.25-j*.36,d=d0+j*.55; for(let i=0;i<n;i++) F.bb(L,s0+i*e+.01,s0+(i+1)*e-.01,0,y-.2,d,d+.53,shade(C.K(WOODQ[1],.8),.1)); for(let i=0;i<n;i++){ const a=s0+i*e+.03,b=a+e-.06,q=FRUIT[(i*3+j*5+seed)%FRUIT.length]; F.bb(L,a,b,y-.2,y,d,d+.54,shade(pick(WOODQ),.12)); for(let k=0;k<3;k++) for(let v=0;v<2;v++) F.bb(Q,a+.05+k*(b-a-.1)/3+.01,a+.05+(k+1)*(b-a-.1)/3-.01,y,y+.12+R()*.13,d+.05+v*.23,d+.25+v*.23,shade(q,.22)); } } };
  // a shop front: piers, display glass with a door, stall on one side, awning, letter board
  const shop=(F,s0,s1,b,{door=null,boards=0,sd=0,sign=1}={})=>{ const c=door??(s0+s1)/2,k=b.shut||[70,84,80],w=pal(b); F.bx(s0+.5,s1-.5,0,4.2,-.2,.02,m.black); [s0+.36,s1-.36].forEach(s=>{ for(let y=0;y<4.2;y+=.7) F.bb(L,s-.34,s+.34,y+.015,Math.min(4.2,y+.7)-.015,0,.34,shade(b.wall==='stone'?pick(w):C.K(w[2],1.04),.07)); }); wall(F,b,s0,s1,4.15,GF+.1);
    if(boards){ for(let s=s0+.75;s<s1-.8;s+=1.2) F.bb(L,s,Math.min(s1-.7,s+1.16),.1,4.0,.05,.16,shade([206,172,118],.16)); return; }
    [[s0+.72,c-.85],[c+.85,s1-.72]].forEach(([p,q],i)=>{ if(q-p<.8) return; const n=Math.max(1,Math.round((q-p)/1.3)); glaze(F,p,q,.6,3.3,n,1,{warm:.45,fr:0}); F.bb(L,p,q,.02,.6,0,.2,shade(w[1],.08)); for(let j=0;j<=n;j++) F.bb(L,p+(q-p)*j/n-.06,p+(q-p)*j/n+.06,.6,4.05,0,.2,shade(k,.06)); if(q-p>1.6) stall(F,p+.05,q-.05,sd+i*2); });
    F.bb(L,c-.66,c+.66,0,2.75,-.02,.1,shade(k,.08)); F.bb(Q,c-.42,c+.42,1.1,2.45,.1,.15,[236,206,150]); F.bb(L,s0+.7,s1-.7,3.3,3.5,0,.24,shade(k,.06)); glaze(F,s0+.75,s1-.75,3.5,4.05,Math.max(3,Math.round((s1-s0)/.95)),1,{warm:.2,fr:0});
    awning(F,s0+.55,s1-.55,4.15,2.15,b.aw); if(b.rib&&sign) F.bx(s0+1.0,s1-1.0,4.2,6.12,0,1.0,m.slab); if(sign&&b.sign) C.hsign(b.rib?C.off(F,.98):F,(s0+s1)/2,b.rib?5.1:5.25,b.sign,{size:Math.min(1.02,(s1-s0-1.5)/C.textw(b.sign,1)),bg:b.bg,frame:CR,pad:.5}); };
  // the gateway of the market: a wide pointed arch in stone, stalls and lamps inside
  const gate=(F,s0,s1,b,{boards=0,cols=C.JER,ring}={})=>{ const c=(s0+s1)/2,P=[[c,0]],h=C.archholes(P,4.4,5.2); C.wall(F,s0,s1,0,GF+.5,'stone',{k:.8,holes:h,cols}); C.archwins(F,P,4.4,5.2,{style:'point',glass:0,sill:0,cols,rw:.5,rd:.5,...(ring?{ring}:{})}); if(boards) return; for(let i=0;i<5;i++){ const s=c-1.6+i*.8; F.bb(Q,s-.09,s+.09,3.0-Math.abs(i-2)*-.14,3.2+Math.abs(i-2)*.14,.1,.3,LT); } F.bb(Q,c-1.9,c+1.9,.1,2.3,.05,.08,[112,78,44]); [[-2.05,-.75],[.75,2.05]].forEach(([p,q],i)=>stall(F,c+p,c+q,i*4+1,{d0:.1,steps:3})); };
  const wins=(b,s0,s1)=>{ const n=Math.max(2,Math.round((s1-s0-.8)/2.95)),S=C.spread(s0+.45,s1-.45,n),P=[]; for(let f=0;f<b.fl-1;f++) S.forEach(s=>P.push([s,GF+f*UF+2.5])); return P; };
  // upper floors: shuttered windows, iron balconies; the white house has rounded ribbon balconies
  const upper=(F,s0,s1,b,{glass=1}={})=>{ if(b.fl<2) return wall(F,b,s0,s1,GF+.1,b.top); if(b.rib){ const hs=[]; for(let f=0;f<b.fl-1;f++){ const y=GF+f*UF+1.0; hs.push(glass?C.ribbon(F,s0+.7,s1-.7,y,{d:1.25,h:1.0,r:1.0,glass:2.5,canopy:f===b.fl-2?1:0}):[s0+1,s1-1,y,y+2.5]); if(!glass) F.bx(s0+1,s1-1,y,y+2.5,-.1,.03,m.black); } wall(F,b,s0,s1,GF+.1,b.top,{holes:hs}); return; }
    const P=wins(b,s0,s1),w=1.1,h=2.3; wall(F,b,s0,s1,GF+.1,b.top,{holes:C.holes(P,w,h)}); if(glass) C.windows(F,P,w,h,{style:b.wall==='stone'?'stone':'plain',k:.75,shut:b.shut,warm:.2}); else C.holes(P,w,h).forEach(([p,q,u,v])=>F.bx(p,q,u,v,-.1,.03,m.black)); if(!glass) return;
    if(b.balc||b.rail){ const y=GF+(b.balc?UF:0)+1.05,a=s0+.5,e=s1-.5-(b.balc&&F.ax==='x'?0:0); for(let i=0;i<Math.round((e-a)/1.2);i++){ const n=Math.round((e-a)/1.2),t=(e-a)/n; F.bb(L,a+i*t+.01,a+(i+1)*t-.01,y,y+.2,0,.95,shade(pick(C.JERP),.07)); } C.ironrail(F,a,e,y+.2,{h:.85,d:.88,q:b.rail?C.K(b.shut,.85):[52,62,58],step:.36}); } if(b.wall==='stone') C.stringcourse(F,s0,s1,GF+.55,{h:.24,d:.3}); };
  const plain=(F,s0,s1,b,{doors=[],ws=[]}={})=>{ const dh=doors.map(s=>[s-.75,s+.75,0,2.7]); wall(F,b,s0,s1,.05,b.top,{holes:[...dh,...C.holes(ws,1.2,1.7)]}); if(b.raw){ C.holes(ws,1.2,1.7).concat(dh).forEach(([p,q,u,v])=>F.bx(p,q,u,v,-.1,.02,m.black)); return; } doors.forEach(s=>C.doors(F,s,1.3,2.5,{q:[92,112,100],n:1,glassy:0})); if(ws.length) C.windows(F,ws,1.2,1.7,{style:'plain',k:.8}); };
  const board=()=>{ const F=face('x',XF),y0=BLD.B.top; bx(XF-.6,XF-.02,y0-.2,y0+4.0,-.35,6.35,m.slab); C.wall(F,-.35,6.35,y0-.1,y0+4.0,CORAL,{k:.8}); C.wall(fl(face('x',XF-.6)),-.35,6.35,y0-.1,y0+4.0,CORAL,{k:.8}); [face('z',6.35),fl(face('z',-.35))].forEach(f=>C.wall(f,XF-.6,XF,y0-.1,y0+4.0,CORAL,{k:.8})); C.hsign(F,3,y0+1.95,'שוק',{size:1.72,bg:BG.teal,frame:CR,pad:.42}); };
  const houses=({fronts=1,roof=1,raw='',glass=1,half={}}={})=>{ for(const id of IDS){ const b={...BLD[id],raw:raw.includes(id)},X=face('x',b.x1),Z=face('z',b.z1),N=fl(face('z',b.z0)),B=fl(face('x',b.x0)); block(b.x0,b.x1,b.z0,b.z1,0,b.top,m.slab);
      if(b.face.includes('x')){ b.gate?gate(X,b.z0,b.z1,b,{boards:!fronts}):shop(X,b.z0,b.z1,b,{door:id==='A'?b.z1-2.7:null,boards:!fronts,sd:'ACD'.indexOf(id)*3}); if(b.gate&&fronts){ [[b.z0+.2,b.z0+1.7],[b.z1-1.7,b.z1-.2]].forEach(([p,q])=>awning(X,p,q,4.15,1.9,b.aw)); } upper(X,b.z0,b.z1,b,{glass}); } else plain(X,b.z0,b.z1,b,{doors:id==='G'?[-12]:[],ws:id==='G'?[[-6,3.2]]:[]});
      if(b.face.includes('z')){ shop(Z,b.x0,b.x1,b,{door:id==='A'?b.x1-2.7:null,boards:!fronts,sd:'AEF'.indexOf(id)*2+4}); upper(Z,b.x0,b.x1,b,{glass}); } else plain(Z,b.x0,b.x1,b);
      plain(N,b.x0,b.x1,b,{ws:id==='D'?[[4.5,7.8],[9.2,7.8],[4.5,3],[9.2,3]]:id==='G'?[-17,-12,-7].map(s=>[s,3.2]):[]}); plain(B,b.z0,b.z1,b,{doors:id==='F'||id==='G'?[b.z0+3]:[],ws:id==='F'?[[5,3.6],[9,3.6],[13,3.6]]:id==='G'?[[-8.5,3.2],[-5,3.2]]:[]});
      if(!roof) continue; if(half[id]!==undefined){ C.roofframe({...rf(b),part:half[id],prop:.3,step:1.4}); continue; } const y=C.seamroof(rf(b)).top; if(!fronts) continue;
      if(id==='A'){ C.solar(4.6,11.5,y,{n:3,k:1.35}); C.solar(.4,11.5,y,{n:3,k:1.35}); C.aerials(-2.9,9.6,y,{n:2,h:3}); }
      if(id==='B'){ C.solar(7.6,3,y,{n:2,k:1.3}); C.coolers(4.4,3,y,{n:3,k:1.2}); } if(id==='C'){ C.solar(8.6,-5,y,{n:3,k:1.3}); C.solar(4.2,-5,y,{n:3,k:1.3}); C.coolers(-1.6,-5,y,{n:3,k:1.25}); }
      if(id==='E'){ C.solar(-8,11.6,y,{n:3,k:1.35,ax:'x'}); C.coolers(-8.4,7.6,y,{n:3,ax:'x',k:1.2}); } if(id==='b') C.coolers(-.8,3,y,{n:3,k:1.2}); if(id==='e') C.solar(-8,1.6,y,{n:3,k:1.25,ax:'x'});
      if(id==='G'){ C.solar(-7.2,-9,y,{n:4,k:1.4}); C.solar(-11.4,-9,y,{n:4,k:1.4}); for(let i=0;i<4;i++){ bb(L,-17.8,-15.2,y,y+.4,-14.2+i*2.9,-12+i*2.9,shade(C.WHITEB[1],.06)); for(let k=0;k<3;k++) bb(Q,-17.65+k*.8,-16.93+k*.8,y+.4,y+.48,-14.05+i*2.9,-12.15+i*2.9,shade([176,206,206],.1)); } } if(id==='d') C.coolers(-1,-12.6,y,{n:2,k:1.2}); }
    if(fronts) board(); };
  const dial=(F,c,yc,k=1)=>{ const d=F.sg===-1?-1:1,dr=(F.ax==='x'?-1:1)*d,fc=(r,h,o)=>F.ax==='x'?at(cy(r,r,h,28),F.p+d*o,yc,c,0,0,PI/2):at(cy(r,r,h,28),c,yc,F.p+d*o,PI/2,0,0); L.push([fc(1.55,.14,.24),C.K(C.JERP[1],k)],[fc(1.36,.1,.3),C.K([50,60,56],k)]); Q.push([fc(1.24,.1,.34),C.K([250,244,226],k)]); for(let i=0;i<12;i++){ const t=i/12*2*PI,s=c+Math.sin(t)*1.0,y=yc+Math.cos(t)*1.0; F.bb(L,s-.08,s+.08,y-.08,y+.08,.38,.44,[30,30,32]); } F.bar(L,[c,yc],[c,yc+.9],.13,.48,[28,28,30]); F.bar(L,[c,yc],[c+dr*.6,yc-.25],.15,.48,[28,28,30]); };
  const cap=(o={})=>({kind:'tent',x:TC[0],z:TC[1],r:2.2*Math.SQRT2,n:4,y:TB+.4,h:TR-TB-.4,mat:'tile',fine:.75,finial:'ball',over:.55,s:.6,band:0,...o});
  // clock tower in golden stone: slit windows, clocks, an open lookout with pointed arches, a red tile cap
  const clock=({upto=1,faces=1,roof=1}={})=>{ const top=TY0+(TY1-TY0)*upto; block(TX0,TX1,TZ0,TZ1,TY0-1,top,m.black); [face('x',TX1),face('z',TZ1),fl(face('z',TZ0)),fl(face('x',TX0))].forEach(F=>{ const [a,e]=F.ax==='x'?[TZ0,TZ1]:[TX0,TX1],c=(a+e)/2,S=[[c,TY0+2.4],[c,TY0+5.9]].filter(p=>p[1]+1.5<top); C.wall(F,a,e,TY0,top,'stone',{k:.78,holes:C.holes(S,.8,2.0)}); C.windows(F,S,.8,2.0,{style:'stone',k:.62,nx:1,roll:0}); if(top>TY0+8) C.stringcourse(F,a-.1,e+.1,TY0+7.75,{h:.32,d:.36}); if(upto<1) return; if(faces) dial(F,c,TY1-2.7); C.stringcourse(F,a-.2,e+.2,TY1-.1,{h:.5,d:.45}); });
    if(upto<1||!roof) return; trim(face('x',TX1),TZ0+.1,TZ1-.1,TY1-.9,.38); trim(face('z',TZ1),TX0+.1,TX1-.1,TY1-.9,.38); bx(TX0+1.3,TX1-1.3,TY1,TB,TZ0+1.3,TZ1-1.3,m.black); [face('x',TX1),face('z',TZ1),fl(face('x',TX0)),fl(face('z',TZ0))].forEach(F=>{ const [a,e]=F.ax==='x'?[TZ0,TZ1]:[TX0,TX1],c=(a+e)/2,F2=C.off(F,-.9); C.arcade(F2,a,e,2,TY1+.1,TB-TY1-.05,{d:.8,pier:.55,ah:TB-TY1-.5,style:'point',back:'dark'}); C.stringcourse(F,a-.2,e+.2,TB+.18,{h:.46,d:.4}); }); bx(TX0+.05,TX1-.05,TB-.05,TB+.4,TZ0+.05,TZ1-.05,m.slab); C.seamroof(cap()); };
  return {C,L,Q,GB,flush,wall,houses,clock,cap,wins,dial,fl,rf,pal,gate,stall}; };

registerBuilding({ id:'il-shop-mainstreet', name:'Israeli Market Street', role:'Storefronts and open market · 4 × 4 tiles', dist:90, ty:13, seed:1151,

build(H){ const T=tools(H),{C}=T; T.houses(); T.clock(); T.flush(); C.bougain(H.face('z',ZF),-12.9,-11.2,0,7.6,{d:.4}); C.planter(12.95,-9.0,{kind:'box',w:.95,h:.7,round:1}); },

// 1: one slab for the block, first concrete columns of the corner house, stone and block courses at the edges, pallets of stone
build1(H){
  const {m,block,siteboard,bb,shade,pick,face}=H, T=tools(H), {C,L}=T, o={len:.95,h:.46,d1:.12,gap:.05}, A=BLD.A;
  block(X0,XF,Z0,ZF,0,.45,m.slab); { const G=[]; C.paving(G,{x0:X0,x1:XF,z0:Z0,z1:ZF},.42,.5,{t:2.6,cols:C.BETON}); H.mesh(G); } C.cframe({x0:A.x0+.3,x1:XF-.3,z0:A.z0+.3,z1:ZF-.3},[A.top],{y0:.4,nx:4,nz:2,upto:.24}); C.cframe({x0:-3.7,x1:XF-.3,z0:-8.7,z1:-1.3},[A.top],{y0:.4,nx:4,nz:2,upto:.16});
  const w=(F,a,b,h,k)=>{ F.bx(a+.05,b-.05,.4,h-.05,-.4,-.02,m.slab); k?C.wall(F,a,b,.45,h,'stone',{k:.8}):C.wall(F,a,b,.45,h,T.GB,o); }; w(T.fl(face('z',Z0)),X0,XF,2.0); w(T.fl(face('x',X0)),Z0,ZF,1.7); w(face('z',-1),-4,XF-.5,2.4); w(face('x',XF),7,ZF,1.5,1); w(face('z',ZF),-4,XF,1.5,1); w(face('z',ZF),X0,-12,1.2);
  for(let i=0;i<6;i++){ const x=-10+(i%3)*1.9,z=-6+(i>2?4:0); bb(L,x-.75,x+.75,.5,.62,z-.75,z+.75,WOODQ[1]); for(let j=0;j<4;j++) for(let k=0;k<2;k++) bb(L,x-.7+k*.72,x-.02+k*.72,.62+j*.4,.99+j*.4,z-.7,z+.7,shade(pick(i%2?C.JER:T.GB),.12)); }
  for(let i=0;i<8;i++) bb(L,-1,7,.5+(i>>2)*.15,.6+(i>>2)*.15,-13+(i%4)*.3,-12.9+(i%4)*.3,shade(C.REBAR,.25)); T.flush(); siteboard(XF+1.0,3,0);
},

// 2: concrete skeletons of all the houses, blocks climbing, stone on the corner house's ground floor, the gateway arch standing, the tower framed
build2(H){
  const {m,block,siteboard,scaffold,face,bx}=H, T=tools(H), {C}=T, {A}=BLD; block(X0,XF,Z0,ZF,0,.45,m.slab);
  for(const id of IDS){ const b=BLD[id],lv=[]; for(let f=0;f<b.fl-1;f++) lv.push(GF+f*UF); C.cframe({x0:b.x0+.25,x1:b.x1-.25,z0:b.z0+.25,z1:b.z1-.25},[...lv,b.top-.4],{y0:.4,nx:Math.max(1,Math.round((b.x1-b.x0)/4.4)),nz:Math.max(1,Math.round((b.z1-b.z0)/4.4)),slabs:0,props:0}); lv.forEach(y=>{ const G=[]; C.paving(G,b,y-.3,y,{t:2.6,cols:C.BETON}); H.mesh(G); }); if('AECDFG'.includes(id)) C.roofframe({...T.rf(b),part:id==='A'||id==='G'?.4:0,prop:2.2,step:1.5}); }
  C.cframe({x0:TX0+.2,x1:TX1-.2,z0:TZ0+.2,z1:TZ1-.2},[TY0,TY0+4.6,TY0+9.2,TY1],{y0:TY0-.5,nx:1,nz:1,w:.55,slabs:1,props:0}); const raw=(F,a,b,y0,y1,hs=[])=>{ F.bx(a+.05,b-.05,y0,y1-.05,-.35,-.02,m.dark); C.wall(F,a,b,y0,y1,T.GB,{len:.95,h:.46,d1:.06,gap:.05,holes:hs}); };
  raw(T.fl(face('z',Z0)),-4,XF,.45,7); raw(T.fl(face('x',X0)),Z0,ZF,.45,5.4); raw(face('z',-1),-4,XF-.5,.45,BLD.B.top); raw(face('x',XF),-9,-1,GF,GF+2.4,C.holes([[-7,GF+2.6],[-3,GF+2.6]],1.6,2.6)); raw(face('z',ZF),-12,-4,GF,GF+1.6);
  [[face('x',XF),7,ZF],[face('z',ZF),-4,XF]].forEach(([F,a,b])=>{ F.bx(a+.05,b-.05,.4,GF,-.3,-.02,m.black); C.wall(F,a,b,.45,GF+.2,'stone',{k:.82,holes:[[a+.9,b-.9,0,4.1]]}); }); face('x',XF).bx(-.95,6.95,.4,GF+.4,-.35,-.02,m.black); T.gate(face('x',XF),-1,7,BLD.B,{boards:1});
  scaffold(face('z',ZF),-12,-4.4,9); siteboard(XF+1.6,-12,0); T.flush();
},

// 3: rendered and painted on half of the houses, two still in bare block, shop fronts boarded, no signs or awnings, the tower short of its clocks and cap
build3(H){
  const {face,scaffold,siteboard}=H, T=tools(H), {C}=T; T.houses({fronts:0,glass:0,raw:'CEed',half:{A:.6,C:.45,E:.35,G:.7,D:.5}}); T.clock({upto:.66,faces:0,roof:0}); C.cframe({x0:TX0+.2,x1:TX1-.2,z0:TZ0+.2,z1:TZ1-.2},[TY1,TB],{y0:TY0+8,nx:1,nz:1,w:.55,slabs:1,props:0}); C.roofframe({...T.cap(),step:1});
  scaffold(face('x',XF),-16,-9.4,BLD.D.top-1.5); siteboard(XF+1.4,9.4,0); T.flush();
},

// hit: painted fronts ragged and black, roofs broken in, the gateway arch still standing under half its board, the tower open with its red cap in the street
destroyed1(H){
  const {m,face,block,rubble,scorch,bb,shade,pick,at,cy,trim}=H, T=tools(H), {C,L,Q}=T, fl=C.flip, JS=C.soot(C.JER), RG=[[170,146,106],[146,124,90]]; scorch(X0,XF+1,Z0,ZF+1); block(X0+.3,XF-.3,Z0+.3,ZF-.3,0,.4,m.dark);
  const HEAP=[...JS,...C.soot(C.WHITEB),...C.soot(CORAL),[60,54,48]];
  for(const id of IDS){ const b=BLD[id], hf=s=>b.top*(.62+.3*Math.abs(Math.sin(s*.5+b.x0)))-(b.fl===1?.6:0), k={kind:b.wall,rough:1.1,keep:.82,...(b.wall==='stone'?{cols:JS}:{})}, sh=(a,c)=>[[a+.7,c-.7,0,4.1]];
    const fr=(F,s0,s1)=>{ const P=b.rib?[[(s0+s1)/2,GF+2.4]]:T.wins(b,s0,s1),w=b.rib?s1-s0-2.4:1.2,h=b.rib?2.4:2.3,q=()=>shade([186,176,156],.14); C.brokenwall(F,s0,s1,s=>Math.max(5.2,hf(s))-(id==='A'&&s>TZ0&&F.ax==='x'?1:0),{...k,holes:[...(b.gate?C.archholes([[3,0]],4.4,5.2):sh(s0,s1)),...C.holes(P,w,h)]}); if(b.rib){ F.bb(L,s0+.7,s1-2.4,GF+.8,GF+1.05,0,1.15,q()); for(let s=s0+.7;s<s1-2.6;s+=1.3) F.bb(L,s,s+1.27,GF+1.05,GF+1.7+((s*3)%1)*.3,.95,1.12,shade(C.K(pick(C.WHITEB),.72),.1)); } else P.filter(p=>p[1]+1.2<hf(p[0])).forEach(([s,y])=>{ [-1,1].forEach(e=>F.bb(L,s+e*.72-.12,s+e*.72+.12,y-1.15,y+1.15,0,.3,q())); F.bb(L,s-.95,s+.95,y+1.15,y+1.4,0,.36,q()); F.bb(L,s-.95,s+.95,y-1.36,y-1.15,0,.4,q()); }); if(b.gate) return; for(let i=0;i<4;i++) if(i%3) F.bb(L,s0+1.1+i*1.35,s0+1.5+i*1.35,2.5+(i%2)*.5,4.1,.3,.42,C.K(shade(b.aw[i%2],.1),.62)); for(let i=0;i<5;i++) F.bb(L,s0+1+i*1.2,s0+1.9+i*1.2,.4,.7+(i%3)*.2,.3,1.2,shade(C.K(i%2?WOODQ[0]:FRUIT[i],.6),.2)); };
    if(b.face.includes('x')) fr(face('x',b.x1),b.z0,b.z1); else if(id==='G') C.brokenwall(face('x',b.x1),b.z0,b.z1,hf,k); if(b.face.includes('z')) fr(face('z',b.z1),b.x0,b.x1); if(id==='D'||id==='G') C.brokenwall(fl(face('z',b.z0)),b.x0,b.x1,hf,k); if(id==='F'||id==='G') C.brokenwall(fl(face('x',b.x0)),b.z0,b.z1,s=>hf(s)*.85,k);
    if('ACDEFG'.includes(id)) C.brokenroof({...T.rf(b),y:b.top-(b.fl>1?2.2:1.2),keep:.45,drop:b.fl>1?9:4,over:b.roof?.3:-.3}); rubble(b.x0+.3,b.x1-.3,b.z0+.3,b.z1-.3,Math.min(3,b.top*.22),Math.round((b.x1-b.x0)*(b.z1-b.z0)/4),{ember:.06,cols:HEAP}); }
  C.brokenwall(face('z',-1),-4,XF-.4,s=>BLD.C.top-2.4-Math.max(0,s-4)*.8,{kind:'white'}); C.brokenwall(face('z',7),-4,XF-.4,s=>BLD.A.top-3-Math.max(0,s-2)*.7,{kind:'stone',cols:JS}); C.solar(-8.6,-9,BLD.G.top-.9,{n:3,k:1.4,burnt:1});
  C.archwins(face('x',XF),[[3,0]],4.4,5.2,{style:'point',glass:0,sill:0,cols:JS,ring:RG,rw:.5,rd:.5}); { const F=face('x',XF); for(let i=0;i<4;i++) F.bb(L,3.2+i*.9,4.08+i*.9,BLD.B.top-.8,BLD.B.top+2.2-i*.35,-.1,.3,shade([24,62,68],.15)); }
  block(TX0+.4,TX1-.5,TZ0+.4,TZ1-.5,0,TY0+1,m.dark); const q={kind:'stone',cols:JS,rough:1.0,y0:TY0-6}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>TY1-3-(s-12)*.8,q); C.brokenwall(face('z',TZ1),TX0,TX1,s=>TY1-2-Math.abs(s-9)*1.2,q); C.brokenwall(fl(face('x',TX0)),TZ0,TZ1,s=>TY1-5,q); C.brokenwall(fl(face('z',TZ0)),TX0,TX1,s=>TY1-6,q);
  T.dial(face('x',TX1),13.7,TY1-6.2,.78); trim(face('z',TZ1),TX0+.8,TX1-1.2,TY1-7.6,.3); C.brokenroof(T.cap({x:XF+.0,z:8.6,y:.35,h:4.0,r:2.6,keep:.85,drop:.3,finial:0})); C.tilefall(XF-2,XF+1.8,-15,-9,26,'tile',.5); C.tilefall(XF-1,XF+1.8,5,12,16,'tile',.5); T.flush();
},

// low heap of golden stone, white and painted render; the gateway arch and the stump of the tower stand out, the red cap beside them
destroyed2(H){
  const {m,face,block,rubble,scorch}=H, T=tools(H), {C}=T, fl=C.flip, JS=C.soot(C.JER), RG=[[170,146,106],[146,124,90]], q=(w,o={})=>({kind:w,rough:.8,keep:.8,...(w==='stone'?{cols:JS}:{}),...o}); scorch(X0,XF+1,Z0,ZF+1); block(X0+.5,XF-.5,Z0+.5,ZF-.5,0,.5,m.dark);
  C.brokenwall(fl(face('z',Z0)),X0,XF,s=>1.6+Math.abs(Math.sin(s*.6))*.9,q('sand')); C.brokenwall(fl(face('x',X0)),Z0,ZF,s=>1.8+Math.abs(Math.sin(s*.4)),q('sand')); 'ACD'.split('').forEach((id,i)=>{ const b=BLD[id]; C.brokenwall(face('x',XF),b.z0,b.z1,s=>1.7+(i%2)*.7+Math.sin(s*1.4)*.4,q(b.wall)); }); 'FEA'.split('').forEach((id,i)=>{ const b=BLD[id]; C.brokenwall(face('z',ZF),b.x0,b.x1,s=>1.5+(i%2)*.8+Math.sin(s*1.4)*.4,q(b.wall)); });
  C.brokenwall(face('x',XF),-1,7,s=>5.4-Math.abs(s-3.6)*.35,q('stone',{holes:C.archholes([[3,0]],4.4,5.2),rough:.4})); C.archwins(face('x',XF),[[3,0]],4.4,5.2,{style:'point',glass:0,sill:0,cols:JS,ring:RG,rw:.5,rd:.5});
  const HC=[...JS,...C.soot(C.WHITEB),...[CORAL,YEL1,SAGE,C.WHITEB,C.JER].map(c=>C.K(c[0],.66)),[60,54,48]]; rubble(X0+.3,XF-.3,Z0+.3,ZF-.3,3.6,700,{cols:HC}); [[face('z',-1),-3,9,'white'],[face('z',7),-3,8,'stone'],[face('x',-4),-14,14,'sand'],[face('x',-12),-1,15,SAGE]].forEach(([F,a,b,k],i)=>C.brokenwall(F,a,b,s=>2.2+Math.sin(s*.9+i)*1.5,q(k))); [[X0,-8,Z0,0],[X0,-6,0,ZF],[-6,XF,Z0,-2]].forEach(([a,b,c,d])=>rubble(a+.3,b,c+.3,d,3.2,170,{cols:HC})); rubble(2,XF-1,-8,6,4.6,220,{cols:HC}); rubble(X0+2,-5,-6,ZF-2,4.0,200,{cols:HC}); C.tilefall(3,XF-1,Z0+1,-9,40,'tile',2.2);
  C.brokenwall(face('x',TX1),TZ0,TZ1,s=>7.0-(s-12)*.6,q('stone')); C.brokenwall(face('z',TZ1),TX0,TX1,s=>6.2-Math.abs(s-9)*.5,q('stone')); C.brokenwall(fl(face('x',TX0)),TZ0,TZ1,s=>5.4,q('stone')); C.brokenwall(fl(face('z',TZ0)),TX0,TX1,s=>5.0,q('stone')); C.brokenroof(T.cap({x:XF-3.2,z:9.0,y:2.0,h:3.0,r:2.3,keep:.8,drop:.2,finial:0})); T.flush();
}});
}
