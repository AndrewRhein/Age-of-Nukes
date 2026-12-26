// Chinese gate (cn-gate, cn-gate-open), 1 × 6 tiles, and the gate in a concrete wall (cn-wall-gate, cn-wall-gate-open): the same plan as `gate`.
// Kept to the centimetre: the opening (|z| < 9.6, the middle four tiles), the flat apron and rail, both leaves in every position, the leaf pockets,
// tower and pier footprints, wall ends that join cn-reinforced and cn-wall. The two faces are alike, as in the original.
// Chinese: towers of dressed stone with a belt of steel armour and a tiled guard house on each, a red portal truss under a tiled roof with a 营门 (barracks gate) board,
// deep red armoured leaves with rows of brass studs; the wall gate has grey brick piers under hipped tile roofs. Nothing rises above the original.
// Carries copies of the wall parts of cn-wall (wall.js) and the stone of cn-reinforced (reinforced.js): change them together.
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
const WPB=.62, WCW=1.5, WPT=WPB+3*WCW, WCT=WPT+.2, WPOST=WPT+.44, WPX=.84, WPZ=.36, WPN=.3, WPLX=1.2, WCPX=.62, WCY=WCT+.5, WCR=.3, WCE=WPT+.04, WCRG=WCT+.1;
const EAV=8.95, RDG=10.5;                       // guard house roof: eave and ridge
const JZ0=9.6, JZ1=12, PL=5, PB=4.7, PO=4.75, JX=1.6, JH=7.3;          // wall gate: jamb pier z range, half depth, height (opening is |z| < 9.6); palisade section shut, second section start, section run back

const kit=H=>{
  const {bb,shade,pick,GEO,at,THREE,PI,R,J,mesh,m,bg,face,CLAD,CONC,STEEL,GLASS,WARM,YEL}=H, C=CN(H), TILE=C.GREEN_TILE;
  const STN=[[158,151,135],[148,142,127],[168,161,144],[140,134,121],[163,154,136]], BRK=[[132,132,126],[122,123,118],[142,141,134],[114,116,112]], CAPS=[196,189,172], MORT=[104,99,88], RD=[[126,36,28],[114,32,26],[136,42,32]], BRS=[200,160,78];
  const PLT=[[120,128,132],[112,120,125],[128,135,138],[106,114,119],[124,131,134]], PILQ=[74,82,90], CAPQ=[182,175,158], DK=[52,58,62], GV=[176,184,188], WT=[222,226,226];
  const HZ=i=>i%2?[26,24,22]:[226,170,38], LAMP=[255,226,160];
  const S=()=>({c:[],t:[],k:[],g:[],p:[]});
  // box with its z range mirrored by sz (the -z tower is the +z tower mirrored; x is symmetric anyway)
  const B=(l,sz,x0,x1,y0,y1,z0,z1,q)=>bb(l,x0,x1,y0,y1,Math.min(sz*z0,sz*z1),Math.max(sz*z0,sz*z1),q);
  const B2=(l,sz,x0,x1,y0,y1,z0,z1,q)=>{ B(l,sz,x0,x1,y0,y1,z0,z1,q); B(l,sz,-x1,-x0,y0,y1,z0,z1,q); };
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const Fz=(z,dir)=>dir>0?face('z',z):flip(face('z',z)), Fx=(x,dir)=>dir>0?face('x',x):flip(face('x',x));
  const flush=s=>{ if(s.c.length) mesh(s.c); if(s.t.length) mesh(s.t,m.team); if(s.k.length) mesh(s.k,m.black); if(s.g.length) mesh(s.g,m.sign); if(s.p.length) mesh(s.p,m.pane); };
  const turn=(s,a)=>{ for(const k in s) s[k].forEach(e=>e[0].rotateY(a)); };
  const join=(a,b)=>{ for(const k in a) a[k].push(...b[k]); };

  // small tiled coping along Z, mirrored about x = 0: eave at half width hw and height ye, ridge at yr. Rolls keep an even pitch, so runs meet cleanly on a tile edge
  const tiles=(l,z0,z1,hw,ye,yr,{cols=TILE,p=.3,cap=1}={})=>{ const n=Math.max(1,Math.round((z1-z0)/p)),w=(z1-z0)/n,ln=Math.hypot(hw,yr-ye),a=Math.atan2(yr-ye,hw);
    for(const sd of [1,-1]){ for(let i=0;i<n;i++) l.push([at(GEO(ln,.07,w),sd*hw/2,(ye+yr)/2,z0+(i+.5)*w,0,0,-sd*a),shade(pick(cols),.2).map(v=>v*.6)]);
      for(let i=0;i<n;i++){ const z=z0+(i+.5)*w,q=shade(pick(cols),.22); l.push([bg([sd*(hw+.02),ye+.05,z],[sd*.04,yr+.04,z],w*.27,w*.27,6),q]); } }
    if(cap){ bb(l,-.1,.1,yr-.04,yr+.1,z0,z1,shade(cols[2],.06)); bb(l,-.06,.06,yr+.1,yr+.14,z0,z1,shade(cols[4],.06)); } };
  // small hipped tile roof over the rectangle cx,cz ± hx,hz (ridge along the longer side), corners turned up
  const hip=(l,cx,cz,hx,hz,ye,yr,{cols=TILE,p=.32,knob=.3,tip=.2,r=.07}={})=>{ const rx=Math.max(0,hx-hz),rz=Math.max(0,hz-hx),E=[[hx,hz],[-hx,hz],[-hx,-hz],[hx,-hz]],T=[[rx,rz],[-rx,rz],[-rx,-rz],[rx,-rz]],P=[],V=(q,y)=>[cx+q[0],y,cz+q[1]];
    const tri=(a,b,c)=>{ const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]); u[2]*w[0]-u[0]*w[2]<0?P.push(...a,...c,...b):P.push(...a,...b,...c); };
    for(let i=0;i<4;i++){ const j=(i+1)%4; tri(V(E[i],ye),V(E[j],ye),V(T[j],yr)); if(T[i][0]!==T[j][0]||T[i][1]!==T[j][1]) tri(V(E[i],ye),V(T[j],yr),V(T[i],yr)); }
    const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.computeVertexNormals(); l.push([g,cols[3].map(v=>v*.62)]); bb(l,cx-hx,cx+hx,ye-.1,ye,cz-hz,cz+hz,[96,44,34]);
    // rolls: s along the eave, U half eave, O slope run, I ridge half length on that side
    const side=(U,I,O,N,put)=>{ const n=Math.max(2,Math.round(2*U/p)),w=2*U/n; for(let i=0;i<n;i++){ const s=-U+(i+.5)*w,t=Math.abs(s)<=I?1:(U-Math.abs(s))/(U-I); if(t<.12) continue; const d0=N+.02,d1=N-O*t,y=v=>ye+(yr-ye)*v+.04; l.push([bg(put(s,d0,y(0)),put(s,d1,y(t)),r,r,6),shade(pick(cols),.22)]); } };
    for(const sd of [1,-1]){ side(hz,rz,hx-rx,hx,(s,d,y)=>[cx+sd*d,y,cz+s]); side(hx,rx,hz-rz,hz,(s,d,y)=>[cx+s,y,cz+sd*d]); }
    const lt=cols[2].map(v=>Math.min(255,v*1.12)); for(let i=0;i<4;i++){ const a=V(E[i],ye+.08),b=V(T[i],yr+.06),k=(x,c)=>x-(b[c]-a[c])*.06; l.push([bg(a,b,r*1.35,r*1.35,6),lt]); if(tip) l.push([bg(a,[k(a[0],0),ye+.08+tip,k(a[2],2)],r*1.35,r*.8,6),lt]); }
    if(rx+rz>.02){ l.push([bg(V(T[0],yr+.1),V(T[2],yr+.1),r*1.7,r*1.7,6),lt]); if(knob) for(const q of [T[0],T[2]]) bb(l,cx+q[0]-r*1.5,cx+q[0]+r*1.5,yr,yr+knob,cz+q[1]-r*1.5,cz+q[1]+r*1.5,lt); }
    else if(knob) l.push([at(new THREE.SphereGeometry(knob*.45,8,6),cx,yr+knob*.55,cz),lt]); };
  // ---- armoured gate tower (on the +z side when sz = 1) ----
  // armour plates on a vertical face. ax 'x': face at x = ±TX, s runs along z. ax 'z': face at z, s along x.
  const platesX=(s,sz,z0,z1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ const n=Math.max(1,Math.round((z1-z0)/1.15)),w=(z1-z0)/n,rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(j,i)) continue; const a=z0+i*w,q=shade(pick(cols),.18),o=R()*.025,ya=y0+j*rh;
      if(j<ROWS-1){ for(let k=0;k<2;k++){ const c=a+w*((j*2+k)%2?.32:.68),h=rh/2; for(const [p,t] of [[a,c],[c,a+w]]) B2(s.c,sz,TX-.02,TX+.09+R()*.025,ya+k*h+.02,ya+(k+1)*h-.02,p+.018,t-.018,shade(pick(cols===PLT?STN:cols),.2)); } continue; }
      B2(s.c,sz,TX,TX+.09+o,ya+.035,ya+rh-.035,a+.035,a+w-.035,q); for(const f of [.3,.7]) B2(s.c,sz,TX+.09+o,TX+.13+o,ya+rh-.22,ya+rh-.15,a+w*f-.035,a+w*f+.035,q.map(v=>v*.62)); } };
  const platesZ=(s,sz,zf,dir,x0,x1,y0,y1,rows,cols=PLT,skip=()=>0)=>{ const n=Math.max(1,Math.round((x1-x0)/1.1)),w=(x1-x0)/n,rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(j,i)) continue; const a=x0+i*w,q=shade(pick(cols),.18),o=R()*.025,ya=y0+j*rh,d0=zf+dir*0,d1=zf+dir*(.09+o);
      if(j<ROWS-1){ for(let k=0;k<2;k++){ const c=a+w*((j*2+k)%2?.32:.68),h=rh/2,e0=zf-dir*.02,e1=zf+dir*(.09+R()*.025); for(const [p,t] of [[a,c],[c,a+w]]) B(s.c,sz,p+.018,t-.018,ya+k*h+.02,ya+(k+1)*h-.02,Math.min(e0,e1),Math.max(e0,e1),shade(pick(cols===PLT?STN:cols),.2)); } continue; }
      B(s.c,sz,a+.035,a+w-.035,ya+.035,ya+rh-.035,Math.min(d0,d1),Math.max(d0,d1),q); for(const f of [.3,.7]) B(s.c,sz,a+w*f-.035,a+w*f+.035,ya+rh-.22,ya+rh-.15,Math.min(d1,d1+dir*.04),Math.max(d1,d1+dir*.04),q.map(v=>v*.62)); } };
  // tower base: plinth, dark core, plates on all four faces (a slot left for the leaf on the inner face), edge angles, cap ledge
  const towerBase=(s,sz,{top=TB,rows=ROWS,plates=1,skip=()=>0,cols=PLT,coreq=MORT,capped=1}={})=>{
    B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[132,129,122]); B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[146,143,135]);
    B(s.c,sz,-TX,TX,TOE,top,OP,GL-.2,coreq);
    if(plates){ const rh=(RY1-RY0)/ROWS,ry=Math.min(rows,Math.floor((top-RY0)/rh+.01)); platesX(s,sz,OP+.12,GL-.32,RY0,RY0+ry*rh,ry,cols,skip);
      platesZ(s,sz,OP,-1,-TX+.1,-.36,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,OP,-1,.36,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); platesZ(s,sz,GL-.2,1,-TX+.1,TX-.1,RY0,RY0+ry*rh,ry,cols,skip); }
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]) B(s.c,sz,x-.13,x+.13,TOE,top,za,zb,PILQ);
    if(capped){ B(s.c,sz,-TX-.14,TX+.14,top-.02,CAPY,OP-.14,GL,CAPQ); B2(s.c,sz,TX+.14,TX+.17,top+.04,CAPY-.04,OP-.14,GL,CAPS); B(s.c,sz,-TX-.14,TX+.14,top+.04,CAPY-.04,OP-.17,OP-.14,CAPS); } };
  // staff door on both faces of a tower, with steps, canopy, lamp and vision slits above
  const door=(s,sz)=>{ const z=(OP+GL)/2+.6; B2(s.c,sz,TX+.1,TX+.2,TOE,TOE+2.55,z-.75,z+.75,CAPS); B2(s.c,sz,TX+.15,TX+.26,TOE+.05,TOE+2.4,z-.6,z+.6,RD[0]); B2(s.c,sz,TX+.26,TX+.29,TOE+1.0,TOE+1.2,z+.3,z+.5,BRS);
    for(let i=0;i<2;i++) B2(s.c,sz,TX+.1,TX+.2+(2-i)*.0+.0,0,TOE-i*.36,z-.8,z+.8,[176,174,168]); B2(s.c,sz,TX+.16,TX+.36,0,.36,z-.8,z+.8,[170,168,162]);
    B2(s.c,sz,TX+.1,TX+.2,TOE+2.7,TOE+2.82,z-.95,z+.95,TILE[0]); B2(s.c,sz,TX+.1,TX+.2,TOE+2.82,TOE+3.0,z-.2,z+.2,WT); B2(s.g,sz,TX+.16,TX+.2,TOE+2.6,TOE+2.7,z-.18,z+.18,LAMP);
    for(const zz of [OP+.9,GL-.9]) B2(s.k,sz,TX+.1,TX+.2,4.7,4.86,zz-.45,zz+.45); };
  // the pocket the leaf runs into: dark slot, guide rollers, kerb fenders and hazard stripes on the corners
  const pocket=(s,sz,{signal='red'}={})=>{ B(s.k,sz,-.3,.3,SILL,LY1+.25,OP-.03,OP+.02); for(const x of [-.36,.36]) B(s.c,sz,x-.06,x+.06,SILL,LY1+.3,OP-.08,OP+.02,GV);
    for(const y of [1.1,LY1-.2]) for(const x of [-.24,.24]){ B(s.c,sz,x-.07,x+.07,y-.17,y+.17,OP-.22,OP-.06,DK); }
    for(const x of [-1,1]){ for(let i=0;i<6;i++) B(s.c,sz,x>0?TX-.42:-TX-.12,x>0?TX+.12:-TX+.42,TOE+i*.48,TOE+(i+1)*.48,OP-.12,OP-.02,HZ(i));
      for(let i=0;i<3;i++) B(s.c,sz,x>0?TX-.7+i*.3:-TX+.4-i*.3,x>0?TX-.4+i*.3:-TX+.7-i*.3,0,.55,OP-.55,OP-.15,HZ(i)); }
    // signal heads either side of the slot on the inner face
    for(const x of [-1.2,1.2]){ B(s.c,sz,x-.2,x+.2,3.0,3.9,OP-.24,OP-.04,DK); B(s.g,sz,x-.12,x+.12,3.55,3.77,OP-.27,OP-.22,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.12,x+.12,3.13,3.35,OP-.27,OP-.22,signal==='green'?[60,230,90]:[52,60,56]); B(s.c,sz,x-.24,x+.24,3.9,3.97,OP-.36,OP-.04,DK); } };
  // glazed guard house: cream panels, red corner posts and window bars on all faces, team band, hipped tile roof
  const cab=(s,sz,H2,{part=1}={})=>{ const {glaze,trim,block}=H2, z0=sz>0?CZ0:-CZ1,z1=sz>0?CZ1:-CZ0,W0=CB0+.55,W1=CB0+1.6,TP=EAV-.02;
    block(-CX,CX,z0,z1,CB0,TP,m.black);
    const XF=[face('x',CX),flip(face('x',-CX))], ZF=[Fz(sz*CZ1,sz),Fz(sz*CZ0,-sz)], bars=(F,a,b,n)=>{ const L=[]; for(let i=0;i<=n;i++){ const c=a+(b-a)*i/n; F.bb(L,c-.05,c+.05,W0,W1,.02,.16,shade(RD[0],.1)); } F.bb(L,a-.05,b+.05,W0-.08,W0,.02,.2,shade(RD[0],.1)); F.bb(L,a-.05,b+.05,W1,W1+.08,.02,.18,shade(RD[0],.1)); s.c.push(...L); };
    for(const F of XF){ C.wall(F,z0+.05,z1-.05,CB0,TP,'cream',{tw:1.2,th:1.1,holes:[[z0+.25,z1-.25,W0,W1]]}); if(part){ glaze(F,z0+.3,z1-.3,W0,W1,4,1,{warm:.2,fr:0}); bars(F,z0+.3,z1-.3,4); } trim(F,z0,z1,EAV-.47,.26); }
    ZF.forEach((F,i)=>{ C.wall(F,-CX+.05,CX-.05,CB0,TP,'cream',{tw:1.2,th:1.1,holes:[[-CX+.25,CX-.25,W0,W1]]}); if(part||i===0){ glaze(F,-CX+.3,CX-.3,W0,W1,3,1,{warm:.2,fr:0}); bars(F,-CX+.3,CX-.3,3); } trim(F,-CX,CX,EAV-.47,.26); });
    for(const x of [-CX,CX]) for(const z of [CZ0,CZ1]) B(s.c,sz,x-.12,x+.12,CB0,TP,z-.12,z+.12,shade(RD[1],.1));
    // the roof keeps clear of the opening: a short eave on the inner side
    hip(s.c,0,sz*(CZ0+CZ1+.26)/2,CX+.42,(CZ1-CZ0+.5)/2,EAV,RDG,{p:.36,knob:.45,tip:.3,r:.085});
    // floodlights under the outer eave corners, aimed out over both faces
    for(const x of [-1,1]){ const xx=x*(CX+.2),zz=CZ1-.75; B(s.c,sz,xx-.22,xx+.22,EAV-.5,EAV-.2,zz-.3,zz+.3,DK); s.g.push([at(GEO(.05,.22,.46),xx+x*.24,EAV-.38,sz*zz,0,0,x*.5),LAMP]); }
    // amber beacon on the inner ridge end
    const zb=sz*(CZ0+1.95); s.c.push([at(new THREE.CylinderGeometry(.18,.22,.2,10),0,RDG+.24,zb),GV]); s.g.push([at(new THREE.CylinderGeometry(.14,.14,.3,10),0,RDG+.48,zb),[255,170,40]]); };
  const antenna=(s,sz,y0)=>{ const L=[]; B(s.c,sz,-.24,.24,EAV+.2,y0+.05,CZ1-.84,CZ1-.36,[150,148,142]); H.lattice(L,[0,y0,sz*(CZ1-.6)],[0,y0+3.2,sz*(CZ1-.6)],[1,0,0],[0,0,1],.16,[206,212,214],.045); s.c.push(...L); B(s.t,sz,-.22,.22,y0+2.3,y0+2.75,CZ1-.82,CZ1-.38); s.c.push([bg([0,y0+3.2,sz*(CZ1-.6)],[0,y0+4.1,sz*(CZ1-.6)],.03,.02,4),WT]); s.g.push([at(GEO(.12,.12,.12),0,y0+4.15,sz*(CZ1-.6)),[255,60,40]]); };

  // ---- heavy sliding leaf: steel frame, armour infill, hazard stripes on the bottom rail and the leading stile ----
  // runs from z = sz*a to sz*(a+LL); lead: which end meets the other leaf (the end nearer z = 0)
  const leaf=(s,sz,a,{plates=1,LL:LQ=LL}={})=>{ const LL=LQ,b=a+LL,cols=Math.round(LL/1.2),FR=[72,30,26],LP=RD;
    B(s.c,sz,-LT,LT,LY0,LY0+.32,a,b,FR); B(s.c,sz,-LT,LT,LY1-.3,LY1,a,b,FR); B(s.c,sz,-LT,LT,LY0,LY1,a,a+.22,FR); B(s.c,sz,-LT,LT,LY0,LY1,b-.22,b,FR); B(s.c,sz,-LT+.03,LT-.03,LY0,LY1,a,b,[44,48,52]);
    for(const y of [2.3,4.1]) B(s.c,sz,-LT,LT,y-.1,y+.1,a,b,FR);
    const ys=[LY0+.32,2.2,2.4,4.0,4.2,LY1-.3]; if(plates) for(let r=0;r<3;r++) for(let i=0;i<cols;i++){ const z0=a+.22+i*(LL-.44)/cols,z1=z0+(LL-.44)/cols,q=shade(pick(LP),.16); B2(s.c,sz,LT-.02,LT+.05,ys[r*2]+.04,ys[r*2+1]-.04,z0+.04,z1-.04,q);
      for(const f of [.2,.5,.8]) for(const g of [.2,.5,.8]){ const y=ys[r*2]+(ys[r*2+1]-ys[r*2])*g,z=z0+(z1-z0)*f; B(s.c,sz,-LT-.1,LT+.1,y-.055,y+.055,z-.055,z+.055,BRS); } }
    const n=Math.round(LL/.6); for(let i=0;i<n;i++) B2(s.c,sz,LT,LT+.04,LY0+.04,LY0+.28,a+i*LL/n,a+(i+1)*LL/n,HZ(i));
    for(let i=0;i<9;i++) B2(s.c,sz,LT,LT+.04,LY0+.32+i*(LY1-LY0-.62)/9,LY0+.32+(i+1)*(LY1-LY0-.62)/9,a+.02,a+.2,HZ(i));
    B2(s.k,sz,LT,LT+.03,LY1-.27,LY1-.03,a+.3,b-.3); B2(s.t,sz,LT+.02,LT+.05,LY1-.23,LY1-.07,a+.34,b-.34);
    for(const z of [a+.7,b-.7]){ s.c.push([at(new THREE.CylinderGeometry(.2,.2,.18,12),0,SILL+.2,sz*z,0,0,PI/2),[40,42,44]]); B(s.c,sz,-.12,.12,SILL+.2,LY0+.05,z-.25,z+.25,DK); } };

  // ---- portal truss between the cabs: chords, web, sign, floodlights and a camera on both faces ----
  const portal=(s,{fallen=0,y=4.5}={})=>{ const L=[],Q=RD[2],z0=-CZ0,z1=CZ0,n=14;
    for(const x of [-PXH,PXH]){ for(const y of [PY0,PY1]) bb(L,x-.13,x+.13,y-.13,y+.13,z0,z1,Q);
      for(let i=0;i<n;i++){ const za=z0+i*(z1-z0)/n,zb=za+(z1-z0)/n; L.push([bg([x,i%2?PY1:PY0,za],[x,i%2?PY0:PY1,zb],.07,.07,4),Q]); L.push([bg([x,PY0,za],[x,PY1,za],.06,.06,4),Q]); } }
    for(let i=0;i<=n;i++){ const z=z0+i*(z1-z0)/n; bb(L,-PXH,PXH,PY1-.07,PY1+.07,z-.06,z+.06,Q); bb(L,-PXH,PXH,PY0-.07,PY0+.07,z-.06,z+.06,Q); }
    bb(L,-PXH-.1,PXH+.1,PY1+.13,PY1+.19,z0,z1,[96,44,34]); if(!fallen){ bb(L,-PXH+.1,PXH-.1,PY1+.15,PY1+.45,z0,z1,[96,44,34]); tiles(L,z0,z1,PXH+.42,PY1+.22,PY1+.78,{p:.36}); for(const z of [-2.1,2.1]) for(const x of [-1,1]) bb(L,x*(PXH+.3)-.06,x*(PXH+.3)+.06,PY1+.1,PY1+.42,z-.06,z+.06,RD[1]); }
    for(const x of [-1,1]){ const sx=x*(PXH+.16); bb(L,sx-.06,sx+.06,PY0-.1,PY1+.05,-2.0,2.0,[196,156,72]); bb(L,x>0?sx+.06:sx-.1,x>0?sx+.1:sx-.06,PY0+.0,PY1-.05,-1.9,1.9,[46,40,36]);
      { const F=x>0?face('x',sx+.1):{...flip(face('x',sx-.1)),bb:(l,a,b,c,d,e,f,q)=>face('x',sx-.1).bb(l,-b,-a,c,d,-f,-e,q)}, G=[]; C.letters(G,F,0,PY0+.72,'营门',.98,[226,190,104],{d0:0,d1:.05}); L.push(...G); }
      bb(s.k,x>0?sx+.08:sx-.12,x>0?sx+.12:sx-.08,PY0+.02,PY0+.2,-1.9,1.9); bb(s.t,x>0?sx+.1:sx-.14,x>0?sx+.14:sx-.1,PY0+.05,PY0+.17,-1.85,1.85);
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
  const ragTop=(s,sz,y0,up,cols=[[70,67,61],[60,57,52],[82,78,70],[102,97,86],[118,111,97]],posts=1)=>{ const nx=7,nz=9,dx=2*TX/nx,dz=(GL-.2-OP)/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const ed=Math.min(i,nx-1-i,j,nz-1-j),e=ed===0?1:ed===1?.45:.15; if(ed>0&&R()<.3) continue; const h=y0+up*e*(.15+R()*.85)*(.6+.4*Math.sin(j*1.7+i));
      B(s.c,sz,-TX+i*dx+.02,-TX+(i+1)*dx-.02,y0-.05,Math.max(y0+.05,h),OP+j*dz+.02,OP+(j+1)*dz-.02,shade(pick(cols),.3)); }
    if(posts) for(const [x,z,dx2,dz2] of [[-CX,CZ0,-.5,.3],[CX,CZ1,.4,-.6],[CX,CZ0,.2,.5]]) s.c.push([bg([x,y0,sz*z],[x+dx2*.4,y0+up*.9,sz*(z+dz2*.4)],.09,.09,4),[60,58,56]],[bg([x+dx2*.4,y0+up*.9,sz*(z+dz2*.4)],[x+dx2,y0+up*1.2,sz*(z+dz2)],.09,.09,4),[60,58,56]]); };
  const heap=(s,x0,x1,z0,z1,h,n,cols=[[112,107,96],[94,92,86],[128,122,108],[78,75,70],[138,131,115]],ember=0,y0=0)=>{ for(let i=0;i<n;i++){ const u=R(),v=R(),f=Math.sin(PI*u)*Math.sin(PI*v),k=R(),w=k<.45?.6+R()*.8:.3+R()*.5,d=k<.45?.08+R()*.08:.25+R()*.35,l=k<.45?.6+R()*.7:.3+R()*.5,r=Math.hypot(w,l,d)*.5;
      const x=x0+r+(x1-x0-2*r)*u,z=z0+r+(z1-z0-2*r)*v,y=y0+Math.max(d/2,h*f*(.35+R()*.6)); s.c.push([at(GEO(w,d,l),x,y,z,J(.8),R()*3,J(.8)),k<.15?shade(pick(PLT),.3).map(a=>a*.72):k<.3?shade(pick(TILE),.3).map(a=>a*.85):shade(pick(cols),.3)]); if(R()<ember) s.g.push([at(GEO(.4,.12,.3),x,y+.14,z,0,R()*3,0),[255,122,32]]); } };
  const burn=(s,x0,x1,z0,z1,n=40)=>{ for(let i=0;i<n;i++){ const r=.5+R()*.9; s.c.push([at(new THREE.CylinderGeometry(r,r,.04,7),x0+r+(x1-x0-2*r)*R(),.02+i*.0004,z0+r+(z1-z0-2*r)*R(),0,R()*3,0),shade([46,42,36],.4)]); } };

  // ---- concrete wall stub (same parts and sizes as wall.js) ----
  const WPO=[[206,201,188],[198,193,180],[212,207,195]], WC=[[226,222,210],[219,215,203],[232,229,218]], GB=C.GREYBRICK;
  // courses: panel courses set (0..3); post: top of the posts when the stub is unfinished; cope: tiled coping and razor wire
  const wallStub=(s,sz,{courses=3,cope=1,post=WPOST,burnt=0}={})=>{ // from the jamb face (z = 12) to the tile edge (z = 14.4), with half a post at the edge
    const f=burnt?.5:1, sh=q=>q.map(v=>v*f), za=JZ1, zb=GL-WPZ, bt=cope?post-.26:post, T=(...a)=>tiles(s.c,...(sz>0?[a[0],a[1]]:[-a[1],-a[0]]),...a.slice(2));
    B(s.c,sz,-WPLX,WPLX,0,WPB-.07,JZ1,GL,sh([128,126,121])); B(s.c,sz,-WPLX-.02,WPLX+.02,WPB-.07,WPB,JZ1,GL,sh([160,157,149]));
    B(s.c,sz,-WPX,WPX,WPB-.08,bt,GL-WPZ,GL,sh(shade(pick(WPO),.08))); if(cope) T(GL-WPZ-.06,GL,WPX+.12,WPOST-.28,WPOST+.02,{p:.24}); B2(s.c,sz,WPX,WPX+.04,WPB,bt-.06,GL-WPZ,GL-WPZ+.09,sh([222,220,210]));
    if(courses) B(s.k,sz,-WPN+.04,WPN-.04,WPB,WPB+courses*WCW-.02,za-.06,zb+.06);
    for(let j=0;j<courses;j++){ const y0=WPB+j*WCW; B(s.c,sz,-WPN-.05,WPN+.05,y0+.01,y0+.13,za,zb,sh([196,192,180]));
      if(j===2){ const q=sh(shade(pick(WC),.05)),zm=(za+zb)/2; B(s.c,sz,-WPN,WPN,y0+.13,y0+WCW-.03,za+.02,zm-.012,q); B(s.c,sz,-WPN,WPN,y0+.13,y0+WCW-.03,zm+.012,zb-.02,shade(q,.05)); }
      else for(let k=0;k<4;k++){ const h=(WCW-.15)/4,y=y0+.13+k*h,n=3,w=(zb-za)/n,o=k%2?w/2:0; for(let i=0;i<=n;i++){ const a=Math.max(za,za+i*w-o),b=Math.min(zb,za+(i+1)*w-o); if(b-a<.1) continue; const d=R()*.02; B(s.c,sz,-WPN-d,WPN+d,y+.015,y+h-.015,a+.015,b-.015,sh(shade(pick(GB),.2))); } } }
    if(courses<3) return;
    B2(s.k,sz,WPN,WPN+.03,WPT-.64,WPT-.32,za+.06,zb-.06); B2(s.t,sz,WPN+.02,WPN+.05,WPT-.59,WPT-.37,za+.1,zb-.1);
    if(!cope) return;
    B(s.c,sz,-WCPX+.18,WCPX-.18,WPT-.03,WCE+.02,za,zb,[206,201,188]); B(s.c,sz,-WCPX+.05,WCPX-.05,WCE-.05,WCE,za,zb,[96,44,34]); T(za,zb,WCPX,WCE,WCRG,{p:.28}); const zm=(za+zb)/2;
    B(s.c,sz,-.05,.05,WCRG,WCY,zm-.05,zm+.05,GV); B(s.c,sz,-WCR,WCR,WCY-.03,WCY+.03,zm-.03,zm+.03,GV);
    const zc=za+.12,n=Math.round((GL-zc)/.2); for(let i=0;i<n;i++) s.c.push([at(new THREE.TorusGeometry(WCR,.02,4,14),0,WCY,sz*(zc+(i+.5)*(GL-zc)/n),(i%2?1:-1)*.24,0,0),shade(GV,.1)]);
    for(const [x,y] of [[WCR,WCY],[-WCR,WCY],[0,WCY-WCR]]) s.c.push([bg([x,y,sz*zc],[x,y,sz*GL],.02,.02,4),GV]); };
  // cast jamb pier with panel joints, pale arrises, hazard corners, band, lamps and a beacon
  // rows: panel courses cast (0..5); fit: cap, slot, hazard corners, signals, lamps and beacon fitted; burnt: scorched panels
  const jamb=(s,sz,{signal='red',rows=5,fit=1,burnt=0}={})=>{ const Q=burnt?[[92,93,91],[78,79,78],[104,103,98]]:GB, top=WPB+rows*(JH-WPB)/5;
    B(s.c,sz,-JX-.15,JX+.15,0,WPB,JZ0-.15,JZ1,burnt?[92,90,86]:[128,126,121]);
    for(let j=0;j<rows;j++) for(let i=0;i<2;i++){ const y0=WPB+j*(JH-WPB)/5,y1=y0+(JH-WPB)/5,q=shade(pick(Q),.06); if(i) continue; B(s.c,sz,-JX-.03,JX+.03,y0+.01,y0+.14,JZ0-.02,JZ1,burnt?shade(q,.1):[196,192,180]);
      // grey brick in bond on all four faces
      for(let k=0;k<3;k++){ const h=(y1-y0-.16)/3,ya=y0+.14+k*h,yb=ya+h; for(const [ax,a0,a1,n] of [['x',-JX,JX,5],['z',JZ0,JZ1,4]]){ const w=(a1-a0)/n,o=(k+j)%2?w/2:0; for(let u=0;u<=n;u++){ const a=Math.max(a0,a0+u*w-o),b=Math.min(a1,a0+(u+1)*w-o); if(b-a<.1) continue; const c=shade(pick(Q),.2); ax==='x'?B(s.c,sz,a+.015,b-.015,ya+.015,yb-.015,JZ0,JZ1-.02,c):B(s.c,sz,-JX-.02,JX+.02,ya+.015,yb-.015,a+.015,b-.015,c); } } } }
    if(rows){ B(s.k,sz,-JX+.04,JX-.04,WPB,top,JZ0+.04,JZ1-.04); for(const x of [-JX,JX]) for(const z of [JZ0,JZ1]) B(s.c,sz,x-.09,x+.09,WPB,top,z-.09,Math.min(JZ1+.02,z+.09),burnt?[70,67,62]:[206,201,188]); }
    if(!fit) return;
    B(s.c,sz,-JX-.1,JX+.1,JH-.06,JH+.1,JZ0-.1,JZ1+.04,[206,201,188]); hip(s.c,0,sz*(JZ0+JZ1+.16)/2,JX+.42,(JZ1-JZ0)/2+.22,JH+.18,JH+1.02,{p:.34,knob:0,tip:.18,r:.08}); B(s.k,sz,-JX-.02,JX+.02,JH-.7,JH-.36,JZ0-.02,JZ1-.02); B2(s.k,sz,JX+.0,JX+.04,JH-.7,JH-.36,JZ0+.1,JZ1-.1); B2(s.t,sz,JX+.03,JX+.07,JH-.65,JH-.41,JZ0+.14,JZ1-.14); B(s.t,sz,-JX+.1,JX-.1,JH-.65,JH-.41,JZ0-.04,JZ0-.01); B(s.t,sz,-JX+.1,JX-.1,JH-.65,JH-.41,JZ1-.05,JZ1-.02);
    // pocket slot, guide rollers, hazard corners
    B(s.k,sz,-.42,.42,SILL,LY1-.8,JZ0-.03,JZ0+.02); for(const x of [-.48,.48]) B(s.c,sz,x-.06,x+.06,SILL,LY1-.75,JZ0-.08,JZ0+.02,GV);
    for(const x of [-1,1]) for(let i=0;i<6;i++) B(s.c,sz,x>0?JX-.38:-JX-.06,x>0?JX+.06:-JX+.38,WPB+i*.45,WPB+(i+1)*.45,JZ0-.1,JZ0-.02,HZ(i));
    // signal heads, wall-pack lamps on both faces, beacon on the cap
    for(const x of [-.85,.85]){ B(s.c,sz,x-.17,x+.17,2.9,3.7,JZ0-.2,JZ0-.02,DK); B(s.g,sz,x-.1,x+.1,3.38,3.58,JZ0-.23,JZ0-.18,signal==='red'?[230,40,28]:[60,60,56]); B(s.g,sz,x-.1,x+.1,3.0,3.2,JZ0-.23,JZ0-.18,signal==='green'?[60,230,90]:[52,60,56]); }
    for(const x of [-1,1]){ const z=(JZ0+JZ1)/2; B(s.c,sz,x>0?JX:-JX-.3,x>0?JX+.3:-JX,JH-1.6,JH-1.3,z-.25,z+.25,WT); B(s.g,sz,x>0?JX+.04:-JX-.26,x>0?JX+.26:-JX-.04,JH-1.63,JH-1.6,z-.2,z+.2,LAMP); }
    s.c.push([at(new THREE.CylinderGeometry(.18,.22,.12,10),0,JH+1.18,sz*(JZ0+JZ1+.16)/2),GV]); s.g.push([at(new THREE.CylinderGeometry(.1,.12,.18,10),0,JH+1.31,sz*(JZ0+JZ1+.16)/2),[255,170,40]]);
    // floodlights on brackets under the eaves
    for(const x of [-1,1]){ const z=JZ1-.5,xx=x*(JX+.24); B(s.c,sz,xx-.2,xx+.2,JH-.28,JH+.0,z-.26,z+.26,DK); s.g.push([at(GEO(.05,.2,.4),xx+x*.2,JH-.16,sz*z,0,0,x*.5),LAMP]); } };
  // telescopic palisade leaf: two sections side by side in x, the leading one at x = side*.17
  const palisade=(s,sz,a,len,side)=>{ const b=a+len,x=side*.17,FR=RD[0],P=[[116,40,32],[106,34,28],[126,46,36]];
    B(s.c,sz,x-.07,x+.07,LY0,LY0+.26,a,b,FR); B(s.c,sz,x-.07,x+.07,4.45,4.65,a,b,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,a,a+.14,FR); B(s.c,sz,x-.07,x+.07,LY0,4.65,b-.14,b,FR); B(s.c,sz,x-.06,x+.06,2.4,2.55,a,b,FR);
    const n=Math.round(len/.26); for(let i=1;i<n;i++){ const z=a+i*len/n; B(s.c,sz,x-.05,x+.05,LY0+.26,4.45,z-.045,z+.045,shade(pick(P),.1)); B(s.c,sz,x-.05,x+.05,4.65,4.95,z-.03,z+.03,BRS); }
    for(let i=0;i<6;i++){ const za=a+i*len/6; B(s.c,sz,x-.09,x+.09,LY0+.03,LY0+.23,za,za+len/6,HZ(i)); }
    B(s.k,sz,x-.09,x+.09,4.48,4.62,a+.2,b-.2); B(s.t,sz,x-.1,x+.1,4.5,4.6,a+.24,b-.24);
    for(const z of [a+.5,b-.5]) s.c.push([at(new THREE.CylinderGeometry(.16,.16,.14,12),x,SILL+.16,sz*z,0,0,PI/2),[40,42,44]]); };
  // ragged broken top over a box footprint (z range mirrored by sz): blocks cut to heights between y0 and y0 + up, higher at the edges
  const rag=(s,sz,x0,x1,z0,z1,y0,up,{nx=5,nz=5,cols=[[70,67,61],[60,57,52],[82,78,70],[102,97,86],[118,111,97]]}={})=>{ const dx=(x1-x0)/nx,dz=(z1-z0)/nz;
    for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const ed=Math.min(i,nx-1-i,j,nz-1-j),e=ed===0?1:ed===1?.45:.15; if(ed>0&&R()<.3) continue; const h=y0+up*e*(.15+R()*.85)*(.6+.4*Math.sin(j*1.7+i));
      B(s.c,sz,x0+i*dx+.02,x0+(i+1)*dx-.02,y0-.05,Math.max(y0+.05,h),z0+j*dz+.02,z0+(j+1)*dz-.02,shade(pick(cols),.3)); } };
  // scorch a separately built part: darken it, strip team colour and lamps
  const scorch=(S2,f=.5)=>{ S2.c.forEach(e=>{ e[1]=e[1].map(v=>v*f); }); S2.t.length=0; S2.g.length=0; return S2; };
  // starter bars sticking up out of a cast part
  const bars=(s,sz,x0,x1,z0,z1,y0,y1,nx,nz)=>{ for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const x=x0+(x1-x0)*(i+.5)/nx,z=z0+(z1-z0)*(j+.5)/nz; s.c.push([bg([x,y0-.05,sz*z],[x,y1,sz*z],.025,.025,4),[118,82,62]]); } };
  return {STN,TILE,rag,scorch,bars,S,B,B2,flip,Fz,Fx,flush,turn,join,ragTop,towerBase,door,pocket,cab,antenna,leaf,portal,sill,board,heap,burn,wallStub,jamb,palisade,platesX,platesZ,PLT,PILQ,CAPQ,DK,GV,WT,HZ};
};

// the finished gate; open: leaves run back into the pockets, lights go green
const gateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,OP); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:open?'green':'red'}); K.cab(s,sz,H); open?K.leaf(s,sz,OP,{LL:LS}):K.leaf(s,sz,0); }
  K.antenna(s,1,CBT+.55); K.portal(s); K.flush(s); };

registerBuilding({ id:'cn-gate', name:'Chinese Gate', role:'Lets friendly units through the wall · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,false); },

// 1: plinths for both towers and the apron cast, starter bars and the first column stubs, armour plates delivered
build1(H){ const {bb,bg,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[132,129,122]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[146,143,135]);
    for(const x of [-TX,TX]) for(const [za,zb] of [[OP-.13,OP+.13],[GL-.32,GL-.04]]) K.B(s.c,sz,x-.13,x+.13,TOE,TOE+.9,za,zb,K.PILQ);
    for(let i=0;i<7;i++) for(const x of [-1.4,-.7,0,.7,1.4]) { const z=OP+.5+i*.62; s.c.push([bg([x,TOE,sz*z],[x,TOE+1.1,sz*z],.025,.025,4),[118,82,62]]); } }
  for(let j=0;j<2;j++) for(let i=0;i<6;i++) bb(s.c,-1.0,1.0,SILL+j*.3,SILL+.28+j*.3,-1.6+i*.533+.01,-1.6+(i+1)*.533-.01,shade(pick(K.STN),.2)); bb(s.c,-1.05,1.05,SILL,SILL+.02,-1.7,1.7,[176,134,84]);
  K.flush(s); siteboard(TX+.1,-OP-2.6,0); },

// 2: both tower frames up with their floors, the core of one tower cast to the cab floor, scaffold on the other
build2(H){ const {steelframe,scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.B(s.c,sz,-TX-.16,TX+.16,0,TOE-.12,OP,GL,[132,129,122]); K.B(s.c,sz,-TX-.08,TX+.08,TOE-.12,TOE,OP,GL,[146,143,135]); }
  K.towerBase(s,1,{rows:2,capped:0}); K.flush(s);
  steelframe(-TX+.1,TX-.1,CZ0,CZ1,CBT,{nx:2,nz:2,floors:3}); steelframe(-TX+.1,TX-.1,-CZ1,-CZ0,CBT,{nx:2,nz:2,floors:3});
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,7.6,.1); siteboard(TX+.1,1.8,0); },

// 3: towers closed in, one cab still open on its inner side, portal lifted in, rail laid, no leaves yet
build3(H){ const {scaffold,face,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,OP,{paint:0}); for(const sz of [1,-1]){ K.towerBase(s,sz); K.door(s,sz); K.pocket(s,sz,{signal:'off'}); } K.cab(s,1,H); K.cab(s,-1,H,{part:0}); K.portal(s); K.flush(s);
  scaffold(face('x',TX+.1),-GL+.3,-OP-.2,9.4,.1); siteboard(TX+.2,1.6,0); },

// 1: just hit: cabs blown open and burnt, the portal down across the opening, a leaf knocked flat
destroyed1(H){ const {bb,shade,pick,BURNT,at,GEO,bg,broken,face}=H, K=kit(H), s=K.S(), BP=[[100,96,88],[84,81,76],[114,108,98]];
  K.burn(s,-2.3,2.3,-GL,GL); K.sill(s,OP,{paint:0});
  K.towerBase(s,1,{top:4.6,cols:BP,coreq:[62,59,54],capped:0,skip:(j,i)=>(j===2&&i===1)}); K.ragTop(s,1,4.6,2.2); K.towerBase(s,-1,{top:3.5,cols:BP,coreq:[62,59,54],capped:0,skip:(j,i)=>j===1&&i>1}); K.ragTop(s,-1,3.5,1.6);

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

registerBuilding({ id:'cn-gate-open', name:'Chinese Gate (open)', role:'Gate with the leaves run back into the towers · 1 × 6 tiles', dist:46, ty:4.6, seed:46,
build(H){ gateModel(H,true); }});

// the finished wall gate; open: both telescopic leaves run back into the jamb piers, lights go green
const wallGateModel=(H,open)=>{ const K=kit(H), s=K.S();
  K.sill(s,JZ0);
  for(const sz of [1,-1]){ const side=sz; K.wallStub(s,sz); K.jamb(s,sz,{signal:open?'green':'red'});
    if(open){ K.palisade(s,sz,JZ0+.05,PO-.1,side); K.palisade(s,sz,JZ0+.05,PO-.1,-side); } else { K.palisade(s,sz,.03,PL,side); K.palisade(s,sz,PB,PL,-side); } }
  K.flush(s); };
const WG_BOARD=[JX+.25,-(JZ0+JZ1)/2];               // site board: beside the -z jamb pier, posts on its plinth

registerBuilding({ id:'cn-wall-gate', name:'Chinese Gate in a Concrete Wall', role:'Gate set in a concrete wall run · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,false); },

// 1: apron and jamb plinths cast, starter bars in the jambs, wall stub plinths with the first post stubs, leaf sections delivered
build1(H){ const {bb,shade,pick,siteboard}=H, K=kit(H), s=K.S();
  K.sill(s,JZ0,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.jamb(s,sz,{rows:0,fit:0}); K.bars(s,sz,-JX+.2,JX-.2,JZ0+.2,JZ1-.2,WPB,1.3,4,4); K.wallStub(s,sz,{courses:0,cope:0,post:WPB+.5}); K.bars(s,sz,-.1,.1,JZ1+.3,GL-WPZ-.2,WPB,1.15,1,3); }
  // palisade sections stacked on bearers on the apron, rail lengths beside them
  for(const x of [-.7,.7]) bb(s.c,x-.08,x+.08,SILL,SILL+.12,-3.4,-.6,[150,120,84]);
  for(let j=0;j<4;j++) bb(s.c,-1.05,1.05,SILL+.12+j*.1,SILL+.2+j*.1,-3.3+j*.06,-.7-j*.06,shade(pick([[116,40,32],[106,34,28],[126,46,36]]),.1));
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
  K.heap(s,-1.3,1.3,JZ0,JZ1,1.0,22,undefined,.12,T1); K.heap(s,-1.3,1.3,-JZ1,-JZ0,.9,20,undefined,.12,T2);
  K.heap(s,-2.1,2.1,5.4,JZ0+.6,1.2,50,undefined,.08); K.heap(s,-2.1,2.1,-JZ0-.6,-6.1,1.0,44,undefined,.08);
  K.heap(s,-1.2,1.2,JZ1,GL-.4,.9,18);
  K.flush(s); },

// 2: low burnt heaps where the piers stood, wall stubs down to their plinths, a mangled section on the apron; no team colour
destroyed2(H){ const {bg}=H, K=kit(H), s=K.S();
  K.burn(s,-2.2,2.2,-GL,GL); K.sill(s,JZ0,{rail:0,paint:0});
  for(const sz of [1,-1]){ K.jamb(s,sz,{rows:0,fit:0,burnt:1}); K.rag(s,sz,-JX,JX,JZ0,JZ1,WPB,.7); K.heap(s,-1.7,1.7,JZ0-.5,JZ1+.3,1.0,44,undefined,0);
    K.wallStub(s,sz,{courses:0,cope:0,post:WPB+.45,burnt:1}); K.heap(s,-1.0,1.0,JZ1,GL-.3,.55,14); }
  const F=K.scorch((()=>{ const t=K.S(); K.palisade(t,1,.03,PL,1); return t; })(),.45);
  for(const k in F) F[k].forEach(e=>{ const g=e[0]; g.translate(-.17,-LY0,-.03-PL/2); g.rotateZ(Math.PI/2); g.rotateY(Math.PI/2); g.translate(0,0,-2.265); g.rotateY(-.35); g.translate(-.2,SILL+.09,.4); }); K.join(s,F);
  const Q=[70,74,78]; s.c.push([bg([.9,.36,-2.6],[-.4,.42,-1.1],.06,.06,4),Q],[bg([-.4,.42,-1.1],[-1.1,.36,.2],.06,.06,4),Q]);
  K.heap(s,-2.0,2.0,-8.2,8.2,.35,56); K.flush(s); }
});

registerBuilding({ id:'cn-wall-gate-open', name:'Chinese Gate in a Concrete Wall (open)', role:'Gate in a concrete wall with the leaves run back into the piers · 1 × 6 tiles', dist:48, ty:3.8, seed:54,
build(H){ wallGateModel(H,true); }});
}
