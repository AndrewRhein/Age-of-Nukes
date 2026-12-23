// Guard tower (game id `guard`), 2 × 2 tiles. Armed tower: attacks land, sea and air units nearby.
// Shape comes from the job: a battered concrete blast skirt, a chamfered concrete shaft pierced by hooded firing slits,
// an overhanging armoured fighting top on a sloped corbel, and a remote cannon turret on the roof aimed over the sunny side.
// T-wall blast barriers shield the shaded flank; the steel door sits in a portal behind a low sandbag wall.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const K0=5.3, K1=4.3, KC0=1.4, KC1=1.0, KH=3.0;      // blast skirt: half size at foot and head, chamfers, height
const S=3.6, SC=.95, SY1=13.4;                        // shaft: half size, chamfer, top (corbel starts here)
const F=4.9, FC=1.35, FY0=14.6, FY1=18.4, PH=.85;     // fighting top: half size, chamfer, floor of the walls, roof deck, parapet height
const TX=.5, TR=1.85;                                 // turret ring centre (x) and radius
const DP=[4.15,5.75,-1.45,1.45,3.5];                  // door portal: x0, x1, z0, z1, height
const TW=[6.2,-5.0,3.6];                              // T-walls: z line, first x, height
const SLY=[6.4,9.7,12.2];                             // firing slit levels in the shaft
const FSY=[16.1,16.75];                               // slit band in the fighting top

// ---------- geometry helpers ----------
// the overhanging top would black the shaft out in the kit's contact shade, so its panels take a softer one
const SHM=H=>H.m._gshaft||(H.m._gshaft=H.m.W(0xffffff,{vc:1,gain:1.35,amt:.45,occ:.3}));
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
function pan(H,L,C,r,off,q,k=.04){ const {THREE}=H; const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v);
  const c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),Fr=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.02)),p=[];
  quad(p,Fr[0],Fr[1],Fr[2],Fr[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],Fr[j],Fr[i],[0,1,2].map(e=>(Fr[i][e]+Fr[j][e])/2-c[e])); } L.push([geo(THREE,p),q]); }
function grid(H,L,C,nu,nv,r,cols,{off=.12,stag=1,skip=null,k=.035,sh=.2}={}){ const P=(u,v)=>[0,1,2].map(i=>(C[0][i]*(1-u)+C[1][i]*u)*(1-v)+(C[3][i]*(1-u)+C[2][i]*u)*v);
  for(let j=0;j<nv;j++){ const s=stag&&j%2?.5:0,v0=j/nv,v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const u0=Math.max(0,(i+s)/nu),u1=Math.min(1,(i+1+s)/nu); if(u1-u0<.2/nu) continue; if(skip&&skip((u0+u1)/2,(v0+v1)/2,u0,u1,v0,v1)) continue; pan(H,L,[P(u0,v0),P(u1,v0),P(u1,v1),P(u0,v1)],r,off+H.R()*.04,H.shade(H.pick(cols),sh),k); } } }
// chamfered square, edges: 0 +X, 1 +X+Z, 2 +Z, 3 -X+Z, 4 -X, 5 -X-Z, 6 -Z, 7 +X-Z
const oct=(a,c,x=0)=>[[x+a,-a+c],[x+a,a-c],[x+a-c,a],[x-a+c,a],[x-a,a-c],[x-a,-a+c],[x-a+c,-a],[x+a-c,-a]];
const NRM=[[1,0],[.71,.71],[0,1],[-.71,.71],[-1,0],[-.71,-.71],[0,-1],[.71,-.71]];
// panel every face of an octagonal prism or frustum. holes(i,u,v,y) leaves a panel out
function octWall(H,L,bot,top,y0,y1,cols,{tw=2.3,th=1.5,holes=null,faces=[0,1,2,3,4,5,6,7],off=.12,hf=null}={}){ faces.forEach(i=>{ const j=(i+1)%8, yt=hf?hf(i):y1, f=(yt-y0)/(y1-y0), lp=(A,B)=>[A[0]+(B[0]-A[0])*f,A[1]+(B[1]-A[1])*f];
  const tI=lp(bot[i],top[i]),tJ=lp(bot[j],top[j]), C=[[bot[i][0],y0,bot[i][1]],[bot[j][0],y0,bot[j][1]],[tJ[0],yt,tJ[1]],[tI[0],yt,tI[1]]], len=Math.hypot(bot[j][0]-bot[i][0],bot[j][1]-bot[i][1]);
  grid(H,L,C,Math.max(1,Math.round(len/tw)),Math.max(1,Math.round((yt-y0)/th)),[NRM[i][0],0,NRM[i][1]],cols,{off,skip:holes?(u,v,u0,u1,v0,v1)=>holes(i,u,y0+(yt-y0)*v,u0,u1,y0+(yt-y0)*v0,y0+(yt-y0)*v1):null}); }); }
// a point on face i of a chamfered square at fraction u, pushed d outward
const onFace=(P,i,u,y,d=0)=>{ const j=(i+1)%8; return [P[i][0]+(P[j][0]-P[i][0])*u+NRM[i][0]*d,y,P[i][1]+(P[j][1]-P[i][1])*u+NRM[i][1]*d]; };
// firing slits: [face, u centre, y centre, width, height]
const SLITS=[]; SLY.forEach((y,k)=>[0,2,4,6].forEach(i=>[.3,.7].forEach(u=>SLITS.push([i,k===1?(u<.5?.38:.62):u,y,1.35,.36])))); [1,3,5,7].forEach(i=>SLITS.push([i,.5,SLY[1]+1.6,.5,.9]));
const inSlit=(i,u,y0,y1,len,list,pad=.35)=>list.some(([f,c,y,w,h])=>f===i&&Math.abs(u-c)*len<w/2+pad&&y1>y-h/2-.15&&y0<y+h/2+.15);

registerBuilding({ id:'guard', name:'Guard tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon turret scans: about 25 degrees either way over the sunny side and back (kept inside the fighting top's outline)
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },

build(H){ draw(H,'done'); },
build1(H){ draw(H,'b1'); },
build2(H){ draw(H,'b2'); },
build3(H){ draw(H,'b3'); },
destroyed1(H){ draw(H,'d1'); },
destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const {THREE,m,add,mesh,bx,bb,bg,at,cy,GEO,face,skin,flat,trim,glaze,hazard,shade,pick,PI,R,J,CLAD,CONC,STEEL,YEL,frustum,tufts,sandbags,siteboard,scaffold,broken,rubble,scorch,BURNT,PRIMER,lattice,pipe,group}=H;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], ARM=[[150,158,162],[140,148,152],[160,166,170],[146,152,154]];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2, built=done||b3||d1;
  const CC=ruin?[...CONC,...BURNT]:CONC, AC=ruin?[...ARM,...BURNT,...BURNT]:ARM;
  const KB=oct(K0,KC0), KT=oct(K1,KC1), SP=oct(S,SC), FP=oct(F,FC);
  if(ruin) scorch(-K0-.3,K0+1.8,-K0-.3,TW[0]+.6);

  // ---------- blast skirt: battered concrete, panelled ----------
  { const top=b1?1.2:d2?1.1:KH, f=top/KH, mid=KB.map((p,i)=>[p[0]+(KT[i][0]-p[0])*f,p[1]+(KT[i][1]-p[1])*f]); frustum(KB,mid,0,top,b1?m.slab:ruin?m.rub:m.black);
    const L=[]; if(!d2) octWall(H,L,KB,KT,0,KH,CC,{hf:b1?(i=>1.2):null,holes:(i,u)=>i===0&&!b1&&Math.abs(u-.5)<.28}); else { octWall(H,L,KB,KT,0,KH,CC,{hf:i=>[1.6,1.1,2.1,1.4,2.2,1.8,1.3,.9][i]}); octWall(H,L,SP,SP,1.1,3.8,CC,{faces:[2,3,4,5],hf:i=>[0,0,2.9,3.6,3.8,2.5][i]});  const In=[],hh=[0,0,2.9,3.6,3.8,2.5]; [2,3,4,5].forEach(i=>{ const a=onFace(SP,i,0,0,-.3),b=onFace(SP,i,1,0,-.3),t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),h=hh[i]-1.2; In.push([at(GEO(Math.hypot(b[0]-a[0],b[2]-a[2])+.3,h,.5),(a[0]+b[0])/2,1.1+h/2,(a[2]+b[2])/2,0,t,0),shade(pick(BURNT),.2)]); }); mesh(In); } mesh(L);
    if(!b1&&!d2){ const L2=[]; for(let i=0;i<8;i++){ const a=[KT[i][0],KH,KT[i][1]],b=[KT[(i+1)%8][0],KH,KT[(i+1)%8][1]]; L2.push([bg(a,b,.2,.2,4),shade([196,194,188],.1)]); } mesh(L2); } }
  // ---------- shaft ----------
  const sTop=b1?0:b2?SY1:d2?0:SY1;
  if(sTop>KH){ frustum(SP,SP,KH,sTop,b2?m.slab:ruin?m.rub:m.black); const L=[]; const len=Math.hypot(SP[1][0]-SP[0][0],SP[1][1]-SP[0][1]);
    const holes=(i,u,y,u0,u1,y0,y1)=>{ if(b2&&y>8.4&&(i===0||i===7||i===1)) return true; const ln=i%2?Math.hypot(SP[2][0]-SP[1][0],SP[2][1]-SP[1][1]):len; return false; };
    octWall(H,L,SP,SP,KH,sTop,CC,{holes,hf:d1?(i=>[SY1-1.4,SY1-.4,SY1,SY1-.8,SY1,SY1,SY1-.6,SY1-2.2][i]):null}); mesh(L,SHM(H));
    // slit recesses, steel hoods and sills
    const Bk=[],Hd=[],Fr=[]; SLITS.forEach(([i,u,y,w,h])=>{ if(b2&&y>8.4&&(i===0||i===7||i===1)) return; const ln=Math.hypot(SP[(i+1)%8][0]-SP[i][0],SP[(i+1)%8][1]-SP[i][1]), du=w/2/ln, a=onFace(SP,i,u-du,0,.03),b=onFace(SP,i,u+du,0,.03), nx=NRM[i][0],nz=NRM[i][1], t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]), cx=(a[0]+b[0])/2, cz=(a[2]+b[2])/2;
      // concrete surround standing proud of the panels, dark slot, steel hood
      Fr.push([at(GEO(w+.56,h+.5,.36),cx+nx*.24,y,cz+nz*.24,0,t,0),shade(ruin?pick(BURNT):[190,188,182],.08)]); Bk.push([at(GEO(w,h,.1),cx+nx*.38,y,cz+nz*.38,0,t,0),[14,14,16]]); Hd.push([at(GEO(w+.4,.13,.7),cx+nx*.5,y+h/2+.32,cz+nz*.5,0,t,0),shade(DK,.15)]);
      [-1,1].forEach(o=>Hd.push([at(GEO(.1,.36,.62),cx+(b[0]-a[0])/2*o*1.12+nx*.5,y+h/2+.13,cz+(b[2]-a[2])/2*o*1.25+nz*.5,0,t,0),shade(DK,.15)])); }); mesh(Fr,SHM(H)); mesh(Bk,m.black); mesh(Hd);
    // storey bands: thin steel lines that mark the floors
    if(!b2){ const L3=[]; [8.0,11.0].forEach(y=>{ for(let i=0;i<8;i++){ const a=onFace(SP,i,0,y,.18),b=onFace(SP,i,1,y,.18); if(d1&&(i===0||i===7)&&y>10) continue; L3.push([bg(a,b,.09,.09,4),ruin?[60,58,56]:[170,176,180]]); } }); mesh(L3); } }
  // ---------- fighting top: sloped corbel, armoured walls with a slit band, parapet ----------
  if(built||b2){
    const cy0=SY1, cy1=FY0;
    if(!b2){ frustum(SP,FP,cy0,cy1,ruin?m.rub:m.black); const L=[]; for(let i=0;i<8;i++){ const j=(i+1)%8, C=[[SP[i][0],cy0,SP[i][1]],[SP[j][0],cy0,SP[j][1]],[FP[j][0],cy1,FP[j][1]],[FP[i][0],cy1,FP[i][1]]]; if(d1&&(i===0||i===7)) continue; grid(H,L,C,i%2?1:3,1,[NRM[i][0],-.6,NRM[i][1]],CC,{off:.1}); } mesh(L); }
    else { const L=[]; for(let i=0;i<8;i++){ L.push([bg([SP[i][0],cy0,SP[i][1]],[FP[i][0],cy1,FP[i][1]],.14,.14,4),shade(PRIMER[0],.2)],[bg([FP[i][0],cy1,FP[i][1]],[FP[(i+1)%8][0],cy1,FP[(i+1)%8][1]],.16,.16,4),shade(PRIMER[0],.2)]); } mesh(L); }
    if(b2){ // frame of the fighting top: posts at the corners, ring beams, a floor deck
      const L=[]; bx(-S,S,cy1-.2,cy1,-S,S,m.deck); FP.forEach((p,i)=>{ L.push([bg([p[0],cy1,p[1]],[p[0],FY1,p[1]],.16,.16,4),shade(PRIMER[0],.2)]); [16.5,FY1].forEach(y=>L.push([bg([p[0],y,p[1]],[FP[(i+1)%8][0],y,FP[(i+1)%8][1]],.15,.15,4),shade(PRIMER[0],.2)])); }); mesh(L);
    } else {
      const wallTop=d1?null:FY1+PH; frustum(oct(F-.25,FC-.1),oct(F-.25,FC-.1),cy1,d1?16.2:FY1,ruin?m.rub:m.black);
      const L=[]; const fl=i=>Math.hypot(FP[(i+1)%8][0]-FP[i][0],FP[(i+1)%8][1]-FP[i][1]), FS=[]; [0,2,4,6].forEach(i=>[.22,.5,.78].forEach(u=>FS.push([i,u,(FSY[0]+FSY[1])/2,1.25,FSY[1]-FSY[0]]))); [1,3,5,7].forEach(i=>FS.push([i,.5,(FSY[0]+FSY[1])/2,.9,FSY[1]-FSY[0]]));
      const faces=b3?[2,3,4,5,6]:[0,1,2,3,4,5,6,7];
      octWall(H,L,FP,FP,cy1,FY1+PH,AC,{tw:1.5,th:1.45,faces,hf:d1?(i=>[15.6,16.0,17.2,18.4,18.6,17.9,16.9,15.3][i]):null}); mesh(L,m.any);
      if(d1){ const In=[], hh=[15.6,16.0,17.2,18.4,18.6,17.9,16.9,15.3]; for(let i=0;i<8;i++){ const a=onFace(FP,i,0,0,-.32),b=onFace(FP,i,1,0,-.32),t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),h=hh[i]-cy1-.3; In.push([at(GEO(Math.hypot(b[0]-a[0],b[2]-a[2])+.3,h,.5),(a[0]+b[0])/2,cy1+h/2,(a[2]+b[2])/2,0,t,0),shade(pick(BURNT),.2)]); } mesh(In); }
      if(b3){ const L2=[]; [0,1,7].forEach(i=>{ const p=FP[i],q=FP[(i+1)%8]; L2.push([bg([p[0],cy1,p[1]],[p[0],FY1+PH,p[1]],.16,.16,4),shade(PRIMER[0],.2)],[bg([p[0],FY1+PH,p[1]],[q[0],FY1+PH,q[1]],.15,.15,4),shade(PRIMER[0],.2)]); }); mesh(L2); }
      // slit band: recesses, upturned shutter plates
      if(!d1){ const Bk=[],Hd=[]; FS.forEach(([i,u,y,w,h])=>{ if(!faces.includes(i)) return; const du=w/2/fl(i),a=onFace(FP,i,u-du,0,.03),b=onFace(FP,i,u+du,0,.03),nx=NRM[i][0],nz=NRM[i][1],t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]),cx=(a[0]+b[0])/2,cz=(a[2]+b[2])/2; Hd.push([at(GEO(w+.34,h+.34,.3),cx+nx*.22,y,cz+nz*.22,0,t,0),shade([92,100,104],.1)]); Bk.push([at(GEO(w,h,.1),cx+nx*.33,y,cz+nz*.33,0,t,0),[14,14,16]]); Hd.push([at(GEO(w+.2,.08,.8),cx+nx*.55,y+h/2+.3,cz+nz*.55,0,t,0),shade(DK,.1)],[at(GEO(w+.4,.14,.4),cx+nx*.3,y-h/2-.2,cz+nz*.3,0,t,0),shade([196,200,202],.1)]); }); mesh(Bk,m.black); mesh(Hd); }
      // team band below the slits, steel cap on the parapet
      if(done||b3){ const T=[],Bl=[]; for(let i=0;i<8;i++){ if(!faces.includes(i)) continue; const n=i%2?1:4; for(let k=0;k<n;k++){ const a=onFace(FP,i,(k+.06)/n,15.35,.16),b=onFace(FP,i,(k+.94)/n,15.35,.16),t=Math.atan2(-(b[2]-a[2]),b[0]-a[0]); T.push(at(GEO(Math.hypot(b[0]-a[0],b[2]-a[2]),.44,.14),(a[0]+b[0])/2,15.35,(a[2]+b[2])/2,0,t,0)); } const a=onFace(FP,i,0,15.35,.05),b=onFace(FP,i,1,15.35,.05); Bl.push([bg(a,b,.3,.3,4),[20,22,24]]); } if(done) add(H.merge(T),m.team); mesh(Bl);
        const Cp=[]; for(let i=0;i<8;i++){ if(!faces.includes(i)) continue; const a=onFace(FP,i,0,FY1+PH+.08,.08),b=onFace(FP,i,1,FY1+PH+.08,.08); Cp.push([bg(a,b,.22,.22,4),W]); } mesh(Cp); }
      // roof deck inside the parapet
      if(!d1){ const D=[]; for(let i=-3;i<3;i++) for(let j=-3;j<3;j++){ const x0=i*1.45,z0=j*1.45; if(Math.abs(x0+.7)+Math.abs(z0+.7)>F*1.62) continue; bb(D,x0+.05,x0+1.4,FY1-.05,FY1+.08,z0+.05,z0+1.4,shade([118,122,124],.15)); } mesh(D); }
    }
  }
  // ---------- roof weapon: remote cannon turret on a ring ----------
  if(done){ const g=group(TX,FY1,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g);
    frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,m.hull,g);
    const L=[],Gl=[]; L.push([at(GEO(1.2,.9,.9),1.35,1.05,0),[70,76,62]],[at(cy(.11,.13,3.3,10),3.2,1.1,0,0,0,-PI/2),[52,56,50]],[at(cy(.17,.17,1.0,10),2.2,1.1,0,0,0,-PI/2),[74,80,64]],[at(cy(.16,.16,.42,10),4.85,1.1,0,0,0,-PI/2),[40,42,40]]); [-.24,.24].forEach(o=>L.push([at(GEO(.3,.06,.24),4.85,1.1+o,0),[40,42,40]]));
    L.push([at(GEO(.8,.55,.45),.2,1.95,-.95),[96,102,84]],[at(GEO(.9,.6,.5),-.5,.75,1.45),[86,96,70]],[at(GEO(.75,.06,.45),-.5,1.08,1.45),[62,70,52]],[bg([-1.2,1.75,.6],[-1.3,3.4,.6],.03,.02,4),[40,40,40]],[at(GEO(.5,.08,.5),-.9,1.78,-.4),[62,70,52]]); Gl.push([at(GEO(.06,.36,.3),.62,1.98,-.95),[60,110,126]]);
    g.add(mesh(L)); g.add(mesh(Gl,m.pane)); }

  if(b3){ const L=[]; L.push([at(cy(TR,TR+.1,.45,24),TX,FY1+.22,0),[60,66,70]]); bb(L,-3.4,-1.6,FY1,FY1+1.0,1.2,2.6,[196,150,92]); bb(L,-3.6,-1.0,FY1,FY1+.5,-2.8,-1.6,[196,150,92]); L.push([bg([-3.0,FY1+.3,-2.2],[-1.6,FY1+.3,-2.2],.13,.13,8),[52,56,50]]); mesh(L); }
  // ---------- roof kit: searchlight, comms mast, cameras, hatch ----------
  if(done){ const L=[],Q=[]; const sx=-3.0,sz=3.0; L.push([at(cy(.3,.38,.6,10),sx,FY1+.3,sz),DK]); [-.42,.42].forEach(o=>bb(L,sx-.08,sx+.08,FY1+.6,FY1+1.5,sz+o-.06,sz+o+.06,DK)); L.push([at(cy(.42,.42,.8,14),sx+.1,FY1+1.25,sz,0,0,PI/2-.3),[176,184,188]]); Q.push([at(cy(.36,.36,.1,14),sx+.5,FY1+1.38,sz,0,0,PI/2-.3),[255,236,190]]);
    const mx=-3.1,mz=-2.9,top=FY1+5.2; L.push([bg([mx,FY1,mz],[mx,top,mz],.09,.06,6),[200,206,208]]); [FY1+1.4,FY1+2.8].forEach(y=>L.push([bg([mx-.5,y,mz],[mx+.5,y,mz],.03,.03,4),DK])); add(cy(.16,.16,.6,8),m.team,mx,top-1.2,mz); Q.push([at(new THREE.SphereGeometry(.14,8,6),mx,top+.1,mz),[240,60,40]]); L.push([bg([mx+.8,FY1,mz-.6],[mx+.8,FY1+3.4,mz-.6],.03,.02,4),[60,60,60]]);
    bb(L,-1.9,-.9,FY1,FY1+.55,-2.6,-1.6,[150,158,164]); bb(L,-1.95,-.85,FY1+.55,FY1+.65,-2.65,-1.55,DK); bb(L,2.2,3.6,FY1,FY1+.7,2.2,3.4,[150,158,164]); for(let k=0;k<4;k++) bb(L,3.6,3.66,FY1+.15+k*.13,FY1+.22+k*.13,2.3,3.3,DK);
    [0,2,4,6].forEach(i=>{ const p=FP[(i+1)%8]; const q=[p[0]*1.02,FY1+PH-.2,p[1]*1.02]; L.push([at(GEO(.5,.28,.28),q[0],q[1],q[2],0,-i*PI/4+PI/4,0),[226,228,226]]); });
    // floodlights under the corbel and over the door
    [1,7].forEach(i=>{ const p=onFace(FP,i,.5,FY0-.2,.25); bb(L,p[0]-.3,p[0]+.3,p[1]-.1,p[1]+.2,p[2]-.3,p[2]+.3,DK); Q.push([at(GEO(.46,.08,.46),p[0],p[1]-.13,p[2]),LT]); });
    mesh(L); mesh(Q,m.sign); }
  // ---------- caged service ladder up the shaded chamfer, from the skirt to the corbel ----------
  if(done||b3){ const L=[], i=3, y0=KH+.1, y1=SY1-.2, P=(u,y,d)=>onFace(SP,i,u,y,d); [.3,.7].forEach(u=>L.push([bg(P(u,y0,.32),P(u,y1,.32),.045,.045,4),DK])); for(let y=y0+.3;y<y1;y+=.42) L.push([bg(P(.3,y,.32),P(.7,y,.32),.03,.03,4),DK]);
    for(let y=y0+2.2;y<y1;y+=1.1){ const pts=[[.22,.32],[.18,.75],[.5,1.0],[.82,.75],[.78,.32]].map(([u,d])=>P(u,y,d)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.03,.03,4),DK]); } [[.18,.75],[.5,1.0],[.82,.75]].forEach(([u,d])=>L.push([bg(P(u,y0+2.2,d),P(u,y1-.2,d),.03,.03,4),DK])); mesh(L); }
  // ---------- door portal on the sunny face, steel blast door, hazard posts ----------
  if(!b1){ const [x0,x1,z0,z1,h]=DP, X=face('x',x1), ph=d2?1.4:d1?2.6:h; bx(x0,x1,0,ph,z0,z1,ruin?m.rub:m.slab); const L=[];
    grid(H,L,[[x1,0,z0],[x1,0,z1],[x1,ph,z1],[x1,ph,z0]],2,Math.round(ph/1.5),[1,0,0],CC,{off:.1,skip:(u,v)=>!d2&&Math.abs(u-.5)<.36&&v*ph<2.7}); grid(H,L,[[x0,0,z1],[x1,0,z1],[x1,ph,z1],[x0,ph,z1]],1,Math.round(ph/1.5),[0,0,1],CC,{off:.1}); mesh(L);
    if(!ruin){ bx(x0,x1+.35,h,h+.35,z0-.15,z1+.15,m.slab); X.bx(-1.0,1.0,.05,2.62,0,.05,m.black); if(done||b3){ const Dd=[]; if(done){ X.bb(Dd,-.95,.95,.08,2.58,.05,.22,[96,108,112]); [.5,1.3,2.1].forEach(y=>X.bb(Dd,-.9,.9,y,y+.12,.22,.28,[70,80,86])); X.bb(Dd,.55,.7,1.1,1.5,.28,.36,DK); X.bb(Dd,1.15,1.35,1.2,1.6,0,.18,[40,44,46]); } X.bb(Dd,-1.2,1.2,2.62,2.8,0,.3,[150,158,164]); mesh(Dd);
        hazard(X,-1.45,-1.1,0,2.6,0,.45,1); hazard(X,1.1,1.45,0,2.6,0,.45,1); } if(done){ const Q=[],Lp=[]; X.bb(Lp,-.35,.35,2.95,3.2,0,.7,DK); X.bb(Q,-.28,.28,2.85,2.95,.1,.65,LT); mesh(Lp); mesh(Q,m.sign); } } }
  // ---------- T-wall blast barriers along the shaded flank ----------
  { const n=6, w=1.5, Lw=[]; for(let k=0;k<n;k++){ const x=TW[1]+k*(w+.06)+w/2, h=TW[2]; if(b1&&k>1) continue; if(b2&&k>3) continue; if(b3&&k>4) continue;
      const tip=(d1&&k===2)?-.45:(d2&&k%2===0)?-1.25:0, q=shade(pick(CONC),.18), g=group(x,0,TW[0]); if(tip){ g.rotation.x=tip; }
      const P=[]; P.push([at(GEO(w-.04,.45,1.5),0,.22,0),q],[at(GEO(w-.04,h-.45,.38),0,.45+(h-.45)/2,-.1),q],[at(GEO(w-.04,.3,.6),0,.6,-.1),q]); [-.45,.45].forEach(o=>P.push([at(GEO(.12,.25,.12),o,h+.1,-.1),[90,92,92]])); if(!d2&&k===3) P.push([at(GEO(w*.7,.5,.04),0,h*.62,.12),[230,230,226]],[at(GEO(w*.6,.12,.05),0,h*.62,.14),[198,48,34]]);
      const mm=mesh(P); g.add(mm); }
    if(b1){ for(let k=0;k<3;k++) bb(Lw,-4.6+k*1.6,-3.2+k*1.6,0,.42,TW[0]-.75,TW[0]+.75,shade(pick(CONC),.18)); } if(Lw.length) mesh(Lw); }
  // ---------- sandbag wall in front of the door, a few crates ----------
  if(done||b3||d1){ sandbags(DP[1]+1.0,-.4,3.8,d1?2:3,PI/2); if(!d1) sandbags(DP[1]+.1,2.6,1.6,3,0); }
  if(done){ const P=[]; [[3.5,5.3],[4.3,5.3],[3.9,5.3,.55]].forEach(([x,z,y=0])=>bb(P,x-.38,x+.38,y,y+.52,z-.28,z+.28,shade([92,104,68],.15))); [[3.5,5.3],[4.3,5.3]].forEach(([x,z])=>bb(P,x-.1,x+.1,.18,.32,z+.28,z+.31,YEL)); mesh(P); tufts([[-K0+.2,-K0+.6,.7],[K0-.3,-K0+.4,.7],[-K0+.5,TW[0]+.6,.6]]); }

  // ---------- construction extras ----------
  if(b1){ bx(-K0,K0,0,.25,-K0,K0,m.slab); const L=[]; SP.forEach(p=>{ for(let k=0;k<3;k++) L.push([bg([p[0]+(k-1)*.25,1.1,p[1]],[p[0]+(k-1)*.25,3.4,p[1]],.04,.04,4),[150,84,52]]); });
    for(let k=0;k<5;k++) bb(L,-3.8,-1.6,1.2+k*.15,1.33+k*.15,1.4,3.4,shade([214,170,46],.15)); for(let k=0;k<6;k++) L.push([bg([.6,1.3+(k>>1)*.12,-3+(k%2)*.15],[3.6,1.3+(k>>1)*.12,-3+(k%2)*.15],.05,.05,4),[150,84,52]]);
    bb(L,6.0,7.4,0,.15,-3.4,-1.8,[150,120,80]); for(let k=0;k<6;k++) bb(L,6.05+(k%3)*.45,6.45+(k%3)*.45,.15,.45,-3.3+(k>>1&1)*.6,-2.8+(k>>1&1)*.6,shade([166,148,104],.25)); mesh(L); siteboard(6.8,1.6,0); }
  if(b2){ const Z=face('z',S); scaffold(Z,-3.2,2.4,12.6,.3); siteboard(6.6,-2.4,0); const L=[]; for(let k=0;k<4;k++) bb(L,6.0,7.6,k*.3,k*.3+.28,1.6,3.0,shade([196,150,92],.2)); mesh(L); }
  if(b3){ const X=face('x',F),Xs={ax:'x',p:F,bb:(L,a,b,c,d,e,f,q)=>X.bb(L,a,b,c+FY0,d+FY0,e,f,q)}; scaffold(Xs,-3.4,3.4,3.6,.25); siteboard(6.6,-2.6,0); }
  // ---------- ruins ----------
  if(d1){ // turret torn off its ring and tipped over the sunny edge, barrel bent down
    const g=group(TX+1.5,16.9,-.6); g.rotation.set(.25,-.5,-.75); g.scale.setScalar(1.2); frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,m.hull,g); add(at(cy(.12,.14,3.0,8),0,0,0,0,0,-PI/2+.4),m.dark,2.4,.6,0,g);
    add(cy(TR,TR,.4,20),m.rub,TX,FY1-1.6,0).rotation.z=.15; const L=[]; for(let i=0;i<30;i++) L.push([at(GEO(.4+R()*.9,.12,.3+R()*.6),J(6.5),16.25,J(6.5),J(.7),R()*3,J(.7)),shade(pick(BURNT),.3)]); mesh(L);
    // scrap of team band on the shaded face
    const p=onFace(FP,2,.3,15.35,.17),q=onFace(FP,2,.55,15.35,.17); add(at(GEO(Math.hypot(q[0]-p[0],q[2]-p[2]),.44,.14),(p[0]+q[0])/2,15.35,(p[2]+q[2])/2),m.team);
    rubble(-K0+.9,K0-.2,-K0+.9,K0,2.2,140,{ember:.08}); sandbags(DP[1]+.1,2.6,1.6,2,0); }
  if(d2){ rubble(-K0,K0+.6,-K0,K0+.4,3.1,300,{ember:.04}); const g=group(1.9,.9,1.4); g.rotation.set(.3,.6,.2); g.scale.setScalar(1.25); frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,m.hull,g); add(at(cy(.12,.14,3.0,8),0,0,0,0,0,-PI/2-.2),m.dark,2.4,.9,0,g); }
}
}
