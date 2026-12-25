// French military base (fr-fort), 5 × 5 tiles: the same plan as `fort`. Kept: the square compound of thick walls with a parapet walk, four
// proud corner towers with observation cabs, the gatehouse on the sunny +X wall, the stepped keep with its remote gun turret and comms mast,
// the barracks along the back wall, the blast barriers and the stores in the yard.
// French: a Vauban fort brought up to date. Sloped sandstone ramparts with a round cordon and broad merlons, pointed bastions under the four corner
// towers so the plan reads as a star, limestone towers and a gatehouse under steep slate roofs, dark green gates under the sign FORT, a cream concrete
// keep that carries a Maginot steel turret (the moving group `turret`), slate barracks with dormers and chimneys.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const W0=-22, W1=22, WT=1.7, WH=7.2;                         // wall outer line, thickness, walk height
const PH=1.3;                                               // parapet height above the walk
const T=6.6, TO=1.2, TH=13.2, TC=3.0;                        // corner tower size, how far it stands proud, height, cab height
const CORN=[[W1,W1],[W1,W0],[W0,W1],[W0,W0]];                 // corners (x,z)
const GZ=4.2, GH=5.6;                                       // gate half width, gate height
const GT0=W1-4.6, GT1=W1+1.3, GW=5.2, GTH=11.6;              // gatehouse towers: x range, width along the wall, height
const KX0=-13.0, KX1=3.4, KZ0=-9.4, KZ1=6.6, KH=12.0;        // keep
const UX0=-10.4, UX1=-.4, UZ0=-6.6, UZ1=2.6, UH=KH+4.4;      // keep upper block (command room)
const MX=-11.4, MZ=4.4, MH=29;                              // comms mast foot on the keep roof, top
const BX0=-17.6, BX1=8.6, BZ0=-20.3, BZ1=-14.6, BH=6.4;       // barracks along the back wall
const PREC=[[214,205,183],[205,196,174],[222,214,193],[197,188,166]], SC=[[142,130,108],[120,109,90],[157,145,121],[103,94,79]];
const HONEY=[[204,178,136],[193,167,126],[213,189,149],[182,157,118],[200,173,132]], FOOT=[[166,152,130],[154,141,120],[177,163,141]], PALE=[[228,217,192],[219,207,181],[234,225,203]], STEEL=[[108,116,112],[99,107,103],[118,126,121]];
const DK=[52,60,66], LT=[255,226,160], W=[214,220,222], OD=[[50,82,66],[44,74,59],[57,90,73]], RIB=[226,217,194];
// corner bastions: an arrowhead with its point on the lot corner, flanks running back to the walls; heights of the foot and the cordon
const BS=24.0, BA=[23.3,16.3], BN=[21.4,14.9], BTOP=6.4, BLEAN=.75;
const kit=H=>H.frKit||(H.frKit=FR(H));
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the four wall runs: outer face, inner face, along-range, and the gate hole on the east wall
const RUNS=[
  {id:'E',out:H=>H.face('x',W1),inn:H=>flip(H.face('x',W1-WT)),s:[W0,W1],box:[W1-WT,W1,W0,W1],gate:1},
  {id:'S',out:H=>H.face('z',W1),inn:H=>flip(H.face('z',W1-WT)),s:[W0,W1],box:[W0,W1,W1-WT,W1]},
  {id:'W',out:H=>flip(H.face('x',W0)),inn:H=>H.face('x',W0+WT),s:[W0,W1],box:[W0,W0+WT,W0,W1]},
  {id:'N',out:H=>flip(H.face('z',W0)),inn:H=>H.face('z',W0+WT),s:[W0,W1],box:[W0,W1,W0,W0+WT]}];
const SEG=r=>r.gate?[[W0+T-TO,-GZ-GW],[GZ+GW,W1-T+TO]]:[[W0+T-TO,W1-T+TO]];   // stretches of wall between towers
// every slate roof, shared by all states
const ROOF={
  tower:(x,z)=>{ const [a0,a1,b0,b1]=tbox(x,z); return {kind:'hip',x0:a0+.1,x1:a1-.1,z0:b0+.1,z1:b1-.1,y:TH+.1,h:4.0,over:.4,mat:'slate',fine:.8,epi:1,snow:0}; },
  gate:{x0:GT0+.4,x1:GT1-.1,z0:-GZ-.3,z1:GZ+.3,y:GTH-.1,h:3.4,over:.35,kind:'hip',ax:'z',mat:'slate',fine:.8,crest:1,snow:0},
  pylon:(b0,b1)=>({x0:GT0,x1:GT1,z0:b0,z1:b1,y:GTH,h:4.6,over:.35,kind:'hip',mat:'slate',fine:.8,epi:1,snow:0}),
  room:{x0:UX0,x1:UX1,z0:UZ0,z1:UZ1,y:UH-.5,h:2.1,run:1.0,over:.45,kind:'skirt',mat:'slate',fine:.8,snow:0},
  bar:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BH,h:4.4,over:.45,kind:'hip',ax:'x',mat:'slate',dormers:{n:[0,7],t:.14,w:1.2,h:1.5}} };

registerBuilding({ id:'fr-fort', name:'French Military Base', role:'Fortified stronghold, holds 12 infantry · 5 × 5 tiles', dist:122, ty:12, seed:547,
// the remote gun turret on the keep scans its arc: 35 degrees either way across the gate side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.6*Math.sin(2*Math.PI*t); } },

build(H){
  const {m,mesh,bb,shade,pick,tufts,barrier,rounds,drum,GRN,RED}=H;
  RUNS.forEach(r=>wall(H,r,{}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{}));
  gatehouse(H,{}); keep(H,{}); barracks(H,{}); yard(H);
  [[W1+2.2,-GZ-3.2,0],[W1+2.2,GZ+3.2,0]].forEach(q=>barrier(...q));
  tufts([[W1+1.6,-14],[W1+1.6,14],[-10,W1+1.4],[8,W1+1.4],[W0-1.2,4],[2,W0-1.3]]);
},

// 1: strip footings round the square, first wall panels and starter bars, tower and keep bases, panels stacked inside
build1(H){
  const {m,mesh,bb,bx,shade,pick,siteboard,steelframe,PRIMER,YEL}=H, L=[];
  RUNS.forEach(r=>{ const [x0,x1,z0,z1]=r.box; bx(x0-.3,x1+.3,0,.5,z0-.3,z1+.3,m.slab); SEG(r).forEach(([a,b],k)=>{ const n=Math.round((b-a)/2.3); for(let i=0;i<n;i++){ const s0=a+i*(b-a)/n,s1=s0+(b-a)/n, h=(i+k*3+r.id.charCodeAt(0))%5<2?2.6:.5; if(h<1) continue; r.id==='E'||r.id==='W'?bb(L,x0+.1,x1-.1,.5,h,s0+.04,s1-.04,shade(pick(PREC),.15)):bb(L,s0+.04,s1-.04,.5,h,z0+.1,z1-.1,shade(pick(PREC),.15)); }
    for(let i=0;i<Math.round((b-a)/1.2);i++){ const s=a+.6+i*1.2; r.id==='E'||r.id==='W'?bb(L,(x0+x1)/2-.05,(x0+x1)/2+.05,.5,2.0,s-.05,s+.05,[120,84,60]):bb(L,s-.05,s+.05,.5,2.0,(z0+z1)/2-.05,(z0+z1)/2+.05,[120,84,60]); } }); });
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); bx(a0,a1,0,.6,b0,b1,m.slab); [[a0,b0],[a1,b0],[a0,b1],[a1,b1]].forEach(([p,q])=>bb(L,p-.25+(p===a0?.4:-.4),p+.25+(p===a0?.4:-.4),.6,3.4,q-.25+(q===b0?.4:-.4),q+.25+(q===b0?.4:-.4),shade(PRIMER[0],.2))); });
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); steelframe(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,KH,{nx:4,nz:4,floors:3,upto:.26,cols:PRIMER});
  for(let i=0;i<4;i++) for(let k=0;k<2;k++) bb(L,6+i*2.5,8.2+i*2.5,.05+k*.45,.45+k*.45,10,12,shade(pick(PREC),.15)); for(let i=0;i<6;i++) bb(L,6,14,.5*(i>>1)+.05,.5*(i>>1)+.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  mesh(L); siteboard(W1+1.6,10,0);
},

// 2: walls up to the walk with formwork and scaffold on the front, tower frames, keep frame with floors, barracks frame, bare rafters of every roof
build2(H){
  const {m,mesh,bb,bx,shade,pick,face,siteboard,scaffold,steelframe,PRIMER,skin}=H;
  RUNS.forEach(r=>wall(H,r,{h:r.id==='E'||r.id==='S'?WH*.7:WH,bare:1}));
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); bx(a0,a1,0,.6,b0,b1,m.slab); bastion(H,x,z,{h:WH*.6,bare:1}); steelframe(a0+.3,a1-.3,b0+.3,b1-.3,TH,{nx:1,nz:1,floors:4,cols:PRIMER}); });
  [[-GZ-GW,-GZ],[GZ,GZ+GW]].forEach(([a,b])=>steelframe(GT0+.3,GT1-.3,a+.3,b-.3,GTH,{nx:1,nz:1,floors:3,cols:PRIMER}));
  bx(KX0,KX1,0,.5,KZ0,KZ1,m.slab); steelframe(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,KH,{nx:4,nz:4,floors:3,cols:PRIMER}); [KH/3,2*KH/3].forEach(y=>bx(KX0+.4,KX1-.4,y-.3,y,KZ0+.4,KZ1-.4,m.slab));
  steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:5,nz:1,floors:2,cols:PRIMER});
  { const C=kit(H); CORN.forEach(([x,z])=>C.roofframe({...ROOF.tower(x,z),wood:0})); C.roofframe({...ROOF.gate,wood:0}); [[-GZ-GW,-GZ],[GZ,GZ+GW]].forEach(q=>C.roofframe({...ROOF.pylon(...q),wood:0})); C.roofframe({...ROOF.bar,part:.4}); }
  scaffold(face('x',W1),W0+T,-GZ-GW,WH*.7+1.2); scaffold(face('z',W1),W0+T,W1-T,WH*.7+1.2);
  siteboard(W1+1.6,10,0);
},

// 3: walls and towers finished but a gap in the near wall and one cab missing; keep clad and roofed, command room framed, no turret, mast or gate leaves yet
build3(H){
  const {m,mesh,bb,bx,shade,pick,face,siteboard,scaffold,steelframe,PRIMER}=H;
  RUNS.forEach(r=>wall(H,r,{gap:r.id==='S'?[-2,8]:null}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{cab:i!==0}));
  gatehouse(H,{nogate:1}); keep(H,{part:1}); barracks(H,{}); scaffold(face('z',W1),-2.4,8.4,WH-.4);
  { const L=[]; for(let i=0;i<3;i++) for(let k=0;k<2;k++) bb(L,-1+i*2.5,1.2+i*2.5,.05+k*.45,.45+k*.45,14,16,shade(pick(PREC),.15)); mesh(L); }
  siteboard(W1+1.6,10,0);
},

// stormed: the near wall breached, towers shot down to stumps but one, the keep gutted with its command room gone, roofs burnt to the rafters, mast down
destroyed1(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,trim,lattice}=H;
  scorch(W0,W1,W0,W1);
  RUNS.forEach(r=>wall(H,r,{burnt:1,gap:r.id==='S'?[-6,5]:r.id==='E'?null:null}));
  CORN.forEach(([x,z],i)=>tower(H,x,z,{burnt:1,stump:[0,7.6,4.2,10.4][i]}));
  gatehouse(H,{burnt:1}); keep(H,{burnt:1}); barracks(H,{burnt:1});
  { const L=[]; lattice(L,[KX0+2,KH-1,KZ0+1.8],[KX0-6.4,1.0,KZ0+16],[0,1,0],[1,0,0],.55,[120,120,118],.1); mesh(L); }
  { const C=kit(H); C.tilefall(-8,8,W1-8,W1-3,28,'slate'); C.tilefall(6,18,-8,8,24,'slate'); }
  rubble(-5.6,6.4,W1-5,W1-.2,2.6,90,{ember:.1}); rubble(KX0+.6,KX1-.6,KZ0+.6,KZ1-.6,3.6,140,{ember:.14}); rubble(W1-4,W1+1.4,-4,4,1.2,40);
},

// low heap: the line of the walls as broken stubs, rubble heaps, green roof sheets, the keep's ground floor and the mast lying across it
destroyed2(H){
  const {m,mesh,bb,bx,bg,shade,pick,face,broken,rubble,scorch,lattice}=H;
  scorch(W0,W1,W0,W1);
  RUNS.forEach(r=>{ const [x0,x1,z0,z1]=r.box; bx(x0,x1,0,.6,z0,z1,m.rub); [r.out(H),r.inn(H)].forEach(F=>broken(F,r.s[0],r.s[1],s=>(r.gate&&Math.abs(s)<GZ)?0:1.6+Math.sin(s*.6+r.id.length)*1.0,{t:.8})); rubble(x0-1,x1+1,z0-1,z1+1,1.8,60); });
  CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); rubble(a0-.6,a1+.6,b0-.6,b1+.6,3.0,60); });
  bx(KX0,KX1,0,.7,KZ0,KZ1,m.rub); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>2.2+Math.sin(s)*.8,{t:.5}));
  rubble(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,3.6,200); rubble(BX0,BX1,BZ0,BZ1,1.8,90);
  { const C=kit(H); C.tilefall(KX0+1,KX1-1,KZ0+1,KZ1-1,72,'slate',2.8); C.tilefall(BX0+1,BX1-1,BZ0+.6,BZ1-.6,48,'slate',1.6); CORN.forEach(([x,z])=>{ const [a0,a1,b0,b1]=tbox(x,z); C.tilefall(a0+.6,a1-.6,b0+.6,b1-.6,14,'slate',2.4); }); }
  { const L=[]; lattice(L,[KX0+1.2,1.2,KZ0+1.6],[KX0+15,.9,KZ0+22],[0,1,0],[.8,0,-.6],.5,[110,110,108],.09); mesh(L); }
}});

// ---------- parts ----------
const tbox=(x,z)=>{ const a0=x>0?x-T+TO:x-TO, b0=z>0?z-T+TO:z-TO; return [a0,a0+T,b0,b0+T]; };

// sloped sandstone facing on a wall: courses of large blocks, each a little further back, dark foot, pale chains at c (positions)
function talus(H,F,a,b,y1,{cols=HONEY,chains=[],lean=.85,top=null}={}){ const {mesh,shade,pick,R}=H, L=[], n=Math.max(1,Math.round(y1/.74)), h=y1/n; for(let j=0;j<n;j++){ const d=.12+lean*(1-(j+.5)/n), k=Math.max(1,Math.round((b-a)/1.35)), e=(b-a)/k, o=j%2?.5:0; for(let i=-1;i<k;i++){ const s0=Math.max(a,a+(i+o)*e),s1=Math.min(b,a+(i+1+o)*e); if(s1-s0<.15||top&&(j+.5)*h>top((s0+s1)/2)) continue; F.bb(L,s0+.025,s1-.025,j*h+.025,(j+1)*h-.025,-.1,d+R()*.05,shade(pick(j<1&&cols===HONEY?FOOT:cols),.12)); }
    chains.forEach(c=>{ if(top&&(j+.5)*h>top(c)) return; const w=j%2?.85:.55; F.bb(L,c-w,c+w,j*h+.02,(j+1)*h-.02,0,d+.16,shade(pick(cols!==HONEY?cols:PALE),.08)); }); } mesh(L); }
// a round moulding of cast lengths between two points
function cordon(H,L,p,q,r=.2){ const l=Math.hypot(q[0]-p[0],q[2]-p[2]),n=Math.max(1,Math.round(l/1.3)); for(let i=0;i<n;i++){ const f=t=>p.map((v,k)=>v+(q[k]-v)*t); L.push([H.bg(f((i+.02)/n),f((i+.98)/n),r,r,8),H.shade([228,218,194],.06)]); } }
// pointed bastion under a corner tower: battered stone faces, cordon, parapet blocks with sloping tops, paved top, plain stone gorge to the yard. h: height built so far, burnt: ragged
function bastion(H,cx,cz,{h=BTOP,bare=0,burnt=0}={}){ const {THREE,add,mesh,m,at,GEO,shade,pick,R}=H, sx=Math.sign(cx), sz=Math.sign(cz), L=[], cols=burnt?SC:HONEY;
  const mk=k=>[[BN[1],W1-1.5],[BN[1]+.2,BN[0]+.6+k*.2],[BA[1],BA[0]+k],[BS+k*.35,BS+k*.35],[BA[0]+k,BA[1]],[BN[0]+.6+k*.2,BN[1]+.2],[W1-1.5,BN[1]]].map(([x,z])=>[x*sx,z*sz]), B=mk(0), T=mk(-BLEAN);
  const at2=(i,t,f)=>{ const k=(i+1)%B.length,a=B[i],b=B[k],c=T[i],e=T[k],p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t],q=[c[0]+(e[0]-c[0])*t,c[1]+(e[1]-c[1])*t]; return [p[0]+(q[0]-p[0])*f,p[1]+(q[1]-p[1])*f]; };
  // solid behind the stone
  { const f=h/BTOP, C0=mk(-.14), C1=mk(-.14-BLEAN*f), y1=h-(burnt?1.0:.05), p=[], tri=(a,b,c)=>p.push(...a,...b,...c,...a,...c,...b); for(let i=0;i<C0.length;i++){ const k=(i+1)%C0.length,a=[C0[i][0],0,C0[i][1]],b=[C0[k][0],0,C0[k][1]],c=[C1[k][0],y1,C1[k][1]],d=[C1[i][0],y1,C1[i][1]]; tri(a,b,c); tri(a,c,d); if(i>0&&i<C0.length-1) tri([C1[0][0],y1,C1[0][1]],d,c); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); add(g,burnt?m.rub:m.black); }
  const n=Math.max(1,Math.round(h/.74)), e=h/n; for(let i=0;i<B.length;i++){ const i1=(i+1)%B.length,outer=i>0&&i<B.length-2,len=Math.hypot(B[i1][0]-B[i][0],B[i1][1]-B[i][1]), k=Math.max(1,Math.round(len/1.35)), ang=-Math.atan2(B[i1][1]-B[i][1],B[i1][0]-B[i][0]);
    for(let j=0;j<n;j++){ const f=(j+.5)*e/BTOP,o=j%2?.5:0; for(let c=-1;c<k;c++){ const t0=Math.max(0,(c+o)/k),t1=Math.min(1,(c+1+o)/k); if(t1-t0<.12/k) continue; if(burnt&&j>n-3&&R()<.4) continue; const p=at2(i,(t0+t1)/2,f),edge=outer&&((t0===0&&i>1)||(t1===1&&i<B.length-3)); L.push([at(GEO((t1-t0)*len-.05+(edge?.12:0),e-.05,.42+(edge?.14:0)),p[0],(j+.5)*e,p[1],0,ang,0),shade(pick(burnt?SC:edge&&(j%2||t1-t0<.8/k)?PALE:j<1?FOOT:cols),.12)]); } }
    if(bare||burnt||!outer) continue; const y=h, P=T[i], Q=T[i+1]; cordon(H,L,[P[0],y-.05,P[1]],[Q[0],y-.05,Q[1]],.26);
    // parapet: long blocks with sloping tops and narrow embrasures
    const kk=Math.max(1,Math.round(len/2.7)); for(let c=0;c<kk;c++){ const t=(c+.5)/kk, lx=(Q[0]-P[0])*t+P[0], lz=(Q[1]-P[1])*t+P[1], nx=-(Q[1]-P[1])/len, nz=(Q[0]-P[0])/len, sg=(lx*nx+lz*nz)>0?1:-1, w=len/kk-.35, ox=-sg*nx*.35, oz=-sg*nz*.35; for(const u of [-.25,.25]) L.push([at(GEO(w/2-.03,.8,.7),lx+ox+Math.cos(ang)*w*u,y+.4,lz+oz-Math.sin(ang)*w*u,0,ang,0),shade(pick(HONEY),.1)]);
      const g=GEO(w+.08,.2,.86); g.rotateX((Math.sign(nz*Math.cos(ang)+nx*Math.sin(ang))||1)*sg*.2); L.push([at(g,lx+ox,y+.92,lz+oz,0,ang,0),shade(pick(PALE),.06)]); } }
  // paving on top
  if(!burnt){ const a=BN[1]+.4,b=W1-.6,q=6,w=(b-a+1.4)/q; for(let i=0;i<q;i++) for(let j=0;j<q;j++){ const x=a+(i+.5)*w,z=a+(j+.5)*w; if(x+z>2*BS-2.6||Math.max(x,z)>BS-BLEAN-.9||(Math.max(x,z)>W1-.4&&Math.min(x,z)<17.4)) continue; L.push([at(GEO(w-.06,.1,w-.06),sx*x,h+.02,sz*z),shade(pick([[176,170,156],[166,160,147],[186,180,166]]),.1)]); } }
  mesh(L); }

// one wall run: solid core, sloped sandstone facing outside, stone panels in, walk tiles, cordon and broad merlons, inner rail, lamps, team band.
// h: height for the stages, bare: no parapet or kit, gap: [s0,s1] left open (build3 / breach), burnt: scorched and ragged
function wall(H,r,{h=WH,bare=0,gap=null,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,skin,trim,broken,YEL,bg}=H, O=r.out(H), I=r.inn(H), [x0,x1,z0,z1]=r.box, ax=r.id==='E'||r.id==='W', cols=burnt?SC:PREC, P={tw:2.3,th:1.5,cols,mt:m.any};
  SEG(r).forEach(([a,b])=>{ const parts=gap&&gap[0]<b&&gap[1]>a?[[a,gap[0]],[gap[1],b]].filter(([p,q])=>q-p>.5):[[a,b]];
    parts.forEach(([p,q])=>{ const hc=burnt?h-3:h; ax?bx(x0,x1,0,hc,p,q,burnt?m.rub:m.slab):bx(p,q,0,hc,z0,z1,burnt?m.rub:m.slab);
      if(burnt){ const hf=s=>h-.6-Math.abs(Math.sin(s*.45+r.id.length))*2.4-(gap&&Math.abs(s-(gap[0]+gap[1])/2)<(gap[1]-gap[0])/2+3?2.6:0); [O,I].forEach(F=>{ skin(F,p+.05,q-.05,.05,Math.max(.4,h-3.4),P); if(F===O&&h-3.4>1) talus(H,O,p+.1,q-.1,h-.9,{cols:SC,top:s=>Math.max(2.2,hf(s)-.3)}); broken(F,p,q,s=>Math.max(0,hf(s)),{t:.3,cols:SC}); }); return; }
      skin(I,p+.05,q-.05,.05,h-.05,P); { const c=[],k=Math.max(1,Math.round((q-p)/7)); for(let i=0;i<=k;i++) c.push(Math.min(q-.95,Math.max(p+.95,p+(q-p)*i/k))); talus(H,O,p+.05,q-.05,bare?Math.max(3.5,h-1.6):h-.5,{chains:c}); }
      if(bare) return;
      // walk: precast tiles; parapet: tall blocks with low embrasure sills between; inner steel rail
      const L=[],n=Math.round((q-p)/2.3); for(let i=0;i<n;i++){ const s0=p+i*(q-p)/n,s1=s0+(q-p)/n,c=shade(pick(cols),.1); ax?bb(L,x0+.05,x1-.05,h,h+.12,s0+.04,s1-.04,c):bb(L,s0+.04,s1-.04,h,h+.12,z0+.05,z1-.05,c);
        O.bb(L,s0+.02,s1-.02,h,h+.42,-.66,.14,shade(pick(PALE),.06)); for(const u of [0,1]) O.bb(L,s0+.17+u*(s1-s0-.34)/2+.015,s0+.17+(u+1)*(s1-s0-.34)/2-.015,h+.42,h+PH-.1,-.62,.1,shade(pick(HONEY),.1)); O.bb(L,s0+.13,s1-.13,h+PH-.1,h+PH+.04,-.66,.18,shade(pick(PALE),.06)); O.bb(L,s0+.13,s1-.13,h+PH+.04,h+PH+.2,-.66,-.22,shade(pick(PALE),.06)); }
      { const pt=s=>{ const T=[]; O.bb(T,s-.01,s+.01,h-.3,h-.28,.16,.18,[1,1,1]); const g=T[0][0]; g.computeBoundingBox(); const c=g.boundingBox.min; return [c.x,h-.16,c.z]; }; cordon(H,L,pt(p),pt(q),.24); }
      { const m2=Math.max(1,Math.round((q-p)/1.8)); [.6,1.15].forEach(y=>I.bb(L,p,q,h+y,h+y+.08,-.2,-.12,[110,118,120])); for(let k=0;k<=m2;k++) I.bb(L,p+k*(q-p)/m2-.04,p+k*(q-p)/m2+.04,h,h+1.2,-.2,-.12,[110,118,120]); }
      
      // lamps and cameras on the outside, drain spouts
      for(let s=p+4;s<q-2;s+=9){ O.bb(L,s-.35,s+.35,h-1.3,h-1.05,0,1.15,DK);   }
      mesh(L); const Q=[]; for(let s=p+4;s<q-2;s+=9) O.bb(Q,s-.28,s+.28,h-1.42,h-1.3,.5,1.1,LT); if(Q.length) mesh(Q,m.sign);
      if(r.id==='E'||r.id==='S') O.bx(p+.15,q-.15,h+.02,h+.38,.1,.2,m.team); }); });
  // gate threshold slab
  if(r.gate&&!bare){ bx(W1-WT-.4,W1+2.6,0,.12,-GZ,GZ,m.slab); } }

// corner tower: limestone shaft standing in a pointed bastion, slit windows, glazed cab under a steep slate roof, searchlight, aerial
function tower(H,x,z,{cab=1,burnt=0,stump=0}={}){ bastion(H,x,z,{burnt}); const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,broken,add,THREE,bg}=H, [a0,a1,b0,b1]=tbox(x,z), cols=burnt?SC:PREC, P={tw:2.2,th:1.5,cols,mt:m.any}, top=TH-TC;
  const F=[[face('x',a1),b0,b1],[face('z',b1),a0,a1],[flip(face('x',a0)),b0,b1],[flip(face('z',b0)),a0,a1]];
  if(burnt){ const h=stump||top; bx(a0+.3,a1-.3,0,h-1,b0+.3,b1-.3,m.rub); F.forEach(([Fc,a,b],k)=>{ skin(Fc,a+.05,b-.05,.05,Math.max(.5,h-2.6),P); broken(Fc,a,b,s=>h-.4+Math.sin(s*1.3+k)*1.6,{t:.3,cols:SC}); });
    if(!stump){ const L=[]; bb(L,a0-.3,a1+.3,top,top+.4,b0-.3,b1+.3,[90,88,84]); bb(L,a0+.2,a0+1.4,top+.4,top+2.2,b0+.2,b1-.2,[70,68,64]); mesh(L); } if(!stump) kit(H).brokenroof({...ROOF.tower(x,z),y:TH-1.4,keep:.6,drop:2}); return; }
  bx(a0,a1,0,top,b0,b1,m.slab);
  { const L=[]; F.forEach(([Fc,a,b])=>{ [a+.45,b-.45].forEach(s=>{ for(let y=.05;y<top-.3;y+=1.5) [0,1].forEach(u=>Fc.bb(L,s-(u?.4:.55),s+(u?.4:.55),y+u*.75,Math.min(top,y+(u+1)*.75-.03),0,.3,shade(pick(PALE),.08))); }); Fc.bb(L,a-.1,b+.1,WH+.6,WH+1.0,0,.46,RIB); }); mesh(L); }
  const slit=(a,b)=>[[(a+b)/2-.35,(a+b)/2+.35,3.6,5.2],[(a+b)/2-.35,(a+b)/2+.35,WH+1.8,WH+3.4]];
  F.forEach(([Fc,a,b],k)=>{ kit(H).wall(Fc,a+.05,b-.05,BTOP-1,top-.05,'ashlar',{holes:slit(a,b).slice(1)}); slit(a,b).slice(1).forEach(([p,q,u,v])=>{ Fc.bx(p,q,u,v,-.3,.02,m.black); const L=[]; Fc.bb(L,p-.2,q+.2,v,v+.2,0,.5,RIB); mesh(L); }); });
  if(!cab){ const L=[]; bb(L,a0-.2,a1+.2,top,top+.3,b0-.2,b1+.2,RIB); [[a0,b0],[a1,b0],[a0,b1],[a1,b1]].forEach(([p,q])=>bb(L,p-.15,p+.15,top,top+TC,q-.15,q+.15,[168,84,52])); mesh(L); kit(H).roofframe({...ROOF.tower(x,z),wood:0}); return; }
  // cab: heavy concrete sill, glazing in armoured frames, tent roof with the team strip on its eave
  { const L=[]; bb(L,a0-.3,a1+.3,top,top+.9,b0-.3,b1+.3,[222,213,190]); mesh(L); bx(a0+.1,a1-.1,top+.9,TH,b0+.1,b1-.1,m.black);
    const G=[[face('x',a1-.1),b0+.1,b1-.1],[face('z',b1-.1),a0+.1,a1-.1],[flip(face('x',a0+.1)),b0+.1,b1-.1],[flip(face('z',b0+.1)),a0+.1,a1-.1]]; G.forEach(([Fc,a,b])=>{ glaze(Fc,a+.3,b-.3,top+1.1,TH-.4,4,1,{warm:.2,fr:0}); const Q=[]; for(let i=0;i<=4;i++) Fc.bb(Q,a+.2+i*(b-a-.4)/4-.12,a+.2+i*(b-a-.4)/4+.12,top+.9,TH,0,.24,[62,76,72]); mesh(Q); });
    { const L=[]; bb(L,a0-.35,a1+.35,TH-.2,TH+.05,b0-.35,b1+.35,RIB); mesh(L); } kit(H).seamroof(ROOF.tower(x,z));
    const S=[],cx=(a0+a1)/2,cz=(b0+b1)/2,sx=x>0?a1-1.5:a0+1.5,sz=z>0?b1-1.5:b0+1.5; S.push([H.at(new THREE.CylinderGeometry(.14,.18,1.9,8),sx,TH+2.3,sz),[60,66,70]],[H.at(new THREE.CylinderGeometry(.5,.4,.75,12),sx+.2,TH+3.4,sz+.2,0,0,-1.2),[204,208,210]]); S.push([bg([cx-1.1,TH+1.9,cz-1.1],[cx-1.1,TH+5.4,cz-1.1],.07,.04,4),[60,66,70]]); mesh(S); add(new THREE.SphereGeometry(.2,8,6),m.lamp,cx-1.1,TH+5.5,cz-1.1); }
  // ladder rungs inside on the courtyard side are hidden; a caged ladder up the outer face of the sunny towers
  if(x>0){ const L=[],Fc=face('x',a1); for(let y=BTOP+.3;y<top;y+=.55) Fc.bb(L,(b0+b1)/2+1.6,(b0+b1)/2+2.4,y,y+.08,.3,.46,DK); [1.55,2.4].forEach(o=>Fc.bb(L,(b0+b1)/2+o,(b0+b1)/2+o+.08,BTOP+.1,top+.6,.3,.48,DK)); for(let y=BTOP+1.4;y<top-1;y+=2.4) Fc.bb(L,(b0+b1)/2+1.4,(b0+b1)/2+2.6,y,y+.1,.2,1.0,[110,118,120]); mesh(L); } }

// gatehouse: two limestone pavilions under steep slate roofs flanking the gate, a slate-roofed bridge between them, dark green gate, stripes, barrier
function gatehouse(H,{nogate=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,hazard,broken,add,THREE,bg,YEL}=H, cols=burnt?SC:PREC, P={tw:2.2,th:1.5,cols,mt:m.any};
  [[-GZ-GW,-GZ],[GZ,GZ+GW]].forEach(([b0,b1],k)=>{ const F=[[face('x',GT1),b0,b1],[face('z',b1),GT0,GT1],[flip(face('x',GT0)),b0,b1],[flip(face('z',b0)),GT0,GT1]];
    if(burnt){ const h=k?GTH-3.4:GTH-1.2; bx(GT0+.3,GT1-.3,0,h-1,b0+.3,b1-.3,m.rub); F.forEach(([Fc,a,b],j)=>{ skin(Fc,a+.05,b-.05,.05,h-2.6,P); broken(Fc,a,b,s=>h-.6+Math.sin(s*1.1+j)*1.3,{t:.3,cols:SC}); }); return; }
    bx(GT0,GT1,0,GTH,b0,b1,m.slab); F.forEach(([Fc,a,b],j)=>kit(H).wall(Fc,a+.05,b-.05,.05,2.4,'refend')); F.forEach(([Fc,a,b],j)=>kit(H).wall(Fc,a+.05,b-.05,2.4,GTH-.05,'ashlar',{holes:j===0?[[(a+b)/2-.35,(a+b)/2+.35,3.0,4.6],[(a+b)/2-.65,(a+b)/2+.65,6.3,8.9]]:j===1?[[(a+b)/2-.65,(a+b)/2+.65,6.3,8.9]]:[]})); { const Fc=face('x',GT1); Fc.bx((b0+b1)/2-.35,(b0+b1)/2+.35,3.0,4.6,-.3,.02,m.black); }
    const L=[]; F.forEach(([Fc,a,b])=>{ [a+.4,b-.4].forEach(s=>{ for(let y=2.4,k=0;y<GTH-.8;y+=.74,k++) Fc.bb(L,s-(k%2?.36:.52),s+(k%2?.36:.52),y,Math.min(GTH-.5,y+.71),0,.24,shade(pick(PALE),.08)); }); Fc.bb(L,a-.2,b+.2,GTH-.55,GTH-.05,0,.5,RIB); }); mesh(L);
    // a tall window with a balcony-less stone frame over the loophole, slate pavilion roof with the team strip on its eave and one dormer
    { const C=kit(H), W2=[[(b0+b1)/2,7.6]]; C.fenetres(face('x',GT1),W2,1.3,2.6,{style:'stone',warm:.2,k:.9}); C.fenetres(face('z',b1),[[(GT0+GT1)/2,7.6]],1.3,2.6,{style:'stone',warm:.2,k:.9}); C.seamroof(ROOF.pylon(b0,b1)); C.lucarne(ROOF.pylon(b0,b1),'x+',(b0+b1)/2,{t:.12,w:1.3,h:1.8}); }
  });
  if(burnt){ const L=[]; bb(L,GT0+.6,GT1-.6,0,.8,-GZ,GZ,[70,68,64]); bb(L,GT1-1.2,GT1+.4,0,.4,-GZ+.6,GZ-1.6,[70,74,64]); mesh(L); return; }
  // fighting bridge: glazed slits under a parapet, team band
  { const y0=GH+.6, F=face('x',GT1); bx(GT0+.4,GT1,y0,GTH-.6,-GZ,GZ,m.slab); kit(H).wall(F,-GZ+.05,GZ-.05,y0,GTH-.65,'ashlar',{holes:[[-3.0,3.0,y0+1.4,y0+2.4]]}); glaze(F,-3.0,3.0,y0+1.4,y0+2.4,6,1,{warm:.2}); skin(flip(face('x',GT0+.4)),-GZ+.05,GZ-.05,y0,GTH-.65,P);
    const L=[]; bb(L,GT0+.2,GT1+.3,y0-.4,y0,-GZ-.1,GZ+.1,RIB); bb(L,GT1-.4,GT1+.3,GTH-.6,GTH-.2,-GZ,GZ,RIB); mesh(L); trim(F,-GZ,GZ,y0+.5,.45);
    // the sign over the gate
    kit(H).hsign(F,0,y0+3.85,'FORT',{size:1.5,pad:.6}); kit(H).seamroof(ROOF.gate); }
  // gate: two leaves of dark green steel with crossed braces on a rail; posts with stripes, barrier arm out front
  bx(GT0+.4,GT1-1.2,0,GH+.6,-GZ,GZ,m.black);
  if(!nogate){ const F=face('x',GT1-1.0),L=[]; [[-GZ+.1,-.05],[.05,GZ-.1]].forEach(([a,b])=>{ F.bb(L,a,b,.1,GH,.0,.25,OD[0]); const n=Math.round((b-a)/.42); for(let i=0;i<n;i++) F.bb(L,a+i*(b-a)/n+.06,a+(i+1)*(b-a)/n-.06,.3,GH-.2,.25,.4,shade(pick(OD),.15)); [1.2,GH-1.2].forEach(y=>F.bb(L,a,b,y,y+.3,.25,.45,OD[1])); }); F.bb(L,-GZ,GZ,0,.1,-.2,.6,[90,94,96]); mesh(L); }
  hazard(face('x',GT1),-GZ-.6,-GZ,0,GH+.4,0,.6,1); hazard(face('x',GT1),GZ,GZ+.6,0,GH+.4,0,.6,1);
  if(!nogate){ const L=[],F=face('x',GT1-.56),C=kit(H); [[-GZ+.25,-.2],[.2,GZ-.25]].forEach(([a,b])=>{ [[1.65,GH-1.35]].forEach(([u,v])=>{ F.bar(L,[a,u],[b,v],.2,.16,[84,118,99]); F.bar(L,[a,v],[b,u],.2,.16,[84,118,99]); }); L.push([H.at(new THREE.CylinderGeometry(.42,.42,.2,14),GT1-.45,(GH+.3)/2,(a+b)/2,0,0,Math.PI/2),[98,132,112]]); }); mesh(L); }
  { const L=[],x=W1+1.9; bb(L,x-.3,x+.3,0,.9,GZ+.4,GZ+.9,[196,194,188]); mesh(L); kit(H).boom(x,-GZ-1.0,2*GZ+1.6,{ax:'z',y:1.1}); } }

// the keep: hardened block of cream concrete with slit ribbons and stone chains, blast-door entrance with canopy, stepped command room under a slate skirt, Maginot gun turret, comms mast
function keep(H,{part=0,burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,hazard,broken,add,THREE,bg,unit,flat,lattice,group,merge,YEL,dishAt,shutter}=H, cols=burnt?SC:PREC, P={tw:2.3,th:1.5,cols,mt:m.any};
  const FX=face('x',KX1), FZ=face('z',KZ1), BXf=flip(face('x',KX0)), BZf=flip(face('z',KZ0)), rows=[2.4,6.4,10.4];
  if(burnt){ bx(KX0+.4,KX1-.4,0,KH-4,KZ0+.4,KZ1-.4,m.rub); [[FX,KZ0,KZ1,s=>KH-1.5-Math.abs(s+1)*.4],[FZ,KX0,KX1,s=>KH-3.4+Math.sin(s*.5)*2],[BXf,KZ0,KZ1,s=>KH+.2],[BZf,KX0,KX1,s=>KH-.6]].forEach(([F,a,b,f])=>{ skin(F,a+.05,b-.05,.05,KH-5.2,{...P,holes:rows.slice(0,2).map(y=>[a+.8,b-.8,y,y+.9])}); rows.slice(0,2).forEach(y=>F.bx(a+.8,b-.8,y,y+.9,-.3,.02,m.black)); broken(F,a,b,s=>Math.max(KH-5.4,f(s)),{t:.3,cols:SC}); });
    const L=[]; bb(L,UX0+.4,UX0+3.6,KH-4,KH+.4,UZ0+.4,UZ0+3.2,[84,80,76]); bb(L,KX0+.6,KX1-.6,KH-4.4,KH-4,KZ0+.6,KZ0+5,[78,74,70]); mesh(L); trim(FX,KZ0+.4,KZ0+5,KH-4.6,.3); kit(H).brokenroof({...ROOF.room,y:KH+.6,h:1.9,keep:.5,drop:4}); return; }
  bx(KX0,KX1,0,KH,KZ0,KZ1,m.slab);
  const hx=[...rows.map(y=>[KZ0+.8,KZ1-.8,y,y+.9]),[-2.6,1.4,0,3.6]], hz=rows.map(y=>[KX0+.8,KX1-.8,y,y+.9]);
  skin(FX,KZ0+.05,KZ1-.05,.05,KH-.05,{...P,holes:hx}); skin(FZ,KX0+.05,KX1-.05,.05,KH-.05,{...P,holes:hz}); skin(BXf,KZ0+.05,KZ1-.05,.05,KH-.05,P); skin(BZf,KX0+.05,KX1-.05,.05,KH-.05,{...P,holes:hz});
  rows.forEach(y=>{ glaze(FX,KZ0+.8,KZ1-.8,y,y+.9,10,1,{warm:.25}); glaze(FZ,KX0+.8,KX1-.8,y,y+.9,10,1,{warm:.25}); glaze(BZf,KX0+.8,KX1-.8,y,y+.9,10,1,{warm:.25}); });
  { const L=[]; [[FX,[KZ0+.45,-4.6,KZ1-.45]],[FZ,[KX0+.45,-4.8,KX1-.45]],[BXf,[KZ0+.45,-1.4,KZ1-.45]],[BZf,[KX0+.45,-4.8,KX1-.45]]].forEach(([F,S])=>{ S.forEach(s=>{ for(let y=.05,k=0;y<KH-.9;y+=.75,k++) F.bb(L,s-(k%2?.45:.7),s+(k%2?.45:.7),y,Math.min(KH-.8,y+.72),0,.42,shade(pick(PALE),.08)); }); const a=S[0]-.45,b=S[2]+.45; rows.slice(0,2).forEach(y=>F.bb(L,a,b,y+1.05,y+1.4,0,.42,RIB)); F.bb(L,a-.2,b+.2,0,.7,0,.6,[172,161,139]); F.bb(L,a-.1,b+.1,KH-.55,KH-.1,0,.5,RIB); }); mesh(L); }
  // blast door with canopy and stripes
  shutter(FX,-2.6,1.4,.1,3.6,[48,80,64]); hazard(FX,-3.2,-2.6,0,3.7,0,.6,1); hazard(FX,1.4,2.0,0,3.7,0,.6,1); { const L=[]; FX.bb(L,-4.0,2.8,3.8,4.15,0,2.4,[62,76,72]); [-3.8,2.6].forEach(s=>FX.bb(L,s-.12,s+.12,0,3.8,2.1,2.35,[96,104,104])); mesh(L); }
  const y=flat(KX0,KX1,KZ0,KZ1,KH,{p:1.0,o:.35}); trim(FX,KZ0,KZ1,KH-.6,.5); trim(FZ,KX0,KX1,KH-.6,.5);
  { const L=[],a=KX0+.5,b=KX1-.5,c=KZ0+.5,d=KZ1-.5; for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,a+i*(b-a)/5+.05,a+(i+1)*(b-a)/5-.05,y,y+.1,c+j*(d-c)/5+.05,c+(j+1)*(d-c)/5-.05,shade([132,132,128],.18)); mesh(L); }
  { const L=[],Q=[]; [-6,2.6].forEach(s=>{ FX.bb(L,s-.4,s+.4,5.0,5.3,0,.95,DK); FX.bb(Q,s-.32,s+.32,4.88,5.0,.12,.88,LT); }); [KZ0+.5,KZ1-.5].forEach(s=>H.pipe(L,[[KX1+.3,KH-.3,s],[KX1+.3,.2,s]],.13,W)); mesh(L); mesh(Q,m.sign); }
  unit(KX1-2.6,y,KZ1-2.4,2.4,1.2,2.6,1);
  if(part){ const L=[]; [[UX0,UZ0],[UX1,UZ0],[UX0,UZ1],[UX1,UZ1]].forEach(([p,q])=>bb(L,p-.2,p+.2,y,UH-.5,q-.2,q+.2,[168,84,52])); bb(L,UX0,UX1,UH-.9,UH-.5,UZ0,UZ0+.3,[168,84,52]); bb(L,UX0,UX1,UH-.9,UH-.5,UZ1-.3,UZ1,[168,84,52]); mesh(L); kit(H).roofframe({...ROOF.room,deck:0,wood:0}); H.scaffold(face('x',UX1),UZ0,UZ1,UH-KH-1,.4); return; }
  // command room: glazed band all round between concrete corners, slate skirt round the gun deck
  { bx(UX0,UX1,y,UH,UZ0,UZ1,m.slab); const U=[[face('x',UX1),UZ0,UZ1],[face('z',UZ1),UX0,UX1],[flip(face('x',UX0)),UZ0,UZ1],[flip(face('z',UZ0)),UX0,UX1]];
    U.forEach(([F,a,b])=>{ skin(F,a+.05,b-.05,y,UH-.5,{...P,holes:[[a+.6,b-.6,y+1.2,y+2.8]]}); glaze(F,a+.6,b-.6,y+1.2,y+2.8,6,1,{warm:.3}); });
    const L=[]; U.forEach(([F,a,b])=>{ [a+.35,b-.35].forEach(s=>F.bb(L,s-.35,s+.35,y,UH-.5,0,.3,shade(pick(PALE),.08))); F.bb(L,a,b,y+2.9,y+3.1,0,.35,RIB); }); mesh(L); const yt=kit(H).seamroof(ROOF.room).top, D=[]; for(let i=0;i<4;i++) for(let j=0;j<4;j++){ const w=(UX1-UX0-2.8)/4,v=(UZ1-UZ0-2.8)/4; bb(D,UX0+1.4+i*w+.04,UX0+1.4+(i+1)*w-.04,yt,yt+.1,UZ0+1.4+j*v+.04,UZ0+1.4+(j+1)*v-.04,shade([132,132,128],.2)); } mesh(D);
  }
  // remote weapon turret on the command room roof
  { const g=group((UX0+UX1)/2+1.6,ROOF.room.y+ROOF.room.h+.1,(UZ0+UZ1)/2-.8); g.name='turret'; g.rotation.y=-.5; const L=[],{at,cy,GEO,PI}=H,r=2.1; // steel collar, drum with twin guns, wide mushroom cap of cast segments
    L.push([at(cy(r+.5,r+.7,.3,20),0,.15,0),[176,170,156]]); for(let k=0;k<14;k++){ const t=(k+.5)/14*2*PI; L.push([at(GEO(.45,.24,2*(r+.35)*Math.tan(PI/14)-.05),Math.cos(t)*(r+.2),.38,Math.sin(t)*(r+.2),0,-t,-.12),shade(pick(STEEL),.1)],[at(GEO(.16,.85,2*(r-.15)*Math.tan(PI/14)-.03),Math.cos(t)*(r-.2),.9,Math.sin(t)*(r-.2),0,-t,0),shade(pick(STEEL),.1)]); } L.push([at(cy(r-.28,r-.28,1.0,18),0,.85,0),[30,32,32]]);
    for(let k=0;k<14;k++) for(let j=0;j<3;j++) L.push([at(new THREE.SphereGeometry(r+.15,2,2,k/14*2*PI,2*PI/14*.975,.06+j*.51,.49).scale(1,.5,1),0,1.35,0),shade(pick(STEEL),.12)]); L.push([at(cy(r+.1,r+.05,.16,24),0,1.3,0),STEEL[1]],[at(new THREE.SphereGeometry(r+.08,16,8,0,2*PI,0,PI/2).scale(1,.49,1),0,1.35,0),[24,26,26]],[at(cy(.3,.36,.2,10),0,2.45,0),STEEL[1]]);
    [-.5,.5].forEach(o=>{ L.push([at(cy(.24,.24,1.0,12),r+.1,.92,o,0,0,-PI/2),[84,92,88]],[at(cy(.14,.16,3.0,10),r+1.9,.92,o,0,0,-PI/2),[60,66,64]],[at(cy(.2,.2,.4,10),r+3.3,.92,o,0,0,-PI/2),[44,48,47]]); }); add(merge(L),m.any,0,0,0,g); }
  // comms mast on the keep roof: lattice, guy wires to the roof, panel aerials, dish, team band, beacon
  { const L=[]; bb(L,MX-1.1,MX+1.1,y,y+.5,MZ-1.1,MZ+1.1,[176,174,168]); lattice(L,[MX,y+.5,MZ],[MX,MH,MZ],[1,0,0],[0,0,1],.55,[216,214,206],.1);
    [[KX1-.8,KZ1-.8],[KX0+.8,KZ0+.8],[KX1-.8,KZ0+4.0]].forEach(([x,z])=>{ L.push([bg([MX,MH*.68,MZ],[x,y+.3,z],.03,.03,3),[60,60,60]]); bb(L,x-.2,x+.2,y,y+.3,z-.2,z+.2,[150,148,142]); });
    [MH-6,MH-10].forEach(h=>{ bb(L,MX-.15,MX+.15,h,h+2.4,MZ+.6,MZ+.95,[230,232,230]); bb(L,MX+.6,MX+.95,h+.4,h+2.2,MZ-.15,MZ+.15,[230,232,230]); bb(L,MX-.95,MX-.6,h+.4,h+2.2,MZ-.15,MZ+.15,[230,232,230]); }); L.push([bg([MX,MH,MZ],[MX,MH+3,MZ],.08,.04,4),[60,66,70]]); mesh(L);
    add(new THREE.BoxGeometry(1.35,1.4,1.35),m.team,MX,MH-2.4,MZ); add(new THREE.SphereGeometry(.24,8,6),m.lamp,MX,MH+3.1,MZ); dishAt(MX+.9,MH-14,MZ+.7,1.1,Math.PI/4,1.2); }
  { const L=[]; bb(L,MX+.5,MX+1.0,MH-14.4,MH-13.8,MZ+.3,MZ+1.0,[60,66,70]); mesh(L); } }

// barracks: two-storey panelled block along the back wall, white-framed windows to the courtyard, slate roof with dormers and chimneys
function barracks(H,{burnt=0}={}){ const {m,bx,bb,mesh,shade,pick,face,skin,trim,glaze,pdoor,broken,unit,flat,win}=H, F=face('z',BZ1), X=face('x',BX1), P={tw:2.3,th:1.5,cols:burnt?SC:PREC,mt:m.any};
  if(burnt){ bx(BX0+.3,BX1-.3,0,.5,BZ0+.3,BZ1-.3,m.rub); broken(F,BX0,BX1,s=>BH-1.6+Math.sin(s*.4)*1.4,{t:.3}); broken(X,BZ0,BZ1,s=>BH-2,{t:.3}); kit(H).brokenroof({...ROOF.bar,y:BH-1.4,keep:.45,drop:3}); return; }
  bx(BX0,BX1,0,BH,BZ0,BZ1,m.slab); const C=kit(H), ws=[]; for(let s=BX0+2.2;s<BX1-1;s+=3.2) ws.push(s); const up=ws.map(s=>[s,4.7]), lo=ws.filter((s,i)=>i%3!==1).map(s=>[s,1.8]), dr=ws.filter((s,i)=>i%3===1);
  C.fenetres(F,[...up,...lo],1.25,1.9,{style:'stone',warm:.2,k:.7}); C.wall(F,BX0+.05,BX1-.05,.05,BH-.05,'ashlar',{holes:[...C.holes([...up,...lo],1.25,1.9),...dr.map(s=>[s-.8,s+.8,0,2.7])]}); dr.forEach(s=>pdoor(F,s,[48,80,64],{w:1.5,h:2.6}));
  { const p=[[(BZ0+BZ1)/2,4.7]]; C.fenetres(X,p,1.25,1.9,{style:'stone',warm:.2,k:.7}); C.wall(X,BZ0+.05,BZ1-.05,.05,BH-.05,'ashlar',{holes:C.holes(p,1.25,1.9)}); C.quoins(BX1,BZ1,0,BH-.1,1,1); }
  C.seamroof(ROOF.bar); [-13.4,-4.6,4.2].forEach(x=>C.cheminee(x,(BZ0+BZ1)/2-1.2,BH+1.6,BH+6.2,{w:.95,d:1.9}));  }

// courtyard: blast T-walls screening the keep door, a flag mast, ammunition and fuel by the keep, a light mast
function yard(H){ const {bb,mesh,shade,pick,bg,add,m,THREE,rounds,drum,GRN,RED,flag}=H, L=[];
  const tw=(x0,x1,z,alongX=1)=>{ const n=Math.round((x1-x0)/1.55); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n+.05,b=a+(x1-x0)/n-.1,q=shade(pick(PREC),.16); if(alongX){ bb(L,a,b,0,.45,z-.75,z+.75,q); bb(L,a,b,.45,1.3,z-.36,z+.36,q); bb(L,a,b,1.3,3.6,z-.26,z+.26,q); } else { bb(L,z-.75,z+.75,0,.45,a,b,q); bb(L,z-.36,z+.36,.45,1.3,a,b,q); bb(L,z-.26,z+.26,1.3,3.6,a,b,q); } } };
  tw(-6.4,4.4,KX1+5.6,0); tw(KX1+.6,KX1+5.0,-6.8,1); tw(KX1+.6,KX1+5.0,4.4,1);
  tw(-18.6,-10.6,12.8,1); tw(6,14,13.6,1);
  mesh(L); flag(12.0,-11.0,11,0,1.1); const P=[]; rounds(P,KX1+2.2,-4.6); rounds(P,KX1+2.2,-2.4); drum(P,KX1+3.0,2.0,GRN); drum(P,KX1+3.0,3.2,GRN); drum(P,KX1+1.8,2.6,RED); mesh(P);
  const Q=[]; Q.push([bg([16,0,16],[16,12,16],.18,.12,8),[196,202,206]]); bb(Q,15.2,16.8,12,12.4,15.2,16.8,DK); mesh(Q); add(new THREE.BoxGeometry(1.4,.14,1.4),m.lamp,16,11.94,16); }
}
