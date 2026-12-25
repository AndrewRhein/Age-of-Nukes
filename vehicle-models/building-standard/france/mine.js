// French mine (fr-mine), 2 x 2 tiles: the same plan as `mine`. Kept: the tall headframe with two turning winding wheels, raking back legs, ropes to
// the winder house, moving skips, the ore bin and conveyor over the ore heap, two-storey camp cabins, haul truck and loader.
// French: a northern coalfield pit. Riveted headframe in grey-green iron with close lattice and iron cresting, its foot in an orange brick shaft tower
// with cream stone bands and arched windows, the board FOSSE, a brick winder house under a steep slate roof with a row of chimney pots, a zinc bin
// house and gallery, and white rendered miners' lodgings with terracotta tiles and sage shutters.
{
// the French kit with this building's own defaults: northern brick with cream bands, cream stone foot
const FK=H=>{ const C=FR(H),rs=C.rustic,bk=C.brick,bw=C.brokenwall,aw=C.archwins; return {...C, rustic:(F,a,b,c,d,o={})=>rs(F,a,b,c,d,{cols:C.LIME,...o}), brick:(F,a,b,c,d,o={})=>bk(F,a,b,c,d,{cols:C.NBRICK,band:C.CREAM,...o}), brokenwall:(F,a,b,f,o={})=>bw(F,a,b,f,{kind:'nbrick',...o}), archwins:(F,P,w,h,o={})=>aw(F,P,w,h,{cols:C.NBRICK,ring:C.CREAM,q:C.IRON[0],...o}) }; };
// Shared by every state, so nothing shifts between them. Units are metres.
const HX=2, HZ=0, HW=3, HT=36;                        // headframe: centre over the shaft, half width, sheave deck height
const SR=2.8, SY=HT+SR+.9, SZ=[-1.5,1.5], SX=HX-.4;   // winding wheels: radius, axle height, the two wheel planes, axle x
const BLX=-8.4;                                       // where the back legs reach the ground
const WX0=-17.5, WX1=-10, WZ0=-7, WZ1=7, WE=10.5, WR=13.2;   // winder house: box, low and high eaves of the mono-pitch roof
const OX0=HX+HW, OX1=HX+HW+4.2, OZ0=HZ-2.6, OZ1=HZ+2.6, OY0=12, OY1=21;   // ore bin house on the sunny side of the headframe
const PX=13.6, PZ=-11.4, PR=5.2, PH=6.4;              // ore heap
const CA=[OX1-.2,17.2,HZ-1.2], CB=[PX,PH+3.4,PZ];      // conveyor gallery from the bin house to over the heap
const KX0=-12.4, KX1=-2.4, KZ0=8.6, KZ1=14.6, KH=3.1;  // camp cabins, two storeys of modular units
const BT=18.6, TX0=HX-HW-.4, TX1=HX+HW+.4, TZ0=HZ-HW-.4, TZ1=HZ+HW+.4;    // brick shaft tower round the lower half of the headframe
const TBAND=[5.4,10.2,15], TWIN=[HX-1.5,HX+1.5].flatMap(s=>[[s,6.4],[s,11.2]]), TWX=[-2.2,0,2.2].map(s=>[s,6.4]);
const WWX=[[-4.9,3.0],[4.9,3.0]], WWZ=[[-15.8,4.0],[-11.7,4.0]], WDR=-13.75, WBAND=[2.6,8.9], CHM=[-15.7,-4.6], WE1=WE-.1;
const CORR=[[172,184,178],[160,173,166],[184,195,189],[150,163,156]];
const RFS=C=>({ w:{kind:'gable',ax:'z',x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE1,h:4.3,over:.7,mat:'slate',fine:.9,gable:'brick',band:1},
  bin:{kind:'gable',ax:'x',x0:OX0+.3,x1:OX1,z0:OZ0,z1:OZ1,y:OY1,h:1.9,over:.4,mat:'zinc',gable:'boards',gcols:CORR,band:0,s:.7},
  cab:{kind:'gable',ax:'x',x0:KX0,x1:KX1-2.4,z0:KZ0+1.4,z1:KZ1-1.6,y:KH*2,h:1.7,over:.35,mat:'tile',fine:.75,gable:'render',gcols:C.BLANC,band:1,s:.6} });
// brick shaft tower up to height up. glass 0 = black openings
const shaft=(H,C,{up=BT,glass=1,top=1}={})=>{ const {face,block,bx,m,mesh}=H,FX=face('x',TX1),FZ=face('z',TZ1), hz=[[HX-1.6,HX+1.6,0,4.2],...C.archholes(TWIN.filter(w=>w[1]+3<up),1.6,3)], hx=[[HZ-2.3,HZ+2.3,0,4.9],...C.archholes(TWX.filter(w=>w[1]+3<up),1.25,3)];
  block(TX0+.1,TX1-.1,TZ0+.1,TZ1-.1,0,up,m.slab); C.rustic(FX,TZ0,TZ1,.02,1.5,{h:.75,holes:hx}); C.rustic(FZ,TX0,TX1,.02,1.5,{h:.75,holes:hz});
  const o={bands:TBAND.filter(b=>b<up-.4),len:1.05}; C.brick(FX,TZ0+.02,TZ1-.02,1.5,up,{...o,holes:hx}); C.brick(FZ,TX0+.02,TX1-.02,1.5,up,{...o,holes:hz}); C.brick(C.flip(face('x',TX0)),TZ0,TZ1,.05,up,{...o,len:1.6,h:.6}); C.brick(C.flip(face('z',TZ0)),TX0,TX1,.05,up,{...o,len:1.6,h:.6});
  [TZ0+.4,TZ1-.4].forEach(s=>C.brick(FX,s-.4,s+.4,1.5,up-(top?1:0),{len:.8,d1:.4,bands:o.bands})); [TX0+.4,TX1-.4].forEach(s=>C.brick(FZ,s-.4,s+.4,1.5,up-(top?1:0),{len:.8,d1:.4,bands:o.bands}));
  C.archwins(FZ,TWIN.filter(w=>w[1]+3<up),1.6,3,{nx:2,ny:3,glass,warm:.12}); C.archwins(FX,TWX.filter(w=>w[1]+3<up),1.25,3,{nx:2,ny:3,glass,warm:.12});
  if(top){ [[FX,TZ0,TZ1],[FZ,TX0,TX1],[C.flip(face('x',TX0)),TZ0,TZ1],[C.flip(face('z',TZ0)),TX0,TX1]].forEach(([F,a,b])=>C.cornice(F,a,b,up+.15,{h:1,d:.55,q:C.CREAM[0],bs:.75,e0:1,e1:1})); bx(TX0-.1,TX1+.1,up,up+.2,TZ0-.1,TZ1+.1,m.deck); } };
// brick winder house walls up to height h
const winder=(H,C,{h=WE,glass=1}={})=>{ const {face,block,m,mesh}=H,FX=face('x',WX1),FZ=face('z',WZ1); block(WX0,WX1,WZ0,WZ1,0,h-.1,m.slab); const hx=[[HZ-2.6,HZ+2.6,WE-2.4,WE-.6],...C.archholes(WWX,2.2,4.8)], hz=[[WDR-1.2,WDR+1.2,0,3.2],...C.archholes(WWZ,1.8,4)], o={bands:WBAND.filter(b=>b<h-.3)};
  C.rustic(FX,WZ0,WZ1,.02,1.3,{h:.65}); C.rustic(FZ,WX0,WX1,.02,1.3,{h:.65,holes:hz}); C.brick(FX,WZ0+.02,WZ1-.02,1.3,h,{...o,holes:hx}); C.brick(FZ,WX0+.02,WX1-.02,1.3,h,{...o,holes:hz}); C.brick(C.flip(face('x',WX0)),WZ0,WZ1,.05,h,{...o,len:1.7,h:.6}); C.brick(C.flip(face('z',WZ0)),WX0,WX1,.05,h,{...o,len:1.7,h:.6});
  [WZ0+.4,-2.95,2.95,WZ1-.4].forEach(s=>C.brick(FX,s-.4,s+.4,1.3,h-.3,{...o,len:.8,d1:.38})); [WX0+.4,WX1-.4].forEach(s=>C.brick(FZ,s-.4,s+.4,1.3,h-.3,{...o,len:.8,d1:.38}));
  if(h>8.5){ C.archwins(FX,WWX,2.2,4.8,{nx:3,ny:4,glass,warm:.1}); C.archwins(FZ,WWZ,1.8,4,{nx:2,ny:4,glass,warm:.1}); } FX.bx(HZ-2.6,HZ+2.6,Math.min(h-.2,WE-2.4),Math.min(h-.1,WE-.6),0,.06,m.black); FZ.bx(WDR-1.2,WDR+1.2,.05,3.2,0,.05,m.black); };
// white rendered lodging with sage shutters
const cabin=(H,C,x0,x1,z0,z1,y0,{n=4,glass=1}={})=>{ const {face,block,bb,mesh,m}=H,FZ=face('z',z1),FX=face('x',x1),P=C.grid(C.spread(x0+.3,x1-.3,n),[y0+1.8]),L=[]; block(x0+.05,x1-.05,z0+.05,z1-.05,y0,y0+KH-.1,m.dark); bb(L,x0-.1,x1+.1,y0,y0+.28,z0-.1,z1+.1,[96,92,86]); bb(L,x0-.15,x1+.15,y0+KH-.22,y0+KH-.04,z0-.15,z1+.15,C.WHITE); for(let i=0;i<8;i++) bb(L,x0-.05+(x1-x0+.1)*i/8+.03,x0-.05+(x1-x0+.1)*(i+1)/8-.03,y0+KH-.06,y0+KH+.03,z0-.05,z1+.05,H.shade(H.pick(C.ZINC),.15)); [[x0,z1],[x1,z1],[x1,z0]].forEach(([x,z])=>bb(L,x-.16,x+.2,y0+.28,y0+KH-.2,z-.16,z+.2,C.WHITE)); mesh(L);
  [[FZ,x0+.1,x1-.1,C.holes(P,.85,1.4)],[FX,z0+.1,z1-.1,[]],[C.flip(face('x',x0)),z0,z1,[]],[C.flip(face('z',z0)),x0,x1,[]]].forEach(([F,a,b,holes])=>C.wall(F,a,b,y0+.28,y0+KH-.2,'blanc',{tw:1.2,th:.9,holes}));
  if(glass) C.fenetres(FZ,P,.85,1.4,{style:'plain',shut:C.SAGE,k:.6,warm:.2}); };
// narrow upright sheets: corrugated cladding
const corr=(H,F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{tw:.62,th:2.3,cols:CORR,...o});
const ST=[[88,112,103],[78,100,93],[99,123,113]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160], WH=[222,160,38];
const ORE=[[104,98,92],[92,86,80],[118,110,100],[84,78,74],[126,104,88]], SOOT=[[70,68,66],[58,56,54],[84,80,76],[96,92,88]];

// headframe tower: four box columns, girts and X bracing per panel, landings. upto cuts it part way, cols tints it
const tower=(H,{upto=HT,cols=ST,brace=1}={})=>{ const {bb,bg,shade,pick,mesh}=H, L=[], c=()=>shade(pick(cols),.18), T=Math.min(upto,HT);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{ bb(L,HX+i*HW-.36,HX+i*HW+.36,0,T,HZ+j*HW-.36,HZ+j*HW+.36,c()); bb(L,HX+i*HW-.7,HX+i*HW+.7,0,.5,HZ+j*HW-.7,HZ+j*HW+.7,[150,148,142]); });
  for(let y=4;y<=T+.01;y+=4){ [-1,1].forEach(i=>[-1,1].forEach(j=>{ bb(L,HX+i*HW-(i<0?.42:.95),HX+i*HW+(i<0?.95:.42),y-.75,y+.3,HZ+j*HW+j*.2-.22,HZ+j*HW+j*.2+.22,c()); bb(L,HX+i*HW+i*.2-.22,HX+i*HW+i*.2+.22,y-.75,y+.3,HZ+j*HW-(j<0?.42:.95),HZ+j*HW+(j<0?.95:.42),c()); })); [[HZ-HW,HZ+HW]].forEach(([a,b])=>{ [a,b].forEach(z=>bb(L,HX-HW,HX+HW,y-.4,y,z-.22,z+.22,c())); [HX-HW,HX+HW].forEach(x=>bb(L,x-.22,x+.22,y-.4,y,a,b,c())); }); }
  if(brace) for(let y=0;y+4<=T+.01;y+=4){ const a=y+.3,b=y+3.7; [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([HX-HW,a,z],[HX+HW,b,z],.12,.12,4),c()],[bg([HX-HW,b,z],[HX+HW,a,z],.12,.12,4),c()]); }); [HX-HW,HX+HW].forEach(x=>{ L.push([bg([x,a,HZ-HW],[x,b,HZ+HW],.12,.12,4),c()],[bg([x,b,HZ-HW],[x,a,HZ+HW],.12,.12,4),c()]); }); }
  mesh(L); };
// winding wheel: rim of plates, spokes, hub. Normal nv picks its plane (default the x-y plane, axle along z)
const wheel=(H,x,y,z,r,{q=WH,spokes=10,nv=[0,0,1],av=[0,1,0],name=null}={})=>{ const {THREE,at,cy,GEO,bg,shade,mesh,PI}=H, L=[], n=28, N=new THREE.Vector3(...nv).normalize(), A=new THREE.Vector3(...av).normalize(), B=new THREE.Vector3().crossVectors(A,N).normalize(), C=new THREE.Vector3(x,y,z);
  const P=(t,k)=>C.clone().addScaledVector(A,Math.cos(t)*k).addScaledVector(B,Math.sin(t)*k), put=(g,t,k)=>{ const rad=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)), tan=new THREE.Vector3().crossVectors(rad,N); g.applyMatrix4(new THREE.Matrix4().makeBasis(tan,rad,N)); const p=P(t,k); g.translate(p.x,p.y,p.z); return g; };
  for(let i=0;i<n;i++){ const t=i/n*2*PI; L.push([put(GEO(2*r*Math.tan(PI/n)+.02,.32,.5),t,r),shade(q,.12)],[put(GEO(2*r*Math.tan(PI/n),.16,.62),t,r-.22),[40,42,44]]); }
  for(let i=0;i<spokes;i++){ const t=i/spokes*2*PI; L.push([bg(P(t,.4).toArray(),P(t,r-.3).toArray(),.09,.09,4),shade(q,.1)]); }
  const h=cy(.5,.5,.8,12).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z), k=cy(.2,.2,1.4,8).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z); L.push([h,[60,64,66]],[k,[150,156,160]]); if(name){ const g=H.group(x,y,z); g.name=name; H.add(H.merge(L),H.m.any,-x,-y,-z,g); } else mesh(L); };

registerBuilding({ id:'fr-mine', name:'French Mining Camp', role:'Hoists ore from a deep shaft · 2 × 2 tiles', dist:96, ty:14, seed:83,
// in the game the winder runs: one skip rises in the headframe while the other drops, and the two winding wheels turn
// against each other with the ropes, then the winder reverses. The skips stay between the 24 m landing and the deck.
anim:{ frames:16, fps:6, run(root,t){ const d=2.3*(1-Math.cos(2*Math.PI*t))/2, a=d/SR;
  root.getObjectByName('skip0').position.y=d; root.getObjectByName('skip1').position.y=-d;
  root.getObjectByName('sheave0').rotation.z=a; root.getObjectByName('sheave1').rotation.z=-a; } },

build(H){
  const {skin,CONC,CLAD,THREE,add,extrude,frustum,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,lattice,pipe,YEL,RED,BLU,c8,drum,wheels,place,tufts,pdoor,stairs,win}=H, C=FK(H), RF=RFS(C);
  const flip=C.flip;

  // ---------- headframe: steel tower over the shaft, back legs to the winder side, sheave deck and wheels ----------
  tower(H);
  { const L=[],c=()=>shade(pick(ST),.18);
    // back legs: two raking struts with ties, the shape every headframe is known by
    [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[150,148,142]); for(let t=.2;t<.95;t+=.25){ const p=[BLX+(HX-HW-BLX)*t,(HT-1)*t,z]; L.push([bg(p,[HX-HW,p[1],z],.13,.13,4),c()]); } });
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
    for(let y=BT+.6;y<HT;y+=.5) bb(L,HX+HW+.4,HX+HW+.48,y,y+.07,HZ+HW-1.5,HZ+HW-.8,DK); [-1.5,-.8].forEach(o=>bb(L,HX+HW+.4,HX+HW+.5,BT+.2,HT+.4,HZ+HW+o-.04,HZ+HW+o+.04,DK));
    [12,24].forEach(y=>{ bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110]); });
    // skip in the shaft, half way up
    // (each skip is its own group so the anim can run them up and down the shaft)
    [[25,28.6,HZ-2.3,HZ-.7,[214,170,46]],[26.5,30,HZ+.7,HZ+2.3,[200,154,40]]].forEach(([y0,y1,z0,z1,q],i)=>{ const K=[],g=H.group(0,0,0); g.name='skip'+i; bb(K,SX+SR-.9,SX+SR+.7,y0,y1,z0,z1,q); add(H.merge(K),m.any,0,0,0,g); });
    mesh(L);
    SZ.forEach((z,i)=>wheel(H,SX,SY,HZ+z,SR,{name:'sheave'+i}));
    // team bands: a girt band high on the tower, warning lights on the crane beam
    trim(face('x',HX+HW+.36),HZ-HW,HZ+HW,HT-3,.2); trim(face('z',HZ+HW+.36),HX-HW,HX+HW,HT-3,.2);
    [HZ-3.1,HZ+3.1].forEach(z=>add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,SY+SR+1.95,z));
    // iron cresting and a finial over the wheels
    { const y=SY+SR+1.7; C.crest([HX,y,HZ-3],[HX,y,HZ+3],{h:.75,q:C.IRON[1],step:.75}); C.epi(HX,y,HZ,1.0); } }

  // ---------- brick shaft tower over the shaft mouth: cage door, rail track out to the yard ----------
  { const x0=TX0,x1=TX1,z0=TZ0,z1=TZ1,FX=face('x',x1),FZ=face('z',z1); shaft(H,C);
    shutter(FX,HZ-1.6,HZ+1.6,.1,4.2,[122,142,130]); hazard(FX,HZ-2.2,HZ-1.6,0,4.3,0,.5,1); hazard(FX,HZ+1.6,HZ+2.2,0,4.3,0,.5,1); FX.bx(HZ-2.4,HZ+2.4,4.3,4.8,0,.8,m.steel);
    const L=[],Q=[]; FZ.bx(HX-1.6,HX+1.6,0,4.2,0,.1,m.black); for(let i=0;i<8;i++) FZ.bb(L,HX-1.4+i*.36,HX-1.24+i*.36,.1,3.9,.1,.24,[200,206,208]); FZ.bb(L,HX-1.9,HX+1.9,4.0,4.45,0,.5,C.CREAM[0]);
    // narrow-gauge track from the cage, one ore car on it
    [-.5,.5].forEach(o=>bb(L,x1,x1+6.4,0,.18,HZ+o-.06,HZ+o+.06,[110,114,116])); for(let i=0;i<9;i++) bb(L,x1+.2+i*.7,x1+.5+i*.7,0,.08,HZ-.8,HZ+.8,[96,80,64]); bb(L,x1+2.6,x1+4.6,.4,1.6,HZ-.75,HZ+.75,[214,170,46]); bb(L,x1+2.7,x1+4.5,1.6,1.9,HZ-.65,HZ+.65,pick(ORE)); [[x1+3.0],[x1+4.2]].forEach(([x])=>[-1,1].forEach(s=>L.push([at(cy(.3,.3,.12,10),x,.32,HZ+s*.5,PI/2),[40,42,44]])));
    [[FX,HZ+2.9,3.4],[FZ,HX-2.5,3.4]].forEach(([F,s,yy])=>{ F.bb(L,s-.35,s+.35,yy,yy+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,yy-.12,yy,.12,.84,LT); });
    mesh(L); mesh(Q,m.sign); trim(FX,z0+.8,z1-.8,BT-1.5,.42); C.hsign(face('z',TZ1+.4),HX,BT-2.15,'FOSSE',{size:1.35,pad:.36}); }

  // ---------- ore bin house on the headframe, hopper and chute below ----------
  { const FX=face('x',OX1),FZ=face('z',OZ1),L=[]; block(OX0,OX1,OZ0,OZ1,OY0,OY1,m.clad); C.seamroof(RF.bin);
    { const wz=[[OX0+2.1,OY1-1.7]]; corr(H,FX,OZ0+.1,OZ1-.1,OY0+.1,OY1-.1,{holes:[[OZ0+.5,OZ1-.5,OY1-2.4,OY1-1.0]]}); glaze(FX,OZ0+.5,OZ1-.5,OY1-2.4,OY1-1.0,4,1,{warm:.25}); corr(H,FZ,OX0+.1,OX1-.1,OY0+.1,OY1-.1,{holes:C.holes(wz,1.6,1.5)}); C.fenetres(FZ,wz,1.5,1.4,{style:'plain',k:.7}); corr(H,flip(face('z',OZ0)),OX0+.1,OX1-.1,OY0+.1,OY1-.1); }
    frustum([[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],OY0-.4,OY0,m.dark);
    frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0-.4,m.plateG);
    // support legs, a diagonal each side, the chute
    [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1)); L.push([bg([x,.5,z],[OX0,OY0-.6,z],.12,.12,4),ST[1]]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]); });
    bb(L,OX0+1.6,OX1-1.4,OY0-6,OY0-4,HZ-.5,HZ+.5,[176,182,184]);
    // corner trims, ladder, lamp
    [OZ0,OZ1].forEach(z=>bb(L,OX1-.1,OX1+.2,OY0,OY1,z-.15,z+.15,W)); [OX0,OX1].forEach(x=>bb(L,x-.15,x+.15,OY0,OY1,OZ1-.1,OZ1+.2,W));
    mesh(L); trim(FX,OZ0,OZ1,OY0+1.1,.35); trim(FZ,OX0,OX1,OY0+1.1,.35); }

  // ---------- inclined conveyor gallery from the bin house out over the ore heap ----------
  { const L=[],A=V(...CA),B=V(...CB),d=B.clone().sub(A),len=d.length(),u=d.clone().normalize(),s=V(-u.z,0,u.x).normalize(),up=new THREE.Vector3().crossVectors(s,u).normalize(), P=(t,a,b)=>A.clone().addScaledVector(u,t).addScaledVector(s,a).addScaledVector(up,b).toArray();
    lattice(L,CA,CB,up.toArray(),s.toArray(),.75,[176,182,186],.1);
    // roof hood of small sheets and a belt with ore on it
    const n=Math.round(len/1.3); for(let i=0;i<n;i++){ [-1,1].forEach(k=>{ const p=P((i+.5)*len/n,k*.55,1.25), R=new THREE.Matrix4().makeRotationAxis(u,k*.42); const G=GEO(1.24,.12,1.15).applyMatrix4(new THREE.Matrix4().makeBasis(u,up,s)).applyMatrix4(R).translate(...p); L.push([G,shade(pick(C.ZINC),.25)]); }); }
    { const M=new THREE.Matrix4().makeBasis(u,up,s),k=Math.round(len/.52),e=len/k; for(let i=0;i<k;i++) [-1,1].forEach(sd=>{ const g=GEO(e-.03,1.75,.1).applyMatrix4(M).translate(...P((i+.5)*e,sd*(.86+(i%2)*.06),.35)); L.push([g,shade(pick(CORR),.22)]); if(i%4===2) L.push([GEO(.62,.66,.1).applyMatrix4(M).translate(...P((i+.5)*e,sd*.95,.62)),C.WHITE],[GEO(.42,.46,.12).applyMatrix4(M).translate(...P((i+.5)*e,sd*.98,.62)),[62,98,110]]); }); for(let i=0;i<n;i++) L.push([GEO(len/n-.04,.1,1.7).applyMatrix4(M).translate(...P((i+.5)*len/n,0,-.5)),shade([96,102,106],.2)]); }
    // trestle under the lower third, head pulley and discharge hood over the heap
    const T=P(len*.62,0,-.8); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>{ L.push([bg([T[0]+a,0,T[2]+b],[T[0]+a*.5,T[1],T[2]+b*.5],.18,.18,4),shade(ST[0],.1)]); bb(L,T[0]+a-.5,T[0]+a+.5,0,.4,T[2]+b-.5,T[2]+b+.5,[150,148,142]); }); for(let y=3;y<T[1];y+=3) L.push([bg([T[0]-1,y,T[2]-1],[T[0]+1,y,T[2]+1],.08,.08,4),ST[1]],[bg([T[0]+1,y,T[2]-1],[T[0]-1,y,T[2]+1],.08,.08,4),ST[1]]);
    bb(L,PX-1.2,PX+1.2,PH+2.2,PH+4.6,PZ-1.2,PZ+1.2,[200,206,208]); L.push([at(cy(.5,.5,1.8,10),PX,PH+3.4,PZ,PI/2,Math.atan2(u.x,u.z),0),[60,64,66]]); mesh(L); }

  // ---------- ore heap: a cone of broken rock under the gallery ----------
  { const L=[]; add(new THREE.ConeGeometry(PR,PH,18),m.dark,PX,PH/2,PZ).scale.set(1,1,1); for(let i=0;i<420;i++){ const a=i*2.399,r=PR*Math.sqrt((i+.5)/420),y=PH*(1-r/PR); L.push([at(GEO(.55+(i%5)*.12,.35+(i%3)*.12,.5+(i%4)*.1),PX+Math.cos(a)*r,Math.max(.15,y-.1),PZ+Math.sin(a)*r,i*.7,i*1.1,i*.3),shade(pick(ORE),.35)]); } mesh(L); }

  // ---------- winder house: brick, tall arched windows, slate roof ----------
  { const FX=face('x',WX1),FZ=face('z',WZ1); winder(H,C); C.seamroof(RF.w); C.cheminee(CHM[0],CHM[1],WE,16.6,{w:1.0,d:2.6,cols:C.NBRICK});
    const L=[],Q=[]; FX.bb(L,HZ-3,HZ+3,WE-.75,WE-.45,0,.65,DK); FX.bb(L,HZ-2.7,HZ+2.7,WE-2.6,WE-2.3,0,.5,C.CREAM[0]); FZ.bb(L,WDR-1.15,WDR+1.15,.1,3.1,0,.28,W); FZ.bb(L,WDR-.9,WDR+.9,.15,2.85,.2,.36,C.DOOR); FZ.bb(L,WDR-1.5,WDR+1.5,3.3,3.5,0,1.3,shade(C.SLATE[0],.1));
    [[FZ,WDR,8.9]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); }); pipe(L,[[WX1+.62,WE-.2,WZ1-.9],[WX1+.62,.2,WZ1-.9]],.13,W);
    // winding wheel sign in the brick gable
    { const s=WDR,y=12.0; for(let i=0;i<14;i++){ const t=i/14*2*PI; FZ.bb(L,s+Math.sin(t)*.95-.2,s+Math.sin(t)*.95+.2,y+Math.cos(t)*.95-.2,y+Math.cos(t)*.95+.2,.14,.34,C.CREAM[0]); } for(let i=0;i<6;i++){ const t=i/6*2*PI; FZ.bar(L,[s,y],[s+Math.sin(t)*.9,y+Math.cos(t)*.9],.12,.3,C.CREAM[1]); } }
    mesh(L); mesh(Q,m.sign); }

  // ---------- camp: two storeys of modular cabins with an outside stair and walkway ----------
  { const L=[],Q=[];
    cabin(H,C,KX0,KX1,KZ0,KZ0+2.9,0,{n:4}); cabin(H,C,KX0,KX1,KZ0+3.1,KZ1,0,{n:4}); cabin(H,C,KX0,KX1-2.4,KZ0+1.4,KZ1-1.6,KH,{n:3}); C.seamroof(RF.cab); C.cheminee(KX0+2,KZ0+2.7,KH*2+.3,8.7,{w:.6,d:1.15});
    // outside stair to the upper unit, walkway with rails
    for(let i=0;i<10;i++) bb(L,KX1+.1,KX1+1.5,i*.31,i*.31+.14,KZ1-(i+1)*.42,KZ1-i*.42+.05,[150,156,160]); L.push([bg([KX1+1.55,0,KZ1],[KX1+1.55,KH,KZ1-4.2],.07,.07,4),DK],[bg([KX1+1.55,1.1,KZ1],[KX1+1.55,KH+1.1,KZ1-4.2],.05,.05,4),YEL]); bb(L,KX1,KX1+1.6,KH-.15,KH+.05,KZ1-5.6,KZ1-4.2,[120,126,130]); bb(L,KX1-2.4,KX1,KH-.15,KH+.05,KZ0+1.4,KZ1-1.6,[120,126,130]); [[KX1-.1,KZ0+1.4,KX1-.1,KZ1-1.6]].forEach(([a,b,c,d])=>{ [.55,1.1].forEach(h=>L.push([bg([a,KH+h,b],[c,KH+h,d],.05,.05,4),YEL])); for(let z=b;z<=d+.01;z+=1.2) L.push([bg([a,KH,z],[a,KH+1.1,z],.05,.05,4),YEL]); });
    { const F=face('x',KX1),s=KZ1-5.0; F.bb(L,s-.6,s+.6,.3,2.5,.12,.24,W); F.bb(L,s-.42,s+.42,.35,2.3,.2,.32,C.DOOR); }
    [KX0+5,KX1-1.4].forEach(x=>{ bb(L,x-.4,x+.4,KH*.6,KH*.6+.3,KZ1,KZ1+.9,DK); bb(Q,x-.32,x+.32,KH*.6-.12,KH*.6,KZ1+.12,KZ1+.84,LT); });
    mesh(L); mesh(Q,m.sign); }

  // ---------- yard: mine ventilation fan with its flared stack, transformer, haul truck, loader, drums ----------
  { const L=[]; const fx=-5.6,fz=-12.2; bb(L,fx-2.6,fx+2.6,0,.4,fz-2.4,fz+2.4,[160,158,152]); L.push([at(cy(1.5,1.5,3.6,16),fx-.4,2.0,fz,0,0,PI/2),[176,182,186]],[at(cy(1.0,1.0,1.2,12),fx-2.7,2.0,fz,0,0,PI/2),[60,96,140]]);
    for(let i=0;i<6;i++){ const r0=1.5+i*.32,r1=1.5+(i+1)*.32; L.push([at(new THREE.CylinderGeometry(r1,r0,1.3,18,1,true),fx+1.8,1.6+i*1.32+.65,fz),shade([196,202,204],.2)]); } add(cy(3.3,3.3,.3,18),m.dark,fx+1.8,9.6,fz); add(new THREE.CylinderGeometry(3.2,1.45,7.8,18),m.black,fx+1.8,5.5,fz);
    bb(L,fx+.6,fx+3,0,2.6,fz-1.2,fz+1.2,[176,182,186]);
    // transformer and switch cabinet by the winder house
    bb(L,-16.4,-12.4,0,.4,-12.2,-9.2,[160,158,152]); bb(L,-15.8,-13.4,.4,3,-11.8,-9.6,[106,122,108]); for(let i=0;i<5;i++) bb(L,-13.4,-13.1,.8,2.6,-11.6+i*.45,-11.4+i*.45,[124,140,126]); [-15.2,-14.4,-13.6].forEach(x=>L.push([at(cy(.14,.18,1.2,8),x,3.6,-10.7),[200,190,170]])); bb(L,-12.2,-10.6,.4,2.6,-11.8,-10.2,[176,182,184]);
    drum(L,10.6,3.4,BLU); drum(L,11.8,3.9,RED); drum(L,10.9,4.8,BLU); mesh(L); }
  // haul truck with a load of ore, headed out of the yard
  { const T=[],Y=[226,168,40],Y2=[200,146,32],BK=[30,30,30]; bb(T,-4.4,3.4,1.5,2.3,-1.6,1.6,[60,62,64]); bb(T,1.8,4.2,2.3,3.4,-2.2,2.2,Y2); bb(T,2.2,4.0,3.4,5.0,-2.2,-.6,Y); bb(T,2.3,3.9,3.9,4.8,-2.25,-.7,[92,148,162]); bb(T,4.0,4.3,2.4,3.3,-1.8,1.8,[54,56,58]);
    bb(T,-4.8,2.2,2.3,2.7,-2.5,2.5,Y2); [-1,1].forEach(k=>bb(T,-4.8,2.2,2.7,4.4,k*2.5-.2,k*2.5+.2,Y)); bb(T,1.8,2.3,2.7,4.4,-2.6,2.6,Y); bb(T,1.8,2.6,4.4,5.4,-2.7,2.7,Y2); for(let i=0;i<5;i++) bb(T,-4.6+i*1.4,-4.4+i*1.4,2.4,4.4,-2.8,2.8,Y2); bb(T,-4.9,-4.5,2.4,3.4,-2.6,2.6,Y2);
    for(let i=0;i<60;i++) T.push([at(GEO(.55,.4,.5),-4.2+(i%10)*.65,4.3+((i*7)%5)*.12,-2.1+((i*3)%7)*.66,i,i*2,i*3),shade(pick(ORE),.3)]);
    [[2.6,1.15,.9],[-2.8,1.15,1.6]].forEach(([x,r,o])=>[-1,1].forEach(s=>{ T.push([at(cy(r,r,o*.9,16),x,r,s*(1.7+o*.4),PI/2),BK],[at(cy(r*.5,r*.5,o*.9+.06,12),x,r,s*(1.7+o*.4),PI/2),[200,160,50]]); }));
    bb(T,4.1,4.25,2.9,3.2,-1.4,1.4,[255,240,200]); place(T,9.8,10.6,-.18,1.0); }
  // small wheel loader working the heap
  { const P=[],Y=[226,168,40],BK=[30,30,30]; bb(P,-2.4,1.4,.9,2.0,-1.0,1.0,Y); bb(P,-2.2,-.8,2.0,2.4,-.9,.9,[52,58,62]); bb(P,-.9,.8,2.0,3.6,-.85,.85,[92,148,162]); bb(P,-1.1,1.0,3.6,3.85,-1.0,1.0,Y); wheels(P,[[-1.6,-1.1],[-1.6,1.1],[1.0,-1.1],[1.0,1.1]],.85,.55); [-.7,.7].forEach(o=>P.push([bg([1.0,2.0,o],[3.3,1.2,o],.18,.16,4),Y])); bb(P,3.1,3.5,.2,1.9,-1.3,1.3,[90,88,84]); bb(P,3.5,4.4,.2,.4,-1.3,1.3,[90,88,84]); place(P,7.2,-13.2,0,1.1); }
  tufts([[-17.8,9.6],[-1.2,15.4],[16.8,4],[18.2,-6],[-8,-15.6]]);
},
// 1: shaft collar poured, first headframe columns, back-leg footings, winder house slab and first steel, rope reel and steel on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,at,cy,shade,pick,PRIMER,YEL,PI,add}=H, C=FK(H);
  block(HX-HW-1,HX+HW+1,HZ-HW-1,HZ+HW+1,0,.6,m.slab); { const o={h:.75}, hz=[[HX-1.6,HX+1.6,0,3]], hx=[[HZ-2.3,HZ+2.3,0,3]]; C.rustic(face('x',TX1),TZ0,TZ1,.02,1.5,{...o,holes:hx}); C.rustic(face('z',TZ1),TX0,TX1,.02,1.5,{...o,holes:hz}); C.rustic(C.flip(face('x',TX0)),TZ0,TZ1,.02,1.5,o); C.rustic(C.flip(face('z',TZ0)),TX0,TX1,.02,1.5,o); C.brick(face('z',TZ1),TX0,HX-1.6,1.5,3.2,{}); C.brick(face('x',TX1),2.3,TZ1,1.5,2.6,{}); [[TX0+.1,HX-1.6,TZ1-.5,TZ1-.05]].forEach(q=>block(...q,.5,3.1,m.slab)); }
  add(cy(2.2,2.2,.3,20),m.black,HX,.5,HZ); tower(H,{upto:4.6,cols:PRIMER,brace:0});
  const L=[]; [HZ-HW,HZ+HW].forEach(z=>bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[150,148,142]));
  block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); C.rustic(face('z',WZ1),WX0,WX1,.02,1.3,{h:.65,holes:[[WDR-1.2,WDR+1.2,0,3]]}); C.rustic(face('x',WX1),WZ0,WZ1,.02,1.3,{h:.65}); steelframe(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,WE,{nx:2,nz:4,floors:1,upto:.4});
  // cable reel for the winding rope, primed sections, a cabin delivered
  [[9.6,8.6]].forEach(([x,z])=>{ L.push([at(cy(1.8,1.8,.24,20),x,1.8,z-1.1,PI/2),[150,104,60]],[at(cy(1.8,1.8,.24,20),x,1.8,z+1.1,PI/2),[150,104,60]],[at(cy(1.25,1.25,2.0,16),x,1.8,z,PI/2),[40,40,42]]); bb(L,x-1.2,x+1.2,0,.3,z-1.4,z+1.4,[96,80,64]); });
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,-15+i*.55,-14.5+i*.55,.5+k*.36,.82+k*.36,1.4,4.4,shade(pick(C.NBRICK),.2)); for(let i=0;i<8;i++) bb(L,6,14,(i>>1)*.42,(i>>1)*.42+.36,2.6+(i%2)*.7,3.0+(i%2)*.7,shade(pick(PRIMER),.3)); for(let k=0;k<5;k++) bb(L,-16,-11,.5+k*.22,.68+k*.22,-6,-3.6,shade(pick(C.SLATE),.2));
  [[HX+HW+1.4,HZ+HW+1.4],[HX-HW-1.4,HZ+HW+1.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  cabin(H,C,KX0,KX1,KZ0+3.1,KZ1,0,{n:4}); siteboard(12.6,12.6,0);
},

// 2: headframe tower two thirds up with the back legs climbing to meet it, winder house walls and frame, bin house steel
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER,glaze}=H, C=FK(H), RF=RFS(C);
  block(HX-HW-1,HX+HW+1,HZ-HW-1,HZ+HW+1,0,.6,m.slab); tower(H,{upto:24}); shaft(H,C,{up:12.4,glass:0,top:0}); scaffold(face('z',TZ1),TX0+.1,TX1-.1,12.6);
  const L=[],c=()=>shade(pick(ST),.18); [HZ-HW,HZ+HW].forEach(z=>{ const t=.55; L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*t,(HT-1)*t,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[150,148,142]); }); for(let t=.15;t<.55;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); }
  [24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110])); mesh(L);
  steelframe(OX0,OX1,OZ0,OZ1,OY1,{nx:1,nz:1,floors:2,brace:0});
  { block(WX0,WX1,WZ0,WZ1,0,.5,m.slab); const o={bands:[2.6]}, F=face('z',WZ1),X=face('x',WX1),up=4.4; C.rustic(F,WX0,WX1,.02,1.3,{h:.65,holes:[[WDR-1.2,WDR+1.2,0,3]]}); C.rustic(X,WZ0,WZ1,.02,1.3,{h:.65}); [[WX0,WX1,WZ1-.5,WZ1-.05],[WX1-.5,WX1-.05,WZ0,WZ1],[WX0+.05,WX0+.5,WZ0,WZ1],[WX0,WX1,WZ0+.05,WZ0+.5]].forEach((q,i)=>i?block(...q,.4,up-.1,m.slab):[[WX0+.1,WDR-1.2],[WDR+1.2,WX1-.1]].forEach(([a,b])=>block(a,b,WZ1-.5,WZ1-.05,.4,up-.1,m.slab))); C.brick(F,WX0,WX1,1.3,up,{...o,holes:[[WDR-1.2,WDR+1.2,0,3.2]]}); C.brick(X,WZ0,WZ1,1.3,up,o); C.brick(C.flip(face('x',WX0)),WZ0,WZ1,.05,up,{len:1.7,h:.6}); C.brick(C.flip(face('z',WZ0)),WX0,WX1,.05,up,{len:1.7,h:.6}); } steelframe(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,WE,{nx:2,nz:4,floors:1,brace:0,cols:C.WOOD}); C.roofframe({...RF.w,step:2.3}); scaffold(face('z',WZ1),WX0+.2,WX1-.2,WE-1);
  cabin(H,C,KX0,KX1,KZ0,KZ0+2.9,0,{n:4}); cabin(H,C,KX0,KX1,KZ0+3.1,KZ1,0,{n:4});
  siteboard(12.6,12.6,0);
},

// 3: headframe topped out with one wheel up and the other still on the ground, bin house clad, gallery steel without its belt, winder house roofed
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,glaze,trim,flat,roof,extrude,root,lattice,V,THREE,YEL,frustum}=H, C=FK(H), RF=RFS(C);
  tower(H); const L=[],c=()=>shade(pick(ST),.18);
  [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[HX-HW,HT-1,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[150,148,142]); }); for(let t=.15;t<.95;t+=.2){ const x=BLX+(HX-HW-BLX)*t,y=(HT-1)*t; L.push([bg([x,y,HZ-HW],[x,y,HZ+HW],.15,.15,4),c()]); }
  bb(L,HX-HW-.6,HX+HW+.6,HT,HT+.35,HZ-HW-.6,HZ+HW+.6,[96,104,110]); [24].forEach(y=>bb(L,HX-HW,HX+HW,y-.25,y,HZ-HW,HZ+HW,[96,104,110]));
  SZ.forEach(z=>{ [-1,1].forEach(k=>bb(L,SX-.7,SX+.7,HT+.35,SY-.3,HZ+z+k*.55-.2,HZ+z+k*.55+.2,[214,170,46])); bb(L,SX-1.1,SX+1.1,HT+.35,HT+.9,HZ+z-.9,HZ+z+.9,DK); });
  [HZ-2.9,HZ+2.9].forEach(z=>bb(L,HX-.2,HX+.2,HT+.35,SY+SR+1.2,z-.2,z+.2,c())); bb(L,HX-.3,HX+.3,SY+SR+1.2,SY+SR+1.7,HZ-3.1,HZ+3.1,WH);
  // the hook of the sheave crane holds no wheel yet; the second wheel waits on cribbing in the yard
  bb(L,9.4,13.8,0,.5,3.6,7.4,[96,80,64]); bb(L,9.6,13.6,.5,.8,3.8,7.2,[110,92,74]); mesh(L);
  wheel(H,SX,SY,HZ+SZ[0],SR); wheel(H,11.6,1.15,5.5,SR,{nv:[0,1,0],av:[1,0,0]});
  // brick tower and bin house closed in, the gallery steel standing on its trestle
  shaft(H,C); { const B=[]; face('z',TZ1).bb(B,HX-1.6,HX+1.6,.1,4.2,0,.06,[20,18,16]); face('x',TX1).bb(B,HZ-2.3,HZ+2.3,.1,4.9,0,.06,[20,18,16]); mesh(B); }
  block(OX0,OX1,OZ0,OZ1,OY0,OY1,m.clad); corr(H,face('x',OX1),OZ0+.1,OZ1-.1,OY0+.1,OY1-.1); corr(H,face('z',OZ1),OX0+.1,OX1-.1,OY0+.1,OY1-3); C.roofframe({...RF.bin,step:1}); frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0,m.plateG);
  { const G=[]; [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>bb(G,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1))); lattice(G,CA,[CA[0]+(CB[0]-CA[0])*.7,CA[1]+(CB[1]-CA[1])*.7,CA[2]+(CB[2]-CA[2])*.7],[0,1,0],[1,0,0],.75,[168,84,52],.1); const A=V(...CA),B=V(...CB),T=A.clone().lerp(B,.62); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>G.push([bg([T.x+a,0,T.z+b],[T.x+a*.5,T.y-.8,T.z+b*.5],.18,.18,4),shade(ST[0],.1)])); mesh(G); }
  // winder house walls up, roof sheets on half, scaffold on the gable
  winder(H,C,{glass:0}); C.roofframe({...RF.w,step:1.4,part:.5}); scaffold(face('z',WZ1),WX0+.2,WX1-.2,WE+.6);
  cabin(H,C,KX0,KX1,KZ0,KZ0+2.9,0,{n:4}); cabin(H,C,KX0,KX1,KZ0+3.1,KZ1,0,{n:4}); cabin(H,C,KX0,KX1-2.4,KZ0+1.4,KZ1-1.6,KH,{n:3,glass:0}); C.roofframe({...RF.cab,step:1.2});
  siteboard(12.6,12.6,0);
},

// 1: hit hard: the headframe snapped at mid height and lies across the yard with its wheels, winder house burnt out, gallery down
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,lattice,mesh,bb,bg,shade,pick,trim,add,THREE}=H, C=FK(H), RF=RFS(C);
  scorch(-17,18,-16,15); tower(H,{upto:19.5,cols:SOOT}); const L=[],c=()=>shade(pick(SOOT),.18);
  [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+(HX-HW-BLX)*.5,(HT-1)*.5,z],.42,.42,6),c()]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[110,106,100]); });
  // the top half of the frame lies across the yard toward the back, deck and one wheel at its end
  const a=[HX+.5,19,HZ-1], b=[HX+4.4,2.6,-11.2]; lattice(L,a,b,[1,0,0],[0,.72,.69],HW*.92,SOOT[0],.34); bb(L,HX+1.4,HX+8.6,0,2.2,-14.2,-9.6,[64,62,60]); mesh(L);
  wheel(H,HX+5,3.1,-13.6,SR,{q:[150,112,40],nv:[.94,.34,0],av:[0,1,0]}); wheel(H,-3.6,.4,-6.8,SR,{q:[150,112,40],nv:[.2,1,.1],av:[1,0,0]});
  // collar house cracked, bin house torn off and lying at the foot, gallery fallen onto the heap
  block(TX0,TX1,TZ0,TZ1,0,.6,m.deck); { const o={bands:TBAND,rough:1.6}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>8.4+s*.7,{...o,holes:[[HZ-2,HZ+2,0,4.6],...C.archholes(TWX,1.25,3)]}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>13.4-Math.max(0,HX-s)*2.2,{...o,holes:[[HX-1.6,HX+1.6,0,4.2],...C.archholes(TWIN,1.6,3)]}); C.brokenwall(C.flip(face('x',TX0)),TZ0,TZ1,s=>7+s*.5,o); C.brokenwall(C.flip(face('z',TZ0)),TX0,TX1,s=>6.6,o); rubble(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,2.4,50,{ember:.1}); }
  const G=[]; rubble(OX0,OX1+2.4,OZ0-1,OZ1+1,2.8,70,{ember:.1}); for(let i=0;i<5;i++) G.push([H.at(H.GEO(1.15,1.6,.14),OX1+1.2,1.2,OZ0+i*1.1,.3+i*.2,.4,.9-i*.15),shade(pick(SOOT),.3)]); G.push([bg([OX1+.8,3.4,HZ-1.4],[PX-1,1.2,PZ+3],.6,.6,4),[96,94,90]]); mesh(G);
  { const L2=[]; for(let i=0;i<300;i++){ const q=i*2.399,r=PR*Math.sqrt((i+.5)/300),y=PH*.85*(1-r/PR); L2.push([H.at(H.GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y-.1),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.85),.35)]); } mesh(L2); add(new THREE.ConeGeometry(PR,PH*.85,18),m.dark,PX,PH*.85/2,PZ); }
  // winder house and cabins: walls ragged and burnt, roof gone
  block(WX0,WX1,WZ0,WZ1,0,.6,m.deck); { const o={bands:WBAND,rough:1}; C.brokenwall(face('z',WZ1),WX0,WX1,s=>9.6-Math.max(0,s+14)*.7,{...o,holes:[[WDR-1.2,WDR+1.2,0,3.2],...C.archholes(WWZ,1.8,4)]}); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>s>-2.4&&s<2.4?3.4:8-Math.abs(s)*.15,{...o,holes:C.archholes(WWX,2.2,4.8)}); C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>9.4,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>8.8,o); C.brokenroof({...RF.w,y:WE-1.5,h:2.9,keep:.4,drop:8.2}); C.cheminee(CHM[0],CHM[1],0,13.6,{w:1.0,d:2.6,burnt:1}); }
  rubble(WX0+.5,WX1-.5,WZ0+.5,WZ1-.5,3,110,{ember:.1}); trim(face('z',WZ1+.1),WX0+.3,WX0+2.6,8.2,.3); C.tilefall(WX0+1,WX1+4,WZ0,WZ1-1,44,'slate');
  block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); broken(face('z',KZ1),KX0,KX1,s=>s<-8?2.6:1.2,{cols:C.burn(C.BLANC)}); broken(face('x',KX1),KZ0,KZ1,s=>2.2,{cols:C.burn(C.BLANC)}); broken(face('z',KZ0+3),KX0,KX1,s=>s<-7?3.2:1.6,{cols:C.burn(C.BLANC)}); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.6,60,{ember:.08}); C.tilefall(KX0,KX1,KZ0,KZ1,34,'tile',1.4);
},

// 2: low heap: headframe column stubs, one wheel flat on the ground, the ore heap spread out, slabs and rubble
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,at,GEO}=H, C=FK(H);
  scorch(-17,18,-16,15); tower(H,{upto:3.6,cols:SOOT,brace:0});
  const L=[]; L.push([bg([HX+3,1.0,HZ-3],[HX+5,2.0,-13.6],.42,.42,6),SOOT[1]],[bg([HX-3,.8,HZ-3],[HX+1.6,1.6,-13.4],.42,.42,6),SOOT[0]]); [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([BLX,0,z],[BLX+3,3.2,z],.42,.42,6),SOOT[2]]); bb(L,BLX-.9,BLX+.9,0,.6,z-.9,z+.9,[110,106,100]); });
  for(let i=0;i<260;i++){ const q=i*2.399,r=(PR+.2)*Math.sqrt((i+.5)/260),y=2.8*(1-r/(PR+.2)); L.push([at(GEO(.6+(i%5)*.12,.4,.55),PX+Math.cos(q)*r,Math.max(.15,y),PZ+Math.sin(q)*r,i*.7,i*1.1,i*.3),shade(pick(ORE).map(v=>v*.8),.35)]); } mesh(L);
  wheel(H,HX+4.6,.35,-9.6,SR,{q:[130,98,36],nv:[0,1,0],av:[1,0,0]});
  block(WX0,WX1,WZ0,WZ1,0,.5,m.deck); { const o={rough:.7}; C.brokenwall(C.flip(face('x',WX0)),WZ0,WZ1,s=>2.8,o); C.brokenwall(C.flip(face('z',WZ0)),WX0,WX1,s=>2.4,o); C.brokenwall(face('z',WZ1),WX0,WX1,s=>s<-15?2.4:.9,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>s>4?2:.8,o); C.brokenwall(face('z',TZ1),TX0,TX1,s=>2.6-Math.abs(s-HX)*.3,o); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>1.6+s*.2,o); C.brokenwall(C.flip(face('x',TX0)),TZ0,TZ1,s=>2.4,o); C.brokenwall(C.flip(face('z',TZ0)),TX0,TX1,s=>1.6,o); C.tilefall(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,60,'slate',2); C.tilefall(KX0,KX1,KZ0,KZ1,34,'tile',1.2); } rubble(WX0+.3,WX1-.3,WZ0+.3,WZ1-.3,2.4,150);
  block(HX-HW-.4,HX+HW+.4,HZ-HW-.4,HZ+HW+.4,0,.5,m.deck); rubble(HX-HW-.4,OX1+1,HZ-HW-.4,HZ+HW+.4,2.2,90); block(KX0,KX1,KZ0,KZ1,0,.4,m.deck); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,1.3,70);
},
}); }
