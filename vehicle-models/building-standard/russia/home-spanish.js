// Kuban house (ru-home-spanish), 2 × 2 tiles: the southern Russian counterpart of the Spanish Revival House on the same plan.
// Kept: the two-storey white block behind an arched porch, the one-storey wing with one great arched window to the sun, the slim square
// tower on the sunny corner, the walled court with its gate and water, clay-tile roofs, a tall white chimney.
// Russian: lime-washed walls with a sky-blue painted base, blue corner strips, blue carved frames and shutters, hipped (four-slope) tile
// roofs, a dovecote with a blue board loft in place of the belfry, a planked blue gate under its own tiled roof, a log well for the fountain.
{
// ---------- shared by every state (metres) ----------
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=7, ME=9.4, MC=-4.75;             // main block, eaves
const WX1=7.9, WZ0=-6, WZ1=-1, WE=6.2, WC=-3.5;                      // wing toward the sun
const TX0=4.6, TX1=8.2, TZ0=-9.6, TZ1=-6.0, TL=12.4, TE=15.9, TXC=(TX0+TX1)/2, TZC=(TZ0+TZ1)/2;   // dovecote: loft floor, eaves
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.7, LH=5.9;                       // arched porch
const GX=8.4, GZ=7.5, GH=1.75, GATE=[2.7,5.1];                        // court wall, gate
const CHX=-5.3, CHZ=6.2, CHT=14.6, BB=1.15;                           // chimney, top of the blue base band
const PIER=.62, PZ=[LZ0+.32,1.45,4.15,LZ1-.32];                       // porch piers
const UP=[.2,2.8,5.4], WW=1.05, WH=1.9, UY=7.3, WELL=[4.7,4.3];
const LIME=[[255,252,243],[250,247,237],[255,254,248],[247,243,233]], BLU=[[96,170,208],[88,161,200],[105,179,215],[82,153,193]], BL=[66,146,196], SHUT=[44,112,164];
const TILE=[[190,98,58],[174,84,50],[204,112,70],[162,76,46],[196,104,62]], SAMAN=[[190,152,104],[178,140,94],[202,164,116],[168,130,86]], RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]];
const tl={cols:TILE,tw:.5,th:.8,s:.8,snow:0,trim:BL};
const roofs={ main:{...tl,x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:3.4,over:.75,kind:'hip',ax:'z'},
  wing:{...tl,x0:-4.6,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:2.7,over:.6,kind:'hip',ax:'x'},
  porch:{...tl,kind:'lean',A:[LX1+.5,LE+.1,LZ1+.45],B:[LX1+.5,LE+.1,LZ0+.1],C:[MX1,LH+.15,LZ0+.1],D:[MX1,LH+.15,LZ1+.45],s:.7},
  tower:{...tl,x0:TX0-.15,x1:TX1+.15,z0:TZ0-.15,z1:TZ1+.15,y:TE,h:3.6,over:.55,kind:'hip',tw:.45} };
const upH=C=>C.holes(UP.map(z=>[z,UY]),WW,WH), WF=[[-3.15,3.1],[-3.15,UY]], BWF=[[-3.4,UY],[2.6,UY],[2.6,3.1]], ST=[4.9,2.9];

// the kit's parts, with lime-wash in place of its render: small slabs of nearly one white, so the wall never looks patched
const KU=H=>{ const {R,mesh,shade,pick}=H, C={...RU(H)}; C.wall=(F,s0,s1,y0,y1,kind,{cols=LIME,holes=[],tw=1.6,th=1.3}={})=>{ const L=[],n=Math.max(1,Math.round((y1-y0)/th)),e=(y1-y0)/n; for(let j=0;j<n;j++){ let a=s0-(j%2)*tw*.5; while(a<s1-.02){ let b=a+tw*(.85+R()*.3); if(s1-b<tw*.3) b=s1; const A=Math.max(a,s0),B=Math.min(b,s1); a=b; if(B-A<.05) continue; let P=[[A,B,y0+j*e,y0+(j+1)*e]]; for(const [p,q,u,w] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||w<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,w),D]].filter(([A,B,C,D])=>B-A>.04&&D-C>.04)); const q=shade(pick(cols),.035); P.forEach(([p,t,u,w])=>F.bb(L,p+.008,t-.008,u+.008,w-.008,0,.11+R()*.025,q)); } } mesh(L); }; return C; };

const tools=(H,C)=>{ const {shade,pick,mesh,face,bb,m,bx,R}=H;
  // lime-wash above, painted blue band below
  const wash=(F,a,b,y1,{holes=[],y0=0,base=1,cols=LIME,top}={})=>{ C.wall(F,a,b,base?BB:y0,y1,'white',{cols,holes,tw:1.6,th:1.5,top}); if(base){ C.wall(F,a,b,0,BB,'white',{cols:BLU,holes,tw:1.5,th:BB}); const L=[]; const P=[[a,b]]; let Q=P; holes.forEach(([p,q,u,w])=>{ if(u<BB&&w>BB) Q=Q.flatMap(([A,B])=>p>=B||q<=A?[[A,B]]:[[A,p],[q,B]].filter(([A,B])=>B-A>.1)); }); Q.forEach(([A,B])=>F.bb(L,A,B,BB-.09,BB+.09,0,.2,shade(BL,.06))); mesh(L); } };
  const strip=(x,z,y0,y1,i,j,w=.42)=>{ const L=[],n=Math.max(1,Math.round((y1-y0)/1.7)),e=(y1-y0)/n; for(let k=0;k<n;k++) bb(L,Math.min(x-i*w,x+i*.17),Math.max(x-i*w,x+i*.17),y0+k*e,y0+(k+1)*e-.02,Math.min(z-j*w,z+j*.17),Math.max(z-j*w,z+j*.17),shade(BLU[0],.08)); mesh(L); };
  // stepped arch head over an opening w wide springing at ys; ring painted blue
  const arch=(F,s,ys,w,{d0=0,d1=.13,cols=LIME,ring=BL,top}={})=>{ const L=[],r=w/2,n=Math.max(8,Math.round(w/.2)),e=w/n,yt=top??ys+r+.05; for(let i=0;i<n;i++){ const u=-r+(i+.5)*e,ya=ys+Math.sqrt(Math.max(0,r*r-u*u)); if(yt-ya>.02) F.bb(L,s+u-e/2,s+u+e/2,ya,yt,d0,d1,shade(pick(cols),.05)); } if(ring) for(let i=0;i<11;i++){ const a=Math.PI*i/11,b=Math.PI*(i+1)/11,k=r+.1; F.bar(L,[s-Math.cos(a)*k,ys+Math.sin(a)*k],[s-Math.cos(b)*k,ys+Math.sin(b)*k],.24,d1+.08,shade(ring,.06)); } mesh(L); };
  const piers=(h,cols=LIME,list=PZ)=>list.forEach(z=>{ bx(LX1-.7,LX1,0,h,z-PIER/2,z+PIER/2,m.slab); [face('x',LX1),face('z',z+PIER/2),C.flip(face('z',z-PIER/2))].forEach(f=>{ const a=f.ax==='x'?z-PIER/2:LX1-.7,b=f.ax==='x'?z+PIER/2:LX1; C.wall(f,a,b,BB,h,'white',{cols,tw:.8,th:1.2}); C.wall(f,a,b,0,BB,'white',{cols:cols===LIME?BLU:cols,tw:.8,th:BB}); }); });
  // log well with a crank and a little tiled roof
  const well=k=>{ const [x,z]=WELL,L=[],r=.95; if(k!=='low') for(let j=0;j<4;j++) for(const e of [-1,1]){ L.push([H.bg([x-r-.28,.18+j*.3,z+e*r],[x+r+.28,.18+j*.3,z+e*r],.17,.17,7),shade(pick(C.LOG),.2)],[H.bg([x+e*r,.32+j*.28,z-r-.28],[x+e*r,.32+j*.28,z+r+.28],.17,.17,7),shade(pick(C.LOG),.2)]); } bx(x-r+.1,x+r-.1,0,.9,z-r+.1,z+r-.1,m.black); H.add(H.GEO(2*r-.3,.05,2*r-.3),m.signG,x,.95,z); for(const e of [-1,1]) bb(L,x+e*(r+.05)-.13,x+e*(r+.05)+.13,0,2.9,z-.13,z+.13,shade(BL,.08)); L.push([H.bg([x-r-.3,2.0,z],[x+r+.45,2.0,z],.17,.17,8),C.LOG[2]],[H.bg([x+r+.45,2.0,z],[x+r+.45,1.7,z+.4],.06,.06,5),[60,62,64]],[H.bg([x,2.0,z],[x,1.45,z],.04,.04,4),[60,62,64]],[H.bg([x,1.1,z],[x,1.5,z],.2,.26,8),[150,156,158]]); mesh(L); C.seamroof({x0:x-r-.15,x1:x+r+.15,z0:z-.85,z1:z+.85,y:2.75,h:1.15,over:.3,kind:'gable',ax:'x',cols:TILE,tw:.42,th:.8,s:.5,snow:0,band:0,gable:'boards',gcols:BLU,trim:C.WHITE}); };
  return {wash,strip,arch,piers,well}; };

registerBuilding({ id:'ru-home-spanish', name:'Russian Kuban House', role:'Lime-washed southern house with an arched porch, dovecote and tile roofs · 2 × 2 tiles', dist:54, ty:6.4, seed:93,

build(H){
  const {m,bg,at,bb,bx,shade,pick,face,mesh,block,bush,GEO,THREE}=H, C=KU(H), RF=roofs, T=tools(H,C), {wash,strip,arch}=T, {flip}=C, L=[], Q=[];
  const MF=face('x',MX1), MZ=face('z',MZ1), MB=flip(face('x',MX0)), MN=flip(face('z',MZ0)), wv={style:'carved',k:.62,ny:2,q:BL,shut:SHUT};
  // ---------- main block: white walls, blue base and corner strips, shuttered windows, hipped tile roof ----------
  block(MX0,MX1,MZ0,MZ1,0,ME+.2,m.slab);
  wash(MF,MZ0,MZ1,ME+.2,{base:0,y0:0,holes:[[LZ0,LZ1,0,LH],[WZ0,WZ1,0,WE],...upH(C)]}); wash(MZ,MX0,MX1,ME+.2,{holes:C.holes(WF,WW,WH)}); wash(MB,MZ0,MZ1,ME+.2,{holes:C.holes(BWF,WW,WH)}); wash(MN,MX0,MX1,ME+.2,{holes:C.holes([[-4.75,UY],[-4.75,3.1]],WW,WH)});
  C.windows(MF,UP.map(z=>[z,UY]),WW,WH,{...wv,warm:.25}); C.windows(MZ,WF,WW,WH,wv); C.windows(MB,BWF,WW,WH,wv); C.windows(MN,[[-4.75,UY],[-4.75,3.1]],WW,WH,wv);
  [[MX0,MZ1,-1,1],[MX1,MZ1,1,1],[MX0,MZ0,-1,-1],[MX1,MZ0,1,-1]].forEach(([x,z,i,j])=>strip(x,z,j>0||i<0?BB:WE+.6,ME,i,j)); [[MF,MZ0,MZ1],[MZ,MX0,MX1],[MB,MZ0,MZ1],[MN,MX0,MX1]].forEach(([F,a,b])=>C.lace(F,a,b,ME+.02,{h:.55,d:.24,q:BL}));
  C.seamroof(RF.main); C.dormer(RF.main,'x+',1.3,{t:.32,w:1.7,h:1.7,cheek:BLU}); C.chimney(CHX,CHZ,ME,CHT,{w:1.5,d:1.2,cols:LIME,hq:TILE});
  // ---------- wing with the great arched window ----------
  block(MX1,WX1,WZ0,WZ1,0,WE+.15,m.slab); { const SF=face('x',WX1), SZ=face('z',WZ1), SN=flip(face('z',WZ0)), w=2.7,h=4.0,y0=1.3;
    wash(SF,WZ0,WZ1,WE+.1,{holes:C.archholes([[WC,y0]],w,h)}); C.archwins(SF,[[WC,y0]],w,h,{cols:LIME,ring:[C.WHITE,[226,222,212]],q:BL,nx:4,ny:3,warm:.25,rw:.36}); wash(SZ,MX1,WX1,WE+.1,{holes:[...C.holes([ST],WW,WH),[-.35,1.35,0,3.1],[MX1,LX1,3.1,LH]]}); C.windows(SZ,[ST],WW,WH,wv); wash(SN,MX1,TX0,WE+.1,{holes:C.holes([[1.4,2.9]],WW,WH)}); C.windows(SN,[[1.4,2.9]],WW,WH,wv);
    strip(WX1,WZ1,BB,WE-.1,1,1); C.lace(SF,WZ0,WZ1,WE,{h:.5,d:.24,q:BL}); C.lace(SZ,LX1+.6,WX1,WE,{h:.5,d:.24,q:BL}); C.doors(SZ,.5,1.4,2.7,{y0:.3,q:[58,118,160]}); C.seamroof(RF.wing); }
  // ---------- dovecote: white shaft, blue board loft with arched pigeon doors, pyramid roof ----------
  { const F=[face('x',TX1),face('z',TZ1),flip(face('x',TX0)),flip(face('z',TZ0))], c=[TZC,TXC,TZC,TXC], sp=[[TZ0,TZ1],[TX0,TX1],[TZ0,TZ1],[TX0,TX1]], o=.15; block(TX0,TX1,TZ0,TZ1,0,TL,m.slab); block(TX0-o,TX1+o,TZ0-o,TZ1+o,TL,TE+.1,m.slab);
    F.forEach((f,i)=>{ const [a,b]=sp[i],w=i===0?[[c[0],3.2],[c[0],8.6]]:i===1?[[c[1],10.1]]:[]; if(i===1) wash(f,a,b,TL,{base:0,y0:WE,holes:C.holes(w,.8,1.5)}); else wash(f,a,b,TL,{holes:C.holes(w,.8,1.5)}); if(w.length) C.windows(f,w,.8,1.5,{style:'carved',k:.55,ny:2,q:BL,shut:SHUT,warm:.2});
      const g=H.face(f.ax,f.p+(f.sg===-1?-o:o)), G=f.sg===-1?flip(g):g, P=[[c[i]-.75,TL+.95],[c[i]+.75,TL+.95]]; C.boards(G,a-o,b+o,TL+.35,TE+.1,{cols:BLU,vert:1,w:.36,holes:P.map(([s,y])=>[s-.42,s+.42,y,y+1.35])}); P.forEach(([s,y])=>{ G.bx(s-.42,s+.42,y,y+1.35,0,.05,m.black); arch(G,s,y+.93,.84,{cols:BLU,ring:C.WHITE,d1:.18}); G.bb(L,s-.6,s+.6,y-.16,y,0,.62,C.WHITE); [-1,1].forEach(e=>G.bb(L,s+e*.48-.06,s+e*.48+.06,y,y+.93,0,.24,C.WHITE)); }); G.bb(L,a-o-.1,b+o+.1,TL,TL+.35,-.1,.3,C.WHITE); for(let s=a+.3;s<b;s+=.75) f.bb(L,s-.1,s+.1,TL-.5,TL,0,.34,shade(BL,.08)); C.lace(G,a-o,b+o,TE+.04,{h:.5,d:.24}); H.trim(f,a+.1,b-.1,TL-.75,.16); });
    [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1],[TX0,TZ0,-1,-1]].forEach(([x,z,i,j])=>strip(x,z,j>0?WE+.4:BB,TL-.95,i,j,.34)); C.seamroof({...RF.tower,band:0});
    // weathercock
    { const y=TE+3.6; L.push([bg([TXC,y-.1,TZC],[TXC,y+1.6,TZC],.07,.05,6),[60,62,64]],[at(new THREE.SphereGeometry(.2,8,6),TXC,y+.35,TZC),C.GOLD]); [[0,0,.75,.32],[.42,.3,.24,.34],[-.42,.34,.3,.5],[-.6,.55,.22,.3]].forEach(([a,b,w,h])=>L.push([at(GEO(w,h,.07),TXC+a,y+1.35+b,TZC),shade([196,150,62],.1)])); } }
  // ---------- arched porch: three round arches on stout piers, carved rail, tiled lean roof ----------
  { const F=face('x',LX1); bx(MX1,LX1+.2,0,.25,LZ0,LZ1,m.slab); for(let i=0;i<10;i++) bb(L,MX1+.02,LX1+.3,.25,.33,LZ0+i*.76,LZ0+(i+1)*.76-.03,shade(pick(C.LOG),.14)); T.piers(LE-.2); bx(LX1-.7,LX1,LE-.4,LE+.1,LZ0,LZ1,m.slab); C.wall(F,LZ0,LZ1,LE-.35,LE+.1,'white',{cols:LIME,tw:1.4,th:.5}); PZ.slice(0,-1).forEach((z,i)=>{ const w=PZ[i+1]-z-PIER; arch(F,(z+PZ[i+1])/2,LE-.35-w/2,w,{d0:-.66,top:LE-.33}); }); [face('z',LZ1)].forEach(f=>C.wall(f,MX1,LX1,LE-1.1,LE+.1,'white',{cols:LIME,tw:1.2,th:1.2}));
    [0,2].forEach(i=>C.railing(face('x',LX1-.3),PZ[i]+PIER/2,PZ[i+1]-PIER/2,.3,{h:.95,q:C.WHITE,q2:BL})); C.railing(face('z',LZ1-.3),MX1+.15,LX1-.75,.3,{h:.95,q:C.WHITE,q2:BL}); C.lace(F,LZ0,LZ1,LE+.12,{h:.4,d:.3,q:BL}); C.seamroof(RF.porch);
    wash(MF,LZ0,LZ1,LH-.1,{holes:[[2.0,3.6,0,3.2]]}); C.doors(MF,2.8,1.4,2.7,{y0:.3,q:[58,118,160]}); C.windows(MF,[[.4,2.9],[5.2,2.9]],WW,1.7,{style:'plain',ny:2,q:BL,shut:SHUT,warm:.4}); bb(Q,MX1+1.5,MX1+1.8,LE-1.1,LE-.6,2.65,2.95,[255,222,150]); bb(L,MX1+1.6,MX1+1.7,LE-.6,LE+.4,2.75,2.85,[44,42,40]); }
  // ---------- court: lime-washed wall with blue base and tile cap, planked gate under its own roof, log well ----------
  { const XW=face('x',GX), ZW=face('z',GZ), cap=(x0,x1,z0,z1)=>{ const ax=x1-x0>z1-z0?'x':'z'; C.seamroof({x0,x1,z0,z1,y:GH,h:.42,over:.16,kind:'gable',ax,cols:TILE,tw:.42,th:.6,s:.35,snow:0,band:0,seam:1,gable:'boards',gcols:LIME}); }, wl=(F,a,b,h=[])=>{ const o={tw:1.4,holes:h}; C.wall(F,a,b,.62,GH,'white',{...o,cols:LIME,th:1.1}); C.wall(F,a,b,0,.62,'white',{...o,cols:BLU,th:.62}); };
    const g0=GATE[0]-.5,g1=GATE[1]+.5; bx(GX-.4,GX,0,GH,WZ1,g0,m.slab); bx(GX-.4,GX,0,GH,g1,GZ,m.slab); bx(MX1,GX,0,GH,GZ-.4,GZ,m.slab); wl(XW,WZ1,g0); wl(XW,g1,GZ); wl(ZW,MX1,GX); [[WZ1,g0],[g1,GZ]].forEach(([a,b])=>wl(flip(face('x',GX-.4)),a,b)); wl(flip(face('z',GZ-.4)),MX1,GX-.4); cap(GX-.4,GX,WZ1+.2,g0); cap(GX-.4,GX,g1,GZ-.45); cap(MX1+.2,GX,GZ-.4,GZ);
    [[g0,GATE[0]],[GATE[1],g1]].forEach(([a,b])=>{ bx(GX-.55,GX+.05,0,3.2,a,b,m.slab); [face('x',GX+.05),face('z',b),flip(face('z',a)),flip(face('x',GX-.55))].forEach(f=>{ const p=f.ax==='x'?a:GX-.55,q=f.ax==='x'?b:GX+.05; C.wall(f,p,q,.62,3.2,'white',{cols:LIME,tw:.8,th:1.3}); C.wall(f,p,q,0,.62,'white',{cols:BLU,tw:.8,th:.62}); }); });
    const G=[],F=face('x',GX-.2),n=8,w=(GATE[1]-GATE[0])/n; for(let i=0;i<n;i++){ const s=GATE[0]+(i+.5)*w,k=Math.abs(i-3.5)/3.5; F.bb(G,s-w/2+.02,s+w/2-.02,.08,2.75-k*.45,-.06,.06,shade(pick(BLU),.12)); } [.5,1.7].forEach(y=>F.bb(G,GATE[0],GATE[1],y,y+.18,-.1,.12,C.WHITE)); [-1,1].forEach(e=>F.bar(G,[(GATE[0]+GATE[1])/2+e*.1,.6],[(GATE[0]+GATE[1])/2+e*1.1,1.75],.14,.13,C.WHITE)); bb(G,GX-.5,GX,3.2,3.45,g0-.1,g1+.1,shade(C.LOG[1],.1)); mesh(G); C.seamroof({x0:GX-.6,x1:GX+.1,z0:g0,z1:g1,y:3.45,h:.8,over:.3,kind:'gable',ax:'z',cols:TILE,tw:.42,th:.7,s:.5,snow:0,band:0,gable:'boards',gcols:BLU,trim:C.WHITE}); T.well();
    const S=[]; [[2.6,6.6],[7.4,6.6],[7.4,.0]].forEach(([x,z])=>bush(S,x,0,z,.6,1.4,.6,10)); for(let z=-.6;z<1.6;z+=.6) bush(S,GX+.5,0,z,.25,.8,.25,2); mesh(S,m.leaf); }
  C.downpipe(MZ,[MX1-.75],.1,ME-.9,{d:.32,r:.09});
  mesh(L); mesh(Q,m.sign);
},

// 1: stone footings and the first courses of clay (saman) brick, stacks of brick and tile on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard}=H, C=KU(H), L=[], o={cols:SAMAN,len:.9,h:.4}, st=(F,a,b)=>C.brick(F,a,b,0,.45,{cols:C.GRANITE,len:1,h:.45,d1:.24}), {flip}=C;
  [[MX0,MX1,MZ0,MZ1],[MX1,WX1,WZ0,WZ1],[TX0,TX1,TZ0,TZ1],[MX1,LX1,LZ0,LZ1]].forEach(([a,b,c,d],i)=>{ block(a+.1,b-.1,c+.1,d-.1,0,i===3?.25:.4,m.slab); if(i<3){ st(face('x',b),c,d); st(face('z',d),a,b); st(flip(face('x',a)),c,d); st(flip(face('z',c)),a,b); } });
  C.brick(face('x',MX1),LZ0,MZ1,.45,1.25,o); C.brick(face('z',MZ1),MX0,MX1,.45,1.65,o); C.brick(flip(face('x',MX0)),MZ0,MZ1,.45,2.05,o); C.brick(flip(face('z',MZ0)),MX0,MX1,.45,2.05,o); C.brick(face('x',WX1),WZ0,WZ1,.45,1.65,{...o,holes:[[WC-1.4,WC+1.4,1.2,9]]}); C.brick(face('z',WZ1),LX1,WX1,.45,1.25,o); C.brick(flip(face('z',WZ0)),MX1,TX0,.45,1.65,o); C.brick(face('x',TX1),TZ0,TZ1,.45,2.4,o); C.brick(face('z',TZ1),TX0,TX1,.45,2.4,o); C.brick(flip(face('x',TX0)),TZ0,WZ0,.45,2.4,o); C.brick(flip(face('z',TZ0)),TX0,TX1,.45,2.4,o);
  [[MX0,MX1,MZ1,0,1.65],[MX0,MX1,MZ0,1,2.05]].forEach(([a,b,z,k,h])=>bb(L,a+.1,b-.1,.4,h-.05,k?z:z-.5,k?z+.5:z,shade(SAMAN[1],.1))); bb(L,MX0,MX0+.5,.4,2.0,MZ0,MZ1,shade(SAMAN[1],.1)); bb(L,MX1-.5,MX1,.4,1.2,LZ0,MZ1,shade(SAMAN[1],.1)); bb(L,WX1-.5,WX1,.4,1.15,WZ0,WZ1,shade(SAMAN[1],.1)); bb(L,MX1,WX1,.4,1.2,WZ1-.5,WZ1,shade(SAMAN[1],.1)); bb(L,TX0+.05,TX1-.05,.3,2.3,TZ0-.06,TZ0+.5,SAMAN[1]); bb(L,TX0+.05,TX0+.5,.4,2.3,TZ0+.05,TZ1,SAMAN[1]); bb(L,TX1-.5,TX1-.02,.4,2.3,TZ0+.05,TZ1,SAMAN[1]); bb(L,TX0+.05,TX1-.05,.4,2.3,TZ1-.5,TZ1-.02,SAMAN[1]);
  [[4.6,3.4,SAMAN],[4.6,.4,TILE]].forEach(([x,z,q])=>{ bb(L,x-1.3,x+1.3,0,.16,z-.9,z+.9,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,x-1.2+i*.6,x-.63+i*.6,.16+k*.32,.45+k*.32,z-.8+j*.8,z-.04+j*.8,shade(pick(q),.2)); }); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-6+i*.4,-5.65+i*.4,.4+k*.25,.62+k*.25,-4,2,shade(pick(RAW),.2));
  mesh(L); siteboard(GX-.6,5.8,0);
},

// 2: clay-brick walls up, arch centring in the porch, dovecote shaft half way, every roof as bare rafters
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold,bg}=H, C=KU(H), RF=roofs, L=[], W=()=>shade(pick(C.WOOD),.22), {flip}=C, o={cols:SAMAN,len:.95,h:.46}, st=(F,a,b)=>C.brick(F,a,b,0,.45,{cols:C.GRANITE,len:1,h:.45,d1:.24});
  bx(MX0+.1,MX1-.1,0,ME-.2,MZ0+.1,MZ1-.1,m.dark); C.brick(face('x',MX1),MZ0,MZ1,.45,ME,{...o,holes:[...upH(C),[2.0,3.6,0,3.2],...C.holes([[.4,2.9],[5.2,2.9]],WW,1.7),[WZ0,WZ1,0,WE-1]]}); C.brick(face('z',MZ1),MX0,MX1,.45,ME,{...o,holes:C.holes(WF,WW,WH)}); C.brick(flip(face('x',MX0)),MZ0,MZ1,.45,ME,{...o,holes:C.holes(BWF,WW,WH)}); C.brick(flip(face('z',MZ0)),MX0,MX1,.45,ME,o); st(face('z',MZ1),MX0,MX1); st(face('x',MX1),LZ0,MZ1); st(flip(face('x',MX0)),MZ0,MZ1); st(flip(face('z',MZ0)),MX0,MX1);
  bx(MX1,WX1-.1,0,WE-1.1,WZ0+.1,WZ1-.1,m.dark); C.brick(face('x',WX1),WZ0,WZ1,.45,WE-1,{...o,holes:[[WC-1.35,WC+1.35,1.3,9]]}); C.brick(face('z',WZ1),MX1,WX1,.45,WE-1,{...o,holes:[...C.holes([ST],WW,WH),[-.35,1.35,0,3.1]]}); C.brick(flip(face('z',WZ0)),MX1,TX0,.45,WE-1,o); st(face('x',WX1),WZ0,WZ1); st(face('z',WZ1),LX1,WX1); [WZ0+.2,WC-1.5,WC+1.5,WZ1-.2].forEach(z=>bb(L,WX1-.3,WX1-.1,WE-1.05,WE,z-.1,z+.1,W())); for(let x=0;x<WX1;x+=1.5) [WZ0+.2,WZ1-.2].forEach(z=>bb(L,x-.1,x+.1,WE-1.05,WE,z-.1,z+.1,W()));
  bx(TX0+.1,TX1-.1,0,8.6,TZ0+.1,TZ1-.1,m.dark); [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([f,a,b],i)=>{ C.brick(f,a,b,.45,8.6,{...o,holes:i?[]:C.holes([[TZC,3.2]],.8,1.5)}); st(f,a,b); }); for(const x of [TX0+.15,TX1-.15]) for(const z of [TZ0+.15,TZ1-.15]) bb(L,x-.13,x+.13,8.5,TE,z-.13,z+.13,W()); for(const y of [TL,TE-.1]) for(const z of [TZ0+.15,TZ1-.15]) bb(L,TX0,TX1,y-.2,y,z-.1,z+.1,W()); for(const y of [TL,TE-.1]) for(const x of [TX0+.15,TX1-.15]) bb(L,x-.1,x+.1,y-.2,y,TZ0,TZ1,W());
  bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); PZ.forEach(z=>{ bx(LX1-.6,LX1-.1,.2,3.6,z-PIER/2+.05,z+PIER/2-.05,m.dark); [face('x',LX1-.1),face('z',z+PIER/2-.05)].forEach(f=>C.brick(f,f.ax==='x'?z-PIER/2:LX1-.65,f.ax==='x'?z+PIER/2:LX1-.05,.25,3.6,{cols:SAMAN,len:.6,h:.4})); }); PZ.slice(0,-1).forEach((z,i)=>{ const c=(z+PZ[i+1])/2,r=(PZ[i+1]-z-PIER)/2,y=LE-.35-r; for(let k=0;k<8;k++){ const a=Math.PI*k/8,b=Math.PI*(k+1)/8; L.push([bg([LX1-.35,y+Math.sin(a)*r,c-Math.cos(a)*r],[LX1-.35,y+Math.sin(b)*r,c-Math.cos(b)*r],.12,.12,4),W()]); } L.push([bg([LX1-.35,.25,c],[LX1-.35,y+r,c],.09,.09,4),W()]); }); bb(L,LX1-.5,LX1-.2,LE-.35,LE,LZ0,LZ1,W());
  C.roofframe({...RF.main,step:1.2}); C.roofframe({...RF.wing,step:1.2}); C.roofframe({...RF.porch,step:1.1}); C.roofframe({...RF.tower,step:.9}); C.chimney(CHX,CHZ,ME-1,CHT-1.4,{w:1.5,d:1.2,cols:SAMAN,hood:0});
  mesh(L); scaffold(face('z',WZ1+.1),LX1+.8,WX1,WE-1,.4); siteboard(GX-.6,5.8,0);
},

// 3: lime-wash on the main block, clay brick still bare on the wing, tiles half laid, the dovecote loft open framing
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=KU(H), RF=roofs, T=tools(H,C), {wash,strip,arch}=T, L=[], W=()=>shade(pick(C.WOOD),.22), {flip}=C, o={cols:SAMAN,len:.95,h:.46}, wv={style:'carved',k:.62,ny:2,q:BL};
  block(MX0,MX1,MZ0,MZ1,0,ME+.1,m.slab); wash(face('x',MX1),MZ0,MZ1,ME+.1,{base:0,y0:0,holes:[[WZ0,WZ1,0,WE],[2.0,3.6,0,3.2],...upH(C)]}); wash(face('z',MZ1),MX0,MX1,ME+.1,{holes:C.holes(WF,WW,WH)}); wash(flip(face('x',MX0)),MZ0,MZ1,ME+.1,{}); wash(flip(face('z',MZ0)),MX0,MX1,ME+.1,{}); C.windows(face('x',MX1),UP.map(z=>[z,UY]),WW,WH,wv); C.windows(face('z',MZ1),WF,WW,WH,wv); face('x',MX1).bx(2.0,3.6,.2,3.2,0,.05,m.black); strip(MX1,MZ1,BB,ME,1,1); strip(MX0,MZ1,BB,ME,-1,1); C.seamroof({...RF.main}); C.chimney(CHX,CHZ,ME,CHT,{w:1.5,d:1.2,cols:LIME,hood:0});
  block(MX1,WX1,WZ0,WZ1,0,WE,m.slab); C.brick(face('x',WX1),WZ0,WZ1,0,WE,{...o,holes:C.archholes([[WC,1.3]],2.7,4.0)}); C.archwins(face('x',WX1),[[WC,1.3]],2.7,4.0,{cols:SAMAN,ring:SAMAN,glass:0}); C.brick(face('z',WZ1),MX1,WX1,0,WE,{...o,holes:[...C.holes([ST],WW,WH),[-.35,1.35,0,3.1]]}); face('z',WZ1).bx(ST[0]-.6,ST[0]+.6,ST[1]-1,ST[1]+1,0,.05,m.black); face('z',WZ1).bx(-.3,1.3,0,3.05,0,.05,m.black); C.brick(flip(face('z',WZ0)),MX1,TX0,0,WE,o); C.roofframe({...RF.wing,step:1.1,part:.45});
  block(TX0,TX1,TZ0,TZ1,0,TL,m.slab); wash(face('x',TX1),TZ0,TZ1,TL,{holes:C.holes([[TZC,3.2],[TZC,8.6]],.8,1.5)}); C.windows(face('x',TX1),[[TZC,3.2],[TZC,8.6]],.8,1.5,{style:'carved',k:.55,ny:2,q:BL}); wash(face('z',TZ1),TX0,TX1,TL,{base:0,y0:WE}); wash(flip(face('x',TX0)),TZ0,TZ1,TL,{}); wash(flip(face('z',TZ0)),TX0,TX1,TL,{}); for(let i=0;i<4;i++) for(const e of [0,1]){ const x=TX0+.1+(TX1-TX0-.2)*i/3,z=TZ0+.1+(TZ1-TZ0-.2)*i/3; bb(L,x-.1,x+.1,TL,TE,e?TZ1-.2:TZ0,e?TZ1:TZ0+.2,W()); bb(L,e?TX1-.2:TX0,e?TX1:TX0+.2,TL,TE,z-.1,z+.1,W()); } C.boards(face('z',TZ1),TX0,TX1,TL,TL+1.6,{cols:BLU,vert:1,w:.36}); C.boards(face('x',TX1),TZ0,TZ1,TL,TL+.9,{cols:BLU,vert:1,w:.36}); C.roofframe({...RF.tower,step:.9});
  bx(MX1,LX1,0,.25,LZ0,LZ1,m.slab); T.piers(LE-.2); bx(LX1-.7,LX1,LE-.4,LE+.1,LZ0,LZ1,m.slab); C.wall(face('x',LX1),LZ0,LZ1,LE-.35,LE+.1,'white',{cols:LIME,tw:1.4,th:.5}); PZ.slice(0,-1).forEach((z,i)=>{ const w=PZ[i+1]-z-PIER; arch(face('x',LX1),(z+PZ[i+1])/2,LE-.35-w/2,w,{d0:-.66,top:LE-.33}); }); C.roofframe({...RF.porch,step:1});
  mesh(L); scaffold(face('z',WZ1+.1),LX1+.8,WX1,WE-1,.4); siteboard(GX-.6,5.8,0);
},

// burnt out: lime-wash black at the ragged tops, tile roofs fallen through, the dovecote without its loft roof, half the arches down
destroyed1(H){
  const {m,bb,bx,mesh,face,rubble,scorch,bg,block,shade,pick}=H, C=KU(H), RF=roofs, T=tools(H,C), L=[], {flip}=C, B=C.burn(C.BRICK), o={kind:'white',cols:B,keep:.8}, PQ=[[150,146,138],[134,130,122],[160,156,148]];
  scorch(MX0,GX,TZ0,GZ-.5); block(MX0,MX1,MZ0,MZ1,0,.5,m.dark); block(MX1,WX1,WZ0,WZ1,0,.5,m.dark);
  C.brokenwall(face('x',MX1),MZ0,MZ1,s=>s<2?8.6-Math.abs(s)*.15:6.8+Math.sin(s)*1.1,{...o,holes:[...upH(C),[2.0,3.6,0,3.2]]}); C.brokenwall(face('z',MZ1),MX0,MX1,s=>8.8-Math.abs(s-MC)*.7,{...o,holes:C.holes(WF,WW,WH)}); C.brokenwall(flip(face('x',MX0)),MZ0,MZ1,s=>7.8+Math.cos(s)*1.1,{...o,holes:C.holes(BWF,WW,WH)}); C.brokenwall(flip(face('z',MZ0)),MX0,MX1,s=>8.4,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>5.6-(s-WC)*.4,{...o,holes:[[WC-1.35,WC+1.35,1.3,4.6]]}); C.brokenwall(face('z',WZ1),MX1,WX1,s=>4.4+Math.sin(s)*.9,{...o,holes:[...C.holes([ST],WW,WH),[-.35,1.35,0,3.1]]}); C.brokenwall(flip(face('z',WZ0)),MX1,TX0,s=>4.2,o);
  // blue shutters and white frames hanging on
  { const S=[],q=()=>shade([162,156,144],.2),fr=(F,s,y,k)=>{ [-1,1].forEach(e=>F.bb(S,s+e*.62-.11,s+e*.62+.11,y-1,y+1,0,.36,q())); F.bb(S,s-.85,s+.85,y+.95,y+1.2,0,.44,q()); F.bb(S,s-.85,s+.85,y-1.2,y-.95,0,.44,q()); if(k) F.bb(S,s+k*1.0-.24,s+k*1.0+.24,y-.95,y+.9,.1,.34,shade(C.K(BL,.62),.15)); }; fr(face('x',MX1),.2,UY,1); fr(face('x',MX1),2.8,UY-.2,0); WF.forEach(([s,y],i)=>fr(face('z',MZ1),s,y,i?-1:1)); fr(face('z',WZ1),ST[0],ST[1],1); mesh(S); }
  C.brokenroof({...RF.main,y:ME-1.3,keep:.42,drop:7}); C.brokenroof({...RF.wing,y:WE-1.3,keep:.36,drop:4}); C.chimney(CHX,CHZ,.4,CHT-.8,{w:1.5,d:1.2,cols:LIME,burnt:1,hood:0});
  // dovecote: shaft stands, a corner of the loft left, its roof lies in the court
  { bx(TX0+.2,TX1-.2,0,10.6,TZ0+.2,TZ1-.2,m.dark); const h=(z,x)=>11.4+(TX1-x)*.35+(TZ1-z)*.45; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>h(s,TX1),{...o,holes:C.holes([[TZC,3.2],[TZC,8.6]],.8,1.5)}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>h(TZ1,s),{...o,holes:C.holes([[TXC,10.1]],.8,1.5)}); C.brokenwall(flip(face('x',TX0)),TZ0,TZ1,s=>h(s,TX0),o); C.brokenwall(flip(face('z',TZ0)),TX0,TX1,s=>h(TZ0,s),o); [[TX0+.1,TZ0+.1,TE+.4],[TX1-.1,TZ0+.1,TE-.6],[TX0+.1,TZ1-.1,TE-1.2]].forEach(([x,z,y])=>bb(L,x-.13,x+.13,10.4,y,z-.13,z+.13,shade([52,42,36],.2))); C.boards(flip(face('z',TZ0-.05)),TX0,TX0+2.4,12.4,14.8,{cols:C.burn(BLU),vert:1,w:.36}); C.boards(flip(face('x',TX0-.05)),TZ0,TZ0+2.0,12.6,14.6,{cols:C.burn(BLU),vert:1,w:.36}); bb(L,TX0+.05,TX1,14.4,14.6,TZ0,TZ0+.2,[56,46,38]); bb(L,TX0,TX0+.2,14.0,14.2,TZ0,TZ1,[56,46,38]);
    const B2=[]; for(let s=TZ0+.2;s<TZ0+2;s+=.9) face('x',TX1).bb(B2,s+.04,s+.86,10.3,10.56,.16,.34,[255,255,255]); mesh(B2,m.team); C.brokenroof({...RF.tower,x0:4.2,x1:7.2,z0:-.2,z1:3.0,y:.5,h:2.3,keep:.6,drop:.4}); }
  { bx(MX1,LX1,0,.25,LZ0,LZ1,m.dark); T.piers(LE-.4,PQ,PZ.slice(0,2)); T.piers(2.4,PQ,[PZ[2]]); T.piers(1.3,PQ,[PZ[3]]); bx(LX1-.65,LX1-.05,LE-.42,LE,PZ[0]-.3,PZ[1]+.5,m.slab); C.wall(face('x',LX1),PZ[0]-.3,PZ[1]+.5,LE-.42,LE,'white',{cols:PQ,tw:.8,th:.5}); const w=PZ[1]-PZ[0]-PIER; T.arch(face('x',LX1),(PZ[0]+PZ[1])/2,LE-.35-w/2,w,{d0:-.6,top:LE-.33,cols:PQ,ring:C.K(BL,.6)}); }
  { const wl=(F,a,b,h)=>{ C.wall(F,a,b,.62,h,'white',{cols:PQ,tw:1.2,th:1}); C.wall(F,a,b,0,.62,'white',{cols:BLU.map(q=>C.K(q,.6)),tw:1.4,th:.62}); }; bx(GX-.4,GX,0,GH,WZ1,2.2,m.slab); wl(face('x',GX),WZ1,2.2,GH); bx(1,GX,0,1.3,GZ-.4,GZ,m.slab); wl(face('z',GZ),1,GX,1.3); bx(GX-.55,GX,0,2.6,GATE[1],GATE[1]+.5,m.slab); wl(face('x',GX),GATE[1],GATE[1]+.5,2.6); }
  mesh(L); C.sheetfall(LX1+.2,GX-1,2.6,7,12,TILE); rubble(MX0+.6,MX1-.6,MZ0+.6,MZ1-.6,3.0,120,{ember:.08}); rubble(MX1,WX1-.5,WZ0+.5,WZ1-.5,2.2,60,{ember:.06});
},

// low heap of clay brick, lime scraps, tile and blue boards, the dovecote stump at its corner
destroyed2(H){
  const {m,bg,bb,bx,mesh,face,rubble,scorch,shade,pick,block,J,R}=H, C=KU(H), L=[], {flip}=C, B=C.burn(C.BRICK), o={kind:'white',cols:B,rough:.8}, HEAP={cols:[...SAMAN.map(q=>C.K(q,.7)),[206,202,192],[176,172,162],[164,84,54],[140,70,46],[78,124,152],[60,52,46]]};
  scorch(MX0,GX,TZ0,GZ-.5); block(MX0,MX1,MZ0,MZ1,0,.5,m.dark); block(MX1,WX1,WZ0,WZ1,0,.5,m.dark);
  C.brokenwall(flip(face('x',MX0)),MZ0,MZ1,s=>2.2,o); C.brokenwall(flip(face('z',MZ0)),MX0,MX1,s=>2.4,o); C.brokenwall(face('z',MZ1),MX0,MX1,s=>1.5,o); C.brokenwall(face('x',WX1),WZ0,WZ1,s=>1.4,o); bx(TX0+.2,TX1-.2,0,2.2,TZ0+.2,TZ1-.2,m.dark); [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([f,a,b])=>C.brokenwall(f,a,b,s=>3.0,o)); C.chimney(CHX,CHZ,0,3.6,{w:1.5,d:1.2,cols:LIME,burnt:2});
  for(let i=0;i<14;i++){ const x=-6+R()*12,z=-4+R()*8,a=R()*3.14,l=1.1+R(),y=.9+R()*1.2; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.9),z+Math.sin(a)*l],.15,.15,5),shade([54,44,38],.3)]); }
  bx(GX-.4,GX,0,.9,WZ1,1.6,m.slab); C.wall(face('x',GX),WZ1,1.6,0,.9,'white',{cols:BLU.map(q=>C.K(q,.6)),tw:1.2,th:.9}); bx(LX1-.7,LX1,0,1.4,PZ[0]-.3,PZ[0]+.3,m.slab);
  mesh(L); rubble(MX0+.2,MX1+.6,MZ0+.2,MZ1-.2,3.0,300,HEAP); rubble(MX1,WX1-.2,WZ0+.2,LZ1-.4,2.0,220,HEAP); C.sheetfall(MX0+.5,GX-1,MZ0+.5,MZ1,46,TILE,1.8);
}});
}
