// British radar station (gb-lab), 3 × 3 tiles, finished building only: the same plan as `lab`. Kept: giant dish on its turntable (groups `alidade` and `dish` turn), round
// drum under it, operations block with the cable bridge, generator shed, two masts, transformer pad.
// British: a radio telescope. The dish hangs between two white lattice towers with a white wheel girder behind it, the drum is a yellow-brick observatory with white
// courses, the operations block post-war concrete with walkways and coloured doors.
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
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'gb-lab', name:'British Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){
  const C=GB(H);
  const {m,mesh,bb,bx,shade,pick,drum,tufts,BLU,RED}=H;
  drumTower(H,C); alidade(H,C); dish(H,{});
  ops(H,C); bridge(H); genshed(H,C); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i));
  power(H);
  { const P=[]; drum(P,-2.6,12.2,BLU); drum(P,-1.6,12.6,RED); drum(P,-2.2,11.2,BLU); mesh(P); }
  tufts([[13.4,-8.6],[-16.2,14.2],[9.6,12.8],[-2,-14.6],[14,2]]);
} });

const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

// observatory drum: brick with white courses, arched door and windows, stone balustrade
function drumTower(H,C){ const {m,add,mesh,shade,pick,at,THREE,bg}=H,L=[],G=[],h=DH; C.ringwall(DX,DZ,DR,DR,0,1.1,{kind:C.PORT,len:1.4,h:.55,v:.12}); C.ringwall(DX,DZ,DR-.08,DR-.08,1.1,h-.5,{kind:'stock',bands:[3.6,6.6],len:.95,h:.42}); C.teamring(DX,DZ,DR+.02,h-1.25,{h:.45});
  const put=(a,w,y0,y1,d,q,o=0,l=L)=>l.push([at(new THREE.BoxGeometry(w,y1-y0,.3),DX+Math.sin(a)*(DR+d)+Math.cos(a)*o,(y0+y1)/2,DZ+Math.cos(a)*(DR+d)-Math.sin(a)*o,0,a,0),q]); const W=C.PORT[2];
  for(let k=0;k<12;k++){ const a=(k+.5)/12*2*Math.PI; if(k===1){ put(a,1.7,0,2.9,.0,C.DGREEN); put(a,.12,0,2.9,.06,C.IRONW); [-1.05,1.05].forEach(o=>put(a,.36,0,3.0,.1,W,o)); put(a,2.7,3.0,3.45,.2,W); continue; } [[1.5,3.2],[4.3,6.2]].forEach(([y0,y1],j)=>{ if(j===0&&(k===9||k===10||k===8)) return; put(a,1.0,y0,y1,-.02,shade(pick(H.R()<.25?H.WARM:H.GLASS),.25),0,G); [-.58,.58].forEach(o=>put(a,.2,y0,y1+.1,.02,W,o)); put(a,.08,y0,y1,.03,C.IRONW); put(a,1.0,(y0+y1)/2-.04,(y0+y1)/2+.04,.03,C.IRONW); put(a,1.5,y0-.2,y0,.12,W); put(a,1.4,y1+.05,y1+.4,.06,W); }); }
  const n=30; for(let i=0;i<n;i++){ const a=(i+.5)/n*2*Math.PI,w=2*DR*Math.tan(Math.PI/n); put(a,w+.02,h-.55,h,.3,shade(C.PORT[i%3],.08)); put(a,w*.36,h,h+.75,.25,W); put(a,w+.02,h+.75,h+.95,.22,shade(W,.05)); } L.push([at(H.cy(DR,DR,.12,30),DX,h-.02,DZ),C.LEAD[1]]); mesh(L); mesh(G,m.pane); }

// turntable with two white lattice towers that carry the dish between them
function alidade(H,C){ const {group,add,merge,bb,bg,shade,m,THREE}=H,g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],q=C.IRONW,A=AXY-DH,bar=(a,b,r=.13)=>L.push([bg(a,b,r,r,5),shade(q,.06)]);
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),[90,96,100]]); bb(L,-2.6,2.2,.6,AH-.6,-2.6,2.6,shade(C.PANELW[0],.05)); for(let i=0;i<4;i++) [-1,1].forEach(s=>bb(L,-2.5+i*1.18+.05,-2.5+(i+1)*1.18-.05,.7,AH-.7,s*2.7-.07,s*2.7+.07,shade(C.PANELW[i%3],.1)));
  const ZT=8.95,y0=1.3,y1=3.2; [-1.7,1.5].forEach(x=>{ [y0,y1].forEach(y=>bar([x,y,-ZT-.6],[x,y,ZT+.6],.17)); const n=12; for(let i=0;i<n;i++){ const a=-ZT-.6+(2*ZT+1.2)*i/n,b=a+(2*ZT+1.2)/n; bar([x,i%2?y0:y1,a],[x,i%2?y1:y0,b],.1); bar([x,y0,b],[x,y1,b],.09); } }); for(let i=0;i<=12;i++){ const z=-ZT-.6+(2*ZT+1.2)*i/12; [y0,y1].forEach(y=>bar([-1.7,y,z],[1.5,y,z],.09)); }
  [-1,1].forEach(s=>{ const z=s*ZT,P=[[-1.7,-.6],[1.5,-.6],[1.5,.6],[-1.7,.6]],at2=(k,t)=>{ const [x,o]=P[k%4],f=1-.62*t; return [(x+.1)*f-.1,y1+(A+.6-y1)*t,z+o*f]; },n=4; for(let j=0;j<n;j++) for(let k=0;k<4;k++){ bar(at2(k,j/n),at2(k,(j+1)/n),.16); bar(at2(k,j/n),at2(k+1,(j+1)/n),.09); bar(at2(k+1,j/n),at2(k,(j+1)/n),.09); bar(at2(k,(j+1)/n),at2(k+1,(j+1)/n),.1); } bb(L,-.9,.7,A-.7,A+.9,z-.6,z+.6,shade(C.PANELW[1],.05)); L.push([bg([-.1,A,z],[-.1,A,s*2.2],.34,.34,10),shade(q,.05)]); L.push([bg([-.1,A+.9,z],[-.1,A+2.6,z],.07,.05,5),[90,96,100]]); });
  add(merge(L),m.any,0,0,0,g); const T=[]; [-1.88,1.68].forEach(x=>{ for(let i=0;i<14;i++) T.push(new THREE.BoxGeometry(.08,.34,1.12).translate(x,y0-.02,-ZT+.05+i*1.37)); }); [-1,1].forEach(s=>T.push(new THREE.BoxGeometry(1.76,.4,1.36).translate(-.1,A+.55,s*ZT))); add(merge(T),m.team,0,0,0,g); [-1,1].forEach(s=>add(new THREE.SphereGeometry(.2,8,6),m.lamp,-.1,A+2.7,s*ZT,g)); }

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
  if(feed){ const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); L.push([bg(a,f,.16,.12,6),[150,156,160]]); }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),[236,238,236]],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[196,202,204]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  // the wheel girder behind the dish: two white rings with lattice between
  { const W=[],n=22,rr=7.4,p=(i,z,r)=>{ const a=(.25+.5*i/n)*2*Math.PI,y=Math.sin(a)*r; return [Math.min(VX+1.6+Math.cos(a)*r*.62,VX+y*y/(4*FOC)-.45),y,z]; }; [-1.3,1.3].forEach(z=>{ for(let i=0;i<n;i++) W.push([bg(p(i,z,rr),p(i+1,z,rr),.19,.19,5),shade([232,234,230],.05)]); }); for(let i=0;i<=n;i++){ W.push([bg(p(i,-1.3,rr),p(i,1.3,rr),.09,.09,4),[226,230,226]]); if(i<n) W.push([bg(p(i,i%2?-1.3:1.3,rr),p(i+1,i%2?1.3:-1.3,rr),.08,.08,4),[226,230,226]]); if(i%3===0) W.push([bg(p(i,0,rr),[VX-1.4,0,0],.09,.09,4),[214,220,218]]); } add(merge(W),m.any,0,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }


// operations block: board concrete, two walkway decks with coloured doors, round stair drum
function ops(H,C){ const {m,bb,mesh,shade,face,unit,bg,dishAt}=H,{flip}=C,o={x0:OX0+.2,x1:OX1-1.3,z0:OZ0,z1:OZ1-1.3},E=OE+.4,FX=face('x',o.x1),FZ=face('z',o.z1),L=[]; H.bx(o.x0,o.x1,0,E,o.z0,o.z1,m.slab); C.faces(o).forEach(([F,a,b])=>C.wall(F,a,b,0,E,'board',{th:.9}));
  FX.bb(L,o.z0+3.6,o.z0+6.2,0,2.35,0,.18,C.IRONW); [4.25,5.55].forEach(s=>FX.bb(L,o.z0+s-.58,o.z0+s+.58,0,2.2,.1,.26,C.DGREEN)); [[FX,o.z0+.8,o.z0+3],[FX,o.z0+6.8,o.z1-.6],[FZ,o.x0+.8,o.x1-3.6]].forEach(([F,a,b])=>H.glaze(F,a,b,.9,2.1,Math.round((b-a)/1),1,{warm:.3}));
  C.decks(FX,o.z0,o.z1-.0,[2.95,5.95],{d:1.05,h:.95,bay:3.3,fl:3}); C.decks(FZ,o.x0,o.x1-1.2,[2.95,5.95],{d:1.05,h:.95,bay:3.3,fl:3}); [[FX,o.z0,o.z1],[FZ,o.x0,o.x1]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/2.2); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,E-.5,E+.6,-.4,1.3,shade(C.BOARD[i%4],.12)); F.bb(L,a,b,E+.6,E+.76,-.45,1.36,C.PORT[1]); C.teamline(F,a,b,E+.05,{h:.36,d:1.32}); });
  C.stairdrum(o.x1+.15,o.z1+.05,1.25,0,E+2.2,{band:1}); const y=H.flat(o.x0,o.x1,o.z0,o.z1,E+.3,{p:.4,o:.1}); unit(o.x0+3,y,o.z0+3,2.6,1.3,3,2); unit(o.x0+3.2,y,o.z1-2.2,2.2,1.1,2.2,1); L.push([bg([o.x1-3,y,o.z1-3.4],[o.x1-3,y+2,o.z1-3.4],.16,.16,8),[150,154,156]]); bb(L,o.x1-3.9,o.x1-2.1,y,y+.4,o.z1-4.3,o.z1-2.5,C.PORT[3]); mesh(L); dishAt(o.x1-3,y+2,o.z1-3.4,1.5,Math.PI/4,.8); }

// enclosed cable bridge from the ops block to the drum door level
function bridge(H){ const {bx,bb,mesh,shade,pick,m}=H, L=[], y0=5.0, y1=6.6, z0=-.6, z1=1.6; bb(L,OX1-.1,DX-DR+.2,y0,y0+.3,z0,z1,[150,154,156]); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z1-.1,z1+.05,shade([204,210,212],.12)); for(let i=0;i<5;i++) bb(L,OX1+i*1.0+.05,OX1+(i+1)*1.0-.05,y0+.3,y1,z0-.05,z0+.1,shade([204,210,212],.12)); bb(L,OX1-.1,DX-DR+.2,y1,y1+.25,z0-.1,z1+.1,[150,154,156]); bb(L,OX1+1.6,OX1+1.9,0,y0,z0+.4,z0+.7,[90,96,100]); bb(L,OX1+1.6,OX1+1.9,0,y0,z1-.7,z1-.4,[90,96,100]); mesh(L); }
// generator house: yellow brick, slate, two square flues
function genshed(H,C){ const {m,face,shutter}=H,{flip}=C,o={x0:GX0,x1:GX1,z0:GZ0+.2,z1:GZ1},E=GE-1,FX=face('x',o.x1),FZ=face('z',o.z1),P=[-13.4,-10.5,-7.6].map(s=>[s,.9]); H.bx(o.x0,o.x1,0,E,o.z0,o.z1,m.slab); shutter(FX,-13,-9.4,.1,3.3,C.DGREEN); C.wall(FX,o.z0,o.z1,0,E,'stock',{bands:[E-.4],holes:[[-13,-9.4,0,3.3]]}); C.archwins(FZ,P,1.5,2.6,{cols:C.STOCK,nx:2,rise:.4}); C.wall(FZ,o.x0,o.x1,0,E,'stock',{bands:[E-.4],holes:C.archholes(P,1.5,2.6)}); [[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,a,b])=>C.wall(F,a,b,0,E,'stock',{bands:[E-.4]}));
  C.seamroof({...o,y:E,h:2.9,over:.35,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.STOCK,fine:.85}); C.gablend(FX,(o.z0+o.z1)/2,o.z1-o.z0,E,2.9,{over:.35,n:0,round:1.2}); [GX0+2.2,GX0+4.4].forEach(x=>C.millstack(x,GZ0+2,GE+6,1.1,{y0:E+.6,kind:'stock',taper:.8,band:x<GX0+3?0:1,bands:[.5]})); }

// transformer pad feeding the drive motors: two transformers with fins and bushings, a switch cabinet, cable trench
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[170,168,162]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[118,128,122]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[104,114,108]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[104,114,108]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[96,104,100]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[196,202,204]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[150,156,160]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?[26,24,20]:[226,168,36]); mesh(L); }
// guyed lattice mast with a team band, aerials and a beacon
function mast(H,x,z,h,i,short=0,burnt=0){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); lattice(L,[x,.5,z],[x,h,z],[1,0,0],[0,0,1],.5,burnt?[120,120,118]:[214,220,222],.09);
  if(!short&&!burnt){ [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[150,148,142]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[230,232,230]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[230,232,230]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); if(!short&&!burnt){ add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
}
