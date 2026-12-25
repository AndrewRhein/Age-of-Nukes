// Garden flats on pilotis (il-flats-garden), 4 × 4 tiles: the Israeli counterpart of the Garden Apartments on the same plan.
// Kept: two long four-storey wings and a taller corner pavilion closing two sides of a green court, its small house on top as the skyline feature,
// stacks of balconies and stairs on the court faces, the low clubhouse with a pergola, garden beds and paths in the court.
// Israeli: the whole block stands on slim columns with the garden running through under it, sand render with white balcony boxes, tall white laundry
// screens of slats between them, windows with half-lowered roller shutters, flat roofs with long rows of solar water heaters, a palm in the court.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, G=3.7, FL=3.05, fy=f=>G+f*FL, E=fy(4), PE=fy(6), HT=PE+4.4;           // open ground floor, storey, wing roof, pavilion roof, top of its stair house
const pav={x0:-20.4,x1:-8,z0:-20.4,z1:-8}, west={x0:-20.4,x1:-8,z0:-8,z1:20.4}, north={x0:-8,x1:20.4,z0:-20.4,z1:-8}, top={x0:-17.6,x1:-11,z0:-17.4,z1:-11.8};
const club={x0:4.6,x1:13.4,z0:7.2,z1:15.8}, CH=4.6, PG=[14.2,17.8,7.6,15.4];             // clubhouse, pergola beside it
const SANDX=[[224,196,148],[214,185,136],[231,205,160],[206,176,128]], CHAR=[[52,48,44],[66,60,54],[42,40,37]], GREY=[[176,174,168],[164,162,156],[186,184,178]];
// what stands on each face: b balcony stacks, l laundry screens, w windows, t stair strips (centres along the face)
const FC={ wx:{B:[-4.4,8.6,17.2],l:[5.2,14.2],w:[-1.2,11.8],t:[2.2]}, nz:{B:[-4.4,8.6,17.2],l:[5.2,14.2],w:[-1.2,11.8],t:[2.2]}, wz:{B:[-16.9],l:[-13.2],w:[-10.4],t:[]}, nx:{B:[-16.9],l:[-13.2],w:[-10.4],t:[]} };
const RF={ west:{kind:'flat',...west,y:E,over:.3,p:.85,ax:'z',cols:SANDX,cap:[244,241,233]}, north:{kind:'flat',...north,y:E,over:.3,p:.85,ax:'x',cols:SANDX,cap:[244,241,233]}, pav:{kind:'flat',...pav,y:PE,over:.3,p:.95,cols:SANDX,cap:[244,241,233]}, top:{kind:'flat',...top,y:HT,over:.4,p:.45,bh:.26,t:1.6}, club:{kind:'flat',...club,y:CH,over:.7,p:.5,bh:.28,t:1.6} };
const BW=4.0, SW1=2.1, TW=3.0, WW=1.9, WH=1.55;

const kit=H=>{ const C=IL(H), {flip}=C, {m,bb,bg,mesh,shade,pick,face,glaze,at,GEO,R,bush}=H;
  const F={wx:face('x',west.x1),nz:face('z',north.z1),wz:face('z',west.z1),nx:face('x',north.x1),px:face('x',pav.x1),pz:face('z',pav.z1),bx:flip(face('x',pav.x0)),bz:flip(face('z',pav.z0))};
  // faces: plane, ends, foot, top, balcony / screen / window / stair centres, floors
  const W=[['wx',-8,20.4,G,E,FC.wx,4,0],['nz',-8,20.4,G,E,FC.nz,4,0],['wz',-20.4,-8,G,E,FC.wz,4,0],['nx',-20.4,-8,G,E,FC.nx,4,0],['px',-20.4,-8,E,PE,{B:[],l:[],w:[-17.6,-14.2,-10.8],t:[]},6,4],['pz',-20.4,-8,E,PE,{B:[],l:[],w:[-17.6,-14.2,-10.8],t:[]},6,4],['bx',-20.4,-8,G,PE,{B:[],l:[-11.6],w:[-18,-14.8],t:[]},6,0],['bz',-20.4,-8,G,PE,{B:[],l:[-11.6],w:[-18,-14.8],t:[]},6,0],['bx',-8,20.4,G,E,{B:[],l:[-1,12.4],w:[-5,3,6.6,9,15.8,18.6],t:[]},4,0],['bz',-8,20.4,G,E,{B:[],l:[-1,12.4],w:[-5,3,6.6,9,15.8,18.6],t:[]},4,0]].map(([f,a,b,y0,y1,c,n,n0])=>({f:F[f],key:f,a,b,y0,y1,...c,n,n0,seen:f[0]!=='b'}));
  const wins=w=>C.grid(w.w,[...Array(w.n-w.n0)].map((_,i)=>fy(i+w.n0)+1.75));
  const holesOf=w=>[...C.holes(wins(w),WW,WH),...w.B.map(s=>[s-BW/2,s+BW/2,w.y0+.02,w.y1-.3]),...w.l.map(s=>[s-SW1/2,s+SW1/2,w.y0+.2,w.y1-.35]),...w.t.map(s=>[s-TW/2,s+TW/2,w.y0,w.y1-.3])];
  const render=(w,o={},y1)=>C.wall(w.f,w.a,w.b,w.y0-.35,y1??w.y1,'sand',{cols:SANDX,len:1.7,h:1.05,holes:holesOf(w),...o});
  // a stack of balcony boxes: white side fins, slabs, solid white guards with a dark slot, sliding doors, a planter on some
  const balcony=(f,s,n,{glass=1,burnt=0,d=1.45,n0=0,cols}={})=>{ const L=[],P=[],a=s-BW/2,b=s+BW/2,q=cols||C.WHITEB,z=()=>shade(pick(q),.07); f.bx(a,b,fy(n0),fy(n)-.3,-.02,.04,m.black); [a,b].forEach(p=>{ for(let k=n0;k<n;k++) for(let j=0;j<2;j++) f.bb(L,p-.13,p+.13,fy(k)-.1+j*FL/2+.01,fy(k)-.1+(j+1)*FL/2-.01,0,d,z()); }); for(let k=n0;k<=n;k++) for(let j=0;j<3;j++) f.bb(L,a+(b-a)*j/3+.01,a+(b-a)*(j+1)/3-.01,fy(k)-.24-(k===n?.2:0),fy(k)-(k===n?.2:0),0,d+(k===n?.12:0),z());
    for(let k=n0;k<n;k++){ const y=fy(k); if(glass) glaze(f,a+.25,b-.25,y+.05,y+2.45,3,1,{warm:.22,fr:0}); [[.02,.58],[.72,.98]].forEach(([u,v])=>{ for(let j=0;j<3;j++) f.bb(L,a+.14+(b-a-.28)*j/3+.01,a+.14+(b-a-.28)*(j+1)/3-.01,y+u,y+v,d-.16,d-.03,z()); }); f.bb(L,a,b,y+.98,y+1.05,d-.2,d+.03,burnt?[90,86,80]:C.WHT); if(!burnt&&glass&&(k+Math.round(Math.abs(s)))%2===0) for(let i=0;i<8;i++){ const p=C.P3(f,a+.5+i*(b-a-1)/7,y+1.12+R()*.12,d-.1),r=.3+R()*.18; P.push([at(GEO(r,r,r),...p,R()*3,R()*3,0),shade(pick(C.LEAFG),.4)]); } } mesh(L); if(P.length) mesh(P,m.leaf); };
  // laundry screen: a tall white frame filled with slats, one field per floor
  const screen=(f,s,y0,n,{n0=0,cols,gone=0}={})=>{ const q=cols||C.WHITEB,L=[],a=s-SW1/2,b=s+SW1/2; f.bx(a,b,fy(n0)+.1,fy(n)-.35,0,.05,m.black); for(let k=n0;k<n;k++){ const y=fy(k)+.18,h=FL-.36; for(let j=0;j<7;j++) if(!(gone&&(j*5+k*3)%4===0)) f.bb(L,a+.1,b-.1,y+h*j/7+.05,y+h*(j+1)/7-.09,.16,.42,shade(pick(q),.09)); } [a,(a+b)/2,b].forEach((p,i)=>{ for(let k=n0;k<n;k++) f.bb(L,p-(i===1?.05:.12),p+(i===1?.05:.12),fy(k)+.1,fy(k+1)-.02-(k===n-1?.3:0),.02,i===1?.46:.52,shade(pick(q),.05)); }); for(let k=n0;k<=n;k++) f.bb(L,a-.12,b+.12,fy(k)-.04-(k===n?.36:0),fy(k)+.16-(k===n?.36:0),.02,.56,shade(pick(q),.05)); mesh(L); };
  // open stairs: white flights behind a row of slim fins, lobby box below
  const stair=(f,s,n,{glass=1,cols}={})=>{ const L=[],q=cols||C.WHITEB,a=s-TW/2,b=s+TW/2; f.bx(a,b,G,fy(n)-.3,-.01,.04,m.black); for(let k=0;k<n*2;k++){ const y=G+k*FL/2,u=k%2?b-.3:a+.3,v=k%2?a+.6:b-.6; f.bar(L,[u,y+.1],[v,y+FL/2],.42,.32,shade(pick(q),.08)); } C.fins(f,a,b,G-.3,fy(n)+(cols?-.4:.95),{step:.75,d:.62,w:.17,cut:2.4,q}); mesh(L); };
  const lobby=(f,s,glass=1)=>{ const o=f.ax==='x'?{x0:f.p-4.2,x1:f.p-.7,z0:s-2.6,z1:s+2.6}:{x0:s-2.6,x1:s+2.6,z0:f.p-4.2,z1:f.p-.7},g=f.ax==='x'?face('x',o.x1):face('z',o.z1),h=[s-1.5,s+1.5,.2,2.8]; if(glass) glaze(g,h[0]+.05,h[1]-.05,.3,2.75,3,1,{warm:.6,fr:0}); C.box(o,.1,G-.4,'smooth',{k:.8,[f.ax==='x'?'hx':'hz']:[h]}); C.brow(f,s-2.2,s+2.2,2.95,{d:1.9}); };
  const legs=(q)=>{ const P=[],r=[-20.4,-16.2,-12.2,-8],S=[-4,0,4.1,8.2,12.2,16.3,20]; const ad=(x,z)=>P.push([Math.min(20,Math.max(-20,x)),Math.min(20,Math.max(-20,z))]); r.forEach((x,i)=>r.forEach((z,j)=>{ if(!(i%3&&j%3)) ad(x-(i===3?.4:0),z-(j===3?.4:0)); })); S.forEach(s=>{ [-20,-14.2,-8.4].forEach(c=>{ ad(c,s); ad(s,c); }); }); C.pilotis(P,.1,G-.36,{r:.3,...(q?{q}:{})}); };
  const plate=(y,o,cols=C.WHITEB)=>{ C.solid(o,y-.36,y-.02,m.slab,.02); C.ring(o,y-.18,{h:.34,d:.2,q:cols[0]}); };
  const ground=()=>{ const L=[]; [pav,west,north].forEach(o=>C.paving(L,o,0,.12,{t:2.1,cols:C.JERP.map(q=>C.K(q,.8)),v:.14})); mesh(L); };
  const hedge=(x0,x1,z0,z1,h=.8)=>{ const L=[],n=Math.max(2,Math.round((x1-x0)*(z1-z0)*2)); for(let i=0;i<n;i++){ const s=.42+R()*.3; L.push([at(GEO(s,s,s),x0+R()*(x1-x0),.25+R()*(h-.3),z0+R()*(z1-z0),R()*3,R()*3,R()*3),shade(pick(C.LEAFG),.5)]); } mesh(L,m.leaf); };
  const cores=(mt=m.black,hw=E,hp=PE,g=0)=>{ C.solid(west,G-.3,hw-.05,mt,-.05-g); C.solid(north,G-.3,hw-.05,mt,-.05-g); C.solid(pav,G-.3,hp-.05,mt,-.05-g); };
  const clubwall=(glass=1,h=CH)=>{ const FX=face('x',club.x1),FZ=face('z',club.z1),px=[[9,1.9],[13.6,1.9]],hx=[[7.9,14.9,.5,3.3]],hz=[[5.8,12.2,1.1,3.3]]; C.solid(club,0,h-.05,m.black,-.03); if(glass){ glaze(FX,8,14.8,.55,3.25,6,2,{warm:.35,fr:0}); glaze(FZ,5.9,12.1,1.15,3.25,5,1,{warm:.3,fr:0}); } C.box(club,.02,h,'white',{core:0,k:.85,hx,hz}); C.ring(club,.3,{h:.5,d:.2,q:C.JER[0]}); };
  const topple=(fn,p,r,c)=>{ const n=H.root.children.length; fn(); const k=H.root.children.slice(n),g=H.group(...p),g2=H.group(-c[0],-c[1],-c[2],g); k.forEach(o=>g2.add(o)); g.rotation.set(...r); };
  return {C,flip,F,W,wins,holesOf,render,balcony,screen,stair,lobby,legs,plate,ground,hedge,cores,clubwall,topple}; };

registerBuilding({ id:'il-flats-garden', name:'Garden Flats on Pilotis', role:'Sand and white flats standing over a garden · 4 × 4 tiles', dist:104, ty:11, seed:102,

build(H){
  const K=kit(H), {C,F,W}=K, {m,face,bb,mesh,shade,pick,bush,tufts}=H, L=[], Q=[];
  K.ground(); K.legs(); K.cores(); [west,north,pav].forEach(o=>K.plate(G,o)); [[F.wx,2.2],[F.nz,2.2]].forEach(([f,s])=>K.lobby(f,s));
  W.forEach(w=>{ K.render(w); C.windows(w.f,K.wins(w),WW,WH,{style:'plain',k:1,ny:1,warm:.18,roll:.6}); w.B.forEach(s=>K.balcony(w.f,s,w.n)); w.l.forEach(s=>K.screen(w.f,s,G,w.n)); w.t.forEach(s=>K.stair(w.f,s,w.n)); });
  [[F.wx,2.2],[F.nz,2.2]].forEach(([f,s])=>{ f.bx(s-TW/2-.1,s+TW/2+.1,E,E+1.3,-1.6,.5,m.slab); C.wall(C.off(f,.5),s-TW/2-.1,s+TW/2+.1,E-.1,E+1.3,'white',{len:1.1,h:.7}); });
  // ---------- roofs with rows of water heaters, stair house on the pavilion ----------
  { const y=C.seamroof(RF.west).top; [-1.4,14].forEach(z=>[-11.4,-16].forEach(x=>C.solar(x,z,y,{n:4,k:1.42}))); C.coolers(-14,6.4,y,{n:3,k:1.2}); }
  { const y=C.seamroof(RF.north).top; [-1.4,14].forEach(x=>[-11.6,-16.4].forEach(z=>C.solar(x,z,y,{n:4,k:1.42,ax:'x'}))); C.coolers(6.4,-14,y,{n:3,ax:'x',k:1.2}); }
  { const y=C.seamroof(RF.pav).top; C.box(top,PE,HT,'white',{k:.9,hx:[[-15.6,-14.2,PE,PE+2.4]],hz:[[-16.4,-12.4,PE+1.9,PE+3.1]]}); H.glaze(face('z',top.z1),-16.3,-12.5,PE+1.95,PE+3.05,4,1,{warm:.4,fr:0}); face('x',top.x1).bb(L,-15.5,-14.3,PE,PE+2.35,.02,.14,C.GREENDK); const t=C.seamroof(RF.top).top; C.solar(-14.3,-14.6,t,{n:2,k:1.35}); C.aerials(-16.6,-14.8,t,{n:2,h:4.6,step:3}); C.solar(-9.9,-13.6,y,{n:3,k:1.2}); C.coolers(-14.4,-9.8,y,{n:3,ax:'x',k:1.2}); }
  // ---------- clubhouse with its pergola ----------
  { K.clubwall(); const y=C.seamroof(RF.club).top; C.solar(9.6,11.4,y,{n:3,k:1.35}); C.coolers(6.2,9.2,y,{n:1,k:1.1}); C.pergola(...PG,.1,3.4,{ax:'x',vine:2,q:[246,243,236],step:.7}); C.paving(L,{x0:13.4,x1:18.2,z0:7,z1:16},0,.12,{t:1.5,cols:C.JERP}); }
  // ---------- court: path, beds, palm, garden running in under the block ----------
  { for(let i=0;i<7;i++) bb(L,-6.2+i*1.5,-4.8+i*1.5,0,.09,10.6,12.2,shade(C.JERP[i%3],.14)); for(let i=0;i<8;i++) bb(L,8.2,9.8,0,.09,-6+i*1.6,-4.5+i*1.6,shade(C.JERP[i%3],.14)); [[-4.4,1.6,-3.8,-1.2],[-4.4,1.6,1.4,4.0]].forEach(([a,b,c,d])=>{ bb(L,a,b,0,.42,c,d,shade(C.JERP[1],.05)); bb(L,a+.25,b-.25,.42,.5,c+.25,d-.25,[96,74,52]); const B=[]; for(let x=a+.8;x<b;x+=1.2) bush(B,x,.6,(c+d)/2,.7,.5,1.1,4); mesh(B,m.leaf); });
    C.palm(4.2,2.4,7.4,{k:1.5}); K.hedge(-19.6,-17,6,19,.9); K.hedge(-12,-9,9,19,.8); K.hedge(9,19,-12,-9,.8); K.hedge(6,19,-19.6,-17,.9); K.hedge(-19.4,-14,-9,4,.8); }
  mesh(L); if(Q.length) mesh(Q,m.sign); tufts([[17.4,2.2],[1.6,18],[19.8,5.4],[-6.4,19.4]]);
},

// 1: ground slabs, the first rows of columns with starter bars, blocks and bars in the court
build1(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard}=H, L=[]; [west,north,pav].forEach(o=>C.solid(o,0,.3,m.slab)); [west,north,pav].forEach(o=>C.paving(L,o,.3,.42,{t:2.4,cols:C.BETON})); C.solid(club,0,.4,m.slab);
  const S=[-20,-16.2,-12.2,-8.4,-4,0,4.1,8.2,12.2,16.3,20]; S.forEach((s,i)=>[[-20,s],[-14.2,s],[-8.4,s],[s,-20],[s,-14.2],[s,-8.4]].forEach(([x,z],k)=>{ if(k>2&&x<-8) return; const h=i<5&&k<3||k>2&&i<7?3.2:1; bb(L,x-.27,x+.27,.4,h,z-.27,z+.27,shade(pick(C.BETON),.12)); [-.12,.12].forEach(o=>bb(L,x+o-.035,x+o+.035,h,h+1,z-.035,z+.035,C.REBAR)); }));
  C.paving(L,{x0:-20.4,x1:-8,z0:-20.4,z1:-13.6},G-.36,G-.1,{t:2.6,cols:C.BETON}); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,-4+i*1.25,-2.85+i*1.25,k*.55,.52+k*.55,-3+j*1.3,-1.8+j*1.3,shade(pick(C.BLOCK).map(q=>q*1.5),.12)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,-4+i*.28,-3.88+i*.28,.3+k*.2,.44+k*.2,3.4,11.4,shade(C.REBAR,.3)); [4.6,10].forEach(z=>bb(L,-4.2,-1.6,0,.3,z-.15,z+.15,[150,116,74])); mesh(L); siteboard(16.6,3.4,0);
},
// 2: concrete skeletons on their columns to full height, grey blocks climbing the west wing, crane in the elbow
build2(H){
  const K=kit(H), {C,W}=K, {m,bb,bg,mesh,shade,pick,siteboard,scaffold,lattice,add,cy,face}=H, L=[], GB=C.BLOCK.map(q=>C.K(q,1.5)), inn=o=>({x0:o.x0+.3,x1:o.x1-.3,z0:o.z0+.3,z1:o.z1-.3});
  K.ground(); K.legs(C.BETON); [west,north,pav].forEach(o=>K.plate(G,o,C.BETON)); C.cframe(inn(west),[1,2,3,4].map(fy),{y0:G,nx:3,nz:7,w:.4}); C.cframe(inn(north),[1,2,3].map(fy),{y0:G,nx:7,nz:3,w:.4}); C.cframe(inn(pav),[1,2,3,4,5,6].map(fy),{y0:G,nx:3,nz:3,w:.4});
  C.solid(west,G-.2,fy(2)-.3,m.black,-.6); W.filter(w=>['wx','wz'].includes(w.key)).forEach(w=>{ w.f.bx(w.a+.1,w.b-.1,G,fy(2)-.1,-.5,-.02,m.black); C.wall(w.f,w.a,w.b,G-.3,fy(2),GB,{len:.95,h:.46,d1:.08,gap:.05,holes:K.holesOf(w)}); }); C.solid(club,0,.4,m.slab); C.box(club,.4,1.8,GB,{len:.95,h:.46,core:m.slab});
  { const A=[],X=-5.2,Z=-5.2,t=PE+11,Y=[222,160,38]; lattice(A,[X,0,Z],[X,t,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,[X,t+1,Z-5],[X,t+1,Z+18],[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[150,148,142]); bb(A,X-1,X+1,t-.6,t+1.4,Z-5.2,Z-3.2,[186,184,178]); bb(A,X+.7,X+2.1,t-1.7,t+.3,Z-.7,Z+.7,Y); [Z+16,Z-4.6].forEach(q=>A.push([bg([X,t+5,Z],[X,t+1.6,q],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>A.push([bg([X,t+1.6,Z+o],[X,t+5,Z],.14,.14,4),Y])); A.push([bg([X,t+.4,Z+12],[X,E+4,Z+12],.06,.06,4),[40,40,40]]); bb(A,X-.8,X+.8,E+2.8,E+4,Z+10.6,Z+13.4,shade(C.WHITEB[0],.1)); mesh(A); add(cy(.24,.24,.6,8),m.team,X,t+5.3,Z); }
  scaffold(face('z',west.z1),-20,-8.4,fy(3),.3); siteboard(16.6,3.4,0);
},
// 3: rendered in sand, screens and stairs up, balconies only on the lower floors, north roof being cast, no gear
build3(H){
  const K=kit(H), {C,F,W}=K, {m,mesh,siteboard,scaffold,face}=H, L=[]; K.ground(); K.legs(); K.cores(); [west,north,pav].forEach(o=>K.plate(G,o)); [[F.wx,2.2],[F.nz,2.2]].forEach(([f,s])=>K.lobby(f,s,0));
  W.forEach(w=>{ if(w.key==='nz'||w.key==='nx') C.wall(w.f,w.a,w.b,w.y0-.35,w.y1,C.BLOCK.map(q=>C.K(q,1.5)),{len:.95,h:.46,d1:.08,gap:.05,holes:K.holesOf(w)}); else K.render(w); for(let k=1;k<w.n-w.n0;k++) w.f.bb(L,w.a+.1,w.b-.1,w.y0+k*FL-.22,w.y0+k*FL+.02,0,.12,C.BETON[k%4]); w.f.bx(w.a+.1,w.b-.1,w.y0,w.y1-.4,-.1,.02,m.black); w.B.forEach(s=>K.balcony(w.f,s,w.key[0]==='n'?1:3,{glass:0})); if(w.key[0]!=='n') w.l.forEach(s=>K.screen(w.f,s,G,w.n)); w.t.forEach(s=>K.stair(w.f,s,w.n)); });
  C.seamroof(RF.west); C.roofframe({...RF.north,part:.5,prop:.4}); C.seamroof({...RF.pav,band:0}); C.cframe({x0:top.x0,x1:top.x1,z0:top.z0,z1:top.z1},[HT],{y0:PE,nx:2,nz:2,w:.4,slabs:0,props:0}); K.clubwall(0); C.roofframe({...RF.club,part:.5,prop:.4}); mesh(L); scaffold(F.nx,-20,-8.4,E-.6,.3); siteboard(16.6,3.4,0);
},

// hit: the elbow and the north wing torn open, white balcony boxes and screens hanging on ragged sand walls, part of the block down on broken columns
destroyed1(H){
  const K=kit(H), {C,F,W}=K, {m,bb,bg,at,GEO,J,mesh,shade,pick,face,rubble,scorch,trim}=H, L=[], S2=C.soot(SANDX).concat(SANDX.map(q=>C.K(q,.72))), SW=C.soot(C.WHITEB).concat(C.WHITEB.map(q=>C.K(q,.8))), HP={cols:[...S2,...C.soot(C.BETON),...SW]};
  scorch(-20.6,-7,-20.6,20.6); scorch(-8,20.6,-20.6,-7); K.ground(); K.legs(SW); [west,pav].forEach(o=>K.plate(G,o,SW)); K.plate(G,{...north,x1:11},SW); C.solid(west,G,fy(1)+1,m.dark,-1); C.solid({...north,x1:10},G-.2,G+.9,m.dark,-1); C.solid(pav,G,fy(3),m.dark,-1);
  const hf={ wx:s=>s<0?9.5+Math.sin(s):14.6-Math.abs(s-12)*.22+Math.sin(s*1.1)*.8, nz:s=>s>10?3.8:9.6+Math.sin(s*.8)*1.8, wz:s=>14.4+Math.sin(s*1.4)*.8, nx:s=>0, px:s=>s>-12?14.5:18+Math.sin(s), pz:s=>s>-11.5?13.5:17.5+Math.sin(s*1.2), bx:s=>s<-8?19.6-Math.abs(s+15)*.5:13+Math.sin(s*.6)*1.4, bz:s=>s<-8?19-Math.abs(s+15)*.4:s<9?11.6+Math.sin(s*.5)*1.6:6.4 };
  W.forEach(w=>{ const h=hf[w.key]; if(w.key==='nx') return; const y0=w.key==='px'||w.key==='pz'?fy(1):w.y0-.3; C.brokenwall(w.f,w.a,w.key==='nz'?11:w.b,h,{kind:SANDX,cols:S2.concat(C.BLOCK),t:.6,keep:.82,y0,holes:K.holesOf(w)}); w.B.forEach(s=>{ const n=Math.floor((h(s)-G)/FL); if(n>0&&!(w.key==='nz'&&s>10)) K.balcony(w.f,s,n,{glass:0,burnt:1,cols:SW}); }); w.l.forEach(s=>{ const n=Math.floor((h(s)-G+.4)/FL); if(n>0&&w.seen&&!(w.key==='nz'&&s>10)) K.screen(w.f,s,G,n,{cols:SW,gone:1}); }); });
  K.stair(F.wx,2.2,3,{cols:SW}); C.fins(F.nz,2.2-TW/2,2.2+TW/2,G-.3,fy(2),{step:.75,d:.62,w:.17,q:SW});
  [1,2,3].forEach(k=>{ C.paving(L,{x0:-19.8,x1:-8.6,z0:-19.8,z1:19.8},fy(k)-.4,fy(k)-.1,{t:2.4,cols:C.soot(C.BETON),v:.2,tilt:.06,on:(u,v)=>v<.3?k<4&&Math.sin(u*9+k)>-.6:Math.sin(u*7+k*2)+Math.cos(v*13+k)>-.5-(k<2?1:0)}); }); C.paving(L,{x0:-7.6,x1:10.6,z0:-19.8,z1:-8.6},fy(1)-.4,fy(1)-.1,{t:2.4,cols:C.soot(C.BETON),v:.2,tilt:.07,on:(u,v)=>Math.sin(u*8)+Math.cos(v*6)>-.7});
  C.brokenroof({...RF.west,z0:4,y:E-2.2,keep:.55,drop:6}); C.brokenroof({...RF.pav,y:PE-5.4,keep:.4,drop:8}); C.solar(-11.6,13.6,E-2.1,{n:3,k:1.42,burnt:1}); C.cframe({x0:-19.6,x1:-9,z0:-19.6,z1:-9},[fy(4),fy(5)],{y0:fy(3),nx:3,nz:3,w:.4,slabs:0,props:0});
  // the far end of the north wing down on its columns: tilted slabs and a balcony stack
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<5;j++) if((i*3+j+k)%6) L.push([at(GEO(2.7,.34,2.2),12.4+i*2.6+J(.2),1.2+k*1.5+(2-i)*.9+J(.2),-19+j*2.4,J(.08),J(.05),-.34+J(.05)),shade(pick(i%2?SW:C.soot(C.BETON)),.15)]); C.brokenwall(F.bz,11,20.2,s=>5.4-(s-11)*.3,{kind:SANDX,cols:S2,t:.6});
  K.topple(()=>{ const A=[]; [0,2.6,5.2].forEach(y=>bb(A,-1.7,1.7,y,y+.24,0,1.6,shade(SW[1],.1))); [-1.7,1.7].forEach(x=>bb(A,x-.13,x+.13,0,5.4,0,1.6,shade(SW[0],.1))); [0,2.6].forEach(y=>bb(A,-1.6,1.6,y+.24,y+1.1,1.4,1.56,shade(SW[2],.1))); mesh(A); },[13.6,1.6,-6.4],[-1.25,.2,.1],[0,1,0]);
  C.brokenwall(face('x',club.x1),club.z0,club.z1,s=>2.8+Math.sin(s*1.6)*1.1,{kind:'white',cols:SW,holes:[[7.9,14.9,.5,3.3]]}); C.brokenwall(face('z',club.z1),club.x0,club.x1,s=>3.4-Math.abs(s-8)*.3,{kind:'white',cols:SW,holes:[[5.8,12.2,1.1,3.3]]}); C.brokenwall(C.flip(face('x',club.x0)),club.z0,club.z1,s=>3.4,{kind:'white',cols:SW}); C.brokenroof({...RF.club,y:CH-1.6,keep:.4,drop:2.6}); [[14.4,7.8],[17.6,15.2]].forEach(([x,z])=>bb(L,x-.11,x+.11,0,3,z-.11,z+.11,shade(SW[1],.1)));
  mesh(L); trim(F.wz,-13.8,-9.2,12.9,.3); rubble(-20,-8.4,-20,-7,9,110,{ember:.1,...HP}); rubble(-19.6,-8.6,-6,19.6,7,110,{ember:.06,...HP}); rubble(-8,20,-20,-7.6,8.4,230,{ember:.08,...HP}); rubble(club.x0,club.x1,club.z0,club.z1,1.8,50,HP);
},

// low heap along the L, stumps of the white columns still in rows, a slat screen lying on top
destroyed2(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,rubble,scorch,face}=H, S2=C.soot(SANDX).concat(SANDX.map(q=>C.K(q,.75))), SW=C.soot(C.WHITEB).concat(C.WHITEB.map(q=>C.K(q,.85))), HP={cols:[...S2,...SW,...C.soot(C.BETON)]};
  scorch(-20.6,-7,-20.6,20.6); scorch(-8,20.6,-20.6,-7); K.ground(); const P=[],h=[]; [-4,0,4.1,8.2,12.2,16.3,20].forEach((s,i)=>{ P.push([-8.4,s,i],[s,-8.4,i+3],[-20,s,i+1],[s,-20,i+2]); }); P.forEach(([x,z,i])=>C.pilotis([[x,z]],.1,1+(i*7%5)*.5,{r:.3,q:SW}));
  const o={kind:SANDX,cols:S2,t:.6}; C.brokenwall(F.px,-20.4,-8,s=>2.8+Math.sin(s),o); C.brokenwall(F.pz,-20.4,-8,s=>2.4+Math.sin(s*1.3),o); C.brokenwall(F.bx,-20.4,2,s=>3-Math.abs(s+12)*.1,o); C.brokenwall(F.bz,-20.4,2,s=>2.8-Math.abs(s+12)*.1,o);
  rubble(-20.4,-7.6,-20.4,-7.6,5.4,150,HP); rubble(-20.2,-7.8,-9,20.2,3.8,240,HP); rubble(-9,20.2,-20.2,-7.8,3.8,240,HP); rubble(club.x0,club.x1,club.z0,club.z1,1.6,70,HP);
  K.topple(()=>{ const L=[]; for(let k=0;k<2;k++) for(let j=0;j<7;j++) bb(L,-1,1,k*3+j*.4,k*3+j*.4+.24,-.1,.12,shade(pick(SW),.1)); [-1.1,1.1].forEach(x=>bb(L,x-.12,x+.12,-.2,5.9,-.14,.2,shade(SW[1],.08))); mesh(L); },[-13.6,3.3,8],[-1.3,.5,0],[0,3,0]); K.topple(()=>{ const L=[]; for(let j=0;j<14;j++) bb(L,-1,1,j*.4,j*.4+.24,-.1,.12,shade(pick(SW),.1)); [-1.1,1.1].forEach(x=>bb(L,x-.12,x+.12,-.2,5.9,-.14,.2,shade(SW[1],.08))); mesh(L); },[7,3.2,-13.4],[-1.3,-.7,0],[0,3,0]);
}});
}
