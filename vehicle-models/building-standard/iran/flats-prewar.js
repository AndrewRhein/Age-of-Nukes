// Tehran marble apartments (ir-flats-prewar), 4 × 4 tiles: the Iranian counterpart of the Pre-war Apartments on the same plan.
// Kept: the U round an entrance court open to the sunlit street, a taller back range with the skyline feature on its roof (where the US house has its water
// tank), two lower wings, the rustic stone foot, the heavy cornice, the gate and railings of the court.
// Iranian: the "Roman" marble front that Tehran loves: white marble with porches of giant fluted columns under double-bull capitals, gables filled with tile,
// stepped merlons; a tall tiled portal closes the court and a turquoise dome stands on the back range.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const X0=-20.2, X1=18.9, Z0=-20.2, Z1=19.0, SX=-7, WZN=-7.5, WZS=7.5;                      // outer walls, front of the back range, court sides of the wings
const GB=4.6, FH=4.1, fy=k=>k?GB+(k-1)*FH:0, EW=fy(6), ES=fy(7)+1.0;                     // stone ground floor, storeys, roofs of wings and back range
const back={x0:X0,x1:SX,z0:Z0,z1:Z1}, north={x0:SX,x1:X1,z0:Z0,z1:WZN}, south={x0:SX,x1:X1,z0:WZS,z1:Z1};
const PD=1.75, PT=EW-3.6, GH=3.9, PC=[[0,13.25,10.4,4],[1,-13.85,10.8,4],[2,6.4,15.4,6]];    // porches: depth, top of their beam, gable height, [wall, middle, width, columns]
const DM={x:-13.7,z:-12.2,r:5.5,d:3.0}, PW=12.8, PH=ES+4.2;                                // dome, court portal
const MARB=[[243,239,229],[234,229,217],[249,246,238],[226,220,206]], FEET=[[214,198,168],[203,186,155],[224,209,181]];
const TERRA=[[206,120,82],[194,110,74],[216,130,92],[184,102,68]];      // warm plaster behind the columns
const ML={w:1.7,h:1.25,d:.5};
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
  const O=works(H), {C,X,Z,Xn,Zn,row,inn}=O, {m,mesh,bb,shade,pick,PI}=H, K=[1,2,3,4,5], sills=n=>K.slice(0,n).map(k=>fy(k)+.85), WN={w:1.5,h:2.6};
  const rf=(o,y,k={})=>({kind:'flat',...o,y,over:.35,p:.95,cols:MARB,...k}), RF={back:rf(back,ES,{ax:'z'}),north:rf(north,EW,{ax:'x'}),south:rf(south,EW,{ax:'x'})};
  const at0=(c,w,n)=>{ const e=(w-4.4*.62-.4)/(n-1); return Array.from({length:n-1},(_,i)=>c+(i-(n-2)/2)*e); };       // middles of the gaps between the columns
  const G=(S,n,o={})=>({P:S.flatMap(s=>sills(n).map(y=>[s,y])),...WN,...o}), base={ft:GB,fc:FEET,kind:'trav',o:{cols:MARB},k:1};
  const fr=(d)=>[[GB+.55,.9],[fy(3)+.05,.62,'zig'],[fy(5)+.05,.62,'zig'],[d-1.0,1.25]];
  const W=[ {f:X(X1),a:WZS,b:Z1,d:EW,...base,g:[G(at0(PC[0][1],PC[0][2],4),4)],fr:fr(EW),cut:[[PC[0][1]-5.2,PC[0][1]+5.2,EW+1]]}, {f:X(X1),a:Z0,b:WZN,d:EW,...base,g:[G(at0(PC[1][1],PC[1][2],4),4)],fr:fr(EW),cut:[[PC[1][1]-5.4,PC[1][1]+5.4,EW+1]]},
    {f:Z(Z1),a:SX,b:X1,d:EW,...base,g:[G([-4.6,...at0(PC[2][1],PC[2][2],6),16.6],4),{P:[-4.6,16.6].map(s=>[s,fy(5)+.75]),...WN,h:2.2},{P:[[-4.6,.7],[16.6,.7]],w:1.9,h:3.2}],fr:fr(EW),cut:[[PC[2][1]-7.7,PC[2][1]+7.7,EW+1]]},
    {f:Z(Z1),a:X0,b:SX,d:ES,...base,e:[{s0:-18.9,s1:-8.3,y0:GB+1.3,y1:GB+1.3+5*FH,nx:4,ny:5,cols:MARB,d:.75}],g:[{P:[[-17,.7],[-13.6,.7],[-10.2,.7]],w:2,h:3.2}],fr:fr(ES)},
    {f:Z(WZN),a:SX,b:X1,d:EW,...base,g:[G([-4,0,4,8,12,16],5)],fr:[[EW-.95,1.1]]}, {f:X(SX),a:WZN,b:WZS,d:ES,...base,g:[],x:[[-PW/2,PW/2,0,PH]]},
    {f:X(SX),a:Z0,b:WZN,c:EW,d:ES,kind:'trav',o:{cols:MARB},g:[{P:[[-17,EW+1.4],[-12.8,EW+1.4],[-9.4,EW+1.4]],w:1.5,h:2.4}]}, {f:X(SX),a:WZS,b:Z1,c:EW,d:ES,kind:'trav',o:{cols:MARB},g:[{P:[[9.4,EW+1.4],[13.2,EW+1.4],[17,EW+1.4]],w:1.5,h:2.4}]},
    {f:Xn(X0),a:Z0,b:Z1,d:ES,...base,far:1,g:[G([-17,-12,-7,-2,3,8,13,17],6)]}, {f:Zn(Z0),a:X0,b:SX,d:ES,...base,far:1,g:[G([-17,-13.5,-10],6)]}, {f:Zn(Z0),a:SX,b:X1,d:EW,...base,far:1,g:[G([-4,0,4,8,12,16],5)]}, {f:Zn(WZS),a:SX,b:X1,d:EW,...base,far:1,g:[]} ];
  const planes=[X(X1),X(X1),Z(Z1)];
  // porch of giant columns on an arcaded foot, with a tiled gable
  const porch=(i,{part='done',gable=1,burnt=0}={})=>{ const [w,c,wd,n]=PC[i],F=planes[w],a=c-wd/2,b=c+wd/2; if(burnt<2) C.arcade(F,a,b,n-1,.02,GB,{d:PD,pier:.8,ah:3.5,band:0,cols:burnt?C.soot(FEET):part==='frame'?C.CONCS:FEET,back:part==='done'&&!burnt?'glass':'dark',tile:part==='done'&&!burnt?1:0,warm:.4,burnt}); if(part==='frame') for(let k=0;k<n;k++){ const [x,,z]=C.P3(F,a+1.49+(wd-2.98)*k/(n-1),0,PD-1.43); C.bullcolumn(x,z,GB,PT-2,{r:.62,ax:w<2?'z':'x',cols:MARB,part:'frame'}); } else C.persepolis(F,a,b,n,GB,PT-GB,{d:PD,r:.74,part,merlons:0,back:0,cols:MARB,eh:2.0}); if(part==='broken') F.bx(a+.2,a+wd*.44,PT-2.7,PT-1.7,.1,PD-.15,m.dark);
    if(part==='done'){ const w2=W[[0,1,2][i]]; C.wall(C.off(F,.1),a+.05,b-.05,GB+1.05,PT-1.9,'trav',{cols:TERRA,holes:O.holes(w2)}); } if(part==='done') C.frieze(C.off(F,PD+.12),a,b,PT-.95,{h:1.15,d:.1,edge:.2}); if(!gable) return; const G2=C.off(F,PD-.1),y=PT+.1,L=[],k=8; for(let j=0;j<k;j++) F.bx(a+(wd/2)*j/k,b-(wd/2)*j/k,y+GH*j/k*.93,y+GH*(j+1)/k*.93,0,PD-.2,m.slab); C.tiles(C.fmap(G2,.02),{polys:[[[a+.3,y+.1],[b-.3,y+.1],[c,y+GH-.2]]],box:[a,b,y,y+GH]},{pat:'star',size:2.3}); [[a-.35,c],[b+.35,c]].forEach(([p,q])=>{ for(let j=0;j<5;j++) F.bar(L,[p+(q-p)*j/5,y+GH*j/5+.05],[p+(q-p)*(j+1)/5,y+GH*(j+1)/5+.05],.72,PD+.4,shade(pick(MARB),.05)); }); F.bb(L,c-.55,c+.55,y+GH-.1,y+GH+1.2,.1,PD+.2,shade(C.OCHRE[0],.05)); mesh(L); };
  const portal=(o={})=>C.iwan(X(SX),0,PW,PH,{d:1.7,bk:1.6,yb:ES+.6,b:1.45,aw:7.6,ah:PH-7.4,merlons:{w:1.5,h:1.2},team:1,...o});
  const dome=(o={})=>C.dome(DM.x,DM.z,ES+.1,DM.r,{drum:DM.d,...o});
  const cores=(g=.04,mt=m.black,a=EW,b=ES)=>{ O.core(back,b,0,mt,g); O.core(north,a,0,mt,g); O.core(south,a,0,mt,g); };
  // court: paving, long pool, tiled gate with lattice walls
  const court=({burnt=0,done=1}={})=>{ const L=[]; C.paving(L,{x0:SX+.2,x1:X1+.6,z0:WZN,z1:WZS},0,.14,{t:1.6,cols:burnt?C.soot(FEET):FEET}); mesh(L); const F=X(X1-.9); [[WZN+.1,-2.7],[2.7,WZS-.1]].forEach(([a,b])=>{ if(burnt) return C.brokenwall(F,a,b,s=>1.8+Math.sin(s*2)*.7,{kind:'trav',cols:C.soot(MARB),t:.5}); F.bx(a,b,0,3.2,-.5,-.02,m.slab); [F].forEach(g=>C.wall(g,a,b,.02,3.2,'trav',{cols:done?MARB:C.CONCS,k:.7})); if(done) C.frieze(F,a,b,2.7,{h:.7,d:.12}); }); };
  const gate=(o={})=>C.iwan(X(X1-.9),0,5.6,8.4,{d:1.1,bk:1.3,yb:8,b:.6,aw:3.3,ah:6,open:1,merlons:{w:.95,h:.8},...o});
  return {...O,W,RF,porch,portal,dome,cores,court,gate,planes}; };

registerBuilding({ id:'ir-flats-prewar', name:'Tehran Marble Apartments', role:'White marble flats with giant columns round a court · 4 × 4 tiles', dist:120, ty:18, seed:199,

build(H){
  const K=kit(H), {C,W,RF}=K, {tufts}=H; K.cores(); W.forEach(w=>{ K.skin(w); K.open(w); K.bands(w); }); [0,1,2].forEach(i=>K.porch(i)); K.portal(); K.court(); K.gate();
  const yb=C.seamroof({...RF.back,merlons:ML}).top, yn=C.seamroof({...RF.north,merlons:ML}).top, ys=C.seamroof({...RF.south,merlons:ML}).top; K.dome();
  C.evapcoolers(-10.6,10.6,yb,{n:4,k:1.5}); C.evapcoolers(-15.4,10.6,yb,{n:4,k:1.5}); C.watertanks(-17,3.4,yb,{n:3,k:1.5}); C.evapcoolers(4,-12,yn,{n:5,ax:'x',k:1.5}); C.evapcoolers(4,-16.4,yn,{n:5,ax:'x',k:1.5}); C.watertanks(15.4,-14,yn,{n:3,k:1.5}); C.evapcoolers(2,11.4,ys,{n:4,ax:'x',k:1.5}); [[14.6,11],[14.6,15.6]].forEach(([x,z])=>C.pomegranate(x,z,{y:ys,k:1.6}));
  C.pool(-1.6,13,-2,2,{y:.1,h:.5,rim:.5}); [[2,-5],[9,-5],[2,5],[9,5]].forEach(([x,z])=>C.planter(x,z,{kind:'cypress',y:.1,w:1.4,h:.9,plant:7})); tufts([[20.4,-6],[-20.4,20.2],[20.2,20]]);
},
// 1: slabs, the marble foot begun, columns with bars, a bull capital, marble and tiles waiting in the court
build1(H){
  const K=kit(H), {C,W}=K, {m}=H; [back,north,south].forEach(o=>K.slab(o)); W.filter(w=>!w.c&&w!==W[5]).forEach((w,i)=>{ const h=[2.4,1.6,2.6,3.4,1.4,1.8,1.4,1.8,1.6][i]||1.6; w.f.bx(w.a+.1,w.b-.1,.1,h-.1,-.6,-.02,m.slab); K.skin(w,{y1:h}); }); C.cframe(inn2(back),[GB],{y0:.5,nx:3,nz:8,w:.6,slabs:0,props:0}); C.cframe(inn2(north),[GB],{y0:.5,nx:5,nz:2,upto:.8,w:.6,slabs:0,props:0}); C.cframe(inn2(south),[GB],{y0:.5,nx:5,nz:2,upto:.6,w:.6,slabs:0,props:0}); C.bullcolumn(1.5,0,.02,5,{r:.62,ax:'x',cols:MARB}); K.pallet(6,-3,0,MARB); K.pallet(6,0,0,C.TURQ); K.pallet(6,3,0,MARB); K.pallet(9,3,0,C.RAW); K.bars(10,-3,0); H.siteboard(17.6,0,0);
},
// 2: raw brick up to the third floor in a concrete frame, the columns of the porches standing, the portal bare, crane in the court
build2(H){
  const K=kit(H), {C,W}=K, {face}=H; K.cores(.5,H.m.slab,fy(3),fy(3)); W.forEach(w=>{ if(w.c) return; K.skin(w,{raw:1,y0:GB,y1:fy(3)}); K.skin(w,{y1:GB}); K.open(w,{glass:0,raw:1,y1:fy(3)+.6}); }); const lv=[4,5,6].map(fy); C.cframe(inn2(back),[...lv,fy(7),ES],{y0:fy(3),nx:3,nz:8,w:.6}); [north,south].forEach(o=>C.cframe(inn2(o),lv,{y0:fy(3),nx:5,nz:2,w:.6})); [0,1,2].forEach(i=>K.porch(i,{part:'frame',gable:0})); K.portal({part:'frame',merlons:0}); K.crane(5,0,ES+12,[-1,0],17,.8); H.scaffold(face('z',Z1),X0+.3,SX-.5,fy(5),.4); H.siteboard(17.6,0,0);
},
// 3: marble all round, porches finished, the portal half tiled, dome half closed, upper back range still brick
build3(H){
  const K=kit(H), {C,W,RF}=K, {face}=H; K.cores(); W.forEach(w=>{ if(w.d>EW+1){ K.skin(w,{y1:fy(5)}); K.skin(w,{raw:1,y0:Math.max(w.c||0,fy(5))}); } else K.skin(w); K.open(w,{glass:0}); K.bands(w,{upto:6}); }); [0,1,2].forEach(i=>K.porch(i)); K.portal({part:'frame',tiled:.55,merlons:0}); C.seamroof(RF.north); C.roofframe({...RF.south,part:.6,prop:.3}); C.roofframe({...RF.back,part:.7,prop:.3}); K.dome({part:'frame',share:.55}); K.court({done:0}); K.gate({part:'frame',merlons:0}); H.scaffold(face('z',Z1),X0+.3,SX-.5,ES-1,.9); H.siteboard(20,0,0);
},
// hit: ragged marble walls, two porches still up with broken columns, half the portal, the dome down across the south wing
destroyed1(H){
  const K=kit(H), {C,W,RF}=K, {m,scorch}=H, S=C.soot(MARB), HP={cols:[...S,...C.HEAP]}; scorch(X0,20,Z0,Z1); K.slab(back,.3); K.slab(north,.3); K.slab(south,.3); K.cores(1.2,m.dark,GB,GB+1);
  const hf=[s=>15-(s-7)*.45,s=>17+(s+8)*.3,s=>s>4?17-(s-4)*.35:12+Math.sin(s),s=>26-(s+20)*.35,s=>16+Math.sin(s*.8)*1.6,null,null,null,s=>27-Math.abs(s+6)*.35,s=>27-(s+20)*.2,s=>17-(s+7)*.2,s=>11+Math.sin(s*.7)*1.5]; W.forEach((w,i)=>K.wreck(w,hf[i],{cols:S}));
  C.brokenwall(X(H,SX),WZN-6,-PW/2,s=>24+Math.sin(s),{kind:'trav',cols:S,t:.6}); C.brokenwall(X(H,SX),PW/2,WZS+7,s=>17-(s-7)*.5,{kind:'trav',cols:S,t:.6});
  K.plates({x0:X0+.6,x1:SX-.6,z0:Z0+.6,z1:Z1-.6},[2,3,4,5].map(fy),.6); K.plates({x0:SX,x1:X1-1,z0:Z0+.6,z1:WZN-.6},[2,3,4].map(fy),.5); C.cframe({x0:X0+.8,x1:SX-.8,z0:Z0+.8,z1:0},[fy(3),fy(4),fy(5),fy(6)],{y0:.5,nx:3,nz:4,w:.55,slabs:0,props:0});
  [1,0,2].forEach(i=>K.porch(i,{part:'broken',gable:0,burnt:1})); K.portal({part:'broken',merlons:0}); K.court({burnt:1}); C.lay(()=>C.dome(0,0,0,DM.r,{drum:DM.d,part:'broken'}),[4.5,8.5,9.5],[.35,.6,-.5]); C.sherds(-5,17,-6,18,110,{h:.8,k:2});
  C.teamline(W[3].f,X0+1,-12,20.2,{h:.4,d:.2}); K.rub(X0+.6,SX-.6,Z0+.6,Z1-.6,8,230,{ember:.09,...HP}); K.rub(SX,X1-.6,Z0+.6,WZN-.6,6,140,{ember:.08,...HP}); K.rub(SX,X1-.6,WZS+.6,Z1-.6,8,190,{ember:.08,...HP}); K.rub(-6,X1-1,-6.6,6.6,2,70,HP);
},
// low heap of white marble, stumps of the giant columns, the foot of the portal and a shell of the dome
destroyed2(H){
  const K=kit(H), {C,W}=K, {m,scorch}=H, S=C.soot(MARB), HP={cols:[...S,...MARB.map(q=>C.K(q,.85)),...FEET.map(q=>C.K(q,.8)),...C.TURQ.slice(0,2)]}; scorch(X0,20,Z0,Z1); [back,north,south].forEach(o=>K.slab(o,.3)); W.forEach((w,i)=>{ if(!w.c&&i!==5) K.wreck(w,s=>(w.far?3.6:2.2)+Math.sin(s*.8+i)*1.1,{cols:S,win:0,x:0}); });
  [0,1,2].forEach(i=>{ const [w,c,wd,n]=PC[i],F=K.planes[w]; for(let k=0;k<n;k++){ const s=c-wd/2+1.5+(wd-3)*k/(n-1),h=[4.6,2.2,6.4,3,5.2,1.8][(k+i*2)%6],[x,,z]=C.P3(F,s,0,PD-1.4); C.shell(C.cylmap(x,z,.62),0,2*Math.PI*.62,0,h,{closed:1,cols:S.slice(4).concat(MARB),len:.6,h:1.2}); } });
  C.brokenwall(X(H,SX),-PW/2,PW/2,s=>5.6+Math.sin(s*1.3)*2,{kind:'tile',t:.8,burnt:0}); K.court({burnt:1}); C.lay(()=>C.dome(0,0,0,DM.r*.9,{drum:.4,part:'broken'}),[-12.5,2.6,-9],[.3,.4,.3]); K.rub(X0+.4,SX,Z0+.4,Z1-.4,6,280,HP); K.rub(SX-1,X1-.4,Z0+.4,WZN+.4,4.4,190,HP); K.rub(SX-1,X1-.4,WZS-.4,Z1-.4,4.4,190,HP); C.sherds(-18,17,-18,17,150,{h:3,k:2});
}});
const inn2=o=>({x0:o.x0+.45,x1:o.x1-.45,z0:o.z0+.45,z1:o.z1-.45}), X=(H,p)=>H.face('x',p);
}
