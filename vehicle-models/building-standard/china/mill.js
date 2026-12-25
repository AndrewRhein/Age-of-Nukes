// Chinese tank factory (cn-mill), 4 × 4 tiles: the same plan as `mill`. Kept: saw-tooth glass halls, tall assembly bay with a tank rolling
// out of its door, tower crane lifting a turret over the workshop, three exhaust stacks. Chinese: the saw-teeth have curved grey-green backs,
// grey-green tiled eaves with upturned corners crown the bay and the brick workshop, the tank door is a red gate with its own tiled eave,
// a red board reads 坦克工厂, white panels and red window frames, solar water heaters, a Chinese tank.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=6.2;          // saw-tooth production hall: walls, eaves, teeth, tooth height
const BX0=4, BX1=16, BZ0=-16, BZ1=-.4, BH=22.8, DZ=[-13,-3.4], DH=11;  // tall assembly bay and its tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2;                        // workshop and offices
const STACKS=[[6.4,-18,42,1.25],[9.6,-18,37,1.15],[12.6,-18,32,1.1]];  // exhaust stacks: x, z, height, radius
const CX=9.4, CZ=3.6, CY0=14, CY1=31, JIB=9.2;                        // tower crane: mast line, mast foot on the roof, jib height, jib reach
const TX=15.2;                                                         // the finished tank, half out of the door

const TW=(AX1-AX0)/NT, ZC=(DZ[0]+DZ[1])/2;
const arc=u=>TH*(.3*u+.7*Math.sin(Math.max(0,Math.min(1,u))*PI/2));                        // curved back of a saw-tooth
const roofs=C=>({ bay:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BH,h:1.9,run:1.7,over:1.15,lift:1.2,kind:'skirt',cols:C.GREEN_TILE},
  shop:{x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WH,h:1.6,run:1.5,over:1.0,lift:1.0,kind:'skirt',cols:C.GREEN_TILE} });
const FIRE=[[84,70,62],[70,60,54],[96,80,68]], BCONC=[[104,100,94],[86,82,78],[120,116,108],[72,68,64]];

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const C=CN(H), {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,PRIMER,BURNT,YEL,STEEL,face,add,group,merge,bx,glaze,posts,trim,hazard,shutter,extrude,root,roof}=H, CONC=C.GREYBRICK, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{cols:C.GREYSHEET,...o}), V=(x,y,z)=>new THREE.Vector3(x,y,z);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bar:F.bar,bx:F.bx}), blocks={tw:1.25,th:.62,cols:CONC,mt:m.any}, white={tw:1.6,th:1.3,cols:C.WHITEPANEL,mt:m.any};
  // square lattice from A to B (crane mast, jib, a fallen or bent boom)
  const latt=(L,A,B,{w=.85,q=[222,160,38]}={})=>{ const a=V(...A),b=V(...B),d=b.clone().sub(a).normalize(); let ux=new THREE.Vector3().crossVectors(d,V(0,1,0)); if(ux.length()<.1) ux=V(1,0,0); ux.normalize(); const uy=new THREE.Vector3().crossVectors(d,ux).normalize(); const n=Math.max(2,Math.round(a.distanceTo(b)/1.6)),c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w));
    c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(q,.2)]); for(let i=0;i<n;i++) L.push([bg(a.clone().lerp(b,i/n).add(c[k]).toArray(),a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]).toArray(),.075,.075,4),shade(q,.3)]); }); };
  // the tower crane while the plant goes up: stands on its own footing through the workshop
  const crane=(L,top,{jib=1,load=0}={})=>{ bb(L,CX-1.6,CX+1.6,0,.8,CZ-1.6,CZ+1.6,[150,148,142]); latt(L,[CX,.8,CZ],[CX,top,CZ]); if(!jib) return; latt(L,[CX-6.5,CY1+1,CZ],[CX+JIB,CY1+1,CZ]); [[CX+JIB-1,CY1+1.6],[CX-5.4,CY1+1.6]].forEach(q=>L.push([bg([CX,CY1+5,CZ],[q[0],q[1],CZ],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>L.push([bg([CX+o,CY1+1.6,CZ],[CX,CY1+5,CZ],.14,.14,4),[222,160,38]]));
    bb(L,CX-6.6,CX-4.6,CY1-1.2,CY1+.8,CZ-.9,CZ+.9,[160,158,150]); bb(L,CX+.8,CX+2.3,CY1-1.7,CY1+.2,CZ+.5,CZ+2.0,[214,154,42]); bb(L,CX+1.0,CX+2.4,CY1-1.3,CY1-.4,CZ+.7,CZ+2.1,[80,134,148]);
    const hx=CX+JIB-1.4; bb(L,hx-.7,hx+.7,CY1-.2,CY1+.3,CZ-.7,CZ+.7,[52,56,60]); if(load){ const y=CY1-load; [-.25,.25].forEach(o=>L.push([bg([hx+o,y+1.2,CZ],[hx+o,CY1,CZ],.08,.08,4),[52,56,60]])); bb(L,hx-.5,hx+.5,y+.8,y+1.4,CZ-.35,CZ+.35,YEL); [-1.6,1.6].forEach(o=>L.push([bg([hx,y+.9,CZ],[hx,y+.35,CZ+o],.05,.05,4),[52,56,60]])); for(let i=0;i<4;i++) bb(L,hx-.3+(i%2)*.4-.2,hx-.3+(i%2)*.4+.2,y-.1+(i>>1)*.4,y+.3+(i>>1)*.4,CZ-3.4,CZ+3.4,shade(pick(PRIMER),.2)); } };
  // saw-tooth roof trusses of the production hall (frames only)
  const teeth=(L,which,{cols=PRIMER,nz=6,purl=1,zs=null,ridge=1}={})=>which.forEach(i=>{ const a=AX0+i*TW,b=a+TW,c=()=>shade(pick(cols),.2); for(const z of zs||[...Array(nz+1).keys()].map(k=>AZ0+.4+k*(AZ1-AZ0-.8)/nz)){ const F=face('z',z-.2); for(let k=0;k<4;k++) F.bar(L,[a+TW*k/4,AE+arc(k/4)+.1],[a+TW*(k+1)/4,AE+arc((k+1)/4)],.4,.4,c()); F.bar(L,[b,AE],[b,AE+TH],.4,.4,c()); } if(!ridge) return; bb(L,b-.22,b+.22,AE+TH-.4,AE+TH,AZ0+.2,AZ1-.2,c()); if(purl) [.35,.7].forEach(t=>bb(L,a+TW*t-.12,a+TW*t+.12,AE+arc(t)+.05,AE+arc(t)+.3,AZ0+.2,AZ1-.2,c())); bb(L,a,a+.3,AE-.3,AE+.1,AZ0+.2,AZ1-.2,c()); });
  // one finished saw-tooth, as in the finished model
  const tooth=i=>{ const a=AX0+i*TW,b=a+TW; { const n=6,P=[[a,AE]]; for(let k=1;k<=n;k++) P.push([a+TW*k/n,AE+arc(k/n)-.06]); extrude([...P,[b,AE]].reverse(),AZ1-AZ0-.24,m.dark,0,root,0);
      // curved back: rows of small lapped sheets
      const S=[],cz=Math.round((AZ1-AZ0+1)/1.7),w=(AZ1-AZ0+1)/cz; for(let k=0;k<n;k++){ const [x0,y0]=[a+TW*k/n,AE+arc(k/n)],[x1,y1]=[a+TW*(k+1)/n,AE+arc((k+1)/n)],l=Math.hypot(x1-x0,y1-y0); for(let j=0;j<cz;j++) S.push([at(GEO(l+.14,.16,w-.09),(x0+x1)/2,(y0+y1)/2+.12,AZ0-.5+(j+.5)*w,0,0,Math.atan2(y1-y0,x1-x0)+.03),shade(pick([[104,120,112],[94,110,102],[114,130,121],[86,102,95]]),.3)]); } mesh(S,m.sheetX2); } const F=face('x',b); glaze(F,AZ0+.5,AZ1-.5,AE+.55,AE+TH-.3,15,4,{warm:.1,d:.12,fr:0});
    const L=[]; bb(L,b-.35,b+.5,AE+TH-.12,AE+TH+.3,AZ0-.7,AZ1+.7,shade(STEEL[2],.1)); bb(L,b-.05,b+.45,AE+.1,AE+.5,AZ0-.4,AZ1+.4,STEEL[1]); for(let k=0;k<=5;k++){ const z=AZ0+.4+k*(AZ1-AZ0-.8)/5; bb(L,b,b+.34,AE+.5,AE+TH,z-.16,z+.16,STEEL[0]); } const FZ=face('z',AZ1-.12); for(let k=0;k<6;k++) FZ.bar(L,[a+TW*k/6,AE+arc(k/6)+.05],[a+TW*(k+1)/6,AE+arc((k+1)/6)+.05],.4,.5,C.RED[0]); FZ.bar(L,[b,AE],[b,AE+TH],.42,.5,STEEL[1]); mesh(L,m.beam); skin(face('z',AZ1-.14),a+.2,a+TW-.2,AE+.1,AE+TH,{tw:.42,th:1.3,mt:m.any,top:x=>AE+arc((x-.2-a)/TW)-.12}); };
  // jagged top of a snapped stack or torn wall
  const jag=(L,x,z,y,r,h,cols=FIRE)=>{ for(let i=0;i<16;i++){ if(R()<.3) continue; const t=i/16*2*PI,k=h*Math.pow(R(),1.6)+.2; L.push([at(GEO(2*r*Math.tan(PI/16)*.9,k,.16),x+Math.sin(t)*r,y+k/2,z+Math.cos(t)*r,J(.35),t,J(.35)),shade(pick(cols),.3)]); } };
  const stackPart=(x,z,h,r,{band=1,cols}={})=>{ if(cols){ const L=[],n=Math.max(1,Math.round(h/1.5)),e=h/n; for(let j=0;j<n;j++) L.push([at(cy(r,r,e-.1,14),x,(j+.5)*e,z),shade(pick(cols),.35)]); mesh(L,m.any); add(cy(r-.1,r-.1,h-.2,12),m.black,x,h/2,z); } else stk(x,z,h,r,{band}); };
  const stk=(x,z,h,r,{y0=0,band=1}={})=>{ H.stack(x,z,h,r,{y0,band,q:[188,184,170]}); if(band){ const L=[]; [5.0,7.8].forEach((d,i)=>L.push([at(cy(r+.09,r+.09,1.3,14),x,h-d,z),shade(C.SIGNRED.map(v=>v*.8),.1)],[at(cy(r+.07,r+.07,1.3,14),x,h-d-1.4,z),[222,220,210]])); mesh(L,m.any); } };
  // the tank door: red gate posts, painted beam, a tiled eave over it
  const gate=(eave=1)=>{ C.pillars([[BX1+.95,DZ[0]-1.5],[BX1+.95,DZ[1]+1.5]],0,DH+1.1,.5); const L=[]; C.painted(L,face('x',BX1),DZ[0]-1.9,DZ[1]+1.9,DH+.05,DH+1.1,.5,1.4); mesh(L); if(eave) C.pent(face('x',BX1),DZ[0]-2.5,DZ[1]+2.3,DH+1.15,2.3,{h:1.0,cols:C.GREEN_TILE,band:1,lift:.5}); };
  const pads=()=>{ const L=[]; STACKS.forEach(([x,z,,r])=>L.push([at(cy(r+.15,r+.15,.5,16),x,.25,z),shade([170,168,162],.1)])); mesh(L,m.any); };
  const beams=(L,x,z,n,len,al)=>{ for(let i=0;i<n;i++){ const y=.3+(i>>1)*.42,o=(i%2)*.7-.35; al?bb(L,x+o-.2,x+o+.2,y,y+.4,z-len/2,z+len/2,shade(pick(PRIMER),.3)):bb(L,x-len/2,x+len/2,y,y+.4,z+o-.2,z+o+.2,shade(pick(PRIMER),.3)); } [-1,1].forEach(s=>al?bb(L,x-.8,x+.8,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60]):bb(L,x+s*len*.35-.15,x+s*len*.35+.15,0,.3,z-.8,z+.8,[120,92,60])); };
  const crate=(L,x,z,w,d,h,q=[176,140,90])=>{ bb(L,x-w/2,x+w/2,0,h,z-d/2,z+d/2,shade(q,.15)); [-1,0,1].forEach(o=>bb(L,x-w/2-.05,x+w/2+.05,h*.5+o*h*.35-.08,h*.5+o*h*.35+.08,z-d/2-.05,z+d/2+.05,shade(q.map(a=>a*.78),.1))); };
  const panels=(L,x,z,k,al)=>{ for(let i=0;i<k;i++) al?bb(L,x-1.15,x+1.15,.3+i*.28,.54+i*.28,z-.75,z+.75,shade(pick(CONC),.2)):bb(L,x-.75,x+.75,.3+i*.28,.54+i*.28,z-1.15,z+1.15,shade(pick(CONC),.2)); bb(L,x-1.2,x+1.2,0,.3,z-1.2,z+1.2,[120,92,60]); };
  // a burnt wreck of the tank, turret blown off or still on
  const wreck=(turretOff)=>{ const t=H.tank(TX,ZC,0,{hull:m.dark,dark:m.rub,turret:turretOff?0:1,aim:PI}); t.scale.setScalar(1.2); return t; };
  return {C,RF:roofs(C),white,skin,stk,gate,flip,blocks,latt,crane,teeth,tooth,jag,stackPart,pads,beams,crate,panels,wreck,V};
};

registerBuilding({ id:'cn-mill', name:'Chinese Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const K=kit(H), {C,RF,skin,white}=K, CONC=C.GREYBRICK, RD=C.RED[0];
  const {THREE,add,extrude,root,m,PI,V,cy,at,bg,merge,bar,bx,shade,bb,roof,face,frame,trim,STEEL,HZ,glaze,posts,hazard,shutter,unit,tank,turret,mesh,GEO,flat,lattice,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift,sign}=H;
  // ---------- main production hall: saw-tooth north lights running the full length ----------
  { const x0=-16,x1=4,z0=-15,z1=15,E=17,n=4,tw=(x1-x0)/n,th=6.2; bx(x0,x1,0,2.2,z0,z1,m.slab); bx(x0+.12,x1,2.2,E,z0+.12,z1-.12,m.clad); const FZ=face('z',z1-.12);
    posts(FZ,[0,1,2,3,4].map(i=>x0+.3+i*(tw-.12)),2.2,E,.3,.5); [[6.6,9.6],[12.4,15.6]].forEach(([a,b])=>glaze(FZ,x0+.8,x1-.5,a,b,14,3,{warm:.2})); { const L=[]; FZ.bb(L,x0,x1,10.7,11.1,0,.55,STEEL[1]); add(merge(L),m.beam); } trim(FZ,x0,x1,2.5,.5);
    for(let i=0;i<n;i++) K.tooth(i);
    { const L=[]; FZ.bar(L,[x0,E],[x1,E],.4,.5,STEEL[1]); add(merge(L),m.beam); } shutter(FZ,-9.6,-3.4,.1,5.6); hazard(FZ,-10.2,-9.6,0,5.7,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.7,0,.6,1); bx(-10.4,-2.6,5.6,6.2,z1-.1,z1+.7,m.slab); }

  // skins: small lapped sheets over every wall, so no big flat face catches the light at once
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), blocks=K.blocks;
  { const FZ=face('z',14.86), W=[[-15.4,3.7,6.2,10],[-15.4,3.7,12,16]]; skin(FZ,-15.8,3.9,2.3,16.8,{holes:W}); skin(flip(face('x',-15.86)),-14.8,14.8,2.3,16.8,{}); skin(flip(face('z',-14.86)),-15.8,3.9,2.3,16.8,{}); skin(FZ,-16,4,.05,2.15,{...blocks,holes:[[-10.4,-2.6,0,2.2]]}); }

  // ---------- tall assembly bay: shutter up, tanks on the line, one rolling out ----------
  const DZ=[-13,-3.4], DH=11, BH=22.8; { const x0=4,x1=16,z0=-16,z1=-.4,F=face('x',x1),B=face('z',z1);
    [[z0,DZ[0]],[DZ[1],z1]].forEach(([a,b])=>{ bx(x1-.5,x1,0,2.2,a,b,m.slab); bx(x1-.5,x1,2.2,BH,a,b,m.clad); }); bx(x1-.5,x1,DH,BH,DZ[0],DZ[1],m.clad); bx(x0,x1,0,BH,z0,z0+.4,m.clad); bx(x0,x1-.02,0,BH,z1-.4,z1,m.clad); bx(x0,x0+.4,0,BH,z0,z1,m.clad); bx(x0,x1,BH-.3,BH,z0,z1,m.deck);
    const RT=C.tileroof({...RF.bay,brackets:1}).top; K.gate();
    bx(x0+.4,x1+.2,0,.16,z0+.4,z1-.4,m.inC); bx(x0+.42,x0+.6,.1,BH-.4,z0+.4,z1-.4,m.inC); bx(x0+.5,x1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC); 
    { const L=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(L,x-.25,x+.25,DH+.4,DH+.9,z0+.4,z1-.4,[190,140,40]); } add(merge(L),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    // door frame, hazard posts, rolled shutter, light strip
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); shutter(F,DZ[0],DZ[1],DH-2.2,DH,[168,174,164]); trim(B,x0,x1,DH+2.9,.4);
    posts(F,[z0+.25,z1-.25],2.2,BH,.28,.46);
    { const D0=DZ[0]-.8,D1=DZ[1]+.8; skin(F,z0+.1,z1-.1,2.3,BH-.1,{...white,holes:[[D0,D1,0,DH+.8],[z0+1,z1-1,DH+2.4,DH+5.2]]}); [[z0,D0],[D1,z1]].forEach(([a,b])=>skin(F,a,b,.05,2.15,blocks)); skin(B,x0+.1,x1-.1,14.2,BH-.1,white); skin(flip(face('z',z0)),x0+.1,x1-.1,.1,BH-.1,white); skin(flip(face('x',x0)),z0+.1,z1-.1,16.9,BH-.1,white); }
    // plant sign: 坦克工厂 in gold on a red board
    { const c=(z0+z1)/2; glaze(F,z0+1.2,z1-1.2,DH+2.7,DH+5.0,9,2,{warm:.15,fr:0}); const L=[]; for(let i=0;i<=4;i++) F.bb(L,z0+1.2+i*3.3-.15,z0+1.2+i*3.3+.15,DH+2.6,DH+5.1,.05,.42,shade(RD,.12)); [DH+2.5,DH+5.0].forEach(y=>F.bb(L,z0+1,z1-1,y,y+.25,0,.5,shade(RD,.12))); mesh(L); C.hsign(F,c,18.8,'坦克工厂',{size:2.55}); }
    // roof plant
    unit(7.8,RT,-12,2.6,1.5,4.0,2); unit(11.8,RT,-12.4,2.4,1.3,2.4); C.solarheater(11.6,RT,-5.8,{n:3,w:2.0}); { const L=[]; bb(L,6.9,7.7,RT+.1,RT+.9,-9.6,-3.0,[150,152,148]); for(let i=0;i<5;i++) bb(L,6.8,7.8,RT+.05,RT+.96,-9.4+i*1.4,-9.25+i*1.4,[90,92,92]); mesh(L); } }

  // ---------- low workshop and offices: concrete, ribbon glazing, second shutter ----------
  { const x0=4,x1=15,z0=-.4,z1=14,H=13.2,FX=face('x',x1),FZ=face('z',z1); bx(x0,x1,0,H,z0,z1,m.slab); const WT=C.tileroof(RF.shop).top;
    glaze(FX,.6,z1-.6,9.4,11.8,12,2,{warm:.2,fr:0}); glaze(FZ,x0+.7,x1-.6,9.4,11.8,9,2,{warm:.2,fr:0}); FX.bx(z0,z1,7.6,8.1,0,.45,m.steel); FZ.bx(x0,x1,7.6,8.1,0,.45,m.steel); glaze(FX,7.8,z1-.6,4.2,6.8,6,2,{warm:.25}); glaze(FZ,x0+.7,x1-.6,4.2,6.8,9,2,{warm:.3}); glaze(FZ,x0+.7,8.6,1.0,2.7,4,1,{warm:.4}); shutter(FX,.9,6.3,.1,5.9,[176,120,60]); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); FX.bx(9.6,11.2,.1,2.8,0,.2,m.dark); FX.bx(9.1,11.7,2.9,3.15,0,1.3,m.steel); posts(FX,[7.35,z1-.25],0,H,.24,.4); posts(FZ,[x0+.3,9.3,x1-.25],0,H,.24,.4);
    { const wx=[[.3,13.7,9.1,12.1],[7.5,13.7,3.9,7.1],[0,7.3,0,6.6],[9.1,11.7,0,3.2],[-1,15,7.5,8.2]], wz=[[4.4,14.7,9.1,12.1],[4.4,14.7,3.9,7.1],[4.4,8.9,.7,3],[3,16,7.5,8.2]]; skin(FX,z0+.1,z1-.1,.05,H-.1,{...blocks,holes:wx}); skin(FZ,x0+.1,x1-.1,.05,H-.1,{...blocks,holes:wz}); }
    C.hsign(FX,3.6,7.85,'维修',{size:1.25}); { const L=[]; [.45,3.9,7.2,10.4,z1-.45].forEach(s=>FX.bb(L,s-.15,s+.15,9.2,12,.05,.45,shade(RD,.12))); [x0+.55,7.9,11.2,x1-.45].forEach(s=>FZ.bb(L,s-.15,s+.15,9.2,12,.05,.45,shade(RD,.12))); mesh(L); } unit(11.6,WT,10.6,2.2,1.4,2.4); C.solarheater(7.6,WT,10.4,{n:1,w:2.4}); { const x=6.6,z=6.8; const H=WT-1; add(cy(.16,.2,2.4,8),m.steel,x,H+2.1,z); const g=new THREE.SphereGeometry(1.5,16,6,0,PI*2,0,1.05); g.rotateX(PI); g.translate(0,1.5,0); g.rotateZ(-.75); g.rotateY(-.5); const q=add(g,m.dish,x+.2,H+3.2,z); bar([x+.2,H+3.2,z],[x+1.3,H+4.6,z+.6],.07,m.dark,4); } }

  // ---------- exhaust stacks: steel, guyed on a frame behind the bay ----------
  STACKS.forEach(([x,z,h,r])=>K.stk(x,z,h,r));
  { const L=[]; [6,14,22,29].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,29.3,-16.85,-16.55,STEEL[1])); [6.4,9.4,12.4].forEach(x=>bb(L,x-.15,x+.15,22,22.3,-17.4,-16.0,STEEL[0])); add(merge(L),m.beam); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=9.4,Z=3.6,y0=14,y1=31,L=[],JL=[],Yq=[222,160,38],w=.85; const lat=(A,B,ux,uy,L=JL)=>{ /* square lattice between A and B */ const a=V(...A),b=V(...B),n=Math.round(a.distanceTo(b)/1.6); const c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w)); c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(Yq,.2)]); for(let i=0;i<n;i++){ const p=a.clone().lerp(b,i/n).add(c[k]),q=a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]); L.push([bg(p.toArray(),q.toArray(),.075,.075,4),shade(Yq,.3)]); } }); };
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    lat([X,y0,Z],[X,y1,Z],V(1,0,0),V(0,0,1),L); const n0=root.children.length; lat([X-6.5,y1+1,Z],[X+JIB,y1+1,Z],V(0,1,0),V(0,0,1)); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); bb(L,X-1.5,X+1.5,y0-.5,y0+1.3,Z-1.5,Z+1.5,[140,138,130]); add(merge(L),m.any); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- tanks: primer hull on the line, finished one driving out ----------
  { const zc=(DZ[0]+DZ[1])/2; C.tank(TX,zc,0,{aim:PI}).scale.setScalar(1.2); const L=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); add(merge(L),m.any); bx(15.2,17.4,0,.14,.6,6.6,m.slab); }

  // ---------- finish: trims, downpipes, lamps, ladders, rails, access ----------
  { const L=[],Q=[],W=[214,220,222],DK=[52,60,66],LT=[255,226,160]; const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
    const FX=face('x',16),OX=face('x',15),HZ=face('z',15),OZ=face('z',14);
    // eaves, corner trims and downpipes
    [[4.0,-.3],[15.9,-.3]].forEach(([x,z])=>bb(L,x-.16,x+.2,13.9,22.8,z-.1,z+.24,W)); bb(L,15.9,16.24,2.2,22.8,-.6,-.3,W); bb(L,15.9,16.24,2.2,22.8,-16.1,-15.8,W); bb(L,14.9,15.22,0,13.2,13.8,14.2,W);
    [-16,-6,3.9].forEach(x=>pipe(L,[[x+.3,16.6,15.35],[x+.3,.2,15.35]],.13,W)); pipe(L,[[16.35,22.4,-15.2],[16.35,.2,-15.2]],.14,W); pipe(L,[[15.35,12.9,7.3],[15.35,.2,7.3]],.13,W);
    // roof edge rails on the bay and the workshop
    const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.7)); [.6,1.15].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y-.1,z],[x,y+1.15,z],.06,.06,4),YEL]); } } }; rail([[5.9,-2.2],[14.2,-2.2],[14.2,-14.2]],BH+1.9); rail([[5.7,12.3],[13.3,12.3],[13.3,1.4]],WH+1.6);
    // caged ladder up the bay corner, door lamps, bay number, warning lights
    for(let y=.5;y<21.6;y+=.55) FX.bb(L,-2.05,-1.25,y,y+.09,.3,.42,DK); [-2.1,-1.24].forEach(s=>FX.bb(L,s,s+.1,.3,21.8,.28,.44,DK)); [6,10,14,18].forEach(y=>FX.bb(L,-2.3,-1.0,y,y+.12,.2,1.0,YEL));
    [-11.6,-1.4].forEach(s=>lampAt(HZ,s,5.0)); lampAt(HZ,-6.5,6.5); [7.1,12.6].forEach(s=>lampAt(OX,s,8.4)); [5.6,10.4,14.2].forEach(s=>lampAt(OZ,s,8.4));
    
    // window mullion fins and sills in pale metal
    [[6.3,9.9],[12.1,15.9]].forEach(([a,b])=>{ HZ.bb(L,-15.4,3.7,a-.05,a+.2,0,.55,W); HZ.bb(L,-15.4,3.7,b-.2,b+.05,0,.45,RD); [-15.4,-13,-10.7,-8.3,-5.9,-3.5,-1.1,1.2,3.5].forEach(x=>HZ.bb(L,x,x+.24,a,b,0,.45,shade(RD,.12))); }); [[OX,.3,13.7],[OZ,4.4,14.7]].forEach(([F,a,b])=>[[9.15,12.05]].forEach(([c,d])=>{ F.bb(L,a,b,c-.1,c+.15,0,.5,W); F.bb(L,a,b,d-.1,d+.15,0,.42,W); }));
    // duct and cable tray across the workshop wall, transformer by the stacks
    pipe(L,[[15.6,8.8,8.6],[15.6,8.8,13.4]],.2,[176,184,188]); bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[96,120,112]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[116,140,132]);
    mesh(L); mesh(Q,m.sign); }

  // ---------- modern clutter along the walls ----------
  const P=[]; [[16.0,-1.0,BLU],[16.1,-2.3,RED],[16.2,8.4,BLU],[17.4,8.9,YEL],[3.0,16.0,RED],[1.6,16.0,BLU],[2.3,17.0,RED]].forEach(q=>drum(P,...q));
  cont(8.4,0,16.4,[150,58,40]); cont(8.8,2.75,16.3,[176,150,84]); cont(-13.4,0,16.5,[86,112,66]);
  rounds(P,16.6,11.0); rounds(P,16.8,13.6); rounds(P,13.8,16.4); wheel(P,-1.0,16.2,4); wheel(P,-2.9,16.4,2); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([92,98,66],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[62,66,46]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); [[18.6,8.4,.05],[18.8,11.8,-.04],[17.8,-17.2,PI/2]].forEach(q=>barrier(...q)); tufts([[-15.8,15.6],[3.6,15.5],[15.6,14.6],[16.6,-15.9],[18.2,10.0],[-10,17.3]]);
},

// ---------- 1: slabs and footings, first columns, crane mast starting, steel, glass and panels on site ----------
build1(H){
  const K=kit(H), {C,RF,skin,white}=K, CONC=C.GREYBRICK, {m,bx,bb,mesh,face,steelframe,siteboard,shade,pick,PRIMER,CLAD,YEL,tufts}=H;
  bx(AX0,AX1,0,.6,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); bx(WX0,WX1,0,.6,WZ0,WZ1,m.slab); K.pads();
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2,upto:.27}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:3,upto:.24});
  // workshop: first precast panels on the lit corner
  skin(face('x',WX1),WZ0+.1,WZ1-.1,.6,3.6,{...K.blocks,holes:[[.9,6.3,0,6],[9.6,11.2,0,3]]}); skin(face('z',WZ1),WX0+.1,WX1-.1,.6,2.1,K.blocks);
  const L=[]; K.crane(L,6.2,{jib:0}); { const [x,z,,r]=STACKS[0]; } mesh(L,m.any); K.stk(STACKS[0][0],STACKS[0][1],3.2,STACKS[0][3],{y0:.5,band:0});
  const D=[]; K.beams(D,-6,17.0,8,9); K.beams(D,-12,-8,6,7.5,1); K.beams(D,-1,-3,6,6,1); K.crate(D,1.2,9.4,2.4,4.2,1.8); K.crate(D,-4,9.4,2.4,4.2,1.8); K.panels(D,18.4,-12,5); K.panels(D,18.4,-7.6,4); K.panels(D,18.4,9.4,4); for(let q=0;q<2;q++) for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(D,-15+q*2.6+i*.5,-14.55+q*2.6+i*.5,.6+j*.42,.98+j*.42,11,13,shade(pick(C.GREEN_TILE),.25));
  for(let i=0;i<5;i++) bb(D,-14.6+i*1.5,-13.4+i*1.5,.6,1.1+(i%2)*.4,4,9.2,shade(pick(CLAD),.2)); mesh(D,m.any);
  siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- 2: every frame up with its saw-tooth trusses, bay framed and scaffolded, stacks rising, crane at full height ----------
build2(H){
  const K=kit(H), {C,RF,skin,white}=K, CONC=C.GREYBRICK, {m,bx,bb,mesh,face,glaze,steelframe,scaffold,siteboard,hazard,shade,pick,PRIMER,STEEL,tufts}=H;
  bx(AX0,AX1,0,2.2,AZ0,AZ1,m.slab); skin(face('z',AZ1),AX0,AX1,.05,2.15,{...K.blocks,holes:[[-10.4,-2.6,0,2.2]]}); K.pads();
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2}); bx(AX0+.5,AX1-.5,AE/2-.6,AE/2-.4,AZ0+.5,AZ1-.5,m.deck);
  const L=[]; K.teeth(L,[0,1,2,3]); K.crane(L,CY1,{load:9});
  // first sheets on the long lit face of the hall
  skin(face('z',AZ1-.12),AX0+.2,-4,2.3,6.2,{}); skin(face('z',AZ1-.12),AX0+.2,-10,6.2,9.6,{});
  // assembly bay: full frame, door frame set, scaffold up the sunlit face
  bx(BX0,BX1,0,.6,BZ0,BZ1,m.slab); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:3}); hazard(face('x',BX1),DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(face('x',BX1),DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); face('x',BX1).bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); K.gate(0); C.roofframe({...RF.bay,deck:0}); C.roofframe({...RF.shop,deck:0});
  scaffold(face('x',BX1),DZ[1]+2.1,BZ1-.2,BH-2); scaffold(face('x',BX1),BZ0+.2,DZ[0]-2.1,BH-2);
  // workshop: ground floor in precast concrete, frame above
  bx(WX0,WX1,0,7.6,WZ0,WZ1,m.slab); bx(WX0+.3,WX1-.3,7.6,7.9,WZ0+.3,WZ1-.3,m.deck); skin(face('x',WX1),WZ0+.1,WZ1-.1,.05,7.5,{...K.blocks,holes:[[.3,6.9,0,6.6],[9.1,11.7,0,3.2],[7.5,13.7,3.9,7.1]]}); skin(face('z',WZ1),WX0+.1,WX1-.1,.05,7.5,{...K.blocks,holes:[[4.4,14.7,3.9,7.1],[4.4,8.9,.7,3]]});
  face('x',WX1).bx(.3,6.9,.1,6.6,-.1,.05,m.black); face('x',WX1).bx(7.5,13.7,3.9,7.1,-.1,.05,m.black); face('z',WZ1).bx(4.4,14.7,3.9,7.1,-.1,.05,m.black); { const Q=[]; [[face('x',WX1),7.5,13.7],[face('z',WZ1),4.4,14.7]].forEach(([F,s0,s1])=>{ for(let x=s0;x<=s1+.01;x+=(s1-s0)/6) F.bb(Q,x-.12,x+.12,3.9,7.1,0,.3,STEEL[1]); F.bb(Q,s0,s1,3.75,3.95,0,.4,STEEL[2]); }); for(let z=.3;z<=6.91;z+=1.32) face('x',WX1).bb(Q,z-.12,z+.12,.1,6.6,0,.3,PRIMER[0]); face('x',WX1).bb(Q,.3,6.9,6.0,6.6,0,.6,PRIMER[1]); mesh(Q,m.any); } steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WH,{nx:2,nz:3,floors:2});
  // stacks going up section by section
  K.stk(STACKS[0][0],STACKS[0][1],19.5,STACKS[0][3],{band:0}); K.stk(STACKS[1][0],STACKS[1][1],10.5,STACKS[1][3],{band:0}); K.stk(STACKS[2][0],STACKS[2][1],4.5,STACKS[2][3],{band:0});
  [6,14].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,shade(pick(PRIMER),.2))); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,14.3,-16.85,-16.55,shade(pick(PRIMER),.2))); mesh(L,m.any);
  const D=[]; K.beams(D,-6,17.0,4,9); K.crate(D,1.2,16.6,4.2,2.4,1.8); K.panels(D,18.4,-12,3); mesh(D,m.any); siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- 3: closed in; last saw-tooth and the bay's lit face still open, no shutter, no tank, stacks topped out ----------
build3(H){
  const K=kit(H), {C,RF,skin,white}=K, CONC=C.GREYBRICK, {m,bx,bb,mesh,face,glaze,posts,trim,shutter,hazard,scaffold,siteboard,unit,merge,add,shade,pick,PRIMER,STEEL,tufts}=H, flip=K.flip, B=K.blocks;
  // production hall: walls and three teeth finished, the fourth still frame
  bx(AX0,AX1,0,2.2,AZ0,AZ1,m.slab); bx(AX0+.12,AX1,2.2,AE,AZ0+.12,AZ1-.12,m.clad); const FZ=face('z',AZ1-.12);
  posts(FZ,[0,1,2,3,4].map(i=>AX0+.3+i*(TW-.12)),2.2,AE,.3,.5); [[6.6,9.6],[12.4,15.6]].forEach(([a,b])=>glaze(FZ,AX0+.8,-1.4,a,b,10,3,{warm:.12})); trim(FZ,AX0,AX1,2.5,.5);
  for(let i=0;i<3;i++) K.tooth(i); const L=[]; K.teeth(L,[3]); FZ.bar(L,[AX0,AE],[AX1,AE],.4,.5,STEEL[1]); FZ.bb(L,AX0,AX1,10.7,11.1,0,.55,STEEL[1]); mesh(L,m.beam);
  const W=[[-15.4,-1.2,6.2,10],[-15.4,-1.2,12,16],[-1,4.2,2.3,17]]; skin(face('z',14.86),-15.8,3.9,2.3,16.8,{holes:W}); skin(flip(face('x',-15.86)),-14.8,14.8,2.3,16.8,{}); skin(flip(face('z',-14.86)),-15.8,3.9,2.3,16.8,{}); skin(face('z',14.86),-16,4,.05,2.15,{...B,holes:[[-10.4,-2.6,0,2.2]]});
  shutter(FZ,-9.6,-3.4,.1,5.6); hazard(FZ,-10.2,-9.6,0,5.7,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.7,0,.6,1); scaffold(face('z',AZ1),-1.4,4,15.5);
  // assembly bay: three faces closed, the lit face sheeted only below the door head, door still an empty opening
  { K.gate(0); const F=face('x',BX1); [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>{ bx(BX1-.5,BX1,0,2.2,a,b,m.slab); bx(BX1-.5,BX1,2.2,DH+1.6,a,b,m.clad); }); bx(BX0,BX1,0,BH,BZ0,BZ0+.4,m.clad); bx(BX0,BX1-.02,0,BH,BZ1-.4,BZ1,m.clad); bx(BX0,BX0+.4,0,BH,BZ0,BZ1,m.clad); bx(BX0,BX1,BH-.3,BH,BZ0,BZ1,m.deck); bx(BX0+.4,BX1+.2,0,.16,BZ0+.4,BZ1-.4,m.inC);
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); posts(F,[BZ0+.25,BZ1-.25],2.2,BH,.28,.46); const D0=DZ[0]-.8,D1=DZ[1]+.8;
    skin(F,BZ0+.1,BZ1-.1,2.3,DH+1.6,{...white,holes:[[D0,D1,0,DH+.8]]}); [[BZ0,D0],[D1,BZ1]].forEach(([a,b])=>skin(F,a,b,.05,2.15,B)); skin(face('z',BZ1),BX0+.1,BX1-.1,14.2,BH-.1,white); skin(flip(face('z',BZ0)),BX0+.1,BX1-.1,.1,BH-.1,white); skin(flip(face('x',BX0)),BZ0+.1,BZ1-.1,16.9,BH-.1,white);
    const S=[]; for(let i=0;i<=4;i++){ const z=BZ0+.3+i*(BZ1-BZ0-.6)/4; bb(S,BX1-.5,BX1-.1,DH+1.6,BH,z-.2,z+.2,shade(pick(PRIMER),.2)); } [15.4,18.8].forEach(y=>bb(S,BX1-.5,BX1-.1,y,y+.4,BZ0,BZ1,shade(pick(PRIMER),.2))); mesh(S,m.any); bx(BX1-.9,BX1-.5,DH+1.6,BH-.3,BZ0+.4,BZ1-.4,m.black); scaffold(F,BZ0+.2,DZ[0]-2.1,BH-3); scaffold(F,DZ[1]+2.1,BZ1-.2,BH-3); C.roofframe({...RF.bay,part:(sd,u)=>sd===1||sd===3||(sd===0&&u<.1)}); }
  // workshop finished in concrete and glass, roof plant waiting
  { const FX=face('x',WX1),FW=face('z',WZ1); bx(WX0,WX1,0,WH,WZ0,WZ1,m.slab); C.tileroof(RF.shop);
    glaze(FX,.6,WZ1-.6,9.4,11.8,12,2,{warm:.1}); glaze(FW,WX0+.7,WX1-.6,9.4,11.8,9,2,{warm:.1}); FX.bx(WZ0,WZ1,7.6,8.1,0,.45,m.steel); FW.bx(WX0,WX1,7.6,8.1,0,.45,m.steel); glaze(FX,7.8,WZ1-.6,4.2,6.8,6,2,{warm:.1}); glaze(FW,WX0+.7,WX1-.6,4.2,6.8,9,2,{warm:.1}); FX.bx(.9,6.3,.1,5.9,-.05,.1,m.black); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); posts(FX,[7.35,WZ1-.25],0,WH,.24,.4); posts(FW,[WX0+.3,9.3,WX1-.25],0,WH,.24,.4);
    skin(FX,WZ0+.1,WZ1-.1,.05,WH-.1,{...B,holes:[[.3,13.7,9.1,12.1],[7.5,13.7,3.9,7.1],[0,7.3,0,6.6],[-1,15,7.5,8.2]]}); skin(FW,WX0+.1,WX1-.1,.05,WH-.1,{...B,holes:[[4.4,14.7,9.1,12.1],[4.4,14.7,3.9,7.1],[3,16,7.5,8.2]]}); unit(11.6,WH+1.6,10.6,2.2,1.4,2.4); }
  // stacks: two finished, the tallest still a section short; crane lifting it
  K.stk(STACKS[1][0],STACKS[1][1],STACKS[1][2],STACKS[1][3]); K.stk(STACKS[2][0],STACKS[2][1],STACKS[2][2],STACKS[2][3]); K.stk(STACKS[0][0],STACKS[0][1],STACKS[0][2]-6,STACKS[0][3],{band:0});
  const CR=[]; K.crane(CR,CY1,{load:2}); [6,14,22,29].forEach(y=>bb(CR,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(CR,x,x+.3,0,29.3,-16.85,-16.55,STEEL[1])); bb(CR,15.2,17.4,0,.14,.6,6.6,[170,168,162]); mesh(CR,m.any);
  siteboard(18.6,-1.6); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
},
// ---------- just hit: saw-tooth roofs gone, walls torn, crane toppled across the hall, tank burnt in the door ----------
destroyed1(H){
  const K=kit(H), {C,RF}=K, {m,bx,bb,mesh,face,broken,rubble,scorch,steelframe,trim,shade,pick,BURNT,tufts,add,cy}=H, flip=K.flip;
  scorch(AX0,BX1+2,BZ0-2,AZ1+2); bx(AX0,AX1,0,.4,AZ0,AZ1,m.slab); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab);
  // hall: torn walls, a row of burnt saw-tooth trusses at the far end, bare columns
  broken(face('z',AZ1),AX0,AX1,s=>s<-12.5?13:s<-5?2.6+Math.abs(Math.sin(s*.8))*4:s<0?7.4:4.2,{w:1.3}); broken(flip(face('x',AX0)),AZ0,AZ1,s=>s<-5?AE-Math.abs(s+10)*.4:9-Math.abs(s)*.3,{w:1.3}); broken(flip(face('z',AZ0)),AX0,AX1,s=>AE+(s<-6?TH*.5:-2),{w:1.3});
  steelframe(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,AE,{nx:4,nz:6,floors:2,upto:.8,cols:FIRE,brace:0}); const L=[]; K.teeth(L,[0,1,2],{cols:FIRE,zs:[AZ0+.4,AZ0+5.3],ridge:0}); K.teeth(L,[0],{cols:FIRE,zs:[AZ0+10.2],ridge:0}); [0,1,2].forEach(i=>{ const b=AX0+(i+1)*TW; bb(L,b-.22,b+.22,AE+TH-.4,AE+TH,AZ0+.2,AZ0+5.5+(i===0?4.9:0),FIRE[0]); }); { const F=face('z',AZ0+5.3); F.bar(L,[AX0+3*TW+.4,AE-.6],[AX1-.4,AE-4.2],.4,.4,FIRE[1]); }
  trim(face('z',AZ1),AX0+.4,AX0+3.6,12.0,.5);
  // assembly bay: the door frame still stands round the burnt tank, a high corner remains
  { const F=face('x',BX1); broken(F,BZ0,BZ1,s=>s<DZ[0]-.8?19-(s-BZ0)*1.2:s>DZ[1]+.8?9.5:0,{w:1.3}); broken(flip(face('z',BZ0)),BX0,BX1,s=>21-(s-BX0)*.5,{w:1.3}); broken(flip(face('x',BX0)),BZ0,BZ1,s=>20-(s-BZ0)*.4,{w:1.3});
    for(let i=0;i<14;i++){ [DZ[0]-.8,DZ[1]].forEach((a,k)=>F.bb(L,a,a+.8,i*.62,i*.62+.6,-.2,.7,i%2?[30,28,26]:k?[120,92,40]:[150,112,44])); } F.bar(L,[DZ[0]-1.0,8.68],[DZ[1]+1.0,6.6],.7,.9,[60,56,52]); }
  C.brokenroof({...RF.bay,y:19.6,sag:.8,keep:.4,drop:19}); C.brokenroof({...RF.shop,y:10.4,sag:.5,keep:.42,drop:10}); C.tilefall(WX1,WX1+3,6,14,45,C.GREEN_TILE); C.tilefall(BX1+.4,BX1+3,-15.5,-13,20,C.GREEN_TILE);
  // workshop: brick shell burnt out
  broken(face('x',WX1),WZ0,WZ1,s=>s>.6&&s<6.6?0:6.5+Math.abs(Math.cos(s*.5))*4,{cols:BCONC,w:2.3}); broken(face('z',WZ1),WX0,WX1,s=>9-Math.abs(s-9)*.5,{cols:BCONC,w:2.3});
  // crane: mast snapped at the roof and laid across the hall, jib folded on the rubble
  K.latt(L,[CX,6.5,CZ],[-9.5,8.6,8.2],{q:[170,124,40]}); K.latt(L,[-9.5,8.6,8.2],[-12.2,2.2,-6.4],{q:[160,116,38]}); bb(L,CX-1.6,CX+1.6,0,6.2,CZ-1.6,CZ+1.6,[96,92,86]);
  // stacks: one torn off, one standing scorched, one snapped low
  STACKS.forEach(([x,z,h,r],i)=>{ const k=[.58,1,.34][i]; if(i===1){ K.stackPart(x,z,h,r,{cols:[[132,128,122],[112,108,104],[96,92,88],[148,144,136]]}); add(cy(r+.16,r+.16,.4,14),m.dark,x,h,z); add(cy(r+.08,r+.08,1.5,14),m.team,x,h-1.9,z); } else { K.stackPart(x,z,h*k,r,{cols:FIRE}); K.jag(L,x,z,h*k-.1,r,2.4); } });
  [6,14].forEach(y=>bb(L,4.9,13.9,y,y+.3,-16.85,-16.55,FIRE[0])); [4.9,13.7].forEach(x=>bb(L,x,x+.3,0,17,-16.85,-16.55,FIRE[1]));
  [[DZ[0]-1.5,10.8],[DZ[1]+1.5,7.2]].forEach(([z,h])=>L.push([H.at(cy(.46,.5,h,12),BX1+.95,h/2,z),[100,36,29]]));
  mesh(L,m.any); K.wreck(1); { const t=H.turret(m.dark,m.rub); t.position.set(18.4,.95,-1.2); t.rotation.set(0,-PI/2,.38); }
  H.cont(8.4,0,16.4,[70,52,44]); H.cont(-13.4,0,16.5,[60,64,52]);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,5.5,260,{ember:.08}); rubble(BX0+.4,BX1-1.2,BZ0+.4,BZ1-.4,4.2,90,{ember:.08}); rubble(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,4.6,110,{ember:.06}); tufts([[-15.8,15.6],[16.6,-15.9]]);
},
// ---------- burnt out: low heaps, stack stumps, the crane boom bent over the rubble, tank hull in the doorway ----------
destroyed2(H){
  const K=kit(H), {C,RF}=K, {m,bx,bb,mesh,face,broken,rubble,scorch,tufts}=H, flip=K.flip;
  scorch(AX0-1,BX1+2.5,BZ0-2.5,AZ1+2); scorch(AX0,AX1,AZ0,AZ1); bx(BX0,BX1,0,.3,BZ0,BZ1,m.slab);
  broken(face('z',AZ1),AX0,AX1,s=>1.8+Math.abs(Math.sin(s*.9)),{w:1.3}); broken(flip(face('x',AX0)),AZ0,AZ1,s=>2.6,{w:1.3}); broken(flip(face('z',AZ0)),AX0,BX1,s=>3.4-Math.abs(s)*.06,{w:1.3});
  broken(face('x',BX1),BZ0,BZ1,s=>s>DZ[0]-.8&&s<DZ[1]+.8?0:2.6,{w:1.3}); broken(face('x',WX1),WZ0,WZ1,s=>1.6+Math.abs(Math.cos(s*.5)),{cols:BCONC,w:2.3}); broken(face('z',WZ1),WX0,WX1,s=>2.2,{cols:BCONC,w:2.3});
  const L=[]; K.latt(L,[CX+2.4,.9,CZ+5.4],[1.2,6.6,3.0],{q:[160,116,38]}); K.latt(L,[1.2,6.6,3.0],[-9.6,1.2,-2.6],{q:[150,108,36]}); K.latt(L,[-9.6,1.2,-2.6],[-12.6,.9,-9.8],{q:[140,100,34],w:.7});
  STACKS.forEach(([x,z,h,r],i)=>{ const k=[4.2,2.4,3.4][i]; K.stackPart(x,z,k,r,{cols:FIRE}); K.jag(L,x,z,k-.1,r,1.4); });
  mesh(L,m.any); const t=K.wreck(1); C.tilefall(WX0+1,WX1+2,2,13,70,C.GREEN_TILE,1.6); C.tilefall(BX0+1,BX1,-15,-11,40,C.GREEN_TILE,1.6); C.brokenroof({x0:6,x1:13,z0:4,z1:11,y:1.9,h:1.8,over:1,lift:.8,kind:'hip',cols:C.GREEN_TILE,keep:.45,sag:.9,drop:2});
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,4.4,320,{ember:.04}); rubble(BX0+.3,BX1-1,BZ0+.3,BZ1-.3,3.6,110); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,3.6,120); tufts([[-15.8,15.6],[16.6,-15.9],[-10,17.3]]);
}

}); }
