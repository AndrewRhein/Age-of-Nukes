// Iranian corporate headquarters (ir-office-corporate), 3 × 3 tiles: the Iranian counterpart of `office-corporate` on the same plan.
// Kept: the glass tower at the back of a wide three-storey podium, a narrower crown with a mast, the lobby that rises from the podium roof at the sunlit
// front corner, the entrance to the sun.
// Iranian: a flat slab of dark sea-green glass wrapped in one big star lattice of turquoise beams that stands free in front of it, travertine corner posts,
// a crown of open pointed arches, a travertine podium in deep pointed bays with a tiled portal, a turquoise dome over the lobby for the glass pyramid.
{
// ---------- shared by every state (metres) ----------
const PG=5.5, PF=4.2, PT=PG+2*PF, FT=3.9, NT=12, TOP=PT+NT*FT, CR=TOP+7.6;                 // podium storeys and roof 13.9; storey, storeys, roof 60.7; crown roof 68.3
const TW={x0:-14.6,x1:5.6,z0:-14.6,z1:5.6}, CW={x0:-12.2,x1:3.2,z0:-12.2,z1:3.2}, PD={x0:-16.8,x1:16.8,z0:-15.4,z1:15.4};
const DM=[10.6,9.4,5.1], EZ=-3.6, PW=10.5, PH=19.5, PA=11.4, LD=1.15, CP=1.1, NR=6, NC=3;   // dome: middle, radius; portal: middle, width, height, arch; lattice: distance; corner posts: half width; stars up and across
const SEA=[[36,62,78],[46,76,92],[28,50,64],[58,92,106],[24,42,54],[40,70,86]], tl=i=>PT+i*FT;
const RF={ p:{kind:'flat',...PD,y:PT,over:.35,p:.9,ax:'x'}, t:{kind:'flat',...TW,y:TOP,over:LD+.25,p:1.0,bh:.44}, c:{kind:'flat',...CW,y:CR,over:.95,p:.8,bh:.36} };
// ---------- helpers shared by ir-office-chicago and ir-office-corporate (same text) ----------
const office=H=>{
  const C=IR(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J}=H, flip=C.flip, DK=[52,60,66];
  // window holes for a burnt wall: nx by ny openings, each fx by fy of its cell
  const gaps=(s0,s1,y0,y1,nx,ny,fx=.62,fy=.6)=>{ const o=[],e=(s1-s0)/nx,f=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) o.push([s0+(i+.5-fx/2)*e,s0+(i+.5+fx/2)*e,y0+(j+.5-fy/2)*f,y0+(j+.5+fy/2)*f]); return o; };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,o='YXZ')=>{ const n=H.root.children.length; fn(); const g=H.group(...p); H.root.children.slice(n).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(...r,o); return g; };
  // rubble never dips under the ground; y lifts it onto a plinth
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  // tower crane; jib runs from the mast along [ux,uz] for `len`
  const crane=(X,Z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,X+Math.min(u0*ux,u1*ux),X+Math.max(u0*ux,u1*ux),y0,y1,Z-w,Z+w,q):bb(A,X-w,X+w,y0,y1,Z+Math.min(u0*uz,u1*uz),Z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[X+u*ux,y,Z+u*uz]; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([X,top+1.4,Z],[X,top+4.3,Z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.CREAM[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  // yellow climbing form round the head of a concrete core
  const form=(o,y0,y1)=>{ const L=[]; block(o.x0+.1,o.x1-.1,o.z0+.1,o.z1-.1,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.max(2,Math.round((b-a)/1.15)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y0,y1,-.05,.22,shade([222,160,38],.16)); F.bb(L,a-.3,b+.3,y0+.4,y0+.62,.2,.36,DK); F.bb(L,a-.3,b+.3,y1-.7,y1-.48,.2,.36,DK); F.bb(L,a-.7,b+.7,y0-.4,y0-.15,0,.95,shade([176,140,90],.2)); }); C.paving(L,o,y1-.05,y1+.1,{t:1.3,cols:[[222,160,38],[208,148,34]],v:.12}); mesh(L); };
  // pallets of stone or blocks, a bundle of bars
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  // floor plates left hanging in a burnt frame
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.CONCS),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); mesh(L); };
  // burnt posts of the frame, all round
  const posts=(o,nx,nz,hf,w=.5,cols)=>{ const L=[],q=cols||C.soot(C.CONCS); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=o.x0+(o.x1-o.x0)*i/nx,z=o.z0+(o.z1-o.z0)*j/nz,h=hf(x,z)+J(1.6); for(let y=0;y<h;y+=3) bb(L,x-w/2,x+w/2,y,Math.min(h,y+3)-.03,z-w/2,z+w/2,shade(pick(q),.2)); [-1,1].forEach(e=>L.push([bg([x+e*.12,h-.2,z],[x+e*.12+J(.7),h+.9,z+J(.7)],.05,.04,4),C.REBAR])); } mesh(L); };
  const mast=(x,z,y,h)=>{ const L=[]; L.push([bg([x,y,z],[x,y+h,z],.14,.05,7),[214,218,218]]); [.45,.62,.78].forEach((t,k)=>[[1,0],[0,1]].forEach(([a,b])=>{ const r=1-k*.22; L.push([bg([x-a*r,y+h*t,z-b*r],[x+a*r,y+h*t,z+b*r],.05,.05,4),[190,196,198]]); })); mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.flame,x,y+h+.15,z); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  return {C,flip,gaps,tip,rub,crane,form,pallet,bars,plates,posts,mast,inn};
};
const kit=H=>{
  const O=office(H), {C,flip}=O, {m,mesh,bb,shade,pick,face,block,R}=H;
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  // flat glass skin: two rows of panes to a storey, a pale floor line
  const glass=(from=0,to=NT,o={})=>{ block(TW.x0+.05,TW.x1-.05,TW.z0+.05,TW.z1-.05,tl(from)-.2,tl(to),m.black); sides(TW).forEach(([F,a,b])=>{ const G=[],L=[],n=13,e=(b-a)/n; for(let j=from;j<to;j++){ const y=tl(j); if(!o.dark) for(let i=0;i<n;i++) for(let k=0;k<2;k++) F.bb(G,a+i*e+.04,a+(i+1)*e-.04,y+.35+k*1.76,y+.35+(k+1)*1.76-.06,.02,.12,shade(R()<.1?H.WARM[1]:pick(SEA),.3)); for(let i=0;i<4;i++) F.bb(L,a+(b-a)*i/4+.02,a+(b-a)*(i+1)/4-.02,y-.02,y+.3,0,.3,shade(pick(C.TRAV),.06)); } if(G.length) mesh(G,m.pane); mesh(L); }); };
  // star lattice of turquoise beams, standing free; rows of 3 stars to a side
  const wrap=(y0=PT+.6,y1=TOP-.3,o={})=>{ const h=(TOP-.3-PT-.6)/NR; sides(TW).forEach(([F,a,b],k)=>{ if(o.on&&!o.on.includes(k)) return; const L=[],g=C.off(F,LD-.35),A=a-LD+.2,B=b+LD-.2,w=(B-A)/NC,q=()=>shade(pick(o.cols||C.TURQ),.1),r=Math.round((y1-y0)/h); for(let i=0;i<NC;i++) for(let j=0;j<r;j++){ if(o.gone&&o.gone(i,j,k)) continue; const x=A+i*w,y=y0+j*h,cx=x+w/2,cy=y+h/2,t=.58,d=.5,P=[]; for(let u=0;u<16;u++){ const an=u*Math.PI/8,rr=u%2?.27:.44; P.push([cx+Math.cos(an)*rr*w,cy+Math.sin(an)*rr*h]); } for(let u=0;u<16;u++) g.bar(L,P[u],P[(u+1)%16],t,d,q()); [[0,0,P[10]],[w,0,P[14]],[0,h,P[6]],[w,h,P[2]]].forEach(([u,v,p])=>g.bar(L,[x+u,y+v],p,t,d,q())); [[x+w,cy,P[0]],[cx,y+h,P[4]],[x,cy,P[8]],[cx,y,P[12]]].forEach(([u,v,p])=>g.bar(L,p,[u,v],t,d,q())); } if(L.length) mesh(L,o.mt||C.TM()); }); };
  // travertine posts at the four corners, to the top of the tower
  const posts2=(y0=PT-.2,y1=TOP,cols=C.TRAV)=>{ const L=[]; [[TW.x1,TW.z1],[TW.x1,TW.z0],[TW.x0,TW.z1],[TW.x0,TW.z0]].forEach(([x,z])=>{ const n=Math.round((y1-y0)/2.6); for(let i=0;i<n;i++) bb(L,x-CP+(x>0?LD:-LD+CP)-.0,x+(x>0?LD:CP-LD+.0),y0+(y1-y0)*i/n+.02,y0+(y1-y0)*(i+1)/n-.02,z-CP+(z>0?LD:-LD+CP),z+(z>0?LD:CP-LD),shade(pick(cols),.07)); }); mesh(L); };
  const crown=(o={})=>{ block(CW.x0+.1,CW.x1-.1,CW.z0+.1,CW.z1-.1,TOP,CR,m.black); sides(CW).forEach(([F,a,b])=>C.eggcrate(F,a-.2,b+.2,TOP+.1,CR,{nx:4,ny:1,d:.8,t:.7,sill:0,cols:C.TRAV,ring:C.TURQ,warm:.3,rise:2.2,...o})); };
  const podium=(o={})=>{ const X=face('x',PD.x1),Z=face('z',PD.z1),P0=[EZ-PW/2,EZ+PW/2],q={cols:o.cols||C.TRAV,ring:o.raw?null:C.CREAM,tile:o.raw?0:1,glass:o.raw||o.dark?0:1,warm:.16,t:.62,d:.75}; block(PD.x0+.05,PD.x1-.05,PD.z0+.05,PD.z1-.05,0,PT,m.black);
    [[X,PD.z0,P0[0],1],[X,P0[1],PD.z1,4],[Z,PD.x0,PD.x1,9]].forEach(([F,a,b,n])=>{ C.eggcrate(F,a,b,.05,PG,{...q,nx:n,ny:1,sill:.0}); C.eggcrate(F,a,b,PG,PT-.95,{...q,nx:n,ny:2}); if(!o.raw) C.frieze(C.off(F,.5),a,b,PT-.62,{h:.8,d:.2,edge:.16}); }); [[flip(face('x',PD.x0)),PD.z0,PD.z1],[flip(face('z',PD.z0)),PD.x0,PD.x1]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/3.8),S=[...Array(n)].map((_,i)=>a+(b-a)*(i+.5)/n),W=[PG-3.4,PG+.8,PG+PF+.8].flatMap(y=>S.map(s=>[s,y])); if(!o.raw) C.archwins(F,W,1.8,2.5,{rw:.24}); C.wall(F,a,b,.05,PT,o.raw?'buff':'trav',o.raw?{cols:C.RAW,k:1.4}:{k:1.1,holes:C.archholes(W,1.8,2.5)}); }); };
  const sill=(cols=C.TRAV)=>{ const L=[]; C.paving(L,{x0:PD.x1-1.5,x1:PD.x1+1.25,z0:EZ-3,z1:EZ+3},0,.32,{t:1.3,cols}); mesh(L); };
  const portal=(o={})=>(sill(),0)||C.iwan(face('x',PD.x1),EZ,PW,PH,{d:1.3,bk:2.2,yb:PT+.5,b:1.2,aw:6.0,ah:PA,merlons:{w:1.4,h:1.05},team:1,pat:'lattice',kind:'trav',glaze:0,...o});
  const dome=(o={})=>C.dome(DM[0],DM[1],PT+.1,DM[2],{h:7.4,drum:2.6,...o});
  return {...O,sides,glass,wrap,posts2,crown,podium,portal,dome};
};

registerBuilding({ id:'ir-office-corporate', name:'Tehran Trade Centre', role:'Office jobs for citizens · 3 × 3 tiles', dist:176, ty:36, seed:1062,

build(H){
  const K=kit(H), {C}=K, {m,face}=H; K.podium(); const t=C.seamroof({...RF.p,cols:C.TRAV}).top; K.portal(); C.hsign(face('x',PD.x1+1.4),EZ,PA+4.1,['مرکز','تجارت'],{size:1.45,pad:.42}); K.dome();
  K.glass(); K.posts2(); K.wrap(); K.crown(); const y=C.seamroof({...RF.t,cols:C.TRAV,merlons:{w:1.9,h:1.4,d:.6}}).top, r=C.seamroof({...RF.c,cols:C.TRAV,frieze:1.0}).top; K.mast(-4.5,-4.5,r,10.5); C.evapcoolers(-.4,-8.2,r,{n:2,k:1.4}); C.evapcoolers(-8.6,.0,r,{n:3,ax:'x',k:1.4,step:2.0}); C.watertanks(-9.4,-9,r,{n:2,k:1.4});
  C.evapcoolers(13.6,-12.4,t,{n:2,k:1.4}); C.evapcoolers(-12.4,11.4,t,{n:4,ax:'x',k:1.4,step:2}); C.watertanks(-1.2,11.4,t,{n:2,ax:'x',k:1.4}); C.pomegranate(4.2,13.4,{y:t,k:1.1}); H.stairs(face('x',PD.x1+1.3),EZ-3.4,EZ+3.4,0,2,.16,.36,C.TRAV[1]);
},
// 1: slab, podium columns, lift core started, first arches of the podium, tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,face}=H; C.solid(PD,0,.4,m.slab,-.05); C.cframe(K.inn(PD,.4),[PG],{y0:.4,nx:8,nz:7,upto:.85,w:.65}); C.box({x0:-9,x1:0,z0:-9,z1:0},.4,8.4,'conc',{core:m.slab}); C.eggcrate(C.off(face('z',PD.z1),-.8),PD.x0,-5.6,.05,PG,{nx:3,ny:1,d:.75,t:.62,sill:0,cols:C.CONCS,ring:null,tile:0,glass:0}); K.pallet(6,6,.4,C.TRAV); K.pallet(9,6,.4,C.TURQ); K.pallet(6,9.4,.4,C.TURQ); K.bars(1,5,.4); H.siteboard(13,14.0,.4);
},
// 2: podium in cast arches, raw portal, ribs of the dome, concrete frame of the tower with its core ahead
build2(H){
  const K=kit(H), {C}=K, {m,face}=H; K.podium({raw:1,cols:C.CONCS}); C.roofframe({...RF.p,part:.7,prop:.4}); K.portal({part:'frame',merlons:0,kind:'buff'}); K.dome({part:'frame',share:.25}); C.cframe(K.inn(TW,.3),[...Array(NT-3)].map((_,i)=>tl(i+1)),{y0:PT,nx:5,nz:5,w:.7}); K.posts2(PT-.2,tl(4),C.CONCS); const o={x0:-9,x1:0,z0:-9,z1:0}; C.box(o,PT,tl(NT-1),'conc',{core:m.slab}); K.form(K.inn(o,.2),tl(NT-1),tl(NT-1)+3.6); K.crane(9,-9,TOP+5,[-1,0],18,.6); H.scaffold(face('z',TW.z1+1.2),TW.x0,-6,PT+14,-.1); H.siteboard(15,14.2);
},
// 3: travertine on the podium, portal half tiled, glass up to the tenth storey, the star lattice hung over the lower half
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; K.podium({dark:1}); C.seamroof({...RF.p,cols:C.TRAV}); K.portal({part:'frame',tiled:.55,merlons:0,kind:'trav'}); K.dome({part:'frame',share:.72}); K.glass(0,8); K.glass(8,10,{dark:1}); C.cframe(K.inn(TW,.3),[tl(11),TOP-.3],{y0:tl(10),nx:5,nz:5,w:.7}); K.posts2(PT-.2,tl(9)); const h=(TOP-.3-PT-.6)/NR; K.wrap(PT+.6,PT+.6+h*2); K.wrap(PT+.6+h*2,PT+.6+h*3,{on:[0,2]}); const o={x0:-9,x1:0,z0:-9,z1:0}; C.box(o,TOP,CR-1,'conc',{core:m.slab}); C.roofframe({...RF.t,over:0,part:.6}); K.crane(9,-9,CR+6,[-1,0],18,.5); H.siteboard(15,14.2);
},
// hit: the tower torn open in steps with rags of the lattice, its crown lying on the podium, the dome broken open, half the portal standing
destroyed1(H){
  const K=kit(H), {C,gaps}=K, {m,face,block}=H, ST=C.soot(C.TRAV), TL=C.TRAV.map(q=>C.K(q,.72)), DT=[...C.TURQ.map(q=>C.K(q,.66)),[40,62,60]], HP={cols:[...ST,...C.soot(C.CONCS),[40,110,104]]}; H.scorch(-17,17,-16,16); C.solid(PD,0,.4,m.deck,-.05); block(-13.6,4.6,-13.6,4.6,.3,26,m.rub); block(-15.8,15.4,-14.4,14.2,.3,PT-5,m.rub);
  const X=face('x',PD.x1-.75),Z=face('z',PD.z1-.75),q={cols:TL,ring:null,tile:0,glass:0,t:.62,d:.75}; C.eggcrate(X,PD.z0,EZ-PW/2,.05,PG,{...q,nx:1,ny:1,sill:0}); C.eggcrate(X,EZ+PW/2,PD.z1,.05,PG,{...q,nx:4,ny:1,sill:0,gone:.12}); C.eggcrate(X,EZ+PW/2,PD.z1,PG,PT-.95,{...q,nx:4,ny:2,gone:.4}); C.eggcrate(Z,PD.x0,PD.x1,.05,PG,{...q,nx:9,ny:1,sill:0,gone:.1}); C.eggcrate(Z,PD.x0,3,PG,PT-.95,{...q,nx:5,ny:2,gone:.25}); C.brokenwall(face('x',PD.x0+.6),PD.z0,PD.z1,s=>12+Math.sin(s),{kind:'trav',t:.6}); C.brokenwall(face('z',PD.z0+.6),PD.x0,PD.x1,s=>12.6+Math.sin(s*.8),{kind:'trav',t:.6});
  C.brokenroof({...RF.p,over:0,y:PT-1,keep:.55,drop:6,cols:C.TRAV}); K.portal({part:'broken'}); K.dome({part:'broken'});
  const hx=s=>s<-7?52:s<0?44-(s+7)*.9:30-s*1.4, hz=s=>s<-6?48:40-(s+6)*1.1, kk={kind:'conc',cols:[...C.soot(C.CONCS),...SEA.map(c=>C.K(c,.6))],t:.5,y0:PT-1}, g=gaps(TW.x0,TW.x1,PT,TOP,6,12,.74,.66); [[face('x',TW.x1),hx],[face('z',TW.z1),hz],[face('x',TW.x0+.5),s=>50-Math.abs(s+6)*.4],[face('z',TW.z0+.5),s=>52-Math.abs(s+6)*.5]].forEach(([F,f])=>C.brokenwall(F,TW.x0,TW.x1,f,{...kk,holes:g}));
  K.plates(K.inn(TW,1),[...Array(8)].map((_,i)=>tl(i+1)),.7); K.posts(K.inn(TW,.6),5,5,(x,z)=>x>2?32:44); K.wrap(PT+.6,PT+.6+(TOP-.3-PT-.6)*4/6,{cols:DT,on:[0,1],gone:(i,j,k)=>k===0?(i===2&&j>0)||(i===1&&j>2):(i===2&&j>1)||(i===1&&j===2)}); { const L=[]; for(let i=0;i<13;i++) H.bb(L,TW.x1-.1,TW.x1+LD,PT+i*2.6-.2,PT+i*2.6+2.36,TW.z0-LD,TW.z0,H.shade(H.pick(TL),.1)); for(let i=0;i<9;i++) H.bb(L,TW.x0-LD,TW.x0,PT+i*2.6-.2,PT+i*2.6+2.36,TW.z1,TW.z1+LD,H.shade(H.pick(TL),.1)); H.mesh(L); }
  K.tip(()=>{ const o={x0:-6,x1:6,z0:-6,z1:6}; H.block(-5.6,5.6,-5.6,5.6,-3,2.6,m.dark); K.sides(o).forEach(([F,a,b])=>C.eggcrate(F,a,b,-3,2.8,{nx:3,ny:1,d:.8,t:.7,sill:0,cols:TL,ring:DT,glass:0,tile:0,gone:.12})); C.brokenroof({kind:'flat',...o,y:2.8,over:.3,p:.6,keep:.7,drop:1,cols:C.TRAV}); },[8.0,PT+3.2,-9.4],[.18,.3,-.32]);
  C.teamline(face('z',TW.z1+.1),TW.x0+.3,TW.x0+6,34,{h:.44,d:.3}); C.sherds(6,17,2,15.5,110,{h:1.4,k:2}); K.rub(-14,5,-14,5,30,120,HP); K.rub(-15,15,5,14.4,PT-3,190,{ember:.08,...HP}); K.rub(5,15,-14,6,PT-3,120,HP);
},
// low heap of travertine and glass, shreds of the star lattice, arches of the podium, a shell of the dome
destroyed2(H){
  const K=kit(H), {C}=K, {m,face}=H, ST=C.soot(C.TRAV), TL=C.TRAV.map(q=>C.K(q,.72)), DT=[...C.TURQ.map(q=>C.K(q,.72))], HG={cols:[...ST,...C.TRAV.map(q=>C.K(q,.85)),...C.soot(C.CONCS),...SEA.slice(0,2),C.TURQ[1]]}; H.scorch(-17,17,-16,16); C.solid(PD,0,.4,m.deck,-.05); const q={cols:TL,ring:null,tile:0,glass:0,t:.62,d:.75,sill:0};
  C.eggcrate(face('x',PD.x1-.75),4,PD.z1,.05,PG,{...q,nx:3,ny:1}); C.eggcrate(face('z',PD.z1-.75),PD.x0,-5.6,.05,PG,{...q,nx:3,ny:1}); C.brokenwall(face('x',PD.x1),PD.z0,4,s=>2.4+Math.sin(s)*.8,{kind:'trav',t:.6}); C.brokenwall(face('z',PD.z1),-5.6,PD.x1,s=>2.6+Math.sin(s*.8),{kind:'trav',t:.6}); C.brokenwall(face('x',PD.x0+.6),PD.z0,PD.z1,s=>4.4+Math.sin(s*.7),{kind:'trav',t:.6}); C.brokenwall(face('z',PD.z0+.6),PD.x0,PD.x1,s=>5+Math.sin(s*.6),{kind:'trav',t:.6});
  K.rub(-16,16,-14.8,14.8,6.6,600,HG); const net=(p,r)=>K.tip(()=>{ const L=[]; C.gereh(L,face('z',0),-5,5,-4.6,4.6,{size:4.8,q:DT,t:.45,dd:.45,d0:0}); H.mesh(L,C.TM()); },p,r); net([-5,5.4,-5],[-1.2,.4,.1]); net([3,5.4,-8.5],[-1.0,-.7,.2]); C.lay(()=>C.dome(0,0,0,4.6,{drum:0,part:'broken',core:0}),[9.6,2.0,7.6],[.3,.2,-.3]); C.sherds(2,16,-6,14,120,{h:4,k:2});
}});
}
