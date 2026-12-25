// Iranian radar station (ir-lab), 3 × 3 tiles: the same plan as `lab`. Kept: the giant steerable dish on its yoke and turning alidade (`dish`,
// `alidade`, same place, shape and sweep), the drum under it on the sunny side, the two-storey operations block with the cable bridge, the generator
// shed with its exhaust, two guyed lattice masts and the transformer pad.
// Iranian: the operations block carries the station's radome as a turquoise tiled dome on a brick drum, has a tall tiled portal, an arcade below and deep
// pointed bays above; the dish turns on a round brick tower with glazed diamonds and bands of tile and has a tiled rim; the shed lies under two brick vaults.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const DX=2.8, DZ=-3.0, DR=4.6, DH=9.4;                     // brick drum: centre, radius, height
const AH=3.0, AY=DH+AH;                                      // alidade box on the drum, its top
const AXY=AY+4.8;                                            // elevation axis height
const YAW=-Math.PI/4, EL=.74;                                // dish looks toward +X+Z and up
const R=8.6, FOC=6.9, VX=1.8;                                // dish radius, focal length, vertex in front of the axis
const OX0=-15.9, OX1=-5.2, OZ0=1.6, OZ1=12.4, OM=4.3, OE=8.6;   // operations block: box, first floor, roof
const GX0=-15.4, GX1=-5.6, GZ0=-14.0, GZ1=-6.6, GE=3.5, GV=2.9; // generator shed: box, springing and height of its vaults
const DM=[-11.0,6.6,3.9,5.5,2.2];                            // tiled dome: x, z, radius, height, drum
const PC=7.0, PW=5.4, PH=12.2;                               // portal on the sunny wall: middle, width, height
const DOOR=.88, SLITS=[.36,1.4,2.4];                         // door and window columns of the drum, radians from +X to +Z
const MASTS=[[-13.6,-2.4,21],[11.8,-12.4,15]];                 // lattice masts: x, z, height
const DISH=[[244,238,222],[236,229,211],[249,244,230],[230,222,202]], DISHB=[[176,154,112],[166,144,104],[186,164,122]];
const DK=[62,56,46], PI2=Math.PI*2, opsb={x0:OX0,x1:OX1,z0:OZ0,z1:OZ1}, shed={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1};

registerBuilding({ id:'ir-lab', name:'Iranian Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){ const {mesh,drum,tufts}=H; drumTower(H); alidade(H); dish(H,{}); ops(H); bridge(H); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i)); power(H); { const P=[]; drum(P,-2.6,12.0,[124,86,56]); drum(P,-1.6,12.4,[40,150,140]); drum(P,-2.2,11.0,[206,184,136]); mesh(P); } tufts([[13.4,-8.6],[-16.2,14.0],[9.6,12.8],[-2,-14.6],[14,2]]); },

// 1: ring footing with the first courses of the drum, low brick walls of the block and the shed, bases of the masts, bricks and tiles on site
build1(H){ const {m,mesh,bb,shade,pick,siteboard,at,cy}=H, C=IR(H), L=[]; L.push([at(cy(DR+.6,DR+.7,.45,28),DX,.22,DZ),C.BASE[1]],[at(cy(DR-.3,DR-.3,.2,24),DX,.5,DZ),C.CONCS[1]]); C.shell(C.cylmap(DX,DZ,DR),0,PI2*DR,.4,2.8,{len:1.3,h:.55,cols:C.RAW,closed:1,k0:-.7}); [[opsb,1.6],[shed,1.2]].forEach(([o,h])=>{ C.box(o,0,h,'buff',{cols:C.RAW,k:1.1}); C.paving(L,{x0:o.x0+.7,x1:o.x1-.7,z0:o.z0+.7,z1:o.z1-.7},h-.06,h+.06,{t:1.9,cols:C.CONCS}); C.strip(L,C.segs(o,0,1.6),h-.02,h+.4,-.7,.02,()=>pick(C.RAW),{v:.16}); }); C.paving(L,{x0:DX+4.6,x1:DX+9.4,z0:3,z1:7.8},0,.3,{t:1.6,cols:C.CONCS});
  MASTS.forEach(([x,z])=>bb(L,x-1,x+1,0,.5,z-1,z+1,C.CONCS[0])); for(let s=0;s<2;s++) for(let k=0;k<4;k++) for(let i=0;i<5;i++) bb(L,-1.6+s*5+i*.75,-.9+s*5+i*.75,k*.42,k*.42+.38,6.4,7.6,shade(pick(C.RAW),.14)); for(let k=0;k<5;k++) bb(L,10,11.6,.3+k*.26,.53+k*.26,4.4,6,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(12.4,-1.2,0); },

// 2: the drum in raw brick under a wooden work platform, the block with open floors, the frame of the dome and of the vaults, stubs of the masts
build2(H){ const {m,mesh,bb,bg,shade,pick,siteboard,scaffold,face,at,GEO,YEL}=H, C=IR(H), L=[]; drumTower(H,{raw:1,h:DH-.6}); for(let i=0;i<20;i++){ const a=i/20*PI2,b=(i+1)/20*PI2,p=(t,q,y)=>[DX+Math.cos(t)*q,y,DZ+Math.sin(t)*q]; [3.2,6.2,DH-1].forEach(y=>L.push([at(GEO(1.1,.12,PI2*(DR+.8)/20-.05),...p((a+b)/2,DR+.75,y),0,-(a+b)/2,0),shade(pick(C.WOOD),.2)])); L.push([bg(p(a,DR+1.3,0),p(a,DR+1.3,DH+.3),.07,.07,4),shade(pick(C.WOOD),.2)],[bg(p(a,DR+1.3,DH+.1),p(b,DR+1.3,DH+.1),.06,.06,4),YEL]); }
  C.box(opsb,0,OM,'buff',{cols:C.RAW,hx:C.archholes(AX,1.8,2.7),hz:C.archholes(AZ,1.8,2.7)}); C.archwins(face('x',OX1),AX,1.8,2.7,{fill:'dark',tile:0,ring:C.RAW,sill:0}); C.archwins(face('z',OZ1),AZ,1.8,2.7,{fill:'dark',tile:0,ring:C.RAW,sill:0}); C.cframe(opsb,[OE-.3],{y0:OM,nx:3,nz:3,w:.5,slabs:1,props:0}); C.dome(DM[0],DM[1],OE-.3,DM[2],{h:DM[3],drum:DM[4],part:'frame',share:.3}); C.iwan(face('x',OX1),PC,PW,PH,{...PO,part:'frame',merlons:0}); scaffold(face('z',OZ1),OX0+.4,OX1-.4,OE-1.4);
  C.box(shed,0,GE,'buff',{cols:C.RAW}); C.barrel(GX0,GX1,GZ0,GZ1,GE,{ax:'z',n:2,h:GV,part:'frame',share:.35}); MASTS.forEach(([x,z,h])=>{ bb(L,x-1,x+1,0,.5,z-1,z+1,C.CONCS[0]); H.lattice(L,[x,.5,z],[x,h*.35,z],[1,0,0],[0,0,1],.55,[206,196,170],.1); }); mesh(L); siteboard(12.4,-1.2,0); },

// 3: drum and alidade done, dish half panelled without its feed; the dome closed in raw brick with its first tiles waiting, the portal half laid
build3(H){ const {face,siteboard,scaffold}=H; drumTower(H); alidade(H); dish(H,{feed:0,keep:(j,u)=>j<3||(u+.08*j)%1<.62-.05*j}); ops(H,{late:1}); genshed(H,{late:1}); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,i?h:h*.7,i,i===0)); scaffold(face('x',DX+DR),DZ-3.2,DZ+3.2,DH-1.2,.4); siteboard(12.4,-1.2,0); },

// 1: hit: the dish has broken off its yoke and come down against the drum, torn and scorched; the tiled dome is split open, the vaults fallen in
destroyed1(H){ const {mesh,bb,scorch,rubble}=H, C=IR(H), HP={cols:C.HEAP}; scorch(-16,15,-14.6,14); drumTower(H,{burnt:1}); alidade(H,{burnt:1}); dish(H,{burnt:1,at:[DX+2.2,5.3,DZ+2.8],yaw:-Math.PI/4+.25,el:.98,roll:0,panels:.8,feed:0,hole:1,flat:1}); ops(H,{burnt:1}); genshed(H,{burnt:1}); mast(H,MASTS[1][0],MASTS[1][1],MASTS[1][2],1,0,1);
  { const [x,z]=MASTS[0],L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[140,130,112]); H.lattice(L,[x,.5,z],[x,6.4,z],[1,0,0],[0,0,1],.55,[120,110,92],.1); H.lattice(L,[x+.4,6.2,z+.6],[x+11,.8,z+2.4],[0,1,0],[0,0,1],.5,[110,100,84],.1); mesh(L); } rubble(DX+2,DX+11,DZ-1,DZ+10,1.0,60,{ember:.1,...HP}); rubble(OX1,OX1+3.6,OZ0+1,OZ1,1.4,50,{ember:.05,...HP}); C.sherds(OX1,OX1+4,OZ0+1,OZ1,34,{h:1.2,k:1}); },

// 2: low heap: stump of the drum, the dish lying crumpled in front of it, a shell of the tiled dome on the flattened block, half the portal
destroyed2(H){ const {m,mesh,bb,bx,scorch,rubble,face}=H, C=IR(H), HP={cols:C.HEAP}, o={rough:.7,t:.6}; scorch(-16,15,-14.6,14); drumTower(H,{burnt:1,h:3.4}); dish(H,{burnt:1,at:[DX+3.0,1.5,DZ+3.6],yaw:-Math.PI/4,el:Math.PI/2-.16,roll:0,panels:.55,feed:0,hole:1,flat:2}); bx(OX0+.4,OX1-.4,0,.6,OZ0+.4,OZ1-.4,m.dark); four(H,C,opsb).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>1.9+Math.sin(s+k)*.9,{...o,holes:k===0?C.archholes(AX,1.8,2.7):k===1?C.archholes(AZ,1.8,2.7):[]})); four(H,C,shed).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>1.3+Math.sin(s*1.2+k)*.8,o));
  rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.8,190,HP); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,2.0,110,HP); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,2.6,90,HP); C.lay(()=>C.dome(0,0,0,DM[2],{h:DM[3],drum:.4,part:'broken',core:0}),[-10.6,1.2,6.2],[.25,.3,-.3],.95); C.sherds(OX0+1,OX1+3.6,OZ0+1,OZ1+.6,90,{h:2,k:1.1}); const L=[]; MASTS.forEach(([x,z])=>bb(L,x-1,x+1,0,.5,z-1,z+1,[130,120,102])); mesh(L); }});

// ---------- parts ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

const AX=[[OZ0+1.6,.7],[OZ1-1.5,.7]], AZ=[-14,-11.75,-9.4,-7.1].map(s=>[s,.7]), PO={y0:0,d:1.0,bk:1.6,yb:OE,b:.75,aw:3.1,ah:7.6,kind:'buff',fill:'wood'};
const four=(H,C,o)=>[[H.face('x',o.x1),o.z0,o.z1],[H.face('z',o.z1),o.x0,o.x1],[C.flip(H.face('x',o.x0)),o.z0,o.z1],[C.flip(H.face('z',o.z0)),o.x0,o.x1]];
// brick drum: glazed diamonds between two bands of tile, tall pointed windows, a turquoise door, ring beam with merlons and team ring
function drumTower(H,{h=DH,raw=0,burnt=0}={}){ const {m,add,mesh,shade,pick,THREE,at,bg,GEO,PI,cy}=H, C=IR(H), stub=burnt&&h<DH, L=[], B=[], G=[]; add(cy(DR-.05,DR-.05,stub?h-1.6:h-.1,24),burnt?m.dark:m.black,DX,(stub?h-1.6:h-.1)/2,DZ);
  if(burnt){ C.shell(C.cylmap(DX,DZ,DR),0,PI2*DR,.02,h,{len:1.2,h:.55,cols:C.soot(C.BUFF),closed:1,k0:stub?-.7:-.1,back:0,on:stub?(u,v)=>v<h-.8+Math.sin(u/DR*3)*.7+Math.sin(u/DR*7)*.4:null}); const r=DR+.18; C.tiles(C.cylmap(DX,DZ,r),[0,PI2*r,1.1,2.1],{pat:'chain',size:1,ny:1,burnt:1}); if(stub) return; C.tiles(C.cylmap(DX,DZ,r),[r*2,r*7,h-2.1,h-1.0],{pat:'lattice',size:1.1,ny:1,burnt:1}); L.push([at(cy(DR+.5,DR+.3,.5,28),DX,h-.2,DZ),C.soot(C.CREAM)[1]]); mesh(L); return; }
  C.shell(C.cylmap(DX,DZ,DR),0,PI2*DR,.02,h,{len:1.2,h:.55,cols:raw?C.RAW:C.BUFF,closed:1,glaze:raw?0:5}); if(raw){ L.push([at(cy(DR-.1,DR-.1,.14,28),DX,h,DZ),C.CONCS[0]]); mesh(L); return; }
  const r=DR+.2; [[1.25,.5,'chain',1],[h-1.75,.62,'lattice',1.24]].forEach(([y,k,pat,size])=>{ C.tiles(C.cylmap(DX,DZ,r),[0,PI2*r,y-k,y+k],{pat,size,ny:1}); add(cy(r-.04,r-.04,2*k,28),m.black,DX,y,DZ); [-k-.1,k+.1].forEach(o=>C.hoop(L,DX,DZ,y+o,.2,r+.14,C.CREAM[0],.34)); }); L.push([at(cy(DR+.75,DR+.3,.7,30),DX,h-.55,DZ),C.CREAM[1]],[at(cy(DR+.8,DR+.8,.22,30),DX,h-.1,DZ),C.BUFF[2]]); C.teamring(DX,DZ,DR+.72,h-.02,{h:.42}); C.merlonring(DX,DZ,DR+.82,h+.2,{w:1.3,h:.95,d:.36});
  const tan=(Q,a,rr,w,hh,d,y,q,rx=0)=>Q.push([at(rx?GEO(d,hh,w).applyMatrix4(new THREE.Matrix4().makeRotationX(rx)):GEO(d,hh,w),DX+Math.cos(a)*rr,y,DZ+Math.sin(a)*rr,0,-a,0),q]);
  const open=(a,y,w,hh,dark)=>{ tan(B,a,DR+.14,w,hh,.14,y,[14,12,10]); tan(B,a,DR+.14,w*.71,w*.71,.14,y+hh/2,[14,12,10],PI/4); if(!dark) for(let i=0;i<2;i++) for(let j=0;j<3;j++) tan(G,a+(i-.5)*w*.5/DR,DR+.23,w*.42,hh*.29,.06,y+(j-1)*hh*.32,shade(pick([[72,120,132],[54,96,110],[196,160,92]]),.3)); [-1,1].forEach(e=>{ tan(L,a+e*(w/2+.13)/DR,DR+.2,.28,hh+.1,.4,y,C.CREAM[0]); }); [-1,1].forEach(e=>tan(L,a+e*w*.25/DR,DR+.2,w*.78,.28,.42,y+hh/2+w*.3,C.CREAM[0],e*PI/4)); tan(L,a,DR+.24,w+.9,.26,.6,y-hh/2-.13,C.CREAM[1]); };
  SLITS.forEach(a=>open(a,4.7,1.05,2.4)); open(DOOR,1.75,1.7,3.0,1); tan(L,DOOR,DR+.24,1.5,2.7,.14,1.6,C.TURQ[1]); tan(L,DOOR,DR+.34,.12,2.7,.1,1.6,C.CREAM[1]); mesh(B); mesh(L); mesh(G,m.pane);
  const Q=[],la=2.9; for(let y=.4;y<h;y+=.6) tan(Q,la,DR+.6,.8,.09,.1,y,DK); [-.09,.09].forEach(o=>tan(Q,la+o,DR+.6,.1,h,.1,h/2,DK)); mesh(Q); }

// operations block: arched brick ground floor, travertine floor of deep pointed bays, tiled portal, tiled dome on its drum over the roof
function ops(H,{late=0,burnt=0}={}){ const {m,bx,face,block}=H, C=IR(H), FX=face('x',OX1), FZ=face('z',OZ1), w=1.8, h=2.7, hx=[...C.archholes(AX,w,h),[PC-PW/2+.2,PC+PW/2-.2,0,OE+1]], hz=C.archholes(AZ,w,h);
  if(burnt){ const o={rough:.6,t:.5}; block(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,0,OM-.6,m.dark); C.archwins(FX,AX,w,h,{fill:'dark',burnt:1,sill:0}); C.archwins(FZ,AZ,w,h,{fill:'dark',burnt:1,sill:0}); four(H,C,opsb).forEach(([F,a,b],k)=>{ C.brokenwall(F,a,b,s=>OM,{...o,holes:k===0?hx:k===1?hz:[]}); C.brokenwall(F,a,b,s=>OE+[-1.6,-.8,.2,-.2][k]+Math.sin(s*1.1+k)*.9,{...o,kind:'trav',cols:C.soot(C.TRAV),y0:OM,holes:k===0?[[PC-2,PC+2,OM,OE]]:k===1?[-14,-11.8,-9.2,-7].map(s=>[s-.8,s+.8,OM+1,OM+3.3]):[]}); }); C.box({x0:OX0+.6,x1:OX1-1.4,z0:OZ0+.6,z1:OZ1-1},OM,OE-1.2,'trav',{cols:C.soot(C.TRAV)}); const L=[]; C.paving(L,{x0:OX0+.6,x1:OX1-1.4,z0:OZ0+.6,z1:OZ1-1},OE-1.25,OE-1.1,{t:1.9,cols:C.soot(C.STRAW)}); H.mesh(L); C.dome(DM[0],DM[1],OE-1.2,DM[2],{h:DM[3],drum:DM[4],part:'broken'}); C.iwan(FX,PC,PW,PH,{...PO,part:'broken',merlons:0}); return; }
  C.archwins(FX,AX,w,h,{warm:.35}); C.archwins(FZ,AZ,w,h,{warm:.35}); C.box(opsb,0,OM,'buff',{hx,hz}); C.solid(opsb,OM-.05,OE,m.black,-.02); C.friezering(opsb,OM+.38,{h:.7,d:.2}); const e0=[[FX,OZ0,PC-PW/2,1],[FX,PC+PW/2,OZ1+.5,1],[FZ,OX0,OX1+.5,5]]; e0.forEach(([F,a,b,n])=>C.eggcrate(F,a,b,OM+.85,OE,{nx:n,ny:1,d:.5,t:.36,cols:C.TRAV,glass:1,warm:.25})); four(H,C,opsb).slice(2).forEach(([F,a,b])=>C.wall(F,a,b,OM+.8,OE,'trav',{}));
  const y=C.flatroof({...opsb,x1:OX1+.4,z1:OZ1+.4,y:OE,p:.5,over:.25,bh:.42,...(late?{band:0}:{merlons:{w:1.5,h:1.15,d:.45}})}).top; if(late){ C.dome(DM[0],DM[1],y,DM[2],{h:DM[3],drum:DM[4],cols:C.RAW,pattern:0,tile:1,fin:0}); C.iwan(FX,PC,PW,PH,{...PO,tiled:.5,merlons:0}); return; }
  { const t=C.dome(DM[0],DM[1],y,DM[2],{h:DM[3],drum:DM[4],fin:0}); H.mesh([[H.bg([DM[0],t-.3,DM[1]],[DM[0],t+2.4,DM[1]],.12,.06,6),DK],[H.at(H.cy(.5,.62,.4,12),DM[0],t-.05,DM[1]),[206,184,136]]]); H.add(new H.THREE.SphereGeometry(.24,8,6),m.lamp,DM[0],t+2.5,DM[1]); } C.iwan(FX,PC,PW,PH,{...PO,merlons:1,team:1}); C.evapcoolers(OX0+1.6,OZ1-1.5,y,{n:1,k:1.2}); }

// covered cable bridge from the block to the drum, on two brick posts
function bridge(H){ const {bb,mesh,shade,pick}=H, C=IR(H), L=[], y0=5.0, y1=6.8, z0=-.9, z1=1.3, a=OX1-.6, b=DX-DR+.5, n=5; H.bx(a,b,y0+.05,y1,z0+.05,z1-.05,H.m.black); bb(L,a,b,y0-.05,y0+.3,z0-.08,z1+.08,C.BASE[2]); for(let i=0;i<n;i++) for(let j=0;j<3;j++) [[z1-.05,z1+.06],[z0-.06,z0+.05]].forEach(([c,d])=>bb(L,a+i*(b-a)/n+.02,a+(i+1)*(b-a)/n-.02,y0+.3+j*.5+.02,y0+.3+(j+1)*.5-.02,c,d,shade(pick(j===1?C.TURQ:C.BUFF),.12))); bb(L,a-.05,b,y1,y1+.25,z0-.15,z1+.15,C.CREAM[1]); for(let k=0;k<8;k++) bb(L,-3.9,-3.0,k*.62,k*.62+.59,-.3,.7,shade(pick(C.BUFF),.12)); mesh(L); }

// generator shed: brick walls with lattice windows under two pointed vaults, a brick chimney, a fuel tank
function genshed(H,{late=0,burnt=0}={}){ const {face,block,m,mesh,at,cy,shade,pick,PI}=H, C=IR(H), FZ=face('z',GZ1), FX=face('x',GX1), P=[-12.95,-8.05].map(s=>[s,.7]), D=[[-11.6,.05]]; if(burnt){ block(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,0,1.8,m.dark); four(H,C,shed).forEach(([F,a,b],k)=>C.brokenwall(F,a,b,s=>GE-[.8,1.0,0,0][k]+Math.sin(s)*.6,{rough:.6,t:.5,holes:k===1?C.archholes(P,1.7,2.3):[]})); C.barrel(GX0,GX1,GZ0,GZ1,GE-.2,{ax:'z',n:2,h:GV,part:'broken'}); mesh([[at(cy(.4,.4,5,12),GX1+1.6,1.6,GZ0+2.6,1.1,.4,0),[96,82,64]]]); return; }
  C.archwins(FZ,P,1.7,2.3,{fill:'lattice',q:C.TURQ}); C.archwins(FX,D,2.4,3.0,{fill:'wood',sill:0}); C.doors(FX,D[0][0],2.2,2.1,{y0:.05}); C.box(shed,0,GE,'buff',{hz:C.archholes(P,1.7,2.3),hx:C.archholes(D,2.4,3.0)}); C.barrel(GX0,GX1,GZ0,GZ1,GE,{ax:'z',n:2,h:GV,...(late?{part:'frame',share:.75}:{lights:0})}); if(late) return; const L=[]; [0,1].forEach(k=>{ const x=GX1+1.0+k*1.5,z=GZ0+1.6; L.push([at(cy(.4,.4,7.6-k*.8,12),x,3.8-k*.4,z),[150,140,120]],[at(cy(.52,.52,.3,12),x,2.4,z),DK],[at(cy(.55,.55,.3,12),x,7.4-k*.8,z),DK]); }); for(let k=0;k<4;k++) L.push([at(cy(1.05,1.05,.86,16),-3.4+.9*k,1.5,-12.6+3.2,0,0,PI/2),k%2?[206,184,136]:[214,194,148]]); [-3.2,-1.2].forEach(x=>L.push([at(H.GEO(.4,.7,1.7),x,.35,-9.4),[112,77,50]])); mesh(L); }

// alidade: the turning box on the drum with its stairs, cabinets and yoke arms up to the elevation bearings
function alidade(H,{burnt=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE}=H, g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],Q=[],c=burnt?[70,68,64]:null;
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),c||[112,77,50]]);
  bb(L,-3.4,3.0,.6,AH,-3.0,3.0,c||[206,184,136]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,3.0,3.14,c||shade([214,194,148],.12));
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,-3.14,-3.0,c||shade([214,194,148],.12));
  bb(L,-3.6,3.2,AH,AH+.3,-3.2,3.2,c||[124,86,56]);
  // yoke arms: tapered box legs carrying the bearings
  [-1,1].forEach(o=>{ for(let k=0;k<4;k++){ const y0=AH+.3+k*1.2,y1=y0+1.15,w=1.3-k*.1; bb(L,-w,w,y0,y1,o*3.4-.45,o*3.4+.45,c||shade([206,184,136],.1)); } bb(L,-.8,.8,AXY-DH-.8,AXY-DH+.8,o*3.4-.6,o*3.4+.6,c||[112,77,50]); });
  if(!burnt){ bb(Q,3.02,3.12,1.0,2.4,-.6,.6,[124,86,56]); [[-3.5,-1.5],[-3.5,1.5]].forEach(([x,z])=>bb(Q,x-.06,x,1.2,2.2,z-.5,z+.5,[112,77,50])); }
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
    if(keep&&!keep(j,i/n)) continue; if(panels<1&&((i*7+j*13)%100)/100>=panels) continue; if(hole&&j>=3&&i/n>.55&&i/n<.8) continue; const tq=!burnt&&(j===rings.length-2?i%2:j===0); plate4(THREE,F,C,[1,0,0],.07+H.R()*.03,shade(tq?(j===0?[12,88,94]:[40,178,164]):pick(cols),.06),.035); } }
  add(merge(B),m.any,0,0,0,e); add(merge(K),m.any,0,0,0,e); if(F.length) add(merge(F),m.any,0,0,0,e);
  // back structure: hub, radial ribs, ring girder, counterweight boom
  const L=[], st=burnt?[62,60,58]:[156,134,98]; L.push([H.at(new THREE.CylinderGeometry(1.6,2.0,2.6,12),VX-1.2,0,0,0,0,Math.PI/2),burnt?[70,68,64]:[206,184,136]]);
  for(let i=0;i<12;i++){ const t=i/12*Math.PI*2, a=P(1.6,t), b=P(R*.98,t); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-.35,b[1],b[2]],.14,.14,4),st],[bg([VX-1.6,Math.cos(t)*.8,Math.sin(t)*.8],[b[0]-.3,b[1],b[2]],.1,.1,4),st]); }
  for(let i=0;i<24;i++){ const t0=i/24*Math.PI*2,t1=(i+1)/24*Math.PI*2,a=P(R*.62,t0),b=P(R*.62,t1); L.push([bg([a[0]-.35,a[1],a[2]],[b[0]-.35,b[1],b[2]],.12,.12,4),st]); }
  if(!flat&&!burnt){ bb(L,-1.4,VX-2.4,-1.0,1.0,-3.0,3.0,burnt?[70,68,64]:[206,184,136]); bb(L,-4.6,-1.4,-3.6,-1.6,-1.2,1.2,burnt?[60,58,54]:[124,86,56]); L.push([bg([-1.6,-.6,0],[-3.6,-2.6,0],.3,.3,6),st]); [-1,1].forEach(o=>L.push([H.at(new THREE.CylinderGeometry(.55,.55,.9,12),0,0,o*2.8,Math.PI/2,0,0),burnt?[60,58,54]:[112,77,50]])); }
  // rim edge
  for(let i=0;i<36;i++){ const t0=i/36*Math.PI*2,t1=(i+1)/36*Math.PI*2; if(hole&&i/36>.55&&i/36<.8) continue; L.push([bg(P(R+.05,t0),P(R+.05,t1),.12,.12,4),burnt?[90,88,84]:[236,238,236]]); }
  // quadripod and subreflector at the focus
  if(feed){ const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); L.push([bg(a,f,.16,.12,6),[176,156,118]]); }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),[236,238,236]],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[206,184,136]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }
// transformer pad feeding the drive motors: two transformers with fins and bushings, a switch cabinet, cable trench
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[206,188,154]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[196,174,126]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[112,77,50]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[112,77,50]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[124,86,56]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[206,184,136]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[176,156,118]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?[26,24,20]:[226,168,36]); mesh(L); }
// guyed lattice mast with a team band, aerials and a beacon
function mast(H,x,z,h,i,short=0,burnt=0){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[206,188,154]); lattice(L,[x,.5,z],[x,h,z],[1,0,0],[0,0,1],.5,burnt?[120,120,118]:[206,196,170],.09);
  if(!short&&!burnt){ [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[198,186,160]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[238,230,208]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[238,230,208]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); if(!short&&!burnt){ add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
}
