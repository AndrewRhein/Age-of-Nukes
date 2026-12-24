// Russian dacha (ru-home-craftsman), 2 × 2 tiles: the Russian counterpart of the Craftsman Bungalow on the same plan.
// Kept: the low, broad house with one big gable to the sunny street front, the offset porch with its own lower gable and three steps, the
// dormer on the +Z slope, the attic window, the lean-to kitchen behind, the chimney as the one tall part.
// Russian: golden boards with white carved frames on a stone foot, a broken roof of green painted sheet with a steep lower part, the
// porch closed in as a glazed veranda with small panes and a row of coloured glass, a carved attic balcony, a brick stove chimney.
{
// ---------- shared by every state (metres) ----------
const X0=-7, X1=6, Z0=-8.5, Z1=8.5, FL=.9, E=5.15;                     // main block, floor, wall top
const EZ=9.3, EY=4.4, KZ=5.9, KY=8.35, RY=10.6, OG=.95;                // roof: eave, knee and ridge (z and y), gable overhang
const PX=9.6, PZ0=-8.3, PZ1=.7, PC=-3.8, PE=4.35, PR=2.5, SILL=1.95;    // veranda: front, ends, middle, wall top, gable rise, window sill
const DM=[0,3.6], DZ=7.5, DT=8.35, DR=1.5;                             // dormer: x span, front, wall top, gable rise
const RX0=-9.6, RZ=[-6.2,1.8], RE=3.5, RH=4.9;                         // kitchen lean-to
const CHX=-3.7, CHZ=3.3, CHT=11.5, YW=2.95, WW=1.25, WH=1.85, AY=7.65, BY=6.15; // chimney; windows; attic window middle, balcony floor
const FW=[2.75,5.95], SW=[-4.9,-.9,3.3], BW=[-7.3,4.6], NW=[-4.6,-.5,3.6];
const GOLDB=[[224,156,62],[214,145,54],[233,168,74],[204,136,48]], PALEY=[[238,190,104],[230,180,94],[244,199,116]], GRN=[[58,94,72],[51,85,65],[66,104,80],[45,77,59],[61,97,76]], RAWW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const TINT=[[206,64,48],[236,184,58],[66,150,92],[214,96,50]];
const sh={cols:GRN,tw:.72,th:2.2,s:.75,snow:0}, xa=X0-OG, xb=X1+OG;
const lean=(sg,z0,y0,z1,y1,dy,o)=>({...sh,kind:'lean',A:[xa,y0+dy,sg*z0],B:[xb,y0+dy,sg*z0],C:[xb,y1+dy,sg*z1],D:[xa,y1+dy,sg*z1],...o});
const big=(dy=0)=>[lean(1,EZ,EY,KZ,KY,dy),lean(-1,EZ,EY,KZ,KY,dy),lean(1,KZ+.3,KY-.05,0,RY,dy,{band:0}),lean(-1,KZ+.3,KY-.05,0,RY,dy,{band:0})];
const roofs={ ver:{...sh,x0:X1-.2,x1:PX,z0:PZ0,z1:PZ1,y:PE,h:PR,over:.5,kind:'gable',ax:'x',carved:1,gable:'boards',gcols:PALEY},
  dor:{...sh,x0:DM[0],x1:DM[1],z0:2.6,z1:DZ,y:DT,h:DR,over:.4,kind:'gable',ax:'z',gable:'boards',gcols:GOLDB,band:0,s:.6},
  kit:{...sh,kind:'lean',A:[RX0-.45,RE,RZ[0]-.4],B:[RX0-.45,RE,RZ[1]+.4],C:[X0,RH,RZ[1]+.4],D:[X0,RH,RZ[0]-.4]} };
const gtop=s=>{ const a=Math.abs(s); return (a>KZ?EY+(EZ-a)*(KY-EY)/(EZ-KZ):RY-a*(RY-KY)/KZ)-.14; };
const PROF=[[-Z1,FL],[Z1,FL],[Z1,gtop(Z1)-.05],[KZ,KY-.2],[0,RY-.2],[-KZ,KY-.2],[-Z1,gtop(Z1)-.05]];

const tools=(H,C)=>{ const {face,block,bb,bx,mesh,shade,pick,m,at,GEO,PI,root}=H,{flip}=C, q=C.WHITE;
  const F={x:face('x',X1),b:flip(face('x',X0)),z:face('z',Z1),n:flip(face('z',Z0)),v:face('x',PX),v1:face('z',PZ1),v0:flip(face('z',PZ0)),k:flip(face('x',RX0)),k1:face('z',RZ[1]),k0:flip(face('z',RZ[0]))};
  const attic=C.holes([[0,AY]],2.5,1.9);
  const W=[[F.x,Z0,Z1,[...C.holes(FW.map(s=>[s,YW]),WW,WH),[PZ0,PZ1,FL,PE]]],[F.z,X0,X1,C.holes(SW.map(s=>[s,YW]),WW,WH)],[F.b,Z0,Z1,[...C.holes(BW.map(s=>[s,YW]),WW,WH),[RZ[0],RZ[1],0,RH-.2]]],[F.n,X0,X1,C.holes(NW.map(s=>[s,YW]),WW,WH)]];
  const stone=(cols=C.GRANITE,ver=1)=>{ const o={cols,h:FL/2,len:1.1,d1:.22}; W.forEach(([f,a,b],i)=>C.rustic(f,a,b,0,FL,{...o,holes:i===0?[[PZ0,PZ1,0,FL]]:i===2?[[RZ[0],RZ[1],0,FL]]:[]})); C.rustic(F.k,RZ[0],RZ[1],0,FL,o); C.rustic(F.k1,RX0,X0,0,FL,o); C.rustic(F.k0,RX0,X0,0,FL,o); if(ver){ C.rustic(F.v,PZ0,PZ1,0,FL,o); C.rustic(F.v1,X1,PX,0,FL,o); C.rustic(F.v0,X1,PX,0,FL,o); } };
  const body=mt=>{ const g=H.extrude(PROF,X1-X0-.04,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(X0+X1)/2; block(X0,X1,Z0,Z1,0,FL,mt); };
  const steps=(cols=[196,190,178])=>{ const L=[]; for(let k=0;k<3;k++) bb(L,PX+.1+k*.36,PX+.46+k*.36,0,FL-.05-k*.29,PC-1.1,PC+1.1,shade(cols,.12)); mesh(L); };
  const corner=(x,z,y0,y1,i,j,c=q)=>{ const L=[],n=Math.max(1,Math.round((y1-y0)/1.3)),e=(y1-y0)/n; for(let k=0;k<n;k++) bb(L,Math.min(x-i*.36,x+i*.22),Math.max(x-i*.36,x+i*.22),y0+k*e,y0+(k+1)*e-.03,Math.min(z-j*.36,z+j*.22),Math.max(z-j*.36,z+j*.22),shade(c,.07)); mesh(L); };
  // white boards along the broken gable edge, with teeth
  const barge=(teeth=1,c=q)=>{ const L=[]; [xb-.05,xa+.05].forEach((x,i)=>[1,-1].forEach(e=>[[[EZ,EY],[KZ,KY]],[[KZ+.3,KY-.05],[0,RY]]].forEach(([p,r])=>{ const n=5,f=t=>[x,p[1]+(r[1]-p[1])*t,e*(p[0]+(r[0]-p[0])*t)]; for(let k=0;k<n;k++){ C.beam(L,f(k/n),f((k+.97)/n),.16,.46,shade(c,.07),-.16); if(teeth&&!i) for(let j=0;j<3;j++){ const t=f((k+(j+.5)/3)/n); L.push([at(GEO(.14,.3,.3),t[0],t[1]-.52,t[2],PI/4),shade(c,.07)]); } } }))); mesh(L); };
  // veranda: board parapet, small panes between white bars, coloured top row
  const glass=(f,s0,s1,{door=0,bays,tint=1}={})=>{ const G=[],B=[],L=[],y0=SILL,y1=PE-.35,rows=4,rh=(y1-y0)/rows,w=(s1-s0)/bays; f.bb(B,s0,s1,FL,PE,-.12,.03,[14,18,20]);
    for(let i=0;i<bays;i++){ const a=s0+i*w,b=a+w; if(door&&Math.abs((a+b)/2-PC)<w*.4) continue; f.bb(L,a+.1,b-.1,y0-.12,y0+.06,0,.34,shade(q,.05)); const n=3,e=(w-.3)/n; for(let j=0;j<n;j++) for(let k=0;k<rows;k++){ const c=a+.15+j*e,top=k===rows-1; f.bb(G,c+.04,c+e-.04,y0+k*rh+.05,y0+(k+1)*rh-.04,.04,.1,top&&tint?shade(TINT[(i*n+j)%4],.12):shade(pick(H.R()<.12?H.WARM:H.GLASS),.35)); } for(let j=1;j<n;j++) f.bb(L,a+.15+j*e-.04,a+.15+j*e+.04,y0,y1,0,.17,shade(q,.05)); for(let k=1;k<rows;k++) f.bb(L,a+.1,b-.1,y0+k*rh-.045,y0+k*rh+.045,0,k===rows-1?.24:.17,shade(q,.05)); }
    mesh(B,m.black); mesh(G,m.pane); mesh(L); C.boards(f,s0,s1,FL,y0-.12,{cols:GOLDB,vert:1,w:.4,holes:door?[[PC-w/2,PC+w/2,FL,PE]]:[]}); };
  const vposts=(f,s0,s1,bays,y1=PE,c=q)=>{ const L=[],w=(s1-s0)/bays; for(let i=0;i<=bays;i++) f.bb(L,s0+i*w-.14,s0+i*w+.14,FL,y1,-.16,.24,shade(c,.06)); f.bb(L,s0-.1,s1+.1,PE-.36,PE+.02,-.16,.27,shade(c,.05)); f.bb(L,s0-.1,s1+.1,FL-.06,FL+.12,-.16,.3,shade(c,.05)); mesh(L); };
  return {F,W,attic,stone,body,steps,corner,barge,glass,vposts}; };

registerBuilding({ id:'ru-home-craftsman', name:'Russian Dacha', role:'Golden timber dacha with a glazed veranda and a broken green roof · 2 × 2 tiles', dist:52, ty:4.4, seed:97,

build(H){
  const {m,face,block,bb,bx,mesh,shade,pick,bg}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], Q=[], q=C.WHITE;
  T.body(m.slab); T.stone(); block(RX0,X0,RZ[0],RZ[1],0,RE+.1,m.slab); block(X1,PX,PZ0,PZ1,0,FL,m.slab);
  // ---------- golden boards, white belts, carved frames ----------
  const wv={style:'carved',k:.68,ny:2,warm:.14}; W.forEach(([f,a,b,h],i)=>{ C.boards(f,a,b,FL,E,{cols:GOLDB,holes:h,w:.4}); f.bb(L,a,b,FL-.06,FL+.12,0,.32,q); });
  C.windows(F.x,FW.map(s=>[s,YW]),WW,WH,wv); C.windows(F.z,SW.map(s=>[s,YW]),WW,WH,wv); C.windows(F.b,BW.map(s=>[s,YW]),WW,WH,wv); C.windows(F.n,NW.map(s=>[s,YW]),WW,WH,wv); [[X1,Z1,1,1],[X0,Z1,-1,1],[X0,Z0,-1,-1],[X1,Z0,1,-1]].forEach(a=>T.corner(a[0],a[1],FL+.12,E+.1,a[2],a[3]));
  [F.x,F.b].forEach((f,i)=>{ C.boards(f,Z0,Z1,E+.1,RY,{cols:PALEY,vert:1,w:.42,top:gtop,holes:i?C.holes([[0,AY]],1.6,1.6):T.attic}); f.bb(L,Z0,Z1,E-.08,E+.2,0,.34,q); }); C.lace(F.x,PZ1+.3,Z1,E-.06,{h:.44,d:.26}); C.windows(F.x,[[0,AY]],2.5,1.9,{style:'carved',k:.62,nx:4,ny:2,warm:.25}); C.windows(F.b,[[0,AY]],1.6,1.6,{style:'carved',k:.62});
  // ---------- broken green roof with carved edge, dormer, stove chimney ----------
  big().forEach(r=>C.seamroof(r)); T.barge(); { bb(L,DM[0],DM[1],5.4,DT,2.6,DZ,[36,34,32]); const D=face('z',DZ),S1=face('x',DM[1]),S0=C.flip(face('x',DM[0])),c=(DM[0]+DM[1])/2,w=[[c-1.05,7.42],[c,7.42],[c+1.05,7.42]]; C.boards(D,DM[0],DM[1],5.9,DT,{cols:GOLDB,vert:1,holes:C.holes(w,.85,1.25)}); [S1,S0].forEach(f=>C.boards(f,3.4,DZ,5.6,DT,{cols:GOLDB,vert:1})); C.windows(D,w,.85,1.25,{style:'plain',nx:1,ny:2,warm:.3}); D.bb(L,DM[0]-.1,DM[1]+.1,DT-.2,DT+.05,0,.3,q); [DM[0],DM[1]].forEach(x=>bb(L,x-.16,x+.16,6.1,DT,DZ-.16,DZ+.2,q)); C.seamroof(RF.dor); }
  C.chimney(CHX,CHZ,8.6,CHT,{w:1.35,d:1.2,hq:GRN}); bx(CHX-.95,CHX+.95,9.0,9.42,CHZ-.85,CHZ+.85,m.steel);
  // attic balcony on carved brackets
  { const a=-1.9,b=1.9,x=X1+1.15; bb(L,X1,x,BY-.2,BY,a,b,shade(C.WOOD[1],.05)); C.railing(face('x',x-.1),a,b,BY,{h:.85}); [a+.08,b-.08].forEach(z=>C.railing(face('z',z),X1+.1,x-.1,BY,{h:.85})); C.lace(face('x',x),a,b,BY-.02,{h:.42,d:.1}); [a+.2,b-.2].forEach(z=>L.push([bg([X1+.1,BY-1.2,z],[x-.15,BY-.2,z],.12,.12,4),q])); [a,b].forEach(z=>bb(L,x-.22,x+.02,BY,BY+1.05,z-.12,z+.12,q)); }
  // ---------- glazed veranda: coloured panes, sun in the gable, steps ----------
  { T.glass(F.v,PZ0,PZ1,{door:1,bays:5}); T.glass(F.v1,X1,PX,{bays:2}); T.glass(F.v0,X1,PX,{bays:2}); T.vposts(F.v,PZ0,PZ1,5); T.vposts(F.v1,X1,PX,2); T.vposts(F.v0,X1,PX,2); C.doors(F.v,PC,1.4,2.75,{y0:FL,n:2,q:[70,118,84],fr:q}); C.seamroof(RF.ver); C.lace(F.v,PZ0-.1,PZ1+.1,PE+.02,{h:.4,d:.34}); C.lace(F.v1,X1,PX,PE-.02,{h:.4,d:.34});
    const S=[]; for(let i=0;i<9;i++){ const t=Math.PI*(i+.5)/9; F.v.bar(S,[PC+Math.cos(t)*.45,PE+.5+Math.sin(t)*.45],[PC+Math.cos(t)*1.2,PE+.5+Math.sin(t)*1.2],.17,.26,i%2?q:[206,70,48]); } F.v.bb(S,PC-1.4,PC+1.4,PE+.32,PE+.5,0,.28,q); mesh(S); T.steps(); [PC-1.15,PC+1.15].forEach(z=>{ L.push([bg([PX+.2,FL+.9,z],[PX+1.15,1.05,z],.07,.07,4),q]); [[PX+.25,FL+.95],[PX+1.12,1.1]].forEach(([x,y])=>bb(L,x-.09,x+.09,0,y,z-.09,z+.09,q)); }); bb(Q,PX+.24,PX+.44,PE-.75,PE-.45,PC+.95,PC+1.15,[255,222,150]); }
  // ---------- kitchen lean-to ----------
  C.boards(F.k,RZ[0],RZ[1],FL,RE,{cols:GOLDB,holes:C.holes([[-3.8,2.4],[-.6,2.4]],1.1,1.4)}); C.windows(F.k,[[-3.8,2.4],[-.6,2.4]],1.1,1.4,{style:'plain'}); const kt=x=>RE+(x-RX0+.45)*(RH-RE)/(X0-RX0+.45)-.12; [F.k1,F.k0].forEach(f=>C.boards(f,RX0,X0,FL,RH,{cols:GOLDB,vert:1,top:kt})); T.corner(RX0,RZ[1],FL,RE,-1,1); T.corner(RX0,RZ[0],FL,RE,-1,-1); C.seamroof(RF.kit);
  C.downpipe(F.z,[X1-.5],.3,EY-.5,{q:[176,186,180],r:.09,d:.3}); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot, floor joists and planks, the first ring of logs, the brick stove base, stacks of timber
build1(H){
  const {m,block,bb,mesh,shade,pick,siteboard,at,cy}=H, C=RU(H), T=tools(H,C), L=[], o={cols:RAWW};
  T.stone(); block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL-.25,m.slab); block(X1,PX,PZ0,PZ1,0,FL-.25,m.slab); block(RX0,X0,RZ[0],RZ[1],0,FL-.2,m.slab);
  for(let z=Z0+.6;z<Z1;z+=1.05) bb(L,X0+.2,X1-.2,FL-.25,FL,z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<9;i++) for(let j=0;j<3;j++) if(i+j<7) bb(L,X0+.4+j*3,X0+3.3+j*3,FL,FL+.1,Z0+.5+i*.95,Z0+1.4+i*.95,shade(C.WOOD[2],.2));
  T.W.forEach(([f,a,b],i)=>C.logs(f,a,b,FL,FL+[.45,.9,.9,1.35][i],o)); [[X1,Z0,1,-1],[X1,Z1,1,1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,FL,FL+.45,i,j,o)); C.chimney(CHX,CHZ,FL-.2,2.7,{w:1.9,d:1.7,hood:0});
  { const P=[]; for(let k=0;k<3;k++) for(let i=0;i<4-k;i++) P.push([at(cy(.25,.25,4.6,8),7.4+(i+k/2)*.52,.25+k*.44,4.6,Math.PI/2),shade(pick(RAWW),.2)]); mesh(P); } for(let k=0;k<5;k++) bb(L,6.9,9.0,FL-.2+k*.2,FL-.02+k*.2,-3.0+(k%2)*.1,-.6,shade(pick(C.WOOD),.2));
  mesh(L); siteboard(8.8,-6.4,FL-.25);
},

// 2: raw log walls, the broken roof standing as rafters, veranda posts, chimney climbing
build2(H){
  const {m,block,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=RU(H), RF=roofs, T=tools(H,C), L=[], o={cols:RAWW}, W=()=>shade(pick(C.WOOD),.22);
  T.stone(); block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL,m.slab); block(X1,PX,PZ0,PZ1,0,FL-.05,m.slab); block(RX0,X0,RZ[0],RZ[1],0,FL,m.slab); T.W.forEach(([f,a,b,h],i)=>C.logs(f,a,b,FL,E,{...o,holes:i?h.filter(p=>p[2]>.5):[...h.slice(0,2),[PC-.7,PC+.7,FL,3.6]]})); [[X1,Z0,1,-1],[X1,Z1,1,1],[X0,Z1,-1,1],[X0,Z0,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,FL,E,i,j,o)); bb(L,X0+.2,X1-.2,E-.15,E+.05,Z0+.2,Z1-.2,shade(C.WOOD[1],.1));
  big().forEach(r=>C.roofframe({...r,step:1.3})); for(const x of [X0+.2,-2.6,1.7,X1-.2]){ [-KZ,KZ].forEach(z=>bb(L,x-.13,x+.13,E,KY-.1,z-.13,z+.13,W())); bb(L,x-.12,x+.12,KY-.35,KY-.1,-KZ,KZ,W()); bb(L,x-.12,x+.12,KY-.1,RY-.1,-.12,.12,W()); }
  [DM[0],DM[1]].forEach(x=>bb(L,x-.12,x+.12,E,DT,DZ-.24,DZ,W())); C.roofframe({...RF.dor,step:1}); C.chimney(CHX,CHZ,FL,CHT-2,{w:1.35,d:1.2,hood:0});
  [[PX-.15,PZ0+.15],[PX-.15,PC-1],[PX-.15,PC+1],[PX-.15,PZ1-.15],[X1+.4,PZ1-.15],[X1+.4,PZ0+.15]].forEach(([x,z])=>bb(L,x-.14,x+.14,FL-.05,PE,z-.14,z+.14,W())); C.roofframe({...RF.ver,step:1.1}); [[RX0+.15,RZ[0]+.15],[RX0+.15,RZ[1]-.15],[RX0+.15,-2.2]].forEach(([x,z])=>bb(L,x-.12,x+.12,FL,RE,z-.12,z+.12,W())); C.roofframe({...RF.kit,step:1.2});
  for(let k=0;k<4;k++) bb(L,7.2,9.6,k*.2,k*.2+.18,2.6+(k%2)*.1,4.2,shade(pick(C.WOOD),.2)); mesh(L); scaffold(T.F.z,X0+.4,-1,E-1,.5); siteboard(8.8,6.4,0);
},

// 3: golden boards on the street side, logs still bare on the +Z side, green sheets half laid, veranda framed but not glazed
build3(H){
  const {m,block,bb,mesh,shade,pick,siteboard,scaffold,face}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], o={cols:RAWW}, q=C.WHITE, WD=()=>shade(pick(C.WOOD),.22);
  T.body(m.slab); T.stone(); block(RX0,X0,RZ[0],RZ[1],0,RE,m.slab); block(X1,PX,PZ0,PZ1,0,FL,m.slab); W.forEach(([f,a,b,h],i)=>{ if(i===1) C.logs(f,a,b,FL,E,{...o,holes:h}); else C.boards(f,a,b,FL,E,{cols:GOLDB,holes:i?h:h.slice(0,2),w:.4}); f.bb(L,a,b,FL-.06,FL+.12,0,.32,q); h.forEach(([p,r,u,v])=>{ if(v-u<2.3) f.bx(p,r,u,v,0,.05,m.black); }); }); F.x.bx(PC-.7,PC+.7,FL,3.6,0,.18,m.black); C.logcorner(X1,Z1,FL,E,1,1,o); C.logcorner(X0,Z1,FL,E,-1,1,o); T.corner(X1,Z0,FL,E,1,-1);
  C.windows(F.x,FW.map(s=>[s,YW]),WW,WH,{style:'carved',k:.68,ny:2}); [F.x,F.b].forEach(f=>C.boards(f,Z0,Z1,E+.1,RY,{cols:RAWW,vert:1,w:.42,top:gtop,holes:T.attic})); F.x.bx(-1.3,1.3,AY-1,AY+1,0,.05,m.black); big().forEach(r=>C.roofframe({...r,step:1.3,part:.55})); T.barge(0,C.WOOD[0]);
  { bb(L,DM[0]+.1,DM[1]-.1,5.4,DT,3,DZ-.05,[36,34,32]); C.boards(face('z',DZ),DM[0],DM[1],5.9,DT,{cols:RAWW,vert:1,holes:[[DM[0]+.4,DM[1]-.4,6.8,8.05]]}); C.boards(face('x',DM[1]),3.4,DZ,5.6,DT,{cols:RAWW,vert:1}); C.roofframe({...RF.dor,step:1,part:.5}); } C.chimney(CHX,CHZ,8,CHT,{w:1.35,d:1.2,hq:GRN});
  T.vposts(F.v,PZ0,PZ1,5); T.vposts(F.v1,X1,PX,2); T.vposts(F.v0,X1,PX,2); C.boards(F.v,PZ0,PZ1,FL,SILL-.12,{cols:GOLDB,vert:1,w:.4,holes:[[PC-.9,PC+.9,FL,PE]]}); C.boards(F.v1,X1,PX,FL,SILL-.12,{cols:GOLDB,vert:1,w:.4}); C.roofframe({...RF.ver,step:1.1,part:.45}); T.steps(); C.boards(F.k,RZ[0],RZ[1],FL,RE,{cols:RAWW}); [F.k1,F.k0].forEach(f=>C.boards(f,RX0,X0,FL,RE,{cols:RAWW,vert:1})); C.roofframe({...RF.kit,step:1.2,part:.6});
  mesh(L); scaffold(F.z,X0+.4,-1,E-1,.5); siteboard(8.8,6.4,0);
},

// burnt out: charred logs with scraps of golden board, the broken roof down to its rafters, chimney and stone foot stand, half the veranda gone
destroyed1(H){
  const {m,block,bb,bg,mesh,shade,pick,rubble,scorch}=H, C=RU(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], q=()=>shade([172,164,150],.18), SG=C.burn(C.GRANITE);
  scorch(X0-.5,PX+.8,Z0-.4,Z1+.4); T.stone(SG); block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL-.15,m.dark); block(X1,PX,PZ0,PZ1,0,FL-.1,m.dark); block(RX0,X0,RZ[0],RZ[1],0,FL-.2,m.dark);
  const hf=[s=>s>1?7.6-Math.abs(s-2)*.75:5.4+Math.sin(s)*.5,s=>4.7-Math.abs(s-1)*.2,s=>6.6-Math.abs(s)*.4,s=>4.2]; W.forEach(([f,a,b,h],i)=>C.brokenlogs(f,a,b,hf[i],{y0:FL,boards:GOLDB,holes:i?h.filter(p=>p[3]-p[2]<2.3):[...h.slice(0,2),[PC-.7,PC+.7,FL,3.6]]}));
  const fr=(f,s,k=1)=>{ [-1,1].forEach(e=>f.bb(L,s+e*.75-.12,s+e*.75+.12,YW-1,YW+1,0,.36,q())); f.bb(L,s-1,s+1,YW-1.2,YW-.98,0,.44,q()); if(k){ f.bb(L,s-1,s+1,YW+.95,YW+1.2,0,.46,q()); f.bb(L,s-.6,s+.6,YW+1.2,YW+1.45,0,.34,q()); } }; fr(F.x,FW[0]); fr(F.x,FW[1],0); fr(F.z,SW[0]); fr(F.z,SW[2]); [1,-1].forEach(e=>F.x.bb(L,e*4.4-.15,e*4.4+.15,E,7.4,-.4,-.1,pick(CHAR)));
  big(-1.0).forEach((r,i)=>C.brokenroof({...r,keep:i%2?.6:.46})); [X0+.4,-1,X1-.4].forEach(x=>[-KZ,KZ].forEach(z=>bb(L,x-.16,x+.16,FL-.2,KY-1.1,z-.16,z+.16,shade(pick(CHAR),.2)))); [X0+.4,X1-.4].forEach(x=>{ bb(L,x-.14,x+.14,KY-1.4,KY-1.1,-KZ,KZ,pick(CHAR)); bb(L,x-.14,x+.14,KY-1.2,RY-1.1,-.14,.14,pick(CHAR)); }); C.chimney(CHX,CHZ,FL-.2,CHT,{w:1.35,d:1.2,burnt:1,hood:0});
  // veranda: the near end keeps its frames, its roof slid down on the steps side
  { const w=(PZ1-PZ0)/5; [3,4,5].forEach(i=>F.v.bb(L,PZ0+i*w-.14,PZ0+i*w+.14,FL,i===3?2.9:PE,-.16,.24,q())); F.v.bb(L,PZ0+4*w,PZ1,PE-.36,PE,-.16,.27,q()); F.v.bb(L,PZ0+3*w,PZ1,SILL-.12,SILL+.06,-.1,.3,q()); [0,1,2].forEach(i=>F.v1.bb(L,X1+i*1.8-.14,X1+i*1.8+.14,FL,PE,-.16,.24,q())); F.v1.bb(L,X1,PX,PE-.36,PE,-.16,.27,q()); C.boards(F.v,PZ0+3*w,PZ1,FL,SILL-.12,{cols:C.burn(GOLDB),vert:1}); C.boards(F.v1,X1,PX,FL,SILL-.12,{cols:C.burn(GOLDB),vert:1}); C.brokenlogs(F.v,PZ0,PC-1,s=>1.6,{y0:FL}); C.brokenroof({...sh,kind:'lean',A:[PX+.9,.5,PC-.2],B:[PX+.9,.5,PZ0-.1],C:[X1+.1,4.6,PZ0-.1],D:[X1+.1,4.9,PC-.2],keep:.7,band:0}); T.steps([118,112,104]); }
  C.brokenlogs(F.k,RZ[0],RZ[1],s=>2.8,{y0:FL,boards:GOLDB}); C.brokenlogs(F.k1,RX0,X0,s=>3.0,{y0:FL}); { const B=[]; for(let x=-5.6;x<-2.6;x+=.95) F.z.bb(B,x+.04,x+.91,E-1.0,E-.72,.26,.42,[1,1,1]); F.z.bb(L,-5.7,-2.6,E-1.05,E-.67,0,.28,[60,54,48]); mesh(B.map(e=>e[0]),m.team); }
  mesh(L); C.sheetfall(X1+.2,PX+.8,1.2,Z1,9,GRN); rubble(X0+.6,X1-.6,Z0+.6,Z1-.6,3,190,{ember:.08}); rubble(RX0+.3,X0,RZ[0]+.3,RZ[1]-.3,1.5,40);
},

// low heap of charred logs and green sheets inside the stone foot, the chimney stump, the veranda steps
destroyed2(H){
  const {m,block,bb,bg,mesh,shade,pick,rubble,scorch,R,J}=H, C=RU(H), T=tools(H,C), {W}=T, L=[], HEAP={cols:[...CHAR,[92,68,48],[128,88,44],[52,84,62],[42,70,52],[150,142,128],[104,60,46]]};
  scorch(X0-.5,PX+.8,Z0-.4,Z1+.4); T.stone(C.burn(C.GRANITE)); block(X0+.1,X1-.1,Z0+.1,Z1-.1,0,FL-.2,m.dark); block(X1,PX,PZ0,PZ1,0,FL-.15,m.dark); block(RX0,X0,RZ[0],RZ[1],0,FL-.25,m.dark); [1.7,1.5,2.0,2.3].forEach((t,i)=>{ const [f,a,b]=W[i]; C.brokenlogs(f,i?a:PZ1,b,s=>t+Math.sin(s*1.3)*.4,{y0:FL}); }); C.chimney(CHX,CHZ,0,4.0,{w:1.35,d:1.2,burnt:2}); T.steps([112,107,100]);
  for(let i=0;i<16;i++){ const x=-5+R()*9,z=-6.6+R()*13,a=R()*3.14,l=1.3+R()*1.2,y=1.1+R()*1.3; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.1),z+Math.sin(a)*l],.22,.22,7),shade(pick(CHAR),.25)]); } L.push([bg([PX-.6,FL,-2.4],[PX-1.4,FL+.1,.2],.15,.15,4),[166,158,144]],[bg([PX-2.6,FL+.05,-6],[PX-.5,FL,-7.4],.15,.15,4),[156,148,134]]);
  mesh(L); rubble(X0+.3,X1-.3,Z0+.3,Z1-.3,2.8,320,HEAP); rubble(X1,PX-.3,PZ0+.3,PZ1-.3,1.6,60,HEAP); C.sheetfall(X0+.6,X1+1,Z0+.8,Z1-.4,36,GRN,2.0);
}});
}
