// Jerusalem courtyard flats (il-flats-mission), 4 × 4 tiles: the Israeli counterpart of the Mission Court Apartments on the same plan.
// Kept: three-storey wings at the back and on the west side, a two-storey wing to the sun, a one-storey arcade closing the front, arched galleries round the
// court, the taller entrance bay on the sunlit wing, the square tower with an open top floor and a red pyramid roof behind it.
// Israeli: rough golden Jerusalem stone with smooth bands and round arches, flat roofs behind stone parapets with rows of solar water heaters, red tiles only on
// the back wing and the tower, an arched gallery that splits the court into two small courtyards with a cistern and cypresses, green shutters, iron balconies.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI, FL=3.65, P0=.45, fy=k=>P0+k*FL, BE=fy(3), EE=fy(2), D=1.9;              // storey, ground floor, eaves, depth of the galleries
const X0=-19.6, X1=19.4, Z0=-19.4, Z1=19.4, WX=-8, EX=9.6, ZB=-8.2;                      // outer walls, court faces of the wings
const back={x0:X0,x1:X1,z0:Z0,z1:ZB}, west={x0:X0,x1:WX,z0:ZB,z1:Z1}, east={x0:EX,x1:X1,z0:ZB,z1:Z1}, front={x0:WX,x1:EX,z0:15.4,z1:Z1}, cross={x0:WX,x1:EX,z0:2.2,z1:5}, AH=4.75;
const tw={x0:12.6,x1:19.9,z0:-15.6,z1:-8.3}, TS=18.6, TB=23.4, bay={x0:X1-1,x1:20.9,z0:1.0,z1:8.4}, BH=EE+3.5;     // tower: loggia floor, eave; entrance bay
const JB=[[222,186,124],[212,176,112],[231,197,138],[200,164,102]], CHAR=[[52,44,38],[64,52,42],[40,35,32]], IRON=[44,50,50], RG=[[246,230,194],[236,218,178]];
const RF={ back:{kind:'hip',mat:'tile',...back,y:BE,h:3.5,over:.55,ax:'x'}, west:{kind:'flat',...west,y:BE,over:.12,p:.85,ax:'z',cols:null}, east:{kind:'flat',...east,y:EE,over:.12,p:.8,ax:'z'}, front:{kind:'flat',...front,y:AH,over:.12,p:.6,bh:.28,ax:'x',t:1.8}, cross:{kind:'flat',...cross,y:AH-.3,over:.12,p:.55,band:0,ax:'x',t:1.4}, bay:{kind:'flat',...bay,y:BH,over:.22,p:.7,bh:.3,t:1.6}, tower:{kind:'hip',mat:'tile',...tw,y:TB,h:3.4,over:.55} };

const kit=H=>{ const C=IL(H), {flip}=C, {m,bb,bg,mesh,shade,pick,face,glaze,at,cy,R}=H; ['west','east','front','cross','bay'].forEach(k=>Object.assign(RF[k],{cols:C.JERP,cap:RG[0]}));
  const F=(ax,p,far)=>far?flip(face(ax,p)):face(ax,p), G=(S,k)=>S.flatMap(s=>k.map(q=>[s,q])), aw=1.45, ah=2.35, ww=1.3, wh=2.0;
  // walls: plane, ends, foot, top, A arched windows [s,floor], N square ones with shutters, ex other holes
  const E3=[-17,-13.8,-10.6], E2=[11.9,14.5,17.1], W=[
    {f:F('x',X1),a:ZB,b:bay.z0,c:0,d:EE,A:G([-5.9,-1.9],[0]),N:G([-5.9,-1.9],[1])}, {f:F('x',X1),a:bay.z1,b:Z1,c:0,d:EE,A:G([10.6,13.9,17.2],[0]),N:G([10.6,13.9,17.2],[1])},
    {f:F('z',Z1),a:X0,b:WX,c:0,d:BE,A:G(E3,[0,1]),N:G(E3,[2])}, {f:F('z',Z1),a:EX,b:X1,c:0,d:EE,A:G(E2,[0]),N:G(E2,[1])},
    {f:F('x',WX),a:ZB,b:Z1,c:fy(2),d:BE,A:[],N:G([-6,-2.8,.4,3.6,6.8,10,13.2,16.4],[2])}, {f:F('z',ZB),a:WX,b:EX,c:0,d:BE,A:G([-5.6,-1.6,2.4,6.6],[0]),N:G([-5.6,-1.6,2.4,6.6],[1,2])}, {f:F('z',ZB),a:EX,b:tw.x0,c:EE,d:BE,A:[],N:[]},
    {f:F('x',X1),a:Z0,b:tw.z0,c:0,d:BE,A:[[-17.5,0]],N:[[-17.5,1],[-17.5,2]]}, {f:F('x',X0,1),a:Z0,b:Z1,c:0,d:BE,N:G(C.spread(Z0,Z1,9),[0,1,2]),A:[],far:1}, {f:F('z',Z0,1),a:X0,b:X1,c:0,d:BE,N:G(C.spread(X0,X1,9),[0,1,2]),A:[],far:1}, {f:F('x',EX,1),a:ZB,b:front.z0,c:0,d:EE,N:G([-5.4,-1.2,8,12],[0,1]),A:[],far:1}];
  W.forEach(w=>{ w.PA=w.A.map(([s,k])=>[s,fy(k)+.75]); w.PN=w.N.map(([s,k])=>[s,fy(k)+1.95]); w.hs=[...C.archholes(w.PA,aw,ah),...C.holes(w.PN,ww,wh)]; });
  const stone=(w,o={},y1)=>{ const t=y1??w.d; if(w.c<.1){ C.wall(w.f,w.a,w.b,.02,Math.min(t,P0+.55),'base',{cols:JB,k:.85,holes:w.hs}); if(t>P0+.6) C.wall(w.f,w.a,w.b,P0+.55,t,'stone',{k:.95,holes:w.hs,...o}); } else C.wall(w.f,w.a,w.b,w.c-.05,t,'stone',{k:.95,holes:w.hs,...o}); };
  const open=(w,{glass=1,cols,ring=RG,top=99}={})=>{ const a=w.PA.filter(p=>p[1]+ah<top); if(a.length) C.archwins(w.f,a,aw,ah,{glass,ring,rw:.36,rd:.34,...(cols?{cols}:{}),q:C.WHT}); if(glass) C.windows(w.f,w.PN,ww,wh,{style:w.far?'plain':'stone',k:.75,ny:2,...(w.far?{}:{shut:C.GREENSH})}); };
  const bands=(w,q=RG[0],top=99)=>{ for(let k=1;k<3;k++) if(fy(k)>w.c+.2&&fy(k)<Math.min(w.d,top)-.5) C.stringcourse(w.f,w.a,w.b,fy(k)+.05,{h:.3,d:.3,q}); };
  // galleries round the court: two storeys on the west wing, one in front, one across the court
  const gal=(o={})=>{ const c=o.cols?{cols:o.cols,ring:o.ring}:{ring:RG}, k={back:'dark',pier:.85,...c}, up=o.up??1; const fw=face('x',WX-D); C.arcade(fw,ZB,15.4,6,P0-.1,FL+.05,{d:D,ah:3.05,...k}); if(up) C.arcade(fw,ZB,15.4,6,fy(1),FL-.1,{d:D,ah:2.9,...k,pier:.8}); if(o.front!==0) C.arcade(face('z',Z1-D),WX,EX,4,.12,AH-.1,{d:D,ah:3.7,...k,pier:1.1}); if(o.cross!==0) C.arcade(face('z',cross.z1-1.2),WX,EX,5,.12,AH-.45,{d:1.2,ah:3.4,...k,pier:.8}); };
  const rail=(f,a,b,y)=>C.ironrail(f,a,b,y,{h:1,step:.3,q:IRON});
  const cores=(mt=m.black,h3=BE,h2=EE)=>{ const s=(o,y)=>C.solid(o,0,y-.05,mt,-.03); s(back,h3); C.solid({...west,x1:WX-D},0,Math.min(h3,fy(2))-.05,mt,-.03); if(h3>fy(2)+.5) C.solid(west,fy(2)-.3,h3-.05,mt,-.03); C.solid({x0:WX-D-.1,x1:WX,z0:15.4,z1:Z1},0,Math.min(h3,fy(2))-.05,mt,-.03); s(east,h2); C.solid({...front,z1:Z1-D},0,Math.min(h2,AH)-.05,mt,-.02); C.solid({...cross,z1:cross.z1-1.2},0,Math.min(h2,AH-.3)-.05,mt,-.02); };
  const westfill=(o={})=>C.wall(face('x',WX),15.4,Z1,.02,fy(2),'stone',{k:.95,...o});
  // entrance bay: tall arched gate, balcony door above it
  const entry=({glass=1,cols,ring=RG,h=BH}={})=>{ const f=face('x',bay.x1),c=(bay.z0+bay.z1)/2,P=[[c,.3]],Q1=[[c,fy(1)+2.1]],q={k:.95,...(cols?{cols}:{})}, hs=[...C.archholes(P,3.0,5.0),...(h>9?C.archholes(Q1,1.8,3.2):[])]; C.box(bay,.02,h,'stone',{...q,hx:hs,core:m.black}); C.archwins(f,P,3.0,5.0,{glass:0,ring,rw:.62,rd:.5,sill:0,...(cols?{cols}:{})}); const L=[]; if(glass) for(let i=0;i<8;i++) f.bb(L,c-1.44+i*.36+.01,c-1.44+(i+1)*.36-.01,.32,3.6,.08,.2,shade(C.GREENSH,.12)); f.bb(L,c-1.5,c+1.5,3.6,3.78,.08,.26,RG[1]); mesh(L); if(h>9) C.archwins(f,Q1,1.8,3.2,{glass,ring,rw:.42,rd:.4,...(cols?{cols}:{})}); H.stairs(f,c-2.1,c+2.1,0,2,.15,.32,RG[1]); };
  // tower: stone shaft, open top floor with two arches a side round a dark core
  const tower=({y1=TB,glass=1,cols,ring=RG}={})=>{ const c=(tw.z0+tw.z1)/2,x=(tw.x0+tw.x1)/2,q={k:.95,...(cols?{cols}:{})},S=[[face('x',tw.x1),c,tw.z0,tw.z1],[face('z',tw.z1),x,tw.x0,tw.x1],[flip(face('x',tw.x0)),c,tw.z0,tw.z1],[flip(face('z',tw.z0)),x,tw.x0,tw.x1]], P=s=>[[s,fy(1)+.75],[s,fy(2)+.75],[s,BE+1.9]].filter(p=>p[1]+ah<y1&&p[1]+ah<TS), t=Math.min(y1,TS);
    C.box(tw,.02,t,'stone',{...q,core:m.black,hx:C.archholes(P(c),aw,ah),hz:C.archholes(P(x).slice(2),aw,ah)}); if(P(c).length) C.archwins(S[0][0],P(c),aw,ah,{glass,ring,rw:.36,rd:.34,...(cols?{cols}:{})}); if(P(x).length>2) C.archwins(S[1][0],P(x).slice(2),aw,ah,{glass,ring,rw:.36,rd:.34,...(cols?{cols}:{})}); [fy(1),EE,BE+.4].filter(y=>y<t-.5).forEach(y=>C.ring(tw,y,{h:.3,d:.3,q:ring[0]}));
    if(y1<TS+1) return; C.solid(tw,TS-.1,TS+.25,m.slab,.05); C.ring(tw,TS+.1,{h:.5,d:.42,q:ring[0]}); const g=1.0; C.solid({x0:tw.x0+1.8,x1:tw.x1-1.8,z0:tw.z0+1.8,z1:tw.z1-1.8},TS,TB-.1,m.black); S.forEach(([f,,a,b])=>C.arcade(C.off(f,-g),a+.05,b-.05,2,TS+.2,TB-TS-.25,{d:g-.02,pier:.75,ah:3.4,back:'none',ring,...(cols?{cols}:{})})); [S[0],S[1]].forEach(([f,,a,b])=>rail(C.off(f,-.3),a+.7,b-.7,TS+.25)); C.solid(tw,TB-.35,TB-.02,m.slab,-.05); };
  const paving=(cols=C.JERP.map(q=>C.K(q,.9)))=>{ const L=[]; [[WX,EX,ZB,cross.z0],[WX,EX,cross.z1,front.z0]].forEach(([x0,x1,z0,z1])=>C.paving(L,{x0,x1,z0,z1},0,.12,{t:1.5,cols,v:.16})); mesh(L); };
  const topple=(fn,p,r,c)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).filter(o=>o.geometry&&!o.geometry.attributes.position.count).forEach(o=>H.root.remove(o)); const k=H.root.children.slice(n),g=H.group(...p),g2=H.group(-c[0],-c[1],-c[2],g); k.forEach(o=>g2.add(o)); g.rotation.set(...r); };
  const cistern=(x,z,cols=RG)=>{ const L=[]; for(let i=0;i<10;i++){ const a=(i+.5)/10*2*PI; L.push([at(H.GEO(1.12,.85,.4),x+Math.cos(a)*1.6,.45,z+Math.sin(a)*1.6,0,PI/2-a,0),shade(pick(cols),.12)]); } mesh(L); H.add(cy(1.45,1.45,.1,18),m.pane,x,.66,z); };
  return {C,flip,W,stone,open,bands,gal,rail,cores,westfill,entry,tower,paving,topple,cistern}; };

registerBuilding({ id:'il-flats-mission', name:'Jerusalem Courtyard Flats', role:'Golden stone flats round two arcaded courts · 4 × 4 tiles', dist:112, ty:10, seed:107,

build(H){
  const K=kit(H), {C,W}=K, {m,face,bb,mesh,shade,bush,tufts}=H, L=[], G=[];
  K.paving(); K.cores(); W.forEach(w=>{ K.stone(w); K.open(w); if(!w.far) K.bands(w); }); K.westfill(); K.gal(); K.entry(); K.tower();
  // ---------- roofs ----------
  C.seamroof(RF.back); [[-13,-15.4],[2,-15.4]].forEach(([x,z])=>C.chimney(x,z,BE+1.4,BE+4.6,{w:1.3,d:1.1}));
  { const y=C.seamroof(RF.west).top; [-3.2,8.2].forEach(z=>C.solar(-11.6,z,y,{n:3,k:1.45})); C.solar(-15.8,-3.2,y,{n:3,k:1.45}); C.solar(-15.8,8.2,y,{n:3,k:1.45}); C.coolers(-13.6,16.6,y,{n:3,ax:'x',k:1.2}); C.aerials(-17.8,3,y,{n:2,h:3.6}); }
  { const y=C.seamroof(RF.east).top; C.solar(14.6,-4.2,y,{n:3,k:1.45}); C.solar(14.8,12.6,y,{n:3,k:1.45}); C.coolers(11.6,17,y,{n:2,ax:'x',k:1.2}); C.pergola(11.4,16.6,2.2,7.4,y,2.5,{ax:'x',vine:2,q:[226,206,170]}); }
  { const y=C.seamroof(RF.front).top; for(let i=0;i<4;i++){ const x=-5.8+i*4.4; bb(L,x-1.5,x+1.5,y,y+.55,17.6,18.5,shade(RG[1],.06)); for(let k=0;k<5;k++) bush(G,x-1.2+k*.6,y+.6,18.05,.3,.4,.4,2); } C.seamroof(RF.cross); C.seamroof(RF.bay); }
  C.seamroof(RF.tower);
  // ---------- iron balconies, cistern, cypresses, bougainvillea ----------
  [[face('z',ZB),-7.2,-.2,fy(1)+.1],[face('z',ZB),1.0,8.2,fy(2)+.1],[face('x',bay.x1),2.8,6.6,fy(1)+1.9],[face('x',X1),12.2,18.8,fy(1)+.12],[face('z',Z1),-18.6,-9,fy(2)+.12]].forEach(([f,a,b,y])=>C.balcon(f,a,b,y,{d:1.0,h:1}));
  K.cistern(1.2,10.4); C.cypress(-5.2,8,7.4,{r:.95}); C.cypress(6.6,-2.6,8.4,{r:1.0}); C.bougain(face('x',X1),-4.7,-3.1,0,6.6,{d:.5}); C.planter(-4.6,-3.2,{kind:'box',w:1.5,h:.7,round:1,y:.1});
  mesh(G,m.leaf); mesh(L); tufts([[X1+.6,18.6],[-19,20.2],[21.2,-1.2],[2,20.2]]);
},

// 1: stone footings of every wing, the first courses, starter bars, dressed stone and arch forms in the courts
build1(H){
  const K=kit(H), {C,W}=K, {m,bb,mesh,shade,pick,siteboard}=H, L=[]; [back,west,east,front,cross,tw,bay].forEach(o=>{ C.solid(o,0,.4,m.slab,-.02); C.paving(L,o,.4,.5,{t:2.4,cols:C.BETON}); }); W.filter(w=>w.c<.1).forEach((w,i)=>{ const h=[1.6,1.2,2.2,1.4,0,1.8,0,2.8,2.4,2.0,1][i]||1.5; w.f.bx(w.a+.1,w.b-.1,.1,h-.1,-.6,-.02,m.slab); C.wall(w.f,w.a,w.b,.02,h,'base',{cols:JB,k:.85}); }); C.box(tw,.02,3.8,'base',{cols:JB,k:.85,core:m.slab});
  [[WX-D+.4,6],[WX-.5,6]].forEach(([x])=>{ for(let i=0;i<7;i++){ const z=ZB+.5+i*3.8; bb(L,x-.3,x+.3,.4,i<4?2.6:1.1,z-.3,z+.3,shade(pick(C.JER),.12)); } }); for(let k=0;k<3;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-1+i*1.4,.3+i*1.4,k*.6,k*.6+.56,-5+j*1.4,-3.7+j*1.4,shade(pick(C.JER),.14)); for(let k=0;k<3;k++) for(let i=0;i<7;i++) bb(L,-4+i*.28,-3.88+i*.28,.1+k*.2,.24+k*.2,6.4,13,shade(C.REBAR,.3)); bb(L,-4.2,-1.8,0,.12,6.6,6.9,[150,116,74]);
  mesh(L); siteboard(19.8,-2.6,0);
},
// 2: concrete frames of the wings, golden stone up to the first floor, arches of the galleries on their timber forms, rafters on the back wing, tower half up
build2(H){
  const K=kit(H), {C,W}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,face}=H, inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}), L=[]; K.cores(m.slab,fy(1)+.1,fy(1)+.1); W.filter(w=>w.c<.1).forEach(w=>{ K.stone(w,{},fy(1)); K.open(w,{glass:0,top:fy(1)}); });
  C.cframe(inn({...back,x1:tw.x0}),[fy(2),BE],{y0:fy(1),nx:7,nz:2,w:.45,props:0}); C.cframe(inn(west),[fy(2),BE],{y0:fy(1),nx:2,nz:6,w:.45}); C.cframe(inn(east),[EE],{y0:fy(1),nx:2,nz:6,w:.45}); C.roofframe({...RF.back,x1:tw.x0-.6,part:.2}); K.gal({up:0,front:1,cross:0}); K.westfill({top:s=>fy(1)}); K.tower({y1:12.6,glass:0}); K.entry({glass:0,h:6.4});
  for(let i=0;i<5;i++) for(let k=0;k<3;k++) bb(L,-6.6+i*3.4,-6.3+i*3.4,0,3.1,17.4+k*.5,17.6+k*.5,shade(pick(C.WOOD),.2)); mesh(L); { const D=[]; C.paving(D,tw,12.5,12.75,{t:2.2,cols:C.BETON}); C.paving(D,bay,6.3,6.55,{t:2,cols:C.BETON}); mesh(D); } scaffold(face('x',tw.x1),tw.z0,tw.z1,14,.3); scaffold(face('z',Z1),X0+.4,WX-.4,fy(2)+1,.3); siteboard(19.8,-2.6,0);
},
// 3: stone up to the parapets, windows open, half the tiles on, flat roofs being cast, tower with its open floor but no roof yet
build3(H){
  const K=kit(H), {C,W}=K, {m,siteboard,scaffold,face}=H; K.paving(); K.cores(); W.forEach(w=>{ K.stone(w); K.open(w,{glass:0}); if(!w.far) K.bands(w); }); K.westfill(); K.gal(); K.entry({glass:0}); K.tower({glass:0});
  C.seamroof({...RF.back,x1:-2,band:0}); C.roofframe({...RF.back,x0:-2.6,part:0}); C.roofframe({...RF.west,part:.55,prop:.4}); C.roofframe({...RF.east,part:.4,prop:.4}); C.roofframe({...RF.front,part:.6,prop:.4}); C.roofframe({...RF.cross,part:.99,prop:.3}); C.roofframe({...RF.bay,part:.5,prop:.3}); C.roofframe({...RF.tower,part:0}); scaffold(face('x',X1),9,Z1-.2,EE-1,.3); siteboard(19.9,-2.6,0);
},

// hit: golden walls sooty and ragged, arches still standing round the courts, tile roof burnt through, the tower's top thrown down over the sunlit wing
destroyed1(H){
  const K=kit(H), {C,W,flip}=K, {m,bb,bg,mesh,shade,pick,face,rubble,scorch,trim,J}=H, L=[], JS=C.soot(C.JER).concat(C.JER.map(q=>C.K(q,.74))), RS=[[160,144,114],[138,122,94]], HP={cols:[...JS,...C.soot(C.BETON),[60,54,46]]};
  scorch(X0,20.4,Z0,Z1); K.paving([[150,136,110],[134,120,96],[164,150,122]]); C.solid({...back,x1:tw.x0},0,3,m.dark,-.8); C.solid({...west,x1:WX-D},0,3.4,m.dark,-.6); C.solid(east,0,2.4,m.dark,-.8);
  const hf=[s=>5.4+Math.sin(s*1.3)*.9,s=>6.6-Math.abs(s-15)*.3,s=>10-Math.abs(s+15)*.35,s=>6.4+Math.sin(s)*.6,s=>s>4?10.2+Math.sin(s):s<-3?9.4:8.2,s=>9-Math.abs(s+3)*.35,s=>9,s=>9.6,s=>9.8+Math.sin(s*.5)*.9,s=>10+Math.sin(s*.4)*.9,s=>5.4]; W.forEach((w,i)=>{ C.brokenwall(w.f,w.a,w.b,hf[i],{kind:'stone',cols:JS,y0:w.c,t:.6,rough:.9,holes:w.hs}); const pa=w.PA.filter(p=>p[1]+ah0<hf[i](p[0])); if(!w.far&&pa.length) C.archwins(w.f,pa,1.45,2.35,{glass:0,ring:RS,cols:JS,rw:.36,rd:.34}); });
  C.solid({x0:WX-D,x1:WX,z0:ZB,z1:Z1},fy(2)-.4,fy(2)-.05,m.slab); C.wall(face('x',WX),15.4,Z1,.02,fy(2),'stone',{k:.95,cols:JS}); C.solid({x0:WX-D,x1:WX-.05,z0:15.4,z1:Z1-.05},0,fy(2)-.1,m.dark); K.gal({cols:JS,ring:RS,cross:0}); C.brokenwall(face('z',cross.z1-.4),WX,EX,s=>s<0?4:1.6,{kind:'stone',cols:JS,t:.8});
  [1,2].forEach(k=>{ C.paving(L,{x0:X0+.4,x1:tw.x0,z0:Z0+.4,z1:ZB-.3},fy(k)-.45,fy(k)-.15,{t:2,cols:C.soot(C.DECK),v:.2,tilt:.07,on:(u,v)=>Math.sin(u*11+k*2)+Math.cos(v*6+k)>-.2+k*.3}); C.paving(L,{x0:X0+.4,x1:WX-.3,z0:ZB,z1:Z1-.4},fy(k)-.45,fy(k)-.15,{t:2,cols:C.soot(C.DECK),v:.2,tilt:.07,on:(u,v)=>Math.sin(v*12+k*2)+Math.cos(u*6+k)>-.5}); });
  C.brokenroof({...RF.back,x1:tw.x0-.4,y:BE-1.6,keep:.42,drop:6}); C.brokenroof({...RF.west,y:BE-1.7,keep:.5,drop:5}); C.brokenroof({...RF.east,z0:9,y:EE-1.4,keep:.5,drop:4}); C.solar(-12,9,BE-1.6,{n:2,k:1.45,burnt:1}); C.solid({...front,z1:Z1-D},0,AH-.4,m.dark,-.3); C.paving(L,front,AH-.35,AH-.05,{t:1.8,cols:C.soot(C.DECK),v:.2,tilt:.05,on:(u,v)=>Math.sin(u*9)>-.75});
  // tower stump, its open top floor and tiled cap across the sunlit wing
  K.tower({y1:12.4,glass:0,cols:JS,ring:RS}); [[face('x',tw.x1),tw.z0,tw.z1],[face('z',tw.z1),tw.x0,tw.x1],[flip(face('x',tw.x0)),tw.z0,tw.z1],[flip(face('z',tw.z0)),tw.x0,tw.x1]].forEach(([f,a,b],i)=>C.brokenwall(f,a,b,s=>13.6+Math.sin(s*1.2+i)*1.6,{kind:'stone',cols:JS,y0:12.4,t:.6}));
  K.topple(()=>{ [[face('x',3),-3,3],[face('z',3),-3,3],[flip(face('x',-3)),-3,3],[flip(face('z',-3)),-3,3]].forEach(([f,a,b])=>C.arcade(C.off(f,-.8),a,b,2,0,3.6,{d:.8,pier:.65,ah:2.9,back:'none',cols:JS,ring:RS})); C.solid({x0:-1.6,x1:1.6,z0:-1.6,z1:1.6},0,3.4,m.dark); C.brokenroof({kind:'hip',mat:'tile',x0:-3,x1:3,z0:-3,z1:3,y:3.6,h:2.8,over:.5,keep:.75,drop:.6}); },[14.2,5.2,.6],[.95,.35,.2],[0,1.6,0]);
  K.entry({glass:0,cols:JS,ring:RS,h:7.2}); C.paving(L,bay,7.05,7.3,{t:1.5,cols:C.soot(C.DECK),v:.2,tilt:.06}); mesh(L); trim(W[2].f,X0+.6,X0+4.4,8.6,.3); C.tilefall(X0+2,8,Z0+1,ZB+3,50,'tile',.5); K.cistern(1.2,10.4,RS); rubble(X0+.5,tw.x0,Z0+.5,ZB-.4,7,150,{ember:.09,...HP}); rubble(X0+.5,WX-D,ZB,Z1-.5,6.4,110,{ember:.08,...HP}); rubble(EX+.4,X1-.4,ZB,Z1-.4,4.6,110,{ember:.08,...HP}); rubble(WX+.5,EX-.5,ZB,cross.z1+1,1.2,40,HP);
},

// low heaps of golden stone round the two courts, a row of gallery arches, the gate and the cistern still there
destroyed2(H){
  const K=kit(H), {C,W}=K, {m,mesh,face,rubble,scorch}=H, JS=C.soot(C.JER).concat(C.JER.map(q=>C.K(q,.8))), RS=[[168,150,118],[146,130,100]], HP={cols:[...JS,...C.JER.map(q=>C.K(q,.85)),[60,54,46]]};
  scorch(X0,20.4,Z0,Z1); K.paving([[150,136,110],[134,120,96],[164,150,122]]); W.filter(w=>w.c<.1).forEach((w,i)=>C.brokenwall(w.f,w.a,w.b,s=>(w.far?2.6:1.6)+Math.sin(s*.9+i)*.7,{kind:'stone',cols:JS,t:.6,rough:.7})); C.solid({x0:WX-D-.4,x1:WX-D,z0:ZB+.4,z1:4},0,3.7,m.dark); C.arcade(face('x',WX-D),ZB,3.4,3,P0-.1,3.7,{d:D,ah:3.05,back:'dark',pier:.85,cols:JS,ring:RS}); K.entry({glass:0,cols:JS,ring:RS,h:5.9}); K.tower({y1:3.4,glass:0,cols:JS,ring:RS}); { const L=[]; C.paving(L,bay,5.75,6,{t:1.5,cols:C.soot(C.DECK),v:.2,tilt:.07}); C.paving(L,tw,3.25,3.5,{t:1.7,cols:C.soot(C.DECK),v:.2,tilt:.07}); mesh(L); rubble(tw.x0+.2,tw.x1-.2,tw.z0+.2,tw.z1-.2,4.8,50,HP); } K.cistern(1.2,10.4,RS);
  rubble(X0+.3,tw.x0,Z0+.3,ZB-.2,4.6,210,HP); rubble(X0+.3,WX-D,ZB,Z1-.3,4.2,190,HP); rubble(EX,X1-.3,ZB,Z1-.3,3.6,170,HP); rubble(WX,EX,front.z0-.4,Z1-.2,2,60,HP); C.tilefall(X0+1,10,Z0+1,ZB,60,'tile',2.0); C.tilefall(12,18,-7,2,18,'tile',1.6);
}});
const ah0=2.35;
}
