// Israeli concrete wall (il-wall), 1 × 1 tile per segment, and its corner (il-wall-corner): the same length, depth, height and joints as `wall`.
// Kept: a wide foot, concrete panels in a row, wire on top, the lamp at the middle joint, the team strip, both faces alike.
// Israeli: precast T-walls in warm grey concrete. Four slabs to a tile, each with its flared foot and haunch, a slim tapering stem, two lifting holes
// and a chamfered head, dusted with sand at the bottom, under a pyramid of three razor coils. The corner is a cast guard post with hooded firing slits.
// il-wall-gate (gate.js) carries the same `twalls` text: change both together.
{
// ---------- shared by every state (metres) ----------
const HL=2.4, SW=1.2;                           // half the segment length (ends at z = ±2.4), width of one T-wall slab
const SLABS=[-HL,-SW,0,SW];                     // where each slab starts

// ---- T-wall parts: THE SAME TEXT STANDS IN wall.js AND gate.js, change both together ----
// Everything is written along Z and mirrored about x = 0. Every slab keeps the same small joint at both ends, so tiles meet like slabs do.
const TWH=5.2, TWF=.46, TWX=1.2;                // slab height, foot height, foot half width
const thw=y=>y<1.35?.94-(y-TWF)/(1.35-TWF)*.42:.52-(y-1.35)/(5.0-1.35)*.15;   // half thickness of the haunch and stem at height y
const twalls=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,bg}=H;
  const WC=[[194,187,171],[184,177,161],[203,196,181],[175,168,151],[189,181,164]], DUST=[[190,168,129],[181,158,119],[198,177,139]], FT=[[182,164,132],[172,154,122],[190,173,142]], BP=[[128,117,98],[103,94,78],[142,131,111]], GV=[172,178,180], G=.022;
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };
  // a length with the given half section [[half width, y],...] from bottom to top
  const prof=(l,P,z0,z1,q)=>{ const g=new THREE.ExtrudeGeometry(new THREE.Shape([...P.map(([x,y])=>[x,y]),...P.slice().reverse().map(([x,y])=>[-x,y])].map(p=>new THREE.Vector2(...p))),{depth:z1-z0,bevelEnabled:false}); g.translate(0,0,z0); l.push([g,q]); };
  const foot=(s,z0,z1,q)=>{ const c=q?shade(q,.12):shade(pick(FT),.1); prof(s.c,[[TWX,0],[TWX,.3],[TWX-.18,TWF]],z0+G,z1-G,c); if(!q) two(s.c,TWX,TWX+.015,.07,.21,(z0+z1)/2-.3,(z0+z1)/2-.08,[52,48,42]),two(s.c,TWX,TWX+.015,.07,.21,(z0+z1)/2+.08,(z0+z1)/2+.3,[52,48,42]); };
  // one slab: haunch and three lifts of stem up to y1, lifting holes, chamfered head, team strip. fz = where the foot stops if not at z1
  const slab=(s,z0,z1,{y1=TWH,burnt=0,team=1,ft=1,f0=z0,f1=z1}={})=>{ if(ft) foot(s,f0,f1,burnt?BP[0]:0); const Y=[TWF-.02,1.35,2.6,3.85,5.0], a=z0+G,b=z1-G, base=shade(pick(burnt?BP:WC),.1);
    for(let i=0;i<4;i++){ if(Y[i]>=y1-.05) break; const t=Math.min(Y[i+1],y1), c=i?shade(base,.09):shade(pick(burnt?BP:DUST),.08); prof(s.c,[[thw(Y[i]+.02),Y[i]+(i?.012:0)],[thw(t),t-(t<y1?.012:0)]],a,b,c); }
    if(y1<TWH) return;
    prof(s.c,[[thw(5),5.0],[thw(5),5.06],[.2,TWH]],a,b,burnt?shade(BP[2],.1):shade([222,214,196],.05));
    for(const o of [-.27,.27]) two(s.c,thw(4.7)-.02,thw(4.7)+.012,4.6,4.8,(a+b)/2+o-.09,(a+b)/2+o+.09,burnt?[40,38,34]:[58,54,47]);
    // form ribs down the stem
    if(!burnt) for(const o of [-.2,.2]) for(const sd of [1,-1]) s.c.push([at(GEO(.03,3.0,.035),sd*(thw(2.85)+.008),2.85,(a+b)/2+o,0,0,sd*Math.atan(.15/3.65)),shade(base.map(v=>v*.9),.04)]);
    if(team){ const y=4.12; two(s.k,thw(y)-.02,thw(y)+.02,y-.03,y+.31,a,b); two(s.t,thw(y),thw(y)+.04,y+.02,y+.26,a+.03,b-.03); } };
  // cross arm on a short picket, and three razor coils stacked in a pyramid
  const picket=(s,z)=>{ bb(s.c,-.05,.05,TWH-.02,TWH+.66,z-.04,z+.04,GV); bb(s.c,-.5,.5,TWH-.0,TWH+.05,z-.05,z+.05,GV); bb(s.c,-.24,.24,TWH+.4,TWH+.44,z-.03,z+.03,GV); };
  const coils=(s,z0,z1)=>{ const n=Math.max(2,Math.round((z1-z0)/.24)); for(const [x,y] of [[-.26,.28],[.26,.28],[0,.66]]){ for(let i=0;i<n;i++) s.c.push([at(new THREE.TorusGeometry(.24,.019,3,11),x,TWH+y,z0+(i+.5)*(z1-z0)/n,(i%2?1:-1)*.26,0,0),shade(GV,.12)]); for(const o of [.24,-.24]) s.c.push([bg([x+o,TWH+y,z0],[x+o,TWH+y,z1],.018,.018,4),[150,156,158]]); } };
  // a slab knocked loose: built upright without its foot, turned by r about its foot and put at p
  const loose=(s,S,len,p,r,o={})=>{ const t=S(); slab(t,-len/2,len/2,{burnt:1,team:0,ft:0,...o}); const M=new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(1,1,1)); t.c.forEach(e=>e[0].applyMatrix4(M)); s.c.push(...t.c); };
  // ragged top of a snapped slab: lumps and bent bars
  const snap=(s,z0,z1,y)=>{ const w=(z1-z0)/4,h=thw(y); for(let i=0;i<4;i++){ bb(s.c,-h*(.6+R()*.4),h*(.6+R()*.4),y-.08,y+.08+R()*.5,z0+i*w+.02,z0+(i+1)*w-.02,shade(pick(BP),.2)); } for(let i=0;i<4;i++) s.c.push([bg([J(h*1.3),y,z0+(i+.5)*w],[J(1.1),y+.55+R()*.35,z0+(i+.5)*w+J(.35)],.022,.022,4),[112,76,58]]); };
  return {WC,DUST,FT,BP,GV,two,prof,foot,slab,picket,coils,loose,snap};
};
// ---- end of the shared text ----

const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg}=H, T=twalls(H), {two}=T, WT=[222,226,226], DK=[60,62,58];
  const S=()=>({c:[],t:[],k:[],g:[]});
  // LED floodlight on a steel joint cover, aimed out along the wall face, on both faces
  const lamp=(s,z,y=3.55,x=.44,sides=[1,-1],kitted=1)=>{ const w=kitted?1:.45; const one=(l,x0,x1,y0,y1,z0,z1,q)=>sides.forEach(sd=>sd>0?bb(l,x0,x1,y0,y1,z0,z1,q):bb(l,-x1,-x0,y0,y1,z0,z1,q)), SQ=[206,186,144];
    one(s.c,x-.06,x+.1*w,y-.4,y+.3,z-.12,z+.12,DK); one(s.c,x+.08*w,x+.42*w,y+.06,y+.12,z-.04,z+.04,DK); one(s.c,x+.22*w,x+.52*w,y,y+.3,z-.24,z+.24,SQ); one(s.c,x+.18*w,x+.62*w,y+.3,y+.38,z-.3,z+.3,SQ); one(s.g,x+.28*w,x+.48*w,y-.03,y,z-.18,z+.18,[255,226,160]); one(s.g,x+.52*w,x+.52*w+.02,y+.05,y+.13,z-.18,z+.18,[255,226,160]);
    if(!kitted) return; one(s.c,x-.02,x+.12,1.3,y-.4,z-.05,z+.05,[158,160,154]); one(s.c,x,x+.24,1.75,2.25,z-.18,z+.18,SQ); one(s.c,x+.24,x+.26,1.85,2.0,z-.1,z+.1,DK); };
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[150,138,116],[118,108,92],[170,158,135],[92,85,74]],ember=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.4?.5+R()*.7:.25+R()*.4,d=k<.4?.12+R()*.1:.2+R()*.3,l=k<.4?.5+R()*.6:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),shade(pick(cols),.3)]); if(R()<.18) s.c.push([bg([x-.3,y,z],[x+.2,y+.4,z+.2],.02,.02,4),[110,74,56]]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); } };
  const burn=(s,x0,x1,z0,z1,n=22)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  const board=(x,z,w=.7)=>{ const L=[]; [-w+.15,w-.15].forEach(o=>bb(L,x-.06,x+.06,0,1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,1.0,1.9,z-w,z+w,m.team); };   // small site board, in scale with a wall
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  // starter bars standing in a foot whose slab is still to come
  const bars=(s,z0,z1,h=.75)=>{ for(const x of [-.5,0,.5]) for(const f of [.2,.5,.8]) s.c.push([bg([x,TWF-.05,z0+(z1-z0)*f],[x*.8,TWF+h,z0+(z1-z0)*f],.028,.028,4),[118,82,62]]); };
  // a slab lying on its back on timber bearers: its head towards +Z
  const flat=(s,x,y,z0)=>{ const t=S(); T.slab(t,-.58,.58,{ft:0,team:0}); t.c.forEach(e=>{ e[0].rotateX(PI/2); e[0].rotateZ(PI/2); e[0].translate(x,y,z0); }); s.c.push(...t.c); };
  const prop=(s,z,sd,x1=2.1,y=3.2)=>{ s.c.push([bg([sd*x1,.12,z],[sd*(thw(y)-.02),y,z],.05,.05,5),[226,168,36]]); bb(s.c,sd*x1-.2,sd*x1+.2,0,.13,z-.17,z+.17,[178,164,138]); };
  return {S,T,two,board,heap,burn,lamp,turn,join,flush,bars,flat,prop,WT,DK};
};

registerBuilding({ id:'il-wall', name:'Israeli T-Wall', role:'Blocks movement, segments join in a line · 1 × 1 tile', dist:14, ty:2.6, seed:44,
build(H){ const K=kit(H),s=K.S(); SLABS.forEach(z=>K.T.slab(s,z,z+SW)); K.T.picket(s,-1.8); K.T.picket(s,-.6); K.T.picket(s,.6); K.T.picket(s,1.8); K.T.coils(s,-HL,HL); K.lamp(s,0); K.flush(s); },

// 1: the four feet set in a line with starter bars, the first slab lying on bearers across them
build1(H){ const {bb}=H, K=kit(H), s=K.S(); SLABS.forEach((z,i)=>{ K.T.foot(s,z,z+SW); K.bars(s,z,z+SW,i===3?.8:.35); });
  for(const z of [-1.9,.3]) bb(s.c,-.95,.95,TWF,TWF+.42,z-.1,z+.1,[176,134,84]);
  { const t=K.S(); K.T.slab(t,-.58,.58,{ft:0,team:0}); t.c.forEach(e=>{ e[0].rotateZ(Math.PI/2); e[0].rotateX(Math.PI/2); }); t.c.forEach(e=>{ e[0].computeBoundingBox(); }); const b=t.c.reduce((a,e)=>a.union(e[0].boundingBox),t.c[0][0].boundingBox.clone()); t.c.forEach(e=>e[0].translate(-(b.min.x+b.max.x)/2,TWF+.42-b.min.y,-(b.min.z+b.max.z)/2)); if(b.max.z-b.min.z>b.max.x-b.min.x) s.c.push(...t.c); else { t.c.forEach(e=>e[0].rotateY(Math.PI/2)); s.c.push(...t.c); } }
  K.flush(s); K.board(-1.8,0); },

// 2: three slabs stood up on their feet and propped, the fourth foot waiting with its bars
build2(H){ const K=kit(H), s=K.S(); [0,1,2].forEach(i=>K.T.slab(s,SLABS[i],SLABS[i]+SW,{team:0})); K.T.foot(s,SW,HL); K.bars(s,SW,HL,1.1);
  for(const z of [-1.8,-.6,.6]) for(const sd of [1,-1]) K.prop(s,z,sd); K.flush(s); K.board(-1.8,1.4,.55); },

// 3: all four slabs up, wire on one half, no lamp or team strip on the last two, scaffold on the face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S(); SLABS.forEach((z,i)=>K.T.slab(s,z,z+SW,{team:i<2})); K.T.picket(s,-1.8); K.T.picket(s,-.6); K.T.picket(s,.6); K.T.coils(s,-HL,0);
  K.flush(s); scaffold(face('x',1.2),.35,2.35,4.2,.05); K.board(-1.8,-1.3,.55); },

// 1: just hit: one slab snapped, one thrown on its face, the others chipped and leaning, burnt
destroyed1(H){ const {bb,shade}=H, K=kit(H), s=K.S(), T=K.T; K.burn(s,-2.4,2.4,-2.4,2.4);
  T.slab(s,-HL,-SW,{y1:4.7,burnt:1,team:0}); T.snap(s,-HL,-SW,4.7); K.two(s.t,thw(4.0),thw(4.0)+.04,4.0,4.2,-2.3,-1.6); T.slab(s,-SW,0,{y1:3.0,burnt:1}); T.snap(s,-SW,0,3.0); T.slab(s,0,SW,{y1:1.35,burnt:1}); T.snap(s,0,SW,1.35); T.foot(s,SW,HL,T.BP[0]);
  T.loose(s,K.S,1.12,[.1,.1,1.78],[0,0,-.26],{y1:3.6}); T.loose(s,K.S,1.1,[-1.35,.55,-1.9],[-.08,Math.PI/2+.12,1.5],{y1:3.6});
  T.loose(s,K.S,1.0,[1.5,.5,-1.9],[-.1,Math.PI/2-.1,1.42],{y1:2.6}); K.heap(s,-2.3,2.3,-2.35,2.35,1.3,95,undefined,.08); K.flush(s); },

// 2: a line of stumps and broken slabs, no team colour
destroyed2(H){ const K=kit(H), s=K.S(), T=K.T; K.burn(s,-2.4,2.4,-2.4,2.4); SLABS.forEach((z,i)=>{ const y=[1.1,.9,.7,1.2][i]; T.slab(s,z,z+SW,{y1:y,burnt:1}); T.snap(s,z,z+SW,y); });
  T.loose(s,K.S,1.1,[1.3,.5,-2.1],[-.05,Math.PI/2-.2,1.5],{y1:2.9}); T.loose(s,K.S,1.1,[-1.2,.55,-.9],[.05,Math.PI/2+.15,1.5],{y1:3.2});
  K.heap(s,-2.3,.4,-2.35,2.35,.9,80); K.heap(s,-.3,2.3,-2.35,2.35,.8,70); K.flush(s); }
});

// ---------- corner: a square cast guard post, one slab of each run butting into it ----------
const CC=.9, CH1=5.55;                          // post half size and height
const carm=(K,fn,turned)=>{ const a=K.S(); fn(a); if(turned) K.turn(a,-Math.PI/2); return a; };
const cfoot=(H,K,s,q)=>{ const {bb,shade,pick}=H,F=TWX; for(const [a,b] of [[-F,0],[0,F]]) for(const [c,d] of [[-F,0],[0,F]]) bb(s.c,a+.015,b-.015,0,.32,c+.015,d-.015,shade(q||pick(K.T.FT),.1)); bb(s.k,-F+.1,F-.1,0,.3,-F+.1,F-.1); for(const [a,b] of [[-F+.14,0],[0,F-.14]]) for(const [c,d] of [[-F+.14,0],[0,F-.14]]) bb(s.c,a+.012,b-.012,.3,TWF+.06,c+.012,d-.012,shade(q||pick(K.T.FT),.1)); };
// the post in cast lifts split down the middle, hooded slits on the outer faces (-X and +Z), team strip, flat overhanging lid
const cpost=(H,K,s,top,{cap=1,team=0,slit=1,burnt=0}={})=>{ const {bb,shade,pick}=H,C=CC,Y=[TWF,1.55,2.65,3.75,4.75,CH1],cols=burnt?K.T.BP:K.T.WC; bb(s.k,-C+.06,C-.06,TWF,top-.05,-C+.06,C-.06);
  for(let i=0;i<5;i++){ if(Y[i]>=top-.05) break; const t=Math.min(Y[i+1],top)-.012,c=i%2?.24:-.24,P=i?cols:(burnt?cols:K.T.DUST),hole=slit&&i===2&&t>3.6; for(const [u,v] of [[-C,c-.012],[c+.012,C]]) if(!hole) i%2?bb(s.c,u,v,Y[i]+.012,t,-C,C,shade(pick(P),.1)):bb(s.c,-C,C,Y[i]+.012,t,u,v,shade(pick(P),.1)); if(hole){ bb(s.c,-C,C,Y[i]+.012,2.95,-C,C,shade(pick(P),.08)); bb(s.c,-C,C,3.35,t,-C,C,shade(pick(P),.08)); for(const [a,b] of [[-C,-.46],[.46,C]]) for(const [e,f] of [[-C,-.46],[.46,C]]) bb(s.c,a,b,2.95,3.35,e,f,shade(pick(P),.08)); } }
  if(slit&&top>3.6) for(const f of [0,1]){ const L=[]; bb(L,-.6,.6,3.36,3.52,C-.02,C+.26,shade([224,216,197],.05)); bb(L,-.54,.54,2.8,2.94,C-.02,C+.16,shade([214,205,184],.05)); L.forEach(e=>{ if(f) e[0].rotateY(-Math.PI/2); }); s.c.push(...L); }
  if(cap){ bb(s.c,-C-.2,C+.2,top,top+.2,-C-.2,C+.2,shade([236,232,220],.04)); for(const [a,b] of [[-C-.1,0],[0,C+.1]]) for(const [c,d] of [[-C-.1,0],[0,C+.1]]) bb(s.c,a+.02,b-.02,top+.2,top+.28,c+.02,d-.02,shade(pick([[176,168,150],[166,158,141],[185,178,161]]),.1)); }
  if(team) for(const sd of [1,-1]){ const D=C+.03,a=4.86,b=5.2; const k0=Math.min(sd*(D-.05),sd*D),k1=Math.max(sd*(D-.05),sd*D),t0=Math.min(sd*(D-.03),sd*(D+.03)),t1=Math.max(sd*(D-.03),sd*(D+.03)); bb(s.k,-D,D,a,b,k0,k1); bb(s.t,-D+.05,D-.05,a+.05,b-.05,t0,t1); bb(s.k,k0,k1,a,b,-D,D); bb(s.t,t0,t1,a+.05,b-.05,-D+.05,D-.05); } };
const ARM={f0:-HL,f1:-SW};
const flathere=(H,K,s,x,y,z)=>{ const t=K.S(); K.T.slab(t,-.56,.56,{ft:0,team:0,y1:2.85}); t.c.forEach(e=>{ e[0].rotateZ(Math.PI/2); }); t.c.forEach(e=>e[0].computeBoundingBox()); const b=t.c.reduce((a,e)=>a.union(e[0].boundingBox),t.c[0][0].boundingBox.clone()); t.c.forEach(e=>e[0].translate(x-(b.min.x+b.max.x)/2,y-b.min.y,z-(b.min.z+b.max.z)/2)); s.c.push(...t.c); };

registerBuilding({ id:'il-wall-corner', name:'Israeli T-Wall Corner', role:'Joins two wall runs at a right angle · 1 × 1 tile', dist:15, ty:2.6, seed:53,
build(H){ const {bb,bg,at,THREE}=H, K=kit(H), s=K.S(), arm=a=>{ K.T.slab(a,-HL,-CC,ARM); K.T.picket(a,-1.65); K.T.coils(a,-HL,-CC-.24); };
  K.join(s,carm(K,arm)); K.join(s,carm(K,arm,1)); cfoot(H,K,s); cpost(H,K,s,CH1,{team:1});
  const L=K.S(); K.lamp(L,0,4.1,CC,[-1],0); const L2=K.S(); K.lamp(L2,0,4.1,CC,[-1],0); K.turn(L2,Math.PI/2); K.join(L,L2); K.join(s,L);
  // camera and whip aerial on the lid
  bb(s.c,-.1,.1,CH1+.2,CH1+.5,-.1,.1,K.DK); bb(s.c,-.3,.2,CH1+.38,CH1+.56,-.12,.12,[232,228,216]); K.flush(s); },

// The angle between the arms (x > 0, z < 0) is the work yard, as in the US corner.
build1(H){ const {bb}=H, K=kit(H), s=K.S(), A=a=>{ K.T.foot(a,-HL,-SW); K.bars(a,-HL,-SW,.7); };
  K.join(s,carm(K,A)); K.join(s,carm(K,A,1)); cfoot(H,K,s); for(const x of [-.75,.75]) for(const z of [-.75,-.25,.25,.75]) s.c.push([H.bg([x,.5,z],[x,1.3,z],.028,.028,4),[118,82,62]]);
  for(const x of [-.55,.55]) bb(s.c,x-.09,x+.09,TWF+.06,TWF+.2,-.75,.75,[176,134,84]); flathere(H,K,s,.1,TWF+.2,0); K.flush(s); K.board(2.25,-1.8,.5); },

build2(H){ const {bb,bg}=H, K=kit(H), s=K.S(); K.join(s,carm(K,a=>{ K.T.foot(a,-HL,-SW); K.bars(a,-HL,-SW,1.0); })); K.join(s,carm(K,a=>K.T.slab(a,-HL,-CC,{...ARM,team:0}),1)); cfoot(H,K,s); cpost(H,K,s,4.75,{cap:0});
  for(const x of [-.7,0,.7]) for(const z of [-.7,.7]) s.c.push([bg([x,4.7,z],[x,5.6,z],.03,.03,4),[118,82,62]]);
  for(const o of [-.07,.07]) s.c.push([bg([1.85+o,.12,-1.85+o],[CC-.02+o,3.6,-CC+.02+o],.05,.05,4),[226,168,36]]); bb(s.c,1.6,2.1,0,.13,-2.1,-1.6,[178,164,138]); K.flush(s); K.board(2.25,-1.8,.5); },

build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S(); K.join(s,carm(K,a=>K.T.slab(a,-HL,-CC,{...ARM,team:0}))); K.join(s,carm(K,a=>{ K.T.slab(a,-HL,-CC,ARM); K.T.picket(a,-1.65); K.T.coils(a,-HL,-CC-.24); },1)); cfoot(H,K,s); cpost(H,K,s,CH1,{team:1});
  K.flush(s); scaffold(face('x',1.2),-2.3,-1.3,4.2,.05); K.board(1.0,-1.75,.45); },

destroyed1(H){ const K=kit(H), s=K.S(), T=K.T; K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ T.slab(a,-HL,-CC,{...ARM,y1:1.6,burnt:1}); T.snap(a,-HL,-CC,1.6); })); K.join(s,carm(K,a=>{ T.slab(a,-HL,-CC,{...ARM,y1:3.7,burnt:1}); T.snap(a,-HL,-CC,3.7); K.two(a.t,thw(3.2),thw(3.2)+.04,3.2,3.4,-2.1,-1.5); },1));
  cfoot(H,K,s,T.BP[0]); cpost(H,K,s,4.3,{cap:0,burnt:1}); for(let i=0;i<4;i++) H.bb(s.c,-CC+i*.45+.02,-CC+(i+1)*.45-.02,4.2,4.4+H.R()*.6,-CC,CC*(H.R()-.1),H.shade(H.pick(T.BP),.2));
  T.loose(s,K.S,.9,[1.7,.5,-2.3],[-.12,Math.PI/2,1.5],{y1:1.5}); K.heap(s,1.1,2.35,-2.35,-1.1,1.1,26,undefined,.08); K.heap(s,-1.2,1.2,-2.35,-.6,1.4,30,undefined,.08); K.flush(s); },

destroyed2(H){ const K=kit(H), s=K.S(), T=K.T; K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ T.slab(a,-HL,-CC,{...ARM,y1:.95,burnt:1}); T.snap(a,-HL,-CC,.95); })); K.join(s,carm(K,a=>{ T.slab(a,-HL,-CC,{...ARM,y1:.8,burnt:1}); T.snap(a,-HL,-CC,.8); },1));
  cfoot(H,K,s,T.BP[0]); cpost(H,K,s,1.1,{cap:0,slit:0,burnt:1}); T.loose(s,K.S,.9,[1.7,.4,-2.2],[-.2,Math.PI/2,1.5],{y1:1.5});
  K.heap(s,1.1,2.3,-2.3,-1.1,.8,22); K.heap(s,-1.15,1.15,-2.3,-.5,1.1,30); K.heap(s,.4,2.3,-1.0,1.0,1.0,30); K.heap(s,-1.15,1.15,-1.1,1.15,1.3,30); K.flush(s); }
});
}
