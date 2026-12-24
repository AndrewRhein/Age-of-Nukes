// Russian radar station (ru-lab), 3 × 3 tiles: the same plan as `lab`. Kept: the one giant steerable dish on its yoke and turning house,
// carried by the concrete drum on the sunny side, the two-storey operations block with ribbon windows and the cable bridge, the generator
// shed, the two guyed masts and the transformers. Same names ('alidade', 'dish') and the same sweep in the game.
// Russian: a ribbed concrete drum and ops block with upright fins, dark green seamed metal roofs, a second small frame radar (a curved open
// grid on a turning cabin) on the ops roof, red and white bands on the masts, flues, rails and feed legs, a green turning house, the sign РЛС.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const DX=2.8, DZ=-3.0, DR=4.6, DH=9.4;                     // concrete drum: centre, radius, height
const AH=3.0, AY=DH+AH;                                      // alidade box on the drum, its top
const AXY=AY+4.8;                                            // elevation axis height
const YAW=-Math.PI/4, EL=.74;                                // dish looks toward +X+Z and up
const R=8.6, FOC=6.9, VX=1.8;                                // dish radius, focal length, vertex in front of the axis
const OX0=-16.0, OX1=-4.8, OZ0=1.4, OZ1=12.6, OE=8.6;        // operations block
const GX0=-15.4, GX1=-5.6, GZ0=-14.2, GZ1=-6.4, GE=5.2;      // generator shed
const MASTS=[[-13.6,-2.4,21],[11.8,-12.4,15]];                 // lattice masts: x, z, height
const PREC=[[176,174,166],[168,166,158],[184,182,174],[162,160,152]], SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]];
const DISH=[[226,228,224],[216,220,216],[234,236,232],[208,212,208]], DISHB=[[150,156,158],[140,146,150],[160,164,166]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const PCON=[[208,204,192],[199,195,183],[216,212,201],[190,186,174]], DG=[[50,80,62],[44,72,56],[58,90,70],[40,65,51],[54,84,65]], RD=[196,48,36], WT=[232,230,222], HOUSE=[130,154,136];
// sheet-metal roofs, shared by all states
const RF={ ops:{x0:OX0+.3,x1:OX1-.3,z0:OZ0+.3,z1:OZ1-.3,y:OE,h:1.4,run:1.7,over:.95,kind:'skirt',tw:.8,th:1.6,s:.9,cols:DG,snow:0},
  gen:{x0:GX0+.2,x1:GX1-.2,z0:GZ0+.2,z1:GZ1-.2,y:GE,h:2.2,over:.85,kind:'hip',tw:.8,th:1.6,s:.9,cols:DG,snow:0} };
const RCX=(OX0+OX1)/2, RCZ=(OZ0+OZ1)/2, RTOP=OE+RF.ops.h;                    // small radar: foot on the ops roof
const kitC=H=>H.ruKit||(H.ruKit=RU(H));
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'ru-lab', name:'Russian Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){
  const {m,mesh,bb,bx,shade,pick,drum,tufts,BLU,RED}=H;
  drumTower(H); alidade(H); dish(H,{});
  ops(H); radar2(H,{}); bridge(H); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i));
  power(H);
  { const P=[]; drum(P,-2.6,12.2,BLU); drum(P,-1.6,12.6,RED); drum(P,-2.2,11.2,BLU); mesh(P); }
  tufts([[13.4,-8.6],[-16.2,14.2],[9.6,12.8],[-2,-14.6],[14,2]]);
},

// 1: foundations: drum ring beam with starter bars, ops slab with first columns, masts' bases, materials stacked
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,PRIMER,YEL,THREE,at,steelframe}=H, L=[];
  L.push([at(new THREE.CylinderGeometry(DR+.6,DR+.6,.5,28),DX,.25,DZ),[170,168,162]]);
  for(let k=0;k<28;k++){ const t=k/28*Math.PI*2; for(let s=0;s<3;s++) bb(L,DX+Math.cos(t)*DR-.3,DX+Math.cos(t)*DR+.3,.5+s*.0,s===0?2.2:.5,DZ+Math.sin(t)*DR-.3,DZ+Math.sin(t)*DR+.3,shade(pick(PREC),.15)); bb(L,DX+Math.cos(t)*(DR-.15)-.05,DX+Math.cos(t)*(DR-.15)+.05,2.2,3.4,DZ+Math.sin(t)*(DR-.15)-.05,DZ+Math.sin(t)*(DR-.15)+.05,[120,84,60]); }
  mesh(L); bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,upto:.3,cols:PRIMER});
  const Q=[]; bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); MASTS.forEach(([x,z])=>bb(Q,x-1,x+1,0,.5,z-1,z+1,[176,174,168]));
  for(let i=0;i<6;i++) bb(Q,-1,6,.45+(i>>1)*.36,.78+(i>>1)*.36,6+(i%2)*.6,6.45+(i%2)*.6,shade(PRIMER[0],.3)); for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(Q,9+i*1.6,10.4+i*1.6,k*.5,.45+k*.5,-12,-10.6,shade(pick(PREC),.15)); [[11.6,4.6],[11.6,-9.6]].forEach(([x,z])=>bb(Q,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(Q);
  siteboard(12.4,-1.2,0);
},

// 2: drum walls up in slipform with scaffold, ops frame and first floor, shed frame, mast stubs
build2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,steelframe,PRIMER,THREE,at,YEL}=H;
  drumTower(H,{h:DH-.6,bare:1});
  { const L=[],n=20; for(let k=0;k<n;k++){ const t=k/n*Math.PI*2,r=DR+1.4; L.push([at(new THREE.BoxGeometry(.12,DH+.4,.12),DX+Math.cos(t)*r,(DH+.4)/2,DZ+Math.sin(t)*r),[176,182,186]]); } for(let y=2;y<DH;y+=2.2) for(let k=0;k<n;k++){ const t0=k/n*Math.PI*2,t1=(k+1)/n*Math.PI*2,r=DR+.9; L.push([bg([DX+Math.cos(t0)*r,y,DZ+Math.sin(t0)*r],[DX+Math.cos(t1)*r,y,DZ+Math.sin(t1)*r],.32,.32,4),shade([196,150,92],.2)]); L.push([bg([DX+Math.cos(t0)*(r+.5),y+.95,DZ+Math.sin(t0)*(r+.5)],[DX+Math.cos(t1)*(r+.5),y+.95,DZ+Math.sin(t1)*(r+.5)],.06,.06,4),k%2?[176,182,186]:YEL]); } mesh(L); }
  bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,cols:PRIMER}); bx(OX0+.4,OX1-.4,OE/2-.3,OE/2,OZ0+.4,OZ1-.4,m.slab); kitC(H).roofframe({...RF.ops,deck:0,wood:0});
  scaffold(face('z',OZ1),OX0+.4,OX1-.4,OE-1.4); bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); steelframe(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,GE,{nx:2,nz:1,floors:1,cols:PRIMER,brace:0}); kitC(H).roofframe({...RF.gen,wood:0});
  { const L=[]; MASTS.forEach(([x,z,h])=>{ bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); H.lattice(L,[x,.5,z],[x,h*.35,z],[1,0,0],[0,0,1],.55,RD,.1); }); mesh(L); }
  siteboard(12.4,-1.2,0);
},

// 3: drum and alidade finished, dish half panelled on its back frame, no feed yet; ops block closed but for one side
build3(H){
  const {m,mesh,bb,bx,face,siteboard,scaffold,steelframe,PRIMER}=H;
  drumTower(H); alidade(H); dish(H,{feed:0,keep:(j,u)=>j<3||(u+.08*j)%1<.62-.05*j});
  ops(H,{open:1}); radar2(H,{bare:1}); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,i?h:h*.7,i,i===0));
  scaffold(face('x',DX+DR),DZ-3.2,DZ+3.2,DH-1.2,.4);
  siteboard(12.4,-1.2,0);
},

// 1: hit: the dish has broken off its yoke and come down against the drum, torn and scorched; the ops roof is gone
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,BURNT}=H;
  scorch(-16,15,-15,14); drumTower(H,{burnt:1}); alidade(H,{burnt:1});
  // the dish lies tipped over the near side of the drum, rim on the ground, back frame bent
  dish(H,{burnt:1,at:[DX+2.2,5.3,DZ+2.8],yaw:-Math.PI/4+.25,el:.98,roll:0,panels:.8,feed:0,hole:1,flat:1});
  ops(H,{burnt:1}); genshed(H,{burnt:1}); mast(H,MASTS[1][0],MASTS[1][1],MASTS[1][2],1,0,1);
  { const [x,z]=MASTS[0],L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[140,136,130]); H.lattice(L,[x,.5,z],[x,6.4,z],[1,0,0],[0,0,1],.55,[120,120,118],.1); for(let k=0;k<4;k++) H.lattice(L,[x+.4+k*2.65,6.2-k*1.35,z+.6+k*.45],[x+.4+(k+1)*2.65,6.2-(k+1)*1.35,z+.6+(k+1)*.45],[0,1,0],[0,0,1],.5,k%2?[136,132,126]:[122,52,42],.1); mesh(L); }
  radar2(H,{burnt:1,at:[RCX+1.6,5.4,OZ1-2.2]}); kitC(H).sheetfall(OX0+1,OX1+2,OZ0+1,OZ1+1,16,DG,2.2);
  rubble(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,2.4,110,{ember:.12}); rubble(DX+2,DX+11,DZ-1,DZ+10,1.0,50,{ember:.1});
},

// 2: low heap: drum stub, the dish lying face-up and crumpled in front of it, ops block flattened
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch}=H;
  scorch(-16,15,-15,14); drumTower(H,{burnt:1,h:3.4});
  dish(H,{burnt:1,at:[DX+3.0,1.5,DZ+3.6],yaw:-Math.PI/4,el:Math.PI/2-.16,roll:0,panels:.55,feed:0,hole:1,flat:2});
  bx(OX0,OX1,0,.6,OZ0,OZ1,m.rub); [[face('x',OX1),OZ0,OZ1],[face('z',OZ1),OX0,OX1],[flip(face('x',OX0)),OZ0,OZ1],[flip(face('z',OZ0)),OX0,OX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.4+Math.sin(s)*.6,{t:.4}));
  rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.6,160); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,1.6,80); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,2.6,90);
  { const C=kitC(H); C.sheetfall(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,26,DG,2.6); C.sheetfall(GX0,GX1,GZ0,GZ1,16,DG,1.7); }
  { const L=[]; MASTS.forEach(([x,z])=>bb(L,x-1,x+1,0,.5,z-1,z+1,[130,126,120])); H.lattice(L,[MASTS[0][0]+.5,.9,MASTS[0][1]],[MASTS[0][0]+9,1.0,MASTS[0][1]-2.4],[0,1,0],[0,0,1],.45,[116,58,48],.09); mesh(L); }
}});

// ---------- parts ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

// concrete drum: curved precast panels, plinth, door and slit windows on the sunny side, cornice with rail, team band
function drumTower(H,{h=DH,bare=0,burnt=0}={}){ const {m,add,mesh,bb,shade,pick,THREE,at,bg,YEL}=H, L=[], n=24, rows=Math.round(h/1.6), cols=burnt?SC:PREC;
  add(new THREE.CylinderGeometry(DR-.05,DR-.05,h,n),burnt?m.rub:m.slab,DX,h/2,DZ);
  const open=(t,y)=>!burnt&&!bare&&((Math.abs(t-.86)<.05&&y<3.1)||(Math.abs(t-.77)<.025&&y>4&&y<7.6)||(Math.abs(t-.95)<.025&&y>4&&y<7.6));
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n, a=t*Math.PI*2, y0=j*h/rows, y1=(j+1)*h/rows; if(open(t,(y0+y1)/2)) continue; if(burnt&&h<DH&&j===rows-1&&H.R()<.5) continue; L.push([at(new THREE.BoxGeometry(2*DR*Math.tan(Math.PI/n)-.06,y1-y0-.07,.3),DX+Math.cos(a)*DR,(y0+y1)/2,DZ-Math.sin(a)*DR,0,a+Math.PI/2,0),shade(pick(cols),.14)]); }
  if(!bare) for(let i=0;i<20;i++){ const t=(i+.5)/20; if([.86,.77,.95,.70].some((o,k)=>Math.abs(t-o)<[.03,.022,.022,.03][k])) continue; const a=t*Math.PI*2,n2=Math.max(1,Math.round((h-1.1)/1.6)); for(let j=0;j<n2;j++){ if(burnt&&H.R()<.12+(h<DH?.3*j:0)) continue; const y0=.4+(h-1.1)*j/n2,e=(h-1.1)/n2; L.push([at(new THREE.BoxGeometry(.55,e-.05,.55),DX+Math.cos(a)*(DR+.3),y0+e/2,DZ-Math.sin(a)*(DR+.3),0,a+Math.PI/2,0),shade(burnt?[124,120,112]:PCON[2],.08)]); } }
  mesh(L); if(bare||burnt&&h<DH){ return; }
  // door, slit windows and their frames (the sunny side faces +X+Z: angle about .125 turn)
  const at2=(t,r)=>[DX+Math.cos(t*Math.PI*2)*r,DZ-Math.sin(t*Math.PI*2)*r]; const Q=[],G=[];
  if(!burnt){ { const [x,z]=at2(.86,DR+.05),a=.86*Math.PI*2+Math.PI/2; Q.push([at(new THREE.BoxGeometry(1.8,2.8,.2),x,1.4,z,0,a,0),[58,92,74]],[at(new THREE.BoxGeometry(2.6,.3,1.6),x,3.15,z,0,a,0),[84,84,82]]); }
    [.77,.95].forEach(t=>{ const [x,z]=at2(t,DR+.02),a=t*Math.PI*2+Math.PI/2; for(let k=0;k<3;k++) G.push([at(new THREE.BoxGeometry(.7,1.0,.14),x,4.5+k*1.12,z,0,a,0),shade(pick([[72,120,132],[92,142,150],[196,160,92]]),.3)]); }); mesh(Q); mesh(G,m.pane); }
  // cornice and rail
  const C=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*Math.PI*2; C.push([at(new THREE.BoxGeometry(2*(DR+.4)*Math.tan(Math.PI/n)-.05,.7,.7),DX+Math.cos(a)*(DR+.1),h-.35,DZ-Math.sin(a)*(DR+.1),0,a+Math.PI/2,0),shade(pick(cols),.08)]); if(!burnt){ C.push([bg([DX+Math.cos(a)*(DR+.25),h,DZ-Math.sin(a)*(DR+.25)],[DX+Math.cos(a)*(DR+.25),h+1.15,DZ-Math.sin(a)*(DR+.25)],.06,.06,4),WT]); const b=(i+1.5)/n*Math.PI*2; C.push([bg([DX+Math.cos(a)*(DR+.25),h+1.1,DZ-Math.sin(a)*(DR+.25)],[DX+Math.cos(b)*(DR+.25),h+1.1,DZ-Math.sin(b)*(DR+.25)],.09,.09,4),i%2?RD:WT]); } }
  C.push([at(new THREE.CylinderGeometry(DR+.5,DR+.6,.4,n),DX,.2,DZ),burnt?[96,92,88]:[150,148,140]]); mesh(C);
  if(!burnt){ const T=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*Math.PI*2; T.push(at(new THREE.BoxGeometry(2*(DR+.5)*Math.tan(Math.PI/n)-.14,.45,.16),DX+Math.cos(a)*(DR+.56),h-1.25,DZ-Math.sin(a)*(DR+.56),0,a+Math.PI/2,0)); } add(H.merge(T),m.team);
    const D=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*Math.PI*2; D.push([at(new THREE.BoxGeometry(2*(DR+.35)*Math.tan(Math.PI/n)-.06,.5,.4),DX+Math.cos(a)*(DR+.35),h-1.25,DZ-Math.sin(a)*(DR+.35),0,a+Math.PI/2,0),[20,20,20]]); } mesh(D);
    // a caged ladder up the shaded side, lamps by the door
    const Lq=[],[lx,lz]=at2(.70,DR+.35); for(let y=.4;y<h;y+=.55) Lq.push([at(new THREE.BoxGeometry(.8,.08,.1),lx,y,lz,0,.70*Math.PI*2+Math.PI/2,0),DK]); [-.42,.42].forEach(o=>{ const t=.70*Math.PI*2; Lq.push([at(new THREE.BoxGeometry(.1,h,.1),lx+Math.sin(t)*o,h/2,lz+Math.cos(t)*o),DK]); }); mesh(Lq);
    [.82,.90].forEach(t=>{ const [x,z]=at2(t,DR+.75); add(new THREE.BoxGeometry(.5,.28,.5),m.lamp,x,3.6,z); }); } }

// alidade: the turning box on the drum with its stairs, cabinets and yoke arms up to the elevation bearings
function alidade(H,{burnt=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE}=H, g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],Q=[],c=burnt?[70,68,64]:null;
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),c||[90,96,100]]);
  bb(L,-3.4,3.0,.6,AH,-3.0,3.0,c||HOUSE); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,3.0,3.14,c||shade(HOUSE.map(v=>v*1.05),.12));
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,-3.14,-3.0,c||shade(HOUSE.map(v=>v*1.05),.12));
  bb(L,-3.6,3.2,AH,AH+.3,-3.2,3.2,c||WT);
  // yoke arms: tapered box legs carrying the bearings
  [-1,1].forEach(o=>{ for(let k=0;k<4;k++){ const y0=AH+.3+k*1.2,y1=y0+1.15,w=1.3-k*.1; bb(L,-w,w,y0,y1,o*3.4-.45,o*3.4+.45,c||shade([214,216,206],.1)); } bb(L,-.8,.8,AXY-DH-.8,AXY-DH+.8,o*3.4-.6,o*3.4+.6,c||[90,96,100]); });
  if(!burnt){ bb(Q,3.02,3.12,1.0,2.4,-.6,.6,[96,104,100]); [[-3.5,-1.5],[-3.5,1.5]].forEach(([x,z])=>bb(Q,x-.06,x,1.2,2.2,z-.5,z+.5,[90,96,100])); }
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.any,0,0,0,g);
  if(!burnt){ const T=[]; bb(T,-3.46,3.06,AH-.55,AH-.25,-3.18,3.18,[255,255,255]); add(merge(T.map(e=>e[0])),m.team,0,0,0,g); } }

// the dish: paraboloid of lapped panels over a dark backing, pale back skin, radial ribs, hub and counterweight,
// quadripod feed legs and subreflector. Built along local +X, then tipped up (el) and turned (yaw).
function dish(H,{at=null,yaw=YAW,el=EL,roll=0,panels=1,feed=1,burnt=0,hole=0,flat=0,keep=null}={}){ const {group,add,merge,bb,bg,shade,pick,m,THREE}=H;
  const pos=at||[DX,AXY,DZ], g=group(...pos); g.name='dish'; g.rotation.set(0,yaw,0); const e=group(0,0,0,g); e.rotation.set(roll,0,el); if(flat===2) e.scale.set(.45,1,1);
  const X=r=>VX+r*r/(4*FOC), P=(r,t)=>[X(r),Math.cos(t)*r,Math.sin(t)*r], rings=[1.2,2.6,4.0,5.4,6.8,8.1,R], F=[],B=[],K=[], cols=burnt?[[120,118,114],[96,94,90],[140,136,130],[80,78,74]]:DISH;
  for(let j=0;j<rings.length-1;j++){ const n=8+j*6, r0=rings[j], r1=rings[j+1]; for(let i=0;i<n;i++){ const t0=i/n*Math.PI*2+(j%2)*Math.PI/n, t1=(i+1)/n*Math.PI*2+(j%2)*Math.PI/n, C=[P(r0,t0),P(r1,t0),P(r1,t1),P(r0,t1)];
    plate4(THREE,B,C,[1,0,0],-.06,burnt?[30,28,26]:[64,70,74],0);
    plate4(THREE,K,C,[-1,0,0],.22,shade(pick(burnt?[[70,68,64],[60,58,56]]:DISHB),.1),0);
    if(keep&&!keep(j,i/n)) continue; if(panels<1&&((i*7+j*13)%100)/100>=panels) continue; if(hole&&j>=3&&i/n>.55&&i/n<.8) continue; plate4(THREE,F,C,[1,0,0],.07+H.R()*.03,shade(pick(cols),.06),.035); } }
  add(merge(B),m.any,0,0,0,e); add(merge(K),m.any,0,0,0,e); if(F.length) add(merge(F),m.any,0,0,0,e);
  // back structure: hub, radial ribs, ring girder, counterweight boom
  const L=[], st=burnt?[62,60,58]:[120,128,132]; L.push([H.at(new THREE.CylinderGeometry(1.6,2.0,2.6,12),VX-1.2,0,0,0,0,Math.PI/2),burnt?[70,68,64]:[196,202,204]]);
  for(let i=0;i<12;i++){ const t=i/12*Math.PI*2, a=P(1.6,t), b=P(R*.98,t); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-.35,b[1],b[2]],.14,.14,4),st],[bg([VX-1.6,Math.cos(t)*.8,Math.sin(t)*.8],[b[0]-.3,b[1],b[2]],.1,.1,4),st]); }
  for(let i=0;i<24;i++){ const t0=i/24*Math.PI*2,t1=(i+1)/24*Math.PI*2,a=P(R*.62,t0),b=P(R*.62,t1); L.push([bg([a[0]-.35,a[1],a[2]],[b[0]-.35,b[1],b[2]],.12,.12,4),st]); }
  if(!flat&&!burnt){ bb(L,-1.4,VX-2.4,-1.0,1.0,-3.0,3.0,burnt?[70,68,64]:[196,202,204]); bb(L,-4.6,-1.4,-3.6,-1.6,-1.2,1.2,burnt?[60,58,54]:[110,118,120]); L.push([bg([-1.6,-.6,0],[-3.6,-2.6,0],.3,.3,6),st]); [-1,1].forEach(o=>L.push([H.at(new THREE.CylinderGeometry(.55,.55,.9,12),0,0,o*2.8,Math.PI/2,0,0),burnt?[60,58,54]:[90,96,100]])); }
  // rim edge
  for(let i=0;i<36;i++){ const t0=i/36*Math.PI*2,t1=(i+1)/36*Math.PI*2; if(hole&&i/36>.55&&i/36<.8) continue; L.push([bg(P(R+.05,t0),P(R+.05,t1),.12,.12,4),burnt?[90,88,84]:[236,238,236]]); }
  // quadripod and subreflector at the focus
  if(feed){ const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); for(let k=0;k<6;k++){ const p=u=>a.map((v,i)=>v+(f[i]-v)*u); L.push([bg(p(k/6),p((k+1)/6),.17,.17,6),k%2?WT:RD]); } }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),RD],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[196,202,204]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }

// wall of precast panels with upright fins; heavy fins stand between the windows, the glass runs behind the light ones
function ribbed(H,F,a,b,y0,y1,{holes=[],step=1.12,cols=PCON,burnt=0}={}){ const {mesh,shade,pick}=H, C=kitC(H), L=[], n=Math.round((b-a)/step), e=(b-a)/n; C.panels(F,a,b,y0,y1,{w:2.6,h:1.6,cols,holes});
  for(let i=0;i<=n;i++){ const s=Math.min(b-.2,Math.max(a+.2,a+i*e)); let seg=[[y0,y1]]; holes.forEach(([p,q,u,v])=>{ if(s>p-.1&&s<q+.1) seg=seg.flatMap(([c,d])=>[[c,Math.min(d,u-.3)],[Math.max(c,v+.3),d]].filter(z=>z[1]-z[0]>.2)); }); seg.forEach(([c,d])=>{ const k=Math.max(1,Math.round((d-c)/1.7)); for(let j=0;j<k;j++) F.bb(L,s-.2,s+.2,c+(d-c)*j/k+.02,c+(d-c)*(j+1)/k-.02,0,.46,shade(pick(cols),.08)); }); } mesh(L); }
// operations block: two storeys of ribbed concrete with ribbon windows, green eave roof round the deck that carries the small radar
function ops(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,trim,glaze,pdoor,unit,posts,scaffold}=H, C=kitC(H), FX=face('x',OX1), FZ=face('z',OZ1), rib=[[2.2,3.8],[5.9,7.5]], BR={kind:'grey',cols:[[132,128,120],[116,112,106],[146,140,132]]};
  if(burnt){ bx(OX0+.3,OX1-.3,0,.5,OZ0+.3,OZ1-.3,m.rub); const hz=rib.map(([a,b])=>[OX0+1,OX1-1,a,b]); C.brokenwall(FX,OZ0,OZ1,s=>OE-1-Math.abs(s-6)*.5,{...BR,holes:rib.slice(0,1).map(([a,b])=>[OZ0+1,OZ1-1,a,b])}); C.brokenwall(FZ,OX0,OX1,s=>OE-2.6+Math.sin(s*.8)*1.4,{...BR,holes:hz.slice(0,1)}); C.brokenwall(flip(face('x',OX0)),OZ0,OZ1,s=>OE-.6,BR); C.brokenwall(flip(face('z',OZ0)),OX0,OX1,s=>OE-1.2-(s>-8?2:0),BR);
    const L=[]; [OZ0+3.4,OZ0+7.4].forEach(z=>bb(L,OX0+.4,OX1-.4,OE/2-.3,OE/2,z-.3,z+.3,[70,66,62])); bb(L,OX0+.4,OX0+5,OE/2-.3,OE/2,OZ0+.4,OZ1-.4,[84,80,76]); mesh(L); C.brokenroof({...RF.ops,y:OE-1.2,keep:.45,drop:4}); return; }
  bx(OX0,OX1,0,OE,OZ0,OZ1,m.slab); const hx=[[OZ0+.9,OZ1-.9,...rib[0]],[OZ0+.9,OZ0+4.0,...rib[1]],[OZ0+4.2,OZ0+6.2,0,2.9]], hz=rib.map(([a,b])=>[OX0+.9,OX1-.9,a,b]);
  ribbed(H,FX,OZ0,OZ1,.05,OE,{holes:hx}); if(!open) ribbed(H,FZ,OX0,OX1,.05,OE,{holes:hz});
  else { FZ.bx(OX0+.1,OX1-.1,.05,OE-.05,-.1,.05,m.black); posts(FZ,[OX0+.4,OX0+4.2,OX0+8,OX1-.4],0,OE,.26,.36); scaffold(FZ,OX0+.4,OX1-.4,OE-1.4); }
  ribbed(H,flip(face('x',OX0)),OZ0,OZ1,.05,OE); ribbed(H,flip(face('z',OZ0)),OX0,OX1,.05,OE);
  hx.slice(0,2).forEach(([a,b,c,d])=>glaze(FX,a+.05,b-.05,c,d,Math.round((b-a)/1.2),1,{warm:.2})); if(!open) hz.forEach(([a,b,c,d])=>glaze(FZ,a+.05,b-.05,c,d,8,1,{warm:.2}));
  { const L=[]; const sl=(F,[a,b,c,d])=>{ F.bb(L,a-.3,b+.3,c-.3,c-.02,0,.6,WT); F.bb(L,a-.3,b+.3,d+.02,d+.3,0,.6,WT); }; hx.slice(0,2).forEach(h=>sl(FX,h)); if(!open) hz.forEach(h=>sl(FZ,h)); FX.bb(L,OZ0-.1,OZ1+.1,0,.5,0,.6,[142,140,134]); if(!open) FZ.bb(L,OX0-.1,OX1+.1,0,.5,0,.6,[142,140,134]); mesh(L); }
  pdoor(FX,OZ0+5.2,[58,92,74],{w:1.8,h:2.7}); if(!open) C.hsign({...FX,p:FX.p+.42,...(f=>({bb:f.bb,bx:f.bx,bar:f.bar}))(face('x',OX1+.42))},OZ0+7.7,6.75,'РЛС',{size:1.5,pad:.6});
  C.seamroof(RF.ops); if(open){ trim(FX,OZ0,OZ1,OE-.55,.01); }
  { const L=[],n=5,a=OX0+2.0,b=OX1-2.0,c=OZ0+2.0,d=OZ1-2.0; for(let i=0;i<n;i++) for(let j=0;j<n;j++) bb(L,a+i*(b-a)/n+.05,a+(i+1)*(b-a)/n-.05,RTOP-.02,RTOP+.1,c+j*(d-c)/n+.05,c+(j+1)*(d-c)/n-.05,shade([132,132,128],.18)); mesh(L); }
  unit(OX0+3.2,RTOP,OZ0+3.2,1.8,1.0,1.8,1);
  { const L=[],Q=[]; [OZ0+2.4,OZ1-2.4].forEach(s=>{ FX.bb(L,s-.4,s+.4,4.6,4.9,0,1.1,DK); FX.bb(Q,s-.32,s+.32,4.48,4.6,.4,1.02,LT); }); mesh(L); mesh(Q,m.sign); } }

// second, smaller search radar: a curved open grid with a red frame on a green turning cabin, feed horn on a boom
function radar2(H,{at=[RCX+.3,RTOP+.1,RCZ+.3],burnt=0,bare=0}={}){ const {group,add,merge,bb,bg,shade,m,THREE}=H, g=group(...at), L=[], c=burnt?[66,62,58]:null; g.rotation.y=burnt?-.4:-Math.PI/4-.42; if(burnt) g.rotation.z=-.95;
  if(!burnt){ L.push([H.at(new THREE.CylinderGeometry(1.5,1.7,.5,16),0,.25,0),[150,154,150]],[H.at(new THREE.CylinderGeometry(1.1,1.1,.3,16),0,.65,0),DK]); }
  bb(L,-1.0,1.0,.8,2.2,-1.1,1.1,c||[84,112,92]); for(let i=0;i<4;i++) bb(L,-.95+i*.48,-.55+i*.48,.95,2.05,1.1,1.2,c||shade([92,122,100],.12)); bb(L,-1.1,1.1,2.2,2.35,-1.2,1.2,c||WT);
  if(!bare){ const HW=4.1,YC=4.6,hh=z=>2.0*(1-.42*(z/HW)**2),X=(z,y)=>-.4+z*z/15+(y-YC)**2/14, P=(z,y)=>[X(z,y),y,z], q=burnt?[126,122,114]:[222,224,216], fr=burnt?[136,54,44]:RD, n=16, rows=7;
    for(let i=0;i<=n;i++){ const z=-HW+2*HW*i/n,h=hh(z); for(let j=0;j<4;j++) L.push([bg(P(z,YC-h+2*h*j/4),P(z,YC-h+2*h*(j+1)/4),.06,.06,4),i===0||i===n?fr:q]); }
    for(let r=0;r<=rows;r++) for(let i=0;i<n;i++){ if(burnt&&(i*5+r*3)%7<2) continue; const z0=-HW+2*HW*i/n,z1=-HW+2*HW*(i+1)/n,u=r/rows*2-1,e=r===0||r===rows; L.push([bg(P(z0,YC+u*hh(z0)),P(z1,YC+u*hh(z1)),e?.12:.055,e?.12:.055,4),e?fr:q]); }
    // back truss, mast, feed boom and horn
    [-2.4,-.8,.8,2.4].forEach(z=>L.push([bg([-1.0,2.6,z*.35],P(z,YC+1.0),.09,.09,4),fr],[bg([-1.0,2.6,z*.35],P(z,YC-1.0),.09,.09,4),fr])); bb(L,-1.2,-.8,2.3,YC,-.25,.25,c||[84,112,92]); L.push([bg([-1.0,YC,0],P(0,YC),.14,.14,5),fr]);
    if(!burnt){ L.push([bg([.6,2.3,0],[3.6,3.2,0],.14,.1,6),fr]); bb(L,3.3,3.9,3.1,4.0,-.35,.35,WT); bb(L,3.1,3.32,3.3,3.8,-.5,.5,[60,66,70]); } }
  add(merge(L),m.any,0,0,0,g); return g; }

// enclosed cable bridge from the ops block to the drum door level
function bridge(H){ const {bx,bb,mesh,shade,pick,m}=H, L=[], y0=5.0, y1=6.6, z0=-.6, z1=1.6; bb(L,OX1-.1,DX-DR+.2,y0,y0+.3,z0,z1,[150,154,156]); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z1-.1,z1+.05,shade(HOUSE.map(v=>v*1.05),.12)); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z0-.05,z0+.1,shade(HOUSE.map(v=>v*1.05),.12)); bb(L,OX1-.1,DX-DR+.2,y1,y1+.25,z0-.1,z1+.1,DG[2]); bb(L,OX1+1.6,OX1+1.9,0,y0,z0+.4,z0+.7,[90,96,100]); bb(L,OX1+1.6,OX1+1.9,0,y0,z1-.7,z1-.4,[90,96,100]); mesh(L); }

// generator shed: low panelled hall, louvres, two exhaust stacks, fuel tank
function genshed(H,{burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,shutter,broken,stack,CONC,BURNT}=H, FX=face('x',GX1), FZ=face('z',GZ1);
  if(burnt){ bx(GX0,GX1,0,.4,GZ0,GZ1,m.rub); broken(FX,GZ0,GZ1,s=>GE-1.5,{t:.3}); broken(FZ,GX0,GX1,s=>GE-2+Math.sin(s)*1,{t:.3}); broken(flip(face('x',GX0)),GZ0,GZ1,s=>GE-.5,{t:.3}); broken(flip(face('z',GZ0)),GX0,GX1,s=>GE-.5,{t:.3}); kitC(H).brokenroof({...RF.gen,y:GE-1.1,keep:.45,drop:2.5}); return; }
  bx(GX0,GX1,0,GE,GZ0,GZ1,m.slab); ribbed(H,FX,GZ0,GZ1,.05,GE,{holes:[[GZ0+1.4,GZ0+4.8,0,3.6]]}); ribbed(H,FZ,GX0,GX1,.05,GE,{holes:[[GX0+1.2,GX1-1.2,2.4,3.6]]}); ribbed(H,flip(face('x',GX0)),GZ0,GZ1,.05,GE); ribbed(H,flip(face('z',GZ0)),GX0,GX1,.05,GE);
  shutter(FX,GZ0+1.4,GZ0+4.8,.1,3.6,[86,118,100]); { const L=[]; for(let i=0;i<8;i++) FZ.bb(L,GX0+1.2,GX1-1.2,2.45+i*.14,2.53+i*.14,.05,.25,[70,76,80]); mesh(L); }
  const C=kitC(H); C.seamroof(RF.gen); C.stack(GX0+2.4,GZ0+2.4,GE+6.2,.55,{y0:GE,bands:5,band:0,taper:.95,ladder:0}); C.stack(GX0+4.4,GZ0+2.4,GE+5.6,.55,{y0:GE,bands:5,band:0,taper:.95,ladder:0});
  H.silo(GX1+1.6,GZ0+1.8,1.2,3.2,{q:[176,178,172],dome:0,rows:2,n:12}); }

// transformer pad feeding the drive motors: two transformers with fins and bushings, a switch cabinet, cable trench
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[170,168,162]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[118,128,122]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[104,114,108]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[104,114,108]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[96,104,100]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[196,202,204]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[150,156,160]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?RD:WT); mesh(L); }
// guyed lattice mast with a team band, aerials and a beacon
function mast(H,x,z,h,i,short=0,burnt=0){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); { const n=Math.round(h/2.6); for(let k=0;k<n;k++) lattice(L,[x,.5+(h-.5)*k/n,z],[x,.5+(h-.5)*(k+1)/n,z],[1,0,0],[0,0,1],.5,burnt?(k%2?[136,132,126]:[122,52,42]):k%2?WT:RD,.12); }
  if(!short&&!burnt){ [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[150,148,142]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[230,232,230]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[230,232,230]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); if(!short&&!burnt){ add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
}
