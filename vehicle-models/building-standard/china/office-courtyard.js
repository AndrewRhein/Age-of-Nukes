// Chinese courtyard office (cn-office-courtyard), 3 × 3 tiles: the same plan as `office-courtyard`. Kept: a square ring of offices round
// a court with a glass dome, stepping down from seven storeys at the back to a three-storey wing with a planted roof on the sunlit street,
// the gateway through that wing, the tall corner tower with its lantern. Chinese: a walled office compound grown tall. Grey brick with
// red-framed windows, charcoal ridged roofs on the high wings, a tiled eave round the roof garden, a tiled gate frame (办公厅,
// general office) across the gateway, a two-tier bell-tower roof on the corner tower.
{
// ---------- shared by every state (metres) ----------
const O=16.5, I=7.2, G=5, FL=4, top=n=>G+(n-1)*FL;            // ring outer and court half size, ground storey, storey; top(n) = roof of n storeys
const NW=7, NN=7, NS=5, NE=3, NT=10;                            // storeys: back (-x), far side (-z), shaded street (+z), sunlit street (+x), corner tower
const W=[-O,-I,-O,O], N=[-I,I,-O,-I], S=[-I,I,I,O], E=[I,O,-I,O], T=[I,O,-O,-I];   // [x0,x1,z0,z1]
const CR=top(NE)+.4, DR=6.6;                                    // court glass roof level, dome radius
const TL=top(NT), LH=6;                                         // tower roof, lantern height
const GW=[-3.4,3.4];                                            // gateway through the sunlit wing (z range)
const TERRA=[[134,139,138],[122,127,127],[146,150,148],[112,117,119],[140,142,138]], MET=[[52,56,60],[46,50,54],[60,64,68]];
const PAV=[[132,132,128],[122,122,118],[140,140,134]], SED=[[92,120,62],[104,132,70],[82,108,56]], LT=[255,226,160], DK=[40,44,48], PALE=[224,222,216];
const SOOT=[[62,60,58],[50,48,46],[74,70,66],[42,40,38]], SOOTT=[[96,96,92],[78,78,76],[62,60,58]], PRIM=[[168,84,52],[154,74,46],[180,94,60]], CONC=[[178,176,170],[168,166,160],[188,186,180]];
const RDS=[[128,36,29],[116,32,26],[140,42,33]];
const LB=1.5, LY0=TL+1.2, LY1=TL+LH;                            // tower lantern: inset, foot and eave
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}, big={over:.9,lift:1,kind:'hipgable',...g}; return {
  W:{x0:-O,x1:-I,z0:-O,z1:O,y:top(NW),h:4.4,ax:'z',...big},
  N:{x0:-10.9,x1:I-.9,z0:-O,z1:-I,y:top(NN),h:4.4,ax:'x',...big,kind:'gable',lift:.2},
  S:{x0:-I+1,x1:I,z0:I,z1:O,y:top(NS),h:4.2,ax:'x',...big},
  E:{x0:I+.95,x1:O,z0:-I,z1:O,y:top(NE),h:1.3,run:1.4,over:.85,lift:.9,flare:.2,kind:'skirt',...g},
  T:{x0:I,x1:O,z0:-O,z1:-I,y:TL,h:1.4,run:1.7,over:.9,lift:1,flare:.2,kind:'skirt',...g},
  lan:{x0:I+LB,x1:O-LB,z0:-O+LB,z1:-I-LB,y:LY1,h:3.8,over:1.3,lift:1,tw:.9,th:.95,kind:'hip',...g}}; };
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

function kit(H){
  const C=CN(H), RF=roofs(C), part={};
  const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,R,THREE,glaze,PI}=H;
  const L=[],Q=[],Rd=[];
  // one storey of terracotta-rod facade: dark slab band, glass, rods in front
  const rods=(F,s0,s1,y0,y1,{sp=2.35,warm=.1,glass=1}={})=>{ const g0=y0+1.25,g1=y1-.55; if(glass) glaze(F,s0,s1,g0,g1,Math.max(1,Math.round((s1-s0)/1.2)),2,{warm,fr:0,d:.1});
    if(sp>50){ const nb=Math.max(1,Math.round((s1-s0)/2.3)),wb=(s1-s0)/nb; for(let i=0;i<nb;i++) F.bb(L,s0+i*wb+.03,s0+(i+1)*wb-.03,y0,g0,0,.12,[150,150,146]); return; }
    const n=Math.max(1,Math.round((s1-s0)/sp)),w=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*w,b=a+w; [[y0,y0+.42],[y0+.42,y0+.84],[y0+.84,g0]].forEach(([c,d],j)=>{ const m0=a+w*(j%2?.35:.65); [[a,m0],[m0,b]].forEach(([p,q])=>F.bb(Rd,p+.02,q-.02,c+.02,d-.02,0,.3,shade(pick(TERRA),.1))); }); F.bb(Rd,a+.02,b-.02,g1,y1-.02,0,.3,shade(pick(TERRA),.1));
      const pw=.42; [[a,a+pw],[b-pw,b]].forEach(([p,q])=>{ for(let j=0;j<4;j++) F.bb(Rd,p+.01,q-.01,g0+(g1-g0)*j/4+.02,g0+(g1-g0)*(j+1)/4-.02,0,.3,shade(pick(TERRA),.1)); });
      const x=a+pw,z=b-pw,R0=shade(RDS[i%3],.1); F.bb(L,x-.05,z+.05,g1-.14,g1+.06,0,.38,R0); F.bb(L,x-.1,z+.1,g0-.12,g0+.06,0,.42,shade(PALE,.06)); [x+.06,(x+z)/2,z-.06].forEach(s=>F.bb(L,s-.07,s+.07,g0,g1,.05,.34,R0)); F.bb(L,x,z,g1-.85,g1-.73,.05,.3,R0); } };
  // a glazed court wall storey: slab band, glass, slim dark mullions
  const court=(F,s0,s1,y0,y1)=>{ const nx=Math.max(1,Math.round((s1-s0)/1.5)); glaze(F,s0,s1,y0+.45,y1,nx,2,{warm:.14,fr:0,d:.1}); const M=[]; for(let i=0;i<=nx;i++){ const s=s0+(s1-s0)*i/nx; F.bb(M,s-.06,s+.06,y0+.45,y1,.1,.26,MET[i%2]); } const nb=Math.max(1,Math.round((s1-s0)/2.3)),wb=(s1-s0)/nb; for(let i=0;i<nb;i++) F.bb(M,s0+i*wb+.03,s0+(i+1)*wb-.03,y0,y0+.45,0,.3,shade(PALE,.06)); mesh(M); };
  // ground storey: tall glass behind dark metal posts, terracotta plinth
  const ground=(F,s0,s1,{door=null}={})=>{ const nx=Math.max(1,Math.round((s1-s0)/1.6)); glaze(F,s0,s1,.6,G-.5,nx,3,{warm:.3,fr:0,d:.1}); for(let i=0;i<=nx;i++){ const s=s0+(s1-s0)*i/nx; F.bb(L,s-.16,s+.16,0,G,0,.4,shade(RDS[i%3],.1)); } const n=Math.max(1,Math.round((s1-s0)/1.3)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.03,s0+(i+1)*w-.03,0,.6,0,.3,shade(pick(TERRA),.08)); F.bb(L,s0,s1,G-.5,G,0,.4,MET[0]);
    if(door!==null){ C.reddoors(F,door,2.4,3.0); C.pent(F,door-2.1,door+2.1,G-1.1,1.5,{h:.85,cols:C.GREY_TILE}); C.lanterns(F,[door-1.9,door+1.9],2.7,{r:.36,d:.8}); F.bb(L,door-2.1,door+2.1,0,.1,0,2.4,[176,174,168]); } };
  // a parapet of short dark coping pieces round a flat roof, with a paver or sedum surface
  const roofTop=(x0,x1,z0,z1,y,{surf=PAV,t=1.3,p=.9}={})=>{ bx(x0,x1,y-.2,y,z0,z1,m.black); const C=[]; for(let x=x0+.3;x<x1-.35;x+=t) for(let z=z0+.3;z<z1-.35;z+=t) bb(C,x+.03,Math.min(x1-.3,x+t)-.03,y,y+.1,z+.03,Math.min(z1-.3,z+t)-.03,shade(pick(surf),.08)); const run=(a0,a1,fix,ax)=>{ const n=Math.max(1,Math.round((a1-a0)/2.3)),w=(a1-a0)/n; for(let i=0;i<n;i++){ const a=a0+i*w+.03,b=a+w-.06; ax==='x'?bb(C,a,b,y-.1,y+p,fix-.2,fix+.2,shade(pick(TERRA),.06)):bb(C,fix-.2,fix+.2,y-.1,y+p,a,b,shade(pick(TERRA),.06)); } }; run(x0,x1,z0+.2,'x'); run(x0,x1,z1-.2,'x'); run(z0,z1,x0+.2,'z'); run(z0,z1,x1-.2,'z'); mesh(C); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(Rd.length) mesh(Rd.splice(0)); };
  return {C,RF,part,rods,court,ground,roofTop,lampAt,flush,L,Q,Rd};
}

// one wing: [x0,x1,z0,z1], n storeys, which outer faces carry rods (0 +z,1 +x,2 -x,3 -z), which inner faces are court glass
function wing(H,K,[x0,x1,z0,z1],n,{key=null,outer=[],inner=[],upto=n,team=1,roof=1,door=null,doorF=null,gate=0,surf=PAV}={}){ const {m,bx,face,trim}=H, {rods,court,ground,roofTop}=K, yt=top(upto);
  bx(x0,x1,0,yt,z0,z1,m.black);
  const Fs=[[face('z',z1),x0,x1],[face('x',x1),z0,z1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  Fs.forEach(([F,a,b],k)=>{ if(outer.includes(k)){ if(gate&&k===1){ ground(F,a,GW[0]-1); ground(F,GW[1]+1,b); } else ground(F,a,b,{door:doorF===k?door:null}); for(let f=1;f<upto;f++){ const y=G+(f-1)*FL; if(gate&&k===1&&f===1) { rods(F,a,GW[0]-1,y,y+FL); rods(F,GW[1]+1,b,y,y+FL); } else rods(F,a,b,y,y+FL); }  }
    if(inner.includes(k)) for(let f=0;f<upto;f++){ const y=f?G+(f-1)*FL:0; court(F,a,b,y,f?y+FL:G); } });
  if(roof&&upto===n&&key){ const o=K.RF[key], q=K.part[key]; if(q!=null) K.C.roofframe({...o,part:q}); else { const r=K.C.tileroof(o); if(o.kind==='skirt') tiles(H,r.x0,r.x1,r.z0,r.z1,r.top,surf); } } }
// small paving or planting tiles on a flat deck
function tiles(H,x0,x1,z0,z1,y,surf,t=1.3){ const A=[]; for(let x=x0;x<x1-.1;x+=t) for(let z=z0;z<z1-.1;z+=t) H.bb(A,x+.03,Math.min(x1,x+t)-.03,y-.02,y+.1,z+.03,Math.min(z1,z+t)-.03,H.shade(H.pick(surf),.08)); H.mesh(A); }
// the gateway: a two-storey portal through the sunlit wing, framed in terracotta, glass doors at the back, lamps
function gateway(H,K){ const {m,bx,bb,mesh,shade,pick,face,glaze}=H, {L,Q,lampAt}=K, F=face('x',O), y1=G+FL;
  bx(I+.2,O-.1,0,y1,GW[0],GW[1],m.black); const B=face('x',O-4.5); glaze(B,GW[0]+.3,GW[1]-.3,.1,y1-.6,4,4,{warm:.5,fr:0}); const T=[];
  for(let x=O-4.4;x<O;x+=1.1){ [[GW[0]-.02,GW[0]+.25],[GW[1]-.25,GW[1]+.02]].forEach(([a,b])=>bb(T,x+.03,x+1.07,0,y1,a,b,shade(pick(TERRA),.08))); bb(T,x+.03,x+1.07,y1-.25,y1,GW[0],GW[1],shade(pick(TERRA),.08)); }
  F.bb(T,GW[0]-.9,GW[1]+.9,y1-.02,y1+.6,0,.5,shade(TERRA[2],.06)); [GW[0]-.6,GW[1]+.6].forEach(z=>{ for(let y=0;y<y1;y+=.9) F.bb(T,z-.55,z+.55,y+.02,y+.88,0,.5,shade(pick(TERRA),.1)); }); mesh(T);
  K.C.paifang(F,-4.5,4.5,6.2,{d:1.2,text:'办公厅',cols:K.C.GREY_TILE,over:.8});
  for(let x=O-3.8;x<O;x+=1.6) bb(Q,x-.3,x+.3,y1-.36,y1-.25,-.4,.4,LT); bb(L,O-4.5,O+1.2,0,.1,GW[0],GW[1],[176,174,168]); }
// the court: glass roof grid at the low wing's roof level and a ribbed glass dome on a dark ring
function courtRoof(H,K,{glass=1,ribs=1,ribCol=MET[0]}={}){ const {m,bx,bb,mesh,shade,pick,add,cy,bg,at,GEO,PI,dome}=H;
  bx(-I,I,CR-.3,CR,-I,I,m.black); const Gl=[],F=[]; if(glass) for(let x=-I;x<I-.05;x+=1.2) for(let z=-I;z<I-.05;z+=1.2){ const cx=x+.6,cz=z+.6; if(Math.hypot(cx,cz)<DR+.3) continue; bb(Gl,x+.06,Math.min(I,x+1.2)-.06,CR,CR+.1,z+.06,Math.min(I,z+1.2)-.06,shade(pick(H.GLASS),.3)); }
  for(let k=-6;k<=6;k++){ const c=k*1.2; if(Math.abs(c)>I) continue; bb(F,-I,I,CR,CR+.25,c-.05,c+.05,ribCol); bb(F,c-.05,c+.05,CR,CR+.25,-I,I,ribCol); } if(Gl.length) mesh(Gl,m.pane); mesh(F,m.beam);
  add(cy(DR+.5,DR+.5,.8,32),m.dark,0,CR+.4,0); const Rb=[];
  if(glass) dome(0,CR+.8,0,DR,{q:[[92,140,150],[72,120,132],[112,160,166],[62,104,118]],n:24,rows:6,sy:.72});
  if(ribs) for(let i=0;i<12;i++){ const t=i/12*2*PI; for(let j=0;j<6;j++){ const a=j/6*PI/2,b=(j+1)/6*PI/2; Rb.push([bg([Math.sin(t)*DR*Math.cos(a)*1.01,CR+.8+DR*.72*Math.sin(a),Math.cos(t)*DR*Math.cos(a)*1.01],[Math.sin(t)*DR*Math.cos(b)*1.01,CR+.8+DR*.72*Math.sin(b),Math.cos(t)*DR*Math.cos(b)*1.01],.09,.09,4),ribCol]); } }
  if(ribs) [.35,.7].forEach(a0=>{ const a=a0*PI/2; for(let i=0;i<24;i++){ const t=i/24*2*PI,u=(i+1)/24*2*PI,r=DR*Math.cos(a)*1.01,y=CR+.8+DR*.72*Math.sin(a); Rb.push([bg([Math.sin(t)*r,y,Math.cos(t)*r],[Math.sin(u)*r,y,Math.cos(u)*r],.07,.07,4),ribCol]); } }); if(Rb.length) mesh(Rb);
  if(glass){ add(cy(1.1,1.1,.6,12),m.dark,0,CR+.8+DR*.72+.2,0); } }
// corner tower: rods to the ninth floor, then a set-back glass lantern under a thin roof blade, team band, mast
function tower(H,K,{upto=NT,lantern=1,team=1}={}){ const {m,bx,bb,mesh,shade,pick,face,trim,add,bg,glaze,THREE,unit}=H, [x0,x1,z0,z1]=T, {rods,ground,roofTop,court}=K, yt=top(upto);
  bx(x0,x1,0,yt,z0,z1,m.black); const Fx=face('x',x1),Fz=flip(face('z',z0)),Iz=face('z',z1),Ix=flip(face('x',x0));
  ground(Fx,z0,z1,{door:-12}); ground(Fz,x0,x1); for(let f=1;f<upto;f++){ const y=G+(f-1)*FL; rods(Fx,z0,z1,y,y+FL); rods(Fz,x0,x1,y,y+FL); }
  for(let f=NE;f<upto;f++){ const y=G+(f-1)*FL; rods(Iz,x0,x1,y,y+FL); } for(let f=NN;f<upto;f++){ const y=G+(f-1)*FL; rods(Ix,z0,z1,y,y+FL); }
  if(upto===NT){ const {C,RF,part}=K; if(part.T!=null){ C.roofframe({...RF.T,part:part.T}); return; } const r=C.tileroof(RF.T); tiles(H,r.x0,r.x1,r.z0,r.z1,r.top,PAV);
    if(lantern){ const o=RF.lan, a=o.x0,b=o.x1,c=o.z0,d=o.z1; bx(a+.6,b-.6,LY0,LY1,c+.6,d-.6,m.black); [[face('x',b-.6),c+.6,d-.6],[face('z',d-.6),a+.6,b-.6],[flip(face('x',a+.6)),c+.6,d-.6],[flip(face('z',c+.6)),a+.6,b-.6]].forEach(([F,s0,s1])=>{ glaze(F,s0+.1,s1-.1,LY0+.9,LY1-.9,4,2,{warm:.4,fr:0}); const M=[]; for(let i=0;i<=4;i++){ const s=s0+.1+(s1-s0-.2)*i/4; F.bb(M,s-.09,s+.09,LY0,LY1,.1,.3,shade(RDS[i%3],.1)); } F.bb(M,s0,s1,LY0,LY0+.9,0,.25,shade(TERRA[2],.1)); mesh(M); });
      const p=[a+.15,(a+b)/2-1.2,(a+b)/2+1.2,b-.15], q=[c+.15,(c+d)/2-1.2,(c+d)/2+1.2,d-.15]; C.pillars([...p.map(x=>[x,q[3]]),...q.slice(0,3).map(z=>[p[3],z]),...p.slice(0,3).map(x=>[x,q[0]]),...q.slice(1,3).map(z=>[p[0],z])],LY0,LY1,.28); const P0=[]; C.painted(P0,face('x',b-.4),c,d,LY1-.8,LY1-.1,0,.5); C.painted(P0,face('z',d-.4),a,b,LY1-.8,LY1-.1,0,.5); mesh(P0);
      C.tileroof(o); H.bar([(a+b)/2,LY1+o.h,(c+d)/2],[(a+b)/2,LY1+o.h+4.6,(c+d)/2],.09,m.yel,6); add(new THREE.SphereGeometry(.22,8,6),m.amber,(a+b)/2,LY1+o.h+4.7,(c+d)/2); } } }
// all four wings of the ring with their own heights
function ring(H,K,o={}){ const up=o.up||{}; wing(H,K,W,NW,{key:'W',outer:[0,2,3],inner:[1],upto:up.W??NW,door:-10,doorF:0,...(o.W||{})}); wing(H,K,N,NN,{key:'N',outer:[3],inner:[0],upto:up.N??NN,...(o.N||{})}); wing(H,K,S,NS,{key:'S',outer:[0],inner:[3],upto:up.S??NS,door:-1,doorF:0,surf:SED,...(o.S||{})}); wing(H,K,E,NE,{key:'E',outer:[0,1],inner:[2],upto:up.E??NE,gate:1,surf:SED,...(o.E||{})});
  { const F=H.face('x',I), n=up.S??NS; for(let f=NE;f<n;f++){ const y=G+(f-1)*FL; K.rods(F,I,O,y,y+FL); } } }

// ---------- construction and ruin parts ----------
const WINGS=[[W,NW],[N,NN],[S,NS],[E,NE],[T,NT]];
// concrete frame of a wing up to storey k: columns on a grid, a slab per storey with a pale edge
function cframe(H,[x0,x1,z0,z1],k,{cols=CONC,colTo=k,step=4.6,edge=[[196,194,188],[186,184,178]]}={}){ const {bb,mesh,shade,pick}=H, A=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step));
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ const x=x0+.4+(x1-x0-.8)*i/nx,z=z0+.4+(z1-z0-.8)*j/nz; bb(A,x-.3,x+.3,.4,top(colTo),z-.3,z+.3,shade(pick(cols),.06)); }
  for(let f=1;f<=k;f++){ const y=f===1?G:G+(f-1)*FL; if(f===1) continue; for(let x=x0;x<x1-.05;x+=2.4) for(let z=z0;z<z1-.05;z+=2.4) bb(A,x+.03,Math.min(x1,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1,z+2.4)-.03,shade(pick(cols),.06)); [[x0,x1,z1-.35,z1],[x0,x1,z0,z0+.35],[x0,x0+.35,z0,z1],[x1-.35,x1,z0,z1]].forEach(q=>bb(A,q[0],q[1],y-.45,y+.05,q[2],q[3],shade(pick(edge),.04))); }
  { const y=G; for(let x=x0;x<x1-.05;x+=2.4) for(let z=z0;z<z1-.05;z+=2.4) bb(A,x+.03,Math.min(x1,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1,z+2.4)-.03,shade(pick(cols),.06)); [[x0,x1,z1-.35,z1],[x0,x1,z0,z0+.35],[x0,x0+.35,z0,z1],[x1-.35,x1,z0,z1]].forEach(q=>bb(A,q[0],q[1],y-.45,y+.05,q[2],q[3],shade(pick(edge),.04))); }
  mesh(A); }
function crane(H,X,Z,tp,front,back,hx,hy,load){ const {bb,bg,mesh,add,cy,m}=H, C=[],Yq=[222,160,38]; H.lattice(C,[X,0,Z],[X,tp,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[X-back,tp+1,Z],[X+front,tp+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
  bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,tp-.8,tp+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,tp-1.8,tp+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,tp-1.4,tp-.4,Z+.9,Z+2.3,[84,128,140]);
  [[X+front-2,tp+1.6],[X-back+.6,tp+1.6]].forEach(q=>C.push([bg([X,tp+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,tp+1.6,Z],[X,tp+5.4,Z],.14,.14,4),Yq]));
  C.push([bg([hx,tp+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,tp+5.6,Z); }
// pallets of terracotta rods and glass crates
const rodPallet=(H,A,x,z)=>{ H.bb(A,x-1.6,x+1.6,0,.2,z-.6,z+.6,[150,120,80]); for(let i=0;i<5;i++) for(let j=0;j<3;j++) H.bb(A,x-1.5,x+1.5,.2+j*.2,.36+j*.2,z-.5+i*.22,z-.36+i*.22,H.shade(H.pick(TERRA),.1)); };
const crates=(H,A,x,z,n=2)=>{ for(let i=0;i<n;i++){ H.bb(A,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(A,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade([176,140,92],.15)); H.bb(A,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const slabs=H=>WINGS.forEach(([[x0,x1,z0,z1]])=>H.bx(x0,x1,0,.4,z0,z1,H.m.slab));
// burnt wing: ragged outer walls of charred rods and slab bands, dark slabs inside
function burntWing(H,K,[x0,x1,z0,z1],hf,faces){ const {bb,mesh,shade,pick,face,bx,m,R}=H, A=[];
  const Fs=[[face('z',z1),x0,x1],[face('x',x1),z0,z1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  Fs.forEach(([F,a,b],k)=>{ if(!faces.includes(k)) return; const n=Math.round((b-a)/1.2),w=(b-a)/n; for(let i=0;i<n;i++){ const s=a+(i+.5)*w, h=hf(s,k);
      for(let y=G;y<h-.3;y+=FL){ if(R()<.08) continue; F.bb(A,a+i*w+.02,a+(i+1)*w-.02,y-.45,y+.15,0,.35,shade(pick([[128,124,118],[110,106,100],[92,88,84]]),.15)); } if(i%2===0) F.bb(A,s-.2,s+.2,0,Math.max(.5,h-R()*2),0,.4,shade(pick(SOOT),.2)); for(let y=G;y<h-FL;y+=FL) if(R()<.45){ const r1=y+.6+R()*(FL-.6); F.bb(A,s-.06,s+.06,y+.15,r1,.3,.55,shade(pick(SOOTT),.2)); F.bb(A,s+.2,s+.32,y+.15,y+.15+(r1-y)*R(),.3,.55,shade(pick(SOOTT),.2)); } } });
  mesh(A); const D=[]; const hm=hf((x0+x1)/2,0); for(let y=G;y<hm-1;y+=FL) for(let x=x0;x<x1-.05;x+=2.4) for(let z=z0;z<z1-.05;z+=2.4){ if(y>Math.min(hf(x,0),hf(z,1))-1||R()<.15) continue; bb(D,x+.03,Math.min(x1,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1,z+2.4)-.03,shade(pick(SOOT),.2)); } if(D.length) mesh(D); bx(x0+.5,x1-.5,0,1.4,z0+.5,z1-.5,m.dark); }

registerBuilding({ id:'cn-office-courtyard', name:'Courtyard Government Office', role:'Offices round a glass-domed court, stepping down to the sun · 3 × 3 tiles', dist:122, ty:17, seed:312,

build(H){
  const K=kit(H); ring(H,K); gateway(H,K); courtRoof(H,K); tower(H,K);
  H.unit(12.2,K.RF.E.y+1.35,-4.6,2.2,1.1,2.4,1); K.C.solarheater(12.2,K.RF.E.y+1.35,12,{n:2,w:2.3});
  K.flush();
},
// 1: footings for the ring, stair cores in their first lift, the ground storey's columns, rods and glass on site
build1(H){
  const {m,bx,bb,mesh,shade,pick,siteboard,YEL}=H, K=kit(H), A=[];
  slabs(H); bx(-I,I,0,.3,-I,I,m.slab);
  [[-15,-11,-15,-11],[-15,-11,11,15],[11.5,15.5,-15.5,-11.5]].forEach(([a,b,c,d])=>{ bx(a,b,.4,6.2,c,d,m.slab); const F=[]; [[a-.3,b+.3,c-.3,c+.1],[a-.3,b+.3,d-.1,d+.3],[a-.3,a+.1,c,d],[b-.1,b+.3,c,d]].forEach(q=>bb(F,q[0],q[1],6.2,7.2,q[2],q[3],shade([196,150,92],.15))); mesh(F); });
  WINGS.forEach(([R0])=>cframe(H,R0,1,{colTo:1}));
  rodPallet(H,A,3,0); rodPallet(H,A,3,2.2); rodPallet(H,A,-3,-2); crates(H,A,-3,2,2); { const C=[]; bb(C,-1.4,1.4,0,.7,4.6,6.4,[150,148,142]); mesh(C); }
  [[O+.4,O+.4],[O+.4,-O],[-O,O+.4]].forEach(([x,z])=>bb(A,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); mesh(A);
  siteboard(O+1.2,9,0); K.flush();
},
// 2: the concrete frame rising floor by floor, the tower ahead of the rest, glass started at the foot, a tower crane in the court
build2(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), A=[];
  slabs(H); bx(-I,I,0,.3,-I,I,m.slab);
  cframe(H,W,NW); cframe(H,N,NN-1); cframe(H,S,NS); cframe(H,E,NE); cframe(H,T,NT-2,{colTo:NT-1});
  K.C.roofframe(K.RF.W); K.C.roofframe(K.RF.S); K.C.roofframe({...K.RF.E,deck:0});
  { const F=H.face('z',O); K.ground(F,-I,I); K.ground(F,-O,-I); K.ground(H.face('x',O),-I,O); } scaffold(H.face('z',O),-O+.3,I-.3,top(NS)-1,.5);
  crane(H,0,0,TL+8,15,6,12,top(NT-2)+1,(C,hx,hy,Z)=>{ for(let i=0;i<5;i++) for(let j=0;j<3;j++) bb(C,hx-1.5,hx+1.5,hy-.4+j*.2,hy-.24+j*.2,Z-.5+i*.22,Z-.36+i*.22,shade(pick(TERRA),.1)); });
  rodPallet(H,A,-3,-4); crates(H,A,3,-4,1); mesh(A); siteboard(O+1.2,9,0); K.flush();
},
// 3: the ring closed in, the shaded street wing still waiting for its rods, the court roof as bare ribs, the tower lantern a frame
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,bg}=H, K=kit(H), A=[];
  K.part.S=.45; K.part.T=0; ring(H,K,{S:{outer:[],team:0}}); { const F=face('z',O); K.ground(F,S[0],S[1]); for(let f=1;f<NS;f++){ const y=G+(f-1)*FL; K.rods(F,S[0],S[1],y,y+FL,{sp:99}); } scaffold(F,S[0]+.3,S[1]-.3,top(NS)-1,.5); }
  gateway(H,K); courtRoof(H,K,{glass:0,ribCol:PRIM[0]}); tower(H,K,{lantern:0,team:0});
  { const o=K.RF.lan, q=[o.x0+.2,o.x1-.2], r=[o.z0+.2,o.z1-.2]; K.C.pillars(q.flatMap(x=>r.map(z=>[x,z])),TL,LY1,.28); K.C.roofframe(o); }
  crane(H,0,0,TL+8,15,6,0,CR+DR*.72+3,(C,hx,hy,Z)=>{ bb(C,hx-1.4,hx+1.4,hy-.1,hy+.1,Z-1.1,Z+1.1,[150,120,80]); for(let i=0;i<5;i++) bb(C,hx-1.35,hx+1.35,hy+.1+i*.14,hy+.22+i*.14,Z-1.05,Z+1.05,shade(pick(H.GLASS),.2)); });
  rodPallet(H,A,O+.6,10.6); mesh(A); siteboard(O+1.2,4,0); K.flush();
},
// destroyed 1: the ring burnt out, rods stripped, roofs and the court dome fallen in, the corner tower still standing
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,bg,PI,trim}=H, K=kit(H);
  scorch(-O,O,-O,O);
  burntWing(H,K,W,(s,k)=>top(NW)-3-Math.abs(s)*.25-(k===2?2:0),[0,1,2,3]); burntWing(H,K,N,(s,k)=>top(NN)-6-Math.max(0,s)*.3,[0,3]); burntWing(H,K,S,(s,k)=>top(NS)-4-Math.max(0,s+4)*.35,[0,3]); burntWing(H,K,E,(s,k)=>top(NE)-2-(Math.abs(s)<4?3:0),[0,1,2]);
  burntWing(H,K,T,(s,k)=>top(NT)-8-Math.abs(s-12)*.6,[1,3,0,2]); { const [a,b,c,d]=[11.4,15.6,-15.6,-11.4]; bx(a+.3,b-.3,0,top(NT)-12,c+.3,d-.3,m.dark); [[face('x',b),c,d],[face('z',d),a,b],[flip(face('x',a)),c,d],[flip(face('z',c)),a,b]].forEach(([F,p,q],k)=>H.broken(F,p,q,s=>top(NT)-9-Math.abs(s-(p+q)/2)*1.4-(k>1?2:0),{w:1.05,cols:[[140,136,130],[118,114,108],[100,96,92]],t:.5})); } trim(face('x',O),-15,-11,top(NT)-14,.6);
  { const Rb=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; if(i%3===1) continue; const r=DR*(.8+.2*H.R()); Rb.push([bg([Math.sin(t)*DR,1.4,Math.cos(t)*DR],[Math.sin(t)*r*.4,3+H.R()*5,Math.cos(t)*r*.4],.1,.1,4),[56,56,58]]); } mesh(Rb); }
  // what is left of the ridged roofs hangs on the ragged walls; tiles lie in the court and on the low wing
  { const {C,RF}=K; C.brokenroof({...RF.W,z0:-7,z1:8,y:top(NW)-4.6,h:3.6,sag:.9,keep:.5,drop:2}); C.brokenroof({...RF.S,x1:3,y:top(NS)-5,h:3,sag:.9,keep:.5,drop:2}); C.tilefall(-I,I,-I,I,60,C.GREY_TILE,1.6); C.tilefall(I,O,-I,O,50,C.GREY_TILE,2); }
  rubble(-I,I,-I,I,3,110,{ember:.08}); WINGS.forEach(([[x0,x1,z0,z1]])=>rubble(x0,x1,z0,z1,2.6,70,{ember:.06})); K.flush();
},
// destroyed 2: a low square of rubble round the court, the tower's stump, a few dome ribs
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,bg,PI}=H, K=kit(H);
  scorch(-O,O,-O,O);
  bx(T[0]+.5,T[1]-.5,0,2,T[2]+.5,T[3]-.5,m.dark); [[face('x',O),T[2],T[3]],[flip(face('z',-O)),T[0],T[1]],[face('z',T[3]),T[0],T[1]],[flip(face('x',T[0])),T[2],T[3]]].forEach(([F,a,b],k)=>broken(F,a,b,s=>(k<2?9.5:6)-Math.abs(s-(a+b)/2)*.6,{w:1.2,cols:SOOTT})); rubble(T[0],T[1],T[2],T[3],4,60);
  { const Rb=[]; [0,2,5,8].forEach(i=>{ const t=i/12*2*PI; Rb.push([bg([Math.sin(t)*DR,.4,Math.cos(t)*DR],[Math.sin(t)*DR*.5,3.4,Math.cos(t)*DR*.5],.1,.1,4),[56,56,58]]); }); mesh(Rb); }
  K.C.tilefall(-O+1,O-1,-O+1,O-1,160,K.C.GREY_TILE,2.6);
  WINGS.forEach(([[x0,x1,z0,z1],n])=>rubble(x0,x1,z0,z1,Math.min(7,2+n*.5),150)); rubble(-I,I,-I,I,2,60); K.flush();
},
}); }
