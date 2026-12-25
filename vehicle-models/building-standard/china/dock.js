// Chinese fishing dock (cn-dock), 4 × 4 tiles: the same plan as `dock`. Kept: the stepped quay and the pier on piles with the trawler between
// them, the cold store with its loading doors and fish sign, the tall flake-ice tower with its boom over the boat, the ice plant, the two
// slewing jib cranes (same named parts and motion), the fish shelter and the banded pier light.
// Chinese: white rendered walls on grey brick under charcoal tiled eaves with upturned corners, the way a harbour town on the Yangtze is
// built; the ice tower ends in a second eave and a small tiled house and carries 渔港 (fishing harbour), roof characters 水产 (seafood),
// a red-columned pavilion shelters the landings, red cranes, warm stone quay, a red squid boat with rows of fishing lamps.
{
// ---------- shared by every state (metres) ----------
const QY=2.6;                                               // quay and pier deck height
const BQ=[-18.5,18.5,-18.5,-8.4];                           // back quay: x0,x1,z0,z1
const LQ=[-18.5,-3.0,-8.4,14.6];                            // left quay arm along the berth
const PX0=10.0, PX1=17.4, PZ0=-8.4, PZ1=17.8;               // pier on piles
const CX0=-17.6, CX1=-7.4, CZ0=-17.6, CZ1=8.6, CE=QY+11;    // cold store on the quay
const TX0=1.4, TX1=6.8, TZ0=-17.8, TZ1=-12.4, TE=25.5;      // flake-ice tower
const BX=4.8, BZ=4.6, BL=12.4;                              // trawler: centre x, centre z, half length (bow toward +Z)

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TS=22.8, HT=26.7;                                      // ice tower: shaft top under its eave, eave of the little house on top
const STONE=[[190,180,158],[180,170,148],[200,190,168],[172,162,141]], WHITE=[[226,230,230],[216,221,222],[232,235,234],[220,224,224]], HULLG=[[142,48,38],[130,42,34],[152,56,44]], ORANGE=[[222,112,40],[210,102,34],[230,124,48]], PRIM=[[168,86,54],[156,78,50]];
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}; return {
  cold:{x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CE-.6,h:1.5,run:1.5,over:.9,lift:1.0,flare:.15,kind:'skirt',tw:1.0,th:1.0,...g},
  tier:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TS,h:1.3,run:.8,over:1.0,lift:.9,flare:.12,kind:'skirt',tw:.9,th:.9,rs:.85,...g},
  top:{x0:TX0+.8,x1:TX1-.8,z0:TZ0+.8,z1:TZ1-.8,y:HT,h:2.2,over:1.0,lift:.9,flare:.12,kind:'hip',tw:.85,th:.85,rs:.8,band:0,...g},
  plant:{x0:TX1,x1:17.6,z0:-17.8,z1:-10.0,y:QY+7.4,h:1.2,run:1.3,over:.85,lift:.8,flare:.12,kind:'skirt',tw:.95,th:.95,rs:.85,...g},
  pav:{x0:12.8,x1:16.6,z0:2.0,z1:9.4,y:QY+4.1,h:1.9,over:.95,lift:.8,flare:.12,kind:'hipgable',tw:.8,th:.8,...g},
  lamp:{x0:14.8,x1:16.0,z0:15.3,z1:16.5,y:QY+11.6,h:.9,over:.5,lift:.35,flare:.06,kind:'hip',tw:.5,th:.5,rs:.5,band:0,rafters:0,...g} }; };
// red frame round a window band, with a pale sill
const redband=(H,C,F,a,b,y0,y1,n)=>{ const L=[],s=H.shade; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,s([238,228,204],.1)); H.mesh(L); };
// roof tiles on pallets and red columns, waiting on site at height y
const tilepack=(H,C,cols,P,y=0)=>{ const L=[]; P.forEach(([x,z])=>{ H.bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) H.bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,H.shade(H.pick(cols),.25)); }); H.mesh(L); };
const redposts=(H,C,x,z,y=0,l=6)=>{ const L=[]; for(let i=0;i<4;i++) L.push([H.at(H.cy(.32,.32,l,10),x,y+.32+(i>>1)*.6,z+(i%2)*.68,0,0,Math.PI/2),H.shade(C.RED[0],.15)]); H.mesh(L); };
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
const flipF=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- ice plant hall beside the tower: compressors inside, louvres, condensers on the roof ----------
const IX0=TX1, IX1=17.6, IZ0=-17.8, IZ1=-10.0, IE=QY+7.6;
function icePlant(H,{done=1,walls=1}={}){ const C=CN(H), RF=roofs(C), wp={tw:1.5,th:1.3,cols:CN(H).RENDER,mt:H.m.any}, skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...wp,...o}), {m,block,face,glaze,mesh,bb,shade,unit,shutter,hazard,pipe}=H, FX=face('x',IX1), FZ=face('z',IZ1), W=[214,220,222], DK=[52,60,66];
  block(IX0,IX1,IZ0,IZ1,QY,IE,m.clad); if(!walls) return;
  skin(FX,IZ0+.1,IZ1-.1,QY,IE-.1,{holes:[[IZ0+.7,IZ0+5.5,QY,QY+5.2],[IZ0+5.8,IZ1-.8,QY+3.8,QY+5.6]]}); C.wall(FX,IZ0+.1,IZ1-.1,QY,QY+1.5,'greybrick',{holes:[[IZ0+.7,IZ0+5.5,QY,QY+5.2]]}); skin(FZ,IX0+.1,IX1-.1,QY,IE-.1,{holes:[[IX0+1,IX1-4.6,QY+3.6,QY+5.4],[IX1-4,IX1-1.2,QY,QY+2.8]]}); C.wall(FZ,IX0+.1,IX1-.1,QY,QY+1.5,'greybrick',{holes:[[IX1-4,IX1-1.2,QY,QY+2.8]]}); skin(flipF(face('z',IZ0)),IX0+.1,IX1-.1,QY,IE-.1,{});
  shutter(FX,IZ0+1.4,IZ0+4.8,QY+.1,QY+4.2,[150,62,50]); hazard(FX,IZ0+.8,IZ0+1.4,QY,QY+4.3,0,.5,1); hazard(FX,IZ0+4.8,IZ0+5.4,QY,QY+4.3,0,.5,1);
  { const L=[]; for(let i=0;i<5;i++){ FX.bb(L,IZ0+5.8,IZ1-.8,QY+3.9+i*.34,QY+4.08+i*.34,0,.3,[150,158,160]); } mesh(L); C.reddoors(FZ,IX1-2.6,1.7,2.5,{y0:QY}); C.pent(FZ,IX1-4.3,IX1-.9,QY+3.0,1.1,{h:.6,cols:C.GREY_TILE,tw:.75,th:.75}); C.pent(FX,IZ0+.5,IZ0+5.7,QY+4.9,1.0,{h:.6,cols:C.GREY_TILE,tw:.75,th:.75}); }
  glaze(FZ,IX0+1.1,IX1-4.7,QY+3.7,QY+5.3,5,1,{warm:.3,fr:0}); redband(H,C,FZ,IX0+1.1,IX1-4.7,QY+3.7,QY+5.3,5);
  { const R=[]; [IZ0+.3,IZ1-.3].forEach(s=>FX.bb(R,s-.24,s+.24,QY,IE-.7,0,.4,shade(C.RED[0],.1))); [IX0+.3,IX1-.3].forEach(s=>FZ.bb(R,s-.24,s+.24,QY,IE-.7,0,.4,shade(C.RED[0],.1))); mesh(R); } const y=C.tileroof(RF.plant).top;
  if(done){ unit(IX0+3.2,y,IZ0+3.9,2.6,1.5,4.2,2); unit(IX0+6.6,y,IZ0+3.9,2.6,1.5,4.2,2); } }

// a burnt heap sitting on a raised floor at y0
function heap(H,x0,x1,z0,z1,y0,h,n,{ember=.05}={}){ const {mesh,shade,pick,at,GEO,R,J,BURNT,m}=H,L=[],Q=[]; for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+.6+(x1-x0-1.2)*u,z=z0+.6+(z1-z0-1.2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=y0+.1+h*f*(.25+R()*.75),k=R(); L.push([at(k<.55?GEO(.7+R()*1.5,.18+R()*.3,.5+R()*1.1):k<.8?GEO(.4+R()*.8,.3+R()*.6,.4+R()*.8):GEO(1.6+R()*2.2,.2,.2),x,y,z,J(.8),R()*3,J(.8)),k<.8?shade(pick([...BURNT,[200,200,196],[150,146,140]]),.35):shade([112,70,50],.4)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); if(Q.length) mesh(Q,m.sign); }

// soot patches on a raised deck at height y
function sootAt(H,x0,x1,z0,z1,y,n=40){ const {mesh,at,cy,R,shade}=H,L=[]; for(let i=0;i<n;i++){ const r=.8+R()*1.6; L.push([at(cy(r,r,.05,7),x0+r+(x1-x0-2*r)*R(),y+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([42,38,32],.4)]); } mesh(L); }

// ---------- quay: solid concrete with a stepped edge to the berth ----------
function quay(H,{h=1,steps=1,burnt=0,caps=1}={}){ const {m,block,face,skin,CONC,BURNT,mesh,bb,shade,pick,c8,bg,YEL}=H, cols=burnt?BURNT:STONE, panels={tw:2.3,th:1.5,cols,mt:m.any}, y=Math.max(.6,QY*h), L=[];
  block(BQ[0],BQ[1],BQ[2],BQ[3],0,y,m.slab); block(LQ[0],LQ[1],LQ[2],LQ[3],0,y,m.slab);
  // deck: concrete bays
  const deck=(x0,x1,z0,z1)=>{ for(let x=x0;x<x1-.1;x+=2.3) for(let z=z0;z<z1-.1;z+=2.3) bb(L,x+.05,Math.min(x1,x+2.3)-.05,y,y+.08,z+.05,Math.min(z1,z+2.3)-.05,shade(pick(cols),.12)); };
  if(caps){ deck(BQ[0],BQ[1],BQ[2],BQ[3]); deck(LQ[0],LQ[1],LQ[2],LQ[3]); }
  // stepped edges: two steps down to the "water" along the berth faces
  if(steps){ const st=(F,s0,s1,ax)=>{ [[.0,.9,y*.62],[.9,1.8,y*.3]].forEach(([d0,d1,hh])=>{ F.bb(L,s0,s1,0,hh,d0,d1,shade(pick(cols),.1)); }); };
    st(face('z',BQ[3]),LQ[1],PX0,'z'); st(face('x',LQ[1]),BQ[3],LQ[3],'x'); st(face('z',LQ[3]),LQ[0],LQ[1],'z'); }
  if(L.length) mesh(L);
  skin(face('z',BQ[3]),LQ[1]+.1,BQ[1]-.1,.05,y,panels); skin(face('x',BQ[1]),BQ[2]+.1,BQ[3]-.1,.05,y,panels); skin(face('x',LQ[1]),LQ[2]+.1,LQ[3]-.1,.05,y,panels); skin(face('z',LQ[3]),LQ[0]+.1,LQ[1]-.1,.05,y,panels);
  skin(flipF(face('x',BQ[0])),BQ[2]+.1,LQ[3]-.1,.05,y,panels); skin(flipF(face('z',BQ[2])),BQ[0]+.1,BQ[1]-.1,.05,y,panels);
  if(caps&&!burnt){ const B=[]; // bollards, ladders and fenders along the berth
    [[LQ[1]-.6,-5],[LQ[1]-.6,3],[LQ[1]-.6,11],[1,BQ[3]-.6],[7.6,BQ[3]-.6]].forEach(([x,z])=>{ c8(B,x,y,z,.32,.6,[36,40,42]); c8(B,x,y+.55,z,.44,.14,[36,40,42]); });
    [-1,6.6].forEach(z=>{ for(let i=0;i<5;i++) bb(B,LQ[1]+.05,LQ[1]+.2,.3+i*.5,.38+i*.5,z-.35,z+.35,[200,204,204]); [-.4,.4].forEach(o=>bb(B,LQ[1]+.05,LQ[1]+.2,.2,y+.9,z+o-.05,z+o+.05,YEL)); });
    for(let z=-6.4;z<LQ[3]-1;z+=4.2) bb(B,LQ[1],LQ[1]+.55,y*.35,y-.15,z-.5,z+.5,[34,34,34]);
    [.6,1.1].forEach(hh=>B.push([bg([LQ[0]+.4,y+hh,LQ[3]-.3],[LQ[1]-.3,y+hh,LQ[3]-.3],.05,.05,4),YEL])); for(let x=LQ[0]+.4;x<LQ[1];x+=2.4) B.push([bg([x,y,LQ[3]-.3],[x,y+1.1,LQ[3]-.3],.05,.05,4),YEL]);
    mesh(B); } }

// ---------- pier: concrete piles, cross caps, edge beam, deck, fenders and ladders ----------
function pier(H,{deckTo=PZ1,piles=PZ1,deck=1,fit=1,burnt=0,tilt=0}={}){ const {m,mesh,bb,bg,shade,pick,c8,CONC,BURNT,YEL,face,skin,at,GEO}=H, cols=burnt?BURNT:STONE, L=[], P=[], XS=[PX0+.7,(PX0+PX1)/2,PX1-.7];
  for(let z=PZ0+1.2;z<=piles;z+=3.2){ XS.forEach(x=>c8(P,x,0,z,.42,QY-.55,shade([170,168,162],.1),10)); bb(P,PX0+.1,PX1-.1,QY-.95,QY-.45,z-.5,z+.5,shade(pick(cols),.1)); }
  // steel bracing between the pile rows, under the deck
  for(let z=PZ0+1.2;z<piles-3;z+=3.2) [PX0+.7,PX1-.7].forEach(x=>{ P.push([bg([x,.3,z],[x,QY-1,z+3.2],.07,.07,4),[90,96,100]],[bg([x,QY-1,z],[x,.3,z+3.2],.07,.07,4),[90,96,100]]); });
  mesh(P);
  if(deck){ const z1=deckTo; bb(L,PX0,PX1,QY-.45,QY-.05,PZ0,z1,[150,150,146]); for(let x=PX0;x<PX1-.1;x+=2.45) for(let z=PZ0;z<z1-.1;z+=2.3) bb(L,x+.05,Math.min(PX1,x+2.45)-.05,QY-.05,QY+.05,z+.05,Math.min(z1,z+2.3)-.05,shade(pick(cols),.12));
    // edge beams, both long sides and the end, in small cast sections
    [[PX0-.15,PX0+.25],[PX1-.25,PX1+.15]].forEach(([a,b])=>{ for(let z=PZ0;z<z1-.1;z+=2.3) bb(L,a,b,QY-.9,QY+.2,z+.03,Math.min(z1,z+2.3)-.03,shade(pick(cols),.1)); }); if(z1>=PZ1-.1) for(let x=PX0;x<PX1-.1;x+=2.45) bb(L,x+.03,Math.min(PX1,x+2.45)-.03,QY-.9,QY+.2,PZ1-.25,PZ1+.15,shade(pick(cols),.1)); }
  mesh(L);
  if(deck&&fit&&!burnt){ const F=[]; // fenders on the berth side, ladders, bollards, a kerb and rail on the open side
    for(let z=PZ0+2.4;z<deckTo-1;z+=4.0){ bb(F,PX0-.75,PX0-.15,.5,QY-.1,z-.45,z+.45,[30,30,30]); bb(F,PX0-.85,PX0-.7,.7,QY-.3,z-.55,z+.55,[44,44,44]); }
    [2.2,11.8].forEach(z=>{ [-.4,.4].forEach(o=>bb(F,PX0-.3,PX0-.18,.2,QY+.9,z+o-.05,z+o+.05,YEL)); for(let i=0;i<5;i++) bb(F,PX0-.3,PX0-.18,.3+i*.48,.38+i*.48,z-.4,z+.4,YEL); });
    for(let z=PZ0+1.2;z<deckTo;z+=6.4){ c8(F,PX0+.7,QY+.05,z,.3,.55,[36,40,42]); c8(F,PX0+.7,QY+.55,z,.42,.14,[36,40,42]); }
    bb(F,PX1-.45,PX1-.1,QY+.05,QY+.3,PZ0,deckTo,[214,214,206]); [.6,1.1].forEach(hh=>F.push([bg([PX1-.3,QY+hh,PZ0+.2],[PX1-.3,QY+hh,deckTo-.3],.05,.05,4),YEL],[bg([PX0+.3,QY+hh,deckTo-.3],[PX1-.3,QY+hh,deckTo-.3],.05,.05,4),YEL])); for(let z=PZ0+.2;z<deckTo;z+=2.2) F.push([bg([PX1-.3,QY,z],[PX1-.3,QY+1.1,z],.05,.05,4),YEL]); for(let x=PX0+.3;x<PX1;x+=2.2) F.push([bg([x,QY,deckTo-.3],[x,QY+1.1,deckTo-.3],.05,.05,4),YEL]);
    mesh(F); } }

// ---------- quayside jib crane: pedestal, slewing house, boom with a hook over the boat ----------
function jibCrane(H,x,z,yaw,{boom=1,load=1,tilt=0}={}){ const {mesh,bb,bg,shade,c8,group,add,merge,m,YEL,THREE}=H, g=group(x,QY,z); g.rotation.y=yaw; g.rotation.z=tilt; const L=[],Y=[176,56,42],DK=[52,56,58];
  L.push([new THREE.CylinderGeometry(.75,.9,4.4,14).translate(0,2.2,0),[214,218,218]],[new THREE.CylinderGeometry(1.1,1.1,.3,16).translate(0,.15,0),[150,150,146]],[new THREE.CylinderGeometry(1.0,1.0,.3,16).translate(0,4.5,0),DK]);
  L.push([new THREE.BoxGeometry(2.4,1.9,2.0).translate(.1,5.6,0),Y],[new THREE.BoxGeometry(.9,1.4,1.7).translate(-1.6,5.4,0),[70,74,76]],[new THREE.BoxGeometry(.08,.9,1.4).translate(1.33,5.9,0),[84,128,140]]);
  if(boom){ const a=[.6,5.4,0],b=[9.6,10.2,0]; [-.35,.35].forEach(o=>L.push([bg([a[0],a[1],o],[b[0],b[1],o*.4],.16,.12,4),Y])); for(let i=1;i<6;i++){ const t=i/6,p=a.map((v,k)=>v+(b[k]-v)*t); L.push([bg([p[0],p[1],-.3],[p[0],p[1],.3],.06,.06,4),Y],[bg([p[0],p[1],.3],[p[0]+1.4,p[1]+.75,-.3],.05,.05,4),Y]); }
    L.push([bg([-.4,6.6,0],[b[0],b[1],0],.04,.04,4),[40,40,40]],[bg([-1.2,5.0,0],[-.4,6.6,0],.12,.12,4),Y]);
    if(load){ L.push([bg([b[0],b[1],0],[b[0],5.6,0],.04,.04,4),[30,30,30]],[new THREE.BoxGeometry(.5,.6,.5).translate(b[0],5.4,0),Y]); // a stack of fish crates on the hook
      [[-.4,-.3],[.4,-.3],[-.4,.3],[.4,.3]].forEach(([dx,dz])=>L.push([bg([b[0],5.1,0],[b[0]+dx*1.6,4.1,dz*1.8],.03,.03,4),[30,30,30]])); for(let k=0;k<3;k++) for(let i=0;i<2;i++) for(let j=0;j<2;j++) L.push([new THREE.BoxGeometry(1.0,.38,.7).translate(b[0]-.5+i*1.04,3.9-k*.4,-.36+j*.74),k%2?[222,112,40]:[226,228,224]]); } }
  add(merge(L),m.any,0,0,0,g); return g; }

// ---------- the trawler: lofted hull cut at the waterline, shelter deck, wheelhouse, gantry, net drum ----------
// local frame in a group: x along the boat (bow +), y up, z across; the group turns it so the bow points to +Z
const BT={x0:-BL,x1:BL,D:4.2,B:4.3,rake:2.8,ub:.56,sheer:2.6};
function boatForm(o){ const xs=t=>o.x0-t*.3, xb=t=>o.x1-o.rake*Math.pow(1-t,1.3);
  const hb=(u,t)=>{ const w=sm(o.ub,1,u),plan=Math.pow(Math.max(0,Math.cos(w*Math.PI/2)),.75+.5*(1-t)),st=.86+.14*sm(0,.18,u),sec=.88+.12*t; return o.B*plan*st*sec*(1+.1*w*t); };
  const P=(u,t,s)=>[xs(t)+(xb(t)-xs(t))*u,t*o.D+o.sheer*t*Math.pow(sm(.35,1,u),1.4),s*hb(u,t)]; return {xs,xb,hb,P}; }
const BF=boatForm(BT), BTL=[0,.14,.48,.76,1];
function trawler(H,{state=1,burnt=0,sinkK=0,list=0}={}){ const {THREE,add,m,merge,shade,pick,bg,group,BURNT}=H, sink=BTL[sinkK]*BT.D, g=group(BX,-sink+Math.sin(Math.abs(list))*BT.B,BZ); g.rotation.order='YXZ'; g.rotation.set(list,-Math.PI/2,0); const {P}=BF, N=12, M=BTL.length-1, core=[], L=[], S=[];
  const G=(L,mt=m.any)=>add(merge(L),mt,0,0,0,g), BC=burnt?(()=>pick(BURNT)):null;
  for(const s of [-1,1]) for(let i=0;i<N;i++) for(let j=sinkK;j<M;j++) quad(core,P(i/N,BTL[j],s),P((i+1)/N,BTL[j],s),P((i+1)/N,BTL[j+1],s),P(i/N,BTL[j+1],s),[0,0,s]);
  for(let i=0;i<N;i++){ const b=BTL[sinkK]; quad(core,P(i/N,b,-1),P((i+1)/N,b,-1),P((i+1)/N,b,1),P(i/N,b,1),[0,-1,0]); quad(core,P(i/N,1,-1),P((i+1)/N,1,-1),P((i+1)/N,1,1),P(i/N,1,1),[0,1,0]); }
  for(let j=sinkK;j<M;j++) quad(core,P(0,BTL[j],-1),P(0,BTL[j],1),P(0,BTL[j+1],1),P(0,BTL[j+1],-1),[-1,0,0]);
  add(geo(THREE,core),burnt?m.rub:m.dark,0,0,0,g);
  const col=j=>BC?BC():j===0?[150,52,40]:pick(HULLG);
  for(const s of [-1,1]) for(let j=sinkK;j<M;j++){ const sh=j%2?.5:0; for(let i=-1;i<N;i++){ const u0=Math.max(0,(i+sh)/N),u1=Math.min(1,(i+1+sh)/N); if(u1-u0<.25/N) continue; plate4(THREE,L,[P(u0,BTL[j],s),P(u1,BTL[j],s),P(u1,BTL[j+1],s),P(u0,BTL[j+1],s)],[0,0,s],.08,shade(col(j),.14)); } }
  for(let j=sinkK;j<M;j++) for(let k=0;k<3;k++){ const a=P(0,BTL[j],-1),b=P(0,BTL[j],1),c=P(0,BTL[j+1],1),d=P(0,BTL[j+1],-1),lz=(A,B,f)=>A.map((v,i)=>v+(B[i]-v)*f); if(k===1&&j>=2) continue; plate4(THREE,L,[lz(a,b,k/3),lz(a,b,(k+1)/3),lz(d,c,(k+1)/3),lz(d,c,k/3)],[-1,0,0],.08,shade(col(j),.14)); }
  // deck planking in steel plates, white bulwark round the deck edge
  for(let i=0;i<N;i++) for(let k=0;k<3;k++){ const Q=(u,f)=>{ const p=P(u,1,1); return [p[0],p[1],f*p[2]*.94]; }, f0=-1+2*k/3,f1=-1+2*(k+1)/3; plate4(THREE,L,[Q(i/N,f0),Q((i+1)/N,f0),Q((i+1)/N,f1),Q(i/N,f1)],[0,1,0],.05,shade(burnt?pick(BURNT):[122,128,116],.12)); }
  if(sinkK<3) for(const s of [-1,1]) for(let i=0;i<N;i++){ const a=P(i/N,1,s),b=P((i+1)/N,1,s); plate4(THREE,L,[a,b,[b[0],b[1]+1.0,b[2]*.98],[a[0],a[1]+1.0,a[2]*.98]],[0,0,s],.06,shade(BC?BC():pick(HULLG),.1)); plate4(THREE,L,[[a[0],a[1]+.95,a[2]*.98],[b[0],b[1]+.95,b[2]*.98],[b[0],b[1]+1.15,b[2]*.98],[a[0],a[1]+1.15,a[2]*.98]],[0,1,0],.04,BC?BC():[236,238,236],.0); }
  G(L);
  if(state<1) return g;
  // superstructure: shelter deck forward, wheelhouse on top, mast and radar; all white plates with a dark window band
  const dk=x=>P((x-BT.x0)/(BT.x1-BT.x0),1,1)[1], W=[];
  const box=(x0,x1,y0,y1,hw,cols)=>{ S.push([new THREE.BoxGeometry(x1-x0-.1,y1-y0-.05,2*hw-.1).translate((x0+x1)/2,(y0+y1)/2,0),[90,96,100]]); for(let x=x0;x<x1-.1;x+=1.3) for(let y=y0;y<y1-.1;y+=1.4) [-1,1].forEach(s=>{ const a=Math.min(x1,x+1.3),b=Math.min(y1,y+1.4); S.push([new THREE.BoxGeometry(a-x-.08,b-y-.08,.12).translate((x+a)/2,(y+b)/2,s*hw),shade(BC?BC():pick(cols),.1)]); }); for(let z=-hw;z<hw-.1;z+=1.3) for(let y=y0;y<y1-.1;y+=1.4){ const a=Math.min(hw,z+1.3),b=Math.min(y1,y+1.4); S.push([new THREE.BoxGeometry(.12,b-y-.08,a-z-.08).translate(x1,(y+b)/2,(z+a)/2),shade(BC?BC():pick(cols),.1)],[new THREE.BoxGeometry(.12,b-y-.08,a-z-.08).translate(x0,(y+b)/2,(z+a)/2),shade(BC?BC():pick(cols),.1)]); } S.push([new THREE.BoxGeometry(x1-x0+.3,.18,2*hw+.3).translate((x0+x1)/2,y1+.09,0),[150,154,154]]); };
  const sy=dk(1.5); box(-.6,7.6,sy,sy+2.6,3.5,WHITE); const wy=sy+2.78; box(1.2,5.8,wy,wy+2.8,2.7,WHITE);
  if(!burnt){ W.push([new THREE.BoxGeometry(.14,1.0,5.0).translate(5.9,wy+1.75,0),[30,34,36]],[new THREE.BoxGeometry(4.2,1.0,.14).translate(3.5,wy+1.75,2.76),[30,34,36]],[new THREE.BoxGeometry(4.2,1.0,.14).translate(3.5,wy+1.75,-2.76),[30,34,36]]); for(let i=0;i<5;i++) W.push([new THREE.BoxGeometry(.06,.8,.82).translate(5.99,wy+1.75,-2+i*1.0),i===2?[196,160,92]:[84,128,140]]); for(let i=0;i<4;i++) W.push([new THREE.BoxGeometry(.8,.8,.06).translate(1.9+i*1.0,wy+1.75,2.84),i===1?[196,160,92]:[84,128,140]]); }
  // mast with radar, lights and a yard; whaleback over the bow
  const my=wy+2.98; S.push([bg([3.2,my,0],[3.2,my+5.4,0],.12,.09,6),[226,228,226]],[bg([3.2,my+3.6,-1.5],[3.2,my+3.6,1.5],.06,.06,4),[226,228,226]],[new THREE.BoxGeometry(.4,.4,.4).translate(4.2,my+.2,0),[60,62,64]]);
  { const rg=group(4.2,my+.5,0,g); rg.name='radar'; add(merge([[new THREE.BoxGeometry(2.6,.16,.3),[40,42,44]]]),m.any,0,0,0,rg); }   // radar scanner, its own group so it can turn
  if(!burnt) add(new THREE.SphereGeometry(.18,8,6),m.lamp,3.2,my+5.5,0,g);
  // squid lamps: two cables from the mast yard to the gantry with a row of glass bulbs under each
  if(!burnt) [-1,1].forEach(s=>{ const A=[3.2,my+3.6,s*1.5],B=[BT.x0+.4,dk(BT.x0+1)+6.2,s*1.85],Q=t=>[A[0]+(B[0]-A[0])*t,A[1]+(B[1]-A[1])*t-1.1*Math.sin(Math.PI*t),A[2]+(B[2]-A[2])*t]; for(let i=0;i<10;i++) S.push([bg(Q(i/10),Q((i+1)/10),.05,.05,4),[60,60,58]]); for(let i=1;i<12;i++){ const q=Q(i/12); S.push([new THREE.CylinderGeometry(.09,.09,.24,6).translate(q[0],q[1]-.14,q[2]),[70,74,74]]); W.push([new THREE.SphereGeometry(.2,8,6).scale(1,1.3,1).translate(q[0],q[1]-.46,q[2]),[250,240,206]]); } });
  // A-frame gantry over the stern, gallows, net drum with net and floats, winches, trawl doors on the quarters
  const ax=BT.x0+1.0,ay=dk(BT.x0+1); S.push([bg([ax,ay,-3.3],[ax-.6,ay+6.2,-1.6],.24,.2,6),BC?BC():ORANGE[0]],[bg([ax,ay,3.3],[ax-.6,ay+6.2,1.6],.24,.2,6),BC?BC():ORANGE[0]],[bg([ax-.6,ay+6.2,-1.9],[ax-.6,ay+6.2,1.9],.26,.26,6),BC?BC():ORANGE[1]],[new THREE.BoxGeometry(.6,.6,.6).translate(ax-.6,ay+5.7,0),[50,50,50]]);
  const nx=BT.x0+5.4,ny=dk(nx)+1.6; S.push([new THREE.CylinderGeometry(1.4,1.4,4.4,16).rotateX(Math.PI/2).translate(nx,ny,0),burnt?[50,46,42]:[52,82,58]],[new THREE.CylinderGeometry(1.7,1.7,.2,16).rotateX(Math.PI/2).translate(nx,ny,2.3),[90,96,100]],[new THREE.CylinderGeometry(1.7,1.7,.2,16).rotateX(Math.PI/2).translate(nx,ny,-2.3),[90,96,100]]);
  [-2.3,2.3].forEach(o=>S.push([new THREE.BoxGeometry(1.0,1.8,.3).translate(nx,ny-.9,o+(o>0?.3:-.3)),[90,96,100]]));
  if(!burnt) for(let i=0;i<9;i++){ const a=i*.7; S.push([new THREE.SphereGeometry(.16,6,4).translate(nx+Math.cos(a)*1.45,ny+Math.sin(a)*1.45,-1.8+i*.45),ORANGE[0]]); }
  [-1,1].forEach(s=>{ S.push([new THREE.BoxGeometry(1.4,1.1,1.0).translate(-.9,dk(-1)+.55,s*2.2),[96,102,106]],[new THREE.CylinderGeometry(.5,.5,1.0,12).rotateX(Math.PI/2).translate(-.9,dk(-1)+.9,s*2.2),[160,166,168]]);
    S.push([new THREE.BoxGeometry(2.2,1.6,.25).translate(BT.x0+2.6,dk(BT.x0+2.6)+.4,s*(BT.B+.3)),burnt?[60,56,52]:[100,108,112]]); });
  // fish hold hatch, stern ramp slot
  S.push([new THREE.BoxGeometry(2.4,.4,2.4).translate(-4.4,dk(-4.4)+.2,0),[96,102,106]],[new THREE.BoxGeometry(2.6,.12,2.6).translate(-4.4,dk(-4.4)+.42,0),[150,92,70]]);
  G(S); if(W.length) G(W,m.sign); return g; }

// ---------- cold store: insulated white panels, roof condensers, dock doors to the quay ----------
function coldStore(H,{walls=1,roof=1,doors=1,done=1}={}){ const C=CN(H), RF=roofs(C), RD=C.RED[0], {m,block,face,skin,glaze,mesh,bb,shade,pick,unit,pipe,hazard}=H, FX=face('x',CX1), FZ=face('z',CZ1), W=[214,220,222], DK=[52,60,66], LT=[255,226,160], wp={tw:1.5,th:1.3,cols:CN(H).RENDER,mt:H.m.any};
  block(CX0,CX1,CZ0,CZ1,QY,CE-.6,m.slab);
  const doorsZ=[-13.2,-7.6,-2.0], dh=[QY,QY+4.4], ho=doorsZ.map(z=>[z-1.6,z+1.6,0,dh[1]+.2]);
  if(walls){ const hx=[...ho,[2.2,7.8,QY+5.0,QY+8.0]], hz=[[CX0+1.2,CX1-1.2,QY+5.6,QY+8.0],[-11.6,-9.4,QY,QY+2.8]], top=CE-.65;
    [[FX,CZ0,CZ1,hx],[FZ,CX0,CX1,hz],[flipF(face('x',CX0)),CZ0,CZ1,[]],[flipF(face('z',CZ0)),CX0,CX1,[]]].forEach(([F,a,b,h])=>{ C.wall(F,a+.1,b-.1,QY,QY+1.9,'greybrick',{holes:h}); skin(F,a+.1,b-.1,QY+1.9,top,{...wp,holes:h}); });
    glaze(FZ,CX0+1.2,CX1-1.2,QY+5.7,QY+7.9,7,2,{warm:.3,fr:0}); redband(H,C,FZ,CX0+1.2,CX1-1.2,QY+5.7,QY+7.9,4);
    const R=[]; [CZ0+.3,-10.4,-4.8,.6,CZ1-.3].forEach(s=>FX.bb(R,s-.25,s+.25,QY,top-.4,0,.42,shade(RD,.1))); [CX0+.3,CX1-.3].forEach(s=>FZ.bb(R,s-.25,s+.25,QY,top-.4,0,.42,shade(RD,.1))); [[FX,CZ0,CZ1],[FZ,CX0,CX1]].forEach(([F,a,b])=>F.bb(R,a,b,QY+8.7,QY+9.05,0,.3,shade(RD,.1))); mesh(R); }
  if(doors){ const L=[]; doorsZ.forEach(z=>{ FX.bb(L,z-1.9,z+1.9,QY,dh[1]+.5,0,.7,[34,34,34]); const n=8; for(let i=0;i<n;i++) FX.bb(L,z-1.4,z+1.4,QY+.05+i*(4.3/n),QY+(i+1)*(4.3/n),.1,.3,shade([232,234,232],.08)); FX.bb(L,z-.3,z+.3,QY-.6,QY+.1,0,1.0,[110,110,106]); hazard(FX,z-1.9,z+1.9,QY+.05,QY+.35,.7,.75,0); });
    // tiled eave over the loading doors
    C.pent(FX,CZ0+.8,1.0,dh[1]+1.1,1.75,{h:1.0,cols:C.GREY_TILE,tw:.9,th:.9,lift:.45});
    doorsZ.forEach(z=>{ FX.bb(L,z-.4,z+.4,dh[1]+.6,dh[1]+.85,0,.8,DK); }); mesh(L); const Q=[]; doorsZ.forEach(z=>FX.bb(Q,z-.32,z+.32,dh[1]+.52,dh[1]+.6,.1,.7,LT)); mesh(Q,m.sign);
    // a fish picture sign on the front office
    const S=[],c=5.0,y=QY+6.5; for(let i=0;i<5;i++) for(let j=0;j<2;j++) FX.bb(S,c-2.6+i*1.04+.02,c-1.56+i*1.04-.02,y-1.3+j*1.3+.02,y+j*1.3-.02,.1,.3,shade(RD,.14)); [[c-2.8,c+2.8,y+1.3,y+1.5],[c-2.8,c+2.8,y-1.5,y-1.3],[c-2.8,c-2.6,y-1.3,y+1.3],[c+2.6,c+2.8,y-1.3,y+1.3]].forEach(a=>FX.bb(S,...a,0,.42,C.BRASS)); [[-1.7,1.1,-.35,.35],[-1.2,.7,-.62,.62],[-.6,.2,-.8,.8],[1.1,1.5,-.6,.6],[1.5,1.95,-.9,.9],[-2.1,-1.7,-.16,.16]].forEach(([a,b,u,v])=>FX.bb(S,c+a,c+b,y+u,y+v,.3,.42,[240,226,186])); FX.bb(S,c-1.4,c-1.2,y+.12,y+.32,.42,.48,RD); mesh(S,m.sign);
    C.reddoors(FZ,-10.5,1.5,2.4,{y0:QY}); C.pent(FZ,-12.4,-8.6,QY+3.0,1.2,{h:.65,cols:C.GREY_TILE,tw:.75,th:.75}); C.lanterns(FZ,[-12.0,-9.0],QY+2.1,{r:.34,d:.6}); }
  if(roof){ const y=C.tileroof(RF.cold).top, R=[]; for(let x=CX0+1.7;x<CX1-1.8;x+=1.7) for(let z=CZ0+1.7;z<CZ1-1.8;z+=1.9) bb(R,x+.04,Math.min(CX1-1.7,x+1.7)-.04,y-.05,y+.06,z+.04,Math.min(CZ1-1.7,z+1.9)-.04,shade([118,120,118],.18)); mesh(R);
    if(done){ [-14.0,-10.2,-6.4,-2.6].forEach(z=>unit(-11.4,y,z,3.2,1.6,3.2,2)); C.solarheater(-14.6,y,4.0,{n:2,w:2.2}); const P=[]; pipe(P,[[-14.2,y+.6,-15.4],[-14.2,y+.6,.6],[-13,y+.6,.6]],.22,[176,184,188]); [-14.0,-10.2,-6.4,-2.6].forEach(z=>pipe(P,[[-14.2,y+.6,z],[-12.9,y+.6,z]],.14,[150,160,166])); [-15,-8,-1].forEach(z=>bb(P,-14.3,-14.1,y,y+.6,z-.1,z+.1,[90,96,100])); mesh(P); C.roofsign(face('x',CX1-1.6),4.2,y,'水产',{size:2.5}); } } }

// ---------- flake-ice tower: insulated shaft, ice plant on top, a boom and chute out over the boat ----------
function iceTower(H,{h=1,plant=1,boomOn=1,done=1}={}){ const C=CN(H), RF=roofs(C), RD=C.RED[0], {m,block,face,skin,glaze,mesh,bb,bg,shade,pick,unit,THREE,add,YEL}=H, top=QY+(TS-QY)*h, FX=face('x',TX1), FZ=face('z',TZ1), wp={tw:1.5,th:1.3,cols:CN(H).RENDER,mt:H.m.any};
  block(TX0,TX1,TZ0,TZ1,QY,top,m.slab); [[FX,TZ0,TZ1,[[TZ0+1.5,TZ1-1.5,QY,QY+3]]],[FZ,TX0,TX1,[]],[flipF(face('x',TX0)),TZ0,TZ1,[]],[flipF(face('z',TZ0)),TX0,TX1,[]]].forEach(([F,a,b,hs])=>{ C.wall(F,a+.05,b-.05,QY,Math.min(top,QY+3.4),'greybrick',{holes:hs}); if(top>QY+3.5) skin(F,a+.05,b-.05,QY+3.4,top-.05,wp); });
  { const R=[]; [[FX,TZ0,TZ1],[FZ,TX0,TX1]].forEach(([F,a,b])=>{ [a+.25,b-.25].forEach(s=>F.bb(R,s-.24,s+.24,QY,top-.5,0,.4,shade(RD,.1))); for(let y=QY+3.4;y<top-2;y+=6.2) F.bb(R,a,b,y-.15,y+.15,0,.28,shade(RD,.1)); }); mesh(R); }
  { const L=[]; FX.bb(L,TZ0+1.6,TZ1-1.6,QY,QY+2.9,0,.2,[214,220,222]); FX.bb(L,TZ0+1.8,TZ1-1.8,QY+.05,QY+2.7,.1,.3,[96,106,112]); for(let y=QY+5;y<top-1.6;y+=6.2){ FZ.bb(L,TX0+2.0,TX0+3.4,y,y+2.4,.05,.2,[52,84,92]); [[1.8,3.6,-.2,0],[1.8,3.6,2.4,2.6],[1.8,2.0,0,2.4],[3.4,3.6,0,2.4],[2.62,2.78,0,2.4]].forEach(([a,b,c,d])=>FZ.bb(L,TX0+a,TX0+b,y+c,y+d,.05,.34,shade(RD,.1))); } mesh(L); }
  // caged ladder up the sunny face
  { const L=[],z=TZ0+1.0; for(let y=QY+.4;y<top-.8;y+=.55) bb(L,TX1+.3,TX1+.42,y,y+.08,z-.4,z+.4,[60,64,66]); [z-.42,z+.42].forEach(zz=>bb(L,TX1+.3,TX1+.4,QY,top-.6,zz-.05,zz+.05,[60,64,66])); for(let y=QY+5;y<top-2;y+=5) bb(L,TX1+.2,TX1+1.2,y,y+.12,z-.7,z+.7,YEL); mesh(L); }
  if(h<1) return;
  if(!plant){ C.roofframe({...RF.tier,part:.5}); return; }
  C.vsign(FX,-14.0,TS-1.9,'渔港',{size:2.3});
  { const y=C.tileroof(RF.tier).top, q=RF.top; // the ice maker's house on top: lattice windows under its own hip roof
    block(q.x0,q.x1,q.z0,q.z1,y-.1,HT,m.slab); [[face('x',q.x1),q.z0,q.z1],[face('z',q.z1),q.x0,q.x1],[flipF(face('x',q.x0)),q.z0,q.z1],[flipF(face('z',q.z0)),q.x0,q.x1]].forEach(([F,a,b],k)=>{ if(k<2){ skin(F,a+.05,b-.05,y,y+.7,wp); C.latwin(F,a+.35,b-.35,y+.75,HT-.35,{nx:3,ny:1}); } else skin(F,a+.05,b-.05,y,HT-.05,wp); }); C.tileroof(q); }
  if(boomOn){ // ice boom: an enclosed conveyor gallery cantilevered toward the boat with stays, a telescopic chute at the end
    const by=TS-4.4, z0=TZ1, z1=BZ-BL+6.4, ey=BF.P(.25,1,1)[1]+4.2, L=[];
    const c=(TX0+TX1)/2; tube(H,L,[c,by+.95,z0-.4],[c,ey+.95,z1],[.8,.72],[.8,.72],'z',[[196,192,178],[184,180,166],[206,202,188]],{seg:1.4,col:.8}); for(let k=1;k<4;k++){ const zz=z0+(z1-z0)*k/4,yy=by+(ey-by)*k/4; L.push([new THREE.BoxGeometry(2.5,.3,.3).translate(c,yy+1.72,zz),[150,60,46]]); }
    // stays from the wall of the house on the tower
    [-.8,.8].forEach(o=>L.push([bg([c+o,HT-.7,TZ1-.9],[c+o*1.25,ey+1.9,z1-.5],.055,.055,4),[60,60,60]])); bb(L,c-1.1,c+1.1,HT-.85,HT-.55,TZ1-.95,TZ1-.6,[60,64,66]);
    // chute: a short telescopic tube down toward the hatch
    L.push([bg([c,ey+.1,z1-.6],[c,ey-1.8,z1-.2],.45,.45,10),[170,176,178]],[bg([c,ey-1.8,z1-.2],[c,ey-3.0,z1],.36,.36,10),[150,156,158]]);
    for(let k=0;k<=8;k++){ const zz=z0+(z1-z0)*k/8,yy=by+(ey-by)*k/8; [-.85,.85].forEach(o=>L.push([bg([c+o,yy+1.75,zz],[c+o,yy+2.55,zz],.04,.04,4),YEL])); } [-.85,.85].forEach(o=>L.push([bg([c+o,by+2.55,z0],[c+o,ey+2.55,z1],.05,.05,4),YEL]));
    mesh(L); } }

// ---------- fish landing shelter on the pier: steel posts, a lapped mono-pitch roof rising to the sun, gutter with the team band ----------
const SX0=12.4, SX1=17.0, SZ0=1.6, SZ1=9.8, SL=QY+4.0, SHh=QY+5.0;
function pierShed(H,{roofOn=1}={}){ const C=CN(H), q=roofs(C).pav, {mesh,face,shade}=H, P=[]; [q.x0,q.x1].forEach(x=>[q.z0,(q.z0+q.z1)/2,q.z1].forEach(z=>P.push([x,z]))); C.pillars(P,QY,q.y,.24);
  { const L=[]; [q.x0,q.x1].forEach(x=>C.painted(L,face('x',x),q.z0,q.z1,q.y-.75,q.y-.25,-.16,.16)); [q.z0,q.z1].forEach(z=>C.painted(L,face('z',z),q.x0,q.x1,q.y-.75,q.y-.25,-.16,.16)); mesh(L); }
  if(!roofOn){ C.roofframe(q); return; } C.tileroof(q); C.lanterns(face('x',q.x1),[3.9,7.6],QY+2.7,{r:.32,d:.35}); }

// ---------- pier-head light: red and white banded tower, gallery, lantern ----------
const LX=15.4, LZ=15.9, LH=9.6;
function pierLight(H,{top=1,burnt=0,stump=0}={}){ const {mesh,bb,bg,c8,add,m,THREE,shade}=H, L=[], R=burnt?[70,62,58]:[196,52,40], Wt=burnt?[96,92,88]:[232,234,232], h=stump?stump:LH;
  c8(L,LX,QY,LZ,1.4,.4,shade([170,168,162],.1),10); for(let y=0,i=0;y<h;y+=1.6,i++) c8(L,LX,QY+.4+y,LZ,1.0-y*.03,Math.min(1.6,h-y)-.04,i%2?R:Wt,10);
  if(!stump){ bb(L,LX+.85,LX+1.0,QY+.4,QY+2.4,LZ-.45,LZ+.45,[60,66,70]); }
  mesh(L); if(!top||stump) return;
  const T=[],T2=[],y=QY+.4+LH; c8(T,LX,y,LZ,1.25,.18,[60,66,70],12); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; T.push([bg([LX+Math.cos(a)*1.15,y+.18,LZ+Math.sin(a)*1.15],[LX+Math.cos(a)*1.15,y+1.0,LZ+Math.sin(a)*1.15],.03,.03,4),[60,66,70]]); } c8(T,LX,y+.18,LZ,.55,.25,[60,66,70],10); mesh(T);
  add(new THREE.CylinderGeometry(.48,.48,1.0,10),m.lamp,LX,y+.95,LZ); bb(T2,LX-.6,LX+.6,y+1.4,y+1.62,LZ-.6,LZ+.6,[124,34,27]); mesh(T2); { const C=CN(H); C.tileroof({...roofs(C).lamp,y:y+1.6}); } }

registerBuilding({ id:'cn-dock', name:'Chinese Fishing Dock', role:'Lands and stores the catch · 4 × 4 tiles', dist:104, ty:10, seed:63,
// in the game the quay crane with the crates on its hook slews to and fro over the trawler's deck, and the trawler's
// radar scanner turns (a half turn repeats, the bar is symmetric).
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('jibcrane').rotation.y+=.35*Math.sin(2*Math.PI*t); root.getObjectByName('radar').rotation.y=Math.PI*t; } },

build(H){
  const {m,mesh,bb,shade,pick,tufts,forklift,c8,bg,THREE}=H;
  quay(H); pier(H); coldStore(H); iceTower(H); icePlant(H); trawler(H);
  jibCrane(H,LQ[1]-1.8,-3.0,0).name='jibcrane'; jibCrane(H,LQ[1]-1.8,11.4,-.12,{load:0}); pierShed(H); pierLight(H);
  // props: fish crates stacked on the apron and the pier, net heaps with floats, pallets of ice
  { const P=[],crate=(x,y,z,q)=>{ P.push([new THREE.BoxGeometry(1.0,.38,.7).translate(x,y+.19,z),q]); P.push([new THREE.BoxGeometry(.9,.04,.6).translate(x,y+.38,z),q.map(v=>v*.8)]); }, CR=[[226,228,224],[222,112,40],[214,216,212]];
    const stackC=(x,z,n,k=2)=>{ for(let a=0;a<k;a++) for(let b=0;b<2;b++) for(let i=0;i<n-((a+b)%2);i++) crate(x+a*1.04,QY+i*.4,z+b*.74,CR[(i+a)%3]); };
    stackC(-6.6,-7.4,5); stackC(-6.6,1.6,4); stackC(-6.4,5.2,3,1); stackC(PX1-2.6,-6.6,4); stackC(PX1-2.6,4.2,5); stackC(PX1-2.6,15.2,3);
    // net heaps on the left quay front
    for(let i=0;i<60;i++){ const s=.3+H.R()*.4; P.push([new THREE.BoxGeometry(s,s,s).rotateY(H.R()*3).translate(-14+H.J(4.4),QY+H.R()*.7,12+H.J(2.2)),shade([52,84,58],.5)]); } for(let i=0;i<12;i++) P.push([new THREE.SphereGeometry(.2,6,4).translate(-14+H.J(4),QY+.6+H.R()*.3,12+H.J(2)),[222,112,40]]);
    for(let i=0;i<2;i++){ bb(P,-12.6+i*1.4,-11.4+i*1.4,QY,QY+.15,6.2,7.4,[176,140,90]); bb(P,-12.5+i*1.4,-11.5+i*1.4,QY+.15,QY+1.1,6.3,7.3,[236,240,240]); }
    mesh(P); }
  { const g=forklift(-5.0,7.8,Math.PI/2); g.position.y=QY; }
  // quay lamps
  { const L=[]; [[-3.8,-7.6],[-3.8,8.6],[PX1-.6,0],[PX1-.6,12]].forEach(([x,z])=>{ L.push([bg([x,QY,z],[x,QY+6,z],.1,.08,6),[200,204,204]],[bg([x,QY+6,z],[x-1,QY+6,z],.06,.06,4),[200,204,204]]); }); mesh(L); [[-4.8,-7.6],[-4.8,8.6],[PX1-1.6,0],[PX1-1.6,12]].forEach(([x,z])=>H.add(new THREE.BoxGeometry(.6,.18,.4),m.lamp,x,QY+5.9,z)); }
  tufts([[-17.8,15.4],[18.0,-7.6],[8.4,17.8],[-1.4,17.6]]);
},

// 1: quay walls cast, piles driven along the pier line with a pile-driving rig, panels and rebar on site
build1(H){
  const {m,block,mesh,bb,bg,shade,pick,c8,siteboard,steelframe,PRIMER,YEL,CONC,face,skin}=H;
  quay(H,{h:.6,steps:0,caps:0});
  { const P=[]; for(let z=PZ0+1.2;z<=PZ1;z+=3.2){ const k=(z-PZ0)/(PZ1-PZ0); [PX0+.7,(PX0+PX1)/2,PX1-.7].forEach(x=>{ if(k<.75) c8(P,x,0,z,.42,QY-.55+(k>.5?1.4:0),shade([170,168,162],.1),10); }); } mesh(P); }
  // pile driver: crawler base, tall leader, hammer
  { const L=[],x=(PX0+PX1)/2,z=PZ1-3.6; bb(L,x-2.2,x+2.2,0,1.2,z-1.8,z+1.8,[224,162,40]); bb(L,x-2.4,x+2.4,0,.7,z-2.1,z-1.5,[40,40,40]); bb(L,x-2.4,x+2.4,0,.7,z+1.5,z+2.1,[40,40,40]); bb(L,x-1.4,x+.4,1.2,3.4,z-1.2,z+1.2,[224,162,40]);
    bb(L,x-.3,x+.3,1.2,5.4,z+1.4,z+2.0,[214,152,34]); bb(L,x-.5,x+.5,3.2,4.4,z+1.2,z+2.2,[52,56,58]); L.push([bg([x-1,3.4,z],[x,5.0,z+1.6],.12,.12,4),[214,152,34]]); c8(L,x,0,z+3.2,.42,1.8,[170,168,162],10); mesh(L); }
  block(CX0,CX1,CZ0,CZ1,QY*.6,QY*.6+.4,m.slab); { const L=[]; for(let i=0;i<6;i++) bb(L,-12,-6,QY*.6+.4+(i>>1)*.3,QY*.6+.65+(i>>1)*.3,-4+(i%2)*.7,-3.5+(i%2)*.7,shade(PRIMER[0],.3)); for(let k=0;k<4;k++) bb(L,-14,-9,QY*.6+.4+k*.4,QY*.6+.75+k*.4,-12,-10,shade(WHITE[0],.06)); mesh(L); }
  { const C=CN(H); tilepack(H,C,C.GREY_TILE,[[-16.0,6.2],[-13.4,6.2]],QY*.6+.4); redposts(H,C,-12.4,2.2,QY*.6+.4,7); }
  siteboard(PX1-.8,-6.2,0);
},

// 2: quay finished, the pier deck half laid, cold store and ice tower framed with the first insulated panels
build2(H){
  const {m,block,face,skin,steelframe,scaffold,siteboard,mesh,bb,shade,pick}=H, wp={tw:1.5,th:1.3,cols:CN(H).RENDER,mt:H.m.any};
  quay(H); pier(H,{deckTo:4.4,fit:0});
  block(CX0,CX1,CZ0,CZ1,QY,QY+.4,m.slab); steelframe(CX0+.3,CX1-.3,CZ0+.3,CZ1-.3,CE,{nx:2,nz:5,floors:3}); { const C=CN(H), RF=roofs(C); C.wall(face('x',CX1),CZ0+.1,-4,QY+.4,QY+1.9,'greybrick'); skin(face('x',CX1),CZ0+.1,-4,QY+1.9,QY+5,wp); C.roofframe({...RF.cold,deck:0}); C.roofframe({...RF.plant,deck:0}); tilepack(H,C,C.GREY_TILE,[[-6,11.6],[-8.6,11.6]],QY); } scaffold(face('x',CX1),-4,CZ1-.2,CE-QY-1);
  block(TX0,TX1,TZ0,TZ1,QY,QY+.4,m.slab); steelframe(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,TE*.8,{nx:1,nz:1,floors:5}); block(IX0,IX1,IZ0,IZ1,QY,QY+.4,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:3,nz:2,floors:2});
  jibCrane(H,LQ[1]-1.8,-3.0,0,{boom:0});
  siteboard(PX1-.8,-6.2,QY);
},

// 3: pier finished, cold store closed but for the front end and roof plant, ice tower clad without its boom, a crane still missing
build3(H){
  const {m,block,face,skin,glaze,scaffold,siteboard,steelframe,mesh,bb}=H;
  quay(H); pier(H);
  coldStore(H,{roof:1,done:0,doors:0}); { const C=CN(H); tilepack(H,C,C.GREY_TILE,[[-6,11.6],[-8.6,11.6]],QY); } scaffold(face('z',CZ1),CX0+.2,CX1-.2,CE-QY-1);
  iceTower(H,{boomOn:0,plant:0}); icePlant(H,{done:0}); scaffold(face('z',IZ1),IX0+.4,IX1-.4,IE-QY-1);
  jibCrane(H,LQ[1]-1.8,-3.0,0,{load:0}); pierShed(H,{roofOn:0}); pierLight(H,{top:0});
  siteboard(PX1-.8,-6.2,QY);
},

// 1: just hit: the trawler burnt and sinking at her berth, the ice tower snapped with its boom hanging, the cold store roof gone, a pier span collapsed
destroyed1(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:[...BCREAM,[186,184,176],[160,158,150]],...o});
  const {m,block,face,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,c8}=H;
  scorch(BQ[0],BQ[1],BQ[2],LQ[3]); quay(H,{burnt:0}); sootAt(H,-7.4,BQ[1],BQ[2],BQ[3],QY+.1,30); sootAt(H,LQ[0],LQ[1],BQ[3],LQ[3],QY+.1,20);
  pier(H,{deckTo:6.0,burnt:0}); { const L=[]; for(let i=0;i<4;i++) bb(L,PX0+i*1.9,PX0+(i+1)*1.9-.1,0,QY*.6,8+i*.2,10.4+i*.3,shade(pick(BURNT),.2)); L.push([bg([PX0+.6,QY,6.2],[PX1-1,.4,12.2],.5,.5,4),shade([140,138,132],.1)]); for(let x=PX0;x<PX1-.1;x+=2.45) bb(L,x+.05,Math.min(PX1,x+2.45)-.05,QY-.45,QY+.05,13.2,PZ1,shade(pick(BURNT),.2)); mesh(L); }
  trawler(H,{burnt:1,sinkK:2,list:.1});
  block(CX0,CX1,CZ0,CZ1,QY,QY+.3,m.rub); steelframe(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,CE,{nx:2,nz:5,floors:3,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0});
  { const G=(F,s0,s1,f)=>broken(F,s0,s1,s=>Math.max(0,f(s))+QY,{w:1.2}); G(face('x',CX1),CZ0,CZ1,s=>7-Math.abs(s+6)*.35); G(face('z',CZ1),CX0,CX1,s=>5.5-(s-CX0)*.3); G(flipF(face('x',CX0+.4)),CZ0,CZ1,s=>8); G(flipF(face('z',CZ0+.4)),CX0,CX1,s=>8.4); }
  trim(face('x',CX1),-16,-9,QY+5.2,.3); C.brokenroof({...RF.cold,y:QY+6.4,sag:1.2,keep:.5,drop:6.4}); heap(H,CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,QY,3.0,170,{ember:.1});
  // ice tower: shaft snapped two thirds up; boom fallen across the stern of the boat
  block(TX0,TX1,TZ0,TZ1,QY,QY+13,m.clad); broken(face('x',TX1),TZ0,TZ1,s=>QY+13+(s-TZ0)*.9,{cols:[[196,198,198],...BURNT,...BURNT],t:.3}); broken(face('z',TZ1),TX0,TX1,s=>QY+14.8-(s-TX0)*.5,{cols:[[196,198,198],...BURNT,...BURNT],t:.3});
  { const L=[],c=(TX0+TX1)/2; L.push([bg([c,QY+13,TZ1],[c+1.4,1.4,TZ1+9.4],1.0,1.0,4),shade(pick(BURNT),.2)]); mesh(L); }
  heap(H,-6.6,TX0,-8.4,-2,QY,1.2,40,{ember:.1});
  // ice plant hall: walls torn down to the door heads; one jib crane with its boom broken onto the boat, the other a stump
  block(IX0,IX1,IZ0,IZ1,QY,QY+.3,m.rub); broken(face('x',IX1),IZ0,IZ1,s=>QY+4.4-Math.abs(s+14)*.4); broken(face('z',IZ1),IX0,IX1,s=>QY+3.6+Math.sin(s)*.8); broken(flipF(face('z',IZ0+.4)),IX0,IX1,s=>QY+5.2); heap(H,IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,QY,1.8,60,{ember:.1});
  C.brokenroof({...RF.plant,y:QY+3.8,sag:.8,keep:.5,drop:3.8}); C.brokenroof({...RF.top,x0:-3,x1:.4,z0:-15.6,z1:-12.2,y:QY+1.6,h:1.8,sag:.9,keep:.65,drop:1.6}); { const L=[]; for(let i=0;i<60;i++){ const x=-6.8+H.R()*7.6,z=-17+H.R()*8; L.push([H.at(H.GEO(.9,.09,.9),x,QY+.2+H.R()*.2,z,H.J(.5),H.R()*3,H.J(.5)),shade(pick([...C.GREY_TILE,...BURNT]),.3)]); } mesh(L); }
  jibCrane(H,LQ[1]-1.8,-3.0,0,{boom:0}); { const L=[],x=LQ[1]-1.8; L.push([bg([x+.6,QY+5.4,-3.2],[x+5.4,QY+3.4,-3.6],.16,.12,4),[120,50,40]],[bg([x+5.4,QY+3.4,-3.6],[x+8.6,QY+.8,-4.2],.14,.12,4),[108,46,38]]); c8(L,x,QY,11.4,.85,1.4,[120,118,114],12); mesh(L); }
  // fish shelter: two posts left standing, its roof torn off and hanging; pier light snapped, the lantern section lying on the deck
  { const L=[]; [SZ0+.3,(SZ0+SZ1)/2].forEach((z,i)=>c8(L,SX1-.25,QY,z,.24,SHh-QY-(i?1.8:.4),[86,40,33],10)); L.push([bg([SX1-.25,SHh-.5,SZ0+.3],[SX0+.6,QY+.4,SZ0+2.6],.14,.14,4),[84,80,76]]); C.brokenroof({...RF.pav,z0:1.8,z1:5.2,y:QY+1.5,h:1.4,sag:.7,keep:.65,drop:1.5}); mesh(L); }
  pierLight(H,{stump:2.8,burnt:1}); { const L=[]; L.push([bg([LX-.6,QY+.75,LZ-.4],[LX-4.6,QY+.7,LZ-2.2],.7,.66,10),[120,56,46]],[bg([LX-4.6,QY+.7,LZ-2.2],[LX-5.6,QY+.75,LZ-2.7],.5,.5,10),[64,60,58]]); mesh(L); }
},

// 2: low heap: the quay remains, pile stumps with a few slabs, the burnt trawler's hull settled low with her A-frame lying across
destroyed2(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:[...BCREAM,[186,184,176],[160,158,150]],...o});
  const {m,block,face,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,c8}=H;
  scorch(BQ[0],BQ[1],BQ[2],LQ[3]); quay(H,{h:.9}); sootAt(H,BQ[0],BQ[1],BQ[2],BQ[3],QY*.9+.1,50); sootAt(H,LQ[0],LQ[1],BQ[3],LQ[3],QY*.9+.1,30);
  { const P=[]; for(let z=PZ0+1.2;z<=PZ1;z+=3.2) [PX0+.7,(PX0+PX1)/2,PX1-.7].forEach(x=>c8(P,x,0,z,.42,.6+H.R()*1.4,shade([150,148,142],.12),10)); for(let i=0;i<5;i++) bb(P,PX0+H.R()*3,PX0+3+H.R()*3,0,.6+H.R()*.8,PZ0+i*5,PZ0+i*5+2.4,shade(pick(BURNT),.2)); c8(P,LX,0,LZ,1.0,QY+.6,[112,104,98],10); c8(P,LX-.2,QY+.6,LZ,.78,.7,[120,56,46],10); mesh(P); }
  trawler(H,{burnt:1,sinkK:3,list:.14,state:0});
  { const L=[]; L.push([bg([BX-3,.6,BZ-BL+1],[BX+3.4,1.4,BZ-BL+5],.24,.2,6),[120,70,40]],[bg([BX+3.4,1.4,BZ-BL+5],[BX+4.4,.4,BZ-BL+8],.24,.2,6),[120,70,40]]); mesh(L); }
  block(CX0,CX1,CZ0,CZ1,QY,QY+.3,m.rub); broken(face('x',CX1),CZ0,CZ1,s=>QY+1.6+Math.sin(s)*.6,{w:1.2}); broken(flipF(face('z',CZ0+.4)),CX0,CX1,s=>QY+2.2,{w:1.2}); heap(H,CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,QY,2.4,220);
  C.brokenroof({...RF.cold,kind:'hip',x0:-15.4,x1:-9.6,z0:-9,z1:-1,y:QY+1.2,h:1.9,sag:1.0,keep:.6,drop:1.2}); { const L=[]; for(let i=0;i<110;i++){ const a=i%3,x=a?-17.6+H.R()*13:2+H.R()*15,z=a?-17.6+H.R()*30:-17+H.R()*7; L.push([H.at(H.GEO(.9,.09,.9),x,QY+.35+H.R()*(a?1.0:1.2),z,H.J(.7),H.R()*3,H.J(.7)),shade(pick([...C.GREY_TILE,...BURNT]),.3)]); } mesh(L); }
  block(TX0,TX1,TZ0,TZ1,QY,QY+1.1,m.rub); heap(H,TX0-1,IX1,TZ0,TZ1+3,QY,2.0,120); heap(H,LQ[0]+1,LQ[1]-1,CZ1,LQ[3]-1,QY,1.0,60);
}});
}
