// Israeli military base (il-fort), 5 × 5 tiles: the same plan as `fort`. Kept: the square compound of thick walls with a walk behind a parapet,
// four proud corner towers with observation rooms, the gatehouse on the sunny +X wall with its sliding gate, the stepped keep with its remote gun
// turret (`turret`, same place and swing) and the comms mast, the barracks along the back wall, blast walls and stores in the yard.
// Israeli: a concrete police fort of the 1940s kept in service. Massive warm concrete on a foot of rough golden stone, plain flat copings, string courses,
// rows of small deep windows between flat piers, square towers with flat roofs, a white command room with round corners, a low wedge-shaped tank
// turret on its roof, solar water heaters on keep and barracks, earth baskets, T-walls, a desert net over the stores, the board בסיס (base).
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const W0=-22, W1=22, WT=1.7, WH=7.2;                         // wall outer line, thickness, walk height
const PH=1.3, SB=2.9;                                        // parapet height above the walk, top of the stone foot
const T=6.6, TO=1.2, TH=13.2, TC=3.0;                        // corner tower size, how far it stands proud, height, height of the observation floor
const CORN=[[W1,W1],[W1,W0],[W0,W1],[W0,W0]];                 // corners (x,z)
const GZ=4.2, GH=5.6;                                       // gate half width, gate height
const GT0=W1-4.6, GT1=W1+1.3, GW=5.2, GTH=11.6;              // gatehouse towers: x range, width along the wall, height
const KX0=-13.0, KX1=3.4, KZ0=-9.4, KZ1=6.6, KH=12.0;        // keep
const UX0=-10.4, UX1=-.4, UZ0=-6.6, UZ1=2.6, UH=KH+4.4;      // keep upper block (command room)
const MX=-11.4, MZ=4.8, MH=29;                              // comms mast foot on the keep roof, top
const BX0=-17.6, BX1=8.6, BZ0=-20.3, BZ1=-14.6, BH=6.4;       // barracks along the back wall
const KF=[4.4,8.3,KH];                                       // floor levels of the keep
const KWY=[2.6,6.5,10.1];                                    // middle of its window rows
const CO=[[214,204,180],[205,194,170],[222,213,191],[196,185,160]], DK=[56,60,58], LT=[255,226,160], TS=[[176,158,116],[164,146,105],[188,170,128]];
const WK=[[158,143,115],[130,117,94],[174,159,130],[104,94,76]];   // broken masonry where the concrete has flaked off
const kit=H=>H.ilKit||(H.ilKit=IL(H));
const tbox=(x,z)=>{ const a0=x>0?x-T+TO:x-TO, b0=z>0?z-T+TO:z-TO; return [a0,a0+T,b0,b0+T]; };
const tb=(x,z,g=0)=>{ const [a0,a1,b0,b1]=tbox(x,z); return {x0:a0-g,x1:a1+g,z0:b0-g,z1:b1+g}; };
const keepb={x0:KX0,x1:KX1,z0:KZ0,z1:KZ1}, room={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,r:1.5}, bar={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1}, pyl=s=>({x0:GT0,x1:GT1,z0:s<0?-GZ-GW:GZ,z1:s<0?-GZ:GZ+GW});
const RF={ tower:(x,z)=>({kind:'flat',...tb(x,z,.1),y:TH-.5,over:.4,p:.8,bh:.42,t:2.0}), keep:{kind:'flat',...keepb,y:KH-.1,over:.35,p:1.0}, room:{kind:'flat',...room,y:UH-.35,over:.5,p:.5,bh:.36}, bar:{kind:'flat',...bar,y:BH-.1,over:.35,p:.75}, pyl:s=>({kind:'flat',...pyl(s),y:GTH-.4,over:.25,p:.8,t:1.9,bh:.36}) };
// the four wall runs: outer face, inner face, along-range
const RUNS=H=>{ const {flip}=kit(H), f=H.face; return [
  {id:'E',O:f('x',W1),I:flip(f('x',W1-WT)),box:[W1-WT,W1,W0,W1],gate:1},{id:'S',O:f('z',W1),I:flip(f('z',W1-WT)),box:[W0,W1,W1-WT,W1]},
  {id:'W',O:flip(f('x',W0)),I:f('x',W0+WT),box:[W0,W0+WT,W0,W1]},{id:'N',O:flip(f('z',W0)),I:f('z',W0+WT),box:[W0,W1,W0,W0+WT]}]; };
const SEG=r=>r.gate?[[W0+T-TO,-GZ-GW],[GZ+GW,W1-T+TO]]:[[W0+T-TO,W1-T+TO]];   // stretches of wall between towers
const along=r=>r.id==='E'||r.id==='W';
const sides=(H,o)=>{ const {flip}=kit(H), f=H.face; return [[f('x',o.x1),o.z0,o.z1],[f('z',o.z1),o.x0,o.x1],[flip(f('x',o.x0)),o.z0,o.z1],[flip(f('z',o.z0)),o.x0,o.x1]]; };

registerBuilding({ id:'il-fort', name:'Israeli Military Base', role:'Fortified stronghold, holds 12 infantry · 5 × 5 tiles', dist:122, ty:12, seed:547,
// the remote gun turret on the keep scans its arc: 35 degrees either way across the gate side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.6*Math.sin(2*Math.PI*t); } },

build(H){ const C=kit(H); RUNS(H).forEach(r=>wall(H,r,{})); CORN.forEach(([x,z])=>tower(H,x,z,{})); gatehouse(H,{}); keep(H,{}); barracks(H,{}); yard(H);
  C.hesco(W1+2.0,-GZ-4.6,W1+2.0,-GZ-2.0,{rows:1}); C.hesco(W1+2.0,GZ+2.0,W1+2.0,GZ+4.6,{rows:1}); H.tufts([[W1+1.6,-14],[W1+1.6,14],[-10,W1+1.4],[8,W1+1.4],[W0-1.2,4],[2,W0-1.3]]); },

// 1: strip footings round the square with starter bars and the first stone courses, tower and keep bases, first columns, blocks and boards stacked inside
build1(H){ const {m,mesh,bb,bx,bg,shade,pick,siteboard}=H, C=kit(H), L=[], RB=C.REBAR;
  RUNS(H).forEach((r,q)=>{ const [x0,x1,z0,z1]=r.box; bx(x0-.3,x1+.3,0,.5,z0-.3,z1+.3,m.slab); SEG(r).forEach(([a,b],k)=>{ const c=a+(b-a)*(q%2?.45:.6); C.wall(r.O,a,c,.5,SB-.6,'stone',{k:1.1}); C.wall(r.I,a,c,.5,SB-.6,'conc'); along(r)?bx(x0+.05,x1-.05,.4,SB-.7,a,c,m.slab):bx(a,c,.4,SB-.7,z0+.05,z1-.05,m.slab); for(let s=a+.6;s<b;s+=1.2){ along(r)?bb(L,(x0+x1)/2-.05,(x0+x1)/2+.05,.5,s<c?3.0:1.9,s-.05,s+.05,RB):bb(L,s-.05,s+.05,.5,s<c?3.0:1.9,(z0+z1)/2-.05,(z0+z1)/2+.05,RB); } }); });
  CORN.forEach(([x,z])=>{ const o=tb(x,z); bx(o.x0,o.x1,0,.6,o.z0,o.z1,m.slab); C.cframe(tb(x,z,-.1),[TH],{y0:.6,nx:2,nz:2,upto:.2,w:.6,slabs:0,props:0}); });
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); C.cframe(keepb,[KH],{y0:.5,nx:4,nz:4,upto:.26,w:.6,slabs:0,props:0});
  for(let i=0;i<4;i++) for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,6+i*2.5+j*.7,6.62+i*2.5+j*.7,.05+k*.5,.5+k*.5,10,11.4,shade(pick(C.JER),.15)); for(let i=0;i<6;i++) bb(L,6,14,.2*i+.05,.2*i+.22,-6.4,-5.0,shade(pick([[196,150,92],[180,134,80],[208,164,106]]),.2)); mesh(L); siteboard(W1+1.6,10,0); },

// 2: stone foot all round and concrete half up behind scaffolds, concrete skeletons of towers, gatehouse, keep and barracks with their roof slabs being cast
build2(H){ const {m,bx,face,siteboard,scaffold}=H, C=kit(H);
  RUNS(H).forEach(r=>wall(H,r,{h:r.id==='E'||r.id==='S'?WH*.7:WH,bare:1}));
  CORN.forEach(([x,z])=>{ const o=tb(x,z); bx(o.x0,o.x1,0,.6,o.z0,o.z1,m.slab); C.cframe(tb(x,z,-.1),[SB+1.6,TH-TC-3,TH-TC],{y0:.6,nx:2,nz:2,w:.6,props:0}); C.cframe(tb(x,z,-.1),[TH-.5],{y0:TH-TC,nx:2,nz:2,w:.45,slabs:0,props:0}); C.roofframe({...RF.tower(x,z),part:.4,prop:2}); });
  [-1,1].forEach(s=>{ C.cframe(pyl(s),[4,8],{y0:0,nx:2,nz:2,w:.5,props:0}); C.cframe(pyl(s),[GTH-.4],{y0:8,nx:2,nz:2,w:.5,slabs:0,props:0}); C.roofframe({...RF.pyl(s),part:.3,prop:2.8}); });
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); C.cframe(keepb,KF.slice(0,2),{y0:.5,nx:4,nz:4,w:.6}); C.cframe(keepb,[KH],{y0:KF[1],nx:4,nz:4,w:.6,slabs:0,props:0}); C.roofframe({...RF.keep,part:.45,prop:3.4});
  C.wall(face('x',KX1),KZ0,KZ1-6,.05,KF[0]-.4,'stone',{k:1.15}); C.solid({x0:KX1-.6,x1:KX1,z0:KZ0,z1:KZ1-6},0,KF[0]-.4,m.slab); C.cframe(bar,[3.2],{y0:0,nx:6,nz:1,w:.5}); C.cframe(bar,[BH-.1],{y0:3.2,nx:6,nz:1,w:.5,slabs:0,props:0}); C.roofframe({...RF.bar,part:.4,prop:2.8});
  scaffold(face('x',W1),W0+T,-GZ-GW,WH*.7+1.2); scaffold(face('z',W1),W0+T,W1-T,WH*.7+1.2); siteboard(W1+1.6,10,0); },

// 3: walls and towers finished but a gap in the near wall and one observation floor missing; keep closed in, command room, turret and mast unfinished, no gate
build3(H){ const {mesh,bb,shade,pick,face,siteboard,scaffold}=H, C=kit(H); RUNS(H).forEach(r=>wall(H,r,{gap:r.id==='S'?[-2,8]:null})); CORN.forEach(([x,z],i)=>tower(H,x,z,{cab:i!==0})); gatehouse(H,{nogate:1}); keep(H,{part:1}); barracks(H,{}); scaffold(face('z',W1),-2.4,8.4,WH-.4);
  { const L=[]; for(let i=0;i<3;i++) for(let k=0;k<3;k++) bb(L,-1+i*2.5,1.1+i*2.5,.05+k*.5,.5+k*.5,14,15.4,shade(pick(C.JER),.15)); mesh(L); } siteboard(W1+1.6,10,0); },

// stormed: the near wall breached, towers shot down but one, the keep gutted with its command room blown in, mast down
destroyed1(H){ const {mesh,rubble,scorch,lattice}=H, C=kit(H), RC={cols:[...C.soot(CO),...CO.map(q=>q.map(v=>v*.7)),...C.JER.map(q=>q.map(v=>v*.62))]}; scorch(W0,W1,W0,W1);
  RUNS(H).forEach(r=>wall(H,r,{burnt:1,gap:r.id==='S'?[-6,5]:null})); CORN.forEach(([x,z],i)=>tower(H,x,z,{burnt:1,stump:[0,7.6,4.6,10.4][i]})); gatehouse(H,{burnt:1}); keep(H,{burnt:1}); barracks(H,{burnt:1});
  { const L=[]; lattice(L,[KX0+2,KH-1,KZ0+1.8],[KX0-6.4,1.0,KZ0+16],[0,1,0],[1,0,0],.55,[120,120,118],.1); mesh(L); }
  rubble(-5.6,6.4,W1-5,W1-.2,2.6,90,{ember:.1,...RC}); rubble(KX0+.6,KX1-.6,KZ0+.6,KZ1-.6,3.6,140,{ember:.14,...RC}); rubble(W1-4,W1+1.4,-4,4,1.2,40,RC); },

// low heap: the line of the walls as stubs of stone, rubble heaps, the keep's ground floor and the mast lying across it
destroyed2(H){ const {m,mesh,bx,rubble,scorch,lattice}=H, C=kit(H), RC={cols:[...C.soot(CO),...CO.map(q=>q.map(v=>v*.66)),...C.JER.map(q=>q.map(v=>v*.6))]}; scorch(W0,W1,W0,W1);
  RUNS(H).forEach(r=>{ const [x0,x1,z0,z1]=r.box; bx(x0+.1,x1-.1,0,.8,z0+.1,z1-.1,m.rub); SEG(r).forEach(([a,b])=>[r.O,r.I].forEach((F,i)=>C.brokenwall(F,a,b,s=>1.7+Math.sin(s*.6+i)*.9,{kind:i?'conc':'stone',...(i?{cols:WK}:{})}))); rubble(x0-1,x1+1,z0-1,z1+1,1.8,60,RC); });
  CORN.forEach(([x,z])=>{ const o=tb(x,z); sides(H,o).forEach(([F,a,b],i)=>C.brokenwall(F,a,b,s=>2.4+Math.sin(s*1.4+i)*.9,{kind:'stone'})); rubble(o.x0+.2,o.x1-.2,o.z0+.2,o.z1-.2,3.2,60,RC); });
  bx(KX0+.1,KX1-.1,0,.7,KZ0+.1,KZ1-.1,m.rub); sides(H,keepb).forEach(([F,a,b])=>C.brokenwall(F,a,b,s=>2.5+Math.sin(s)*.9,{kind:'stone',len:1.7,h:.8})); rubble(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,3.6,200,RC); rubble(BX0,BX1,BZ0,BZ1,1.8,90,RC);
  { const L=[]; lattice(L,[KX0+1.2,1.6,KZ0+1.6],[KX0+15,1.4,KZ0+22],[0,1,0],[.8,0,-.6],.5,[110,110,108],.09); mesh(L); } }
});

// ---------- parts ----------
// flat concrete piers with a foot, d deep, at the positions S
function piers(H,F,S,y0,y1,{w=.7,d=.42,cols=CO}={}){ const {mesh,shade,pick}=H, L=[], n=Math.max(1,Math.round((y1-y0)/2.4)), e=(y1-y0)/n; S.forEach(s=>{ for(let k=0;k<n;k++) F.bb(L,s-w/2,s+w/2,y0+k*e+.015,y0+(k+1)*e-.015,0,d,shade(pick(cols),.07)); }); mesh(L); }
// small deep windows: a dark opening in a pale concrete frame with a hood
const deep=(H,F,P,w,h,o={})=>kit(H).windows(F,P,w,h,{style:'deep',k:.95,q:[226,217,195],warm:.24,...o});

// one wall run: solid core, golden stone foot, concrete with a row of small windows between piers, plain parapet with a flat coping, walk, inner rail, lamps.
// h: height for the stages, bare: no parapet or kit, gap: [s0,s1] left open (build3 / breach), burnt: scorched and ragged
function wall(H,r,{h=WH,bare=0,gap=null,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,trim}=H, C=kit(H), {O,I}=r, [x0,x1,z0,z1]=r.box, ax=along(r);
  SEG(r).forEach(([a,b])=>{ const parts=gap&&gap[0]<b&&gap[1]>a?[[a,gap[0]],[gap[1],b]].filter(([p,q])=>q-p>.5):[[a,b]];
    parts.forEach(([p,q])=>{ const hc=burnt?h-3.2:h, e=.02; ax?bx(x0+e,x1-e,0,hc,p,q,burnt?m.rub:m.slab):bx(p,q,0,hc,z0+e,z1-e,burnt?m.rub:m.slab); const n=Math.max(1,Math.round((q-p)/3.4)), W=C.spread(p+.4,q-.4,n).map(s=>[s,4.55]), hs=C.holes(W,.95,1.25);
      if(burnt){ const hf=s=>h-.6-Math.abs(Math.sin(s*.45+r.id.length))*2.4-(gap&&Math.abs(s-(gap[0]+gap[1])/2)<(gap[1]-gap[0])/2+3?2.6:0); C.brokenwall(O,p,q,s=>Math.min(SB,hf(s)),{kind:'stone',len:1.5,h:.75}); C.brokenwall(O,p,q,hf,{kind:'conc',cols:WK,y0:SB,holes:hs}); W.forEach(([s,y])=>{ if(hf(s)>y+.7) O.bx(s-.5,s+.5,y-.65,y+.65,-.02,.04,m.black); }); C.brokenwall(I,p,q,hf,{kind:'conc',cols:WK}); return; }
      const win=!bare&&h>5.6; C.wall(O,p,q,.05,SB,'stone',{k:1.12}); if(h>SB+.4){ C.wall(O,p,q,SB+.2,h-.05,'conc',{cols:CO,holes:win?hs:[]}); C.stringcourse(O,p,q,SB+.1,{h:.3,d:.36,q:C.BETON[2]}); } C.wall(I,p,q,.05,h-.05,'conc',{cols:CO,len:2.8,h:1.7});
      if(bare){ if(h<WH){ const L=[]; for(let s=p+.6;s<q;s+=1.1) ax?bb(L,(x0+x1)/2-.05,(x0+x1)/2+.05,h-.1,h+.9,s-.05,s+.05,C.REBAR):bb(L,s-.05,s+.05,h-.1,h+.9,(z0+z1)/2-.05,(z0+z1)/2+.05,C.REBAR); mesh(L); } return; }
      if(win){ deep(H,O,W,.95,1.25,{nx:1,ny:1}); piers(H,O,[...Array(n+1)].map((_,i)=>Math.min(q-.4,Math.max(p+.4,p+.4+(q-p-.8)*i/n))),SB+.25,h-.6,{w:.6,d:.36}); }
      const L=[],k=Math.round((q-p)/2.3); for(let i=0;i<k;i++){ const s0=p+i*(q-p)/k,s1=s0+(q-p)/k; ax?bb(L,x0+.05,x1-.05,h,h+.12,s0+.04,s1-.04,shade(pick(C.DECK),.1)):bb(L,s0+.04,s1-.04,h,h+.12,z0+.05,z1-.05,shade(pick(C.DECK),.1)); O.bb(L,s0+.012,s1-.012,h-.3,h+PH-.2,-.55,.22,shade(pick(CO),.07)); O.bb(L,s0+.01,s1-.01,h+PH-.2,h+PH,-.66,.34,shade([236,230,214],.04)); O.bb(L,(s0+s1)/2-.3,(s0+s1)/2+.3,h+.35,h+.6,.18,.235,[40,38,34]); }
      { const m2=Math.max(1,Math.round((q-p)/1.8)); [.6,1.15].forEach(y=>I.bb(L,p,q,h+y,h+y+.08,-.2,-.12,[150,148,136])); for(let j=0;j<=m2;j++) I.bb(L,p+j*(q-p)/m2-.04,p+j*(q-p)/m2+.04,h,h+1.2,-.2,-.12,[150,148,136]); }
      const Q=[]; for(let s=p+(q-p)*.25;s<q-1;s+=(q-p)*.5){ O.bb(L,s-.35,s+.35,h-.62,h-.4,.2,1.15,DK); O.bb(Q,s-.28,s+.28,h-.74,h-.62,.32,1.08,LT); } mesh(L); mesh(Q,m.sign); if(r.id==='E'||r.id==='S'){ const n2=Math.round((q-p)/1.0),A=[]; O.bx(p,q,h-.24,h+.22,.2,.27,m.black); for(let i=0;i<n2;i++) O.bb(A,p+i*(q-p)/n2+.07,p+(i+1)*(q-p)/n2-.07,h-.18,h+.16,.25,.33,[1,1,1]); H.add(H.merge(A.map(e=>e[0])),m.team); } }); });
  if(r.gate&&!bare) bx(W1-WT-.4,W1+2.6,0,.12,-GZ,GZ,m.slab); }

// corner tower: stone foot, plain concrete shaft with corner piers and two tall recesses of slits, observation floor with deep windows, flat roof, searchlight
function tower(H,x,z,{cab=1,burnt=0,stump=0}={}){ const {m,bb,bg,mesh,shade,pick,add,THREE,face}=H, C=kit(H), o=tb(x,z), {x0:a0,x1:a1,z0:b0,z1:b1}=o, top=TH-TC, F=sides(H,o), RS=[-1.25,1.25], SY=[4.3,8.2], sh=c=>RS.flatMap(d=>SY.map(y=>[c+d,y]));
  if(burnt){ const h=stump||top; C.solid(tb(x,z,-.15),0,Math.max(1.5,h-1.2),m.rub); F.forEach(([Fc,a,b],k)=>{ const c=(a+b)/2,hf=s=>h-.3+Math.sin(s*1.3+k)*1.2; C.brokenwall(Fc,a,b,s=>Math.min(SB,hf(s)),{kind:'stone',len:1.5,h:.75}); C.brokenwall(Fc,a,b,hf,{kind:'conc',cols:WK,y0:SB,holes:C.holes(sh(c),.6,1.7)}); sh(c).forEach(([s,y])=>{ if(y+1<h-1.6) Fc.bx(s-.3,s+.3,y-.85,y+.85,-.02,.05,m.black); }); });
    if(!stump) C.brokenroof({...RF.tower(x,z),y:TH-1.9,keep:.6,drop:2.4}); return; }
  C.solid(o,0,top,m.slab); F.forEach(([Fc,a,b])=>{ const c=(a+b)/2; C.wall(Fc,a,b,.05,SB,'stone',{k:1.12}); C.wall(Fc,a,b,SB+.2,top-.05,'conc',{cols:CO,holes:C.holes(sh(c),.6,1.7)}); C.stringcourse(Fc,a-.1,b+.1,SB+.1,{h:.3,d:.36,q:C.BETON[2]}); deep(H,Fc,sh(c),.6,1.7,{nx:1,ny:1,warm:.1}); piers(H,Fc,[a+.5,c,b-.5],SB+.25,top-.2,{w:.95,d:.4}); });
  { const L=[]; for(const [p,q] of [[a0-.45,(a0+a1)/2],[(a0+a1)/2,a1+.45]]) for(const [u,v] of [[b0-.45,(b0+b1)/2],[(b0+b1)/2,b1+.45]]) bb(L,p+.01,q-.01,top-.15,top+.3,u+.01,v-.01,shade([230,222,203],.05)); mesh(L); }
  if(!cab){ C.cframe(tb(x,z,-.1),[TH-.5],{y0:top+.3,nx:2,nz:2,w:.45,slabs:0,props:0}); C.roofframe({...RF.tower(x,z),part:.3,prop:1.8}); return; }
  { const wy=top+1.55; C.solid(tb(x,z,.0),top,TH-.4,m.slab); sides(H,tb(x,z,.0)).forEach(([Fc,a,b])=>{ const P=C.spread(a+.5,b-.5,3).map(s=>[s,wy]); C.wall(Fc,a,b,top+.3,TH-.5,'white',{len:1.4,h:.9,holes:C.holes(P,1.15,1.25)}); deep(H,Fc,P,1.15,1.25,{nx:2,ny:1,warm:.3}); }); const y=C.seamroof(RF.tower(x,z)).top;
    const S=[],Q=[],cx=(a0+a1)/2,cz=(b0+b1)/2,sx=x>0?a1-1.1:a0+1.1,sz=z>0?b1-1.1:b0+1.1; S.push([H.at(H.cy(.4,.45,1.0,10),sx,y+.5,sz),DK],[H.at(H.cy(.6,.5,.85,14),sx+.25,y+1.4,sz+.25,0,-.6,-1.2),[214,208,190]]); Q.push([H.at(H.cy(.52,.52,.06,14),sx+.62,y+1.56,sz+.5,0,-.6,-1.2),[255,238,196]]); S.push([bg([cx-1.6,y,cz-1.6],[cx-1.6,y+4.4,cz-1.6],.07,.04,4),DK]); mesh(S); mesh(Q,m.sign); add(new THREE.SphereGeometry(.2,8,6),m.lamp,cx-1.6,y+4.5,cz-1.6); if(z>0||x<0) C.solar(cx+.3,cz-.6,y,{n:2,k:1.15}); else C.coolers(cx+.4,cz-.4,y,{n:2,k:1.2}); }
  if(x>0){ const L=[],Fc=face('x',a1),c=(b0+b1)/2+2.0; for(let y=.4;y<top;y+=.55) Fc.bb(L,c-.38,c+.38,y,y+.08,.52,.64,DK); [-.42,.36].forEach(o2=>Fc.bb(L,c+o2,c+o2+.08,.3,top+.6,.5,.66,DK)); for(let y=3;y<top-1;y+=2.4) Fc.bb(L,c-.6,c+.6,y,y+.1,.4,1.2,[150,148,136]); mesh(L); } }

// gatehouse: two concrete blocks on golden stone flanking the gate, the bridge between them with the board, sand steel gate, stripes, barrier
function gatehouse(H,{nogate=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,trim,hazard}=H, C=kit(H), G0=GH+.4;
  [-1,1].forEach(sd=>{ const o=pyl(sd), F=sides(H,o); if(burnt){ const h=sd>0?GTH-3.4:GTH-1.2; C.solid({x0:GT0+.2,x1:GT1-.2,z0:o.z0+.2,z1:o.z1-.2},0,h-1.4,m.rub); F.forEach(([Fc,a,b],j)=>{ const hf=s=>h-.5+Math.sin(s*1.1+j)*1.2; C.brokenwall(Fc,a,b,s=>Math.min(G0,hf(s)),{kind:'stone',len:1.6,h:.8}); C.brokenwall(Fc,a,b,hf,{kind:'conc',cols:WK,y0:G0}); }); return; }
    C.solid(o,0,GTH-.3,m.slab); F.forEach(([Fc,a,b],j)=>{ const c=(a+b)/2, S1=j<2?[[c,3.4]]:[], S2=j<2?[[c-1.1,8.3],[c+1.1,8.3]]:[]; deep(H,Fc,S1,.8,1.9,{nx:1,ny:1,warm:0}); deep(H,Fc,S2,1.0,1.9,{nx:1,ny:2,warm:.3}); C.wall(Fc,a,b,.05,G0,'stone',{k:1.15,holes:C.holes(S1,.8,1.9)}); C.wall(Fc,a,b,G0+.25,GTH-.35,'conc',{cols:CO,holes:C.holes(S2,1.0,1.9)}); C.stringcourse(Fc,a-.1,b+.1,G0+.12,{h:.34,d:.4,q:C.BETON[2]}); }); C.seamroof(RF.pyl(sd)); });
  if(burnt){ const L=[]; bb(L,GT0+.6,GT1-.6,0,.8,-GZ,GZ,[70,68,64]); mesh(L); [-1,1].forEach(s=>{ const g=H.group(GT1+.2,.35,s*1.9); g.rotation.set(.1*s,.2*s,1.42); const M=[]; bb(M,-.12,.12,0,GH-1,-1.7,1.7,[92,82,60]); for(let i=0;i<6;i++) bb(M,.12,.24,.2,GH-1.2,-1.6+i*.55,-1.2+i*.55,shade([112,100,74],.2)); g.add(mesh(M)); }); return; }
  { const y0=G0+.25, F=face('x',GT1-.15); bx(GT0+.4,GT1-.17,y0-.2,GTH-.4,-GZ,GZ,m.slab); C.wall(F,-GZ,GZ,y0+.3,GTH-.45,'conc',{cols:CO}); C.wall(C.flip(face('x',GT0+.4)),-GZ,GZ,y0,GTH-.45,'conc',{cols:CO}); const L=[]; for(let i=0;i<4;i++) bb(L,GT0+.2,GT1+.35,y0-.45,y0+.02,-GZ+i*GZ/2+.01,-GZ+(i+1)*GZ/2-.01,shade([230,222,203],.05)); for(let i=0;i<4;i++) bb(L,GT1-.6,GT1+.2,GTH-.5,GTH+.45,-GZ+i*GZ/2+.01,-GZ+(i+1)*GZ/2-.01,shade(pick(CO),.06)); mesh(L); trim(F,-GZ+.1,GZ-.1,y0+.5,.45); C.hsign(F,0,y0+2.85,'בסיס',{size:1.65,pad:.5}); }
  bx(GT0+.4,GT1-1.2,0,G0,-GZ,GZ,m.black);
  if(!nogate){ const F=face('x',GT1-1.0),L=[]; [[-GZ+.1,-.05],[.05,GZ-.1]].forEach(([a,b])=>{ F.bb(L,a,b,.1,GH,.0,.25,TS[1]); const n=Math.round((b-a)/.42); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.05,a+(i+1)*(b-a)/n-.05,.3,GH-.2,.25,.4,shade(pick(TS),.14)); [1.0,GH/2,GH-1.0].forEach(y=>F.bb(L,a,b,y-.15,y+.15,.25,.5,[204,188,148])); }); F.bb(L,-GZ,GZ,0,.1,-.2,.6,[90,94,96]); mesh(L); }
  hazard(face('x',GT1),-GZ-.6,-GZ,0,G0,0,.6,1); hazard(face('x',GT1),GZ,GZ+.6,0,G0,0,.6,1);
  { const L=[],x=W1+2.0; bb(L,x-.3,x+.3,0,.9,GZ+.4,GZ+.9,[206,198,178]); mesh(L); C.boom(x,-GZ-1.0,2*GZ+1.6,{ax:'z',y:1.1}); } }

// the keep: golden stone ground floor, two concrete floors with deep windows between flat piers, steel door under a slab, white command room, gun turret, mast
function keep(H,{part=0,burnt=0}={}){ const {m,bx,bb,bg,mesh,shade,pick,face,hazard,add,THREE,lattice,group,dishAt,shutter}=H, C=kit(H), F=sides(H,keepb), n=[5,5,5,5], WW=1.35, WHH=1.9;
  const cols=j=>C.spread(F[j][1]+.5,F[j][2]-.5,n[j]), P=j=>cols(j).flatMap((s,i)=>KWY.filter((y,f)=>!(j===0&&f===0&&i>1&&i<4)).map(y=>[s,y])), DOOR=[-2.6,1.4,0,3.7];
  if(burnt){ bx(KX0+.4,KX1-.4,0,KH-4.6,KZ0+.4,KZ1-.4,m.rub); const HF=[s=>KH-1.5-Math.abs(s+1)*.45,s=>KH-3.4+Math.sin(s*.5)*2,s=>KH+.2,s=>KH-.6]; F.forEach(([Fc,a,b],j)=>{ const hs=C.holes(P(j),WW,WHH); C.brokenwall(Fc,a,b,s=>Math.min(KF[1],HF[j](s)),{kind:'stone',len:1.7,h:.8,holes:j?hs:[...hs,DOOR]}); C.brokenwall(Fc,a,b,HF[j],{kind:'conc',cols:WK,y0:KF[1],holes:hs}); const L=[]; P(j).forEach(([s,y])=>{ if(y+1.6>HF[j](s)) return; Fc.bx(s-WW/2,s+WW/2,y-WHH/2,y+WHH/2,-.02,.05,m.black); [-1,1].forEach(e=>Fc.bb(L,s+e*(WW/2+.12)-.13,s+e*(WW/2+.12)+.13,y-WHH/2-.2,y+WHH/2+.2,0,.4,shade([168,156,130],.12))); Fc.bb(L,s-WW/2-.25,s+WW/2+.25,y+WHH/2,y+WHH/2+.25,0,.45,shade([158,146,120],.12)); }); mesh(L); });
    face('x',KX1).bx(...DOOR,-.02,.05,m.black); C.brokenroof({...RF.keep,y:KH-2.2,keep:.4,drop:4}); const L=[]; C.strip(L,C.segs(room,0,1.3).filter((s,i)=>i%4!==1),KH-1.8,KH+1.4,-.4,0,()=>pick(C.soot(C.WHITEB)),{v:.2}); C.strip(L,C.segs(room,0,1.3).filter((s,i)=>i%3===0),KH+1.4,KH+2.8,-.4,0,()=>pick(C.soot(C.WHITEB)),{v:.2}); mesh(L); C.solid({x0:UX0+1,x1:UX1-1,z0:UZ0+1,z1:UZ1-1},KH-4.6,KH-.2,m.rub); C.solar(1.4,-4.6,KH-2.0,{n:2,k:1.4,burnt:1});
    { const t=C.turret(m.rub,m.dark,m.rub,0); t.position.set(-1.6,KH+.1,3.6); t.rotation.set(.35,-.7,-.3); } return; }
  C.solid(keepb,0,KH-.1,m.slab); F.forEach(([Fc,a,b],j)=>{ const Q=P(j), hs=C.holes(Q,WW,WHH), S=cols(j), e=S[1]-S[0]; deep(H,Fc,Q,WW,WHH,{nx:2,ny:1}); C.wall(Fc,a,b,.05,KF[0]-.15,'stone',{k:1.15,holes:j?hs:[...hs,DOOR]}); C.wall(Fc,a,b,KF[0]+.1,KF[1]-.12,'stone',{k:1.0,holes:hs}); C.wall(Fc,a,b,KF[1]+.1,KH-.15,'conc',{cols:CO,holes:hs}); C.stringcourse(Fc,a-.1,b+.1,KF[1],{h:.3,d:.4,q:C.BETON[2]}); C.stringcourse(Fc,a-.1,b+.1,KF[0],{h:.36,d:.44,q:C.BETON[2]}); piers(H,Fc,[a+.45,...S.slice(1).map(s=>s-e/2),b-.45],KF[0]+.2,KH-.5,{w:.85,d:.44}); });
  { const FX=F[0][0], L=[],Q=[]; shutter(FX,-2.6,1.4,.1,3.6,TS[0]); hazard(FX,-3.2,-2.6,0,3.7,0,.6,1); hazard(FX,1.4,2.0,0,3.7,0,.6,1); for(let i=0;i<4;i++) FX.bb(L,-4.0+i*1.7+.01,-4.0+(i+1)*1.7-.01,3.85,4.2,0,2.4,shade([236,230,214],.04)); [-3.8,2.6].forEach(s=>FX.bb(L,s-.16,s+.16,0,3.85,2.0,2.32,[214,204,180])); [-6.6,4.4].forEach(s=>{ FX.bb(L,s-.4,s+.4,4.4,4.65,0,1.2,DK); FX.bb(Q,s-.32,s+.32,4.28,4.4,.3,1.1,LT); }); mesh(L); mesh(Q,m.sign); }
  const y=C.seamroof(RF.keep).top; C.solar(1.35,-3.6,y,{n:4,k:1.35}); C.solar(-3.4,4.75,y,{n:4,k:1.25,ax:'x'}); C.coolers(-11.8,-5.2,y,{n:3,k:1.2});
  if(part){ C.cframe({...room,r:0},[UH-.4],{y0:y-.1,nx:2,nz:2,w:.45,slabs:0,props:0}); C.box(room,y,y+1.3,'white',{core:0,hx:0}); C.roofframe({...RF.room,part:.4,prop:2.6}); H.scaffold(face('x',UX1),UZ0,UZ1,UH-KH-1,.4); return; }
  { C.solid(room,y,UH-.4,m.black,-.12); C.box(room,y,y+1.25,'white',{core:0,len:1.5}); C.ring(room,y+1.3,{h:.18,d:.3,q:C.WHITEB[2]}); C.glassband(room,y+1.4,y+2.75,{core:0,w:1.25,warm:.3}); C.ring(room,y+2.85,{h:.2,d:.6,q:C.WHITEB[2]}); C.box(room,y+2.95,UH-.4,'white',{core:0,len:1.5,h:1}); const yt=C.seamroof(RF.room).top;
    const g=group((UX0+UX1)/2+.9,yt-.05,(UZ0+UZ1)/2-.3); g.name='turret'; g.rotation.y=-.5; add(H.cy(1.75,1.9,.4,20),m.dark,0,.2,0,g); const t=C.turret(); t.position.set(0,.36,0); t.scale.setScalar(1.12); g.add(t); }
  { const L=[]; bb(L,MX-1.1,MX+1.1,y,y+.5,MZ-1.1,MZ+1.1,[206,198,178]); lattice(L,[MX,y+.5,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.55,[214,214,204],.1);
    [[KX1-.8,KZ1-.8],[KX0+.8,KZ0+.8],[KX1-.8,KZ0+1.0]].forEach(([x,z])=>{ L.push([bg([MX,MH*.68,MZ],[x,y+.3,z],.03,.03,3),[60,60,60]]); bb(L,x-.2,x+.2,y,y+.3,z-.2,z+.2,[150,148,142]); });
    [MH-6,MH-10].forEach(h=>{ bb(L,MX-.15,MX+.15,h,h+2.4,MZ+.6,MZ+.95,[238,235,226]); bb(L,MX+.6,MX+.95,h+.4,h+2.2,MZ-.15,MZ+.15,[238,235,226]); bb(L,MX-.95,MX-.6,h+.4,h+2.2,MZ-.15,MZ+.15,[238,235,226]); }); L.push([bg([MX,MH,MZ],[MX,MH+3,MZ],.08,.04,4),DK]); bb(L,MX+.5,MX+1.0,MH-14.4,MH-13.8,MZ+.3,MZ+1.0,DK); mesh(L);
    add(new THREE.BoxGeometry(1.35,1.4,1.35),m.team,MX,MH-2.4,MZ); add(new THREE.SphereGeometry(.24,8,6),m.lamp,MX,MH+3.1,MZ); dishAt(MX+.9,MH-14,MZ+.7,1.1,Math.PI/4,1.2); } }

// barracks: sand render over a stone foot, windows with green shutters to the yard, a long row of water heaters on the flat roof
function barracks(H,{burnt=0}={}){ const {m,bx}=H, C=kit(H), F=sides(H,bar), S=C.spread(BX0+.6,BX1-.6,8), P=[...S.map(s=>[s,4.7]),...S.filter((s,i)=>i%3!==1).map(s=>[s,1.8])], D=S.filter((s,i)=>i%3===1);
  if(burnt){ bx(BX0+.3,BX1-.3,0,1.2,BZ0+.3,BZ1-.3,m.rub); F.forEach(([Fc,a,b],j)=>C.brokenwall(Fc,a,b,s=>BH-1.8+Math.sin(s*.4+j)*1.4,{kind:'sand',cols:WK,holes:j===1?C.holes(P,1.2,1.5):[]})); C.brokenroof({...RF.bar,y:BH-1.8,keep:.4,drop:3}); return; }
  C.solid(bar,0,BH-.1,m.slab); F.forEach(([Fc,a,b],j)=>{ const Q=j===1?P:j===0?[[(a+b)/2,4.7]]:[], hs=[...C.holes(Q,1.2,1.5),...(j===1?D.map(s=>[s-.8,s+.8,0,2.75]):[])]; C.windows(Fc,Q,1.2,1.5,{style:'plain',shut:C.GREENSH,k:.85,warm:.3}); C.wall(Fc,a,b,.05,1.0,'stone',{k:.95,holes:hs}); C.wall(Fc,a,b,1.05,BH-.15,'sand',{holes:hs}); }); D.forEach(s=>C.doors(F[1][0],s,1.4,2.6,{n:1}));
  const y=C.seamroof(RF.bar).top; C.solar(-2.6,-17.0,y,{n:7,k:1.35,ax:'x'}); C.coolers(-15.6,-17.4,y,{n:3,k:1.2}); }

// courtyard: T-walls screening the keep door, stores under a desert net, earth baskets, a flag mast and a light mast
function yard(H){ const {bb,mesh,bg,add,m,THREE,rounds,drum,flag}=H, C=kit(H), SA=[176,156,110];
  C.twall(KX1+5.6,-6.4,KX1+5.6,4.4,{h:3.6}); C.twall(KX1+.8,-7.0,KX1+5.0,-7.0,{h:3.6}); C.net(-19.2,-7.2,8.6,15.4,4.0,{h:1.4,step:4.0,skirt:1.0}); C.hesco(-5.8,9,-5.8,15,{rows:2}); flag(12.0,-11.0,11,0,1.1);
  const P=[]; rounds(P,KX1+2.2,-4.6); rounds(P,KX1+2.2,-2.4); drum(P,KX1+3.0,2.0,SA); drum(P,KX1+3.0,3.2,SA); drum(P,KX1+1.8,2.6,[150,58,44]); for(let i=0;i<4;i++) bb(P,-18+i*2.4,-16+i*2.4,0,1.0+(i%2)*.5,11,14.6,H.shade([164,146,104],.2)); mesh(P);
  const Q=[]; Q.push([bg([18.4,0,6.0],[18.4,12,6.0],.18,.12,8),[214,208,192]]); bb(Q,17.6,19.2,12,12.4,5.2,6.8,DK); mesh(Q); add(new THREE.BoxGeometry(1.4,.14,1.4),m.lamp,18.4,11.94,6.0); }
}
