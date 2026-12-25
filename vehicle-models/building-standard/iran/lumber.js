// Iranian lumberyard (ir-lumber), 2 × 2 tiles: the same plan as `lumber`. Kept: the gabled saw hall with the saw-blade sign, the open saw line under a
// long canopy with the giant blade, the log conveyor climbing into the hall (moving logs), the sawdust silo with its cyclone, logs and sawn stacks.
// Iranian: the hall is one great pointed brick vault with turquoise ribs, its gable a field of star tile round the saw blade, three pointed windows and a
// pointed gate in travertine walls below; the canopy has a red-brown tile roof on carved walnut columns with painted capitals (like the garden
// palaces of Isfahan) and the board چوب بری (sawmill); a round brick silo with rings of tile, pale poplar poles, a small earth office with a dome.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-15, HX1=-1, HZ0=-12, HZ1=11, E=13, RI=5.4, RC=-8;   // saw hall: walls, eaves, roof rise, ridge line
const CX1=9.4, CZ0=-12, CZ1=7, CH=9.5;                          // saw-line canopy: outer frame line, depth, eave
const SX=4.6, SZ=-15.6, SR=2.6, SH=16;                           // sawdust silo
const CVA=[15,1.0,9.2], CVB=[-1,8.8,9.2];                         // log conveyor: foot and head
const BLADE=[2.6,3.2,-2.5];                                      // the big saw blade
const OFF={x0:-15,x1:-9.4,z0:11,z1:15.1}, OH=3.7;                 // office at the end wall, height of its walls
const GREENS=[[168,86,52],[150,74,44],[184,98,60],[138,68,42]], W=[238,226,196], DK=[52,60,66], LT=[255,226,160];   // red-brown roof tiles
const TIMB=[[132,78,42],[118,68,36],[146,90,50],[108,62,34]];                                        // walnut beams
const PLANTS=[[-16.4,12.8,9,1.0],[11.6,-15.4,12.5,1.25],[15.4,-13.6,9.6,1.05]];     // poplars: slim, pale trunks
const TREES=(H,n=3)=>PLANTS.slice(0,n).forEach(([x,z,h,r])=>{ const {THREE,bg,at,shade,mesh,R}=H,L=[]; L.push([bg([x,0,z],[x,h*.5,z],.24*r,.16*r,7),[214,204,176]]); for(let i=0;i<9;i++){ const t=i/8,y=h*(.24+t*.7),q=r*1.15*Math.sin(Math.PI*(.16+t*.76)); L.push([at(new THREE.IcosahedronGeometry(1,1).scale(q,h*.12,q),x+(R()-.5)*.35*r,y,z+(R()-.5)*.35*r,0,R()*3,0),shade([[112,150,62],[128,166,72],[98,136,56]][i%3],.16)]); } mesh(L); });
// rubble heap like the kit's, but every chunk is lifted so nothing sinks below the grass (keeps the ruin on the ground)
const heap=(H,x0,x1,z0,z1,h,n,{cols=null,ember=.04}={})=>{ const {R,J,PI,at,GEO,shade,pick,mesh,m,BURNT}=H, C=cols||[...BURNT,[150,146,138],[132,120,106]], L=[],Q=[], up=g=>{ g.computeBoundingBox(); if(g.boundingBox.min.y<.02) g.translate(0,.02-g.boundingBox.min.y,0); return g; };
  for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+1+(x1-x0-2)*u,z=z0+1+(z1-z0-2)*v,f=Math.sin(PI*u)*Math.sin(PI*v),y=h*f*(.25+R()*.6),k=R(); const g=k<.5?GEO(.6+R()*1.5,.18+R()*.25,.5+R()*1.1):k<.8?GEO(.35+R()*.8,.3+R()*.6,.35+R()*.8):GEO(1.4+R()*2,.2,.2); L.push([up(at(g,x,Math.max(.15,y),z,J(.9),R()*3,J(.9))),k>=.8?shade([112,70,50],.4):shade(pick(C),.35)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,Math.max(.15,y)+.3,z,0,R()*3,0),[255,122,32]]); }
  for(let i=0;i<14;i++){ const u=(i%4+.5)/4,v=((i>>2)+.5)/4,hh=h*.5*Math.sin(PI*u)*Math.sin(PI*v)+.2; L.push([at(GEO((x1-x0)/4,hh,(z1-z0)/4),x0+(x1-x0)*u,hh/2,z0+(z1-z0)*v,0,J(.5),0),shade([70,66,62],.3)]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); };
const SNAGS=(H,mode)=>{ const {bg,at,cy,mesh,shade,pick,R,J,m}=H, L=[], E=[], CH=[[44,38,34],[54,46,40],[38,34,30],[62,52,44]], BARK=[84,62,44], CUT=[214,178,120];
  const stump=(x,z,h,r,fresh)=>{ L.push([at(cy(r*.9,r,h,9),x,h/2,z),fresh?BARK:shade(pick(CH),.15)],[at(cy(r*.92,r*.92,.06,9),x,h+.03,z),fresh?CUT:[30,26,24]]); for(let k=0;k<4;k++){ const a=k*1.57+J(.6); L.push([bg([x,.25,z],[x+Math.cos(a)*r*2.2,.05,z+Math.sin(a)*r*2.2],r*.35,r*.15,5),fresh?BARK:shade(pick(CH),.15)]); } };
  const log=(A,B,r,fresh)=>{ L.push([bg(A,B,r,r*.75,8),fresh?BARK:shade(pick(CH),.12)]); if(fresh) L.push([at(cy(r*.95,r*.95,.06,8),A[0],A[1],A[2],0,0,0),CUT]); for(let k=0;k<(fresh?3:5);k++){ const t=.3+R()*.6, P=A.map((v,i)=>v+(B[i]-v)*t); L.push([bg(P,[P[0]+J(2.4),P[1]+.4+R()*1.2,P[2]+J(2.4)],.1,.04,4),fresh?BARK:shade(pick(CH),.15)]); } };
  if(mode==='b1'){ TREES(H,2); stump(15.8,-13.4,.7,.36,1); log([15.4,.36,-12.4],[15.8,.3,-6.6],.32,1); }
  if(mode==='d1'){ // charred snag: trunk broken at mid height, two bare limbs
    L.push([bg([-16.2,0,12.6],[-16.1,4.6,12.7],.36,.24,8),shade(pick(CH),.1)],[bg([-16.1,3.6,12.7],[-16.9,6.0,12.2],.12,.05,5),pick(CH)],[bg([-16.15,4.2,12.65],[-15.2,6.4,13.4],.1,.04,5),pick(CH)],[bg([-16.1,2.8,12.7],[-17.0,3.9,13.8],.08,.03,4),pick(CH)]);
    stump(11.6,-15.4,1.4,.38,0); log([12.0,.45,-15.2],[17.4,.35,-16.6],.34,0); stump(15.8,-13.4,2.1,.3,0); L.push([bg([15.8,2.0,-13.4],[16.9,3.1,-13.0],.1,.04,4),pick(CH)]);
    [[11.8,-15.2],[15.8,-13.4],[-16.2,12.6]].forEach(([x,z])=>{ for(let k=0;k<3;k++) E.push([at(H.GEO(.3,.12,.24),x+J(1.2),.12,z+J(1.2),0,R()*3,0),[255,122,32]]); }); }
  if(mode==='d2'){ stump(-16.2,12.6,.9,.36,0); stump(11.6,-15.4,.7,.38,0); stump(15.8,-13.4,.5,.3,0); log([-16.6,.38,11.6],[-16.5,.32,6.4],.34,0); log([12.0,.42,-15.2],[17.4,.35,-16.6],.34,0); }
  mesh(L,m.any); if(E.length) mesh(E,m.sign); };

const PI=Math.PI, FRZ=[0,1,2,3,4,5].map(i=>HZ0+.35+i*(HZ1-HZ0-.7)/5);   // portal frame lines of the saw hall
const CCZ=[CZ0+.4,-5.8,.6,CZ1-.4];                                        // canopy column lines

// stage parts, drawn from the same dimensions as the finished model
const kit=H=>{
  const C0=IR(H), C={...C0,STEELB:TIMB,WHITEB:C0.TRAV,GREENSH:C0.TURQ[1],SAND:C0.BUFF}, WS=C.WHITEB, GS=GREENS, FRM=C.STEELB;
  const {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,PRIMER,BURNT,YEL,STEEL,CONC,CLAD,face,add,group,merge,block}=H;
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[172,146,104],[156,130,92],[188,164,122]], CHAR=[[46,40,36],[36,32,30],[58,50,44]];
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bar:F.bar,bx:F.bx});
  const log=(L,a,b,r,burnt)=>{ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06), end=burnt?[70,56,44]:[206,164,108];
    L.push([bg(a,b,r,r*.93,9),shade(pick(burnt?CHAR:BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade(end,.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade(end,.2)]); };
  const pile=(L,x,z,n,r,l,burnt)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r,burnt); } };
  const scatter=(L,P,burnt)=>P.forEach(([x,z,t])=>{ const c=Math.cos(t)*2.6,s=Math.sin(t)*2.6; log(L,[x-c,.62,z-s],[x+c,.62,z+s],.6,burnt); });
  const cvp=(t,h=0)=>[CVA[0]+(CVB[0]-CVA[0])*t,CVA[1]+(CVB[1]-CVA[1])*t+h,CVA[2]];
  // portal frames: columns to h, rafters to the ridge once the columns reach the eaves
  const frames=(L,h,{roof=1,cols=C.STEELB,only}={})=>FRZ.forEach((z,i)=>{ if(only&&!only.includes(i)) return; const c=()=>shade(pick(cols),.2);
    [HX0+.3,HX1-.3].forEach(x=>{ bb(L,x-.22,x+.22,.2,h,z-.22,z+.22,c()); bb(L,x-.5,x+.5,0,.42,z-.5,z+.5,C.BASE[0]); });
    if(roof&&h>=E){ const F=face('z',z-.2); F.bar(L,[HX0+.1,E-.2],[RC,E+RI-.25],.5,.4,c()); F.bar(L,[HX1-.1,E-.2],[RC,E+RI-.25],.5,.4,c()); } });
  const purl=(L,ts,side,z0,z1,cols=C.STEELB)=>ts.forEach(t=>{ const x0=side<0?HX0:HX1,x=x0+(RC-x0)*t,y=E+RI*t; bb(L,x-.13,x+.13,y-.05,y+.22,z0,z1,shade(pick(cols),.2)); });
  const hallBase=()=>block(HX0,HX1,HZ0,HZ1,0,2.2,m.slab);
  const ccol=(L,z,h,c=null)=>{ const x=CX1-.4,q=c?()=>shade(c,.1):()=>shade(pick(TIMB),.1); L.push([at(cy(.62,.72,.6,10),x,.6,z),c||C.CREAM[0]]); if(h<1) return; const s1=Math.min(h,7.4),n=Math.max(1,Math.round((s1-.9)/1.5)); for(let i=0;i<n;i++){ const y0=.9+(s1-.9)*i/n,y1=.9+(s1-.9)*(i+1)/n; L.push([at(cy(.42-.012*y1,.42-.012*y0,y1-y0-.05,10),x,(y0+y1)/2,z),q()]); }
    if(h>9) [[.5,7.4,7.7,1],[.62,7.7,8.1,0],[.8,8.1,8.5,2],[.98,8.5,8.9,0],[1.18,8.9,9.3,1]].forEach(([r,a,b,k])=>bb(L,x-r,x+r,a+.01,b,z-r,z+r,c||(k===0?C.CREAM[0]:k===1?C.TURQ[0]:C.OCHRE[0]))); };
  // silo shell ring by ring; part leaves the ring open, rag tears the top edge
  const ring=(L,row,{cols=C.SAND,rag=0,part=1,n=14}={})=>{ const e=SH/6; for(let i=0;i<n;i++){ if(i>=n*part) continue; const t=(i+row%2/2)/n*2*PI, h=rag?(e-.1)*(.12+R()*.88):e-.1; L.push([at(GEO(2*SR*Math.tan(PI/n)-.05,h,.24),SX+Math.sin(t)*SR,row*e+h/2+.05,SZ+Math.cos(t)*SR,0,t,0),shade(pick(cols),.2)]); } };
  const siloCore=h=>add(cy(SR-.04,SR-.04,h,14),m.black,SX,h/2,SZ);
  const siloCap=(y,cols)=>{ const L=[]; L.push([at(cy(SR+.2,SR+.2,.3,14),SX,y,SZ),shade(pick(cols),.2)]); mesh(L,m.any); };
  const ladder=(L,h,q=[40,38,36])=>{ const t=.9,x=SX+Math.sin(t)*(SR+.3),z=SZ+Math.cos(t)*(SR+.3); for(let y=.4;y<h;y+=.55) L.push([at(GEO(.8,.09,.12),x,y,z,0,t,0),q]); [-.38,.38].forEach(o=>L.push([at(GEO(.09,h,.09),x+Math.cos(t)*o,h/2,z-Math.sin(t)*o),q])); };
  // saw line bed and rollers
  const bed=(L,{burnt=0,rollers=1}={})=>{ bb(L,2.2,6.2,.3,1.9,-11,5.6,burnt?shade([62,60,56],.2):shade([112,116,108],.2)); if(rollers) for(let i=0;i<17;i++) L.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),burnt?[40,38,36]:[70,70,68]]); [3.0,5.4].forEach(x=>bb(L,x-.12,x+.12,1.9,2.3,-11,5.6,burnt?[78,66,46]:YEL)); bb(L,1.2,2.2,.3,4.4,-3.4,-1.6,burnt?[48,48,46]:GREENS[0]); };
  const blade=(x,y,z,rx,ry,rz,{burnt=0,miss=0}={})=>{ const g=group(x,y,z); g.rotation.set(rx,ry,rz); add(at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2),m.plateG,0,0,0,g); if(burnt){ const C=[]; for(let i=0;i<9;i++){ const t=R()*2*PI,r=.6+R()*1.5; C.push([at(cy(.3+R()*.4,.3+R()*.4,.17,7),.0,Math.sin(t)*r,Math.cos(t)*r,0,0,PI/2),shade([52,48,44],.3)]); } add(merge(C),m.any,0,0,0,g); } const T=[]; for(let i=0;i<24;i++){ if(miss&&R()<miss) continue; const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),0,Math.sin(t)*2.35,Math.cos(t)*2.35,-t+.6),burnt?shade([96,92,88],.3):[196,200,198]]); } add(merge(T),m.any,0,0,0,g); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,.1,0,0,g); return g; };
  // conveyor between t0 and t1: legs, rails, rollers
  const conv=(L,t0,t1,{rails=1,cols=[YEL,STEEL[1]]}={})=>{ const n=14; if(rails){ [-1.1,1.1].forEach(o=>L.push([bg(cvp(t0,0).map((v,k)=>k===2?v+o:v),cvp(t1,0).map((v,k)=>k===2?v+o:v),.24,.24,4),cols[0]])); } for(let i=0;i<=n;i++){ const t=i/n; if(t<t0-.01||t>t1+.01) continue; const [x,y]=cvp(t); if(rails) L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),cols[1]])); } };
  // sheet tiles across any sloping plane (roof pieces that have dropped, slumped canopy)
  const plane=(L,o,u,v,tw,th,cols,{skip=0,jit=0}={})=>{ const O=new THREE.Vector3(...o),U=new THREE.Vector3(...u),W=new THREE.Vector3(...v),nu=Math.max(1,Math.round(U.length()/tw)),nv=Math.max(1,Math.round(W.length()/th)),eu=U.clone().normalize(),ev=W.clone().normalize(),n=new THREE.Vector3().crossVectors(ev,eu); if(n.y<0){ eu.negate(); n.negate(); }
    for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(R()<skip) continue; const c=O.clone().addScaledVector(U,(i+.5)/nu).addScaledVector(W,(j+.5)/nv).addScaledVector(n,J(jit)); const g=GEO(U.length()/nu-.07,.1,W.length()/nv-.07); g.rotateX(J(jit)); g.rotateZ(J(jit)); g.applyMatrix4(new THREE.Matrix4().makeBasis(eu,n,ev).setPosition(c)); L.push([g,shade(pick(cols),.3)]); } };
  // site materials
  const beams=(L,x,z,n,len,al)=>{ for(let i=0;i<n;i++){ const y=.3+(i>>1)*.42,o=(i%2)*.7-.35; al?bb(L,x+o-.2,x+o+.2,y,y+.4,z-len/2,z+len/2,shade(pick(C.STEELB),.2)):bb(L,x-len/2,x+len/2,y,y+.4,z+o-.2,z+o+.2,shade(pick(C.STEELB),.2)); } [-1,1].forEach(s=>al?bb(L,x-.8,x+.8,0,.3,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60]):bb(L,x+s*len*.35-.15,x+s*len*.35+.15,0,.3,z-.8,z+.8,[120,92,60])); };
  const sheets=(L,x,z,len,k,cols=C.WHITEB,w=1.3)=>{ [-1,1].forEach(s=>bb(L,x-w/2-.1,x+w/2+.1,0,.25,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60])); for(let i=0;i<k;i++) bb(L,x-w/2,x+w/2,.25+i*.2,.42+i*.2,z-len/2,z+len/2,shade(pick(cols),.2)); bb(L,x-w/2-.03,x+w/2+.03,.25+k*.2-.12,.25+k*.2-.04,z-.1,z+.1,[44,96,70]); };
  // cyclone off the silo top, laid down when wrecked
  const cyclone=(x,y,z,rz,burnt)=>{ const g=group(x,y,z); g.rotation.z=rz; const L=[]; L.push([new THREE.CylinderGeometry(1.5,.3,2.6,12),burnt?[60,58,56]:[186,194,198]],[at(cy(1.55,1.55,1.6,12),0,2.1,0),burnt?[78,74,70]:[204,210,212]]); add(merge(L),m.any,0,0,0,g); return g; };
  const loader=burnt=>{ const L=[],Y=burnt?[70,62,50]:YEL,G=burnt?[40,38,36]:[52,58,62]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,Y); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,G); bb(L,-1.0,.6,2.1,3.6,-.95,.95,burnt?[30,30,30]:[70,112,124]); bb(L,-1.2,.8,3.6,3.85,-1.1,1.1,Y); H.wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),Y],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[70,68,64]); H.place(L,15.0,2.4,PI/2); };
  const burntSlab=(x0,x1,z0,z1)=>{ const L=[],nx=Math.round((x1-x0)/2.3),nz=Math.round((z1-z0)/1.5); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+.04,x0+(i+1)*(x1-x0)/nx-.04,0,.3-R()*.06,z0+j*(z1-z0)/nz+.04,z0+(j+1)*(z1-z0)/nz-.04,shade(pick(R()<.6?BURNT:CONC),.3)); bb(L,x0+.2,x1-.2,0,.2,z0+.2,z1-.2,[40,38,36]); mesh(L,m.any); };

  // every roof once: white sheets on the hall, green sheets on the canopy, red tiles on the office
  const RF={ hall:{kind:'vault',ax:'z',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:E,h:RI+.5,n:1,ov:.6,pattern:'ribs',lights:4}, can:{kind:'lean',A:[CX1+1.2,E-3.15,CZ1+.6],B:[CX1+1.2,E-3.15,CZ0-.6],C:[HX1+.1,E-.05,CZ0-.6],D:[HX1+.1,E-.05,CZ1+.6],cols:GREENS,tw:.95,th:1.3,snow:0}, off:{kind:'flat',...OFF,y:OH,over:.3,p:.5,bh:.26,t:1.2,cols:C.MUD} };
  // travertine walls on big blocks, a pointed gate and three pointed windows in the end wall. h = height reached
  const DOOR=[-8.7,-3.3,6.6], GW=5.4, GH=7.3, W3=[[-12.6,8.3],[-8,8.3],[-3.4,8.3]], HG=C.archholes([[(DOOR[0]+DOOR[1])/2,.02]],GW,GH), HW3=C.archholes(W3,2.7,4.1), Z=face('z',HZ1), X=face('x',HX1), flip2=C.flip;
  const sheet=(h=E,{back=1,glass=1,raw=0,gable=1}={})=>{ const o=raw?{cols:C.RAW}:{}, k=raw?'buff':'trav', a=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.25}, hz=[...HG,...(h>12.5?HW3:[])], gd=[[(DOOR[0]+DOOR[1])/2,.02]]; C.wall(Z,HX0,HX1,.02,1.7,'base',{holes:HG}); C.wall(X,HZ0,HZ1,.02,1.7,'base',{}); if(h>GH) C.archwins(Z,gd,GW,GH,{...a,fill:'dark',sill:0,rw:.5}); if(h>12.5) C.archwins(Z,W3,2.7,4.1,{...a,nx:3,ny:3}); C.wall(Z,HX0,HX1,1.7,h,k,{...o,holes:hz}); C.wall(X,HZ0,HZ1,1.7,h,k,o); if(back) [flip2(face('x',HX0)),flip2(face('z',HZ0))].forEach((F,i)=>{ C.wall(F,i?HX0:HZ0,i?HX1:HZ1,.02,1.7,'base',{}); C.wall(F,i?HX0:HZ0,i?HX1:HZ1,1.7,h,k,{...o,k:1.2}); }); };
  const skinw=(F,a,b,c,d,o)=>H.skin({...F,bb:F.bb},a,b,c,d,o);
  // office: small earth house against the end wall. h = height of its walls
  const OP=[[-13.35,.95],[-11.05,.95]], office=(h=OH,{win=1,raw=0}={})=>{ const FZ=face('z',OFF.z1),FX=face('x',OFF.x1),full=h>3.3,o=raw?{cols:C.RAW,k:.7}:{k:.7},kd=raw?'buff':'mud',a=raw||!win?{glass:0,tile:raw?0:1,...(raw?{cols:C.RAW,ring:C.RAW}:{})}:{warm:.45},D=[[12.9,.02]],hx=full?C.archholes(D,1.5,2.9):[[12.15,13.65,0,9]],hz=full?C.archholes(OP,1.2,2.1):[]; block(OFF.x0+.1,OFF.x1-.1,OFF.z0,OFF.z1-.1,0,h-.1,m.black); if(full){ C.archwins(FZ,OP,1.2,2.1,a); C.archwins(FX,D,1.5,2.9,{...a,fill:'dark',sill:0}); } C.wall(FZ,OFF.x0,OFF.x1,.02,h,kd,{...o,holes:hz}); C.wall(FX,OFF.z0,OFF.z1,.02,h,kd,{...o,holes:hx}); C.wall(flip2(face('x',OFF.x0)),OFF.z0,OFF.z1,.02,h,kd,o); if(win&&!raw) C.doors(FX,12.9,1.0,2.1); };
  const silo=(h=SH,part='done')=>C.roundtower(SX,SZ,SR+.25,h,{kind:'buff',taper:.93,merlons:0,slits:0,p:.35,tile:part==='done',band:part==='done',part,full:SH,k:.9,...(part==='frame'?{cols:C.RAW}:{})});
  return {C,RF,sheet,office,silo,DOOR,GW,GH,W3,HG,Z,X,OP,WS,GS,burntSlab,flip,log,pile,scatter,cvp,frames,purl,hallBase,ccol,ring,siloCore,siloCap,ladder,bed,blade,conv,plane,beams,sheets,cyclone,loader};
};

registerBuilding({ id:'ir-lumber', name:'Iranian Lumberyard', role:'Gathers and saws timber · 2 × 2 tiles', dist:88, ty:8.5, seed:55,
// in the game the log conveyor runs: the logs ride up the belt one slot (three roller pitches) per loop, the top one
// disappears into the hall's intake and a fresh log grows onto the belt at the foot.
anim:{ frames:12, fps:5, run(root,t){ const dx=(CVB[0]-CVA[0])*3/14*t, dy=(CVB[1]-CVA[1])*3/14*t;
  root.traverse(o=>{ if(o.name==='clog'){ o.position.x+=dx; o.position.y+=dy; } }); const e=root.getObjectByName('clognew'); if(t>0){ const k=t*t*(3-2*t); e.visible=true; e.scale.setScalar(Math.max(.01,k)); } } },

build(H){
  const K=kit(H), {C,RF,Z,X,DOOR,WS,GS}=K, {THREE,add,m,V,J,cy,at,bg,shade,pick,bb,face,trim,STEEL,glaze,posts,mesh,GEO,block,hazard,shutter,pipe,YEL,c8,tufts,wheels,place}=H;
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[172,146,104],[156,130,92],[188,164,122]], GD=C.TURQ[1], log=K.log, sl=Math.atan2(RI,7);
  // ---------- saw hall: travertine walls, pointed windows and gate, brick vault with a tiled gable ----------
  { const L=[]; block(HX0+.1,HX1-.1,HZ0+.1,HZ1-.1,0,E,m.black); K.sheet(); C.seamroof(RF.hall); const w2=K.GW/2, c=(DOOR[0]+DOOR[1])/2; shutter(Z,c-w2+.05,c+w2-.05,.1,4.6,C.TURQ[1]); hazard(Z,c-w2-.6,c-w2-.05,0,4.4,0,.5,1); hazard(Z,c+w2+.05,c+w2+.6,0,4.4,0,.5,1); C.teamline(Z,HX0+.2,HX1-.2,7.72,{h:.4,d:.14}); C.frieze(X,CZ1+.4,HZ1,E-.75,{h:.95,d:.25,size:.95});
    // saw-blade sign in the gable
    { const B=[],y=15.5,r=1.95; for(let i=0;i<18;i++){ const t=i/18*2*PI; B.push([at(GEO(.42,.6,.22),-8+Math.sin(t)*r,y+Math.cos(t)*r,HZ1+.4,0,0,-t+.5),[226,232,232]]); } B.push([at(cy(r,r,.24,24),-8,y,HZ1+.4,PI/2),[232,238,238]],[at(cy(.62,.62,.34,16),-8,y,HZ1+.42,PI/2),[34,38,42]],[at(cy(.22,.22,.44,10),-8,y,HZ1+.44,PI/2),[232,238,238]]); mesh(B,m.bladeS); }
    // lightning rods on the ridge
    [-11.6,10.6].forEach(z=>L.push([bg([RC,E+RI,z],[RC,E+RI+2.8,z],.07,.04,5),[190,180,160]]));
    mesh(L); C.badgir(HX0+1.6,HZ0+1.4,E+RI+4.2,{w:2.8,kind:'buff',y0:E-3,head:.5}); }
  // ---------- open saw line under the tiled canopy, giant circular blade ----------
  { const x1=CX1,z0=CZ0,z1=CZ1,L=[]; block(-1,x1+.4,z0,z1+.4,0,.3,m.slab); CCZ.forEach(z=>{ K.ccol(L,z,9.4);  bb(L,-1,x1,9.5,10.0,z-.2,z+.2,C.STEELB[3]); }); bb(L,x1-.75,x1-.05,9.2,9.7,z0,z1,TIMB[0]); C.frieze(face('x',x1+.95),z0-.4,z1+.4,E-3.35,{h:.7,d:.12,size:.7}); mesh(L); C.seamroof(RF.can); X.bx(z0,z1,.3,10,0,.05,m.black); H.skin(H.face('x',HX1+.05),z0,z1,.4,9.9,{cols:WS,tw:1.2,th:1.8});
    const S=[]; K.bed(S); log(S,[4.2,2.95,-10.6],[4.2,2.95,-3.4],.78); for(let i=0;i<3;i++) bb(S,3.4+i*.6,3.9+i*.6,2.2,3.4,-1.4,5.2,shade(WD[i],.2)); mesh(S); K.blade(BLADE[0],BLADE[1],BLADE[2],0,0,0);
    // the board stands on the eave, on short struts
    C.hsign(face('x',CX1+.75),-2.4,E-.9,'چوب بری',{size:2.0,pad:.4}); { const B=[]; for(let i=0;i<5;i++) B.push([bg([CX1+.5,9.9,-5.6+i*1.8],[CX1+.5,E-2,-5.6+i*1.8],.08,.08,4),DK],[bg([CX1-1.4,10.6,-5.6+i*1.8],[CX1+.5,E-.7,-5.6+i*1.8],.07,.07,4),DK]); mesh(B); } }
  // ---------- log conveyor climbing into the hall ----------
  { const L=[],a=CVA,b=CVB,n=14,LG=[]; [-1.1,1.1].forEach(o=>L.push([bg([a[0],a[1],a[2]+o],[b[0],b[1],b[2]+o],.24,.24,4),YEL])); for(let i=0;i<=n;i++){ const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),STEEL[1]])); if(i%3===1&&i<13){ const G=[]; log(G,[x,y+.95,7.4],[x,y+.95,11.0],.66); LG.push([G,x,y+.95]); } }
    // each log on the belt is its own group so the anim can carry them up into the hall; a spare copy of the lowest log,
    // hidden in the still, grows in at the foot while the others ride up one slot
    LG.forEach(([G,x,y],j)=>{ const g=H.group(x,y,9.2); g.name='clog'; add(H.merge(G),m.any,-x,-y,-9.2,g); if(j===0){ const e=H.group(x,y,9.2); e.name='clognew'; e.visible=false; add(H.merge(G),m.any,-x,-y,-9.2,e); } });
    for(let i=0;i<3;i++) for(let j=0;j<3;j++) bb(L,-1.0,.25,8.0+i*1.2+.02,8.0+(i+1)*1.2-.02,7.4+j*1.2+.02,7.4+(j+1)*1.2-.02,shade(GS[0],.08)); mesh(L); block(.2,.32,7.8,10.6,8.4,11.2,m.black); }
  { const L=[],a=CVA,b=CVB,p=(t,h,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,9.2+o]; [-1.35,1.35].forEach(o=>L.push([bg(p(.02,-.35,o),p(.98,-.35,o),.13,.13,4),[70,80,88]])); for(let i=0;i<9;i++) L.push([bg(p(.06+i*.11,-.35,1.35),p(.06+i*.11,.95,1.35),.06,.06,4),YEL]); L.push([bg(p(.06,.95,1.35),p(.94,.95,1.35),.07,.07,5),YEL]); bb(L,CVA[0]-.6,CVA[0]+.7,.25,1.5,10.7,11.7,GD); L.push([bg([CVA[0]+.05,.9,11.6],[CVA[0]+.05,.9,12.5],.4,.4,10),[60,68,74]]); [[CVA[0],8.1],[CVA[0],10.3]].forEach(([x,z])=>bb(L,x-.5,x+.5,0,.25,z-.45,z+.45,[180,180,174])); mesh(L); }
  // ---------- small earth office with a dome ----------
  K.office(); { const y=C.seamroof(RF.off).top; C.skydome(-12.2,13.1,y,1.45,{cols:'mud'}); C.teamline(face('z',OFF.z1),OFF.x0,OFF.x1,.45,{h:.3,d:.12}); C.planter(OFF.x1+.8,14.6,{w:1.1}); }
  // ---------- finish: canopy lights, cabin, rails, lamps ----------
  { const L=[],D=[],Q=[]; L.push([bg([-1.2,E+.1,7.75],[10.6,E-3.0,7.75],.16,.16,4),W]);
    { const q=Math.atan2(3.1,11.5); for(let i=0;i<4;i++) for(let j=0;j<7;j++) for(let k=0;k<2;k++){ const t=2.2+j*1.0+(j>3?.7:0); if(j<4&&j>0) D.push([at(GEO(.9,.14,.62),HX1+Math.cos(q)*t+.1,E-Math.sin(q)*t+.42,-10.55+i*4.9+k*.7,0,0,-q),shade([222,232,226],.12)]); } }
    [[-11.6,-5.8],[.6,6.6]].forEach(([a,b])=>{ L.push([bg([-.5,9.2,a],[-.5,1.2,b],.1,.1,5),STEEL[0]],[bg([-.5,9.2,b],[-.5,1.2,a],.1,.1,5),STEEL[0]]); }); [-8.6,-2.6,3.6].forEach(z=>{ bb(Q,2.6,6.4,9.1,9.3,z-.2,z+.2,[255,236,190]); bb(L,2.4,6.6,9.3,9.55,z-.28,z+.28,DK); });
    bb(L,5.9,8.2,.3,1.5,3.6,6.2,W); bb(D,5.95,8.15,1.5,3.0,3.65,6.15,[96,160,178]); [[5.9,3.6],[8.05,3.6],[5.9,6.05],[8.05,6.05]].forEach(([x,z])=>bb(L,x,x+.15,1.5,3.1,z,z+.15,DK)); bb(L,5.75,8.35,3.0,3.25,3.45,6.35,GD);
    [[-11.0,-6.4],[-5.2,0]].forEach(([a,b])=>{ [.75,1.25].forEach(h=>L.push([bg([9.55,h+.2,a],[9.55,h+.2,b],.07,.07,5),YEL])); for(let i=0;i<4;i++){ const z=a+(b-a)*i/3; L.push([bg([9.55,.2,z],[9.55,1.45,z],.08,.08,5),YEL]); } }); for(let i=0;i<38;i++) bb(L,9.8,9.92,.02,.32,-12+i*.51,-11.49+i*.51,i%2?[26,24,20]:YEL);
     { const [x,z]=[10.6,9.6]; L.push([bg([x,0,z],[x,9.0,z],.17,.11,8),[196,204,208]]); bb(L,x-.35,x+.35,0,.35,z-.35,z+.35,[180,180,174]); bb(L,x-.25,x+.35,8.9,9.4,z-.85,z+.85,[60,68,74]); bb(Q,x+.35,x+.45,8.98,9.32,z-.75,z+.75,[255,240,200]); }
    mesh(L); mesh(D,m.pane); mesh(Q,m.sign); }
  // ---------- round brick silo with rail, rings of tile and cyclone ----------
  { const L=[],x=SX,z=SZ; K.silo(); for(let i=0;i<16;i++){ const t=i/16*2*PI,u=(i+1)/16*2*PI,q=(k,h)=>[x+Math.sin(k)*2.75,16+h,z+Math.cos(k)*2.75]; [.6,1.15].forEach(h=>L.push([bg(q(t,h),q(u,h),.06,.06,4),YEL])); L.push([bg(q(t,0),q(t,1.15),.06,.06,4),YEL]); }
    pipe(L,[[-2,14.6,-9],[0.6,19.4,-12.6],[SX,20.2,SZ]],.55,W); pipe(L,[[4.2,3,-11.2],[4.2,3,-13.4]],.5,W); L.push([at(new THREE.CylinderGeometry(1.5,.3,2.6,12),SX,18.6,SZ),C.TRAV[0]]); c8(L,SX,19.9,SZ,1.55,1.6,C.TURQ[1]); L.push([at(cy(1.62,1.62,.2,14),SX,20.6,SZ),W]); mesh(L); }
  // ---------- log piles, sawn stacks, loader ----------
  { const L=[]; K.pile(L,14.0,-7.6,5,.78,5.6); K.pile(L,11.6,13.4,3,.7,5.2); const st=(x,z,ry)=>{ for(let k=0;k<6;k++) for(let j=0;j<4;j++) ry?bb(L,x-1.2+j*.6,x-.66+j*.6,.3+k*.42,.66+k*.42,z-2.4,z+2.4,shade(pick(WD),.3)):bb(L,x-2.6,x+2.6,.3+k*.42,.66+k*.42,z-1.2+j*.6,z-.66+j*.6,shade(pick(WD),.3)); [-1.6,1.6].forEach(o=>ry?bb(L,x-1.3,x+1.3,0,.3,z+o-.15,z+o+.15,BK[0]):bb(L,x+o-.15,x+o+.15,0,.3,z-1.3,z+1.3,BK[0])); }; st(-1.2,13.6,0); st(5.0,13.8,0); st(12.2,5.2,1); [[12.4,-7.6,4.4],[15.6,-7.6,4.4]].forEach(([x,z,w])=>{ bb(L,x-.16,x+.16,0,.3,z-w,z+w,[70,80,88]); [-1,1].forEach(o=>bb(L,x-.16,x+.16,0,2.6,z+o*w-.16,z+o*w+.16,YEL)); }); [[-1.2,13.6],[5.0,13.8]].forEach(([x,z])=>[-1.5,1.5].forEach(o=>bb(L,x+o-.09,x+o+.09,.26,2.86,z-1.26,z+1.26,W))); [-1.4,1.4].forEach(o=>bb(L,10.94,13.42,.26,2.86,5.2+o-.09,5.2+o+.09,W)); mesh(L); }
  { const L=[]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,YEL); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,[52,58,62]); [-.7,.7].forEach(o=>bb(L,1.55,1.68,1.5,1.85,o-.2,o+.2,[255,240,200])); L.push([bg([-1.8,2.4,.6],[-1.8,3.5,.6],.09,.09,6),[60,66,70]]); bb(L,-.4,0,4.15,4.4,-.2,.2,[240,130,40]); bb(L,-1.0,.6,2.1,3.9,-.95,.95,[70,112,124]); bb(L,-1.2,.8,3.9,4.15,-1.1,1.1,YEL); wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),YEL],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[90,88,84]); log(L,[4.9,1.3,-2.2],[4.9,1.3,2.2],.62); place(L,15.0,2.4,PI/2); } TREES(H); tufts([[-15.4,16.4],[9.8,7.6],[13.6,-3],[1.9,11.8]]);
},

// ---------- 1: slabs poured, first portal columns, silo ring footing, beams, roof tiles and brick delivered ----------
build1(H){
  const K=kit(H), {C,Z,X}=K, {m,block,bb,mesh,YEL,siteboard,tufts}=H; SNAGS(H,'b1');
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab); block(OFF.x0,OFF.x1,OFF.z0,OFF.z1,0,.35,m.slab); K.office(1.3,{win:0,raw:1});
  [[-9.6,-8.7],[-3.3,HX1]].forEach(([a,b])=>{ C.wall(Z,a,b,.02,1.7,'base',{}); C.wall(Z,a,b,1.7,3,'buff',{cols:C.RAW}); block(a+.03,b-.03,HZ1-.5,HZ1-.03,.4,2.95,m.black); }); C.wall(X,2,HZ1,.02,2.2,'base',{}); block(HX1-.35,HX1-.02,2,HZ1,.4,2.15,m.slab);
  const L=[]; K.frames(L,2.9,{roof:0}); CCZ.forEach((z,i)=>K.ccol(L,z,i<2?3.0:0)); K.ladder(L,2.2); mesh(L,m.any); K.silo(4.0,'frame');
  const D=[]; K.beams(D,-8,7.6,7,9.5); K.beams(D,-8,-9.6,5,7.2); K.sheets(D,4.6,3.2,4.6,6,GREENS); K.sheets(D,4.6,-6.4,4.6,5,GREENS); K.sheets(D,-5.2,-1.2,5.2,6,C.WHITEB,2.3); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(D,-2.6+(k%2)*.1,-1.8+(k%2)*.1,.02+k*.42,.4+k*.42,12.6+i*.17,12.73+i*.17,H.shade(H.pick(k%2?C.TURQ:C.RAW),.12));
  [[12.6,3.6],[12.6,6.0]].forEach(([x,z])=>{ bb(D,x-3,x+3,0,.25,z-.5,z+.5,[70,80,88]); [-.6,.6].forEach(o=>bb(D,x-3,x+3,.25,.6,z+o-.12,z+o+.12,YEL)); }); mesh(D,m.any); siteboard(CX1+1.9,-1.6); tufts([[13.6,-3],[1,12]]);
},
// ---------- 2: every portal frame up, canopy columns, silo half way, raw brick walls, the vault on its wooden ribs ----------
build2(H){
  const K=kit(H), {C,RF,Z}=K, {m,block,bb,mesh,scaffold,siteboard,shade,pick,tufts}=H, P=C.STEELB; TREES(H);
  K.hallBase(); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab); K.sheet(8.1,{raw:1,back:0}); block(HX1-.4,HX1-.05,HZ0+.1,HZ1-.1,1,8,m.black); block(HX0+.1,K.DOOR[0]-.1,HZ1-.4,HZ1-.05,1,8,m.black); block(K.DOOR[1]+.1,HX1-.1,HZ1-.4,HZ1-.05,1,8,m.black);
  C.roofframe({...RF.hall,part:.45}); const L=[]; K.frames(L,E,{roof:0}); [HX0+.3,HX1-.3].forEach(x=>bb(L,x-.25,x+.25,E-.5,E,HZ0,HZ1,shade(pick(P),.2))); [HZ0+.3,HZ1-.3].forEach(z=>bb(L,HX0,HX1,E-.5,E,z-.25,z+.25,shade(pick(P),.2)));
  CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,shade(pick(P),.2)); }); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,CZ1,shade(pick(P),.2)); [.1,.4,.7,1].forEach(t=>bb(L,HX1+(CX1+1-HX1)*t-.12,HX1+(CX1+1-HX1)*t+.12,E-.3-3.0*t,E-.05-3.0*t,CZ0-.3,CZ1+.3,shade(pick(P),.2))); CCZ.forEach(z=>L.push([H.bg([HX1,E-.35,z],[CX1+1,E-3.3,z],.16,.16,4),shade(pick(P),.2)]));
  K.bed(L); K.ladder(L,8); K.conv(L,0,.55,{rails:0}); mesh(L,m.any); K.silo(9.4,'frame');
  K.office(OH,{win:0,raw:1}); C.roofframe({...RF.off,part:.4}); scaffold(Z,-8.8,-1.4,10.6); siteboard(CX1+1.9,-1.6); const D=[]; K.sheets(D,12.4,4.6,4.6,6,GREENS); mesh(D,m.any); tufts([[13.6,-3],[1,12]]);
},
// ---------- 3: hall closed in, vault nearly closed, canopy half tiled, silo up without its cyclone ----------
build3(H){
  const K=kit(H), {C,RF,Z}=K, {m,block,bb,mesh,glaze,scaffold,siteboard,trim,shade,pick,tufts}=H; TREES(H);
  block(HX0+.1,HX1-.1,HZ0+.1,HZ1-.1,0,E,m.black); K.sheet(E,{glass:0}); C.roofframe({...RF.hall,part:.8}); C.teamline(Z,HX0+.2,HX1-.2,7.72,{h:.4,d:.14});
  const L=[];  CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,C.STEELB[3]); }); bb(L,CX1-.75,CX1-.05,9.2,9.7,CZ0,CZ1,TIMB[0]); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab);
  { const M=-2.6,q=RF.can,cut=p=>[p[0],p[1],M]; C.seamroof({...q,A:cut(q.A),D:cut(q.D)}); C.roofframe({...q,B:cut(q.B),C:cut(q.C),wood:0,step:2.4}); }
  K.bed(L); K.ladder(L,SH); mesh(L,m.any); K.blade(BLADE[0],BLADE[1],BLADE[2],0,0,0); K.silo(SH,'frame');
  { const c=[]; K.conv(c,0,1); mesh(c,m.any); block(-1.0,.2,7.4,11.0,8.0,11.6,m.slab); } K.office(OH,{win:0}); C.roofframe({...RF.off,part:.7});
  scaffold(Z,-9.0,-1.2,11.4); siteboard(CX1+1.9,-1.6); { const D=[]; K.pile(D,14.0,-7.6,4,.78,5.6); K.sheets(D,12.4,5.0,4.2,4,GREENS); mesh(D,m.any); } tufts([[13.6,-3],[1,12]]);
},
// ---------- just hit: vault torn open, walls burnt and ragged, canopy down at one end, blade knocked over, silo torn open, office dome gone ----------
destroyed1(H){
  const K=kit(H), {C,RF,Z,X}=K, {m,face,bb,mesh,broken,rubble,scorch,trim,block,shade,pick,tufts}=H, SW=C.soot(C.TRAV), SG=C.soot(GREENS), HEAP={cols:C.HEAP};
  SNAGS(H,'d1'); scorch(HX0,CX1+1,HZ0,HZ1+2); scorch(SX-3,SX+3,SZ-2.6,SZ+3); block(HX0,HX1,HZ0,HZ1,0,.3,m.slab); K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4);
  { const o={kind:'trav',t:.6},A=K.W3.slice(0,2); C.archwins(Z,A,2.7,4.1,{glass:0,burnt:1}); C.archwins(Z,[[-6,.02]],K.GW,K.GH,{fill:'dark',glass:0,sill:0,burnt:1}); C.brokenwall(Z,HX0,HX1,s=>s<-6?E:s<-3?8-(s+6)*.3:6.2,{...o,holes:[...K.HG,...C.archholes(A,2.7,4.1)]}); C.brokenwall(X,HZ0,HZ1,s=>s>4?6.8:s>-7?4.4+Math.abs(Math.sin(s))*1.6:10.8,o); C.brokenwall(C.flip(face('x',HX0)),HZ0,HZ1,s=>E-Math.abs(Math.sin(s*.5))*1.2,o); C.brokenwall(C.flip(face('z',HZ0)),HX0,HX1,s=>E-1,o); C.brokenroof(RF.hall); C.sherds(HX0,HX1,HZ1+.4,HZ1+2.4,40,{h:.4,k:1.2}); C.badgir(HX0+1.6,HZ0+1.4,E+2.4,{w:2.8,kind:'buff',y0:E-3,part:'broken'}); }
  C.teamline(Z,HX0+.2,-9.6,7.72,{h:.4,d:.14}); const L=[]; K.frames(L,E-.4,{roof:0,cols:[[76,60,46],[60,48,38]],only:[0,1,2]});
  // canopy: two frames stand, the near end has dropped and its green sheets lie on the saw line
  const CG=[74,54,40]; CCZ.forEach((z,i)=>K.ccol(L,z,i<2?9.4:i===2?4.2:2.6,CG)); [CCZ[0],CCZ[1]].forEach(z=>bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,[70,54,42])); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,-5.2,[70,54,42]); L.push([H.bg([CX1-.4,4.2,CCZ[2]],[CX1+.6,.6,CCZ[2]+2.2],.32,.32,4),[96,96,92]]);
  K.plane(L,[-1.2,E-.2,CZ0-.4],[0,0,5.6],[CX1+1.8,-3.0,0],1.2,1.9,SG,{skip:.26,jit:.12}); K.plane(L,[-.6,6.4,1.0],[0,0,6.6],[CX1+.6,-5.6,0],1.2,1.9,SG,{skip:.16,jit:.2});
  K.bed(L,{burnt:1}); K.conv(L,0,.48,{cols:[[86,72,48],[62,56,48]]}); { const a=K.cvp(.48,-.4),b=[-.6,2.6,9.0]; [-1.1,1.1].forEach(o=>L.push([H.bg([a[0],.5,9.2+o],[b[0],b[1],9.0+o*.8],.24,.24,4),[80,68,50]])); for(let i=0;i<7;i++){ const t=i/6; L.push([H.bg([a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,8.0],[a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,10.2],.14,.14,5),[44,42,40]]); } }
   K.pile(L,14.0,-7.6,5,.78,5.6,1); K.pile(L,11.6,13.4,2,.7,5.2,1); K.scatter(L,[[12.6,-1.8,.4],[9.2,9.6,-.6],[.6,13.2,.3],[15.6,-2.6,1.2]],1);
  mesh(L,m.any); K.silo(10.4,'broken'); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); K.blade(BLADE[0]+.3,3.0,BLADE[2],.15,0,-.3,{burnt:1,miss:.25}); K.loader(1);
  // office: burnt walls, charred rafters, tiles on the ground
  { const o={kind:'mud',rough:.6}; block(OFF.x0,OFF.x1,OFF.z0,OFF.z1,0,.3,m.dark); C.archwins(face('z',OFF.z1),K.OP,1.2,2.1,{glass:0,burnt:1}); C.brokenwall(face('z',OFF.z1),OFF.x0,OFF.x1,s=>3.7-Math.abs(s+13)*.25,{...o,holes:C.archholes(K.OP,1.2,2.1)}); C.brokenwall(face('x',OFF.x1),OFF.z0,OFF.z1,s=>2.9,{...o,holes:[[12.2,13.6,0,2.4]]}); C.brokenwall(C.flip(face('x',OFF.x0)),OFF.z0,OFF.z1,s=>3.4,o); C.dome(-12.2,13.1,1.6,1.45,{h:1.5,drum:.9,cols:'mud',wins:0,tile:0,part:'broken'}); rubble(OFF.x0,OFF.x1,OFF.z0,OFF.z1,1.6,40,HEAP); }
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,4.2,180,{ember:.1,...HEAP}); rubble(-.8,CX1,CZ0+.4,-3.6,2.0,50,{ember:.08,...HEAP}); tufts([[1,12]]);
},
// ---------- burnt out: low heap of brick and tile, the saw blade on top of it, silo stump, charred logs ----------
destroyed2(H){
  const K=kit(H), {C,Z,X}=K, {m,face,bb,mesh,broken,rubble,scorch,tufts}=H, SW=C.soot(C.TRAV), SG=C.soot(GREENS), HC={cols:C.HEAP};
  SNAGS(H,'d2'); scorch(HX0-.5,CX1+1.5,HZ0-.5,HZ1+2.5); scorch(SX-3.2,SX+3.2,SZ-2.6,SZ+3.2); K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4); heap(H,-.6,CX1,-2,CZ1,1.0,60,HC);
  { const o={kind:'trav',t:.6}; C.brokenwall(Z,HX0,HX1,s=>s>-9&&s<-3?.4:2.2+Math.sin(s*1.7)*1.2,o); C.brokenwall(X,HZ0,HZ1,s=>1.5+Math.cos(s)*1.2,o); C.brokenwall(C.flip(face('x',HX0)),HZ0,HZ1,s=>2.6+Math.sin(s*.7),o); C.brokenwall(C.flip(face('z',HZ0)),HX0,HX1,s=>3-(s>-6?.9:0),o); C.barrel(HX0+1,HX0+8.6,-9,2,.3,{ax:'z',h:4.6,part:'broken',ends:0}); C.sherds(HX0+1,HX1+1,2,HZ1+2,60,{h:1.6,k:1.4}); }
  const L=[]; CCZ.forEach((z,i)=>K.ccol(L,z,[2.2,1.4,.9,1.6][i],[70,52,40])); K.plane(L,[.4,1.6,-11.4],[0,0,8.6],[CX1-.6,-1.1,0],1.2,1.9,SG,{skip:.4,jit:.25}); K.bed(L,{burnt:1,rollers:0});  K.pile(L,14.0,-7.6,3,.78,5.6,1); K.scatter(L,[[12.0,-1.0,.5],[9.8,10.4,-.4],[-2.6,13.4,.2],[16.0,-2.6,1.3],[11.4,12.8,.9],[6.4,9.4,-.2]],1);
  [-1.1,1.1].forEach(o=>L.push([H.bg([14.6,.3,9.2+o],[4.0,.5,9.4+o*.7],.22,.22,4),[80,68,50]])); mesh(L,m.any); K.silo(3.4,'broken'); heap(H,HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,240,{ember:.05,...HC}); heap(H,SX-2.6,SX+2.6,SZ-2.4,SZ+2.4,1.6,40,HC); heap(H,OFF.x0,OFF.x1,OFF.z0,OFF.z1,1.6,50,HC); C.tilefall(1,CX1+1,CZ0,-2,60,'tile',1.0); C.brokenwall(face('z',OFF.z1),OFF.x0,OFF.x1,s=>1.3+Math.sin(s*2)*.7,{kind:'mud'});
  K.blade(7.4,2.05,-8.2,.1,0,.62,{burnt:1,miss:.3}); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); tufts([[1,12],[13.6,-3]]);
}

}); }
