// Iranian drone facility (ir-droneBase), 4 × 4 tiles: the same plan as `droneBase`. Kept: the hangar open on a lit apron with a drone inside, the control
// station with its radomes and dish, the lattice mast with the turning radar head, the rail launcher and its animation (`radar`, `shuttle`, `uav`).
// Iranian: the hangar is a tunnel. A pointed vault of sand concrete with turquoise ribs runs into a rocky hill with a wind tower as its air shaft, and
// opens in a tall tiled portal with the board پهپاد (drone). Off-white delta drones (cropped delta, wingtip fins, rear propeller) lie on slanted launch
// racks on the apron, one more on the rail. The control station is sand concrete with rows of deep pointed bays, tile friezes and merlons.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-18, HX1=4, HZ0=-17, HZ1=-3, HE=5.4, HR=8.4;           // tunnel hangar: plan, springing and rise of the vault (ridge along x)
const DZ0=-15.2, DZ1=-4.8, DH=9.0, BD=6;                               // hangar door in the +X end
const GX0=-18, GX1=-3, GZ0=1, GZ1=15.5, GF=4.4, GN=3;             // ground control station: plan, floor height, floors
const AX0=HX1, AX1=19, AZ0=-16.6, AZ1=-3.4;                       // apron in front of the hangar door
const RKX=10.9, RKZ=[-13.5,-6.5], RKT=.3, DL=9.4, DS=7.2;         // launch racks: middle, centre lines, tilt; length and span of the drones on them
const MX=1.2, MZ=11.6, MH=33, MW=.9;                              // comms mast: foot, height, half width at the foot
const LX0=6.8, LX1=15.8, LZ=7.2, LY0=1.9, LY1=4.6;                // launcher rail: low end, high end, line, heights

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RDM=[[240,232,210],[230,220,196],[246,240,222]];
const SOOT=[[84,78,72],[70,66,62],[96,90,84],[62,58,55]];
const flip=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
const RW=[238,226,196], GATE=[34,150,138], MIR=[206,186,146], ACC=[230,170,52], OFFW=[[240,234,216],[230,223,203],[246,241,226]], ROCK=[[176,136,96],[156,118,82],[194,154,110],[140,106,76],[168,142,112],[204,166,122]];   // pale concrete, shutter, mast steel, ochre trim, drones, rock
let FACE;
const HC=(HZ0+HZ1)/2, VX0=-4.4, VLT={x0:VX0,x1:HX1,z0:HZ0+.6,z1:HZ1-.6}, RF={kind:'vault',...VLT,y:HE,h:HR,ax:'x',n:1}, POR={w:14.8,h:18.2,aw:10.6,ah:10.2,d:1.7};   // concrete vault in front of the hill, tiled mouth
const AIR=[-12.6,-10.4,24.5,2.9];                                // wind tower over the tunnel: x, z, height, width
const nz2=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };
const RFG={kind:'flat',x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GF*GN,over:.4,p:.85,merlons:{w:1.5,h:1.1}};
const NB=5;                                                     // loggias along each front
const ry=x=>LY0+(LY1-LY0)*(x-LX0)/(LX1-LX0), PITCH=Math.atan2(LY1-LY0,LX1-LX0);

const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,block,lattice,CONC,YEL,THREE,PI}=H, C=IR(H), WHITEP=C.WHITEB; RFG.cols=C.CONCS; RFG.merlons.cols=C.CONCS; FACE=face;
  // delta drone, nose to +X, l long and w across: blended body, cropped delta wing in plates, fins on the wingtips, propeller at the back
  const delta=(L,x,y,z,l,w,{burnt=0}={})=>{ const c=()=>burnt?shade(pick(SOOT),.16):shade(pick(OFFW),.06),dk=burnt?[40,38,36]:[60,62,60],r=l*.062,slab=(P,t0,t1)=>{ const p=[],T=P.map(([a,b],i)=>[x+a,y+(i===0||i===3?t0:t1),z+b]),B=P.map(([a,b],i)=>[x+a,y-(i===0||i===3?t0:t1),z+b]); quad(p,...T,[0,1,0]); quad(p,...B,[0,-1,0]); const cx=P.reduce((q,v)=>q+v[0],0)/4,cz=P.reduce((q,v)=>q+v[1],0)/4; for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,T[i],T[j],B[j],B[i],[(P[i][0]+P[j][0])/2-cx,0,(P[i][1]+P[j][1])/2-cz]); } L.push([geo(THREE,p),c()]); };
    const n=4,lead=t=>l*(.30-.62*t),trail=t=>-l*(.40+.06*t),hinge=t=>trail(t)+l*.075; [-1,1].forEach(s=>{ for(let i=0;i<n;i++){ if(burnt&&s>0&&i>1) continue; const t0=i/n,t1=(i+1)/n-.012,z0=s*(r*.5+(w/2-r*.5)*t0),z1=s*(r*.5+(w/2-r*.5)*t1),h=t=>l*(.026-.012*t); const m0=(lead(t0)+hinge(t0))/2,m1=(lead(t1)+hinge(t1))/2; slab([[lead(t0),z0],[lead(t1),z1],[m1+.03,z1],[m0+.03,z0]].map(q=>q),h(t0)*.55,h(t1)*.55); slab([[m0,z0],[m1,z1],[hinge(t1)+.04,z1],[hinge(t0)+.04,z0]],h(t0),h(t1)); slab([[hinge(t0),z0],[hinge(t1),z1],[trail(t1),z1],[trail(t0),z0]],h(t0)*.6,h(t1)*.6); }
      if(!burnt||s<0){ const zt=s*(w/2+.04); for(let k=0;k<2;k++){ const p=[],y0=y-l*.055+k*l*.085,y1=y0+l*.083,X0=trail(1)-.02-l*.0,X1=lead(1)+l*.035-k*l*.03,X2=X1-l*.03; [-.05,.05].forEach(o=>quad(p,[x+X0,y0,z+zt+o*l*.12],[x+X1,y0,z+zt+o*l*.12],[x+X2,y1,z+zt+o*l*.12],[x+X0-l*.02,y1,z+zt+o*l*.12],[0,0,o])); quad(p,[x+X0-l*.02,y1,z+zt-.006*l],[x+X2,y1,z+zt-.006*l],[x+X2,y1,z+zt+.006*l],[x+X0-l*.02,y1,z+zt+.006*l],[0,1,0]); quad(p,[x+X1,y0,z+zt-.006*l],[x+X2,y1,z+zt-.006*l],[x+X2,y1,z+zt+.006*l],[x+X1,y0,z+zt+.006*l],[1,.2,0]); L.push([geo(THREE,p),k&&!burnt?ACC:c()]); } } });
    [[.36,.62,.2,.94],[.2,.94,-.02,1.06],[-.02,1.06,-.24,1.0],[-.24,1.0,-.42,.8]].forEach(([a,ra,b,rb])=>L.push([bg([x+a*l,y+r*.22,z],[x+b*l+.02,y+r*.22,z],r*ra,r*rb,12),c()])); L.push([at(new THREE.SphereGeometry(r*.62,12,8).scale(2.1,1,1),x+l*.36,y+r*.2,z),burnt?dk:c()]); L.push([at(cy(r*.55,r*.7,l*.06,10),x-l*.45,y+r*.25,z,0,0,PI/2),dk]);
    if(!burnt){ L.push([at(cy(r*.2,r*.2,l*.05,8),x-l*.49,y+r*.25,z,0,0,PI/2),dk]); for(let k=0;k<2;k++) L.push([at(GEO(.06,l*.2,l*.026),x-l*.5,y+r*.25,z,k*PI/2+.5,0,0),[44,42,38]]); } };
  const small=(L,x,y,z)=>delta(L,x+1.5,y+.85,z,6.6,5.4);
  // slanted launch rack: skid, two rails on legs, the drone on top along them
  const rack=(z,{drone=1,burnt=0}={})=>{ const L=[],F=burnt?[60,54,46]:[150,112,66],F2=burnt?[52,48,42]:[176,136,84],n0=4.1,yb=1.55,p=(u,v)=>[RKX+u*Math.cos(RKT)-v*Math.sin(RKT),yb+.6+u*Math.sin(RKT)+v*Math.cos(RKT)]; bb(L,RKX-4.0,RKX+4.2,.3,.62,z-1.5,z-1.15,F); bb(L,RKX-4.0,RKX+4.2,.3,.62,z+1.15,z+1.5,F); for(let i=0;i<4;i++) bb(L,RKX-3.8+i*2.55,RKX-3.4+i*2.55,.3,.6,z-1.5,z+1.5,F2);
    [-1,1].forEach(s=>{ const a=p(-n0,-.5),b=p(n0,-.5); L.push([bg([a[0],a[1],z+s*.8],[b[0],b[1],z+s*.8],.2,.2,4),burnt?F:C.TURQ[1]]); [[-3.3],[0],[3.4]].forEach(([u])=>{ const q=p(u,-.55); L.push([bg([q[0],.6,z+s*1.3],[q[0],q[1],z+s*.8],.13,.13,4),F]); }); const c0=p(-.2,-.6),c1=p(3.4,-.6); L.push([bg([c0[0],.6,z+s*1.3],[c1[0],c1[1],z+s*.8],.09,.09,4),F2]); }); [-3.2,-.4,2.6].forEach(u=>{ const q=p(u,-.42); L.push([bg([q[0],q[1],z-.9],[q[0],q[1],z+.9],.14,.14,4),F2]); L.push([at(GEO(.4,.5,.5),q[0]-.05,q[1]+.25,z,0,0,RKT),F2]); }); mesh(L);
    if(drone) C.lay(()=>{ const D=[]; delta(D,0,0,0,DL,DS,{burnt}); mesh(D); },[p(.1,.42)[0],p(.1,.42)[1],z],[burnt?.12:0,0,RKT]); };
  // the hill over the tunnel: facets of rock on a height field. top = height, dip = how far it has caved in, x1 = where it stops
  const hill=(top=15.2,{x1=VX0+1.6,dip=0,cols=ROCK,burnt=0}={})=>{ const nx=12,nz=9,x0=HX0-.4,z0=HZ0-.3,z1=HZ1+.3,p=[],L=[],h=(i,j)=>{ const v=2*j/nz-1,u=i/nx; if(j===0||j===nz||i===0) return 0; const e=Math.min(1,Math.pow(u*4.2,.5)); return Math.max(.3,top*Math.pow(1-Math.pow(Math.abs(v),3.4),.7)*(.42+.58*e)*(.86+.2*nz2(i,j))-dip*Math.exp(-(((u-.52)*3.4)**2+(v*1.5)**2))*top); },P=(i,j)=>{ const s=j>0&&j<nz&&i<nx?1:0; return [x0+(x1-x0)*i/nx+s*(nz2(i*3,j)-.5)*.9,h(i,j),z0+(z1-z0)*j/nz+(j>0&&j<nz?(nz2(i,j*5)-.5)*.8:0)]; }; const q=burnt?C.soot(cols):cols; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1),r=[-.2,1,(j+.5)/nz*2-1]; [[a,b,c],[a,c,d]].forEach(t=>{ const g=[]; tri(g,...t,r); L.push([geo(THREE,g),shade(pick(q),.16)]); }); }
    for(let j=0;j<nz;j++){ const g=[],a=P(nx,j),d=P(nx,j+1); quad(g,[a[0],0,a[2]],[d[0],0,d[2]],d,a,[1,0,0]); L.push([geo(THREE,g),shade(pick(q),.16)]); }
    for(let k=0;k<26;k++){ const i=1+Math.floor(nz2(k,3)*(nx-2)),j=k%3?(k%2?nz-1:nz-2):1+Math.floor(nz2(k,9)*(nz-2)),[x,y,z]=P(i,j),s=.8+nz2(k,5)*1.1; L.push([at(new THREE.IcosahedronGeometry(s*.8,0),x,Math.max(s*.35,y-.1),z,k,k*2,k*3),shade(pick(q),.2)]); } mesh(L); };
  // satellite radome: white panelled sphere on a ring base
  const radome=(x,y,z,r,{burnt=0}={})=>{ const L=[],n=14,rows=6,t1=2.25; if(burnt){ for(let j=2;j<rows;j++) for(let i=0;i<n;i++) if((i+j)%3) L.push([at(new THREE.SphereGeometry(r,2,2,i/n*2*PI,2*PI/n*.93,j/rows*t1+.02,t1/rows*.9),x,y+r*.55,z),shade(pick(SOOT),.2)]); mesh(L); return; }
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++) L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.94,j/rows*t1+.015,t1/rows*.93),x,y+r*.55,z),shade(j===rows-2?C.TURQ[i%4]:pick(RDM),.1)]);
    L.push([at(cy(r*.62,r*.7,r*.25,16),x,y+r*.12,z),[176,182,186]],[at(cy(r*.75,r*.75,.12,16),x,y+.06,z),DK]); mesh(L); add(new THREE.SphereGeometry(r*.97,20,12,0,2*PI,0,t1),m.black,x,y+r*.55,z); };
  // lattice comms mast with antennas; head=1 adds the turning radar head (group 'radar')
  const mast=(top,{head=1,cols=[188,194,196],tilt=null}={})=>{ const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]);
    if(tilt){ const [A,B]=tilt, d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]], n=Math.hypot(...d), u=[-d[2]/n,0,d[0]/n]; lattice(L,A,B,u,[0,1,0],MW*.7,cols,.12); mesh(L); return; }
    const w=y=>MW*(1-.45*y/MH); for(let y=.6;y<top;y+=4){ const y1=Math.min(top,y+4); lattice(L,[MX,y,MZ],[MX,y1,MZ],[1,0,0],[0,0,1],w(y),(y/4|0)%3===1?C.TURQ[1]:MIR,.15); }
    [9,17,25].forEach(y=>{ if(y>top-1) return; bb(L,MX-w(y)-.6,MX+w(y)+.6,y-.1,y+.05,MZ-w(y)-.6,MZ+w(y)+.6,[120,126,130]); [[1,0],[-1,0],[0,1]].forEach(([a,b])=>L.push([at(cy(.32,.32,1.6,8),MX+a*(w(y)+.4),y+1.0,MZ+b*(w(y)+.4)),[226,228,222]])); });
    if(top>20) [[.8,-.8],[-.8,.8]].forEach(([a,b])=>L.push([bg([MX+a*w(21),21,MZ+b*w(21)],[MX+a*2.2,22.2,MZ+b*2.2],.06,.06,4),[60,66,70]],[at(cy(.75,.75,.25,12),MX+a*2.2,22.2,MZ+b*2.2,PI/2,PI/4,0),[226,228,222]]));
    mesh(L); if(top>=MH&&head){ const g=group(MX,MH,MZ); g.name='radar'; const R=[]; R.push([at(cy(.55,.65,.8,12),0,.4,0),[96,100,102]]); for(let i=0;i<10;i++) R.push([at(GEO(.42,.7,.16),0,1.35,-2.6+i*.58),shade([226,228,222],.06)]); bb(R,-.12,.12,1.0,1.7,-2.9,2.9,[150,156,158]); add(H.merge(R),m.any,0,0,0,g);
      add(cy(MW*.6,MW*.6,.6,8),m.team,MX,MH-1.8,MZ); add(new THREE.SphereGeometry(.2,8,6),m.lamp,MX,MH-.1,MZ+.4); } };
  // rail launcher on its trailer: inclined box rail, legs, compressor, yellow shuttle
  const launcher=({burnt=0,shuttle=1}={})=>{ const L=[],F=burnt?[56,54,52]:[150,132,92],Rl=burnt?[64,62,60]:[176,182,186],len=(LX1-LX0)/Math.cos(PITCH);
    bb(L,LX0-1.0,LX0+4.4,.7,1.1,LZ-1.25,LZ+1.25,F); [LX0-.2,LX0+3.4].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.55,.55,.42,12),x,.55,LZ+s*1.35,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.26,.26,.48,10),x,.55,LZ+s*1.35,PI/2),[120,118,110]]); }));
    bb(L,LX0-.9,LX0+1.6,1.1,2.4,LZ-1.1,LZ+1.1,burnt?F:[170,150,108]); bb(L,LX0-.95,LX0+1.65,2.4,2.55,LZ-1.15,LZ+1.15,DK);
    const g=GEO(len,.55,.9); g.rotateZ(PITCH); g.translate((LX0+LX1)/2,(LY0+LY1)/2-.3,LZ); L.push([g,Rl]); [-.3,.3].forEach(o=>{ const t=GEO(len,.1,.1); t.rotateZ(PITCH); t.translate((LX0+LX1)/2,(LY0+LY1)/2+.03,LZ+o); L.push([t,[60,64,66]]); });
    [LX0+5.6,LX1-1.0].forEach(x=>[-1,1].forEach(s=>L.push([bg([x,0,LZ+s*1.1],[x,ry(x)-.55,LZ+s*.3],.08,.08,4),F])));
    if(!burnt) [LX1-.3].forEach(x=>{ bb(L,x-.3,x+.4,ry(x)-.5,ry(x)+.4,LZ-.6,LZ+.6,[222,160,38]); });
    mesh(L); if(!shuttle) return;
    // shuttle and the drone it throws, at the low end of the rail; the anim moves them along it
    const sg=group(0,0,0); sg.name='shuttle'; const S=[]; const x=LX0+1.0; S.push([at(GEO(1.2,.4,1.0),x,ry(x)+.18,LZ,0,0,PITCH),[222,160,38]]); add(H.merge(S),m.any,0,0,0,sg);
    const ug=group(0,0,0); ug.name='uav'; const U=[]; small(U,x+.2,ry(x)+.75,LZ); add(H.merge(U),m.any,0,0,0,ug); };
  // the tiled mouth of the tunnel, the concrete vault behind it and its low side walls
  const portal=(o={})=>C.iwan(face('x',HX1),HC,POR.w,POR.h,{d:POR.d,bk:1,yb:1.5,b:1.35,aw:POR.aw,ah:POR.ah,open:1,kind:'conc',...o});
  const tunnel=(o={})=>{ C.wall(face('z',VLT.z1),VX0,HX1,.02,HE,'conc',{}); C.wall(flip(face('z',VLT.z0)),VX0,HX1,.02,HE,'conc',{}); C.barrel(VLT.x0,VLT.x1,VLT.z0,VLT.z1,HE,{ax:'x',h:HR,kind:'conc',pattern:'ribs',ends:0,...o}); };
  const airshaft=(part='done')=>C.badgir(AIR[0],AIR[1],AIR[2],{w:AIR[3],kind:'mud',band:0,part,y0:part==='broken'?4:8});
  // yellow and black jambs either side of the opening
  const jambs=()=>{ const F=face('x',HX1+POR.d); [[HC-POR.aw/2-.85,HC-POR.aw/2-.05],[HC+POR.aw/2+.05,HC+POR.aw/2+.85]].forEach(([a,b])=>H.hazard(F,a,b,0,4.6,-.05,.4,1)); };
  // control station front: sand concrete on a foot of big blocks, rows of deep pointed bays floor over floor
  const front=(F,a,b,{upto=GN,glass=1,door=null,raw=0}={})=>{ const D=door===null?[]:[[door,.02]],dh=C.archholes(D,2.3,3.7),W0=C.spread(a+.6,b-.6,4).filter(s=>door===null||Math.abs(s-door)>2).map(s=>[s,1.25]),o=raw?{cols:C.RAW}:{}; C.archwins(F,W0,1.7,2.7,raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.3}); if(D.length) C.archwins(F,D,2.3,3.7,{fill:'dark',sill:0}); const hs=[...dh,...C.archholes(W0,1.7,2.7)]; C.wall(F,a,b,.02,1.0,'base',{k:.75,holes:hs}); C.wall(F,a,b,1.0,GF,raw?'buff':'conc',{...o,holes:hs}); if(upto<2) return; C.eggcrate(F,a,b,GF,upto*GF-1.5,{nx:6,ny:upto-1,d:.75,t:.5,cols:C.TRAV,glass,warm:.24,sill:.1}); C.wall(F,a,b,upto*GF-1.5,upto*GF,'conc',{}); C.frieze(F,a,b,upto*GF-.75,{h:1.0,d:.35}); { const L=[]; for(let y=GF;y<upto*GF-1.6;y+=1.4) [a,b].forEach((s,i)=>F.bb(L,i?s-.1:s-.1,i?s+.75:s+.4,y+.02,Math.min(upto*GF-1.5,y+1.4)-.02,0,.75,shade(pick(C.CONCS),.08))); mesh(L); } };
  // far sides: plain sand concrete
  const plain=(F,a,b)=>C.wall(F,a,b,.02,GF*GN,'conc',{k:1.2});
  return {C,portal,tunnel,airshaft,hill,rack,delta,jambs,front,plain,small,radome,mast,launcher};
}

registerBuilding({ id:'ir-droneBase', name:'Iranian Drone Facility', role:'Builds and launches drones · 4 × 4 tiles', dist:106, ty:12, seed:385,
// in the game the radar head on the mast turns, and the rail launcher throws a small drone: the shuttle accelerates up
// the rail, the drone flies off the end and climbs away, the empty shuttle runs back, a fresh drone sits on it again
anim:{ frames:16, fps:6, run(root,t){ const r=root.getObjectByName('radar'); if(r) r.rotation.y=2*Math.PI*t;
  const sg=root.getObjectByName('shuttle'), u=root.getObjectByName('uav'); if(!sg||!u) return;
  const run=LX1-1.6-(LX0+1.0), T1=6/16, T2=12/16; let k=0, fly=-1;
  if(t<T1) k=(t/T1)**2; else if(t<T2){ const q=(t-T1)/(T2-T1); k=(1+Math.cos(Math.PI*q))/2; fly=t-T1; } else k=0;
  const dx=run*k, dy=dx*Math.tan(PITCH); sg.position.set(dx,dy,0);
  if(fly<0) { u.position.set(dx,dy,0); u.visible=true; } else { const d=fly*16*16/16; u.position.set(run+d*4.2,run*Math.tan(PITCH)+d*1.6,0); u.visible=fly<1.5/16; } } },

build(H){
  const {skin,CONC,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,gable,roof,pdoor,pipe,drum,tufts,dishAt,YEL,RED,BLU,HZ}=H;
  const K=kit(H), C=K.C, lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- maintenance hangar: clad walls on a concrete plinth, low gable roof, open door on the sunny end ----------
  { const c=HC, xi=HX1-BD; K.hill(); K.airshaft(); K.tunnel(); K.portal({merlons:1,team:1}); K.jambs();
    block(VX0,xi,VLT.z0+.05,VLT.z1-.05,0,HE,m.black); block(xi,HX1-.05,VLT.z0+.05,DZ0,0,HE,m.black); block(xi,HX1-.05,DZ1,VLT.z1-.05,0,HE,m.black);
    // the bay behind the mouth: lit walls, floor, shutter rolled up under the tip of the arch, work lights
    bx(xi,xi+.1,0,7,DZ0-.2,DZ1+.2,m.inS); bx(xi,xi+.1,7,DH+1,HC-3.4,HC+3.4,m.inS); [[xi,HX1-1,7],[HX1-1,HX1+POR.d-.3,DH-1]].forEach(([a,b,h])=>{ bx(a,b,0,h,DZ0-.12,DZ0-.02,m.inC); bx(a,b,0,h,DZ1+.02,DZ1+.12,m.inC); }); bx(xi,HX1+POR.d,0,.3,DZ0,DZ1,m.deck); { const Q=[],F=face('x',HX1-.4); shutter(F,DZ0,DZ1,7.4,DH+1.2,GATE); [[HX1-2.2,7.2],[HX1-4.4,7.2]].forEach(([x,y])=>bb(Q,x-.2,x+.2,y,y+.18,DZ0+1,DZ1-1,LT)); mesh(Q,m.sign); }
    C.hsign(face('x',HX1+POR.d+.1),c,13.4,'پهپاد',{size:2.2,pad:.42});
    // a drone on its stand inside, nose to the mouth
    { const L=[]; K.delta(L,HX1-1.0,2.3,c,7.2,6.0); [-2.2,1.6].forEach(o=>[-.7,.7].forEach(q=>L.push([bg([HX1-1+o,.3,c+q*1.5],[HX1-1+o,2.1,c+q*.4],.09,.09,4),[176,136,84]]))); mesh(L); }
    { const L=[],Q=[],F=face('x',HX1+POR.d); [c-POR.w/2+.7,c+POR.w/2-.7].forEach(z=>lamp(L,Q,F,z,5.6)); mesh(L); mesh(Q,m.sign); } }

  // ---------- apron: concrete pad with taxi line and edge lights, the parked surveillance drone, ground power cart ----------
  { block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); const L=[],Q=[],c=(AZ0+AZ1)/2; for(let i=0;i<6;i++) for(let j=0;j<4;j++) bb(L,AX0+i*(AX1-AX0)/6+.04,AX0+(i+1)*(AX1-AX0)/6-.04,.25,.32,AZ0+j*(AZ1-AZ0)/4+.04,AZ0+(j+1)*(AZ1-AZ0)/4-.04,shade([164,146,116],.12));
    for(let x=AX0+.6;x<AX1-.5;x+=1.6) bb(L,x,x+.9,.32,.35,c-.12,c+.12,YEL); for(let x=AX0+1;x<AX1;x+=3) [AZ0+.3,AZ1-.3].forEach(z=>{ L.push([at(cy(.12,.14,.35,8),x,.42,z),[200,200,196]]); Q.push([at(new THREE.SphereGeometry(.13,8,6),x,.66,z),[110,190,255]]); });
    mesh(L); mesh(Q,m.sign); RKZ.forEach(z=>K.rack(z));
    const P=[]; bb(P,AX1-2.6,AX1-.8,.25,1.5,c-.75,c+.75,[196,150,92]); bb(P,AX1-2.7,AX1-.7,1.5,1.62,c-.85,c+.85,DK);
    drum(P,AX0+3.0,AZ0+.6,C.TURQ[1]); drum(P,AX0+4.2,AZ0+.6,RED); mesh(P); }

  // ---------- ground control station: two storeys, dark glazing, radomes and a dish on the roof ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), H2=GF*GN, BX=flip(face('x',GX0)), BZ=flip(face('z',GZ0));
    block(GX0,GX1,GZ0,GZ1,0,H2,m.black); const dz=GZ0+2.4;
    K.front(FX,GZ0,GZ1,{door:dz}); K.front(FZ,GX0,GX1); K.plain(BX,GZ0,GZ1); K.plain(BZ,GX0,GX1); C.doors(FX,dz,1.5,2.7);
    const ry=C.seamroof(RFG).top;
    K.radome(-14.6,ry,4.6,2.5); K.radome(-14.6,ry,11.4,2.1); K.radome(-8.6,ry,12.6,1.8); dishAt(-9.6,ry+.4,5.0,2.3,PI*.25,.7); { const D=[]; bb(D,-10.8,-8.4,ry,ry+.4,3.8,6.2,C.BETON[1]); mesh(D); }
    C.evapcoolers(-5.2,8.6,ry,{n:3,k:1.45}); C.watertanks(-11.2,8.4,ry,{n:1,k:1.25});
    // cable trays from the GCS to the mast and the hangar
    const TR=[]; TR.push([bg([GX1,H2-1.4,MZ],[MX-.8,H2-1.4,MZ],.14,.14,4),[96,100,102]]); [GX1+1.2,MX-1.4].forEach(x=>TR.push([bg([x,0,MZ],[x,H2-1.4,MZ],.08,.08,4),[150,156,158]])); mesh(TR); }

  // ---------- comms mast with the radar head, launcher on the apron ----------
  K.mast(MH); K.launcher(); { const a=LX0-.8,b=LX1-1.2,z=LZ-3.2; block(a+.05,b-.05,z-.45,z+.45,0,1.4,m.slab); C.wall(face('z',z+.5),a,b,.02,1.5,'mud',{k:.8}); C.wall(face('x',b),z-.5,z+.5,.02,1.5,'mud',{k:.8}); C.wall(flip(face('z',z-.5)),a,b,.02,1.5,'mud',{k:.8}); C.merlons({x0:a,x1:b,z0:z-.5,z1:z+.5},1.45,{w:1.1,h:.8,d:.35,cols:C.MUD}); }
  { const L=[]; bb(L,LX0-1.4,LX1+.6,0,.2,LZ-2.0,LZ+2.0,[160,158,152]); for(let x=LX0-1.2;x<LX1+.4;x+=1.0) bb(L,x,x+.5,.2,.23,LZ+1.7,LZ+1.9,(x*2|0)%2?[30,30,30]:[222,170,40]); mesh(L);
    const P=[]; for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(P,LX0+5.2+j*1.3,LX0+6.3+j*1.3,.2+k*.55,.7+k*.55,LZ-1.9+.1,LZ-1.9+.9,shade([166,148,106],.15)); mesh(P); }
  tufts([[HX0-.6,HZ1+.6],[AX1+.4,AZ0-.4],[GX0-.6,GZ1+.6],[LX1+.6,LZ+2.2],[MX+2,MZ+2.4]]);
},

// 1: slabs, the first wall lift of the tunnel, the foot of the hill, the piers of the portal, mast footing with its first section, bricks and tiles on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,shade,pick,PRIMER,YEL,lattice}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  const K=kit(H), C=K.C; C.wall(face('z',HZ1-.6),VX0,HX1,.05,2.6,'conc',{}); [[HC-POR.w/2,HC-POR.aw/2],[HC+POR.aw/2,HC+POR.w/2]].forEach(([a,b])=>{ block(HX1-1,HX1+POR.d-.1,a+.05,b-.05,0,3.4,m.black); C.wall(face('x',HX1+POR.d),a,b,.02,3.5,'buff',{cols:C.RAW}); C.wall(face('z',b),HX1-1,HX1+POR.d,.02,3.5,'buff',{cols:C.RAW}); }); K.hill(4.2,{x1:-8}); C.wall(face('z',GZ1),GX0,GX1,.02,1.1,'base',{k:.75}); block(GX0+.1,GX1-.1,GZ1-.6,GZ1-.04,.4,1.05,m.slab); C.cframe({x0:GX0+.3,x1:GX1-.3,z0:GZ0+.3,z1:GZ1-.3},[GF],{y0:.5,upto:.45}); block(VX0,HX1,HZ1-1.1,HZ1-.62,.4,2.6,m.slab);
  const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]); lattice(L,[MX,.6,MZ],[MX,4.6,MZ],[1,0,0],[0,0,1],MW,MIR,.12);
  [-6.6,-3.3,HX1-1.3].forEach(x=>[HZ0+1.2,HZ1-1.6].forEach(z=>bb(L,x-.3,x+.3,.4,3.2,z-.3,z+.3,shade(pick(C.CONCS),.1))));
  for(let k=0;k<6;k++) bb(L,-12,-4,.5+k*.3,.76+k*.3,6,8.2,shade(pick(CONC),.2)); 
  for(let k=0;k<6;k++) bb(L,AX0+3,AX0+9,.25+k*.2,.42+k*.2,-8,-5.6,shade(pick(k>3?C.TURQ:C.RAW),.12)); [[AX1-.4,AZ1+.4],[GX1+.6,GZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  siteboard(GX1+1.4,GZ1-1.6,0);
},

// 2: the vault on its ribs, the hill half heaped, the portal in raw brick, control station framed over its first floor, mast half high
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER}=H, K=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  K.hill(9.5,{x1:-6.4}); K.airshaft('frame'); K.C.wall(face('z',VLT.z1),VX0-1,HX1,.02,HE,'conc',{}); block(VX0-1,HX1-.1,VLT.z1-.6,VLT.z1-.04,.4,HE,m.black); block(VX0-1,HX1-.1,VLT.z0+.1,VLT.z0+.6,.4,HE,m.slab); K.C.roofframe({...RF,x0:VX0-1,part:.35}); K.portal({part:'frame'}); scaffold(face('x',HX1+POR.d),DZ1+.3,HC+POR.w/2+.2,POR.h-4,.3); scaffold(face('x',HX1+POR.d),HC-POR.w/2-.2,DZ0-.3,POR.h-4,.3);
  block(GX0+.5,GX1-.1,GZ0+.5,GZ1-.1,.5,GF-.4,m.black); K.front(face('x',GX1),GZ0,GZ1,{upto:1,glass:0,raw:1}); K.front(face('z',GZ1),GX0,GX1,{upto:1,glass:0,raw:1}); K.C.wall(flip(face('x',GX0)),GZ0,GZ1,.05,GF,'conc'); K.C.cframe({x0:GX0+.3,x1:GX1-.3,z0:GZ0+.3,z1:GZ1-.3},[GF,2*GF,3*GF],{y0:.4,nx:4,nz:4,upto:1});
  K.mast(16,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 3: hangar closed in with half its roof on and no door, GCS clad without radomes, mast at full height without its radar head
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,flat,trim,glaze,gable,roof,mesh,bb,bg,bx,shade,pick,PRIMER}=H, K=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  K.hill(); K.airshaft(); K.tunnel({pattern:0}); K.portal({tiled:.5}); block(VX0,HX1-1,VLT.z0+.1,VLT.z1-.1,0,HE,m.black); scaffold(face('x',HX1+POR.d),DZ1+.3,HC+POR.w/2+.2,POR.h-2,.3); scaffold(face('x',HX1+POR.d),HC-POR.w/2-.2,DZ0-.3,POR.h-2,.3);
  block(GX0,GX1,GZ0,GZ1,0,GF*GN,m.black); K.front(face('x',GX1),GZ0,GZ1,{door:GZ0+2.4,glass:0}); K.front(face('z',GZ1),GX0,GX1,{glass:0}); K.plain(flip(face('x',GX0)),GZ0,GZ1); K.plain(flip(face('z',GZ0)),GX0,GX1); K.C.seamroof({...RFG,merlons:0}); K.C.evapcoolers(-5.2,6.9,GF*GN+.14,{n:1,k:1.45});
  block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); K.mast(MH,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 1: hit hard: the hill caved in over the tunnel, vault broken, one side of the portal down, drones burnt on their racks, radomes split, the mast folded over
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,steelframe,lattice}=H, K=kit(H), C=K.C, HP={cols:C.HEAP}, FX=face('x',GX1), FZ=face('z',GZ1), o={kind:'conc',y0:.4};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); block(AX0,AX1,AZ0,AZ1,0,.25,m.rub);
  K.hill(13.6,{dip:.75,cols:[...ROCK,...C.soot(ROCK)]}); K.airshaft('broken'); C.brokenwall(face('z',VLT.z1),VX0,HX1,s=>HE-.4-Math.abs(Math.sin(s))*1.2,o); C.brokenwall(flip(face('z',VLT.z0)),VX0,HX1,s=>HE,o); C.brokenroof(RF); K.portal({part:'broken'}); C.sherds(HX1+2,AX1-2,HZ0+1,HZ1-1,56,{h:.6,k:1.4});
  rubble(VX0,HX1,HZ0+1.4,HZ1-1.4,3.2,110,{ember:.12,...HP}); RKZ.forEach((z,i)=>K.rack(z,{burnt:1,drone:i})); { const L=[]; K.delta(L,0,0,0,DL,DS,{burnt:1}); const g=mesh(L); g.position.set(RKX+2,1.1,RKZ[0]+1.2); g.rotation.set(.2,.5,-.12); }
  block(GX0,GX1,GZ0,GZ1,0,.5,m.rub); const wx=C.spread(GZ0+.6,GZ1-.6,4).slice(1).map(s=>[s,1.25]), wz=C.spread(GX0+.6,GX1-.6,4).map(s=>[s,1.25]); C.archwins(FX,wx,1.7,2.7,{glass:0,burnt:1}); C.archwins(FZ,wz,1.7,2.7,{glass:0,burnt:1}); C.brokenwall(FX,GZ0,GZ1,s=>GF+.2+Math.sin(s)*.3,{...o,holes:C.archholes(wx,1.7,2.7)}); C.brokenwall(FZ,GX0,GX1,s=>s>-8?GF-1:GF+.3,{...o,holes:C.archholes(wz,1.7,2.7)});
  block(GX0+.6,-9.4,GZ0+.6,GZ1-.2,.5,2*GF-.6,m.dark); C.eggcrate(FZ,GX0,-9.2,GF+.2,2*GF,{nx:3,ny:1,d:.75,t:.5,cols:C.soot(C.TRAV),glass:0,gone:.25}); C.eggcrate(FX,5.8,GZ1-2.6,GF+.2,2*GF,{nx:3,ny:1,d:.75,t:.5,cols:C.soot(C.TRAV),glass:0,gone:.35});
  steelframe(GX0+.6,GX1-.6,GZ0+.6,GZ1-.6,2*GF,{nx:4,nz:4,floors:2,cols:[[112,92,66],[92,74,54]],brace:0}); C.brokenroof({kind:'flat',x0:GX0+.5,x1:GX1-.5,z0:GZ0+.5,z1:GZ1-.5,y:8.4,over:.1,keep:.42,drop:7,cols:C.CONCS}); C.evapcoolers(-6.4,9,6.6,{n:1,k:1.42,burnt:1}); C.brokenwall(flip(face('x',GX0+.4)),GZ0,GZ1,s=>8.6+Math.sin(s)*.8,o); C.brokenwall(flip(face('z',GZ0+.4)),GX0,GX1,s=>8.8,o); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,140,{ember:.1,...HP}); K.radome(-14.6,8.0,5.2,2.5,{burnt:1});
  K.mast(0,{tilt:[[MX+.4,9,MZ],[MX+13.5,.9,MZ+3.2]],cols:[104,96,80]}); { const L=[]; lattice(L,[MX,.6,MZ],[MX,9,MZ],[1,0,0],[0,0,1],MW*.85,[140,120,90],.12); mesh(L); }
  K.launcher({burnt:1,shuttle:0});
},

// 2: low heap: the hill slumped, two stumps of the portal, a burnt delta on the scorched apron, the mast lying in the rubble, a split radome
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh}=H, K=kit(H), C=K.C, HP={cols:C.HEAP}, o={kind:'conc',y0:.3};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); block(GX0,GX1,GZ0,GZ1,0,.4,m.rub); block(AX0,AX1,AZ0,AZ1,0,.22,m.rub);
  K.hill(5.6,{dip:.6,cols:[...ROCK,...C.soot(ROCK)]}); [[HC-POR.w/2,HC-POR.aw/2,6.4],[HC+POR.aw/2,HC+POR.w/2,4.0]].forEach(([a,b,h])=>{ block(HX1-1,HX1+POR.d-.1,a+.05,b-.05,0,h-1.4,m.dark); C.brokenwall(face('x',HX1+POR.d),a,b,s=>h,{kind:'tile',pat:'star',t:.4,rough:.8}); C.brokenwall(face('z',b),HX1-1,HX1+POR.d,s=>h-.7,{t:.4}); }); C.lay(()=>C.barrel(0,6,-5,5,0,{ax:'x',h:4.4,kind:'conc',part:'broken',ends:0}),[-3.4,.4,HC],[0,.1,0]); C.sherds(VX0,HX1+6,HZ0+1,HZ1-1,70,{h:1.2,k:1.4}); rubble(VX0-1,HX1,HZ0+.3,HZ1-.3,2.0,120,HP);
  C.brokenwall(flip(face('z',GZ0+.4)),GX0,GX1,s=>2.4+Math.sin(s),o); C.brokenwall(flip(face('x',GX0+.4)),GZ0,GZ1,s=>2.4,o); C.brokenwall(face('z',GZ1),GX0,GX1,s=>1.6+Math.sin(s*.9)*1.3,o); C.brokenwall(face('x',GX1),GZ0,GZ1,s=>1.4+Math.sin(s)*1.2,o); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,1.8,180,HP); K.radome(-14.6,1.4,6.4,2.5,{burnt:1});
  { const L=[]; K.delta(L,0,0,0,DL,DS,{burnt:1}); const g=mesh(L); g.position.set(RKX+1,.75,RKZ[1]); g.rotation.set(.12,.4,-.05); } K.rack(RKZ[0],{burnt:1,drone:0}); K.mast(0,{tilt:[[MX+.8,.9,MZ],[MX+14,.9,MZ+3.2]],cols:[100,90,72]}); rubble(AX0+3,AX1,AZ0,AZ1,1.0,40,HP);
}}); }
