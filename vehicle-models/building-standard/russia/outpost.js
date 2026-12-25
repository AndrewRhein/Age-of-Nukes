// Russian watch post (ru-outpost), 1 × 1 tile: the same plan as `outpost`. Kept: the raised hut with windows on all four sides on four splayed legs, the
// ladder on the sunny side, the roof searchlight (`searchlight`, same place and swing), the radio mast on the back corner, the ring of cover round the feet, the generator.
// Russian: a log-and-earth strongpoint. Squared timber hut with dovetailed corners and carved white window frames, a green seamed hip roof with a stove
// pipe, heavy timber legs, a breastwork of squared logs filled with earth and turf instead of sandbags, a mast in red and white bands.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const LF=3.0, LT=2.25, DY=5.4;                 // legs: half spread at the foot and under the deck, deck height
const DK0=2.75;                                // deck half size
const HX=1.95, HY0=DY+.15, HY1=DY+3.0;         // hut half size, floor and eaves
const RO=2.55;                                 // roof half size (overhang)
const LAD=[3.45,DK0,1.55];                     // ladder: foot x, top x, z
const SB=3.6;                                  // sandbag ring half size
const MASTH=4.2;                               // radio mast above the roof
const RISE=1.55;                               // hip roof rise; the slope passes under the searchlight and the mast at the height of the old deck
const DG=[[64,94,72],[56,85,65],[73,105,82],[50,76,58],[68,99,77]];
const kit=H=>H.ruKit||(H.ruKit=RU(H));
const RF={x0:-HX,x1:HX,z0:-HX,z1:HX,over:RO-HX,y:HY1+.05,h:RISE,kind:'hip',tw:.5,th:1.1,s:.6,cols:DG,band:0,snow:0};
const BW=[3.0,3.95,1.35];                       // breastwork: inner and outer face, height

registerBuilding({ id:'ru-outpost', name:'Russian watch post', role:'Early warning post · 1 × 1 tile', dist:44, ty:5.6, seed:617,
// the roof searchlight sweeps the approach: 50 degrees either way about its rest bearing and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('searchlight'); if(g) g.rotation.y+=.9*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const {THREE,m,add,bx,bb,bg,at,cy,GEO,face,skin,trim,glaze,shade,pick,PI,R,J,CLAD,CONC,STEEL,YEL,GLASS,WARM,tufts,sandbags,siteboard,broken,rubble,scorch,BURNT,PRIMER,group,hazard,pipe,lattice,frustum}=H;
  const W=[214,220,222], DKc=[52,60,66], LTc=[255,226,160], GALV=[[150,158,164],[140,148,154],[160,166,170]];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  const C=kit(H), WH=[236,233,224], SQ=[[176,130,80],[163,118,71],[188,142,90],[152,108,64]], CH=[[52,44,38],[66,54,45],[42,37,33],[84,64,48]], LEGC=ruin?CH:C.LOG, TURF=m._berm||(m._berm=m.W(0xffffff,{t:'grass',occ:.3,amb:.5,gain:1.02}));
  if(ruin) scorch(-LF-.6,LF+.6,-LF-.6,LF+.6);
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]];

  // ---------- footings and legs with cross bracing ----------
  { const L=[]; corners.forEach(([a,b])=>{ bb(L,a*LF-.42,a*LF+.42,0,.35,b*LF-.42,b*LF+.42,shade(C.GRANITE[0],.1)); });
    const legTop=b1?1.3:DY, leg=(a,b,t)=>[a*(LF+(LT-LF)*t),DY*t,b*(LF+(LT-LF)*t)];
    if(!d2) corners.forEach(([a,b],k)=>{ let tt=legTop/DY; if(d1&&k===2) tt=.55; L.push([bg(leg(a,b,0),leg(a,b,tt),.23,.21,9),shade(pick(LEGC),.15)]); [.42,.93].forEach(t=>t<tt&&L.push([bg(leg(a,b,t),leg(a,b,t+.035),.26,.26,9),[60,64,66]])); });
    if(d1){ // the far leg buckled: hut and deck lean towards it
      L.push([bg([-LF*.86,DY*.55,-LF*.86],[-LT-.3,DY*.78,-LT-.1],.21,.2,8),CH[1]]); }
    if(!b1&&!d2){ const lv=[[.35,2.75],[2.75,DY-.25]]; for(let s=0;s<4;s++){ const [a1,b1_]=corners[s],[a2,b2_]=corners[(s+1)%4]; lv.forEach(([y0,y1],q)=>{ if(d1&&(s===1||s===2)&&q===1) return; const t0=y0/DY,t1=y1/DY; L.push([bg(leg(a1,b1_,t0),leg(a2,b2_,t1),.1,.1,6),shade(pick(LEGC),.15)],[bg(leg(a2,b2_,t0),leg(a1,b1_,t1),.1,.1,6),shade(pick(LEGC),.15)],[bg(leg(a1,b1_,t1),leg(a2,b2_,t1),.13,.13,7),shade(pick(LEGC),.15)]); }); } }
    mesh(L); }

  // everything above the deck sits in a group, so the ruin can lean it as one
  const up=group(0,0,0); if(d1){ up.rotation.set(-.11,0,.12); up.position.set(.15,-.5,.1); }
  // kit parts draw into the scene root; this moves what fn draws into the group that leans
  const inUp=fn=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>up.add(o)); };
  const put=(L,mt)=>{ const g=mesh(L,mt); if(g) up.add(g); return g; }, adda=(g,mt,x,y,z)=>add(g,mt,x,y,z,up);

  // ---------- deck: steel frame, grating, toe boards, rails ----------
  if(!b1&&!d2){ const L=[],G=[]; [[-DK0,DK0]].forEach(()=>{}); bb(L,-DK0,DK0,DY-.35,DY-.05,-DK0,-DK0+.24,shade(pick(ruin?CH:C.LOG),.1)); bb(L,-DK0,DK0,DY-.35,DY-.05,DK0-.24,DK0,shade(pick(ruin?CH:C.LOG),.1)); bb(L,-DK0,-DK0+.2,DY-.35,DY-.05,-DK0,DK0,shade(pick(ruin?CH:C.LOG),.1)); bb(L,DK0-.2,DK0,DY-.35,DY-.05,-DK0,DK0,shade(pick(ruin?CH:C.LOG),.1));
    for(let i=0;i<14;i++) for(let j=0;j<2;j++){ if(b2&&(i+j)%3===0) continue; const e=(2*DK0-.2)/14,z=-DK0+.1+i*e,x0=j?-.4+(i%2)*.8:-DK0+.1,x1=j?DK0-.1:-.4+(i%2)*.8,hx=z>LAD[2]-.75&&z<LAD[2]+.4?DK0-1.0:9; if(Math.min(x1,hx)-x0>.1) bb(G,x0+.02,Math.min(x1,hx)-.02,DY-.06,DY+.05,z+.02,z+e-.02,shade(pick(ruin?CH:SQ),.16)); }
    const RL=ruin?CH[3]:SQ[1]; if(!b2){ const rails=[[[-DK0,-DK0],[DK0,-DK0]],[[DK0,-DK0],[DK0,LAD[2]-.55]],[[DK0,DK0],[-DK0,DK0]],[[-DK0,DK0],[-DK0,-DK0]],[[DK0,LAD[2]+.55],[DK0,DK0]]];
      rails.forEach(([a,b],k)=>{ if(b3&&k===2) return; const len=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(len/1.2)); for(let q=0;q<=n;q++){ const x=a[0]+(b[0]-a[0])*q/n,z=a[1]+(b[1]-a[1])*q/n; L.push([bg([x,DY,z],[x,DY+1.1,z],.065,.065,6),RL]); } [.55,1.1].forEach((h,w)=>L.push([bg([a[0],DY+h+(d1&&k===0?-.4:0),a[1]],[b[0],DY+h,b[1]],.055,.055,6),w&&!ruin?WH:RL])); }); }
    put(L); put(G); }

  // ---------- hut ----------
  if(b2){ const L=[]; corners.forEach(([a,b])=>L.push([bg([a*HX,HY0,b*HX],[a*HX,HY1,b*HX],.13,.13,4),shade(pick(C.WOOD),.18)])); [HY0+.1,HY1].forEach(y=>{ for(let s=0;s<4;s++){ const [a1,b1_]=corners[s],[a2,b2_]=corners[(s+1)%4]; L.push([bg([a1*HX,y,b1_*HX],[a2*HX,y,b2_*HX],.11,.11,4),shade(pick(C.WOOD),.18)]); } }); put(L); C.roofframe({...RF,step:1.0});
    const P=[]; for(let k=0;k<5;k++) bb(P,-1.4,.2,DY+.05+k*.1,DY+.13+k*.1,-1.6,-.6,shade(pick(SQ),.15)); put(P); }
  if(done||b3||d1||d2){
    const y0=d2?0:HY0, y1=d2?1.7:HY1, ox=d2?.3:0, oz=d2?-.2:0;
    if(d2){ const g=group(ox,.1,oz); g.rotation.set(.16,.3,-.12); const L=[]; bb(L,-HX,HX,0,1.0,-HX,HX,shade(pick(BURNT),.2)); for(let i=0;i<4;i++){ const t=i*PI/2; for(let k=0;k<4;k++) L.push([at(GEO(.9,.7+R()*.35,.12),Math.sin(t)*(HX+.06)+Math.cos(t)*(-1.45+k*.97),.5,Math.cos(t)*(HX+.06)-Math.sin(t)*(-1.45+k*.97),0,t,0),shade(pick(CH),.2)]); } L.push([at(GEO(2.4,.22,2.6),-.6,1.15,.5,.1,.2,-.18),shade([44,62,52],.2)],[at(GEO(2.0,.22,2.2),1.3,.75,-.6,-.15,-.3,.3),shade([52,70,60],.2)]); g.add(mesh(L)); }
    else {
      if(!d1) adda(new THREE.BoxGeometry(2*HX,HY1-HY0,2*HX),m.black,0,(HY0+HY1)/2,0); else { adda(new THREE.BoxGeometry(2*HX,.3,2*HX),m.rub,0,HY0+.15,0); const In=[],th=[HY1-1.2,HY1-.4,HY1-1.6,HY1-.9]; [[HX-.08,0,0],[0,HX-.08,1],[-HX+.08,0,0],[0,-HX+.08,1]].forEach(([x,z,r],i)=>In.push([at(GEO(r?2*HX:.14,th[i]-HY0,r?.14:2*HX),x,(HY0+th[i])/2,z),shade(pick(BURNT),.2)])); for(let k=0;k<20;k++) In.push([at(GEO(.3+R()*.6,.1,.3+R()*.5),J(3),HY0+.35,J(3),J(.5),R()*3,J(.5)),shade(pick(BURNT),.3)]); put(In); }
      // walls: lapped sheets, window bands on every side, a door to the ladder
      const X=face('x',HX), Z=face('z',HX), bk=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}), Xb=bk(face('x',-HX)), Zb=bk(face('z',-HX));
      const WY=[HY0+1.15,HY0+2.3], DR=[-1.35,-.35];
      // squared logs with dark caulked joints; ends step in and out at the corners
      const sheets=(F,s0,s1,holes,top,odd)=>{ const L=[],Dk=[],e=.36,n=Math.round((HY1-HY0)/e); for(let j=0;j<n;j++){ const c=HY0+j*e; if(c>=top-.1) break; const d=Math.min(top,c+e), out=(j+(odd?1:0))%2?.2:.02; let P=[[s0-out,s1+out,c,d]]; for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,Y0,Y1])=>p>=B||q<=A||u>=Y1-.02||v<=Y0+.02?[[A,B,Y0,Y1]]:[[A,Math.max(A,p),Y0,Y1],[Math.min(B,q),B,Y0,Y1],[Math.max(A,p),Math.min(B,q),Y0,Math.max(Y0,u)],[Math.max(A,p),Math.min(B,q),Math.min(Y1,v),Y1]]).filter(([A,B,Y0,Y1])=>B-A>.08&&Y1-Y0>.08); const t=shade(pick(ruin?CH:SQ),.16),o=.17+R()*.03; P.forEach(([A,B,Y0,Y1])=>F.bb(L,A+.01,B-.01,Y0+.025,Y1-.025,-.02,o,t)); } put(L); };
      const wallTop=i=>d1?[HY1-1.2,HY1-.4,HY1-1.6,HY1-.9][i]:HY1;
      const sides=b3?[1,2,3]:[0,1,2,3];
      if(sides.includes(0)) sheets(X,-HX,HX,[[DR[0],DR[1],HY0,HY0+2.25],[.1,1.7,WY[0],WY[1]]],wallTop(0),0);
      if(sides.includes(1)) sheets(Z,-HX,HX,[[-1.6,1.6,WY[0],WY[1]]],wallTop(1),1); sheets(Xb,-HX,HX,[[-1.4,1.4,WY[0],WY[1]]],wallTop(2),0); sheets(Zb,-HX,HX,[[-1.4,1.4,WY[0],WY[1]]],wallTop(3),1);
      if(b3){ const L=[]; [[HX,-HX],[HX,HX]].forEach(([x,z])=>L.push([bg([x,HY0,z],[x,HY1,z],.13,.13,4),shade(pick(C.WOOD),.18)])); put(L); }
      // glazing
      if(!ruin){ const Gl=[]; const gl=(F,s0,s1,n)=>{ const w=(s1-s0)/n; for(let i=0;i<n;i++) for(let j=0;j<2;j++) F.bb(Gl,s0+i*w+.06,s0+(i+1)*w-.06,WY[0]+j*(WY[1]-WY[0])/2+.06,WY[0]+(j+1)*(WY[1]-WY[0])/2-.06,.04,.12,shade(pick(R()<.12?WARM:GLASS),.35)); };
        if(sides.includes(0)) gl(X,.1,1.7,2); gl(Z,-1.6,1.6,4); gl(Xb,-1.4,1.4,3); gl(Zb,-1.4,1.4,3); put(Gl,m.pane);
        // carved white frames: stiles, sill board, peaked head with a boss, mullions
        const Fr=[]; [[X,.1,1.7,2],[Z,-1.6,1.6,4],[Xb,-1.4,1.4,3],[Zb,-1.4,1.4,3]].forEach(([F,a,b,n])=>{ if(F===X&&!sides.includes(0)) return; F.bb(Fr,a-.16,b+.16,WY[0]-.16,WY[0],0,.36,WH); F.bb(Fr,a-.1,b+.1,WY[0]-.28,WY[0]-.16,0,.27,WH); F.bb(Fr,a-.18,b+.18,WY[1],WY[1]+.16,0,.36,WH); for(let k=0;k<n;k++){ const w=(b-a)/n,c=a+(k+.5)*w; F.bb(Fr,c-w*.3,c+w*.3,WY[1]+.16,WY[1]+.25,0,.3,WH); F.bb(Fr,c-w*.13,c+w*.13,WY[1]+.25,WY[1]+.34,0,.3,WH); if(k) F.bb(Fr,a+k*w-.05,a+k*w+.05,WY[0],WY[1],.05,.25,WH); } [a-.12,b].forEach(q=>F.bb(Fr,q,q+.12,WY[0],WY[1],0,.3,WH)); }); put(Fr); }
      if(d1){ const Gl=[]; [[Z,-1.6,1.6],[X,.1,1.7]].forEach(([F,a,b])=>F.bb(Gl,a,b,WY[0],WY[0]+.25,.02,.06,[30,30,30])); put(Gl); }
      // door: steel leaf with a small window, lamp over it
      if(done){ const Dd=[],Q=[]; X.bb(Dd,DR[0]-.12,DR[1]+.12,HY0,HY0+2.36,0,.22,WH); X.bb(Dd,DR[0],DR[1],HY0+.02,HY0+2.22,.08,.26,[78,116,98]); X.bb(Dd,DR[0]+.25,DR[1]-.25,HY0+1.4,HY0+1.9,.26,.3,[96,140,150]); X.bb(Dd,DR[1]-.25,DR[1]-.15,HY0+1.0,HY0+1.2,.26,.34,DKc); X.bb(Dd,DR[0]-.15,DR[1]+.15,HY0+2.45,HY0+2.6,0,.45,DKc); X.bb(Q,DR[0]+.1,DR[1]-.1,HY0+2.37,HY0+2.45,.08,.4,LTc); put(Dd); put(Q,m.sign); }
      // green seamed hip roof, team band and carved teeth along the eave
      if(!d1){ if(b3) C.roofframe({...RF,step:1.0,part:(id,u,v)=>id==='x-'||id==='z-'||(id==='z+'&&u<.55)}); else { C.seamroof({...RF,band:1}); const T=[]; [[face('x',RO-.12)],[face('z',RO-.12)]].forEach(([F])=>{ C.lace(F,-RO+.1,RO-.1,HY1-.2,{h:.26,d:.08,step:.34}); }); } }
      // roof kit: searchlight on its yoke, radio mast with team band, solar panel, camera
      if(done){ const L=[],Q=[],S=[], ry=HY1+.44; const sx=1.7,sz=1.7; L.push([at(cy(.22,.3,.6,10),sx,ry+.1,sz),DKc]);
        // yoke, lamp and lens turn together on the pedestal: their own group pivoting at the pedestal axis
        { const Y=[],G=[]; [-.4,.4].forEach(o=>bb(Y,-.06,.06,ry+.4,ry+1.1,o-.05,o+.05,DKc)); Y.push([at(cy(.36,.36,.7,14),.05,ry+.9,0,0,0,PI/2-.25),[176,184,188]]); G.push([at(cy(.3,.3,.08,14),.42,ry+1.0,0,0,0,PI/2-.25),[255,236,190]]);
          const sl=group(sx,0,sz,up); sl.name='searchlight'; sl.add(mesh(Y)); sl.add(mesh(G,m.sign)); }
        const mx=-1.8,mz=-1.8,top=ry+MASTH; for(let k=0;k<8;k++) L.push([bg([mx,ry+(top-ry)*k/8,mz],[mx,ry+(top-ry)*(k+1)/8,mz],.105-.004*k,.1-.004*k,7),k%2?[232,230,224]:[196,46,36]]); bb(L,mx-.22,mx+.22,ry-.15,ry+.2,mz-.22,mz+.22,DKc); [[-1.0,-2.3],[-2.3,-1.0]].forEach(([x,z])=>L.push([bg([mx,top-.5,mz],[x,ry-.05,z],.018,.018,3),[90,94,96]])); for(let k=0;k<4;k++) L.push([bg([mx-.5+k*.33,top-.8,mz],[mx-.5+k*.33,top-.8,mz+.01],.01,.01,4),DKc],[bg([mx-.5+k*.33,top-1.1,mz],[mx-.5+k*.33,top-.5,mz],.02,.02,4),DKc]); L.push([bg([mx-.6,top-.8,mz],[mx+.6,top-.8,mz],.03,.03,4),DKc]);
        adda(cy(.15,.15,.45,8),m.team,mx,top-1.6,mz); Q.push([at(new THREE.SphereGeometry(.1,8,6),mx,top+.06,mz),[240,60,40]]);
        // stove pipe with a tin cowl through the shaded slope
        L.push([bg([-.9,ry-.1,1.15],[-.9,ry+2.1,1.15],.15,.15,9),[112,118,120]],[bg([-.9,ry+.75,1.15],[-.9,ry+.95,1.15],.24,.2,9),[80,86,88]],[at(new THREE.ConeGeometry(.34,.28,9),-.9,ry+2.36,1.15),[92,98,100]]); [0,2.1,4.2].forEach(a=>L.push([bg([-.9+Math.cos(a)*.13,ry+2.05,1.15+Math.sin(a)*.13],[-.9+Math.cos(a)*.2,ry+2.26,1.15+Math.sin(a)*.2],.025,.025,4),DKc]));
        L.push([at(GEO(.4,.22,.22),RO-.1,HY1-.1,-RO+.15),[226,228,226]]); put(L); put(Q,m.sign); put(S,m.pane);
        // wall lamp and AC unit on the far side, downpipe
const A=[]; A.push([bg([-RO+.2,HY1,RO-.2],[-RO+.2,HY0-.1,RO-.2],.07,.07,6),[186,192,194]]); put(A); }
    }
  }
  // ---------- ladder up the sunny side ----------
  if(done||b3||d1){ const L=[], a=[LAD[0],0,LAD[2]], b=[LAD[1]+.05,DY,LAD[2]], P=(t,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+o]; const lc=d1?CH[3]:SQ[0];
    [-.35,.35].forEach(o=>L.push([bg(P(0,o),P(1,o),.085,.085,6),lc])); for(let t=.06;t<.99;t+=.065) L.push([bg(P(t,-.35),P(t,.35),.05,.05,5),lc]);
    if(!d1) [-.42,.42].forEach(o=>L.push([bg([a[0]+.05,1.0,a[2]+o],[b[0],DY+1.1,b[2]+o],.045,.045,5),WH],[bg([b[0],DY+1.1,b[2]+o],[b[0]-.5,DY+1.1,b[2]+o],.045,.045,5),WH],[bg([a[0]+.05,0,a[2]+o],[a[0]+.05,1.0,a[2]+o],.045,.045,5),WH]));
    if(!d1) bb(L,LAD[0]-.4,LAD[0]+.35,0,.12,LAD[2]-.55,LAD[2]+.55,[150,146,138]); mesh(L); }
  // ---------- sandbag ring round the feet, gap at the ladder ----------
  { const rows=b1?0:b2?1:b3?2:d2?1:3; if(rows){ const [b0,b1x,bh]=BW, h=bh*rows/3, L=[], G=[], rh=bh/4, OL=b2||b3?SQ:[[138,112,84],[122,98,73],[152,126,97],[110,88,66]], cq=()=>shade(pick(ruin?CH:OL),.3);
      const run=(ax,sg,s0,s1,hh,skipOut)=>{ const F=(a,b,y0,y1,d0,d1,q,A=L)=>{ const p=sg>0?d0:-d1,r=sg>0?d1:-d0; ax==='z'?bb(A,a,b,y0,y1,p,r,q):bb(A,p,r,y0,y1,a,b,q); }; const n=Math.max(1,Math.round(hh/rh)); if(hh>.3) F(s0+.1,s1-.1,0,hh-.06,b0+.1,b1x-.1,[42,34,28]);
        for(let j=0;j<n;j++){ const y0=j*rh,y1=(j+1)*rh; [[b1x-.24,b1x],[b0,b0+.24]].forEach(([p,q])=>{ const k=Math.max(1,Math.round((s1-s0)/2.6)); for(let c=0;c<k;c++) F(s0+(s1-s0)*c/k+.015,s0+(s1-s0)*(c+1)/k-.015,y0+.035,y1-.035,p+(p>b0?-.05+(j%2)*.05:0),q-(p>b0?.05-(j%2)*.05:0),cq()); }); }
        const pn=Math.max(2,Math.round((s1-s0)/1.7)); for(let c=0;c<=pn;c++){ const s=s0+.15+(s1-s0-.3)*c/pn; F(s-.1,s+.1,0,hh+.1,b1x,b1x+.1,cq()); }
        if(!b2&&!b3){ for(let u=0;u<Math.round((s1-s0)/.42);u++) for(let v=0;v<2;v++){ const s=s0+.24+u*.42+J(.1),d=b0+.3+v*.32+J(.1),x=ax==='z'?s:sg*d,z=ax==='z'?sg*d:s; G.push([at(GEO(.5,.22+R()*.14,.44),x,hh+.02+R()*.08,z,J(.3),R()*3,J(.3)),shade(pick(ruin?[[70,66,44],[60,52,42],[84,74,52]]:[[92,122,50],[80,110,44],[104,130,58],[112,104,62]]),.2)]); } } else for(let u=0;u<Math.round((s1-s0)/.45);u++) G.push([at(GEO(.5,.2,.55),ax==='z'?s0+.3+u*.45:sg*(b0+b1x)/2,hh-.02+R()*.06,ax==='z'?sg*(b0+b1x)/2:s0+.3+u*.45,J(.2),R()*3,J(.2)),shade([116,92,66],.2)]); };
      run('z',1,-b1x,b1x,h); run('z',-1,-b1x,b1x,h); run('x',-1,-b0,b0,h); if(d1) run('x',1,-b0,-.9,h*.6); else if(!d2) run('x',1,-b0,LAD[2]-1.05,h); else run('x',1,-b0,.4,h);
      mesh(L); mesh(G); } }
  // ---------- under the hut: generator, jerrycans, cable reel ----------
  if(done){ const L=[]; bb(L,-1.6,.2,0,.95,-1.4,-.4,[92,104,68]); for(let k=0;k<5;k++) bb(L,.2,.24,.15+k*.15,.22+k*.15,-1.3,-.5,[52,60,40]); bb(L,-1.55,.15,.95,1.0,-1.35,-.45,[70,80,54]); L.push([bg([-1.3,.95,-.6],[-1.3,1.5,-.6],.06,.06,6),[60,60,60]]);
    [[.7,-.4],[.7,-.95],[1.15,-.65]].forEach(([x,z])=>{ bb(L,x-.18,x+.18,0,.55,z-.24,z+.24,[96,108,64]); bb(L,x-.06,x+.06,.55,.65,z-.15,z+.15,[60,66,40]); });
    L.push([at(cy(.45,.45,.12,14),-1.0,.45,1.0,PI/2),[150,120,80]],[at(cy(.45,.45,.12,14),-1.0,.45,1.5,PI/2),[150,120,80]],[at(cy(.25,.25,.5,12),-1.0,.45,1.25,PI/2),[40,40,40]]);
    L.push([bg([-1.6,.9,-.5],[-1.9,DY-.3,-1.9],.03,.03,4),[30,30,30]]); mesh(L); tufts([[-3.6,1.2,.35],[-1.6,3.5,.35],[1.4,3.5,.35],[3.5,-2.2,.35]].map(q=>q)); H.root.children[H.root.children.length-1].position.y=BW[2]-.05; tufts([[-2.2,-2.2,.5]]); }
  // ---------- construction extras ----------
  if(b1){ const L=[]; for(let k=0;k<6;k++) L.push([bg([-2.4,.12+(k>>1)*.12,-1.2+(k%2)*.16+k*.04],[1.6,.12+(k>>1)*.12,-1.0+(k%2)*.16+k*.04],.08,.08,6),shade(pick(C.LOG),.1)]); bb(L,-2.6,1.8,0,.08,-1.5,-.4,[150,120,80]);
    for(let k=0;k<4;k++) bb(L,.6+(k%2)*.7,1.2+(k%2)*.7,0,.4+(k>>1)*.4,1.0,1.7,shade([166,148,104],.25)); bb(L,.5,2.0,0,.12,.9,1.8,[150,120,80]);
    const lad=[[ -2.2,.1,2.4],[1.8,.1,2.4]]; [-.35,.35].forEach(o=>L.push([bg([-2.2,.12,2.4+o],[2.0,.12,2.4+o],.08,.08,6),SQ[0]])); for(let x=-2;x<2;x+=.4) L.push([bg([x,.12,2.05],[x,.12,2.75],.05,.05,4),SQ[2]]); mesh(L); siteboard(-2.0,.2,0); }
  if(b2){ siteboard(-SB+.2,-1.5,BW[2]-.5); const L=[]; for(let k=0;k<3;k++) bb(L,1.2,2.1,0,.42+k*.0,-2.6+k*.5,-2.2+k*.5,shade([166,148,104],.25)); mesh(L); }
  if(b3){ siteboard(-SB+.2,-1.5,BW[2]-.5); }
  // ---------- ruins ----------
  if(d1){ rubble(-LF+.4,LF-.4,-LF+.4,LF-.4,1.0,60,{ember:.1}); const L=[]; L.push([bg([2.0,.1,-2.4],[2.9,.4,-1.2],.25,.25,10),[176,184,188]]); // searchlight fallen off
    const tb=at(GEO(1.4,.22,.08),0,0,0); add(tb,m.team,-1.0,HY1-.6,HX+.24,up); mesh(L); inUp(()=>C.brokenroof({...RF,y:HY1-.55,keep:.5,drop:.9})); C.sheetfall(-3,3,-3,3,6,DG); }
  if(d2){ C.sheetfall(-3.2,3.2,-3.2,3.2,12,DG,1.0); rubble(-LF,LF,-LF,LF,1.2,120,{ember:.04}); const L=[]; [[[-3,.3,-3],[1.4,.9,-2.0]],[[3,.3,3],[-.6,.5,2.4]],[[3,.3,-3],[2.0,1.3,.4]],[[-3,.3,3],[-2.6,1.5,.8]]].forEach(([a,b])=>L.push([bg(a,b,.22,.2,8),shade(pick(CH),.2)])); for(let k=0;k<8;k++) L.push([bg([J(4.4),.2,J(4.4)],[J(4.4),.3+R()*.6,J(4.4)],.13,.12,6),shade(pick(CH),.2)]); mesh(L); }
}
}
