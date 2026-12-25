// Chinese lumberyard (cn-lumber), 2 × 2 tiles: the same plan as `lumber`. Kept: the tall saw hall with the saw-blade sign in its gable, the
// open saw line with the giant blade under a canopy, the conveyor carrying logs up into the hall (same named logs and motion), the sawdust
// silo with its cyclone, log piles, sawn stacks, the loader and the three trees. Chinese: a jade tiled hip-and-gable roof with upturned
// corners over the hall and a long tiled eave over the saw line, red columns under a painted beam, walls of warm timber boards on grey
// brick, red window frames and shutter, a board reading 木材厂 (timber mill), a white silo with red hoops.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-15, HX1=-1, HZ0=-12, HZ1=11, E=13, RI=5.4, RC=-8;   // saw hall: walls, eaves, roof rise, ridge line
const CX1=9.4, CZ0=-12, CZ1=7, CH=9.5;                          // saw-line canopy: outer frame line, depth, eave
const SX=4.6, SZ=-15.6, SR=2.6, SH=16;                           // sawdust silo
const CVA=[15,1.0,9.2], CVB=[-1,8.8,9.2];                         // log conveyor: foot and head
const BLADE=[2.6,3.2,-2.5];                                      // the big saw blade
const TREES=tree=>{ tree(-15.4,14.4,8.5,1.9); tree(11.6,-15.4,10,2.2); tree(15.8,-13.4,7,1.6); };
const RH=4.9, HOV=.9, CEY=9.9, CEH=2.7, CED=11.6;                // hall roof rise and overhang; canopy eave: edge height, rise, depth
const HY=x=>{ const t=1-(x-RC)/(HX1-RC+HOV); return E+RH*(.5*t+.5*t*t); };   // height of the tiles on the lit slope of the hall roof
const CY=x=>{ const t=1-(x-HX1)/CED; return CEY+CEH*(.55*t+.45*t*t); };      // and of the canopy tiles
// the tiled hall roof, shared by all states, and the canopy eave between z0 and z1
const roofs=C=>({ hall:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:E,h:RH,over:HOV,lift:1.0,flare:.15,kind:'hipgable',ax:'z',cols:C.JADE_TILE} });
const canopy=(C,H,z0,z1)=>C.pent({ax:'x',p:HX1,bar:()=>0},z0,z1,CEY,CED,{h:CEH,cols:C.JADE_TILE,tw:1.1,th:1.15,lift:.6,band:1});
const BOARD=[[170,130,86],[158,118,76],[180,140,96],[164,124,82],[150,112,72]], RUIN=[[92,72,52],[70,58,46],[110,92,72],[60,54,48],[84,76,68]], WHT=[[226,222,210],[216,212,200],[234,230,220]];
// red frame round a window band, with a pale sill
const redband=(H,C,F,a,b,y0,y1,n)=>{ const L=[],s=H.shade; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,s([238,228,204],.1)); H.mesh(L); };
// roof tiles on pallets and red columns, waiting on site at height y
const tilepack=(H,C,cols,P,y=0)=>{ const L=[]; P.forEach(([x,z])=>{ H.bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) H.bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,H.shade(H.pick(cols),.25)); }); H.mesh(L); };
const redposts=(H,C,x,z,y=0,l=6)=>{ const L=[]; for(let i=0;i<4;i++) L.push([H.at(H.cy(.32,.32,l,10),x,y+.32+(i>>1)*.6,z+(i%2)*.68,0,0,Math.PI/2),H.shade(C.RED[0],.15)]); H.mesh(L); };
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];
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
  const {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,PRIMER,BURNT,YEL,STEEL,CONC,CLAD,face,add,group,merge,block}=H;
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]], CHAR=[[46,40,36],[36,32,30],[58,50,44]];
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bar:F.bar,bx:F.bx});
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
  const ccol=(L,z,h,c=[124,34,27])=>{ if(h>.9) L.push([at(cy(.38,.38,h-.2,12),CX1-.4,.1+h/2,z),shade(c,.1)]); L.push([at(cy(.52,.62,.6,12),CX1-.4,.5,z),shade([184,180,170],.1)]); };
  // silo shell ring by ring; part leaves the ring open, rag tears the top edge
  const ring=(L,row,{cols=WHT,rag=0,part=1,n=14}={})=>{ const e=SH/6; for(let i=0;i<n;i++){ if(i>=n*part) continue; const t=(i+row%2/2)/n*2*PI, h=rag?(e-.1)*(.12+R()*.88):e-.1; L.push([at(GEO(2*SR*Math.tan(PI/n)-.05,h,.24),SX+Math.sin(t)*SR,row*e+h/2+.05,SZ+Math.cos(t)*SR,0,t,0),shade(pick(cols),.32)]); } };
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
  const sheets=(L,x,z,len,k,cols=CLAD,w=1.3)=>{ [-1,1].forEach(s=>bb(L,x-w/2-.1,x+w/2+.1,0,.25,z+s*len*.35-.15,z+s*len*.35+.15,[120,92,60])); for(let i=0;i<k;i++) bb(L,x-w/2,x+w/2,.25+i*.2,.42+i*.2,z-len/2,z+len/2,shade(pick(cols),.2)); bb(L,x-w/2-.03,x+w/2+.03,.25+k*.2-.12,.25+k*.2-.04,z-.1,z+.1,[150,46,36]); };
  // cyclone off the silo top, laid down when wrecked
  const cyclone=(x,y,z,rz,burnt)=>{ const g=group(x,y,z); g.rotation.z=rz; const L=[]; L.push([new THREE.CylinderGeometry(1.5,.3,2.6,12),burnt?[60,58,56]:[186,194,198]],[at(cy(1.55,1.55,1.6,12),0,2.1,0),burnt?[78,74,70]:[204,210,212]]); add(merge(L),m.any,0,0,0,g); return g; };
  const loader=burnt=>{ const L=[],Y=burnt?[70,62,50]:YEL,G=burnt?[40,38,36]:[52,58,62]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,Y); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,G); bb(L,-1.0,.6,2.1,3.6,-.95,.95,burnt?[30,30,30]:[70,112,124]); bb(L,-1.2,.8,3.6,3.85,-1.1,1.1,Y); H.wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),Y],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[70,68,64]); H.place(L,15.0,2.4,PI/2); };
  const burntSlab=(x0,x1,z0,z1)=>{ const L=[],nx=Math.round((x1-x0)/2.3),nz=Math.round((z1-z0)/1.5); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+.04,x0+(i+1)*(x1-x0)/nx-.04,0,.3-R()*.06,z0+j*(z1-z0)/nz+.04,z0+(j+1)*(z1-z0)/nz-.04,shade(pick(R()<.6?BURNT:CONC),.3)); bb(L,x0+.2,x1-.2,0,.2,z0+.2,z1-.2,[40,38,36]); mesh(L,m.any); };
  return {burntSlab,flip,log,pile,scatter,cvp,frames,purl,hallBase,ccol,ring,siloCore,siloCap,ladder,bed,blade,conv,plane,beams,sheets,cyclone,loader};
};

// bare rafters and battens of the canopy, following the curve of its tiles
const canopyframe=(H,C,z0,z1)=>{ const L=[],q=()=>H.shade(H.pick([[196,150,92],[180,134,80],[208,164,106]]),.24),n=Math.max(2,Math.round((z1-z0)/1.6)),X=k=>HX1+CED*k/6; for(let i=0;i<=n;i++){ const z=z0+.15+(z1-z0-.3)*i/n; for(let k=0;k<6;k++) C.beam(L,[X(k),CY(X(k)),z],[X(k+1),CY(X(k+1)),z],.18,.26,q(),-.12); } for(let k=0;k<=6;k++) H.bb(L,X(k)-.1,X(k)+.1,CY(X(k))-.05,CY(X(k))+.16,z0,z1,q()); H.mesh(L); };

registerBuilding({ id:'cn-lumber', name:'Chinese Lumberyard', role:'Gathers and saws timber · 2 × 2 tiles', dist:88, ty:8.5, seed:55,
// in the game the log conveyor runs: the logs ride up the belt one slot (three roller pitches) per loop, the top one
// disappears into the hall's intake and a fresh log grows onto the belt at the foot.
anim:{ frames:12, fps:5, run(root,t){ const dx=(CVB[0]-CVA[0])*3/14*t, dy=(CVB[1]-CVA[1])*3/14*t;
  root.traverse(o=>{ if(o.name==='clog'){ o.position.x+=dx; o.position.y+=dy; } }); const e=root.getObjectByName('clognew'); if(t>0){ const k=t*t*(3-2*t); e.visible=true; e.scale.setScalar(Math.max(.01,k)); } } },

build(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0], WB={tw:.75,th:2.4,cols:BOARD,mt:H.m.any}, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...WB,...o});
  const {THREE,add,m,PI,V,J,cy,at,bg,shade,pick,bb,roof,face,trim,STEEL,glaze,posts,mesh,GEO,block,gable,bigdoor,silo,pipe,YEL,c8,tufts,tree,wheels,place}=H;
  const DWD=[74,40,30], WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]];
  const log=(L,a,b,r)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06); L.push([bg(a,b,r,r*.93,9),shade(pick(BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade([206,164,108],.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade([206,164,108],.2)]); };
  TREES(tree);   // first, so the trees match those of the stages leaf for leaf
  // saw hall: timber boards on grey brick, jade tile roof
  const E=13, RI=5.4; { const x0=-15,x1=-1,z0=-12,z1=11,X=face('x',x1),Z=face('z',z1); block(x0,x1,z0,z1,0,2.2,m.slab); block(x0+.1,x1-.1,z0+.1,z1-.1,2.2,E,m.slab); C.tileroof(RF.hall); C.wall(Z,x0,x1,.05,2.2,'greybrick',{holes:[[-11.4,-4.6,0,7]]}); C.wall(X,z0,z1,.05,2.2,'greybrick'); C.wall(C.flip(face('x',x0)),z0,z1,.05,2.2,'greybrick'); C.wall(C.flip(face('z',z0)),x0,x1,.05,2.2,'greybrick');
    glaze(Z,-14.1,-1.9,8.8,11.5,10,2,{warm:.12,fr:0}); redband(H,C,Z,-14.1,-1.9,8.8,11.5,5); bigdoor(Z,-10.8,-5.2,6.2,[150,62,50]); C.pent(Z,-12.0,-4.0,6.95,1.5,{h:.8,cols:C.JADE_TILE});
    // every wall is small lapped sheets, so no big flat face catches the light at once
    { const H1=[[-14.4,-1.6,8.5,11.8],[-11.4,-4.6,0,7.0]]; skin(face('z',z1-.1),x0+.2,x1-.2,2.25,E-.3,{holes:H1}); skin(face('x',x1-.1),z0+.2,z1-.2,2.25,E-.2,{}); const B=face('x',x0+.1),N=face('z',z0+.1); const bk=(F)=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); skin(bk(B),z0+.2,z1-.2,2.25,E-.2,{}); skin(bk(N),x0+.2,x1-.2,2.25,E-.2,{}); }
    // saw-blade sign in the gable
    { const L=[],y=16.1,r=1.3,z1=HZ1+HOV-.42*(7+HOV)-.42; for(let i=0;i<18;i++){ const t=i/18*2*PI; L.push([at(GEO(.36,.46,.22),-8+Math.sin(t)*r,y+Math.cos(t)*r,z1+.2,0,0,-t+.5),[206,214,218]]); } L.push([at(cy(r,r,.24,24),-8,y,z1+.2,PI/2),[214,222,226]],[at(cy(.44,.44,.34,16),-8,y,z1+.22,PI/2),[34,38,42]],[at(cy(.22,.22,.44,10),-8,y,z1+.24,PI/2),[214,222,226]]); mesh(L,m.bladeS); }
    // solar panels in small cells on low racks over the lit tiles
    { const S=[],L=[],sl=x=>Math.atan2(HY(x+.5)-HY(x-.5),1); for(let i=0;i<13;i++) for(let j=0;j<4;j++){ const x=-5.9+j*1.03; S.push([at(GEO(1.0,.12,.9),x,HY(x)+.9,-7.2+i*.97,0,0,sl(x)),shade([38,50,64],.5)]); } mesh(S,m.pane); [-5.9,-2.8].forEach(x=>{ bb(L,x-.06,x+.06,HY(x)+.7,HY(x)+.82,-7.7,5.0,[150,156,160]); for(let i=0;i<5;i++) bb(L,x-.07,x+.07,HY(x)-.1,HY(x)+.86,-7.5+i*3,-7.36+i*3,[150,156,160]); }); mesh(L); } }
  // open saw line under a steel canopy, giant circular blade
  { const x1=9.4,z0=-12,z1=7,L=[]; block(-1,x1+.4,z0,z1+.4,0,.3,m.slab); C.pillars(CCZ.map(z=>[x1-.4,z]),.3,9.4,.38); [z0+.4,-5.8,.6,z1-.4].forEach(z=>{ L.push([bg([x1-.4,7.2,z],[x1-2.8,10,z],.16,.16,4),STEEL[0]]); bb(L,-1,x1,9.5,10.0,z-.2,z+.2,STEEL[0]); }); C.painted(L,face('x',x1),z0,z1,8.75,9.5,-.75,-.02); mesh(L); canopy(C,H,z0-.6,z1+.6); { const F=face('x',x1+.02),K=[]; [-10.4,-7.0].forEach(s=>F.bb(K,s-.07,s+.07,8.0,8.9,.02,.2,DWD)); mesh(K); C.hsign(F,-8.7,7.55,'木材厂',{size:1.35}); C.lanterns(face('x',x1),[.6,6.6],7.6,{r:.42,d:.55}); } block(-1,-.7,z0,z1,.3,10,m.inW); skin(face('x',-.75),z0,z1,.4,9.9,{cols:BOARD.map(c=>c.map(v=>v*1.08))});
    const S=[]; bb(S,2.2,6.2,.3,1.9,-11,5.6,shade([112,116,108],.2)); for(let i=0;i<17;i++) S.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),[70,70,68]]); [3.0,5.4].forEach(x=>bb(S,x-.12,x+.12,1.9,2.3,-11,5.6,YEL)); log(S,[4.2,2.95,-10.6],[4.2,2.95,-3.4],.78); for(let i=0;i<3;i++) bb(S,3.4+i*.6,3.9+i*.6,2.2,3.4,-1.4,5.2,shade(WD[i],.2)); bb(S,1.2,2.2,.3,4.4,-3.4,-1.6,[60,92,78]); mesh(S); const b=at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2); b.rotateY(0); add(b,m.plateG,2.6,3.2,-2.5); const T=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),2.6,3.2+Math.sin(t)*2.35,-2.5+Math.cos(t)*2.35,-t+.6),[196,200,198]]); } mesh(T); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,2.7,3.2,-2.5); }
  // log conveyor climbing into the hall
  { const L=[],a=CVA,b=CVB; [-1.1,1.1].forEach(o=>L.push([bg([a[0],a[1],a[2]+o],[b[0],b[1],b[2]+o],.24,.24,4),YEL])); const n=14, LG=[]; for(let i=0;i<=n;i++){ const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),STEEL[1]])); if(i%3===1&&i<13){ const G=[]; log(G,[x,y+.95,7.4],[x,y+.95,11.0],.66); LG.push([G,x,y+.95]); } } mesh(L);
    // each log on the belt is its own group so the anim can carry them up into the hall; a spare copy of the lowest log,
    // hidden in the still, grows in at the foot while the others ride up one slot
    LG.forEach(([G,x,y],j)=>{ const g=H.group(x,y,9.2); g.name='clog'; add(H.merge(G),m.any,-x,-y,-9.2,g); if(j===0){ const e=H.group(x,y,9.2); e.name='clognew'; e.visible=false; add(H.merge(G),m.any,-x,-y,-9.2,e); } }); block(-1.3,.2,7.4,11.0,8.0,11.6,m.steel); block(.2,.3,7.8,10.6,8.4,11.2,m.black); }
  // ---------- finish: gutters, trims, access, lights and markings ----------
  { const L=[],D=[],W=[214,220,222],DK=[52,60,66],X=face('x',-1),Z=face('z',11);
    pipe(L,[[-15.2,E-.4,10.6],[-15.2,.2,10.6]],.15,W);
    // red corner posts, stone line over the plinth
    [-14.75,-1.25].forEach(x=>Z.bb(L,x-.28,x+.28,0,E-.5,.05,.5,shade(RD,.1))); Z.bb(L,-15,-11.4,2.1,2.4,0,.3,C.TRIM); Z.bb(L,-4.6,-1,2.1,2.4,0,.3,C.TRIM);
    // staff door, awning, wall lamps, keypad, bay number
    C.reddoors(Z,-3.0,1.5,2.8);
    [-3.0].forEach(x=>{ Z.bb(L,x-.35,x+.35,3.9,4.2,0,.8,DK); }); { const Q=[]; Z.bb(Q,-3.28,-2.72,3.78,3.9,.1,.75,[255,222,150]); mesh(Q,m.sign); }
    
    // translucent skylights in the canopy
    { const Q=[],sl=x=>Math.atan2(CY(x+.45)-CY(x-.45),.9); for(let i=0;i<4;i++) for(let j=0;j<8;j++) for(let k=0;k<2;k++){ const x=1.0+j*1.0+(j>3?.6:0); Q.push([at(GEO(.9,.14,.62),x,CY(x)+.5,-10.55+i*4.9+k*.7,0,0,sl(x)),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]); } mesh(Q,m.pane); }
    // canopy cross-bracing, bay lights, eave sign strip
    [[-11.6,-5.8],[.6,6.6]].forEach(([a,b])=>{ L.push([bg([-.5,9.2,a],[-.5,1.2,b],.1,.1,5),STEEL[0]],[bg([-.5,9.2,b],[-.5,1.2,a],.1,.1,5),STEEL[0]]); }); { const Q=[]; [-8.6,-2.6,3.6].forEach(z=>bb(Q,2.6,6.4,9.1,9.3,z-.2,z+.2,[255,236,190])); mesh(Q,m.sign); } [-8.6,-2.6,3.6].forEach(z=>bb(L,2.4,6.6,9.3,9.55,z-.28,z+.28,DK));
    // glazed control cabin on the saw line, guard rail along the floor edge
    bb(L,5.9,8.2,.3,1.5,3.6,6.2,W); bb(D,5.95,8.15,1.5,3.0,3.65,6.15,[96,160,178]); [[5.9,3.6],[8.05,3.6],[5.9,6.05],[8.05,6.05]].forEach(([x,z])=>bb(L,x,x+.15,1.5,3.1,z,z+.15,DK)); bb(L,5.75,8.35,3.0,3.25,3.45,6.35,DK);
    [[-11.0,-6.4],[-5.2,0]].forEach(([a,b])=>{ [.75,1.25].forEach(h=>L.push([bg([9.55,h+.2,a],[9.55,h+.2,b],.07,.07,5),YEL])); for(let i=0;i<4;i++){ const z=a+(b-a)*i/3; L.push([bg([9.55,.2,z],[9.55,1.45,z],.08,.08,5),YEL]); } });
    // black and yellow kick strip on the slab edge
    for(let i=0;i<38;i++) bb(L,9.8,9.92,.02,.32,-12+i*.51,-11.49+i*.51,i%2?[26,24,20]:YEL);
    mesh(L); mesh(D,m.pane); }
  // conveyor finish: drive motor, side guards, hand rail, feet
  { const L=[],a=CVA,b=CVB,p=(t,h,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,9.2+o]; [-1.35,1.35].forEach(o=>L.push([bg(p(.02,-.35,o),p(.98,-.35,o),.13,.13,4),[70,80,88]])); for(let i=0;i<9;i++) L.push([bg(p(.06+i*.11,-.35,1.35),p(.06+i*.11,.95,1.35),.06,.06,4),YEL]); L.push([bg(p(.06,.95,1.35),p(.94,.95,1.35),.07,.07,5),YEL]); bb(L,CVA[0]-.6,CVA[0]+.7,.25,1.5,10.7,11.7,[150,46,36]); L.push([bg([CVA[0]+.05,.9,11.6],[CVA[0]+.05,.9,12.5],.4,.4,10),[60,68,74]]); [[CVA[0],8.1],[CVA[0],10.3]].forEach(([x,z])=>bb(L,x-.5,x+.5,0,.25,z-.45,z+.45,[180,180,174])); mesh(L); }
  // silo finish: hoops, top rail, level gauge, service platform; floodlight masts
  { const L=[],x=SX,z=SZ; [2.6,5.3,10.6,13.4].forEach(y=>L.push([at(cy(2.92,2.92,.18,28),x,y,z),[150,46,36]])); for(let i=0;i<16;i++){ const t=i/16*2*PI,u=(i+1)/16*2*PI,q=(k,h)=>[x+Math.sin(k)*2.75,16+h,z+Math.cos(k)*2.75]; [.6,1.15].forEach(h=>L.push([bg(q(t,h),q(u,h),.06,.06,4),YEL])); L.push([bg(q(t,0),q(t,1.15),.06,.06,4),YEL]); } bb(L,x+2.55,x+2.85,3,13,z+.3,z+.75,[150,46,36]); mesh(L);
    const F=[],Q=[]; [[-15.8,12.4],[10.6,9.6]].forEach(([x,z])=>{ F.push([bg([x,0,z],[x,9.6,z],.17,.11,8),[196,204,208]]); bb(F,x-.35,x+.35,0,.35,z-.35,z+.35,[180,180,174]); bb(F,x-.25,x+.35,9.5,10.0,z-.85,z+.85,[60,68,74]); bb(Q,x+.35,x+.45,9.58,9.92,z-.75,z+.75,[255,240,200]); }); mesh(F); mesh(Q,m.sign); }
  // sawdust cyclone and silo
  silo(SX,SZ,SR,SH,{rows:6,n:14,band:1.2,q:WHT[0]}); { const L=[]; pipe(L,[[-2,14.0,-9],[0.6,19.2,-12.6],[SX,20.2,SZ]],.55,[200,206,208]); pipe(L,[[4.2,3,-11.2],[4.2,3,-13.4]],.5); L.push([at(new THREE.CylinderGeometry(1.5,.3,2.6,12),SX,18.6,SZ),[186,194,198]]); c8(L,SX,19.9,SZ,1.55,1.6,[204,210,212]); mesh(L); }
  // log piles, sawn stacks, stump, loader, trees
  { const L=[]; const pile=(x,z,n,r,l,al)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; al?log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r):log(L,[x+o,y,z-l/2+J(.5)],[x+o,y,z+l/2+J(.5)],r); } }; pile(14.0,-7.6,5,.78,5.6,1); pile(-9.8,13.5,3,.74,6.8,1); pile(11.6,13.4,3,.7,5.2,1); const st=(x,z,ry)=>{ for(let k=0;k<6;k++) for(let j=0;j<4;j++) ry?bb(L,x-1.2+j*.6,x-.66+j*.6,.3+k*.42,.66+k*.42,z-2.4,z+2.4,shade(pick(WD),.3)):bb(L,x-2.6,x+2.6,.3+k*.42,.66+k*.42,z-1.2+j*.6,z-.66+j*.6,shade(pick(WD),.3)); [-1.6,1.6].forEach(o=>ry?bb(L,x-1.3,x+1.3,0,.3,z+o-.15,z+o+.15,BK[0]):bb(L,x+o-.15,x+o+.15,0,.3,z-1.3,z+1.3,BK[0])); }; st(-2.6,13.6,0); st(4.4,13.8,0); st(12.2,5.2,1); [[12.4,-7.6,4.4],[15.6,-7.6,4.4],[-12.0,13.5,2.6],[-7.6,13.5,2.6]].forEach(([x,z,w])=>{ bb(L,x-.16,x+.16,0,.3,z-w,z+w,[70,80,88]); [-1,1].forEach(o=>bb(L,x-.16,x+.16,0,2.6,z+o*w-.16,z+o*w+.16,YEL)); }); [[-2.6,13.6],[4.4,13.8]].forEach(([x,z])=>[-1.5,1.5].forEach(o=>bb(L,x+o-.09,x+o+.09,.26,2.86,z-1.26,z+1.26,[150,46,36]))); [-1.4,1.4].forEach(o=>bb(L,10.94,13.42,.26,2.86,5.2+o-.09,5.2+o+.09,[150,46,36])); mesh(L); }
  { const L=[]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,YEL); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,[52,58,62]); [-.7,.7].forEach(o=>bb(L,1.55,1.68,1.5,1.85,o-.2,o+.2,[255,240,200])); L.push([bg([-1.8,2.4,.6],[-1.8,3.5,.6],.09,.09,6),[60,66,70]]); bb(L,-.4,0,4.15,4.4,-.2,.2,[240,130,40]); bb(L,-1.0,.6,2.1,3.9,-.95,.95,[70,112,124]); bb(L,-1.2,.8,3.9,4.15,-1.1,1.1,YEL); wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),YEL],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[90,88,84]); log(L,[4.9,1.3,-2.2],[4.9,1.3,2.2],.62); place(L,15.0,2.4,PI/2); } tufts([[-15.4,11.6],[9.8,7.6],[13.6,-3],[1,12]]);
},

// ---------- 1: slabs poured, first portal columns, silo ring footing, steel and sheets delivered ----------
build1(H){
  const C=CN(H), K=kit(H), {m,block,bb,mesh,shade,pick,PRIMER,YEL,CONC,siteboard,tufts}=H;
  SNAGS(H,'b1');
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab);
  // plinth panels started on the lit corner
  { const L=[]; for(let i=0;i<4;i++) bb(L,HX0+.05+i*2.31,HX0+(i+1)*2.31-.05,.5,i<3?2.2:1.4,HZ1-.32,HZ1,shade(pick(C.GREYBRICK),.2)); for(let i=0;i<5;i++) bb(L,HX1-.32,HX1,.5,i<2?2.2:1.2,HZ0+.05+i*2.31+12,HZ0+(i+1)*2.31-.05+12,shade(pick(C.GREYBRICK),.2)); mesh(L,m.any); }
  const L=[]; K.frames(L,2.9,{roof:0}); CCZ.forEach((z,i)=>K.ccol(L,z,i<2?3.0:0)); K.ring(L,0); K.ring(L,1,{part:.45}); K.ladder(L,2.2); mesh(L,m.any); K.siloCore(4.4);
  // delivered: primer rafters, roof sheet bundles, plinth panels on bearers, conveyor rail sections
  const D=[]; K.beams(D,-8,8.6,7,9.5); K.beams(D,-8,-9.6,5,7.2); K.sheets(D,4.6,3.2,4.6,6); K.sheets(D,4.6,-6.4,4.6,5); K.sheets(D,-4.2,-1.2,5.2,4,CONC,2.3);
  [[12.6,3.6],[12.6,6.0]].forEach(([x,z])=>{ bb(D,x-3,x+3,0,.25,z-.5,z+.5,[70,80,88]); [-.6,.6].forEach(o=>bb(D,x-3,x+3,.25,.6,z+o-.12,z+o+.12,YEL)); }); mesh(D,m.any);
  tilepack(H,C,C.JADE_TILE,[[-12.6,5.4],[-12.6,2.8],[4.4,-1.4]],.5); redposts(H,C,-7.6,3.6,.5,7); siteboard(CX1+1.9,-1.6); tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- 2: every portal frame up, canopy columns, silo half way, first sheets, scaffold on the gable ----------
build2(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0], WB={tw:.75,th:2.4,cols:BOARD,mt:H.m.any}, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...WB,...o});
  const K=kit(H), {m,face,block,bb,mesh,scaffold,siteboard,CONC,PRIMER,YEL,shade,pick,tufts}=H;
  TREES(H.tree);
  K.hallBase(); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab);
  const L=[]; K.frames(L,E,{roof:0}); C.roofframe(RF.hall);
  // wall rails between the columns and gable posts at the lit end
  [5.6,9.2,E-.3].forEach(y=>{ bb(L,HX0+.1,HX1-.1,y-.2,y,HZ1-.5,HZ1-.25,shade(pick(PRIMER),.2)); bb(L,HX1-.5,HX1-.25,y-.2,y,HZ0,HZ1,shade(pick(PRIMER),.2)); });
  [-11.5,RC,-4.5].forEach(x=>bb(L,x-.18,x+.18,2.2,E,HZ1-.55,HZ1-.2,shade(pick(PRIMER),.2)));
  CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,shade(pick(PRIMER),.2)); }); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,CZ1,shade(pick(PRIMER),.2)); canopyframe(H,C,CZ0-.6,CZ1+.6);
  K.bed(L); for(let r=0;r<3;r++) K.ring(L,r); K.ring(L,3,{part:.35}); K.ladder(L,8); K.conv(L,0,.55,{rails:0}); mesh(L,m.any); K.siloCore(8.9); K.siloCap(8.0,PRIMER);
  // first sheets: plinth panels done, lower rows of cladding on the lit faces
  skin(face('z',HZ1-.1),HX0+.2,HX1-.2,2.25,5.6,{holes:[[-11.4,-4.6,0,7.0]]}); skin(face('z',HZ1-.1),HX0+.2,-9.4,5.6,9.0,{});
  C.wall(face('z',HZ1),HX0,HX1,.05,2.2,'greybrick',{holes:[[-11.4,-4.6,0,7]]}); tilepack(H,C,C.JADE_TILE,[[12.8,-6.8],[12.8,-9.4]]);
  scaffold(face('z',HZ1),-9.2,-1.4,10.6); siteboard(CX1+1.9,-1.6);
  const D=[]; K.sheets(D,4.6,3.6,4.6,6); K.beams(D,12.6,4.8,4,6,1); mesh(D,m.any); tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- 3: hall closed in, lit roof slope half sheeted, canopy half roofed, silo up without its cyclone ----------
build3(H){
  const C=CN(H), RF=roofs(C), RD=C.RED[0], WB={tw:.75,th:2.4,cols:BOARD,mt:H.m.any}, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...WB,...o});
  const K=kit(H), {m,face,block,bb,mesh,glaze,posts,scaffold,siteboard,extrude,root,roof,ridge,trim,CONC,PRIMER,STEEL,YEL,shade,pick,tufts}=H;
  TREES(H.tree);
  K.hallBase(); block(HX0+.1,HX1-.1,HZ0+.1,HZ1-.1,2.2,E,m.slab);
  // roof: the far half tiled, then boards, the near end still bare rafters
  let L0;
  C.roofframe({...RF.hall,part:.6}); bb(L0=[],HX0,HX1,E-.1,E+.1,HZ0,HZ1,[60,58,54]); mesh(L0); const L=[];
  C.wall(face('z',HZ1),HX0,HX1,.05,2.2,'greybrick',{holes:[[-11.4,-4.6,0,7]]}); C.wall(face('x',HX1),HZ0,HZ1,.05,2.2,'greybrick');
  // walls: sheets on, glazing half in, door openings still black
  const Z=face('z',HZ1); skin(face('z',HZ1-.1),HX0+.2,HX1-.2,2.25,E-.3,{holes:[[-14.4,-1.6,8.5,11.8],[-11.4,-4.6,0,7.0]]});
  skin(face('x',HX1-.1),HZ0+.2,HZ1-.2,2.25,E-.2,{}); Z.bx(-14.4,-1.6,8.5,11.8,-.1,.05,m.black); redband(H,C,Z,-14.1,-1.9,8.8,11.5,5); Z.bx(-11.4,-4.6,.3,7.0,-.1,.05,m.black); glaze(Z,-14.1,-8.0,8.8,11.5,5,2,{warm:0,fr:0}); { const R=[]; [-14.75,-1.25].forEach(x=>Z.bb(R,x-.28,x+.28,0,E-.5,.05,.5,shade(RD,.1))); mesh(R); }
  // canopy: frame done, far half roofed, near half rafters only
  CCZ.forEach(z=>{ K.ccol(L,z,9.4); bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,STEEL[0]); }); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,CZ1,STEEL[1]); block(-1,CX1+.4,CZ0,CZ1+.4,0,.3,m.slab); block(-1,-.7,CZ0,CZ1,.3,10,m.inW); skin(face('x',-.75),CZ0,CZ1,.4,9.9,{cols:BOARD.map(c=>c.map(v=>v*1.08))});
  canopy(C,H,CZ0-.6,-3); canopyframe(H,C,-3,CZ1+.6);
  K.bed(L); K.ladder(L,SH); mesh(L,m.any); K.blade(BLADE[0],BLADE[1],BLADE[2],0,0,0);
  // silo shell complete, flat temporary cap, no cyclone or duct yet
  { const S=[]; for(let r=0;r<6;r++) K.ring(S,r); mesh(S,m.any); K.siloCore(SH); K.siloCap(SH,STEEL); }
  { const C=[]; K.conv(C,0,1); mesh(C,m.any); block(-1.3,.2,7.4,11.0,8.0,11.6,m.steel); }
  scaffold(face('z',HZ1),-15.2,-6.2,11.4); siteboard(CX1+1.9,-1.6);
  { const D=[]; K.pile(D,14.0,-7.6,4,.78,5.6); K.sheets(D,12.4,5.0,4.2,4); mesh(D,m.any); } tufts([[-15.4,11.6],[13.6,-3],[1,12]]);
},
// ---------- just hit: roof gone, walls ragged and burnt, canopy down at one end, blade knocked over, silo torn open ----------
destroyed1(H){
  const C=CN(H), RF=roofs(C), BT=C.BURNTILE(C.JADE_TILE).concat(C.JADE_TILE.map(c=>c.map(v=>v*.7))), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:RUIN,...o});
  const K=kit(H), {m,face,bb,mesh,rubble,scorch,trim,block,BURNT,shade,pick,tufts}=H, flip=K.flip;
  SNAGS(H,'d1'); scorch(HX0,CX1+1,HZ0,HZ1+2); scorch(SX-3,SX+3,SZ-2.6,SZ+3);
  block(HX0,HX1,HZ0,HZ1,0,.3,m.slab); K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4);
  // ragged walls, the lit gable corner still tall with a scrap of team band
  broken(face('z',HZ1),HX0,HX1,s=>s<-11?10.8-(s+15)*.4:s<-8?6.4:s<-4?2.6+Math.abs(s+6):5.2); broken(face('x',HX1),HZ0,HZ1,s=>s>4?6.2:s>-7?2.2+Math.abs(Math.sin(s))*1.6:5.4);
  broken(flip(face('x',HX0)),HZ0,HZ1,s=>s<-6?11.6:8.4-Math.abs(s)*.25); broken(flip(face('z',HZ0)),HX0,HX1,s=>Math.max(4,E+RI*(1-Math.abs(s-RC)/7)-1.5-(s>-5?5:0)));
  trim(face('z',HZ1),HX0+.2,-12.4,6.4,.4);
  const L=[]; K.frames(L,9.4,{roof:0,cols:[[84,70,62],[70,60,54]],only:[0,1]}); K.frames(L,7.2,{roof:0,cols:[[84,70,62],[70,60,54]],only:[2,4]});
  { const F=face('z',FRZ[3]-.2); F.bar(L,[HX0+.3,8.6],[-6.5,3.2],.45,.4,[70,60,54]); F.bar(L,[HX0+.3,.4],[HX0+.3,8.8],.45,.4,[80,66,58]); }
  // canopy: two frames stand, the near end has dropped and its sheets lie on the saw line
  CCZ.forEach((z,i)=>{ i<2?K.ccol(L,z,9.4,[70,64,58]):K.ccol(L,z,i===2?4.2:2.6,[70,64,58]); }); [CCZ[0],CCZ[1]].forEach(z=>bb(L,-1,CX1,9.5,10.0,z-.2,z+.2,[62,58,54])); bb(L,CX1-.75,CX1-.05,9.2,9.8,CZ0,-5.2,[62,58,54]);
  L.push([H.bg([CX1-.4,4.2,CCZ[2]],[CX1+.6,.6,CCZ[2]+2.2],.32,.32,4),[66,60,56]]);
  K.plane(L,[-1.2,E-.2,CZ0-.4],[0,0,5.4],[CX1+1.8,-3.0,0],1.1,1.2,BT,{skip:.3,jit:.12}); K.plane(L,[-.6,6.4,1.0],[0,0,6.6],[CX1+.6,-5.6,0],1.1,1.2,BT,{skip:.18,jit:.2});
  K.bed(L,{burnt:1}); K.conv(L,0,.48,{cols:[[86,72,48],[62,56,48]],logs:0}); { const a=K.cvp(.48,-.4),b=[-.6,2.6,9.0]; [-1.1,1.1].forEach(o=>L.push([H.bg([a[0],.5,9.2+o],[b[0],b[1],9.0+o*.8],.24,.24,4),[80,68,50]])); for(let i=0;i<7;i++){ const t=i/6; L.push([H.bg([a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,8.0],[a[0]+(b[0]-a[0])*t,.55+(b[1]-.5)*t,10.2],.14,.14,5),[44,42,40]]); } }
  C.brokenroof({...RF.hall,y:8.6,h:4.0,sag:1.4,keep:.5,drop:8.6}); C.tilefall(HX0+.6,CX1+1,HZ0+.6,HZ1+1.4,120,C.JADE_TILE,1.2);
  // silo torn open half way, its cyclone thrown down beside it
  for(let r=0;r<3;r++) K.ring(L,r,{cols:BURNT}); K.ring(L,3,{cols:BURNT,rag:1}); K.ring(L,4,{cols:BURNT,rag:1,part:.4}); K.ladder(L,7.5,[34,32,30]);
  K.pile(L,14.0,-7.6,5,.78,5.6,1); K.pile(L,-9.8,13.5,2,.74,6.8,1); K.pile(L,11.6,13.4,2,.7,5.2,1); K.scatter(L,[[12.6,-1.8,.4],[9.2,9.6,-.6],[-6.2,12.4,.3],[15.6,-2.6,1.2]],1);
  mesh(L,m.any); K.siloCore(9.6); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); K.blade(BLADE[0]+.3,3.0,BLADE[2],.15,0,-.3,{burnt:1,miss:.25}); K.loader(1);
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,4.2,180,{ember:.1}); rubble(-.8,CX1,CZ0+.4,-3.6,2.0,50,{ember:.08}); tufts([[-15.4,11.6],[1,12]]);
},
// ---------- burnt out: low heap, the saw blade on top of it, silo stump and charred logs ----------
destroyed2(H){
  const C=CN(H), RF=roofs(C), BT=C.BURNTILE(C.JADE_TILE).concat(C.JADE_TILE.map(c=>c.map(v=>v*.7))), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:RUIN,...o});
  const K=kit(H), {m,face,bb,mesh,rubble,scorch,block,BURNT,tufts}=H, flip=K.flip;
  SNAGS(H,'d2'); scorch(HX0-.5,CX1+1.5,HZ0-.5,HZ1+2.5); scorch(SX-3.2,SX+3.2,SZ-2.6,SZ+3.2);
  K.burntSlab(-1,CX1+.4,CZ0,CZ1+.4); heap(H,-.6,CX1,-2,CZ1,1.0,60);
  broken(face('z',HZ1),HX0,HX1,s=>1.6+Math.sin(s*1.7)*.6); broken(face('x',HX1),HZ0,HZ1,s=>1.3+Math.cos(s)*.5); broken(flip(face('x',HX0)),HZ0,HZ1,s=>2.2); broken(flip(face('z',HZ0)),HX0,HX1,s=>2.4-(s>-6?.9:0));
  const L=[]; CCZ.forEach((z,i)=>K.ccol(L,z,[2.2,1.4,.9,1.6][i],[62,58,54])); K.plane(L,[.4,1.6,-11.4],[0,0,8.6],[CX1-.6,-1.1,0],1.1,1.2,BT,{skip:.4,jit:.25}); K.bed(L,{burnt:1,rollers:0});
  K.ring(L,0,{cols:BURNT,rag:1}); K.pile(L,14.0,-7.6,3,.78,5.6,1); K.pile(L,-9.8,13.5,2,.74,6.8,1); K.scatter(L,[[12.0,-1.0,.5],[9.8,10.4,-.4],[-4.6,13.2,.2],[16.0,-2.6,1.3],[11.4,12.8,.9],[6.4,9.4,-.2]],1);
  [-1.1,1.1].forEach(o=>L.push([H.bg([14.6,.3,9.2+o],[4.0,.5,9.4+o*.7],.22,.22,4),[80,68,50]])); mesh(L,m.any); K.siloCore(2.0);
  heap(H,HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,3.4,240,{ember:.05}); heap(H,SX-2.6,SX+2.6,SZ-2.4,SZ+2.4,1.6,40);
  C.brokenroof({...RF.hall,x0:-12.4,x1:-6.4,z0:-5,z1:3,y:1.8,h:2.0,sag:1.0,keep:.6,drop:1.8}); C.tilefall(HX0+.6,CX1,HZ0+.6,HZ1+1,140,C.JADE_TILE,1.6);
  K.blade(7.4,2.05,-8.2,.1,0,.62,{burnt:1,miss:.3}); K.cyclone(8.6,1.3,-16.2,PI/2.2,1); tufts([[-15.4,11.6],[1,12],[13.6,-3]]);
}

}); }
