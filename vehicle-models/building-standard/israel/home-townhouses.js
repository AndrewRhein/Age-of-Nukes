// Jerusalem stone row (il-home-townhouses), 2 × 2 tiles: the Israeli counterpart of the Townhouses on the same plan.
// Kept: three attached houses of different height and colour, steps with iron rails up to every door, the two-storey bay on the middle house,
// iron balconies, a lower part at the back of each, small gear on the skyline.
// Israeli: the row climbs like a hillside street, each roof one floor above the next; every top floor is set back behind a planted terrace;
// three tones of dressed stone (cream, rosy, sand), round-arched doors and windows, flat roofs with solar water heaters.
{
// ---------- shared by every state (metres) ----------
const XF=6.3, XS=2.3, XM=-3.4, XB=-7.5, BASE=1.6, FH=3.5;              // street wall, set-back top floor, its back, rear wall, door sill, floor height
const HS=[ {z0:3.45,z1:10.2,n:2,door:-1.95}, {z0:-3.45,z1:3.45,n:3,door:2.0}, {z0:-10.2,z1:-3.45,n:4,door:-1.95} ].map(h=>({...h,c:(h.z0+h.z1)/2,T:BASE+FH*h.n,E:BASE+FH*(h.n+1)}));   // from the camera side up the hill; T terrace, E roof
const BAY=2.05, BX=7.2, BH=1.75, BY=[BASE+FH-.35,BASE+FH*3-.55];        // window bays, stone bay: front, half width, heights
const RUN=.36, STP=6;                                                 // steps
const STONE=[[[246,232,200],[238,222,186],[250,238,210],[230,212,176]],[[236,190,150],[226,176,136],[242,202,164],[216,164,126]],[[226,206,162],[216,194,148],[234,216,176],[206,184,140]]], TRM=[[246,234,204],[242,210,174],[238,220,180]], DOOR=[[52,98,72],[112,44,42],[96,66,42]], IRON=[44,50,50], CHAR=[[52,44,38],[64,52,42],[40,35,32]];
const roofs=()=>HS.map((h,i)=>{ const f={kind:'flat',cols:STONE[i],cap:TRM[i],z0:h.z0+.05,z1:h.z1-.05,over:.12,t:1.4}; return { top:{...f,x0:XM,x1:XS,y:h.E,p:.6,bh:.26}, ter:{...f,x0:XS,x1:XF,y:h.T,p:.5,bh:.22}, rear:{...f,x0:XB,x1:XM,y:h.T,p:.4,band:0} }; });
const doorAt=h=>h.c+h.door, bays=h=>[-BAY,0,BAY].map(d=>h.c+d).filter(s=>Math.abs(s-doorAt(h))>.6);

const tools=(H,C)=>{ const {bb,bx,bg,shade,pick,mesh,face,m,stairs}=H,{flip}=C, GB=C.BLOCK.map(q=>C.K(q,1.5)), W=[], X=face('x',XF), XT=face('x',XS), RB=flip(face('x',XB)), RM=flip(face('x',XM));
  // walls of house i: face, ends, foot, top, holes, house, part ('s' street, 't' top floor, 'r' rear, 'z' side), arches, windows
  HS.forEach((h,i)=>{ const add=(f,a,b,c,d,part,ar=[],wi=[],k={})=>W.push({f,a,b,c,d,i,part,ar,wi,aw:k.aw||1.05,ah:k.ah||2.2,ww:k.ww||1.05,wh:k.wh||1.95,ex:k.ex||[]}), Y=k=>BASE+FH*k;
    const B3=[-BAY,0,BAY].map(d=>h.c+d), dr=[[doorAt(h),BASE]], floors=[...Array(h.n-1)].map((_,k)=>k+1), stay=(s,k)=>!(i===1&&k<3&&Math.abs(s-h.c)<BH);
    add(X,h.z0,h.z1,0,h.T,'s',[...bays(h).map(s=>[s,BASE+.65]),...(h.n>1?B3.filter(s=>stay(s,1)).map(s=>[s,Y(1)+.55]):[])],floors.filter(k=>k>1).flatMap(k=>B3.filter(s=>stay(s,k)).map(s=>[s,Y(k)+1.8])),{ex:[[doorAt(h)-.8,doorAt(h)+.8,BASE,BASE+2.95]]});
    add(XT,h.z0,h.z1,h.T,h.E,'t',[[h.c-1.55,h.T+.2],[h.c+1.55,h.T+.2]],[],{aw:1.75,ah:2.65}); add(RB,h.z0,h.z1,0,h.T,'r',[],C.grid([h.c-1.6,h.c+1.6],[0,...floors].map(k=>Y(k)+1.8))); add(RM,h.z0,h.z1,h.T,h.E,'r',[],[[h.c-1.6,h.T+1.8],[h.c+1.6,h.T+1.8]]);
    const lo=HS[i-1], F=face('z',h.z1), side=(a,b,c,d,ar,wi)=>add(F,a,b,c,d,'z',ar,wi); if(!lo){ side(XB,XF,0,h.T,[[4.3,Y(0)+.65],[-.6,Y(0)+.65],[-5.4,Y(0)+.65]],[[4.3,Y(1)+1.8],[1.4,Y(1)+1.8],[-2.2,Y(1)+1.8],[-5.4,Y(1)+1.8]]); side(XM,XS,h.T,h.E,[],[[-1.9,h.T+1.8],[.8,h.T+1.8]]); } else { side(XS,XF,lo.T,h.T,[],[[4.3,lo.T+1.8]]); side(XM,XS,lo.E,h.E,[],[[-1.9,h.T+1.8],[.8,h.T+1.8]]); side(XB,XM,lo.T,h.T,[],[[-5.4,lo.T+1.8]]); }
    if(i===2){ const N=flip(face('z',h.z0)); add(N,XB,XF,0,h.T,'z',[],C.grid([4.0,.6,-2.6,-5.6],[1,2,3].map(k=>Y(k)+1.8))); add(N,XM,XS,h.T,h.E,'z',[],[[-1.9,h.T+1.8],[.8,h.T+1.8]]); } });
  const holesOf=w=>[...C.archholes(w.ar,w.aw,w.ah),...C.holes(w.wi,w.ww,w.wh),...w.ex];
  const stone=(w,o={},y1)=>{ if((y1??w.d)-w.c<.2) return; C.wall(w.f,w.a,w.b,Math.max(w.c,w.c?0:BASE),y1??w.d,'stone',{cols:STONE[w.i],k:.6,rough:.08,v:.16,holes:holesOf(w),...o}); }, base=(w,o={})=>{ if(!w.c) C.wall(w.f,w.a,w.b,0,BASE,'base',{cols:STONE[w.i].map(q=>C.K(q,.88)),k:.62,h:.52,...o}); };
  const grey=(w,h,{mt=m.black,y0,...o}={})=>{ const c=y0??Math.max(w.c,w.c?0:BASE); if(h-c<.2) return; w.f.bx(w.a+.05,w.b-.05,c,h-.04,-.34,-.01,mt); C.wall(w.f,w.a,w.b,c,h,GB,{len:.85,h:.42,d1:.05,gap:.05,holes:holesOf(w),...o}); };
  const open=(w,o={})=>{ const q=TRM[w.i]; if(w.ar.length) C.archwins(w.f,w.ar,w.aw,w.ah,{cols:STONE[w.i],ring:[q,C.K(q,.95)],rw:.26,rd:.26,key:1,q:C.WHT,nx:w.aw>1.5?3:2,ny:2,warm:w.part==='t'?.35:.18,...o}); if(w.wi.length&&o.glass!==0) C.windows(w.f,w.wi,w.ww,w.wh,{style:'stone',k:.55,q,nx:2,ny:2,warm:.18}); };
  const core=(h,o={})=>{ const y=o.y??99; bx(XB+.03,XF-.03,0,Math.min(y,h.T),h.z0+.02,h.z1-.02,o.mt||m.black); if(y>h.T) bx(XM+.03,XS-.03,h.T-.1,Math.min(y,h.E),h.z0+.02,h.z1-.02,o.mt||m.black); };
  // steps along the wall to the street, stone cheek and iron rail
  const steps=(h,i,k=1,rail=1)=>{ const L=[],s=doorAt(h),c=C.K(TRM[i],k*.93),e=BASE/STP; X.bb(L,s-1.05,s+1.05,0,BASE-.02,0,.95,shade(c,.08)); X.bb(L,s-1.1,s+1.1,BASE-.13,BASE+.02,0,1.0,shade(C.K(c,1.04),.04)); stairs(X,s-.95,s+.95,.95,STP-1,e,RUN,c); if(rail) [-1,1].forEach(o=>{ const z=s+o*.92,x1=XF+.95+RUN*(STP-1)-.1; L.push([bg([XF+.05,BASE+.95,z],[XF+.95,BASE+.95,z],.045,.045,5),IRON],[bg([XF+.95,BASE+.95,z],[x1,.95+e*.6,z],.045,.045,5),IRON]); for(let j=0;j<=STP-1;j++){ const x=XF+.95+j*RUN-.1,y=Math.max(0,BASE-e*(j+(j?0:0))); L.push([bg([x,j?y-e:BASE,z],[x,y+.92,z],.035,.035,4),IRON]); } }); mesh(L); };
  // stone bay on corbels, two floors of paired arches
  const bay=(o={})=>{ const h=HS[1],[y0,y1]=BY,f=face('x',BX),L=[],cols=o.cols||STONE[1],q=o.trim||TRM[1],P=[[h.c-.78,y0+.95],[h.c+.78,y0+.95],[h.c-.78,y0+FH+.95],[h.c+.78,y0+FH+.95]]; bx(XF-.1,BX-.02,y0,y1,h.c-BH+.02,h.c+BH-.02,m.black); C.wall(f,h.c-BH,h.c+BH,y0,y1,'stone',{cols,k:.55,rough:.06,v:.16,holes:C.archholes(P,1.0,2.0)}); [face('z',h.c+BH),flip(face('z',h.c-BH))].forEach(g=>C.wall(g,XF,BX,y0,y1,'stone',{cols,k:.55,rough:.06,v:.16})); C.archwins(f,P,1.0,2.0,{cols,ring:[q],rw:.2,rd:.24,key:0,q:C.WHT,nx:2,ny:2,warm:.3,sill:1,...(o.win||{})}); [-1.35,-.45,.45,1.35].forEach(d=>[[0,.7],[.36,.4]].forEach(([a,b])=>X.bb(L,h.c+d-.15,h.c+d+.15,y0-a-.36,y0-a,0,b,shade(q,.06)))); for(let k=0;k<3;k++) [[y0-.02,y0+.2],[y0+FH-.05,y0+FH+.14],[y1,y1+.24]].forEach(([a,b],j)=>bb(L,XF,BX+(j===2?.24:.14),a,b,h.c-BH-.12+k*(BH*2+.24)/3+.01,h.c-BH-.12+(k+1)*(BH*2+.24)/3-.01,shade(q,.06))); mesh(L); };
  // stone slab balcony with an iron rail
  const balcony=(s0,s1,y,i)=>{ const L=[],n=Math.round((s1-s0)/1.2); for(let k=0;k<n;k++) X.bb(L,s0+(s1-s0)*k/n+.01,s0+(s1-s0)*(k+1)/n-.01,y-.2,y,0,.85,shade(TRM[i],.06)); for(let s=s0+.3;s<s1;s+=(s1-s0-.6)/2) X.bb(L,s-.12,s+.12,y-.6,y-.2,0,.55,shade(TRM[i],.06)); [s0+.05,s1-.05].forEach(s=>{ [.95,.1].forEach(v=>L.push([bg([XF+.1,y+v,s],[XF+.8,y+v,s],.04,.04,4),IRON])); }); mesh(L); C.ironrail(face('x',XF+.8),s0+.05,s1-.05,y,{h:.95,step:.26,q:IRON}); };
  return {W,X,GB,stone,base,grey,open,core,steps,bay,balcony,holesOf}; };

registerBuilding({ id:'il-home-townhouses', name:'Jerusalem Stone Row', role:'Three stone houses climbing a street, with arched doors and planted terraces · 2 × 2 tiles', dist:56, ty:8.2, seed:95,

build(H){
  const {m,face,bb,mesh,shade,pick,bush,R}=H, C=IL(H), RF=roofs(), T=tools(H,C), {X}=T, L=[], Q=[], G=[];
  HS.forEach(h=>T.core(h)); T.W.forEach(w=>{ T.base(w); T.stone(w); T.open(w); });
  HS.forEach((h,i)=>{ const s=doorAt(h),q=TRM[i],D=DOOR[i],r=RF[i]; T.steps(h,i);
    // round-arched door with a fanlight, lamp beside it
    C.archwins(X,[[s,BASE]],1.5,2.9,{cols:STONE[i],ring:[q,C.K(q,.94)],rw:.34,rd:.34,nx:3,ny:1,warm:.5,sill:0}); X.bx(s-.74,s+.74,BASE,BASE+2.1,.06,.13,m.black); for(let k=0;k<4;k++) X.bb(L,s-.73+k*.365+.01,s-.73+(k+1)*.365-.01,BASE+.02,BASE+2.08,.12,.22,shade(D,.12)); X.bb(L,s-.76,s+.76,BASE+2.08,BASE+2.2,.1,.26,q); X.bb(Q,s+1.12,s+1.3,BASE+1.9,BASE+2.25,.18,.4,[255,222,150]);
    // string courses, corner stones
    for(let k=1;k<h.n;k++) C.stringcourse(X,h.z0+.05,h.z1-.05,BASE+FH*k+.05,{h:.22,d:.24,q}); C.stringcourse(X,h.z0+.05,h.z1-.05,BASE,{h:.24,d:.3,q}); if(!i){ C.stringcourse(face('z',h.z1),XB,XF,BASE+FH,{h:.22,d:.24,q}); C.stringcourse(face('z',h.z1),XB,XF,BASE,{h:.24,d:.3,q}); C.quoins(XF,h.z1,BASE+.15,h.T-.3,1,1,{q,h:.56,l:.75}); C.quoins(XB,h.z1,BASE+.15,h.T-.3,-1,1,{q,h:.56,l:.75}); } else C.quoins(XF,h.z1,HS[i-1].T+.7,h.T-.3,1,1,{q,h:.56,l:.75}); C.quoins(XS,h.z1,(i?HS[i-1].E:h.T)+.8,h.E-.3,1,1,{q,h:.56,l:.7}); if(i===2) C.quoins(XF,h.z0,BASE+.15,h.T-.3,1,-1,{q,h:.56,l:.75});
    // roofs: water heaters above, terrace planted along its edge
    C.seamroof(r.rear); const y=C.seamroof(r.top).top, t=C.seamroof(r.ter).top; C.solar(-.2,h.c+(i===1?0:.6),y,{n:i===1?3:2,k:1.05,step:1.9}); C.coolers(-2.4,h.c-1.6,y,{n:1,k:.85});
    for(let k=0;k<3;k++){ const a=h.z0+.45+k*(h.z1-h.z0-.9)/3,b=a+(h.z1-h.z0-.9)/3-.12; bb(L,XF-.85,XF-.3,t,t+.5,a,b,shade(q,.06)); } for(let z=h.z0+.6;z<h.z1-.5;z+=.3){ if(R()<.86) bush(G,XF-.5,t+.5,z,.45,.55,.3,3); if(R()<.55) for(let k=0;k<2;k++) bush(G,XF+.16,t+.35-k*.5-R()*.35,z,.1,.2,.3,1); }
  });
  { const h=HS[1]; C.pergola(XS+.35,XF-1.2,h.c-2.8,h.c+2.8,h.T+.1,2.5,{ax:'x',q:[226,206,170],step:.6}); } C.planter(XS+1.0,HS[0].c+2.4,{kind:'box',y:HS[0].T+.12,w:.95,h:.6,round:1,cols:C.JERP}); C.planter(XS+1.0,HS[2].c-2.4,{kind:'box',y:HS[2].T+.12,w:.95,h:.6,round:1,cols:C.JERP});
  // ---------- stone bay on the middle house, iron balconies on the others ----------
  T.bay(); T.balcony(HS[0].c-2.75,HS[0].c+2.75,BASE+FH+.2,0); [2,3].forEach(k=>T.balcony(HS[2].c-2.75,HS[2].c+2.75,BASE+FH*k+.15,2)); [HS[1].c-BAY-.45,HS[1].c+BAY+.45].forEach(()=>0); mesh(G.map(([g,q])=>[g,shade(pick(C.LEAFG),.45)]),m.leaf);
  C.downpipe(X,[HS[0].z1-.25,HS[1].z1-.25],.1,HS[0].T-.4,{r:.07,d:.32,q:C.GREENDK}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot of the whole row stepping up, cast floors, first blocks, door steps, stone and bars on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,siteboard}=H, C=IL(H), T=tools(H,C), L=[];
  bx(XB+.1,XF-.1,0,BASE-.15,HS[2].z0+.1,HS[0].z1-.1,m.slab); T.W.forEach(w=>T.base(w)); C.paving(L,{x0:XB+.1,x1:XF-.1,z0:HS[2].z0+.1,z1:HS[0].z1-.1},BASE-.15,BASE+.02,{t:1.9,cols:C.BETON}); T.W.filter(w=>!w.c).forEach(w=>T.grey(w,BASE+(w.part==='s'?[.45,.85,1.3][w.i]:w.i===2?1.7:1.3),{mt:m.slab})); [-3.45,3.45].forEach((z,k)=>{ bb(L,XB+.4,XF-.4,BASE,BASE+1.1-k*.4,z-.2,z+.2,shade(pick(T.GB),.1)); }); HS.forEach((h,i)=>T.steps(h,i,1,0));
  HS.forEach(h=>[XM,XS].forEach(x=>[h.z0+.5,h.z1-.5].forEach(z=>{ bb(L,x-.2,x+.2,BASE,BASE+.5,z-.2,z+.2,shade(C.BETON[1],.1)); [-1,1].forEach(e=>bb(L,x+e*.1-.03,x+e*.1+.03,BASE+.4,BASE+1.6,z-.03,z+.03,C.REBAR)); })));
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) if(k<2||i<2) bb(L,.2+j*.9,1.05+j*.9,BASE+k*.42,BASE+.38+k*.42,5.2+i*.95,6.1+i*.95,shade(pick(STONE[0]),.12)); for(let k=0;k<2;k++) for(let i=0;i<8;i++) bb(L,-2+i*.2,-1.92+i*.2,BASE+.02+k*.14,BASE+.12+k*.14,-7.6,-1.4,shade(C.REBAR,.3)); mesh(L); siteboard(8.0,4.4+4.6,0);
},

// 2: concrete frames of all three at full stepped height, stone climbing from the low end, blocks between the posts, door arches in place
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,siteboard,scaffold}=H, C=IL(H), RF=roofs(), T=tools(H,C), {X}=T, L=[], pro=[BASE+FH,BASE+FH,BASE+FH];
  bx(XB+.1,XF-.1,0,BASE-.1,HS[2].z0+.1,HS[0].z1-.1,m.slab); T.W.forEach(w=>T.base(w)); HS.forEach((h,i)=>{ const Y=[...Array(h.n)].map((_,k)=>BASE+FH*(k+1)); C.cframe({x0:XB+.12,x1:XF-.12,z0:h.z0+.12,z1:h.z1-.12},Y,{y0:BASE-.1,nx:4,nz:2,w:.4,props:0}); C.cframe({x0:XM+.12,x1:XS-.12,z0:h.z0+.12,z1:h.z1-.12},[h.E],{y0:h.T,nx:2,nz:2,w:.4,props:1,slabs:0}); C.roofframe({...RF[i].top,ax:'x',part:i?.3:.6,prop:2.6}); T.steps(h,i,1,0); });
  T.W.filter(w=>!w.c).forEach(w=>{ const top=BASE+(w.i===2?2.6:FH-.35); w.f.bx(w.a+.05,w.b-.05,0,top-.05,-.4,-.01,m.black); T.stone(w,{},top); }); T.W.filter(w=>w.c===0&&w.part!=='s').forEach(w=>T.grey(w,BASE+FH*2-.4,{y0:BASE+FH})); { const w=T.W.find(q=>q.part==='s'&&q.i===0); T.grey(w,w.d-.4,{y0:BASE+FH}); const v=T.W.find(q=>q.part==='s'&&q.i===1); T.grey(v,BASE+FH+2.2,{y0:BASE+FH}); }
  T.W.filter(w=>w.part==='s').forEach(w=>C.archwins(w.f,w.ar.filter(a=>a[1]<4),w.aw,w.ah,{cols:STONE[w.i],ring:[TRM[w.i]],rw:.26,rd:.26,glass:0})); HS.forEach((h,i)=>C.archwins(X,[[doorAt(h),BASE]],1.5,2.9,{cols:STONE[i],ring:[TRM[i]],rw:.34,rd:.34,glass:0,sill:0})); mesh(L.length?L:[[H.GEO(.3,.3,.3).translate(0,BASE,0),[120,120,116]]]); scaffold(X,HS[2].z0+.1,HS[2].c-.3,HS[2].T-2,.3); scaffold(X,HS[2].c+3.35,HS[2].c+3.36,.1,.3); siteboard(8.0,9.0,0);
},

// 3: stone up on the two lower houses, the tall one still blocks above, terraces bare, windows open, no balconies yet
build3(H){
  const {m,mesh,bb,shade,pick,siteboard,scaffold}=H, C=IL(H), RF=roofs(), T=tools(H,C), {X}=T, L=[];
  HS.forEach(h=>T.core(h)); T.W.forEach(w=>{ T.base(w); if(w.i<2) T.stone(w); else { T.stone(w,{},Math.min(w.d,BASE+FH*2)); T.grey(w,w.d,{y0:Math.max(w.c||BASE,BASE+FH*2)}); } if(w.i===0) T.open(w); else if(w.i===1&&w.ar.length) C.archwins(w.f,w.ar,w.aw,w.ah,{cols:STONE[w.i],ring:[TRM[w.i]],rw:.26,rd:.26,glass:0}); });
  HS.forEach((h,i)=>{ T.steps(h,i,1,0); C.archwins(X,[[doorAt(h),BASE]],1.5,2.9,{cols:STONE[i],ring:[TRM[i]],rw:.34,rd:.34,glass:0,sill:0}); C.roofframe({...RF[i].top,ax:'x',part:[.99,.99,.45][i],prop:.3}); C.roofframe({...RF[i].ter,ax:'z',part:[.99,.99,.5][i],prop:.3}); C.roofframe({...RF[i].rear,ax:'z',part:.99}); }); T.bay({win:{glass:0}}); for(let k=0;k<4;k++) bb(L,XS+.6,XS+2.2,HS[0].T+.14+k*.2,HS[0].T+.3+k*.2,5.6,7.4,shade(pick(STONE[0]),.1)); mesh(L); scaffold(X,HS[2].z0+.1,HS[2].z1-.3,HS[2].T-.6,.3); siteboard(8.0,9.0,0);
},

// burnt out: sooty stone fronts with their arches, roofs broken in, the tall house split down the middle, the bay hanging, balcony rails bent
destroyed1(H){
  const {m,bb,bx,bg,mesh,shade,pick,face,rubble,scorch,J}=H, C=IL(H), RF=roofs(), T=tools(H,C), {X}=T, L=[], HEAP={cols:[...STONE.flatMap(q=>C.soot(q).slice(0,6)),...C.soot(C.BETON),[60,50,42]]};
  scorch(XB,XF+2.4,HS[2].z0,HS[0].z1); bx(XB+.1,XF-.1,0,BASE-.2,HS[2].z0+.1,HS[0].z1-.1,m.dark); T.W.forEach(w=>T.base(w,{cols:C.soot(STONE[w.i])}));
  T.W.forEach((w,k)=>{ const h=HS[w.i],y=w.d-(w.part==='t'?1.2:.5)-(w.i===2?1.2:0),cut=w.i===2&&w.part==='s'?s=>s>h.c?h.T-4.6-(s-h.c)*.5:h.T-1.2:w.i===1&&w.part==='s'?s=>h.T-.8-Math.max(0,s-h.c)*.7:w.part==='t'?s=>w.c+1.9+Math.sin(s*2)*.8:s=>y+Math.sin(s*1.1+k)*.6-(w.i===2&&w.part==='z'?Math.max(0,s)*.35:0); if(w.part==='z'&&w.i===2&&w.c&&w.a>=XS) return; C.brokenwall(w.f,w.a,w.b,cut,{kind:'stone',cols:C.soot(STONE[w.i]),y0:w.c||BASE,rough:.7,holes:T.holesOf(w)}); if(w.part==='s') C.archwins(w.f,w.ar.filter(a=>a[1]<4||w.i<1),w.aw,w.ah,{cols:C.soot(STONE[w.i]),ring:[[170,154,126],[146,130,104]],rw:.26,rd:.26,glass:0}); });
  HS.forEach((h,i)=>{ const S=C.soot(STONE[i]); for(let k=1;k<=h.n;k++) if(!(i===2&&k>3)) C.paving(L,{x0:XB+.3,x1:XF-.3,z0:h.z0+.2,z1:h.z1-.2},BASE+FH*k-.6,BASE+FH*k-.35,{t:1.7,cols:C.soot(C.DECK),tilt:.05,on:(u,v)=>Math.sin(u*7+k*2+i)+Math.cos(v*6+k)>-.5}); T.steps(h,i,.55,i===0); C.archwins(X,[[doorAt(h),BASE]],1.5,2.9,{cols:S,ring:[[170,154,126],[146,130,104]],rw:.34,rd:.34,glass:0,sill:0}); C.brokenroof({...RF[i].top,y:h.E-(i===2?2.6:1.6),keep:i===2?.35:.5,drop:2.4,p:.5}); if(i<2) C.brokenroof({...RF[i].ter,y:h.T-.7,keep:.5,drop:2.6}); C.stringcourse(X,h.z0+.05,h.z1-.05,BASE,{h:.24,d:.3,q:[150,134,108]}); });
  C.solar(-.4,HS[1].c+.4,HS[1].E-1.5,{n:2,k:1.05,burnt:1}); C.solar(-.4,HS[0].c-1.4,HS[0].E-1.5,{n:1,k:1.05,burnt:1}); T.bay({cols:C.soot(STONE[1]),trim:[150,130,104],win:{glass:0}});
  { const y=BASE+FH+.2,h=HS[0]; for(let k=0;k<3;k++) X.bb(L,h.c-2.7+k*1.2,h.c-1.52+k*1.2,y-.2,y,0,.85,shade([150,138,114],.12)); C.ironrail(face('x',XF+.8),h.c-2.7,h.c-.2,y,{h:.95,step:.26,q:[48,46,44]}); for(let k=0;k<5;k++) L.push([bg([XF+.8,y,h.c-.1+k*.3],[XF+1.0+J(.3),y-1.2-J(.5),h.c+.6+k*.35],.035,.035,4),[48,46,44]]); const B=[]; for(let z=h.z0+.4;z<h.c-.4;z+=.95) X.bb(B,z,z+.88,h.T-1.15,h.T-.9,.2,.3,[1,1,1]); mesh(B.map(e=>e[0]),m.team); X.bb(L,h.z0+.3,h.c-.2,h.T-1.2,h.T-.85,-.1,.22,[60,54,48]); }
  for(let i=0;i<8;i++) L.push([bg([-3+i*.9,BASE+3+i%3,-8.6+(i*37%50)/8],[-1+i*.8,BASE+1.2,-7+(i*53%50)/8],.09,.09,4),shade(pick(CHAR),.2)]);
  mesh(L); HS.forEach((h,i)=>rubble(XB+.5,XF-.4,h.z0+.3,h.z1-.3,BASE+1.6+i*.5,80,{ember:.08,...HEAP})); rubble(XF-.4,XF+2.2,HS[2].c-.6,HS[2].z1+.4,1.3,34,HEAP);
},

// low heap of three tones of stone inside the stepped foot, two door arches and the steps still there
destroyed2(H){
  const {m,bx,bg,mesh,shade,pick,rubble,scorch,at,GEO,R,J}=H, C=IL(H), T=tools(H,C), {X}=T, L=[];
  scorch(XB,XF+2.4,HS[2].z0,HS[0].z1); bx(XB+.1,XF-.1,0,1.0,HS[2].z0+.1,HS[0].z1-.1,m.dark); C.paving(L,{x0:XB+.2,x1:XF-.2,z0:HS[2].z0+.2,z1:HS[0].z1-.2},1.0,1.12,{t:1.3,cols:C.soot(C.BETON),v:.3}); T.W.forEach(w=>T.base(w,{cols:C.soot(STONE[w.i])})); T.W.filter(w=>!w.c).forEach(w=>C.brokenwall(w.f,w.a,w.b,s=>BASE+(w.part==='s'?.5:1.0)+Math.sin(s*1.4+w.i)*.4+(w.i===2?.5:0),{kind:'stone',cols:C.soot(STONE[w.i]),y0:BASE,rough:.6}));
  HS.forEach((h,i)=>{ T.steps(h,i,.5,0); if(i!==1) { X.bx(doorAt(h)-1.3,doorAt(h)+1.3,BASE,BASE+2.5,-.4,-.01,m.dark); C.archwins(X,[[doorAt(h),BASE]],1.5,2.7,{cols:C.soot(STONE[i]),ring:[[160,144,116],[138,122,96]],rw:.4,rd:.34,glass:0,sill:0}); } });
  for(let i=0;i<16;i++){ const x=-6+R()*10,z=-8.6+R()*17,a=R()*3.14; L.push([bg([x-Math.cos(a)*1.2,1.6,z-Math.sin(a)*1.2],[x+Math.cos(a)*1.2,2.0+R(),z+Math.sin(a)*1.2],.07,.07,4),shade(pick(i%2?CHAR:[C.REBAR]),.25)]); }
  mesh(L); rubble(XB,XF,HS[2].z0,HS[0].z1,3.0,260,{cols:[...STONE.flatMap(q=>C.soot(q).slice(0,5)),[60,50,42]]}); HS.forEach((h,i)=>rubble(XB+.2,XF-.2,h.z0+.1,h.z1-.1,4.4+i*.3,230,{cols:[...C.soot(STONE[i]),...STONE[i].map(q=>C.K(q,.82)),[60,50,42]]}));
}});
}
