// French radio house (fr-office-drum), 3 × 3 tiles: the same plan as `office-drum`. Kept: one round tower breaking out of the corner of a square
// two-storey base, the terrace round its foot, the tall open crown of fins at the back, the lift core standing up behind the roof, doors on both streets.
// French: a round broadcasting house of the early 1960s. The whole drum wears close aluminium ribs over white floor bands and bronze glass, the crown
// is tied by white rings, the core is a ribbed white slab with a slim lattice mast, the base is travertine with long ribbon windows, RADIO in
// standing letters on its street edge.
{
// ---------- shared by every state (metres) ----------
const C0=.4, R0=13.0, NS=56;                                    // drum centre (x=z=C0), radius, facade segments
const PX0=-17, PX1=17, PZ0=-17, PZ1=17, PY=9.4;                 // square stone base, two tall storeys
const LY=PY, FL=3.9, NFL=7, DE=LY+NFL*FL, CRN=DE+6.2;           // drum: first floor on the base, storey, floors, roof, crown
const KX0=-8.8, KX1=-2.8, KZ0=-8.8, KZ1=-2.8, KY=DE+8.8, MT=57.6;       // lift core inside the back of the drum; tip of the mast
const DT=Math.PI/4;                                             // direction of the street corner (+x,+z)
const GRAN=[[220,210,188],[211,200,177],[228,219,199],[203,191,167],[216,206,184]];             // travertine of the base
const PINK=[[232,230,222],[223,221,213],[239,237,230],[215,212,204]], PLIN=[[120,112,100],[110,102,91],[130,122,110]];   // white floor bands, darker plinth
const RED=[122,96,70], RAIL=[206,210,210], ALU=[[204,209,210],[190,196,198],[214,218,218]];      // bronze, rails, aluminium ribs
const WHITE=[[236,230,224],[226,220,214],[243,238,232],[219,212,206]];
const CONC=[[212,204,186],[202,193,175],[219,212,195]], FORM=[[178,176,170],[168,166,160],[188,186,180]], DK=[44,48,52], LT=[255,226,160], MULL=[[86,74,60],[76,66,54]];
const SED=[[92,120,62],[104,132,70],[82,108,56]], PAV=[[164,162,156],[154,152,146],[172,170,164]];
const SOOT=[[62,60,58],[50,48,46],[74,70,66],[42,40,38]], PRIM=[[168,84,52],[154,74,46],[180,94,60]];
let flip=null; const RC=H=>{ const C=FR(H); flip=C.flip; return C; };   // C = shared French parts; flip = the wall facing the other way
const P=(r,t)=>[C0+Math.sin(t)*r,C0+Math.cos(t)*r];
const inPod=(x,z,o=0)=>x>PX0-o&&x<PX1+o&&z>PZ0-o&&z<PZ1+o, inDrum=(x,z,o=0)=>Math.hypot(x-C0,z-C0)<R0+o;
const yOf=f=>f<=1?LY:LY+(f-1)*FL;                                // floor level of storey f (1 = first drum floor, on the base)

function kit(H){
  const C=RC(H);
  const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,R,THREE,glaze,PI}=H; H.GLASS.splice(0,H.GLASS.length,[110,124,116],[132,146,134],[88,100,96],[150,160,146],[74,86,84]);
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
  const drumGlass=(f0,f1,{t0=0,t1=2*PI,warm=.1,skip=null}={})=>{ const B=[],G=[],E=[],Fi=[],n=Math.round(NS*(t1-t0)/(2*PI)),dt=(t1-t0)/n;
    for(let f=f0;f<f1;f++){ const y0=yOf(f),y1=yOf(f+1),gy0=y0+1.25,gy1=y1-.55; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt; if(skip&&skip(t,f)) continue; rbox(B,R0,t,dt,y0,y1,-.15,0,[14,16,18]);
        for(let j=0;j<2;j++) rbox(G,R0,t,dt,gy0+(gy1-gy0)*[0,.62][j]+.05,gy0+(gy1-gy0)*[.62,1][j]-.05,0,.06,shade(pick(R()<warm?H.WARM:H.GLASS),.35),.93);
        // render below and above the ribbon: two lapped courses with staggered joints, a thin sill and a thin hood
        rbox(E,R0,t,dt,y0+.02,y0+.62,.02,.26,shade(pick(PINK),.05),.985); rbox(E,R0,t+dt/2,dt,y0+.64,gy0-.12,.02,.28,shade(pick(PINK),.05),.985); rbox(E,R0,t,dt,gy1+.02,y1-.0,.02,.24,shade(pick(PINK),.05),.985); rbox(E,R0,t,dt,gy0-.13,gy0,.05,.52,shade(WHITE[0],.05),1); rbox(E,R0,t,dt,gy1-.02,gy1+.12,.05,.44,shade(WHITE[1],.05),1);
        { const [x,z]=P(R0+.42,t0+i*dt); for(let j=0;j<2;j++) Fi.push([at(GEO(.2,(y1-y0)/2-.03,.6),x,y0+(y1-y0)*(j+.5)/2,z,0,t0+i*dt,0),shade(pick(ALU),.06)]); } } }
    mesh(B); mesh(G,m.pane); if(E.length) mesh(E); if(Fi.length) mesh(Fi); };
  // thin upright on the ring
  const fin=(A,t,y0,y1,d0=.05,d1=1.2,q=WHITE[0])=>{ const [x,z]=P(R0+(d0+d1)/2,t); A.push([at(GEO(.18,y1-y0,d1-d0),x,(y0+y1)/2,z,0,t,0),shade(q,.04)]); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  const rail=(pts,y,q=RAIL)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),q]); } } };
  // tiled flat surface, optionally skipping a test
  const tiles=(x0,x1,z0,z1,y,cols,t=1.3,skip=null,mt=m.any)=>{ const C=[]; for(let x=x0;x<x1-.05;x+=t) for(let z=z0;z<z1-.05;z+=t){ const cx=Math.min(x1,x+t),cz=Math.min(z1,z+t); if(skip&&skip((x+cx)/2,(z+cz)/2)) continue; bb(C,x+.03,cx-.03,y,y+.1,z+.03,cz-.03,shade(pick(cols),.08)); } if(C.length) mesh(C,mt); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(W.length) mesh(W.splice(0)); };
  return {C,rbox,grid,curtain,drumGlass,fin,lampAt,rail,tiles,flush,L,Q,W};
}

// ---------- masses ----------
// podium: dark granite, a glazed ground storey behind granite piers, punched windows above, roof terrace round the drum
function podium(H,K,{roof=1,sign=1,clad=[0,1,2,3],team=1}={}){ const {m,face,bx,bb,mesh,shade,pick,trim,pdoor,add,cy}=H, {C,grid,curtain,lampAt,rail,tiles,L,Q}=K;
  bx(PX0,PX1,0,PY,PZ0,PZ1,m.black);
  const faces=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]];
  faces.forEach(([F,a,b],k)=>{ if(!clad.includes(k)){ grid(F,a,b,0,PY,{pw:2.3,ph:1.5,cols:CONC,d1:.1}); return; }
    // plain render, two unbroken ribbon windows round the corner, a glass stair bay with the door in the middle of the street fronts
    const mid=(a+b)/2, holes=[], door=k<2, dw=2.6, U=[[1.7,4.1],[5.9,8.1]], spans=door?[[a+.7,mid-dw-1.3],[mid+dw+1.3,b-.7]]:[[a+.7,b-.7]];
    U.forEach(([c,d],r)=>spans.forEach(([p,q])=>{ holes.push([p,q,c,d]); curtain(F,p,q,c,d,{pw:1.5,ny:2,warm:r?.08:.2,cap:.08}); F.bb(L,p-.2,q+.2,c-.16,c,0,.5,shade(WHITE[0],.04)); F.bb(L,p-.2,q+.2,d,d+.14,0,.44,shade(WHITE[1],.04)); }));
    if(door){ holes.push([mid-dw,mid+dw,.1,PY-.9]); curtain(F,mid-dw,mid+dw,.1,PY-.9,{pw:1.3,ny:5,warm:.4,cap:.1}); for(let i=0;i<=4;i++) F.bb(L,mid-dw+i*dw/2-.09,mid-dw+i*dw/2+.09,.1,PY-.9,.15,.4,shade(RED,.08)); [3.4,6.2].forEach(y=>F.bb(L,mid-dw,mid+dw,y-.1,y+.1,.15,.42,shade(RED,.08))); }
    C.wall(F,a,b,.9,PY,'rose',{cols:GRAN,tw:1.9,th:1.15,holes}); C.wall(F,a,b,.02,.9,'rose',{cols:PLIN,tw:1.6,th:.9,holes});
    for(let s=a-.2;s<b;s+=2) F.bb(L,s+.01,Math.min(b+.2,s+2)-.01,PY-.32,PY+.2,0,.5,shade(WHITE[1],.05));
    if(door){ // flat round-ended canopy on two posts, steps, lamps
      const V=[]; for(let i=0;i<7;i++){ const o=[0,.5,.95,1.2,.95,.5,0][i]; F.bb(V,mid-3.6+i*1.03,mid-3.6+(i+1)*1.03-.02,3.42,3.72,0,1.35+o*.75,shade(WHITE[0],.05)); F.bb(V,mid-3.6+i*1.03,mid-3.6+(i+1)*1.03-.02,3.4,3.66,1.35+o*.75,1.42+o*.75,shade(RED,.06)); } [-2.4,2.4].forEach(o=>F.bb(V,mid+o-.1,mid+o+.1,0,3.42,1.25,1.45,RAIL)); F.bb(V,mid-3,mid+3,0,.14,0,2.2,[176,174,168]); mesh(V); C.doors(F,mid,2.2,2.6,{q:RED,fr:WHITE[0]}); lampAt(F,mid-3.4,2.9); lampAt(F,mid+3.4,2.9); }
    if(team&&k<2) trim(F,a+.4,b-.4,PY-.72,.36); });
  // base roof: a terrace round the drum's foot: pavers, a sedum ring, planters, rail
  bx(PX0,PX1,PY,PY+.1,PZ0,PZ1,m.black);
  if(roof){ const ring=(x,z)=>{ const d=Math.hypot(x-C0,z-C0); return d>R0+1.4&&d<R0+3.2; };
    tiles(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PY+.1,PAV,1.3,(x,z)=>inDrum(x,z,.2)||ring(x,z)); tiles(PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,PY+.14,SED,1.1,(x,z)=>!ring(x,z));
    rail([[PX0+.3,PZ1-.3],[PX1-.3,PZ1-.3],[PX1-.3,PZ0+.3],[PX0+.3,PZ0+.3],[PX0+.3,PZ1-.3]],PY+.1);
    { const B=[],T=[]; [[13,15.6,13,15.6],[13,15.6,-15.6,-13],[-15.6,-13,13,15.6]].forEach(([a,b,c,d])=>{ bb(T,a,b,PY+.1,PY+.9,c,d,shade(WHITE[1],.08)); H.bush(B,(a+b)/2,PY+.9,(c+d)/2,(b-a)*.8,.7,(d-c)*.8,14); }); mesh(T); add(H.merge(B),m.leaf); }
    H.unit(-14.6,PY+.1,-14.6,2.6,1.3,2.6,2); if(sign) C.roofsign(face('x',PX1),0,PY+.1,'RADIO',{size:2.7,back:.35,foot:.25,q:[150,40,44]}); }
  pdoor(flip(face('x',PX0)),-4,[60,66,70]); pdoor(flip(face('z',PZ0)),6,[60,66,70]);
}
// the drum: lobby, glazed storeys with slab edges and fins, roof deck, open fin crown. floors: storeys built; glassTo: storeys glazed
function drum(H,K,{floors=NFL+1,glassTo=NFL+1,skip=null,crown=1,team=1,roof=1,coreTo=null}={}){ const {m,add,cy,bb,mesh,shade,pick,at,GEO,PI,bg}=H, {rbox,drumGlass,fin,tiles,L,Q}=K;
  const top=yOf(floors), ct=coreTo??top; add(cy(R0-.15,R0-.15,ct-LY,NS),m.black,C0,(ct+LY)/2,C0); if(ct<top){ const a=Math.acos(-.25); add(new H.THREE.CylinderGeometry(R0-.15,R0-.15,top-ct,NS,1,false,DT+a,2*PI-2*a),m.black,C0,(top+ct)/2,C0); }
  add(cy(R0+.35,R0+.35,.35,NS),m.slab,C0,LY+.18,C0);
  drumGlass(1,Math.min(glassTo,floors),{skip:skip?(t,f)=>skip(t,f):null,warm:.08});
  if(floors>=NFL+1&&roof){ add(cy(R0+.3,R0+.3,.5,NS),m.slab,C0,DE+.05,C0); const E=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI; K.rbox(E,R0,t,2*PI/NS,DE-.02,DE+1.1,-.2,.26,shade(pick(PINK),.05),.985); K.rbox(E,R0,t,2*PI/NS,DE+1.1,DE+1.3,-.3,.5,shade(WHITE[0],.05),1); } mesh(E);
    tiles(C0-R0+1,C0+R0-1,C0-R0+1,C0+R0-1,DE+.3,[[132,132,128],[122,122,118],[140,140,134]],1.3,(x,z)=>!inDrum(x,z,-1.2));
    H.unit(C0-3,DE+.4,C0-4,3.2,1.5,3.6,2); H.unit(C0+3,DE+.4,C0-5,2.6,1.3,2.6,1); H.unit(C0-5.5,DE+.4,C0+2,2.4,1.2,3,2);
    if(team){ const T=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI; rbox(T,R0,t,2*PI/NS,DE-.42,DE-.04,.2,.44,[255,255,255],.92); } add(H.merge(T.map(e=>e[0])),m.team); } }
  // crown: every other rib runs on past the roof, low over the street, tall at the back, tied by three white rings, bronze glass behind the tall part
  if(crown&&floors>=NFL+1){ const C=[],G=[], hg=t=>DE+3+6.8*(1-Math.cos(t-DT))/2; for(let i=0;i<NS;i++){ const a=i/NS*2*PI,b=(i+1)/NS*2*PI,t=(a+b)/2; fin(C,a,DE+1.2,hg(a),.1,.75,pick(ALU)); rbox(C,R0,t,2*PI/NS,DE+2.0,DE+2.35,.1,.85,shade(WHITE[0],.03),1); const y=Math.min(hg(a),hg(b)); rbox(C,R0,t,2*PI/NS,y-.5,y,-.1,1.0,shade(WHITE[2],.03),1); const v=DE+2.35+(y-DE-2.35)*.52; if(y>DE+6) rbox(C,R0,t,2*PI/NS,v-.14,v+.14,.0,.8,shade(WHITE[1],.03),1); if(y>DE+4.5) [[DE+2.4,v-.1],[v+.1,y-.5]].forEach(([p,q])=>rbox(G,R0-.1,t,2*PI/NS,p,q,0,.09,shade(pick(H.GLASS),.3),.96)); } mesh(C); if(G.length) mesh(G,m.pane); }
}
// lift core: white slab with stone ribs and glazed slots, plant room, the slim lattice mast
function core(H,K,{top=KY,clad=1,finished=1,sign=1}={}){ const {m,face,bx,bb,mesh,add,bg,glaze,trim,THREE,shade,pick,at,cy,PI}=H, {C,grid,L}=K;
  bx(KX0,KX1,0,top,KZ0,KZ1,m.black);
  [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b],k)=>{ const c=(a+b)/2; if(!clad) return grid(F,a,b,0,top,{pw:2.33,ph:1.5,cols:FORM,d1:.12});
    C.wall(F,a,b,DE,top,'rose',{cols:GRAN,tw:1.5,th:1.15}); const R4=[]; [-2.85,-1.75,-.6,.6,1.75,2.85].forEach(o=>{ for(let y=DE;y<top-.1;y+=2.2) F.bb(R4,c+o-.14,c+o+.14,y+.02,Math.min(top,y+2.18),.1,.62,shade(pick(WHITE),.05)); }); mesh(R4); glaze(F,c-.42,c+.42,DE+1,top-1.6,1,5,{warm:.4,fr:0,d:.2}); });
  if(finished){ const F=face('x',KX1),G=face('z',KZ1); trim(F,KZ0,KZ1,top-1.1,.35); trim(G,KX0,KX1,top-1.1,.35); const S=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const w=(KX1-KX0+1.4)/4; bb(S,KX0-.7+i*w+.01,KX0-.7+(i+1)*w-.01,top,top+.34,KZ0-.7+j*w+.01,KZ0-.7+(j+1)*w-.01,shade(pick(WHITE),.05)); } mesh(S);
    K.rail([[KX0-.4,KZ1+.4],[KX1+.4,KZ1+.4],[KX1+.4,KZ0-.4],[KX0-.4,KZ0-.4],[KX0-.4,KZ1+.4]],top+.34); if(sign) mast(H,K,top); }
}
// slim square lattice mast in white and orange, three rings of aerials, a lamp at the tip
function mast(H,K,y0){ const {mesh,bg,bb,add,face,THREE,m,shade}=H,{C}=K,x=(KX0+KX1)/2,z=(KZ0+KZ1)/2,M=[],n=9,h=MT-1.6-y0,w=t=>.95*(1-t)+.16; for(let j=0;j<n;j++){ const a=j/n,b=(j+1)/n,q=shade(j%3===1?[206,112,56]:WHITE[2],.05),p=(sx,sz,t)=>[x+sx*w(t),y0+t*h,z+sz*w(t)],K4=[[-1,-1],[1,-1],[1,1],[-1,1]]; K4.forEach(([u,v],i)=>{ const [s,t]=K4[(i+1)%4]; M.push([bg(p(u,v,a),p(u,v,b),.1,.1,4),q],[bg(p(u,v,a),p(s,t,b),.055,.055,4),q],[bg(p(u,v,b),p(s,t,b),.06,.06,4),q]); }); } M.push([bg([x,y0+h-.3,z],[x,MT-.2,z],.09,.05,5),WHITE[2]]); mesh(M); add(new THREE.SphereGeometry(.26,8,6),m.amber,x,MT-.1,z);
  { const A=[]; [.45,.65,.85].forEach((t,k)=>{ for(let i=0;i<8;i++){ const a=i*Math.PI/4,r=w(t)+.8-k*.12,y=y0+h*t; A.push([bg([x,y,z],[x+Math.cos(a)*r,y+.1,z+Math.sin(a)*r],.05,.05,4),RAIL],[bg([x+Math.cos(a)*r,y-.55,z+Math.sin(a)*r],[x+Math.cos(a)*r,y+.65,z+Math.sin(a)*r],.05,.05,4),RAIL]); } }); mesh(A); } }

// ---------- construction and ruin parts ----------
// a round floor slab in segments: concrete edge ring and inner pieces, with an optional ragged test
function ringSlab(H,K,y,{r=R0-.1,cols=FORM,skip=null,edge=WHITE}={}){ const {mesh,shade,pick,at,GEO,PI}=H, A=[], n=NS; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; if(skip&&skip(t,y)) continue; K.rbox(A,0,t,2*PI/n,y-.3,y,r*.55,r,shade(pick(cols),.08),1); K.rbox(A,0,t,2*PI/n,y-.35,y+.02,r-.2,r+.15,shade(pick(edge),.05),1); }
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

registerBuilding({ id:'fr-office-drum', name:'Radio House', role:'Round office drum with ribbon windows and an open crown on a square base · 3 × 3 tiles', dist:126, ty:19, seed:311,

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
  const fTop=5; ringCols(H,K,LY,yOf(fTop),{n:24}); for(let f=1;f<=fTop;f++) ringSlab(H,K,yOf(f),{edge:FORM}); ringCols(H,K,yOf(fTop),yOf(fTop)+2.2,{n:24,skip:t=>Math.cos(t-DT)>.3});
  frameBox(H,PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.45,PY,2,{step:4.8}); scaffold(face('z',PZ1),PX0+.3,PX1-.3,PY-1.2,.5);
  podium(H,K,{roof:0,clad:[2,3],team:0});
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+3,yOf(fTop)+2,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); });
  crates(H,A,13.8,-7,2); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// 3: glass hung to the seventh floor and on the shaded side to the top, the street side's last storeys open, no crown yet
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,PI}=H, K=kit(H), A=[];
  podium(H,K,{clad:[0,2,3],sign:0}); core(H,K,{sign:0});
  drum(H,K,{skip:(t,f)=>f>=5&&Math.cos(t-DT)>-.25,crown:0,roof:0,coreTo:yOf(5)});
  for(let f=5;f<=NFL;f++) ringSlab(H,K,yOf(f+1),{skip:t=>Math.cos(t-DT)<=-.25,edge:FORM}); ringCols(H,K,yOf(5),yOf(NFL+1),{n:24,skip:t=>Math.cos(t-DT)<=-.25}); bx(C0-R0+.6,C0+R0-.6,yOf(NFL+1)-.3,yOf(NFL+1),C0-2,C0+2,m.slab);
  { const C=[]; for(let i=0;i<NS;i++){ const t=i/NS*2*PI; if(Math.cos(t-DT)<-.35) K.fin(C,t,DE,DE+3+6.8*(1-Math.cos(t-DT))/2,.1,.7,[168,84,52]); } mesh(C); }
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+4,yOf(NFL+1)+1.5,(C,hx,hy,Z)=>{ for(let i=0;i<5;i++) bb(C,hx-1.4,hx+1.4,hy-.4+i*.24,hy-.18+i*.24,Z-1.1,Z+1.1,shade(pick(H.GLASS),.2)); });
  crates(H,A,13.8,-7,1); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// destroyed 1: the drum burnt out, glass gone, its upper storeys collapsed on the street side; the core stands
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,trim,PI}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  drumBurnt(H,K,t=>DE-14-10*Math.cos(t-DT)+Math.sin(t*5)*1.5);
  bx(KX0+.3,KX1-.3,0,KY-14,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>KY-11-Math.abs(s-(a+b)/2)*1.2,{w:1.4,cols:[[158,152,140],[126,120,110],[96,92,86]]})); trim(face('x',KX1),KZ0+.6,KZ1-1.6,KY-17,.3);
  const pf=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]]; bx(PX0+.5,PX1-.5,0,1.4,PZ0+.5,PZ1-.5,m.dark);
  pf.forEach(([F,a,b])=>broken(F,a,b,s=>PY-2-Math.abs(Math.sin(s*.35))*4,{w:1.4,cols:[[154,146,128],[122,114,100],[90,84,76]]}));
  // the mast has come down across the terrace, the letters off the roof edge beside it
  { const A=[],a=[-3,PY+4.5,2],b=[14.5,1.6,15.8],g=t=>a.map((v,i)=>v+(b[i]-v)*t); for(let i=0;i<9;i++){ const q=shade((i%3===1?[206,112,56]:WHITE[0]).map(v=>v*.7),.1),w=.9*(1-i/11); [[-1,0],[1,0],[0,1.4]].forEach(([u,v])=>{ const p=g(i/9),r=g((i+1)/9); A.push([H.bg([p[0]+u*w*.7,p[1]+v*w,p[2]-u*w*.7],[r[0]+u*w*.7,r[1]+v*w,r[2]-u*w*.7],.13,.13,4),q]); }); const p=g(i/9),r=g((i+1)/9); A.push([H.bg([p[0]-w*.7,p[1],p[2]+w*.7],[r[0]+w*.7,r[1],r[2]-w*.7],.08,.08,4),q]); } mesh(A); const T=[]; K.C.letters(T,face('z',PZ1+.2),6.5,2.6,'RA',2.4,[112,36,44],{d0:.1,d1:.4,weight:.24}); K.C.letters(T,face('z',PZ1+.2),10.4,1.9,'D',2.4,[112,36,44],{d0:.1,d1:.4,weight:.24}); mesh(T,m.sign); }
  rubble(C0-R0,C0+R0+2,C0-R0,C0+R0+2,4,180,{ember:.1}); rubble(PX0,PX1,PZ0,PZ1,3,150,{ember:.06}); K.flush();
},
// destroyed 2: a low ring of stacked slabs, the core's stump, rubble
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  [7.6,7.92].forEach((y,f)=>ringSlab(H,K,y,{cols:SOOT,edge:[[96,92,88],[80,76,72]],skip:t=>H.R()<.25||Math.cos(t-DT)>.6-f*.5}));
  ringCols(H,K,.2,7.4,{n:24,cols:SOOT,skip:t=>H.R()<.4||Math.cos(t-DT)>.6});
  bx(KX0+.3,KX1-.3,0,6,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>9-Math.abs(s-(a+b)/2)*.8,{w:1.4,cols:[[158,152,140],[126,120,110],[96,92,86]]}));
  [[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>2.5+Math.max(0,Math.sin(s*.45))*3,{w:1.4,cols:[[154,146,128],[122,114,100],[90,84,76]]}));
  rubble(C0-R0,C0+R0,C0-R0,C0+R0,5,260); rubble(PX0,PX1,PZ0,PZ1,4,230); K.flush();
},
}); }
