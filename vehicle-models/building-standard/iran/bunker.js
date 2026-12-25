// Iranian machine gun bunker (ir-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: the low leaning casemate, the mass of earth behind it, the long
// embrasure with its machine gun under a concrete visor on the sunny side, the side door in its trench on the shaded side, vents, aerial, the same lot.
// Iranian: a small mud-brick strongpoint. A flat earth dome with a round skylight sits on leaning walls with stepped merlons, two round stub towers flank the
// embrasure, three half-buried earth vaults lie behind instead of the mound, the door stands in a tiled portal, a low earth breastwork closes the front.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const X0=-2.9, X1=6.1, Z0=-4.9, Z1=4.9, WH=3.5, BT=.13;      // casemate: foot, wall height, lean
const DM=[1.25,0,3.75,2.7,.75];                                // dome: x, z, radius, height, drum
const VX0=-7.9, VX1=-1.7, VZ0=-7.5, VZ1=7.5, VN=3, VY=.85, VH=2.7;   // vaults behind: box, number, springing, height
const TW=[[5.35,-4.5],[5.35,4.5]], TR=1.65, TH=3.7;          // stub towers beside the embrasure
const EZ=2.75, EY=[1.55,2.45];                               // embrasure: half length, height band
const PX=.6, PW=3.3, PH=5.2, PZ=4.75;                        // door portal: middle, width, height, wall plane
const BX=7.85, BH=1.15, BZ=7.9, TZ=7.9;                      // breastwork: front line, height, its ends; end of the trench walls
const cas={x0:X0,x1:X1,z0:Z0,z1:Z1}, fx=y=>X1-BT*y, DK=[52,48,42], LT=[255,226,160];
const tools=(H,C)=>{ const {m,face,mesh,bb,shade,pick,at,cy,GEO,PI,bg,block}=H,{flip}=C;
  const vaults=(o={})=>(o.part?0:C.box({x0:VX0+.05,x1:X0+.3,z0:VZ0+.05,z1:VZ1-.05},0,VY+.1,'base',{k:.7}),0)||C.barrel(VX0,VX1,VZ0,VZ1,VY,{ax:'x',n:VN,h:VH,kind:'mud',ov:.2,k:.8,ends:'brick',rings:0,...o});
  // low earth walls: front breastwork with two returns, the two walls of the door trench
  const LINES=[[BX-.45,BX+.35,-BZ,BZ,BH],[4.6,BX-.45,-BZ,-BZ+.8,BH],[4.6,BX-.45,BZ-.8,BZ,BH],[PX-2.45,PX-1.65,Z1+.2,TZ+.3,2.1],[PX+1.65,PX+2.45,Z1+.2,TZ+.3,1.5]];
  const low=(k=1,o={})=>LINES.forEach(([a,b,c,d,h])=>{ if(o.ruin){ C.batter({x0:a,x1:b,z0:c,z1:d},0,h*k,{b:.07,k:.7,cols:C.soot(C.MUD)}); const L=[]; C.strip(L,C.segs({x0:a+.1,x1:b-.1,z0:c+.1,z1:d-.1},0,.9).filter((s,i)=>i%3),h*k-.05,h*k+.3,-.3,.02,C.soot(C.MUD)[1],{v:.3}); block(a+.1,b-.1,c+.1,d-.1,h*k-.1,h*k+.02,m.rub); mesh(L); return; } const r={x0:a,x1:b,z0:c,z1:d}; C.batter(r,0,h*k,{b:.07,k:.7,...o}); { const L=[],h0=h,q=o.cols||C.MUD; if(k!==1) h=h0*k; C.strip(L,C.segs({x0:a+.06,x1:b-.06,z0:c+.06,z1:d-.06},0,1.1),h-.02,h+.16,-.36,.06,q[2%q.length],{v:.1}); block(a+.2,b-.2,c+.2,d-.2,h-.1,h+.12,m.black); mesh(L); } });
  const walls=(h=WH,o={})=>C.batter(cas,0,h,{b:BT,k:.8,...o});
  const portal=(o={})=>C.iwan(face('z',PZ),PX,PW,PH,{y0:0,d:.6,bk:1.6,yb:WH,b:.42,aw:2.0,ah:3.5,door:1,fill:'dark',kind:'mud',...o});
  const towers=(h=TH,o={})=>TW.forEach(([x,z],i)=>C.roundtower(x,z,TR,h,{taper:.86,k:.75,p:.25,slits:h===TH&&!o.part?[[i?.35:-.35,2.1],[i?1.35:-1.35,2.1]]:0,full:TH,...o}));
  const dome=(o={})=>C.dome(DM[0],DM[1],WH+.1,DM[2],{h:DM[3],drum:DM[4],cols:C.CONCS,wins:0,tile:0,eye:1,...o});
  return {flip,LINES,vaults,low,walls,portal,towers,dome}; };

registerBuilding({ id:'ir-bunker', name:'Iranian machine gun bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,
build(H){
  const {m,face,mesh,bb,bg,at,cy,GEO,PI,shade,pick,tufts,block}=H, C=IR(H), T=tools(H,C), L=[], Q=[];
  T.walls(); T.vaults({lights:1}); T.low(); const i=BT*WH, top={x0:X0+i,x1:X1-i,z0:Z0+i,z1:Z1-i};
  C.flatroof({...top,y:WH,p:.3,over:.14,bh:.3,t:1.3,cols:C.MUD,merlons:{w:1.05,h:.8,d:.34}}); T.dome(); T.towers(); T.portal({merlons:{w:.8,h:.6,d:.22}});
  C.friezering({x0:X0-.0+i,x1:X1-i,z0:Z0+i,z1:Z1-i},WH-.55,{h:.55,d:.16,edge:.1,all:0});
  gun(H,C,1);
  // vents on the vaults, aerial, periscope beside the dome, hurricane lamp over the door
  [[-6.4,-5],[-6.4,0],[-3.2,5]].forEach(([x,z])=>{ const y=VY+VH-.2; L.push([at(cy(.3,.36,.9,8),x,y+.45,z),C.CREAM[1]],[at(cy(.42,.42,.12,8),x,y+.95,z),C.TURQ[1]]); }); { const y=WH+.2; L.push([bg([-1.7,y,-3.6],[-1.7,y+4.0,-3.6],.05,.03,5),[70,66,58]]); H.add(cy(.16,.16,.5,8),m.team,-1.7,y+3.1,-3.6); }
  C.evapcoolers(-1.4,2.9,WH+.1,{n:1,k:.72,duct:0}); C.carpet(C.off(face('z',PZ),.02),-1.9,2.3,1.1,1.9,{seed:1});
  // ammunition boxes in the trench mouth and behind the breastwork
  [[PX+1.05,7.3,0],[PX+1.05,6.7,0],[PX+1.05,7.0,.42],[7.0,-5.9,0],[7.0,-5.3,0]].forEach(([x,z,y])=>{ bb(L,x-.3,x+.3,y,y+.4,z-.24,z+.24,shade([134,112,74],.12)); bb(L,x-.31,x+.31,y+.15,y+.24,z-.25,z+.25,[214,170,46]); }); mesh(L); tufts([[-8,7.8,.6],[7,-8,.6]]);
},

// 1: first courses of mud brick all round, stub towers begun, the bed of the vaults laid, bricks and tiles on site
build1(H){ const {mesh,bb,shade,pick,siteboard,m,face}=H, C=IR(H), T=tools(H,C), L=[]; T.walls(1.2,{kind:'buff',cols:C.RAW,k:1}); T.low(.55,{kind:'buff',cols:C.RAW,k:1}); T.towers(1.6,{part:'frame',kind:'buff',cols:C.RAW}); C.box({x0:VX0,x1:X0,z0:VZ0,z1:VZ1},0,VY,'buff',{cols:C.RAW}); C.paving(L,{x0:X0+.2,x1:X1-.2,z0:Z0+.2,z1:Z1-.2},1.15,1.28,{t:1.5,cols:C.CONCS}); C.paving(L,{x0:VX0+.1,x1:X0+.1,z0:VZ0+.1,z1:VZ1-.1},VY-.02,VY+.1,{t:1.5,cols:C.STRAW}); const F=face('z',PZ); F.bx(PX-PW/2,PX+PW/2,0,2.3,-.5,.6,m.slab); C.wall(C.off(F,.6),PX-PW/2,PX+PW/2,0,2.3,'buff',{cols:C.RAW,holes:[[PX-1,PX+1,0,2.3]]}); C.off(F,.6).bx(PX-1,PX+1,0,2.3,0,.04,m.black);
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,1+i*.72,1.65+i*.72,1.28+k*.36,1.6+k*.36,-3,-2,shade(pick(C.RAW),.14)); for(let k=0;k<4;k++) bb(L,-1.6,-.4,1.28+k*.2,1.46+k*.2,.6,1.7,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(7.9,-3.2,0); },

// 2: walls in raw brick, wooden ribs of the dome and of the vaults, the portal a raw frame
build2(H){ const {siteboard,scaffold,face,mesh,bb,shade,pick}=H, C=IR(H), T=tools(H,C), L=[]; T.walls(WH,{kind:'buff',cols:C.RAW,k:1}); T.low(.8,{kind:'buff',cols:C.RAW,k:1}); C.box({x0:VX0,x1:X0,z0:VZ0,z1:VZ1},0,VY,'buff',{cols:C.RAW}); T.vaults({part:'frame',share:.4}); T.towers(3.2,{part:'frame',kind:'buff',cols:C.RAW}); const i=BT*WH; C.paving(L,{x0:X0+i,x1:X1-i,z0:Z0+i,z1:Z1-i},WH-.05,WH+.1,{t:1.4,cols:C.CONCS}); T.dome({part:'frame',share:.35}); T.portal({part:'frame'}); gun(H,C,0,C.RAW); for(let k=0;k<3;k++) bb(L,3.6,4.6,WH+.1+k*.3,WH+.36+k*.3,-3.2,-1.8,shade(pick(C.RAW),.14)); mesh(L); siteboard(7.9,-3.2,0); },

// 3: earth render on the walls, the dome closed in raw brick, two vaults done, the portal half tiled, no gun
build3(H){ const {siteboard,mesh}=H, C=IR(H), T=tools(H,C); T.walls(); T.low(1,{}); T.vaults({part:'frame',share:.72}); const i=BT*WH; C.flatroof({x0:X0+i,x1:X1-i,z0:Z0+i,z1:Z1-i,y:WH,p:.3,over:.14,bh:.3,t:1.3,cols:C.MUD,band:0}); T.dome({cols:C.RAW,eye:0,fin:0}); T.towers(TH,{merlons:0}); T.portal({tiled:.5}); gun(H,C,0); siteboard(7.9,-3.2,0); },

// 1: hit from the front: the dome torn open, embrasure blown in, one vault collapsed, the portal split
destroyed1(H){ const {m,scorch,rubble,face,bg,mesh,block,add}=H, C=IR(H), T=tools(H,C), {flip}=T, HP={cols:C.HEAP}, o={kind:'mud',rough:.7,t:.55}; scorch(-7.9,8,-7.6,7.6);
  C.brokenwall(face('x',X1-.3),Z0,Z1,s=>Math.abs(s-.6)<2?1.4+Math.abs(s-.6)*.5:3.1+Math.sin(s)*.3,{...o}); C.brokenwall(face('z',Z1-.2),X0,X1,s=>3.4-Math.max(0,s-2)*.3,{...o,holes:[[PX-1.2,PX+1.2,0,3]]}); C.brokenwall(flip(face('z',Z0+.2)),X0,X1,s=>3.1-Math.max(0,s-3)*.4,o); block(X0+.5,X1-1.2,Z0+.6,Z1-.6,0,WH-.6,m.dark);
  C.dome(DM[0]-.2,DM[1],WH-.7,DM[2],{h:DM[3],drum:DM[4],cols:C.CONCS,part:'broken'}); T.vaults({part:'broken'}); C.box({x0:VX0,x1:X0,z0:VZ0,z1:VZ1},0,VY,'mud',{cols:C.soot(C.MUD),k:.8}); TW.forEach(([x,z],i)=>C.roundtower(x,z,TR,i?3.4:2.2,{part:'broken',k:.75})); T.portal({part:'broken'}); T.low(.7,{ruin:1});
  { const L=[]; L.push([bg([4.6,2.0,.4],[7.4,1.3,1.2],.12,.09,8),[44,42,40]]); mesh(L); C.teamline(face('z',Z1-.1),-2.6,-1.2,2.9,{h:.3,d:.2}); } rubble(X0+1,X1+.9,Z0+.8,Z1-.8,2.2,140,{ember:.1,...HP}); rubble(VX0+.5,VX1,VZ0+.6,VZ1-.6,1.8,90,{ember:.04,...HP}); C.sherds(-1.5,3.5,4.4,7.6,18,{h:.8,k:.7}); },

// 2: a low heap of earth with the shell of the dome on it, stumps of the towers, shards of tile
destroyed2(H){ const {m,scorch,rubble,face,bg,mesh}=H, C=IR(H), T=tools(H,C), {flip}=T, HP={cols:C.HEAP}, o={kind:'mud',rough:.6,t:.5}; scorch(-7.9,8,-7.6,7.6);
  C.brokenwall(face('x',X1-.3),Z0,Z1,s=>.9+Math.sin(s*1.1)*.8,o); C.brokenwall(face('z',Z1-.2),X0,X1,s=>1.3+Math.sin(s*1.4)*.7,o); C.brokenwall(flip(face('z',Z0+.2)),X0,X1,s=>1.4,o); C.brokenwall(flip(face('x',VX0+.2)),VZ0,VZ1,s=>1.2+Math.sin(s*.9)*.6,o); TW.forEach(([x,z],i)=>C.roundtower(x,z,TR,1.3+i*.5,{part:'broken',k:.75}));
  rubble(X0,X1,Z0+.2,Z1-.2,2.0,230,{ember:.04,...HP}); rubble(VX0+.3,X0+.4,VZ0+.3,VZ1-.3,1.6,170,HP); C.lay(()=>C.dome(0,0,0,2.7,{h:2.3,drum:0,cols:C.CONCS,part:'broken',core:0}),[1.4,.9,-.4],[.28,.2,-.3],1); C.sherds(-2,5,1,7.4,36,{h:1.2,k:.75}); T.low(.4,{ruin:1}); mesh([[bg([4.6,1.2,.4],[7.3,.7,1.2],.12,.09,8),[44,42,40]]]); }
});

// the embrasure: dark slot in a cream frame, thick concrete visor with a tile edge, a heavy machine gun on its shield. on: with gun
function gun(H,C,on,raw){ const {mesh,at,GEO,cy,shade,pick,PI,m}=H, L=[],B=[], y=(EY[0]+EY[1])/2, x=fx(y), q=()=>shade(pick(raw||C.CREAM),.07), cq=()=>shade(pick(raw||C.CONCS),.1);
  B.push([at(GEO(.5,EY[1]-EY[0],EZ*2),x,y,0),[10,9,8]]); L.push([at(GEO(.75,.3,EZ*2+.7),x+.1,EY[0]-.15,0),q()]); [-1,1].forEach(e=>L.push([at(GEO(.75,EY[1]-EY[0]+.1,.35),x+.1,y,e*(EZ+.17)),q()])); const n=6; for(let i=0;i<n;i++){ const w=(EZ*2+1)/n,z=-EZ-.5+w*(i+.5); L.push([at(GEO(1.5,.42,w-.04),x+.42,EY[1]+.24,z,0,0,-.08),cq()]); } mesh(B,m.black); mesh(L); if(raw) return;
  if(on){ C.frieze(C.off(H.face('x',x+1.17),0),-EZ-.45,EZ+.45,EY[1]+.2,{h:.34,d:.06,edge:0,size:.5}); const G=[],S=[[204,182,134],[120,84,54]]; [-1,1].forEach(e=>G.push([at(GEO(.12,.72,.62),x+.32,y,e*.5),S[0]])); G.push([at(GEO(.5,.3,.3),x+.4,y,0),S[1]],[at(cy(.13,.13,1.2,10),x+1.0,y,0,0,0,-PI/2),[60,56,48]],[at(cy(.085,.085,1.2,8),x+2.0,y,0,0,0,-PI/2),[34,32,30]],[at(cy(.16,.13,.34,8),x+2.6,y,0,0,0,-PI/2),[24,22,20]]); mesh(G); } }
}
