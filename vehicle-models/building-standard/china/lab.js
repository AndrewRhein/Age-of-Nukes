// Chinese radar station (cn-lab), 3 × 3 tiles: the same plan as `lab`. Kept: the giant steerable dish on its yoke and alidade (named parts `alidade`
// and `dish`, same sweep) carried by a round tower on the sunny side, two-storey operations block with ribbon windows and a bridge to the tower,
// generator shed with two exhausts, two guyed lattice masts, transformer pad. Chinese: tiled eave with upturned corners round the operations
// block's flat roof, a round tiled eave under the tower's gallery, a tiled roof on the bridge, cream stone over granite and grey brick, red
// window frames and rails, a tiled porch on red columns, the board 雷达站 (radar station), red and white masts and feed legs, solar water heaters.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const DX=2.8, DZ=-3.0, DR=4.6, DH=9.4;                     // concrete drum: centre, radius, height
const AH=3.0, AY=DH+AH;                                      // alidade box on the drum, its top
const AXY=AY+4.8;                                            // elevation axis height
const YAW=-Math.PI/4, EL=.74;                                // dish looks toward +X+Z and up
const R=8.6, FOC=6.9, VX=1.8;                                // dish radius, focal length, vertex in front of the axis
const OX0=-16.0, OX1=-4.8, OZ0=1.4, OZ1=12.6, OE=8.6;        // operations block
const GX0=-15.4, GX1=-5.6, GZ0=-14.2, GZ1=-6.4, GE=5.2;      // generator shed
const MASTS=[[-13.6,-2.4,21],[11.8,-12.4,15]];                 // lattice masts: x, z, height
const PREC=[[176,174,166],[168,166,158],[184,182,174],[162,160,152]], SC=[[132,128,120],[116,112,106],[146,140,132],[104,100,96]];
const DISH=[[226,228,224],[216,220,216],[234,236,232],[208,212,208]], DISHB=[[150,156,158],[140,146,150],[160,164,166]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222];
// every tiled roof, shared by all states
const ring=r=>[...Array(24).keys()].map(i=>[DX+Math.cos((i+.5)/12*Math.PI)*r,DZ+Math.sin((i+.5)/12*Math.PI)*r]);
const DRUM=()=>({P0:ring(DR+1.3),P1:ring(DR+.12),y:DH-1.75,h:1.0,lift:0,tw:.76,th:.62,round:1,rs:.8,wt:.8});
const OPS=C=>({x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OE-.35,h:1.2,run:1.2,over:.85,lift:.8,flare:.15,kind:'skirt',cols:C.GREEN_TILE,tw:.9,th:.9});
const BRG=C=>({x0:OX1,x1:DX-DR+.1,z0:-.6,z1:1.6,y:6.6,h:.75,over:.4,lift:0,flare:0,kind:'gable',ax:'x',cols:C.GREEN_TILE,tw:.6,th:.6,band:0,rs:.5});
const BREND=[[124,120,112],[104,100,94],[140,136,126],[86,82,78],[68,64,60]], ST=[206,198,176];
// ---------- tiled eave round any convex plan (the kit's roofs are rectangular): P0 = eave line, P1 = inner edge at the top, both [[x,z],...] ----------
// mode 'full' | 'frame' (rafters; cover(side) tells which sides are tiled) | 'burnt' (torn). round 1 = many short sides with no corner ridges.
function eave(H,C,{P0,P1,y,h,lift=.5,tw=.8,th=.8,cols=C.GREEN_TILE,band=1,mode='full',keep=.5,cover=()=>0,round=0,wt=.45,tip=1,sag=0,skip=()=>0,rs=1}){
  const {THREE,m,add,mesh,bg,shade,pick,R}=H, n=P0.length, T=[],K=[],B=[],W=[], burnt=mode==='burnt', frame=mode==='frame', TC=burnt?C.BURNTILE(cols).concat(cols.map(q=>q.map(a=>a*.8))):cols, cap=cols[2].map(v=>v*(burnt?.55:.95)), lt=cap.map(v=>Math.min(255,v*1.25)), WD=burnt?[[44,38,34],[58,48,42],[36,32,30]]:[[196,150,92],[180,134,80],[208,164,106]];
  const cx=P0.reduce((a,p)=>a+p[0],0)/n, cz=P0.reduce((a,p)=>a+p[1],0)/n;
  const Q=P0.map((A,i)=>{ const j=(i+1)%n,E=P0[j],a=P1[i],b=P1[j],L=Math.hypot(E[0]-A[0],E[1]-A[1]),e=[(E[0]-A[0])/L,(E[1]-A[1])/L]; let q=[-e[1],e[0]]; if(q[0]*(cx-A[0])+q[1]*(cz-A[1])<0) q=[-q[0],-q[1]];
    const D=(a[0]-A[0])*q[0]+(a[1]-A[1])*q[1], ha=(a[0]-A[0])*e[0]+(a[1]-A[1])*e[1], hb=(E[0]-b[0])*e[0]+(E[1]-b[1])*e[1], dc=Math.min(3,L*.45);
    const S=(s,t,dy=0,out=0)=>{ const g=round?0:Math.pow(1-Math.min(1,Math.max(0,Math.min(s-ha*t,L-hb*t-s))/dc),2)*Math.pow(1-t,1.4),k=D*t-g*.1-out; return [A[0]+e[0]*s+q[0]*k,y+h*(.55*t+.45*t*t)+lift*g-sag*t*(1+.5*Math.sin(s*1.3+i))+dy,A[1]+e[1]*s+q[1]*k]; };
    return {i,j,L,D,ha,hb,S,top:s=>Math.min(1,ha>.01?s/ha:1,hb>.01?(L-s)/hb:1)}; });
  { const p=[]; Q.forEach(({i,L,ha,hb,S})=>{ if(frame&&!cover(i)||burnt||skip(i)) return; const nu=round?1:8,nt=4,P=(u,v)=>S(ha*v+(L-ha*v-hb*v)*u,v,-.03); for(let a=0;a<nu;a++) for(let b=0;b<nt;b++){ const c=[P(a/nu,b/nt),P((a+1)/nu,b/nt),P((a+1)/nu,(b+1)/nt),P(a/nu,(b+1)/nt)]; [[0,1,2],[0,2,3],[0,2,1],[0,3,2]].forEach(f=>f.forEach(k=>p.push(...c[k]))); } });
    if(p.length){ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,m.black); } }
  Q.forEach(({i,L,D,S,top,ha,hb})=>{ if(skip(i)) return; const N=Math.max(1,Math.round(L/tw)),w=L/N,rows=Math.max(1,Math.round(Math.hypot(D,h)/th)),tiled=(s,t)=>frame?cover(i):burnt?.5+.34*Math.sin(s*1.7+i*2.1)+.2*Math.sin(s*4+t*5+i)-.3*t>1-keep:1;
    for(let k=0;k<N;k++){ const s=(k+.5)*w,tm=top(s),cs=.94+R()*.12; for(let r=0;r<rows;r++){ const t0=r/rows,t1=Math.min(tm,(r+1)/rows); if(t1-t0<.1/rows) break; if(!tiled(s,(t0+t1)/2)) continue; const q=shade(pick(TC),.34).map(v=>Math.min(255,v*cs)),a=S(s,t0,.1),b=S(s,t1,.03); C.beam(T,a,b,w*.97,.09,q.map(v=>v*.62)); const c=S(s,t0,.17),d=S(s,t1,.1); T.push([bg(c,d,w*.27,w*.24,6),q]); if(!r) T.push([bg(S(s,0,.15,.08),c,w*.31,w*.31,6),q.map(v=>Math.min(255,v*1.25+8))]); } }
    const M=Math.max(1,Math.round(L/1.0)); for(let k=0;k<M;k++){ const s0=L*k/M,s1=L*(k+1)/M,sm=(s0+s1)/2; if(burnt&&!tiled(sm,.05)) continue; C.beam(W,S(s0,0),S(s1,0),.14,.3,frame?shade(pick(WD),.2):shade([70,34,27],.2),-.17); if(band&&mode==='full') C.beam(B,S(s0+(s1-s0)*.05,0,0,.13),S(s1-(s1-s0)*.05,0,0,.13),.12,.38,[1,1,1],-.17); }
    const M2=Math.max(1,Math.round(L/(frame||burnt?.9:.8))); for(let k=0;k<M2;k++){ const s=L*(k+.5)/M2,tm=top(s); if(frame||burnt){ if(burnt&&R()<.25) continue; C.beam(W,S(s,0),S(s,tm*(burnt&&R()<.3?.6:1)),.16,.2,shade(pick(WD),.25),-.14); } else if(tm>.3) C.beam(W,S(s,.03),S(s,Math.min(tm,wt+.05)),.17,.16,shade([96,44,32],.25),-.34); }
    if(frame||burnt) [.45,1].forEach(t=>C.beam(W,S(ha*t,t),S(L-hb*t,t),.18,.2,shade(pick(WD),.25),-.05));
    // corner ridge at this side's first vertex, and the ridge along the inner edge
    if(!round){ const on=!burnt||tiled(.3,.2); for(let k=0;k<4;k++){ const a=S(ha*k/4,k/4),b=S(ha*(k+1)/4,(k+1)/4); if(frame&&!cover(i)) C.beam(W,a,b,.22,.24,shade(pick(WD),.2),0); else if(on) C.beam(K,a,b,.3*rs,.3*rs,shade(cap,.18),.2); else C.beam(W,a,b,.2,.24,WD[0],-.05); }
      if(tip&&(mode==='full'||frame&&cover(i))){ const p=S(0,0,.12),b=S(ha*.25,.25,.12),l=Math.hypot(p[0]-b[0],p[2]-b[2])||1,e=[p[0]+(p[0]-b[0])/l*.32*tip,p[1]+.3*tip,p[2]+(p[2]-b[2])/l*.32*tip]; C.beam(K,p,e,.26*rs,.26*rs,lt,.06); K.push([H.at(H.GEO(.22*rs,.36*rs,.22*rs),e[0],e[1]+.16,e[2]),lt]); } }
    const a=S(ha,1),b=S(L-hb,1); if(!(frame&&!cover(i))&&!burnt){ const r=Math.max(1,Math.round((L-ha-hb)/1.1)); for(let k=0;k<r;k++){ const f=u=>a.map((v,c)=>v+(b[c]-v)*u); C.beam(K,f((k+.02)/r),f((k+.98)/r),.34*rs,.34*rs,shade(cap,.2),.12); } } });
  mesh(T.length?T:W.slice(0,1)); mesh(W); if(K.length) mesh(K); if(B.length) add(H.merge(B.map(e=>e[0])),m.team); }
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

registerBuilding({ id:'cn-lab', name:'Chinese Radar Station', role:'Long-range detection, reveals a wide area · 3 × 3 tiles', dist:90, ty:11, seed:343,
// in the game the dish and its turntable sweep a full turn every four seconds
anim:{ frames:24, fps:6, run(root,t){ for(const n of ['alidade','dish']){ const g=root.getObjectByName(n); if(g) g.rotation.y+=2*Math.PI*t; } } },

build(H){
  const {m,mesh,bb,bx,shade,pick,drum,tufts,BLU,RED}=H;
  drumTower(H); alidade(H); dish(H,{});
  ops(H); bridge(H); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,h,i));
  power(H);
  { const P=[]; drum(P,-2.6,12.2,BLU); drum(P,-1.6,12.6,RED); drum(P,-2.2,11.2,BLU); mesh(P); }
  tufts([[13.4,-8.6],[-16.2,14.2],[9.6,12.8],[-2,-14.6],[14,2]]);
},

// 1: foundations: drum ring beam with starter bars, ops slab with first columns, masts' bases, materials stacked
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,PRIMER,YEL,THREE,at,steelframe}=H, L=[];
  L.push([at(new THREE.CylinderGeometry(DR+.6,DR+.6,.5,28),DX,.25,DZ),[170,168,162]]);
  for(let k=0;k<28;k++){ const t=k/28*Math.PI*2; for(let s=0;s<3;s++) bb(L,DX+Math.cos(t)*DR-.3,DX+Math.cos(t)*DR+.3,.5+s*.0,s===0?2.2:.5,DZ+Math.sin(t)*DR-.3,DZ+Math.sin(t)*DR+.3,shade(pick(PREC),.15)); bb(L,DX+Math.cos(t)*(DR-.15)-.05,DX+Math.cos(t)*(DR-.15)+.05,2.2,3.4,DZ+Math.sin(t)*(DR-.15)-.05,DZ+Math.sin(t)*(DR-.15)+.05,[120,84,60]); }
  mesh(L); bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,upto:.3,cols:PRIMER});
  const Q=[]; bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); MASTS.forEach(([x,z])=>bb(Q,x-1,x+1,0,.5,z-1,z+1,[176,174,168]));
  for(let i=0;i<6;i++) bb(Q,-1,6,.45+(i>>1)*.36,.78+(i>>1)*.36,6+(i%2)*.6,6.45+(i%2)*.6,shade(PRIMER[0],.3)); for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(Q,9+i*1.6,10.4+i*1.6,k*.5,.45+k*.5,-12,-10.6,shade(pick(PREC),.15)); [[11.6,4.6],[11.6,-9.6]].forEach(([x,z])=>bb(Q,x-.12,x+.12,0,1.7,z-.12,z+.12,YEL)); mesh(Q);
  { const T=[],C=CN(H); [[8.2,2.2],[10.4,2.2]].forEach(([x,z])=>{ bb(T,x-.9,x+.9,0,.2,z-.9,z+.9,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(T,x-.86+i*.43,x-.47+i*.43,.2+j*.38,.55+j*.38,z-.85,z+.85,shade(pick(C.GREEN_TILE),.25)); }); mesh(T); }
  siteboard(12.4,-1.2,0);
},

// 2: drum walls up in slipform with scaffold, ops frame and first floor, shed frame, mast stubs
build2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,skin,siteboard,scaffold,steelframe,PRIMER,THREE,at,YEL}=H;
  drumTower(H,{h:DH-.6,bare:1});
  { const L=[],n=20; for(let k=0;k<n;k++){ const t=k/n*Math.PI*2,r=DR+1.4; L.push([at(new THREE.BoxGeometry(.12,DH+.4,.12),DX+Math.cos(t)*r,(DH+.4)/2,DZ+Math.sin(t)*r),[176,182,186]]); } for(let y=2;y<DH;y+=2.2) for(let k=0;k<n;k++){ const t0=k/n*Math.PI*2,t1=(k+1)/n*Math.PI*2,r=DR+.9; L.push([bg([DX+Math.cos(t0)*r,y,DZ+Math.sin(t0)*r],[DX+Math.cos(t1)*r,y,DZ+Math.sin(t1)*r],.32,.32,4),shade([196,150,92],.2)]); L.push([bg([DX+Math.cos(t0)*(r+.5),y+.95,DZ+Math.sin(t0)*(r+.5)],[DX+Math.cos(t1)*(r+.5),y+.95,DZ+Math.sin(t1)*(r+.5)],.06,.06,4),k%2?[176,182,186]:YEL]); } mesh(L); }
  bx(OX0,OX1,0,.45,OZ0,OZ1,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,cols:PRIMER}); bx(OX0+.4,OX1-.4,OE/2-.3,OE/2,OZ0+.4,OZ1-.4,m.slab);
  scaffold(face('z',OZ1),OX0+.4,OX1-.4,OE-1.4); bx(GX0,GX1,0,.35,GZ0,GZ1,m.slab); steelframe(GX0+.3,GX1-.3,GZ0+.3,GZ1-.3,GE,{nx:2,nz:1,floors:1,cols:PRIMER,brace:0});
  { const C=CN(H); C.roofframe({...OPS(C),deck:0}); const FX=face('x',OX1),FZ=face('z',OZ1); C.wall(FX,OZ0+.1,OZ1-.1,.45,1.6,'greybrick'); C.wall(FZ,OX0+.1,OX1-.1,.45,1.6,'greybrick'); }
  { const L=[]; MASTS.forEach(([x,z,h])=>{ bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); H.lattice(L,[x,.5,z],[x,h*.35,z],[1,0,0],[0,0,1],.55,[186,54,40],.1); }); mesh(L); }
  siteboard(12.4,-1.2,0);
},

// 3: drum and alidade finished, dish half panelled on its back frame, no feed yet; ops block closed but for one side
build3(H){
  const {m,mesh,bb,bx,face,siteboard,scaffold,steelframe,PRIMER}=H;
  drumTower(H,{eav:1}); alidade(H); dish(H,{feed:0,keep:(j,u)=>j<3||(u+.08*j)%1<.62-.05*j});
  ops(H,{open:1}); genshed(H); MASTS.forEach(([x,z,h],i)=>mast(H,x,z,i?h:h*.7,i,i===0));
  scaffold(face('x',DX+DR),DZ-3.2,DZ+3.2,DH-1.2,.4);
  siteboard(12.4,-1.2,0);
},

// 1: hit: the dish has broken off its yoke and come down against the drum, torn and scorched; the ops roof is gone
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,BURNT}=H;
  scorch(-16,15,-15,14); drumTower(H,{burnt:1}); alidade(H,{burnt:1});
  // the dish lies tipped over the near side of the drum, rim on the ground, back frame bent
  dish(H,{burnt:1,at:[DX+2.2,5.3,DZ+2.8],yaw:-Math.PI/4+.25,el:.98,roll:0,panels:.8,feed:0,hole:1,flat:1});
  ops(H,{burnt:1}); genshed(H,{burnt:1}); mast(H,MASTS[1][0],MASTS[1][1],MASTS[1][2],1,0,1);
  { const [x,z]=MASTS[0],L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[140,136,130]); H.lattice(L,[x,.5,z],[x,6.4,z],[1,0,0],[0,0,1],.55,[118,62,52],.1); H.lattice(L,[x+.4,6.2,z+.6],[x+11,.8,z+2.4],[0,1,0],[0,0,1],.5,[112,60,50],.1); mesh(L); }
  rubble(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,2.4,110,{ember:.12}); rubble(DX+2,DX+11,DZ-1,DZ+10,1.0,50,{ember:.1}); { const C=CN(H); C.tilefall(OX1,OX1+3,OZ0+1,OZ1-1,60,C.GREEN_TILE); C.tilefall(OX0+1,OX1-1,OZ1,OZ1+1.8,50,C.GREEN_TILE); C.tilefall(DX-1,DX+7,DZ+4.6,DZ+7,50,C.GREEN_TILE); }
},

// 2: low heap: drum stub, the dish lying face-up and crumpled in front of it, ops block flattened
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch}=H;
  scorch(-16,15,-15,14); drumTower(H,{burnt:1,h:3.4});
  dish(H,{burnt:1,at:[DX+3.0,1.5,DZ+3.6],yaw:-Math.PI/4,el:Math.PI/2-.16,roll:0,panels:.55,feed:0,hole:1,flat:2});
  bx(OX0,OX1,0,.6,OZ0,OZ1,m.rub); [[face('x',OX1),OZ0,OZ1],[face('z',OZ1),OX0,OX1],[flip(face('x',OX0)),OZ0,OZ1],[flip(face('z',OZ0)),OX0,OX1]].forEach(([F,a,b])=>broken(F,a,b,s=>1.4+Math.sin(s)*.6,{t:.4,cols:BREND}));
  rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.6,160); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,1.6,80); rubble(DX-DR,DX+DR,DZ-DR,DZ+DR,2.6,90);
  { const C=CN(H); C.tilefall(OX0+.6,OX1-.4,OZ0+.6,OZ1-.4,130,C.GREEN_TILE,2.2); C.tilefall(DX-DR-1,DX+DR+1,DZ+2,DZ+DR+2,60,C.GREEN_TILE,.6); C.brokenroof({...OPS(C),x0:-14.5,x1:-7,z0:4,z1:10.6,y:1.7,h:1.6,run:1.6,sag:.8,keep:.6,drop:1.7}); }
  { const L=[]; MASTS.forEach(([x,z])=>bb(L,x-1,x+1,0,.5,z-1,z+1,[130,126,120])); mesh(L); }
}});

// ---------- parts ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function plate4(THREE,L,C,r,off,q,k=.05){ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

// concrete drum: curved precast panels, plinth, door and slit windows on the sunny side, cornice with rail, team band
function drumTower(H,{h=DH,bare=0,burnt=0,eav=0}={}){ const CK=CN(H), RD=CK.RED[0], {m,add,mesh,bb,shade,pick,THREE,at,bg,YEL}=H, L=[], n=24, rows=Math.round(h/1.6), cols=burnt?[...SC,...CK.CREAM.map(q=>q.map(v=>v*.72))]:CK.CREAM;
  add(new THREE.CylinderGeometry(DR-.05,DR-.05,h,n),burnt?m.rub:m.slab,DX,h/2,DZ);
  const open=(t,y)=>!burnt&&!bare&&((Math.abs(t-.86)<.05&&y<3.1)||(Math.abs(t-.77)<.025&&y>4&&y<7.6)||(Math.abs(t-.95)<.025&&y>4&&y<7.6));
  for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n, a=t*Math.PI*2, y0=j*h/rows, y1=(j+1)*h/rows; if(open(t,(y0+y1)/2)) continue; if(burnt&&h<DH&&j===rows-1&&H.R()<.5) continue; L.push([at(new THREE.BoxGeometry(2*DR*Math.tan(Math.PI/n)-.06,y1-y0-.07,.3),DX+Math.cos(a)*DR,(y0+y1)/2,DZ-Math.sin(a)*DR,0,a+Math.PI/2,0),shade(pick(j===0?(burnt?SC:CK.GRANITE):cols),.14)]); }
  mesh(L); if(bare||burnt&&h<DH){ return; }
  // door, slit windows and their frames (the sunny side faces +X+Z: angle about .125 turn)
  const at2=(t,r)=>[DX+Math.cos(t*Math.PI*2)*r,DZ-Math.sin(t*Math.PI*2)*r]; const Q=[],G=[];
  if(!burnt){ { const [x,z]=at2(.86,DR+.05),a=.86*Math.PI*2+Math.PI/2; const put=(w,hh,d,lx,y,lz,q)=>{ const g=new THREE.BoxGeometry(w,hh,d); g.translate(lx,y,lz); Q.push([at(g,x,0,z,0,a,0),shade(q,.1)]); }; put(2.3,3.0,.3,0,1.5,0,[58,42,36]); [-1,1].forEach(o=>{ for(let k=0;k<2;k++) put(.42,2.7,.3,o*(.24+k*.45),1.38,.08,CK.RED[2]); put(.12,.3,.4,o*.16,1.3,.12,[222,186,96]); put(.26,3.0,.26,o*1.35,1.5,1.0,RD); }); put(3.1,.35,1.5,0,3.05,.5,RD);
      for(let k=0;k<7;k++) for(let r=0;r<2;r++){ const g=new THREE.BoxGeometry(.44,.14,.95); g.rotateX(.42); g.translate(-1.44+k*.48,3.72-r*.36,.1+r*.82); Q.push([at(g,x,0,z,0,a,0),shade(pick(CK.GREEN_TILE),.25)]); } put(3.4,.24,.24,0,3.92,-.28,CK.GREEN_TILE[1]); put(3.2,.6,.6,0,3.4,-.05,[70,34,27]); }
    [.77,.95].forEach(t=>{ const [x,z]=at2(t,DR+.02),a=t*Math.PI*2+Math.PI/2; Q.push([at(new THREE.BoxGeometry(1.1,3.7,.44),x,5.62,z,0,a,0),RD]); for(let k=0;k<3;k++) G.push([at(new THREE.BoxGeometry(.7,1.0,.56),x,4.5+k*1.12,z,0,a,0),shade(pick([[72,120,132],[92,142,150],[196,160,92]]),.3)]); }); mesh(Q); mesh(G,m.pane); }
  // cornice and rail
  const C=[]; for(let i=0;i<n;i++){ const a=(i+.5)/n*Math.PI*2; C.push([at(new THREE.BoxGeometry(2*(DR+.4)*Math.tan(Math.PI/n)-.05,.7,.7),DX+Math.cos(a)*(DR+.1),h-.35,DZ-Math.sin(a)*(DR+.1),0,a+Math.PI/2,0),shade(burnt?pick(cols):ST,.08)]); if(!burnt){ C.push([bg([DX+Math.cos(a)*(DR+.25),h,DZ-Math.sin(a)*(DR+.25)],[DX+Math.cos(a)*(DR+.25),h+1.15,DZ-Math.sin(a)*(DR+.25)],.06,.06,4),RD]); const b=(i+1.5)/n*Math.PI*2; C.push([bg([DX+Math.cos(a)*(DR+.25),h+1.1,DZ-Math.sin(a)*(DR+.25)],[DX+Math.cos(b)*(DR+.25),h+1.1,DZ-Math.sin(b)*(DR+.25)],.06,.06,4),RD]); } }
  C.push([at(new THREE.CylinderGeometry(DR+.5,DR+.6,.4,n),DX,.2,DZ),burnt?[96,92,88]:[150,148,140]]); mesh(C);
  // round tiled eave under the gallery; it carries the team strip
  if(burnt) eave(H,CK,{...DRUM(),mode:'burnt',keep:.6,sag:.3}); else eave(H,CK,eav?{...DRUM(),mode:'frame',cover:i=>i>3&&i<18}:DRUM());
  if(!burnt){
    // a caged ladder up the shaded side, lamps by the door
    const Lq=[],[lx,lz]=at2(.70,DR+.35); for(let y=.4;y<h;y+=.55) Lq.push([at(new THREE.BoxGeometry(.8,.08,.1),lx,y,lz,0,.70*Math.PI*2+Math.PI/2,0),DK]); [-.42,.42].forEach(o=>{ const t=.70*Math.PI*2; Lq.push([at(new THREE.BoxGeometry(.1,h,.1),lx+Math.sin(t)*o,h/2,lz+Math.cos(t)*o),DK]); }); mesh(Lq);
    [.80,.92].forEach(t=>{ const [x,z]=at2(t,DR+.35); add(new THREE.BoxGeometry(.4,.28,.5),m.lamp,x,3.3,z); }); } }

// alidade: the turning box on the drum with its stairs, cabinets and yoke arms up to the elevation bearings
function alidade(H,{burnt=0}={}){ const {group,add,merge,bb,shade,pick,m,THREE}=H, g=group(DX,DH,DZ); g.name='alidade'; g.rotation.y=YAW; const L=[],Q=[],c=burnt?[70,68,64]:null;
  L.push([H.at(new THREE.CylinderGeometry(3.6,3.8,.6,24),0,.3,0),c||[90,96,100]]);
  bb(L,-3.4,3.0,.6,AH,-3.0,3.0,c||[196,202,204]); for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,3.0,3.14,c||shade(pick(CN(H).GREYSHEET),.14));
  for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-3.3+i*1.26+.05,-3.3+(i+1)*1.26-.05,.7+j*1.15,.7+(j+1)*1.15-.06,-3.14,-3.0,c||shade(pick(CN(H).GREYSHEET),.14));
  bb(L,-3.6,3.2,AH,AH+.3,-3.2,3.2,c||[150,154,156]);
  // yoke arms: tapered box legs carrying the bearings
  [-1,1].forEach(o=>{ for(let k=0;k<4;k++){ const y0=AH+.3+k*1.2,y1=y0+1.15,w=1.3-k*.1; bb(L,-w,w,y0,y1,o*3.4-.45,o*3.4+.45,c||shade([206,212,214],.1)); } bb(L,-.8,.8,AXY-DH-.8,AXY-DH+.8,o*3.4-.6,o*3.4+.6,c||[90,96,100]); });
  if(!burnt){ bb(Q,3.02,3.12,1.0,2.4,-.6,.6,[96,104,100]); [[-3.5,-1.5],[-3.5,1.5]].forEach(([x,z])=>bb(Q,x-.06,x,1.2,2.2,z-.5,z+.5,[90,96,100])); }
  add(merge(L),m.any,0,0,0,g); if(Q.length) add(merge(Q),m.any,0,0,0,g);
  if(!burnt){ const T=[]; bb(T,-3.46,3.06,AH-.55,AH-.25,-3.18,3.18,[255,255,255]); add(merge(T.map(e=>e[0])),m.team,0,0,0,g); } }

// the dish: paraboloid of lapped panels over a dark backing, pale back skin, radial ribs, hub and counterweight,
// quadripod feed legs and subreflector. Built along local +X, then tipped up (el) and turned (yaw).
function dish(H,{at=null,yaw=YAW,el=EL,roll=0,panels=1,feed=1,burnt=0,hole=0,flat=0,keep=null}={}){ const {group,add,merge,bb,bg,shade,pick,m,THREE}=H;
  const pos=at||[DX,AXY,DZ], g=group(...pos); g.name='dish'; g.rotation.set(0,yaw,0); const e=group(0,0,0,g); e.rotation.set(roll,0,el); if(flat===2) e.scale.set(.45,1,1);
  const X=r=>VX+r*r/(4*FOC), P=(r,t)=>[X(r),Math.cos(t)*r,Math.sin(t)*r], rings=[1.2,2.6,4.0,5.4,6.8,8.1,R], F=[],B=[],K=[], cols=burnt?[[120,118,114],[96,94,90],[140,136,130],[80,78,74]]:DISH;
  for(let j=0;j<rings.length-1;j++){ const n=8+j*6, r0=rings[j], r1=rings[j+1]; for(let i=0;i<n;i++){ const t0=i/n*Math.PI*2+(j%2)*Math.PI/n, t1=(i+1)/n*Math.PI*2+(j%2)*Math.PI/n, C=[P(r0,t0),P(r1,t0),P(r1,t1),P(r0,t1)];
    plate4(THREE,B,C,[1,0,0],-.06,burnt?[30,28,26]:[64,70,74],0);
    plate4(THREE,K,C,[-1,0,0],.22,shade(pick(burnt?[[70,68,64],[60,58,56]]:DISHB),.1),0);
    if(keep&&!keep(j,i/n)) continue; if(panels<1&&((i*7+j*13)%100)/100>=panels) continue; if(hole&&j>=3&&i/n>.55&&i/n<.8) continue; plate4(THREE,F,C,[1,0,0],.07+H.R()*.03,shade(pick(cols),.06),.035); } }
  add(merge(B),m.any,0,0,0,e); add(merge(K),m.any,0,0,0,e); if(F.length) add(merge(F),m.any,0,0,0,e);
  // back structure: hub, radial ribs, ring girder, counterweight boom
  const L=[], st=burnt?[62,60,58]:[120,128,132]; L.push([H.at(new THREE.CylinderGeometry(1.6,2.0,2.6,12),VX-1.2,0,0,0,0,Math.PI/2),burnt?[70,68,64]:[196,202,204]]);
  for(let i=0;i<12;i++){ const t=i/12*Math.PI*2, a=P(1.6,t), b=P(R*.98,t); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-.35,b[1],b[2]],.14,.14,4),st],[bg([VX-1.6,Math.cos(t)*.8,Math.sin(t)*.8],[b[0]-.3,b[1],b[2]],.1,.1,4),st]); }
  for(let i=0;i<24;i++){ const t0=i/24*Math.PI*2,t1=(i+1)/24*Math.PI*2,a=P(R*.62,t0),b=P(R*.62,t1); L.push([bg([a[0]-.35,a[1],a[2]],[b[0]-.35,b[1],b[2]],.12,.12,4),st]); }
  if(!flat&&!burnt){ bb(L,-1.4,VX-2.4,-1.0,1.0,-3.0,3.0,burnt?[70,68,64]:[196,202,204]); bb(L,-4.6,-1.4,-3.6,-1.6,-1.2,1.2,burnt?[60,58,54]:[110,118,120]); L.push([bg([-1.6,-.6,0],[-3.6,-2.6,0],.3,.3,6),st]); [-1,1].forEach(o=>L.push([H.at(new THREE.CylinderGeometry(.55,.55,.9,12),0,0,o*2.8,Math.PI/2,0,0),burnt?[60,58,54]:[90,96,100]])); }
  // rim edge
  for(let i=0;i<36;i++){ const t0=i/36*Math.PI*2,t1=(i+1)/36*Math.PI*2; if(hole&&i/36>.55&&i/36<.8) continue; L.push([bg(P(R+.05,t0),P(R+.05,t1),.12,.12,4),burnt?[90,88,84]:[236,238,236]]); }
  // quadripod and subreflector at the focus
  if(feed){ const f=[VX+FOC*.92,0,0]; [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(t=>{ const a=P(R*.72,t); for(let k=0;k<6;k++){ const w=u=>a.map((v,c)=>v+(f[c]-v)*u); L.push([bg(w(k/6),w((k+1)/6),.17-.008*k,.165-.008*k,6),k%2?[232,234,230]:[182,48,36]]); } }); L.push([H.at(new THREE.CylinderGeometry(.9,.2,.6,14),f[0]+.2,0,0,0,0,-Math.PI/2),[236,238,236]],[H.at(new THREE.CylinderGeometry(.5,.5,1.6,10),VX+.9,0,0,0,0,-Math.PI/2),[196,202,204]]); add(new THREE.SphereGeometry(.18,8,6),m.lamp,f[0]+.55,0,0,e); }
  add(merge(L),m.any,0,0,0,e); return g; }

// operations block: two storeys, panelled walls with ribbon windows, entrance canopy, roof plant, small satcom dish
function ops(H,{open=0,burnt=0}={}){ const C=CN(H), RD=C.RED[0], {m,bx,bb,mesh,shade,pick,face,glaze,unit,posts,bg,scaffold,dishAt}=H, FX=face('x',OX1), FZ=face('z',OZ1), BX=flip(face('x',OX0)), BZ=flip(face('z',OZ0)), rib=[[1.9,3.4],[5.4,6.9]], FL=4.2, TP=OE-.35, dz=OZ0+3.6, broken=(F,a,b,h)=>H.broken(F,a,b,h,{t:.4,cols:BREND});
  if(burnt){ bx(OX0+.3,OX1-.3,0,.5,OZ0+.3,OZ1-.3,m.rub); broken(FX,OZ0,OZ1,s=>OE-1.6-Math.abs(s-6)*.5); broken(FZ,OX0,OX1,s=>OE-3+Math.sin(s*.8)*1.2); broken(BX,OZ0,OZ1,s=>OE-1.6); broken(BZ,OX0,OX1,s=>OE-1.8-(s>-8?1.4:0));
    const L=[]; [OZ0+3.4,OZ0+7.4].forEach(z=>bb(L,OX0+.4,OX1-.4,OE/2-.3,OE/2,z-.3,z+.3,[70,66,62])); bb(L,OX0+.4,OX0+5,OE/2-.3,OE/2,OZ0+.4,OZ1-.4,[84,80,76]); mesh(L); C.brokenroof({...OPS(C),y:6.7,sag:.9,keep:.5,drop:6.7}); H.trim(FZ,OX0+.6,OX0+4.6,OE-4.6,.3); return; }
  bx(OX0,OX1,0,OE,OZ0,OZ1,m.slab);
  // red frame round a window band
  const band=(F,a,b,y0,y1,n)=>{ const L=[]; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.42,shade(RD,.12)); F.bb(L,a-.2,b+.2,y1,y1+.22,0,.48,shade(RD,.12)); F.bb(L,a-.2,b+.2,y0-.24,y0,0,.58,ST); mesh(L); };
  const walls=(F,a,b,holes)=>{ C.wall(F,a+.1,b-.1,.05,.8,'base',{holes}); C.wall(F,a+.1,b-.1,.8,FL-.18,'greybrick',{holes}); C.wall(F,a+.1,b-.1,FL+.18,TP,'cream',{tw:1.7,th:1.2,holes}); const L=[]; F.bb(L,a,b,FL-.18,FL+.18,0,.42,ST); [a+.3,b-.3].forEach(s=>F.bb(L,s-.28,s+.28,0,TP,0,.46,shade(RD,.12))); mesh(L); };
  const xr=[[dz+2.1,OZ1-3.0,...rib[0]],[OZ0+.9,OZ1-3.0,...rib[1]]], zr=rib.map(r=>[OX0+.9,OX1-.9,...r]), wide=([a,b,c,d])=>[a-.1,b+.1,c-.2,d+.2];
  walls(FX,OZ0,OZ1,[...xr.map(wide),[dz-1.4,dz+1.4,0,3.2]]); xr.forEach(([a,b,c,d],k)=>{ const n=k?6:3; glaze(FX,a,b,c,d,n,1,{warm:.22,fr:0}); band(FX,a,b,c,d,n); });
  if(!open){ walls(FZ,OX0,OX1,zr.map(wide)); zr.forEach(([a,b,c,d])=>{ glaze(FZ,a,b,c,d,8,1,{warm:.22,fr:0}); band(FZ,a,b,c,d,8); }); }
  else { FZ.bx(OX0+.1,OX1-.1,.05,OE-.4,-.1,.05,m.black); posts(FZ,[OX0+.4,OX0+4.2,OX0+8,OX1-.4],0,OE-.4,.26,.36); C.wall(FZ,OX0+.1,OX1-.1,.05,1.6,'greybrick'); scaffold(FZ,OX0+.4,OX1-.4,OE-2.2); }
  [[BX,OZ0,OZ1],[BZ,OX0,OX1]].forEach(([F,a,b])=>walls(F,a,b,[]));
  // entrance: red doors under a tiled porch on red columns; name board at the near corner
  C.reddoors(FX,dz,2.0,2.75);
  if(open){ C.roofframe({...OPS(C),part:sd=>sd===1||sd===3}); return; }
  C.pent(FX,dz-2.1,dz+2.1,3.45,2.1,{cols:C.GREEN_TILE,h:1.0,tw:.7,th:.7,band:1}); C.pillars([[OX1+1.65,dz-1.65],[OX1+1.65,dz+1.65]],0,3.5,.22);
  C.vsign(FX,OZ1-1.75,7.0,'雷达站',{size:1.55,d:.56});
  const y=C.tileroof(OPS(C)).top;
  // plant, solar water heaters and the small satcom dish on the flat deck
  { const L=[],n=5,k=5,x0=OX0+1.3,x1=OX1-1.3,z0=OZ0+1.3,z1=OZ1-1.3; for(let i=0;i<n;i++) for(let j=0;j<k;j++) bb(L,x0+i*(x1-x0)/n+.05,x0+(i+1)*(x1-x0)/n-.05,y-.05,y+.08,z0+j*(z1-z0)/k+.05,z0+(j+1)*(z1-z0)/k-.05,shade([132,132,128],.18)); mesh(L); }
  unit(OX0+3.0,y,OZ0+3.0,2.4,1.2,2.6,2); C.solarheater(OX0+3.2,y,OZ1-3.5,{n:2,w:1.8}); C.solarheater(OX0+5.6,y,OZ1-3.5,{n:2,w:1.8});
  { const L=[]; bb(L,OX1-4.2,OX1-2.4,y,y+.5,OZ1-4.4,OZ1-2.6,[150,154,156]); L.push([bg([OX1-3.3,y+.5,OZ1-3.5],[OX1-3.3,y+2.0,OZ1-3.5],.14,.14,8),[150,154,156]]); mesh(L); dishAt(OX1-3.3,y+2.0,OZ1-3.5,1.5,Math.PI/4,.8); }
  { const L=[],Q=[]; [OZ1-3.6].forEach(s=>{ FX.bb(L,s-.4,s+.4,FL,FL+.3,0,.95,DK); FX.bb(Q,s-.32,s+.32,FL-.12,FL,.12,.88,LT); }); [OZ0+.85,OZ1-.85].forEach(s=>H.pipe(L,[[OX1+.3,TP-.1,s],[OX1+.3,.2,s]],.1,W)); mesh(L); mesh(Q,m.sign); } }

// enclosed cable bridge from the ops block to the drum door level
function bridge(H){ const C=CN(H), RD=C.RED[0], {bx,bb,mesh,shade,pick,m}=H, L=[], G=[], y0=5.0, y1=6.6, z0=-.6, z1=1.6, xe=DX-DR+.2; bb(L,OX1-.1,xe,y0-.1,y0+.3,z0-.1,z1+.1,shade(RD,.1)); bx(OX1,xe,y0+.3,y1,z0+.1,z1-.1,m.black);
  for(let i=0;i<3;i++) [[z1-.1,z1+.02],[z0-.02,z0+.1]].forEach(([a,b])=>{ bb(L,OX1+i+.05,OX1+i+.95,y0+.3,y0+.75,a,b,shade(pick(C.RENDER),.12)); bb(G,OX1+i+.1,OX1+i+.9,y0+.8,y1-.1,a,b,shade(pick(H.GLASS),.3)); });
  for(let i=0;i<=3;i++) [z0,z1].forEach(z=>bb(L,OX1+i-.07,OX1+i+.07,y0+.2,y1,z-.08,z+.08,shade(RD,.12)));
  [z0+.45,z1-.45].forEach(z=>bb(L,OX1+1.5,OX1+1.8,0,y0,z-.15,z+.15,shade(RD,.12))); mesh(L); mesh(G,m.pane); C.tileroof(BRG(C)); }

// generator shed: low panelled hall, louvres, two exhaust stacks, fuel tank
function genshed(H,{burnt=0}={}){ const CK=CN(H), {m,bx,bb,mesh,shade,pick,face,skin,trim,shutter,broken,stack,CONC,BURNT}=H, FX=face('x',GX1), FZ=face('z',GZ1);
  if(burnt){ bx(GX0,GX1,0,.4,GZ0,GZ1,m.rub); broken(FX,GZ0,GZ1,s=>GE-1.5,{t:.3,cols:BREND}); broken(FZ,GX0,GX1,s=>GE-2+Math.sin(s)*1,{t:.3,cols:BREND}); broken(flip(face('x',GX0)),GZ0,GZ1,s=>GE-.5,{t:.3,cols:BREND}); broken(flip(face('z',GZ0)),GX0,GX1,s=>GE-.5,{t:.3,cols:BREND}); return; }
  bx(GX0,GX1,0,GE,GZ0,GZ1,m.slab); CK.wall(FX,GZ0+.1,GZ1-.1,.05,GE-.05,'greybrick',{holes:[[GZ0+1.4,GZ0+4.8,0,3.6]]}); CK.wall(flip(face('x',GX0)),GZ0+.1,GZ1-.1,.05,GE-.05,'greybrick'); CK.wall(flip(face('z',GZ0)),GX0+.1,GX1-.1,.05,GE-.05,'greybrick'); CK.wall(FZ,GX0+.1,GX1-.1,.05,GE-.05,'greybrick',{holes:[[GX0+1.2,GX1-1.2,2.4,3.6]]});
  shutter(FX,GZ0+1.4,GZ0+4.8,.1,3.6,[132,44,34]); { const L=[]; for(let i=0;i<8;i++) FZ.bb(L,GX0+1.2,GX1-1.2,2.45+i*.14,2.53+i*.14,.05,.25,[70,76,80]); mesh(L); }
  const y=H.flat(GX0,GX1,GZ0,GZ1,GE,{p:.6,o:.25}); trim(FX,GZ0,GZ1,GE-.4,.45); trim(FZ,GX0,GX1,GE-.4,.45);
  stack(GX0+2.4,GZ0+2.2,GE+5.4,.45,{y0:GE,band:0}); stack(GX0+4.0,GZ0+2.2,GE+4.8,.45,{y0:GE,band:0}); H.unit(GX1-2.4,y,GZ1-2.0,1.8,.9,1.8,1);
  H.silo(GX1+1.6,GZ0+1.8,1.2,3.2,{q:[176,178,172],dome:0,rows:2,n:12}); }

// transformer pad feeding the drive motors: two transformers with fins and bushings, a switch cabinet, cable trench
function power(H){ const {bb,mesh,shade,bg,THREE,at,hazard,face}=H, L=[], x0=7.4, x1=12.6, z0=3.0, z1=7.8; bb(L,x0,x1,0,.4,z0,z1,[170,168,162]);
  [[x0+1.6,z0+1.6],[x0+1.6,z1-1.6]].forEach(([x,z])=>{ bb(L,x-1.1,x+1.1,.4,2.6,z-.9,z+.9,[118,128,122]); for(let i=0;i<7;i++) bb(L,x+1.1,x+1.4,.7,2.3,z-.8+i*.27,z-.7+i*.27,[104,114,108]); for(let i=0;i<7;i++) bb(L,x-1.0+i*.3,x-.9+i*.3,.7,2.3,z+.9,z+1.2,[104,114,108]); bb(L,x-1.2,x+1.2,2.6,2.8,z-1.0,z+1.0,[96,104,100]); [-.6,0,.6].forEach(o=>{ L.push([at(new THREE.CylinderGeometry(.13,.18,1.0,8),x+o,3.3,z),[226,224,214]]); for(let k=0;k<3;k++) L.push([at(new THREE.CylinderGeometry(.22,.22,.08,8),x+o,2.95+k*.25,z),[214,212,202]]); }); });
  bb(L,x1-1.6,x1-.4,.4,2.4,z0+3.2-1.1,z0+3.2+1.1,[196,202,204]); bb(L,x1-.42,x1-.36,.8,2.1,z0+2.4,z0+4.0,[150,156,160]); bb(L,x0-.1,x0+.7,0,.12,z0+2,DZ+DR*.6,[60,64,66]);
  for(let i=0;i<9;i++) bb(L,x0+i*(x1-x0)/9+.05,x0+(i+1)*(x1-x0)/9-.05,.4,.48,z1-.2,z1,i%2?[26,24,20]:[226,168,36]); mesh(L); }
// guyed lattice mast with a team band, aerials and a beacon
function mast(H,x,z,h,i,short=0,burnt=0){ const {bb,mesh,lattice,bg,add,m,THREE}=H, L=[]; bb(L,x-1,x+1,0,.5,z-1,z+1,[176,174,168]); { const k=Math.round(h/3); for(let e=0;e<k;e++) lattice(L,[x,.5+(h-.5)*e/k,z],[x,.5+(h-.5)*(e+1)/k,z],[1,0,0],[0,0,1],.5,burnt?[118,62,52]:e%2?[224,224,216]:[186,54,40],.09); }
  if(!short&&!burnt){ [[2.4,2.4],[-2.4,2.4],[2.4,-2.4],[-2.4,-2.4]].forEach(([a,b])=>{ if(Math.abs(x+a*1.6)>16||Math.abs(z+b*1.6)>14.6) return; L.push([bg([x,h*.7,z],[x+a*1.6,.1,z+b*1.6],.03,.03,3),[60,60,60]]); bb(L,x+a*1.6-.2,x+a*1.6+.2,0,.25,z+b*1.6-.2,z+b*1.6+.2,[150,148,142]); });
    [h*.55,h*.8].forEach((y,k)=>{ bb(L,x-.15,x+.15,y,y+2.2,z+.6,z+.9,[230,232,230]); bb(L,x+.6,x+.9,y+.4,y+2.0,z-.15,z+.15,[230,232,230]); }); L.push([bg([x,h,z],[x,h+2.4,z],.08,.04,4),[60,66,70]]); }
  mesh(L); if(!short&&!burnt){ add(new THREE.BoxGeometry(1.25,1.2,1.25),m.team,x,h-2.2,z); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,h+2.5,z); } }
}
