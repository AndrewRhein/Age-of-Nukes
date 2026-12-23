// Drum Office (city style `office-drum`), 3 × 3 tiles. Replaces B-111.
// Shape comes from the type: one round glass office tower, the firm's landmark. The drum breaks out of the front corner
// of a square dark-granite podium and comes down to the street on the sunlit corner, where the entrance is. Its glass
// is ringed by white slab edges and close vertical fins that run past the roof as an open crown. A concrete lift core
// rises behind it, taller still, with the plant room and the mast. The podium roof is a terrace round the drum's foot.
{
// ---------- shared by every state (metres) ----------
const C0=.4, R0=13.0, NS=56;                                    // drum centre (x=z=C0), radius, facade segments
const PX0=-17, PX1=17, PZ0=-17, PZ1=17, PY=9.4;                 // square stone base, two tall storeys
const LY=PY, FL=3.9, NFL=7, DE=LY+NFL*FL, CRN=DE+6.2;           // drum: first floor on the base, storey, floors, roof, crown
const KX0=-8.8, KX1=-2.8, KZ0=-8.8, KZ1=-2.8, KY=DE+12.6;       // lift core inside the back of the drum
const DT=Math.PI/4;                                             // direction of the street corner (+x,+z)
const GRAN=[[84,86,90],[76,78,82],[94,96,100],[70,72,76],[88,88,92]];
const WHITE=[[238,240,240],[228,231,232],[246,247,246],[220,224,226]], FIN=[[232,236,238],[222,226,228],[240,242,242]];
const CONC=[[178,176,170],[168,166,160],[188,186,180]], DK=[44,48,52], LT=[255,226,160], MULL=[[58,64,68],[50,56,60]];
const SED=[[92,120,62],[104,132,70],[82,108,56]], PAV=[[164,162,156],[154,152,146],[172,170,164]];
const SOOT=[[62,60,58],[50,48,46],[74,70,66],[42,40,38]], PRIM=[[168,84,52],[154,74,46],[180,94,60]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const P=(r,t)=>[C0+Math.sin(t)*r,C0+Math.cos(t)*r];
const inPod=(x,z,o=0)=>x>PX0-o&&x<PX1+o&&z>PZ0-o&&z<PZ1+o, inDrum=(x,z,o=0)=>Math.hypot(x-C0,z-C0)<R0+o;
const yOf=f=>f<=1?LY:LY+(f-1)*FL;                                // floor level of storey f (1 = first drum floor, on the base)

function kit(H){
  const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,R,THREE,glaze,PI}=H;
  const L=[],Q=[],W=[];
  // a box hugging the ring at angle t: width = chord of dt at radius r, depth from r+d0 to r+d1
  const rbox=(A,r,t,dt,y0,y1,d0,d1,q,wk=1)=>{ const w=2*(r+d0)*Math.sin(Math.abs(dt)/2)*wk, [x,z]=P(r+(d0+d1)/2,t); A.push([at(GEO(Math.max(.05,w),y1-y0,d1-d0),x,(y0+y1)/2,z,0,t,0),q]); };
  // stack-bonded panels on a flat face
  const grid=(F,s0,s1,y0,y1,{pw=1.4,ph=1.4,cols=GRAN,d0=.03,d1=.16,gap=.07,holes=[],v=.06,mt=m.any}={})=>{ const out=[],rows=Math.max(1,Math.round((y1-y0)/ph)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ const n=Math.max(1,Math.round((b-a)/pw)),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(out,a+i*w+gap/2,a+(i+1)*w-gap/2,c+gap/2,d-gap/2,d0,d1+(R()-.5)*.02,shade(pick(cols),v)); } }
    if(out.length) mesh(out,mt); };
  const curtain=(F,s0,s1,y0,y1,{pw=1.4,ny=2,warm=.1,cap=.18}={})=>{ const nx=Math.max(1,Math.round((s1-s0)/pw)); glaze(F,s0,s1,y0,y1,nx,ny,{warm,fr:0,d:.1}); const M=[]; for(let i=0;i<=nx;i++){ const s=s0+(s1-s0)*i/nx; F.bb(M,s-.07,s+.07,y0,y1,.1,.1+cap,MULL[i%2]); } mesh(M,m.beam); };
  // drum glass for storeys f0..f1-1 on the arc t0..t1, skip(t) leaves a segment out
  const drumGlass=(f0,f1,{t0=0,t1=2*PI,warm=.1,skip=null,fins=1,edges=1}={})=>{ const B=[],G=[],E=[],Fi=[],n=Math.round(NS*(t1-t0)/(2*PI)),dt=(t1-t0)/n;
    for(let f=f0;f<f1;f++){ const y0=yOf(f),y1=yOf(f+1),gy0=y0+.75,gy1=y1-.25; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt; if(skip&&skip(t,f)) continue;
        rbox(B,R0,t,dt,y0,y1,-.15,0,[14,16,18]); const rows=2; for(let j=0;j<rows;j++) rbox(G,R0,t,dt,gy0+(gy1-gy0)*j/rows+.06,gy0+(gy1-gy0)*(j+1)/rows-.06,0,.06,shade(pick(R()<warm?H.WARM:H.GLASS),.35),.9);
        if(edges) rbox(E,R0,t,dt,y0-.2,y0+.75,0,.22,shade(pick(WHITE),.05),.985); if(fins&&i%2===0) fin(Fi,t0+i*dt,y0,y1); else { const [x,z]=P(R0+.12,t0+i*dt); Fi.push([at(GEO(.12,gy1-gy0,.2),x,(gy0+gy1)/2,z,0,t0+i*dt,0),MULL[0]]); } } }
    mesh(B); mesh(G,m.pane); if(E.length) mesh(E); if(Fi.length) mesh(Fi); };
  // fins as thin boxes: width .16 along the tangent; rbox with tiny dt gives near-zero width, so use this
  const fin=(A,t,y0,y1,d0=.05,d1=1.2,q=FIN[0])=>{ const [x,z]=P(R0+(d0+d1)/2,t); A.push([at(GEO(.18,y1-y0,d1-d0),x,(y0+y1)/2,z,0,t,0),shade(q,.04)]); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  const rail=(pts,y,q=[176,184,188])=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),q]); } } };
  // tiled flat surface, optionally skipping a test
  const tiles=(x0,x1,z0,z1,y,cols,t=1.3,skip=null,mt=m.any)=>{ const C=[]; for(let x=x0;x<x1-.05;x+=t) for(let z=z0;z<z1-.05;z+=t){ const cx=Math.min(x1,x+t),cz=Math.min(z1,z+t); if(skip&&skip((x+cx)/2,(z+cz)/2)) continue; bb(C,x+.03,cx-.03,y,y+.1,z+.03,cz-.03,shade(pick(cols),.08)); } if(C.length) mesh(C,mt); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(W.length) mesh(W.splice(0)); };
  return {rbox,grid,curtain,drumGlass,fin,lampAt,rail,tiles,flush,L,Q,W};
}

// ---------- masses ----------
// podium: dark granite, a glazed ground storey behind granite piers, punched windows above, roof terrace round the drum
function podium(H,K,{roof=1,clad=[0,1,2,3],team=1}={}){ const {m,face,bx,bb,mesh,shade,pick,trim,pdoor,add,cy}=H, {grid,curtain,lampAt,rail,tiles,L,Q}=K;
  bx(PX0,PX1,0,PY,PZ0,PZ1,m.black);
  const faces=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]];
  faces.forEach(([F,a,b],k)=>{ if(!clad.includes(k)){ grid(F,a,b,0,PY,{pw:2.3,ph:1.5,cols:CONC,d1:.1}); return; }
    const n=7,w=(b-a)/n, holes=[], door=k<2?3:-1;
    for(let i=0;i<n;i++){ const s=a+(i+.5)*w; if(i===door){ holes.push([s-1.9,s+1.9,.1,PY-1.6]); curtain(F,s-1.9,s+1.9,.1,PY-1.6,{pw:.95,ny:4,warm:.45}); continue; } holes.push([s-1.5,s+1.5,.4,4.2]); curtain(F,s-1.5,s+1.5,.4,4.2,{pw:.75,ny:2,warm:.3}); holes.push([s-1.5,s+1.5,5.1,PY-1.4]); curtain(F,s-1.5,s+1.5,5.1,PY-1.4,{pw:.75,ny:2,warm:.1,cap:.12}); }
    grid(F,a,b,0,PY,{pw:w/3,ph:PY/6,holes,d1:.18}); for(let i=0;i<=n;i++){ const s=a+i*w; F.bb(L,s-.45,s+.45,0,PY-.4,0,.42,shade(pick(GRAN),.04)); }
    F.bb(L,a-.1,b+.1,PY-.6,PY+.15,0,.55,WHITE[1]); F.bb(L,a,b,4.55,4.8,0,.32,DK); F.bb(L,a,b,0,.35,0,.5,shade(GRAN[3],.04));
    if(door>=0){ const s=a+(door+.5)*w; F.bb(L,s-2.6,s+2.6,PY-1.5,PY-1.2,0,2.2,[228,230,230]); F.bb(L,s-2.6,s+2.6,PY-1.75,PY-1.5,1.8,2.2,DK); [s-2.3,s+2.3].forEach(q=>F.bb(L,q-.12,q+.12,0,PY-1.75,1.9,2.1,DK)); [s-1.2,s+1.2].forEach(q=>F.bb(Q,q-.4,q+.4,PY-1.82,PY-1.75,.6,1.9,LT)); F.bb(L,s-2.8,s+2.8,0,.12,0,2.4,[176,174,168]); lampAt(F,s-2.9,3.6); lampAt(F,s+2.9,3.6); }
    if(team&&k<2) trim(F,a+.4,b-.4,PY-1.0,.6); });
  // base roof: a terrace round the drum's foot: pavers, a sedum ring, planters, rail
  bx(PX0,PX1,PY,PY+.1,PZ0,PZ1,m.black);
  if(roof){ const ring=(x,z)=>{ const d=Math.hypot(x-C0,z-C0); return d>R0+1.4&&d<R0+3.2; };
    tiles(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PY+.1,PAV,1.3,(x,z)=>inDrum(x,z,.2)||ring(x,z)); tiles(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PY+.14,SED,1.1,(x,z)=>!ring(x,z));
    rail([[PX0+.3,PZ1-.3],[PX1-.3,PZ1-.3],[PX1-.3,PZ0+.3],[PX0+.3,PZ0+.3],[PX0+.3,PZ1-.3]],PY+.1);
    { const B=[],T=[]; [[13,15.6,13,15.6],[13,15.6,-15.6,-13],[-15.6,-13,13,15.6]].forEach(([a,b,c,d])=>{ bb(T,a,b,PY+.1,PY+.9,c,d,shade([186,130,82],.1)); H.bush(B,(a+b)/2,PY+.9,(c+d)/2,(b-a)*.8,.7,(d-c)*.8,14); }); mesh(T); add(H.merge(B),m.leaf); }
    H.unit(-14.6,PY+.1,-14.6,2.6,1.3,2.6,2); }
  pdoor(flip(face('x',PX0)),-4,[60,66,70]); pdoor(flip(face('z',PZ0)),6,[60,66,70]);
}
// the drum: lobby, glazed storeys with slab edges and fins, roof deck, open fin crown. floors: storeys built; glassTo: storeys glazed
function drum(H,K,{floors=NFL+1,glassTo=NFL+1,skip=null,crown=1,team=1,roof=1,coreTo=null}={}){ const {m,add,cy,bb,mesh,shade,pick,at,GEO,PI,bg}=H, {rbox,drumGlass,fin,tiles,L,Q}=K;
  const top=yOf(floors), ct=coreTo??top; add(cy(R0-.15,R0-.15,ct-LY,NS),m.black,C0,(ct+LY)/2,C0); if(ct<top){ const a=Math.acos(-.25); add(new H.THREE.CylinderGeometry(R0-.15,R0-.15,top-ct,NS,1,false,DT+a,2*PI-2*a),m.black,C0,(top+ct)/2,C0); }
  add(cy(R0+.35,R0+.35,.35,NS),m.slab,C0,LY+.18,C0);
  drumGlass(1,Math.min(glassTo,floors),{skip:skip?(t,f)=>skip(t,f):null,warm:.08});
  if(floors>=NFL+1&&roof){ add(cy(R0+.3,R0+.3,.5,NS),m.slab,C0,DE+.05,C0); const E=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI; K.rbox(E,R0,t,2*PI/NS,DE-.25,DE+1.1,0,.3,shade(pick(WHITE),.05),.985); } mesh(E);
    tiles(C0-R0+1,C0+R0-1,C0-R0+1,C0+R0-1,DE+.3,[[132,132,128],[122,122,118],[140,140,134]],1.3,(x,z)=>!inDrum(x,z,-1.2));
    H.unit(C0-3,DE+.4,C0-4,3.2,1.5,3.6,2); H.unit(C0+3,DE+.4,C0-5,2.6,1.3,2.6,1); H.unit(C0-5.5,DE+.4,C0+2,2.4,1.2,3,2);
    // window-cleaning gantry rail round the roof
    const G=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; rbox(G,R0-1.2,t,2*PI/24,DE+1.5,DE+1.7,0,.2,[196,200,202],1); if(i%3===0){ const [x,z]=P(R0-1.1,t); G.push([bg([x,DE+.3,z],[x,DE+1.6,z],.06,.06,4),[150,156,160]]); } } mesh(G);
    if(team){ const T=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI; rbox(T,R0,t,2*PI/NS,DE-1.65,DE-1.2,.1,.4,[255,255,255],.9); } add(H.merge(T.map(e=>e[0])),m.team); } }
  // crown: the fins run on past the roof, tied by two white rings
  if(crown&&floors>=NFL+1){ const C=[], hg=t=>DE+2.6+7.4*(1-Math.cos(t-DT))/2; for(let i=0;i<NS;i+=2){ const t=i/NS*2*PI; fin(C,t,DE,hg(t),.05,1.2); }
    for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI, a=i/NS*2*PI, b=(i+1)/NS*2*PI; rbox(C,R0,t,2*PI/NS,DE+1.6,DE+1.95,.3,1.0,shade(WHITE[0],.03),1.0); const y=Math.min(hg(a),hg(b))-.05; rbox(C,R0,t,2*PI/NS,y-.4,y,.2,1.15,shade(WHITE[2],.03),1.0); }
    // glass screen inside the taller back half of the crown, hiding the plant
    const G=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI, y=Math.min(hg(i/NS*2*PI),hg((i+1)/NS*2*PI))-.5; if(y<DE+4) continue; rbox(G,R0-.2,t,2*PI/NS,DE+2,y,0,.08,shade(pick(H.GLASS),.3),.94); } mesh(C); if(G.length) mesh(G,m.pane); }
}
// lift core: board-marked concrete panels, slot windows, plant room, team band, mast
function core(H,K,{top=KY,clad=1,finished=1}={}){ const {m,face,bx,bb,mesh,add,bg,glaze,trim,THREE,shade,pick}=H, {grid,L}=K;
  bx(KX0,KX1,0,top,KZ0,KZ1,m.black);
  [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b],k)=>{ const c=(a+b)/2, slot=[[c-.5,c+.5,PY+1,top-4]]; grid(F,a,b,0,top,{pw:2.33,ph:1.5,cols:CONC,holes:clad?slot:[],d1:.12}); if(clad) glaze(F,c-.5,c+.5,PY+1,top-4,1,Math.round((top-4-PY-1)/1.9),{warm:.3,fr:0}); });
  if(finished){ const F=face('x',KX1),G=face('z',KZ1); trim(F,KZ0,KZ1,top-1.3,.35); trim(G,KX0,KX1,top-1.3,.35); bx(KX0-.2,KX1+.2,top,top+.6,KZ0-.2,KZ1+.2,m.slab);
    const S=[]; for(let i=0;i<5;i++) bb(S,KX0+.6+i*1.2,KX0+1.5+i*1.2,top+.6,top+2.4,KZ0+.8,KZ0+1.6,shade([150,156,158],.1)); mesh(S); H.unit(KX1-2,top+.6,KZ1-2,2.2,1.1,2.2,1);
    const M=[]; M.push([bg([KX0+1.4,top+.6,KZ1-1.4],[KX0+1.4,top+6.5,KZ1-1.4],.16,.08,6),WHITE[0]]); [3,5].forEach(h=>M.push([bg([KX0+.9,top+h,KZ1-1.4],[KX0+1.9,top+h,KZ1-1.4],.05,.05,4),WHITE[2]])); mesh(M); add(new THREE.SphereGeometry(.25,8,6),m.amber,KX0+1.4,top+6.6,KZ1-1.4); }
}

// ---------- construction and ruin parts ----------
// a round floor slab in segments: concrete edge ring and inner pieces, with an optional ragged test
function ringSlab(H,K,y,{r=R0-.1,cols=CONC,skip=null,edge=WHITE}={}){ const {mesh,shade,pick,at,GEO,PI}=H, A=[], n=NS; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; if(skip&&skip(t,y)) continue; K.rbox(A,0,t,2*PI/n,y-.3,y,r*.55,r,shade(pick(cols),.08),1); K.rbox(A,0,t,2*PI/n,y-.35,y+.02,r-.2,r+.15,shade(pick(edge),.05),1); }
  for(let i=0;i<10;i++){ const t=(i+.5)/10*2*PI; if(skip&&skip(t,y)) continue; K.rbox(A,0,t,2*PI/10,y-.3,y,.5,r*.56,shade(pick(cols),.08),1.06); } mesh(A); }
// perimeter columns of the drum between two levels
function ringCols(H,K,y0,y1,{n=24,cols=PRIM,skip=null,r=R0-.6}={}){ const {mesh,shade,pick,at,GEO,PI}=H, A=[]; for(let i=0;i<n;i++){ const t=i/n*2*PI; if(skip&&skip(t)) continue; const [x,z]=P(r,t); A.push([at(GEO(.45,y1-y0,.45),x,(y0+y1)/2,z,0,t,0),shade(pick(cols),.1)]); } mesh(A); }
function frameBox(H,x0,x1,z0,z1,y0,y1,floors,{step=4.6,upto=floors,decks=upto,cols=PRIM,skip=null}={}){ const {bb,mesh,shade,pick}=H, F=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step)),e=(y1-y0)/floors,top=y0+e*upto,c=()=>shade(pick(cols),.15);
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz; if((i%nx&&j%nz&&(i+j)%2)||(skip&&skip(x,z))) continue; bb(F,x-.22,x+.22,y0,top,z-.22,z+.22,c()); }
  for(let f=1;f<=upto;f++){ const y=y0+f*e; [z0,z1].forEach(z=>bb(F,x0,x1,y-.45,y,z-.18,z+.18,c())); [x0,x1].forEach(x=>bb(F,x-.18,x+.18,y-.45,y,z0,z1,c())); for(let i=1;i<nx;i++){ const x=x0+(x1-x0)*i/nx; bb(F,x-.14,x+.14,y-.4,y-.05,z0,z1,c()); }
    if(f<=decks){ const D=[]; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c2=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz; if(skip&&skip((a+b)/2,(c2+d)/2)) continue; bb(D,a+.2,b,y-.05,y+.15,c2+.2,d,shade([176,174,168],.08)); } mesh(D); } }
  mesh(F,H.m.beam); }
function crane(H,X,Z,top,front,back,hx,hy,load){ const {bb,bg,mesh,add,cy,m}=H, C=[],Yq=[222,160,38]; H.lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[X-back,top+1,Z],[X+front,top+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
  bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,top-.8,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
  [[X+front-2,top+1.6],[X-back+.6,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
  C.push([bg([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
const crates=(H,A,x,z,n=2)=>{ for(let i=0;i<n;i++){ H.bb(A,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(A,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade([176,140,92],.15)); H.bb(A,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const slabs=H=>{ const {bx,add,cy,m}=H; bx(PX0,PX1,0,.45,PZ0,PZ1,m.slab); add(cy(R0+.4,R0+.4,.45,NS),m.slab,C0,.225,C0); };
// burnt glazed storeys of the drum up to height hf(t): charred fins and slab edges, black voids
function drumBurnt(H,K,hf){ const {mesh,shade,pick,PI,at,GEO,add,cy,m}=H, A=[]; for(let f=1;f<=NFL;f++){ const y=yOf(f); ringSlab(H,K,y,{cols:SOOT,edge:[[110,106,100],[88,84,80],[124,118,110]],skip:(t,yy)=>yy>hf(t)-.3||(H.R()<.1&&f>2)}); }
  ringCols(H,K,.2,LY,{n:24,cols:SOOT}); for(let f=1;f<NFL;f++){ const y=yOf(f); ringCols(H,K,y,y+FL,{n:24,cols:SOOT,skip:t=>y+FL>hf(t)-.2||H.R()<.2}); }
  for(let i=0;i<NS;i+=2){ const t=i/NS*2*PI, h=hf(t); if(H.R()>.4) K.fin(A,t,LY,Math.max(LY+1,h-1-H.R()*7),.05,.9,shade(pick(SOOT),.2)); } mesh(A);
  const hm=Math.min(...Array.from({length:12},(_,i)=>hf(i/12*2*PI))); add(cy(R0-2.2,R0-2.2,hm-3,24),m.dark,C0,(hm-3)/2,C0); }

registerBuilding({ id:'office-drum', name:'Drum Office', role:'Round glass office drum on a square granite base · 3 × 3 tiles', dist:126, ty:19, seed:311,

build(H){
  const K=kit(H); podium(H,K); core(H,K); drum(H,K); K.flush();
},
// 1: rafts poured, the core's first lift in its formwork, first ring of drum columns, podium columns, panels on site
build1(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,bg,YEL}=H, K=kit(H), A=[];
  slabs(H);
  bx(KX0,KX1,.45,5.4,KZ0,KZ1,m.slab); { const F=[]; [[KX0-.3,KX1+.3,KZ0-.3,KZ0+.1],[KX0-.3,KX1+.3,KZ1-.1,KZ1+.3],[KX0-.3,KX0+.1,KZ0,KZ1],[KX1-.1,KX1+.3,KZ0,KZ1]].forEach(q=>{ const lx=q[1]-q[0]>q[3]-q[2],n=Math.round(Math.max(q[1]-q[0],q[3]-q[2])/1.2); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n-.02; lx?bb(F,q[0]+(q[1]-q[0])*t0,q[0]+(q[1]-q[0])*t1,5.4,6.8,q[2],q[3],shade([196,150,92],.15)):bb(F,q[0],q[1],5.4,6.8,q[2]+(q[3]-q[2])*t0,q[2]+(q[3]-q[2])*t1,shade([196,150,92],.15)); } }); bb(F,KX0-.5,KX1+.5,6.8,7.0,KZ0-.5,KZ1+.5,YEL); mesh(F); }
  frameBox(H,PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.45,PY,2,{upto:1,decks:1,step:4.8});
  crates(H,A,-6,13,1); crates(H,A,13.5,-6,2); for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(A,-14+i*1.8,-12.4+i*1.8,0,1.2,13+j*1.8,14.6+j*1.8,shade(pick(GRAN),.1)); { for(let i=0;i<6;i++) bb(A,12+i*.05,17,(i>>1)*.42,(i>>1)*.42+.4,-14+(i%2)*.7,-13.55+(i%2)*.7,shade(pick(PRIM),.2)); }
  [[PX0,PZ1+.4],[PX1+.4,PZ0],[C0+R0*.75,C0+R0*.75]].forEach(([x,z])=>bb(A,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); mesh(A);
  siteboard(15.6,-11,0); K.flush();
},
// 2: the core cast to height in its climbing form, the drum's floors stacked to the eighth, the podium framed, a tower crane
build2(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), A=[];
  slabs(H);
  core(H,K,{top:KY-3.4,clad:0,finished:0}); { const F=[],t=KY-3.4,Yq=[222,160,38]; bb(F,KX0-.7,KX1+.7,t,t+.3,KZ0-.7,KZ1+.7,Yq); for(let x=KX0-.6;x<=KX1+.6;x+=1.4) [KZ0-.6,KZ1+.6].forEach(z=>bb(F,x-.05,x+.05,t,t+1.2,z-.05,z+.05,Yq)); [KZ0-.6,KZ1+.6].forEach(z=>bb(F,KX0-.7,KX1+.7,t+1.1,t+1.2,z-.05,z+.05,Yq)); mesh(F); }
  const fTop=5; ringCols(H,K,LY,yOf(fTop),{n:24}); for(let f=1;f<=fTop;f++) ringSlab(H,K,yOf(f),{edge:CONC}); ringCols(H,K,yOf(fTop),yOf(fTop)+2.2,{n:24,skip:t=>Math.cos(t-DT)>.3});
  frameBox(H,PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.45,PY,2,{step:4.8}); scaffold(face('z',PZ1),PX0+.3,PX1-.3,PY-1.2,.5);
  podium(H,K,{roof:0,clad:[2,3],team:0});
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+3,yOf(fTop)+2,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); });
  crates(H,A,13.8,-7,2); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// 3: glass hung to the seventh floor and on the shaded side to the top, the street side's last storeys open, no crown yet
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,PI}=H, K=kit(H), A=[];
  podium(H,K,{clad:[0,2,3]}); core(H,K);
  drum(H,K,{skip:(t,f)=>f>=5&&Math.cos(t-DT)>-.25,crown:0,roof:0,coreTo:yOf(5)});
  for(let f=5;f<=NFL;f++) ringSlab(H,K,yOf(f+1),{skip:t=>Math.cos(t-DT)<=-.25,edge:CONC}); ringCols(H,K,yOf(5),yOf(NFL+1),{n:24,skip:t=>Math.cos(t-DT)<=-.25}); bx(C0-R0+.6,C0+R0-.6,yOf(NFL+1)-.3,yOf(NFL+1),C0-2,C0+2,m.slab);
  { const C=[]; for(let i=0;i<NS;i+=2){ const t=i/NS*2*PI; if(Math.cos(t-DT)<-.4) K.fin(C,t,DE,DE+2.6+7.4*(1-Math.cos(t-DT))/2,.05,1.2,[168,84,52]); } mesh(C); }
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+4,yOf(NFL+1)+1.5,(C,hx,hy,Z)=>{ for(let i=0;i<5;i++) bb(C,hx-1.4,hx+1.4,hy-.4+i*.24,hy-.18+i*.24,Z-1.1,Z+1.1,shade(pick(H.GLASS),.2)); });
  crates(H,A,13.8,-7,1); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// destroyed 1: the drum burnt out, glass gone, its upper storeys collapsed on the street side; the core stands
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,trim,PI}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  drumBurnt(H,K,t=>DE-14-10*Math.cos(t-DT)+Math.sin(t*5)*1.5);
  bx(KX0+.3,KX1-.3,0,KY-14,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>KY-11-Math.abs(s-(a+b)/2)*1.2,{w:1.4,cols:[[150,146,140],[120,116,110],[96,92,88]]})); trim(face('x',KX1),KZ0+.6,KZ1-1.6,KY-17,.3);
  const pf=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]]; bx(PX0+.5,PX1-.5,0,1.4,PZ0+.5,PZ1-.5,m.dark);
  pf.forEach(([F,a,b])=>broken(F,a,b,s=>PY-2-Math.abs(Math.sin(s*.35))*4,{w:1.4,cols:[[90,90,92],[72,72,76],[60,60,62]]}));
  rubble(C0-R0,C0+R0+2,C0-R0,C0+R0+2,4,180,{ember:.1}); rubble(PX0,PX1,PZ0,PZ1,3,150,{ember:.06}); K.flush();
},
// destroyed 2: a low ring of stacked slabs, the core's stump, rubble
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  [7.6,7.92].forEach((y,f)=>ringSlab(H,K,y,{cols:SOOT,edge:[[96,92,88],[80,76,72]],skip:t=>H.R()<.25||Math.cos(t-DT)>.6-f*.5}));
  ringCols(H,K,.2,7.4,{n:24,cols:SOOT,skip:t=>H.R()<.4||Math.cos(t-DT)>.6});
  bx(KX0+.3,KX1-.3,0,6,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>9-Math.abs(s-(a+b)/2)*.8,{w:1.4,cols:[[150,146,140],[120,116,110],[96,92,88]]}));
  [[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>2.5+Math.max(0,Math.sin(s*.45))*3,{w:1.4,cols:[[90,90,92],[72,72,76],[60,60,62]]}));
  rubble(C0-R0,C0+R0,C0-R0,C0+R0,5,260); rubble(PX0,PX1,PZ0,PZ1,4,230); K.flush();
},
}); }
