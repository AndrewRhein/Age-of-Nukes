// Late Soviet ministry (ru-office-brutalist), 3 × 3 tiles: the same plan as `office-brutalist`. Kept: the block that is wider at the top than at
// the bottom, the four stair towers that clasp its corners like table legs and rise through the roof, the tallest at the back on the sunlit side
// with flues and antenna, the dark glass lobby behind raked piers, the lantern on the roof.
// Russian: a ministry of the late 1970s in pale concrete. Four storeys of deep vertical fins carry one overhanging three-storey block, deep fins
// again from edge to edge, a cast bronze relief disc (gear, wheat ears, star; invented) on the sunny front, red granite at the foot and
// ПРОГРЕСС in red standing letters on the roof edge.
{
// ---------- shared by every state (metres) ----------
const LOB=6.2, FH=4.4, NS=7;                     // lobby height, storey height, storeys
const UP=5;                                      // first storey of the overhanging upper block
const W=i=>i<UP?12.6:18.15;                      // half width of storey i (1..NS): shaft, then the upper block
const lv=i=>LOB+(i-1)*FH;                        // floor level of storey i
const RF=lv(NS+1);                               // roof deck 37.0
const TC=13, TH=2.8;                             // corner towers: centre offset, half size
const TW=[[1,1,RF+6],[1,-1,RF+15],[-1,1,RF+5],[-1,-1,RF+7]];    // towers: sign x, sign z, top
const LI=10;                                     // lobby glass half width
const BC=[[204,197,180],[213,206,190],[195,188,172],[219,213,198],[207,200,184]];   // pale warm concrete
const FIN=[[226,220,206],[217,211,196],[233,228,215]], REC=[[122,112,98],[112,103,90],[131,121,106]];   // fins, dark recessed bands behind them
const RGR=[[126,66,56],[116,59,50],[135,73,62],[108,54,47]];                         // red granite at the foot
const BRZ=[[186,136,66],[170,121,56],[200,150,78],[156,110,50]];                      // cast bronze of the relief
const EM={y:LOB+(UP-1)*FH+6.4,r:5.1};                                                 // relief disc on the +X front of the upper block
const WT=[226,224,218], DK=[52,60,66], LT=[255,226,160];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the four outward faces at offset w: [face, sign of its axis]
const SIDES=(H,w)=>{ const {face}=H; return [face('x',w),face('z',w),flip(face('x',-w)),flip(face('z',-w))]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,R,J,BURNT,GLASS,WARM,CONC}=H; GLASS.splice(0,GLASS.length,[78,96,104],[96,114,120],[60,78,88],[118,134,138],[50,66,76]); const RK=H.ruKit||(H.ruKit=RU(H));
  const conc={tw:2.3,th:1.5,cols:BC,mt:m.any};
  const L=[],Q=[],P=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // one office storey on one face: dark recessed band and glass between deep fins that run on from storey to storey; every eighth of the
  // wall is a fin. Bottom and top storey of a block close with a pale beam.
  const storey=(F,i,s0,s1,{burnt=0,top=null,glass=1}={})=>{ const y=lv(i),up=i>=UP,foot=i===1||i===UP,head=i===UP-1||i===NS,g0=y+1.3,g1=y+FH-(head?.9:0),cols=burnt?BURNT:BC,dp=up?1.0:.75;
    const tm=top?Math.min(top(s0),top(s1),top((s0+s1)/2)):1e9; if(tm<y+1.2) return;
    skin(F,s0,s1,y,g0,{...conc,cols:burnt?BURNT:foot?BC:REC,th:1.3,top}); if(head&&(!burnt||tm>y+FH+1.4)) skin(F,s0,s1,g1,y+FH,{...conc,cols,th:.9});
    if(Math.min(g1,tm)-g0>.3) F.bx(s0,s1,g0,Math.min(g1,tm),-.45,-.2,burnt?m.rub:m.black);
    const n=Math.max(1,Math.round((s1-s0)/2.0)),e=(s1-s0)/n;
    if(!burnt&&glass){ const gm=g0+(g1-g0)*.66; for(let k=0;k<n;k++) for(let q=0;q<2;q++){ const a=s0+k*e+.3+q*(e-.6)/2+.04,b2=a+(e-.6)/2-.08; F.bb(P,a,b2,g0+.08,gm-.05,-.2,-.1,shade(pick(R()<.1?WARM:GLASS),.35)); F.bb(P,a,b2,gm+.05,g1-.08,-.2,-.1,shade(pick(GLASS),.35)); } }
    for(let k=0;k<=n;k++){ const s=s0+k*e,end=k===0||k===n; if(burnt&&!end&&R()<.25) continue; const yb=foot?g0-.35:y, t=burnt&&!(end&&tm>y+FH)?g0+(g1-g0)*(.3+R()*.7):g1; if(top&&t>top(s)) continue; for(let q=0;q<2;q++){ const p0=yb+(t-yb)*q/2,p1=yb+(t-yb)*(q+1)/2; F.bb(L,s-.24,s+.24,p0+.01,p1-.02,-.3,dp,shade(pick(burnt?BURNT:FIN),.07)); } }
    if(!burnt&&foot) F.bb(L,s0,s1,g0-.16,g0+.02,-.3,dp-.2,shade(WT,.04)); };
  // plain panelled bay in the middle of the upper block with the bronze relief: gear outside, wheat ears, star in the middle
  const emblem=(F,{r=EM.r,y=EM.y,s=0,cols=BRZ,back=BC,part=0}={})=>{ const w=r+.8,y0=lv(UP),y1=RF; F.bx(s-w,s+w,y0+.1,y1-.1,-.4,.5,m.slab); skin(face(F.ax,F.p+.5),s-w,s+w,y0,y1,{...conc,cols:back,tw:1.7,th:1.65}); [-w,w].forEach(o=>F.bb(L,s+o-.3,s+o+.3,y0,y1,0,1.15,shade(FIN[0],.05))); if(part) return;
    const D=[],d=.68,pt=(a,k)=>[s+Math.cos(a)*k,y+Math.sin(a)*k],sg=(a0,a1,k0,k1,d0,d1,q,n=1)=>{ for(let i=0;i<n;i++){ const a=(a0+a1)/2,[u,v]=pt(a,(k0+k1)/2),g=GEO(d1-d0,k1-k0,(a1-a0)*(k0+k1)/2+.03); g.rotateX(F.ax==='x'?-(PI/2-a)*-1:0); g.translate(F.p+(d0+d1)/2,v,u); D.push([g,q]); } };
    const dark=[84,58,38]; for(let k=0;k<4;k++){ const k0=r*.2*k+.0,k1=r*.2*(k+1); const n=8+k*8; for(let i=0;i<n;i++) sg(i/n*2*PI,(i+1)/n*2*PI,k0,k1,.5,d,shade(dark,.18)); }
    const n=32; for(let i=0;i<n;i++) sg(i/n*2*PI,(i+1)/n*2*PI,r*.76,r*.9,.5,d+.3,shade(pick(cols),.16)); for(let i=0;i<16;i++) sg((i+.22)/16*2*PI,(i+.78)/16*2*PI,r*.88,r*1.02,.5,d+.3,shade(pick(cols),.12));
    [-1,1].forEach(e=>{ for(let i=0;i<9;i++){ const a=-PI/2+e*(.28+i*.27),[u,v]=pt(a,r*.6); [-1,1].forEach(q=>{ const c=pt(a+e*.16,r*(.6+q*.09)); F.bar(D,[u,v],c,.42,d+.32,shade(pick(cols).map(z=>Math.min(255,z*1.16)),.1)); }); } });
    mesh(D); RK.star(face(F.ax,F.p+d),s,y+.25,r*.4,{q:[244,222,170],d:.14}); };
  // the relief disc after its fall: sooty, a bite out of the rim; tx, tz tip it
  const fallen=(x,y,z,tx,tz)=>{ const g=H.group(x,y,z),D=[],r=EM.r*.9; g.rotation.set(tx,0,tz); const put=(a,k,h,w,x0,q)=>{ const b=GEO(.45,h,w); b.rotateX(PI/2-a); b.translate(x0,Math.sin(a)*k,Math.cos(a)*k); D.push([b,q]); };
    for(let i=0;i<32;i++){ if(i>5&&i<10) continue; const a=(i+.5)/32*2*PI; put(a,r*.84,r*.17,r*2*PI/32,.12,shade(pick(BRZ).map(v=>v*.72),.22)); if(i%2) put(a,r*.97,r*.12,r*.2,.12,shade(BRZ[1].map(v=>v*.6),.2)); } for(let k=0;k<4;k++){ const n=6+k*7; for(let i=0;i<n;i++) put((i+.5)/n*2*PI,r*.19*(k+.5),r*.2,2*PI*r*.19*(k+1)/n,0,shade([74,56,42],.25)); }
    [-1,1].forEach(e=>{ for(let i=0;i<8;i++) if(R()<.8) put(-PI/2+e*(.3+i*.28),r*.57,r*.1,r*.2,.25,shade(BRZ[2].map(v=>v*.7),.2)); }); add(H.merge(D),m.any,0,0,0,g); };
  // stair tower: concrete shaft with a vertical slit on each face, crown with louvres
  const tower=(sx,sz,top,{burnt=0,ragged=null,team=0}={})=>{ const x=sx*TC,z=sz*TC,x0=x-TH,x1=x+TH,z0=z-TH,z1=z+TH; bx(x0,x1,0,top,z0,z1,burnt?m.rub:m.slab);
    [face('x',x1),face('z',z1),flip(face('x',x0)),flip(face('z',z0))].forEach((F,k)=>{ const c=F.ax==='x'?z:x, t=ragged?(s=>ragged(s,k)):null; const gr=burnt?0:LOB-.4; if(gr) skin(F,c-TH,c+TH,0,gr,{...conc,cols:RGR,tw:1.4,holes:[[c-.45,c+.45,3,gr]]}); skin(F,c-TH,c+TH,gr,top,{...conc,cols:burnt?BURNT:BC,tw:1.4,holes:[[c-.45,c+.45,Math.max(3,gr),top-3.4]],top:t}); if(!burnt) [-1.35,1.35].forEach(o=>{ for(let y=gr;y<top-3.3;y+=2.2) F.bb(L,c+o-.2,c+o+.2,y+.02,Math.min(top-3.2,y+2.18),0,.5,shade(pick(FIN),.06)); });
      if(!burnt){ F.bx(c-.45,c+.45,3,top-3.4,-.2,-.1,m.black); for(let y=3.2;y<top-3.6;y+=2.2) F.bb(L,c-.42,c+.42,y,y+1.7,-.12,-.04,shade(pick(R()<.2?WARM:GLASS),.3)); for(let k2=0;k2<4;k2++) F.bb(L,c-TH,c+TH,top-2.7+k2*.5,top-2.5+k2*.5,0,.35,shade(FIN[1],.06)); if(team) trim(F,c-TH-.1,c+TH+.1,top-3.2,.45); } });
    if(!burnt){ bx(x0-.2,x1+.2,top,top+.5,z0-.2,z1+.2,m.slab); bb(L,x0-.25,x1+.25,top+.5,top+.65,z0-.25,z1+.25,shade(WT,.04)); } };
  // lobby: dark glass box behind raked piers that carry the first storey
  const lobby=({glass=1,piers=1,burnt=0}={})=>{ bx(-LI,LI,0,LOB,-LI,LI,burnt?m.rub:m.black);
    SIDES(H,LI).forEach((F,k)=>{ if(glass) glaze(F,-LI+.2,LI-.2,.35,LOB-.4,12,2,{warm:.26,fr:0}); F.bb(L,-LI,LI,LOB-.4,LOB,0,.4,shade(pick(BC),.1)); });
    if(piers){ const G=[]; for(let s=-8.5;s<=8.6;s+=3.4) [[1,0],[0,1],[-1,0],[0,-1]].forEach(([sx,sz])=>{ const a=LI+.3,b=W(1)-.4,l=Math.hypot(b-a,LOB),th=Math.atan2(b-a,LOB),q=shade(pick(burnt?BURNT:FIN),.1); if(burnt&&R()<.25) return;
        if(sx) G.push([at(GEO(.9,l,.7),sx*(a+b)/2,LOB/2+.12,s,0,0,-sx*th),q]); else G.push([at(GEO(.7,l,.9),s,LOB/2+.12,sz*(a+b)/2,sz*th,0,0),q]); }); mesh(G); } };
  // underside of each storey where it overhangs the one below (seen from the low views)
  const soffit=(i)=>{ const w=W(i),u=i>1?W(i-1):LI; bx(-w,w,lv(i)-.05,lv(i)+.05,-w,w,m.slab); };
  const crane=(x,z,h,j0,j1)=>{ const G=[],Y=[222,160,38]; H.lattice(G,[x,.4,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); H.lattice(G,[x-j0,h+1.1,z],[x+j1,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); G.push([bg([x,h+5.4,z],[x+j1*.75,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-j0+.8,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>G.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(G,x-1.6,x+1.6,.4,.9,z-1.6,z+1.6,[150,148,140]); mesh(G);
    bx(x-j0,x-j0+2,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(x+1,x+2.3,h-1.2,h-.3,z+.8,z+2.1,m.signG); const hx=x+j1*.6; bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-12,z],.05,m.dark,4); bx(hx-.45,hx+.45,h-12.8,h-12,z-.3,z+.3,m.yel); };
  return {RK,fallen,emblem,conc,L,Q,lampAt,flush,storey,tower,lobby,soffit,crane};
}
// stretches of face at half width w that are outside the corner towers
const RUNS=w=>w>=TC+TH-.05?[[-w,w]]:[[-(TC-TH),TC-TH]];

registerBuilding({ id:'ru-office-brutalist', name:'Ministry Block', role:'Office jobs for citizens · 3 × 3 tiles', dist:142, ty:24, seed:1081,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,unit,pipe,R,J,GLASS,WARM}=H;
  const {RK,emblem,conc,L,Q,lampAt,flush,storey,tower,lobby,soffit}=kit(H);
  lobby(); soffit(1); soffit(UP);
  for(let i=1;i<=NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach((F,k)=>(i>=UP&&k===0?[[-w,-EM.r-.8],[EM.r+.8,w]]:RUNS(w)).forEach(([a,b])=>storey(F,i,a,b))); }
  emblem(face('x',W(NS))); RK.roofsign(face('x',W(NS)),-1.2,RF+1.4,'ПРОГРЕСС',{size:3.3,back:.9,foot:.5,q:[214,44,34]});
  // roof: parapet with the team band, deck, glazed lantern over the core, plant
  { const w=W(NS),y=RF; bx(-w,w,y-.1,y+.15,-w,w,m.deck); SIDES(H,w).forEach(F=>{ F.bx(-w,w,y,y+1.3,-.5,0,m.slab); skin(F,-w,w,y,y+1.3,{...conc,th:1.3}); F.bb(L,-w-.1,w+.1,y+1.3,y+1.45,-.6,.1,shade(WT,.04)); trim(F,-w,w,y-.25,.25); });
    const G=[]; for(let x=-w+.8;x<w-2;x+=2.4) for(let z=-w+.8;z<w-2;z+=2.4) bb(G,x,x+2.3,y+.15,y+.25,z,z+2.3,shade([118,116,112],.2)); mesh(G);
    { const a=6.2,h=3.4; bx(-a,a,y,y+h,-a,a,m.black); SIDES(H,a).forEach(F=>{ glaze(F,-a+.3,a-.3,y+.6,y+h-.5,8,1,{warm:.3,fr:0}); for(let s=-a;s<=a+.01;s+=a/4) F.bb(L,s-.2,s+.2,y,y+h,0,.5,shade(pick(FIN),.08)); F.bb(L,-a-.3,a+.3,y+h,y+h+.6,0,.6,shade(pick(BC),.08)); F.bb(L,-a,a,y,y+.6,0,.3,shade(pick(BC),.08)); }); bx(-a+.4,a-.4,y+h,y+h+.3,-a+.4,a-.4,m.deck); unit(0,y+h+.3,0,3,1.4,3.6,2); }
    unit(-12,y+.2,6,3.2,1.6,4.4,2); unit(9.4,y+.2,-6.5,2.8,1.5,3.6,2); unit(-6,y+.2,-12,2.4,1.2,2.4); unit(8,y+.2,10,2.4,1.2,2.4);
    { const R2=[]; const rail=(x0,z0,x1,z1)=>{ const n=Math.max(1,Math.round(Math.hypot(x1-x0,z1-z0)/1.8)); for(let k=0;k<=n;k++){ const x=x0+(x1-x0)*k/n,z=z0+(z1-z0)*k/n; R2.push([bg([x,y+1.45,z],[x,y+2.5,z],.05,.05,4),[224,170,40]]); } [2.0,2.5].forEach(h=>R2.push([bg([x0,y+h,z0],[x1,y+h,z1],.05,.05,4),[224,170,40]])); }; rail(-w+.3,w-.3,w-.3,w-.3); rail(w-.3,-w+.3,w-.3,w-.3); mesh(R2); } }
  // corner stair towers through the roof, the tall one with flues and an antenna
  TW.forEach(([sx,sz,t],k)=>tower(sx,sz,t,{team:k===1}));
  { const x=TC,z=-TC,t=TW[1][2]; [[-1.2,-1.2],[1.2,-1.2],[0,1.3]].forEach(([a,b])=>{ add(cy(.5,.5,3.6,12),m.steel,x+a,t+2.3,z+b); add(cy(.58,.58,.3,12),m.dark,x+a,t+4.1,z+b); }); L.push([bg([x-1.8,t+.5,z+1.8],[x-1.8,t+10,z+1.8],.14,.07,6),[200,204,206]]); add(new THREE.SphereGeometry(.24,8,6),m.lamp,x-1.8,t+10.1,z+1.8); [[1,1],[-1,1],[-1,-1]].forEach(([sx,sz],i)=>add(new THREE.SphereGeometry(.22,8,6),m.lamp,sx*TC,TW[[0,2,3][i]][2]+.8,sz*TC)); }
  // entrance on the street front: concrete canopy, steps, lamps; picture sign on the tall tower
  { const F=face('x',LI),c=0; F.bx(c-2,c+2,.1,3.6,.1,.3,m.black); F.bb(L,c-1.9,c-.05,.15,3.5,.25,.35,[96,140,150]); F.bb(L,c+.05,c+1.9,.15,3.5,.25,.35,[96,140,150]); lampAt(F,c-2.6,3.6); lampAt(F,c+2.6,3.6); const G=[]; for(let k=0;k<3;k++) bb(G,W(1)+k*.5,W(1)+.5+k*.5,0,.45-k*.15,-4,4,shade(pick(BC),.06)); mesh(G); bx(LI,W(1)+.2,0,.05,-4,4,m.slab); }
  RK.star(face('x',TC+TH),-TC,RF+8.2,1.5,{q:[206,56,40],d:.3});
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
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,CONC,trim}=H; const {RK,emblem,lobby,tower,crane,flush,storey}=kit(H); const G=[]; const wN=W(NS);
  bx(-wN,wN,0,.4,-wN,wN,m.slab); lobby({glass:0});
  TW.forEach(([sx,sz,t])=>{ const x=sx*TC,z=sz*TC,h=RF-2; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.slab); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,.4,h,{tw:1.4,th:1.5,cols:CONC,mt:m.any}); }); bb(G,x-TH-.3,x+TH+.3,h,h+1.2,z-TH-.3,z+TH+.3,[196,150,92]); });
  for(let i=1;i<=6;i++){ const w=W(i),y=lv(i); bx(-w,w,y-.05,y+.5,-w,w,m.slab); const P=[]; for(let s=-w+.6;s<w;s+=2.4) [[w-.5,s],[-w+.5,s],[s,w-.5],[s,-w+.5]].forEach(([x,z])=>{ if(i===1||Math.abs(x)>W(i-1)-.3||Math.abs(z)>W(i-1)-.3) bb(P,x-.08,x+.08,i===1||i===UP?0.4:lv(i-1)+.5,y-.05,z-.08,z+.08,[200,186,140]); }); if(P.length) mesh(P);
    for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,y+FH-.05,z-.25,z+.25,shade(pick(CONC),.1))); }
  { const w=W(7),y=lv(7); bx(-w,0,y-.05,y+.5,-w,w,m.slab); }
  SIDES(H,W(1)).forEach(F=>[[-(TC-TH),TC-TH]].forEach(([a,b])=>storey(F,1,a,b)));
  crane(0,0,RF+12,7,15); mesh(G); flush(); siteboard(W(1)+.4,5,.4);
},

// 3: every storey closed but the top one, fins still going on the street front, roof lantern only a frame
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,CONC,trim,glaze}=H; const {RK,emblem,lobby,tower,flush,storey,L,soffit}=kit(H); const wN=W(NS);
  bx(-wN,wN,0,.3,-wN,wN,m.slab); lobby(); soffit(1); soffit(UP);
  for(let i=1;i<NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach((F,k)=>RUNS(w).forEach(([a,b])=>{ if(k===0&&i>=UP) { F.bx(a,b,lv(i),lv(i)+1.3,-.4,0,m.slab); return; } storey(F,i,a,b); })); }
  { const w=W(NS),y=lv(NS); bx(-w,w,y-.05,y+.5,-w,w,m.slab); bx(-w,w,RF-.4,RF,-w,w,m.slab); const G=[]; for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,RF-.4,z-.25,z+.25,shade(pick(CONC),.1))); mesh(G); }
  TW.forEach(([sx,sz,t],k)=>tower(sx,sz,k===1?t-6:t));
  emblem(face('x',wN-.05),{part:1});
  // facade cradle hung from roof outriggers on the street front, fixing the last fins
  { const G=[],xc=W(5)+1.0,y=lv(5)+.6; [-4,4].forEach(z=>{ bb(G,W(NS)-3,W(NS)+1.15,RF,RF+.35,z-.15,z+.15,[222,160,38]); G.push([H.bg([xc,RF,z],[xc,y+1.2,z],.03,.03,4),[50,50,50]]); }); bb(G,xc-.4,xc+.4,y,y+.15,-4.6,4.6,[150,152,150]); for(const h of [.6,1.1]) bb(G,xc+.32,xc+.4,y+h,y+h+.07,-4.6,4.6,[222,160,38]); [-4.6,0,4.6].forEach(z=>bb(G,xc-.4,xc+.4,y,y+1.2,z-.04,z+.04,[222,160,38])); mesh(G); }
  siteboard(W(1)+.4,5,.3); flush();
},

// 1: burnt shell: storeys gutted and blown, a cantilever snapped and hanging, roof gone, towers standing
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim,at,GEO}=H; const {fallen,lobby,tower,flush,storey}=kit(H); const wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub); lobby({glass:0,burnt:1});
  const top=(s,k)=>k===0?RF-2-Math.max(0,s+4)*1.3-Math.abs(Math.sin(s*.7))*3:k===1?RF-1-Math.max(0,s+2)*.9-Math.abs(Math.sin(s*.5))*3:RF-1-Math.abs(Math.sin(s*.4+k))*4;
  { const G=[]; for(let i=1;i<=NS;i++){ const w=W(i)-.6; for(let x=-w;x<w-.5;x+=3) for(let z=-w;z<w-.5;z+=3){ const c=x+z,keep=i<=2?R()>.08:i<=4?c<6-i&&R()>.2:i<=6?c<-12+ (6-i)*4&&R()>.3:c<-20&&R()>.4; if(!keep) continue; const tilt=i>2&&R()<.25; G.push([at(GEO(Math.min(3,w-x)-.1,.45,Math.min(3,w-z)-.1),x+Math.min(3,w-x)/2,lv(i)+.2-(tilt?.8:0),z+Math.min(3,w-z)/2,tilt?J(.5):J(.04),0,tilt?J(.5):J(.04)),shade(pick(BURNT),.3)]); } } mesh(G); }
  for(let i=1;i<=NS;i++){ const w=W(i); SIDES(H,w).forEach((F,k)=>{ RUNS(w).forEach(([a,b])=>{ const n=Math.max(1,Math.round((b-a)/4.35)),e=(b-a)/n; for(let j=0;j<n;j++) storey(F,i,a+j*e,a+(j+1)*e,{burnt:1,top:s=>top(s,k)}); }); RUNS(w).forEach(([a0,b0])=>{ const n=Math.max(1,Math.round((b0-a0)/4.35)),e=(b0-a0)/n; for(let j=0;j<n;j++){ const a=a0+j*e,b=a+e; if(Math.min(top(a,k),top(b,k),top((a+b)/2,k))>=lv(i)+1.2) { F.bx(a,b,lv(i)-.05,lv(i)+.45,-2.2,-.1,m.rub); const c=(a+b)/2; F.bx(c-.35,c+.35,i>1?lv(i-1):0,lv(i),-2.4,-1.7,m.rub); } } }); }); }
  // the snapped corner of the top storeys hangs down the street front
  { const G=[]; for(let k=0;k<3;k++){ const y=lv(5+k)-3-k*2.4; G.push([at(GEO(1.2,3.6,7-k*1.2),W(4+k)-.2,y,7-k,0,0,-.5-k*.12),shade(pick(BURNT),.3)]); } mesh(G); }
  TW.forEach(([sx,sz,t],k)=>{ const h=k===1?t-9:k===0?RF-7:t-3; tower(sx,sz,h,{burnt:1,ragged:(s,f)=>h-Math.abs(Math.sin(s*1.7+f))*4}); });
  trim(face('x',TC+TH),-TC-2,-TC+2,RF-9,.45); fallen(W(1)+4.2,4.7,-.5,-.35,.42);      // the relief disc has dropped off and leans on the heap
  lift(H,()=>rubble(-wN+1,wN-1,-wN+1,wN-1,3.6,240,{ember:.08})); flush();
},

// 2: low heap with two tower stumps and a slab edge
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,BURNT,skin,shade,pick,mesh,bb}=H; const {fallen}=kit(H), wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub);
  lift(H,()=>rubble(-wN+.5,wN-.5,-wN+.5,wN-.5,7.6,620));
  [[1,-1,10.4],[-1,-1,8.2],[-1,1,5.4]].forEach(([sx,sz,h])=>{ const x=sx*TC,z=sz*TC; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.rub); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,0,h,{tw:1.4,th:1.5,cols:BURNT,mt:m.any,top:s=>h-Math.abs(Math.sin(s*2.1))*2.4}); }); });
  fallen(3,7,4,.3,1.25);
  broken(face('x',W(1)),-10,10,s=>2.4+Math.abs(Math.sin(s*.4))*2);
}});
}
