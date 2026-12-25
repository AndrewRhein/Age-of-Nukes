// Israeli gates, 1 × 6 tiles: `il-gate` (closed, all six states), `il-gate-open`, `il-wall-gate` (closed, all six states), `il-wall-gate-open`.
// Kept from the US gates: length, opening (|z| < 9.6), sill and rail, leaf positions shut and run back, tower and pier sizes, both faces alike.
// Israeli, il-gate: sand-coloured towers on a golden stone foot, white guard rooms with rounded corners, one long window band and a flat roof with a
// solar water heater, pale blue-grey steel leaves, a sand girder with the board שער (gate).
// Israeli, il-wall-gate: cast concrete posts with flat lids and hooded slits, pale steel bar leaves over a sheet plate, stubs of T-wall that join il-wall.
{
// ---------- shared by every state (metres) ----------
const GL=14.4, OP=9.6;                           // half length; half width of the opening (inner face of the towers)
const TX=2.05, TOE=.72, TB=6.2, CAPY=6.46;       // tower half depth, plinth top, top of the armoured base, top of its cap
const CB0=CAPY+.04, CBT=9.35, CX=TX-.3;          // guard cab: floor, roof, half depth
const CZ0=OP+.25, CZ1=GL-.72;                    // guard cab z range (on the +z tower)
const SILL=.1, LT=.15, LY0=.42, LY1=5.9, LL=9.6, LS=4.4; // sill height; leaf half thickness, bottom, top, length shut and length run back (telescoped)
const PY0=7.35, PY1=8.65, PXH=.55;               // portal truss: bottom and top chord heights, half depth
const ROWS=4, RY0=.8, RY1=6.1;                   // armour plate rows on the tower base (same as the reinforced wall)
const WPB=.62, WCW=1.5, WPZ=.36;                  // foot height of the gate posts, lift height and end margin of the stub (same as il-wall)
const JZ0=9.6, JZ1=12, PL=5, PB=4.7, PO=4.75, JX=1.6, JH=7.3;          // wall gate: jamb pier z range, half depth, height (opening is |z| < 9.6); palisade section shut, second section start, section run back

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
// ---- stone, concrete and basket parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together ----
const FORTC={PLT:[[226,192,134],[214,179,120],[236,206,152],[202,166,108],[221,186,128],[240,214,166]], GRN:[[196,166,120],[184,154,108],[206,178,132],[174,144,100]], PALE:[[214,203,180],[205,194,170],[222,212,191]], CONCR:[[206,196,174],[196,186,163],[215,206,185],[188,177,154]], CORE:[98,82,60], EARTH:[[190,158,108],[178,146,98],[202,170,120],[170,138,92]], WIRE:[126,118,98], LID:[238,235,225]};
// earth-filled wire basket standing on y, centred at x,z. along: its long side runs along 'z' or 'x'; w long side, d depth, h height
const basket=(H,s,x,y,z,along='z',{w=1.6,h=1.0,d=.74,burnt=0}={})=>{ const {GEO,PI,pick,shade,at,J}=H, L=[], put=(g,q)=>{ if(along==='x') g.rotateY(PI/2); g.translate(x,y,z); L.push([g,q]); };
  const box=(a,b,c,e,f,g2,q)=>{ const g=GEO(b-a,e-c,g2-f); g.translate((a+b)/2,(c+e)/2,(f+g2)/2); put(g,q); }, k=burnt?.55:1, E=()=>shade(pick(FORTC.EARTH).map(v=>v*k),.12), W=FORTC.WIRE.map(v=>v*k), a=d/2, b=w/2;
  for(const [p,q] of [[-b+.03,-.012],[.012,b-.03]]) box(-a+.035,a-.035,0,h-.05,p,q,E());
  for(const t of [.0,.33,.66,.95]) for(const sd of [1,-1]) box(sd>0?a-.045:-a,sd>0?a:-a+.045,h*t,h*t+.045,-b+.01,b-.01,W); for(let i=0;i<5;i++) for(const sd of [1,-1]){ const c=-b+.035+i*(w-.07)/4; box(sd>0?a-.05:-a-.005,sd>0?a+.005:-a+.05,0,h,c-.022,c+.022,W); } for(const sd of [1,-1]) for(const t of [0,.5,.95]) box(-a,a,h*t,h*t+.045,sd>0?b-.04:-b,sd>0?b:-b+.04,W);
  for(let i=0;i<4;i++){ const g=GEO(a*1.5,.2,w*.2); at(g,J(.06),h-.06,(i-1.5)*w*.235,J(.24),J(.4),J(.24)); put(g,E()); } s.c.push(...L); };
// ---- end of the shared text ----
const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,face,CLAD,CONC,STEEL,GLASS,WARM,YEL}=H;
  const {PLT,GRN,PALE,CORE,CONCR}=FORTC, SANDW=[[222,204,166],[212,193,154],[230,213,177],[204,184,145]], PILQ=PALE[0], CAPQ=[222,214,194], GS=[[158,176,186],[148,167,178],[169,186,195],[139,158,170]], LG=[160,166,164], DK=[56,60,60], GV=[176,184,188], WT=[222,226,226];
  const HZ=i=>i%2?[34,36,38]:[226,182,48], LAMP=[255,226,160];
  const S=()=>({c:[],t:[],k:[],g:[],p:[]}), SIGNH=1.2;
  // box with its z range mirrored by sz (the -z tower is the +z tower mirrored; x is symmetric anyway)
  const B=(l,sz,x0,x1,y0,y1,z0,z1,q)=>bb(l,x0,x1,y0,y1,Math.min(sz*z0,sz*z1),Math.max(sz*z0,sz*z1),q);
  const B2=(l,sz,x0,x1,y0,y1,z0,z1,q)=>{ B(l,sz,x0,x1,y0,y1,z0,z1,q); B(l,sz,-x1,-x0,y0,y1,z0,z1,q); };
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const Fz=(z,dir)=>dir>0?face('z',z):flip(face('z',z)), Fx=(x,dir)=>dir>0?face('x',x):flip(face('x',x));
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); if(s.p.length) mesh(s.p,m.pane); };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };

  // hooded firing slit on the +X and -X sides at distance x from the middle, centre y,z
  const slit=(s,sz,x,y,z,w=.9)=>{ B2(s.k,sz,x-.02,x+.03,y-.18,y+.18,z-w/2,z+w/2); B2(s.c,sz,x-.02,x+.3,y+.18,y+.32,z-w/2-.16,z+w/2+.16,[232,226,208]); B2(s.c,sz,x-.02,x+.16,y-.3,y-.18,z-w/2-.12,z+w/2+.12,[218,210,190]); for(const o of [-1,1]) B2(s.c,sz,x-.02,x+.12,y-.18,y+.18,Math.min(z+o*w/2,z+o*(w/2+.12)),Math.max(z+o*w/2,z+o*(w/2+.12)),[218,210,190]); };
  // ---- stone gate tower (on the +z side when sz = 1) ----
  // armour plates on a vertical face. ax 'x': face at x = ±TX, s runs along z. ax 'z': face at z, s along x.
  // golden stone in the lowest row, sand render panels above
  const CL=2, course=(put,a0,a1,y0,y1,rows,cols,skip)=>{ const n=Math.max(1,Math.round((a1-a0)/1.25)),w=(a1-a0)/n,h=(y1-y0)/rows,fresh=cols===PLT,sk=(j,x)=>skip(j,Math.min(n-1,Math.max(0,Math.floor((x-a0)/w))));
    for(let j=0;j<rows;j++){ if(j>1){ for(let i=0;i<n;i++) if(!sk(j,a0+(i+.5)*w)) put(a0+i*w+.014,a0+(i+1)*w-.014,y0+j*h+.014,y0+(j+1)*h-.014,.07,shade(pick(fresh?SANDW:cols),.08)); if(j===2) put(a0,a1,y0+j*h-.08,y0+j*h+.08,.17,shade(fresh?[232,224,204]:pick(cols),.05)); continue; }
      for(let c=0;c<CL;c++){ const m2=Math.max(1,Math.round((a1-a0)/(c?.85:1.05))),e=(a1-a0)/m2,o=c?.5:0; for(let i=-1;i<m2;i++){ const a=Math.max(a0,a0+(i+o)*e),b=Math.min(a1,a0+(i+1+o)*e); if(b-a<.1||sk(j,(a+b)/2)) continue; put(a+.028,b-.028,y0+(j+c/CL)*h+.028,y0+(j+(c+1)/CL)*h-.028,.07+R()*.1,shade(pick(c+j<1&&fresh?GRN:cols),.14)); } } } };
  const platesX=(s,sz,z0,z1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ if(rows>0) course((a,b,c,d,o,q)=>B2(s.c,sz,TX-.02,TX+o,c,d,a,b,q),z0,z1,y0,y1,rows,cols,skip); };
  const platesZ=(s,sz,zf,dir,x0,x1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ if(rows>0) course((a,b,c,d,o,q)=>B(s.c,sz,a,b,c,d,Math.min(zf-dir*.02,zf+dir*o),Math.max(zf-dir*.02,zf+dir*o),q),x0,x1,y0,y1,rows,cols,skip); };
  // tower base: plinth, dark core, plates on all four faces (a slot left for the leaf on the inner face), edge angles, cap ledge
  const towerBase=(s,sz,{top=TB,rows=ROWS,plates=1,skip=()=>0,cols=PLT,coreq=CORE,capped=1,}={})=>{
    B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[178,162,132]); B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[190,175,146]);
    B(s.c,sz,-TX,TX,TOE,top,OP,GL-.2,coreq);
    if(plates){ const rh=(RY1-RY0)/ROWS,ry=Math.min(rows,Math.floor((top-RY0)/rh+.01)); platesX(s,sz,OP+.12,GL-.32,RY0,RY0+ry*rh,ry,cols,skip);
      platesZ(s,sz,OP,-1,-TX+.1,-.36,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,OP,-1,.36,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,GL-.2,1,-TX+.1,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); }
    // plain corner piers in lifts
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]){ const n=Math.max(1,Math.round((top-TOE)/1.35)),e=(top-TOE)/n,sx=Math.sign(x),lo=za<OP,o=.13,a=.4; for(let k=0;k<n;k++) B(s.c,sz,Math.min(x+sx*o,x-sx*a),Math.max(x+sx*o,x-sx*a),TOE+k*e+.012,TOE+(k+1)*e-.012,lo?za:zb-a,lo?za+a:zb,shade(cols!==PLT?[132,116,88]:pick(PALE),.07)); }
    if(capped){ B(s.c,sz,-TX-.14,TX+.14,top-.02,CAPY,OP-.14,GL,CAPQ); B2(s.c,sz,TX+.14,TX+.17,top+.04,CAPY-.04,OP-.14,GL,[232,223,201]); B(s.c,sz,-TX-.14,TX+.14,top+.04,CAPY-.04,OP-.17,OP-.14,[232,223,201]);
      B2(s.k,sz,TX,TX+.13,top-.72,top-.36,OP+.12,GL-.32); B2(s.t,sz,TX+.1,TX+.16,top-.67,top-.41,OP+.16,GL-.36); slit(s,sz,TX+.07,4.35,(OP+GL)/2-.95); } };
  // staff door on both faces of a tower, with steps, canopy, lamp and vision slits above
  const door=(s,sz)=>{ const z=(OP+GL)/2+.6; B2(s.c,sz,TX+.1,TX+.2,TOE,TOE+2.55,z-.75,z+.75,[234,228,212]); B2(s.c,sz,TX+.15,TX+.26,TOE+.05,TOE+2.4,z-.6,z+.6,[52,98,76]); B2(s.c,sz,TX+.26,TX+.29,TOE+1.0,TOE+1.1,z+.3,z+.5,GV);
    for(let i=0;i<2;i++) B2(s.c,sz,TX+.1,TX+.2+(2-i)*.0+.0,0,TOE-i*.36,z-.8,z+.8,[176,174,168]); B2(s.c,sz,TX+.16,TX+.36,0,.36,z-.8,z+.8,[170,168,162]);
    B2(s.c,sz,TX+.1,TX+.42,TOE+2.7,TOE+2.8,z-.95,z+.95,LG); B2(s.g,sz,TX+.16,TX+.2,TOE+2.6,TOE+2.7,z-.18,z+.18,LAMP);
  };
  // the pocket the leaf runs into: dark slot, guide rollers, kerb fenders and hazard stripes on the corners
  const pocket=(s,sz,{signal='red'}={})=>{ B(s.k,sz,-.3,.3,SILL,LY1+.25,OP-.03,OP+.02); for(const x of [-.36,.36]) B(s.c,sz,x-.06,x+.06,SILL,LY1+.3,OP-.08,OP+.02,GV);
    for(const y of [1.1,LY1-.2]) for(const x of [-.24,.24]){ B(s.c,sz,x-.07,x+.07,y-.17,y+.17,OP-.22,OP-.06,DK); }
    for(const x of [-1,1]){ for(let i=0;i<6;i++) B(s.c,sz,x>0?TX-.42:-TX-.12,x>0?TX+.12:-TX+.42,TOE+i*.48,TOE+(i+1)*.48,OP-.12,OP-.02,HZ(i));
      for(let i=0;i<3;i++) B(s.c,sz,x>0?TX-.7+i*.3:-TX+.4-i*.3,x>0?TX-.4+i*.3:-TX+.7-i*.3,0,.55,OP-.55,OP-.15,HZ(i)); }
    // signal heads either side of the slot on the inner face
    for(const x of [-1.2,1.2]){ B(s.c,sz,x-.2,x+.2,3.0,3.9,OP-.24,OP-.04,DK); B(s.g,sz,x-.12,x+.12,3.55,3.77,OP-.27,OP-.22,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.12,x+.12,3.13,3.35,OP-.27,OP-.22,signal==='green'?[60,230,90]:[52,60,56]); B(s.c,sz,x-.24,x+.24,3.9,3.97,OP-.36,OP-.04,DK); } };
  // white guard room: rounded corners, one long window band all round under a sun shade, flat roof with parapet and team strip
  const CRAD=.8, ROOF=(z0,z1)=>({kind:'flat',x0:-CX,x1:CX,z0,z1,r:CRAD,y:CBT,over:.16,p:.55,bh:.3,t:1.3});
  const cab=(s,sz,H2,{part=1}={})=>{ const C=H2.ilKit||(H2.ilKit=IL(H2)), z0=sz>0?CZ0:-CZ1,z1=sz>0?CZ1:-CZ0,o={x0:-CX,x1:CX,z0,z1,r:CRAD},W0=CB0+1.05,W1=CB0+2.05;
    C.solid(o,CB0-.05,CBT,H2.m.black,-.16); C.box(o,CB0,W0,'white',{core:0,len:1.2,h:1.1}); if(part) C.glassband(o,W0+.04,W1,{core:0,w:.95,warm:.3}); C.ring(o,W0,{h:.14,d:.24,q:C.WHITEB[2]}); C.ring(o,W1+.06,{h:.16,d:.34,q:C.WHITEB[2]}); C.box(o,W1+.1,CBT,'white',{core:0,len:1.2,h:.8});
    if(!part){ C.roofframe({...ROOF(z0,z1),part:.4,prop:.9}); return; } C.flatroof(ROOF(z0,z1)); const y=CBT+.14;
    // lamps under the sun shade over each face, floodlights on the roof corners
    for(const x of [-1,1]){ B(s.c,sz,x*(CX+.1)-.12*(x<0),x*(CX+.1)+.12*(x>0),W0-.5,W0-.3,(CZ0+CZ1)/2-.5,(CZ0+CZ1)/2+.5,DK); B(s.g,sz,x*(CX+.1)-.1*(x<0),x*(CX+.1)+.1*(x>0),W0-.55,W0-.5,(CZ0+CZ1)/2-.4,(CZ0+CZ1)/2+.4,LAMP);
      const xx=x*(CX-.4),zz=CZ1-.4; s.c.push([bg([xx,y,sz*zz],[xx,y+1.4,sz*zz],.06,.06,6),LG]); B(s.c,sz,xx-.25,xx+.25,y+1.3,y+1.65,zz-.32,zz+.32,DK); s.g.push([at(GEO(.05,.28,.5),xx+x*.27,y+1.46,sz*zz,0,0,x*.5),LAMP]); } };
  // water heater and cooling unit on each guard room, the mast on one of them
  const topstar=(H2,sz)=>{ const C=H2.ilKit,s=S(),y=CBT+.14,z=sz*(CZ0+CZ1)/2; C.solar(.15,z-.75,y,{n:1,k:.8,two:1}); C.coolers(-.85,z+.6,y,{n:1,k:.7}); if(sz<0) antenna(s,sz,y); else s.c.push([bg([-.9,y,z-1],[-.9,y+2.2,z-1],.05,.03,5),LG]); flush(s); };
  const antenna=(s,sz,y0)=>{ const L=[]; H.lattice(L,[0,y0,sz*(CZ1-.6)],[0,y0+3.2,sz*(CZ1-.6)],[1,0,0],[0,0,1],.16,[206,212,214],.045); s.c.push(...L); B(s.t,sz,-.22,.22,y0+2.3,y0+2.75,CZ1-.82,CZ1-.38); s.c.push([bg([0,y0+3.2,sz*(CZ1-.6)],[0,y0+4.1,sz*(CZ1-.6)],.03,.02,4),WT]); s.g.push([at(GEO(.12,.12,.12),0,y0+4.15,sz*(CZ1-.6)),[255,60,40]]); };

  // ---- heavy sliding leaf: steel frame, armour infill, hazard stripes on the bottom rail and the leading stile ----
  // runs from z = sz*a to sz*(a+LL); lead: which end meets the other leaf (the end nearer z = 0)
  const leaf=(s,sz,a,{plates=1,LL:LQ=LL}={})=>{ const LL=LQ,b=a+LL,cols=Math.round(LL/1.2),FR=[104,120,130],LP=GS;
    B(s.c,sz,-LT,LT,LY0,LY0+.32,a,b,FR); B(s.c,sz,-LT,LT,LY1-.3,LY1,a,b,FR); B(s.c,sz,-LT,LT,LY0,LY1,a,a+.22,FR); B(s.c,sz,-LT,LT,LY0,LY1,b-.22,b,FR); B(s.c,sz,-LT+.03,LT-.03,LY0,LY1,a,b,[70,82,90]);
    { const nb=LL>8?4:2,w=(LL-.44)/nb; for(let i=1;i<nb;i++) B2(s.c,sz,LT,LT+.13,LY0+.3,LY1-.3,a+.22+i*w-.09,a+.22+i*w+.09,[226,228,222]); }
    for(const y of [2.3,4.1]) B(s.c,sz,-LT,LT,y-.1,y+.1,a,b,FR);
    const ys=[LY0+.32,2.2,2.4,4.0,4.2,LY1-.3]; if(plates) for(let r=0;r<3;r++) for(let i=0;i<cols;i++){ const z0=a+.22+i*(LL-.44)/cols,z1=z0+(LL-.44)/cols,q=shade(pick(LP),.16); B2(s.c,sz,LT-.02,LT+.05,ys[r*2]+.04,ys[r*2+1]-.04,z0+.04,z1-.04,q);
      for(const f of [.25,.75]) B2(s.c,sz,LT+.05,LT+.08,ys[r*2+1]-.2,ys[r*2+1]-.13,z0+(z1-z0)*f-.03,z0+(z1-z0)*f+.03,q.map(v=>v*.62)); }
    const n=Math.round(LL/.6); for(let i=0;i<n;i++) B2(s.c,sz,LT,LT+.04,LY0+.04,LY0+.28,a+i*LL/n,a+(i+1)*LL/n,HZ(i));
    for(let i=0;i<9;i++) B2(s.c,sz,LT,LT+.04,LY0+.32+i*(LY1-LY0-.62)/9,LY0+.32+(i+1)*(LY1-LY0-.62)/9,a+.02,a+.2,HZ(i));
    B2(s.k,sz,LT,LT+.03,LY1-.27,LY1-.03,a+.3,b-.3); B2(s.t,sz,LT+.02,LT+.05,LY1-.23,LY1-.07,a+.34,b-.34);
    for(const z of [a+.7,b-.7]){ s.c.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,SILL+.2,sz*z,0,0,PI/2),[40,42,44]]); B(s.c,sz,-.12,.12,SILL+.2,LY0+.05,z-.25,z+.25,DK); } };

  // ---- portal truss between the cabs: chords, web, sign, floodlights and a camera on both faces ----
  const portal=(s,{fallen=0,y=4.5}={})=>{ const L=[],Q=[214,198,164],z0=-CZ0,z1=CZ0,n=14;
    for(const x of [-PXH,PXH]){ for(const y of [PY0,PY1]) bb(L,x-.13,x+.13,y-.13,y+.13,z0,z1,Q);
      for(let i=0;i<n;i++){ const za=z0+i*(z1-z0)/n,zb=za+(z1-z0)/n; L.push([bg([x,i%2?PY1:PY0,za],[x,i%2?PY0:PY1,zb],.07,.07,4),Q]); L.push([bg([x,PY0,za],[x,PY1,za],.06,.06,4),Q]); } }
    for(let i=0;i<=n;i++){ const z=z0+i*(z1-z0)/n; bb(L,-PXH,PXH,PY1-.07,PY1+.07,z-.06,z+.06,Q); bb(L,-PXH,PXH,PY0-.07,PY0+.07,z-.06,z+.06,Q); }
    bb(L,-PXH-.1,PXH+.1,PY1+.13,PY1+.19,z0,z1,[238,235,226]); for(const x of [-1,1]) L.push([bg([x*(PXH+.05),PY1+.19,z0],[x*(PXH+.05),PY1+.19,z1],.025,.025,4),GV]);
    for(const x of [-1,1]){ const sx=x*(PXH+.16); bb(L,sx-.06,sx+.06,PY0-.06,PY1+.62,-2.55,2.55,[238,235,226]); bb(L,x>0?sx+.06:sx-.1,x>0?sx+.1:sx-.06,PY0+.02,PY1+.54,-2.47,2.47,[18,78,90]);
      if(!fallen){ const G=[]; (H.ilKit||(H.ilKit=IL(H))).letters(G,face('x',PXH+.22),0,(PY0+PY1)/2+.28,'שער',SIGNH,[246,244,236],{d0:.03,d1:.12}); if(x<0) G.forEach(e=>e[0].rotateY(PI)); s.g.push(...G); }
      bb(s.k,x>0?sx+.06:sx-.1,x>0?sx+.1:sx-.06,PY0-.14,PY0+.1,-1.9,1.9); bb(s.t,x>0?sx+.08:sx-.12,x>0?sx+.12:sx-.08,PY0-.1,PY0+.06,-1.85,1.85);
      if(!fallen) for(const z of [-6.8,-3.4,3.4,6.8]){ bb(L,x*(PXH+.02)-.12,x*(PXH+.02)+.12,PY0-.6,PY0-.1,z-.06,z+.06,DK); bb(L,x*(PXH+.1)-.2,x*(PXH+.1)+.2,PY0-.95,PY0-.6,z-.3,z+.3,DK); s.g.push([at(GEO(.4,.05,.5),x*(PXH+.12),PY0-.97,z,0,0,x*.3),LAMP]); } }
    if(!fallen){ bb(L,-.12,.12,PY0-.5,PY0,-.06,.06,DK); bb(L,-.16,.16,PY0-.7,PY0-.45,-.3,.25,[214,218,220]); bb(L,-.1,.1,PY0-.66,PY0-.5,.25,.32,[30,32,34]); }
    if(fallen){ L.forEach(e=>{ e[1]=e[1].map(v=>v*.55); }); const T=[...L,...s.t.slice(-2),...s.k.slice(-2)]; T.forEach(e=>{ e[0].translate(0,-PY0,-z0); e[0].rotateX(fallen); e[0].translate(0,y,z0+.4); }); }
    s.c.push(...L); };

  // ---- sill: concrete apron in panels, ground rail into both pockets, painted hazard edges, road studs ----
  const sill=(s,op,{rail=1,paint=1}={})=>{ const n=8; for(let i=0;i<n;i++) for(const x of [-1,1]){ const za=-op+i*2*op/n,zb=za+2*op/n; bb(s.c,x>0?.03:-TX-.16,x>0?TX+.16:-.03,0,SILL,za+.03,zb-.03,shade([160,158,152],.08)); }
    if(rail){ bb(s.c,-.22,.22,SILL,SILL+.03,-op-.3,op+.3,[96,104,110]); bb(s.c,-.06,.06,SILL+.03,SILL+.13,-op-.3,op+.3,GV); }
    if(paint) for(const x of [-1,1]){ const m2=Math.round(2*op/.6); for(let i=0;i<m2;i++) bb(s.c,x>0?TX-.36:-TX+.06,x>0?TX-.06:-TX+.36,SILL,SILL+.02,-op+i*2*op/m2,-op+(i+1)*2*op/m2,HZ(i));
      for(let i=0;i<9;i++){ const z=-op+.9+i*(2*op-1.8)/8; bb(s.g,x*.75-.08,x*.75+.08,SILL,SILL+.04,z-.05,z+.05,[255,230,150]); } } };
  const board=(x,z)=>H.siteboard(x,z,0);
  // broken tower top: blocks over the footprint cut to ragged heights between y0 and y0 + up, higher at the edges
  const ragTop=(s,sz,y0,up,cols=[[104,90,68],[88,77,60],[122,106,80],[140,122,92],[150,141,122]],posts=1)=>{ const nx=7,nz=9,dx=2*TX/nx,dz=(GL-.2-OP)/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const ed=Math.min(i,nx-1-i,j,nz-1-j),e=ed===0?1:ed===1?.45:.15; if(ed>0&&R()<.3) continue; const h=y0+up*e*(.15+R()*.85)*(.6+.4*Math.sin(j*1.7+i));
      B(s.c,sz,-TX+i*dx+.02,-TX+(i+1)*dx-.02,y0-.05,Math.max(y0+.05,h),OP+j*dz+.02,OP+(j+1)*dz-.02,shade(pick(cols),.3)); }
    if(posts) for(const [x,z,dx2,dz2] of [[-CX,CZ0,-.5,.3],[CX,CZ1,.4,-.6],[CX,CZ0,.2,.5]]) s.c.push([bg([x,y0,sz*z],[x+dx2*.4,y0+up*.9,sz*(z+dz2*.4)],.09,.09,4),[60,58,56]],[bg([x+dx2*.4,y0+up*.9,sz*(z+dz2*.4)],[x+dx2,y0+up*1.2,sz*(z+dz2)],.09,.09,4),[60,58,56]]); };
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[158,136,98],[124,108,80],[176,154,114],[92,85,72],[180,170,148]],ember=0,y0=0,flat=PLT)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*v),k=R(),w=k<.45?.6+R()*.8:.3+R()*.5,d=k<.45?.08+R()*.08:.25+R()*.35,l=k<.45?.6+R()*.7:.3+R()*.5,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.45?shade(pick(flat),.3).map(a=>a*.72):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.4,.12,.3),x,y+.14,z,0,R()*3,0),[255,122,32]]); } };
  const heapc=(s,x0,x1,z0,z1,h,n,cols,ember,y0)=>heap(s,x0,x1,z0,z1,h,n,[[140,128,106],[110,100,85],[162,149,124],[88,81,71]],ember,y0,[[200,190,168],[172,160,136]]);   // broken limestone for the wall gate
  const burn=(s,x0,x1,z0,z1,n=40)=>{ for(let i=0;i<n;i++){ const r=.5+R()*.9; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0004,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };

  // ---- wall stub: two slabs of the shared T-wall, from the post face (z = 12) to the tile edge (z = 14.4) ----
  // courses: 0 feet only, 1 snapped low, 2 one slab standing, 3 both; cope: razor coils
  const TW=twalls(H);
  const wallStub=(s,sz,{courses=3,cope=1,burnt=0}={})=>{ const E=[[JZ1,JZ1+1.2],[JZ1+1.2,GL]].map(([a,b])=>[Math.min(sz*a,sz*b),Math.max(sz*a,sz*b)]), o={burnt,team:burnt?0:1};
    E.forEach(([a,b],i)=>{ if(courses===0||(courses===2&&i===1)){ TW.foot(s,a,b,burnt?TW.BP[0]:0); return; } if(courses===1){ const y=i?2.2:1.35; TW.slab(s,a,b,{...o,y1:y}); if(burnt) TW.snap(s,a,b,y); return; } TW.slab(s,a,b,o); });
    if(cope&&courses===3){ E.forEach(([a,b])=>TW.picket(s,(a+b)/2)); TW.coils(s,Math.min(sz*JZ1,sz*GL),Math.max(sz*JZ1,sz*GL)); } };
  // cast gate post: concrete lifts, hazard corners, band, slit, lamps and a beacon on a flat lid
  // rows: lifts cast (0..5); fit: lid, slot, hazard corners, signals, lamps and beacon fitted; burnt: scorched
  const jamb=(s,sz,{signal='red',rows=5,fit=1,burnt=0}={})=>{ const Q=burnt?TW.BP:TW.WC, top=WPB+rows*(JH-WPB)/5, h=(JH-WPB)/5, zm=(JZ0+JZ1)/2;
    for(let i=0;i<2;i++) for(const [a,b] of [[-JX-.15,0],[0,JX+.15]]) B(s.c,sz,a+.015,b-.015,0,WPB,JZ0-.15+i*1.275+.015,JZ0-.15+(i+1)*1.275-.015,burnt?shade([128,118,100],.1):shade(pick(TW.FT),.08)); B(s.c,sz,-JX,JX,0,WPB-.05,JZ0,JZ1-.02,[84,76,62]);
    if(rows) B(s.c,sz,-JX+.06,JX-.06,WPB,top-.02,JZ0+.06,JZ1-.06,[60,54,44]);
    for(let k=0;k<rows;k++){ const y0=WPB+k*h+.012,y1=WPB+(k+1)*h-.012,P=k||burnt?Q:TW.DUST; for(const [a,b] of [[-JX,0],[0,JX]]) for(const [c,d] of k%2?[[JZ0,JZ1]]:[[JZ0,zm],[zm,JZ1]]) B(s.c,sz,a+(a?0:.012),b-(b?0:.012),y0,y1,c+(c===zm?.012:0),d-(d===zm?.012:0),shade(pick(P),.09)); }
    if(!fit) return;
    B(s.c,sz,-JX-.2,JX+.2,JH,JH+.22,JZ0-.2,JZ1+.05,[238,235,226]); for(const [a,b] of [[-JX-.1,0],[0,JX+.1]]) for(const [c,d] of [[JZ0-.1,zm],[zm,JZ1-.05]]) B(s.c,sz,a+.02,b-.02,JH+.22,JH+.3,c+.02,d-.02,shade(pick([[176,168,150],[166,158,141],[185,178,161]]),.1));
    slit(s,sz,JX,3.9,zm); B(s.k,sz,-JX-.07,JX+.07,JH-.7,JH-.36,JZ0-.07,JZ1-.02); B2(s.t,sz,JX+.06,JX+.1,JH-.65,JH-.41,JZ0+.02,JZ1-.1); B(s.t,sz,-JX-.0,JX+.0,JH-.65,JH-.41,JZ0-.1,JZ0-.06); B(s.t,sz,-JX+.1,JX-.1,JH-.65,JH-.41,JZ1-.05,JZ1+.0);
    // pocket slot, guide rollers, hazard corners
    B(s.k,sz,-.42,.42,SILL,LY1-.8,JZ0-.07,JZ0+.02); for(const x of [-.48,.48]) B(s.c,sz,x-.06,x+.06,SILL,LY1-.75,JZ0-.13,JZ0+.02,GV);
    for(const x of [-1,1]) for(let i=0;i<6;i++) B(s.c,sz,x>0?JX-.38:-JX-.06,x>0?JX+.06:-JX+.38,WPB+i*.45,WPB+(i+1)*.45,JZ0-.1,JZ0-.02,HZ(i));
    // signal heads, wall lamps on both faces, beacon on the lid
    for(const x of [-.85,.85]){ B(s.c,sz,x-.17,x+.17,2.9,3.7,JZ0-.2,JZ0-.02,DK); B(s.g,sz,x-.1,x+.1,3.38,3.58,JZ0-.23,JZ0-.18,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.1,x+.1,3.0,3.2,JZ0-.23,JZ0-.18,signal==='green'?[60,230,90]:[52,60,56]); }
    for(const x of [-1,1]){ B(s.c,sz,x>0?JX:-JX-.3,x>0?JX+.3:-JX,JH-1.3,JH-1.05,zm-.25,zm+.25,LG); B(s.g,sz,x>0?JX+.04:-JX-.26,x>0?JX+.26:-JX-.04,JH-1.33,JH-1.3,zm-.2,zm+.2,LAMP); }
    s.c.push([at(new THREE.CylinderGeometry(.2,.24,.14,10),0,JH+.37,sz*zm),GV]); s.g.push([at(new THREE.CylinderGeometry(.15,.15,.32,10),0,JH+.6,sz*zm),[255,170,40]]);
    for(const x of [-1,1]){ const z=JZ1-.35; s.c.push([bg([x*(JX-.3),JH+.28,sz*z],[x*(JX-.3),JH+1.2,sz*z],.05,.05,6),LG]); B(s.c,sz,x*(JX-.3)-.2,x*(JX-.3)+.2,JH+1.1,JH+1.4,z-.26,z+.26,DK); s.g.push([at(GEO(.05,.22,.42),x*(JX-.3)+x*.22,JH+1.22,sz*z,0,0,x*.5),LAMP]); } };
  // telescopic palisade leaf: two sections side by side in x, the leading one at x = side*.17
  const palisade=(s,sz,a,len,side)=>{ const b=a+len,x=side*.17,FR=[118,134,144],P=[[158,176,186],[146,165,176],[170,187,196]];
    B(s.c,sz,x-.07,x+.07,LY0,LY0+.26,a,b,FR); B(s.c,sz,x-.07,x+.07,4.45,4.65,a,b,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,a,a+.14,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,b-.14,b,FR); B(s.c,sz,x-.06,x+.06,2.4,2.55,a,b,FR);
    const n=Math.round(len/.26); for(let i=1;i<n;i++){ const z=a+i*len/n; B(s.c,sz,x-.05,x+.05,LY0+.26,4.45,z-.045,z+.045,shade(pick(P),.1)); B(s.c,sz,x-.05,x+.05,4.65,4.95,z-.03,z+.03,shade(pick(P),.1)); }
    for(let i=0;i<6;i++){ const za=a+i*len/6; B(s.c,sz,x-.09,x+.09,LY0+.03,LY0+.23,za,za+len/6,HZ(i)); }
    { const k=Math.round(len/.95); for(let i=0;i<k;i++) B(s.c,sz,x-.075,x+.075,LY0+.28,2.36,a+.14+i*(len-.28)/k+.015,a+.14+(i+1)*(len-.28)/k-.015,shade(pick(P),.12)); }
    { const n2=Math.round(len/.52); for(let i=0;i<=n2;i++) s.c.push([at(new THREE.ConeGeometry(.085,.34,4),x,5.05,sz*(a+Math.min(len-.08,Math.max(.08,i*len/n2)))),shade(pick(P),.1)]); }
    B(s.k,sz,x-.09,x+.09,4.48,4.62,a+.2,b-.2); B(s.t,sz,x-.1,x+.1,4.5,4.6,a+.24,b-.24);
    for(const z of [a+.5,b-.5]) s.c.push([at(new THREE.CylinderGeometry(.16,.16,.14,12),x,SILL+.16,sz*z,0,0,PI/2),[40,42,44]]); };
  // ragged broken top over a box footprint (z range mirrored by sz): blocks cut to heights between y0 and y0 + up, higher at the edges
  const rag=(s,sz,x0,x1,z0,z1,y0,up,{nx=5,nz=5,cols=[[104,94,78],[88,80,67],[122,110,91],[140,128,106],[156,144,121]]}={})=>{ const dx=(x1-x0)/nx,dz=(z1-z0)/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const ed=Math.min(i,nx-1-i,j,nz-1-j),e=ed===0?1:ed===1?.45:.15; if(ed>0&&R()<.3) continue; const h=y0+up*e*(.15+R()*.85)*(.6+.4*Math.sin(j*1.7+i));
      B(s.c,sz,x0+i*dx+.02,x0+(i+1)*dx-.02,y0-.05,Math.max(y0+.05,h),z0+j*dz+.02,z0+(j+1)*dz-.02,shade(pick(cols),.3)); } };
  // scorch a separately built part: darken it, strip team colour and lamps
  const scorch=(S2,f=.5)=>{ S2.c.forEach(e=>{ e[1]=e[1].map(v=>v*f); }); S2.t.length=0; S2.g.length=0; return S2; };
  // starter bars sticking up out of a cast part
  const bars=(s,sz,x0,x1,z0,z1,y0,y1,nx,nz)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x=x0+(x1-x0)*(i+.5)/nx,z=z0+(z1-z0)*(j+.5)/nz; s.c.push([bg([x,y0-.05,sz*z],[x,y1,sz*z],.025,.025,4),[118,82,62]]); } };
  return {heapc,slit,topstar,rag,scorch,bars,S,B,B2,flip,Fz,Fx,flush,turn,join,ragTop,towerBase,door,pocket,cab,antenna,leaf,portal,sill,board,heap,burn,wallStub,jamb,palisade,platesX,platesZ,PLT,PILQ,CAPQ,DK,GV,WT,HZ};
};

// the finished gate; open: leaves run back into the pockets, lights go green
const gateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,OP); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:open?'green':'red'}); K.cab(s,sz,H); open?K.leaf(s,sz,OP,{LL:LS}):K.leaf(s,sz,0); }
  K.portal(s); K.flush(s); K.topstar(H,1); K.topstar(H,-1); };

registerBuilding({ id:'il-gate', name:'Israeli Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,false); },

// 1: plinths for both towers and the apron cast, starter bars and the first column stubs, armour plates delivered
build1(H){ const {bb,bg,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[178,162,132]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[190,175,146]);
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]) K.B(s.c,sz,x-.13,x+.13,TOE,TOE+.9,za,zb,K.PILQ);
    for(let i=0;i<7;i++) for(const x of [-1.4,-.7,0,.7,1.4]) { const z=OP+.5+i*.62; s.c.push([bg([x,TOE,sz*z],[x,TOE+1.1,sz*z],.025,.025,4),[118,82,62]]); } }
  for(let j=0;j<4;j++) bb(s.c,-1.0,1.0,SILL+j*.12,SILL+.1+j*.12,-1.6+j*.05,1.6-j*.05,shade(pick(K.PLT),.2)); bb(s.c,-1.05,1.05,SILL,SILL+.02,-1.7,1.7,[176,134,84]);
  K.flush(s); siteboard(TX+.1,-OP-2.6,0); },

// 2: both tower frames up with their floors, the core of one tower cast to the cab floor, scaffold on the other
build2(H){ const {steelframe,scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[178,162,132]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[190,175,146]); }
  K.towerBase(s,1,{rows:2,capped:0}); K.flush(s);
  const C=H.ilKit||(H.ilKit=IL(H)); C.cframe({x0:-TX+.1,x1:TX-.1,z0:OP+.1,z1:GL-.3},[TB,CBT],{y0:3.4,nx:2,nz:2,w:.42,props:0}); C.cframe({x0:-TX+.1,x1:TX-.1,z0:-GL+.3,z1:-OP-.1},[3.4,TB],{y0:TOE,nx:2,nz:2,w:.42});
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,7.6,.1); siteboard(TX+.1,1.8,0); },

// 3: towers closed in, one cab still open on its inner side, portal lifted in, rail laid, no leaves yet
build3(H){ const {scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{paint:0}); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:'off'}); } K.cab(s,1,H); K.cab(s,-1,H,{part:0}); K.portal(s); K.flush(s);
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,9.4,.1); siteboard(TX+.2,1.6,0); },

// 1: just hit: cabs blown open and burnt, the portal down across the opening, a leaf knocked flat
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg,broken,face}=H, K=kit(H), s=K.S(), BP=[[140,118,82],[112,96,68],[158,135,95],[88,76,57]];
  K.burn(s,-2.3,2.3,-GL,GL); K.sill(s,OP,{paint:0});
  K.towerBase(s,1,{top:4.6,cols:BP,coreq:[84,72,55],capped:0,skip:(j,i)=>(j===2&&i===1)}); K.ragTop(s,1,4.6,2.2); K.towerBase(s,-1,{top:3.5,cols:BP,coreq:[84,72,55],capped:0,skip:(j,i)=>j===1&&i>1}); K.ragTop(s,-1,3.5,1.6);

  K.B(s.t,1,TX+.09,TX+.12,4.5,4.75,OP+.4,OP+1.6);
  // the portal truss dropped: one end still on the -z tower, the other down on the apron; one leaf flat on the ground
  K.portal(s,{fallen:Math.asin((4.3-.45)/(2*CZ0)),y:4.3}); K.leaf(s,1,0); const LF=K.S(); K.leaf(LF,-1,0); LF.t.length=0; for(const k of ['c','k']) LF[k].forEach(e=>e[0].rotateZ(.3)); K.join(s,LF);
  K.heap(s,-1.6,1.6,OP+.4,GL-.5,1.0,30,undefined,.1,5.0); K.heap(s,-1.6,1.6,-GL+.5,-OP-.4,.8,30,undefined,.1,3.8); K.heap(s,-2.3,2.3,-OP,OP,.7,80);
  K.flush(s); },

// 2: two low heaps where the towers stood, the bent truss across the apron, no team colour
destroyed2(H){ const {bb,shade,pick,at,GEO,bg}=H, K=kit(H), s=K.S();
  K.burn(s,-2.3,2.3,-GL,GL); K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[112,108,102]); K.ragTop(s,sz,TOE,1.0,undefined,0); K.heap(s,-2.2,2.2,sz>0?OP:-GL+.1,sz>0?GL-.1:-OP,1.0,60,undefined,0,.8); }
  const Q=[70,74,78]; for(const x of [-PXH,PXH]){ s.c.push([bg([x+.6,.45,-10.5],[x+.3,.6,-2.2],.13,.13,4),Q],[bg([x+.3,.6,-2.2],[x-.2,.4,8],.13,.13,4),Q]); }
  for(let i=0;i<11;i++) s.c.push([bg([.85-i*.09,.5,-10+i*1.6],[-.2-i*.06,.55,-9.2+i*1.6],.07,.07,4),Q]);
  s.c.push([at(GEO(1.1,.12,2.4),-1.2,.42,1.6,.1,.3,.06),[86,92,98]]);
  K.heap(s,-2.3,2.3,-OP,OP,.4,60); K.flush(s); }
});
function R3(H){ return H.R(); }

registerBuilding({ id:'il-gate-open', name:'Israeli Gate (open)', role:'Gate with the leaves run back into the towers · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,true); }});

// the finished wall gate; open: both telescopic leaves run back into the jamb piers, lights go green
const wallGateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,JZ0);
  for(const sz of [1,-1]){ const side=sz; K.wallStub(s,sz); K.jamb(s,sz,{signal:open?'green':'red'});
    if(open){ K.palisade(s,sz,JZ0+.05,PO-.1,side); K.palisade(s,sz,JZ0+.05,PO-.1,-side); } else { K.palisade(s,sz,.03,PL,side); K.palisade(s,sz,PB,PL,-side); } }
  K.flush(s); };
const WG_BOARD=[JX+.25,-(JZ0+JZ1)/2];               // site board: beside the -z jamb pier, posts on its plinth

registerBuilding({ id:'il-wall-gate', name:'Israeli Gate in a T-Wall', role:'Gate set in a concrete wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,false); },

// 1: apron and jamb plinths cast, starter bars in the jambs, wall stub plinths with the first post stubs, leaf sections delivered
build1(H){ const {bb,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,JZ0,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.jamb(s,sz,{rows:0,fit:0}); K.bars(s,sz,-JX+.2,JX-.2,JZ0+.2,JZ1-.2,WPB,1.3,4,4); K.wallStub(s,sz,{courses:0,cope:0,post:WPB+.5}); K.bars(s,sz,-.1,.1,JZ1+.3,GL-WPZ-.2,WPB,1.15,1,3); }
  // palisade sections stacked on bearers on the apron, rail lengths beside them
  for(const x of [-.7,.7]) bb(s.c,x-.08,x+.08,SILL,SILL+.12,-3.4,-.6,[150,120,84]);
  for(let j=0;j<4;j++) bb(s.c,-1.05,1.05,SILL+.12+j*.1,SILL+.2+j*.1,-3.3+j*.06,-.7-j*.06,shade(pick([[158,176,186],[146,165,176],[170,187,196]]),.1));
  for(let j=0;j<3;j++) bb(s.c,-.9+j*.3,-.75+j*.3,SILL,SILL+.12,.8,3.9,[96,104,110]);
  K.flush(s); siteboard(...WG_BOARD,0); },

// 2: jamb piers cast part way (one higher, with a scaffold against its opening face), wall stubs one and two courses up
build2(H){ const {scaffold,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,JZ0,{rail:0,paint:0});
  K.jamb(s,1,{rows:3,fit:0}); K.bars(s,1,-JX+.2,JX-.2,JZ0+.2,JZ1-.2,WPB+3*(JH-WPB)/5,WPB+3*(JH-WPB)/5+.7,4,3);
  K.jamb(s,-1,{rows:2,fit:0}); K.bars(s,-1,-JX+.2,JX-.2,JZ0+.2,JZ1-.2,WPB+2*(JH-WPB)/5,WPB+2*(JH-WPB)/5+.7,4,3);
  K.wallStub(s,1,{courses:2,cope:0,post:WPB+2*WCW+.5}); K.wallStub(s,-1,{courses:1,cope:0,post:WPB+WCW+.5});
  K.flush(s); scaffold(K.Fz(JZ0,-1),-JX,JX,WPB+3*(JH-WPB)/5,.1); siteboard(...WG_BOARD,0); },

// 3: piers finished and fitted (signals dark), wall stubs coped and wired, apron, rail and paint done, no leaves yet;
//    the scaffold still stands against the -z pier
build3(H){ const {scaffold,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,JZ0); for(const sz of [1,-1]){ K.wallStub(s,sz); K.jamb(s,sz,{signal:'off'}); }
  K.flush(s); scaffold(K.Fz(-JZ0,1),-JX,JX,JH-.7,.1); siteboard(...WG_BOARD,0); },

// 1: just hit: both piers broken off and burnt, one telescopic section knocked flat across the apron, the other leaf bent, rubble
destroyed1(H){ const K=kit(H), s=K.S(), T1=WPB+3*(JH-WPB)/5, T2=WPB+2*(JH-WPB)/5;
  K.burn(s,-2.2,2.2,-GL,GL); K.sill(s,JZ0,{paint:0});
  K.jamb(s,1,{rows:3,fit:0,burnt:1}); K.rag(s,1,-JX,JX,JZ0,JZ1,T1,1.5); K.jamb(s,-1,{rows:2,fit:0,burnt:1}); K.rag(s,-1,-JX,JX,JZ0,JZ1,T2,1.3);
  K.wallStub(s,1,{courses:1,cope:0,post:WPB+WCW+.3,burnt:1}); K.wallStub(s,-1,{courses:2,cope:0,burnt:1});
  // +z leaf: front section bent over on its rail, back section still in the slot; -z back section in its slot
  const A=K.scorch((()=>{ const t=K.S(); K.palisade(t,1,.03,PL,1); return t; })()); for(const k in A) A[k].forEach(e=>e[0].rotateZ(-.2)); K.join(s,A);
  K.join(s,K.scorch((()=>{ const t=K.S(); K.palisade(t,1,PB,PL,-1); K.palisade(t,-1,PB,PL,1); return t; })(),.55));
  // -z front section torn off its rail and lying flat across the apron
  const F=K.scorch((()=>{ const t=K.S(); K.palisade(t,-1,.03,PL,-1); return t; })(),.6);
  for(const k in F) F[k].forEach(e=>{ const g=e[0]; g.translate(.17,-LY0,.03+PL/2); g.rotateZ(Math.PI/2); g.rotateY(Math.PI/2); g.translate(0,0,-2.265); g.rotateY(.22); g.translate(.1,SILL+.09,-2.4); }); K.join(s,F);
  K.heapc(s,-1.3,1.3,JZ0,JZ1,1.0,22,undefined,.12,T1); K.heapc(s,-1.3,1.3,-JZ1,-JZ0,.9,20,undefined,.12,T2);
  K.heapc(s,-2.1,2.1,5.4,JZ0+.6,1.2,50,undefined,.08); K.heapc(s,-2.1,2.1,-JZ0-.6,-6.1,1.0,44,undefined,.08);
  K.heapc(s,-1.2,1.2,JZ1,GL-.4,.9,18);
  K.flush(s); },

// 2: low burnt heaps where the piers stood, wall stubs down to their plinths, a mangled section on the apron; no team colour
destroyed2(H){ const {bg}=H, K=kit(H), s=K.S();
  K.burn(s,-2.2,2.2,-GL,GL); K.sill(s,JZ0,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.jamb(s,sz,{rows:0,fit:0,burnt:1}); K.rag(s,sz,-JX,JX,JZ0,JZ1,WPB,.7); K.heapc(s,-1.7,1.7,JZ0-.5,JZ1+.3,1.0,44,undefined,0);
    K.wallStub(s,sz,{courses:0,cope:0,post:WPB+.45,burnt:1}); K.heapc(s,-1.0,1.0,JZ1,GL-.3,.55,14); }
  const F=K.scorch((()=>{ const t=K.S(); K.palisade(t,1,.03,PL,1); return t; })(),.45);
  for(const k in F) F[k].forEach(e=>{ const g=e[0]; g.translate(-.17,-LY0,-.03-PL/2); g.rotateZ(Math.PI/2); g.rotateY(Math.PI/2); g.translate(0,0,-2.265); g.rotateY(-.35); g.translate(-.2,SILL+.09,.4); }); K.join(s,F);
  const Q=[70,74,78]; s.c.push([bg([.9,.36,-2.6],[-.4,.42,-1.1],.06,.06,4),Q],[bg([-.4,.42,-1.1],[-1.1,.36,.2],.06,.06,4),Q]);
  K.heapc(s,-2.0,2.0,-8.2,8.2,.35,56); K.flush(s); }
});

registerBuilding({ id:'il-wall-gate-open', name:'Israeli Gate in a T-Wall (open)', role:'Gate in a concrete wall with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,true); }});
}
