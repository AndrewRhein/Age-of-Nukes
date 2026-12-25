// Iranian naval yard (ir-port), 4 × 4 tiles: the same plan as `port`. Kept: the stepped dry dock with its caisson gate, the warship hull on keel
// blocks, the goliath crane lowering the funnel block, the long plate shop, the pump house and the control tower.
// Iranian: a Gulf arsenal. The plate shop is a buff brick hall with glazed diamonds under four pointed turquoise vaults, a giant pointed bay under each
// and a tall tiled portal with the board نیروی دریایی (navy) as its ship door; two big wind towers stand behind it; the dock wall is an arcade of pointed
// arches, the pump house has stepped merlons, the control tower is travertine with tile bands, the frigate is sand-grey with a sea-green deck.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const DX0=-18.5, DX1=18.5, HX=-16.6, GX=15.6;            // dock: ends, inside of the head wall, inside of the caisson gate
const FQ=[-6.2,-4.0], FQH=5.6;                           // far service quay (crane rail) and its height
const COP=2.8;                                           // coping height of the dock rim
const FW=[-4.0,-1.6], NW=[10.8,13.6];                    // far and near dock walls (with their stepped altars)
const FL0=-1.6, FL1=10.8, FLY=.35;                       // dock floor between the altars
const HZC=4.6, HB=4.2, KY=1.3, HD=6.2;                  // hull: centre line, half beam, keel height, depth to deck
const HX0=-15.4, HX1=12.8;                               // hull: transom and stem head
const SX0=-18.0, SX1=3.6, SZ0=-18.4, SZ1=-7.4, SE=12.4, SR=3.1;  // plate shop: box, foot of the vaults, their rise
const PX0=10.6, PX1=18.5, PZ0=-18.5, PZ1=-8.6, PE=6.4;   // pump house
const TX0=12.2, TX1=17.0, TZ0=-13.2, TZ1=-8.6, TE=15.2;  // control tower on the pump house
const CX=-5.0, CY=26.4, RZ=[-5.1,12.6], RY=[FQH,COP];     // goliath crane: line, girder underside, rails (z) and their heights
const CRANE_Z=[-7.2,15.2];                               // girder ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const IRK=H=>H.irKit||(H.irKit=IR(H));
const GREY=[[184,176,152],[174,166,142],[194,186,162],[166,158,134],[188,180,156]], RED=[[142,62,50],[132,55,45],[152,69,55]], DECK=[[52,134,124],[44,120,112],[60,146,136]], PRIM=[[168,86,54],[156,78,50],[178,94,60]];
const CYEL=[[222,164,48],[212,154,42],[230,173,56],[216,159,46]], CWHT=[[40,178,164],[28,160,148],[62,194,178]], BAND=(k,n)=>k===2||k===n-3?CWHT:CYEL,
  STONE=[[214,192,150],[202,180,138],[222,202,162],[192,168,126],[208,186,144]], QTOP=[[206,184,142],[196,174,132],[214,194,154],[186,164,122]], BST=[[112,97,70],[92,80,60],[128,110,80],[76,67,54],[100,87,64]], WOODY=[196,150,92], WHT=[[238,226,196],[228,214,180],[244,234,208]];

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
  const C=col||((j,u)=>j<3?pick(RED):j===3?[40,42,44]:(u<.1||(u>.52&&u<.62&&j<6))?pick(PRIM):pick(GREY));
  for(const s of [-1,1]) for(let j=0;j<M;j++){ const sh=j%2?.5:0; for(let i=-1;i<N;i++){ const u0=Math.max(0,(i+sh)/N),u1=Math.min(1,(i+1+sh)/N); if(u1-u0<.25/N||!plated(u0,u1,j,s)) continue; plate4(THREE,L,[P(u0,Ts[j],s),P(u1,Ts[j],s),P(u1,Ts[j+1],s),P(u0,Ts[j+1],s)],[0,0,s],.09+H.R()*.05,shade(C(j,u0,s),.16)); } }
  // transom: grey plates
  for(let j=3;j<M;j++){ const t0=Ts[j],t1=Ts[j+1],a=P(0,t0,-1),b=P(0,t0,1),c=P(0,t1,1),d=P(0,t1,-1); for(let k=0;k<3;k++){ const f0=k/3,f1=(k+1)/3,lz=(A,B,f)=>A.map((v,i)=>v+(B[i]-v)*f); if(plated(0,.02,j,0)) plate4(THREE,L,[lz(a,b,f0),lz(a,b,f1),lz(d,c,f1),lz(d,c,f0)],[-1,0,0],.08,shade(burnt?pick(H.BURNT):j===3?[40,42,44]:pick(GREY),.16)); } }
  if(deck&&tTop>=1) for(let i=0;i<N;i++) for(let k=0;k<4;k++){ const u0=i/N,u1=(i+1)/N,f0=-1+k/2,f1=-1+(k+1)/2,Q=(u,f)=>{ const p=P(u,1,1); return [p[0],p[1],HULL.zc+f*(p[2]-HULL.zc)]; }; plate4(THREE,L,[Q(u0,f0),Q(u1,f0),Q(u1,f1),Q(u0,f1)],[0,1,0],.06,shade(burnt?pick(H.BURNT):pick(DECK),.14)); }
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
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(typeof cols==='function'?cols(k,n):cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- the dry dock: far quay, stepped walls, lit floor, head wall, caisson gate ----------
function dock(H,{h=1,gate=1,lamps=1,rails=1,burnt=0}={}){ const {m,block,face,skin,CONC,mesh,bb,shade,pick,c8,bg,hazard,STEEL,YEL}=H, panels={tw:1.75,th:.93,cols:burnt?BST:STONE,mt:m.any}, flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)});
  const Y=v=>Math.max(.4,v*h), L=[], conc=()=>shade(pick(burnt?BST:QTOP),.12);
  block(DX0,DX1,FQ[0],NW[1],0,FLY,m.slab);
  // far side: service quay, coping, two altars; near side: coping and two altars
  const steps=[[FW[0],FW[0]+1.3,COP],[FW[0]+1.3,FW[0]+1.95,COP-1.05],[FW[0]+1.95,FW[1],COP-2.0],[NW[0],NW[0]+.6,COP-2.0],[NW[0]+.6,NW[0]+1.25,COP-1.05],[NW[0]+1.25,NW[1],COP]];
  steps.forEach(([a,b,y])=>{ block(HX-.01,GX+.01,a,b,FLY,Y(y),m.slab); for(let x=HX;x<GX-.1;x+=2.3) bb(L,x+.05,Math.min(GX,x+2.3)-.05,Y(y),Y(y)+.1,a+.05,b-.05,conc()); });
  block(DX0,HX,FQ[1],NW[1],FLY,Y(COP),m.slab); block(GX,DX1,FQ[1],FW[1],FLY,Y(COP),m.slab); block(GX,DX1,NW[0],NW[1],FLY,Y(COP),m.slab); block(DX0,DX1,FQ[0],FQ[1],FLY,Y(FQH),m.slab);
  for(let z=FQ[1];z<NW[1]-.1;z+=2.3) bb(L,DX0+.05,HX-.05,Y(COP),Y(COP)+.1,z+.05,Math.min(NW[1],z+2.3)-.05,conc());
  for(let x=DX0;x<DX1-.1;x+=2.3) bb(L,x+.05,Math.min(DX1,x+2.3)-.05,Y(FQH),Y(FQH)+.1,FQ[0]+.05,FQ[1]-.05,conc());
  // granite blocks on the outer faces
  if(!burnt&&h>=1){ const C=IRK(H),F=face('z',NW[1]),P=C.spread(DX0+.4,DX1-.4,12).map(s=>[s,.15]); C.archwins(F,P,2.0,2.3,{glass:0,rw:.34,rd:.36,sill:0}); C.wall(F,DX0,DX1,.02,COP,'base',{k:.8,holes:C.archholes(P,2.0,2.3)}); } else skin(face('z',NW[1]),DX0+.1,DX1-.1,.05,Y(COP),panels);
  skin(face('x',DX1),NW[0]+.1,NW[1]-.1,.05,Y(COP),panels); skin(face('x',DX1),FQ[1]+.1,FW[1]-.1,.05,Y(COP),panels); skin(face('x',DX1),FQ[0]+.1,FQ[1]-.1,.05,Y(FQH),panels);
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
  if(shores) for(let x=HX0+3;x<HX1-2;x+=4.4){ const u=(x-HX0)/(HX1-HX0); [-1,1].forEach(s=>{ const p=HF.P(Math.min(.98,u),.24,s),q=HF.P(Math.min(.98,u),.5,s); K.push([bg([x,COP-2.0,s>0?NW[0]+.1:FW[1]-.1],[x,p[1],p[2]+s*.18],.18,.18,4),WOODY],[bg([x,COP-1.05,s>0?NW[0]+.7:FW[1]-.7],[x,q[1],q[2]+s*.18],.18,.18,4),WOODY]); }); } mesh(K); }

// ---------- the goliath crane: A-frame box legs on both rails, deep box girder, trolley on top ----------
function crane(H,{girder=1,trolley=1,legH=1,cab=1,load=1}={}){ const BAND3=(k,n)=>k<1||k>=n-1?CWHT:CYEL, {mesh,bb,bg,c8,shade,pick,add,m,face,trim,THREE,YEL}=H,L=[],R=[],legTop=CY;
  RZ.forEach((z,k)=>{ const y0=RY[k],w=k?.75:1.0,sp=k?4.6:5.6; bb(L,CX-sp-1.6,CX+sp+1.6,y0+.4,y0+1.5,z-.85,z+.85,[62,66,68]); for(let i=-1;i<=1;i++) c8(L,CX+i*(sp+.6)*.66,y0+.4,z+.86,.5,.12,[40,40,40]);
    const top=y0+(legTop-y0)*legH; [-1,1].forEach(s=>tube(H,L,[CX+s*sp,y0+1.5,z],[CX+s*(sp-(sp-1.5)*legH),top,z],[w,w],[w*.82,w*.82],'y',BAND));
    if(legH>.5){ const t=.42,ym=y0+1.5+(legTop-y0-1.5)*t,xm=sp-(sp-1.5)*t; tube(H,L,[CX-xm+.6,ym,z],[CX+xm-.6,ym,z],[.45,.5],[.45,.5],'x',CYEL,{seg:1.5}); }
    if(legH>=1) bb(L,CX-1.9,CX+1.9,legTop-.9,legTop+.02,z-1.1,z+1.1,shade(CYEL[0],.05)); });
  if(girder){ const z0=CRANE_Z[0],z1=CRANE_Z[1]; tube(H,L,[CX,CY+1.7,z0],[CX,CY+1.7,z1],[1.6,1.7],[1.6,1.7],'z',BAND3,{seg:1.45});
    // walkways and rails both sides of the girder top, end machinery house, cab under the near end
    [-1,1].forEach(s=>{ bb(L,CX+s*1.7-.4,CX+s*1.7+.4,CY+3.4,CY+3.52,z0,z1,[150,154,154]); [.55,1.05].forEach(h=>L.push([bg([CX+s*2.05,CY+3.5+h,z0],[CX+s*2.05,CY+3.5+h,z1],.05,.05,4),[232,230,222]])); for(let z=z0;z<=z1+.01;z+=(z1-z0)/12) L.push([bg([CX+s*2.05,CY+3.5,z],[CX+s*2.05,CY+4.55,z],.05,.05,4),[232,230,222]]); });
    { const F=face('x',CX+1.72); trim(F,z0+.6,z1-.6,CY+2.75,.3); for(let z=z0+1.2;z<z1-.6;z+=2.3) F.bb(L,z-.14,z+.14,CY+.15,CY+2.5,0,.26,shade(CYEL[1],.05)); }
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

// ---------- the plate shop: long brick hall under four pointed turquoise vaults, a giant pointed bay under each, tiled portal toward the plate yard, two wind towers ----------
const SCZ=(SZ0+SZ1)/2, NV=4, VW=(SX1-SX0)/NV, VC=i=>SX0+(i+.5)*VW, VH=4.4, SW=[0,1,2,3].map(VC), PW=11.6, PHH=20.6, PDP=1.3, DRW=8, DRH=9.2;   // vaults and their rise; portal: width, height, depth, its arch
const AW=[3.5,9.0,2.0], WT=[[-16.3,-16.9],[1.7,-16.9]], WTH=26, WTW=3.4;                       // giant bays: width, height, sill; wind towers
const vtop=s=>SE, BU=H=>IRK(H).soot(IRK(H).BUFF);
const vaults=(H,a=0,b=NV,o={})=>IRK(H).barrel(SX0+a*VW,SX0+b*VW,SZ0,SZ1,SE,{ax:'z',n:b-a,h:VH,kind:'turq',pattern:0,k:1.05,...o});
const windtowers=(H,part='done',h=WTH)=>WT.forEach(([x,z],i)=>IRK(H).badgir(x,z,part==='broken'?h*(i?1:.8):h,{w:WTW,kind:'buff',slots:4,head:.36,band:1,part}));
const vaultribs=(H,from=0,{part='frame',share=.02}={})=>IRK(H).barrel(SX0+from*VW,SX1,SZ0,SZ1,SE,{ax:'z',n:NV-from,h:VH,kind:'brick',part,share});
// brick wall toward the dock on a foot of big blocks, piers between the bays; to = how far along it is built, top = height by bay
function shopFront(H,C,{to=SX1,top=vtop,glass=1,raw=0}={}){ const F=H.face('z',SZ1),P=SW.filter(s=>s+2<to).map(s=>[s,AW[2]]),done=top(SX0+.1)>=SE-1,h=done?C.archholes(P,AW[0],AW[1]):P.map(([s,y])=>[s-AW[0]/2,s+AW[0]/2,y,40]),o=raw?{cols:C.RAW}:{glaze:4}; C.wall(F,SX0,to,.05,1.8,'base',{k:1.1,holes:h}); if(done){ C.wall(F,SX0,to,1.8,SE,'buff',{...o,holes:h}); C.archwins(F,P,AW[0],AW[1],raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{nx:4,ny:5,glass,warm:.24}); if(!raw) C.frieze(F,SX0,to,SE-.6,{h:.8,d:.28,size:.8}); } else for(let i=0;i<NV;i++){ const a=SX0+i*VW,b=Math.min(to,a+VW); if(b-a>1) C.wall(F,a,b,1.8,top(VC(i)),'buff',{...o,holes:h}); }
  const L=[]; for(let i=0;i<=NV;i++){ const s=Math.min(to-.3,Math.max(SX0+.3,SX0+i*VW)); if(SX0+i*VW>to+.5) continue; for(let y=0;y<Math.min(SE-1.1,top(s-.6))-.1;y+=1.4) F.bb(L,s-.3,s+.3,y+.02,y+1.38,0,.42,H.shade(H.pick(raw?C.RAW:C.BUFF),.1)); } H.mesh(L); }
const portal=(H,o={})=>IRK(H).iwan(H.face('x',SX1),SCZ,PW,PHH,{d:PDP,bk:1,yb:SE+VH,b:1.15,aw:DRW,ah:DRH,open:1,...o});
function shop(H){ const C=IRK(H),{m,block,face,shutter,hazard,mesh,bb,shade,pick,bx}=H,FX=face('x',SX1),FZ=face('z',SZ1),DK=[52,60,66],LT=[255,226,160];
  block(SX0+.05,SX1-.6,SZ0+.05,SZ1-.05,0,SE,m.black); vaults(H); shopFront(H,C); portal(H,{merlons:1,team:1}); windtowers(H);
  shutter(face('x',SX1-.5),SCZ-DRW/2,SCZ+DRW/2,.1,DRH-2.4,C.TURQ[1]); [[SCZ-DRW/2-.6,SCZ-DRW/2-.05],[SCZ+DRW/2+.05,SCZ+DRW/2+.6]].forEach(([a,b])=>hazard(face('x',SX1+PDP),a,b,0,5,-.05,.42,1));
  C.hsign(face('x',SX1+PDP+.1),SCZ,14.6,['نیروی','دریایی'],{size:1.95,pad:.42}); C.teamline(FZ,SX0+.6,SX1-.3,SE-1.45,{h:.4,d:.45});
  C.wall(C.flip(face('x',SX0)),SZ0,SZ1,.1,SE,'buff',{k:1.2}); C.wall(C.flip(face('z',SZ0)),SX0,SX1,.1,SE,'buff',{k:1.2});
  const L=[],Q=[]; [SZ0+.4,SZ1-.4].forEach(s=>{ const F=face('x',SX1+PDP); F.bb(L,s-.4,s+.4,6.45,6.7,0,.9,DK); F.bb(Q,s-.32,s+.32,6.35,6.45,.12,.84,LT); }); mesh(L); mesh(Q,m.sign); }

// ---------- pump house in brick with merlons and the dockmaster's travertine tower ----------
const TB={x0:TX0+.1,x1:TX1,z0:TZ0,z1:TZ1}, CAB={x0:TX0-.5,x1:TX1+.6,z0:TZ0-.6,z1:TZ1+.6}, TF=12.3;                   // shaft, lookout, its floor
const PROOF={kind:'flat',x0:PX0,x1:PX1,z0:PZ0,z1:PZ1,y:PE,over:.3,p:.8,bh:.34,merlons:{w:1.3,h:.95}};
// lookout: pointed windows all round over a corbel of tile, flat roof with merlons
function lookout(H,C,y,{o=CAB}={}){ const {m}=H,hx=C.spread(o.z0+.3,o.z1-.3,3).map(s=>[s,y+.95]),hz=C.spread(o.x0+.3,o.x1-.3,3).map(s=>[s,y+.95]); C.solid(o,y,y+.4,m.slab,.1); C.friezering({...o},y+.2,{h:.62,g:.1,d:.2}); C.box(o,y+.5,y+3.3,'trav',{k:.7,core:m.black,hx:C.archholes(hx,1.3,1.9),hz:C.archholes(hz,1.3,1.9)}); C.archwins(H.face('x',o.x1),hx,1.3,1.9,{warm:.4}); C.archwins(H.face('z',o.z1),hz,1.3,1.9,{warm:.4}); return C.flatroof({...o,y:y+3.3,over:.4,p:.4,bh:.32,t:1.5,cols:C.TRAV,merlons:{w:1.15,h:.85,cols:C.TRAV}}).top; }
function ctower(H,h,{glass=1}={}){ const C=IRK(H),F=H.face('x',TB.x1),G=H.face('z',TB.z1),full=h>=TF,P=[[-10.9,PE+2.0]],Q=[[14.6,PE+2.0]]; C.box(TB,PE-.2,h,full?'trav':'buff',{k:.8,core:H.m.slab,...(full?{hx:C.archholes(P,1.5,3.2),hz:C.archholes(Q,1.5,3.2)}:{cols:C.RAW})}); if(full){ C.archwins(F,P,1.5,3.2,{glass,warm:.3}); C.archwins(G,Q,1.5,3.2,{glass,warm:.3}); } else { const L=[]; [[-1,-1],[1,-1],[1,1],[-1,1],[0,1],[1,0]].forEach(([a,b])=>H.bb(L,14.6+a*1.7-.05,14.6+a*1.7+.05,h,h+1,-10.9+b*1.6-.05,-10.9+b*1.6+.05,C.REBAR)); H.mesh(L); } }
function pumpHouse(H,{tower=1,top=1}={}){ const C=IRK(H),{m,block,face,mesh,pipe,bg,add,THREE}=H,FX=face('x',PX1),FZ=face('z',PZ1);
  block(PX0+.05,PX1-.05,PZ0+.05,PZ1-.05,0,PE,m.black);
  const px=[[-10.6,1.0],[-12.8,1.0]], dr=[[-16,.02]], pz=[[12.2,1.0],[14.6,1.0],[17,1.0]], g=(F,a,b,h=[])=>{ C.wall(F,a,b,.01,1.0,'base',{k:.8,holes:h}); C.wall(F,a,b,1.0,PE-.05,'buff',{holes:h}); };
  g(FX,PZ0,PZ1,[...C.archholes(dr,3.2,5),...C.archholes(px,1.5,3.6)]); g(FZ,PX0,PX1,C.archholes(pz,1.6,3.6)); g(C.flip(face('z',PZ0)),PX0,PX1); g(C.flip(face('x',PX0)),PZ0,PZ1); C.archwins(FX,px,1.5,3.6,{warm:.3}); C.archwins(FX,dr,3.2,5,{fill:'dark',sill:0}); C.archwins(FZ,pz,1.6,3.6,{warm:.3}); C.frieze(FX,PZ0,PZ1,PE-.6,{h:.7,d:.22,size:.7}); C.frieze(FZ,PX0,PX1,PE-.6,{h:.7,d:.22,size:.7});
  H.shutter(FX,-17.5,-14.5,.1,3.2,C.TURQ[1]);
  const y=C.seamroof(PROOF).top; if(top){ C.evapcoolers(16.4,-16.2,y,{n:2,k:1.25}); C.watertanks(12.6,-16.2,y,{n:2,k:1.2}); const P=[]; pipe(P,[[PX0+.5,1.2,PZ1+.6],[PX0+.5,PE-1,PZ1+.6]],.3,C.TURQ[1]); mesh(P); }
  if(!tower) return; ctower(H,tower===1?TF:PE+(TF-PE)*tower); if(tower===1){ const t=lookout(H,C,TF),L=[]; L.push([bg([14.2,t,-11.4],[14.2,t+3.8,-11.4],.1,.05,6),[214,208,190]],[bg([13.2,t+2.6,-11.4],[15.2,t+2.6,-11.4],.05,.05,4),[200,194,176]],[H.at(H.GEO(.3,.4,2.4),14.2,t+1.3,-11.4,0,.6,0),[226,218,196]]); mesh(L); C.evapcoolers(16.1,-10.2,t,{n:1,k:.95}); add(new THREE.SphereGeometry(.2,8,6),m.lamp,14.2,t+3.9,-11.4); } }

registerBuilding({ id:'ir-port', name:'Iranian Naval Yard', role:'Builds warships · 4 × 4 tiles', dist:108, ty:12, seed:31,
// in the game the goliath crane works the funnel block: it hoists the block on its spreader about five metres up off
// the landing spot and lowers it back, the hoist ropes paying out and reeling in under the trolley.
anim:{ frames:16, fps:5, run(root,t){ const d=5*(1-Math.cos(2*Math.PI*t))/2; root.getObjectByName('load').position.y=d; root.getObjectByName('ropes').scale.y=(CY+3.0-16.6-d)/(CY+3.0-16.6); } },

build(H){
  const {m,mesh,bb,bg,shade,pick,c8,drum,tufts,at,GEO,PI,YEL,BLU,RED:RD}=H;
  dock(H); dockRails(H); keelBlocks(H);
  // the frigate hull, fully plated: hangar block and bridge block in place, the funnel block on the hook, gun ring forward
  drawHull(H);
  { const {P}=HF,{THREE}=H,dy=P(.4,1,1)[1],L=[],W=[],G=[];
    const sup=(x0,x1,y0,h,hw,cols)=>{ const z0=HZC-hw,z1=HZC+hw; bb(L,x0,x1,y0,y0+h,z0+.1,z1-.1,[90,86,74]); for(let x=x0;x<x1-.1;x+=1.4) for(let y=y0;y<y0+h-.1;y+=1.6){ const a=Math.min(x1,x+1.4),b=Math.min(y0+h,y+1.6); bb(W,x+.04,a-.04,y+.04,b-.04,z1-.12,z1+.04,shade(pick(cols),.14)); bb(W,x+.04,a-.04,y+.04,b-.04,z0-.04,z0+.12,shade(pick(cols),.14)); }
      [x0,x1].forEach((xe,e)=>{ for(let z=z0;z<z1-.1;z+=1.5){ const b=Math.min(z1,z+1.5); for(let y=y0;y<y0+h-.1;y+=1.6) bb(W,e?xe-.1:xe-.06,e?xe+.06:xe+.1,y+.04,Math.min(y0+h,y+1.6)-.04,z+.04,b-.04,shade(pick(cols),.14)); } }); bb(L,x0-.1,x1+.1,y0+h,y0+h+.22,z0-.1,z1+.1,[110,104,88]); for(let x=x0;x<x1-.1;x+=1.65) for(let z=z0;z<z1-.1;z+=1.6) bb(W,x+.03,Math.min(x1,x+1.65)-.03,y0+h+.2,y0+h+.29,z+.03,Math.min(z1,z+1.6)-.03,shade(pick(DECK),.12)); };
    sup(-14.4,-7.8,dy,4.4,3.2,GREY);                                    // hangar
    bb(W,-14.56,-14.42,dy+.3,dy+3.8,HZC-2.4,HZC+2.4,[150,158,160]); for(let i=0;i<6;i++) bb(W,-14.62,-14.5,dy+.5+i*.56,dy+.62+i*.56,HZC-2.4,HZC+2.4,[110,116,120]);
    // bridge: two tiers stepping back, window band to the bow, bridge wings, tripod mast with radar and radome
    const bx0=-2.4,bx1=3.6; sup(bx0,bx1,dy,3.0,3.0,GREY); sup(bx0+.6,bx1-1.2,dy+3.22,2.6,2.6,GREY);
    bb(L,bx1-1.25,bx1-1.0,dy+3.7,dy+5.2,HZC-2.5,HZC+2.5,[24,28,30]); for(let i=0;i<6;i++) bb(G,bx1-1.02,bx1-.95,dy+3.85,dy+5.05,HZC-2.4+i*.82,HZC-1.7+i*.82,i%4?[84,128,140]:[196,160,92]);
    [-1,1].forEach(s=>{ bb(L,bx1-2.6,bx1-1.0,dy+5.0,dy+5.22,HZC+s*2.6-(s<0?1.2:0),HZC+s*2.6+(s>0?1.2:0),[200,204,204]); });
    // pyramid mast with flat radar faces on four sides, a white dome and a whip on top
    const my=dy+5.82,mx=bx0+2.3,mt=my+4.6,mc=(i,j,h)=>{ const k=h/4.6,w=1.55-.85*k; return [mx+i*w,my+h,HZC+j*w]; };
    [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ for(let v=0;v<3;v++) for(let u=0;u<2;u++){ const p=(uu,h)=>fi?mc(fi,uu,h):mc(uu,fj,h); plate4(THREE,W,[p(-1+u,v*1.53),p(u,v*1.53),p(u,v*1.53+1.53),p(-1+u,v*1.53+1.53)],[fi,.1,fj],.08,shade(pick(GREY),.14)); } const p=(uu,h)=>fi?mc(fi,uu,h):mc(uu,fj,h); plate4(THREE,W,[p(-.6,1.7),p(.6,1.7),p(.6,3.5),p(-.6,3.5)],[fi,.1,fj],.2,[206,210,204],.02); });
    H.frustum([[mx-1.5,HZC-1.5],[mx+1.5,HZC-1.5],[mx+1.5,HZC+1.5],[mx-1.5,HZC+1.5]],[[mx-.66,HZC-.66],[mx+.66,HZC-.66],[mx+.66,HZC+.66],[mx-.66,HZC+.66]],my,mt,m.dark);
    bb(L,mx-.8,mx+.8,mt,mt+.25,HZC-.8,HZC+.8,[84,96,108]); { const g=new THREE.SphereGeometry(.95,12,9); g.translate(mx,mt+1.0,HZC); L.push([g,[226,228,224]]); } L.push([bg([mx,mt+1.8,HZC],[mx,mt+4.0,HZC],.09,.05,5),[200,204,204]],[bg([mx,mt+2.6,HZC-.9],[mx,mt+2.6,HZC+.9],.05,.05,4),[200,204,204]]);
    // decoy launcher and a white search radar on the hangar roof
    { const y=dy+4.7; bb(L,-9.6,-8.6,y,y+.8,HZC-.5,HZC+.5,[84,96,108]); L.push([at(GEO(.3,.9,2.6),-9.1,y+1.4,HZC,0,.5,-.2),[214,216,212]]); [-1,1].forEach(s=>{ for(let i=0;i<4;i++) L.push([bg([-13.4+i*.5,y+.35,HZC+s*2.2],[-13.4+i*.5,y+.9,HZC+s*3.1],.18,.18,6),[196,200,198]]); }); }
    // landing spot for the funnel block: guide posts
    [[-7.4,HZC-2.6],[-7.4,HZC+2.6],[-2.8,HZC-2.6],[-2.8,HZC+2.6]].forEach(([x,z])=>bb(L,x-.12,x+.12,dy,dy+1.4,z-.12,z+.12,YEL));
    // forward: two rows of launch cells, then the faceted gun turret
    { const x0=4.4,y=P(.72,1,1)[1]; bb(L,x0-.2,x0+2.2,y-.2,y+.28,HZC-1.7,HZC+1.7,[96,112,126]); for(let i=0;i<2;i++) for(let j=0;j<4;j++) bb(W,x0+i*1.05,x0+.92+i*1.05,y+.28,y+.42,HZC-1.55+j*.79,HZC-.85+j*.79,shade(GREY[3],.1));
      const g=P(.84,1,1),X=g[0]-.3,Y=g[1]-.05; c8(L,X,Y-.1,HZC,1.35,.35,[72,82,92],16); const lo=[[-1.15,-1.0],[.5,-1.0],[1.15,-.45],[1.15,.45],[.5,1.0],[-1.15,1.0]],hi=[[-.7,-.45],[.25,-.45],[.45,-.2],[.45,.2],[.25,.45],[-.7,.45]],p3=(q,h)=>[X+q[0],Y+h,HZC+q[1]],G2=[]; for(let i=0;i<6;i++){ const j=(i+1)%6,c=[(lo[i][0]+lo[j][0])/2,.3,(lo[i][1]+lo[j][1])/2]; plate4(THREE,W,[p3(lo[i],.25),p3(lo[j],.25),p3(hi[j],1.65),p3(hi[i],1.65)],c,.05,shade(pick(GREY),.14),.02); } H.frustum(lo.slice(0,1).concat([lo[1],lo[4],lo[5]]).map(q=>[X+q[0]*.94,HZC+q[1]*.94]),[hi[0],hi[1],hi[4],hi[5]].map(q=>[X+q[0]*.94,HZC+q[1]*.94]),Y+.2,Y+1.62,m.dark); bb(W,X-.72,X+.42,Y+1.62,Y+1.72,HZC-.4,HZC+.4,GREY[2]); L.push([bg([X+.7,Y+1.0,HZC],[X+3.3,Y+1.5,HZC],.13,.1,8),[84,96,106]]); }
    for(const s of [-1,1]){ const pts=[]; for(let k=0;k<=18;k++) pts.push(P(.02+.94*k/18,1,s)); pts.forEach(p=>L.push([bg(p,[p[0],p[1]+1.0,p[2]-s*.12],.05,.05,4),[200,204,204]])); for(let k=0;k<18;k++) L.push([bg([pts[k][0],pts[k][1]+1.0,pts[k][2]-s*.12],[pts[k+1][0],pts[k+1][1]+1.0,pts[k+1][2]-s*.12],.05,.05,4),[200,204,204]]); }
    // white draft marks fore and aft, hull number on the bow, anchor in its pocket
    const len=HULL.x1-HULL.x0, pl=(u0,u1,t0,t1,s,q)=>plate4(THREE,W,[P(u0,t0,s),P(u1,t0,s),P(u1,t1,s),P(u0,t1,s)],[0,0,s],.2,q,.0);
    for(const s of [-1,1]) for(const u of [.3,.56]) for(let j=4;j<TL.length-1;j++) pl(u,u+.22/len,TL[j]+.01,TL[j+1]-.01,s,PRIM[j%2]);   // block erection seams, still in primer
    for(const s of [-1,1]){ for(const u of [.04,.9]) for(let i=0;i<4;i++) pl(u,u+.6/len,.1+i*.09,.14+i*.09,s,[232,232,226]);
      const FONT={7:['101','101','101','010','010'],1:['010','010','010','010','010']},cw=.36/len,ch=.36/HD; ['1','7','1'].forEach((d,k)=>FONT[d].forEach((row,r)=>[...row].forEach((c,i)=>{ if(c!=='1') return; const ii=s>0?i:2-i,u0=.76+(s>0?k:2-k)*4*cw+ii*cw; pl(u0,u0+cw,.88-(r+1)*ch,.88-r*ch,s,[236,236,230]); })));
      const a=P(.93,.78,s); bb(W,a[0]-.5,a[0]+.5,a[1]-.6,a[1]+.4,a[2]-.25,a[2]+.25,[40,42,44]); }
    mesh(L); mesh(W); mesh(G,m.sign); }
  crane(H);
  shop(H); pumpHouse(H);
  // ---------- plate yard between the shop and the pump house: plate stacks, transfer cart, a propeller ----------
  { const P=[]; const stackAt=(x,z,n,w=2.4,l=4.8)=>{ for(let k=0;k<n;k++) bb(P,x-l/2,x+l/2,.25+k*.2,.42+k*.2,z-w/2,z+w/2,shade([132,138,142],.25)); [-l/2+.4,l/2-.4].forEach(o=>bb(P,x+o-.2,x+o+.2,0,.25,z-w/2-.1,z+w/2+.1,[150,112,68])); };
    stackAt(7.2,-17,6); stackAt(7.2,-14,4);
    [SZ0+4.2,SZ1-4.2].forEach(z=>bb(P,SX1+PDP,9.8,0,.12,z-.12,z+.12,[90,94,96])); bb(P,5.4,8.4,.12,.9,SZ1-4.8,SZ1-3.6,[222,160,38]);
    const px=8.4,pz=-9.6; bb(P,px-.9,px+.9,0,1.3,pz-.9,pz+.9,[80,86,90]); P.push([bg([px+.1,1.3,pz],[px+.1,2.6,pz],.4,.4,8),[100,104,108]],[bg([px-.4,2.9,pz],[px+.6,2.9,pz],.6,.6,10),[182,146,74]]); for(let i=0;i<5;i++){ const t=i/5*2*PI; P.push([at(GEO(.3,2.2,1.0),px+.1,2.9+Math.sin(t)*1.35,pz+Math.cos(t)*1.35,t,0,.25),shade([196,156,78],.12)]); }
    drum(P,17.6,-7.6,BLU); drum(P,16.4,-7.4,RD); mesh(P); }
  tufts([[-17.8,14.4],[17.8,-7.0],[9.6,-17.8],[-17.4,-18]]);
},

// 1: the dock is dug and lined: floor slab, walls cast to a third, rebar standing up, keel blocks laid, shop footings
build1(H){
  const {m,block,face,skin,siteboard,steelframe,mesh,bb,shade,PRIMER,YEL}=H, panels={tw:1.75,th:.8,cols:STONE,mt:m.any};
  block(DX0,DX1,FQ[0],NW[1],0,FLY,m.slab);
  const L=[]; const wall=(x0,x1,z0,z1,h)=>{ block(x0,x1,z0,z1,FLY,h,m.slab); for(let x=x0+.3;x<x1;x+=.9) [z0+.3,z1-.3].forEach(z=>bb(L,x-.04,x+.04,h,h+1.4,z-.04,z+.04,[132,80,56])); };
  wall(DX0,DX1,FQ[0],FW[0]+1.3,1.9); wall(DX0,DX1,NW[0]+1.25,NW[1],1.6); wall(DX0,HX,FW[0]+1.3,NW[0]+1.25,1.6); block(HX,GX,FW[0]+1.3,FW[1],FLY,1.0,m.slab); block(HX,GX,NW[0],NW[0]+1.25,FLY,1.0,m.slab);
  skin(face('z',NW[1]),DX0+.1,DX1-.1,.05,1.6,panels); skin(face('x',DX1),NW[0]+1.35,NW[1]-.1,.05,1.6,panels); skin(face('x',DX1),FQ[0]+.1,FW[0]+1.2,.05,1.9,panels);
  for(let x=-14;x<GX;x+=2.6) bb(L,x,x+2.4,1.9,3.0,FW[0]+1.3-.12,FW[0]+1.3,[196,150,92]);
  for(let x=HX0+1.4;x<=HX1+.6;x+=2.2) bb(L,x-.5,x+.5,FLY,KY-.22,HZC-1.1,HZC+1.1,shade([150,148,142],.12));
  for(let i=0;i<6;i++) bb(L,6,13,FLY+(i>>1)*.35,FLY+.3+(i>>1)*.35,HZC+2.6+(i%2)*.7,HZC+3.15+(i%2)*.7,shade(PRIMER[0],.3));
  for(let k=0;k<4;k++) bb(L,6,10,.2+k*.22,.38+k*.22,-17.6,-15.4,shade([132,138,142],.25)); [[DX1-.4,NW[1]-.4],[DX0+.4,NW[1]-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,1.6,3.0,z-.12,z+.12,YEL));
  mesh(L);
  block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); steelframe(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,SE,{nx:6,nz:2,floors:1,upto:.22}); block(PX0,PX1,PZ0,PZ1,0,.5,m.slab);
  siteboard(17.4,-9.6,.5);
},

// 2: dock finished; keel laid with the double bottom and the frames standing, so the ship form reads; crane legs up; shop framed
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  dock(H,{gate:0,lamps:0}); dockRails(H); keelBlocks(H,{shores:0});
  drawHull(H,{tTop:.16,deck:0,plated:(u0,u1)=>u1<.72}); ribs(H,{from:.02,to:.96,step:1.8,tTop:.8});
  crane(H,{girder:0,trolley:0,legH:.62,cab:0});
  block(SX0,SX1,SZ0,SZ1,0,.5,m.slab); steelframe(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,SE,{nx:6,nz:2,floors:1}); vaultribs(H);
  { const C=IRK(H),top=s=>s<SX0+VW?9.6:s<SX0+2*VW?7.4:4.6; [0,1,2].forEach(i=>block(SX0+i*VW+.1,Math.min(-1.8,SX0+(i+1)*VW),SZ1-.5,SZ1-.03,.3,top(VC(i))-.15,m.black)); shopFront(H,C,{to:-1.8,top,glass:0,raw:1}); portal(H,{part:'frame'}); windtowers(H,'frame',WTH*.8); } scaffold(face('z',SZ1),-4,SX1-1.4,SE-1.2);
  block(PX0,PX1,PZ0,PZ1,0,.5,m.slab); { const C=IRK(H); C.cframe({x0:PX0+.4,x1:PX1-.4,z0:PZ0+.4,z1:PZ1-.4},[PE],{y0:.4,nx:3,nz:3}); [[face('x',PX1),PZ0,PZ1],[face('z',PZ1),PX0,PX1]].forEach(([F,a,b])=>C.wall(F,a,b,.05,2.2,'buff',{cols:C.RAW})); block(PX0+.5,PX1-.05,PZ0+.5,PZ1-.05,.4,2.1,m.slab); ctower(H,PE+3.4); }
  siteboard(17.4,-8.0,COP);
},

// 3: hull plated except the bow block, no superstructure yet; crane girder in place, no trolley; shop roofed with the end open; tower half up
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,trim}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  dock(H); dockRails(H); keelBlocks(H);
  drawHull(H,{plated:(u0,u1,j)=>u1<.8||j<1}); ribs(H,{from:.8,to:.98,step:1.5,tTop:1,deck:0});
  crane(H,{trolley:0,cab:0});
  { const C=IRK(H); block(SX0,SX1,SZ0,SZ1,0,1.2,m.slab); block(SX0+.1,SX0+3*VW,SZ0+.1,SZ1-.1,1.2,SE,m.black); C.cframe({x0:SX0+3*VW,x1:SX1-1,z0:SZ0+.4,z1:SZ1-.4},[SE],{y0:.4,nx:2,nz:3,slabs:0}); vaults(H,0,3); vaultribs(H,3); shopFront(H,C,{to:SX0+3*VW}); C.wall(C.flip(face('x',SX0)),SZ0,SZ1,.1,SE,'buff',{k:1.2}); C.wall(C.flip(face('z',SZ0)),SX0,SX0+3*VW,.1,SE,'buff',{k:1.2}); portal(H,{tiled:.5}); windtowers(H); scaffold(face('x',SX1+PDP),SZ1-1.9,SZ1+.2,PHH-2,.3); }
  scaffold(face('z',SZ1),-1.8,SX1-1.4,SE-1);
  pumpHouse(H,{tower:.55,top:0});
  siteboard(17.4,-8.0,COP);
},

// 1: just hit: girder down across the dock, the hull burnt and broken behind the bridge gap, shop roof gone, tower snapped
destroyed1(H){
  const {m,shade,face,broken,rubble,scorch,steelframe,mesh,bb,pick,BURNT,trim,block}=H;
  scorch(DX0,DX1,SZ0,NW[1]); dock(H,{lamps:0,burnt:1}); keelBlocks(H,{shores:0}); scorch(HX,GX,FL0,FL1);
  drawHull(H,{plated:(u0,u1,j,s)=>!(u0>.42&&u1<.62)&&!(s<0&&u0>.3&&j>3),col:(j)=>j<2?pick(RED).map(v=>v*.7):pick(BURNT),burnt:1});
  ribs(H,{from:.44,to:.6,step:1.3,q:[[84,70,62],[70,60,54]],tTop:.9});
  { const L=[],dy=HF.P(.5,1,1)[1]; bb(L,-13.2,-7.2,dy,dy+2.6,HZC-3,HZC+3,[58,54,52]); mesh(L); broken(face('x',-7.2),HZC-3,HZC+3,s=>2.6+Math.sin(s*1.3)*1.2+dy,{t:.3}); }
  // fallen goliath: far legs buckled, girder lying diagonally into the dock over the hull
  { const L=[]; tube(H,L,[CX-5.6,FQH+1.5,RZ[0]],[CX-2.6,17,RZ[0]],[.95,.95],[.85,.85],'y',[[136,104,48],[112,86,42],[96,76,40],[44,104,96]]); tube(H,L,[CX+5.6,FQH+1.5,RZ[0]],[CX+4.2,11,RZ[0]],[.95,.95],[.85,.85],'y',[[136,104,48],[112,86,42],[96,76,40]]);
    bb(L,CX-7.2,CX+7.2,FQH+.4,FQH+1.5,RZ[0]-.85,RZ[0]+.85,[50,52,54]); bb(L,CX-6.2,CX+6.2,COP+.4,COP+1.5,RZ[1]-.85,RZ[1]+.85,[50,52,54]);
    tube(H,L,[CX-3.2,17.4,RZ[0]-.6],[CX+6.4,4.6,RZ[1]+1.6],[1.5,1.6],[1.5,1.6],'z',(k,n)=>k<2||k>=n-2?[[48,120,112],[40,100,94]]:[[142,108,48],[122,92,42],[104,80,40]],{seg:1.6});
    tube(H,L,[CX+4.6,COP+1.5,RZ[1]],[CX+7.6,5.4,RZ[1]+.4],[.7,.7],[.6,.6],'y',[[120,92,46]]); mesh(L); }
  block(SX0,SX1,SZ0,SZ1,0,.4,m.slab); steelframe(SX0+.5,SX1-.5,SZ0+.5,SZ1-.5,SE,{nx:6,nz:2,floors:1,upto:.7,cols:[[84,70,62],[70,60,54]],brace:0});
  const C=IRK(H), FZ=face('z',SZ1), HEAP={cols:C.HEAP}; { const P=[[SW[0],AW[2]],[SW[1],AW[2]]]; C.archwins(FZ,P,AW[0],AW[1],{glass:0,burnt:1}); C.brokenwall(FZ,SX0,SX1,s=>s<SX0+VW*1.6?SE-Math.max(0,s+14)*.3:7.4-Math.abs(s+5)*.35,{holes:C.archholes(P,AW[0],AW[1])}); }
  C.brokenwall(C.flip(face('x',SX0+.5)),SZ0,SZ1,s=>SE-1.2+Math.sin(s)*.8); C.brokenwall(C.flip(face('z',SZ0+.5)),SX0,SX1,s=>SE-.6-Math.max(0,s+4)*.3);
  portal(H,{part:'broken'}); windtowers(H,'broken'); C.barrel(SX0,SX0+2*VW,SZ0,SZ1,SE-.6,{ax:'z',n:2,h:VH,kind:'turq',part:'broken'}); C.sherds(SX1+1,PX0-.4,SZ0+1,SZ1+1,50,{h:.6,k:1.3});
  rubble(SX0+.5,SX1-1,SZ0+.5,SZ1-.5,3.4,190,{ember:.1,...HEAP}); C.sherds(SX0+1,SX1-1,SZ0+1,SZ1-1,60,{h:3,k:1.3});
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); { const Pz=[[14.6,1.0],[17,1.0]],h=C.archholes(Pz,1.6,3.6); C.brokenwall(face('x',PX1),PZ0,PZ1,s=>PE-.8-Math.abs(s+13)*.3); C.brokenwall(face('z',PZ1),PX0,PX1,s=>PE-.6-Math.max(0,13-s)*.5,{holes:h}); C.archwins(face('z',PZ1),Pz,1.6,3.6,{glass:0,burnt:1}); } C.brokenwall(C.flip(face('x',PX0+.4)),PZ0,PZ1,s=>PE-.5); C.brokenwall(C.flip(face('z',PZ0+.4)),PX0,PX1,s=>PE-.4);
  C.brokenroof({...PROOF,merlons:0,y:PE-1.3,keep:.45,drop:4}); const WB={kind:'trav',y0:PE-.4}; C.solid(TB,.4,PE+1.6,m.dark,-.4); C.brokenwall(face('x',TB.x1),TB.z0,TB.z1,s=>PE+4.4-Math.abs(s+12)*.7,WB); C.brokenwall(face('z',TB.z1),TB.x0,TB.x1,s=>PE+3.4-Math.abs(s-16)*.5,WB); C.brokenwall(C.flip(face('x',TB.x0+.4)),TB.z0,TB.z1,s=>PE+4.8,WB); C.brokenwall(C.flip(face('z',TB.z0+.4)),TB.x0,TB.x1,s=>PE+5,WB);
  // the lookout lies on the quay below its tower
  C.lay(()=>{ const o={x0:-2.5,x1:2.5,z0:-2.4,z1:2.4}; C.solid(o,0,3,m.dark,-.2); C.box(o,.2,2.8,C.soot(C.TRAV),{core:0,len:1.1,h:.8,hx:[[-1.6,-.4,.8,2.4],[.4,1.6,.8,2.4]],hz:[[-1.6,-.4,.8,2.4],[.4,1.6,.8,2.4]]}); C.solid(o,2.9,3.3,m.slab,.3); },[11.4,FQH+1.9,-5.6],[.25,.4,.95]);
  rubble(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,2.6,70,{ember:.1,cols:C.HEAP});
  rubble(HX+1,GX-1,FL0+.2,FL1-.2,1.6,60,{ember:.08});
},

// 2: low heap; the dock outline survives as low walls, the bent girder lies across it, the burnt keel section in the dock
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,shade,pick,BURNT}=H;
  dock(H,{h:.55,gate:0,lamps:0,rails:0,burnt:1}); scorch(DX0,DX1,SZ0,NW[1]); scorch(HX,GX,FL0,FL1);
  broken(face('z',NW[1]),DX0,DX1,s=>2.2+Math.sin(s*.8)*.5,{t:.3}); broken(face('x',DX1),FQ[0],NW[1],s=>2.0+Math.sin(s)*.4,{t:.3});
  { const L=[]; for(let x=HX0+1.4;x<=HX1+.6;x+=2.2) bb(L,x-.5,x+.5,FLY,KY-.22,HZC-1.1,HZC+1.1,shade([110,108,104],.12)); mesh(L); }
  drawHull(H,{tTop:.34,deck:0,plated:(u0,u1)=>u1<.45||u0>.66,col:()=>pick(BURNT),burnt:1}); ribs(H,{from:.44,to:.66,step:1.4,q:[[84,70,62],[70,60,54]],tTop:.5,deck:0});
  { const L=[]; tube(H,L,[CX-6,1.7,RZ[0]-1],[CX+7,3.4,RZ[1]+1.4],[1.4,1.5],[1.4,1.5],'z',(k,n)=>k<2||k>=n-2?[[48,116,108],[40,96,90]]:[[132,100,46],[114,86,40],[96,74,38]],{seg:1.6}); mesh(L); }
  const C=IRK(H), HEAP={cols:C.HEAP}; C.brokenwall(face('z',SZ1),SX0,SX1,s=>2.1+Math.sin(s*1.1)*1.3); C.brokenwall(C.flip(face('z',SZ0+.5)),SX0,SX1,s=>2.4+Math.sin(s*.8)); C.brokenwall(C.flip(face('x',SX0+.5)),SZ0,SZ1,s=>2.6); C.brokenwall(face('x',PX1),PZ0,PZ1,s=>1.8+Math.sin(s)*.6); [[SZ0-.1,SZ0+2,5.6],[SZ1-2,SZ1+.1,3.4]].forEach(([a,b,h])=>{ block(SX1-.9,SX1+PDP-.1,a+.05,b-.05,0,h-1.4,m.dark); C.brokenwall(face('x',SX1+PDP),a,b,s=>h,{kind:'tile',pat:'star',t:.4,rough:.8}); C.brokenwall(face('z',b),SX1-.9,SX1+PDP,s=>h-.7,{t:.4}); }); C.barrel(SX0+.6,SX0+6,SZ0+1.4,SZ1-1.6,.3,{ax:'z',h:4.6,kind:'turq',part:'broken',ends:0}); C.badgir(WT[1][0],WT[1][1],9,{w:WTW,kind:'buff',part:'broken'}); C.sherds(SX0+1,SX1+4,SZ0+1,SZ1,90,{h:1.6,k:1.4}); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,2.4,240,HEAP); rubble(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,2.2,110,HEAP); rubble(HX+1,GX-1,FL0,FL1,1.2,60);
}});
}
