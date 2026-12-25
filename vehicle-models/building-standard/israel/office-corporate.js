// Israeli corporate headquarters (il-office-corporate), 3 × 3 tiles: the same plan as `office-corporate`. Kept: the round-cornered glass tower at
// the back of a wide three-storey podium, the narrower glass crown under a louvred screen and a mast, the glass pyramid of the lobby on the podium roof at
// the sunlit front corner, the entrance under a canopy to the sun.
// Israeli: corners rounder still, sea-green glass between bold white floor bands like the ribbon balconies of the white city, a podium in pale stone with
// round corners and long shaded balconies, rows of solar water heaters on the podium, a ring of white fins round the crown. Board: מרכז עסקים (business centre).
{
// ---------- shared by every state (metres) ----------
const PG=5.5, PF=4.2, PT=PG+2*PF, FT=3.9, NT=12, TOP=PT+NT*FT, CR=TOP+2*FT;            // podium storeys and roof 13.9; tower storey, storeys, roof 60.7; crown roof 68.5
const TW={x0:-15,x1:6,z0:-15,z1:6,r:6.4}, CW={x0:-12.6,x1:3.6,z0:-12.6,z1:3.6,r:6.4}, PD={x0:-17,x1:17,z0:-15.4,z1:15.4,r:4.4};
const PY={x:10.8,z:9.6,b:5.6,h:11.4};                                                 // lobby pyramid: centre, half base, height over the podium roof
const SEA=[[70,122,122],[92,146,142],[54,102,104],[116,166,158],[44,86,90],[82,134,130]], tl=i=>PT+i*FT, pl=i=>i?PG+(i-1)*PF:0;
const RF={ p:{kind:'flat',...PD,y:PT,over:.4,p:1.0,cols:0,ax:'x'}, t:{kind:'flat',...TW,y:TOP,over:.55,p:1.1,bh:.5}, c:{kind:'flat',...CW,y:CR,over:.4,p:.7,bh:.35} };
// ---------- helpers shared by the eight Israeli offices (same text in every il-office file) ----------
const office=H=>{
  const C=IL(H), {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,add,lattice,R,J}=H, flip=C.flip, DK=[52,60,66], LT=[255,226,160];
  // office front: panes over a black backing in a pale frame that stands proud. px py = panes per bay, sp = share of the bay closed below the glass, skip(i,j) leaves a bay out. Returns the hole
  const bays=(F,s0,s1,y0,y1,{nx,ny,px=2,py=1,d=.5,t=.4,ty=.5,cols=C.WHITEB,warm=.12,glass=1,skip=()=>0,sp=0,sq=null,dv=d,ends=1}={})=>{ const L=[],G=[],B=[],e=(s1-s0)/nx,f=(y1-y0)/ny,on=(i,j)=>i>=0&&j>=0&&i<nx&&j<ny&&!skip(i,j);
    for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const a=s0+i*e,c=y0+j*f; if(on(i,j)){ F.bb(B,a,a+e,c,c+f,.02,.07,[9,10,11]); const g0=c+ty/2+(f-ty)*sp,g1=c+f-ty/2,p0=a+t/2,w=(e-t)/px,h=(g1-g0)/py; if(sp) F.bb(L,p0,a+e-t/2,c+ty/2,g0-.03,.07,.2,shade(pick(sq||cols),.12)); if(glass) for(let u=0;u<px;u++) for(let v=0;v<py;v++) F.bb(G,p0+u*w+.05,p0+(u+1)*w-.05,g0+v*h+.05,g0+(v+1)*h-.05,.07,.14,shade(pick(R()<warm?H.WARM:H.GLASS),.38)); }
      if((on(i,j)||on(i-1,j))&&(ends||(i&&i<nx))) F.bb(L,a-t/2,a+t/2,c+.015,c+f-.015,0,dv,shade(pick(cols),.1)); if(on(i,j)||on(i,j-1)) F.bb(L,a+.012,a+e-.012,c-ty/2,c+ty/2,0,d,shade(pick(cols),.1)); }
    mesh(B,m.black); if(G.length) mesh(G,m.pane); mesh(L); return [s0,s1,y0,y1]; };
  // window holes for a burnt wall: nx by ny openings, each fx by fy of its cell
  const gaps=(s0,s1,y0,y1,nx,ny,fx=.62,fy=.6)=>{ const o=[],e=(s1-s0)/nx,f=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) o.push([s0+(i+.5-fx/2)*e,s0+(i+.5+fx/2)*e,y0+(j+.5-fy/2)*f,y0+(j+.5+fy/2)*f]); return o; };
  // everything fn draws, turned and moved as one piece
  const tip=(fn,p,r,o='YXZ')=>{ const n=H.root.children.length; fn(); const g=H.group(...p); H.root.children.slice(n).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(...r,o); return g; };
  // rubble never dips under the ground; y lifts it onto a plinth
  const rub=(x0,x1,z0,z1,h,n,{y=0,...o}={})=>{ const k=H.root.children.length; H.rubble(x0,x1,z0,z1,h,n,o); const b=new THREE.Box3(),K=H.root.children.slice(k); K.forEach(c=>b.expandByObject(c)); const d=Math.max(0,-b.min.y); K.forEach(c=>c.position.y+=d+y); };
  // tower crane; jib runs from the mast along [ux,uz] for `len`
  const crane=(X,Z,top,[ux,uz],len,load=.6)=>{ const A=[],Y=[222,160,38],b=(u0,u1,y0,y1,w,q)=>ux?bb(A,X+Math.min(u0*ux,u1*ux),X+Math.max(u0*ux,u1*ux),y0,y1,Z-w,Z+w,q):bb(A,X-w,X+w,y0,y1,Z+Math.min(u0*uz,u1*uz),Z+Math.max(u0*uz,u1*uz),q),p=(u,y)=>[X+u*ux,y,Z+u*uz]; lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,Y,.13); lattice(A,p(-4.6,top+1),p(len,top+1),ux?[0,0,1]:[1,0,0],[0,1,0],.6,Y,.11); bb(A,X-1.4,X+1.4,0,.6,Z-1.4,Z+1.4,[140,138,130]); b(-4.8,-2.6,top,top+1.8,1,[200,200,196]); b(.2,1.3,top-.5,top+1.2,.6,Y); A.push([bg(p(-3.4,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg(p(len*.7,top+1.6),p(0,top+4.2),.06,.06,4),DK],[bg([X,top+1.4,Z],[X,top+4.3,Z],.16,.1,6),Y]); const l=len*load; A.push([bg(p(l,top+.5),p(l,top-5),.06,.06,4),[40,40,40]]); b(l-1,l+1,top-6.2,top-5,.8,shade(C.WHITEB[0],.1)); mesh(A); add(cy(.24,.24,.4,8),m.team,...p(-3.7,top+2)); };
  // yellow climbing form round the head of a concrete core
  const form=(o,y0,y1)=>{ const L=[]; block(o.x0+.1,o.x1-.1,o.z0+.1,o.z1-.1,y0,y1,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.max(2,Math.round((b-a)/1.15)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y0,y1,-.05,.22,shade([222,160,38],.16)); F.bb(L,a-.3,b+.3,y0+.4,y0+.62,.2,.36,DK); F.bb(L,a-.3,b+.3,y1-.7,y1-.48,.2,.36,DK); F.bb(L,a-.7,b+.7,y0-.4,y0-.15,0,.95,shade([176,140,90],.2)); }); C.paving(L,o,y1-.05,y1+.1,{t:1.3,cols:[[222,160,38],[208,148,34]],v:.12}); mesh(L); };
  // pallets of stone or blocks, a bundle of bars
  const pallet=(x,z,y,cols)=>{ const L=[]; bb(L,x-1.1,x+1.1,y,y+.15,z-1.1,z+1.1,[176,140,90]); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,x-1.05+i*.71,x-.38+i*.71,y+.17+k*.52,y+.66+k*.52,z-1.04+j*1.05,z-.02+j*1.05,shade(pick(cols),.14)); mesh(L); };
  const bars=(x,z,y,l=6)=>{ const L=[]; for(let k=0;k<4;k++) for(let i=0;i<6;i++) bb(L,x+i*.24,x+.1+i*.24,y+.3+k*.2,y+.42+k*.2,z,z+l,shade(C.REBAR,.3)); [.2,.8].forEach(t=>bb(L,x-.3,x+1.7,y,y+.3,z+l*t-.15,z+l*t+.15,[150,116,74])); mesh(L); };
  // floor plates left hanging in a burnt frame
  const plates=(o,lv,keep=.6,cols)=>{ const L=[],q=cols||C.soot(C.BETON),nx=Math.max(2,Math.round((o.x1-o.x0)/3.4)),nz=Math.max(2,Math.round((o.z1-o.z0)/3.4)),w=(o.x1-o.x0)/nx,d=(o.z1-o.z0)/nz; lv.forEach((y,k)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(R()<keep-k*.03) L.push([at(GEO(w-.1,.34,d-.1),o.x0+(i+.5)*w,y-.2+J(.25),o.z0+(j+.5)*d,J(.09),0,J(.09)),shade(pick(q),.2)]); }); mesh(L); };
  // burnt posts of the frame, all round
  const posts=(o,nx,nz,hf,w=.5,cols)=>{ const L=[],q=cols||C.soot(C.BETON); for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz) continue; const x=o.x0+(o.x1-o.x0)*i/nx,z=o.z0+(o.z1-o.z0)*j/nz,h=hf(x,z)+J(1.6); for(let y=0;y<h;y+=3) bb(L,x-w/2,x+w/2,y,Math.min(h,y+3)-.03,z-w/2,z+w/2,shade(pick(q),.2)); [-1,1].forEach(e=>L.push([bg([x+e*.12,h-.2,z],[x+e*.12+J(.7),h+.9,z+J(.7)],.05,.04,4),C.REBAR])); } mesh(L); };
  const lamps=(F,P)=>{ const L=[],Q=[]; P.forEach(([s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); }); mesh(L); mesh(Q,m.sign); };
  const mast=(x,z,y,h)=>{ const L=[]; L.push([bg([x,y,z],[x,y+h,z],.14,.05,7),[214,218,218]]); [.45,.62,.78].forEach((t,k)=>[[1,0],[0,1]].forEach(([a,b])=>{ const r=1-k*.22; L.push([bg([x-a*r,y+h*t,z-b*r],[x+a*r,y+h*t,z+b*r],.05,.05,4),[190,196,198]]); })); mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.flame,x,y+h+.15,z); };
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g});
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  return {C,flip,bays,gaps,tip,rub,crane,form,pallet,bars,plates,posts,lamps,mast,inn,sides};
};
const kit=H=>{
  const O=office(H), {C}=O, {m,mesh,bb,bg,at,GEO,shade,pick,face,block,glaze,add,R}=H; H.GLASS.splice(0,9,...SEA); RF.p.cols=C.JERP;
  const all=()=>true;
  // storeys of an outline: white band that stands out at every floor, glass between; from..to
  const floors=(o,lv,from,to,h,{glass=1,rows=2,d=.6,bh=1.55,warm=.04}={})=>{ if(to<=from) return; C.solid(o,lv(from),lv(to),m.black,-.04); for(let i=from;i<to;i++){ const y=lv(i); C.ring(o,y+bh/2-.2,{h:bh,d,q:C.WHITEB[i%2]}); if(glass) C.glassband(o,y+bh-.2,y+h-.18,{rows,w:1.3,core:0,warm,post:4}); } };
  const tower=(from=0,to=NT,glass=1)=>floors(TW,tl,from,to,FT,{glass,rows:1});
  const crown=(glass=1)=>{ floors(CW,i=>TOP+.1+i*FT,0,2,FT,{glass,rows:1,d:.3,bh:.7}); const L=[]; C.segs(CW,1.0,1.2).forEach((s,i)=>{ if(i%2) return; for(let k=0;k<4;k++) L.push([at(GEO(1.5,2.1,.18),s.a[0]-s.n[0]*.4,TOP+1.15+1.05+k*2.14,s.a[1]-s.n[1]*.4,0,-Math.atan2(s.n[1],s.n[0]),0),shade(pick(C.WHITEB),.08)]); }); mesh(L); };
  // podium: tall glass between slim piers at the street, then two storeys of pale stone bands with long windows and balconies
  const podium=(glass=1,bal=1)=>{ C.solid(PD,0,PT,m.black,-.04); C.box(PD,.02,.9,'smooth',{core:0,len:1.8,h:.88}); if(glass) C.glassband(PD,.9,PG-.7,{rows:3,w:1.35,core:0,warm:.12,post:3}); [1,2].forEach(i=>{ C.box(PD,pl(i)-.7,pl(i)+1.6,'smooth',{core:0,len:1.8,h:.76}); if(glass) C.glassband(PD,pl(i)+1.6,pl(i)+PF-.7,{rows:1,w:1.35,core:0,warm:.05,post:4}); }); C.box(PD,PT-.72,PT-.2,'smooth',{core:0,len:1.8,h:.3}); if(bal) [1,2].forEach(i=>C.wrap(PD,pl(i)+.35,{d:1.0,h:1.0,from:i===1?5:1,to:-2,slot:1})); };
  const glasspyr=({panes=1,upto=1}={})=>{ const {x,z,b,h}=PY,G=[],L=[],B=[],n=7,rows=8,y0=PT+.2; const pt=(u,v,k)=>{ const r=b*(1-v),a=-r+2*r*u; return [[x+r,y0+h*v,z+a],[x-a,y0+h*v,z+r],[x-r,y0+h*v,z-a],[x+a,y0+h*v,z-r]][k]; }; const an=Math.atan2(b,h),l=Math.hypot(b,h);
    if(panes) add(new H.THREE.ConeGeometry(b*1.39,h-.1,4,1).rotateY(Math.PI/4),m.black,x,y0+h/2,z); for(let k=0;k<4;k++){ for(let j=0;j<rows;j++){ if((j+.5)/rows>upto) continue; const c=Math.max(1,Math.round(n*(1-(j+.5)/rows))); if(panes) for(let i=0;i<c;i++){ const p=pt((i+.5)/c,(j+.5)/rows,k),w=2*b*(1-(j+1)/rows)/c; const g=GEO(Math.max(.2,2*b*(1-(j+.6)/rows)/c-.14),l/rows-.13,.1); g.rotateX(-an); g.rotateY([Math.PI/2,0,-Math.PI/2,Math.PI][k]); g.translate(p[0]+[.1,0,-.1,0][k],p[1]+.05,p[2]+[0,.1,0,-.1][k]); G.push([g,shade(pick(R()<.08?H.WARM:H.GLASS),.34)]); } } for(let q=0;q<4;q++) L.push([bg(pt(0,q/4,k),pt(0,(q+1)/4-.001,k),.2,.2,5),C.WHT]); if(!panes) [.25,.5,.75].forEach(v=>L.push([bg(pt(0,v,k),pt(1,v,k),.12,.12,4),C.WHT])); for(let i=0;i<5;i++) bb(L,...(k%2?[x-b+i*b*.4+.01,x-b+(i+1)*b*.4-.01]:[x+(k?-b-.3:b-.1),x+(k?-b+.1:b+.3)]),y0-.1,y0+.5,...(k%2?[z+(k===1?b-.1:-b-.3),z+(k===1?b+.3:-b+.1)]:[z-b+i*b*.4+.01,z-b+(i+1)*b*.4-.01]),shade(C.WHITEB[1],.06)); } if(G.length) mesh(G,m.pane); mesh(L); };
  const EZ=-3.6, entry=(done=1)=>{ const X=PD.x1,L=[]; C.pilotis([[X+1.1,EZ-3.1],[X+1.1,EZ+3.1]],0,4.5,{r:.3}); if(!done) return; const o={x0:X-.2,x1:X+1.75,z0:EZ-4.2,z1:EZ+4.2,r:{pp:1.4,pn:1.4}}; C.solid(o,4.5,4.95,m.slab); C.ring(o,4.75,{h:.6,d:.14,q:C.WHITEB[2],on:s=>s.side!=='x-'}); C.doors(face('x',X),EZ,3.4,3.2,{q:[70,96,96]}); };
  return {...O,floors,tower,crown,podium,glasspyr,entry,EZ};
};

registerBuilding({ id:'il-office-corporate', name:'Israeli Corporate Headquarters', role:'Office jobs for citizens · 3 × 3 tiles', dist:172, ty:33, seed:1071,
build(H){
  const K=kit(H), {C}=K, {m,face,unit,tufts}=H; C.solid(PD,0,.3,m.slab,.2); K.podium(); const y=C.seamroof(RF.p).top; K.tower(); { const t=C.seamroof(RF.t).top; } K.crown(); { const t=C.seamroof(RF.c).top; C.louvres(face('x',-1),-8.5,-.5,t,t+2.6,{}); C.box({x0:-8.4,x1:-1,z0:-8.5,z1:-.5,r:1.2},t,t+2.9,'white',{len:1.4,h:1.4}); C.flatroof({x0:-8.4,x1:-1,z0:-8.5,z1:-.5,r:1.2,y:t+2.9,p:.3,over:.2,band:0}); K.mast(-4.6,-4.5,t+3,9.4); C.coolers(.8,-5,t,{n:3,k:1.2}); C.solar(-4.6,1.4,t,{n:3,ax:'x',k:1.35}); }
  K.glasspyr(); C.solar(12.6,-2.6,y,{n:3,k:1.5}); C.solar(12.6,-11,y,{n:2,k:1.5}); C.solar(-6,10.4,y,{n:4,ax:'x',k:1.6}); C.coolers(8.8,-9.8,y,{n:4,k:1.35}); unit(-13.8,y,10.4,2.6,1.4,2.6,1); C.planter(1.6,9,{y,kind:'palm',plant:4.6,w:1.4,round:1}); C.planter(1.6,12.6,{y,kind:'boug',w:1.4,round:1});
  K.entry(); C.hsign(face('x',PD.x1),K.EZ,PT-2.5,['מרכז','עסקים'],{size:1.3,pad:.55}); K.lamps(face('x',PD.x1),[[K.EZ-5.6,4.6],[K.EZ+5.6,4.6]]); tufts([[17.2,14],[-17.4,14.8],[17.4,-15]]);
},
// 1: slab with round corners, lift core started, first round columns, bars on site
build1(H){
  const K=kit(H), {C}=K, {m}=H; C.solid(PD,0,.4,m.slab,.1); C.box({x0:-8.4,x1:-1,z0:-8.5,z1:-.5,r:1.2},.4,8.4,'conc',{core:m.slab}); C.cframe({...K.inn(PD,1)},[PG],{y0:.4,nx:7,nz:6,upto:.7,w:.65}); C.pilotis([[-13,-7],[-7,-13],[4,-7],[4,1],[-13,1],[-7,4],[-1,4]],.4,4.6,{r:.5,q:C.BETON}); K.pallet(8,4,.4,C.JERP); K.pallet(11,4,.4,C.JERP); K.bars(7,-5,.4); H.siteboard(15,10.6);
},
// 2: podium in stone bands with open windows, tower floors as round concrete plates on columns with the first white bands, core under its form
build2(H){
  const K=kit(H), {C}=K, {m,face,mesh}=H; C.solid(PD,0,.3,m.slab,.2); K.podium(0,0); C.roofframe({...RF.p,part:.75,prop:.4}); K.tower(0,3,0); const L=[]; for(let i=3;i<NT;i++) C.solid(TW,tl(i+1)-.36,tl(i+1),m.slab,.1); const P=[]; C.segs(TW,-.8,4.4).forEach(s=>P.push(s.a)); for(let i=3;i<NT;i++) C.pilotis(P,tl(i),tl(i+1)-.34,{r:.34,q:C.BETON}); const co={x0:-8.4,x1:-1,z0:-8.5,z1:-.5}; C.box({...co,r:1.2},PT,CR-3,'conc',{core:m.slab,k:1.3}); K.form(K.inn(co,-.1),CR-3,CR+.6); C.roofframe({...RF.t,y:TOP,part:.2,prop:3}); K.crane(8.8,-6,TOP+10,[-1,0],20,.7); K.glasspyr({panes:0}); H.scaffold(face('z',PD.z1),-11,10,PT-2,.1); H.siteboard(PD.x1-.2,8,.3);
},
// 3: white bands to the top but dark behind, the crown an open ring of columns, pyramid half glazed
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; C.solid(PD,0,.3,m.slab,.2); K.podium(0); C.seamroof(RF.p); K.tower(0,8); K.tower(8,NT,0); C.seamroof(RF.t); const P=C.segs(CW,-.5,4).map(s=>s.a); [0,1].forEach(i=>{ C.pilotis(P,TOP+i*FT,TOP+(i+1)*FT-.34,{r:.32,q:C.BETON}); C.solid(CW,TOP+(i+1)*FT-.36,TOP+(i+1)*FT,m.slab,.1); }); const co={x0:-8.4,x1:-1,z0:-8.5,z1:-.5,r:1.2}; C.box(co,TOP,CR+2.9,'conc',{core:m.slab,k:1.2}); K.glasspyr({upto:.5}); K.entry(0); H.scaffold(face('x',TW.x1+.5),-8,-1,26-0,.0+.05); H.siteboard(PD.x1-.2,8,.3);
},
// hit: white bands broken open round the core, crown gone, podium torn at the entrance, the frame of the pyramid stands without glass
destroyed1(H){
  const K=kit(H), {C}=K, {m,face,block,mesh,bb,shade,pick,J,R}=H, BW=C.soot(C.WHITEB), BP=C.soot(C.JERP), BB=C.soot(C.BETON), HP={cols:[...BB,...BW]}, L=[]; H.scorch(-17.5,17.5,-16,16); C.solid(PD,0,.3,m.deck,.2); const Z=.3;
  // sooty slabs, bands left where the wall still stands (height by angle round the tower)
  const top=(x,z)=>{ const a=Math.atan2(z+4.5,x+4.5); return 47+8*Math.cos(a-3.9)-4*Math.cos(a*3+1); }; C.solid(TW,PT-1,28,m.rub,-1.6); for(let i=0;i<NT;i++){ const S=C.segs(TW,0,2.2).filter(s=>top(s.a[0],s.a[1])>tl(i)+1&&R()>.05); C.strip(L,S,tl(i)-.2,tl(i)+1.05,-.5,.4,()=>pick(BW),{v:.24}); C.strip(L,S.filter((s,j)=>j%3===0&&top(s.a[0],s.a[1])>tl(i)+4),tl(i)+1,tl(i)+FT-.2,-.45,-.05,()=>pick(BB),{v:.2,gap:1.7}); }
  mesh(L); K.plates({x0:-14,x1:5,z0:-14,z1:5},[tl(4),tl(5),tl(6),tl(7),tl(8),tl(9)],.5,BB); const co={x0:-8.4,x1:-1,z0:-8.5,z1:-.5}; C.solid(co,1,TOP-9,m.rub,-.3); K.sides(co).forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>TOP-4-i*2-Math.abs(s-(a+b)/2)*1.1,{kind:'conc',cols:BB,t:.5,y0:26})); K.posts({x0:-13.4,x1:4.4,z0:-13.4,z1:4.4},3,3,(x,z)=>Math.min(50,top(x,z)+3),.6);
  { const q=.86,X=face('x',PD.x1),Zf=face('z',PD.z1),hs=(a,b)=>[...K.gaps(a,b,.9,PG-.5,7,1,.8,1),...[1,2].flatMap(i=>K.gaps(a,b,pl(i)+1.25,pl(i)+PF-.5,6,1,.86,1))]; C.brokenwall(X,PD.z0+4.4,PD.z1-4.4,s=>s<-6?12:s<1?4.6+Math.abs(s+3)*.6:12.8,{kind:'smooth',cols:BP,t:.6,rough:.8,holes:hs(PD.z0+4.4,PD.z1-4.4)}); C.brokenwall(Zf,PD.x0+4.4,PD.x1-4.4,s=>13.2-Math.abs(Math.sin(s*.4))*2.6,{kind:'smooth',cols:BP,t:.6,rough:.8,holes:hs(PD.x0+4.4,PD.x1-4.4)}); [[1,1],[1,-1],[-1,1]].forEach(([a,b],k)=>{ const c=Math.atan2(b,a),cx=a>0?PD.x1-4.4:PD.x0+4.4,cz=b>0?PD.z1-4.4:PD.z0+4.4; [0,1,2].forEach(i=>{ C.roundwall(cx,cz,4.4,c-.785,c+.785,i?pl(i)-.5:.05,i?pl(i)+1.25:.9,'smooth',{cols:BP,len:1.7}); C.roundwall(cx,cz,4.0,c-.785,c+.785,i?pl(i)-.5:.05,i?pl(i)+1.25:.9,'smooth',{cols:BB,len:1.7}); }); C.pilotis([[-.6],[0],[.6]].map(([t])=>[cx+Math.cos(c+t)*3.9,cz+Math.sin(c+t)*3.9]),.2,pl(2)+1,{r:.25,q:BB}); }); C.brokenwall(face('z',PD.z0+.6),PD.x0,PD.x1-3,s=>11,{kind:'smooth',cols:BP,t:.6}); C.brokenwall(face('x',PD.x0+.6),PD.z0,PD.z1,s=>11.5,{kind:'smooth',cols:BP,t:.6}); K.posts(K.inn(PD,2.2),6,5,()=>12.6,.5); C.brokenroof({...RF.p,r:0,...K.inn(PD,1),over:0,y:PT-1.2,keep:.46,drop:8}); }
  K.tip(()=>{ const M=[],b=PY.b,h=PY.h,ap=[0,h,0],c=[[b,0,b],[-b,0,b],[-b,0,-b],[b,0,-b]]; c.forEach((p,i)=>{ const q=c[(i+1)%4]; M.push([H.bg(p,ap,.2,.2,5),BW[1]]); [0,.3,.6].forEach(v=>{ const s=r=>r.map((x,k)=>x+(ap[k]-x)*v); M.push([H.bg(s(p),s(q),.15,.15,4),shade(BW[0],.2)]); }); }); mesh(M); },[PY.x,PT-1.6,PY.z],[.1,.1,-.12]);
  H.trim(face('z',TW.z1+.3),-9,-4,tl(4)+.4,.3); K.rub(-14.4,5.4,-14.4,5.4,34,170,HP); K.rub(5,16.4,-14,14.4,6,230,{ember:.09,...HP}); K.rub(-16,6,5,15,5,150,{ember:.06,...HP});
},
// low heap: stump of the core, round corners of the podium, rings of white band lie in it
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,mesh,pick,shade}=H, BW=C.soot(C.WHITEB), BP=C.soot(C.JERP), BB=C.soot(C.BETON), HG={cols:[...BB,...BW,...BP,[222,218,206],[120,160,154]]}; H.scorch(-17.5,17.5,-16,16); C.solid(PD,0,.3,m.deck,.2); const co={x0:-8.4,x1:-1,z0:-8.5,z1:-.5}; C.solid(co,.3,8,m.rub,-.4); K.sides(co).forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>12-i-Math.abs(s-(a+b)/2)*.9,{kind:'conc',cols:BB,t:.5}));
  [[1,1],[1,-1],[-1,1]].forEach(([a,b],k)=>{ const c=Math.atan2(b,a),cx=a>0?PD.x1-4.4:PD.x0+4.4,cz=b>0?PD.z1-4.4:PD.z0+4.4; [4.4,4.0].forEach((r,j)=>C.roundwall(cx,cz,r,c-.785,c+.785,.05,6,'smooth',{cols:j?BB:BP,len:1.7,top:t=>[4.6,3,3.6][k]+1.2*Math.sin(t*4)})); }); C.brokenwall(face('z',PD.z1),PD.x0+4,PD.x1-4,s=>2+Math.sin(s*.9)*.9,{kind:'smooth',cols:BP,t:.6}); C.brokenwall(face('x',PD.x1),PD.z0+4,PD.z1-4,s=>1.8+Math.sin(s)*.8,{kind:'smooth',cols:BP,t:.6}); C.brokenwall(face('x',PD.x0+.6),PD.z0+4,PD.z1-4,s=>3.4,{kind:'smooth',cols:BP,t:.6}); C.brokenwall(face('z',PD.z0+.6),PD.x0+4,PD.x1-4,s=>3.6,{kind:'smooth',cols:BP,t:.6});
  K.rub(-16,6,-14.6,7,7,360,HG); K.rub(-16,16.4,4,14.6,3.6,260,HG); K.rub(4,16.4,-14.6,6,3.2,200,HG); [[6,3.2,8,.2,.4,-.2],[-6,4.2,8,-.35,0,.12],[9,2.6,-6,.1,.8,.3]].forEach(([x,y,z,a,b,c],i)=>K.tip(()=>{ const L=[],o={x0:-6.5,x1:6.5,z0:-6.5,z1:6.5,r:4.8}; C.strip(L,C.segs(o,0,2.2).filter((s,j)=>j%7!==i),-.6,.5,-.5,.2,()=>pick(BW),{v:.2}); mesh(L); },[x,y,z],[a,b,c]));
}});
}
