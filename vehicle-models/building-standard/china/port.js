// Chinese naval yard (cn-port), 4 × 4 tiles: the same plan as `port`. Kept: the stepped dry dock with a warship on keel blocks, the goliath
// crane lowering the funnel block (same named parts `load`, `ropes` and the same motion), the long plate shop, the pump house with its tower.
// Chinese: the crane is red with 海军船厂 (navy shipyard) along the girder; the plate shop's curved roof is grey-green with red ribs and stands
// inside a tiled eave with upturned corners; the pump house has a tiled eave, a red door with a small tiled roof, and the tower a tiled hip roof
// with a second eave; cream walls and warm stone dock; the ship is a Type 054A frigate with sloped sides, enclosed mast, radar ball and gun.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const DX0=-18.5, DX1=18.5, HX=-16.6, GX=15.6;            // dock: ends, inside of the head wall, inside of the caisson gate
const FQ=[-6.2,-4.0], FQH=5.6;                           // far service quay (crane rail) and its height
const COP=2.8;                                           // coping height of the dock rim
const FW=[-4.0,-1.6], NW=[10.8,13.6];                    // far and near dock walls (with their stepped altars)
const FL0=-1.6, FL1=10.8, FLY=.35;                       // dock floor between the altars
const HZC=4.6, HB=4.2, KY=1.3, HD=6.2;                  // hull: centre line, half beam, keel height, depth to deck
const HX0=-15.4, HX1=12.8;                               // hull: transom and stem head
const SX0=-18.0, SX1=3.6, SZ0=-18.5, SZ1=-7.4, SE=11, SR=4.4;  // plate shop: box, eaves, vault rise
const PX0=10.6, PX1=18.0, PZ0=-18.5, PZ1=-8.6, PE=6.4;   // pump house
const TX0=12.0, TX1=16.4, TZ0=-14.0, TZ1=-9.6, TE=15.2;  // control tower on the pump house
const CX=-5.0, CY=26.4, RZ=[-5.1,12.6], RY=[FQH,COP];     // goliath crane: line, girder underside, rails (z) and their heights
const CRANE_Z=[-7.2,15.2];                               // girder ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const GREY=[[170,178,180],[162,170,173],[178,186,187],[155,163,167],[173,181,182]], RED=[[146,60,48],[136,54,44],[156,66,52]], PRIM=[[168,86,54],[156,78,50],[178,94,60]];
const YELS=[[158,54,40],[148,47,35],[168,62,46],[152,50,38]], WHT=[[214,220,222],[204,210,213],[222,226,226]];

// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  shop:{x0:SX0,x1:SX1,z0:SZ0,z1:SZ1,y:SE,h:1.6,run:1.7,over:.8,lift:1.0,flare:.15,kind:'skirt',tw:1.05,th:1.05,...g},
  pump:{x0:PX0,x1:PX1,z0:PZ0,z1:PZ1,y:PE,h:1.1,run:1.2,over:.7,lift:.7,flare:.1,kind:'skirt',tw:.95,th:.95,rs:.8,...g},
  tier:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TE-1.5,h:1.4,run:.1,over:1.5,lift:.7,flare:.1,kind:'skirt',deck:0,tw:.9,th:.9,rs:.8,...g},
  cab:{x0:TX0-.4,x1:TX1+.4,z0:TZ0-.4,z1:TZ1+.4,y:TE+3.3,h:2.9,over:1.1,lift:1.0,flare:.12,kind:'hip',tw:.95,th:.95,rs:.85,...g} }; };
const VX0=SX0+1.7, VX1=SX1-1.7, VZ0=SZ0+1.8, VZ1=SZ1-1.8, VE=SE+1.45, VR=3.0, VC=(SZ0+SZ1)/2;   // the shop's curved roof, inside its eave
const varc=z=>VE+VR*Math.sqrt(Math.max(0,1-((z-VC)/((VZ1-VZ0)/2))**2));
const GVAULT=[[104,120,112],[94,110,102],[114,130,121],[86,102,95]], STONE=[[190,180,158],[180,170,148],[200,190,168],[172,162,141]], BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];

// triangle and quad writers that face the outward reference r
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
// one lapped plate between four surface corners, lifted off along its normal, with a thin edge so it catches light
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }

// ---------- the hull: lofted frigate form, raked and flared bow, bulb, transom stern, round bilge ----------
const HULL={x0:HX0,x1:HX1,y0:KY,D:HD,B:HB,zc:HZC,tt:.46,trake:.8,run:3.6,rake:4.4,ub:.44,us:.14,sb:.86,flare:.2,sheer:1.9};
const TL=[0,.14,.29,.4,.47,.65,.83,1];                    // strake lines; .40–.47 is the black boot top
function hullForm(o){ const xs=t=>t>=o.tt?o.x0-(t-o.tt)*o.trake:o.x0+o.run*Math.pow((o.tt-t)/o.tt,1.5), xb=t=>o.x1-o.rake*Math.pow(1-t,2.2);
  const hb=(u,t)=>{ const w=sm(o.ub,1,u),plan=Math.pow(Math.max(0,Math.cos(w*Math.PI/2)),.85+.7*(1-t)),sbe=o.sb*sm(.05,o.tt,t),st=sbe+(1-sbe)*sm(0,o.us,u),bil=.22+.78*Math.sin(Math.min(1,t/.42)*Math.PI/2),sec=bil+(Math.pow(t,.7)-bil)*w; return o.B*plan*st*sec*(1+o.flare*w*t); };
  const P=(u,t,s)=>[xs(t)+(xb(t)-xs(t))*u,o.y0+t*o.D+o.sheer*t*sm(.55,1,u),o.zc+s*hb(u,t)];
  return {xs,xb,hb,P}; }
const HF=hullForm(HULL);
// draws the hull: dark core, plates where plated(u0,u1,row,side) says, optional deck plates up to tTop
function drawHull(H,{plated=()=>1,col,N=13,tTop=1,deck=1,burnt=0}={}){ const {THREE,add,m,shade,pick,mesh}=H, {P}=HF, Ts=TL.filter(t=>t<=tTop+1e-6), M=Ts.length-1, core=[], L=[];
  for(const s of [-1,1]) for(let i=0;i<N;i++) for(let j=0;j<M;j++) quad(core,P(i/N,Ts[j],s),P((i+1)/N,Ts[j],s),P((i+1)/N,Ts[j+1],s),P(i/N,Ts[j+1],s),[0,0,s]);
  for(let i=0;i<N;i++){ quad(core,P(i/N,0,-1),P((i+1)/N,0,-1),P((i+1)/N,0,1),P(i/N,0,1),[0,-1,0]); const t=Ts[M]; quad(core,P(i/N,t,-1),P((i+1)/N,t,-1),P((i+1)/N,t,1),P(i/N,t,1),[0,1,0]); }
  for(let j=0;j<M;j++) quad(core,P(0,Ts[j],-1),P(0,Ts[j],1),P(0,Ts[j+1],1),P(0,Ts[j+1],-1),[-1,0,0]);
  add(geo(THREE,core),burnt?m.rub:m.dark);
  if(tTop>=.3&&!burnt){ const x=HF.xb(.13),g=new THREE.SphereGeometry(1,12,8).toNonIndexed(); g.scale(2.3,1.05,1.1); g.translate(x+.2,HULL.y0+.13*HULL.D,HULL.zc); g.computeVertexNormals(); mesh([[g,RED[0]]]); }
  const C=col||((j,u)=>j<3?pick(RED):j===3?[40,42,44]:pick(GREY));
  for(const s of [-1,1]) for(let j=0;j<M;j++){ const sh=j%2?.5:0; for(let i=-1;i<N;i++){ const u0=Math.max(0,(i+sh)/N),u1=Math.min(1,(i+1+sh)/N); if(u1-u0<.25/N||!plated(u0,u1,j,s)) continue; plate4(THREE,L,[P(u0,Ts[j],s),P(u1,Ts[j],s),P(u1,Ts[j+1],s),P(u0,Ts[j+1],s)],[0,0,s],.09+H.R()*.05,shade(C(j,u0,s),.16)); } }
  // transom: grey plates
  for(let j=3;j<M;j++){ const t0=Ts[j],t1=Ts[j+1],a=P(0,t0,-1),b=P(0,t0,1),c=P(0,t1,1),d=P(0,t1,-1); for(let k=0;k<3;k++){ const f0=k/3,f1=(k+1)/3,lz=(A,B,f)=>A.map((v,i)=>v+(B[i]-v)*f); if(plated(0,.02,j,0)) plate4(THREE,L,[lz(a,b,f0),lz(a,b,f1),lz(d,c,f1),lz(d,c,f0)],[-1,0,0],.08,shade(burnt?pick(H.BURNT):j===3?[40,42,44]:pick(GREY),.16)); } }
  if(deck&&tTop>=1) for(let i=0;i<N;i++) for(let k=0;k<4;k++){ const u0=i/N,u1=(i+1)/N,f0=-1+k/2,f1=-1+(k+1)/2,Q=(u,f)=>{ const p=P(u,1,1); return [p[0],p[1],HULL.zc+f*(p[2]-HULL.zc)]; }; plate4(THREE,L,[Q(u0,f0),Q(u1,f0),Q(u1,f1),Q(u0,f1)],[0,1,0],.06,shade(burnt?pick(H.BURNT):[98,104,108],.14)); }
  if(L.length) mesh(L); }
// ribs and stringers that show the hull form while it is still being framed
function ribs(H,{from=0,to=1,step=1.6,q=PRIM,tTop=1,deck=1,r=.15}={}){ const {bg,shade,pick,mesh}=H,{P}=HF,L=[],len=HULL.x1-HULL.x0,n=Math.max(1,Math.round((to-from)*len/step));
  for(let k=0;k<=n;k++){ const u=from+(to-from)*k/n; for(const s of [-1,1]){ let a=P(u,0,s); for(let j=1;j<=8;j++){ const t=tTop*j/8,b=P(u,t,s); L.push([bg(a,b,r,r,4),shade(pick(q),.15)]); a=b; } } if(deck) L.push([bg(P(u,tTop,-1),P(u,tTop,1),r*.9,r*.9,4),shade(pick(q),.15)]); L.push([bg(P(u,0,-1),P(u,0,1),r,r,4),shade(pick(q),.15)]); }
  for(const t of [0,.3,.62,tTop].filter(t=>t<=tTop)) for(const s of (t?[-1,1]:[0])){ let a=P(from,t,s||1); if(!s) a=[a[0],a[1],HULL.zc]; for(let k=1;k<=n;k++){ const u=from+(to-from)*k/n; let b=P(u,t,s||1); if(!s) b=[b[0],b[1],HULL.zc]; L.push([bg(a,b,r*.8,r*.8,4),shade(pick(q),.15)]); a=b; } }
  mesh(L); }

// ---------- a tapered box member clad in small panels (crane legs and girder) ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  const faces=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; faces.forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- the dry dock: far quay, stepped walls, lit floor, head wall, caisson gate ----------
function dock(H,{h=1,gate=1,lamps=1,rails=1,burnt=0}={}){ const {m,block,face,skin,CONC,mesh,bb,shade,pick,c8,bg,hazard,STEEL,YEL}=H, panels={tw:2.3,th:1.5,cols:burnt?H.BURNT:STONE,mt:m.any}, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  const Y=v=>Math.max(.4,v*h), L=[], conc=()=>shade(pick(burnt?H.BURNT:STONE),.16);
  block(DX0,DX1,FQ[0],NW[1],0,FLY,m.slab);
  // far side: service quay, coping, two altars; near side: coping and two altars
  const steps=[[FW[0],FW[0]+1.3,COP],[FW[0]+1.3,FW[0]+1.95,COP-1.05],[FW[0]+1.95,FW[1],COP-2.0],[NW[0],NW[0]+.6,COP-2.0],[NW[0]+.6,NW[0]+1.25,COP-1.05],[NW[0]+1.25,NW[1],COP]];
  steps.forEach(([a,b,y])=>{ block(HX-.01,GX+.01,a,b,FLY,Y(y),m.slab); for(let x=HX;x<GX-.1;x+=2.3) bb(L,x+.05,Math.min(GX,x+2.3)-.05,Y(y),Y(y)+.1,a+.05,b-.05,conc()); });
  block(DX0,HX,FQ[1],NW[1],FLY,Y(COP),m.slab); block(GX,DX1,FQ[1],FW[1],FLY,Y(COP),m.slab); block(GX,DX1,NW[0],NW[1],FLY,Y(COP),m.slab); block(DX0,DX1,FQ[0],FQ[1],FLY,Y(FQH),m.slab);
  for(let z=FQ[1];z<NW[1]-.1;z+=2.3) bb(L,DX0+.05,HX-.05,Y(COP),Y(COP)+.1,z+.05,Math.min(NW[1],z+2.3)-.05,conc());
  for(let x=DX0;x<DX1-.1;x+=2.3) bb(L,x+.05,Math.min(DX1,x+2.3)-.05,Y(FQH),Y(FQH)+.1,FQ[0]+.05,FQ[1]-.05,conc());
  // concrete panels on the outer faces
  skin(face('z',NW[1]),DX0+.1,DX1-.1,.05,Y(COP),panels); skin(face('x',DX1),NW[0]+.1,NW[1]-.1,.05,Y(COP),panels); skin(face('x',DX1),FQ[1]+.1,FW[1]-.1,.05,Y(COP),panels); skin(face('x',DX1),FQ[0]+.1,FQ[1]-.1,.05,Y(FQH),panels);
  skin(flip(face('x',DX0)),FQ[0]+.1,NW[1]-.1,.05,Y(COP),panels); skin(face('z',FQ[1]),DX0+.1,DX1-.1,Y(COP),Y(FQH),panels); skin(flip(face('z',FQ[0])),DX0+.1,DX1-.1,.05,Y(FQH),panels);
  skin(face('x',HX),FW[1]+.1,NW[0]-.1,FLY,Y(COP),panels);
  // floor: pale fresh concrete in bays, with the centre keel track and a drain each side
  for(let x=HX;x<GX-.1;x+=2.4) for(let k=0;k<5;k++){ const z0=FL0+k*(FL1-FL0)/5,z1=z0+(FL1-FL0)/5; bb(L,x+.05,Math.min(GX,x+2.4)-.05,FLY,FLY+.08,z0+.05,z1-.05,shade(k===2?[176,176,170]:[150,152,150],.12)); }
  [FL0+.3,FL1-.3].forEach(z=>bb(L,HX,GX,FLY,FLY+.1,z-.18,z+.18,[40,44,46]));
  mesh(L);
  if(lamps&&h>=1){ const Q=[],D=[]; for(let x=HX+2;x<GX-1;x+=4.2){ [FL0,FL1].forEach((z,k)=>{ const y=COP-2.0; bb(D,x-.5,x+.5,y+.02,y+.3,k?z:z-.4,k?z+.4:z,[52,60,66]); bb(Q,x-.42,x+.42,y+.04,y+.26,k?z-.05:z-.36,k?z+.36:z+.05,[255,226,160]); }); bb(D,x-.4,x+.4,FQH-1.2,FQH-.6,FQ[1],FQ[1]+.5,[52,60,66]); bb(Q,x-.34,x+.34,FQH-1.18,FQH-.62,FQ[1]+.5,FQ[1]+.56,[255,226,160]); } mesh(D); mesh(Q,m.sign); }
  if(gate){ const G=[]; // caisson gate: ribbed steel box in the sea end, walkway with hazard edge
    bb(G,GX,GX+1.6,FLY,COP+.4,FW[1],NW[0],[88,98,104]); for(let i=0;i<=8;i++){ const z=FW[1]+.3+i*(NW[0]-FW[1]-.6)/8; bb(G,GX-.4,GX,FLY,COP+.3,z-.2,z+.2,STEEL[i%3]); bb(G,GX+1.6,GX+1.95,FLY,COP+.3,z-.2,z+.2,STEEL[(i+1)%3]); }
    [1.1,2.1].forEach(y=>{ bb(G,GX-.38,GX,y,y+.2,FW[1],NW[0],STEEL[1]); bb(G,GX+1.6,GX+1.92,y,y+.2,FW[1],NW[0],STEEL[1]); });
    for(let z=FW[1]+.1;z<NW[0]-.1;z+=1.3){ bb(G,GX-.4,GX+1.95,COP+.4,COP+.52,z+.04,Math.min(NW[0],z+1.3)-.04,shade([120,126,128],.14)); }
    [GX-.35,GX+1.9].forEach(x=>{ [.55,1.05].forEach(y=>G.push([bg([x,COP+.4+y,FW[1]],[x,COP+.4+y,NW[0]],.05,.05,4),YEL])); for(let z=FW[1]+.2;z<NW[0];z+=1.8) G.push([bg([x,COP+.4,z],[x,COP+1.45,z],.05,.05,4),YEL]); });
    mesh(G); hazard(face('x',GX+1.95),FW[1],NW[0],COP-.2,COP+.4,0,.08,0); }
  if(rails){ const R=[]; [[RZ[0],FQH],[RZ[1],COP]].forEach(([z,y])=>{ bb(R,DX0+.4,DX1-.4,Y(y),Y(y)+.18,z-.55,z+.55,[132,134,132]); bb(R,DX0+.4,DX1-.4,Y(y)+.18,Y(y)+.4,z-.1,z+.1,[78,84,88]); }); mesh(R); } }

// yellow edge rails and bollards along both dock edges
function dockRails(H){ const {mesh,bg,c8,bb,YEL}=H,B=[]; [[FW[0]+.25,COP],[NW[0]+1.5,COP]].forEach(([z,y],k)=>{ for(let x=DX0+3;x<DX1-2;x+=6.4){ c8(B,x,y,k?NW[1]-.6:FW[0]+.8,.3,.55,[38,42,44]); c8(B,x,y+.5,k?NW[1]-.6:FW[0]+.8,.42,.14,[38,42,44]); }
  [.6,1.12].forEach(h=>B.push([bg([HX+.2,y+h,z],[GX-.2,y+h,z],.055,.055,4),YEL])); for(let x=HX+.2;x<=GX-.1;x+=2.2) B.push([bg([x,y,z],[x,y+1.12,z],.055,.055,4),YEL]); });
  [.6,1.12].forEach(h=>B.push([bg([HX-.3,COP+h,FW[1]],[HX-.3,COP+h,NW[0]],.055,.055,4),YEL])); for(let z=FW[1];z<=NW[0];z+=2.2) B.push([bg([HX-.3,COP,z],[HX-.3,COP+1.12,z],.055,.055,4),YEL]); mesh(B); }

// keel blocks under the hull and yellow side shores from the altars
function keelBlocks(H,{shores=1}={}){ const {mesh,bb,bg,shade}=H,K=[]; for(let x=HX0+1.4;x<=HX1+.6;x+=2.2){ bb(K,x-.5,x+.5,FLY,KY-.22,HZC-1.1,HZC+1.1,shade([150,148,142],.12)); bb(K,x-.55,x+.55,KY-.22,KY,HZC-1.2,HZC+1.2,shade([170,128,76],.15)); }
  if(shores) for(let x=HX0+3;x<HX1-2;x+=4.4){ const u=(x-HX0)/(HX1-HX0); [-1,1].forEach(s=>{ const p=HF.P(Math.min(.98,u),.24,s),q=HF.P(Math.min(.98,u),.5,s); K.push([bg([x,COP-2.0,s>0?NW[0]+.1:FW[1]-.1],[x,p[1],p[2]+s*.18],.14,.14,4),[222,160,38]],[bg([x,COP-1.05,s>0?NW[0]+.7:FW[1]-.7],[x,q[1],q[2]+s*.18],.14,.14,4),[222,160,38]]); }); } mesh(K); }

// ---------- the goliath crane: A-frame box legs on both rails, deep box girder, trolley on top ----------
function crane(H,{girder=1,trolley=1,legH=1,cab=1,load=1}={}){ const {mesh,bb,bg,c8,shade,pick,add,m,face,trim,THREE,YEL}=H,L=[],R=[],legTop=CY;
  RZ.forEach((z,k)=>{ const y0=RY[k],w=k?.75:1.0,sp=k?4.6:5.6; bb(L,CX-sp-1.6,CX+sp+1.6,y0+.4,y0+1.5,z-.85,z+.85,[62,66,68]); for(let i=-1;i<=1;i++) c8(L,CX+i*(sp+.6)*.66,y0+.4,z+.86,.5,.12,[40,40,40]);
    const top=y0+(legTop-y0)*legH; [-1,1].forEach(s=>tube(H,L,[CX+s*sp,y0+1.5,z],[CX+s*(sp-(sp-1.5)*legH),top,z],[w,w],[w*.82,w*.82],'y',YELS));
    if(legH>.5){ const t=.42,ym=y0+1.5+(legTop-y0-1.5)*t,xm=sp-(sp-1.5)*t; tube(H,L,[CX-xm+.6,ym,z],[CX+xm-.6,ym,z],[.45,.5],[.45,.5],'x',YELS,{seg:1.5}); }
    if(legH>=1) bb(L,CX-1.9,CX+1.9,legTop-.9,legTop+.02,z-1.1,z+1.1,shade(YELS[0],.05)); });
  if(girder){ const z0=CRANE_Z[0],z1=CRANE_Z[1]; tube(H,L,[CX,CY+1.7,z0],[CX,CY+1.7,z1],[1.6,1.7],[1.6,1.7],'z',YELS,{seg:1.45});
    // walkways and rails both sides of the girder top, end machinery house, cab under the near end
    [-1,1].forEach(s=>{ bb(L,CX+s*1.7-.4,CX+s*1.7+.4,CY+3.4,CY+3.52,z0,z1,[150,154,154]); [.55,1.05].forEach(h=>L.push([bg([CX+s*2.05,CY+3.5+h,z0],[CX+s*2.05,CY+3.5+h,z1],.05,.05,4),YEL])); for(let z=z0;z<=z1+.01;z+=(z1-z0)/12) L.push([bg([CX+s*2.05,CY+3.5,z],[CX+s*2.05,CY+4.55,z],.05,.05,4),YEL]); });
    { const F=face('x',CX+1.72); trim(F,z0+.6,z1-.6,CY+3.05,.3); const G=[]; CN(H).letters(G,F,HZC,CY+1.42,'海军船厂',2.35,[242,232,206],{d0:.08,d1:.26}); mesh(G,m.sign); }
    if(cab){ bb(L,CX+1.0,CX+3.2,CY-2.7,CY-.05,RZ[1]-3.6,RZ[1]-1.4,WHT[0]); bb(L,CX+3.2,CX+3.32,CY-2.3,CY-.9,RZ[1]-3.4,RZ[1]-1.6,[84,128,140]); bb(L,CX+1.1,CX+3.25,CY-1.8,CY-.9,RZ[1]-1.42,RZ[1]-1.3,[84,128,140]); bb(L,CX+.9,CX+3.4,CY-.25,CY-.05,RZ[1]-3.8,RZ[1]-1.2,[52,60,66]);
      bb(L,CX-1.5,CX+1.5,CY+3.52,CY+6.0,z0+.6,z0+4.2,WHT[1]); for(let i=0;i<5;i++) bb(L,CX+1.5,CX+1.62,CY+3.9,CY+5.6,z0+.9+i*.68,z0+1.3+i*.68,[120,126,128]); bb(L,CX-1.7,CX+1.7,CY+6.0,CY+6.25,z0+.4,z0+4.4,[96,104,108]); }
    [z0,z1].forEach(z=>add(new THREE.SphereGeometry(.32,8,6),m.lamp,CX,CY+3.75,z)); }
  if(trolley){ const tz=HZC+.4; bb(L,CX-2.5,CX+2.5,CY+3.52,CY+4.4,tz-2.2,tz+2.2,[62,66,68]); bb(L,CX-1.9,CX+1.9,CY+4.4,CY+6.6,tz-1.8,tz+1.8,WHT[2]); bb(L,CX-2.0,CX+2.0,CY+6.6,CY+6.85,tz-1.9,tz+1.9,[96,104,108]); for(let i=0;i<4;i++) bb(L,CX+1.9,CX+2.0,CY+4.8,CY+6.2,tz-1.5+i*.9,tz-1.0+i*.9,[120,126,128]);
    [-2.3,2.3].forEach(o=>{ bb(L,CX+o-.25,CX+o+.25,CY+3.0,CY+4.4,tz-.6,tz+.6,[52,56,58]); if(load) [-.35,.35].forEach(q=>R.push([bg([CX+o,CY+3.0,tz+q],[CX+o*.9,16.6,tz+q],.06,.06,4),[34,34,34]])); }); }
  mesh(L);
  // the hoist ropes and the block on the hook are their own groups, so the anim can hoist the block (ropes hang from the trolley)
  if(R.length){ const g=H.group(0,CY+3.0,0); g.name='ropes'; add(H.merge(R),m.any,0,-(CY+3.0),0,g); }
  if(trolley&&load){ const tz=HZC,B=[],W=[],y0=9.9,y1=12.6,g=H.group(0,0,0); g.name='load'; bb(B,CX-2.6,CX+2.6,16.1,16.6,tz-.5,tz+.5,YEL); [[-1.8,-2.4],[1.8,-2.4],[-1.8,2.4],[1.8,2.4]].forEach(([a,b])=>B.push([bg([CX+a*.6,16.1,tz],[CX+a,y1,tz+b],.05,.05,4),[34,34,34]]));
    // the funnel block on the hook: primer bottom edge, grey plates, raked funnel casing with a black cap
    bb(B,CX-2.0,CX+2.0,y0-.4,y0,tz-2.6,tz+2.6,PRIM[0]); bb(B,CX-1.95,CX+1.95,y0,y1,tz-2.55,tz+2.55,[90,96,100]);
    for(let x=CX-2;x<CX+1.9;x+=1.33) for(let y=y0;y<y1-.1;y+=1.35){ [tz-2.6,tz+2.6].forEach((z,e)=>bb(W,x+.04,x+1.29,y+.04,Math.min(y1,y+1.35)-.04,e?z-.1:z-.04,e?z+.04:z+.1,shade(pick(GREY),.14))); }
    for(let z=tz-2.6;z<tz+2.5;z+=1.3) for(let y=y0;y<y1-.1;y+=1.35) bb(W,CX+1.94,CX+2.08,y+.04,Math.min(y1,y+1.35)-.04,z+.04,z+1.26,shade(pick(GREY),.14));
    H.frustum([[CX-1.5,tz-1.5],[CX+1.6,tz-1.5],[CX+1.6,tz+1.5],[CX-1.5,tz+1.5]],[[CX-1.5,tz-1.1],[CX+.6,tz-1.1],[CX+.6,tz+1.1],[CX-1.5,tz+1.1]],y1,15.2,m.steel,g); bb(B,CX-1.6,CX+.7,15.2,15.5,tz-1.2,tz+1.2,[34,34,34]);
    for(let i=0;i<3;i++) bb(W,CX-1.3+i*.7,CX-.9+i*.7,15.5,15.9,tz-.3,tz+.3,[50,50,50]); add(H.merge(B),m.any,0,0,0,g); add(H.merge(W),m.any,0,0,0,g); }
}

// red frame round a window band
function redband(H,F,a,b,y0,y1,n){ const RD=CN(H).RED[0],L=[],s=H.shade; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,s(RD,.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,s(RD,.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,s([238,228,204],.1)); H.mesh(L); }
// curved grey-green sheet roof of the plate shop with red ribs and a small ridge. part = share sheeted, from the far end
function curve(H,{part=1,cols=null}={}){ const C=CN(H),{GEO,bg,shade,pick,mesh,m}=H,PI=Math.PI,L=[],K=[],D=[],hw=(VZ1-VZ0)/2,n=12,Q=i=>[VE+Math.sin(i/n*PI)*VR,VC-Math.cos(i/n*PI)*hw],nx=Math.round((VX1-VX0)/1.7),w=(VX1-VX0)/nx;
  for(let j=0;j<nx*part;j++) for(let i=0;i<n;i++){ const [a,b]=Q(i),[c,d]=Q(i+1),l=Math.hypot(c-a,d-b),t=-Math.atan2(c-a,d-b),g=GEO(w-.1,.2,l+.08); g.rotateX(t); g.translate(VX0+(j+.5)*w,(a+c)/2+.08,(b+d)/2); L.push([g,shade(pick(GVAULT),.3)]); const e=GEO(w,.1,l+.06); e.rotateX(t); e.translate(VX0+(j+.5)*w,(a+c)/2,(b+d)/2); D.push(e); }
  for(let k=0;k<=5;k++){ const x=VX0+.1+k*(VX1-VX0-.2)/5; for(let i=0;i<n;i++){ const [a,b]=Q(i),[c,d]=Q(i+1); K.push([bg([x,a+.24,b],[x,c+.24,d],.17,.17,4),shade(cols?pick(cols):C.RED[0],.12)]); } }
  if(L.length){ mesh(L,m.sheetX2); H.add(H.merge(D),m.black); for(let x=VX0;x<VX0+(VX1-VX0)*part-.1;x+=1.4) C.beam(K,[x+.03,VE+VR+.45,VC],[Math.min(VX1,x+1.37),VE+VR+.45,VC],.42,.5,shade(C.GREEN_TILE[3],.2)); }
  mesh(K); }
function endwall(H,x0,x1,mt){ const s=new H.THREE.Shape(),hw=(VZ1-VZ0)/2,PI=Math.PI; s.moveTo(-hw,VE-.3); s.lineTo(hw,VE-.3); for(let i=0;i<=16;i++) s.lineTo(Math.cos(i/16*PI)*hw*.98,VE+Math.sin(i/16*PI)*VR*.96); const g=new H.THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(x1,0,VC); H.add(g,mt); }

// ---------- the plate shop: long hall, curved sheet roof, big door toward the plate yard ----------
function shop(H){ const C=CN(H), RF=roofs(C), {m,block,face,skin,glaze,shutter,hazard,mesh,bb,pipe,shade}=H,RD=C.RED[0],cream={tw:2.0,th:1.3,cols:C.CREAM,mt:m.any},base={tw:1.8,th:1.05,cols:C.GRANITE,mt:m.any},flip=C.flip,FX=face('x',SX1),FZ=face('z',SZ1),W=[214,220,222],DK=[52,60,66],LT=[255,226,160];
  block(SX0,SX1,SZ0,SZ1,0,SE,m.slab); C.tileroof(RF.shop); curve(H); endwall(H,VX0,VX0+.3,m.slab); endwall(H,VX1-.5,VX1-.2,m.black);
  { const G=face('x',VX1-.2),K=[],n=7,w=(VZ1-VZ0-.8)/n; for(let i=0;i<n;i++){ const a=VZ0+.4+i*w,t=Math.min(varc(a),varc(a+w))-.3; if(t-VE<.5) continue; glaze(G,a+.03,a+w-.03,VE,t,1,Math.max(1,Math.round((t-VE)/1.3)),{warm:.12,fr:0}); G.bb(K,a-.08,a+.08,VE,t,0,.35,shade(RD,.12)); } mesh(K); }
  skin(flip(face('x',VX0)),VZ0+.2,VZ1-.2,VE-.3,VE+VR,{...cream,top:z=>varc(z)-.15});
  // plate door: shutter between red columns under a painted beam
  shutter(FX,SZ0+2,SZ1-2,.1,7.6,[176,182,170]); hazard(FX,SZ0+1.4,SZ0+2,0,7.7,0,.6,1); hazard(FX,SZ1-2,SZ1-1.4,0,7.7,0,.6,1); C.pillars([[SX1+.55,SZ0+1.0],[SX1+.55,SZ1-1.0]],0,8.5,.34); { const P=[]; C.painted(P,FX,SZ0+.4,SZ1-.4,7.75,8.5,0,.95); mesh(P); }
  const hx=[[SZ0+1.4,SZ1-1.4,0,8.4]], hz=[[SX0+1,SX1-1,6.6,9.4],[-7.4,-3.2,0,3.6]]; skin(FX,SZ0+.1,SZ1-.1,.05,1.1,{...base,holes:hx}); skin(FX,SZ0+.1,SZ1-.1,1.1,SE-.05,{...cream,holes:hx}); skin(FZ,SX0+.1,SX1-.1,.05,1.1,{...base,holes:hz}); skin(FZ,SX0+.1,SX1-.1,1.1,SE-.05,{...cream,holes:hz});
  glaze(FZ,SX0+1.2,SX1-1.2,7.0,9.1,16,2,{warm:.18,fr:0}); redband(H,FZ,SX0+1.2,SX1-1.2,7.0,9.1,8); skin(flip(face('x',SX0)),SZ0+.1,SZ1-.1,.05,SE-.05,cream); skin(flip(face('z',SZ0)),SX0+.1,SX1-.1,.05,SE-.05,cream);
  C.reddoors(FZ,-5.3,2.2,2.8); C.pent(FZ,-7.3,-3.3,3.3,.9,{cols:C.GREEN_TILE,h:.6,tw:.75,th:.75});
  const L=[],Q=[]; [SX0+.35,-11.4,-.6,SX1-.35].forEach(s=>FZ.bb(L,s-.3,s+.3,0,SE-.5,0,.45,shade(RD,.12))); [SZ0+.3,SZ1-.3].forEach(s=>FX.bb(L,s-.28,s+.28,0,SE-.5,0,.45,shade(RD,.12)));
  [-14.4,-8.6].forEach(s=>{ FZ.bb(L,s-.4,s+.4,5.6,5.9,0,.9,DK); FZ.bb(Q,s-.32,s+.32,5.5,5.6,.12,.84,LT); }); [SX0+1.0,SX1-1.0].forEach(x=>pipe(L,[[x,SE,SZ1+.3],[x,.2,SZ1+.3]],.12,W)); mesh(L); mesh(Q,m.sign); }

// ---------- pump house and the dockmaster's glass control tower ----------
function pumpHouse(H,{tower=1,top=1}={}){ const C=CN(H), RF=roofs(C), {m,block,face,skin,glaze,mesh,bb,unit,pipe,bg,add,THREE,YEL,shade}=H,RD=C.RED[0],cream={tw:1.9,th:1.25,cols:C.CREAM,mt:m.any},base={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any},flip=C.flip,FX=face('x',PX1),FZ=face('z',PZ1),DK=[52,60,66],dz=-15.4;
  block(PX0,PX1,PZ0,PZ1,0,PE,m.slab); const hx=[[dz-1.5,dz+1.5,0,3.4],[-12.9,-9.4,2.9,5.1]], hz=[[PX0+.7,PX1-.7,2.9,5.1]];
  skin(FX,PZ0+.1,PZ1-.1,.05,1.0,{...base,holes:hx}); skin(FX,PZ0+.1,PZ1-.1,1.0,PE-.05,{...cream,holes:hx}); skin(FZ,PX0+.1,PX1-.1,.05,1.0,base); skin(FZ,PX0+.1,PX1-.1,1.0,PE-.05,{...cream,holes:hz}); skin(flip(face('x',PX0)),PZ0+.1,PZ1-.1,.05,PE-.05,cream); skin(flip(face('z',PZ0)),PX0+.1,PX1-.1,.05,PE-.05,cream);
  C.latwin(FX,-12.6,-9.7,3.2,4.8,{nx:3,ny:1}); C.latwin(FZ,PX0+1,PX1-1,3.2,4.8,{nx:5,ny:1});
  if(top){ C.reddoors(FX,dz,2.2,2.8); C.pent(FX,dz-2,dz+2,3.35,1.0,{cols:C.GREEN_TILE,h:.6,tw:.75,th:.75}); C.lanterns(FX,[dz-1.7,dz+1.7],2.4,{r:.32,d:.55}); }
  const y=C.tileroof({...RF.pump,band:top}).top; if(top){ C.solarheater(PX0+2.6,y,PZ0+2.6,{n:1,w:2.4}); }
  if(!tower) return;
  // tower: stone core rising out of the roof, lattice windows, a second eave, a glass cab under a tiled hip roof
  const tE=tower===1?TE:PE+(TE-PE)*tower, X=face('x',TX1),Z=face('z',TZ1); block(TX0,TX1,TZ0,TZ1,PE,tE,m.slab); const sx=(TZ0+TZ1)/2, sz=(TX0+TX1)/2, h2=PE+2.4, h3=TE-2.6, hs=s=>[[s-1.0,s+1.0,h2,h3]];
  skin(X,TZ0+.05,TZ1-.05,PE+.4,tE-.05,{...cream,tw:1.45,holes:tower===1?hs(sx+.7):[]}); skin(Z,TX0+.05,TX1-.05,PE+.4,tE-.05,{...cream,tw:1.45,holes:tower===1?hs(sz):[]}); skin(flip(face('x',TX0)),TZ0+.05,TZ1-.05,PE+.4,tE-.05,{...cream,tw:1.45}); skin(flip(face('z',TZ0)),TX0+.05,TX1-.05,PE+.4,tE-.05,{...cream,tw:1.45});
  if(tower!==1) return; C.latwin(X,sx-.1,sx+1.5,h2+.2,h3-.2,{nx:1,ny:3}); C.latwin(Z,sz-.8,sz+.8,h2+.2,h3-.2,{nx:1,ny:3});
  const R=[]; [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>bb(R,x-.2,x+.2,PE,TE,z-.2,z+.2,shade(RD,.1))); C.tileroof({...RF.tier,band:0});
  const c0=TE, c1=TE+3.3; block(TX0-.8,TX1+.8,TZ0-.8,TZ1+.8,c0,c0+.4,m.slab); bb(R,TX0-.3,TX1+.3,c0+.4,c1,TZ0-.3,TZ1+.3,[30,32,34]); [face('x',TX1+.3),face('z',TZ1+.3),flip(face('x',TX0-.3)),flip(face('z',TZ0-.3))].forEach((F,k)=>{ const [a,b]=k%2?[TX0-.3,TX1+.3]:[TZ0-.3,TZ1+.3]; glaze(F,a,b,c0+.9,c1-.5,4,1,{warm:.3,fr:0}); F.bb(R,a,b,c0+.4,c0+.9,0,.25,shade(RD,.1)); F.bb(R,a,b,c1-.5,c1,0,.25,shade(RD,.1)); [a,(a+b)/2,b].forEach(s=>F.bb(R,s-.15,s+.15,c0+.4,c1,0,.28,shade(RD,.1))); });
  const y2=C.tileroof(RF.cab).top; R.push([bg([TX0-.7,c0+.3,TZ0-.7],[TX0-.7,c1+5.4,TZ0-.7],.1,.06,6),[214,220,222]],[bg([TX0-1.5,c1+4.4,TZ0-.7],[TX0+.1,c1+4.4,TZ0-.7],.06,.06,4),[214,220,222]]); mesh(R); add(new THREE.SphereGeometry(.26,8,6),m.lamp,TX0-.7,c1+5.5,TZ0-.7);
  // caged ladder up the tower's sunny side
  const S=[]; for(let yy=PE+1.2;yy<TE-1.4;yy+=.55) X.bb(S,TZ0+.4,TZ0+1.15,yy,yy+.09,.25,.38,DK); [TZ0+.35,TZ0+1.12].forEach(s=>X.bb(S,s,s+.09,PE+1,TE-1.1,.23,.4,DK)); [PE+3,PE+5.4].forEach(yy=>X.bb(S,TZ0+.2,TZ0+1.35,yy,yy+.12,.15,.95,YEL)); mesh(S); }

registerBuilding({ id:'cn-port', name:'Chinese Naval Yard', role:'Builds warships · 4 × 4 tiles', dist:108, ty:12, seed:31,
// in the game the goliath crane works the funnel block: it hoists the block on its spreader about five metres up off
// the landing spot and lowers it back, the hoist ropes paying out and reeling in under the trolley.
anim:{ frames:16, fps:5, run(root,t){ const d=5*(1-Math.cos(2*Math.PI*t))/2; root.getObjectByName('load').position.y=d; root.getObjectByName('ropes').scale.y=(CY+3.0-16.6-d)/(CY+3.0-16.6); } },

build(H){
  const {m,mesh,bb,bg,shade,pick,c8,drum,tufts,at,GEO,PI,YEL,BLU,RED:RD}=H;
  dock(H); dockRails(H); keelBlocks(H);
  // the frigate hull, fully plated: hangar block and bridge block in place, the funnel block on the hook, gun ring forward
  drawHull(H);
  { const {P}=HF,{THREE}=H,dy=P(.4,1,1)[1],L=[],W=[],G=[];
    const sup=(x0,x1,y0,h,hw,cols)=>{ const z0=HZC-hw,z1=HZC+hw; bb(L,x0,x1,y0,y0+h,z0+.1,z1-.1,[84,90,94]); for(let x=x0;x<x1-.1;x+=1.4) for(let y=y0;y<y0+h-.1;y+=1.6){ const a=Math.min(x1,x+1.4),b=Math.min(y0+h,y+1.6); bb(W,x+.04,a-.04,y+.04,b-.04,z1-.12,z1+.04,shade(pick(cols),.14)); bb(W,x+.04,a-.04,y+.04,b-.04,z0-.04,z0+.12,shade(pick(cols),.14)); }
      [x0,x1].forEach((xe,e)=>{ for(let z=z0;z<z1-.1;z+=1.5){ const b=Math.min(z1,z+1.5); for(let y=y0;y<y0+h-.1;y+=1.6) bb(W,e?xe-.1:xe-.06,e?xe+.06:xe+.1,y+.04,Math.min(y0+h,y+1.6)-.04,z+.04,b-.04,shade(pick(cols),.14)); } }); bb(L,x0-.1,x1+.1,y0+h,y0+h+.22,z0-.1,z1+.1,[112,118,122]); };
    sup(-14.4,-7.8,dy,4.4,3.2,GREY);                                    // hangar
    bb(W,-14.56,-14.42,dy+.3,dy+3.8,HZC-2.4,HZC+2.4,[150,158,160]); for(let i=0;i<6;i++) bb(W,-14.62,-14.5,dy+.5+i*.56,dy+.62+i*.56,HZC-2.4,HZC+2.4,[110,116,120]);
    // Type 054A bridge: sloped sides, window band to the bow, enclosed pyramid mast with flat radar faces, radar ball on top, gun house forward
    const slope=(x0,x1,hw,y0,h,k,kf=k)=>{ const A=[[x0,y0,HZC-hw],[x1,y0,HZC-hw],[x1,y0,HZC+hw],[x0,y0,HZC+hw]],B=[[x0+k,y0+h,HZC-hw+k],[x1-kf,y0+h,HZC-hw+k],[x1-kf,y0+h,HZC+hw-k],[x0+k,y0+h,HZC+hw-k]],R=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0]],c=[],lp=(p,q,f)=>p.map((v,i)=>v+(q[i]-v)*f); for(let e=0;e<4;e++){ const f=(e+1)%4; quad(c,A[e],A[f],B[f],B[e],R[e]); const w=Math.hypot(A[f][0]-A[e][0],A[f][2]-A[e][2]),nu=Math.max(1,Math.round(w/1.4)),nv=Math.max(1,Math.round(h/1.45)),Q=(u,v)=>lp(lp(A[e],A[f],u),lp(B[e],B[f],u),v); for(let i=0;i<nu;i++) for(let j=0;j<nv;j++) plate4(THREE,W,[Q(i/nu,j/nv),Q((i+1)/nu,j/nv),Q((i+1)/nu,(j+1)/nv),Q(i/nu,(j+1)/nv)],R[e],.09,shade(pick(GREY),.12),.03); } quad(c,...B,[0,1,0]); H.add(geo(THREE,c),m.dark); bb(L,x0+k-.05,x1-kf+.05,y0+h,y0+h+.16,HZC-hw+k-.05,HZC+hw-k+.05,[124,130,132]); };
    const bx0=-2.4,bx1=3.8; slope(bx0,bx1,3.2,dy,3.0,.3,.5); slope(bx0+.5,bx1-1.6,2.5,dy+3.1,2.7,.25,.4);
    const wx=bx1-1.6; bb(L,wx-.5,wx+.02,dy+4.35,dy+5.45,HZC-2.25,HZC+2.25,[24,28,30]); for(let i=0;i<6;i++) bb(G,wx+.0,wx+.08,dy+4.5,dy+5.3,HZC-2.1+i*.71,HZC-1.5+i*.71,i%4?[84,128,140]:[196,160,92]); bb(L,wx-.6,wx+.25,dy+5.45,dy+5.62,HZC-2.45,HZC+2.45,[190,198,200]);
    [-1,1].forEach(s=>{ bb(L,bx0+1.2,wx-.6,dy+4.35,dy+5.4,HZC+s*2.38-.08,HZC+s*2.38+.08,[24,28,30]); for(let i=0;i<3;i++) bb(G,bx0+1.35+i*.85,bx0+2.05+i*.85,dy+4.5,dy+5.25,HZC+s*2.46-.05,HZC+s*2.46+.05,[84,128,140]); bb(L,wx-1.6,wx-.3,dy+3.7,dy+3.9,Math.min(HZC+s*2.4,HZC+s*3.4),Math.max(HZC+s*2.4,HZC+s*3.4),[190,198,200]); bb(L,wx-1.6,wx-.3,dy+3.9,dy+4.5,Math.min(HZC+s*3.3,HZC+s*3.4),Math.max(HZC+s*3.3,HZC+s*3.4),[170,178,180]); });
    const my=dy+5.95,mx=bx0+1.9; slope(mx-1.2,mx+1.2,1.2,my,4.4,.6); [[1,0],[0,1],[0,-1]].forEach(([a,b])=>{ const o=1.2-.6*.55+.08; const g=new THREE.CylinderGeometry(.6,.6,.12,8); g.rotateZ(Math.PI/2); if(b) g.rotateY(Math.PI/2); g.translate(mx+a*o,my+2.4,HZC+b*o); L.push([g,[92,100,104]]); });
    { const g=new THREE.SphereGeometry(1.0,14,10); g.translate(mx,my+5.3,HZC); L.push([g,[226,230,228]]); c8(L,mx,my+4.4,HZC,.6,.35,[124,130,132]); [-1,1].forEach(s=>{ const q=new THREE.SphereGeometry(.42,10,8); q.translate(bx0+1.1,my+.5,HZC+s*1.7); L.push([q,[226,230,228]]); L.push([bg([mx,my+3.9,HZC],[mx-.2,my+4.1,HZC+s*2.1],.07,.05,4),[190,198,200]],[bg([mx-.2,my+4.1,HZC+s*2.0],[mx-.2,my+5.8,HZC+s*2.0],.04,.03,4),[190,198,200]]); }); L.push([bg([mx-.9,my+4.4,HZC],[mx-.9,my+7.4,HZC],.07,.04,5),[190,198,200]]); }
    // launch cells and the gun house ahead of the bridge
    { const g=P(.72,1,1)[1]; bb(L,4.2,6.0,g-.4,g+.25,HZC-1.5,HZC+1.5,[120,126,128]); for(let i=0;i<3;i++) for(let j=0;j<5;j++) bb(L,4.3+i*.57,4.8+i*.57,g+.25,g+.31,HZC-1.42+j*.58,HZC-.92+j*.58,shade([84,90,92],.2)); }
    // landing spot for the funnel block: guide posts
    [[-7.4,HZC-2.6],[-7.4,HZC+2.6],[-2.8,HZC-2.6],[-2.8,HZC+2.6]].forEach(([x,z])=>bb(L,x-.12,x+.12,dy,dy+1.4,z-.12,z+.12,YEL));
    { const g=P(.8,1,1); c8(L,g[0],g[1]-.1,HZC,1.5,.45,[110,116,120],16); c8(L,g[0],g[1]+.35,HZC,1.15,.1,[60,64,66],16); const gy=g[1]+.42; H.frustum([[g[0]-1.2,HZC-.95],[g[0]+1.1,HZC-.75],[g[0]+1.1,HZC+.75],[g[0]-1.2,HZC+.95]],[[g[0]-.9,HZC-.5],[g[0]+.4,HZC-.4],[g[0]+.4,HZC+.4],[g[0]-.9,HZC+.5]],gy,gy+1.3,m.jet); L.push([bg([g[0]+.6,gy+.75,HZC],[g[0]+2.6,gy+1.05,HZC],.13,.09,8),[96,102,104]]); }
    for(const s of [-1,1]){ const pts=[]; for(let k=0;k<=18;k++) pts.push(P(.02+.94*k/18,1,s)); pts.forEach(p=>L.push([bg(p,[p[0],p[1]+1.0,p[2]-s*.12],.05,.05,4),[200,204,204]])); for(let k=0;k<18;k++) L.push([bg([pts[k][0],pts[k][1]+1.0,pts[k][2]-s*.12],[pts[k+1][0],pts[k+1][1]+1.0,pts[k+1][2]-s*.12],.05,.05,4),[200,204,204]]); }
    // white draft marks fore and aft, hull number on the bow, anchor in its pocket
    const len=HULL.x1-HULL.x0, pl=(u0,u1,t0,t1,s,q)=>plate4(THREE,W,[P(u0,t0,s),P(u1,t0,s),P(u1,t1,s),P(u0,t1,s)],[0,0,s],.2,q,.0);
    for(const s of [-1,1]) for(const u of [.3,.56]) for(let j=4;j<TL.length-1;j++) pl(u,u+.22/len,TL[j]+.01,TL[j+1]-.01,s,PRIM[j%2]);   // block erection seams, still in primer
    for(const s of [-1,1]){ for(const u of [.04,.9]) for(let i=0;i<4;i++) pl(u,u+.6/len,.1+i*.09,.14+i*.09,s,[232,232,226]);
      const FONT={5:['111','100','111','001','111'],3:['111','001','111','001','111'],8:['111','101','111','101','111']},cw=.36/len,ch=.36/HD; ['5','3','8'].forEach((d,k)=>FONT[d].forEach((row,r)=>[...row].forEach((c,i)=>{ if(c!=='1') return; const ii=s>0?i:2-i,u0=.77+(s>0?k:2-k)*4*cw+ii*cw; pl(u0,u0+cw,.88-(r+1)*ch,.88-r*ch,s,[236,236,230]); })));
      const a=P(.93,.78,s); bb(W,a[0]-.5,a[0]+.5,a[1]-.6,a[1]+.4,a[2]-.25,a[2]+.25,[40,42,44]); }
    mesh(L); mesh(W); mesh(G,m.sign); }
  crane(H);
  shop(H); pumpHouse(H);
  // ---------- plate yard between the shop and the pump house: plate stacks, transfer cart, a propeller ----------
  { const P=[]; const stackAt=(x,z,n,w=2.4,l=4.8)=>{ for(let k=0;k<n;k++) bb(P,x-l/2,x+l/2,.25+k*.2,.42+k*.2,z-w/2,z+w/2,shade([132,138,142],.25)); [-l/2+.4,l/2-.4].forEach(o=>bb(P,x+o-.2,x+o+.2,0,.25,z-w/2-.1,z+w/2+.1,[150,112,68])); };
    stackAt(7.2,-17,6); stackAt(7.2,-14,4);
    [SZ0+4.2,SZ1-4.2].forEach(z=>bb(P,SX1,9.8,0,.12,z-.12,z+.12,[90,94,96])); bb(P,4.4,7.8,.12,.9,SZ1-4.8,SZ1-3.6,[222,160,38]);
    const px=8.4,pz=-9.6; bb(P,px-.9,px+.9,0,1.3,pz-.9,pz+.9,[80,86,90]); P.push([bg([px+.1,1.3,pz],[px+.1,2.6,pz],.4,.4,8),[100,104,108]],[bg([px-.4,2.9,pz],[px+.6,2.9,pz],.6,.6,10),[182,146,74]]); for(let i=0;i<5;i++){ const t=i/5*2*PI; P.push([at(GEO(.3,2.2,1.0),px+.1,2.9+Math.sin(t)*1.35,pz+Math.cos(t)*1.35,t,0,.25),shade([196,156,78],.12)]); }
    drum(P,17.6,-7.6,BLU); drum(P,16.4,-7.4,RD); mesh(P); }
  tufts([[-17.8,14.4],[17.8,-7.0],[9.6,-17.8],[-17.4,-18]]);
},

// 1: the dock is dug and lined: floor slab, walls cast to a third, rebar standing up, keel blocks laid, shop footings
build1(H){
  const C=CN(H), {m,block,face,skin,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, panels={tw:2.3,th:1.5,cols:STONE,mt:m.any};
  block(DX0,DX1,FQ[0],NW[1],0,FLY,m.slab);
  const L=[]; const wall=(x0,x1,z0,z1,h)=>{ block(x0,x1,z0,z1,FLY,h,m.slab); for(let x=x0+.3;x<x1;x+=.9) [z0+.3,z1-.3].forEach(z=>bb(L,x-.04,x+.04,h,h+1.4,z-.04,z+.04,[132,80,56])); };
  wall(DX0,DX1,FQ[0],FW[0]+1.3,1.9); wall(DX0,DX1,NW[0]+1.25,NW[1],1.6); wall(DX0,HX,FW[0]+1.3,NW[0]+1.25,1.6); block(HX,GX,FW[0]+1.3,FW[1],FLY,1.0,m.slab); block(HX,GX,NW[0],NW[0]+1.25,FLY,1.0,m.slab);
  skin(face('z',NW[1]),DX0+.1,DX1-.1,.05,1.6,panels); skin(face('x',DX1),NW[0]+1.35,NW[1]-.1,.05,1.6,panels); skin(face('x',DX1),FQ[0]+.1,FW[0]+1.2,.05,1.9,panels);
  for(let x=-14;x<GX;x+=2.6) bb(L,x,x+2.4,1.9,3.0,FW[0]+1.3-.12,FW[0]+1.3,[196,150,92]);
  for(let x=HX0+1.4;x<=HX1+.6;x+=2.2) bb(L,x-.5,x+.5,FLY,KY-.22,HZC-1.1,HZC+1.1,shade([150,148,142],.12));
  for(let i=0;i<6;i++) bb(L,6,13,FLY+(i>>1)*.35,FLY+.3+(i>>1)*.35,HZC+2.6+(i%2)*.7,HZC+3.15+(i%2)*.7,shade(PRIMER[0],.3));
  for(let k=0;k<4;k++) bb(L,6,10,.2+k*.22,.38+k*.22,-17.6,-15.4,shade([132,138,142],.25)); [[DX1-.4,NW[1]-.4],[DX0+.4,NW[1]-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,1.6,3.0,z-.12,z+.12,YEL));
  // roof tiles and red columns waiting on the slabs
  [[-15.4,-15.6],[-12.8,-15.6],[-15.4,-10.6]].forEach(([x,z])=>{ bb(L,x-1,x+1,.5,.7,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.7+j*.42,1.08+j*.42,z-.95,z+.95,shade(pick(C.GREEN_TILE),.25)); }); for(let i=0;i<4;i++) L.push([H.at(H.cy(.34,.34,7,10),-5,.85+(i>>1)*.62,-13+(i%2)*.72,0,0,Math.PI/2),shade(C.RED[0],.15)]);
  mesh(L);
  block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); steelframe(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,SE,{nx:6,nz:2,floors:1,upto:.22}); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab);
  siteboard(17.4,-9.6,.5);
},

// 2: dock finished; keel laid with the double bottom and the frames standing, so the ship form reads; crane legs up; shop framed
build2(H){
  const C=CN(H), RF=roofs(C), {m,block,face,skin,siteboard,steelframe,scaffold,PRIMER}=H, base={tw:1.8,th:1.05,cols:C.GRANITE,mt:m.any}, cream={tw:2.0,th:1.3,cols:C.CREAM,mt:m.any};
  dock(H,{gate:0,lamps:0}); dockRails(H); keelBlocks(H,{shores:0});
  drawHull(H,{tTop:.16,deck:0,plated:(u0,u1)=>u1<.72}); ribs(H,{from:.02,to:.96,step:1.8,tTop:.8});
  crane(H,{girder:0,trolley:0,legH:.62,cab:0});
  block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); steelframe(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,SE,{nx:6,nz:2,floors:1}); skin(face('z',SZ1),SX0+.1,-4,.05,1.1,base); skin(face('z',SZ1),SX0+.1,-10,1.1,4.6,cream); skin(face('x',SX1),SZ0+.1,SZ1-.1,.05,1.1,base); C.roofframe({...RF.shop,deck:0,wood:0}); curve(H,{part:0,cols:PRIMER}); { const R=[]; [0,.5,1].forEach(t=>R.push([H.bg([VX0+.1,VE+Math.sin(t*Math.PI)*VR+.2,VC-Math.cos(t*Math.PI)*(VZ1-VZ0)/2],[VX1-.1,VE+Math.sin(t*Math.PI)*VR+.2,VC-Math.cos(t*Math.PI)*(VZ1-VZ0)/2],.14,.14,4),PRIMER[2]])); H.mesh(R); } scaffold(face('z',SZ1),-4,SX1-.4,SE-1.2);
  block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); steelframe(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PE,{nx:3,nz:2,floors:1}); C.roofframe({...RF.pump,deck:0}); steelframe(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,PE+4.4,{nx:1,nz:1,floors:2});
  siteboard(17.4,-8.0,COP);
},

// 3: hull plated except the bow block, no superstructure yet; crane girder in place, no trolley; shop roofed with the end open; tower half up
build3(H){
  const C=CN(H), RF=roofs(C), {m,block,face,skin,siteboard,steelframe,scaffold,glaze}=H, base={tw:1.8,th:1.05,cols:C.GRANITE,mt:m.any}, cream={tw:2.0,th:1.3,cols:C.CREAM,mt:m.any};
  dock(H); dockRails(H); keelBlocks(H);
  drawHull(H,{plated:(u0,u1,j)=>u1<.8||j<1}); ribs(H,{from:.8,to:.98,step:1.5,tTop:1,deck:0});
  crane(H,{trolley:0,cab:0});
  // shop walls closed but the last bay, eave tiled at the back, curved roof half sheeted
  block(SX0,SX1-6,SZ0,SZ1,0,SE,m.slab); block(SX1-6,SX1,SZ0,SZ1,0,.5,m.slab); steelframe(SX0+.2,SX1-.2,SZ0+.2,SZ1-.2,SE,{nx:6,nz:2,floors:1,brace:0}); C.roofframe({...RF.shop,part:(sd,u,t)=>sd===1||sd===3||(sd===0&&u<.35)}); curve(H,{part:.6}); endwall(H,VX0,VX0+.3,m.slab);
  { const F=face('z',SZ1); skin(F,SX0+.1,SX1-6,.05,1.1,base); skin(F,SX0+.1,SX1-6,1.1,SE-.05,{...cream,holes:[[SX0+1,SX1-6.8,6.6,9.4]]}); glaze(F,SX0+1.2,SX1-7,7.0,9.1,11,2,{warm:.1,fr:0}); redband(H,F,SX0+1.2,SX1-7,7.0,9.1,5); }
  scaffold(face('z',SZ1),SX1-6,SX1-.4,SE-1.8);
  pumpHouse(H,{tower:.5,top:0}); scaffold(face('x',TX1),TZ0+.2,TZ1-.2,PE+3.6);
  siteboard(17.4,-8.0,COP);
},

// 1: just hit: girder down across the dock, the hull burnt and broken behind the bridge gap, shop roof gone, tower snapped
destroyed1(H){
  const C=CN(H), RF=roofs(C), {m,face,rubble,scorch,steelframe,mesh,bb,pick,BURNT,trim,block}=H, broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  scorch(DX0,DX1,SZ0,NW[1]); dock(H,{lamps:0,burnt:1}); keelBlocks(H,{shores:0}); scorch(HX,GX,FL0,FL1);
  drawHull(H,{plated:(u0,u1,j,s)=>!(u0>.42&&u1<.62)&&!(s<0&&u0>.3&&j>3),col:(j)=>j<2?pick(RED).map(v=>v*.7):pick(BURNT),burnt:1});
  ribs(H,{from:.44,to:.6,step:1.3,q:[[84,70,62],[70,60,54]],tTop:.9});
  { const L=[],dy=HF.P(.5,1,1)[1]; bb(L,-13.2,-7.2,dy,dy+2.6,HZC-3,HZC+3,[58,54,52]); mesh(L); broken(face('x',-7.2),HZC-3,HZC+3,s=>2.6+Math.sin(s*1.3)*1.2+dy,{t:.3,cols:BURNT}); }
  // fallen goliath: far legs buckled, girder lying diagonally into the dock over the hull
  { const L=[]; tube(H,L,[CX-5.6,FQH+1.5,RZ[0]],[CX-2.6,17,RZ[0]],[.95,.95],[.85,.85],'y',[[88,50,42],[76,46,40],[100,54,44]]); tube(H,L,[CX+5.6,FQH+1.5,RZ[0]],[CX+4.2,11,RZ[0]],[.95,.95],[.85,.85],'y',[[88,50,42],[76,46,40]]);
    bb(L,CX-7.2,CX+7.2,FQH+.4,FQH+1.5,RZ[0]-.85,RZ[0]+.85,[50,52,54]); bb(L,CX-6.2,CX+6.2,COP+.4,COP+1.5,RZ[1]-.85,RZ[1]+.85,[50,52,54]);
    tube(H,L,[CX-3.2,17.4,RZ[0]-.6],[CX+6.4,4.6,RZ[1]+1.6],[1.5,1.6],[1.5,1.6],'z',[[112,56,45],[92,50,42],[74,48,43]],{seg:1.6});
    tube(H,L,[CX+4.6,COP+1.5,RZ[1]],[CX+7.6,5.4,RZ[1]+.4],[.7,.7],[.6,.6],'y',[[88,50,42]]); mesh(L); }
  block(SX0,SX1,SZ0,SZ1,0,.4,m.slab); steelframe(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,SE,{nx:6,nz:2,floors:1,upto:.7,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(face('z',SZ1),SX0,SX1,s=>7.2-Math.abs(s+6)*.35); broken(face('x',SX1),SZ0,SZ1,s=>s<-14?8.4:3.6); broken(face('x',SX0+.5),SZ0,SZ1,s=>9.2); broken(face('z',SZ0+.5),SX0,SX1,s=>9.4-Math.max(0,s+4)*.3);
  trim(face('z',SZ1),SX0+.2,-13,5.4,.3); C.brokenroof({...RF.shop,y:8.2,sag:1.2,keep:.45,drop:8.2}); C.tilefall(SX0+1,SX1+3,SZ0+1,SZ1-.5,90,C.GREEN_TILE,2.2);
  { const L=[]; for(const [k,x] of [VX0+4,VX0+9.5].entries()){ bb(L,x-.18,x+.18,0,8,SZ0+1.0,SZ0+1.36,[84,46,38]); for(let i=0;i<5;i++){ const q=t=>[x+t*.8,7.8+Math.sin(t*2.3)*(4-k),SZ0+1.2+t*6.4]; L.push([H.bg(q(i/5),q((i+1)/5),.19,.19,4),[96,44,36]]); } } mesh(L); } rubble(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,3.4,140,{ember:.1});
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); broken(face('x',PX1),PZ0,PZ1,s=>PE-1-Math.abs(s+13)*.3); broken(face('z',PZ1),PX0,PX1,s=>PE-.6-Math.max(0,PX1-s-3)*.4); broken(face('x',PX0+.4),PZ0,PZ1,s=>PE-.5); broken(face('z',PZ0+.4),PX0,PX1,s=>PE-.4);
  block(TX0,TX1,TZ0,TZ1,.4,PE+4.2,m.rub); broken(face('x',TX1),TZ0,TZ1,s=>PE+4.6+(s-TZ0)*.8,{t:.3}); broken(face('z',TZ1),TX0,TX1,s=>PE+5.6-(s-TX0)*.5,{t:.3}); rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.6,70,{ember:.1}); C.brokenroof({...RF.pump,y:4.8,sag:.7,keep:.5,drop:4.8}); C.brokenroof({...RF.cab,x0:6,x1:9.6,z0:-17,z1:-13.4,y:1.2,h:2.2,sag:1.0,keep:.6,drop:1.2}); C.tilefall(4.4,10,-18,-8,50,C.GREEN_TILE);
  rubble(HX+1,GX-1,FL0+.2,FL1-.2,1.6,60,{ember:.08});
},

// 2: low heap; the dock outline survives as low walls, the bent girder lies across it, the burnt keel section in the dock
destroyed2(H){
  const C=CN(H), RF=roofs(C), {m,block,face,rubble,scorch,mesh,bb,shade,pick,BURNT}=H, broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  dock(H,{h:.55,gate:0,lamps:0,rails:0,burnt:1}); scorch(DX0,DX1,SZ0,NW[1]); scorch(HX,GX,FL0,FL1);
  broken(face('z',NW[1]),DX0,DX1,s=>2.2+Math.sin(s*.8)*.5,{t:.3}); broken(face('x',DX1),FQ[0],NW[1],s=>2.0+Math.sin(s)*.4,{t:.3});
  { const L=[]; for(let x=HX0+1.4;x<=HX1+.6;x+=2.2) bb(L,x-.5,x+.5,FLY,KY-.22,HZC-1.1,HZC+1.1,shade([110,108,104],.12)); mesh(L); }
  drawHull(H,{tTop:.34,deck:0,plated:(u0,u1)=>u1<.45||u0>.66,col:()=>pick(BURNT),burnt:1}); ribs(H,{from:.44,to:.66,step:1.4,q:[[84,70,62],[70,60,54]],tTop:.5,deck:0});
  { const L=[]; tube(H,L,[CX-6,1.7,RZ[0]-1],[CX+7,3.4,RZ[1]+1.4],[1.4,1.5],[1.4,1.5],'z',[[98,52,43],[82,48,41],[68,46,42]],{seg:1.6}); mesh(L); }
  broken(face('z',SZ0+.5),SX0,SX1,s=>1.8); broken(face('x',SX0+.5),SZ0,SZ1,s=>2.0); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,2.0,170); rubble(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,1.8,80); rubble(HX+1,GX-1,FL0,FL1,1.2,60); C.tilefall(SX0+1,SX1,SZ0+1,SZ1-.5,120,C.GREEN_TILE,1.7); C.tilefall(PX0+.5,PX1,PZ0+.5,PZ1-.5,50,C.GREEN_TILE,1.5); C.brokenroof({...RF.shop,kind:'hip',x0:-12,x1:-5,z0:-15.6,z1:-10.4,y:1.6,h:1.9,sag:1.0,keep:.55,drop:1.6});
}});
}
