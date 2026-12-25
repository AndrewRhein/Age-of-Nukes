// Iranian SAM battery (ir-samSite), 3 × 3 tiles: the same plan as `samSite`. Kept: the raised firing platform with its side ramp, the three launchers on the
// same spots in their own bays, the engagement radar high on its mast at the back (`array` turns the same way), command shelter, generator, spare rounds.
// Iranian: the platform is a citadel terrace in earth and brick with a row of blind pointed arches and stepped merlons, the bays have low earth walls, each
// launcher raises four long round canisters in sand with brown bands, the radar stands on a round brick tower with rings of tile, the command shelter
// has a tall tiled portal and an earth dome, the generator hums under a small vault.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PX0=-15.3, PX1=11.4, PZ0=-12.1, PZ1=12.1, PH=3.2;        // firing platform and its deck height
const RZ0=12.1, RZ1=16.1, RX0=-9.6, RXT=-3.6, RX1=11.6;        // side ramp: landing from RX0 to RXT, slope down to RX1
const LCH=[[1.2,-7.6,.34],[2.6,0,0],[1.2,7.6,-.34]];           // launchers: pivot x, z, yaw (splayed outward)
const EL=.98, CL=10.6, CR=.66, CS=1.42;                        // canisters: elevation, length, radius, spacing
const MX=-10.6, MZ=-3.2, MT=PH+12.4, MR=1.75;                  // radar tower: foot, top, radius
const AY=-.42, AT=.38, AW=7.5, AH=7.8;                         // array: yaw (faces +X+Z), back tilt, width, height
const SX0=-14.4, SX1=-7.4, SZ0=4.0, SZ1=11.2, SE=PH+3.7;       // command shelter on the deck
const REV=[[-2.6,7.4,-11.5],[-2.6,7.4,-3.8],[-2.6,7.4,3.8],[-2.6,7.4,11.5]], RW=.9, RH=2.0;   // bay walls along X: x0,x1,z; thickness, height
const BKW=[-3.4,-11.95,11.95];                                 // back wall of the bays: x, z0, z1
const NCH=[-10.2,-6.8,-3.4,0,3.4,6.8,10.2], NW=2.1, NHT=2.15;  // blind arches in the sunny wall: middles, width, height
const SAND=[[206,184,136],[196,174,126],[214,194,148]], BRN=[[124,86,56],[112,77,50]], DKS=[62,56,46], TUBE=[[214,190,138],[206,181,129],[222,199,149]];
const plat={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}, shel={x0:SX0,x1:SX1,z0:SZ0,z1:SZ1}, PI2=Math.PI/2, k0=PH/(RX1-RXT), hgt=x=>x<=RXT?PH:Math.max(0,PH-(x-RXT)*k0);

registerBuilding({ id:'ir-samSite', name:'Iranian SAM battery', role:'Long-range air defence · 3 × 3 tiles', dist:82, ty:9.5, seed:141,
// the engagement radar scans its sector: the array swings 40 degrees to one side of its rest bearing and back.
// One-sided on purpose: swinging the other way lifts the array's top corner and would shift every state's sprite.
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('array'); if(g) g.rotation.y-=.7*(1-Math.cos(2*Math.PI*t))/2; } },

build(H){
  const {mesh,bb,tufts,drum}=H;
  platform(H); ramp(H); deck(H); bays(H); LCH.forEach(([x,z,y],i)=>launcher(H,x,z,y,{open:i===1?4:2})); radar(H); shelter(H); generator(H); cables(H);
  // spare canisters on timber cradles on the ramp landing, drums by the shelter
  { const L=[]; for(let k=0;k<2;k++){ const z=13.25+k*1.5; for(const x of [RX0+.9,RXT-.9]) bb(L,x-.18,x+.18,PH,PH+.4,z-.6,z+.6,[116,72,42]); tube(H,L,p=>H.at(p,(RX0+RXT)/2,PH+.4+CR,z,0,0,-PI2),5.4,{}); } mesh(L); }
  { const P=[]; drum(P,-5.0,10.7,BRN[0],PH); drum(P,-4.6,9.6,[40,150,140],PH); mesh(P); } tufts([[12.6,-11.4],[-15.8,13.4],[13.2,10.6],[-4,-13.4]]);
},

// 1: footing, first courses of the terrace wall, the round foot of the radar tower, bricks, tiles and timber on site
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard}=H, C=IR(H), L=[]; bx(PX0,PX1,0,.45,PZ0,PZ1,m.slab); C.paving(L,{x0:PX0+.6,x1:PX1-.6,z0:PZ0+.6,z1:PZ1-.6},.42,.55,{t:2.4,cols:C.CONCS});
  [[C.flip(H.face('x',PX0)),PZ0,PZ1,2.4],[C.flip(H.face('z',PZ0)),PX0,PX1,2.4],[H.face('z',PZ1),PX0,2,1.9],[H.face('x',PX1),PZ0,1.7,1.9]].forEach(([F,a,b,h])=>{ const n=Math.round((b-a)/2.2); for(let j=0;j<4;j++) for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,.1+(h-.1)*j/4+.03,.1+(h-.1)*(j+1)/4,-.85,-.02,shade(pick(C.RAW),.16)); C.wall(F,a,b,.05,h,'buff',{cols:C.RAW,k:1.2}); F.bb(L,a,b,h-.02,h+.08,-.9,.1,C.RAW[2]); });
  C.roundtower(MX,MZ,MR+.3,3.4,{part:'frame',kind:'buff',cols:C.RAW,full:PH+12,taper:.86}); C.box({x0:SX0+.4,x1:SX1,z0:SZ0,z1:SZ1-.4},.5,1.6,'buff',{cols:C.RAW,k:1.2}); C.paving(L,{x0:SX0+.5,x1:SX1-.1,z0:SZ0+.1,z1:SZ1-.5},1.56,1.7,{cols:C.CONCS});
  for(let s=0;s<3;s++) for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,-2+s*3.4+i*.75,-1.3+s*3.4+i*.75,.55+k*.42,.93+k*.42,2.5-s*3,3.7-s*3,shade(pick(C.RAW),.14)); for(let k=0;k<5;k++) bb(L,5,6.6,.55+k*.26,.78+k*.26,6,7.6,shade(pick(k%2?C.TURQ:C.TEAL),.14)); for(let i=0;i<6;i++) bb(L,-1.5,5.5,.55+(i>>1)*.36,.86+(i>>1)*.36,-8.5+(i%2)*.6,-8.05+(i%2)*.6,shade(pick(C.WOOD),.2)); mesh(L); siteboard(PX1+.7,-3,0);
},

// 2: terrace wall up in raw brick with its arches open, deck half laid, the tower half way under scaffolding, the shelter with a bare portal
build2(H){
  const {m,mesh,bb,bx,shade,pick,face,siteboard,scaffold}=H, C=IR(H), L=[]; platform(H,{part:'frame'}); deck(H,{upto:.55}); bx(PX0+.5,PX1-.5,PH-.5,PH-.06,PZ0+.5,PZ1-.5,m.slab); ramp(H,{part:'frame'});
  bays(H,{part:'frame'}); C.roundtower(MX,MZ,MR+.3,PH+8.2,{y0:PH-.3,part:'frame',kind:'buff',cols:C.RAW,full:MT,taper:.86}); scaffold({ax:'x',p:MX+2.2,bb:(L2,a,b,c,d,e,f,q)=>face('x',MX+2.2).bb(L2,a,b,c+(c>0?0:PH),d,e,f,q)},MZ-1.8,MZ+1.8,PH+7.2);
  LCH.forEach(([x,z])=>bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,C.CONCS[1])); C.box(shel,PH,SE-.4,'buff',{cols:C.RAW}); for(let i=0;i<6;i++) bb(L,SX0+.1,SX1-.1,SE-.42,SE-.15,SZ0+.5+i*1.2,SZ0+.75+i*1.2,shade(pick(C.WOOD),.2)); C.dome(-11.6,7.6,SE-.3,2.3,{h:2.4,drum:.4,cols:'mud',part:'frame',share:.35,wins:0,tile:0}); portal(H,{part:'frame'}); mesh(L); siteboard(PX1+.7,-3,0);
},

// 3: terrace, ramp and bays finished, two launchers in, the third bay empty, array half covered, the portal half tiled, the dome in raw brick
build3(H){
  const {m,mesh,bb,face,siteboard}=H, C=IR(H); platform(H,{ml:0}); ramp(H); deck(H); bays(H,{ml:0}); launcher(H,LCH[0][0],LCH[0][1],LCH[0][2],{open:0}); launcher(H,LCH[1][0],LCH[1][1],LCH[1][2],{el:0,open:0});
  { const [x,z]=LCH[2],L=[]; bb(L,x-2.0,x+2.0,PH,PH+.5,z-1.4,z+1.4,C.CONCS[1]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,x+a*1.6-.15,x+a*1.6+.15,PH+.5,PH+.9,z+b*1.05-.15,z+b*1.05+.15,DKS)); mesh(L); }
  radar(H,{cells:.5}); shelter(H,{part:'late'}); cables(H); siteboard(PX1+.7,-3,0);
},

// 1: struck: the array is down on the deck, the round tower snapped, one launcher blown over, the others burnt, the terrace edge torn, the dome open
destroyed1(H){
  const {m,mesh,bb,bx,shade,pick,face,rubble,scorch,group,add,merge}=H, C=IR(H), HP={cols:C.HEAP}; scorch(PX0-.3,PX1+1,PZ0-.6,RZ1); platform(H,{part:'broken'}); ramp(H,{part:'broken'}); deck(H,{burnt:1}); bays(H,{part:'broken'});
  launcher(H,LCH[0][0],LCH[0][1],LCH[0][2],{burnt:1,el:.5}); launcher(H,LCH[2][0],LCH[2][1],LCH[2][2]-.2,{burnt:1,el:.3}); { const [x,z]=LCH[1],L=[]; bb(L,x-2.0,x+2.0,PH,PH+.9,z-1.4,z+1.4,[84,72,56]); mesh(L); canisters(H,x-.4,PH+.35,z+.5,.12,-.35,{burnt:1,roll:.35}); }
  C.roundtower(MX,MZ,MR+.3,PH+8.6,{y0:PH-.2,part:'broken',kind:'buff',full:MT}); { const r=MR+.2,y=PH+3.4; C.tiles(C.cylmap(MX,MZ,r),[0,6.283*r,y-.5,y+.5],{pat:'lattice',size:1,ny:1,burnt:1}); }
  C.brokenwall(face('x',MX+2.7),MZ-2.5,MZ+2.5,s=>PH+2.6-Math.abs(s-MZ)*.3,{kind:'mud',y0:PH,t:.4}); C.brokenwall(face('z',MZ+2.5),MX-2.7,MX+2.7,s=>PH+2.4,{kind:'mud',y0:PH,t:.4});
  { const a=group(-6.0,PH+.9,-7.2); a.rotation.set(.05,.5,.24); const Q=[],B=[]; bb(B,-3.7,3.7,-.2,.2,-3.6,3.6,[88,72,52]); bb(B,-2.2,2.2,-.5,-.2,-2.0,2.0,[70,56,42]); for(let i=0;i<8;i++) for(let j=0;j<8;j++){ if((i*5+j*3)%7===0) continue; bb(Q,-3.5+i*.88+.04,-3.5+(i+1)*.88-.04,.2,.34,-3.5+j*.88+.04,-3.5+(j+1)*.88-.04,shade(pick([[150,132,98],[126,108,80],[104,88,66]]),.2)); } add(merge(B),m.any,0,0,0,a); add(merge(Q),m.any,0,0,0,a); }
  shelter(H,{part:'broken'}); C.teamline(face('z',PZ1),PX0+1,PX0+5,PH-.75,{d:.2}); rubble(PX0+1,PX1-1,PZ0+1,PZ1-1,1.6,110,{ember:.12,...HP}); { const n=H.root.children.length; rubble(-6.5,7,-10.5,10.5,1.3,120,{ember:.06,...HP}); H.root.children.slice(n).forEach(o=>o.position.y+=PH-.1); } C.sherds(11.2,12.2,-2,8,16,{h:.8,k:.8});
},

// 2: low heap: torn terrace walls with two arches left, a burnt launcher and the array frame in the rubble, the stump of the round tower
destroyed2(H){
  const {m,mesh,bb,shade,pick,face,rubble,scorch,bg}=H, C=IR(H), HP={cols:C.HEAP}; scorch(PX0-.3,PX1+1,PZ0-.6,RZ1); platform(H,{part:'heap'}); ramp(H,{part:'heap'}); rubble(PX0+.5,PX1-.5,PZ0+.5,PZ1-.5,2.8,330,{ember:.03,...HP}); canisters(H,-3.0,1.5,1.0,.05,.5,{burnt:1,roll:.15}); C.roundtower(MX,MZ,MR+.3,4.2,{part:'broken',kind:'buff',full:MT});
  { const L=[]; bb(L,-7.4,-1.4,2.5,2.75,-10.2,-4.6,[88,72,52]); for(let i=0;i<5;i++) bb(L,-7.2+i*1.2,-6.3+i*1.2,2.75,2.88,-9.8,-5,shade([126,108,80],.2)); mesh(L); } C.lay(()=>C.dome(0,0,0,2.3,{h:2.4,drum:.3,cols:'mud',part:'broken',core:0}),[-10.8,1.6,7.2],[.3,.2,-.35]); C.sherds(-8,12,-3,14,60,{h:1.8,k:.95});
}});

// ---------- parts shared by the states ----------
// terrace: brick wall with blind pointed arches in the sun, earth walls elsewhere, sand-block foot, merlons on the open edges
function platform(H,{part='done',ml=1}={}){ const {m,bx,mesh,face,shade,pick,bb}=H, C=IR(H), FX=face('x',PX1), FZ=face('z',PZ1), BX=C.flip(face('x',PX0)), BZ=C.flip(face('z',PZ0)), N=NCH.map(s=>[s,.45]), raw=part==='frame', hx=C.archholes(N,NW,NHT), top=PH-.05;
  if(part==='heap'){ bx(PX0,PX1,0,.5,PZ0,PZ1,m.dark); const o={t:.6,rough:.7}; C.brokenwall(FX,PZ0,PZ1,s=>s>1&&s<8.6?3.0:1.2+Math.sin(s*.7)*.9,{...o,holes:hx.filter(h=>h[0]>1&&h[1]<8.6)}); C.archwins(FX,N.filter(([s])=>s>1&&s<8),NW,NHT,{fill:'dark',burnt:1,sill:0}); C.brokenwall(FZ,PX0,PX1,s=>1.4+Math.sin(s*.7)*.9,{...o,kind:'mud'}); C.brokenwall(BX,PZ0,PZ1,s=>1.6+Math.sin(s*.6)*.8,{...o,kind:'mud'}); C.brokenwall(BZ,PX0,PX1,s=>1.5+Math.sin(s*.8)*.8,{...o,kind:'mud'}); return; }
  if(part==='broken'){ bx(PX0+.3,PX1-.3,0,PH-.12,PZ0+.3,PZ1-.3,m.dark); const o={t:.6,rough:.35}; C.brokenwall(FX,PZ0,PZ1,s=>s>3.6&&s<7.4?1.7:PH+.2+Math.sin(s*2)*.2,{...o,holes:hx.filter(h=>h[1]<3.6||h[0]>7.4)}); C.archwins(FX,N.filter(([s])=>s<3||s>8),NW,NHT,{fill:'dark',burnt:1,sill:0}); C.brokenwall(FZ,PX0,PX1,s=>s>-1&&s<3?1.8:PH+.1,{...o,kind:'mud'}); C.brokenwall(BX,PZ0,PZ1,s=>PH+.1,{...o,kind:'mud'}); C.brokenwall(BZ,PX0,PX1,s=>PH+.1+Math.sin(s)*.3,{...o,kind:'mud'}); return; }
  bx(PX0+.02,PX1-.02,0,PH-.12,PZ0+.02,PZ1-.02,m.black); C.archwins(FX,N,NW,NHT,{fill:'dark',sill:0,rw:.26,tile:raw?0:1,ring:raw?C.RAW:C.CREAM}); if(!raw){ N.forEach(([s])=>{ C.frieze(FX,s-NW/2+.05,s+NW/2-.05,.75,{h:.55,d:.1,edge:0}); }); }
  if(raw){ [[FX,PZ0,PZ1,hx],[FZ,PX0,PX1,[]],[BX,PZ0,PZ1,[]],[BZ,PX0,PX1,[]]].forEach(([F,a,b,h])=>C.wall(F,a,b,.05,PH-.3,'buff',{cols:C.RAW,holes:h,k:1.1})); return; }
  C.wall(FX,PZ0,PZ1,.42,top,'buff',{holes:hx}); [[FZ,PX0,PX1],[BX,PZ0,PZ1],[BZ,PX0,PX1]].forEach(([F,a,b])=>C.wall(F,a,b,.42,top,'mud',{})); [[FX,PZ0,PZ1,hx],[FZ,PX0,PX1,[]],[BX,PZ0,PZ1,[]],[BZ,PX0,PX1,[]]].forEach(([F,a,b,h])=>C.wall(F,a-.1,b+.1,0,.42,'base',{h:.42,holes:h.map(q=>[q[0],q[1],.4,9])}));
  // coping, merlons on all edges but the ramp, team strip
  { const L=[]; C.strip(L,C.segs(plat,.06,1.9),PH-.14,PH+.3,-.55,.14,C.CREAM[1],{v:.07}); mesh(L); } if(ml){ const o={w:1.35,h:1.0,d:.42,cols:C.MUD}; C.merlons(FX,PZ0,PZ1,PH+.3,o); C.merlons(FZ,PX0,RX0-.1,PH+.3,o); C.merlons(FZ,RXT+.4,PX1-.45,PH+.3,o); C.merlons(BX,PZ0,PZ1,PH+.3,o); C.merlons(BZ,PX0+.45,PX1-.45,PH+.3,o); }
  C.teamline(FX,PZ0+.1,PZ1-.1,PH-.4,{h:.36,d:.16}); C.teamline(FZ,PX0+.1,RX0-.1,PH-.4,{h:.36,d:.16});
  { const L=[],Q=[]; [[PX1-.2,PZ0+.2],[PX1-.2,PZ1-.2],[PX0+.2,PZ1-.2]].forEach(([x,z])=>{ L.push([H.bg([x,PH,z],[x,PH+5.4,z],.13,.1,6),[206,202,186]]); bb(L,x-.5,x+.5,PH+5.3,PH+5.6,z-.3,z+.3,DKS); bb(Q,x-.42,x+.42,PH+5.18,PH+5.3,z-.24,z+.24,[255,226,160]); }); mesh(L); mesh(Q,m.sign); } }

// side ramp up to the deck along the +Z wall: earth wall, stone slabs, low kerb in cream and brown
function ramp(H,{part='done'}={}){ const {m,mesh,shade,pick,face,extrude,root,THREE,bb}=H, C=IR(H), F=face('z',RZ1), br=part==='broken'||part==='heap', raw=part==='frame'; if(part==='heap'){ C.brokenwall(F,RX0,RX1,x=>Math.min(1.5,hgt(x))+Math.sin(x)*.3,{kind:'mud',t:.8}); H.bx(RX0,RXT+4,0,.8,RZ0,RZ1-.5,m.dark); return; }
  extrude([[RX0+.05,0],[RXT,0],[RX1,0],[RXT,PH-.2],[RX0+.05,PH-.2]],RZ1-RZ0-.05,br?m.dark:m.slab,(RZ0+RZ1)/2-.02,root,0); C.wall(F,RX0,RX1-.2,0,PH,raw?'buff':'mud',{top:x=>hgt(x)-.05,...(raw?{cols:C.RAW}:br?{cols:C.soot(C.MUD)}:{})}); C.wall(C.flip(face('x',RX0)),RZ0,RZ1,0,PH-.1,raw?'buff':'mud',raw?{cols:C.RAW}:br?{cols:C.soot(C.MUD)}:{});
  const L=[],ang=Math.atan(k0),n=8,cl=br?C.soot(C.TRAV):raw?C.CONCS:C.TRAV; for(let i=0;i<n;i++){ const x0=RXT+(RX1-RXT)*i/n,x1=RXT+(RX1-RXT)*(i+1)/n,xc=(x0+x1)/2; for(let j=0;j<2;j++) L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang)-.06,.22,(RZ1-RZ0-.5)/2-.06),xc,hgt(xc)-.05,RZ0+.1+(j+.5)*(RZ1-RZ0-.5)/2,0,0,-ang),shade(pick(cl),.12)]); } for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,RX0+i*2+.04,RX0+(i+1)*2-.04,PH-.2,PH+.04,RZ0+.1+j*(RZ1-RZ0-.5)/2+.03,RZ0+.1+(j+1)*(RZ1-RZ0-.5)/2-.03,shade(pick(cl),.12));
  if(!raw&&!br){ const kn=18; for(let i=0;i<kn;i++){ const x0=RXT+(RX1-RXT)*i/kn,x1=RXT+(RX1-RXT)*(i+1)/kn,xc=(x0+x1)/2; L.push([H.at(new THREE.BoxGeometry((x1-x0)/Math.cos(ang),.55,.42),xc,hgt(xc)+.2,RZ1-.2,0,0,-ang),i%2?C.CREAM[0]:C.TURQ[1]]); } for(let i=0;i<6;i++) bb(L,RX0+i,RX0+i+1,PH,PH+.48,RZ1-.42,RZ1+.02,i%2?C.CREAM[0]:C.TURQ[1]); for(let i=0;i<4;i++) bb(L,RX0,RX0+.4,PH,PH+.48,RZ0+i*.92,RZ0+(i+1)*.92,i%2?C.CREAM[0]:C.TURQ[1]); } mesh(L); }

// deck: square slabs of straw-coloured stone
function deck(H,{upto=1,burnt=0}={}){ const {mesh,bb,shade,pick,m,bx}=H, C=IR(H), L=[], n=12, k=11, w=(PX1-PX0)/n, d=(PZ1-PZ0)/k; if(upto>=1) bx(PX0+.1,PX1-.1,PH-.12,PH-.02,PZ0+.1,PZ1-.1,m.black); const c=burnt?C.soot(C.STRAW):[...C.STRAW,...C.CONCS]; for(let i=0;i<n;i++) for(let j=0;j<k;j++) if(i/n<=upto) bb(L,PX0+i*w+.05,PX0+(i+1)*w-.05,PH-.1,PH+.06+H.R()*.03,PZ0+j*d+.05,PZ0+(j+1)*d-.05,shade(pick(c),.1)); mesh(L); }
// earth walls between the bays with small merlons
function bays(H,{part='done',ml=1}={}){ const {mesh}=H, C=IR(H), raw=part==='frame', br=part==='broken'; [...REV.map(([a,b,z])=>({x0:a,x1:b,z0:z-RW/2,z1:z+RW/2})),{x0:BKW[0]-RW/2,x1:BKW[0]+RW/2,z0:BKW[1],z1:BKW[2]}].forEach((o,i)=>{ const last=i===4, h=PH+(last?RH+.5:RH)*(raw?.5:1); if(br){ const F=last?H.face('x',o.x1):H.face('z',o.z1); C.brokenwall(F,last?o.z0:o.x0,last?o.z1:o.x1,s=>h-.3-(Math.abs(s-(last?1:4))<2?1.1:0)+Math.sin(s*1.4)*.3,{kind:'mud',y0:PH,t:RW,rough:.5}); return; } C.box(o,PH,h,raw?'buff':'mud',{k:.9,...(raw?{cols:C.RAW}:{})}); const L=[]; C.strip(L,C.segs(o,.03,1.6),h-.02,h+.12,-RW/2-.05,.05,raw?C.RAW[2]:C.MUD[2],{v:.08}); mesh(L); if(!raw&&ml) C.merlons(last?H.face('x',o.x1):H.face('z',o.z1),last?o.z0:o.x0,last?o.z1:o.x1,h+.1,{w:1.05,h:.72,d:.42,cols:C.MUD}); }); }

// one round canister along +Y, centred on the origin: ribbed sand tube with brown bands, domed cap or an open mouth with the missile's nose
function tube(H,L,put,len,{open=0,burnt=0}={}){ const {shade,pick,cy,at,THREE}=H, r=CR, n=Math.max(2,Math.round(len/2.2)), e=len/n, c=burnt?[[98,82,62],[80,66,50],[112,94,72]]:TUBE, d=burnt?[56,46,38]:BRN[0], A=(a,b,y0,y1,q,s=14)=>L.push([put(at(cy(b,a,y1-y0,s),0,(y0+y1)/2-len/2,0)),q]);
  for(let i=0;i<n;i++) A(r,r,i*e+.03,(i+1)*e-.03,shade(pick(c),.07)); for(let i=0;i<=n;i++) A(r+.07,r+.07,Math.max(0,i*e-.13),Math.min(len,i*e+.13),d); A(r*.8,r*.8,-.25,.02,d); if(open){ A(r*.86,r*.86,len-.02,len+.02,[18,16,14]); A(.42,.03,len,len+1.05,[238,232,214],12); A(.44,.42,len-.05,len+.1,[176,40,34],12); } else { A(r*.96,r*.6,len-.02,len+.22,shade(c[2],.05)); A(r*.6,.05,len+.22,len+.34,shade(c[2],.05)); } }
// four canisters, two over two, in their yokes, along local +X; open = how many are uncapped
function canisters(H,x,y,z,el,yaw,{open=0,burnt=0,roll=0,par=null}={}){ const {group,add,merge,bb,m,at}=H, g=group(x,y,z,par||H.root); g.rotation.set(roll,yaw,0); const e=group(0,0,0,g); e.rotation.z=el; const L=[],q=burnt?[62,50,40]:BRN[0],w=CS/2+CR+.12; let k=0; for(const r of [1,0]) for(const c of [-1,1]){ const o=!burnt&&k++<open; tube(H,L,p=>at(p,CL/2,CR+.1+r*CS,c*CS/2,0,0,-PI2),CL,{open:o,burnt}); }
  for(const u of burnt?[1.4,7.6]:[1.4,4.9,8.4]){ bb(L,u-.2,u+.2,-.12,.12,-w,w,q); bb(L,u-.2,u+.2,CR+CS/2,CR+CS/2+.2,-w,w,q); bb(L,u-.2,u+.2,2*CR+CS+.05,2*CR+CS+.24,-w,w,q); for(const o of [-1,1]) bb(L,u-.2,u+.2,-.12,2*CR+CS+.24,o*w-.09,o*w+.09,q); } for(const o of [-1,1]) bb(L,.2,CL-1.6,-.46,-.12,o*.9-.16,o*.9+.16,q);
  add(merge(L),m.any,0,0,0,e); if(!burnt){ const B=[]; for(const r of [0,1]) for(const c of [-1,1]) B.push(at(H.cy(CR+.09,CR+.09,.42,14),CL-1.15,CR+.1+r*CS,c*CS/2,0,0,-PI2)); add(merge(B),m.team,0,0,0,e); } return g; }
// a launcher: trailer bed with two axles and jacks, power cabinet, erector rams, the four long canisters raised
function launcher(H,x,z,yaw,{el=EL,open=1,burnt=0}={}){ const {group,add,merge,bb,shade,pick,m,cy,at,bg}=H, g=group(x,PH+.05,z); g.rotation.y=yaw; const L=[],c=burnt?[84,70,54]:null,up=el>.8,flatT=el<.1,s=()=>c||shade(pick(SAND),.08),b=()=>c||shade(pick(BRN),.08);
  for(const o of [-1,1]) bb(L,-4.0,2.9,.55,1.0,o*.95-.2,o*.95+.2,b()); for(let i=0;i<6;i++) bb(L,-4.0+i*1.15+.03,-4.0+(i+1)*1.15-.03,1.0,1.18,-1.5,1.5,i%3===1?b():s()); for(const ax of [-3.2,-1.9]) for(const o of [-1,1]){ L.push([at(cy(.58,.58,.45,14),ax,.58,o*1.35,PI2),c||[40,36,32]],[at(cy(.3,.3,.5,8),ax,.58,o*1.36,PI2),s()]); bb(L,ax-.62,ax+.62,1.18,1.3,o*1.38-.28,o*1.38+.28,b()); }
  for(const [a,e] of [[-.6,-1],[2.3,-1],[-.6,1],[2.3,1]]){ bb(L,a-.18,a+.18,.4,.95,Math.min(e*1.0,e*2.0),Math.max(e*1.0,e*2.0),b()); L.push([at(cy(.13,.13,.9,8),a,.5,e*1.9),c||[196,190,172]]); bb(L,a-.36,a+.36,0,.12,e*1.9-.34,e*1.9+.34,c||DKS); }
  if(up||burnt){ bb(L,-3.9,-2.2,1.18,2.5,-1.3,1.3,s()); bb(L,-3.95,-2.15,1.7,2.0,-1.34,1.34,b()); bb(L,-3.8,-2.3,2.5,2.64,-1.2,1.2,b()); for(const o of [-1,1]){ bb(L,-1.9,-1.1,1.1,2.5,o*1.5-.16,o*1.5+.16,b()); L.push([bg([1.9,1.2,o*1.1],up?[1.5,6.35,o*1.0]:[1.7,2.6,o*1.0],.2,.16,8),c||[206,200,182]],[bg([1.9,1.2,o*1.1],up?[1.7,3.7,o*1.05]:[1.8,1.8,o*1.05],.28,.28,8),b()]); } }
  add(merge(L),m.any,0,0,0,g); canisters(H,flatT?-4.2:-1.5,flatT?1.65:2.0,0,el,0,{open,burnt,par:g}); return g; }

// engagement radar: earth equipment room, round brick tower with rings of tile, turntable, square array tilted back facing +X+Z
function radar(H,{cells=1}={}){ const {group,add,merge,bb,bg,mesh,shade,pick,m,THREE,face,GEO,at,cy}=H, C=IR(H), o={x0:MX-2.7,x1:MX+2.7,z0:MZ-2.5,z1:MZ+2.5}, FX=face('x',o.x1), D0=[[MZ-.1,PH+.05]];
  C.archwins(FX,D0,1.5,2.5,{fill:'dark',sill:0,rw:.24}); C.doors(FX,MZ-.1,1.3,1.75,{y0:PH+.05,n:1}); C.box(o,PH,PH+3.2,'mud',{k:.9,hx:C.archholes(D0,1.5,2.5)}); C.flatroof({...o,y:PH+3.2,p:.3,over:.16,bh:.3,t:1.5,cols:C.MUD,merlons:{w:1.1,h:.8,d:.34}});
  C.roundtower(MX,MZ,MR+.12,MT-.35,{y0:PH+3.1,kind:'buff',taper:.86,slits:0,p:0,merlons:0,full:MT}); [[PH+5.0,.5],[PH+10.7,.5]].forEach(([y,h])=>{ const r=MR+.12-(y-PH-3.1)/(MT-PH-3.1)*MR*.14+.12; C.tiles(C.cylmap(MX,MZ,r),[0,6.2832*r,y-h,y+h],{pat:'lattice',size:1,ny:1}); const E=[]; [-h-.08,h+.08].forEach(q=>C.hoop(E,MX,MZ,y+q,.18,r+.12,C.CREAM[0],.3)); mesh(E); add(cy(r-.04,r-.04,2*h,20),m.black,MX,y,MZ); }); C.teamring(MX,MZ,MR+.05,PH+8.6,{h:.7});
  { const L=[],F=face('x',MX+MR+.05); for(let y=PH+3.6;y<MT-.6;y+=.6) F.bb(L,MZ-.35,MZ+.35,y,y+.09,.3,.42,DKS); [-.42,.35].forEach(s=>F.bb(L,MZ+s,MZ+s+.08,PH+3.4,MT,.26,.44,DKS)); L.push([at(cy(2.35,1.6,.8,18),MX,MT-.35,MZ),C.CREAM[1]],[at(cy(2.45,2.45,.3,18),MX,MT+.15,MZ),C.BUFF[2]]); mesh(L); C.merlonring(MX,MZ,2.45,MT+.28,{w:.9,h:.7,d:.28,cols:C.MUD}); }
  add(cy(1.2,1.4,.8,16),m.dark,MX,MT+.7,MZ); const g=group(MX,MT+1.15,MZ); g.name='array'; g.rotation.y=AY; const t=group(0,0,0,g); t.rotation.z=AT; const L=[],D=[],K=[],Y=AH/2+.15,W2=AW/2,H2=AH/2,q=k=>shade(pick(k?BRN:SAND),.08);
  bb(L,-.7,.6,-.2,.9,-1.3,1.3,q(1)); for(let a=0;a<4;a++) for(let b=0;b<4;b++) bb(L,-.95,-.3,Y-H2+.2+a*(2*H2-.4)/4+.03,Y-H2+.2+(a+1)*(2*H2-.4)/4-.03,-W2+.2+b*(2*W2-.4)/4+.03,-W2+.2+(b+1)*(2*W2-.4)/4-.03,q((a*3+b)%4===1)); for(const z of [-W2+.35,-1.2,1.2,W2-.35]) bb(L,-1.25,-.95,Y-H2+.3,Y+H2-.3,z-.12,z+.12,q(1)); for(const z of [-2.2,2.2]) bb(L,-1.7,-.95,Y-1.4,Y+1.2,z-.7,z+.7,q(0)); bb(K,-.3,.05,Y-H2+.1,Y+H2-.1,-W2+.1,W2-.1,[20,20,20]);
  for(let i=0;i<4;i++){ const a=-W2+i*W2/2,b=a+W2/2,c=Y-H2+i*H2/2,d=c+H2/2; [[c,d,-W2-.15,-W2+.25],[c,d,W2-.25,W2+.15],[Y-H2-.15,Y-H2+.25,a,b],[Y+H2-.25,Y+H2+.15,a,b]].forEach(([y0,y1,z0,z1])=>bb(L,-.35,.34,y0+.01,y1-.01,z0+.01,z1-.01,q(1))); }
  const nx=10,ny=10,cw=(2*W2-.5)/nx,ch=(2*H2-.5)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ if(cells<1&&j/ny>cells-(i%3)*.12) continue; const z=-W2+.25+(i+.5)*cw,y=Y-H2+.25+(j+.5)*ch; bb(D,.05,.2,y-ch/2+.04,y+ch/2-.04,z-cw/2+.04,z+cw/2-.04,shade(pick(SAND),.08)); }
  if(cells>=1){ bb(L,-.3,.1,Y+H2+.15,Y+H2+.45,-1.2,1.2,DKS); bb(L,-.2,.12,Y+H2+.45,Y+H2+1.0,-2.6,2.6,C.CREAM[1]); for(let i=0;i<8;i++) bb(L,.12,.2,Y+H2+.53,Y+H2+.92,-2.45+i*.63,-2.05+i*.63,DKS); }
  add(merge(L),m.any,0,0,0,t); if(D.length) add(merge(D),m.any,0,0,0,t); add(merge(K),m.black,0,0,0,t); if(cells>=1){ const T=[]; for(let i=0;i<6;i++) T.push(at(GEO(.06,.26,1.08),.38,Y-H2+.05,-3.0+i*1.2)); add(merge(T),m.team,0,0,0,t); add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX+2.0,MT+1.6,MZ-1.9); } }

// tiled portal of the command shelter, on the sunny side
function portal(H,o={}){ const C=IR(H); C.iwan(H.face('x',SX1),(SZ0+SZ1)/2-.2,4.6,6.9,{y0:PH,d:.7,bk:1.2,yb:SE,b:.5,aw:2.7,ah:4.6,fill:'wood',kind:'mud',merlons:{w:.9,h:.7,d:.28},...o}); }
// command shelter: earth walls, tiled band, low dome with a skylight, coolers, whip aerials
function shelter(H,{part='done'}={}){ const {m,bx,mesh,face,bg,bb}=H, C=IR(H), FX=face('x',SX1), FZ=face('z',SZ1), P=[[SX0+1.7,PH+1.1],[SX0+5.2,PH+1.1]];
  if(part==='broken'){ const o={kind:'mud',y0:PH,t:.45,rough:.6}; bx(SX0+.4,SX1-.4,PH,PH+1.6,SZ0+.4,SZ1-.4,m.dark); C.brokenwall(FX,SZ0,SZ1,s=>PH+3.4-Math.abs(s-7)*.3,{...o,holes:[[6.0,8.6,PH,PH+4]]}); C.brokenwall(FZ,SX0,SX1,s=>PH+3.3-Math.max(0,s+10)*.4,{...o,holes:C.archholes(P.slice(0,1),1.3,2)}); C.brokenwall(C.flip(face('x',SX0)),SZ0,SZ1,s=>PH+3.4,o); C.brokenwall(C.flip(face('z',SZ0)),SX0,SX1,s=>PH+3.2,o); C.dome(-11.6,7.6,SE-1.0,2.3,{h:2.4,drum:.5,cols:'mud',part:'broken'}); portal(H,{part:'broken',merlons:0}); return; }
  C.archwins(FZ,P,1.3,2.0,{fill:part==='late'?'dark':'orosi',rw:.24,nx:3,ny:3}); C.box(shel,PH,SE,'mud',{hz:C.archholes(P,1.3,2.0)}); const y=C.flatroof({...shel,y:SE,p:.35,over:.18,bh:.38,t:1.7,cols:C.MUD,...(part==='late'?{band:0}:{merlons:{w:1.2,h:.95,d:.4},frieze:.6})}).top; if(part==='late'){ C.dome(-11.6,7.6,y,2.3,{h:2.5,drum:.5,cols:C.RAW,wins:0,tile:0,fin:0}); portal(H,{tiled:.5,merlons:0}); return; }
  portal(H); C.dome(-11.6,7.6,y,2.3,{h:2.5,drum:.6,cols:'mud',eye:1,wins:0,tile:0}); C.evapcoolers(-13.2,5.0,y,{n:1,k:1.1,duct:0}); { const L=[]; [[SX1-1.4,SZ1-.9,6.0],[SX0+1.0,SZ1-1.0,4.6]].forEach(([x,z,h])=>L.push([bg([x,y,z],[x,y+h,z],.08,.03,4),DKS])); mesh(L); } }
// generator room under a small vault, exhaust, fuel drum rack
function generator(H){ const {mesh,bg}=H, C=IR(H); C.box({x0:-14.4,x1:-8.0,z0:-11.2,z1:-7.6},PH,PH+1.5,'buff',{}); C.barrel(-14.4,-8.0,-11.2,-7.6,PH+1.5,{ax:'x',n:1,h:1.9,ov:.2,k:.8}); mesh([[bg([-12.6,PH+2.8,-9.4],[-12.6,PH+5.2,-9.4],.22,.2,8),DKS]]); }
// cable trays from the radar room to the bays
function cables(H){ const {mesh,bb}=H, L=[]; bb(L,MX+2.8,BKW[0]-.5,PH+.08,PH+.3,-2.2,-1.7,DKS); bb(L,-5.0,-4.5,PH+.08,PH+.3,-9,3.4,DKS); mesh(L); }
}
