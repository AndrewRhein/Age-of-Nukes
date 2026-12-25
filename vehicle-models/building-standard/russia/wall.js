// Russian concrete wall (ru-wall), 1 × 1 tile per segment, and its corner (ru-wall-corner): the same section, posts, heights and joints as `wall`.
// Kept: plinth beam, posts every 2.4 m with half a post at each tile edge, stacked panels, coping, wire on top, the lamp, both faces alike.
// Russian: PO-2 fence panels (whitewashed concrete with raised diamonds in a frame), a granite-grey plinth, posts with pointed concrete caps,
// one razor coil between barbed strands on angled brackets, a green hooded lamp, red stars on the corner post.
// ru-wall-gate (gate.js) carries a copy of these parts: change both together.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const PB=.62, CW=1.5, NC=3, PT=PB+CW*NC;       // plinth top, panel course height, courses, top of the panels (5.12)
const CT=PT+.2, POST=PT+.44;                    // coping top, post top
const PX=.84, PZ=.36, PN=.56, PLX=1.2, CPX=.74; // post half depth (x) and half width (z), panel half thickness, plinth and coping half widths
const CY=CT+.5, CR=.3, CXO=.36;                // razor coil centre height, radius and offset either side of the middle
const NR=2;                                     // rows of diamonds in a panel course
const WALL_POSTS=[[-HL,-HL+PZ],[-PZ,PZ],[HL-PZ,HL]], WALL_BAYS=[[-HL+PZ,-PZ],[PZ,HL-PZ]];

// Parts of the wall, written for one arm running along local Z, mirrored about x = 0.
const kit=H=>{
  const {bb,shade,pick,CONC,BURNT,GEO,at,THREE,PI,R,J,mesh,m,bg}=H;
  const PO=[[192,191,184],[184,183,176],[198,197,191]], PL=[[108,110,108],[100,103,101],[115,117,114]], WC=[[178,177,168],[170,169,160],[186,185,176],[164,163,155]], LG=[70,96,78], WT=[222,226,226], DK=[60,66,72], GV=[170,178,182];
  const S=()=>({c:[],t:[],k:[],g:[]});
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };   // same part on both faces
  const edge=z=>Math.abs(Math.abs(z)-HL)<1e-6;
  // plinth beam in blocks, with a pale arris, drain slots and a dark bed joint
  const plinth=(s,z0,z1,h=PB,q)=>{ const n=Math.max(1,Math.round((z1-z0)/2.4)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*w,b=a+w,c=q||shade(pick(PL),.1);
      const a1=edge(a)?a:a+.02,b1=edge(b)?b:b-.02; bb(s.c,-PLX,PLX,0,h-.07,a1,b1,c); if(!q) bb(s.c,-PLX-.02,PLX+.02,h-.07,h,a1,b1,shade([134,136,133],.06)); bb(s.k,-PLX+.04,PLX-.04,0,h-.04,edge(a)?a+.05:a,edge(b)?b-.05:b);
      if(!q&&h>.3) for(const z of [a+w*.3,b-w*.3]) two(s.c,PLX,PLX+.02,.08,.24,z-.2,z+.2,[44,44,44]); } };
  // pointed concrete cap: a low ridge along the wall, so half a cap on a tile edge meets the other half
  const gablecap=(l,x,top,z0,z1,h=.26,q=[150,152,148])=>{ bb(l,-x,x,top,top+.07,z0,z1,q); const g=new THREE.ExtrudeGeometry(new THREE.Shape([[-x,0],[x,0],[.12,h],[-.12,h]].map(p=>new THREE.Vector2(...p))),{depth:z1-z0,bevelEnabled:false}); g.translate(0,top+.06,z0); l.push([g,shade(q,.06)]); };
  // raised diamond on both faces, centre y,z, half height hh, half width hz
  const diamond=(l,x,y,z,hh,hz,d,q)=>{ for(const sd of [1,-1]){ const g=new THREE.ConeGeometry(1,1,4,1); g.rotateZ(-sd*PI/2); g.scale(d,hh,hz); g.translate(sd*(x+d/2),y,z); l.push([g,q]); } };
  // cast H-post: pale edge trims on both faces (not on a tile edge, where the other half continues), steel cap
  const post=(s,z0,z1,top=POST,{cap=1,cols=PO,trimq=WT,x=PX}={})=>{ bb(s.c,-x,x,PB-.08,top,z0,z1,shade(pick(cols),.08));
    for(const z of [z0,z1]) if(!edge(z)){ const d=z===z0?.09:-.09; two(s.c,x,x+.04,PB,top-.14,Math.min(z,z+d),Math.max(z,z+d),trimq); }
    if(!edge(z0)&&!edge(z1)) two(s.c,x,x+.02,PB+.4,top-.5,(z0+z1)/2-.03,(z0+z1)/2+.03,[150,148,142]);    // cast groove down the face
    if(cap) gablecap(s.c,x+.05,top,edge(z0)?z0:z0-.05,edge(z1)?z1:z1+.05); };
  // stacked panels between two post faces; courses: which courses are in, cols: colour set
  const panels=(s,za,zb,courses=[0,1,2],{cols=WC,team=1,anchors=1}={})=>{ if(!courses.length) return; const top=Math.max(...courses)+1;
    bb(s.k,-PN+.04,PN-.04,PB,PB+top*CW-.02,za-.06,zb+.06);
    for(const j of courses){ const y0=PB+j*CW,q=shade(pick(cols),.16); bb(s.c,-PN,PN,y0+.03,y0+CW-.03,za+.03,zb-.03,q.map(a=>a*.72));
      // raised rim and two rows of diamonds in every course
      two(s.c,PN,PN+.05,y0+.03,y0+.11,za+.03,zb-.03,q); two(s.c,PN,PN+.05,y0+CW-.11,y0+CW-.03,za+.03,zb-.03,q);
      if(anchors){ const nz=Math.max(1,Math.round((zb-za)/.84)),w=(zb-za-.1)/nz,rows=j===NC-1?1:NR,h=(CW-.24)/NR; for(let a=0;a<nz;a++) for(let b=0;b<rows;b++) diamond(s.c,PN,y0+.12+(b+.5)*h,za+.05+(a+.5)*w,h*.49,w*.49,.17,shade(pick(cols),.06)); }
    }
    if(team&&courses.includes(NC-1)){ const y=PT-.62; two(s.k,PN,PN+.05,y-.02,y+.3,za+.03,zb-.03); two(s.t,PN+.04,PN+.08,y+.03,y+.25,za+.06,zb-.06); } };
  const coping=(s,za,zb)=>{ bb(s.c,-CPX,CPX,PT,CT,za,zb,shade([172,173,168],.06)); two(s.k,CPX-.03,CPX+.01,PT-.06,PT,za,zb); };
  // V bracket on the coping, arms leaning out over both faces; barbed strands along both arms and one razor coil in the cradle
  const VX=.8, VY=CY+.3, SQ=[150,156,158];
  const bracket=(s,z)=>{ bb(s.c,-.26,.26,CT,CT+.05,z-.12,z+.12,LG); for(const sd of [1,-1]) s.c.push([bg([sd*.08,CT+.02,z],[sd*VX,VY,z],.05,.05,4),LG]); };
  const coil=(s,z0,z1)=>{ const n=Math.round((z1-z0)/.2); for(let i=0;i<n;i++) s.c.push([at(new THREE.TorusGeometry(CR,.018,4,14),0,CY,z0+(i+.5)*(z1-z0)/n,(i%2?1:-1)*.24,0,0),shade(GV,.1)]);
    for(const sd of [1,-1]) for(const f of [.4,.7,1]){ const x=sd*(.08+(VX-.08)*f),y=CT+(VY-CT)*f; s.c.push([bg([x,y,z0],[x,y,z1],.022,.022,4),SQ]); const k=Math.round((z1-z0)/.3); for(let i=0;i<k;i++) bb(s.c,x-.05,x+.05,y-.05,y+.05,z0+(i+.5)*(z1-z0)/k-.012,z0+(i+.5)*(z1-z0)/k+.012,SQ); } };
  // LED floodlight on a post, aimed out along the wall face, on both faces
  const lamp=(s,z,y=3.9,x=PX,sides=[1,-1],kitted=1)=>{ const one=(l,x0,x1,y0,y1,z0,z1,q)=>sides.forEach(sd=>sd>0?bb(l,x0,x1,y0,y1,z0,z1,q):bb(l,-x1,-x0,y0,y1,z0,z1,q));
    one(s.c,x,x+.05,y-.5,y+.3,z-.1,z+.1,DK); one(s.c,x+.05,x+.3,y,y+.3,z-.2,z+.2,LG); one(s.c,x+.02,x+.4,y+.3,y+.38,z-.28,z+.28,LG); one(s.g,x+.1,x+.28,y-.03,y,z-.16,z+.16,[255,226,160]); one(s.g,x+.3,x+.32,y+.04,y+.12,z-.16,z+.16,[255,226,160]);
    if(!kitted) return; one(s.c,x,x+.06,PB,y-.5,z+.12,z+.18,[150,156,160]); one(s.c,x,x+.12,PB+.5,PB+.9,z+.06,z+.24,[150,156,160]); one(s.c,x,x+.03,1.9,2.4,z-.22,z+.06,[186,48,38]); one(s.c,x+.02,x+.04,2.1,2.2,z-.17,z+.01,[238,234,222]); };
  // heap of broken panel pieces and chunks along the wall line, kept inside its box
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[112,108,102],[96,92,88],[128,124,118],[84,80,76]],ember=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.4?.5+R()*.7:.25+R()*.4,d=k<.4?.12+R()*.1:.2+R()*.3,l=k<.4?.5+R()*.6:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),shade(pick(cols),.3)]); if(R()<.18) s.c.push([bg([x-.3,y,z],[x+.2,y+.4,z+.2],.02,.02,4),[110,74,56]]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); }
    };
  const burn=(s,x0,x1,z0,z1,n=22)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  const board=(x,z,w=.7)=>{ const L=[]; [-w+.15,w-.15].forEach(o=>bb(L,x-.06,x+.06,0,1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,1.0,1.9,z-w,z+w,m.team); };   // small site board, in scale with a wall
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {gablecap,LG,S,two,board,heap,burn,plinth,post,panels,coping,bracket,coil,lamp,turn,join,flush,PO,PL,WT,DK,GV};
};

// one finished straight run with all its parts
const straight=(K,s)=>{ K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>K.post(s,a,b)); WALL_BAYS.forEach(([a,b],i)=>{ K.panels(s,a,b); K.coping(s,a,b); K.bracket(s,(a+b)/2); });
  K.coil(s,-HL,HL); K.lamp(s,0); };

registerBuilding({ id:'ru-wall', name:'Concrete Wall', role:'Blocks movement, segments join in a line · 1 × 1 tile', dist:14, ty:2.6, seed:44,
build(H){ const K=kit(H),s=K.S(); straight(K,s); K.flush(s); },

// 1: plinth beam set, starter bars where the posts go, panels delivered on bearers
build1(H){ const {bb,shade,pick,CONC,PRIMER,bg}=H, K=kit(H), s=K.S();
  K.plinth(s,-HL,HL); WALL_POSTS.forEach(([a,b])=>{ bb(s.c,-PX,PX,PB-.08,PB+.12,a,b,[150,148,142]); for(const x of [-.6,-.2,.2,.6]) for(const z of [a+.1,b-.1]) if(Math.abs(Math.abs(z)-HL)>.05) s.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),[118,82,62]]); });
  // two panels lying on timber bearers beside the plinth, a third on the way
  // thick panels lie on timber bearers on the plinth top, the next one waits on the ground on the sunny side
  for(const z of [-1.5,1.5]) bb(s.c,-1.0,1.0,PB,PB+.14,z-.08,z+.08,[176,134,84]); for(let j=0;j<2;j++) bb(s.c,-.95+j*.05,.95-j*.05,PB+.14+j*.32,PB+.44+j*.32,-2.05+j*.06,2.05-j*.06,shade(pick(CONC),.16));
  for(const z of [-1.2,1.2]) bb(s.c,1.3,2.3,0,.14,z-.08,z+.08,[176,134,84]); bb(s.c,1.32,2.28,.14,.44,-1.6,1.6,shade(pick(CONC),.16));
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
destroyed1(H){ const {bb,shade,pick,BURNT,rubble,scorch,at,GEO}=H, K=kit(H), s=K.S(), BP=[[118,114,108],[100,96,92],[128,124,118]];
  K.burn(s,-2.4,2.4,-2.4,2.4); K.plinth(s,-HL,HL,PB,[120,116,110]);
  K.post(s,-HL,-HL+PZ,4.4,{cap:0,cols:BP,trimq:[150,146,140]}); K.post(s,-PZ,PZ,3.1,{cap:0,cols:BP,trimq:[150,146,140]}); bb(s.c,-PX,0,3.1,3.6,-PZ,PZ,shade(BP[0],.1)); K.post(s,HL-PZ,HL,1.6,{cap:0,cols:BP,trimq:[150,146,140]});
  K.panels(s,...WALL_BAYS[0],[0,1],{cols:BP,team:0,anchors:0}); bb(s.c,-PN,PN,PB+2*CW,PB+2*CW+.7,-2.1,-1.0,shade(BP[1],.1)); bb(s.t,PN,PN+.03,PB+2*CW+.35,PB+2*CW+.55,-2.0,-1.3);
  K.panels(s,...WALL_BAYS[1],[0],{cols:BP,team:0,anchors:0});
  // one panel leaning on the plinth, one flat on the ground, a snapped post top
  s.c.push([at(GEO(.6,1.44,1.9),1.55,1.0,1.25,0,0,-.62),shade(pick(BURNT),.1)],[at(GEO(1.44,.6,1.8),-1.5,.6,1.1,0,.2,.05),shade(pick(BURNT),.1)],[at(GEO(1.6,.54,1.3),-.6,PB+.3,-.7,.1,.5,1.45),shade(BP[0],.1)]);
  K.heap(s,-2.3,2.3,-2.35,2.35,1.4,110,undefined,.08); K.flush(s); },

// 2: down to the plinth, stumps and a heap of broken panels, no team colour
destroyed2(H){ const {bb,shade,pick,BURNT,rubble,scorch,at,GEO}=H, K=kit(H), s=K.S(), BP=[[110,106,100],[96,92,88]];
  K.burn(s,-2.4,2.4,-2.4,2.4); K.plinth(s,-HL,HL,PB,[112,108,102]); WALL_POSTS.forEach(([a,b],i)=>K.post(s,a,b,[.95,.8,1.1][i],{cap:0,cols:BP,trimq:BP[0]}));
  s.c.push([at(GEO(1.44,.6,1.9),-1.2,PB+.2,-.9,.2,.3,.12),shade(pick(BURNT),.1)],[at(GEO(1.3,.56,1.7),1.25,PB+.1,.8,-.15,-.4,-.1),shade(pick(BURNT),.1)]);
  K.heap(s,-2.3,.2,-2.35,2.35,1.0,90); K.heap(s,-.3,2.3,-2.35,.6,.9,50); K.flush(s); }
});


// ---------- corner stages (the finished corner keeps its own code above the stages) ----------
const CC=PX+.06;                                // corner post half size
// one arm of the corner, written along -Z; turned=1 runs the same arm along +X
const carm=(K,fn,turned)=>{ const a=K.S(); fn(a); if(turned) K.turn(a,-Math.PI/2); return a; };
// corner plinth block, q: burnt colour
const cbase=(H,s,q)=>{ H.bb(s.c,-PLX,PLX,0,PB-.07,-PLX,PLX,q||[108,110,108]); H.bb(s.c,-PLX-.02,PLX+.02,PB-.07,PB,-PLX-.02,PLX+.02,q?H.shade(q,.05):[134,136,133]); };
// pyramid cap of the corner post, no higher than the wire
const ccap=(H,s,top)=>{ const {bb,at,THREE,PI}=H,C=CC+.08,g=new THREE.CylinderGeometry(.1,C*Math.SQRT2,.46,4); g.rotateY(PI/4); bb(s.c,-C,C,top,top+.1,-C,C,[150,152,148]); g.translate(0,top+.33,0); s.c.push([g,[164,166,161]]); };
// red star with a pale rim on all four faces of the corner post
const cstars=H=>{ const {THREE,PI,mesh}=H,L=[],pts=r=>[...Array(10)].map((_,i)=>{ const t=i/10*2*PI,q=i%2?r*.42:r; return new THREE.Vector2(Math.sin(t)*q,Math.cos(t)*q); });
  for(let f=0;f<4;f++) for(const [r,d,q] of [[.78,.05,[238,230,208]],[.64,.09,[186,40,32]]]){ const g=new THREE.ExtrudeGeometry(new THREE.Shape(pts(r)),{depth:d,bevelEnabled:false}); g.translate(0,2.45,CC); g.rotateY(f*PI/2); L.push([g,q]); } mesh(L); };
// square corner post up to top, with cap, white edge strips and the team bands of the finished post
const cpost=(H,K,s,top,{cap=1,team=0,q=[203,202,196],tq=K.WT}={})=>{ const {bb}=H,C=CC; bb(s.c,-C,C,PB-.08,top,-C,C,q);
  if(cap) ccap(H,s,top);
  for(const [x,z] of [[C,C],[-C,C],[C,-C],[-C,-C]]) bb(s.c,x-.05,x+.05,PB,top-.1,z-.05,z+.05,tq);
  if(team) for(const sd of [1,-1]){ bb(s.k,-C-.02,C+.02,PT-.64,PT-.32,sd*C-.02,sd*C+.02); bb(s.t,-C+.08,C-.08,PT-.59,PT-.37,sd*C-.035,sd*C+.035); bb(s.k,sd*C-.02,sd*C+.02,PT-.64,PT-.32,-C-.02,C+.02); bb(s.t,sd*C-.035,sd*C+.035,PT-.59,PT-.37,-C+.08,C-.08); } };
// small broken pieces lying on the +Z plinth ledge of the +X arm (the side the camera sees), x from x0 to x1
const ledge=(H,s,x0,x1,n,cols=[[112,108,102],[96,92,88],[128,124,118]])=>{ const {at,GEO,R,J,shade,pick}=H; for(let i=0;i<n;i++){ const w=.22+R()*.3,d=.1+R()*.14,l=.16+R()*.16,x=x0+(x1-x0)*(i+.5)/n+J(.08);
  s.c.push([at(GEO(w,d,l),x,PB+d*.4,PN+.12+R()*.4,J(.3),R()*3,J(.3)),shade(pick(cols),.3)]); } };

registerBuilding({ id:'ru-wall-corner', name:'Concrete Wall Corner', role:'Joins two wall runs at a right angle · 1 × 1 tile', dist:15, ty:2.6, seed:53,
build(H){ const {bb}=H, K=kit(H), s=K.S(), C=PX+.06;
  // arm along -Z from the tile edge to the corner post, then the same arm turned to run along +X
  const arm=()=>{ const a=K.S(); K.plinth(a,-HL,-PLX); K.post(a,-HL,-HL+PZ); K.panels(a,-HL+PZ,-C); K.coping(a,-HL+PZ,-C); K.bracket(a,(-HL+PZ-C)/2); K.coil(a,-HL,-C); return a; };
  K.join(s,arm()); const b=arm(); K.turn(b,-Math.PI/2); K.join(s,b);
  // square corner post on its own plinth block, taller cap, lamps on the two outer faces
  bb(s.c,-PLX,PLX,0,PB-.07,-PLX,PLX,[108,110,108]); bb(s.c,-PLX-.02,PLX+.02,PB-.07,PB,-PLX-.02,PLX+.02,[134,136,133]);
  bb(s.c,-C,C,PB-.08,POST+.2,-C,C,[203,202,196]); ccap(H,s,POST+.2);
  for(const [x,z] of [[C,C],[-C,C],[C,-C],[-C,-C]]) bb(s.c,x-.05,x+.05,PB,POST+.1,z-.05,z+.05,K.WT);
  for(const sd of [1,-1]){ bb(s.k,-C-.02,C+.02,PT-.64,PT-.32,sd*C-.02,sd*C+.02); bb(s.t,-C+.08,C-.08,PT-.59,PT-.37,sd*C-.035,sd*C+.035); bb(s.k,sd*C-.02,sd*C+.02,PT-.64,PT-.32,-C-.02,C+.02); bb(s.t,sd*C-.035,sd*C+.035,PT-.59,PT-.37,-C+.08,C-.08); }
  const L=K.S(); K.lamp(L,0,3.9,C,[-1],0); const L2=K.S(); K.lamp(L2,0,3.9,C,[-1],0); K.turn(L2,Math.PI/2); K.join(L,L2); K.flush(s); K.flush(L); cstars(H);
},
// Stages follow the straight wall: the angle between the arms (x > 0, z < 0) is the work yard, so the board, the
// delivered panels, the props and the scaffold all stand there and nothing passes the finished corner's box.

// 1: plinths set, starter bars where the posts go, two panels delivered on bearers in the angle
build1(H){ const {bb,shade,pick,CONC,bg}=H, K=kit(H), s=K.S(), C=CC, RB=[118,82,62];
  const A=a=>{ K.plinth(a,-HL,-PLX); bb(a.c,-PX,PX,PB-.08,PB+.12,-HL,-HL+PZ,[150,148,142]); for(const x of [-.6,-.2,.2,.6]) for(const z of [-HL+.1,-HL+PZ-.1]) a.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),RB]); };
  K.join(s,carm(K,A)); K.join(s,carm(K,A,1)); cbase(H,s);
  bb(s.c,-C,C,PB-.08,PB+.12,-C,C,[150,148,142]); for(const x of [-C+.12,C-.12]) for(const z of [-C+.12,C-.12]) s.c.push([bg([x,PB,z],[x,PB+.75,z],.025,.025,4),RB]);
  for(const x of [-.6,.6]) bb(s.c,x-.08,x+.08,PB+.12,PB+.26,-1.0,1.0,[176,134,84]); for(let j=0;j<2;j++) bb(s.c,-.95+j*.04,.95-j*.04,PB+.26+j*.3,PB+.56+j*.3,-.95+j*.04,.95-j*.04,shade(pick(CONC),.16));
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
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO}=H, K=kit(H), s=K.S(), C=CC, BP=[[118,114,108],[100,96,92],[128,124,118]], BT=[150,146,140], PQ=[120,116,110];
  K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,1.6,{cap:0,cols:BP,trimq:BT}); K.panels(a,-HL+PZ,-C,[0],{cols:BP,team:0,anchors:0}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,3.1,{cap:0,cols:BP,trimq:BT}); K.panels(a,-HL+PZ,-C,[0,1],{cols:BP,team:0,anchors:0});
    bb(a.c,-PN,PN,PB+2*CW,PB+2*CW+.7,-1.75,-.9,shade(BP[1],.1)); bb(a.t,PN,PN+.03,PB+2*CW+.35,PB+2*CW+.55,-1.65,-1.05); },1));
  cbase(H,s,PQ); cpost(H,K,s,4.4,{cap:0,q:shade(BP[0],.08),tq:BT}); bb(s.c,-C,0,4.4,4.9,-C,C,shade(BP[0],.1));
  // one panel leaning off the +X arm, one broken half flat in the angle
  s.c.push([at(GEO(1.0,1.44,.6),1.8,.75,-1.6,-.62,0,0),shade(pick(BURNT),.1)],[at(GEO(.8,.5,.7),1.8,.25,-1.95,0,.3,.05),shade(pick(BURNT),.1)]);
  // the blown-out panels slumped into the angle and over the -Z arm, broken pieces on the +X arm's plinth ledge
  K.heap(s,1.2,2.3,-2.3,-1.2,1.1,24,undefined,.08); K.heap(s,-1.2,1.2,-2.35,-.6,1.4,30,undefined,.08); ledge(H,s,1.1,1.9,10);
  K.flush(s); },

// 2: down to the plinths, stumps and a heap of broken panels, no team colour
destroyed2(H){ const {shade,pick,BURNT,at,GEO}=H, K=kit(H), s=K.S(), BP=[[110,106,100],[96,92,88]], PQ=[112,108,102];
  K.burn(s,-1.2,2.4,-2.4,1.2);
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,.95,{cap:0,cols:BP,trimq:BP[0]}); }));
  K.join(s,carm(K,a=>{ K.plinth(a,-HL,-PLX,PB,PQ); K.post(a,-HL,-HL+PZ,.8,{cap:0,cols:BP,trimq:BP[0]}); },1));
  cbase(H,s,PQ); cpost(H,K,s,1.1,{cap:0,q:shade(BP[0],.08),tq:BP[0]});
  s.c.push([at(GEO(.8,.5,.8),1.75,.3,-1.75,.2,.3,.12),shade(pick(BURNT),.1)]);
  K.heap(s,1.2,2.3,-2.3,-1.2,.8,20); K.heap(s,-1.2,1.2,-2.3,-.6,1.1,30); K.heap(s,.6,2.3,-1.0,1.0,1.0,30); ledge(H,s,1.1,1.9,8); K.flush(s); }
});
}
