// Vaulted mill lofts (ir-flats-loft), 4 × 4 tiles: the Iranian counterpart of the Warehouse Lofts on the same plan.
// Kept: the long six-storey brick mill with a big window in every bay, balconies bolted on, the glass penthouse on the roof, the old engine hall on the
// sunlit side as the lobby with its tall window, the round chimney beside it as the landmark.
// Iranian: buff brick with glazed diamonds and pointed windows, a roof of seven brick vaults side by side with tiled ends, a turquoise vault over the penthouse and
// over the engine hall, tile bands, a round brick chimney with rings of tile, carpets hung over the balconies.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-14, MX1=10.2, MZ0=-20.1, MZ1=20.1, G0=5.2, FH=4.2, NF=6, fy=f=>f?G0+(f-1)*FH:0, ME=fy(6)+.4;                  // mill: floor levels (0 = street), springing of the vaults
const AX1=20, AZ0=-6, AZ1=12, AZC=3, AE=11.6, AH=8.4;                                                                    // engine hall: front, sides, eave, height of its vault
const CX=16.0, CZ=-11.8, CB=6.6, CH=48, NB=8, E=(MZ1-MZ0)/NB, EZ=(MX1-MX0)/5;                                           // chimney: centre, plinth, top; bays along the two streets
const PH0={x0:-9.6,x1:3.2,z0:-15.2,z1:7.2}, PE=ME+5.6;                                                                 // penthouse, springing of its vault
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, hall={x0:MX1,x1:AX1,z0:AZ0,z1:AZ1}, WW=3.3, WH=2.95;
const VR={kind:'vault',...main,y:ME,h:3.5,n:7,ax:'x'};
// ---------- helpers shared by the Iranian flats and shops (same text in each file). W: one wall
// {f,a,b,c foot,d top,kind,k,glaze,ft rustic foot, g:[{P,w,h,...}] arched windows, e:[{s0,s1,y0,y1,nx,ny,...}] deep bays, x: more holes, fr:[[y,h]] friezes, cut:[[s0,s1]], far} ----------
const works=H=>{
  const C=IR(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J,PI}=H, {flip}=C, DK=[52,60,66];
  const X=p=>face('x',p), Z=p=>face('z',p), Xn=p=>flip(face('x',p)), Zn=p=>flip(face('z',p)), row=(a,b,n,y)=>[].concat(y).flatMap(q=>Array.from({length:n},(_,i)=>[a+(b-a)*(i+.5)/n,q]));
  const holes=w=>[...(w.g||[]).flatMap(q=>C.archholes(q.P,q.w,q.h)),...(w.e||[]).map(q=>[q.s0,q.s1,q.y0,q.y1]),...(w.x||[])];
  const skin=(w,{y0=w.c||0,y1=99,raw=0}={})=>{ const t=Math.min(y1,w.d),hs=holes(w); let c=y0; if(w.ft&&c<w.ft){ const u=Math.min(t,w.ft); C.wall(w.f,w.a,w.b,c+.02,u,raw?'buff':'base',raw?{cols:C.RAW,k:1.3,holes:hs}:{k:.9,holes:hs,cols:w.fc||C.BASE}); c=u; } if(t-c>.3) C.wall(w.f,w.a,w.b,c+.02,t,raw?'buff':w.kind||'buff',raw?{cols:C.RAW,k:1.3,holes:hs}:{k:w.k||1.15,glaze:w.far?0:w.glaze||0,holes:hs,...(w.o||{})}); };
  const open=(w,{glass=1,raw=0,y0=-1,y1=99}={})=>{ (w.g||[]).forEach(q=>{ const P=q.P.filter(p=>p[1]>=y0&&p[1]+q.h<y1); if(!P.length) return; const {P:_,w:ww,h:hh,...o}=q; if(w.far) return C.windows(w.f,P.map(([s,y])=>[s,y+hh/2]),ww,hh,{style:'plain',nx:2,ny:2,warm:.1}); C.archwins(w.f,P,ww,hh,{warm:.18,...o,...(glass?{}:{fill:'dark'}),...(raw?{tile:0,ring:C.RAW,frame:0}:{})}); }); (w.e||[]).forEach(q=>{ const f=(q.y1-q.y0)/q.ny,n=Math.min(q.ny,Math.floor((Math.min(y1,w.d)-q.y0)/f+.05)); if(n<1) return; const {s0,s1,y0:_,y1:__,...o}=q; C.eggcrate(w.f,s0,s1,q.y0,q.y0+n*f,{cols:C.TRAV,t:.45,d:.7,warm:.18,...o,ny:n,...(glass?{}:{glass:0}),...(raw?{tile:0,cols:C.CONCS,ring:null}:{})}); }); };
  const bands=(w,{upto=99,burnt=0}={})=>(w.fr||[]).forEach(([y,h,pat])=>{ if(y>upto) return; let a=w.a; [...(w.cut||[]).filter(c=>c[2]===undefined||y<c[2]),[w.b,w.b]].forEach(([p,q])=>{ if(p-a>.6) C.frieze(w.f,a,p,y,{h,pat:pat||'chain',burnt}); a=q; }); });
  const wreck=(w,hf,{cols,kind=w.kind||'buff',win=1,...o}={})=>{ if(!hf) return; const hs=holes(w); C.brokenwall(w.f,w.a,w.b,hf,{kind,y0:w.c||0,t:.6,rough:.8,...(cols?{cols}:{}),holes:hs,...o}); if(win&&!w.far) (w.g||[]).forEach(q=>{ const P=q.P.filter(([s,y])=>y+q.h+.5<hf(s)); if(P.length) C.archwins(w.f,P,q.w,q.h,{fill:'dark',burnt:1,rw:q.rw,sill:0}); }); if(win) (w.e||[]).forEach(q=>{ const f=(q.y1-q.y0)/q.ny,n=Math.min(q.ny,Math.floor((hf((q.s0+q.s1)/2)-q.y0)/f)); if(n>0) C.eggcrate(w.f,q.s0,q.s1,q.y0,q.y0+n*f,{nx:q.nx,ny:n,d:q.d||.7,t:q.t||.45,cols:C.TRAV.map(z=>C.K(z,.72)),ring:null,tile:0,glass:0,gone:.16}); }); };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,c=[0,0,0],s=1)=>{ const n=H.root.children.length; fn(); const K=H.root.children.slice(n),g=H.group(...p),g2=H.group(-c[0],-c[1],-c[2],g); K.forEach(k=>g2.add(k)); g.rotation.order='YXZ'; g.rotation.set(...r); g.scale.setScalar(s); return g; };
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  const crane=(x,z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,x+Math.min(u0*ux,u1*ux),x+Math.max(u0*ux,u1*ux),y0,y1,z-w,z+w,q):bb(A,x-w,x+w,y0,y1,z+Math.min(u0*uz,u1*uz),z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[x+u*ux,y,z+u*uz]; lattice(A,[x,0,z],[x,top,z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,x-1.4,x+1.4,0,.6,z-1.4,z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([x,top+1.4,z],[x,top+4.3,z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.RAW[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.CONCS),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); if(L.length) mesh(L); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}), slab=(o,h=.45)=>{ const L=[]; C.solid(o,0,h,m.slab,-.02); C.paving(L,{...o,x0:o.x0+.05,x1:o.x1-.05,z0:o.z0+.05,z1:o.z1-.05},h-.02,h+.1,{t:2.4,cols:C.CONCS}); mesh(L); }, core=(o,y1,y0=0,mt=m.black,g=.04)=>C.solid(o,y0,y1-.05,mt,-g);
  // hanging garden: green trailing down over the edge of F between s0 and s1 from y, drop = longest strand
  const greens=(L,F,s0,s1,y,{drop=1.4,d=.5,bloom=.14,n}={})=>{ n=n||Math.max(2,Math.round((s1-s0)*2.1)); for(let i=0;i<n;i++){ const s=s0+(s1-s0)*(i+.5)/n+J(.2),l=drop*(.25+.75*R()); for(let k=0;k<l+.5;k+=.5){ const r=.5+R()*.35-k*.08; L.push([at(GEO(r,r,r),...C.P3(F,s+J(.2),y+.25-k,d+J(.14)),R()*3,R()*3,0),R()<bloom?shade(pick([[214,60,70],[232,112,120],[240,168,60]]),.12):shade(pick([[74,124,52],[92,142,60],[58,104,46],[110,156,72]]),.25)]); } } };
  return {C,flip,X,Z,Xn,Zn,row,holes,skin,open,bands,wreck,tip,rub,crane,pallet,bars,plates,inn,slab,core,greens,DK};
};
const kit=H=>{
  const O=works(H), {C,X,Z,Xn,Zn,row}=O, {m,mesh,bb,shade,pick,bg}=H, fl=[0,1,2,3,4,5], sx=j=>MZ0+(j+.5)*E, sz=j=>MX0+(j+.5)*EZ, wy=k=>fy(k)+(k?.72:.5);
  const inHall=(s,k)=>s>AZ0-1.5&&s<AZ1+1.5&&fy(k)<(Math.abs(s-AZC)>6?AE+3:AE+AH-1), win={w:WW,h:WH,nx:4,ny:2,rw:.36}, base={k:1.12,glaze:3,ft:1.0};
  const W=[ {f:X(MX1),a:MZ0,b:MZ1,d:ME,...base,g:[{P:fl.flatMap(k=>[...Array(NB)].map((_,j)=>[sx(j),wy(k)]).filter(([s])=>!inHall(s,k))),...win}],fr:[[G0-.35,.9],[ME-.65,1.05]],cut:[[AZ0-.1,AZ1+.1,AE]]}, {f:Z(MZ1),a:MX0,b:MX1,d:ME,...base,g:[{P:fl.flatMap(k=>[0,1,2,3,4].map(j=>[sz(j),wy(k)])),...win}],fr:[[G0-.35,.9],[ME-.65,1.05]]},
    {f:Xn(MX0),a:MZ0,b:MZ1,d:ME,...base,far:1,g:[{P:fl.flatMap(k=>[...Array(NB)].map((_,j)=>[sx(j),wy(k)])),w:2.6,h:2.6}]}, {f:Zn(MZ0),a:MX0,b:MX1,d:ME,...base,far:1,g:[{P:fl.flatMap(k=>[0,1,2,3,4].map(j=>[sz(j),wy(k)])),w:2.6,h:2.6}]} ];
  const HW=[ {f:X(AX1),a:AZ0,b:AZ1,d:AE,...base,g:[{P:[[AZ0+2.6,1.2],[AZ1-2.6,1.2]],w:2.5,h:7.2,nx:3,ny:4,rw:.36}],x:[[AZC-4.6,AZC+4.6,0,AE+4]],fr:[[AE-.6,1.0]],cut:[[AZC-4.7,AZC+4.7]]}, {f:Z(AZ1),a:MX1,b:AX1,d:AE,...base,g:[{P:[[12.7,1.2],[17.4,1.2]],w:2.5,h:7.2,nx:3,ny:4,rw:.36}],fr:[[AE-.6,1.0]]}, {f:Zn(AZ0),a:MX1,b:AX1,d:AE,...base,g:[]} ];
  // travertine piers between the bays
  const piers=(y1=99,cols=C.TRAV)=>{ const L=[],p=(F,s,t)=>{ for(let y=0;y<t-.1;y+=2.1) F.bb(L,s-.42,s+.42,y+.01,Math.min(t,y+2.1)-.01,0,.42,shade(pick(cols),.07)); }; const t=Math.min(y1,ME-1.35); for(let j=0;j<=NB;j++){ const s=Math.min(MZ1-.42,Math.max(MZ0+.42,MZ0+j*E)); if(s>AZ0-.5&&s<AZ1+.5){ const L0=AE+AH*(1-Math.abs(s-AZC)/9)+.3; if(t>L0) for(let y=L0;y<t-.1;y+=2.1) X(MX1).bb(L,s-.42,s+.42,y+.01,Math.min(t,y+2.1)-.01,0,.42,shade(pick(cols),.07)); } else p(X(MX1),s,t); } for(let j=0;j<=5;j++) p(Z(MZ1),Math.min(MX1-.42,Math.max(MX0+.42,MX0+j*EZ)),t); mesh(L); };
  // balcony: slab on brackets, lattice guard in turquoise, on some a carpet
  const balcony=(f,s,k,{w=3.9,d=1.5,rug=-1,q=C.TURQ,burnt=0}={})=>{ const L=[],a=s-w/2,b=s+w/2,y=fy(k)+.3,c=burnt?C.soot(C.TRAV):C.TRAV; f.bb(L,a-.1,b+.1,y-.28,y,.1,d+.1,shade(pick(c),.05)); [a+.4,b-.4].forEach(p=>f.bb(L,p-.14,p+.14,y-.85,y-.28,.05,d*.65,shade(pick(c),.05))); f.bb(L,a,b,y+1.1,y+1.24,d-.16,d+.06,burnt?[90,84,74]:C.CREAM[0]); [a,b-.14].forEach(p=>f.bb(L,p,p+.14,y,y+1.1,.1,d,burnt?[90,84,74]:C.CREAM[1])); C.gereh(L,f,a+.1,b-.1,y,y+1.1,{size:1.1,q:burnt?C.soot(q):q,d0:d-.12,t:.13,dd:.12}); mesh(L); if(rug>=0) C.carpet(C.off(f,d+.02),s,y+.05,1.7,2.4,{seed:rug}); };
  const vaults=(o={})=>C.barrel(MX0,MX1,MZ0,MZ1,ME,{ax:'x',n:7,h:VR.h,kind:'brick',ends:'tile',ov:.35,...o});
  const pent=({glass=1,part='done',share}={})=>{ const p=PH0; H.block(p.x0+.05,p.x1-.05,p.z0+.05,p.z1-.05,ME,PE,m.black); if(part==='done'||!glass){ C.eggcrate(X(p.x1),p.z0,p.z1,ME+1.4,PE,{nx:8,ny:1,d:.5,t:.4,cols:C.TRAV,sill:.05,glass,warm:.3}); C.eggcrate(Z(p.z1),p.x0,p.x1,ME+1.4,PE,{nx:4,ny:1,d:.5,t:.4,cols:C.TRAV,sill:.05,glass,warm:.3}); C.wall(Xn(p.x0),p.z0,p.z1,ME,PE,'trav',{}); C.wall(Zn(p.z0),p.x0,p.x1,ME,PE,'trav',{}); } C.barrel(p.x0-.2,p.x1+.4,p.z0-.2,p.z1+.4,PE,{ax:'z',n:1,h:6.6,kind:'turq',ends:'tile',part,...(share?{share}:{})}); if(part==='done'){ C.teamline(X(p.x1+.75),p.z0,p.z1,PE+.15,{h:.42}); } };
  const hallv=(o={})=>C.barrel(MX1-.2,AX1,AZ0-.1,AZ1+.1,AE,{ax:'x',n:1,h:AH,kind:'turq',ends:'tile',...o});
  const portal=(o={})=>C.iwan(X(AX1),AZC,9.2,AE+3.6,{d:.9,bk:.8,yb:AE,b:1.1,aw:5.4,ah:AE-1.6,merlons:0,team:1,...o});
  const hcore=(y=AE)=>H.block(MX1,AX1-.05,AZ0+.05,AZ1-.05,0,y-.05,m.black);
  const plinth=(raw=0,h=CB)=>{ const o={x0:CX-3,x1:CX+3,z0:CZ-3,z1:CZ+3}; C.box(o,.02,h,'buff',raw?{cols:C.RAW,k:1.3,core:m.slab}:{glaze:3,core:m.slab}); if(!raw&&h>=CB){ C.friezering(o,CB-.7,{h:.95}); C.flatroof({...o,y:CB,over:.25,p:.35,band:0}); } };
  const stack=(h=CH,o={})=>C.bstack(CX,CZ,h,2.35,{y0:CB-.1,rings:[.2,.44,.68],glaze:0,...o});
  return {...O,W,HW,sx,sz,piers,balcony,vaults,pent,hallv,portal,hcore,plinth,stack}; };
const BZ=[[0,2,0],[4,2,-1],[0,4,-1],[4,4,1],[2,3,2],[1,5,-1],[3,5,3]], BXS=[[0,2,-1],[1,3,1],[0,4,2],[2,5,-1],[7,2,3],[7,4,-1],[5,5,0]];

registerBuilding({ id:'ir-flats-loft', name:'Vaulted Mill Lofts', role:'Old brick mill with rows of vaults, now flats · 4 × 4 tiles', dist:114, ty:18, seed:211,

build(H){
  const K=kit(H), {C,W,HW}=K, {tufts}=H; K.core(main,ME); W.forEach(w=>{ K.skin(w); K.open(w); K.bands(w); }); K.piers(); BZ.forEach(([j,k,r])=>K.balcony(K.Z(MZ1),K.sz(j),k,{rug:r})); BXS.forEach(([j,k,r])=>K.balcony(K.X(MX1),K.sx(j),k,{rug:r}));
  C.teamline(C.off(K.X(MX1),.3),MZ0,MZ1,ME+.12,{h:.42}); C.teamline(C.off(K.Z(MZ1),.3),MX0,MX1,ME+.12,{h:.42}); K.vaults(); K.pent(); K.hcore(); HW.forEach(w=>{ K.skin(w); K.open(w); K.bands(w); }); K.hallv(); K.portal(); K.plinth(); K.stack(); H.stairs(K.X(AX1+.9),AZC-3,AZC+3,0,2,.15,.45,C.TRAV[1]);
  tufts([[20.6,-7.2],[11,19.4],[20.6,13.2],[-13,20.8],[19.4,-15.6]]);
},
// 1: slabs, brick courses all round, columns with bars, foot of the chimney, bricks and tiles on site
build1(H){
  const K=kit(H), {C,W,HW}=K, {m}=H; [main,hall].forEach(o=>K.slab(o)); [...W,...HW].forEach((w,i)=>{ const h=[2.0,3.0,1.8,2.4,1.2,1.4,1.8][i]; w.f.bx(w.a+.1,w.b-.1,.1,h-.1,-.6,-.02,m.slab); K.skin({...w,ft:0,g:[]},{raw:1,y1:h}); }); C.cframe(K.inn(main,.6),[G0],{y0:.5,nx:5,nz:8,upto:.95,w:.7,slabs:0,props:0}); K.plinth(1,3.4); K.pallet(-4,4,.5,C.RAW); K.pallet(-7,4,.5,C.RAW); K.pallet(-4,8,.5,C.TURQ); K.pallet(-7,8,.5,C.TRAV); K.bars(-3,-10,.5); H.siteboard(20,-16.4,0);
},
// 2: concrete frame inside, raw brick up to the fourth floor, ribs of the hall vault, chimney half up, crane
build2(H){
  const K=kit(H), {C,W,HW}=K; K.core(main,fy(3)); W.forEach(w=>{ K.skin({...w,ft:0},{raw:1,y1:fy(3)+.3}); K.open(w,{glass:0,raw:1,y1:fy(3)+.6}); }); C.cframe(K.inn(main,.5),[4,5,6].map(fy),{y0:fy(3),nx:5,nz:8,w:.7}); K.hcore(AE-2); HW.forEach(w=>{ K.skin({...w,ft:0},{raw:1}); K.open(w,{glass:0,raw:1}); }); K.hallv({part:'frame',share:.2}); K.portal({part:'frame',team:0}); K.plinth(1); K.stack(27,{part:'frame',full:CH}); K.crane(-3,-3,ME+14,[0,1],17,.8); H.scaffold(H.face('z',MZ1),MX0+.3,MX1-.3,fy(4),.6); H.siteboard(20,-16.4,0);
},
// 3: walls and piers finished, five of the vaults closed, penthouse on ribs, hall vault half tiled
build3(H){
  const K=kit(H), {C,W,HW}=K; K.core(main,ME); W.forEach(w=>{ K.skin(w); K.open(w,{glass:0}); K.bands(w); }); K.piers(); K.vaults({part:'frame',share:.7}); K.pent({glass:0,part:'frame',share:.35}); K.hcore(); HW.forEach(w=>{ K.skin(w); K.open(w,{glass:0}); }); K.hallv({part:'frame',share:.5}); K.portal({part:'frame',tiled:.55,team:0}); K.plinth(); K.stack(CH-9,{part:'frame',full:CH}); H.scaffold(H.face('z',MZ1),MX0+.3,MX1-.3,ME-1,.7); H.siteboard(20.4,-16.4,0);
},
// hit: ragged brick walls with empty arches, broken vaults along the roof, the hall front standing, the chimney snapped and lying over the roof
destroyed1(H){
  const K=kit(H), {C,W,HW}=K, {m,scorch,bb,shade,pick}=H, S=C.soot(C.BUFF), HP={cols:[...S,...S,...C.soot(C.TRAV),...C.HEAP.slice(-3)]}; scorch(MX0,20,MZ0,MZ1); [main,hall].forEach(o=>K.slab(o,.3)); K.core(main,fy(1)+1.5,0,m.dark,1);
  const hf=[s=>s<-6?22-Math.abs(s+14)*.4+Math.sin(s):s<9?15+Math.sin(s)*1.4:20+Math.sin(s*.9)*2,s=>s<-3?24+Math.sin(s*1.2):17-(s+3)*.35+Math.sin(s),s=>22-Math.abs(s-6)*.3,s=>23-Math.abs(s+4)*.3]; W.forEach((w,i)=>K.wreck(w,hf[i]));
  { const L=[]; for(let j=0;j<=NB;j++){ const s=Math.min(MZ1-.42,Math.max(MZ0+.42,MZ0+j*E)); if(s>AZ0-.5&&s<AZ1+.5) continue; for(let y=0;y<hf[0](s)-1.5;y+=2.1) K.X(MX1).bb(L,s-.42,s+.42,y+.01,y+2.09,0,.42,shade(pick(C.soot(C.TRAV)),.1)); } for(let j=0;j<=5;j++){ const s=Math.min(MX1-.42,Math.max(MX0+.42,MX0+j*EZ)); for(let y=0;y<hf[1](s)-1.5;y+=2.1) K.Z(MZ1).bb(L,s-.42,s+.42,y+.01,y+2.09,0,.42,shade(pick(C.soot(C.TRAV)),.1)); } H.mesh(L); }
  [2,3,4].forEach(k=>K.plates({x0:MX0+.7,x1:MX1-.7,z0:MZ0+.7,z1:MZ1-.7},[fy(k)],.68-k*.07)); C.cframe({x0:MX0+1,x1:MX1-1,z0:MZ0+1,z1:MZ1-1},[fy(2),fy(3),fy(4)],{y0:.4,nx:4,nz:7,w:.6,slabs:0,props:0}); C.barrel(MX0+.6,MX1-.6,MZ0,MZ0+2*(MZ1-MZ0)/7,19.4,{ax:'x',n:2,h:3.5,kind:'brick',ends:'tile',part:'broken'}); C.barrel(MX0+.6,MX1-6,MZ1-2*(MZ1-MZ0)/7,MZ1,18.6,{ax:'x',n:2,h:3.5,kind:'brick',ends:'tile',part:'broken'});
  [[0,2],[4,2]].forEach(([j,k])=>K.balcony(K.Z(MZ1),K.sz(j),k,{burnt:1,rug:j?-1:0})); K.balcony(K.X(MX1),K.sx(0),2,{burnt:1}); K.balcony(K.X(MX1),K.sx(7),2,{burnt:1});
  H.block(MX1,AX1-.8,AZ0+.8,AZ1-.8,0,2.4,m.dark); HW.forEach((w,i)=>K.wreck(w,[s=>9.6+Math.sin(s)*.8,s=>9.8-Math.abs(s-13)*.4,s=>8.6][i])); K.hallv({part:'broken'}); K.portal({part:'broken',team:0}); K.plinth(); K.stack(19,{part:'broken',full:CH}); K.tip(()=>C.bstack(0,0,22,1.9,{rings:[.3,.62],full:22}),[-2.5,17.6,-7.5],[.1,-.5,1.45],[0,10,0]);
  C.teamline(K.Z(MZ1+.42),MX0+.6,MX0+5.4,19.6,{h:.4,d:.12}); C.sherds(10,20,-6,13,80,{h:1,k:1.8}); K.rub(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,9,300,{ember:.09,...HP}); K.rub(MX1,AX1-.6,AZ0+.6,AZ1-.6,5,110,{ember:.08,...HP});
},
// low heap of buff brick, foot of the chimney and a ringed length of its shaft, two arches of the hall front, a lump of the turquoise vault
destroyed2(H){
  const K=kit(H), {C,W,HW}=K, {m,scorch}=H, S=C.soot(C.BUFF), HP={cols:[...S,...C.BUFF.map(q=>C.K(q,.8)),...C.soot(C.TRAV),...C.TURQ.slice(0,2)]}; scorch(MX0,20,MZ0,MZ1); [main,hall].forEach(o=>K.slab(o,.3)); W.forEach((w,i)=>K.wreck(w,s=>(w.far?4:2.2)+Math.sin(s*.8+i)*1.2,{win:0})); K.wreck({...HW[0],x:[]},s=>s<AZ0+6?9.6-Math.abs(s-AZ0-2.6)*1.1:2+Math.sin(s)); K.wreck(HW[1],s=>2.4+Math.sin(s),{win:0});
  K.plinth(0,5.4); C.roundwall(CX,CZ,2.3,0,2*Math.PI,5.2,9.5,'buff',{cols:C.soot(C.BUFF),top:a=>7.6+1.4*Math.sin(a*2)}); H.add(H.cy(2,2,1.4,16),m.dark,CX,5.9,CZ); K.tip(()=>C.bstack(0,0,15,1.9,{rings:[.3,.66],full:15}),[0,4.8,4],[.05,.5,1.45],[0,7,0]); K.tip(()=>C.barrel(-5,5,-4.4,4.4,0,{ax:'x',n:1,h:5,kind:'turq',ends:'tile',part:'broken'}),[14.6,.6,5.4],[.1,.2,.05]);
  K.rub(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,6.8,480,HP); K.rub(MX1,AX1-.4,AZ0+.4,AZ1-.4,3.4,130,HP); C.sherds(-12,18,-18,18,120,{h:4,k:1.8});
}});
}
