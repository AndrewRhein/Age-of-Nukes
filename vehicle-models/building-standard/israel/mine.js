// Israeli mining camp (il-mine), 2 × 2 tiles: the same plan as `mine`. Kept: the tall steel headframe over the shaft with two winding wheels and an
// inclined back leg, the running skips and ropes, the winder house, the ore bin with its covered conveyor to the heap, the stacked camp cabins, the haul truck.
// Israeli: winder house and shaft collar in rough golden stone with tall round arches and a flat pale roof full of solar water heaters, headframe and
// ore bin in pale blue-grey steel with the board מכרה (mine), white cabins with green trim, red desert sandstone with green copper ore on the heap.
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
const ST=[[132,156,170],[122,146,160],[144,167,180]], W=[240,238,230], DK=[52,60,66], LT=[255,226,160], WH=[222,160,38];
const ORE=[[172,124,88],[154,108,78],[190,146,106],[140,98,72],[178,132,94],[112,140,126]], SOOT=[[78,82,84],[64,66,68],[92,96,98],[104,106,106]];   // red desert sandstone with green copper ore

// headframe tower: four box columns, girts and X bracing per panel, landings. upto cuts it part way, cols tints it
const tower=(H,{upto=HT,cols=ST,brace=1}={})=>{ const {bb,bg,shade,pick,mesh}=H, L=[], c=()=>shade(pick(cols),.18), T=Math.min(upto,HT);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{ bb(L,HX+i*HW-.36,HX+i*HW+.36,0,T,HZ+j*HW-.36,HZ+j*HW+.36,c()); bb(L,HX+i*HW-.7,HX+i*HW+.7,0,.5,HZ+j*HW-.7,HZ+j*HW+.7,[196,190,176]); });
  for(let y=6;y<=T+.01;y+=6){ [[HZ-HW,HZ+HW]].forEach(([a,b])=>{ [a,b].forEach(z=>bb(L,HX-HW,HX+HW,y-.4,y,z-.22,z+.22,c())); [HX-HW,HX+HW].forEach(x=>bb(L,x-.22,x+.22,y-.4,y,a,b,c())); }); }
  if(brace) for(let y=0;y+6<=T+.01;y+=6){ const a=y+.3,b=y+5.7; [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([HX-HW,a,z],[HX+HW,b,z],.12,.12,4),c()],[bg([HX-HW,b,z],[HX+HW,a,z],.12,.12,4),c()]); }); [HX-HW,HX+HW].forEach(x=>{ L.push([bg([x,a,HZ-HW],[x,b,HZ+HW],.12,.12,4),c()],[bg([x,b,HZ-HW],[x,a,HZ+HW],.12,.12,4),c()]); }); }
  mesh(L); };
// winding wheel: rim of plates, spokes, hub. Normal nv picks its plane (default the x-y plane, axle along z)
const wheel=(H,x,y,z,r,{q=WH,spokes=10,nv=[0,0,1],av=[0,1,0],name=null}={})=>{ const {THREE,at,cy,GEO,bg,shade,mesh,PI}=H, L=[], n=28, N=new THREE.Vector3(...nv).normalize(), A=new THREE.Vector3(...av).normalize(), B=new THREE.Vector3().crossVectors(A,N).normalize(), C=new THREE.Vector3(x,y,z);
  const P=(t,k)=>C.clone().addScaledVector(A,Math.cos(t)*k).addScaledVector(B,Math.sin(t)*k), put=(g,t,k)=>{ const rad=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)), tan=new THREE.Vector3().crossVectors(rad,N); g.applyMatrix4(new THREE.Matrix4().makeBasis(tan,rad,N)); const p=P(t,k); g.translate(p.x,p.y,p.z); return g; };
  for(let i=0;i<n;i++){ const t=i/n*2*PI; L.push([put(GEO(2*r*Math.tan(PI/n)+.02,.32,.5),t,r),shade(q,.12)],[put(GEO(2*r*Math.tan(PI/n),.16,.62),t,r-.22),[40,42,44]]); }
  for(let i=0;i<spokes;i++){ const t=i/spokes*2*PI; L.push([bg(P(t,.4).toArray(),P(t,r-.3).toArray(),.09,.09,4),shade(q,.1)]); }
  const h=cy(.5,.5,.8,12).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z), k=cy(.2,.2,1.4,8).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z); L.push([h,[60,64,66]],[k,[150,156,160]]); if(name){ const g=H.group(x,y,z); g.name=name; H.add(H.merge(L),H.m.any,-x,-y,-z,g); } else mesh(L); };

const wnd={x0:WX0,x1:WX1,z0:WZ0,z1:WZ1}, col={x0:HX-HW-.4,x1:HX+HW+.4,z0:HZ-HW-.4,z1:HZ+HW+.4}, ohb={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1}, CE=6.2;
const RF={ w:{kind:'flat',...wnd,y:WR,over:.4,p:.95,bh:.4,t:1.8}, c:{kind:'flat',...col,y:CE,over:.3,p:.6,bh:.3,t:1.5}, b:{kind:'flat',...ohb,y:OY1,over:.25,p:.45,band:0,t:1.3} };
const AX=[[-4.85,3.0],[4.85,3.0]], AZ=[[-15.5,3.4],[-12.1,3.4]], AW=2.3, AH=5.0, BW=1.9, BHT=4.8, STN={k:.82,rough:.14};   // arched windows: +X wall, +Z wall
const kit=H=>{ const P=[[156,174,184],[146,165,176],[137,156,168]], C=IL({...H,PRIMER:P}), {flip}=C, {face,m,mesh,bb,block,shade,pick,skin,glaze}=H, FX=face('x',WX1), FZ=face('z',WZ1), CX=face('x',col.x1), CZ=face('z',col.z1);
  const slot=[HZ-2.6,HZ+2.6,WE-2.4,WE-.6], dz=[WX1-3.6,WX1-1.4,0,3.0], hx=()=>[slot,...C.archholes(AX,AW,AH)], hz=()=>[...C.archholes(AZ,BW,BHT),dz];
  // winder house in rough golden stone on a deeper base, up to h
  const winder=(h=WR,{back=1}={})=>{ const o={...STN}, b={k:.8,cols:C.JER.map(q=>C.K(q,.9))}; [[FX,WZ0,WZ1,hx()],[FZ,WX0,WX1,hz()],...(back?[[flip(face('x',WX0)),WZ0,WZ1,[]],[flip(face('z',WZ0)),WX0,WX1,[]]]:[])].forEach(([F,a,e,holes])=>{ C.wall(F,a,e,.02,1.7,'base',{...b,holes}); if(h>1.8) C.wall(F,a,e,1.7,h,'stone',{...o,holes}); }); };
  // collar house over the shaft: big stone blocks
  const collar=(h=CE)=>{ const o={k:.8}; C.wall(CX,col.z0,col.z1,.02,h,'base',{...o,holes:[[HZ-2.2,HZ+2.2,0,4.8]]}); C.wall(CZ,col.x0,col.x1,.02,h,'base',{...o,holes:C.archholes([[HX,.02]],3.2,4.4)}); C.wall(flip(face('x',col.x0)),col.z0,col.z1,.02,h,'base',o); C.wall(flip(face('z',col.z0)),col.x0,col.x1,.02,h,'base',o); };
  const CB=[[236,235,228],[228,226,218],[243,241,235]];
  const cabin=(x0,x1,z0,z1,y0,FZ,FX,gl=1)=>{ const L=[],w=[x0+.8,x1-.8,y0+1.2,y0+2.4]; block(x0+.02,x1-.02,z0+.02,z1-.02,y0,y0+KH-.14,m.black); bb(L,x0-.1,x1+.1,y0,y0+.25,z0-.1,z1+.1,C.STEELB[3]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,x0-.18+(x1-x0+.36)*i/5+.01,x0-.18+(x1-x0+.36)*(i+1)/5-.01,y0+KH-.2,y0+KH,z0-.18+(z1-z0+.36)*j/2+.01,z0-.18+(z1-z0+.36)*(j+1)/2-.01,shade(pick(CB),.08)); C.wall(FZ,x0,x1,y0+.3,y0+KH-.2,CB,{len:1.2,h:1.4,holes:[w]}); C.wall(FX,z0,z1,y0+.3,y0+KH-.2,CB,{len:1.2,h:1.4}); if(gl) glaze(FZ,...w,Math.round((x1-x0-1.6)/1.2),1,{warm:.3,fr:0}); else FZ.bx(...w,0,.05,m.black); if(gl){ FZ.bb(L,w[0]-.15,w[1]+.15,w[3],w[3]+.2,0,.45,C.GREENSH); FZ.bb(L,w[0]-.15,w[1]+.15,w[2]-.2,w[2],0,.4,C.GREENSH); } mesh(L); };
  return {C,P,flip,FX,FZ,CX,CZ,winder,collar,cabin,slot,dz}; };

registerBuilding({ id:'il-mine', name:'Israeli Mining Camp', role:'Hoists ore from a deep shaft · 2 × 2 tiles', dist:96, ty:14, seed:83,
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
    [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[196,190,176]); for(let t=.2;t<.95;t+=.25){ const p=[BLX+(HX-HW-BLX)*t,(HT-1)*t,z]; L.push([bg(p,[HX-HW,p[1],z],.13,.13,4),c()]); } });
    for(let t=.15;t<.95;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); if(t<.8) L.push([bg([x,y,HZ-HW],[BLX+(HX-HW-BLX)*(t+.2),(HT-1)*(t+.2),HZ+HW],.1,.1,4),c()]); }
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


  // ---------- collar house over the shaft mouth: big stone blocks, cage door, rail track out to the yard ----------
  { const L=[],Q=[],x1=col.x1; block(col.x0+.05,x1-.02,col.z0+.05,col.z1-.02,0,CE,m.black); K.collar(); C.flatroof(RF.c);
    shutter(CX,HZ-1.6,HZ+1.6,.1,4.2,C.STEELB[0]); hazard(CX,HZ-2.2,HZ-1.6,0,4.3,0,.5,1); hazard(CX,HZ+1.6,HZ+2.2,0,4.3,0,.5,1); for(let i=0;i<4;i++) CX.bb(L,HZ-2.5+i*1.25+.01,HZ-1.25+i*1.25-.01,4.3,4.95,0,.6,shade(C.JERP[i%3],.06));
    C.archwins(CZ,[[HX,.02]],3.2,4.4,{glass:0,sill:0,rw:.45}); for(let i=0;i<8;i++) CZ.bb(L,HX-1.4+i*.36,HX-1.24+i*.36,.1,3.0+Math.sin((i+.5)/8*PI)*1.2,.1,.24,C.STEELB[1]);
    [-.5,.5].forEach(o=>bb(L,x1,x1+6.4,0,.18,HZ+o-.06,HZ+o+.06,[110,114,116])); for(let i=0;i<9;i++) bb(L,x1+.2+i*.7,x1+.5+i*.7,0,.08,HZ-.8,HZ+.8,[150,136,112]); bb(L,x1+2.6,x1+4.6,.4,1.6,HZ-.75,HZ+.75,[214,170,46]); bb(L,x1+2.7,x1+4.5,1.6,1.9,HZ-.65,HZ+.65,ORE[0]); [x1+3.0,x1+4.2].forEach(x=>[-1,1].forEach(s=>L.push([at(cy(.3,.3,.12,10),x,.32,HZ+s*.5,PI/2),[40,42,44]])));
    [[CX,HZ+3,3.4],[CZ,HX-2.9,3.4]].forEach(([F,s,yy])=>{ F.bb(L,s-.35,s+.35,yy,yy+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,yy-.12,yy,.12,.84,LT); }); mesh(L); mesh(Q,m.sign); }

  // ---------- ore bin house on the headframe: pale blue-grey sheets, white edges, the board, hopper and chute below ----------
  { const F1=face('x',OX1),F2=face('z',OZ1),L=[]; C.box(ohb,OY0,OY1,'steel',{len:1.1,h:1.7,core:m.black,hx:[[OZ0+.5,OZ1-.5,OY1-2.3,OY1-.8]]}); glaze(F1,OZ0+.5,OZ1-.5,OY1-2.3,OY1-.8,4,1,{warm:.25,fr:0}); const yb=C.flatroof(RF.b).top; C.solar(OX0+2.0,HZ,yb,{n:2,k:1.12});
    C.hsign(F1,HZ,15.6,'מכרה',{size:1.12,pad:.32}); frustum([[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],OY0-.4,OY0,m.dark);
    frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0-.4,m.plateG);
    [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1)); L.push([bg([x,.5,z],[OX0,OY0-.6,z],.12,.12,4),ST[1]]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,C.BETON[1]); }); bb(L,OX0+1.6,OX1-1.4,OY0-6,OY0-4,HZ-.5,HZ+.5,C.STEELB[0]);
    [OZ0+.12,OZ1-.12].forEach(z=>bb(L,OX1-.1,OX1+.25,OY0,OY1,z-.17,z+.17,W)); [OX0+.12,OX1-.12].forEach(x=>bb(L,x-.17,x+.17,OY0,OY1,OZ1-.1,OZ1+.25,W)); F1.bb(L,OZ0,OZ1,OY1-2.55,OY1-2.3,0,.35,W); mesh(L); trim(F1,OZ0,OZ1,OY0+.8,.35); trim(F2,OX0,OX1,OY0+.8,.35); }

  // ---------- inclined conveyor gallery from the bin house out over the ore heap ----------
  { const L=[],A=V(...CA),B=V(...CB),d=B.clone().sub(A),len=d.length(),u=d.clone().normalize(),s=V(-u.z,0,u.x).normalize(),up=new THREE.Vector3().crossVectors(s,u).normalize(), P=(t,a,b)=>A.clone().addScaledVector(u,t).addScaledVector(s,a).addScaledVector(up,b).toArray();
    lattice(L,CA,CB,up.toArray(),s.toArray(),.75,[150,170,182],.1);
    // roof hood of small sheets and a belt with ore on it
    const n=Math.round(len/1.3); for(let i=0;i<n;i++){ [-1,1].forEach(k=>{ const p=P((i+.5)*len/n,k*.55,1.25), R=new THREE.Matrix4().makeRotationAxis(u,k*.42); const G=GEO(1.24,.12,1.15).applyMatrix4(new THREE.Matrix4().makeBasis(u,up,s)).applyMatrix4(R).translate(...p); L.push([G,shade(pick(C.WHITEB),.3)]); }); }
    for(let i=0;i<n*2;i++){ const p=P((i+.5)*len/(2*n),-.1,.85); L.push([at(GEO(.5,.28,.42),...p,i*.7,i*1.3,i*.5),shade(pick(ORE),.3)]); }
    for(let i=0;i<=n;i++){ const p=P(i*len/n,.85,1.05),q=P(i*len/n,.85,.45); L.push([bg(q,p,.04,.04,4),YEL]); } L.push([bg(P(0,.85,1.05),P(len,.85,1.05),.05,.05,4),YEL]);
    // trestle under the lower third, head pulley and discharge hood over the heap
    const T=P(len*.62,0,-.8); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>{ L.push([bg([T[0]+a,0,T[2]+b],[T[0]+a*.5,T[1],T[2]+b*.5],.18,.18,4),shade(ST[0],.1)]); bb(L,T[0]+a-.5,T[0]+a+.5,0,.4,T[2]+b-.5,T[2]+b+.5,[196,190,176]); }); for(let y=3;y<T[1];y+=3) L.push([bg([T[0]-1,y,T[2]-1],[T[0]+1,y,T[2]+1],.08,.08,4),ST[1]],[bg([T[0]+1,y,T[2]-1],[T[0]-1,y,T[2]+1],.08,.08,4),ST[1]]);
    bb(L,PX-1.2,PX+1.2,PH+2.2,PH+4.6,PZ-1.2,PZ+1.2,C.STEELB[0]); L.push([at(cy(.5,.5,1.8,10),PX,PH+3.4,PZ,PI/2,Math.atan2(u.x,u.z),0),[60,64,66]]); mesh(L); }

  // ---------- ore heap: a cone of broken rock under the gallery ----------
  { const L=[]; add(new THREE.ConeGeometry(PR,PH,18),m.rub,PX,PH/2,PZ).scale.set(1,1,1); for(let i=0;i<420;i++){ const a=i*2.399,r=PR*Math.sqrt((i+.5)/420),y=PH*(1-r/PR); L.push([at(GEO(.55+(i%5)*.12,.35+(i%3)*.12,.5+(i%4)*.1),PX+Math.cos(a)*r,Math.max(.15,y-.1),PZ+Math.sin(a)*r,i*.7,i*1.1,i*.3),shade(pick(ORE),.35)]); } mesh(L); }


  // ---------- winder house: golden stone, tall round arches that light the engine, rope slot, flat roof with water heaters ----------
  { const L=[],Q=[]; block(WX0+.01,WX1-.02,WZ0+.01,WZ1-.02,0,WR,m.black); K.winder(); C.archwins(FX,AX,AW,AH,{ny:3,rw:.42,warm:.16}); C.archwins(FZ,AZ,BW,BHT,{ny:3,rw:.4,warm:.16});
    [[WX1,WZ1,1,1],[WX1,WZ0,1,-1],[WX0,WZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,1.7,WR-.5,i,j,{h:.75,l:1.1})); [[FX,WZ0,WZ1],[FZ,WX0,WX1]].forEach(([F,a,b],i)=>{ C.stringcourse(F,a,b,1.72,{h:.28,d:.34}); C.stringcourse(F,a,b,WR-.35,{h:.34,d:.36}); });
    FX.bx(...K.slot,0,.06,m.black); FX.bb(L,HZ-3,HZ+3,WE-.6,WE-.28,0,1.25,W); [-1,1].forEach(s=>FX.bb(L,HZ+s*2.75-.17,HZ+s*2.75+.17,WE-2.6,WE-.5,0,.6,W)); FX.bb(L,HZ-2.9,HZ+2.9,WE-2.7,WE-2.4,0,.5,W);
    C.doors(FZ,WX1-2.5,1.4,2.6); C.brow(FZ,WX1-3.6,WX1-1.4,3.0,{d:1.0,h:.2}); [[FX,HZ,WE-.2]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
    // winder sign: a wheel on the stone
    { const s0=(WX0+WX1)/2,y0=9.35; for(let i=0;i<12;i++){ const t=i/12*2*PI; FZ.bb(Q,s0+Math.sin(t)*.85-.14,s0+Math.sin(t)*.85+.14,y0+Math.cos(t)*.85-.14,y0+Math.cos(t)*.85+.14,.3,.46,[232,196,112]); } FZ.bb(L,s0-1.25,s0+1.25,y0-1.2,y0+1.2,.1,.32,C.SIGNTEAL); FZ.bb(Q,s0-.18,s0+.18,y0-.18,y0+.18,.3,.48,[232,196,112]); }
    C.downpipe(FX,[WZ1-1.5],.1,WR-.6,{d:.34}); mesh(L); mesh(Q,m.sign); const y=C.flatroof(RF.w).top; C.solar(WX1-1.9,.2,y,{n:4,k:1.42}); C.solar(WX0+2.2,3.4,y,{n:2,k:1.42}); C.coolers(WX0+2.0,-3.6,y,{n:2,k:1.35}); C.aerials(WX0+1.2,-.6,y,{n:1,h:3.4}); }

  // ---------- camp: two storeys of white modular cabins with an outside stair and walkway ----------
  { const L=[],Q=[]; K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1)); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1)); K.cabin(KX0,KX1-2.4,KZ0+1.4,KZ1-1.6,KH,face('z',KZ1-1.6),face('x',KX1-2.4));
    for(let i=0;i<10;i++) bb(L,KX1+.1,KX1+1.5,i*.31,i*.31+.14,KZ1-(i+1)*.42,KZ1-i*.42+.05,[150,156,160]); L.push([bg([KX1+1.55,0,KZ1],[KX1+1.55,KH,KZ1-4.2],.07,.07,4),DK],[bg([KX1+1.55,1.1,KZ1],[KX1+1.55,KH+1.1,KZ1-4.2],.05,.05,4),YEL]); bb(L,KX1,KX1+1.6,KH-.15,KH+.05,KZ1-5.6,KZ1-4.2,[120,126,130]); bb(L,KX1-2.4,KX1,KH-.15,KH+.05,KZ0+1.4,KZ1-1.6,[120,126,130]); [[KX1-.1,KZ0+1.4,KX1-.1,KZ1-1.6]].forEach(([a,b,c,d])=>{ [.55,1.1].forEach(h=>L.push([bg([a,KH+h,b],[c,KH+h,d],.05,.05,4),YEL])); for(let z=b;z<=d+.01;z+=1.2) L.push([bg([a,KH,z],[a,KH+1.1,z],.05,.05,4),YEL]); });
    C.doors(face('z',KZ1),KX0+1.6,1.2,2.3); C.solar(KX1-4.6,KZ0+3.0,KH*2,{n:1,k:1.25}); C.solar(KX1-7.0,KZ0+3.0,KH*2,{n:1,k:1.25}); C.coolers(KX0+1.3,KZ0+3.0,KH*2,{n:1,k:1.2});
    [KX0+5,KX1-1.4].forEach(x=>{ bb(L,x-.4,x+.4,KH*.6+.75,KH*.6+1.0,KZ1,KZ1+.9,DK); bb(Q,x-.32,x+.32,KH*.6+.63,KH*.6+.75,KZ1+.12,KZ1+.84,LT); }); mesh(L); mesh(Q,m.sign); trim(face('z',KZ1-1.6),KX0,KX1-2.4,KH*2-.36,.2); C.planter(KX0+4.4,KZ1+.75,{kind:'boug',w:1.0,h:.6}); }

  // ---------- yard: mine ventilation fan with its flared stack, transformer, haul truck, loader, drums ----------
  { const L=[]; const fx=-5.6,fz=-12.2; bb(L,fx-2.6,fx+2.6,0,.4,fz-2.4,fz+2.4,C.BETON[1]); L.push([at(cy(1.5,1.5,3.6,16),fx-.4,2.0,fz,0,0,PI/2),[176,182,186]],[at(cy(1.0,1.0,1.2,12),fx-2.7,2.0,fz,0,0,PI/2),C.GREENSH]);
    for(let i=0;i<6;i++){ const r0=1.5+i*.32,r1=1.5+(i+1)*.32; L.push([at(new THREE.CylinderGeometry(r1,r0,1.3,18,1,true),fx+1.8,1.6+i*1.32+.65,fz),shade(C.WHITEB[0],.1)]); } add(cy(3.3,3.3,.3,18),m.dark,fx+1.8,9.6,fz); add(new THREE.CylinderGeometry(3.2,1.45,7.8,18),m.black,fx+1.8,5.5,fz);
    bb(L,fx+.6,fx+3,0,2.6,fz-1.2,fz+1.2,[176,182,186]);
    // transformer and switch cabinet by the winder house
    bb(L,-16.4,-12.4,0,.4,-12.2,-9.2,C.BETON[1]); bb(L,-15.8,-13.4,.4,3,-11.8,-9.6,C.STEELB[1]); for(let i=0;i<5;i++) bb(L,-13.4,-13.1,.8,2.6,-11.6+i*.45,-11.4+i*.45,C.STEELB[0]); [-15.2,-14.4,-13.6].forEach(x=>L.push([at(cy(.14,.18,1.2,8),x,3.6,-10.7),[200,190,170]])); bb(L,-12.2,-10.6,.4,2.6,-11.8,-10.2,[176,182,184]);
    drum(L,10.6,3.4,C.GREENSH); drum(L,11.8,3.9,RED); drum(L,10.9,4.8,[196,176,136]); mesh(L); }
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
// 1: shaft collar poured, first headframe columns, back-leg footings, winder house slab with concrete posts and the first stone courses, rope reel on site
build1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,siteboard,mesh,bb,at,cy,shade,pick,YEL,PI,add}=H, L=[];
  block(col.x0-.6,col.x1+.6,col.z0-.6,col.z1+.6,0,.6,m.slab); add(cy(2.2,2.2,.3,20),m.black,HX,.5,HZ); K.collar(1.6); [[col.x0,col.x1,col.z1-.4,col.z1],[col.x0,col.x1,col.z0,col.z0+.4],[col.x0,col.x0+.4,col.z0,col.z1]].forEach(([a,b,c,d])=>block(a+.02,b-.02,c+.02,d-.02,.5,1.5,m.slab)); tower(H,{upto:4.6,brace:0});
  [HZ-HW,HZ+HW].forEach(z=>bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1])); block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); C.cframe({x0:WX0+.4,x1:WX1-.4,z0:WZ0+.4,z1:WZ1-.4},[WR],{y0:.5,nx:2,nz:4,upto:.34}); C.wall(FZ,WX0,WX1,.02,1.7,'base',{k:.8,cols:C.JER.map(q=>C.K(q,.9)),holes:[K.dz]}); C.wall(FX,0,WZ1,.02,1.7,'base',{k:.8,cols:C.JER.map(q=>C.K(q,.9))}); block(WX0+.05,WX1-3.7,WZ1-.4,WZ1-.02,.4,1.65,m.slab); block(WX1-.4,WX1-.02,.05,WZ1-.05,.4,1.65,m.slab);
  { const [x,z]=[9.6,8.6]; L.push([at(cy(1.8,1.8,.24,20),x,1.8,z-1.1,PI/2),[190,150,98]],[at(cy(1.8,1.8,.24,20),x,1.8,z+1.1,PI/2),[190,150,98]],[at(cy(1.25,1.25,2.0,16),x,1.8,z,PI/2),[40,40,42]]); bb(L,x-1.2,x+1.2,0,.3,z-1.4,z+1.4,[96,80,64]); }
  for(let i=0;i<8;i++) bb(L,8,14.6,(i>>1)*.42,(i>>1)*.42+.36,2.6+(i%2)*.7,3.0+(i%2)*.7,shade(pick(ST),.2)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) if(k<2||i<3) bb(L,-8.4+i*1.25,-7.25+i*1.25,k*.62+.02,k*.62+.6,4.8+j*1.1,5.8+j*1.1,shade(pick(C.JER),.12));
  [[col.x1+1,col.z1+1],[col.x0-1,col.z1+1]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); K.cabin(KX0,KX1,KZ1-2.9,KZ1,0,face('z',KZ1),face('x',KX1),0); siteboard(12.6,12.6,0);
},

// 2: headframe two thirds up with the back legs climbing to meet it, stone between concrete posts on the winder house, bin house steel, both lower cabins
build2(H){
  const K=kit(H), {C,FX,FZ,P}=K, {m,block,face,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick}=H;
  block(col.x0-.6,col.x1+.6,col.z0-.6,col.z1+.6,0,.6,m.slab); tower(H,{upto:24}); K.collar(3.4); [[col.x0,col.x1,col.z1-.4,col.z1],[col.x0,col.x1,col.z0,col.z0+.4],[col.x0,col.x0+.4,col.z0,col.z1]].forEach(([a,b,c,d],i)=>{ if(i) block(a+.02,b-.02,c+.02,d-.02,.5,3.3,m.slab); else { block(a+.02,HX-1.7,c+.02,d-.02,.5,3.3,m.slab); block(HX+1.7,b-.02,c+.02,d-.02,.5,3.3,m.slab); } });
  const L=[],c=()=>shade(pick(ST),.18); [HZ-HW,HZ+HW].forEach(z=>{ const t=.55; L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*t,(HT-1)*t,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1]); }); for(let t=.15;t<.55;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); } [12,24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110])); mesh(L);
  steelframe(OX0,OX1,OZ0,OZ1,OY1,{nx:1,nz:1,floors:2,brace:0,cols:P}); block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); C.cframe({x0:WX0+.35,x1:WX1-.35,z0:WZ0+.35,z1:WZ1-.35},[5.8,WR-.3],{y0:.4,nx:2,nz:4,slabs:0,props:0}); { const B=[]; [5.8,WR-.3].forEach(y=>{ [WZ0+.35,WZ1-.35].forEach(z=>bb(B,WX0+.1,WX1-.1,y-.5,y,z-.25,z+.25,shade(C.BETON[0],.08))); [WX0+.35,WX1-.35].forEach(x=>bb(B,x-.25,x+.25,y-.5,y,WZ0+.1,WZ1-.1,shade(C.BETON[1],.08))); }); mesh(B); }
  K.winder(5.4,{back:0}); block(WX1-.3,WX1-.03,WZ0+.05,-6.1,.4,5.3,m.dark); block(WX1-.3,WX1-.03,-3.6,3.6,.4,5.3,m.dark); block(WX1-.3,WX1-.03,6.1,WZ1-.05,.4,5.3,m.dark); block(WX0+.05,-16.5,WZ1-.3,WZ1-.03,.4,5.3,m.dark); block(-14.5,-13.6,WZ1-.3,WZ1-.03,.4,5.3,m.dark); C.wall(C.flip(face('z',WZ0)),WX0,WX1,.02,5,'stone',STN); C.wall(C.flip(face('x',WX0)),WZ0,WZ1,.02,5,'stone',STN); C.roofframe({...RF.w,ax:'z',part:.25,prop:3.6});
  scaffold(FZ,WX0+.2,WX1-.2,WE-1); K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1),0); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1),0); siteboard(12.6,12.6,0);
},

// 3: headframe topped out with one wheel up and the other still on the ground, bin house clad, gallery steel without its belt, stone finished, roof slab half poured
build3(H){
  const K=kit(H), {C,FX,FZ,P}=K, {m,block,face,siteboard,scaffold,mesh,bb,bg,shade,pick,glaze,lattice,V,YEL,frustum}=H; tower(H); const L=[],c=()=>shade(pick(ST),.18);
  [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,C.BETON[1]); }); for(let t=.15;t<.95;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); }
  bb(L,HX-HW-.6,HX+HW+.6,HT,HT+.35,HZ-HW-.6,HZ+HW+.6,[96,104,110]); [12,24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110]));
  SZ.forEach(z=>{ [-1,1].forEach(k=>bb(L,SX-.7,SX+.7,HT+.35,SY-.3,HZ+z+k*.55-.2,HZ+z+k*.55+.2,[214,170,46])); bb(L,SX-1.1,SX+1.1,HT+.35,HT+.9,HZ+z-.9,HZ+z+.9,DK); }); [HZ-2.9,HZ+2.9].forEach(z=>bb(L,HX-.2,HX+.2,HT+.35,SY+SR+1.2,z-.2,z+.2,c())); bb(L,HX-.3,HX+.3,SY+SR+1.2,SY+SR+1.7,HZ-3.1,HZ+3.1,WH);
  bb(L,9.4,13.8,0,.5,3.6,7.4,[150,116,74]); bb(L,9.6,13.6,.5,.8,3.8,7.2,[166,130,84]); mesh(L); wheel(H,SX,SY,HZ+SZ[0],SR); wheel(H,11.6,1.15,5.5,SR,{nv:[0,1,0],av:[1,0,0]});
  block(col.x0+.05,col.x1-.02,col.z0+.05,col.z1-.02,0,CE,m.black); K.collar(); C.flatroof({...RF.c,band:0}); C.archwins(K.CZ,[[HX,.02]],3.2,4.4,{glass:0,sill:0,rw:.45});
  C.box(ohb,OY0,OY1,'steel',{len:1.1,h:1.7,hx:[[OZ0+.5,OZ1-.5,OY1-2.3,OY1-.8]],hz:[[OX0,OX1,17.6,OY1]]}); frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0,m.plateG);
  { const G=[]; [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>bb(G,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1))); lattice(G,CA,[CA[0]+(CB[0]-CA[0])*.7,CA[1]+(CB[1]-CA[1])*.7,CA[2]+(CB[2]-CA[2])*.7],[0,1,0],[1,0,0],.75,P[0],.1); const A=V(...CA),B=V(...CB),T=A.clone().lerp(B,.62); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>G.push([bg([T.x+a,0,T.z+b],[T.x+a*.5,T.y-.8,T.z+b*.5],.18,.18,4),shade(ST[0],.1)])); mesh(G); }
  block(WX0+.01,WX1-.02,WZ0+.01,WZ1-.02,0,WR-.4,m.black); K.winder(); C.archwins(FX,AX,AW,AH,{glass:0,rw:.42}); C.archwins(FZ,[AZ[0]],BW,BHT,{ny:3,rw:.4,warm:.05}); C.archwins(FZ,[AZ[1]],BW,BHT,{glass:0,rw:.4}); [[WX1,WZ1,1,1],[WX1,WZ0,1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,1.7,WR-.5,i,j,{h:.75,l:1.1})); C.roofframe({...RF.w,ax:'z',part:.6,prop:.3}); scaffold(FZ,WX0+.2,WX1-.2,WE+.6);
  K.cabin(KX0,KX1,KZ0,KZ0+2.9,0,face('z',KZ0+2.9),face('x',KX1)); K.cabin(KX0,KX1,KZ0+3.1,KZ1,0,face('z',KZ1),face('x',KX1)); siteboard(12.6,12.6,0);
},

// hit hard: the headframe snapped at mid height and lies across the yard with its wheels, stone walls ragged round their arches, gallery down
destroyed1(H){
  const K=kit(H), {C,FX,FZ}=K, {m,block,face,rubble,scorch,lattice,mesh,bb,bg,shade,pick,trim,add,THREE}=H, JS=C.soot(C.JER), RG=[[150,130,96],[128,110,82]], HEAP={cols:[...JS,...C.soot(C.BETON),[60,54,48]]};
  scorch(-17,18,-16,15); tower(H,{upto:19.5,cols:SOOT}); const L=[],c=()=>shade(pick(SOOT),.18); [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*.5,(HT-1)*.5,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[130,124,112]); });
  const a=[HX+.5,19,HZ-1], b=[HX+4.4,2.6,-11.2]; lattice(L,a,b,[1,0,0],[0,.72,.69],HW*.92,SOOT[0],.34); bb(L,HX+1.4,HX+8.6,0,2.2,-14.2,-9.6,[74,76,78]); mesh(L); wheel(H,HX+5,3.1,-13.6,SR,{q:[160,120,44],nv:[.94,.34,0],av:[0,1,0]}); wheel(H,-3.6,.4,-6.8,SR,{q:[160,120,44],nv:[.2,1,.1],av:[1,0,0]});
  block(col.x0,col.x1,col.z0,col.z1,0,.6,m.deck); C.brokenwall(K.CX,col.z0,col.z1,s=>5.2-Math.abs(s)*.4,{kind:'stone',holes:[[HZ-1.7,HZ+1.7,0,4.2]]}); C.brokenwall(K.CZ,col.x0,col.x1,s=>5.9-Math.abs(s-HX)*.35,{kind:'stone',holes:C.archholes([[HX,.02]],3.2,4.4)}); C.archwins(K.CZ,[[HX,.02]],3.2,4.4,{glass:0,sill:0,rw:.45,cols:JS,ring:RG});
  const G=[]; rubble(OX0,OX1+2.4,OZ0-1,OZ1+1,2.8,70,{ember:.1,cols:[...C.soot(C.STEELB),[64,60,56]]}); for(let i=0;i<6;i++) G.push([H.at(H.GEO(1.15,1.8,.14),OX1+1.0+(i%2)*.8,1.3,OZ0-.2+i*1.0,.3+i*.2,.4,.9-i*.15),shade(pick(C.soot(C.STEELB)),.2)]); G.push([bg([OX1+.8,3.4,HZ-1.4],[PX-1,1.2,PZ+3],.6,.6,4),[104,110,112]]); mesh(G);
  { const L2=[]; for(let i=0;i<300;i++){ const q=i*2.399,r=PR*Math.sqrt((i+.5)/300),y=PH*.85*(1-r/PR); L2.push([H.at(H.GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y-.1),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.8),.35)]); } mesh(L2); add(new THREE.ConeGeometry(PR,PH*.85,18),m.rub,PX,PH*.85/2,PZ); }
  // winder house: arches still read, roof slab hanging in pieces, a burnt row of heaters
  const o={kind:'stone',rough:.9}; block(WX0,WX1,WZ0,WZ1,0,.6,m.deck); C.brokenwall(FZ,WX0,WX1,s=>10.2-Math.abs(s+15.5)*.55,{...o,holes:C.archholes(AZ,BW,BHT)}); C.brokenwall(FX,WZ0,WZ1,s=>s>-2.4&&s<2.4?3.2:9.2-Math.abs(Math.abs(s)-4.8)*.4,{...o,holes:C.archholes(AX,AW,AH)}); C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>10.4,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>9.6,o); C.archwins(FZ,AZ,BW,BHT,{glass:0,rw:.4,cols:JS,ring:RG}); C.archwins(FX,AX,AW,AH,{glass:0,rw:.42,cols:JS,ring:RG});
  C.brokenroof({...RF.w,y:WR-3.4,over:-.4,keep:.5,drop:8}); C.solar(-13.6,3.6,WR-3.2,{n:2,k:1.42,burnt:1}); rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3,130,{ember:.1,...HEAP}); trim(FZ,WX0+.2,WX0+3.0,9.0,.4);
  block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); const kw={kind:'white',rough:.4}; C.brokenwall(face('z',KZ1),KX0,KX1,s=>s<-8?2.8:1.3,kw); C.brokenwall(face('x',KX1),KZ0,KZ1,s=>2.2,kw); C.brokenwall(C.flip(face('x',KX0)),KZ0,KZ1,s=>2.9,kw); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.6,70,{ember:.08,cols:[...C.soot(C.WHITEB),[60,54,48]]});
},

// low heap: headframe column stubs, one wheel flat on the ground, the ore heap spread out, golden stone rubble
destroyed2(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,at,GEO}=H, HEAP={cols:[...C.soot(C.JER),[206,178,124],[222,196,142],[60,54,48]]};
  scorch(-17,18,-16,15); tower(H,{upto:3.6,cols:SOOT,brace:0});
  const L=[]; L.push([bg([HX+3,1.0,HZ-3],[HX+5,2.0,-13.6],.42,.42,6),SOOT[1]],[bg([HX-3,.8,HZ-3],[HX+1.6,1.6,-13.4],.42,.42,6),SOOT[0]]); [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+3,3.2,z],.42,.42,6),SOOT[2]]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[130,124,112]); });
  for(let i=0;i<260;i++){ const q=i*2.399,r=(PR+.2)*Math.sqrt((i+.5)/260),y=2.8*(1-r/(PR+.2)); L.push([at(GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.78),.35)]); } mesh(L);
  wheel(H,HX+4.6,.35,-9.6,SR,{q:[140,106,40],nv:[0,1,0],av:[1,0,0]}); const o={kind:'stone',rough:.7}; block(WX0,WX1,WZ0,WZ1,0,.5,m.deck); C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>2.8,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>2.4,o); C.brokenwall(K.FZ,WX0,WX1,s=>1.5,o); C.brokenwall(K.FX,WZ0,WZ1,s=>s>3.4?2.6:1.1,o); rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.6,170,HEAP);
  block(col.x0,col.x1,col.z0,col.z1,0,.5,m.deck); C.brokenwall(K.CZ,col.x0,col.x1,s=>s<HX-1.6?2.4:s>HX+1.6?1.6:.7,o); rubble(HX-HW-.4,OX1+1,HZ-HW-.4,HZ+HW+.4,2.2,90,HEAP); block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.3,70,{cols:[...C.soot(C.WHITEB),[60,54,48]]});
},
}); }
