// French vehicle factory (fr-garage), 4 × 4 tiles: the same plan as `garage`. Kept: the long assembly hall with four tall vehicle bays on
// the sunlit side, one open with a carrier nosing out; the test track on its roof; the taller paint shop behind with two stacks; the
// concrete spiral test ramp with the glazed control cab as the skyline.
// French: an Art Deco motor works of the 1930s. Smooth cream render with fluted fins, a stepped front parapet with the name AUTOMOBILES, wine-red
// folding doors with small panes and big numbers, long steel windows, a glazed stair, an enamel advertising panel with the carrier on the end wall, a zinc roof
// lantern, plain round concrete stacks, a flat zinc dome on the cab, and a tall boxy eight-wheeled carrier.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const AX0=-8, AX1=13, AZ0=-15, AZ1=15, AE=16;            // assembly hall box and wall height
const BZ=[-11.25,-3.75,3.75,11.25], DW=3.2, DH=10, OPEN=2;     // vehicle bays on +X: centres, half width, door height, the open one
const RD=11;                                                // depth of the open bay
const PX0=-20, PX1=-8, PZ0=-13, PZ1=7, PE=21;               // paint shop
const HX=9.2, HZ=-20.8, HRI=2.3, HRO=5.6, HTOP=AE, TURNS=4, CORE=31;  // spiral test ramp: centre, ramp radii, top, turns, core height
const STK=[[-17.4,-9.6,30],[-13.6,-9.6,28]];              // paint shop stacks: x, z, height
const APRON=17.6, PIL=[-15,-7.5,0,7.5,15];                  // edge of the bay aprons, pilaster lines
const GY0=11.55, GY1=15.2;                                  // the tall glazed strip over the bays
const LX0=-17.2, LX1=-10.8, LZ0=-6.4, LZ1=5.2, LY=PE+2.3;   // roof lantern of the paint shop
const WHITEP=[[232,222,198],[224,214,189],[239,230,208],[216,205,180]], TEAL=[[112,150,152],[128,166,164],[94,130,136],[142,174,172],[104,140,146]], GATE=[126,50,48], RW=[[198,64,46],[236,232,220]], RK=[[126,54,50],[236,228,206]];   // cream render, glass, doors, track and ramp kerbs
const roofs=C=>({ lantern:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LY,h:1.7,over:.6,kind:'gable',ax:'z',gable:'render',gcols:WHITEP,mat:'zinc',s:.7,band:0} });
// carrier on the end-wall mosaic, 15 tiles wide: H hull, W wheel, G gun and turret
const PIC=['....GGGGG......','GGGGGGGGGG.....','....HHHHHHHHHHH','..HHHHHHHHHHHHH','.HHHHHHHHHHHHHH','HHHHHHHHHHHHHHH','.WW.WW.WW.WW...','.WW.WW.WW.WW...'];

const kit=H=>{
  const C=FR(H), {m,bb,bg,at,cy,GEO,mesh,shade,pick,R,J,THREE,face,add,group,PRIMER,BURNT,YEL,STEEL,WARM,bx}=H, flip=C.flip;
  const pan=(F,a,b,y0,y1,holes=[],o={})=>C.wall(F,a,b,y0,y1,WHITEP,{tw:1.5,th:1.35,holes});
  // steel factory windows with cream mullions, a heavier post every k panes
  const teal=(F,s0,s1,y0,y1,nx,ny,{warm=.08,k=3}={})=>{ F.bx(s0,s1,y0,y1,0,.1,m.black); const w=(s1-s0)/nx,h=(y1-y0)/ny,G=[],L=[]; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(G,s0+i*w+.06,s0+(i+1)*w-.06,y0+j*h+.06,y0+(j+1)*h-.06,.1,.18,shade(R()<warm?pick(WARM):pick(TEAL),.3)); for(let i=0;i<=nx;i+=k) F.bb(L,s0+i*w-.1,s0+i*w+.1,y0-.1,y1+.1,.05,.34,[226,228,222]); [[y0-.24,y0],[y1,y1+.18]].forEach(([a,b])=>F.bb(L,s0-.15,s1+.15,a,b,.05,.46,[226,228,222])); mesh(G,m.pane); mesh(L); };
  // folding gate: four framed steel leaves in a shallow zigzag, small panes near the top, number painted across the middle
  const leaf=(L,G,F,a,b,h,d,q=GATE)=>{ F.bb(L,a+.04,b-.04,.1,h,d-.12,d,H.shade(q.map(v=>v*.72),.1)); const n=6; for(let j=0;j<n;j++){ const y0=.25+j*(h-.4)/n,y1=.25+(j+1)*(h-.4)/n-.1; if(j===4){ F.bb(G,a+.24,b-.24,y0+.06,y1-.06,d,d+.06,shade(pick(TEAL),.3)); continue; } F.bb(L,a+.18,b-.18,y0,y1,d,d+.08,shade(q,.16)); if(j!==4) F.bb(L,a+.32,b-.32,y0+.62*(y1-y0)/1,y0+.72*(y1-y0),d+.08,d+.12,shade(q.map(v=>v*1.18),.1)); } [a+.04,b-.18].forEach(s=>F.bb(L,s,s+.14,.1,h,d,d+.13,shade(q.map(v=>v*1.12),.1))); };
  const gate=(F,a,b,h,num,open)=>{ const L=[],G=[],w=(b-a)/4; F.bb(L,a,b,h-.05,h+.2,0,.6,STEEL[0]); if(open){ // leaves folded back against the jambs
      [[a,1],[b,-1]].forEach(([s,e])=>[0,1].forEach(i=>{ const s0=s+e*(.06+i*.34),s1=s+e*(.28+i*.34); F.bb(L,Math.min(s0,s1),Math.max(s0,s1),.1,h-.1,-.2,1.5-i*.12,shade(GATE.map(v=>v*(i?.92:1.08)),.12)); for(let j=0;j<5;j++) F.bb(L,Math.min(s0,s1)-.05,Math.max(s0,s1)+.05,.5+j*(h-1)/5,.75+j*(h-1)/5,-.18,1.53-i*.12,shade(GATE.map(v=>v*1.2),.1)); })); }
    else { F.bx(a,b,.05,h,0,.05,m.black); for(let i=0;i<4;i++) leaf(L,G,F,a+i*w,a+(i+1)*w,h,i%2?.2:.42); if(num){ const T=[]; C.letters(T,F,(a+b)/2,4.4,num,2.2,C.LETTER,{d0:.5,d1:.58,weight:.18}); mesh(T,m.sign); } }
    mesh(L); if(G.length) mesh(G,m.pane); };
  const pilasters=(n=[6,6,6,6,6],cols=WHITEP)=>{ const F=face('x',AX1),L=[]; PIL.forEach((z,k)=>{ for(let j=0;j<n[k];j++) F.bb(L,z-.75,z+.75,j*2.667+.03,(j+1)*2.667-.03,0,.8,shade(pick(cols),.14)); if(n[k]===6&&cols===WHITEP) [-.4,0,.4].forEach(o=>{ for(let j=0;j<6;j++) F.bb(L,z+o-.12,z+o+.12,j*2.667+.05,(j+1)*2.667-.05,.8,1.02,shade(C.ST,.08)); }); }); mesh(L); };
  // stepped front parapet in the middle of the lit edge; sign 0 leaves the name off
  const deco=(sign=1)=>{ const F=face('x',AX1+.2),L=[]; [[11.6,AE,AE+2.0],[9.3,AE+2.0,AE+3.9],[4.4,AE+3.9,AE+4.8]].forEach(([w,y0,y1])=>{ bx(AX1-.8,AX1+.2,y0,y1,-w,w,m.slab); C.wall(F,-w,w,y0,y1,WHITEP,{tw:1.5,th:1.0}); C.wall(face('z',w),AX1-.8,AX1+.2,y0,y1,WHITEP,{tw:1}); C.wall(flip(face('x',AX1-.8)),-w,w,y0,y1,WHITEP,{tw:1.5,th:1}); const n=Math.round(w); for(let i=0;i<n;i++) bb(L,AX1-.95,AX1+.5,y1,y1+.22,-w-.1+(2*w+.2)*i/n+.01,-w-.1+(2*w+.2)*(i+1)/n-.01,shade(C.ST,.08)); }); [-10.4,10.4].forEach(z=>[-.5,0,.5].forEach(o=>F.bb(L,z+o-.13,z+o+.13,AE+.2,AE+2.9-Math.abs(o)*.8,0,.34,shade(C.ST,.06)))); [-2.4,-1.6,-.8,0,.8,1.6,2.4].forEach(o=>F.bb(L,o-.14,o+.14,AE+4.0,AE+5.35-Math.abs(o)*.22,0,.3,shade(GATE,.08))); mesh(L); if(sign) C.hsign(F,0,AE+2.55,'AUTOMOBILES',{size:1.42,pad:.45}); };
  // hull skinned between cross-sections [x, y0,w0, y1,w1, y2,w2] (half widths), flat facets
  const loft=(St,mt,g)=>{ const P=St.map(([x,a,b,c,d,e,f])=>[[x,a,-b],[x,c,-d],[x,e,-f],[x,e,f],[x,c,d],[x,a,b]]),p=[],mid=[0,1.3,0]; const tri=(a,b,c)=>{ const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]],o=a.map((v,i)=>(v+b[i]+c[i])/3-(i?mid[i]:Math.max(-2.5,Math.min(2.5,(a[0]+b[0]+c[0])/3)))); n[0]*o[0]+n[1]*o[1]+n[2]*o[2]<0?p.push(...a,...c,...b):p.push(...a,...b,...c); };
    for(let i=0;i<P.length-1;i++) for(let k=0;k<6;k++){ const j=(k+1)%6; tri(P[i][k],P[i+1][k],P[i+1][j]); tri(P[i][k],P[i+1][j],P[i][j]); } [P[0],P[P.length-1]].forEach(q=>{ for(let k=1;k<5;k++) tri(q[0],q[k],q[k+1]); }); const G=new THREE.BufferGeometry(); G.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); G.computeVertexNormals(); return add(G,mt,0,0,0,g); };
  // eight-wheeled carrier pointing +X: tall boxy hull, evenly spaced big wheels, flat angular turret with a 25 mm gun
  const btr=(x,z,turn,{y=0,s=1,tilt=0,burnt=0}={})=>{ const g=group(x,y,z); g.rotation.set(0,turn,0); const h=group(0,0,0,g); h.rotation.z=tilt; g.scale.setScalar(s*1.06); const hull=burnt?m.rub:C.hullm(), O=[104,118,84], q=c=>burnt?shade([62,58,55],.2):shade(c,.1), d=burnt?-.32:0;
    const b0=group(0,d,0,h); loft([[-3.75,.95,.95,1.35,1.36,2.42,1.22],[-3.4,.62,.95,1.35,1.42,2.5,1.24],[1.7,.6,.95,1.35,1.44,2.5,1.24],[2.9,.68,.95,1.34,1.42,1.98,1.2],[3.8,1.05,.95,1.25,1.3,1.42,1.15]],hull,b0);
    const L=[]; [2.55,.95,-.75,-2.5].forEach(wx=>[-1,1].forEach(e=>{ L.push([at(cy(burnt?.5:.66,burnt?.5:.66,.42,14),wx,.6-(burnt?.12:0),e*1.2,PI/2),[30,28,27]],[at(cy(.3,.3,.46,10),wx,.6-(burnt?.12:0),e*1.21,PI/2),q([104,116,82])]); })); h.add(mesh(L));
    const Q=[], box=(a,b,c,w,t,dd,cc)=>Q.push([at(GEO(w,t,dd),a,b,c),q(cc)]); [-1,1].forEach(e=>{ // side ledge, firing ports, middle door, exhaust, lamps
      Q.push([at(GEO(5.6,.07,.24),-.6,1.43,e*1.5),q(O)]); [-2.2,-1.4,.9].forEach(px=>Q.push([at(cy(.11,.11,.1,8),px,1.8,e*1.24,PI/2-e*.55),q([44,46,40])])); Q.push([at(GEO(.85,.62,.07),.1,1.78,e*1.26,-e*.56),q([112,130,84])]); Q.push([bg([-3.4,1.62,e*1.28],[-2.2,1.72,e*1.3],.13,.13,8),q([78,76,68])]); box(3.3,1.72,e*.86,.22,.2,.24,burnt?O:[250,238,200]); });
    Q.push([at(GEO(.08,1.0,1.9),3.3,1.75,0,0,0,1.0),q([116,130,94])]); for(let k=0;k<5;k++) box(-3.1+k*.3,2.54,.5,.12,.06,1.1,[56,60,48]); [-.7,.5].forEach(o=>box(-2.2,2.54,o-.1,.8,.08,.6,[92,104,74])); box(2.35,2.36,-.6,.5,.2,.55,[92,104,74]); [-1,1].forEach(e=>[-2.6,-1.3,0,1.3].forEach(px=>box(px,1.95,e*1.38,1.18,.72,.1,px%2.6?[112,126,90]:[96,110,78])));
    b0.add(mesh(Q)); const t=group(.35,2.5,0,b0); if(burnt) t.rotation.set(.3,.5,.12); add(cy(1.02,1.05,.14,16),burnt?m.rub:m.team,0,.05,0,t); H.frustum([[1.15,-.6],[1.15,.6],[-1.2,.85],[-1.2,-.85]],[[.7,-.5],[.7,.5],[-1.05,.7],[-1.05,-.7]],.1,.72,hull,t); const T=[]; T.push([bg([.9,.4,.1],[3.0,.46,.1],.08,.06,8),q([52,54,50])],[bg([2.75,.45,.1],[3.05,.46,.1],.1,.1,8),q([40,42,40])],[at(GEO(.42,.3,.4),.2,.86,-.35),q([80,92,66])],[at(GEO(.06,.2,.3),.43,.88,-.35),q([70,120,130])],[at(cy(.26,.28,.12,12),-.4,.78,.3),q([84,96,70])]); [-1,1].forEach(e=>[0,1].forEach(i=>T.push([bg([-.3-i*.25,.45,e*.82],[-.1-i*.25,.62,e*1.02],.07,.07,6),q([64,74,54])]))); t.add(mesh(T)); return g; };
  // helix up to a number of turns; wine and cream kerb, burnt = scorched concrete with no kerb
  const helix=(turns,burnt)=>{ const cols=burnt?BURNT:WHITEP, N=Math.round(turns*24), rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), L=[],P=[],K=[];
    for(let i=0;i<N;i++){ const t=(i+.5)/24*2*PI, yy=HTOP/TURNS*(i+.5)/24, put=(g,r,y)=>{ g.rotateX(-sl); g.rotateY(-t); g.translate(HX+Math.cos(t)*r,y,HZ+Math.sin(t)*r); return g; };
      L.push([put(GEO(HRO-HRI,.5,2*PI*rm/24+.06),rm,yy-.25),shade(pick(cols),.12)]); if(!burnt&&i%2) K.push([put(GEO(.1,.04,.9),rm,yy+.02),[236,236,230]]); if(burnt&&i>N-4) continue; P.push([put(GEO(.34,1.1,2*PI*HRO/24+.04),HRO-.17,yy+.55),shade(pick(cols),.13)]); if(!burnt) K.push([put(GEO(.36,.24,2*PI*HRO/24+.04),HRO-.17,yy+1.2),RK[(i>>1)%2]]); }
    mesh(L); mesh(P); if(K.length) mesh(K); const top=HTOP*turns/TURNS, D=[]; for(let k=0;k<8;k++){ const t=k/8*2*PI+.2, h=Math.min(HTOP,top+.5); D.push([at(cy(.32,.36,h,10),HX+Math.cos(t)*(HRO-.5),h/2,HZ+Math.sin(t)*(HRO-.5)),shade(pick(cols),.1)]); } mesh(D); add(cy(HRO+.3,HRO+.3,.4,24),m.slab,HX,.2,HZ); };
  const core=(h,burnt)=>H.silo(HX,HZ,HRI-.15,h,{q:burnt?[106,102,97]:[222,213,190],dome:0,rows:Math.max(2,Math.round(h/2.1)),n:14});
  // paint shop lantern: glazed sides standing on the deck
  const lantern=()=>{ bx(LX0+.1,LX1-.1,PE,LY,LZ0+.1,LZ1-.1,m.slab); teal(face('x',LX1-.1),LZ0+.3,LZ1-.3,PE+.75,LY-.2,9,1,{k:1}); teal(face('z',LZ1-.1),LX0+.3,LX1-.3,PE+.75,LY-.2,5,1,{k:1}); C.wall(flip(face('x',LX0+.1)),LZ0+.1,LZ1-.1,PE,LY,WHITEP); C.wall(flip(face('z',LZ0+.1)),LX0+.1,LX1-.1,PE,LY,WHITEP); };
  // enamel advertising panel on the end wall: cream carrier over a road, rays of two greens behind it
  const mosaic=(F,a,b,y0,y1)=>{ F.bx(a-.25,b+.25,y0-.25,y1+.25,0,.12,m.white); const n=19,e=(b-a)/n,k=Math.round((y1-y0)/e),f=(y1-y0)/k,L=[],r0=Math.round(k*.34); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const c=(PIC[PIC.length-1-(j-r0-1)]||'')[i-2], an=Math.atan2(j-k*.34,i-n*.5), ray=Math.floor((an+PI)/(PI/9))%2; let q=j<r0-1?GATE:j<r0?C.LETTER:ray?[34,74,56]:[46,90,68]; if(j>=r0&&c==='H') q=[255,250,232]; else if(j>=r0&&c==='G') q=[240,228,196]; else if(j>r0&&c==='W') q=[24,26,28]; F.bb(L,a+i*e+.03,a+(i+1)*e-.03,y0+j*f+.03,y0+(j+1)*f-.03,.1,.26,shade(q,.12)); } mesh(L); const T=[]; C.letters(T,F,(a+b)/2,y1-1.35,'AUTO',1.45,C.LETTER,{d0:.26,d1:.38,weight:.2}); mesh(T,m.sign); };
  // round concrete stack lying down, sooty
  const fallen=(A,B,r)=>{ const L=[],n=7; for(let i=0;i<n;i++){ const a=A.map((v,j)=>v+(B[j]-v)*i/n),b=A.map((v,j)=>v+(B[j]-v)*(i+.95)/n); L.push([bg(a,b,r,r,14),shade((i%2?[196,190,180]:[176,168,154]).map(v=>v*.72),.2)]); } mesh(L); };
  return {C,flip,pan,teal,gate,leaf,pilasters,btr,helix,core,lantern,deco,mosaic,fallen,RF:roofs(C)};
};

registerBuilding({ id:'fr-garage', name:'French Vehicle Factory', role:'Builds wheeled armored vehicles · 4 × 4 tiles', dist:116, ty:13, seed:83,

build(H){
  const {skin,CLAD,STEEL,THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,unit,mesh,GEO,block,flat,pipe,YEL,BLU,RED,drum,wheel,tufts}=H;
  const K=kit(H), {C,flip,pan,teal,RF}=K, W=[226,228,222], DK=[52,60,66], LT=[255,226,160], FX=face('x',AX1), FZ=face('z',AZ1);

  // ---------- assembly hall: solid core, the open bay carved out as a lit recess ----------
  { const [a,b]=[BZ[OPEN]-DW,BZ[OPEN]+DW];
    block(AX0,AX1-RD,AZ0,AZ1,0,AE,m.slab); block(AX1-RD,AX1,AZ0,a,0,AE,m.slab); block(AX1-RD,AX1,b,AZ1,0,AE,m.slab); block(AX1-RD,AX1,a,b,DH+.2,AE,m.slab);
    bx(AX1-RD,AX1+.1,0,.16,a,b,m.inC); bx(AX1-RD,AX1-RD+.2,.1,DH+.2,a,b,m.inC); bx(AX1-RD,AX1,.1,DH+.2,a,a+.2,m.inC); bx(AX1-RD,AX1,.1,DH+.2,b-.2,b,m.inC);
    { const L=[]; for(let i=0;i<4;i++) bb(L,AX1-RD+1.2+i*2.4,AX1-RD+2.2+i*2.4,DH-.1,DH+.15,a+.6,b-.6,[255,236,190]); mesh(L,m.sign); skin(face('x',AX1-RD+.2),a+.25,b-.25,.2,DH+.1,{cols:CLAD.map(q=>q.map(v=>v*.8)),mt:m.any}); const Q=[]; for(let i=0;i<5;i++) bb(Q,AX1-RD+.3,AX1-.3,.17,.2,a+.6+i*1.2,a+.7+i*1.2,YEL); bb(Q,AX1-RD+.4,AX1-RD+3,.2,2.6,a+.4,a+1.6,[60,110,104]); bb(Q,AX1-RD+.4,AX1-RD+1.4,.2,4.4,b-2.4,b-.4,[176,180,176]); mesh(Q,m.inS); } }
  const y=flat(AX0,AX1,AZ0,AZ1,AE,{p:1.1,o:.3});

  // +X face: fluted cream piers, folding doors, the long steel windows, a thin canopy
  K.pilasters(); pan(FX,AZ0+.1,AZ1-.1,DH+.7,AE-.1,[[AZ0+.7,AZ1-.7,GY0-.2,GY1+.2]],{h:5.2}); PIL.slice(0,4).forEach(z=>teal(FX,z+.8,z+6.7,GY0,GY1,6,3));
  BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.7,0,.9,m.steel); K.gate(FX,a,b,DH,String(4-i),i===OPEN); });
  trim(FX,AZ0,AZ1,AE-.28,.62);

  // +Z end: glazed stair tower with the staff door, two rows of windows, the top strip, the enamel panel
  { const P=C.grid([-6.3,-3.7,-1.1],[4.3,8.4]); pan(FZ,AX0+.1,AX1-.1,.05,AE-.1,[...C.holes(P,1.9,2.3),[AX0+.6,4.6,GY0-.2,GY1+.2],[.7,4.7,0,GY0-.3],[5.7,12.5,1.7,15.1]]); P.forEach(([s,y])=>teal(FZ,s-.9,s+.9,y-1.1,y+1.1,3,3,{warm:.2})); teal(FZ,AX0+.9,4.5,GY0,GY1,12,3); C.stairtower(FZ,.9,4.5,GY0-.5,{d:.8,floor:2.7,cols:WHITEP});
    K.mosaic(FZ,6.0,12.2,2.0,14.8); trim(FZ,AX0,AX1,AE-.28,.5); }
  // shaded walls
  pan(flip(face('z',AZ0)),AX0+.1,AX1-.1,.05,AE-.1); pan(flip(face('x',AX0)),PZ1+.1,AZ1-.1,.05,AE-.1); pan(flip(face('x',AX0)),AZ0+.1,PZ0-.1,.05,AE-.1);

  // ---------- roof test track: dark asphalt ring inside the parapet, wine and cream kerbs, two glazed ridges in the middle ----------
  { const L=[],w=3.4,a0=AX0+.6,a1=AX1-.6,c0=AZ0+.6,c1=AZ1-.6; const tile=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/2.4)),nz=Math.max(1,Math.round((z1-z0)/2.4)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+(x1-x0)*i/nx+.03,x0+(x1-x0)*(i+1)/nx-.03,y,y+.14,z0+(z1-z0)*j/nz+.03,z0+(z1-z0)*(j+1)/nz-.03,shade([64,66,70],.18)); };
    tile(a0,a1,c0,c0+w); tile(a0,a1,c1-w,c1); tile(a0,a0+w,c0+w,c1-w); tile(a1-w,a1,c0+w,c1-w); mesh(L);
    const Q=[]; [[a0+w,c0+w],[a1-w,c0+w],[a0+w,c1-w],[a1-w,c1-w]].forEach(([x,z])=>{ for(let i=0;i<6;i++){ const u=i*.7,sz=z<0?1:-1,sx=x<0?1:-1; bb(Q,x-.2,x+.2,y,y+.32,z+sz*u-.32,z+sz*u+.32,RW[(i+1)%2]); bb(Q,x+sx*u-.32,x+sx*u+.32,y,y+.32,z-.2,z+.2,RW[i%2]); } });
    for(let i=0;i<9;i++) bb(Q,AX1-.6-w/2-.08,AX1-.6-w/2+.08,y+.14,y+.17,c0+w+1+i*2.3,c0+w+2.2+i*2.3,W); for(let i=0;i<6;i++) bb(Q,a0+w+.6+i*2.3,a0+w+1.8+i*2.3,y+.14,y+.17,c1-w/2-.08,c1-w/2+.08,W); mesh(Q);
    // glazed ridges: pale kerb, two slopes of blue-green panes, metal cap
    const S=[],G=[],B=[]; [-.6,5.4].forEach(x=>{ const z0=-8,z1=6,n=11,e=(z1-z0)/n; bb(S,x-2.3,x+2.3,y,y+.55,z0-.1,z1+.1,[196,198,192]); for(let i=0;i<n;i++) [-1,1].forEach(s=>[0,1].forEach(j=>{ const u=.55+j*1.05; G.push([at(GEO(1.12,.08,e-.12),x+s*u*.98,y+1.62-u*.44,z0+(i+.5)*e,0,0,-s*.42),shade(pick(TEAL).map(v=>v*.74),.34)]); })); H.extrude([[x-2.1,y+.5],[x+2.1,y+.5],[x,y+1.5]],z1-z0-.1,m.black,(z0+z1)/2,H.root,0); bb(S,x-.22,x+.22,y+1.5,y+1.72,z0-.05,z1+.05,[150,156,160]); }); mesh(S); mesh(G,m.pane);
    unit(2.6,y,8.4,3.6,1.3,2.6,2); unit(-2.6,y,-9.5,2.4,1.1,2.0,1); unit(6.0,y,-9.6,2.4,1.1,1.8,1); K.btr(.6,c1-w/2,PI,{y:y+.14,s:.95}); }
  // stepped parapet with the plant's name over the lit front
  K.deco();

  // ---------- paint shop: taller cream block, roof lantern with a zinc roof, two concrete stacks ----------
  { block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const yp=flat(PX0,PX1,PZ0,PZ1,PE,{p:.9,o:.3}), F=face('z',PZ1), B=flip(face('x',PX0)), N=flip(face('z',PZ0)), acc=null;
    pan(F,PX0+.1,PX1-.1,.05,PE-.1,[[PX0+1.1,PX1-1.1,12.7,15.6],[PX0+1,PX0+6.6,4.9,11.7]]); teal(F,PX0+1.3,PX1-1.3,12.9,15.4,9,2); pan(B,PZ0+.1,PZ1-.1,.05,PE-.1,[]); pan(N,PX0+.1,PX1-.1,.05,PE-.1); pan(face('x',PX1),PZ0+.1,PZ1-.1,AE,PE-.1,[],{h:2.45}); trim(F,PX0,PX1,PE-1.2,.5); trim(face('x',PX1),PZ0,PZ1,PE-1.2,.4); [12.3,16.0,17.6].forEach(q=>C.stringcourse(F,PX0,PX1,q,{h:.3,d:.3})); C.stringcourse(face('x',PX1),PZ0,PZ1,17.6,{h:.3,d:.3});
    const L=[]; for(let i=0;i<10;i++) F.bb(L,PX0+1.2,PX0+6.4,5.2+i*.62,5.5+i*.62,.15,.55,[150,156,158]); F.bb(L,PX0+1.0,PX0+6.6,5.0,11.6,0,.2,[40,44,46]); mesh(L);
    K.lantern(); C.seamroof(RF.lantern);
    // cyclone filters and ducts beside the stacks
    const U=[]; STK.forEach(([x,z])=>{ [1.9].forEach(o=>{ U.push([at(cy(.8,.8,1.7,12),x+o,yp+2.6,z+.2),[182,190,192]],[at(cy(.8,.25,1.1,12),x+o,yp+1.2,z+.2),[166,174,178]],[at(cy(.28,.28,.8,8),x+o,yp+3.8,z+.2),[120,128,132]]); [-.6,.6].forEach(d=>bb(U,x+o+d-.06,x+o+d+.06,yp,yp+2,z+.1,z+.3,DK)); }); bb(U,x-.35,x+2.2,yp+2.5,yp+3.2,z-.1,z+.5,[176,184,188]); }); bb(U,-18.6,-10.6,yp,yp+.3,-12.2,-11.8,STEEL[1]); mesh(U);
    STK.forEach(([x,z,h])=>C.bstack(x,z,h,1.05,{y0:yp,cols:C.CONCRETE,taper:.84})); unit(-9.6,yp,-9.5,1.8,1.1,3,2); }

  // ---------- spiral test ramp: concrete helix round a core, climbing to the roof track ----------
  { K.helix(TURNS); K.core(CORE-3.6); const rm=(HRI+HRO)/2, sl=Math.atan2(HTOP/TURNS,2*PI*rm), cy0=CORE-3.6, R0=3.0, G=[], Q=[];
    add(cy(R0+.2,HRI,.6,16),m.slab,HX,cy0+.3,HZ); for(let i=0;i<16;i++){ const t=i/16*2*PI; [[cy0+.7,cy0+1.6],[cy0+1.7,cy0+2.6]].forEach(([a,b])=>G.push([at(GEO(2*R0*Math.tan(PI/16)-.12,b-a-.1,.14),HX+Math.cos(t)*R0,(a+b)/2,HZ+Math.sin(t)*R0,0,-t+PI/2,0),shade(pick(TEAL),.3)])); } mesh(G,m.pane);
    add(cy(R0-.1,R0-.1,2.1,16),m.black,HX,cy0+1.65,HZ); add(cy(R0+.12,R0+.12,.5,16),m.team,HX,cy0+.7,HZ); for(let k=0;k<8;k++){ const t=k/8*2*PI; Q.push([at(GEO(.14,2,.14),HX+Math.cos(t)*(R0+.06),cy0+1.65,HZ+Math.sin(t)*(R0+.06)),W]); } Q.push([bg([HX,cy0+4,HZ],[HX,cy0+6.6,HZ],.09,.06,5),[190,198,202]]); mesh(Q);
    C.cloche(HX,HZ,cy0+2.75,R0+.55,1.5,{n:8,prof:'dome',mat:'zinc',fine:.8,epi:0}); add(cy(.5,.7,.5,12),m.steel,HX,cy0+4.3,HZ); add(new THREE.SphereGeometry(.26,8,6),m.lamp,HX,cy0+6.7,HZ);
    // bridge from the ramp top onto the roof track, ramp mouth at the ground
    const Bd=[]; bb(Bd,HX-1.6,HX+1.6,HTOP-.4,HTOP+.12,HZ+HRO-.4,AZ0+.8,[186,186,180]); [HX-1.6,HX+1.6].forEach(x=>{ [.6,1.15].forEach(h=>Bd.push([bg([x,HTOP+h,HZ+HRO-.4],[x,HTOP+h,AZ0+.8],.06,.06,4),YEL])); }); mesh(Bd);
    const M=[]; bb(M,HX+HRI,HX+HRO+1.6,0,.14,HZ-1.6,HZ+1.6,[160,158,152]); for(let i=0;i<6;i++) bb(M,HX+HRO+1.2,HX+HRO+1.6,.14,.3,HZ-1.6+i*.55,HZ-1.1+i*.55,RK[i%2]); mesh(M);
    const f=1.93, t=f*2*PI; K.btr(HX+Math.cos(t)*rm,HZ+Math.sin(t)*rm,-t-PI/2,{y:HTOP*f/TURNS+.02,s:.85,tilt:sl}); }

  // ---------- the carrier in the open bay, nose out of the door; precast apron slabs ----------
  K.btr(AX1-.3,BZ[OPEN],0,{y:.14,s:1.15});
  { const L=[]; BZ.forEach(z=>{ for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(L,AX1+.1+i*2.25,AX1+2.25+i*2.25,0,.14,z-3.3+j*2.2+.05,z-1.1+j*2.2-.05,shade([160,158,152],.2)); }); for(let i=0;i<20;i++) bb(L,AX1+4.6,AX1+4.7,0,.16,AZ0+i*1.5+.1,AZ0+(i+1)*1.5-.1,RW[i%2]); mesh(L); }

  // ---------- finish: canopy, corner trims, downpipes, lamps, ladders ----------
  { const L=[],Q=[]; const lampAt=(F,s,yy)=>{ F.bb(L,s-.4,s+.4,yy,yy+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,yy-.12,yy,.12,.88,LT); };
    { const D=[]; for(let i=0;i<20;i++) FX.bb(D,AZ0-.1+i*1.51,AZ0+1.36+i*1.51,DH+.75,DH+.95,0,2.1,shade([150,156,158],.16)); FX.bb(D,AZ0-.2,AZ1+.2,DH+.7,DH+1.1,2.05,2.3,W); PIL.forEach(z=>FX.bb(D,z-.12,z+.12,DH-1.4,DH+.75,.8,2.0,DK)); mesh(D); BZ.forEach(z=>FX.bb(Q,z-2.4,z+2.4,DH+.6,DH+.73,.95,1.8,LT)); }
    [[AX1+.1,AZ1+.1]].forEach(([x,z])=>bb(L,x-.2,x+.22,0,AE+1.1,z-.2,z+.22,W)); C.downpipe(FZ,[AX0+.35,5.15],.1,AE-.6,{d:.42}); C.downpipe(face('z',PZ1),[PX0+.5],.1,PE-1.7,{d:.42});
    // rail along the front of the track and the paint shop roof
    const rail=(pts,yy)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.8)); [.6,1.15].forEach(h=>L.push([bg([a[0],yy+h,a[1]],[b[0],yy+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,yy,z],[x,yy+1.15,z],.06,.06,4),YEL]); } } };
    rail([[AX0+.4,AZ1+.1],[AX1+.1,AZ1+.1]],y+.9); rail([[PX0+.2,PZ1+.1],[PX1,PZ1+.1]],PE+.85);
    const LF=face('z',PZ1); for(let yy=.5;yy<PE+1;yy+=.55) LF.bb(L,PX1-2.4,PX1-1.6,yy,yy+.09,.3,.42,DK); [PX1-2.45,PX1-1.6].forEach(s=>LF.bb(L,s,s+.1,.3,PE+1.6,.28,.44,DK)); [4,8,12].forEach(yy=>LF.bb(L,PX1-2.7,PX1-1.3,yy,yy+.12,.2,1.0,YEL));
    lampAt(face('z',PZ1),PX0+3.8,4.2); bb(L,PX0+.8,PX0+3.2,.1,2.2,PZ1+.6,PZ1+2.4,[96,120,112]); for(let i=0;i<5;i++) bb(L,PX0+.9+i*.45,PX0+1.1+i*.45,.3,2.0,PZ1+2.4,PZ1+2.7,[116,140,132]); mesh(L); mesh(Q,m.sign); }

  // ---------- props tight to the walls: wheels, drums, crates of parts ----------
  { const P=[]; wheel(P,AX1+1.6,AZ1+1.6,4); wheel(P,AX1+3.6,AZ1+1.5,3); wheel(P,AX1+1.5,AZ0-1.4,2); [[AX1+5.6,AZ1+1.2,[96,112,84]],[AX1+6.6,AZ1+1.9,RED],[-5,AZ1+1.3,RED],[-6.2,AZ1+1.6,[96,112,84]]].forEach(q=>drum(P,...q));
    for(let i=0;i<3;i++) for(let j=0;j<1+(i<2);j++){ const x=6.4+i*2.3,z=AZ1+1.5; bb(P,x-1,x+1,j*1.1,j*1.1+1.0,z-.8,z+.8,shade([104,118,76],.2)); [-.6,.6].forEach(o=>bb(P,x+o-.1,x+o+.1,j*1.1,j*1.1+1.04,z-.85,z+.85,[74,84,54])); }
    mesh(P); tufts([[AX0-.6,AZ1+.8],[APRON+.3,AZ0+1],[PX0-.4,PZ0-1],[HX+6,HZ+2]]); }
},

// 1: slabs, first columns of the hall, the ramp core's first ring, steel and precast parts on site
build1(H){
  const {m,block,face,siteboard,steelframe,mesh,bb,shade,pick,cy,add,YEL,PRIMER}=H, K=kit(H);
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:4,nz:4,floors:2,upto:.15}); steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PE,{nx:2,nz:3,floors:3,upto:.12}); add(cy(HRO+.3,HRO+.3,.4,24),m.slab,HX,.2,HZ); K.core(2.4); K.pilasters([1,1,0,0,1]);
  const L=[]; for(let i=0;i<8;i++) bb(L,AX1+.9,AX1+6.6,.1+(i>>1)*.42,.46+(i>>1)*.42,-6+(i%2)*.7,-5.55+(i%2)*.7,shade(PRIMER[0],.3));
  // wall panels standing in a rack, and a flat pile
  for(let k=0;k<5;k++) bb(L,AX1+1.0+k*.5,AX1+1.28+k*.5,.3,2.6,3,6.2,shade(pick(WHITEP),.14)); bb(L,AX1+.7,AX1+3.6,0,.3,3.2,3.6,[120,92,60]); bb(L,AX1+.7,AX1+3.6,0,.3,5.6,6,[120,92,60]); [3.4,5.8].forEach(z=>bb(L,AX1+3.45,AX1+3.6,.3,2.2,z-.1,z+.1,YEL)); for(let k=0;k<4;k++) bb(L,0,3,.5+k*.3,.76+k*.3,2,5,shade(pick(WHITEP),.14));
  [[AX1+.4,AZ0-.4],[AX1+.4,AZ1+.4],[AX0-.4,AZ1+.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(L); siteboard(AX1+3,AZ1-2.6,0);
},

// 2: full frames with the lantern on top, roof deck going on, first storeys of rendered wall, helix one turn up, scaffold on the end wall
build2(H){
  const {m,block,face,siteboard,steelframe,scaffold,mesh,bb,hazard,PRIMER}=H, K=kit(H), {C,pan,RF}=K, FX=face('x',AX1), FZ=face('z',AZ1);
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AE,{nx:4,nz:4,floors:2}); steelframe(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PE,{nx:2,nz:3,floors:3}); block(AX0+.4,AX1-.4,AZ0+.4,0,AE-.3,AE,m.deck);
  { const L=[]; for(let z=LZ0;z<=LZ1+.1;z+=2.9) [LX0+.2,LX1-.2].forEach(x=>bb(L,x-.14,x+.14,PE-.4,LY,z-.14,z+.14,PRIMER[0])); [LX0+.2,LX1-.2].forEach(x=>bb(L,x-.14,x+.14,LY-.3,LY,LZ0,LZ1,PRIMER[1])); for(let z=LZ0;z<=LZ1+.1;z+=2.9) bb(L,PX0+.4,PX1-.4,PE-.4,PE-.1,z-.14,z+.14,PRIMER[2]); mesh(L); C.roofframe({...RF.lantern,wood:0}); }
  K.pilasters([6,5,4,3,3]); BZ.slice(0,2).forEach(z=>{ hazard(FX,z-DW-.55,z-DW,0,DH,0,.6,1); hazard(FX,z+DW,z+DW+.55,0,DH,0,.6,1); FX.bx(z-DW-.6,z+DW+.6,DH,DH+.7,0,.9,m.steel); });
  const P=[[-6.3,4.3],[-3.7,4.3],[-1.1,4.3]]; [[AX0+.1,-2.4,5.4],[-2.4,.6,2.75]].forEach(([a,b,h])=>{ block(a,b,AZ1-.35,AZ1-.02,0,h-.1,m.black); pan(FZ,a,b,.05,h,C.holes(P,1.9,2.3)); }); pan(face('z',PZ1),PX0+.1,PX1-.1,.05,5.4); block(PX0+.2,PX1-.2,PZ1-.35,PZ1-.02,0,5.3,m.black); scaffold(FZ,.8,AX1-.4,AE-1.5);
  K.helix(1.2); K.core(11); siteboard(AX1+3,AZ1-2.6,0);
},

// 3: closed in except the end wall and two bays; lantern half roofed, stacks not yet up; ramp at full height, no cab
build3(H){
  const {m,block,face,siteboard,steelframe,scaffold,hazard,trim,flat,mesh,bb,PRIMER}=H, K=kit(H), {C,pan,teal,flip,RF}=K, FX=face('x',AX1), FZ=face('z',AZ1);
  block(AX0,AX1-.5,AZ0,AZ1-.5,.5,AE,m.black); block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); steelframe(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,AE,{nx:4,nz:4,floors:2,brace:0}); block(AX0,AX1,AZ0,AZ1,AE-.1,AE+.1,m.deck); K.pilasters();
  BZ.forEach((z,i)=>{ const a=z-DW,b=z+DW; FX.bx(a,b,.1,DH,-.4,0,m.black); hazard(FX,a-.55,a,0,DH,0,.6,1); hazard(FX,b,b+.55,0,DH,0,.6,1); FX.bx(a-.6,b+.6,DH,DH+.7,0,.9,m.steel); if(i<2) K.gate(FX,a,b,DH,'',0); });
  pan(FX,AZ0+.1,AZ1-.1,DH+.7,AE-.1,[[AZ0+.7,AZ1-.7,GY0-.2,GY1+.2]],{h:5.2}); PIL.slice(0,3).forEach(z=>teal(FX,z+.8,z+6.7,GY0,GY1,6,3)); trim(FX,AZ0,AZ1,AE-.28,.62); K.deco(0);
  { const P=C.grid([-6.3,-3.7,-1.1],[4.3,8.4]); pan(FZ,AX0+.1,.6,.05,AE-.1,[...C.holes(P,1.9,2.3),[AX0+.6,.2,GY0-.2,GY1+.2]]); P.forEach(([s,y])=>teal(FZ,s-.9,s+.9,y-1.1,y+1.1,3,3)); teal(FZ,AX0+.9,.1,GY0,GY1,7,3); scaffold(FZ,.8,AX1-.4,AE-1.2); pan(flip(face('x',AX0)),PZ1+.1,AZ1-.1,.05,AE-.1); pan(flip(face('z',AZ0)),AX0+.1,AX1-.1,.05,AE-.1); }
  block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); flat(PX0,PX1,PZ0,PZ1,PE,{p:.9,o:.3}); const F=face('z',PZ1); pan(F,PX0+.1,PX1-.1,.05,PE-.1,[[PX0+1.1,PX1-1.1,12.7,15.6]]); teal(F,PX0+1.3,PX1-1.3,12.9,15.4,9,2); pan(face('x',PX1),PZ0+.1,PZ1-.1,AE,PE-.1,[],{h:2.45}); pan(flip(face('x',PX0)),PZ0+.1,PZ1-.1,.05,PE-.1); trim(F,PX0,PX1,PE-1.2,.5); K.lantern(); C.roofframe({...RF.lantern,wood:0,part:.5});
  K.helix(TURNS); K.core(CORE-3.6); siteboard(AX1+3,AZ1-2.6,0);
},

// 1: roof and track gone, cream walls ragged, carrier burnt in its bay, ramp broken, one stack down across the shop, lantern roof fallen in
destroyed1(H){
  const {m,block,face,rubble,scorch,steelframe,trim,mesh,bb,bg,shade,pick,BURNT,at,GEO,hazard}=H, K=kit(H), {C,flip,RF}=K, FX=face('x',AX1), FZ=face('z',AZ1), SP=BURNT.concat([[158,150,134],[132,125,112]]), wall=(F,a,b,h,holes=[])=>C.brokenwall(F,a,b,h,{kind:WHITEP,cols:SP,holes});
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1);
  steelframe(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,AE,{nx:4,nz:4,floors:2,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0}); K.pilasters([5,3,5,2,4],SP);
  const L=[]; FX.bb(L,-15.2,0.4,DH,DH+.7,0,.9,[70,66,62]); FX.bb(L,-15.2,-6.8,DH+.75,DH+1.05,0,2.1,[62,60,58]); L.push([bg([AX1+.5,DH+.9,-6.8],[AX1+1.8,4.2,-1.4],.18,.18,4),[62,60,58]]); hazard(FX,-14.6,-14.45,0,5.4,0,.6,1); hazard(FX,-8.05,-7.5,0,6.6,0,.6,1); mesh(L);
  // gate leaves: two still hanging, one torn off and leaning out
  { const Q=[],G=[]; [[-14.4,-12.85,.4],[-12.8,-11.25,.2]].forEach(([a,b,d])=>K.leaf(Q,G,FX,a,b,9.4,d,[84,46,42])); for(let i=0;i<8;i++) Q.push([at(GEO(.18,1.05,2.9),AX1+3.2-i*.36,.5+i*.98,-3.4,0,0,.35),shade([86,48,44],.25)]); mesh(Q); mesh(G,m.black); }
  const P=C.grid([-6.3,-3.7,-1.1],[4.3]); wall(FZ,AX0,AX1,s=>s<1?10.5-Math.abs(s+5)*.5:s<4.6?12-(s-1)*.8:6.5+Math.sin(s*1.7)*1.4,C.holes(P,1.9,2.3)); wall(flip(face('x',AX0+.4)),AZ0,AZ1,s=>9); wall(flip(face('z',AZ0+.4)),AX0,AX1,s=>8.6-Math.max(0,s)*.3); trim(FZ,AX0+.2,-2,2.3,.3); { const W=[]; P.forEach(([s,y])=>[[s-1.1,s-.95],[s+.95,s+1.1]].forEach(([a,b])=>FZ.bb(W,a,b,y-1.2,y+1.2,0,.24,[170,168,160]))); mesh(W); }
  rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.4,130,{ember:.1});
  const F=face('z',PZ1); wall(F,PX0,PX1,s=>14.5-Math.abs(s+17)*.9); wall(flip(face('x',PX0+.4)),PZ0,PZ1,s=>15); wall(flip(face('z',PZ0+.4)),PX0,PX1,s=>13); wall(face('x',PX1),PZ0,PZ1,s=>8+Math.sin(s)*2); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,3.6,90,{ember:.1}); C.brokenroof({...RF.lantern,y:9.6,drop:7,keep:.45}); C.sheetfall(PX0+1,PX1-1,PZ0+1,PZ1-1,12,C.ZINC,3);
  C.bstack(STK[0][0],STK[0][1],19,1.05,{cols:C.CONCRETE,part:'broken'}); K.fallen([STK[1][0]+1,2.2,STK[1][1]],[STK[1][0]+9,3.0,STK[1][1]+13.5],.95);
  // ramp: the first turn and a broken stub of the second, core snapped above it
  K.helix(1.55,1); K.core(10.5,1); { const Q=[]; for(let i=0;i<10;i++) Q.push([bg([HX+Math.cos(i)*1.8,10.2,HZ+Math.sin(i)*1.8],[HX+Math.cos(i)*1.9,10.7+H.R()*1.4,HZ+Math.sin(i)*1.9],.1,.1,4),[84,70,62]]); mesh(Q); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,2.4,60,{ember:.06}); }
  K.btr(AX1+.6,BZ[OPEN],.12,{s:1.1,burnt:1});
},

// 2: low heap; the core stump with a curl of ramp and the carrier hulk are what is left
destroyed2(H){
  const {m,face,rubble,scorch,BURNT}=H, K=kit(H), {C,flip}=K, SP=BURNT.concat([[158,150,134],[132,125,112]]), wall=(F,a,b,h)=>C.brokenwall(F,a,b,h,{kind:WHITEP,cols:SP});
  scorch(PX0,AX1+4,AZ0-2,AZ1); scorch(AX0,AX1,AZ0,AZ1); wall(flip(face('x',AX0+.4)),AZ0,AZ1,s=>2); wall(flip(face('z',AZ0+.4)),AX0,AX1,s=>1.8); wall(flip(face('x',PX0+.4)),PZ0,PZ1,s=>2.4);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.0,180); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.2,110); C.sheetfall(PX0+1,PX1-1,PZ0+1,PZ1-1,10,C.ZINC,1.4); K.fallen([STK[1][0]-3,1.3,STK[1][1]+3],[STK[1][0]+3,1.5,STK[1][1]+11],.9);
  K.helix(.62,1); K.core(4.2,1); rubble(HX-HRO,HX+HRO,HZ-HRO,HZ+HRO,1.6,50); K.btr(AX1-1.8,BZ[OPEN],.12,{s:1.1,burnt:1});
}});
}
