// Israeli drone facility (il-droneBase), 4 × 4 tiles: the same plan as `droneBase`. Kept: the gabled hangar open on a lit apron, the control
// station with its radomes and dish, the lattice mast with the turning radar head, the rail launcher and its animation (`radar`, `shuttle`, `uav`).
// Israeli: a desert base. The control station is a sand-rendered cube with rows of windows in deep concrete hoods and a white thermometer stair window,
// solar water heaters beside the radomes; the hangar has blue-grey steel walls between white concrete frames, a pale steel roof and the board כטב"ם
// (unmanned aircraft). A long-winged twin-boom drone stands on the apron, a delta-winged loitering drone sits on the rail in front of earth baskets.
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
const flip=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
const ROOFS=[[146,160,168],[136,151,160],[156,169,176],[128,143,152],[142,156,164]], RW=[238,235,226], GATE=[128,146,156], IR=[150,168,178], ACC=[206,176,118];   // pale sheet metal, white concrete, door, mast steel, sand trim
let FACE;
const RF={x0:HX0+.1,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,over:.6,kind:'gable',ax:'x',gable:'render',gcols:[[214,209,197],[205,200,188],[222,217,206]],cols:ROOFS};    // hangar roof
const NB=5;                                                     // loggias along each front
const ry=x=>LY0+(LY1-LY0)*(x-LX0)/(LX1-LX0), PITCH=Math.atan2(LY1-LY0,LX1-LX0);

function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,block,lattice,CONC,YEL,THREE,PI}=H, C=IL(H), WHITEP=C.WHITEB; FACE=face;
  // long-range drone along +X: slim body with a raised nose, long high wing, two tail booms with a fin each, pusher propeller. Same ground height as the US one
  const uav=(x,y,z,{s=1,burnt=0,turn=0}={})=>{ const L=[],q=burnt?[70,66,62]:[214,214,206],d=burnt?[52,49,46]:[186,188,184],D=burnt?[40,38,36]:[52,60,66],S=v=>shade(v,.06), Yw=.62;
    [[3.0,.5,.42,1.8,.56,.6],[1.8,.56,.6,.4,.5,.62],[.4,.5,.62,-1.0,.42,.56],[-1.0,.42,.56,-1.9,.4,.36]].forEach(([a,r0,h0,b1,r1,h1],k)=>L.push([bg([a,h0*.35,0],[b1+.03,h1*.3,0],r0,r1,12),S(k%2?d:q)])); L.push([at(new THREE.SphereGeometry(.56,12,9).scale(1.5,1.05,1),2.95,.24,0),S(q)],[at(new THREE.SphereGeometry(.5,12,8).scale(1.7,.62,.9),2.1,.56,0),S(d)],[at(new THREE.SphereGeometry(.27,10,8),2.3,-.5,0),D]);
    // wing in lapped plates, thinner to the tips, pale tips turned up
    [1,-1].forEach(e=>{ for(let k=0;k<6;k++){ const c=1.5-k*.13,z0=k*1.02,T=burnt&&k>3&&e>0; if(T) continue; L.push([at(GEO(c*.62-.03,.16-k*.012,.99),.02-k*.02,Yw+k*.035,e*(z0+.51)),S(k%2?q:d)],[at(GEO(c*.38-.03,.1-k*.008,.99),-c*.5-k*.02,Yw+k*.035-.02,e*(z0+.51)),S(d)]); } if(!burnt||e<0) L.push([at(GEO(.55,.5,.08),-.1,Yw+.42,e*6.12),S(burnt?q:ACC)]);
      // tail boom, fin, wheel leg
      for(let k=0;k<3;k++) L.push([bg([.3-k*1.75,Yw-.1,e*1.45],[-1.42-k*1.75,Yw-.1,e*1.45],.15-k*.02,.14-k*.02,8),S(k%2?d:q)]); L.push([at(GEO(.8,1.25,.09),-4.85,Yw+.42,e*1.45,0,0,.22),S(q)],[at(GEO(.3,.9,.1),-5.2,Yw+.4,e*1.45,0,0,.22),S(burnt?d:ACC)]); });
    for(let k=0;k<3;k++) L.push([at(GEO(.66,.07,.94),-4.95,Yw+.86,(k-1)*.96),S(k%2?q:d)]);
    L.push([at(cy(.16,.2,.4,10),-2.05,.1,0,0,0,PI/2),D]); if(!burnt) for(let k=0;k<3;k++) L.push([at(GEO(.05,.95,.12),-2.22,.1+Math.cos(k*2.1+.3)*.5,Math.sin(k*2.1+.3)*.5,-(k*2.1+.3),0,0),[40,42,44]]);
    if(!burnt){ [1,-1].forEach(e=>L.push([bg([.2,.2,e*2.6],[1.4,.2,e*2.6],.13,.1,8),[96,100,90]],[at(GEO(.3,.4,.06),.5,.44,e*2.6),d])); }
    [[2.5,0],[-.7,1.0],[-.7,-1.0]].forEach(([a,b])=>{ L.push([bg([a,-.1,b*.6],[a,-.85,b],.06,.06,5),[176,180,182]],[at(cy(.27,.27,.2,12),a,-.88,b,PI/2),[30,30,30]]); });
    const g=mesh(L); g.position.set(x,y,z); g.rotation.y=turn; g.scale.setScalar(s); return g; };
  // loitering drone for the rail launcher: thin body, small canards, broad swept wing far back with upright tips, pusher propeller
  const small=(L,x,y,z)=>{ const q=[214,210,194],d=[96,104,108];
    L.push([at(cy(.19,.19,1.7,10),x-.15,y,z,0,0,PI/2),q],[at(cy(.19,.1,.8,10),x-1.35,y,z,0,0,PI/2),d],[at(new THREE.SphereGeometry(.2,10,8).scale(1.5,1,1),x+.75,y,z),d]);
    [-1,1].forEach(o=>{ L.push([at(GEO(.24,.05,.62),x+.45,y+.06,z+o*.42,0,o*.25,0),q],[at(GEO(1.15,.07,1.0),x-.85,y+.02,z+o*.55,0,o*.62,0),q],[at(GEO(.62,.06,1.15),x-1.15,y+.02,z+o*1.35),shade(q,.08)],[at(GEO(.5,.62,.06),x-1.25,y+.22,z+o*1.92),ACC]); });
    L.push([at(GEO(.05,.95,.09),x-1.8,y,z),[40,42,44]]); };
  // satellite radome: white panelled sphere on a ring base
  const radome=(x,y,z,r,{burnt=0}={})=>{ const L=[],n=14,rows=6,t1=2.25; if(burnt){ for(let j=2;j<rows;j++) for(let i=0;i<n;i++) if((i+j)%3) L.push([at(new THREE.SphereGeometry(r,2,2,i/n*2*PI,2*PI/n*.93,j/rows*t1+.02,t1/rows*.9),x,y+r*.55,z),shade(pick(SOOT),.2)]); mesh(L); return; }
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++) L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/n*2*PI,2*PI/n*.94,j/rows*t1+.015,t1/rows*.93),x,y+r*.55,z),shade(pick(RDM),.12)]);
    L.push([at(cy(r*.62,r*.7,r*.25,16),x,y+r*.12,z),[176,182,186]],[at(cy(r*.75,r*.75,.12,16),x,y+.06,z),DK]); mesh(L); add(new THREE.SphereGeometry(r*.97,20,12,0,2*PI,0,t1),m.black,x,y+r*.55,z); };
  // lattice comms mast with antennas; head=1 adds the turning radar head (group 'radar')
  const mast=(top,{head=1,cols=[188,194,196],tilt=null}={})=>{ const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]);
    if(tilt){ const [A,B]=tilt, d=[B[0]-A[0],B[1]-A[1],B[2]-A[2]], n=Math.hypot(...d), u=[-d[2]/n,0,d[0]/n]; lattice(L,A,B,u,[0,1,0],MW*.7,cols,.12); mesh(L); return; }
    const w=y=>MW*(1-.45*y/MH); for(let y=.6;y<top;y+=4){ const y1=Math.min(top,y+4); lattice(L,[MX,y,MZ],[MX,y1,MZ],[1,0,0],[0,0,1],w(y),(y/4|0)%4===3?RW:IR,.12); }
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
  // hangar wall: concrete foot, blue-grey steel sheets, a long glass strip, white concrete frames every 4 m
  const hangwall=(F,a,b,{holes=[],strip=1,y1=HE,glass=1}={})=>{ const st=[a+.7,b-.7,6.0,8.3], hs=strip?[...holes,st]:holes, L=[]; if(strip) C.wall(F,a,b,.02,1.6,'conc',{holes}); else for(const [p,q] of [[a,DZ0-.4],[DZ1+.4,b]]) C.wall(F,p,q,.02,1.6,'conc',{}); C.wall(F,a,b,1.6,y1-.05,'steel',{holes:hs}); if(!strip) return;
    if(glass) H.glaze(F,...st,Math.round((b-a)/1.25),2,{warm:.12,fr:0}); else F.bx(...st,0,.05,m.black); F.bb(L,a+.4,b-.4,8.3,8.6,0,.8,shade(RW,.05)); F.bb(L,a+.4,b-.4,5.7,6.0,0,.5,shade(RW,.05)); const n=Math.max(2,Math.round((b-a)/4.4)); for(let i=0;i<=n;i++){ const s=a+.4+(b-a-.8)*i/n; if(holes.some(([p,q])=>s>p-.4&&s<q+.4)) continue; for(let y=0;y<y1-.4;y+=2.13) F.bb(L,s-.36,s+.36,y+.015,Math.min(y1-.2,y+2.13)-.015,0,.6,shade(pick(C.WHITEB),.07)); } mesh(L); };
  // yellow and black jambs either side of the opening
  const jambs=F=>{ for(const [a,b] of [[DZ0-.55,DZ0],[DZ1,DZ1+.55]]) H.hazard(F,a,b,0,DH+.3,0,.5,1); };
  // control station front: sand render on a stone foot, a window in a deep concrete hood in every bay. skip(i,f) leaves a bay plain
  const WW=1.75, WH=2.1, front=(F,a,b,{upto=GN,glass=1,skip=()=>0,holes=[],n=NB}={})=>{ const S=C.spread(a+.5,b-.5,n),Pw=[]; for(let f=0;f<upto;f++) S.forEach((s,i)=>{ if(!skip(i,f)) Pw.push([s,f*GF+2.45]); }); const hs=[...holes,...C.holes(Pw,WW,WH)], L=[]; if(glass) C.windows(F,Pw,WW,WH,{style:'deep',k:1.5,warm:.18,roll:.35}); else Pw.forEach(([s,y])=>{ F.bx(s-WW/2,s+WW/2,y-WH/2,y+WH/2,0,.05,m.black); [[-1.12,-.85,-1.3,1.3],[.85,1.12,-1.3,1.3],[-1.12,1.12,1.05,1.35],[-1.12,1.12,-1.35,-1.05]].forEach(([p,q,u,v])=>F.bb(L,s+p,s+q,y+u,y+v,0,.62,shade(pick(C.BETON),.1))); });
    C.wall(F,a,b,.02,1.1,'base',{k:.75,holes}); C.wall(F,a,b,1.1,upto*GF-.05,'sand',{len:1.6,h:1.15,holes:hs}); for(let f=1;f<upto;f++) for(let s=a;s<b-.1;s+=2.4) F.bb(L,s+.01,Math.min(b,s+2.4)-.01,f*GF-.16,f*GF+.16,0,.34,shade(pick(C.BETON),.08)); if(L.length) mesh(L); };
  // far sides: sand render with two long window bands
  const plain=(F,a,b,{win=1}={})=>{ const hs=win?[1,2].map(f=>[a+1,b-1,f*GF+1.2,f*GF+3.2]):[]; C.wall(F,a,b,.05,GF*GN-.05,'sand',{len:1.9,h:1.3,holes:hs}); hs.forEach(h=>H.glaze(F,...h,9,1,{warm:.14})); };
  return {C,hangwall,jambs,front,plain,uav,small,radome,mast,launcher};
}

registerBuilding({ id:'il-droneBase', name:'Israeli Drone Facility', role:'Builds and launches drones · 4 × 4 tiles', dist:106, ty:12, seed:385,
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
    { const L=[]; for(let i=0;i<4;i++){ const x=HX0+3+i*5; bb(L,x-1.1,x+1.1,HE+HR-.3,HE+HR+.75,c-.8,c+.8,shade(RW,.04)); bb(L,x-1.3,x+1.3,HE+HR+.75,HE+HR+.95,c-1,c+1,shade(IR,.05)); } mesh(L); }
    block(HX0,HX1-BD,HZ0,HZ1,0,HE,m.slab); block(HX1-BD,HX1,HZ0,DZ0,0,HE,m.slab); block(HX1-BD,HX1,DZ1,HZ1,0,HE,m.slab); block(HX1-BD,HX1,DZ0,DZ1,DH,HE,m.slab); C.seamroof(RF);
    // the bay behind the door: lit interior walls, floor markings
    bx(HX1-BD,HX1-BD+.1,0,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,DH-.1,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,0,DH,DZ0,DZ0+.1,m.inC); bx(HX1-BD,HX1,0,DH,DZ1-.1,DZ1,m.inC); bx(HX1-BD,HX1,0,.05,DZ0,DZ1,m.deck);
    K.hangwall(FZ,HX0,HX1,{holes:[[-4.9,-2.5,0,3.3]]}); K.hangwall(BX,HZ0,HZ1); K.hangwall(BZ,HX0,HX1); K.hangwall(FX,HZ0,HZ1,{strip:0,holes:[[DZ0-.4,DZ1+.4,0,DH+.4]]});
    // the door: fabric lift door bunched up under the header, dark bay, work lights, hazard jambs
    { const L=[]; for(let i=0;i<4;i++) FX.bb(L,DZ0,DZ1,DH-.1+i*.0,DH+.3+i*.0,.1+i*.18,.3+i*.18,shade(GATE,.15)); FX.bb(L,DZ0-.6,DZ1+.6,DH+.3,DH+.8,0,.9,RW); mesh(L); }
    K.jambs(FX); C.hsign(C.off(FX,.35),c,HE+.5,'כטב"ם',{size:1.4,pad:.5}); { const Q=[]; [[HX1-2.5,DH-.6],[HX1-5,DH-.6]].forEach(([x,y])=>bb(Q,x-.2,x+.2,y,y+.15,DZ0+1,DZ1-1,LT)); mesh(Q,m.sign); }
    // a second drone inside on its maintenance stand, nose to the door
    K.uav(HX1-3.4,1.1,c,{s:.74}); { const L=[]; [[HX1-2.6,c-1.4],[HX1-2.6,c+1.0]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,.12,z-.3,z+.3,YEL)); for(let k=0;k<3;k++) bb(L,HX1-BD+.4,HX1-BD+1.4,0,2.2,DZ0+.6+k*1.6,DZ0+1.8+k*1.6,GATE); mesh(L); }
    C.doors(FZ,-3.7,2.0,2.9,{}); { const L=[],Q=[]; [[FZ,HX1-.3,HX1+.05],[FZ,HX0-.05,HX0+.3],[FX,HZ1-.3,HZ1+.05],[FX,HZ0-.05,HZ0+.3]].forEach(([F,a,b])=>F.bb(L,a,b,0,HE-.3,0,.34,RW));
      [-14,-9,1].forEach(x=>{ lamp(L,Q,FZ,x,4.6); }); [DZ0-1.4,DZ1+1.4].forEach(z=>lamp(L,Q,FX,z,DH-.6));  mesh(L); mesh(Q,m.sign); }
    trim(FX,HZ0,HZ1,HE-1.35,.45);
    }

  // ---------- apron: concrete pad with taxi line and edge lights, the parked surveillance drone, ground power cart ----------
  { block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); const L=[],Q=[],c=(AZ0+AZ1)/2; for(let i=0;i<6;i++) for(let j=0;j<4;j++) bb(L,AX0+i*(AX1-AX0)/6+.04,AX0+(i+1)*(AX1-AX0)/6-.04,.25,.32,AZ0+j*(AZ1-AZ0)/4+.04,AZ0+(j+1)*(AZ1-AZ0)/4-.04,shade([176,162,134],.1));
    for(let x=AX0+.6;x<AX1-.5;x+=1.6) bb(L,x,x+.9,.32,.35,c-.12,c+.12,YEL); for(let x=AX0+1;x<AX1;x+=3) [AZ0+.3,AZ1-.3].forEach(z=>{ L.push([at(cy(.12,.14,.35,8),x,.42,z),[200,200,196]]); Q.push([at(new THREE.SphereGeometry(.13,8,6),x,.66,z),[110,190,255]]); });
    mesh(L); mesh(Q,m.sign); K.uav(PX+2.6,1.35,PZ,{s:PS*.83});
    const P=[]; bb(P,AX1-4.6,AX1-2.4,.25,1.5,AZ1-2.4,AZ1-1.0,[170,150,108]); bb(P,AX1-4.7,AX1-2.3,1.5,1.62,AZ1-2.5,AZ1-.9,DK); H.wheels(P,[[AX1-4.2,AZ1-2.5],[AX1-2.8,AZ1-2.5],[AX1-4.2,AZ1-.9],[AX1-2.8,AZ1-.9]],.3,.2); P.push([bg([AX1-3.5,1.0,AZ1-2.4],[PX+4,.6,PZ+1.2],.05,.05,4),[30,30,30]]);
    drum(P,AX0+1.2,AZ0+.2,BLU); drum(P,AX0+2.4,AZ0+.4,RED); mesh(P); }

  // ---------- ground control station: two storeys, dark glazing, radomes and a dish on the roof ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), H2=GF*GN, BX=flip(face('x',GX0)), BZ=flip(face('z',GZ0));
    block(GX0,GX1,GZ0,GZ1,0,H2,m.slab); const dz=GZ0+(GZ1-GZ0)*.1;
    const th=C.thermo(FZ,GX1-1.9,1.4,H2-.7,{w:2.0,d:.62,warm:.3}); K.front(FX,GZ0,GZ1,{skip:(i,f)=>!i&&!f,holes:[[dz-1.1,dz+1.1,0,3.0]]}); K.front(FZ,GX0,GX1,{skip:(i,f)=>i===4,holes:[th]}); K.plain(BX,GZ0,GZ1); K.plain(BZ,GX0,GX1);
    C.doors(FX,dz,1.9,2.7,{}); { const L=[]; FX.bb(L,dz-1.5,dz+1.5,3.0,3.25,0,1.5,RW); FX.bb(L,dz-1.4,dz+1.4,0,.2,0,1.4,[176,174,168]); mesh(L); }
    const ry=C.flatroof({x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:H2,over:.45,p:.85}).top;
    K.radome(-14.6,ry,4.6,2.5); K.radome(-14.6,ry,11.4,2.1); K.radome(-8.6,ry,12.6,1.8); dishAt(-9.6,ry+.4,5.0,2.3,PI*.25,.7); { const D=[]; bb(D,-10.8,-8.4,ry,ry+.4,3.8,6.2,C.BETON[1]); mesh(D); }
    C.solar(-4.9,8.6,ry,{n:4,k:1.42}); C.coolers(-11.2,8.4,ry,{n:2,k:1.15});
    // cable trays from the GCS to the mast and the hangar
    const TR=[]; TR.push([bg([GX1,H2-1.4,MZ],[MX-.8,H2-1.4,MZ],.14,.14,4),[96,100,102]]); [GX1+1.2,MX-1.4].forEach(x=>TR.push([bg([x,0,MZ],[x,H2-1.4,MZ],.08,.08,4),[150,156,158]])); mesh(TR); }

  // ---------- comms mast with the radar head, launcher on the apron ----------
  K.mast(MH); K.launcher(); C.hesco(LX0-.6,LZ-3.1,LX1-1.4,LZ-3.1,{rows:1,h:1.3,w:1.5});
  { const L=[]; bb(L,LX0-1.4,LX1+.6,0,.2,LZ-2.0,LZ+2.0,[160,158,152]); for(let x=LX0-1.2;x<LX1+.4;x+=1.0) bb(L,x,x+.5,.2,.23,LZ+1.7,LZ+1.9,(x*2|0)%2?[30,30,30]:[222,170,40]); mesh(L);
    const P=[]; for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(P,LX0+5.2+j*1.3,LX0+6.3+j*1.3,.2+k*.55,.7+k*.55,LZ-1.9+.1,LZ-1.9+.9,shade([166,148,106],.15)); mesh(P); }
  tufts([[HX0-.6,HZ1+.6],[AX1+.4,AZ0-.4],[GX0-.6,GZ1+.6],[LX1+.6,LZ+2.2],[MX+2,MZ+2.4]]);
},

// 1: slabs, the first wall lift on the hangar's shaded side, mast footing with its first section, frames and sheets on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,shade,pick,PRIMER,YEL,lattice}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(HX0,HX1,HZ0,HZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(AX0,AX1,AZ0,AZ1,0,.25,m.slab);
  const C=IL(H); C.wall(face('z',HZ1),HX0,HX1,.05,2.6,'conc',{}); C.wall(face('z',GZ1),GX0,GX1,.02,1.1,'base',{k:.75}); block(GX0+.1,GX1-.1,GZ1-.6,GZ1-.04,.4,1.05,m.slab); C.cframe({x0:GX0+.3,x1:GX1-.3,z0:GZ0+.3,z1:GZ1-.3},[GF],{y0:.5,upto:.45}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab);
  const L=[]; bb(L,MX-1.6,MX+1.6,0,.6,MZ-1.6,MZ+1.6,[160,158,152]); lattice(L,[MX,.6,MZ],[MX,4.6,MZ],[1,0,0],[0,0,1],MW,IR,.12);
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
  K.C.wall(face('z',HZ1),HX0,HX1,.05,2.6,'conc',{}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab); K.C.wall(face('z',HZ1),HX0,-7,2.6,5.2,'steel',{}); block(HX0,-7,HZ1-.5,HZ1,2.6,5.2,m.slab); scaffold(face('z',HZ1),-7.6,HX1-.4,HE-1.4);
  block(GX0+.5,GX1-.1,GZ0+.5,GZ1-.1,.5,GF-.4,m.slab); K.front(face('x',GX1),GZ0,GZ1,{upto:1,glass:0}); K.front(face('z',GZ1),GX0,GX1,{upto:1,glass:0}); K.C.wall(flip(face('x',GX0)),GZ0,GZ1,.05,GF,'sand'); K.C.cframe({x0:GX0+.3,x1:GX1-.3,z0:GZ0+.3,z1:GZ1-.3},[GF,2*GF,3*GF],{y0:.4,nx:4,nz:4,upto:1});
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
  block(GX0,GX1,GZ0,GZ1,0,GF*GN,m.slab); K.front(face('x',GX1),GZ0,GZ1); K.front(face('z',GZ1),GX0,GX1,{glass:0,skip:(i,f)=>i===4,holes:[[GX1-2.9,GX1-.9,1.4,12.5]]}); face('z',GZ1).bx(GX1-2.9,GX1-.9,1.4,12.5,0,.05,m.black); K.plain(flip(face('x',GX0)),GZ0,GZ1,{win:0}); K.plain(flip(face('z',GZ0)),GX0,GX1,{win:0}); K.C.flatroof({x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GF*GN,over:.45,p:.85}); K.C.solar(-4.9,6.9,GF*GN+.14,{n:2,k:1.42});
  block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); K.mast(MH,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 1: hit hard: hangar roof gone and walls torn, the parked drone burnt on the apron, radomes split open, the mast folded over
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,steelframe,lattice}=H, K=kit(H), C=K.C, WHITEP=C.WHITEB, BP={cols:C.soot(C.SAND)}, BG={cols:C.soot(C.STEELB).concat(C.soot(C.BETON))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); block(AX0,AX1,AZ0,AZ1,0,.25,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>s>-9&&s<-4?2:HE-2.5-Math.abs(s+6)*.25,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>HE+.5-Math.abs(s+10)*.3,BG); broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>HE-1.5,BG); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:6-Math.abs(s+10)*.2,BG);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:5,nz:2,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.4,200,{ember:.12}); C.brokenroof({...RF,y:HE-1.8,keep:.42,drop:5,band:0}); C.sheetfall(HX0+1,HX1+5,HZ0+1,HZ1-1,40,ROOFS,2.4); trim(face('z',HZ1),HX0+.2,-12,4.2,.3);
  K.uav(PX+2.6,.55,PZ,{s:PS*.76,burnt:1}).rotation.x=.12;
  block(GX0,GX1,GZ0,GZ1,0,.5,m.rub); C.brokenwall(face('x',GX1),GZ0,GZ1,s=>7.4+Math.sin(s)*1.4,{kind:'sand'}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>s>-10?4.6:9,{kind:'sand'}); steelframe(GX0+.6,GX1-.6,GZ0+.6,GZ1-.6,2*GF,{nx:4,nz:4,floors:2,cols:[[112,104,90],[92,85,74]],brace:0}); C.brokenroof({kind:'flat',x0:GX0+.5,x1:GX1-.5,z0:GZ0+.5,z1:GZ1-.5,y:7.2,over:.1,keep:.42,drop:6}); C.solar(-5.4,9,6.6,{n:2,k:1.42,burnt:1}); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>7.5,BP); broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>7.8,BP); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,140,{ember:.1});
  { const L=[]; for(const [F,a0,b0,h] of [[face('x',GX1),GZ0,GZ1,2],[face('z',GZ1),GX0,GX1,1]]) C.spread(a0+.5,b0-.5,NB).forEach((s,i)=>{ for(let f=0;f<(h===2?(i%4===1?1:2):i<2?2:1);f++){ const y=f*GF+2.3-(f?.4:0); F.bb(L,s-.88,s+.88,y-1.05,y+1.05,.1,.22,[14,13,12]); for(const [p,q,u,v] of [[-1.12,-.86,-1.3,1.3],[.86,1.12,-1.3,1.3],[-1.12,1.12,1.02,1.32],[-1.12,1.12,-1.32,-1.02]]) F.bb(L,s+p,s+q,y+u,y+v,0,.6,H.shade([168,160,144],.2)); } }); mesh(L); } K.radome(-14.6,6.2,4.6,2.5,{burnt:1});
  K.mast(0,{tilt:[[MX+.4,9,MZ],[MX+13.5,.9,MZ+3.2]],cols:[104,108,108]}); { const L=[]; lattice(L,[MX,.6,MZ],[MX,9,MZ],[1,0,0],[0,0,1],MW*.85,[150,140,130],.12); mesh(L); }
  K.launcher({burnt:1,shuttle:0}); C.hesco(LX0-.6,LZ-3.1,LX1-1.4,LZ-3.1,{rows:1,h:1.3,w:1.5,burnt:1});
},

// 2: low heap: the drone's tail and wing on the scorched apron, the mast lying in the rubble, a split radome
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb}=H, K=kit(H), C=K.C, WHITEP=C.WHITEB, BP={cols:C.soot(C.SAND)}, BG={cols:C.soot(C.STEELB).concat(C.soot(C.BETON))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); block(GX0,GX1,GZ0,GZ1,0,.4,m.rub); block(AX0,AX1,AZ0,AZ1,0,.22,m.rub);
  broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>2.2-Math.max(0,s+4)*.05,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>2.4,BG); broken(face('z',HZ1),HX0,HX1,s=>s<-12?1.6:.7,BG); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.2,260);
  broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>2.0,BP); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>2.2,BP); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,1.8,160); K.radome(-14.6,1.4,6.4,2.5,{burnt:1});
  C.sheetfall(HX0+.5,HX1,HZ0+.5,HZ1-.5,46,ROOFS,1.9); K.uav(PX+2.6,.5,PZ,{s:PS*.76,burnt:1}).scale.y=.7; K.mast(0,{tilt:[[MX+.8,.9,MZ],[MX+14,.9,MZ+3.2]],cols:[94,96,94]}); rubble(AX0,AX1,AZ0,AZ1,1.0,40);
}}); }
