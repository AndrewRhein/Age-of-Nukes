// French science centre (fr-office-tech), 3 × 3 tiles: the same plan as `office-tech`. Kept: the stack of bars turned across each other, the bar that
// reaches fourteen metres out over the sunny side on two raking struts, the pavilion under it, the top bar, the lift core above it all, the
// hall in front whose roof steps down to the lawn.
// French: high-tech of the 1970s with everything worn on the outside. White steel posts and thin cross ties stand clear of glass walls, green, yellow
// and red pipes climb the street side and the core, a glass escalator tube with a red belly zigzags up the front, white funnels stand on the roofs.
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

const WHITE=[[236,237,232],[224,226,222],[244,244,239],[214,217,214],[231,232,227]];      // white glazed tiles
const TIMB=[[226,229,226],[214,218,216],[234,236,232],[205,210,209],[222,225,222]];       // white enamel fins and furniture
const DARK=[[214,218,218],[203,208,209],[222,226,225],[194,199,201]];                      // pale steel panels of the core
const MOS=[[196,202,204],[186,192,195],[205,210,212],[177,184,188]];                       // ribbed zinc walls of the hall
const TERR=[[204,200,190],[194,190,180],[213,209,199]];                                    // terrazzo steps
const PG=[[64,146,92],[54,130,80],[78,160,104]], PY2=[[232,184,58],[220,170,46],[240,196,78]], PR=[[200,58,44],[186,48,38],[212,72,54]];   // pipes: green water, yellow power, red lifts
const FUN=[[-6.6,8.4,1],[-3.2,8.4,.82],[-6.6,-3.6,.9]];                                    // roof funnels on the top bar: x, z, size
const MULL=[[60,66,70],[52,58,62]], COR=[[226,230,229],[216,221,221],[234,237,235]];
const LIGHT=[214,220,222], DK=[46,52,56], LT=[255,226,160], SED=[[156,152,144],[146,142,134],[166,162,154]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

function kit(H){ H.GLASS.splice(0,H.GLASS.length,[84,112,114],[104,134,134],[66,92,96],[126,154,150],[54,78,82]);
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
  const edge=(F,s0,s1,y,{h=.55,d=.34,cols=WHITE,pw=2.4}={})=>grid(F,s0,s1,y-h/2,y+h/2,{pw,ph:h,cols,d0:0,d1:d,gap:.05});
  // vertical fins
  const fins=(F,s0,s1,y0,y1,{step=1.35,d=.75,w=.16,cols=TIMB,seg=1.7}={})=>{ const n=Math.round((s1-s0)/step); for(let i=0;i<=n;i++){ const s=s0+(s1-s0)*i/n,k=Math.max(1,Math.round((y1-y0)/seg)),e=(y1-y0)/k; for(let j=0;j<k;j++) F.bb(P,s-w/2,s+w/2,y0+j*e+.03,y0+(j+1)*e-.03,.12,.12+d,shade(pick(cols),.07)); } };
  // horizontal sun blades
  const blades=(F,s0,s1,y,{d=1.1,cols=WHITE}={})=>{ const n=Math.round((s1-s0)/2.2),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(L,s0+i*w+.04,s0+(i+1)*w-.04,y-.08,y+.08,.1,.1+d,shade(pick(cols),.06)); for(let i=0;i<=n;i++) F.bb(L,s0+i*w-.05,s0+i*w+.05,y-.4,y,.1,.1+d*.9,MULL[0]); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  // rail along a polyline at deck height y
  const rail=(pts,y,q=[176,184,188])=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),q]); } } };
  // flat roof: deck plus a parapet of short coping pieces
  const deck=(x0,x1,z0,z1,y,{p=.7,cols=WHITE}={})=>{ bx(x0,x1,y-.25,y,z0,z1,m.deck); const C=[]; const run=(a0,a1,fix,ax)=>{ const n=Math.max(1,Math.round((a1-a0)/2.3)),w=(a1-a0)/n; for(let i=0;i<n;i++){ const a=a0+i*w+.03,b=a+w-.06; ax==='x'?bb(C,a,b,y-.1,y+p,fix-.2,fix+.2,shade(pick(cols),.06)):bb(C,fix-.2,fix+.2,y-.1,y+p,a,b,shade(pick(cols),.06)); } }; run(x0,x1,z0+.2,'x'); run(x0,x1,z1-.2,'x'); run(z0,z1,x0+.2,'z'); run(z0,z1,x1-.2,'z'); mesh(C); return y; };
  // gravel/paver roof surface in small tiles
  const pavers=(x0,x1,z0,z1,y,cols=[[150,150,146],[140,140,136],[160,160,154]],t=1.2)=>{ const C=[],nx=Math.round((x1-x0)/t),nz=Math.round((z1-z0)/t),w=(x1-x0)/nx,d=(z1-z0)/nz; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(C,x0+i*w+.04,x0+(i+1)*w-.04,y,y+.08,z0+j*d+.04,z0+(j+1)*d-.04,shade(pick(cols),.1)); mesh(C); };
  const sedum=(x0,x1,z0,z1,y)=>pavers(x0,x1,z0,z1,y,SED,1.1);
  const planter=(x0,x1,z0,z1,y)=>{ if(x1-x0<2.5) return; bb(P,x0,x1,y,y+.7,z0,z1,shade(TIMB[0],.1)); const B=[]; H.bush(B,(x0+x1)/2,y+.7,(z0+z1)/2,(x1-x0)*.8,.6,(z1-z0)*.8,Math.round((x1-x0)*(z1-z0)*1.5)); add(H.merge(B),m.leaf); };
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
  return {grid,curtain,edge,fins,blades,lampAt,rail,deck,pavers,sedum,planter,flush,L,Q,P,PRIM,SOOT,CONCR,frameBox,xbrace,crane,burnt,gutted};
}

// one facade of the white bar: per floor a band of small white tiles and one long ribbon of glass, broken by a few pale panels
// white steel standing clear of a wall: posts with cast brackets, floor tubes, thin cross ties. y0..y1 in storeys of FL
function exo(H,F,s0,s1,y0,floors,{d=1.15,step=4.6,q=[238,240,238]}={}){ const {mesh,shade,bg}=H, C=H.frKit||(H.frKit=FR(H)), G=[], n=Math.max(1,Math.round((s1-s0)/step)), e=(s1-s0)/n, X=(s,y,k)=>C.P3(F,s,y,k); for(let i=0;i<=n;i++){ const s=s0+i*e; for(let f=0;f<floors;f++){ const y=y0+f*FL; G.push([bg(X(s,y,d),X(s,y+FL-.04,d),.2,.2,8),shade(q,.05)]); G.push([bg(X(s,y+FL-.35,.1),X(s,y+FL-.1,d),.17,.12,6),shade(q,.05)]); if(i<n){ G.push([bg(X(s,y+FL-.1,d),X(s+e,y+FL-.1,d),.13,.13,6),shade(q,.05)]); [[0,1],[1,0]].forEach(([a,b])=>G.push([bg(X(s+a*e,y+.05,d),X(s+b*e,y+FL-.15,d),.055,.055,4),shade([206,212,212],.05)])); } } } mesh(G); }
// a run of coloured pipe with collars every few metres
function pipeRun(H,pts,r,cols){ const {mesh,shade,pick,bg,at,GEO,THREE}=H,G=[]; for(let i=0;i<pts.length-1;i++){ const a=pts[i],b=pts[i+1],l=Math.hypot(...a.map((v,k)=>b[k]-v)),n=Math.max(1,Math.round(l/2.1)),p=t=>a.map((v,k)=>v+(b[k]-v)*t); for(let k=0;k<n;k++){ G.push([bg(p(k/n),p((k+1)/n-.012),r,r,10),shade(pick(cols),.06)]); if(k) G.push([bg(p(k/n-.012),p(k/n+.02),r*1.2,r*1.2,10),shade(pick(cols).map(v=>v*.72),.05)]); } if(i) G.push([at(new THREE.SphereGeometry(r*1.08,10,8),...a),shade(cols[0],.05)]); } mesh(G); }
// glass escalator tube between two points on a front, red below, white rings. k = share built
function tube(H,a,b,{r=1.05,glass=1,sooty=0}={}){ const {mesh,shade,pick,bg,m}=H,G=[],P=[],l=Math.hypot(...a.map((v,k)=>b[k]-v)),n=Math.round(l/1.5),p=(t,o=0)=>a.map((v,k)=>v+(b[k]-v)*t+(k===1?o:0)); for(let i=0;i<n;i++){ G.push([bg(p(i/n,-r*.34),p((i+.97)/n,-r*.34),r*.82,r*.82,12),shade(sooty?[92,52,44]:pick(PR),.07)]); if(glass) P.push([bg(p(i/n+.006,.12),p((i+.9)/n,.12),r*.97,r*.97,14),shade([150,180,178],.14)]); G.push([bg(p((i+.93)/n,.12),p((i+1.0)/n,.12),r*1.07,r*1.07,14),shade(sooty?[120,116,110]:WHITE[0],.04)]); } mesh(G); if(P.length) mesh(P,m.pane); }
// the two flights of the escalator: street to the bar's foot, then up its front to the free end
const TUBE=[[[2.6,1.3,PZ1+1.25],[-11.6,MY0+1.3,PZ1+1.25]],[[-11.6,MY0+1.3,PZ1+1.25],[MX1-1.8,MY1-2.2,PZ1+1.25]]];
function escalator(H,o={}){ const {mesh,shade,bg,m,bx}=H,G=[]; TUBE.slice(0,o.flights??2).forEach(([a,b])=>tube(H,a,b,o)); [TUBE[0][0],TUBE[0][1],...(o.flights===1?[]:[TUBE[1][1]])].forEach(([x,y,z],i)=>{ G.push([bg([x-(i===0?-1.0:i===1?1.2:1.1),y,z],[x+(i===0?1.3:i===1?-1.2:1.3),y+(i===2?.5:0),z],1.3,1.3,12),shade(WHITE[0],.04)]); G.push([bg([x,y,z],[x,y,MZ1-.2],.4,.4,8),shade(WHITE[1],.04)]); }); bx(1.2,4.6,0,.3,PZ1,PZ1+2.4,m.slab); mesh(G); }
// white roof funnel, open mouth turned to the street corner
function funnel(H,x,y,z,k=1,{turn=Math.PI/4,q=WHITE,part}={}){ const {mesh,shade,at,cy,bg,THREE}=H,G=[],dx=Math.sin(turn),dz=Math.cos(turn); for(let j=0;j<2;j++) G.push([at(cy(.72*k,.72*k,1.15*k,14),x,y+(.6+j*1.18)*k,z),shade(q[j],.05)]); const A=[x,y+2.3*k,z],B=[x+dx*.55*k,y+3.1*k,z+dz*.55*k],C2=[x+dx*1.35*k,y+3.45*k,z+dz*1.35*k]; G.push([bg(A,B,.72*k,.8*k,14),shade(q[0],.05)],[bg(B,C2,.8*k,1.25*k,16),shade(q[2],.04)],[bg(C2,C2.map((v,i)=>v+[dx,.42,dz][i]*.12*k),1.32*k,1.36*k,16),shade(q[0],.03)],[bg(C2.map((v,i)=>v+[dx,.42,dz][i]*.12*k),C2.map((v,i)=>v+[dx,.42,dz][i]*.15*k),1.12*k,1.12*k,16),[34,38,40]]); mesh(G); }
function pixelWall(H,K,F,s0,s1,y0,floors,{seed=0,accent=0}={}){ const {mesh,shade,pick,m}=H, holes=[], n=Math.round((s1-s0)/1.4), w=(s1-s0)/n, a=s0+w*.6,b=s1-w*.6;
  for(let f=0;f<floors;f++){ const y=y0+f*FL,u=y+.95,v=y+FL-.35; holes.push([a,b,u,v]); K.curtain(F,a,b,u,v,{pw:w,ny:1,warm:.07,cap:.16}); F.bb(K.L,a-.1,b+.1,v-.06,v+.1,.1,.5,LIGHT); F.bb(K.L,a-.1,b+.1,u-.1,u+.05,.1,.42,LIGHT);
    if(accent) for(let k=0;k<Math.max(2,Math.round(n/6));k++){ const i=1+(k*6+f*3+seed*2)%(n-3), p=s0+i*w; K.grid(F,p,p+w*1.5,u,v,{pw:w*1.5,ph:1.2,cols:COR,d0:.12,d1:.36}); } }
  K.grid(F,s0,s1,y0,y0+floors*FL,{pw:1.4,ph:FL/5,cols:WHITE,holes,gap:.06}); }

// ---------- the masses, drawn by the finished model and reused part-built by the stages ----------
const U=H=>{ const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,unit,trim,glaze,PI,THREE,pdoor}=H; return {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,unit,trim,glaze,PI,THREE,pdoor}; };
// podium: glass behind warm timber fins. o.fins=false leaves the fins off, o.sides limits the faces, o.roof=false skips the terrace
function podium(H,K,o={}){ const {m,face,bb,bx,add,cy,trim,pdoor}=U(H), {grid,curtain,edge,fins,lampAt,rail,deck,pavers,planter,L,Q}=K;
  bx(PX0,PX1,0,PY,PZ0,PZ1,m.black);
  const FZ=face('z',PZ1), FX=face('x',PX1), BX=flip(face('x',PX0)), BZ=flip(face('z',PZ0)), all=[[FZ,PX0,PX1],[FX,PZ0,PZ1],[BX,PZ0,PZ1],[BZ,PX0,PX1]];
  all.forEach(([F,a,b],k)=>{ const done=o.sides?o.sides.includes(k):1;
    curtain(F,a+.3,b-.3,.2,FL-.3,{pw:1.6,ny:2,warm:.18}); for(let f=1;f<3;f++){ if(done||f<2) curtain(F,a+.3,b-.3,f*FL+.3,(f+1)*FL-.3,{pw:1.35,ny:2,warm:.08}); edge(F,a,b,f*FL); }
    if(done&&o.fins!==false) { for(let f=1;f<3;f++){ grid(F,a+.5,b-.5,f*FL-.25,f*FL+1.25,{pw:1.35,ph:1.5,cols:COR,d0:.12,d1:.34}); } if(k>1) fins(F,a+.5,b-.5,FL-.2,PY-.1,{step:2.7,d:.62,w:.36}); } edge(F,a,b,PY-.3,{h:1.1}); grid(F,a,b,0,.25,{ph:.25,cols:[[150,150,146]],d1:.3});
    [[a,a+.5],[b-.5,b]].forEach(([p,q])=>F.bb(L,p,q,0,PY,0,.35,LIGHT)); });
  // entrance on the shaded street side: canopy, revolving door, lamps
  const e=-6.5; FZ.bb(L,e-4,e+4,FL-.3,FL+.1,0,2.4,[226,228,226]); FZ.bb(L,e-4,e+4,FL-.55,FL-.3,2.0,2.4,DARK[0]); [e-3.6,e+3.6].forEach(s=>FZ.bb(L,s-.12,s+.12,0,FL-.3,2.1,2.3,DK)); add(cy(1.2,1.2,2.9,16),m.pane,e,1.45,PZ1+1.0); add(cy(1.3,1.3,.2,16),m.dark,e,3.0,PZ1+1.0); [e-2,e,e+2].forEach(s=>FZ.bb(Q,s-.4,s+.4,FL-.62,FL-.55,.6,2.1,LT));
  FZ.bb(L,e-4.2,e+4.2,0,.12,0,2.6,[176,174,168]); pdoor(BX,-5,[60,66,70]); pdoor(FX,-12.5,[60,66,70]);
  if(o.fins!==false){ exo(H,FZ,PX0+.3,PX1-.3,0,3,{d:.75,step:4.2}); }
  if(o.team!==false){ trim(FZ,PX0,PX1,PY+.35,.5); trim(FX,PZ0,PZ1,PY+.35,.5); }
  deck(PX0,PX1,PZ0,PZ1,PY+.25); if(o.roof!==false){ pavers(PX0+.4,PX1-.4,PZ0+.4,PZ1-.4,PY+.25); H.unit(1.2,PY+.33,-12.4,2.4,1.3,3); H.unit(1.2,PY+.33,-7.6,2.4,1.3,3);
    rail([[PX0+.3,PZ1-.3],[PX1-.3,PZ1-.3],[PX1-.3,PZ0+.3]],PY+.35); }
  [PX0+.6,PX1-.6].forEach(x=>H.pipe(L,[[x,PY,PZ1+.3],[x,.2,PZ1+.3]],.12,LIGHT)); [-14,-2].forEach(s=>lampAt(FZ,s,3.2)); lampAt(BX,-5,3.4); }
// cantilever bar: white pixel panels. o.end=false leaves the glazed end open on its frame, o.roof=false a bare deck
function mbar(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,bg,at,GEO,trim}=U(H), {grid,curtain,edge,deck,pavers,sedum,planter,rail,L,Q}=K;
  bx(MX0,o.end===false?MX1-1.4:MX1,MY0,MY1,MZ0,MZ1,m.black);
  const FZ=face('z',MZ1), FX=face('x',MX1), BZ=flip(face('z',MZ0)), BX=flip(face('x',MX0));
  pixelWall(H,K,FZ,MX0,MX1,MY0,4,{seed:1}); pixelWall(H,K,BZ,MX0,MX1,MY0,4,{seed:3}); pixelWall(H,K,BX,MZ0,MZ1,MY0,4,{seed:2,accent:0});
  // the cantilever end is the showpiece: full-height glazing behind a deep white frame
  if(o.end!==false){ grid(FX,MZ0,MZ1,MY0,MY1,{pw:1.4,ph:FL/3,holes:[[MZ0+1,MZ1-1,MY0+.6,MY1-.9]]}); for(let f=0;f<4;f++){ curtain(FX,MZ0+1,MZ1-1,MY0+f*FL+.6,MY0+(f+1)*FL-.4,{pw:1.5,ny:2,warm:.1}); if(f) edge(FX,MZ0+1,MZ1-1,MY0+f*FL+.1,{h:.5,d:.3}); }
    const D=[]; FX.bb(D,MZ0-.2,MZ1+.2,MY1-.9,MY1,0,1.4,WHITE[2]); FX.bb(D,MZ0-.2,MZ1+.2,MY0,MY0+.6,0,1.4,WHITE[1]); [MZ0,MZ1].forEach(s=>FX.bb(D,s-.2,s+.9,MY0,MY1,0,1.4,WHITE[0])); mesh(D); }
  // soffit underneath in small pale panels, downlights
  { const S=[]; for(let x=MX0+.2;x<MX1-.1;x+=1.4) for(let z=MZ0+.2;z<MZ1-.1;z+=1.4) bb(S,x+.04,Math.min(MX1,x+1.4)-.04,MY0-.14,MY0,z+.04,Math.min(MZ1,z+1.4)-.04,shade(pick(WHITE),.06)); mesh(S); if(o.end!==false) for(let x=PX1+2;x<MX1-1;x+=3) for(let z=MZ0+2;z<MZ1-1;z+=3) bb(Q,x-.25,x+.25,MY0-.2,MY0-.14,z-.25,z+.25,LT); }
  if(o.end!==false){ exo(H,FZ,PX1+.6,MX1-.3,MY0,4,{d:.8,step:4.3}); exo(H,FZ,MX0+.3,PX1+.6,MY0,4,{d:.8,step:4.0}); }
  trim(FZ,MX0,MX1,MY1+.35,.5); if(o.end!==false) trim(FX,MZ0,MZ1,MY1+.35,1.5);
  deck(MX0,MX1,MZ0,MZ1,MY1+.25);
  if(o.roof!==false){ pavers(TX1+.4,MX1-.4,MZ0+.4,MZ1-.4,MY1+.25,[[188,184,176],[178,174,166],[198,194,186]],1.2); sedum(MX0+.4,TX0-.4,MZ0+.4,MZ1-.4,MY1+.25);
    rail([[TX1,MZ1-.3],[MX1-.3,MZ1-.3],[MX1-.3,MZ0+.3],[TX1,MZ0+.3]],MY1+.35);
    H.unit(TX1+5.5,MY1+.33,6.4,3,1.4,3.4,2); H.unit(TX1+10.5,MY1+.33,4.4,2.4,1.2,2.4); const RK=H.frKit||(H.frKit=FR(H)); RK.hsign(face('x',MX1+.1),(MZ0+MZ1)/2,MY1+2.0,'SCIENCES',{size:1.7,pad:.5}); { const y=MY1+.9; pipeRun(H,[[TX1+1.4,y,MZ0+1.4],[TX1+1.4,y,MZ1-2],[TX1+1.4,y+1.4,MZ1-2],[TX1-.6,y+1.4,MZ1-2]],.42,PG); pipeRun(H,[[TX1+2.6,y,MZ0+1.4],[TX1+2.6,y,MZ1-3.4],[MX1-3,y,MZ1-3.4]],.42,PY2); } } }
// raking struts that carry the overhang: white steel tubes, pinned at foot and head (primer while building)
function struts(H,cols=[WHITE[0],WHITE[2]]){ const {mesh,bg,at,GEO}=U(H); SZ.forEach(z=>{ const S=[]; S.push([bg([SX[0]-5,.3,z],[MX1-1.2,MY0-.2,z],.38,.38,10),cols[0]],[bg([SX[0]+.6,.3,z],[MX1-1.2,MY0-.2,z],.38,.38,10),cols[1]]); S.push([at(GEO(7,.5,1.4),SX[0]-2.2,.25,z),[150,150,146]],[at(GEO(2,.4,1.2),MX1-1.2,MY0-.3,z),DARK[0]]); mesh(S); }); }
// cafe pavilion under the overhang
function pavilion(H,K,o={}){ const {m,face,bx,mesh,shade,pick}=U(H), {curtain,edge,deck,sedum,lampAt,L}=K;
  const FX=face('x',VX1),FZ=face('z',VZ1),BZ=flip(face('z',VZ0)); if(o.glass!==false){ bx(VX0,VX1,0,VY,VZ0,VZ1,m.black); [[FX,VZ0,VZ1],[FZ,VX0,VX1],[BZ,VX0,VX1]].forEach(([F,a,b])=>curtain(F,a+.2,b-.2,.2,VY-.6,{pw:1.5,ny:2,warm:.35})); }
  [[FX,VZ0,VZ1],[FZ,VX0,VX1],[BZ,VX0,VX1]].forEach(([F,a,b])=>edge(F,a-.3,b+.3,VY-.3,{h:.6,d:.5}));
  deck(VX0,VX1,VZ0,VZ1,VY); if(o.glass!==false){ sedum(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,VY); FX.bb(L,6,10,.0,.12,0,3.2,[176,174,168]); [7,9].forEach(s=>lampAt(FX,s,VY-.9));
    const A=[]; for(let i=0;i<18;i++) FX.bb(A,VZ0+.3+i*.56,VZ0+.72+i*.56,VY-.95,VY-.8,.2,1.8,shade(i%2?pick(PR):WHITE[0],.06)); FX.bb(A,VZ0+.2,VZ1-.2,VY-1.05,VY-.95,.2,1.9,DK); mesh(A); } }
// auditorium: ribbed zinc walls, roof stepping down as an amphitheatre. o.timber=false: bare concrete seats, o.walls=0..1 how far the slats are hung
function auditorium(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,trim}=U(H), {grid,curtain,deck,sedum,rail,L,P}=K, sw=(AX1-AS)/AN, tim=o.timber!==false;
  bx(AX0,AS,0,AY,AZ0,AZ1,m.black); for(let i=0;i<AN;i++){ const a=AS+i*sw,y=stepY(a+sw/2); bx(a,a+sw,0,y,AZ0,AZ1,tim?m.black:m.slab); if(tim){ for(let z=AZ0+.6;z<AZ1-.7;z+=2.03) bb(P,a+.02,a+sw+.02,y-.08,y+.08,z+.03,z+2.0,shade(pick(TERR),.07)); bb(L,a+sw-.18,a+sw+.02,y-.4,y-.08,AZ0+.6,AZ1-.6,i%5===2?PR[1]:MOS[i%4]); } }
  const FZ=face('z',AZ1), BZ=flip(face('z',AZ0)), FX=face('x',AX1), wl=o.walls??1, xe=AX0+(AX1-AX0)*wl;
  [FZ,BZ].forEach(F=>{ grid(F,AX0,xe,0,AY,{pw:.95,ph:.84,cols:MOS,v:.07,top:stepY,holes:[[AX0+.5,AS-.3,FL+.6,AY-.8]],d1:.2}); if(xe<AX1) grid(F,xe,AX1,0,AY,{pw:2.3,ph:1.5,cols:CONCR_,top:stepY,d1:.1}); curtain(F,AX0+.5,AS-.3,FL+.6,AY-.8,{pw:1.3,ny:2,warm:.1}); });
  deck(AX0,AS,AZ0,AZ1,AY); if(tim){ sedum(AX0+.4,AS-.2,AZ0+.4,AZ1-.4,AY); rail([[AX0+.3,AZ1-.3],[AS,AZ1-.3]],AY+.1); rail([[AX0+.3,AZ0+.3],[AS,AZ0+.3]],AY+.1);
    const S=[]; for(let i=0;i<AN;i++){ const a=AS+i*sw,y=stepY(a+sw/2); bb(S,a,a+sw,y,y+.04,(AZ0+AZ1)/2-.9,(AZ0+AZ1)/2+.9,PR[i%3]); } mesh(S); trim(FZ,AX0,AS,AY-.2,.4); }
  grid(FX,AZ0,AZ1,0,.6,{ph:.6,cols:H.CONC,d1:.25}); }
const CONCR_=[[176,174,168],[166,164,158],[186,184,178]];
// top bar: glass with white sun blades. o.floors glazed (0..2), o.faces how many faces get the top floor
function topbar(H,K,o={}){ const {m,face,bb,bx,mesh,shade,pick,trim}=U(H), {curtain,edge,blades,deck}=K, nf=o.floors??2;
  bx(TX0,TX1,TY0,TY0+nf*FL,TZ0,TZ1,m.black);
  const FZ=face('z',TZ1), FX=face('x',TX1), BZ=flip(face('z',TZ0)), BX=flip(face('x',TX0));
  [[FZ,TX0,TX1],[FX,TZ0,TZ1],[BZ,TX0,TX1],[BX,TZ0,TZ1]].forEach(([F,a,b],k)=>{ for(let f=0;f<2;f++){ const g=f<nf||(o.part&&o.part.includes(k)); if(g){ curtain(F,a+.2,b-.2,TY0+f*FL+.35,TY0+(f+1)*FL-.35,{pw:1.35,ny:2,warm:.1}); K.grid(F,a+.1,b-.1,TY0+f*FL+.3,TY0+f*FL+1.5,{pw:1.35,ph:1.2,cols:COR,d0:.12,d1:.36}); if(o.blades!==false) blades(F,a+.2,b-.2,TY0+f*FL+FL*.62,{d:1.0}); } edge(F,a-.2,b+.2,TY0+f*FL+.1,{h:.5,d:.3}); } edge(F,a-.2,b+.2,TY1-.1,{h:.6,d:.4}); });
  { const S=[]; for(let x=TX0;x<TX1-.1;x+=1.4) for(let z=TZ0;z<MZ0-.1;z+=1.4) bb(S,x+.04,Math.min(TX1,x+1.4)-.04,TY0-.14,TY0,z+.04,Math.min(MZ0,z+1.4)-.04,shade(pick(WHITE),.06)); mesh(S); }
  if(o.team!==false){ trim(FZ,TX0,TX1,TY1+.4,.5); trim(FX,TZ0,TZ1,TY1+.4,.5); } deck(TX0,TX1,TZ0,TZ1,TY1); }
// roof of the top bar: white funnels, big coloured ducts into the core, a white steel frame round the plant. o.stands: only bases and the frame
function canopy(H,o={}){ const {mesh,shade,bb,bg,at,cy,m,add,unit,PI}=U(H), S=[]; for(let x=TX0+.3;x<TX1-1;x+=1.9) for(let z=TZ0+.3;z<TZ1-1;z+=1.91) bb(S,x+.04,x+1.86,TY1-.05,TY1+.1,z+.04,z+1.87,shade([146,148,146],.12)); FUN.forEach(([x,z,k])=>S.push([at(cy(1.15*k,1.25*k,.4,14),x,TY1+.3,z),shade(WHITE[1],.05)]));
  // frame with cross ties over the plant
  { const a=-2.6,b=TX1-.7,c=-9.6,d=5.4,y=TY1+.1,h=3.3,q=[238,240,238],nz=4,p=(i,s)=>[i?b:a,y+s*h]; for(let k=0;k<=nz;k++){ const z=c+(d-c)*k/nz; [a,b].forEach(x=>S.push([bg([x,y,z],[x,y+h,z],.16,.16,7),shade(q,.05)])); S.push([bg([a,y+h,z],[b,y+h,z],.13,.13,6),shade(q,.05)]); if(k<nz) [a,b].forEach(x=>{ const e=(d-c)/nz; S.push([bg([x,y+h,z],[x,y+h,z+e],.13,.13,6),shade(q,.05)],[bg([x,y+.1,z],[x,y+h-.1,z+e],.05,.05,4),[206,212,212]],[bg([x,y+h-.1,z],[x,y+.1,z+e],.05,.05,4),[206,212,212]]); }); } [c,d].forEach(z=>S.push([bg([a,y+.1,z],[b,y+h-.1,z],.05,.05,4),[206,212,212]],[bg([a,y+h-.1,z],[b,y+.1,z],.05,.05,4),[206,212,212]])); }
  mesh(S); if(o.stands) return; FUN.forEach(([x,z,k],i)=>funnel(H,x,TY1+.4,z,k*1.15,{turn:PI/4+(i-1)*.25}));
  unit(-.6,TY1,-7.6,2.2,1.3,2.6); unit(-.6,TY1,3.2,2.2,1.3,2.6); pipeRun(H,[[-1.4,TY1+.75,3.6],[-1.4,TY1+.75,-10.8],[CX1+.3,TY1+.75,-10.8]],.5,PG); pipeRun(H,[[-.1,TY1+.75,1.4],[-.1,TY1+.75,-5.6]],.5,PY2); pipeRun(H,[[.8,TY1+1.9,3.2],[.8,TY1+1.9,-12],[CX1+.3,TY1+1.9,-12]],.42,PR); }
// lift core: dark panels, glazed stair slot, team band, mast. o.clad: height the panels reach; above it bare concrete
function core(H,K,o={}){ const {m,face,bb,bx,mesh,add,bg,glaze,trim,unit,THREE}=U(H), {grid,deck,L}=K, top=o.top??CY, clad=o.clad??top;
  bx(CX0,CX1,0,top,CZ0,CZ1,m.black);
  const FX=face('x',CX1), FZ=face('z',CZ1), BX=flip(face('x',CX0)), BZ=flip(face('z',CZ0));
  [[FX,CZ0,CZ1],[FZ,CX0,CX1],[BX,CZ0,CZ1],[BZ,CX0,CX1]].forEach(([F,a,b],k)=>{ const c=(a+b)/2, st=Math.min(clad,CY-3), slot=k<2?[[c-.9,c+.9,PY+.5,st]]:[]; if(clad>PY){ grid(F,a,b,PY,clad,{pw:1.4,ph:1.5,cols:DARK,holes:slot}); if(k<2&&st>PY+2) glaze(F,c-.9,c+.9,PY+.5,st,1,Math.round((st-PY)/1.4),{warm:.3,fr:0}); F.bb(L,a-.1,a+.25,PY,clad,0,.28,LIGHT); F.bb(L,b-.25,b+.1,PY,clad,0,.28,LIGHT); }
    if(top>clad) grid(F,a,b,clad,top,{pw:2.3,ph:1.5,cols:CONCR_,d1:.1}); grid(F,a,b,0,Math.min(PY,top),{pw:2.3,ph:1.5,cols:CONCR_,d1:.1}); });
  // pipes and ducts up the two seen faces
  if(o.finished!==false&&clad===top){ [[0,PG,.42],[1,PY2,.34],[2,PG,.42]].forEach(([i,q,r])=>{ const z=CZ0+.75+i*.98; pipeRun(H,[[CX1+.62,TY1-.4+.6,z],[CX1+.62,CY-2.7,z],[CX1-.1,CY-2.7,z]],r,q); }); [[0,PR,.38],[1,PY2,.34],[2,PG,.42]].forEach(([i,q,r])=>{ const x=CX0+.7+i*.95; pipeRun(H,[[x,PY+.4,CZ1+.62],[x,CY-2.7,CZ1+.62],[x,CY-2.7,CZ1-.1]],r,q); }); }
  if(o.finished!==false){ trim(FX,CZ0,CZ1,CY-1.5,.45); trim(FZ,CX0,CX1,CY-1.5,.45); deck(CX0,CX1,CZ0,CZ1,CY,{p:.9}); bx(CX0-.3,CX1+.3,CY-2.3,CY-2,CZ0-.3,CZ1+.3,m.dark);
    const S=[]; for(let k=0;k<5;k++) H.lattice(S,[CX0+1.7,CY+k*1.35,CZ0+1.7],[CX0+1.7,CY+(k+1)*1.35,CZ0+1.7],[1,0,0],[0,0,1],.5,k%2?[232,230,222]:[206,112,56],.09); bb(S,CX0+.7,CX0+2.7,CY+2.5,CY+2.7,CZ0+.7,CZ0+2.7,LIGHT); mesh(S); add(new THREE.SphereGeometry(.24,8,6),m.amber,CX0+1.7,CY+6.95,CZ0+1.7); unit(CX1-2,CY,CZ1-2,2,1,2,1); } }
// site parts: slabs for every mass, a stack of glass crates, beams, panels on pallets
const slabs=H=>{ const {bx,m}=U(H); bx(PX0,PX1,0,.5,PZ0,PZ1,m.slab); bx(AX0,AX1,0,.5,AZ0,AZ1,m.slab); bx(VX0,VX1,0,.4,VZ0,VZ1,m.slab); SZ.forEach(z=>bx(SX[0]-6,SX[0]+1.4,0,.5,z-.8,z+.8,m.slab)); };
const crates=(H,P,x,z,n=3,c=[176,140,92])=>{ for(let i=0;i<n;i++){ H.bb(P,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(P,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade(c,.15)); H.bb(P,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const beams=(H,P,x0,x1,z,k=6,cols=[[168,84,52],[154,74,46]])=>{ for(let i=0;i<k;i++) H.bb(P,x0+i*.05,x1,(i>>1)*.42,(i>>1)*.42+.4,z+(i%2)*.7,z+(i%2)*.7+.45,H.shade(H.pick(cols),.2)); };

registerBuilding({ id:'fr-office-tech', name:'Science Centre', role:'Offices of a science centre: stacked cantilevered bars with pipes and an escalator tube outside · 3 × 3 tiles', dist:124, ty:21, seed:309,

build(H){
  const K=kit(H); podium(H,K); mbar(H,K); struts(H); pavilion(H,K); auditorium(H,K); topbar(H,K); canopy(H); core(H,K); escalator(H);
  // risers up the street side of the podium, beside the bar's foot
  [[-16.4,PG,.36],[-15.5,PY2,.3],[-14.6,PG,.36],[-13.7,PR,.3]].forEach(([x,q,r])=>pipeRun(H,[[x,.2,PZ1+.35],[x,PY+1.7+(r-.3)*8,PZ1+.35],[x,PY+1.7+(r-.3)*8,PZ1-4]],r,q)); K.flush();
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
  // auditorium: concrete seat raking up, walls not started
  auditorium(H,K,{timber:false,walls:0}); H.root.children.slice(-1);
  // tower crane on the auditorium slab, lifting a bundle of beams onto the bar
  crane(10.6,-8.6,TY1+4,7.6,6,15.4,MY1+2.6,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); });
  beams(H,P,5.6,12.6,3.6,4); crates(H,P,8,8,2,[176,140,92]);
  siteboard(15.8,9,0); K.flush();
},
// 3: closed in except the cantilever's glazed end, the top floor on the far side and the solar canopy, which is going up
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,bg}=H, K=kit(H), {frameBox,xbrace,crane,curtain,P}=K;
  podium(H,K,{roof:false}); mbar(H,K,{end:false,roof:false}); struts(H); auditorium(H,K,{timber:false,walls:.62}); pavilion(H,K,{glass:false}); core(H,K,{clad:CY-9});
  // open end of the bar: frame and floor edges showing, scaffold hung off the struts
  frameBox(MX1-1.6,MX1-.2,MZ0+.2,MZ1-.2,MY0,MY1,4,{step:3.5,decks:0}); { const F=face('x',MX1-.2); K.edge(F,MZ0,MZ1,MY0+.3,{h:.6,d:.3}); for(let f=1;f<4;f++) K.edge(F,MZ0,MZ1,MY0+f*FL,{h:.5,d:.3}); curtain(F,MZ0+1,MZ1-1,MY0+.6,MY0+FL-.4,{pw:1.5,warm:0}); }
  topbar(H,K,{floors:1,part:[1],team:false,blades:false}); canopy(H,{stands:1}); escalator(H,{flights:1,glass:0});
  scaffold(face('x',CX1),CZ0-.2,CZ1+.2,CY-1,.4);
  crane(10.6,-8.6,TY1+4,7.6,6,TX1-3.2,TY1+2.4,(C,hx,hy,Z)=>{ bb(C,hx-1.4,hx+1.4,hy-.1,hy+.1,Z-1.1,Z+1.1,[150,120,80]); for(let i=0;i<5;i++) bb(C,hx-1.35,hx+1.35,hy+.1+i*.14,hy+.22+i*.14,Z-1.05,Z+1.05,shade([206,204,194],.12)); });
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
  // the escalator tube has come down in two lengths along the street, a funnel and bent pipes lie on the steps of the hall
  tube(H,[-13,1.4,PZ1-.2],[-2.4,3.4,PZ1+.4],{sooty:1,glass:0}); tube(H,[-1.6,1.2,PZ1+.2],[8,1.6,PZ1-1.6],{sooty:1,glass:0}); { const k=H.root.children.length,g=H.group(9.8,6.4,-8.6); funnel(H,0,0,0,1.5,{q:[[150,146,138],[122,118,112],[168,164,156]]}); H.root.children.slice(k).filter(o=>o!==g).forEach(o=>g.add(o)); g.rotation.set(1.1,.3,-.7); }
  [[[-6,PY+2,-12],[4,PY-1,-9],PG],[[-8,PY+3,-6],[3,PY-.6,-3],PY2],[[CX1+.6,PY,CZ0+1.4],[CX1+.8,CY-13,CZ0+1.6],PG]].forEach(([a,b,q])=>pipeRun(H,[a,b],.42,q.map(c=>c.map(v=>v*.6))));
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
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,bg}=H, K=kit(H), {SOOT}=K; pipeRun(H,[[-9,4.4,9],[3,2.6,12.6]],.45,PG.map(c=>c.map(v=>v*.6))); pipeRun(H,[[-4,5,4],[6,2.4,6]],.45,PY2.map(c=>c.map(v=>v*.6)));
  scorch(PX0,MX1,PZ0,PZ1);
  bx(CX0+.3,CX1-.3,0,6,CZ0+.3,CZ1-.3,m.dark); [[face('x',CX1),CZ0,CZ1],[face('z',CZ1),CX0,CX1],[flip(face('x',CX0)),CZ0,CZ1],[flip(face('z',CZ0)),CX0,CX1]].forEach(([F,a,b])=>broken(F,a,b,s=>8.5-Math.abs(s-(a+b)/2)*.9,{w:1.4}));
  { const sw=(AX1-AS)/AN, T=[]; for(let i=4;i<AN;i++){ const a=AS+i*sw,y=Math.min(stepY(a+sw/2),4.4); bx(a,a+sw,0,y-.1,AZ0+1,AZ1-4,m.dark); for(let z=AZ0+1;z<AZ1-4;z+=1.6) bb(T,a+.03,a+sw-.03,y-.12,y+.04,z+.03,Math.min(AZ1-4,z+1.6)-.03,shade(pick([[120,116,110],[96,92,88],[70,66,62],[140,136,128]]),.2)); } mesh(T); }
  { const S=[]; S.push([bg([SX[0]-7,.4,SZ[1]-1],[SX[0]+2,2.6,SZ[1]-5],.38,.38,10),[200,200,196]],[bg([SX[0]+2,2.6,SZ[1]-5],[SX[0]+3,3.4,SZ[1]-8],.38,.38,10),[170,168,164]]); mesh(S); }
  rubble(PX0,PX1,PZ0,PZ1,6.5,260); rubble(PX1-2,MX1,MZ0-1,PZ1,5,200); rubble(AX0,AS+2,AZ0,AZ1,4,90);
  { const L=[]; for(let i=0;i<16;i++){ const x=PX0+2+H.R()*(MX1-PX0-4),z=PZ0+2+H.R()*(PZ1-PZ0-4); bb(L,x-1.6,x+1.6,.4+H.R()*3,.7+H.R()*3,z-1.4,z+1.4,shade(pick(SOOT),.2)); } mesh(L); }
},
}); }
