// Tel Aviv Bauhaus block (il-flats-deco), 4 × 4 tiles: the Israeli counterpart of the Deco Apartments on the same plan.
// Kept: the round nine-storey drum at the front corner with a smaller ring on top, the tall stair tower with a mast beside it as the skyline feature,
// two lower wings with rounded far ends sweeping back along both streets, a column of round windows, the lower block behind.
// Israeli: smooth white render, every upper floor of the corner wrapped by a ribbon balcony with a dark shadow slot, ribbon balconies with rounded ends on
// both wings, a "thermometer" stair window up the whole tower, the ground floor set back behind slim round columns, a pergola with bougainvillea on
// the highest roof, rows of solar water heaters.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, FL=3.3, P0=.6, fy=f=>P0+f*FL, RB=[.98,2.66];           // storey, ground floor level, window ribbon above a floor
const DC=8, DR=8.5, DN=9, DE=fy(DN), C2=DE+3.5;                         // drum: centre, radius, floors, roof; roof of the ring on top
const EN=7, EE=fy(EN), WN=6, WE=fy(WN), BN=4, BE=fy(BN), PH=39.6, PM=51.6;   // wings, back block, stair tower, mast
const drum={x0:DC-DR,x1:DC+DR,z0:DC-DR,z1:DC+DR,r:DR}, crown={x0:DC-5.9,x1:DC+5.9,z0:DC-5.9,z1:DC+5.9,r:5.9};
const east={x0:2,x1:16,z0:-18.9,z1:6,r:{pn:5}}, west={x0:-18.9,x1:6,z0:2,z1:16,r:{np:5}}, back={x0:-18.9,x1:2,z0:-18.9,z1:2}, tower={x0:10.4,x1:17.5,z0:.7,z1:5.5};
const TS=3.1, PW=-3.2, EB=[-12.6,-.5], WB=[[-13.2,-5.5],[-.9,4.4]];      // thermometer, stair with round windows, ribbon balconies of the wings
const RF={ drum:{kind:'flat',...drum,y:DE,over:.2,p:.95}, crown:{kind:'flat',...crown,y:C2,over:.45,p:.55,bh:.3,t:1.8}, east:{kind:'flat',...east,y:EE,over:.2,p:1,ax:'z'}, west:{kind:'flat',...west,y:WE,over:.2,p:1,ax:'x'}, back:{kind:'flat',...back,y:BE,over:.2,p:.9,ax:'x'}, tower:{kind:'flat',...tower,y:PH,over:.25,p:.9,t:1.6} };
const LT=[255,226,160], CHAR=[[52,48,44],[66,60,54],[42,40,37]];

const kit=H=>{ const C=IL(H), {flip}=C, {m,bb,bg,mesh,shade,pick,face,add,cy}=H;
  // ground floor set back behind columns
  const under=(o,sides,glass=1)=>{ const g=1.5,q={...o,x0:o.x0+(sides.includes('X')?g:0),x1:o.x1-(sides.includes('x')?g:0),z0:o.z0+(sides.includes('Z')?g:0),z1:o.z1-(sides.includes('z')?g:0)}; if(typeof o.r==='number') q.r=o.r-g; C.solid(o,0,.3,m.slab,.1); C.solid(q,.3,fy(1),m.black); C.box(q,.3,.95,'smooth',{core:0,k:.8}); if(glass) C.glassband(q,.95,fy(1)-.5,{w:1.5,core:0,warm:.34,post:2}); C.solid(o,fy(1)-.45,fy(1)-.1,m.slab,-.05); };
  // floors f0..n: white bands with window ribbons all the way round. glass 0 = dark ribbons
  const bands=(o,n,{glass=1,f0=1,top,k={},warm=.16}={})=>{ let a=fy(f0)-.42; C.solid(o,a+.1,(top??fy(n))-.05,m.black,-.04); for(let f=f0;f<n;f++){ C.box(o,a,fy(f)+RB[0],'white',{core:0,len:1.6,h:1.1,...k}); if(glass) C.glassband(o,fy(f)+RB[0],fy(f)+RB[1],{w:1.25,core:0,warm,post:3}); a=fy(f)+RB[1]; } C.box(o,a,top??fy(n),'white',{core:0,len:1.6,h:1,...k}); };
  const wraps=(f0,f1,o={})=>{ for(let f=f0;f<f1;f++) C.wrap(drum,fy(f)+.05,{d:1.35,h:1.08,slot:1,from:DC-.1,to:DC-.1,...o}); };
  const ribbons=(n,m1,o={})=>{ const FX=face('x',east.x1),FZ=face('z',west.z1); for(let f=1;f<n;f++) C.ribbon(FX,...EB,fy(f)+.05,{d:1.25,h:1.05,slot:1,r:[1.2,.05],glass:0,...o}); for(let f=1;f<m1;f++) WB.forEach(([a,b],i)=>C.ribbon(FZ,a,b,fy(f)+.05,{d:1.2,h:1.05,slot:1,r:i?[1.2,.05]:[1.2,1.2],glass:0,...o})); };
  // stair tower with the thermometer window from the first floor to the top
  const stair=(y1,{glass=1,y0=.02}={})=>{ const F=face('x',tower.x1),t=Math.min(y1-1.6,PH-2.2),h=[TS-1.35,TS+1.35,4.6,t]; let hx=[h]; if(t>7){ if(glass) hx=[C.thermo(F,TS,4.8,t,{w:2.3,d:.55,step:1.05,warm:.24})]; else F.bx(h[0],h[1],h[2],h[3],-.3,.03,m.black); } C.box(tower,y0,y1,'white',{hx:[...hx,[TS-1.4,TS+1.4,0,3.3]],core:m.black,len:1.5,h:1.15}); if(glass) H.glaze(F,TS-1.3,TS+1.3,.35,3.1,3,1,{warm:.6,fr:0}); else F.bx(TS-1.4,TS+1.4,0,3.3,-.3,.03,m.black); };
  // strip with round windows on the shaded wing
  const ports=(glass=1,cols)=>{ const F=face('z',west.z1); F.bx(PW-1.5,PW+1.5,fy(1)-.4,WE+1.5,-.3,.3,m.slab); C.wall(C.off(F,.28),PW-1.5,PW+1.5,fy(1)-.4,WE+1.5,'white',{len:1.5,h:1.1,...(cols?{cols}:{})}); C.brow(F,PW-1.8,PW+1.8,WE+1.45,{d:.75}); if(glass) C.portholes(C.off(F,.28),[1,2,3,4,5].map(f=>[PW,fy(f)+1.85]),1.45); };
  const cols=(q)=>{ const P=[]; [0,.27,.53,.8,1.05,1.3,1.57].forEach(a=>P.push([DC+Math.cos(a)*(DR-.4),DC+Math.sin(a)*(DR-.4)])); for(let z=-13.4;z<0;z+=4.3) P.push([east.x1-.45,z]); P.push([14.2,-17],[east.x0+6,-18.4]); for(let x=-13.4;x<5;x+=4.3) P.push([x,west.z1-.45]); P.push([-17.1,14.3],[-18.4,9],[-18.4,4]); C.pilotis(P,.28,fy(1)-.42,{r:.32,...(q?{q}:{})}); };
  // round frame of the drum: floor plates and columns
  const ringframe=(f0,f1)=>{ const L=[]; for(let f=f0;f<=f1;f++) C.paving(L,drum,fy(f)-.34,fy(f),{t:3,cols:C.BETON}); for(let i=0;i<14;i++){ const a=(i+.5)/14*2*PI,x=DC+Math.cos(a)*(DR-.5),z=DC+Math.sin(a)*(DR-.5); for(let f=f0;f<f1;f++) bb(L,x-.25,x+.25,fy(f),fy(f+1)-.34,z-.25,z+.25,shade(pick(C.BETON),.12)); [-.1,.1].forEach(o=>bb(L,x+o-.035,x+o+.035,fy(f1),fy(f1)+1,z-.035,z+.035,C.REBAR)); } mesh(L); };
  const crane=(X,Z,top,hy)=>{ const A=[],Y=[222,160,38]; H.lattice(A,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Y,.13); H.lattice(A,[X-19,top+1,Z],[X+5,top+1,Z],[0,1,0],[0,0,1],.62,Y,.11); bb(A,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[150,148,142]); bb(A,X+3.2,X+5.2,top-.6,top+1.4,Z-1,Z+1,[186,184,178]); bb(A,X-.8,X+.8,top-1.7,top+.3,Z+.7,Z+2.1,Y); [[X-17,top+1.6],[X+4.6,top+1.6]].forEach(q=>A.push([bg([X,top+5,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>A.push([bg([X+o,top+1.6,Z],[X,top+5,Z],.14,.14,4),Y])); A.push([bg([X-12,top+.4,Z],[X-12,hy+1.2,Z],.06,.06,4),[40,40,40]]); bb(A,X-13.4,X-10.6,hy,hy+1.2,Z-.8,Z+.8,shade(C.WHITEB[0],.1)); mesh(A); add(cy(.24,.24,.6,8),m.team,X,top+5.3,Z); };
  const topple=(fn,p,r,c)=>{ const n=H.root.children.length; fn(); const k=H.root.children.slice(n),g=H.group(...p),g2=H.group(-c[0],-c[1],-c[2],g); k.forEach(o=>g2.add(o)); g.rotation.set(...r); };
  return {C,flip,under,bands,wraps,ribbons,stair,ports,cols,ringframe,crane,topple}; };

registerBuilding({ id:'il-flats-deco', name:'Tel Aviv Bauhaus Block', role:'White corner block with ribbon balconies · 4 × 4 tiles', dist:112, ty:14, seed:103,

build(H){
  const K=kit(H), {C}=K, {m,face,bb,bg,mesh,shade,add,cy,THREE,tufts}=H, L=[], Q=[];
  K.under(back,'XZ'); K.under(west,'zX'); K.under(east,'xZ'); K.under(drum,'xz'); K.cols();
  K.bands(back,BN,{k:{hx:0,hz:0}}); K.bands(west,WN,{k:{hx:0}}); K.bands(east,EN,{k:{hz:0}}); K.bands(drum,DN,{warm:.2}); K.wraps(1,DN-1); K.ribbons(EN,WN); K.ports(); K.stair(PH);
  C.ring(drum,DE-.42,{h:.24,d:1.3,q:C.WHITEB[2],on:s=>s.n[0]+s.n[1]>-.4});
  // ---------- roofs ----------
  { const y=C.seamroof(RF.back).top; [-14.6,-9.2,-3.8].forEach(x=>C.solar(x,-9.4,y,{n:4,k:1.35})); C.coolers(-15,-16.4,y,{n:4,ax:'x',k:1.25}); }
  { const y=C.seamroof(RF.east).top; C.solar(12.6,-10,y,{n:4,k:1.4}); C.solar(7.4,-10,y,{n:4,k:1.4}); C.coolers(9,-16.6,y,{n:3,ax:'x',k:1.2}); }
  { const y=C.seamroof(RF.west).top; C.solar(-9.6,12.6,y,{n:3,ax:'x',k:1.4}); C.solar(-9.6,7.6,y,{n:3,ax:'x',k:1.4}); C.coolers(-16.4,6.4,y,{n:3,k:1.2}); C.aerials(-3,4.4,y,{n:3,h:4,ax:'x'}); }
  { C.seamroof(RF.drum); C.solid(crown,DE,C2,m.black,-.04); C.box(crown,DE,DE+.9,'white',{core:0,len:1.4}); C.glassband(crown,DE+.9,DE+2.7,{w:1.2,core:0,warm:.3,post:3}); C.box(crown,DE+2.7,C2,'white',{core:0,len:1.4}); const y=C.seamroof(RF.crown).top; C.pergola(DC-3.4,DC+3.4,DC-3.4,DC+3.4,y,2.7,{ax:'x',q:[246,243,236],vine:2,step:.75}); }
  // ---------- stair tower: cap, mast ----------
  { const y=C.seamroof(RF.tower).top; add(bg([13,y,TS],[13,PM,TS],.2,.08,8),m.white); [y+4.6,y+6.4].forEach(h=>L.push([bg([12.1,h,TS],[13.9,h,TS],.05,.05,4),[196,202,204]])); add(cy(.32,.32,1.1,12),m.team,13,y+2.6,TS); add(new THREE.SphereGeometry(.22,8,6),m.lamp,13,PM+.1,TS); C.solar(15.6,TS,y,{n:1,k:1.2}); C.brow(face('x',tower.x1),TS-1.9,TS+1.9,3.4,{d:1.3,h:.32}); H.stairs(face('x',tower.x1),TS-1.6,TS+1.6,0,2,.15,.45,C.JERP[1]); bb(Q,tower.x1+.3,tower.x1+1,3.28,3.38,TS-.5,TS+.5,LT); }
  mesh(L); mesh(Q,m.sign); tufts([[17.8,-17.6],[-18.2,17.6],[15.6,17.4],[18.6,8]]);
},

// 1: round floor slab, columns standing, the foot of the stair tower, blocks and bars on site
build1(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard}=H, L=[]; [back,west,east,drum].forEach(o=>{ C.solid(o,0,.5,m.slab,.05); C.paving(L,o,.5,.6,{t:2.4,cols:C.BETON}); }); C.box(tower,.4,5.2,'conc',{core:m.slab}); C.ring({...tower},4.8,{h:.9,d:.2,q:[222,168,52]});
  for(let i=0;i<14;i++){ const a=(i+.5)/14*2*PI,x=DC+Math.cos(a)*(DR-.5),z=DC+Math.sin(a)*(DR-.5),h=i%3?3.4:1.2; bb(L,x-.25,x+.25,.5,h,z-.25,z+.25,shade(pick(C.BETON),.12)); [-.1,.1].forEach(o=>bb(L,x+o-.035,x+o+.035,h,h+1.1,z-.035,z+.035,C.REBAR)); }
  C.cframe({x0:-18.3,x1:1.5,z0:-18.3,z1:1.5},[3.9],{y0:.5,upto:.8}); C.box({x0:-13,x1:0,z0:15.2,z1:16},.5,1.7,C.BLOCK.map(q=>C.K(q,1.5)),{core:m.slab,len:.9,h:.45});
  for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-12+i*1.2,-10.9+i*1.2,.6+k*.55,1.12+k*.55,7+j*1.3,8.2+j*1.3,shade(pick(C.BLOCK).map(q=>q*1.5),.12)); for(let k=0;k<3;k++) for(let i=0;i<8;i++) bb(L,4+i*.26,4.12+i*.26,.7+k*.2,.84+k*.2,-15,-6,shade(C.REBAR,.3)); mesh(L); siteboard(18,-13,0);
},
// 2: concrete skeletons floor by floor, round plates on the corner, two floors closed in white, the stair tower half up in its yellow form, crane
build2(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face}=H, inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}); K.under(back,'XZ',0); K.under(west,'zX',0); K.under(east,'xZ',0); K.under(drum,'xz',0); K.cols(C.BETON);
  K.bands(drum,3,{glass:0}); K.wraps(1,2); K.ringframe(3,8); K.bands(west,2,{glass:0,k:{hx:0}}); C.cframe(inn({...west,x0:west.x0+2}),[3,4,5].map(fy),{y0:fy(2),nx:5,nz:3}); K.bands(east,3,{glass:0,k:{hz:0}}); C.cframe(inn({...east,z0:east.z0+2}),[4,5,6].map(fy),{y0:fy(3),nx:3,nz:5}); K.bands(back,2,{glass:0,k:{hx:0,hz:0}}); C.cframe(inn(back),[3,4].map(fy),{y0:fy(2),nx:5,nz:5});
  C.box(tower,.02,30.5,'conc',{core:m.slab,hx:[[TS-1.35,TS+1.35,4.6,30.5]]}); C.ring(tower,29.9,{h:1.5,d:.25,q:[222,168,52]}); K.crane(-1.4,-1.4,37,30); scaffold(face('z',west.z1),-13,3.6,fy(3),1.4); siteboard(18,-13,0);
},
// 3: closed in white with dark ribbons, balconies on the lower floors only, corner roof being cast, no ring on top yet
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,face}=H; K.under(back,'XZ',0); K.under(west,'zX',0); K.under(east,'xZ',0); K.under(drum,'xz',0); K.cols();
  K.bands(back,BN,{glass:0,k:{hx:0,hz:0}}); K.bands(west,WN,{glass:0,k:{hx:0}}); K.bands(east,EN,{glass:0,k:{hz:0}}); K.bands(drum,DN-1,{glass:0}); K.ringframe(DN-1,DN-1); K.wraps(1,6); K.ribbons(5,3); K.ports(0); K.stair(PH-3,{glass:0}); C.roofframe({...RF.tower,y:PH-3,part:.2,prop:.4});
  C.seamroof(RF.back); C.seamroof({...RF.west,band:0}); C.roofframe({...RF.east,part:.55,prop:.4}); C.roofframe({...RF.drum,part:.3,prop:3,y:DE}); C.pilotis([0,1.05,2.1,3.14,4.2,5.2].map(a=>[DC+Math.cos(a)*7,DC+Math.sin(a)*7]),fy(DN-1),DE-.4,{r:.24,q:C.BETON}); scaffold(face('z',west.z1),-13,-1.9,WE,1.4); siteboard(18.6,-16,0);
},

// hit: the round corner torn open from the top with its balconies still hanging on, wings burnt, the stair tower snapped and lying over the back
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,bb,bg,mesh,shade,pick,rubble,scorch,trim}=H, L=[], SW=C.soot(C.WHITEB).concat(C.WHITEB.map(q=>C.K(q,.84)),C.WHITEB.map(q=>C.K(q,.72))), HP={cols:[...SW,...C.soot(C.BETON),[60,54,50]]};
  scorch(-18.6,18.2,-18.6,17.6); [[back,'XZ'],[west,'zX'],[east,'xZ'],[drum,'xz']].forEach(([o,s])=>K.under(o,s,0)); K.cols(SW); [back,west,east].forEach((o,i)=>C.solid(o,fy(1)-.3,[8,10,11][i],m.dark,-1)); C.solid(drum,fy(1)-.3,15,m.dark,-1.4);
  const rib=(a,b,n=8)=>[...Array(n)].map((_,i)=>[a,b,fy(i+1)+RB[0],fy(i+1)+RB[1]]), o={kind:'white',t:.6,keep:.8,y0:fy(1)-.4};
  C.brokenwall(face('x',16),-13.9,1,s=>s<-6?20.5-Math.abs(s+11)*.7:13+Math.sin(s)*1.2,{...o,holes:rib(-13.2,.6)}); C.brokenwall(face('z',16),-13.9,5.4,s=>s<-6?16-Math.abs(s+10)*.4:11.5+Math.sin(s*.8),{...o,holes:rib(-13.2,5)}); C.brokenwall(flip(face('x',-18.9)),-18.9,11,s=>11+Math.sin(s*.4)*1.6,{...o,holes:rib(-18,10,4)}); C.brokenwall(flip(face('z',-18.9)),-18.9,11,s=>s<2?11.4:19-Math.abs(s-6),{...o,holes:rib(-18,10,6)}); C.brokenwall(flip(face('x',2)),-18.9,1.8,s=>15+Math.sin(s*.7)*1.4,{...o,y0:9});
  // round far ends and the drum, band by band
  const curve=(cx,cz,r,a0,a1,n,hf)=>{ let a=fy(1)-.4; for(let f=1;f<=n;f++){ [[0,SW],[-.55,C.BLOCK]].forEach(([g,cols])=>C.roundwall(cx,cz,r+g,a0,a1,a,fy(f)+RB[0],'white',{cols,len:1.4,h:1,rough:.2,top:t=>hf(t)+1.1*Math.sin(t*9+f)})); a=fy(f)+RB[1]; } for(let t=a0+.12;t<a1;t+=.42){ const x=cx+Math.cos(t)*(r-.45),z=cz+Math.sin(t)*(r-.45),y1=hf(t)-.6; for(let y=.3;y<y1;y+=FL) bb(L,x-.2,x+.2,y,Math.min(y1,y+FL),z-.2,z+.2,shade(pick(C.BLOCK),.15)); } };
  curve(11,-13.9,5,-PI/2,0,5,t=>19-Math.abs(t+1)*1.5); curve(-13.9,11,5,PI/2,PI,4,t=>14.6); curve(DC,DC,DR,-.35,PI/2+.35,7,t=>27.5-Math.pow(Math.abs(t-1.35),1.4)*11);
  [1,2,3].forEach(f=>K.wraps(f,f+1,{cols:SW,from:f===3?11:DC-.1,to:f===2?10.4:DC-.1})); [1,2].forEach(f=>{ C.ribbon(face('x',16),EB[0],f===1?EB[1]:-6,fy(f)+.05,{d:1.25,h:1.05,slot:1,r:[1.2,.05],glass:0,cols:SW}); C.ribbon(face('z',16),...WB[0],fy(f)+.05,{d:1.2,h:1.05,slot:1,r:1.2,glass:0,cols:SW}); });
  for(let f=2;f<=6;f++){ C.paving(L,{...drum,r:DR-.8,x0:drum.x0+.8,x1:drum.x1-.8,z0:drum.z0+.8,z1:drum.z1-.8},fy(f)-.5,fy(f)-.18,{t:2.3,cols:C.soot(C.BETON),v:.2,tilt:.07,on:(u,v)=>(1-u)+v*.5>.25*f-.4&&Math.sin(u*9+f)+Math.cos(v*8+f)>-1.2}); [.2,.75,1.3,1.8].forEach(a=>{ if(f<6||a>1) bb(L,DC+Math.cos(a)*7.4-.22,DC+Math.cos(a)*7.4+.22,fy(f)-3.4,fy(f)-.4,DC+Math.sin(a)*7.4-.22,DC+Math.sin(a)*7.4+.22,shade(pick(C.BLOCK),.15)); }); }
  C.brokenroof({...RF.back,y:BE-2.2,keep:.5,drop:6}); C.brokenroof({...RF.west,r:0,x0:west.x0+3,z1:west.z1-1,x1:0,y:WE-8,keep:.45,drop:5}); C.brokenroof({...RF.east,r:0,z0:east.z0+3,x1:east.x1-1,y:EE-9.5,keep:.45,drop:6}); C.solar(-9.2,-9.4,BE-2,{n:3,k:1.35,burnt:1});
  // stair tower: stump with its ladder window, the upper half across the back block
  C.box(tower,.02,15.6,'white',{cols:SW,core:m.dark,hx:[[TS-1.35,TS+1.35,4.6,16],[TS-1.4,TS+1.4,0,3.3]]}); { const F=face('x',tower.x1); C.brokenwall(F,tower.z0,tower.z1,s=>19-Math.abs(s-2)*1.1,{kind:'white',y0:15.6,holes:[[TS-1.35,TS+1.35,0,17]]}); for(let y=5.6;y<15;y+=1.05) F.bb(L,TS-1.3,TS+1.3,y,y+.14,0,.35,shade(SW[1],.1)); [-1.35,1.05].forEach(s=>F.bb(L,TS+s,TS+s+.3,4.6,15.4,0,.5,shade(SW[0],.1))); }
  K.topple(()=>{ const L2=[]; C.box(tower,20,PH-4,'white',{cols:SW,core:m.dark,hx:[[TS-1.3,TS+1.3,21,PH-6]]}); for(let y=21.6;y<PH-6;y+=1.05) face('x',tower.x1).bb(L2,TS-1.3,TS+1.3,y,y+.14,0,.4,shade(SW[1],.1)); mesh(L2); },[-7.6,BE+1.6,-6],[0,.5,PI/2-.16],[14,28,TS]);
  mesh(L); trim(face('x',16),-12.6,-7,16.4,.3); rubble(-18,1.4,-18,1.4,5.4,170,{ember:.08,...HP}); rubble(3,15,-17,0,7,120,{ember:.08,...HP}); rubble(-17,3,3.4,15,6,130,{ember:.08,...HP}); rubble(DC-7,DC+7,DC-7,DC+7,6,130,{ember:.1,...HP});
},

// low heap of white render: the round foot of the corner with its columns, a length of the ladder window lying on top
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,face,bb,mesh,shade,rubble,scorch}=H, SW=C.soot(C.WHITEB), HP={cols:[...SW,...C.WHITEB.map(q=>C.K(q,.88)),...C.soot(C.BETON),[60,54,50]]}, o={kind:'white',t:.6,keep:.8};
  scorch(-18.6,18.2,-18.6,17.6); [back,west,east,drum].forEach(q=>C.solid(q,0,.4,m.dark,.1)); C.brokenwall(face('x',16),-13.9,1,s=>1.6+Math.sin(s*.8)*.8,o); C.brokenwall(face('z',16),-13.9,3,s=>2+Math.sin(s*.7)*.8,o); C.brokenwall(flip(face('x',-18.9)),-18.9,11,s=>2.4+Math.sin(s*.5),o); C.brokenwall(flip(face('z',-18.9)),-18.9,11,s=>3+Math.sin(s*.4),o);
  [[0,SW],[-.55,C.BLOCK]].forEach(([g,cols])=>{ C.roundwall(DC,DC,DR+g,-.3,PI/2+.3,.05,5.4,'white',{cols,len:1.4,h:.8,top:t=>2.6+2.2*Math.abs(Math.sin(t*2.4+.5))}); C.roundwall(11,-13.9,5+g,-PI/2,0,.05,3,'white',{cols,h:.8,top:t=>1.4+1.2*Math.abs(Math.sin(t*3))}); C.roundwall(-13.9,11,5+g,PI/2,PI,.05,3,'white',{cols,h:.8,top:t=>1.6+1.2*Math.abs(Math.sin(t*3))}); });
  rubble(-18.4,2,-18.4,2,4.6,230,HP); rubble(1,15.6,-18,1,4.4,150,HP); rubble(-18,4,1,15.6,4.2,170,HP); rubble(0,16.2,0,16.2,5.6,190,HP);
  K.topple(()=>{ const L=[]; for(let y=0;y<8;y+=1.05) bb(L,-.2,.2,y,y+.16,-1.3,1.3,shade(SW[1],.1)); [-1.5,1.3].forEach(z=>{ for(let y=0;y<8;y+=1.35) bb(L,-.3,.3,y,y+1.3,z,z+.3,shade(SW[0],.1)); }); bb(L,-.3,-.2,0,8.4,-1.3,1.3,[30,32,34]); mesh(L); },[5.2,4.9,2.2],[0,.6,PI/2-.14],[0,4,0]);
}});
}
