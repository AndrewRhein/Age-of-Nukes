// Chinese twin-slab office (cn-office-atrium), 3 × 3 tiles: the same plan as `office-atrium`. Kept: a tall and a lower office slab
// joined by a glass atrium roof that slopes down to the street, the tall lift core with its mast, the low pavilion in the corner.
// Chinese: the 1990s city tower with an old-capital crown. White tile panels with red window fins, grey-green tiled eaves round both
// slabs, a hip-and-gable pavilion roof on the core and on the corner pavilion, a gate frame (大厦) at the atrium doors, tall roof
// characters on the lower slab and a row of solar water heaters behind them.
{
// ---------- shared by every state (metres) ----------
const GF=5.2, FH=3.9;                               // ground storey, upper storey
const lvl=i=>i?GF+(i-1)*FH:0;                        // floor level of storey i (0 = ground)
const NN=13, NS=8;                                   // storeys: tall north slab, lower south slab
const EN=lvl(NN), ES=lvl(NS);                        // roof decks: 52.0 and 32.5
const N={x0:-17,x1:17,z0:-15,z1:-5.5};               // tall slab
const S={x0:-17,x1:5,z0:5.5,z1:15};                  // lower slab
const C={x0:-17,x1:-11,z0:-5.5,z1:5.5,h:58.5};       // lift and stair core, closes the atrium at the back
const P={x0:5,x1:17,z0:5.5,z1:15,h:9.6};             // front pavilion
const A={xa:-11,ya:ES+.4,xb:17,yb:6.6};              // atrium glass roof: top edge at the core, foot at the street
const ys=x=>A.ya+(x-A.xa)*(A.yb-A.ya)/(A.xb-A.xa);   // glass height over x
const xs=y=>A.xa+(y-A.ya)*(A.xb-A.xa)/(A.yb-A.ya);   // x where the glass reaches height y
const STONE=[[232,233,225],[222,224,216],[240,240,233],[214,217,210],[228,229,221]];
const WT=[226,230,230], DK=[52,60,66], LT=[255,226,160], FIN=[128,36,29];
// every tiled roof, shared by all states
const roofs=K=>{ const g={cols:K.GREEN_TILE}; return {
  tall:{...N,y:EN,h:1.7,run:1.5,over:.85,lift:1.1,flare:.2,kind:'skirt',...g},
  low:{...S,y:ES,h:1.5,run:1.4,over:.85,lift:1,flare:.2,kind:'skirt',...g},
  core:{x0:C.x0,x1:C.x1,z0:C.z0,z1:C.z1,y:C.h,h:3.4,over:.95,lift:1,tw:.9,th:1,kind:'hipgable',ax:'z',brackets:1,...g},
  pav:{x0:P.x0+1.0,x1:P.x1,z0:P.z0+1.0,z1:P.z1,y:P.h,h:3.3,over:1.0,lift:.9,tw:.9,th:.95,kind:'hipgable',ax:'x',brackets:1,...g}}; };
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,lattice,GLASS,WARM,R,J,BURNT}=H;
  const stone={tw:2.3,th:1.45,cols:STONE,mt:m.any};
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };

  // office facade: per storey a stone spandrel band and a ribbon of glass; fins every few panes; lo(y) trims the start
  const facade=(F,s0,s1,from,to,{fins=1.4,blades=0,lo=null,ground=1}={})=>{
    for(let f=from;f<to;f++){ const y=lvl(f),h=f?FH:GF,w0=y+(f?1.1:.55),w1=y+h-.3; let a=s0; if(lo){ a=Math.max(s0,lo(y+h+1.2)); if(a>s1-1.5) continue; }
      const nx=Math.max(1,Math.round((s1-a-.6)/1.4));
      if(f||ground) glaze(F,a+.3,s1-.3,w0,w1,nx,f?1:2,{warm:f?.12:.22,fr:0});
      skin(F,a,s1,w1,y+h+(f+1<to||!f?1.1:.05),{...stone,th:1.45});                  // spandrel above the ribbon
      F.bb(L,a,s1,w1-.06,w1+.08,0,.42,shade(WT,.06)); F.bb(L,a,s1,w0-.12,w0+.02,0,.5,shade(WT,.06));   // head and sill
      if(fins) for(let s=a+.3+fins;s<s1-.4;s+=fins) F.bb(L,s-.1,s+.1,w0,w1,0,.5,shade(FIN,.12));
      if(blades&&f) for(let k=0;k<3;k++) F.bb(L,a+.2,s1-.2,w1-.3-k*.42,w1-.22-k*.42,.5,1.0,shade([150,166,156],.08));
    }
    if(from===0&&!lo) skin(F,s0,s1,.02,.55,stone);
  };
  // flat roof: deck tiles, parapet in stone, coping
  const roofdeck=(x0,x1,z0,z1,y)=>{ bx(x0,x1,y-.2,y+.1,z0,z1,m.deck); const G=[]; for(let x=x0+.5;x<x1-1.4;x+=2.4) for(let z=z0+.5;z<z1-1.4;z+=2.4) bb(G,x,x+2.3,y+.1,y+.18,z,z+2.3,shade([98,100,102],.22)); mesh(G);
    [[x0,x1,z0,z0+.45],[x0,x1,z1-.45,z1],[x0,x0+.45,z0,z1],[x1-.45,x1,z0,z1]].forEach(q=>bx(q[0],q[1],y,y+1.2,q[2],q[3],m.slab)); bb(L,x0-.15,x1+.15,y+1.2,y+1.4,z0-.15,z0+.6,shade(WT,.05)); bb(L,x0-.15,x1+.15,y+1.2,y+1.4,z1-.6,z1+.15,shade(WT,.05)); bb(L,x0-.15,x0+.6,y+1.2,y+1.4,z0,z1,shade(WT,.05)); bb(L,x1-.6,x1+.15,y+1.2,y+1.4,z0,z1,shade(WT,.05)); };
  // glass roof between two points in x/y, across z: panes, black backing, white rafters, transoms
  const slopeGlass=(xa,ya,xb,yb,z0,z1,{rows=24,cols=8,upto=1,warm=.05,ribs=1,panes=1}={})=>{ const dx=xb-xa,dy=yb-ya,l=Math.hypot(dx,dy),an=Math.atan2(dy,dx),nx=-dy/l*(dx>0?1:-1),ny=Math.abs(dx/l),du=l/rows,dw=(z1-z0)/cols,G=[],B=[];
    const put=(g,t,o,z)=>{ g.rotateZ(an); g.translate(xa+dx*t+nx*o,ya+dy*t+ny*o,z); return g; };
    if(panes){ for(let i=0;i<rows;i++){ if((i+.5)/rows>upto) continue; for(let j=0;j<cols;j++) G.push([put(GEO(du-.16,.1,dw-.16),(i+.5)/rows,.16,z0+(j+.5)*dw),shade(pick(R()<warm?WARM:GLASS),.4)]); } if(G.length) mesh(G,m.pane); add(put(GEO(l*Math.min(1,upto+.02),.12,z1-z0),Math.min(1,upto+.02)/2,0,(z0+z1)/2),m.black); }
    if(ribs){ for(let j=0;j<=cols;j++) B.push([put(GEO(l,.5,.26),.5,.32,z0+j*dw),shade(WT,.05)]); for(let i=0;i<=rows;i+=4) B.push([put(GEO(.22,.34,z1-z0),i/rows,.3,(z0+z1)/2),shade(WT,.05)]); mesh(B); } };
  // vertical glass under the slope, on a z wall, x from a to b, from y0 up to the glass
  const sideGlass=(z,a,b,y0,sg)=>{ const F=face('z',z),n=Math.round((b-a)/1.4),w=(b-a)/n,G=[],K=[]; for(let i=0;i<n;i++){ const s=a+i*w,top=ys(s+w)-.25; if(top<y0+.4) continue; F.bx(s,s+w,y0,top,-.05*sg,.05*sg,m.black); for(let y=y0;y<top-.2;y+=1.75){ const e=Math.min(top,y+1.75); (sg>0?F.bb(G,s+.09,s+w-.09,y+.09,e-.09,.05,.12,shade(pick(R()<.06?WARM:GLASS),.4)):F.bb(G,s+.09,s+w-.09,y+.09,e-.09,-.12,-.05,shade(pick(GLASS),.4))); } sg>0?F.bb(K,s-.09,s+.09,y0,top,0,.3,shade(WT,.05)):F.bb(K,s-.09,s+.09,y0,top,-.3,0,shade(WT,.05)); } if(G.length) mesh(G,m.pane); mesh(K); };
  // concrete frame of a slab: floor plates and columns, up to storey `to`; ragged(x) can cut it per bay
  const cframe=(x0,x1,z0,z1,to,{cols=CONC,step=6,ragged=null,inset=.3}={})=>{ const G=[],nb=Math.max(1,Math.round((x1-x0)/step)),e=(x1-x0)/nb,zz=[z0+inset,(z0+z1)/2,z1-inset];
    for(let i=0;i<nb;i++){ const a=x0+i*e,b=a+e,top=ragged?Math.min(to,ragged((a+b)/2)):to; for(let f=1;f<=top;f++){ const y=lvl(f); bb(G,a,b+.01,y-.38,y,z0,z1,shade(pick(cols),.18)); } }
    for(let i=0;i<=nb;i++){ const x=Math.min(x1-.3,Math.max(x0+.3,x0+i*e)),top=ragged?Math.min(to,Math.max(ragged(x-1),ragged(x+1))):to; zz.forEach(z=>{ for(let f=0;f<top;f++) bb(G,x-.3,x+.3,lvl(f),lvl(f+1)-.38,z-.3,z+.3,shade(pick(cols),.15)); }); }
    mesh(G); };
  // tower crane: mast, jib along x, counter jib, cab, hook
  const crane=(x,z,h,j0,j1)=>{ const G=[],Y=[222,160,38]; lattice(G,[x,.6,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); lattice(G,[x-j0,h+1.1,z],[x+j1,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); G.push([bg([x,h+5.4,z],[x+j1*.75,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-j0+.8,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>G.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(G,x-1.6,x+1.6,.6,1.1,z-1.6,z+1.6,[150,148,140]); mesh(G);
    bx(x-j0,x-j0+2,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(x+1,x+2.3,h-1.2,h-.3,z+.8,z+2.1,m.signG); const hx=x+j1*.6; bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); bar([hx,h+.2,z],[hx,h-14,z],.05,m.dark,4); bx(hx-.45,hx+.45,h-14.8,h-14,z-.3,z+.3,m.yel); };
  const bar=(a,b,r,mt,s)=>H.bar(a,b,r,mt,s);
  // burnt facade: sooted spandrel strips per storey up to top(s), glass gone, a few panels hanging loose
  const burnt=(F,s0,s1,top,{seg=2.3}={})=>{ const G=[],n=Math.max(1,Math.round((s1-s0)/seg)),e=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*e,t=top(a+e/2);
      for(let f=0;lvl(f)<t;f++){ const y=lvl(f),h=f?FH:GF,y0=y+h-.3,y1=Math.min(t,y+h+1.1); if(y1-y0<.3||R()<.1) continue; const q=shade(pick(BURNT),.35);
        if(R()<.07){ const g=GEO(e-.1,1.4,.3); g.rotateX(F.ax==='x'?0:.5); g.rotateZ(F.ax==='x'?.5:0); const c=a+e/2,yy=y0-.6; F.ax==='x'?g.translate(F.p+.6,yy,c):g.translate(c,yy,F.p+.6); G.push([g,q]); }
        else F.bb(G,a+.05,a+e-.05,y0,y1,0,.32+R()*.1,q); }
      if(R()<.4) F.bb(G,a-.08,a+.08,.3,t*(.5+R()*.4),0,.4,shade(BURNT[2],.2)); }
    if(G.length) mesh(G); };
  return {stone,L,Q,lampAt,flush,facade,roofdeck,slopeGlass,sideGlass,cframe,crane,burnt};
}

registerBuilding({ id:'cn-office-atrium', name:'Twin Slab Tower Office', role:'Office jobs for citizens · 3 × 3 tiles', dist:152, ty:29, seed:1051,

build(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,unit,pipe,R,J}=H;
  const K=CN(H), RF=roofs(K); const {stone,L,Q,lampAt,flush,facade,roofdeck,slopeGlass,sideGlass}=kit(H);
  // ---------- tall north slab ----------
  { block(N.x0,N.x1,N.z0,N.z1,0,EN,m.slab); const FX=face('x',N.x1),FI=face('z',N.z1),BZ=flip(face('z',N.z0)),BX=flip(face('x',N.x0));
    facade(FI,C.x1,N.x1-.2,0,NN,{lo:xs}); facade(BZ,N.x0+.2,N.x1-.2,0,NN);
    // sunlit end wall: stone with a glazed slot and short sun blades
    { const c=(N.z0+N.z1)/2; for(let f=0;f<NN;f++){ const y=lvl(f),h=f?FH:GF; glaze(FX,c-2.4,c+2.4,y+(f?.6:.5),y+h-.3,3,f?2:2,{warm:.14,fr:0}); if(f) for(let k=0;k<2;k++) FX.bb(L,c-2.7,c+2.7,y+h-.42-k*.5,y+h-.32-k*.5,.5,1.2,shade(WT,.05)); FX.bb(L,c-2.7,c+2.7,Math.max(0,y-.05),y+.12,0,.6,shade(WT,.05)); }
      skin(FX,N.z0+.1,c-2.6,.02,EN,stone); skin(FX,c+2.6,N.z1-.1,.02,EN,stone); [c-2.7,c+2.7].forEach(s=>FX.bb(L,s-.12,s+.12,.3,EN,0,.55,shade(WT,.05))); }
    skin(BX,N.z0+.1,N.z1-.1,.02,EN,stone);
    // tiled eave round the flat roof, plant and the window-cleaning crane inside it
    { const y=K.tileroof(RF.tall).top; unit(-5,y,-10.2,3.4,1.5,4.0,2); unit(1,y,-10.2,2.6,1.4,3.2); unit(6.4,y,-10.2,3.2,1.5,4.0,2);
      const x=12, G=[]; bb(G,x-1.1,x+1.1,y,y+.9,-12.6,-7.9,[210,214,214]); bb(G,x-.5,x+.5,y+.9,y+3.0,-10.7,-9.7,[224,170,40]); G.push([bg([x,y+2.8,-10.2],[x+4.4,y+3.8,-10.2],.22,.16,6),[224,170,40]]); mesh(G); } }

  // ---------- lower south slab: street facade with sun blades, solar on the roof ----------
  { block(S.x0,S.x1,S.z0,S.z1,0,ES,m.slab); const FZ=face('z',S.z1),FX=face('x',S.x1),BX=flip(face('x',S.x0));
    facade(FZ,S.x0+.2,S.x1-.2,0,NS,{blades:1,fins:2.8});  facade(FX,S.z0+.2,S.z1-.2,0,NS,{fins:0}); facade(BX,S.z0+.2,S.z1-.2,0,NS,{fins:0});
    { const y=K.tileroof(RF.low).top; K.solarheater(-7.6,y,8.8,{n:4,turn:-PI/2,w:2.5}); K.solarheater(-7.6,y,11.8,{n:4,turn:-PI/2,w:2.5}); unit(-14,y,8.2,2,1.2,2); K.roofsign(face('x',S.x1-1.5),(S.z0+S.z1)/2,y,'大厦',{size:3.3}); }
    // street door with canopy and lamps on the shaded front
    { const d=-8; FZ.bx(d-1.6,d+1.6,.1,3.2,0,.25,m.black); const G=[]; FZ.bb(G,d-1.5,d-.05,.15,3.1,.2,.32,[96,140,150]); FZ.bb(G,d+.05,d+1.5,.15,3.1,.2,.32,[96,140,150]); mesh(G,m.pane); K.pent(FZ,d-2.8,d+2.8,3.7,1.5,{h:.8,cols:K.GREEN_TILE}); lampAt(FZ,d-2.2,3.3); lampAt(FZ,d+2.2,3.3); } }

  // ---------- core: stone shaft with a stair slot, team band and a mast ----------
  { block(C.x0,C.x1,C.z0,C.z1,0,C.h,m.slab); const FX=face('x',C.x1),FZ=face('z',C.z1),BX=flip(face('x',C.x0));
    skin(FX,C.z0+.1,C.z1-.1,ES,C.h,{...stone,holes:[[-1.4,1.4,ES+1,C.h-3]]}); glaze(FX,-1.3,1.3,ES+1.2,C.h-3.2,2,14,{warm:.2}); [-1.55,1.55].forEach(s=>FX.bb(L,s-.12,s+.12,ES+1,C.h-3,0,.5,shade(WT,.05))); skin(FZ,C.x0+.1,C.x1-.1,ES,C.h,{...stone,holes:[[-15,-13,ES+1,C.h-3]]}); glaze(FZ,-14.9,-13.1,ES+1.2,C.h-3.2,2,14,{warm:.2}); [-15.1,-12.9].forEach(s=>FZ.bb(L,s-.12,s+.12,ES+1,C.h-3,0,.5,shade(WT,.05))); skin(BX,C.z0+.1,C.z1-.1,.02,C.h,{...stone,holes:[[-1.4,1.4,2,C.h-3]]}); glaze(BX,-1.3,1.3,2.2,C.h-3.2,2,24,{warm:.2});
    K.tileroof(RF.core); { const mx=-14,mz=0,y=C.h+RF.core.h; L.push([bg([mx,y,mz],[mx,C.h+8.5,mz],.2,.1,6),[200,204,206]]); [5.6,7].forEach(h=>L.push([bg([mx,C.h+h,mz-1],[mx,C.h+h,mz+1],.06,.06,4),[200,204,206]])); add(new THREE.SphereGeometry(.26,8,6),m.lamp,mx,C.h+8.6,mz); } }

  // ---------- the atrium: sloping glass roof down to the street, glass sides, entrance front ----------
  { slopeGlass(A.xa,A.ya,A.xb,A.yb,C.z0+.02,C.z1-.02,{rows:26,cols:8});
    sideGlass(S.z0,S.x1,A.xb,P.h,1);
    // eaves beam along the glass on the free side and a ridge cap at the core
    { const G=[]; [[S.x1-.1,ys(S.x1)],[A.xb,A.yb]].reduce((a,b)=>(G.push([bg([a[0],a[1]+.3,S.z0+.15],[b[0],b[1]+.3,S.z0+.15],.22,.22,6),shade(WT,.05)]),b)); G.push([bg([A.xa,A.ya+.3,C.z0],[A.xa,A.ya+.3,C.z1],.3,.3,6),shade(WT,.05)]); mesh(G); }
    // street front: glass wall, revolving door, canopy, lamps
    { const F=face('x',A.xb),z0=C.z0+.05,z1=C.z1-.05; glaze(F,z0,z1,.35,A.yb-.2,8,3,{warm:.3});  add(cy(1.45,1.45,2.6,16),m.pane,A.xb+.3,1.45,0); add(cy(1.55,1.55,.18,16),m.steel,A.xb+.3,2.84,0); K.paifang(F,-3.8,3.8,4.6,{d:1.3,text:'大厦',over:.5,r:.36}); K.lanterns(F,[-4.7,4.7],3.6,{r:.42,d:.8}); bx(A.xb,A.xb+2.2,0,.12,z0,z1,m.slab); } }

  // ---------- front pavilion: two storeys of glass between stone piers ----------
  { block(P.x0,P.x1,P.z0,P.z1,0,P.h,m.slab); const FX=face('x',P.x1),FZ=face('z',P.z1),y=P.h;
    [[FX,P.z0,P.z1],[FZ,P.x0,P.x1]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/3.4),e=(b-a)/n; for(let i=0;i<n;i++){ glaze(F,a+i*e+.45,a+(i+1)*e-.45,.4,4.9,2,2,{warm:.22,fr:0}); glaze(F,a+i*e+.45,a+(i+1)*e-.45,5.6,y-.6,2,2,{warm:.18,fr:0}); } for(let i=0;i<=n;i++){ const s=a+i*e; F.bb(L,s-.4,s+.4,0,y-.6,0,.4,shade(K.RED[0],.08)); } F.bb(L,a,b,4.9,5.6,0,.45,shade(STONE[2],.08)); skin(F,a,b,y-.6,y,stone); });
    bx(P.x0,P.x1,y-.2,y+.1,P.z0,P.z1,m.deck); K.tileroof(RF.pav); }
  { const FX=face('x',P.x1),FZ=face('z',P.z1);
    lampAt(FX,P.z0+3.4,4.5); lampAt(FX,P.z1-3.4,4.5); FZ.bx(13.2,15.6,.05,3,.05,.25,m.black); FZ.bb(L,12.8,16,3.2,3.45,0,1.6,[96,100,104]); }

  // ---------- downpipes, entrance slab, grass tufts ----------
  pipe(L,[[S.x1+.3,ES-.2,S.z1+.3],[S.x1+.3,P.h+.1,S.z1+.3]],.13,WT);
  flush();
},

// 1: dug and poured: raft slab, both lift cores started, first columns, rebar and formwork
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,CONC,PRIMER,YEL,cy,add}=H; const {cframe}=kit(H); const G=[];
  bx(-17.4,17.4,0,.6,-15.4,15.4,m.slab);
  [[C.x0,C.x1,C.z0,C.z1,7.2],[N.x0+4,N.x0+9,N.z0+1,N.z1-1,5.6]].forEach(([a,b,c,d,h])=>{ bx(a,b,.6,h,c,d,m.slab); const F=face('x',b),Z=face('z',d); skin(F,c+.1,d-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(Z,a+.1,b-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); for(let x=a+.3;x<b;x+=.6) bb(G,x-.04,x+.04,h,h+1.4,c+.3,c+.38,[120,70,48]); });
  // first storey columns on both slabs, formwork on the ground floor
  [[N.x0,N.x1,N.z0,N.z1],[S.x0,S.x1,S.z0,S.z1]].forEach(([a,b,c,d])=>{ for(let x=a+.6;x<=b-.5;x+=5.6) [c+.6,(c+d)/2,d-.6].forEach(z=>{ bb(G,x-.3,x+.3,.6,4.6,z-.3,z+.3,shade(pick(CONC),.12)); for(let k=0;k<4;k++) bb(G,x-.25+(k%2)*.44,x-.19+(k%2)*.44,4.6,5.6,z-.25+(k>>1)*.44,z-.19+(k>>1)*.44,[120,70,48]); }); });
  for(let x=P.x0+1;x<P.x1;x+=2.4) bb(G,x,x+2.2,.6,1.0,P.z0+1,P.z0+3.4,shade([196,150,92],.2));
  for(let i=0;i<8;i++) bb(G,2,10,.6+(i>>1)*.3,.85+(i>>1)*.3,-2+(i%2)*.5,-1.6+(i%2)*.5,shade([120,70,48],.2));
  for(let i=0;i<6;i++) bb(G,-6,1,.6+(i>>1)*.42,.98+(i>>1)*.42,1+(i%2)*.7,1.6+(i%2)*.7,shade(pick(PRIMER),.2));
  [[-17,-15],[17,-15],[-17,15],[17,15]].forEach(([x,z])=>bb(G,x-.14*Math.sign(x)-.12,x-.14*Math.sign(x)+.12,.6,1.8,z-.12,z+.12,YEL));
  mesh(G); siteboard(15.8,10,.6);
},

// 2: concrete frames rising floor by floor, cores ahead of the floors, tower crane in the atrium
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,glaze,siteboard,scaffold,CONC,trim}=H; const {stone,cframe,crane,facade,flush}=kit(H);
  bx(-17.4,17.4,0,.6,-15.4,15.4,m.slab);
  const core=(a,b,c,d,h)=>{ bx(a,b,.6,h,c,d,m.slab); skin(face('x',b),c+.1,d-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',d),a+.1,b-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); bx(a-.2,b+.2,h,h+.5,c-.2,d+.2,m.steel); };
  core(C.x0,C.x1,C.z0,C.z1,lvl(11)); core(N.x0+4,N.x0+9,N.z0+1,N.z1-1,lvl(11)+.2);
  cframe(N.x0,N.x1,N.z0,N.z1,10,{ragged:x=>x>8?8:10}); cframe(S.x0,S.x1,S.z0,S.z1,NS); cframe(P.x0,P.x1,P.z0,P.z1,2,{step:4});
  // first cladding on the lowest storeys of the south slab
  facade(face('z',S.z1),S.x0+.2,-4,0,2,{fins:2.8}); scaffold(face('z',S.z1),-4,4.6,lvl(4));
  { const K=CN(H), RF=roofs(K); K.roofframe({...RF.low,deck:0}); K.roofframe({...RF.pav,y:lvl(2)+.1}); }
  crane(-4,0,lvl(13)+2,8,16); siteboard(16.4,10,.6); flush();
},

// 3: slabs closed in, top storeys of the tall slab still open, atrium steel up and half glazed, pavilion scaffolded
build3(H){
  const K=CN(H), RF=roofs(K);
  const {m,bb,bx,shade,pick,mesh,face,skin,glaze,siteboard,scaffold,CONC,trim,block,unit}=H; const {stone,cframe,facade,roofdeck,slopeGlass,flush,L}=kit(H);
  bx(-17.4,17.4,0,.3,-15.4,15.4,m.slab);
  // tall slab: clad to storey 10, frame above
  { block(N.x0,N.x1,N.z0,N.z1,0,lvl(10),m.slab); const FX=face('x',N.x1),FI=face('z',N.z1),BZ=flip(face('z',N.z0)),BX=flip(face('x',N.x0));
    facade(FI,C.x1,N.x1-.2,0,10,{lo:xs}); facade(BZ,N.x0+.2,N.x1-.2,0,10); skin(FX,N.z0+.1,N.z1-.1,.02,lvl(10),stone); skin(BX,N.z0+.1,N.z1-.1,.02,lvl(10),stone);
    { const c=(N.z0+N.z1)/2; glaze(FX,c-2.4,c+2.4,.5,lvl(10)-.3,3,20,{warm:.14}); }
    cframe(N.x0,N.x1,N.z0,N.z1,NN,{ragged:x=>x<-12?NN:NN}); }
  // south slab finished but no roof plant, scaffold on the end
  { block(S.x0,S.x1,S.z0,S.z1,0,ES,m.slab); const FZ=face('z',S.z1),FX=face('x',S.x1); facade(FZ,S.x0+.2,S.x1-.2,0,NS,{blades:1}); facade(FX,S.z0+.2,S.z1-.2,0,NS,{fins:0}); K.tileroof(RF.low); }
  // core to full height, still grey
  { bx(C.x0,C.x1,0,C.h,C.z0,C.z1,m.slab); skin(face('x',C.x1),C.z0+.1,C.z1-.1,ES,C.h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',C.z1),C.x0+.1,C.x1-.1,EN,C.h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); }
  K.roofframe({...RF.core,part:.35}); K.roofframe({...RF.tall,deck:0,part:.25});
  // atrium: rafters complete, lower half glazed
  slopeGlass(A.xa,A.ya,A.xb,A.yb,C.z0+.02,C.z1-.02,{rows:26,cols:8,upto:0}); slopeGlass(A.xb,A.yb,A.xa,A.ya,C.z0+.02,C.z1-.02,{rows:26,cols:8,upto:.45,ribs:0});
  // pavilion: frame and first glass, scaffold round the corner
  { block(P.x0,P.x1-.6,P.z0,P.z1-.6,0,P.h,m.slab); cframe(P.x0,P.x1,P.z0,P.z1,2,{step:4}); K.roofframe({...RF.pav,part:.5}); const FZ=face('z',P.z1); scaffold(FZ,P.x0+.5,P.x1,P.h); scaffold(face('x',P.x1),P.z0,P.z1-1.6,P.h); }
  siteboard(16.4,-1,.3); flush();
},

// 1: burnt out: roofs gone, frames ragged, glass blown, atrium ribs bent, core still standing
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,GEO,at,bg,trim,R,J}=H; const {cframe,burnt}=kit(H); const G=[];
  scorch(-17.4,17.4,-15.4,15.4); bx(-17.4,17.4,0,.3,-15.4,15.4,m.rub);
  const rN=x=>x<-6?11.6-(x+17)*.15:x<6?7+Math.sin(x)*1.5:5-(x-6)*.25, rS=x=>x<-6?6.4:x<0?4.2:2.6;
  // charred interiors, then the frames over them
  const inner=(x0,x1,z0,z1,r)=>{ for(let x=x0;x<x1-.5;x+=3){ const t=lvl(Math.max(1,Math.floor(Math.min(r(x),r(x+3)))))-1.2; if(t>1) bx(x,Math.min(x1,x+3.05),0,t,z0,z1,m.rub); } };
  inner(N.x0+.8,N.x1-.8,N.z0+.9,N.z1-.9,rN); inner(S.x0+.8,S.x1-.8,S.z0+.9,S.z1-.9,rS);
  cframe(N.x0,N.x1,N.z0,N.z1,NN,{cols:BURNT,ragged:rN}); cframe(S.x0,S.x1,S.z0,S.z1,NS,{cols:BURNT,ragged:rS});
  // what is left of the stone skins: sooted spandrels, every pane blown
  const tN=x=>lvl(Math.max(1,Math.floor(rN(x))))+.6, tS=x=>lvl(Math.max(1,Math.floor(rS(x))))+.6;
  burnt(face('z',N.z1),C.x1,N.x1,tN); burnt(flip(face('z',N.z0)),N.x0,N.x1,tN); burnt(face('x',N.x1),N.z0,N.z1,s=>tN(N.x1)); burnt(face('z',S.z1),S.x0,S.x1,tS); burnt(face('x',S.x1),S.z0,S.z1,s=>tS(S.x1)); burnt(flip(face('x',S.x0)),S.z0,S.z1,s=>tS(S.x0));
  // core: stone shaft burnt, top broken off, a scrap of team band
  { bx(C.x0,C.x1,0,40,C.z0,C.z1,m.rub); broken(face('x',C.x1),C.z0,C.z1,s=>44-Math.abs(s)*1.2,{t:.3}); broken(face('z',C.z1),C.x0,C.x1,s=>42+(s+14)*.8,{t:.3}); trim(face('x',C.x1),-1.8,1.6,30,.45); }
  // atrium: bent white rafters hanging off the core, nothing glazed
  for(let j=0;j<=8;j++){ const z=C.z0+j*(C.z1-C.z0)/8,k=.35+R()*.5,xm=A.xa+(A.xb-A.xa)*k,ym=(A.ya+(A.yb-A.ya)*k)*(.4+R()*.4); G.push([bg([A.xa,A.ya-6,z],[xm,ym,z+J(.6)],.18,.18,4),shade(BURNT[0],.3)]); if(R()<.6) G.push([bg([xm,ym,z],[xm+3+R()*4,.4,z+J(1.6)],.16,.16,4),shade(BURNT[1],.3)]); }
  mesh(G); lift(H,()=>rubble(C.x1+.4,A.xb,C.z0+.2,C.z1-.2,3.2,150,{ember:.08})); lift(H,()=>rubble(P.x0,P.x1,P.z0,P.z1,3.4,130,{ember:.06}));
  // the pavilion roof lies on its broken walls, a torn length of eave still sits on the lower slab
  { const K=CN(H), RF=roofs(K); K.brokenroof({...RF.pav,y:4.9,h:2.6,sag:.8,keep:.5,drop:4.6,brackets:0}); K.brokenroof({...RF.low,x1:-8.5,y:lvl(6)+.3,run:1.4,sag:.3,keep:.55,drop:1}); lift(H,()=>K.tilefall(C.x1+1,A.xb,C.z0,C.z1,70,K.GREEN_TILE,1.6)); }
  broken(face('x',P.x1),P.z0,P.z1,s=>4.5+Math.sin(s)*1.4); broken(face('z',P.z1),P.x0,P.x1,s=>3.5+Math.cos(s*.8)*1.5);
},

// 2: low heap, stump of the core and a few rafters
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,BURNT,bg,shade,mesh,R,J}=H; const {cframe}=kit(H);
  scorch(-17.4,17.4,-15.4,15.4); bx(-17.4,17.4,0,.3,-15.4,15.4,m.rub);
  lift(H,()=>rubble(N.x0,N.x1,N.z0-.2,N.z1+2,7.4,340)); lift(H,()=>rubble(S.x0,S.x1,S.z0-2,S.z1+.2,5.2,240)); lift(H,()=>rubble(C.x1,P.x1,-5.5,5.5,3.6,140)); lift(H,()=>rubble(P.x0,P.x1,P.z0,P.z1,2.6,110));
  bx(C.x0+.4,C.x1-.4,0,9.8,C.z0+.6,C.z1-1,m.rub); broken(face('x',C.x1-.4),C.z0+.6,C.z1-1,s=>10.6-Math.abs(s)*.8,{t:.3}); broken(face('z',C.z1-1),C.x0+.4,C.x1-.4,s=>9.6+(s+14)*.2,{t:.3});
  const G=[]; for(let j=0;j<5;j++){ const z=-4+j*2+J(.6),x=-6+j*3.2; G.push([bg([x,.4,z],[x+4+R()*3,2.4+R()*2.6,z+J(2)],.16,.16,4),shade(BURNT[j%4],.3)]); } mesh(G);
  { const K=CN(H); lift(H,()=>K.tilefall(C.x1+1,16,-13,13,150,K.GREEN_TILE,2.6)); }
  broken(face('z',N.z0+.5),N.x0,N.x1,s=>2.2+Math.max(0,-s)*.12); broken(face('x',N.x1-.5),N.z0,N.z1,s=>3.4);
}});
}
