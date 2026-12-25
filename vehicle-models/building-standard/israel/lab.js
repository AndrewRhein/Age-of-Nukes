// Israeli radar station (il-lab), 3 × 3 tiles: the same plan as `lab`. Kept: the giant steerable dish on its yoke and turning alidade (`dish`,
// `alidade`, same place and sweep), the drum under it on the sunny side, the two-storey operations block with the cable bridge, the generator shed with
// its exhausts, two guyed lattice masts and the transformer pad.
// Israeli: a hilltop listening post. The drum in rough golden stone with deep slits, the operations block with an arched stone ground floor under a white
// upper floor with a rounded corner, two white panelled radomes on the flat roofs, solar water heaters, sand walls on the shed, the board מכ"ם (radar).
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
const PREC=[[214,205,184],[205,195,173],[222,214,194],[196,186,163]], SC=[[146,133,110],[122,111,92],[164,150,124],[104,95,78]];
const DISH=[[240,240,234],[231,231,224],[247,247,241],[224,224,217]], DISHB=[[150,156,158],[140,146,150],[160,164,166]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const kit=H=>H.ilKit||(H.ilKit=IL(H));
const opsb={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,r:{pp:2.0}}, low={...opsb,r:0}, shed={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, OM=4.3;   // operations block (rounded upper floor over a square ground floor), shed, floor level
const RF={ops:{kind:'flat',...opsb,y:OE,over:.32,p:.8},shed:{kind:'flat',...shed,y:GE,over:.28,p:.6,bh:.34}};
const RAD=[[-11.6,7.4,OE+.1,3.7],[-8.3,-10.3,GE+.1,2.7]];        // radomes: x, z, roof height, radius
const DOOR=.88, SLITS=[.36,1.4];                               // door and slit columns of the drum, radians from +X to +Z
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'il-lab', name:'Israeli Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){
  const {m,mesh,bb,bx,shade,pick,drum,tufts,BLU,RED}=H;
  drumTower(H); alidade(H); dish(H,{});
  ops(H); bridge(H); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i));
  power(H); RAD.forEach(q=>radome(H,...q));
  { const P=[]; drum(P,-2.6,12.2,[176,156,110]); drum(P,-1.6,12.6,[150,58,44]); drum(P,-2.2,11.2,[176,156,110]); mesh(P); }
  tufts([[13.4,-8.6],[-16.2,14.2],[9.6,12.8],[-2,-14.6],[14,2]]);
},

// 1: foundations: drum ring beam with starter bars, ops slab with first columns, masts' bases, materials stacked
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,PRIMER,YEL,THREE,at,steelframe}=H, L=[];
  L.push([at(new THREE.CylinderGeometry(DR+.6,DR+.6,.5,28),DX,.25,DZ),[206,197,175]]);
  for(let k=0;k<28;k++){ const t=k/28*Math.PI*2; for(let s=0;s<3;s++) bb(L,DX+Math.cos(t)*DR-.3,DX+Math.cos(t)*DR+.3,.5+s*.0,s===0?2.2:.5,DZ+Math.sin(t)*DR-.3,DZ+Math.sin(t)*DR+.3,shade(pick(PREC),.15)); bb(L,DX+Math.cos(t)*(DR-.15)-.05,DX+Math.cos(t)*(DR-.15)+.05,2.2,3.4,DZ+Math.sin(t)*(DR-.15)-.05,DZ+Math.sin(t)*(DR-.15)+.05,[120,84,60]); }
  mesh(L); bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); kit(H).cframe(low,[OE],{y0:.4,nx:3,nz:3,upto:.3,w:.5,slabs:0,props:0});
  const Q=[]; bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); MASTS.forEach(([x,z])=>bb(Q,x-1,x+1,0,.5,z-1,z+1,[206,197,175]));
  for(let i=0;i<6;i++) for(let q=0;q<5;q++) bb(Q,-1+q*1.35,.2+q*1.35,(i>>1)*.6,.55+(i>>1)*.6,6+(i%2)*1.1,7+(i%2)*1.1,shade(pick([[232,200,142],[222,188,128],[240,212,160]]),.2)); for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(Q,9+i*1.6,10.4+i*1.6,k*.5,.45+k*.5,-12,-10.6,shade(pick(PREC),.15)); [[11.6,4.6],[11.6,-9.6]].forEach(([x,z])=>bb(Q,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(Q);
  siteboard(12.4,-1.2,0);
},

// 2: drum walls up in slipform with scaffold, ops frame and first floor, shed frame, mast stubs
build2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,steelframe,PRIMER,THREE,at,YEL}=H;
  drumTower(H,{h:DH-.6,bare:1});
  { const L=[],n=20; for(let k=0;k<n;k++){ const t=k/n*Math.PI*2,r=DR+1.4; L.push([at(new THREE.BoxGeometry(.12,DH+.4,.12),DX+Math.cos(t)*r,(DH+.4)/2,DZ+Math.sin(t)*r),[176,182,186]]); } for(let y=2;y<DH;y+=2.2) for(let k=0;k<n;k++){ const t0=k/n*Math.PI*2,t1=(k+1)/n*Math.PI*2,r=DR+.9; L.push([bg([DX+Math.cos(t0)*r,y,DZ+Math.sin(t0)*r],[DX+Math.cos(t1)*r,y,DZ+Math.sin(t1)*r],.32,.32,4),shade([196,150,92],.2)]); L.push([bg([DX+Math.cos(t0)*(r+.5),y+.95,DZ+Math.sin(t0)*(r+.5)],[DX+Math.cos(t1)*(r+.5),y+.95,DZ+Math.sin(t1)*(r+.5)],.06,.06,4),k%2?[176,182,186]:YEL]); } mesh(L); }
  { const C=kit(H); bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); C.cframe(low,[OM],{y0:.4,nx:3,nz:3,w:.5}); C.cframe(low,[OE],{y0:OM,nx:3,nz:3,w:.5,slabs:0,props:0}); C.roofframe({...RF.ops,r:0,part:.45,prop:3.6}); C.wall(face('x',OX1),OZ0,OZ1-5,.05,OM-.5,'stone',{k:1.0}); C.solid({x0:OX1-.5,x1:OX1,z0:OZ0,z1:OZ1-5},0,OM-.5,m.slab); C.cframe(shed,[GE],{y0:.3,nx:2,nz:1,w:.5,slabs:0,props:0}); C.roofframe({...RF.shed,part:.4,prop:3}); radome(H,...RAD[1],{frame:1}); }
  scaffold(face('z',OZ1),OX0+.4,OX1-.4,OE-1.4); bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); 
  { const L=[]; MASTS.forEach(([x,z,h])=>{ bb(L,x-1,x+1,0,.5,z-1,z+1,[206,197,175]); H.lattice(L,[x,.5,z],[x,h*.35,z],[1,0,0],[0,0,1],.55,[196,202,206],.1); }); mesh(L); }
  siteboard(12.4,-1.2,0);
},

// 3: drum and alidade finished, dish half panelled on its back frame, no feed yet; ops block closed but for one side
build3(H){
  const {m,mesh,bb,bx,face,siteboard,scaffold,steelframe,PRIMER}=H;
  drumTower(H); alidade(H); dish(H,{feed:0,keep:(j,u)=>j<3||(u+.08*j)%1<.62-.05*j});
  ops(H,{open:1}); genshed(H); radome(H,...RAD[1]); radome(H,...RAD[0],{frame:1,keep:.45}); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,i?h:h*.7,i,i===0));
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
  { const [x,z]=MASTS[0],L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[140,136,130]); H.lattice(L,[x,.5,z],[x,6.4,z],[1,0,0],[0,0,1],.55,[120,120,118],.1); H.lattice(L,[x+.4,6.2,z+.6],[x+11,.8,z+2.4],[0,1,0],[0,0,1],.5,[110,110,108],.1); mesh(L); }
  { const C=kit(H), RC={cols:[...C.soot(C.JER),...C.soot(C.WHITEB),...PREC.map(q=>q.map(v=>v*.7))]}; radome(H,RAD[0][0],RAD[0][1],OE-3.4,RAD[0][3],{burnt:1,keep:.5}); radome(H,RAD[1][0]+.6,RAD[1][1]+.4,1.0,RAD[1][3],{burnt:1,keep:.45}); rubble(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,2.4,110,{ember:.12,...RC}); rubble(DX+2,DX+11,DZ-1,DZ+10,1.0,50,{ember:.1,...RC}); }
},

// 2: low heap: drum stub, the dish lying face-up and crumpled in front of it, ops block flattened
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch}=H;
  scorch(-16,15,-15,14); drumTower(H,{burnt:1,h:3.4});
  dish(H,{burnt:1,at:[DX+3.0,1.5,DZ+3.6],yaw:-Math.PI/4,el:Math.PI/2-.16,roll:0,panels:.55,feed:0,hole:1,flat:2});
  { const C=kit(H), RC={cols:[...C.soot(C.JER),...C.soot(C.WHITEB),...PREC.map(q=>q.map(v=>v*.7))]}; bx(OX0,OX1,0,.6,OZ0,OZ1,m.rub); walls4(H,low).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>1.8+Math.sin(s+k)*.7,{kind:'stone'}));
    rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.6,160,RC); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,1.6,80,RC); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,2.6,90,RC); radome(H,-10.4,6.6,-.6,RAD[0][3],{burnt:1,keep:.3}); }
  { const L=[]; MASTS.forEach(([x,z])=>bb(L,x-1,x+1,0,.5,z-1,z+1,[130,126,120])); mesh(L); }
}});

// ---------- parts ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

// golden stone drum: rough courses, deep concrete-framed slits and a door on the sunny side, concrete ring beam with rail, team band
function drumTower(H,{h=DH,bare=0,burnt=0}={}){ const {m,add,mesh,shade,pick,THREE,at,bg,GEO}=H, C=kit(H), n=24, PI2=Math.PI*2, stub=burnt&&h<DH, top=h-1.7;
  add(new THREE.CylinderGeometry(DR-.05,DR-.05,stub?h-1:h,n),burnt?m.rub:m.slab,DX,(stub?h-1:h)/2,DZ);
  const SY=[3.9,5.7], holes=bare||burnt?[]:[[DOOR-.24,DOOR+.24,0,3.0],...SLITS.flatMap(a=>SY.map(y=>[a-.1,a+.1,y-.75,y+.75]))];
  C.roundwall(DX,DZ,DR,0,PI2,.02,stub?h:bare?h-1.2:top,'stone',{k:1.1,rough:.14,holes,cols:burnt?C.soot(C.JER):C.JER,...(stub?{top:a=>h-.9+Math.sin(a*3)*.8+Math.sin(a*7)*.4}:{})}); if(bare||stub) return;
  const P=(a,r)=>[DX+Math.cos(a)*r,DZ+Math.sin(a)*r], tan=(L,a,rr,w,hh,d,y,q)=>{ const [x,z]=P(a,rr); L.push([at(GEO(d,hh,w),x,y,z,0,-a,0),q]); }, seg=2*(DR+.12)*Math.tan(Math.PI/n);
  const L=[],T=[],K=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*PI2; tan(L,a,DR,seg-.04,1.66,.36,top+.83,shade(pick(burnt?SC:PREC),.1)); tan(L,a,DR+.2,2*(DR+.55)*Math.tan(Math.PI/n)-.04,.4,.8,h-.2,shade(burnt?pick(SC):[236,230,214],.05)); tan(L,a,DR+.05,seg+.02,.34,.3,.17,shade(pick(burnt?SC:PREC),.08)); if(burnt) continue; tan(K,a,DR+.12,seg,.5,.2,h-1.0,[20,20,20]); { const [x,z]=P(a,DR+.24); T.push(at(GEO(.14,.4,seg-.1),x,h-1.0,z,0,-a,0)); }
    const b=(i+1.5)/n*PI2,[x,z]=P(a,DR+.35),[u,v]=P(b,DR+.35); L.push([bg([x,h,z],[x,h+1.15,z],.05,.05,4),[206,202,188]]); [.6,1.1].forEach(y=>L.push([bg([x,h+y,z],[u,h+y,v],.05,.05,4),[206,202,188]])); }
  mesh(L); if(burnt) return; mesh(K); add(H.merge(T),m.team);
  const Q=[],G=[],B=[]; SLITS.forEach(a=>SY.forEach(y=>{ tan(B,a,DR,.8,1.5,.1,y,[12,12,12]); tan(G,a,DR+.06,.6,1.3,.06,y,shade(pick([[72,120,132],[54,96,110],[196,160,92]]),.3)); [-1,1].forEach(e=>{ const da=e*.1; tan(Q,a+da,DR+.16,.2,1.9,.6,y,[230,222,203]); }); tan(Q,a,DR+.24,1.3,.22,.8,y+.86,[236,230,214]); tan(Q,a,DR+.18,1.2,.2,.62,y-.86,[226,217,195]); }));
  tan(Q,DOOR,DR-.02,2.0,2.9,.3,1.45,[52,98,76]); [-1,1].forEach(e=>tan(Q,DOOR+e*.25,DR+.12,.4,3.0,.5,1.5,[230,222,203])); tan(Q,DOOR,DR+.6,3.2,.28,1.7,3.15,[236,230,214]); mesh(B); mesh(Q); mesh(G,m.pane);
  const Lq=[],la=2.02; for(let y=.4;y<h;y+=.55) tan(Lq,la,DR+.42,.8,.08,.1,y,DK); [-.09,.09].forEach(o=>tan(Lq,la+o,DR+.42,.1,h,.1,h/2,DK)); mesh(Lq); { const [x,z]=P(DOOR,DR+1.0); add(GEO(.7,.1,.7),m.lamp,x,2.97,z); } }

// white radome: lapped panels on a dark core over a low collar. frame: bare ribs, keep: share of the panels on
function radome(H,x,z,y,R0,{frame=0,keep=1,burnt=0}={}){ const {m,add,mesh,shade,pick,THREE,at,bg,R}=H, L=[], G=[], n=14, rows=7, t1=2.25, cy=y+.5-Math.cos(t1)*R0, q=burnt?[[150,146,134],[118,113,102],[92,86,76]]:[[244,243,237],[235,234,227],[250,249,244],[228,227,220]], S=Math.sin(t1)*R0;
  L.push([at(new THREE.CylinderGeometry(S+.15,S+.25,.55,20),x,y+.27,z),burnt?[96,88,72]:[206,197,175]]); const P=(a,t,r)=>[x+Math.sin(t)*Math.cos(a)*r,cy+Math.cos(t)*r,z+Math.sin(t)*Math.sin(a)*r];
  if(!frame&&!burnt) add(new THREE.SphereGeometry(R0*.975,24,14,0,Math.PI*2,0,t1),m._rad||(m._rad=m.W(0x9a9890,{amt:.3,gain:1.2})),x,cy,z);
  if(frame||burnt){ const c=burnt?[70,64,54]:[206,212,212]; for(let j=1;j<=rows;j++) for(let i=0;i<n;i++){ const t=j/rows*t1,a=i/n*Math.PI*2,b=(i+1)/n*Math.PI*2; if(burnt&&t<1.0&&R()<.6) continue; L.push([bg(P(a,t,R0*.96),P(b,t,R0*.96),.05,.05,4),c],[bg(P(a,t,R0*.96),P(a,(j-1)/rows*t1,R0*.96),.05,.05,4),c]); } }
  if(!frame||keep<1) for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(keep<1&&((j<rows*.42&&burnt)||(frame?j<rows*(1-keep):((i*5+j*3)%9)/9>keep+.2))) continue; const o=j%2?.5:0; G.push([at(new THREE.SphereGeometry(R0,2,2,(i+o)/n*Math.PI*2,2*Math.PI/n*.965,j/rows*t1+.01,t1/rows*.955),x,cy,z),shade(pick(q),.07)]); }
  mesh(L); if(G.length) mesh(G,burnt||frame?m.dishV:m.any); }

// alidade: the turning box on the drum with its stairs, cabinets and yoke arms up to the elevation bearings
function alidade(H,{burnt=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE}=H, g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],Q=[],c=burnt?[70,68,64]:null;
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),c||[90,96,100]]);
  bb(L,-3.4,3.0,.6,AH,-3.0,3.0,c||[226,220,204]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,3.0,3.14,c||shade([234,229,215],.12));
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,-3.14,-3.0,c||shade([234,229,215],.12));
  bb(L,-3.6,3.2,AH,AH+.3,-3.2,3.2,c||[196,188,168]);
  // yoke arms: tapered box legs carrying the bearings
  [-1,1].forEach(o=>{ for(let k=0;k<4;k++){ const y0=AH+.3+k*1.2,y1=y0+1.15,w=1.3-k*.1; bb(L,-w,w,y0,y1,o*3.4-.45,o*3.4+.45,c||shade([230,224,208],.1)); } bb(L,-.8,.8,AXY-DH-.8,AXY-DH+.8,o*3.4-.6,o*3.4+.6,c||[90,96,100]); });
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
  const L=[], st=burnt?[62,60,58]:[120,128,132]; L.push([H.at(new THREE.CylinderGeometry(1.6,2.0,2.6,12),VX-1.2,0,0,0,0,Math.PI/2),burnt?[70,68,64]:[226,220,204]]);
  for(let i=0;i<12;i++){ const t=i/12*Math.PI*2, a=P(1.6,t), b=P(R*.98,t); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-.35,b[1],b[2]],.14,.14,4),st],[bg([VX-1.6,Math.cos(t)*.8,Math.sin(t)*.8],[b[0]-.3,b[1],b[2]],.1,.1,4),st]); }
  for(let i=0;i<24;i++){ const t0=i/24*Math.PI*2,t1=(i+1)/24*Math.PI*2,a=P(R*.62,t0),b=P(R*.62,t1); L.push([bg([a[0]-.35,a[1],a[2]],[b[0]-.35,b[1],b[2]],.12,.12,4),st]); }
  if(!flat&&!burnt){ bb(L,-1.4,VX-2.4,-1.0,1.0,-3.0,3.0,burnt?[70,68,64]:[226,220,204]); bb(L,-4.6,-1.4,-3.6,-1.6,-1.2,1.2,burnt?[60,58,54]:[110,118,120]); L.push([bg([-1.6,-.6,0],[-3.6,-2.6,0],.3,.3,6),st]); [-1,1].forEach(o=>L.push([H.at(new THREE.CylinderGeometry(.55,.55,.9,12),0,0,o*2.8,Math.PI/2,0,0),burnt?[60,58,54]:[90,96,100]])); }
  // rim edge
  for(let i=0;i<36;i++){ const t0=i/36*Math.PI*2,t1=(i+1)/36*Math.PI*2; if(hole&&i/36>.55&&i/36<.8) continue; L.push([bg(P(R+.05,t0),P(R+.05,t1),.12,.12,4),burnt?[90,88,84]:[236,238,236]]); }
  // quadripod and subreflector at the focus
  if(feed){ const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); L.push([bg(a,f,.16,.12,6),[150,156,160]]); }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),[236,238,236]],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[226,220,204]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }

// the four faces of a box: wall plane, start, end
const walls4=(H,o)=>[[H.face('x',o.x1),o.z0,o.z1],[H.face('z',o.z1),o.x0,o.x1],[flip2(H,H.face('x',o.x0)),o.z0,o.z1],[flip2(H,H.face('z',o.z0)),o.x0,o.x1]];
const flip2=(H,F)=>kit(H).flip(F);
// operations block: arched golden stone ground floor, white upper floor with one window band round the curved corner, flat roof with water heaters
function ops(H,{open=0,burnt=0}={}){ const {m,bx,bb,mesh,face,scaffold}=H, C=kit(H), FX=face('x',OX1), FZ=face('z',OZ1), AX=[[OZ0+1.9,.9],[OZ1-1.9,.9]], AZ=C.spread(OX0+.5,OX1-.5,3).map(s=>[s,.9]), D=[[OZ0+5.4,.05]], w=1.9, h=2.7, WB=[OM+1.55,OM+2.95];
  if(burnt){ bx(OX0+.3,OX1-.3,0,OM-1.4,OZ0+.3,OZ1-.3,m.rub); const HF=[s=>OE-1-Math.abs(s-6)*.5,s=>OE-2.6+Math.sin(s*.8)*1.4,s=>OE-.6,s=>OE-1.2-(s>-8?2:0)], ho=[[...C.archholes(AX,w,h),...C.archholes(D,2.1,3.1)],C.archholes(AZ,w,h),[],[]], RG={style:'round',glass:0,cols:C.soot(C.JER),ring:[[150,130,96],[128,110,82]]}; C.archwins(FX,AX,w,h,RG); C.archwins(FX,D,2.1,3.1,RG); C.archwins(FZ,AZ,w,h,RG);
    walls4(H,low).forEach(([F,a,b],k)=>{ C.brokenwall(F,a,b,s=>Math.min(OM-.2,HF[k](s)),{kind:'stone',holes:ho[k]}); C.brokenwall(F,a,b,HF[k],{kind:'white',cols:SC,y0:OM-.2,holes:k<2?[[a+1,b-1,WB[0],WB[1]]]:[]}); }); C.brokenroof({...RF.ops,r:0,y:OM+.2,p:0,keep:.6,drop:3}); return; }
  C.solid(low,0,OM,m.slab); C.solid(opsb,OM,OE,m.black,-.12); C.archwins(FX,AX,w,h,{warm:.3}); C.archwins(FX,D,2.1,3.1,{warm:.5,sill:0}); C.wall(FX,OZ0,OZ1,.03,OM-.2,'stone',{holes:[...C.archholes(AX,w,h),...C.archholes(D,2.1,3.1)]}); C.brow(FX,OZ0+3.8,OZ0+7.0,3.45,{d:1.3,cols:C.BETON});
  if(!open){ C.archwins(FZ,AZ,w,h,{warm:.3}); C.wall(FZ,OX0,OX1,.03,OM-.2,'stone',{holes:C.archholes(AZ,w,h)}); } else { FZ.bx(OX0+.1,OX1-.1,.05,OM-.2,-.1,.05,m.black); C.wall(FZ,OX0,OX0+6,.03,1.6,'stone'); scaffold(FZ,OX0+.4,OX1-.4,OE-1.4); }
  C.wall(flip2(H,face('x',OX0)),OZ0,OZ1,.03,OM-.2,'stone'); C.wall(flip2(H,face('z',OZ0)),OX0,OX1,.03,OM-.2,'stone'); C.ring(low,OM-.02,{h:.36,d:.4,q:C.JERP[0]}); C.solid(low,OM-.2,OM+.16,m.slab,.1);
  C.box(opsb,OM+.16,WB[0]-.1,'white',{core:0}); C.ring(opsb,WB[0]-.06,{h:.16,d:.28,q:C.WHITEB[2]}); C.glassband(opsb,WB[0],WB[1],{core:0,w:1.3,warm:.22,post:2}); C.ring(opsb,WB[1]+.1,{h:.22,d:.75,q:C.WHITEB[2]}); C.box(opsb,WB[1]+.2,OE-.05,'white',{core:0});
  const y=C.seamroof(RF.ops).top; C.solar(OX1-1.7,OZ0+3.4,y,{n:2,k:1.2}); C.solar(OX1-4.9,OZ1-1.5,y,{n:1,k:1.1,ax:'x'}); C.coolers(OX0+1.6,OZ0+1.4,y,{n:2,k:1.1,ax:'x'}); if(!open) C.hsign(FX,OZ0+5.4,OM+2.35,'מכ"ם',{size:1.7,pad:.5});
  { const L=[],Q=[]; [OZ0+.7,OZ1-.6].forEach(s=>{ FX.bb(L,s-.35,s+.35,3.5,3.75,.1,.95,DK); FX.bb(Q,s-.28,s+.28,3.38,3.5,.2,.88,LT); }); mesh(L); mesh(Q,m.sign); } }

// enclosed cable bridge from the ops block to the drum door level
function bridge(H){ const {bx,bb,mesh,shade,pick,m}=H, L=[], y0=5.0, y1=6.6, z0=-.6, z1=1.6; bb(L,OX1-.1,DX-DR+.2,y0,y0+.3,z0,z1,[196,188,168]); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z1-.1,z1+.05,shade([234,229,215],.12)); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z0-.05,z0+.1,shade([234,229,215],.12)); bb(L,OX1-.1,DX-DR+.2,y1,y1+.25,z0-.1,z1+.1,[196,188,168]); bb(L,OX1+1.6,OX1+1.9,0,y0,z0+.4,z0+.7,[90,96,100]); bb(L,OX1+1.6,OX1+1.9,0,y0,z1-.7,z1-.4,[90,96,100]); mesh(L); }

// generator shed: sand render over a stone foot, blue-grey roller door and louvres, two exhaust stacks, fuel tank, the small radome on the roof
function genshed(H,{burnt=0}={}){ const {m,bx,face,shutter,stack}=H, C=kit(H), FX=face('x',GX1), FZ=face('z',GZ1), dh=[GZ0+1.4,GZ0+4.8,0,3.6], lh=[GX0+1.2,GX1-1.2,2.2,3.7];
  if(burnt){ bx(GX0+.2,GX1-.2,0,1.0,GZ0+.2,GZ1-.2,m.rub); walls4(H,shed).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>GE-[1.5,2,.5,.5][k]+Math.sin(s)*.8,{kind:'sand',cols:SC,holes:k?[]:[dh]})); return; }
  C.solid(shed,0,GE,m.slab); walls4(H,shed).forEach(([F,a,b],k)=>{ const holes=k===0?[dh]:k===1?[lh]:[]; C.wall(F,a,b,.03,1.0,'stone',{k:.9,holes}); C.wall(F,a,b,1.05,GE-.05,'sand',{holes}); }); shutter(FX,dh[0],dh[1],.1,3.6,C.STEELB[0]); C.louvres(FZ,...lh); C.brow(FX,dh[0]-.4,dh[1]+.4,3.75,{d:1.1});
  const y=C.seamroof(RF.shed).top; stack(GX0+2.0,GZ0+2.0,GE+5.4,.45,{y0:GE,band:0,q:[222,216,200]}); stack(GX0+3.6,GZ0+2.0,GE+4.8,.45,{y0:GE,band:0,q:[222,216,200]}); C.solar(GX0+2.4,GZ1-2.2,y,{n:1,k:1.2,two:1}); H.silo(GX1+1.6,GZ0+1.8,1.2,3.2,{q:C.SAND[0],dome:0,rows:2,n:12}); }

// transformer pad feeding the drive motors: two transformers with fins and bushings, a switch cabinet, cable trench
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[206,197,175]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[118,128,122]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[104,114,108]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[104,114,108]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[96,104,100]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[226,220,204]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[150,156,160]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?[26,24,20]:[226,168,36]); mesh(L); }
// guyed lattice mast with a team band, aerials and a beacon
function mast(H,x,z,h,i,short=0,burnt=0){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[206,197,175]); lattice(L,[x,.5,z],[x,h,z],[1,0,0],[0,0,1],.5,burnt?[120,120,118]:[214,220,222],.09);
  if(!short&&!burnt){ [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[198,186,160]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[230,232,230]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[230,232,230]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); if(!short&&!burnt){ add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
}
