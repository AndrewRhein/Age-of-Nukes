// Iranian mining camp (ir-mine), 2 × 2 tiles: the same plan as `mine`. Kept: the tall steel headframe over the shaft with two winding wheels and an
// inclined back leg, the running skips and ropes, the winder house, the ore bin with its covered conveyor to the heap, the stacked camp cabins, the haul truck.
// Iranian: a turquoise mine in the red hills. The winder house is a red-earth fort with leaning walls, stepped merlons, two brick domes and a tall
// tiled portal with the board معدن (mine); the headframe has cream columns and turquoise braces over a brick base with deep pointed arches, the ore
// bin is a travertine box with a belt of star tile, the camp is a stepped red-earth hill house with timber balconies, the heap glitters with raw turquoise.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX=2, HZ=0, HW=3, HT=36;                        // headframe: centre over the shaft, half width, sheave deck height
const SR=2.8, SY=HT+SR+.9, SZ=[-1.5,1.5], SX=HX-.4;   // winding wheels: radius, axle height, the two wheel planes, axle x
const BLX=-8.4;                                       // where the back legs reach the ground
const WX0=-17.5, WX1=-10, WZ0=-7, WZ1=7, WE=10.5, WR=11.6;   // winder house: box, top of the rope slot, top of the stone wall
const OX0=HX+HW, OX1=HX+HW+4.2, OZ0=HZ-2.6, OZ1=HZ+2.6, OY0=12, OY1=21;   // ore bin house on the sunny side of the headframe
const PX=13.6, PZ=-11.4, PR=5.2, PH=6.4;              // ore heap
const CA=[OX1-.2,17.2,HZ-1.2], CB=[PX,PH+3.4,PZ];      // conveyor gallery from the bin house to over the heap
const KX0=-12.4, KX1=-2.4, KZ0=8.6, KZ1=14.6, KH=3.1;  // camp cabins, two storeys of modular units
const ST=[[232,214,176],[222,202,162],[238,222,188]], BR=[[34,164,150],[24,146,134],[48,180,164]], W=[238,226,196], DK=[52,60,66], LT=[255,226,160], WH=[222,160,38];
const ORE=[[150,104,74],[132,90,66],[168,120,84],[40,176,162],[118,80,60],[62,196,178],[144,98,70],[176,132,92]], SOOT=[[78,82,84],[64,66,68],[92,96,98],[104,106,106]];   // red desert sandstone with green copper ore

// headframe tower: four box columns, girts and X bracing per panel, landings. upto cuts it part way, cols tints it
const tower=(H,{upto=HT,cols=ST,brace=1}={})=>{ const {bb,bg,shade,pick,mesh}=H, L=[], c=()=>shade(pick(cols),.18), d=()=>shade(pick(cols===ST?BR:cols),.18), T=Math.min(upto,HT);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{ bb(L,HX+i*HW-.36,HX+i*HW+.36,0,T,HZ+j*HW-.36,HZ+j*HW+.36,c()); bb(L,HX+i*HW-.7,HX+i*HW+.7,0,.5,HZ+j*HW-.7,HZ+j*HW+.7,[196,190,176]); });
  for(let y=6;y<=T+.01;y+=6){ [[HZ-HW,HZ+HW]].forEach(([a,b])=>{ [a,b].forEach(z=>bb(L,HX-HW,HX+HW,y-.4,y,z-.22,z+.22,c())); [HX-HW,HX+HW].forEach(x=>bb(L,x-.22,x+.22,y-.4,y,a,b,c())); }); }
  if(brace) for(let y=0;y+6<=T+.01;y+=6){ const a=y+.3,b=y+5.7; [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([HX-HW,a,z],[HX+HW,b,z],.15,.15,4),d()],[bg([HX-HW,b,z],[HX+HW,a,z],.15,.15,4),d()]); }); [HX-HW,HX+HW].forEach(x=>{ L.push([bg([x,a,HZ-HW],[x,b,HZ+HW],.15,.15,4),d()],[bg([x,b,HZ-HW],[x,a,HZ+HW],.15,.15,4),d()]); }); }
  mesh(L); };
// winding wheel: rim of plates, spokes, hub. Normal nv picks its plane (default the x-y plane, axle along z)
const wheel=(H,x,y,z,r,{q=WH,spokes=10,nv=[0,0,1],av=[0,1,0],name=null}={})=>{ const {THREE,at,cy,GEO,bg,shade,mesh,PI}=H, L=[], n=28, N=new THREE.Vector3(...nv).normalize(), A=new THREE.Vector3(...av).normalize(), B=new THREE.Vector3().crossVectors(A,N).normalize(), C=new THREE.Vector3(x,y,z);
  const P=(t,k)=>C.clone().addScaledVector(A,Math.cos(t)*k).addScaledVector(B,Math.sin(t)*k), put=(g,t,k)=>{ const rad=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)), tan=new THREE.Vector3().crossVectors(rad,N); g.applyMatrix4(new THREE.Matrix4().makeBasis(tan,rad,N)); const p=P(t,k); g.translate(p.x,p.y,p.z); return g; };
  for(let i=0;i<n;i++){ const t=i/n*2*PI; L.push([put(GEO(2*r*Math.tan(PI/n)+.02,.32,.5),t,r),shade(q,.12)],[put(GEO(2*r*Math.tan(PI/n),.16,.62),t,r-.22),[40,42,44]]); }
  for(let i=0;i<spokes;i++){ const t=i/spokes*2*PI; L.push([bg(P(t,.4).toArray(),P(t,r-.3).toArray(),.09,.09,4),shade(q,.1)]); }
  const h=cy(.5,.5,.8,12).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z), k=cy(.2,.2,1.4,8).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z); L.push([h,[60,64,66]],[k,[150,156,160]]); if(name){ const g=H.group(x,y,z); g.name=name; H.add(H.merge(L),H.m.any,-x,-y,-z,g); } else mesh(L); };

const wnd={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, col={x0:HX-HW-.4,x1:HX+HW+.4,z0:HZ-HW-.4,z1:HZ+HW+.4}, ohb={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1}, CE=6.2;
const RF={ w:{kind:'flat',...wnd,y:WR,over:.35,p:.8,bh:.36,t:1.8}, c:{kind:'flat',...col,y:CE,over:.3,p:.6,bh:.3,t:1.5}, b:{kind:'flat',...ohb,y:OY1,over:.25,p:.45,band:0,t:1.3} };
const AX=[[-4.85,3.0],[4.85,3.0]], AZ=[[-15.5,3.4],[-12.1,3.4]], AW=2.3, AH=5.4, PM=(WX0+WX1)/2, PW=7.7, PHH=16.6, PD=1.25, DM=[[-13.75,-3.6,2.5],[-13.75,2.4,2.5]];   // arched windows: +X wall, +Z wall
const kit=H=>{ const P=C0(H), C=IR({...H,PRIMER:P}), {flip}=C, {face,m,mesh,bb,block,shade,pick}=H, FX=face('x',WX1), FZ=face('z',WZ1), CX=face('x',col.x1), CZ=face('z',col.z1);
  RF.w.cols=C.REDMUD; RF.b.cols=C.TRAV;
  const slot=[HZ-2.6,HZ+2.6,WE-2.4,WE-.6], hx=()=>[slot,...C.archholes(AX,AW,AH)];
  // winder house in red earth on a deeper base, up to h. The front is the tiled portal
  const winder=(h=WR,{back=1,raw=0}={})=>{ const o=raw?{cols:C.RAW}:{}; [[FX,WZ0,WZ1,hx()],...(back?[[flip(face('x',WX0)),WZ0,WZ1,[]],[flip(face('z',WZ0)),WX0,WX1,[]]]:[])].forEach(([F,a,e,holes])=>{ C.wall(F,a,e,.02,1.7,'base',{k:.8,holes}); if(h>1.8) C.wall(F,a,e,1.7,h,raw?'buff':'redmud',{...o,holes}); }); };
  const portal=(o={})=>C.iwan(FZ,PM,PW,PHH,{d:PD,bk:1,yb:WR+.8,b:.85,aw:3.9,ah:9.2,kind:'redmud',...o});
  const domes=(o={})=>DM.forEach(([x,z,r])=>C.dome(x,z,WR+(o.part?0:.15),r,{h:3.1,drum:.9,cols:'brick',eye:o.part?0:1,wins:0,tile:0,...o}));
  // brick base over the shaft: a deep pointed arch on each side
  const collar=(h=CE,{raw=0}={})=>{ const o=raw?{cols:C.RAW,k:.8}:{k:.8},a=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{fill:'dark'},A=[[HZ,.02]],B=[[HX,.02]],hA=h>5.9?C.archholes(A,4.0,5.2):[[HZ-2,HZ+2,0,9]],hB=h>5.9?C.archholes(B,4.0,5.2):[[HX-2,HX+2,0,9]]; C.wall(CX,col.z0,col.z1,.02,h,'buff',{...o,holes:hA}); C.wall(CZ,col.x0,col.x1,.02,h,'buff',{...o,holes:hB}); C.wall(flip(face('x',col.x0)),col.z0,col.z1,.02,h,'buff',o); C.wall(flip(face('z',col.z0)),col.x0,col.x1,.02,h,'buff',o); if(h>5.9){ C.archwins(CX,A,4.0,5.2,{...a,sill:0,rw:.42}); C.archwins(CZ,B,4.0,5.2,{...a,sill:0,rw:.42}); } };
  // one room of the hill house: earth walls with pointed windows, a flat straw roof on timber
  const cabin=(x0,x1,z0,z1,y0,FZ,FX,gl=1)=>{ const L=[],n=Math.max(2,Math.round((x1-x0)/2.3)),P=C.spread(x0+.4,x1-.4,n).map(s=>[s,y0+.75]),o=gl?{warm:.5}:{glass:0,tile:0,cols:C.RAW,ring:C.RAW}; block(x0+.02,x1-.02,z0+.02,z1-.02,y0,y0+KH-.14,m.black); C.archwins(FZ,P,1.05,1.75,{...o,sill:.2}); C.wall(FZ,x0,x1,y0+.02,y0+KH-.3,gl?'redmud':'buff',{k:.7,holes:C.archholes(P,1.05,1.75),...(gl?{}:{cols:C.RAW})}); C.wall(FX,z0,z1,y0+.02,y0+KH-.3,gl?'redmud':'buff',{k:.7,...(gl?{}:{cols:C.RAW})}); for(let x=x0+.4;x<x1;x+=.8) bb(L,x-.09,x+.09,y0+KH-.5,y0+KH-.3,z1-.1,z1+.42,C.WALNUT[0]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,x0-.18+(x1-x0+.36)*i/5+.01,x0-.18+(x1-x0+.36)*(i+1)/5-.01,y0+KH-.32,y0+KH,z0-.18+(z1-z0+.36)*j/2+.01,z0-.18+(z1-z0+.36)*(j+1)/2-.01,shade(pick(C.STRAW),.08)); mesh(L); };
  return {C,P,flip,FX,FZ,CX,CZ,winder,portal,domes,collar,cabin,slot}; };
const C0=()=>[[196,166,116],[184,152,104],[208,180,130]];

registerBuilding({ id:'ir-mine', name:'Iranian Mining Camp', role:'Hoists ore from a deep shaft · 2 × 2 tiles', dist:96, ty:14, seed:83,
// in the game the winder runs: one skip rises in the headframe while the other drops, and the two winding wheels turn
// against each other with the ropes, then the winder reverses. The skips stay between the 24 m landing and the deck.
anim:{ frames:16, fps:6, run(root,t){ const d=2.3*(1-Math.cos(2*Math.PI*t))/2, a=d/SR;
  root.getObjectByName('skip0').position.y=d; root.getObjectByName('skip1').position.y=-d;
  root.getObjectByName('sheave0').rotation.z=a; root.getObjectByName('sheave1').rotation.z=-a; } },

build(H){
  const K=kit(H), {C,FX,FZ,CX,CZ}=K, {THREE,add,frustum,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,GEO,block,lattice,pipe,YEL,RED,drum,wheels,place,tufts}=H;

  // ---------- headframe: steel tower over the shaft, back legs to the winder side, sheave deck and wheels ----------
  tower(H);
  { const L=[],c=()=>shade(pick(ST),.18);
    // back legs: two raking struts with ties, the shape every headframe is known by
    [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[196,190,176]); for(let t=.2;t<.95;t+=.25){ const p=[BLX+(HX-HW-BLX)*t,(HT-1)*t,z]; L.push([bg(p,[HX-HW,p[1],z],.15,.15,4),shade(pick(BR),.1)]); } });
    for(let t=.15;t<.95;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); if(t<.8) L.push([bg([x,y,HZ-HW],[BLX+(HX-HW-BLX)*(t+.2),(HT-1)*(t+.2),HZ+HW],.13,.13,4),shade(pick(BR),.1)]); }
    // sheave deck: grating, rails, bearing pedestals, the two wheels and a sheave crane beam
    bb(L,HX-HW-.6,HX+HW+.6,HT,HT+.35,HZ-HW-.6,HZ+HW+.6,[96,104,110]); for(let i=0;i<14;i++) bb(L,HX-HW-.5+i*.5,HX-HW-.3+i*.5,HT+.35,HT+.42,HZ-HW-.5,HZ+HW+.5,[60,66,70]);
    const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),YEL]); } } };
    const e=HW+.55; rail([[HX-e,HZ-e],[HX+e,HZ-e],[HX+e,HZ+e],[HX-e,HZ+e],[HX-e,HZ-e]],HT+.35);
    SZ.forEach(z=>{ [-1,1].forEach(s=>bb(L,SX-.7,SX+.7,HT+.35,SY-.3,HZ+z+s*.55-.2,HZ+z+s*.55+.2,[214,170,46])); bb(L,SX-1.1,SX+1.1,HT+.35,HT+.9,HZ+z-.9,HZ+z+.9,DK); });
    [HZ-2.9,HZ+2.9].forEach(z=>bb(L,HX-.2,HX+.2,HT+.35,SY+SR+1.2,z-.2,z+.2,c())); bb(L,HX-.3,HX+.3,SY+SR+1.2,SY+SR+1.7,HZ-3.1,HZ+3.1,WH);
    // ropes: from the top of each wheel to the winder house, from the far side straight down the shaft
    SZ.forEach(z=>{ L.push([bg([SX-SR*.92,SY+SR*.38,HZ+z],[WX1+.3,WE-1.6,HZ+z*.9],.07,.07,4),[34,34,36]],[bg([SX+SR-.1,SY,HZ+z],[SX+SR-.1,HT+.4,HZ+z],.07,.07,4),[34,34,36]]); });
    // ladder up the sunny corner, landings every twelve metres
    for(let y=.6;y<HT;y+=.5) bb(L,HX+HW+.4,HX+HW+.48,y,y+.07,HZ+HW-1.5,HZ+HW-.8,DK); [-1.5,-.8].forEach(o=>bb(L,HX+HW+.4,HX+HW+.5,.3,HT+.4,HZ+HW+o-.04,HZ+HW+o+.04,DK));
    [12,24].forEach(y=>{ bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110]); });
    // skip in the shaft, half way up
    // (each skip is its own group so the anim can run them up and down the shaft)
    [[25,28.6,HZ-2.3,HZ-.7,[214,170,46]],[26.5,30,HZ+.7,HZ+2.3,[200,154,40]]].forEach(([y0,y1,z0,z1,q],i)=>{ const K=[],g=H.group(0,0,0); g.name='skip'+i; bb(K,SX+SR-.9,SX+SR+.7,y0,y1,z0,z1,q); add(H.merge(K),m.any,0,0,0,g); });
    mesh(L);
    SZ.forEach((z,i)=>wheel(H,SX,SY,HZ+z,SR,{name:'sheave'+i}));
    // team bands: a girt band high on the tower, warning lights on the crane beam
    trim(face('x',HX+HW+.36),HZ-HW,HZ+HW,HT-3,.2); trim(face('z',HZ+HW+.36),HX-HW,HX+HW,HT-3,.2);
    [HZ-3.1,HZ+3.1].forEach(z=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,SY+SR+1.95,z)); }


  // ---------- brick base over the shaft mouth: pointed arches, cage door, rail track out to the yard ----------
  { const L=[],Q=[],x1=col.x1; block(col.x0+.05,x1-.02,col.z0+.05,col.z1-.02,0,CE,m.black); K.collar(); C.flatroof(RF.c);
    shutter(CX,HZ-1.7,HZ+1.7,.1,3.4,C.TURQ[1]); hazard(CX,HZ-2.5,HZ-2.05,0,3.4,.1,.5,1); hazard(CX,HZ+2.05,HZ+2.5,0,3.4,.1,.5,1);
    for(let i=0;i<8;i++) CZ.bb(L,HX-1.4+i*.36,HX-1.24+i*.36,.1,3.0+Math.sin((i+.5)/8*PI)*1.2,.1,.24,C.TURQ[1]);
    [-.5,.5].forEach(o=>bb(L,x1,x1+6.4,0,.18,HZ+o-.06,HZ+o+.06,[110,114,116])); for(let i=0;i<9;i++) bb(L,x1+.2+i*.7,x1+.5+i*.7,0,.08,HZ-.8,HZ+.8,[150,136,112]); bb(L,x1+2.6,x1+4.6,.4,1.6,HZ-.75,HZ+.75,[214,170,46]); bb(L,x1+2.7,x1+4.5,1.6,1.9,HZ-.65,HZ+.65,ORE[0]); [x1+3.0,x1+4.2].forEach(x=>[-1,1].forEach(s=>L.push([at(cy(.3,.3,.12,10),x,.32,HZ+s*.5,PI/2),[40,42,44]])));
    [[CX,HZ+3,3.6],[CZ,HX-2.9,3.6]].forEach(([F,s,yy])=>{ F.bb(L,s-.35,s+.35,yy,yy+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,yy-.12,yy,.12,.84,LT); }); mesh(L); mesh(Q,m.sign); }

  // ---------- ore bin house on the headframe: travertine with a belt of star tile and a pointed window row, hopper and chute below ----------
  { const F1=face('x',OX1),F2=face('z',OZ1),L=[],WN=C.spread(OZ0+.4,OZ1-.4,3).map(s=>[s,OY1-3.9]); C.box(ohb,OY0,OY1,'trav',{k:.8,core:m.black,hx:C.archholes(WN,1.1,2.3)}); C.archwins(F1,WN,1.1,2.3,{warm:.4}); [[F1,OZ0,OZ1],[F2,OX0,OX1]].forEach(([F,a,b])=>C.frieze(F,a,b,OY0+3.2,{h:2.3,d:.22,pat:'star',size:2.3})); C.flatroof({...RF.b,p:.3}); C.merlons(ohb,OY1+.3,{g:.22,w:1.15,h:.85,cols:C.TRAV}); C.evapcoolers((OX0+OX1)/2,HZ,OY1+.3,{n:1,k:1.25});
    frustum([[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],OY0-.4,OY0,m.dark);
    frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0-.4,m.plateG);
    [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1)); L.push([bg([x,.5,z],[OX0,OY0-.6,z],.12,.12,4),ST[1]]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,C.BETON[1]); }); bb(L,OX0+1.6,OX1-1.4,OY0-6,OY0-4,HZ-.5,HZ+.5,C.TURQ[1]);
    mesh(L); C.teamline(F1,OZ0,OZ1,OY0+.95,{h:.5,d:.14}); C.teamline(F2,OX0,OX1,OY0+.95,{h:.5,d:.14}); }

  // ---------- inclined conveyor gallery from the bin house out over the ore heap ----------
  { const L=[],A=V(...CA),B=V(...CB),d=B.clone().sub(A),len=d.length(),u=d.clone().normalize(),s=V(-u.z,0,u.x).normalize(),up=new THREE.Vector3().crossVectors(s,u).normalize(), P=(t,a,b)=>A.clone().addScaledVector(u,t).addScaledVector(s,a).addScaledVector(up,b).toArray();
    lattice(L,CA,CB,up.toArray(),s.toArray(),.75,ST[0],.1);
    // roof hood of small sheets and a belt with ore on it
    const n=Math.round(len/1.3); for(let i=0;i<n;i++){ [-1,1].forEach(k=>{ const p=P((i+.5)*len/n,k*.55,1.25), R=new THREE.Matrix4().makeRotationAxis(u,k*.42); const G=GEO(1.24,.12,1.15).applyMatrix4(new THREE.Matrix4().makeBasis(u,up,s)).applyMatrix4(R).translate(...p); L.push([G,shade(i%4===1?C.TURQ[0]:pick(C.TRAV),.14)]); }); }
    for(let i=0;i<n*2;i++){ const p=P((i+.5)*len/(2*n),-.1,.85); L.push([at(GEO(.5,.28,.42),...p,i*.7,i*1.3,i*.5),shade(pick(ORE),.3)]); }
    for(let i=0;i<=n;i++){ const p=P(i*len/n,.85,1.05),q=P(i*len/n,.85,.45); L.push([bg(q,p,.04,.04,4),YEL]); } L.push([bg(P(0,.85,1.05),P(len,.85,1.05),.05,.05,4),YEL]);
    // trestle under the lower third, head pulley and discharge hood over the heap
    const T=P(len*.62,0,-.8); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>{ L.push([bg([T[0]+a,0,T[2]+b],[T[0]+a*.5,T[1],T[2]+b*.5],.18,.18,4),shade(ST[0],.1)]); bb(L,T[0]+a-.5,T[0]+a+.5,0,.4,T[2]+b-.5,T[2]+b+.5,[196,190,176]); }); for(let y=3;y<T[1];y+=3) L.push([bg([T[0]-1,y,T[2]-1],[T[0]+1,y,T[2]+1],.08,.08,4),ST[1]],[bg([T[0]+1,y,T[2]-1],[T[0]-1,y,T[2]+1],.08,.08,4),ST[1]]);
    bb(L,PX-1.2,PX+1.2,PH+2.2,PH+4.6,PZ-1.2,PZ+1.2,C.TURQ[1]); L.push([at(cy(.5,.5,1.8,10),PX,PH+3.4,PZ,PI/2,Math.atan2(u.x,u.z),0),[60,64,66]]); mesh(L); }

  // ---------- ore heap: a cone of broken rock under the gallery ----------
  { const L=[]; add(new THREE.ConeGeometry(PR,PH,18),m.rub,PX,PH/2,PZ).scale.set(1,1,1); for(let i=0;i<420;i++){ const a=i*2.399,r=PR*Math.sqrt((i+.5)/420),y=PH*(1-r/PR); L.push([at(GEO(.55+(i%5)*.12,.35+(i%3)*.12,.5+(i%4)*.1),PX+Math.cos(a)*r,Math.max(.15,y-.1),PZ+Math.sin(a)*r,i*.7,i*1.1,i*.3),shade(pick(ORE),.35)]); } mesh(L); }


  // ---------- winder house: red earth fort, tiled portal with the board, tall pointed windows, rope slot, two brick domes ----------
  { const L=[],Q=[]; block(WX0+.01,WX1-.02,WZ0+.01,WZ1-.02,0,WR,m.black); K.winder(); C.archwins(FX,AX,AW,AH,{ny:4,rw:.42,warm:.3}); [[FX,WZ0,WZ1]].forEach(([F,a,b])=>C.frieze(F,a,b,WR-.95,{h:.95,d:.25,size:.95}));
    FX.bx(...K.slot,0,.06,m.black); FX.bb(L,HZ-3,HZ+3,WE-.6,WE-.28,0,1.0,W); [-1,1].forEach(s=>FX.bb(L,HZ+s*2.75-.17,HZ+s*2.75+.17,WE-2.6,WE-.5,0,.6,W)); FX.bb(L,HZ-2.9,HZ+2.9,WE-2.7,WE-2.4,0,.5,W);
    K.portal({merlons:1}); C.hsign(face('z',WZ1+PD+.1),PM,12.75,'معدن',{size:1.55,pad:.42}); [[FX,HZ,WE-3.4]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
    mesh(L); mesh(Q,m.sign); const y=C.flatroof(RF.w).top; C.merlons({...wnd},WR+.8,{g:.35,w:1.45,h:1.1,cols:C.REDMUD}); K.domes(); C.evapcoolers(WX1-1.3,5.6,y,{n:1,k:1.15}); }

  // ---------- camp: a stepped hill house of red earth in two storeys with an outside stair and a timber balcony ----------
  { const L=[],Q=[]; K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1)); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1)); K.cabin(KX0,KX1-2.4,KZ0+1.4,KZ1-1.6,KH,face('z',KZ1-1.6),face('x',KX1-2.4));
    for(let i=0;i<10;i++) bb(L,KX1+.1,KX1+1.5,i*.31,i*.31+.14,KZ1-(i+1)*.42,KZ1-i*.42+.05,[150,156,160]); L.push([bg([KX1+1.55,0,KZ1],[KX1+1.55,KH,KZ1-4.2],.07,.07,4),DK],[bg([KX1+1.55,1.1,KZ1],[KX1+1.55,KH+1.1,KZ1-4.2],.05,.05,4),YEL]); bb(L,KX1,KX1+1.6,KH-.15,KH+.05,KZ1-5.6,KZ1-4.2,C.WALNUT[0]);  [[KX1-.1,KZ0+1.4,KX1-.1,KZ1-1.6]].forEach(([a,b,c,d])=>{ [.55,1.1].forEach(h=>L.push([bg([a,KH+h,b],[c,KH+h,d],.05,.05,4),YEL])); for(let z=b;z<=d+.01;z+=1.2) L.push([bg([a,KH,z],[a,KH+1.1,z],.05,.05,4),YEL]); });
    C.doors(face('z',KZ1),KX0+1.6,1.2,2.3); C.skydome(KX0+2.2,KZ0+2.9,KH*2,1.15,{cols:'brick'}); C.skydome(KX0+5.0,KZ0+2.9,KH*2,1.15,{cols:'brick'}); C.carpet(face('x',KX1),KZ1-1.4,1.55,1.5,2.3,{seed:1}); C.talar(face('z',KZ1-1.6),KX0+.2,KX1-2.6,KH+.05,2.7,{n:4,d:1.35,floor:0,roof:1});
    [KX0+5,KX1-1.4].forEach(x=>{ bb(L,x-.4,x+.4,KH*.6+.75,KH*.6+1.0,KZ1,KZ1+.9,DK); bb(Q,x-.32,x+.32,KH*.6+.63,KH*.6+.75,KZ1+.12,KZ1+.84,LT); }); mesh(L); mesh(Q,m.sign); C.teamline(face('z',KZ1),KX0,KX1,.42,{h:.32,d:.14}); }

  // ---------- yard: mine ventilation fan with its flared stack, transformer, haul truck, loader, drums ----------
  { const L=[]; const fx=-5.6,fz=-12.2; bb(L,fx-2.6,fx+2.6,0,.4,fz-2.4,fz+2.4,C.BETON[1]); L.push([at(cy(1.5,1.5,3.6,16),fx-.4,2.0,fz,0,0,PI/2),[176,182,186]],[at(cy(1.0,1.0,1.2,12),fx-2.7,2.0,fz,0,0,PI/2),C.TURQ[1]]);
    for(let i=0;i<6;i++){ const r0=1.5+i*.32,r1=1.5+(i+1)*.32; L.push([at(new THREE.CylinderGeometry(r1,r0,1.3,18,1,true),fx+1.8,1.6+i*1.32+.65,fz),shade(i%2?C.TURQ[0]:C.TRAV[0],.08)]); } add(cy(3.3,3.3,.3,18),m.dark,fx+1.8,9.6,fz); add(new THREE.CylinderGeometry(3.2,1.45,7.8,18),m.black,fx+1.8,5.5,fz);
    bb(L,fx+.6,fx+3,0,2.6,fz-1.2,fz+1.2,[176,182,186]);
    // transformer and switch cabinet by the winder house
    bb(L,-16.4,-12.4,0,.4,-12.2,-9.2,C.BETON[1]); bb(L,-15.8,-13.4,.4,3,-11.8,-9.6,C.CONCS[1]); for(let i=0;i<5;i++) bb(L,-13.4,-13.1,.8,2.6,-11.6+i*.45,-11.4+i*.45,C.TURQ[1]); [-15.2,-14.4,-13.6].forEach(x=>L.push([at(cy(.14,.18,1.2,8),x,3.6,-10.7),[200,190,170]])); bb(L,-12.2,-10.6,.4,2.6,-11.8,-10.2,[176,182,184]);
    drum(L,10.6,3.4,C.TURQ[1]); drum(L,11.8,3.9,RED); drum(L,10.9,4.8,[196,176,136]); mesh(L); }
  // haul truck with a load of ore, headed out of the yard
  { const T=[],Y=[226,168,40],Y2=[200,146,32],BK=[30,30,30]; bb(T,-4.4,3.4,1.5,2.3,-1.6,1.6,[60,62,64]); bb(T,1.8,4.2,2.3,3.4,-2.2,2.2,Y2); bb(T,2.2,4.0,3.4,5.0,-2.2,-.6,Y); bb(T,2.3,3.9,3.9,4.8,-2.25,-.7,[92,148,162]); bb(T,4.0,4.3,2.4,3.3,-1.8,1.8,[54,56,58]);
    bb(T,-4.8,2.2,2.3,2.7,-2.5,2.5,Y2); [-1,1].forEach(k=>bb(T,-4.8,2.2,2.7,4.4,k*2.5-.2,k*2.5+.2,Y)); bb(T,1.8,2.3,2.7,4.4,-2.6,2.6,Y); bb(T,1.8,2.6,4.4,5.4,-2.7,2.7,Y2); for(let i=0;i<5;i++) bb(T,-4.6+i*1.4,-4.4+i*1.4,2.4,4.4,-2.8,2.8,Y2); bb(T,-4.9,-4.5,2.4,3.4,-2.6,2.6,Y2);
    for(let i=0;i<60;i++) T.push([at(GEO(.55,.4,.5),-4.2+(i%10)*.65,4.3+((i*7)%5)*.12,-2.1+((i*3)%7)*.66,i,i*2,i*3),shade(pick(ORE),.3)]);
    [[2.6,1.15,.9],[-2.8,1.15,1.6]].forEach(([x,r,o])=>[-1,1].forEach(s=>{ T.push([at(cy(r,r,o*.9,16),x,r,s*(1.7+o*.4),PI/2),BK],[at(cy(r*.5,r*.5,o*.9+.06,12),x,r,s*(1.7+o*.4),PI/2),[200,160,50]]); }));
    bb(T,4.1,4.25,2.9,3.2,-1.4,1.4,[255,240,200]); place(T,9.8,10.6,-.18,1.0); }
  // small wheel loader working the heap
  { const P=[],Y=[226,168,40],BK=[30,30,30]; bb(P,-2.4,1.4,.9,2.0,-1.0,1.0,Y); bb(P,-2.2,-.8,2.0,2.4,-.9,.9,[52,58,62]); bb(P,-.9,.8,2.0,3.6,-.85,.85,[92,148,162]); bb(P,-1.1,1.0,3.6,3.85,-1.0,1.0,Y); wheels(P,[[-1.6,-1.1],[-1.6,1.1],[1.0,-1.1],[1.0,1.1]],.85,.55); [-.7,.7].forEach(o=>P.push([bg([1.0,2.0,o],[3.3,1.2,o],.18,.16,4),Y])); bb(P,3.1,3.5,.2,1.9,-1.3,1.3,[90,88,84]); bb(P,3.5,4.4,.2,.4,-1.3,1.3,[90,88,84]); place(P,7.2,-13.2,0,1.1); }
  tufts([[-17.8,9.6],[-.6,14.6],[16.8,4],[18.2,-6],[-8,-15.6]]);
},
// 1: shaft collar poured, first headframe columns, back-leg footings, winder house slab with concrete posts and the first brick courses, rope reel on site
build1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,siteboard,mesh,bb,at,cy,shade,pick,YEL,PI,add}=H, L=[];
  block(col.x0-.6,col.x1+.6,col.z0-.6,col.z1+.6,0,.6,m.slab); add(cy(2.2,2.2,.3,20),m.black,HX,.5,HZ); K.collar(1.6,{raw:1}); [[col.x0,col.x1,col.z1-.4,col.z1],[col.x0,col.x1,col.z0,col.z0+.4],[col.x0,col.x0+.4,col.z0,col.z1]].forEach(([a,b,c,d])=>block(a+.02,b-.02,c+.02,d-.02,.5,1.5,m.slab)); tower(H,{upto:4.6,brace:0});
  [HZ-HW,HZ+HW].forEach(z=>bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1])); block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); C.cframe({x0:WX0+.4,x1:WX1-.4,z0:WZ0+.4,z1:WZ1-.4},[WR],{y0:.5,nx:2,nz:4,upto:.34}); C.wall(FX,0,WZ1,.02,1.7,'base',{k:.8}); [[-17.6,-15.7],[-11.8,-9.9]].forEach(([a,b])=>{ block(a+.05,b-.05,WZ1-.9,WZ1+PD-.05,0,3.1,m.black); C.wall(face('z',WZ1+PD),a,b,.02,3.2,'buff',{cols:C.RAW,k:.8}); C.wall(face('x',b),WZ1-.9,WZ1+PD,.02,3.2,'buff',{cols:C.RAW,k:.8}); }); block(WX1-.4,WX1-.02,.05,WZ1-.05,.4,1.65,m.slab);
  { const [x,z]=[9.6,8.6]; L.push([at(cy(1.8,1.8,.24,20),x,1.8,z-1.1,PI/2),[190,150,98]],[at(cy(1.8,1.8,.24,20),x,1.8,z+1.1,PI/2),[190,150,98]],[at(cy(1.25,1.25,2.0,16),x,1.8,z,PI/2),[40,40,42]]); bb(L,x-1.2,x+1.2,0,.3,z-1.4,z+1.4,[96,80,64]); }
  for(let i=0;i<8;i++) bb(L,8,14.6,(i>>1)*.42,(i>>1)*.42+.36,2.6+(i%2)*.7,3.0+(i%2)*.7,shade(pick(ST),.2)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) if(k<2||i<3) bb(L,-8.4+i*1.25,-7.25+i*1.25,k*.62+.02,k*.62+.6,4.8+j*1.1,5.8+j*1.1,shade(pick(k===2?C.TURQ:C.RAW),.12));
  [[col.x1+1,col.z1+1],[col.x0-1,col.z1+1]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); K.cabin(KX0,KX1,KZ1-2.9,KZ1,0,face('z',KZ1),face('x',KX1),0); siteboard(12.6,12.6,0);
},

// 2: headframe two thirds up with the back legs climbing to meet it, raw brick between concrete posts on the winder house, its portal in brick, bin house steel, both lower cabins
build2(H){
  const K=kit(H), {C,FX,FZ,P}=K, {m,block,face,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick}=H;
  block(col.x0-.6,col.x1+.6,col.z0-.6,col.z1+.6,0,.6,m.slab); tower(H,{upto:24}); K.collar(3.4,{raw:1}); [[col.x0,col.x1,col.z1-.4,col.z1],[col.x0,col.x1,col.z0,col.z0+.4],[col.x0,col.x0+.4,col.z0,col.z1]].forEach(([a,b,c,d],i)=>{ if(i) block(a+.02,b-.02,c+.02,d-.02,.5,3.3,m.slab); else { block(a+.02,HX-2,c+.02,d-.02,.5,3.3,m.slab); block(HX+2,b-.02,c+.02,d-.02,.5,3.3,m.slab); } });
  const L=[],c=()=>shade(pick(ST),.18); [HZ-HW,HZ+HW].forEach(z=>{ const t=.55; L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*t,(HT-1)*t,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1]); }); for(let t=.15;t<.55;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); } [12,24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110])); mesh(L);
  steelframe(OX0,OX1,OZ0,OZ1,OY1,{nx:1,nz:1,floors:2,brace:0,cols:P}); block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); C.cframe({x0:WX0+.35,x1:WX1-.35,z0:WZ0+.35,z1:WZ1-.35},[5.8,WR-.3],{y0:.4,nx:2,nz:4,slabs:0,props:0}); { const B=[]; [5.8,WR-.3].forEach(y=>{ [WZ0+.35,WZ1-.35].forEach(z=>bb(B,WX0+.1,WX1-.1,y-.5,y,z-.25,z+.25,shade(C.BETON[0],.08))); [WX0+.35,WX1-.35].forEach(x=>bb(B,x-.25,x+.25,y-.5,y,WZ0+.1,WZ1-.1,shade(C.BETON[1],.08))); }); mesh(B); }
  K.winder(5.4,{raw:1}); block(WX1-.3,WX1-.03,WZ0+.05,-6.1,.4,5.3,m.dark); block(WX1-.3,WX1-.03,-3.6,3.6,.4,5.3,m.dark); block(WX1-.3,WX1-.03,6.1,WZ1-.05,.4,5.3,m.dark); K.portal({part:'frame'}); C.roofframe({...RF.w,ax:'z',part:.4,prop:3.6}); C.dome(...DM[0].slice(0,2),WR,DM[0][2],{h:3.1,drum:.9,cols:'brick',wins:0,tile:0,part:'frame',share:.3});
  scaffold(face('z',WZ1+PD),WX0-.1,WX1+.1,PHH*.72,.25); K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1),0); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1),0); siteboard(12.6,12.6,0);
},

// 3: headframe topped out with one wheel up and the other still on the ground, bin house clad, gallery steel without its belt, earth walls finished, domes half laid
build3(H){
  const K=kit(H), {C,FX,FZ,P}=K, {m,block,face,siteboard,scaffold,mesh,bb,bg,shade,pick,lattice,V,YEL,frustum}=H; tower(H); const L=[],c=()=>shade(pick(ST),.18);
  [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1]); }); for(let t=.15;t<.95;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); }
  bb(L,HX-HW-.6,HX+HW+.6,HT,HT+.35,HZ-HW-.6,HZ+HW+.6,[96,104,110]); [12,24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110]));
  SZ.forEach(z=>{ [-1,1].forEach(k=>bb(L,SX-.7,SX+.7,HT+.35,SY-.3,HZ+z+k*.55-.2,HZ+z+k*.55+.2,[214,170,46])); bb(L,SX-1.1,SX+1.1,HT+.35,HT+.9,HZ+z-.9,HZ+z+.9,DK); }); [HZ-2.9,HZ+2.9].forEach(z=>bb(L,HX-.2,HX+.2,HT+.35,SY+SR+1.2,z-.2,z+.2,c())); bb(L,HX-.3,HX+.3,SY+SR+1.2,SY+SR+1.7,HZ-3.1,HZ+3.1,WH);
  bb(L,9.4,13.8,0,.5,3.6,7.4,[150,116,74]); bb(L,9.6,13.6,.5,.8,3.8,7.2,[166,130,84]); mesh(L); wheel(H,SX,SY,HZ+SZ[0],SR); wheel(H,11.6,1.15,5.5,SR,{nv:[0,1,0],av:[1,0,0]});
  block(col.x0+.05,col.x1-.02,col.z0+.05,col.z1-.02,0,CE,m.black); K.collar(); C.flatroof({...RF.c,band:0});
  C.box(ohb,OY0,OY1-.02,'trav',{k:.8,core:m.black}); C.frieze(face('x',OX1),OZ0,OZ1,OY0+3.2,{h:2.3,d:.22,pat:'star',size:2.3}); frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0,m.plateG);
  { const G=[]; [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>bb(G,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1))); lattice(G,CA,[CA[0]+(CB[0]-CA[0])*.7,CA[1]+(CB[1]-CA[1])*.7,CA[2]+(CB[2]-CA[2])*.7],[0,1,0],[1,0,0],.75,P[0],.1); const A=V(...CA),B=V(...CB),T=A.clone().lerp(B,.62); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>G.push([bg([T.x+a,0,T.z+b],[T.x+a*.5,T.y-.8,T.z+b*.5],.18,.18,4),shade(ST[0],.1)])); mesh(G); }
  block(WX0+.01,WX1-.02,WZ0+.01,WZ1-.02,0,WR-.4,m.black); K.winder(); C.archwins(FX,AX,AW,AH,{glass:0,rw:.42}); K.portal({tiled:.5}); C.flatroof(RF.w); K.domes({part:'frame',share:.72}); scaffold(face('z',WZ1+PD),WX0-.1,WX1+.1,PHH-2,.25);
  K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1)); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1)); siteboard(12.6,12.6,0);
},

// hit hard: the headframe snapped at mid height and lies across the yard with its wheels, earth walls ragged round their arches, gallery down
destroyed1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,rubble,scorch,lattice,mesh,bb,bg,shade,pick,trim,add,THREE}=H, RS=C.soot(C.REDMUD), HEAP={cols:[...C.HEAP.slice(0,8),...RS]};
  scorch(-17,18,-16,15); tower(H,{upto:19.5,cols:SOOT}); const L=[],c=()=>shade(pick(SOOT),.18); [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*.5,(HT-1)*.5,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[130,124,112]); });
  const a=[HX+.5,19,HZ-1], b=[HX+4.4,2.6,-11.2]; lattice(L,a,b,[1,0,0],[0,.72,.69],HW*.92,SOOT[0],.34); bb(L,HX+1.4,HX+8.6,0,2.2,-14.2,-9.6,[74,76,78]); mesh(L); wheel(H,HX+5,3.1,-13.6,SR,{q:[160,120,44],nv:[.94,.34,0],av:[0,1,0]}); wheel(H,-3.6,.4,-6.8,SR,{q:[160,120,44],nv:[.2,1,.1],av:[1,0,0]});
  block(col.x0,col.x1,col.z0,col.z1,0,.6,m.deck); C.brokenwall(K.CX,col.z0,col.z1,s=>5.2-Math.abs(s)*.4,{holes:C.archholes([[HZ,.02]],4,4.6)}); C.brokenwall(K.CZ,col.x0,col.x1,s=>5.9-Math.abs(s-HX)*.35,{holes:C.archholes([[HX,.02]],4,4.6)}); C.archwins(K.CZ,[[HX,.02]],4,4.6,{glass:0,sill:0,burnt:1}); C.archwins(K.CX,[[HZ,.02]],4,4.6,{glass:0,sill:0,burnt:1});
  const G=[]; rubble(OX0,OX1+2.4,OZ0-1,OZ1+1,2.8,70,{ember:.1,cols:C.soot(C.TRAV)}); for(let i=0;i<6;i++) G.push([H.at(H.GEO(1.15,1.8,.14),OX1+1.0+(i%2)*.8,1.3,OZ0-.2+i*1.0,.3+i*.2,.4,.9-i*.15),shade(pick(i%2?C.soot(C.TRAV):C.TURQ),.2)]); G.push([bg([OX1+.8,3.4,HZ-1.4],[PX-1,1.2,PZ+3],.6,.6,4),[104,110,112]]); mesh(G);
  { const L2=[]; for(let i=0;i<300;i++){ const q=i*2.399,r=PR*Math.sqrt((i+.5)/300),y=PH*.85*(1-r/PR); L2.push([H.at(H.GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y-.1),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.8),.35)]); } mesh(L2); add(new THREE.ConeGeometry(PR,PH*.85,18),m.rub,PX,PH*.85/2,PZ); }
  // winder house: arches still read, roof slab hanging in pieces, one brick dome broken open
  const o={kind:'redmud',rough:.9}; block(WX0,WX1,WZ0,WZ1,0,.6,m.deck); K.portal({part:'broken',kind:'buff'}); C.sherds(WX0,WX1+2,WZ1+1,WZ1+2.6,30,{h:.5,k:1.2}); C.brokenwall(FX,WZ0,WZ1,s=>s>-2.4&&s<2.4?3.2:9.2-Math.abs(Math.abs(s)-4.8)*.4,{...o,holes:C.archholes(AX,AW,AH)}); C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>10.4,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>9.6,o); C.archwins(FX,AX,AW,AH,{glass:0,rw:.42,burnt:1});
  C.brokenroof({...RF.w,y:WR-3.4,over:-.4,keep:.5,drop:8}); C.dome(DM[0][0],DM[0][1],WR-3.4,2.5,{h:3.1,drum:2.4,cols:'brick',wins:0,tile:0,part:'broken'}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3,130,{ember:.1,...HEAP});
  block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); const kw={kind:'redmud',rough:.5}; C.brokenwall(face('z',KZ1),KX0,KX1,s=>s<-8?2.8:1.3,kw); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>2.2,kw); C.brokenwall(C.flip(face('x',KX0)),KZ0,KZ1,s=>2.9,kw); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.6,70,{ember:.08,cols:RS});
},

// low heap: headframe column stubs, one wheel flat on the ground, the ore heap spread out, red earth and brick rubble
destroyed2(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,at,GEO}=H, RS=C.soot(C.REDMUD), HEAP={cols:[...C.HEAP.slice(0,8),...RS]};
  scorch(-17,18,-16,15); tower(H,{upto:3.6,cols:SOOT,brace:0});
  const L=[]; L.push([bg([HX+3,1.0,HZ-3],[HX+5,2.0,-13.6],.42,.42,6),SOOT[1]],[bg([HX-3,.8,HZ-3],[HX+1.6,1.6,-13.4],.42,.42,6),SOOT[0]]); [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+3,3.2,z],.42,.42,6),SOOT[2]]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[130,124,112]); });
  for(let i=0;i<260;i++){ const q=i*2.399,r=(PR+.2)*Math.sqrt((i+.5)/260),y=2.8*(1-r/(PR+.2)); L.push([at(GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.78),.35)]); } mesh(L);
  wheel(H,HX+4.6,.35,-9.6,SR,{q:[140,106,40],nv:[0,1,0],av:[1,0,0]}); const o={kind:'redmud',rough:.7}; block(WX0,WX1,WZ0,WZ1,0,.5,m.deck); [[-17.6,-15.7,5.2],[-11.8,-9.9,3]].forEach(([a,b,h])=>{ block(a+.05,b-.05,WZ1-.9,WZ1+PD-.05,0,h-1.2,m.dark); C.brokenwall(face('z',WZ1+PD),a,b,s=>h,{kind:'tile',pat:'star',t:.4,rough:.8}); C.brokenwall(face('x',b),WZ1-.9,WZ1+PD,s=>h-.6,{t:.4}); }); C.sherds(WX0,WX1+2,WZ1-2,WZ1+2.8,50,{h:1,k:1.3}); C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>2.8,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>2.4,o); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>1.2+Math.sin(s*1.4),{kind:'redmud'}); C.brokenwall(K.FX,WZ0,WZ1,s=>s>3.4?2.6:1.1,o); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,170,HEAP);
  block(col.x0,col.x1,col.z0,col.z1,0,.5,m.deck); C.brokenwall(K.CZ,col.x0,col.x1,s=>s<HX-1.6?2.4:s>HX+1.6?1.6:.7,{}); rubble(HX-HW-.4,OX1+1,HZ-HW-.4,HZ+HW+.4,2.2,90,HEAP); block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.3,70,{cols:RS});
},
}); }
