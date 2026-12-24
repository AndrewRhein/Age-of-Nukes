// Russian merchant's terem (ru-home-victorian), 2 × 2 tiles: the Russian counterpart of the Victorian House on the same plan.
// Kept: a steep front gable to the sun, a cross wing on +Z with a bay window, the tall corner turret with its candle-snuffer roof on the
// sunny corner, the porch that wraps the front corner on turned posts, the tall chimney, the low kitchen lean-to behind.
// Russian: turquoise boards with white carved window frames and eave lace, an eight-sided turret under a steep shingled tent with a ring of
// kokoshniki and a gilt ball, keel-shaped "barrel" roofs over the entrance and the bay, carved gable crests, a log kitchen.
{
// ---------- shared by every state (metres) ----------
const AX0=-6, AX1=6, AZ0=-5, AZ1=5, PL=1.0, E=9.7, AR=7.0, OV=.7;    // main block, plinth, eaves, roof rise (ridge along x), overhang
const BX0=-5.2, BX1=1.8, BZ1=9.4, BR=5.4, BC=-1.7;                  // cross wing on +Z
const TC=[5.7,-5.0], TR=2.45, TE=13.2, TH=8.0, TN=8;                 // turret: centre, half width, wall top, tent height, sides
const PX1=8.6, PZ0=-2.6, PE=4.9;                                    // porch
const KX0=-9.2, KZ0=-3.6, KZ1=3.2, KE=5.2, KH=7.2;                   // kitchen lean-to
const CHX=-2.6, CHZ=2.9, CHT=E+AR+2.3;                               // chimney
const Y1=3.6, Y2=7.4, WW=1.1, WH=2.15, F2=5.5;                       // window centres and size, upper floor
const TURQ=[[106,204,190],[94,193,180],[118,213,199],[86,183,172]], DEEP=[[50,146,140],[43,134,129],[60,157,150]];
const SHIN=[[84,76,76],[72,66,68],[96,87,86],[64,58,61],[90,80,78]], RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const FW=[[-.9,Y1],[-.9,Y2],[2.05,Y2]], DOORW=[1.25,2.85,PL,PL+3.1], WWX=[[7.25,Y1],[7.25,Y2]];
const sh={cols:SHIN,tw:.62,th:.7,seam:0,snow:0,s:.8};
const roofs=C=>({ main:{...sh,x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:E,h:AR,over:OV,kind:'gable',ax:'x',carved:1,gable:'boards',gcols:DEEP,band:0},
  wing:{...sh,x0:BX0,x1:BX1,z0:1.9,z1:BZ1,y:E,h:BR,over:OV,kind:'gable',ax:'z',carved:1,gable:'boards',gcols:DEEP,band:0},
  tent:{...sh,kind:'tent',x:TC[0],z:TC[1],r:TR+.25,y:TE,h:TH,n:TN,turn:0,tw:.5,finial:'ball',band:1},
  kit:{...sh,kind:'lean',A:[KX0-.5,KE,KZ0-.4],B:[KX0-.5,KE,KZ1+.4],C:[AX0,KH,KZ1+.4],D:[AX0,KH,KZ0-.4],band:0},
  pf:{...sh,kind:'lean',A:[PX1+.45,PE+.15,BZ1+.7],B:[PX1+.45,PE+.15,PZ0-.4],C:[AX1+.1,PE+1.5,PZ0-.4],D:[AX1+.1,PE+1.5,BZ1-1.8],band:1,s:.7},
  ps:{...sh,kind:'lean',A:[BX1,PE+.15,BZ1+.7],B:[PX1+.45,PE+.15,BZ1+.7],C:[AX1+.1,PE+1.5,BZ1-1.8],D:[BX1,PE+1.5,BZ1-1.8],band:1,s:.7} });

const tools=(H,C)=>{ const {THREE,at,shade,pick,mesh,GEO,face,cy,add,m,bb,bg}=H, PI=Math.PI;
  // local pieces (s along X, y up, Z outward) set on a wall or a turret side
  const put=(P,x,y,z,ry)=>{ const M=new THREE.Matrix4().makeRotationY(ry).setPosition(x,y,z); mesh(P.map(([g,q])=>{ g=g.index?g.toNonIndexed():g; g.applyMatrix4(M); return [g,q]; })); };
  // keel arch: a carved front with a shingled barrel roof d deep behind it (grows back from Z=0)
  const HALF=[[.5,0],[.57,.17],[.55,.34],[.44,.5],[.27,.63],[.11,.79],[0,1]];
  const keel=(w,h,d,{rim=SHIN,fill=C.WHITE,sun=1}={})=>{ const L=[], pts=[...HALF.map(([a,b])=>[a*w,b*h]),...HALF.slice(0,-1).reverse().map(([a,b])=>[-a*w,b*h])], g=new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([a,b])=>new THREE.Vector2(a*.96,b*.95))),{depth:d-.1,bevelEnabled:false}); g.translate(0,0,-d); L.push([g,fill]);
    const n=Math.max(1,Math.round(d/.6)); for(let i=0;i<pts.length-1;i++){ const [a,b]=pts[i],[c,e]=pts[i+1],l=Math.hypot(c-a,e-b)+.05,r=Math.atan2(e-b,c-a); for(let k=0;k<n;k++) L.push([at(GEO(l,.12,d/n-.02),(a+c)/2,(b+e)/2,-d+(k+.5)*d/n+.05,0,0,r),shade(pick(rim),.2)]); L.push([at(GEO(l,.16,.16),(a+c)/2,(b+e)/2-.02,.06,0,0,r),C.WHITE]); }
    if(sun){ const y=h*.14; for(let i=0;i<7;i++){ const t=PI*(i+.5)/7,l=h*.36; L.push([at(GEO(l,h*.07,.1),Math.cos(t)*(l/2+h*.14),y+Math.sin(t)*(l/2+h*.14),0,0,0,t),i%2?DEEP[0]:[214,172,84]]); } L.push([at(GEO(w*.24,h*.13,.14),0,y+h*.03,0),[214,172,84]]); }
    return L; };
  const ang=i=>(i+.5)*2*PI/TN, side=2*TR*Math.tan(PI/TN);
  const onT=(i,y,P,d=0)=>put(P,TC[0]+Math.cos(ang(i))*(TR+d),y,TC[1]+Math.sin(ang(i))*(TR+d),PI/2-ang(i));
  // board courses round the turret
  const ring=(y0,y1,{h=.44,cols=TURQ,d=.13,top}={})=>{ const n=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/n; for(let i=0;i<TN;i++){ const P=[]; for(let j=0;j<n;j++){ if(top&&y0+j*e>top(i)) break; P.push([at(GEO(side+.06,e-.03,d),0,(j+.5)*e,d/2),shade(pick(cols),.18)]); } if(P.length) onT(i,y0,P); } };
  const posts=(y0,y1,q=C.WHITE,w=.3)=>{ const L=[],r=(TR+.05)/Math.cos(PI/TN); for(let i=0;i<TN;i++){ const a=i*2*PI/TN; for(let y=y0;y<y1-.1;y+=2.2) L.push([at(GEO(w,Math.min(2.17,y1-y-.02),w),TC[0]+Math.cos(a)*r,y+Math.min(2.17,y1-y)/2,TC[1]+Math.sin(a)*r,0,-a,0),shade(q,.07)]); } mesh(L); };
  const hoop=(y,h,d,q)=>{ for(let i=0;i<TN;i++) onT(i,y,[[at(GEO(side+d*.85,h,d),0,h/2,d/2),shade(q,.06)]]); };
  const twin=(i,y,w,h)=>{ const P=[],G=[],B=.18; for(const a of [-1,1]) for(const b of [0,1]) G.push([at(GEO(w/2-.08,h/2-.08,.06),a*w/4,b*h/2-h/4,B+.04),shade(pick(H.R()<.15?H.WARM:H.GLASS),.4)]); P.push([at(GEO(w,h,.1),0,0,B-.04),[8,8,8]],[at(GEO(w+.55,.2,.42),0,-h/2-.12,.21),C.WHITE],[at(GEO(w+.5,.26,.36),0,h/2+.14,.2),C.WHITE],[at(GEO(w*.62,w*.62,.26),0,h/2+.24,.17,0,0,PI/4),C.WHITE]); [-1,1].forEach(o=>P.push([at(GEO(.2,h,.32),o*(w/2+.1),0,.18),C.WHITE])); onT(i,y,P); const M=new THREE.Matrix4().makeRotationY(PI/2-ang(i)).setPosition(TC[0]+Math.cos(ang(i))*TR,y,TC[1]+Math.sin(ang(i))*TR); G.forEach(e=>e[0].applyMatrix4(M)); mesh(G,m.pane); };
  const core=(y1,mt=m.slab)=>add(cy(TR/Math.cos(PI/TN)-.03,TR/Math.cos(PI/TN)-.03,y1,TN),mt,TC[0],y1/2,TC[1]);
  // open timber ring for the building stages
  const bones=(y0,y1,q)=>{ const L=[],r=TR/Math.cos(PI/TN),pt=(i,y)=>[TC[0]+Math.cos(i*2*PI/TN)*r,y,TC[1]+Math.sin(i*2*PI/TN)*r]; for(let i=0;i<TN;i++){ L.push([bg(pt(i,y0),pt(i,y1),.13,.13,4),q()]); for(const y of [y1-.1,(y0+y1)/2]) L.push([bg(pt(i,y),pt(i+1,y),.1,.1,4),q()]); L.push([bg(pt(i,y0),pt(i+1,(y0+y1)/2),.07,.07,4),q()]); } mesh(L); };
  return {put,keel,ang,onT,ring,posts,hoop,twin,core,bones}; };

const base=(H,C,cols=C.BRICK,porch=1)=>{ const {face,block,m,bb,mesh,shade,pick}=H,o={len:.8,h:.34,d1:.2,cols},{flip}=C; C.brick(face('x',AX1),AZ0+1,AZ1,0,PL,o); C.brick(face('z',AZ1),BX1,AX1,0,PL,o); C.brick(face('z',BZ1),BX0,BX1,0,PL,o); C.brick(face('x',BX1),AZ1,BZ1,0,PL,o); C.brick(flip(face('x',AX0)),AZ0,AZ1,0,PL,o); C.brick(flip(face('z',AZ0)),AX0,AX1-2,0,PL,o); C.brick(flip(face('x',BX0)),AZ1,BZ1,0,PL,o);
  if(porch){ const L=[],Z1=BZ1+.3; block(AX1,PX1,PZ0,AZ1,0,PL-.12,m.slab); block(BX1,PX1,AZ1,Z1,0,PL-.12,m.slab); C.brick(face('x',PX1),PZ0,Z1,0,PL-.12,{...o,d1:.1}); C.brick(face('z',Z1),BX1,PX1,0,PL-.12,{...o,d1:.1}); C.brick(flip(face('z',PZ0)),AX1,PX1,0,PL-.12,{...o,d1:.1}); const pq=cols===C.BRICK?C.LOG:CHAR; for(let z=PZ0-.05;z<Z1;z+=.42) bb(L,z<AZ1?AX1:BX1+.05,PX1+.15,PL-.12,PL,z,z+.39,shade(pick(pq),.16)); mesh(L); } };
const PP=[[PX1-.3,PZ0+.3],[PX1-.3,.85],[PX1-.3,3.25],[PX1-.3,6.2],[PX1-.3,BZ1],[BX1+.35,BZ1],[(BX1+PX1)/2,BZ1]];

registerBuilding({ id:'ru-home-victorian', name:'Russian Merchant Terem', role:'Carved turquoise timber house with a tent-roofed corner turret and wraparound porch · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const {m,bg,at,cy,bb,shade,pick,face,mesh,block,bush,GEO}=H, C=RU(H), RF=roofs(C), T=tools(H,C), {flip}=C, L=[], Q=[], PI=Math.PI;
  const FX=face('x',AX1), FZ=face('z',AZ1), WZ=face('z',BZ1), WX=face('x',BX1), BX=flip(face('x',AX0)), BZ=flip(face('z',AZ0)), WB=flip(face('x',BX0));
  block(AX0,AX1,AZ0,AZ1,0,E+.1,m.slab); block(BX0,BX1,AZ1,BZ1,0,E+.1,m.slab); base(H,C);
  // ---------- painted boards, white frames, floor bands and corner boards ----------
  const bk=C.grid([-3.4,.2],[Y2]), bn=C.grid([-3.6,.2],[Y1,Y2]), wv={style:'carved',k:.72,ny:2};
  [[FX,AZ0+1.2,AZ1,[...C.holes(FW,WW,WH),DOORW]],[FZ,BX1,AX1,C.holes([[3.9,Y2]],WW,WH)],[WZ,BX0,BX1,[...C.holes([[BC,Y2]],1.5,WH),[BC-1.9,BC+1.9,PL,PL+3.6]]],[WX,AZ1,BZ1,C.holes(WWX,WW,WH)],[BX,AZ0,AZ1,[...C.holes(bk,WW,WH),[KZ0,KZ1,PL,KH]]],[BZ,AX0,AX1-2,C.holes(bn,WW,WH)],[WB,AZ1,BZ1,[]]].forEach(([F,a,b,h])=>{ C.boards(F,a,b,PL+.1,E+.1,{cols:TURQ,holes:h}); F.bb(L,a,b,PL-.08,PL+.14,0,.34,C.WHITE); F.bb(L,a,b,F2,F2+.18,0,.32,C.WHITE); C.lace(F,a,b,F2,{h:.36,d:.22}); });
  C.windows(FX,FW,WW,WH,{...wv,warm:.2}); C.windows(FZ,[[3.9,Y2]],WW,WH,wv); C.windows(WZ,[[BC,Y2]],1.5,WH,wv); C.windows(WX,WWX,WW,WH,wv); C.windows(BX,bk,WW,WH,wv); C.windows(BZ,bn,WW,WH,wv);
  [[AX1,AZ1,1,1],[BX1,BZ1,1,1],[BX0,BZ1,-1,1],[AX0,AZ0,-1,-1]].forEach(([x,z,i,j])=>{ for(let k=0;k<4;k++){ const e=(E-PL-.3)/4,y=PL+.14+e*k; bb(L,Math.min(x-i*.42,x+i*.22),Math.max(x-i*.42,x+i*.22),y,y+e-.03,Math.min(z-j*.42,z+j*.22),Math.max(z-j*.42,z+j*.22),shade(C.WHITE,.07)); } });
  // ---------- shingled roofs, carved gables with their crests and small windows ----------
  C.seamroof({...RF.main,gholes:C.holes([[0,E+2.6]],1.5,2.0)}); C.seamroof({...RF.wing,gholes:C.holes([[BC,E+2.0]],1.1,1.5)}); C.windows(FX,[[0,E+2.6]],1.5,2.0,{...wv,warm:.4}); C.windows(WZ,[[BC,E+2.0]],1.1,1.5,wv);
  FX.bb(L,AZ0-.1,AZ1+.1,E,E+.24,0,.42,C.WHITE); WZ.bb(L,BX0-.1,BX1+.1,E,E+.24,0,.42,C.WHITE); C.lace(FX,AZ0+1,AZ1,E+.02,{h:.62,d:.3}); C.lace(WZ,BX0,BX1,E+.02,{h:.62,d:.3}); C.lace(WX,AZ1,BZ1,E,{h:.5,d:.3}); C.lace(FZ,BX1,AX1,E,{h:.5,d:.3});
  { const S=[],ray=(F,s,y,r)=>{ for(let i=0;i<9;i++){ const t=PI*(i+.5)/9; F.bar(S,[s+Math.cos(t)*r*.42,y+Math.sin(t)*r*.42],[s+Math.cos(t)*r,y+Math.sin(t)*r],.16,.24,i%2?C.WHITE:[214,172,84]); } }; ray(FX,0,E+4.05,1.15); ray(WZ,BC,E+3.15,.8);
    // ridge cresting: small white carved lozenges
    const crest=(a,b)=>{ const n=Math.round(Math.hypot(b[0]-a[0],b[2]-a[2])/.75); for(let i=0;i<=n;i++) S.push([at(GEO(.34,.34,.34),a[0]+(b[0]-a[0])*i/n,a[1]+.42,a[2]+(b[2]-a[2])*i/n,PI/4,0,PI/4),shade(i%2?C.WHITE:SHIN[2],.06)]); }; crest([AX0-.2,E+AR+.1,0],[AX1+.2,E+AR+.1,0]); crest([BC,E+BR+.1,2.4],[BC,E+BR+.1,BZ1+.3]); mesh(S); }
  C.chimney(CHX,CHZ,E+1,CHT,{w:1.6,d:1.25,cols:C.BRICK,hq:SHIN});
  // ---------- bay on the wing with a barrel roof ----------
  { const a=BC-1.75,b=BC+1.75,z=BZ1+1.35,by=PL+3.1,F=face('z',z),Fr=face('x',b),Fl=flip(face('x',a)); block(a,b,BZ1,z,0,by,m.slab); C.brick(F,a,b,0,PL,{len:.8,h:.34}); C.brick(Fr,BZ1,z,0,PL,{len:.8,h:.34}); C.brick(Fl,BZ1,z,0,PL,{len:.8,h:.34}); C.boards(F,a,b,PL,PL+.75,{cols:DEEP,vert:1}); [Fr,Fl].forEach(f=>C.boards(f,BZ1,z,PL,by,{cols:TURQ,holes:C.holes([[BZ1+.72,PL+1.75]],.8,1.7)})); C.windows(F,[[BC-1.12,PL+1.75],[BC,PL+1.75],[BC+1.12,PL+1.75]],.95,1.75,{style:'plain',nx:1,ny:2,warm:.25}); [Fr,Fl].forEach(f=>C.windows(f,[[BZ1+.72,PL+1.75]],.8,1.7,{style:'plain',nx:1,ny:2})); bb(L,a-.2,b+.2,by-.15,by+.15,BZ1,z+.2,C.WHITE); C.lace(F,a,b,by-.12,{h:.34,d:.18}); T.put(T.keel(3.7,2.15,1.5),BC,by+.15,z+.12,0); }
  // ---------- eight-sided turret: boards, carved windows, frieze, kokoshniki round the tent ----------
  { T.core(TE); T.ring(0,PL,{cols:C.BRICK,h:.34,d:.2}); T.ring(PL,E,{}); T.ring(E,TE-.5,{cols:DEEP,h:.4}); T.posts(PL,TE-.4); T.hoop(PL-.08,.22,.32,C.WHITE); T.hoop(F2,.2,.32,C.WHITE); T.hoop(E-.1,.34,.42,C.WHITE); T.hoop(TE-.55,.5,.4,C.WHITE);
    [0,1,4,5,6,7].forEach(i=>{ T.twin(i,Y2+.1,.85,2.1); if(i!==1&&i!==4) T.twin(i,Y1,.85,2.1); }); for(let i=0;i<TN;i++) T.twin(i,E+1.55,.75,1.35);
    C.seamroof(RF.tent); for(let i=0;i<TN;i++) T.onT(i,TE+.1,T.keel(1.75,1.5,.5,{sun:0,fill:i%2?C.WHITE:[222,226,214]}).concat([[at(GEO(.55,.55,.12),0,.55,.02,0,0,PI/4),DEEP[0]]]),.22); }
  // ---------- wraparound porch: turned posts, rails, lace, barrel gable over the steps ----------
  { const Z1=BZ1+.3, B2=[232,230,220]; C.turnedposts(PP.concat([[AX1+.3,PZ0+.3]]),PL,PE,.24); const F=face('x',PX1-.3),G=face('z',BZ1),q2=TURQ[2]; [[PP[0][1],PP[1][1]],[PP[2][1],PP[3][1]],[PP[3][1],PP[4][1]]].forEach(([a,b])=>C.railing(F,a+.2,b-.2,PL,{h:1.0,q2})); [[BX1+.35,PP[6][0]],[PP[6][0],PX1-.3]].forEach(([a,b])=>C.railing(G,a+.2,b-.2,PL,{h:1.0,q2})); C.railing(face('z',PZ0+.3),AX1+.4,PX1-.4,PL,{h:1.0,q2});
    bb(L,PX1-.5,PX1-.1,PE-.1,PE+.25,PZ0,Z1,C.WHITE); bb(L,BX1,PX1-.1,PE-.1,PE+.25,Z1-.5,Z1-.1,C.WHITE); C.lace(face('x',PX1-.1),PZ0,.85,PE,{h:.62,d:.12}); C.lace(face('x',PX1-.1),3.25,Z1,PE,{h:.62,d:.12}); C.lace(face('z',Z1-.1),BX1,PX1-.1,PE,{h:.62,d:.12}); C.seamroof(RF.pf); C.seamroof(RF.ps);
    // steps, door, entrance gable
    H.stairs(face('x',PX1+.15),.95,3.15,0,3,PL/3,.42,[164,132,94]); C.doors(FX,2.05,1.5,2.75,{y0:PL,q:C.DOOR}); bb(L,PX1-.9,PX1+.5,PE-.12,PE+.16,.55,3.55,C.WHITE); C.lace(face('x',PX1+.5),.6,3.5,PE-.1,{h:.5,d:.1}); T.put(T.keel(3.0,2.35,2.1),PX1+.52,PE+.15,2.05,PI/2);
    [.75,3.35].forEach(z=>FX.bb(Q,z-.14,z+.14,PL+2.1,PL+2.5,.1,.42,[255,222,150])); }
  // ---------- log kitchen behind, bushes, downpipes ----------
  { const F=flip(face('x',KX0)), Fz=face('z',KZ1), Fn=flip(face('z',KZ0)), w=[[-1.7,2.9],[1.3,2.9]]; block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE+.2,m.slab); C.logs(F,KZ0,KZ1,.6,KE+.1,{holes:C.holes(w,1.05,1.7)}); C.windows(F,w,1.05,1.7,{...wv}); [Fz,Fn].forEach(f=>{ C.logs(f,KX0,AX0,.6,KE+.1,{}); C.logs(f,KX0+.9,AX0,KE+.1,KE+.9,{}); C.brick(f,KX0,AX0,0,.6,{len:.8,h:.3}); }); C.brick(F,KZ0,KZ1,0,.6,{len:.8,h:.3}); C.logcorner(KX0,KZ1,.6,KE,-1,1); C.logcorner(KX0,KZ0,.6,KE,-1,-1); C.seamroof(RF.kit); }
  C.downpipe(FZ,[AX1-.6],PE+1.4,E-.6,{d:.36,r:.09}); C.downpipe(WX,[BZ1-.55],PE+1.4,E-.6,{d:.36,r:.09});
  { const G=[]; for(let z=AZ1+.6;z<BZ1-.2;z+=.6) bush(G,BX0-.3,0,z+.3,.4,.8,.2,2); [[2.1,BZ1+1.8],[-5.0,BZ1+.9]].forEach(([x,z])=>bush(G,x,0,z,.8,1.4,.6,10)); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: brick plinth, floor joists, the first crowns of logs, the eight-sided turret footing, logs and shingles on site
build1(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,cy,at}=H, C=RU(H), T=tools(H,C), L=[], o={cols:RAW};
  block(AX0,AX1,AZ0,AZ1,0,PL-.1,m.slab); block(BX0,BX1,AZ1,BZ1,0,PL-.1,m.slab); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab); base(H,C,C.BRICK,0); T.core(PL-.05); T.ring(0,PL,{cols:C.BRICK,h:.34,d:.2}); T.ring(PL,PL+1.5,{cols:RAW,h:.42,d:.2,top:i=>PL+(i%3)*.5+.3});
  for(let x=AX0+.4;x<AX1;x+=.9) bb(L,x-.1,x+.1,PL-.1,PL+.16,AZ0+.2,AZ1-.2,shade(pick(C.WOOD),.2)); for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,AX0+.4+i*2.5,AX0+2.8+i*2.5,PL+.16,PL+.26,AZ0+.4+j*1.3,AZ0+1.6+j*1.3,shade(C.WOOD[2],.2));
  for(let z=AZ1+.4;z<BZ1;z+=.9) bb(L,BX0+.2,BX1-.2,PL-.1,PL+.16,z-.1,z+.1,shade(pick(C.WOOD),.2)); for(let i=0;i<3;i++) bb(L,BX0+.4,BX0+2.8,PL+.16,PL+.26,AZ1+.6+i*1.25,AZ1+1.75+i*1.25,shade(C.WOOD[2],.2)); C.logs(face('x',AX1),AZ0+2,AZ1,PL,PL+.45,o); C.logs(face('z',BZ1),BX0,BX1,PL,PL+.9,o); C.logs(face('x',BX1),AZ1,BZ1,PL,PL+.9,o); C.logs(C.flip(face('x',AX0)),AZ0,AZ1,PL,PL+1.35,o); C.logs(C.flip(face('x',BX0)),AZ1,BZ1,PL,PL+1.35,o); C.logs(C.flip(face('z',AZ0)),AX0,AX1-2,PL,PL+1.35,o); C.logcorner(BX1,BZ1,PL,PL+.9,1,1,o); C.logcorner(BX0,BZ1,PL,PL+.9,-1,1,o); C.logcorner(AX1,AZ1,PL,PL+.45,1,1,o);
  { const P=[]; for(let k=0;k<3;k++) for(let i=0;i<4-k;i++) P.push([at(cy(.26,.26,4.4,8),7.2+(i+k/2)*.52-.8,.26+k*.45,.4,Math.PI/2),shade(pick(RAW),.2)]); mesh(P); }
  [[7.2,6.6],[7.2,8.2]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,0,.16,z-.6,z+.6,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,x-.75+i*.5,x-.28+i*.5,.16+k*.2,.34+k*.2,z-.55,z+.55,shade(pick(SHIN),.25)); });
  mesh(L); siteboard(PX1-.2,3.4,0);
},

// 2: bare log walls to the upper floor, timber frame above, roofs and tent as open rafters, chimney climbing, scaffold
build2(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs(C), T=tools(H,C), L=[], W=()=>shade(pick(C.WOOD),.22), o={cols:RAW}, {flip}=C;
  block(AX0,AX1,AZ0,AZ1,0,PL-.1,m.slab); block(BX0,BX1,AZ1,BZ1,0,PL-.1,m.slab); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab); base(H,C);
  C.logs(face('x',AX1),AZ0+1.5,AZ1,PL,F2,{...o,holes:[...C.holes([FW[0]],1.2,2.2),DOORW]}); C.logs(face('z',AZ1),BX1,AX1,PL,F2,o); C.logs(face('z',BZ1),BX0,BX1,PL,F2,{...o,holes:[[BC-1.7,BC+1.7,PL,PL+3.1]]}); C.logs(face('x',BX1),AZ1,BZ1,PL,F2,{...o,holes:C.holes([WWX[0]],1.2,2.2)}); C.logs(flip(face('x',AX0)),AZ0,AZ1,PL,F2,o); C.logs(flip(face('z',AZ0)),AX0,AX1-2,PL,F2,o); C.logs(flip(face('x',BX0)),AZ1,BZ1,PL,F2,o); [[AX1,AZ1,1,1],[BX1,BZ1,1,1],[BX0,BZ1,-1,1],[AX0,AZ0,-1,-1]].forEach(([x,z,i,j])=>C.logcorner(x,z,PL,F2,i,j,o));
  bb(L,AX0+.1,AX1-.1,F2-.1,F2+.14,AZ0+.1,AZ1-.1,shade(C.WOOD[2],.12)); bb(L,BX0+.1,BX1-.1,F2-.1,F2+.14,AZ1,BZ1-.1,shade(C.WOOD[2],.12));
  const st=(ax,p,a,b)=>{ const F=face(ax,p-.12); for(let s=a;s<=b+.01;s+=(b-a)/Math.round((b-a)/1.3)) F.bb(L,s-.1,s+.1,F2,E,0,.22,W()); F.bb(L,a,b,E-.2,E,0,.26,W()); F.bb(L,a,b,Y2-1.1,Y2-.95,0,.2,W()); F.bar(L,[a+.1,F2+.1],[a+2.0,E-.2],.16,.2,W()); F.bar(L,[b-.1,F2+.1],[b-2.0,E-.2],.16,.2,W()); }; st('x',AX1-.15,AZ0+.2,AZ1-.2); st('x',AX0+.25,AZ0+.2,AZ1-.2); st('z',AZ0+.25,AX0+.2,AX1-.2); st('z',BZ1-.15,BX0+.2,BX1-.2); st('x',BX1-.15,AZ1,BZ1-.2); st('x',BX0+.25,AZ1,BZ1-.2); st('z',AZ1-.15,BX1,AX1-.2);
  C.roofframe({...RF.main,step:1.1}); C.roofframe({...RF.wing,step:1.1}); T.core(PL-.05); T.ring(0,PL,{cols:C.BRICK,h:.34,d:.2}); T.ring(PL,F2,{cols:RAW,h:.42,d:.2}); T.bones(F2,TE,W); C.roofframe({...RF.tent,step:1}); C.chimney(CHX,CHZ,PL,E+AR+.3,{w:1.6,d:1.25,hood:0});
  PP.slice(0,5).concat([PP[5]]).forEach(([x,z])=>bb(L,x-.16,x+.16,PL,PE,z-.16,z+.16,W())); bb(L,PX1-.45,PX1-.15,PE,PE+.25,PZ0,BZ1+.2,W());
  mesh(L); scaffold(face('z',BZ1+.1),BX0,BX1,E-1.2,.4); siteboard(PX1-.4,4.4,PL);
},

// 3: wing painted and carved, main block still raw logs, roofs half shingled, turret boarded under a bare tent, porch posts without rails
build3(H){
  const {m,bb,shade,pick,mesh,face,block,siteboard,scaffold}=H, C=RU(H), RF=roofs(C), T=tools(H,C), L=[], o={cols:RAW}, {flip}=C, FX=face('x',AX1), FZ=face('z',AZ1), WZ=face('z',BZ1), WX=face('x',BX1), wv={style:'carved',k:.72,ny:2}, K=[20,18,16], B=[], W=()=>shade(pick(C.WOOD),.22);
  block(AX0,AX1,AZ0,AZ1,0,E,m.slab); block(BX0,BX1,AZ1,BZ1,0,E,m.slab); base(H,C); C.logs(FX,AZ0+1.5,AZ1,PL,E,{...o,holes:[...C.holes(FW,1.2,2.2),DOORW]}); C.logs(FZ,BX1,AX1,PL,E,{...o,holes:C.holes([[3.9,Y2]],1.2,2.2)}); C.logcorner(AX1,AZ1,PL,E,1,1,o); FW.forEach(([s,y])=>FX.bb(B,s-.6,s+.6,y-1.1,y+1.1,0,.06,K)); FX.bb(B,...DOORW,0,.06,K); FZ.bb(B,3.3,4.5,Y2-1.1,Y2+1.1,0,.06,K);
  C.boards(WZ,BX0,BX1,PL,E,{cols:TURQ,holes:[...C.holes([[BC,Y2]],1.5,WH),[BC-1.7,BC+1.7,PL,PL+3.1]]}); WZ.bb(B,BC-1.7,BC+1.7,PL,PL+3.1,0,.06,K); C.boards(WX,AZ1,BZ1,PL,E,{cols:TURQ,holes:C.holes(WWX,WW,WH)}); C.boards(flip(face('x',AX0)),AZ0,AZ1,PL,E,{cols:TURQ}); C.boards(flip(face('z',AZ0)),AX0,AX1-2,PL,E,{cols:TURQ}); C.boards(flip(face('x',BX0)),AZ1,BZ1,PL,E,{cols:TURQ}); C.windows(WZ,[[BC,Y2]],1.5,WH,wv); C.windows(WX,WWX,WW,WH,wv); WZ.bb(L,BX0,BX1,F2,F2+.18,0,.32,C.WHITE); C.lace(WZ,BX0,BX1,E,{h:.6,d:.3}); [[BX1,1],[BX0,-1]].forEach(([x,i])=>bb(L,Math.min(x-i*.4,x+i*.22),Math.max(x-i*.4,x+i*.22),PL,E-.1,BZ1-.4,BZ1+.22,C.WHITE)); mesh(B);
  C.seamroof({...RF.wing}); C.roofframe({...RF.main,step:1.1,part:.5}); for(let z=AZ0+.6;z<AZ1;z+=1) FX.bb(L,z-.08,z+.08,E,E+AR*(1-Math.abs(z)/5.7)-.2,-.3,-.1,W()); C.chimney(CHX,CHZ,E,CHT,{w:1.6,d:1.25});
  T.core(E); T.ring(0,PL,{cols:C.BRICK,h:.34,d:.2}); T.ring(PL,E,{}); T.posts(PL,E); [0,1,7,6].forEach(i=>T.twin(i,Y2+.1,.85,2.1)); T.hoop(E-.1,.34,.42,C.WHITE); T.bones(E,TE,W); C.roofframe({...RF.tent,step:1});
  C.turnedposts(PP,PL,PE,.24); bb(L,PX1-.5,PX1-.1,PE,PE+.25,PZ0,BZ1+.2,C.WHITE); bb(L,BX1,PX1-.1,PE,PE+.25,BZ1-.2,BZ1+.2,C.WHITE); C.roofframe({...RF.pf,step:1}); block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE,m.slab); C.logs(flip(face('x',KX0)),KZ0,KZ1,.6,KE,o); C.logs(face('z',KZ1),KX0,AX0,.6,KE,o); C.roofframe({...RF.kit,step:1});
  mesh(L); scaffold(FX,-1.5,AZ1+.1,E-1,PX1-AX1+.5); siteboard(PX1-.3,7.2,PL);
},

// burnt out: charred logs with scraps of turquoise board, roofs down to rafters, the turret a ragged stump with its tent lying across the porch
destroyed1(H){
  const {m,bb,shade,pick,mesh,face,rubble,scorch,bg,block,add,at,GEO,cy,group,merge}=H, C=RU(H), RF=roofs(C), T=tools(H,C), L=[], {flip}=C, PI=Math.PI;
  scorch(AX0,PX1,AZ0-1.2,BZ1); block(AX0,AX1,AZ0,AZ1,0,PL-.1,m.dark); block(BX0,BX1,AZ1,BZ1,0,PL-.1,m.dark); base(H,C,C.burn(C.BRICK));
  const o={y0:PL,boards:TURQ}; C.brokenlogs(face('x',AX1),AZ0+1.5,AZ1,s=>8.8-Math.abs(s-1)*.8,{...o,holes:[...C.holes(FW.slice(0,2),WW,WH,.05),DOORW]}); C.brokenlogs(face('z',BZ1),BX0,BX1,s=>8.6-Math.abs(s-BC)*.5,{...o,holes:[...C.holes([[BC,Y2-.4]],1.5,WH,.05),[BC-1.6,BC+1.6,PL,PL+3]]}); C.brokenlogs(face('x',BX1),AZ1,BZ1,s=>6.4+Math.sin(s)*1.2,{...o,holes:C.holes([WWX[0]],WW,WH,.05)}); C.brokenlogs(flip(face('x',AX0)),AZ0,AZ1,s=>9-Math.abs(s)*.3,o); C.brokenlogs(flip(face('z',AZ0)),AX0,AX1-2,s=>7.8+Math.cos(s)*1.2,o); C.brokenlogs(flip(face('x',BX0)),AZ1,BZ1,s=>7,o);
  { const W=[],q=()=>shade([164,156,142],.2),fr=(F,s,y,w=1.1)=>{ [-1,1].forEach(e=>F.bb(W,s+e*(w/2+.12)-.12,s+e*(w/2+.12)+.12,y-1.1,y+1.1,0,.34,q())); F.bb(W,s-w/2-.35,s+w/2+.35,y+1.05,y+1.35,0,.44,q()); F.bb(W,s-w/2-.3,s+w/2+.3,y-1.3,y-1.05,0,.44,q()); }; fr(face('x',AX1),-.9,Y1); fr(face('x',AX1),-.9,Y2); fr(face('z',BZ1),BC,Y2-.4,1.5); fr(face('x',BX1),7.25,Y1); mesh(W); }
  C.brokenroof({...RF.main,y:E-1.4,keep:.4,sag:1,drop:7}); C.brokenroof({...RF.wing,y:E-1.6,keep:.36,sag:1,drop:7}); C.chimney(CHX,CHZ,PL-.1,CHT-1.2,{w:1.6,d:1.25,burnt:1,hood:0});
  // turret stump, ragged toward the sun, black posts
  { const top=i=>[6.4,8.2,10.4,11.6,11.0,9.4,7.2,5.6][i]; T.core(5.2,m.dark); T.ring(0,PL,{cols:C.burn(C.BRICK),h:.34,d:.2}); T.ring(PL,TE,{cols:C.burn(TURQ),top}); const r=TR/Math.cos(PI/TN); for(let i=0;i<TN;i++){ const a=i*2*PI/TN,x=TC[0]+Math.cos(a)*r,z=TC[1]+Math.sin(a)*r,h=Math.min(top(i),top((i+7)%8))+1.6; L.push([bg([x,PL,z],[x,h,z],.15,.12,5),shade(i%3?CHAR[1]:[150,142,128],.2)]); } [0,7].forEach(i=>T.twin(i,Y1,.85,2.1)); }
  // the tent, whole but charred, fallen over the porch corner
  { const G=[],n=8,h=5.6,r=2.5; for(let k=0;k<n;k++) for(let j=0;j<9;j++){ const t=(k+.5)*2*PI/n,f=j/9,q=r*(1-f-.055),w=2*q*Math.tan(PI/n); if(w<.12||(k+j*3)%11===0) continue; const g=GEO(w+.04,.72,.1); g.applyMatrix4(new H.THREE.Matrix4().makeRotationX(-Math.atan(r/h))); g.translate(0,(j+.5)*h/9,q*Math.cos(PI/n)+.05); g.applyMatrix4(new H.THREE.Matrix4().makeRotationY(t)); G.push([g,shade(pick(C.burn(SHIN)),.3)]); } G.push([at(cy(.1,.1,h+1.2,6),0,(h+1.2)/2,0),CHAR[0]],[at(new H.THREE.SphereGeometry(.3,8,6),0,h+.6,0),[150,122,62]],[at(new H.THREE.CylinderGeometry(.05,r*.93,h-.3,8),0,h/2-.1,0),[30,27,25]]); const g=group(6.9,PL+2.1,-1.0); g.rotation.set(PI/2-.12,0,-.1); add(merge(G),m.any,0,0,0,g); }
  C.turnedposts([PP[3],PP[4],PP[5]],PL,PE,.24,{q:[164,156,142]}); C.turnedposts([PP[6]],PL,3.2,.24,{q:[150,142,128]}); bb(L,PX1-.5,PX1-.1,PE,PE+.25,5.9,BZ1+.2,shade([150,140,124],.1)); bb(L,BX1,PX1-.1,PE,PE+.25,BZ1-.2,BZ1+.2,shade([140,130,116],.1)); C.railing(face('x',PX1-.3),6.4,BZ1-.2,PL,{h:1,q:[156,148,134]}); C.brokenroof({...RF.ps,keep:.5,drop:.4});
  { const B=[]; for(let x=BX0+.4;x<BC-.4;x+=.95) face('z',BZ1).bb(B,x+.05,x+.9,F2+.1,F2+.36,.16,.34,[255,255,255]); mesh(B,m.team); face('z',BZ1).bb(L,BX0+.3,BC-.2,F2,F2+.46,0,.2,[60,54,48]); }
  C.brokenlogs(flip(face('x',KX0)),KZ0,KZ1,s=>3.6,{y0:0}); C.brokenlogs(face('z',KZ1),KX0,AX0,s=>4.2,{y0:0}); block(KX0+.2,AX0,KZ0+.2,KZ1-.2,0,.6,m.dark);
  mesh(L); C.sheetfall(AX1+.4,PX1+1,3.6,9,10,SHIN); rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.2,150,{ember:.08}); rubble(BX0+.4,BX1-.4,AZ1,BZ1-.4,2.6,70,{ember:.06});
},

// low heap of charred logs, turquoise boards and shingles; the chimney stump, the tent's ribs and the gilt ball
destroyed2(H){
  const {m,bg,bb,mesh,face,rubble,scorch,shade,pick,block,J,R,at,THREE}=H, C=RU(H), T=tools(H,C), L=[], {flip}=C, HEAP={cols:[...CHAR,[92,68,48],[84,78,76],[70,64,64],[74,132,128],[150,142,128],[106,58,46]]};
  scorch(AX0,PX1,AZ0-1.2,BZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.dark); block(BX0,BX1,AZ1,BZ1,0,.6,m.dark); base(H,C,C.burn(C.BRICK)); T.core(.8,m.dark); T.ring(0,2.6,{cols:C.burn(TURQ),h:.42,d:.2,top:i=>.7+(i*5%7)*.3});
  C.brokenlogs(flip(face('x',AX0)),AZ0,AZ1,s=>2+Math.sin(s)*.6,{y0:.5}); C.brokenlogs(flip(face('z',AZ0)),AX0,AX1-2,s=>2.2-Math.abs(s)*.15,{y0:.5}); C.brokenlogs(face('z',BZ1),BX0,BX1,s=>1.8,{y0:PL}); C.chimney(CHX,CHZ,0,4.2,{w:1.6,d:1.25,burnt:2});
  for(let i=0;i<16;i++){ const x=-4+R()*8,z=-3.6+R()*11,a=R()*3.14,l=1.2+R()*1.1,y=1.0+R()*1.4; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.0),z+Math.sin(a)*l],.2,.2,7),shade(pick(CHAR),.25)]); }
  for(let k=0;k<5;k++) L.push([bg([6.2,1.2,-3.6+k*.75],[7.6,1.3,2.6],.1,.07,5),shade(CHAR[1],.2)]); L.push([at(new THREE.SphereGeometry(.32,8,6),7.7,1.35,3.0),[170,138,68]]); C.turnedposts([PP[4]],PL,2.8,.24,{q:[164,156,142]});
  mesh(L); rubble(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,3.0,300,HEAP); rubble(BX0+.2,BX1-.2,AZ1-1,BZ1-.2,2.4,150,HEAP); rubble(KX0+.2,AX0,KZ0,KZ1,1.4,60,HEAP); C.sheetfall(AX0+.5,PX1,AZ0+.5,BZ1-.5,40,SHIN,2);
}});
}
