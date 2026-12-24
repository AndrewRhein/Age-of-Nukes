// Russian barn (ru-farm), 3 x 3 tiles: the same plan as `farm`. Kept: the row of three tall grain bins with their catwalk, the elevator leg
// with spouts to every bin, the monitor barn with a raised centre nave, the X-braced doors, hay bales and fuel tank.
// Russian: a collective-farm barn with whitewashed brick walls and bare red brick piers, weathered board gables, long green standing-seam
// roofs with louvred wooden ridge vents and the roof sign КОЛХОЗ, numbered bins under green cones, a hipped elevator head with a star, and a
// brick water tower with a board-clad tank and tent roof where the US barn has its dryer.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const BX0=-19, BX1=4, BZ0=-3, BZ1=15;                 // machine barn
const NZ0=2.5, NZ1=9.5, NC=(NZ0+NZ1)/2;               // raised centre nave between the two aisles
const EA=7.6, ES=10.4, EN=12.8, RN=2.4, OV=.8;        // aisle eaves, aisle roof at the nave wall, nave eaves, nave rise, overhang
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=15.4, CR=BR*.56, PEAK=BH+CR;   // grain bins in a row along the sunny side
const LX=6.6, LZ=8.2, LH=33, LW=1.2;                  // bucket elevator leg: lattice tower centre, head height, half width
const KZ=[9.55,10.45];                                // leg casings stand on the +Z face of the tower
const DX=2.2, DZ=-15.6, DH=20.5, DW=2.2, DD=1.8;      // tower dryer behind the leg
const CWY=PEAK+1.15;                                  // catwalk over the bin roofs
const GALV=[[196,202,204],[186,193,196],[206,211,212],[178,186,190]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const WX=DX, WZ=DZ, WR=1.75, TR=2.75, WY=14.2, TY=20.4;                     // water tower: centre, shaft radius, tank radius, tank foot, tank eave
const BRK=6.7;                                                              // whitewashed brick up to here on the gable ends, boards above
const OLDB=[[150,131,106],[138,119,95],[162,143,118],[126,108,86]], WB=[[222,216,202],[212,205,190],[232,227,214],[200,192,176]];
const SDR=[-11.4,-4.2], MDR=[-2.4,2.8], DHT=6.2, NDR=[NZ0+.9,NZ1-.9], WINZ=[[-13.95,3.75]], WINX=[[-.3,3.75],[12.4,3.75]], PIER=[BX0+.45,-15.8,-12.05,-3.6,BX1-.45];
const tf=z=>z<NZ0?EA+(ES-EA)*(z-BZ0)/(NZ0-BZ0):z>NZ1?EA+(ES-EA)*(BZ1-z)/(BZ1-NZ1):EN+.15;
const YE=EA-(ES-EA)*OV/(BZ1-NZ1);
// every roof once: front and back aisle, nave
const RFS=C=>({ f:{kind:'lean',A:[BX0-OV,YE+.1,BZ1+OV],B:[BX1+OV,YE+.1,BZ1+OV],C:[BX1+OV,ES+.1,NZ1],D:[BX0-OV,ES+.1,NZ1],cols:C.GREEN,snow:1},
  b:{kind:'lean',A:[BX1+OV,YE+.1,BZ0-OV],B:[BX0-OV,YE+.1,BZ0-OV],C:[BX0-OV,ES+.1,NZ0],D:[BX1+OV,ES+.1,NZ0],cols:C.GREEN,snow:0},
  n:{kind:'gable',ax:'x',x0:BX0+.1,x1:BX1-.1,z0:NZ0,z1:NZ1,y:EN-.1,h:RN+.35,over:OV,cols:C.GREEN,gable:'boards',gcols:OLDB,band:0,snow:0} });
// barn walls: whitewashed brick, bare red piers, weathered boards in the gable ends. h = how high they are, boards 0 = brick only
const walls=(H,C,{h=EA,boards=1,back=1}={})=>{ const {face}=H,FZ=face('z',BZ1),FX=face('x',BX1), hz=[[SDR[0],SDR[1],0,DHT+.2],[MDR[0]-.6,MDR[1]+.6,0,DHT+.7],[-17.9,-16.1,0,3.1],...C.holes(WINZ,2.1,2.7)], hx=[[NDR[0]-.6,NDR[1]+.6,0,6.9],...C.holes(WINX,2.1,2.7)], top=Math.min(h,EA-.1), t2=Math.min(h,BRK);
  C.brick(FZ,BX0+.05,BX1-.05,.9,top,{cols:WB,holes:hz}); C.brick(FX,BZ0+.05,BZ1-.05,.9,t2,{cols:WB,holes:hx}); C.rustic(FZ,BX0,BX1,.02,.9,{h:.45,holes:hz}); C.rustic(FX,BZ0,BZ1,.02,.9,{h:.45,holes:hx});
  PIER.forEach(s=>C.brick(FZ,s-.42,s+.42,.9,top,{len:.84,d1:.4})); [BZ0+.45,NZ0,NZ1,BZ1-.45].forEach(s=>C.brick(FX,s-.42,s+.42,.9,t2,{len:.84,d1:.4}));
  if(back){ C.brick(C.flip(face('x',BX0)),BZ0+.05,BZ1-.05,.05,t2,{cols:WB,len:1.8,h:.6}); C.brick(C.flip(face('z',BZ0)),BX0+.05,BX1-.05,.05,top,{cols:WB,len:1.8,h:.6}); }
  if(boards) [FX,C.flip(face('x',BX0))].forEach(F=>{ [[BZ0+.05,NZ0],[NZ0,NZ1],[NZ1,BZ1-.05]].forEach(([a,b])=>C.boards(F,a,b,BRK+.1,EN+.2,{cols:OLDB,vert:1,w:.5,holes:F===FX?[[NDR[0]-.6,NDR[1]+.6,0,6.9]]:[],top:z=>tf(z)-.12})); }); };
// round wall of small bricks or boards. cut(i) = ragged top
const drum=(H,x,z,r0,r1,y0,y1,n,rows,cols,{t=.22,v=.24,cut=null,odd=1}={})=>{ const {at,GEO,shade,pick,mesh,PI}=H,L=[],e=(y1-y0)/rows; for(let j=0;j<rows;j++){ const r=r0+(r1-r0)*(j+.5)/rows; for(let i=0;i<n;i++){ const a=(i+(odd?j%2/2:0))/n*2*PI,top=cut?Math.min(y1,cut(i)):y1,a0=y0+j*e,b0=Math.min(top,a0+e); if(b0-a0<.1) continue; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,b0-a0-.05,t),x+Math.sin(a)*r,(a0+b0)/2,z+Math.cos(a)*r,0,a,0),shade(pick(cols),v)]); } } mesh(L); };
// brick water tower: shaft to `up`, board-clad tank 1 whole, .5 bare timber frame, 0 none
const wtower=(H,C,{up=WY,tank=1}={})=>{ const {add,cy,m,mesh,at,GEO,bb,bg,shade,pick,PI,YEL}=H,L=[]; add(cy(WR+.75,WR+.9,.6,20),m.slab,WX,.3,WZ); add(cy(WR-.05,WR-.05,up-.1,20),m.black,WX,up/2,WZ);
  drum(H,WX,WZ,WR+.35,WR+.2,.6,2.2,14,2,C.GRANITE); const rows=y=>Math.max(1,Math.round(y/.5)); drum(H,WX,WZ,WR+.05,WR-.1,2.2,up-(up>=WY?1.6:0),16,rows(up-2.2-(up>=WY?1.6:0)),C.BRICK); [5.2,9].filter(y=>y<up-1).forEach(y=>drum(H,WX,WZ,WR+.12,WR+.12,y,y+.5,16,1,C.PALEBRICK));
  // tall slits with white surrounds up the two camera sides, iron door
  const slit=(t,y,h=1.5)=>{ const x=WX+Math.sin(t)*WR,z=WZ+Math.cos(t)*WR; L.push([at(GEO(1.05,h+.5,.34),x,y,z,0,t,0),shade(C.WHITE,.08)],[at(GEO(.6,h,.46),x,y,z,0,t,0),[44,62,70]]); }; [[1.35,6.9],[1.35,10.8],[.2,6.9],[.2,10.8]].forEach(([t,y])=>y<up-1.5&&slit(t,y)); if(up>4){ const t=.8,x=WX+Math.sin(t)*(WR+.25),z=WZ+Math.cos(t)*(WR+.25); L.push([at(GEO(1.5,2.9,.4),x,1.75,z,0,t,0),shade(C.WHITE,.08)],[at(GEO(1.1,2.5,.55),x,1.6,z,0,t,0),C.DOOR]); }
  if(up>=WY) [[.12,WY-1.6],[.42,WY-1.08],[.74,WY-.55]].forEach(([d,y],i)=>drum(H,WX,WZ,WR+d,WR+d,y,y+.52,18,1,i===1?C.PALEBRICK:C.BRICK,{t:.6}));
  if(tank===.5){ for(let i=0;i<10;i++){ const a=i/10*2*PI,b=(i+1)/10*2*PI,p=(k,y)=>[WX+Math.sin(k)*TR,y,WZ+Math.cos(k)*TR]; L.push([bg(p(a,WY),p(a,TY),.13,.13,4),shade(pick(C.WOOD),.2)]); [WY+.2,WY+3,TY-.1].forEach(y=>L.push([bg(p(a,y),p(b,y),.12,.12,4),shade(pick(C.WOOD),.2)])); } add(cy(TR-.4,TR-.4,.3,16),m.slab,WX,WY+.05,WZ); }
  if(tank===1){ add(cy(TR-.08,TR-.08,TY-WY,20),m.black,WX,(WY+TY)/2,WZ); drum(H,WX,WZ,TR,TR,WY,TY,30,2,OLDB,{odd:0,t:.2}); [WY+.35,WY+3.05,TY-.4].forEach(y=>L.push([at(cy(TR+.2,TR+.2,.26,30),WX,y,WZ),[74,80,84]])); add(cy(TR+.2,TR+.2,.45,30),m.team,WX,TY-1.15,WZ);
    [1.35,.2].forEach(t=>{ const x=WX+Math.sin(t)*TR,z=WZ+Math.cos(t)*TR; L.push([at(GEO(1.3,1.3,.36),x,WY+1.75,z,0,t,0),shade(C.WHITE,.08)],[at(GEO(.85,.85,.48),x,WY+1.75,z,0,t,0),[62,98,110]]); });
    C.seamroof({kind:'tent',x:WX,z:WZ,r:TR,y:TY,h:4.0,n:8,cols:C.GREEN,finial:'ball',band:0,s:.6,tw:.7,th:1.6,snow:0}); for(let y=.7;y<TY-.6;y+=.55) L.push([at(GEO(.07,.07,.6),WX+TR+.42,y,WZ-.5),[60,66,70]]); [-.8,-.2].forEach(o=>bb(L,WX+TR+.38,WX+TR+.46,0,TY-.3,WZ+o-.05,WZ+o+.05,[60,66,70])); [1.2,5,9,12.6].forEach(y=>[-.8,-.2].forEach(o=>bb(L,WX,WX+TR+.4,y,y+.09,WZ+o-.04,WZ+o+.04,[60,66,70]))); }
  if(L.length) mesh(L); };
// plank doors with white X bracing
const xdoor=(H,F,a,b,h)=>{ const {m,shade,pick,mesh}=H; F.bx(a,b,.05,h,0,.1,m.black); const L=[],c=(a+b)/2,P=[[92,118,112],[82,107,102],[101,128,121]]; for(let i=0;i<Math.round((b-a)/.6);i++){ const w=(b-a)/Math.round((b-a)/.6); F.bb(L,a+i*w+.03,a+(i+1)*w-.03,.1,h-.05,.08,.22,shade(pick(P),.18)); } [[a,c],[c,b]].forEach(([p,q])=>{ F.bb(L,p,q,.1,.42,.2,.36,W); F.bb(L,p,q,h-.42,h-.05,.2,.36,W); F.bb(L,p,p+.32,.1,h,.2,.36,W); F.bb(L,q-.32,q,.1,h,.2,.36,W); F.bar(L,[p+.2,.4],[q-.2,h-.4],.24,.34,W); F.bar(L,[p+.2,h-.4],[q-.2,.4],.24,.34,W); }); F.bb(L,a-.6,b+.6,h+.05,h+.45,0,.6,DK); mesh(L); };
const SOOT=[[70,68,66],[58,56,54],[84,80,76],[96,92,88]];

// grain bin: corrugated rings over a concrete footing, stiffeners, cone roof with ribs, ladder, roof stair, aeration fan.
// cut(i) gives a ragged top per panel column (for the wrecks), roof:0 leaves it open
const bin=(H,x,z,{h=BH,roof=1,band=1,cols=GALV,cut=null,fan=1,ladder=1,num=null}={})=>{
  const {mesh,at,cy,GEO,shade,pick,PI,THREE,add,m,bg,bb,YEL}=H, n=22, rows=Math.round(h/1.71), e=h/rows, L=[], S=[];
  add(cy(BR+.7,BR+.85,.5,28),m.slab,x,.25,z);
  for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=cut?Math.max(0,Math.min(h,cut(i))):h; for(let j=0;j<rows;j++){ const y0=.5+j*e, y1=Math.min(.5+top,y0+e)-.06; if(y1-y0<.25) continue; L.push([at(GEO(2*BR*Math.tan(PI/n)-.06,y1-y0-.04,.2),x+Math.sin(t)*BR,(y0+y1)/2+.02,z+Math.cos(t)*BR,0,t,0),shade(pick(cols),.26)]); } }
  mesh(L); const hb=cut?Math.max(.6,Math.min(h,...Array.from({length:n},(_,i)=>cut(i)))):h; add(cy(BR-.05,BR-.05,hb,n),m.black,x,.5+hb/2,z);
  // horizontal corrugation lines and vertical stiffeners, only where the wall still stands
  if(!cut){ for(let j=0;j<rows;j++) for(let k=1;k<5;k++) S.push([at(cy(BR+.15,BR+.15,.12,n),x,.5+j*e+k*e/5,z),shade(cols[0].map(a=>a*.66),.08)]); for(let i=0;i<n;i+=2){ const t=i/n*2*PI; S.push([at(GEO(.16,h,.14),x+Math.sin(t)*(BR+.16),.5+h/2,z+Math.cos(t)*(BR+.16),0,t,0),shade(cols[1].map(a=>a*.9),.1)]); } }
  if(roof){ const R0=BR+.38; add(cy(R0+.04,R0+.04,.24,n*2),m.dark,x,.5+h+.02,z); const D=[]; for(let i=0;i<n;i++) D.push([at(new THREE.ConeGeometry(R0,CR,n,1,true,i/n*2*PI,2*PI/n-.03),x,.5+h+CR/2+.08,z),shade(pick(cols===GALV?[[66,102,86],[58,92,78],[76,113,95],[51,84,71]]:cols),.22)]); mesh(D); add(new THREE.ConeGeometry(R0-.08,CR-.05,n),m.black,x,.5+h+CR/2,z);
    for(let i=0;i<n;i+=2){ const t=i/n*2*PI; S.push([bg([x+Math.sin(t)*(R0+.02),.5+h+.18,z+Math.cos(t)*(R0+.02)],[x+Math.sin(t)*.9,.5+h+CR-.1,z+Math.cos(t)*.9],.07,.07,4),[88,126,108]]); }
    S.push([at(cy(.95,1.15,.5,14),x,.5+h+CR-.05,z),W],[at(cy(.6,.6,.4,12),x,.5+h+CR+.35,z),DK]);
    // roof vents and a stair with hand rail up the sunny side of the cone
    [1.0,3.1,5.2].forEach(t=>S.push([at(GEO(.7,.45,.7),x+Math.sin(t)*R0*.62,.5+h+CR*.38+.25,z+Math.cos(t)*R0*.62,0,t,0),W]));
    const ts=1.75, P=(k,up)=>[x+Math.sin(ts)*(R0-k*(R0-1.1)),.5+h+.2+k*(CR-.3)+up,z+Math.cos(ts)*(R0-k*(R0-1.1))]; for(let k=0;k<10;k++){ const p=P(k/9,.12); S.push([at(GEO(.75,.08,.3),...p,0,ts,0),[90,96,100]]); } [-.45,.45].forEach(o=>{ const q=[Math.cos(ts)*o,0,-Math.sin(ts)*o], a=P(0,1.05), b=P(1,1.05); S.push([bg([a[0]+q[0],a[1],a[2]+q[2]],[b[0]+q[0],b[1],b[2]+q[2]],.05,.05,4),YEL]); for(let k=0;k<4;k++){ const p=P(k/3,0); S.push([bg([p[0]+q[0],p[1],p[2]+q[2]],[p[0]+q[0],p[1]+1.05,p[2]+q[2]],.05,.05,4),YEL]); } }); }
  if(band) add(cy(BR+.22,BR+.22,.5,n*2),m.team,x,.5+h-1.0,z);
  // caged ladder on the sunny side
  if(ladder){ const t=2.4, lx=x+Math.sin(t)*(BR+.45), lz=z+Math.cos(t)*(BR+.45), up=cut?Math.min(h,cut(Math.round(t/(2*PI)*n-.5)))*.8:h; for(let y=.9;y<up;y+=.5) S.push([at(GEO(.12,.07,.7),lx,.5+y,lz,0,t,0),DK]); [-.36,.36].forEach(o=>S.push([at(GEO(.08,up-1,.08),lx+Math.cos(t)*o,.5+(up+1)/2,lz-Math.sin(t)*o),DK])); for(let y=3;y<up;y+=1.4){ const c=at(new THREE.TorusGeometry(.5,.04,4,10,PI),0,0,0,PI/2,0,0); c.rotateY(t+PI/2); c.translate(x+Math.sin(t)*(BR+.75),.5+y,z+Math.cos(t)*(BR+.75)); S.push([c,DK]); } }
  // aeration fan on the base, facing the camera side
  if(fan){ const t=.6, fx=x+Math.sin(t)*(BR+.75), fz=z+Math.cos(t)*(BR+.75); S.push([at(GEO(1.6,1.3,1.1),fx,1.45,fz,0,t,0),[176,182,184]],[at(cy(.72,.72,.9,14),x+Math.sin(t)*(BR+1.6),1.55,z+Math.cos(t)*(BR+1.6),PI/2,t,0),[214,170,46]],[at(cy(.45,.45,.7,10),x+Math.sin(t)*(BR+2.3),1.55,z+Math.cos(t)*(BR+2.3),PI/2,t,0),[60,64,66]],[at(GEO(1.0,.5,1.0),x+Math.sin(t)*(BR+1.6),.5,z+Math.cos(t)*(BR+1.6),0,t,0),[150,148,142]]);
    // manhole door
    const d=2.4; S.push([at(GEO(1.2,1.0,.12),x+Math.sin(d)*(BR+.2),1.3,z+Math.cos(d)*(BR+.2),0,d,0),[150,156,160]]); }
  if(num){ const C=RU(H),N=[]; C.letters(N,H.face('x',x+BR+.1),z,h*.52,num,3.0,[134,46,36],{d0:0,d1:.24}); mesh(N,m.sign); }
  if(S.length) mesh(S);
};

registerBuilding({ id:'ru-farm', name:'Russian Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const {skin,CONC,CLAD,STEEL,THREE,add,extrude,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,roof,ridge,lattice,pipe,YEL,RED,c8,wheels,place,tufts}=H, C=RU(H), RF=RFS(C);
  const flip=C.flip;
  const xw=(pts,mt)=>{ const g=extrude(pts,BX1-BX0-.2,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(BX0+BX1)/2; };

  // ---------- monitor barn: tall centre nave with clerestory, lean-to aisles either side ----------
  { block(BX0,BX1,BZ0,BZ1,0,1.2,m.slab); block(BX0+.1,BX1-.1,BZ0+.1,NZ0,1.2,EA,m.clad); block(BX0+.1,BX1-.1,NZ1,BZ1-.1,1.2,EA,m.clad); block(BX0+.1,BX1-.1,NZ0,NZ1,1.2,EN,m.clad);
    xw([[BZ0+.1,EA],[NZ0,EA],[NZ0,ES]],m.clad); xw([[NZ1,EA],[BZ1-.1,EA],[NZ1,ES]],m.clad); xw([[NZ0,EN],[NZ1,EN],[NC,EN+RN-.1]],m.clad);
    C.seamroof(RF.f); C.seamroof(RF.b); C.seamroof(RF.n);
    const FZ=face('z',BZ1), FX=face('x',BX1), NF=face('z',NZ1), SD=SDR, MD=MDR, DH1=DHT, ND=NDR; walls(H,C);
    C.windows(FZ,WINZ,2.1,2.7,{style:'arch',nx:3,ny:3,warm:.2,k:.8}); C.windows(FX,WINX,2.1,2.7,{style:'arch',nx:3,ny:3,warm:.2,k:.8});
    // clerestory over the aisle roof with the farm's board in the middle
    glaze(NF,BX0+.6,BX1-.6,ES+.35,EN-.3,18,1,{warm:.16,fr:0}); glaze(flip(face('z',NZ0)),BX0+.6,BX1-.6,ES+.35,EN-.3,18,1,{warm:.1,fr:0}); posts(NF,[BX0+.4,-13.5,-8,-2.5,BX1-.4],ES,EN,.18,.3); C.roofsign(face('z',NZ1+OV-.1),-8.4,EN+.1,'КОЛХОЗ',{size:2.3,back:.5});
    xdoor(H,FZ,SD[0],SD[1],DH1); shutter(FZ,MD[0],MD[1],.1,DH1+.1,[126,146,134]); hazard(FZ,MD[0]-.6,MD[0],0,DH1+.2,0,.55,1); hazard(FZ,MD[1],MD[1]+.6,0,DH1+.2,0,.55,1); FZ.bx(MD[0]-.8,MD[1]+.8,DH1+.2,DH1+.65,0,.7,m.steel);
    shutter(FX,ND[0],ND[1],.1,6.3,[126,146,134]); hazard(FX,ND[0]-.6,ND[0],0,6.4,0,.55,1); hazard(FX,ND[1],ND[1]+.6,0,6.4,0,.55,1); FX.bx(ND[0]-.8,ND[1]+.8,6.4,6.95,0,.9,m.steel);
    { const L=[],Q=[]; FZ.bb(L,-17.9,-16.1,.1,3.05,0,.3,W); FZ.bb(L,-17.7,-16.3,.15,2.85,.15,.4,C.DOOR); FZ.bb(L,-17.45,-16.55,1.8,2.6,.36,.44,[128,186,200]); FZ.bb(L,-18.3,-15.7,3.15,3.35,0,1.4,shade(C.GREEN[0],.1)); FZ.bb(L,-18.2,-15.8,0,.2,0,1.1,[190,190,184]);
      [[FZ,-7.8,6.7],[FZ,.2,6.9],[FZ,-17,3.6],[FX,NC,7.3]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
      [BZ0+.1,NZ0,NZ1,BZ1-.1].forEach(z=>FX.bb(L,z-.2,z+.2,BRK,tf(z)-.3,.05,.32,W));
      [BX0-.3,-12,-0.4].forEach(x=>pipe(L,[[x,YE+.05,BZ1+OV+.05],[x,YE-.5,BZ1+.52],[x,.15,BZ1+.52]],.13,W));
      // grain-ear sign in the gable
      const sy=10.6; FX.bb(L,NC-1.5,NC+1.5,sy-1.3,sy+1.5,.1,.3,C.SIGNRED); const G=[[222,182,92],[206,166,80],[232,196,112]]; FX.bb(Q,NC-.06,NC+.06,sy-1.1,sy+1.25,.3,.42,G[0]); for(let k=0;k<5;k++) [-1,1].forEach(s=>{ const g=GEO(.12,.55,.26); g.rotateX(s*.55); g.rotateY(PI/2); g.translate(BX1+.4,sy-.5+k*.38,NC+s*.22); Q.push([g,pick(G)]); }); Q.push([at(GEO(.12,.4,.24),BX1+.4,sy+1.4,NC),G[2]]);
      // skylights in the aisle roof
      const qa=Math.atan2(ES-EA,BZ1-NZ1); for(let i=0;i<5;i++) for(let j=0;j<2;j++) for(let k=0;k<2;k++) Q.push([at(GEO(.86,.14,.86),-16.6+i*4.3+j*.95,ES-Math.sin(qa)*(2.3+k*.95)+.42,NZ1+Math.cos(qa)*(2.3+k*.95),qa,0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]);
      mesh(L); mesh(Q,m.sign); }
    // louvred wooden vents riding the ridge under their own little roofs
    [-15,-7.5,0].forEach(x=>{ const y=EN+RN, a=x-1.15,b=x+1.15,c=NC-.85,d=NC+.85,L=[]; block(a,b,c,d,y-.5,y+1.55,m.black); [face('x',b),face('z',d),flip(face('x',a)),flip(face('z',c))].forEach((F,k)=>{ const [s0,s1]=k%2?[a,b]:[c,d]; for(let i=0;i<4;i++) F.bb(L,s0+.1,s1-.1,y+.12+i*.36,y+.38+i*.36,0,.12,shade(pick(OLDB),.15)); [s0,s1].forEach(s=>F.bb(L,s-.12,s+.12,y-.4,y+1.55,0,.18,W)); }); mesh(L); C.seamroof({x0:a,x1:b,z0:c,z1:d,y:y+1.55,h:.85,over:.35,kind:'gable',ax:'x',cols:C.GREEN,gcols:OLDB,tw:.6,th:1.4,s:.5,band:0,snow:0}); });
    trim(FX,BZ0,BZ1,BRK+.55,.4); }

  // ---------- grain bins ----------
  BIZ.forEach((z,i)=>bin(H,BIX,z,{num:String(3-i)}));

  // ---------- bucket elevator leg: lattice tower, twin casings, head house, distributor and spouts ----------
  { const L=[],GQ=[188,194,196];
    lattice(L,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]);
    // casings from the boot to the head
    KZ.forEach(z=>{ bb(L,LX-.34,LX+.34,1.8,LH,z-.27,z+.27,[176,184,188]); for(let y=4;y<LH;y+=2.4) bb(L,LX-.42,LX+.42,y,y+.16,z-.35,z+.35,[128,136,140]); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,[176,182,184]); bb(L,LX-1.4,LX+1.4,2.2,2.4,LZ+.9,LZ+3.0,DK);
    // landings with rails, ladder up the sunny side
    [11,21,CWY-.4].forEach(y=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>{ L.push([bg([a,y+1.05,b],[c,y+1.05,d],.05,.05,4),YEL],[bg([a,y+.55,b],[c,y+.55,d],.05,.05,4),YEL]); }); });
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,DK); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,DK));
    // head house on top with drive, rail and warning light
    bb(L,LX-1.6,LX+1.6,LH,LH+2.6,LZ-1.4,LZ+2.6,[208,214,216]); C.seamroof({x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6,y:LH+2.6,h:1.5,over:.5,cols:C.GREEN,s:.5,tw:.6,th:1.4,band:0,snow:0}); C.star3(LX,LH+4.9,LZ+.6,1.15); L.push([bg([LX,LH+3.8,LZ+.6],[LX,LH+4.5,LZ+.6],.07,.07,5),DK]); bb(L,LX+1.6,LX+2.3,LH+.4,LH+1.6,LZ+1.2,LZ+2.2,[60,96,140]); L.push([at(cy(.32,.32,.9,10),LX+1.95,LH+1.0,LZ+.6,PI/2),[70,74,78]]);
    for(let i=0;i<4;i++) bb(L,LX-1.61,LX+1.61,LH+.2+i*.6,LH+.24+i*.6,LZ-1.41,LZ+2.61,[150,156,160]);
    // distributor and the spouts to each bin
    L.push([at(cy(.85,.85,1.3,14),LX,LH-4.2,LZ),[206,212,214]],[at(new THREE.ConeGeometry(.85,1.0,14).rotateX(PI),LX,LH-5.35,LZ),[186,192,194]]); bb(L,LX-.3,LX+.3,LH-3.6,LH,LZ+.8,LZ+1.4,shade(GALV[0],.1));
    BIZ.forEach(z=>pipe(L,[[LX+.4,LH-5.6,LZ],[BIX,PEAK+.35,z]],.19,[160,168,172]));
    // catwalk truss from the tower across the bin roofs
    const d=V(BIX-LX-LW,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW,CWY,LZ],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.55,GQ,.1); lattice(L,[BIX,CWY,BIZ[2]],[BIX,CWY,BIZ[0]-1],[0,1,0],[1,0,0],.55,GQ,.1);
    for(let z=BIZ[0]-1;z<BIZ[2];z+=.7) bb(L,BIX-.6,BIX+.6,CWY+.55,CWY+.65,z,z+.6,[130,136,140]); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY+1.65,BIZ[0]-1],[BIX+o,CWY+1.65,BIZ[2]],.05,.05,4),YEL]); for(let z=BIZ[0]-1;z<=BIZ[2]+.1;z+=1.9) L.push([bg([BIX+o,CWY+.6,z],[BIX+o,CWY+1.65,z],.05,.05,4),YEL]); });
    BIZ.forEach(z=>bb(L,BIX-.25,BIX+.25,PEAK+.5,CWY-.5,z-.25,z+.25,DK));
    // dump pit with grate in front of the boot
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,[156,154,148]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,[40,42,44]); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    // unload conveyor from the bin bases along the yard to the boot
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,[200,160,44]); BIZ.slice(0,2).forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,[150,148,142])); bb(L,8.2,9.0,0,.75,-9.2,-8.6,[150,148,142]); bb(L,8.2,9.0,0,.75,.2,.8,[150,148,142]);
    mesh(L); trim(face('x',LX+1.6),LZ-1.4,LZ+2.6,LH+1.9,.2); trim(face('z',LZ+2.6),LX-1.6,LX+1.6,LH+1.9,.2);
    [[LX-2.0,LZ-1.8],[LX+2.0,LZ+3.0]].forEach(([x,z])=>{ add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,LH+3.05,z).name='beaconOn'; const d=add(new THREE.SphereGeometry(.24,8,6),m.dark,x,LH+3.05,z); d.name='beaconOff'; d.visible=false; }); }

  // ---------- brick water tower in the dryer's place ----------
  wtower(H,C);

  // ---------- props: round hay bales, fuel tank ----------
  { const L=[];
    // round hay bales: net-wrapped, stacked against the barn front
    const HB=[[206,176,104],[194,162,92],[214,186,116]]; const bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.length=0; L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); mesh(L); };
    [[-17.6,16.8],[-17.6,18.6],[-14.6,16.8]].forEach(([x,z])=>bale(x,0,z)); [[-16.2,16.8],[-16.2,18.6],[-13.2,16.8],[-13.2,18.6],[-14.6,18.6]].forEach(([x,z])=>bale(x,0,z)); [[-16.9,17.7],[-14,17.7]].forEach(([x,z])=>bale(x,1.6,z));
    // diesel tank on a bund at the far end
    const T=[]; bb(T,-20,-17.6,0,.5,4.6,9.4,[160,158,152]); T.push([at(cy(.95,.95,3.6,16),-18.8,1.6,7,PI/2),[200,62,48]]); [-1.2,1.2].forEach(o=>bb(T,-19.4,-18.2,.5,.9,7+o-.2,7+o+.2,DK)); mesh(T); }
  tufts([[-19.6,12.4],[4.8,15.6],[18.6,-8.8],[-2,-18.6],[11.8,17.6]]);
},

// 1: barn slab and first columns, bin footings with the first ring on the front bin, leg footing, steel and sheets on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,lattice,mesh,bb,at,cy,GEO,shade,pick,PRIMER,YEL,add}=H, C=RU(H);
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); { const hz=[[-17.9,-16.1,0,3.1],[SDR[0],SDR[1],0,6]],FZ=face('z',BZ1),FX=face('x',BX1); block(BX0+.1,SDR[0],BZ1-.6,BZ1-.05,.4,1.9,m.slab); C.rustic(FZ,BX0,BX1,.02,.9,{h:.45,holes:hz}); C.rustic(FX,BZ0,BZ1,.02,.9,{h:.45,holes:[[NDR[0]-.6,NDR[1]+.6,0,6]]}); C.brick(FZ,BX0+.05,-12,.9,2.9,{cols:WB,holes:hz,top:s=>2.9-(s+19)*.17}); C.brick(FZ,BX0+.03,BX0+.87,.9,3.2,{len:.84,d1:.4}); block(BX1-.6,BX1-.05,9.4,BZ1-.1,.4,1.3,m.slab); C.brick(FX,9.4,BZ1-.05,.9,2.4,{cols:WB,top:s=>1.3+(s-9.4)*.2}); } steelframe(BX0+.7,BX1-.7,BZ0+.7,BZ1-.7,EA,{nx:6,nz:4,floors:1,upto:.5,cols:C.WOOD});
  BIZ.forEach((z,i)=>i===2?bin(H,BIX,z,{h:1.7,roof:0,band:0,fan:0,ladder:0}):add(cy(BR+.7,BR+.85,.5,28),m.slab,BIX,.25,z));
  const L=[]; lattice(L,[LX,0,LZ],[LX,4.6,LZ],[1,0,0],[0,0,1],LW,[188,194,196],.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); wtower(H,C,{up:2.8,tank:0});
  // curved bin sheets in crates, primed beams, a coil of roof sheet
  for(let k=0;k<7;k++) for(let j=0;j<2;j++) bb(L,12.8+j*2.4,14.9+j*2.4,.1+k*.2,.27+k*.2,14.2,16.6,shade(pick(GALV),.2)); [[12.6,15.4],[17.4,15.4]].forEach(([x,z])=>bb(L,x-.1,x+.1,0,1.6,z-1.4,z+1.4,[176,182,186]));
  for(let i=0;i<8;i++) bb(L,-8,2,.5+(i>>1)*.36,.82+(i>>1)*.36,10+(i%2)*.7,10.42+(i%2)*.7,shade(pick(C.WOOD),.3)); for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,-4+i*.55,-3.5+i*.55,.5+k*.36,.82+k*.36,4,6.6,shade(pick(C.BRICK),.2));
  for(let k=0;k<6;k++) bb(L,-16,-10,.5+k*.22,.68+k*.22,2,4.4,shade(pick(C.GREEN),.2));
  [[BX1+.6,BZ1+.4],[BX0-.4,BZ1+.4],[BX1+.6,BZ0-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(9.4,16.6,0);
},

// 2: barn frame with rafters and scaffold, one bin finished and jacked up, the next half-high with its roof riding on it, the leg tower rising
build2(H){
  const {m,block,face,siteboard,steelframe,scaffold,lattice,mesh,bb,shade,pick}=H, C=RU(H), RF=RFS(C);
  block(BX0,BX1,BZ0,BZ1,0,.9,m.slab); walls(H,C,{h:3.2,boards:0});
  // timber posts and rafters over the first brick lifts
  steelframe(BX0+.7,BX1-.7,BZ0+.7,NZ0,EA,{nx:6,nz:1,floors:1,cols:C.WOOD,brace:0}); steelframe(BX0+.7,BX1-.7,NZ1,BZ1-.7,EA,{nx:6,nz:1,floors:1,cols:C.WOOD,brace:0}); steelframe(BX0+.7,BX1-.7,NZ0+.2,NZ1-.2,EN,{nx:6,nz:1,floors:1,brace:0,cols:C.WOOD});
  C.roofframe({...RF.f,step:3.6}); C.roofframe({...RF.b,step:3.6}); C.roofframe({...RF.n,step:3.6,part:.22}); scaffold(face('z',BZ1),-7.6,BX1-.4,EA-1.4);
  bin(H,BIX,BIZ[0],{band:0}); bin(H,BIX,BIZ[1],{h:BH*.55,band:0,ladder:0,fan:0}); bin(H,BIX,BIZ[2],{h:3.4,roof:0,band:0,fan:0,ladder:0});
  const T=[]; lattice(T,[LX,0,LZ],[LX,21,LZ],[1,0,0],[0,0,1],LW,[188,194,196],.14); bb(T,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); bb(T,LX-1.7,LX+1.7,10.8,11,LZ-1.7,LZ+1.7,[120,126,130]);
  mesh(T); wtower(H,C,{up:9.6,tank:0});
  const P=[]; for(let k=0;k<5;k++) for(let j=0;j<2;j++) bb(P,12.8+j*2.4,14.9+j*2.4,k*.2,.17+k*.2,14.2,16.6,shade(pick(GALV),.2)); mesh(P); siteboard(9.4,16.6,0);
},

// 3: barn closed in but the nave roof and its gable end still open, bins up with the last roof missing, leg casings on, no head house or spouts yet
build3(H){
  const {m,block,face,siteboard,scaffold,lattice,glaze,shutter,hazard,extrude,root,PI,mesh,bb,shade,pick,trim}=H, C=RU(H), RF=RFS(C);
  const xw=(pts,mt)=>{ const g=extrude(pts,BX1-BX0-.2,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(BX0+BX1)/2; }, FZ=face('z',BZ1), FX=face('x',BX1), NF=face('z',NZ1);
  block(BX0,BX1,BZ0,BZ1,0,1.2,m.slab); block(BX0+.1,BX1-.1,BZ0+.1,NZ0,1.2,EA,m.clad); block(BX0+.1,BX1-.1,NZ1,BZ1-.1,1.2,EA,m.clad); block(BX0+.1,BX1-.1,NZ0,NZ1,1.2,EN-.2,m.black);
  xw([[BZ0+.1,EA],[NZ0,EA],[NZ0,ES]],m.clad); xw([[NZ1,EA],[BZ1-.1,EA],[NZ1,ES]],m.clad); walls(H,C,{});
  // aisle roofs on, half the nave still rafters, window holes open
  C.seamroof(RF.f); C.seamroof(RF.b); C.roofframe({...RF.n,step:1.9,part:.55});
  { const B=[]; C.holes(WINZ,2.1,2.7).forEach(q=>FZ.bb(B,...q,0,.06,[20,18,16])); C.holes(WINX,2.1,2.7).forEach(q=>FX.bb(B,...q,0,.06,[20,18,16])); FZ.bb(B,-17.9,-16.1,.1,3.1,0,.06,[20,18,16]); FX.bb(B,NDR[0]-.6,NDR[1]+.6,.1,6.9,0,.06,[20,18,16]); mesh(B); } C.windows(FZ,WINZ,2.1,2.7,{style:'arch',nx:3,ny:3,warm:.1,k:.8});
  FZ.bx(SDR[0],SDR[1],.05,6.2,0,.1,m.black); shutter(FZ,MDR[0],MDR[1],4.4,6.3,[126,146,134]); FZ.bx(MDR[0]-.6,MDR[1]+.6,.05,6.9,0,.08,m.black); hazard(FZ,-3,-2.4,0,6.4,0,.55,1); hazard(FZ,2.8,3.4,0,6.4,0,.55,1); C.boards(NF,-13,BX1-.3,ES+.2,EN,{cols:OLDB}); trim(FX,BZ0,BZ1,BRK+.55,.4); scaffold(FX,NZ0-.2,NZ1+.2,EN-1);
  bin(H,BIX,BIZ[0],{num:'3'}); bin(H,BIX,BIZ[1],{num:'2'}); bin(H,BIX,BIZ[2],{roof:0,fan:0});
  const T=[]; lattice(T,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,[188,194,196],.14); bb(T,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); KZ.forEach(z=>bb(T,LX-.34,LX+.34,1.8,LH*.7,z-.27,z+.27,[176,184,188])); bb(T,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,[176,182,186]); [11,21].forEach(y=>bb(T,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]));
  mesh(T); wtower(H,C,{tank:.5});
  // roof sheets for the last bin on the ground
  const P=[]; for(let k=0;k<4;k++) bb(P,13,17.4,k*.2,.17+k*.2,14.2,16.6,shade(pick(GALV),.2)); mesh(P); siteboard(9.4,16.6,0);
},

// 1: hit hard: the leg has folded over into the yard, the front bin is torn open, the barn roofs are gone
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,lattice,trim,mesh,bb,bg,at,GEO,shade,pick,BURNT,add}=H, C=RU(H), RF=RFS(C), BW=C.burn(WB);
  scorch(BX0,19,-19,19);
  block(BX0,BX1,BZ0,BZ1,0,.9,m.deck); steelframe(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,EA,{nx:6,nz:4,floors:1,upto:.85,cols:[[84,70,62],[70,60,54]],brace:0});
  { const o={cols:BW,rough:.9}; C.brokenwall(face('z',BZ1),BX0,BX1,s=>s>-11.4&&s<-4.2?1.4:s>-2.6&&s<3?1.2:6.2-Math.abs(s+15)*.16,{...o,holes:[[-17.9,-16.1,0,3.1],...C.holes(WINZ,2.1,2.7)]}); C.brokenwall(face('x',BX1),BZ0,BZ1,s=>s>NDR[0]&&s<NDR[1]?1.4:7-Math.abs(s-NC)*.2,{...o,holes:C.holes(WINX,2.1,2.7)}); C.brokenwall(C.flip(face('x',BX0)),BZ0,BZ1,s=>7.4-Math.abs(s-NC)*.1,o); C.brokenwall(C.flip(face('z',BZ0)),BX0,BX1,s=>6.4-Math.max(0,s)*.2,o); }
  { const L=[],F=face('z',BZ1),[s,y]=WINZ[0]; [[s-1.3,s-1.02,y-1.4,y+1.4],[s+1.02,s+1.3,y-1.4,y+.6],[s-1.4,s+1.4,y-1.65,y-1.35],[s-.08,s+.08,y-1.35,y+.9]].forEach(q=>F.bb(L,...q,.02,.3,shade([186,182,172],.2))); mesh(L); } C.brokenroof({...RF.n,y:EN-3.4,h:RN,keep:.4,drop:8.6}); C.brokenroof({...RF.b,A:[BX1,4.6,BZ0+.2],B:[BX0,4.6,BZ0+.2],C:[BX0,8.6,NZ0+.4],D:[BX1,8.6,NZ0+.4],keep:.42});
  trim(face('z',BZ1),BX0+.2,-13,4.4,.3); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.4,260,{ember:.1});
  // bins: back one standing but burnt, middle one burnt open at the top, front one torn down low
  bin(H,BIX,BIZ[0],{cols:SOOT,band:0,roof:0,fan:0,cut:i=>BH-(i%5)*.6-Math.max(0,Math.sin(i*.7))*2.2});
  bin(H,BIX,BIZ[1],{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>9.5+Math.sin(i*1.3)*2.4+(i>14?-4:0)});
  bin(H,BIX,BIZ[2],{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>2.6+Math.abs(Math.sin(i*.9))*3.6});
  rubble(BIX-BR+.4,BIX+BR-.4,BIZ[2]-BR+.4,BIZ[2]+BR-.4,2.4,60,{ember:.12});
  // the leg: stub still standing, the rest folded over into the yard with the head house on the ground
  const L=[],GQ=[118,120,118]; lattice(L,[LX,0,LZ],[LX,12.5,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]);
  const a=[LX-.6,12.5,LZ+.6], b=[-5.4,1.6,17.6], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], n=Math.hypot(...d), u=d.map(v=>v/n), p=[-u[2],0,u[0]].map(v=>v/Math.hypot(u[0],u[2])), q=[u[1]*p[2]-u[2]*p[1],u[2]*p[0]-u[0]*p[2],u[0]*p[1]-u[1]*p[0]];
  lattice(L,a,b,p,q,LW,GQ,.14); bb(L,-8.2,-4.2,0,2.4,16.4,19.2,[84,80,76]); bb(L,-8.4,-4.0,2.4,2.6,16.2,19.4,[48,46,44]);
  KZ.forEach(z=>bb(L,LX-.34,LX+.34,1.8,9.8+(z-KZ[0])*3,z-.27,z+.27,[96,94,90])); L.push([bg([LX,9.8,KZ[1]],[LX+1.5,.6,KZ[1]+7.5],.3,.3,4),[96,94,90]]);
  L.push([bg([BIX,1,BIZ[1]+5],[LX+2,3.2,LZ-2],.19,.19,6),[104,100,96]],[bg([BIX-1,.3,BIZ[2]+2],[8,2.6,-2],.19,.19,6),[104,100,96]]);
  mesh(L); C.sheetfall(BX0+2,BX1+3,BZ1-2,BZ1+4,16,C.GREEN); // water tower: shaft snapped, the tank thrown down behind it
  add(H.cy(WR+.75,WR+.9,.5,20),m.deck,WX,.25,WZ); add(H.cy(WR-.1,WR-.1,8.2,16),m.black,WX,4.1,WZ); drum(H,WX,WZ,WR+.05,WR-.05,.4,12,16,23,C.burn(C.BRICK),{cut:i=>9.2+Math.sin(i*.8)*2.2+(i%3)*.4});
  rubble(WX-7,WX-1.6,WZ-2.4,WZ+3,2.2,60,{ember:.08}); { const B=[]; for(let i=0;i<13;i++){ const a=i/13*Math.PI*1.5; B.push([bg([WX-6.6,1.9+Math.sin(a)*1.7,WZ+1+Math.cos(a)*1.7],[WX-2.4,2.2+Math.sin(a)*1.8,WZ+.2+Math.cos(a)*1.8],.24,.24,4),shade(pick(C.burn(OLDB)),.3)]); } mesh(B); } C.sheetfall(WX-6.5,WX+1,WZ-1.5,WZ+4.5,8,C.GREEN);
},

// 2: low heap: ring stubs of the bins, the leg lattice flat in the yard, the barn down to its slab
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,lattice,mesh,bb,add}=H, C=RU(H), BW=C.burn(WB);
  scorch(BX0,19,-19,19); block(BX0,BX1,BZ0,BZ1,0,.5,m.deck); { const o={cols:BW,rough:.6}; C.brokenwall(C.flip(face('z',BZ0)),BX0,BX1,s=>2.2-Math.max(0,s+4)*.08,o); C.brokenwall(C.flip(face('x',BX0)),BZ0,BZ1,s=>2.4,o); C.brokenwall(face('z',BZ1),BX0,BX1,s=>s<-12?2:.8,o); C.brokenwall(face('x',BX1),BZ0,BZ1,s=>s>NZ1?2.4:1.1,o); } C.sheetfall(BX0+1,BX1-1,BZ0+1,BZ1+3,34,C.GREEN,1.4); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.2,320);
  BIZ.forEach((z,k)=>bin(H,BIX,z,{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>[3.4,2.2,1.4][k]+Math.abs(Math.sin(i*(1.1+k*.4)))*2.4}));
  rubble(BIX-BR-1,BIX+BR,-18,9.4,1.6,110);
  const L=[],GQ=[110,110,106]; lattice(L,[LX-1,1.3,LZ+1.5],[-5,1.3,17.6],[0,1,0],[.62,0,.78],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]); bb(L,-8.2,-4.2,0,1.8,16.4,19.2,[72,68,64]); mesh(L);
  add(H.cy(WR+.75,WR+.9,.5,20),m.deck,WX,.25,WZ); add(H.cy(WR-.1,WR-.1,1.6,16),m.black,WX,.8,WZ); drum(H,WX,WZ,WR,WR,.4,4,16,7,C.burn(C.BRICK),{cut:i=>2+Math.abs(Math.sin(i*.9))*1.6}); rubble(WX-6,WX+1,WZ-2.4,WZ+3,1.6,50);
},
}); }
