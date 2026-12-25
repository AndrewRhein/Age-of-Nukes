// French reinforced wall (fr-reinforced), 1 × 1 tile per segment, and its corner tower (fr-reinforced-corner): same section, heights and joints.
// Kept: the wide toe, the battered core filling its tile, a pilaster every half tile (half a one at each tile edge), the walkway with its
// floodlight mast, the square corner pier both runs butt into, both faces alike.
// French: a Vauban rampart. Honey sandstone in large sloped blocks, toothed chains of pale limestone for pilasters, a round stone cordon under the
// parapet, broad merlons with sloping cast tops (three to a tile, the tile edges fall in the gaps), and a slate-capped sentry turret on the corner.
// fr-gate (gate.js) uses the same stone and merlons: change both together.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const TOE=.72, TW=2.35;                         // toe plinth top and half width
const Y0=TOE, Y1=6.2, B0=2.05, T0=1.3;         // battered core: from y0 (half width b0) to y1 (half width t0)
const hw=y=>B0+(y-Y0)*(T0-B0)/(Y1-Y0), LEAN=Math.atan((B0-T0)/(Y1-Y0));
const CAP=Y1+.26, RAIL=1.1;                     // top of the steel cap, rail height above it
const ROWS=4, RY0=Y0+.04, RY1=Y1-.1;           // four building lifts, as in the US wall
const CL=2, COURSES=ROWS*CL, CH=(RY1-RY0)/COURSES, GC=1;  // stone courses per lift, courses in all, course height, dark courses at the foot
const PIL=[[-HL,0,.24],[0,.24,.24],[HL,.24,0]]; // pilasters: centre and half widths to -Z and +Z
const PIER=2.2, PH=7.3;                         // corner pier half size and height

// ---- rampart parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together ----
const FORTC={PLT:[[204,178,136],[193,167,126],[213,189,149],[182,157,118],[200,173,132]], GRN:[[166,152,130],[154,141,120],[177,163,141],[143,131,112]], PALE:[[228,217,192],[219,207,181],[234,225,203]], CORE:[96,82,62], SLT:[[78,86,98],[68,76,88],[88,96,108],[61,68,79]]};
// broad parapet block standing on y at x,z: two courses of stone under a cast slab that slopes down to the outside. along: the face it shields runs along 'z' or 'x'
const rampart=(H,s,x,y,z,along='z',{w=1.02,h=1.42,d=.44,broken=0}={})=>{ const {THREE,GEO,PI,pick,shade}=H, o=(along==='x'?-Math.sign(z):Math.sign(x))||1, put=(g,q)=>{ if(along==='x') g.rotateY(PI/2); g.translate(x,y,z); s.c.push([g,q]); };
  const box=(a,b,c,e,f,g2,q)=>{ const g=GEO(b-a,e-c,g2-f); g.translate((a+b)/2,(c+e)/2,(f+g2)/2); put(g,q); }, h1=h*.62;
  box(-d/2+.03,d/2-.03,0,h1,-w/2+.03,w/2-.03,FORTC.CORE); for(let j=0;j<2;j++){ const c=j?0:.18*w; for(const [a,b] of [[-w/2,c-.012],[c+.012,w/2]]) box(-d/2,d/2,j*h1/2+.012,(j+1)*h1/2-.012,a,b,shade(pick(FORTC.PLT),.1)); } if(broken) return;
  const e=d/2+.05, P=[[-e,h1],[e,h1],[e,h1+(o>0?.12:h-h1)],[-e,h1+(o>0?h-h1:.12)]], g=new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p=>new THREE.Vector2(...p))),{depth:w+.06,bevelEnabled:false}); g.translate(0,0,-w/2-.03); put(g,shade(pick(FORTC.PALE),.05)); };
// ---- end of the shared text ----

const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,extrude}=H;
  const {PLT,GRN,PALE,CORE}=FORTC, CAPQ=[222,212,188], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const TOEQ=[[150,140,122],[140,130,113],[160,150,131]];
  const S=()=>({c:[],t:[],k:[],g:[]});
  const two=(l,x0,x1,y0,y1,z0,z1,q)=>{ bb(l,x0,x1,y0,y1,z0,z1,q); bb(l,-x1,-x0,y0,y1,z0,z1,q); };
  // a box lying on the battered face: centre height y, thickness d, standing off the face by o
  const onFace=(l,y,h,z0,z1,d,o,q)=>{ for(const sd of [1,-1]) l.push([at(GEO(d,h,z1-z0),sd*(hw(y)+o+d/2),y,(z0+z1)/2,0,0,sd*LEAN),q]); };
  const edge=z=>Math.abs(Math.abs(z)-HL)<1e-6;
  // toe plinth in blocks with a chamfered top
  const toe=(s,z0,z1,q)=>{ const n=Math.max(1,Math.round((z1-z0)/2.4)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*w,b=a+w,a1=edge(a)?a:a+.025,b1=edge(b)?b:b-.025,c=q||shade(pick(TOEQ),.08);
      bb(s.c,-TW,TW,0,TOE-.22,a1,b1,c); s.c.push([at(GEO(.32,.3,b1-a1),TW-.13,TOE-.13,(a1+b1)/2,0,0,.62),c],[at(GEO(.32,.3,b1-a1),-TW+.13,TOE-.13,(a1+b1)/2,0,0,-.62),c]); bb(s.c,-TW+.2,TW-.2,TOE-.24,TOE,a1,b1,c);
      if(!q) for(const z of [a+w*.25,b-w*.25]) two(s.c,TW,TW+.02,.1,.26,z-.16,z+.16,[44,44,44]); } };
  // battered cast core (shows only in the plate joints and at the top)
  // battered cast core; at a tile edge it stops short and the end is closed with armour plates (hidden once a neighbour joins)
  const core=(s,z0,z1,top=Y1,q=CORE,cols=PLT)=>{ const t=hw(top),e0=edge(z0),e1=edge(z1),a=e0?z0+.1:z0,b=e1?z1-.1:z1,nc=Math.max(1,Math.round((top-Y0)/.46)),ch=(top-Y0)/nc; for(let j=0;j<nc;j++){ const y0=Y0+j*ch-.02,y1=Y0+(j+1)*ch-.02-(j===nc-1?.04:0),w0=hw(y0+.02)-(j%2)*.03,w1=hw(y1)-(j%2)*.03,g=new THREE.ExtrudeGeometry(new THREE.Shape([[-w0,y0],[w0,y0],[w1,y1],[-w1,y1]].map(p=>new THREE.Vector2(...p))),{depth:b-a,bevelEnabled:false}); g.translate(0,0,a); s.c.push([g,shade(q,.3)]); }
    { const nx=5,nz=Math.max(1,Math.round((b-a)/.62)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(s.c,-t+i*2*t/nx+.03,-t+(i+1)*2*t/nx-.03,top-.07,top,a+j*(b-a)/nz+.02,a+(j+1)*(b-a)/nz-.02,shade(q.map(v=>v*1.3),.25)); }
    // the open ends (hidden once a neighbour joins): the same granite and stone courses as the faces
    for(const [on,z] of [[e0,z0+.055],[e1,z1-.055]]) if(on) for(let j=0;j<COURSES;j++){ const y0=RY0+j*CH,y1=Math.min(top-.03,y0+CH); if(y1-y0<.2) break; const w=hw(y1)-.03,g=j<GC,l=g?1.2:1.0,n=Math.max(2,Math.round(2*w/l)),bw=2*w/n,o=j%2?.5:0;
      for(let i=-1;i<n;i++){ const x0=Math.max(-w,-w+(i+o)*bw),x1=Math.min(w,-w+(i+1+o)*bw); if(x1-x0>.12) bb(s.c,x0+.025,x1-.025,y0+.025,y1-.025,z-.045,z+.045,shade(pick(g&&cols===PLT?GRN:cols),.2)); } } };
  // broken core: narrow slices cut to a ragged height hf(z), chunks on top
  const rag=(s,z0,z1,hf,q=[84,72,55])=>{ const n=Math.max(1,Math.round((z1-z0)/.38)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*w,top=Math.max(Y0+.15,hf(a+w/2)+J(.7)); core(s,a,a+w,top,shade(q,.25),[[126,109,82],[102,88,67]]);
      if(R()<.7&&i>0&&i<n-1) s.c.push([at(GEO(.4+R()*.4,.25+R()*.3,.3+R()*.25),J(hw(top)),top+.1,a+w/2,J(.6),R()*3,J(.6)),shade([140,122,95],.3)]); } };
  // stone courses on both battered faces between two pilasters; rows: which lifts are in; skip(j,i) leaves out a piece of a lift about a metre wide
  const plates=(s,za,zb,{rows=[0,1,2,3],cols=PLT,skip=()=>0,team=1}={})=>{ const n=Math.max(1,Math.round((zb-za)/1.05)),w=(zb-za)/n;
    for(const j of rows) for(let c=0;c<CL;c++){ const k=j*CL+c,g=k<GC,y=RY0+(k+.5)*CH,m2=Math.round((zb-za)/(g?1.1:.98)),e=(zb-za)/m2,o=k%2?.5:0;
      for(let i=-1;i<m2;i++){ const a=Math.max(za,za+(i+o)*e),b=Math.min(zb,za+(i+1+o)*e); if(b-a<.1||skip(j,Math.min(n-1,Math.floor(((a+b)/2-za)/w)))) continue; onFace(s.c,y,CH-.055,a+.028,b-.028,(g?.17:.08)+R()*.05,0,shade(pick(g&&cols===PLT?GRN:cols),.12)); } }
    if(team&&rows.includes(ROWS-1)){ const y=RY1-.42; onFace(s.k,y,.3,za+.02,zb-.02,.03,.1); onFace(s.t,y,.2,za+.04,zb-.04,.03,.12); onFace(s.c,y-.42,.2,za,zb,.15,0,[228,218,194]); } };
  // toothed limestone chain on both faces from the toe to the cap; half a one on a tile edge
  const pilaster=(s,z,l,r,top=Y1,q=0)=>{ const n=Math.max(1,Math.round((top-Y0)/CH)),h=(top-Y0)/n; onFace(s.c,(Y0+top)/2,(top-Y0)*.98,z-l*.97,z+r*.97,.15,0,q?q.map(v=>v*.6):CORE);
    for(let k=0;k<n;k++){ const t=k%2?.2:0; onFace(s.c,Y0+(k+.5)*h,h-.045,z-l-(l?t:0),z+r+(r?t:0),k<GC?.27:.2,0,shade(q||pick(k<GC?GRN:PALE),.08)); } };
  const merlon=(...a)=>rampart(H,...a);
  // pale stone cap on a round cordon, a stone walkway, merlons on both edges: three to a tile, the tile edge falls in a gap
  const cap=(s,z0,z1,{rails=1}={})=>{ bb(s.c,-T0-.14,T0+.14,Y1-.02,CAP,z0,z1,CAPQ); two(s.c,T0+.02,T0+.2,Y1+.1,CAP+.02,z0,z1,[232,223,201]);
    const n=Math.round((z1-z0)/.8); for(let i=0;i<n;i++) for(let j=0;j<3;j++) bb(s.c,-T0+.3+j*(2*T0-.6)/3+.02,-T0+.3+(j+1)*(2*T0-.6)/3-.02,CAP,CAP+.05,z0+i*(z1-z0)/n+.02,z0+(i+1)*(z1-z0)/n-.02,shade(pick([[176,170,156],[166,160,147],[186,180,166]]),.1));
    // the cordon: a round moulding of cast lengths right under the walkway
    const k=Math.max(1,Math.round((z1-z0)/.8)); for(let i=0;i<k;i++) for(const sd of [1,-1]) s.c.push([bg([sd*(T0+.12),Y1-.06,z0+i*(z1-z0)/k+(i?.012:0)],[sd*(T0+.12),Y1-.06,z0+(i+1)*(z1-z0)/k-(i<k-1?.012:0)],.17,.17,8),shade([226,215,190],.06)]);
    if(!rails) return; for(const z of [-1.6,0,1.6]) if(z>z0&&z<z1) for(const x of [-T0+.12,T0-.12]) merlon(s,x,CAP+.02,z,'z',{w:1.28,h:1.08,d:.52}); };
  // floodlight mast on the walkway: two heads, one over each face
  const mast=(s,z,y0=CAP,h=2.3)=>{ s.c.push([bg([0,y0,z],[0,y0+h,z],.09,.07,8),[54,68,62]]); bb(s.c,-.2,.2,y0,y0+.1,z-.2,z+.2,DK); bb(s.c,-.62,.62,y0+h-.08,y0+h+.04,z-.06,z+.06,DK);
    for(const sd of [1,-1]){ bb(s.c,sd*.5-.18,sd*.5+.18,y0+h-.36,y0+h-.08,z-.24,z+.24,DK); s.g.push([at(GEO(.05,.22,.4),sd*.69,y0+h-.24,z,0,0,sd*.5),[255,226,160]]); } bb(s.t,-.11,.11,y0+h-1.0,y0+h-.6,z-.11,z+.11); };
  const board=(x,z,y=TOE-.05)=>{ const L=[]; [-.55,.55].forEach(o=>bb(L,x-.06,x+.06,y,y+1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,y+1.0,y+1.9,z-.7,z+.7,m.team); };   // stands on the toe
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[142,122,92],[116,100,76],[160,140,108],[88,81,70],[176,166,145]],ember=0,y0=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.45?.5+R()*.6:.25+R()*.4,d=k<.45?.08+R()*.06:.2+R()*.3,l=k<.45?.5+R()*.5:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.45?shade(pick(PLT),.3).map(a=>a*.7):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); } };
  const burn=(s,x0,x1,z0,z1,n=24)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  // extruded cores come as [geometry,colour,z]; put them at their z before merging
  const fix=s=>{ for(const k in s) s[k].forEach(e=>{ if(e.length>2){ e[0].translate(0,0,e[2]); e.length=2; } }); };
  const flush=s=>{ fix(s); if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {PALE,CORE,merlon,GRN,S,two,onFace,toe,core,rag,plates,pilaster,cap,mast,board,heap,burn,turn,join,fix,flush,PLT,DK,GV,WT,CAPQ};
};

registerBuilding({ id:'fr-reinforced', name:'Rampart Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.24,-.24); K.plates(s,.24,HL-.24); K.cap(s,-HL,HL); K.mast(s,0);
  K.flush(s); },

// 1: toe cast, starter cage for the core, pilaster stubs, armour plates delivered on a pallet
build1(H){ const {bb,bg,shade,pick}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); PIL.forEach(([z,l,r])=>{ for(const sd of [1,-1]) bb(s.c,sd>0?B0-.1:-B0-.1,sd>0?B0+.1:-B0+.1,TOE,TOE+.5,z-l,z+r,K.PALE[0]); });
  for(let i=0;i<9;i++){ const z=-2.1+i*.525; for(const x of [-1.5,-1.0,-.5,0,.5,1.0,1.5]) s.c.push([bg([x,TOE,z],[x*.9,TOE+.85,z],.025,.025,4),[118,82,62]]); }
  for(const x of [-1.43,1.43]) s.c.push([bg([x,TOE+.4,-2.2],[x,TOE+.4,2.2],.02,.02,4),[118,82,62]]);
  bb(s.c,1.62,2.12,TOE,TOE+.12,-2.0,-.4,[176,134,84]); for(let j=0;j<4;j++) bb(s.c,1.64,2.1,TOE+.12+j*.1,TOE+.2+j*.1,-1.95+j*.04,-.45-j*.04,shade(pick(K.PLT),.2));
  K.flush(s); K.board(-2.2,.9); },

// 2: core cast to full height on one half, shuttered on the other, pilasters up, first plates on
build2(H){ const {bb,shade,pick,GEO}=H, K=kit(H), s=K.S(), PLY=[[196,154,98],[184,142,88],[206,166,110]];
  K.toe(s,-HL,HL); K.core(s,-HL,0); K.core(s,0,HL,3.9); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.24,-.24,{rows:[0],team:0});
  // plywood shutters and walers on the half still being cast
  for(let i=0;i<4;i++) for(const sd of [1,-1]){ const z0=.2+i*.53; s.c.push([at2(H,GEO(.06,1.25,.5),sd*(hw(4.6)+.05),4.6,z0+.25,sd*LEAN),shade(pick(PLY),.2)]); }
  for(const y of [4.15,5.0]) K.onFace(s.c,y,.12,.2,2.3,.1,.1,[70,74,78]);
  K.flush(s); K.board(-2.2,-1.0); },

// 3: plates on except the top of one bay, cap going on, no rails or mast yet, scaffold on the sunny face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.24,-.24); K.plates(s,.24,HL-.24,{rows:[0,1,2],skip:(j,i)=>j===2&&i===1,team:0});
  K.cap(s,-HL,0,{rails:0}); K.flush(s);
  // the scaffold stands on the core top over the bay still being plated, where the cap and rails go next
  const Y=Y1+.02; scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>H.bb(L,-.55+d0,-.55+d1,Y+y0,Y+y1,s0,s1,q)},.25,2.3,1.4,0); K.board(-2.2,-1.0); },

// 1: just hit: plates blown off, the top torn open, a pilaster bent out, burnt
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[134,116,88],[110,95,73],[150,131,101],[86,74,57]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[110,106,100]); K.rag(s,-HL,HL,z=>z<-.9?5.0:z<.7?3.2+Math.abs(z)*.6:4.4);
  K.pilaster(s,-HL,0,.24,4.6,[140,130,111]); K.pilaster(s,HL,.24,0,3.8,[140,130,111]);
  K.plates(s,-HL+.24,-.24,{rows:[0,1,2],cols:BP,skip:(j,i)=>j===2&&i===1,team:0}); K.plates(s,.24,HL-.24,{rows:[0,1],cols:BP,skip:(j,i)=>j===1&&i===0,team:0});
  // the middle pilaster bent outwards, plates lying at the foot, a scrap of team band
  s.c.push([bg([B0+.1,TOE,0],[2.3,2.6,.35],.12,.12,4),[64,62,60]],[bg([2.3,2.6,.35],[2.15,3.4,.9],.12,.12,4),[64,62,60]]);
  s.c.push([at(GEO(.34,.6,.9),2.05,1.55,-1.4,0,.2,-.4),shade(pick(BP),.1)],[at(GEO(.8,.4,.55),-1.75,1.25,1.3,0,.4,.5),shade(pick(BP),.1)]);
  K.onFace(s.t,4.0,.2,-2.0,-1.3,.03,.1);
  { const M=K.S(); K.merlon(M,0,0,0,'z',{w:1.2,h:1.08,d:.52}); M.c.forEach(e=>{ e[1]=e[1].map(v=>v*.62); e[0].rotateZ(1.35); e[0].rotateY(.5); e[0].translate(1.95,TOE+.35,-1.3); }); K.join(s,M); const N=K.S(); K.merlon(N,0,0,0,'z',{w:1.2,h:1.08,d:.52}); N.c.forEach(e=>{ e[1]=e[1].map(v=>v*.6); e[0].translate(hw(5.0)-.4,4.95,-1.7); }); K.join(s,N); }
  K.heap(s,-2.3,2.3,-2.35,2.35,1.5,80,undefined,.08,TOE-.1); K.flush(s); },

// 2: down to the toe and the stumps of the core, plates and a bent beam in the heap, no team colour
destroyed2(H){ const {shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[126,109,83],[104,90,69]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[104,100,94]); K.rag(s,-HL,HL,z=>.75+.2*Math.sin(z*2.1));
  s.c.push([bg([-.5,.85,-1.9],[.3,1.35,-.2],.12,.12,4),[64,62,60]],[bg([.3,1.35,-.2],[.6,.9,1.2],.12,.12,4),[64,62,60]],[at(GEO(.95,.4,.55),1.55,TOE+.3,-1.0,.15,.3,.1),shade(pick(BP),.1)]);
  K.heap(s,-2.3,2.3,-2.35,2.35,.8,70,undefined,0,TOE-.1); K.heap(s,-1.4,1.4,-2.3,2.3,.55,50,undefined,0,.75); K.flush(s); }
});
// a geometry tilted on a battered face
function at2(H,g,x,y,z,rz){ return H.at(g,x,y,z,0,0,rz); }


// ---------- corner: a square armoured bastion pier that fills the tile ----------
// The corner tower in parts. rows(f): stone lifts on face f (0 +X, 1 -Z, 2 -X, 3 +Z), skip(f,j,i) leaves a piece of a lift out,
// team: faces with the team band, ang: heights of the four corner angles, cap: the steel cap without rails
const PCOL=3;                                   // plate columns per pier face
const pier=(H,K,s,{toe=[150,140,122],core=PH,coreq=K.CORE,rows=()=>[0,1,2,3,4],skip=()=>0,cols=K.PLT,team=[],ang=[PH,PH,PH,PH],angq=0,cap=0}={})=>{ const {bb,shade,pick,R}=H,P=PIER,rh=(PH-.2-TOE-.08)/5,cw=2*P/PCOL;
  bb(s.c,-P-.12,P+.12,0,TOE-.2,-P-.12,P+.12,toe); bb(s.c,-P-.04,P+.04,TOE-.2,TOE,-P-.04,P+.04,shade(toe,.04));
  for(const sd of [1,-1]) for(const t of [-P*.55,P*.55]){ bb(s.c,sd*(P+.12)-.02,sd*(P+.12)+.02,.1,.26,t-.16,t+.16,[44,44,44]); bb(s.c,t-.16,t+.16,.1,.26,sd*(P+.12)-.02,sd*(P+.12)+.02,[44,44,44]); }
  if(core>TOE) bb(s.c,-P+.05,P-.05,TOE,core,-P+.05,P-.05,coreq);
  for(let f=0;f<4;f++){ const L=[],T=[]; for(const j of rows(f)) for(let c=0;c<CL;c++){ const k=j*CL+c,g=k<GC,ch=rh/CL,y0=TOE+.08+k*ch,n=g?4:5,e=2*P/n,o2=k%2?.5:0; for(let i=-1;i<n;i++){ const a=Math.max(-P,-P+(i+o2)*e),b=Math.min(P,-P+(i+1+o2)*e); if(b-a<.1||skip(f,j,Math.min(PCOL-1,Math.max(0,Math.floor(((a+b)/2+P)/cw))))) continue;
      bb(L,P-.02,P+(g?.16:.07)+R()*.045,y0+.028,y0+ch-.028,a+.028,b-.028,shade(pick(g&&cols===K.PLT?K.GRN:cols),.12)); } }
    // white band under the team strip
    if(team.includes(f)) bb(L,P,P+.17,PH-1.5,PH-1.26,-P,P,[228,218,194]);
    if(team.includes(f)){ bb(L,P+.1,P+.18,PH-1.1,PH-.7,-P+.1,P-.1,[20,20,20]); bb(T,P+.16,P+.21,PH-1.04,PH-.76,-P+.15,P-.15); }
    for(const e of [...L,...T]) e[0].rotateY(f*Math.PI/2); s.c.push(...L); s.t.push(...T); }
  [[P,P],[-P,P],[P,-P],[-P,-P]].forEach(([x,z],i)=>{ if(ang[i]>TOE){ const n=Math.max(1,Math.round((ang[i]-TOE)/.66)),e=(ang[i]-TOE)/n,sx=Math.sign(x),sz=Math.sign(z); for(let k=0;k<n;k++){ const a=k%2?.95:.5,b=k%2?.5:.95,o=.16; bb(s.c,Math.min(x+sx*o,x-sx*a),Math.max(x+sx*o,x-sx*a),TOE+k*e+.02,TOE+(k+1)*e-.02,Math.min(z+sz*o,z-sz*b),Math.max(z+sz*o,z-sz*b),shade(angq||pick(k<1?K.GRN:K.PALE),.08)); } } });
  if(cap){ bb(s.c,-P-.16,P+.16,PH,PH+.28,-P-.16,P+.16,K.CAPQ); { const n=5,e=2*(P+.05)/n; for(let i=0;i<n;i++) for(const sd of [1,-1]){ const a=-P-.05+i*e+.012,b=a+e-.024,c=sd*(P+.07); s.c.push([H.bg([a,PH-.08,c],[b,PH-.08,c],.16,.16,8),shade([226,215,190],.06)],[H.bg([c,PH-.08,a],[c,PH-.08,b],.16,.16,8),shade([226,215,190],.06)]); } } for(const sd of [1,-1]){ bb(s.c,-P-.16,P+.16,PH+.04,PH+.24,sd*(P+.16)-.015,sd*(P+.16)+.015,[232,223,201]); bb(s.c,sd*(P+.16)-.015,sd*(P+.16)+.015,PH+.04,PH+.24,-P-.16,P+.16,[232,223,201]); } } };
// merlons round the tower top and an eight-sided sentry turret (échauguette) with loopholes, a cornice and a slate dome
const CAB={r:1.2,h:1.6,rh:.95};
// the turret's stone drum in courses from y up, h high; every other side has a loophole or a lamp
const drum8=(H,K,s,y,h,cap=1)=>{ const {bb,shade,pick,PI,THREE,at}=H,L=[],G=[],r=CAB.r,ap=r*Math.cos(PI/8),w=r*Math.sin(PI/8),n=Math.max(1,Math.round(h/.42)),e=h/n; s.c.push([at(new THREE.CylinderGeometry(r-.05,r-.05,h,8).rotateY(PI/8),0,y+h/2,0),K.CORE]);
  for(let f=0;f<8;f++){ const A=[],W=[],slot=f%2===0; for(let j=0;j<n;j++){ const a=y+j*e+.012,b=y+(j+1)*e-.012,win=slot&&j>0&&j<n-1&&h>1.2; if(win) for(const t of [1,-1]) bb(A,ap-.12,ap+.06,a,b,Math.min(t*.12,t*w),Math.max(t*.12,t*w),shade(pick(K.PALE),.08)); else if(j%2) for(const t of [1,-1]) bb(A,ap-.12,ap+.06,a,b,Math.min(t*.01,t*(w+.02)),Math.max(t*.01,t*(w+.02)),shade(pick(K.PALE),.08)); else bb(A,ap-.12,ap+.06,a,b,-w-.02,w+.02,shade(pick(K.PALE),.08)); }
    if(cap){ bb(A,ap-.1,ap+.2,y+h-.02,y+h+.16,-w-.07,w+.07,[232,223,201]); if(!slot){ bb(A,ap+.04,ap+.3,y+h-.3,y+h-.18,-.18,.18,[54,68,62]); bb(W,ap+.08,ap+.27,y+h-.33,y+h-.3,-.14,.14,[255,226,160]); } }
    for(const g of [...A,...W]) g[0].rotateY(f*PI/4); L.push(...A); G.push(...W); } s.c.push(...L); s.g.push(...G); };
const pierTop=(H,K,s,{cabin=1}={})=>{ const {bb,mesh,m,shade,pick,at,GEO,THREE,PI}=H,P=PIER,y=PH+.28;
  for(const sd of [1,-1]) for(const t of [-1.5,0,1.5]){ K.merlon(s,sd*(P-.16),y,t,'z',{w:1.3,h:1.02,d:.5}); K.merlon(s,t,y,sd*(P-.16),'x',{w:1.3,h:1.02,d:.5}); }
  if(!cabin) return; const {r,h,rh}=CAB; drum8(H,K,s,y,h);
  // slate dome in lapped rows with a zinc knob
  const n=5,pr=t=>(r+.16)*Math.cos(t*PI/2*.94),yy=t=>y+h+.14+rh*Math.sin(t*PI/2*.94); for(let j=0;j<n;j++){ const a=j/n,b=(j+1)/n; for(let f=0;f<8;f++){ const A0=pr(a),A1=pr(b),k=Math.max(1,3-Math.floor(j*.6)),c=Math.cos(PI/8),t2=2*Math.tan(PI/8),l=Math.hypot((A0-A1)*c,yy(b)-yy(a)),an=Math.atan2(yy(b)-yy(a),(A0-A1)*c); for(let i=0;i<k;i++){ const wd=(A0+A1)/2*c*t2/k,g=at(GEO(l+.07,.06,wd+.02),(A0+A1)/2*c,(yy(a)+yy(b))/2,(i-(k-1)/2)*wd,0,0,-an); g.rotateY(f*PI/4); s.c.push([g,shade(pick(FORTC.SLT),.2)]); } } }
  s.c.push([at(new THREE.ConeGeometry(.12,.55,6),0,y+h+rh+.36,0),[150,158,163]],[at(new THREE.SphereGeometry(.13,8,6),0,y+h+rh+.2,0),[150,158,163]]); };
// broken pier core: a grid of columns cut to a ragged height hf(x,z), chunks on top
const pierRag=(H,s,hf,q=[84,72,55])=>{ const {bb,shade,at,GEO,R,J}=H,P=PIER,n=5,w=(2*P-.1)/n;
  for(let i=0;i<n;i++) for(let k=0;k<n;k++){ const x0=-P+.05+i*w,z0=-P+.05+k*w,top=Math.max(TOE+.3,hf(x0+w/2,z0+w/2)+J(.45)); bb(s.c,x0,x0+w,TOE,top,z0,z0+w,shade(q,.25));
    if(R()<.55) s.c.push([at(GEO(.35+R()*.3,.22+R()*.2,.3+R()*.25),x0+w/2+J(.15),top+.06,z0+w/2+J(.15),J(.5),R()*3,J(.5)),shade([140,122,95],.3)]); } };
// site board: on the toe slab before the core is cast, then bolted flat to the +X face of the pier
const cboard=(H,x=1.62,z=-1.62,w=.48,po=.38)=>{ const {bb,mesh,m}=H, L=[],T=[]; [-po,po].forEach(o=>bb(L,-.06,.06,TOE-.02,TOE+1.9,o-.06,o+.06,[222,226,226])); bb(T,-.06,.08,TOE+1.0,TOE+1.9,-w,w);
  for(const e of [...L,...T]){ e[0].rotateY(-Math.PI/4); e[0].translate(x,0,z); } mesh(L); mesh(T,m.team); };
const fboard=(H,x,z=-1.0,y=2.4)=>{ const {bb,mesh,m}=H, L=[]; bb(L,x,x+.05,y-.08,y+1.0,z-.78,z+.78,[222,226,226]); mesh(L); H.bx(x+.05,x+.09,y,y+.92,z-.7,z+.7,m.team); };

registerBuilding({ id:'fr-reinforced-corner', name:'Rampart Wall Corner', role:'Armoured bastion pier joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const K=kit(H), s=K.S();
  pier(H,K,s,{team:[0,1,2,3],cap:1}); pierTop(H,K,s); K.flush(s); },

// 1: toe slab cast, starter cage round the pier, corner angle stubs, plates on a pallet, the board on the slab
build1(H){ const {bb,bg,shade,pick}=H, K=kit(H), s=K.S(), P=PIER, RB=[118,82,62];
  pier(H,K,s,{core:0,rows:()=>[],ang:[TOE+.5,TOE+.5,TOE+.5,TOE+.5]});
  for(let i=0;i<9;i++){ const t=-(P-.3)+i*(P-.3)*2/8; for(const [x,z] of [[t,-(P-.3)],[t,P-.3],[-(P-.3),t],[P-.3,t]]) s.c.push([bg([x,TOE,z],[x*.94,TOE+.9,z*.94],.025,.025,4),RB]); }
  for(const sd of [1,-1]){ const e=(P-.3)*.97; s.c.push([bg([-e,TOE+.45,sd*e],[e,TOE+.45,sd*e],.02,.02,4),RB],[bg([sd*e,TOE+.45,-e],[sd*e,TOE+.45,e],.02,.02,4),RB]); }
  bb(s.c,-.7,.7,TOE,TOE+.12,-.85,.85,[176,134,84]); for(let j=0;j<4;j++) bb(s.c,-.65+j*.02,.65-j*.02,TOE+.12+j*.1,TOE+.2+j*.1,-.78+j*.03,.78-j*.03,shade(pick(K.PLT),.2));
  K.flush(s); cboard(H); },

// 2: core cast to the second lift with its first plates, shuttered above for the next lift, the board on the +X face
build2(H){ const {bb,shade,pick}=H, K=kit(H), s=K.S(), P=PIER, PLY=[[196,154,98],[184,142,88],[206,166,110]];
  pier(H,K,s,{core:4.6,rows:()=>[0,1],ang:[4.3,4.3,4.3,4.3]});
  // plywood shutters lapping the cast lift on all four faces, two rings of walers
  for(let f=0;f<4;f++){ const L=[],n=9; for(let i=0;i<n;i++) bb(L,P-.05,P+.01,4.3,5.9,-P+.06+i*(2*P-.12)/n,-P+.06+(i+1)*(2*P-.12)/n-.02,shade(pick(PLY),.2)); for(const y of [4.6,5.55]) bb(L,P+.01,P+.11,y,y+.14,-P+.02,P-.02,[70,74,78]);
    L.forEach(e=>e[0].rotateY(f*Math.PI/2)); s.c.push(...L); }
  K.flush(s); fboard(H,P+.13); },

// 3: capped, the top plate row still open on the +X and +Z faces, no rails or masts yet: a scaffold on the pier top
build3(H){ const {bb,scaffold,shade,pick}=H, K=kit(H), s=K.S(), P=PIER;
  pier(H,K,s,{rows:f=>f===0||f===3?[0,1,2,3]:[0,1,2,3,4],team:[1,2],cap:1});
  const Y=PH+.28; for(const t of [-1.5,0,1.5]){ K.merlon(s,-PIER+.16,Y,t,'z',{w:1.3,h:1.02,d:.5}); K.merlon(s,t,Y,-PIER+.16,'x',{w:1.3,h:1.02,d:.5}); }
  drum8(H,K,s,Y,.84,0);
  K.flush(s); scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>bb(L,.0+d0,.0+d1,Y+y0,Y+y1,s0,s1,q)},-.9,.9,1.4,0); fboard(H,P+.13); },

// 1: just hit: the pier torn down to a ragged stump, plates blown off, an angle bent out, burnt, plates on the heap
destroyed1(H){ const {bb,shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), P=PIER, BP=[[134,116,88],[110,95,73],[150,131,101],[86,74,57]], BQ=[156,151,141], TQ=[110,106,100];
  pier(H,K,s,{toe:TQ,core:0,rows:f=>f===1||f===2?[0,1,2]:[0,1],skip:(f,j,i)=>(f===0&&j===1&&i===2)||(f===3&&j===1&&i===0)||(f===2&&j===2&&i===1),cols:BP,ang:[2.0,4.9,3.7,5.5],angq:BQ});
  pierRag(H,s,(x,z)=>4.6-.8*(x+z)/P);
  // the +X/+Z angle bent along its face, a scrap of team band on the +Z face, plates lying on the heap
  s.c.push([bg([P,2.0,P],[P+.05,2.9,P-.55],.12,.12,4),BQ],[bg([P+.05,2.9,P-.55],[P-.1,3.4,P-1.05],.12,.12,4),BQ]);
  bb(s.k,-1.2,-.3,2.9,3.2,P+.12,P+.15); bb(s.t,-1.15,-.35,2.94,3.16,P+.14,P+.17);
  s.c.push([at(GEO(.9,.4,.5),1.4,2.75,1.2,.3,.6,.2),shade(pick(BP),.1)],[at(GEO(.8,.36,.5),-.8,3.6,1.5,-.2,.3,.25),shade(pick(BP),.1)]);
  K.heap(s,-2.2,2.2,-2.2,2.2,1.0,60,undefined,.08,2.2); K.flush(s); },

// 2: down to the toe and the stump of the core, a bent angle in the heap, no team colour
destroyed2(H){ const {shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), P=PIER, BP=[[126,109,83],[104,90,69]], TQ=[104,100,94];
  pier(H,K,s,{toe:TQ,core:0,rows:()=>[],ang:[0,0,0,0]}); pierRag(H,s,(x,z)=>1.05-.25*(x+z)/P);
  s.c.push([bg([-1.4,1.4,-.4],[.2,1.75,.5],.12,.12,4),[64,62,60]],[bg([.2,1.75,.5],[1.1,1.35,1.3],.12,.12,4),[64,62,60]],[at(GEO(.8,.36,.5),1.5,1.35,-1.5,.1,Math.PI/4,.15),shade(pick(BP),.1)]);
  K.heap(s,-2.25,2.25,-2.25,2.25,.7,70,undefined,0,1.0); K.flush(s); }
});
function R2(H){ return H.R(); }
}
