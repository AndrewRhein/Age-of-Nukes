// French guard tower (fr-guard), 2 × 2 tiles: the same plan as `guard`. Kept: the battered blast skirt, the shaft with three levels of firing slits,
// the overhanging fighting top, the remote cannon turret on its open roof (`turret`, same place and swing), the door portal on the sunny side,
// the blast walls along the shaded flank, sandbags, ladder, searchlight, the same height and lot.
// French: a round tower in pale limestone on a rusticated talus with a rounded cordon, stone consoles carrying a smooth fighting top of cream
// concrete panels with zinc coping, one stair turret under a steep slate cone with a zinc finial, a slate gable over the door.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const K0=5.45, K1=4.55, KH=3.0;                       // talus: radius at foot and head, height
const S=3.85, SY1=12.5;                               // shaft: radius, top (consoles start here)
const F=5.05, FY0=14.3, FY1=18.4, PH=.85;             // fighting top: radius, floor of the walls, roof deck, parapet height
const TX=.5, TR=1.85;                                 // turret ring centre (x) and radius
const DP=[4.15,5.75,-1.45,1.45,3.5];                  // door portal: x0, x1, z0, z1, height
const TW=[6.2,-5.0,3.6];                              // blast walls: z line, first x, height
const PI2=Math.PI*2, Q4=Math.PI/4;
const LADT=Math.PI*.75;                               // caged ladder, shaded side
const FSY=16.1;                                       // slit band in the fighting top
// firing slits in the shaft: [angle (0 = +X, PI/2 = +Z), height]
const SLITS=[]; [[5.4,.34],[8.3,.2],[11.0,.34]].forEach(([y,o])=>[0,1,2,3].forEach(k=>[-1,1].forEach(e=>SLITS.push([k*Math.PI/2+e*o,y]))));
const CONES=[[-Q4*3,3.55,1.6,FY1-.2,20.7,3.7]];          // stair turret: angle, distance, radius, foot, eave, cone height
const RD={x0:4.2,x1:5.7,z0:-1.45,z1:1.45,over:.28,y:3.45,h:1.35,kind:'gable',ax:'x',gable:'render',mat:'slate',fine:.5,s:.5,band:0,snow:0};
const kit=H=>H.frKit||(H.frKit=FR(H));
// the overhanging top would black the shaft out in the kit's contact shade, so its stones take a softer one
const SHM=H=>H.m._gshaft||(H.m._gshaft=H.m.W(0xffffff,{vc:1,gain:1.18,amt:.45,occ:.3}));
const pol=(t,r,y)=>[Math.cos(t)*r,y,Math.sin(t)*r];

registerBuilding({ id:'fr-guard', name:'French guard tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon turret scans: about 25 degrees either way over the sunny side and back (kept inside the fighting top's outline)
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

// courses of stone round (cx,cz): radius r0 at y0 to r1 at y1. n stones a ring, e course height, top(t) = ragged or cut top, skip(t,y)
function ring(H,L,r0,r1,y0,y1,{cx=0,cz=0,n=18,e=.7,cols,d=.24,gap=.05,top=null,skip=null,v=.17}={}){ const {at,GEO,shade,pick,R,PI}=H, rows=Math.max(1,Math.round((y1-y0)/e)), h=(y1-y0)/rows, lean=Math.atan2(r0-r1,y1-y0);
  for(let j=0;j<rows;j++){ const a=y0+j*h,r=r0+(r1-r0)*(j+.5)/rows; for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*PI2,b=top?Math.min(a+h,top(t)):a+h; if(b-a<.15||(skip&&skip(t,a+h/2))) continue; const rr=r-d/2+.12+R()*.05; L.push([at(GEO(d,b-a-gap,2*r*Math.tan(PI/n)-gap),cx+Math.cos(t)*rr,(a+b)/2,cz+Math.sin(t)*rr,0,-t,lean),shade(pick(cols),v)]); } } }
// smooth cream band round (cx,cz)
function band(H,L,r,y,h,d,q,{cx=0,cz=0,n=24,skip=null}={}){ const {at,GEO,shade,PI}=H; for(let i=0;i<n;i++){ const t=(i+.5)/n*PI2; if(skip&&skip(t)) continue; L.push([at(GEO(d,h,2*(r+d/2)*Math.tan(PI/n)+.01),cx+Math.cos(t)*r,y,cz+Math.sin(t)*r,0,-t,0),shade(q,.06)]); } }
// the French remote turret: flat angular armour in lapped plates
function gunhouse(H,g,ruin){ const {add,mesh,at,GEO,shade,pick,m,frustum}=H, C=kit(H), G=ruin?[[62,60,54],[52,50,46]]:[[104,116,88],[96,108,81],[112,124,95]], B=[118,94,70];
  frustum([[1.75,-.75],[1.75,.75],[.9,1.45],[-1.75,1.35],[-1.75,-1.35],[.9,-1.45]],[[1.2,-.6],[1.2,.6],[.6,1.1],[-1.55,1.1],[-1.55,-1.1],[.6,-1.1]],.42,1.62,m.dark,g);
  const L=[], sl=(x0,x1,z,s)=>L.push([at(GEO(x1-x0-.05,1.18,.1),(x0+x1)/2,1.02,s*z,-s*.2,0,0),shade(pick(G),.1)]); [-1,1].forEach(s=>{ [[-1.7,-.9],[-.9,0],[0,.75]].forEach(([a,b],i)=>L.push([at(GEO(b-a-.05,1.16,.12),(a+b)/2,1.02,s*(1.3+i*.03),-s*.2,0,0),shade(!ruin&&i===1?B:pick(G),.1)])); L.push([at(GEO(1.1,1.12,.12),1.22,1.0,s*1.0,0,s*.7,0),shade(pick(G),.1)]); });
  for(let k=0;k<3;k++) for(const s of [-1,1]) L.push([at(GEO(.66,.08,1.0),-1.2+k*.7,1.66,s*.52),shade(!ruin&&(k+s)%3===0?B:pick(G),.1)]); L.push([at(GEO(.1,1.0,2.3),-1.72,1.0,0),shade(pick(G),.1)]); g.add(mesh(L)); }

function draw(H,st){
  const {THREE,m,add,mesh,bb,bx,bg,at,cy,GEO,face,shade,pick,PI,R,J,tufts,sandbags,siteboard,scaffold,rubble,scorch,group}=H;
  const DK=[52,60,66], LT=[255,226,160];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2, C=kit(H), burn=C.burn;
  const SC=ruin?burn(C.LIME).concat(C.LIME.map(q=>q.map(v=>v*.74))):C.LIME, TC=ruin?burn(C.CONCRETE).concat(C.CONCRETE.map(q=>q.map(v=>v*.74))):[[222,216,200],[214,208,192],[229,224,209]], CR=ruin?[116,108,94]:C.CREAM[2], w=()=>shade(pick(C.WOOD),.2);
  if(ruin) scorch(-K0-.3,K0+1.8,-K0-.3,TW[0]+.6);

  // ---------- talus: deep rusticated courses, a rounded cordon on top ----------
  { const top=b1?1.2:d2?1.1:KH, L=[]; add(cy(K0+(K1-K0)*top/KH-.1,K0-.1,top,24),b1?m.slab:ruin?m.rub:m.black,0,top/2,0);
    ring(H,L,K0,K1,0,b1?1.2:KH,{n:20,e:.75,cols:SC,d:.4,gap:.11,top:d2?t=>1.6+Math.sin(t*3)*.7:null}); if(!b1&&!d2) [[.12,.2],[.28,.34],[.12,.48]].forEach(([d,y])=>band(H,L,K1-.05,KH-.3+y,.15,.3+d*2,CR,{n:28})); mesh(L); }
  // ---------- shaft: limestone courses, two string courses, slits in cream frames ----------
  if(!b1){ const L=[],Bk=[],y1=d2?3.9:SY1, tp=b2?null:d1?(t=>Math.cos(t+.2)>.35?SY1-2.6+Math.abs(Math.sin(t*2.5))*1.6:SY1):d2?(t=>Math.max(1.4,2.6-Math.cos(t-3.6)*-1.3+Math.sin(t*5)*.3)):null, cr=d2?1.6:d1?SY1-2.8:SY1;
    add(cy(S-.08,S-.08,cr-(d2?.6:KH)+.05,24),ruin?m.rub:m.black,0,(cr+(d2?.6:KH))/2,0); if(d1) add(cy(S*.55,S*.55,2.6,12),m.rub,-1.2,SY1-1.4,.2);
    ring(H,L,S,S,d2?1:KH,y1,{n:16,e:.72,cols:SC,top:tp}); if(!d2){ band(H,L,S+.1,7.0,.36,.36,CR); if(!d1) band(H,L,S+.1,9.75,.36,.36,CR);
      SLITS.forEach(([t,y])=>{ if(d1&&y>9.5&&Math.cos(t)>.3) return; const P=(o,yy,d)=>[Math.cos(t)*(S+d)-Math.sin(t)*o,yy,Math.sin(t)*(S+d)+Math.cos(t)*o], B=(o,yy,d,wd,h,dp,q,T=L)=>T.push([at(GEO(dp,h,wd),...P(o,yy,d),0,-t,0),q]), q=()=>shade(CR,.07); B(0,y+.4,.12,1.55,.34,.42,q()); B(0,y-.36,.12,1.55,.26,.42,q()); [-.68,.68].forEach(o=>B(o,y,.12,.26,.6,.36,q())); B(0,y,.1,1.15,.46,.1,[14,14,16],Bk); if(!ruin) B(0,y+.66,.2,1.75,.14,.6,shade(C.ZQ,.06)); }); }
    mesh(L,SHM(H)); if(Bk.length) mesh(Bk,m.black); }
  // ---------- fighting top: stepped consoles, stone walls with a slit band, cream parapet ----------
  const FQ=t=>Math.cos(t)>.25, open=b3?(t=>FQ(t)):null;                 // the sunny quarter stays open in build3
  if(built(st)){
    const L=[], n=22; if(b2){ [SY1,FY0-.15].forEach((y,k)=>{ for(let i=0;i<16;i++) C.beam(L,pol(i/16*PI2,k?F:S+.1,y),pol((i+1)/16*PI2,k?F:S+.1,y),.22,.22,w()); }); for(let i=0;i<16;i++) C.beam(L,pol(i/16*PI2,S,SY1),pol(i/16*PI2,F,FY0-.15),.18,.18,w());
        add(cy(S,S,.2,20),m.deck,0,FY0-.1,0); for(let i=0;i<8;i++){ const t=i/8*PI2; C.beam(L,pol(t,F-.2,FY0-.1),pol(t,F-.2,FY1),.26,.26,w()); [16.4,FY1].forEach(y=>C.beam(L,pol(t,F-.2,y),pol(t+PI2/8,F-.2,y),.22,.22,w())); C.beam(L,pol(t,F-.2,FY1),pol(t,.4,FY1),.2,.2,w()); C.beam(L,pol(t,F-.2,FY0),pol(t+PI2/8,F-.2,16.3),.13,.13,w()); } mesh(L); }
    else { const gone=d1?(t=>Math.cos(t+.2)>.55):null;
      add(cy(F-.55,S-.1,FY0-SY1,24),ruin?m.rub:m.black,0,(SY1+FY0)/2,0); add(cy(F-.12,F-.12,(d1?15.6:FY1)-FY0,24),ruin?m.rub:m.black,0,((d1?15.6:FY1)+FY0)/2,0);
      for(let i=0;i<n;i++){ const t=i/n*PI2; if(gone&&gone(t)) continue; [[.38,0,.62],[.74,.58,.6],[1.1,1.14,.66]].forEach(([d,y,h],k)=>L.push([at(GEO(d+.2,h-.03,.5),Math.cos(t)*(S+d/2-.1),SY1+y+h/2,Math.sin(t)*(S+d/2-.1),0,-t,0),shade(k===1?pick(SC):CR,.08)])); }
      band(H,L,F-.05,FY0-.12,.3,.5,CR,{skip:gone}); const hh=t=>14.8+2.4*Math.max(0,.6-Math.cos(t+.2))+Math.abs(Math.sin(t*4))*.7;
      ring(H,L,F,F,FY0,FY1-.55,{n:15,e:1.18,gap:.06,v:.12,cols:TC,top:d1?hh:null,skip:open?(t,y)=>open(t):null});
      if(!d1){ band(H,L,F+.06,FY1-.42,.26,.44,CR,{n:28,skip:open}); band(H,L,F+.02,FY1+.42,.56,.34,TC[2],{n:15}); band(H,L,F+.04,FY1+PH-.02,.18,.58,C.ZQ,{n:28});
        const Bk=[]; for(let i=0;i<12;i++){ const t=(i+.5)/12*PI2; if(open&&open(t)) continue; const P=(o,y,d)=>[Math.cos(t)*(F+d)-Math.sin(t)*o,y,Math.sin(t)*(F+d)+Math.cos(t)*o], B=(o,y,d,wd,h,dp,q,T=L)=>T.push([at(GEO(dp,h,wd),...P(o,y,d),0,-t,0),q]); B(0,FSY+.5,.12,1.7,.3,.4,shade(CR,.07)); B(0,FSY-.48,.12,1.7,.24,.42,shade(CR,.07)); [-.74,.74].forEach(o=>B(o,FSY,.12,.24,.8,.34,shade(CR,.07))); B(0,FSY,.12,1.25,.66,.1,[14,14,16],Bk); } mesh(Bk,m.black);
        if(b3){ for(let i=-2;i<=2;i++){ const t=i*.52; C.beam(L,pol(t,F-.15,FY0),pol(t,F-.15,FY1-.2),.24,.24,w()); } [15.6,16.9].forEach(y=>{ for(let i=-2;i<2;i++) C.beam(L,pol(i*.52,F-.15,y),pol((i+1)*.52,F-.15,y),.2,.2,w()); }); }
        const D=[]; for(let i=-4;i<4;i++) for(let j=-4;j<4;j++){ const x=i*1.22,z=j*1.22; if(Math.hypot(x+.61,z+.61)>F-.6) continue; bb(D,x+.03,x+1.19,FY1-.06,FY1+.08,z+.03,z+1.19,shade([126,128,126],.12)); } add(cy(F-.2,F-.2,.1,24),m.dark,0,FY1-.02,0); mesh(D); }
      mesh(L,SHM(H));
      if(d1){ const In=[]; for(let i=0;i<20;i++){ const t=(i+.5)/20*PI2,h=hh(t)-FY0-.35; In.push([at(GEO(.4,h,1.6),Math.cos(t)*(F-.35),FY0+h/2,Math.sin(t)*(F-.35),0,-t,0),shade(pick(H.BURNT),.2)]); } mesh(In); } }
    if(done){ const T=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*PI2; T.push(at(GEO(.1,.3,1.18),Math.cos(t)*(F+.16),FY1-.74,Math.sin(t)*(F+.16),0,-t,0)); } add(H.merge(T),m.team); }
    // ---------- stair turret under a slate cone ----------
    CONES.forEach(([t,d,r,y0,y1,h])=>{ const x=Math.cos(t)*d,z=Math.sin(t)*d,L=[],Bk=[]; if(b2){ [0,1,2,3,4,5].forEach(i=>{ const a=i/6*PI2; C.beam(L,[x+Math.cos(a)*r*.9,y0,z+Math.sin(a)*r*.9],[x+Math.cos(a)*r*.9,y1,z+Math.sin(a)*r*.9],.15,.15,w()); C.beam(L,[x+Math.cos(a)*r*.9,y0,z+Math.sin(a)*r*.9],[x+Math.cos(a+PI2/6)*r*.9,y0,z+Math.sin(a+PI2/6)*r*.9],.14,.14,w()); }); mesh(L); C.cloche(x,z,y1,r,h,{n:8,prof:'pyr',fine:.5,part:'frame',epi:0}); return; }
      const top=d1?y1-1.4:y1; add(cy(r-.06,r-.06,top-y0-.05,14),ruin?m.rub:m.black,x,(top+y0)/2,z);
      ring(H,L,r,r,y0,top,{cx:x,cz:z,n:11,e:.55,d:.2,cols:SC,gap:.04});
      band(H,L,r+.03,y0+.05,.2,.28,CR,{cx:x,cz:z,n:12}); if(!d1) band(H,L,r+.03,y1-.12,.24,.34,CR,{cx:x,cz:z,n:12});
      [0,PI/2].forEach(a=>{ L.push([at(GEO(.2,1.25,.62),x+Math.cos(a)*(r+.03),y1-1.3,z+Math.sin(a)*(r+.03),0,-a,0),shade(CR,.06)]); Bk.push([at(GEO(.1,.95,.34),x+Math.cos(a)*(r+.11),y1-1.3,z+Math.sin(a)*(r+.11),0,-a,0),[14,14,16]]); }); if(!d1) mesh(Bk,m.black); mesh(L,SHM(H));
      C.cloche(x,z,top,r,h,{n:8,prof:'pyr',fine:.5,part:d1?'broken':b3?'frame':'done',epi:done?.8:0}); }); }

  // ---------- roof weapon: remote cannon turret on a ring ----------
  if(done){ const g=group(TX,FY1,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g); gunhouse(H,g,0);
    const L=[],Gl=[]; L.push([at(GEO(.7,.7,.8),1.6,1.05,0),[78,88,68]],[at(cy(.11,.13,3.3,10),3.2,1.1,0,0,0,-PI/2),[52,56,50]],[at(cy(.17,.17,1.0,10),2.2,1.1,0,0,0,-PI/2),[84,94,74]],[at(GEO(.42,.3,.4),4.85,1.1,0),[44,46,44]]);
    L.push([at(GEO(.8,.55,.5),.1,1.98,-.6),[108,120,92]],[bg([-1.2,1.65,.6],[-1.3,3.4,.6],.03,.02,4),[40,40,40]],[at(cy(.3,.34,.24,10),-.8,1.8,-.5),[84,94,74]]); [-1,1].forEach(s=>{ for(let k=0;k<3;k++) L.push([at(cy(.07,.07,.4,7),-.6-k*.22,1.72,s*1.2,s*.9),[44,48,42]]); }); Gl.push([at(GEO(.06,.36,.34),.53,2.0,-.6),[60,110,126]]); g.add(mesh(L)); g.add(mesh(Gl,m.pane)); }
  if(b3){ const L=[]; L.push([at(cy(TR,TR+.1,.45,24),TX,FY1+.22,0),[60,66,70]]); bb(L,-2.4,-.9,FY1,FY1+1.0,1.6,2.9,[196,150,92]); bb(L,.6,2.9,FY1,FY1+.5,-3.4,-2.4,[196,150,92]); mesh(L); }
  // ---------- roof kit: searchlight, aerial, hatch box, floodlights under the consoles ----------
  if(done){ const L=[],Q=[], sx=-1.6,sz=3.7; L.push([at(cy(.3,.38,.6,10),sx,FY1+.3,sz),DK]); [-.42,.42].forEach(o=>bb(L,sx-.08,sx+.08,FY1+.6,FY1+1.5,sz+o-.06,sz+o+.06,DK)); L.push([at(cy(.42,.42,.8,14),sx+.1,FY1+1.25,sz,0,0,PI/2-.3),[176,184,188]]); Q.push([at(cy(.36,.36,.1,14),sx+.5,FY1+1.38,sz,0,0,PI/2-.3),[255,236,190]]);
    L.push([bg([1.2,FY1,-4.0],[1.2,FY1+5.2,-4.0],.06,.03,5),[60,64,66]]); add(cy(.09,.09,.7,8),m.team,1.2,FY1+4.2,-4.0); bb(L,-4.0,-2.9,FY1,FY1+.7,.2,1.4,[150,158,160]);
    [-.5,.5].forEach(t=>{ const p=pol(t,F+.15,FY0-.45); L.push([at(GEO(.5,.3,.6),...p,0,-t,0),DK]); Q.push([at(GEO(.4,.08,.46),p[0],p[1]-.18,p[2],0,-t,0),LT]); }); mesh(L); mesh(Q,m.sign); }
  // ---------- caged iron ladder up the shaded side ----------
  if(done||b3){ const L=[], y0=KH+.2, y1=SY1-.1, P=(o,y,d)=>[Math.cos(LADT)*(S+d)-Math.sin(LADT)*o,y,Math.sin(LADT)*(S+d)+Math.cos(LADT)*o], q=C.RAIL; [-.3,.3].forEach(o=>L.push([bg(P(o,y0,.36),P(o,y1,.36),.045,.045,4),q])); for(let y=y0+.3;y<y1;y+=.45) L.push([bg(P(-.3,y,.36),P(.3,y,.36),.03,.03,4),q]);
    for(let y=y0+2.2;y<y1;y+=1.1){ const pts=[[-.42,.36],[-.36,.78],[0,1.0],[.36,.78],[.42,.36]].map(([o,d])=>P(o,y,d)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.03,.03,4),q]); } [[-.36,.78],[0,1.0],[.36,.78]].forEach(([o,d])=>L.push([bg(P(o,y0+2.2,d),P(o,y1-.2,d),.03,.03,4),q])); mesh(L); }
  // ---------- door portal on the sunny face: stone arch, burgundy steel door, slate gable ----------
  if(!b1){ const [x0,x1,z0,z1,h]=DP, X=face('x',x1), Z=face('z',z1), Zb=C.flip(face('z',z0)), ph=d2?1.4:d1?2.6:h, o={len:1.0,h:.5,gap:.045}; bx(x0,x1,0,ph,z0,z1,ruin?m.rub:m.slab);
    if(ruin){ C.brokenwall(X,z0,z1,s=>ph,{kind:'ashlar',...o,holes:d1?[[-.8,.8,0,2.4]]:[]}); C.brokenwall(Z,x0,x1,s=>ph,{kind:'ashlar',...o}); if(d1) X.bx(-.8,.8,0,2.2,0,.05,m.black); }
    else { C.wall(X,z0,z1,.02,h,'ashlar',{...o,holes:[[-.95,.95,0,2.75]]}); C.wall(Z,x0,x1,.02,h,'ashlar',o); C.wall(Zb,x0,x1,.02,h,'ashlar',o); if(b2) C.roofframe(RD); else C.seamroof(RD);
      X.bx(-.95,.95,.05,2.7,0,.05,m.black); const L=[]; [-1.08,1.08].forEach(o=>{ for(let k=0;k<4;k++) X.bb(L,o-(k%2?.2:.15),o+(k%2?.2:.15),.05+k*.55,.05+(k+1)*.55-.03,0,.34,shade(C.CREAM[2],.08)); }); for(let i=0;i<7;i++){ const u=-1+2*(i+.5)/7; L.push([at(GEO(.4,.42,.3),x1+.17,2.42+Math.sqrt(1-u*u*.8)*.46,u*1.12,u*.75),shade(C.CREAM[2],.08)]); }
      if(done){ [-1,1].forEach(o=>{ for(let k=0;k<3;k++) X.bb(L,o>0?.03+k*.29:-.31-k*.29,o>0?.3+k*.29:-.04-k*.29,.08,2.45,.05,.2,shade(C.BURG,.1)); }); [.5,1.9].forEach(y=>X.bb(L,-.9,.9,y,y+.12,.2,.27,DK)); X.bb(L,.1,.26,1.15,1.5,.2,.34,C.ZQ); const Q=[]; X.bb(L,-.16,.16,3.35,3.6,.05,.5,DK); X.bb(Q,-.12,.12,3.26,3.35,.14,.46,LT); mesh(Q,m.sign); } mesh(L); } }
  // ---------- blast walls along the shaded flank: concrete panels with stone coping ----------
  { const n=6, wd=1.5, Lw=[]; for(let k=0;k<n;k++){ if((b1&&k>1)||(b2&&k>3)||(b3&&k>4)) continue; const x=TW[1]+k*(wd+.06)+wd/2, h=TW[2], tip=(d1&&k===2)?-.45:(d2&&k%2===0)?-1.25:0, g=group(x,0,TW[0]), P=[], c=ruin?burn(C.CONCRETE):C.CONCRETE; if(tip) g.rotation.x=tip;
      P.push([at(GEO(wd-.04,.45,1.5),0,.22,0),shade(pick(c),.1)],[at(GEO(wd-.04,h-.75,.3),0,.45+(h-.75)/2,-.1),shade(pick(c),.1)]); for(let a=0;a<2;a++) for(let b=0;b<3;b++) P.push([at(GEO(wd/2-.1,.8,.1),(a-.5)*(wd/2-.02),.92+b*.86,.1),shade(pick(c),.12)]); P.push([at(GEO(wd-.02,.3,.62),0,h-.18,-.1),shade(CR,.08)],[at(GEO(wd-.02,.14,.36),0,h+.02,-.1),shade(CR,.08)]); g.add(mesh(P)); }
    if(b1){ for(let k=0;k<3;k++) bb(Lw,-4.6+k*1.6,-3.2+k*1.6,0,.42,TW[0]-.75,TW[0]+.75,shade(pick(C.CONCRETE),.12)); mesh(Lw); } }
  // ---------- sandbags in front of the door, ammunition boxes ----------
  if(done||b3||d1){ sandbags(DP[1]+1.0,2.0,2.0,d1?2:3,PI/2); if(!d1) sandbags(DP[1]+.1,3.0,1.6,3,0); if(!ruin) sandbags(DP[1]+1.0,-2.3,1.6,2,PI/2); }
  if(done){ const P=[]; [[3.5,5.3],[4.3,5.3],[3.9,5.3,.55]].forEach(([x,z,y=0])=>{ bb(P,x-.38,x+.38,y,y+.52,z-.28,z+.28,shade([98,110,82],.12)); bb(P,x-.1,x+.1,y+.18,y+.32,z+.28,z+.31,C.LETTER); }); mesh(P); tufts([[-K0+.2,-K0+.6,.7],[K0-.3,-K0+.4,.7],[-K0+.5,TW[0]+.6,.6]]); }

  // ---------- construction extras ----------
  if(b1){ const L=[]; for(let i=0;i<18;i++){ const p=pol(i/18*PI2,S-.1,0); L.push([bg([p[0],1.1,p[2]],[p[0],3.2+(i%3)*.25,p[2]],.05,.05,4),[150,84,52]]); }
    for(let k=0;k<8;k++) bb(L,-2.6+(k%4)*.95,-1.75+(k%4)*.95,1.2+(k>>2)*.55,1.7+(k>>2)*.55,1.0,2.1,shade(pick(C.LIME),.12)); for(let k=0;k<6;k++) bb(L,.4,3.0,1.2+(k>>1)*.3,1.46+(k>>1)*.3,-2.4+(k%2)*.4,-2.05+(k%2)*.4,shade(pick(C.OAK),.2));
    bb(L,6.0,7.4,0,.15,-3.4,-1.8,[150,120,80]); for(let k=0;k<6;k++) bb(L,6.05+(k%3)*.45,6.45+(k%3)*.45,.15,.6,-3.3+(k>>1&1)*.6,-2.8+(k>>1&1)*.6,shade(pick(C.LIME),.12)); mesh(L); siteboard(6.8,1.6,0); }
  if(b2){ scaffold(face('z',S+.1),-2.6,2.6,11.2,.3); siteboard(6.3,-2.4,0); const L=[]; for(let k=0;k<6;k++) bb(L,6.0,7.5,(k>>1)*.5,(k>>1)*.5+.46,1.6+(k%2)*.8,2.35+(k%2)*.8,shade(pick(C.LIME),.12)); mesh(L); }
  if(b3) siteboard(6.6,-2.6,0);
  // ---------- ruins ----------
  if(d1){ // turret torn off its ring and tipped over the sunny edge, barrel bent down
    const g=group(TX+1.5,15.5,-.6); g.rotation.set(.25,-.5,-.75); g.scale.setScalar(1.2); gunhouse(H,g,1); add(at(cy(.12,.14,3.0,8),0,0,0,0,0,-PI/2+.4),m.dark,2.6,.6,0,g); add(cy(TR,TR,.4,20),m.rub,TX-.6,15.8,0).rotation.z=.15;
    const L=[]; for(let i=0;i<26;i++) L.push([at(GEO(.4+R()*.9,.12,.3+R()*.6),J(6),15.65,J(6),J(.7),R()*3,J(.7)),shade(pick(SC),.3)]); mesh(L); const T=[]; [1.35,1.61].forEach(t=>T.push(at(GEO(.12,.3,1.2),Math.cos(t)*(F+.18),15.4,Math.sin(t)*(F+.18),0,-t,0))); add(H.merge(T),m.team);
    rubble(-K0+.9,K0,-K0+.4,K0,2.2,140,{ember:.08,cols:SC}); C.tilefall(-4.5,5.6,-5,5.2,34,'slate',1.2); }
  if(d2){ rubble(-K0,K0+.6,-K0,K0+.4,3.1,280,{ember:.04,cols:SC}); C.tilefall(-5,5.6,-5,5.2,60,'slate',2.2); const g=group(1.9,.9,1.4); g.rotation.set(.3,.6,.2); g.scale.setScalar(1.25); gunhouse(H,g,1); add(at(cy(.12,.14,3.0,8),0,0,0,0,0,-PI/2-.2),m.dark,2.4,.9,0,g);
    { const n0=H.root.children.length; C.cloche(0,0,0,1.3,3.4,{n:8,prof:'pyr',fine:.5,part:'broken',epi:0}); const c=group(-2.2,1.7,1.6); H.root.children.slice(n0,-1).forEach(o=>c.add(o)); c.rotation.set(.9,.3,.7); } }
}
function built(st){ return ['done','b2','b3','d1'].includes(st); }
}
