// University (game id `university`), 4 × 4 tiles. Researches technologies.
// Shape comes from the job: a pale stone clock tower over the library on the sunlit corner, two lecture halls
// whose roofs step up like the raked seating inside them, and a glazed atrium with a glass ridge roof joining them,
// opening onto a small lawn quad.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;    // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.2, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=16;                 // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31, TC=36.4, TL=41.6; // tower: shaft top, clock stage top, lantern top
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, SPIRE=55;
const DOOR=[-4.6,-.4];                                           // atrium doors on the sunlit face

const STONE=[[214,206,188],[203,195,178],[224,217,202],[208,201,186],[196,189,172]];
const DK=[52,60,66], LT=[255,226,160], WT=[226,222,212], BRASS=[186,150,80];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>{ const T=[]; F.bar(T,a,b,w,d,q); T.forEach(([g,c])=>{ F.ax==='x'?g.translate(-d-.0,0,0):g.translate(0,0,-d); L.push([g,c]); }); }});
// tread heights of the two halls
const aw=(AX1-AX0)/AN, ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw)));
const bw=(BZ1-BZ0)/BN, bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));

registerBuilding({ id:'university', name:'University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const {skin,CONC,STEEL,THREE,add,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,unit,mesh,GEO,block,flat,pipe,roof,stairs,YEL,BLU,c8,tufts}=H;
  const stone={tw:2.3,th:1.5,cols:STONE,mt:m.any};
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // narrow tall windows between stone fins
  const slits=(F,a,b,y0,top,step=3,w=1.0)=>{ const hs=[]; for(let s=a+step/2;s<b-1;s+=step){ const t=top(s)-1.6; if(t-y0<2) continue; glaze(F,s-w/2,s+w/2,y0,t,1,Math.max(1,Math.round((t-y0)/2.2)),{warm:.2,fr:0}); hs.push([s-w/2-.2,s+w/2+.2,y0-.2,t+.2]); F.bb(L,s-w/2-.3,s+w/2+.3,y0-.4,y0-.15,0,.45,WT); } return hs; };

  // ---------- big lecture hall: stone walls, roof stepping up in treads with clerestory glass in each riser ----------
  { for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; block(xa,xb,AZ0,AZ1,0,h,m.slab);
      roof([xb+.35,h+.05,AZ0-.35],[0,0,AZ1-AZ0+.7],[-(aw+.05),.5,0],m.sheetZ,1.4,1.7);
      if(i<AN-1){ const F=face('x',xa); glaze(F,AZ0+.5,AZ1-.5,h+.75,h+ADH-.15,Math.round((AZ1-AZ0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,AZ0,AZ1,h+.5,h+.75,0,.5,STEEL[1]); F.bb(L,AZ0-.3,AZ1+.3,h+ADH-.15,h+ADH+.15,0,.55,WT); } }
    const FZ=face('z',AZ1), BXf=flip(face('x',AX0)), BZf=flip(face('z',AZ0)), top=x=>ah(x)+.2;
    const hs=slits(FZ,AX0,AX1,2.2,top,3.4); skin(FZ,AX0+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,holes:hs,top}); skin(BZf,AX0+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,top});
    skin(BXf,AZ0+.05,AZ1-.05,.05,AH0+ADH*(AN-1)+.2,stone);
    for(let x=AX0+.2;x<AX1;x+=3.4) FZ.bb(L,x-.3,x+.3,0,ah(x+.4)+.3,0,.6,shade(pick(STONE),.12));
    trim(FZ,AX0,AX1,AH0-1.2,.6);
    pipe(L,[[AX1-.6,AH0,AZ1+.45],[AX1-.6,.2,AZ1+.45]],.13,WT); pipe(L,[[AX0+.6,AH0+ADH*(AN-1),AZ1+.45],[AX0+.6,.2,AZ1+.45]],.13,WT); }

  // ---------- small lecture hall: rakes up away from the quad, risers face the shaded side, foyer on the sunlit end ----------
  { for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab);
      roof([BX0-.35,h+.05,zb+.35],[BX1-BX0+.7,0,0],[0,.5,-(bw+.05)],m.sheetX,1.4,1.7);
      if(i<BN-1){ const F=face('z',za); glaze(F,BX0+.5,BX1-.5,h+.75,h+BDH-.15,Math.round((BX1-BX0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,BX0,BX1,h+.5,h+.75,0,.5,STEEL[1]); F.bb(L,BX0-.3,BX1+.3,h+BDH-.15,h+BDH+.15,0,.55,WT); } }
    const FZ=face('z',BZ1), FX=face('x',BX1), BXf=flip(face('x',BX0)), top=z=>bh(z)+.2;
    // long front: stone fins and tall slits, a team band at the eaves
    const hs=slits(FZ,BX0,BX1,1.8,()=>BH0+.2,3.5); skin(FZ,BX0+.05,BX1-.05,.05,BH0+.15,{...stone,holes:hs}); for(let x=BX0+.25;x<BX1;x+=3.5) FZ.bb(L,x-.3,x+.3,0,BH0+.3,0,.6,shade(pick(STONE),.12)); trim(FZ,BX0,BX1,BH0-.6,.6);
    // foyer: tall glass on the sunlit end, stepped stone side
    glaze(FX,BZ0+1.4,BZ1-1.4,.3,BH0-1.2,7,3,{warm:.3}); posts(FX,[BZ0+1.3,13.5,BZ1-1.3],0,BH0-.8,.2,.4); skin(FX,BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,holes:[[BZ0+1.1,BZ1-1.1,0,BH0-.9]],top});
    FX.bx(BZ0+.6,BZ1-.6,BH0-1.2,BH0-.7,0,2.6,m.slab); FX.bb(L,BZ0+.5,BZ1-.5,BH0-1.3,BH0-.6,2.5,2.7,WT); trim(FX,BZ0+.6,BZ1-.6,BH0-.95,2.8);
    skin(BXf,BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,top});
    pipe(L,[[BX1+.45,BH0,BZ1-.5],[BX1+.45,.2,BZ1-.5]],.13,WT); lampAt(FX,BZ0+.6,4.6); }

  // ---------- library block behind the atrium: tall reading-room windows above the atrium roof ----------
  { block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const FZ=face('z',LZ1), BZf=flip(face('z',LZ0));
    const hs=slits(FZ,LX0,LX1,IR+.6,()=>LH,2.6,1.2); skin(FZ,LX0+.05,LX1-.05,IE,LH-.05,{...stone,holes:hs}); const hb=slits(BZf,LX0,LX1,2,()=>LH,2.6,1.2); skin(BZf,LX0+.05,LX1-.05,.05,LH-.05,{...stone,holes:hb});
    const y=flat(LX0,LX1,LZ0,LZ1,LH,{p:.9,o:.3}); trim(FZ,LX0,LX1,LH+.45,.4);
    // solar on the library roof, units
    { const S=[]; for(let i=0;i<5;i++) for(let j=0;j<2;j++){ const x=LX0+1.2+i*2.3, z=LZ0+1.4+j*3.4; S.push([at(GEO(2.1,.12,2.9),x+1,y+.7,z+1.4,0,0,.0),[40,58,90]]); for(let k=0;k<3;k++) S.push([at(GEO(2.12,.02,.06),x+1,y+.77,z+.5+k*.95),[150,160,170]]); S.push([bg([x+.2,y,z+2.6],[x+.2,y+.7,z+2.6],.05,.05,4),[120,124,126]]); } mesh(S); }
    unit(9,y,-17.6,2.4,1.2,2.6); }

  // ---------- atrium: glass curtain wall on the quad, glass ridge roof ----------
  { block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); const FX=face('x',IX1), FZ=face('z',IZ1);
    // curtain walls over a dark interior with two floor edges inside
    bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,IZ0+.2,DOOR[0]-.2,.3,IE-.5,5,4,{warm:.18,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.3,IE-.5,6,4,{warm:.18,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.4,IE-.5,3,3,{warm:.25,fr:0}); glaze(FX,DOOR[0]+.2,DOOR[1]-.2,.2,3.2,3,1,{warm:.5,fr:0});
    glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,4,{warm:.18,fr:0});
    posts(FX,[IZ0+.2,-7.4,DOOR[0]-.1,DOOR[1]+.1,2.8,IZ1-.2],0,IE,.2,.42); posts(FZ,[BX1+.15,IX1-.2],0,IE,.2,.42); [4.6].forEach(y=>{ FX.bb(L,IZ0,IZ1,y-.12,y+.12,0,.45,WT); FZ.bb(L,BX1,IX1,y-.12,y+.12,0,.45,WT); });
    // eaves beam, team band
    FX.bb(L,IZ0-.3,IZ1+.3,IE-.5,IE+.1,0,.55,WT); FZ.bb(L,BX1,IX1+.3,IE-.5,IE+.1,0,.55,WT); trim(FX,IZ0,IZ1,IE+.4,.45);
    // glass ridge roof: panes on two slopes over a dark grid
    { const G=[],D=[],span=[IZ0-.3,IRZ,IZ1+.3]; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE), a=Math.atan2(IR-IE,zb-za)*(sd>0?1:-1), rows=Math.round(len/1.3), nx=Math.round((IX1-IX0+.6)/1.3);
        for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows, z=sd>0?IRZ+t*(zb-za):za+t*(zb-za), y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO((IX1-IX0+.6)/nx-.12,.1,len/rows-.12),IX0-.3+(i+.5)*(IX1-IX0+.6)/nx,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,R(i,j))),.3)]); }
        D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
      mesh(G,m.pane); add(H.merge(D),m.black); const S=[]; bb(S,IX0-.4,IX1+.4,IR-.05,IR+.35,IRZ-.25,IRZ+.25,WT); for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.1,.1,4),WT],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.1,.1,4),WT]); mesh(S);
      function R(i,j){ return (i*7+j*3)%13===0?4:3; } }
    // gable end of the glass roof on the sunlit face
    { const G=[]; const n=6; for(let k=0;k<n;k++){ const z0=IZ0+k*(IRZ-IZ0)/n, z1=IZ0+(k+1)*(IRZ-IZ0)/n, t=IE+(IR-IE)*((z1+z0)/2-IZ0)/(IRZ-IZ0); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } for(let k=0;k<8;k++){ const z0=IRZ+k*(IZ1-IRZ)/8, z1=IRZ+(k+1)*(IZ1-IRZ)/8, t=IR-(IR-IE)*((z1+z0)/2-IRZ)/(IZ1-IRZ); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } mesh(G,m.pane); }
    // entrance canopy and steps
    bx(IX1,IX1+3,3.4,3.75,DOOR[0]-1,DOOR[1]+1,m.slab); FX.bb(L,DOOR[0]-1.1,DOOR[1]+1.1,3.35,3.8,2.9,3.1,WT); [DOOR[0]-.7,DOOR[1]+.7].forEach(z=>add(cy(.13,.13,3.4,8),m.steel,IX1+2.7,1.7,z)); bx(IX1+.4,IX1+2.6,3.25,3.38,DOOR[0],DOOR[1],m.lamp);
    stairs(FX,DOOR[0]-1,DOOR[1]+1,0,2,.15,.8,[196,190,176]); }

  // ---------- clock tower: stone shaft, clock stage, open lantern, brass needle ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); const FX=face('x',TX1), FZ=face('z',TZ1), BXf=flip(face('x',TX0)), BZf=flip(face('z',TZ0));
    // shaft: a tall glazed slot up the middle of each face, corner piers
    [[FX,TZ0,TZ1,.05],[FZ,TX0,TX1,.05],[BXf,TZ0,TZ1,LH],[BZf,TX0,TX1,.05]].forEach(([F,a,b,y0])=>{ const c=(a+b)/2; glaze(F,c-1,c+1,Math.max(y0,5.4),TS-2,2,Math.round((TS-2-Math.max(y0,5.4))/2),{warm:.22,fr:0}); skin(F,a+.05,b-.05,y0,TS-.05,{...stone,holes:[[c-1.25,c+1.25,Math.max(y0,5.4)-.25,TS-1.75]]}); F.bb(L,c-1.4,c+1.4,TS-1.9,TS-1.6,0,.5,WT); F.bb(L,c-1.4,c+1.4,Math.max(y0,5.4)-.5,Math.max(y0,5.4)-.2,0,.55,WT); });
    [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>bb(L,x-.45,x+.45,0,TS,z-.45,z+.45,shade(STONE[2],.08)));
    // ground door on the quad side
    { const c=TCZ; FX.bb(L,c-1.6,c+1.6,0,4.2,0,.35,WT); glaze(FX,c-1.2,c+1.2,.1,3.9,2,2,{warm:.5,fr:0}); FX.bb(L,c-2,c+2,4.2,4.6,0,1.2,DK); lampAt(FX,c-2.4,3.4); }
    // cornice, team band, clock stage set slightly proud
    block(TX0-.35,TX1+.35,TZ0-.35,TZ1+.35,TS,TS+.6,m.slab); trim(face('x',TX1+.35),TZ0-.35,TZ1+.35,TS+.3,.3); trim(face('z',TZ1+.35),TX0-.35,TX1+.35,TS+.3,.3);
    block(TX0-.1,TX1+.1,TZ0-.1,TZ1+.1,TS+.6,TC,m.slab); const CX=face('x',TX1+.1), CZ=face('z',TZ1+.1);
    [[CX,TZ0,TZ1],[CZ,TX0,TX1],[flip(face('x',TX0-.1)),TZ0,TZ1],[flip(face('z',TZ0-.1)),TX0,TX1]].forEach(([F,a,b])=>skin(F,a-.05,b+.05,TS+.65,TC-.05,{...stone,holes:[[(a+b)/2-2.6,(a+b)/2+2.6,TS+.9,TC-.3]]}));
    const clock=(F,c,y,r)=>{ const D=[],K=[]; F.bb(D,c-r-.4,c+r+.4,y-r-.4,y+r+.4,-.05,.15,shade(STONE[1],.05)); mesh(D); const g=new THREE.CylinderGeometry(r+.18,r+.18,.24,28); const gd=new THREE.CylinderGeometry(r,r,.3,28);
      if(F.ax==='x'){ g.rotateZ(PI/2); gd.rotateZ(PI/2); add(g,m.yel,F.p+.2,y,c); add(gd,m.signW,F.p+.28,y,c); } else { g.rotateX(PI/2); gd.rotateX(PI/2); add(g,m.yel,c,y,F.p+.2); add(gd,m.signW,c,y,F.p+.28); }
      for(let i=0;i<12;i++){ const t=i/12*2*PI, l=i%3?.35:.6; F.bb(K,c+Math.sin(t)*(r-.45)-.09,c+Math.sin(t)*(r-.45)+.09,y+Math.cos(t)*(r-.45)-l/2,y+Math.cos(t)*(r-.45)+l/2,.42,.5,[30,32,34]); }
      F.bar(K,[c,y],[c+r*.42,y+r*.5],.18,.52,[30,32,34]); F.bar(K,[c,y],[c-r*.62,y+r*.18],.14,.54,[30,32,34]); mesh(K); };
    const cy0=(TS+.6+TC)/2; clock(CX,TCZ,cy0,2.3); clock(CZ,TCX,cy0,2.3); clock(flip(face('x',TX0-.1)),TCZ,cy0,2.3); clock(flip(face('z',TZ0-.1)),TCX,cy0,2.3);
    // lantern: four stone piers, glazed and lit between them, louvres above
    block(TX0-.3,TX1+.3,TZ0-.3,TZ1+.3,TC,TC+.5,m.slab); block(TX0+1.2,TX1-1.2,TZ0+1.2,TZ1-1.2,TC+.5,TL,m.black);
    [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>{ const sx=x===TX0?1:-1, sz=z===TZ0?1:-1; bx(Math.min(x,x+sx*1.6),Math.max(x,x+sx*1.6),TC+.5,TL,Math.min(z,z+sz*1.6),Math.max(z,z+sz*1.6),m.slab); });
    [[face('x',TX1-1.2),TZ0+1.6,TZ1-1.6],[face('z',TZ1-1.2),TX0+1.6,TX1-1.6],[flip(face('x',TX0+1.2)),TZ0+1.6,TZ1-1.6],[flip(face('z',TZ0+1.2)),TX0+1.6,TX1-1.6]].forEach(([F,a,b])=>{ glaze(F,a,b,TC+.6,TC+3.2,3,2,{warm:.7,fr:0,d:.1}); for(let y=TC+3.4;y<TL-.2;y+=.36) F.bb(L,a,b,y,y+.18,.15,.9,[196,190,176]); });
    { const P=[]; [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>{ const sx=x===TX0?1:-1, sz=z===TZ0?1:-1; [[x+sx*.8,z,'z'],[x,z+sz*.8,'x']].forEach(([px,pz,ax])=>{ for(let j=0;j<Math.round((TL-TC-.5)/1.5);j++) ax==='z'?bb(P,px-.82,px+.82,TC+.55+j*1.5,TC+.5+(j+1)*1.5-.06,pz-.08,pz+.08,shade(pick(STONE),.15)):bb(P,px-.08,px+.08,TC+.55+j*1.5,TC+.5+(j+1)*1.5-.06,pz-.82,pz+.82,shade(pick(STONE),.15)); }); }); mesh(P); }
    // crown: two setbacks and a brass needle with a ball
    block(TX0-.25,TX1+.25,TZ0-.25,TZ1+.25,TL,TL+.7,m.slab); block(TX0+1,TX1-1,TZ0+1,TZ1-1,TL+.7,TL+2.6,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,TL+.7,TL+2.55,stone); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,TL+.7,TL+2.55,stone);
    block(TX0+2.1,TX1-2.1,TZ0+2.1,TZ1-2.1,TL+2.6,TL+3.8,m.slab); trim(face('x',TX1-1),TZ0+1,TZ1-1,TL+2.2,.3);
    { const N=[]; N.push([at(cy(.06,.34,SPIRE-TL-3.8,10),TCX,(SPIRE+TL+3.8)/2,TCZ),BRASS]); [TL+5,TL+7.5].forEach(y=>N.push([at(cy(.42,.42,.2,10),TCX,y,TCZ),BRASS])); mesh(N,m.any); add(new THREE.SphereGeometry(.42,10,8),m.yel,TCX,SPIRE+.2,TCZ); } }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(IX1+3,19.6,DOOR[0]-.8,DOOR[1]+.8); path(BX1+.2,IX1+3,12.4,14.6); path(14.6,17,DOOR[1]+.8,12.4); path(BX1+.2,14.6,12.4,14.6);
    // low stone edging round the lawns and three lamp posts
    [[14.6,19.6,DOOR[1]+.8],[BX1,14.6,12.2]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,[200,194,180]));
    mesh(S); [[18.8,-7],[18.8,4.6],[11,16.8]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO2(.7,.22,.7),m.dark,x,4.5,z); add(GEO2(.5,.1,.5),m.lamp,x,4.36,z); });
    function GEO2(a,b,c){ return GEO(a,b,c); } }

  mesh(L); mesh(Q,m.sign);
  tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[8.4,6.6],[13.6,-11.6]]);
},

// 1: slabs and footings, the tower core starting, first columns of the big hall, stone panels on pallets
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.4,m.slab); block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab);
  block(TX0+.8,TX1-.8,TZ0+.8,TZ1-.8,.6,6.4,m.slab); skin(face('x',TX1-.8),TZ0+.85,TZ1-.85,.6,6.4,conc); skin(face('z',TZ1-.8),TX0+.85,TX1-.85,.6,6.4,conc);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH0,{nx:4,nz:6,floors:2,upto:.45});
  const L=[]; for(let i=0;i<8;i++) bb(L,0,8,.3+(i>>1)*.4,.65+(i>>1)*.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[2,-2],[5,-2],[2,2]].forEach(([x,z])=>{ bb(L,x-1.2,x+1.2,.3,.45,z-1.2,z+1.2,[176,140,90]); for(let k=0;k<4;k++) bb(L,x-1.1,x+1.1,.45+k*.28,.7+k*.28,z-1.1,z+1.1,shade(pick(STONE),.1)); });
  [[BX1-.3,BZ1-.3],[BX0+.3,BZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); mesh(L); siteboard(17.6,6,0);
},

// 2: the tower core climbs, the halls' stepped frames, the atrium and library framed, scaffold on the small hall
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER,add,cy,lattice}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any}, stone={tw:2.3,th:1.5,cols:STONE,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.4,m.slab); block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab);
  // tower core to the clock stage, yellow climbing form on top
  block(TX0+.8,TX1-.8,TZ0+.8,TZ1-.8,0,TS-3,m.slab); skin(face('x',TX1-.8),TZ0+.85,TZ1-.85,.05,TS-3,conc); skin(face('z',TZ1-.8),TX0+.85,TX1-.85,.05,TS-3,conc);
  { const L=[]; bb(L,TX0+.5,TX1-.5,TS-3,TS-.4,TZ0+.5,TZ1-.5,[222,160,38]); bb(L,TX0+.3,TX1-.3,TS-3.4,TS-3,TZ0+.3,TZ1-.3,[60,64,66]); for(let i=0;i<4;i++) [TZ0+.4,TZ1-.4].forEach(z=>bb(L,TX0+.6+i*1.95,TX0+.8+i*1.95,TS-3,TS-.2,z-.12,z+.12,[60,60,60])); mesh(L); }
  // stepped frames: columns follow the treads, beams at each tread
  const L=[],c=()=>shade(pick(PRIMER),.2);
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; [xa+.2,xb-.2].forEach(x=>{ for(let z=AZ0+.3;z<=AZ1-.2;z+=(AZ1-AZ0-.6)/4) bb(L,x-.2,x+.2,.5,h,z-.2,z+.2,c()); }); [AZ0+.3,AZ1-.3].forEach(z=>bb(L,xa,xb,h-.45,h,z-.16,z+.16,c())); for(let k=0;k<5;k++) bb(L,xb-.4-k*(aw-.4)/4,xb-.2-k*(aw-.4)/4,h-.4,h-.05,AZ0+.3,AZ1-.3,c()); bb(L,xa+.2,xb-.2,4.6,4.9,AZ0+.3,AZ1-.3,shade([168,166,160],.1)); }
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; [za+.2,zb-.2].forEach(z=>{ for(let x=BX0+.3;x<=BX1-.2;x+=(BX1-BX0-.6)/6) bb(L,x-.2,x+.2,.4,h,z-.2,z+.2,c()); }); [BX0+.3,BX1-.3].forEach(x=>bb(L,x-.16,x+.16,h-.45,h,za,zb,c())); }
  mesh(L);
  steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2}); steelframe(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:5,nz:3,floors:3});
  // first stone panels on the big hall's front, scaffold on the small hall
  skin(face('z',AZ1),AX0+.05,AX1-.05,.05,4.6,stone); scaffold(face('z',BZ1),BX0+.3,BX1-.3,BH0-.6); siteboard(17.6,6,0);
},

// 3: halls roofed except the top tread of the big hall, atrium glazing going in, tower up to the lantern with no clock faces or needle
build3(H){
  const {m,block,face,skin,STEEL,siteboard,steelframe,scaffold,glaze,mesh,bb,shade,pick,roof,flat,trim,PRIMER}=H, stone={tw:2.3,th:1.5,cols:STONE,mt:m.any};
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; if(i<AN-1){ block(xa,xb,AZ0,AZ1,0,h,m.slab); roof([xb+.35,h+.05,AZ0-.35],[0,0,AZ1-AZ0+.7],[-(aw+.05),.5,0],m.sheetZ,1.4,1.7); } else { block(xa,xb,AZ0,AZ1,0,h-ADH,m.slab); steelframe(xa+.2,xb-.2,AZ0+.3,AZ1-.3,h,{nx:2,nz:4,floors:1,brace:0}); } }
  skin(face('z',AZ1),AX0+aw+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,top:x=>ah(x)+.2}); trim(face('z',AZ1),AX0+aw,AX1,AH0-1.2,.6);
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab); roof([BX0-.35,h+.05,zb+.35],[BX1-BX0+.7,0,0],[0,.5,-(bw+.05)],m.sheetX,1.4,1.7); }
  skin(face('z',BZ1),BX0+.05,BX1-.05,.05,BH0+.15,stone); skin(face('x',BX1),BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,holes:[[BZ0+1.1,BZ1-1.1,0,BH0-.9]],top:z=>bh(z)+.2}); face('x',BX1).bx(BZ0+1.1,BZ1-1.1,.05,BH0-.9,-.1,.05,m.black);
  block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); skin(face('z',LZ1),LX0+.05,LX1-.05,IE,LH-.05,stone); flat(LX0,LX1,LZ0,LZ1,LH,{p:.9,o:.3});
  // atrium: frame, half the glass on the quad face, roof bare frame
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0}); glaze(face('x',IX1-.3),IZ0+.4,DOOR[0],.4,IE-.6,5,4,{warm:.1});
  { const L=[]; for(let x=IX0+.3;x<=IX1;x+=3.2) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([a,b])=>L.push([H.bg([x,IE,a],[x,IR,b],.14,.14,4),shade(pick(PRIMER),.2)])); bb(L,IX0,IX1,IR-.2,IR+.15,IRZ-.2,IRZ+.2,PRIMER[0]); mesh(L); }
  // tower: shaft clad, clock stage built with empty dial openings, lantern piers, scaffold up the quad face
  block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); skin(face('x',TX1),TZ0+.05,TZ1-.05,.05,TS-.05,stone); skin(face('z',TZ1),TX0+.05,TX1-.05,IE,TS-.05,stone);
  block(TX0-.1,TX1+.1,TZ0-.1,TZ1+.1,TS,TC,m.slab); skin(face('x',TX1+.1),TZ0-.05,TZ1+.05,TS+.05,TC-.05,{...stone,holes:[[TCZ-2.6,TCZ+2.6,TS+.9,TC-.3]]}); face('x',TX1+.1).bx(TCZ-2.6,TCZ+2.6,TS+.9,TC-.3,-.1,.05,m.black); skin(face('z',TZ1+.1),TX0-.05,TX1+.05,TS+.05,TC-.05,{...stone,holes:[[TCX-2.6,TCX+2.6,TS+.9,TC-.3]]}); face('z',TZ1+.1).bx(TCX-2.6,TCX+2.6,TS+.9,TC-.3,-.1,.05,m.black);
  [[TX0,TZ0],[TX1,TZ0],[TX0,TZ1],[TX1,TZ1]].forEach(([x,z])=>{ const sx=x===TX0?1:-1, sz=z===TZ0?1:-1; H.bx(Math.min(x,x+sx*1.6),Math.max(x,x+sx*1.6),TC,TL-1.5,Math.min(z,z+sz*1.6),Math.max(z,z+sz*1.6),m.slab); });
  scaffold(face('z',TZ1),TX0+.2,TX1-.2,TC-.5); siteboard(17.6,6,0);
},

// 1: hit: hall roofs gone, the atrium glass blown out to its frame, tower torn open above the clock stage
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,THREE,add,PI,GEO}=H;
  scorch(AX0,20,AZ0,BZ1);
  const BS=[[148,142,130],[128,122,112],[160,154,140],[112,106,98]];
  broken(face('z',AZ1),AX0,AX1,x=>ah(x)-2-Math.abs(x+12)*.25,{cols:BS,t:.6}); broken(face('x',AX0+.6),AZ0,AZ1,s=>15,{cols:BS}); broken(face('z',AZ0+.6),AX0,AX1,x=>ah(x)-1,{cols:BS});
  broken(face('z',BZ1),BX0,BX1,x=>5.6-Math.abs(x+6)*.12,{cols:BS,t:.6}); broken(face('x',BX1),BZ0,BZ1,z=>z>13?3:8-Math.abs(z-10)*.6,{cols:BS}); broken(face('x',BX0+.6),BZ0,BZ1,z=>9,{cols:BS});
  broken(face('z',LZ1),LX0,LX1,x=>12-Math.abs(x-4)*.4,{cols:BS}); broken(face('z',LZ0+.6),LX0,LX1,x=>14,{cols:BS});
  // atrium: bent frame only
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  // tower: shaft standing, ragged above the clock stage, one dial still on the quad face, the lantern fallen in pieces
  block(TX0,TX1,TZ0,TZ1,0,TS-4,m.dark); broken(face('x',TX1),TZ0,TZ1,s=>TS+2-Math.abs(s-TCZ)*.9,{cols:BS,t:.6}); broken(face('z',TZ1),TX0,TX1,s=>TS-1.5-Math.abs(s-TCX)*.7,{cols:BS,t:.6}); broken(face('x',TX0+.6),TZ0,TZ1,s=>TS+3,{cols:BS}); broken(face('z',TZ0+.6),TX0,TX1,s=>TS+3.5,{cols:BS});
  { const g=new THREE.CylinderGeometry(2.3,2.3,.3,28); g.rotateZ(PI/2); add(g,m.dark,TX1+.25,TS-2.4,TCZ); const K=[]; for(let i=0;i<12;i+=3){ const t=i/12*2*PI; K.push([at(GEO(.2,.5,.18),TX1+.42,TS-2.4+Math.cos(t)*1.85,TCZ+Math.sin(t)*1.85),[200,196,186]]); } mesh(K); }
  const L=[]; for(let k=0;k<3;k++) L.push([at(GEO(1.6,4.2,1.6),14.6+k*1.9,.8,TZ1+2.4+k*1.8,0,.4*k,1.35),shade(pick(BS),.1)]); L.push([bg([18.6,.3,TZ1+1.5],[19.4,.6,TZ1+10],.25,.05,8),BRASS]);
  // charred hall treads
  for(let i=0;i<AN-1;i++){ const xb=AX1-i*aw; for(let j=0;j<5;j++) if((i+j)%3) L.push([at(GEO(aw-.8,.3,3.6),xb-aw/2,AH0+i*ADH-3-j*.4,AZ0+2.5+j*4.4,H.J(.2),0,H.J(.2)),shade([92,88,84],.2)]); }
  mesh(L); trim(face('x',TX1),TZ0+.3,TZ0+3.5,22,.3);
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5.5,230,{ember:.1}); rubble(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,3.4,150,{ember:.08}); rubble(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,4,110); rubble(IX0+.4,IX1-.4,IZ0+.4,IZ1-.4,1.8,80,{ember:.06});
},

// 2: low heap; the tower stump and a clock dial lying on top
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,GEO,THREE,PI,add}=H;
  scorch(AX0,20,AZ0,BZ1);
  broken(face('x',AX0+.6),AZ0,AZ1,s=>3.6); broken(face('z',AZ0+.6),AX0,TX1,s=>s>TX0?10-Math.abs(s-TCX)*.6:3); broken(face('x',TX1),TZ0,TZ1,s=>10-Math.abs(s-TCZ)*.8,{t:.6}); broken(face('z',TZ1),TX0,TX1,s=>9-Math.abs(s-TCX)*.6,{t:.6}); block(TX0+.6,TX1-.6,TZ0+.6,TZ1-.6,0,6.5,m.dark);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.6,260); rubble(BX0,BX1,BZ0,BZ1,2.6,170); rubble(LX0,LX1,LZ0,LZ1,3,120); rubble(IX0,IX1,IZ0,IZ1,1.6,90);
  { const g=H.group(TCX-1.5,2.6,TZ1+2.6); g.rotation.set(-.3,.4,.15); const d=new THREE.CylinderGeometry(2.3,2.3,.3,28); add(d,m.signW,0,0,0,g); const r=new THREE.CylinderGeometry(2.48,2.48,.24,28); add(r,m.dark,0,-.05,0,g); const K=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; K.push([at(GEO(.18,.08,i%3?.35:.6),Math.sin(t)*1.85,.17,Math.cos(t)*1.85,0,t,0),[30,32,34]]); } K.push([at(GEO(.16,.08,1.4),.3,.19,.5,0,.6,0),[30,32,34]]); add(H.merge(K),m.any,0,0,0,g); }
}});
}
