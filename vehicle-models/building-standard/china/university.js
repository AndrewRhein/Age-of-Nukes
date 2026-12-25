// Chinese university (cn-university), 4 × 4 tiles: the same plan as `university`. Kept: clock tower on the sunlit corner, two lecture
// halls whose roofs step up like the seating inside, glass-roofed atrium between them, library with solar panels, small quad.
// Chinese: every tread is a sweep of ochre tiles with a ridge roof on the top one, the clock tower is grey brick with a tiled eave under the
// dials, an open red-columned lantern and a tiled hat, white rendered walls, red window frames, a gate frame reading 大学, lions.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=9.3, ADH=2.75, AN=4;    // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=6.8, BDH=2.5, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.2, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=16;                 // library block
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31, TC=36.4, TL=41.6; // tower: shaft top, clock stage top, lantern top
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, SPIRE=55;
const DOOR=[-4.6,-.4];                                           // atrium doors on the sunlit face

const STONE=[[232,229,219],[224,221,211],[240,237,228],[228,224,213],[218,215,205]], PIER=[[150,152,148],[138,141,138],[160,161,156]];
const DK=[52,60,66], LT=[255,226,160], WT=[226,222,212], BRASS=[186,150,80], RISE=.85;                                     // rise of each tiled tread
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:(L,a,b,w,d,q)=>{ const T=[]; F.bar(T,a,b,w,d,q); T.forEach(([g,c])=>{ F.ax==='x'?g.translate(-d-.0,0,0):g.translate(0,0,-d); L.push([g,c]); }); }});
// tread heights of the two halls
const aw=(AX1-AX0)/AN, ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw)));
const bw=(BZ1-BZ0)/BN, bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
// wall tops follow the slope of the tiles
const at0=x=>{ const u=Math.max(0,(AX1-x)/aw); return ah(x)+(u<AN-1?RISE*(u%1)*.9:0); }, bt0=z=>{ const u=Math.max(0,(BZ1-z)/bw); return bh(z)+(u<BN-1?RISE*(u%1)*.9:0); };
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GOLD_TILE}; return {
  big:{x0:AX0,x1:AX0+aw,z0:AZ0,z1:AZ1,y:AH0+ADH*(AN-1),h:2.1,over:.75,flare:.2,lift:.9,tg:.45,ins:2.0,kind:'hipgable',ax:'z',tw:.9,th:.9,...g},
  small:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ0+bw,y:BH0+BDH*(BN-1),h:2.1,over:.75,flare:.2,lift:.9,tg:.45,ins:2.0,kind:'hipgable',ax:'x',tw:.9,th:.9,...g},
  lib:{x0:LX0,x1:LX1-.2,z0:LZ0,z1:LZ1,y:LH,h:1.3,run:1.2,over:.8,flare:.15,lift:.7,kind:'skirt',tw:.9,th:.9,...g},
  tier:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:29.3,h:2.1,run:.1,over:1.35,flare:.2,lift:.8,kind:'skirt',deck:0,tw:.9,th:.9,...g},
  hat:{x0:TX0+.2,x1:TX1-.2,z0:TZ0+.2,z1:TZ1-.2,y:TL+.4,h:4.6,over:1.45,flare:.2,lift:1.2,kind:'hip',tw:.9,th:.9,...g}}; };
// the lower treads: long tiled slopes leaning on the riser behind them
const treadA=(C,H,i,o={})=>C.pent(H.face('x',AX1-(i+1)*aw),AZ0-.45,AZ1+.45,AH0+i*ADH+.05,aw+.45,{h:RISE,cols:C.GOLD_TILE,tw:.9,th:1.0,lift:.45,...o});
const treadB=(C,H,i,o={})=>C.pent(H.face('z',BZ1-(i+1)*bw),BX0-.45,BX1+.45,BH0+i*BDH+.05,bw+.45,{h:RISE,cols:C.GOLD_TILE,tw:.9,th:1.0,lift:.45,...o});

registerBuilding({ id:'cn-university', name:'Chinese University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const CK=CN(H), RF=roofs(CK), RD=CK.RED[0];
  const {skin,STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,unit,mesh,GEO,block,pipe,stairs,tufts}=H;
  const stone={tw:2.1,th:1.4,cols:STONE,mt:m.any}, brk={len:1.4,h:.62};
  // granite foot along a wall
  const foot=(F,a,b)=>{ const n=Math.round((b-a)/1.6); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,0,1.1,0,.32,shade(pick(CK.GRANITE),.12)); };
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // narrow tall windows between stone fins
  const slits=(F,a,b,y0,top,step=3,w=1.0)=>{ const hs=[]; for(let s=a+step/2;s<b-1;s+=step){ const t=top(s)-1.6; if(t-y0<2) continue; glaze(F,s-w/2,s+w/2,y0,t,1,Math.max(1,Math.round((t-y0)/2.2)),{warm:.2,fr:0}); hs.push([s-w/2-.2,s+w/2+.2,y0-.2,t+.2]); F.bb(L,s-w/2-.3,s+w/2+.3,y0-.4,y0-.15,0,.45,WT); [-1,1].forEach(o=>F.bb(L,s+o*(w/2+.1)-.11,s+o*(w/2+.1)+.11,y0-.15,t+.1,.05,.36,shade(RD,.12))); F.bb(L,s-w/2-.3,s+w/2+.3,t,t+.25,.05,.42,shade(RD,.12)); for(let y=y0+2.2;y<t-1;y+=2.2) F.bb(L,s-w/2,s+w/2,y-.09,y+.09,.05,.3,shade(RD,.12)); } return hs; };

  // ---------- big lecture hall: stone walls, tiled roof stepping up in treads with clerestory glass in each riser, a ridge roof on the top one ----------
  { for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; block(xa,xb,AZ0,AZ1,0,h,m.slab);
      if(i<AN-1){ treadA(CK,H,i); const F=face('x',xa); glaze(F,AZ0+.5,AZ1-.5,h+RISE+.45,h+ADH-.15,Math.round((AZ1-AZ0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,AZ0,AZ1,h+RISE+.2,h+RISE+.45,0,.3,shade(RD,.1)); for(let z=AZ0+.5;z<=AZ1;z+=3.28) F.bb(L,z-.13,z+.13,h+RISE+.4,h+ADH,0,.3,shade(RD,.12)); } }
    CK.tileroof(RF.big);
    const FZ=face('z',AZ1), BXf=flip(face('x',AX0)), BZf=flip(face('z',AZ0)), top=at0;
    const hs=slits(FZ,AX0,AX1,2.2,top,3.4); skin(FZ,AX0+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,holes:hs,top}); skin(BZf,AX0+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,top});
    skin(BXf,AZ0+.05,AZ1-.05,.05,AH0+ADH*(AN-1)+.2,stone);
    for(let x=AX0+.2;x<AX1;x+=3.4) FZ.bb(L,x-.3,x+.3,0,ah(x+.4)+.05,0,.6,shade(pick(PIER),.12)); foot(FZ,AX0,AX1);
    pipe(L,[[AX1-.6,AH0,AZ1+.45],[AX1-.6,.2,AZ1+.45]],.13,WT); pipe(L,[[AX0+.6,AH0+ADH*(AN-1),AZ1+.45],[AX0+.6,.2,AZ1+.45]],.13,WT); }

  // ---------- small lecture hall: rakes up away from the quad, risers face the shaded side, foyer on the sunlit end ----------
  { for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab);
      if(i<BN-1){ treadB(CK,H,i,{band:i===0?1:0}); const F=face('z',za); glaze(F,BX0+.5,BX1-.5,h+RISE+.45,h+BDH-.15,Math.round((BX1-BX0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,BX0,BX1,h+RISE+.2,h+RISE+.45,0,.3,shade(RD,.1)); for(let x=BX0+.5;x<=BX1;x+=3.37) F.bb(L,x-.13,x+.13,h+RISE+.4,h+BDH,0,.3,shade(RD,.12)); } }
    CK.tileroof({...RF.small,band:0});
    const FZ=face('z',BZ1), FX=face('x',BX1), BXf=flip(face('x',BX0)), top=bt0;
    // long front: grey stone fins and tall red-framed slits
    const hs=slits(FZ,BX0,BX1,1.8,()=>BH0,3.5); skin(FZ,BX0+.05,BX1-.05,.05,BH0,{...stone,holes:hs}); for(let x=BX0+.25;x<BX1;x+=3.5) FZ.bb(L,x-.3,x+.3,0,BH0-.1,0,.6,shade(pick(PIER),.12)); foot(FZ,BX0,BX1);
    // foyer: tall glass on the sunlit end, stepped stone side
    glaze(FX,BZ0+1.4,BZ1-1.4,.3,BH0-1.2,7,3,{warm:.3}); [BZ0+1.3,9.95,13.5,17.05,BZ1-1.3].forEach(s=>FX.bb(L,s-.2,s+.2,0,BH0-.9,0,.4,shade(RD,.12))); [2.3,4.2].forEach(y=>FX.bb(L,BZ0+1.3,BZ1-1.3,y-.09,y+.09,.05,.32,shade(RD,.12))); skin(FX,BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,holes:[[BZ0+1.1,BZ1-1.1,0,BH0-.9]],top});
    CK.pent(FX,BZ0+.9,BZ1-.9,BH0-1.6,2.6,{h:1.1,cols:CK.GOLD_TILE,band:1}); CK.pillars([9.4,13.5,17.6].map(z=>[BX1+2.05,z]),0,BH0-1.5,.28); bb(L,BX1+1.85,BX1+2.25,BH0-2.1,BH0-1.6,BZ0+1.2,BZ1-1.2,shade([84,104,88],.1));
    skin(BXf,BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,top});
    pipe(L,[[BX1+.45,BH0,BZ1-.5],[BX1+.45,.2,BZ1-.5]],.13,WT); lampAt(FX,BZ0+.6,4.6); }

  // ---------- library block behind the atrium: tall reading-room windows above the atrium roof ----------
  { block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const FZ=face('z',LZ1), BZf=flip(face('z',LZ0));
    const hs=slits(FZ,LX0,LX1,IR+.6,()=>LH,2.6,1.2); skin(FZ,LX0+.05,LX1-.05,IE,LH-.05,{...stone,holes:hs}); const hb=slits(BZf,LX0,LX1,2,()=>LH,2.6,1.2); skin(BZf,LX0+.05,LX1-.05,.05,LH-.05,{...stone,holes:hb});
    CK.hsign(FZ,4.8,12.5,'图书馆',{size:1.7}); const y=CK.tileroof(RF.lib).top;
    // solar on the library roof, units
    { const S=[]; for(let i=0;i<5;i++) for(let j=0;j<2;j++){ if(i===4&&j===0) continue; const x=LX0+1.2+i*2.3, z=LZ0+1.4+j*3.4; S.push([at(GEO(2.1,.12,2.9),x+1,y+.7,z+1.4,0,0,.0),[40,58,90]]); for(let k=0;k<3;k++) S.push([at(GEO(2.12,.02,.06),x+1,y+.77,z+.5+k*.95),[150,160,170]]); S.push([bg([x+.2,y,z+2.6],[x+.2,y+.7,z+2.6],.05,.05,4),[120,124,126]]); } mesh(S); }
    unit(9.6,y,-17.2,2.0,1.2,2.2); }

  // ---------- atrium: glass curtain wall on the quad, glass ridge roof ----------
  { block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); const FX=face('x',IX1), FZ=face('z',IZ1);
    // curtain walls over a dark interior with two floor edges inside
    bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,IZ0+.2,DOOR[0]-.2,.3,IE-.5,5,4,{warm:.18,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.3,IE-.5,6,4,{warm:.18,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.4,IE-.5,3,3,{warm:.25,fr:0}); glaze(FX,DOOR[0]+.2,DOOR[1]-.2,.2,3.2,3,1,{warm:.5,fr:0});
    glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,4,{warm:.18,fr:0});
    [IZ0+.25,-9.2,-7.4,DOOR[0]-.1,DOOR[1]+.1,2.8,4.9,IZ1-.25].forEach(s=>FX.bb(L,s-.22,s+.22,0,IE,0,.42,shade(RD,.12))); [BX1+.2,10.5,IX1-.25].forEach(s=>FZ.bb(L,s-.22,s+.22,0,IE,0,.42,shade(RD,.12))); [2.5,4.6,7].forEach(y=>{ FX.bb(L,IZ0,IZ1,y-.1,y+.1,0,.36,shade(RD,.12)); FZ.bb(L,BX1,IX1,y-.1,y+.1,0,.36,shade(RD,.12)); });
    // tiled eave on the sunlit front, a plain beam round the corner
    CK.pent(FX,IZ0+.1,IZ1+.1,IE-.35,1.25,{h:.75,cols:CK.GOLD_TILE,band:1,tw:.9}); FZ.bb(L,BX1,IX1+.3,IE-.5,IE+.1,0,.55,WT);
    // glass ridge roof: panes on two slopes over a dark grid
    { const G=[],D=[],span=[IZ0-.3,IRZ,IZ1+.3]; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE), a=Math.atan2(IR-IE,zb-za)*(sd>0?1:-1), rows=Math.round(len/1.3), nx=Math.round((IX1-IX0+.6)/1.3);
        for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows, z=sd>0?IRZ+t*(zb-za):za+t*(zb-za), y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO((IX1-IX0+.6)/nx-.12,.1,len/rows-.12),IX0-.3+(i+.5)*(IX1-IX0+.6)/nx,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,R(i,j))),.3)]); }
        D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
      mesh(G,m.pane); add(H.merge(D),m.black); const S=[]; for(let x=IX0-.4;x<IX1+.3;x+=1) bb(S,x+.02,x+.98,IR-.05,IR+.45,IRZ-.28,IRZ+.28,shade(CK.GOLD_TILE[2],.2)); bb(S,IX1+.1,IX1+.7,IR,IR+1.2,IRZ-.3,IRZ+.3,CK.GOLD_TILE[2]); bb(S,IX1-.2,IX1+.4,IR+1.0,IR+1.5,IRZ-.24,IRZ+.24,CK.GOLD_TILE[2]); { const v=face('x',IX1-.05); v.bar(S,[IZ0-.35,IE+.15],[IRZ,IR+.2],.5,.55,RD); v.bar(S,[IRZ,IR+.2],[IZ1+.35,IE+.15],.5,.55,RD); } for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.12,.12,4),shade(RD,.12)],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.12,.12,4),shade(RD,.12)]); mesh(S);
      function R(i,j){ return (i*7+j*3)%13===0?4:3; } }
    // gable end of the glass roof on the sunlit face
    { const G=[]; const n=6; for(let k=0;k<n;k++){ const z0=IZ0+k*(IRZ-IZ0)/n, z1=IZ0+(k+1)*(IRZ-IZ0)/n, t=IE+(IR-IE)*((z1+z0)/2-IZ0)/(IRZ-IZ0); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } for(let k=0;k<8;k++){ const z0=IRZ+k*(IZ1-IRZ)/8, z1=IRZ+(k+1)*(IZ1-IRZ)/8, t=IR-(IR-IE)*((z1+z0)/2-IRZ)/(IZ1-IRZ); G.push([at(GEO(.1,t-IE-.2,(z1-z0)-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); } mesh(G,m.pane); }
    // gate frame over the steps: red posts, painted beams, 大学 (university), a tiled roof; lions either side of the path
    CK.paifang(face('x',IX1+1.4),-6.7,1.7,5.7,{d:1.3,text:'大学',cols:CK.GOLD_TILE,over:.95,r:.42,rh:1.3}); CK.lions(face('x',IX1+2.7),[-6.1,1.1],1.5,{k:1.1});
    stairs(FX,DOOR[0]-1,DOOR[1]+1,0,2,.15,.8,[196,190,176]); }

  // ---------- clock tower: stone shaft, clock stage, open lantern, brass needle ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); const FX=face('x',TX1), FZ=face('z',TZ1), BXf=flip(face('x',TX0)), BZf=flip(face('z',TZ0));
    // shaft: a tall red-framed glazed slot up the middle of each brick face, pale corner piers
    [[FX,TZ0,TZ1,.05],[FZ,TX0,TX1,.05],[BXf,TZ0,TZ1,LH],[BZf,TX0,TX1,.05]].forEach(([F,a,b,y0])=>{ const c=(a+b)/2; glaze(F,c-1,c+1,Math.max(y0,5.4),TS-3.4,2,Math.round((TS-3.4-Math.max(y0,5.4))/2),{warm:.22,fr:0}); CK.wall(F,a+.05,b-.05,y0,TS-1.6,'greybrick',{...brk,holes:[[c-1.25,c+1.25,Math.max(y0,5.4)-.25,TS-3.15]]}); [-1.12,0,1.12].forEach(o=>F.bb(L,c+o-.13,c+o+.13,Math.max(y0,5.4),TS-3.3,.05,.4,shade(RD,.12))); for(let y=Math.max(y0,5.4)+3.6;y<TS-5;y+=3.7) F.bb(L,c-1.1,c+1.1,y-.3,y+.3,.05,.34,shade(RD,.14)); F.bb(L,c-1.4,c+1.4,TS-3.4,TS-3.1,0,.5,WT); F.bb(L,c-1.4,c+1.4,Math.max(y0,5.4)-.5,Math.max(y0,5.4)-.2,0,.55,WT); });
    [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>{ for(let y=0;y<TS-2;y+=2.05) bb(L,x-.45,x+.45,y+.03,Math.min(TS-1.8,y+2.02),z-.45,z+.45,shade(pick(STONE),.1)); });
    // ground door on the quad side
    { const c=TCZ; CK.reddoors(FX,c,2.4,3.0); CK.pent(FX,c-2.2,c+2.2,3.7,1.3,{h:.6,cols:CK.GOLD_TILE,tw:.7,th:.6}); lampAt(FX,c-2.6,3.0); }
    // tiled eave, then the clock stage set slightly proud
    CK.tileroof(RF.tier);
    block(TX0-.1,TX1+.1,TZ0-.1,TZ1+.1,TS,TS+.6,m.slab);
    block(TX0-.1,TX1+.1,TZ0-.1,TZ1+.1,TS+.6,TC,m.slab); const CX=face('x',TX1+.1), CZ=face('z',TZ1+.1);
    [[CX,TZ0,TZ1],[CZ,TX0,TX1],[flip(face('x',TX0-.1)),TZ0,TZ1],[flip(face('z',TZ0-.1)),TX0,TX1]].forEach(([F,a,b])=>skin(F,a-.05,b+.05,TS+.65,TC-.05,{...stone,holes:[[(a+b)/2-2.6,(a+b)/2+2.6,TS+.9,TC-.3]]})); [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>bb(L,x-.3,x+.3,TS+.6,TC,z-.3,z+.3,shade(RD,.1)));
    const clock=(F,c,y,r)=>{ const D=[],K=[]; F.bb(D,c-r-.4,c+r+.4,y-r-.4,y+r+.4,-.05,.15,shade(STONE[1],.05)); mesh(D); const g=new THREE.CylinderGeometry(r+.18,r+.18,.24,28); const gd=new THREE.CylinderGeometry(r,r,.3,28);
      if(F.ax==='x'){ g.rotateZ(PI/2); gd.rotateZ(PI/2); add(g,m.yel,F.p+.2,y,c); add(gd,m.signW,F.p+.28,y,c); } else { g.rotateX(PI/2); gd.rotateX(PI/2); add(g,m.yel,c,y,F.p+.2); add(gd,m.signW,c,y,F.p+.28); }
      for(let i=0;i<12;i++){ const t=i/12*2*PI, l=i%3?.35:.6; F.bb(K,c+Math.sin(t)*(r-.45)-.09,c+Math.sin(t)*(r-.45)+.09,y+Math.cos(t)*(r-.45)-l/2,y+Math.cos(t)*(r-.45)+l/2,.42,.5,[30,32,34]); }
      F.bar(K,[c,y],[c+r*.42,y+r*.5],.18,.52,[30,32,34]); F.bar(K,[c,y],[c-r*.62,y+r*.18],.14,.54,[30,32,34]); mesh(K); };
    const cy0=(TS+.6+TC)/2; clock(CX,TCZ,cy0,2.3); clock(CZ,TCX,cy0,2.3); clock(flip(face('x',TX0-.1)),TCZ,cy0,2.3); clock(flip(face('z',TZ0-.1)),TCX,cy0,2.3);
    // lantern: an open gallery of red columns round a lit lattice room, under the tiled hat
    block(TX0-.3,TX1+.3,TZ0-.3,TZ1+.3,TC,TC+.5,m.slab); block(TX0+1.4,TX1-1.4,TZ0+1.4,TZ1-1.4,TC+.5,TL+.6,m.black);
    { const P=[],a=[TX0+.45,TX0+2.65,TX1-2.65,TX1-.45],b=[TZ0+.45,TZ0+2.65,TZ1-2.65,TZ1-.45]; a.forEach((x,i)=>b.forEach((z,j)=>{ if(i%3===0||j%3===0) P.push([x,z]); })); CK.pillars(P,TC+.5,TL+.4,.27); }
    [[face('x',TX1-1.4),TZ0+1.5,TZ1-1.5],[face('z',TZ1-1.4),TX0+1.5,TX1-1.5],[flip(face('x',TX0+1.4)),TZ0+1.5,TZ1-1.5],[flip(face('z',TZ0+1.4)),TX0+1.5,TX1-1.5]].forEach(([F,a,b])=>CK.latwin(F,a+.1,b-.1,TC+.6,TL-.4,{nx:4,ny:3,warm:.7}));
    [[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]].forEach(([F,a,b])=>{ [TC+.75,TC+1.45].forEach(y=>F.bb(L,a+.4,b-.4,y,y+.14,-.55,-.4,shade(RD,.12))); for(let s=a+.6;s<b-.5;s+=.55) F.bb(L,s,s+.12,TC+.5,TC+1.5,-.54,-.42,shade(RD,.12)); CK.painted(L,F,a+.2,b-.2,TL-.5,TL+.25,-.7,-.2); });
    // hat with a brass needle through its finial
    CK.tileroof({...RF.hat,brackets:1,beasts:1});
    { const N=[],y0=RF.hat.y+RF.hat.h+1.6; N.push([at(cy(.06,.2,SPIRE-y0,10),TCX,(SPIRE+y0)/2,TCZ),BRASS]); [y0+1.6,y0+3.2].forEach(y=>N.push([at(cy(.4,.4,.2,10),TCX,y,TCZ),BRASS])); mesh(N,m.any); add(new THREE.SphereGeometry(.42,10,8),m.yel,TCX,SPIRE+.2,TCZ); } }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(IX1+1.4,19.6,DOOR[0]-.8,DOOR[1]+.8); path(14.6,17,DOOR[1]+.8,12.4); path(BX1+.2,14.6,12.4,14.6);
    // low stone edging round the lawns and three lamp posts
    [[14.6,19.6,DOOR[1]+.8],[BX1,14.6,12.2]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,[200,194,180]));
    mesh(S); [[19.2,-7.6],[18.8,4.6],[12.4,16.8]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO2(.7,.22,.7),m.dark,x,4.5,z); add(GEO2(.5,.1,.5),m.lamp,x,4.36,z); });
    function GEO2(a,b,c){ return GEO(a,b,c); } }

  mesh(L); mesh(Q,m.sign);
  tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[8.4,6.6],[13.6,-11.6]]);
},

// 1: slabs and footings, the tower core starting, first columns of the big hall, stone panels on pallets
build1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.4,m.slab); block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab);
  block(TX0+.8,TX1-.8,TZ0+.8,TZ1-.8,.6,6.4,m.slab); skin(face('x',TX1-.8),TZ0+.85,TZ1-.85,.6,6.4,conc); skin(face('z',TZ1-.8),TX0+.85,TX1-.85,.6,6.4,conc);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH0,{nx:4,nz:6,floors:2,upto:.45});
  const L=[]; for(let i=0;i<8;i++) bb(L,0,8,.3+(i>>1)*.4,.65+(i>>1)*.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[2,-2],[5,-2],[2,2]].forEach(([x,z])=>{ bb(L,x-1.2,x+1.2,.3,.45,z-1.2,z+1.2,[176,140,90]); for(let k=0;k<4;k++) bb(L,x-1.1,x+1.1,.45+k*.28,.7+k*.28,z-1.1,z+1.1,shade(pick(STONE),.1)); });
  [[BX1-.3,BZ1-.3],[BX0+.3,BZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,1.8,z-.12,z+.12,YEL)); // red columns and pallets of ochre tile waiting
  for(let i=0;i<4;i++) L.push([H.at(H.cy(.42,.42,6,10),6,.75+(i>>1)*.8,3.4+(i%2)*.9,0,0,Math.PI/2),shade(CK.RED[0],.15)]); [[-14,10.5],[-11.6,10.5],[-14,13]].forEach(([x,z])=>{ bb(L,x-1,x+1,.4,.6,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.6+j*.42,.98+j*.42,z-.95,z+.95,shade(pick(CK.GOLD_TILE),.25)); }); mesh(L); siteboard(17.6,6,0);
},

// 2: the tower core climbs, the halls' stepped frames, the atrium and library framed, scaffold on the small hall
build2(H){
  const CK=CN(H), RF=roofs(CK);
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
  // roof carpentry on the top treads and round the library
  CK.roofframe(RF.big); CK.roofframe(RF.small); CK.roofframe({...RF.lib,deck:0,wood:0});
  // first panels on the big hall's front, scaffold on the small hall
  skin(face('z',AZ1),AX0+.05,AX1-.05,.05,4.6,stone); scaffold(face('z',BZ1),BX0+.3,BX1-.3,BH0-.6); siteboard(17.6,6,0);
},

// 3: halls roofed except the top tread of the big hall, atrium glazing going in, tower up to the lantern with no clock faces or needle
build3(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,skin,STEEL,siteboard,steelframe,scaffold,glaze,mesh,bb,shade,pick,roof,flat,trim,PRIMER}=H, stone={tw:2.3,th:1.5,cols:STONE,mt:m.any};
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; if(i<AN-1){ block(xa,xb,AZ0,AZ1,0,h,m.slab); treadA(CK,H,i); } else { block(xa,xb,AZ0,AZ1,0,h-ADH,m.slab); steelframe(xa+.2,xb-.2,AZ0+.3,AZ1-.3,h,{nx:2,nz:4,floors:1,brace:0}); } } CK.roofframe({...RF.big,part:.3});
  skin(face('z',AZ1),AX0+aw+.05,AX1-.05,.05,AH0+ADH*AN,{...stone,top:at0});
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab); if(i<BN-1) treadB(CK,H,i,{band:i===0?1:0}); } CK.roofframe({...RF.small,part:.62});
  skin(face('z',BZ1),BX0+.05,BX1-.05,.05,BH0,stone); skin(face('x',BX1),BZ0+.05,BZ1-.05,.05,BH0+BDH*BN,{...stone,holes:[[BZ0+1.1,BZ1-1.1,0,BH0-.9]],top:bt0}); face('x',BX1).bx(BZ0+1.1,BZ1-1.1,.05,BH0-.9,-.1,.05,m.black);
  block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); skin(face('z',LZ1),LX0+.05,LX1-.05,IE,LH-.05,stone); CK.tileroof({...RF.lib,band:0});
  // atrium: frame, half the glass on the quad face, roof bare frame
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0}); glaze(face('x',IX1-.3),IZ0+.4,DOOR[0],.4,IE-.6,5,4,{warm:.1});
  { const L=[]; for(let x=IX0+.3;x<=IX1;x+=3.2) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([a,b])=>L.push([H.bg([x,IE,a],[x,IR,b],.14,.14,4),shade(pick(PRIMER),.2)])); bb(L,IX0,IX1,IR-.2,IR+.15,IRZ-.2,IRZ+.2,PRIMER[0]); mesh(L); }
  // tower: shaft clad, clock stage built with empty dial openings, lantern piers, scaffold up the quad face
  block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); CK.wall(face('x',TX1),TZ0+.05,TZ1-.05,.05,TS-1.6,'greybrick',{len:1.4,h:.62,holes:[[TCZ-1.25,TCZ+1.25,5.15,TS-3.15]]}); glaze(face('x',TX1),TCZ-1,TCZ+1,5.4,TS-3.4,2,11,{warm:.1,fr:0}); CK.wall(face('z',TZ1),TX0+.05,TX1-.05,.05,TS-1.6,'greybrick',{len:1.4,h:.62}); CK.tileroof({...RF.tier,band:0});
  block(TX0-.1,TX1+.1,TZ0-.1,TZ1+.1,TS,TC,m.slab); skin(face('x',TX1+.1),TZ0-.05,TZ1+.05,TS+.05,TC-.05,{...stone,holes:[[TCZ-2.6,TCZ+2.6,TS+.9,TC-.3]]}); face('x',TX1+.1).bx(TCZ-2.6,TCZ+2.6,TS+.9,TC-.3,-.1,.05,m.black); skin(face('z',TZ1+.1),TX0-.05,TX1+.05,TS+.05,TC-.05,{...stone,holes:[[TCX-2.6,TCX+2.6,TS+.9,TC-.3]]}); face('z',TZ1+.1).bx(TCX-2.6,TCX+2.6,TS+.9,TC-.3,-.1,.05,m.black);
  { const P=[],a=[TX0+.45,TX0+2.65,TX1-2.65,TX1-.45],b=[TZ0+.45,TZ0+2.65,TZ1-2.65,TZ1-.45]; a.forEach((x,i)=>b.forEach((z,j)=>{ if(i%3===0||j%3===0) P.push([x,z]); })); CK.pillars(P,TC,TL+.4,.27); } CK.roofframe({...RF.hat,part:.25});
  // gate posts and beam up, no roof yet
  { CK.pillars([[IX1+2.05,-6.7],[IX1+2.05,1.7]],0,7.4,.42); const Q=[]; CK.painted(Q,face('x',IX1+1.4),-6.7,1.7,5.7,6.5,.25,1.05); mesh(Q); }
  scaffold(face('z',TZ1),TX0+.2,TX1-.2,TC-.5); siteboard(17.6,6,0);
},

// 1: hit: hall roofs gone, the atrium glass blown out to its frame, tower torn open above the clock stage
destroyed1(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,THREE,add,PI,GEO}=H;
  scorch(AX0,20,AZ0,BZ1);
  const BS=[[156,152,142],[134,129,120],[168,164,153],[112,107,100]], BT=[[104,108,106],[88,92,91],[118,121,118],[74,76,75]];
  broken(face('z',AZ1),AX0,AX1,x=>ah(x)-2-Math.abs(x+12)*.25,{cols:BS,t:.6}); broken(face('x',AX0+.6),AZ0,AZ1,s=>15,{cols:BS}); broken(face('z',AZ0+.6),AX0,AX1,x=>ah(x)-1,{cols:BS});
  broken(face('z',BZ1),BX0,BX1,x=>5.6-Math.abs(x+6)*.12,{cols:BS,t:.6}); broken(face('x',BX1),BZ0,BZ1,z=>z>13?3:8-Math.abs(z-10)*.6,{cols:BS}); broken(face('x',BX0+.6),BZ0,BZ1,z=>9,{cols:BS});
  broken(face('z',LZ1),LX0,LX1,x=>12-Math.abs(x-4)*.4,{cols:BS}); broken(face('z',LZ0+.6),LX0,LX1,x=>14,{cols:BS});
  // atrium: bent frame only
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  // tower: shaft standing, ragged above the clock stage, one dial still on the quad face, the lantern fallen in pieces
  block(TX0,TX1,TZ0,TZ1,0,TS-4,m.dark); broken(face('x',TX1),TZ0,TZ1,s=>TS+2-Math.abs(s-TCZ)*.9,{cols:BT,t:.6}); broken(face('z',TZ1),TX0,TX1,s=>TS-1.5-Math.abs(s-TCX)*.7,{cols:BT,t:.6}); broken(face('x',TX0+.6),TZ0,TZ1,s=>TS+3,{cols:BT}); broken(face('z',TZ0+.6),TX0,TX1,s=>TS+3.5,{cols:BT});
  { const g=new THREE.CylinderGeometry(2.3,2.3,.3,28); g.rotateZ(PI/2); add(g,m.dark,TX1+.25,TS-2.4,TCZ); const K=[]; for(let i=0;i<12;i+=3){ const t=i/12*2*PI; K.push([at(GEO(.2,.5,.18),TX1+.42,TS-2.4+Math.cos(t)*1.85,TCZ+Math.sin(t)*1.85),[200,196,186]]); } mesh(K); }
  const L=[]; for(let k=0;k<3;k++) L.push([at(cy(.3,.3,4.2,10),14.6+k*1.9,.5,TZ1+2.4+k*2.6,0,.4*k,1.4),shade([104,36,30],.2)]); L.push([bg([18.6,.3,TZ1+1.5],[19.4,.6,TZ1+10],.25,.05,8),BRASS]);
  // charred hall treads
  for(let i=0;i<AN-1;i++){ const xb=AX1-i*aw; for(let j=0;j<5;j++) if((i+j)%3) L.push([at(GEO(aw-.8,.3,3.6),xb-aw/2,AH0+i*ADH-3-j*.4,AZ0+2.5+j*4.4,H.J(.2),0,H.J(.2)),shade([92,88,84],.2)]); }
  // roofs: ochre tile patches sagging on burnt rafters, the tower's hat dropped whole into the quad
  CK.brokenroof({...RF.big,y:AH0+ADH*(AN-1)-3,sag:1.2,keep:.45,drop:12}); CK.brokenroof({...RF.small,y:9.4,sag:1.0,keep:.42,drop:9}); CK.brokenroof({...RF.lib,y:LH-3,sag:.4,keep:.3,drop:11}); CK.brokenroof({...RF.tier,y:25.6,h:1.9,sag:.5,keep:.42,drop:5});
  CK.brokenroof({...RF.hat,x0:13.6,x1:18.6,z0:-7.8,z1:-2.8,y:.9,h:3,over:1.1,sag:.7,keep:.62,drop:.9});
  CK.tilefall(BX0+1,BX1,BZ0+4,BZ1,70,CK.GOLD_TILE,3); CK.tilefall(AX0+4,AX1,AZ0+4,AZ1,60,CK.GOLD_TILE,4); CK.tilefall(IX1-3,19.6,-9,6,50,CK.GOLD_TILE);
  mesh(L); trim(face('x',TX1),TZ0+.3,TZ0+3.5,22,.3);
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5.5,230,{ember:.1}); rubble(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,3.4,150,{ember:.08}); rubble(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,4,110); rubble(IX0+.4,IX1-.4,IZ0+.4,IZ1-.4,1.8,80,{ember:.06});
},

// 2: low heap; the tower stump and a clock dial lying on top
destroyed2(H){
  const CK=CN(H), RF=roofs(CK);
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,GEO,THREE,PI,add}=H;
  scorch(AX0,20,AZ0,BZ1);
  broken(face('x',AX0+.6),AZ0,AZ1,s=>3.6); broken(face('z',AZ0+.6),AX0,TX1,s=>s>TX0?10-Math.abs(s-TCX)*.6:3); broken(face('x',TX1),TZ0,TZ1,s=>10-Math.abs(s-TCZ)*.8,{t:.6,cols:[[104,108,106],[88,92,91],[118,121,118],[74,76,75]]}); broken(face('z',TZ1),TX0,TX1,s=>9-Math.abs(s-TCX)*.6,{t:.6,cols:[[104,108,106],[88,92,91],[118,121,118],[74,76,75]]}); block(TX0+.6,TX1-.6,TZ0+.6,TZ1-.6,0,6.5,m.dark);
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.6,260); rubble(BX0,BX1,BZ0,BZ1,2.6,170); rubble(LX0,LX1,LZ0,LZ1,3,120); rubble(IX0,IX1,IZ0,IZ1,1.6,90);
  CK.tilefall(BX0,BX1,BZ0,BZ1,90,CK.GOLD_TILE,2.2); CK.tilefall(AX0,AX1,AZ0,AZ1,90,CK.GOLD_TILE,3); CK.tilefall(IX0,19.6,-10,5,60,CK.GOLD_TILE,1.2);
  { const L=[]; [[15,.9,3,.5],[9.5,1.1,-3,-.7]].forEach(([x,y,z,r])=>L.push([at(H.cy(.4,.4,5.4,10),x,y,z,0,r,1.42),[100,34,28]])); mesh(L); }
  { const g=H.group(TCX-1.5,2.6,TZ1+2.6); g.rotation.set(-.3,.4,.15); const d=new THREE.CylinderGeometry(2.3,2.3,.3,28); add(d,m.signW,0,0,0,g); const r=new THREE.CylinderGeometry(2.48,2.48,.24,28); add(r,m.dark,0,-.05,0,g); const K=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; K.push([at(GEO(.18,.08,i%3?.35:.6),Math.sin(t)*1.85,.17,Math.cos(t)*1.85,0,t,0),[30,32,34]]); } K.push([at(GEO(.16,.08,1.4),.3,.19,.5,0,.6,0),[30,32,34]]); add(H.merge(K),m.any,0,0,0,g); }
}});
}
