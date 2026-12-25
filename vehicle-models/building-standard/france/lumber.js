// French sawmill (fr-lumber, "scierie"), 2 x 2 tiles: the same plan as `lumber`. Kept: the gabled saw hall, the open saw line with its giant blade
// under a lean-to canopy, the log conveyor climbing into the hall (animated), the sawdust silo with its cyclone, log piles, sawn stacks and loader.
// French: a Landes mill of oak posts filled with pine boards on a pale stone foot, a warm terracotta tile roof with gabled dormers, a zinc canopy
// on riveted grey-green lattice posts, pine-green shutters and doors, the board SCIERIE, a round brick boiler stack with cream rings.
{
// the French kit with this building's own defaults: pale stone foot, oak frame filled with pine boards, drawn storey by storey
const FK=H=>{ const C=FR(H),BOARD=[[222,186,134],[210,174,122],[232,197,146],[198,162,112]],rs=C.rustic; const logs=(F,a,b,y0,y1,{holes=[]}={})=>{ const n=Math.max(1,Math.round((y1-y0)/3.6)),e=(y1-y0)/n; for(let i=0;i<n;i++) C.colombage(F,a,b,y0+i*e,y0+(i+1)*e,{q:C.OAK[0],cols:BOARD,step:1.42,cross:.12,holes}); };
  return {...C, logs, logcorner:()=>{}, rustic:(F,a,b,c,d,o={})=>rs(F,a,b,c,d,{cols:C.LIME,...o}), brokenlogs:(F,a,b,f,{y0=0,holes=[]}={})=>C.brokentimber(F,a,b,f,{y0,holes,cols:BOARD,step:1.42}) }; };
const ZC=[[118,130,138],[106,118,127],[128,140,147],[98,110,119]], PINEQ=[[56,92,70],[50,84,64],[64,102,78]];   // aged zinc, pine green
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-15, HX1=-1, HZ0=-12, HZ1=11, E=13, RI=5.4, RC=-8;   // saw hall: walls, eaves, roof rise, ridge line
const CX1=9.4, CZ0=-12, CZ1=7, CH=9.5;                          // saw-line canopy: outer frame line, depth, eave
const SX=4.6, SZ=-15.6, SR=2.6, SH=16;                           // sawdust silo
const CVA=[15,1.0,9.2], CVB=[-1,8.8,9.2];                         // log conveyor: foot and head
const BLADE=[2.6,3.2,-2.5];                                      // the big saw blade
const LR=.42, PLT=2.2;                                             // top of the stone foot
const STV=[[212,208,196],[202,198,187],[222,218,207],[192,189,179]], OLDB=[[146,112,76],[134,101,68],[158,122,84],[122,92,62]];
const WINF=[-12.3,-8,-3.7].map(s=>[s,10.75]), DRF=[-10.8,-5.2], DRH=6.2, SDF=[-4.25,-2.35], CHM=[-12.2,-7.2];
const RFS=C=>({ main:{kind:'gable',ax:'z',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:E-.3,h:RI+.4,over:.9,mat:'tile',gable:'boards',gcols:OLDB,band:0},
  can:{kind:'lean',A:[CX1+1.4,9.95,CZ1+.7],B:[CX1+1.4,9.95,CZ0-.6],C:[-1.1,12.35,CZ0-.6],D:[-1.1,12.35,CZ1+.7],mat:'zinc',cols:ZC,band:1} });
// timber-framed walls of the hall up to height h on their stone foot
const walls=(H,C,h=E,{cols=C.LOG,back=1}={})=>{ const {face}=H,F=face('z',HZ1-.2),X=face('x',HX1-.2),o={r:LR,cols,len:6}, hz=[[DRF[0]-.4,DRF[1]+.4,0,DRH+.5],[SDF[0],SDF[1],0,3.7],...C.holes(WINF,1.5,2.3)];
  C.rustic(F,HX0,HX1,.02,PLT,{h:.72,holes:hz}); C.rustic(X,HZ0,HZ1,.02,PLT,{h:.72}); C.logs(F,HX0+.2,HX1-.2,PLT,h,{...o,holes:hz}); C.logs(X,HZ0+.2,HZ1-.2,PLT,h,{...o,holes:[[7.6,10.8,8,h]]}); if(back){ const B=C.flip(face('x',HX0+.2)),N=C.flip(face('z',HZ0+.2)); C.rustic(B,HZ0,HZ1,.02,PLT,{h:.72}); C.rustic(N,HX0,HX1,.02,PLT,{h:.72}); C.logs(B,HZ0+.2,HZ1-.2,PLT,h,o); C.logs(N,HX0+.2,HX1-.2,PLT,h,o); }
  [[HX1-.2,HZ1-.2,1,1],[HX0+.2,HZ1-.2,-1,1],[HX1-.2,HZ0+.2,1,-1],[HX0+.2,HZ0+.2,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,PLT,h,i,j,{r:LR,cols,o:.8})); };
const TREES=(tree,d=0)=>{ tree(-15.4+d,14.4-d,8.5,1.9); tree(11.6,-15.4+d,10,2.2); tree(15.8-d,-13.4,7,1.6); };   // d keeps them inside the finished outline in the stages
// the same three trees after the site has been cleared or burnt. mode 'b1': two stand, the third felled (fresh stump, trunk
// lying); 'd1': one charred snag with bare limbs, one burnt trunk thrown flat, one scorched stump; 'd2': only low burnt
// stumps and a charred trunk on the ground// rubble heap like the kit's, but every chunk is lifted so nothing sinks below the grass (keeps the ruin on the ground)
const heap=(H,x0,x1,z0,z1,h,n,{cols=null,ember=.04}={})=>{ const {R,J,PI,at,GEO,shade,pick,mesh,m,BURNT}=H, C=cols||[...BURNT,[150,146,138],[132,120,106]], L=[],Q=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
  for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+1+(x1-x0-2)*u,z=z0+1+(z1-z0-2)*v,f=Math.sin(PI*u)*Math.sin(PI*v),y=h*f*(.25+R()*.6),k=R(); const g=k<.5?GEO(.6+R()*1.5,.18+R()*.25,.5+R()*1.1):k<.8?GEO(.35+R()*.8,.3+R()*.6,.35+R()*.8):GEO(1.4+R()*2,.2,.2); L.push([up(at(g,x,Math.max(.15,y),z,J(.9),R()*3,J(.9))),k>=.8?shade([112,70,50],.4):shade(pick(C),.35)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,Math.max(.15,y)+.3,z,0,R()*3,0),[255,122,32]]); }
  for(let i=0;i<14;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4,hh=h*.5*Math.sin(PI*u)*Math.sin(PI*v)+.2; L.push([at(GEO((x1-x0)/4,hh,(z1-z0)/4),x0+(x1-x0)*u,hh/2,z0+(z1-z0)*v,0,J(.5),0),shade([70,66,62],.3)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); };
const SNAGS=(H,mode)=>{ const {bg,at,cy,mesh,shade,pick,R,J,m}=H, L=[], E=[], CH=[[44,38,34],[54,46,40],[38,34,30],[62,52,44]], BARK=[84,62,44], CUT=[214,178,120];
  const stump=(x,z,h,r,fresh)=>{ L.push([at(cy(r*.9,r,h,9),x,h/2,z),fresh?BARK:shade(pick(CH),.15)],[at(cy(r*.92,r*.92,.06,9),x,h+.03,z),fresh?CUT:[30,26,24]]); for(let k=0;k<4;k++){ const a=k*1.57+J(.6); L.push([bg([x,.25,z],[x+Math.cos(a)*r*2.2,.05,z+Math.sin(a)*r*2.2],r*.35,r*.15,5),fresh?BARK:shade(pick(CH),.15)]); } };
  const log=(A,B,r,fresh)=>{ L.push([bg(A,B,r,r*.75,8),fresh?BARK:shade(pick(CH),.12)]); if(fresh) L.push([at(cy(r*.95,r*.95,.06,8),A[0],A[1],A[2],0,0,0),CUT]); for(let k=0;k<(fresh?3:5);k++){ const t=.3+R()*.6, P=A.map((v,i)=>v+(B[i]-v)*t); L.push([bg(P,[P[0]+J(2.4),P[1]+.4+R()*1.2,P[2]+J(2.4)],.1,.04,4),fresh?BARK:shade(pick(CH),.15)]); } };
  if(mode==='b1'){ H.tree(-15.4,14.4,8.5,1.9); H.tree(11.6,-15.4,10,2.2); stump(15.8,-13.4,.7,.36,1); log([15.4,.36,-12.4],[15.8,.3,-6.6],.32,1); }
  if(mode==='d1'){ // charred snag: trunk broken at mid height, two bare limbs
    L.push([bg([-15.4,0,14.4],[-15.3,4.6,14.5],.36,.24,8),shade(pick(CH),.1)],[bg([-15.3,3.6,14.5],[-16.6,6.0,14.0],.12,.05,5),pick(CH)],[bg([-15.35,4.2,14.45],[-14.2,6.4,15.2],.1,.04,5),pick(CH)],[bg([-15.3,2.8,14.5],[-16.8,3.9,15.6],.08,.03,4),pick(CH)]);
    stump(11.6,-15.4,1.4,.38,0); log([12.0,.45,-15.2],[17.4,.35,-16.6],.34,0); stump(15.8,-13.4,2.1,.3,0); L.push([bg([15.8,2.0,-13.4],[16.9,3.1,-13.0],.1,.04,4),pick(CH)]);
    [[11.8,-15.2],[15.8,-13.4],[-15.4,14.4]].forEach(([x,z])=>{ for(let k=0;k<3;k++) E.push([at(H.GEO(.3,.12,.24),x+J(1.2),.12,z+J(1.2),0,R()*3,0),[255,122,32]]); }); }
  if(mode==='d2'){ stump(-15.4,14.4,.9,.36,0); stump(11.6,-15.4,.7,.38,0); stump(15.8,-13.4,.5,.3,0); log([-15.0,.38,13.8],[-10.2,.32,16.0],.34,0); log([12.0,.42,-15.2],[17.4,.35,-16.6],.34,0); }
  mesh(L,m.any); if(E.length) mesh(E,m.sign); };

const PI=Math.PI, FRZ=[0,1,2,3,4,5].map(i=>HZ0+.35+i*(HZ1-HZ0-.7)/5);   // portal frame lines of the saw hall
const CCZ=[CZ0+.4,-5.8,.6,CZ1-.4];                                        // canopy column lines

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,BURNT,YEL,STEEL,CONC,CLAD,face,add,group,merge,block}=H, C=FK(H), PRIMER=C.WOOD;
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]], CHAR=[[46,40,36],[36,32,30],[58,50,44]];
  const flip=C.flip;
  const log=(L,a,b,r,burnt)=>{ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06), end=burnt?[70,56,44]:[206,164,108];
    L.push([bg(a,b,r,r*.93,9),shade(pick(burnt?CHAR:BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade(end,.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade(end,.2)]); };
  const pile=(L,x,z,n,r,l,burnt)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r,burnt); } };
  const scatter=(L,P,burnt)=>P.forEach(([x,z,t])=>{ const c=Math.cos(t)*2.6,s=Math.sin(t)*2.6; log(L,[x-c,.62,z-s],[x+c,.62,z+s],.6,burnt); });
  const cvp=(t,h=0)=>[CVA[0]+(CVB[0]-CVA[0])*t,CVA[1]+(CVB[1]-CVA[1])*t+h,CVA[2]];
  // portal frames: columns to h, rafters to the ridge once the columns reach the eaves
  const frames=(L,h,{roof=1,cols=PRIMER,only}={})=>FRZ.forEach((z,i)=>{ if(only&&!only.includes(i)) return; const c=()=>shade(pick(cols),.2);
    [HX0+.3,HX1-.3].forEach(x=>{ bb(L,x-.22,x+.22,.2,h,z-.22,z+.22,c()); bb(L,x-.5,x+.5,0,.42,z-.5,z+.5,[150,148,142]); });
    if(roof&&h>=E){ const F=face('z',z-.2); F.bar(L,[HX0+.1,E-.2],[RC,E+RI-.25],.5,.4,c()); F.bar(L,[HX1-.1,E-.2],[RC,E+RI-.25],.5,.4,c()); } });
  const purl=(L,ts,side,z0,z1,cols=PRIMER)=>ts.forEach(t=>{ const x0=side<0?HX0:HX1,x=x0+(RC-x0)*t,y=E+RI*t; bb(L,x-.13,x+.13,y-.05,y+.22,z0,z1,shade(pick(cols),.2)); });
  const hallBase=()=>block(HX0,HX1,HZ0,HZ1,0,2.2,m.slab);
  const ccol=(L,z,h,c=null)=>{ if(h>.9){ C.ironpost(L,CX1-.4,z,.7,h,{w:.62,q:c||C.IRON[0]}); if(!c&&h>9) [-1,1].forEach(s=>{ for(let i=0;i<4;i++){ const p=i=>[CX1-.4,h-2.3+2.2*Math.sin(i/4*PI/2),z+s*(.3+1.9*(1-Math.cos(i/4*PI/2)))]; L.push([bg(p(i),p(i+1),.13,.13,5),shade(C.IRON[1],.1)]); } }); } bb(L,CX1-.9,CX1+.1,.2,.95,z-.45,z+.45,c?[70,66,62]:shade(C.LIME[0],.1)); };
  // silo shell ring by ring; part leaves the ring open, rag tears the top edge
  const ring=(L,row,{cols=STV,rag=0,part=1,n=26}={})=>{ const e=SH/6; for(let i=0;i<n;i++){ if(i>=n*part) continue; const t=i/n*2*PI, h=rag?(e-.1)*(.12+R()*.88):e-.1; L.push([at(GEO(2*SR*Math.tan(PI/n)-.05,h,.24),SX+Math.sin(t)*SR,row*e+h/2+.05,SZ+Math.cos(t)*SR,0,t,0),shade(pick(cols),.32)]); } };
  const siloCore=h=>add(cy(SR-.04,SR-.04,h,14),m.black,SX,h/2,SZ);
  const siloCap=(y,cols)=>{ const L=[]; L.push([at(cy(SR+.2,SR+.2,.3,14),SX,y,SZ),shade(pick(cols),.2)]); mesh(L,m.any); };
  const ladder=(L,h,q=[40,38,36])=>{ const t=.9,x=SX+Math.sin(t)*(SR+.3),z=SZ+Math.cos(t)*(SR+.3); for(let y=.4;y<h;y+=.55) L.push([at(GEO(.8,.09,.12),x,y,z,0,t,0),q]); [-.38,.38].forEach(o=>L.push([at(GEO(.09,h,.09),x+Math.cos(t)*o,h/2,z-Math.sin(t)*o),q])); };
  // saw line bed and rollers
  const bed=(L,{burnt=0,rollers=1}={})=>{ bb(L,2.2,6.2,.3,1.9,-11,5.6,burnt?shade([62,60,56],.2):shade([112,116,108],.2)); if(rollers) for(let i=0;i<17;i++) L.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),burnt?[40,38,36]:[70,70,68]]); [3.0,5.4].forEach(x=>bb(L,x-.12,x+.12,1.9,2.3,-11,5.6,burnt?[78,66,46]:YEL)); bb(L,1.2,2.2,.3,4.4,-3.4,-1.6,burnt?[48,48,46]:[60,92,78]); };
  const blade=(x,y,z,rx,ry,rz,{burnt=0,miss=0}={})=>{ const g=group(x,y,z); g.rotation.set(rx,ry,rz); add(at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2),m.plateG,0,0,0,g); if(burnt){ const C=[]; for(let i=0;i<9;i++){ const t=R()*2*PI,r=.6+R()*1.5; C.push([at(cy(.3+R()*.4,.3+R()*.4,.17,7),.0,Math.sin(t)*r,Math.cos(t)*r,0,0,PI/2),shade([52,48,44],.3)]); } add(merge(C),m.any,0,0,0,g); } const T=[]; for(let i=0;i<24;i++){ if(miss&&R()<miss) continue; const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),0,Math.sin(t)*2.35,Math.cos(t)*2.35,-t+.6),burnt?shade([96,92,88],.3):[196,200,198]]); } add(merge(T),m.any,0,0,0,g); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,.1,0,0,g); return g; };
  // conveyor between t0 and t1: legs, rails, rollers
  const conv=(L,t0,t1,{rails=1,cols=[YEL,STEEL[1]]}={})=>{ const n=14; if(rails){ [-1.1,1.1].forEach(o=>L.push([bg(cvp(t0,0).map((v,k)=>k===2?v+o:v),cvp(t1,0).map((v,k)=>k===2?v+o:v),.24,.24,4),cols[0]])); } for(let i=0;i<=n;i++){ const t=i/n; if(t<t0-.01||t>t1+.01) continue; const [x,y]=cvp(t); if(rails) L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),cols[1]])); } };
  // sheet tiles across any sloping plane (roof pieces that have dropped, slumped canopy)
  const plane=(L,o,u,v,tw,th,cols,{skip=0,jit=0}={})=>{ const O=new THREE.Vector3(...o),U=new THREE.Vector3(...u),W=new THREE.Vector3(...v),nu=Math.max(1,Math.round(U.length()/tw)),nv=Math.max(1,Math.round(W.length()/th)),eu=U.clone().normalize(),ev=W.clone().normalize(),n=new THREE.Vector3().crossVectors(ev,eu); if(n.y<0){ eu.negate(); n.negate(); }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(R()<skip) continue; const c=O.clone().addScaledVector(U,(i+.5)/nu).addScaledVector(W,(j+.5)/nv).addScaledVector(n,J(jit)); const g=GEO(U.length()/nu-.07,.1,W.length()/nv-.07); g.rotateX(J(jit)); g.rotateZ(J(jit)); g.applyMatrix4(new THREE.Matrix4().makeBasis(eu,n,ev).setPosition(c)); L.push([g,shade(pick(cols),.3)]); } };
  // site materials
  const beams=(L,x,z,n,len,al)=>{ for(let i=0;i<n;i++){ const y=.3+(i>>1)*.42,o=(i%2)*.7-.35; al?bb(L,x+o-.2,x+o+.2,y,y+.4,z-len/2,z+len/2,shade(pick(PRIMER),.3)):bb(L,x-len/2,x+len/2,y,y+.4,z+o-.2,z+o+.2,shade(pick(PRIMER),.3)); } [-1,1].forEach(s=>al?bb(L,x-.8,x+.8,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60]):bb(L,x+s*len*.35-.15,x+s*len*.35+.15,0,.3,z-.8,z+.8,[120,92,60])); };
  const sheets=(L,x,z,len,k,cols=CLAD,w=1.3)=>{ [-1,1].forEach(s=>bb(L,x-w/2-.1,x+w/2+.1,0,.25,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60])); for(let i=0;i<k;i++) bb(L,x-w/2,x+w/2,.25+i*.2,.42+i*.2,z-len/2,z+len/2,shade(pick(cols),.2)); bb(L,x-w/2-.03,x+w/2+.03,.25+k*.2-.12,.25+k*.2-.04,z-.1,z+.1,[44,98,150]); };
  // cyclone off the silo top, laid down when wrecked
  const cyclone=(x,y,z,rz,burnt)=>{ const g=group(x,y,z); g.rotation.z=rz; const L=[]; L.push([new THREE.CylinderGeometry(1.5,.3,2.6,12),burnt?[60,58,56]:[186,194,198]],[at(cy(1.55,1.55,1.6,12),0,2.1,0),burnt?[78,74,70]:[204,210,212]]); add(merge(L),m.any,0,0,0,g); return g; };
  const loader=burnt=>{ const L=[],Y=burnt?[70,62,50]:YEL,G=burnt?[40,38,36]:[52,58,62]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,Y); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,G); bb(L,-1.0,.6,2.1,3.6,-.95,.95,burnt?[30,30,30]:[70,112,124]); bb(L,-1.2,.8,3.6,3.85,-1.1,1.1,Y); H.wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),Y],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[70,68,64]); H.place(L,15.0,2.4,PI/2); };
  const burntSlab=(x0,x1,z0,z1)=>{ const L=[],nx=Math.round((x1-x0)/2.3),nz=Math.round((z1-z0)/1.5); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+.04,x0+(i+1)*(x1-x0)/nx-.04,0,.3-R()*.06,z0+j*(z1-z0)/nz+.04,z0+(j+1)*(z1-z0)/nz-.04,shade(pick(R()<.6?BURNT:CONC),.3)); bb(L,x0+.2,x1-.2,0,.2,z0+.2,z1-.2,[40,38,36]); mesh(L,m.any); };
  return {C,burntSlab,flip,log,pile,scatter,cvp,frames,purl,hallBase,ccol,ring,siloCore,siloCap,ladder,bed,blade,conv,plane,beams,sheets,cyclone,loader};
};

registerBuilding({ id:'fr-lumber', name:'French Sawmill', role:'Gathers and saws timber · 2 × 2 tiles', dist:88, ty:8.5, seed:55,
// in the game the log conveyor runs: the logs ride up the belt one slot (three roller pitches) per loop, the top one
// disappears into the hall's intake and a fresh log grows onto the belt at the foot.
anim:{ frames:12, fps:5, run(root,t){ const dx=(CVB[0]-CVA[0])*3/14*t, dy=(CVB[1]-CVA[1])*3/14*t;
  root.traverse(o=>{ if(o.name==='clog'){ o.position.x+=dx; o.position.y+=dy; } }); const e=root.getObjectByName('clognew'); if(t>0){ const k=t*t*(3-2*t); e.visible=true; e.scale.setScalar(Math.max(.01,k)); } } },

build(H){
  const {skin,THREE,add,m,PI,V,J,cy,at,bg,shade,pick,bb,roof,face,trim,STEEL,glaze,posts,mesh,GEO,block,gable,bigdoor,silo,pipe,YEL,c8,tufts,tree,wheels,place,group}=H, K=kit(H), C=K.C, RF=RFS(C);
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]];
  const log=(L,a,b,r)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06); L.push([bg(a,b,r,r*.93,9),shade(pick(BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade([206,164,108],.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade([206,164,108],.2)]); };
  // saw hall: oak frame and boards on a stone foot, tile roof
  { const Z=face('z',HZ1+.05); block(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,0,E,m.slab); walls(H,C); C.seamroof(RF.main);
    C.fenetres(Z,WINF,1.5,2.3,{style:'bois',shut:C.PINE,warm:.14}); C.hsign(Z,-8,8.02,'SCIERIE',{size:1.45,pad:.45}); trim(Z,HX0+.4,HX1-.4,E-.55,.34);
    // plank doors with white X bracing on a rail
    { const L=[],[a,b]=DRF,c=(a+b)/2,h=DRH,W=C.WHITE; Z.bx(a-.4,b+.4,0,h+.4,-.35,0,m.black); for(let i=0;i<10;i++){ const w=(b-a)/10; Z.bb(L,a+i*w+.03,a+(i+1)*w-.03,.1,h,.0,.16,shade(pick(PINEQ),.18)); } [[a,c],[c,b]].forEach(([p,q])=>{ Z.bb(L,p,q,.1,.42,.14,.3,W); Z.bb(L,p,q,h-.36,h,.14,.3,W); Z.bb(L,p,p+.3,.1,h,.14,.3,W); Z.bb(L,q-.3,q,.1,h,.14,.3,W); Z.bar(L,[p+.2,.4],[q-.2,h-.35],.24,.3,W); Z.bar(L,[p+.2,h-.35],[q-.2,.4],.24,.3,W); }); Z.bb(L,a-.7,b+.7,h+.1,h+.45,0,.5,[52,60,66]); mesh(L); }
    // saw-blade sign in the gable
    { const L=[],y=15.25,r=1.75,z=HZ1; for(let i=0;i<18;i++){ const t=i/18*2*PI; L.push([at(GEO(.42,.6,.22),-8+Math.sin(t)*r,y+Math.cos(t)*r,z+.3,0,0,-t+.5),[206,214,218]]); } L.push([at(cy(r,r,.24,24),-8,y,z+.3,PI/2),[214,222,226]],[at(cy(.62,.62,.34,16),-8,y,z+.32,PI/2),[34,38,42]],[at(cy(.22,.22,.44,10),-8,y,z+.34,PI/2),[214,222,226]]); mesh(L,m.bladeS); }
    // louvred ridge vent, dormers on the lit slope, boiler chimney
    { const L=[],y=E+RI,a=-8.95,b=-7.05,c=-4.5,d=6.5; block(a,b,c,d,y-.6,y+1.15,m.black); [[face('x',b),c,d],[face('z',d),a,b],[C.flip(face('x',a)),c,d]].forEach(([F,s0,s1])=>{ const n=Math.max(1,Math.round((s1-s0)/2.2)); for(let k=0;k<n;k++) for(let i=0;i<3;i++) F.bb(L,s0+(s1-s0)*k/n+.12,s0+(s1-s0)*(k+1)/n-.12,y+.02+i*.36,y+.3+i*.36,0,.13,shade(pick(OLDB),.15)); for(let k=0;k<=n;k++){ const s=s0+(s1-s0)*k/n; F.bb(L,s-.12,s+.12,y-.5,y+1.15,0,.18,C.WHITE); } }); mesh(L); C.seamroof({x0:a,x1:b,z0:c,z1:d,y:y+1.15,h:.95,over:.4,kind:'gable',ax:'z',mat:'zinc',cols:ZC,gable:'boards',gcols:OLDB,s:.5,band:0}); }
    [-7.6,-2.0,3.6].forEach(s=>C.lucarne(RF.main,'x+',s,{t:.24,w:1.5,h:1.5,top:'gable'})); C.bstack(CHM[0],CHM[1],22.6,.95,{band:0,rings:[.76,.86]}); }
  // open saw line under a steel canopy, giant circular blade
  { const x1=9.4,z0=-12,z1=7,L=[]; block(-1,x1+.4,z0,z1+.4,0,.3,m.slab); CCZ.forEach(z=>{ K.ccol(L,z,9.4); L.push([bg([x1-.4,7.2,z],[x1-2.6,9.5,z],.14,.14,6),C.IRON[1]]); C.girder(L,[-.9,8.75,z],[x1-.7,8.75,z],{h:.85,w:.26}); }); bb(L,x1-.75,x1-.05,9.2,9.75,z0-.3,z1+.3,shade(C.IRON[2],.1)); mesh(L); C.seamroof(RF.can);
    const S=[]; bb(S,2.2,6.2,.3,1.9,-11,5.6,shade([112,116,108],.2)); for(let i=0;i<17;i++) S.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),[70,70,68]]); [3.0,5.4].forEach(x=>bb(S,x-.12,x+.12,1.9,2.3,-11,5.6,YEL)); log(S,[4.2,2.95,-10.6],[4.2,2.95,-3.4],.78); for(let i=0;i<3;i++) bb(S,3.4+i*.6,3.9+i*.6,2.2,3.4,-1.4,5.2,shade(WD[i],.2)); bb(S,1.2,2.2,.3,4.4,-3.4,-1.6,[60,92,78]); mesh(S); const b=at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2); b.rotateY(0); add(b,m.plateG,2.6,3.2,-2.5); const T=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),2.6,3.2+Math.sin(t)*2.35,-2.5+Math.cos(t)*2.35,-t+.6),[196,200,198]]); } mesh(T); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,2.7,3.2,-2.5); }
  // log conveyor climbing into the hall
  { const L=[],a=CVA,b=CVB; [-1.1,1.1].forEach(o=>L.push([bg([a[0],a[1],a[2]+o],[b[0],b[1],b[2]+o],.24,.24,4),YEL])); const n=14, LG=[]; for(let i=0;i<=n;i++){ const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),STEEL[1]])); if(i%3===1&&i<13){ const G=[]; log(G,[x,y+.95,7.4],[x,y+.95,11.0],.66); LG.push([G,x,y+.95]); } } mesh(L);
    // each log on the belt is its own group so the anim can carry them up into the hall; a spare copy of the lowest log,
    // hidden in the still, grows in at the foot while the others ride up one slot
    LG.forEach(([G,x,y],j)=>{ const g=H.group(x,y,9.2); g.name='clog'; add(H.merge(G),m.any,-x,-y,-9.2,g); if(j===0){ const e=H.group(x,y,9.2); e.name='clognew'; e.visible=false; add(H.merge(G),m.any,-x,-y,-9.2,e); } }); block(-1.3,.2,7.4,11.0,8.0,11.4,m.dark); block(.2,.3,7.8,10.6,8.4,11.1,m.black); C.boards(face('z',11.0),-1.0,.2,8,11.4,{cols:OLDB}); { const T=[],X=face('x',.2); [[7.3,7.8,8,11.4],[10.6,11.1,8,11.4],[7.3,11.1,11.0,11.5],[7.3,11.1,7.9,8.35]].forEach(q=>X.bb(T,...q,0,.22,C.WHITE)); mesh(T); } }
  // ---------- finish: gutters, trims, access, lights and markings ----------
  { const L=[],D=[],W=[214,220,222],DK=[52,60,66],X=face('x',-1),Z=face('z',HZ1+.1);
    // canopy downpipes, corner boards on the gable, staff door with a small porch roof, wall lamps
    [-11.6,6.6].forEach(z=>pipe(L,[[10.75,9.95,z],[9.95,9.0,z],[9.95,.3,z]],.13,W)); pipe(L,[[-15.7,E-.5,9.6],[-15.7,.2,9.6]],.15,W);
    { const s=(SDF[0]+SDF[1])/2; Z.bx(SDF[0],SDF[1],0,3.7,-.35,0,m.black); Z.bb(L,SDF[0],SDF[1],.1,3.6,0,.2,W); Z.bb(L,s-.7,s+.7,.15,3.2,.1,.32,C.DOOR); Z.bb(L,s-.42,s+.42,1.9,2.9,.3,.4,[128,186,200]); Z.bb(L,s-1.3,s+1.3,0,.24,0,1.3,[170,164,156]); C.seamroof({kind:'lean',A:[s-1.5,3.9,HZ1+1.6],B:[s+1.5,3.9,HZ1+1.6],C:[s+1.5,4.75,HZ1+.2],D:[s-1.5,4.75,HZ1+.2],mat:'tile',fine:.7,band:0,s:.5}); }
    Z.bb(L,-9.3,-6.7,6.72,6.95,0,.9,DK); { const Q=[]; Z.bb(Q,-9.1,-6.9,6.6,6.72,.1,.85,[255,222,150]); mesh(Q,m.sign); }
    // lightning rod
    L.push([bg([-8,E+RI+1.9,-4.6],[-8,E+RI+3.4,-4.6],.07,.04,5),[190,198,202]]);
    // skylights in the canopy
    { const A=RF.can.A,D=RF.can.D,q=Math.atan2(D[1]-A[1],A[0]-D[0]),Q=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++){ const u=4.4+j*1.0; Q.push([at(GEO(.92,.14,.92),D[0]+Math.cos(q)*u+Math.sin(q)*.3,D[1]-Math.sin(q)*u+.34,-10.4+i*4.6+k*1.0,0,0,-q),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]); } mesh(Q,m.pane); }
    // canopy cross-bracing, bay lights, eave sign strip
    [[-11.6,-5.8],[.6,6.6]].forEach(([a,b])=>{ L.push([bg([-.5,9.2,a],[-.5,1.2,b],.1,.1,5),C.WOOD[1]],[bg([-.5,9.2,b],[-.5,1.2,a],.1,.1,5),C.WOOD[1]]); }); { const Q=[]; [-8.6,-2.6,3.6].forEach(z=>bb(Q,2.6,6.4,9.1,9.3,z-.2,z+.2,[255,236,190])); mesh(Q,m.sign); } [-8.6,-2.6,3.6].forEach(z=>bb(L,2.4,6.6,9.3,9.55,z-.28,z+.28,DK));
    // glazed control cabin on the saw line, guard rail along the floor edge
    bb(L,5.9,8.2,.3,1.5,3.6,6.2,W); bb(D,5.95,8.15,1.5,3.0,3.65,6.15,[96,160,178]); [[5.9,3.6],[8.05,3.6],[5.9,6.05],[8.05,6.05]].forEach(([x,z])=>bb(L,x,x+.15,1.5,3.1,z,z+.15,DK)); bb(L,5.75,8.35,3.0,3.25,3.45,6.35,DK);
    [[-11.0,-6.4],[-5.2,0]].forEach(([a,b])=>{ [.75,1.25].forEach(h=>L.push([bg([9.55,h+.2,a],[9.55,h+.2,b],.07,.07,5),YEL])); for(let i=0;i<4;i++){ const z=a+(b-a)*i/3; L.push([bg([9.55,.2,z],[9.55,1.45,z],.08,.08,5),YEL]); } });
    // black and yellow kick strip on the slab edge
    for(let i=0;i<38;i++) bb(L,9.8,9.92,.02,.32,-12+i*.51,-11.49+i*.51,i%2?[26,24,20]:YEL);
    mesh(L); mesh(D,m.pane); }
  // conveyor finish: drive motor, side guards, hand rail, feet
  { const L=[],a=CVA,b=CVB,p=(t,h,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,9.2+o]; [-1.35,1.35].forEach(o=>L.push([bg(p(.02,-.35,o),p(.98,-.35,o),.13,.13,4),[70,80,88]])); for(let i=0;i<9;i++) L.push([bg(p(.06+i*.11,-.35,1.35),p(.06+i*.11,.95,1.35),.06,.06,4),YEL]); L.push([bg(p(.06,.95,1.35),p(.94,.95,1.35),.07,.07,5),YEL]); bb(L,CVA[0]-.6,CVA[0]+.7,.25,1.5,10.7,11.7,[44,98,150]); L.push([bg([CVA[0]+.05,.9,11.6],[CVA[0]+.05,.9,12.5],.4,.4,10),[60,68,74]]); [[CVA[0],8.1],[CVA[0],10.3]].forEach(([x,z])=>bb(L,x-.5,x+.5,0,.25,z-.45,z+.45,[180,180,174])); mesh(L); }
  // silo finish: hoops, top rail, level gauge, service platform; floodlight masts
  { const L=[],x=SX,z=SZ; [.6,2.6,5.3,8,10.6,14.6].forEach(y=>L.push([at(cy(2.78,2.78,.22,26),x,y,z),[72,78,82]])); for(let i=0;i<16;i++){ const t=i/16*2*PI,u=(i+1)/16*2*PI,q=(k,h)=>[x+Math.sin(k)*2.75,16+h,z+Math.cos(k)*2.75]; [.6,1.15].forEach(h=>L.push([bg(q(t,h),q(u,h),.06,.06,4),YEL])); L.push([bg(q(t,0),q(t,1.15),.06,.06,4),YEL]); }  mesh(L);
    const F=[],Q=[]; [[-15.8,12.4],[10.6,9.6]].forEach(([x,z])=>{ F.push([bg([x,0,z],[x,9.6,z],.17,.11,8),[196,204,208]]); bb(F,x-.35,x+.35,0,.35,z-.35,z+.35,[180,180,174]); bb(F,x-.25,x+.35,9.5,10.0,z-.85,z+.85,[60,68,74]); bb(Q,x+.35,x+.45,9.58,9.92,z-.75,z+.75,[255,240,200]); }); mesh(F); mesh(Q,m.sign); }
  // sawdust cyclone and silo
  { const L=[]; for(let r=0;r<6;r++) K.ring(L,r); K.ladder(L,SH); L.push([at(cy(SR+.35,SR+.35,.3,26),SX,SH+.05,SZ),shade(C.ZINC[1],.1)],[at(new THREE.ConeGeometry(SR+.3,1.2,26),SX,SH+.75,SZ),shade(C.ZINC[3],.1)]); mesh(L); K.siloCore(SH); add(cy(SR+.2,SR+.2,.5,26),m.team,SX,SH-3.9,SZ); } { const L=[]; pipe(L,[[-2,14.4,-9],[0.6,19.2,-12.6],[SX,20.2,SZ]],.55,[200,206,208]); pipe(L,[[4.2,3,-11.2],[4.2,3,-13.4]],.5); L.push([at(new THREE.CylinderGeometry(1.5,.3,2.6,12),SX,18.6,SZ),[186,194,198]]); c8(L,SX,19.9,SZ,1.55,1.6,[204,210,212]); mesh(L); }
  // log piles, sawn stacks, stump, loader, trees
  { const L=[]; const pile=(x,z,n,r,l,al)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; al?log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r):log(L,[x+o,y,z-l/2+J(.5)],[x+o,y,z+l/2+J(.5)],r); } }; pile(14.0,-7.6,5,.78,5.6,1); pile(-9.8,13.5,3,.74,6.8,1); pile(11.6,13.4,3,.7,5.2,1); const st=(x,z,ry)=>{ for(let k=0;k<6;k++) for(let j=0;j<4;j++) ry?bb(L,x-1.2+j*.6,x-.66+j*.6,.3+k*.42,.66+k*.42,z-2.4,z+2.4,shade(pick(WD),.3)):bb(L,x-2.6,x+2.6,.3+k*.42,.66+k*.42,z-1.2+j*.6,z-.66+j*.6,shade(pick(WD),.3)); [-1.6,1.6].forEach(o=>ry?bb(L,x-1.3,x+1.3,0,.3,z+o-.15,z+o+.15,BK[0]):bb(L,x+o-.15,x+o+.15,0,.3,z-1.3,z+1.3,BK[0])); }; st(-2.6,13.6,0); st(4.4,13.8,0); st(12.2,5.2,1); [[12.4,-7.6,4.4],[15.6,-7.6,4.4],[-12.0,13.5,2.6],[-7.6,13.5,2.6]].forEach(([x,z,w])=>{ bb(L,x-.16,x+.16,0,.3,z-w,z+w,[70,80,88]); [-1,1].forEach(o=>bb(L,x-.16,x+.16,0,2.6,z+o*w-.16,z+o*w+.16,YEL)); }); [[-2.6,13.6],[4.4,13.8]].forEach(([x,z])=>[-1.5,1.5].forEach(o=>bb(L,x+o-.09,x+o+.09,.26,2.86,z-1.26,z+1.26,[44,98,150]))); [-1.4,1.4].forEach(o=>bb(L,10.94,13.42,.26,2.86,5.2+o-.09,5.2+o+.09,[44,98,150])); mesh(L); }
  { const L=[]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,YEL); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,[52,58,62]); [-.7,.7].forEach(o=>bb(L,1.55,1.68,1.5,1.85,o-.2,o+.2,[255,240,200])); L.push([bg([-1.8,2.4,.6],[-1.8,3.5,.6],.09,.09,6),[60,66,70]]); bb(L,-.4,0,4.15,4.4,-.2,.2,[240,130,40]); bb(L,-1.0,.6,2.1,3.9,-.95,.95,[70,112,124]); bb(L,-1.2,.8,3.9,4.15,-1.1,1.1,YEL); wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),YEL],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[90,88,84]); log(L,[4.9,1.3,-2.2],[4.9,1.3,2.2],.62); place(L,15.0,2.4,PI/2); } TREES(tree); tufts([[-15.4,11.6],[9.8,7.6],[13.6,-3],[1,12]]);
},

// ---------- 1: slabs poured, first portal columns, silo ring footing, steel and sheets delivered ----------
build1(H){
  const K=kit(H), {m,block,bb,mesh,shade,pick,PRIMER,YEL,CONC,siteboard,tufts,steelframe,face}=H, C=K.C;
  SNAGS(H,'b1');
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab);
  // stone foot and the first bays of the oak frame
  { const F=face('z',HZ1-.2),X=face('x',HX1-.2); C.rustic(F,HX0,HX1,.02,PLT,{h:.72,holes:[[DRF[0]-.4,DRF[1]+.4,0,3],[SDF[0],SDF[1],0,3]]}); C.rustic(X,HZ0,HZ1,.02,1.46,{h:.72}); C.rustic(C.flip(face('z',HZ0+.2)),HX0,HX1,.02,PLT,{h:.72}); C.rustic(C.flip(face('x',HX0+.2)),HZ0,HZ1,.02,PLT,{h:.72}); block(HX0+.25,-11.3,HZ1-.8,HZ1-.25,.3,3.6,m.slab); C.logs(F,HX0+.2,-11.3,PLT,3.8,{r:LR}); C.logs(C.flip(face('x',HX0+.2)),HZ0+.2,HZ1-.2,PLT,3.0,{r:LR}); C.logcorner(HX0+.2,HZ1-.2,PLT,3.8,-1,1,{r:LR,o:.8}); C.logcorner(HX0+.2,HZ0+.2,PLT,3.0,-1,-1,{r:LR,o:.8}); }
  const L=[]; K.frames(L,2.9,{roof:0}); CCZ.forEach((z,i)=>K.ccol(L,z,i<2?3.0:0)); K.ring(L,0); K.ring(L,1,{part:.45}); K.ladder(L,2.2); mesh(L,m.any); K.siloCore(4.4);
  // delivered: primer rafters, roof sheet bundles, plinth panels on bearers, conveyor rail sections
  const D=[]; K.beams(D,-8,8.6,7,9.5); K.beams(D,-8,-9.6,5,7.2); K.sheets(D,4.6,3.2,4.6,6,ZC); K.sheets(D,4.6,-6.4,4.6,5,C.TILE); K.sheets(D,-4.2,-1.2,5.2,4,CONC,2.3);
  [[12.6,3.6],[12.6,6.0]].forEach(([x,z])=>{ bb(D,x-3,x+3,0,.25,z-.5,z+.5,[70,80,88]); [-.6,.6].forEach(o=>bb(D,x-3,x+3,.25,.6,z+o-.12,z+o+.12,YEL)); }); mesh(D,m.any);
  siteboard(CX1+1.9,-1.6); tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- 2: every portal frame up, canopy columns, silo half way, first sheets, scaffold on the gable ----------
build2(H){
  const K=kit(H), {m,face,block,bb,mesh,scaffold,siteboard,tufts,shade,pick}=H, C=K.C, RF=RFS(C);
  TREES(H.tree,.4); block(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,0,2,m.slab); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab);
  // framed walls half way up, posts and bare rafters standing over them
  walls(H,C,6.1); const L=[]; K.frames(L,E,{roof:0}); [HX0+.3,HX1-.3].forEach(x=>bb(L,x-.2,x+.2,E-.45,E-.05,HZ0,HZ1,shade(C.WOOD[0],.1))); FRZ.forEach(z=>bb(L,HX0+.2,HX1-.2,E-.75,E-.4,z-.16,z+.16,shade(pick(C.WOOD),.2)));
  C.roofframe({...RF.main,step:2.2}); CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.3,9.75,z-.2,z+.2,shade(pick(C.WOOD),.2)); }); bb(L,CX1-.75,CX1-.05,9.2,9.75,CZ0-.3,CZ1+.3,shade(pick(C.WOOD),.2)); C.roofframe({...RF.can,step:3.0});
  K.bed(L); for(let r=0;r<3;r++) K.ring(L,r); K.ring(L,3,{part:.35}); K.ladder(L,8); K.conv(L,0,.55,{rails:0}); mesh(L,m.any); K.siloCore(8.9); K.siloCap(8.0,C.WOOD);
  scaffold(face('z',HZ1+.4),-9.2,-1.4,10.6); siteboard(CX1+1.9,-1.6);
  const D=[]; K.sheets(D,4.6,3.6,4.6,6,C.TILE); K.pile(D,12.8,4.8,3,.42,6); mesh(D,m.any); tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- 3: hall closed in, lit roof slope half sheeted, canopy half roofed, silo up without its cyclone ----------
build3(H){
  const K=kit(H), {m,face,block,bb,mesh,scaffold,siteboard,trim,shade,pick,tufts}=H, C=K.C, RF=RFS(C), Z=face('z',HZ1+.05);
  TREES(H.tree,.4); block(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,0,E-.2,m.slab); walls(H,C); C.roofframe({...RF.main,step:1.6,part:.55}); C.boards(face('z',HZ1),HX0+.2,HX1-.2,E-.1,E+RI,{cols:OLDB,vert:1,top:x=>E+RI*(1-Math.abs(x-RC)/7)-.35});
  // window and door openings still black, one frame in
  { const B=[]; [[DRF[0]-.4,DRF[1]+.4,.1,DRH+.5],[SDF[0],SDF[1],.1,3.7],...C.holes(WINF,1.5,2.3)].forEach(q=>Z.bb(B,...q,-.35,.02,[20,18,16])); mesh(B); } C.fenetres(Z,[WINF[0]],1.5,2.3,{style:'bois',shut:C.PINE,warm:0}); C.bstack(CHM[0],CHM[1],18.6,.95,{band:0,full:22.6,rings:[.76]});
  const L=[]; CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.3,9.75,z-.2,z+.2,shade(pick(C.WOOD),.2)); }); bb(L,CX1-.75,CX1-.05,9.2,9.75,CZ0-.3,CZ1+.3,shade(pick(C.WOOD),.2)); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab); C.roofframe({...RF.can,step:1.7,part:.5});
  K.bed(L); K.ladder(L,SH); mesh(L,m.any); K.blade(BLADE[0],BLADE[1],BLADE[2],0,0,0);
  // silo shell complete, flat temporary cap, no cyclone or duct yet
  { const S=[]; for(let r=0;r<6;r++) K.ring(S,r); [.6,5.3,10.6].forEach(y=>S.push([H.at(H.cy(2.78,2.78,.22,26),SX,y,SZ),[72,78,82]])); mesh(S,m.any); K.siloCore(SH); K.siloCap(SH,C.ZINC); }
  { const Q=[]; K.conv(Q,0,1); mesh(Q,m.any); block(-1.3,.2,7.4,11.0,8.0,11.4,m.dark); }
  scaffold(face('z',HZ1+.4),-9.4,-1.2,11.4); siteboard(CX1+1.9,-1.6);
  { const D=[]; K.pile(D,14.0,-7.6,4,.78,5.6); K.sheets(D,12.4,5.0,4.2,4,ZC); mesh(D,m.any); } tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- just hit: roof gone, walls ragged and burnt, canopy down at one end, blade knocked over, silo torn open ----------
destroyed1(H){
  const K=kit(H), {m,face,bb,mesh,broken,rubble,scorch,trim,block,BURNT,shade,pick,tufts}=H, flip=K.flip, C=K.C, RF=RFS(C), OX=C.burn(ZC);
  SNAGS(H,'d1'); scorch(HX0,CX1+1,HZ0,HZ1+2); scorch(SX-3,SX+3,SZ-2.6,SZ+3);
  block(HX0,HX1,HZ0,HZ1,0,.3,m.slab); K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4);
  // ragged walls, the lit gable corner still tall with a scrap of team band
  { const o={r:LR,y0:1.4,rough:.9}; C.rustic(face('z',HZ1-.2),HX0,HX1,.02,1.5,{h:.72,cols:C.burn(C.LIME),holes:[[DRF[0],DRF[1],0,3]]}); C.rustic(face('x',HX1-.2),HZ0,HZ1,.02,1.5,{h:.72,cols:C.burn(C.LIME)}); C.rustic(flip(face('x',HX0+.2)),HZ0,HZ1,.02,1.5,{h:.72,cols:C.burn(C.LIME)}); C.rustic(flip(face('z',HZ0+.2)),HX0,HX1,.02,1.5,{h:.72,cols:C.burn(C.LIME)});
    C.brokenlogs(face('z',HZ1-.2),HX0,HX1,s=>s<-11?11.4-(s+15)*.3:s<-5?2+Math.max(0,-8-s):6.6,{...o,holes:[[DRF[0],DRF[1],0,5]]}); C.brokenlogs(face('x',HX1-.2),HZ0,HZ1,s=>s>4?6.4:s>-7?2.8+Math.abs(Math.sin(s))*1.6:6,o); C.brokenlogs(flip(face('x',HX0+.2)),HZ0,HZ1,s=>s<-6?11.6:9.2-Math.abs(s)*.2,o); C.brokenlogs(flip(face('z',HZ0+.2)),HX0,HX1,s=>s>-5?7:11.4,o);
    C.logcorner(HX0+.2,HZ1-.2,1.6,9.6,-1,1,{r:LR,o:.8,cols:[[62,48,38],[78,58,42],[48,40,34]]}); C.brokenroof({...RF.main,y:E-2.2,h:RI+.2,keep:.4,drop:9.6}); C.bstack(CHM[0],CHM[1],17,.95,{part:'broken'}); }
  trim(face('z',HZ1+.25),HX0+.5,-12.4,7.6,.4);
  const L=[]; K.frames(L,7.2,{roof:0,cols:[[70,54,42],[58,46,38]],only:[2,4]});
  // canopy: two frames stand, the near end has dropped and its sheets lie on the saw line
  CCZ.forEach((z,i)=>{ i<2?K.ccol(L,z,9.4,[70,64,58]):K.ccol(L,z,i===2?4.2:2.6,[70,64,58]); }); [CCZ[0],CCZ[1]].forEach(z=>bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,[62,58,54])); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,-5.2,[62,58,54]);
  L.push([H.bg([CX1-.4,4.2,CCZ[2]],[CX1+.6,.6,CCZ[2]+2.2],.32,.32,4),[66,60,56]]);
  K.plane(L,[-1.2,E-.2,CZ0-.4],[0,0,5.4],[CX1+1.8,-3.0,0],1.0,2.4,OX,{skip:.3,jit:.12}); K.plane(L,[-.6,6.4,1.0],[0,0,6.6],[CX1+.6,-5.6,0],1.0,2.4,OX,{skip:.18,jit:.2});
  K.bed(L,{burnt:1}); K.conv(L,0,.48,{cols:[[86,72,48],[62,56,48]],logs:0}); { const a=K.cvp(.48,-.4),b=[-.6,2.6,9.0]; [-1.1,1.1].forEach(o=>L.push([H.bg([a[0],.5,9.2+o],[b[0],b[1],9.0+o*.8],.24,.24,4),[80,68,50]])); for(let i=0;i<7;i++){ const t=i/6; L.push([H.bg([a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,8.0],[a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,10.2],.14,.14,5),[44,42,40]]); } }
  // silo torn open half way, its cyclone thrown down beside it
  for(let r=0;r<3;r++) K.ring(L,r,{cols:BURNT}); K.ring(L,3,{cols:BURNT,rag:1}); K.ring(L,4,{cols:BURNT,rag:1,part:.4}); K.ladder(L,7.5,[34,32,30]);
  K.pile(L,14.0,-7.6,5,.78,5.6,1); K.pile(L,-9.8,13.5,2,.74,6.8,1); K.pile(L,11.6,13.4,2,.7,5.2,1); K.scatter(L,[[12.6,-1.8,.4],[9.2,9.6,-.6],[-6.2,12.4,.3],[15.6,-2.6,1.2]],1);
  mesh(L,m.any); K.siloCore(9.6); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); K.blade(BLADE[0]+.3,3.0,BLADE[2],.15,0,-.3,{burnt:1,miss:.25}); K.loader(1);
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,4.2,150,{ember:.1}); C.tilefall(HX0+1,HX1-1,HZ0+1,HZ1-1,70,'tile',3); rubble(-.8,CX1,CZ0+.4,-3.6,2.0,50,{ember:.08}); tufts([[-15.4,11.6],[1,12]]);
},
// ---------- burnt out: low heap, the saw blade on top of it, silo stump and charred logs ----------
destroyed2(H){
  const K=kit(H), {m,face,bb,mesh,broken,rubble,scorch,block,BURNT,tufts}=H, flip=K.flip, C=K.C;
  SNAGS(H,'d2'); scorch(HX0-.5,CX1+1.5,HZ0-.5,HZ1+2.5); scorch(SX-3.2,SX+3.2,SZ-2.6,SZ+3.2);
  K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4); heap(H,-.6,CX1,-2,CZ1,1.0,60);
  [[face('z',HZ1-.2),HX0,HX1,s=>1.9+Math.sin(s*1.7)*.8],[face('x',HX1-.2),HZ0,HZ1,s=>1.7+Math.cos(s)*.6],[flip(face('x',HX0+.2)),HZ0,HZ1,s=>2.8],[flip(face('z',HZ0+.2)),HX0,HX1,s=>3-(s>-6?1:0)]].forEach(([F,a,b,h])=>{ C.rustic(F,a,b,.02,1.1,{h:.55,cols:C.burn(C.LIME)}); C.brokenlogs(F,a,b,h,{r:LR,y0:1,rough:.6}); }); C.bstack(CHM[0],CHM[1],5,.95,{part:'broken'});
  const L=[]; CCZ.forEach((z,i)=>K.ccol(L,z,[2.2,1.4,.9,1.6][i],[62,58,54])); K.plane(L,[.4,1.6,-11.4],[0,0,8.6],[CX1-.6,-1.1,0],1.0,2.4,C.burn(ZC),{skip:.4,jit:.25}); K.bed(L,{burnt:1,rollers:0});
  K.ring(L,0,{cols:BURNT,rag:1}); K.pile(L,14.0,-7.6,3,.78,5.6,1); K.pile(L,-9.8,13.5,2,.74,6.8,1); K.scatter(L,[[12.0,-1.0,.5],[9.8,10.4,-.4],[-4.6,13.2,.2],[16.0,-2.6,1.3],[11.4,12.8,.9],[6.4,9.4,-.2]],1);
  [-1.1,1.1].forEach(o=>L.push([H.bg([14.6,.3,9.2+o],[4.0,.5,9.4+o*.7],.22,.22,4),[80,68,50]])); mesh(L,m.any); K.siloCore(2.0);
  heap(H,HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,240,{ember:.05}); C.tilefall(HX0+1,HX1-1,HZ0+1,HZ1-1,110,'tile',3.2); heap(H,SX-2.6,SX+2.6,SZ-2.4,SZ+2.4,1.6,40);
  K.blade(7.4,2.05,-8.2,.1,0,.62,{burnt:1,miss:.3}); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); tufts([[-15.4,11.6],[1,12],[13.6,-3]]);
}

}); }
