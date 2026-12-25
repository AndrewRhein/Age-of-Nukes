// Iranian bowling hall (ir-shop-bowling), 4 × 4 tiles: the counterpart of the Bowling Alley on the same plan.
// Kept: the long lane hall, the glass lobby on the sunlit front with four roof peaks reaching out to the street, the board on the hall roof, the picture of pins and
// ball, the tall pylon with its running bulbs and arrow, the giant pin and ball on top.
// Iranian: one huge low dome of white tile with a turquoise net covers the lanes, the four peaks are pointed brick vaults over tall pointed windows, red earth walls
// stand between pale piers under stepped merlons, the pin wears a belt of glazed tile. The word is بولینگ (bowling).
{
// ---------- shared by every state (metres) ----------
const PI=Math.PI, HX0=-19, HX1=4, HZ0=-15, HZ1=13, HE=9.2;          // lane hall
const DX=-7.7, DZ=-1, DR=10.2, DD=1.7, DH=8.6;                     // great dome: middle, radius, drum, rise
const LX0=HX1, LX1=14, LV=2.0, LZ0=-12, LZ1=10, VS=6.0, VH=3.9;     // lobby: back, glass line, reach of the vaults, ends, springing, rise
const FW=(LZ1-LZ0)/4, PX=13.2, PZ=-14.2, PT=17.2, PS=1.56;           // vault width; pylon foot, platform, scale of the pin
const ARY=13.6, ARX=-7.6;                                          // arrow: height and end of its shaft
const RED=[[196,40,38],[182,34,34]], AMBER=[238,150,42], LT=[255,226,160], BULB=[255,214,120], BULD=[118,104,82], DK=[52,46,40];
const PROF=[[0,.61],[.45,.84],[.9,1.02],[1.35,1.16],[1.8,1.28],[2.25,1.37],[2.7,1.43],[3.15,1.42],[3.6,1.36],[4.05,1.24],[4.5,1.06],[4.95,.84],[5.4,.65],[5.75,.56],[6.0,.54],[6.2,.55],[6.45,.58],[6.7,.62],[7.15,.69],[7.6,.74],[8.05,.76],[8.5,.71],[8.8,.56],[9.0,.18]];
const STR=[12,15];                                                 // neck stripes
const hall={x0:HX0,x1:HX1,z0:HZ0,z1:HZ1}, RF={kind:'flat',...hall,y:HE,over:.3,p:.85,bh:.36,t:2,merlons:{w:1.45,h:1.1}};
const EX=[[-15.6,.05],[-.6,.05]], PIC=[-12.6,-3.0,2.6,7.4], FR=[0,1,2,3].map(i=>LZ0+FW*(i+.5));   // side exits and picture on +Z, middles of the lobby windows
const VT={ax:'x',n:4,h:VH,kind:'brick',pattern:'net',ends:'brick',ov:LV};

const kit=H=>{ const C=IR(H), {THREE,m,R,cy,at,bg,shade,pick,mesh,GEO,bb,face,add,merge,block}=H, {flip}=C, F={x:face('x',HX1),z:face('z',HZ1),b:flip(face('x',HX0)),n:flip(face('z',HZ0)),lx:face('x',LX1),lz:face('z',LZ1),ln:flip(face('z',LZ0))};
  RF.merlons.cols=C.TRAV; RF.cols=C.TRAV;
  // the giant pin at the origin, with a belt of tile round its belly
  const pin=({burnt=0,upto=PROF.length-1}={})=>{ const L=[],n=16,WH=burnt?[[196,186,166],[150,142,126],[214,206,188]]:[[250,246,236],[242,236,224],[252,250,242]],q0=burnt?[[110,46,38]]:RED; for(let j=0;j<Math.min(upto,PROF.length-1);j++){ const [y0,r0]=PROF[j],[y1,r1]=PROF[j+1],q=STR.includes(j)?q0:WH; for(let i=0;i<n;i++){ const p=(i+(j%2)*.5)/n*2*PI; L.push([new THREE.LatheGeometry([new THREE.Vector2(r0*PS,(y0+.02)*PS),new THREE.Vector2(r1*PS,(y1-.02)*PS)],1,p,2*PI/n*.97),shade(pick(q),.08)]); } L.push([new THREE.LatheGeometry([new THREE.Vector2(Math.max(.04,r0*.97)*PS,y0*PS),new THREE.Vector2(Math.max(.04,r1*.97)*PS,y1*PS)],n),burnt?[60,52,46]:[150,146,138]]); } if(upto>=PROF.length-1) L.push([at(new THREE.SphereGeometry(.34,10,6),0,8.93*PS,0),WH[0]]); mesh(L); if(upto>8){ const r=1.43*PS+.05; C.tiles(C.cylmap(0,0,r),[0,2*PI*r,2.25*PS,3.35*PS],{pat:'chain',size:1.32,ny:1,nx:7,burnt}); const E=[]; [2.2,3.4].forEach(y=>E.push([at(cy(r+.08,r+.08,.16,24),0,y*PS,0),burnt?[130,120,100]:C.TURQ[1]])); mesh(E); } };
  const ball=(r=1.4,burnt=0)=>{ const L=[]; for(let j=0;j<8;j++) for(let i=0;i<14;i++) L.push([new THREE.SphereGeometry(r,2,2,(i+(j%2)*.5)/14*2*PI,2*PI/14*.97,PI*j/8+.01,PI/8*.96),shade(burnt?[70,30,34]:pick((j===3||j===4)&&i%2?C.TURQ:C.CARP),.12)]); L.push([new THREE.SphereGeometry(r*.96,14,10),[40,14,18]]); [[.45,.2],[.2,-.3],[-.05,.15]].forEach(([a,b])=>L.push([at(new THREE.SphereGeometry(.2,8,6),r*.55+a*.3,r*.62+b*.2,r*.45+a*.2),[20,14,14]])); mesh(L); };
  const chase=c=>[0,1,2].forEach(p=>{ if(!c.on[p].length) return; const a=mesh(c.on[p],m.sign),b=mesh(c.off[p],m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; });
  // hall: stone foot, red earth between pale piers, two side exits with pointed heads
  const piers=(f,S,h=HE-1.5,q)=>{ const L=[]; S.forEach(s=>{ for(let y=.02;y<h-.1;y+=1.6) f.bb(L,s-.42,s+.42,y+.01,Math.min(h,y+1.6)-.01,0,.6,shade(pick(q||C.TRAV),.06)); }); mesh(L); };
  const SX=[-18.4,-13.7,-2.2,3.4], SZ=[-14.4,-8.8,-3.2,2.4,7.8,12.4], NW=[[-16,3.6],[-11.4,3.6],[-6.8,3.6],[-2.2,3.6],[1.6,3.6]], BW=[-11.6,-6,-.4,5.1,10.1].map(s=>[s,3.4]);
  const walls=({raw=0,h=HE,glass=1}={})=>{ C.solid(hall,0,h,m.black,-.04); const k=raw?{cols:C.RAW,k:1.05}:{k:1.05},kd=raw?'buff':'redmud',hz=C.archholes(EX,2.1,3.9),full=h===HE; [[F.z,HX0,HX1,hz],[F.x,HZ0,HZ1,[[LZ0,LZ1,0,VS]]],[F.b,HZ0,HZ1,C.archholes(BW,1.9,3.6)],[F.n,HX0,HX1,C.archholes(NW,1.9,3.6)]].forEach(([f,a,b,q])=>{ C.wall(f,a,b,.02,1.3,'base',{holes:q}); C.wall(f,a,b,1.3,h,kd,{...k,holes:q}); }); const o=raw?{glass:0,tile:0,ring:C.RAW}:{}; C.archwins(F.z,EX,2.1,3.9,{...o,fill:raw||!glass?'dark':'lattice',sill:0}); if(h>7.2){ C.archwins(F.b,BW,1.9,3.6,{...o,glass}); C.archwins(F.n,NW,1.9,3.6,{...o,glass}); } if(raw) return; piers(F.z,SX); piers(F.b,SZ); piers(F.n,[-18.4,-13.7,-9.1,-4.5,-.3,3.4]); if(full) C.friezering(hall,HE-.9,{h:1.05,g:.05,d:.3}); };
  // lobby: four pointed windows as high as the vaults over them
  const lobby=({raw=0,glass=1,roof='done',share=1}={})=>{ block(LX0,LX1-.02,LZ0+.02,LZ1-.02,0,VS,m.black); const k=raw?{cols:C.RAW}:{}, P=FR.map(s=>[s,.1]), ww=4.1, wh=8.7, hs=C.archholes(P,ww,wh); if(roof==='done') C.barrel(LX0+LV-.4,LX1,LZ0,LZ1,VS,VT); else if(roof) C.barrel(LX0,LX1+LV*.9,LZ0,LZ1,VS,{...VT,part:'frame',share,ov:0}); C.wall(F.lx,LZ0,LZ1,.02,VS,raw?'buff':'trav',{...k,holes:hs}); if(roof==='done') C.archwins(C.off(F.lx,.04),P,ww,wh,{glass,nx:4,ny:4,warm:.35,sill:0,rw:.34,rd:.4}); [F.lz,F.ln].forEach(f=>{ const q=C.archholes([[7,1.0],[11,1.0]],2.2,4.1); C.wall(f,LX0,LX1,.02,VS,raw?'buff':'trav',{...k,holes:q}); C.archwins(f,[[7,1.0],[11,1.0]],2.2,4.1,{glass,...(raw?{tile:0,ring:C.RAW}:{})}); }); };
  const posts=(h=()=>1)=>{ const L=[]; for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.35,Math.max(LZ0+.35,LZ0+i*FW)),x=LX1+LV-.45,t=(VS-.05)*h(i); bb(L,x-.45,x+.45,0,.5,z-.45,z+.45,C.TURQ[1]); for(let y=.5;y<t;y+=1.1) L.push([at(cy(.26,.3,Math.min(1.1,t-y)-.02,10),x,y+Math.min(1.1,t-y)/2,z),shade(pick(((y/1.1)|0)%2?C.TRAV:C.CREAM),.05)]); if(t>VS-.2){ bb(L,x-.5,x+.5,VS-.55,VS-.05,z-.5,z+.5,C.CREAM[0]); bb(L,LX1,x+.4,VS-.35,VS-.02,z-.22,z+.22,C.WALNUT[1]); } } mesh(L); };
  const dome=o=>C.dome(DX,DZ,HE+.1,DR,{drum:DD,h:DH,cols:'white',eye:1,wins:1,...o});
  // board standing on the hall roof
  const board=(words=1)=>{ const X=HX1+.5,f=face('x',X),y0=HE+.95,h=4.2,s0=-6.6,s1=5.8; H.bx(X-.6,X,y0-.4,y0+h,s0,s1,m.slab); C.wall(flip(face('x',X-.6)),s0,s1,y0,y0+h,'trav',{}); [face('z',s1),flip(face('z',s0))].forEach(G=>C.wall(G,X-.6,X,y0-.4,y0+h,'trav',{})); if(words) C.hsign(f,(s0+s1)/2,y0+h/2,'بولینگ',{size:2.35,pad:.34}); else C.wall(f,s0,s1,y0,y0+h,C.TEAL,{}); };
  const picture=()=>{ const f=F.z,L=[],Q=[],[a,b,c,d]=PIC; for(let i=0;i<7;i++) for(let j=0;j<4;j++) f.bb(L,a+(b-a)*i/7+.01,a+(b-a)*(i+1)/7-.01,c+(d-c)*j/4+.01,c+(d-c)*(j+1)/4-.01,.1,.3,shade(C.SIGNTEAL,.09)); [[a-.25,b+.25,d,d+.25],[a-.25,b+.25,c-.25,c],[a-.25,a,c,d],[b,b+.25,c,d]].forEach(v=>f.bb(L,...v,0,.45,C.CREAM[0])); [0,1,2].forEach(i=>{ const s=a+1.4+i*1.75; [[.42,.2,1.5],[.55,.7,1.3],[.3,1.5,2.7],[.4,2.7,3.6]].forEach(([w,u,v])=>f.bb(Q,s-w,s+w,c+.35+u,c+.35+v,.3,.42,C.CREAM[2])); f.bb(Q,s-.32,s+.32,c+2.3,c+2.6,.4,.47,RED[0]); }); { const s=b-1.9,y=c+2.0; for(let j=0;j<8;j++){ const o=-1.4+j*.4,w=Math.sqrt(1.6**2-o*o); f.bb(Q,s-w,s+w,y+o-.19,y+o+.19,.3,.44,shade(AMBER,.05)); } [[.3,.7],[-.3,.7],[0,.2]].forEach(([u,v])=>f.bb(Q,s+u-.16,s+u+.16,y+v-.16,y+v+.16,.42,.5,DK)); } mesh(L); mesh(Q,m.sign); };
  // the pylon: two masts of banded brick, board with the word running up, bulbs, arrow, platform, pin and ball
  const pylon=({board=1,words=1,lit=1,top=1,pinUp=PROF.length-1,h=PT,team=1}={})=>{ const L=[],f=face('x',PX+.62); C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,1.0,'base',{k:.8,core:m.slab}); bb(L,PX-2.0,PX+2.0,1.0,1.16,PZ-2.0,PZ+2.0,C.CREAM[0]); [-1.6,1.6].forEach(o=>{ for(let y=1.1,j=0;y<h-.1;y+=.95,j++) bb(L,PX-.4,PX+.4,y+.01,Math.min(h,y+.95)-.01,PZ+o-.3,PZ+o+.3,shade(pick(j%4===3&&words?C.TURQ:board?C.BUFF:C.RAW),.08)); }); for(let y=2.2;y<h;y+=5.8) bb(L,PX-.4,PX+.4,y,y+.3,PZ-1.8,PZ+1.8,C.WALNUT[0]);
    if(board){ for(let i=0;i<11;i++) for(let j=0;j<3;j++) bb(L,PX-.3,PX+.55,3.6+i*1.1+.01,4.7+i*1.1-.01,PZ-1.5+j+.01,PZ-.5+j-.01,shade(C.SIGNTEAL,.09)); [[15.7,16.0],[3.3,3.6]].forEach(([a,b])=>bb(L,PX-.36,PX+.7,a,b,PZ-1.9,PZ+1.9,C.CREAM[0])); }
    if(words){ const G=[]; C.letters(G,f,PZ,9.65,'بولینگ',1.95,[255,252,240],{d0:-.08,d1:.14,turn:1}); [4.5,14.8].forEach(y=>[0,PI/4].forEach(t=>{ const g=GEO(.2,1.0,1.0); g.rotateX(t); g.translate(PX+.66,y,PZ); G.push([g,AMBER]); })); mesh(G,m.sign); } if(team) C.teamline(C.off(f,-.2),PZ-1.9,PZ+1.9,2.4,{h:.42,d:.2});
    if(lit){ const c={on:[[],[],[]],off:[[],[],[]]}; let k=0; for(let y=4;y<15.6;y+=.75,k++) [-1.35,1.35].forEach(o=>{ const p=(300-k)%3; [[c.on,BULB],[c.off,BULD]].forEach(([M,q])=>bb(M[p],PX+.55,PX+.72,y,y+.22,PZ+o-.11,PZ+o+.11,q)); }); chase(c);
      const A=face('x',PX-.15),G=[],yc=ARY,s0=PZ+1.95,s1=ARX,d={on:[[],[],[]],off:[[],[],[]]}; for(let i=0;i<5;i++) A.bb(G,s0+(s1-s0)*i/5+.005,s0+(s1-s0)*(i+1)/5-.005,yc-.55,yc+.55,0,.5,shade(AMBER,.06)); [[-.75,-.55],[.55,.75]].forEach(([a,b])=>A.bb(G,s0,s1,yc+a,yc+b,0,.5,C.CREAM[0])); for(let i=0;i<12;i++){ const y0=yc-1.5+i*.25,e=1-Math.abs(y0+.125-yc)/1.5; A.bb(G,s1-.05,s1+2.1*e+.05,y0,y0+.25,0,.5,e<.12?C.CREAM[0]:shade(AMBER,.05)); }
      k=0; for(let s=s0+.3;s<s1-.1;s+=.7,k++) [yc-.65,yc+.65].forEach(y=>{ A.bb(d.on[k%3],s-.11,s+.11,y-.11,y+.11,.5,.64,BULB); A.bb(d.off[k%3],s-.11,s+.11,y-.11,y+.11,.5,.64,BULD); }); mesh(G); chase(d); L.push([bg([PX+.1,PT-1.2,PZ+1.4],[PX+.1,yc+.7,s1-.6],.07,.07,4),DK],[bg([PX+.1,yc-.75,PZ+1.4],[PX+.1,yc-.75,PZ+2.1],.2,.2,4),DK]); }
    if(top){ bb(L,PX-1.9,PX+1.9,PT-.05,PT+.5,PZ-2.0,PZ+2.0,C.CREAM[0]); bb(L,PX-1.5,PX+1.5,PT-.5,PT-.05,PZ-1.95,PZ+1.95,C.WALNUT[0]); if(team) C.teamline(face('x',PX+1.5),PZ-1.9,PZ+1.9,PT-.32,{h:.34,d:.2}); if(pinUp) C.lay(()=>pin({upto:pinUp}),[PX-.35,PT+.5,PZ-.1]); }
    mesh(L); if(top&&pinUp>=PROF.length-1) C.lay(()=>ball(),[PX+1.15,PT+.5+1.4,PZ+1.15]); };
  const slabs=(mt=m.slab)=>{ block(HX0,HX1,HZ0,HZ1,0,.4,mt); block(LX0,LX1+LV,LZ0,LZ1,0,.28,mt); };
  const deck=(x0=LX1,q=C.BASE)=>{ const L=[]; C.paving(L,{x0,x1:LX1+LV+.1,z0:LZ0,z1:LZ1},.0,.3,{t:1.7,cols:q}); mesh(L); };
  return {C,F,pin,ball,piers,walls,lobby,posts,dome,board,picture,pylon,slabs,deck,BW,NW}; };

registerBuilding({ id:'ir-shop-bowling', name:'Iranian Bowling Hall', role:'Domed bowling hall with a giant pin sign · 4 × 4 tiles', dist:94, ty:10.5, seed:121,
// the pylon's bulbs chase: up both edges of the board and along the arrow to the doors, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const K=kit(H), {C,F}=K, {mesh,m,shutter}=H, L=[], Q=[]; K.walls(); const y=C.seamroof(RF).top; K.dome(); [[HX0+2.2,HZ0+2.4],[HX0+2.2,HZ1-2.2],[HX1-2.6,HZ0+2.4],[HX1-3,HZ1-2.2]].forEach(([x,z])=>C.skydome(x,z,y,1.75,{cols:'brick',drum:.7})); C.evapcoolers(-7.6,HZ1-1.7,y,{n:3,ax:'x',k:1.35}); C.watertanks(-10,HZ0+1.7,y,{n:3,ax:'x',k:1.3}); K.board(); K.picture();
  K.lobby(); K.posts(); K.deck(); { const f=F.lx,s=FR[1]; f.bb(L,s-1.9,s+1.9,3.2,3.55,.1,.6,C.TURQ[1]); [-.95,.95].forEach(o=>{ f.bb(L,s+o-.85,s+o+.85,.1,3.2,.12,.26,C.TEAL[1]); f.bb(Q,s+o-.6,s+o+.6,1.0,2.9,.26,.32,LT); f.bb(L,s-Math.sign(o)*-.16-.05,s-Math.sign(o)*-.16+.05,1.2,2.2,.3,.44,C.GOLD); }); FR.forEach(z=>f.bb(Q,z-.3,z+.3,VS+3.0,VS+3.35,.8,1.3,LT)); } EX.forEach(([s])=>{ F.z.bb(L,s-.5,s+.5,4.5,4.75,0,.9,DK); F.z.bb(Q,s-.4,s+.4,4.36,4.5,.15,.8,LT); });
  K.pylon(); mesh(L); mesh(Q,m.sign); C.planter(LX1+.6,LZ1+1.1,{w:1.4});
},

// 1: slabs, first courses of raw brick, column starters, masts of the pylon just out of the ground, bricks and white tiles on site
build1(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard,face}=H, L=[]; K.slabs(); C.paving(L,hall,.38,.48,{t:2.4,cols:C.CONCS}); K.deck(LX0,C.CONCS); C.cframe({x0:HX0+.6,x1:HX1-.6,z0:HZ0+.6,z1:HZ1-.6},[HE],{y0:.4,nx:3,nz:4,upto:.26,w:.6}); C.cframe({x0:LX0+1,x1:LX1-.4,z0:LZ0+.4,z1:LZ1-.4},[VS],{y0:.25,nx:1,nz:4,upto:.34,w:.5});
  [[F.b,HZ0,HZ1,2.3],[F.n,HX0,HX1,2.1],[F.z,HX0,-8,1.6],[F.z,-2,HX1,1.3],[F.lz,LX0,LX1,1.2]].forEach(([f,a,b,h])=>{ f.bx(a+.05,b-.05,.3,h-.05,-.5,-.02,m.slab); C.wall(f,a,b,.3,h,'buff',{cols:C.RAW,k:1.05}); }); K.posts(()=>.24); K.pylon({board:0,words:0,lit:0,top:0,team:0,h:3.4});
  [[-13,-6],[-13,4],[-5,-7]].forEach(([x,z],i)=>{ bb(L,x-1.4,x+1.4,.46,.6,z-1.2,z+1.2,[176,134,84]); for(let k=0;k<3;k++) for(let a=0;a<3;a++) for(let b=0;b<2;b++) bb(L,x-1.35+a*.9,x-.49+a*.9,.62+k*.48,1.08+k*.48,z-1.15+b*1.15,z-.04+b*1.15,shade(pick(i===2?C.TURQ:C.RAW),.14)); }); for(let i=0;i<8;i++) bb(L,-7,1,.5+(i>>2)*.16,.62+(i>>2)*.16,4+(i%4)*.32,4.12+(i%4)*.32,shade(C.REBAR,.25)); mesh(L); siteboard(LX1+LV-.4,-1,.3);
},

// 2: hall in raw brick with the ribs of the great dome, bare vault ribs over the lobby, masts of the pylon up
build2(H){
  const K=kit(H), {C,F}=K, {siteboard,scaffold}=H; K.slabs(); K.deck(LX0,C.CONCS); K.walls({raw:1,glass:0}); C.roofframe({...RF,merlons:0,part:.6,prop:.3}); K.dome({part:'frame',share:.22}); K.lobby({raw:1,glass:0,roof:'frame',share:.12}); K.posts(); K.pylon({board:0,words:0,lit:0,top:0,team:0,h:13.6}); scaffold(F.z,HX0+.4,-6,HE-1); siteboard(LX1+LV-.4,-1,.3);
},

// 3: red walls between their piers, dome two thirds closed in bare brick, half the lobby vaults on, dark blank board, the pin still without its head
build3(H){
  const K=kit(H), {C,F}=K, {siteboard,scaffold}=H; K.walls({glass:0}); C.seamroof({...RF,merlons:0}); K.dome({part:'frame',share:.66}); K.board(0); K.lobby({glass:0,roof:'frame',share:.6}); K.posts(); K.deck(); K.pylon({words:0,lit:0,team:0,pinUp:17}); scaffold(F.z,HX0+.4,-6,HE-1,.75); siteboard(LX1+LV-.4,-1,.3);
},

// hit: the white dome split wide open, red walls ragged, two lobby vaults down, the pin thrown across the lobby and the ball on the lawn
destroyed1(H){
  const K=kit(H), {C,F}=K, {m,bb,bg,mesh,shade,pick,face,rubble,scorch,block}=H, L=[], HP={cols:[...C.HEAP,...C.soot(C.TRAV),...C.soot(C.REDMUD)]}, ST=C.soot(C.TRAV), SR=C.soot(C.REDMUD); scorch(HX0,LX1+LV,HZ0,HZ1); K.slabs(m.dark); block(HX0+1,HX1-1,HZ0+1,HZ1-1,.3,4,m.dark); K.deck(LX0,[[126,116,98],[112,102,86]]);
  C.archwins(F.z,EX,2.1,3.9,{glass:0,burnt:1,sill:0}); [[F.z,HX0,HX1,s=>8.4-Math.max(0,s+6)*.28+Math.sin(s)*.4,C.archholes(EX,2.1,3.9)],[F.x,HZ0,HZ1,s=>7.6+Math.sin(s*.7)*.9,[]],[F.b,HZ0,HZ1,s=>8.2-Math.abs(Math.sin(s*.3))*1.6,C.archholes(K.BW,1.9,3.6)],[F.n,HX0,HX1,s=>8-Math.abs(Math.sin(s*.3))*1.4,C.archholes(K.NW,1.9,3.6)]].forEach(([f,a,b,h,q])=>C.brokenwall(f,a,b,h,{kind:'redmud',cols:SR,holes:q})); K.piers(F.z,[-18.4,-13.7],6.6,ST); K.piers(F.z,[-2.2],5,ST); C.brokenroof({...RF,y:7.4,over:-.8,keep:.45,drop:4}); C.dome(DX,DZ,7.4,DR,{drum:DD,h:DH,cols:'white',part:'broken'});
  { const z=PIC,f=F.z; for(let i=0;i<7;i++) for(let j=0;j<4;j++) if((i*3+j*5)%7>1&&i<5) f.bb(L,z[0]+i*1.37+.01,z[0]+(i+1)*1.37-.01,z[2]+j*1.2+.01,z[2]+(j+1)*1.2-.01,.1,.3,shade(C.K(C.SIGNTEAL,.7),.2)); } C.teamline(F.z,-18,-12.6,7.6,{h:.36,d:.2});
  C.barrel(LX0,LX1+1,LZ0+2*FW,LZ1,VS-.4,{...VT,n:2,part:'broken',ov:0}); block(LX0,LX1-1,LZ0+.5,LZ1-.5,0,2.2,m.dark); C.archwins(F.lx,FR.slice(1).map(s=>[s,.1]),4.1,8.0,{glass:0,burnt:1,sill:0,rw:.36}); C.brokenwall(F.lx,LZ0,LZ1,s=>s<-6?3.4+Math.sin(s):s<-1?6.4:8.4-Math.abs(((s-LZ0)%FW)-FW/2)*.6,{kind:'trav',cols:ST,holes:C.archholes(FR.map(s=>[s,.1]),4.1,8.0)}); C.brokenwall(F.lz,LX0,LX1,s=>5.6,{kind:'trav',cols:ST}); C.brokenwall(F.ln,LX0,LX1,s=>3+Math.sin(s),{kind:'trav',cols:ST}); K.posts(i=>[.3,.45,.8,.95,.7][i]);
  // pylon: one mast and a torn board, its head across the lobby
  C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,1.0,'base',{k:.8,core:m.slab,cols:C.soot(C.BASE)}); for(let y=1,j=0;y<11;y+=.95,j++) bb(L,PX-.4,PX+.4,y+.01,y+.94,PZ-1.9,PZ-1.3,shade(pick(C.soot(j%4===3?C.TURQ:C.BUFF)),.15)); for(let y=1;y<5;y+=.95) bb(L,PX-.4,PX+.4,y+.01,y+.94,PZ+1.3,PZ+1.9,shade(pick(C.soot(C.BUFF)),.15)); for(let i=0;i<6;i++) for(let j=0;j<3;j++) if(i+j<6) bb(L,PX-.3,PX+.5,3.6+i*1.1+.01,4.7+i*1.1-.01,PZ-1.5+j+.01,PZ-.5+j-.01,shade(C.K(C.SIGNTEAL,.7),.2)); L.push([bg([PX,5,PZ+1.6],[PX+.6,1.2,PZ+5.6],.36,.3,4),[116,90,66]]); mesh(L);
  C.lay(()=>K.pin({burnt:1}),[LX1-1.6,2.5,-13.2],[1.5,-.1,0]); C.lay(()=>K.ball(1.4,1),[LX1+.7,1.6,2.6]); rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,4.6,260,{ember:.08,...HP}); rubble(LX0,LX1,LZ0+.4,LZ1-.4,2.6,130,{ember:.08,...HP}); C.sherds(LX0,LX1+LV-.5,-11,8,50,{h:1.4,k:1.3});
},

// low heap: a scale of the dome on the ring of the hall, one pointed window of the lobby, the sooty pin lying on top
destroyed2(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,rubble,scorch,face}=H, L=[], HP={cols:[...C.HEAP,...C.soot(C.TRAV),...C.TRAV.map(q=>C.K(q,.8)),...C.soot(C.REDMUD)]}, ST=C.soot(C.TRAV), SR=C.soot(C.REDMUD); scorch(HX0,LX1+LV,HZ0,HZ1); K.slabs(m.dark);
  const w=(f,a,b,h,k)=>C.brokenwall(f,a,b,s=>h+Math.sin(s*.7+a)*1.4,k), r={kind:'redmud',cols:SR}, t={kind:'trav',cols:ST}; w(F.z,HX0,HX1,2.4,r); w(F.x,HZ0,HZ1,2.0,r); w(F.b,HZ0,HZ1,3.0,r); w(F.n,HX0,HX1,2.8,r); w(F.lz,LX0,LX1,1.6,t); w(F.ln,LX0,LX1,1.4,t); [[face('z',-6),-17,0],[face('x',-12),-12,9],[face('z',6),-15,2]].forEach(([f,a,b])=>w(f,a,b,2.8,r));
  C.archwins(F.lx,[[FR[2],.1]],4.1,7.4,{glass:0,burnt:1,sill:0,rw:.36}); F.lx.bx(FR[2]-2.4,FR[2]+2.4,0,5,-.4,-.05,m.dark); C.brokenwall(F.lx,LZ0,LZ1,s=>Math.abs(s-FR[2])<2.7?7.8-Math.abs(s-FR[2])*.5:1.4+Math.sin(s),{...t,holes:C.archholes([[FR[2],.1]],4.1,7.4)}); K.posts(i=>[.2,.1,.3,.5,.15][i]);
  rubble(HX0+.6,HX1-.4,HZ0+.6,HZ1-.6,5.2,620,HP); rubble(LX0,LX1,LZ0+.4,LZ1-.4,2.4,240,HP); C.lay(()=>C.dome(0,0,0,6.8,{drum:.5,h:6.4,cols:'white',part:'broken'}),[DX-1,.8,DZ+1],[.3,.3,-.25]); C.sherds(LX0-4,LX1+LV-.5,-11,9,80,{h:1.6,k:1.3});
  C.box({x0:PX-1.9,x1:PX+1.9,z0:PZ-1.9,z1:PZ+1.9},0,1.0,'base',{k:.8,core:m.slab,cols:C.soot(C.BASE)}); [[-1.6,3.4],[1.6,2]].forEach(([o,h])=>bb(L,PX-.4,PX+.4,1,h,PZ+o-.3,PZ+o+.3,[112,86,62])); mesh(L); C.lay(()=>K.pin({burnt:1,upto:19}),[LX1-1.8,2.3,-12.8],[1.5,-.12,0]);
}});
}
