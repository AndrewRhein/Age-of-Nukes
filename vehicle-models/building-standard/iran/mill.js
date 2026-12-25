// Iranian tank factory (ir-mill), 4 × 4 tiles: the same plan as `mill`. Kept: four long roofs side by side over the production hall, the tall assembly bay with a
// tank rolling out of its striped door, three stacks, the tower crane lifting a turret, the workshop block with its second shutter.
// Iranian: four brick barrel vaults with a turquoise net and tiled gable ends instead of the saw-teeth, one giant pointed bay under each of them, the tank door
// as a tiled portal higher than the bay with the board کارخانه تانک (tank factory), a workshop in sand concrete with deep pointed bays, round brick stacks
// with rings of tile, swamp coolers on straw-coloured roofs.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=5.2;            // vaulted production hall: walls, springing, vaults, their rise
const BX0=4, BX1=15.4, BZ0=-16, BZ1=-.4, BH=21.4, DZ=[-13,-3.4], DH=13.2;  // tall assembly bay and its tank door (tip of the arch)
const PH=25.6, PD=1.5;                                                 // tiled portal in front of it: height, depth
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2;                         // workshop and offices
const STACKS=[[6.4,-17.8,42,1.45],[9.8,-17.8,37,1.35],[13,-17.8,32,1.25]]; // exhaust stacks: x, z, height, radius
const CX=9.4, CZ=3.6, CY1=31, JIB=9.2;                                 // tower crane: mast line, jib height, jib reach
const TX=15.2;                                                         // the finished tank, half out of the door
const TW=(AX1-AX0)/NT, ZC=(DZ[0]+DZ[1])/2, BAY=[-13.5,-8.5,-3.5,1.5], AW=[3.7,13.2,2.4];  // bays of the hall's long wall; their arch: width, height, sill
const SD=[3.6,5,6.2], UPW=[8.5,11.5];                                  // workshop door: middle, width, height; upper bays
const hall={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, shop={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, bay={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1};
const RF={ hall:{kind:'vault',...hall,y:AE,h:TH,ax:'z',n:NT,lights:4,ov:.45}, shop:{kind:'flat',...shop,y:WH,over:.45,p:.85,merlons:{w:1.5,h:1.1,cols:null}}, bay:{kind:'flat',...bay,y:BH,over:.35,p:.95} };
const FIRE=[[84,72,58],[70,60,48],[98,84,66]], YL=[222,160,38];

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const C=IR(H), {flip}=C, {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,face,add,bx,hazard,shutter}=H, V=(x,y,z)=>new THREE.Vector3(x,y,z);
  RF.shop.merlons.cols=C.CONCS;
  // square lattice from A to B (crane mast, jib, a fallen or bent boom)
  const latt=(L,A,B,{w=.85,q=YL}={})=>{ const a=V(...A),b=V(...B),d=b.clone().sub(a).normalize(); let ux=new THREE.Vector3().crossVectors(d,V(0,1,0)); if(ux.length()<.1) ux=V(1,0,0); ux.normalize(); const uy=new THREE.Vector3().crossVectors(d,ux).normalize(); const n=Math.max(2,Math.round(a.distanceTo(b)/1.6)),c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w));
    c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(q,.2)]); for(let i=0;i<n;i++) L.push([bg(a.clone().lerp(b,i/n).add(c[k]).toArray(),a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]).toArray(),.075,.075,4),shade(q,.3)]); }); };
  // the tower crane while the plant goes up: stands on its own footing through the workshop
  const crane=(L,top,{jib=1,load=0}={})=>{ bb(L,CX-1.6,CX+1.6,0,.8,CZ-1.6,CZ+1.6,[150,148,142]); latt(L,[CX,.8,CZ],[CX,top,CZ]); if(!jib) return; latt(L,[CX-6.5,CY1+1,CZ],[CX+JIB,CY1+1,CZ]); [[CX+JIB-1,CY1+1.6],[CX-5.4,CY1+1.6]].forEach(q=>L.push([bg([CX,CY1+5,CZ],[q[0],q[1],CZ],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>L.push([bg([CX+o,CY1+1.6,CZ],[CX,CY1+5,CZ],.14,.14,4),YL]));
    bb(L,CX-6.6,CX-4.6,CY1-1.2,CY1+.8,CZ-.9,CZ+.9,[160,158,150]); bb(L,CX+.8,CX+2.3,CY1-1.7,CY1+.2,CZ+.5,CZ+2.0,[214,154,42]); bb(L,CX+1.0,CX+2.4,CY1-1.3,CY1-.4,CZ+.7,CZ+2.1,[80,134,148]);
    const hx=CX+JIB-1.4; bb(L,hx-.7,hx+.7,CY1-.2,CY1+.3,CZ-.7,CZ+.7,[52,56,60]); if(load){ const y=CY1-load; [-.25,.25].forEach(o=>L.push([bg([hx+o,y+1.2,CZ],[hx+o,CY1,CZ],.08,.08,4),[52,56,60]])); bb(L,hx-.5,hx+.5,y+.8,y+1.4,CZ-.35,CZ+.35,H.YEL); [-1.6,1.6].forEach(o=>L.push([bg([hx,y+.9,CZ],[hx,y+.35,CZ+o],.05,.05,4),[52,56,60]])); for(let i=0;i<4;i++) bb(L,hx-.3+(i%2)*.4-.2,hx-.3+(i%2)*.4+.2,y-.1+(i>>1)*.4,y+.3+(i>>1)*.4,CZ-3.4,CZ+3.4,shade(pick(C.WOOD),.14)); } };
  // long wall of the hall: one giant pointed bay under each vault, the second one with the shutter. n = bays finished, glass 0 = openings only
  const hallwall=(n=NT,{glass=1,raw=0,top=AE}={})=>{ const F=face('z',AZ1), S=BAY.slice(0,n), x1=AX0+n*TW, P=S.map(s=>[s,AW[2]]), A=S.filter(s=>s!==BAY[1]), hs=[...C.archholes(A.map(s=>[s,AW[2]]),AW[0],AW[1]),...(n>1?[[BAY[1]-AW[0]/2,BAY[1]+AW[0]/2,0,AW[2]+AW[1]]]:[])], o=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.2,nx:4,ny:5};
    C.archwins(F,A.map(s=>[s,AW[2]]),AW[0],AW[1],o); if(n>1) C.archwins(F,[[BAY[1],.02]],AW[0],AW[1]+AW[2],{...o,sill:0,ny:6}); C.wall(F,AX0,x1,.02,1.6,'base',{holes:hs}); C.wall(F,AX0,x1,1.6,top,'buff',{cols:raw?C.RAW:C.BUFF,holes:hs}); if(!raw&&top===AE){ C.frieze(F,AX0,x1,AE-.72,{h:.95,d:.3,size:.95}); }
    if(!raw){ const L=[]; for(let i=0;i<=n;i++){ const s=Math.min(x1-.3,Math.max(AX0+.3,AX0+i*TW)); for(let y=0;y<AE-1.5;y+=1.55) F.bb(L,s-.3,s+.3,y+.012,Math.min(AE-1.35,y+1.55)-.012,0,.42,shade(pick(C.BUFF),.12)); } mesh(L); } };
  const hallback=()=>{ C.wall(flip(face('x',AX0)),AZ0,AZ1,.02,AE,'buff',{glaze:5}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'buff',{}); C.wall(face('x',AX1),WZ0,AZ1,WH-.2,AE,'buff',{}); C.wall(face('x',AX1),WZ1,AZ1,.02,WH-.2,'buff',{}); };
  // assembly bay: brick with glazed diamonds, the tiled portal in front
  const baywall=(top=BH)=>{ const F=face('x',BX1),B=face('z',BZ1); C.wall(B,BX0,BX1,WH,top,'buff',{glaze:4}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,top,'buff',{glaze:4}); C.wall(flip(face('x',BX0)),BZ0,BZ1,AE-.2,top,'buff',{}); };
  const portal=(o={})=>C.iwan(face('x',BX1),ZC,15.9,PH,{d:PD,bk:1,yb:BH,b:1.3,aw:DZ[1]-DZ[0],ah:DH,open:1,...o});
  const bayin=(L,top=BH)=>{ [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>bx(BX1-.5,BX1,0,top,a,b,m.black)); bx(BX1-.5,BX1,DH-2,top,DZ[0],DZ[1],m.black); bx(BX0,BX1,0,top,BZ0+.02,BZ0+.4,m.black); bx(BX0,BX1-.02,0,top,BZ1-.4,BZ1-.02,m.black); bx(BX0+.02,BX0+.4,0,top,BZ0,BZ1,m.black); bx(BX0+.4,BX1+PD,0,.16,BZ0+.4,BZ1-.4,m.inC); bx(BX0+.42,BX0+.6,.1,top-.4,BZ0+.4,BZ1-.4,m.inC); bx(BX0+.5,BX1-.5,.1,top-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC); };
  const stripes=(h=5.6)=>{ const F=face('x',BX1+PD); hazard(F,DZ[0]-.62,DZ[0]-.02,0,h,-.05,.42,1); hazard(F,DZ[1]+.02,DZ[1]+.62,0,h,-.05,.42,1); };
  // workshop in sand concrete: pointed vehicle door and windows below, a row of deep pointed bays above
  const shopwalls=(glass=1,{top=WH}={})=>{ const FX=face('x',WX1),FZ=face('z',WZ1),a=SD[0]-SD[1]/2,b=SD[0]+SD[1]/2,w1=[[8.6,1],[11.9,1]],w2=C.spread(WX0+.3,WX1-.3,4).map(s=>[s,1]); C.archwins(FX,[[SD[0],.02]],SD[1],SD[2],{fill:'dark',sill:0,rw:.42}); C.archwins(FX,w1,2.2,5,{glass,ny:3,warm:.25}); C.archwins(FZ,w2,1.95,5,{glass,ny:3,warm:.25});
    C.wall(FX,WZ0,WZ1,.02,UPW[0],'conc',{holes:[[a,b,0,SD[2]+.1],...C.archholes(w1,2.2,5)]}); C.wall(FZ,WX0,WX1,.02,UPW[0],'conc',{holes:C.archholes(w2,1.95,5)}); if(top<WH) return; [[FX,WZ0,WZ1,5],[FZ,WX0,WX1,4]].forEach(([F,p,q,n])=>{ C.eggcrate(F,p,q,...UPW,{nx:n,ny:1,d:.55,t:.5,glass,sill:.1}); C.wall(F,p,q,UPW[1],WH,'conc',{}); C.frieze(F,p,q,UPW[1]+.95,{h:.95,d:.35,size:.95}); }); { const L=[]; for(let y=UPW[0];y<UPW[1]-.1;y+=1.5) bb(L,WX1-.1,WX1+.55,y+.012,y+1.49,WZ1-.1,WZ1+.55,shade(pick(C.CONCS),.1)); mesh(L); } C.stringcourse(FX,WZ0,WZ1,UPW[0]-.2,{h:.35,d:.55}); C.stringcourse(FZ,WX0,WX1,UPW[0]-.2,{h:.35,d:.55}); };
  const pads=()=>{ const L=[]; STACKS.forEach(([x,z,,r])=>L.push([at(cy(r+.15,r+.2,.5,16),x,.25,z),shade(C.BASE[1],.1)])); mesh(L); };
  const bars=(L,x,z,n,len)=>{ for(let k=0;k<3;k++) for(let i=0;i<n;i++) bb(L,x+i*.26,x+.1+i*.26,.3+k*.2,.42+k*.2,z-len/2,z+len/2,shade(C.REBAR,.3)); [-1,1].forEach(s=>bb(L,x-.2,x+n*.26+.1,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[150,116,74])); };
  const bricks=(L,x,z,k,cols=C.RAW)=>{ for(let i=0;i<k;i++) for(let j=0;j<2;j++) bb(L,x-.75,x+.75,.3+i*.42,.68+i*.42,z-1.15+j*1.17,z+j*1.17-.02,shade(pick(cols),.16)); bb(L,x-.8,x+.8,0,.3,z-1.2,z+1.2,[150,116,74]); };
  const rackframe=(L,h,q)=>{ [6,14,22,29].filter(y=>y<h).forEach(y=>bb(L,4.9,14.2,y,y+.3,-16.75,-16.45,shade(q,.1))); [4.9,14.0].forEach(x=>bb(L,x,x+.3,0,h,-16.75,-16.45,shade(q,.1))); };
  const wreck=(team=1)=>{ const t=C.tank(TX,ZC,0,{hull:m.dark,dark:m.rub,aim:PI,team}); t.scale.setScalar(1.2); return t; };
  return {C,flip,latt,crane,hallwall,hallback,baywall,portal,bayin,stripes,shopwalls,pads,bars,bricks,rackframe,wreck};
};

registerBuilding({ id:'ir-mill', name:'Iranian Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const K=kit(H), {C}=K, {add,root,m,bg,merge,bar,bx,bb,shade,face,hazard,shutter,unit,mesh,GEO,at,RED,BLU,YEL,drum,cont,rounds,wheel,tufts,forklift}=H, L=[],Q=[],LT=[255,226,160],DK=[52,60,66];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // ---------- production hall: four brick vaults over four giant pointed bays ----------
  bx(AX0,AX1,0,AE,AZ0,AZ1,m.black); C.seamroof(RF.hall); K.hallwall(); K.hallback(); { const F=face('z',AZ1),s=BAY[1],w=AW[0]/2; shutter(F,s-w+.05,s+w-.05,.1,5.4,[44,140,130]); hazard(F,s-w-.62,s-w-.05,0,5.4,0,.5,1); hazard(F,s+w+.05,s+w+.62,0,5.4,0,.5,1); F.bx(s-w,s+w,5.4,5.9,0,.7,m.white); [[AX0+.7,-11.2],[-5.8,3.4]].forEach(([a,b])=>C.teamline(F,a,b,1.95,{d:.36})); }

  // ---------- tall assembly bay behind the tiled portal: tanks on the line, one rolling out ----------
  { K.bayin(); K.baywall(); K.portal({team:1,merlons:1}); K.stripes(); { const A=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(A,x-.25,x+.25,DH-2.4,DH-1.9,BZ0+.4,BZ1-.4,[190,140,40]); } add(merge(A),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,14.4,DH-2.7,DH-2.45,z-.2,z+.2,m.lamp)); } shutter(face('x',BX1-.55),DZ[0],DZ[1],DH-3.1,DH,[44,140,130]);
    C.hsign(face('x',BX1+PD+.1),ZC,18.6,['کارخانه','تانک'],{size:2.15,pad:.42});
    const y=C.seamroof(RF.bay).top; C.evapcoolers(11.6,-4.4,y,{n:2,k:1.45}); C.evapcoolers(11.6,-11.6,y,{n:2,k:1.45}); unit(6.9,y,-12.4,2.6,1.4,4.0,2); C.watertanks(6.6,-4.6,y,{n:2,k:1.3}); C.aerials(5.4,-8.4,y,{n:2,h:4}); }

  // ---------- workshop in sand concrete ----------
  { const FX=face('x',WX1),a=SD[0]-SD[1]/2,b=SD[0]+SD[1]/2; H.block(WX0,WX1,WZ0,WZ1,0,WH,m.black); K.shopwalls(); shutter(FX,a+.05,b-.05,.1,3.9,[44,140,130]); hazard(FX,a-.55,a-.02,0,3.9,0,.5,1); hazard(FX,b+.02,b+.55,0,3.9,0,.5,1); const y=C.seamroof(RF.shop).top; C.evapcoolers(12.2,11,y,{n:1,k:1.45}); C.evapcoolers(12.2,7.8,y,{n:1,k:1.45}); C.skydome(7.2,10.6,y,2.2,{cols:'brick'}); C.watertanks(6,4.4,y,{n:1,k:1.3}); }

  STACKS.forEach(([x,z,h,r])=>C.bstack(x,z,h,r)); { const A=[]; K.rackframe(A,29.3,[116,104,84]); mesh(A); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=CX,Z=CZ,y0=WH+.7,y1=CY1,M=[],JL=[]; K.latt(M,[X,y0,Z],[X,y1,Z]); bb(M,X-1.5,X+1.5,y0-.7,y0+.3,Z-1.5,Z+1.5,C.BASE[1]); mesh(M);
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    const n0=root.children.length; K.latt(JL,[X-6.5,y1+1,Z],[X+JIB,y1+1,Z]); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),YL])); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=16.8; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.3); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- the finished tank driving out over its slab ----------
  C.tank(TX,ZC,0,{aim:PI}).scale.setScalar(1.2); { const A=[]; for(let i=0;i<4;i++) bb(A,BX1+PD,18.9,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade(C.BASE[1],.2)); mesh(A); bx(WX1,17.4,0,.14,1.1,6.1,m.slab); }

  // ---------- finish: downpipes, lamps ----------
  { const FX=face('x',BX1+PD),OX=face('x',WX1),HZ=face('z',AZ1),OZ=face('z',WZ1); [-14.9,-1.5].forEach(s=>lampAt(FX,s,6.6)); [-11,-6,-1].forEach(s=>lampAt(HZ,s,7.4)); [.6,6.8,10.3].forEach(s=>lampAt(OX,s,6.9)); [6.9,9.5,12.1].forEach(s=>lampAt(OZ,s,6.9)); C.downpipe(HZ,[AX0+1.0],.1,15,{d:.3}); bb(L,14.9,16.5,.1,2.2,-18.7,-16.95,[176,160,128]); for(let i=0;i<5;i++) bb(L,16.5,16.7,.3,2,-18.5+i*.34,-18.35+i*.34,[206,190,156]); }
  mesh(L); mesh(Q,m.sign);

  // ---------- goods along the walls ----------
  const P=[]; [[16.0,8.0,[206,180,130]],[16.9,9.2,RED],[3.0,16.0,RED],[1.6,16.0,[206,180,130]],[2.3,17.0,BLU]].forEach(q=>drum(P,...q)); cont(8.4,0,16.4,[202,168,112]); cont(8.8,2.75,16.3,[52,142,132]); cont(-13.4,0,16.7,[196,96,60]); rounds(P,16.6,11.6); rounds(P,13.8,16.4); wheel(P,-2.0,16.2,4); wheel(P,17.6,-14.8,3);
  { const x=-4.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([186,158,104],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[120,96,60]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); tufts([[-15.8,15.9],[3.6,15.9],[15.6,14.9],[16.6,-15.9],[-10,17.3]]);
},

// ---------- 1: slabs and footings, first courses of brick, the piers of the portal, crane mast starting, bricks and bars on site ----------
build1(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,siteboard,shade,pick,tufts}=H, L=[];
  [hall,bay,shop].forEach(o=>bx(o.x0,o.x1,0,.6,o.z0,o.z1,m.slab)); K.pads();
  C.cframe({x0:AX0+.3,x1:AX1-.3,z0:AZ0+.3,z1:AZ1-.6},[AE],{y0:.6,nx:4,nz:6,upto:.2,w:.7}); C.cframe({x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[4.2],{y0:.6,nx:3,nz:3,upto:.8}); [[face('z',AZ1),AX0,-10.4],[face('z',AZ1),-6.6,AX1]].forEach(([F,a,b])=>{ C.wall(F,a,b,.02,1.6,'base',{}); C.wall(F,a,b,1.6,2.8,'buff',{cols:C.RAW}); bx(a+.1,b-.1,.5,2.75,AZ1-.6,AZ1-.02,m.black); });
  [[BZ0-.15,DZ[0]],[DZ[1],BZ1-.05]].forEach(([a,b])=>{ bx(BX1-1,BX1+PD-.1,0,4.2,a+.05,b-.05,m.black); C.wall(face('x',BX1+PD),a,b,.02,4.3,'buff',{cols:C.RAW}); C.wall(face('z',b),BX1-1,BX1+PD,.02,4.3,'buff',{cols:C.RAW}); });
  K.crane(L,6.2,{jib:0}); K.bars(L,-9.6,16.9,12,2.6); K.bars(L,-13,-7,9,7); K.bricks(L,18,-5.4,5); K.bricks(L,18,8.4,4); K.bricks(L,18,11.4,3,[...C.TURQ,...C.TEAL]); for(let i=0;i<4;i++) bb(L,-6+i*2,-4.3+i*2,.6,.9+(i%2)*.3,5,10,shade(pick(C.WOOD),.2)); mesh(L);
  C.bstack(STACKS[0][0],STACKS[0][1],3.6,STACKS[0][3],{y0:.4,full:STACKS[0][2]}); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- 2: brick piers and frames of the hall, wooden ribs of the vaults with the first bricks on them, the portal in raw brick, workshop floors, stacks rising, crane at full height ----------
build2(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,siteboard,scaffold,shade,pick,tufts}=H, L=[];
  [hall,bay,shop].forEach(o=>bx(o.x0,o.x1,0,.6,o.z0,o.z1,m.slab)); K.pads();
  C.cframe({x0:AX0+.3,x1:AX1-.3,z0:AZ0+.3,z1:AZ1-.8},[9,AE],{y0:.6,nx:4,nz:6,w:.7,slabs:0,props:0}); { const A=[]; for(let i=0;i<=NT;i++) bb(A,Math.max(AX0,AX0+i*TW-.3),Math.min(AX1,AX0+i*TW+.3),AE-.5,AE,AZ0,AZ1,shade(C.CONCS[i%3],.08)); [AZ0+.3,AZ1-.3].forEach(z=>bb(A,AX0,AX1,AE-.6,AE-.05,z-.3,z+.3,shade(C.CONCS[1],.08))); mesh(A); } C.roofframe({...RF.hall,part:.4}); K.hallwall(4,{raw:1,top:9}); bx(AX0+.1,-12.2,.5,8.9,AZ1-.5,AZ1-.1,m.black); scaffold(face('z',AZ1),AX0+.4,-6,13.5,.6);
  C.cframe({x0:BX0+.3,x1:BX1-1.2,z0:BZ0+.3,z1:BZ1-.3},[DH,BH-.4],{y0:.6,nx:2,nz:2,w:.9,slabs:0,props:0}); K.portal({part:'frame'}); C.roofframe({...RF.bay,part:.35}); scaffold(face('x',BX1+PD),DZ[1]+.2,BZ1-.1,PH*.72,.3);
  C.cframe({x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[4.2,8.4],{y0:.6,nx:3,nz:3}); C.cframe({x0:WX0+.3,x1:WX1-.3,z0:WZ0+.3,z1:WZ1-.3},[WH-.4],{y0:8.4,nx:3,nz:3,slabs:0,props:0}); C.wall(face('x',WX1),WZ0,WZ1,.02,3.6,'conc',{holes:[[1.1,6.1,0,6]]}); C.wall(face('z',WZ1),WX0,WX1,.02,3.6,'conc',{}); bx(WX0+.1,WX1-.05,.5,3.5,WZ1-.5,WZ1-.04,m.black); bx(WX1-.5,WX1-.04,.5,3.5,6.2,WZ1-.1,m.black);
  K.crane(L,CY1,{load:9}); STACKS.forEach(([x,z,h,r],i)=>C.bstack(x,z,[22,13,6][i],r,{y0:.4,full:h})); K.rackframe(L,14.3,[116,104,84]); K.bars(L,-3.6,16.9,12,2.6); K.bricks(L,18,11.4,3,[...C.TURQ,...C.TEAL]); mesh(L); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- 3: vaults closed but one, three bays of the hall done, portal tiled half way up behind scaffold, workshop without roof gear, stacks topped out ----------
build3(H){
  const K=kit(H), {C}=K, {m,bx,bb,mesh,face,scaffold,siteboard,shade,pick,tufts}=H, L=[];
  bx(AX0,AX1,0,AE,AZ0,AZ1,m.black); C.seamroof({...RF.hall,x1:AX1-TW,n:3,lights:0}); C.roofframe({...RF.hall,x0:AX1-TW,n:1,part:.45}); K.hallwall(3); K.hallback(); { const F=face('z',AZ1),s=BAY[3],o=[[s,AW[2]]]; C.archwins(F,o,AW[0],AW[1],{glass:0,tile:0,cols:C.RAW,ring:C.RAW}); C.wall(F,-1,AX1,.02,13,'buff',{cols:C.RAW,holes:C.archholes(o,...AW)}); scaffold(F,-1,AX1,15,.5); }
  K.bayin(L); K.baywall(); K.portal({tiled:.5}); C.seamroof(RF.bay); scaffold(face('x',BX1+PD),DZ[1]+.1,BZ1-.1,PH-2,.4); scaffold(face('x',BX1+PD),BZ0+.1,DZ[0]-.1,PH-2,.4);
  H.block(WX0,WX1,WZ0,WZ1,0,WH,m.black); K.shopwalls(0); C.seamroof({...RF.shop,merlons:0});
  STACKS.forEach(([x,z,h,r],i)=>C.bstack(x,z,i?h:h-6,r,{full:h})); K.crane(L,CY1,{load:2}); K.rackframe(L,29.3,[116,104,84]); K.bricks(L,18,11.4,3,[...C.TURQ,...C.TEAL]); mesh(L); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- just hit: vaults broken open, hall wall torn with two arches standing, one shoulder of the portal down, crane toppled across the hall, tank burnt in the door ----------
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,bx,bb,mesh,face,rubble,scorch,shade,pick,tufts}=H, L=[], HP={cols:C.HEAP}, F=face('z',AZ1);
  scorch(AX0,BX1+2,BZ0-2,AZ1+2); [hall,bay,shop].forEach(o=>bx(o.x0,o.x1,0,.4,o.z0,o.z1,m.slab));
  { const A=[[BAY[0],AW[2]],[BAY[3],AW[2]]]; C.archwins(F,A.slice(0,1),...AW.slice(0,2),{glass:0,burnt:1}); C.brokenwall(F,AX0,AX1,s=>s<-11?16.6:s<-9?9-(s+11)*2:s<-3?3+Math.abs(Math.sin(s*1.3)):s<0?8:6.4,{holes:C.archholes(A.slice(0,1),AW[0],AW[1]),t:.7}); C.brokenwall(flip(face('x',AX0)),AZ0,AZ1,s=>s<-3?AE-Math.abs(s+10)*.2:11-Math.abs(s)*.3,{t:.6}); C.brokenwall(flip(face('z',AZ0)),AX0,AX1,s=>AE-1,{t:.6}); }
  C.cframe({x0:AX0+.6,x1:AX1-.4,z0:AZ0+.6,z1:AZ1-1},[AE],{y0:.4,nx:4,nz:5,upto:.97,w:.7,slabs:0,props:0}); { const A=[]; for(let i=0;i<=NT;i++) bb(A,Math.max(AX0+.3,AX0+i*TW-.3),Math.min(AX1-.1,AX0+i*TW+.3),AE-.6,AE,AZ0+.3,i===2?2:i===3?AZ0+13:AZ1-1,shade(pick(FIRE),.1)); mesh(A); } C.brokenroof({...RF.hall,x1:AX1-TW,n:3}); C.brokenroof({...RF.hall,x0:AX1-TW,n:1,z1:-3});
  // assembly bay: portal half down round the burnt tank
  C.brokenwall(flip(face('z',BZ0)),BX0,BX1,s=>20.4-(s-BX0)*.1,{t:.6}); C.brokenwall(flip(face('x',BX0)),BZ0,BZ1,s=>20-(s-BZ0)*.4,{t:.6}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>s>11?11:14-(s-BX0)*.4,{t:.6}); K.portal({part:'broken'}); C.beam(L,[BX1-2,16.5,BZ0+.5],[BX1-2,11.6,BZ0+8],.6,.7,shade(FIRE[0],.1)); C.sherds(16.4,20.4,-15,-1,46,{h:.5,k:1.3});
  // workshop burnt out behind its arches
  { const FX=face('x',WX1),FZ=face('z',WZ1),w2=C.spread(WX0+.3,WX1-.3,4).map(s=>[s,1]).slice(1),o={kind:'conc',t:.6}; C.archwins(FX,[[8.6,1],[11.9,1]],2.2,5,{glass:0,burnt:1}); C.archwins(FZ,w2,1.95,5,{glass:0,burnt:1}); C.brokenwall(FX,WZ0,WZ1,s=>s<6.6?2.4+Math.abs(Math.sin(s)):8.8+(s-10)*.3,{...o,holes:C.archholes([[8.6,1],[11.9,1]],2.2,5)}); C.brokenwall(FZ,WX0,WX1,s=>9.6-Math.abs(s-12)*.5,{...o,holes:C.archholes(w2,1.95,5)}); C.eggcrate(FZ,WX0+3,WX1,...UPW,{nx:3,ny:1,d:.55,t:.5,glass:0,gone:.2,cols:C.soot(C.CONCS)}); C.brokenroof({...RF.shop,merlons:0,x1:WX1-.6,z1:WZ1-.6,y:9.4,keep:.42,over:0,drop:8}); }
  K.latt(L,[CX,6.5,CZ],[-9.5,9.6,8.2],{q:[170,124,40]}); K.latt(L,[-9.5,9.6,8.2],[-12.2,2.2,-4.4],{q:[160,116,38]}); bb(L,CX-1.6,CX+1.6,0,6.2,CZ-1.6,CZ+1.6,[96,86,68]);
  STACKS.forEach(([x,z,h,r],i)=>i===1?C.bstack(x,z,h,r):C.bstack(x,z,h*[.6,1,.4][i],r,{part:'broken',full:h})); K.rackframe(L,17,FIRE[1]); C.teamline(F,AX0+.7,-11.4,1.95,{d:.36});
  mesh(L); K.wreck(); { const t=C.turret(m.dark,m.rub); t.position.set(18.4,.95,-1.0); t.rotation.set(0,-PI/2,.38); } H.cont(8.4,0,16.4,[96,82,62]); H.cont(-13.4,0,16.7,[104,70,54]);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,5.5,260,{ember:.08,...HP}); rubble(BX0+.4,BX1-1.2,BZ0+.4,BZ1-.4,4.2,90,{ember:.08,...HP}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4.6,110,{ember:.06,...HP}); tufts([[-15.8,15.9],[16.6,-15.9]]);
},
// ---------- burnt out: low heaps of brick and tile, stack stumps, the crane boom bent over the rubble, tank hull between the piers of the portal ----------
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,bx,bb,mesh,face,rubble,scorch,tufts,bg}=H, HP={cols:C.HEAP}, L=[], o={t:.6,rough:.7};
  scorch(AX0-1,BX1+3,BZ0-2.5,AZ1+2); scorch(AX0,AX1,AZ0,AZ1); bx(BX0,BX1+PD,0,.3,BZ0,BZ1,m.slab);
  C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.1+1.5*Math.sin(s*.6),o); C.brokenwall(flip(face('x',AX0)),AZ0,AZ1,s=>1.9+1.4*Math.sin(s*.45),o); C.brokenwall(flip(face('z',AZ0)),AX0,BX1,s=>2.2+1.6*Math.sin(s*.5+1),o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>1.6,{...o,kind:'conc'}); C.brokenwall(face('z',WZ1),WX0,WX1,s=>2,{...o,kind:'conc'});
  [[BZ0-.1,DZ[0],6.4],[DZ[1],BZ1,3.4]].forEach(([a,b,h])=>{ bx(BX1-.8,BX1+PD-.1,0,h-1.6,a+.1,b-.1,m.dark); C.brokenwall(face('x',BX1+PD),a,b,s=>h,{kind:'tile',pat:'chain',t:.5,rough:.8}); C.brokenwall(face('z',b),BX1-.8,BX1+PD,s=>h-.6,{t:.5}); });
  K.latt(L,[CX+2.4,.9,CZ+5.4],[1.2,6.6,3.0],{q:[160,116,38]}); K.latt(L,[1.2,6.6,3.0],[-9.6,1.2,-2.6],{q:[150,108,36]}); K.latt(L,[-9.6,1.2,-2.6],[-12.6,.9,-9.8],{q:[140,100,34],w:.7}); STACKS.forEach(([x,z,h,r],i)=>C.bstack(x,z,[5.4,3.2,4.2][i],r,{part:'broken',full:h}));
  mesh(L); K.wreck(0); C.sherds(AX0+1,AX1-1,-6,AZ1-1,60,{h:2.4,k:1.5}); C.sherds(BX1,20,-15,2,50,{h:.6,k:1.4}); C.barrel(AX0+.6,AX0+5.4,2,10,.4,{ax:'z',h:4.4,part:'broken',ends:0});
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,4.2,320,{ember:.04,...HP}); rubble(BX0+.3,BX1-1,BZ0+.3,BZ1-.3,3.4,110,HP); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.4,120,HP); tufts([[-15.8,15.9],[16.6,-15.9],[-10,17.3]]);
}

}); }
