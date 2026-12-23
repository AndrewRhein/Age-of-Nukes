// Drone facility (game id `droneBase`), 3 × 3 tiles. Builds and launches drones.
// Shape comes from the job: an inclined catapult launch rail climbing into the sun as the tall feature,
// a low arched hangar with a drone on its maintenance stand, and a ground control station with mast and dish.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-17.2, AX1=-4.0, AZ0=-13.4, AZ1=4.2, AE=1.1, AC=(AX0+AX1)/2, AH=(AX1-AX0)/2+.4, AR=8.8;  // arched hangar: box, plinth, centre, half span, rise
const DX0=AC-4.4, DX1=AC+4.4, DH=5.4, IN=AZ1-7.5;                                    // hangar door opening, door height, depth of the open bay
const RX=11.4, RZ0=15.6, RY0=1.7, RZ1=-16.0, RY1=17.6;                                // launch rail: centre line, low end, high end
const GX0=-18.0, GX1=-11.6, GZ0=11.6, GZ1=16.4, GF=.8, GH=3.4;                       // ground control station shelter on feet
const KX0=-3.2, KX1=6.4, KZ0=-13.0, KZ1=-1.4, KE=6.2;                           // drone assembly workshop between hangar and rail
const CX0=.8, CX1=7.0, CZ0=-13.0, CZ1=-7.4, CE=3.2;                             // launch control cab on its roof, glazed toward the rail
const MX=-15.4, MZ=-16.0;                                                              // antenna mast

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RAILC=[[150,158,164],[140,148,155],[160,166,170]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
const ry=z=>RY0+(RY1-RY0)*(z-RZ0)/(RZ1-RZ0);                                         // rail height at z

function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m,V,lattice}=H;
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // the arch profile in plan (x, y), optionally with the door cut out of it
  const prof=(door)=>{ const s=new THREE.Shape(); s.moveTo(AX0,0); if(door){ s.lineTo(DX0,0); s.lineTo(DX0,DH); s.lineTo(DX1,DH); s.lineTo(DX1,0); } s.lineTo(AX1,0); s.lineTo(AX1,AE); for(let i=1;i<24;i++){ const t=i/24*PI; s.lineTo(AC+Math.cos(t)*AH*.96,AE+Math.sin(t)*AR*.95); } s.lineTo(AX0,AE); return s; };
  const archY=x=>AE+AR*.95*Math.sqrt(Math.max(0,1-((x-AC)/(AH*.96))**2));
  const solid=(z0,z1,door,mt)=>{ const g=new THREE.ExtrudeGeometry(prof(door),{depth:z1-z0,bevelEnabled:false}); g.translate(0,0,z0); H.add(g,mt); };
  // fixed-wing drone along +X: slim body, straight wing, twin booms, pusher prop
  const drone=(x,y,z,turn,pitch=0,{burnt=0,s=1}={})=>{ const L=[],q=burnt?[70,66,62]:[204,208,206],d=burnt?[46,44,42]:[150,156,158],k=a=>shade(a,.08);
    L.push([bg([-2.3,0,0],[1.8,0,0],.5,.52,12),k(q)],[at(new THREE.SphereGeometry(.52,12,8).scale(1.5,1,1),1.9,.02,0),k(q)],[bg([-2.3,0,0],[-2.75,0,0],.42,.18,10),k(d)]);
    L.push([at(GEO(1.1,.15,10.4),.15,.42,0),k(q)],[at(GEO(1.12,.06,10.4),.15,.32,0),k(d)]); [-5.2,5.2].forEach(o=>L.push([at(GEO(1.0,.18,.14),.15,.42,o),k(d)]));
    [-1.55,1.55].forEach(o=>{ L.push([bg([.4,.42,o],[-4.5,.42,o],.14,.11,8),k(q)]); L.push([at(GEO(1.0,1.1,.08),-4.6,.95,o,0,0,.25),k(q)]); }); L.push([at(GEO(.9,.08,3.3),-4.75,1.45,0),k(q)]);
    L.push([at(GEO(.6,.28,.36),.6,-.55,0),k(d)],[at(new THREE.SphereGeometry(.3,10,8),.9,-.62,0),burnt?[30,30,30]:[40,44,46]]);
    if(!burnt){ L.push([at(GEO(.12,2.2,.18),-2.85,0,0,.4,0,0),[40,42,44]]); L.push([at(GEO(.12,.06,.5),1.0,.62,0),[40,42,44]]); bb(L,-.4,.3,.5,.56,-.2,.2,[60,64,66]); }
    const g=mesh(L); g.position.set(x,y,z); g.rotation.set(0,turn,pitch); g.scale.setScalar(s); return g; };
  // the inclined truss from z0 to z1 along the rail line; dy lowers it, cols tints it
  const GIRD=[[184,190,194],[172,178,184],[194,200,204]], PITCH=Math.atan2(RY1-RY0,RZ0-RZ1);
  // box girder along the incline from z0 to z1: lapped side plates, white top flange, stiffeners
  const girder=(L,z0,z1,{dy=0,cols=GIRD,top=[150,158,140],guides=1,stiff=1}={})=>{ const n=Math.max(1,Math.round(Math.abs(z1-z0)/1.6)),len=Math.abs(z1-z0)/Math.cos(PITCH),e=len/n;
    const put=(g,ox,oy,z)=>{ g.translate(ox,oy,0); g.rotateX(PITCH); g.translate(RX,ry(z)+dy,z); return g; };
    L.push([put(GEO(1.9,1.3,len-.1),0,-.8,(z0+z1)/2),[24,26,28]]);
    for(let i=0;i<n;i++){ const z=z0+(z1-z0)*(i+.5)/n; [-1,1].forEach(sx=>L.push([put(GEO(.12,1.42,e-.07),sx*1.0,-.8,z),shade(pick(cols),.18)])); L.push([put(GEO(1.95,.12,e-.07),0,-1.5,z),shade(pick(cols),.18)],[put(GEO(2.3,.14,e-.05),0,-.06,z),shade(top,.08)]);
      if(stiff) [-1,1].forEach(sx=>L.push([put(GEO(.1,1.3,.16),sx*1.08,-.8,z-Math.sign(z1-z0)*e*.45*Math.cos(PITCH)),shade([214,220,222],.06)])); }
    if(guides) [-.62,.62].forEach(o=>L.push([bg([RX+o,ry(z0)+dy+.12,z0],[RX+o,ry(z1)+dy+.12,z1],.15,.15,4),[46,50,54]])); };
  const truss=(L,z0,z1,{dy=0,cols=RAILC,guides=1}={})=>{ const d=V(0,ry(z1)-ry(z0),z1-z0).normalize(), n=V(0,-d.z,d.y); if(n.y<0) n.negate(); const A=V(RX,ry(z0)+dy,z0).addScaledVector(n,-.85),B=V(RX,ry(z1)+dy,z1).addScaledVector(n,-.85);
    lattice(L,A.toArray(),B.toArray(),[1,0,0],n.toArray(),.78,cols[0],.12);
    if(guides){ [-.62,.62].forEach(o=>L.push([bg([RX+o,ry(z0)+dy+.05,z0],[RX+o,ry(z1)+dy+.05,z1],.17,.17,4),[60,66,70]])); const m2=Math.round(Math.abs(z1-z0)/1.3); for(let i=0;i<m2;i++){ const t=(i+.5)/m2,z=z0+(z1-z0)*t; L.push([at(GEO(1.7,.1,.5),RX,ry(z)+dy-.1,z,Math.atan2(RY1-RY0,RZ0-RZ1),0,0),shade(pick(cols),.2)]); } } };
  // A-frame leg under the rail at z
  const leg=(L,z,cols=W,h)=>{ const y=(h??ry(z))-1.75; [-1,1].forEach(s=>{ L.push([bg([RX+s*2.7,0,z],[RX+s*.85,y,z],.26,.22,6),shade(cols,.1)]); }); L.push([bg([RX-2.0,y*.35,z],[RX+2.0,y*.35,z],.1,.1,4),shade(cols,.1)]); bb(L,RX-1.2,RX+1.2,y-.15,y+.25,z-.45,z+.45,shade(cols,.1)); [-1,1].forEach(s=>bb(L,RX+s*2.6-.5,RX+s*2.6+.5,0,.35,z-.5,z+.5,[170,168,162])); };
  return {rail,prof,archY,solid,drone,truss,leg,girder,GIRD};
}

// drone assembly workshop: a clad hall with a roller door to the rail, ribbon windows, roof plant, and the launch control
// cab on its roof, glazed on the rail side and cantilevered over it. st: b1 slab, b2 frame, b3 clad without cab glass, full, d1, d2
function shop(H,st){ const {block,face,skin,glaze,flat,trim,unit,pdoor,shutter,hazard,mesh,bb,bg,bx,add,m,CONC,BURNT,PRIMER,shade,pick,steelframe,scaffold,broken,rubble,THREE}=H;
  const FX=face('x',KX1), FZ=face('z',KZ1), BX=flip(face('x',KX0)), BZ=flip(face('z',KZ0)), DZ0=-6.2, DZ1=-2.4, DH2=4.6;
  if(st==='b1'){ const L=[]; block(KX0-.2,KX1+.2,KZ0-.2,KZ1+.2,0,.35,m.slab); [KX0+.2,(KX0+KX1)/2,KX1-.2].forEach(x=>[KZ0+.2,(KZ0+KZ1)/2,KZ1-.2].forEach(z=>bb(L,x-.2,x+.2,.35,1.3,z-.2,z+.2,shade(pick(PRIMER),.2)))); for(let i=0;i<4;i++) bb(L,-1.6,4.6,.35+i*.25,.58+i*.25,-6+(i%2)*.4,-4.9+(i%2)*.4,shade([190,196,200],.15)); mesh(L); return; }
  if(st==='d2'){ block(KX0,KX1,KZ0,KZ1,0,.3,m.rub); broken(FX,KZ0,KZ1,s=>1.0+(s-KZ0)*.08,{t:.35}); broken(BZ,KX0,KX1,s=>1.8-Math.abs(s-2)*.12,{t:.35}); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.0,120,{ember:.02}); return; }
  if(st==='d1'){ block(KX0,KX1,KZ0,KZ1,0,.3,m.rub); broken(FX,KZ0,KZ1,s=>s<-8?KE+1.2:KE-1.8-(s+8)*.5,{t:.35}); broken(FZ,KX0,KX1,s=>2.4+(KX1-s)*.3,{t:.35}); broken(BX,KZ0,KZ1,s=>KE-.6,{t:.35}); broken(BZ,KX0,KX1,s=>KE-.2-Math.abs(s-1)*.15,{t:.35});
    const L=[]; [[CX0+.3,CZ0+.3],[CX1-.9,CZ0+.3]].forEach(([x,z],i)=>L.push([bg([x,KE,z],[x+(i?.8:-.6),KE+(i?1.2:2.4),z+1.4],.12,.12,4),[70,66,62]])); bb(L,KX0+.4,KX0+5,KE-.2,KE,KZ0+.4,KZ0+5,[84,80,76]); mesh(L); rubble(KX0+.3,KX1-.3,KZ0+.3,KZ1-.3,2.6,110,{ember:.12}); return; }
  if(st==='b2'){ block(KX0,KX1,KZ0,KZ1,0,.35,m.slab); steelframe(KX0+.2,KX1-.2,KZ0+.2,KZ1-.2,KE,{nx:3,nz:3,floors:1}); steelframe(CX0+.2,CX1-.8,CZ0+.2,CZ1-.2,KE+CE,{nx:2,nz:1,floors:1,upto:.75,brace:0}); skin(BZ,KX0+.1,KX1-.1,.05,3.4,{tw:1.2}); return; }
  const full=st==='full';
  block(KX0,KX1,KZ0,KZ1,0,KE,m.slab);
  skin(FX,KZ0+.1,KZ1-.1,.05,KE-.05,{tw:1.2,holes:[[DZ0-.5,DZ1+.5,0,DH2+.6],[KZ0+.8,KZ0+5.2,2.6,4.2]]}); skin(FZ,KX0+.1,KX1-.1,.05,full?KE-.05:3.6,{tw:1.2,holes:[[KX0+.9,KX0+2.5,0,2.6],[KX0+3.4,KX1-.8,3.0,4.4]]});
  skin(BX,KZ0+.1,KZ1-.1,.05,KE-.05,{tw:1.2}); skin(BZ,KX0+.1,KX1-.1,.05,KE-.05,{tw:1.2});
  shutter(FX,DZ0,DZ1,.1,DH2,[176,184,186]); hazard(FX,DZ0-.5,DZ0,0,DH2+.2,0,.45,1); hazard(FX,DZ1,DZ1+.5,0,DH2+.2,0,.45,1); FX.bx(DZ0-.7,DZ1+.7,DH2+.1,DH2+.6,0,.8,m.steel);
  glaze(FX,KZ0+.8,KZ0+5.2,2.6,4.2,4,1,{warm:.3}); if(full) glaze(FZ,KX0+3.4,KX1-.8,3.0,4.4,5,1,{warm:.25});
  const L=[],Q=[],Wq=[214,220,222]; [[FX,KZ1-.3,KZ1+.05],[FX,KZ0-.05,KZ0+.3],[FZ,KX1-.3,KX1+.05],[FZ,KX0-.05,KX0+.3]].forEach(([F,a,b])=>F.bb(L,a,b,0,KE,0,.3,Wq)); FZ.bb(L,KX1-1.0,KX1-.75,.1,KE,.25,.5,Wq);
  [[FX,DZ1+1.2],[FZ,KX0+1.7]].forEach(([F,c])=>{ F.bb(L,c-.35,c+.35,DH2-.4,DH2-.15,0,.85,[52,60,66]); F.bb(Q,c-.28,c+.28,DH2-.5,DH2-.4,.1,.8,[255,226,160]); }); mesh(L); mesh(Q,m.sign);
  if(full||st==='b3') pdoor(FZ,KX0+1.7,[44,98,150],{w:1.4,h:2.5});
  if(!full){ scaffold(FZ,KX0,KX1,KE-.6); const y=KE+.12; bx(KX0,KX1,KE-.2,y,KZ0,KZ1,m.deck); steelframe(CX0+.2,CX1-.8,CZ0+.2,CZ1-.2,KE+CE,{nx:2,nz:1,floors:1,brace:0}); return; }
  const y=flat(KX0,KX1,KZ0,KZ1,KE,{p:.7,o:.3}); trim(FX,KZ0,KZ1,KE-.5,.4); trim(FZ,KX0,KX1,KE-.5,.4); unit(-1.0,y,-4.4,2.2,1.0,2.2,1); unit(1.8,y,-3.4,1.6,.8,1.6,1);
  // launch control cab: glazed on the rail side and the front, solid back, overhanging roof, antenna whip
  { const cy0=y, cy1=y+CE, FXc=face('x',CX1), FZc=face('z',CZ1); block(CX0,CX1-.2,CZ0+.1,CZ1,cy0,cy1,m.slab); block(KX1-.1,CX1,CZ0+.4,CZ1-.3,KE-.6,cy0,m.steel);
    glaze(FXc,CZ0+.4,CZ1-.3,cy0+.5,cy1-.4,4,2,{warm:.35}); glaze(FZc,CX0+.3,CX1-.5,cy0+.5,cy1-.4,4,2,{warm:.35}); skin(flip(face('x',CX0)),CZ0+.2,CZ1-.1,.05,CE,{tw:1.2}); H.skin({ax:'x',p:0,bb:(L2,a,b,c,d,e,f,q)=>H.bb(L2,a,b,c+cy0,d+cy0,CZ0+.1-f,CZ0+.1-e,q)},CX0+.1,CX1-.3,.05,CE-.05,{tw:1.2});
    bx(CX0-.3,CX1+.4,cy1-.25,cy1,CZ0-.2,CZ1+.4,m.steel); const ry2=flat(CX0,CX1-.2,CZ0+.1,CZ1,cy1,{p:.55,o:.25}); trim(FXc,CZ0,CZ1,cy1-.45,.35); trim(FZc,CX0,CX1,cy1-.45,.35); unit(CX0+4.0,ry2,CZ0+3.6,1.4,.7,1.4,1);
    const A=[]; A.push([bg([CX0+1.2,cy1+.1,CZ0+1.0],[CX0+1.2,cy1+5.0,CZ0+1.0],.07,.03,5),[60,66,70]]); bb(A,CX0+2.4,CX0+3.2,cy1+.1,cy1+1.3,CZ0+.7,CZ0+1.5,[196,202,206]); mesh(A); } }

registerBuilding({ id:'droneBase', name:'Drone Facility', role:'Builds and launches drones · 3 × 3 tiles', dist:90, ty:7, seed:85,
// launch cycle: the shuttle throws the drone up the rail and the drone flies off the top, the empty shuttle runs back
// down, a fresh drone is loaded and it rests a moment before the next launch
anim:{ frames:16, fps:6, run(root,t){ const sg=root.getObjectByName('shuttle'), u=root.getObjectByName('uav'); if(!sg) return;
  const zs=RZ0-5.2, zt=RZ1+2.0, T1=7/16, T2=13/16; let z=zs;
  if(t<=T1) z=zs+(zt-zs)*(t/T1)**2; else if(t<T2){ const k=(t-T1)/(T2-T1); z=zt+(zs-zt)*(1-Math.cos(Math.PI*k))/2; }
  sg.position.set(0,ry(z)-ry(zs),z-zs); if(u) u.visible=!(t>T1+.01&&t<T2+.01); } },

build(H){
  const {skin,CONC,THREE,add,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,vault,pipe,YEL,RED,BLU,GRN,c8,drum,tufts,lattice,dishAt,stack,HZ}=H;
  const {rail,archY,solid,drone,truss,leg,girder}=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};

  // ---------- launch rail: truss on A-frame legs, guide rails, shuttle with a drone, buffer at the top ----------
  { const L=[]; girder(L,RZ0,RZ1); [11.6,4.2,-3.4,-10.4].forEach(z=>leg(L,z)); mesh(L);
    { const PITCH=Math.atan2(RY1-RY0,RZ0-RZ1), len=(RZ0-RZ1)/Math.cos(PITCH), zm=(RZ0+RZ1)/2, T=[-1,1].map(sx=>{ const g=GEO(.08,.32,len-2); g.translate(sx*1.09,-.5,0); g.rotateX(PITCH); g.translate(RX,ry(zm),zm); return g; }); add(H.merge(T),m.team); }
    // power unit at the low end: housing, accumulators, winch drum
    const P=[]; bb(P,RX-1.6,RX+1.6,0,1.3,RZ0-1.2,RZ0+1.6,[196,202,204]); for(let i=0;i<4;i++) bb(P,RX-1.7+i*.85,RX-.9+i*.85,.1,1.25,RZ0+1.6,RZ0+1.7,[150,156,158]); bb(P,RX-1.7,RX+1.7,1.3,1.45,RZ0-1.3,RZ0+1.7,DK);
    [[RX+2.6,RZ0-1.4],[RX+2.6,RZ0],[RX+2.6,RZ0+1.4]].forEach(([x,z])=>{ c8(P,x,0,z,.55,2.8,shade([214,170,44],.1),12); c8(P,x,2.8,z,.42,.3,DK,10); }); pipe(P,[[RX+2.6,2.5,RZ0-1.4],[RX+2.6,2.5,RZ0+1.4]],.1,[176,182,186]); pipe(P,[[RX+2.05,2.0,RZ0],[RX+1.6,1.0,RZ0]],.12,[176,182,186]);
    hazard(face('x',RX+1.6),RZ0-1.2,RZ0+1.6,1.0,1.3,0,.08,0); mesh(P);
    // buffer at the top: brake housing, black-yellow face, warning light, team band on the tallest point
    const y1=ry(RZ1); bx(RX-1.1,RX+1.1,y1-1.9,y1+.5,RZ1-1.2,RZ1+.6,m.plateG); hazard(face('z',RZ1+.6),RX-1.1,RX+1.1,y1-.3,y1+.5,0,.1,0); bx(RX-1.15,RX+1.15,y1-1.25,y1-.75,RZ1-1.25,RZ1+.65,m.team); add(new THREE.SphereGeometry(.3,8,6),m.lamp,RX,y1+.8,RZ1-.3);
    // shuttle with the drone cocked at the low end
    const zs=RZ0-5.2, ys=ry(zs), pitch=Math.atan2(RY1-RY0,RZ0-RZ1); { const S=[]; S.push([at(GEO(1.9,.5,2.2),RX,ys+.32,zs,pitch,0,0),[222,160,38]],[at(GEO(.5,.9,.6),RX,ys+.9,zs-.4,pitch,0,0),[60,64,66]]); const sg=H.group(0,0,0); sg.name='shuttle'; sg.add(mesh(S)); const u=H.group(0,0,0,sg); u.name='uav'; u.add(drone(RX,ys+1.65,zs,PI/2,pitch,{s:1.22})); }
    // cable tray from the control station
    // cable tray from the workshop to the rail
    const C=[]; for(let x=KX1+.6;x<RX-2.9;x+=1.4) bb(C,x,x+.2,0,1.2,-2.4,-2.2,DK); bb(C,KX1,RX-2.9,1.2,1.35,-2.7,-1.9,[150,156,158]); mesh(C); }

  shop(H,'full');

  // ---------- arched hangar: low concrete plinth, curved sheet arch, external ribs, open door end ----------
  { const FZ=face('z',AZ1), FX=face('x',AX1);
    solid(AZ0+.2,IN,0,m.clad); solid(IN,IN+.2,0,m.inW); solid(AZ1-.35,AZ1-.05,1,m.clad);
    vault(AX0,AX1,AZ0,AZ1,AE,AR,'z',m.clad,{n:14,ends:0});
    bx(AX0+.4,AX1-.4,.02,.14,IN,AZ1-.3,m.inC); { const Q=[]; [IN+2.2,IN+5.4].forEach(z=>bb(Q,AC-3,AC+3,archY(AC)-1.6,archY(AC)-1.4,z-.2,z+.2,[255,236,190])); mesh(Q,m.sign); }
    // external ribs over the arch every 4 m, white like the trims
    { const R=[]; for(let z=AZ0+.8;z<=AZ1-.6;z+=(AZ1-AZ0-1.4)/5){ for(let i=0;i<14;i++){ const t0=i/14*PI,t1=(i+1)/14*PI,p=t=>[AC-Math.cos(t)*(AH+.25),AE+Math.sin(t)*(AR+.25),z]; R.push([bg(p(t0),p(t1),.2,.2,4),shade(W,.06)]); } [-1,1].forEach(s=>bb(R,AC+s*(AH+.25)-.4,AC+s*(AH+.25)+.4,0,AE+.2,z-.4,z+.4,[176,174,168])); } mesh(R); }
    // concrete plinth on both long sides
    skin(FX,AZ0+.1,AZ1-.1,.05,AE,{...panels}); skin(flip(face('x',AX0)),AZ0+.1,AZ1-.1,.05,AE,{...panels});
    // door end: segmented door raised, hazard posts, header, lamps, the arch skinned above
    skin(FZ,AX0+.3,AX1-.3,.05,AE+AR,{top:x=>archY(x)-.2,holes:[[DX0-.6,DX1+.6,0,DH+.7]]}); skin(flip(face('z',AZ0)),AX0+.3,AX1-.3,.05,AE+AR,{top:x=>archY(x)-.2});
    hazard(FZ,DX0-.55,DX0,0,DH+.1,0,.5,1); hazard(FZ,DX1,DX1+.55,0,DH+.1,0,.5,1); FZ.bx(DX0-.7,DX1+.7,DH,DH+.6,0,.85,m.steel); shutter(FZ,DX0,DX1,DH-1.6,DH,[180,188,190]);
    trim(FZ,AX0+.6,DX0-.7,AE+.6,.4); trim(FZ,DX1+.7,AX1-.6,AE+.6,.4); trim(FX,AZ0,AZ1,AE+.5,.45);
    const L=[],Q=[]; [DX0-1.4,DX1+1.4].forEach(s=>{ FZ.bb(L,s-.35,s+.35,DH-.6,DH-.35,0,.85,DK); FZ.bb(Q,s-.28,s+.28,DH-.7,DH-.6,.1,.8,LT); });
    // staff door in the arch end and a vent stack on the crown
    FZ.bb(L,AX0+1.6,AX0+3.4,.1,2.7,0,.34,W); FZ.bb(L,AX0+1.8,AX0+3.2,.15,2.5,.2,.44,[44,98,150]); FZ.bb(L,AX0+1.3,AX0+3.7,2.9,3.1,0,1.3,DK);
    for(let i=0;i<3;i++){ const z=AZ0+3+i*5.6; c8(L,AC,AE+AR,z,.55,1.4,[196,202,204],12); c8(L,AC,AE+AR+1.4,z,.7,.2,DK,12); }
    // bay number over the door
    FZ.bb(L,AC-1.3,AC+1.3,DH+.9,DH+1.9,.1,.3,[44,98,150]); [[-.75,-.45],[-.1,.2],[.5,.8]].forEach(([a,b])=>FZ.bb(L,AC+a,AC+b,DH+1.05,DH+1.75,.3,.38,[240,244,244]));
    mesh(L); mesh(Q,m.sign);
    // apron and the drone on its maintenance stand, nose out
    const A=[]; for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(A,DX0-.6+i*(DX1-DX0+1.2)/4+.05,DX0-.6+(i+1)*(DX1-DX0+1.2)/4-.05,0,.12,AZ1+j*2.3+.05,AZ1+(j+1)*2.3-.05,shade(pick(CONC),.15)); bb(A,AC-.15,AC+.15,.12,.17,AZ1-6,AZ1+6.9,YEL);
    [AZ1+1.6,AZ1+3.6].forEach(z=>{ [-1,1].forEach(s=>A.push([bg([AC+s*.9,.12,z],[AC,1.35,z],.08,.08,4),YEL])); bb(A,AC-.4,AC+.4,1.3,1.5,z-.4,z+.4,DK); [-1,1].forEach(s=>A.push([at(cy(.18,.18,.12,8),AC+s*.9,.2,z,0,0,PI/2),[30,30,30]])); }); mesh(A);
    drone(AC,2.1,AZ1+2.8,-PI/2,0,{s:1.15}); }

  // ---------- ground control station: shelter on feet, steps, AC units, mast and dish ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1);
    block(GX0,GX1,GZ0,GZ1,GF,GF+GH,m.slab); [[GX0+.3,GZ0+.3],[GX1-.3,GZ0+.3],[GX0+.3,GZ1-.3],[GX1-.3,GZ1-.3]].forEach(([x,z])=>bx(x-.3,x+.3,0,GF,z-.3,z+.3,m.steel));
    skin(FX,GZ0+.05,GZ1-.05,GF+.05,GF+GH-.05,{tw:1.2,holes:[[GZ0+1.2,GZ0+3.6,GF+1.4,GF+2.6]]}); skin(FZ,GX0+.05,GX1-.05,GF+.05,GF+GH-.05,{tw:1.2,holes:[[GX0+1.0,GX0+2.4,GF,GF+2.5],[GX0+3.2,GX1-.8,GF+1.4,GF+2.6]]});
    glaze(FX,GZ0+1.2,GZ0+3.6,GF+1.4,GF+2.6,2,1,{warm:.5}); glaze(FZ,GX0+3.2,GX1-.8,GF+1.4,GF+2.6,3,1,{warm:.5});
    bx(GX0-.15,GX1+.15,GF+GH,GF+GH+.25,GZ0-.15,GZ1+.15,m.steel); trim(FX,GZ0,GZ1,GF+GH-.35,.3); trim(FZ,GX0,GX1,GF+GH-.35,.3);
    const L=[],Q=[]; FZ.bb(L,GX0+1.0,GX0+2.4,GF,GF+2.4,.02,.2,W); FZ.bb(L,GX0+1.15,GX0+2.25,GF+.05,GF+2.3,.15,.32,[44,98,150]); for(let i=0;i<3;i++) FZ.bb(L,GX0+.8,GX0+2.6,GF-.27*(i+1)+.27,GF-.27*i,.3+i*.32,.62+i*.32,[176,170,156]); FZ.bb(L,GX0+.7,GX0+2.7,GF+2.55,GF+2.7,0,1.0,DK); FZ.bb(Q,GX0+1.4,GX0+2.0,GF+2.45,GF+2.55,.2,.8,LT);
    // corner posts and lifting castings like a modern shelter
    [[GX0,GZ0],[GX1,GZ0],[GX0,GZ1],[GX1,GZ1]].forEach(([x,z])=>bb(L,x-.16,x+.16,GF,GF+GH+.25,z-.16,z+.16,[196,202,206])); mesh(L); mesh(Q,m.sign);
    unit(GX0+1.6,GF+GH+.25,GZ0+1.4,2.0,.9,2.0,1); unit(GX0+4.0,GF+GH+.25,GZ0+1.4,2.0,.9,2.0,1);
    // satellite dish on a pedestal on the roof, aimed high to the south
    { const D=[]; bb(D,GX1-2.2,GX1-.8,GF+GH+.25,GF+GH+.75,GZ1-2.0,GZ1-.6,[150,156,158]); D.push([bg([GX1-1.5,GF+GH+.75,GZ1-1.3],[GX1-1.5,GF+GH+1.7,GZ1-1.3],.16,.16,8),DK]); mesh(D); dishAt(GX1-1.5,GF+GH+1.6,GZ1-1.3,1.6,PI/4,.9); }
    // generator skid beside the shelter
    { const SX=1.4,SZ=4.6,S=[]; bb(S,SX,SX+3.2,0,.25,SZ-3.4,SZ-1.2,[150,148,142]); bb(S,SX+.15,SX+3.05,.25,2.1,SZ-3.3,SZ-1.3,[86,112,66]); for(let i=0;i<6;i++) bb(S,SX+3.05,SX+3.15,.5,1.8,SZ-3.1+i*.32,SZ-2.9+i*.32,[60,74,50]); bb(S,SX+.15,SX+3.05,2.1,2.2,SZ-3.3,SZ-1.3,DK); S.push([bg([SX+.6,2.2,SZ-1.9],[SX+.6,3.6,SZ-1.9],.12,.12,8),[60,62,64]]); mesh(S); } }

  // ---------- antenna mast: slim lattice with whips, a panel antenna and the team band ----------
  { const L=[],h=13.6; lattice(L,[MX,0,MZ],[MX,h,MZ],[1,0,0],[0,0,1],.42,[206,212,214],.08); bb(L,MX-1.0,MX+1.0,0,.4,MZ-1.0,MZ+1.0,[170,168,162]); bb(L,MX-.6,MX+.6,h,h+.2,MZ-.6,MZ+.6,DK);
    L.push([bg([MX,h+.2,MZ],[MX,h+4.4,MZ],.07,.04,6),[206,212,214]]); [[.5,.5,2.4],[-.5,.5,1.8]].forEach(([a,b,k])=>L.push([bg([MX+a,h+.2,MZ+b],[MX+a,h+.2+k,MZ+b],.04,.03,4),DK])); bb(L,MX+.5,MX+.8,h-3.4,h-1.4,MZ-.5,MZ+.5,[226,226,220]); bb(L,MX-.5,MX+.5,h-3.0,h-1.6,MZ+.5,MZ+.8,[226,226,220]);
    for(let y=.4;y<h;y+=.55) bb(L,MX+.42,MX+.5,y,y+.07,MZ-.25,MZ+.25,DK); mesh(L); add(cy(.5,.5,.6,4),m.team,MX,h-.8,MZ).rotation.y=PI/4; add(new THREE.SphereGeometry(.2,8,6),m.lamp,MX,h+4.5,MZ); }

  // ---------- props: drone transport cases, spare wing rack, drums ----------
  { const P=[]; for(let j=0;j<2;j++) for(let k=0;k<3-j;k++) bb(P,2.2+j*.3,6.6+j*.3,k*.8,k*.8+.75,7.4+j*1.6+(k%2)*.2,8.6+j*1.6+(k%2)*.2,shade([96,110,74],.12)); for(let k=0;k<3;k++) [2.0,6.6].forEach(x=>bb(P,x,x+.16,k*.8+.2,k*.8+.5,7.3,8.7,[50,54,46]));
    [-1.4,3.4].forEach(x=>bb(P,x-.1,x+.1,0,3.2,-14.2,-14.0,[70,80,88])); bb(P,-1.8,3.6,3.0,3.2,-14.3,-13.9,[70,80,88]); for(let i=0;i<2;i++) P.push([at(GEO(5.0,.16,1.0),.9,1.2+i*1.2,-13.6,.5,0,0),[200,204,202]]);
    [[-2.2,1.4,BLU],[-1.0,2.0,RED],[-2.0,2.7,BLU]].forEach(q=>drum(P,...q)); mesh(P); }

  // ---------- parts store: a modular workshop on the sunlit side under the top of the rail ----------
  { const x0=14.8,x1=18.0,z0=-15.2,z1=-4.6,h=4.0,FX=face('x',x1),FZ=face('z',z1);
    block(x0,x1,z0,z1,0,h,m.slab); skin(FX,z0+.05,z1-.05,.05,h-.05,{tw:1.2,holes:[[z0+1.2,z0+4.6,0,3.3],[z1-3.4,z1-.8,1.4,2.8]]}); skin(FZ,x0+.05,x1-.05,.05,h-.05,{tw:1.2}); shutter(FX,z0+1.2,z0+4.6,.1,3.2,[176,184,186]); hazard(FX,z0+.7,z0+1.2,0,3.3,0,.4,1); hazard(FX,z0+4.6,z0+5.1,0,3.3,0,.4,1); glaze(FX,z1-3.3,z1-.9,1.5,2.7,2,1,{warm:.4});
    bx(x0-.15,x1+.15,h,h+.25,z0-.15,z1+.15,m.steel); trim(FX,z0,z1,h-.4,.3); trim(FZ,x0,x1,h-.4,.3); unit(16.4,h+.25,z1-2.2,1.8,.8,1.8,1);
    const L=[],Q=[]; [[x0,z0],[x1,z0],[x0,z1],[x1,z1]].forEach(([x,z])=>bb(L,x-.16,x+.16,0,h+.25,z-.16,z+.16,[196,202,206])); FX.bb(L,z0+2.5,z0+3.3,3.5,3.75,0,.8,DK); FX.bb(Q,z0+2.6,z0+3.2,3.4,3.5,.1,.75,LT); mesh(L); mesh(Q,m.sign); }
  // fuel trailer by the rail
  { const P=[]; P.push([bg([4.0,1.6,14.6],[8.6,1.6,14.6],.95,.95,14),[214,218,214]]); [4.0,8.6].forEach(x=>P.push([at(new THREE.SphereGeometry(.95,12,8).scale(.3,1,1),x,1.6,14.6),[204,208,204]])); bb(P,3.6,9.0,.55,.75,13.9,15.3,DK); bb(P,8.9,10.0,.6,.7,14.5,14.7,DK); H.wheels(P,[[5.2,13.9],[5.2,15.3],[6.4,13.9],[6.4,15.3]],.45,.3); bb(P,6.0,6.6,2.5,2.7,14.3,14.9,[196,62,44]); mesh(P); }
  tufts([[-17.8,7.6],[16.6,-15],[14.6,6],[-4,-17.4],[6.8,16.4],[-17,-17]]);
},

// 1: footings for the rail legs, hangar plinth poured, first arch ribs, truss sections waiting on the ground
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,bg,shade,c8,PRIMER,YEL,PI,lattice}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); [AX0,AX1-.8].forEach(x=>block(x,x+.8,AZ0,AZ1,.4,AE,m.slab)); skin(face('x',AX1),AZ0+.1,AZ1-.1,.05,AE,{...panels});
  const L=[]; [11.6,4.2,-3.4,-10.4].forEach(z=>[-1,1].forEach(s=>bb(L,RX+s*2.6-.6,RX+s*2.6+.6,0,.4,z-.6,z+.6,[170,168,162]))); [11.6,4.2].forEach(z=>[-1,1].forEach(s=>L.push([bg([RX+s*2.6,.4,z],[RX+s*2.2,2.2,z],.17,.17,6),shade(PRIMER[0],.1)])));
  bb(L,RX-1.6,RX+1.6,0,.4,RZ0-1.2,RZ0+1.6,[170,168,162]);
  lattice(L,[7.5,.9,-1.6],[7.5,.9,-11.6],[1,0,0],[0,1,0],.7,PRIMER[1],.12);
  [[AX0+.4,AZ1-.4],[AX1-.4,AZ1-.4]].forEach(([x,z])=>L.push([bg([x,AE,z],[x+(x<-10?1.4:-1.4),2.6,z],.18,.18,4),shade(PRIMER[0],.1)]));
  [[GX0+.3,GZ0+.3],[GX1-.3,GZ0+.3],[GX0+.3,GZ1-.3],[GX1-.3,GZ1-.3]].forEach(([x,z])=>bb(L,x-.45,x+.45,0,.3,z-.45,z+.45,[170,168,162])); bb(L,MX-1,MX+1,0,.4,MZ-1,MZ+1,[170,168,162]); bb(L,14.8,18.0,0,.3,-15.2,-4.6,[170,168,162]);
  for(let k=0;k<4;k++) bb(L,-1.4,3.6,.1+k*.3,.36+k*.3,1.4+(k%2)*.3,2.2+(k%2)*.3,shade([180,186,188],.2)); mesh(L);
  shop(H,'b1'); siteboard(AX1+1.2,AZ1+2.4,0);
},

// 2: all four legs and the lower truss, the full set of arch ribs, shelter frame, mast half up
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,PRIMER,PI,lattice}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {truss,leg,girder}=kit(H);
  const L=[]; girder(L,RZ0,-2.6,{cols:PRIMER,top:PRIMER[2],guides:0,stiff:0}); [11.6,4.2,-3.4,-10.4].forEach(z=>leg(L,z,PRIMER[0])); bb(L,RX-1.6,RX+1.6,0,.4,RZ0-1.2,RZ0+1.6,[170,168,162]);
  // arch ribs on the plinth with purlins
  block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); [AX0,AX1-.8].forEach(x=>block(x,x+.8,AZ0,AZ1,.4,AE,m.slab)); skin(face('x',AX1),AZ0+.1,AZ1-.1,.05,AE,{...panels});
  for(let z=AZ0+.8;z<=AZ1-.6;z+=(AZ1-AZ0-1.4)/5) for(let i=0;i<14;i++){ const t0=i/14*PI,t1=(i+1)/14*PI,p=t=>[AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),z]; L.push([bg(p(t0),p(t1),.2,.2,4),shade(PRIMER[0],.1)]); }
  [.5,1.2,1.9,2.64].forEach(t=>L.push([bg([AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),AZ0+.8],[AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),AZ1-.6],.12,.12,4),shade(PRIMER[2],.1)]));
  lattice(L,[MX,0,MZ],[MX,7.4,MZ],[1,0,0],[0,0,1],.42,[206,212,214],.08); bb(L,MX-1.0,MX+1.0,0,.4,MZ-1.0,MZ+1.0,[170,168,162]); mesh(L);
  steelframe(GX0,GX1,GZ0,GZ1,GF+GH,{nx:2,nz:1,floors:1,brace:0}); block(GX0,GX1,GZ0,GZ1,GF-.2,GF,m.deck);
  { const WX0=14.8,WX1=18.0,WZ0=-15.2,WZ1=-4.6,WH=4.0; block(WX0,WX1,WZ0,WZ1,0,.3,m.slab); steelframe(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,WH,{nx:1,nz:3,floors:1,brace:0}); }
  shop(H,'b2'); siteboard(AX1+1.2,AZ1+2.4,0);
},

// 3: rail complete but guides and buffer still going on, arch clad but for the door end, shelter closed
build3(H){
  const {m,block,face,skin,CONC,siteboard,scaffold,mesh,bb,bg,shade,PRIMER,PI,lattice,vault,glaze,trim,unit,THREE,add}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {truss,leg,solid,archY,girder}=kit(H);
  const L=[]; girder(L,RZ0,-5.2,{guides:0}); girder(L,-5.2,RZ1,{cols:PRIMER,top:PRIMER[2],guides:0,stiff:0}); [11.6,4.2,-3.4,-10.4].forEach(z=>leg(L,z)); [-.62,.62].forEach(o=>L.push([bg([RX+o,ry(RZ0)+.12,RZ0],[RX+o,ry(-1)+.12,-1],.15,.15,4),[46,50,54]]));
  bb(L,RX-1.6,RX+1.6,0,1.3,RZ0-1.2,RZ0+1.6,[196,202,204]);
  // arch: back two thirds sheeted, front bay still ribs with scaffold at the door end
  block(AX0,AX1,AZ0,AZ1,0,.4,m.slab); solid(AZ0+.2,AZ1-7,0,m.clad); vault(AX0,AX1,AZ0,AZ1-7,AE,AR,'z',m.clad,{n:14,ends:0}); skin(face('x',AX1),AZ0+.1,AZ1-.1,.05,AE,{...panels}); [AX0,AX1-.8].forEach(x=>block(x,x+.8,AZ1-7,AZ1,.4,AE,m.slab));
  for(let z=AZ1-6.2;z<=AZ1-.6;z+=2.8) for(let i=0;i<14;i++){ const t0=i/14*PI,t1=(i+1)/14*PI,p=t=>[AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),z]; L.push([bg(p(t0),p(t1),.2,.2,4),shade(PRIMER[0],.1)]); }
  [.5,1.2,1.9,2.64].forEach(t=>L.push([bg([AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),AZ1-7],[AC-Math.cos(t)*(AH-.2),AE+Math.sin(t)*(AR-.2),AZ1-.6],.12,.12,4),shade(PRIMER[2],.1)]));
  lattice(L,[MX,0,MZ],[MX,13.6,MZ],[1,0,0],[0,0,1],.42,[206,212,214],.08); bb(L,MX-1.0,MX+1.0,0,.4,MZ-1.0,MZ+1.0,[170,168,162]); mesh(L);
  scaffold(face('z',AZ1),AX0+1.2,AX1-1.2,6.6,.3);
  // shelter closed in
  block(GX0,GX1,GZ0,GZ1,GF,GF+GH,m.slab); [[GX0+.3,GZ0+.3],[GX1-.3,GZ0+.3],[GX0+.3,GZ1-.3],[GX1-.3,GZ1-.3]].forEach(([x,z])=>H.bx(x-.3,x+.3,0,GF,z-.3,z+.3,m.steel)); skin(face('x',GX1),GZ0+.05,GZ1-.05,GF+.05,GF+GH-.05,{tw:1.2}); skin(face('z',GZ1),GX0+.05,GX1-.05,GF+.05,GF+GH-.05,{tw:1.2,holes:[[GX0+3.2,GX1-.8,GF+1.4,GF+2.6]]}); glaze(face('z',GZ1),GX0+3.2,GX1-.8,GF+1.4,GF+2.6,3,1,{warm:.3});
  H.bx(GX0-.15,GX1+.15,GF+GH,GF+GH+.25,GZ0-.15,GZ1+.15,m.steel); unit(GX0+1.6,GF+GH+.25,GZ0+1.4,2.0,.9,2.0,1);
  { const WX0=14.8,WX1=18.0,WZ0=-15.2,WZ1=-4.6,WH=4.0; block(WX0,WX1,WZ0,WZ1,0,WH,m.slab); skin(face('x',WX1),WZ0+.05,WZ1-.05,.05,WH-.05,{tw:1.2,holes:[[WZ0+1.2,WZ0+4.6,0,3.3]]}); skin(face('z',WZ1),WX0+.05,WX1-.05,.05,WH-.05,{tw:1.2}); H.bx(WX0-.15,WX1+.15,WH,WH+.25,WZ0-.15,WZ1+.15,m.steel); }
  shop(H,'b3'); siteboard(AX1+1.2,AZ1+2.4,0);
},

// 1: hit: rail broken at the middle leg with the top half dropped, arch torn open, drone wreck burning
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI,lattice}=H, {truss,leg,drone,solid,girder}=kit(H), BC=[[84,80,76],[70,66,62],[96,92,88]];
  scorch(-17.8,15.4,-17.2,17.4);
  // rail: low half standing, upper half snapped off and lying across its last leg
  const L=[]; girder(L,RZ0,-1.2,{cols:BC,top:[110,106,100],guides:0,stiff:0}); [11.6,4.2].forEach(z=>leg(L,z,[84,80,76])); [-10.4].forEach(z=>leg(L,z,[84,80,76],6.4));
  L.push([bg([RX+.6,1.0,-2.2],[RX+1.6,5.6,RZ1+.6],1.0,1.0,4),[74,70,66]]); bb(L,RX-1.1,RX+1.1,.0,1.6,RZ1-.6,RZ1+1.4,[90,86,82]); bb(L,RX-1.6,RX+1.6,0,1.1,RZ0-1.2,RZ0+1.6,[86,82,78]);
  // arch: back half still curved and burnt, front ribs bent, door end ragged
  block(AX0,AX1,AZ0,AZ1,0,.4,m.deck); for(let z=AZ0+.8;z<=AZ1-.6;z+=(AZ1-AZ0-1.4)/5){ const k=(z-AZ0)/(AZ1-AZ0),n=k<.45?14:k<.8?7:4; for(let i=0;i<n;i++){ const t0=i/14*PI,t1=(i+1)/14*PI,sag=k>.45?(i/14)*2.4:0,p=(t,s)=>[AC-Math.cos(t)*(AH+.25),AE+Math.sin(t)*(AR+.25)-s,z]; L.push([bg(p(t0,sag),p(t1,sag+.4*(k>.45)),.2,.2,4),[90,84,78]]); } }
  for(let z=AZ0+.3;z<AZ0+8.6;z+=1.45) for(let i=0;i<12;i++){ if(H.R()<.25) continue; const t=(i+.5)/14*PI,x=AC-Math.cos(t)*AH,y=AE+Math.sin(t)*AR; L.push([H.at(H.GEO(2.2,.22,1.3),x,y,z+.7,0,0,t-PI/2),shade(pick(BC),.3)]); }
  mesh(L); broken(face('x',AX1),AZ0,AZ1,()=>AE+.6,{t:.3}); broken(face('z',AZ0+.4),AX0,AX1,s=>archY(s)*.85);
  rubble(AX0+.6,AX1-.6,AZ0+6,AZ1+1,2.4,120,{ember:.1}); drone(AC+.6,.9,AZ1+2.2,-PI/2+.3,-.08,{burnt:1});
  // shelter burnt out, mast bent over
  block(GX0,GX1,GZ0,GZ1,0,GF+.3,m.dark); broken(face('x',GX1),GZ0,GZ1,s=>GF+GH-1-(s-GZ0)*.3); broken(face("z",GZ1),GX0,GX1,s=>GF+GH-.6-Math.abs(s-(GX0+GX1)/2)*.3); broken(face('x',GX0+.4),GZ0,GZ1,()=>GF+GH-.4); broken(face('z',GZ0+.4),GX0,GX1,()=>GF+GH-.8);
  { const M=[]; lattice(M,[MX,0,MZ],[MX,7.2,MZ],[1,0,0],[0,0,1],.42,[110,108,104],.08); lattice(M,[MX,7.2,MZ],[MX+5.2,4.6,MZ+1.8],[0,1,0],[0,0,1],.42,[110,108,104],.08); bb(M,MX-1.0,MX+1.0,0,.4,MZ-1.0,MZ+1.0,[110,106,100]); mesh(M); trim(face('x',GX1),GZ0+.4,GZ0+2.6,GF+GH-1.8,.3); }
  rubble(GX0+.2,GX1-.2,GZ0+.2,GZ1-.2,1.6,50,{ember:.1});
  { const WX0=14.8,WX1=18.0,WZ0=-15.2,WZ1=-4.6,WH=4.0; block(WX0,WX1,WZ0,WZ1,0,.4,m.dark); broken(face('x',WX1),WZ0,WZ1,z=>WH-.6-Math.abs(z+10)*.35); broken(face('z',WZ1),WX0,WX1,()=>WH-1.2); broken(face('x',WX0+.4),WZ0,WZ1,()=>WH-.4); rubble(WX0+.2,WX1-.2,WZ0+.2,WZ1-.2,1.4,40,{ember:.1}); }
  shop(H,'d1');
  function archY(x){ return AE+AR*.95*Math.sqrt(Math.max(0,1-((x-AC)/(AH*.96))**2)); }
},

// 2: low heap: the arch is a ring of rubble with one bent rib, the fallen rail lies on its footings
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,lattice,PI}=H;
  scorch(-17.8,15.4,-17.2,17.4); block(AX0,AX1,AZ0,AZ1,0,.35,m.deck); rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,2.2,190); rubble(GX0-.4,GX1+.4,GZ0-.4,GZ1+.4,1.4,60); rubble(14.6,18.0,-15.4,-4.4,1.2,50); shop(H,'d2');
  const L=[]; L.push([H.at(H.GEO(2.0,1.4,RZ0-RZ1-4),RX+.3,.7,(RZ0+RZ1)/2,0,.04,.12),[80,76,72]]); [11.6,4.2,-3.4,-10.4].forEach(z=>[-1,1].forEach(s=>bb(L,RX+s*2.6-.5,RX+s*2.6+.5,0,.35,z-.5,z+.5,[110,106,100])));
  for(let i=0;i<6;i++){ const t0=i/14*PI,t1=(i+1)/14*PI,p=t=>[AC-Math.cos(t)*(AH+.25),.4+Math.sin(t)*2.2,AZ0+2+t*1.4]; L.push([bg(p(t0),p(t1),.2,.2,4),[96,88,80]]); }
  bb(L,MX-1.0,MX+1.0,0,.4,MZ-1.0,MZ+1.0,[110,106,100]); lattice(L,[MX,.45,MZ],[MX+7,.6,MZ+2],[0,1,0],[0,0,1],.4,[104,102,98],.08); mesh(L);
}});
}
