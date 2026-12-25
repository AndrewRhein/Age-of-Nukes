// Israeli vehicle factory (il-garage), 4 × 4 tiles: the same plan as `garage`. Kept: the long assembly hall with four tall vehicle bays to the
// sun, one open with an 8x8 carrier inside, the test track on its roof with a carrier on it, the taller paint shop with filter houses
// and two stacks, the concrete spiral test ramp with the glazed round cab on its core.
// Israeli: a white hall in long horizontal bands: sand concrete piers, a white sun roof over the doors, a window ribbon that runs round the
// corner under a white brow, a rounded balcony and a ladder window on the shaded end, the board מפעל רכב (vehicle factory), rows of solar water
// heaters inside the track, a paint shop in sand render with pale blue-grey steel above, a white ramp, sand-grey carriers.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16;            // assembly hall box and wall height
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21, PM=12.4;      // paint shop, where its sand render ends and the steel begins
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,29],[-14.2,-9.6,27]];              // paint shop stacks: x, z, height
const APRON=17.6, PIER=[-15,-7.5,0,7.5,15];                 // edge of the bay aprons, piers between the bays
const W0=13.7, W1=15.4;                                     // window ribbon under the roof
const hall={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, paint={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}, cab={x0:HX-3,x1:HX+3,z0:HZ-3,z1:HZ+3,r:2.99};
const RF={ hall:{kind:'flat',...hall,y:AE,over:.4,p:1.1,ax:'z'}, paint:{kind:'flat',...paint,y:PE,over:.35,p:.9,ax:'z'}, cab:{kind:'flat',...cab,y:CORE-.7,over:.75,p:.4,band:0,t:1.4} };
const DK=[52,60,66], LT=[255,226,160], SN=[[230,205,160],[221,195,149],[237,214,173],[212,186,140]], SHUT=[150,168,178];

const kit=H=>{
  const C=IL(H), {flip}=C, {THREE,m,PI,cy,at,bg,bb,bx,shade,pick,face,mesh,GEO,block,group,extrude,add,hazard,shutter,glaze}=H, FX=face('x',AX1), FZ=face('z',AZ1);
  // 8x8 armoured carrier pointing +X: sloped hull, four axles, small turret, team band on the turret
  const apc=(x,z,turn,{y=0,s=1,tilt=0,hull=C.hullm(),dark=m.dark,burnt=0}={})=>{ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s);
    extrude([[-3.9,.95],[3.3,.95],[4.2,1.65],[3.6,2.2],[-3.2,2.45],[-3.95,2.0]],2.7,hull,0,h,.05);
    const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(sd=>{ L.push([at(cy(.66,.66,.46,14),wx,.66,sd*1.48,PI/2),[30,28,27]],[at(cy(.34,.34,.5,10),wx,.66,sd*1.5,PI/2),[150,142,112]]); })); [-1,1].forEach(sd=>{ L.push([at(GEO(7.4,.12,.4),0,1.55,sd*1.5),[146,138,108]]); for(let k=0;k<3;k++) L.push([at(GEO(.7,.6,.08),-1.8+k*1.4,1.95,sd*1.38),[164,154,122]]); });
    L.push([at(GEO(.8,.25,.4),4.05,1.7,-.9),[255,240,200]],[at(GEO(.8,.25,.4),4.05,1.7,.9),[255,240,200]],[at(GEO(1.0,.12,.9),-2.3,2.5,0),[122,114,90]],[at(GEO(.9,.12,.9),2.2,2.32,-.6),[122,114,90]]);
    const b=add(H.merge(L),m.any,0,0,0,h); add(cy(.82,.95,.55,12),hull,.4,2.62,0,h); add(cy(.97,.97,.16,12),burnt?dark:m.team,.4,2.42,0,h); add(at(cy(.08,.1,2.4,8),0,0,0,0,0,-PI/2),dark,1.7,2.72,0,h); add(cy(.25,.25,.3,8),dark,-.1,3.0,.3,h); return g; };
  const piers=(h=[16,16,16,16,16],{cols=C.SAND,v=.12}={})=>{ const L=[]; PIER.forEach((z,k)=>{ for(let y=0;y<h[k]-.1;y+=1.6) FX.bb(L,z-.75,z+.75,y+.02,Math.min(h[k],y+1.6)-.02,0,.8,shade(pick(cols),v)); }); mesh(L); };
  // white band walls of the hall. holes for doors, ribbon window right round the lit and the shaded side. x1 = how far the shaded end is finished
  const bands=(x1=AX1,{glass=1}={})=>{ const DZ=BZ.map(z=>[z-DW-.55,z+DW+.55,0,DH+.7]), rib=[W0,W1]; C.wall(FX,AZ0,AZ1,DH+.6,W0,'white',{}); C.wall(FX,AZ0,AZ1,W1,AE,'white',{h:.7}); if(glass) glaze(FX,AZ0+.1,AZ1-.05,W0,W1,23,1,{warm:.16,fr:0}); else FX.bx(AZ0,AZ1,W0,W1,0,.05,m.black); C.brow(FX,AZ0,AZ1+.5,W1,{d:.9}); C.brow(FX,AZ0,AZ1+.3,W0-.22,{d:.4,h:.22});
    const O=[[AX0+.6,2.9,3.2,5.9],[4.1,6.5,2.2,12.6],[-2.3,.1,0,3.0]], hs=[]; if(glass){ hs.push(C.ribbon(FZ,AX0+.3,3.4,7.4,{d:.95,h:1.05,r:.9,glass:2.6,canopy:1,warm:.25})); if(x1>7) hs.push(C.thermo(FZ,5.3,1.9,12.2,{w:1.9,d:.5,step:1.15,warm:.25})); glaze(FZ,O[0][0],O[0][1],O[0][2],O[0][3],8,2,{warm:.3,fr:0}); C.brow(FZ,O[0][0]-.3,O[0][1]+.3,O[0][3],{d:.8}); C.doors(FZ,-1.1,1.9,2.9,{}); hs.push(O[0],O[2]); } else { hs.push([AX0+.7,2.9,7.4,10.0],...O); hs.filter(h=>h[1]<=x1).forEach(h=>FZ.bx(h[0],h[1],Math.max(.05,h[2]),h[3],0,.05,m.black)); }
    C.wall(FZ,AX0,x1,.02,2.0,'conc',{cols:C.SAND,holes:hs}); C.wall(FZ,AX0,x1,2.0,W0,'white',{holes:hs}); C.wall(FZ,AX0,x1,W1,AE,'white',{h:.7}); if(glass) glaze(FZ,AX0+.1,x1-.05,W0,W1,Math.round((x1-AX0)/1.3),1,{warm:.16,fr:0}); else FZ.bx(AX0,x1,W0,W1,0,.05,m.black); C.brow(FZ,AX0,x1+(x1===AX1?.9:0),W1,{d:.9}); C.brow(FZ,AX0,x1,W0-.22,{d:.4,h:.22}); };
  const doors=(which,open=OPEN)=>BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.6,0,.9,m.white); if(!which.includes(i)){ FX.bx(a,b,.1,DH,-.4,0,m.black); return; } if(i===open) shutter(FX,a,b,DH-1.4,DH,SHUT); else shutter(FX,a,b,.1,DH,SHUT); });
  // sun roof over the doors: white slab on raking struts
  const canopy=()=>{ const L=[]; for(let i=0;i<13;i++) FX.bb(L,AZ0-.2+i*2.338+.01,AZ0-.2+(i+1)*2.338-.01,DH+.62,DH+.9,0,2.35,shade(C.WHITEB[i%3],.05)); FX.bb(L,AZ0-.2,AZ1+.2,DH+.5,DH+1.0,2.35,2.5,C.WHITEB[2]); PIER.forEach(z=>FX.bb(L,z-.14,z+.14,DH-1.2,DH+.62,.8,2.1,C.WHITEB[1])); mesh(L); };
  // paint shop walls: sand render, then steel sheets
  const paintwall=(glass=1,top=PE)=>{ const F=face('z',PZ1), w=[PX0+1.2,PX1-1.2,16.4,18.6], lv=[PX0+1.1,PX0+6.7,5.0,10.6]; if(glass){ glaze(F,...w,8,1,{warm:.12,fr:0}); C.louvres(F,...lv,{step:.62,post:2.8}); } else [w,lv].filter(h=>h[3]<top).forEach(h=>F.bx(...h,0,.05,m.black)); [[F,PX0,PX1,[w,lv]],[flip(face('x',PX0)),PZ0,PZ1,[]],[flip(face('z',PZ0)),PX0,PX1,[]]].forEach(([G,a,b,holes])=>{ C.wall(G,a,b,.02,Math.min(top,PM),SN,{holes}); if(top>PM) C.wall(G,a,b,PM+.3,top,'steel',{holes}); C.brow(G,a,b,PM,{d:.45,h:.3}); }); C.wall(face('x',PX1),PZ0,PZ1,AE,top,'steel',{}); };
  const ramp=(t,burnt)=>helix({...H,CONC:C.WHITEB,BURNT:C.soot(C.BETON),YEL:H.YEL},t,burnt), coreup=(h,rows,q=[206,200,186])=>H.silo(HX,HZ,HRI-.15,h,{q,dome:0,rows,n:14});
  const slabs=()=>{ block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); };
  return {C,flip,FX,FZ,apc,piers,bands,doors,canopy,paintwall,ramp,coreup,slabs};
};

registerBuilding({ id:'il-garage', name:'Israeli Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const K=kit(H), {C,flip,FX,FZ,apc}=K, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,unit,mesh,GEO,block,YEL,BLU,RED,drum,wheel,tufts}=H, L=[], Q=[];
  const lampAt=(F,s,yy)=>{ F.bb(L,s-.4,s+.4,yy,yy+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,yy-.12,yy,.12,.88,LT); };

  // ---------- assembly hall: solid core, the open bay carved out as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW]; block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC); const S=[]; for(let i=0;i<4;i++) bb(S,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(S,m.sign); C.wall(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,C.WHITEB.map(q=>C.K(q,.8)),{}); const E=[]; for(let i=0;i<5;i++) bb(E,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(E,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[118,124,100]); bb(E,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(E,m.inS); }
  K.piers(); K.bands(); K.doors([0,1,2,3]); K.canopy(); C.hsign(face('x',AX1+.78),0,12.3,'מפעל רכב',{size:1.2,pad:.8}); { const N=[]; [[0,'4'],[1,'3'],[3,'1']].forEach(([i,t])=>C.letters(N,face('x',AX1+.2),BZ[i],5.6,t,2.7,C.WHT,{d0:0,d1:.14})); mesh(N,m.sign); } BZ.forEach(z=>FX.bb(Q,z-2.4,z+2.4,DH+.5,DH+.6,.95,1.9,LT));
  C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'white',{}); C.wall(flip(face('x',AX0)),PZ1,AZ1,.02,AE,'white',{}); C.wall(flip(face('x',AX0)),AZ0,PZ0,.02,AE,'white',{}); C.downpipe(FZ,[AX1-.5],.1,W0-.4,{d:.3}); lampAt(FZ,-1.1,3.5); lampAt(FZ,9.4,4.6);

  // ---------- roof: test track round a field of solar water heaters ----------
  { const y=C.seamroof(RF.hall).top,T=[],w=3.4,a0=AX0+.6,a1=AX1-.6,c0=AZ0+.6,c1=AZ1-.6; const tile=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/2.4)),nz=Math.max(1,Math.round((z1-z0)/2.4)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(T,x0+(x1-x0)*i/nx+.03,x0+(x1-x0)*(i+1)/nx-.03,y,y+.14,z0+(z1-z0)*j/nz+.03,z0+(z1-z0)*(j+1)/nz-.03,shade([84,82,78],.18)); };
    tile(a0,a1,c0,c0+w); tile(a0,a1,c1-w,c1); tile(a0,a0+w,c0+w,c1-w); tile(a1-w,a1,c0+w,c1-w); mesh(T);
    const E=[]; [[a0+w,c0+w],[a1-w,c0+w],[a0+w,c1-w],[a1-w,c1-w]].forEach(([x,z])=>{ for(let i=0;i<6;i++){ bb(E,x-.2,x+.2,y,y+.32,z+(z<0?1:-1)*(i*.7)-.32,z+(z<0?1:-1)*(i*.7)+.32,i%2?[236,236,230]:[198,48,34]); bb(E,x+(x<3?1:-1)*(i*.7)-.32,x+(x<3?1:-1)*(i*.7)+.32,y,y+.32,z-.2,z+.2,i%2?[198,48,34]:[236,236,230]); } }); for(let i=0;i<9;i++) bb(E,a1-w/2-.08,a1-w/2+.08,y+.14,y+.17,c0+w+1+i*2.3,c0+w+2.2+i*2.3,[236,236,230]); for(let i=0;i<6;i++) bb(E,a0+w+.6+i*2.3,a0+w+1.8+i*2.3,y+.14,y+.17,c1-w/2-.08,c1-w/2+.08,[236,236,230]); mesh(E);
    [6.6,2.8,-1.0].forEach((x,i)=>{ C.solar(x,3.4,y,{n:4,k:1.45}); if(i<2) C.solar(x,-6.4,y,{n:2,k:1.45}); }); unit(-1.0,y,-7,2.8,1.3,3.2,2); apc(a1-w/2,-4,-PI/2,{y:y+.14,s:.95}); }

  // ---------- paint shop: sand and steel, filter houses on the roof, two stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); K.paintwall(); const yp=C.seamroof(RF.paint).top, U=[]; [[-18.0,-3.8],[-12.6,-3.8],[-18.0,2.8],[-12.6,2.8]].forEach(([x,z])=>{ for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(U,x-2.1,x+2.1,yp+j*1.3+.01,yp+(j+1)*1.3-.01,z-2.3+i*1.533+.01,z-2.3+(i+1)*1.533-.01,shade(C.WHITEB[(i+j)%3],.06)); for(let i=0;i<5;i++) bb(U,x+2.1,x+2.22,yp+.3,yp+2.3,z-2.0+i*.85,z-1.5+i*.85,[72,80,86]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(U,x-2.2+i*1.1+.03,x-1.1+i*1.1-.03,yp+2.6,yp+2.8,z-2.4+j*1.2+.03,z-1.2+j*1.2-.03,shade([150,158,160],.2)); U.push([at(cy(.75,.75,.35,14),x-.6,yp+2.9,z),[92,98,100]]); }); STK.forEach(([x,z])=>bb(U,x-.6,x+.6,yp+2.0,yp+2.8,z,-6,C.STEELB[1])); mesh(U); STK.forEach(([x,z,h])=>H.stack(x,z,h,.95,{y0:yp,q:[214,206,188]})); C.coolers(-10.4,-9.6,yp,{n:2,k:1.3});
    lampAt(face('z',PZ1),PX0+3.8,4.0); C.downpipe(face('z',PZ1),[PX0+.5],.1,PE-.6); const LF=face('z',PZ1); for(let yy=.5;yy<PE+1;yy+=.55) LF.bb(L,PX1-2.4,PX1-1.6,yy,yy+.09,.5,.62,DK); [PX1-2.45,PX1-1.6].forEach(s=>LF.bb(L,s,s+.1,.3,PE+1.6,.48,.64,DK)); [4,8,12,16,20].forEach(yy=>LF.bb(L,PX1-2.7,PX1-1.3,yy,yy+.12,.2,1.2,YEL)); bb(L,PX0+.8,PX0+3.2,.1,2.2,PZ1+.8,PZ1+2.4,C.STEELB[3]); for(let i=0;i<5;i++) bb(L,PX0+.9+i*.45,PX0+1.1+i*.45,.3,2.0,PZ1+2.4,PZ1+2.7,C.STEELB[0]); }

  // ---------- spiral test ramp: white helix round a core, climbing to the roof track, round cab ----------
  { const rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), y0=CORE-3.6; K.ramp(TURNS); K.coreup(y0,13); C.solid(cab,y0,CORE-.7,m.black,-.1); add(cy(3.2,HRI,.6,20),m.slab,HX,y0-.1,HZ); C.ring(cab,y0+.35,{h:.7,d:.3,q:C.WHITEB[1]}); C.teamband(cab,y0+.4,{h:.42,g:.3}); C.glassband(cab,y0+.75,CORE-1.0,{rows:1,w:1.05,core:0,warm:.2,post:2}); C.ring(cab,CORE-1.0,{h:.28,d:.85,q:C.WHITEB[2]}); const yt=C.seamroof(RF.cab).top; C.solar(HX+.3,HZ,yt,{n:1,k:1.25}); L.push([bg([HX-1.2,yt-.1,HZ-.4],[HX-1.2,yt+4,HZ-.4],.08,.04,5),[190,198,202]]); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX-1.2,yt+4.1,HZ-.4);
    bb(L,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,C.WHITEB[1]); [HX-1.6,HX+1.6].forEach(x=>[.6,1.15].forEach(h=>L.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),YEL]))); bb(L,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,C.BETON[1]); for(let i=0;i<6;i++) bb(L,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,i%2?[26,24,20]:YEL); const f=1.93,t=f*2*PI; apc(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.9,tilt:sl}); }

  // ---------- the carrier in the open bay, aprons, rails, wheels and crates ----------
  apc(AX1-1.5,BZ[OPEN],0,{s:1.1}); BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([176,168,150],.18)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,i%2?[26,24,20]:YEL);
  { const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); L.push([bg([a[0],yy+.75,a[1]],[b[0],yy+.75,b[1]],.06,.06,4),YEL]); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy,z],[x,yy+.75,z],.06,.06,4),YEL]); } } }; rail([[AX0+.4,AZ1+.2],[AX1+.2,AZ1+.2],[AX1+.2,AZ0-.1],[HX+1.8,AZ0-.1]],AE+1.1); }
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,[196,176,136]],[AX1+6.6,AZ1+1.9,RED],[AX1+5.4,AZ1+2.5,BLU],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,[196,176,136]]].forEach(q=>drum(P,...q)); for(let i=0;i<2;i++) for(let j=0;j<2;j++){ const x=8.6+i*2.3,z=AZ1+1.6; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.9,z+.9,shade([176,146,100],.2)); bb(P,x-1.05,x+1.05,j*1.1+.42,j*1.1+.58,z-.95,z+.95,[116,92,60]); } mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]);
},

// 1: slabs, first concrete columns, first courses of the shaded end, the ramp core's first ring, bars and panels on site
build1(H){
  const K=kit(H), {C,FZ}=K, {m,block,siteboard,mesh,bb,shade,pick,cy,add,YEL}=H; K.slabs();
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[AE],{y0:.5,nx:3,nz:4,upto:.16,w:.8}); C.cframe({x0:PX0+.4,x1:PX1-.4,z0:PZ0+.4,z1:PZ1-.4},[PE],{y0:.5,nx:2,nz:3,upto:.12,w:.8}); C.wall(FZ,AX0,AX1,.02,1.3,'conc',{cols:C.SAND}); block(AX0+.05,AX1-.05,AZ1-.5,AZ1-.02,.4,1.25,m.slab); K.piers([1.6,1.6,3.2,1.6,1.6]);
  add(cy(HRO+.3,HRO+.3,.4,24),m.slab,HX,.2,HZ); K.coreup(2.4,2); const L=[]; for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,AX1+1,AX1+6.8,.32+k*.2,.42+k*.2,-6+i*.28,-5.9+i*.28,shade(C.REBAR,.3)); [AX1+2,AX1+5.6].forEach(x=>bb(L,x-.15,x+.15,0,.32,-6.1,-3.8,[150,116,74])); for(let k=0;k<5;k++) for(let i=0;i<2;i++) bb(L,AX1+1+i*2.4,AX1+3.3+i*2.4,.1+k*.3,.36+k*.3,3,5.6,shade(pick(C.WHITEB),.1)); [[AX1+.4,AZ0-.4],[AX1+.4,AZ1+.4],[AX0-.4,AZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(L); siteboard(AX1+3,AZ1-2.6,0);
},

// 2: concrete skeletons with the roof slab going on, piers between the bays, first bands of white wall, ramp one turn up
build2(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H; K.slabs(); const beams=(o,ys)=>{ const L=[]; ys.forEach(y=>{ [o.z0+.4,o.z1-.4].forEach(z=>bb(L,o.x0+.1,o.x1-.1,y-.6,y,z-.32,z+.32,shade(C.BETON[0],.08))); [o.x0+.4,o.x1-.4].forEach(x=>bb(L,x-.32,x+.32,y-.6,y,o.z0+.1,o.z1-.1,shade(C.BETON[1],.08))); }); mesh(L); };
  C.cframe({x0:AX0+.4,x1:AX1-.4,z0:AZ0+.4,z1:AZ1-.4},[DH,AE-.4],{y0:.5,nx:3,nz:4,w:.85,slabs:0,props:0}); beams(hall,[DH,AE-.4]); C.roofframe({...RF.hall,part:.4}); C.cframe({x0:PX0+.4,x1:PX1-.4,z0:PZ0+.4,z1:PZ1-.4},[7,14,PE-.4],{y0:.5,nx:2,nz:3,w:.85,slabs:0,props:0}); beams(paint,[7,14]); C.roofframe({...RF.paint,part:.5}); K.piers([8,8,9.6,6.4,8]);
  C.wall(FZ,AX0,AX1,.02,2.0,'conc',{cols:C.SAND,holes:[[-2.3,.1,0,3]]}); C.wall(FZ,AX0,4,2.0,5.4,C.BLOCK.map(q=>C.K(q,1.4)),{len:1.1,h:.55,holes:[[-2.3,.1,0,3]]}); block(AX0+.05,-2.4,AZ1-.6,AZ1-.02,.4,5.3,m.slab); block(.2,4,AZ1-.6,AZ1-.02,.4,5.3,m.slab); block(4,AX1-.05,AZ1-.6,AZ1-.02,.4,1.95,m.slab); scaffold(FZ,AX0,4,AE-1.5); K.ramp(1.2); K.coreup(11,7); siteboard(AX1+3,AZ1-2.6,0);
},

// 3: hall closed in white except the end of the shaded wall in bare block, two doors hung, paint shop walled without filter houses, ramp at full height, no cab, no heaters
build3(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H;
  block(AX0,AX1-.5,AZ0,AZ1-.5,.5,AE,m.black); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); C.cframe({x0:AX0+.3,x1:AX1-.3,z0:AZ0+.3,z1:AZ1-.3},[AE-.4],{y0:.5,nx:3,nz:4,w:.7,slabs:0,props:0}); block(AX0+.1,AX1-.05,AZ0+.1,AZ1-.05,DH+.4,AE-.1,m.slab); block(AX0+.1,3.2,AZ1-.6,AZ1-.02,.4,DH+.5,m.slab);
  K.piers(); K.bands(3.2,{glass:0}); K.doors([0,1],-1); C.wall(FZ,3.2,AX1,.02,8.4,C.BLOCK.map(q=>C.K(q,1.4)),{len:1.1,h:.55}); block(3.2,AX1-.05,AZ1-.6,AZ1-.02,.4,8.3,m.slab); scaffold(FZ,3.4,AX1,AE-1.2); C.roofframe({...RF.hall,part:.7}); C.wall(flip(face('x',AX0)),PZ1,AZ1,.02,AE,'white',{}); C.wall(flip(face('z',AZ0)),AX0,AX1,.02,AE,'white',{});
  block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); K.paintwall(0); C.seamroof(RF.paint); K.ramp(TURNS); K.coreup(CORE-3.6,13); { const L=[]; C.segs({...cab,r:2.99},-.8,1.8).forEach(s=>bb(L,s.a[0]-.12,s.a[0]+.12,CORE-3.6,CORE-1.6,s.a[1]-.12,s.a[1]+.12,shade(pick(C.BETON),.1))); mesh(L); } siteboard(AX1+3,AZ1-2.6,0);
},

// hit: roof slab and track down, white walls torn, carrier burnt in its bay, ramp broken with the cab beside it, one stack down across the shop
destroyed1(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,block,face,broken,rubble,scorch,trim,mesh,bb,bg,shade,pick,at,GEO,hazard,R}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:[...BB,...BW]};
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1); K.slabs(); C.cframe({x0:AX0+.7,x1:AX1-.7,z0:AZ0+.7,z1:AZ1-.7},[DH,12.6],{y0:.5,nx:3,nz:4,w:.75,slabs:0,props:0}); C.brokenroof({...RF.hall,y:AE-3,keep:.42,drop:9,over:.2}); K.piers([13,8,14.4,6.4,11],{cols:BS,v:.24});
  // what is left of the white band over the doors, sun roof hanging, one shutter blown in
  C.brokenwall(FX,-15,1.2,s=>s<-6?13.4:12-Math.abs(s+2)*.3,{kind:'white',y0:DH}); const L=[]; FX.bb(L,-15.2,1.2,DH,DH+.6,0,.8,shade(BW[0],.1)); for(let i=0;i<4;i++) FX.bb(L,-15.2+i*2.2,-13.05+i*2.2,DH+.62,DH+.9,0,2.3,shade(pick(BW),.15)); C.beam(L,[AX1+1.2,DH+.6,-6.2],[AX1+2.2,3.4,-1.2],2.2,.3,shade(BW[1],.1)); for(let i=0;i<9;i++) L.push([at(GEO(.3,.45,6.2),AX1-.2-i*.25,DH-.4-i*.48,-11.25,0,0,.25+i*.06),shade([112,120,124],.3)]); mesh(L); hazard(FX,-15.2+.6,-14.45,0,5.4,0,.6,1); hazard(FX,-8.05,-7.5,0,6.6,0,.6,1);
  C.brokenwall(FZ,AX0,AX1,s=>s<3.4?11.4-Math.abs(s+4)*.3:7.4-Math.abs(s-9)*.4,{kind:'white',holes:[[AX0+.7,2.7,7.4,9.6],[AX0+.6,2.9,3.2,5.9],[4.4,6.2,2.2,6.2],[-2.3,.1,0,3]]}); [[AX0+.7,2.7,7.4,9.6],[AX0+.6,2.9,3.2,5.9]].forEach(h=>FZ.bx(...h,-.5,-.4,m.black)); C.brow(FZ,AX0+.3,1.2,6.9,{d:.9,cols:BW}); broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>10,{cols:BW}); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>9.6-Math.max(0,s)*.3,{cols:BW}); trim(FZ,AX0+.2,-3,6.4,.3); rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.4,170,{ember:.1,...HP});
  C.cframe({x0:PX0+.6,x1:PX1-.6,z0:PZ0+.6,z1:PZ1-.6},[7,14],{y0:.5,nx:2,nz:3,w:.75,slabs:0,props:0}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>12.6-Math.abs(s+16)*.6,{kind:SN,holes:[[PX0+1.4,PX0+6.4,5,9.6]]}); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>14.5,{cols:BS}); broken(flip(face('z',PZ0+.4)),PX0,PX1,s=>14,{cols:BS}); C.brokenroof({...RF.paint,y:14.6,keep:.4,drop:7}); C.sheetfall(PX0+1,PX1-1,PZ0+1,PZ1+2,20,C.STEELB,3); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,3.6,110,{ember:.1,cols:[...BB,...BS]});
  H.stack(STK[0][0],STK[0][1],19,.95,{band:0,q:[126,120,110]}); mesh([[bg([STK[1][0],15.4,STK[1][1]],[STK[1][0]+2.4,15.0,STK[1][1]+13],.95,.95,12),[136,130,118]]]);
  K.ramp(1.55,1); K.coreup(9.5,6,[122,117,108]); { const Q=[]; for(let i=0;i<10;i++) Q.push([bg([HX+Math.cos(i)*1.8,9.2,HZ+Math.sin(i)*1.8],[HX+Math.cos(i)*1.9,9.6+R()*1.4,HZ+Math.sin(i)*1.9],.1,.1,4),C.REBAR]); mesh(Q); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,2.4,60,{ember:.06,...HP}); const n0=H.root.children.length,o={x0:-3,x1:3,z0:-3,z1:3,r:2.99}; C.solid(o,0,2.4,m.dark,-.2); C.ring(o,.35,{h:.7,d:.3,q:[150,146,136]}); C.ring(o,2.5,{h:.3,d:.8,q:[158,154,144]}); C.flatbroken({...o,y:2.8,over:.7,keep:.95,p:.4,drop:0}); const g=H.group(HX+1.8,7.2,HZ+.8); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.2,.4,-.75,'YXZ'); }
  burntApc(H,AX1+.4,BZ[OPEN]);
},

// low heap of white and sand concrete; pier stumps, the core with a curl of ramp and the carrier hulk are what is left
destroyed2(H){
  const K=kit(H), {C,FX,FZ,flip}=K, {m,broken,rubble,scorch,face,mesh,at,GEO,R,J,shade,pick,bg}=H, BW=C.soot(C.WHITEB), BB=C.soot(C.BETON), BS=C.soot(C.SAND), HP={cols:[...BB,...BW,[214,210,198],[196,190,176]]};
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1); broken(flip(face('x',AX0+.4)),AZ0,AZ1,s=>2.2,{cols:BW}); broken(flip(face('z',AZ0+.4)),AX0,AX1,s=>2,{cols:BW}); broken(flip(face('x',PX0+.4)),PZ0,PZ1,s=>2.6,{cols:BS}); C.brokenwall(FZ,AX0,AX1,s=>1.9,{kind:'white'}); C.brokenwall(face('z',PZ1),PX0,PX1,s=>2,{kind:SN}); K.piers([3.2,1.6,2.4,1.6,2.2],{cols:BS,v:.24});
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.8,260,HP); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.6,150,{cols:[...BB,...BS]}); const L=[]; for(let i=0;i<20;i++) L.push([at(GEO(2+R(),.3,2.1+R()),AX0+3+R()*14,1.1+R()*1.4,AZ0+3+R()*23,J(.6),R()*3,J(.6)),shade(pick(BW),.18)]); L.push([bg([-16,1.4,-8],[-12,1.2,4],.95,.95,12),[136,130,118]]); mesh(L); C.sheetfall(PX0+1,PX1-1,PZ0+1,PZ1-1,18,C.STEELB,2);
  K.ramp(.62,1); K.coreup(4.2,3,[118,112,104]); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,1.6,50,HP); burntApc(H,AX1-2.2,BZ[OPEN]);
}});

// the helix up to a fraction of its turns; burnt gives it dark scorched concrete and no kerb stripes
function helix(H,turns,burnt){ const {GEO,PI,mesh,shade,pick,CONC,BURNT,YEL,at,cy}=H, cols=burnt?BURNT:CONC, N=Math.round(turns*24), rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), L=[],P=[],K=[];
  for(let i=0;i<N;i++){ const t=(i+.5)/24*2*PI, yy=HTOP/TURNS*(i+.5)/24; const g=GEO(HRO-HRI,.5,2*PI*rm/24+.06); g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*rm,yy-.25,HZ+Math.sin(t)*rm); L.push([g,shade(pick(cols),.12)]);
    if(burnt&&i>N-4) continue; const p=GEO(.34,1.1,2*PI*HRO/24+.04); p.rotateX(-sl); p.rotateY(-t); p.translate(HX+Math.cos(t)*(HRO-.17),yy+.55,HZ+Math.sin(t)*(HRO-.17)); P.push([p,shade(pick(cols),.15)]);
    if(!burnt){ const k=GEO(.36,.22,2*PI*HRO/24+.04); k.rotateX(-sl); k.rotateY(-t); k.translate(HX+Math.cos(t)*(HRO-.17),yy+1.2,HZ+Math.sin(t)*(HRO-.17)); K.push([k,i%2?[30,28,26]:YEL]); } }
  mesh(L); mesh(P); if(K.length) mesh(K); const top=HTOP*turns/TURNS, C=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, h=Math.min(HTOP,top+.5); C.push([at(cy(.32,.36,h,10),HX+Math.cos(t)*(HRO-.5),h/2,HZ+Math.sin(t)*(HRO-.5)),shade(pick(cols),.1)]); } mesh(C); H.add(cy(HRO+.3,HRO+.3,.4,24),H.m.slab,HX,.2,HZ); }

// burnt-out carrier hulk
function burntApc(H,x,z){ const {group,extrude,add,at,cy,GEO,PI,m,mesh,bb}=H, g=group(x,0,z); g.rotation.y=.12; extrude([[-3.9,.5],[3.3,.5],[4.2,1.2],[3.6,1.75],[-3.2,2.0],[-3.95,1.55]],2.7,m.rub,0,g,.05); const L=[]; [-2.75,-1.15,.95,2.55].forEach(wx=>[-1,1].forEach(s=>L.push([at(cy(.5,.5,.3,10),wx,.5,s*1.45,PI/2),[22,20,18]]))); add(H.merge(L),m.any,0,0,0,g); add(cy(.82,.95,.5,12),m.rub,.6,2.0,.2,g).rotation.z=.4; }
}
