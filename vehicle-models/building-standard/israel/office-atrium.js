// Israeli atrium office (il-office-atrium), 3 × 3 tiles: the same plan as `office-atrium`. Kept: the tall slab at the back, the lower slab on the
// shaded street, the full-height glass atrium between them whose roof slopes down to the sunlit street, the lift core that closes it at the back, the
// low pavilion in the front corner.
// Israeli: white concrete frames round blue-grey glass, with a deeper frame every second floor; the core and the pavilion in rough golden Jerusalem
// stone, the pavilion with arches and a roof terrace under a pergola with bougainvillea; rows of solar water heaters on every roof. Board: משרדים (offices).
{
// ---------- shared by every state (metres) ----------
const GF=5.2, FH=3.9, lvl=i=>i?GF+(i-1)*FH:0;         // ground storey, upper storey, floor level of storey i
const NN=13, NS=8, EN=lvl(NN), ES=lvl(NS);            // storeys: tall slab, lower slab; their roofs 52.0 and 32.5
const N={x0:-17,x1:17,z0:-15,z1:-5.5}, S={x0:-17,x1:5,z0:5.5,z1:15}, K0={x0:-17,x1:-11,z0:-5.5,z1:5.5}, KH=58.5, P={x0:5,x1:17,z0:5.5,z1:15}, PH=9.4;
const A={xa:-11,ya:ES+.4,xb:16.4,yb:7.2}, ys=x=>A.ya+(x-A.xa)*(A.yb-A.ya)/(A.xb-A.xa);   // glass roof: top edge at the core, foot at the street
const BLUEG=[[112,140,158],[132,160,176],[92,120,140],[150,176,190],[78,104,124]];     // blue-grey panes
const RF={ n:{kind:'flat',...N,y:EN,over:.45,p:1.1,ax:'x',bh:.45}, s:{kind:'flat',...S,y:ES,over:.45,p:1.0,ax:'x',bh:.45}, k:{kind:'flat',...K0,y:KH,over:.3,p:.9,ax:'z',bh:.4}, p:{kind:'flat',...P,y:PH,over:.3,p:.9,ax:'x'} };
const NL=[...Array(NN)].map((_,i)=>lvl(i+1)), SL=NL.slice(0,NS);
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
  const O=office(H), {C,bays}=O, {m,mesh,bb,bg,at,GEO,shade,pick,face,block,glaze,add,R}=H; H.GLASS.splice(0,9,...BLUEG);
  // white frame, two storeys high, with a thin floor line half way and four panes to a bay
  const front=(F,s0,s1,y0,y1,nx,ny,{glass=1,skip}={})=>{ bays(F,s0,s1,y0,y1,{nx,ny,px:2,py:4,d:.72,t:.78,ty:.95,glass,skip,warm:.07}); const L=[],f=(y1-y0)/ny,e=(s1-s0)/nx; for(let j=0;j<ny;j++) for(let i=0;i<nx;i++) if(!skip||!skip(i,j)) F.bb(L,s0+i*e+.4,s0+(i+1)*e-.4,y0+(j+.5)*f-.42,y0+(j+.5)*f+.18,.05,.3,shade(pick(C.STEELB),.1)); mesh(L); };
  const slabN=(o={})=>{ block(N.x0,N.x1,N.z0,N.z1,0,EN,m.slab); front(face('x',N.x1),N.z0+.3,N.z1-.3,GF,EN-.3,3,6,o); front(face('z',N.z1),N.x0,N.x1,GF,EN-.3,10,6,{...o,skip:(i,j)=>{ const x=N.x0+(i+1)*34/10,y=GF+(j+1)*(EN-.3-GF)/6; return x<K0.x1+.3||y<ys(Math.min(16,Math.max(-11,x)))-1; }}); front(C.flip(face('z',N.z0)),N.x0+.3,N.x1-.3,GF,EN-.3,10,6,o); C.wall(C.flip(face('x',N.x0)),N.z0,N.z1,.02,EN-.3,'white',{k:1.2}); };
  const slabS=(o={})=>{ block(S.x0,S.x1,S.z0,S.z1,0,ES,m.slab); front(face('z',S.z1),S.x0+.3,S.x1-.3,GF,ES-.3,7,4,o); front(face('x',S.x1),S.z0+.3,S.z1-.3,PH+.6,ES-.3,3,3,o); front(C.flip(face('x',S.x0)),S.z0+.3,S.z1-.3,GF,ES-.3,3,4,o); };
  // ground storey: golden piers with tall glass between them
  const ground=(F,s0,s1,n,glass=1)=>{ const Q=[],e=(s1-s0)/n; for(let i=0;i<n;i++) Q.push([s0+(i+.5)*e,.35]); C.archwins(F,Q,e*.66,3.9,{style:'seg',glass,warm:.35,sill:0,rw:.3,ny:2}); C.wall(F,s0,s1,.02,GF-.3,'stone',{k:1.1,holes:C.archholes(Q,e*.66,3.9)}); };
  const core=(top=KH-.25,glass=1)=>{ block(K0.x0,K0.x1,K0.z0,K0.z1,0,top,m.slab); const X=face('x',K0.x1),hs=[]; [-2.7,2.7].forEach(s=>{ if(glass) hs.push(C.thermo(X,s,ES+2.4,KH-2.6,{w:1.5,d:.45,step:1.3,warm:.2})); else { hs.push([s-.8,s+.8,ES+2.4,KH-2.6]); X.bx(s-.8,s+.8,ES+2.4,KH-2.6,0,.05,m.black); } }); C.wall(X,K0.z0,K0.z1,ES-1,top,'stone',{k:1.3,holes:hs}); C.wall(face('z',K0.z1),K0.x0,K0.x1,ES-1,top,'stone',{k:1.3}); C.wall(C.flip(face('x',K0.x0)),K0.z0,K0.z1,.02,top,'stone',{k:1.4}); C.wall(C.flip(face('z',K0.z0)),K0.x0,K0.x1,EN,top,'stone',{k:1.4}); };
  // sloping glass roof with its white ribs, and the glass front at its foot
  const slope=({panes=1,upto=1,front:fr=1}={})=>{ const dx=A.xb-A.xa,dy=A.yb-A.ya,l=Math.hypot(dx,dy),an=Math.atan2(dy,dx),z0=N.z1+.2,z1=S.z0-.1,rows=28,cols=8,du=l/rows,dw=(z1-z0)/cols,G=[],L=[],B=[],put=(g,t,o,z)=>{ g.rotateZ(an); g.translate(A.xa+dx*t-dy/l*o,A.ya+dy*t+dx/l*o,z); return g; };
    if(panes){ for(let i=0;i<rows;i++) if((i+.5)/rows<upto) for(let j=0;j<cols;j++) G.push([put(GEO(du-.13,.1,dw-.13),(i+.5)/rows,.14,z0+(j+.5)*dw),shade(pick(R()<.05?H.WARM:H.GLASS),.34)]); mesh(G,m.pane); B.push(put(GEO(l*upto,.1,z1-z0),upto/2,.03,(z0+z1)/2)); add(H.merge(B),m.black); }
    for(let j=0;j<=cols;j+=2) for(let i=0;i<9;i++) L.push([put(GEO(l/9-.03,.5,.22),(i+.5)/9,.1,z0+j*dw),shade(pick(C.WHITEB),.08)]); for(let i=0;i<=rows;i+=4) L.push([put(GEO(.2,.36,z1-z0),i/rows,.1,(z0+z1)/2),shade(pick(C.WHITEB),.08)]); mesh(L);
    if(fr){ const F=face('x',A.xb); glaze(F,z0,z1,.2,A.yb-.2,7,4,{warm:.35,fr:0}); const M=[]; [z0+.1,-1.7,1.7,z1-.1].forEach(s=>F.bb(M,s-.18,s+.18,0,A.yb+.2,0,.5,C.WHT)); F.bb(M,z0-.1,z1+.1,A.yb-.2,A.yb+.5,0,.7,C.WHT); F.bb(M,-2.6,2.6,3.6,4,0,1.5,C.WHT); mesh(M); H.trim(face('x',A.xb+.68),z0,z1,A.yb+.16,.1); C.doors(F,0,2.6,3,{q:[70,96,108]}); } };
  const pavilion=(glass=1)=>{ block(P.x0,P.x1,P.z0,P.z1,0,PH,m.slab); const X=face('x',P.x1),Z=face('z',P.z1),ax=[[7.1,.4],[10.25,.4],[13.4,.4]],az=[[6.6,.4],[9.7,.4],[12.8,.4],[15.4,.4]].map(([s],i)=>[6.7+i*2.9,.4]); [[X,ax,P.z0,P.z1],[Z,az,P.x0,P.x1]].forEach(([F,Q,a,b])=>{ C.archwins(F,Q,2.0,5.4,{glass,warm:.3,sill:0,ny:3}); C.wall(F,a,b,.02,PH-.25,'stone',{k:1.15,holes:C.archholes(Q,2.0,5.4)}); C.stringcourse(F,a,b,6.7,{h:.4,d:.32}); }); };
  const slabs=(mt=m.slab)=>{ block(-17.2,17.2,-15.2,15.2,0,.35,mt); };
  return {...O,front,slabN,slabS,ground,core,slope,pavilion,slabs};
};

registerBuilding({ id:'il-office-atrium', name:'Israeli Atrium Office', role:'Office jobs for citizens · 3 × 3 tiles', dist:152, ty:29, seed:1051,
build(H){
  const K=kit(H), {C}=K, {m,face,unit,tufts,mesh,bb,shade}=H; K.slabs();
  K.slabN(); K.ground(face('x',N.x1),N.z0,N.z1,3); K.ground(C.flip(face('z',N.z0)),N.x0,N.x1,10); { const y=C.seamroof(RF.n).top; C.solar(-1.2,-8.2,y,{n:4,ax:'x',k:1.6}); C.solar(12,-8.2,y,{n:3,ax:'x',k:1.6}); C.solar(6,-12.3,y,{n:3,ax:'x',k:1.6}); unit(-6.5,y,-12.4,3.2,1.6,2.8,1); C.aerials(14.2,-13,y,{n:3,h:5,ax:'x'}); C.coolers(-1,-12.6,y,{n:2,ax:'x',k:1.4}); }
  K.slabS(); K.ground(face('z',S.z1),S.x0,S.x1,7); { const y=C.seamroof(RF.s).top; C.solar(-9.5,12.8,y,{n:4,ax:'x',k:1.5}); C.solar(2.6,10.4,y,{n:3,k:1.5}); C.coolers(-13,8,y,{n:3,ax:'x',k:1.35}); unit(-5,y,8.2,3,1.5,2.6,1); }
  K.core(); { const y=C.seamroof(RF.k).top; C.solar(-13,0,y,{n:3,k:1.5}); K.mast(-15.4,-3.6,y,8); }
  K.slope(); K.pavilion(); { const y=C.seamroof(RF.p).top; C.pergola(6.3,10.4,7,13.2,y,2.7,{ax:'x',vine:2}); C.solar(14.6,10.4,y,{n:3,k:1.35}); }
  C.hsign(face('x',P.x1),10.25,7.9,'משרדים',{size:1.5,pad:.5}); K.lamps(face('x',P.x1),[[8.7,4.4],[11.8,4.4]]); K.lamps(face('z',P.z1),[[8.15,4.4],[13.95,4.4]]);
  { const L=[]; for(let i=0;i<7;i++) bb(L,17.25,18.4,0,.2,-4.8+i*1.4+.03,-4.8+(i+1)*1.4-.03,shade(C.JERP[1],.14)); mesh(L); }
  tufts([[17.8,16],[-17.8,15.8],[17.8,-15.8]]);
},
// 1: slab, core started, first columns with bars, stone and bars on site
build1(H){
  const K=kit(H), {C}=K, {m}=H; K.slabs(); C.box(K0,.35,7,'conc',{core:m.slab}); C.cframe(K.inn(N),[5.2],{y0:.35,upto:.8,nx:8,nz:2,w:.6}); C.cframe(K.inn(S),[5.2],{y0:.35,upto:.5,nx:5,nz:2,w:.6}); C.wall(face(H,P),P.z0,P.z1,.35,1.8,'stone',{k:1.15}); H.block(P.x1-.6,P.x1-.02,P.z0,P.z1,.3,1.75,m.slab); K.pallet(-6,-2,.35,C.JER); K.pallet(-3,-2,.35,C.JER); K.pallet(8.5,9,.35,C.JER); K.bars(2,-3,.35); H.siteboard(15.8,3.4);
  function face(h,p){ return h.face('x',p.x1); }
},
// 2: both slabs as bare frames up to the roof, core with its yellow form, first ribs of the glass roof, crane
build2(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slabs(); C.cframe(K.inn(N),NL.slice(0,NN-1),{y0:.35,nx:8,nz:2,w:.6}); C.cframe(K.inn(N),[EN-.4],{y0:NL[NN-2],nx:8,nz:2,w:.6,slabs:0,props:0}); C.roofframe({...RF.n,part:.45}); C.cframe(K.inn(S),SL.slice(0,NS-1),{y0:.35,nx:5,nz:2,w:.6}); C.cframe(K.inn(S),[ES-.4],{y0:SL[NS-2],nx:5,nz:2,w:.6,slabs:0,props:0}); C.roofframe({...RF.s,part:.4});
  C.box(K0,.35,EN+1.4,'conc',{core:m.slab,k:1.3}); K.form(K0,EN+1.4,EN+5); H.block(N.x1-1,N.x1,N.z0+.3,N.z1-.3,GF,GF+15.4,m.black); K.front(face('x',N.x1),N.z0+.3,N.z1-.3,GF,GF+15.5,3,2,{glass:0}); H.block(P.x0+.1,P.x1-.5,P.z0+.1,P.z1-.5,.3,5,m.slab); C.wall(face('x',P.x1),P.z0,P.z1,.3,3.6,'stone',{k:1.15}); C.wall(face('z',P.z1),P.x0,P.x1,.3,2.8,'stone',{k:1.15}); H.block(P.x1-.6,P.x1-.02,P.z0,P.z1,.3,3.5,m.slab); H.block(P.x0,P.x1,P.z1-.6,P.z1-.02,.3,2.7,m.slab); C.cframe(K.inn(P),[PH-.3],{y0:5,nx:3,nz:2,slabs:0,props:0}); C.roofframe({...RF.p,part:.4});
  K.slope({panes:0,front:0}); K.crane(-4,0,EN+4,[1,0],18,.7); H.scaffold(face('z',S.z1),S.x0+.3,S.x1-.3,15,.3); H.siteboard(16.6,-2);
},
// 3: white frames closed with dark openings, the top of the tall slab still open, half of the glass roof laid
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slabs(); K.slabN({glass:0}); K.slabS({glass:0}); K.ground(face('x',N.x1),N.z0,N.z1,3,0); K.ground(face('z',S.z1),S.x0,S.x1,7,0); K.core(KH-4,0); C.cframe(K.inn(K0),[KH-.4],{y0:KH-4,nx:2,nz:2,slabs:0,props:0}); C.roofframe({...RF.k,part:.4,prop:3}); C.roofframe({...RF.n,part:.6,prop:.4}); C.seamroof(RF.s); K.slope({upto:.5,front:0}); K.pavilion(0); C.roofframe({...RF.p,part:.6,prop:.4});
  H.scaffold(face('x',N.x1),N.z0+.3,N.z1-.3,30,.75); H.siteboard(17,-2);
},
// hit: the tall slab torn off in steps, white frame with empty bays, the glass roof fallen in between its ribs
destroyed1(H){
  const K=kit(H), {C}=K, {m,face,block,mesh,bg,shade,pick}=H, BW=C.soot(C.WHITEB), BS=C.soot(C.JER), BB=C.soot(C.BETON), HP={cols:[...BB,...BW]}, RING=[[150,130,96],[128,110,82]]; H.scorch(-17.5,17.5,-15.5,15.5); K.slabs(m.deck);
  const hN=s=>s<-10?44:s<-3?41+(s+3)*.3:s<6?33-s*.4:s<11?25:29, hS=s=>s<-10?25:s<-3?22:15+Math.abs(s-1)*.6; block(N.x0+1.4,N.x1-1.4,N.z0+1.4,N.z1-1.4,.3,19,m.rub); block(S.x0+1.4,S.x1-1.4,S.z0+1.4,S.z1-1.4,.3,11,m.rub);
  const gn=K.gaps(N.x0,N.x1,GF,EN,12,12,.68,.6), gz=K.gaps(N.z0,N.z1,GF,EN,4,12,.66,.6);
  C.brokenwall(face('z',N.z1),N.x0,N.x1,hN,{kind:'white',t:.6,holes:gn}); C.brokenwall(face('x',N.x1),N.z0,N.z1,s=>29-Math.abs(s+8)*.8,{kind:'white',t:.6,holes:gz}); C.brokenwall(face('z',N.z0+.6),N.x0,N.x1,s=>hN(s)+3,{kind:'white',t:.6,holes:gn}); K.plates(K.inn(N,1),NL.slice(0,10).filter(y=>y>18),.55); K.posts(K.inn(N,.8),8,2,x=>hN(x)+1.5);
  C.brokenwall(face('z',S.z1),S.x0,S.x1,hS,{kind:'white',t:.6,holes:[...K.gaps(S.x0,S.x1,GF,ES,8,7,.68,.6),...K.gaps(S.x0,S.x1,0,GF-.6,7,1,.6,.8)]}); C.brokenwall(face('x',S.x1),S.z0,S.z1,s=>16-Math.abs(s-7)*.5,{kind:'white',t:.6,holes:K.gaps(S.z0,S.z1,GF,ES,4,7,.66,.6)}); C.brokenwall(face('x',S.x0+.6),S.z0,S.z1,s=>25,{kind:'white',t:.6}); C.brokenwall(face('z',S.z0+.6),S.x0,S.x1,hS,{kind:'white',t:.6}); K.plates(K.inn(S,1),SL.filter(y=>y>10&&y<24),.55); K.posts(K.inn(S,.8),5,2,x=>hS(x)+1);
  C.solid(K0,.3,40,m.rub,-.5); K.sides(K0).forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>49-i*2-Math.abs(s-(a+b)/2)*.8,{kind:'stone',t:.55,y0:i<2?26:.3,holes:i?[]:[[-3.4,-2,ES,60],[2,3.4,ES,60]]}));
  { const L=[]; [-5,-2.4,.2,2.8,5.2].forEach((z,k)=>{ const t=[.9,.6,.95,.5,.8][k]; for(let i=0;i<8;i++) if((i+1)/8<=t+.05){ const p=u=>[A.xa+(A.xb-A.xa)*u,ys(A.xa+(A.xb-A.xa)*u)-2-(k%2)*3*u,z]; L.push([bg(p(i/8),p((i+1)/8),.2,.2,4),shade(pick(BW),.2)]); } }); mesh(L); }
  { const X=face('x',P.x1),Z=face('z',P.z1),w={glass:0,cols:BS,ring:RING,sill:0},q=[[7.1,.4],[10.25,.4]],q2=[[9.6,.4],[12.5,.4]]; C.archwins(X,q,2,5.4,w); C.brokenwall(X,P.z0,P.z1,s=>s>12?3.4:7.6,{kind:'stone',t:.6,holes:C.archholes(q,2,5.4)}); C.archwins(Z,q2,2,5.4,w); C.brokenwall(Z,P.x0,P.x1,s=>s>14?3:s>8?7.2:5,{kind:'stone',t:.6,holes:[...C.archholes(q2,2,5.4),[5.7,7.7,.4,9]]}); }
  C.brokenroof({...RF.p,y:6.4,keep:.4,drop:5}); H.trim(face('z',N.z1+.1),-16.6,-11.4,39,.3); K.rub(N.x0+.4,N.x1-.4,N.z0+.4,N.z1-.4,20,120,HP); K.rub(-11,17,-5.5,5.5,4.5,190,{ember:.1,...HP}); K.rub(S.x0+.4,S.x1-.4,S.z0+.4,S.z1-.4,12,100,HP); K.rub(P.x0,P.x1,P.z0,P.z1,3,80,{cols:[...BB,...BS]});
},
// low heap: stump of the golden core, two arches of the pavilion, white frames and ribs in the rubble
destroyed2(H){
  const K=kit(H), {C}=K, {m,face,mesh,bg,shade,pick}=H, BW=C.soot(C.WHITEB), BS=C.soot(C.JER), BB=C.soot(C.BETON), HG={cols:[...BB,...BW,...BS,[222,218,206],[196,204,208]]}, RING=[[150,130,96],[128,110,82]]; H.scorch(-17.5,17.5,-15.5,15.5); K.slabs(m.deck);
  C.solid(K0,.3,7,m.rub,-.5); K.sides(K0).forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>10-i*.8-Math.abs(s-(a+b)/2)*.7,{kind:'stone',t:.55})); C.brokenwall(face('z',N.z0+.6),N.x0,N.x1,s=>4.5+Math.sin(s*.6)*1.6,{kind:'white',t:.6}); C.brokenwall(face('x',N.x1),N.z0,N.z1,s=>4.6-Math.abs(s+11)*.4,{kind:'white',t:.6}); C.brokenwall(face('z',S.z1),S.x0,S.x1,s=>2.4+Math.sin(s)*1,{kind:'white',t:.6});
  { const X=face('x',P.x1),q=[[7.1,.4],[10.25,.4]]; C.archwins(X,q,2,5.4,{glass:0,cols:BS,ring:RING,sill:0}); C.brokenwall(X,P.z0,P.z1,s=>s>12?1.6:6.4,{kind:'stone',t:.6,holes:C.archholes(q,2,5.4)}); }
  K.rub(N.x0,N.x1,N.z0,N.z1,5.4,260,HG); K.rub(S.x0,S.x1,S.z0,S.z1,4.2,210,HG); K.rub(-11,17,-5.5,5.5,2.6,170,HG); K.rub(P.x0,P.x1,P.z0,P.z1,2.2,90,HG); { const L=[]; [[-6,3,2,8,3.4,-3],[1,3.6,-3,13,1.2,2],[5,2.6,3,15,.6,-3]].forEach(([a,b,c,d,e,f])=>L.push([bg([a,b,c],[d,e,f],.2,.2,4),shade(BW[1],.2)])); mesh(L); }
}});
}
