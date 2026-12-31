// German radar station (de-lab), 3 × 3 tiles: the same plan as `lab`. Kept: the giant steerable dish on its turning yoke (groups `alidade` and `dish`),
// the round drum that carries it, the two-storey crew house with the cable bridge, the generator shed with exhausts, two guyed masts, transformers.
// German: the drum is a round castle tower of pale sandstone with small windows, corbels and a skirt of slate; the crew house is timber-framed, dark oak
// on cream over a stone ground floor, under a steep half-hipped slate roof with dormers; the shed in stone under slate with round brick stacks.
{
// ---------- every number (metres): the same as `lab` ----------
const DX=2.8, DZ=-3.0, DR=4.6, DH=9.4;                     // concrete drum: centre, radius, height
const AH=3.0, AY=DH+AH;                                      // alidade box on the drum, its top
const AXY=AY+4.8;                                            // elevation axis height
const YAW=-Math.PI/4, EL=.74;                                // dish looks toward +X+Z and up
const R=8.6, FOC=6.9, VX=1.8;                                // dish radius, focal length, vertex in front of the axis
const OX0=-16.0, OX1=-4.8, OZ0=1.4, OZ1=12.6, OG=4.0, OE=7.4, OR=6.0;        // crew house: stone floor, eave, rise
const GX0=-15.4, GX1=-5.6, GZ0=-14.2, GZ1=-6.4, GE=4.2;      // generator shed
const MASTS=[[-13.6,-2.4,21],[11.8,-12.4,15]];                 // lattice masts: x, z, height
const DISH=[[238,235,226],[230,227,218],[244,242,234],[222,219,210]], DISHB=[[150,156,158],[140,146,150],[160,164,166]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

function alidade(H){ const {group,add,merge,bb,shade,pick,m,THREE}=H, g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],Q=[],c=0;
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),c||[90,96,100]]);
  bb(L,-3.4,3.0,.6,AH,-3.0,3.0,c||[196,202,204]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,3.0,3.14,c||shade([204,210,212],.12));
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,-3.14,-3.0,c||shade([204,210,212],.12));
  bb(L,-3.6,3.2,AH,AH+.3,-3.2,3.2,c||[150,154,156]);
  // yoke arms: tapered box legs carrying the bearings
  [-1,1].forEach(o=>{ for(let k=0;k<4;k++){ const y0=AH+.3+k*1.2,y1=y0+1.15,w=1.3-k*.1; bb(L,-w,w,y0,y1,o*3.4-.45,o*3.4+.45,c||shade([206,212,214],.1)); } bb(L,-.8,.8,AXY-DH-.8,AXY-DH+.8,o*3.4-.6,o*3.4+.6,c||[90,96,100]); });
  { bb(Q,3.02,3.12,1.0,2.4,-.6,.6,[96,104,100]); [[-3.5,-1.5],[-3.5,1.5]].forEach(([x,z])=>bb(Q,x-.06,x,1.2,2.2,z-.5,z+.5,[90,96,100])); }
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.any,0,0,0,g);
  { const T=[]; bb(T,-3.46,3.06,AH-.55,AH-.25,-3.18,3.18,[255,255,255]); add(merge(T.map(e=>e[0])),m.team,0,0,0,g); } }
function dish(H){ const {group,add,merge,bb,bg,shade,pick,m,THREE}=H;
  const g=group(DX,AXY,DZ); g.name='dish'; g.rotation.set(0,YAW,0); const e=group(0,0,0,g); e.rotation.set(0,0,EL);
  const X=r=>VX+r*r/(4*FOC), P=(r,t)=>[X(r),Math.cos(t)*r,Math.sin(t)*r], rings=[1.2,2.6,4.0,5.4,6.8,8.1,R], F=[],B=[],K=[], cols=DISH;
  for(let j=0;j<rings.length-1;j++){ const n=8+j*6, r0=rings[j], r1=rings[j+1]; for(let i=0;i<n;i++){ const t0=i/n*Math.PI*2+(j%2)*Math.PI/n, t1=(i+1)/n*Math.PI*2+(j%2)*Math.PI/n, C=[P(r0,t0),P(r1,t0),P(r1,t1),P(r0,t1)];
    plate4(THREE,B,C,[1,0,0],-.06,[64,70,74],0);
    plate4(THREE,K,C,[-1,0,0],.22,shade(pick(DISHB),.1),0);
    plate4(THREE,F,C,[1,0,0],.07+H.R()*.03,shade(pick(cols),.06),.035); } }
  add(merge(B),m.any,0,0,0,e); add(merge(K),m.any,0,0,0,e); if(F.length) add(merge(F),m.any,0,0,0,e);
  // back structure: hub, radial ribs, ring girder, counterweight boom
  const L=[], st=[120,128,132]; L.push([H.at(new THREE.CylinderGeometry(1.6,2.0,2.6,12),VX-1.2,0,0,0,0,Math.PI/2),[196,202,204]]);
  for(let i=0;i<12;i++){ const t=i/12*Math.PI*2, a=P(1.6,t), b=P(R*.98,t); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-.35,b[1],b[2]],.14,.14,4),st],[bg([VX-1.6,Math.cos(t)*.8,Math.sin(t)*.8],[b[0]-.3,b[1],b[2]],.1,.1,4),st]); }
  for(let i=0;i<24;i++){ const t0=i/24*Math.PI*2,t1=(i+1)/24*Math.PI*2,a=P(R*.62,t0),b=P(R*.62,t1); L.push([bg([a[0]-.35,a[1],a[2]],[b[0]-.35,b[1],b[2]],.12,.12,4),st]); }
  { bb(L,-1.4,VX-2.4,-1.0,1.0,-3.0,3.0,[196,202,204]); bb(L,-4.6,-1.4,-3.6,-1.6,-1.2,1.2,[110,118,120]); L.push([bg([-1.6,-.6,0],[-3.6,-2.6,0],.3,.3,6),st]); [-1,1].forEach(o=>L.push([H.at(new THREE.CylinderGeometry(.55,.55,.9,12),0,0,o*2.8,Math.PI/2,0,0),[90,96,100]])); }
  // rim edge
  for(let i=0;i<36;i++){ const t0=i/36*Math.PI*2,t1=(i+1)/36*Math.PI*2; L.push([bg(P(R+.05,t0),P(R+.05,t1),.12,.12,4),[236,238,236]]); }
  // quadripod and subreflector at the focus
  { const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); L.push([bg(a,f,.16,.12,6),[150,156,160]]); }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),[236,238,236]],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[196,202,204]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[170,168,162]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[118,128,122]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[104,114,108]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[104,114,108]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[96,104,100]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[196,202,204]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[150,156,160]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?[26,24,20]:[226,168,36]); mesh(L); }
function mast(H,x,z,h,i){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); lattice(L,[x,.5,z],[x,h,z],[1,0,0],[0,0,1],.5,[214,220,222],.09);
  { [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[150,148,142]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[230,232,230]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[230,232,230]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); { add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
// the round tower under the dish: sandstone, corbels, slate skirt round the machine deck, railing
function drumTower(H){ const C=DE(H), {m,add,mesh,bg,THREE,PI,cy,YEL,at,GEO}=H, L=[], T=[], n=24, h=DH, r=DR+.75; add(cy(DR-.05,DR-.05,h,n),m.slab,DX,h/2,DZ);
  C.rundturm(DX,DZ,DR-.1,0,h-1.6,{cols:C.QUADER,h:.8,len:1.5,foot:1.8,slits:[[.35,4.6,.9,1.8],[1.25,4.6,.9,1.8],[1.9,2.6,.9,1.8],[-.35,3.2,.9,1.8],[2.6,4.6,.9,1.8]]}); C.ringbox(L,DX,DZ,3.4,DR-.12,{h:.34,d:.24,n:22,q:C.SAND[1]}); C.kragsteine(DX,DZ,h-2.7,h-1.6,DR-.1,DR+.45,{n:22,q:C.SAND[2]}); C.lathe(DX,DZ,h-1.6,[[DR+1.0,0],[DR+.15,1.45]],{n:26,cols:C.SCHIEFER,th:.5}); C.ringbox(T,DX,DZ,h-1.75,DR+.92,{h:.36,d:.16,n:26,q:[1,1,1],gap:.08}); mesh(T.map(e=>e[0]),m.team);
  { const F=C.facet(DX,DZ,DR+.05,.8); C.doors(F,0,1.6,2.6,{n:1,q:C.TANNE}); F.bb(L,-1.2,1.2,2.75,3.0,0,.9,C.SAND[2]); [-1.5,1.5].forEach(s=>F.bb(L,s-.2,s+.2,2.4,2.8,0,.5,LT)); } L.push([at(cy(DR+.2,DR+.3,.16,n),DX,h-.04,DZ),C.QUADER[1]]);
  for(let i=0;i<n;i++){ const a=(i+.5)/n*2*PI,b=(i+1.5)/n*2*PI,q=DR+.1,p=(t,y)=>[DX+Math.cos(t)*q,h+y,DZ+Math.sin(t)*q]; L.push([bg(p(a,-.1),p(a,1.1),.06,.06,4),YEL]); [.55,1.1].forEach(k=>L.push([bg(p(a,k),p(b,k),.055,.055,4),YEL])); } mesh(L); }

// crew house: rubble ground floor, framed upper floor on beam ends, steep half-hipped slate roof with dormers
function ops(H){ const C=DE(H), {m,block,mesh,face}=H, L=[], Q=[], hz={rahmen:'holz',k:.9,warm:.3}, gr={...hz,shut:C.TANNE,blumen:.8}, RF={kind:'walm',mat:'schiefer',x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OE,h:OR,over:.45,ax:'z',hip:.36,fine:.9,gstep:1.75,gst:2.6}, c=(OX0+OX1)/2, g=[[c-1.5,OE+1.6],[c+1.5,OE+1.6]]; block(OX0,OX1,OZ0,OZ1,0,OE,m.slab);
  [[face('x',OX1),OZ0,OZ1,[4.8,7,9.2,11.4],[[2.0,3.8,0,2.9]]],[face('z',OZ1),OX0,OX1,[-14.4,-11.7,-9.1,-6.4],[]],[flip(face('x',OX0)),OZ0,OZ1,[3,5.7,8.3,11],[]],[flip(face('z',OZ0)),OX0,OX1,[-14.4,-11.7,-9.1],[]]].forEach(([F,a,b,S,d],i)=>{ const P=S.map(s=>[s,2.2]), U=S.map(s=>[s,5.85]); C.fenster(F,P,1.2,1.6,{rahmen:'creme',shut:C.TANNE,k:.9,warm:.35}); C.wall(F,a,b,.02,OG-.2,'tuff',{holes:[...d,...C.holes(P,1.2,1.6)]}); if(d.length) C.doors(F,2.9,1.7,2.7,{q:C.TANNE}); C.fachwerk(F,a,b,OG+.1,OE-.05,{step:1.8,w:.24,holes:C.holes(U,1.2,1.6)}); C.fenster(F,U,1.2,1.6,i>1?hz:gr); C.vorkragung(F,a,b,OG,.12,{step:.75}); });
  C.seamroof({...RF,gholes:C.holes(g,1.1,1.4)}); [face('z',OZ1),flip(face('z',OZ0))].forEach(F=>C.fenster(F,g,1.1,1.4,hz)); C.gauben(RF,'x+',[4.2,7,9.8],{t:.14,w:1.85,h:1.15}); C.gauben(RF,'x+',[5.6,8.4],{t:.55,w:1.5,h:.8,kind:'fleder'}); C.gauben(RF,'x-',[4.2,7,9.8],{t:.14,w:1.85,h:1.15}); C.schornstein(c-.9,4.6,OE+3.2,OE+OR+1.4,{w:1.1,d:1.2}); C.quoins(OX1,OZ1,.05,OG-.3,1,1,{q:C.QUADER[2],h:.55,l:.95});
  face('x',OX1).bb(L,2.4,3.4,3.1,3.3,0,.9,DK); face('x',OX1).bb(Q,2.5,3.3,3.0,3.1,.1,.8,LT); mesh(L); mesh(Q,m.sign); }

// covered timber bridge from the house to the tower
function bridge(H){ const C=DE(H), {bx,mesh,bb,face,m}=H, L=[], a=OX1-.1, b=DX-DR+.3, z0=-.7, z1=1.7, y0=4.3, y1=6.2; bx(a,b,y0,y1,z0+.05,z1-.05,m.slab); [face('z',z1),flip(face('z',z0))].forEach(F=>C.fachwerk(F,a,b,y0+.05,y1,{step:1.3,w:.2,pat:['x']})); C.seamroof({kind:'gable',mat:'schiefer',x0:a,x1:b,z0,z1,y:y1,h:1.3,over:.3,overl:0,verge:0,gable:0,ax:'x',band:0,fine:.8,s:.7}); [a+1.2,b-1].forEach(x=>[z0+.3,z1-.3].forEach(z=>bb(L,x-.16,x+.16,0,y0,z-.16,z+.16,C.EICHE))); mesh(L); }

// generator shed: rubble stone, slate roof, two round brick stacks, tank
function genshed(H){ const C=DE(H), {block,face,shutter,mesh,m}=H, FX=face('x',GX1), FZ=face('z',GZ1), L=[], P=[-13,-10.4,-7.8].map(s=>[s,2.2]); block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); C.fenster(FZ,P,1.3,1.4,{rahmen:'creme',k:.9}); C.wall(FX,GZ0,GZ1,.02,GE,'tuff',{holes:[[GZ0+1.2,GZ0+5.0,0,3.5]]}); C.wall(FZ,GX0,GX1,.02,GE,'tuff',{holes:C.holes(P,1.3,1.4)}); C.wall(flip(face('x',GX0)),GZ0,GZ1,.02,GE,'tuff',{}); C.wall(flip(face('z',GZ0)),GX0,GX1,.02,GE,'tuff',{}); shutter(FX,GZ0+1.4,GZ0+4.8,.1,3.4,C.MOOS);
  C.seamroof({kind:'hip',mat:'schiefer',x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GE,h:4.0,over:.4,ax:'x',ins:2.6,fine:.9}); [[GX0+2.2,GE+6.4],[GX0+4.2,GE+5.8]].forEach(([x,h])=>C.schlot(x,GZ0+1.9,h,.6,{y0:GE,band:0})); H.silo(GX1+1.6,GZ0+1.8,1.2,3.2,{q:[70,98,66],dome:0,rows:2,n:12}); }

registerBuilding({ id:'de-lab', name:'German Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){
  const {m,mesh,bb,bx,shade,pick,drum,tufts,RED}=H, MO=DE(H).MOOS;
  drumTower(H); alidade(H); dish(H);
  ops(H); bridge(H); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i));
  power(H);
  { const P=[]; drum(P,-2.6,12.2,MO); drum(P,-1.6,12.6,RED); drum(P,-2.2,11.2,MO); mesh(P); }
  tufts([[13.4,-8.6],[-16.2,14.2],[9.6,12.8],[-2,-14.6],[14,2]]);
} });
}
