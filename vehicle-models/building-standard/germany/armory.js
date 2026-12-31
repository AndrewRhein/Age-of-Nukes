// German armory (de-armory), 4 × 4 tiles: the same plan as `armory`. Kept: the massive arsenal hall with buttresses, the blast-door portal with one
// ribbed leaf rolled out and a missile on its trailer, the glazed research floor on the roof, the tall hoist tower with its yellow jib crane, the
// armour test range with the pocked plate.
// German: an old town arsenal ("Zeughaus"). Pale sandstone blocks with red sandstone corners and small barred windows, a big round corner bastion
// and a smaller turret under slate cones, a steep slate roof with rows of dormers, the research floor timber-framed on top of it, a curved gable
// over the door with the yellow board ZEUGHAUS, a hoist tower with corbels and battlements.
{
// ---------- every number (metres) ----------
const HX0=-14, HX1=9, HZ0=-12, HZ1=10, HE=13.6, HRUN=5.4, HR=6.6;  // arsenal hall: walls, eave, run and rise of its roof
const TX0=-19.5, TX1=-12.5, TZ0=-17.5, TZ1=-10.5, TH=35.5;         // hoist tower
const DZ0=-1.5, DZ1=7.5, DH=10.5, PD=1.8, PJ=1.7, PE=14.4, PT2=25.4; // blast door opening, its height, portal depth, jamb width, foot and top of the gable
const LF=(DZ1-DZ0)/2;                                              // one door leaf: half the opening
const RX0=11.5, RX1=19.5, RZ0=-15.5, RZ1=-5.5;                     // armour test range
const PX=16.2, PZ=(RZ0+RZ1)/2, PT=.42;                             // test plate centre, its tilt back
const MZ=5.4, MX0=HX1-1.6, MX1=MX0+9.2;                            // missile trailer rolling out of the open half of the door
const BA=[-14.2,10.2,4.3,16.6], BB=[8.3,-12.2,2.9,16.2];           // corner bastion and turret: x, z, radius, top of the stone
const JIB=13, CJ=5;                                                // tower jib reach toward +X, counter jib
const W=[214,220,222], DK=[48,52,56], LT=[255,226,160];

registerBuilding({ id:'de-armory', name:'German Armory', role:'Stores munitions and researches weapons and armor · 4 × 4 tiles', dist:118, ty:18, seed:288,

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,GEO,group,mesh,block,rounds,drum,forklift,lattice,YEL,RED,tufts}=H, cols=C.QUADER, S2=C.SAND, L0=[], Q0=[];
  const lamp=(F,s,y)=>{ F.bb(L0,s-.35,s+.35,y,y+.28,0,.95,DK); F.bb(Q0,s-.28,s+.28,y-.12,y,.12,.88,LT); };
  // stepped concrete buttress against a long wall: three set-back lifts. sgn: +1 on the +Z wall, -1 on the -Z wall
  const buttress=(x,sgn,{h=HE-1.5}={})=>{ const L=[],z=sgn>0?HZ1:HZ0,lifts=[[2.6,0,h*.4],[1.8,h*.4,h*.72],[1.0,h*.72,h]];
    lifts.forEach(([d,y0,y1])=>{ const z0=sgn>0?z:z-d,z1=sgn>0?z+d:z; bb(L,x-.8,x+.8,y0,y1,z0,z1,shade(pick(cols),.06)); for(let y=y0+1.5;y<y1-.2;y+=1.5) bb(L,x-.84,x+.84,y-.04,y,z0-.02,z1+.02,shade(pick(cols),.18).map(a=>a*.82));
      bb(L,x-.9,x+.9,y1-.1,y1+.12,sgn>0?z0:z0-.1,sgn>0?z1+.1:z1,shade(C.SAND[2],.08)); }); mesh(L,m.any); };
  // one ribbed steel door leaf, about a metre thick
  const leaf=(z0,z1,{x=HX1+.5,cols=[[118,124,126],[108,114,118],[128,132,134]],stripe=1}={})=>{ const L=[],h=DH-.1;
    bb(L,-.5,.5,0,h,z0,z1,shade(pick(cols),.05)); for(let yy=.55;yy<h-.3;yy+=1.05) bb(L,.5,.78,yy,yy+.55,z0+.15,z1-.15,shade(pick(cols),.14));
    [z0+.35,(z0+z1)/2,z1-.35].forEach(s=>bb(L,.5,.86,.2,h-.2,s-.18,s+.18,shade(pick(cols),.1).map(a=>a*.88)));
    if(stripe){ const n=Math.round(h/.62); for(let i=0;i<n;i++) bb(L,.5,.9,i*h/n,(i+1)*h/n,z1-.5,z1-.05,i%2?[30,30,30]:[222,170,40]); }
    const g=mesh(L); g.position.set(x,0,0); return g; };
  // a ballistic missile: white body, olive bands, nose cone, four fins, along +X from x0
  const missile=(L,x0,y,z,{len=8.6,r=.56}={})=>{ const Wt=[226,228,222], Ol=[96,108,74], k=q=>shade(q,.05);
    L.push([at(cy(r,r,len-2.2,18),x0+(len-2.2)/2,y,z,0,0,PI/2),k(Wt)],[at(new THREE.ConeGeometry(r,2.2,18),x0+len-1.1,y,z,0,0,-PI/2),k(Wt)]);
    [.8,len*.55].forEach(o=>L.push([at(cy(r+.02,r+.02,.5,18),x0+o,y,z,0,0,PI/2),k(Ol)])); L.push([at(cy(r*.8,r*.95,.4,16),x0-.2,y,z,0,0,PI/2),[50,50,50]]);
    for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; L.push([at(GEO(1.2,.08,.9),x0+.7,y+Math.sin(a)*(r+.4),z+Math.cos(a)*(r+.4),a,0,0),k(Ol)]); } };
  // missile transport trailer: low frame, cradle saddles, six wheels, drawbar toward +X
  const trailer=L=>{ const F=[74,82,58], X0=MX0, X1=MX1, y=1.15;
    bb(L,X0,X1,y-.35,y,MZ-1.1,MZ+1.1,F); [-1.05,1.05].forEach(o=>bb(L,X0,X1,y-.55,y,MZ+o-.12,MZ+o+.12,F.map(a=>a*.85)));
    [X0+1.4,X0+4.6,X0+7.6].forEach(x=>{ bb(L,x-.3,x+.3,y,y+.85,MZ-.95,MZ+.95,F); bb(L,x-.32,x+.32,y+.85,y+.97,MZ-.6,MZ+.6,[40,40,40]); });
    [X0+.9,X0+2.1,X0+7.0].forEach(x=>[-1,1].forEach(s=>{ L.push([at(cy(.62,.62,.5,14),x,.62,MZ+s*1.32,PI/2),[30,28,27]]); L.push([at(cy(.3,.3,.56,10),x,.62,MZ+s*1.32,PI/2),[120,118,110]]); }));
    L.push([bg([X1,y-.3,MZ],[X1+1.6,.7,MZ],.12,.12,4),F]); bb(L,X1+1.4,X1+1.9,0,.7,MZ-.2,MZ+.2,[60,60,58]); };
  // the armor test plate on its yellow stand, facing +X, pocked with hits
  const plate=()=>{ const L=[],Q=[],w=6.2,h=4.6,t=.55, P=[78,84,88], Y=[222,160,38];
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,-t/2,t/2,j*h/3+.03,(j+1)*h/3-.03,-w/2+i*w/4+.03,-w/2+(i+1)*w/4-.03,shade(P,.12));
    bb(L,-t/2-.1,t/2+.1,-.15,0,-w/2-.1,w/2+.1,Y); bb(L,-t/2-.1,t/2+.1,h,h+.15,-w/2-.1,w/2+.1,Y);
    [[.9,-1.6],[1.6,.8],[2.7,-.4],[3.4,1.7],[2.2,2.2],[1.1,1.9],[3.6,-2.1],[.7,.2]].forEach(([y,z],i)=>{ const r=.16+(i%3)*.06; L.push([at(cy(r+.12,r+.12,.06,10),t/2+.02,y,z,0,0,PI/2),[176,170,160]]); Q.push([at(cy(r,r,.08,10),t/2+.04,y,z,0,0,PI/2),[24,22,20]]); });
    const g=group(PX,1.3,PZ); g.rotation.z=PT; add(H.merge(L),m.any,0,0,0,g); add(H.merge(Q),m.any,0,0,0,g); return g; };
  const stand=()=>{ const L=[],Y=YEL; [PZ-3.0,PZ+3.0].forEach(z=>{ L.push([bg([PX-2.4,.7,z],[PX-.5,4.6,z],.16,.16,6),Y],[bg([PX+1.0,.7,z],[PX+.2,1.5,z],.16,.16,6),Y]); bb(L,PX-2.8,PX+1.4,.3,.7,z-.3,z+.3,Y); }); bb(L,PX-.6,PX+.6,.3,1.3,PZ-3.3,PZ+3.3,[96,100,102]); mesh(L); };
  // a low concrete blast wall along x at z, h high, with a coping
  const blastwall=(z,h,{x0=RX0,x1=RX1}={})=>{ const L=[],n=Math.round((x1-x0)/2.3); for(let i=0;i<n;i++){ const a=x0+i*(x1-x0)/n,b=a+(x1-x0)/n,hh=h; for(let y=0;y<hh-.05;y+=1.5) bb(L,a+.03,b-.03,y+.03,Math.min(hh,y+1.5),z-.6,z+.6,shade(pick(cols),.12)); bb(L,a,b,hh,hh+.2,z-.7,z+.7,shade(C.SAND[2],.08)); } mesh(L,m.any); };

  // ---------- arsenal hall: sandstone on a rough foot, small barred windows in two rows, stepped buttresses, steep slate roof ----------
  { block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); const RF={kind:'skirt',mat:'schiefer',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,run:HRUN,over:.6};
    const bars=(F,P,w,h)=>{ C.fenster(F,P,w,h,{rahmen:'sand',style:'stone',k:1.1,warm:.12}); P.forEach(([s,y])=>{ for(let k=-1;k<=1;k++) F.bb(L0,s+k*w*.27-.05,s+k*w*.27+.05,y-h/2,y+h/2,.3,.4,DK); [-.25,.25].forEach(o=>F.bb(L0,s-w/2,s+w/2,y+h*o-.05,y+h*o+.05,.28,.38,DK)); }); };
    [[face('z',HZ1),HX0,HX1,[-8.5,-3.5,1.5,6.6],[[2.8,4.4,0,2.9]]],[face('x',HX1),HZ0,HZ1,[-7.7,-5.2],[[DZ0-PJ,DZ1+PJ,0,HE]]],[flip(face('x',HX0)),HZ0,HZ1,[-6,-1,4],[]],[flip(face('z',HZ0)),HX0,HX1,[-8.5,-3.5,1.5],[]]].forEach(([F,a,b,S,hs],i)=>{ const P=S.flatMap(s=>[[s,5.4],[s,10.2]]); bars(F,P,1.3,1.7); const h=[...hs,...C.holes(P,1.3,1.7)]; C.wall(F,a,b,.02,2.6,'bosse',{h:.7,len:1.6,holes:h}); C.wall(F,a,b,2.6,HE,'quader',{len:1.6,h:.85,holes:h}); if(i!==1) C.bogenfries(F,a,b,HE-.1,{h:.95,w:1.2,d:.4,q:S2[2]}); });
    [-6,-1,4].forEach(x=>buttress(x,1,{h:HE-2.2})); [-11,-6,-1,4].forEach(x=>buttress(x,-1,{h:HE-2.2})); C.doors(face('z',HZ1),6.6,1.5,2.7,{n:1,q:C.TANNE}); lamp(face('z',HZ1),6.6,3.4); C.quoins(HX1,HZ1,.1,HE-1,1,1,{h:.85,l:1.4,q:S2[2]});
    const y=C.seamroof(RF).top; C.gauben(RF,'z+',[-7.6,-3.2,1.2,5.6],{t:.12,w:1.9,h:1.3}); C.gauben(RF,'z+',[-5.4,-1,3.4],{t:.52,w:1.7,h:.9,kind:'fleder'}); C.gauben(RF,'x+',[-9.4,-6.2],{t:.12,w:1.9,h:1.3}); C.gauben(RF,'x-',[-6,-1,4],{t:.12,w:1.9,h:1.3}); C.gauben(RF,'z-',[-6,0,5],{t:.12,w:1.9,h:1.3});
    // research floor: framed, a ribbon of windows on every side, its own hipped roof
    const x0=HX0+HRUN+.3,x1=HX1-HRUN-.3,z0=HZ0+HRUN+.3,z1=HZ1-HRUN-.3,y1=y+3.6,R2={kind:'hip',mat:'schiefer',x0,x1,z0,z1,y:y1,h:5.2,over:.6,ax:'x',ins:3.6}; block(x0,x1,z0,z1,y-.4,y1,m.slab); [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b])=>{ const P=C.spread(a+.5,b-.5,4).map(s=>[s,y+2.1]); C.fachwerk(F,a,b,y+.05,y1-.05,{step:2.1,w:.24,holes:C.holes(P,1.5,1.6)}); C.fenster(F,P,1.5,1.6,{rahmen:'holz',warm:.45}); }); C.seamroof(R2); C.wetterhahn((x0+x1)/2+1,y1+5.2,(z0+z1)/2,1); C.schornstein((x0+x1)/2-1.6,(z0+z1)/2-2.2,y1+1.5,y1+6.2,{w:1.3,d:1.3}); }

  // ---------- corner bastion and turret: round stone with gun slits, corbels, tall slate cones ----------
  [[BA,11.4],[BB,8.2]].forEach(([[x,z,r,t],h],k)=>{ C.rundturm(x,z,r,0,t,{cols,h:.85,len:1.6,foot:3,slits:(k?[[.2,8,.6,1.9],[.7,12.4,.6,1.9],[-.6,12.4,.6,1.9]]:[[.25,5.2,.7,2],[.95,9.6,.7,2],[1.7,5.2,.7,2],[.3,12.6,.7,2],[1.75,12.6,.7,2],[2.7,9.6,.7,2]])}); const R=[]; [[3.4,.4],[t-3.4,.35]].forEach(([y,q])=>C.ringbox(R,x,z,y,r-.04,{h:q,d:.3,n:22,q:S2[1]})); mesh(R); C.kragsteine(x,z,t-1.1,t,r,r+.5,{n:k?14:22,q:S2[2]}); C.kegel(x,z,t+.25,r+1.0,h,{mat:'schiefer',n:k?18:24,ball:1}); });

  // ---------- the blast door: stone portal with a curved gable, one leaf shut, the other rolled out along an outside track ----------
  { const x0=HX1,x1=HX1+PD,z0=DZ0-PJ,z1=DZ1+PJ,c=(z0+z1)/2,F=face('x',x1); block(x0,x1,z0,DZ0,0,PE,m.slab); block(x0,x1,DZ1,z1,0,PE,m.slab); block(x0,x1,DZ0,DZ1,DH,PE,m.slab); block(x0-2,x0,z0,z1,HE-.2,PE,m.slab);
    C.wall(F,z0,z1,.02,PE-.05,'quader',{len:1.5,h:.85,holes:[[DZ0-.6,DZ1+.6,0,DH]]}); [face('z',z1),flip(face('z',z0))].forEach(G=>C.wall(G,x0-(1.6),x1,HE,PE,'quader',{})); [face('z',z1),flip(face('z',z0))].forEach(G=>C.wall(G,x0,x1,.02,HE,'quader',{h:.85})); H.hazard(F,DZ0-.6,DZ0,0,DH,0,.36,1); H.hazard(F,DZ1,DZ1+.6,0,DH,0,.36,1); bb(L0,x0-.2,x1,DH-.12,DH,DZ0,DZ1,DK);
    C.quoins(x1,z1,.1,DH,1,1,{h:.85,l:1.1,q:S2[2]}); C.stringcourse(F,z0-.1,z1+.1,PE,{h:.5,d:.55,q:S2[1]}); C.seamroof({kind:'gable',mat:'schiefer',x0:1,x1:x1-.9,z0:z0+.5,z1:z1-.5,y:PE-.2,h:7.6,over:.35,overl:0,verge:0,gable:0,ax:'x',band:0}); C.giebel(F,z0,z1,PE+.2,PT2,{kind:'schweif',cols,cap:S2[2],t:.9,len:1.4}); const P=[[c-1.7,PE+2.8],[c+1.7,PE+2.8]]; C.fenster(F,P,1.4,2.1,{rahmen:'sand',style:'stone',k:1.1,warm:.4}); C.fenster(F,[[c,PE+6.6]],1.2,1.6,{rahmen:'sand',style:'stone',warm:.3});
    C.hsign(F,c,DH+2.35,'ZEUGHAUS',{size:1.24,pad:.4}); trim(F,z0,z1,PE+.75,.4);
    leaf(DZ0,DZ0+LF); leaf(DZ1+PJ+.1,DZ1+PJ+.1+LF,{x:HX1+PD+.55,stripe:0});
    // dark interior behind the open half: racks of shells under warm light
    bx(HX1-6,HX1+.05,0,DH,DZ0+LF,DZ1,m.black); const L=[],Q=[];
    for(let k=1;k<3;k++){ const x=HX1-1.4-k*1.8; [0,1,2,3].forEach(j=>{ const y=.3+j*1.8; bb(L,x-.6,x+.6,y,y+.12,DZ0+LF+.2,DZ1-.4,C.MOOS); for(let i=0;i<6;i++) L.push([at(cy(.22,.24,1.1,8),x,y+.68,DZ0+LF+.6+i*.62),H.shade([214,160,52],.25)]); }); }
    bb(Q,HX1-5.8,HX1-5.6,DH-1.2,DH-1.0,DZ0+LF+.4,DZ1-.4,LT); mesh(L); mesh(Q,m.sign);
    // outside track and header for the rolling leaf, warning lamps, a number board on the lintel
    const T=[]; bb(T,HX1+PD+.05,HX1+PD+1.1,DH+.1,DH+.55,DZ0,DZ1+PJ+LF+.4,STEEL[1]); bb(T,HX1+PD+.2,HX1+PD+1.0,0,.12,DZ0,DZ1+PJ+LF+.4,[60,62,64]); bb(T,HX1+PD+.1,HX1+PD+1.1,0,DH+.55,DZ1+PJ+LF+.25,DZ1+PJ+LF+.55,STEEL[0]); mesh(T); [DZ0-PJ*.5,DZ1+PJ*.5].forEach(z=>{ add(cy(.22,.22,.4,10).rotateZ(PI/2),m.dark,x1+.25,DH-.6,z); add(new THREE.SphereGeometry(.24,8,6),m.flame,x1+.5,DH-.6,z); }); }

  // ---------- missile on its trailer, rolled half out of the open door ----------
  { const L=[]; trailer(L); missile(L,MX0-.8,2.8,MZ,{len:9.6,r:.64}); mesh(L); bx(MX0+2.7,MX0+3.3,2.12,3.48,MZ-.68,MZ+.68,m.team); }

  // ---------- armor test range: two low blast walls, the pocked plate on its stand, a camera mast and hut ----------
  { block(RX0,RX1,RZ0-.8,RZ1+.8,0,.3,m.slab); blastwall(RZ0,3.2); blastwall(RZ1,2.6,{x0:RX0+3.2}); stand(); plate();
    const L=[],Q=[]; L.push([bg([RX1-1.0,0,RZ1-1.4],[RX1-1.0,7.5,RZ1-1.4],.12,.08,6),[196,204,208]]); bb(L,RX1-1.6,RX1-.4,7.2,7.9,RZ1-1.8,RZ1-1.0,[222,160,38]); bb(L,RX1-1.65,RX1-1.55,7.35,7.75,RZ1-1.65,RZ1-1.15,[30,30,30]); bb(L,RX1-1.5,RX1-.5,0,.3,RZ1-1.9,RZ1-.9,[180,180,174]);
    bb(L,RX0+.3,RX0+2.9,0,3.0,RZ1-3.2,RZ1-.9,C.QUADER[1]); bb(L,RX0+.2,RX0+3.0,3.0,3.25,RZ1-3.3,RZ1-.8,DK); bb(L,RX0+2.9,RX0+3.0,1.3,2.4,RZ1-2.7,RZ1-1.4,[96,160,178]); bb(Q,RX0+2.92,RX0+3.0,1.35,1.5,RZ1-2.6,RZ1-1.5,LT);
    L.push([bg([RX0+3.0,.5,RZ1-2],[PX-.6,.5,PZ+3.3],.06,.06,4),[30,30,30]]); mesh(L); mesh(Q,m.sign); }

  // ---------- hoist tower: sandstone shaft with a louvred slot, corbels and battlements, the yellow jib crane on top ----------
  { block(TX0,TX1,TZ0,TZ1,0,TH,m.slab); const FX=face('x',TX1), s0=TZ0+2.2, s1=TZ1-2.2, top=TH-5, sl=[[s0,s1,4,top]];
    [[FX,TZ0,TZ1,sl],[face('z',TZ1),TX0,TX1,[]],[flip(face('x',TX0)),TZ0,TZ1,[]],[flip(face('z',TZ0)),TX0,TX1,[]]].forEach(([F,a,b,hs],i)=>{ const P=i?[22,28].map(y=>[(a+b)/2,y]):[]; if(i) C.fenster(F,P,1.1,2.1,{rahmen:'sand',style:'stone',warm:.3}); const h=[...hs,...C.holes(P,1.1,2.1)]; C.wall(F,a,b,.02,3,'bosse',{h:.7,holes:h}); C.wall(F,a,b,3,TH,'quader',{len:1.6,h:.85,holes:h}); [12.6,19.6,26.6].forEach(y=>C.stringcourse(F,a,b,y,{h:.36,d:.32,q:S2[1]}));
      const G=C.off(F,.75); G.bx(a-.7,b+.7,TH,TH+2,-.9,0,m.slab); C.wall(G,a-.7,b+.7,TH,TH+2.05,'quader',{}); C.bogenfries(C.off(F,.35),a-.35,b+.35,TH+.1,{h:1.3,w:1.2,d:.4,q:S2[2]}); C.zinnen(G,a-.75,b+.75,TH+2,{w:1.2,h:1.3,cols,cap:S2[1]}); trim(G,a-.7,b+.7,TH+.65,.5); });
    [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,3,TH-1.4,i,j,{h:.85,l:1.4,q:S2[2]}));
    { const L=[]; FX.bx(s0,s1,4,top,-.05,.05,m.black); for(let y=4.2;y<top-.2;y+=.45) FX.bb(L,s0,s1,y,y+.22,.05,.3,[150,156,158]); [s0,s1].forEach(s=>FX.bb(L,s-.2,s+.2,4,top,0,.45,S2[2])); FX.bb(L,s0-.3,s1+.3,top,top+.5,0,.55,S2[1]); mesh(L); }
    const yt=TH+1.2; bx(TX0,TX1,TH-.1,yt,TZ0,TZ1,m.deck);
    const cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2, L=[], jy=yt+4.2; bb(L,cx-1.2,cx+1.2,yt,yt+.6,cz-1.2,cz+1.2,[96,100,102]); lattice(L,[cx,yt+.6,cz],[cx,jy+2.4,cz],[1,0,0],[0,0,1],.7,[222,160,38],.12);
    lattice(L,[cx-CJ,jy,cz],[cx+JIB,jy,cz],[0,1,0],[0,0,1],.5,[222,160,38],.1); bb(L,cx-CJ-.2,cx-CJ+1.8,jy-1.6,jy-.3,cz-.8,cz+.8,[160,158,150]); [cx+JIB-.5,cx-CJ+.5].forEach(x=>L.push([bg([cx,jy+2.4,cz],[x,jy+.5,cz],.05,.05,4),[50,48,44]]));
    bb(L,cx+.9,cx+2.3,jy-1.8,jy-.4,cz+.6,cz+1.9,[214,154,42]); bb(L,cx+1.0,cx+2.4,jy-1.4,jy-.6,cz+.7,cz+2.0,[80,134,148]);
    const hx=cx+JIB-1.6, hy=jy-3.2; bb(L,hx-.5,hx+.5,jy-.9,jy-.4,cz-.5,cz+.5,[52,56,60]); [-.2,.2].forEach(o=>L.push([bg([hx+o,jy-.9,cz],[hx+o,hy+.5,cz],.04,.04,4),[40,40,40]])); bb(L,hx-.4,hx+.4,hy,hy+.5,cz-.3,cz+.3,YEL); mesh(L);
    add(cy(.9,.9,.5,14),m.team,cx,jy+2.0,cz); add(new THREE.SphereGeometry(.24,8,6),m.lamp,cx,jy+2.6,cz);
    const Q=[], s=TZ1-1.1; for(let yy=.6;yy<TH;yy+=.5) FX.bb(Q,s-.4,s+.4,yy,yy+.07,.45,.55,DK); [s-.42,s+.42].forEach(o=>FX.bb(Q,o-.05,o+.05,.5,TH,.4,.6,DK)); mesh(Q); }

  // ---------- finish: shells on pallets along the shaded wall, drums, forklift at the door ----------
  { const P=[]; rounds(P,1.0,HZ1+3.6); rounds(P,3.6,HZ1+3.6,1.2); rounds(P,-1.6,HZ1+3.6); drum(P,HX1+PD+1.0,HZ1+4.2,C.MOOS); drum(P,HX1+PD+2.3,HZ1+1.4,RED); mesh(P); mesh(L0); mesh(Q0,m.sign);
    forklift(HX1+PD+3.0,DZ0-PJ-1.8,PI*.5); tufts([[HX0-.6,HZ1+4.6],[RX1+.4,RZ0-.6],[TX0-.8,TZ1+.8]]); }
} });
}
