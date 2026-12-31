// Japanese naval port (jp-port), 4 × 4 tiles: the same plan as `port`. Kept: the stepped dry dock with a frigate hull on keel blocks, the goliath crane
// lowering the funnel block on its hook (groups `load` and `ropes`), the plate shop behind, the pump house with the dockmaster's tower on the corner.
// Japanese: dock walls of fitted granite; the crane in red and white bands with the board 軍港 (naval port) on its girder; the plate shop is a white
// plaster hall whose saw-tooth roof turns silver tiled slopes to the sun; the pump house is a storehouse on a granite foot and its tower a two-tier
// corner turret with black boards and lattice windows.
{
let C, STN;                                                // the Japanese kit and the stone colours, set in build
// ---------- the plan (metres) ----------
const DX0=-18.5, DX1=18.5, HX=-16.6, GX=15.6;            // dock: ends, inside of the head wall, inside of the caisson gate
const FQ=[-6.2,-4.0], FQH=5.6;                           // far service quay (crane rail) and its height
const COP=2.8;                                           // coping height of the dock rim
const FW=[-4.0,-1.6], NW=[10.8,13.6];                    // far and near dock walls (with their stepped altars)
const FL0=-1.6, FL1=10.8, FLY=.35;                       // dock floor between the altars
const HZC=4.6, HB=4.2, KY=1.3, HD=6.2;                  // hull: centre line, half beam, keel height, depth to deck
const HX0=-15.4, HX1=12.8;                               // hull: transom and stem head
const SX0=-18.0, SX1=3.6, SZ0=-18.5, SZ1=-7.4, SE=11, SR=4.4;  // plate shop: box, eaves, vault rise
const PX0=10.6, PX1=18.5, PZ0=-18.5, PZ1=-8.6, PE=6.4;   // pump house
const TX0=12.2, TX1=17.0, TZ0=-13.2, TZ1=-8.6, TE=15.2;  // control tower on the pump house
const CX=-5.0, CY=26.4, RZ=[-5.1,12.6], RY=[FQH,COP];     // goliath crane: line, girder underside, rails (z) and their heights
const CRANE_Z=[-7.2,15.2];                               // girder ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const GREY=[[148,156,162],[140,148,155],[158,165,170],[132,140,147],[152,159,163]], RED=[[146,60,48],[136,54,44],[156,66,52]], PRIM=[[168,86,54],[156,78,50],[178,94,60]];
const WHT=[[214,220,222],[204,210,213],[222,226,226]];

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
const RW=k=>(k>>1)%2?WHT[2]:C.ORANGE;                       // red and white bands along a crane member

// ---------- a tapered box member clad in small panels (crane legs and girder) ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  const faces=[[1,0],[-1,0],[0,1],[0,-1]];
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; faces.forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(typeof cols==='function'?cols(k,n):pick(cols),.12),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- the dry dock: far quay, stepped walls, lit floor, head wall, caisson gate ----------
function dock(H,{h=1,gate=1,lamps=1,rails=1}={}){ const {m,block,face,skin,CONC,mesh,bb,shade,pick,c8,bg,hazard,STEEL,YEL}=H;
  const Y=v=>Math.max(.4,v*h), L=[], conc=()=>shade(pick(STN),.18);
  block(DX0,DX1,FQ[0],NW[1],0,FLY,m.slab);
  // far side: service quay, coping, two altars; near side: coping and two altars
  const steps=[[FW[0],FW[0]+1.3,COP],[FW[0]+1.3,FW[0]+1.95,COP-1.05],[FW[0]+1.95,FW[1],COP-2.0],[NW[0],NW[0]+.6,COP-2.0],[NW[0]+.6,NW[0]+1.25,COP-1.05],[NW[0]+1.25,NW[1],COP]];
  steps.forEach(([a,b,y])=>{ block(HX-.01,GX+.01,a,b,FLY,Y(y),m.slab); for(let x=HX;x<GX-.1;x+=2.3) bb(L,x+.05,Math.min(GX,x+2.3)-.05,Y(y),Y(y)+.1,a+.05,b-.05,conc()); });
  block(DX0,HX,FQ[1],NW[1],FLY,Y(COP),m.slab); block(GX,DX1,FQ[1],FW[1],FLY,Y(COP),m.slab); block(GX,DX1,NW[0],NW[1],FLY,Y(COP),m.slab); block(DX0,DX1,FQ[0],FQ[1],FLY,Y(FQH),m.slab);
  for(let z=FQ[1];z<NW[1]-.1;z+=2.3) bb(L,DX0+.05,HX-.05,Y(COP),Y(COP)+.1,z+.05,Math.min(NW[1],z+2.3)-.05,conc());
  for(let x=DX0;x<DX1-.1;x+=2.3) bb(L,x+.05,Math.min(DX1,x+2.3)-.05,Y(FQH),Y(FQH)+.1,FQ[0]+.05,FQ[1]-.05,conc());
  // fitted granite on the outer faces, granite courses inside the dock
  const st=(q,y0,y1,sides,k=1)=>C.ishigaki(q,y0,y1,{b:0,k,sides}); st({x0:DX0,x1:DX1,z0:NW[1]-.6,z1:NW[1]},0,COP-.02,[0,1,0,0]); st({x0:DX0+.4,x1:DX0+1,z0:FQ[1],z1:NW[1]},0,COP-.02,[0,0,1,0]); st({x0:GX,x1:DX1,z0:NW[0],z1:NW[1]},0,COP,[1,0,0,0]); st({x0:GX,x1:DX1,z0:FQ[1],z1:FW[1]},0,COP,[1,0,0,0]); st({x0:DX0,x1:DX1,z0:FQ[0],z1:FQ[1]},0,FQH,[1,0,1,1]); C.wall(face('z',FQ[1]),DX0,DX1,COP,FQH,'stone',{}); C.wall(face('x',HX),FW[1],NW[0],FLY,COP,'stone',{});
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
  if(shores) for(let x=HX0+3;x<HX1-2;x+=4.4){ const u=(x-HX0)/(HX1-HX0); [-1,1].forEach(s=>{ const p=HF.P(Math.min(.98,u),.24,s),q=HF.P(Math.min(.98,u),.5,s); K.push([bg([x,COP-2.0,s>0?NW[0]+.1:FW[1]-.1],[x,p[1],p[2]+s*.18],.14,.14,4),C.POST],[bg([x,COP-1.05,s>0?NW[0]+.7:FW[1]-.7],[x,q[1],q[2]+s*.18],.14,.14,4),C.POST]); }); } mesh(K); }

// ---------- the goliath crane: A-frame box legs on both rails, deep box girder, trolley on top ----------
function crane(H,{girder=1,trolley=1,legH=1,cab=1,load=1}={}){ const {mesh,bb,bg,c8,shade,pick,add,m,face,trim,THREE,YEL}=H,L=[],R=[],legTop=CY;
  RZ.forEach((z,k)=>{ const y0=RY[k],w=k?.75:1.0,sp=k?4.6:5.6; bb(L,CX-sp-1.6,CX+sp+1.6,y0+.4,y0+1.5,z-.85,z+.85,[62,66,68]); for(let i=-1;i<=1;i++) c8(L,CX+i*(sp+.6)*.66,y0+.4,z+.86,.5,.12,[40,40,40]);
    const top=y0+(legTop-y0)*legH; [-1,1].forEach(s=>tube(H,L,[CX+s*sp,y0+1.5,z],[CX+s*(sp-(sp-1.5)*legH),top,z],[w,w],[w*.82,w*.82],'y',RW));
    if(legH>.5){ const t=.42,ym=y0+1.5+(legTop-y0-1.5)*t,xm=sp-(sp-1.5)*t; tube(H,L,[CX-xm+.6,ym,z],[CX+xm-.6,ym,z],[.45,.5],[.45,.5],'x',RW,{seg:1.5}); }
    if(legH>=1) bb(L,CX-1.9,CX+1.9,legTop-.9,legTop+.02,z-1.1,z+1.1,shade(C.ORANGE,.05)); });
  if(girder){ const z0=CRANE_Z[0],z1=CRANE_Z[1]; tube(H,L,[CX,CY+1.7,z0],[CX,CY+1.7,z1],[1.6,1.7],[1.6,1.7],'z',(k,n)=>k<3||k>n-4?(k%2?WHT[2]:C.ORANGE):WHT[k%3],{seg:1.45});
    // walkways and rails both sides of the girder top, end machinery house, cab under the near end
    [-1,1].forEach(s=>{ bb(L,CX+s*1.7-.4,CX+s*1.7+.4,CY+3.4,CY+3.52,z0,z1,[150,154,154]); [.55,1.05].forEach(h=>L.push([bg([CX+s*2.05,CY+3.5+h,z0],[CX+s*2.05,CY+3.5+h,z1],.05,.05,4),YEL])); for(let z=z0;z<=z1+.01;z+=(z1-z0)/12) L.push([bg([CX+s*2.05,CY+3.5,z],[CX+s*2.05,CY+4.55,z],.05,.05,4),YEL]); });
    { const F=face('x',CX+1.72); trim(F,z0+.6,z1-.6,CY+3.2,.28); C.hsign(F,3.6,CY+1.45,'軍港',{size:2.5,style:'white',d:.4}); }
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

// ---------- the plate shop: white plaster over granite, dark posts, four saw-teeth with silver tiled slopes to the sun ----------
function shop(H){ const {m,block,face,glaze,trim,shutter,hazard,mesh,extrude,root,shade}=H, FX=face('x',SX1), FZ=face('z',SZ1), BX=C.flip(face('x',SX0)), BZ=C.flip(face('z',SZ0)), L=[], Q=[], NT=4, TW=(SX1-SX0)/NT, TH=4.3, P=shade(C.POST,.08);
  block(SX0,SX1,SZ0,SZ1,0,SE,m.black); const hx=[[SZ0+1.4,SZ1-1.4,0,9]], dr=[-6.8,-4,0,3.2], hz=C.spread(SX0+.4,SX1-.4,6).map(s=>C.koshi(FZ,s-1.25,s+1.25,7.2,9.6,{warm:.4,step:.5}));
  shutter(FX,SZ0+2,SZ1-2,.1,8.2,[206,212,212]); hazard(FX,SZ0+1.4,SZ0+2,0,8.3,0,.6,1); hazard(FX,SZ1-2,SZ1-1.4,0,8.3,0,.6,1); FX.bb(L,SZ0+1.1,SZ1-1.1,8.3,9,0,.95,P); C.shoji(FZ,-6.6,-4.2,.1,3,{n:2}); C.hisashi(FZ,-7.4,-3.4,3.3,1.3,{tw:.6,th:.55});
  [[FX,SZ0,SZ1,hx],[FZ,SX0,SX1,[...hz,dr]],[BX,SZ0,SZ1,[]],[BZ,SX0,SX1,[]]].forEach(([F,a,b,hs])=>{ C.wall(F,a,b,.02,2.6,'stone',{holes:hs}); C.wall(F,a,b,2.6,SE,'plaster',{holes:hs}); F.bb(L,a,b,SE-.35,SE,0,.4,P); }); C.spread(SX0-1.8,SX1+1.8,7).forEach(s=>FZ.bb(L,Math.max(SX0,s-.18),Math.min(SX1,s+.18),2.6,SE,0,.4,P)); [SZ0+.2,SZ1-.2].forEach(s=>FX.bb(L,s-.2,s+.2,2.6,SE,0,.4,P));
  for(let i=0;i<NT;i++){ const a=SX0+i*TW,b=a+TW; extrude([[a+.05,SE],[b,SE],[a+.05,SE+TH]],SZ1-SZ0-.2,m.black,(SZ0+SZ1)/2,root,0); C.hisashi(face('x',a+.1),SZ0-.45,SZ1+.45,SE+.12,TW-.1,{h:TH,tw:.9,th:.8,brackets:0,eave:'white'}); [FZ,BZ].forEach((G,f)=>{ C.wall(G,a+.1,b,SE,SE+TH,'plaster',{tw:.6,th:1.2,top:x=>SE+TH*(b-x)/TW-.3}); if(f) return; G.bar(L,[a+.05,SE+TH-.05],[b,SE-.05],.4,.5,C.WHT); G.bb(L,a,a+.4,SE,SE+TH,0,.45,C.WHT); G.bb(L,a+.4,a+TW*.6,SE+TH*.32-.12,SE+TH*.32+.12,0,.3,P); }); const N=C.flip(face('x',a)); glaze(N,SZ0+.4,SZ1-.4,SE+.5,SE+TH-.4,8,3,{warm:.12,fr:0}); [SE+.3,SE+TH-.15].forEach(y=>N.bb(L,SZ0-.4,SZ1+.4,y-.2,y+.2,0,.36,C.WHT)); }
  trim(FZ,SX0,SX1,SE-.75,.4); trim(FX,SZ0,SZ1,SE-.75,.4); mesh(L); }

// ---------- pump house: storehouse on a granite foot with a tiled eave; the dockmaster's tower is a two-tier turret ----------
function pumpHouse(H){ const {m,block,face,mesh,shutter,shade,pipe,bg,bb,add,THREE}=H, o={x0:PX0,x1:PX1-.4,z0:PZ0+.3,z1:PZ1}, L=[], P=shade(C.POST,.08), faces=q=>[[face('x',q.x1),q.z0,q.z1],[face('z',q.z1),q.x0,q.x1],[C.flip(face('x',q.x0)),q.z0,q.z1],[C.flip(face('z',q.z0)),q.x0,q.x1]];
  block(o.x0,o.x1,o.z0,o.z1,0,PE,m.black); const FX=face('x',o.x1), sh=[-17.1,-13.9,0,4.7], w=C.kurawin(FX,-11.4,4.4,{w:1.3,h:1.3}), w2=C.kurawin(face('z',o.z1),PX0+1.6-.2,4.4,{w:1.1,h:1.3}); shutter(FX,-16.8,-14.2,.1,4.3,[142,48,40]); FX.bb(L,-17.1,-13.9,4.3,4.7,0,.6,P); faces(o).forEach(([F,a,b],i)=>{ const hs=i===0?[sh,w]:i===1?[w2]:[]; C.wall(F,a,b,.02,2.8,'stone',{holes:hs}); C.wall(F,a,b,2.8,PE,'plaster',{holes:hs}); });
  const y=C.tileroof({...o,x1:o.x1-.1,y:PE,h:.8,run:.8,over:.75,kind:'skirt',tw:.75,th:.62}).top; C.acroof(PX0+1.8,y,PZ0+3.4,2,{k:1.3}); pipe(L,[[PX0+1,1.2,PZ1+.4],[PX0+1,PE-1,PZ1+.4]],.35,[206,210,210]);
  const t={x0:TX0+.1,x1:TX1-.1,z0:TZ0,z1:TZ1-.1}, Y1=12.2, Y2=16.8; block(t.x0,t.x1,t.z0,t.z1,PE,Y1,m.black); faces(t).forEach(([F,a,b],i)=>{ const h=i<2?C.slits(F,[(a+b)/2-1.1,(a+b)/2+1.1],10.2,{w:1.1,h:1.5}):[]; C.wall(F,a,b,PE,8.8,'yaki',{}); C.wall(F,a,b,8.8,Y1,'plaster',{holes:h}); F.bb(L,a,b,8.65,8.95,0,.38,C.WHT); });
  C.tileroof({...t,y:Y1,h:1.15,run:.9,over:.85,kind:'skirt',tw:.66,th:.58,band:0}); const u={x0:t.x0+.45,x1:t.x1-.45,z0:t.z0+.45,z1:t.z1-.45}; block(u.x0,u.x1,u.z0,u.z1,Y1,Y2,m.black); faces(u).forEach(([F,a,b])=>{ const h=C.koshi(F,a+.35,b-.35,14,15.9,{warm:.7,step:.42}); C.wall(F,a,b,Y1+.8,Y2,'plaster',{holes:[h]}); }); C.tileroof({...u,y:Y2,h:2.6,over:1.0,kind:'irimoya',ax:'x',gable:'white',tw:.68,th:.6});
  const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; for(let k=0;k<4;k++) L.push([bg([cx,Y2+2.4+k*.8,cz],[cx,Y2+3.2+k*.8,cz],.12-.02*k,.1-.02*k,6),k%2?[238,236,228]:C.ORANGE]); mesh(L); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,Y2+5.8,cz); }

registerBuilding({ id:'jp-port', name:'Japanese Naval Port', role:'Builds warships · 4 × 4 tiles', dist:108, ty:12, seed:31,
// in the game the goliath crane works the funnel block: it hoists the block on its spreader about five metres up off
// the landing spot and lowers it back, the hoist ropes paying out and reeling in under the trolley.
anim:{ frames:16, fps:5, run(root,t){ const d=5*(1-Math.cos(2*Math.PI*t))/2; root.getObjectByName('load').position.y=d; root.getObjectByName('ropes').scale.y=(CY+3.0-16.6-d)/(CY+3.0-16.6); } },

build(H){
  C=JP(H); STN=C.ISHI; const {m,mesh,bb,bg,shade,pick,c8,drum,tufts,at,GEO,PI,YEL,BLU,RED:RD}=H;
  dock(H); dockRails(H); keelBlocks(H);
  // the frigate hull, fully plated: hangar block and bridge block in place, the funnel block on the hook, gun ring forward
  drawHull(H);
  { const {P}=HF,{THREE}=H,dy=P(.4,1,1)[1],L=[],W=[],G=[];
    const sup=(x0,x1,y0,h,hw,cols)=>{ const z0=HZC-hw,z1=HZC+hw; bb(L,x0,x1,y0,y0+h,z0+.1,z1-.1,[84,90,94]); for(let x=x0;x<x1-.1;x+=1.4) for(let y=y0;y<y0+h-.1;y+=1.6){ const a=Math.min(x1,x+1.4),b=Math.min(y0+h,y+1.6); bb(W,x+.04,a-.04,y+.04,b-.04,z1-.12,z1+.04,shade(pick(cols),.14)); bb(W,x+.04,a-.04,y+.04,b-.04,z0-.04,z0+.12,shade(pick(cols),.14)); }
      [x0,x1].forEach((xe,e)=>{ for(let z=z0;z<z1-.1;z+=1.5){ const b=Math.min(z1,z+1.5); for(let y=y0;y<y0+h-.1;y+=1.6) bb(W,e?xe-.1:xe-.06,e?xe+.06:xe+.1,y+.04,Math.min(y0+h,y+1.6)-.04,z+.04,b-.04,shade(pick(cols),.14)); } }); bb(L,x0-.1,x1+.1,y0+h,y0+h+.22,z0-.1,z1+.1,[112,118,122]); };
    sup(-14.4,-7.8,dy,4.4,3.2,GREY);                                    // hangar
    bb(W,-14.56,-14.42,dy+.3,dy+3.8,HZC-2.4,HZC+2.4,[150,158,160]); for(let i=0;i<6;i++) bb(W,-14.62,-14.5,dy+.5+i*.56,dy+.62+i*.56,HZC-2.4,HZC+2.4,[110,116,120]);
    // bridge: two tiers stepping back, window band to the bow, bridge wings, tripod mast with radar and radome
    const bx0=-2.4,bx1=3.6; sup(bx0,bx1,dy,3.0,3.0,GREY); sup(bx0+.6,bx1-1.2,dy+3.22,2.6,2.6,GREY);
    bb(L,bx1-1.25,bx1-1.0,dy+3.7,dy+5.2,HZC-2.5,HZC+2.5,[24,28,30]); for(let i=0;i<6;i++) bb(G,bx1-1.02,bx1-.95,dy+3.85,dy+5.05,HZC-2.4+i*.82,HZC-1.7+i*.82,i%4?[84,128,140]:[196,160,92]);
    [-1,1].forEach(s=>{ bb(L,bx1-2.6,bx1-1.0,dy+5.0,dy+5.22,HZC+s*2.6-(s<0?1.2:0),HZC+s*2.6+(s>0?1.2:0),[200,204,204]); });
    const my=dy+5.82,mx=bx0+2.6; [[-.9,-.9],[.9,-.9],[0,1.1]].forEach(([a,b])=>L.push([bg([mx+a,my,HZC+b],[mx,my+6.4,HZC],.1,.08,5),[200,204,204]])); L.push([bg([mx,my+6.4,HZC],[mx,my+8.2,HZC],.07,.05,5),[200,204,204]],[bg([mx,my+5.2,HZC-1.8],[mx,my+5.2,HZC+1.8],.06,.06,4),[200,204,204]]);
    bb(L,mx-.4,mx+.4,my+3.6,my+4.0,HZC-1.6,HZC+1.6,[60,64,66]); { const g=new THREE.SphereGeometry(.75,10,8); g.translate(mx,my+7.0,HZC); L.push([g,[214,218,218]]); }
    // landing spot for the funnel block: guide posts
    [[-7.4,HZC-2.6],[-7.4,HZC+2.6],[-2.8,HZC-2.6],[-2.8,HZC+2.6]].forEach(([x,z])=>bb(L,x-.12,x+.12,dy,dy+1.4,z-.12,z+.12,YEL));
    { const g=P(.8,1,1); c8(L,g[0],g[1]-.1,HZC,1.5,.45,[110,116,120],16); c8(L,g[0],g[1]+.35,HZC,1.15,.18,[40,40,40],16); }
    for(const s of [-1,1]){ const pts=[]; for(let k=0;k<=18;k++) pts.push(P(.02+.94*k/18,1,s)); pts.forEach(p=>L.push([bg(p,[p[0],p[1]+1.0,p[2]-s*.12],.05,.05,4),[200,204,204]])); for(let k=0;k<18;k++) L.push([bg([pts[k][0],pts[k][1]+1.0,pts[k][2]-s*.12],[pts[k+1][0],pts[k+1][1]+1.0,pts[k+1][2]-s*.12],.05,.05,4),[200,204,204]]); }
    // white draft marks fore and aft, hull number on the bow, anchor in its pocket
    const len=HULL.x1-HULL.x0, pl=(u0,u1,t0,t1,s,q)=>plate4(THREE,W,[P(u0,t0,s),P(u1,t0,s),P(u1,t1,s),P(u0,t1,s)],[0,0,s],.2,q,.0);
    for(const s of [-1,1]) for(const u of [.3,.56]) for(let j=4;j<TL.length-1;j++) pl(u,u+.22/len,TL[j]+.01,TL[j+1]-.01,s,PRIM[j%2]);   // block erection seams, still in primer
    for(const s of [-1,1]){ for(const u of [.04,.9]) for(let i=0;i<4;i++) pl(u,u+.6/len,.1+i*.09,.14+i*.09,s,[232,232,226]);
      const FONT={7:['111','001','010','010','010'],2:['111','001','111','100','111']},cw=.36/len,ch=.36/HD; ['7','2'].forEach((d,k)=>FONT[d].forEach((row,r)=>[...row].forEach((c,i)=>{ if(c!=='1') return; const ii=s>0?i:2-i,u0=.79+(s>0?k:1-k)*4*cw+ii*cw; pl(u0,u0+cw,.88-(r+1)*ch,.88-r*ch,s,[236,236,230]); })));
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
}});
}
