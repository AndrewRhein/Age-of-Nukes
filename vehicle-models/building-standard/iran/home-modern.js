// North Tehran villa (ir-home-modern), 2 × 2 tiles: the Iranian counterpart of the Modern House on the same plan.
// Kept: two stacked boxes turned across each other, the upper one reaching far out toward the sun over the terrace and the pool, the roof terrace on
// the lower box, the slim stair tower as the tallest part.
// Iranian: white marble and dark glass, the end of the upper box cut open by three deep pointed arches lined with turquoise, two timber lattice boxes
// that turn in the front like those of the Tehran house with moving rooms, a tower slot behind a turquoise star lattice, the same lattice as a canopy on the roof, a turquoise pool.
{
// ---------- shared by every state (metres) ----------
const GX0=-7.4, GX1=3, GZ0=-6, GZ1=6, GE=5.2;                              // lower box
const UX0=-4.5, UX1=8.6, UZ0=-8, UZ1=.6, UE=10.9, FD=1.2;                 // upper box, depth of the arches at its end
const TX=[-7.6,-3.9], TZ=[2.4,6.15], TE=14.6;                            // stair tower
const DX1=10.0, POOL=[3.9,9.6,1.6,5.6];                                  // terrace, pool
const BX=[[-1.55,GE+3.0],[4.4,GE+2.75]], BW=3.3, BH=3.7, BT=[.42,-.38];   // turning boxes on the +Z side: middle, width, height, turn
const DG=[[30,44,50],[40,56,62],[24,35,41],[54,72,78]], DK=[52,56,54], MARB=[[240,238,230],[231,229,221],[246,245,239],[224,223,216]], CED=[[178,108,58],[160,94,48],[192,122,70],[170,100,54]];
const low={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, up={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1}, tow={x0:TX[0],x1:TX[1],z0:TZ[0],z1:TZ[1]};
const RF={ up:{kind:'flat',...up,x1:UX1+FD-.05,y:UE,over:.1,p:.6,bh:.26,t:1.5}, low:{kind:'flat',...low,y:GE,over:.1,p:.3,t:1.25,band:0}, tow:{kind:'flat',...tow,y:TE,over:.14,p:.5,bh:.24,t:1.2} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,bx:block,mesh,bb,shade,pick,R}=H,{flip}=C, M={len:1.7,h:1.05,v:.05,gap:.03};
  const GF=[-5.4,2.7,.3,4.5], GG=[-3.0,2.4,.3,4.5], tc=(TZ[0]+TZ[1])/2, tq=(TX[0]+TX[1])/2, bh=BX.map(([s,y])=>[s-BW/2-.35,s+BW/2+.35,y-BH/2-.15,y+BH/2+.15]);
  const F={g:face('x',GX1),gz:face('z',GZ1),u:face('x',UX1),uz:face('z',UZ1),tx:face('x',TX[1]),tz:face('z',TZ[1])}, w=(f,a,b,c,d,h=[])=>({f,a,b,c,d,kind:MARB,h,o:M});
  const W=[w(F.g,GZ0,GZ1,.02,GE,[GF,[3.5,4.9,.1,3.4]]),w(F.gz,TX[1],GX1,.02,GE,[GG]),w(flip(face('x',GX0)),GZ0,TZ[0],.02,GE,[[-4,0,1.8,3.8]]),w(flip(face('z',GZ0)),GX0,GX1,.02,GE,[[-5.6,-1.6,1.8,3.8]]),
    w(F.uz,UX0,UX1+FD,GE,UE,bh),w(flip(face('x',UX0)),UZ0,UZ1,GE,UE,[[-6.5,-2,GE+1.4,GE+3.8]]),w(flip(face('z',UZ0)),UX0,UX1+FD,GE,UE,[[-3,3,GE+1.4,GE+3.8]]),
    w(F.tx,TZ[0],TZ[1],GE,TE,[[tc-.75,tc+.75,GE+1.2,TE-1.2]]),w(F.tz,TX[0],TX[1],.02,TE,[[tq-.85,tq+.85,1.2,TE-1.2]]),w(flip(face('x',TX[0])),TZ[0],TZ[1],.02,TE),w(flip(face('z',TZ[0])),TX[0],TX[1],GE,TE)];
  const T=home(H,C,W);
  // turquoise star lattice lying flat on four posts over the upper box
  const canopy=(y,o={})=>{ const x0=1.6,x1=8.3,z0=-6.9,z1=-.6,h=2.0,L=[],q=o.q||C.TURQ; [[x0+.3,z0+.3],[x1-.3,z0+.3],[x0+.3,z1-.3],[x1-.3,z1-.3]].forEach(([x,z])=>bb(L,x-.14,x+.14,y-.05,y+h,z-.14,z+.14,MARB[0])); [[x0,x1,z0,z0+.3],[x0,x1,z1-.3,z1],[x0,x0+.3,z0+.3,z1-.3],[x1-.3,x1,z0+.3,z1-.3]].forEach(([a,b,c,d])=>bb(L,a,b,y+h,y+h+.3,c,d,shade(o.q?q[0]:MARB[0],.04))); mesh(L); if(o.bare) return; C.lay(()=>{ const K=[]; C.gereh(K,face('z',0),x0+.3,x1-.3,z0+.3,z1-.3,{size:1.5,q,d0:.02,t:.24,dd:.16}); mesh(K); },[0,y+h+.05,0],[Math.PI/2,0,0]); };
  const glass=(f,a,b,y0,y1,nx,ny,warm=.1)=>{ const G=[],L=[],e=(b-a)/nx,h=(y1-y0)/ny; f.bx(a,b,y0,y1,0,.04,m.black); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) f.bb(G,a+i*e+.05,a+(i+1)*e-.05,y0+j*h+.05,y0+(j+1)*h-.05,.04,.11,shade(R()<warm?H.WARM[1]:pick(DG),.3)); mesh(G,m.pane); for(let i=0;i<=nx;i++) f.bb(L,a+i*e-.045,a+i*e+.045,y0,y1,0,.17,DK); for(let j=0;j<=ny;j++) f.bb(L,a,b,y0+j*h-.045,y0+j*h+.045,0,.15,DK); mesh(L); };
  const core=()=>{ block(GX0+.03,GX1-.03,0,GE,GZ0+.03,GZ1-.03,m.black); block(UX0+.03,UX1-.02,GE-.02,UE,UZ0+.03,UZ1-.03,m.black); block(TX[0]+.03,TX[1]-.03,0,TE,TZ[0]+.03,TZ[1]-.03,m.black); };
  // three deep pointed arches at the outer end
  const arches=(o={})=>{ C.eggcrate(F.u,UZ0,UZ1,GE,UE,{nx:3,ny:1,d:FD,t:.5,sill:0,cols:MARB,ring:C.TURQ,warm:.25,...o}); };
  const under=(cols=MARB)=>{ const S=[]; C.paving(S,{x0:GX1+.1,x1:UX1+FD,z0:UZ0,z1:UZ1},GE-.16,GE-.02,{t:1.4,cols}); C.paving(S,{x0:UX0,x1:GX1+.1,z0:UZ0,z1:GZ0},GE-.16,GE-.02,{t:1.4,cols}); mesh(S); };
  // round marble posts under the outer end, set as a V
  const legs=(burnt=0)=>{ const L=[]; [UZ0+1.0,UZ1-1.0].forEach(z=>[-1,1].forEach(e=>L.push([H.bg([8.7,.15,z],[8.7,burnt?2.2:GE-.15,z+e*(burnt?.45:1.0)],.2,.24,10),shade(burnt?C.soot(MARB)[0]:MARB[0],.05)]))); mesh(L); };
  const pave=(burnt=0)=>{ const L=[]; block(GX1,DX1-.05,0,.12,UZ0+.15,GZ1-.05,m.slab); C.paving(L,{x0:GX1,x1:DX1,z0:UZ0+.1,z1:GZ1},.1,.2,{t:1.15,cols:burnt?C.soot(C.TRAV):C.TRAV}); mesh(L); };
  // a timber room with a star lattice in front, turned out of the wall round its upright axis
  const room=(i,t=BT[i],o={})=>{ const [s,y]=BX[i],n0=H.root.children.length,w=BW/2,h=BH/2,cols=o.cols||CED,q=()=>shade(pick(cols),.1),L=[]; block(-w+.1,w-.1,-h+.1,h-.1,-w+.15,w-.2,m.black); const f=face('z',w); [[-w,w,h-.32,h],[-w,w,-h,-h+.32]].forEach(v=>f.bb(L,...v,-.4,.1,q())); [[-w,-w+.3],[w-.3,w]].forEach(([a,b])=>{ for(let k=0;k<4;k++) f.bb(L,a,b,-h+.32+k*(BH-.64)/4+.01,-h+.32+(k+1)*(BH-.64)/4-.01,-.4,.1,q()); }); [face('x',w),flip(face('x',-w))].forEach(g=>{ const n=9; for(let k=0;k<n;k++) g.bb(L,-w+.1,w-.4,-h+k*BH/n+.03,-h+(k+1)*BH/n-.03,-.12,.08,q()); }); bb(L,-w-.06,w+.06,h,h+.14,-w+.1,w+.1,q()); bb(L,-w-.06,w+.06,-h-.14,-h,-w+.1,w+.1,q()); C.gereh(L,C.off(f,-.06),-w+.3,w-.3,-h+.32,h-.32,{size:1.05,q:cols,d0:0,t:.13,dd:.14}); mesh(L); if(!o.cols){ const G=[]; f.bb(G,-w+.35,w-.35,-h+.36,h-.36,-.2,-.16,H.WARM[0]); mesh(G,m.pane); } const g=H.group(...(o.at||[s,y,UZ1-.55])); g.name='room'+i; H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(o.rx||0,t,o.rz||0,'YXZ'); return g; };
    // the pool while it is still a dry basin, and later when it is full of ash
  const basin=(mt=m.slab)=>{ C.pool(...POOL,{y:.1,h:.42,rim:.4,jet:0}); block(POOL[0]+.4,POOL[1]-.4,.3,.45,POOL[2]+.4,POOL[3]-.4,mt); };
  return {...T,W,F,canopy,basin,GF,GG,tc,tq,bh,glass,core,arches,under,legs,pave,room,M}; };

registerBuilding({ id:'ir-home-modern', name:'Marble Villa', role:'White marble villa with pointed arches, turning timber rooms and a pool · 2 × 2 tiles', dist:52, ty:6.4, seed:94,

build(H){
  const {m,mesh,bb,shade,pick}=H, C=IR(H), T=tools(H,C), {F,W}=T, L=[], Q=[], LT=[255,226,170];
  T.core(); T.pave(); W.forEach((w,i)=>T.skin(i)); T.under(); T.legs();
  T.glass(F.g,...T.GF,6,2,.18); T.glass(F.gz,...T.GG,4,2,.2); [[2,3],[3,3],[5,3],[6,4]].forEach(([i,n])=>T.glass(W[i].f,...W[i].h[0],n,1)); T.bh.forEach(h=>F.uz.bx(...h,0,.03,m.black)); C.doors(F.g,4.2,1.3,3.1,{y0:.2}); C.frieze(F.g,GZ0+.1,GZ1-.05,GE-.3,{h:.34,pat:'zig',edge:.1}); C.frieze(F.gz,TX[1],GX1,GE-.3,{h:.34,pat:'zig',edge:.1});
  // ---------- upper box: three pointed arches at the end, two timber rooms turned out of the long side ----------
  T.arches(); [0,1].forEach(i=>T.room(i)); { const y=C.seamroof({...RF.up,cols:MARB,deck:C.TRAV}).top; T.canopy(y); C.evapcoolers(-2.2,-4.2,y,{n:2,k:.95}); C.watertanks(.9,-6.2,y,{n:1,k:.9}); }
  // ---------- stair tower with a turquoise lattice in its slots ----------
  [[F.tx,T.tc,1.5,GE+1.2],[F.tz,T.tq,1.7,1.2]].forEach(([f,c,w,a])=>C.lattice(f,c,(a+TE-1.2)/2,w,TE-1.2-a,{q:C.TURQ,size:.85,warm:1,fq:C.CREAM})); C.seamroof({...RF.tow,cols:MARB,deck:C.TRAV});
  // ---------- roof terrace: lattice rail, carpet, pomegranate ----------
  { const y=C.seamroof({...RF.low,cols:MARB,deck:C.TRAV}).top,rail=(f,a,b)=>{ C.gereh(L,f,a,b,y+.05,y+.85,{size:.7,q:C.TURQ,d0:-.2,t:.09,dd:.1}); f.bb(L,a,b,y+.85,y+1.02,-.26,.02,shade(MARB[0],.04)); }; rail(F.gz,TX[1]+.1,GX1); rail(F.g,UZ1+.15,GZ1-.02); C.carpet(C.off(F.gz,.05),-.4,GE+.0,1.6,2.1,{seed:0}); C.pomegranate(1.7,4.4,{y,k:.85}); C.pomegranate(-2.9,1.9,{y,k:.7}); }
  // ---------- pool, cypress in a glazed pot, lamps ----------
  C.pool(...POOL,{y:.1,h:.42,rim:.4}); C.planter(DX1-.7,.75,{kind:'cypress',y:.18,w:.9,h:.7,plant:3.4}); [[DX1-.3,UZ0+.4]].forEach(([x,z])=>{ bb(L,x-.09,x+.09,.1,.85,z-.09,z+.09,DK); bb(Q,x-.13,x+.13,.85,1.05,z-.13,z+.13,LT); }); mesh(L); mesh(Q,m.sign);
},

// 1: slabs, first blocks, foot of the tower, pool dug and lined, marble on site
build1(H){
  const {m,mesh,bx:block,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; block(GX0,GX1,0,.3,GZ0,GZ1,m.slab); C.paving(L,{...low,x0:GX0+.1,z0:GZ0+.1,z1:GZ1-.1},.28,.4,{t:1.7,cols:C.CONCS}); mesh(L); T.pave(); [1.4,1.4,2.2,2.2].forEach((h,i)=>T.raw(i,h)); C.box(tow,0,2.9,'conc',{k:.6,core:m.slab}); T.basin(); T.pile(4.4,-6.8,.2,MARB,{n:4,cc:3,w:.6,h:.34}); T.pile(-3,-4,.4,C.WOOD,{n:7,w:.32,d:5}); T.pile(7.4,-2.6,.2,C.TURQ,{n:4,cc:2}); siteboard(8.8,.4,.2);
},

// 2: concrete frames of both boxes, the upper one on props, brick between the posts below, the three arches cast, tower shaft climbing
build2(H){
  const {m,mesh,bg,bx:block,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), L=[]; block(GX0,GX1,0,.3,GZ0,GZ1,m.slab); T.pave(); T.basin(); [0,1,2,3].forEach(i=>T.raw(i,GE-.5)); C.cframe({x0:GX0+.2,x1:GX1-.2,z0:GZ0+.2,z1:GZ1-.2},[GE],{y0:.3,nx:3,nz:3,w:.42,props:0}); C.cframe({x0:UX0+.15,x1:UX1,z0:UZ0+.15,z1:UZ1-.15},[GE+.02,UE-.3],{y0:GE-.05,nx:4,nz:2,w:.42,slabs:0,props:0}); C.paving(L,{x0:UX0,x1:UX1+FD-.1,z0:UZ0,z1:UZ1},GE-.32,GE+.02,{t:2.2,cols:C.CONCS}); T.arches({cols:C.CONCS,glass:0,tile:0,ring:C.WOOD}); C.roofframe({...RF.up,ax:'x',part:.35,prop:3.4}); for(const x of [4.2,5.7,7.2,8.7]) for(const z of [-7,-4.8,-2.6,-.4]) L.push([bg([x,.15,z],[x,GE-.3,z],.07,.07,6),[204,150,48]]); mesh(L); T.raw(6,GE+2.8); C.box(tow,0,10,'conc',{k:.6,hx:[[T.tc-.75,T.tc+.75,GE+1.2,10]],hz:[[T.tq-.85,T.tq+.85,1.2,10]]}); scaffold(T.F.gz,TX[1]+.3,GX1-.2,GE-.5,.15); siteboard(8.8,.6,.2);
},

// 3: marble up below and on the long side, brick on the tower head, empty arches without turquoise, one timber room hung, roof slab bare
build3(H){
  const {m,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {W}=T; T.core(); T.pave(); T.basin(); [0,1,2,3,4].forEach(i=>T.skin(i)); [5,6].forEach(i=>T.raw(i,99)); [7,8,9,10].forEach(i=>{ T.skin(i,{},9); T.raw(i,99,{y0:9}); }); T.under(); T.legs(); T.arches({glass:0,tile:0,ring:null}); T.glass(T.F.g,...T.GF,6,2,.05); T.bh.forEach(h=>T.F.uz.bx(...h,0,.03,m.black)); T.room(1); C.roofframe({...RF.up,ax:'x',part:.62,prop:.3}); C.roofframe({...RF.low,ax:'z',part:.99,cols:MARB}); C.roofframe({...RF.tow,part:.3,prop:.3}); T.canopy(UE+.1,{bare:1}); T.pile(-1.4,3.2,GE+.2,MARB,{n:3,cc:2,w:.55,h:.3}); scaffold(T.F.tz,TX[0]+.1,TX[1]-.1,TE-1.6,-.4); siteboard(8.8,.6,.2);
},

// burnt out: marble cracked and sooty, the upper box tipped down at its outer end with two of the arches, one timber room on the terrace, tower split
destroyed1(H){
  const {m,mesh,bx:block,rubble,scorch,root,group}=H, C=IR(H), T=tools(H,C), {W,F}=T, SM=C.soot(MARB), HP={cols:[...SM,...C.HEAP.slice(0,8)]}, b=(i,f,o={})=>T.broke(i,f,{cols:SM,...o}); scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,0,.5,GZ0,GZ1,m.dark); T.pave(1); T.basin(m.dark);
  b(0,s=>s<0?4.9:4.2-s*.15); b(1,s=>4.7-Math.abs(s)*.2); b(2,s=>5); b(3,s=>5); b(7,s=>11.6-(s-TZ[0])*1.1); b(8,s=>8.6+Math.sin(s*2)); b(9,s=>12.8-(s-TZ[0])*.7); b(10,s=>13); C.lattice(F.tz,T.tq,4.1,1.7,5.8,{q:C.soot(C.TURQ),size:.85,fq:SM}); [GE,8].forEach(y=>block(TX[0]+.3,TX[1]-.3,y,y+.3,TZ[0]+.3,TZ[1]-.3,m.dark));
  { const n0=root.children.length,D=[]; b(4,s=>UE-.3-Math.max(0,1-s)*.35); b(6,s=>UE-.6); C.paving(D,{x0:UX0+.4,x1:UX1+FD,z0:UZ0,z1:UZ1},GE-.3,GE,{t:1.6,cols:SM}); mesh(D); T.arches({cols:SM,glass:0,tile:0,ring:null,gone:.12}); C.brokenroof({...RF.up,x0:UX0+.6,y:UE-.3,keep:.5,drop:4,cols:MARB}); C.lay(()=>T.canopy(0,{q:C.soot(C.TURQ).slice(0,5)}),[.5,UE-1.6,-.4],[0,.06,-.16]); const K=root.children.slice(n0),g=group(GX1-1,GE,0); K.forEach(k=>{ g.add(k); k.position.x-=GX1-1; k.position.y-=GE; }); g.rotation.z=-.16; g.position.y=GE-.1; g.position.x-=.7; }
  T.room(1,.9,{cols:[[92,62,42],[76,52,38]],at:[5.2,2.0,2.4],rx:.5,rz:.25}); T.legs(1); T.beams({x0:TX[1],x1:GX1,z0:1,z1:5.5},GE-.8,GE+.4,5,.12); { const f=F.gz; C.teamline(f,-3.6,-.8,4.3,{h:.22,d:.14}); } C.sherds(4,DX1-.3,-6.5,1,36,{h:.8,k:.9}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3.0,150,{ember:.08,...HP}); rubble(GX1,DX1-.3,UZ0+.3,.8,1.4,60,{ember:.05,...HP});
},

// low heap of white marble, stump of the tower, the turquoise pool full of ash, one timber room on its side
destroyed2(H){
  const {m,mesh,at,GEO,shade,pick,R,J,bx:block,rubble,scorch}=H, C=IR(H), T=tools(H,C), L=[], SM=C.soot(MARB), HP={cols:[...SM,...MARB.map(q=>C.K(q,.85)),...C.HEAP.slice(0,5)]}, b=(i,f)=>T.broke(i,f,{cols:SM,h:[],rough:.6}); scorch(GX0,DX1,UZ0,GZ1); block(GX0,GX1,0,.5,GZ0,GZ1,m.dark); T.pave(1); T.basin(m.dark); b(0,s=>1.4); b(1,s=>1.2); b(2,s=>2.2); b(3,s=>2.4); [[7,2.6],[8,3],[9,3.4],[10,3.2]].forEach(([i,h])=>C.brokenwall(T.W[i].f,T.W[i].a,T.W[i].b,s=>h+Math.sin(s*2)*.4,{kind:MARB,cols:SM,rough:.6,t:.45}));
  for(let i=0;i<14;i++) L.push([at(GEO(1.6+R()*.6,.24,1.2+R()*.5),-4+R()*11,.9+R()*.9,-6.4+R()*7,J(.7),J(3),J(.7)),shade(pick(SM.concat(MARB)),.15)]); mesh(L); T.room(0,.5,{cols:[[92,62,42],[76,52,38]],at:[1.6,2.0,-1.6],rx:.8,rz:.4}); T.beams(low,1,2.2,8); rubble(GX0+.3,GX1-.2,GZ0+.2,GZ1-.3,2.7,300,HP); rubble(GX1-.5,DX1-.2,UZ0+.3,1.0,1.8,140,HP); C.sherds(GX1-3,DX1-.3,-7,.8,60,{h:1.5,k:.9});
}});
}
