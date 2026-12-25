// Iranian brutalist office (ir-office-brutalist), 3 × 3 tiles: the same plan as `office-brutalist`. Kept: seven office storeys that each reach a metre
// further out than the one below, the glass lobby drawn back under them, the four stair towers that clasp the corners and rise through the roof, the
// tallest one at the back with the aerial, the roof lights over the core.
// Iranian: 1970s sand concrete. Every storey is a row of deep pointed vaults with turquoise soffits, the lobby an open pointed arcade, the four stair
// towers end as concrete wind towers, nine turquoise domes light the core, a tall tiled portal stands out in the sun.
{
// ---------- shared by every state (metres) ----------
const LOB=6.2, FH=4.4, NS=7, W=i=>11.5+i*.93, lv=i=>LOB+(i-1)*FH, RY=lv(NS+1);          // lobby, storey, storeys, half width and floor of storey i, roof 37.0
const TC=13, TH=2.8, TW=[[1,1,RY+8.6],[1,-1,RY+17],[-1,1,RY+7.6],[-1,-1,RY+10]], LI=9.6, BD=1.7;    // stair towers: centre offset, half size, tops; half width of the lobby glass; depth of the vaults
const PW=9.2, PH=15.6, PX=10.6, PD=6.2;                                                 // portal: width, height, foot, how far it stands out
const tower=([a,b],g=0)=>({x0:a*TC-TH+g,x1:a*TC+TH-g,z0:b*TC-TH+g,z1:b*TC+TH-g}), sq=(w,g=0)=>({x0:-w+g,x1:w-g,z0:-w+g,z1:w-g});
const BASIN=[[224,212,184],[215,203,174],[232,221,195],[207,194,164]];
const RF={kind:'flat',...sq(W(NS)),y:RY,over:.25,p:1.2,bh:.5};
// ---------- helpers shared by the Iranian offices (same text) ----------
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
  const sides=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];
  return {sides,C,flip,gaps,tip,rub,crane,form,pallet,bars,plates,posts,mast,inn};
};
const kit=H=>{
  const O=office(H), {C,sides}=O, {m,mesh,bb,shade,pick,face,block}=H; RF.cols=BASIN;
  const corner=(w,y0,y1,cols)=>{ const L=[]; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q])=>{ for(let y=y0;y<y1-.1;y+=1.5) bb(L,Math.min(p*(w-BD),p*w),Math.max(p*(w-BD),p*w),y+.015,Math.min(y1,y+1.5)-.015,Math.min(q*(w-BD),q*w),Math.max(q*(w-BD),q*w),shade(pick(cols),.09)); }); mesh(L); };
  // one storey: a dark core and a row of deep pointed vaults on each side
  const storey=(i,{glass=1,raw=0,cols=BASIN}={})=>{ const w=W(i),y=lv(i); block(-w+BD,w-BD,-w+BD,w-BD,y,y+FH,m.black); block(-w+.1,w-.1,-w+.1,w-.1,y-.02,y+.12,m.slab); sides(sq(w-BD)).forEach(([F,a,b])=>{ C.eggcrate(F,a,b,y+.05,y+FH,{nx:5,ny:1,d:BD,t:.95,sill:.17,cols:raw?C.CONCS:cols,glass,tile:raw?0:1,ring:raw?null:C.CREAM,warm:.2,rise:1.75}); }); corner(w,y+.05,y+FH,raw?C.CONCS:cols); };
  const lobby=({glass=1,raw=0}={})=>{ block(-LI,LI,-LI,LI,.3,LOB,m.black); sides(sq(LI)).forEach(([F,a,b])=>C.eggcrate(F,a,b,.3,LOB,{nx:4,ny:1,d:1.7,t:1.0,sill:0,cols:raw?C.CONCS:C.TRAV,ring:raw?null:C.TURQ,tile:raw?0:1,glass,warm:.4})); const L=[]; [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([p,q])=>bb(L,Math.min(p*LI,p*(LI+1.7)),Math.max(p*LI,p*(LI+1.7)),.3,LOB,Math.min(q*LI,q*(LI+1.7)),Math.max(q*LI,q*(LI+1.7)),shade(pick(C.TRAV),.08))); mesh(L); };
  // stair tower: tall star lattice over the stairs and two rings of tile on its street faces, wind tower head above the roof
  const stair=(t,o={})=>{ C.badgir(t[0]*TC,t[1]*TC,t[2],{w:TH*2,kind:'conc',slots:3,head:(t[2]-RY-2.2)/t[2],k:1.5,tile:1,...o}); if(o.part==='broken') return; sides(tower(t)).forEach(([F,a,b],k)=>{ if([t[0]>0,t[1]>0,t[0]<0,t[1]<0][k]){ const s=(a+b)/2,top=lv(4)+1.6; C.lattice(F,s,(3.4+top)/2,2.6,top-3.4,{q:C.TURQ,fq:C.CREAM,size:1.3,warm:1}); [1.7,top+1.5].forEach(y=>C.frieze(F,a+.05,b-.05,y,{h:1.5,d:.16})); } }); };
  // towers still being poured: a concrete box up to h
  const cast=(t,h)=>{ C.box(tower(t),.3,h,'conc',{core:m.slab,k:1.3}); };
  const slab=mt=>{ block(-15.9,15.9,-15.9,15.9,0,.24,mt||m.slab); if(!mt){ const L=[]; C.paving(L,sq(15.9),.2,.3,{t:1.9,cols:C.TRAV,v:.12}); mesh(L); } };
  const portal=(o={})=>C.iwan(face('x',PX),0,PW,PH,{y0:.24,d:PD,bk:.4,yb:lv(3),b:1.25,aw:4.6,ah:8.6,kind:'conc',merlons:{w:1.4,h:1.1,cols:BASIN},team:1,...o});
  const domes=(y,o={})=>[-1,0,1].forEach(i=>[-1,0,1].forEach(j=>C.dome(i*4.7,j*4.7,y,1.95,{h:2.7,drum:.7,cols:'turq',pattern:0,wins:0,tile:0,fin:0,eye:0,...o})));
  return {...O,storey,lobby,stair,cast,slab,portal,domes};
};

registerBuilding({ id:'ir-office-brutalist', name:'Vaulted Concrete Office Block', role:'Office jobs for citizens · 3 × 3 tiles', dist:142, ty:24, seed:1081,
build(H){
  const K=kit(H), {C}=K, {m,mesh,bb,shade}=H; K.slab(); K.lobby(); for(let i=1;i<=NS;i++) K.storey(i); const y=C.flatroof({...RF,merlons:{w:1.9,h:1.3,d:.6}}).top; TW.forEach(t=>K.stair(t)); K.portal(); H.stairs(H.face('x',PX+PD+.1),-3.0,3.0,0,2,.16,.4,C.TRAV[1]);
  { const L=[]; C.paving(L,sq(7.4),y,y+.42,{t:2.1,cols:C.TRAV}); mesh(L); } K.domes(y+.35); K.mast(TC,-TC,TW[1][2],9.5);
  C.evapcoolers(14.4,-1.6,y,{n:4,k:1.55}); C.evapcoolers(0,14.2,y,{n:4,ax:'x',k:1.55}); C.watertanks(-13.6,3.4,y,{n:3,k:1.6}); C.evapcoolers(-13.4,-4.4,y,{n:2,k:1.5}); C.evapcoolers(1,-14.2,y,{n:4,ax:'x',k:1.5}); H.tufts([[16.6,14],[-16.8,11],[12,-17]]);
},
// 1: slab, the four stair cores started, first pointed bays of the lobby, tiles and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); TW.forEach((t,i)=>K.cast(t,[5.6,7.4,4.4,6.4][i])); C.cframe(sq(LI),[LOB],{y0:.3,nx:5,nz:5,upto:.55,w:.7}); C.eggcrate(face('x',LI),-LI,0,.3,LOB,{nx:2,ny:1,d:1.7,t:1,sill:0,cols:C.CONCS,ring:null,tile:0,glass:0}); C.eggcrate(face('z',LI),-LI,-LI/2,.3,LOB,{nx:1,ny:1,d:1.7,t:1,sill:0,cols:C.CONCS,ring:null,tile:0,glass:0}); K.pallet(-3,2,.3,C.TURQ); K.pallet(0,2,.3,C.CREAM); K.pallet(-3,-1,.3,C.TEAL); K.bars(3,-5,.3); H.siteboard(15.2,5,.24);
},
// 2: raw vaults up to the fourth storey, frame above them, cores ahead under their yellow forms, portal in brick, crane
build2(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); K.lobby({glass:0,raw:1}); for(let i=1;i<=4;i++) K.storey(i,{glass:0,raw:1}); for(let i=5;i<=NS;i++) C.cframe(sq(W(i),.3),i<NS?[lv(i+1)]:[RY-.4],{y0:lv(i),nx:6,nz:6,w:.6,slabs:i<NS,props:i===NS-1}); C.roofframe({...RF,part:.45}); TW.forEach((t,i)=>{ const h=t[2]-[3,8,3,3][i]; K.cast(t,h); K.form(K.inn(tower(t),-.1),h,h+3.2); }); K.portal({part:'frame',merlons:0,team:0}); K.crane(0,0,RY+18,[0,1],15,.8); H.scaffold(face('z',W(4)+.1),-9,9,lv(5)-1,.05); H.siteboard(15.4,9,.24);
},
// 3: all storeys vaulted but dark and half of them still raw, wind towers slotted, small domes half laid, portal half tiled
build3(H){
  const K=kit(H), {C}=K, {m,face}=H; K.slab(); K.lobby({glass:0}); for(let i=1;i<=NS;i++) K.storey(i,{glass:i<4?1:0,raw:i>4}); C.roofframe({...RF,part:.62,prop:.4}); TW.forEach((t,i)=>{ if(i!==1) K.stair(t); else { K.cast(t,t[2]-7); K.form(K.inn(tower(t),-.1),t[2]-7,t[2]-3.8); } }); K.domes(RY+.3,{part:'frame',share:.6}); K.portal({part:'frame',tiled:.5,merlons:0,team:0}); H.scaffold(face('z',W(6)+.1),-8.6,8.6,lv(7)-1,.05); H.siteboard(15.4,-9.4,.24);
},
// hit: upper storeys torn away toward the sun corner, floor plates hang over the lobby, all four towers stand burnt, half the portal left
destroyed1(H){
  const K=kit(H), {C,sides}=K, {m,face,mesh,bb,shade,pick,J}=H, BC=C.soot(BASIN), HP={cols:[...BC,...C.soot(C.CONCS),[60,120,112]]}; H.scorch(-17.5,17.5,-17.5,17.5); K.slab(m.deck); H.block(-LI+1.4,LI-1.4,-LI+1.4,LI-1.4,.3,LOB+7,m.dark);
  const cut=[s=>s>3?17:s>-4?25:36,s=>s>4?17:s>-5?27:36,s=>38,s=>38];
  for(let i=1;i<=NS;i++){ const w=W(i),y=lv(i); sides(sq(w-BD)).forEach(([F,a,b],k)=>{ const n=5,e=(b-a)/n; let r=null; const run=[]; for(let j=0;j<n;j++){ if(cut[k](a+(j+.5)*e)>y+FH-.4){ if(!r) run.push(r=[j,j]); r[1]=j+1; } else r=null; } run.forEach(([p,q])=>C.eggcrate(F,a+p*e,a+q*e,y+.05,y+FH,{nx:q-p,ny:1,d:BD,t:.95,sill:.17,rise:1.75,cols:BC,glass:0,ring:null,tile:0,gone:i>2?.14:0})); }); if(i<4||i<NS+1){ const L=[]; [[1,-1],[-1,1],[-1,-1],...(i<4?[[1,1]]:[])].forEach(([p,q])=>bb(L,Math.min(p*(w-BD),p*w),Math.max(p*(w-BD),p*w),y,y+FH-.03,Math.min(q*(w-BD),q*w),Math.max(q*(w-BD),q*w),shade(pick(BC),.2))); mesh(L); } }
  sides(sq(LI)).forEach(([F,a,b])=>C.eggcrate(F,a,b,.3,LOB,{nx:4,ny:1,d:1.7,t:1,sill:0,cols:BC,ring:null,tile:0,glass:0})); [2,3,4].forEach(i=>K.plates(sq(W(i),2),[lv(i+1)],.8,BC)); K.plates({...sq(W(6),2),x1:3,z1:2},[lv(6),lv(7),RY],.6,BC); K.posts(sq(W(3),1.6),5,5,(x,z)=>x+z>10?20:x+z>0?25:33,.6,BC);
  TW.forEach((t,i)=>K.stair(t,{part:'broken'})); K.portal({part:'broken',merlons:0}); C.lay(()=>[0,1,2].forEach(i=>C.dome(i*4.2-4.2,0,0,1.9,{h:2.7,drum:.7,cols:'turq',pattern:0,wins:0,tile:0,fin:0,part:'broken'})),[-3.4,lv(6),-5],[.2,.2,-.2]);
  H.trim(face('z',W(6)+.1),-14.6,-10,lv(7)-.3,.3); K.rub(-LI-4,LI+4,-LI-4,LI+4,17,230,{ember:.06,...HP}); K.rub(3,17,2,17,6,140,{ember:.08,...HP}); C.sherds(3,17,-6,16,90,{h:4,k:1.8});
},
// low heap of concrete with four tower stumps, a row of pointed vaults lies across the front
destroyed2(H){
  const K=kit(H), {C,sides}=K, {m}=H, BC=C.soot(BASIN), HG={cols:[...BC,...C.soot(C.CONCS),[178,162,130],[190,176,146],[52,128,120]]}; H.scorch(-17.5,17.5,-17.5,17.5); K.slab(m.deck);
  TW.forEach((t,i)=>{ const h=[4.6,11,6.4,8.6][i],o=tower(t); C.solid(o,.3,h-2,m.dark,-.4); sides(o).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>h-k*.6-Math.abs(s-(a+b)/2)*.6,{kind:'conc',cols:BC,t:.6})); }); C.brokenwall(H.face('x',PX+PD-.6),-PW/2,-2.4,s=>9.4+Math.sin(s*2),{kind:'tile',t:1.2}); C.brokenwall(H.face('x',PX+PD-.6),2.4,PW/2,s=>5.6+Math.sin(s*2),{kind:'tile',t:1.2});
  K.rub(-16.5,16.5,-16.5,16.5,6.0,560,HG); K.rub(-8,16,0,16,3,140,HG); K.plates(sq(12),[3.0],.35,BC); C.sherds(2,16,-10,14,110,{h:3.6,k:1.8});
  K.tip(()=>C.eggcrate(H.face('z',0),-7.5,7.5,-2.2,2.2,{nx:4,ny:1,d:BD,t:.95,sill:.17,rise:1.75,glass:0,ring:null,tile:0,cols:BC}),[-2,3.6,12.6],[-.75,.1,.05]); C.dome(4,-4,3.6,1.9,{h:2.7,drum:.7,cols:'turq',pattern:0,wins:0,tile:0,fin:0,part:'broken'});
}});
}
