// Chinese reinforced wall (cn-reinforced), 1 × 1 tile per segment, and its corner (cn-reinforced-corner): the same section, heights and joints as `reinforced`.
// Kept: wide toe, battered core, steel H-beam pilasters with half a pilaster at each tile edge, a row of bolted armour, walkway on top, floodlight mast;
// the corner is a square armoured bastion pier that fills its tile.
// Chinese: a modern Great Wall. Big dressed stone blocks in courses with one belt of steel armour under the top, a projecting pale string course, and
// brick battlements with arrow slits along both edges in place of the rails, as high as the rails were. The battlements are spaced so that an opening
// falls on every tile edge. cn-gate (gate.js) carries a copy of the stone and battlement colours: change both together.
{
// ---------- shared by every state (metres) ----------
const HL=2.4;                                   // half the segment length; ends at z = ±2.4
const TOE=.72, TW=2.35;                         // toe plinth top and half width
const Y0=TOE, Y1=6.2, B0=2.05, T0=1.3;         // battered core: from y0 (half width b0) to y1 (half width t0)
const hw=y=>B0+(y-Y0)*(T0-B0)/(Y1-Y0), LEAN=Math.atan((B0-T0)/(Y1-Y0));
const CAP=Y1+.26, RAIL=1.1;                     // top of the steel cap, rail height above it
const ROWS=4, RY0=Y0+.08, RY1=Y1-.1;            // armour plate rows
const PIL=[[-HL,0,.17],[0,.17,.17],[HL,.17,0]]; // pilasters: centre and half widths to -Z and +Z
const PIER=2.2, PH=7.3;                         // corner pier half size and height

const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,extrude}=H;
  const STN=[[158,151,135],[148,142,127],[168,161,144],[140,134,121],[163,154,136]], BRK=[[132,132,126],[122,123,118],[142,141,134],[114,116,112]], CAPS=[196,189,172], MORT=[104,99,88];
  const PLT=[[120,128,132],[112,120,125],[128,135,138],[106,114,119],[124,131,134]], PILQ=[74,82,90], CAPQ=[182,175,158], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const TOEQ=[[132,129,122],[124,121,115],[140,136,129]];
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
  const core=(s,z0,z1,top=Y1,q=MORT,cols=STN)=>{ const t=hw(top),e0=edge(z0),e1=edge(z1),a=e0?z0+.1:z0,b=e1?z1-.1:z1,g=new THREE.ExtrudeGeometry(new THREE.Shape([[-B0,Y0-.02],[B0,Y0-.02],[t,top],[-t,top]].map(p=>new THREE.Vector2(...p))),{depth:b-a,bevelEnabled:false}); g.translate(0,0,a); s.c.push([g,q]);
    const rh=(RY1-RY0)/ROWS; for(const [on,z] of [[e0,z0+.055],[e1,z1-.055]]) if(on) for(let j=0;j<ROWS;j++){ const y0=RY0+j*rh,y1=Math.min(top-.05,y0+rh); if(y1-y0<.3) break; const w=hw(y1)-.06; for(const sd of [1,-1]){ const qq=shade(pick(cols),.18); bb(s.c,sd>0?.03:-w,sd>0?w:-.03,y0+.035,y1-.035,z-.045,z+.045,qq); } } };
  // broken core: narrow slices cut to a ragged height hf(z), chunks on top
  const rag=(s,z0,z1,hf,q=[58,56,54])=>{ const n=Math.max(1,Math.round((z1-z0)/.38)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const a=z0+i*w,top=Math.max(Y0+.15,hf(a+w/2)+J(.7)); core(s,a,a+w,top,shade(q,.25),[[84,86,88],[72,74,76]]);
      if(R()<.7&&i>0&&i<n-1) s.c.push([at(GEO(.4+R()*.4,.25+R()*.3,.3+R()*.25),J(hw(top)),top+.1,a+w/2,J(.6),R()*3,J(.6)),shade([92,88,84],.3)]); } };
  // armour plates between two pilaster faces; rows: which rows; skip(j,i) leaves a plate off
  const plates=(s,za,zb,{rows=[0,1,2,3],cols=PLT,skip=()=>0,team=1}={})=>{ const n=Math.max(1,Math.round((zb-za)/1.05)),w=(zb-za)/n,rh=(RY1-RY0)/ROWS;
    const burnt=cols!==PLT, sc=burnt?cols:STN;
    // dressed stone: two courses in every row, laid in bond
    for(const j of rows) if(j<ROWS-1) for(let k=0;k<2;k++){ const h=rh/2,y=RY0+j*rh+(k+.5)*h,o=(j*2+k)%2?w/2:0; for(let i=0;i<=n;i++){ const a=Math.max(za,za+i*w-o),b=Math.min(zb,za+(i+1)*w-o); if(b-a<.1||skip(j,Math.min(n-1,i))) continue; onFace(s.c,y,h-.045,a+.02,b-.02,.09,R()*.035,shade(pick(sc),.2)); } }
    for(const j of rows) if(j===ROWS-1) for(let i=0;i<n;i++){ if(skip(j,i)) continue; const y=RY0+(j+.5)*rh,a=za+i*w,q=shade(pick(cols),.18),o=R()*.025;
      onFace(s.c,y,rh-.07,a+.035,a+w-.035,.09,o,q);
      for(const f of [.32,.68]) onFace(s.c,y+rh*.5-.17,.07,a+w*f-.035,a+w*f+.035,.05,o+.09,q.map(v=>v*.62)); onFace(s.c,y-rh*.5+.17,.07,a+w*.5-.035,a+w*.5+.035,.05,o+.09,q.map(v=>v*.62)); }
    if(team&&rows.includes(ROWS-1)){ const y=RY1-.42; onFace(s.k,y,.3,za+.1,zb-.1,.03,.1); onFace(s.t,y,.2,za+.14,zb-.14,.03,.12); } };
  // H-beam pilaster on both faces from the toe to the cap; half on a tile edge
  const pilaster=(s,z,l,r,top=Y1,q=PILQ)=>{ const y=(Y0+top)/2,h=(top-Y0)/Math.cos(LEAN); onFace(s.c,y,h,z-Math.min(l,.04),z+Math.min(r,.04),.2,0,q); onFace(s.c,y,h,z-l,z+r,.06,.2,shade(q,.08));
    for(const sd of [1,-1]) bb(s.c,sd>0?B0-.05:-B0-.25,sd>0?B0+.25:-B0+.05,TOE,TOE+.06,z-l-.04*(l>0),z+r+.04*(r>0),[96,104,110]); };
  // steel cap with walkway grating and hand rails on both edges
  const cap=(s,z0,z1,{rails=1}={})=>{ bb(s.c,-T0-.14,T0+.14,Y1-.02,CAP,z0,z1,CAPQ); two(s.c,T0+.14,T0+.17,Y1+.04,CAP-.04,z0,z1,CAPS);
    const n=Math.round((z1-z0)/.3); for(let i=0;i<n;i++) bb(s.c,-T0+.14,T0-.14,CAP,CAP+.04,z0+i*(z1-z0)/n+.03,z0+(i+1)*(z1-z0)/n-.03,[70,76,80]);
    if(!rails) return; for(const sd of [1,-1]) parapet(s.c,(l,d0,d1,y0,y1,a,b,q)=>bb(l,Math.min(sd*d0,sd*d1),Math.max(sd*d0,sd*d1),y0,y1,a,b,q),z0,z1); };
  // battlement along s on the cap edge: a low breast wall and merlons every 1.2 m, each with an arrow slit and a stone cap. put draws a box from depth, height and run
  const parapet=(l,put,z0,z1,y=CAP)=>{ const e=T0+.14,n=Math.max(1,Math.round((z1-z0)/1.2)),w=(z1-z0)/n; for(let i=0;i<n;i++){ const c=z0+(i+.5)*w; put(l,e-.33,e-.015,y,y+.38,z0+i*w,z0+(i+1)*w,shade(pick(BRK),.1)); merlon(l,put,c-w*.33,c+w*.33,e,y); } };
  const merlon=(l,put,a,b,e,y,t=.34)=>{ const c=(a+b)/2,h=RAIL-.1; for(let k=0;k<3;k++) for(const [p,q] of k%2?[[a,c-.1],[c-.1,b]]:[[a,c+.1],[c+.1,b]]) put(l,e-t,e+.005*k,y+.02+k*h/3,y+(k+1)*h/3-.015,p+.008,q-.008,shade(pick(BRK),.18));
    put(l,e,e+.02,y+.42,y+.8,c-.06,c+.06,[26,26,26]); put(l,e-t-.04,e+.03,y+h,y+RAIL,a-.04,b+.04,shade(CAPS,.06)); };
  // floodlight mast on the walkway: two heads, one over each face
  const mast=(s,z,y0=CAP,h=2.3)=>{ s.c.push([bg([0,y0,z],[0,y0+h,z],.09,.07,8),WT]); bb(s.c,-.2,.2,y0,y0+.1,z-.2,z+.2,DK); bb(s.c,-.62,.62,y0+h-.08,y0+h+.04,z-.06,z+.06,DK);
    for(const sd of [1,-1]){ bb(s.c,sd*.5-.18,sd*.5+.18,y0+h-.36,y0+h-.08,z-.24,z+.24,[70,92,78]); s.g.push([at(GEO(.05,.22,.4),sd*.69,y0+h-.24,z,0,0,sd*.5),[255,226,160]]); } bb(s.t,-.11,.11,y0+h-1.0,y0+h-.6,z-.11,z+.11); };
  const board=(x,z,y=TOE-.05)=>{ const L=[]; [-.55,.55].forEach(o=>bb(L,x-.06,x+.06,y,y+1.9,z+o-.06,z+o+.06,WT)); mesh(L); H.bx(x-.06,x+.08,y+1.0,y+1.9,z-.7,z+.7,m.team); };   // stands on the toe
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[112,107,96],[94,92,86],[128,122,108],[78,75,70],[100,102,98]],ember=0,y0=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*(.15+.7*v)),k=R(),w=k<.45?.5+R()*.6:.25+R()*.4,d=k<.45?.08+R()*.06:.2+R()*.3,l=k<.45?.5+R()*.5:.25+R()*.4,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.2?shade(pick(PLT),.3).map(a=>a*.7):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.3,.1,.24),x,y+.12,z,0,R()*3,0),[255,122,32]]); } };
  const burn=(s,x0,x1,z0,z1,n=24)=>{ for(let i=0;i<n;i++){ const r=.35+R()*.6; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0005,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };
  // extruded cores come as [geometry,colour,z]; put them at their z before merging
  const fix=s=>{ for(const k in s) s[k].forEach(e=>{ if(e.length>2){ e[0].translate(0,0,e[2]); e.length=2; } }); };
  const flush=s=>{ fix(s); if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); };
  return {STN,BRK,CAPS,MORT,merlon,S,two,onFace,toe,core,rag,plates,pilaster,cap,mast,board,heap,burn,turn,join,fix,flush,PLT,PILQ,DK,GV,WT,CAPQ};
};

registerBuilding({ id:'cn-reinforced', name:'Chinese Reinforced Wall', role:'Heavy armoured wall, segments join in a line · 1 × 1 tile', dist:17, ty:3.8, seed:45,
build(H){ const K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17); K.plates(s,.17,HL-.17); K.cap(s,-HL,HL); K.mast(s,0);
  K.flush(s); },

// 1: toe cast, starter cage for the core, pilaster stubs, armour plates delivered on a pallet
build1(H){ const {bb,bg,shade,pick}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); PIL.forEach(([z,l,r])=>{ for(const sd of [1,-1]) bb(s.c,sd>0?B0-.1:-B0-.1,sd>0?B0+.1:-B0+.1,TOE,TOE+.5,z-l,z+r,K.PILQ); });
  for(let i=0;i<9;i++){ const z=-2.1+i*.525; for(const x of [-1.5,-1.0,-.5,0,.5,1.0,1.5]) s.c.push([bg([x,TOE,z],[x*.9,TOE+.85,z],.025,.025,4),[118,82,62]]); }
  for(const x of [-1.43,1.43]) s.c.push([bg([x,TOE+.4,-2.2],[x,TOE+.4,2.2],.02,.02,4),[118,82,62]]);
  bb(s.c,1.62,2.12,TOE,TOE+.12,-2.0,-.4,[176,134,84]); for(let j=0;j<2;j++) for(let i=0;i<3;i++) bb(s.c,1.64,2.1,TOE+.12+j*.3,TOE+.4+j*.3,-1.95+i*.5,-1.47+i*.5,shade(pick(K.STN),.2));
  K.flush(s); K.board(-2.2,.9); },

// 2: core cast to full height on one half, shuttered on the other, pilasters up, first plates on
build2(H){ const {bb,shade,pick,GEO}=H, K=kit(H), s=K.S(), PLY=[[196,154,98],[184,142,88],[206,166,110]];
  K.toe(s,-HL,HL); K.core(s,-HL,0); K.core(s,0,HL,3.9); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17,{rows:[0],team:0});
  // plywood shutters and walers on the half still being cast
  for(let i=0;i<4;i++) for(const sd of [1,-1]){ const z0=.2+i*.53; s.c.push([at2(H,GEO(.06,1.25,.5),sd*(hw(4.6)+.05),4.6,z0+.25,sd*LEAN),shade(pick(PLY),.2)]); }
  for(const y of [4.15,5.0]) K.onFace(s.c,y,.12,.2,2.3,.1,.1,[70,74,78]);
  K.flush(s); K.board(-2.2,-1.0); },

// 3: plates on except the top of one bay, cap going on, no rails or mast yet, scaffold on the sunny face
build3(H){ const {face,scaffold}=H, K=kit(H), s=K.S();
  K.toe(s,-HL,HL); K.core(s,-HL,HL); PIL.forEach(([z,l,r])=>K.pilaster(s,z,l,r)); K.plates(s,-HL+.17,-.17); K.plates(s,.17,HL-.17,{rows:[0,1,2],skip:(j,i)=>j===2&&i===1,team:0});
  K.cap(s,-HL,0,{rails:0}); K.flush(s);
  // the scaffold stands on the core top over the bay still being plated, where the cap and rails go next
  const Y=Y1+.02; scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>H.bb(L,-.55+d0,-.55+d1,Y+y0,Y+y1,s0,s1,q)},.25,2.3,1.4,0); K.board(-2.2,-1.0); },

// 1: just hit: plates blown off, the top torn open, a pilaster bent out, burnt
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[100,96,88],[84,81,76],[114,108,98]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[110,106,100]); K.rag(s,-HL,HL,z=>z<-.9?5.0:z<.7?3.2+Math.abs(z)*.6:4.4);
  K.pilaster(s,-HL,0,.17,4.6,[64,62,60]); K.pilaster(s,HL,.17,0,3.8,[64,62,60]);
  K.plates(s,-HL+.17,-.17,{rows:[0,1,2],cols:BP,skip:(j,i)=>j===2&&i===1,team:0}); K.plates(s,.17,HL-.17,{rows:[0,1],cols:BP,skip:(j,i)=>j===1&&i===0,team:0});
  // the middle pilaster bent outwards, plates lying at the foot, a scrap of team band
  s.c.push([bg([B0+.1,TOE,0],[2.3,2.6,.35],.12,.12,4),[64,62,60]],[bg([2.3,2.6,.35],[2.15,3.4,.9],.12,.12,4),[64,62,60]]);
  s.c.push([at(GEO(.09,1.25,1.0),2.05,1.55,-1.4,0,.2,-.4),shade(pick(BP),.1)],[at(GEO(1.25,.09,1.0),-1.75,1.25,1.3,0,.4,.5),shade(pick(BP),.1)]);
  K.onFace(s.t,4.0,.2,-2.0,-1.3,.03,.1);
  K.heap(s,-2.3,2.3,-2.35,2.35,1.5,80,undefined,.08,TOE-.1); K.flush(s); },

// 2: down to the toe and the stumps of the core, plates and a bent beam in the heap, no team colour
destroyed2(H){ const {shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), BP=[[80,82,84],[70,72,74]];
  K.burn(s,-2.3,2.3,-2.4,2.4); K.toe(s,-HL,HL,[104,100,94]); K.rag(s,-HL,HL,z=>.75+.2*Math.sin(z*2.1));
  s.c.push([bg([-.5,.85,-1.9],[.3,1.35,-.2],.12,.12,4),[64,62,60]],[bg([.3,1.35,-.2],[.6,.9,1.2],.12,.12,4),[64,62,60]],[at(GEO(1.2,.09,1.0),1.55,TOE+.3,-1.0,.15,.3,.1),shade(pick(BP),.1)]);
  K.heap(s,-2.3,2.3,-2.35,2.35,.8,70,undefined,0,TOE-.1); K.heap(s,-1.4,1.4,-2.3,2.3,.55,50,undefined,0,.75); K.flush(s); }
});
// a geometry tilted on a battered face
function at2(H,g,x,y,z,rz){ return H.at(g,x,y,z,0,0,rz); }


// ---------- corner: a square armoured bastion pier that fills the tile ----------
// The pier in parts. rows(f): plate rows on face f (0 +X, 1 -Z, 2 -X, 3 +Z), skip(f,j,i) leaves a plate off,
// team: faces with the team band, ang: heights of the four corner angles, cap: the steel cap without rails
const PCOL=3;                                   // plate columns per pier face
const pier=(H,K,s,{toe=[132,129,122],core=PH,coreq=K.MORT,rows=()=>[0,1,2,3,4],skip=()=>0,cols=K.PLT,team=[],ang=[PH,PH,PH,PH],angq=K.PILQ,cap=0}={})=>{ const {bb,shade,pick,R}=H,P=PIER,rh=(PH-.2-TOE-.08)/5,cw=2*P/PCOL;
  bb(s.c,-P-.12,P+.12,0,TOE-.2,-P-.12,P+.12,toe); bb(s.c,-P-.04,P+.04,TOE-.2,TOE,-P-.04,P+.04,shade(toe,.04));
  for(const sd of [1,-1]) for(const t of [-P*.55,P*.55]){ bb(s.c,sd*(P+.12)-.02,sd*(P+.12)+.02,.1,.26,t-.16,t+.16,[44,44,44]); bb(s.c,t-.16,t+.16,.1,.26,sd*(P+.12)-.02,sd*(P+.12)+.02,[44,44,44]); }
  if(core>TOE) bb(s.c,-P+.05,P-.05,TOE,core,-P+.05,P-.05,coreq);
  for(let f=0;f<4;f++){ const L=[],T=[]; for(const j of rows(f)) for(let i=0;i<PCOL;i++){ if(skip(f,j,i)) continue; const y0=TOE+.08+j*rh,a=-P+i*cw,q=shade(pick(cols),.18),o=R()*.025;
      if(j<4){ const sc=cols===K.PLT?K.STN:cols; for(let k=0;k<2;k++){ const h=rh/2,c=a+cw*(k?.36:.64); for(const [p,t] of [[a,c],[c,a+cw]]) bb(L,P-.05,P+.08+R()*.035,y0+k*h+.02,y0+(k+1)*h-.02,p+.02,t-.02,shade(pick(sc),.2)); } continue; }
      bb(L,P,P+.09+o,y0+.035,y0+rh-.035,a+.04,a+cw-.04,q); for(const t of [.3,.7]) bb(L,P+.09+o,P+.13+o,y0+rh-.22,y0+rh-.15,a+cw*t-.035,a+cw*t+.035,q.map(v=>v*.62)); }
    // a pilaster down the middle of each face between the plate columns
    if(rows(f).length) for(const t of [-P+cw,P-cw]){ const top=TOE+.08+(Math.max(...rows(f))+1)*rh; bb(L,P-.02,P+.16,TOE,top,t-.09,t+.09,angq); }
    // arrow slit in a pale stone surround in the middle of the face
    if(rows(f).includes(3)&&cols===K.PLT){ const y=TOE+.08+2.3*rh; bb(L,P,P+.15,y,y+1.5,-.42,.42,K.CAPS); bb(L,P,P+.17,y+.2,y+1.3,-.17,.17,[24,24,24]); }
    if(team.includes(f)){ bb(L,P+.1,P+.18,PH-1.1,PH-.7,-P+.1,P-.1,[20,20,20]); bb(T,P+.16,P+.21,PH-1.04,PH-.76,-P+.15,P-.15); }
    for(const e of [...L,...T]) e[0].rotateY(f*Math.PI/2); s.c.push(...L); s.t.push(...T); }
  [[P,P],[-P,P],[P,-P],[-P,-P]].forEach(([x,z],i)=>{ if(ang[i]>TOE) bb(s.c,x-.14,x+.14,TOE,ang[i],z-.14,z+.14,angq); });
  if(cap){ bb(s.c,-P-.16,P+.16,PH,PH+.28,-P-.16,P+.16,K.CAPQ); for(const sd of [1,-1]){ bb(s.c,-P-.16,P+.16,PH+.04,PH+.24,sd*(P+.16)-.015,sd*(P+.16)+.015,K.CAPS); bb(s.c,sd*(P+.16)-.015,sd*(P+.16)+.015,PH+.04,PH+.24,-P-.16,P+.16,K.CAPS); } } };
// battlements round the pier top, a grating walkway and two lamp masts on the cap
const pierTop=(H,K,s,{masts=1}={})=>{ const {bb,bg}=H,P=PIER,y=PH+.28,e=P-.05;
  const n=Math.round(2*e/.4); for(let i=0;i<n;i++) bb(s.c,-e+.1,e-.1,y,y+.04,-e+i*2*e/n+.04,-e+(i+1)*2*e/n-.04,[70,76,80]);
  // battlements on all four edges: a square merlon on every corner and two between, over a low breast wall
  const E=P+.12; for(let f=0;f<4;f++){ const L=[],put=(l,d0,d1,y0,y1,a,b,q)=>bb(l,d0,d1,y0,y1,a,b,q); bb(L,E-.34,E-.015,y,y+.38,-E+.6,E-.6,H.shade(K.BRK[0],.1)); for(const c of [-.68,.68]) K.merlon(L,put,c-.38,c+.38,E,y);
    K.merlon(L,put,E-.62,E,E,y,.62); bb(L,E-.37,E-.25,y+.42,y+.8,E-.03,E+.02,[26,26,26]); for(const g of L) g[0].rotateY(f*Math.PI/2); s.c.push(...L); }
  if(!masts) return; K.mast(s,-.9,y,2.8); K.mast(s,.9,y,2.8); const M=K.S(); K.mast(M,-.9,y,2.8); K.mast(M,.9,y,2.8); K.turn(M,Math.PI/2); s.g.push(...M.g); };
// broken pier core: a grid of columns cut to a ragged height hf(x,z), chunks on top
const pierRag=(H,s,hf,q=[58,56,54])=>{ const {bb,shade,at,GEO,R,J}=H,P=PIER,n=5,w=(2*P-.1)/n;
  for(let i=0;i<n;i++) for(let k=0;k<n;k++){ const x0=-P+.05+i*w,z0=-P+.05+k*w,top=Math.max(TOE+.3,hf(x0+w/2,z0+w/2)+J(.45)); bb(s.c,x0,x0+w,TOE,top,z0,z0+w,shade(q,.25));
    if(R()<.55) s.c.push([at(GEO(.35+R()*.3,.22+R()*.2,.3+R()*.25),x0+w/2+J(.15),top+.06,z0+w/2+J(.15),J(.5),R()*3,J(.5)),shade([92,88,84],.3)]); } };
// site board: on the toe slab before the core is cast, then bolted flat to the +X face of the pier
const cboard=(H,x=1.62,z=-1.62,w=.48,po=.38)=>{ const {bb,mesh,m}=H, L=[],T=[]; [-po,po].forEach(o=>bb(L,-.06,.06,TOE-.02,TOE+1.9,o-.06,o+.06,[222,226,226])); bb(T,-.06,.08,TOE+1.0,TOE+1.9,-w,w);
  for(const e of [...L,...T]){ e[0].rotateY(-Math.PI/4); e[0].translate(x,0,z); } mesh(L); mesh(T,m.team); };
const fboard=(H,x,z=-1.0,y=2.4)=>{ const {bb,mesh,m}=H, L=[]; bb(L,x,x+.05,y-.08,y+1.0,z-.78,z+.78,[222,226,226]); mesh(L); H.bx(x+.05,x+.09,y,y+.92,z-.7,z+.7,m.team); };

registerBuilding({ id:'cn-reinforced-corner', name:'Chinese Reinforced Wall Corner', role:'Armoured bastion pier joining two runs · 1 × 1 tile', dist:21, ty:4.6, seed:55,
build(H){ const K=kit(H), s=K.S();
  pier(H,K,s,{team:[0,1,2,3],cap:1}); pierTop(H,K,s); K.flush(s); },

// 1: toe slab cast, starter cage round the pier, corner angle stubs, plates on a pallet, the board on the slab
build1(H){ const {bb,bg,shade,pick}=H, K=kit(H), s=K.S(), P=PIER, RB=[118,82,62];
  pier(H,K,s,{core:0,rows:()=>[],ang:[TOE+.5,TOE+.5,TOE+.5,TOE+.5]});
  for(let i=0;i<9;i++){ const t=-(P-.3)+i*(P-.3)*2/8; for(const [x,z] of [[t,-(P-.3)],[t,P-.3],[-(P-.3),t],[P-.3,t]]) s.c.push([bg([x,TOE,z],[x*.94,TOE+.9,z*.94],.025,.025,4),RB]); }
  for(const sd of [1,-1]){ const e=(P-.3)*.97; s.c.push([bg([-e,TOE+.45,sd*e],[e,TOE+.45,sd*e],.02,.02,4),RB],[bg([sd*e,TOE+.45,-e],[sd*e,TOE+.45,e],.02,.02,4),RB]); }
  bb(s.c,-.7,.7,TOE,TOE+.12,-.85,.85,[176,134,84]); for(let j=0;j<2;j++) for(let i=0;i<3;i++) bb(s.c,-.65,.65,TOE+.12+j*.3,TOE+.4+j*.3,-.78+i*.52,-.29+i*.52,shade(pick(K.STN),.2));
  K.flush(s); cboard(H); },

// 2: core cast to the second lift with its first plates, shuttered above for the next lift, the board on the +X face
build2(H){ const {bb,shade,pick}=H, K=kit(H), s=K.S(), P=PIER, PLY=[[196,154,98],[184,142,88],[206,166,110]];
  pier(H,K,s,{core:4.6,rows:()=>[0,1],ang:[4.3,4.3,4.3,4.3]});
  // plywood shutters lapping the cast lift on all four faces, two rings of walers
  for(let f=0;f<4;f++){ const L=[],n=9; for(let i=0;i<n;i++) bb(L,P-.05,P+.01,4.3,5.9,-P+.06+i*(2*P-.12)/n,-P+.06+(i+1)*(2*P-.12)/n-.02,shade(pick(PLY),.2)); for(const y of [4.6,5.55]) bb(L,P+.01,P+.11,y,y+.14,-P+.02,P-.02,[70,74,78]);
    L.forEach(e=>e[0].rotateY(f*Math.PI/2)); s.c.push(...L); }
  K.flush(s); fboard(H,P+.13); },

// 3: capped, the top plate row still open on the +X and +Z faces, no rails or masts yet: a scaffold on the pier top
build3(H){ const {bb,scaffold}=H, K=kit(H), s=K.S(), P=PIER;
  pier(H,K,s,{rows:f=>f===0||f===3?[0,1,2,3]:[0,1,2,3,4],team:[1,2],cap:1});
  const Y=PH+.28; for(const x of [-.9,.9]){ bb(s.c,x-.2,x+.2,Y,Y+.1,-.2,.2,K.DK); s.c.push([H.bg([x,Y,0],[x,Y+1.1,0],.09,.08,8),K.WT]); }
  K.flush(s); scaffold({bb:(L,s0,s1,y0,y1,d0,d1,q)=>bb(L,-.55+d0,-.55+d1,Y+y0,Y+y1,s0,s1,q)},-1.6,1.6,1.4,0); fboard(H,P+.13); },

// 1: just hit: the pier torn down to a ragged stump, plates blown off, an angle bent out, burnt, plates on the heap
destroyed1(H){ const {bb,shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), P=PIER, BP=[[100,96,88],[84,81,76],[114,108,98]], BQ=[64,62,60], TQ=[110,106,100];
  pier(H,K,s,{toe:TQ,core:0,rows:f=>f===1||f===2?[0,1,2]:[0,1],skip:(f,j,i)=>(f===0&&j===1&&i===2)||(f===3&&j===1&&i===0)||(f===2&&j===2&&i===1),cols:BP,ang:[2.0,4.9,3.7,5.5],angq:BQ});
  pierRag(H,s,(x,z)=>4.6-.8*(x+z)/P);
  // the +X/+Z angle bent along its face, a scrap of team band on the +Z face, plates lying on the heap
  s.c.push([bg([P,2.0,P],[P+.05,2.9,P-.55],.12,.12,4),BQ],[bg([P+.05,2.9,P-.55],[P-.1,3.4,P-1.05],.12,.12,4),BQ]);
  bb(s.k,-1.2,-.3,2.9,3.2,P+.12,P+.15); bb(s.t,-1.15,-.35,2.94,3.16,P+.14,P+.17);
  s.c.push([at(GEO(1.0,.09,.9),1.4,2.75,1.2,.3,.6,.2),shade(pick(BP),.1)],[at(GEO(.9,.09,.8),-.8,3.6,1.5,-.2,.3,.25),shade(pick(BP),.1)]);
  K.heap(s,-2.2,2.2,-2.2,2.2,1.0,60,undefined,.08,2.2); K.flush(s); },

// 2: down to the toe and the stump of the core, a bent angle in the heap, no team colour
destroyed2(H){ const {shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S(), P=PIER, BP=[[80,82,84],[70,72,74]], TQ=[104,100,94];
  pier(H,K,s,{toe:TQ,core:0,rows:()=>[],ang:[0,0,0,0]}); pierRag(H,s,(x,z)=>1.05-.25*(x+z)/P);
  s.c.push([bg([-1.4,1.4,-.4],[.2,1.75,.5],.12,.12,4),[64,62,60]],[bg([.2,1.75,.5],[1.1,1.35,1.3],.12,.12,4),[64,62,60]],[at(GEO(.9,.09,.8),1.5,1.35,-1.5,.1,Math.PI/4,.15),shade(pick(BP),.1)]);
  K.heap(s,-2.25,2.25,-2.25,2.25,.7,70,undefined,0,1.0); K.flush(s); }
});
function R2(H){ return H.R(); }
}
