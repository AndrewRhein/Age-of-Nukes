// Israeli tank factory (il-mill), 4 × 4 tiles: the same plan as `mill`. Kept: four glazed saw-teeth over a long hall, the tall assembly bay with a
// tank rolling out of its striped door, three stacks, the tower crane lifting a turret, the workshop block with its second shutter.
// Israeli: a plant in white and sand concrete. Curved concrete shells instead of sloping sheets on the saw-teeth, sand walls between white frames,
// blue-grey steel louvres, the bay clad in pale blue-grey steel between white concrete piers with the board מפעל טנקים (tank factory), a white
// workshop with a rounded corner and a window ribbon that runs round it, solar water heaters on the flat roofs, pale stacks, T-walls, a Merkava-like tank.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=6.2;            // saw-tooth production hall: walls, eaves, teeth, tooth height
const BX0=4, BX1=16, BZ0=-16, BZ1=-.4, BH=22.8, DZ=[-13,-3.4], DH=11;  // tall assembly bay and its tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2, WR=3;                   // workshop and offices, radius of its rounded corner
const STACKS=[[6.4,-17.9,42,1.3],[9.6,-17.9,37,1.2],[12.6,-17.9,32,1.1]];  // exhaust stacks: x, z, height, radius
const CX=9.4, CZ=3.6, CY1=31, JIB=9.2;                                 // tower crane: mast line, jib height, jib reach
const TX=15.2;                                                         // the finished tank, half out of the door
const TW=(AX1-AX0)/NT, ZC=(DZ[0]+DZ[1])/2;
const LES=[AX0+.45,-11,-6,-1,AX1-.45], BAY=[-13.5,-8.5,-3.5,1.5];      // concrete frames and bays of the hall's long wall
const WN=[3.7,3.2], G1=[6.7,9.8], G2=[11.9,15.6];                      // bay window width, heights of the glass row and the louvre row
const shop={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,r:{pp:WR}}, bay={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1};
const RF={ shop:{kind:'flat',...shop,y:WH,over:.45,p:.9}, bay:{kind:'flat',...bay,y:BH,over:.4,p:.95} };
const arc=t=>Math.sin(t*PI/2)*.86+t*.14;                                // rise of a shell along a tooth, 0..1
const FIRE=[[84,78,70],[70,64,58],[98,90,80]];

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const C=IL(H), {flip}=C, {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,PRIMER,YEL,face,add,bx,glaze,hazard,shutter}=H, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  // square lattice from A to B (crane mast, jib, a fallen or bent boom)
  const latt=(L,A,B,{w=.85,q=[222,160,38]}={})=>{ const a=V(...A),b=V(...B),d=b.clone().sub(a).normalize(); let ux=new THREE.Vector3().crossVectors(d,V(0,1,0)); if(ux.length()<.1) ux=V(1,0,0); ux.normalize(); const uy=new THREE.Vector3().crossVectors(d,ux).normalize(); const n=Math.max(2,Math.round(a.distanceTo(b)/1.6)),c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w));
    c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(q,.2)]); for(let i=0;i<n;i++) L.push([bg(a.clone().lerp(b,i/n).add(c[k]).toArray(),a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]).toArray(),.075,.075,4),shade(q,.3)]); }); };
  // the tower crane while the plant goes up: stands on its own footing through the workshop
  const crane=(L,top,{jib=1,load=0}={})=>{ bb(L,CX-1.6,CX+1.6,0,.8,CZ-1.6,CZ+1.6,[150,148,142]); latt(L,[CX,.8,CZ],[CX,top,CZ]); if(!jib) return; latt(L,[CX-6.5,CY1+1,CZ],[CX+JIB,CY1+1,CZ]); [[CX+JIB-1,CY1+1.6],[CX-5.4,CY1+1.6]].forEach(q=>L.push([bg([CX,CY1+5,CZ],[q[0],q[1],CZ],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>L.push([bg([CX+o,CY1+1.6,CZ],[CX,CY1+5,CZ],.14,.14,4),[222,160,38]]));
    bb(L,CX-6.6,CX-4.6,CY1-1.2,CY1+.8,CZ-.9,CZ+.9,[160,158,150]); bb(L,CX+.8,CX+2.3,CY1-1.7,CY1+.2,CZ+.5,CZ+2.0,[214,154,42]); bb(L,CX+1.0,CX+2.4,CY1-1.3,CY1-.4,CZ+.7,CZ+2.1,[80,134,148]);
    const hx=CX+JIB-1.4; bb(L,hx-.7,hx+.7,CY1-.2,CY1+.3,CZ-.7,CZ+.7,[52,56,60]); if(load){ const y=CY1-load; [-.25,.25].forEach(o=>L.push([bg([hx+o,y+1.2,CZ],[hx+o,CY1,CZ],.08,.08,4),[52,56,60]])); bb(L,hx-.5,hx+.5,y+.8,y+1.4,CZ-.35,CZ+.35,YEL); [-1.6,1.6].forEach(o=>L.push([bg([hx,y+.9,CZ],[hx,y+.35,CZ+o],.05,.05,4),[52,56,60]])); for(let i=0;i<4;i++) bb(L,hx-.3+(i%2)*.4-.2,hx-.3+(i%2)*.4+.2,y-.1+(i>>1)*.4,y+.3+(i>>1)*.4,CZ-3.4,CZ+3.4,shade(pick(C.BETON),.14)); } };
  // curved ribs of the shells: concrete arches with an upright, zs = where along the hall
  const ribs=(L,which,{cols=C.BETON,zs,nz=6,edge=1,w=.42}={})=>which.forEach(i=>{ const a=AX0+i*TW,b=a+TW,n=7,c=()=>shade(pick(cols),.16),p=(k,z)=>[a+TW*k/n,AE+TH*arc(k/n),z]; for(const z of zs||[...Array(nz+1).keys()].map(k=>AZ0+.4+k*(AZ1-AZ0-.8)/nz)){ for(let k=0;k<n;k++) C.beam(L,p(k,z),p(k+1,z),w,.42,c()); bb(L,b-w/2,b+w/2,AE,AE+TH,z-w/2,z+w/2,c()); } if(edge) [[b,AE+TH-.2],[a+.1,AE]].forEach(([x,y])=>bb(L,x-.22,x+.22,y-.25,y+.2,AZ0+.2,AZ1-.2,c())); });
  // one finished tooth: white shell in cast panels, glass to the sun, curved sand gable
  const tooth=(i,{share=1}={})=>{ const a=AX0+i*TW,b=a+TW,n=8,L=[],K=[],z0=AZ0-.45,z1=AZ1+.45,nz=13,e=(z1-z0)/nz; for(let k=0;k<n;k++){ const x0=a+TW*k/n,x1=a+TW*(k+1)/n,y0=AE+TH*arc(k/n)+.12,y1=AE+TH*arc((k+1)/n)+.12,l=Math.hypot(x1-x0,y1-y0),an=Math.atan2(y1-y0,x1-x0); for(let j=0;j<nz*share;j++){ const g=GEO(l+.04,.26,e-.05); g.rotateZ(an); g.translate((x0+x1)/2,(y0+y1)/2,z0+(j+.5)*e); L.push([g,shade(pick(C.WHITEB),.1)]); } }
    mesh(L); const F=face('x',b-.05); if(share<1) return; H.extrude([[a,AE],[b-.05,AE],...[...Array(7)].map((_,k)=>[b-.05-TW*k/7,AE+TH*arc(1-k/7)-.05])],AZ1-AZ0-.3,m.black,0,H.root,0); glaze(F,AZ0+.6,AZ1-.6,AE+.6,AE+TH-.45,15,4,{warm:.1,d:.1,fr:0});
    bb(K,b-.3,b+.62,AE+TH-.32,AE+TH+.32,z0-.05,z1+.05,C.WHITEB[2]); bb(K,b-.1,b+.5,AE+.1,AE+.55,AZ0-.2,AZ1+.2,C.WHITEB[0]); for(let k=0;k<=5;k++){ const z=AZ0+.4+k*(AZ1-AZ0-.8)/5; bb(K,b,b+.42,AE+.5,AE+TH,z-.2,z+.2,shade(C.WHITEB[1],.06)); } mesh(K);
    const top=x=>AE+TH*arc((x-a)/TW)-.1; [face('z',AZ1),flip(face('z',AZ0))].forEach((G,q)=>{ C.wall(G,a+.05,b-.05,AE,AE+TH,'sand',{len:1.0,top}); const A=[]; for(let k=0;k<8;k++) G.bar(A,[a+TW*k/8,AE+TH*arc(k/8)-.12],[a+TW*(k+1.04)/8,AE+TH*arc((k+1.04)/8)-.12],.5,.5,shade(C.WHITEB[k%3],.05)); mesh(A); if(!q) C.portholes(G,[[b-1.7,AE+2.7]],1.5,{warm:.3}); }); };
  // long wall of the hall: concrete foot, sand render, white frames, a row of glass and a row of steel louvres. x1 = how far finished, glass 0 = openings only
  const hallwall=(x1=AX1,{glass=1}={})=>{ const F=face('z',AZ1), S=BAY.filter(c=>c+2.4<x1+.1), w=WN[0]/2, hs=S.flatMap(s=>[[s-w,s+w,...G1],[s-w,s+w,...G2]]), L=[]; S.forEach(s=>{ if(glass) glaze(F,s-w,s+w,...G1,4,2,{warm:.2,fr:0}); else F.bx(s-w,s+w,...G1,0,.05,m.black); if(glass) C.louvres(F,s-w,s+w,...G2,{post:WN[0]/2}); else F.bx(s-w,s+w,...G2,0,.05,m.black); F.bb(L,s-w-.15,s+w+.15,G1[0]-.3,G1[0],0,.55,C.WHITEB[1]); F.bb(L,s-w-.15,s+w+.15,G1[1],G1[1]+.3,0,.75,C.WHITEB[2]); });
    C.wall(F,AX0,x1,.02,2.2,'conc',{holes:[[-10.4,-2.6,0,2.3]]}); C.wall(F,AX0,x1,2.2,AE,'sand',{holes:[...hs,[-10.4,-2.6,0,6.2]]}); LES.filter(s=>s<=x1).forEach(s=>{ for(let y=0;y<AE-.1;y+=2.43) F.bb(L,s-.42,s+.42,y+.015,Math.min(AE+.3,y+2.43)-.015,0,.7,shade(pick(C.WHITEB),.08)); }); for(let s=AX0;s<x1-.1;s+=2.5) F.bb(L,s+.01,Math.min(x1,s+2.5)-.01,AE-.35,AE+.2,0,.62,shade(pick(C.WHITEB),.06)); F.bb(L,AX0,x1,10.6,11.0,0,.5,C.WHITEB[1]); mesh(L); };
  const hallback=()=>{ C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AE+.1,'sand',{}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'sand',{}); C.wall(face('x',AX1),WZ0,AZ1,WH-.2,AE,'sand',{}); C.wall(face('x',AX1),WZ1,AZ1,.02,WH-.2,'sand',{}); };
  // assembly bay: white concrete base and piers, blue-grey steel between them. front 0 leaves the sunlit face above the door open
  const baywall=(front=1)=>{ const F=face('x',BX1),B=face('z',BZ1),D0=DZ[0]-.8,D1=DZ[1]+.8,L=[],yt=front?BH:DH+1.6,win=[BZ0+1.6,BZ1-1.6,DH+2.2,DH+4.7]; [[BZ0,D0],[D1,BZ1]].forEach(([a,b])=>C.wall(F,a,b,.02,3.4,'conc',{})); C.wall(F,BZ0,BZ1,3.4,yt,'steel',{holes:[[D0,D1,0,DH+.8],...(front?[win]:[])]}); if(front){ glaze(F,...win,9,2,{warm:.15,fr:0}); F.bb(L,win[0]-.2,win[1]+.2,win[3],win[3]+.35,0,.95,C.WHITEB[2]); F.bb(L,win[0]-.2,win[1]+.2,win[2]-.3,win[2],0,.5,C.WHITEB[1]); }
    [[F,BZ0+.45],[F,BZ1-.45]].forEach(([G,s])=>{ for(let y=0;y<yt-.1;y+=2.28) G.bb(L,s-.45,s+.45,y+.015,Math.min(yt,y+2.28)-.015,0,.55,shade(pick(C.WHITEB),.08)); }); C.wall(B,BX0,BX1,13.4,BH,'steel',{}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BH,'steel',{}); C.wall(flip(face('x',BX0)),BZ0,BZ1,AE-.2,BH,'steel',{}); for(let y=13.6;y<BH-.1;y+=2.3) B.bb(L,BX1-.9,BX1+.5,y+.015,Math.min(BH,y+2.3)-.015,0,.5,shade(pick(C.WHITEB),.08)); mesh(L); };
  // white workshop with a rounded corner; the upper window ribbon runs all the way round
  const DS=[.9,6.3], shopwalls=(glass=1)=>{ const FX=face('x',WX1),FZ=face('z',WZ1),w1=[7.9,10.6,4.2,6.6],w2=[WX0+.8,WX1-WR-.4,4.2,6.6],w3=[WX0+.8,8.6,1.0,2.8],L=[]; C.solid(shop,0,WH,m.black,-.05); C.box(shop,.02,9.1,'white',{core:0,hx:[w1,[DS[0]-.6,DS[1]+.6,0,6.6],[8.4,10,0,3]],hz:[w2,w3]}); C.box(shop,11.7,WH,'white',{core:0});
    if(glass){ C.glassband(shop,9.1,11.7,{rows:2,core:0,warm:.16,post:3}); glaze(FX,...w1,3,2,{warm:.25,fr:0}); glaze(FZ,...w2,6,2,{warm:.25,fr:0}); glaze(FZ,...w3,4,1,{warm:.35,fr:0}); C.doors(FX,9.2,1.4,2.7); C.brow(FX,8.2,10.4,3.0,{d:1.2}); } C.ring(shop,9.0,{h:.34,d:.5,q:C.WHITEB[1]}); C.ring(shop,11.85,{h:.34,d:1.0,q:C.WHITEB[2]}); if(glass){ FZ.bb(L,w2[0]-.15,w2[1]+.15,w2[3],w2[3]+.24,0,.6,C.WHITEB[2]); FX.bb(L,w1[0]-.15,w1[1]+.15,w1[3],w1[3]+.24,0,.6,C.WHITEB[2]); mesh(L); } };
  const stackPart=(x,z,h,r,o={})=>H.stack(x,z,h,r,{q:[206,200,184],...o});
  const pads=()=>{ const L=[]; STACKS.forEach(([x,z,,r])=>L.push([at(cy(r+.15,r+.15,.5,16),x,.25,z),shade([190,184,170],.1)])); mesh(L); };
  const jag=(L,x,z,y,r,h,cols=FIRE)=>{ for(let i=0;i<16;i++){ if(R()<.3) continue; const t=i/16*2*PI,k=h*Math.pow(R(),1.6)+.2; L.push([at(GEO(2*r*Math.tan(PI/16)*.9,k,.16),x+Math.sin(t)*r,y+k/2,z+Math.cos(t)*r,J(.35),t,J(.35)),shade(pick(cols),.3)]); } };
  const burntstack=(L,x,z,h,r)=>{ const n=Math.max(1,Math.round(h/1.5)),e=h/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,14),x,(j+.5)*e,z),shade(pick(C.soot(C.BETON)),.2)]); jag(L,x,z,h-.1,r,2.4,C.soot(C.BETON)); add(cy(r-.1,r-.1,h-.2,12),m.black,x,h/2,z); };
  const bars=(L,x,z,n,len)=>{ for(let k=0;k<3;k++) for(let i=0;i<n;i++) bb(L,x+i*.26,x+.1+i*.26,.3+k*.2,.42+k*.2,z-len/2,z+len/2,shade(C.REBAR,.3)); [-1,1].forEach(s=>bb(L,x-.2,x+n*.26+.1,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[150,116,74])); };
  const panels=(L,x,z,k)=>{ for(let i=0;i<k;i++) bb(L,x-.75,x+.75,.3+i*.28,.54+i*.28,z-1.15,z+1.15,shade(pick(C.WHITEB),.1)); bb(L,x-.8,x+.8,0,.3,z-1.2,z+1.2,[150,116,74]); };
  const doorframe=()=>{ const F=face('x',BX1); hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); };
  const halldoor=()=>{ const F=face('z',AZ1); bx(-10.4,-2.6,0,6.2,AZ1-.2,AZ1,m.dark); shutter(F,-9.6,-3.4,.1,5.6,[132,152,164]); hazard(F,-10.2,-9.6,0,5.7,0,.5,1); hazard(F,-3.4,-2.8,0,5.7,0,.5,1); bx(-10.4,-2.6,5.6,6.2,AZ1-.1,AZ1+.8,m.white); };
  const rackframe=(L,h,q)=>{ [6,14,22,29].filter(y=>y<h).forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,shade(q,.1))); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,h,-16.85,-16.55,shade(q,.1))); };
  const wreck=(team=1)=>{ const t=C.tank(TX,ZC,0,{hull:m.dark,dark:m.rub,aim:PI,team}); t.scale.setScalar(1.2); return t; };
  return {C,flip,latt,crane,ribs,tooth,hallwall,hallback,baywall,shopwalls,stackPart,pads,burntstack,bars,panels,doorframe,halldoor,rackframe,wreck,V,DS};
};

registerBuilding({ id:'il-mill', name:'Israeli Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const K=kit(H), {C}=K, {THREE,add,root,m,cy,at,bg,merge,bar,bx,bb,shade,face,trim,hazard,shutter,unit,mesh,GEO,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,tufts,forklift}=H, L=[],Q=[],LT=[255,226,160],DK=[52,60,66];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // ---------- production hall ----------
  bx(AX0,AX1,0,AE,AZ0,AZ1,m.black); for(let i=0;i<NT;i++) K.tooth(i); K.hallwall(); K.hallback(); K.halldoor(); trim(face('z',AZ1),AX0+1.0,-10.6,3.2,.42); trim(face('z',AZ1),-2.4,AX1-1.0,3.2,.42);

  // ---------- tall assembly bay: shutter up, tanks on the line, one rolling out ----------
  { const x0=BX0,x1=BX1,z0=BZ0,z1=BZ1,F=face('x',x1);
    [[z0,DZ[0]],[DZ[1],z1]].forEach(([a,b])=>bx(x1-.5,x1,0,BH,a,b,m.black)); bx(x1-.5,x1,DH,BH,DZ[0],DZ[1],m.black); bx(x0,x1,0,BH,z0,z0+.4,m.black); bx(x0,x1-.02,0,BH,z1-.4,z1,m.black); bx(x0,x0+.4,0,BH,z0,z1,m.black);
    bx(x0+.4,x1+.2,0,.16,z0+.4,z1-.4,m.inC); bx(x0+.42,x0+.6,.1,BH-.4,z0+.4,z1-.4,m.inC); bx(x0+.5,x1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC);
    { const A=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(A,x-.25,x+.25,DH+.4,DH+.9,z0+.4,z1-.4,[190,140,40]); } add(merge(A),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    K.doorframe(); shutter(F,DZ[0],DZ[1],DH-2.2,DH,[150,170,182]); trim(F,z0+.9,z1-.9,DH+1.35,.5); K.baywall(); C.hsign(F,ZC,BH-3.5,['מפעל','טנקים'],{size:1.72,pad:1.0});
    const y=C.seamroof(RF.bay).top; C.solar(13,-8.2,y,{n:4,k:1.4}); unit(7.2,y,-12.6,3.2,1.5,4.4,2); unit(7.2,y,-6.8,2.4,1.3,2.6); C.coolers(8.6,-2.8,y,{n:3,ax:'x',k:1.2}); C.aerials(5.2,-3,y,{n:2,h:4}); }

  // ---------- white workshop with the rounded corner ----------
  { const FX=face('x',WX1); K.shopwalls(); shutter(FX,.9,6.3,.1,5.9,[132,152,164]); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.4,0,1.0,m.white); const y=C.seamroof(RF.shop).top; C.solar(12.2,9.6,y,{n:2,k:1.35}); C.solar(6.6,9.8,y,{n:2,k:1.35}); C.coolers(6,4.6,y,{n:2,k:1.25}); C.coolers(6,1.4,y,{n:1,k:1.25}); }

  STACKS.forEach(([x,z,h,r])=>K.stackPart(x,z,h,r)); { const A=[]; K.rackframe(A,29.3,[116,138,150]); [6.4,9.4,12.4].forEach(x=>bb(A,x-.15,x+.15,22,22.3,-17.4,-16.0,[116,138,150])); mesh(A); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=CX,Z=CZ,y0=WH+.7,y1=CY1,M=[],JL=[],Yq=[222,160,38]; K.latt(M,[X,y0,Z],[X,y1,Z]); bb(M,X-1.5,X+1.5,y0-.7,y0+.3,Z-1.5,Z+1.5,[190,186,174]); mesh(M);
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    const n0=root.children.length; K.latt(JL,[X-6.5,y1+1,Z],[X+JIB,y1+1,Z]); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- the finished tank driving out over its slab ----------
  C.tank(TX,ZC,0,{aim:PI}).scale.setScalar(1.2); { const A=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(A,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([176,168,150],.2)); mesh(A); bx(15.2,17.4,0,.14,.6,6.6,m.slab); }

  // ---------- finish: downpipes, lamps, ladder, rails ----------
  { const FX=face('x',BX1),OX=face('x',WX1),HZ=face('z',AZ1),OZ=face('z',WZ1); C.downpipe(HZ,[AX0+1.2,AX1-1.2],.1,16.2,{d:.3}); [-13.9,-8.2,-2.6].forEach(s=>lampAt(FX,s,12.95)); [-12.4,.9].forEach(s=>lampAt(HZ,s,5.6)); lampAt(HZ,-6.5,6.6); [3.6,9.2].forEach(s=>lampAt(OX,s,7.6)); [5.6,10.4].forEach(s=>lampAt(OZ,s,7.6));
    for(let y=.5;y<21.4;y+=.55) FX.bb(L,-1.9,-1.2,y,y+.09,.3,.42,DK); [-1.95,-1.19].forEach(s=>FX.bb(L,s,s+.1,.3,22,.28,.44,DK));
    pipe(L,[[15.7,8.3,.2],[15.7,8.3,7.4]],.2,[168,186,196]); bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[116,138,150]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[140,162,174]); }
  mesh(L); mesh(Q,m.sign);

  // ---------- goods along the walls, T-walls in front ----------
  const P=[]; [[16.0,-1.0,BLU],[16.1,-2.3,RED],[16.4,8.0,[196,176,136]],[3.0,16.0,RED],[1.6,16.0,[196,176,136]],[2.3,17.0,BLU]].forEach(q=>drum(P,...q)); cont(8.4,0,16.4,[196,172,126]); cont(8.8,2.75,16.3,[120,146,160]); cont(-13.4,0,16.7,[206,200,186]); rounds(P,16.4,12.2); rounds(P,13.8,16.4); wheel(P,-1.0,16.2,4); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([150,142,112],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[92,88,68]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); C.twall(18.6,7.8,18.6,13.4,{h:2.2}); tufts([[-15.8,15.9],[3.6,15.9],[15.6,14.9],[16.6,-15.9],[-10,17.3]]);
},

// ---------- 1: slabs and footings, first concrete columns, crane mast starting, bars and cast panels on site ----------
build1(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,siteboard,shade,pick,tufts}=H, L=[];
  bx(AX0,AX1,0,.6,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); C.solid(shop,0,.6,m.slab); K.pads();
  C.cframe({x0:AX0+.2,x1:AX1-.2,z0:AZ0+.2,z1:AZ1-.2},[AE],{y0:.6,nx:4,nz:6,upto:.24,w:.7}); C.cframe({x0:BX0+.2,x1:BX1-.2,z0:BZ0+.2,z1:BZ1-.2},[BH],{y0:.6,nx:3,nz:3,upto:.2,w:.8}); C.box(shop,.6,3.0,'white',{core:0,hx:[[.3,6.9,0,6]]}); C.solid(shop,.6,1.4,m.slab,-.3);
  C.wall(face('z',AZ1),AX0,-10.4,.02,2.2,'conc',{}); bx(AX0+.1,-10.5,.5,2.15,AZ1-.5,AZ1-.02,m.slab);
  K.crane(L,6.2,{jib:0}); K.bars(L,-9.6,16.9,12,2.6); K.bars(L,-13,-7,9,7); K.panels(L,18.2,-12,5); K.panels(L,18.2,-8.4,4); K.panels(L,18.2,9.4,4); for(let i=0;i<4;i++) bb(L,-6+i*2,-4.3+i*2,.6,.9+(i%2)*.3,5,10,shade(pick(C.WOOD),.2)); mesh(L);
  K.stackPart(STACKS[0][0],STACKS[0][1],3.4,STACKS[0][3],{y0:.5,band:0}); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- 2: concrete frames of hall and bay with the curved ribs of the shells, first shell cast, workshop's floors, stacks rising, crane at full height ----------
build2(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,siteboard,scaffold,shade,pick,tufts}=H, L=[];
  bx(AX0,AX1,0,.6,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); C.solid(shop,0,.6,m.slab); K.pads();
  C.cframe({x0:AX0+.2,x1:AX1-.2,z0:AZ0+.2,z1:AZ1-.2},[9,AE],{y0:.6,nx:4,nz:6,w:.7,slabs:0,props:0}); { const A=[]; [9,AE].forEach(y=>[AZ0+.3,AZ1-.3].forEach(z=>bb(A,AX0,AX1,y-.5,y,z-.3,z+.3,shade(C.BETON[0],.08)))); [AX0+.3,AX1-.3].forEach(x=>[9,AE].forEach(y=>bb(A,x-.3,x+.3,y-.5,y,AZ0,AZ1,shade(C.BETON[1],.08)))); mesh(A); } K.ribs(L,[0,1,2,3]); K.tooth(0,{share:.55});
  C.wall(face('z',AZ1),AX0,AX1,.02,2.2,'conc',{holes:[[-10.4,-2.6,0,2.3]]}); bx(AX0+.1,-10.5,.5,2.15,AZ1-.5,AZ1-.02,m.slab); bx(-2.5,AX1-.1,.5,2.15,AZ1-.5,AZ1-.02,m.slab); C.wall(face('z',AZ1),AX0,-11,2.2,8.6,C.BLOCK.map(q=>C.K(q,1.35)),{len:1.1,h:.55}); bx(AX0+.1,-11,2.1,8.5,AZ1-.4,AZ1-.02,m.black);
  C.cframe({x0:BX0+.2,x1:BX1-.2,z0:BZ0+.2,z1:BZ1-.2},[DH+1.4,BH-.5],{y0:.6,nx:2,nz:1,w:.95,slabs:0,props:0}); { const A=[]; [DH+1.4,BH-.5].forEach(y=>{ [BZ0+.6,BZ1-.6].forEach(z=>bb(A,BX0,BX1,y-.6,y,z-.35,z+.35,shade(C.BETON[0],.08))); [BX0+.6,BX1-.6].forEach(x=>bb(A,x-.35,x+.35,y-.6,y,BZ0,BZ1,shade(C.BETON[2],.08))); }); mesh(A); } C.roofframe({...RF.bay,part:.35}); K.doorframe(); scaffold(face('x',BX1),DZ[1]+1.0,BZ1-.2,BH-2); scaffold(face('x',BX1),BZ0+.2,DZ[0]-1.0,BH-2);
  C.cframe({...shop,x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[4.2,8.8],{y0:.6,nx:2,nz:3}); C.cframe({...shop,x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[WH-.4],{y0:8.8,nx:2,nz:3,slabs:0,props:0}); C.box(shop,.6,3.9,'white',{core:0,hx:[[.3,6.9,0,6],[8.4,10,0,3.2]],hz:[[4.8,8.6,1,2.8]]}); C.solid(shop,.6,3.8,m.black,-.25);
  K.crane(L,CY1,{load:9}); K.stackPart(STACKS[0][0],STACKS[0][1],21,STACKS[0][3],{band:0}); K.stackPart(STACKS[1][0],STACKS[1][1],12,STACKS[1][3],{band:0}); K.stackPart(STACKS[2][0],STACKS[2][1],5,STACKS[2][3],{band:0}); K.rackframe(L,14.3,[116,138,150]); K.bars(L,-9.6,16.9,12,2.6); K.panels(L,18.2,-14.4,3); mesh(L); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- 3: three shells and most of the hall closed, the bay's sunlit face still open behind scaffold, workshop white but no roof gear, stacks topped out ----------
build3(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,shutter,scaffold,siteboard,hazard,shade,pick,trim,tufts}=H, L=[];
  bx(AX0,AX1,0,AE,AZ0,AZ1,m.black); for(let i=0;i<3;i++) K.tooth(i); K.ribs(L,[3]); K.hallwall(-1); K.hallback(); K.halldoor(); trim(face('z',AZ1),AX0+1.0,-10.6,3.2,.42); C.wall(face('z',AZ1),-1,AX1,.02,11,C.BLOCK.map(q=>C.K(q,1.35)),{len:1.1,h:.55,holes:[[1.5-1.85,1.5+1.85,...G1]]}); scaffold(face('z',AZ1),-1.0,4,15.5);
  { const F=face('x',BX1); [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>bx(BX1-.5,BX1,0,DH+1.6,a,b,m.black)); bx(BX0,BX1,0,BH,BZ0,BZ0+.4,m.black); bx(BX0,BX1-.02,0,BH,BZ1-.4,BZ1,m.black); bx(BX0,BX0+.4,0,BH,BZ0,BZ1,m.black); bx(BX0+.4,BX1+.2,0,.16,BZ0+.4,BZ1-.4,m.inC); K.doorframe(); K.baywall(0); const S=[]; for(let i=0;i<=3;i++){ const z=BZ0+.45+i*(BZ1-BZ0-.9)/3; bb(S,BX1-.8,BX1,DH+1.6,BH,z-.4,z+.4,shade(pick(C.BETON),.1)); } [15.6,19.2].forEach(y=>bb(S,BX1-.8,BX1-.05,y,y+.5,BZ0,BZ1,shade(pick(C.BETON),.1))); mesh(S); bx(BX1-1.3,BX1-.8,DH+1.6,BH-.3,BZ0+.4,BZ1-.4,m.black); scaffold(F,BZ0+.2,BZ1-.2,BH-2.2); C.seamroof(RF.bay); }
  { const FX=face('x',WX1); K.shopwalls(); FX.bx(.9,6.3,.1,5.9,-.05,.1,m.black); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.4,0,1.0,m.white); C.seamroof(RF.shop); }
  STACKS.forEach(([x,z,h,r],i)=>K.stackPart(x,z,i?h:h-6,r,i?{}:{band:0})); K.crane(L,CY1,{load:2}); K.rackframe(L,29.3,[116,138,150]); bb(L,15.2,17.4,0,.14,.6,6.6,[190,184,170]); mesh(L); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- just hit: shells burst with their ribs standing, walls torn, crane toppled across the hall, tank burnt in the door ----------
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,bx,bb,mesh,face,rubble,scorch,trim,shade,pick,tufts,J,R,at,GEO}=H, L=[], BW=C.soot(C.WHITEB), HB={cols:[...C.soot(C.BETON),...C.soot(C.SAND)]};
  scorch(AX0,BX1+2,BZ0-2,AZ1+2); bx(AX0,AX1,0,.4,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab); C.solid(shop,0,.4,m.slab);
  C.brokenwall(face('z',AZ1),AX0,AX1,s=>s<-12.2?14:s<-10.4?8:s<-2.6?1.4:s<0?9:6,{kind:'sand',holes:[[-15.3,-11.7,...G1],[-.3,3.3,...G1]]}); C.brokenwall(flip(face('x',AX0)),AZ0,AZ1,s=>s<-3?AE-Math.abs(s+10)*.3:10-Math.abs(s)*.3,{kind:'sand'}); C.brokenwall(flip(face('z',AZ0)),AX0,AX1,s=>AE+(s<-4?2:-2),{kind:'sand'});
  { const F=face('z',AZ1); LES.forEach((s,i)=>{ const h=[15.4,9.6,3.2,11.4,7.4][i]; for(let y=0;y<h-.1;y+=2.43) F.bb(L,s-.42,s+.42,y+.015,Math.min(h,y+2.43)-.015,0,.6,shade(pick(BW),.12)); }); }
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.8},[AE],{y0:.4,nx:4,nz:5,upto:.98,w:.6,slabs:0,props:0}); K.ribs(L,[0,1,2],{cols:FIRE,zs:[AZ0+.6,AZ0+5.6],edge:0,w:.5}); K.ribs(L,[0,3],{cols:FIRE,zs:[AZ0+10.6],edge:0,w:.5}); [0,1,2].forEach(i=>{ const b=AX0+(i+1)*TW; bb(L,b-.25,b+.25,AE+TH-.45,AE+TH,AZ0+.2,AZ0+6+(i===0?5:0),shade(FIRE[0],.1)); });
  // pieces of the shells still on the far ribs, more on the floor
  [0,1,2].forEach(i=>{ const a=AX0+i*TW,n=8; for(let k=0;k<n;k++) for(let j=0;j<4;j++){ if(R()<.3+j*.12) continue; const x0=a+TW*k/n,x1=a+TW*(k+1)/n,y0=AE+TH*arc(k/n),y1=AE+TH*arc((k+1)/n),g=GEO(Math.hypot(x1-x0,y1-y0),.26,2.1); g.rotateZ(Math.atan2(y1-y0,x1-x0)+J(.12)); g.translate((x0+x1)/2,(y0+y1)/2+.25,AZ0+1.2+j*2.2); L.push([g,shade(pick(BW),.16)]); } }); for(let i=0;i<22;i++) L.push([at(GEO(1.6+R(),.28,1.8+R()),AX0+2+R()*15,1.2+R()*3.2,-6+R()*18,J(1),R()*3,J(1)),shade(pick(BW),.18)]);
  trim(face('z',AZ1),AX0+1.0,AX0+4.0,3.2,.5);
  // assembly bay: the door frame still stands round the burnt tank, a high corner and one pier remain
  { const F=face('x',BX1); C.brokenwall(F,BZ0,BZ1,s=>s<DZ[0]-.8?20-(s-BZ0)*1.2:s>DZ[1]+.8?10:0,{kind:'conc'}); [[BZ0+.45,21],[BZ1-.45,11]].forEach(([s,h])=>{ for(let y=0;y<h-.1;y+=2.28) F.bb(L,s-.45,s+.45,y+.015,Math.min(h,y+2.28)-.015,0,.55,shade(pick(BW),.14)); }); C.brokenwall(flip(face('z',BZ0)),BX0,BX1,s=>21.4-(s-BX0)*.3,{kind:C.STEELB.map(q=>C.K(q,.62))}); C.brokenwall(flip(face('x',BX0)),BZ0,BZ1,s=>20-(s-BZ0)*.4,{kind:C.STEELB.map(q=>C.K(q,.62))});
    for(let i=0;i<14;i++) [DZ[0]-.8,DZ[1]].forEach((a,k)=>F.bb(L,a,a+.8,i*.62,i*.62+.6,-.2,.7,i%2?[30,28,26]:k?[120,92,40]:[150,112,44])); F.bar(L,[DZ[0]-1.0,8.68],[DZ[1]+1.0,6.6],.7,.9,[60,56,52]); C.beam(L,[BX1-.4,16.5,BZ0+.5],[BX1-.4,12.6,BZ0+6.4],.6,.7,shade(BW[0],.1)); C.sheetfall(BX0+1,BX1-1,BZ0+1,BZ1-1,18,C.STEELB,2.6); }
  // workshop: white shell burnt out, the rounded corner still up
  { const o=C.soot(C.WHITEB); C.brokenwall(face('x',WX1),WZ0,WZ1-WR,s=>s>.6&&s<6.6?0:8.4,{kind:'white',holes:[[7.9,10.6,4.2,6.6]]}); C.brokenwall(face('z',WZ1),WX0,WX1-WR,s=>9.4-Math.abs(s-11)*.45,{kind:'white',holes:[[4.8,11.6,4.2,6.6]]}); C.roundwall(WX1-WR,WZ1-WR,WR,0,PI/2,.02,9.1,'white',{cols:o}); C.roundwall(WX1-WR,WZ1-WR,WR,.2,PI/2-.3,11.7,12.7,'white',{cols:o}); C.roundwall(WX1-WR,WZ1-WR,WR-.5,0,PI/2,.02,9,'white',{cols:C.BLOCK}); [[.12],[.8],[1.4]].forEach(([a])=>bb(L,WX1-WR+Math.cos(a)*(WR-.2)-.15,WX1-WR+Math.cos(a)*(WR-.2)+.15,9,12.6,WZ1-WR+Math.sin(a)*(WR-.2)-.15,WZ1-WR+Math.sin(a)*(WR-.2)+.15,shade(BW[1],.1))); C.brokenroof({...RF.shop,r:0,x1:WX1-2.4,z1:WZ1-2.4,y:9.6,keep:.42,over:0,drop:8}); }
  K.latt(L,[CX,6.5,CZ],[-9.5,8.6,8.2],{q:[170,124,40]}); K.latt(L,[-9.5,8.6,8.2],[-12.2,2.2,-6.4],{q:[160,116,38]}); bb(L,CX-1.6,CX+1.6,0,6.2,CZ-1.6,CZ+1.6,[96,92,86]);
  STACKS.forEach(([x,z,h,r],i)=>{ if(i===1) K.stackPart(x,z,h,r); else K.burntstack(L,x,z,h*[.6,1,.36][i],r); }); K.rackframe(L,17,FIRE[1]);
  mesh(L); K.wreck(); { const t=C.turret(m.dark,m.rub); t.position.set(18.2,.95,-1.2); t.rotation.set(0,-PI/2,.38); } H.cont(8.4,0,16.4,[96,82,62]); H.cont(-13.4,0,16.7,[92,88,80]);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,5.5,260,{ember:.08,...HB}); rubble(BX0+.4,BX1-1.2,BZ0+.4,BZ1-.4,4.2,90,{ember:.08,...HB}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4.6,110,{ember:.06,...HB}); tufts([[-15.8,15.9],[16.6,-15.9]]);
},
// ---------- burnt out: low heaps of concrete, stack stumps, the crane boom bent over the rubble, tank hull in the doorway ----------
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,bx,bb,mesh,face,broken,rubble,scorch,tufts,bg,at,GEO,R,J,shade,pick}=H, BW=C.soot(C.WHITEB), BS=C.soot(C.SAND), HEAP={cols:[...C.soot(C.BETON),...BS,[208,202,188],[190,176,146]]}, L=[];
  scorch(AX0-1,BX1+2.5,BZ0-2.5,AZ1+2); scorch(AX0,AX1,AZ0,AZ1); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab);
  broken(face('z',AZ1),AX0,AX1,s=>1.8+Math.abs(Math.sin(s*.9)),{w:1.3,cols:BS}); broken(flip(face('x',AX0)),AZ0,AZ1,s=>2.6,{w:1.3,cols:BS}); broken(flip(face('z',AZ0)),AX0,BX1,s=>3.4-Math.abs(s)*.06,{w:1.3,cols:BS}); broken(face('x',BX1),BZ0,BZ1,s=>s>DZ[0]-.8&&s<DZ[1]+.8?0:2.6,{w:1.3,cols:BW}); C.roundwall(WX1-WR,WZ1-WR,WR,0,PI/2,.02,3.4,'white',{cols:BW,top:a=>1.4+2*Math.abs(Math.sin(a*3))}); broken(face('x',WX1),WZ0,WZ1-WR,s=>1.6,{cols:BW}); broken(face('z',WZ1),WX0,WX1-WR,s=>2,{cols:BW});
  K.latt(L,[CX+2.4,.9,CZ+5.4],[1.2,6.6,3.0],{q:[160,116,38]}); K.latt(L,[1.2,6.6,3.0],[-9.6,1.2,-2.6],{q:[150,108,36]}); K.latt(L,[-9.6,1.2,-2.6],[-12.6,.9,-9.8],{q:[140,100,34],w:.7}); STACKS.forEach(([x,z,h,r],i)=>K.burntstack(L,x,z,[4.2,2.4,3.4][i],r)); for(let i=0;i<30;i++) L.push([at(GEO(1.5+R(),.28,1.8+R()),AX0+2+R()*16,1.4+R()*2.4,-12+R()*24,J(.8),R()*3,J(.8)),shade(pick(R()<.5?C.WHITEB.map(q=>C.K(q,.8)):BW),.16)]); L.push([bg([17,1.2,-15.4],[18.2,1.15,-10.6],1.1,1.15,12),[196,190,176]]);
  mesh(L); K.wreck(0); C.sheetfall(BX0+1,BX1-1,BZ0+1,BZ1-1,20,C.STEELB,2);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,4.4,320,{ember:.04,...HEAP}); rubble(BX0+.3,BX1-1,BZ0+.3,BZ1-.3,3.6,110,HEAP); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.6,120,HEAP); tufts([[-15.8,15.9],[16.6,-15.9],[-10,17.3]]);
}

}); }
