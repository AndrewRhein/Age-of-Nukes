// French university (fr-university), 4 × 4 tiles: the same plan as `university`. Kept: the tall clock tower over the library in the sunlit
// corner, the two lecture halls whose roofs step up like the seating inside them with clerestory glass in each riser, the atrium with its glass
// ridge roof joining them, and the paths over the small lawn.
// French: the old Paris universities. Cream limestone in courses, slate on every hall, a library with a steep slate roof, dormers and chimneys, a clock tower
// that ends in a square slate dome with a stone lantern, three arched doors under UNIVERSITÉ with an open book above them.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AH0=10, ADH=2.4, AN=4;    // big lecture hall: rakes up toward -X
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BH0=7, BDH=2.2, BN=3;       // small lecture hall: rakes up toward -Z
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.5, IR=12.6, IRZ=-2;  // atrium: box, eaves, ridge height, ridge line
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LH=12.2;               // library block, up to the slate
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=31;               // tower shaft
const TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2;
const CR=3.05, TC=37.2, DH=7.6, LANT=TC+DH-.35;                  // clock stage: half width and top; height of the slate dome; foot of the stone lantern
const PX=16.6, PZ0=-6.2, PZ1=6.9, PC=(PZ0+PZ1)/2, PE=7.4, PT=10.2; // portal: front line, span, centre, underside and top of its beam
const PAR=[PC-4.05,PC,PC+4.05].map(z=>[z,.6]), PAW=2.6, PAH=5.7;   // its three arches
const TW=[[TCZ,7.4],[TCZ,15],[TCZ,22.6]], TWW=2.3, TWH=5.6;       // arched windows up the tower
const DOOR=[PC-2.1,PC+2.1];                                      // atrium doors on the sunlit face
const DK=[52,60,66], LT=[255,226,160];
const SAND=[[214,202,174],[206,193,164],[222,211,186],[198,186,158],[217,206,180]];      // cream limestone
// tread heights of the two halls
const aw=(AX1-AX0)/AN, ah=x=>AH0+ADH*Math.min(AN-1,Math.max(0,Math.floor((AX1-x)/aw)));
const bw=(BZ1-BZ0)/BN, bh=z=>BH0+BDH*Math.min(BN-1,Math.max(0,Math.floor((BZ1-z)/bw)));
const AWX=[0,1,2,3].map(i=>AX1-(i+.5)*aw), BWX=[0,1,2,3,4,5,6].map(i=>BX0+2+i*4);
// every slate roof, shared by all states
const roofs=C=>{ const g={mat:'slate'}; return {
  a:[0,1,2,3].map(i=>{ const xb=AX1-i*aw,h=AH0+i*ADH; return {kind:'lean',A:[xb+.4,h+.05,AZ1+.4],B:[xb+.4,h+.05,AZ0-.4],C:[xb-aw-.02,h+.75,AZ0-.4],D:[xb-aw-.02,h+.75,AZ1+.4],band:0,s:.6,...g}; }),
  b:[0,1,2].map(i=>{ const zb=BZ1-i*bw,h=BH0+i*BDH; return {kind:'lean',A:[BX0-.4,h+.05,zb+.4],B:[BX1+.4,h+.05,zb+.4],C:[BX1+.4,h+.75,zb-bw-.02],D:[BX0-.4,h+.75,zb-bw-.02],band:0,s:.6,...g}; }),
  lib:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LH,h:4,run:1.25,over:.5,kind:'skirt',s:.8,...g}, clock:{x0:TCX-CR,x1:TCX+CR,z0:TCZ-CR,z1:TCZ+CR,y:TC,h:.5,run:.4,over:.4,kind:'skirt',s:.6,...g} }; };

const kit=H=>{
  const C=FR(H), {THREE,m,PI,mesh,face,shade,pick,bb,bg,at,cy,GEO,add,block,glaze,STEEL}=H, flip=C.flip, WQ=C.ST;
  const sides=(x0,x1,z0,z1)=>[[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]];
  const sand=(F,a,b,y0,y1,o={})=>C.wall(F,a+.02,b-.02,y0,y1,'ashlar',{cols:SAND,...o});
  // tower shaft up to top: channelled stone foot, coursed stone, one tall arched window over the other on the seen sides
  const shaft=(top,{glass=1,W=TW,door=1}={})=>sides(TX0,TX1,TZ0,TZ1).forEach(([F,a,b],i)=>{ const q=(a+b)/2,P=i<2||i===3?W.filter(w=>w[1]+TWH<top-1&&!(i===3&&w[1]<14)).map(w=>[q,w[1]]):[],hs=C.archholes(P,TWW,TWH),d=i===0&&door?[[q-1.75,q+1.75,0,5.1]]:[]; C.wall(F,a,b,.02,Math.min(top,5.6),'refend',{holes:d}); if(top>5.7) sand(F,a,b,5.6,top,{holes:hs}); if(P.length) C.archwins(F,P,TWW,TWH,{cols:SAND,ring:[WQ],q:C.WHITE,nx:2,ny:4,warm:.25,glass}); if(top>7){ C.stringcourse(F,a,b,5.7,{h:.5,d:.45}); C.chaine(F,[a+.55,b-.55],6.1,top-.2,{w:1.1,d:.32,h:.8}); } if(top>21.5) C.stringcourse(F,a,b,21.6,{h:.45,d:.4}); });
  // portal: stone arcade with three arches; h = height reached, k = arches glazed
  const portal=({h=PE,glass=1}={})=>{ const F=face('x',PX),G=face('z',PZ1),hs=C.archholes(PAR,PAW,PAH),cut=h>=PE-.01?hs:hs.map(q=>[q[0],q[1],0,9]),e=[PZ0,...PAR.flatMap(p=>[p[0]-PAW/2,p[0]+PAW/2]),PZ1]; for(let i=0;i<e.length;i+=2) block(PX-1.2,PX-.05,e[i],e[i+1]-.02,.5,h-.05,m.slab); C.wall(F,PZ0,PZ1,.6,h,'refend',{holes:cut,h:.68}); C.wall(G,IX1+.1,PX,.6,h,'refend',{h:.68}); if(h>=PE-.01){ C.archwins(F,PAR,PAW,PAH,{cols:SAND,ring:[WQ],q:C.WHITE,nx:3,ny:4,warm:.45,sill:0,glass}); } };
  // front walls of the halls; glass 0 = dark openings
  const frontA=(o={})=>{ const F=face('z',AZ1),hs=[]; AWX.forEach(x=>{ const h=ah(x)-4.7,p=[[x,2.5]]; if(o.glass!==0) C.archwins(F,p,1.9,h,{cols:SAND,ring:[WQ],q:C.WHITE,warm:.2,nx:2,ny:Math.round(h/1.5)}); else F.bx(x-.95,x+.95,2.5,2.5+h-.5,0,.05,m.black); hs.push(o.glass!==0?C.archholes(p,1.9,h)[0]:[x-.95,x+.95,2.5,2+h]); }); C.wall(F,AX0,AX1,.02,1.3,'refend',{h:.65}); sand(F,AX0,AX1,1.3,AH0+ADH*AN,{holes:hs,top:x=>ah(x)+.2}); for(let i=0;i<=AN;i++){ const x=AX1-i*aw+(i?i===AN?.42:0:-.42); C.pilasters(F,[x],1.35,ah(x-.1)-.3,{w:.75,d:.4}); } };
  const frontB=(o={})=>{ const F=face('z',BZ1),P=BWX.map(x=>[x,1.7]); if(o.glass!==0) C.archwins(F,P,2.0,3.9,{cols:SAND,ring:[WQ],q:C.WHITE,warm:.22,nx:2,ny:3}); else P.forEach(([x,y])=>F.bx(x-1,x+1,y,y+3.4,0,.05,m.black)); const hs=o.glass!==0?C.archholes(P,2.0,3.9):P.map(([x,y])=>[x-1,x+1,y,y+3.4]); C.wall(F,BX0,BX1,.02,1.1,'refend',{h:.55}); sand(F,BX0,BX1,1.1,BH0+.05,{holes:hs}); C.pilasters(F,[BX0+.42,...BWX.slice(1).map(x=>x-2),BX1-.42],1.15,BH0-.6,{w:.75,d:.4}); };
  const FDZ=[[10.1,.35],[13.5,.35],[16.9,.35]], frontF=(o={})=>{ const F=face('x',BX1),top=z=>bh(z)+.2; if(o.glass!==0) C.archwins(F,FDZ,2.2,4.6,{cols:SAND,ring:[WQ],q:C.WHITE,warm:.35,nx:3,ny:4,sill:0}); else FDZ.forEach(([z,y])=>F.bx(z-1.1,z+1.1,y,y+4,0,.05,m.black)); const hs=o.glass!==0?C.archholes(FDZ,2.2,4.6):FDZ.map(([z,y])=>[z-1.1,z+1.1,0,y+4]); C.wall(F,BZ0,BZ1,.02,1.1,'refend',{h:.55,holes:hs}); sand(F,BZ0,BZ1,1.1,BH0+BDH*BN,{holes:hs,top}); C.pilasters(F,[8.42,11.8,15.2,BZ1-.42],1.15,BH0-.6,{w:.75,d:.4}); };
  return {C,flip,sides,sand,shaft,portal,frontA,frontB,frontF,RF:roofs(C),
    hallsBack:()=>{ sand(flip(face('z',AZ0)),AX0,AX1,.05,AH0+ADH*AN,{top:x=>ah(x)+.2}); sand(flip(face('x',AX0)),AZ0,AZ1,.05,AH0+ADH*(AN-1)+.2); sand(flip(face('x',BX0)),BZ0,BZ1,.05,BH0+BDH*BN,{top:z=>bh(z)+.2}); sand(flip(face('z',BZ0)),BX0,BX1,.05,BH0+BDH*(BN-1)+.2); const p=(F,S,h)=>S.forEach(s=>C.pilasters(F,[s],.1,h(s),{w:.7,d:.3})); p(flip(face('x',AX0)),C.spread(AZ0-2,AZ1+2,6).slice(0),()=>AH0+ADH*3-.4); p(flip(face('z',AZ0)),[0,1,2,3].map(i=>AX1-i*aw-.6),x=>ah(x)-.4); p(flip(face('x',BX0)),[BZ1-.45,BZ1-bw-.5,BZ1-2*bw-.5],z=>bh(z)-.4); } }; };

registerBuilding({ id:'fr-university', name:'French University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const {STEEL,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,unit,mesh,GEO,block,flat,stairs,tufts}=H;
  const K=kit(H), {C,flip,sides,sand,RF}=K, WT=C.ST, L=[], Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };

  // ---------- big lecture hall: roof stepping up in treads with clerestory glass in each riser ----------
  { for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; block(xa,xb,AZ0,AZ1,0,h,m.slab); C.seamroof(RF.a[i]);
      if(i<AN-1){ const F=face('x',xa); glaze(F,AZ0+.5,AZ1-.5,h+.85,h+ADH-.2,Math.round((AZ1-AZ0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,AZ0-.3,AZ1+.3,h+ADH-.2,h+ADH+.06,0,.35,WT); F.bb(L,AZ0,AZ1,h+.6,h+.85,0,.35,WT); } }
    K.frontA(); K.hallsBack(); trim(face('z',AZ1),AX0,AX1,1.6,.45); C.downpipe(face('z',AZ1),[AX0+1.2],.1,ah(AX0+1)-.8,{d:.5}); }

  // ---------- small lecture hall: rakes up away from the quad, foyer on the sunlit end ----------
  { for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; block(BX0,BX1,za,zb,0,h,m.slab); C.seamroof(RF.b[i]);
      if(i<BN-1){ const F=face('z',za); glaze(F,BX0+.5,BX1-.5,h+.85,h+BDH-.2,Math.round((BX1-BX0-1)/1.3),1,{warm:.22,fr:0}); F.bb(L,BX0-.3,BX1+.3,h+BDH-.2,h+BDH+.06,0,.35,WT); F.bb(L,BX0,BX1,h+.6,h+.85,0,.35,WT); } }
    K.frontB(); K.frontF(); const FZ=face('z',BZ1), FX=face('x',BX1); C.cornice(FZ,BX0,BX1,BH0+.05,{h:.75,d:.42,bs:1}); trim(FZ,BX0,BX1,BH0-.62,.5); trim(FX,BZ0,BZ1,BH0-.62,.5); C.stringcourse(FX,BZ0,BZ1,BH0-.15,{h:.4,d:.4});
    C.doors(FX,13.5,1.9,2.8,{y0:.35}); stairs(FX,9,18,0,2,.17,.6,C.ST); [11.8,15.2].forEach(z=>lampAt(FX,z,3.6)); C.downpipe(FZ,[-1.2],.1,BH0-.9,{d:.52}); }

  // ---------- library behind the atrium: steep slate roof with stone dormers, chimneys, glass reading-room lantern ----------
  { block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); const FZ=face('z',LZ1), BZ=flip(face('z',LZ0)), P=C.grid(C.spread(LX0,LX1,4),[3.6,8.6]); sand(FZ,LX0,LX1,IE,LH-.6); C.wall(BZ,LX0,LX1,.05,1.6,'refend'); C.fenetres(BZ,P,1.5,2.7,{}); sand(BZ,LX0,LX1,1.6,LH-.6,{holes:C.holes(P,1.5,2.7)}); sand(flip(face('x',LX0)),LZ0,LZ1,IE,LH-.05); C.cornice(FZ,LX0,LX1,LH-.05,{h:.8,d:.4}); C.cornice(BZ,LX0,LX1,LH-.05,{h:.8,d:.4});
    const y=C.seamroof({...RF.lib,crest:1}).top, G=[]; C.spread(LX0+.4,LX1-.6,4).forEach(x=>{ C.lucarne(RF.lib,'z+',x,{t:.1,w:1.6,h:2.4,top:'round'}); C.lucarne(RF.lib,'z-',x,{t:.1,w:1.6,h:2.4,top:'round'}); });
    for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(G,1.2+i*1.4,2.5+i*1.4,y,y+.95,-17+j*1.45,-15.65+j*1.45,shade(pick([[92,142,150],[72,120,132],[118,160,164]]),.3)); mesh(G,m.pane); bb(L,1.0,8.3,y,y+.5,-17.2,-13.9,WT); [[-.9,-15.6],[10.3,-15.6]].forEach(([x,z])=>C.cheminee(x,z,y-.3,y+3.0,{w:1.0,d:3.0,pots:4})); }

  // ---------- atrium: glass curtain wall and glass ridge roof ----------
  { block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); const FX=face('x',IX1), FZ=face('z',IZ1);
    bx(IX0+.5,IX1-.6,.3,IE-.2,IZ0+.5,IZ1-.5,m.inC); bx(IX0+.5,IX1-1.4,4.6,4.9,IZ0+.5,IZ1-.5,m.slab);
    glaze(FX,PZ0-.3,DOOR[0]-.2,.6,IE-.5,3,4,{warm:.18,fr:0}); glaze(FX,DOOR[1]+.2,IZ1-.2,.6,IE-.5,3,4,{warm:.18,fr:0}); glaze(FX,DOOR[0],DOOR[1],3.6,IE-.5,3,3,{warm:.25,fr:0}); glaze(FX,DOOR[0]+.2,DOOR[1]-.2,.6,3.4,4,1,{warm:.5,fr:0}); glaze(FZ,BX1+.2,IX1-.2,.3,IE-.5,4,4,{warm:.18,fr:0});
    posts(FX,[PZ0-.3,DOOR[0]-.1,DOOR[1]+.1,IZ1-.2],0,IE,.2,.42); posts(FZ,[BX1+.15,IX1-.2],0,IE,.24,.42); FX.bb(L,PZ0-.4,IZ1,4.48,4.72,0,.45,WT); FZ.bb(L,BX1,IX1,4.48,4.72,0,.45,WT);
    FX.bb(L,PZ0-.4,IZ1+.3,IE-.5,IE+.1,0,.55,WT); FZ.bb(L,BX1,IX1+.3,IE-.5,IE+.1,0,.55,WT); trim(FZ,BX1,IX1,IE+.35,.4);
    { const G=[],D=[],span=[IZ0-.3,IRZ,IZ1+.3]; [[span[0],span[1],-1],[span[1],span[2],1]].forEach(([za,zb,sd])=>{ const len=Math.hypot(zb-za,IR-IE), a=Math.atan2(IR-IE,zb-za)*sd, rows=Math.round(len/1.3), nx=Math.round((IX1-IX0+.6)/1.3);
        for(let j=0;j<rows;j++) for(let i=0;i<nx;i++){ const t=(j+.5)/rows, z=za+t*(zb-za), y=sd>0?IR-t*(IR-IE):IE+t*(IR-IE); G.push([at(GEO((IX1-IX0+.6)/nx-.12,.1,len/rows-.12),IX0-.3+(i+.5)*(IX1-IX0+.6)/nx,y+.12,z,a,0,0),shade(pick([[92,142,150],[72,120,132],[118,160,164],[132,172,172]].slice(0,(i*7+j*3)%13?3:4)),.3)]); }
        D.push(at(GEO(IX1-IX0+.6,.12,len),(IX0+IX1)/2,(IE+IR)/2,(za+zb)/2,a,0,0)); });
      mesh(G,m.pane); add(H.merge(D),m.black); const S=[]; bb(S,IX0-.4,IX1+.4,IR-.05,IR+.35,IRZ-.25,IRZ+.25,WT); for(let x=IX0;x<=IX1;x+=3.2) S.push([bg([x,IE+.1,IZ1+.2],[x,IR+.1,IRZ],.1,.1,4),WT],[bg([x,IE+.1,IZ0-.2],[x,IR+.1,IRZ],.1,.1,4),WT]); mesh(S); }
    { const G=[],gb=(z0,z1,t)=>G.push([at(GEO(.1,t-IE-.2,z1-z0-.15),IX1-.1,(IE+t)/2,(z0+z1)/2),[92,142,150]]); for(let k=0;k<4;k++){ const z0=-6.6+k*1.15,z1=z0+1.15; gb(z0,z1,IE+(IR-IE)*((z1+z0)/2-IZ0)/(IRZ-IZ0)); } for(let k=0;k<8;k++){ const z0=IRZ+k*(IZ1-IRZ)/8,z1=IRZ+(k+1)*(IZ1-IRZ)/8; gb(z0,z1,IR-(IR-IE)*((z1+z0)/2-IRZ)/(IZ1-IRZ)); } mesh(G,m.pane); } }

  // ---------- portal: three arched doors in channelled stone, a beam with the name, an open book on the attic ----------
  { block(IX1,PX,PZ0,PZ1,0,.6,m.slab); stairs(face('x',PX),PZ0+.3,PZ1-.3,0,3,.2,.42,C.ST); K.portal(); block(IX1,PX-.05,PZ0,PZ1-.05,PE,PT-.1,m.slab); const F=face('x',PX), Fz=face('z',PZ1);
    C.pilasters(F,[PZ0+.45,PC-2.03,PC+2.03,PZ1-.45],.7,PE-.05,{w:.72,d:.62}); [[F,PZ0,PZ1],[Fz,IX1+.6,PX]].forEach(([G,a,b])=>{ C.stringcourse(G,a,b,PE+.2,{h:.4,d:.5}); sand(G,a,b,PE+.3,PT-.5); C.cornice(G,a,b,PT,{h:.6,d:.5,bs:.8,e1:G===F?1:0}); }); C.hsign(F,PC,PE+1.04,'UNIVERSITÉ',{size:1.15,pad:.5}); trim(face('x',PX+.5),PZ0,PZ1+.4,PT-.16,.3); trim(face('z',PZ1+.5),IX1+.6,PX+.4,PT-.16,.3);
    [[PZ0+.1,PC-2.5],[PC+2.5,PZ1-.1]].forEach(([a,b])=>C.balustrade(F,a,b,PT,{h:1.1}));
    // attic with the book
    const a0=PC-2.3,a1=PC+2.3,B=[]; block(PX-1.5,PX-.3,a0,a1,PT-.1,PT+2.2,m.slab); const G=face('x',PX-.3); C.wall(G,a0+.02,a1-.02,PT,PT+2.2,'lime',{tw:1.1,th:.8}); C.wall(face('z',a1),PX-1.48,PX-.32,PT,PT+2.2,'lime',{tw:1.1,th:.8}); C.pediment(G,a0-.2,a1+.2,PT+2.2,1.35,{d:.35}); H.extrude([[a0,PT+2.1],[a1,PT+2.1],[PC,PT+3.35]].map(([z,y])=>[-z,y]),1.1,m.slab,0,H.root,0).rotation.y=Math.PI/2; H.root.children[H.root.children.length-1].position.x=PX-.9; [-1,1].forEach(e=>{ for(let k=0;k<4;k++){ const p=PC+e*(.06+k*.4),q=PC+e*(.44+k*.4),y=PT+.48+[.0,.14,.18,.1][k]; G.bb(B,Math.min(p,q),Math.max(p,q),y,y+1.12,.02,.34-k*.03,[250,246,232]); G.bb(B,Math.min(p,q),Math.max(p,q),y-.2,y-.02,.02,.4-k*.03,C.SIGNBURG); if(k<3) [.3,.56,.82].forEach(h=>G.bb(B,Math.min(p,q)+.05,Math.max(p,q)-.02,y+h,y+h+.09,.3,.4-k*.03,[92,84,74])); } }); mesh(B,m.sign);
    [-2.03,2.03].forEach(o=>{ bb(L,PX+.6,PX+1.0,4.4,5.2,PC+o-.2,PC+o+.2,DK); bb(Q,PX+.65,PX+1.04,4.5,5.1,PC+o-.15,PC+o+.15,LT); }); }

  // ---------- clock tower: stone shaft with tall arched windows, clock stage, square slate dome, stone lantern ----------
  { block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); K.shaft(TS-.05); const S=sides(TX0,TX1,TZ0,TZ1), FX=S[0][0]; S.forEach(([F,a,b])=>{ C.cornice(F,a,b,TS+.05,{h:1.2,d:.7,bs:1,e0:1,e1:1}); C.balustrade(F,a+.1,b-.1,TS+.05,{h:1.0}); }); trim(FX,TZ0,TZ1,TS-1.75,.45); trim(S[1][0],TX0,TX1,TS-1.75,.45); C.portal(FX,TCZ,1.9,3.5,{steps:0,d:.4});
    const c=[TCX-CR,TCX+CR,TCZ-CR,TCZ+CR]; block(...c,TS,TC,m.slab); sides(...c).forEach(([F,a,b])=>{ const q=(a+b)/2; sand(F,a,b,TS+.1,TC-.5); C.chaine(F,[a+.4,b-.4],TS+.2,TC-.8,{w:.85,d:.34,h:.66}); C.horloge(C.off(F,.2),q,TS+3.3,1.95); C.cornice(F,a,b,TC,{h:.8,d:.55,bs:.8,e0:1,e1:1}); });
    trim(face('x',c[1]+.56),c[2]-.4,c[3]+.4,TC-.14,.3); trim(face('z',c[3]+.56),c[0]-.4,c[1]+.4,TC-.14,.3);
    C.cloche(TCX,TCZ,TC,CR+.05,DH,{n:4,prof:'dome',epi:0,fine:.9}); const y=C.campanile(TCX,TCZ,LANT,{r:1.35,h:3.7,roof:3.4,n:4,prof:'bell'}); add(bg([TCX,y+1.2,TCZ],[TCX,y+3.0,TCZ],.07,.04,5),m.steel); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([i,j])=>C.epi(TCX+i*(CR+.1),TC-.05,TCZ+j*(CR+.1),.75)); }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(PX+1.3,19.6,PC-2.4,PC+2.4); path(BX1+1.3,17.3,12.0,14.8); path(17.3,19.6,PC+2.4,14.8); [[BX1+1.3,17.1,11.8]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,C.ST)); bb(S,16.95,17.25,0,.3,PZ1+.6,11.9,C.ST); mesh(S); [[18.8,16.2],[11,16.6]].forEach(([x,z])=>C.lamp(x,z,4.6,{n:2,ax:'z'})); }

  mesh(L); mesh(Q,m.sign);
  tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[14.4,9.6]]);
},

// 1: slabs and stone plinths, the tower's brick core starting, first columns, bricks on pallets
build1(H){
  const {m,block,face,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, K=kit(H), {C}=K, b=(q,h)=>block(...q,0,h,m.slab);
  b([AX0,AX1,AZ0,AZ1],.5); b([BX0,BX1,BZ0,BZ1],.4); b([IX0,IX1,IZ0,IZ1],.3); b([LX0,LX1,LZ0,LZ1],.5); b([TX0,TX1,TZ0,TZ1],.6); b([IX1,PX,PZ0,PZ1],.4);
  block(TX0+.4,TX1-.4,TZ0+.4,TZ1-.4,.6,6.4,m.slab); { const o={cols:SAND,len:1.9,h:.8}; C.brick(face('x',TX1-.4),TZ0+.4,TZ1-.4,.6,6.4,o); C.brick(face('z',TZ1-.4),TX0+.4,TX1-.4,.6,6.4,o); } C.wall(face('z',BZ1),BX0,BX1,.02,1.1,'refend',{h:.55}); block(BX0,BX1,BZ1-.5,BZ1,.3,1.05,m.slab);
  steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH0,{nx:4,nz:6,floors:2,upto:.45});
  const L=[]; for(let i=0;i<8;i++) bb(L,0,8,.3+(i>>1)*.4,.65+(i>>1)*.4,-6+(i%2)*.6,-5.55+(i%2)*.6,shade(PRIMER[0],.3));
  [[2,-2],[5,-2],[2,2],[5,2]].forEach(([x,z])=>{ bb(L,x-1.2,x+1.2,.3,.45,z-1.2,z+1.2,[176,140,90]); for(let k=0;k<4;k++) for(let j=0;j<3;j++) bb(L,x-1.1+j*.75,x-.4+j*.75,.47+k*.4,.83+k*.4,z-1.1,z+1.1,shade(pick(SAND),.14)); });
  [[BX1-.3,BZ1-1],[BX0+.3,BZ1-1]].forEach(([x,z])=>bb(L,x-.12,x+.12,.4,2,z-.12,z+.12,YEL)); mesh(L); siteboard(17.6,9.6,0);
},

// 2: brick tower core climbs in its yellow form, the shoulders framed beside it, stepped frames and rafters of the halls, first pillars
build2(H){
  const {m,block,face,siteboard,steelframe,scaffold,mesh,bb,shade,pick,PRIMER}=H, K=kit(H), {C,RF}=K, b=(q,h)=>block(...q,0,h,m.slab);
  b([AX0,AX1,AZ0,AZ1],.5); b([BX0,BX1,BZ0,BZ1],.4); b([IX0,IX1,IZ0,IZ1],.3); b([LX0,LX1,LZ0,LZ1],.5); b([IX1,PX,PZ0,PZ1],.6);
  block(TX0,TX1,TZ0,TZ1,0,TS-3.4,m.slab); K.shaft(TS-3.4,{glass:0}); face('x',TX1).bx(TCZ-1.75,TCZ+1.75,.05,5,0,.06,m.black);
  { const L=[]; for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,TX0+.1+i*1.46+.03,TX0+.1+(i+1)*1.46-.03,TS-3,TS-.4,TZ0+.1+j*1.46+.03,TZ0+.1+(j+1)*1.46-.03,shade([214,160,52],.12)); bb(L,TX0-.1,TX1+.1,TS-3.4,TS-3,TZ0-.1,TZ1+.1,[60,64,66]); mesh(L); }
  const L=[],c=()=>shade(pick(PRIMER),.2);
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw, xa=xb-aw, h=AH0+i*ADH; [xa+.2,xb-.2].forEach(x=>{ for(let z=AZ0+.3;z<=AZ1-.2;z+=(AZ1-AZ0-.6)/4) bb(L,x-.2,x+.2,.5,h,z-.2,z+.2,c()); }); [AZ0+.3,AZ1-.3].forEach(z=>bb(L,xa,xb,h-.45,h,z-.16,z+.16,c())); bb(L,xa+.2,xb-.2,4.6,4.9,AZ0+.3,AZ1-.3,shade([168,166,160],.1)); C.roofframe({...RF.a[i],step:1.7}); }
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw, za=zb-bw, h=BH0+i*BDH; [za+.2,zb-.2].forEach(z=>{ for(let x=BX0+.3;x<=BX1-.2;x+=(BX1-BX0-.6)/6) bb(L,x-.2,x+.2,.4,h,z-.2,z+.2,c()); }); [BX0+.3,BX1-.3].forEach(x=>bb(L,x-.16,x+.16,h-.45,h,za,zb,c())); C.roofframe({...RF.b[i],step:1.7}); }
  mesh(L);
  steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2}); steelframe(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:4,nz:3,floors:3}); C.roofframe({...RF.lib,deck:0}); K.portal({h:4.1});
  C.wall(face('z',BZ1),BX0,BX1,.02,1.1,'refend',{h:.55}); C.wall(face('z',BZ1),BX0,BX1,1.1,3.4,'ashlar',{holes:BWX.map(x=>[x-1,x+1,1.7,3.4])}); { const p=[BX0,...BWX.flatMap(x=>[x-1,x+1]),BX1]; for(let i=0;i<p.length;i+=2) block(p[i],p[i+1],BZ1-.45,BZ1-.02,.3,3.3,m.slab); block(BX0,BX1,BZ1-.45,BZ1-.02,.3,1.7,m.slab); }
  scaffold(face('x',PX),PZ0+.2,PZ1-.2,5); siteboard(18,9.6,0);
},

// 3: halls rendered and half roofed, atrium frame, shoulders ribbed with bare rafters, tower rendered to the clock stage with empty dials and no spire
build3(H){
  const {m,block,face,siteboard,steelframe,scaffold,glaze,mesh,bb,shade,pick,PRIMER}=H, K=kit(H), {C,flip,RF}=K;
  for(let i=0;i<AN;i++){ const xb=AX1-i*aw; block(xb-aw,xb,AZ0,AZ1,0,AH0+i*ADH,m.slab); i<2?C.seamroof(RF.a[i]):C.roofframe({...RF.a[i],part:i===2?.4:0}); if(i<AN-1) face('x',xb-aw).bx(AZ0+.5,AZ1-.5,AH0+i*ADH+.85,AH0+(i+1)*ADH-.2,0,.06,m.black); }
  for(let i=0;i<BN;i++){ const zb=BZ1-i*bw; block(BX0,BX1,zb-bw,zb,0,BH0+i*BDH,m.slab); i<2?C.seamroof(RF.b[i]):C.roofframe({...RF.b[i],part:.4}); if(i<BN-1) face('z',zb-bw).bx(BX0+.5,BX1-.5,BH0+i*BDH+.85,BH0+(i+1)*BDH-.2,0,.06,m.black); }
  K.frontA({glass:0}); K.frontB({glass:0}); K.frontF({glass:0}); K.hallsBack();
  block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); K.sand(face('z',LZ1),LX0,LX1,IE,LH-.05); C.wall(flip(face('z',LZ0)),LX0,LX1,.05,LH-.05,'ashlar'); C.roofframe({...RF.lib,deck:0,part:.55});
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,brace:0}); glaze(face('x',IX1-.3),PZ0,DOOR[0],.4,IE-.6,3,4,{warm:.1});
  { const L=[]; for(let x=IX0+.3;x<=IX1;x+=3.2) [[IZ0,IRZ],[IZ1,IRZ]].forEach(([p,q])=>L.push([H.bg([x,IE,p],[x,IR,q],.14,.14,4),shade(pick(PRIMER),.2)])); bb(L,IX0,IX1,IR-.2,IR+.15,IRZ-.2,IRZ+.2,PRIMER[0]); mesh(L); }
  block(IX1,PX,PZ0,PZ1,0,.6,m.slab); K.portal({glass:0}); block(IX1,PX-.01,PZ0,PZ1-.01,PE-.1,PT-.6,m.slab); K.sand(face('x',PX),PZ0,PZ1,PE,PT-.6); K.sand(face('z',PZ1),IX1+.1,PX,PE,PT-.6);
  block(TX0,TX1,TZ0,TZ1,0,TS,m.slab); K.shaft(TS-.05,{glass:0}); face('x',TX1).bx(TCZ-1.75,TCZ+1.75,.05,5,0,.06,m.black); K.sides(TX0,TX1,TZ0,TZ1).forEach(([F,a,b])=>C.cornice(F,a,b,TS+.05,{h:1.2,d:.7,bs:1,e0:1,e1:1}));
  const c=[TCX-CR,TCX+CR,TCZ-CR,TCZ+CR]; block(...c,TS,TC,m.slab); K.sides(...c).forEach(([F,a,b])=>{ const q=(a+b)/2,d=[q-1.75,q+1.75,TS+1.5,TS+5.1]; F.bx(...d,0,.06,m.black); K.sand(F,a,b,TS+.1,TC-.05,{holes:[d]}); });
  C.cloche(TCX,TCZ,TC,CR+.05,DH,{n:4,prof:'dome',epi:0,part:'frame'}); scaffold(face('x',PX),PZ0+.2,PZ1-.2,PT-1.4);
  siteboard(18,9.6,0);
},

// 1: hit: hall roofs burnt through, atrium bare frame, one shoulder torn down, tower broken under the clocks with its slate dome and lantern down across the lawn
destroyed1(H){
  const {m,block,face,rubble,scorch,steelframe,mesh,bb,bg,at,cy,shade,pick,BURNT,trim,THREE,add,PI,GEO}=H, K=kit(H), {C,flip,RF}=K, o={kind:'ashlar',t:.6}, L=[], SB=[[150,144,132],[126,120,110],[186,164,122],[90,86,80]];
  scorch(AX0,20,AZ0,BZ1); block(AX0,AX1,AZ0,AZ1,0,.4,m.rub); block(BX0,BX1,BZ0,BZ1,0,.4,m.rub); block(LX0,LX1,LZ0,LZ1,0,.4,m.rub);
  const holesA=AWX.map(x=>[x-.95,x+.95,2.5,ah(x)-4]), holesB=BWX.map(x=>[x-1,x+1,1.7,4.6]), frames=(F,hs,hf)=>{ const W=[]; hs.forEach(([a,b,c,d])=>{ const h=Math.min(d,hf((a+b)/2)-.8); if(h<c+1) return; [a-.15,b+.15].forEach(s=>F.bb(W,s-.15,s+.15,c-.1,h,.05,.46,shade([184,178,164],.15))); F.bb(W,a-.3,b+.3,c-.3,c,.05,.5,shade([184,178,164],.15)); }); mesh(W); };
  const ha=x=>ah(x)-1.6-Math.abs(x+12)*.2, hb=x=>6.4-Math.abs(x+6)*.1;
  C.brokenwall(face('z',AZ1),AX0,AX1,ha,{...o,holes:holesA}); frames(face('z',AZ1),holesA,ha); C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>15,o); C.brokenwall(face('z',AZ0+.6),AX0,AX1,x=>ah(x)-1,o); C.pilasters(face('z',AZ1),[AX1-2*aw,AX1-3*aw],1.3,9.6,{w:.75,d:.46,cap:0,q:[176,170,156]});
  C.brokenwall(face('z',BZ1),BX0,BX1,hb,{...o,holes:holesB}); frames(face('z',BZ1),holesB,hb); C.brokenwall(face('x',BX1),BZ0,BZ1,z=>z>13?3.6:8-Math.abs(z-10)*.6,{...o,holes:[[9,11.2,.3,4.6]]}); C.brokenwall(face('x',BX0+.6),BZ0,BZ1,z=>9,o);
  const low=(q,k,d)=>({...q,...Object.fromEntries(['A','B','C','D'].map(n=>[n,[q[n][0],q[n][1]*k,q[n][2]]])),keep:d,drop:3}); RF.a.forEach((q,i)=>{ if(i!==1) C.brokenroof(low(q,.8,.45)); }); RF.b.forEach((q,i)=>C.brokenroof(low(q,i?.78:.72,i===1?.5:.3)));
  C.brokenwall(face('z',LZ1),LX0,LX1,x=>11.6-Math.abs(x-2)*.3,o); C.brokenwall(face('z',LZ0+.6),LX0,LX1,x=>11.5,o); C.brokenroof({...RF.lib,y:LH-1.4,keep:.5,drop:5}); [[-.9,-15.6]].forEach(([x,z])=>C.cheminee(x,z,.3,LH+5,{w:1,d:3,burnt:1}));
  block(IX0,IX1,IZ0,IZ1,0,.3,m.slab); steelframe(IX0+.3,IX1-.3,IZ0+.3,IZ1-.3,IE,{nx:5,nz:5,floors:2,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  // portal: one arch stands with a stub of the beam, the rest lies on the steps
  block(IX1,PX,PZ0,PZ1,0,.6,m.slab); C.brokenwall(face('x',PX),PZ0,PZ1,s=>s<-.8?9.4-Math.abs(s+4)*.4:s<3?5.4:3.4,{kind:'refend',y0:.6,holes:C.archholes(PAR,PAW,PAH)}); C.brokenwall(face('z',PZ1),IX1,PX,s=>3.4,{kind:'refend',y0:.6}); for(let i=0;i<5;i++) bb(L,PX+.3,PX+1.3,.02,1.0,.6+i*1.2,1.7+i*1.2,shade([182,176,162],.16));
  // tower broken under the clocks, one dial hanging on the shaft
  { const hz=TW.map(w=>[TCZ-TWW/2,TCZ+TWW/2,w[1],w[1]+TWH-.6]), hx=TW.map(w=>[TCX-TWW/2,TCX+TWW/2,w[1],w[1]+TWH-.6]), B=[]; C.brokenwall(face('x',TX1),TZ0,TZ1,s=>TS+1.2-Math.abs(s-TCZ-1)*.9,{...o,holes:[[TCZ-1.2,TCZ+1.2,0,4],...hz]}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>TS+.4-Math.abs(s-TCX-1)*1.0,{...o,holes:hx}); hz.forEach(q=>face('x',TX1).bb(B,...q,-.64,-.54,[14,13,12])); hx.forEach(q=>face('z',TZ1).bb(B,...q,-.64,-.54,[14,13,12])); mesh(B); C.brokenwall(flip(face('x',TX0+.02)),TZ0,TZ1,s=>TS+1.5,o); C.brokenwall(flip(face('z',TZ0+.02)),TX0,TX1,s=>TS+3,o); block(TX0+.7,TX1-.7,TZ0+.7,TZ1-.7,0,TS-5,m.dark);
    [face('x',TX1),face('z',TZ1)].forEach((F,i)=>C.chaine(F,i?[TX0+.55,TX1-.55]:[TZ0+.55,TZ1-.55],6,24,{w:1.1,d:.4,h:.8,q:[150,140,120]})); const n=H.root.children.length; C.horloge(face('x',TX1+.12),TCZ,TS-4.0,1.95,{q:[150,142,124]}); }
  // the slate dome with its stone lantern lies on the lawn, its foot toward the tower
  { const n=H.root.children.length; C.cloche(0,0,0,CR,DH*.8,{n:4,prof:'dome',epi:0,part:'broken'}); C.campanile(0,0,DH*.8-.3,{r:1.25,h:3.0,roof:2.6,n:4,part:'broken'}); const g=H.group(16.4,1.9,8.0); H.root.children.slice(n).filter(x=>x!==g).forEach(x=>g.add(x)); g.rotation.set(1.36,0,.12); C.tilefall(9.4,18.6,8.4,19.4,34,'slate'); }
  trim(face('x',TX1),TZ0+.3,TZ0+3.2,21.4,.4); C.tilefall(AX0+1,AX1-1,AZ0+1,AZ1-1,50,'slate',3);
  rubble(AX0+.5,AX1-.5,AZ0+.5,AZ1-.5,5.0,230,{ember:.1,cols:SB}); rubble(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,3.2,150,{ember:.08,cols:SB}); rubble(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,4,90); rubble(IX0+.4,IX1-.4,IZ0+.4,IZ1-.4,1.8,80,{ember:.06}); mesh(L);
},

// 2: low heap of cream stone and slate; the tower stump, a clock dial, the arch stumps and the stone lantern remain
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,at,GEO,THREE,PI,add,shade}=H, K=kit(H), {C,flip}=K, o={kind:'ashlar'}, HP=[...C.burn(SAND),[186,174,148],[198,190,172],[70,78,90],[84,80,76],[96,90,82]], low={...o,rough:.8};
  scorch(AX0,20,AZ0,BZ1); [[AX0,AX1,AZ0,AZ1],[BX0,BX1,BZ0,BZ1],[IX0,IX1,IZ0,IZ1],[LX0,LX1,LZ0,LZ1]].forEach(q=>block(...q,0,.25,m.rub));
  C.brokenwall(face('x',AX0+.6),AZ0,AZ1,s=>3.6,o); C.brokenwall(face('z',AZ0+.6),AX0,TX0,s=>3,o); C.brokenwall(face('z',BZ1),BX0,BX1,s=>1.6,low);
  const hx=s=>10-Math.abs(s-TCZ)*.8, hz=s=>9-Math.abs(s-TCX)*.6; C.brokenwall(face('x',TX1),TZ0,TZ1,hx,o); C.brokenwall(face('z',TZ1),TX0,TX1,hz,o); C.brokenwall(flip(face('x',TX0+.02)),TZ0,TZ1,s=>7,o); C.brokenwall(flip(face('z',TZ0+.02)),TX0,TX1,s=>10-Math.abs(s-TCX)*.6,o); block(TX0+.7,TX1-.7,TZ0+.7,TZ1-.7,0,5.6,m.dark); C.chaine(face('x',TX1),[TZ0+.55,TZ1-.55],.2,5,{w:1.1,d:.44,h:.8,q:[160,150,130]}); C.chaine(face('z',TZ1),[TX1-.55],.2,5,{w:1.1,d:.44,h:.8,q:[160,150,130]});
  rubble(AX0+.3,AX1-.3,AZ0+.3,AZ1-.3,3.6,380,{cols:HP}); rubble(BX0,BX1,BZ0,BZ1,2.6,280,{cols:HP}); rubble(LX0,LX1,LZ0,LZ1,3,200,{cols:HP}); rubble(IX0,PX,IZ0,IZ1,1.8,200,{cols:HP});
  C.tilefall(AX0+2,AX1-1,AZ0+2,AZ1-2,130,'slate',2.8); C.tilefall(BX0+2,BX1-1,BZ0+1,BZ1-1,110,'slate',2.2); C.tilefall(LX0+1,LX1-1,LZ0+1,LZ1-1,50,'slate',2.4); 
  C.brokenwall(face('x',PX),PZ0,PZ1,s=>1.6+Math.sin(s*1.7)*1.0,{kind:'refend',holes:PAR.map(p=>[p[0]-1.3,p[0]+1.3,0,4])}); { const n=H.root.children.length; C.campanile(0,0,0,{r:1.3,h:3.4,roof:3.2,n:4,part:'broken'}); const g=H.group(18.2,1.3,9.4); H.root.children.slice(n).filter(x=>x!==g).forEach(x=>g.add(x)); g.rotation.set(1.42,0,.3); }
  { const g=H.group(TCX-1.2,2.8,-5); g.rotation.set(-.3,.4,.15); add(new THREE.CylinderGeometry(1.95,1.95,.3,28),m.signW,0,0,0,g); add(new THREE.CylinderGeometry(2.15,2.15,.24,28),m.dark,0,-.05,0,g); const k=[]; for(let i=0;i<12;i++){ const t=i/12*2*PI; k.push([at(GEO(.18,.08,i%3?.35:.6),Math.sin(t)*1.55,.17,Math.cos(t)*1.55,0,t,0),[30,32,34]]); } k.push([at(GEO(.16,.08,1.4),.3,.19,.5,0,.6,0),[30,32,34]]); add(H.merge(k),m.any,0,0,0,g); }
}});
}
