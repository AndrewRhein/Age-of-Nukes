// Abyaneh house (ir-home-victorian), 2 × 2 tiles: the Iranian counterpart of the Victorian House on the same plan.
// Kept: the tall main house facing the sun with an upper part that rises over the eaves, a cross wing on +Z with a bay window, the corner turret with a pointed
// roof on the sunny corner, the verandah that wraps the front corner, the chimney, the low kitchen behind.
// Iranian: the red mountain village: walls of red earth under flat straw roofs on beam ends, carved timber bays with lattice and coloured glass, a timber
// verandah with pointed arches and a turquoise rail, a round earth tower with a lattice room under a cone of turquoise tiles, blind niches, carpets.
{
// ---------- shared by every state (metres) ----------
const X0=-6, X1=5.4, Z0=-5, Z1=4.8, PL=1, F2=5.3, E=9.4;                       // main block, floors, roof
const WX0=-5.2, WX1=1.6, WZ1=8.3, WE=8.6;                                    // cross wing on +Z
const UX0=-5.2, UX1=1.4, UZ0=-4.2, UZ1=3.2, UE=12.9;                         // room on the roof
const TC=[5.3,-5.0], TR=2.75, TT=12.4, CR=3.0, CE=15.4, CH=5.2;             // tower: centre, radius, deck, lattice room: radius, eave, height of the cone
const PX=8.4, PZ0=-1.9, PZ1=9.8;                                            // verandah: edges
const KX=-9.7, KZ=[-3.4,3.0], KE=4.4;                                       // kitchen
const CHM=[-3.6,-2.4,16.4];                                                 // chimney
const B1=[1.7,4.2,1.15,F2+.25,E-.75], B2=[-1.8,4.4,1.1,PL+.7,WE-.9];          // timber bays, front and wing: middle, width, depth, foot, top
const RED=[[190,96,68],[178,86,60],[201,107,77],[167,79,55]];
const main={x0:X0,x1:X1,z0:Z0,z1:Z1}, wing={x0:WX0,x1:WX1,z0:Z1,z1:WZ1}, room={x0:UX0,x1:UX1,z0:UZ0,z1:UZ1}, kit={x0:KX,x1:X0,z0:KZ[0],z1:KZ[1]};
const RF={ main:{kind:'flat',...main,y:E,over:.3,p:.5,bh:.24,t:1.5}, wing:{kind:'flat',...wing,y:WE,over:.3,p:.45,bh:.22,t:1.4}, room:{kind:'flat',...room,y:UE,over:.35,p:.5,bh:.24,t:1.4}, kit:{kind:'flat',...kit,y:KE,over:.2,p:.35,band:0,t:1.4} };
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,mesh,bb,bg,at,cy,GEO,add,shade,pick,PI}=H,{flip}=C, FX=face('x',X1), FZ=face('z',Z1), WZ=face('z',WZ1), WX=face('x',WX1), M={len:1.7,h:1.05,v:.09,gap:0}, WW=1.15, WH=2.15;
  const P=[[[-1.0,F2+.5],[-1.0,PL+.6],[3.7,PL+.6]],[[3.5,F2+.5]],[[-3.6,PL+.8],[-3.6,F2+.6],[.4,F2+.6],[3.6,PL+.8],[3.6,F2+.6]],[[-4.2,PL+.8],[-1.4,PL+.8],[-4.2,F2+.6],[-1.4,F2+.6],[1.4,F2+.6]],[],[[6.4,F2+.5]],[[6.6,PL+.8],[6.6,F2+.6]]];
  const W=[{f:FX,a:Z0,b:Z1,c:PL,d:E,h:[[.6,2.4,PL,PL+3],[B1[0]-B1[1]/2,B1[0]+B1[1]/2,B1[3],B1[4]]]},{f:FZ,a:WX1,b:X1,c:PL,d:E,h:[]},{f:flip(face('x',X0)),a:Z0,b:Z1,c:PL,d:E,h:[[...KZ,0,KE]]},{f:flip(face('z',Z0)),a:X0,b:X1,c:PL,d:E,h:[]},
    {f:WZ,a:WX0,b:WX1,c:PL,d:WE,h:[[B2[0]-B2[1]/2,B2[0]+B2[1]/2,B2[3],B2[4]]]},{f:WX,a:Z1,b:WZ1,c:PL,d:WE,h:[]},{f:flip(face('x',WX0)),a:Z1,b:WZ1,c:PL,d:WE,h:[]},
    {f:face('x',UX1),a:UZ0,b:UZ1,c:E,d:UE,h:[[-2.7,1.9,E+.6,E+3.0]]},{f:face('z',UZ1),a:UX0,b:UX1,c:E,d:UE,h:[]},{f:flip(face('x',UX0)),a:UZ0,b:UZ1,c:E,d:UE,h:[]},{f:flip(face('z',UZ0)),a:UX0,b:UX1,c:E,d:UE,h:[]},
    {f:flip(face('x',KX)),a:KZ[0],b:KZ[1],c:.6,d:KE,h:[]},{f:face('z',KZ[1]),a:KX,b:X0,c:.6,d:KE,h:[]},{f:flip(face('z',KZ[0])),a:KX,b:X0,c:.6,d:KE,h:[]}].map((w,i)=>({...w,kind:RED,o:M,h:[...C.archholes(P[i]||[],WW,WH),...w.h]}));
  const T=home(H,C,W), win=(i,o={})=>P[i]&&P[i].length&&C.archwins(W[i].f,P[i],WW,WH,{fill:'orosi',nx:3,ny:3,rw:.22,...o});
  // blind pointed niches, cream line round red earth
  const niches=(f,S,w=1.3,h=2.1)=>C.archwins(f,S,w,h,{fill:'none',tile:0,cols:RED,rw:.18,rd:.2,sill:0});
  const core=()=>{ block(X0+.1,X1-.02,Z0+.1,Z1-.02,0,E,m.black); block(WX0+.1,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.black); block(UX0+.1,UX1-.02,UZ0+.1,UZ1-.02,E,UE,m.black); block(KX+.1,X0,KZ[0]+.1,KZ[1]-.1,0,KE,m.black); };
  const floor=mt=>{ block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,PL-.08,mt); block(WX0+.1,WX1-.1,Z1-.1,WZ1-.1,0,PL-.08,mt); block(KX+.1,X0,KZ[0]+.1,KZ[1]-.1,0,.55,mt); };
  // timber bay: boards on the cheeks, bands, brackets, f floors of coloured glass
  const bay=(f,[c,w,d,y0,y1],n,o={})=>{ const L=[],F=C.off(f,d),q=()=>shade(pick(o.cols||C.WALNUT),.12),k=Math.round((y1-y0)/.62),e=(y1-y0)/n; f.bx(c-w/2+.05,c+w/2-.05,y0,y1,-.1,d-.06,o.mt||m.black); [-1,1].forEach(s=>{ for(let j=0;j<k;j++) f.bb(L,s>0?c+w/2-.12:c-w/2-.05,s>0?c+w/2+.05:c-w/2+.12,y0+(y1-y0)*j/k+.02,y0+(y1-y0)*(j+1)/k-.02,0,d-.02,q()); }); for(let j=0;j<=n;j++) F.bb(L,c-w/2-.12,c+w/2+.12,y0+j*e-(j?.2:.05),y0+j*e+.2,-.1,.18,q()); for(let j=0;j<4;j++) f.bb(L,c-w/2+.2+j*(w-.4)/3-.14,c-w/2+.2+j*(w-.4)/3+.14,y0-.45,y0,0,d,q()); if(!o.empty) for(let j=0;j<4;j++) f.bb(L,c-w/2-.25+j*(w+.5)/4+.01,c-w/2-.25+(j+1)*(w+.5)/4-.01,y1+.2,y1+.42,0,d+.3,shade(C.STRAW[j],.05)); mesh(L); if(!o.empty) for(let j=0;j<n;j++) C.orosi(F,c,y0+(j+.5)*e,w-.3,e-.95,{n:3}); };
  // ends of the roof beams under the flat roofs
  const ends=(o,y,q=C.WALNUT)=>{ const L=[]; [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1]].forEach(([f,a,b])=>{ for(let s=a+.35;s<b-.2;s+=.75) f.bb(L,s-.12,s+.12,y-.44,y-.18,0,.55,shade(pick(q),.1)); }); mesh(L); };
  // verandah: stone floor, posts with turquoise arches, straw terrace on top with a rail
  const VS=[[face('x',PX-.25),PZ0,PZ1,4],[face('z',PZ1-.25),WX1+.1,PX-.25,2]], VY=4.75;
  const deck=(burnt=0)=>{ const L=[],cols=burnt?C.soot(C.BASE):C.BASE,p=burnt?C.soot(C.TRAV):C.TRAV,mt=burnt?m.dark:m.slab; block(X1,PX-.03,PZ0,PZ1-.03,0,PL-.14,mt); block(WX1,X1,Z1,PZ1-.03,0,PL-.14,mt); [[face('x',PX-.04),PZ0,PZ1],[face('z',PZ1-.04),WX1,PX],[flip(face('z',PZ0+.04)),X1,PX]].forEach(([f,a,b])=>C.wall(f,a,b,0,PL-.14,'base',{k:.6,h:.43,cols})); C.paving(L,{x0:X1,x1:PX+.1,z0:PZ0-.05,z1:PZ1+.08},PL-.15,PL,{t:1.2,cols:p}); C.paving(L,{x0:WX1,x1:X1,z0:Z1,z1:PZ1+.08},PL-.15,PL,{t:1.2,cols:p}); mesh(L); H.stairs(face('x',PX+.1),.4,2.6,0,3,PL/3,.36,p[0]); };
  const posts=(o={})=>{ const L=[],q=()=>shade(pick(o.cols||C.WALNUT),.12); VS.forEach(([f,a,b,n],v)=>{ const e=(b-a-.4)/n,hd=C.headline('persian',e-.34,VY-PL-.55); for(let i=v?0:0;i<=n;i++){ if(v&&i===n||o.gone&&(i+v)%3===1) continue; const s=a+.2+i*e; f.bb(L,s-.3,s+.3,PL,PL+.4,-.3,.3,shade(C.TRAV[1],.1)); for(let k=0;k<2;k++) f.bb(L,s-.17,s+.17,PL+.4+k*1.6,PL+.4+(k+1)*(VY-PL-.6)/2-.02+(k?0:0),-.17,.17,q()); } f.bb(L,a,o.gone?a+(b-a)*.5:b,VY-.22,VY+.02,-.18,.2,q()); if(o.arch!==0&&!o.gone) for(let i=0;i<n;i++) C.ringbars(L,C.off(f,-.08),a+.2+(i+.5)*e,PL,hd,e-.34,{rw:.24,d:.22,cols:C.TURQ,jamb:0,n:10}); }); mesh(L); };
  const terrace=(rail=1,cols=C.STRAW)=>{ const L=[]; C.paving(L,{x0:X1,x1:PX+.12,z0:PZ0-.15,z1:PZ1+.12},VY,VY+.3,{t:1.3,cols}); C.paving(L,{x0:WX1,x1:X1,z0:Z1,z1:PZ1+.12},VY,VY+.3,{t:1.3,cols}); if(rail) VS.forEach(([f,a,b])=>{ const g=C.off(f,.12); C.gereh(L,g,a+.05,b,VY+.36,VY+1.16,{size:.75,q:C.TURQ,d0:-.05,t:.1,dd:.1}); g.bb(L,a,b+.1,VY+1.16,VY+1.34,-.14,.14,shade(C.CREAM[0],.05)); }); mesh(L); if(rail) [[face('x',PX+.1),PZ0-.1,PZ1+.1],[face('z',PZ1+.1),WX1,PX+.1]].forEach(([f,a,b])=>C.teamline(f,a,b,VY+.14,{h:.2,d:.05})); };
  // round tower of red earth, lattice room on it, cone of tiles
  const tower=(o={})=>C.roundtower(TC[0],TC[1],TR,o.h||TT,{full:TT,kind:'redmud',taper:.88,merlons:0,slits:0,...o});
  const cage=(o={})=>{ const n=8,L=[],a0=i=>(i+.5)*2*PI/n,s=2*CR*Math.tan(PI/n),q=()=>shade(pick(o.cols||C.WALNUT),.12),y0=TT-.1,y1=CE; if(!o.open) add(cy(CR-.12,CR-.12,y1-y0,8).rotateY?new H.THREE.CylinderGeometry(CR/Math.cos(PI/n)-.14,CR/Math.cos(PI/n)-.14,y1-y0,n):cy(CR,CR,y1-y0,n),m.black,TC[0],(y0+y1)/2,TC[1]); for(let i=0;i<n;i++){ const n0=H.root.children.length,f=face('z',CR),K=[]; [[y0-.15,y0+.45,.16],[y1-.4,y1,.12]].forEach(([a,b,d])=>f.bb(K,-s/2-.05,s/2+.05,a,b,-.1,d,q())); [-1,1].forEach(e=>f.bb(K,e*s/2-.13,e*s/2+.13,y0,y1,-.12,.1,q())); if(!o.open) C.gereh(K,f,-s/2+.12,s/2-.12,y0+.45,y1-.4,{size:.85,q:i%2?C.WALNUT:C.TURQ,d0:-.08,t:.12,dd:.12}); mesh(K); const g=H.group(TC[0],0,TC[1]); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.y=PI/2-a0(i); } for(let i=0;i<8;i++){ const a=i*PI/4; L.push([bg([TC[0]+Math.cos(a)*(TR*.88-.1),TT-1.3,TC[1]+Math.sin(a)*(TR*.88-.1)],[TC[0]+Math.cos(a)*(CR+.05),TT-.2,TC[1]+Math.sin(a)*(CR+.05)],.13,.13,5),q()]); } mesh(L); };
  // cone in lapped courses of glazed tile; upto = share laid
  const cone=(o={})=>{ const r=CR+.6,Y=CE,h=CH,Mx=C.conemap(TC[0],TC[1],r,.1,Y,Y+h),n=9,up=o.upto??1; if(o.ribs){ const L=[]; for(let i=0;i<12;i++){ const a=i*PI/6; L.push([bg(Mx(a*r,Y,0),[TC[0],Y+h,TC[1]],.08,.08,4),shade(pick(C.WOOD),.2)]); } [.05,.35,.65].forEach(t=>{ for(let i=0;i<12;i++) L.push([bg(Mx(i*PI/6*r,Y+h*t,0),Mx((i+1)*PI/6*r,Y+h*t,0),.06,.06,4),shade(pick(C.WOOD),.2)]); }); mesh(L); } else add(new H.THREE.ConeGeometry(r-.12,h-.1,24,1),m.black,TC[0],Y+h/2,TC[1]);
    const R1=[]; for(let j=0;j<n;j++){ if((j+.5)/n>up) break; const y0=Y+h*j/n,y1=Y+h*(j+1)/n,rr=r*(1-(j+.5)/n)+.02,k=Math.max(5,Math.round(rr*2*PI/.8)),sl=Math.atan2(r,h); for(let i=0;i<k;i++){ const a=(i+(j%2)/2)/k*2*PI,g=GEO(.09,Math.hypot(h/n,r/n)+.1,2*PI*rr/k+(j>n-3?.05:-.04)); g.rotateZ(sl-.04); g.translate(rr,0,0); g.rotateY(-a); g.translate(TC[0],(y0+y1)/2,TC[1]); R1.push([g,shade(pick(o.cols||(j%3===2?C.TEAL.concat(C.TURQ.slice(0,1)):C.TURQ)),.14)]); } } if(R1.length) mesh(R1,C.TM()); if(!o.ribs){ const L=[]; for(let i=0;i<20;i++){ const a=(i+.5)/20*2*PI; L.push([at(GEO(.16,.3,2*PI*r/20-.02),TC[0]+Math.cos(a)*r,Y,TC[1]+Math.sin(a)*r,0,-a,0),shade(C.CREAM[i%3],.05)]); } L.push([at(cy(.1,.26,.6,8),TC[0],Y+h+.1,TC[1]),C.CREAM[0]]); mesh(L); } };
  return {...T,W,P,FX,FZ,WZ,WX,win,niches,core,floor,bay,ends,deck,posts,terrace,tower,cage,cone,VY}; };

registerBuilding({ id:'ir-home-victorian', name:'Abyaneh House', role:'Red earth house with carved timber bays, a verandah and a corner tower · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const {m,face,mesh,bb,shade}=H, C=IR(H), T=tools(H,C), {FX,WZ,W}=T, Q=[];
  T.floor(m.slab); T.core(); T.foot(); W.forEach((w,i)=>{ T.skin(i); T.win(i); }); T.niches(W[8].f,[[-3.8,E+.7],[-1.9,E+.7],[0,E+.7]]); T.niches(W[2].f,[[-1.4,F2+.6],[2,F2+.6]]);
  // ---------- flat straw roofs on beam ends, room on the roof with coloured glass, chimney ----------
  C.seamroof({...RF.main,cols:C.MUD}); C.seamroof({...RF.wing,cols:C.MUD}); C.seamroof({...RF.kit,cols:C.MUD}); const y=C.seamroof({...RF.room,cols:C.MUD}).top; T.ends(main,E); T.ends(wing,WE); T.ends(room,UE); C.orosi(W[7].f,-.4,E+1.8,4.4,2.2,{n:4}); C.frieze(W[7].f,UZ0,UZ1,UE-.75,{h:.4,pat:'zig',edge:.1}); C.chimney(CHM[0],CHM[1],y-.2,CHM[2],{w:1.1,d:1.1,cols:RED}); C.evapcoolers(-.6,1.2,y,{n:1,k:.9}); C.watertanks(3.6,-1.2,E+.12,{n:1,k:.9});
  C.frieze(FX,-2.2,Z1,E-.85,{h:.5,pat:'chain',edge:.12}); C.frieze(WZ,WX0,WX1,WE-.78,{h:.5,pat:'chain',edge:.12});
  // ---------- carved timber bays ----------
  T.bay(FX,B1,1); T.bay(WZ,B2,2);
  // ---------- verandah round the corner, turquoise door ----------
  T.deck(); T.posts(); T.terrace(); C.archwins(FX,[[1.5,PL]],1.5,2.9,{fill:'dark',sill:0,rw:.26}); C.doors(FX,1.5,1.3,2.1,{y0:PL}); C.carpet(face('x',PX+.02),6.3,T.VY+.35,1.6,2.2,{seed:1}); C.carpet(face('z',PZ1+.02),4.2,T.VY+.35,1.6,2.2,{seed:3}); [.35,2.65].forEach(z=>bb(Q,X1+.05,X1+.34,PL+2,PL+2.45,z-.13,z+.13,[255,222,150]));
  // ---------- tower ----------
  T.tower(); C.friezering&&C.tiles(C.cylmap(TC[0],TC[1],TR*.93+.12),[0,2*Math.PI*(TR*.93+.12),7.6,8.5],{pat:'chain',size:.9,ny:1}); C.teamring(TC[0],TC[1],TR*.95+.05,6.6,{h:.28}); T.cage(); T.cone(); C.pomegranate(PX-.9,PZ1-1.1,{y:T.VY+.3,k:.75}); mesh(Q,m.sign);
},

// 1: stone foot, first courses, tower begun, timber and bricks on site
build1(H){
  const {m,mesh,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; T.floor(m.slab); T.foot(); T.deck(); C.paving(L,{x0:X0+.1,x1:X1-.1,z0:Z0+.1,z1:Z1-.1},PL-.1,PL+.03,{cols:C.CONCS}); mesh(L); T.W.forEach((w,i)=>w.c<2&&T.raw(i,PL+[1.2,1.0,1.9,2.4,1.0,.8,1.6][i]||2)); T.tower({h:3.0,cols:C.RAW}); T.pile(-3.6,-3.2,PL,C.WOOD,{n:7,w:.34,d:5}); T.pile(3.2,6.6,PL,C.RAW,{n:4,cc:2,w:.5,h:.28}); T.pile(6.0,3.6,PL,C.TURQ,{n:4,cc:2}); siteboard(8.4,-3.4,0);
},

// 2: raw brick up to the roof beams, timber frames of the bays and the verandah, tower at two thirds
build2(H){
  const {m,mesh,bb,shade,pick,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), L=[],w=()=>shade(pick(C.WOOD),.2); T.floor(m.slab); T.foot(); T.deck(); [E-.3,E-.6,E-.3,E-.3,WE-.3,WE-1,WE-.3].forEach((h,i)=>T.raw(i,h)); [7,8,9,10].forEach(i=>T.raw(i,E+1.3)); [11,12,13].forEach(i=>T.raw(i,KE-.4)); C.roofframe({...RF.main,ax:'z',part:.5,prop:1.6}); C.roofframe({...RF.wing,ax:'x',part:.35,prop:2}); [UX0+.2,-1.9,UX1-.2].forEach(x=>[UZ0+.2,-.5,UZ1-.2].forEach(z=>bb(L,x-.14,x+.14,E,UE,z-.14,z+.14,w()))); for(let z=UZ0+.1;z<=UZ1;z+=.9) bb(L,UX0-.3,UX1+.4,UE,UE+.22,z-.1,z+.1,w()); [UX0+.2,UX1-.2].forEach(x=>bb(L,x-.13,x+.13,UE-.22,UE,UZ0,UZ1,w())); mesh(L); T.bay(T.FX,B1,1,{empty:1,cols:C.WOOD,mt:m.dark}); T.bay(T.WZ,B2,2,{empty:1,cols:C.WOOD,mt:m.dark}); T.posts({cols:C.WOOD,arch:0}); T.tower({h:9.6,cols:C.RAW}); scaffold(H.face('x',WX1),Z1+.4,WZ1-.1,WE-1.4,.3); siteboard(8.4,-3.4,0);
},

// 3: red earth on the front and the tower, brick on the back, lattice room up and its cone half tiled, bays without glass, terrace without rail
build3(H){
  const {m,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {W}=T; T.floor(m.slab); T.core(); T.foot(); W.forEach((w,i)=>[0,1,5,7].includes(i)?T.skin(i):T.raw(i,99)); T.win(0,{fill:'dark'}); C.roofframe({...RF.main,ax:'z',part:.99,cols:C.MUD}); C.roofframe({...RF.wing,ax:'x',part:.7,prop:.3}); C.roofframe({...RF.room,ax:'z',part:.5,prop:.3}); C.roofframe({...RF.kit,ax:'z',part:.99}); T.bay(T.FX,B1,1,{empty:1}); T.bay(T.WZ,B2,2,{empty:1}); T.deck(); T.posts(); T.terrace(0); T.tower(); T.cage(); T.cone({ribs:1,upto:.45}); T.pile(3.2,6.6,T.VY+.3,C.TURQ,{n:4,cc:2}); scaffold(H.face('z',WZ1),WX0+.1,WX0+1.2,WE-1.4,.3); siteboard(8.4,-3.4,0);
},

// burnt out: red earth torn and black, roofs down, one bay hanging, the tower broken with its turquoise cone lying over the verandah
destroyed1(H){
  const {m,block,rubble,scorch}=H, C=IR(H), T=tools(H,C), {W}=T, S=C.soot(RED), CB=[[70,54,42],[58,46,38]], HP={cols:[...S,...C.soot(C.MUD),RED[1],[60,48,40]]}; scorch(X0,PX,Z0,PZ1); T.floor(m.dark); T.foot(1); T.deck(1);
  [s=>s<0?8.8:6.4+Math.sin(s*1.5)*.6,s=>6.6,s=>8.6-Math.abs(s)*.2,s=>8.8-Math.abs(s)*.2,s=>7.8-Math.abs(s+2)*.25,s=>6,s=>7,s=>s<-.6?E+2.6:E+.8,s=>E+1.4+Math.sin(s*2)*.6,s=>E+2.6,s=>E+2.4,s=>3.6,s=>3.4,s=>3.8].forEach((f,i)=>T.broke(i,f,{cols:S})); T.win(0,{burnt:1,fill:'dark'}); block(X0+.5,X1-.5,Z0+.5,Z1-.5,.4,E-3,m.dark); block(UX0+.4,UX1-.4,UZ0+.4,UZ1-.4,E-3,E-.4,m.dark);
  C.brokenroof({...RF.main,y:E-1.1,keep:.5,drop:3,cols:C.MUD}); C.brokenroof({...RF.wing,y:WE-1.2,keep:.5,drop:3,cols:C.MUD}); C.brokenroof({...RF.kit,y:KE-.8,keep:.5,drop:2,cols:C.MUD}); T.beams(room,E+.2,E+1.8,7); T.bay(T.WZ,B2,2,{empty:1,cols:CB,mt:m.dark}); C.chimney(CHM[0],CHM[1],E-.4,CHM[2]-1,{w:1.1,d:1.1,cols:S}); T.posts({gone:1,cols:CB}); T.beams({x0:X1,x1:PX,z0:2,z1:PZ1},PL+.4,3,9,.12);
  T.tower({part:'broken'}); { const n0=H.root.children.length; T.cone({cols:[C.K(C.TURQ[0],.72),C.K(C.TURQ[3],.62),C.K(C.TURQ[1],.78),C.K(C.TEAL[0],.8),[58,54,48]]}); T.cage({open:1,cols:CB}); const g=H.group(7.2,1.5,.6); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>{ g.add(k); k.position.x-=TC[0]; k.position.y-=CE+1; k.position.z-=TC[1]; }); g.rotation.set(1.15,.2,-.45); g.position.set(4.6,4.6,1.9); g.scale.setScalar(.8); }
  C.teamline(T.WZ,WX0+.1,WX0+1.6,6.4,{h:.22,d:.16}); C.sherds(X1,PX+.6,-2,8,60,{h:1.2,k:.9}); rubble(X0+.5,X1-.5,Z0+.5,Z1-.5,2.8,90,{ember:.08,...HP}); rubble(WX1+.2,PX-.4,Z1+.2,PZ1-.4,1.8,70,{ember:.06,...HP});
},

// low heap of red earth and charred timber, the foot of the round tower, turquoise tiles strewn about
destroyed2(H){
  const {m,rubble,scorch}=H, C=IR(H), T=tools(H,C), S=C.soot(RED), HP={cols:[...S,...RED.map(q=>C.K(q,.85)),...C.soot(C.MUD),[60,48,40]]}; scorch(X0,PX,Z0,PZ1); T.floor(m.dark); T.foot(1); T.deck(1); [s=>2+Math.sin(s*2)*.5,s=>1.8,s=>2.6+Math.sin(s)*.8,s=>3.2-Math.abs(s)*.2,s=>1.9+Math.sin(s*2)*.4,null,s=>2.4].forEach((f,i)=>f&&T.broke(i,f,{cols:S,h:[],rough:.6})); [11,12,13].forEach(i=>T.broke(i,s=>1.5,{cols:S,h:[]})); C.roundtower(TC[0],TC[1],TR,6.2,{full:TT,kind:'redmud',taper:.88,merlons:0,slits:0,part:'broken'});
  T.beams(main,PL+.6,3.2,14); T.beams({x0:X1,x1:PX,z0:-1,z1:PZ1},PL+.2,1.9,7,.12); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,3.8,420,HP); rubble(WX0+.3,WX1-.3,Z1,WZ1-.3,2.6,170,HP); rubble(WX1,PX-.3,Z1,PZ1-.3,2.0,110,HP); rubble(X1,PX-.3,PZ0+.3,Z1,1.8,70,HP); C.sherds(X0+2,PX+.4,Z0,PZ1-.4,130,{h:2.0,k:.9});
}});
}
