// French drone facility (fr-droneBase), 4 × 4 tiles: the same plan as `droneBase`. Kept: the gabled hangar open on a lit apron, the control
// station with its radomes and dish, the lattice mast with the turning radar head, the rail launcher and its animation (`radar`, `shuttle`, `uav`).
// French: post-war white concrete. The control station is a grid of deep sun-shading loggias with ochre, brick-red and sage reveals and glass set back
// behind them; the hangar has white concrete walls, a long glass strip, a grey zinc roof with a glazed ridge and DRONES over the door; the mast is grey-green
// iron with cream bands; a dark kite-shaped flying-wing drone stands on the apron, a small long-winged propeller drone sits on the rail.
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
const GG=[[122,133,141],[112,123,131],[132,143,150],[103,114,122],[126,137,144]], WHITEP=[[230,227,217],[222,219,209],[238,235,226],[214,211,201]], OCH=[214,146,66], RW=[238,235,225], GATE=[98,112,118];   // zinc, white concrete, accent
const REV=[[222,166,66],[178,74,52],[108,144,106],[222,166,66],[108,144,106],[178,74,52],[236,233,224]], IR=[98,122,112];   // painted reveals, iron
let FACE;
const RF={x0:HX0+.1,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,over:.6,kind:'gable',ax:'x',gable:'render',gcols:WHITEP,mat:'zinc',cols:GG};    // hangar roof
const NB=5;                                                     // loggias along each front
const ry=x=>LY0+(LY1-LY0)*(x-LX0)/(LX1-LX0), PITCH=Math.atan2(LY1-LY0,LX1-LX0);

function kit(H){
  const {m,bb,bg,at,cy,GEO,mesh,add,group,shade,pick,face,skin,block,lattice,CONC,YEL,THREE,PI}=H, C=FR(H); FACE=face;
  // stealth strike drone along +X: a kite-shaped flying wing in flat facets, air intake on its back, tricycle gear
  const uav=(x,y,z,{s=1,burnt=0,turn=0}={})=>{ const L=[],pal=burnt?[[66,62,58],[54,51,48],[76,71,66]]:[[104,111,117],[96,103,109],[113,120,126],[100,107,112]],N=[4.75,0,0],A=[2.0,.72,0],B=[-1.4,.8,0],Rr=[-4.7,.06,0],D=[.4,.5,1.55],E=[-1.9,.46,1.6],L1=[2.75,.02,1.7],T=[-2.45,.03,6.1],U=[-3.95,.03,6.25],K0=[-2.35,.05,3.1],F0=[-1.75,.24,3.9];
    const top=[[N,A,D],[N,D,L1],[L1,D,F0],[L1,F0,T],[T,F0,U],[F0,K0,U],[D,E,F0],[E,K0,F0],[A,B,E],[A,E,D],[B,Rr,E],[Rr,K0,E]], put=(P,q,up)=>{ const c=[0,1,2].map(i=>(P[0][i]+P[1][i]+P[2][i])/3),V=P.map(v=>v.map((a,i)=>a+(c[i]-a)*.012)),n=[0,1,2].map(i=>{ const j=(i+1)%3,k=(i+2)%3; return (V[1][j]-V[0][j])*(V[2][k]-V[0][k])-(V[1][k]-V[0][k])*(V[2][j]-V[0][j]); }),W2=(n[1]>0)===up?V:[V[0],V[2],V[1]],g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(W2.flat(),3)); g.computeVertexNormals(); L.push([g,q]); };
    [1,-1].forEach(e=>top.forEach((P,i)=>{ const M=P.map(v=>[v[0],v[1],v[2]*e]); put(M,shade(pal[(i*3+(e>0?0:1))%pal.length],.1),true); put(M.map(v=>[v[0],-.14-v[1]*.35,v[2]]),shade(pal[1].map(v=>v*.7),.06),false); }));
    // pale leading edges, dark intake with its lip, exhaust slot, bay lines
    const lip=burnt?[84,78,72]:[172,177,178]; [1,-1].forEach(e=>{ L.push([bg(N,[T[0],0,T[2]*e],.09,.07,5),lip],[bg([T[0],0,T[2]*e],[U[0],0,U[2]*e],.07,.07,5),lip],[bg([U[0],0,U[2]*e],[K0[0],0,K0[2]*e],.07,.07,5),lip],[bg([K0[0],0,K0[2]*e],Rr,.07,.07,5),lip]); });
    L.push([at(GEO(1.1,.42,1.3),1.35,.86,0,0,0,-.16),shade(pal[2],.06)],[at(GEO(.1,.3,1.06),1.93,.8,0),[24,26,28]],[at(GEO(2.2,.34,1.1),-.2,.9,0,0,0,.05),shade(pal[0],.06)],[at(GEO(.7,.1,1.2),-3.5,.38,0,0,0,.2),[40,42,44]]);
    if(!burnt){ [[.2,3.0],[-1.0,4.6]].forEach(([a,b])=>[1,-1].forEach(e=>L.push([at(GEO(.5,.05,.5),a-1.1,.4-(b-3)*.12,e*(b-.6),0,.7,0),[214,210,196]]))); }
    [[2.7,0],[-1.2,1.3],[-1.2,-1.3]].forEach(([a,b])=>{ L.push([bg([a,-.2,b],[a,-.85,b],.06,.06,5),[176,180,182]],[at(cy(.27,.27,.2,12),a,-.88,b,PI/2),[30,30,30]]); });
    const g=mesh(L); g.position.set(x,y,z); g.rotation.y=turn; g.scale.setScalar(s); return g; };
  // small tactical drone for the rail launcher: slim fuselage, long high wing, T tail, propeller
  const small=(L,x,y,z,{burnt=0}={})=>{ const q=burnt?[70,66,62]:[190,196,194],d=burnt?[46,44,42]:[96,104,108];
    L.push([at(cy(.2,.2,1.5,10),x+.15,y,z,0,0,PI/2),q],[at(cy(.2,.07,1.7,10),x-1.45,y+.03,z,0,0,PI/2),q],[at(new THREE.SphereGeometry(.2,10,8).scale(1.3,1,1),x+.9,y,z),d]);
    L.push([at(GEO(.42,.06,3.6),x+.1,y+.24,z),q]); [-1,1].forEach(o=>L.push([at(GEO(.36,.05,.5),x+.1,y+.36,z+o*1.98,-o*.55,0,0),burnt?q:OCH])); L.push([at(GEO(.34,.05,1.3),x-2.2,y+.62,z),q],[at(GEO(.36,.55,.05),x-2.12,y+.34,z),q],[at(cy(.1,.1,.4,8),x+.3,y-.24,z),d]);
    if(!burnt) L.push([at(GEO(.04,.95,.08),x+1.2,y,z),[40,42,44]]); };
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
  const launcher=({burnt=0,shuttle=1}={})=>{ const L=[],F=burnt?[56,54,52]:[78,98,74],Rl=burnt?[64,62,60]:[176,182,186],len=(LX1-LX0)/Math.cos(PITCH);
    bb(L,LX0-1.0,LX0+4.4,.7,1.1,LZ-1.25,LZ+1.25,F); [LX0-.2,LX0+3.4].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.55,.55,.42,12),x,.55,LZ+s*1.35,PI/2),[30,28,27]]); if(!burnt) L.push([at(cy(.26,.26,.48,10),x,.55,LZ+s*1.35,PI/2),[120,118,110]]); }));
    bb(L,LX0-.9,LX0+1.6,1.1,2.4,LZ-1.1,LZ+1.1,burnt?F:[104,116,96]); bb(L,LX0-.95,LX0+1.65,2.4,2.55,LZ-1.15,LZ+1.15,DK);
    const g=GEO(len,.55,.9); g.rotateZ(PITCH); g.translate((LX0+LX1)/2,(LY0+LY1)/2-.3,LZ); L.push([g,Rl]); [-.3,.3].forEach(o=>{ const t=GEO(len,.1,.1); t.rotateZ(PITCH); t.translate((LX0+LX1)/2,(LY0+LY1)/2+.03,LZ+o); L.push([t,[60,64,66]]); });
    [LX0+5.6,LX1-1.0].forEach(x=>[-1,1].forEach(s=>L.push([bg([x,0,LZ+s*1.1],[x,ry(x)-.55,LZ+s*.3],.08,.08,4),F])));
    if(!burnt) [LX1-.3].forEach(x=>{ bb(L,x-.3,x+.4,ry(x)-.5,ry(x)+.4,LZ-.6,LZ+.6,[222,160,38]); });
    mesh(L); if(!shuttle) return;
    // shuttle and the drone it throws, at the low end of the rail; the anim moves them along it
    const sg=group(0,0,0); sg.name='shuttle'; const S=[]; const x=LX0+1.0; S.push([at(GEO(1.2,.4,1.0),x,ry(x)+.18,LZ,0,0,PITCH),[222,160,38]]); add(H.merge(S),m.any,0,0,0,sg);
    const ug=group(0,0,0); ug.name='uav'; const U=[]; small(U,x+.2,ry(x)+.75,LZ); add(H.merge(U),m.any,0,0,0,ug); };
    // hangar wall: white concrete, a long glass strip, ribbed white cladding to the eaves
  const hangwall=(F,a,b,{holes=[],strip=1,y1=HE,glass=1}={})=>{ for(const [p,q] of strip?[[a,b]]:[[a,DZ0-.4],[DZ1+.4,b]]) C.wall(F,p,q,.05,5.2,WHITEP,{tw:2.2,th:1.28,holes}); if(strip){ if(glass) H.glaze(F,a+.5,b-.5,5.5,7.9,Math.round((b-a)/1.2),2,{warm:.12,fr:0}); else F.bx(a+.5,b-.5,5.5,7.9,0,.06,m.black); const L=[]; for(const [p,q] of [[5.2,5.5],[7.9,8.2]]) F.bb(L,a,b,p,q,0,.5,shade(RW,.06)); const n=Math.round((b-a)/3.6); for(let i=0;i<=n;i++){ const s=a+.35+(b-a-.7)*i/n; F.bb(L,s-.16,s+.16,5.5,7.9,.02,.46,shade(RW,.06)); } mesh(L); } C.boards(F,a,b,strip?8.2:5.2,y1-.05,{vert:1,w:.62,cols:strip?GG:WHITEP,holes}); };
  // yellow and black jambs either side of the opening
  const jambs=F=>{ for(const [a,b] of [[DZ0-.55,DZ0],[DZ1,DZ1+.55]]) H.hazard(F,a,b,0,DH+.3,0,.5,1); };
  // control station front: a white concrete grid of loggias a metre deep. Glass at the back, painted reveals, pierced parapets; skip(i,f) leaves a bay plain
  const loggias=(F,a,b,{upto=GN,glass=1,skip=()=>0,d=1.0}={})=>{ const L=[],G=[],w=(b-a)/NB; for(let f=0;f<upto;f++) for(let i=0;i<NB;i++){ const s0=a+i*w+.16,s1=a+(i+1)*w-.16,y0=f*GF+(f?.2:.1),y1=(f+1)*GF-.2,q=REV[(i*2+f*3)%REV.length],q2=REV[(i*2+f*3+3)%REV.length]; if(skip(i,f)) continue;
      F.bb(L,s0,s1,y0,y1,0,.05,[20,22,24]); if(glass) for(let k=0;k<3;k++) for(let j=0;j<2;j++) F.bb(G,s0+.08+(s1-s0-.16)*k/3+.04,s0+.08+(s1-s0-.16)*(k+1)/3-.04,y0+.1+j*(y1-y0-.3)*.62,j?y1-.15:y0+(y1-y0-.3)*.62,.06,.13,shade(pick(H.R()<.16?H.WARM:H.GLASS),.35));
      for(let j=0;j<3;j++){ const c=y0+(y1-y0)*j/3,e=y0+(y1-y0)*(j+1)/3-.02; F.bb(L,s0,s0+.07,c,e,.05,d-.05,shade(q,.08)); F.bb(L,s1-.07,s1,c,e,.05,d-.05,shade(q2,.08)); } F.bb(L,s0,s1,y1-.06,y1,.05,d-.05,shade(RW,.05));
      if(f){ const n=5; for(let k=0;k<n;k++) F.bb(L,s0+(s1-s0)*k/n+.05,s0+(s1-s0)*(k+1)/n-.05,y0+.12,y0+1.0,d-.22,d-.08,shade(pick(WHITEP),.12)); F.bb(L,s0,s1,y0+1.0,y0+1.14,d-.26,d-.04,shade(RW,.05)); } }
    for(let i=0;i<=NB;i++){ const s=a+i*w,s0=Math.max(a,s-.17),s1=Math.min(b,s+.17); for(let k=0;k<upto*3;k++) F.bb(L,s0,s1,k*GF/3+.015,(k+1)*GF/3-.015,0,d,shade(pick(WHITEP),.1)); } for(let f=0;f<=upto;f++) for(let i=0;i<NB;i++) F.bb(L,a+i*w+.01,a+(i+1)*w-.01,Math.max(0,f*GF-.2),f*GF+.2,0,d+.12,shade(pick(WHITEP),.08)); mesh(L); if(G.length) mesh(G,m.pane); };
  // plain sides: white panels with two long window bands
  const plain=(F,a,b,{win=1}={})=>{ const hs=win?[1,2].map(f=>[a+1,b-1,f*GF+1.2,f*GF+3.2]):[]; C.wall(F,a,b,.05,GF*GN-.05,WHITEP,{tw:2.2,th:1.45,holes:hs}); hs.forEach(h=>H.glaze(F,...h,9,1,{warm:.14})); };
  return {C,hangwall,jambs,loggias,plain,uav,small,radome,mast,launcher};
}

registerBuilding({ id:'fr-droneBase', name:'French Drone Facility', role:'Builds and launches drones · 4 × 4 tiles', dist:106, ty:12, seed:385,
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
    { const L=[],G=[],c0=(HZ0+HZ1)/2,sl=Math.atan2(HR,(HZ1-HZ0)/2+.6); for(let i=0;i<14;i++) [1,-1].forEach(e=>{ const x=HX0+1.6+i*1.4,z=c0+e*1.5,y=HE+HR-1.5*Math.tan(sl); L.push([at(GEO(1.36,.3,2.2),x,y+.2,z,e*sl,0,0),RW]); [-.5,.5].forEach(o=>G.push([at(GEO(1.14,.12,.92),x,y+.36-o*e*e*Math.sin(sl)*1.0,z+e*o*Math.cos(sl),e*sl,0,0),shade(pick(H.GLASS),.3)])); }); mesh(L); mesh(G,m.pane); }
    block(HX0,HX1-BD,HZ0,HZ1,0,HE,m.slab); block(HX1-BD,HX1,HZ0,DZ0,0,HE,m.slab); block(HX1-BD,HX1,DZ1,HZ1,0,HE,m.slab); block(HX1-BD,HX1,DZ0,DZ1,DH,HE,m.slab); C.seamroof(RF);
    // the bay behind the door: lit interior walls, floor markings
    bx(HX1-BD,HX1-BD+.1,0,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,DH-.1,DH,DZ0,DZ1,m.inS); bx(HX1-BD,HX1,0,DH,DZ0,DZ0+.1,m.inC); bx(HX1-BD,HX1,0,DH,DZ1-.1,DZ1,m.inC); bx(HX1-BD,HX1,0,.05,DZ0,DZ1,m.deck);
    K.hangwall(FZ,HX0,HX1,{holes:[[-4.9,-2.5,0,3.3]]}); K.hangwall(BX,HZ0,HZ1); K.hangwall(BZ,HX0,HX1); K.hangwall(FX,HZ0,HZ1,{strip:0,holes:[[DZ0-.4,DZ1+.4,0,DH+.4]]});
    // the door: fabric lift door bunched up under the header, dark bay, work lights, hazard jambs
    { const L=[]; for(let i=0;i<4;i++) FX.bb(L,DZ0,DZ1,DH-.1+i*.0,DH+.3+i*.0,.1+i*.18,.3+i*.18,shade(GATE,.15)); FX.bb(L,DZ0-.6,DZ1+.6,DH+.3,DH+.8,0,.9,RW); mesh(L); }
    K.jambs(FX); C.hsign(FX,c,HE+.55,'DRONES',{size:1.15,pad:.5}); { const Q=[]; [[HX1-2.5,DH-.6],[HX1-5,DH-.6]].forEach(([x,y])=>bb(Q,x-.2,x+.2,y,y+.15,DZ0+1,DZ1-1,LT)); mesh(Q,m.sign); }
    // a second drone inside on its maintenance stand, nose to the door
    K.uav(HX1-3.4,1.1,c,{s:.74}); { const L=[]; [[HX1-2.6,c-1.4],[HX1-2.6,c+1.0]].forEach(([x,z])=>bb(L,x-.3,x+.3,0,.12,z-.3,z+.3,YEL)); for(let k=0;k<3;k++) bb(L,HX1-BD+.4,HX1-BD+1.4,0,2.2,DZ0+.6+k*1.6,DZ0+1.8+k*1.6,GATE); mesh(L); }
    C.doors(FZ,-3.7,2.0,2.9,{}); { const L=[],Q=[]; [[FZ,HX1-.3,HX1+.05],[FZ,HX0-.05,HX0+.3],[FX,HZ1-.3,HZ1+.05],[FX,HZ0-.05,HZ0+.3]].forEach(([F,a,b])=>F.bb(L,a,b,0,HE-.3,0,.34,RW));
      [-14,-9,1].forEach(x=>{ lamp(L,Q,FZ,x,4.6); }); [DZ0-1.4,DZ1+1.4].forEach(z=>lamp(L,Q,FX,z,DH-.6));  mesh(L); mesh(Q,m.sign); }
    trim(FX,HZ0,HZ1,HE-1.35,.45);
    }

  // ---------- apron: concrete pad with taxi line and edge lights, the parked surveillance drone, ground power cart ----------
  { block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); const L=[],Q=[],c=(AZ0+AZ1)/2; for(let i=0;i<6;i++) for(let j=0;j<4;j++) bb(L,AX0+i*(AX1-AX0)/6+.04,AX0+(i+1)*(AX1-AX0)/6-.04,.25,.32,AZ0+j*(AZ1-AZ0)/4+.04,AZ0+(j+1)*(AZ1-AZ0)/4-.04,shade([166,164,158],.12));
    for(let x=AX0+.6;x<AX1-.5;x+=1.6) bb(L,x,x+.9,.32,.35,c-.12,c+.12,YEL); for(let x=AX0+1;x<AX1;x+=3) [AZ0+.3,AZ1-.3].forEach(z=>{ L.push([at(cy(.12,.14,.35,8),x,.42,z),[200,200,196]]); Q.push([at(new THREE.SphereGeometry(.13,8,6),x,.66,z),[110,190,255]]); });
    mesh(L); mesh(Q,m.sign); K.uav(PX+2.6,1.35,PZ,{s:PS*.76});
    const P=[]; bb(P,AX1-4.6,AX1-2.4,.25,1.5,AZ1-2.4,AZ1-1.0,[104,116,96]); bb(P,AX1-4.7,AX1-2.3,1.5,1.62,AZ1-2.5,AZ1-.9,DK); H.wheels(P,[[AX1-4.2,AZ1-2.5],[AX1-2.8,AZ1-2.5],[AX1-4.2,AZ1-.9],[AX1-2.8,AZ1-.9]],.3,.2); P.push([bg([AX1-3.5,1.0,AZ1-2.4],[PX+4,.6,PZ+1.2],.05,.05,4),[30,30,30]]);
    drum(P,AX0+1.2,AZ0+.2,BLU); drum(P,AX0+2.4,AZ0+.4,RED); mesh(P); }

  // ---------- ground control station: two storeys, dark glazing, radomes and a dish on the roof ----------
  { const FX=face('x',GX1), FZ=face('z',GZ1), H2=GF*GN, BX=flip(face('x',GX0)), BZ=flip(face('z',GZ0));
    block(GX0,GX1,GZ0,GZ1,0,H2,m.slab); const dz=GZ0+(GZ1-GZ0)*.1;
    K.loggias(FX,GZ0,GZ1,{skip:(i,f)=>!i&&!f}); K.loggias(FZ,GX0,GX1-3); K.plain(BX,GZ0,GZ1); K.plain(BZ,GX0,GX1); C.wall(FX,GZ0+.2,GZ0+GZ1/NB,.05,GF-.2,WHITEP,{holes:[[dz-1.1,dz+1.1,0,3.0]]});
    C.stairtower(FZ,GX1-2.9,GX1-.35,H2-.4,{d:.85,floor:GF/1.5,door:0,cols:WHITEP}); C.doors(FX,dz,1.9,2.7,{q:[108,144,106]}); { const L=[]; FX.bb(L,dz-1.5,dz+1.5,3.0,3.25,0,1.5,RW); FX.bb(L,dz-1.4,dz+1.4,0,.2,0,1.4,[176,174,168]); mesh(L); }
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
  FR(H).wall(face('z',HZ1),HX0,HX1,.05,2.6,WHITEP,{tw:2.2,th:1.28}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab);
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
  K.C.wall(face('z',HZ1),HX0,HX1,.05,2.6,WHITEP,{tw:2.2,th:1.28}); block(HX0,HX1,HZ1-.5,HZ1,.5,2.6,m.slab); K.C.wall(face('z',HZ1),HX0,-7,2.6,5.2,WHITEP,{tw:2.2,th:1.28}); block(HX0,-7,HZ1-.5,HZ1,2.6,5.2,m.slab); scaffold(face('z',HZ1),-7.6,HX1-.4,HE-1.4);
  steelframe(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,GF*GN,{nx:4,nz:4,floors:GN}); block(GX0+.1,GX1-.1,GZ0+.1,GZ1-.1,.5,GF,m.slab); K.loggias(face('x',GX1),GZ0,GZ1,{upto:1,glass:0}); K.loggias(face('z',GZ1),GX0,GX1-3,{upto:1,glass:0}); K.C.wall(flip(face('x',GX0)),GZ0,GZ1,.05,GF,WHITEP);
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
  block(GX0,GX1,GZ0,GZ1,0,GF*GN,m.slab); K.loggias(face('x',GX1),GZ0,GZ1); K.loggias(face('z',GZ1),GX0,GX1-3,{glass:0}); K.C.wall(face('z',GZ1),GX1-3,GX1,.05,GF*GN-.05,WHITEP); K.plain(flip(face('x',GX0)),GZ0,GZ1,{win:0}); K.plain(flip(face('z',GZ0)),GX0,GX1,{win:0}); flat(GX0,GX1,GZ0,GZ1,GF*GN,{p:.8,o:.35}); trim(face('z',GZ1),GX0,GX1,GF*GN+.4,.75);
  block(AX0,AX1,AZ0,AZ1,0,.25,m.slab); K.mast(MH,{head:0}); siteboard(GX1+1.4,GZ1-1.6,0);
},

// 1: hit hard: hangar roof gone and walls torn, the parked drone burnt on the apron, radomes split open, the mast folded over
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,mesh,bb,steelframe,lattice}=H, K=kit(H), C=K.C, BP={cols:C.burn(WHITEP)}, BG={cols:C.burn(WHITEP).concat(C.burn(GG))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.6,m.rub); block(AX0,AX1,AZ0,AZ1,0,.25,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>s>-9&&s<-4?2:HE-2.5-Math.abs(s+6)*.25,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>HE+.5-Math.abs(s+10)*.3,BG); broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>HE-1.5,BG); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:6-Math.abs(s+10)*.2,BG);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:5,nz:2,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0}); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,3.4,200,{ember:.12}); C.brokenroof({...RF,y:HE-1.8,keep:.42,drop:5,band:0}); C.sheetfall(HX0+1,HX1+5,HZ0+1,HZ1-1,40,GG,2.4); trim(face('z',HZ1),HX0+.2,-12,4.2,.3);
  K.uav(PX+2.6,.55,PZ,{s:PS*.76,burnt:1}).rotation.x=.12;
  block(GX0,GX1,GZ0,GZ1,0,.5,m.rub); broken(face('x',GX1),GZ0,GZ1,s=>5.5+Math.sin(s)*1.4,BP); broken(face('z',GZ1),GX0,GX1,s=>s>-10?3.2:6.8,BP); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>7.5,BP); broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>7.8,BP); rubble(GX0+.5,GX1-.5,GZ0+.5,GZ1-.5,2.8,140,{ember:.1});
  { const L=[]; for(const [F,a0,b0] of [[face('x',GX1),GZ0,GZ1],[face('z',GZ1),GX0,GX1]]) for(let i=0;i<5;i++) if(i!==3){ const s=a0+(b0-a0)*(i+.5)/5; F.bb(L,s-.85,s+.85,1.4,3.0,.02,.1,[14,13,12]); for(const [p,q,u,v] of [[-1.05,-.85,1.3,3.1],[.85,1.05,1.3,3.1],[-1.05,1.05,3.0,3.2]]) F.bb(L,s+p,s+q,u,v,0,.2,[176,172,162]); } mesh(L); } K.radome(-14.6,6.2,4.6,2.5,{burnt:1});
  { const L=[],F=face('x',GX1),Z=face('z',GZ1),w=(GZ1-GZ0)/NB,v=(GX1-GX0-3)/NB,q=()=>H.shade(H.pick(C.burn(WHITEP)),.2); for(let i=0;i<=NB;i++){ F.bb(L,GZ0+i*w-(i?.17:0),GZ0+i*w+(i<NB?.17:0),0,[8.4,5.2,8.6,4.2,6.4,3.4][i],0,.95,q()); Z.bb(L,GX0+i*v-(i?.17:0),GX0+i*v+.17,0,[8.6,8.2,4.2,5,3.2,2.6][i],0,.95,q()); } for(let i=0;i<NB;i++){ if(i!==3) F.bb(L,GZ0+i*w,GZ0+(i+1)*w,GF-.2,GF+.2,0,1.05,q()); if(i<2) [GF,i?0:2*GF].forEach(y=>y&&Z.bb(L,GX0+i*v,GX0+(i+1)*v,y-.2,y+.2,0,1.05,q())); if(i<3) F.bb(L,GZ0+i*w+.17,GZ0+i*w+.26,.3,GF-.3,.1,.9,C.K(REV[i],.6)); } mesh(L); }
  K.mast(0,{tilt:[[MX+.4,9,MZ],[MX+13.5,.9,MZ+3.2]],cols:[92,104,96]}); { const L=[]; lattice(L,[MX,.6,MZ],[MX,9,MZ],[1,0,0],[0,0,1],MW*.85,[150,140,130],.12); mesh(L); }
  K.launcher({burnt:1,shuttle:0});
},

// 2: low heap: the drone's tail and wing on the scorched apron, the mast lying in the rubble, a split radome
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb}=H, K=kit(H), C=K.C, BP={cols:C.burn(WHITEP)}, BG={cols:C.burn(WHITEP).concat(C.burn(GG))};
  scorch(HX0,AX1,HZ0,GZ1); block(HX0,HX1,HZ0,HZ1,0,.5,m.rub); block(GX0,GX1,GZ0,GZ1,0,.4,m.rub); block(AX0,AX1,AZ0,AZ1,0,.22,m.rub);
  broken(flip(face('z',HZ0+.4)),HX0,HX1,s=>2.2-Math.max(0,s+4)*.05,BG); broken(flip(face('x',HX0+.4)),HZ0,HZ1,s=>2.4,BG); broken(face('z',HZ1),HX0,HX1,s=>s<-12?1.6:.7,BG); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,2.2,260);
  broken(flip(face('z',GZ0+.4)),GX0,GX1,s=>2.0,BP); broken(flip(face('x',GX0+.4)),GZ0,GZ1,s=>2.2,BP); rubble(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,1.8,160); K.radome(-14.6,1.4,6.4,2.5,{burnt:1});
  C.sheetfall(HX0+.5,HX1,HZ0+.5,HZ1-.5,46,GG,1.9); K.uav(PX+2.6,.5,PZ,{s:PS*.76,burnt:1}).scale.y=.7; K.mast(0,{tilt:[[MX+.8,.9,MZ],[MX+14,.9,MZ+3.2]],cols:[84,94,88]}); rubble(AX0,AX1,AZ0,AZ1,1.0,40);
}}); }
