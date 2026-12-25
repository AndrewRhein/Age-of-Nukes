// Chinese drone facility (cn-droneBase), 4 × 4 tiles: the same plan as `droneBase`. Kept: the wide maintenance hangar with its open end door
// and the long-wing drone parked nose out on the apron, the three-storey control station with white radomes and a dish, the tall lattice mast
// with its turning radar head, and the rail launcher throwing a small drone (same named parts `radar`, `shuttle`, `uav` and the same motion).
// Chinese: the hangar has a green tiled hip-and-gable roof and a red gate, the station a tiled eave round its flat roof, off-white render walls
// with red window frames, a columned porch with lanterns and the board 无人机 (drone); the mast is banded red and white; the drones are a
// Wing Loong type with a raised V tail and wing pylons, and a twin-boom ASN type on the launcher.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-18, HX1=4, HZ0=-17, HZ1=-3, HE=11, HR=3.4;           // maintenance hangar: walls, eaves, roof rise (ridge along x)
const DZ0=-15.2, DZ1=-4.8, DH=8.0, BD=7;                               // hangar door in the +X end
const GX0=-18, GX1=-3, GZ0=1, GZ1=15.5, GF=4.4, GN=3;             // ground control station: plan, floor height, floors
const AX0=HX1, AX1=19, AZ0=-16.6, AZ1=-3.4;                       // apron in front of the hangar door
const PX=9.4, PZ=-10, PS=1.3;                                    // parked surveillance drone: nose point x, centre line z, scale
const MX=1.2, MZ=11.6, MH=33, MW=.9;                              // comms mast: foot, height, half width at the foot
const LX0=6.8, LX1=15.8, LZ=7.2, LY0=1.9, LY1=4.6;                // launcher rail: low end, high end, line, heights

// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  hangar:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:4.9,over:.95,lift:1.1,flare:.15,tg:.36,ins:3.0,kind:'hipgable',ax:'x',tw:1.05,th:1.1,...g},
  gcs:{x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GF*GN,h:1.5,run:1.5,over:.9,lift:1.0,flare:.15,kind:'skirt',tw:1.05,th:1.05,...g} }; };
const BREND=[[124,120,112],[104,100,94],[140,136,126],[86,82,78],[68,64,60]];
const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RDM=[[236,238,234],[224,228,226],[244,244,240]];
const SOOT=[[84,78,72],[70,66,62],[96,90,84],[62,58,55]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const ry=x=>LY0+(LY1-LY0)*(x-LX0)/(LX1-LX0), PITCH=Math.atan2(LY1-LY0,LX1-LX0);

function kit(H){
  const C=CN(H), RF=roofs(C), wallp={tw:1.7,th:1.3,cols:C.RENDER,mt:H.m.any}, base={tw:1.8,th:1.0,cols:C.GRANITE,mt:H.m.any}, RD=C.RED[0];
  // red frame round a window band
  const redband=(F,a,b,y0,y1,n)=>{ const L=[]; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,H.shade(RD,.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,H.shade(RD,.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,H.shade([238,228,204],.1)); H.mesh(L); };
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,block,lattice,CONC,YEL,THREE,PI}=H;
  // medium-altitude surveillance drone along +X: slim fuselage, satcom hump, long straight wing, inverted V tail, pusher prop
  const uav=(x,y,z,{s=1,burnt=0,turn=0}={})=>{ const L=[],q=burnt?[72,68,64]:[196,200,200],d=burnt?[48,46,44]:[142,148,150],k=a=>shade(a,.05);
    L.push([at(cy(.42,.3,5.6,12),-1.3,0,0,0,0,PI/2),k(q)],[at(new THREE.SphereGeometry(.5,12,8).scale(2.0,1.25,1.08),1.5,.14,0),k(q)],[at(cy(.3,.18,1.2,10),-4.6,0,0,0,0,PI/2),k(q)]);
    L.push([at(GEO(.9,.09,13.2),-.6,.34,0),k(q)],[at(GEO(.92,.04,13.2),-.62,.27,0),k(d)]); [-6.5,6.5].forEach(o=>L.push([at(GEO(.6,.12,.2),-.6,.38,o),k(d)]));
    [-1,1].forEach(sg=>L.push([at(GEO(1.05,.08,2.3),-4.7,.85,sg*.82,-sg*.82,0,0),k(q)])); [-6.6,6.6].forEach(o=>L.push([at(GEO(.7,.75,.08),-.7,.66,o),k(burnt?q:[176,52,40])]));
    if(!burnt) [-3.9,-2.4,2.4,3.9].forEach(o=>{ L.push([at(GEO(.5,.26,.1),-.5,.14,o),k(d)],[at(cy(.12,.12,1.5,8),-.4,-.05,o,0,0,PI/2),[94,104,84]],[at(new THREE.ConeGeometry(.12,.3,8),.5,-.05,o,0,0,-PI/2),[60,64,60]]); });
    L.push([at(new THREE.SphereGeometry(.26,10,8),1.1,-.48,0),burnt?[30,30,30]:[52,56,58]]); for(const [a,b] of [[1.2,.42],[-.6,.42],[-.6,-.42]]) L.push([bg([a,-.3,b],[a,-1.05,b*1.25],.04,.04,4),k(d)]);
    [[1.2,0],[-.6,.55],[-.6,-.55]].forEach(([a,b])=>L.push([at(cy(.13,.13,.08,8),a,-1.1,b,PI/2),[30,30,30]]));
    if(!burnt){ L.push([at(GEO(.06,1.8,.12),-5.3,0,0,.6,0,0),[40,42,44]]); bb(L,-.2,.4,.4,.46,-.2,.2,[60,64,66]); }
    const g=mesh(L); g.position.set(x,y,z); g.rotation.y=turn; g.scale.setScalar(s); return g; };
  // small tactical drone for the rail launcher: twin booms, high wing, pusher
  const small=(L,x,y,z,{burnt=0}={})=>{ const q=burnt?[70,66,62]:[190,196,190],d=burnt?[46,44,42]:[150,62,48];
    L.push([at(cy(.22,.18,2.0,10),x,y,z,0,0,PI/2),q],[at(new THREE.SphereGeometry(.24,10,8).scale(1.4,1,1),x+1.05,y,z),q],[at(GEO(.55,.06,4.2),x+.1,y+.24,z),q]);
    [-.5,.5].forEach(o=>L.push([bg([x+.1,y+.2,z+o],[x-1.9,y+.2,z+o],.05,.05,6),d])); L.push([at(GEO(.4,.05,1.2),x-1.95,y+.45,z),q]); [-.5,.5].forEach(o=>L.push([at(GEO(.35,.5,.04),x-1.95,y+.22,z+o),q]));
    if(!burnt) L.push([at(GEO(.04,.9,.08),x-1.08,y,z),[40,42,44]]); };
  // satellite radome: white panelled sphere on a ring base
  const radome=(x,y,z,r,{burnt=0}={})=>{ const L=[],n=14,rows=6,t1=2.25; if(burnt){ for(let j=2;j<rows;j++) for(let i=0;i<n;i++) if((i+j)%3) L.push([at(new THREE.SphereGeometry(r,2,2,i/n*2*PI,2*PI/n*.93,j/rows*t1+.02,t1/rows*.9),x,y+r*.55,z),shade(pick(SOOT),.2)]); mesh(L); return; }
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++) L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.94,j/rows*t1+.015,t1/rows*.93),x,y+r*.55,z),shade(pick(RDM),.12)]);
    L.push([at(cy(r*.62,r*.7,r*.25,16),x,y+r*.12,z),[176,182,186]],[at(cy(r*.75,r*.75,.12,16),x,y+.06,z),DK]); mesh(L); add(new THREE.SphereGeometry(r*.97,20,12,0,2*PI,0,t1),m.black,x,y+r*.55,z); };
  // lattice comms mast with antennas; head=1 adds the turning radar head (group 'radar')
  const mast=(top,{head=1,cols=[188,194,196],tilt=null}={})=>{ const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]);
    if(tilt){ const [A,B]=tilt, d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]], n=Math.hypot(...d), u=[-d[2]/n,0,d[0]/n]; lattice(L,A,B,u,[0,1,0],MW*.7,cols,.12); mesh(L); return; }
    const w=y=>MW*(1-.45*y/MH); for(let y=.6;y<top;y+=4){ const y1=Math.min(top,y+4); lattice(L,[MX,y,MZ],[MX,y1,MZ],[1,0,0],[0,0,1],w(y),Math.round((y-.6)/4)%2?[222,222,214]:[186,54,40],.12); }
    [9,17,25].forEach(y=>{ if(y>top-1) return; bb(L,MX-w(y)-.6,MX+w(y)+.6,y-.1,y+.05,MZ-w(y)-.6,MZ+w(y)+.6,[120,126,130]); [[1,0],[-1,0],[0,1]].forEach(([a,b])=>L.push([at(cy(.32,.32,1.6,8),MX+a*(w(y)+.4),y+1.0,MZ+b*(w(y)+.4)),[226,228,222]])); });
    if(top>20) [[.8,-.8],[-.8,.8]].forEach(([a,b])=>L.push([bg([MX+a*w(21),21,MZ+b*w(21)],[MX+a*2.2,22.2,MZ+b*2.2],.06,.06,4),[60,66,70]],[at(cy(.75,.75,.25,12),MX+a*2.2,22.2,MZ+b*2.2,PI/2,PI/4,0),[226,228,222]]));
    mesh(L); if(top>=MH&&head){ const g=group(MX,MH,MZ); g.name='radar'; const R=[]; R.push([at(cy(.55,.65,.8,12),0,.4,0),[96,100,102]]); for(let i=0;i<10;i++) R.push([at(GEO(.42,.7,.16),0,1.35,-2.6+i*.58),shade([226,228,222],.06)]); bb(R,-.12,.12,1.0,1.7,-2.9,2.9,[150,156,158]); add(H.merge(R),m.any,0,0,0,g);
      add(cy(MW*.6,MW*.6,.6,8),m.team,MX,MH-1.8,MZ); add(new THREE.SphereGeometry(.2,8,6),m.lamp,MX,MH-.1,MZ+.4); } };
  // rail launcher on its trailer: inclined box rail, legs, compressor, yellow shuttle
  const launcher=({burnt=0,shuttle=1}={})=>{ const L=[],F=burnt?[56,54,52]:[96,104,80],Rl=burnt?[64,62,60]:[176,182,186],len=(LX1-LX0)/Math.cos(PITCH);
    bb(L,LX0-1.0,LX0+4.4,.7,1.1,LZ-1.25,LZ+1.25,F); [LX0-.2,LX0+3.4].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.55,.55,.42,12),x,.55,LZ+s*1.35,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.26,.26,.48,10),x,.55,LZ+s*1.35,PI/2),[120,118,110]]); }));
    bb(L,LX0-.9,LX0+1.6,1.1,2.4,LZ-1.1,LZ+1.1,burnt?F:[196,202,204]); bb(L,LX0-.95,LX0+1.65,2.4,2.55,LZ-1.15,LZ+1.15,DK);
    const g=GEO(len,.55,.9); g.rotateZ(PITCH); g.translate((LX0+LX1)/2,(LY0+LY1)/2-.3,LZ); L.push([g,Rl]); [-.3,.3].forEach(o=>{ const t=GEO(len,.1,.1); t.rotateZ(PITCH); t.translate((LX0+LX1)/2,(LY0+LY1)/2+.03,LZ+o); L.push([t,[60,64,66]]); });
    [LX0+5.6,LX1-1.0].forEach(x=>[-1,1].forEach(s=>L.push([bg([x,0,LZ+s*1.1],[x,ry(x)-.55,LZ+s*.3],.08,.08,4),F])));
    if(!burnt) [LX1-.3].forEach(x=>{ bb(L,x-.3,x+.4,ry(x)-.5,ry(x)+.4,LZ-.6,LZ+.6,[222,160,38]); });
    mesh(L); if(!shuttle) return;
    // shuttle and the drone it throws, at the low end of the rail; the anim moves them along it
    const sg=group(0,0,0); sg.name='shuttle'; const S=[]; const x=LX0+1.0; S.push([at(GEO(1.2,.4,1.0),x,ry(x)+.18,LZ,0,0,PITCH),[222,160,38]]); add(H.merge(S),m.any,0,0,0,sg);
    const ug=group(0,0,0); ug.name='uav'; const U=[]; small(U,x+.2,ry(x)+.75,LZ); add(H.merge(U),m.any,0,0,0,ug); };
  return {C,RF,wallp,base,RD,redband,uav,small,radome,mast,launcher};
}

registerBuilding({ id:'cn-droneBase', name:'Chinese Drone Facility', role:'Builds and launches drones · 4 × 4 tiles', dist:106, ty:12, seed:385,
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
  const K=kit(H), {C,RF,wallp,base,RD,redband}=K, lamp=(L,Q,F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- maintenance hangar: off-white walls on a granite plinth, green hip-and-gable roof, red gate at the open door ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0)), c=(HZ0+HZ1)/2;
    block(HX0,HX1-BD,HZ0,HZ1,0,HE,m.slab); block(HX1-BD,HX1,HZ0,DZ0,0,HE,m.slab); block(HX1-BD,HX1,DZ1,HZ1,0,HE,m.slab); block(HX1-BD,HX1,DZ0,DZ1,DH,HE,m.slab); C.tileroof({...RF.hangar,beasts:1});
    // the bay behind the door: lit interior walls, floor markings
    bx(HX1-BD,HX1-BD+.1,0,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,DH-.1,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,0,DH,DZ0,DZ0+.1,m.inC); bx(HX1-BD,HX1,0,DH,DZ1-.1,DZ1,m.inC); bx(HX1-BD,HX1,0,.05,DZ0,DZ1,m.deck);
    const hz=[[HX0+1,HX1-1,5.4,7.7],[-5.8,-1.6,0,3.7]], hx=[[DZ0-.4,DZ1+.4,0,DH+.4]]; skin(FZ,HX0+.1,HX1-.1,.05,1.2,{...base,holes:hz}); skin(FZ,HX0+.1,HX1-.1,1.2,HE-.05,{...wallp,holes:hz}); glaze(FZ,HX0+1.3,HX1-1.3,5.8,7.4,15,1,{warm:.22,fr:0}); redband(FZ,HX0+1.3,HX1-1.3,5.8,7.4,7);
    skin(BX,HZ0+.1,HZ1-.1,.05,HE-.05,wallp); skin(BZ,HX0+.1,HX1-.1,.05,HE-.05,wallp);
    skin(FX,HZ0+.1,HZ1-.1,.05,1.2,{...base,holes:hx}); skin(FX,HZ0+.1,HZ1-.1,1.2,HE-.05,{...wallp,holes:hx});
    // the door: lift door bunched up under a painted beam, red columns, hazard jambs
    { const L=[]; for(let i=0;i<4;i++) FX.bb(L,DZ0,DZ1,DH-.1,DH+.3,.1+i*.18,.3+i*.18,shade([176,182,176],.15)); C.painted(L,FX,DZ0-1.5,DZ1+1.5,DH+.35,DH+1.25,0,1.0); FX.bb(L,DZ0-1.5,DZ1+1.5,DH+1.25,DH+1.45,0,1.15,shade(RD,.1)); mesh(L); } C.pillars([[HX1+.6,DZ0-1.05],[HX1+.6,DZ1+1.05]],0,DH+.35,.36);
    hazard(FX,DZ0-.6,DZ0,0,DH+.3,0,.5,1); hazard(FX,DZ1,DZ1+.6,0,DH+.3,0,.5,1); { const Q=[]; [[HX1-2.5,DH-.6],[HX1-5,DH-.6]].forEach(([x,y])=>bb(Q,x-.2,x+.2,y,y+.15,DZ0+1,DZ1-1,LT)); mesh(Q,m.sign); }
    // a second drone inside on its maintenance stand, nose to the door
    K.uav(HX1-3.0,1.25,c-.2,{s:1.0}); { const L=[]; [[HX1-2.6,c-1.4],[HX1-2.6,c+1.0]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,.12,z-.3,z+.3,YEL)); for(let k=0;k<3;k++) bb(L,HX1-BD+.4,HX1-BD+1.4,0,2.2,DZ0+.6+k*1.6,DZ0+1.8+k*1.6,shade(RD,.2)); mesh(L); }
    C.reddoors(FZ,-3.7,2.2,2.9); C.pent(FZ,-5.7,-1.7,3.4,1.4,{cols:C.GREEN_TILE,h:.7,tw:.75,th:.75}); { const L=[],Q=[]; [HX0+.35,-10.7,-7.2,-.2,HX1-.35].forEach(s=>FZ.bb(L,s-.3,s+.3,0,HE-.5,0,.4,shade(RD,.12))); [HZ0+.35,HZ1-.35].forEach(s=>FX.bb(L,s-.3,s+.3,0,HE-.5,0,.4,shade(RD,.12)));
      [-14.4,-9].forEach(x=>lamp(L,Q,FZ,x,4.4)); [-16.2,-6.6].forEach(x=>H.pipe(L,[[x,HE,HZ1+.35],[x,.2,HZ1+.35]],.12,W)); mesh(L); mesh(Q,m.sign); } }

  // ---------- apron: concrete pad with taxi line and edge lights, the parked surveillance drone, ground power cart ----------
  { block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); const L=[],Q=[],c=(AZ0+AZ1)/2; for(let i=0;i<6;i++) for(let j=0;j<4;j++) bb(L,AX0+i*(AX1-AX0)/6+.04,AX0+(i+1)*(AX1-AX0)/6-.04,.25,.32,AZ0+j*(AZ1-AZ0)/4+.04,AZ0+(j+1)*(AZ1-AZ0)/4-.04,shade([166,164,158],.12));
    for(let x=AX0+.6;x<AX1-.5;x+=1.6) bb(L,x,x+.9,.32,.35,c-.12,c+.12,YEL); for(let x=AX0+1;x<AX1;x+=3) [AZ0+.3,AZ1-.3].forEach(z=>{ L.push([at(cy(.12,.14,.35,8),x,.42,z),[200,200,196]]); Q.push([at(new THREE.SphereGeometry(.13,8,6),x,.66,z),[110,190,255]]); });
    mesh(L); mesh(Q,m.sign); K.uav(PX+5.2,1.22,PZ,{s:PS});
    const P=[]; bb(P,AX1-4.6,AX1-2.4,.25,1.5,AZ1-2.4,AZ1-1.0,[222,160,38]); bb(P,AX1-4.7,AX1-2.3,1.5,1.62,AZ1-2.5,AZ1-.9,DK); H.wheels(P,[[AX1-4.2,AZ1-2.5],[AX1-2.8,AZ1-2.5],[AX1-4.2,AZ1-.9],[AX1-2.8,AZ1-.9]],.3,.2); P.push([bg([AX1-3.5,1.0,AZ1-2.4],[PX+4,.6,PZ+1.2],.05,.05,4),[30,30,30]]);
    drum(P,AX0+1.2,AZ0+.2,BLU); drum(P,AX0+2.4,AZ0+.4,RED); mesh(P); }

  // ---------- ground control station: three storeys, red window frames, tiled eave round the roof with radomes and a dish ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), H2=GF*GN, BX=flip(face('x',GX0)), BZ=flip(face('z',GZ0)), dz=GZ0+2.7, fl=[...Array(GN).keys()];
    block(GX0,GX1,GZ0,GZ1,0,H2,m.slab); const hx=fl.map(f=>[f?GZ0+1.0:GZ0+5.4,GZ1-3.2,f*GF+1.0,f*GF+3.6]), hz=fl.map(f=>[GX0+1.0,GX1-1.0,f*GF+1.0,f*GF+3.6]), hd=[[dz-1.5,dz+1.5,0,3.2]];
    skin(FX,GZ0+.1,GZ1-.1,.05,1.0,{...base,holes:hd}); skin(FX,GZ0+.1,GZ1-.1,1.0,H2-.05,{...wallp,holes:hx.concat(hd)}); skin(FZ,GX0+.1,GX1-.1,.05,1.0,base); skin(FZ,GX0+.1,GX1-.1,1.0,H2-.05,{...wallp,holes:hz}); skin(BX,GZ0+.1,GZ1-.1,.05,H2-.05,wallp); skin(BZ,GX0+.1,GX1-.1,.05,H2-.05,wallp);
    hx.forEach(([a,b,y0,y1])=>{ const n=Math.round((b-a)/1.25); glaze(FX,a+.2,b-.2,y0+.3,y1-.3,n,1,{warm:.12,fr:0}); redband(FX,a+.2,b-.2,y0+.3,y1-.3,Math.round(n/2)); }); hz.forEach(([a,b,y0,y1])=>{ glaze(FZ,a+.2,b-.2,y0+.3,y1-.3,10,1,{warm:.12,fr:0}); redband(FZ,a+.2,b-.2,y0+.3,y1-.3,5); });
    const L=[]; for(let f=1;f<GN;f++){ FX.bb(L,GZ0,GZ1,f*GF-.16,f*GF+.16,0,.6,[206,198,176]); FZ.bb(L,GX0,GX1,f*GF-.16,f*GF+.16,0,.6,[206,198,176]); } [GZ0+.3,GZ1-.3].forEach(s=>FX.bb(L,s-.3,s+.3,0,H2-.6,0,.5,shade(RD,.12))); [GX0+.3,GX1-.3].forEach(s=>FZ.bb(L,s-.3,s+.3,0,H2-.6,0,.5,shade(RD,.12))); mesh(L);
    // porch: doors under a small tiled roof on red columns; vertical board at the sunny corner
    C.reddoors(FX,dz,2.2,2.8); C.pent(FX,dz-2.4,dz+2.4,3.6,2.4,{cols:C.GREEN_TILE,h:1.2,tw:.8,th:.8,band:1}); C.pillars([[GX1+1.9,dz-1.9],[GX1+1.9,dz+1.9]],0,3.7,.24); C.lanterns(FX,[dz-1.35,dz+1.35],2.6,{r:.36,d:1.9});
    C.vsign(FX,GZ1-1.85,11.7,'无人机',{size:1.9});
    const ry=C.tileroof({...RF.gcs,brackets:1}).top;
    K.radome(-13.7,ry,5.4,2.5); K.radome(-14.2,ry,11.4,2.0); K.radome(-9.0,ry,12.0,1.7); dishAt(-7.6,ry+.4,5.6,2.3,PI*.25,.7); { const D=[]; bb(D,-8.8,-6.4,ry,ry+.4,4.4,6.8,[150,156,158]); mesh(D); }
    unit(-5.9,ry,9.4,1.8,1.0,1.8,1); C.solarheater(-10.6,ry,8.4,{n:1,w:2.2});
    // cable trays from the station to the mast
    const T=[]; T.push([bg([GX1,H2-2.2,MZ],[MX-.8,H2-2.2,MZ],.14,.14,4),[96,100,102]]); [GX1+1.2,MX-1.4].forEach(x=>T.push([bg([x,0,MZ],[x,H2-2.2,MZ],.08,.08,4),[150,156,158]])); mesh(T); }

  // ---------- comms mast with the radar head, launcher on the apron ----------
  K.mast(MH); K.launcher();
  { const L=[]; bb(L,LX0-1.4,LX1+.6,0,.2,LZ-2.0,LZ+2.0,[160,158,152]); for(let x=LX0-1.2;x<LX1+.4;x+=1.0) bb(L,x,x+.5,.2,.23,LZ+1.7,LZ+1.9,(x*2|0)%2?[30,30,30]:[222,170,40]); mesh(L);
    const P=[]; for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(P,LX0+5.2+j*1.3,LX0+6.3+j*1.3,.2+k*.55,.7+k*.55,LZ-1.9+.1,LZ-1.9+.9,shade([120,128,96],.15)); mesh(P); }
  tufts([[HX0-.6,HZ1+.6],[AX1+.4,AZ0-.4],[GX0-.6,GZ1+.6],[LX1+.6,LZ+2.2],[MX+2,MZ+2.4]]);
},

// 1: slabs, the first wall lift on the hangar's shaded side, mast footing with its first section, frames and sheets on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,shade,pick,PRIMER,YEL,lattice}=H, {C,RF,wallp,base,RD}=kit(H);
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  skin(face('z',HZ1),HX0+.1,HX1-.1,.05,1.2,base); skin(face('z',HZ1),HX0+.1,HX1-.1,1.2,2.0,wallp); block(HX0,HX1,HZ1-.5,HZ1,.5,2.0,m.slab);
  const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]); lattice(L,[MX,.6,MZ],[MX,4.6,MZ],[1,0,0],[0,0,1],MW,[186,54,40],.12);
  [[7,8.6],[9.6,8.6],[-15.6,4],[-15.6,6.6]].forEach(([x,z])=>{ const y=x<GX1?.5:0; bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,shade(pick(C.GREEN_TILE),.25)); }); for(let i=0;i<4;i++) L.push([H.at(H.cy(.36,.36,7,10),9,.38+(i>>1)*.68,12+(i%2)*.8,0,0,Math.PI/2),shade(RD,.15)]);
  [HX0+.3,-10.7,-3.3,HX1-.3].forEach(x=>[HZ0+.3,HZ1-.3].forEach(z=>bb(L,x-.25,x+.25,.5,3.2,z-.25,z+.25,shade(pick(PRIMER),.2))));
  for(let k=0;k<6;k++) bb(L,-12,-4,.5+k*.3,.76+k*.3,6,8.2,shade(pick(CONC),.2)); for(let i=0;i<8;i++) bb(L,-10,-2,.5+(i>>1)*.36,.82+(i>>1)*.36,-12+(i%2)*.7,-11.58+(i%2)*.7,shade(pick(PRIMER),.3));
  for(let k=0;k<6;k++) bb(L,AX0+3,AX0+9,.25+k*.2,.42+k*.2,-8,-5.6,shade([176,182,186],.15)); [[AX1-.4,AZ1+.4],[GX1+.6,GZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  siteboard(GX1+1.4,GZ1-1.6,0);
},

// 2: hangar frame with its rafters and the first wall sheets, GCS frame on both floors, mast half high
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER}=H, K=kit(H), {C,RF,wallp,base,RD,redband}=K;
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HE,{nx:5,nz:2,floors:1}); C.roofframe(RF.hangar); C.pillars([[HX1+.6,DZ0-1.05],[HX1+.6,DZ1+1.05]],.2,DH+.35,.36);
  skin(face('z',HZ1),HX0+.1,HX1-.1,.05,1.2,base); skin(face('z',HZ1),HX0+.1,HX1-.1,1.2,2.0,wallp); block(HX0,HX1,HZ1-.5,HZ1,.5,2.0,m.slab); skin(face('z',HZ1),HX0+.1,-8,2.05,HE-.05,wallp); scaffold(face('z',HZ1),-7.6,HX1-.4,HE-1.4);
  steelframe(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,GF*GN,{nx:4,nz:4,floors:GN}); C.roofframe({...RF.gcs,deck:0}); skin(flip(face('x',GX0)),GZ0+.1,GZ1-.1,.05,GF,wallp); skin(face('z',GZ1),GX0+.1,GX1-.1,.05,1.0,base); skin(face('x',GX1),GZ0+.1,GZ1-.1,.05,1.0,base);
  K.mast(16,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 3: hangar closed in with half its roof on and no door, GCS clad without radomes, mast at full height without its radar head
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,flat,trim,glaze,gable,roof,mesh,bb,bg,bx,shade,pick,PRIMER}=H, K=kit(H), {C,RF,wallp,base,RD,redband}=K;
  const FX=face('x',HX1), FZ=face('z',HZ1), hz=[[HX0+1,HX1-1,5.4,7.7]], hx=[[DZ0-.4,DZ1+.4,0,DH+.4]];
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); skin(FZ,HX0+.1,HX1-.1,.05,1.2,base); skin(FZ,HX0+.1,HX1-.1,1.2,HE-.05,{...wallp,holes:hz}); glaze(FZ,HX0+1.3,HX1-1.3,5.8,7.4,15,1,{warm:.05,fr:0}); redband(FZ,HX0+1.3,HX1-1.3,5.8,7.4,7); skin(FX,HZ0+.1,HZ1-.1,.05,1.2,{...base,holes:hx}); skin(FX,HZ0+.1,HZ1-.1,1.2,HE-.05,{...wallp,holes:hx}); bx(HX1-1.2,HX1+.05,0,DH,DZ0,DZ1,m.black);
  skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HE-.05,wallp); skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HE-.05,wallp); C.pillars([[HX1+.6,DZ0-1.05],[HX1+.6,DZ1+1.05]],0,DH+.35,.36);
  // roof tiled over the far half, rafters and boards still bare on the near one
  C.roofframe({...RF.hangar,part:.55}); scaffold(FZ,-6,HX1,HE-2);
  const H2=GF*GN, G1=face('x',GX1), G2=face('z',GZ1), fl=[...Array(GN).keys()], gx=fl.map(f=>[f?GZ0+1.0:GZ0+5.4,GZ1-3.2,f*GF+1.0,f*GF+3.6]), gz=fl.map(f=>[GX0+1.0,GX1-1.0,f*GF+1.0,f*GF+3.6]);
  block(GX0,GX1,GZ0,GZ1,0,H2,m.slab); skin(G1,GZ0+.1,GZ1-.1,.05,1.0,base); skin(G1,GZ0+.1,GZ1-.1,1.0,H2-.05,{...wallp,holes:gx}); skin(G2,GX0+.1,GX1-.1,.05,1.0,base); skin(G2,GX0+.1,GX1-.1,1.0,H2-.05,{...wallp,holes:gz}); gx.forEach(([a,b,c,d])=>G1.bx(a,b,c,d,0,.08,m.black)); gz.forEach(([a,b,c,d],f)=>{ if(f<2){ glaze(G2,a+.2,b-.2,c+.3,d-.3,10,1,{warm:.05,fr:0}); redband(G2,a+.2,b-.2,c+.3,d-.3,5); } else G2.bx(a,b,c,d,0,.08,m.black); }); C.roofframe({...RF.gcs,part:(sd)=>sd===1||sd===3});
  block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); K.mast(MH,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 1: hit hard: hangar roof gone and walls torn, the parked drone burnt on the apron, radomes split open, the mast folded over
destroyed1(H){
  const {m,block,face,rubble,scorch,trim,mesh,bb,steelframe,lattice}=H, K=kit(H), {C,RF}=K, broken=(F,a,b,h)=>H.broken(F,a,b,h,{cols:BREND});
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); block(AX0,AX1,AZ0,AZ1,0,.25,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>s>-9&&s<-4?2:HE-2.5-Math.abs(s+6)*.25); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>HE+.5-Math.abs(s+10)*.3); broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>HE-1.5); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:6-Math.abs(s+10)*.2);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:5,nz:2,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.4,200,{ember:.12}); trim(face('z',HZ1),HX0+.2,-12,HE-4,.3);
  C.brokenroof({...RF.hangar,y:8.4,h:4.4,sag:1.3,keep:.42,drop:8.4}); C.tilefall(HX0+3,HX1+2,HZ1+.3,HZ1+3,60,C.GREEN_TILE); C.tilefall(HX1,HX1+5,DZ0,DZ1,40,C.GREEN_TILE,.5); { const L=[]; [[DZ0-1.05,7.6],[DZ1+1.05,4.4]].forEach(([z,h])=>L.push([H.at(H.cy(.33,.36,h,10),HX1+.6,h/2,z),[96,36,29]])); mesh(L); }
  K.uav(PX+5.2,.5,PZ,{s:PS,burnt:1});
  block(GX0,GX1,GZ0,GZ1,0,.5,m.rub); broken(face('x',GX1),GZ0,GZ1,s=>5.5+Math.sin(s)*1.4); broken(face('z',GZ1),GX0,GX1,s=>s>-10?3.2:6.8); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>7.5); broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>7.8); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,140,{ember:.1});
  C.brokenroof({...RF.gcs,y:6.6,h:1.4,sag:.9,keep:.45,drop:6.6}); C.tilefall(GX1,GX1+3,GZ0+1,GZ1-3,40,C.GREEN_TILE); K.radome(-13.7,6.2,5.4,2.5,{burnt:1});
  K.mast(0,{tilt:[[MX+.4,9,MZ],[MX+13.5,.9,MZ+3.2]],cols:[118,58,48]}); { const L=[]; lattice(L,[MX,.6,MZ],[MX,9,MZ],[1,0,0],[0,0,1],MW*.85,[118,58,48],.11); mesh(L); }
  K.launcher({burnt:1,shuttle:0});
},

// 2: low heap: the drone's tail and wing on the scorched apron, the mast lying in the rubble, a split radome
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb}=H, K=kit(H), {C,RF}=K, broken=(F,a,b,h)=>H.broken(F,a,b,h,{cols:BREND});
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); block(GX0,GX1,GZ0,GZ1,0,.4,m.rub); block(AX0,AX1,AZ0,AZ1,0,.22,m.rub);
  broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>2.2-Math.max(0,s+4)*.05); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>2.4); broken(face('z',HZ1),HX0,HX1,s=>s<-12?1.6:.7); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.2,260);
  broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>2.0); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>2.2); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,1.8,160); K.radome(-14.6,1.4,6.4,2.5,{burnt:1});
  K.uav(PX+5.2,.3,PZ,{s:PS,burnt:1}).scale.y=.6; K.mast(0,{tilt:[[MX+.8,.9,MZ],[MX+14,.9,MZ+3.2]],cols:[112,56,46]}); rubble(AX0,AX1,AZ0,AZ1,1.0,40);
  C.tilefall(HX0+1,HX1,HZ0+1,HZ1-.5,150,C.GREEN_TILE,1.8); C.tilefall(GX0+1,GX1,GZ0+1,GZ1-.5,70,C.GREEN_TILE,1.4); C.brokenroof({...RF.hangar,x0:-11,x1:-3,z0:-13,z1:-7,y:1.7,h:2.2,sag:1.1,keep:.55,drop:1.7});
}}); }
