// Chinese tech park (cn-office-tech), 3 × 3 tiles: the same plan as `office-tech`. Kept: the stack of offset bars, a finned podium, the
// white bar that overhangs the sunlit side on raking struts with a pavilion under it, the glass bar turned across the top with its solar
// panels, the lift core with the mast, the stepped lawn theatre. Chinese: the modern garden-city campus of the lower river. White render
// edged in charcoal, red lattice panels, bamboo fins, a long charcoal tiled gable roof carrying the solar panels, a tiled tea house
// under the overhang, red struts, white stepped garden walls with charcoal copings, a gate frame 科技园 (tech park) at the door.
{
// ---------- shared by every state (metres) ----------
const FL=4.2;                                                         // storey height
const PX0=-17, PX1=4, PZ0=-16, PZ1=16, PY=3*FL;                       // podium, 3 floors
const MX0=-12, MX1=18, MZ0=1, MZ1=15, MY0=PY, MY1=PY+4*FL;            // cantilever bar, 4 floors (29.4)
const TX0=-10, TX1=2, TZ0=-15, TZ1=12, TY0=MY1, TY1=MY1+2*FL;         // top bar, 2 floors (37.8)
const CX0=-15, CX1=-9.4, CZ0=-12.6, CZ1=-7, CY=44;                     // lift core, tallest
const VX0=5, VX1=14, VZ0=3, VZ1=13.2, VY=5.4;                         // cafe pavilion under the cantilever
const AX0=4, AX1=17.4, AZ0=-15, AZ1=-1.6, AY=2*FL, AS=7.2, AN=14;     // auditorium; steps start at x=AS, AN steps down to AX1
const SX=[16.2], SZ=[1.9,14.1];                                        // strut feet: x at ground, z of each pair
const stepY=x=>x<=AS?AY:Math.max(.6,AY-(Math.floor((x-AS)/((AX1-AS)/AN))+1)*(AY-.6)/AN);

const WHITE=[[240,239,231],[231,230,221],[247,246,239],[224,223,214],[236,235,227]], INK=[[74,80,84],[66,72,76],[84,90,93],[78,83,86]], REDS=[[134,38,30],[122,34,27],[146,46,36]];
const TIMB=[[196,176,112],[182,162,100],[208,189,126],[170,150,92],[190,170,106]];
const DARK=[[122,127,127],[110,115,116],[134,138,137],[128,130,126]];
const MULL=[[60,66,70],[52,58,62]], COR=[[134,38,30],[122,34,27],[146,46,36]];
const LIGHT=[214,220,222], DK=[46,52,56], LT=[255,226,160], SED=[[92,120,62],[104,132,70],[82,108,56],[116,140,76]];
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}; return {
  top:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TY1+.05,h:4.4,over:.9,lift:.35,kind:'gable',ax:'z',...g},
  core:{x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CY,h:2.8,over:.95,lift:.75,tw:.8,th:.85,kind:'hip',...g},
  tea:{x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VY,h:3.1,over:.55,lift:.55,tw:.8,th:.85,kind:'hipgable',ax:'z',...g}}; };
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

function kit(H){
  const C=CN(H), RF=roofs(C);
  const {m,face,bb,mesh,shade,pick,glaze,add,bx,bg,cy,at,GEO,R,unit,THREE}=H;
  const L=[],Q=[],P=[]; // pale trims, lamps, timber/odd pieces: merged by flush()
  // stack-bonded panels with a thin dark joint; holes are [s0,s1,y0,y1]
  const grid=(F,s0,s1,y0,y1,{pw=1.3,ph=1.4,cols=WHITE,d0=.04,d1=.17,gap=.07,holes=[],v=.08,mt=m.any,stag=0,top=null}={})=>{ const out=[],rows=Math.max(1,Math.round((y1-y0)/ph)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ const n=Math.max(1,Math.round((b-a)/pw)),w=(b-a)/n; for(let i=0;i<n;i++){ let p=a+i*w,q=p+w; if(stag&&j%2){ p+=w/2; q=Math.min(b,q+w/2); if(i===0) F.bb(out,a+gap/2,p-gap/2,c+gap/2,d-gap/2,d0,d1,shade(pick(cols),v)); } if(q-p<.1) continue; const dd=top?Math.min(d,top((p+q)/2)):d; if(dd-c<.15) continue; F.bb(out,p+gap/2,q-gap/2,c+gap/2,dd-gap/2,d0,d1+(R()-.5)*.03,shade(pick(cols),v)); } } }
    if(out.length) mesh(out,mt); };
  // a glass wall with slim dark mullion caps
  const curtain=(F,s0,s1,y0,y1,{pw=1.35,ny=2,warm=.12,cap=.2}={})=>{ const nx=Math.max(1,Math.round((s1-s0)/pw)); glaze(F,s0,s1,y0,y1,nx,ny,{warm,fr:0,d:.1}); const M=[]; for(let i=0;i<=nx;i++){ const s=s0+(s1-s0)*i/nx; F.bb(M,s-.07,s+.07,y0,y1,.1,.1+cap,MULL[i%2]); } F.bb(M,s0,s1,y0-.08,y0+.08,.1,.1+cap,MULL[0]); mesh(M,m.beam); };
  // slab edge: short pale pieces
  const edge=(F,s0,s1,y,{h=.55,d=.34,cols=INK,pw=2.4}={})=>grid(F,s0,s1,y-h/2,y+h/2,{pw,ph:h,cols,d0:0,d1:d,gap:.05});
  // vertical fins
  const fins=(F,s0,s1,y0,y1,{step=1.35,d=.75,w=.16,cols=TIMB,seg=1.7}={})=>{ const n=Math.round((s1-s0)/step); for(let i=0;i<=n;i++){ const s=s0+(s1-s0)*i/n,k=Math.max(1,Math.round((y1-y0)/seg)),e=(y1-y0)/k; for(let j=0;j<k;j++) F.bb(P,s-w/2,s+w/2,y0+j*e+.03,y0+(j+1)*e-.03,.12,.12+d,shade(pick(cols),.12)); } };
  // horizontal sun blades
  const blades=(F,s0,s1,y,{d=1.1,cols=TIMB}={})=>{ const n=Math.round((s1-s0)/2.2),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.04,s0+(i+1)*w-.04,y-.08,y+.08,.1,.1+d,shade(pick(cols),.06)); for(let i=0;i<=n;i++) F.bb(L,s0+i*w-.05,s0+i*w+.05,y-.4,y,.1,.1+d*.9,MULL[0]); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  // rail along a polyline at deck height y
  const rail=(pts,y,q=[176,184,188])=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),q]); } } };
  // flat roof: deck plus a parapet of short coping pieces
  const deck=(x0,x1,z0,z1,y,{p=.7,cols=INK}={})=>{ bx(x0,x1,y-.25,y,z0,z1,m.deck); const C=[]; const run=(a0,a1,fix,ax)=>{ const n=Math.max(1,Math.round((a1-a0)/2.3)),w=(a1-a0)/n; for(let i=0;i<n;i++){ const a=a0+i*w+.03,b=a+w-.06; ax==='x'?bb(C,a,b,y-.1,y+p,fix-.2,fix+.2,shade(pick(cols),.06)):bb(C,fix-.2,fix+.2,y-.1,y+p,a,b,shade(pick(cols),.06)); } }; run(x0,x1,z0+.2,'x'); run(x0,x1,z1-.2,'x'); run(z0,z1,x0+.2,'z'); run(z0,z1,x1-.2,'z'); mesh(C); return y; };
  // gravel/paver roof surface in small tiles
  const pavers=(x0,x1,z0,z1,y,cols=[[150,150,146],[140,140,136],[160,160,154]],t=1.2)=>{ const C=[],nx=Math.round((x1-x0)/t),nz=Math.round((z1-z0)/t),w=(x1-x0)/nx,d=(z1-z0)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(C,x0+i*w+.04,x0+(i+1)*w-.04,y,y+.08,z0+j*d+.04,z0+(j+1)*d-.04,shade(pick(cols),.1)); mesh(C); };
  const sedum=(x0,x1,z0,z1,y)=>pavers(x0,x1,z0,z1,y,SED,1.1);
  const planter=(x0,x1,z0,z1,y)=>{ bb(P,x0,x1,y,y+.7,z0,z1,shade(TIMB[0],.1)); const B=[]; H.bush(B,(x0+x1)/2,y+.7,(z0+z1)/2,(x1-x0)*.8,.6,(z1-z0)*.8,Math.round((x1-x0)*(z1-z0)*1.5)); add(H.merge(B),m.leaf); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(P.length) mesh(P.splice(0)); };
  // ---- construction and ruin parts ----
  const PRIM=[[168,84,52],[154,74,46],[180,94,60]], SOOT=[[58,56,54],[46,44,42],[70,66,62],[40,38,36]], CONCR=[[176,174,168],[166,164,158],[186,184,178]];
  // primed steel frame of a box between y0 and y1: perimeter columns, a beam ring and floor deck per storey
  const frameBox=(x0,x1,z0,z1,y0,y1,floors,{step=5,cols=PRIM,decks=floors,upto=floors,deckCol=CONCR,ins=.25}={})=>{ const F=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step)),e=(y1-y0)/floors,top=y0+e*upto,c=()=>shade(pick(cols),.15);
    for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz&&(i+j)%2) continue; const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz; bb(F,x-.22,x+.22,y0,top,z-.22,z+.22,c()); }
    for(let f=1;f<=upto;f++){ const y=y0+f*e; [z0,z1].forEach(z=>bb(F,x0,x1,y-.45,y,z-.18,z+.18,c())); [x0,x1].forEach(x=>bb(F,x-.18,x+.18,y-.45,y,z0,z1,c())); for(let i=1;i<nx;i++){ const x=x0+(x1-x0)*i/nx; bb(F,x-.14,x+.14,y-.4,y-.05,z0,z1,c()); }
      if(f<=decks){ const D=[]; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(D,x0+(x1-x0)*i/nx+ins,x0+(x1-x0)*(i+1)/nx-ins+.2,y-.05,y+.15,z0+(z1-z0)*j/nz+ins,z0+(z1-z0)*(j+1)/nz-ins+.2,shade(pick(deckCol),.08)); mesh(D); } }
    mesh(F,m.beam); };
  // cross bracing in one face of a frame
  const xbrace=(F,s0,s1,y0,y1,n,q=PRIM[0])=>{ const w=(s1-s0)/n; for(let i=0;i<n;i++){ F.bar(P,[s0+i*w,y0],[s0+(i+1)*w,y1],.18,.18,q); F.bar(P,[s0+i*w,y1],[s0+(i+1)*w,y0],.18,.18,q); } };
  // yellow tower crane: mast at X,Z to top, jib along +x from X-back to X+front, hook down at hx to hy
  const crane=(X,Z,top,front,back,hx,hy,load=null)=>{ const C=[],Yq=[222,160,38]; H.lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[X-back,top+1,Z],[X+front,top+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
    bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,top-.8,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
    [[X+front-2,top+1.6],[X-back+.6,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
    C.push([bg([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); };
  // what is left of a glazed floor: charred mullions and slab edges, ragged at height hf(s)
  const burnt=(F,s0,s1,y0,floors,hf,{step=1.35,shards=.12}={})=>{ const B=[],n=Math.round((s1-s0)/step),w=(s1-s0)/n; for(let i=0;i<=n;i++){ const s=s0+i*w,h=Math.min(y0+floors*FL,hf(s)); if(h>y0+.4&&R()>.15) F.bb(B,s-.08,s+.08,y0,h,0,.22,shade(pick(SOOT),.2)); }
    for(let f=0;f<=floors;f++){ const y=y0+f*FL; for(let i=0;i<n;i++){ const s=s0+(i+.5)*w; if(y>hf(s)-.2) continue; F.bb(B,s0+i*w,s0+(i+1)*w,y-.3,y+.25,0,.3+R()*.1,shade(pick(SOOT),.25)); if(f<floors&&R()<shards&&y+2<hf(s)) F.bb(B,s0+i*w+.1,s0+(i+1)*w-.1,y+1.2+R(),y+2.6,.05,.1,shade([60,86,94],.3)); } }
    mesh(B); };
  // hollow burnt box: dark floor slabs inside, so the shell reads empty
  const gutted=(x0,x1,z0,z1,y0,floors,hf)=>{ const D=[]; for(let f=1;f<=floors;f++){ const y=y0+f*FL; for(let x=x0;x<x1-.1;x+=2.4) for(let z=z0;z<z1-.1;z+=2.4){ if(y>hf(x,z)-.5||(R()<.18&&x>x0+1&&z>z0+1&&x<x1-3&&z<z1-3)) continue; bb(D,x,Math.min(x1,x+2.36),y-.3,y-.05,z,Math.min(z1,z+2.36),shade(pick(SOOT),.2)); } } mesh(D); bx(x0+.4,x1-.4,y0,y0+1.2,z0+.4,z1-.4,m.dark); };
  return {C,RF,grid,curtain,edge,fins,blades,lampAt,rail,deck,pavers,sedum,planter,flush,L,Q,P,PRIM,SOOT,CONCR,frameBox,xbrace,crane,burnt,gutted};
}

// one facade of the white pixel bar: per floor a panel band, a run of windows of staggered widths
function pixelWall(H,K,F,s0,s1,y0,floors,{seed=0,accent=1}={}){ const {mesh,shade,pick,m}=H, holes=[], n=Math.round((s1-s0)/1.4), w=(s1-s0)/n;
  for(let f=0;f<floors;f++){ const y=y0+f*FL; for(let i=0;i<n;i++){ const k=(i*7+f*3+seed)%5; if(k===4) continue; const len=k===0?2:1; if(k===0&&i+1>=n) continue; const a=s0+i*w,b=a+w*len; if(k===0) i++;
      const top=y+FL, bot=y+FL/3; holes.push([a+.12,b-.12,bot,top]); K.curtain(F,a+.12,b-.12,bot,top,{pw:w,ny:2,warm:.08,cap:.12}); } }
  K.grid(F,s0,s1,y0,y0+floors*FL,{pw:w,ph:FL/3,cols:WHITE,holes});
  if(accent){ const A=[]; for(let f=0;f<floors;f++){ const i=(f*5+seed)%n, a=s0+i*w; if(holes.some(([p,q,u,v])=>a+.5>p&&a+.5<q&&y0+f*FL+2>u&&y0+f*FL+2<v)) continue; F.bb(A,a+.04,a+w-.04,y0+f*FL+.04,y0+f*FL+FL/3-.04,.17,.24,shade(pick(COR),.08)); }
    for(const [p,q,u,v] of holes){ if((Math.round(p*7+u)%3)) continue; const n2=Math.max(3,Math.round((q-p)/.45)); for(let j=0;j<=n2;j++){ const s=p+(q-p)*j/n2; F.bb(A,s-.05,s+.05,u,v,.12,.36,shade(pick(REDS),.1)); } [0,.33,.67,1].forEach(t=>F.bb(A,p,q,u+(v-u)*t-.05,u+(v-u)*t+.05,.12,.38,shade(pick(REDS),.1))); } mesh(A); } }

// ---------- the masses, drawn by the finished model and reused part-built by the stages ----------
const U=H=>{ const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,unit,trim,glaze,PI,THREE,pdoor}=H; return {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,unit,trim,glaze,PI,THREE,pdoor}; };
// podium: glass behind warm timber fins. o.fins=false leaves the fins off, o.sides limits the faces, o.roof=false skips the terrace
function podium(H,K,o={}){ const {m,face,bb,bx,add,cy,trim,pdoor}=U(H), {grid,curtain,edge,fins,lampAt,rail,deck,pavers,planter,L,Q}=K;
  bx(PX0,PX1,0,PY,PZ0,PZ1,m.black);
  const FZ=face('z',PZ1), FX=face('x',PX1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0)), all=[[FZ,PX0,PX1],[FX,PZ0,PZ1],[BX,PZ0,PZ1],[BZ,PX0,PX1]];
  all.forEach(([F,a,b],k)=>{ const done=o.sides?o.sides.includes(k):1;
    curtain(F,a+.3,b-.3,.2,FL-.3,{pw:1.6,ny:2,warm:.18}); for(let f=1;f<3;f++){ if(done||f<2) curtain(F,a+.3,b-.3,f*FL+.3,(f+1)*FL-.3,{pw:1.35,ny:2,warm:.08}); edge(F,a,b,f*FL); }
    if(done&&o.fins!==false) fins(F,a+.4,b-.4,FL+.2,PY-.1,{step:1.35,d:.7}); edge(F,a,b,PY-.1,{h:.7}); grid(F,a,b,0,.25,{ph:.25,cols:[[150,150,146]],d1:.3});
    [[a,a+.5],[b-.5,b]].forEach(([p,q])=>F.bb(L,p,q,0,PY,0,.35,LIGHT)); });
  // entrance on the shaded street side: canopy, revolving door, lamps
  const e=-6.5, C=K.C; C.reddoors(FZ,e,3.0,3.3); C.paifang(FZ,e-3.9,e+3.9,5.0,{d:1.3,text:'科技园',cols:C.GREY_TILE,over:.7,r:.34}); C.lanterns(FZ,[e-5,e+5],3.6,{r:.42,d:.8});
  FZ.bb(L,e-4.2,e+4.2,0,.12,0,2.6,[176,174,168]); pdoor(BX,-5,[60,66,70]); pdoor(FX,-12.5,[60,66,70]);
  if(o.team!==false){ trim(FZ,PX0,PX1,PY+.35,.5); trim(FX,PZ0,PZ1,PY+.35,.5); }
  deck(PX0,PX1,PZ0,PZ1,PY+.25); if(o.roof!==false){ pavers(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PY+.25); [[-16,-12.5,13.5,15.4],[-11,-7.5,13.5,15.4],[-3,.5,13.5,15.4],[1.6,3.4,-15,-11.5],[1.6,3.4,-9,-5.5]].forEach(q=>planter(q[0],q[1],q[2],q[3],PY+.33));
    rail([[PX0+.3,PZ1-.3],[PX1-.3,PZ1-.3],[PX1-.3,PZ0+.3]],PY+.35); }
  [PX0+.6,PX1-.6].forEach(x=>H.pipe(L,[[x,PY,PZ1+.3],[x,.2,PZ1+.3]],.12,LIGHT)); [-15].forEach(s=>lampAt(FZ,s,3.2)); lampAt(BX,-5,3.4); }
// cantilever bar: white pixel panels. o.end=false leaves the glazed end open on its frame, o.roof=false a bare deck
function mbar(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,bg,at,GEO,trim}=U(H), {grid,curtain,edge,deck,pavers,sedum,planter,rail,L,Q}=K;
  bx(MX0,o.end===false?MX1-1.4:MX1,MY0,MY1,MZ0,MZ1,m.black);
  const FZ=face('z',MZ1), FX=face('x',MX1), BZ=flip(face('z',MZ0)), BX=flip(face('x',MX0));
  pixelWall(H,K,FZ,MX0,MX1,MY0,4,{seed:1}); pixelWall(H,K,BZ,MX0,MX1,MY0,4,{seed:3}); pixelWall(H,K,BX,MZ0,MZ1,MY0,4,{seed:2,accent:0});
  // the cantilever end is the showpiece: full-height glazing behind a deep white frame
  if(o.end!==false){ grid(FX,MZ0,MZ1,MY0,MY1,{pw:1.4,ph:FL/3,holes:[[MZ0+1,MZ1-1,MY0+.6,MY1-.9]]}); for(let f=0;f<4;f++){ curtain(FX,MZ0+1,MZ1-1,MY0+f*FL+.6,MY0+(f+1)*FL-.4,{pw:1.5,ny:2,warm:.1}); if(f) edge(FX,MZ0+1,MZ1-1,MY0+f*FL+.1,{h:.5,d:.3}); }
    const D=[]; FX.bb(D,MZ0-.2,MZ1+.2,MY1-.9,MY1,0,1.4,INK[0]); FX.bb(D,MZ0-.2,MZ1+.2,MY0,MY0+.6,0,1.4,INK[1]); [MZ0,MZ1-.7].forEach(s=>FX.bb(D,s-.2,s+.9,MY0,MY1,0,1.3,WHITE[0])); mesh(D); }
  // soffit underneath in small pale panels, downlights
  { const S=[]; for(let x=MX0+.2;x<MX1-.1;x+=1.4) for(let z=MZ0+.2;z<MZ1-.1;z+=1.4) bb(S,x+.04,Math.min(MX1,x+1.4)-.04,MY0-.14,MY0,z+.04,Math.min(MZ1,z+1.4)-.04,shade(pick(WHITE),.06)); mesh(S); if(o.end!==false) for(let x=PX1+2;x<MX1-1;x+=3) for(let z=MZ0+2;z<MZ1-1;z+=3) bb(Q,x-.25,x+.25,MY0-.2,MY0-.14,z-.25,z+.25,LT); }
  trim(FZ,MX0,MX1,MY1+.35,.5); if(o.end!==false) trim(FX,MZ0,MZ1,MY1+.35,1.5);
  deck(MX0,MX1,MZ0,MZ1,MY1+.25);
  if(o.roof!==false){ pavers(TX1+.4,MX1-.4,MZ0+.4,MZ1-.4,MY1+.25,[[176,140,98],[166,130,90],[186,150,106]],1.0); sedum(MX0+.4,TX0-.4,MZ0+.4,MZ1-.4,MY1+.25);
    [[TX1+1,TX1+4,MZ1-2.2,MZ1-.4],[TX1+6,TX1+9,MZ1-2.2,MZ1-.4],[MX1-2.2,MX1-.4,MZ0+.6,MZ0+4]].forEach(q=>planter(q[0],q[1],q[2],q[3],MY1+.33)); rail([[TX1,MZ1-.3],[MX1-.3,MZ1-.3],[MX1-.3,MZ0+.3],[TX1,MZ0+.3]],MY1+.35);
    const g=[]; for(let i=0;i<3;i++){ const x=TX1+4+i*4; bb(g,x-.9,x+.9,MY1+.33,MY1+.8,7,8.2,shade(TIMB[1],.1)); bb(g,x-.9,x+.9,MY1+.33,MY1+1.0,8.2,8.5,shade(TIMB[2],.1)); } mesh(g); } }
// raking struts that carry the overhang: white steel tubes, pinned at foot and head (primer while building)
function struts(H,cols=[REDS[0],REDS[2]]){ const {mesh,bg,at,GEO}=U(H); SZ.forEach(z=>{ const S=[]; S.push([bg([SX[0]-5,.3,z],[MX1-1.2,MY0-.2,z],.38,.38,10),cols[0]],[bg([SX[0]+.6,.3,z],[MX1-1.2,MY0-.2,z],.38,.38,10),cols[1]]); S.push([at(GEO(7,.5,1.4),SX[0]-2.2,.25,z),[150,150,146]],[at(GEO(2,.4,1.2),MX1-1.2,MY0-.3,z),DARK[0]]); mesh(S); }); }
// cafe pavilion under the overhang
function pavilion(H,K,o={}){ const {m,face,bx,mesh,shade,pick}=U(H), {curtain,edge,deck,sedum,lampAt,L,C,RF}=K;
  const FX=face('x',VX1),FZ=face('z',VZ1),BZ=flip(face('z',VZ0)); if(o.glass!==false){ bx(VX0,VX1,0,VY,VZ0,VZ1,m.black); [[FX,VZ0,VZ1],[FZ,VX0,VX1],[BZ,VX0,VX1]].forEach(([F,a,b])=>curtain(F,a+.2,b-.2,.2,VY-.6,{pw:1.5,ny:2,warm:.35})); }
  [[FX,VZ0,VZ1],[FZ,VX0,VX1],[BZ,VX0,VX1]].forEach(([F,a,b])=>edge(F,a-.3,b+.3,VY-.3,{h:.6,d:.5}));
  if(o.glass===false) C.roofframe({...RF.tea,part:.3}); else { C.tileroof(RF.tea); FX.bb(L,6,10,.0,.12,0,2.4,[176,174,168]); C.lanterns(FX,[6.2,10],3.5,{r:.42,d:.8}); C.hsign(FX,8.1,3.9,'茶',{size:1.5}); [VZ0+.2,6.9,9.3,VZ1-.2].forEach(s=>FX.bb(L,s-.17,s+.17,0,VY-.5,0,.4,shade(REDS[0],.1))); [VX0+.2,(VX0+VX1)/2,VX1-.2].forEach(s=>FZ.bb(L,s-.17,s+.17,0,VY-.5,0,.4,shade(REDS[1],.1))); }
}
// auditorium: timber slats, roof stepping down as an amphitheatre. o.timber=false: bare concrete seats, o.walls=0..1 how far the slats are hung
function auditorium(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,trim}=U(H), {grid,curtain,deck,sedum,rail,L,P}=K, sw=(AX1-AS)/AN, tim=o.timber!==false;
  bx(AX0,AS,0,AY,AZ0,AZ1,m.black); for(let i=0;i<AN;i++){ const a=AS+i*sw,y=stepY(a+sw/2); bx(a,a+sw,0,y,AZ0,AZ1,tim?m.black:m.slab); if(tim){ bb(P,a+.02,a+sw+.02,y-.08,y+.08,AZ0+.6,AZ1-.6,shade(TIMB[(i%3)],.08)); bb(L,a+sw-.18,a+sw+.02,y-.4,y-.08,AZ0+.6,AZ1-.6,[214,214,210]); } }
  const FZ=face('z',AZ1), BZ=flip(face('z',AZ0)), FX=face('x',AX1), wl=o.walls??1, xe=AX0+(AX1-AX0)*wl;
  [FZ,BZ].forEach(F=>{ grid(F,AX0,xe,0,AY,{pw:sw,ph:1.4,cols:WHITE,top:stepY,holes:[[AX0+.5,AS-.3,FL+.6,AY-.8]],d1:.2}); if(tim){ const f=F===FZ?1:-1, z=f>0?AZ1:AZ0, cap=(a,b,y)=>{ bb(P,a-.06,b+.06,y,y+.34,Math.min(z-f*.45,z+f*.4),Math.max(z-f*.45,z+f*.4),shade(pick(INK),.12)); bb(P,a+.02,b-.02,y+.34,y+.5,z-.17-f*.02,z+.17-f*.02,shade(pick(INK),.12)); }; for(let i=0;i<AN;i+=2){ const a=AS+i*sw; cap(a,Math.min(AX1,a+2*sw),stepY(a+sw/2)); bb(P,a+sw,Math.min(AX1,a+2*sw),stepY(a+1.5*sw)-.1,stepY(a+sw/2),z-f*.4-.0*f<z?z-.4:z,z-f*.4<z?z:z+.4,shade(pick(WHITE),.06)); } } if(xe<AX1) grid(F,xe,AX1,0,AY,{pw:2.3,ph:1.5,cols:CONCR_,top:stepY,d1:.1}); curtain(F,AX0+.5,AS-.3,FL+.6,AY-.8,{pw:1.3,ny:2,warm:.1}); });
  deck(AX0,AS,AZ0,AZ1,AY); if(tim){ sedum(AX0+.4,AS-.2,AZ0+.4,AZ1-.4,AY); rail([[AX0+.3,AZ1-.3],[AS,AZ1-.3]],AY+.1); rail([[AX0+.3,AZ0+.3],[AS,AZ0+.3]],AY+.1);
    const S=[]; for(let i=0;i<AN;i++){ const a=AS+i*sw,y=stepY(a+sw/2); bb(S,a,a+sw,y,y+.04,(AZ0+AZ1)/2-.9,(AZ0+AZ1)/2+.9,[200,198,192]); } mesh(S); trim(FZ,AX0,AS,AY-.2,.4); }
  grid(FX,AZ0,AZ1,0,.6,{ph:.6,cols:H.CONC,d1:.25}); }
const CONCR_=[[176,174,168],[166,164,158],[186,184,178]];
// top bar: glass with white sun blades. o.floors glazed (0..2), o.faces how many faces get the top floor
function topbar(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,trim}=U(H), {curtain,edge,blades,deck}=K, nf=o.floors??2;
  bx(TX0,TX1,TY0,TY0+nf*FL,TZ0,TZ1,m.black);
  const FZ=face('z',TZ1), FX=face('x',TX1), BZ=flip(face('z',TZ0)), BX=flip(face('x',TX0));
  [[FZ,TX0,TX1],[FX,TZ0,TZ1],[BZ,TX0,TX1],[BX,TZ0,TZ1]].forEach(([F,a,b],k)=>{ for(let f=0;f<2;f++){ const g=f<nf||(o.part&&o.part.includes(k)); if(g){ curtain(F,a+.2,b-.2,TY0+f*FL+.35,TY0+(f+1)*FL-.35,{pw:1.35,ny:2,warm:.1}); if(o.blades!==false) blades(F,a+.2,b-.2,TY0+f*FL+FL*.62,{d:1.0}); } edge(F,a-.2,b+.2,TY0+f*FL+.1,{h:.5,d:.3}); } edge(F,a-.2,b+.2,TY1-.1,{h:.6,d:.4}); });
  { const S=[]; for(let x=TX0;x<TX1-.1;x+=1.4) for(let z=TZ0;z<MZ0-.1;z+=1.4) bb(S,x+.04,Math.min(TX1,x+1.4)-.04,TY0-.14,TY0,z+.04,Math.min(MZ0,z+1.4)-.04,shade(pick(WHITE),.06)); mesh(S); }
  deck(TX0,TX1,TZ0,TZ1,TY1,{p:.05}); }
// the long tiled gable roof of the top bar with its solar panels; tableOnly = bare rafters, a third tiled
function canopy(H,rows=3,tableOnly=false){ const {mesh,shade,GEO,m}=U(H), C=CN(H), o=roofs(C).top; if(tableOnly){ C.roofframe({...o,part:.35}); return; } C.tileroof(o);
  // solar panels lie on rails up the sunlit slope
  const hw=(TX1-TX0)/2+o.over, cx=(TX0+TX1)/2, P=q=>[cx+hw*(1-q),o.y+o.h*(.5*q+.5*q*q)], [xa,ya]=P(.2), [xb,yb]=P(.84), l=Math.hypot(xb-xa,yb-ya), an=Math.atan2(yb-ya,xb-xa), S=[], B=[], put=(g,t,k,z)=>{ g.rotateZ(an); g.translate(xa+(xb-xa)*t+Math.sin(an)*k,ya+(yb-ya)*t-Math.cos(an)*k,z); return g; };
  const n=Math.round((TZ1-TZ0-1.6)/1.15), w=(TZ1-TZ0-1.6)/n; for(let i=0;i<n;i++) for(let r=0;r<rows;r++) S.push([put(GEO(l/rows-.1,.1,w-.1),(r+.5)/rows,.5,TZ0+.8+(i+.5)*w),shade([54,62,78],.25)]);
  [.12,.5,.88].forEach(t=>B.push([put(GEO(.14,.42,TZ1-TZ0-1.8),t,.24,(TZ0+TZ1)/2),[176,182,184]])); mesh(S,m.beam); mesh(B); }
// lift core: dark panels, glazed stair slot, team band, mast. o.clad: height the panels reach; above it bare concrete
function core(H,K,o={}){ const {m,face,bb,bx,mesh,add,bg,glaze,trim,unit,THREE}=U(H), {grid,deck,L}=K, top=o.top??CY, clad=o.clad??top;
  bx(CX0,CX1,0,top,CZ0,CZ1,m.black);
  const FX=face('x',CX1), FZ=face('z',CZ1), BX=flip(face('x',CX0)), BZ=flip(face('z',CZ0));
  [[FX,CZ0,CZ1],[FZ,CX0,CX1],[BX,CZ0,CZ1],[BZ,CX0,CX1]].forEach(([F,a,b],k)=>{ const c=(a+b)/2, st=Math.min(clad,CY-3), slot=k<2?[[c-.9,c+.9,PY+.5,st]]:[]; if(clad>PY){ grid(F,a,b,PY,clad,{pw:1.4,ph:1.5,cols:DARK,holes:slot}); if(k<2&&st>PY+2) glaze(F,c-.9,c+.9,PY+.5,st,1,Math.round((st-PY)/1.4),{warm:.3,fr:0}); F.bb(L,a-.1,a+.25,PY,clad,0,.28,LIGHT); F.bb(L,b-.25,b+.1,PY,clad,0,.28,LIGHT); }
    if(top>clad) grid(F,a,b,clad,top,{pw:2.3,ph:1.5,cols:CONCR_,d1:.1}); grid(F,a,b,0,Math.min(PY,top),{pw:2.3,ph:1.5,cols:CONCR_,d1:.1}); });
  if(o.finished!==false){ const {C,RF}=K; if(o.clad) C.roofframe({...RF.core,part:.3}); else C.tileroof(RF.core); [[FX,CZ0,CZ1],[FZ,CX0,CX1]].forEach(([F,a,b])=>C.painted(L,F,a,b,CY-1.5,CY-.75,0,.32));
    const x=(CX0+CX1)/2,z=(CZ0+CZ1)/2,S=[]; S.push([bg([x,CY+2.4,z],[x,CY+7,z],.12,.08,6),LIGHT]); mesh(S); add(new THREE.SphereGeometry(.24,8,6),m.amber,x,CY+7.1,z);
    if(!o.clad){ C.hsign(FX,z,CY-3.5,'科技',{size:1.9}); C.hsign(FZ,x,CY-3.5,'科技',{size:1.9}); } } }
// site parts: slabs for every mass, a stack of glass crates, beams, panels on pallets
const slabs=H=>{ const {bx,m}=U(H); bx(PX0,PX1,0,.5,PZ0,PZ1,m.slab); bx(AX0,AX1,0,.5,AZ0,AZ1,m.slab); bx(VX0,VX1,0,.4,VZ0,VZ1,m.slab); SZ.forEach(z=>bx(SX[0]-6,SX[0]+1.4,0,.5,z-.8,z+.8,m.slab)); };
const crates=(H,P,x,z,n=3,c=[176,140,92])=>{ for(let i=0;i<n;i++){ H.bb(P,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(P,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade(c,.15)); H.bb(P,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const beams=(H,P,x0,x1,z,k=6,cols=[[168,84,52],[154,74,46]])=>{ for(let i=0;i<k;i++) H.bb(P,x0+i*.05,x1,(i>>1)*.42,(i>>1)*.42+.4,z+(i%2)*.7,z+(i%2)*.7+.45,H.shade(H.pick(cols),.2)); };

registerBuilding({ id:'cn-office-tech', name:'Tech Park Offices', role:'Offices for a tech firm: stacked cantilevered bars and a rooftop solar canopy · 3 × 3 tiles', dist:124, ty:21, seed:309,

build(H){
  const K=kit(H); podium(H,K); mbar(H,K); struts(H); pavilion(H,K); auditorium(H,K); topbar(H,K); canopy(H); core(H,K); K.flush();
},
// 1: slabs poured, the core's first lift in its formwork, the podium's first columns, steel and glass crates on site
build1(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,bg,YEL}=H, K=kit(H), {frameBox,PRIM,P}=K;
  slabs(H);
  // core: first lift of concrete, timber formwork above it, starter bars
  bx(CX0,CX1,.5,5.2,CZ0,CZ1,m.slab); { const F=[]; [[CX0-.3,CX1+.3,CZ0-.3,CZ0+.1],[CX0-.3,CX1+.3,CZ1-.1,CZ1+.3],[CX0-.3,CX0+.1,CZ0,CZ1],[CX1-.1,CX1+.3,CZ0,CZ1]].forEach(q=>{ const n=Math.round(Math.max(q[1]-q[0],q[3]-q[2])/1.2); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n-.02; q[1]-q[0]>q[3]-q[2]?bb(F,q[0]+(q[1]-q[0])*t0,q[0]+(q[1]-q[0])*t1,5.2,6.6,q[2],q[3],shade([196,150,92],.15)):bb(F,q[0],q[1],5.2,6.6,q[2]+(q[3]-q[2])*t0,q[2]+(q[3]-q[2])*t1,shade([196,150,92],.15)); } }); bb(F,CX0-.5,CX1+.5,6.6,6.8,CZ0-.5,CZ1+.5,YEL); mesh(F);
    const R=[]; for(let x=CX0+.4;x<CX1;x+=.8) [CZ0+.2,CZ1-.2].forEach(z=>R.push([bg([x,6.6,z],[x,7.4,z],.03,.03,4),[90,70,60]])); mesh(R); }
  // podium: ground storey columns and the first ring of beams on the sunlit half
  frameBox(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.5,.5+FL,1,{step:5.2,decks:0});
  frameBox(-5,PX1-.3,PZ0+.3,PZ1-.3,.5,.5+FL,1,{step:5.2,decks:1,upto:1});
  // auditorium: raking beams for the seats, first two set
  { const S=[]; [AZ0+.5,(AZ0+AZ1)/2,AZ1-.5].forEach(z=>bb(S,AX0+.5,AS,.5,2.2,z-.25,z+.25,shade(CONCR_[0],.1))); mesh(S); }
  // strut footings, materials, setting-out posts
  { SZ.forEach(z=>{ bb(P,SX[0]-1,SX[0]+1,.5,1.3,z-.6,z+.6,CONCR_[1]); bb(P,SX[0]-.2,SX[0]+.2,1.3,2.1,z-.3,z+.3,PRIM[0]); });
    beams(H,P,6,13,-9); beams(H,P,6,12,-6.6,4,[[236,238,236],[226,229,229]]); crates(H,P,9.6,-14,3,[176,140,92]); crates(H,P,12.4,-14,2,[176,140,92]);
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(P,8+i*1.6,9.4+i*1.6,0,1.1,4+j*1.6,5.4+j*1.6,shade(pick(DARK),.1)); for(let i=0;i<4;i++) bb(P,11.2,13.8,i*.3,i*.3+.28,7,9.4,shade(pick(TIMB),.1));
    [[PX1+.4,PZ1-.2],[MX1-.5,MZ1],[MX1-.5,MZ0],[AX1-.2,AZ0+.2]].forEach(([x,z])=>bb(P,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); }
  siteboard(15.8,9,0); K.flush();
},
// 2: the whole frame up: core cast to height, podium and both bars framed floor by floor, cantilever trusses, tower crane
build2(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,bg}=H, K=kit(H), {frameBox,xbrace,crane,curtain,edge,PRIM,P,L}=K;
  slabs(H);
  core(H,K,{top:CY-3,clad:0,finished:false}); { const F=[]; bb(F,CX0-.7,CX1+.7,CY-3,CY-2.7,CZ0-.7,CZ1+.7,[222,160,38]); for(let x=CX0-.6;x<=CX1+.6;x+=1.4) [CZ0-.6,CZ1+.6].forEach(z=>bb(F,x-.05,x+.05,CY-3,CY-1.8,z-.05,z+.05,[222,160,38])); bb(F,CX0-.7,CX1+.7,CY-1.9,CY-1.8,CZ0-.7,CZ0-.6,[222,160,38]); bb(F,CX0-.7,CX1+.7,CY-1.9,CY-1.8,CZ1+.6,CZ1+.7,[222,160,38]); mesh(F); }
  frameBox(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.5,PY,3,{step:5.2});
  { const FZ=face('z',PZ1-.3); curtain(FZ,PX0+.6,-1,.6,FL-.3,{pw:1.6,warm:0}); edge(FZ,PX0+.3,PX1-.3,FL); scaffold(face('z',PZ1-.3),PX0+.4,PX1-.4,PY-1,.5); }
  frameBox(MX0+.2,MX1-.2,MZ0+.2,MZ1-.2,MY0,MY1,4,{step:5});
  { const a=face('z',MZ1-.2), b=face('z',MZ0+.2); [a,b].forEach(F=>xbrace(F,PX1,MX1-.2,MY0+.2,MY1-.3,3)); }
  struts(H,[PRIM[0],PRIM[2]]);
  frameBox(TX0+.2,TX1-.2,TZ0+.2,TZ1-.2,TY0,TY1,2,{step:5,decks:1}); xbrace(face('x',TX1-.2),TZ0+.2,MZ0,TY0+.2,TY1-.3,2);
  K.C.roofframe(K.RF.top);
  // auditorium: concrete seat raking up, walls not started
  auditorium(H,K,{timber:false,walls:0}); H.root.children.slice(-1);
  // tower crane on the auditorium slab, lifting a bundle of beams onto the bar
  crane(10.6,-8.6,TY1+5,7.6,6,15.4,MY1+2.6,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); });
  beams(H,P,5.6,12.6,3.6,4); crates(H,P,8,8,2,[176,140,92]);
  siteboard(15.8,9,0); K.flush();
},
// 3: closed in except the cantilever's glazed end, the top floor on the far side and the solar canopy, which is going up
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,bg}=H, K=kit(H), {frameBox,xbrace,crane,curtain,P}=K;
  podium(H,K,{roof:false}); mbar(H,K,{end:false,roof:false}); struts(H); auditorium(H,K,{timber:false,walls:.62}); pavilion(H,K,{glass:false}); core(H,K,{clad:CY-9});
  // open end of the bar: frame and floor edges showing, scaffold hung off the struts
  frameBox(MX1-1.6,MX1-.2,MZ0+.2,MZ1-.2,MY0,MY1,4,{step:3.5,decks:0}); { const F=face('x',MX1-.2); K.edge(F,MZ0,MZ1,MY0+.3,{h:.6,d:.3}); for(let f=1;f<4;f++) K.edge(F,MZ0,MZ1,MY0+f*FL,{h:.5,d:.3}); curtain(F,MZ0+1,MZ1-1,MY0+.6,MY0+FL-.4,{pw:1.5,warm:0}); }
  topbar(H,K,{floors:1,part:[1],team:false,blades:false}); canopy(H,0,true);
  scaffold(face('x',CX1),CZ0-.2,CZ1+.2,CY-1,.4);
  crane(10.6,-8.6,TY1+5,7.6,6,TX1-3.2,TY1+5.0-1.6,(C,hx,hy,Z)=>{ bb(C,hx-1.4,hx+1.4,hy-.1,hy+.1,Z-1.1,Z+1.1,[150,120,80]); for(let i=0;i<5;i++) bb(C,hx-1.35,hx+1.35,hy+.1+i*.14,hy+.22+i*.14,Z-1.05,Z+1.05,shade([50,60,84],.2)); });
  crates(H,P,15.6,4,2,[176,140,92]); for(let i=0;i<4;i++) bb(P,15,17.6,i*.3,i*.3+.28,9,11.4,shade(pick(TIMB),.1));
  siteboard(16.4,-0.2,0); K.flush();
},
// destroyed 1: burnt shells; the cantilever has broken off at the podium and come down on the crushed pavilion, a strut buckled
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,group,add,merge,bg,at,GEO,trim}=H, K=kit(H), {burnt,gutted,SOOT,P}=K;
  scorch(PX0,MX1,PZ0,PZ1);
  // podium: charred frame, glass gone, a few fins left
  const hp=s=>PY-(Math.sin(s*.7)+1)*1.6;
  gutted(PX0,PX1,PZ0,PZ1,0,3,(x,z)=>PY-1-Math.abs(x+6)*.1); [[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>{ burnt(F,a,b,0,3,hp); const R=[]; for(let s=a+.4;s<b-.4;s+=1.35){ if(H.R()<.5) continue; const h=hp(s)-H.R()*4; F.bb(R,s-.08,s+.08,FL+.2,Math.max(FL+.5,h),.12,.8,shade([60,46,36],.3)); } mesh(R); });
  // the bar's rear half still on the podium, burnt out, ragged
  const hm=(x,z)=>MY1-2-Math.max(0,x+2)*.35-Math.abs(z-8)*.15;
  gutted(MX0,PX1+1,MZ0,MZ1,MY0,4,hm); [[face('z',MZ1),MX0,PX1+1],[flip(face('z',MZ0)),MX0,PX1+1]].forEach(([F,a,b])=>burnt(F,a,b,MY0,4,s=>hm(s,8))); burnt(flip(face('x',MX0)),MZ0,MZ1,MY0,4,s=>hm(MX0,s));
  // the cantilever, snapped at the podium edge, hinged down onto the pavilion: charred box with its white end frame
  { const g=group(PX1+1,MY0,0); g.rotation.z=-.62; const L=[],len=MX1-PX1-1,h=2*FL-2;
    for(let f=0;f<3;f++){ const y=f===2?h-.2:f*FL; for(let x=.2;x<len-.2;x+=2.3) for(let z=MZ0;z<MZ1-.2;z+=2.3){ if(f===2&&H.R()<.35) continue; bb(L,x+.04,Math.min(len,x+2.3)-.04,y-.3+(f===2?H.R()*.4:0),y+.2,z+.04,Math.min(MZ1,z+2.3)-.04,shade(pick(f===2?[[118,114,108],[104,100,96],[92,88,84]]:SOOT),.2)); } } for(let s=MZ0;s<=MZ1;s+=1.4) [MZ0,MZ1].forEach(z=>{ if(H.R()<.2) return; bb(L,0,len,FL*.8+H.R()*1.5,FL*.8+H.R()*1.5+.25,z-.1,z+.1,shade(pick(SOOT),.2)); }); for(let x=0;x<len;x+=1.4) [MZ0,MZ1].forEach(z=>{ const hh=h-(len-x)*.25-H.R()*3; if(hh>1) bb(L,x,x+.16,0,hh,z-.12,z+.12,shade(pick(SOOT),.2)); });
    bb(L,len-.2,len+1.2,0,h,MZ0-.2,MZ0+.9,[120,116,110]); bb(L,len-.2,len+1.2,0,.6,MZ0-.2,MZ1+.2,[130,126,120]); bb(L,len-.2,len+1.2,0,h-1.4,MZ1-.9,MZ1+.2,[112,108,104]);
    const W=[]; for(let i=0;i<6;i++) bb(W,len*.5+i*1.1,len*.5+i*1.1+.9,h-.6,h,MZ1+.1,MZ1+.4,[255,255,255]); add(merge(L),m.any,0,0,0,g); add(merge(W.map(e=>e[0])),m.team,0,0,0,g); }
  // a length of the tiled roof has come down on the podium, tiles over the podium and the theatre steps
  { const {C,RF}=K; C.brokenroof({...RF.top,x0:-9,x1:2,z0:-14.5,z1:-1,y:PY+.8,h:3.4,sag:1.1,keep:.5,drop:2}); C.tilefall(AX0,AX1-1,AZ0+1,AZ1,40,C.GREY_TILE,2.4); C.tilefall(VX0,VX1,VZ0,VZ1,40,C.GREY_TILE,1.4); }
  // struts: one buckled and leaning, one thrown down
  { const S=[], z=SZ[0], z2=SZ[1]; S.push([bg([SX[0]-5,.3,z],[SX[0]-1,6.5,z+.4],.38,.38,10),[120,116,110]],[bg([SX[0]-1,6.5,z+.4],[SX[0]+.4,8.6,z+1.4],.38,.38,10),[96,92,88]],[bg([SX[0]+.6,.3,z],[SX[0]-.6,6,z+.2],.38,.38,10),[110,106,100]]);
    S.push([bg([SX[0]-4,.5,z2],[SX[0]+3,.6,z2-3],.38,.38,10),[120,116,110]],[at(GEO(7,.5,1.4),SX[0]-2.2,.25,z),[110,108,104]],[at(GEO(7,.5,1.4),SX[0]-2.2,.25,z2),[110,108,104]]); mesh(S); }
  // top bar fallen onto the podium roof; the core stands, burnt, a scrap of band left
  { const n0=H.root.children.length; rubble(TX0-2,TX1+2,TZ0,MZ0,3.6,150,{ember:.08}); H.root.children.slice(n0).forEach(o=>o.position.y=PY-1.4); }
  { const hc=s=>CY-8-Math.abs(s+11)*1.2-(H.R()*2); bx(CX0+.4,CX1-.4,0,CY-12,CZ0+.4,CZ1-.4,m.dark); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>broken(F,a,b,s=>CY-9-Math.abs(s-(a+b)/2)*1.5,{w:1.4})); trim(face('x',CX1),CZ0+1,CZ1-2,CY-16,.3); }
  // auditorium: concrete seats scorched, slats burnt off
  { const sw=(AX1-AS)/AN; bx(AX0,AS,0,AY-1.5,AZ0+.4,AZ1-.4,m.dark); const T=[]; for(let i=0;i<AN;i++){ const a=AS+i*sw,y=stepY(a+sw/2); bx(a,a+sw,0,y-.1,AZ0+.4,AZ1-.4,m.dark); for(let z=AZ0+.4;z<AZ1-.4;z+=1.6) bb(T,a+.03,a+sw-.03,y-.12,y+.04,z+.03,Math.min(AZ1-.4,z+1.6)-.03,shade(pick([[120,116,110],[96,92,88],[70,66,62],[140,136,128]]),.2)); } mesh(T); [face('z',AZ1),flip(face('z',AZ0))].forEach(F=>broken(F,AX0,AX1,s=>Math.min(stepY(s),AY-1)-H.R()*2,{w:.9})); }
  rubble(VX0-1,MX1,VZ0-1,VZ1+1,3,140,{ember:.1}); rubble(PX0,PX1,PZ0,PZ1,2.4,110,{ember:.06}); K.flush();
},
// destroyed 2: a low heap; the core's stump, the stepped seats, one white strut lying across the rubble
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,bg}=H, K=kit(H), {SOOT}=K;
  scorch(PX0,MX1,PZ0,PZ1);
  bx(CX0+.3,CX1-.3,0,6,CZ0+.3,CZ1-.3,m.dark); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>broken(F,a,b,s=>8.5-Math.abs(s-(a+b)/2)*.9,{w:1.4}));
  { const sw=(AX1-AS)/AN, T=[]; for(let i=4;i<AN;i++){ const a=AS+i*sw,y=Math.min(stepY(a+sw/2),4.4); bx(a,a+sw,0,y-.1,AZ0+1,AZ1-4,m.dark); for(let z=AZ0+1;z<AZ1-4;z+=1.6) bb(T,a+.03,a+sw-.03,y-.12,y+.04,z+.03,Math.min(AZ1-4,z+1.6)-.03,shade(pick([[120,116,110],[96,92,88],[70,66,62],[140,136,128]]),.2)); } mesh(T); }
  { const S=[]; S.push([bg([SX[0]-7,.4,SZ[1]-1],[SX[0]+2,2.6,SZ[1]-5],.38,.38,10),[118,46,38]],[bg([SX[0]+2,2.6,SZ[1]-5],[SX[0]+3,3.4,SZ[1]-8],.38,.38,10),[96,42,36]]); mesh(S); }
  K.C.tilefall(PX0+1,PX1,PZ0+1,PZ1-1,130,K.C.GREY_TILE,3.4); K.C.tilefall(PX1,MX1-2,MZ0,PZ1-1,50,K.C.GREY_TILE,2.4);
  rubble(PX0,PX1,PZ0,PZ1,6.5,260); rubble(PX1-2,MX1,MZ0-1,PZ1,5,200); rubble(AX0,AS+2,AZ0,AZ1,4,90);
  { const L=[]; for(let i=0;i<16;i++){ const x=PX0+2+H.R()*(MX1-PX0-4),z=PZ0+2+H.R()*(PZ1-PZ0-4); bb(L,x-1.6,x+1.6,.4+H.R()*3,.7+H.R()*3,z-1.4,z+1.4,shade(pick(SOOT),.2)); } mesh(L); }
},
}); }
