// French prefecture of the 1970s (fr-office-brutalist), 3 × 3 tiles: the same plan as `office-brutalist`. Kept: the block that grows wider storey by
// storey, the four stair towers that clasp its corners like table legs and rise through the roof, the tallest at the back on the sunlit side
// with flues and antenna, the dark glass lobby behind raked piers, the lantern on the roof.
// French: raw board-marked concrete (béton brut) with a sculpted shell round every window, deep faceted funnels turned left and right by
// turns, PRÉFECTURE on the roof edge and an enamel mural of coloured arcs on the tall tower, the art that public buildings of the time had to buy.
{
// ---------- shared by every state (metres) ----------
const LOB=6.2, FH=4.4, NS=7;                     // lobby height, storey height, storeys
const W=i=>11.1+i*.95;                           // half width of storey i (1..NS), wall face: 12.05 .. 17.75
const lv=i=>LOB+(i-1)*FH;                        // floor level of storey i
const RF=lv(NS+1);                               // roof deck 37.0
const TC=13, TH=2.8;                             // corner towers: centre offset, half size
const TW=[[1,1,RF+6],[1,-1,RF+15],[-1,1,RF+5],[-1,-1,RF+7]];    // towers: sign x, sign z, top
const LI=10;                                     // lobby glass half width
const BC=[[206,200,184],[214,208,193],[196,190,174],[221,215,201],[209,203,187]];   // raw concrete, pale and warm
const FIN=[[222,216,202],[212,206,191],[230,225,212],[203,197,182]];                // the cast window shells
const ART=[[206,120,52],[226,186,104],[138,48,44],[110,138,104],[236,226,202],[92,74,58]];   // enamel of the mural
const WT=[226,224,218], DK=[52,60,66], LT=[255,226,160];
let flip=null;
// the four outward faces at offset w: [face, sign of its axis]
const SIDES=(H,w)=>{ const {face}=H; return [face('x',w),face('z',w),flip(face('x',-w)),flip(face('z',-w))]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,R,J,BURNT,GLASS,WARM,CONC}=H; GLASS.splice(0,GLASS.length,[74,104,108],[96,126,126],[56,84,90],[122,146,142],[46,68,76]); const RK=H.frKit||(H.frKit=FR(H)); flip=RK.flip;
  const conc={tw:2.3,th:.72,cols:BC,mt:m.any};
  const L=[],Q=[],P=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // one office storey on one face: a row of cast concrete shells, each a deep funnel with bevelled corners round a window set to one side of
  // its middle, left and right by turns from storey to storey
  const quad=(P,q)=>{ const p=[]; for(let i=1;i<P.length-1;i++) p.push(...P[0],...P[i],...P[i+1],...P[0],...P[i+1],...P[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return [g,q]; };
  const pod=(F,s,y,w,h,side,{burnt=0,d=.62,G=L}={})=>{ const X=(u,v,k)=>RK.P3(F,u,v,k), o=[s-w/2+.06,s+w/2-.06,y+.05,y+h-.05], c=s+side*w*.07, n=[c-w*.34,c+w*.34,y+h*.22,y+h*.84], b=.5, b2=.22, cols=burnt?BURNT:FIN;
    const oct=([a,e,c0,c1],k,q)=>[[a+k,c0],[e-k,c0],[e,c0+k],[e,c1-k],[e-k,c1],[a+k,c1],[a,c1-k],[a,c0+k]].map(([u,v])=>X(u,v,q)), O=oct(o,b,d), N=oct(n,b2,.02), B=oct(o,b,-.1); for(let i=0;i<8;i++){ const j=(i+1)%8; G.push(quad([O[i],O[j],N[j],N[i]],shade(pick(cols),.07)),quad([B[i],B[j],O[j],O[i]],shade(pick(cols),.07))); }
    [[o[0],o[1],o[2],o[2]+.12],[o[0],o[1],o[3]-.12,o[3]],[o[0],o[0]+.12,o[2],o[3]],[o[1]-.12,o[1],o[2],o[3]]].forEach(([a,e,u,v],k)=>F.bb(G,a+(k<2?b:0),e-(k<2?b:0),u+(k>1?b:0),v-(k>1?b:0),d-.1,d+.05,shade(cols[2%cols.length],.05)));
    F.bx(n[0]-.1,n[1]+.1,n[2]-.1,n[3]+.1,-.1,.04,m.black); if(!burnt){ const mm=(n[0]+n[1])/2,t=n[2]+(n[3]-n[2])*.68; [[n[0],mm-.05],[mm+.05,n[1]]].forEach(([a,e])=>{ F.bb(P,a+.06,e,n[2]+.06,t-.04,.04,.12,shade(pick(R()<.12?WARM:GLASS),.35)); F.bb(P,a+.06,e,t+.04,n[3]-.06,.04,.12,shade(pick(GLASS),.35)); }); } };
  const storey=(F,i,s0,s1,{burnt=0,top=null}={})=>{ const y=lv(i),tm=top?Math.min(top(s0),top(s1),top((s0+s1)/2)):1e9; if(tm<y+1.2) return; const n=Math.max(1,Math.round((s1-s0)/3.05)),e=(s1-s0)/n;
    F.bx(s0,s1,y,Math.min(tm,y+FH),-.6,-.1,burnt?m.rub:m.slab); for(let k=0;k<n;k++){ if(burnt&&(tm<y+FH-.6||R()<.2)){ skin(F,s0+k*e,s0+(k+1)*e,y,Math.min(tm,y+FH),{...conc,cols:BURNT,th:1.4,top}); continue; } pod(F,s0+(k+.5)*e,y+.02,e,FH-.04,(k+i)%2?1:-1,{burnt}); } };
  // enamel mural on the tall tower: quarter rings of colour in square tiles
  const mural=(F,s0,s1,y0,y1)=>{ const G=[],n=Math.round((s1-s0)/.55),r=Math.round((y1-y0)/.55),w=(s1-s0)/n,h=(y1-y0)/r; for(let i=0;i<n;i++) for(let j=0;j<r;j++){ const hf=Math.floor(j/(r/2)),u=(hf%2?n-i-.5:i+.5)/n,v=((j%(r/2))+.5)/(r/2),k=Math.floor(Math.hypot(u,v*(r/2)*h/(n*w))*4.4); F.bb(G,s0+i*w+.025,s0+(i+1)*w-.025,y0+j*h+.025,y0+(j+1)*h-.025,.1,.3,shade(ART[(k+hf*2)%6],.08)); } mesh(G); [[s0-.14,s1+.14,y0-.14,y0],[s0-.14,s1+.14,y1,y1+.14],[s0-.14,s0,y0,y1],[s1,s1+.14,y0,y1]].forEach(a=>F.bb(L,...a,0,.42,shade(FIN[2],.04))); };
  // stair tower: concrete shaft with a vertical slit on each face, crown with louvres
  const tower=(sx,sz,top,{burnt=0,ragged=null,team=0}={})=>{ const x=sx*TC,z=sz*TC,x0=x-TH,x1=x+TH,z0=z-TH,z1=z+TH; bx(x0,x1,0,top,z0,z1,burnt?m.rub:m.slab);
    [face('x',x1),face('z',z1),flip(face('x',x0)),flip(face('z',z0))].forEach((F,k)=>{ const c=F.ax==='x'?z:x, t=ragged?(s=>ragged(s,k)):null; const gr=0; skin(F,c-TH,c+TH,gr,top,{...conc,cols:burnt?BURNT:BC,tw:1.4,holes:[[c-.45,c+.45,Math.max(3,gr),top-3.4]],top:t}); if(!burnt) [-1.35,1.35].forEach(o=>{ for(let y=gr;y<top-3.3;y+=2.2) F.bb(L,c+o-.2,c+o+.2,y+.02,Math.min(top-3.2,y+2.18),0,.5,shade(pick(FIN),.06)); });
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
  return {RK,pod,mural,conc,L,Q,lampAt,flush,storey,tower,lobby,soffit,crane};
}
// stretches of face at half width w that are outside the corner towers
const RUNS=w=>w>=TC+TH-.05?[[-w,w]]:[[-(TC-TH),TC-TH]];

registerBuilding({ id:'fr-office-brutalist', name:'Prefecture', role:'Office jobs for citizens · 3 × 3 tiles', dist:142, ty:24, seed:1081,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,unit,pipe,R,J,GLASS,WARM}=H;
  const {RK,mural,conc,L,Q,lampAt,flush,storey,tower,lobby,soffit}=kit(H);
  lobby(); for(let i=1;i<=NS;i++) soffit(i);
  for(let i=1;i<=NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach((F,k)=>RUNS(w).forEach(([a,b])=>storey(F,i,a,b))); }
  RK.hsign(face('x',W(NS)+.1),0,RF+2.1,'PRÉFECTURE',{size:1.85,bg:RK.SIGNBURG,pad:.6});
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
  mural(face('x',TC+TH),-TC-1.95,-TC+1.95,RF+4.2,RF+11);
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
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,CONC,trim}=H; const {RK,lobby,tower,crane,flush,storey}=kit(H); const G=[]; const wN=W(NS);
  bx(-wN,wN,0,.4,-wN,wN,m.slab); lobby({glass:0});
  TW.forEach(([sx,sz,t])=>{ const x=sx*TC,z=sz*TC,h=RF-2; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.slab); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,.4,h,{tw:1.4,th:1.5,cols:CONC,mt:m.any}); }); bb(G,x-TH-.3,x+TH+.3,h,h+1.2,z-TH-.3,z+TH+.3,[196,150,92]); });
  for(let i=1;i<=6;i++){ const w=W(i),y=lv(i); bx(-w,w,y-.05,y+.5,-w,w,m.slab); const P=[]; for(let s=-w+.6;s<w;s+=2.4) [[w-.5,s],[-w+.5,s],[s,w-.5],[s,-w+.5]].forEach(([x,z])=>{ if(i===1||Math.abs(x)>W(i-1)-.3||Math.abs(z)>W(i-1)-.3) bb(P,x-.08,x+.08,i===1?0.4:lv(i-1)+.5,y-.05,z-.08,z+.08,[200,186,140]); }); if(P.length) mesh(P);
    for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,y+FH-.05,z-.25,z+.25,shade(pick(CONC),.1))); }
  { const w=W(7),y=lv(7); bx(-w,0,y-.05,y+.5,-w,w,m.slab); }
  SIDES(H,W(1)).forEach(F=>[[-(TC-TH),TC-TH]].forEach(([a,b])=>storey(F,1,a,b)));
  crane(0,0,RF+12,7,15); mesh(G); flush(); siteboard(W(1)+.4,5,.4);
},

// 3: every storey closed but the top one, fins still going on the street front, roof lantern only a frame
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,CONC,trim,glaze}=H; const {RK,lobby,tower,flush,storey,L,soffit}=kit(H); const wN=W(NS);
  bx(-wN,wN,0,.3,-wN,wN,m.slab); lobby(); for(let i=1;i<=NS;i++) soffit(i);
  for(let i=1;i<NS;i++){ const w=W(i); bx(-w+.6,w-.6,lv(i),lv(i+1),-w+.6,w-.6,m.black); SIDES(H,w).forEach((F,k)=>RUNS(w).forEach(([a,b])=>{ if(k===0&&i>=5){ F.bx(a,b,lv(i),lv(i)+1.0,-.4,0,m.slab); if(i===5) storey(F,i,a,0); return; } storey(F,i,a,b); })); }
  { const w=W(NS),y=lv(NS); bx(-w,w,y-.05,y+.5,-w,w,m.slab); bx(-w,w,RF-.4,RF,-w,w,m.slab); const G=[]; for(let s=-w+.3;s<w;s+=2.9) [[w-.2,s],[-w+.2,s],[s,w-.2],[s,-w+.2]].forEach(([x,z])=>bb(G,x-.25,x+.25,y+.5,RF-.4,z-.25,z+.25,shade(pick(CONC),.1))); mesh(G); }
  TW.forEach(([sx,sz,t],k)=>tower(sx,sz,k===1?t-6:t));
  // facade cradle hung from roof outriggers on the street front, fixing the last fins
  { const G=[],xc=W(5)+1.0,y=lv(5)+.6; [-4,4].forEach(z=>{ bb(G,W(NS)-3,W(NS)+1.15,RF,RF+.35,z-.15,z+.15,[222,160,38]); G.push([H.bg([xc,RF,z],[xc,y+1.2,z],.03,.03,4),[50,50,50]]); }); bb(G,xc-.4,xc+.4,y,y+.15,-4.6,4.6,[150,152,150]); for(const h of [.6,1.1]) bb(G,xc+.32,xc+.4,y+h,y+h+.07,-4.6,4.6,[222,160,38]); [-4.6,0,4.6].forEach(z=>bb(G,xc-.4,xc+.4,y,y+1.2,z-.04,z+.04,[222,160,38])); mesh(G); }
  siteboard(W(1)+.4,5,.3); flush();
},

// 1: burnt shell: storeys gutted and blown, a cantilever snapped and hanging, roof gone, towers standing
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim,at,GEO}=H; const {RK,pod,lobby,tower,flush,storey}=kit(H); const wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub); lobby({glass:0,burnt:1});
  const top=(s,k)=>k===0?RF-2-Math.max(0,s+4)*1.3-Math.abs(Math.sin(s*.7))*3:k===1?RF-1-Math.max(0,s+2)*.9-Math.abs(Math.sin(s*.5))*3:RF-1-Math.abs(Math.sin(s*.4+k))*4;
  { const G=[]; for(let i=1;i<=NS;i++){ const w=W(i)-.6; for(let x=-w;x<w-.5;x+=3) for(let z=-w;z<w-.5;z+=3){ const c=x+z,keep=i<=2?R()>.08:i<=4?c<6-i&&R()>.2:i<=6?c<-12+ (6-i)*4&&R()>.3:c<-20&&R()>.4; if(!keep) continue; const tilt=i>2&&R()<.25; G.push([at(GEO(Math.min(3,w-x)-.1,.45,Math.min(3,w-z)-.1),x+Math.min(3,w-x)/2,lv(i)+.2-(tilt?.8:0),z+Math.min(3,w-z)/2,tilt?J(.5):J(.04),0,tilt?J(.5):J(.04)),shade(pick(BURNT),.3)]); } } mesh(G); }
  for(let i=1;i<=NS;i++){ const w=W(i); SIDES(H,w).forEach((F,k)=>{ RUNS(w).forEach(([a,b])=>{ const n=Math.max(1,Math.round((b-a)/4.35)),e=(b-a)/n; for(let j=0;j<n;j++) storey(F,i,a+j*e,a+(j+1)*e,{burnt:1,top:s=>top(s,k)}); }); RUNS(w).forEach(([a0,b0])=>{ const n=Math.max(1,Math.round((b0-a0)/4.35)),e=(b0-a0)/n; for(let j=0;j<n;j++){ const a=a0+j*e,b=a+e; if(Math.min(top(a,k),top(b,k),top((a+b)/2,k))>=lv(i)+1.2) { F.bx(a,b,lv(i)-.05,lv(i)+.45,-2.2,-.1,m.rub); const c=(a+b)/2; F.bx(c-.35,c+.35,i>1?lv(i-1):0,lv(i),-2.4,-1.7,m.rub); } } }); }); }
  // the snapped corner of the top storeys hangs down the street front
  { const G=[]; for(let k=0;k<3;k++){ const y=lv(5+k)-3-k*2.4; G.push([at(GEO(1.2,3.6,7-k*1.2),W(4+k)-.2,y,7-k,0,0,-.5-k*.12),shade(pick(BURNT),.3)]); } mesh(G); }
  TW.forEach(([sx,sz,t],k)=>{ const h=k===1?t-9:k===0?RF-7:t-3; tower(sx,sz,h,{burnt:1,ragged:(s,f)=>h-Math.abs(Math.sin(s*1.7+f))*4}); });
  trim(face('x',TC+TH),-TC-2,-TC+2,RF-9,.45);   // cast shells torn off the front lean on the heap, the name board among them
  { const n0=H.root.children.length,lay=(x,y,z,rx,ry,rz,fn)=>{ const k=H.root.children.length,g=H.group(x,y,z); fn(); const add=H.root.children.slice(k).filter(o=>o!==g); add.forEach(o=>g.add(o)); g.rotation.set(rx,ry,rz); }; [[14.6,1.5,-7,.2,.3,-.5],[15.4,1.2,2,-.2,-.2,-.7],[14.4,2.6,6.5,.1,.5,-.35],[4,1.6,15.2,-.6,-1.2,0]].forEach(([x,y,z,a,b,c])=>lay(x,y,z,a,b,c,()=>{ const G=[]; pod(face('x',0),0,0,3,4.2,1,{burnt:1,G}); mesh(G); })); lay(15.6,3.4,-3.2,.12,.1,.5,()=>RK.hsign(face('x',0),0,0,'PRÉF',{size:1.85,bg:[70,28,34],q:[150,142,126],frame:[120,112,98]})); }
  lift(H,()=>rubble(-wN+1,wN-1,-wN+1,wN-1,3.6,240,{ember:.08})); flush();
},

// 2: low heap with two tower stumps and a slab edge
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,BURNT,skin,shade,pick,mesh,bb}=H; const {pod}=kit(H), wN=W(NS);
  scorch(-wN,wN,-wN,wN); bx(-wN,wN,0,.3,-wN,wN,m.rub);
  lift(H,()=>rubble(-wN+.5,wN-.5,-wN+.5,wN-.5,7.6,620));
  [[1,-1,10.4],[-1,-1,8.2],[-1,1,5.4]].forEach(([sx,sz,h])=>{ const x=sx*TC,z=sz*TC; bx(x-TH,x+TH,0,h,z-TH,z+TH,m.rub); [face('x',x+TH),face('z',z+TH)].forEach(F=>{ const c=F.ax==='x'?z:x; skin(F,c-TH,c+TH,0,h,{tw:1.4,th:1.5,cols:BURNT,mt:m.any,top:s=>h-Math.abs(Math.sin(s*2.1))*2.4}); }); });
  { const G=[]; pod(face('x',11.5),2,3.2,3,4.2,1,{burnt:1,G}); pod(face('x',11.5),5.1,3.0,3,4.2,-1,{burnt:1,G}); mesh(G); }
  broken(face('x',W(1)),-10,10,s=>2.4+Math.abs(Math.sin(s*.4))*2);
}});
}
