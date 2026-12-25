// Israeli brutalist office (il-office-brutalist), 3 × 3 tiles: the same plan as `office-brutalist`. Kept: seven office storeys that each reach a
// metre further out than the one below, the dark glass lobby behind raked piers, the four stair towers that clasp the corners and rise through the
// roof, the tallest one at the back with flues and an aerial, the roof lights over the core.
// Israeli: warm cast concrete the colour of dry earth, every storey a closed band over a row of deep shaded cells against the sun, stair towers in golden
// Jerusalem stone with round corners and tall slits, rows of light scoops in the roof, solar water heaters along the sunny roof edges.
{
// ---------- shared by every state (metres) ----------
const LOB=6.2, FH=4.4, NS=7, W=i=>11.5+i*.93, lv=i=>LOB+(i-1)*FH, RY=lv(NS+1);          // lobby, storey, storeys, half width and floor of storey i, roof 37.0
const TC=13, TH=2.8, TW=[[1,1,RY+6],[1,-1,RY+16],[-1,1,RY+5],[-1,-1,RY+7.4]], LI=10;    // stair towers: centre offset, half size, tops; half width of the lobby glass
const EARTHC=[[226,205,178],[216,193,165],[235,216,191],[206,183,155],[221,199,171]], EDGE=[[240,224,200],[232,214,188]];
const tower=([a,b],g=0)=>({x0:a*TC-TH+g,x1:a*TC+TH-g,z0:b*TC-TH+g,z1:b*TC+TH-g,r:1.5}), sq=(w,g=0)=>({x0:-w+g,x1:w-g,z0:-w+g,z1:w-g});
const RF={kind:'flat',...sq(W(NS)),y:RY,over:.3,p:1.3,cols:EDGE,bh:.5};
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
  const O=office(H), {C,sides}=O, {m,mesh,bb,bg,shade,pick,face,block,glaze}=H;
  const storey=(i,glass=1)=>{ const w=W(i),y=lv(i),L=[]; block(-w+.1,w-.1,-w+.1,w-.1,y,y+1.25,m.slab); block(-w+.95,w-.95,-w+.95,w-.95,y+1.2,y+FH,m.black); sides(sq(w)).forEach(([F,a,b])=>C.wall(F,a,b,y+.02,y+1.3,'conc',{cols:EARTHC,len:3,h:1.28,col:0,gap:.09})); sides(sq(w-.9)).forEach(([F,a,b])=>C.eggcrate(F,a,b,y+1.3,y+FH-.02,{nx:7+(i>>1),ny:1,d:.95,t:.5,sill:0,glass,cols:EDGE,warm:.14})); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q])=>bb(L,Math.min(p*(w-1.2),p*w),Math.max(p*(w-1.2),p*w),y+1.3,y+FH-.03,Math.min(q*(w-1.2),q*w),Math.max(q*(w-1.2),q*w),shade(pick(EARTHC),.1))); mesh(L); };
  // lobby: golden plinth, dark glass, raked piers
  const lobby=(glass=1)=>{ block(-LI,LI,-LI,LI,.3,LOB,m.black); sides(sq(LI)).forEach(([F,a,b],i)=>{ C.wall(F,a,b,.3,1.3,'stone',{k:1}); if(glass) glaze(F,a+.2,b-.2,1.4,LOB-.3,14,3,{warm:.35,fr:0}); }); const L=[]; [-6.6,-3.3,0,3.3,6.6].forEach(s=>[1,-1].forEach(q=>{ if(s===0&&q>0) return; [0,1,2].forEach(k=>{ const p=t=>[[q*(LI+.6+1.9*t),.3+(LOB-.3)*t,s],[s,.3+(LOB-.3)*t,q*(LI+.6+1.9*t)]]; [0,1].forEach(h=>H.root&&C.beam(L,p(k/3)[h],p((k+.98)/3)[h],.7,.6,shade(pick(EARTHC),.12))); }); })); mesh(L); };
  const stair=(t,{top=t[2],y0=0,glass=1}={})=>{ const o=tower(t),h=top; C.solid(o,y0,h,m.slab,-.05); C.box(o,y0+.02,Math.min(h,lv(5)),'stone',{core:0,k:1.3}); if(h>RY-1) C.box(o,RY-.5,h,'stone',{core:0,k:1.15}); if(glass&&h>RY+2) [[face('x',o.x1),t[1]*TC],[face('z',o.z1),t[0]*TC]].forEach(([F,c])=>[-.75,.75].forEach(e=>{ F.bx(c+e-.28,c+e+.28,RY+2.1,h-1.1,.14,.2,m.black); const L=[]; [-.42,.42].forEach(q=>F.bb(L,c+e+q-.12,c+e+q+.12,RY+2,h-1,.1,.42,shade(EDGE[0],.08))); mesh(L); })); };
  const slab=mt=>{ block(-15.9,15.9,-15.9,15.9,0,.24,mt||m.slab); if(!mt){ const L=[]; C.paving(L,sq(15.9),.2,.3,{t:1.9,cols:C.JERP,v:.14}); mesh(L); } };
  return {...O,storey,lobby,stair,slab};
};

registerBuilding({ id:'il-office-brutalist', name:'Israeli Concrete Office Block', role:'Office jobs for citizens · 3 × 3 tiles', dist:142, ty:24, seed:1081,
build(H){
  const K=kit(H), {C}=K, {m,mesh,bb,bg,shade,pick,face,block,unit,tufts,stack,at,GEO}=H; K.slab(); K.lobby(); for(let i=1;i<=NS;i++) K.storey(i); const y=C.flatroof(RF).top; TW.forEach(t=>K.stair(t));
  TW.forEach((t,i)=>{ const o=K.inn(tower(t),0),r=C.flatroof({...o,y:t[2],p:.5,over:.22,cols:EDGE,band:i===1?1:0,bh:.26,t:1.5}); if(i===1){ [[-1.2,-1,8.6],[.2,-1.2,9.6],[1.4,-.6,7.4]].forEach(([a,b,h])=>stack(t[0]*TC+a,t[1]*TC+b,t[2]+h,.42,{y0:t[2],band:0,q:[222,216,202]})); K.mast(t[0]*TC-1.6,t[1]*TC+1.6,t[2],10); } else C.solar(t[0]*TC,t[1]*TC,r.top,{n:2,k:1.05}); });
  // light scoops over the core
  { const L=[],G=[]; bb(L,-6.6,6.6,y,y+.5,-6.6,6.6,shade(EDGE[1],.05)); for(let i=0;i<3;i++) for(let j=0;j<4;j++){ const x=-4.4+i*4.2,z=-4.95+j*3.3; bb(L,x+1.4,x+1.7,y+.5,y+2.7,z-1.35,z+1.35,shade(pick(EARTHC),.12)); [0,1,2].forEach(k=>L.push([at(GEO(1.16,.22,2.7),x+1.0-k*1.02,y+2.35-k*.62,z,0,0,.55),shade(pick(EDGE),.12)])); [-1.3,1.3].forEach(e=>{ [0,1,2].forEach(k=>bb(L,x+.5-k*1.02,x+1.5-k*1.02,y+.5,y+2.2-k*.62,z+e-.1,z+e+.1,shade(pick(EARTHC),.12))); }); for(let k=0;k<2;k++) bb(G,x+1.7,x+1.78,y+.8,y+2.4,z-1.2+k*1.22,z-.02+k*1.22,shade(pick(H.GLASS),.3)); } mesh(L); mesh(G,m.pane); }
  C.solar(14.6,-.6,y,{n:5,k:1.7}); C.solar(-2.2,14.4,y,{n:5,ax:'x',k:1.7}); C.coolers(-14.4,2.4,y,{n:4,k:1.4}); unit(-14,y,-5,2.8,1.5,2.8,1); C.coolers(2,-14.6,y,{n:4,ax:'x',k:1.4}); unit(-5,y,-14.2,2.8,1.5,2.8,1);
  // entrance to the sun: deep concrete canopy with a stair in golden stone
  { const F=face('x',LI),L=[]; [-2.6,2.6].forEach(s=>{ for(let k=0;k<3;k++) bb(L,LI,LI+4.6,.3+k*1.25,.28+(k+1)*1.25,s-.3,s+.3,shade(pick(EARTHC),.12)); }); for(let k=0;k<3;k++) bb(L,LI+k*1.6,LI+(k+1)*1.6-.02,4.05,4.7,-3.2,3.2,shade(pick(EDGE),.08)); mesh(L); C.doors(F,0,3.2,3,{y0:.3,q:[70,84,92]}); H.stairs(face('x',LI+4),-2.2,2.2,0,3,.16,.6,C.JERP[1]); K.lamps(F,[[-1.9,3.6],[1.9,3.6]]); }
  tufts([[16.6,14],[-16.8,11],[12,-17]]);
},
// 1: slab, four stair cores started, first columns, golden plinth, stone and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); TW.forEach((t,i)=>C.box(K.inn(tower(t),0),.3,[5.6,7.4,4.4,6.4][i],'conc',{core:m.slab,cols:EARTHC,len:1.6})); C.cframe(sq(LI),[LOB],{y0:.3,nx:5,nz:5,upto:.55,w:.7}); C.wall(face('x',LI),-LI+1,LI-1,.3,1.3,'stone',{}); H.block(LI-.6,LI-.02,-LI+1,LI-1,.3,1.25,m.slab); K.pallet(-3,2,.3,C.JER); K.pallet(0,2,.3,C.JER); K.bars(3,-5,.3); H.siteboard(15.2,3,.24);
},
// 2: stepped concrete frame up to the roof, two storeys already faced, cores under their yellow forms, crane
build2(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); K.lobby(0); K.storey(1,0); K.storey(2,0); for(let i=3;i<=NS;i++) C.cframe(sq(W(i),.3),i<NS?[lv(i+1)]:[RY-.4],{y0:lv(i),nx:6,nz:6,w:.6,slabs:i<NS,props:i===NS-1}); C.roofframe({...RF,part:.45}); TW.forEach((t,i)=>{ const h=t[2]-[1,7,1,1][i]; K.stair(t,{top:h,glass:0}); K.form(K.inn(tower(t),-.1),h,h+3.4); }); K.crane(0,0,RY+17,[0,1],15,.8); H.scaffold(face('z',LI+2.6),-9,9,LOB,.2); H.siteboard(15.2,0,.24);
},
// 3: all storeys faced with dark cells, roof half poured, cores finished but for the tallest
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); K.lobby(0); for(let i=1;i<=NS;i++) K.storey(i,0); C.roofframe({...RF,part:.62,prop:.4}); TW.forEach((t,i)=>{ if(i!==1){ K.stair(t,{glass:0}); C.flatroof({...tower(t),y:t[2],p:.5,over:.22,cols:EDGE,band:0,t:1.5}); } else { K.stair(t,{top:t[2]-6,glass:0}); K.form(K.inn(tower(t),-.1),t[2]-6,t[2]-2.6); } }); H.scaffold(face('x',W(4)+.1),-8.6,8.6,lv(5)-1,.05); H.siteboard(15.4,-8.4,.24);
},
// hit: upper storeys torn away toward the sun corner, floor plates hang over the lobby, all four towers stand burnt, the tall one broken
destroyed1(H){
  const K=kit(H), {C,sides}=K, {m,face,mesh,bb,shade,pick,J}=H, BC=C.soot(EARTHC), BS=C.soot(C.JER), BB=C.soot(C.BETON), HP={cols:[...BB,...BC]}; H.scorch(-17.5,17.5,-17.5,17.5); K.slab(m.deck); C.solid(sq(LI),.3,LOB+6,m.rub,-1.2);
  const cut=[[s=>s>2?24-(s-2)*.5:33-Math.abs(s+8)*.3],[s=>s>4?20:s>-6?27+Math.sin(s)*1.5:34],[s=>35-Math.abs(s-3)*.2],[s=>36-Math.abs(s)*.2]];
  for(let i=1;i<=NS;i++){ const w=W(i),y=lv(i); sides(sq(w)).forEach(([F,a,b],k)=>{ const f=cut[k][0],n=Math.round((b-a)/3.2); if(k>1&&i>6) return; let r=null; const run=[]; for(let j=0;j<n;j++){ const s=a+(b-a)*(j+.5)/n,ok=f(s)>y+1.2; if(ok){ if(!r) run.push(r=[a+(b-a)*j/n,0]); r[1]=a+(b-a)*(j+1)/n; } else r=null; } run.forEach(([p,q])=>{ if(q-p<2) return; C.brokenwall(F,p,q,s=>y+1.6,{kind:'conc',cols:BC,y0:y,t:1.5,rough:.35}); if(f((p+q)/2)>y+FH-.5) C.eggcrate(k<2?F:F,p,q,y+1.5,y+FH-.02,{nx:Math.max(1,Math.round((q-p)/2.8)),ny:1,d:.1,t:.44,sill:0,glass:0,cols:BC,gone:.35}); }); }); }
  C.eggcrate(face('x',LI+.1),-LI,LI,.3,LOB,{nx:6,ny:1,d:.6,t:.6,sill:0,glass:0,cols:BC}); C.eggcrate(face('z',LI+.1),-LI,LI,.3,LOB,{nx:6,ny:1,d:.6,t:.6,sill:0,glass:0,cols:BC});
  K.plates(sq(W(2),.8),[lv(2),lv(3)],.8,BC); K.plates(sq(W(4),.8),[lv(4),lv(5)],.62,BC); K.plates({...sq(W(6),.8),x1:4,z1:3},[lv(6),lv(7)],.6,BC); K.posts(sq(W(3),.6),6,6,(x,z)=>x+z>12?19:x+z>0?25:31,.6,BC);
  TW.forEach((t,i)=>{ const o=tower(t),h=[27,42,36,41][i]; C.solid(o,.3,h-2.5,m.rub,-.4); sides({...o,r:0}).forEach(([F,a,b],k)=>C.brokenwall(F,a+.5,b-.5,s=>h-k*1.1-Math.abs(s-(a+b)/2)*.9,{kind:'stone',cols:BS,t:.5,holes:k<2&&i!==0?[[(a+b)/2-1,(a+b)/2-.5,RY+1.6,h-2],[(a+b)/2+.5,(a+b)/2+1,RY+1.6,h-2]]:[]})); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q])=>C.roundwall(p>0?o.x1-1.5:o.x0+1.5,q>0?o.z1-1.5:o.z0+1.5,1.5,Math.atan2(q,p)-Math.PI/4,Math.atan2(q,p)+Math.PI/4,.3,h-2.2+J(2),'stone',{cols:BS,len:1.4})); });
  H.trim(face('z',W(6)+.1),-14.6,-10,lv(7)-.3,.3); K.rub(-LI-4,LI+4,-LI-4,LI+4,17,230,{ember:.06,...HP}); K.rub(2,17,2,17,6,120,{ember:.1,...HP});
},
// low heap of earth-coloured slabs with two tower stumps, a row of shaded cells lies across the front
destroyed2(H){
  const K=kit(H), {C,sides}=K, {m,mesh,shade,pick}=H, BC=C.soot(EARTHC), BS=C.soot(C.JER), BB=C.soot(C.BETON), HG={cols:[...BB,...BS,...BC,[204,178,140],[188,162,126]]}; H.scorch(-17.5,17.5,-17.5,17.5); K.slab(m.deck);
  TW.forEach((t,i)=>{ const o=tower(t),h=[3.4,9,5.4,7.6][i]; C.solid(o,.3,h-1.4,m.rub,-.4); sides({...o,r:0}).forEach(([F,a,b],k)=>C.brokenwall(F,a+.4,b-.4,s=>h-k*.6-Math.abs(s-(a+b)/2)*.5,{kind:'stone',cols:BS,t:.5})); [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q])=>C.roundwall(p>0?o.x1-1.5:o.x0+1.5,q>0?o.z1-1.5:o.z0+1.5,1.5,Math.atan2(q,p)-Math.PI/4,Math.atan2(q,p)+Math.PI/4,.3,h-1.4,'stone',{cols:BS,len:1.4})); });
  K.rub(-16.5,16.5,-16.5,16.5,5.4,520,HG); K.rub(-8,16,0,16,3,140,HG); K.plates(sq(12),[2.4],.4,BC);
  K.tip(()=>{ C.eggcrate(H.face('x',0),-6,6,0,2.9,{nx:5,ny:1,d:.8,t:.42,sill:0,glass:0,cols:BC}); C.brokenwall(H.face('x',.1),-6,6,s=>1.6,{kind:'conc',cols:BC,y0:-1.4,t:.5,rough:.4,holes:[[-7,7,0,3]]}); },[13.4,2.4,1],[0,.12,-.5]);
}});
}
