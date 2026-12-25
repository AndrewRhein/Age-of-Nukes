// French fishing dock (fr-dock), 4 × 4 tiles: the same plan as `dock`. Kept: the berth between the stepped quay and the pier, the stern
// trawler moored in it, the long store along the quay with three loading doors, the tall ice tower with its boom over the boat, the two
// yellow jib cranes, the landing shelter and the red and white pier light.
// French: a Breton harbour. Granite quays, a white rendered fish hall (CRIÉE and a fish on its walls) with granite corner stones, a steep slate roof
// with dormers and chimneys on both gables, timber doors painted red, yellow and green, a granite ice tower with a steep slate cap, a small white
// ice house, and a green trawler with a yellow line.
{
// ---------- shared by every state (metres) ----------
const QY=2.6;                                               // quay and pier deck height
const BQ=[-18.5,18.5,-18.5,-8.4];                           // back quay: x0,x1,z0,z1
const LQ=[-18.5,-3.0,-8.4,14.6];                            // left quay arm along the berth
const PX0=10.0, PX1=17.4, PZ0=-8.4, PZ1=17.8;               // pier on piles
const CX0=-17.6, CX1=-7.4, CZ0=-17.6, CZ1=8.6, CE=QY+9.4;   // fish hall on the quay
const TX0=1.4, TX1=6.8, TZ0=-17.8, TZ1=-12.4, TE=25.5;      // flake-ice tower
const BX=4.8, BZ=4.6, BL=12.4;                              // trawler: centre x, centre z, half length (bow toward +Z)

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const PLANK=[[158,150,136],[146,138,124],[168,160,146],[138,130,117]], PILE=[104,88,70], RAIL=[228,224,210], TIMB=[122,102,80];
const GRN=[[158,152,146],[142,137,133],[172,165,157],[128,125,124],[162,150,138]], PAVE=[[176,171,162],[166,161,152],[186,181,172],[158,153,146]];   // quay granite and paving
const DOORQ=[[164,54,42],[214,158,52],[52,108,80]], SHUT=[52,108,80];                 // painted timber
const WHITE=[[226,230,230],[216,221,222],[232,235,234],[220,224,224]], HULLG=[[40,104,84],[35,94,76],[46,114,93]], ORANGE=[[222,112,40],[210,102,34],[230,124,48]], PRIM=[[168,86,54],[156,78,50]];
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

// ---------- ice house beside the tower: white walls, granite corners, slate gable roof ----------
const IX0=TX1, IX1=17.6, IZ0=-17.8, IZ1=-10.0, IE=QY+6.6, GR={kind:'granite'}, BLW={kind:'blanc'};
const IRF=C=>({x0:IX0,x1:IX1,z0:IZ0,z1:IZ1,y:IE,h:4.2,over:.5,kind:'gable',ax:'x',gable:'render',gcols:C.BLANC,mat:'slate',fine:.85,s:.7});
const IPX=[[IZ1-1.7,QY+3.6]], IPZ=[[IX0+2.4,QY+3.7],[IX0+5.6,QY+3.7]], IDX=[IZ0+1.1,IZ0+5.1,QY,QY+4.4], IDZ=[IX1-3.6,IX1-1.5,QY,QY+2.8];
// one wall: granite foot, white render, toothed granite strips at the given places
const breton=(C,F,s0,s1,y1,holes,S,o={})=>{ C.wall(F,s0+.02,s1-.02,QY,QY+1.1,'granite',{cols:GRN,d1:.24,holes}); C.wall(F,s0+.02,s1-.02,QY+1.1,y1,'blanc',{tw:1.5,th:1.05,holes,...o}); if(S.length) C.chaine(F,S,QY+1.1,o.top?QY+4:y1-.1,{w:1.15,d:.36,h:.66,q:GRN[0]}); };
// double plank doors in a granite frame
const plankdoor=(H,C,F,[a,b,y0,y1],q)=>{ const L=[],n=Math.max(4,Math.round((b-a)/.45)),c=(a+b)/2; F.bx(a,b,y0,y1,0,.05,H.m.black); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,y0+.05,y1-.05,.05,.24,H.shade(q,.13)); [y0+.5,y1-.8].forEach(y=>[[a,c],[c,b]].forEach(([p,r])=>F.bb(L,p+.12,r-.12,y,y+.24,.24,.32,C.K(q,.72)))); F.bb(L,c-.04,c+.04,y0,y1,.05,.3,C.K(q,.5)); [[a-.42,a],[b,b+.42]].forEach(([p,r])=>{ const k=Math.round((y1-y0)/.62); for(let i=0;i<k;i++) F.bb(L,p-(i%2?.16:0)*(p<a),r+(i%2?.16:0)*(p>a),y0+(y1-y0)*i/k+.02,y0+(y1-y0)*(i+1)/k-.02,0,.42,H.shade(GRN[0],.14)); }); for(let i=0;i<4;i++) F.bb(L,a-.5+(b-a+1)*i/4+.02,a-.5+(b-a+1)*(i+1)/4-.02,y1,y1+.55,0,.45,H.shade(GRN[2],.12)); H.mesh(L); };
function icePlant(H,{done=1,walls=1,roof=1}={}){ const C=FR(H),{m,block,face,mesh}=H, FX=face('x',IX1), FZ=face('z',IZ1);
  block(IX0,IX1-.1,IZ0+.1,IZ1-.1,QY,IE,m.slab); if(!walls) return; if(roof){ const g=H.extrude([[IZ0+.1,IE-.1],[IZ1-.1,IE-.1],[(IZ0+IZ1)/2,IE+3.6]],IX1-IX0-.2,m.slab,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(IX0+IX1)/2; }
  const g=q=>[q[0]-.4,q[1]+.4,q[2],q[3]+.5]; breton(C,FX,IZ0,IZ1,IE-.05,[g(IDX),...C.holes(IPX,1.3,2.1)],[IZ0+.45,IZ1-.45]); breton(C,FZ,IX0,IX1,IE-.05,[g(IDZ),...C.holes(IPZ,1.35,2.1)],[IX1-.45]); C.wall(C.flip(face('z',IZ0)),IX0,IX1,QY,IE-.05,'blanc');
  C.fenetres(FX,IPX,1.3,2.1,{q:GRN[2],k:.9}); C.fenetres(FZ,IPZ,1.35,2.1,{q:GRN[2],k:.9,shut:SHUT}); plankdoor(H,C,FX,IDX,DOORQ[2]); plankdoor(H,C,FZ,IDZ,DOORQ[0]);
  if(roof) C.seamroof(IRF(C)); if(done){ C.lucarne(IRF(C),'z+',IX0+4.2,{t:.12,w:1.5,h:1.9,top:'gable',q:GRN[2]}); C.cheminee(IX1-.75,(IZ0+IZ1)/2,IE+2.6,IE+6.2,{w:1.0,d:2.0,pots:3,cols:GRN}); } }
// a burnt heap sitting on a raised floor at y0
function heap(H,x0,x1,z0,z1,y0,h,n,{ember=.05}={}){ const {mesh,shade,pick,at,GEO,R,J,BURNT,m}=H,L=[],Q=[]; for(let i=0;i<n;i++){ const u=R(),v=R(),x=x0+.6+(x1-x0-1.2)*u,z=z0+.6+(z1-z0-1.2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=y0+.1+h*f*(.25+R()*.75),k=R(); L.push([at(k<.55?GEO(.7+R()*1.5,.18+R()*.3,.5+R()*1.1):k<.8?GEO(.4+R()*.8,.3+R()*.6,.4+R()*.8):GEO(1.6+R()*2.2,.2,.2),x,y,z,J(.8),R()*3,J(.8)),k<.8?shade(pick([...BURNT,[200,200,196],[150,146,140]]),.35):shade([112,70,50],.4)]); if(R()<ember) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); if(Q.length) mesh(Q,m.sign); }

// soot patches on a raised deck at height y
function sootAt(H,x0,x1,z0,z1,y,n=40){ const {mesh,at,cy,R,shade}=H,L=[]; for(let i=0;i<n;i++){ const r=.8+R()*1.6; L.push([at(cy(r,r,.05,7),x0+r+(x1-x0-2*r)*R(),y+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([42,38,32],.4)]); } mesh(L); }

// ---------- quay: solid concrete with a stepped edge to the berth ----------
function quay(H,{h=1,steps=1,burnt=0,caps=1}={}){ const {m,block,face,skin,CONC,BURNT,mesh,bb,shade,pick,c8,bg,YEL}=H, cols=burnt?BURNT:PAVE, panels={tw:1.25,th:.62,cols:burnt?BURNT:GRN,mt:m.any}, y=Math.max(.6,QY*h), L=[];
  block(BQ[0],BQ[1],BQ[2],BQ[3],0,y,m.slab); block(LQ[0],LQ[1],LQ[2],LQ[3],0,y,m.slab);
  // deck: concrete bays
  const deck=(x0,x1,z0,z1)=>{ for(let x=x0;x<x1-.1;x+=2.3) for(let z=z0;z<z1-.1;z+=2.3) bb(L,x+.05,Math.min(x1,x+2.3)-.05,y,y+.08,z+.05,Math.min(z1,z+2.3)-.05,shade(pick(cols),.12)); };
  if(caps){ deck(BQ[0],BQ[1],BQ[2],BQ[3]); deck(LQ[0],LQ[1],LQ[2],LQ[3]); }
  // stepped edges: two steps down to the "water" along the berth faces
  if(steps){ const st=(F,s0,s1,ax)=>{ [[.0,.9,y*.62],[.9,1.8,y*.3]].forEach(([d0,d1,hh])=>{ { const n=Math.round((s1-s0)/1.9); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.02,s0+(s1-s0)*(i+1)/n-.02,0,hh,d0,d1,shade(pick(burnt?cols:GRN),.12)); } }); };
    st(face('z',BQ[3]),LQ[1],PX0,'z'); st(face('x',LQ[1]),BQ[3],LQ[3],'x'); st(face('z',LQ[3]),LQ[0],LQ[1],'z'); }
  if(L.length) mesh(L);
  skin(face('z',BQ[3]),LQ[1]+.1,BQ[1]-.1,.05,y,panels); skin(face('x',BQ[1]),BQ[2]+.1,BQ[3]-.1,.05,y,panels); skin(face('x',LQ[1]),LQ[2]+.1,LQ[3]-.1,.05,y,panels); skin(face('z',LQ[3]),LQ[0]+.1,LQ[1]-.1,.05,y,panels);
  skin(flipF(face('x',BQ[0])),BQ[2]+.1,LQ[3]-.1,.05,y,panels); skin(flipF(face('z',BQ[2])),BQ[0]+.1,BQ[1]-.1,.05,y,panels);
  if(caps&&!burnt){ const B=[]; // bollards, ladders and fenders along the berth
    [[LQ[1]-.6,-5],[LQ[1]-.6,3],[LQ[1]-.6,11],[1,BQ[3]-.6],[7.6,BQ[3]-.6]].forEach(([x,z])=>{ c8(B,x,y,z,.32,.6,[36,40,42]); c8(B,x,y+.55,z,.44,.14,[36,40,42]); });
    [-1,6.6].forEach(z=>{ for(let i=0;i<5;i++) bb(B,LQ[1]+.05,LQ[1]+.2,.3+i*.5,.38+i*.5,z-.35,z+.35,[200,204,204]); [-.4,.4].forEach(o=>bb(B,LQ[1]+.05,LQ[1]+.2,.2,y+.9,z+o-.05,z+o+.05,TIMB)); });
    for(let z=-6.4;z<LQ[3]-1;z+=4.2) bb(B,LQ[1],LQ[1]+.55,y*.35,y-.15,z-.5,z+.5,TIMB);
    [.6,1.1].forEach(hh=>B.push([bg([LQ[0]+.4,y+hh,LQ[3]-.3],[LQ[1]-.3,y+hh,LQ[3]-.3],.06,.06,4),RAIL])); for(let x=LQ[0]+.4;x<LQ[1];x+=2.4) B.push([bg([x,y,LQ[3]-.3],[x,y+1.1,LQ[3]-.3],.06,.06,4),RAIL]);
    mesh(B); } }

// ---------- pier: concrete piles, cross caps, edge beam, deck, fenders and ladders ----------
function pier(H,{deckTo=PZ1,piles=PZ1,deck=1,fit=1,burnt=0,tilt=0}={}){ const {m,mesh,bb,bg,shade,pick,c8,CONC,BURNT,YEL,face,skin,at,GEO}=H, cols=burnt?BURNT:CONC, L=[], P=[], XS=[PX0+.7,(PX0+PX1)/2,PX1-.7];
  for(let z=PZ0+1.2;z<=piles;z+=3.2){ XS.forEach(x=>c8(P,x,0,z,.42,QY-.55,shade(burnt?[70,58,48]:PILE,.16),10)); bb(P,PX0+.1,PX1-.1,QY-.95,QY-.45,z-.32,z+.32,shade(burnt?[70,58,48]:TIMB,.14)); }
  // steel bracing between the pile rows, under the deck
  for(let z=PZ0+1.2;z<piles-3;z+=3.2) [PX0+.7,PX1-.7].forEach(x=>{ P.push([bg([x,.3,z],[x,QY-1,z+3.2],.13,.13,4),TIMB],[bg([x,QY-1,z],[x,.3,z+3.2],.13,.13,4),TIMB]); });
  mesh(P);
  if(deck){ const z1=deckTo; bb(L,PX0,PX1,QY-.45,QY-.05,PZ0,z1,[70,58,46]); { const n=Math.round((z1-PZ0)/.62),d=(z1-PZ0)/n,pc=burnt?BURNT:PLANK; for(let i=0;i<n;i++){ const s=PX0+(i%2?3.2:4.4); [[PX0,s],[s,PX1]].forEach(([a,b])=>bb(L,a+.03,b-.03,QY-.05,QY+.04+H.R()*.04,PZ0+i*d+.03,PZ0+(i+1)*d-.03,shade(pick(pc),.22))); } }
    // edge beams, both long sides and the end, in small cast sections
    [[PX0-.15,PX0+.25],[PX1-.25,PX1+.15]].forEach(([a,b])=>{ for(let z=PZ0;z<z1-.1;z+=2.3) bb(L,a,b,QY-.9,QY+.2,z+.03,Math.min(z1,z+2.3)-.03,shade(burnt?pick(cols):TIMB,.14)); }); if(z1>=PZ1-.1) for(let x=PX0;x<PX1-.1;x+=2.45) bb(L,x+.03,Math.min(PX1,x+2.45)-.03,QY-.9,QY+.2,PZ1-.25,PZ1+.15,shade(burnt?pick(cols):TIMB,.14)); }
  mesh(L);
  if(deck&&fit&&!burnt){ const F=[]; // fenders on the berth side, ladders, bollards, a kerb and rail on the open side
    for(let z=PZ0+2.4;z<deckTo-1;z+=4.0){ bb(F,PX0-.75,PX0-.15,.5,QY-.1,z-.45,z+.45,TIMB); bb(F,PX0-.85,PX0-.7,.7,QY-.3,z-.55,z+.55,PILE); }
    [2.2,11.8].forEach(z=>{ [-.4,.4].forEach(o=>bb(F,PX0-.3,PX0-.18,.2,QY+.9,z+o-.05,z+o+.05,TIMB)); for(let i=0;i<5;i++) bb(F,PX0-.3,PX0-.18,.3+i*.48,.38+i*.48,z-.4,z+.4,TIMB); });
    for(let z=PZ0+1.2;z<deckTo;z+=6.4){ c8(F,PX0+.7,QY+.05,z,.3,.55,[36,40,42]); c8(F,PX0+.7,QY+.55,z,.42,.14,[36,40,42]); }
    bb(F,PX1-.45,PX1-.1,QY+.05,QY+.3,PZ0,deckTo,TIMB); [.6,1.1].forEach(hh=>F.push([bg([PX1-.3,QY+hh,PZ0+.2],[PX1-.3,QY+hh,deckTo-.3],.05,.05,4),RAIL],[bg([PX0+.3,QY+hh,deckTo-.3],[PX1-.3,QY+hh,deckTo-.3],.06,.06,4),RAIL])); for(let z=PZ0+.2;z<deckTo;z+=2.2) F.push([bg([PX1-.3,QY,z],[PX1-.3,QY+1.1,z],.06,.06,4),RAIL]); for(let x=PX0+.3;x<PX1;x+=2.2) F.push([bg([x,QY,deckTo-.3],[x,QY+1.1,deckTo-.3],.06,.06,4),RAIL]);
    mesh(F); } }

// ---------- quayside jib crane: pedestal, slewing house, boom with a hook over the boat ----------
function jibCrane(H,x,z,yaw,{boom=1,load=1,tilt=0}={}){ const {mesh,bb,bg,shade,c8,group,add,merge,m,YEL,THREE}=H, g=group(x,QY,z); g.rotation.y=yaw; g.rotation.z=tilt; const L=[],Y=[224,162,40],DK=[52,56,58];
  L.push([new THREE.CylinderGeometry(.75,.9,4.4,14).translate(0,2.2,0),[214,218,218]],[new THREE.CylinderGeometry(1.1,1.1,.3,16).translate(0,.15,0),[150,150,146]],[new THREE.CylinderGeometry(1.0,1.0,.3,16).translate(0,4.5,0),DK]);
  L.push([new THREE.BoxGeometry(2.4,1.9,2.0).translate(.1,5.6,0),Y],[new THREE.BoxGeometry(.9,1.4,1.7).translate(-1.6,5.4,0),[70,74,76]],[new THREE.BoxGeometry(.08,.9,1.4).translate(1.33,5.9,0),[84,128,140]]);
  if(boom){ const a=[.6,5.4,0],b=[9.6,10.2,0]; [-.35,.35].forEach(o=>L.push([bg([a[0],a[1],o],[b[0],b[1],o*.4],.16,.12,4),Y])); for(let i=1;i<6;i++){ const t=i/6,p=a.map((v,k)=>v+(b[k]-v)*t); L.push([bg([p[0],p[1],-.3],[p[0],p[1],.3],.06,.06,4),Y],[bg([p[0],p[1],.3],[p[0]+1.4,p[1]+.75,-.3],.05,.05,4),Y]); }
    L.push([bg([-.4,6.6,0],[b[0],b[1],0],.04,.04,4),[40,40,40]],[bg([-1.2,5.0,0],[-.4,6.6,0],.12,.12,4),Y]);
    if(load){ L.push([bg([b[0],b[1],0],[b[0],5.6,0],.04,.04,4),[30,30,30]],[new THREE.BoxGeometry(.5,.6,.5).translate(b[0],5.4,0),Y]); // a stack of fish crates on the hook
      [[-.4,-.3],[.4,-.3],[-.4,.3],[.4,.3]].forEach(([dx,dz])=>L.push([bg([b[0],5.1,0],[b[0]+dx*1.6,4.1,dz*1.8],.03,.03,4),[30,30,30]])); for(let k=0;k<3;k++) for(let i=0;i<2;i++) for(let j=0;j<2;j++) L.push([new THREE.BoxGeometry(1.0,.38,.7).translate(b[0]-.5+i*1.04,3.9-k*.4,-.36+j*.74),k%2?[168,132,86]:[190,154,104]]); } }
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
  for(let i=0;i<N;i++) for(let k=0;k<3;k++){ const Q=(u,f)=>{ const p=P(u,1,1); return [p[0],p[1],f*p[2]*.94]; }, f0=-1+2*k/3,f1=-1+2*(k+1)/3; plate4(THREE,L,[Q(i/N,f0),Q((i+1)/N,f0),Q((i+1)/N,f1),Q(i/N,f1)],[0,1,0],.05,shade(burnt?pick(BURNT):[150,112,78],.16)); }
  if(sinkK<3) for(const s of [-1,1]) for(let i=0;i<N;i++){ const a=P(i/N,1,s),b=P((i+1)/N,1,s); plate4(THREE,L,[a,b,[b[0],b[1]+1.0,b[2]*.98],[a[0],a[1]+1.0,a[2]*.98]],[0,0,s],.06,shade(BC?BC():pick(HULLG),.1)); plate4(THREE,L,[[a[0],a[1]+.95,a[2]*.98],[b[0],b[1]+.95,b[2]*.98],[b[0],b[1]+1.15,b[2]*.98],[a[0],a[1]+1.15,a[2]*.98]],[0,1,0],.04,BC?BC():[232,186,62],.0); }
  G(L);
  if(state<1) return g;
  // superstructure: shelter deck forward, wheelhouse on top, mast and radar; all white plates with a dark window band
  const dk=x=>P((x-BT.x0)/(BT.x1-BT.x0),1,1)[1], W=[];
  const box=(x0,x1,y0,y1,hw,cols)=>{ S.push([new THREE.BoxGeometry(x1-x0-.1,y1-y0-.05,2*hw-.1).translate((x0+x1)/2,(y0+y1)/2,0),[90,96,100]]); for(let x=x0;x<x1-.1;x+=1.3) for(let y=y0;y<y1-.1;y+=1.4) [-1,1].forEach(s=>{ const a=Math.min(x1,x+1.3),b=Math.min(y1,y+1.4); S.push([new THREE.BoxGeometry(a-x-.08,b-y-.08,.12).translate((x+a)/2,(y+b)/2,s*hw),shade(BC?BC():pick(cols),.1)]); }); for(let z=-hw;z<hw-.1;z+=1.3) for(let y=y0;y<y1-.1;y+=1.4){ const a=Math.min(hw,z+1.3),b=Math.min(y1,y+1.4); S.push([new THREE.BoxGeometry(.12,b-y-.08,a-z-.08).translate(x1,(y+b)/2,(z+a)/2),shade(BC?BC():pick(cols),.1)],[new THREE.BoxGeometry(.12,b-y-.08,a-z-.08).translate(x0,(y+b)/2,(z+a)/2),shade(BC?BC():pick(cols),.1)]); } S.push([new THREE.BoxGeometry(x1-x0+.3,.18,2*hw+.3).translate((x0+x1)/2,y1+.09,0),[150,154,154]]); };
  const sy=dk(1.5); box(-.6,7.6,sy,sy+2.6,3.5,WHITE); const wy=sy+2.78; box(1.2,5.8,wy,wy+2.8,2.7,WHITE);
  if(!burnt){ W.push([new THREE.BoxGeometry(.14,1.0,5.0).translate(5.9,wy+1.75,0),[30,34,36]],[new THREE.BoxGeometry(4.2,1.0,.14).translate(3.5,wy+1.75,2.76),[30,34,36]],[new THREE.BoxGeometry(4.2,1.0,.14).translate(3.5,wy+1.75,-2.76),[30,34,36]]); for(let i=0;i<5;i++) W.push([new THREE.BoxGeometry(.06,.8,.82).translate(5.99,wy+1.75,-2+i*1.0),i===2?[196,160,92]:[84,128,140]]); for(let i=0;i<4;i++) W.push([new THREE.BoxGeometry(.8,.8,.06).translate(1.9+i*1.0,wy+1.75,2.84),i===1?[196,160,92]:[84,128,140]]); }
  { // yellow funnel behind the wheelhouse: white band, black cap
    const fx=.1,fy=sy+2.7; [[0,2.0,[226,178,58]],[2.0,.8,[218,170,52]],[2.8,.55,WHITE[1]],[3.35,.8,[226,178,58]],[4.15,.8,[36,38,42]]].forEach(([y,h,q])=>S.push([new THREE.CylinderGeometry(.92,.92,h,14).scale(1.15,1,1).translate(fx,fy+y+h/2,0),burnt?pick(BURNT):shade(q,.06)])); S.push([new THREE.CylinderGeometry(1.0,1.0,.14,14).scale(1.15,1,1).translate(fx,fy+5.0,0),[52,56,60]]); [-.35,.35].forEach(o=>S.push([bg([fx+o,fy+4.95,0],[fx+o-.25,fy+5.8,0],.13,.13,6),[70,74,78]])); }
  // mast with radar, lights and a yard; whaleback over the bow
  const my=wy+2.98; S.push([bg([3.2,my,0],[3.2,my+5.4,0],.12,.09,6),[226,228,226]],[bg([3.2,my+3.6,-1.5],[3.2,my+3.6,1.5],.06,.06,4),[226,228,226]],[new THREE.BoxGeometry(.4,.4,.4).translate(4.2,my+.2,0),[60,62,64]]);
  { const rg=group(4.2,my+.5,0,g); rg.name='radar'; add(merge([[new THREE.BoxGeometry(2.6,.16,.3),[40,42,44]]]),m.any,0,0,0,rg); }   // radar scanner, its own group so it can turn
  if(!burnt) add(new THREE.SphereGeometry(.18,8,6),m.lamp,3.2,my+5.5,0,g);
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

// ---------- fish hall: white walls on a granite foot, steep slate roof with dormers, chimneys on both gables, painted doors to the quay ----------
const CRH=5.8, CRF=C=>({x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CE,h:CRH,over:.6,kind:'gable',ax:'z',gable:'render',gcols:C.BLANC,mat:'slate',s:.8}), DZS=[-13.2,-7.6,-2.0], LUZ=[-14.6,-9.6,-4.6,.4,5.4];
const DHX=DZS.map(z=>[z-1.6,z+1.6,QY,QY+4.4]), WPX=[[3.4,QY+3.4],[6.4,QY+3.4]], WPZ=C=>C.grid([-15.4,-9.6],[QY+4.4]), DFZ=[-13.5,-11.5,QY,QY+3.2], STR=[CZ0+.5,-10.4,-4.8,.9,CZ1-.5];
function fishSign(H,F,s,y,k=1){ const S=[],q=[232,232,222]; F.bb(S,s-2.7*k,s+2.7*k,y-1.0*k,y+1.0*k,.12,.32,[34,74,56]); [[-1.6,1.0,-.3,.3],[-1.1,.7,-.5,.5],[-.6,.2,-.62,.62],[1.0,1.35,-.3,.3],[1.35,1.8,-.62,-.1],[1.35,1.8,.1,.62],[-2.0,-1.6,-.14,.14]].forEach(([a,b,u,v])=>F.bb(S,s+a*k,s+b*k,y+u*k,y+v*k,.32,.44,q)); F.bb(S,s-1.35*k,s-1.1*k,y+.02,y+.24*k,.44,.5,[34,74,56]); H.mesh(S,H.m.sign); }
function storeWalls(H,C,{front=1,to=CZ1,win=1}={}){ const {face}=H,FX=face('x',CX1),FZ=face('z',CZ1),g=q=>[q[0]-.4,q[1]+.4,q[2],q[3]+.5],pz=WPZ(C);
  breton(C,FX,CZ0,to,CE-.05,[...DHX.map(g),...C.holes(WPX,1.45,2.4)],STR.filter(s=>s<to)); if(win&&to>=CZ1) C.fenetres(FX,WPX,1.45,2.4,{q:GRN[2],shut:SHUT}); breton(C,C.flip(face('x',CX0)),CZ0,CZ1,CE-.05,[],[CZ0+.5,CZ1-.5]); breton(C,C.flip(face('z',CZ0)),CX0,CX1,CE-.05,[],[CX0+.5,CX1-.5]);
  if(front){ breton(C,FZ,CX0,CX1,CE-.05,[g(DFZ),...C.holes(pz,1.5,2.7)],[CX0+.5,CX1-.5]); C.fenetres(FZ,pz,1.5,2.7,{q:GRN[2],shut:SHUT,warm:.25}); plankdoor(H,C,FZ,DFZ,DOORQ[0]); } }
function coldStore(H,{walls=1,roof=1,doors=1,done=1}={}){ const C=FR(H),{m,block,face,mesh,bb,bg}=H, FX=face('x',CX1), FZ=face('z',CZ1), cx=(CX0+CX1)/2, W=C.WHITE, LT=[255,226,160];
  block(CX0+.1,CX1-.1,CZ0+.1,CZ1-.1,QY,CE,m.slab); if(walls) storeWalls(H,C,{front:doors});
  if(doors){ DHX.forEach((d,i)=>plankdoor(H,C,FX,d,DOORQ[i])); const L=[]; DHX.forEach(([a,b])=>FX.bb(L,a-.4,b+.4,QY-.3,QY+.1,0,1.0,[120,106,88]));
    // zinc canopy over the loading doors on white posts with braces
    const y=QY+5.2; [-15.8,-10.4,-4.8,.8].forEach(z=>{ bb(L,CX1+3.0,CX1+3.3,QY,y+.05,z-.15,z+.15,W); L.push([bg([CX1+3.15,y-1.2,z],[CX1+2.0,y+.15,z],.09,.09,4),W]); bb(L,CX1,CX1+3.3,y-.05,y+.15,z-.12,z+.12,W); }); bb(L,CX1+3.0,CX1+3.35,y-.1,y+.2,-16.2,1.2,W);
    mesh(L); C.seamroof({kind:'lean',A:[CX1+3.6,y+.1,1.5],B:[CX1+3.6,y+.1,-16.4],C:[CX1+.1,y+1.5,-16.4],D:[CX1+.1,y+1.5,1.5],mat:'zinc',cols:[[126,136,142],[116,126,133],[136,145,150]],band:0,s:.6});
    const Q=[]; DZS.forEach(z=>FX.bb(Q,z-.32,z+.32,QY+4.95,QY+5.05,.5,1.1,LT)); mesh(Q,m.sign);
    C.hsign(FX,4.9,QY+7.3,'CRIÉE',{size:1.45,pad:.5}); fishSign(H,FZ,cx,QY+8.0,.95); }
  if(roof){ const g=H.extrude([[CX0+.1,CE-.1],[CX1-.1,CE-.1],[cx,CE+CRH-.7]],CZ1-CZ0-.2,m.slab,0,H.root,0); g.position.z=(CZ0+CZ1)/2; C.seamroof(CRF(C)); if(done){ LUZ.forEach(z=>C.lucarne(CRF(C),'x+',z,{t:.1,w:1.6,h:2.2,top:'gable',q:GRN[2]})); [CZ1-.8,CZ0+.8].forEach(z=>C.cheminee(cx,z,CE+3.8,CE+CRH+2.4,{w:2.6,d:1.1,pots:4,cols:GRN})); } } }
// ---------- flake-ice tower: insulated shaft, ice plant on top, a boom and chute out over the boat ----------
const TBANDS=[QY+4.6,QY+10.4,QY+16.2], LY=TE+2.4, LOFT=C=>({x0:TX0+.3,x1:TX1-.3,z0:TZ0+.3,z1:TZ1-.3,y:LY,h:3.2,over:.6,kind:'hip',mat:'slate',fine:.75,s:.7});
function iceTower(H,{h=1,plant=1,boomOn=1,done=1}={}){ const C=FR(H),{m,block,face,mesh,bb,bg,shade,THREE,YEL}=H, top=QY+(TE-QY)*h, FX=face('x',TX1), FZ=face('z',TZ1), cz=(TZ0+TZ1)/2+.7, cx=(TX0+TX1)/2;
  block(TX0+.1,TX1-.1,TZ0+.1,TZ1-.1,QY,top,m.slab); const ys=[QY+6,QY+11.8].filter(y=>y+3<top), wx=ys.map(y=>[cz,y]), wz=[[cx,QY+6]].filter(q=>q[1]+3<top), hb={bands:TBANDS};
  const G={cols:GRN,len:1.35,h:.68}, dr=[TZ0+1.6,TZ1-1.6,QY,QY+3.1]; C.wall(FX,TZ0+.05,TZ1-.05,QY,top-.05,'granite',{...G,holes:[dr,...C.archholes(wx,1.7,3)]}); C.wall(FZ,TX0+.05,TX1-.05,QY,top-.05,'granite',{...G,holes:C.archholes(wz,1.7,3)}); C.wall(C.flip(face('x',TX0)),TZ0+.05,TZ1-.05,QY,top-.05,'granite',{...G,len:1.9}); C.wall(C.flip(face('z',TZ0)),TX0+.05,TX1-.05,QY,top-.05,'granite',{...G,len:1.9});
  C.archwins(FX,wx,1.7,3,{nx:2,ny:2,cols:GRN}); C.archwins(FZ,wz,1.7,3,{nx:2,ny:2,cols:GRN}); C.quoins(TX1,TZ1,QY,top-.8,1,1,{h:.68,l:1.2}); C.quoins(TX1,TZ0,QY,top-.8,1,-1,{h:.68,l:1.2}); C.quoins(TX0,TZ1,QY,top-.8,-1,1,{h:.68,l:1.2}); TBANDS.slice(1).filter(y=>y<top-1).forEach(y=>[[FX,TZ0,TZ1],[FZ,TX0,TX1]].forEach(([F,a,b])=>C.stringcourse(F,a,b,y,{h:.4,d:.42})));
  plankdoor(H,C,FX,[TZ0+1.9,TZ1-1.9,QY,QY+2.7],DOORQ[1]);
  { const L=[],z=TZ0+1.35; for(let y=QY+.4;y<top;y+=.55) bb(L,TX1+.45,TX1+.57,y,y+.08,z-.4,z+.4,[60,64,66]); [z-.42,z+.42].forEach(zz=>bb(L,TX1+.45,TX1+.55,QY,top+1,zz-.05,zz+.05,[60,64,66])); for(let y=QY+5;y<top-1;y+=5) bb(L,TX1+.2,TX1+1.2,y,y+.12,z-.7,z+.7,YEL); mesh(L); }
  if(h<1) return;
  C.cornice(FX,TZ0,TZ1,top+.15,{h:.9,d:.55,bs:.75,e1:1}); C.cornice(FZ,TX0,TX1,top+.15,{h:.9,d:.55,bs:.75,e1:1});
  if(plant){ // timber loft that houses the ice machine, painted dark red, under a steep slate cap with the team band
    const y=top, X=face('x',TX1-.3), Z=face('z',TZ1-.3), y1=LY, L=[]; block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,y,y1,m.slab); const wz2=[[cx,y+1.25]], wx2=[[(TZ0+TZ1)/2,y+1.25]], RB=[[142,52,42],[130,46,38],[152,60,48]]; C.boards(X,TZ0+.3,TZ1-.3,y,y1,{cols:RB,vert:1,holes:C.holes(wx2,1.6,1.3)}); C.boards(Z,TX0+.3,TX1-.3,y,y1,{cols:RB,vert:1,holes:C.holes(wz2,1.6,1.3)}); C.boards(C.flip(face('x',TX0+.3)),TZ0+.3,TZ1-.3,y,y1,{cols:RB,vert:1}); C.boards(C.flip(face('z',TZ0+.3)),TX0+.3,TX1-.3,y,y1,{cols:RB,vert:1}); C.fenetres(X,wx2,1.6,1.3,{style:'plain',q:C.WHITE,k:.8}); C.fenetres(Z,wz2,1.6,1.3,{style:'plain',q:C.WHITE,k:.8});
    [[X,TZ0+.3],[X,TZ1-.7],[Z,TX0+.3],[Z,TX1-.7]].forEach(([F,s])=>F.bb(L,s,s+.4,y,y1,0,.3,C.WHITE)); mesh(L); C.seamroof(LOFT(C)); C.epi(cx,LY+3.1,(TZ0+TZ1)/2,.5); }
  if(boomOn){ // ice boom: an enclosed conveyor gallery cantilevered toward the boat with stays, a telescopic chute at the end
    const by=top-5.4, z0=TZ1, z1=BZ-BL+6.4, ey=BF.P(.25,1,1)[1]+4.2, L=[];
    const c=(TX0+TX1)/2; tube(H,L,[c,by+.95,z0-.4],[c,ey+.95,z1],[.8,.72],[.8,.72],'z',PLANK,{seg:1.4,col:.8}); for(let k=1;k<4;k++){ const zz=z0+(z1-z0)*k/4,yy=by+(ey-by)*k/4; L.push([new THREE.BoxGeometry(2.5,.3,.3).translate(c,yy+2.0,zz),[122,132,138]]); }
    // stays from a short mast on the tower roof
    L.push([bg([c-.8,top,TZ1-1],[c-.8,top+3.6,TZ1-1],.12,.12,4),[200,204,204]],[bg([c+.8,top,TZ1-1],[c+.8,top+3.6,TZ1-1],.12,.12,4),[200,204,204]],[bg([c-.8,top+3.6,TZ1-1],[c-1,ey+1.9,z1-.5],.05,.05,4),[60,60,60]],[bg([c+.8,top+3.6,TZ1-1],[c+1,ey+1.9,z1-.5],.05,.05,4),[60,60,60]]);
    // chute: a short telescopic tube down toward the hatch
    L.push([bg([c,ey+.1,z1-.6],[c,ey-1.8,z1-.2],.45,.45,10),[170,176,178]],[bg([c,ey-1.8,z1-.2],[c,ey-3.0,z1],.36,.36,10),[150,156,158]]);
    for(let k=0;k<=8;k++){ const zz=z0+(z1-z0)*k/8,yy=by+(ey-by)*k/8; [-.85,.85].forEach(o=>L.push([bg([c+o,yy+1.75,zz],[c+o,yy+2.55,zz],.04,.04,4),RAIL])); } [-.85,.85].forEach(o=>L.push([bg([c+o,by+2.55,z0],[c+o,ey+2.55,z1],.05,.05,4),RAIL]));
    mesh(L); } }

// ---------- fish landing shelter on the pier: steel posts, a lapped mono-pitch roof rising to the sun, gutter with the team band ----------
const SX0=12.4, SX1=17.0, SZ0=1.6, SZ1=9.8, SL=QY+4.0, SHh=QY+5.0;
function pierShed(H,{roofOn=1}={}){ const C=FR(H),{mesh,bb,bg,m,trim,face}=H, L=[], ZS=[SZ0+.3,(SZ0+SZ1)/2,SZ1-.3], W=C.WHITE;
  ZS.forEach(z=>{ bb(L,SX0+.1,SX0+.4,QY,SHh,z-.15,z+.15,W); bb(L,SX1-.4,SX1-.1,QY,SL,z-.15,z+.15,W); L.push([bg([SX0+.25,SHh-.1,z],[SX1-.25,SL-.1,z],.14,.14,4),TIMB],[bg([SX1-.25,SL-1.2,z],[SX1-1.4,SL+.1,z],.09,.09,4),TIMB]); });
  [SX0+.25,SX1-.25].forEach((x,i)=>bb(L,x-.14,x+.14,(i?SL:SHh)-.35,(i?SL:SHh)-.05,SZ0,SZ1,TIMB)); for(let i=1;i<4;i++){ const x=SX0+i*(SX1-SX0)/4,y=SHh-(SHh-SL)*i/4; bb(L,x-.08,x+.08,y-.12,y+.06,SZ0-.3,SZ1+.3,TIMB); } mesh(L);
  if(!roofOn) return; C.seamroof({kind:'lean',A:[SX1+.5,SL,SZ1+.4],B:[SX1+.5,SL,SZ0-.4],C:[SX0-.4,SHh+.15,SZ0-.4],D:[SX0-.4,SHh+.15,SZ1+.4],mat:'slate',fine:.75,band:0,s:.6}); trim(face('x',SX1+.42),SZ0-.4,SZ1+.4,SL-.28,.3);
  const Q=[]; [SZ0+2.2,SZ1-2.2].forEach(z=>bb(Q,(SX0+SX1)/2-.4,(SX0+SX1)/2+.4,SL+.2,SL+.4,z-.25,z+.25,[255,226,160])); mesh(Q,m.sign); }
// ---------- pier-head light: red and white banded tower, gallery, lantern ----------
const LX=15.4, LZ=15.9, LH=9.6;
function pierLight(H,{top=1,burnt=0,stump=0}={}){ const {mesh,bb,bg,c8,add,m,THREE,shade}=H, L=[], R=burnt?[70,62,58]:[196,52,40], Wt=burnt?[96,92,88]:[232,234,232], h=stump?stump:LH;
  c8(L,LX,QY,LZ,1.4,.4,shade([170,168,162],.1),10); for(let y=0,i=0;y<h;y+=1.6,i++) c8(L,LX,QY+.4+y,LZ,1.0-y*.03,Math.min(1.6,h-y)-.04,i%2?R:Wt,10);
  if(!stump){ bb(L,LX+.85,LX+1.0,QY+.4,QY+2.4,LZ-.45,LZ+.45,[60,66,70]); }
  mesh(L); if(!top||stump) return;
  const T=[],y=QY+.4+LH; c8(T,LX,y,LZ,1.25,.18,[60,66,70],12); for(let i=0;i<10;i++){ const a=i/10*Math.PI*2; T.push([bg([LX+Math.cos(a)*1.15,y+.18,LZ+Math.sin(a)*1.15],[LX+Math.cos(a)*1.15,y+1.0,LZ+Math.sin(a)*1.15],.03,.03,4),[60,66,70]]); } c8(T,LX,y+.18,LZ,.55,.25,[60,66,70],10); mesh(T);
  add(new THREE.CylinderGeometry(.48,.48,1.0,10),m.lamp,LX,y+.95,LZ); add(new THREE.ConeGeometry(.72,.7,10),m.dark,LX,y+1.8,LZ); add(new THREE.CylinderGeometry(.06,.06,.8,5),m.dark,LX,y+2.4,LZ); }

registerBuilding({ id:'fr-dock', name:'French Fishing Dock', role:'Lands and stores the catch · 4 × 4 tiles', dist:104, ty:10, seed:63,
// in the game the quay crane with the crates on its hook slews to and fro over the trawler's deck, and the trawler's
// radar scanner turns (a half turn repeats, the bar is symmetric).
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('jibcrane').rotation.y+=.35*Math.sin(2*Math.PI*t); root.getObjectByName('radar').rotation.y=Math.PI*t; } },

build(H){
  const {m,mesh,bb,shade,pick,tufts,forklift,c8,bg,THREE}=H;
  quay(H); pier(H); coldStore(H); iceTower(H); icePlant(H); trawler(H);
  jibCrane(H,LQ[1]-1.8,-3.0,0).name='jibcrane'; jibCrane(H,LQ[1]-1.8,11.4,-.12,{load:0}); pierShed(H); pierLight(H);
  // props: fish crates stacked on the apron and the pier, net heaps with floats, pallets of ice
  { const P=[],crate=(x,y,z,q)=>{ P.push([new THREE.BoxGeometry(1.0,.38,.7).translate(x,y+.19,z),q]); P.push([new THREE.BoxGeometry(.9,.04,.6).translate(x,y+.38,z),q.map(v=>v*.8)]); }, CR=[[182,146,98],[168,132,86],[196,160,110]];
    const stackC=(x,z,n,k=2)=>{ for(let a=0;a<k;a++) for(let b=0;b<2;b++) for(let i=0;i<n-((a+b)%2);i++) crate(x+a*1.04,QY+i*.4,z+b*.74,CR[(i+a)%3]); };
    stackC(-6.6,-7.4,5); stackC(-6.6,1.6,4); stackC(-6.4,5.2,3,1); stackC(PX1-2.6,-6.6,4); stackC(PX1-2.6,4.2,5); stackC(PX1-2.6,15.2,3);
    // barrels with iron hoops
    [[-6.4,8.4],[-5.5,8.9],[-6.3,9.4],[PX1-1.6,11.6],[PX1-2.5,12.0]].forEach(([x,z])=>{ c8(P,x,QY,z,.44,1.15,shade([168,122,76],.14),12); [.2,.85].forEach(h=>c8(P,x,QY+h,z,.47,.1,[70,74,78],12)); });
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
  { const P=[]; for(let z=PZ0+1.2;z<=PZ1;z+=3.2){ const k=(z-PZ0)/(PZ1-PZ0); [PX0+.7,(PX0+PX1)/2,PX1-.7].forEach(x=>{ if(k<.75) c8(P,x,0,z,.42,QY-.55+(k>.5?1.4:0),shade(PILE,.16),10); }); } mesh(P); }
  // pile driver: crawler base, tall leader, hammer
  { const L=[],x=(PX0+PX1)/2,z=PZ1-3.6; bb(L,x-2.2,x+2.2,0,1.2,z-1.8,z+1.8,[224,162,40]); bb(L,x-2.4,x+2.4,0,.7,z-2.1,z-1.5,[40,40,40]); bb(L,x-2.4,x+2.4,0,.7,z+1.5,z+2.1,[40,40,40]); bb(L,x-1.4,x+.4,1.2,3.4,z-1.2,z+1.2,[224,162,40]);
    bb(L,x-.3,x+.3,1.2,5.4,z+1.4,z+2.0,[214,152,34]); bb(L,x-.5,x+.5,3.2,4.4,z+1.2,z+2.2,[52,56,58]); L.push([bg([x-1,3.4,z],[x,5.0,z+1.6],.12,.12,4),[214,152,34]]); c8(L,x,0,z+3.2,.42,1.8,PILE,10); mesh(L); }
  block(CX0,CX1,CZ0,CZ1,QY*.6,QY*.6+.4,m.slab); { const L=[]; for(let k=0;k<3;k++) for(let i=0;i<5-k;i++) L.push([bg([-14.6,QY*.6+.68+k*.46,-4+i*.56+k*.28],[-8.2,QY*.6+.68+k*.46,-4+i*.56+k*.28],.27,.27,8),shade([170,118,70],.2)]); for(let k=0;k<5;k++) for(let i=0;i<5;i++) bb(L,-14,-9,QY*.6+.42+k*.24,QY*.6+.62+k*.24,-12.6+i*.5,-12.14+i*.5,shade(PLANK[i%4],.16)); mesh(L); }
  siteboard(PX1-.8,-6.2,0);
},

// 2: quay finished, the pier deck half laid, cold store and ice tower framed with the first insulated panels
build2(H){
  const {m,block,face,skin,steelframe,scaffold,siteboard,mesh,bb,shade,pick}=H, wp=0;
  quay(H); pier(H,{deckTo:4.4,fit:0});
  const C=FR(H), WD=C.WOOD;
  block(CX0,CX1,CZ0,CZ1,QY,QY+.4,m.slab); steelframe(CX0+.3,CX1-.3,CZ0+.3,CZ1-.3,CE,{nx:2,nz:5,floors:3,cols:WD}); block(CX1-.5,CX1-.05,CZ0+.1,-4.2,QY+.4,QY+4.4,m.black); C.wall(face('x',CX1),CZ0+.05,-4,QY+.4,QY+6.6,'granite',{cols:GRN,tw:1.5,th:1.05,holes:DHX.slice(0,2),top:s=>s<-10?QY+6.6:QY+4.6}); scaffold(face('x',CX1),-4,CZ1-.2,CE-QY-1); C.roofframe({...CRF(C),step:2});
  // ice tower: brick shaft half laid, timber inside; ice house up to the window heads
  block(TX0,TX1,TZ0,TZ1,QY,QY+.4,m.slab); steelframe(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,TE*.8,{nx:1,nz:1,floors:5,cols:WD}); block(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,QY,QY+9,m.black); { const F=face('x',TX1),G=face('z',TZ1),wx=[[(TZ0+TZ1)/2+.7,QY+6]],wz=[[(TX0+TX1)/2,QY+6]],o={cols:GRN,len:1.35,h:.68}; C.brick(F,TZ0+.05,TZ1-.05,QY+.4,QY+10.4,{...o,holes:[[TZ0+1.6,TZ1-1.6,QY,QY+3.1],...C.archholes(wx,1.7,3)],top:s=>QY+9.6+(s-TZ0)*.15}); C.brick(G,TX0+.05,TX1-.05,QY+.4,QY+10.4,{...o,holes:C.archholes(wz,1.7,3),top:s=>QY+10.4-(s-TX0)*.2}); C.brick(C.flip(face('x',TX0)),TZ0,TZ1,QY+.4,QY+9,{cols:GRN,len:1.8,h:.68}); C.brick(C.flip(face('z',TZ0)),TX0,TX1,QY+.4,QY+9,{cols:GRN,len:1.8,h:.68}); C.archwins(F,wx,1.7,3,{glass:0,cols:GRN}); C.archwins(G,wz,1.7,3,{glass:0,cols:GRN}); }
  block(IX0,IX1,IZ0,IZ1,QY,QY+.4,m.slab); block(IX0+.2,IX1-.2,IZ0+.2,IZ1-.2,QY,QY+3.0,m.black); { const X=face('x',IX1),Z=face('z',IZ1); C.wall(X,IZ0,IZ1,QY+.4,QY+3.4,'granite',{cols:GRN,holes:[IDX]}); C.wall(Z,IX0,IX1,QY+.4,QY+3.4,'granite',{cols:GRN,holes:[IDZ]}); } steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:3,nz:1,floors:1,cols:WD}); C.roofframe({...IRF(C),step:2});
  jibCrane(H,LQ[1]-1.8,-3.0,0,{boom:0});
  siteboard(PX1-.8,-6.2,QY);
},

// 3: pier finished, cold store closed but for the front end and roof plant, ice tower clad without its boom, a crane still missing
build3(H){
  const {m,block,face,skin,glaze,scaffold,siteboard,steelframe,mesh,bb,shade}=H;
  quay(H); pier(H);
  coldStore(H,{roof:0,doors:0}); { const C=FR(H),L=[],F=face('z',CZ1); F.bb(L,CX0+.1,CX1-.1,QY,CE-.1,-.4,.02,[34,36,38]); for(let i=0;i<=4;i++) F.bb(L,CX0+.2+i*(CX1-CX0-.8)/4,CX0+.6+i*(CX1-CX0-.8)/4,QY,CE,0,.2,shade(C.WOOD[i%3],.1)); [QY+4,QY+7.6].forEach(y=>F.bb(L,CX0,CX1,y,y+.3,0,.24,C.WOOD[0])); DHX.forEach(d=>face('x',CX1).bb(L,...d,0,.05,[26,28,30])); mesh(L); C.roofframe({...CRF(C),part:.5,step:1.8}); } scaffold(face('z',CZ1),CX0+.2,CX1-.2,CE-QY-1);
  iceTower(H,{boomOn:0,plant:0}); icePlant(H,{done:0,roof:0}); FR(H).roofframe({...IRF(FR(H)),step:1.8}); scaffold(face('z',IZ1),IX0+.4,IX1-.4,IE-QY-1);
  jibCrane(H,LQ[1]-1.8,-3.0,0,{load:0}); pierShed(H,{roofOn:0}); pierLight(H,{top:0});
  siteboard(PX1-.8,-6.2,QY);
},

// 1: just hit: the trawler burnt and sinking at her berth, the ice tower snapped with its boom hanging, the cold store roof gone, a pier span collapsed
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,c8}=H;
  scorch(BQ[0],BQ[1],BQ[2],LQ[3]); quay(H,{burnt:0}); sootAt(H,-7.4,BQ[1],BQ[2],BQ[3],QY+.1,30); sootAt(H,LQ[0],LQ[1],BQ[3],LQ[3],QY+.1,20);
  pier(H,{deckTo:6.0,burnt:0}); { const L=[]; for(let i=0;i<4;i++) bb(L,PX0+i*1.9,PX0+(i+1)*1.9-.1,0,QY*.6,8+i*.2,10.4+i*.3,shade(pick(BURNT),.2)); L.push([bg([PX0+.6,QY,6.2],[PX1-1,.4,12.2],.5,.5,4),shade([140,138,132],.1)]); for(let x=PX0;x<PX1-.1;x+=2.45) bb(L,x+.05,Math.min(PX1,x+2.45)-.05,QY-.45,QY+.05,13.2,PZ1,shade(pick(BURNT),.2)); mesh(L); }
  trawler(H,{burnt:1,sinkK:2,list:.1});
  block(CX0,CX1,CZ0,CZ1,QY,QY+.3,m.rub); steelframe(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,CE,{nx:2,nz:5,floors:3,upto:.62,cols:[[84,70,62],[70,60,54]],brace:0});
  const C=FR(H); { const hx=DZS.map(z=>[z-1.7,z+1.7,QY,QY+4.4]), G=(F,s0,s1,f,holes=[])=>C.brokenwall(F,s0,s1,s=>Math.max(0,f(s))+QY,{y0:QY,...BLW,holes}); G(face('x',CX1),CZ0,CZ1,s=>8.2-Math.abs(s+9)*.4,hx); G(face('z',CZ1),CX0,CX1,s=>5.5-(s-CX0)*.3); G(C.flip(face('x',CX0+.4)),CZ0,CZ1,s=>8); G(C.flip(face('z',CZ0+.4)),CX0,CX1,s=>8.4); C.chaine(face('x',CX1),STR.slice(0,3),QY+.2,QY+5,{w:1.1,d:.44,h:.66,q:[132,127,122]}); }
  trim(face('x',CX1),-16,-9.6,QY+6.0,.3); C.brokenroof({...CRF(C),z1:-2,y:CE-2.2,h:5,gable:0,keep:.5,drop:5}); C.tilefall(CX0+1,CX1-1,-2,CZ1-1,50,'slate',QY+2.6); C.cheminee((CX0+CX1)/2,CZ0+.8,QY+.2,CE+CRH-1,{w:2.6,d:1.1,cols:GRN,burnt:1}); heap(H,CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,QY,3.0,170,{ember:.1});
  // ice tower: shaft snapped two thirds up; boom fallen across the stern of the boat
  block(TX0+.1,TX1-.1,TZ0+.1,TZ1-.1,QY,QY+12.4,m.rub); { const o={kind:'granite',y0:QY}; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>QY+13+(s-TZ0)*.9,{...o,holes:C.archholes([[(TZ0+TZ1)/2+.7,QY+6]],1.7,3)}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>QY+14.8-(s-TX0)*.5,{...o,holes:C.archholes([[(TX0+TX1)/2,QY+6]],1.7,3)}); C.brokenwall(C.flip(face('x',TX0)),TZ0,TZ1,s=>QY+14,o); C.brokenwall(C.flip(face('z',TZ0)),TX0,TX1,s=>QY+15,o); }
  { const L=[],c=(TX0+TX1)/2; L.push([bg([c,QY+13,TZ1],[c+1.4,1.4,TZ1+9.4],1.0,1.0,4),shade(pick(BURNT),.2)]); mesh(L); }
  heap(H,-6.6,TX0,-8.4,-2,QY,1.2,40,{ember:.1});
  // ice plant hall: walls torn down to the door heads; one jib crane with its boom broken onto the boat, the other a stump
  block(IX0,IX1,IZ0,IZ1,QY,QY+.3,m.rub); C.brokenwall(face('x',IX1),IZ0,IZ1,s=>QY+5.6-Math.abs(s+14)*.4,{...BLW,y0:QY,holes:[IDX]}); C.brokenwall(face('z',IZ1),IX0,IX1,s=>QY+4.6+Math.sin(s)*.8,{...BLW,y0:QY,holes:[IDZ]}); C.brokenwall(C.flip(face('z',IZ0+.4)),IX0,IX1,s=>QY+6,{...BLW,y0:QY}); C.brokenroof({...IRF(C),x0:IX0+4,y:IE-1.2,h:3.6,gable:0,keep:.45,drop:3.5}); heap(H,IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,QY,1.8,60,{ember:.1});
  jibCrane(H,LQ[1]-1.8,-3.0,0,{boom:0}); { const L=[],x=LQ[1]-1.8; L.push([bg([x+.6,QY+5.4,-3.2],[x+5.4,QY+3.4,-3.6],.16,.12,4),[150,112,40]],[bg([x+5.4,QY+3.4,-3.6],[x+8.6,QY+.8,-4.2],.14,.12,4),[140,104,38]]); c8(L,x,QY,11.4,.85,1.4,[120,118,114],12); mesh(L); }
  // fish shelter: two posts left standing, its roof torn off and hanging; pier light snapped, the lantern section lying on the deck
  { const L=[]; [SZ0+.3,(SZ0+SZ1)/2].forEach((z,i)=>bb(L,SX1-.4,SX1-.1,QY,SHh-(i?1.8:.4),z-.15,z+.15,[70,66,62])); L.push([bg([SX1-.25,SHh-.5,SZ0+.3],[SX0+.6,QY+.4,SZ0+2.6],.14,.14,4),[84,80,76]]); for(let i=0;i<3;i++) L.push([H.at(H.GEO(1.3,.18,2.2),SX0+1.8+i*.9,QY+.5+i*.55,SZ0+1.4+i*.2,.2,0,.5),shade(pick(BURNT),.2)]); mesh(L); }
  pierLight(H,{stump:2.8,burnt:1}); { const L=[]; L.push([bg([LX-.6,QY+.75,LZ-.4],[LX-4.6,QY+.7,LZ-2.2],.7,.66,10),[120,56,46]],[bg([LX-4.6,QY+.7,LZ-2.2],[LX-5.6,QY+.75,LZ-2.7],.5,.5,10),[64,60,58]]); mesh(L); }
},

// 2: low heap: the quay remains, pile stumps with a few slabs, the burnt trawler's hull settled low with her A-frame lying across
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,c8}=H;
  scorch(BQ[0],BQ[1],BQ[2],LQ[3]); quay(H,{h:.9}); sootAt(H,BQ[0],BQ[1],BQ[2],BQ[3],QY*.9+.1,50); sootAt(H,LQ[0],LQ[1],BQ[3],LQ[3],QY*.9+.1,30);
  { const P=[]; for(let z=PZ0+1.2;z<=PZ1;z+=3.2) [PX0+.7,(PX0+PX1)/2,PX1-.7].forEach(x=>c8(P,x,0,z,.42,.6+H.R()*1.4,shade([92,74,56],.2),10)); for(let i=0;i<5;i++) bb(P,PX0+H.R()*3,PX0+3+H.R()*3,0,.6+H.R()*.8,PZ0+i*5,PZ0+i*5+2.4,shade(pick(BURNT),.2)); c8(P,LX,0,LZ,1.0,QY+.6,[112,104,98],10); c8(P,LX-.2,QY+.6,LZ,.78,.7,[120,56,46],10); mesh(P); }
  trawler(H,{burnt:1,sinkK:3,list:.14,state:0});
  { const L=[]; L.push([bg([BX-3,.6,BZ-BL+1],[BX+3.4,1.4,BZ-BL+5],.24,.2,6),[120,70,40]],[bg([BX+3.4,1.4,BZ-BL+5],[BX+4.4,.4,BZ-BL+8],.24,.2,6),[120,70,40]]); mesh(L); }
  block(CX0,CX1,CZ0,CZ1,QY,QY+.3,m.rub); const C=FR(H); C.brokenwall(face('x',CX1),CZ0,CZ1,s=>QY+1.5+Math.sin(s)*.6,{y0:QY,...BLW}); C.brokenwall(C.flip(face('z',CZ0+.4)),CX0,CX1,s=>QY+2.2,{...BLW,y0:QY}); C.tilefall(CX0+1,CX1-1,CZ0+1,CZ1-1,90,'slate',QY+2.2); C.tilefall(IX0,IX1-1,IZ0+1,IZ1,36,'slate',QY+1.7); heap(H,CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,QY,2.4,220);
  block(TX0,TX1,TZ0,TZ1,QY,QY+1.8,m.rub); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>QY+2.6+Math.sin(s*2)*.5,{kind:'granite',y0:QY}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>QY+2.4+Math.sin(s*2)*.5,{kind:'granite',y0:QY}); heap(H,TX0-1,IX1,TZ0,TZ1+3,QY,2.0,120); heap(H,LQ[0]+1,LQ[1]-1,CZ1,LQ[3]-1,QY,1.0,60);
}});
}
