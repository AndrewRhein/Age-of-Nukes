// Chinese petrol station (cn-shop-gas), 4 × 4 tiles: the counterpart of the Gas & Service Station on the same plan.
// Kept: the wide flat fuel canopy with solar panels over three pump islands, the low wing with three bay doors (one open on its lift),
// the taller glass-fronted shop with a wrap-round eyebrow, the twin-post price sign behind the canopy.
// Chinese: jade tiles edge the canopy, red round columns under a painted beam, a hip-and-gable tiled roof and tiled eyebrow on the shop,
// lattice glass, grey brick foot, 加油 (fuel) with litre prices under a tiled cap, 便利店 (convenience store), 汽车维修 (car repairs).
{
// ---------- shared by every state (metres) ----------
const SX0=1, SX1=15, SZ0=-16, SZ1=9, STZ=-1.5, E1=6.4, E2=10.2;     // service building; shop part (z > STZ) is taller
const BAYS=[-13.3,-8.8,-4.3], BW=3.4, BH=4.4, OPEN=2;                 // bay door centres (z), width, height, the open one
const CX0=-16, CX1=-1, CZ0=-11.5, CZ1=15.5, CY0=7.0, CY1=8.8;       // fuel canopy and its fascia
const ISL=[-6.5,1.5,9.5], IX0=-12.8, IX1=-4.2, COLX=[-12.1,-4.9], PUMPX=[-10.2,-6.8];   // islands (z), curb, columns, pumps
const PX=-13.4, PZ=-14.1, PT=12.4, PH=19.6;                          // price sign: position, cabinet bottom, top
const EB=4.9, EBD=2.2;                                               // shop eyebrow slab height and depth
const WHITE=[[238,236,229],[230,229,222],[244,242,236],[226,225,218],[234,233,226]], GRN=[[128,36,28],[116,32,26],[140,42,32]], GBR=[[122,127,127],[110,115,116],[134,138,137],[100,105,107]];
const YL=[232,182,40], DK=[44,50,54], LT=[255,226,160], W=[246,244,238], CON=[[184,182,176],[174,172,166],[192,190,184],[168,166,160]];
const FONT={A:['010','101','111','101','101'],C:['011','100','100','100','011'],E:['111','100','110','100','111'],G:['011','100','101','101','011'],I:['111','010','010','010','111'],K:['101','110','100','110','101'],
  M:['10001','11011','10101','10001','10001'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],V:['101','101','101','101','010'],
  0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['110','001','010','100','111'],3:['110','001','010','001','110'],4:['101','101','111','001','001'],5:['111','100','110','001','110'],6:['011','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','110']};

// every tiled roof, shared by all states
const CE=7.75, roofsT=CK=>{ const g={cols:CK.JADE_TILE}; return {
  can:{x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:CE,h:1.25,run:1.2,over:.45,lift:.8,flare:.15,kind:'skirt',tw:.9,th:.9,...g},
  shop:{x0:SX0,x1:SX1,z0:STZ,z1:SZ1,y:E2,h:3.1,over:.95,lift:.9,flare:.25,tg:.45,kind:'hipgable',ax:'x',tw:.95,th:1.0,...g},
  brow:{x0:SX0,x1:SX1,z0:STZ,z1:SZ1,y:EB,h:.85,run:.04,over:1.5,lift:.55,flare:.15,kind:'skirt',deck:0,band:0,tw:.75,th:.75,...g},
  cap:{x0:-2.6,x1:2.6,z0:-.5,z1:.5,y:PH,h:.85,over:.6,lift:.45,flare:.15,kind:'hip',ax:'x',ins:1.0,band:0,tw:.65,th:.6,...g}}; };
// draw something round the origin, then turn it and stand it at (x,z)
const turned=(H,x,z,ry,fn)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(g=>{ g.position.set(x,0,z); g.rotation.y=ry; }); };
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const kit=H=>{ const {m,R,shade,pick,GEO,bb,at,add,merge,PI,GLASS,WARM,bg,cy,glaze}=H, mesh=(L,mt)=>L.length?H.mesh(L,mt):null;
  const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.07&&D-C>.07); return P; };
  // rows of small pieces; stag shifts every other row, jit varies the piece length
  const course=(F,s0,s1,y0,y1,{len=1.2,h=1.1,cols=WHITE,holes=[],d0=.03,d1=.15,gap=.07,v=.12,mt=m.any,stag=0,jit=0}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh; let s=s0-(j%2)*stag*len; while(s<s1-.02){ const l=len*(1-jit/2+R()*jit),a=Math.max(s0,s),b=Math.min(s1,s+l); s+=l; if(b-a<.08) continue; const q=shade(pick(cols),v); cut([[a,b,c,c+rh]],holes).forEach(([A,B,C,D])=>F.bb(L,A+gap/2,B-gap/2,C+gap/2,D-gap/2,d0,d1+(R()-.5)*.02,q)); } } mesh(L,mt); };
  // block letters on a face, centred on s=c, bottom at y, p = pixel size
  const word=(F,str,c,y,p,{q=W,d0=.18,d1=.3,mt=m.sign}={})=>{ const dir=(F.ax==='x'?-1:1)*(F.fl?-1:1),ws=[...str].map(ch=>FONT[ch]?FONT[ch][0].length:2),tot=ws.reduce((a,b)=>a+b,0)+str.length-1,L=[]; let s=c-dir*tot*p/2;
    [...str].forEach((ch,k)=>{ const G=FONT[ch]; if(G) G.forEach((row,r)=>[...row].forEach((v,i)=>{ if(v!=='1') return; const a=s+dir*i*p,b=a+dir*p; F.bb(L,Math.min(a,b)+.015,Math.max(a,b)-.015,y+(4-r)*p+.015,y+(5-r)*p-.015,d0,d1,q); })); s+=dir*(ws[k]+1)*p; }); mesh(L,mt); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.08,s+.08,y,y+.6,0,.12,DK); F.bb(L,s-.08,s+.08,y+.5,y+.62,0,.75,DK); F.bb(L,s-.32,s+.32,y+.32,y+.52,.45,1.0,DK); F.bb(Q,s-.26,s+.26,y+.24,y+.33,.5,.95,LT); mesh(L); mesh(Q,m.sign); };
  // horizontal small panels on a flat area
  const tilesH=(x0,x1,z0,z1,y,{w=1.5,d=2.3,cols=CON,h=.08,v=.08,mt=m.any,gap=.06}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/w)),nz=Math.max(1,Math.round((z1-z0)/d)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+gap/2,x0+(i+1)*(x1-x0)/nx-gap/2,y,y+h,z0+j*(z1-z0)/nz+gap/2,z0+(j+1)*(z1-z0)/nz-gap/2,shade(pick(cols),v)); mesh(L,mt); };
  // sectional garage door: horizontal panels, one row of glass
  const secdoor=(F,a,b,y0,y1)=>{ const L=[],Q=[],n=Math.round((y1-y0)/.62),h=(y1-y0)/n; F.bb(L,a,b,y0,y1,-.05,.04,[18,20,22]); for(let i=0;i<n;i++){ const c=y0+i*h; if(i===n-2){ const k=Math.round((b-a)/.8); for(let j=0;j<k;j++) F.bb(Q,a+j*(b-a)/k+.08,a+(j+1)*(b-a)/k-.08,c+.08,c+h-.08,.02,.1,shade(pick(GLASS),.3)); F.bb(L,a,b,c,c+.06,0,.12,W); F.bb(L,a,b,c+h-.06,c+h,0,.12,W); } else F.bb(L,a+.04,b-.04,c+.04,c+h-.03,0,.14,shade([236,236,232],.08)); } F.bb(L,(a+b)/2-.3,(a+b)/2+.3,y0+.6,y0+.72,.14,.22,DK); mesh(L); mesh(Q,m.pane); };
  // tall glass with dark mullions
  const shopglass=(F,a,b,y0,y1,{n=null,warm=.18,tr=0}={})=>{ const DK=[124,34,27], k=n||Math.max(1,Math.round((b-a)/1.35)); glaze(F,a,b,y0,y1,k,1,{warm,fr:0,d:.03}); const L=[],w=(b-a)/k; for(let i=0;i<=k;i++) F.bb(L,a+i*w-.06,a+i*w+.06,y0,y1,0,.18,DK); F.bb(L,a-.06,b+.06,y0-.12,y0,0,.24,DK); F.bb(L,a-.06,b+.06,y1,y1+.12,0,.2,DK); if(tr){ F.bb(L,a,b,tr-.06,tr+.06,0,.18,DK); for(let i=0;i<k*2;i++) F.bb(L,a+(i+.5)*w/2-.04,a+(i+.5)*w/2+.04,tr,y1,0,.15,DK); F.bb(L,a,b,(tr+y1)/2-.04,(tr+y1)/2+.04,0,.15,DK); } mesh(L); };
  // fuel pump: plinth, body, lit display, hoses on both lane sides
  const pump=(L,Q,x,z,y)=>{ bb(L,x-.7,x+.7,y,y+.3,z-.5,z+.5,[150,150,146]); bb(L,x-.55,x+.55,y+.3,y+2.15,z-.36,z+.36,shade([236,236,230],.06)); bb(L,x-.58,x+.58,y+1.05,y+1.25,z-.4,z+.4,GRN[0]); bb(L,x-.6,x+.6,y+2.15,y+2.55,z-.42,z+.42,GRN[1]); bb(L,x-.5,x+.5,y+2.55,y+2.65,z-.38,z+.38,W);
    [-1,1].forEach(s=>{ bb(Q,x-.4,x+.4,y+1.5,y+1.95,z+s*.37,z+s*.41,[240,236,200]); bb(L,x+.25,x+.45,y+.7,y+1.0,z+s*.36,z+s*.52,DK); L.push([bg([x-.35,y+2.0,z+s*.4],[x-.48,y+1.0,z+s*.62],.04,.04,4),[24,24,24]],[bg([x-.48,y+1.0,z+s*.62],[x+.3,y+.85,z+s*.5],.04,.04,4),[24,24,24]]); }); };
  // picture sign: a coffee cup and a fuel drop, drawn in small squares
  const ICON=['000000000000000000110000','000100100100000001111000','001001001000000011111100','000100100100000111111110','000000000000000111111110','011111111110000111111110','011111111011000011111100','011111111001000001111000','011111111011000000000000','001111111110000000000000','000111111000000000000000','011111111110000000000000'];
  const pic=(F,c,y,p)=>{ const dir=(F.ax==='x'?-1:1)*(F.fl?-1:1),L=[],w=ICON[0].length; ICON.forEach((row,r)=>[...row].forEach((v,i)=>{ if(v!=='1') return; const a=c+dir*(i-w/2)*p,b=a+dir*p; F.bb(L,Math.min(a,b)+.01,Math.max(a,b)-.01,y+(ICON.length-1-r)*p+.01,y+(ICON.length-r)*p-.01,.24,.34,i>12?GRN[0]:[120,76,48]); })); mesh(L); };
  return {flip,cut,course,word,lamp,tilesH,secdoor,shopglass,pump,pic};
};
// faces of the service building and canopy
const faces=H=>{ const {face}=H, K=kit(H); return {SXp:face('x',SX1), SZp:face('z',SZ1), SXn:K.flip(face('x',SX0)), SZn:K.flip(face('z',SZ0)), CXp:face('x',CX1), CZp:face('z',CZ1), CXn:K.flip(face('x',CX0)), CZn:K.flip(face('z',CZ0))}; };
const bayHole=i=>[BAYS[i]-BW/2-.3,BAYS[i]+BW/2+.3,0,BH+.35];

// ---- pieces shared between stages ----
// enamel walls of the service building; part limits how far round it is clad (0..1 along each face)
const walls=(H,{skipX=[],openBays=[OPEN],glassX=1,glassZ=1,fasciaX=1}={})=>{ const {m,bb,mesh,shade,pick,trim}=H, CK=CN(H), K=kit(H), {course,secdoor,shopglass,word,lamp,pic}=K, F=faces(H), L=[];
  // bay wing, +X face
  const holes=BAYS.map((z,i)=>bayHole(i));
  course(F.SXp,SZ0+.05,STZ,.8,E1,{holes}); course(F.SXp,SZ0+.05,STZ,.05,.8,{cols:GBR,len:.9,h:.38,stag:.5,holes,v:.1});
  BAYS.forEach((z,i)=>{ const a=z-BW/2,b=z+BW/2; if(!openBays.includes(i)) secdoor(F.SXp,a,b,.05,BH); F.SXp.bb(L,a-.3,a,0,BH+.35,0,.32,W); F.SXp.bb(L,b,b+.3,0,BH+.35,0,.32,W); F.SXp.bb(L,a-.3,b+.3,BH,BH+.35,0,.34,W);
    F.SXp.bb(L,z-.35,z+.35,BH+.55,BH+1.25,.1,.22,GRN[0]); CK.letters(L,F.SXp,z,BH+.9,'一二三'[i],.6,W,{d0:.22,d1:.28}); lamp(F.SXp,a-.9,BH-.2);
    [a+.15,b-.15].forEach(s=>F.SXp.bb(L,s-.12,s+.12,0,.9,.32,.6,YL)); });
  { const Q=[]; F.SXp.bb(Q,SZ0+.1,STZ-.1,E1-1.25,E1-1.13,.18,.24,YL); mesh(Q); }
  CK.letters(L,F.SXp,(SZ0+STZ)/2+.3,E1-.6,'汽车维修',.86,[168,38,30],{d0:.16,d1:.26});
  trim(F.SXp,SZ0,STZ,E1+.35,.45);
  // shop, +X face: glass under the eyebrow, upstairs band, fascia
  const sh=[[STZ+.6,SZ1-.6,.7,4.6]];
  course(F.SXp,STZ,SZ1,.05,.7,{cols:GBR,len:.9,h:.35,stag:.5,v:.1,holes:[[1.3,2.9,0,3]]});
  if(glassX) { shopglass(F.SXp,STZ+.6,1.3,.7,4.6,{n:2,tr:3.6}); shopglass(F.SXp,2.9,SZ1-.6,.7,4.6,{tr:3.6}); const D=[]; F.SXp.bb(D,1.3,2.9,.05,3.6,-.02,.06,[18,20,22]); [1.35,2.12].forEach(s=>F.SXp.bb(D,s,s+.75,.1,3.5,.04,.12,DK)); [1.5,2.27].forEach(s=>F.SXp.bb(D,s,s+.45,.3,3.3,.1,.14,[96,140,150])); F.SXp.bb(D,1.0,3.2,0,.12,0,1.4,[160,158,152]); mesh(D); }
  course(F.SXp,STZ,SZ1,4.6,5.6,{holes:glassX?[[STZ+.5,SZ1-.5,0,4.6]]:sh});
  if(fasciaX){ shopglass(F.SXp,STZ+.8,SZ1-.8,6.0,7.4,{warm:.25,n:8}); course(F.SXp,STZ,SZ1,5.6,E2,{holes:[[STZ+.7,SZ1-.7,5.88,7.55]]}); CK.hsign(F.SXp,(STZ+SZ1)/2,8.42,'便利店',{size:1.12}); }
  // shop, +Z face
  course(F.SZp,SX0,SX1,.05,.7,{cols:GBR,len:.9,h:.35,stag:.5,v:.1});
  if(glassZ){ shopglass(F.SZp,SX0+.8,SX1-.8,.7,4.6,{tr:3.6}); course(F.SZp,SX0,SX1,4.6,5.6,{holes:[[SX0+.7,SX1-.7,0,4.6]]}); shopglass(F.SZp,SX0+.8,SX1-.8,6.0,7.4,{warm:.2}); course(F.SZp,SX0,SX1,5.6,E2,{holes:[[SX0+.7,SX1-.7,5.88,7.55]]}); CK.hsign(F.SZp,(SX0+SX1)/2,8.42,'便利店',{size:1.12}); }

  // back and far end: plain enamel, a staff door, a high window strip
  course(F.SXn,SZ0,SZ1,.8,E1,{holes:[[-6.4,-4.8,0,3.2],[-14,-8,3.6,4.8]]}); course(F.SXn,SZ0,SZ1,.05,.8,{cols:GBR,len:.9,h:.38,stag:.5,holes:[[-6.4,-4.8,0,3.2]]}); course(F.SXn,STZ,SZ1,E1,E2,{});
  { const D=[]; F.SXn.bb(D,-6.3,-4.9,.05,3.1,.02,.12,[86,96,100]); F.SXn.bb(D,-6.7,-4.5,3.3,3.5,0,1.1,DK); mesh(D); H.glaze(F.SXn,-14,-8,3.6,4.8,6,1,{fr:0,d:.03}); lamp(F.SXn,-7.0,2.6); }
  course(F.SZn,SX0,SX1,.8,E1,{}); course(kit(H).flip(H.face('z',STZ)),SX0,SX1,E1,E2,{holes:[[4,12,7.6,8.8]]}); H.glaze(kit(H).flip(H.face('z',STZ)),4,12,7.6,8.8,6,1,{fr:0,d:.03}); course(F.SZn,SX0,SX1,.05,.8,{cols:GBR,len:.9,h:.38,stag:.5});
  { const D=[]; [SX0+.04,SX1-.04].forEach(x=>[SZ0+.04,SZ1-.04].forEach(z=>bb(D,x-.18,x+.18,0,(z>STZ?E2:E1),z-.18,z+.18,W))); bb(D,SX1-.18,SX1+.18,0,E2,STZ-.18,STZ+.18,W); mesh(D); }
  mesh(L);
};
// roofs of the service building: low bay roof with skylights, tall shop roof with units
const roofs=(H,{units=1}={})=>{ const {m,bb,mesh,shade,pick,unit,bg}=H, CK=CN(H), K=kit(H), L=[], Q=[];
  bb(L,SX0,SX1,E1-.2,E1,SZ0,STZ,[40,42,44]); K.tilesH(SX0+.4,SX1-.4,SZ0+.4,STZ,E1,{cols:[[104,108,112],[120,124,128],[92,96,100],[112,116,118]],w:1.4,d:1.4,v:.14,gap:.1});
  [[SX0,SX1,SZ0,SZ0+.4],[SX0,SX0+.4,SZ0,STZ],[SX1-.4,SX1,SZ0,STZ]].forEach(([a,b,c,d])=>bb(L,a-.1,b+.1,E1,E1+.7,c-.1,d+.1,shade(W,.05)));
  if(units) CK.tileroof(roofsT(CK).shop); else CK.roofframe({...roofsT(CK).shop,part:.5});

  // skylights over the bays, vent stacks, roof ladder
  [-13.3,-8.8,-4.3].forEach(z=>{ bb(L,6.6,9.4,E1,E1+.35,z-1.1,z+1.1,W); for(let i=0;i<3;i++) bb(Q,6.75+i*.9,7.55+i*.9,E1+.35,E1+.45,z-.95,z+.95,shade(pick([[150,190,196],[170,204,208]]),.1)); });
  [[3,-12],[3,-6],[12.6,-12]].forEach(([x,z])=>{ L.push([H.at(H.cy(.22,.22,1.4,8),x,E1+.7,z),[170,172,170]]); bb(L,x-.3,x+.3,E1+1.4,E1+1.55,z-.3,z+.3,DK); });
  if(units){ unit(3.4,E1+.06,-9,2.2,1.2,2.6,2); CK.solarheater(12.0,E1+.06,-6.0,{n:2,w:2.0}); }

  // gutters and downpipes on the back
  bb(L,SX0-.5,SX0-.1,E1-.35,E1-.05,SZ0,STZ,W); [-15.4,-2.4].forEach(z=>H.pipe(L,[[SX0-.3,E1-.3,z],[SX0-.3,.2,z]],.12,W));
  mesh(L); mesh(Q,m.pane);
};
// the canopy: fascia all round, soffit with lights, membrane top, rooftop sign boxes
const canopyTop=(H,{sides=['xp','zp','xn','zn'],deck=1,lights=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, CK=CN(H), K=kit(H), F=faces(H), L=[], Q=[];
  block(CX0,CX1,CZ0,CZ1,CY0,CE,m.black);
  const fas=(G,s0,s1)=>CK.painted(L,G,s0,s1,CY0,CE-.02,.02,.24);
  if(sides.includes('xp')) fas(F.CXp,CZ0,CZ1); if(sides.includes('zp')) fas(F.CZp,CX0,CX1); if(sides.includes('xn')) fas(F.CXn,CZ0,CZ1); if(sides.includes('zn')) fas(F.CZn,CX0,CX1);
  { const d=deck>=1?CK.tileroof(roofsT(CK).can):CK.roofframe({...roofsT(CK).can,part:deck}); K.tilesH(d.x0-.2,d.x1+.2,d.z0-.2,d.z1+.2,d.top,{cols:[[104,108,112],[120,124,128],[92,96,100],[112,116,118]],w:1.4,d:1.4,v:.14,gap:.1}); }
  // soffit: small light panels and recessed lights over each island
  K.tilesH(CX0+.2,CX1-.2,CZ0+.2,CZ1-.2,CY0-.08,{cols:[[200,200,196],[190,190,186],[208,208,204]],w:1.5,d:1.5,h:.1,mt:m.sign});
  if(lights) ISL.forEach(z=>[-11,-8.5,-6].forEach(x=>[-2.2,2.2].forEach(o=>bb(Q,x-.5,x+.5,CY0-.14,CY0-.06,z+o-.3,z+o+.3,LT))));
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
const columns=(H,{h=CY0}={})=>CN(H).pillars(ISL.flatMap(z=>COLX.map(x=>[x,z])),.4,h,.42);
const islands=(H,{pumps=1}={})=>{ const {m,bb,mesh,shade,pick}=H, K=kit(H), L=[], Q=[];
  K.tilesH(CX0,CX1,CZ0,CZ1,0,{h:.15,w:2.3,d:1.5});
  ISL.forEach(z=>{ bb(L,IX0,IX1,.15,.45,z-.95,z+.95,[198,196,190]); bb(L,IX0-.05,IX1+.05,.15,.3,z-1.0,z+1.0,[160,158,152]); [IX0-.4,IX1+.4].forEach(x=>{ L.push([H.at(H.cy(.2,.2,1.1,10),x,.7,z),YL]); bb(L,x-.22,x+.22,1.24,1.3,z-.22,z+.22,[30,30,30]); });
    if(pumps) PUMPX.forEach(x=>K.pump(L,Q,x,z,.45)); bb(L,-8.85,-8.15,.45,1.35,z-.35,z+.35,[200,60,44]); bb(L,-8.8,-8.2,1.35,1.5,z-.3,z+.3,DK); });
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// twin-post price sign facing the camera; part: 0 posts only, 1 frame, 2 finished
const priceSign=(H,part=2)=>{ const {m,mesh,shade,pick,GEO,at,bg}=H, CK=CN(H), K=kit(H), L=[], Q=[], T=[], S=[], put=(A,mt)=>{ const g=mesh(A,mt); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; return g; }, B=(A,x0,x1,y0,y1,z0,z1,q)=>A.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]);
  B(L,-2.2,2.2,0,.5,-.9,.9,[176,174,168]); [-1.5,1.5].forEach(x=>{ B(L,x-.28,x+.28,.5,part?PT+.2:PT-3,-.28,.28,GRN[0]); B(L,x-.36,x+.36,.5,1.4,-.36,.36,GRN[0]); });
  if(part>=1){ B(L,-2.75,2.75,PT,PT+.25,-.45,.45,DK); B(L,-2.75,2.75,PH-.25,PH,-.5,.5,DK); [-2.75,2.6].forEach(x=>B(L,x,x+.15,PT,PH,-.45,.45,DK)); B(L,-2.75,2.75,PT+3.15,PT+3.35,-.45,.45,DK); }
  if(part>=2){ // price board: three rows of lit digits on black
    B(L,-2.6,2.6,PT+.25,PT+3.15,-.4,.4,[20,22,24]); ['728','776','842'].forEach((str,r)=>{ const y=PT+.5+(2-r)*.9; B(L,-2.4,-1.9,y,y+.55,.4,.46,[[78,150,110],YL,[200,60,44]][r]); let x=-1.2; [...str].forEach(ch=>{ FONT[ch].forEach((row,j)=>[...row].forEach((v,i)=>{ if(v==='1') B(Q,x+i*.13+.01,x+(i+1)*.13-.01,y+(4-j)*.12,y+(5-j)*.12-.01,.4,.47,[255,214,120]); })); x+=.6; }); });
    // main face: white panels, green border, GAS in green, a pump picture
    B(L,-2.6,2.6,PT+3.35,PH-.25,-.4,.4,[30,34,36]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) B(S,-2.5+i*1.25+.02,-2.5+(i+1)*1.25-.02,PT+3.5+j*1.08+.02,PT+3.5+(j+1)*1.08-.02,.38,.46,shade([176,40,30],.05));
    B(T,-2.6,2.6,PT+3.35,PT+3.5,.4,.5,[196,156,72]); B(T,-2.6,2.6,PH-.4,PH-.25,.4,.5,[196,156,72]); CK.letters(Q,{ax:'z',bb:(A,a,b,c,d,e,f,q)=>B(A,a,b,c,d,e,f,q)},0,PT+4.95,'加油',2.15,[246,214,120],{d0:.46,d1:.56});

    
    // back face plain panels so it reads from behind too
    for(let i=0;i<4;i++) for(let j=0;j<5;j++) B(S,-2.45+i*1.225+.04,-2.45+(i+1)*1.225-.04,PT+.4+j*1.3+.04,PT+.4+(j+1)*1.3-.04,-.46,-.38,shade(pick(WHITE),.05));
  }
  put(L); if(Q.length) put(Q,m.sign); if(T.length) put(T); if(S.length) put(S);
  if(part>=1) turned(H,PX,PZ,Math.PI/4,()=>part>=2?CK.tileroof(roofsT(CK).cap):CK.roofframe(roofsT(CK).cap));
  if(part>=2) put([[at(GEO(5.4,.3,.12),0,PT+3.25,.5)]],m.team);
};
// shop props: ice chest, propane cage, air post, tyre stacks, oil rack
const props=H=>{ const {m,bb,mesh,shade,pick,at,cy,bg,c8}=H, L=[], Q=[];
  bb(L,2.0,4.4,0,1.7,SZ1+.05,SZ1+1.1,[240,240,236]); bb(L,2.0,4.4,1.7,1.85,SZ1+.05,SZ1+1.15,DK); bb(L,2.2,4.2,.3,.5,SZ1+1.1,SZ1+1.16,GRN[0]); bb(L,2.4,3.0,.8,1.5,SZ1+1.1,SZ1+1.16,[150,190,200]); bb(L,3.4,4.0,.8,1.5,SZ1+1.1,SZ1+1.16,[150,190,200]);
  // propane cage
  bb(L,11.2,14.2,0,.12,SZ1+.05,SZ1+1.3,DK); for(let i=0;i<=8;i++) bb(L,11.2+i*.375-.03,11.2+i*.375+.03,.12,1.9,SZ1+1.24,SZ1+1.3,[230,230,226]); [.6,1.3,1.9].forEach(y=>bb(L,11.2,14.2,y-.05,y,SZ1+1.22,SZ1+1.3,[230,230,226])); bb(L,11.2,14.2,1.9,2.0,SZ1+.05,SZ1+1.3,[230,230,226]);
  for(let i=0;i<6;i++) c8(L,11.55+i*.48,.12,SZ1+.65,.19,.8,[214,214,210],10);
  // air and water post on the corner of the apron
  bb(L,16.0,16.5,0,1.6,13.2,13.7,GRN[0]); bb(L,15.95,16.55,1.6,1.9,13.15,13.75,W); L.push([bg([16.2,1.2,13.7],[16.0,.4,14.3],.04,.04,4),[24,24,24]]); bb(L,16.3,16.5,1.0,1.4,13.7,13.74,[240,236,200]);
  // tyre stacks at the end of the bays, oil-can rack by the shop door
  [[16.2,-15.6],[16.2,-14.2]].forEach(([x,z])=>{ for(let k=0;k<6;k++){ L.push([at(cy(.55,.55,.26,14),x,.15+k*.28,z),[28,27,26]],[at(cy(.3,.3,.28,10),x,.15+k*.28,z),[60,60,60]]); } });
  bb(L,15.1,15.7,0,1.6,3.3,5.0,DK); for(let k=0;k<3;k++){ bb(L,15.1,15.75,.35+k*.45,.4+k*.45,3.3,5.0,[150,150,146]); for(let i=0;i<5;i++) bb(L,15.25,15.55,.4+k*.45,.7+k*.45,3.4+i*.32,3.65+i*.32,[[200,60,44],YL,GRN[1]][(i+k)%3]); }
  // apron slab in front of the shop and the bays
  H.mesh(L); kit(H).tilesH(SX0,SX1+2.2,SZ1,SZ1+2.4,0,{h:.08,w:2.3,d:1.2}); kit(H).tilesH(SX1,SX1+2.2,SZ0,SZ1,0,{h:.08,w:1.2,d:2.3});
};

registerBuilding({ id:'cn-shop-gas', name:'Chinese Petrol Station', role:'Fuel canopy, service bays and shop · 4 × 4 tiles', dist:86, ty:7.8, seed:1171,

build(H){
  const {m,bb,mesh,shade,pick,block,at,cy,bg,GEO}=H, K=kit(H), F=faces(H);
  // service building core: solid except the open bay, which shows its lift and benches
  const o=bayHole(OPEN); block(SX0,SX1-.1,SZ0,o[0],0,E1,m.black); block(SX0,SX1-.1,o[1],STZ,0,E1,m.black); block(SX0,SX1-6.5,o[0],o[1],0,E1,m.black); block(SX1-6.5,SX1-.1,o[0],o[1],BH+.35,E1,m.black); block(SX0,SX1-.1,STZ,SZ1,0,E2,m.black); const CK=CN(H), RF=roofsT(CK);
  { const L=[],Q=[],z=BAYS[OPEN]; bb(L,SX1-6.5,SX1,0,.12,o[0],o[1],[150,150,146]); [[o[0]+.02,o[0]+.12],[o[1]-.12,o[1]-.02]].forEach(([a,b])=>bb(L,SX1-6.5,SX1-.1,.1,BH+.35,a,b,[214,216,214])); bb(L,SX1-6.6,SX1-6.5,.1,BH+.35,o[0],o[1],[200,204,204]);
    [z-1.55,z+1.55].forEach(q=>{ bb(L,SX1-3.6,SX1-3.1,.12,3.9,q-.25,q+.25,YL); bb(L,SX1-3.75,SX1-2.95,.12,.25,q-.4,q+.4,DK); bb(L,SX1-3.9,SX1-1.6,1.25,1.4,q-.2,q+.2,DK); }); bb(L,SX1-3.55,SX1-3.15,3.9,4.1,z-1.8,z+1.8,YL);
    bb(L,SX1-6.4,SX1-5.6,.12,1.6,z-1.4,z+.2,[200,60,44]); for(let k=0;k<4;k++) bb(L,SX1-5.62,SX1-5.55,.4+k*.3,.5+k*.3,z-1.3,z+.1,[60,60,60]); bb(L,SX1-6.4,SX1-5.8,.12,.9,z+.6,z+1.3,DK);
    bb(Q,SX1-5,SX1-1,BH+.2,BH+.3,z-.15,z+.15,LT); mesh(L); mesh(Q,m.sign); }
  walls(H); roofs(H);
  // tiled eyebrow wrapping the shop, lights and lanterns under it
  CK.tileroof(RF.brow); CK.lanterns(F.SXp,[.4,3.8],3.6,{r:.36,d:.9}); { const L=[],Q=[]; for(let z=STZ+1;z<SZ1;z+=2.4){ F.SXp.bb(L,z-.3,z+.3,4.3,4.45,0,.6,DK); F.SXp.bb(Q,z-.25,z+.25,4.22,4.3,.1,.55,LT); } mesh(L); mesh(Q,m.sign); }
  columns(H); canopyTop(H); islands(H); priceSign(H,2); props(H);
  // canopy rooftop: solar array on rails, a low edge rail and a small access hatch
  { const S=[],R=[],k=-.45/(CX1-CX0-.5),yr=x=>CY1-.2+(CX1-.25-x)*(-k)*-1, q=Math.atan2(.45,CX1-CX0-.5); const blocks=[[CZ0+1.4,CZ0+8.8],[CZ0+10.0,CZ0+17.4],[CZ0+18.6,CZ1-1.4]];
    blocks.forEach(([z0,z1])=>{ const nz=Math.round((z1-z0)/1.62); for(let i=0;i<10;i++){ const x=-14.5+i*1.08+.5; for(let j=0;j<nz;j++){ const z=z0+(j+.5)*(z1-z0)/nz; S.push([at(GEO(.98,.1,(z1-z0)/nz-.1),x,CY1+.12+(x-CX0)*.45/(CX1-CX0)+.18,z,0,0,q),shade([34,50,76],.5)]); } } [z0+.2,z1-.2].forEach(z=>R.push([at(GEO(11.0,.12,.12),-9.1,CY1+.22+.2,z,0,0,q),[214,216,214]])); });
    mesh(S,m.pane); mesh(R); }
  { const L=[]; bb(L,-9.0,-8.0,CE+1.2,CE+1.75,12.9,13.7,[200,200,196]); mesh(L); }
},

// 1: slabs poured, column stubs, fuel tanks on cradles waiting to go in, pallets of panels
build1(H){
  const {m,bb,mesh,shade,pick,block,at,cy,steelframe,siteboard,PRIMER}=H, CK=CN(H), K=kit(H), L=[];
  block(SX0-.2,SX1+.2,SZ0-.2,SZ1+.2,0,.45,m.slab); K.tilesH(SX0,SX1,SZ0,SZ1,.45,{h:.06,w:2.3,d:1.5});
  steelframe(SX0+.3,SX1-.3,SZ0+.3,STZ,E1,{nx:3,nz:4,floors:1,upto:.3}); steelframe(SX0+.3,SX1-.3,STZ,SZ1-.3,E2,{nx:3,nz:2,floors:2,upto:.2});
  K.tilesH(CX0,CX1,CZ0,CZ1,0,{h:.15,w:2.3,d:1.5}); ISL.forEach(z=>{ COLX.forEach(x=>{ bb(L,x-.6,x+.6,.15,.5,z-.6,z+.6,[150,150,146]); }); }); columns(H,{h:2.4});
  // two fuel tanks on timber cradles beside an open pit
  bb(L,-14.6,-3.0,0,.12,-16,-12.4,[60,56,50]); bb(L,-14.2,-3.4,.02,.14,-15.6,-12.8,[34,32,30]);
  [-14.8,-12.2].forEach((z,k)=>{ const x0=-12.5+k*.6,x1=-5.0+k*.6; L.push([at(cy(1.05,1.05,x1-x0,16),(x0+x1)/2,1.25,z+1.2,0,0,Math.PI/2),shade([232,232,226],.05)]); [x0+.4,x1-.4].forEach(x=>bb(L,x-.3,x+.3,0,.6,z+.2,z+2.2,[176,132,80])); [x0,x1].forEach(x=>L.push([at(cy(1.08,1.08,.12,16),x,1.25,z+1.2,0,0,Math.PI/2),GRN[0]])); });
  for(let k=0;k<5;k++) bb(L,4,8.6,.45+k*.16,.6+k*.16,SZ1+1,SZ1+2.4,shade(pick(WHITE),.05)); for(let k=0;k<4;k++) bb(L,9.4,13,.45+k*.3,.7+k*.3,SZ1+1,SZ1+2.2,shade(PRIMER[k%3],.2));
  [[4,-6],[6.4,-6]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.5,.68,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.68+j*.36,1.01+j*.36,z-.85,z+.85,shade(pick(CK.JADE_TILE),.22)); });
  mesh(L); siteboard(SX1+1.4,-12,0);
},
// 2: full steel frames, canopy beams up, island curbs poured, sign posts standing, first enamel panels
build2(H){
  const {m,bb,mesh,shade,pick,block,steelframe,siteboard,scaffold,face,PRIMER}=H, CK=CN(H), RF=roofsT(CK), K=kit(H), F=faces(H), L=[];
  block(SX0-.2,SX1+.2,SZ0-.2,SZ1+.2,0,.45,m.slab); K.tilesH(SX0,SX1,SZ0,SZ1,.45,{h:.06,w:2.3,d:1.5});
  steelframe(SX0+.3,SX1-.3,SZ0+.3,STZ,E1,{nx:3,nz:4,floors:1}); steelframe(SX0+.3,SX1-.3,STZ,SZ1-.3,E2,{nx:3,nz:2,floors:2});
  block(SX0+.4,SX1-.4,STZ+.2,SZ1-.5,5.3,5.6,m.deck); block(SX0+.4,SX1-.4,SZ0+.4,STZ,E1-.4,E1-.15,m.deck);
  K.course(F.SXn,SZ0,SZ1,.45,2.6,{}); K.course(F.SZn,SX0,SX1,.45,2.6,{}); K.course(F.SXp,SZ0+.05,STZ,.45,1.2,{cols:GBR,len:.9,h:.38,stag:.5,holes:BAYS.map((z,i)=>bayHole(i))});
  scaffold(F.SZp,SX0,SX1,8.6,.4);
  // canopy: columns full height, primed beam grid, no deck yet
  islands(H,{pumps:0}); columns(H); CK.roofframe({...RF.can,deck:0}); CK.roofframe(RF.shop);
  ISL.forEach(z=>bb(L,CX0+.2,CX1-.2,CY0+.2,CY0+.8,z-.2,z+.2,shade(PRIMER[0],.2))); [CX0+.3,-8.5,CX1-.3].forEach(x=>bb(L,x-.2,x+.2,CY0+.8,CY0+1.4,CZ0+.2,CZ1-.2,shade(PRIMER[1],.2))); [CZ0+.3,CZ1-.3].forEach(z=>bb(L,CX0+.2,CX1-.2,CY0+.8,CY0+1.4,z-.2,z+.2,shade(PRIMER[2],.2)));
  ISL.forEach(z=>COLX.forEach(x=>bb(L,x-.25,x+.25,CY0-.2,CY0+.2,z-.25,z+.25,shade(PRIMER[0],.2))));
  mesh(L); priceSign(H,0); siteboard(SX1+1.4,-12,0);
},
// 3: closed in except one bay and the shop's sunlit glass; canopy decked with two fascia sides on; sign cabinet framed
build3(H){
  const {m,bb,mesh,shade,pick,block,siteboard,scaffold,steelframe}=H, K=kit(H), F=faces(H), L=[];
  block(SX0,SX1-.1,SZ0,SZ1,0,E1,m.black); block(SX0,SX1-.1,STZ,SZ1,E1,E2,m.black);
  walls(H,{openBays:[0,OPEN],glassX:0,fasciaX:0}); roofs(H,{units:0});
  { const B=bayHole(0); F.SXp.bx(B[0]+.3,B[1]-.3,.1,BH,-.1,.05,m.black); }
  F.SXp.bx(STZ+.5,SZ1-.5,.5,4.6,-.1,.05,m.black); K.course(F.SXp,STZ,SZ1,5.6,E2,{cols:[[170,168,162],[180,178,172]],h:1.5,len:2.3});
  scaffold(F.SXp,STZ-.2,SZ1+.2,E2-1.2,.45);
  islands(H,{pumps:0}); columns(H); canopyTop(H,{sides:['zp','zn'],lights:0,deck:.5});
  { const g=F.CXp; for(let z=CZ0+.6;z<CZ1;z+=2.4) g.bb(L,z-.15,z+.15,CY0,CE,-.05,.15,[168,84,52]); }
  [[-10.2,9.5],[-6.8,1.5]].forEach(([x,z])=>{ for(let k=0;k<4;k++) bb(L,x-.7+k*.47,x-.62+k*.47,.45,2.6,z-.6,z+.6,[196,150,92]); bb(L,x-.75,x+.75,2.55,2.7,z-.65,z+.65,[196,150,92]); });
  { const CK=CN(H); CK.roofframe(roofsT(CK).brow); } mesh(L); priceSign(H,1); siteboard(SX1+1.4,-12,0); clean(H);
},
// 1: hit hard: shop and bays burnt open, canopy collapsed onto the pumps at its far end, sign bent over
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,steelframe,trim,BURNT,cy,bg}=H, CK=CN(H), RF=roofsT(CK), K=kit(H), F=faces(H), L=[];
  scorch(CX0,SX1+2,SZ0,CZ1);
  steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,E1,{nx:3,nz:6,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  broken(F.SXp,SZ0,SZ1,s=>s>STZ?6.8-Math.abs(s-4)*.5:s<-11?5.2:s<-6?2.6:4.0); broken(F.SZp,SX0,SX1,s=>s<6?7.2:4.0); broken(K.flip(H.face('x',SX0+.45)),SZ0,SZ1,s=>s>STZ?8.4:5.6); broken(K.flip(H.face('z',SZ0+.45)),SX0,SX1,s=>5.0);
  trim(F.SZp,SX0+.4,5.2,5.4,.3);
  // the sunlit bay door hangs out of its frame
  { const g=GEO(.2,3.6,3.2),z=BAYS[0]; L.push([at(g,SX1+.75,1.7,z,0,0,-.42),shade([200,200,196],.1)]); }
  rubble(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,2.6,170,{ember:.08});
  // canopy: near half still up on its columns, far half broken off and dropped onto the islands
  K.tilesH(CX0,CX1,CZ0,CZ1,0,{h:.15,w:2.3,d:1.5,cols:[[120,116,110],[104,100,96],[132,128,120]]});
  ISL.forEach((z,k)=>{ bb(L,IX0,IX1,.15,.45,z-.95,z+.95,[120,116,110]); COLX.forEach(x=>{ const h=k===2?CY0:k===1?(x>-8?CY0:3.4):2.2; bb(L,x-.34,x+.34,.3,h,z-.34,z+.34,[58,56,54]); }); });
  { const D=[],B=[[64,58,54],[52,48,46],[74,66,60]];
    // the corner that still stands: burnt beam grid, a few sheets, ragged fascia
    [5.6,9.5,13.5,CZ1-.3].forEach(z=>bb(D,-9.2,CX1-.2,CY0+.1,CY0+.7,z-.18,z+.18,shade(pick(B),.2))); [-8.8,-4.9,CX1-.3].forEach(x=>bb(D,x-.18,x+.18,CY0+.7,CY0+1.2,5.2,CZ1-.2,shade(pick(B),.2)));
    for(let i=0;i<14;i++){ const x=-8.6+(i%4)*1.9,z=6+(i>>2)*2.4; if((i*7)%5===1) continue; bb(D,x,x+1.7,CY0+1.2,CY0+1.32,z,z+2.2,shade(pick(BURNT),.3)); }
    for(let z=5.2;z<CZ1;z+=1.3) bb(D,CX1,CX1+.18,CY0+.1,CY0+.6+((z*3.1)%1.1),z,z+1.2,shade(pick(BURNT),.3)); for(let x=-9;x<CX1;x+=1.3) bb(D,x,x+1.2,CY0+.1,CY0+.5+((x*2.7)%1.3),CZ1,CZ1+.18,shade(pick(BURNT),.3));
    mesh(D);
    // the rest broke off and dropped onto the islands in three slabs
    [[-10.6,-6.5,-.36,.12,9.6],[-5.6,-6.0,.3,-.1,8],[-11.4,3.6,-.18,-.42,8]].forEach(([x,z,rx,rz,w])=>{ const g=GEO(w,.7,7.2); g.rotateX(rx); g.rotateZ(rz); g.translate(x,2.2,z); L.push([g,[46,44,42]]); for(let i=0;i<Math.round(w/1.3);i++){ const p=GEO(1.2,.9,.16); p.translate(-w/2+.65+i*1.3,0,-3.65); p.rotateX(rx); p.rotateZ(rz); p.translate(x,2.2,z); L.push([p,shade(pick(BURNT),.3)]); } }); }
  CK.brokenroof({...RF.can,x0:-9.4,z0:5,y:CE-.3,h:1.2,sag:.4,keep:.6,drop:1.2}); CK.tilefall(CX0,CX1,CZ0,6,120,CK.JADE_TILE,.6); CK.brokenroof({...RF.shop,x0:1.5,x1:14.4,z0:-1,z1:8.6,y:5.6,h:2.8,sag:1.4,keep:.45,drop:5.5}); CK.tilefall(SX0+1,SX1+2,SZ1,SZ1+2.5,40,CK.JADE_TILE);
  // toppled pumps and the bent sign
  [[-10,-6.5,1.2],[-7,1.6,-.9]].forEach(([x,z,t])=>{ const g=GEO(1.1,2.0,.8); g.rotateX(t>0?1.35:-1.35); g.rotateY(t); g.translate(x,.5,z+(t>0?1.1:-1.1)); L.push([g,shade([120,116,110],.2)]); });
  { const Q=[]; [-1.5,1.5].forEach(x=>{ Q.push([at(GEO(.56,9,.56),x,4.7,0),[58,56,54]]); }); Q.push([at(GEO(5.4,4.4,.8),0,10.4,1.7,.62,0,.12),[44,42,40]]); Q.push([at(GEO(5.0,1.9,.12),0,10.75,2.3,.62,0,.12),[104,38,30]]); for(let i=0;i<4;i++) Q.push([at(GEO(1.1,2.6,.1),-1.9+i*1.25,10.3,2.15,.62,0,.12),shade(pick(BURNT),.3)]); const g=mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  mesh(L); clean(H);
},
// 2: low heap: a strip of canopy fascia, a pump on its side and the stumps of the sign posts
destroyed2(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT}=H, CK=CN(H), RF=roofsT(CK), K=kit(H), F=faces(H), L=[];
  scorch(CX0,SX1+2,SZ0,CZ1);
  broken(K.flip(H.face('x',SX0+.5)),SZ0,SZ1,s=>1.8); broken(K.flip(H.face('z',SZ0+.5)),SX0,SX1,s=>1.5); broken(F.SXp,SZ0,SZ1,s=>s>STZ?1.4:.8);
  rubble(SX0+.2,SX1-.2,SZ0+.2,SZ1-.2,1.9,190); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.3,150,{cols:[...BURNT,[150,150,146]]});
  CK.tilefall(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,130,CK.JADE_TILE,.8); CK.tilefall(SX0,SX1,STZ,SZ1,60,CK.JADE_TILE,1.4); CK.brokenroof({...RF.shop,x0:3,x1:12,z0:1,z1:8,y:1.0,h:2.0,sag:1.0,keep:.5,drop:.9});
  ISL.forEach(z=>{ bb(L,IX0,IX1,0,.45,z-.95,z+.95,[110,106,100]); COLX.forEach(x=>bb(L,x-.34,x+.34,0,1.0+((x+z)%3+3)%3*.4,z-.34,z+.34,[58,56,54])); });
  { const g=GEO(12,1.6,.3); g.rotateX(-1.3); g.rotateY(.18); g.translate(-8.6,.55,5.8); L.push([g,[60,58,56]]); for(let i=0;i<8;i++){ const p=GEO(1.3,.5,.12); p.rotateX(-1.3); p.rotateY(.18); p.translate(-13+i*1.4,.85,5.0+i*.25); L.push([p,shade([60,96,72],.2)]); } }
  { const g=GEO(1.1,2.0,.8); g.rotateZ(Math.PI/2); g.translate(-9.4,.6,-2.4); L.push([g,[118,114,108]]); }
  { const Q=[]; [-1.5,1.5].forEach(x=>Q.push([at(GEO(.56,2.6,.56),x,1.3,0),[58,56,54]])); Q.push([at(GEO(5.2,.7,3.6),.4,.4,2.2,0,.2,0),[44,42,40]]); const g=mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  mesh(L);
}});
}
