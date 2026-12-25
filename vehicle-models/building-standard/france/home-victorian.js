// Alsatian house (fr-home-victorian), 2 × 2 tiles: the French counterpart of the Victorian House on the same plan.
// Kept: a steep front gable to the sun, a cross wing on +Z with a bay window, the tall corner turret with its candle-snuffer roof on the sunny
// corner, the porch that wraps the front corner on turned posts, the tall chimney, the low kitchen lean-to behind.
// French: coloured half-timbering (coral main house, mustard wing) with dark oak and cream window boards, pink Vosges sandstone foot, steep
// brown tile roofs, pine-green shutters, geranium boxes under the windows, a stork's nest on the chimney.
{
// ---------- shared by every state (metres) ----------
const AX0=-6, AX1=6, AZ0=-5, AZ1=5, PL=1.0, E=9.7, AR=7.2, OV=.7;     // main block, plinth, eaves, roof rise (ridge along x), overhang
const BX0=-5.2, BX1=1.8, BZ1=9.4, BR=5.6, BC=-1.7;                   // cross wing on +Z
const TC=[5.7,-5.0], TR=2.45, TE=13.2, TH=8.2, TN=8;                  // turret: centre, half width, wall top, roof height, sides
const PX1=8.6, PZ0=-2.6, PE=4.9;                                     // porch
const KX0=-9.2, KZ0=-3.6, KZ1=3.2, KE=5.0, KH=7.2;                    // kitchen lean-to
const CHX=-2.6, CHZ=2.9, CHT=E+AR+1.7;                                // chimney
const Y1=3.55, Y2=7.55, WW=1.05, WH=2.0, F2=5.5;                      // window centres and size, upper floor
const CORAL=[[238,146,112],[229,136,103],[245,158,124],[222,128,96]], MUST=[[250,210,124],[242,201,114],[254,219,138],[235,192,106]], CRM=[[238,226,198],[230,217,188],[244,233,208]], GRES=[[206,146,122],[194,133,110],[216,158,134],[184,124,102]], FRM=[240,230,204];
const WOODQ=[[122,82,56],[112,74,50],[132,91,63]];
const RAW=[[186,140,88],[174,128,78],[198,152,100],[164,118,70]], CHAR=[[52,42,36],[66,52,42],[40,35,32]];
const FW=[[-.9,Y1],[-.9,Y2],[2.6,Y2]], DOORW=[1.25,2.85,PL,PL+3.1], WWX=[[7.2,Y1],[7.2,Y2]], GX=[0,E+2.5], GZ=[BC,E+1.9];
const sh={mat:'brown',fine:.78,s:.7,trim:[122,82,56],gable:'render',band:0};
const hol=([s,y],w,h)=>[[s-w/2,s+w/2,y-h/2,y+h/2]];
const roofs={ main:{...sh,x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:E,h:AR,over:OV,kind:'gable',ax:'x',gcols:CORAL,gholes:hol(GX,1.3,1.8)},
  wing:{...sh,x0:BX0,x1:BX1,z0:1.9,z1:BZ1,y:E,h:BR,over:OV,kind:'gable',ax:'z',gcols:MUST,gholes:hol(GZ,1.05,1.5)},
  tent:{...sh,kind:'tent',x:TC[0],z:TC[1],r:TR+.25,y:TE,h:TH,n:TN,turn:0,fine:.62,finial:0,band:1},
  kit:{...sh,kind:'lean',A:[KX0-.5,KE,KZ0-.4],B:[KX0-.5,KE,KZ1+.4],C:[AX0,KH,KZ1+.4],D:[AX0,KH,KZ0-.4]},
  pf:{...sh,kind:'lean',A:[PX1+.45,PE+.15,BZ1+.7],B:[PX1+.45,PE+.15,PZ0-.4],C:[AX1+.1,PE+1.5,PZ0-.4],D:[AX1+.1,PE+1.5,BZ1-1.8],band:1},
  ps:{...sh,kind:'lean',A:[BX1,PE+.15,BZ1+.7],B:[PX1+.45,PE+.15,BZ1+.7],C:[AX1+.1,PE+1.5,BZ1-1.8],D:[BX1,PE+1.5,BZ1-1.8],band:1},
  bay:{...sh,x0:BC-1.75,x1:BC+1.75,z0:BZ1-1.2,z1:BZ1+1.35,y:PL+3.1,h:1.5,over:.25,kind:'hip',ax:'x',s:.5} };
const gmain=s=>E+AR*(1-Math.abs(s)/(5+OV))-.34, gwing=s=>E+BR*(1-Math.abs(s-BC)/(3.5+OV))-.34, ktop=x=>KE+(x-KX0+.5)*(KH-KE)/(AX0-KX0+.5)-.12;

const tools=(H,C)=>{ const {THREE,at,shade,pick,mesh,GEO,face,cy,add,m,bg,bush,J,R}=H, PI=Math.PI, {flip}=C, oak=()=>shade(pick(WOODQ),.13);
  const F={x:face('x',AX1),z:face('z',AZ1),wz:face('z',BZ1),wx:face('x',BX1),b:flip(face('x',AX0)),n:flip(face('z',AZ0)),wb:flip(face('x',BX0))};
  const bk=C.grid([-3.4,.2],[Y2]), bn=C.grid([-3.6,.2],[Y1,Y2]);
  // walls: face, ends, holes, colours
  const W=[[F.x,AZ0+1.2,AZ1,[...C.holes(FW,WW,WH),DOORW],CORAL],[F.z,BX1,AX1,C.holes([[3.9,Y2]],WW,WH),CORAL],[F.wz,BX0,BX1,[...C.holes([[BC,Y2]],1.5,WH),[BC-1.75,BC+1.75,PL,PL+3.4]],MUST],[F.wx,AZ1,BZ1,C.holes(WWX,WW,WH),MUST],[F.b,AZ0,AZ1,[...C.holes(bk,WW,WH),[KZ0,KZ1,PL,KH]],CORAL],[F.n,AX0,AX1-2,C.holes(bn,WW,WH),CORAL],[F.wb,AZ1,BZ1,[],MUST]];
  const ang=i=>(i+.5)*2*PI/TN, side=2*TR*Math.tan(PI/TN);
  const onT=(i,y,P,d=0,mt)=>{ const M=new THREE.Matrix4().makeRotationY(PI/2-ang(i)).setPosition(TC[0]+Math.cos(ang(i))*(TR+d),y,TC[1]+Math.sin(ang(i))*(TR+d)); mesh(P.map(([g,q])=>{ g=g.index?g.toNonIndexed():g; g.applyMatrix4(M); return [g,q]; }),mt); };
  // courses of render or stone round the turret
  const ring=(y0,y1,{h=.95,cols=CRM,d=.13,top}={})=>{ const n=Math.max(1,Math.round((y1-y0)/h)),e=(y1-y0)/n; for(let i=0;i<TN;i++){ const P=[]; for(let j=0;j<n;j++){ if(top&&y0+j*e>top(i)) break; [-1,1].forEach(k=>P.push([at(GEO(side/2+.02,e-.02,d),k*side/4,(j+.5)*e,d/2),shade(pick(cols),.1)])); } if(P.length) onT(i,y0,P); } };
  // oak posts on the corners, rails and crossed braces on every side
  const timber=(y0,y1,{cross=1,q=oak,skip=[]}={})=>{ const L=[],r=(TR+.06)/Math.cos(PI/TN); for(let i=0;i<TN;i++){ const a=i*2*PI/TN; L.push([at(GEO(.24,y1-y0,.24),TC[0]+Math.cos(a)*r,(y0+y1)/2,TC[1]+Math.sin(a)*r,0,-a,0),q()]); if(skip.includes(i)) continue; const P=[[at(GEO(side,.2,.26),0,.1,.13),q()],[at(GEO(side,.2,.26),0,y1-y0-.1,.13),q()]]; if(cross){ const h=Math.min(1.25,(y1-y0)*.4),l=Math.hypot(side,h),t=Math.atan2(h,side); P.push([at(GEO(side,.18,.25),0,h+.1,.13),q()],[at(GEO(l*.93,.17,.22),0,h/2+.12,.13,0,0,t),q()],[at(GEO(l*.93,.17,.23),0,h/2+.12,.13,0,0,-t),q()]); } onT(i,y0,P); } mesh(L); };
  const twin=(i,y,w,h,shut=1)=>{ const P=[],G=[]; for(const a of [-1,1]) for(const b of [0,1]) G.push([at(GEO(w/2-.08,h/2-.08,.06),a*w/4,b*h/2-h/4,.22),shade(pick(R()<.15?H.WARM:H.GLASS),.4)]); P.push([at(GEO(w,h,.1),0,0,.14),[8,8,8]],[at(GEO(w+.4,.18,.42),0,-h/2-.1,.21),FRM],[at(GEO(w+.36,.2,.36),0,h/2+.1,.2),FRM]); [-1,1].forEach(o=>P.push([at(GEO(.16,h,.32),o*(w/2+.08),0,.17),FRM])); P.push([at(GEO(.07,h,.05),0,0,.27),C.WHITE]); onT(i,y,P); onT(i,y,G,0,m.pane); };
  const hoop=(y,h,d,q)=>{ for(let i=0;i<TN;i++) onT(i,y,[[at(GEO(side+d*.85,h,d),0,h/2,d/2),shade(q,.06)]]); };
  const core=(y1,mt=m.slab)=>add(cy(TR/Math.cos(PI/TN)-.03,TR/Math.cos(PI/TN)-.03,y1,TN),mt,TC[0],y1/2,TC[1]);
  const bones=(y0,y1,q)=>{ const L=[],r=TR/Math.cos(PI/TN),pt=(i,y)=>[TC[0]+Math.cos(i*2*PI/TN)*r,y,TC[1]+Math.sin(i*2*PI/TN)*r]; for(let i=0;i<TN;i++){ L.push([bg(pt(i,y0),pt(i,y1),.13,.13,4),q()]); for(const y of [y1-.1,(y0+y1)/2]) L.push([bg(pt(i,y),pt(i+1,y),.1,.1,4),q()]); L.push([bg(pt(i,y0),pt(i+1,(y0+y1)/2),.07,.07,4),q()]); } mesh(L); };
  // open oak frame between two heights
  const frame=(f,a,b,y0,y1,{top,hs=[],cols=RAW}={})=>{ const L=[],n=Math.max(1,Math.round((b-a)/1.3)),q=()=>shade(pick(cols),.18),t=s=>top?top(s):y1; for(let i=0;i<=n;i++){ const s=Math.min(b-.12,Math.max(a+.12,a+(b-a)*i/n)); if(t(s)-y0>.3&&!hs.some(h=>s>h[0]-.05&&s<h[1]+.05&&y0<h[3]&&t(s)>h[2])) f.bb(L,s-.12,s+.12,y0,t(s),-.24,0,q()); } f.bb(L,a,b,y0,y0+.24,-.26,.02,q()); if(!top) f.bb(L,a,b,y1-.24,y1,-.26,.02,q()); [[a+.2,a+1.9],[b-.2,b-1.9]].forEach(([p,r])=>f.bar(L,[p,y0+.1],[r,Math.min(t(r),y1)-.2],.16,-.02,q())); mesh(L); };
  // flower box with geraniums under a window
  const jard=(f,P,w,h)=>{ const L=[],S=[]; P.forEach(([s,y])=>{ const y0=y-h/2-.42; f.bb(L,s-w/2-.12,s+w/2+.12,y0,y0+.3,.3,.66,oak()); for(let i=0;i<Math.round(w*13);i++){ const [x,z]=f.ax==='x'?[f.p+(f.sg||1)*.5,s]:[s,f.p+(f.sg||1)*.5],a=J(w/2),b=J(.16); S.push([at(GEO(.2,.18,.2),x+(f.ax==='x'?b:a),y0+.32+R()*.24,z+(f.ax==='x'?a:b),R()*3,R()*3,0),shade(i%5<2?[70,124,58]:[212,48,52],.25)]); } }); mesh(L); mesh(S); };
  const foot=(burnt=0,porch=1)=>{ const o={len:.95,h:.34,d1:.22,gap:.05,v:.18,cols:burnt?C.burn(GRES):GRES}; W.forEach(([f,a,b])=>C.wall(f,a,b,0,PL,'ashlar',o)); if(porch){ const L=[],Z1=BZ1+.3,mt=burnt?m.dark:m.slab; H.block(AX1,PX1,PZ0,AZ1,0,PL-.12,mt); H.block(BX1,PX1,AZ1,Z1,0,PL-.12,mt); C.wall(face('x',PX1),PZ0,Z1,0,PL-.12,'ashlar',o); C.wall(face('z',Z1),BX1,PX1,0,PL-.12,'ashlar',o); C.wall(flip(face('z',PZ0)),AX1,PX1,0,PL-.12,'ashlar',o); for(let z=PZ0-.05;z<Z1;z+=.42) H.bb(L,z<AZ1?AX1:BX1+.05,PX1+.15,PL-.12,PL,z,z+.39,shade(pick(burnt?CHAR:[[150,104,70],[138,94,62],[160,114,78]]),.16)); mesh(L); } };
  // porch: oak posts with curved braces, plate, rail of cut boards
  const posts=(P,y1=PE,q=oak)=>{ const L=[]; P.forEach(([x,z])=>{ L.push([at(GEO(.34,y1-PL,.34),x,(PL+y1)/2,z),q()],[at(GEO(.5,.3,.5),x,PL+.15,z),q()]); if(y1===PE) [[0,1],[0,-1],[-1,0]].forEach(([i,j])=>{ if(z+j*.8<PZ0||z+j*.8>BZ1+.4||(i&&z<BZ1-.2)) return; L.push([bg([x,PE-1.05,z],[x+i*.72,PE-.15,z+j*.72],.1,.1,4),q()]); }); }); mesh(L); };
  const rail=(f,a,b)=>{ const L=[],n=Math.max(2,Math.round((b-a)/.42)),e=(b-a)/n; f.bb(L,a,b,PL+.94,PL+1.08,-.13,.13,oak()); f.bb(L,a,b,PL+.1,PL+.24,-.1,.1,oak()); for(let i=0;i<n;i++) f.bb(L,a+i*e+.07,a+(i+1)*e-.07,PL+.24,PL+.94,-.05,.06,shade(i%2?C.PINE:FRM,.08)); mesh(L); };
  const nest=(q=[[122,96,64],[106,82,54],[138,110,76]])=>{ const L=[],y=CHT+.75; for(let i=0;i<54;i++){ const a=R()*6.28,r=.8+J(.25); L.push([at(GEO(1.1,.09,.09),CHX+Math.cos(a)*r,y+.1+R()*.42,CHZ+Math.sin(a)*r,J(.4),PI/2-a+J(.7),J(.4)),shade(pick(q),.3)]); } L.push([at(cy(.9,.7,.4,12),CHX,y+.1,CHZ),q[1]]); [[-.55,-.35],[.55,.35],[-.55,.35],[.55,-.35]].forEach(([a,b])=>L.push([bg([CHX+a,CHT,CHZ+b],[CHX+a,y,CHZ+b],.08,.08,4),[70,66,62]])); mesh(L); };
  return {F,W,bk,bn,onT,ring,timber,twin,hoop,core,bones,frame,jard,foot,posts,rail,nest,oak}; };
const PP=[[PX1-.3,PZ0+.3],[PX1-.3,.85],[PX1-.3,3.25],[PX1-.3,6.2],[PX1-.3,BZ1],[BX1+.35,BZ1],[(BX1+PX1)/2,BZ1]];

registerBuilding({ id:'fr-home-victorian', name:'Alsatian House', role:'Coloured half-timbered house with a corner turret, flower boxes and wraparound porch · 2 × 2 tiles', dist:54, ty:7.6, seed:92,

build(H){
  const {m,bb,shade,face,mesh,block,bush}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W,oak}=T, {flip}=C, L=[], Q=[], wv={style:'stone',k:.62,q:FRM,shut:C.PINE};
  block(AX0,AX1,AZ0,AZ1,0,E+.1,m.slab); block(BX0,BX1,AZ1,BZ1,0,E+.1,m.slab); T.foot();
  // ---------- coloured half-timbering in two storeys, the joist ends showing between them ----------
  W.forEach(([f,a,b,h,cols])=>{ C.colombage(f,a,b,PL+.05,F2,{q:WOODQ[0],cols,holes:h,step:1.5,mid:2.35,cross:.35,w:.16}); C.colombage(f,a,b,F2+.2,E+.1,{q:WOODQ[0],cols,holes:h,step:1.5,mid:F2+1.05,cross:.5,w:.16}); f.bb(L,a,b,F2-.05,F2+.25,0,.42,oak()); for(let s=a+.4;s<b;s+=1.1) f.bb(L,s-.12,s+.12,F2-.3,F2-.05,0,.4,oak()); });
  C.fenetres(F.x,FW,WW,WH,{...wv,warm:.2}); C.fenetres(F.z,[[3.9,Y2]],WW,WH,wv); C.fenetres(F.wz,[[BC,Y2]],1.5,WH,wv); C.fenetres(F.wx,WWX,WW,WH,wv); C.fenetres(F.b,T.bk,WW,WH,wv); C.fenetres(F.n,T.bn,WW,WH,wv); T.jard(F.x,FW,WW,WH); T.jard(F.z,[[3.9,Y2]],WW,WH); T.jard(F.wz,[[BC,Y2]],1.5,WH); T.jard(F.wx,[WWX[1]],WW,WH);
  // ---------- steep brown tile roofs with timbered gables ----------
  C.seamroof(RF.main); C.seamroof(RF.wing); [F.x,F.b].forEach(f=>C.colombage(f,AZ0,AZ1,E+.1,E+AR,{q:WOODQ[0],cols:CORAL,top:gmain,holes:RF.main.gholes,step:1.45,mid:E+1.35,cross:.5,w:.16})); C.colombage(F.wz,BX0,BX1,E+.1,E+BR,{q:WOODQ[0],cols:MUST,top:gwing,holes:RF.wing.gholes,step:1.17,mid:E+1.0,cross:.6}); [[F.x,AZ0,AZ1],[F.wz,BX0,BX1]].forEach(([f,a,b])=>{ f.bb(L,a,b,E-.06,E+.26,0,.46,oak()); for(let s=a+.5;s<b;s+=1.1) f.bb(L,s-.12,s+.12,E-.32,E-.06,0,.42,oak()); }); F.x.bb(L,-1.9,1.9,E+4.1,E+4.32,.1,.34,oak()); F.wz.bb(L,BC-1.5,BC+1.5,E+3.15,E+3.36,.1,.34,oak());
  C.fenetres(F.x,[GX],1.3,1.8,{...wv,warm:.4}); C.fenetres(F.wz,[GZ],1.05,1.5,{...wv,ny:2}); T.jard(F.x,[GX],1.3,1.8); C.epi(AX1+.55,E+AR+.1,0,.6); C.epi(BC,E+BR+.1,BZ1+.55,.6);
  C.cheminee(CHX,CHZ,E+1,CHT,{w:1.6,d:1.25,cols:C.NBRICK,pots:2}); T.nest();
  // ---------- bay on the wing: timbered, green panels, small tile roof ----------
  { const a=BC-1.75,b=BC+1.75,z=BZ1+1.35,by=PL+3.1,f=face('z',z),Fr=face('x',b),Fl=flip(face('x',a)),o={len:.95,h:.34,d1:.2,gap:.05,cols:GRES}; block(a,b,BZ1,z,0,by,m.slab); [[f,a,b],[Fr,BZ1,z],[Fl,BZ1,z]].forEach(([g,p,r])=>{ C.wall(g,p,r,0,PL,'ashlar',o); }); C.colombage(f,a,b,PL,by,{q:WOODQ[0],cols:MUST,holes:C.holes([[BC-1.12,PL+1.85],[BC,PL+1.85],[BC+1.12,PL+1.85]],.95,1.75),step:1.17,mid:PL+.85,cross:1}); [Fr,Fl].forEach(g=>C.colombage(g,BZ1,z,PL,by,{q:WOODQ[0],cols:MUST,holes:C.holes([[BZ1+.7,PL+1.85]],.7,1.7),step:1.35,mid:PL+.85,cross:1})); C.fenetres(f,[[BC-1.12,PL+1.85],[BC,PL+1.85],[BC+1.12,PL+1.85]],.9,1.75,{style:'plain',k:.7,q:FRM,warm:.25}); [Fr,Fl].forEach(g=>C.fenetres(g,[[BZ1+.7,PL+1.85]],.7,1.7,{style:'plain',k:.7,q:FRM})); T.jard(f,[[BC,PL+1.75]],2.9,1.75); C.seamroof(RF.bay); }
  // ---------- eight-sided turret: cream plaster, oak posts and braces, tall tile roof with a zinc finial ----------
  { T.core(TE); T.ring(0,PL,{cols:GRES,h:.34,d:.22}); T.ring(PL,TE-.1); T.timber(PL,F2); T.timber(F2+.15,E); T.timber(E+.25,TE-.3,{cross:0}); T.hoop(F2-.1,.34,.4,WOODQ[1]); T.hoop(E-.08,.36,.42,WOODQ[1]); T.hoop(TE-.36,.36,.42,WOODQ[1]); [0,1,4,5,6,7].forEach(i=>{ T.twin(i,Y2+.3,.8,1.8); if(i!==1&&i!==4) T.twin(i,Y1+.2,.8,1.8); }); for(let i=0;i<TN;i++) T.twin(i,E+1.75,.75,1.4);
    C.seamroof(RF.tent); C.epi(TC[0],TE+TH-.15,TC[1],.95); { const S=[]; [0,1,7].forEach(i=>{ for(const y of [Y2+.3-1.35,E+1.75-1.1]){ T.onT(i,y,[[H.at(H.GEO(1.2,.26,.34),0,0,.5),oak()],...[...Array(13)].map((_,k)=>[H.at(H.GEO(.2,.18,.2),H.J(.52),.22+H.R()*.16,.5+H.J(.13),H.R()*3,H.R()*3,0),shade(k%5<2?[70,124,58]:[212,48,52],.25)])]); } }); } }
  // ---------- wraparound porch: oak posts and braces, green and cream rail, tile roof, a small gable over the steps ----------
  { const Z1=BZ1+.3,f=face('x',PX1-.3),g=face('z',BZ1); T.posts(PP.concat([[AX1+.3,PZ0+.3]])); [[PP[0][1],PP[1][1]],[PP[2][1],PP[3][1]],[PP[3][1],PP[4][1]]].forEach(([a,b])=>T.rail(f,a+.2,b-.2)); [[BX1+.35,PP[6][0]],[PP[6][0],PX1-.3]].forEach(([a,b])=>T.rail(g,a+.2,b-.2)); T.rail(face('z',PZ0+.3),AX1+.4,PX1-.4);
    bb(L,PX1-.5,PX1-.1,PE-.1,PE+.25,PZ0,Z1,oak()); bb(L,BX1,PX1-.1,PE-.1,PE+.25,Z1-.5,Z1-.1,oak()); C.seamroof(RF.pf); C.seamroof(RF.ps); T.jard(face('x',PX1-.52),[[4.7,PL+2.4],[7.8,PL+2.4],[-.9,PL+2.4]],1.7,2.0);
    H.stairs(face('x',PX1+.15),.95,3.15,0,3,PL/3,.42,GRES[2]); C.portefen(F.x,2.05,1.35,2.7,{y0:PL,q:C.PINE,fr:FRM,warm:.5}); const zc=2.05,pg={...sh,x0:PX1-2.0,x1:PX1+.35,z0:zc-1.35,z1:zc+1.35,y:PE+.15,h:1.75,over:.25,kind:'gable',ax:'x',gcols:CRM,s:.5}; C.seamroof(pg); C.colombage(face('x',PX1+.35),zc-1.35,zc+1.35,PE+.15,PE+1.9,{q:WOODQ[0],cols:CRM,top:s=>PE+1.9-1.75*Math.abs(s-zc)/1.6-.1,step:.9,mid:PE+.75,cross:1,w:.16}); bb(L,PX1-1.0,PX1+.45,PE-.12,PE+.16,zc-1.45,zc+1.45,oak());
    [.75,3.35].forEach(z=>F.x.bb(Q,z-.14,z+.14,PL+2.1,PL+2.5,.1,.42,[255,222,150])); }
  // ---------- kitchen behind, bushes, downpipes ----------
  { const f=flip(face('x',KX0)),w=[[-1.7,2.8],[1.3,2.8]]; block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE,m.slab); [[f,KZ0,KZ1],[face('z',KZ1),KX0,AX0],[flip(face('z',KZ0)),KX0,AX0]].forEach(([g,a,b],i)=>{ C.wall(g,a,b,0,.6,'ashlar',{len:.95,h:.3,cols:GRES}); C.colombage(g,a,b,.6,i?KH:KE,{q:WOODQ[0],cols:CRM,step:1.25,cross:.4,...(i?{top:ktop}:{holes:C.holes(w,1.0,1.6)})}); }); C.fenetres(f,w,1.0,1.6,wv); C.seamroof(RF.kit); }
  C.downpipe(F.wx,[BZ1-.35],PE+1.4,E-.6,{d:.36,r:.08}); { const G=[]; for(let z=AZ1+.6;z<BZ1-.2;z+=.6) bush(G,BX0-.3,0,z+.3,.4,.8,.2,2); bush(G,-4.7,0,BZ1+.7,.7,1.2,.5,8); mesh(G,m.leaf); }
  mesh(L); mesh(Q,m.sign);
},

// 1: sandstone plinth, floor joists, oak sills, the eight-sided turret footing, stacks of oak and tiles
build1(H){
  const {m,bb,shade,pick,mesh,block,siteboard}=H, C=FR(H), T=tools(H,C), L=[];
  block(AX0+.1,AX1-.1,AZ0+.1,AZ1,0,PL-.1,m.slab); block(BX0+.1,BX1-.1,AZ1,BZ1-.1,0,PL-.1,m.slab); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab); T.foot(0,0); T.core(PL-.05); T.ring(0,PL,{cols:GRES,h:.34,d:.22}); T.ring(PL,PL+1.2,{cols:C.NBRICK,h:.4,d:.2,top:i=>PL+(i%3)*.5+.1});
  for(let x=AX0+.4;x<AX1;x+=.9) bb(L,x-.1,x+.1,PL-.1,PL+.16,AZ0+.2,AZ1-.2,shade(pick(C.WOOD),.2)); for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,AX0+.4+i*2.5,AX0+2.8+i*2.5,PL+.16,PL+.26,AZ0+.4+j*1.3,AZ0+1.6+j*1.3,shade(C.WOOD[2],.2)); for(let z=AZ1+.4;z<BZ1;z+=.9) bb(L,BX0+.2,BX1-.2,PL-.1,PL+.16,z-.1,z+.1,shade(pick(C.WOOD),.2));
  [[AX0,AX0+.3,AZ0,AZ1],[AX1-.3,AX1,AZ0+2,AZ1],[AX0,AX1-2.4,AZ0,AZ0+.3],[BX1,AX1,AZ1-.3,AZ1],[BX0,BX0+.3,AZ1,BZ1],[BX1-.3,BX1,AZ1,BZ1],[BX0,BX1,BZ1-.3,BZ1]].forEach(([a,b,c,d])=>bb(L,a,b,PL,PL+.3,c,d,shade(RAW[1],.12))); [[AX0+.15,AZ0+.15],[AX0+.15,0],[BX0+.15,BZ1-.15]].forEach(([x,z])=>bb(L,x-.13,x+.13,PL+.2,PL+1.9,z-.13,z+.13,RAW[0]));
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,6.8+i*.5,7.24+i*.5,k*.32,k*.32+.28,-1.6,1.8,shade(pick(RAW),.2)); [[7.2,6.6],[7.2,8.2]].forEach(([x,z])=>{ bb(L,x-.8,x+.8,0,.16,z-.6,z+.6,C.WOOD[1]); for(let k=0;k<4;k++) for(let i=0;i<8;i++) bb(L,x-.75+i*.19,x-.6+i*.19,.16+k*.36,.48+k*.36,z-.4,z+.4,shade(pick(C.BROWNTILE),.25)); });
  mesh(L); siteboard(PX1-.2,3.4,0);
},

// 2: the whole oak frame up in two storeys, roofs and turret cap as open rafters, chimney climbing, scaffold on the wing
build2(H){
  const {m,bb,shade,pick,mesh,block,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), L=[], W=()=>shade(pick(RAW),.2);
  block(AX0+.1,AX1-.1,AZ0+.1,AZ1,0,PL-.1,m.slab); block(BX0+.1,BX1-.1,AZ1,BZ1-.1,0,PL-.1,m.slab); block(KX0,AX0,KZ0,KZ1,0,.6,m.slab); T.foot(); T.W.forEach(([f,a,b,h])=>{ T.frame(f,a,b,PL,F2,{hs:h.filter(q=>q[2]<1.2)}); T.frame(f,a,b,F2,E); }); T.frame(T.F.x,AZ0,AZ1,E,E+AR,{top:gmain}); T.frame(T.F.wz,BX0,BX1,E,E+BR,{top:gwing}); C.colombage(T.F.wx,AZ1+.1,BZ1-.1,PL+.2,F2-.1,{q:WOODQ[0],cols:MUST,q:RAW[1],step:1.3,mid:2.35,holes:C.holes([WWX[0]],WW,WH)});
  bb(L,AX0+.1,AX1-.1,F2-.1,F2+.14,AZ0+.1,AZ1-.1,shade(C.WOOD[2],.12)); bb(L,BX0+.1,BX1-.1,F2-.1,F2+.14,AZ1,BZ1-.1,shade(C.WOOD[2],.12)); C.roofframe({...RF.main,step:1.1}); C.roofframe({...RF.wing,step:1.1}); T.core(PL-.05); T.ring(0,PL,{cols:GRES,h:.34,d:.22}); T.bones(PL,F2,W); T.bones(F2,E,W); T.bones(E,TE,W); C.roofframe({...RF.tent,step:1}); C.cheminee(CHX,CHZ,PL,E+AR-.2,{w:1.6,d:1.25,cols:C.NBRICK,pots:1});
  T.posts(PP,PE,W); bb(L,PX1-.45,PX1-.15,PE,PE+.25,PZ0,BZ1+.2,W()); bb(L,BX1,PX1-.15,PE,PE+.25,BZ1-.15,BZ1+.15,W()); [[KX0+.2,KZ0+.2],[KX0+.2,-.2],[KX0+.2,KZ1-.2]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,KE,z-.12,z+.12,W())); C.roofframe({...RF.kit,step:1.1});
  mesh(L); scaffold(T.F.wz,BX0,BX1,E-1.2,.4); siteboard(PX1-.4,4.4,PL);
},

// 3: wing plastered mustard with its windows in, main house still bare clay between the timbers, tiles half laid, turret open at the top
build3(H){
  const {m,bb,shade,pick,mesh,block,siteboard,scaffold}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], CLAY=[[178,150,114],[168,140,106],[188,160,124]], K=()=>shade(pick(RAW),.2);
  block(AX0,AX1,AZ0,AZ1,0,E,m.slab); block(BX0,BX1,AZ1,BZ1,0,E,m.slab); T.foot(); W.forEach(([f,a,b,h,cols],i)=>{ const o={cols:cols===MUST?MUST:CLAY,holes:h,step:1.3,...(cols===MUST?{}:{q:RAW[1]})}; C.colombage(f,a,b,PL+.05,F2,{...o,mid:2.35,cross:.45}); C.colombage(f,a,b,F2+.2,E+.1,{...o,mid:F2+1.05,cross:.6}); f.bb(L,a,b,F2-.05,F2+.25,0,.42,cols===MUST?T.oak():K()); h.forEach(q=>{ if(q[0]!==KZ0) f.bx(...q,0,.05,m.black); }); });
  C.fenetres(F.wz,[[BC,Y2]],1.5,WH,{style:'stone',k:.62,q:FRM,shut:C.PINE}); C.fenetres(F.wx,WWX,WW,WH,{style:'stone',k:.62,q:FRM}); C.seamroof(RF.wing); C.colombage(F.wz,BX0,BX1,E+.1,E+BR,{q:WOODQ[0],cols:MUST,top:gwing,holes:RF.wing.gholes,step:1.17,mid:E+1.0,cross:.6}); F.wz.bx(...RF.wing.gholes[0],0,.05,m.black); C.roofframe({...RF.main,step:1.1,part:.5}); T.frame(F.x,AZ0,AZ1,E,E+AR,{top:gmain}); C.cheminee(CHX,CHZ,E,CHT,{w:1.6,d:1.25,cols:C.NBRICK,pots:2});
  T.core(E); T.ring(0,PL,{cols:GRES,h:.34,d:.22}); T.ring(PL,E); T.timber(PL,F2); T.timber(F2+.15,E); [0,1,7,6].forEach(i=>T.twin(i,Y2+.3,.8,1.8)); T.hoop(E-.08,.36,.42,WOODQ[1]); T.bones(E,TE,K); C.roofframe({...RF.tent,step:1});
  T.posts(PP); bb(L,PX1-.5,PX1-.1,PE,PE+.25,PZ0,BZ1+.2,T.oak()); bb(L,BX1,PX1-.1,PE,PE+.25,BZ1-.2,BZ1+.2,T.oak()); C.roofframe({...RF.pf,step:1}); C.roofframe({...RF.ps,step:1}); block(KX0+.1,AX0,KZ0+.1,KZ1-.1,0,KE,m.slab); C.colombage(H.face('z',KZ1),KX0,AX0,.6,KH,{cols:CLAY,q:RAW[1],step:1.25,top:ktop}); C.colombage(C.flip(H.face('x',KX0)),KZ0,KZ1,.6,KE,{cols:CLAY,q:RAW[1],step:1.25}); C.roofframe({...RF.kit,step:1});
  mesh(L); scaffold(F.x,-1.5,AZ1+.1,E-1,PX1-AX1+.5); siteboard(PX1-.3,7.2,PL);
},

// burnt out: charred timbers with scraps of coloured plaster, roofs down to rafters, the turret a ragged stump with its cap lying across the porch
destroyed1(H){
  const {m,bb,shade,pick,mesh,rubble,scorch,bg,block,add,at,GEO,cy,group,merge,face}=H, C=FR(H), RF=roofs, T=tools(H,C), {F,W}=T, L=[], PI=Math.PI, q=()=>shade(pick(CHAR),.2);
  scorch(AX0,PX1,AZ0-1.2,BZ1); block(AX0,AX1,AZ0,AZ1,0,PL-.1,m.dark); block(BX0,BX1,AZ1,BZ1,0,PL-.1,m.dark); T.foot(1);
  const hf=[s=>9.4-Math.abs(s-1)*.8,s=>5.0,s=>8.8-Math.abs(s-BC)*.5,s=>6.4+Math.sin(s)*1.2,s=>9-Math.abs(s)*.3,s=>7.8+Math.cos(s)*1.2,s=>7]; W.forEach(([f,a,b,h,cols],i)=>C.brokentimber(f,a,b,hf[i],{y0:PL,cols,step:1.3,holes:h.filter(v=>v[0]!==KZ0&&v[3]<hf[i]((v[0]+v[1])/2)+1)}));
  { const S=[],p=()=>shade([164,152,132],.2),fr=(f,s,y,w=WW)=>{ [-1,1].forEach(e=>f.bb(S,s+e*(w/2+.1)-.1,s+e*(w/2+.1)+.1,y-1,y+1,0,.34,p())); f.bb(S,s-w/2-.3,s+w/2+.3,y+.98,y+1.2,0,.42,p()); f.bb(S,s-w/2-.3,s+w/2+.3,y-1.2,y-.98,0,.42,p()); }; fr(F.x,-.9,Y1); fr(F.x,-.9,Y2); fr(F.wz,BC,Y2-.2,1.5); fr(F.wx,7.2,Y1); mesh(S); C.shutters(F.x,[[-.9,Y1],[-.9,Y2]],WW,WH,[42,62,48],{t:.2}); [F.x,F.wz].forEach((f,i)=>{ const [a,b]=i?[BX0,BC+1]:[-2.6,3]; f.bb(L,a,b,F2-.1,F2+.2,0,.4,q()); }); }
  C.brokenroof({...RF.main,y:E-1.4,keep:.45,drop:7}); C.brokenroof({...RF.wing,y:E-1.6,keep:.42,drop:7}); C.cheminee(CHX,CHZ,PL-.1,CHT-1.0,{w:1.6,d:1.25,cols:C.NBRICK,burnt:1,pots:2});
  { const top=i=>[6.4,8.2,10.4,11.6,11.0,9.4,7.2,5.6][i]; T.core(5.2,m.dark); T.ring(0,PL,{cols:C.burn(GRES),h:.34,d:.22}); T.ring(PL,TE,{cols:CRM.map(c=>C.K(c,.5)).concat(C.burn(CRM)),top,h:.8}); const r=(TR+.06)/Math.cos(PI/TN); for(let i=0;i<TN;i++){ const a=i*2*PI/TN,x=TC[0]+Math.cos(a)*r,z=TC[1]+Math.sin(a)*r,h=Math.min(top(i),top((i+7)%8))+1.6; L.push([bg([x,PL,z],[x,h,z],.17,.14,4),q()]); } T.hoop(F2-.1,.3,.36,CHAR[1]); [0,7].forEach(i=>T.twin(i,Y1+.2,.8,1.8)); }
  // the turret cap, whole but charred, fallen over the porch corner
  { const G=[],n=8,h=5.6,r=2.5,BT=C.burn(C.BROWNTILE).concat(C.BROWNTILE.map(c=>C.K(c,.7))); for(let k=0;k<n;k++) for(let j=0;j<10;j++){ const t=(k+.5)*2*PI/n,f=j/10,p=r*(1-f-.05),w=2*p*Math.tan(PI/n); if(w<.12||(k+j*3)%11===0) continue; for(const e of w>1?[-1,1]:[0]){ const g=GEO((e?w/2:w)+.02,.64,.1); g.translate(e*w/4,0,0); g.applyMatrix4(new H.THREE.Matrix4().makeRotationX(-Math.atan(r/h))); g.translate(0,(j+.5)*h/10,p*Math.cos(PI/n)+.05); g.applyMatrix4(new H.THREE.Matrix4().makeRotationY(t)); G.push([g,shade(pick(BT),.3)]); } } G.push([at(cy(.1,.1,h+1.2,6),0,(h+1.2)/2,0),CHAR[0]],[at(new H.THREE.SphereGeometry(.28,8,6),0,h+.6,0),[128,136,140]],[at(new H.THREE.CylinderGeometry(.05,r*.93,h-.3,8),0,h/2-.1,0),[30,27,25]]); const g=group(6.9,PL+2.1,-1.0); g.rotation.set(PI/2-.12,0,-.1); add(merge(G),m.any,0,0,0,g); }
  T.posts([PP[3],PP[4],PP[5]],PE,q); T.posts([PP[6]],3.2,q); bb(L,PX1-.5,PX1-.1,PE,PE+.25,5.9,BZ1+.2,q()); bb(L,BX1,PX1-.1,PE,PE+.25,BZ1-.2,BZ1+.2,q()); C.brokenroof({...RF.ps,keep:.55,drop:.4});
  { const B=[]; for(let x=BX0+.4;x<BC-.4;x+=.95) F.wz.bb(B,x+.05,x+.9,F2+.3,F2+.56,.2,.38,[255,255,255]); mesh(B,m.team); F.wz.bb(L,BX0+.3,BC-.2,F2+.2,F2+.66,0,.24,[60,54,48]); }
  C.brokentimber(C.flip(face('x',KX0)),KZ0,KZ1,s=>3.6,{y0:0}); C.brokentimber(face('z',KZ1),KX0,AX0,s=>4.2,{y0:0}); block(KX0+.2,AX0,KZ0+.2,KZ1-.2,0,.6,m.dark);
  mesh(L); C.tilefall(AX1+.4,PX1+1,3.6,9,20,'brown'); rubble(AX0+.6,AX1-.6,AZ0+.6,AZ1-.6,3.2,150,{ember:.08}); rubble(BX0+.4,BX1-.4,AZ1,BZ1-.4,2.6,70,{ember:.06});
},

// low heap of charred oak, coloured plaster and brown tiles; the chimney stump, the ribs of the turret cap and its zinc ball
destroyed2(H){
  const {m,bg,bb,mesh,rubble,scorch,shade,pick,block,J,R,at,THREE}=H, C=FR(H), T=tools(H,C), {F}=T, L=[], HEAP={cols:[...CHAR,[92,68,48],[104,70,54],[86,58,46],[150,86,66],[166,134,78],[158,148,128]]};
  scorch(AX0,PX1,AZ0-1.2,BZ1); block(AX0,AX1,AZ0,AZ1,0,.6,m.dark); block(BX0,BX1,AZ1,BZ1,0,.6,m.dark); T.foot(1); T.core(.8,m.dark); T.ring(0,2.6,{cols:C.burn(GRES),h:.42,d:.2,top:i=>.7+(i*5%7)*.3});
  C.brokentimber(F.b,AZ0,AZ1,s=>2+Math.sin(s)*.6,{y0:.5,cols:CORAL}); C.brokentimber(F.n,AX0,AX1-2,s=>2.2-Math.abs(s)*.15,{y0:.5,cols:CORAL}); C.brokentimber(F.wz,BX0,BX1,s=>1.8,{y0:PL,cols:MUST}); C.cheminee(CHX,CHZ,0,4.2,{w:1.6,d:1.25,cols:C.NBRICK,burnt:2});
  for(let i=0;i<18;i++){ const x=-4+R()*8,z=-3.6+R()*11,a=R()*3.14,l=1.2+R()*1.1,y=1.0+R()*1.4; L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(1.0),z+Math.sin(a)*l],.18,.18,4),shade(pick(CHAR),.25)]); }
  for(let k=0;k<5;k++) L.push([bg([6.2,1.2,-3.6+k*.75],[7.6,1.3,2.6],.1,.07,5),shade(CHAR[1],.2)]); L.push([at(new THREE.SphereGeometry(.32,8,6),7.7,1.35,3.0),[140,148,152]]); T.posts([PP[4]],2.8,()=>shade(pick(CHAR),.2));
  mesh(L); rubble(AX0+.2,AX1-.2,AZ0+.2,AZ1-.2,3.0,300,HEAP); rubble(BX0+.2,BX1-.2,AZ1-1,BZ1-.2,2.4,150,HEAP); rubble(KX0+.2,AX0,KZ0,KZ1,1.4,60,HEAP); C.tilefall(AX0+.5,PX1,AZ0+.5,BZ1-.5,90,'brown',2);
}});
}
