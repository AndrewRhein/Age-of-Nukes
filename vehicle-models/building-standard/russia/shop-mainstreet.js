// Russian shopping street (ru-shop-mainstreet), 4 × 4 tiles: the counterpart of the Main Street Block on the same plan.
// Kept: a corner block of side-by-side shops, each its own height and colour, big display windows under striped awnings, letter boards,
// tall upper windows, the square clock tower on the corner house with a green roof, the low brick stock rooms behind.
// Russian: an old provincial trading street. Pastel render with white window surrounds, corner blocks and cornices, painted sheet roofs in
// oxide and green (hip, street gable, mansard with dormers), a watch-tower belfry with a tent roof and star, ХЛЕБ, КНИГИ, АПТЕКА, ЦВЕТЫ, a gilt pretzel.
{
const GF=5.4, UF=4.3;                                     // ground floor and upper floor heights
const XF=12, ZF=16, X0=-20, Z0=-16;                       // street fronts (+X, +Z) and back edges
const OCH=[[230,184,98],[221,174,88],[237,194,112],[212,164,80]], MINT=[[146,198,166],[136,188,156],[157,207,178],[127,178,147]], ROS=[[226,146,140],[217,136,131],[233,158,151],[207,127,122]], SKY=[[142,182,212],[132,172,203],[154,192,220],[123,163,194]], LIL=[[188,166,204],[179,156,195],[198,177,212],[170,147,186]], PEACH=[[236,204,160],[227,194,149],[242,213,173],[218,184,139]];
const RED=[[134,62,46],[122,55,41],[146,71,54],[112,49,38],[138,66,50]], GRN=[[54,98,80],[47,88,71],[63,109,90],[41,79,64],[58,102,84]], GRY=[[112,120,126],[101,109,115],[124,132,137]];
// houses: box, floors, wall top, wall colours, sign, sign board, awning stripes, window style, roof
const BLD={
  A:{x0:-4,x1:XF,z0:7,z1:ZF,fl:3,top:GF+2*UF+1.2,wall:OCH,sign:'АПТЕКА',bg:[30,84,66],aw:[[36,110,82],[240,234,216]],face:'xz',win:'class',door:[60,84,72],roof:{h:3.6,kind:'hip',ax:'x',cols:GRN,band:1}},
  B:{x0:3,x1:XF,z0:-1,z1:7,fl:2,top:GF+UF+1.0,wall:MINT,sign:'КНИГИ',bg:[128,34,38],aw:[[168,40,42],[242,234,214]],face:'x',win:'arch',door:[112,58,38],roof:{h:4.1,kind:'gable',ax:'x',cols:RED,gable:'render',gcols:MINT,band:0,over:.45}},
  b:{x0:-4,x1:3,z0:-1,z1:7,fl:1,top:GF+.5,wall:MINT,face:''},
  C:{x0:-4,x1:XF,z0:-9,z1:-1,fl:3,top:GF+2*UF+1.2,wall:ROS,sign:'ХЛЕБ',bg:[112,62,34],aw:[[204,132,44],[244,236,214]],face:'x',win:'ped',door:[86,52,40],roof:{h:5.2,h1:3.8,run:1.4,kind:'mansard',ax:'x',cols:RED,band:1,dorm:[-6.8,-3.2]}},
  D:{x0:2,x1:XF,z0:Z0,z1:-9,fl:2,top:GF+UF+.8,wall:SKY,sign:'ЦВЕТЫ',bg:[140,46,92],aw:[[196,72,120],[244,236,222]],face:'x',win:'class',door:[196,190,172],roof:{h:3.0,kind:'hip',ax:'x',cols:GRN,band:0}},
  d:{x0:-4,x1:2,z0:Z0,z1:-9,fl:1,top:GF+.3,wall:SKY,face:''},
  E:{x0:-12,x1:-4,z0:6,z1:ZF,fl:2,top:GF+UF+1.2,wall:LIL,sign:'ОБУВЬ',bg:[42,58,110],aw:[[52,78,140],[240,234,218]],face:'z',win:'ped',door:[62,58,84],roof:{h:4.0,kind:'gable',ax:'z',cols:RED,gable:'render',gcols:LIL,band:1,over:.45}},
  e:{x0:-12,x1:-4,z0:-2,z1:6,fl:1,top:GF+.7,wall:LIL,face:''},
  F:{x0:X0,x1:-12,z0:-2,z1:ZF,fl:1,top:GF+2.0,wall:PEACH,sign:'МОЛОКО',bg:[38,92,128],aw:[[60,132,168],[244,238,224]],face:'z',win:'class',door:[70,92,110],roof:{h:3.0,kind:'hip',ax:'z',cols:GRN,band:0}},
  G:{x0:X0,x1:-4,z0:Z0,z1:-2,fl:1,top:GF+.6,wall:null,face:'',roof:{h:3.2,kind:'hip',ax:'x',cols:GRY,band:1}}};
const IDS='AbBCdDeEFG', TX0=7.6, TX1=XF, TZ0=11.6, TZ1=ZF, TY0=BLD.A.top, TY1=29.6, TB=32.6, TR=38.0;   // clock tower: shaft top, belfry top, roof peak
const WH=[238,235,225], IRON=[46,56,54], LT=[255,226,160], GILTQ=[232,184,82], GOLDL=[240,208,130], RAW=[[166,92,66],[154,82,60],[176,102,74],[146,76,56]];
const rf=(b,dy=0)=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.top+dy,over:.5,tw:.9,th:2.4,s:.75,snow:b.roof.kind==='mansard'?0:1,...b.roof});
const tent=(dy=0,o={})=>({kind:'tent',x:(TX0+TX1)/2,z:(TZ0+TZ1)/2,r:2.2*Math.SQRT2,n:4,y:TB+.45+dy,h:TR-TB-.45,cols:GRN,finial:0,tw:.62,th:1.3,over:.75,s:.6,snow:0,band:0,...o});

const tools=H=>{ const {m,R,PI,THREE,bb,bg,at,cy,GEO,add,shade,pick,mesh,face,block,bx,glaze,trim,win}=H, C=RU(H), L=[],Q=[], fl=C.flip;
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  const sg=F=>F.sg===-1?-1:1, wall=(F,b,s0,s1,y0,y1,o={})=>b.wall?C.wall(F,s0+.02,s1-.02,y0,y1,'rose',{cols:b.wall,tw:1.45,th:1.05,...o}):C.brick(F,s0,s1,y0,y1,{bands:[2.2,4.4].filter(y=>y<y1),...o});
  // a striped canvas awning, sloping out from the wall
  const awning=(F,s0,s1,y,d,cc)=>{ const n=Math.max(3,Math.round((s1-s0)/.72)|1),w=(s1-s0)/n; for(let i=0;i<n;i++){ const s=s0+(i+.5)*w; [[GEO(w-.03,.1,d),y-.24*d,d*.44,.5],[GEO(w-.03,.5,.07),y-.48*d-.2,d*.878,0]].forEach(([g,yy,o,a])=>{ g.rotateX(a); g.translate(0,yy,o); if(F.ax==='x') g.rotateY(PI/2); F.ax==='x'?g.translate(F.p,0,s):g.translate(s,0,F.p); L.push([g,shade(cc[i%2],.06)]); }); } };
  // one shop front: white piers, granite sill, display glass, recessed door, letter board over the awning
  const shop=(F,s0,s1,b,{door=null,boards=0}={})=>{ const c=door??(s0+s1)/2, k=b.door; F.bx(s0+.5,s1-.5,0,4.2,-.2,.02,m.black); C.pilasters(F,[s0+.36,s1-.36],0,4.3,{w:.6,d:.45}); wall(F,b,s0,s1,4.1,GF+.1);
    if(boards){ for(let s=s0+.75;s<s1-.8;s+=1.2) F.bb(L,s,Math.min(s1-.7,s+1.16),.1,4.0,.05,.16,shade([200,166,112],.16)); return; }
    [[s0+.7,c-.95],[c+.95,s1-.7]].forEach(([p,q])=>{ const n=Math.max(1,Math.round((q-p)/1.3)); C.rustic(F,p,q,0,.8,{cols:C.GRANITE,h:.4,len:.9,d1:.24}); glaze(F,p,q,.85,3.2,n,1,{warm:.35,fr:0}); for(let i=0;i<=n;i++) F.bb(L,p+(q-p)*i/n-.07,p+(q-p)*i/n+.07,.8,4.05,0,.24,shade(k,.06)); F.bb(L,p-.05,q+.05,3.15,3.35,0,.26,shade(k,.06)); });
    F.bx(c-.95,c+.95,0,3.3,-.6,0,m.black); F.bb(L,c-.68,c+.68,0,2.75,-.5,-.35,shade(k,.08)); F.bb(Q,c-.42,c+.42,1.3,2.45,-.36,-.3,[226,204,152]); F.bb(L,c-.95,c+.95,2.85,3.05,-.3,.2,shade(k,.05)); glaze(F,s0+.7,s1-.7,3.4,4.0,Math.max(3,Math.round((s1-s0)/.9)),1,{warm:.12,fr:0}); F.bb(L,s0+.65,s1-.65,4.0,4.16,0,.3,WH);
    awning(F,s0+.75,s1-.75,4.15,2.0,b.aw); C.hsign(F,(s0+s1)/2,5.02,b.sign,{size:s1-s0>8.5?.92:.84,bg:b.bg,q:GOLDL,frame:WH,pad:.55}); };
  const wins=(b,s0,s1)=>{ const n=Math.max(2,Math.round((s1-s0-.8)/2.75)), S=C.spread(s0+.35,s1-.35,n), P=[]; for(let f=0;f<b.fl-1;f++) S.forEach(s=>P.push([s,GF+f*UF+2.3])); return P; };
  // upper floors: white-framed windows between corner blocks, belts, a deep cornice
  const upper=(F,s0,s1,b,{glass=1,trims=1}={})=>{ const P=wins(b,s0,s1); wall(F,b,s0,s1,GF+.1,b.top-.02,{holes:C.holes(P,1.25,2.3)}); if(!P.length); else if(glass) C.windows(F,P,1.25,2.3,{style:b.win,k:.72,ny:2,warm:.14}); else C.holes(P,1.25,2.3).forEach(([p,q,u,v])=>F.bx(p,q,u,v,-.1,.03,m.black)); if(!trims) return;
    C.pilasters(F,[s0+.36,s1-.36],GF+.25,b.top-.85,{w:.5,d:.34}); C.stringcourse(F,s0,s1,GF+.0+.55,{h:.24,d:.34}); if(b.fl>2) C.stringcourse(F,s0,s1,GF+UF+.3,{h:.3,d:.3}); C.cornice(F,s0,s1,b.top,{h:1.0,d:.5,bs:.95}); };
  const plain=(F,s0,s1,b,{doors=[],ws=[]}={})=>{ const dh=doors.map(s=>[s-.75,s+.75,0,2.7]); wall(F,b,s0,s1,.05,b.top-.02,{holes:[...dh,...C.holes(ws,1.2,1.9)]}); doors.forEach(s=>C.doors(F,s,1.3,2.5,{q:[92,104,98],n:1,glassy:0})); if(ws.length) C.windows(F,ws,1.2,1.9,{style:'plain',ny:2}); C.stringcourse(F,s0,s1,b.top-.2,{h:.36,d:.26}); };
  const deck=b=>{ const y=H.flat(b.x0,b.x1,b.z0,b.z1,b.top,{p:.4,o:.05}),D=[]; for(let x=b.x0+.5;x<b.x1-.6;x+=1.5) for(let z=b.z0+.5;z<b.z1-.6;z+=1.5) D.push([at(GEO(1.4,.08,1.4),x+.7,y+.04,z+.7),shade(pick(GRY),.14)]); mesh(D); };
  const falseFront=(F,b)=>{ const s0=b.x0+.5,s1=b.x1-.5,t=b.top,c=(s0+s1)/2,w=(s1-s0)/2,top=s=>t+1.5+1.5*Math.sqrt(Math.max(0,1-((s-c)/(w*.62))**2)); F.bx(s0,s1,t-.3,t+1.4,-.45,0,m.slab); F.bx(c-w*.42,c+w*.42,t+1.3,t+2.4,-.45,0,m.slab); C.wall(F,s0,s1,t-.1,t+3.0,'rose',{cols:b.wall,tw:.95,th:.62,top}); const n=14; for(let i=0;i<n;i++){ const a=s0+(s1-s0)*i/n,q=s0+(s1-s0)*(i+1)/n; F.bar(L,[a,top(a)],[q,top(q)],.28,.42,shade(WH,.05)); } C.hsign(F,c,t+.95,'РЫНОК',{size:.98,bg:[34,92,62],q:GOLDL,frame:WH,pad:.45}); C.star(F,c,t+2.35,.42,{q:GILTQ}); };
  const houses=({fronts=1,roof=1,glass=1,half=null}={})=>{ for(const id of IDS){ const b=BLD[id],X=face('x',b.x1),Z=face('z',b.z1),N=fl(face('z',b.z0)),B=fl(face('x',b.x0)); block(b.x0,b.x1,b.z0,b.z1,0,b.top,m.slab);
      if(b.face.includes('x')){ shop(X,b.z0,b.z1,b,{door:id==='A'?b.z1-2.6:null,boards:!fronts}); upper(X,b.z0,b.z1,b,{glass}); } else plain(X,b.z0,b.z1,b,{doors:id==='G'?[-12]:[],ws:id==='G'?[[-6,3.2]]:[]});
      if(b.face.includes('z')){ shop(Z,b.x0,b.x1,b,{door:id==='A'?b.x1-2.6:null,boards:!fronts}); upper(Z,b.x0,b.x1,b,{glass}); } else plain(Z,b.x0,b.x1,b);
      plain(N,b.x0,b.x1,b,{ws:id==='D'?[[4.5,7.6],[9.2,7.6],[4.5,3],[9.2,3]]:id==='G'?[-17,-12,-7].map(s=>[s,3.2]):[]}); plain(B,b.z0,b.z1,b,{doors:id==='F'||id==='G'?[b.z0+3]:[],ws:id==='F'?[[5,3.6],[9,3.6],[13,3.6]]:id==='G'?[[-8.5,3.2],[-5,3.2]]:[]});
      if(id==='F'&&fronts) falseFront(Z,b); if(!b.roof){ deck(b); continue; }
      if(!roof) continue; const p=half?half[id]:undefined; if(p!==undefined){ C.roofframe({...rf(b),part:p,step:1.4}); continue; } const {dorm,...o}=rf(b); C.seamroof({...o,...(b.roof.kind==='gable'?{gholes:[id==='B'?[2.3,3.7,b.top+.5,b.top+2.5]:[-8.7,-7.3,b.top+.5,b.top+2.5]]}:{})}); if(dorm) dorm.forEach(s=>C.dormer(rf(b),'x+',s,{t:.12,w:1.4,h:2.0,top:'arch',cheek:b.wall}));
      if(b.roof.kind==='gable'){ const F=id==='B'?face('x',b.x1):face('z',b.z1),c=id==='B'?3:-8; C.archwins(F,[[c,b.top+.55]],1.3,1.9,{cols:b.wall,ring:[WH],rw:.26,rd:.3,nx:2,ny:1,q:null,glass}); } }
    if(roof) [[-.6,9,15,20.2,1.5],[1.2,-3.0,15,21.6,1.3],[6,1,11,15.9,1.2],[4.6,-14.4,11,14.8,1.2],[-9.8,8.2,11,15.6,1.2],[-17.4,1.6,8,11.2,1.2]].forEach(([x,z,a,t,w])=>C.chimney(x,z,a-1.5,t,{w,d:1.1,cols:C.PALEBRICK,hq:RED}));
    if(roof){ C.downpipe(face('x',XF),[-.95,-8.95],.4,10,{r:.11,d:.6}); } };
  // clock tower: shaft with white corner blocks, clocks, open belfry, tent roof
  const clock=({upto=1,faces=1,cap=1}={})=>{ const top=TY0+(TY1-TY0)*upto, b=BLD.A; block(TX0,TX1,TZ0,TZ1,TY0-1,top,m.slab); [face('x',TX1),face('z',TZ1),fl(face('z',TZ0)),fl(face('x',TX0))].forEach((F,i)=>{ const [a,e]=F.ax==='x'?[TZ0,TZ1]:[TX0,TX1],c=(a+e)/2, S=[[c,TY0+3.2],[c,TY0+7.4]].filter(p=>p[1]+1.5<top); C.wall(F,a,e,TY0,top-.02,'rose',{cols:OCH,tw:1.1,th:.95,holes:C.holes(S,1.1,2.2)}); C.windows(F,S,1.1,2.2,{style:'arch',k:.6,ny:2}); C.pilasters(F,[a+.36,e-.36],TY0+.1,Math.min(top,TY1)-.6,{w:.6,d:.36}); C.stringcourse(F,a-.1,e+.1,TY0+5.25,{h:.3,d:.42});
      if(upto<1) return; C.stringcourse(F,a-.1,e+.1,TY1-5.0,{h:.34,d:.42}); C.cornice(F,a-.1,e+.1,TY1+.05,{h:.9,d:.5,bs:.85,e1:0});
      if(faces){ const yc=TY1-2.95, d=F.sg===-1?-1:1, dr=(F.ax==='x'?-1:1)*d; F.bb(L,c-1.62,c+1.62,yc-1.62,yc+1.62,0,.2,shade(WH,.04)); const fc=(r,h,o)=>F.ax==='x'?at(cy(r,r,h,28),F.p+d*o,yc,c,0,0,PI/2):at(cy(r,r,h,28),c,yc,F.p+d*o,PI/2,0,0); L.push([fc(1.5,.12,.26),IRON]); Q.push([fc(1.32,.12,.32),[250,244,224]]); for(let k=0;k<12;k++){ const t=k/12*2*PI,s=c+Math.sin(t)*1.1,y=yc+Math.cos(t)*1.1; F.bb(L,s-.08,s+.08,y-.08,y+.08,.38,.44,[30,30,32]); } F.bar(L,[c,yc],[c,yc+.95],.12,.48,[28,28,30]); F.bar(L,[c,yc],[c+dr*.62,yc-.25],.15,.48,[28,28,30]); } });
    if(upto<1||!cap) return; trim(face('x',TX1),TZ0+.1,TZ1-.1,TY1-5.6,.4); trim(face('z',TZ1),TX0+.1,TX1-.1,TY1-5.6,.4);
    [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>{ const x0=x>TX0+1?x-.95:x,z0=z>TZ0+1?z-.95:z; for(let k=0;k<3;k++) bb(L,x0,x0+.95,TY1+k*(TB-TY1)/3+.01,TY1+(k+1)*(TB-TY1)/3-.01,z0,z0+.95,shade(OCH[k%2],.06)); });
    bx(TX0,TX1,TY1,TY1+.25,TZ0,TZ1,m.slab); [face('x',TX1),face('z',TZ1),fl(face('x',TX0)),fl(face('z',TZ0))].forEach(F=>{ const [a,e]=F.ax==='x'?[TZ0,TZ1]:[TX0,TX1]; const c=(a+e)/2; for(let k=0;k<7;k++){ const t0=PI*k/7,t1=PI*(k+1)/7; F.bar(L,[c+Math.cos(t0)*1.25,TB-1.3+Math.sin(t0)*1.15],[c+Math.cos(t1)*1.25,TB-1.3+Math.sin(t1)*1.15],.26,.12,WH); } F.bb(L,a,e,TB-.2,TB+.05,-.5,.12,WH); C.railing(F,a+.9,e-.9,TY1+.2,{h:.8,q:IRON}); C.stringcourse(F,a-.2,e+.2,TB+.2,{h:.5,d:.4}); }); bx(TX0,TX1,TB,TB+.4,TZ0,TZ1,m.slab);
    add(new THREE.SphereGeometry(.9,12,8,0,PI*2,0,PI/2),m.amber,(TX0+TX1)/2,TB-1.7,(TZ0+TZ1)/2); add(cy(.08,.08,1.4,6),m.dark,(TX0+TX1)/2,TB-.6,(TZ0+TZ1)/2); C.seamroof(tent()); add(cy(.09,.16,1.5,6),m.dark,(TX0+TX1)/2,TR+.5,(TZ0+TZ1)/2); C.star3((TX0+TX1)/2,TR+1.7,(TZ0+TZ1)/2,.85); };
  // signs standing out from the wall: a gilt pretzel for the baker, an open book for the bookshop
  const hang=()=>{ const X=face('x',XF); const p=(z,y)=>{ L.push([bg([XF,y+1.45,z],[XF+2.4,y+1.45,z],.07,.07,5),IRON],[bg([XF,y+.5,z],[XF+1.3,y+1.45,z],.05,.05,4),IRON],[bg([XF+1.5,y+1.45,z],[XF+1.5,y+.8,z],.04,.04,4),IRON]); };
    const z1=-1.0,y1=8.5; p(z1,y1); [[-.42,.18,.46],[.42,.18,.46]].forEach(([a,b,r])=>Q.push([at(new THREE.TorusGeometry(r,.15,6,14),XF+1.5+a,y1+b,z1),GILTQ])); Q.push([at(new THREE.TorusGeometry(.78,.15,6,14,PI),XF+1.5,y1+.05,z1,0,0,PI),GILTQ]);
    const z2=6.9,y2=8.3; p(z2,y2); const X1=XF; bb(L,X1+.55,X1+2.45,y2-.75,y2+.75,z2-.12,z2+.12,[120,34,38]); [z2+.12,z2-.18].forEach(z=>{ bb(Q,X1+.68,X1+1.44,y2-.6,y2+.6,z,z+.06,[246,240,222]); bb(Q,X1+1.56,X1+2.32,y2-.6,y2+.6,z,z+.06,[246,240,222]); }); };
  return {C,L,Q,flush,wall,houses,clock,hang,wins,fl}; };

registerBuilding({ id:'ru-shop-mainstreet', name:'Russian Shopping Street', role:'Storefronts · 4 × 4 tiles', dist:90, ty:13, seed:1151,

build(H){ const T=tools(H); T.houses(); T.clock(); T.hang(); T.flush(); },

// 1: one slab for the block, granite and brick footings, the first steel of the corner house, brick pallets
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,face,PRIMER}=H, T=tools(H), {C,L}=T, o={cols:RAW};
  block(X0,XF,Z0,ZF,0,.45,m.slab); steelframe(BLD.A.x0+.4,XF-.4,BLD.A.z0+.4,ZF-.4,BLD.A.top,{nx:3,nz:2,floors:3,upto:.25});
  C.brick(C.flip(face('z',Z0)),X0,XF,.45,2.0,o); C.brick(C.flip(face('x',X0)),Z0,ZF,.45,1.7,o); block(-4,XF-.4,-1.5,-1.05,.45,2.6,m.dark); C.brick(face('z',-1),-4,XF-.4,.45,2.6,o); C.rustic(face('x',XF),Z0,-2,.05,1.0,{cols:C.GRANITE,h:.5}); C.rustic(face('z',ZF),X0,-4,.05,1.0,{cols:C.GRANITE,h:.5});
  for(let i=0;i<6;i++){ const x=-10+(i%3)*1.9,z=-6+(i>2?4:0); bb(L,x-.75,x+.75,.45,.6,z-.75,z+.75,C.WOOD[1]); for(let j=0;j<5;j++) for(let k=0;k<3;k++) bb(L,x-.7+k*.48,x-.26+k*.48,.6+j*.26,.83+j*.26,z-.7,z+.7,shade(pick(RAW),.14)); }
  for(let j=0;j<3;j++) bb(L,0,8,.45+j*.28,.7+j*.28,-12+j*.05,-10.6,shade(pick(PRIMER),.2)); T.flush(); siteboard(XF+1.0,-3,0);
},

// 2: frames for every house with all the roofs standing as rafters, the tower framed to the tent, first brick, scaffold
build2(H){
  const {m,block,steelframe,siteboard,scaffold,face}=H, T=tools(H), {C}=T, o={cols:RAW}; block(X0,XF,Z0,ZF,0,.45,m.slab);
  for(const id of IDS){ const b=BLD[id]; steelframe(b.x0+.3,b.x1-.3,b.z0+.3,b.z1-.3,b.top,{nx:Math.max(1,Math.round((b.x1-b.x0)/5)),nz:Math.max(1,Math.round((b.z1-b.z0)/5)),floors:b.fl,brace:id==='A'}); if(b.roof){ const {dorm,...r}=rf(b); C.roofframe({...r,step:1.5}); } }
  steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TB+.4,{nx:1,nz:1,floors:7,brace:0}); C.roofframe({...tent(),step:1.1});
  C.brick(C.flip(face('z',Z0)),-4,XF,.45,7,o); C.brick(C.flip(face('x',X0)),Z0,ZF,.45,5.4,o); C.brick(face('z',-1),-4,XF-.4,.45,BLD.B.top,o); C.brick(face('z',7),-4,XF-.4,.45,BLD.B.top,o);
  scaffold(face('z',ZF),-12,-4.4,9); siteboard(XF+1.2,-5,0);
},

// 3: rendered and roofed in part, shop fronts boarded up, no signs or awnings, the tower still short of its clocks and tent
build3(H){
  const {face,scaffold,siteboard,steelframe}=H, T=tools(H), {C}=T; T.houses({fronts:0,glass:0,half:{A:.45,C:.5,F:.55}}); T.clock({upto:.62,faces:0,cap:0}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TB+.4,{nx:1,nz:1,floors:7,brace:0}); C.roofframe({...tent(),step:1.1});
  scaffold(face('x',XF),-16,-1.4,BLD.C.top-1.5); siteboard(XF+1.2,10,0); T.flush();
},

// 1: burnt out: pastel fronts ragged and black, rafters through the roofs, white frames round the holes, the tower open with its tent roof in the street
destroyed1(H){
  const {m,face,block,rubble,scorch,bb,shade,pick,at,cy,trim}=H, T=tools(H), {C,L}=T, fl=C.flip; scorch(X0,XF+1,Z0,ZF+1);
  for(const id of IDS){ const b=BLD[id], hf=s=>b.top*(.62+.32*Math.abs(Math.sin(s*.5+b.x0)))-(b.fl===1?.6:0), k={kind:b.wall||'brick',rough:1.2,keep:.76}, sh=(a,c)=>[[a+.6,c-.6,0,4.1]];
    const fr=(F,s0,s1)=>{ const P=T.wins(b,s0,s1),q=()=>shade([178,170,154],.16); C.brokenwall(F,s0,s1,s=>Math.max(4.8,hf(s))-(id==='A'&&s>TZ0&&F.ax==='x'?1:0),{...k,holes:[...sh(s0,s1),...C.holes(P,1.25,2.3)]}); P.filter(p=>p[1]+1.2<hf(p[0])).forEach(([s,y])=>{ [-1,1].forEach(e=>F.bb(L,s+e*.74-.12,s+e*.74+.12,y-1.15,y+1.15,0,.34,q())); F.bb(L,s-.98,s+.98,y+1.15,y+1.42,0,.44,q()); F.bb(L,s-.98,s+.98,y-1.38,y-1.15,0,.42,q()); }); C.pilasters(F,[s0+.36,s1-.36],0,4.3,{w:.6,d:.42,q:[168,160,146]}); F.bb(L,s0+.7,s1-.7,4.05,4.25,0,.3,[92,84,76]); for(let i=0;i<4;i++) if(i%3) F.bb(L,s0+1.1+i*1.35,s0+1.4+i*1.35,2.4+(i%2)*.5,4.1,.3,.5,C.K(shade(b.aw[i%2],.1),.6)); };
    if(b.face.includes('x')) fr(face('x',b.x1),b.z0,b.z1); else if(id==='G') C.brokenwall(face('x',b.x1),b.z0,b.z1,hf,k); if(b.face.includes('z')) fr(face('z',b.z1),b.x0,b.x1);
    if(id==='D'||id==='G') C.brokenwall(fl(face('z',b.z0)),b.x0,b.x1,hf,k); if(id==='F'||id==='G') C.brokenwall(fl(face('x',b.x0)),b.z0,b.z1,s=>hf(s)*.85,k); if('CFEG'.includes(id)){ const {dorm,...r}=rf(b); C.brokenroof({...r,y:b.top-1.9,h:r.h*.85,...(r.h1?{h1:r.h1*.85}:{}),keep:.4,drop:4,...(r.kind==='gable'?{gable:'boards'}:{})}); }
    rubble(b.x0+.3,b.x1-.3,b.z0+.3,b.z1-.3,Math.min(3,b.top*.22),Math.round((b.x1-b.x0)*(b.z1-b.z0)/3),{ember:.06}); }
  C.brokenwall(face('z',-1),-4,XF-.4,s=>BLD.C.top-2-Math.max(0,s-4)*.9,{kind:ROS}); C.brokenwall(face('z',7),-4,XF-.4,s=>BLD.A.top-3-Math.max(0,s-2)*.7,{kind:OCH});
  block(TX0,TX1-.5,TZ0,TZ1-.5,0,TY0-2,m.dark); const q={kind:OCH,rough:1.0,keep:.8,y0:TY0-6}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>TY1-3-(s-12)*.8,q); C.brokenwall(face('z',TZ1),TX0,TX1,s=>TY1-2-Math.abs(s-9)*1.2,q); C.brokenwall(fl(face('x',TX0)),TZ0,TZ1,s=>TY1-5,q); C.brokenwall(fl(face('z',TZ0)),TX0,TX1,s=>TY1-6,q); C.pilasters(face('x',TX1),[TZ0+.36],TY0-2,TY1-5,{w:.6,d:.36,q:[176,168,152],cap:0}); C.pilasters(face('z',TZ1),[TX0+.36,TX1-.36],TY0-2,TY1-6,{w:.6,d:.36,q:[176,168,152],cap:0});
  L.push([at(cy(1.5,1.5,.12,28),XF+.3,TY1-6,13.8,.3,0,Math.PI/2+.25),IRON],[at(cy(1.32,1.32,.18,28),XF+.33,TY1-6,13.8,.3,0,Math.PI/2+.25),[206,200,182]]); trim(face('z',TZ1),TX0+.8,TX1-1.2,TY1-6.6,.3);
  C.brokenroof(tent(0,{x:XF-.3,z:4.0,y:.35,h:4.2,r:2.5,keep:.75,drop:.3})); C.star3(XF+1.6,.6,7.6,.8,{q:[168,130,62]}); C.sheetfall(XF-3,XF+1.8,-7,0,14,RED,.5); T.flush();
},

// 2: a low heap in pastel scraps; the stump of the tower and its green tent roof remain
destroyed2(H){
  const {m,face,block,rubble,scorch,BURNT}=H, T=tools(H), {C}=T, fl=C.flip, q=w=>({kind:w,rough:.8,keep:.74}); scorch(X0,XF+1,Z0,ZF+1); block(X0+.5,XF-.5,Z0+.5,ZF-.5,0,.5,m.dark);
  C.brokenwall(fl(face('z',Z0)),X0,XF,s=>1.6+Math.abs(Math.sin(s*.6))*.9,q(SKY)); C.brokenwall(fl(face('x',X0)),Z0,ZF,s=>1.8+Math.abs(Math.sin(s*.4)),q(PEACH)); 'ABCD'.split('').forEach((id,i)=>{ const b=BLD[id]; C.brokenwall(face('x',XF),b.z0,b.z1,s=>1.7+(i%2)*.7+Math.sin(s*1.4)*.4,q(b.wall)); }); 'FEA'.split('').forEach((id,i)=>{ const b=BLD[id]; C.brokenwall(face('z',ZF),b.x0,b.x1,s=>1.5+(i%2)*.8+Math.sin(s*1.4)*.4,q(b.wall)); });
  rubble(X0+.3,XF-.3,Z0+.3,ZF-.3,3.2,520,{cols:[...BURNT,...RAW.map(c=>C.K(c,.7)),...[OCH,MINT,ROS,SKY,LIL].map(c=>C.K(c[0],.55))]}); [[X0,-8,Z0,0],[X0,-6,0,ZF],[-6,XF,Z0,-2]].forEach(([a,b,c,d])=>rubble(a+.3,b,c+.3,d,2.6,110)); C.sheetfall(X0+2,XF-2,Z0+2,ZF-2,30,RED,2.2); C.sheetfall(X0+2,XF-2,Z0+2,ZF-2,26,GRN,2.2);
  C.brokenwall(face('x',TX1),TZ0,TZ1,s=>6.4-(s-12)*.6,q(OCH)); C.brokenwall(face('z',TZ1),TX0,TX1,s=>5.8-Math.abs(s-9)*.5,q(OCH)); C.brokenwall(fl(face('x',TX0)),TZ0,TZ1,s=>5.0,q(OCH)); C.brokenwall(fl(face('z',TZ0)),TX0,TX1,s=>4.6,q(OCH)); C.brokenroof(tent(0,{x:XF-1.0,z:4.0,y:.3,h:3.4,r:2.3,keep:.6,drop:.2})); T.flush();
}});
}
