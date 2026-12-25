// French masonry wall (fr-wall), 1 × 1 tile per segment, and its corner (fr-wall-corner): the same section, piers, heights and joints as `wall`.
// Kept: footing, a pier every 2.4 m with half a pier at each tile edge, wall between them in lifts, coping, wire on top, the lamp, both faces alike.
// French: cream limestone blocks in courses, cut-stone piers with chamfered caps, a slate saddle coping, wire on dark iron arms, an iron lantern,
// and a corner pier with a blind oval medallion and a small slate roof.
// fr-wall-gate (gate.js) carries the same `masonry` text: change both together.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const PB=.62, CW=1.5, NC=3, PT=PB+CW*NC;       // plinth top, panel course height, courses, top of the panels (5.12)
const CT=PT+.2, POST=PT+.44;                    // coping top, post top
const PX=.84, PZ=.36, PN=.56, PLX=1.2, CPX=.74; // post half depth (x) and half width (z), panel half thickness, plinth and coping half widths
const CY=CT+.5, CR=.3, CXO=.36;                // razor coil centre height, radius and offset either side of the middle
const WALL_POSTS=[[-HL,-HL+PZ],[-PZ,PZ],[HL-PZ,HL]], WALL_BAYS=[[-HL+PZ,-PZ],[PZ,HL-PZ]];

// ---- masonry wall parts: THE SAME TEXT STANDS IN wall.js AND gate.js, change both together ----
// EDGE = |z| where a run meets its neighbour. Limestone blocks in courses, cut-stone piers with a chamfered cap, a slate saddle coping, wire on iron arms.
const masonry=(H,EDGE)=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,bg}=H;
  const PB=.62, CW=1.5, NC=3, PT=PB+CW*NC, CT=PT+.2, POST=PT+.44, PX=.84, PN=.56, PLX=1.2, CPX=.74, CY=CT+.5, CR=.3;
  const PO=[[224,213,188],[216,204,177],[230,220,197]], WC=[[208,195,166],[198,184,154],[216,204,176],[188,174,145],[211,199,171]], PL=[[164,154,134],[154,144,125],[173,163,143]], SLT=[[78,86,98],[68,76,88],[88,96,108],[61,68,79]], MORT=[104,92,74], IRONQ=[48,62,58], GV=[170,178,182], SQ=[150,156,158];
  const edge=z=>Math.abs(Math.abs(z)-EDGE)<1e-6;
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };   // same part on both faces
  // footing in big blocks with a pale arris and drain slots
  const plinth=(s,z0,z1,h=PB,q)=>{ const n=Math.max(1,Math.round((z1-z0)/1.2)),w=(z1-z0)/n; bb(s.c,-PLX+.05,PLX-.05,0,h-.05,z0+.03,z1-.03,q?q.map(v=>v*.6):MORT);
    for(let i=0;i<n;i++){ const a=z0+i*w,b=a+w,a1=edge(a)?a:a+.018,b1=edge(b)?b:b-.018,c=q?shade(q,.12):shade(pick(PL),.1); two(s.c,0,PLX,0,h-.1,a1,b1,c); two(s.c,0,PLX+.03,h-.1,h,a1,b1,q?c:shade([188,178,156],.06)); if(!q&&h>.3) two(s.c,PLX,PLX+.02,.08,.22,a+w/2-.16,a+w/2+.16,[44,42,38]); } };
  // two-step stone cap with chamfered sides; half a cap on a tile edge meets the other half
  const stonecap=(l,x,top,z0,z1,q=[222,212,188])=>{ bb(l,-x,x,top,top+.1,z0,z1,q); const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-x+.06,0],[x-.06,0],[x*.5,.2],[-x*.5,.2]].map(p=>new THREE.Vector2(...p))),{depth:z1-z0,bevelEnabled:false}); g.translate(0,top+.09,z0); l.push([g,shade(q.map(v=>v*.95),.05)]); };
  // cut-stone pier in courses; the joint runs down the middle of every other course
  const post=(s,z0,z1,top=POST,{cap=1,cols=PO,x=PX}={})=>{ const y0=PB-.08,n=Math.max(1,Math.round((top-PB)/.52)),h=(top-PB)/n,e0=edge(z0),e1=edge(z1); bb(s.c,-x+.06,x-.06,y0,top-.02,z0+.05,z1-.05,cols===PO?MORT:MORT.map(v=>v*.55));
    for(let k=0;k<n;k++){ const a=PB+k*h+(k?.014:-.06),b=PB+(k+1)*h-.014,o=k%2?.045:0,za=e0?z0:z0+.02-o*.6,zb=e1?z1:z1-.02+o*.6,c=k%2?.34:-.34; bb(s.c,-x-o,c-.012,a,b,za,zb,shade(pick(cols),.05)); bb(s.c,c+.012,x+o,a,b,za,zb,shade(pick(cols),.05)); }
    if(cap) stonecap(s.c,x+.06,top,e0?z0:z0-.05,e1?z1:z1+.05); };
  // limestone blocks between two pier faces, three rows to a lift; courses: which lifts are in, cols: colour set
  const panels=(s,za,zb,courses=[0,1,2],{cols=WC,team=1}={})=>{ if(!courses.length) return; const top=Math.max(...courses)+1,H1=CW/3; bb(s.c,-PN+.045,PN-.045,PB,PB+top*CW-.03,za-.06,zb+.06,cols===WC?MORT:MORT.map(v=>v*.5));
    for(const j of courses) for(let r=0;r<3;r++){ const y0=PB+j*CW+r*H1,n=Math.max(1,Math.round((zb-za)/.72)),w=(zb-za)/n,o=(j*3+r)%2?.5:0; for(let i=-1;i<n;i++){ const a=Math.max(za,za+(i+o)*w),b=Math.min(zb,za+(i+1+o)*w); if(b-a<.1) continue; const d=R()*.045; bb(s.c,-PN-d,PN+d,y0+.015,y0+H1-.015,a+.015,b-.015,shade(pick(cols),.09)); } }
    if(team&&courses.includes(NC-1)){ const y=PT-.62; two(s.k,PN,PN+.07,y-.02,y+.3,za+.01,zb-.01); two(s.t,PN+.06,PN+.1,y+.03,y+.25,za+.04,zb-.04); } };
  // slate saddle on a stone string: two rows of slates a side and a zinc ridge
  const coping=(s,za,zb)=>{ bb(s.c,-CPX,CPX,PT,PT+.09,za,zb,shade([222,212,188],.05)); two(s.k,CPX-.03,CPX+.01,PT-.05,PT,za,zb); const X=CPX+.06,A=Math.atan2(.24,X),n=Math.max(2,Math.round((zb-za)/.4)),w=(zb-za)/n; for(const sd of [1,-1]) for(let r=0;r<2;r++) for(let i=r?-1:0;i<n;i++){ const a=Math.max(za,za+(i+r*.5)*w),b=Math.min(zb,za+(i+1+r*.5)*w); if(b-a<.06) continue; const t=r?.25:.74; s.c.push([at(GEO(X*.56,.05,b-a-.02),sd*X*t,PT+.1+.24*(1-t)+r*.02,(a+b)/2,0,0,-sd*A),shade(pick(SLT),.18)]); } bb(s.c,-.09,.09,PT+.3,PT+.39,za,zb,[150,158,163]); };
  // iron V bracket on the coping; barbed strands along both arms and one razor coil in the cradle
  const VX=.8, VY=CY+.3;
  const bracket=(s,z)=>{ bb(s.c,-.24,.24,CT+.08,CT+.2,z-.1,z+.1,IRONQ); for(const sd of [1,-1]) s.c.push([bg([sd*.08,CT+.1,z],[sd*VX,VY,z],.045,.045,4),IRONQ]); };
  const coil=(s,z0,z1)=>{ const n=Math.round((z1-z0)/.2); for(let i=0;i<n;i++) s.c.push([at(new THREE.TorusGeometry(CR,.018,4,14),0,CY+.04,z0+(i+.5)*(z1-z0)/n,(i%2?1:-1)*.24,0,0),shade(GV,.1)]);
    for(const sd of [1,-1]) for(const f of [.55,1]){ const x=sd*(.08+(VX-.08)*f),y=CT+(VY-CT)*f; s.c.push([bg([x,y,z0],[x,y,z1],.022,.022,4),SQ]); const k=Math.round((z1-z0)/.3); for(let i=0;i<k;i++) bb(s.c,x-.05,x+.05,y-.05,y+.05,z0+(i+.5)*(z1-z0)/k-.012,z0+(i+.5)*(z1-z0)/k+.012,SQ); } };
  // a fallen lump of masonry, [w,h,l] at p turned by r: burnt blocks round a core
  const lump=([w,h,l],p,r,cols)=>{ const L=[],a=Math.max(1,Math.round(w/.62)),b=Math.max(1,Math.round(h/.45)),c=Math.max(1,Math.round(l/.72)); L.push([at(GEO(w-.1,h-.1,l-.1),0,0,0),MORT.map(v=>v*.5)]); for(let i=0;i<a;i++) for(let j=0;j<b;j++) for(let k=0;k<c;k++){ if((i===0||i===a-1)&&(k===0||k===c-1)&&R()<.22) continue; L.push([at(GEO(w/a-.03,h/b-.03,l/c-.03),-w/2+(i+.5)*w/a,-h/2+(j+.5)*h/b,-l/2+(k+.5)*l/c),shade(pick(cols),.12)]); } const mt=new THREE.Matrix4().compose(new THREE.Vector3(...p),new THREE.Quaternion().setFromEuler(new THREE.Euler(...r)),new THREE.Vector3(1,1,1)); L.forEach(e=>e[0].applyMatrix4(mt)); return L; };
  return {lump,plinth,stonecap,post,panels,coping,bracket,coil,PO,WC,PL,SLT,MORT,IRONQ,two,edge};
};
// ---- end of the shared text ----

// Parts of the wall, written for one arm running along local Z, mirrored about x = 0.
const kit=H=>{
  const {bb,shade,pick,CONC,BURNT,GEO,at,THREE,PI,R,J,mesh,m,bg}=H;
  const M=masonry(H,HL), {plinth,post,panels,coping,bracket,coil,PO,PL,WC}=M, LG=M.IRONQ, WT=[222,226,226], DK=[60,66,72], GV=[170,178,182];
  const S=()=>({c:[],t:[],k:[],g:[]});
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };   // same part on both faces
  const edge=z=>Math.abs(Math.abs(z)-HL)<1e-6;
  // LED floodlight on a post, aimed out along the wall face, on both faces
  const lamp=(s,z,y=3.9,x=PX,sides=[1,-1],kitted=1)=>{ const one=(l,x0,x1,y0,y1,z0,z1,q)=>sides.forEach(sd=>sd>0?bb(l,x0,x1,y0,y1,z0,z1,q):bb(l,-x1,-x0,y0,y1,z0,z1,q));
    one(s.c,x,x+.05,y-.5,y+.3,z-.1,z+.1,DK); one(s.c,x+.05,x+.3,y,y+.3,z-.2,z+.2,LG); one(s.c,x+.02,x+.4,y+.3,y+.38,z-.28,z+.28,LG); one(s.g,x+.1,x+.28,y-.03,y,z-.16,z+.16,[255,226,160]); one(s.g,x+.3,x+.32,y+.04,y+.12,z-.16,z+.16,[255,226,160]);
    if(!kitted) return; one(s.c,x,x+.06,PB,y-.5,z+.12,z+.18,[150,156,160]); one(s.c,x,x+.12,PB+.5,PB+.9,z+.06,z+.24,[150,156,160]); one(s.c,x,x+.06,1.95,2.35,z-.24,z+.04,[34,74,56]); one(s.c,x+.05,x+.08,2.08,2.22,z-.19,z-.01,[242,232,206]); };
  // heap of broken panel pieces and chunks along the wall line, kept inside its box
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[140,128,106],[110,100,85],[162,149,124],[88,81,71]],ember=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.4?.5+R()*.7:.25+R()*.4,d=k<.4?.12+R()*.1:.2+R()*.3,l=k<.4?.5+R()*.6:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),shade(pick(cols),.3)]); if(R()<.18) s.c.push([bg([x-.3,y,z],[x+.2,y+.4,z+.2],.02,.02,4),[110,74,56]]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); }
    };
  const burn=(s,x0,x1,z0,z1,n=22)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  const board=(x,z,w=.7)=>{ const L=[]; [-w+.15,w-.15].forEach(o=>bb(L,x-.06,x+.06,0,1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,1.0,1.9,z-w,z+w,m.team); };   // small site board, in scale with a wall
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {LG,S,two,board,heap,burn,plinth,post,panels,coping,bracket,coil,lamp,turn,join,flush,M,WC,PO,PL,WT,DK,GV};
};

// one finished straight run with all its parts
const straight=(K,s)=>{ K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>K.post(s,a,b)); WALL_BAYS.forEach(([a,b],i)=>{ K.panels(s,a,b); K.coping(s,a,b); K.bracket(s,(a+b)/2); });
  K.coil(s,-HL,HL); K.lamp(s,0); };

registerBuilding({ id:'fr-wall', name:'Stone Wall', role:'Blocks movement, segments join in a line · 1 × 1 tile', dist:14, ty:2.6, seed:44,
build(H){ const K=kit(H),s=K.S(); straight(K,s); K.flush(s); },

// 1: plinth beam set, starter bars where the posts go, panels delivered on bearers
build1(H){ const {bb,shade,pick,CONC,PRIMER,bg}=H, K=kit(H), s=K.S();
  K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>{ bb(s.c,-PX,PX,PB-.08,PB+.12,a,b,[150,148,142]); for(const x of [-.6,-.2,.2,.6]) for(const z of [a+.1,b-.1]) if(Math.abs(Math.abs(z)-HL)>.05) s.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),[118,82,62]]); });
  // two panels lying on timber bearers beside the plinth, a third on the way
  // thick panels lie on timber bearers on the plinth top, the next one waits on the ground on the sunny side
  for(const z of [-1.5,1.5]) bb(s.c,-1.0,1.0,PB,PB+.14,z-.08,z+.08,[176,134,84]); for(let j=0;j<2;j++) for(let i=0;i<5;i++) for(const x of [-.48,.48]) bb(s.c,x-.45,x+.45,PB+.14+j*.36,PB+.48+j*.36,-1.95+i*.78+j*.08,-1.22+i*.78+j*.08-(i===4?.1:0),shade(pick(K.WC),.1));
  for(const z of [-1.2,1.2]) bb(s.c,1.3,2.3,0,.14,z-.08,z+.08,[176,134,84]); for(let i=0;i<4;i++) bb(s.c,1.34,2.26,.14,.5,-1.6+i*.8,-.86+i*.8,shade(pick(K.WC),.1));
  K.flush(s); K.board(-1.8,0); },

// 2: all posts up and propped, the bottom course and the first panel of the next one in
build2(H){ const {bb,bg,YEL}=H, K=kit(H), s=K.S();
  K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>K.post(s,a,b,POST,{cap:0})); K.panels(s,...WALL_BAYS[0],[0,1],{team:0}); K.panels(s,...WALL_BAYS[1],[0],{team:0});
  // raking props holding the posts until the panels lock them
  for(const sd of [1,-1]) for(const z of [-.05,.05]){ s.c.push([bg([sd*2.15,.12,z],[sd*(PX+.02),3.6,z],.05,.05,4),YEL]); bb(s.c,sd*2.15-.2,sd*2.15+.2,0,.12,z-.15,z+.15,[150,148,142]); }
  bb(s.c,-.7,.7,PB,PB+.14,1.2,2.1,[176,134,84]);
  K.flush(s); K.board(-1.8,-1.3,.55); },

// 3: closed in except the top course of one bay, coping going on, no coil or lamps yet, scaffold tower on the face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S();
  K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>K.post(s,a,b)); K.panels(s,...WALL_BAYS[0]); K.coping(s,...WALL_BAYS[0]); K.bracket(s,-1.2); K.panels(s,...WALL_BAYS[1],[0,1],{team:0});
  K.flush(s); scaffold(face('x',PLX),.35,2.35,4.2,.05); K.board(-1.8,-1.3,.55); },

// 1: just hit: posts snapped, the top courses blown out, panels fallen against the plinth, burnt
destroyed1(H){ const {bb,shade,pick,BURNT,rubble,scorch,at,GEO}=H, K=kit(H), s=K.S(), BP=[[136,124,104],[108,98,84],[150,138,116]];
  K.burn(s,-2.4,2.4,-2.4,2.4); K.plinth(s,-HL,HL,PB,[134,124,106]);
  K.post(s,-HL,-HL+PZ,4.4,{cap:0,cols:BP,trimq:[150,146,140]}); K.post(s,-PZ,PZ,3.1,{cap:0,cols:BP,trimq:[150,146,140]}); bb(s.c,-PX,0,3.1,3.6,-PZ,PZ,shade(BP[0],.1)); K.post(s,HL-PZ,HL,1.6,{cap:0,cols:BP,trimq:[150,146,140]});
  K.panels(s,...WALL_BAYS[0],[0,1],{cols:BP,team:0,anchors:0}); bb(s.c,-PN,PN,PB+2*CW,PB+2*CW+.7,-2.1,-1.0,shade(BP[1],.1)); bb(s.t,PN,PN+.03,PB+2*CW+.35,PB+2*CW+.55,-2.0,-1.3);
  K.panels(s,...WALL_BAYS[1],[0],{cols:BP,team:0,anchors:0});
  // one panel leaning on the plinth, one flat on the ground, a snapped post top
  s.c.push(...K.M.lump([.6,1.44,1.9],[1.55,1.0,1.25],[0,0,-.62],BP),...K.M.lump([1.44,.6,1.8],[-1.5,.6,1.1],[0,.2,.05],BP),...K.M.lump([1.6,.54,1.3],[-.6,PB+.3,-.7],[.1,.5,1.45],BP));
  K.heap(s,-2.3,2.3,-2.35,2.35,1.4,110,undefined,.08); K.flush(s); },

// 2: down to the plinth, stumps and a heap of broken panels, no team colour
destroyed2(H){ const {bb,shade,pick,BURNT,rubble,scorch,at,GEO}=H, K=kit(H), s=K.S(), BP=[[128,117,98],[104,95,81]];
  K.burn(s,-2.4,2.4,-2.4,2.4); K.plinth(s,-HL,HL,PB,[124,114,97]); WALL_POSTS.forEach(([a,b],i)=>K.post(s,a,b,[.95,.8,1.1][i],{cap:0,cols:BP,trimq:BP[0]}));
  s.c.push(...K.M.lump([1.44,.6,1.9],[-1.2,PB+.2,-.9],[.2,.3,.12],BP),...K.M.lump([1.3,.56,1.7],[1.25,PB+.1,.8],[-.15,-.4,-.1],BP));
  K.heap(s,-2.3,.2,-2.35,2.35,1.0,90); K.heap(s,-.3,2.3,-2.35,.6,.9,50); K.flush(s); }
});


// ---------- corner stages (the finished corner keeps its own code above the stages) ----------
const CC=PX+.06;                                // corner post half size
// one arm of the corner, written along -Z; turned=1 runs the same arm along +X
const carm=(K,fn,turned)=>{ const a=K.S(); fn(a); if(turned) K.turn(a,-Math.PI/2); return a; };
// corner plinth block, q: burnt colour
const cbase=(H,s,q)=>{ const {bb,shade,pick}=H; for(const [a,b] of [[-PLX,0],[0,PLX]]) for(const [c,d] of [[-PLX,0],[0,PLX]]){ bb(s.c,a+.012,b-.012,0,PB-.1,c+.012,d-.012,q?shade(q,.1):shade([164,154,134],.12)); bb(s.c,a?a-.03:a+.012,b?b+.03:b-.012,PB-.1,PB,c?c-.03:c+.012,d?d+.03:d-.012,q?shade(q,.1):shade([188,178,156],.06)); } bb(s.c,-PLX+.05,PLX-.05,0,PB-.05,-PLX+.05,PLX-.05,[84,76,62]); };
// corner pier cap: stone slab and a small slate roof, no higher than the wire
const K_SLT=[[78,86,98],[68,76,88],[88,96,108],[61,68,79]];
const ccap=(H,s,top)=>{ const C=CC+.1; H.bb(s.c,-C,C,top,top+.12,-C,C,[222,212,188]); const {at,GEO,shade,pick,PI}=H,E=C-.02,hh=.36,A=Math.atan2(hh,E),sl=Math.hypot(E,hh); for(let f=0;f<4;f++) for(let r=0;r<3;r++){ const t=(r+.5)/3,w=2*E*(1-r/3),n=Math.max(1,Math.round(w/.4)); for(let i=0;i<n;i++){ const g=at(GEO(sl/3+.05,.05,w/n-.02),E*(1-t),top+.15+hh*t,-w/2+(i+.5)*w/n,0,0,-A); g.rotateY(f*PI/2); s.c.push([g,shade(pick(K_SLT),.2)]); } } s.c.push([at(new H.THREE.ConeGeometry(.13,.3,6),0,top+.12+hh+.12,0),[150,158,163]]); };
// blind oval medallion with a stone rim on the faces of the corner pier
const cstars=H=>{ const {THREE,PI,mesh}=H,L=[]; for(let f=0;f<4;f++) for(const [r,d,q] of [[.62,.09,[232,223,201]],[.5,.12,[214,203,178]],[.4,.13,[86,94,106]]]){ const g=new THREE.CylinderGeometry(r,r,d,20); g.rotateX(PI/2); g.scale(1,1.32,1); g.translate(0,2.5,CC+.04+d/2); g.rotateY(f*PI/2); L.push([g,q]); } mesh(L); };
// square corner post up to top, with cap, white edge strips and the team bands of the finished post
const cpost=(H,K,s,top,{cap=1,team=0,q,tq}={})=>{ const {bb,shade,pick}=H,C=CC,n=Math.max(1,Math.round((top-PB)/.52)),h=(top-PB)/n; bb(s.c,-C+.06,C-.06,PB-.08,top-.02,-C+.06,C-.06,q?[60,54,44]:K.M.MORT);
  // courses of two stones, split along X and Z in turn
  for(let k=0;k<n;k++){ const a=PB+k*h+(k?.014:-.06),b=PB+(k+1)*h-.014,o=k%2?.07:0,c=k%4<2?.3:-.3; for(const [u,v] of [[-C-o,c-.012],[c+.012,C+o]]) k%2?bb(s.c,u,v,a,b,-C-o,C+o,shade(q||pick(K.PO),.12)):bb(s.c,-C-o,C+o,a,b,u,v,shade(q||pick(K.PO),.12)); }
  if(cap) ccap(H,s,top);
  if(team) for(const sd of [1,-1]){ { const D=C+.05; bb(s.k,-D-.01,D+.01,PT-.64,PT-.32,sd*D-.02,sd*D+.02); bb(s.t,-D+.06,D-.06,PT-.59,PT-.37,sd*D-.04,sd*D+.04); bb(s.k,sd*D-.02,sd*D+.02,PT-.64,PT-.32,-D-.01,D+.01); bb(s.t,sd*D-.04,sd*D+.04,PT-.59,PT-.37,-D+.06,D-.06); } } };
// small broken pieces lying on the +Z plinth ledge of the +X arm (the side the camera sees), x from x0 to x1
const ledge=(H,s,x0,x1,n,cols=[[140,128,106],[110,100,85],[162,149,124]])=>{ const {at,GEO,R,J,shade,pick}=H; for(let i=0;i<n;i++){ const w=.22+R()*.3,d=.1+R()*.14,l=.16+R()*.16,x=x0+(x1-x0)*(i+.5)/n+J(.08);
  s.c.push([at(GEO(w,d,l),x,PB+d*.4,PN+.12+R()*.4,J(.3),R()*3,J(.3)),shade(pick(cols),.3)]); } };

registerBuilding({ id:'fr-wall-corner', name:'Stone Wall Corner', role:'Joins two wall runs at a right angle · 1 × 1 tile', dist:15, ty:2.6, seed:53,
build(H){ const {bb}=H, K=kit(H), s=K.S(), C=PX+.06;
  // arm along -Z from the tile edge to the corner post, then the same arm turned to run along +X
  const arm=()=>{ const a=K.S(); K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ); K.panels(a,-HL+PZ,-C); K.coping(a,-HL+PZ,-C); K.bracket(a,(-HL+PZ-C)/2); K.coil(a,-HL,-C); return a; };
  K.join(s,arm()); const b=arm(); K.turn(b,-Math.PI/2); K.join(s,b);
  // square corner post on its own plinth block, taller cap, lamps on the two outer faces
  cbase(H,s); cpost(H,K,s,POST+.2,{team:1});
  const L=K.S(); K.lamp(L,0,3.9,C+.04,[-1],0); const L2=K.S(); K.lamp(L2,0,3.9,C+.04,[-1],0); K.turn(L2,Math.PI/2); K.join(L,L2); K.flush(s); K.flush(L); cstars(H);
},
// Stages follow the straight wall: the angle between the arms (x > 0, z < 0) is the work yard, so the board, the
// delivered panels, the props and the scaffold all stand there and nothing passes the finished corner's box.

// 1: plinths set, starter bars where the posts go, two panels delivered on bearers in the angle
build1(H){ const {bb,shade,pick,CONC,bg}=H, K=kit(H), s=K.S(), C=CC, RB=[118,82,62];
  const A=a=>{ K.plinth(a,-HL,-PLX); bb(a.c,-PX,PX,PB-.08,PB+.12,-HL,-HL+PZ,[150,148,142]); for(const x of [-.6,-.2,.2,.6]) for(const z of [-HL+.1,-HL+PZ-.1]) a.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),RB]); };
  K.join(s,carm(K,A)); K.join(s,carm(K,A,1)); cbase(H,s);
  bb(s.c,-C,C,PB-.08,PB+.12,-C,C,[150,148,142]); for(const x of [-C+.12,C-.12]) for(const z of [-C+.12,C-.12]) s.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),RB]);
  for(const x of [-.6,.6]) bb(s.c,x-.08,x+.08,PB+.12,PB+.26,-1.0,1.0,[176,134,84]); for(let j=0;j<2;j++) for(const x of [-.46,.46]) for(const z of [-.6,0,.6]) bb(s.c,x-.44,x+.44,PB+.26+j*.32,PB+.56+j*.32,z-.28,z+.28,shade(pick(K.WC),.1));
  K.flush(s); K.board(2.25,-1.8,.5); },

// 2: all posts up and propped from the angle, bottom course in, second course on the +X arm
build2(H){ const {bb,bg,YEL}=H, K=kit(H), s=K.S(), C=CC;
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ,POST,{cap:0}); K.panels(a,-HL+PZ,-C,[0],{team:0}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ,POST,{cap:0}); K.panels(a,-HL+PZ,-C,[0,1],{team:0}); },1));
  cbase(H,s); cpost(H,K,s,POST+.2,{cap:0});
  // a pair of raking props on the inside of the corner post, one foot pad, timber stacked by the -Z arm
  for(const o of [-.07,.07]) s.c.push([bg([1.85+o,.12,-1.85+o],[C+.05+o,3.6,-C-.05+o],.05,.05,4),YEL]); bb(s.c,1.6,2.1,0,.12,-2.1,-1.6,[150,148,142]);
  K.flush(s); K.board(2.25,-1.8,.5); },

// 3: +X arm finished with its team band, -Z arm two courses and no coping, scaffold on its inside face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S(), C=CC;
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ); K.panels(a,-HL+PZ,-C,[0,1],{team:0}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ); K.panels(a,-HL+PZ,-C); K.coping(a,-HL+PZ,-C); K.bracket(a,-1.35); },1));
  cbase(H,s); cpost(H,K,s,POST+.2,{team:1});
  K.flush(s); scaffold(face('x',PLX),-2.3,-1.3,4.2,.05); K.board(1.0,-1.75,.45); },

// 1: just hit: corner post snapped, the -Z arm down to one course, panels fallen into the angle, burnt
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO}=H, K=kit(H), s=K.S(), C=CC, BP=[[136,124,104],[108,98,84],[150,138,116]], BT=[150,146,140], PQ=[134,124,106];
  K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,1.6,{cap:0,cols:BP,trimq:BT}); K.panels(a,-HL+PZ,-C,[0],{cols:BP,team:0,anchors:0}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,3.1,{cap:0,cols:BP,trimq:BT}); K.panels(a,-HL+PZ,-C,[0,1],{cols:BP,team:0,anchors:0});
    bb(a.c,-PN,PN,PB+2*CW,PB+2*CW+.7,-1.75,-.9,shade(BP[1],.1)); bb(a.t,PN,PN+.03,PB+2*CW+.35,PB+2*CW+.55,-1.65,-1.05); },1));
  cbase(H,s,PQ); cpost(H,K,s,4.4,{cap:0,q:shade(BP[0],.08),tq:BT}); bb(s.c,-C,0,4.4,4.9,-C,C,shade(BP[0],.1));
  // one panel leaning off the +X arm, one broken half flat in the angle
  s.c.push(...K.M.lump([1.0,1.44,.6],[1.8,.75,-1.6],[-.62,0,0],BP),...K.M.lump([.8,.5,.7],[1.7,.25,-1.75],[0,.3,.05],BP));
  // the blown-out panels slumped into the angle and over the -Z arm, broken pieces on the +X arm's plinth ledge
  K.heap(s,1.2,2.3,-2.3,-1.2,1.1,24,undefined,.08); K.heap(s,-1.2,1.2,-2.35,-.6,1.4,30,undefined,.08); ledge(H,s,1.1,1.9,10);
  K.flush(s); },

// 2: down to the plinths, stumps and a heap of broken panels, no team colour
destroyed2(H){ const {shade,pick,BURNT,at,GEO}=H, K=kit(H), s=K.S(), BP=[[128,117,98],[104,95,81]], PQ=[124,114,97];
  K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,.95,{cap:0,cols:BP,trimq:BP[0]}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,.8,{cap:0,cols:BP,trimq:BP[0]}); },1));
  cbase(H,s,PQ); cpost(H,K,s,1.1,{cap:0,q:shade(BP[0],.08),tq:BP[0]});
  s.c.push(...K.M.lump([.8,.5,.8],[1.75,.3,-1.75],[.2,.3,.12],BP));
  K.heap(s,1.2,2.3,-2.3,-1.2,.8,20); K.heap(s,-1.2,1.2,-2.3,-.6,1.1,30); K.heap(s,.6,2.3,-1.0,1.0,1.0,30); ledge(H,s,1.1,1.9,8); K.flush(s); }
});
}
