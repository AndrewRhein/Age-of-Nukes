// British mining camp (gb-mine), 2 × 2 tiles, finished building only: the same plan as `mine`. Kept: tall headframe with two winding wheels, back legs and ropes to
// the winder house, two skips, ore bin with its conveyor gallery to the heap, two-storey cabins, fan, haul truck and loader (named skip0/1, sheave0/1).
// British: a Victorian colliery. Headframe in dark green iron with cream wheels, a tall red-brick engine house with arched windows, coped slate gable and
// the name board, a square banded boiler chimney behind it, the cabins as a stock-brick terrace with slate roof and rows of pots, the bin in white boards.
{
const HX=2, HZ=0, HW=3, HT=36;                        // headframe: centre over the shaft, half width, sheave deck height
const SR=2.8, SY=HT+SR+.9, SZ=[-1.5,1.5], SX=HX-.4;   // winding wheels: radius, axle height, the two wheel planes, axle x
const BLX=-8.4;                                       // where the back legs reach the ground
const WX0=-17.5, WX1=-10, WZ0=-7, WZ1=7, WE=10.5, WR=13.2;   // winder house: box, low and high eaves of the mono-pitch roof
const OX0=HX+HW, OX1=HX+HW+4.2, OZ0=HZ-2.6, OZ1=HZ+2.6, OY0=12, OY1=21;   // ore bin house on the sunny side of the headframe
const PX=13.6, PZ=-11.4, PR=5.2, PH=6.4;              // ore heap
const CA=[OX1-.2,17.2,HZ-1.2], CB=[PX,PH+3.4,PZ];      // conveyor gallery from the bin house to over the heap
const KX0=-12.4, KX1=-2.4, KZ0=8.6, KZ1=14.6, KH=3.1;  // camp cabins, two storeys of modular units
const GN=[[40,88,67],[34,76,58],[48,100,77]], ST=GN, W=[232,230,222], DK=[40,42,44], LT=[255,226,160], WH=[232,222,192];
const ORE=[[104,98,92],[92,86,80],[118,110,100],[84,78,74],[126,104,88]]
;

// headframe tower: four box columns, girts and X bracing per panel, landings. upto cuts it part way, cols tints it
const tower=(H,{upto=HT,cols=ST,brace=1}={})=>{ const {bb,bg,shade,pick,mesh}=H, L=[], c=()=>shade(pick(cols),.18), T=Math.min(upto,HT);
  [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{ bb(L,HX+i*HW-.36,HX+i*HW+.36,0,T,HZ+j*HW-.36,HZ+j*HW+.36,c()); bb(L,HX+i*HW-.7,HX+i*HW+.7,0,.5,HZ+j*HW-.7,HZ+j*HW+.7,[150,148,142]); });
  for(let y=6;y<=T+.01;y+=6){ [[HZ-HW,HZ+HW]].forEach(([a,b])=>{ [a,b].forEach(z=>bb(L,HX-HW,HX+HW,y-.4,y,z-.22,z+.22,c())); [HX-HW,HX+HW].forEach(x=>bb(L,x-.22,x+.22,y-.4,y,a,b,c())); }); }
  if(brace) for(let y=0;y+6<=T+.01;y+=6){ const a=y+.3,b=y+5.7; [HZ-HW,HZ+HW].forEach(z=>{ L.push([bg([HX-HW,a,z],[HX+HW,b,z],.12,.12,4),c()],[bg([HX-HW,b,z],[HX+HW,a,z],.12,.12,4),c()]); }); [HX-HW,HX+HW].forEach(x=>{ L.push([bg([x,a,HZ-HW],[x,b,HZ+HW],.12,.12,4),c()],[bg([x,b,HZ-HW],[x,a,HZ+HW],.12,.12,4),c()]); }); }
  mesh(L); };
// winding wheel: rim of plates, spokes, hub. Normal nv picks its plane (default the x-y plane, axle along z)
const wheel=(H,x,y,z,r,{q=WH,spokes=10,nv=[0,0,1],av=[0,1,0],name=null}={})=>{ const {THREE,at,cy,GEO,bg,shade,mesh,PI}=H, L=[], n=28, N=new THREE.Vector3(...nv).normalize(), A=new THREE.Vector3(...av).normalize(), B=new THREE.Vector3().crossVectors(A,N).normalize(), C=new THREE.Vector3(x,y,z);
  const P=(t,k)=>C.clone().addScaledVector(A,Math.cos(t)*k).addScaledVector(B,Math.sin(t)*k), put=(g,t,k)=>{ const rad=A.clone().multiplyScalar(Math.cos(t)).addScaledVector(B,Math.sin(t)), tan=new THREE.Vector3().crossVectors(rad,N); g.applyMatrix4(new THREE.Matrix4().makeBasis(tan,rad,N)); const p=P(t,k); g.translate(p.x,p.y,p.z); return g; };
  for(let i=0;i<n;i++){ const t=i/n*2*PI; L.push([put(GEO(2*r*Math.tan(PI/n)+.02,.32,.5),t,r),shade(q,.12)],[put(GEO(2*r*Math.tan(PI/n),.16,.62),t,r-.22),[40,42,44]]); }
  for(let i=0;i<spokes;i++){ const t=i/spokes*2*PI; L.push([bg(P(t,.4).toArray(),P(t,r-.3).toArray(),.09,.09,4),shade(q,.1)]); }
  const h=cy(.5,.5,.8,12).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z), k=cy(.2,.2,1.4,8).applyMatrix4(new THREE.Matrix4().makeBasis(A,N,B)).translate(x,y,z); L.push([h,[60,64,66]],[k,[150,156,160]]); if(name){ const g=H.group(x,y,z); g.name=name; H.add(H.merge(L),H.m.any,-x,-y,-z,g); } else mesh(L); };

registerBuilding({ id:'gb-mine', name:'British Mining Camp', role:'Hoists ore from a deep shaft · 2 × 2 tiles', dist:96, ty:14, seed:83,
// in the game the winder runs: one skip rises in the headframe while the other drops, and the two winding wheels turn
// against each other with the ropes, then the winder reverses. The skips stay between the 24 m landing and the deck.
anim:{ frames:16, fps:6, run(root,t){ const d=2.3*(1-Math.cos(2*Math.PI*t))/2, a=d/SR;
  root.getObjectByName('skip0').position.y=d; root.getObjectByName('skip1').position.y=-d;
  root.getObjectByName('sheave0').rotation.z=a; root.getObjectByName('sheave1').rotation.z=-a; } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,extrude,frustum,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,lattice,pipe,YEL,RED,drum,wheels,place,tufts}=H;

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
  // ---------- collar house over the shaft mouth: red brick, white courses, arched cage doors, rail track ----------
  { const x0=HX-HW-.4,x1=HX+HW+.4,z0=HZ-HW-.4,z1=HZ+HW+.4,E=6.2,FX=face('x',x1),FZ=face('z',z1),o={x0,x1,z0,z1}; C.box(o,0,E,'red',{bands:[2.2,4.4],hx:[[HZ-1.7,HZ+1.7,0,4.6]],hz:[[HX-1.6,HX+1.6,0,4.5]]}); C.archwins(FX,[[HZ,.1]],3.2,4.5,{ring:C.PORT,glass:0,sill:0}); C.archwins(FZ,[[HX,.1]],3,4.4,{ring:C.PORT,glass:0,sill:0}); [[FX,z0,z1],[FZ,x0,x1]].forEach(([F,a,b])=>{ C.cornice(F,a,b,E+.35,{h:.7,d:.4,bs:.8}); C.teamline(F,a,b,E-.75,{h:.36,d:.32}); });
    { const S=[]; for(let i=0;i<4;i++) bb(S,x0+i*1.7,x0+(i+1)*1.7-.05,E,E+.3,z0,z1,shade(pick(C.LEAD),.12)); mesh(S); }
shutter(FX,HZ-1.6,HZ+1.6,.1,3.1,GN[1]);
    hazard(FX,HZ-2.25,HZ-1.75,0,3.4,0,.5,1); hazard(FX,HZ+1.75,HZ+2.25,0,3.4,0,.5,1);
    const L=[],Q=[]; for(let i=0;i<8;i++) FZ.bb(L,HX-1.4+i*.36,HX-1.24+i*.36,.1,3.1,.1,.24,GN[2]);
[-.5,.5].forEach(o=>bb(L,x1,x1+6.4,0,.18,HZ+o-.06,HZ+o+.06,[110,114,116])); for(let i=0;i<9;i++) bb(L,x1+.2+i*.7,x1+.5+i*.7,0,.08,HZ-.8,HZ+.8,[96,80,64]); bb(L,x1+2.6,x1+4.6,.4,1.6,HZ-.75,HZ+.75,GN[2]); bb(L,x1+2.7,x1+4.5,1.6,1.9,HZ-.65,HZ+.65,pick(ORE)); [[x1+3.0],[x1+4.2]].forEach(([x])=>[-1,1].forEach(s=>L.push([at(cy(.3,.3,.12,10),x,.32,HZ+s*.5,PI/2),[40,42,44]])));
    [[FX,HZ+2.8,3.9],[FZ,HX-2.6,3.9]].forEach(([F,s,yy])=>{ F.bb(L,s-.35,s+.35,yy,yy+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,yy-.12,yy,.12,.84,LT); });
    mesh(L); mesh(Q,m.sign); }

  // ---------- ore bin house on the headframe: white boards, small slate gable, hopper and chute below ----------
  { const FX=face('x',OX1),FZ=face('z',OZ1),L=[],P=[[HZ-1.2,18.4],[HZ+1.2,18.4]],Y=20.4,h=2; block(OX0,OX1,OZ0,OZ1,OY0,Y,m.white); C.sash(FX,P,1.3,1.8,{head:'plain',nx:3,ny:3,warm:.4}); C.boards(FX,OZ0,OZ1,OY0+.05,Y+h,{cols:C.STUC,w:.46,holes:C.holes(P,1.3,1.8),top:z=>Y+h-h/2.95*Math.abs(z-HZ)-.15}); [[FZ],[flip(face('z',OZ0))]].forEach(([F])=>C.boards(F,OX0,OX1,OY0+.05,Y,{cols:C.STUC,w:.46}));
    C.seamroof({x0:OX0+.3,x1:OX1,z0:OZ0,z1:OZ1,y:Y,h,over:.35,kind:'gable',ax:'x',mat:'welsh',fine:.72,band:0,s:.7}); [OZ0,OZ1].forEach(z=>bb(L,OX1-.1,OX1+.24,OY0,Y,z-.17,z+.17,GN[1])); [OX0+.1,OX1].forEach(x=>bb(L,x-.17,x+.17,OY0,Y,OZ1-.1,OZ1+.24,GN[1]));
frustum([[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],[[OX0,OZ0],[OX1,OZ0],[OX1,OZ1],[OX0,OZ1]],OY0-.4,OY0,m.dark);
    frustum([[OX0+1.4,HZ-.8],[OX1-1.2,HZ-.8],[OX1-1.2,HZ+.8],[OX0+1.4,HZ+.8]],[[OX0+.2,OZ0+.2],[OX1-.2,OZ0+.2],[OX1-.2,OZ1-.2],[OX0+.2,OZ1-.2]],OY0-4,OY0-.4,m.plateG);
    // support legs, a diagonal each side, the chute
    [[OX1-.3,OZ0+.3],[OX1-.3,OZ1-.3]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,0,OY0-.4,z-.3,z+.3,shade(ST[0],.1)); L.push([bg([x,.5,z],[OX0,OY0-.6,z],.12,.12,4),ST[1]]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]); });
    bb(L,OX0+1.6,OX1-1.4,OY0-6,OY0-4,HZ-.5,HZ+.5,GN[1]);
    mesh(L); C.teamline(FX,OZ0,OZ1,OY0+1.1,{h:.36,d:.32}); C.teamline(FZ,OX0,OX1,OY0+1.1,{h:.36,d:.32}); }

// ---------- inclined conveyor gallery from the bin house out over the ore heap ----------
  { const L=[],A=V(...CA),B=V(...CB),d=B.clone().sub(A),len=d.length(),u=d.clone().normalize(),s=V(-u.z,0,u.x).normalize(),up=new THREE.Vector3().crossVectors(s,u).normalize(), P=(t,a,b)=>A.clone().addScaledVector(u,t).addScaledVector(s,a).addScaledVector(up,b).toArray();
    lattice(L,CA,CB,up.toArray(),s.toArray(),.75,GN[2],.1);
    // roof hood of small sheets and a belt with ore on it
    const n=Math.round(len/1.3); for(let i=0;i<n;i++){ [-1,1].forEach(k=>{ const p=P((i+.5)*len/n,k*.55,1.25), R=new THREE.Matrix4().makeRotationAxis(u,k*.42); const G=GEO(1.24,.12,1.15).applyMatrix4(new THREE.Matrix4().makeBasis(u,up,s)).applyMatrix4(R).translate(...p); L.push([G,shade(pick(C.WELSH),.3)]); }); }
    for(let i=0;i<n*2;i++){ const p=P((i+.5)*len/(2*n),-.1,.85); L.push([at(GEO(.5,.28,.42),...p,i*.7,i*1.3,i*.5),shade(pick(ORE),.3)]); }
    for(let i=0;i<=n;i++){ const p=P(i*len/n,.85,1.05),q=P(i*len/n,.85,.45); L.push([bg(q,p,.04,.04,4),YEL]); } L.push([bg(P(0,.85,1.05),P(len,.85,1.05),.05,.05,4),YEL]);
    // trestle under the lower third, head pulley and discharge hood over the heap
    const T=P(len*.62,0,-.8); [[-1.1,-1.1],[1.1,-1.1],[-1.1,1.1],[1.1,1.1]].forEach(([a,b])=>{ L.push([bg([T[0]+a,0,T[2]+b],[T[0]+a*.5,T[1],T[2]+b*.5],.18,.18,4),shade(ST[0],.1)]); bb(L,T[0]+a-.5,T[0]+a+.5,0,.4,T[2]+b-.5,T[2]+b+.5,[150,148,142]); }); for(let y=3;y<T[1];y+=3) L.push([bg([T[0]-1,y,T[2]-1],[T[0]+1,y,T[2]+1],.08,.08,4),ST[1]],[bg([T[0]+1,y,T[2]-1],[T[0]-1,y,T[2]+1],.08,.08,4),ST[1]]);
    bb(L,PX-1.2,PX+1.2,PH+2.2,PH+4.6,PZ-1.2,PZ+1.2,GN[2]); L.push([at(cy(.5,.5,1.8,10),PX,PH+3.4,PZ,PI/2,Math.atan2(u.x,u.z),0),[60,64,66]]); mesh(L); }

  // ---------- ore heap: a cone of broken rock under the gallery ----------
  { const L=[]; add(new THREE.ConeGeometry(PR,PH,18),m.dark,PX,PH/2,PZ).scale.set(1,1,1); for(let i=0;i<420;i++){ const a=i*2.399,r=PR*Math.sqrt((i+.5)/420),y=PH*(1-r/PR); L.push([at(GEO(.55+(i%5)*.12,.35+(i%3)*.12,.5+(i%4)*.1),PX+Math.cos(a)*r,Math.max(.15,y-.1),PZ+Math.sin(a)*r,i*.7,i*1.1,i*.3),shade(pick(ORE),.35)]); } mesh(L); }
  // ---------- engine house: tall arched windows, rope slots, coped slate gable, name board, banded chimney ----------
  { const FX=face('x',WX1),FZ=face('z',WZ1),c=(WX0+WX1)/2,w=WX1-WX0,HR=4.4,ov=.55,G={ring:C.PORT,warm:.2,nx:3},A=[[-5.1,2.4],[5.1,2.4]],B=[[-1.55,1.2],[1.55,1.2]],D=[[c-1.85,2.4],[c+1.85,2.4]],RH=[[HZ-2.6,HZ+2.6,WE-2.4,WE-.7]],bands=C.courses(0,WE,2.6),L=[],Q=[];
    block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); C.archwins(FX,A,2.3,5.6,G); C.archwins(FX,B,1.7,4.2,G); C.archwins(FZ,D,2.3,5,G); C.wall(FX,WZ0,WZ1,.02,WE,'red',{bands,holes:[...RH,...C.archholes(A,2.3,5.6),...C.archholes(B,1.7,4.2)]}); C.wall(FZ,WX0,WX1,.02,WE,'red',{bands,holes:C.archholes(D,2.3,5)}); C.wall(flip(face('x',WX0)),WZ0,WZ1,.02,WE,'red',{bands}); C.wall(flip(face('z',WZ0)),WX0,WX1,.02,WE,'red',{bands});
    FX.bx(HZ-2.6,HZ+2.6,WE-2.4,WE-.7,0,.1,m.black); FX.bb(L,HZ-2.9,HZ+2.9,WE-.7,WE-.35,0,.9,W); FX.bb(L,HZ-2.9,HZ+2.9,WE-2.65,WE-2.4,0,.5,W); [WZ0+.45,WZ1-.45].forEach(s=>C.wall(FX,s-.45,s+.45,.02,WE,'red',{bands,len:.8,d0:.05,d1:.42}));
    C.seamroof({x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:HR,over:ov,kind:'gable',ax:'z',mat:'welsh',fine:.85,gable:'brick',gcols:C.RED}); C.gablend(FZ,c,w,WE,HR,{over:ov,n:2,round:1.2,y0:WE+.8}); C.hsign(face('z',WZ1+.3),c,9.25,'COLLIERY',{size:1.12,pad:.3}); C.chim(c,-4.6,WE+HR-1.2,WE+HR+2.6,{w:1,d:2.2,kind:'red'});
    [[FX,-3.4,4.6],[FX,3.4,4.6]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.9,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.84,LT); }); mesh(L); mesh(Q,m.sign);
    C.box({x0:-16.6,x1:-11,z0:-11.6,z1:-7,},0,4.4,'red',{bands:[2.2]}); C.seamroof({kind:'lean',A:[-11,4.4,-7],B:[-11,4.4,-11.9],C:[-16.8,6.4,-11.9],D:[-16.8,6.4,-7],mat:'welsh',fine:.8,band:0,s:.6}); C.millstack(-14.6,-10.4,27,2.7,{taper:.72,band:0}); }

  // ---------- cabins: stock-brick terrace, slate roof with pots, outside stair and gallery ----------
  { const L=[],x1=KX1-2.4,U={x0:KX0,x1,z0:KZ0+1.4,z1:KZ1-1.6},FZ=face('z',KZ1),FX=face('x',KX1),FU=face('z',U.z1),FV=face('x',x1),P=[-9.1,-7.2,-3.7].map(s=>[s,1.85]),T=[-11.2,-8.8,-6.3].map(s=>[s,KH+1.75]),o={head:'seg',nx:2,ny:3,warm:.35,k:.8},DS=[[-11.3],[-5.4]];
    C.sash(FZ,P,1,1.5,o); C.sash(FU,T,1,1.5,o); DS.forEach(([s],i)=>{ FZ.bb(L,s-.65,s+.65,0,2.45,0,.2,W); FZ.bb(L,s-.5,s+.5,.1,2.3,.18,.3,i?C.DRED:GN[1]); FZ.bb(L,s-.8,s+.8,0,.16,0,.8,[190,186,170]); }); const fd=[[KZ0+3,1.75]],up=[[(U.z0+U.z1)/2,KH+.05,KH+2.2]]; C.sash(FX,fd,1,1.5,o); FV.bb(L,up[0][0]-.5,up[0][0]+.5,KH+.05,KH+2.2,.1,.28,GN[1]);
    C.box({x0:KX0,x1:KX1,z0:KZ0,z1:KZ1},0,KH,'stock',{len:.85,h:.36,hz:[...C.holes(P,1,1.5),...DS.map(([s])=>[s-.65,s+.65,0,2.45])],hx:C.holes(fd,1,1.5)}); C.box(U,KH,KH*2,'stock',{len:.85,h:.36,hz:C.holes(T,1,1.5),hx:[[up[0][0]-.5,up[0][0]+.5,KH,KH+2.2]]}); [[FZ,KX0,KX1],[FX,KZ0,KZ1]].forEach(([F,a,b])=>F.bb(L,a-.1,b+.1,KH-.22,KH+.06,0,.24,W));
    { const S=[]; for(let i=0;i<8;i++) bb(S,KX0+i*1.25+.03,KX0+(i+1)*1.25-.03,KH,KH+.12,KZ0,KZ1,shade(pick(C.LEAD),.14)); mesh(S); } C.seamroof({...U,y:KH*2,h:1.9,over:.4,kind:'gable',ax:'x',mat:'welsh',fine:.75,band:0,s:.6,gable:'brick',gcols:C.STOCK}); C.teamline(FU,KX0,x1,KH*2-.3,{h:.28,d:.22}); [KX0+.5,-8.2].forEach(x=>C.chim(x,(U.z0+U.z1)/2,KH*2+.9,KH*2+3.1,{w:.75,d:1.7,pots:4,kind:'stock'}));
// outside stair to the upper unit, walkway with rails
    for(let i=0;i<10;i++) bb(L,KX1+.1,KX1+1.5,i*.31,i*.31+.14,KZ1-(i+1)*.42,KZ1-i*.42+.05,[150,156,160]); L.push([bg([KX1+1.55,0,KZ1],[KX1+1.55,KH,KZ1-4.2],.07,.07,4),DK],[bg([KX1+1.55,1.1,KZ1],[KX1+1.55,KH+1.1,KZ1-4.2],.05,.05,4),DK]); bb(L,KX1,KX1+1.6,KH-.15,KH+.05,KZ1-5.6,KZ1-4.2,[120,126,130]); bb(L,KX1-2.4,KX1,KH-.15,KH+.05,KZ0+1.4,KZ1-1.6,[120,126,130]); [[KX1-.1,KZ0+1.4,KX1-.1,KZ1-1.6]].forEach(([a,b,c,d])=>{ [.55,1.1].forEach(h=>L.push([bg([a,KH+h,b],[c,KH+h,d],.05,.05,4),DK])); for(let z=b;z<=d+.01;z+=1.2) L.push([bg([a,KH,z],[a,KH+1.1,z],.05,.05,4),DK]); });
    mesh(L); }

// ---------- yard: mine ventilation fan with its flared stack, transformer, haul truck, loader, drums ----------
  { const L=[]; const fx=-5.6,fz=-12.2; bb(L,fx-2.6,fx+2.6,0,.4,fz-2.4,fz+2.4,[160,158,152]); L.push([at(cy(1.5,1.5,3.6,16),fx-.4,2.0,fz,0,0,PI/2),GN[0]],[at(cy(1.0,1.0,1.2,12),fx-2.7,2.0,fz,0,0,PI/2),GN[1]]);
    for(let i=0;i<6;i++){ const r0=1.5+i*.32,r1=1.5+(i+1)*.32; L.push([at(new THREE.CylinderGeometry(r1,r0,1.3,18,1,true),fx+1.8,1.6+i*1.32+.65,fz),shade(GN[2],.2)]); } add(cy(3.3,3.3,.3,18),m.dark,fx+1.8,9.6,fz); add(new THREE.CylinderGeometry(3.2,1.45,7.8,18),m.black,fx+1.8,5.5,fz);
    bb(L,fx+.6,fx+3,0,2.6,fz-1.2,fz+1.2,GN[0]);
    drum(L,10.6,3.4,GN[0]); drum(L,11.8,3.9,RED); drum(L,10.9,4.8,GN[0]); mesh(L); }
// haul truck with a load of ore, headed out of the yard
  { const T=[],Y=[226,168,40],Y2=[200,146,32],BK=[30,30,30]; bb(T,-4.4,3.4,1.5,2.3,-1.6,1.6,[60,62,64]); bb(T,1.8,4.2,2.3,3.4,-2.2,2.2,Y2); bb(T,2.2,4.0,3.4,5.0,-2.2,-.6,Y); bb(T,2.3,3.9,3.9,4.8,-2.25,-.7,[92,148,162]); bb(T,4.0,4.3,2.4,3.3,-1.8,1.8,[54,56,58]);
    bb(T,-4.8,2.2,2.3,2.7,-2.5,2.5,Y2); [-1,1].forEach(k=>bb(T,-4.8,2.2,2.7,4.4,k*2.5-.2,k*2.5+.2,Y)); bb(T,1.8,2.3,2.7,4.4,-2.6,2.6,Y); bb(T,1.8,2.6,4.4,5.4,-2.7,2.7,Y2); for(let i=0;i<5;i++) bb(T,-4.6+i*1.4,-4.4+i*1.4,2.4,4.4,-2.8,2.8,Y2); bb(T,-4.9,-4.5,2.4,3.4,-2.6,2.6,Y2);
    for(let i=0;i<60;i++) T.push([at(GEO(.55,.4,.5),-4.2+(i%10)*.65,4.3+((i*7)%5)*.12,-2.1+((i*3)%7)*.66,i,i*2,i*3),shade(pick(ORE),.3)]);
    [[2.6,1.15,.9],[-2.8,1.15,1.6]].forEach(([x,r,o])=>[-1,1].forEach(s=>{ T.push([at(cy(r,r,o*.9,16),x,r,s*(1.7+o*.4),PI/2),BK],[at(cy(r*.5,r*.5,o*.9+.06,12),x,r,s*(1.7+o*.4),PI/2),[200,160,50]]); }));
    bb(T,4.1,4.25,2.9,3.2,-1.4,1.4,[255,240,200]); place(T,9.8,10.6,-.18,1.0); }
  // small wheel loader working the heap
  { const P=[],Y=[226,168,40],BK=[30,30,30]; bb(P,-2.4,1.4,.9,2.0,-1.0,1.0,Y); bb(P,-2.2,-.8,2.0,2.4,-.9,.9,[52,58,62]); bb(P,-.9,.8,2.0,3.6,-.85,.85,[92,148,162]); bb(P,-1.1,1.0,3.6,3.85,-1.0,1.0,Y); wheels(P,[[-1.6,-1.1],[-1.6,1.1],[1.0,-1.1],[1.0,1.1]],.85,.55); [-.7,.7].forEach(o=>P.push([bg([1.0,2.0,o],[3.3,1.2,o],.18,.16,4),Y])); bb(P,3.1,3.5,.2,1.9,-1.3,1.3,[90,88,84]); bb(P,3.5,4.4,.2,.4,-1.3,1.3,[90,88,84]); place(P,7.2,-13.2,0,1.1); }
  tufts([[-17.8,9.6],[-1.2,15.4],[16.8,4],[18.2,-6],[-8,-15.6]]);
} });
}
