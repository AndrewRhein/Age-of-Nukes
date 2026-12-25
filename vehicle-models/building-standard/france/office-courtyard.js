// French courtyard block (fr-office-courtyard), 3 × 3 tiles: the same plan as `office-courtyard`. Kept: the square ring of offices stepping down
// toward the sun, the glass dome over the court, the gateway through the low sunlit wing and the tall tower in the far sunlit corner.
// French: a town mansion of brick and stone from the time of Louis XIII. Warm brick between toothed cream stone strips over a channelled stone ground
// storey, steep blue-grey slate roofs with dormers on every wing, a carriage gateway with green doors, coupled columns and a pediment, and a
// corner pavilion under a very tall slate roof with zinc finials.
{
// ---------- shared by every state (metres) ----------
const O=16.5, I=7.2, G=5, FL=4, top=n=>G+(n-1)*FL;            // ring outer and court half size, ground storey, storey; top(n) = roof of n storeys
const NW=6, NN=6, NS=4, NE=3, NT=9;                              // storeys: back (-x), far side (-z), shaded street (+z), sunlit street (+x), corner tower
const W=[-O,-I,-O,O], N=[-I,I,-O,-I], S=[-I,I,I,O], E=[I,O,-I,O], T=[I,O,-O,-I];   // [x0,x1,z0,z1]
const CR=top(NE)+.4, DR=6.6;                                    // court glass roof level, dome radius
const TL=top(NT);                                               // tower roof, lantern height
const GW=[-3.4,3.4];                                            // gateway through the sunlit wing (z range)
const STN=[[214,202,174],[206,193,164],[222,211,186],[198,186,158]], TERRA=[[212,134,94],[200,121,83],[222,147,106],[187,109,74]];   // limestone, brick
const REDG=[[204,191,162],[196,182,152],[213,201,174],[187,173,143]], MET=[[176,184,188],[166,174,178],[186,194,197]]; // base stone, zinc-grey ribs
const TR=[230,219,194], RH=4.1, RL=2.9, rh=y=>y===top(NE)?RL:RH, GX=O+.55, GZ=5.7, GA=3.1, AH=8.9, AT=top(NE)+3.3;           // trim; slate height, on the low wing; gateway: front, half width, arch half width and height, attic top
const LT=[255,226,160], DK=[40,44,48], PALE=[224,222,216];
const SOOT=[[62,60,58],[50,48,46],[74,70,66],[42,40,38]], SOOTT=[[150,142,128],[122,114,104],[94,88,82],[134,92,72]], PRIM=[[168,84,52],[154,74,46],[180,94,60]], CONC=[[178,176,170],[168,166,160],[188,186,180]];
let flip=null; const RC=H=>{ const C=FR(H); flip=C.flip; return C; };   // C = shared French parts; flip = the wall facing the other way

function kit(H){
  const C=RC(H);
  const {m,face,bb,bx,mesh,shade,pick,trim}=H, L=[],Q=[];
  const bays=(s0,s1,w=3.7)=>{ const n=Math.max(1,Math.round((s1-s0)/w)); return (s1-s0)/n<2.5?[]:C.spread(s0,s1,n); };
  // one storey of stone front: windows with pale surrounds, flat piers between them that line up from floor to floor. bare = brick, no glass yet
  const rods=(F,s0,s1,y0,y1,{bare=0,warm=.09}={})=>{ const X=bays(s0,s1),P=X.map(s=>[s,y0+2.0]),w=1.5,h=2.4; if(bare){ P.forEach(([s,y])=>F.bx(s-w/2,s+w/2,y-h/2,y+h/2,0,.05,m.black)); C.wall(F,s0,s1,y0,y1,'nbrick',{holes:C.holes(P,w,h)}); return; }
    if(P.length) C.fenetres(F,P,w,h,{style:'stone',warm,q:TR,ny:4,k:.72}); C.wall(F,s0,s1,y0,y1,'nbrick',{len:1.2,h:.5,holes:C.holes(P,w,h)});
    if(X.length>1){ const e=X[1]-X[0]; [s0+.42,...X.slice(1).map(s=>s-e/2),s1-.42].forEach((s,i,A)=>{ if(i&&i<A.length-1&&!(A.length>8&&i===A.length>>1)) return; for(let k=0;k<5;k++){ const w2=k%2?.62:.4; F.bb(L,Math.max(s0,s-w2),Math.min(s1,s+w2),y0+(y1-y0)*k/5+.03,y0+(y1-y0)*(k+1)/5-.03,0,.34,shade(pick(STN).map(v=>v*1.07),.06)); } }); }
    F.bb(L,s0,s1,y1-.24,y1,0,.36,shade(TR,.05)); };
  // court wall storey: light render, wide windows
  const court=(F,s0,s1,y0,y1)=>{ const P=C.spread(s0,s1,Math.max(1,Math.round((s1-s0)/2.9))).map(s=>[s,(y0+y1)/2]),w=1.9,h=2.3; C.fenetres(F,P,w,h,{style:'plain',warm:.16,q:TR,k:.8}); C.wall(F,s0,s1,y0,y1,'lime',{cols:[[224,214,190],[216,205,180],[231,221,199]],tw:1.6,th:1.3,holes:C.holes(P,w,h)}); F.bb(L,s0,s1,y1-.14,y1,0,.24,shade(TR,.05)); };
  // ground storey: channelled limestone, tall windows, pale band on top, a stone portal at the door
  const ground=(F,s0,s1,{door=null}={})=>{ const P=bays(s0,s1).filter(s=>door===null||Math.abs(s-door)>2.9).map(s=>[s,2.7]),w=1.9,h=2.7,hs=C.holes(P,w,h); if(door!==null) hs.push([door-1.6,door+1.6,0,4.4]);
    if(P.length) C.fenetres(F,P,w,h,{style:'seg',warm:.24,q:TR,ny:3}); C.wall(F,s0,s1,.02,G-.35,'refend',{holes:hs}); for(let s=s0-.05;s<s1;s+=1.9) F.bb(L,s+.01,Math.min(s1+.05,s+1.9)-.01,G-.36,G,0,.55,shade(TR,.05)); F.bb(L,s0,s1,0,.4,0,.46,shade(REDG[3],.05)); if(door!==null) { C.doors(F,door,2.0,3.1,{y0:.3,q:C.PINE,fr:TR}); F.bx(door-1.5,door+1.5,0,.3,0,1.1,m.slab); C.marquise(F,door-1.9,door+1.9,3.9,{d:1.5}); } };
  // steep slate band round a flat deck, dormers on the outside; a wing's roof runs on into its taller neighbour or a hand under its equal, so no gap shows
  const RFo=(x0,x1,z0,z1,y)=>({x0,x1,z0,z1,y,h:rh(y),run:rh(y)*.36,over:.42,kind:'skirt',mat:'slate',snow:0,band:0,s:.8});
  const roofTop=(x0,x1,z0,z1,y)=>{ bx(x0,x1,y-.2,y,z0,z1,m.black); const n=x0===-I&&z1===-I,s=x0===-I&&z0===I,e=x0===I&&z0===-I,q=RFo(x0-(n?5:s?3:0),x1+(n?3:0),z0-(e?3:0),z1,y-(n?.07:0)); C.seamroof(q); const D=(side,S)=>S.forEach((v,i)=>C.lucarne(q,side,v,{t:.08,w:1.6,h:rh(y)*.58,top:i%2?'round':'gable'})), sp=(a,b)=>C.spread(a,b,Math.max(1,Math.round((b-a)/3.7)));
    if(s) D('z+',sp(x0,x1)); else if(e){ D('z+',sp(x0,x1)); D('x+',[-9.4+3.2,GZ+2.4,GZ+6.6].filter(v=>Math.abs(v)>GZ+1&&v>z0)); } else if(n) D('z-',sp(x0,x1)); else { D('x-',sp(z0,z1)); D('z+',sp(x0,x1)); D('x+',sp(-I+1,I-1)); } };
  // stone cornice under the eave with the team strip below it
  const crown=(F,a,b,y,team)=>{ C.cornice(F,a,b,y,{h:.8,d:.42,q:TR,bs:1.2}); if(team) trim(F,a+.4,b-.4,y-1.3,.4); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); };
  return {C,rods,court,ground,roofTop,RFo,crown,lampAt,flush,L,Q};
}

// one wing: [x0,x1,z0,z1], n storeys, which outer faces carry rods (0 +z,1 +x,2 -x,3 -z), which inner faces are court glass
function wing(H,K,[x0,x1,z0,z1],n,{outer=[],inner=[],upto=n,team=1,roof=1,door=null,doorF=null,gate=0}={}){ const {m,bx,face}=H, {rods,court,ground,roofTop,crown}=K, yt=top(upto);
  if(gate){ bx(x0,x1,0,yt,z0,-GA,m.black); bx(x0,x1,0,yt,GA,z1,m.black); bx(x0,x1,AH,yt,-GA,GA,m.black); } else bx(x0,x1,0,yt,z0,z1,m.black);
  const Fs=[[face('z',z1),x0,x1],[face('x',x1),z0,z1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  Fs.forEach(([F,a,b],k)=>{ const g=gate&&k===1; if(outer.includes(k)){ if(g){ ground(F,a,-GZ); ground(F,GZ,b); } else ground(F,a,b,{door:doorF===k?door:null}); for(let f=1;f<upto;f++){ const y=G+(f-1)*FL; if(g){ rods(F,a,-GZ,y,y+FL); rods(F,GZ,b,y,y+FL); } else rods(F,a,b,y,y+FL); } if(upto===n) g?(crown(F,a,-GZ,yt,0),crown(F,GZ,b,yt,team)):crown(F,a,b,yt,team&&k<2); }
    if(inner.includes(k)) for(let f=0;f<upto;f++){ const y=f?G+(f-1)*FL:0; if(gate&&y<AH){ court(F,a,-GA-.1,y,f?y+FL:G); court(F,GA+.1,b,y,f?y+FL:G); } else court(F,a,b,y,f?y+FL:G); } });
  if(roof&&upto===n) roofTop(x0,x1,z0,z1,yt); }
// height of the arch's edge at z
const arcY=z=>AH-GA+Math.sqrt(Math.max(0,GA*GA-z*z));
// the gateway: an open arch through the sunlit wing into the court, coupled columns, an attic with an oval and a pediment. attic 0 = not up yet
function gateway(H,K,{attic=1}={}){ const {m,bx,bb,mesh,shade,pick,face,at,cy,bg,PI}=H, {C,L,Q}=K, F=face('x',GX), yt=top(NE), T=[], n=22;
  // passage: paved floor, granite and stone sides, vault edge, lamps, the open iron gates
  { const P=[]; for(let x=I;x<GX+1.2;x+=1.2) for(let z=-GA;z<GA-.1;z+=GA/3) bb(P,x+.02,x+1.18,0,.12,z+.02,z+GA/3-.02,shade([172,166,156],.1)); for(let x=-I;x<I-.1;x+=1.44) for(let z=-I;z<I-.1;z+=1.44) bb(P,x+.02,x+1.42,0,.1,z+.02,z+1.42,shade((Math.round(x+z))%3?[176,168,154]:[186,174,148],.1)); mesh(P);
    [face('z',-GA),flip(face('z',GA))].forEach(G2=>{ C.wall(G2,I,GX,.1,2.4,'ashlar'); C.wall(G2,I,GX,2.4,AH-GA+.4,'ashlar'); G2.bb(L,I,GX,2.3,2.55,0,.3,TR); }); for(let i=0;i<n;i++){ const a=-GA+2*GA*i/n,b=a+2*GA/n,y=Math.min(arcY(a),arcY(b)); [[I,I+3],[I+3.02,I+6],[I+6.02,GX-.02]].forEach(([p,q])=>bb(T,p,q,y,AH+.05,a,b,shade(pick(STN),.05))); }
    [-1,1].forEach(s=>{ for(let k=0;k<5;k++) for(let j=0;j<4;j++) bb(L,GX-1.1-k*.52,GX-.62-k*.52,.14+j*1.35,1.42+j*1.35,s*(GA-.32)-.1,s*(GA-.32)+.1,shade(C.PINE,.1)); [1.42,4.1].forEach(y=>bb(L,GX-3.2,GX-.6,y,y+.14,s*(GA-.32)-.14,s*(GA-.32)+.14,[34,44,40])); bb(Q,GX-4.6,GX-4,4.2,4.9,s*(GA-.45)-.15,s*(GA-.45)+.15,LT); }); }
  // front: granite foot, stone over it cut to the arch, pale voussoirs
  [[-GZ,-GA],[GA,GZ]].forEach(([a,b])=>{ bx(O-.2,GX-.02,0,yt,a,b,m.slab); C.wall(F,a,b,.02,5.2,'refend'); C.wall(F,a,b,5.2,yt-.9,'ashlar'); }); bx(O-.2,GX-.02,AH,yt,-GA,GA,m.slab); C.wall(F,-GA,GA,AH+.02,yt-.9,'ashlar',{}); [face('z',GZ),flip(face('z',-GZ))].forEach(S2=>C.wall(S2,O,GX,.02,yt,'ashlar'));
  for(let i=0;i<13;i++){ const p=i/13*PI,q=(i+.94)/13*PI,r=GA+.42; F.bar(T,[Math.cos(p)*r,AH-GA+Math.sin(p)*r],[Math.cos(q)*r,AH-GA+Math.sin(q)*r],.84,i===6?.7:.42,shade(i%2?TR:STN[2],.04)); } [-1,1].forEach(s=>F.bb(T,s*(GA+.42)-.45,s*(GA+.42)+.45,AH-GA-.3,AH-GA+.05,0,.5,TR));
  // columns on pedestals, a pair on each side
  [-1,1].forEach(s=>{ [4.05,5.2].forEach(o=>{ const z=s*o,x=GX+.62; bb(T,GX,GX+1.2,0,1.7,z-.52,z+.52,shade(REDG[0],.06)); bb(T,GX,GX+1.26,1.7,1.95,z-.56,z+.56,TR); for(let k=0;k<6;k++){ const y=2.0+k*1.42; T.push([at(cy(.42-.012*k,.43-.012*k,1.39,12),x,y+.7,z),shade(TR,.05)]); } T.push([at(cy(.62,.38,.55,8),x,10.75,z),shade(TR,.05)]); bb(T,GX,GX+1.25,11.0,11.3,z-.58,z+.58,TR); }); });
  bx(O,GX+.75,11.3,yt-.1,-GZ,GZ,m.slab); const E=face('x',GX+.75); C.wall(E,-GZ,GZ,11.3,yt-.7,'ashlar',{}); [face('z',GZ),flip(face('z',-GZ))].forEach(S2=>C.wall(S2,O+.5,GX+.75,11.3,yt-.7,'ashlar')); C.cornice(E,-GZ,GZ,yt,{h:.8,d:.45,q:TR,bs:.95,e0:1,e1:1}); H.trim(E,-GZ+.3,GZ-.3,11.45,.36);
  if(attic){ const a=3.6; bx(O-1.4,GX+.35,yt,AT-.6,-a,a,m.slab); const A=face('x',GX+.35); [[A,-a,a],[face('z',a),O-1.4,GX+.35],[flip(face('z',-a)),O-1.4,GX+.35],[flip(face('x',O-1.4)),-a,a]].forEach(([G2,u,v],k)=>C.wall(G2,u,v,yt,AT-.6,'ashlar',{len:1.4,holes:k?[]:[[-1.0,1.0,yt+.45,yt+2.4]]}));
    A.bx(-1,1,yt+.4,yt+2.45,-.05,.06,m.slab); C.ovale(A,[[0,yt+1.42]],1.2,1.3,{q:TR}); C.pediment(A,-a-.25,a+.25,AT-.6,1.7,{}); C.seamroof({x0:O-1.4,x1:GX+.2,z0:-a,z1:a,y:AT-.5,h:1.45,over:.2,kind:'gable',ax:'x',mat:'zinc',band:0,snow:0,s:.5});
    // scrolls beside the attic, stone balls on the corner posts
    const Z=[]; [-1,1].forEach(s=>{ for(let k=0;k<4;k++) bb(Z,O-.9,GX+.2,yt,yt+1.9-k*.5,s*(a+k*.42)-.21,s*(a+k*.42)+.21,shade(TR,.06)); bb(Z,O-.7,GX+.3,yt,yt+.95,s*(GZ-.5)-.5,s*(GZ-.5)+.5,shade(TR,.05)); Z.push([at(cy(.2,.42,.35,8),O-.05,yt+1.1,s*(GZ-.5)),shade(TR,.05)],[at(new H.THREE.SphereGeometry(.52,10,8),O-.05,yt+1.65,s*(GZ-.5)),shade(TR,.05)]); }); mesh(Z); }
  mesh(T); }
// the court: glass roof grid at the low wing's roof level and a ribbed glass dome on a dark ring
function courtRoof(H,K,{glass=1,ribs=1,ribCol=MET[0]}={}){ const {m,bx,bb,mesh,shade,pick,add,cy,bg,at,GEO,PI,dome}=H;
  bx(-I,I,CR-.3,CR,-I,I,m.black); const Gl=[],F=[]; if(glass) for(let x=-I;x<I-.05;x+=1.2) for(let z=-I;z<I-.05;z+=1.2){ const cx=x+.6,cz=z+.6; if(Math.hypot(cx,cz)<DR+.3) continue; bb(Gl,x+.06,Math.min(I,x+1.2)-.06,CR,CR+.1,z+.06,Math.min(I,z+1.2)-.06,shade(pick(H.GLASS),.3)); }
  for(let k=-6;k<=6;k++){ const c=k*1.2; if(Math.abs(c)>I) continue; bb(F,-I,I,CR,CR+.25,c-.05,c+.05,ribCol); bb(F,c-.05,c+.05,CR,CR+.25,-I,I,ribCol); } if(Gl.length) mesh(Gl,m.pane); mesh(F,m.beam);
  add(cy(DR+.5,DR+.5,.8,32),m.dark,0,CR+.4,0); const Rb=[];
  if(glass) dome(0,CR+.8,0,DR,{q:[[92,140,150],[72,120,132],[112,160,166],[62,104,118]],n:24,rows:6,sy:.72});
  if(ribs) for(let i=0;i<12;i++){ const t=i/12*2*PI; for(let j=0;j<6;j++){ const a=j/6*PI/2,b=(j+1)/6*PI/2; Rb.push([bg([Math.sin(t)*DR*Math.cos(a)*1.01,CR+.8+DR*.72*Math.sin(a),Math.cos(t)*DR*Math.cos(a)*1.01],[Math.sin(t)*DR*Math.cos(b)*1.01,CR+.8+DR*.72*Math.sin(b),Math.cos(t)*DR*Math.cos(b)*1.01],.09,.09,4),ribCol]); } }
  if(ribs) [.35,.7].forEach(a0=>{ const a=a0*PI/2; for(let i=0;i<24;i++){ const t=i/24*2*PI,u=(i+1)/24*2*PI,r=DR*Math.cos(a)*1.01,y=CR+.8+DR*.72*Math.sin(a); Rb.push([bg([Math.sin(t)*r,y,Math.cos(t)*r],[Math.sin(u)*r,y,Math.cos(u)*r],.07,.07,4),ribCol]); } }); if(Rb.length) mesh(Rb);
  if(glass){ add(cy(1.1,1.1,.6,12),m.dark,0,CR+.8+DR*.72+.2,0); } }
// corner pavilion: brick and stone to the ninth floor, then one very tall slate roof with two rows of windows, chimneys and finials
const capRoof=C=>({x0:T[0],x1:T[1],z0:T[2],z1:T[3],y:TL,h:11.4,h1:7.4,run:2.1,over:.45,kind:'mansard',ax:'z',mat:'slate',top:'slate',snow:0,band:1,s:.9});
function tower(H,K,{upto=NT,lantern=1,team=1}={}){ const {m,bx,mesh,face,add}=H, [x0,x1,z0,z1]=T, {C,rods,ground,roofTop,crown}=K, yt=top(upto);
  bx(x0,x1,0,yt,z0,z1,m.black); const Fx=face('x',x1),Fz=flip(face('z',z0)),Iz=face('z',z1),Ix=flip(face('x',x0));
  ground(Fx,z0,z1,{door:-11.85}); ground(Fz,x0,x1); for(let f=1;f<upto;f++){ const y=G+(f-1)*FL; rods(Fx,z0,z1,y,y+FL); rods(Fz,x0,x1,y,y+FL); }
  for(let f=NE;f<upto;f++){ const y=G+(f-1)*FL; rods(Iz,x0,x1,y,y+FL); } for(let f=NN;f<upto;f++){ const y=G+(f-1)*FL; rods(Ix,z0,z1,y,y+FL); }
  if(upto===NT){ [[Fx,z0,z1,1],[Iz,x0,x1,1],[Fz,x0,x1,0],[Ix,z0,z1,0]].forEach(([F,a,b,t])=>crown(F,a,b,yt,team&&t)); C.stringcourse(Fx,z0,z1,G+7*FL,{h:.6,d:.6,q:TR}); C.stringcourse(Iz,x0,x1,G+7*FL,{h:.6,d:.6,q:TR}); 
    if(lantern){ const q=capRoof(C); C.seamroof(q); const cx=(x0+x1)/2,cz=(z0+z1)/2; ['x+','z+','x-','z-'].forEach(d=>{ const c=d[0]==='x'?cz:cx; [-2.3,2.3].forEach((o,i)=>C.lucarne(q,d,c+o,{t:.05,w:1.8,h:3,top:'gable'})); C.oeil(q,d,c,{t:.55,w:1.1,h:1.5}); });
      C.cheminee(x0+.9,cz-1,yt+3,yt+10.4,{w:1.0,d:2.6}); C.crest([cx,yt+11.6,z0+4.7],[cx,yt+11.6,z1-4.7],{h:.6}); [z0+4.6,z1-4.6].forEach(z=>C.epi(cx,yt+11.4,z,1.3)); } } }
// all four wings of the ring with their own heights
function ring(H,K,o={}){ const up=o.up||{}; wing(H,K,W,NW,{outer:[0,2,3],inner:[1],upto:up.W??NW,door:-11.85,doorF:0,...(o.W||{})}); wing(H,K,N,NN,{outer:[3],inner:[0],upto:up.N??NN,...(o.N||{})}); wing(H,K,S,NS,{outer:[0],inner:[3],upto:up.S??NS,door:.6,doorF:0,...(o.S||{})}); wing(H,K,E,NE,{outer:[0,1],inner:[2],upto:up.E??NE,gate:1,...(o.E||{})});
  { const F=H.face('x',I), n=up.S??NS; for(let f=NE;f<n;f++){ const y=G+(f-1)*FL; K.rods(F,I,O,y,y+FL); } } }

// ---------- construction and ruin parts ----------
const WINGS=[[W,NW],[N,NN],[S,NS],[E,NE],[T,NT]];
// concrete frame of a wing up to storey k: columns on a grid, a slab per storey with a pale edge
function cframe(H,[x0,x1,z0,z1],k,{cols=CONC,colTo=k,step=4.6,edge=[[196,194,188],[186,184,178]]}={}){ const {bb,mesh,shade,pick}=H, A=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step));
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ const x=x0+.4+(x1-x0-.8)*i/nx,z=z0+.4+(z1-z0-.8)*j/nz; bb(A,x-.3,x+.3,.4,top(colTo),z-.3,z+.3,shade(pick(cols),.06)); }
  for(let f=1;f<=k;f++){ const y=f===1?G:G+(f-1)*FL; if(f===1) continue; for(let x=x0;x<x1-.05;x+=2.4) for(let z=z0;z<z1-.05;z+=2.4) bb(A,x+.03,Math.min(x1,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1,z+2.4)-.03,shade(pick(cols),.06)); [[x0,x1,z1-.35,z1],[x0,x1,z0,z0+.35],[x0,x0+.35,z0,z1],[x1-.35,x1,z0,z1]].forEach(q=>bb(A,q[0],q[1],y-.45,y+.05,q[2],q[3],shade(pick(edge),.04))); }
  { const y=G; for(let x=x0;x<x1-.05;x+=2.4) for(let z=z0;z<z1-.05;z+=2.4) bb(A,x+.03,Math.min(x1,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1,z+2.4)-.03,shade(pick(cols),.06)); [[x0,x1,z1-.35,z1],[x0,x1,z0,z0+.35],[x0,x0+.35,z0,z1],[x1-.35,x1,z0,z1]].forEach(q=>bb(A,q[0],q[1],y-.45,y+.05,q[2],q[3],shade(pick(edge),.04))); }
  mesh(A); }
function crane(H,X,Z,tp,front,back,hx,hy,load){ const {bb,bg,mesh,add,cy,m}=H, C=[],Yq=[222,160,38]; H.lattice(C,[X,0,Z],[X,tp,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[X-back,tp+1,Z],[X+front,tp+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
  bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,tp-.8,tp+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,tp-1.8,tp+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,tp-1.4,tp-.4,Z+.9,Z+2.3,[84,128,140]);
  [[X+front-2,tp+1.6],[X-back+.6,tp+1.6]].forEach(q=>C.push([bg([X,tp+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,tp+1.6,Z],[X,tp+5.4,Z],.14,.14,4),Yq]));
  C.push([bg([hx,tp+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,tp+5.6,Z); }
// pallets of brick, crates of window glass
const rodPallet=(H,A,x,z)=>{ H.bb(A,x-1.6,x+1.6,0,.2,z-.8,z+.8,[150,120,80]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) H.bb(A,x-1.5+i*.76,x-.8+i*.76,.2+j*.34,.5+j*.34,z-.7,z+.7,H.shade(TERRA[(i+j)%3],.1)); };
const crates=(H,A,x,z,n=2)=>{ for(let i=0;i<n;i++){ H.bb(A,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(A,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade([176,140,92],.15)); H.bb(A,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const slabs=H=>WINGS.forEach(([[x0,x1,z0,z1]])=>H.bx(x0,x1,0,.4,z0,z1,H.m.slab));
// burnt wing: ragged stone over a granite foot with black window holes, dark slabs inside, scraps of slate roof
function burntWing(H,K,[x0,x1,z0,z1],hf,faces,{gate=0}={}){ const {bb,mesh,shade,pick,face,bx,m,R}=H, {C}=K, W1=[];
  const Fs=[[face('z',z1),x0,x1],[face('x',x1),z0,z1],[flip(face('x',x0+.02)),z0,z1],[flip(face('z',z0+.02)),x0,x1]];
  (gate?[...Fs.map((f,k)=>k===1?[f[0],f[1],-GA-1.6,1]:[...f,k]),[Fs[1][0],GA+1.6,Fs[1][2],1]]:Fs.map((f,k)=>[...f,k])).forEach(([F,a,b,k])=>{ if(!faces.includes(k)) return; const X=C.spread(a,b,Math.max(1,Math.round((b-a)/3.7))),up=[],lo=X.map(s=>[s-.95,s+.95,1.4,4]); for(let y=G;y<44;y+=FL) X.forEach(s=>{ if(y+3.4<hf(s,k)) up.push([s-.85,s+.85,y+.8,y+3.2]); });
    C.brokenwall(F,a,b,s=>Math.min(G,hf(s,k)),{kind:'refend',cols:C.burn(C.LIME),t:.6,holes:lo,rough:.2}); C.brokenwall(F,a,b,s=>hf(s,k),{kind:'nbrick',y0:G,t:.6,holes:up}); for(let s=a+.42;s<b;s+=(b-a-.84)/Math.max(1,Math.round((b-a)/3.7))) for(let y=G;y<hf(s,k)-1.2;y+=.8) F.bb(W1,s-(Math.round(y/.8)%2?.62:.4),s+(Math.round(y/.8)%2?.62:.4),y,y+.76,.05,.36,shade([146,136,116],.16)); [...up,...lo].forEach(([p,q,c,d])=>{ F.bb(W1,p-.16,q+.16,c-.22,c,-.05,.32,shade([176,170,158],.12)); if(R()<.7) F.bb(W1,p-.16,q+.16,d,d+.2,-.05,.28,shade([160,154,142],.12)); }); });
  mesh(W1); const D=[]; const hm=hf((x0+x1)/2,0); for(let y=G;y<hm-1;y+=FL) for(let x=x0+.7;x<x1-.75;x+=2.4) for(let z=z0+.7;z<z1-.75;z+=2.4){ if(y>Math.min(hf(x,0),hf(z,1))-1||R()<.15) continue; bb(D,x+.03,Math.min(x1-.7,x+2.4)-.03,y-.3,y,z+.03,Math.min(z1-.7,z+2.4)-.03,shade(pick(SOOT),.2)); } if(D.length) mesh(D); if(gate){ bx(x0+.7,x1-.7,0,1.4,z0+.7,-GA-.8,m.dark); bx(x0+.7,x1-.7,0,1.4,GA+.8,z1-.7,m.dark); } else bx(x0+.7,x1-.7,0,1.4,z0+.7,z1-.7,m.dark); }

registerBuilding({ id:'fr-office-courtyard', name:'Courtyard Block', role:'Offices round a glass-domed court behind an arched gateway · 3 × 3 tiles', dist:122, ty:17, seed:312,

build(H){
  const K=kit(H); ring(H,K); gateway(H,K); courtRoof(H,K); tower(H,K);
  const {unit}=H; unit(-12,top(NW)+RH+.1,-10,3,1.4,3.4,2); unit(-2,top(NN)+RH+.05,-12,3,1.4,2.6,2); unit(-4.4,top(NS)+RH+.1,12,2.4,1.2,2.4,1); [[-13.2,2],[-10.6,9]].forEach(([x,z])=>K.C.cheminee(x,z,top(NW)+RH-.2,top(NW)+RH+3.2,{w:3,d:1})); K.C.cheminee(3,12.0,top(NS)+RH-.2,top(NS)+RH+2.8,{w:1,d:2.6});
  K.flush();
},
// 1: footings for the ring, stair cores in their first lift, the ground storey's columns, rods and glass on site
build1(H){
  const {m,bx,bb,mesh,shade,pick,siteboard,YEL}=H, K=kit(H), A=[];
  slabs(H); bx(-I,I,0,.3,-I,I,m.slab);
  [[-15,-11,-15,-11],[-15,-11,11,15],[11.5,15.5,-15.5,-11.5]].forEach(([a,b,c,d])=>{ bx(a,b,.4,6.2,c,d,m.slab); const F=[]; [[a-.3,b+.3,c-.3,c+.1],[a-.3,b+.3,d-.1,d+.3],[a-.3,a+.1,c,d],[b-.1,b+.3,c,d]].forEach(q=>bb(F,q[0],q[1],6.2,7.2,q[2],q[3],shade([196,150,92],.15))); mesh(F); });
  WINGS.forEach(([R0])=>cframe(H,R0,1,{colTo:1}));
  rodPallet(H,A,3,0); rodPallet(H,A,3,2.2); rodPallet(H,A,-3,-2); crates(H,A,-3,2,2); { const C=[]; bb(C,-1.4,1.4,0,.7,4.6,6.4,[150,148,142]); mesh(C); }
  [[O+.4,O+.4],[O+.4,-O],[-O,O+.4]].forEach(([x,z])=>bb(A,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); mesh(A);
  siteboard(O+1.2,9,0); K.flush();
},
// 2: the concrete frame rising floor by floor, the tower ahead of the rest, glass started at the foot, a tower crane in the court
build2(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), A=[];
  slabs(H); bx(-I,I,0,.3,-I,I,m.slab);
  cframe(H,W,NW); cframe(H,N,NN-1); cframe(H,S,NS); cframe(H,E,NE); cframe(H,T,NT-2,{colTo:NT-1});
  { const F=H.face('z',O); K.ground(F,-I,I); K.ground(F,-O,-I); K.ground(H.face('x',O),-I,O); } scaffold(H.face('z',O),-O+.3,I-.3,top(NS)-1,.5);
  crane(H,0,0,TL+8,15,6,12,top(NT-2)+1,(C,hx,hy,Z)=>{ for(let i=0;i<5;i++) for(let j=0;j<3;j++) bb(C,hx-1.5,hx+1.5,hy-.4+j*.2,hy-.24+j*.2,Z-.5+i*.22,Z-.36+i*.22,shade(pick(TERRA),.1)); });
  rodPallet(H,A,-3,-4); crates(H,A,3,-4,1); mesh(A); siteboard(O+1.2,9,0); K.flush();
},
// 3: the ring closed in, the shaded street wing still waiting for its rods, the court roof as bare ribs, the tower lantern a frame
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,bg}=H, K=kit(H), A=[];
  ring(H,K,{S:{outer:[],team:0}}); { const F=face('z',O); K.ground(F,S[0],S[1]); for(let f=1;f<NS;f++){ const y=G+(f-1)*FL; K.rods(F,S[0],S[1],y,y+FL,{bare:1}); } scaffold(F,S[0]+.3,S[1]-.3,top(NS)-1,.5); }
  gateway(H,K,{attic:0}); courtRoof(H,K,{glass:0,ribCol:PRIM[0]}); tower(H,K,{lantern:0,team:0});
  K.C.roofframe({...capRoof(K.C),part:.3});
  crane(H,0,0,TL+8,15,6,0,CR+DR*.72+3,(C,hx,hy,Z)=>{ bb(C,hx-1.4,hx+1.4,hy-.1,hy+.1,Z-1.1,Z+1.1,[150,120,80]); for(let i=0;i<5;i++) bb(C,hx-1.35,hx+1.35,hy+.1+i*.14,hy+.22+i*.14,Z-1.05,Z+1.05,shade(pick(H.GLASS),.2)); });
  rodPallet(H,A,O+.6,10.6); mesh(A); siteboard(O+1.2,4,0); K.flush();
},
// destroyed 1: the ring burnt out, rods stripped, roofs and the court dome fallen in, the corner tower still standing
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,bg,PI,trim}=H, K=kit(H);
  scorch(-O,O,-O,O);
  burntWing(H,K,W,(s,k)=>top(NW)-3-Math.abs(s)*.25-(k===2?2:0),[0,1,2,3]); burntWing(H,K,N,(s,k)=>top(NN)-6-Math.max(0,s)*.3,[0,3]); burntWing(H,K,S,(s,k)=>top(NS)-4-Math.max(0,s+4)*.35,[0,3]); burntWing(H,K,E,(s,k)=>top(NE)-2-(Math.abs(s)<4?3:0),[0,1,2],{gate:1});
  burntWing(H,K,T,(s,k)=>top(NT)-8-Math.abs(s-12)*.6,[1,3,0,2]); { const [a,b,c,d]=[11.4,15.6,-15.6,-11.4]; bx(a+.3,b-.3,0,top(NT)-12,c+.3,d-.3,m.dark); [[face('x',b),c,d],[face('z',d),a,b],[flip(face('x',a)),c,d],[flip(face('z',c)),a,b]].forEach(([F,p,q],k)=>H.broken(F,p,q,s=>top(NT)-9-Math.abs(s-(p+q)/2)*1.4-(k>1?2:0),{w:1.05,cols:[[140,136,130],[118,114,108],[100,96,92]],t:.5})); } trim(face('x',O+.1),-15,-11,top(NT)-15,.5);
  { const RF=K.RFo; K.C.brokenroof({...RF(...W,top(NW)-8),keep:.4,drop:3}); K.C.brokenroof({...RF(...S,top(NS)-6),keep:.45,drop:3}); K.C.brokenroof({...RF(T[0]+.3,T[1]-.3,T[2]+.3,T[3]-.3,top(NT)-12),h:7,run:2.6,keep:.45,drop:4}); }
  // the gateway's attic lies in the street
  { const A=[],F=face('x',GX),G2=[150,142,128]; [[-GA-2.1,-GA,s=>9.6+Math.sin(s*3)],[GA,GA+2.1,s=>6.4-(s-GA)*.9]].forEach(([a,b,h])=>{ K.C.brokenwall(F,a,b,h,{kind:'ashlar',t:1.6,rough:.5}); });
    for(let i=7;i<13;i++){ const p=i/13*PI,q=(i+.94)/13*PI,r=GA+.42; F.bar(A,[Math.cos(p)*r,AH-GA+Math.sin(p)*r],[Math.cos(q)*r,AH-GA+Math.sin(q)*r],.84,.42,shade(G2,.12)); }
    [[-4.05,6],[-5.2,4],[4.05,3],[5.2,1]].forEach(([z,n])=>{ bb(A,GX,GX+1.2,0,1.9,z-.52,z+.52,shade(REDG[3],.1)); for(let k=0;k<n;k++) A.push([H.at(H.cy(.42,.43,1.39,12),GX+.62,2.6+k*1.4,z),shade(G2,.12)]); });
    for(let i=0;i<8;i++) A.push([H.at(H.GEO(1.1,.7,1.3),O+.5+H.R()*1.0,.42,-5+i*1.4,(H.R()-.5)*.6,H.R(),(H.R()-.5)*.5),shade(pick(i%3?SOOTT:REDG),.12)]); mesh(A); K.C.tilefall(O-3,O+1.2,-GZ,GZ,30,'slate',.8); }
  { const Rb=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; if(i%3===1) continue; const r=DR*(.8+.2*H.R()); Rb.push([bg([Math.sin(t)*DR,1.4,Math.cos(t)*DR],[Math.sin(t)*r*.4,3+H.R()*5,Math.cos(t)*r*.4],.1,.1,4),[56,56,58]]); } mesh(Rb); }
  rubble(-I,I,-I,I,3,110,{ember:.08}); WINGS.forEach(([[x0,x1,z0,z1]])=>rubble(x0,x1,z0,z1,2.6,70,{ember:.06})); K.flush();
},
// destroyed 2: a low square of rubble round the court, the tower's stump, a few dome ribs
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,bg,PI}=H, K=kit(H);
  scorch(-O,O,-O,O);
  bx(T[0]+.5,T[1]-.5,0,2,T[2]+.5,T[3]-.5,m.dark); [[face('x',O),T[2],T[3]],[flip(face('z',-O)),T[0],T[1]],[face('z',T[3]),T[0],T[1]],[flip(face('x',T[0])),T[2],T[3]]].forEach(([F,a,b],k)=>broken(F,a,b,s=>(k<2?9.5:6)-Math.abs(s-(a+b)/2)*.6,{w:1.2,cols:SOOTT})); rubble(T[0],T[1],T[2],T[3],4,60);
  { const Rb=[]; [0,2,5,8].forEach(i=>{ const t=i/12*2*PI; Rb.push([bg([Math.sin(t)*DR,.4,Math.cos(t)*DR],[Math.sin(t)*DR*.5,3.4,Math.cos(t)*DR*.5],.1,.1,4),[56,56,58]]); }); mesh(Rb); }
  WINGS.forEach(([[x0,x1,z0,z1],n])=>rubble(x0,x1,z0,z1,Math.min(7,2+n*.5),150)); rubble(-I,I,-I,I,2,60); K.flush();
},
}); }
