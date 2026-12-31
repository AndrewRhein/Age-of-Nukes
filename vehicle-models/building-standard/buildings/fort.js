// US fortress (game id `fort`), 5 x 5 tiles: the shared fortress every nation starts from.
// Shape comes from the job: a hardened citadel that has to look impossible to walk into. A battered plinth and thick
// casemated curtain walls braced by sloped buttresses, four round bastions with armoured gun galleries, a deep twin-drum
// gatehouse on the sunny +X side, and a stepped command citadel that fills the middle, carrying the main turret, two
// phased radar faces and the signals mast.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const P0=22.4, PH=4.4;                                        // plinth: half width, height
const W=20.7, WT=4.6, WH=13.4, PAR=1.5;                       // curtain wall: outer half width, thickness, walk height, parapet
const BC=17.6, BR=5.5, BH=18.4, GR=6.5, GH=3.4;               // bastions: centre, radius, shaft height, gallery radius and height
const CORN=[[BC,BC],[BC,-BC],[-BC,BC],[-BC,-BC]];
const GZ=3.9, GY=7.2, GD=4.1, GX=19.6, GTH=20.2;              // gate half width and height, gatehouse drum radius, centre, height
const C1=[-13.2,8.6,-10.6,10.6,22.4], C2=[-11.2,4.2,-7.8,7.8,29.2]; // citadel tiers: x0,x1,z0,z1,top
const MX=-8.6, MZ=-4.6, MH=43;                                // signals mast
const PREC=[[156,154,146],[147,145,137],[164,162,154],[140,138,131]], BASE=[[128,128,124],[118,118,114],[138,137,132]], SC=[[122,118,110],[104,100,94],[138,132,122],[92,88,84]];
const DK=[52,60,66], LT=[255,226,160], CAP=[166,164,157], ST=[104,113,116], OD=[[88,97,78],[80,89,71],[97,106,86]];
const flip=F=>({ax:F.ax,p:F.p,out:-1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const sides=(H,x0,x1,z0,z1)=>[[H.face('x',x1),z0,z1],[H.face('z',z1),x0,x1],[flip(H.face('x',x0)),z0,z1],[flip(H.face('z',z0)),x0,x1]];
const FR=W-BC+.0;                                             // wall runs stop at the bastions
const RUN=BC-BR*.72;                                          // half length of a wall run
const GW=GZ+GD*2-.6;                                          // half width the gatehouse takes out of the +X run
const runs=(H,p)=>sides(H,-p,p,-p,p).map(([F],i)=>({F,i,seg:i===0?[[-RUN,-GW],[GW,RUN]]:[[-RUN,RUN]]}));

registerBuilding({ id:'fort', name:'Fortress', role:'Hardened citadel, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,

build(H){
  plinth(H); runs(H,W).forEach(r=>wall(H,r)); CORN.forEach(([x,z],i)=>bastion(H,x,z,i));
  gatehouse(H); citadel(H); apron(H);
  H.tufts([[P0+.7,-15],[P0+.6,14.6],[-9,P0+.6],[9,P0+.6],[-P0-.4,5],[3,-P0-.4],[P0+.5,18],[17,P0+.5]]);
},

// 1: excavated footings and the first plinth courses, bastion rings, starter bars, precast units stacked where the yard will be
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,steelframe,PRIMER,at,cy}=H, L=[];
  sides(H,-P0,P0,-P0,P0).forEach(([F,a,b],k)=>{ F.bx(a,b,0,.6,-5.4,0,m.slab); const n=Math.round((b-a)/2.4); for(let i=0;i<n;i++){ if(k===0&&Math.abs(a+(i+.5)*2.4)<GZ+1) continue; const s=a+i*(b-a)/n,e=(b-a)/n,h=(i*7+k*3)%5<2?2.4:(i+k)%3?1.2:.6; if(h>.6) F.bb(L,s+.05,s+e-.05,.6,h,-1.5,-.1,shade(pick(BASE),.18)); F.bb(L,s+e/2-.06,s+e/2+.06,.6,3.1,-3.2,-3.1,[120,84,60]); F.bb(L,s+e/2-.06,s+e/2+.06,.6,2.6,-4.4,-4.3,[120,84,60]); } });
  CORN.forEach(([x,z])=>{ L.push([at(cy(BR+.4,BR+.6,.8,22),x,.4,z),[150,148,142]]); for(let i=0;i<20;i++){ const a=i/20*6.283; bb(L,x+Math.cos(a)*(BR-.6)-.07,x+Math.cos(a)*(BR-.6)+.07,.8,3.4,z+Math.sin(a)*(BR-.6)-.07,z+Math.sin(a)*(BR-.6)+.07,[120,84,60]); } });
  bx(C1[0],C1[1],0,.7,C1[2],C1[3],m.slab); mesh(L);
  steelframe(C1[0]+.5,C1[1]-.5,C1[2]+.5,C1[3]-.5,C1[4],{nx:4,nz:4,floors:4,upto:.17,cols:PRIMER});
  { const Q=[]; for(let i=0;i<4;i++) for(let k=0;k<2;k++) bb(Q,10.6+(i%2)*2.6,13+(i%2)*2.6,.05+k*.5,.5+k*.5,-9+(i>>1)*2.4,-7+(i>>1)*2.4,shade(pick(PREC),.15)); for(let i=0;i<6;i++) bb(Q,-10,-1,.1+(i>>1)*.5,.5+(i>>1)*.5,13+(i%2)*.7,13.5+(i%2)*.7,shade(PRIMER[0],.3)); mesh(Q); }
  siteboard(P0+.1,10,.6);
},

// 2: plinth and curtain walls most of the way up behind scaffold, bastion shafts to half height, the citadel a full steel frame
build2(H){
  const {m,mesh,bx,siteboard,scaffold,steelframe,PRIMER}=H;
  plinth(H,{bare:1}); runs(H,W).forEach(r=>wall(H,r,{h:r.i<2?8.2:11,bare:1})); CORN.forEach(([x,z],i)=>bastion(H,x,z,i,{h:[7.6,12,12,15][i]}));
  steelframe(C1[0]+.5,C1[1]-.5,C1[2]+.5,C1[3]-.5,C1[4],{nx:4,nz:4,floors:4,cols:PRIMER}); [1,2,3].forEach(k=>bx(C1[0]+.5,C1[1]-.5,k*C1[4]/4-.35,k*C1[4]/4,C1[2]+.5,C1[3]-.5,m.slab));
  steelframe(C2[0]+.4,C2[1]-.4,C2[2]+.4,C2[3]-.4,C2[4],{nx:3,nz:3,floors:5,cols:PRIMER});
  [-1,1].forEach(s=>drum(H,GX-2.2,s*(GZ+GD-.3),GD,6.6,{}));
  const [E,S]=runs(H,P0); scaffold(S.F,-RUN,RUN,9.4,-1.4); scaffold(E.F,GW+.4,RUN,9.4,-1.4); siteboard(P0+.1,10.6,.1);
},

// 3: walls, gatehouse and citadel closed in; one gallery, the upper command floors, mast and gate leaves still to come
build3(H){
  const {m,mesh,bb,bx,siteboard,scaffold,steelframe,shade,PRIMER}=H;
  plinth(H); runs(H,W).forEach(r=>wall(H,r,{bare:r.i===1})); CORN.forEach(([x,z],i)=>bastion(H,x,z,i,{h:i?0:BH-1.6}));
  gatehouse(H,{nogate:1}); citadel(H,{part:1});
  scaffold(runs(H,P0)[1].F,-8,8,WH-1,-1.4); siteboard(P0+.1,10.6,.1);
  { const L=[]; H.lattice(L,[-12.2,C1[4]+1,8],[-12.2,38,8],[1,0,0],[0,0,1],.7,[222,160,38],.12); H.lattice(L,[-18,37,8],[8,37,8],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(L,-17.6,-15,35.4,37,7.2,8.8,[120,118,112]); bb(L,-13,-11.4,37.6,39.6,7.2,8.8,[222,160,38]); L.push([H.bg([6,36.6,8],[6,31,8],.05,.05,4),DK]); bb(L,4.8,7.2,30.6,31,7,9,shade(PRIMER[0],.2)); mesh(L); }
},

// 1: stormed: the shaded wall breached, two bastions broken open, command floors gone, gate blown in, mast across the wall
destroyed1(H){
  const {mesh,rubble,scorch,lattice}=H;
  scorch(-P0,P0,-P0,P0); plinth(H,{burnt:1}); runs(H,W).forEach(r=>wall(H,r,{burnt:1,gap:r.i===1?[-7,3]:null})); CORN.forEach(([x,z],i)=>bastion(H,x,z,i,{burnt:1,h:[8.2,14.6,16.4,10.4][i]}));
  gatehouse(H,{burnt:1}); citadel(H,{burnt:1});
  { const L=[]; lattice(L,[C1[0]+3,15.5,2],[C1[0]-4.6,10,17.6],[0,1,0],[1,0,0],.6,[112,112,110],.11); mesh(L); }
  rubble(-8,5,W-5,P0-.2,4.2,130,{ember:.1}); rubble(C1[0]+1,C1[1]-1,C1[2]+1,C1[3]-1,15,40,{ember:.16}); rubble(GX-1,P0-.1,-4.4,4.4,1.8,50); rubble(9,15,-12,12,2,60);
},

// 2: low heap: the plinth still draws the plan, rings of broken bastion, the citadel's stump and the mast on top
destroyed2(H){
  const {m,mesh,bx,rubble,scorch,lattice,broken}=H;
  scorch(-P0,P0,-P0,P0);
  sides(H,-P0,P0,-P0,P0).forEach(([F,a,b],k)=>{ F.bx(a,b,0,.8,-4.4,-.4,m.rub); broken(F,a,b,s=>k===0&&Math.abs(s)<GZ?0:2.3+Math.sin(s*.7+k*2)*1.3,{t:1.1,cols:SC}); });
  sides(H,-W+WT,W-WT,-W+WT,W-WT).forEach(([F,a,b],k)=>broken(F,a,b,s=>1.6+Math.sin(s*.9+k)*1.1,{t:.8,cols:SC}));
  [[-P0,P0,W-WT-.4,P0-.3],[-P0,P0,-P0+.3,-W+WT+.4],[W-WT-.4,P0-.3,-P0,P0],[-P0+.3,-W+WT+.4,-P0,P0]].forEach(q=>rubble(...q,2.9,130,{ember:.03}));
  CORN.forEach(([x,z],i)=>{ ring(H,x,z,BR,0,a=>2.6+Math.sin(a*3+i)*1.5,SC); rubble(x-BR,x+BR,z-BR,z+BR,4.4,70); });
  bx(C1[0],C1[1],0,1,C1[2],C1[3],m.rub); sides(H,...C1.slice(0,4)).forEach(([F,a,b],k)=>broken(F,a,b,s=>3.4+Math.sin(s*.6+k)*1.7,{t:.9,cols:SC})); rubble(C1[0]+.4,C1[1]-.4,C1[2]+.4,C1[3]-.4,6,260);
  { const L=[]; lattice(L,[C1[0]+2,4.6,-6],[C1[0]+17,3.2,15],[0,1,0],[.8,0,-.6],.55,[104,104,102],.1); mesh(L); }
}});

// ---------- parts ----------
// A block against face F whose outer side leans in from depth d0 at the bottom to d1 at the top.
function wedge(L,F,s0,s1,y0,y1,d0,d1,q){ const d=Math.max(d0,d1); F.bb(L,s0,s1,y0,y1,0,d,q); const P=L[L.length-1][0].attributes.position,i=F.ax==='x'?'X':'Z',o=F.out||1; for(let k=0;k<P.count;k++) if(Math.abs(P['get'+i](k)-F.p)>d-.01) P['set'+i](k,F.p+o*(P.getY(k)>(y0+y1)/2?d1:d0)); L[L.length-1][0].computeVertexNormals(); }
// Wall slabs in a circle. h: height, or a function of the angle for a broken rim.
function ring(H,x,z,r,y0,h,cols,{n=18,th=2.35,t=.34,skip=null}={}){ const {at,GEO,shade,pick,mesh}=H,L=[],f=typeof h==='function'?h:()=>h; for(let i=0;i<n;i++) for(let j=0;j<20;j++){ const a=i/n*6.2832,T=f(a),e=y0+j*th; if(e>T-.25) break; if(skip&&skip(a,e)) continue; const g=Math.min(th,T-e); L.push([at(GEO(2*r*Math.tan(Math.PI/n)-.09,g-.09,t),x+Math.sin(a)*r,e+g/2,z+Math.cos(a)*r,0,a,0),shade(pick(cols),.18)]); } mesh(L,H.m.any); }
function drum(H,x,z,r,h,{y0=0,cols=PREC,skip=null}={}){ const {add,cy,m}=H; add(cy(r-.22,r-.22,h-y0-.1,24),m.black,x,(h+y0)/2-.05,z); ring(H,x,z,r-.12,y0,h,cols,{skip,n:Math.round(r*3.1)}); }

// Battered plinth right round the lot: three sloped courses, a capping ledge, a team band on the sunny sides' ledge edge.
function plinth(H,{bare=0,burnt=0}={}){ const {bx,m,mesh,shade,pick}=H, L=[], I=P0-1.5;
  sides(H,-I,I,-I,I).forEach(([F],k)=>{ const spans=k===0?[[-P0,-GZ-.8],[GZ+.8,P0]]:[[-P0,P0]];
    spans.forEach(([a,b])=>{ F.bx(a+1.5,b-(b===P0?1.5:0),0,PH-.2,-4.6,.1,burnt?m.rub:m.deck); const n=Math.round((b-a)/2.5); for(let i=0;i<n;i++) for(let j=0;j<3;j++){ const s=a+i*(b-a)/n,e=(b-a)/n,y=j*PH/3,o=e*.25,s0=Math.max(a+.3+j*.25,s+o-e*.25),s1=Math.min(b-.3-j*.25,s+o+e*.75); if(s1-s0<.3) continue; wedge(L,F,s0+.045,s1-.045,y+.03,y+PH/3-.04,1.5-j*.42,1.5-(j+1)*.42+.03,shade(pick(burnt?SC:BASE),.16)); }
      if(!bare){ const c=Math.round((b-a)/2.1); for(let i=0;i<c;i++) F.bb(L,a+.9+i*(b-a-1.8)/c+.04,a+.9+(i+1)*(b-a-1.8)/c-.04,PH-.05,PH+.22,-1.1,.42,shade(burnt?SC[0]:CAP,.1)); } }); });
  mesh(L); }

// Curtain wall run: casemated wall with gun ports, sloped buttresses, corbelled parapet, walk, rails and lamps.
function wall(H,r,{h=WH,bare=0,burnt=0,gap=null}={}){ const {m,mesh,shade,pick,skin,trim,broken,glaze}=H,F=r.F,cols=burnt?SC:PREC;
  r.seg.forEach(([a,b])=>{ (gap&&gap[0]>a&&gap[1]<b?[[a,gap[0]],[gap[1],b]]:[[a,b]]).forEach(([p,q])=>{
    const len=q-p,n=Math.max(1,Math.round(len/5.4)),e=len/n,ports=[]; for(let i=0;i<n;i++) ports.push(p+(i+.5)*e);
    const holes=burnt||h<10?[]:ports.map(s=>[s-.95,s+.95,7.7,9.0]);
    F.bx(p,q,PH-.2,burnt?h-3:h,-WT,0,burnt?m.rub:m.deck); skin(F,p+.05,q-.05,PH,burnt?h-3.6:h-.05,{tw:2.2,th:1.5,cols,mt:m.any,holes});
    if(burnt){ const edge=s=>h-1.4-Math.abs(Math.sin(s*.5+r.i))*2.6-(gap&&Math.min(Math.abs(s-gap[0]),Math.abs(s-gap[1]))<2.6?3.4:0); broken(F,p,q,s=>edge(s),{t:.35,cols:SC}); }
    const L=[]; for(let i=0;i<=n;i++){ if((i===0&&p===a)||(i===n&&q===b)) continue; const s=p+i*e; if(gap&&(s===gap[0]||s===gap[1])) continue; const top=Math.min(h,burnt?8.6:11); for(let j=0;j<4;j++){ const y=PH+j*(top-PH)/4,z=(top-PH)/4; wedge(L,F,s-.72,s+.72,y+.03,y+z-.03,1.45-j*.3,1.45-(j+1)*.3,shade(pick(cols),.14)); } }
    // gun ports: deep splayed frame, dark slot, a lintel that throws a shadow
    holes.forEach(([c,d,u,v])=>{ F.bx(c,d,u,v,-.4,.02,m.black); F.bb(L,c-.35,d+.35,v,v+.4,0,.6,CAP); F.bb(L,c-.35,d+.35,u-.3,u,0,.45,CAP); [c-.35,d].forEach(s=>F.bb(L,s,s+.35,u,v,0,.4,CAP)); });
    if(!bare&&!burnt){ const c=Math.round(len/1.5),w=len/c; for(let i=0;i<c;i++){ const s=p+i*w,t=shade(pick(PREC),.12); F.bb(L,s+.22,s+w-.22,h-1.0,h-.1,.05,.75,shade(CAP,.12)); const low=i%4===2; F.bb(L,s+.03,s+w-.03,h-.1,h+(low?.75:PAR),.1,.85,t); if(!low) F.bb(L,s-.0,s+w+.0,h+PAR,h+PAR+.16,.02,.95,CAP); else F.bb(L,s+.03,s+w-.03,h+.75,h+.85,.2,.75,ST); }
      const k=Math.round(len/2.2); for(let i=0;i<k;i++) [0,1].forEach(j=>F.bb(L,p+i*len/k+.04,p+(i+1)*len/k-.04,h,h+.12,-WT+j*WT/2+.04,-WT+(j+1)*WT/2-.04,shade([138,137,131],.16)));
      [.6,1.15].forEach(y=>F.bb(L,p,q,h+y,h+y+.08,-WT+.1,-WT+.18,ST)); for(let i=0;i<=k;i++) F.bb(L,p+i*len/k-.04,p+i*len/k+.04,h,h+1.2,-WT+.1,-WT+.18,ST);
      const Q=[]; ports.forEach((s,i)=>{ F.bb(L,s-.4,s+.4,10.6,10.85,0,1.1,DK); F.bb(Q,s-.32,s+.32,10.48,10.6,.2,1.0,LT); }); mesh(Q,m.sign); if(r.i<2) trim(F,p+.15,q-.15,h-1.55,.3); }
    mesh(L); }); }); }

// Round bastion: panelled drum, slits, a flared gallery with armoured glazing under a stepped roof and a rapid gun mount.
function bastion(H,x,z,i,{h=0,burnt=0}={}){ const {m,mesh,bb,add,cy,at,GEO,shade,pick,bg,THREE}=H, cols=burnt?SC:PREC;
  add(cy(BR+.55,BR+1.1,PH,24),burnt?m.rub:m.deck,x,PH/2,z); ring(H,x,z,BR+.85,0,PH-.1,burnt?SC:BASE,{n:20,th:1.45,t:.4});
  if(h){ if(burnt){ add(cy(BR-.5,BR-.5,h-2.4,20),m.rub,x,h/2-1,z); ring(H,x,z,BR-.12,PH,a=>h-1.2+Math.sin(a*2.7+i)*2.1+Math.sin(a*7)*.8,SC); } else { drum(H,x,z,BR,h,{y0:PH}); const L=[]; for(let k=0;k<18;k++){ const a=k/18*6.283; bb(L,x+Math.cos(a)*(BR-.7)-.07,x+Math.cos(a)*(BR-.7)+.07,h,h+1.7,z+Math.sin(a)*(BR-.7)-.07,z+Math.sin(a)*(BR-.7)+.07,[120,84,60]); } mesh(L); } return; }
  drum(H,x,z,BR,BH,{y0:PH}); const L=[],Q=[];
  // slits on two levels, corbels under the gallery
  for(let k=0;k<8;k++){ const a=k/8*6.283+.39; [8.2,13.2].forEach(y=>{ L.push([at(GEO(.62,1.7,.2),x+Math.sin(a)*(BR+.06),y,z+Math.cos(a)*(BR+.06),0,a,0),[14,16,18]],[at(GEO(1.3,.3,.7),x+Math.sin(a)*(BR+.15),y+1.05,z+Math.cos(a)*(BR+.15),0,a,0),CAP]); }); }
  for(let k=0;k<8;k++){ const a=(k+.5)/8*6.283+.39; for(let j=0;j<4;j++) L.push([at(GEO(.75,3.1,.8),x+Math.sin(a)*(BR+.1),PH+1.7+j*3.2,z+Math.cos(a)*(BR+.1),0,a,0),shade(CAP,.13)]); }
  for(let k=0;k<20;k++){ const a=k/20*6.283; L.push([at(GEO(.6,1.3,1.1),x+Math.sin(a)*(BR+.35),BH-.75,z+Math.cos(a)*(BR+.35),0,a,0),shade(CAP,.14)]); }
  const g0=BH, n=16; add(cy(GR,GR-.3,.6,24),m.deck,x,g0+.1,z); ring(H,x,z,GR-.15,g0+.35,g0+1.55,PREC,{n,th:1.2,t:.4}); add(cy(GR-.55,GR-.55,GH,24),m.black,x,g0+GH/2+.3,z);
  for(let k=0;k<n;k++){ const a=(k+.5)/n*6.283,s=Math.sin(a),c=Math.cos(a),lit=(k*5+i)%7===0; L.push([at(GEO(2.05,1.25,.12),x+s*(GR-.5),g0+2.3,z+c*(GR-.5),0,a,0),shade(lit?[206,176,116]:[72,118,130],.3)]); const b=k/n*6.283; L.push([at(GEO(.34,1.6,.5),x+Math.sin(b)*(GR-.38),g0+2.3,z+Math.cos(b)*(GR-.38),0,b,0),ST]); }
  // roof: thin team rim, cap ring, stepped slab in sectors
  add(cy(GR+.42,GR+.42,.42,32),m.team,x,g0+GH-.12,z); for(let k=0;k<n;k++){ const a=(k+.5)/n*6.283; L.push([at(GEO(2.62,.34,1.5),x+Math.sin(a)*(GR-.18),g0+GH+.25,z+Math.cos(a)*(GR-.18),0,a,0),shade([150,152,150],.14)]); }
  [[GR-.9,.55,[126,128,126]],[GR-2.4,1.0,[138,140,137]]].forEach(([r,y,q])=>{ for(let k=0;k<12;k++) L.push([at(new THREE.CylinderGeometry(r,r,.5,3,1,false,k/12*6.283+.02,6.283/12-.04),x,g0+GH+y,z),shade(q,.16)]); });
  // rapid gun: pedestal, shield, twin barrels pointing out from the corner
  { const y=g0+GH+1.25,a=Math.atan2(z,x),R=(p,q,r)=>[x+Math.cos(a)*p-Math.sin(a)*r,y+q,z+Math.sin(a)*p+Math.cos(a)*r]; L.push([at(cy(1.0,1.25,.7,14),x,y+.35,z),ST],[at(GEO(2.1,1.25,1.7),...R(-.1,1.25,0),0,-a,0),OD[0]],[at(GEO(.5,.9,1.3),...R(1.1,1.2,0),0,-a,0),OD[1]],[at(cy(.55,.55,.9,12),...R(-.4,2.2,0)),[206,210,210]]); [-.32,.32].forEach(o=>L.push([bg(R(1.2,1.3,o),R(4.2,1.75,o),.13,.11,7),[62,68,70]])); L.push([bg(R(-1.6,-.2,1.2),[R(-1.6,0,1.2)[0],y+5.4,R(-1.6,0,1.2)[2]],.07,.04,4),DK]); }
  mesh(L); add(new THREE.SphereGeometry(.2,8,6),m.lamp,x-Math.cos(Math.atan2(z,x))*1.6-Math.sin(Math.atan2(z,x))*1.2,BH+GH+6.7,z-Math.sin(Math.atan2(z,x))*1.6+Math.cos(Math.atan2(z,x))*1.2);
}

// Gatehouse: twin drums, a deep portal under a fighting bridge, ribbed armoured leaves, emblem and team band.
function gatehouse(H,{nogate=0,burnt=0}={}){ const {m,mesh,bb,bx,add,cy,at,GEO,shade,pick,face,skin,trim,glaze,hazard,THREE}=H, x=GX-2.2, cols=burnt?SC:PREC;
  [-1,1].forEach((s,k)=>{ const z=s*(GZ+GD-.3);
    add(cy(GD+.4,GD+.9,PH,22),burnt?m.rub:m.deck,x,PH/2,z); ring(H,x,z,GD+.65,0,PH-.1,burnt?SC:BASE,{n:16,th:1.45,t:.4});
    if(burnt){ const h=k?9.4:15.2; add(cy(GD-.5,GD-.5,h-2,18),m.rub,x,h/2-1,z); ring(H,x,z,GD-.12,PH,a=>h-1+Math.sin(a*3+k)*1.9,SC,{n:13}); return; }
    drum(H,x,z,GD,GTH,{y0:PH}); const L=[]; for(let j=0;j<7;j++){ const a=j/7*6.283+.2; [8.6,14.4].forEach(y=>L.push([at(GEO(.55,1.6,.2),x+Math.sin(a)*(GD+.06),y,z+Math.cos(a)*(GD+.06),0,a,0),[14,16,18]],[at(GEO(1.2,.28,.6),x+Math.sin(a)*(GD+.12),y+1,z+Math.cos(a)*(GD+.12),0,a,0),CAP])); }
    for(let j=0;j<14;j++){ const a=j/14*6.283; L.push([at(GEO(1.88,1.4,.5),x+Math.sin(a)*(GD+.18),GTH+.5,z+Math.cos(a)*(GD+.18),0,a,0),shade(pick(PREC),.12)]); L.push([at(GEO(1.98,.16,.75),x+Math.sin(a)*(GD+.18),GTH+1.28,z+Math.cos(a)*(GD+.18),0,a,0),CAP]); }
    for(let j=0;j<10;j++) L.push([at(new THREE.CylinderGeometry(GD-.2,GD-.2,.3,3,1,false,j/10*6.283+.02,.6),x,GTH+.05,z),shade([134,134,129],.16)]); L.push([at(cy(.7,.9,.7,12),x,GTH+.5,z),ST],[at(cy(.75,.6,.8,14),x+.3,GTH+1.3,z,0,0,-1.25),[206,210,212]]); mesh(L);
    add(cy(GD+.24,GD+.24,.4,28),m.team,x,GTH-2,z); });
  if(burnt){ const L=[]; bb(L,x-1,x+3.6,0,.7,-GZ+.4,GZ-1.4,[60,62,56]); bb(L,x-3,x-.4,GY-1.4,GY+.4,-GZ,GZ-3,[92,88,84]); mesh(L); return; }
  // passage and bridge between the drums
  const F=face('x',x+1.6), y0=GY+.5, y1=17.2; bx(x-5,x-1.4,0,y0,-GZ,GZ,m.black); bx(x-5,x+1.6,y0,y1,-GZ,GZ,m.deck);
  skin(F,-GZ+.05,GZ-.05,y0,y1-.05,{tw:1.95,th:1.5,cols,mt:m.any,holes:[[-2.9,2.9,14.0,15.3]]}); glaze(F,-2.9,2.9,14.0,15.3,6,1,{warm:.25});
  { const L=[],Q=[]; F.bb(L,-GZ,GZ,y0-.5,y0+.25,0,1.3,CAP); for(let i=0;i<5;i++) F.bb(L,-GZ+i*GZ*.4+.04,-GZ+(i+1)*GZ*.4-.04,y1,y1+1.2,-.5,.35,shade(pick(PREC),.12)); F.bb(L,-3.2,3.2,15.3,15.7,0,.7,CAP);
    // emblem: a star on a dark roundel
    L.push([at(cy(1.75,1.75,.3,28),F.p+.2,11.2,0,0,0,Math.PI/2),[36,42,48]],[at(new THREE.TorusGeometry(1.75,.14,6,28),F.p+.35,11.2,0,0,Math.PI/2,0),[190,164,92]]);
    for(let i=0;i<5;i++){ const a=i/5*6.283,g=new THREE.ConeGeometry(.48,1.45,3).scale(1,1,.3); Q.push([at(g,0,.62,0).applyMatrix4(new THREE.Matrix4().makeRotationX(a)).translate(F.p+.42,11.2,0),[238,238,230]]); } mesh(Q,m.sign);
    // splayed portal frame
    [-GZ,GZ-.5].forEach(s=>F.bb(L,s,s+.5,0,y0,-3,1.0,CAP)); mesh(L); trim(F,-GZ+.1,GZ-.1,y0+.9,.35); }
  if(!nogate){ const G=face('x',x-1.2),L=[]; [[-GZ+.55,-.06],[.06,GZ-.55]].forEach(([a,b])=>{ G.bb(L,a,b,.1,GY,0,.25,OD[0]); const n=7; for(let i=0;i<n;i++) G.bb(L,a+i*(b-a)/n+.06,a+(i+1)*(b-a)/n-.06,.3,GY-.2,.25,.45,shade(pick(OD),.15)); [1.1,3.5,GY-1.1].forEach(y=>G.bb(L,a,b,y,y+.36,.25,.6,OD[1])); }); mesh(L); }
  hazard(F,-GZ,-GZ+.5,0,3.2,1.0,1.1,1); hazard(F,GZ-.5,GZ,0,3.2,1.0,1.1,1);
  { const L=[],Q=[]; [-2.2,2.2].forEach(s=>{ F.bb(L,s-.4,s+.4,y0-.9,y0-.5,.2,1.1,DK); F.bb(Q,s-.3,s+.3,y0-1.0,y0-.9,.3,1.0,LT); }); mesh(L); mesh(Q,m.sign); }
}

// Paving at the gate only: a threshold slab, two crash barriers and a lifting arm inside the lot line.
function apron(H){ const {bb,mesh,shade}=H,L=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,17.5+i*1.25+.04,17.5+(i+1)*1.25-.04,0,.16,-GZ+.6+j*(GZ-.6)/2+.04,-GZ+.6+(j+1)*(GZ-.6)/2-.04,shade([150,148,141],.14)); for(let i=0;i<8;i++) bb(L,22.0,22.2,1.05,1.25,-3.3+i*.8,-3.3+(i+1)*.8,i%2?[200,40,30]:[236,236,230]); bb(L,21.8,22.4,0,1.35,-3.9,-3.3,[196,194,188]); bb(L,21.9,22.3,0,1.0,3.1,3.4,[196,194,188]); mesh(L); }

// Stepped citadel: braced lower block with slit ribbons, command floors with a glazed bridge, radar faces, turret and mast.
function citadel(H,{part=0,burnt=0}={}){ const {m,mesh,bb,bx,add,at,GEO,cy,shade,pick,face,skin,trim,glaze,broken,flat,unit,lattice,bg,group,merge,dishAt,THREE,shutter,hazard}=H, cols=burnt?SC:PREC;
  const [x0,x1,z0,z1,T]=C1,[u0,u1,w0,w1,V]=C2,S=sides(H,x0,x1,z0,z1),o={tw:2.25,th:1.5,cols,mt:m.any},rows=[[14.4,15.5],[18.2,19.3]];
  if(burnt){ bx(x0+.4,x1-.4,0,13,z0+.4,z1-.4,m.rub); S.forEach(([F,a,b],k)=>{ skin(F,a+.05,b-.05,.05,13.4,{...o,holes:[[a+1.4,b-1.4,...rows[0]].map((v,i)=>i===3?13.4:v)].filter(q=>q[2]<q[3])}); broken(F,a,b,s=>[19,15.4,20.6,17.5][k]+Math.sin(s*.55+k)*2.4,{t:.5,cols:SC}); });
    const L=[]; bb(L,x0+1,x0+7,13,22.6,z0+1,z0+1.8,[84,80,76]); bb(L,x0+1,x0+1.8,13,24.5,z0+1,z0+8,[78,74,70]); bb(L,x0+1,x0+8,17.6,18.1,z0+1.4,z0+7,[96,92,86]); mesh(L); return; }
  bx(x0,x1,0,T,z0,z1,m.deck);
  S.forEach(([F,a,b],k)=>{ const hl=rows.map(([y,t])=>[a+1.6,b-1.6,y,t]); skin(F,a+.05,b-.05,.05,T-.05,{...o,holes:hl}); hl.forEach(q=>glaze(F,...q,Math.round((b-a)/2),1,{warm:.22}));
    // giant order: sloped corner and middle piers tie the block to the ground
    const L=[],n=4; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n,c=Math.min(b-.7,Math.max(a+.7,s)); for(let j=0;j<8;j++){ const h=T/8; wedge(L,F,c-.7,c+.7,j*h+.03,(j+1)*h-.03,1.5-j*.13,1.5-(j+1)*.13,shade(pick(cols),.13)); } } hl.forEach(q=>{ F.bb(L,q[0],q[1],q[3],q[3]+.3,0,.65,CAP); F.bb(L,q[0],q[1],q[2]-.25,q[2],0,.5,CAP); }); mesh(L); if(k<2) trim(F,a,b,T-1.1,.7); });
  const y=flat(x0,x1,z0,z1,T,{p:1.3,o:.7,mt:m.deck}); { const L=[]; for(let i=0;i<9;i++) for(let j=0;j<9;j++) bb(L,x0+.5+i*(x1-x0-1)/9+.05,x0+.5+(i+1)*(x1-x0-1)/9-.05,y,y+.1,z0+.5+j*(z1-z0-1)/9+.05,z0+.5+(j+1)*(z1-z0-1)/9-.05,shade([130,130,126],.17)); mesh(L); }
  // blast door on the gate side
  { const F=S[0][0]; shutter(F,-2.2,2.2,.1,5,[104,112,96]); hazard(F,-2.9,-2.2,0,5.2,0,.6,1); hazard(F,2.2,2.9,0,5.2,0,.6,1); const L=[]; F.bb(L,-3.6,3.6,5.3,5.8,0,2.6,CAP); mesh(L); }
  if(part){ H.steelframe(u0+.4,u1-.4,w0+.4,w1-.4,V,{nx:3,nz:3,floors:5,upto:1,cols:H.PRIMER}); return; }
  const U=sides(H,u0,u1,w0,w1); bx(u0,u1,y,V,w0,w1,m.deck);
  U.forEach(([F,a,b],k)=>{ skin(F,a+.05,b-.05,y,V-.05,{...o,tw:2.0,holes:[[a+1,b-1,V-3.3,V-1.5]]}); glaze(F,a+1,b-1,V-3.3,V-1.5,Math.round((b-a)/1.9),1,{warm:.32}); const L=[]; F.bb(L,a-.3,b+.3,V-1.5,V-1.05,0,1.15,CAP); F.bb(L,a-.2,b+.2,V-3.75,V-3.3,0,.7,CAP); for(let i=0;i<=3;i++){ const s=Math.min(b-.4,Math.max(a+.4,a+(b-a)*i/3)); F.bb(L,s-.4,s+.4,y,V-3.7,0,.55,shade(pick(PREC),.12)); } mesh(L); if(k<2) trim(F,a,b,V-.55,.35); });
  const r=flat(u0,u1,w0,w1,V,{p:.8,o:.45,mt:m.deck}); { const L=[]; for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(L,u0+.5+i*(u1-u0-1)/6+.05,u0+.5+(i+1)*(u1-u0-1)/6-.05,r,r+.1,w0+.5+j*(w1-w0-1)/6+.05,w0+.5+(j+1)*(w1-w0-1)/6-.05,shade([134,134,130],.17)); mesh(L); }
  // phased radar faces on the lower roof's front corners: canted cell panels in a frame
  [[x1-2.6,z1-2.9,.62],[x1-2.6,z0+2.9,-.62]].forEach(([x,z,t])=>{ const g=group(x,y,z),L=[]; g.rotation.y=-t; bb(L,-1.7,.9,0,1.0,-2,2,shade(ST,.1)); bb(L,-1.5,.3,1.0,4.6,-1.9,1.9,shade(PREC[0],.1)); const p=[]; for(let i=0;i<6;i++) for(let j=0;j<6;j++) p.push([at(GEO(.12,.6,.55),.14,-1.75+i*.7,-1.45+j*.58),shade([58,70,78],.3)]); p.push([at(GEO(.2,4.5,3.9),0,0,0),[126,134,136]]); p.forEach(([q,c])=>L.push([at(q,.75,3.1,0,0,0,.2),c])); add(merge(L),m.any,0,0,0,g); });
  { unit(x1-3,y,0,2.6,1.4,3.6,2); unit(x0+1.6,y,z1-3.4,1.8,1.3,3,1); const L=[]; H.pipe(L,[[x1+.5,T-.4,z1-1.9],[x1+1.6,PH,z1-1.9],[x1+1.6,.2,z1-1.9]],.16,[206,212,214]); mesh(L); dishAt(x0+2.2,y+1.6,z1-6.6,1.7,-.7,1.05); const Q=[]; bb(Q,x0+1.9,x0+2.5,y,y+1.7,z1-6.9,z1-6.3,ST); mesh(Q); }
  // main turret on the command roof (tools/kit.mjs takes the group and its tubes by these measurements)
  { const g=group(.0,r+.1,1.2); g.name='turret'; g.rotation.y=-.5; g.scale.setScalar(1.42); const L=[]; L.push([at(cy(1.75,1.95,.5,22),0,.25,0),ST],[at(cy(1.5,1.5,.2,22),0,.55,0),[70,78,80]]);
    // faceted housing: sloped cheeks, bustle, sight, hatch and rails
    const hull=(p,z,q)=>{ const s=new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),e=new THREE.ExtrudeGeometry(s,{depth:2*z,bevelEnabled:false}); e.translate(0,0,-z); L.push([e.toNonIndexed(),q]); };
    hull([[-1.9,.6],[1.3,.6],[1.66,1.05],[1.5,1.5],[.5,2.05],[-1.6,2.05],[-1.9,1.6]],1.05,OD[2]); hull([[-1.7,.62],[.9,.62],[1.2,1.05],[.9,1.45],[.2,1.85],[-1.5,1.85]],1.42,OD[0]);
    bb(L,-1.3,-.3,2.05,2.35,-.75,.25,OD[1]); bb(L,.0,.5,2.05,2.6,.35,.85,[92,100,102]); bb(L,.5,.56,2.15,2.5,.42,.78,[40,66,78]); L.push([at(cy(.34,.34,.14,12),-.8,2.4,-.25),[84,92,80]]); for(let i=0;i<4;i++) bb(L,-1.55+i*.5,-1.2+i*.5,1.0,1.5,1.42,1.52,OD[i%3]); L.push([bg([-1.5,2.05,.8],[-1.5,4.2,.8],.035,.02,4),DK]);
    [-.35,.35].forEach(q=>{ L.push([at(cy(.13,.16,4.4,12),3.95,1.2,q,0,0,-Math.PI/2),[74,80,80]],[at(cy(.2,.2,.7,12),5.85,1.2,q,0,0,-Math.PI/2),[58,63,64]],[at(cy(.19,.19,.9,12),2.5,1.2,q,0,0,-Math.PI/2),[90,97,88]]); }); add(merge(L),m.any,0,0,0,g); }
  // signals mast with arrays and a beacon
  { const L=[]; bb(L,MX-1.3,MX+1.3,r,r+.7,MZ-1.3,MZ+1.3,CAP); lattice(L,[MX,r+.7,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.62,[208,214,216],.12); [MH-2.6,MH-6].forEach(h=>[[.95,0],[-.95,0],[0,.95],[0,-.95]].forEach(([a,b])=>bb(L,MX+a-.18,MX+a+.18,h,h+2,MZ+b-.18,MZ+b+.18,[232,234,232]))); bb(L,MX-2.4,MX+2.4,MH-7.4,MH-7.2,MZ-.08,MZ+.08,ST); L.push([bg([MX,MH,MZ],[MX,MH+2.6,MZ],.08,.04,4),DK]); mesh(L); add(new THREE.BoxGeometry(1.5,.9,1.5),m.team,MX,MH-3.6,MZ); add(new THREE.SphereGeometry(.26,8,6),m.lamp,MX,MH+2.7,MZ); }
}
}
