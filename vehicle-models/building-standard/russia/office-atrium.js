// Russian business centre (ru-office-atrium), 3 × 3 tiles: the same plan as `office-atrium`. Kept: the tall north slab, the lower south slab, the
// full-height atrium whose glass roof slopes down to the street, the lift core that closes it at the back, the pavilion in the front corner.
// Russian: a Moscow business centre of the 1990s. Blue-green mirror glass from floor to floor in a white frame, a pointed glass turret with a
// gold star on the core, a small one with a gold ball on the pavilion corner, a gabled glass attic with a star over the sunny end wall,
// БИЗНЕС-ЦЕНТР in gold letters on the roof edge of the lower slab.
{
// ---------- shared by every state (metres) ----------
const GF=5.2, FH=3.9;                               // ground storey, upper storey
const lvl=i=>i?GF+(i-1)*FH:0;                        // floor level of storey i (0 = ground)
const NN=13, NS=8;                                   // storeys: tall north slab, lower south slab
const EN=lvl(NN), ES=lvl(NS);                        // roof decks: 52.0 and 32.5
const N={x0:-17,x1:17,z0:-15,z1:-5.5};               // tall slab
const S={x0:-17,x1:5,z0:5.5,z1:15};                  // lower slab
const C={x0:-17,x1:-11,z0:-5.5,z1:5.5,h:54.6};       // lift and stair core, closes the atrium at the back
const P={x0:5,x1:17,z0:5.5,z1:15,h:9.6};             // front pavilion
const A={xa:-11,ya:ES+.4,xb:17,yb:6.6};              // atrium glass roof: top edge at the core, foot at the street
const ys=x=>A.ya+(x-A.xa)*(A.yb-A.ya)/(A.xb-A.xa);   // glass height over x
const xs=y=>A.xa+(y-A.ya)*(A.xb-A.xa)/(A.yb-A.ya);   // x where the glass reaches height y
const STONE=[[230,232,228],[221,224,221],[238,239,234],[214,218,216],[227,229,224]];      // white frame panels
const MIRR=[[72,152,156],[92,174,172],[54,130,140],[116,190,184],[44,112,126]];           // blue-green mirror panes
const SPAN=[[46,108,116],[40,98,108],[54,120,126],[36,90,100]];                           // darker opaque glass between the floors
const CAP=[[58,132,136],[50,120,126],[68,146,148],[44,110,118]];                          // glass of the pointed roofs
const TUR={x:-14,z:0,r:4.2,y1:58.4}, TU2={x:14.1,z:12.1,r:2.5,y0:10.2,y1:13};            // turrets: big one on the core, small one on the pavilion
// pointed and gabled roofs, one set of numbers for every state
const RF={ t1:{kind:'tent',x:TUR.x,z:TUR.z,r:TUR.r,y:TUR.y1,h:7,n:8,cols:CAP,tw:1.1,th:1.5,s:.7,band:1,finial:'star',fs:1.45,over:.5},
  t2:{kind:'tent',x:TU2.x,z:TU2.z,r:TU2.r,y:TU2.y1,h:4.6,n:8,cols:CAP,tw:.9,th:1.3,s:.5,band:0,finial:'ball',fs:1.3,over:.4},
  gab:{x0:10.4,x1:16.9,z0:-14.8,z1:-5.7,y:53.3,h:4.4,over:.3,kind:'gable',ax:'x',gable:'render',gcols:[[230,232,228],[221,224,221],[238,239,234]],cols:CAP,tw:1.1,th:1.6,s:.8,band:0,snow:0} };
const GOLDL=[232,186,88];
const WT=[226,230,230], DK=[52,60,66], LT=[255,226,160], FIN=[208,214,216];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,lattice,GLASS,WARM,R,J,BURNT}=H; GLASS.splice(0,GLASS.length,...MIRR); const RK=H.ruKit||(H.ruKit=RU(H));
  const stone={tw:2.3,th:1.45,cols:STONE,mt:m.any};
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.26,0,.8,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.1,.74,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };

  // office facade: per storey a stone spandrel band and a ribbon of glass; fins every few panes; lo(y) trims the start
  const facade=(F,s0,s1,from,to,{fins=2.8,blades=0,lo=null,ground=1}={})=>{
    for(let f=from;f<to;f++){ const y=lvl(f),h=f?FH:GF,w0=y+(f?1.0:.55),w1=y+h-.3; let a=s0; if(lo){ a=Math.max(s0,lo(y+h+1.2)); if(a>s1-1.5) continue; }
      const nx=Math.max(1,Math.round((s1-a-.6)/1.4));
      if(f||ground) glaze(F,a+.3,s1-.3,w0,w1,nx,f?1:2,{warm:f?.05:.16,fr:0});
      skin(F,a,s1,w1,y+h+(f+1<to||!f?1.0:.05),{tw:1.4,th:1.45,cols:SPAN,mt:m.pane});                  // spandrel above the ribbon
      F.bb(L,a,s1,w1+.42,w1+.86,0,.5,shade(WT,.06));   // head and sill
      if(fins) for(let s=a+.3+fins;s<s1-.4;s+=fins) F.bb(L,s-.2,s+.2,f?w0-1:w0,w1+.3,0,.5,shade(WT,.07));
      if(blades&&f) for(let k=0;k<3;k++) F.bb(L,a+.2,s1-.2,w1-.3-k*.42,w1-.22-k*.42,.75,1.25,shade(WT,.05));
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
  // eight-sided glazed drum under a pointed roof; o.glass=0 leaves the bare posts
  const drum=(t,y0,{glass=1}={})=>{ const n=8,G=[],W=[],r=t.r,h=t.y1-y0; for(let k=0;k<n;k++){ const a=(k+.5)*PI/4+PI/8,p=PI/8*0+a, w=2*r*Math.tan(PI/8)*.98; if(glass) [[-.25,0],[.25,0]].forEach(([o])=>{ for(let j=0;j<2;j++){ const g=GEO(.12,h/2-.55,w/2-.35); g.translate(r-.28,y0+.5+(j+.5)*(h-.7)/2,o*w); g.rotateY(-p); g.translate(t.x,0,t.z); G.push([g,shade(pick(GLASS),.35)]); } });
      const v=p+PI/8,rv=r/Math.cos(PI/8)-.25; W.push([bg([t.x+Math.cos(v)*rv,y0,t.z+Math.sin(v)*rv],[t.x+Math.cos(v)*rv,t.y1,t.z+Math.sin(v)*rv],.26,.26,6),shade(WT,.05)]); [[y0,.5],[t.y1-.35,.35]].forEach(([y,e])=>{ const g=GEO(.5,e,w+.1); g.translate(r-.2,y+e/2,0); g.rotateY(-p); g.translate(t.x,0,t.z); W.push([g,shade(WT,.05)]); }); }
    if(glass){ const g=cy(r-.32,r-.32,h,8); g.rotateY(PI/8); add(g,m.black,t.x,y0+h/2,t.z); mesh(G,m.pane); } mesh(W); };
  return {RK,drum,stone,L,Q,lampAt,flush,facade,roofdeck,slopeGlass,sideGlass,cframe,crane,burnt};
}

registerBuilding({ id:'ru-office-atrium', name:'Business Centre', role:'Office jobs for citizens · 3 × 3 tiles', dist:152, ty:29, seed:1051,

build(H){
  const {skin,CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,mesh,GEO,block,unit,pipe,R,J}=H;
  const {RK,drum,stone,L,Q,lampAt,flush,facade,roofdeck,slopeGlass,sideGlass}=kit(H);
  // ---------- tall north slab ----------
  { block(N.x0,N.x1,N.z0,N.z1,0,EN,m.slab); const FX=face('x',N.x1),FI=face('z',N.z1),BZ=flip(face('z',N.z0)),BX=flip(face('x',N.x0));
    facade(FI,C.x1,N.x1-.2,0,NN,{lo:xs}); facade(BZ,N.x0+.2,N.x1-.2,0,NN);
    // sunlit end wall: stone with a glazed slot and short sun blades
    { const c=(N.z0+N.z1)/2; for(let f=0;f<NN;f++){ const y=lvl(f),h=f?FH:GF; glaze(FX,c-2.4,c+2.4,y+(f?.6:.5),y+h-.3,3,f?2:2,{warm:.14,fr:0}); if(f) for(let k=0;k<2;k++) FX.bb(L,c-2.7,c+2.7,y+h-.42-k*.5,y+h-.32-k*.5,.5,1.2,shade(WT,.05)); FX.bb(L,c-2.7,c+2.7,Math.max(0,y-.05),y+.12,0,.6,shade(WT,.05)); }
      skin(FX,N.z0+.1,c-2.6,.02,EN,stone); skin(FX,c+2.6,N.z1-.1,.02,EN,stone); [c-2.7,c+2.7].forEach(s=>FX.bb(L,s-.12,s+.12,.3,EN,0,.55,shade(WT,.05))); }
    skin(BX,N.z0+.1,N.z1-.1,.02,EN,stone);
    roofdeck(N.x0,N.x1,N.z0,N.z1,EN); trim(FX,N.z0-.1,N.z1+.1,EN-.7,.5); trim(FI,C.x1,N.x1+.1,EN-.7,.5); trim(BZ,N.x0,N.x1,EN-.7,.5);
    // roof plant, window-cleaning gantry on rails
    unit(-4,EN+.1,-10.4,3.4,1.6,4.6,2); unit(1.6,EN+.1,-10.6,2.6,1.4,3.2); unit(6.8,EN+.1,-10.2,3.2,1.6,4.2,2); bx(-1,3.2,EN+.1,EN+2.6,-14,-12,m.slab); bb(L,-1.2,3.4,EN+2.6,EN+2.85,-14.2,-11.8,shade(WT,.05));
    RK.seamroof(RF.gab); RK.star(face('x',RF.gab.x1+.1),(N.z0+N.z1)/2,RF.gab.y+1.7,1.25,{q:[222,172,74],d:.2}); RK.satdish(face('z',N.z1-2),[[-9,EN+1.6]],{r:.9});
    { const G=[]; [[N.z0+.35],[N.z1-.35]].forEach(([z])=>{ for(let x=N.x0+.4;x<=RF.gab.x0-.3;x+=1.7) G.push([bg([x,EN+1.3,z],[x,EN+2.3,z],.05,.05,4),[206,212,212]]); [1.8,2.3].forEach(h=>G.push([bg([N.x0+.4,EN+h,z],[RF.gab.x0-.3,EN+h,z],.05,.05,4),[206,212,212]])); }); mesh(G); } }

  // ---------- lower south slab: street facade with sun blades, solar on the roof ----------
  { block(S.x0,S.x1,S.z0,S.z1,0,ES,m.slab); const FZ=face('z',S.z1),FX=face('x',S.x1),BX=flip(face('x',S.x0));
    facade(FZ,S.x0+.2,S.x1-.2,0,NS,{fins:2.8}); facade(FX,S.z0+.2,S.z1-.2,0,NS,{fins:3}); facade(BX,S.z0+.2,S.z1-.2,0,NS,{fins:3}); [[S.x0,S.z1],[S.x1,S.z1],[S.x1,S.z0]].forEach(([x,z])=>{ for(let y=0;y<ES-.1;y+=1.95) bb(L,x-.55,x+.55,y+.03,y+1.92,z-.55,z+.55,shade(pick(STONE),.06)); });
    roofdeck(S.x0,S.x1,S.z0,S.z1,ES); trim(FZ,S.x0-.1,S.x1+.1,ES-.7,.5); trim(FX,S.z0-.1,S.z1+.1,ES-.7,.5);
    RK.hsign(face('z',S.z1-.35),-6,ES+3.0,'БИЗНЕС-ЦЕНТР',{size:1.8,q:[250,214,120],bg:[24,62,74],pad:.6}); [-14,-10,-6,-2,2].forEach(x=>L.push([bg([x,ES+.2,S.z1-1.9],[x,ES+3.6,S.z1-.4],.09,.09,4),DK])); unit(-6,ES+.1,8.6,3.4,1.6,4.4,2); bx(-15.4,-11.6,ES+.1,ES+2.4,6.6,9.4,m.slab); bb(L,-15.6,-11.4,ES+2.4,ES+2.65,6.4,9.6,shade(WT,.05));
    unit(1.8,ES+.1,8.6,2.8,1.5,3.4,2);
    // street door with canopy and lamps on the shaded front
    { const d=-8; FZ.bx(d-1.6,d+1.6,.1,3.2,0,.25,m.black); const G=[]; FZ.bb(G,d-1.5,d-.05,.15,3.1,.2,.32,[96,140,150]); FZ.bb(G,d+.05,d+1.5,.15,3.1,.2,.32,[96,140,150]); mesh(G,m.pane); FZ.bb(L,d-2.6,d+2.6,3.6,3.9,0,1.5,[96,100,104]); lampAt(FZ,d-2.2,3.3); lampAt(FZ,d+2.2,3.3); } }

  // ---------- core: stone shaft with a stair slot, team band and a mast ----------
  { block(C.x0,C.x1,C.z0,C.z1,0,C.h,m.slab); const FX=face('x',C.x1),FZ=face('z',C.z1),BX=flip(face('x',C.x0));
    skin(FX,C.z0+.1,C.z1-.1,ES,C.h,{...stone,holes:[[-1.4,1.4,ES+1,C.h-3]]}); glaze(FX,-1.3,1.3,ES+1.2,C.h-3.2,2,14,{warm:.2}); [-1.55,1.55].forEach(s=>FX.bb(L,s-.12,s+.12,ES+1,C.h-3,0,.5,shade(WT,.05))); skin(FZ,C.x0+.1,C.x1-.1,ES,C.h,{...stone,holes:[[-15,-13,ES+1,C.h-3]]}); glaze(FZ,-14.9,-13.1,ES+1.2,C.h-3.2,2,14,{warm:.2}); [-15.1,-12.9].forEach(s=>FZ.bb(L,s-.12,s+.12,ES+1,C.h-3,0,.5,shade(WT,.05))); skin(BX,C.z0+.1,C.z1-.1,.02,C.h,{...stone,holes:[[-1.4,1.4,2,C.h-3]]}); glaze(BX,-1.3,1.3,2.2,C.h-3.2,2,24,{warm:.2});
    [[C.x0,C.x1,C.z0,C.z0+.4],[C.x0,C.x1,C.z1-.4,C.z1],[C.x1-.4,C.x1,C.z0,C.z1],[C.x0,C.x0+.4,C.z0,C.z1]].forEach(q=>bb(L,q[0]-.1,q[1]+.1,C.h,C.h+.5,q[2]-.1,q[3]+.1,shade(WT,.05)));
    trim(FX,C.z0-.1,C.z1+.1,C.h-1.3,.5); trim(FZ,C.x0-.1,C.x1+.1,C.h-1.3,.5); trim(BX,C.z0-.1,C.z1+.1,C.h-1.3,.5);
    bx(C.x0+.4,C.x1-.4,C.h,C.h+.2,C.z0+.4,C.z1-.4,m.deck); drum(TUR,C.h+.2); RK.seamroof(RF.t1); L.push([bg([TUR.x,65,TUR.z],[TUR.x,67,TUR.z],.12,.12,6),[206,156,62]]); [C.z0+.7,C.z1-.7].forEach(z=>{ add(cy(.3,.5,.8,8),m.any,C.x1-.7,C.h+.8,z); RK.finial(C.x1-.7,C.h+.6,z,'ball',.9); }); }

  // ---------- the atrium: sloping glass roof down to the street, glass sides, entrance front ----------
  { slopeGlass(A.xa,A.ya,A.xb,A.yb,C.z0+.02,C.z1-.02,{rows:26,cols:8});
    sideGlass(S.z0,S.x1,A.xb,P.h,1);
    // eaves beam along the glass on the free side and a ridge cap at the core
    { const G=[]; [[S.x1-.1,ys(S.x1)],[A.xb,A.yb]].reduce((a,b)=>(G.push([bg([a[0],a[1]+.3,S.z0+.15],[b[0],b[1]+.3,S.z0+.15],.22,.22,6),shade(WT,.05)]),b)); G.push([bg([A.xa,A.ya+.3,C.z0],[A.xa,A.ya+.3,C.z1],.3,.3,6),shade(WT,.05)]); mesh(G); }
    // street front: glass wall, revolving door, canopy, lamps
    { const F=face('x',A.xb),z0=C.z0+.05,z1=C.z1-.05; glaze(F,z0,z1,.35,A.yb-.2,8,3,{warm:.3});  add(cy(1.45,1.45,2.6,16),m.pane,A.xb+.3,1.45,0); add(cy(1.55,1.55,.18,16),m.steel,A.xb+.3,2.84,0); F.bb(L,z0-.2,z1+.2,3.4,3.7,0,2.2,[96,100,104]); F.bb(L,z0-.2,z1+.2,3.7,3.85,0,2.3,shade(WT,.05)); trim(F,z0-.1,z1+.1,3.55,2.25); lampAt(F,-4,3.2); lampAt(F,4,3.2); bx(A.xb,A.xb+2.2,0,.12,z0,z1,m.slab); } }

  // ---------- front pavilion: two storeys of glass between stone piers ----------
  { block(P.x0,P.x1,P.z0,P.z1,0,P.h,m.slab); const FX=face('x',P.x1),FZ=face('z',P.z1),y=P.h;
    [[FX,P.z0,P.z1],[FZ,P.x0,P.x1]].forEach(([F,a,b])=>{ const n=Math.round((b-a)/3.4),e=(b-a)/n; for(let i=0;i<n;i++){ glaze(F,a+i*e+.45,a+(i+1)*e-.45,.4,4.9,2,2,{warm:.22,fr:0}); glaze(F,a+i*e+.45,a+(i+1)*e-.45,5.6,y-.6,2,2,{warm:.18,fr:0}); } for(let i=0;i<=n;i++){ const s=a+i*e; F.bb(L,s-.45,s+.45,0,y,0,.4,shade(STONE[0],.08)); } F.bb(L,a,b,4.9,5.6,0,.45,shade(STONE[2],.08)); skin(F,a,b,y-.6,y+.6,stone); trim(F,a-.1,b+.1,y+.25,.45); });
    roofdeck(P.x0,P.x1,P.z0,P.z1,y+.6); unit(8.4,y+.7,8.6,2.6,1.3,3,2); drum(TU2,TU2.y0); RK.seamroof(RF.t2);
    lampAt(FX,P.z0+3.4,4.5); lampAt(FX,P.z1-3.4,4.5); FZ.bx(13.2,15.6,.05,3,.05,.25,m.black); FZ.bb(L,12.8,16,3.2,3.45,0,1.6,[96,100,104]); }

  // ---------- downpipes, entrance slab, grass tufts ----------
  pipe(L,[[S.x1+.3,ES+.3,S.z1+.3],[S.x1+.3,P.h+.9,S.z1+.3]],.13,WT);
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
  const {m,bb,bx,shade,pick,mesh,face,skin,glaze,siteboard,scaffold,CONC,trim}=H; const {RK,drum,stone,cframe,crane,facade,flush}=kit(H);
  bx(-17.4,17.4,0,.6,-15.4,15.4,m.slab);
  const core=(a,b,c,d,h)=>{ bx(a,b,.6,h,c,d,m.slab); skin(face('x',b),c+.1,d-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',d),a+.1,b-.1,.6,h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); bx(a-.2,b+.2,h,h+.5,c-.2,d+.2,m.steel); };
  core(C.x0,C.x1,C.z0,C.z1,C.h-.3); drum(TUR,C.h+.2,{glass:0}); RK.roofframe({...RF.t1,wood:0}); drum(TU2,TU2.y0-1.3,{glass:0}); RK.roofframe({...RF.t2,wood:0}); core(N.x0+4,N.x0+9,N.z0+1,N.z1-1,lvl(11)+.2);
  cframe(N.x0,N.x1,N.z0,N.z1,10,{ragged:x=>x>8?8:10}); cframe(S.x0,S.x1,S.z0,S.z1,NS); cframe(P.x0,P.x1,P.z0,P.z1,2,{step:4});
  // first cladding on the lowest storeys of the south slab
  facade(face('z',S.z1),S.x0+.2,-4,0,2,{fins:2.8}); scaffold(face('z',S.z1),-4,4.6,lvl(4));
  crane(3.4,0,lvl(13)+3,8,13); siteboard(16.4,10,.6); flush();
},

// 3: slabs closed in, top storeys of the tall slab still open, atrium steel up and half glazed, pavilion scaffolded
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,glaze,siteboard,scaffold,CONC,trim,block,unit}=H; const {RK,drum,stone,cframe,facade,roofdeck,slopeGlass,flush,L}=kit(H);
  bx(-17.4,17.4,0,.3,-15.4,15.4,m.slab);
  // tall slab: clad to storey 10, frame above
  { block(N.x0,N.x1,N.z0,N.z1,0,lvl(10),m.slab); const FX=face('x',N.x1),FI=face('z',N.z1),BZ=flip(face('z',N.z0)),BX=flip(face('x',N.x0));
    facade(FI,C.x1,N.x1-.2,0,10,{lo:xs}); facade(BZ,N.x0+.2,N.x1-.2,0,10); skin(FX,N.z0+.1,N.z1-.1,.02,lvl(10),stone); skin(BX,N.z0+.1,N.z1-.1,.02,lvl(10),stone);
    { const c=(N.z0+N.z1)/2; glaze(FX,c-2.4,c+2.4,.5,lvl(10)-.3,3,20,{warm:.14}); }
    cframe(N.x0,N.x1,N.z0,N.z1,NN,{}); bx(RF.gab.x0,RF.gab.x1,EN-.1,RF.gab.y,RF.gab.z0,RF.gab.z1,m.slab); RK.roofframe({...RF.gab,wood:0}); }
  // south slab finished but no roof plant, scaffold on the end
  { block(S.x0,S.x1,S.z0,S.z1,0,ES,m.slab); const FZ=face('z',S.z1),FX=face('x',S.x1); facade(FZ,S.x0+.2,S.x1-.2,0,NS,{fins:2.8}); facade(FX,S.z0+.2,S.z1-.2,0,NS,{fins:3}); roofdeck(S.x0,S.x1,S.z0,S.z1,ES); trim(FZ,S.x0-.1,S.x1+.1,ES-.7,.5); }
  // core to full height, still grey
  { bx(C.x0,C.x1,0,C.h,C.z0,C.z1,m.slab); skin(face('x',C.x1),C.z0+.1,C.z1-.1,ES,C.h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); skin(face('z',C.z1),C.x0+.1,C.x1-.1,EN,C.h,{tw:2.3,th:1.5,cols:CONC,mt:m.any}); drum(TUR,C.h); RK.roofframe({...RF.t1,wood:0,part:.5}); drum(TU2,P.h-.6,{glass:0}); RK.roofframe({...RF.t2,wood:0}); }
  // atrium: rafters complete, lower half glazed
  slopeGlass(A.xa,A.ya,A.xb,A.yb,C.z0+.02,C.z1-.02,{rows:26,cols:8,upto:0}); slopeGlass(A.xb,A.yb,A.xa,A.ya,C.z0+.02,C.z1-.02,{rows:26,cols:8,upto:.45,ribs:0});
  // pavilion: frame and first glass, scaffold round the corner
  { block(P.x0,P.x1-.6,P.z0,P.z1-.6,0,P.h,m.slab); cframe(P.x0,P.x1,P.z0,P.z1,2,{step:4}); const FZ=face('z',P.z1); scaffold(FZ,P.x0+.5,P.x1,P.h); scaffold(face('x',P.x1),P.z0,P.z1-1.6,P.h); }
  siteboard(16.4,-1,.3); flush();
},

// 1: burnt out: roofs gone, frames ragged, glass blown, atrium ribs bent, core still standing
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,GEO,at,bg,trim,R,J}=H; const {RK,cframe,burnt}=kit(H); const G=[];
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
  { bx(C.x0,C.x1,0,40,C.z0,C.z1,m.rub); broken(face('x',C.x1),C.z0,C.z1,s=>44-Math.abs(s)*1.2,{t:.3}); broken(face('z',C.z1),C.x0,C.x1,s=>42+(s+14)*.8,{t:.3}); trim(face('x',C.x1),-1.8,1.6,30,.45); RK.brokenroof({...RF.t1,y:41.6,h:6,keep:.45,drop:4}); }
  // atrium: bent white rafters hanging off the core, nothing glazed
  for(let j=0;j<=8;j++){ const z=C.z0+j*(C.z1-C.z0)/8,k=.35+R()*.5,xm=A.xa+(A.xb-A.xa)*k,ym=(A.ya+(A.yb-A.ya)*k)*(.4+R()*.4); G.push([bg([A.xa,A.ya-6,z],[xm,ym,z+J(.6)],.18,.18,4),shade(BURNT[0],.3)]); if(R()<.6) G.push([bg([xm,ym,z],[xm+3+R()*4,.4,z+J(1.6)],.16,.16,4),shade(BURNT[1],.3)]); }
  mesh(G); lift(H,()=>rubble(C.x1+.4,A.xb,C.z0+.2,C.z1-.2,3.2,150,{ember:.08})); lift(H,()=>rubble(P.x0,P.x1,P.z0,P.z1,3.4,130,{ember:.06}));
  broken(face('x',P.x1),P.z0,P.z1,s=>4.5+Math.sin(s)*1.4); broken(face('z',P.z1),P.x0,P.x1,s=>3.5+Math.cos(s*.8)*1.5);
  // the small turret cap has come down on the pavilion heap, the gold star of the big one lies in the ruins of the atrium
  RK.brokenroof({...RF.t2,y:4.4,h:3.8,keep:.5,drop:4}); RK.star3(4,5.6,1.5,1.3,{q:[150,114,50]});
},

// 2: low heap, stump of the core and a few rafters
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,BURNT,bg,shade,mesh,R,J}=H; const {cframe}=kit(H);
  scorch(-17.4,17.4,-15.4,15.4); bx(-17.4,17.4,0,.3,-15.4,15.4,m.rub);
  lift(H,()=>rubble(N.x0,N.x1,N.z0-.2,N.z1+2,7.4,340)); lift(H,()=>rubble(S.x0,S.x1,S.z0-2,S.z1+.2,5.2,240)); lift(H,()=>rubble(C.x1,P.x1,-5.5,5.5,3.6,140)); lift(H,()=>rubble(P.x0,P.x1,P.z0,P.z1,2.6,110));
  bx(C.x0+.4,C.x1-.4,0,9.8,C.z0+.6,C.z1-1,m.rub); broken(face('x',C.x1-.4),C.z0+.6,C.z1-1,s=>10.6-Math.abs(s)*.8,{t:.3}); broken(face('z',C.z1-1),C.x0+.4,C.x1-.4,s=>9.6+(s+14)*.2,{t:.3});
  const G=[]; for(let j=0;j<5;j++){ const z=-4+j*2+J(.6),x=-6+j*3.2; G.push([bg([x,.4,z],[x+4+R()*3,2.4+R()*2.6,z+J(2)],.16,.16,4),shade(BURNT[j%4],.3)]); } mesh(G);
  broken(face('z',N.z0+.5),N.x0,N.x1,s=>2.2+Math.max(0,-s)*.12); broken(face('x',N.x1-.5),N.z0,N.z1,s=>3.4);
}});
}
