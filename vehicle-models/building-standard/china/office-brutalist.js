// Chinese bracket block office (cn-office-brutalist), 3 × 3 tiles: the same plan as `office-brutalist`. Kept: the office block that
// steps outward storey by storey over a dark glass lobby on raked piers, the four square stair towers at the corners, the back one on
// the sunlit side tallest, and the lantern in the middle of the roof. Chinese: the outward steps become the brackets under a great
// roof. Red beam ends carry every storey, warm washed-stone walls, a charcoal tiled eave round the top, hip roofs on the four towers and
// a hip-and-gable hall over the lantern, a gate frame at the door and the upright sign 办公楼 (office building).
{
// ---------- shared by every state (metres) ----------
const LOB=6.2, FH=4.4, NS=7;                     // lobby height, storey height, storeys
const W=i=>11.5+i*.95;                           // half width of storey i (1..NS): 12.45 .. 18.15
const lv=i=>LOB+(i-1)*FH;                        // floor level of storey i
const RF=lv(NS+1);                               // roof deck 37.0
const TC=13, TH=2.8;                             // corner towers: centre offset, half size
const TW=[[1,1,RF+6],[1,-1,RF+15],[-1,1,RF+5],[-1,-1,RF+7]];    // towers: sign x, sign z, top
const LI=10;                                     // lobby glass half width
const BC=[[206,184,150],[196,173,138],[217,196,163],[187,165,131],[202,179,144]];   // board-marked concrete
const FIN=[[226,212,186],[216,201,174],[234,221,197]];
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}, w=W(NS); return {
  main:{x0:-w,x1:w,z0:-w,z1:w,y:RF,h:1.6,run:1.7,over:.62,lift:1.1,flare:.08,kind:'skirt',...g},
  hall:{x0:-6.2,x1:6.2,z0:-6.2,z1:6.2,y:RF+5.2,h:4.2,over:1.2,lift:1,kind:'hipgable',ax:'z',band:0,brackets:1,...g},
  tw:TW.map(([sx,sz,t])=>({x0:sx*TC-TH,x1:sx*TC+TH,z0:sz*TC-TH,z1:sz*TC+TH,y:t,h:2.9,over:1.05,lift:.8,tw:.8,th:.85,kind:'hip',...g}))}; };
const WT=[226,224,218], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the four outward faces at offset w: [face, sign of its axis]
const SIDES=(H,w)=>{ const {face}=H; return [face('x',w),face('z',w),flip(face('x',-w)),flip(face('z',-w))]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const C=CN(H), RR=roofs(C);
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,R,J,BURNT,GLASS,WARM,CONC}=H;
  const conc={tw:2.3,th:1.5,cols:BC,mt:m.any};
  const L=[],Q=[],P=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // one office storey on one face: upturned concrete beam, deep-set glass between precast fins, lip
  const storey=(F,i,s0,s1,{burnt=0,top=null,glass=1}={})=>{ const y=lv(i),g0=y+1.4,g1=y+FH-.35,cols=burnt?BURNT:BC;
    const tm=top?Math.min(top(s0),top(s1),top((s0+s1)/2)):1e9; if(tm<y+1.2) return;
    skin(F,s0,s1,y,g0,{...conc,cols,th:1.4,top}); const lip=!burnt||tm>y+FH+1.4; if(lip) skin(F,s0,s1,g1,y+FH,{...conc,cols,th:.35});
    if(Math.min(g1,tm)-g0>.3) F.bx(s0,s1,g0,Math.min(g1,tm),-.45,-.25,burnt?m.rub:m.black);
    if(!burnt&&glass){ const n=Math.max(1,Math.round((s1-s0)/1.45)),e=(s1-s0)/n,gm=g0+(g1-g0)*.7; for(let k=0;k<n;k++){ F.bb(P,s0+k*e+.22,s0+(k+1)*e-.22,g0+.08,gm-.05,-.26,-.18,shade(pick(R()<.12?WARM:GLASS),.4)); F.bb(P,s0+k*e+.22,s0+(k+1)*e-.22,gm+.05,g1-.08,-.26,-.18,shade(pick(GLASS),.4)); } }
    const n=Math.round((s1-s0)/1.45),e=(s1-s0)/n; for(let k=0;k<=n;k++){ const s=s0+k*e,end=k===0||k===n; if(burnt&&!end&&R()<.3) continue; const t=burnt&&!(end&&lip)?g0+(g1-g0)*(.3+R()*.7):g1; if(top&&t>top(s)) continue; F.bb(L,s-.18,s+.18,g0-.05,t,-.3,.55,shade(pick(burnt?BURNT:FIN),.1)); }
    if(!burnt){ F.bb(L,s0,s1,g0-.08,g0+.04,-.3,.35,shade(WT,.04));
      // red beam ends under the storey, a green block on each, in the step below it
      const k=Math.max(2,Math.round((s1-s0)/2.9)),w2=(s1-s0)/k; for(let j=0;j<k;j++){ const s=s0+(j+.5)*w2; F.bb(L,s-.22,s+.22,y-.42,y+.02,-1.1,.3,shade(C.RED[0],.14)); F.bb(L,s-.42,s+.42,y,y+.34,0,.42,shade(j%2?[92,112,94]:[84,104,88],.12)); F.bb(L,s-.26,s+.26,y+.34,y+.6,0,.36,shade(C.RED[1],.12)); } } };
  // stair tower: concrete shaft with a vertical slit on each face, crown with louvres
  const tower=(sx,sz,top,{burnt=0,ragged=null,roof=1}={})=>{ const x=sx*TC,z=sz*TC,x0=x-TH,x1=x+TH,z0=z-TH,z1=z+TH; bx(x0,x1,0,top,z0,z1,burnt?m.rub:m.slab);
    [face('x',x1),face('z',z1),flip(face('x',x0)),flip(face('z',z0))].forEach((F,k)=>{ const c=F.ax==='x'?z:x, t=ragged?(s=>ragged(s,k)):null; skin(F,c-TH,c+TH,0,top,{...conc,cols:burnt?BURNT:BC,tw:1.4,holes:[[c-.45,c+.45,3,top-3.4]],top:t});
      if(!burnt){ F.bx(c-.45,c+.45,3,top-3.4,-.2,-.1,m.black); for(let y=3.2;y<top-3.6;y+=2.2) F.bb(L,c-.42,c+.42,y,y+1.7,-.12,-.04,shade(pick(R()<.2?WARM:GLASS),.3)); for(let k2=0;k2<4;k2++) F.bb(L,c-TH,c+TH,top-2.7+k2*.5,top-2.5+k2*.5,0,.3,shade(k2%2?FIN[1]:C.RED[0],.06)); } });
    if(!burnt&&roof!=null){ const o={...RR.tw[TW.findIndex(q=>q[0]===sx&&q[1]===sz)],y:top}; roof?C.tileroof(o):C.roofframe({...o,part:.3}); } };
  // lobby: dark glass box behind raked piers that carry the first storey
  const lobby=({glass=1,piers=1,burnt=0}={})=>{ bx(-LI,LI,0,LOB,-LI,LI,burnt?m.rub:m.black);
    SIDES(H,LI).forEach((F,k)=>{ if(glass) glaze(F,-LI+.2,LI-.2,.35,LOB-.4,12,2,{warm:.26,fr:0}); F.bb(L,-LI,LI,LOB-.4,LOB,0,.4,shade(pick(BC),.1)); });
    if(piers){ const G=[]; for(let s=-8.5;s<=8.6;s+=3.4) [[1,0],[0,1],[-1,0],[0,-1]].forEach(([sx,sz])=>{ const a=LI+.3,b=W(1)-.4,l=Math.hypot(b-a,LOB),th=Math.atan2(b-a,LOB),q=shade(pick(burnt?BURNT:FIN),.1); if(burnt&&R()<.25) return;
        if(sx) G.push([at(GEO(.9,l,.7),sx*(a+b)/2,LOB/2+.12,s,0,0,-sx*th),q]); else G.push([at(GEO(.7,l,.9),s,LOB/2+.12,sz*(a+b)/2,sz*th,0,0),q]); }); mesh(G); } };
  // underside of each storey where it overhangs the one below (seen from the low views)
  const soffit=(i)=>{ const w=W(i),u=i>1?W(i-1):LI; bx(-w,w,lv(i)-.05,lv(i)+.05,-w,w,m.slab); };
  const crane=(x,z,h,j0,j1)=>{ const G=[],Y=[222,160,38]; H.lattice(G,[x,.4,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); H.lattice(G,[x-j0,h+1.1,z],[x+j1,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); G.push([bg([x,h+5.4,z],[x+j1*.75,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-j0+.8,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>G.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(G,x-1.6,x+1.6,.4,.9,z-1.6,z+1.6,[150,148,140]); mesh(G);
    bx(x-j0,x-j0+2,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(x+1,x+2.3,h-1.2,h-.3,z+.8,z+2.1,m.signG); const hx=x+j1*.6; bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-12,z],.05,m.dark,4); bx(hx-.45,hx+.45,h-12.8,h-12,z-.3,z+.3,m.yel); };
  return {C,RR,conc,L,Q,lampAt,flush,storey,tower,lobby,soffit,crane};
}
// stretches of face at half width w that are outside the corner towers
const RUNS=w=>w>=TC+TH-.05?[[-w,w]]:[[-(TC-TH),TC-TH]];

registerBuilding({ id:'cn-office-brutalist', name:'Bracket Block Office', role:'Office jobs for citizens · 3 × 3 tiles', dist:142, ty:24, seed:1081,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,unit,pipe,R,J,GLASS,WARM}=H;
  const {conc,L,Q,lampAt,flush,storey,tower,lobby,C,RR}=kit(H);
  lobby();
  for(let i=1;i<=NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach(F=>RUNS(w).forEach(([a,b])=>storey(F,i,a,b))); }
  // roof: parapet with the team band, deck, glazed lantern over the core, plant
  { const w=W(NS)-1.7,y=C.tileroof(RR.main).top;
    const G=[]; for(let x=-w+.8;x<w-2;x+=2.4) for(let z=-w+.8;z<w-2;z+=2.4) bb(G,x,x+2.3,y+.15,y+.25,z,z+2.3,shade([118,116,112],.2)); mesh(G);
    { const a=6.2,h=RR.hall.y-y-.6; bx(-a,a,y,y+h,-a,a,m.black); SIDES(H,a).forEach(F=>{ glaze(F,-a+.3,a-.3,y+.6,y+h-.5,8,1,{warm:.3,fr:0}); for(let s=-a;s<=a+.01;s+=a/4) F.bb(L,s-.2,s+.2,y,y+h,0,.5,shade(C.RED[0],.08)); F.bb(L,-a-.3,a+.3,y+h,y+h+.6,0,.6,shade(pick(BC),.08)); F.bb(L,-a,a,y,y+.6,0,.3,shade(pick(BC),.08)); }); C.tileroof(RR.hall); }
    unit(-11.6,y+.2,5,3.2,1.6,4.4,2); unit(11.4,y+.2,-5.4,2.8,1.5,3.6,2); unit(-5,y+.2,-12,2.4,1.2,2.4); C.solarheater(11.8,y+.2,3.6,{n:3,w:2.4}); C.solarheater(-3,y+.2,12.2,{n:4,w:2.4,turn:-PI/2}); }
  // corner stair towers through the roof, the tall one with flues and an antenna
  TW.forEach(([sx,sz,t])=>tower(sx,sz,t));
  { const y=RF+1.6; [7.2,8.6].forEach(x=>{ add(cy(.5,.5,9,12),m.steel,x,y+4.5,-12.2); add(cy(.58,.58,.3,12),m.dark,x,y+9,-12.2); }); const t=TW[1][2]+2.9; L.push([bg([TC,t,-TC],[TC,t+5.6,-TC],.14,.07,6),[200,204,206]]); add(new THREE.SphereGeometry(.24,8,6),m.lamp,TC,t+5.7,-TC); }
  // entrance on the street front: concrete canopy, steps, lamps; picture sign on the tall tower
  { const F=face('x',LI),c=0; F.bx(c-2,c+2,.1,3.6,.1,.3,m.black); F.bb(L,c-1.9,c-.05,.15,3.5,.25,.35,[96,140,150]); F.bb(L,c+.05,c+1.9,.15,3.5,.25,.35,[96,140,150]); C.paifang(face('x',W(1)-.2),-4.4,4.4,3.7,{d:1.3,text:'办公楼',cols:C.GREY_TILE,over:.75,rh:1.2,r:.36}); C.lanterns(face('x',W(1)),[-6,6],4.3,{r:.45,d:.9}); const G=[]; for(let k=0;k<3;k++) bb(G,W(1)+k*.5,W(1)+.5+k*.5,0,.45-k*.15,-4,4,shade(pick(BC),.06)); mesh(G); bx(LI,W(1)+.2,0,.05,-4,4,m.slab); }
  C.vsign(face('x',TC+TH),-TC,TW[1][2]-3.4,'办公楼',{size:2.7,d:.5}); C.vsign(face('z',-TC+TH),TC,TW[1][2]-3.4,'办公楼',{size:2.7,d:.5});
  flush();
},

// 1: raft slab, four tower cores up a storey and a half, lobby columns, rebar and shutters
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,CONC,YEL}=H; const G=[]; const w=W(NS);
  bx(-w,w,0,.6,-w,w,m.slab);
  TW.forEach(([sx,sz])=>{ const x=sx*TC,z=sz*TC; bx(x-TH,x+TH,.6,7.4,z-TH,z+TH,m.slab); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,.6,7.4,{tw:1.4,th:1.5,cols:CONC,mt:m.any}); }); for(let k=0;k<6;k++) bb(G,x-TH+.3+k*.95,x-TH+.38+k*.95,7.4,8.8,z-TH+.3,z-TH+.38,[120,70,48]); bb(G,x-TH-.3,x+TH+.3,7.4,7.8,z-TH-.3,z+TH+.3,[196,150,92]); });
  for(let x=-8.5;x<=8.6;x+=3.4) for(let z=-8.5;z<=8.6;z+=3.4) if(Math.abs(x)>8||Math.abs(z)>8) bb(G,x-.35,x+.35,.6,4.6,z-.35,z+.35,shade(pick(CONC),.1));
  for(let i=0;i<8;i++) bb(G,-6,4,.6+(i>>1)*.3,.85+(i>>1)*.3,-1+(i%2)*.5,-.6+(i%2)*.5,shade([120,70,48],.2));
  for(let i=0;i<3;i++) for(let j=0;j<5;j++) bb(G,-4+j*1.3,-2.8+j*1.3,.6+i*.3,.88+i*.3,4,5.2,shade([196,150,92],.2));
  [[-w,-w],[w,-w],[-w,w],[w,w]].forEach(([x,z])=>bb(G,x-.12-Math.sign(x)*.3,x+.12-Math.sign(x)*.3,.6,1.8,z-.12-Math.sign(z)*.3,z+.12-Math.sign(z)*.3,YEL));
  mesh(G); siteboard(w-1,4,.6);
},

// 2: towers nearly up, storeys stepping out one by one on shoring, crane over the middle
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,CONC,trim}=H; const {lobby,tower,crane,flush,storey,C,RR}=kit(H); const G=[]; const wN=W(NS);
  bx(-wN,wN,0,.4,-wN,wN,m.slab); lobby({glass:0});
  TW.forEach(([sx,sz,t])=>{ const x=sx*TC,z=sz*TC,h=RF-2; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.slab); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,.4,h,{tw:1.4,th:1.5,cols:CONC,mt:m.any}); }); if(sx<0){ C.roofframe({...RR.tw[TW.findIndex(q=>q[0]===sx&&q[1]===sz)],y:h}); return; } bb(G,x-TH-.3,x+TH+.3,h,h+1.2,z-TH-.3,z+TH+.3,[196,150,92]); });
  for(let i=1;i<=5;i++){ const w=W(i),y=lv(i); bx(-w,w,y-.05,y+.5,-w,w,m.slab); const P=[]; for(let s=-w+.6;s<w;s+=2.4) [[w-.5,s],[-w+.5,s],[s,w-.5],[s,-w+.5]].forEach(([x,z])=>{ if(i===1||Math.abs(x)>W(i-1)-.3||Math.abs(z)>W(i-1)-.3) bb(P,x-.08,x+.08,i===1?0.4:lv(i-1)+.5,y-.05,z-.08,z+.08,[200,186,140]); }); mesh(P);
    for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,y+FH-.05,z-.25,z+.25,shade(pick(CONC),.1))); }
  { const w=W(6),y=lv(6); bx(-w,0,y-.05,y+.5,-w,w,m.slab); }
  SIDES(H,W(1)).forEach(F=>[[-(TC-TH),TC-TH]].forEach(([a,b])=>storey(F,1,a,b)));
  crane(0,0,RF+12,7,15); mesh(G); flush(); siteboard(W(1)+.4,5,.4);
},

// 3: every storey closed but the top one, fins still going on the street front, roof lantern only a frame
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,CONC,trim,glaze}=H; const {lobby,tower,flush,storey,L,C,RR}=kit(H); const wN=W(NS);
  bx(-wN,wN,0,.3,-wN,wN,m.slab); lobby();
  for(let i=1;i<NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach((F,k)=>RUNS(w).forEach(([a,b])=>{ if(k===0&&i>=4) { F.bx(a,b,lv(i),lv(i)+1.4,-.4,0,m.slab); return; } storey(F,i,a,b); })); }
  { const w=W(NS),y=lv(NS); bx(-w,w,y-.05,y+.5,-w,w,m.slab); bx(-w,w,RF-.4,RF,-w,w,m.slab); const G=[]; for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,RF-.4,z-.25,z+.25,shade(pick(CONC),.1))); mesh(G); }
  TW.forEach(([sx,sz,t],k)=>tower(sx,sz,k===1?t-6:t,{roof:k===1||k===0?0:1})); C.roofframe({...RR.main,deck:0,part:.3}); C.pillars([[-5.6,-5.6],[5.6,-5.6],[-5.6,5.6],[5.6,5.6],[5.6,0],[0,5.6]],RF,RR.hall.y,.35); C.roofframe({...RR.hall,part:.35});
  // facade cradle hung from roof outriggers on the street front, fixing the last fins
  { const G=[],xc=W(5)+.95,y=lv(5)+.6; [-4,4].forEach(z=>{ bb(G,W(NS)-3,W(NS)+.2,RF,RF+.35,z-.15,z+.15,[222,160,38]); G.push([H.bg([xc,RF,z],[xc,y+1.2,z],.03,.03,4),[50,50,50]]); }); bb(G,xc-.4,xc+.4,y,y+.15,-4.6,4.6,[150,152,150]); for(const h of [.6,1.1]) bb(G,xc+.32,xc+.4,y+h,y+h+.07,-4.6,4.6,[222,160,38]); [-4.6,0,4.6].forEach(z=>bb(G,xc-.4,xc+.4,y,y+1.2,z-.04,z+.04,[222,160,38])); mesh(G); }
  siteboard(W(1)+.4,5,.3); flush();
},

// 1: burnt shell: storeys gutted and blown, a cantilever snapped and hanging, roof gone, towers standing
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim,at,GEO}=H; const {lobby,tower,flush,storey,C,RR}=kit(H); const wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub); lobby({glass:0,burnt:1});
  const top=(s,k)=>k===0?RF-2-Math.max(0,s+4)*1.3-Math.abs(Math.sin(s*.7))*3:k===1?RF-1-Math.max(0,s+2)*.9-Math.abs(Math.sin(s*.5))*3:RF-1-Math.abs(Math.sin(s*.4+k))*4;
  { const G=[]; for(let i=1;i<=NS;i++){ const w=W(i)-.6; for(let x=-w;x<w-.5;x+=3) for(let z=-w;z<w-.5;z+=3){ const c=x+z,keep=i<=2?R()>.08:i<=4?c<6-i&&R()>.2:i<=6?c<-12+ (6-i)*4&&R()>.3:c<-20&&R()>.4; if(!keep) continue; const tilt=i>2&&R()<.25; G.push([at(GEO(Math.min(3,w-x)-.1,.45,Math.min(3,w-z)-.1),x+Math.min(3,w-x)/2,lv(i)+.2-(tilt?.8:0),z+Math.min(3,w-z)/2,tilt?J(.5):J(.04),0,tilt?J(.5):J(.04)),shade(pick(BURNT),.3)]); } } mesh(G); }
  for(let i=1;i<=NS;i++){ const w=W(i); SIDES(H,w).forEach((F,k)=>{ RUNS(w).forEach(([a,b])=>{ const n=Math.max(1,Math.round((b-a)/4.35)),e=(b-a)/n; for(let j=0;j<n;j++) storey(F,i,a+j*e,a+(j+1)*e,{burnt:1,top:s=>top(s,k)}); }); RUNS(w).forEach(([a0,b0])=>{ const n=Math.max(1,Math.round((b0-a0)/4.35)),e=(b0-a0)/n; for(let j=0;j<n;j++){ const a=a0+j*e,b=a+e; if(Math.min(top(a,k),top(b,k),top((a+b)/2,k))>=lv(i)+1.2) { F.bx(a,b,lv(i)-.05,lv(i)+.45,-2.2,-.1,m.rub); const c=(a+b)/2; F.bx(c-.35,c+.35,i>1?lv(i-1):0,lv(i),-2.4,-1.7,m.rub); } } }); }); }
  // the snapped corner of the top storeys hangs down the street front
  { const G=[]; for(let k=0;k<3;k++){ const y=lv(5+k)-3-k*2.4; G.push([at(GEO(1.2,3.6,7-k*1.2),W(4+k)-.2,y,7-k,0,0,-.5-k*.12),shade(pick(BURNT),.3)]); } mesh(G); }
  TW.forEach(([sx,sz,t],k)=>{ const h=k===1?t-9:k===0?RF-7:t-3; tower(sx,sz,h,{burnt:1,ragged:(s,f)=>h-Math.abs(Math.sin(s*1.7+f))*4}); });
  trim(face('x',TC+TH),-TC-2,-TC+2,RF-9,.45);
  // one burnt hip roof still on its tower, a torn eave along the back corner, tiles over everything
  C.brokenroof({...RR.tw[3],y:TW[3][2]-3.2,keep:.55,sag:.5,drop:2}); C.brokenroof({...RR.tw[0],y:RF-7.2,keep:.4,sag:.9,drop:2}); C.vsign(face('x',TC+TH),-TC,RF-1,'办公楼',{size:2.3,d:.45,bg:[84,32,26],q:[164,136,80]}); lift(H,()=>C.tilefall(-wN+1,wN-1,-wN+1,wN-1,130,C.GREY_TILE,2.4));
  lift(H,()=>rubble(-wN+1,wN-1,-wN+1,wN-1,3.6,240,{ember:.08})); flush();
},

// 2: low heap with two tower stumps and a slab edge
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,BURNT,skin,shade,pick,mesh,bb}=H; const wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub);
  lift(H,()=>rubble(-wN+.5,wN-.5,-wN+.5,wN-.5,7.6,620));
  { const C=CN(H); lift(H,()=>C.tilefall(-wN+2,wN-2,-wN+2,wN-2,170,C.GREY_TILE,4)); }
  [[1,-1,10.4],[-1,-1,8.2],[-1,1,5.4]].forEach(([sx,sz,h])=>{ const x=sx*TC,z=sz*TC; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.rub); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,0,h,{tw:1.4,th:1.5,cols:BURNT,mt:m.any,top:s=>h-Math.abs(Math.sin(s*2.1))*2.4}); }); });
  broken(face('x',W(1)),-10,10,s=>2.4+Math.abs(Math.sin(s*.4))*2);
}});
}
