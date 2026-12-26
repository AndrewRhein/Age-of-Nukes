// Chinese barn (cn-farm), 3 × 3 tiles: the same plan as `farm`. Kept: the row of three grain bins on the sunny side with the catwalk over
// them, the tall bucket elevator with spouts to every bin and its blinking lights, the tower dryer, the monitor barn with its cross-braced
// sliding doors, the hay bales. Chinese: white bins with tiled cone roofs and one red character each, 大粮仓 (great granary), a charcoal
// hip-and-gable tile roof with upturned corners over the nave and tiled eaves over the aisles, cream walls on grey brick, red doors and
// lattice windows, tiled roofs on the elevator head and the dryer, a red elevator tower, strings of corn and chillies under the eave.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const BX0=-19, BX1=4, BZ0=-3, BZ1=15;                 // machine barn
const NZ0=2.5, NZ1=9.5, NC=(NZ0+NZ1)/2;               // raised centre nave between the two aisles
const EA=7.6, ES=10.45, EN=13.2, RN=2.6, OV=.8;       // aisle eaves, aisle roof at the nave wall, nave eaves, nave rise, overhang
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=15.4, CR=BR*.56, PEAK=BH+CR;   // grain bins in a row along the sunny side
const LX=6.6, LZ=8.2, LH=33, LW=1.2;                  // bucket elevator leg: lattice tower centre, head height, half width
const KZ=[9.55,10.45];                                // leg casings stand on the +Z face of the tower
const DX=2.2, DZ=-15.6, DH=20.5, DW=2.2, DD=1.8;      // tower dryer behind the leg
const CWY=PEAK+1.15;                                  // catwalk over the bin roofs
const GALV=[[228,226,216],[219,217,207],[236,234,225],[212,210,200]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const SOOT=[[70,68,66],[58,56,54],[84,80,76],[96,92,88]];

// aisle roofs: curved tiled lean-tos. AY gives the height of the tiles above a point z
const AYE=7.25, AH=ES-AYE, AD=BZ1+OV-NZ1, AY=z=>{ const o=z>NC?z-NZ1:(NZ0-z)*AD/(NZ0-BZ0+OV), t=Math.max(0,Math.min(1,1-o/AD)); return AYE+AH*(.55*t+.45*t*t); };
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}; return {
  nave:{x0:BX0,x1:BX1,z0:NZ0,z1:NZ1,y:EN,h:RN,over:.95,lift:.9,flare:.12,kind:'hipgable',ax:'x',tw:.95,th:.95,band:0,...g},
  head:{x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6,y:LH+1.6,h:1.2,over:.85,lift:.7,flare:.1,kind:'hip',tw:.75,th:.75,...g},
  dry:{x0:DX-DW,x1:DX+DW,z0:DZ-DD,z1:DZ+DD,y:DH-.9,h:1.1,run:.3,over:.9,lift:.7,flare:.1,kind:'skirt',tw:.8,th:.8,rs:.75,...g} }; };
const aisle=(C,o={})=>C.pent({ax:'z',p:NZ1,bb:0,bar:(L,a,b,w,d,q)=>0},BX0-OV,BX1+OV,AYE,AD,{h:AH,cols:C.GREY_TILE,tw:1.05,th:1.05,lift:.5,band:1,...o});
const aisleBack=C=>C.pent({ax:'z',p:NZ0,bb:0,bar:()=>0},BX0-OV,BX1+OV,AYE,-(NZ0-BZ0+OV),{h:AH,cols:C.GREY_TILE,tw:1.05,th:1.05,lift:.5});
const wedges=(xw,mt)=>{ const n=6,a=[],b=[]; for(let i=0;i<=n;i++){ const zb=BZ1-.1-(BZ1-.1-NZ1)*i/n, za=NZ0-(NZ0-BZ0-.1)*i/n; b.push([zb,AY(zb)-.2]); a.push([za,AY(za)-.2]); } xw([[BZ0+.1,EA-.4],[NZ0,EA-.4],...a],mt); xw([[NZ1,EA-.4],[BZ1-.1,EA-.4],...b],mt); };
const XD=[[126,40,31],[114,34,27],[136,46,36]];
// red frame round a window band, with a pale sill
const redband=(H,C,F,a,b,y0,y1,n)=>{ const L=[],s=H.shade; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.13,a+(b-a)*i/n+.13,y0-.05,y1+.05,.05,.44,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y1,y1+.24,0,.5,s(C.RED[0],.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,s([238,228,204],.1)); H.mesh(L); };
// roof tiles on pallets and red columns, waiting on site at height y
const tilepack=(H,C,cols,P,y=0)=>{ const L=[]; P.forEach(([x,z])=>{ H.bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) H.bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,H.shade(H.pick(cols),.25)); }); H.mesh(L); };
const redposts=(H,C,x,z,y=0,l=6)=>{ const L=[]; for(let i=0;i<4;i++) L.push([H.at(H.cy(.32,.32,l,10),x,y+.32+(i>>1)*.6,z+(i%2)*.68,0,0,Math.PI/2),H.shade(C.RED[0],.15)]); H.mesh(L); };
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]];

// grain bin: corrugated rings over a concrete footing, stiffeners, cone roof with ribs, ladder, roof stair, aeration fan.
// cut(i) gives a ragged top per panel column (for the wrecks), roof:0 leaves it open
const bin=(H,x,z,{h=BH,roof=1,band=1,cols=GALV,cut=null,fan=1,ladder=1,text=''}={})=>{
  const C=CN(H), RT=C.GREY_TILE, {mesh,at,cy,GEO,shade,pick,PI,THREE,add,m,bg,bb,YEL}=H, n=22, rows=Math.round(h/1.71), e=h/rows, L=[], S=[];
  add(cy(BR+.7,BR+.85,.5,28),m.slab,x,.25,z);
  for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=cut?Math.max(0,Math.min(h,cut(i))):h; for(let j=0;j<rows;j++){ const y0=.5+j*e, y1=Math.min(.5+top,y0+e)-.06; if(y1-y0<.25) continue; L.push([at(GEO(2*BR*Math.tan(PI/n)-.06,y1-y0-.04,.2),x+Math.sin(t)*BR,(y0+y1)/2+.02,z+Math.cos(t)*BR,0,t,0),shade(pick(cols),.26)]); } }
  mesh(L); const hb=cut?Math.max(.6,Math.min(h,...Array.from({length:n},(_,i)=>cut(i)))):h; add(cy(BR-.05,BR-.05,hb,n),m.black,x,.5+hb/2,z);
  // horizontal corrugation lines and vertical stiffeners, only where the wall still stands
  if(!cut){ for(let j=0;j<rows;j++) for(let k=1;k<5;k++) S.push([at(cy(BR+.15,BR+.15,.12,n),x,.5+j*e+k*e/5,z),shade(cols[0].map(a=>a*.84),.08)]); for(let i=0;i<n;i+=2){ const t=i/n*2*PI; S.push([at(GEO(.16,h,.14),x+Math.sin(t)*(BR+.16),.5+h/2,z+Math.cos(t)*(BR+.16),0,t,0),shade(cols[1].map(a=>a*.9),.1)]); } }
  if(roof){ const R0=BR+.38; add(cy(R0+.04,R0+.04,.24,n*2),m.dark,x,.5+h+.02,z); const D=[]; for(let i=0;i<n;i++) D.push([at(new THREE.ConeGeometry(R0+.1,CR,n,1,true,i/n*2*PI,2*PI/n-.03),x,.5+h+CR/2+.08,z),shade(pick(RT).map(a=>a*.8),.22)]); mesh(D); add(new THREE.ConeGeometry(R0-.08,CR-.05,n),m.black,x,.5+h+CR/2,z);
    for(let i=0;i<n*1.5;i++){ const t=i/(n*1.5)*2*PI, k=4, P=j=>{ const f=j/k, r=(R0+.12)+(.85-R0-.12)*f; return [x+Math.sin(t)*r,.5+h+.16+(CR-.1)*f,z+Math.cos(t)*r]; }; for(let j=0;j<k;j++) S.push([bg(P(j),P(j+1),.15-.02*j,.13-.02*j,5),shade(pick(RT),.3)]); S.push([at(GEO(.34,.34,.2),x+Math.sin(t)*(R0+.16),.5+h+.1,z+Math.cos(t)*(R0+.16),0,t,0),shade(RT[2],.2)]); }
    S.push([at(cy(.95,1.15,.5,14),x,.5+h+CR-.05,z),shade(RT[1],.1)],[at(cy(.6,.6,.4,12),x,.5+h+CR+.35,z),shade(C.RED[0],.1)]);
    // roof vents and a stair with hand rail up the sunny side of the cone
    [1.0,3.1,5.2].forEach(t=>S.push([at(GEO(.7,.45,.7),x+Math.sin(t)*R0*.62,.5+h+CR*.38+.25,z+Math.cos(t)*R0*.62,0,t,0),W]));
    const ts=1.75, P=(k,up)=>[x+Math.sin(ts)*(R0-k*(R0-1.1)),.5+h+.2+k*(CR-.3)+up,z+Math.cos(ts)*(R0-k*(R0-1.1))]; for(let k=0;k<10;k++){ const p=P(k/9,.12); S.push([at(GEO(.75,.08,.3),...p,0,ts,0),[90,96,100]]); } [-.45,.45].forEach(o=>{ const q=[Math.cos(ts)*o,0,-Math.sin(ts)*o], a=P(0,1.05), b=P(1,1.05); S.push([bg([a[0]+q[0],a[1],a[2]+q[2]],[b[0]+q[0],b[1],b[2]+q[2]],.05,.05,4),YEL]); for(let k=0;k<4;k++){ const p=P(k/3,0); S.push([bg([p[0]+q[0],p[1],p[2]+q[2]],[p[0]+q[0],p[1]+1.05,p[2]+q[2]],.05,.05,4),YEL]); } }); }
  if(band) add(cy(BR+.22,BR+.22,.5,n*2),m.team,x,.5+h-1.0,z);
  // caged ladder on the sunny side
  if(ladder){ const t=1.75, lx=x+Math.sin(t)*(BR+.45), lz=z+Math.cos(t)*(BR+.45), up=cut?Math.min(h,cut(Math.round(t/(2*PI)*n-.5)))*.8:h; for(let y=.9;y<up;y+=.5) S.push([at(GEO(.12,.07,.7),lx,.5+y,lz,0,t,0),DK]); [-.36,.36].forEach(o=>S.push([at(GEO(.08,up-1,.08),lx+Math.cos(t)*o,.5+(up+1)/2,lz-Math.sin(t)*o),DK])); for(let y=3;y<up;y+=1.4){ const c=at(new THREE.TorusGeometry(.5,.04,4,10,PI),0,0,0,PI/2,0,0); c.rotateY(t+PI/2); c.translate(x+Math.sin(t)*(BR+.75),.5+y,z+Math.cos(t)*(BR+.75)); S.push([c,DK]); } }
  // one large red character painted on the shell, bent to its curve
  if(text){ const F={ax:'z',bb:(G,a,b,y0,y1,d0,d1,q)=>{ const k=Math.max(1,Math.ceil((b-a)/.45)),w=(b-a)/k; for(let i=0;i<k;i++){ const t=.98+(a+(i+.5)*w)/(BR+.2); G.push([at(GEO(w+.03,y1-y0,.14),x+Math.sin(t)*(BR+.2),(y0+y1)/2,z+Math.cos(t)*(BR+.2),0,t,0),q]); } }}, G=[]; C.letters(G,F,0,h*.58,text,3.9,C.SIGNRED); mesh(G,m.sign); [h*.36,h*.8].forEach(y=>S.push([at(cy(BR+.19,BR+.19,.22,n*2),x,y,z),shade(C.RED[2],.05)])); }
  // aeration fan on the base, facing the camera side
  if(fan){ const t=.6, fx=x+Math.sin(t)*(BR+.75), fz=z+Math.cos(t)*(BR+.75); S.push([at(GEO(1.6,1.3,1.1),fx,1.45,fz,0,t,0),[176,182,184]],[at(cy(.72,.72,.9,14),x+Math.sin(t)*(BR+1.6),1.55,z+Math.cos(t)*(BR+1.6),PI/2,t,0),[214,170,46]],[at(cy(.45,.45,.7,10),x+Math.sin(t)*(BR+2.3),1.55,z+Math.cos(t)*(BR+2.3),PI/2,t,0),[60,64,66]],[at(GEO(1.0,.5,1.0),x+Math.sin(t)*(BR+1.6),.5,z+Math.cos(t)*(BR+1.6),0,t,0),[150,148,142]]);
    // manhole door
    const d=2.4; S.push([at(GEO(1.2,1.0,.12),x+Math.sin(d)*(BR+.2),1.3,z+Math.cos(d)*(BR+.2),0,d,0),[150,156,160]]); }
  if(S.length) mesh(S);
};

registerBuilding({ id:'cn-farm', name:'Chinese Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const C=CN(H), RF=roofs(C), cream={tw:1.8,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.6,cols:C.GREYBRICK,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {CONC,CLAD,STEEL,THREE,add,extrude,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,roof,ridge,lattice,pipe,YEL,RED,c8,wheels,place,tufts}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)}), panels=BK;
  const xw=(pts,mt)=>{ const g=extrude(pts,BX1-BX0-.2,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(BX0+BX1)/2; };

  // ---------- monitor barn: tall centre nave with clerestory, lean-to aisles either side ----------
  { block(BX0,BX1,BZ0,BZ1,0,1.2,m.slab); block(BX0+.1,BX1-.1,BZ0+.1,NZ0,1.2,EA-.3,m.slab); block(BX0+.1,BX1-.1,NZ1,BZ1-.1,1.2,EA-.3,m.slab); block(BX0+.1,BX1-.1,NZ0,NZ1,1.2,EN,m.slab);
    wedges(xw,m.slab); aisle(C); aisleBack(C); C.tileroof(RF.nave);
    const FZ=face('z',BZ1), FX=face('x',BX1), NF=face('z',NZ1);
    // +Z facade: windows and staff door on the left, X-braced sliding doors, machine door with hazard posts
    const SD=[-11.4,-4.2], MD=[-2.4,2.8], DH1=6.2;
    const hz=[[-18.2,-12.6,3.6,5.6],[SD[0],SD[1],0,DH1+.2],[MD[0]-.6,MD[1]+.6,0,DH1+.7],[-17.8,-16.2,0,3]];
    skin(FZ,BX0+.1,BX1-.1,1.25,EA-.1,{holes:hz}); skin(FZ,BX0+.1,BX1-.1,.05,1.2,{...panels,holes:hz});
    C.latwin(FZ,-18.2,-12.6,3.6,5.6,{nx:6,ny:1,warm:.25});
    // +X gable end: stepped outline of aisles and nave, machine door into the nave
    const tf=z=>z<NZ0||z>NZ1?AY(z):EN;
    const ND=[NZ0+.9,NZ1-.9], hx=[[ND[0]-.6,ND[1]+.6,0,6.9]];
    skin(FX,BZ0+.1,BZ1-.1,1.25,EN,{top:z=>tf(z)-.2,holes:hx}); skin(FX,BZ0+.1,BZ1-.1,.05,1.2,{...panels,holes:hx});
    // clerestory above the aisle roof, both sides
    glaze(NF,BX0+.6,BX1-.6,ES+.35,EN-.3,18,1,{warm:.16,fr:0}); glaze(flip(face('z',NZ0)),BX0+.6,BX1-.6,ES+.35,EN-.3,18,1,{warm:.1,fr:0}); redband(H,C,NF,BX0+.6,BX1-.6,ES+.35,EN-.35,9); redband(H,C,C.flip(face('z',NZ0)),BX0+.6,BX1-.6,ES+.35,EN-.35,9);
    // back and far end
    skin(flip(face('x',BX0)),BZ0+.1,BZ1-.1,1.25,EN,{top:z=>tf(z)-.2}); skin(flip(face('z',BZ0)),BX0+.1,BX1-.1,1.25,EA-.1,{});
    // doors
    const xdoor=(F,a,b,h)=>{ F.bx(a,b,.05,h,0,.1,m.black); const L=[],c=(a+b)/2,P=XD,W=[226,208,168]; for(let i=0;i<Math.round((b-a)/.9);i++){ const w=(b-a)/Math.round((b-a)/.9); F.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.22,shade(pick(P),.18)); } [[a,c],[c,b]].forEach(([p,q])=>{ F.bb(L,p,q,.1,.38,.2,.36,W); F.bb(L,p,q,h-.4,h-.05,.2,.36,W); F.bb(L,p,p+.3,.1,h,.2,.36,W); F.bb(L,q-.3,q,.1,h,.2,.36,W); F.bar(L,[p+.2,.4],[q-.2,h-.4],.22,.34,W); F.bar(L,[p+.2,h-.4],[q-.2,.4],.22,.34,W); }); F.bb(L,a-.6,b+.6,h+.05,h+.45,0,.6,DK); mesh(L); };
    xdoor(FZ,SD[0],SD[1],DH1); shutter(FZ,MD[0],MD[1],.1,DH1+.1,[150,62,50]); hazard(FZ,MD[0]-.6,MD[0],0,DH1+.2,0,.55,1); hazard(FZ,MD[1],MD[1]+.6,0,DH1+.2,0,.55,1); FZ.bx(MD[0]-.8,MD[1]+.8,DH1+.2,DH1+.75,0,.9,m.steel);
    shutter(FX,ND[0],ND[1],.1,6.3,[150,62,50]); hazard(FX,ND[0]-.6,ND[0],0,6.4,0,.55,1); hazard(FX,ND[1],ND[1]+.6,0,6.4,0,.55,1); FX.bx(ND[0]-.8,ND[1]+.8,6.4,6.95,0,.9,m.steel);
    { const L=[],Q=[]; C.reddoors(FZ,-17,1.4,2.5);
      // window frame and sill
      FZ.bb(L,-18.45,-12.35,3.25,3.5,0,.55,C.TRIM);
      // strings of corn cobs and red chillies drying under the eave
      [[-12.2,1],[-11.85,0],[-3.75,1],[-3.35,0]].forEach(([s,k])=>{ FZ.bb(L,s-.03,s+.03,3.0,6.6,.1,.2,[120,92,60]); for(let i=0;i<8;i++) FZ.bb(L,s-.15,s+.15,3.1+i*.4,3.42+i*.4,.12,.4,shade(k?[226,176,58]:[178,38,28],.25)); });
      // lamps over every door
      [[FZ,-7.8,6.75],[FZ,.2,7.05],[FX,NC,7.3]].forEach(([F,s,y])=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
      // corner trims, plinth line, eave gutters and downpipes
      [BX0+.25,BX1-.25].forEach(x=>FZ.bb(L,x-.26,x+.26,1.2,EA-.4,.05,.42,shade(RD,.1))); FZ.bb(L,BX0,MD[0]-1,1.15,1.35,0,.2,C.TRIM); [BZ0+.3,NZ0+.05,NZ1-.05,BZ1-.3].forEach((z,i)=>FX.bb(L,z-.26,z+.26,1.2,i%3?EN-.3:AY(z)-.2,.05,.42,shade(RD,.1))); FX.bb(L,NZ0,NZ1,7.7,8.0,.05,.36,shade(RD,.1));
      [BX0-.3,-0.4].forEach(x=>pipe(L,[[x,AYE-.3,BZ1+OV-.2],[x,AYE-.8,BZ1+.3],[x,.15,BZ1+.3]],.13,W));
      // grain-ear sign in the gable
      const sy=9.75; for(let i=0;i<4;i++) for(let j=0;j<2;j++) FX.bb(Q,NC-1.5+i*.75+.01,NC-.75+i*.75-.01,sy-1.3+j*1.4+.01,sy+.1+j*1.4-.01,.1,.3,shade(RD,.14)); [[-1.7,1.7,1.5,1.7],[-1.7,1.7,-1.5,-1.3],[-1.7,-1.5,-1.3,1.5],[1.5,1.7,-1.3,1.5]].forEach(([a,b,c,d])=>FX.bb(L,NC+a,NC+b,sy+c,sy+d,0,.4,C.BRASS)); const G=[[222,182,92],[206,166,80],[232,196,112]]; FX.bb(Q,NC-.06,NC+.06,sy-1.1,sy+1.25,.3,.42,G[0]); for(let k=0;k<5;k++) [-1,1].forEach(s=>{ const g=GEO(.12,.55,.26); g.rotateX(s*.55); g.rotateY(PI/2); g.translate(BX1+.4,sy-.5+k*.38,NC+s*.22); Q.push([g,pick(G)]); }); Q.push([at(GEO(.12,.4,.24),BX1+.4,sy+1.4,NC),G[2]]);
      // solar panels in small cells on a low rack over the aisle tiles, and a few glass tiles
      { const S=[],sl=z=>Math.atan2(AY(z-.45)-AY(z+.45),.9); for(let i=0;i<12;i++) for(let j=0;j<4;j++){ const z=NZ1+1.1+j*.97; S.push([at(GEO(.94,.12,.9),-18.0+i*1.0,AY(z)+.86,z,sl(z),0,0),shade([38,50,64],.5)]); } mesh(S,m.pane); for(let i=0;i<5;i++){ const x=-18.4+i*2.95; [NZ1+1.0,NZ1+4.1].forEach(z=>bb(L,x-.07,x+.07,AY(z)-.1,AY(z)+.82,z-.07,z+.07,[150,156,160])); } [NZ1+1.0,NZ1+4.1].forEach(z=>bb(L,-18.6,-6.4,AY(z)+.68,AY(z)+.78,z-.06,z+.06,[150,156,160]));
        for(let i=0;i<4;i++) [NZ1+1.6,NZ1+2.5].forEach(z=>Q.push([at(GEO(1.0,.14,.8),-4.6+i*2.3,AY(z)+.5,z,sl(z),0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)])); }
      mesh(L); mesh(Q,m.sign); }
    trim(FX,BZ0+.6,NZ0-.3,6.7,.4); trim(FX,NZ1+.3,BZ1-.6,6.7,.4); }

  // ---------- grain bins ----------
  BIZ.forEach((z,i)=>bin(H,BIX,z,{text:'仓粮大'[i]}));   // read from the front bin back: 大粮仓

  // ---------- bucket elevator leg: lattice tower, twin casings, head house, distributor and spouts ----------
  { const L=[],GQ=[188,194,196];
    lattice(L,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,[158,52,41],.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]);
    // casings from the boot to the head
    KZ.forEach(z=>{ bb(L,LX-.34,LX+.34,1.8,LH,z-.27,z+.27,[222,218,206]); for(let y=4;y<LH;y+=2.4) bb(L,LX-.42,LX+.42,y,y+.16,z-.35,z+.35,[128,136,140]); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,[176,182,184]); bb(L,LX-1.4,LX+1.4,2.2,2.4,LZ+.9,LZ+3.0,DK);
    // landings with rails, ladder up the sunny side
    [11,21,CWY-.4].forEach(y=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>{ L.push([bg([a,y+1.05,b],[c,y+1.05,d],.05,.05,4),YEL],[bg([a,y+.55,b],[c,y+.55,d],.05,.05,4),YEL]); }); });
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,DK); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,DK));
    // head house on top with drive, rail and warning light
    bb(L,LX-1.6,LX+1.6,LH,LH+1.6,LZ-1.4,LZ+2.6,[226,214,186]); [[1,-1],[1,1],[-1,1]].forEach(([a,b])=>bb(L,LX+a*1.5-.16,LX+a*1.5+.16,LH,LH+1.5,(b>0?LZ+2.5:LZ-1.3)-.16,(b>0?LZ+2.5:LZ-1.3)+.16,RD)); bb(L,LX+1.6,LX+2.3,LH+.4,LH+1.6,LZ+1.2,LZ+2.2,[84,104,88]); L.push([at(cy(.32,.32,.9,10),LX+1.95,LH+1.0,LZ+.6,PI/2),[70,74,78]]);
    for(let i=0;i<4;i++) bb(L,LX-1.61,LX+1.61,LH+.2+i*.36,LH+.24+i*.36,LZ-1.41,LZ+2.61,[150,156,160]);
    // distributor and the spouts to each bin and to the dryer
    L.push([at(cy(.85,.85,1.3,14),LX,LH-4.2,LZ),[206,212,214]],[at(new THREE.ConeGeometry(.85,1.0,14).rotateX(PI),LX,LH-5.35,LZ),[186,192,194]]); bb(L,LX-.3,LX+.3,LH-3.6,LH,LZ+.8,LZ+1.4,shade(GALV[0],.1));
    BIZ.forEach(z=>pipe(L,[[LX+.4,LH-5.6,LZ],[BIX,PEAK+.35,z]],.19,[160,168,172])); pipe(L,[[LX-.2,LH-5.6,LZ-.4],[DX,DH+1.6,DZ]],.19,[160,168,172]);
    // catwalk truss from the tower across the bin roofs
    const d=V(BIX-LX-LW,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW,CWY,LZ],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.55,GQ,.1); lattice(L,[BIX,CWY,BIZ[2]],[BIX,CWY,BIZ[0]-1],[0,1,0],[1,0,0],.55,GQ,.1);
    for(let z=BIZ[0]-1;z<BIZ[2];z+=.7) bb(L,BIX-.6,BIX+.6,CWY+.55,CWY+.65,z,z+.6,[130,136,140]); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY+1.65,BIZ[0]-1],[BIX+o,CWY+1.65,BIZ[2]],.05,.05,4),YEL]); for(let z=BIZ[0]-1;z<=BIZ[2]+.1;z+=1.9) L.push([bg([BIX+o,CWY+.6,z],[BIX+o,CWY+1.65,z],.05,.05,4),YEL]); });
    BIZ.forEach(z=>bb(L,BIX-.25,BIX+.25,PEAK+.5,CWY-.5,z-.25,z+.25,DK));
    // dump pit with grate in front of the boot
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,[156,154,148]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,[40,42,44]); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    // unload conveyor from the bin bases along the yard to the boot
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,[200,160,44]); BIZ.slice(0,2).forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,[150,148,142])); bb(L,8.2,9.0,0,.75,-9.2,-8.6,[150,148,142]); bb(L,8.2,9.0,0,.75,.2,.8,[150,148,142]);
    C.tileroof(RF.head); const yt=LH+2.8, BP=[[LX,LZ+.6-1.0],[LX,LZ+.6+1.0]]; BP.forEach(([x,z])=>bb(L,x-.06,x+.06,yt-.9,yt+1.2,z-.06,z+.06,DK)); mesh(L);
    BP.forEach(([x,z])=>{ add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,yt+1.35,z).name='beaconOn'; const d=add(new THREE.SphereGeometry(.24,8,6),m.dark,x,yt+1.35,z); d.name='beaconOff'; d.visible=false; }); }

  // ---------- tower dryer: screened column, burner housings, wet holding hopper on top ----------
  { const x0=DX-DW,x1=DX+DW,z0=DZ-DD,z1=DZ+DD,FX=face('x',x1),FZ=face('z',z1),L=[]; block(x0-.4,x1+.4,z0-.4,z1+.4,0,.5,m.slab); block(x0+.1,x1-.1,z0+.1,z1-.1,.5,DH,m.dark);
    const SC=C.GREYSHEET; [FX,FZ].forEach((F,k)=>{ const a=k?x0:z0,b=k?x1:z1; skin(F,a+.1,b-.1,3.2,DH-1.2,{cols:SC,mt:m.sheetW,tw:.9,th:1.3}); F.bb(L,a,b,2.9,3.2,0,.35,W); F.bb(L,a,b,DH-1.2,DH-.9,0,.35,W); [a+.05,b-.35].forEach(s=>F.bb(L,s,s+.3,.5,DH-1.2,0,.36,shade(RD,.1))); for(let y=5;y<DH-1.5;y+=3) F.bb(L,a+.2,b-.2,y,y+.12,.2,.34,[176,182,186]); });
    skin(flip(face('x',x0)),z0+.1,z1-.1,3.2,DH-1.2,{cols:SC,mt:m.sheetW,tw:.9,th:1.3}); skin(flip(face('z',z0)),x0+.1,x1-.1,3.2,DH-1.2,{cols:SC,mt:m.sheetW,tw:.9,th:1.3});
    // burner and fan housings at the foot
    bb(L,x1,x1+1.4,.5,2.9,z0+.3,z1-.3,[214,170,46]); L.push([at(cy(.8,.8,.5,14),x1+1.45,1.7,DZ,0,0,PI/2),[60,64,66]]); bb(L,x0+.3,x1-.3,.5,2.9,z1,z1+1.1,[208,214,216]); for(let i=0;i<4;i++) bb(L,x0+.6+i*1.0,x0+1.2+i*1.0,1.0,2.5,z1+1.1,z1+1.18,DK);
    // wet hopper and hood on top, ladder and landings
    C.tileroof(RF.dry); L.push([at(cy(1.5,1.5,1.9,16),DX,DH+1.05,DZ),[226,224,214]],[at(cy(1.56,1.56,.3,16),DX,DH+1.2,DZ),shade(C.RED[2],.05)]); for(let i=0;i<16;i++) L.push([at(new THREE.ConeGeometry(1.95,1.0,16,1,true,i/16*2*PI,2*PI/16-.05),DX,DH+2.45,DZ),shade(pick(C.GREY_TILE),.3)]); L.push([at(new THREE.ConeGeometry(1.85,.9,16),DX,DH+2.4,DZ),[40,42,44]],[at(cy(.2,.3,.5,8),DX,DH+3.0,DZ),shade(C.RED[0],.1)]);
    for(let y=.8;y<DH-1;y+=.5) bb(L,x1+.12,x1+.2,y,y+.07,z1-1.1,z1-.4,DK); [-1.1,-.4].forEach(o=>bb(L,x1+.12,x1+.22,.5,DH-.8,z1+o-.04,z1+o+.04,DK));
    pipe(L,[[x1+1.4,2.6,DZ-.6],[8.6,1.0,DZ+1]],.26,[200,160,44]);
    mesh(L); }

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
  const {m,block,face,skin,CONC,siteboard,steelframe,lattice,mesh,bb,at,cy,GEO,shade,pick,PRIMER,YEL,add}=H;
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); skin(face('z',BZ1),BX0+.1,BX1-.1,.05,.5,{tw:1.25,th:.5,cols:CN(H).GREYBRICK,mt:m.any}); steelframe(BX0+.4,BX1-.4,BZ0+.4,BZ1-.4,EA,{nx:6,nz:4,floors:1,upto:.5});
  BIZ.forEach((z,i)=>i===2?bin(H,BIX,z,{h:1.7,roof:0,band:0,fan:0,ladder:0}):add(cy(BR+.7,BR+.85,.5,28),m.slab,BIX,.25,z));
  const L=[]; lattice(L,[LX,0,LZ],[LX,4.6,LZ],[1,0,0],[0,0,1],LW,[188,194,196],.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); bb(L,DX-DW-.4,DX+DW+.4,0,.5,DZ-DD-.4,DZ+DD+.4,[160,158,152]);
  // curved bin sheets in crates, primed beams, a coil of roof sheet
  for(let k=0;k<7;k++) for(let j=0;j<2;j++) bb(L,12.8+j*2.4,14.9+j*2.4,.1+k*.2,.27+k*.2,14.2,16.6,shade(pick(GALV),.2)); [[12.6,15.4],[17.4,15.4]].forEach(([x,z])=>bb(L,x-.1,x+.1,0,1.6,z-1.4,z+1.4,[176,182,186]));
  for(let i=0;i<8;i++) bb(L,-8,2,.5+(i>>1)*.36,.82+(i>>1)*.36,10+(i%2)*.7,10.42+(i%2)*.7,shade(PRIMER[0],.3));
  for(let k=0;k<6;k++) bb(L,-16,-10,.5+k*.22,.68+k*.22,2,4.4,shade([120,132,142],.2));
  [[BX1+.6,BZ1+.4],[BX0-.4,BZ1+.4],[BX1+.6,BZ0-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); { const C=CN(H); tilepack(H,C,C.GREY_TILE,[[-16.5,8],[-13.9,8],[-2.4,2]],.5); redposts(H,C,-15,12,.5); } siteboard(9.4,16.6,0);
},

// 2: barn frame with rafters and scaffold, one bin finished and jacked up, the next half-high with its roof riding on it, the leg tower rising
build2(H){
  const C=CN(H), RF=roofs(C), cream={tw:1.8,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.6,cols:C.GREYBRICK,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {m,block,face,CONC,siteboard,steelframe,scaffold,lattice,mesh,bb,bg,shade,pick,PRIMER}=H;
  block(BX0,BX1,BZ0,BZ1,0,1.2,m.slab); skin(face('z',BZ1),BX0+.1,BX1-.1,.05,1.2,BK); skin(face('x',BX1),BZ0+.1,BZ1-.1,.05,1.2,BK);
  steelframe(BX0+.4,BX1-.4,BZ0+.4,NZ0,EA,{nx:6,nz:1,floors:1}); steelframe(BX0+.4,BX1-.4,NZ1,BZ1-.4,EA,{nx:6,nz:1,floors:1}); steelframe(BX0+.4,BX1-.4,NZ0,NZ1,EN,{nx:6,nz:1,floors:1,brace:0});
  const L=[],c=()=>shade(pick(PRIMER),.2); for(let i=0;i<=6;i++){ const x=BX0+.4+(BX1-BX0-.8)*i/6; L.push([bg([x,EA,BZ0+.4],[x,ES,NZ0],.16,.16,4),c()],[bg([x,EA,BZ1-.4],[x,ES,NZ1],.16,.16,4),c()]); } [BZ0+.4,BZ1-.4].forEach((z,k)=>{ [.33,.66].forEach(t=>{ const zz=z+(k?NZ1-z:NZ0-z)*t; L.push([bg([BX0+.4,EA+(ES-EA)*t,zz],[BX1-.4,EA+(ES-EA)*t,zz],.12,.12,4),c()]); }); }); C.roofframe(RF.nave);
  // first wall sheets on the far end
  mesh(L); skin(face('z',BZ1),BX0+.1,-8,1.25,EA-.1,{}); scaffold(face('z',BZ1),-7.6,BX1-.4,EA-1.4);
  bin(H,BIX,BIZ[0],{band:0}); bin(H,BIX,BIZ[1],{h:BH*.55,band:0,ladder:0,fan:0}); bin(H,BIX,BIZ[2],{h:3.4,roof:0,band:0,fan:0,ladder:0});
  const T=[]; lattice(T,[LX,0,LZ],[LX,21,LZ],[1,0,0],[0,0,1],LW,[158,52,41],.14); bb(T,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); bb(T,LX-1.7,LX+1.7,10.8,11,LZ-1.7,LZ+1.7,[120,126,130]);
  bb(T,DX-DW-.4,DX+DW+.4,0,.5,DZ-DD-.4,DZ+DD+.4,[160,158,152]); mesh(T); steelframe(DX-DW,DX+DW,DZ-DD,DZ+DD,DH*.55,{nx:2,nz:1,floors:2});
  const P=[]; for(let k=0;k<5;k++) for(let j=0;j<2;j++) bb(P,12.8+j*2.4,14.9+j*2.4,k*.2,.17+k*.2,14.2,16.6,shade(pick(GALV),.2)); mesh(P); tilepack(H,C,C.GREY_TILE,[[-15,16.6],[-12.4,16.6]]); siteboard(9.4,16.6,0);
},

// 3: barn closed in but the nave roof and its gable end still open, bins up with the last roof missing, leg casings on, no head house or spouts yet
build3(H){
  const C=CN(H), RF=roofs(C), cream={tw:1.8,th:1.3,cols:C.CREAM,mt:H.m.any}, BK={tw:1.25,th:.6,cols:C.GREYBRICK,mt:H.m.any}, RD=C.RED[0], skin=(F,a,b,c,d,o={})=>H.skin(F,a,b,c,d,{...cream,...o});
  const {m,block,face,CONC,siteboard,steelframe,scaffold,lattice,roof,glaze,trim,shutter,hazard,extrude,root,PI,mesh,bb,bg,shade,pick,PRIMER}=H;
  const xw=(pts,mt)=>{ const g=extrude(pts,BX1-BX0-.2,mt,0,root,0); g.rotation.y=-PI/2; g.position.x=(BX0+BX1)/2; }, FZ=face('z',BZ1), FX=face('x',BX1), panels=BK;
  block(BX0,BX1,BZ0,BZ1,0,1.2,m.slab); block(BX0+.1,BX1-.1,BZ0+.1,NZ0,1.2,EA-.3,m.slab); block(BX0+.1,BX1-.1,NZ1,BZ1-.1,1.2,EA-.3,m.slab); block(BX0+.1,BX1-.1,NZ0,NZ1,1.2,EN-1.2,m.black);
  wedges(xw,m.slab); aisle(C); aisleBack(C);
  steelframe(BX0+.3,BX1-.3,NZ0,NZ1,EN,{nx:6,nz:1,floors:1,brace:0});
  // half the nave roof on, the rest still rafters
  C.roofframe({...RF.nave,part:.5});
  const hz=[[-18.2,-12.6,3.6,5.6],[-11.4,-4.2,0,6.4],[-3,3.4,0,6.9],[-17.8,-16.2,0,3]]; skin(FZ,BX0+.1,BX1-.1,1.25,EA-.1,{holes:hz}); skin(FZ,BX0+.1,BX1-.1,.05,1.2,{...panels,holes:hz}); C.latwin(FZ,-18.2,-12.6,3.6,5.6,{nx:6,ny:1,warm:.1}); FZ.bx(-11.4,-4.2,.05,6.2,0,.1,m.black); shutter(FZ,-2.4,2.8,4.4,6.3,[150,62,50]); hazard(FZ,-3,-2.4,0,6.4,0,.55,1); hazard(FZ,2.8,3.4,0,6.4,0,.55,1);
  const tf=AY; skin(FX,BZ0+.1,NZ0-.1,1.25,ES,{top:z=>tf(z)-.2}); skin(FX,NZ1+.1,BZ1-.1,1.25,ES,{top:z=>tf(z)-.2}); scaffold(FX,NZ0-.2,NZ1+.2,EN-1);
  bin(H,BIX,BIZ[0],{text:'仓'}); bin(H,BIX,BIZ[1]); bin(H,BIX,BIZ[2],{roof:0,fan:0});
  const T=[]; lattice(T,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,[158,52,41],.14); bb(T,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]); KZ.forEach(z=>bb(T,LX-.34,LX+.34,1.8,LH*.7,z-.27,z+.27,[176,184,188])); bb(T,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,[176,182,186]); [11,21].forEach(y=>bb(T,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]));
  bb(T,DX-DW-.4,DX+DW+.4,0,.5,DZ-DD-.4,DZ+DD+.4,[160,158,152]); block(DX-DW+.1,DX+DW-.1,DZ-DD+.1,DZ+DD-.1,.5,DH*.75,m.dark); mesh(T); steelframe(DX-DW,DX+DW,DZ-DD,DZ+DD,DH,{nx:2,nz:1,floors:3,brace:0});
  skin(face('x',DX+DW),DZ-DD+.1,DZ+DD-.1,3.2,DH*.75,{cols:C.GREYSHEET,mt:m.sheetW,tw:.9,th:1.3}); skin(face('z',DZ+DD),DX-DW+.1,DX+DW-.1,3.2,DH*.75,{cols:C.GREYSHEET,mt:m.sheetW,tw:.9,th:1.3});
  // roof sheets for the last bin on the ground
  const P=[]; for(let k=0;k<4;k++) bb(P,13,17.4,k*.2,.17+k*.2,14.2,16.6,shade(pick(GALV),.2)); mesh(P); tilepack(H,C,C.GREY_TILE,[[-15,16.6]]); siteboard(9.4,16.6,0);
},

// 1: hit hard: the leg has folded over into the yard, the front bin is torn open, the barn roofs are gone
destroyed1(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  const {m,block,face,rubble,scorch,steelframe,lattice,trim,mesh,bb,bg,at,GEO,shade,pick,BURNT}=H;
  scorch(BX0,19,-19,19);
  block(BX0,BX1,BZ0,BZ1,0,.9,m.deck); steelframe(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,EA,{nx:6,nz:4,floors:1,upto:.85,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(face('z',BZ1),BX0,BX1,s=>s>-11&&s<-4?1.6:5.8-Math.abs(s+15)*.3-(s>0?2.6:0)); broken(face('x',BX1),BZ0,BZ1,s=>s>NZ0&&s<NZ1?9.4-Math.abs(s-NC)*.8:4.6); broken(face('x',BX0+.5),BZ0,BZ1,s=>7.2); broken(face('z',BZ0+.5),BX0,BX1,s=>6.8-Math.max(0,s)*.2);
  trim(face('z',BZ1),BX0+.2,-13,4.4,.3); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.4,260,{ember:.1});
  C.brokenroof({...RF.nave,y:8.6,sag:1.5,keep:.55,drop:8.6}); C.tilefall(BX0+.6,BX1+1,BZ0+.6,BZ1+2,110,C.GREY_TILE,2.4);
  // bins: back one standing but burnt, middle one burnt open at the top, front one torn down low
  bin(H,BIX,BIZ[0],{cols:SOOT,band:0,roof:0,fan:0,cut:i=>BH-(i%5)*.6-Math.max(0,Math.sin(i*.7))*2.2});
  bin(H,BIX,BIZ[1],{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>9.5+Math.sin(i*1.3)*2.4+(i>14?-4:0)});
  bin(H,BIX,BIZ[2],{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>2.6+Math.abs(Math.sin(i*.9))*3.6});
  rubble(BIX-BR+.4,BIX+BR-.4,BIZ[2]-BR+.4,BIZ[2]+BR-.4,2.4,60,{ember:.12});
  // the leg: stub still standing, the rest folded over into the yard with the head house on the ground
  const L=[],GQ=[112,52,43]; lattice(L,[LX,0,LZ],[LX,12.5,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]);
  const a=[LX-.6,12.5,LZ+.6], b=[-5.4,1.6,17.6], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], n=Math.hypot(...d), u=d.map(v=>v/n), p=[-u[2],0,u[0]].map(v=>v/Math.hypot(u[0],u[2])), q=[u[1]*p[2]-u[2]*p[1],u[2]*p[0]-u[0]*p[2],u[0]*p[1]-u[1]*p[0]];
  lattice(L,a,b,p,q,LW,GQ,.14); bb(L,-8.2,-4.2,0,2.4,16.4,19.2,[84,80,76]); bb(L,-8.4,-4.0,2.4,2.6,16.2,19.4,[48,46,44]);
  KZ.forEach(z=>bb(L,LX-.34,LX+.34,1.8,9.8+(z-KZ[0])*3,z-.27,z+.27,[96,94,90])); L.push([bg([LX,9.8,KZ[1]],[LX+1.5,.6,KZ[1]+7.5],.3,.3,4),[96,94,90]]);
  L.push([bg([BIX,1,BIZ[1]+5],[LX+2,3.2,LZ-2],.19,.19,6),[104,100,96]],[bg([BIX-1,.3,BIZ[2]+2],[8,2.6,-2],.19,.19,6),[104,100,96]]);
  bb(L,DX-DW-.4,DX+DW+.4,0,.5,DZ-DD-.4,DZ+DD+.4,[110,106,100]); mesh(L); broken(face('x',DX+DW),DZ-DD,DZ+DD,s=>11-s*.0+(s>DZ?-3:0),{t:3.6}); broken(face('z',DZ+DD),DX-DW,DX+DW,s=>9-Math.abs(s-DX)*.8,{t:3.6});
  steelframe(DX-DW,DX+DW,DZ-DD,DZ+DD,DH,{nx:2,nz:1,floors:3,upto:.62,brace:0,cols:[[84,70,62],[70,60,54]]});
},

// 2: low heap: ring stubs of the bins, the leg lattice flat in the yard, the barn down to its slab
destroyed2(H){
  const C=CN(H), RF=roofs(C), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  const {m,block,face,rubble,scorch,lattice,mesh,bb}=H;
  scorch(BX0,19,-19,19); block(BX0,BX1,BZ0,BZ1,0,.5,m.deck); broken(face('z',BZ0+.5),BX0,BX1,s=>2.2-Math.max(0,s+4)*.08); broken(face('x',BX0+.5),BZ0,BZ1,s=>2.4); broken(face('z',BZ1),BX0,BX1,s=>s<-12?1.6:.7); broken(face('x',BX1),BZ0,BZ1,s=>s>NZ0&&s<NZ1?3.2:1.0); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.2,320);
  BIZ.forEach((z,k)=>bin(H,BIX,z,{cols:SOOT,band:0,roof:0,fan:0,ladder:0,cut:i=>[3.4,2.2,1.4][k]+Math.abs(Math.sin(i*(1.1+k*.4)))*2.4}));
  rubble(BIX-BR-1,BIX+BR,-18,9.4,1.6,110);
  C.tilefall(BX0+.6,BX1+1,BZ0+.6,BZ1+1.4,140,C.GREY_TILE,1.6); C.brokenroof({...RF.nave,x0:-14,x1:-5,z0:2,z1:7.4,y:1.6,h:1.9,sag:1.0,keep:.6,drop:1.6});
  const L=[],GQ=[106,54,45]; lattice(L,[LX-1,1.3,LZ+1.5],[-5,1.3,17.6],[0,1,0],[.62,0,.78],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]); bb(L,-8.2,-4.2,0,1.8,16.4,19.2,[72,68,64]); bb(L,DX-DW-.4,DX+DW+.4,0,.5,DZ-DD-.4,DZ+DD+.4,[110,106,100]); mesh(L);
  rubble(DX-DW-.4,DX+DW+.4,DZ-DD-.4,DZ+DD+.4,2.6,50);
},
}); }
