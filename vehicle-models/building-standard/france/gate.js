// French gates, 1 × 6 tiles: `fr-gate` (closed, all six states), `fr-gate-open`, `fr-wall-gate` (closed, all six states), `fr-wall-gate-open`.
// Kept from the US gates: length, opening (|z| < 9.6), sill and rail, leaf positions shut and run back, tower and pier sizes, both faces alike.
// French, fr-gate: rampart towers in the sandstone, limestone chains and sloping merlons of fr-reinforced, guard rooms under steep slate pavilion
// roofs with zinc finials, dark green riveted leaves with crossed bracing, a green lattice girder with the sign CONTRÔLE.
// French, fr-wall-gate: limestone gate piers under small slate roofs, wrought-iron leaves with scroll rings, stubs that join fr-wall.
{
// ---------- shared by every state (metres) ----------
const GL=14.4, OP=9.6;                           // half length; half width of the opening (inner face of the towers)
const TX=2.05, TOE=.72, TB=6.2, CAPY=6.46;       // tower half depth, plinth top, top of the armoured base, top of its cap
const CB0=CAPY+.04, CBT=9.35, CX=TX-.3;          // guard cab: floor, roof, half depth
const CZ0=OP+.25, CZ1=GL-.72;                    // guard cab z range (on the +z tower)
const SILL=.1, LT=.15, LY0=.42, LY1=5.9, LL=9.6, LS=4.4; // sill height; leaf half thickness, bottom, top, length shut and length run back (telescoped)
const PY0=7.35, PY1=8.65, PXH=.55;               // portal truss: bottom and top chord heights, half depth
const ROWS=4, RY0=.8, RY1=6.1;                   // armour plate rows on the tower base (same as the reinforced wall)
// concrete wall parts (same profile as wall.js, so the wall gate joins a concrete wall run)
const WPB=.62, WCW=1.5, WPT=WPB+3*WCW, WCT=WPT+.2, WPOST=WPT+.44, WPX=.84, WPZ=.36, WPN=.56, WPLX=1.2, WCPX=.74, WCY=WCT+.5, WCR=.3, WCXO=.36;
const JZ0=9.6, JZ1=12, PL=5, PB=4.7, PO=4.75, JX=1.6, JH=7.3;          // wall gate: jamb pier z range, half depth, height (opening is |z| < 9.6); palisade section shut, second section start, section run back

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
// ---- rampart parts: THE SAME TEXT STANDS IN reinforced.js AND gate.js, change both together ----
const FORTC={PLT:[[204,178,136],[193,167,126],[213,189,149],[182,157,118],[200,173,132]], GRN:[[166,152,130],[154,141,120],[177,163,141],[143,131,112]], PALE:[[228,217,192],[219,207,181],[234,225,203]], CORE:[96,82,62], SLT:[[78,86,98],[68,76,88],[88,96,108],[61,68,79]]};
// broad parapet block standing on y at x,z: two courses of stone under a cast slab that slopes down to the outside. along: the face it shields runs along 'z' or 'x'
const rampart=(H,s,x,y,z,along='z',{w=1.02,h=1.42,d=.44,broken=0}={})=>{ const {THREE,GEO,PI,pick,shade}=H, o=(along==='x'?-Math.sign(z):Math.sign(x))||1, put=(g,q)=>{ if(along==='x') g.rotateY(PI/2); g.translate(x,y,z); s.c.push([g,q]); };
  const box=(a,b,c,e,f,g2,q)=>{ const g=GEO(b-a,e-c,g2-f); g.translate((a+b)/2,(c+e)/2,(f+g2)/2); put(g,q); }, h1=h*.62;
  box(-d/2+.03,d/2-.03,0,h1,-w/2+.03,w/2-.03,FORTC.CORE); for(let j=0;j<2;j++){ const c=j?0:.18*w; for(const [a,b] of [[-w/2,c-.012],[c+.012,w/2]]) box(-d/2,d/2,j*h1/2+.012,(j+1)*h1/2-.012,a,b,shade(pick(FORTC.PLT),.1)); } if(broken) return;
  const e=d/2+.05, P=[[-e,h1],[e,h1],[e,h1+(o>0?.12:h-h1)],[-e,h1+(o>0?h-h1:.12)]], g=new THREE.ExtrudeGeometry(new THREE.Shape(P.map(p=>new THREE.Vector2(...p))),{depth:w+.06,bevelEnabled:false}); g.translate(0,0,-w/2-.03); put(g,shade(pick(FORTC.PALE),.05)); };
// ---- end of the shared text ----
const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,face,CLAD,CONC,STEEL,GLASS,WARM,YEL}=H;
  const {PLT,GRN,PALE,CORE}=FORTC, PILQ=PALE[0], CAPQ=[222,212,188], GS=[[50,82,66],[44,74,59],[57,90,73],[47,78,62]], LG=[48,62,58], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const HZ=i=>i%2?[34,36,38]:[226,182,48], LAMP=[255,226,160];
  const S=()=>({c:[],t:[],k:[],g:[],p:[]});
  // box with its z range mirrored by sz (the -z tower is the +z tower mirrored; x is symmetric anyway)
  const B=(l,sz,x0,x1,y0,y1,z0,z1,q)=>bb(l,x0,x1,y0,y1,Math.min(sz*z0,sz*z1),Math.max(sz*z0,sz*z1),q);
  const B2=(l,sz,x0,x1,y0,y1,z0,z1,q)=>{ B(l,sz,x0,x1,y0,y1,z0,z1,q); B(l,sz,-x1,-x0,y0,y1,z0,z1,q); };
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const Fz=(z,dir)=>dir>0?face('z',z):flip(face('z',z)), Fx=(x,dir)=>dir>0?face('x',x):flip(face('x',x));
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); if(s.p.length) mesh(s.p,m.pane); };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };

  // oval stone medallion on the +X and -X sides at distance x from the middle, centre y,z
  const star=(s,sz,x,y,z,r,sides=[1,-1])=>{ for(const sd of sides) for(const [k,d,q] of [[1,.07,[232,223,201]],[.8,.1,[212,201,175]],[.64,.11,[86,94,106]]]){ const g=new THREE.CylinderGeometry(r*k*.78,r*k*.78,d,20); g.rotateZ(PI/2); g.scale(1,1.28,1); g.translate(sd*(x+d/2),y,sz*z); s.c.push([g,q]); } };
  const merlon=(...a)=>rampart(H,...a);
  // ---- stone gate tower (on the +z side when sz = 1) ----
  // armour plates on a vertical face. ax 'x': face at x = ±TX, s runs along z. ax 'z': face at z, s along x.
  const CL=2, course=(put,a0,a1,y0,y1,rows,cols,skip)=>{ const n=Math.max(1,Math.round((a1-a0)/1.15)),w=(a1-a0)/n,ch=(y1-y0)/rows/CL; for(let j=0;j<rows;j++) for(let c=0;c<CL;c++){ const k=j*CL+c,g=k<1,m2=Math.max(1,Math.round((a1-a0)/(g?1.1:.95))),e=(a1-a0)/m2,o=k%2?.5:0;
    for(let i=-1;i<m2;i++){ const a=Math.max(a0,a0+(i+o)*e),b=Math.min(a1,a0+(i+1+o)*e); if(b-a<.1||skip(j,Math.min(n-1,Math.max(0,Math.floor(((a+b)/2-a0)/w))))) continue; put(a+.028,b-.028,y0+k*ch+.028,y0+(k+1)*ch-.028,(g?.13:.07)+R()*.04,shade(pick(g&&cols===PLT?GRN:cols),.12)); } } };
  const platesX=(s,sz,z0,z1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ if(rows>0) course((a,b,c,d,o,q)=>B2(s.c,sz,TX-.02,TX+o,c,d,a,b,q),z0,z1,y0,y1,rows,cols,skip); };
  const platesZ=(s,sz,zf,dir,x0,x1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ if(rows>0) course((a,b,c,d,o,q)=>B(s.c,sz,a,b,c,d,Math.min(zf-dir*.02,zf+dir*o),Math.max(zf-dir*.02,zf+dir*o),q),x0,x1,y0,y1,rows,cols,skip); };
  // tower base: plinth, dark core, plates on all four faces (a slot left for the leaf on the inner face), edge angles, cap ledge
  const towerBase=(s,sz,{top=TB,rows=ROWS,plates=1,skip=()=>0,cols=PLT,coreq=CORE,capped=1,merl=1}={})=>{
    B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[150,140,122]); B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[160,150,131]);
    B(s.c,sz,-TX,TX,TOE,top,OP,GL-.2,coreq);
    if(plates){ const rh=(RY1-RY0)/ROWS,ry=Math.min(rows,Math.floor((top-RY0)/rh+.01)); platesX(s,sz,OP+.12,GL-.32,RY0,RY0+ry*rh,ry,cols,skip);
      platesZ(s,sz,OP,-1,-TX+.1,-.36,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,OP,-1,.36,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,GL-.2,1,-TX+.1,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); }
    // white stone quoins on granite feet
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]){ const n=Math.max(1,Math.round((top-TOE)/.66)),e=(top-TOE)/n,sx=Math.sign(x),lo=za<OP; for(let k=0;k<n;k++){ const a=k%2?.8:.42,b=k%2?.42:.8,o=.13; B(s.c,sz,Math.min(x+sx*o,x-sx*a),Math.max(x+sx*o,x-sx*a),TOE+k*e+.02,TOE+(k+1)*e-.02,lo?za:zb-b,lo?za+b:zb,shade(cols!==PLT?[128,117,97]:k<1?pick(GRN):pick(PALE),.07)); } }
    if(capped){ B(s.c,sz,-TX-.14,TX+.14,top-.02,CAPY,OP-.14,GL,CAPQ); B2(s.c,sz,TX+.14,TX+.17,top+.04,CAPY-.04,OP-.14,GL,[232,223,201]); B(s.c,sz,-TX-.14,TX+.14,top+.04,CAPY-.04,OP-.17,OP-.14,[232,223,201]);
      // cordon, a pale band and the team strip under the cap, merlons round the ledge below the guard room windows
      for(let i=0;i<11;i++){ const z=OP+.12+i*(GL-OP-.42)/11; { const w=(GL-OP-.42)/11; for(const x of [-TX-.06,TX+.06]) s.c.push([bg([x,top-.07,sz*(z-.1+.012)],[x,top-.07,sz*(z-.1+w)],.15,.15,8),shade([226,215,190],.06)]); } } B2(s.c,sz,TX,TX+.17,top-1.0,top-.8,OP+.12,GL-.32,[228,218,194]); B2(s.k,sz,TX,TX+.13,top-.72,top-.36,OP+.12,GL-.32); B2(s.t,sz,TX+.1,TX+.16,top-.67,top-.41,OP+.16,GL-.36);
      if(merl) for(const x of [-TX+.07,TX-.07]) for(const z of [OP+.42,OP+1.6,OP+2.84,OP+4.02]) merlon(s,x,CAPY,sz*z,'z',{w:1.0,h:.86,d:.34}); } };
  // staff door on both faces of a tower, with steps, canopy, lamp and vision slits above
  const door=(s,sz)=>{ const z=(OP+GL)/2+.6; B2(s.c,sz,TX+.1,TX+.2,TOE,TOE+2.55,z-.75,z+.75,[232,223,201]); B2(s.c,sz,TX+.15,TX+.26,TOE+.05,TOE+2.4,z-.6,z+.6,[40,68,54]); star(s,sz,TX+.09,TOE+3.35,z-1.75,.6); B2(s.c,sz,TX+.26,TX+.29,TOE+1.0,TOE+1.1,z+.3,z+.5,GV);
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
  // glazed guard cab with sheet cladding, ribbon windows on all faces, team band, flat roof, roof kit
  const cab=(s,sz,H2,{part=1}={})=>{ const {skin,glaze,trim,flat,unit,block}=H2, z0=sz>0?CZ0:-CZ1,z1=sz>0?CZ1:-CZ0,W0=CB0+1.0,W1=CB0+2.25;
    block(-CX,CX,z0,z1,CB0,CBT,m.black);
    const XF=[face('x',CX),flip(face('x',-CX))], ZF=[Fz(sz*CZ1,sz),Fz(sz*CZ0,-sz)];
    const C=FR(H2),zc=(z0+z1)/2,WX=[zc-1.15,zc,zc+1.15].map(z=>[z,(W0+W1)/2]),WZ=[[-.75,(W0+W1)/2],[.75,(W0+W1)/2]],wo={style:'plain',warm:.25,k:.5},bo={len:.85,h:.42,gap:.03};
    for(const F of XF){ C.wall(F,z0+.05,z1-.05,CB0,CBT,'ashlar',{...bo,holes:C.holes(WX,.78,W1-W0)}); if(part) C.fenetres(F,WX,.78,W1-W0,wo); C.stringcourse(F,z0,z1,CBT-.2,{h:.36,d:.16}); C.stringcourse(F,z0,z1,W0-.2,{h:.16,d:.13}); }
    ZF.forEach((F,i)=>{ C.wall(F,-CX+.05,CX-.05,CB0,CBT,'ashlar',{...bo,holes:C.holes(WZ,.95,W1-W0)}); if(part||i===0) C.fenetres(F,WZ,.95,W1-W0,wo); C.stringcourse(F,-CX,CX,CBT-.2,{h:.36,d:.16}); C.stringcourse(F,-CX,CX,W0-.2,{h:.16,d:.13}); });
    const y=CBT; if(!part) C.roofframe(ROOF(z0,z1,C)); else C.seamroof(ROOF(z0,z1,C));
    // corner trims, eave lamps over each face, antenna with team band on one tower
    for(const x of [-CX,CX]) for(const z of [CZ0,CZ1]) B(s.c,sz,x-.07,x+.07,CB0,CBT,z-.07,z+.07,[232,223,201]);
    for(const x of [-1,1]){ B(s.c,sz,x*(CX+.05)-.12*(x<0),x*(CX+.05)+.12*(x>0),W1+.25,W1+.45,(CZ0+CZ1)/2-.5,(CZ0+CZ1)/2+.5,DK); B(s.g,sz,x*(CX+.06)-.1*(x<0),x*(CX+.06)+.1*(x>0),W1+.2,W1+.25,(CZ0+CZ1)/2-.4,(CZ0+CZ1)/2+.4,LAMP); }
    // floodlights on the roof corners, aimed out over both faces; amber beacon
    for(const x of [-1,1]){ const xx=x*(CX-.3),zz=CZ1-.3; s.c.push([bg([xx,y+.1,sz*zz],[xx,y+1.6,sz*zz],.06,.06,6),LG]); B(s.c,sz,xx-.25,xx+.25,y+1.5,y+1.85,zz-.32,zz+.32,DK); s.g.push([at(GEO(.05,.28,.5),xx+x*.27,y+1.66,sz*zz,0,0,x*.5),LAMP]); } };
  const ROOF=(z0,z1,C)=>({x0:-CX,x1:CX,z0,z1,y:CBT,h:2.7,over:.3,kind:'hip',mat:'slate',fine:.55,s:.5,snow:0,band:1});
  // zinc finial with a thin team ring on the peak of each guard room
  const topstar=(H2,sz)=>{ const s=S(),z=sz*(CZ0+CZ1)/2,y=CBT+2.65,Z=[150,158,163]; s.c.push([bg([0,y,z],[0,y+1.5,z],.09,.03,6),Z],[at(new THREE.SphereGeometry(.2,10,8),0,y+.25,z),Z],[at(new THREE.SphereGeometry(.12,8,6),0,y+.85,z),Z]); s.t.push([at(new THREE.CylinderGeometry(.15,.15,.22,8),0,y+.55,z),[1,1,1]]); flush(s); };
  const antenna=(s,sz,y0)=>{ const L=[]; H.lattice(L,[0,y0,sz*(CZ1-.6)],[0,y0+3.2,sz*(CZ1-.6)],[1,0,0],[0,0,1],.16,[206,212,214],.045); s.c.push(...L); B(s.t,sz,-.22,.22,y0+2.3,y0+2.75,CZ1-.82,CZ1-.38); s.c.push([bg([0,y0+3.2,sz*(CZ1-.6)],[0,y0+4.1,sz*(CZ1-.6)],.03,.02,4),WT]); s.g.push([at(GEO(.12,.12,.12),0,y0+4.15,sz*(CZ1-.6)),[255,60,40]]); };

  // ---- heavy sliding leaf: steel frame, armour infill, hazard stripes on the bottom rail and the leading stile ----
  // runs from z = sz*a to sz*(a+LL); lead: which end meets the other leaf (the end nearer z = 0)
  const leaf=(s,sz,a,{plates=1,LL:LQ=LL}={})=>{ const LL=LQ,b=a+LL,cols=Math.round(LL/1.2),FR=[34,56,45],LP=GS;
    B(s.c,sz,-LT,LT,LY0,LY0+.32,a,b,FR); B(s.c,sz,-LT,LT,LY1-.3,LY1,a,b,FR); B(s.c,sz,-LT,LT,LY0,LY1,a,a+.22,FR); B(s.c,sz,-LT,LT,LY0,LY1,b-.22,b,FR); B(s.c,sz,-LT+.03,LT-.03,LY0,LY1,a,b,[24,40,32]);
    { const nb=LL>8?4:2,w=(LL-.44)/nb; for(let i=0;i<nb;i++) for(const sd of [1,-1]){ const z0=a+.22+i*w,z1=z0+w,x=sd*(LT+.07); for(const [p,q] of [[z0,z1],[z1,z0]]) s.c.push([bg([x,LY0+.4,sz*p],[x,LY1-.4,sz*q],.075,.075,4),[74,108,89]]); s.c.push([at(new THREE.CylinderGeometry(.3,.3,.1,12),sd*(LT+.12),(LY0+LY1)/2,sz*(z0+z1)/2,0,0,PI/2),[88,122,102]]); if(i) B(s.c,sz,x-.06,x+.06,LY0+.3,LY1-.3,z0-.08,z0+.08,[60,92,75]); } }
    for(const y of [2.3,4.1]) B(s.c,sz,-LT,LT,y-.1,y+.1,a,b,FR);
    const ys=[LY0+.32,2.2,2.4,4.0,4.2,LY1-.3]; if(plates) for(let r=0;r<3;r++) for(let i=0;i<cols;i++){ const z0=a+.22+i*(LL-.44)/cols,z1=z0+(LL-.44)/cols,q=shade(pick(LP),.16); B2(s.c,sz,LT-.02,LT+.05,ys[r*2]+.04,ys[r*2+1]-.04,z0+.04,z1-.04,q);
      for(const f of [.25,.75]) B2(s.c,sz,LT+.05,LT+.08,ys[r*2+1]-.2,ys[r*2+1]-.13,z0+(z1-z0)*f-.03,z0+(z1-z0)*f+.03,q.map(v=>v*.62)); }
    const n=Math.round(LL/.6); for(let i=0;i<n;i++) B2(s.c,sz,LT,LT+.04,LY0+.04,LY0+.28,a+i*LL/n,a+(i+1)*LL/n,HZ(i));
    for(let i=0;i<9;i++) B2(s.c,sz,LT,LT+.04,LY0+.32+i*(LY1-LY0-.62)/9,LY0+.32+(i+1)*(LY1-LY0-.62)/9,a+.02,a+.2,HZ(i));
    B2(s.k,sz,LT,LT+.03,LY1-.27,LY1-.03,a+.3,b-.3); B2(s.t,sz,LT+.02,LT+.05,LY1-.23,LY1-.07,a+.34,b-.34);
    for(const z of [a+.7,b-.7]){ s.c.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,SILL+.2,sz*z,0,0,PI/2),[40,42,44]]); B(s.c,sz,-.12,.12,SILL+.2,LY0+.05,z-.25,z+.25,DK); } };

  // ---- portal truss between the cabs: chords, web, sign, floodlights and a camera on both faces ----
  const portal=(s,{fallen=0,y=4.5}={})=>{ const L=[],Q=[58,88,74],z0=-CZ0,z1=CZ0,n=14;
    for(const x of [-PXH,PXH]){ for(const y of [PY0,PY1]) bb(L,x-.13,x+.13,y-.13,y+.13,z0,z1,Q);
      for(let i=0;i<n;i++){ const za=z0+i*(z1-z0)/n,zb=za+(z1-z0)/n; L.push([bg([x,i%2?PY1:PY0,za],[x,i%2?PY0:PY1,zb],.07,.07,4),Q]); L.push([bg([x,PY0,za],[x,PY1,za],.06,.06,4),Q]); } }
    for(let i=0;i<=n;i++){ const z=z0+i*(z1-z0)/n; bb(L,-PXH,PXH,PY1-.07,PY1+.07,z-.06,z+.06,Q); bb(L,-PXH,PXH,PY0-.07,PY0+.07,z-.06,z+.06,Q); }
    bb(L,-PXH-.1,PXH+.1,PY1+.13,PY1+.19,z0,z1,[84,112,98]); for(const x of [-1,1]) L.push([bg([x*(PXH+.05),PY1+.19,z0],[x*(PXH+.05),PY1+.19,z1],.025,.025,4),GV]);
    for(const x of [-1,1]){ const sx=x*(PXH+.16); bb(L,sx-.06,sx+.06,PY0+.1,PY1-.1,-2.75,2.75,[236,226,200]); bb(L,x>0?sx+.06:sx-.1,x>0?sx+.1:sx-.06,PY0+.14,PY1-.14,-2.69,2.69,[34,74,56]);
      if(!fallen){ const G=[]; FR(H).letters(G,face('x',PXH+.22),0,PY0+.56,'CONTRÔLE',.68,[242,232,206],{d0:.03,d1:.12}); if(x<0) G.forEach(e=>e[0].rotateY(PI)); s.g.push(...G); }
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
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[142,122,92],[116,100,76],[160,140,108],[88,81,70],[176,166,145]],ember=0,y0=0,flat=PLT)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*v),k=R(),w=k<.45?.6+R()*.8:.3+R()*.5,d=k<.45?.08+R()*.08:.25+R()*.35,l=k<.45?.6+R()*.7:.3+R()*.5,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.45?shade(pick(flat),.3).map(a=>a*.72):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.4,.12,.3),x,y+.14,z,0,R()*3,0),[255,122,32]]); } };
  const heapc=(s,x0,x1,z0,z1,h,n,cols,ember,y0)=>heap(s,x0,x1,z0,z1,h,n,[[140,128,106],[110,100,85],[162,149,124],[88,81,71]],ember,y0,[[214,202,174],[180,167,140]]);   // broken limestone for the wall gate
  const burn=(s,x0,x1,z0,z1,n=40)=>{ for(let i=0;i<n;i++){ const r=.5+R()*.9; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0004,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };

  // ---- stone wall stub: the shared masonry of wall.js, from the jamb face (z = 12) to the tile edge (z = 14.4), half a pier at the edge ----
  // courses: lifts of stone set (0..3); post: top of the pier when the stub is unfinished; cope: coping and wire
  const MS=masonry(H,GL);
  const wallStub=(s,sz,{courses=3,cope=1,post=WPOST,burnt=0}={})=>{ const r=(a,b)=>[Math.min(sz*a,sz*b),Math.max(sz*a,sz*b)], za=JZ1, zb=GL-WPZ, PQ=[[136,124,104],[108,98,84],[150,138,116]], [p0,p1]=r(zb,GL), [w0,w1]=r(za,zb), [f0,f1]=r(za,GL);
    MS.plinth(s,f0,f1,WPB,burnt?[134,124,106]:undefined); MS.post(s,p0,p1,post,{cap:cope,...(burnt?{cols:PQ}:{})}); MS.panels(s,w0,w1,[0,1,2].slice(0,courses),burnt?{cols:PQ,team:0}:{});
    if(courses<3||!cope) return; MS.coping(s,w0,w1); MS.bracket(s,(w0+w1)/2); MS.coil(s,f0,f1); };
  // cast jamb pier with panel joints, pale arrises, hazard corners, band, lamps and a beacon
  // rows: panel courses cast (0..5); fit: cap, slot, hazard corners, signals, lamps and beacon fitted; burnt: scorched panels
  const jamb=(s,sz,{signal='red',rows=5,fit=1,burnt=0}={})=>{ const Q=burnt?[[136,124,104],[108,98,84],[150,138,116]]:MS.PO, top=WPB+rows*(JH-WPB)/5, n=rows*2, h=(JH-WPB)/10;
    for(let i=0;i<3;i++) for(const [a,b] of [[-JX-.15,0],[0,JX+.15]]) B(s.c,sz,a+.015,b-.015,0,WPB,JZ0-.15+i*.85+.015,JZ0-.15+(i+1)*.85-.015,burnt?shade([128,118,100],.1):shade(pick(MS.PL),.08)); B(s.c,sz,-JX,JX,0,WPB-.05,JZ0,JZ1-.02,[84,76,62]);
    if(rows) B(s.c,sz,-JX+.06,JX-.06,WPB,top-.02,JZ0+.06,JZ1-.06,burnt?[60,54,44]:MS.MORT);
    // courses of cut stone, joints broken in turn, every other course standing out a little
    for(let k=0;k<n;k++){ const y0=WPB+k*h+.014,y1=WPB+(k+1)*h-.014,o=k%2?.045:0,X=k%2?[-JX-o,-.55,.55,JX+o]:[-JX,-1.1,0,1.1,JX],zm=k%2?JZ0+.8:JZ0+1.5; for(let i=0;i<X.length-1;i++) for(const [a,b] of [[JZ0-o,zm],[zm,JZ1]]) B(s.c,sz,X[i]+(i?.012:0),X[i+1]-(i<X.length-2?.012:0),y0,y1,a+(a===zm?.012:0),b-(b===zm?.012:0),shade(pick(Q),.1)); }
    if(!fit) return;
    B(s.c,sz,-JX-.14,JX+.14,JH,JH+.12,JZ0-.14,JZ1+.0,[226,216,192]); FR(H).seamroof({kind:'hip',x0:-JX-.02,x1:JX+.02,z0:sz>0?JZ0-.04:-JZ1+.12,z1:sz>0?JZ1-.12:-JZ0+.04,y:JH+.2,h:1.05,over:.1,mat:'slate',fine:.5,s:.4,band:0,snow:0}); star(s,sz,JX+.03,4.4,(JZ0+JZ1)/2,.72); B(s.k,sz,-JX-.07,JX+.07,JH-.7,JH-.36,JZ0-.07,JZ1-.02); B2(s.t,sz,JX+.06,JX+.1,JH-.65,JH-.41,JZ0+.02,JZ1-.1); B(s.t,sz,-JX-.0,JX+.0,JH-.65,JH-.41,JZ0-.1,JZ0-.06); B(s.t,sz,-JX+.1,JX-.1,JH-.65,JH-.41,JZ1-.05,JZ1+.0);
    // pocket slot, guide rollers, hazard corners
    B(s.k,sz,-.42,.42,SILL,LY1-.8,JZ0-.07,JZ0+.02); for(const x of [-.48,.48]) B(s.c,sz,x-.06,x+.06,SILL,LY1-.75,JZ0-.13,JZ0+.02,GV);
    for(const x of [-1,1]) for(let i=0;i<6;i++) B(s.c,sz,x>0?JX-.38:-JX-.06,x>0?JX+.06:-JX+.38,WPB+i*.45,WPB+(i+1)*.45,JZ0-.1,JZ0-.02,HZ(i));
    // signal heads, wall-pack lamps on both faces, beacon on the cap
    for(const x of [-.85,.85]){ B(s.c,sz,x-.17,x+.17,2.9,3.7,JZ0-.2,JZ0-.02,DK); B(s.g,sz,x-.1,x+.1,3.38,3.58,JZ0-.23,JZ0-.18,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.1,x+.1,3.0,3.2,JZ0-.23,JZ0-.18,signal==='green'?[60,230,90]:[52,60,56]); }
    for(const x of [-1,1]){ const z=(JZ0+JZ1)/2; B(s.c,sz,x>0?JX:-JX-.3,x>0?JX+.3:-JX,JH-1.3,JH-1.05,z-.25,z+.25,LG); B(s.g,sz,x>0?JX+.04:-JX-.26,x>0?JX+.26:-JX-.04,JH-1.33,JH-1.3,z-.2,z+.2,LAMP); }
    s.c.push([at(new THREE.CylinderGeometry(.2,.24,.14,10),0,JH+1.28,sz*(JZ0+JZ1)/2),GV]); s.g.push([at(new THREE.CylinderGeometry(.15,.15,.32,10),0,JH+1.5,sz*(JZ0+JZ1)/2),[255,170,40]]);
    for(const x of [-1,1]){ const z=JZ1-.35; s.c.push([bg([x*(JX-.3),JH+.22,sz*z],[x*(JX-.3),JH+1.2,sz*z],.05,.05,6),LG]); B(s.c,sz,x*(JX-.3)-.2,x*(JX-.3)+.2,JH+1.1,JH+1.4,z-.26,z+.26,DK); s.g.push([at(GEO(.05,.22,.42),x*(JX-.3)+x*.22,JH+1.22,sz*z,0,0,x*.5),LAMP]); } };
  // telescopic palisade leaf: two sections side by side in x, the leading one at x = side*.17
  const palisade=(s,sz,a,len,side)=>{ const b=a+len,x=side*.17,FR=[36,58,48],P=[[50,78,65],[44,70,58],[57,87,73]];
    B(s.c,sz,x-.07,x+.07,LY0,LY0+.26,a,b,FR); B(s.c,sz,x-.07,x+.07,4.45,4.65,a,b,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,a,a+.14,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,b-.14,b,FR); B(s.c,sz,x-.06,x+.06,2.4,2.55,a,b,FR);
    const n=Math.round(len/.26); for(let i=1;i<n;i++){ const z=a+i*len/n; B(s.c,sz,x-.05,x+.05,LY0+.26,4.45,z-.045,z+.045,shade(pick(P),.1)); B(s.c,sz,x-.05,x+.05,4.65,4.95,z-.03,z+.03,shade(pick(P),.1)); }
    for(let i=0;i<6;i++){ const za=a+i*len/6; B(s.c,sz,x-.09,x+.09,LY0+.03,LY0+.23,za,za+len/6,HZ(i)); }
    if(len>=PL&&Math.abs(a-.03)<.01){ const y=2.75,zc=a+len/2; const IQ=[92,126,108]; for(const r0 of [1.02,.5]) s.c.push([at(new THREE.TorusGeometry(r0,.07,5,24),x,y,sz*zc,0,PI/2,0),IQ]); for(let k=0;k<8;k++){ const t=k*PI/4; s.c.push([bg([x,y+Math.cos(t)*.5,sz*zc+Math.sin(t)*.5],[x,y+Math.cos(t)*1.0,sz*zc+Math.sin(t)*1.0],.05,.05,4),IQ]); } for(const o of [-1.75,1.75]) for(const v of [-.62,.62]) s.c.push([at(new THREE.TorusGeometry(.5,.055,5,18),x,y+v,sz*(zc+o),0,PI/2,0),IQ]); }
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
  return {heapc,star,topstar,rag,scorch,bars,S,B,B2,flip,Fz,Fx,flush,turn,join,ragTop,towerBase,door,pocket,cab,antenna,leaf,portal,sill,board,heap,burn,wallStub,jamb,palisade,platesX,platesZ,PLT,PILQ,CAPQ,DK,GV,WT,HZ};
};

// the finished gate; open: leaves run back into the pockets, lights go green
const gateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,OP); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:open?'green':'red'}); K.cab(s,sz,H); open?K.leaf(s,sz,OP,{LL:LS}):K.leaf(s,sz,0); }
  K.portal(s); K.flush(s); K.topstar(H,1); K.topstar(H,-1); };

registerBuilding({ id:'fr-gate', name:'Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,false); },

// 1: plinths for both towers and the apron cast, starter bars and the first column stubs, armour plates delivered
build1(H){ const {bb,bg,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[150,140,122]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[160,150,131]);
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]) K.B(s.c,sz,x-.13,x+.13,TOE,TOE+.9,za,zb,K.PILQ);
    for(let i=0;i<7;i++) for(const x of [-1.4,-.7,0,.7,1.4]) { const z=OP+.5+i*.62; s.c.push([bg([x,TOE,sz*z],[x,TOE+1.1,sz*z],.025,.025,4),[118,82,62]]); } }
  for(let j=0;j<4;j++) bb(s.c,-1.0,1.0,SILL+j*.12,SILL+.1+j*.12,-1.6+j*.05,1.6-j*.05,shade(pick(K.PLT),.2)); bb(s.c,-1.05,1.05,SILL,SILL+.02,-1.7,1.7,[176,134,84]);
  K.flush(s); siteboard(TX+.1,-OP-2.6,0); },

// 2: both tower frames up with their floors, the core of one tower cast to the cab floor, scaffold on the other
build2(H){ const {steelframe,scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[150,140,122]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[160,150,131]); }
  K.towerBase(s,1,{rows:2,capped:0}); K.flush(s);
  steelframe(-TX+.1,TX-.1,CZ0,CZ1,CBT,{nx:2,nz:2,floors:3}); steelframe(-TX+.1,TX-.1,-CZ1,-CZ0,CBT,{nx:2,nz:2,floors:3});
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,7.6,.1); siteboard(TX+.1,1.8,0); },

// 3: towers closed in, one cab still open on its inner side, portal lifted in, rail laid, no leaves yet
build3(H){ const {scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{paint:0}); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:'off'}); } K.cab(s,1,H); K.cab(s,-1,H,{part:0}); K.portal(s); K.flush(s);
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,9.4,.1); siteboard(TX+.2,1.6,0); },

// 1: just hit: cabs blown open and burnt, the portal down across the opening, a leaf knocked flat
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg,broken,face}=H, K=kit(H), s=K.S(), BP=[[134,116,88],[110,95,73],[150,131,101],[86,74,57]];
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

registerBuilding({ id:'fr-gate-open', name:'Gate (open)', role:'Gate with the leaves run back into the towers · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,true); }});

// the finished wall gate; open: both telescopic leaves run back into the jamb piers, lights go green
const wallGateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,JZ0);
  for(const sz of [1,-1]){ const side=sz; K.wallStub(s,sz); K.jamb(s,sz,{signal:open?'green':'red'});
    if(open){ K.palisade(s,sz,JZ0+.05,PO-.1,side); K.palisade(s,sz,JZ0+.05,PO-.1,-side); } else { K.palisade(s,sz,.03,PL,side); K.palisade(s,sz,PB,PL,-side); } }
  K.flush(s); };
const WG_BOARD=[JX+.25,-(JZ0+JZ1)/2];               // site board: beside the -z jamb pier, posts on its plinth

registerBuilding({ id:'fr-wall-gate', name:'Gate in a Stone Wall', role:'Gate set in a concrete wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,false); },

// 1: apron and jamb plinths cast, starter bars in the jambs, wall stub plinths with the first post stubs, leaf sections delivered
build1(H){ const {bb,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,JZ0,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.jamb(s,sz,{rows:0,fit:0}); K.bars(s,sz,-JX+.2,JX-.2,JZ0+.2,JZ1-.2,WPB,1.3,4,4); K.wallStub(s,sz,{courses:0,cope:0,post:WPB+.5}); K.bars(s,sz,-.1,.1,JZ1+.3,GL-WPZ-.2,WPB,1.15,1,3); }
  // palisade sections stacked on bearers on the apron, rail lengths beside them
  for(const x of [-.7,.7]) bb(s.c,x-.08,x+.08,SILL,SILL+.12,-3.4,-.6,[150,120,84]);
  for(let j=0;j<4;j++) bb(s.c,-1.05,1.05,SILL+.12+j*.1,SILL+.2+j*.1,-3.3+j*.06,-.7-j*.06,shade(pick([[50,78,65],[44,70,58],[57,87,73]]),.1));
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
  K.wallStub(s,1,{courses:1,cope:0,post:WPB+WCW+.3,burnt:1}); K.wallStub(s,-1,{courses:3,cope:0,post:WPT});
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

registerBuilding({ id:'fr-wall-gate-open', name:'Gate in a Stone Wall (open)', role:'Gate in a concrete wall with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,true); }});
}
