// Chinese watch post (cn-outpost), 1 × 1 tile: the same plan as `outpost`. Kept: the small hut with windows on all sides on four splayed,
// cross-braced legs, the railed deck and steep ladder, roof searchlight (same named part and motion), radio mast, solar panel, sandbag ring,
// generator and jerrycans underneath.
// Chinese: the hut wears a grey-green tiled roof with upturned corners round a small flat top that carries the searchlight; cream walls with red
// corner posts, red lattice windows and a red door under a lantern; red legs on stone feet; a red 哨所 (sentry post) board on the deck rail.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const LF=3.0, LT=2.25, DY=5.4;                 // legs: half spread at the foot and under the deck, deck height
const DK0=2.75;                                // deck half size
const HX=1.95, HY0=DY+.15, HY1=DY+3.2;         // hut half size, floor and eaves
const RO=2.55;                                 // roof half size (overhang)
const LAD=[3.45,DK0,1.55];                     // ladder: foot x, top x, z
const SB=3.6;                                  // sandbag ring half size
const MASTH=4.2;                               // radio mast above the roof

// the tiled roof, shared by all states
const roofs=C=>({ hut:{x0:-HX,x1:HX,z0:-HX,z1:HX,y:HY1,h:1.3,run:1.1,over:.8,lift:.65,flare:.12,kind:'skirt',cols:C.GREEN_TILE,tw:.6,th:.6,rs:.6} });
const RT=HY1+1.3;                              // flat top of the roof

registerBuilding({ id:'cn-outpost', name:'Chinese Watch Post', role:'Early warning post · 1 × 1 tile', dist:44, ty:5.6, seed:617,
// the roof searchlight sweeps the approach: 50 degrees either way about its rest bearing and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('searchlight'); if(g) g.rotation.y+=.9*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const {THREE,m,add,bx,bb,bg,at,cy,GEO,face,skin,trim,glaze,shade,pick,PI,R,J,CLAD,CONC,STEEL,YEL,GLASS,WARM,tufts,sandbags,siteboard,broken,rubble,scorch,BURNT,PRIMER,group,hazard,pipe,lattice,frustum}=H;
  const C=CN(H), RF=roofs(C), RD=C.RED[0], TILE=C.GREEN_TILE;
  // run a kit call and move what it drew into the hut's group
  const into=(g,fn)=>{ const n=H.root.children.length; const v=fn(); H.root.children.slice(n).forEach(o=>g.add(o)); return v; };
  const W=[214,220,222], DKc=[52,60,66], LTc=[255,226,160], GALV=[[150,158,164],[140,148,154],[160,166,170]];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  const LEGC=b2?PRIMER:ruin?[[70,66,62],[84,78,72]]:[[150,48,37],[138,42,33]];
  if(ruin) scorch(-LF-.6,LF+.6,-LF-.6,LF+.6);
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]];

  // ---------- footings and legs with cross bracing ----------
  { const L=[]; corners.forEach(([a,b])=>{ bb(L,a*LF-.45,a*LF+.45,0,.35,b*LF-.45,b*LF+.45,shade([176,174,168],.08)); if(!d2) bb(L,a*LF-.3,a*LF+.3,.35,.6,b*LF-.3,b*LF+.3,shade([196,188,170],.08)); });
    const legTop=b1?1.3:DY, leg=(a,b,t)=>[a*(LF+(LT-LF)*t),DY*t,b*(LF+(LT-LF)*t)];
    if(!d2) corners.forEach(([a,b],k)=>{ let tt=legTop/DY; if(d1&&k===2) tt=.55; L.push([bg(leg(a,b,0),leg(a,b,tt),.15,.15,8),shade(pick(LEGC),.15)]); L.push([at(GEO(.4,.08,.4),...leg(a,b,0)),[120,124,126]]); L[L.length-1][0].translate(0,.38,0); });
    if(d1){ // the far leg buckled: hut and deck lean towards it
      L.push([bg([-LF*.86,DY*.55,-LF*.86],[-LT-.3,DY*.78,-LT-.1],.15,.15,8),[70,66,62]]); }
    if(!b1&&!d2){ const lv=[[.35,2.75],[2.75,DY-.25]]; for(let s=0;s<4;s++){ const [a1,b1_]=corners[s],[a2,b2_]=corners[(s+1)%4]; lv.forEach(([y0,y1],q)=>{ if(d1&&(s===1||s===2)&&q===1) return; const t0=y0/DY,t1=y1/DY; L.push([bg(leg(a1,b1_,t0),leg(a2,b2_,t1),.07,.07,4),shade(pick(LEGC),.15)],[bg(leg(a2,b2_,t0),leg(a1,b1_,t1),.07,.07,4),shade(pick(LEGC),.15)],[bg(leg(a1,b1_,t1),leg(a2,b2_,t1),.08,.08,4),shade(pick(LEGC),.15)]); }); } }
    mesh(L); }

  // everything above the deck sits in a group, so the ruin can lean it as one
  const up=group(0,0,0); if(d1){ up.rotation.set(-.11,0,.12); up.position.set(.15,-.5,.1); }
  const put=(L,mt)=>{ const g=mesh(L,mt); if(g) up.add(g); return g; }, adda=(g,mt,x,y,z)=>add(g,mt,x,y,z,up);

  // ---------- deck: steel frame, grating, toe boards, rails ----------
  if(!b1&&!d2){ const L=[],G=[]; [[-DK0,DK0]].forEach(()=>{}); bb(L,-DK0,DK0,DY-.35,DY-.05,-DK0,-DK0+.2,DKc); bb(L,-DK0,DK0,DY-.35,DY-.05,DK0-.2,DK0,DKc); bb(L,-DK0,-DK0+.2,DY-.35,DY-.05,-DK0,DK0,DKc); bb(L,DK0-.2,DK0,DY-.35,DY-.05,-DK0,DK0,DKc);
    const nG=b2?4:7; for(let i=0;i<7;i++) for(let j=0;j<7;j++){ if(b2&&(i+j)%2) continue; const x=-DK0+.1+i*(2*DK0-.2)/7,z=-DK0+.1+j*(2*DK0-.2)/7; if(x>DK0-1.0&&z>LAD[2]-.6&&z<LAD[2]+.5) continue; bb(G,x+.03,x+(2*DK0-.2)/7-.03,DY-.06,DY+.04,z+.03,z+(2*DK0-.2)/7-.03,shade([150,156,160],.12)); }
    if(!b2){ const rails=[[[-DK0,-DK0],[DK0,-DK0]],[[DK0,-DK0],[DK0,LAD[2]-.55]],[[DK0,DK0],[-DK0,DK0]],[[-DK0,DK0],[-DK0,-DK0]],[[DK0,LAD[2]+.55],[DK0,DK0]]];
      rails.forEach(([a,b],k)=>{ if(b3&&k===2) return; const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/1.2)); for(let q=0;q<=n;q++){ const x=a[0]+(b[0]-a[0])*q/n,z=a[1]+(b[1]-a[1])*q/n; L.push([bg([x,DY,z],[x,DY+1.1,z],.04,.04,4),YEL]); } [.55,1.1].forEach(h=>L.push([bg([a[0],DY+h+(d1&&k===0?-.4:0),a[1]],[b[0],DY+h,b[1]],.04,.04,4),YEL])); L.push([bg([a[0],DY+.12,a[1]],[b[0],DY+.12,b[1]],.03,.03,4),[226,168,36]]); }); }
    put(L); put(G); if(done) into(up,()=>C.hsign(face('x',DK0+.02),-1.0,DY+.3,'哨所',{size:.8})); }

  // ---------- hut ----------
  if(b2){ const L=[]; corners.forEach(([a,b])=>L.push([bg([a*HX,HY0,b*HX],[a*HX,HY1,b*HX],.09,.09,4),shade(PRIMER[0],.15)])); [HY0+.1,HY1].forEach(y=>{ for(let s=0;s<4;s++){ const [a1,b1_]=corners[s],[a2,b2_]=corners[(s+1)%4]; L.push([bg([a1*HX,y,b1_*HX],[a2*HX,y,b2_*HX],.08,.08,4),shade(PRIMER[0],.15)]); } }); put(L); into(up,()=>C.roofframe(RF.hut));
    const P=[]; for(let k=0;k<5;k++) bb(P,-1.4,.2,DY+.05+k*.1,DY+.13+k*.1,-1.6,-.6,shade(CLAD[0],.15)); put(P); }
  if(done||b3||d1||d2){
    const y0=d2?0:HY0, y1=d2?1.7:HY1, ox=d2?.3:0, oz=d2?-.2:0;
    if(d2){ const g=group(ox,.1,oz); g.rotation.set(.16,.3,-.12); const L=[]; bb(L,-HX,HX,0,1.0,-HX,HX,shade(pick(BURNT),.2)); for(let i=0;i<4;i++){ const t=i*PI/2; for(let k=0;k<4;k++) L.push([at(GEO(.9,.7+R()*.35,.12),Math.sin(t)*(HX+.06)+Math.cos(t)*(-1.45+k*.97),.5,Math.cos(t)*(HX+.06)-Math.sin(t)*(-1.45+k*.97),0,t,0),shade(pick([...BURNT,...C.CREAM]),.2)]); } L.push([at(GEO(2.4,.22,2.6),-.6,1.0,.5,.1,.2,-.18),shade([60,58,56],.2)]); g.add(mesh(L)); into(g,()=>C.brokenroof({x0:-1.5,x1:1.5,z0:-1.5,z1:1.5,y:.75,h:.6,over:.6,lift:.35,kind:'hip',cols:TILE,tw:.6,th:.6,rs:.6,keep:.55,sag:.3,drop:.75})); C.tilefall(-LF,LF,-LF,LF,50,TILE,.7); }
    else {
      if(!d1) adda(new THREE.BoxGeometry(2*HX,HY1-HY0,2*HX),m.black,0,(HY0+HY1)/2,0); else { adda(new THREE.BoxGeometry(2*HX,.3,2*HX),m.rub,0,HY0+.15,0); const In=[],th=[HY1-1.2,HY1-.4,HY1-1.6,HY1-.9]; [[HX-.08,0,0],[0,HX-.08,1],[-HX+.08,0,0],[0,-HX+.08,1]].forEach(([x,z,r],i)=>In.push([at(GEO(r?2*HX:.14,th[i]-HY0,r?.14:2*HX),x,(HY0+th[i])/2,z),shade(pick(BURNT),.2)])); for(let k=0;k<20;k++) In.push([at(GEO(.3+R()*.6,.1,.3+R()*.5),J(3),HY0+.35,J(3),J(.5),R()*3,J(.5)),shade(pick(BURNT),.3)]); put(In); }
      // walls: lapped sheets, window bands on every side, a door to the ladder
      const X=face('x',HX), Z=face('z',HX), bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), Xb=bk(face('x',-HX)), Zb=bk(face('z',-HX));
      const WY=[HY0+1.15,HY0+2.3], DR=[-1.35,-.35];
      const sheets=(F,s0,s1,holes,top)=>{ const L=[]; const n=Math.max(1,Math.round((s1-s0)/1.1)),w=(s1-s0)/n,k=2,hgt=(top-HY0)/k; for(let i=0;i<n;i++) for(let j=0;j<=k;j++){ const a=s0+i*w,b=a+w,c=Math.max(HY0,HY0+(j-(i%2)/2)*hgt),d=Math.min(top,HY0+(j+1-(i%2)/2)*hgt); if(d-c<.12) continue; let P=[[a,b,c,d]]; for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.12&&D-C>.12); const t=shade(pick(ruin?[...C.CREAM,...BURNT,...BURNT]:C.CREAM),ruin?.2:.12),o=.12+R()*.05; P.forEach(([A,B,C,D])=>F.bb(L,A+.04,B-.04,C+.04,D,.05,o,t)); } put(L,m.sheetW); };
      const wallTop=i=>d1?[HY1-1.2,HY1-.4,HY1-1.6,HY1-.9][i]:HY1;
      const sides=b3?[1,2,3]:[0,1,2,3];
      if(sides.includes(0)) sheets(X,-HX,HX,[[DR[0],DR[1],HY0,HY0+2.25],[.1,1.7,WY[0],WY[1]]],wallTop(0));
      if(sides.includes(1)) sheets(Z,-HX,HX,[[-1.6,1.6,WY[0],WY[1]]],wallTop(1)); sheets(Xb,-HX,HX,[[-1.4,1.4,WY[0],WY[1]]],wallTop(2)); sheets(Zb,-HX,HX,[[-1.4,1.4,WY[0],WY[1]]],wallTop(3));
      if(b3){ const L=[]; [[HX,-HX],[HX,HX]].forEach(([x,z])=>L.push([bg([x,HY0,z],[x,HY1,z],.09,.09,4),shade(PRIMER[0],.15)])); put(L); }
      // glazing
      if(!ruin){ const Gl=[]; const gl=(F,s0,s1,n)=>{ const w=(s1-s0)/n; for(let i=0;i<n;i++) for(let j=0;j<2;j++) F.bb(Gl,s0+i*w+.06,s0+(i+1)*w-.06,WY[0]+j*(WY[1]-WY[0])/2+.06,WY[0]+(j+1)*(WY[1]-WY[0])/2-.06,.04,.12,shade(pick(R()<.12?WARM:GLASS),.35)); };
        if(sides.includes(0)) gl(X,.1,1.7,2); gl(Z,-1.6,1.6,4); gl(Xb,-1.4,1.4,3); gl(Zb,-1.4,1.4,3); put(Gl,m.pane);
        const Fr=[]; [[X,.1,1.7],[Z,-1.6,1.6]].forEach(([F,a,b])=>{ if(F===X&&!sides.includes(0)) return; F.bb(Fr,a-.12,b+.12,WY[0]-.14,WY[0],0,.34,C.TRIM); F.bb(Fr,a-.12,b+.12,WY[1]-.04,WY[1]+.1,0,.28,RD); const n=Math.round((b-a)/.8),w=(b-a)/n; for(let i=0;i<=n;i++) F.bb(Fr,a+i*w-.055,a+i*w+.055,WY[0],WY[1],.05,.22,shade(RD,.1)); F.bb(Fr,a,b,WY[1]-.42,WY[1]-.33,.05,.2,shade(RD,.1)); for(let i=0;i<n;i++) F.bb(Fr,a+(i+.5)*w-.04,a+(i+.5)*w+.04,WY[1]-.38,WY[1],.05,.19,shade(RD,.1)); }); put(Fr); }
      if(d1){ const Gl=[]; [[Z,-1.6,1.6],[X,.1,1.7]].forEach(([F,a,b])=>F.bb(Gl,a,b,WY[0],WY[0]+.25,.02,.06,[30,30,30])); put(Gl); }
      // door: steel leaf with a small window, lamp over it
      if(done){ const Dd=[],Q=[]; X.bb(Dd,DR[0]-.08,DR[1]+.08,HY0,HY0+2.3,0,.12,C.DARKWOOD); X.bb(Dd,DR[0],DR[1],HY0+.02,HY0+2.22,.08,.2,C.RED[2]); X.bb(Dd,DR[0]+.25,DR[1]-.25,HY0+1.4,HY0+1.9,.2,.24,[96,140,150]); X.bb(Dd,DR[1]-.25,DR[1]-.15,HY0+1.0,HY0+1.2,.2,.28,DKc); X.bb(Dd,DR[0]-.15,DR[1]+.15,HY0+2.45,HY0+2.6,0,.45,DKc); X.bb(Q,DR[0]+.1,DR[1]-.1,HY0+2.37,HY0+2.45,.08,.4,LTc); put(Dd); put(Q,m.sign); into(up,()=>C.lanterns(X,[DR[1]+.22],HY0+1.75,{r:.2,d:.42})); }
      // corner trims
      if(!ruin){ const Tr=[]; corners.forEach(([a,b])=>{ bb(Tr,a*HX-.17,a*HX+.17,HY0,HY1-.25,b*HX-.17,b*HX+.17,shade(RD,.1)); bb(Tr,a*HX-.22,a*HX+.22,HY0,HY0+.22,b*HX-.22,b*HX+.22,C.TRIM); }); put(Tr); }
      // roof: grey-green tile with upturned corners round a small flat top; team band along the eave
      if(done) into(up,()=>C.tileroof(RF.hut)); if(b3) into(up,()=>C.roofframe({...RF.hut,part:.55}));
      if(d1) into(up,()=>C.brokenroof({...RF.hut,y:HY1-.55,over:.45,keep:.5,sag:.5,drop:2.4}));
      // roof kit: searchlight on its yoke, radio mast with team band, solar panel, camera
      if(done){ const L=[],Q=[],S=[], ry=RT; const sx=.35,sz=.35; bb(L,-.8,.8,ry,ry+.14,-.8,.8,shade([150,148,140],.1)); L.push([at(cy(.22,.3,.4,10),sx,ry+.3,sz),DKc]);
        // yoke, lamp and lens turn together on the pedestal: their own group pivoting at the pedestal axis
        { const Y=[],G=[]; [-.4,.4].forEach(o=>bb(Y,-.06,.06,ry+.45,ry+1.1,o-.05,o+.05,DKc)); Y.push([at(cy(.36,.36,.7,14),.05,ry+.9,0,0,0,PI/2-.25),[176,184,188]]); G.push([at(cy(.3,.3,.08,14),.42,ry+1.0,0,0,0,PI/2-.25),[255,236,190]]);
          const sl=group(sx,0,sz,up); sl.name='searchlight'; sl.add(mesh(Y)); sl.add(mesh(G,m.sign)); }
        const mx=-.62,mz=-.62,top=HY1+.2+MASTH; L.push([bg([mx,ry,mz],[mx,top,mz],.07,.05,6),[200,206,208]]); bb(L,mx-.25,mx+.25,ry,ry+.15,mz-.25,mz+.25,DKc); for(let k=0;k<4;k++) L.push([bg([mx-.5+k*.33,top-.8,mz],[mx-.5+k*.33,top-.8,mz+.01],.01,.01,4),DKc],[bg([mx-.5+k*.33,top-1.1,mz],[mx-.5+k*.33,top-.5,mz],.02,.02,4),DKc]); L.push([bg([mx-.6,top-.8,mz],[mx+.6,top-.8,mz],.03,.03,4),DKc]);
        L.push([bg([mx+.3,ry,mz-.1],[mx+.3,ry+2.0,mz-.1],.025,.015,4),[60,60,60]]); const tb=adda(cy(.12,.12,.45,8),m.team,mx,top-2.0,mz); Q.push([at(new THREE.SphereGeometry(.1,8,6),mx,top+.06,mz),[240,60,40]]);
        // solar panel on a bracket over the back slope, facing the sun
        { const tl=.5, cx=.75, cz=-1.75, cy0=ry+.55; for(let i=0;i<3;i++) for(let j=0;j<2;j++){ const d=(i-1)*.56; S.push([at(GEO(.52,.08,.58),cx+d*Math.cos(tl),cy0-d*Math.sin(tl),cz+(j-.5)*.62,0,0,-tl),shade([34,50,76],.6)]); } L.push([at(GEO(1.72,.06,1.26),cx,cy0-.06,cz,0,0,-tl),[176,182,186]]); [-.35,.35].forEach(o=>L.push([bg([cx-.3,HY1+.5,cz+o],[cx-.3,cy0+.12,cz+o],.05,.05,4),[150,156,160]],[bg([cx+.4,HY1+.4,cz+o],[cx+.4,cy0-.26,cz+o],.05,.05,4),[150,156,160]])); }
        L.push([at(GEO(.5,.2,.2),HX+.3,HY1-.45,-HX+.3),[226,228,226]]); put(L); put(Q,m.sign); put(S,m.pane);
        // wall lamp and AC unit on the far side, downpipe
        const A=[]; bb(A,-HX-.55,-HX,HY0+.6,HY0+1.3,-1.6,-.6,[196,200,198]); for(let k=0;k<4;k++) bb(A,-HX-.57,-HX-.55,HY0+.7+k*.14,HY0+.76+k*.14,-1.5,-.7,DKc); A.push([bg([-HX-.1,HY1-.1,HX-.4],[-HX-.1,HY0-.1,HX-.4],.07,.07,6),W]); put(A); }
    }
  }
  // ---------- ladder up the sunny side ----------
  if(done||b3||d1){ const L=[], a=[LAD[0],0,LAD[2]], b=[LAD[1]+.05,DY,LAD[2]], P=(t,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+o]; const lc=d1?[120,100,60]:[200,206,208];
    [-.35,.35].forEach(o=>L.push([bg(P(0,o),P(1,o),.05,.05,4),lc])); for(let t=.06;t<.99;t+=.065) L.push([bg(P(t,-.35),P(t,.35),.03,.03,4),lc]);
    if(!d1) [-.42,.42].forEach(o=>L.push([bg([a[0]+.05,1.0,a[2]+o],[b[0],DY+1.1,b[2]+o],.035,.035,4),YEL],[bg([b[0],DY+1.1,b[2]+o],[b[0]-.5,DY+1.1,b[2]+o],.035,.035,4),YEL],[bg([a[0]+.05,0,a[2]+o],[a[0]+.05,1.0,a[2]+o],.035,.035,4),YEL]));
    if(!d1) bb(L,LAD[0]-.4,LAD[0]+.35,0,.12,LAD[2]-.55,LAD[2]+.55,[150,146,138]); mesh(L); }
  // ---------- sandbag ring round the feet, gap at the ladder ----------
  { const rows=b1?0:b2?1:b3?2:d2?1:3; if(rows){ sandbags(0,SB,2*SB-.4,rows,0); sandbags(0,-SB,2*SB-.4,rows,0); sandbags(-SB,0,2*SB-1.4,rows,PI/2); if(!d1) sandbags(SB,-1.35,SB-.3,rows,PI/2); else sandbags(SB-.2,-1.6,2.0,2,PI/2+.2); } }
  // ---------- under the hut: generator, jerrycans, cable reel ----------
  if(done){ const L=[]; bb(L,-1.6,.2,0,.95,-1.4,-.4,[92,104,68]); for(let k=0;k<5;k++) bb(L,.2,.24,.15+k*.15,.22+k*.15,-1.3,-.5,[52,60,40]); bb(L,-1.55,.15,.95,1.0,-1.35,-.45,[70,80,54]); L.push([bg([-1.3,.95,-.6],[-1.3,1.5,-.6],.06,.06,6),[60,60,60]]);
    [[.7,-.4],[.7,-.95],[1.15,-.65]].forEach(([x,z])=>{ bb(L,x-.18,x+.18,0,.55,z-.24,z+.24,[96,108,64]); bb(L,x-.06,x+.06,.55,.65,z-.15,z+.15,[60,66,40]); });
    L.push([at(cy(.45,.45,.12,14),-1.0,.45,1.0,PI/2),[150,120,80]],[at(cy(.45,.45,.12,14),-1.0,.45,1.5,PI/2),[150,120,80]],[at(cy(.25,.25,.5,12),-1.0,.45,1.25,PI/2),[40,40,40]]);
    L.push([bg([-1.6,.9,-.5],[-1.9,DY-.3,-1.9],.03,.03,4),[30,30,30]]); mesh(L); tufts([[-2.6,2.4,.6],[2.4,-2.6,.6],[-2.2,-2.6,.5]]); }
  // ---------- construction extras ----------
  if(b1){ const L=[]; for(let k=0;k<6;k++) L.push([bg([-2.4,.12+(k>>1)*.12,-1.2+(k%2)*.16+k*.04],[1.6,.12+(k>>1)*.12,-1.0+(k%2)*.16+k*.04],.08,.08,6),shade(pick(GALV),.1)]); bb(L,-2.6,1.8,0,.08,-1.5,-.4,[150,120,80]);
    for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,.55+i*.36,.87+i*.36,.12+j*.28,.37+j*.28,.95,1.75,shade(pick(TILE),.25)); bb(L,.5,2.0,0,.12,.9,1.8,[150,120,80]);
    const lad=[[ -2.2,.1,2.4],[1.8,.1,2.4]]; [-.35,.35].forEach(o=>L.push([bg([-2.2,.12,2.4+o],[2.0,.12,2.4+o],.05,.05,4),[200,206,208]])); for(let x=-2;x<2;x+=.4) L.push([bg([x,.12,2.05],[x,.12,2.75],.03,.03,4),[200,206,208]]); mesh(L); siteboard(-2.0,.2,0); }
  if(b2){ siteboard(-SB-.3,-1.5,0); const L=[]; for(let k=0;k<3;k++) bb(L,1.2,2.1,0,.42+k*.0,-2.6+k*.5,-2.2+k*.5,shade([166,148,104],.25)); mesh(L); }
  if(b3){ siteboard(-SB-.3,-1.5,0); }
  // ---------- ruins ----------
  if(d1){ rubble(-LF+.4,LF-.4,-LF+.4,LF-.4,1.0,60,{ember:.1}); C.tilefall(-LF,LF,-LF,LF,34,TILE,.8); const L=[]; L.push([bg([2.0,.1,-2.4],[2.9,.4,-1.2],.25,.25,10),[176,184,188]]); // searchlight fallen off
    const tb=at(GEO(1.4,.22,.08),0,0,0); const tm=add(tb,m.team,-1.0,HY0+.55,HX+.2,up); mesh(L); }
  if(d2){ rubble(-LF,LF,-LF,LF,1.2,120,{ember:.04}); const L=[]; [[[-3,.3,-3],[1.4,.9,-2.0]],[[3,.3,3],[-.6,.5,2.4]],[[3,.3,-3],[2.0,1.3,.4]],[[-3,.3,3],[-2.6,1.5,.8]]].forEach(([a,b])=>L.push([bg(a,b,.15,.15,8),[70,66,62]])); for(let k=0;k<8;k++) L.push([bg([J(4.4),.2,J(4.4)],[J(4.4),.3+R()*.6,J(4.4)],.07,.07,4),[70,66,62]]); mesh(L); }
}
}
