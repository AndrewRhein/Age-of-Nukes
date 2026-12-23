// Reinforced wall (game id `reinforced`), 1 × 1 tile per segment. Replaces B-045 (straight) and B-055 (corner).
// Shape comes from the job: a heavier rampart than the concrete wall. A battered cast core on a wide toe, faced on both
// sides with bolted steel armour plates between H-beam pilasters, a steel cap with a railed walkway and a floodlight mast.
// Tiling: the wall runs along Z from -2.4 to +2.4 (one tile, ends flush) and is mirrored about x = 0, so both faces are
// the same. Each end carries half a pilaster and half a rail bay: two segments side by side make one whole, nothing doubles.
// The corner (`reinforced-corner`) is a square armoured pier at the centre with short arms out to the tile edge on -Z and +X.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const TOE=.72, TW=1.45;                         // toe plinth top and half width
const Y0=TOE, Y1=6.2, B0=1.24, T0=.7;          // battered core: from y0 (half width b0) to y1 (half width t0)
const hw=y=>B0+(y-Y0)*(T0-B0)/(Y1-Y0), LEAN=Math.atan((B0-T0)/(Y1-Y0));
const CAP=Y1+.26, RAIL=1.1;                     // top of the steel cap, rail height above it
const ROWS=4, RY0=Y0+.08, RY1=Y1-.1;            // armour plate rows
const PIL=[[-HL,0,.17],[0,.17,.17],[HL,.17,0]]; // pilasters: centre and half widths to -Z and +Z
const PIER=1.5, PH=7.3;                         // corner pier half size and height

const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,extrude}=H;
  const PLT=[[120,128,132],[112,120,125],[128,135,138],[106,114,119],[124,131,134]], PILQ=[74,82,90], CAPQ=[88,96,104], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const TOEQ=[[150,148,142],[142,140,134],[158,156,150]];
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
  const core=(s,z0,z1,top=Y1,q=[64,68,70],cols=PLT)=>{ const t=hw(top),e0=edge(z0),e1=edge(z1),a=e0?z0+.1:z0,b=e1?z1-.1:z1,g=new THREE.ExtrudeGeometry(new THREE.Shape([[-B0,Y0-.02],[B0,Y0-.02],[t,top],[-t,top]].map(p=>new THREE.Vector2(...p))),{depth:b-a,bevelEnabled:false}); g.translate(0,0,a); s.c.push([g,q]);
    const rh=(RY1-RY0)/ROWS; for(const [on,z] of [[e0,z0+.055],[e1,z1-.055]]) if(on) for(let j=0;j<ROWS;j++){ const y0=RY0+j*rh,y1=Math.min(top-.05,y0+rh); if(y1-y0<.3) break; const w=hw(y1)-.06; for(const sd of [1,-1]){ const qq=shade(pick(cols),.18); bb(s.c,sd>0?.03:-w,sd>0?w:-.03,y0+.035,y1-.035,z-.045,z+.045,qq); } } };
  // broken core: narrow slices cut to a ragged height hf(z), chunks on top
  const rag=(s,z0,z1,hf,q=[58,56,54])=>{ const n=Math.max(1,Math.round((z1-z0)/.38)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*w,top=Math.max(Y0+.15,hf(a+w/2)+J(.7)); core(s,a,a+w,top,shade(q,.25),[[84,86,88],[72,74,76]]);
      if(R()<.7&&i>0&&i<n-1) s.c.push([at(GEO(.4+R()*.4,.25+R()*.3,.3+R()*.25),J(hw(top)),top+.1,a+w/2,J(.6),R()*3,J(.6)),shade([92,88,84],.3)]); } };
  // armour plates between two pilaster faces; rows: which rows; skip(j,i) leaves a plate off
  const plates=(s,za,zb,{rows=[0,1,2,3],cols=PLT,skip=()=>0,team=1}={})=>{ const n=Math.max(1,Math.round((zb-za)/1.05)),w=(zb-za)/n,rh=(RY1-RY0)/ROWS;
    for(const j of rows) for(let i=0;i<n;i++){ if(skip(j,i)) continue; const y=RY0+(j+.5)*rh,a=za+i*w,q=shade(pick(cols),.18),o=R()*.025;
      onFace(s.c,y,rh-.07,a+.035,a+w-.035,.09,o,q);
      for(const f of [.32,.68]) onFace(s.c,y+rh*.5-.17,.07,a+w*f-.035,a+w*f+.035,.05,o+.09,q.map(v=>v*.62)); onFace(s.c,y-rh*.5+.17,.07,a+w*.5-.035,a+w*.5+.035,.05,o+.09,q.map(v=>v*.62)); }
    if(team&&rows.includes(ROWS-1)){ const y=RY1-.42; onFace(s.k,y,.3,za+.1,zb-.1,.03,.1); onFace(s.t,y,.2,za+.14,zb-.14,.03,.12); } };
  // H-beam pilaster on both faces from the toe to the cap; half on a tile edge
  const pilaster=(s,z,l,r,top=Y1,q=PILQ)=>{ const y=(Y0+top)/2,h=(top-Y0)/Math.cos(LEAN); onFace(s.c,y,h,z-Math.min(l,.04),z+Math.min(r,.04),.2,0,q); onFace(s.c,y,h,z-l,z+r,.06,.2,shade(q,.08));
    for(const sd of [1,-1]) bb(s.c,sd>0?B0-.05:-B0-.45,sd>0?B0+.45:-B0+.05,TOE,TOE+.06,z-l-.04*(l>0),z+r+.04*(r>0),[96,104,110]); };
  // steel cap with walkway grating and hand rails on both edges
  const cap=(s,z0,z1,{rails=1}={})=>{ bb(s.c,-T0-.14,T0+.14,Y1-.02,CAP,z0,z1,CAPQ); two(s.c,T0+.14,T0+.17,Y1+.04,CAP-.04,z0,z1,WT);
    const n=Math.round((z1-z0)/.3); for(let i=0;i<n;i++) bb(s.c,-.56,.56,CAP,CAP+.04,z0+i*(z1-z0)/n+.03,z0+(i+1)*(z1-z0)/n-.03,[70,76,80]);
    if(!rails) return; for(const x of [-.66,.66]){ for(const h of [.55,RAIL]) s.c.push([bg([x,CAP+h,z0],[x,CAP+h,z1],.035,.035,5),GV]); bb(s.c,x-.03,x+.03,CAP,CAP+.14,z0,z1,[222,170,44]);
      for(let z=Math.ceil((z0-.6)/1.2)*1.2+.6;z<z1;z+=1.2) if(z>z0+.02) s.c.push([bg([x,CAP,z],[x,CAP+RAIL,z],.035,.035,5),GV]); } };
  // floodlight mast on the walkway: two heads, one over each face
  const mast=(s,z,y0=CAP,h=2.3)=>{ s.c.push([bg([0,y0,z],[0,y0+h,z],.09,.07,8),WT]); bb(s.c,-.2,.2,y0,y0+.1,z-.2,z+.2,DK); bb(s.c,-.62,.62,y0+h-.08,y0+h+.04,z-.06,z+.06,DK);
    for(const sd of [1,-1]){ bb(s.c,sd*.5-.18,sd*.5+.18,y0+h-.36,y0+h-.08,z-.24,z+.24,DK); s.g.push([at(GEO(.05,.22,.4),sd*.69,y0+h-.24,z,0,0,sd*.5),[255,226,160]]); } bb(s.t,-.11,.11,y0+h-1.0,y0+h-.6,z-.11,z+.11); };
  const board=(x,z)=>{ const L=[]; [-.55,.55].forEach(o=>bb(L,x-.06,x+.06,0,1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,1.0,1.9,z-.7,z+.7,m.team); };
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[96,100,102],[84,86,88],[112,110,104],[74,72,70]],ember=0,y0=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.45?.5+R()*.6:.25+R()*.4,d=k<.45?.08+R()*.06:.2+R()*.3,l=k<.45?.5+R()*.5:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.45?shade(pick(PLT),.3).map(a=>a*.7):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); } };
  const burn=(s,x0,x1,z0,z1,n=24)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  // extruded cores come as [geometry,colour,z]; put them at their z before merging
  const fix=s=>{ for(const k in s) s[k].forEach(e=>{ if(e.length>2){ e[0].translate(0,0,e[2]); e.length=2; } }); };
  const flush=s=>{ fix(s); if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {S,two,onFace,toe,core,rag,plates,pilaster,cap,mast,board,heap,burn,turn,join,fix,flush,PLT,PILQ,DK,GV,WT,CAPQ};
};

registerBuilding({ id:'reinforced', name:'Reinforced Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17); K.plates(s,.17,HL-.17); K.cap(s,-HL,HL); K.mast(s,0);
  K.flush(s); },

// 1: toe cast, starter cage for the core, pilaster stubs, armour plates delivered on a pallet
build1(H){ const {bb,bg,shade,pick}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); PIL.forEach(([z,l,r])=>{ for(const sd of [1,-1]) bb(s.c,sd>0?B0-.1:-B0-.1,sd>0?B0+.1:-B0+.1,TOE,TOE+.5,z-l,z+r,K.PILQ); });
  for(let i=0;i<9;i++){ const z=-2.1+i*.525; for(const x of [-1.0,-.5,0,.5,1.0]) s.c.push([bg([x,TOE,z],[x*.9,TOE+.85,z],.025,.025,4),[118,82,62]]); }
  for(const x of [-1.05,1.05]) s.c.push([bg([x,TOE+.4,-2.2],[x,TOE+.4,2.2],.02,.02,4),[118,82,62]]);
  bb(s.c,1.75,2.3,0,.12,-1.4,1.4,[176,134,84]); for(let j=0;j<4;j++) bb(s.c,1.78,2.27,.12+j*.1,.2+j*.1,-1.3+j*.04,1.3-j*.04,shade(pick(K.PLT),.2));
  K.flush(s); K.board(-1.9,0); },

// 2: core cast to full height on one half, shuttered on the other, pilasters up, first plates on
build2(H){ const {bb,shade,pick,GEO}=H, K=kit(H), s=K.S(), PLY=[[196,154,98],[184,142,88],[206,166,110]];
  K.toe(s,-HL,HL); K.core(s,-HL,0); K.core(s,0,HL,3.9); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17,{rows:[0],team:0});
  // plywood shutters and walers on the half still being cast
  for(let i=0;i<4;i++) for(const sd of [1,-1]){ const z0=.2+i*.53; s.c.push([at2(H,GEO(.06,1.25,.5),sd*(hw(4.6)+.05),4.6,z0+.25,sd*LEAN),shade(pick(PLY),.2)]); }
  for(const y of [4.15,5.0]) K.onFace(s.c,y,.12,.2,2.3,.1,.1,[70,74,78]);
  K.flush(s); K.board(-1.95,-1.0); },

// 3: plates on except the top of one bay, cap going on, no rails or mast yet, scaffold on the sunny face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17); K.plates(s,.17,HL-.17,{rows:[0,1,2],skip:(j,i)=>j===2&&i===1,team:0});
  K.cap(s,-HL,0,{rails:0}); K.flush(s); scaffold(face('x',TW),.4,2.35,5.4,.05); K.board(-1.95,-1.0); },

// 1: just hit: plates blown off, the top torn open, a pilaster bent out, burnt
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[84,86,88],[72,74,76],[96,96,94]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[110,106,100]); K.rag(s,-HL,HL,z=>z<-.9?5.0:z<.7?3.2+Math.abs(z)*.6:4.4);
  K.pilaster(s,-HL,0,.17,4.6,[64,62,60]); K.pilaster(s,HL,.17,0,3.8,[64,62,60]);
  K.plates(s,-HL+.17,-.17,{rows:[0,1,2],cols:BP,skip:(j,i)=>j===2&&i===1,team:0}); K.plates(s,.17,HL-.17,{rows:[0,1],cols:BP,skip:(j,i)=>j===1&&i===0,team:0});
  // the middle pilaster bent outwards, plates lying at the foot, a scrap of team band
  s.c.push([bg([B0+.15,TOE,0],[2.0,2.6,.35],.12,.12,4),[64,62,60]],[bg([2.0,2.6,.35],[2.25,3.4,.9],.12,.12,4),[64,62,60]]);
  s.c.push([at(GEO(.09,1.25,1.0),1.6,.62,-1.4,.3,.2,-1.0),shade(pick(BP),.1)],[at(GEO(1.25,.09,1.0),-1.55,.06,1.3,0,.4,0),shade(pick(BP),.1)]);
  K.onFace(s.t,4.0,.2,-2.0,-1.3,.03,.1);
  K.heap(s,-2.2,2.2,-2.35,2.35,1.4,60,undefined,.08); K.flush(s); },

// 2: down to the toe and the stumps of the core, plates and a bent beam in the heap, no team colour
destroyed2(H){ const {shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[80,82,84],[70,72,74]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[104,100,94]); K.rag(s,-HL,HL,z=>.75+.2*Math.sin(z*2.1));
  s.c.push([bg([-.5,.85,-1.9],[.3,1.35,-.2],.12,.12,4),[64,62,60]],[bg([.3,1.35,-.2],[.6,.9,1.2],.12,.12,4),[64,62,60]],[at(GEO(1.2,.09,1.0),1.55,.25,-1.0,.15,.3,.1),shade(pick(BP),.1)]);
  K.heap(s,-2.2,2.2,-2.35,2.35,.8,50); K.heap(s,-1.0,1.0,-2.3,2.3,.55,40,undefined,0,.75); K.flush(s); }
});
// a geometry tilted on a battered face
function at2(H,g,x,y,z,rz){ return H.at(g,x,y,z,0,0,rz); }

registerBuilding({ id:'reinforced-corner', name:'Reinforced Wall Corner', role:'Armoured corner pier joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const {bb,shade,pick,bg}=H, K=kit(H), s=K.S(), P=PIER;
  // short arm along -Z from the tile edge to the pier, then the same arm turned to run along +X
  const arm=()=>{ const a=K.S(); K.toe(a,-HL,-P+.2); K.core(a,-HL,-P+.1); K.pilaster(a,-HL,0,.17); K.plates(a,-HL+.17,-P,{team:1}); K.cap(a,-HL,-P); return a; };
  K.join(s,arm()); const b=arm(); K.turn(b,-Math.PI/2); K.join(s,b);
  // square pier: toe, dark core, plates in rows on all four faces, corner angles, cap, rails and a lamp mast
  bb(s.c,-P-.12,P+.12,0,TOE,-P-.12,P+.12,[150,148,142]); bb(s.c,-P+.05,P-.05,TOE,PH,-P+.05,P-.05,[64,68,70]);
  const rh=(PH-.2-TOE-.08)/5; for(let f=0;f<4;f++){ const L=[]; for(let j=0;j<5;j++) for(let i=0;i<3;i++){ const y0=TOE+.08+j*rh,a=-P+i*P*2/3,q=shade(pick(K.PLT),.18),o=R2(H)*.025;
      bb(L,P,P+.09+o,y0+.035,y0+rh-.035,a+.04,a+P*2/3-.04,q); for(const t of [.3,.7]) bb(L,P+.09+o,P+.13+o,y0+rh-.22,y0+rh-.15,a+P*2/3*t-.035,a+P*2/3*t+.035,q.map(v=>v*.62)); }
    bb(L,P+.1,P+.14,PH-1.1,PH-.7,-P+.1,P-.1,[20,20,20]); const T=[]; bb(T,P+.13,P+.17,PH-1.04,PH-.76,-P+.15,P-.15); L.forEach(e=>e[0].rotateY(f*Math.PI/2)); T.forEach(e=>e[0].rotateY(f*Math.PI/2)); s.c.push(...L); s.t.push(...T); }
  for(const [x,z] of [[P,P],[-P,P],[P,-P],[-P,-P]]) bb(s.c,x-.12,x+.12,TOE,PH,z-.12,z+.12,K.PILQ);
  bb(s.c,-P-.16,P+.16,PH,PH+.28,-P-.16,P+.16,K.CAPQ); for(const sd of [1,-1]){ bb(s.c,-P-.16,P+.16,PH+.04,PH+.24,sd*(P+.16)-.015,sd*(P+.16)+.015,K.WT); bb(s.c,sd*(P+.16)-.015,sd*(P+.16)+.015,PH+.04,PH+.24,-P-.16,P+.16,K.WT); }
  const y=PH+.28; for(const sd of [1,-1]){ for(const h of [.55,RAIL]){ s.c.push([bg([sd*(P-.05),y+h,-P+.05],[sd*(P-.05),y+h,P-.05],.035,.035,5),K.GV],[bg([-P+.05,y+h,sd*(P-.05)],[P-.05,y+h,sd*(P-.05)],.035,.035,5),K.GV]); }
    for(const t of [-1,0,1]) s.c.push([bg([sd*(P-.05),y,t*(P-.05)],[sd*(P-.05),y+RAIL,t*(P-.05)],.035,.035,5),K.GV],[bg([t*(P-.05),y,sd*(P-.05)],[t*(P-.05),y+RAIL,sd*(P-.05)],.035,.035,5),K.GV]); }
  K.mast(s,0,y,2.8); const M=K.S(); K.mast(M,0,y,2.8); K.turn(M,Math.PI/2); s.g.push(...M.g);
  K.flush(s); }
});
function R2(H){ return H.R(); }
}
