// Russian drone facility (ru-droneBase), 4 × 4 tiles: the same plan as `droneBase`. Kept: the gabled hangar open on a lit apron, the control
// station with its radomes and dish, the lattice mast with the turning radar head, the rail launcher and its animation (`radar`, `shuttle`, `uav`).
// Russian: prefab panel walls with open joints, a glazed strip and grey-green sheet above, a seamed grey-green gable with БПЛА over the door,
// green folded gates; a late Soviet panel block with a window in every panel, teal colour panels and a glazed stair strip; a red-and-white mast;
// a slim grey drone with a long straight wing and a V tail on the apron, and a small tractor-propeller scout on the rail.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const HX0=-18, HX1=4, HZ0=-17, HZ1=-3, HE=11, HR=3.4;           // maintenance hangar: walls, eaves, roof rise (ridge along x)
const DZ0=-15.2, DZ1=-4.8, DH=8.0, BD=7;                               // hangar door in the +X end
const GX0=-18, GX1=-3, GZ0=1, GZ1=15.5, GF=4.4, GN=3;             // ground control station: plan, floor height, floors
const AX0=HX1, AX1=19, AZ0=-16.6, AZ1=-3.4;                       // apron in front of the hangar door
const PX=9.4, PZ=-10, PS=1.3;                                    // parked surveillance drone: nose point x, centre line z, scale
const MX=1.2, MZ=11.6, MH=33, MW=.9;                              // comms mast: foot, height, half width at the foot
const LX0=6.8, LX1=15.8, LZ=7.2, LY0=1.9, LY1=4.6;                // launcher rail: low end, high end, line, heights

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], RDM=[[236,238,234],[224,228,226],[244,244,240]];
const SOOT=[[84,78,72],[70,66,62],[96,90,84],[62,58,55]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const GG=[[90,116,104],[80,106,95],[100,127,114],[72,97,87],[95,121,109]], WHITEP=[[224,225,218],[215,217,210],[232,232,225],[207,209,203]], TEAL=[74,146,152], RED=[190,44,34], RW=[234,232,224], GATE=[84,108,98];
const RF={x0:HX0+.1,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,over:.6,kind:'gable',ax:'x',gable:'boards',gcols:GG,cols:GG,snow:0};    // hangar roof
const PW=3, WIN=[1.75,2.1];                                      // control station: panel width, window size
const TEALP=(i,j)=>(i+2*j)%4===1;                                // which panels are coloured
const ry=x=>LY0+(LY1-LY0)*(x-LX0)/(LX1-LX0), PITCH=Math.atan2(LY1-LY0,LX1-LX0);

function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,block,lattice,CONC,YEL,THREE,PI}=H, C=RU(H);
  // medium-altitude surveillance drone along +X: slim fuselage, satcom hump, long straight wing, inverted V tail, pusher prop
  const uav=(x,y,z,{s=1,burnt=0,turn=0}={})=>{ const L=[],q=burnt?[72,68,64]:[158,166,172],d=burnt?[48,46,44]:[104,112,118],k=a=>shade(a,.05);
    L.push([at(cy(.4,.24,6.0,12),-1.5,0,0,0,0,PI/2),k(q)],[at(new THREE.SphereGeometry(.42,12,8).scale(2.1,1.0,1),1.5,.04,0),k(q)],[at(new THREE.SphereGeometry(.34,10,8).scale(2.2,.8,.9),1.1,.26,0),k(d)],[at(cy(.3,.2,1.0,10),-4.3,.06,0,0,0,PI/2),k(d)]);
    // long narrow wing in lapped sections, tapering to the tips; underwing stores; upright V tail
    for(const o of [-1,1]) [[0,2.2,.92],[2.2,4.4,.8],[4.4,6.05,.64],[6.05,6.6,.5]].forEach(([a,b,c],i)=>{ L.push([at(GEO(c,.09,b-a-.03),-.55,.2+i*.05,o*(a+b)/2,o*-.02,0,0),k(i===3&&!burnt?RED:q)]); L.push([at(GEO(c*.24,.05,b-a-.12),-.55-c*.36,.26+i*.05,o*(a+b)/2),k(d)]); });
    if(!burnt) [-1,1].forEach(o=>[1.5,2.6].forEach(z=>L.push([at(cy(.11,.11,1.0,8),-.4,-.06,o*z,0,0,PI/2),k([232,232,226])],[at(GEO(.3,.2,.06),-.5,.08,o*z),k(d)])));
    [-1,1].forEach(sg=>{ L.push([at(GEO(.85,.07,2.1),-4.55,.78,sg*.72,-sg*.78,0,0),k(q)]); L.push([at(GEO(.22,.09,1.9),-4.95,.8,sg*.74,-sg*.78,0,0),k(d)]); });
    L.push([at(new THREE.SphereGeometry(.26,10,8),1.1,-.48,0),burnt?[30,30,30]:[52,56,58]]); for(const [a,b] of [[1.2,.42],[-.6,.42],[-.6,-.42]]) L.push([bg([a,-.3,b],[a,-1.05,b*1.25],.04,.04,4),k(d)]);
    [[1.2,0],[-.6,.55],[-.6,-.55]].forEach(([a,b])=>L.push([at(cy(.13,.13,.08,8),a,-1.1,b,PI/2),[30,30,30]]));
    if(!burnt){ L.push([at(GEO(.06,1.7,.12),-4.86,.06,0,.6,0,0),[40,42,44]]); L.push([bg([-1.4,.3,0],[-1.5,.75,0],.03,.02,4),[60,64,66]]); }
    const g=mesh(L); g.position.set(x,y,z); g.rotation.y=turn; g.scale.setScalar(s); return g; };
  // small tactical drone for the rail launcher: twin booms, high wing, pusher
  const small=(L,x,y,z,{burnt=0}={})=>{ const q=burnt?[70,66,62]:[190,196,194],d=burnt?[46,44,42]:[96,104,108];
    L.push([at(cy(.2,.2,1.5,10),x+.15,y,z,0,0,PI/2),q],[at(cy(.2,.07,1.7,10),x-1.45,y+.03,z,0,0,PI/2),q],[at(new THREE.SphereGeometry(.2,10,8).scale(1.3,1,1),x+.9,y,z),d]);
    L.push([at(GEO(.42,.06,3.6),x+.1,y+.24,z),q]); [-1,1].forEach(o=>L.push([at(GEO(.36,.05,.5),x+.1,y+.36,z+o*1.98,-o*.55,0,0),burnt?q:RED])); L.push([at(GEO(.34,.05,1.3),x-2.1,y+.1,z),q],[at(GEO(.36,.55,.05),x-2.12,y+.34,z),q],[at(cy(.1,.1,.4,8),x+.3,y-.24,z),d]);
    if(!burnt) L.push([at(GEO(.04,.95,.08),x+1.2,y,z),[40,42,44]]); };
  // satellite radome: white panelled sphere on a ring base
  const radome=(x,y,z,r,{burnt=0}={})=>{ const L=[],n=14,rows=6,t1=2.25; if(burnt){ for(let j=2;j<rows;j++) for(let i=0;i<n;i++) if((i+j)%3) L.push([at(new THREE.SphereGeometry(r,2,2,i/n*2*PI,2*PI/n*.93,j/rows*t1+.02,t1/rows*.9),x,y+r*.55,z),shade(pick(SOOT),.2)]); mesh(L); return; }
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++) L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.94,j/rows*t1+.015,t1/rows*.93),x,y+r*.55,z),shade(pick(RDM),.12)]);
    L.push([at(cy(r*.62,r*.7,r*.25,16),x,y+r*.12,z),[176,182,186]],[at(cy(r*.75,r*.75,.12,16),x,y+.06,z),DK]); mesh(L); add(new THREE.SphereGeometry(r*.97,20,12,0,2*PI,0,t1),m.black,x,y+r*.55,z); };
  // lattice comms mast with antennas; head=1 adds the turning radar head (group 'radar')
  const mast=(top,{head=1,cols=[188,194,196],tilt=null}={})=>{ const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]);
    if(tilt){ const [A,B]=tilt, d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]], n=Math.hypot(...d), u=[-d[2]/n,0,d[0]/n]; lattice(L,A,B,u,[0,1,0],MW*.7,cols,.12); mesh(L); return; }
    const w=y=>MW*(1-.45*y/MH); for(let y=.6;y<top;y+=4){ const y1=Math.min(top,y+4); lattice(L,[MX,y,MZ],[MX,y1,MZ],[1,0,0],[0,0,1],w(y),(y/4|0)%2?RW:RED,.12); }
    [9,17,25].forEach(y=>{ if(y>top-1) return; bb(L,MX-w(y)-.6,MX+w(y)+.6,y-.1,y+.05,MZ-w(y)-.6,MZ+w(y)+.6,[120,126,130]); [[1,0],[-1,0],[0,1]].forEach(([a,b])=>L.push([at(cy(.32,.32,1.6,8),MX+a*(w(y)+.4),y+1.0,MZ+b*(w(y)+.4)),[226,228,222]])); });
    if(top>20) [[.8,-.8],[-.8,.8]].forEach(([a,b])=>L.push([bg([MX+a*w(21),21,MZ+b*w(21)],[MX+a*2.2,22.2,MZ+b*2.2],.06,.06,4),[60,66,70]],[at(cy(.75,.75,.25,12),MX+a*2.2,22.2,MZ+b*2.2,PI/2,PI/4,0),[226,228,222]]));
    mesh(L); if(top>=MH&&head){ const g=group(MX,MH,MZ); g.name='radar'; const R=[]; R.push([at(cy(.55,.65,.8,12),0,.4,0),[96,100,102]]); for(let i=0;i<10;i++) R.push([at(GEO(.42,.7,.16),0,1.35,-2.6+i*.58),shade([226,228,222],.06)]); bb(R,-.12,.12,1.0,1.7,-2.9,2.9,[150,156,158]); add(H.merge(R),m.any,0,0,0,g);
      add(cy(MW*.6,MW*.6,.6,8),m.team,MX,MH-1.8,MZ); add(new THREE.SphereGeometry(.2,8,6),m.lamp,MX,MH-.1,MZ+.4); } };
  // rail launcher on its trailer: inclined box rail, legs, compressor, yellow shuttle
  const launcher=({burnt=0,shuttle=1}={})=>{ const L=[],F=burnt?[56,54,52]:[78,98,74],Rl=burnt?[64,62,60]:[176,182,186],len=(LX1-LX0)/Math.cos(PITCH);
    bb(L,LX0-1.0,LX0+4.4,.7,1.1,LZ-1.25,LZ+1.25,F); [LX0-.2,LX0+3.4].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.55,.55,.42,12),x,.55,LZ+s*1.35,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.26,.26,.48,10),x,.55,LZ+s*1.35,PI/2),[120,118,110]]); }));
    bb(L,LX0-.9,LX0+1.6,1.1,2.4,LZ-1.1,LZ+1.1,burnt?F:[92,112,86]); bb(L,LX0-.95,LX0+1.65,2.4,2.55,LZ-1.15,LZ+1.15,DK);
    const g=GEO(len,.55,.9); g.rotateZ(PITCH); g.translate((LX0+LX1)/2,(LY0+LY1)/2-.3,LZ); L.push([g,Rl]); [-.3,.3].forEach(o=>{ const t=GEO(len,.1,.1); t.rotateZ(PITCH); t.translate((LX0+LX1)/2,(LY0+LY1)/2+.03,LZ+o); L.push([t,[60,64,66]]); });
    [LX0+5.6,LX1-1.0].forEach(x=>[-1,1].forEach(s=>L.push([bg([x,0,LZ+s*1.1],[x,ry(x)-.55,LZ+s*.3],.08,.08,4),F])));
    if(!burnt) [LX1-.3].forEach(x=>{ bb(L,x-.3,x+.4,ry(x)-.5,ry(x)+.4,LZ-.6,LZ+.6,[222,160,38]); });
    mesh(L); if(!shuttle) return;
    // shuttle and the drone it throws, at the low end of the rail; the anim moves them along it
    const sg=group(0,0,0); sg.name='shuttle'; const S=[]; const x=LX0+1.0; S.push([at(GEO(1.2,.4,1.0),x,ry(x)+.18,LZ,0,0,PITCH),[222,160,38]]); add(H.merge(S),m.any,0,0,0,sg);
    const ug=group(0,0,0); ug.name='uav'; const U=[]; small(U,x+.2,ry(x)+.75,LZ); add(H.merge(U),m.any,0,0,0,ug); };
    // hangar wall: prefab panels, a glazed strip, grey-green sheet to the eaves
  const hangwall=(F,a,b,{holes=[],strip=1,y1=HE,glass=1}={})=>{ for(const [p,q] of strip?[[a,b]]:[[a,DZ0-.4],[DZ1+.4,b]]) C.panels(F,p,q,.05,5.2,{w:2.75,h:2.55,cols:WHITEP,holes}); if(strip){ if(glass) H.glaze(F,a+.5,b-.5,5.5,7.3,Math.round((b-a)/1.2),1,{warm:.12,fr:0}); else F.bx(a+.5,b-.5,5.5,7.3,0,.06,m.black); const L=[]; for(const [p,q] of [[5.2,5.5],[7.3,7.6]]) F.bb(L,a,b,p,q,0,.42,shade(RW,.06)); const n=Math.round((b-a)/3.6); for(let i=0;i<=n;i++){ const s=a+.35+(b-a-.7)*i/n; F.bb(L,s-.16,s+.16,5.5,7.3,.02,.38,shade(RW,.06)); } mesh(L); } C.boards(F,a,b,strip?7.6:5.2,y1-.05,{vert:1,w:.62,cols:GG,holes}); };
  // green folded gate leaves either side of the opening, red and white jambs
  const jambs=F=>{ const L=[]; for(const [a,b] of [[DZ0-.55,DZ0],[DZ1,DZ1+.55]]) for(let i=0;i<11;i++) F.bb(L,a,b,(DH+.3)*i/11+.01,(DH+.3)*(i+1)/11-.01,0,.5,shade(i%2?RED:RW,.08)); mesh(L); };
  // control station: panel block, one window a panel, some panels in teal
  const block9=(F,a,b,{win=1,holes=[]}={})=>{ const n=Math.round((b-a)/PW); C.panels(F,a,b,.05,GF*GN-.05,{w:PW,h:GF,cols:WHITEP,win:win?WIN:null,holes,accent:(i,j)=>TEALP(i,j)?TEAL:null,warm:.12}); };
  return {C,hangwall,jambs,block9,uav,small,radome,mast,launcher};
}

registerBuilding({ id:'ru-droneBase', name:'Drone Facility (Russia)', role:'Builds and launches drones · 4 × 4 tiles', dist:106, ty:12, seed:385,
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
  { const FX=face('x',HX1), FZ=face('z',HZ1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0)), c=(HZ0+HZ1)/2, gt=z=>HE+HR*(1-Math.abs(z-c)/((HZ1-HZ0)/2))-.25;
    block(HX0,HX1-BD,HZ0,HZ1,0,HE,m.slab); block(HX1-BD,HX1,HZ0,DZ0,0,HE,m.slab); block(HX1-BD,HX1,DZ1,HZ1,0,HE,m.slab); block(HX1-BD,HX1,DZ0,DZ1,DH,HE,m.slab); C.seamroof(RF);
    // the bay behind the door: lit interior walls, floor markings
    bx(HX1-BD,HX1-BD+.1,0,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,DH-.1,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,0,DH,DZ0,DZ0+.1,m.inC); bx(HX1-BD,HX1,0,DH,DZ1-.1,DZ1,m.inC); bx(HX1-BD,HX1,0,.05,DZ0,DZ1,m.deck);
    K.hangwall(FZ,HX0,HX1,{holes:[[-4.9,-2.5,0,3.3]]}); K.hangwall(BX,HZ0,HZ1); K.hangwall(BZ,HX0,HX1); K.hangwall(FX,HZ0,HZ1,{strip:0,holes:[[DZ0-.4,DZ1+.4,0,DH+.4]]});
    // the door: fabric lift door bunched up under the header, dark bay, work lights, hazard jambs
    { const L=[]; for(let i=0;i<4;i++) FX.bb(L,DZ0,DZ1,DH-.1+i*.0,DH+.3+i*.0,.1+i*.18,.3+i*.18,shade(GATE,.15)); FX.bb(L,DZ0-.6,DZ1+.6,DH+.3,DH+.8,0,.9,RW); mesh(L); }
    K.jambs(FX); C.hsign(FX,c,HE+.55,'БПЛА',{size:1.2,pad:.5}); { const Q=[]; [[HX1-2.5,DH-.6],[HX1-5,DH-.6]].forEach(([x,y])=>bb(Q,x-.2,x+.2,y,y+.15,DZ0+1,DZ1-1,LT)); mesh(Q,m.sign); }
    // a second drone inside on its maintenance stand, nose to the door
    K.uav(HX1-3.0,1.25,c-.2,{s:1.0}); { const L=[]; [[HX1-2.6,c-1.4],[HX1-2.6,c+1.0]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,.12,z-.3,z+.3,YEL)); for(let k=0;k<3;k++) bb(L,HX1-BD+.4,HX1-BD+1.4,0,2.2,DZ0+.6+k*1.6,DZ0+1.8+k*1.6,GATE); mesh(L); }
    C.doors(FZ,-3.7,2.0,2.9,{}); { const L=[],Q=[]; [[FZ,HX1-.3,HX1+.05],[FZ,HX0-.05,HX0+.3],[FX,HZ1-.3,HZ1+.05],[FX,HZ0-.05,HZ0+.3]].forEach(([F,a,b])=>F.bb(L,a,b,0,HE-.3,0,.34,RW));
      [-14,-9,1].forEach(x=>{ lamp(L,Q,FZ,x,4.6); }); [DZ0-1.4,DZ1+1.4].forEach(z=>lamp(L,Q,FX,z,DH-.6));  mesh(L); mesh(Q,m.sign); }
    trim(FX,HZ0,HZ1,HE-1.35,.45);
    // ridge vents
    const V=[]; for(let x=HX0+2.4;x<HX1-1;x+=4.2) V.push([at(cy(.42,.5,1.2,10),x,HE+HR+.5,c),shade([198,200,194],.1)],[at(cy(.72,.72,.4,10),x,HE+HR+1.1,c),shade([214,214,206],.1)],[at(cy(.08,.8,.4,10),x,HE+HR+1.5,c),GG[1]]); mesh(V); }

  // ---------- apron: concrete pad with taxi line and edge lights, the parked surveillance drone, ground power cart ----------
  { block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); const L=[],Q=[],c=(AZ0+AZ1)/2; for(let i=0;i<6;i++) for(let j=0;j<4;j++) bb(L,AX0+i*(AX1-AX0)/6+.04,AX0+(i+1)*(AX1-AX0)/6-.04,.25,.32,AZ0+j*(AZ1-AZ0)/4+.04,AZ0+(j+1)*(AZ1-AZ0)/4-.04,shade([166,164,158],.12));
    for(let x=AX0+.6;x<AX1-.5;x+=1.6) bb(L,x,x+.9,.32,.35,c-.12,c+.12,YEL); for(let x=AX0+1;x<AX1;x+=3) [AZ0+.3,AZ1-.3].forEach(z=>{ L.push([at(cy(.12,.14,.35,8),x,.42,z),[200,200,196]]); Q.push([at(new THREE.SphereGeometry(.13,8,6),x,.66,z),[110,190,255]]); });
    mesh(L); mesh(Q,m.sign); K.uav(PX+5.2,1.22,PZ,{s:PS});
    const P=[]; bb(P,AX1-4.6,AX1-2.4,.25,1.5,AZ1-2.4,AZ1-1.0,[92,112,86]); bb(P,AX1-4.7,AX1-2.3,1.5,1.62,AZ1-2.5,AZ1-.9,DK); H.wheels(P,[[AX1-4.2,AZ1-2.5],[AX1-2.8,AZ1-2.5],[AX1-4.2,AZ1-.9],[AX1-2.8,AZ1-.9]],.3,.2); P.push([bg([AX1-3.5,1.0,AZ1-2.4],[PX+4,.6,PZ+1.2],.05,.05,4),[30,30,30]]);
    drum(P,AX0+1.2,AZ0+.2,BLU); drum(P,AX0+2.4,AZ0+.4,RED); mesh(P); }

  // ---------- ground control station: two storeys, dark glazing, radomes and a dish on the roof ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), H2=GF*GN, BX=flip(face('x',GX0)), BZ=flip(face('z',GZ0));
    block(GX0,GX1,GZ0,GZ1,0,H2,m.slab); const dz=GZ0+(GZ1-GZ0)*.1;
    K.block9(FX,GZ0,GZ1,{holes:[[dz-1.1,dz+1.1,0,3.0]]}); K.block9(FZ,GX0,GX1-3); K.block9(BX,GZ0,GZ1); K.block9(BZ,GX0,GX1);
    C.stairtower(FZ,GX1-2.9,GX1-.35,H2-.4,{d:.7,floor:GF/1.5,door:0}); C.doors(FX,dz,1.9,2.7,{}); { const L=[]; FX.bb(L,dz-1.5,dz+1.5,3.0,3.25,0,1.5,RW); FX.bb(L,dz-1.4,dz+1.4,0,.2,0,1.4,[176,174,168]); FX.bb(L,GZ0+.9,GZ0+1.7,4.6,4.62,0,.05,RW); for(const [F,a,b] of [[FX,GZ0,GZ1],[FZ,GX0,GX1],[BX,GZ0,GZ1],[BZ,GX0,GX1]]) for(let f=1;f<GN;f++) for(let k=0;k<5;k++) F.bb(L,a+(b-a)*k/5+.02,a+(b-a)*(k+1)/5-.02,f*GF-.12,f*GF+.12,0,.3,shade([188,188,182],.1)); mesh(L); }
    C.acs(FX,[[GZ1-1.45,GF+.75],[GZ0+4.35,2*GF+.75]]); C.acs(FZ,[[GX0+4.5,GF+.75]]);
    const ry=flat(GX0,GX1,GZ0,GZ1,H2,{p:.8,o:.35}); trim(FX,GZ0,GZ1,H2+.4,.75); trim(FZ,GX0,GX1,H2+.4,.75);
    K.radome(-14.6,ry,4.6,2.5); K.radome(-14.6,ry,11.4,2.1); K.radome(-8.6,ry,12.6,1.8); dishAt(-8.0,ry+.4,5.6,2.4,PI*.25,.7); { const D=[]; bb(D,-9.2,-6.8,ry,ry+.4,4.4,6.8,[150,156,158]); mesh(D); }
    unit(-5.6,ry,9.0,2.0,1.0,2.0,1); unit(-11.4,ry,8.0,1.6,.8,1.6,1);
    // cable trays from the GCS to the mast and the hangar
    const TR=[]; TR.push([bg([GX1,H2-1.4,MZ],[MX-.8,H2-1.4,MZ],.14,.14,4),[96,100,102]]); [GX1+1.2,MX-1.4].forEach(x=>TR.push([bg([x,0,MZ],[x,H2-1.4,MZ],.08,.08,4),[150,156,158]])); mesh(TR); }

  // ---------- comms mast with the radar head, launcher on the apron ----------
  K.mast(MH); K.launcher();
  { const L=[]; bb(L,LX0-1.4,LX1+.6,0,.2,LZ-2.0,LZ+2.0,[160,158,152]); for(let x=LX0-1.2;x<LX1+.4;x+=1.0) bb(L,x,x+.5,.2,.23,LZ+1.7,LZ+1.9,(x*2|0)%2?[30,30,30]:[222,170,40]); mesh(L);
    const P=[]; for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(P,LX0+5.2+j*1.3,LX0+6.3+j*1.3,.2+k*.55,.7+k*.55,LZ-1.9+.1,LZ-1.9+.9,shade([120,128,96],.15)); mesh(P); }
  tufts([[HX0-.6,HZ1+.6],[AX1+.4,AZ0-.4],[GX0-.6,GZ1+.6],[LX1+.6,LZ+2.2],[MX+2,MZ+2.4]]);
},

// 1: slabs, the first wall lift on the hangar's shaded side, mast footing with its first section, frames and sheets on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,shade,pick,PRIMER,YEL,lattice}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  RU(H).panels(face('z',HZ1),HX0,HX1,.05,2.6,{w:2.75,h:2.55,cols:WHITEP}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab);
  const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]); lattice(L,[MX,.6,MZ],[MX,4.6,MZ],[1,0,0],[0,0,1],MW,RED,.12);
  [HX0+.3,-10.7,-3.3,HX1-.3].forEach(x=>[HZ0+.3,HZ1-.3].forEach(z=>bb(L,x-.25,x+.25,.5,3.2,z-.25,z+.25,shade(pick(PRIMER),.2))));
  for(let k=0;k<6;k++) bb(L,-12,-4,.5+k*.3,.76+k*.3,6,8.2,shade(pick(CONC),.2)); for(let i=0;i<8;i++) bb(L,-10,-2,.5+(i>>1)*.36,.82+(i>>1)*.36,-12+(i%2)*.7,-11.58+(i%2)*.7,shade(pick(PRIMER),.3));
  for(let k=0;k<6;k++) bb(L,AX0+3,AX0+9,.25+k*.2,.42+k*.2,-8,-5.6,shade([176,182,186],.15)); [[AX1-.4,AZ1+.4],[GX1+.6,GZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L);
  siteboard(GX1+1.4,GZ1-1.6,0);
},

// 2: hangar frame with its rafters and the first wall sheets, GCS frame on both floors, mast half high
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER}=H, K=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HE,{nx:5,nz:2,floors:1}); K.C.roofframe({...RF,wood:0,step:2.2});
  K.C.panels(face('z',HZ1),HX0,HX1,.05,2.6,{w:2.75,h:2.55,cols:WHITEP}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab); K.C.panels(face('z',HZ1),HX0,-7,2.6,5.2,{w:2.75,h:2.55,cols:WHITEP}); block(HX0,-7,HZ1-.5,HZ1,2.6,5.2,m.slab); scaffold(face('z',HZ1),-7.6,HX1-.4,HE-1.4);
  steelframe(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,GF*GN,{nx:4,nz:4,floors:GN}); block(GX0+.1,GX1-.1,GZ0+.1,GZ1-.1,.5,GF,m.slab); for(const [F,a,b] of [[face('x',GX1),GZ0,GZ1],[face('z',GZ1),GX0,GX1],[flip(face('x',GX0)),GZ0,GZ1]]) K.C.panels(F,a,b,.05,GF,{w:PW,h:GF,cols:WHITEP,win:WIN,accent:(i,j)=>TEALP(i,j)?TEAL:null,warm:0});
  K.mast(16,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 3: hangar closed in with half its roof on and no door, GCS clad without radomes, mast at full height without its radar head
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,flat,trim,glaze,gable,roof,mesh,bb,bg,bx,shade,pick,PRIMER}=H, K=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const FX=face('x',HX1), FZ=face('z',HZ1), c=(HZ0+HZ1)/2, gt=z=>HE+HR*(1-Math.abs(z-c)/((HZ1-HZ0)/2))-.25;
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); K.hangwall(FZ,HX0,HX1,{glass:0}); K.hangwall(FX,HZ0,HZ1,{strip:0,holes:[[DZ0-.4,DZ1+.4,0,DH+.4]]}); bx(HX1-1.2,HX1+.05,0,DH,DZ0,DZ1,m.black);
  K.hangwall(flip(face('x',HX0)),HZ0,HZ1,{glass:0}); K.hangwall(flip(face('z',HZ0)),HX0,HX1,{glass:0});
  // roof sheets over the far half, rafters still bare near the door
  K.C.roofframe({...RF,wood:0,step:2.2,part:.55});
  scaffold(FZ,HX0,HX1,HE-1.2);
  block(GX0,GX1,GZ0,GZ1,0,GF*GN,m.slab); K.block9(face('x',GX1),GZ0,GZ1); K.block9(face('z',GZ1),GX0,GX1-3); K.C.panels(face('z',GZ1),GX1-3,GX1,.05,GF*GN-.05,{w:PW,h:GF,cols:WHITEP}); K.block9(flip(face('x',GX0)),GZ0,GZ1,{win:0}); K.block9(flip(face('z',GZ0)),GX0,GX1,{win:0}); flat(GX0,GX1,GZ0,GZ1,GF*GN,{p:.8,o:.35}); trim(face('z',GZ1),GX0,GX1,GF*GN+.4,.75);
  block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); K.mast(MH,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 1: hit hard: hangar roof gone and walls torn, the parked drone burnt on the apron, radomes split open, the mast folded over
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,steelframe,lattice}=H, K=kit(H), C=K.C, BP={cols:C.burn(WHITEP).concat(C.burn([TEAL]))}, BG={cols:C.burn(WHITEP).concat(C.burn(GG))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); block(AX0,AX1,AZ0,AZ1,0,.25,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>s>-9&&s<-4?2:HE-2.5-Math.abs(s+6)*.25,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>HE+.5-Math.abs(s+10)*.3,BG); broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>HE-1.5,BG); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:6-Math.abs(s+10)*.2,BG);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:5,nz:2,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.4,200,{ember:.12}); C.brokenroof({...RF,y:HE-1.8,keep:.42,drop:5,band:0}); C.sheetfall(HX0+1,HX1+5,HZ0+1,HZ1-1,40,GG,2.4); trim(face('z',HZ1),HX0+.2,-12,4.2,.3);
  K.uav(PX+5.2,.5,PZ,{s:PS,burnt:1});
  block(GX0,GX1,GZ0,GZ1,0,.5,m.rub); broken(face('x',GX1),GZ0,GZ1,s=>5.5+Math.sin(s)*1.4,BP); broken(face('z',GZ1),GX0,GX1,s=>s>-10?3.2:6.8,BP); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>7.5,BP); broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>7.8,BP); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,140,{ember:.1});
  { const L=[]; for(const [F,a0,b0] of [[face('x',GX1),GZ0,GZ1],[face('z',GZ1),GX0,GX1]]) for(let i=0;i<5;i++) if(i!==3){ const s=a0+(b0-a0)*(i+.5)/5; F.bb(L,s-.85,s+.85,1.4,3.0,.02,.1,[14,13,12]); for(const [p,q,u,v] of [[-1.05,-.85,1.3,3.1],[.85,1.05,1.3,3.1],[-1.05,1.05,3.0,3.2]]) F.bb(L,s+p,s+q,u,v,0,.2,[176,172,162]); } mesh(L); } K.radome(-14.6,6.2,4.6,2.5,{burnt:1});
  K.mast(0,{tilt:[[MX+.4,9,MZ],[MX+13.5,.9,MZ+3.2]],cols:[150,66,54]}); { const L=[]; lattice(L,[MX,.6,MZ],[MX,9,MZ],[1,0,0],[0,0,1],MW*.85,[150,140,130],.12); mesh(L); }
  K.launcher({burnt:1,shuttle:0});
},

// 2: low heap: the drone's tail and wing on the scorched apron, the mast lying in the rubble, a split radome
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb}=H, K=kit(H), C=K.C, BP={cols:C.burn(WHITEP).concat(C.burn([TEAL]))}, BG={cols:C.burn(WHITEP).concat(C.burn(GG))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); block(GX0,GX1,GZ0,GZ1,0,.4,m.rub); block(AX0,AX1,AZ0,AZ1,0,.22,m.rub);
  broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>2.2-Math.max(0,s+4)*.05,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>2.4,BG); broken(face('z',HZ1),HX0,HX1,s=>s<-12?1.6:.7,BG); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.2,260);
  broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>2.0,BP); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>2.2,BP); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,1.8,160); K.radome(-14.6,1.4,6.4,2.5,{burnt:1});
  C.sheetfall(HX0+.5,HX1,HZ0+.5,HZ1-.5,46,GG,1.9); K.uav(PX+5.2,.3,PZ,{s:PS,burnt:1}).scale.y=.6; K.mast(0,{tilt:[[MX+.8,.9,MZ],[MX+14,.9,MZ+3.2]],cols:[140,62,52]}); rubble(AX0,AX1,AZ0,AZ1,1.0,40);
}}); }
