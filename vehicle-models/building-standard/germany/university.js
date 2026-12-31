// German university (de-university), 4 × 4 tiles: the same plan as `university`. Kept: the big lecture hall at the back, the long small one along the front, the
// library block, the entrance hall that joins them and opens on the quad with its paths, the tall clock tower on the sunny corner.
// German: an old university of the Renaissance in red Main sandstone with pale dressings. Steep slate roofs with rows of small dormers, two great curved gables
// with scrolls to the sun, an arcade and a cut-stone gate under the board UNIVERSITÄT, a tower that turns from a square into an octagon under a curved green
// copper cap; solar rows on the library.
{
// ---------- every number (metres) ----------
const PI=Math.PI, AX0=-20, AX1=-3, AZ0=-20, AZ1=4, AE=11;                 // big lecture hall
const BX0=-20, BX1=8, BZ0=7, BZ1=20, BE=7.6, BC=(BZ0+BZ1)/2;               // small lecture hall
const IX0=-3, IX1=13, IZ0=-11, IZ1=7, IE=9.8, IC=(IZ0+IZ1)/2;              // entrance hall; its middle
const LX0=-3, LX1=12.5, LZ0=-20, LZ1=-11, LE=14.6;                         // library
const TX0=12.5, TX1=20, TZ0=-20, TZ1=-12.5, TS=28.6, TC=34.6, TO=41.4, TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2, OR=3.25;   // tower: shaft, clock stage, octagon
const DOOR=[-3.9,-.1], ROT=[[206,132,104],[195,121,93],[215,143,115],[186,112,87]], PALE=[[232,214,180],[222,202,166],[240,224,194]], LT=[255,226,160];

registerBuilding({ id:'de-university', name:'German University', role:'Researches new technology · 4 × 4 tiles', dist:116, ty:17, seed:211,

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,at,cy,bg,bb,bx,shade,pick,face,trim,mesh,GEO,block,stairs,tufts}=H, L=[], Q=[], DK=C.STAHL, P2=PALE[2];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); }, f={rahmen:'creme',style:'stone',warm:.22}, all=(S,Y)=>S.flatMap(s=>Y.map(y=>[s,y]));
  // one stone front: rough foot, red ashlar, pale string course and eave moulding, white windows in pale frames
  const front=(F,a,b,e,P,{w=1.4,h=2.2,holes=[],mid,y0=0}={})=>{ const hs=[...C.holes(P,w,h),...holes]; if(!y0) C.wall(F,a,b,.02,1.2,'bosse',{h:.6,cols:C.BOSSE,holes}); C.wall(F,a,b,y0||1.2,e-.05,'quader',{cols:ROT,holes:hs}); C.fenster(F,P,w,h,f); if(mid) C.stringcourse(F,a,b,mid,{h:.34,d:.34,q:P2}); C.stringcourse(F,a-.05,b+.05,e-.42,{h:.42,d:.42,q:P2}); };
  const q=(x,z,y0,y1,dx,dz)=>C.quoins(x,z,y0,y1,dx,dz,{q:P2,h:.75,l:1.3});

  // ---------- big lecture hall: slate hip with rows of dormers ----------
  { const FZ=face('z',AZ1),FX=face('x',AX1),R={kind:'hip',mat:'schiefer',x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AE,h:8.8,over:.6,ax:'z',ins:6}; block(AX0+.05,AX1-.05,AZ0+.05,AZ1-.05,0,AE,m.slab);
    front(FZ,AX0,AX1,AE,all(C.spread(AX0+1,AX1-1,5),[3.4,8.0]),{h:2.5,mid:5.6}); front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,7),[3.4,8.0]),{h:2.5,mid:5.6}); front(flip(face('z',AZ0)),AX0,AX1,AE,all(C.spread(AX0+1,AX1-1,5),[3.4,8.0]),{h:2.5,mid:5.6}); C.wall(FX,AZ0,AZ1,8,AE,'quader',{cols:ROT}); q(AX0,AZ1,1.2,AE-.5,-1,1); q(AX1,AZ1,1.2,AE-.5,1,1);
    C.seamroof(R); C.gauben(R,'z+',[-15,-11.5,-8],{t:.12,w:1.7,h:1.2}); C.gauben(R,'x+',[-9,-5.4,-1.8],{t:.5,w:1.6,h:.9,kind:'fleder'}); C.gauben(R,'x-',[-13,-9.5,-6,-2.5],{t:.14,w:1.7,h:1.2}); [[-14.6,-14],[-14.6,-3.4]].forEach(([x,z])=>C.schornstein(x,z,AE+3,AE+9.6,{w:1.1,d:1.6})); }

  // ---------- small lecture hall: long low wing, curved gable to the sun, tall windows ----------
  { const FZ=face('z',BZ1),FX=face('x',BX1),R={kind:'gable',mat:'schiefer',x0:BX0,x1:BX1-.95,z0:BZ0,z1:BZ1,y:BE,h:7.0,over:.6,ax:'x',overl:0,verge:0,gable:'putz',gcols:ROT,ends:[-1]}; block(BX0+.05,BX1-.05,BZ0+.05,BZ1-.05,0,BE,m.slab);
    front(FZ,BX0,BX1,BE,C.spread(BX0+.9,BX1-.9,9).map(s=>[s,4.0]),{w:1.6,h:3.5}); front(FX,BZ0,BZ1,BE,[[9.3,4.0],[17.7,4.0]],{w:1.6,h:3.5,holes:[[BC-1.7,BC+1.7,0,5.4]]}); front(flip(face('x',BX0)),BZ0,BZ1,BE,C.spread(BZ0+.9,BZ1-.9,4).map(s=>[s,4.0]),{w:1.6,h:3.5}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BE,'quader',{cols:ROT});
    C.torbogen(FX,BC,2.4,4.4,{y0:.36,cols:PALE,q:C.TANNE}); stairs(FX,BC-1.7,BC+1.7,0,2,.18,.5,C.QUADER[1]); q(BX1,BZ1,1.2,BE-.5,1,1); q(BX1,BZ0,1.2,BE-.5,1,-1); q(BX0,BZ1,1.2,BE-.5,-1,1);
    C.seamroof(R); C.giebel(FX,BZ0,BZ1,BE,BE+9.3,{kind:'schweif',cols:ROT,cap:P2,t:.9,len:1.5}); C.fenster(FX,[[BC-2,9.6],[BC+2,9.6],[BC,13.1]],1.15,1.8,f); trim(FX,BZ0,BZ1,BE+.02,.36); C.gauben(R,'z+',C.spread(-18.5,6,7),{t:.13,w:1.7,h:1.15}); C.gauben(R,'z+',[-14.8,-9.3,-3.9,1.6],{t:.55,w:1.6,h:.85,kind:'fleder'}); C.schornstein(-9.6,BC-1.6,BE+4,BE+8.4,{w:1.6,d:1.0}); lampAt(FX,BC-2.6,4.7); lampAt(FX,BC+2.6,4.7); }

  // ---------- library: high slate skirt, solar rows on the flat top ----------
  { const FZ=face('z',LZ1),FX=face('x',LX1),R={kind:'skirt',mat:'schiefer',x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LE,h:3.2,run:1.7,over:.5}; block(LX0+.05,LX1-.05,LZ0+.05,LZ1-.05,0,LE,m.slab); const S=C.spread(LX0+.8,LX1-.8,5);
    front(flip(face('z',LZ0)),LX0,LX1,LE,all(S,[3.4,7.6,11.6]),{h:2.5,mid:5.5}); C.wall(FZ,LX0,LX1,8,LE-.05,'quader',{cols:ROT}); C.wall(FX,LZ0,LZ1,.02,LE-.05,'quader',{cols:ROT}); C.stringcourse(FZ,LX0,LX1,LE-.42,{h:.42,d:.42,q:P2}); const y=C.seamroof(R).top; C.pvreihen(LX0+2.4,LX1-2.4,LZ0+2,LZ1-1.9,y,{step:1.9,d:1.4,w:1.15}); C.gauben(R,'z-',S.slice(1,4),{t:.1,w:1.6,h:1.1}); C.gauben(R,'z+',[7.4,10.2],{t:.1,w:1.6,h:1.1}); }

  // ---------- entrance hall: arcade, gate, board and the great curved gable ----------
  { const FX=face('x',IX1),FZ=face('z',IZ1),R={kind:'gable',mat:'schiefer',x0:IX0-5,x1:IX1-1.05,z0:IZ0,z1:IZ1,y:IE,h:8.2,over:.6,ax:'x',overl:0,verge:0,gable:0}; block(IX0,IX1-.05,IZ0+.05,IZ1-.05,0,IE,m.slab);
    const A=[-9.4,-6.5,2.5,5.4].map(s=>[s,.9]), W=[-9.4,-7.1,-4.6,-2,.6,3.1,5.4].map(s=>[s,7.5]), gate=[-3.9,-.1,0,5.4], hs=[...C.archholes(A,2.1,3.9),gate,...C.holes(W,1.25,2.1)]; C.archwins(FX,A,2.1,3.9,{cols:PALE,ring:[PALE[2],PALE[0]],nx:2,ny:3,warm:.45,q:[232,228,216]}); C.wall(FX,IZ0,IZ1,.02,.9,'bosse',{h:.45,holes:[gate]}); C.wall(FX,IZ0,IZ1,.9,IE-.05,'quader',{cols:ROT,holes:hs}); C.fenster(FX,W,1.25,2.1,f); C.torbogen(FX,IC,2.8,4.7,{y0:.3,cols:PALE,q:C.TANNE}); C.stringcourse(FX,IZ0,IZ1,5.6,{h:.4,d:.42,q:P2}); C.stringcourse(FX,IZ0-.1,IZ1+.1,IE-.42,{h:.45,d:.5,q:P2});
    [-7.95,-4.75,.75,3.95].forEach(s=>{ FX.bb(L,s-.3,s+.3,.9,4.2,0,.42,shade(P2,.06)); FX.bb(L,s-.42,s+.42,4.2,4.6,0,.55,shade(PALE[1],.05)); FX.bb(L,s-.42,s+.42,0,.9,0,.55,shade(PALE[1],.05)); });
    front(FZ,BX1,IX1,IE,[[10.5,3.2],[10.5,7.4]],{mid:5.6}); q(IX1,IZ1,1.2,IE-.5,1,1); q(IX1,IZ0,1.2,IE-.5,1,-1); C.seamroof(R); C.giebel(FX,IZ0,IZ1,IE,IE+11.4,{kind:'schweif',cols:ROT,cap:P2,t:1.0,len:1.6});
    C.hsign(C.off(FX,.1),IC,IE+1.75,'UNIVERSITÄT',{size:1.42,pad:.45,art:'weiss'}); C.fenster(FX,[[IC-3,14.8],[IC,14.8],[IC+3,14.8],[IC,18.6]],1.25,1.8,f); trim(FX,IZ0,IZ1,IE+.02,.4); C.gauben(R,'z+',[2.4,5.8,9.2],{t:.2,w:1.7,h:1.15}); C.gauben(R,'z+',[4.1,7.5],{t:.58,w:1.5,h:.85,kind:'fleder'}); stairs(FX,DOOR[0]-.4,DOOR[1]+.4,0,2,.15,.8,C.QUADER[1]); lampAt(FX,DOOR[0]-.1,5.0); lampAt(FX,DOOR[1]+.1,5.0); }

  // ---------- tower: square shaft, clock stage, balustrade, octagon, curved copper cap ----------
  { block(TX0+.05,TX1-.05,TZ0+.05,TZ1-.05,0,TC,m.slab); const F4=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]];
    F4.forEach(([F,a,b],i)=>{ const c=(a+b)/2,y0=i===2?LE:0,ys=[7.4,12.2,17,21.8,26].filter(y=>y>y0+3),d=i===0?[[c-1.7,c+1.7,0,5.2]]:[]; front(F,a,b,TS,ys.map(y=>[c,y]),{w:1.5,h:2.6,holes:d,y0:y0?y0-1:0}); if(!i){ C.torbogen(F,c,2.2,4.2,{y0:.3,cols:PALE,q:C.TANNE}); stairs(F,c-1.6,c+1.6,0,2,.15,.5,C.QUADER[1]); } [9.8,19.4].filter(y=>y>y0).forEach(y=>C.stringcourse(F,a,b,y,{h:.32,d:.32,q:P2})); C.wall(F,a,b,TS,TC,'quader',{cols:ROT}); C.uhr(C.off(F,.16),c,(TS+TC)/2,2.3); C.stringcourse(F,a-.25,b+.25,TC-.1,{h:.5,d:.62,q:P2}); trim(F,a,b,TS+.3,.42); C.balustrade(F,a-.1,b+.1,TC+.35,{h:1.05,q:P2,step:3.7,urns:.62}); });
    [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1]].forEach(([x,z,a,b])=>{ q(x,z,1.2,TS-.5,a,b); q(x,z,TS+.6,TC-.2,a,b); }); block(TX0+.05,TX1-.05,TZ0+.05,TZ1-.05,TC,TC+.4,m.deck);
    // octagon
    add(cy(OR+.1,OR+.1,TO-TC,8),m.black,TCX,(TO+TC)/2,TCZ).rotation.y=PI/8; const hw=OR*Math.tan(PI/8); for(let k=0;k<8;k++){ const F=C.facet(TCX,TCZ,OR,k*PI/4), P=[[0,TC+3.7]]; C.wall(F,-hw,hw,TC+.4,TO-.4,'quader',{cols:ROT,holes:C.holes(P,1.15,3.2)}); C.fenster(F,P,1.15,3.2,{...f,style:'plain',warm:.6}); [-1,1].forEach(e=>F.bb(L,Math.min(e*hw,e*(hw-.26)),Math.max(e*hw,e*(hw-.26)),TC+.4,TO-.4,.05,.26,shade(P2,.08))); F.bb(L,-hw-.25,hw+.25,TO-.45,TO-.05,0,.55,shade(P2,.06)); F.bb(L,-hw-.12,hw+.12,TC+.4,TC+.8,0,.3,shade(PALE[1],.06)); }
    C.haube(TCX,TCZ,TO-.05,OR+.95,11.6,{ball:1}); }

  // ---------- quad: paths and lamp posts ----------
  { const S=[]; const path=(x0,x1,z0,z1)=>{ const nx=Math.max(1,Math.round((x1-x0)/1.5)),nz=Math.max(1,Math.round((z1-z0)/1.5)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(S,x0+i*(x1-x0)/nx+.03,x0+(i+1)*(x1-x0)/nx-.03,0,.1,z0+j*(z1-z0)/nz+.03,z0+(j+1)*(z1-z0)/nz-.03,shade([190,184,170],.16)); };
    path(IX1+1.8,19.6,DOOR[0]-.8,DOOR[1]+.8); path(BX1+.2,IX1+3,12.4,14.6); path(14.6,17,DOOR[1]+.8,12.4); path(BX1+.2,14.6,12.4,14.6);
    // low stone edging round the lawns and three lamp posts
    [[14.6,19.6,DOOR[1]+.8],[BX1,14.6,12.2]].forEach(([a,b,z])=>bb(S,a,b,0,.3,z-.15,z+.15,[200,194,180]));
    mesh(S); [[18.8,-7],[18.8,4.6],[11,16.8]].forEach(([x,z])=>{ add(bg([x,0,z],[x,4.4,z],.1,.07,6),m.dark); add(GEO2(.7,.22,.7),m.dark,x,4.5,z); add(GEO2(.5,.1,.5),m.lamp,x,4.36,z); });
    function GEO2(a,b,c){ return GEO(a,b,c); } }

  mesh(L); mesh(Q,m.sign); tufts([[19.6,19.6],[-20,20.2],[19.8,-20.2],[13.6,-11.6]]);
} });
}
