// Station-service (`fr-shop-gas`), 4 × 4 tiles. Counterpart of buildings/shop-gas.js.
// Same plan: a wide fuel canopy over three pump islands on the left, a low wing of three repair bays and a taller glass-fronted shop on the right,
// a price sign behind. French: a roadside station of the old holiday route. Thin concrete canopy with rows of round glass lenses on flared posts,
// white rendered garage and shop under low terracotta roofs, sage-green gates, green and cream signs, and a price pylon shaped like a
// kilometre stone with a red round head.
{
// ---------- shared by every state (metres) ----------
const SX0=1, SX1=15, SZ0=-16, SZ1=9, STZ=-1.5, E1=6.4, E2=9.0;     // service building; shop part (z > STZ) is taller
const BAYS=[-13.3,-8.8,-4.3], BW=3.4, BH=4.4, OPEN=2;                 // bay door centres (z), width, height, the open one
const CX0=-16, CX1=-1, CZ0=-11.5, CZ1=15.5, CY0=7.7, CY1=8.65;       // fuel canopy and its fascia
const ISL=[-6.5,1.5,9.5], IX0=-12.8, IX1=-4.2, COLX=[-12.1,-4.9], PUMPX=[-10.2,-6.8];   // islands (z), curb, columns, pumps
const PX=-13.4, PZ=-14.1, PT=13.0, PH=20.2, PS=17.5;                          // price sign: position, cabinet bottom, top
const EB=4.9, EBD=2.2;                                               // shop eyebrow slab height and depth
const WHITE=[[232,227,214],[224,219,206],[238,233,221],[219,213,199],[229,223,209]], GRN=[[92,124,104],[82,113,94],[102,134,114]];
const RD=[186,48,40], SIL=WHITE, REDBR=[[204,120,84],[192,106,74]], LENS=[[84,140,146],[98,154,158],[72,126,132]];   // red accent, white render, tile courses, glass lenses
const DECK=[[156,153,144],[146,143,134],[165,162,152],[137,134,126]];
const RFS=C=>({x0:SX0+.1,x1:SX1-.1,z0:STZ+.1,z1:SZ1-.1,y:E2,h:2.6,over:.55,kind:'hip',mat:'tile',fine:.85});                         // shop roof
const RFB=C=>({x0:SX0+.1,x1:SX1-.1,z0:SZ0+.2,z1:STZ-.4,y:E1,h:2.3,over:.4,kind:'gable',ax:'z',gable:'render',gcols:SIL,mat:'tile',fine:.85,s:.8});   // garage roof, runs into the shop wall
const LX=[-13.4,-10.2,-6.9,-3.7], LZ=[-9.2,-5.7,-2.2,1.3,4.8,8.3,11.8];              // glass lenses in the canopy
const garY=x=>E1+2.3*(1-Math.abs(x-(SX0+SX1)/2)/((SX1-SX0)/2+.3));
const YL=[232,182,40], DK=[44,50,54], LT=[255,226,160], W=[246,244,238], CON=[[184,182,176],[174,172,166],[192,190,184],[168,166,160]];
const FONT={A:['010','101','111','101','101'],C:['011','100','100','100','011'],E:['111','100','110','100','111'],G:['011','100','101','101','011'],I:['111','010','010','010','111'],K:['101','110','100','110','101'],
  M:['10001','11011','10101','10001','10001'],R:['110','101','110','101','101'],S:['011','100','010','001','110'],T:['111','010','010','010','010'],V:['101','101','101','101','010'],
  0:['111','101','101','101','111'],1:['010','110','010','010','111'],2:['110','001','010','100','111'],3:['110','001','010','001','110'],4:['101','101','111','001','001'],5:['111','100','110','001','110'],6:['011','100','111','101','111'],7:['111','001','010','010','010'],8:['111','101','111','101','111'],9:['111','101','111','001','110']};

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
  // sage double gates: planks, white rails, a row of small panes, strap hinges
  const secdoor=(F,a,b,y0,y1,no)=>{ const L=[],Q=[],c=(a+b)/2; F.bb(L,a,b,y0,y1,-.05,.04,[18,20,22]); [[a+.03,c-.04],[c+.04,b-.03]].forEach(([p,q],k)=>{ const n=5,w=(q-p)/n; for(let i=0;i<n;i++){ F.bb(L,p+i*w+.015,p+(i+1)*w-.015,y0+.04,y1-1.35,0,.13,shade(pick(GRN),.12)); F.bb(L,p+i*w+.015,p+(i+1)*w-.015,y1-.5,y1-.05,0,.13,shade(pick(GRN),.12)); }
      F.bb(L,p,q,y1-1.33,y1-.52,.0,.06,[20,24,26]); for(let i=0;i<2;i++) F.bb(Q,p+i*(q-p)/2+.08,p+(i+1)*(q-p)/2-.08,y1-1.27,y1-.58,.05,.11,shade(pick(GLASS),.3)); [y0+.55,y1-1.5].forEach(y=>F.bb(L,p,q,y,y+.16,.1,.2,shade(GRN[1],.05))); });
    F.bb(L,c-.38,c-.16,y0+1.3,y0+1.75,.14,.24,W); F.bb(L,c+.16,c+.38,y0+1.3,y0+1.75,.14,.24,W); mesh(L); mesh(Q,m.pane); };
  // tall glass with dark mullions
  const shopglass=(F,a,b,y0,y1,{n=null,warm=.18,tr=0}={})=>{ const k=n||Math.max(1,Math.round((b-a)/1.35)); glaze(F,a,b,y0,y1,k,1,{warm,fr:0,d:.03}); const L=[],w=(b-a)/k; for(let i=0;i<=k;i++) F.bb(L,a+i*w-.06,a+i*w+.06,y0,y1,0,.18,DK); F.bb(L,a-.06,b+.06,y0-.12,y0,0,.24,DK); F.bb(L,a-.06,b+.06,y1,y1+.12,0,.2,DK); if(tr) F.bb(L,a,b,tr-.05,tr+.05,0,.16,DK); mesh(L); };
  // fuel pump: plinth, body, lit display, hoses on both lane sides
  const pump=(L,Q,x,z,y)=>{ bb(L,x-.7,x+.7,y,y+.3,z-.5,z+.5,[150,150,146]); bb(L,x-.55,x+.55,y+.3,y+2.15,z-.36,z+.36,shade([236,236,230],.06)); bb(L,x-.58,x+.58,y+1.05,y+1.25,z-.4,z+.4,GRN[0]); bb(L,x-.6,x+.6,y+2.15,y+2.55,z-.42,z+.42,RD); bb(L,x-.5,x+.5,y+2.55,y+2.65,z-.38,z+.38,W);
    [-1,1].forEach(s=>{ bb(Q,x-.4,x+.4,y+1.5,y+1.95,z+s*.37,z+s*.41,[240,236,200]); bb(L,x+.25,x+.45,y+.7,y+1.0,z+s*.36,z+s*.52,DK); L.push([bg([x-.35,y+2.0,z+s*.4],[x-.48,y+1.0,z+s*.62],.04,.04,4),[24,24,24]],[bg([x-.48,y+1.0,z+s*.62],[x+.3,y+.85,z+s*.5],.04,.04,4),[24,24,24]]); }); };
  const C=FR(H); return {C,flip,cut,course,word,lamp,tilesH,secdoor,shopglass,pump};
};
// faces of the service building and canopy
const faces=H=>{ const {face}=H, K=kit(H); return {SXp:face('x',SX1), SZp:face('z',SZ1), SXn:K.flip(face('x',SX0)), SZn:K.flip(face('z',SZ0)), CXp:face('x',CX1), CZp:face('z',CZ1), CXn:K.flip(face('x',CX0)), CZn:K.flip(face('z',CZ0))}; };
const bayHole=i=>[BAYS[i]-BW/2-.3,BAYS[i]+BW/2+.3,0,BH+.35];

// ---- pieces shared between stages ----
// enamel walls of the service building; part limits how far round it is clad (0..1 along each face)
const walls=(H,{skipX=[],openBays=[OPEN],glassX=1,glassZ=1,fasciaX=1}={})=>{ const {m,bb,mesh,shade,pick,trim}=H, K=kit(H), C=K.C, {course,secdoor,shopglass,word,lamp}=K, BR={cols:SIL,len:.9,h:.42}, F=faces(H), L=[];
  // bay wing, +X face
  const holes=BAYS.map((z,i)=>bayHole(i));
  C.wall(F.SXp,SZ0+.05,STZ,.8,E1,WHITE,{holes}); F.SXp.bb(L,SZ0,STZ,E1-.32,E1,0,.3,shade(REDBR[0],.05)); course(F.SXp,SZ0+.05,STZ,.05,.8,{cols:GRN,len:.6,h:.38,stag:.5,holes,v:.1});
  BAYS.forEach((z,i)=>{ const a=z-BW/2,b=z+BW/2; if(!openBays.includes(i)) secdoor(F.SXp,a,b,.05,BH); F.SXp.bb(L,a-.3,a,0,BH+.35,0,.32,W); F.SXp.bb(L,b,b+.3,0,BH+.35,0,.32,W); F.SXp.bb(L,a-.3,b+.3,BH,BH+.35,0,.34,REDBR[0]);
    lamp(F.SXp,a-.9,BH-.6);
    [a+.15,b-.15].forEach(s=>F.SXp.bb(L,s-.12,s+.12,0,.9,.32,.6,YL)); });
  C.hsign(F.SXp,(SZ0+STZ)/2,5.42,'GARAGE',{size:.95,pad:.8});
  // shop, +X face: glass under the eyebrow, upstairs band, fascia
  const sh=[[STZ+.6,SZ1-.6,.7,4.6]];
  course(F.SXp,STZ,SZ1,.05,.7,{cols:GRN,len:.6,h:.35,stag:.5,v:.1,holes:[[1.3,2.9,0,3]]});
  if(glassX) { shopglass(F.SXp,STZ+.6,1.3,.7,4.6,{n:2,tr:3.6}); shopglass(F.SXp,2.9,SZ1-.6,.7,4.6,{tr:3.6}); const D=[]; F.SXp.bb(D,1.3,2.9,.05,3.6,-.02,.06,[18,20,22]); [1.35,2.12].forEach(s=>F.SXp.bb(D,s,s+.75,.1,3.5,.04,.12,DK)); [1.5,2.27].forEach(s=>F.SXp.bb(D,s,s+.45,.3,3.3,.1,.14,[96,140,150])); F.SXp.bb(D,1.0,3.2,0,.12,0,1.4,[160,158,152]); mesh(D); }
  course(F.SXp,STZ,SZ1,4.6,5.6,{holes:glassX?[[STZ+.5,SZ1-.5,0,4.6]]:sh});
  if(fasciaX){ shopglass(F.SXp,STZ+.8,SZ1-.8,5.55,6.5,{warm:.25}); course(F.SXp,STZ,SZ1,6.5,E2,{h:.83}); C.hsign(F.SXp,(STZ+SZ1)/2,7.5,'BOUTIQUE',{size:.95,pad:.6}); }
  // shop, +Z face
  course(F.SZp,SX0,SX1,.05,.7,{cols:GRN,len:.6,h:.35,stag:.5,v:.1});
  if(glassZ){ shopglass(F.SZp,SX0+.8,SX1-.8,.7,4.6,{tr:3.6}); course(F.SZp,SX0,SX1,4.6,5.6,{holes:[[SX0+.7,SX1-.7,0,4.6]]}); shopglass(F.SZp,SX0+.8,SX1-.8,5.55,6.5,{warm:.2});
    course(F.SZp,SX0,SX1,6.5,E2,{h:.83}); C.hsign(F.SZp,(SX0+SX1)/2,7.5,'ÉPICERIE',{size:.98,pad:.9}); }
  // back and far end: plain enamel, a staff door, a high window strip
  C.wall(F.SXn,SZ0,SZ1,.8,E1,WHITE,{holes:[[-6.4,-4.8,0,3.2],[-14,-8,3.6,4.8]]}); course(F.SXn,SZ0,SZ1,.05,.8,{cols:GRN,len:.6,h:.38,stag:.5,holes:[[-6.4,-4.8,0,3.2]]}); course(F.SXn,STZ,SZ1,E1,E2,{});
  { const D=[]; F.SXn.bb(D,-6.3,-4.9,.05,3.1,.02,.12,[86,96,100]); F.SXn.bb(D,-6.7,-4.5,3.3,3.5,0,1.1,DK); mesh(D); H.glaze(F.SXn,-14,-8,3.6,4.8,6,1,{fr:0,d:.03}); lamp(F.SXn,-7.0,2.6); }
  C.wall(F.SZn,SX0,SX1,.8,E1,WHITE); course(kit(H).flip(H.face('z',STZ)),SX0,SX1,E1,E2,{holes:[[4,12,7.7,8.5]]}); H.glaze(kit(H).flip(H.face('z',STZ)),4,12,7.7,8.5,6,1,{fr:0,d:.03}); course(F.SZn,SX0,SX1,.05,.8,{cols:GRN,len:.6,h:.38,stag:.5});
  { const D=[]; [SX0+.04,SX1-.04].forEach(x=>[SZ0+.04,SZ1-.04].forEach(z=>bb(D,x-.18,x+.18,0,(z>STZ?E2:E1),z-.18,z+.18,W))); bb(D,SX1-.18,SX1+.18,0,E2,STZ-.18,STZ+.18,W); mesh(D); }
  mesh(L);
};
// roofs of the service building: low bay roof with skylights, tall shop roof with units
const roofs=(H,{units=1,part=1}={})=>{ const {m,bb,mesh,shade,pick,unit,at,cy}=H, K=kit(H), C=K.C, L=[], Q=[], s=RFS(C), b={...RFB(C),gcols:SIL};
  if(part<1){ C.roofframe({...s,part:.45}); C.roofframe({...b,part:.6}); bb(L,SX0+.3,SX1-.3,E1-.25,E1-.1,SZ0+.3,STZ,[150,120,84]); mesh(L); return; }
  C.seamroof(s); C.seamroof(b);
  // skylights lying on the garage slope above every bay, vent pipes, a brick flue
  const sl=-2.3/((SX1-SX0)/2+.3); BAYS.forEach(z=>{ L.push([at(GEO2(H,3.0,.22,2.3),11.4,garY(11.4)+.24,z,0,0,Math.atan(sl)),W]); for(let i=0;i<3;i++) Q.push([at(GEO2(H,.82,.12,2.0),11.4+(i-1)*.94,garY(11.4+(i-1)*.94)+.36,z,0,0,Math.atan(sl)),shade(pick([[150,190,196],[170,204,208]]),.1)]); });
  C.cheminee(4.2,-9.4,garY(4.2)-.4,E1+3.3,{w:.95,d:1.7,pots:2,cols:WHITE}); [[9.4,-6.6],[9.4,-11.2]].forEach(([x,z])=>{ L.push([at(cy(.22,.22,1.3,8),x,garY(x)+.55,z),[170,172,170]]); bb(L,x-.32,x+.32,garY(x)+1.2,garY(x)+1.36,z-.32,z+.32,DK); });
  if(units){ C.cheminee(5.4,2.6,E2+1.0,E2+4.0,{w:.95,d:1.7,pots:2,cols:WHITE}); }
  // gutters and downpipes on the back
  [-15.4,-2.4].forEach(z=>H.pipe(L,[[SX0-.3,E1-.1,z],[SX0-.3,.2,z]],.12,W));
  mesh(L); mesh(Q,m.pane);
};
const GEO2=(H,a,b,c)=>H.GEO(a,b,c);
// the canopy: fascia all round, soffit with lights, membrane top, rooftop sign boxes
const canopyTop=(H,{sides=['xp','zp','xn','zn'],deck=1,lights=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, K=kit(H), F=faces(H), L=[], Q=[];
  block(CX0,CX1,CZ0,CZ1,CY0+.1,CY1-.1,m.black);
  const fas=(G,s0,s1)=>{ K.course(G,s0,s1,CY0,CY0+.36,{cols:WHITE,len:1.6,h:.36,v:.08}); trim(G,s0,s1,CY0+.5,.26); K.course(G,s0,s1,CY0+.64,CY1,{len:1.6,h:.4,v:.08,d1:.26}); G.bb(L,s0-.1,s1+.1,CY1-.02,CY1+.12,-.25,.34,W); };
  if(sides.includes('xp')) fas(F.CXp,CZ0,CZ1); if(sides.includes('zp')) fas(F.CZp,CX0,CX1); if(sides.includes('xn')) fas(F.CXn,CZ0,CZ1); if(sides.includes('zn')) fas(F.CZn,CX0,CX1);
  if(deck){ const zt=deck===1?CZ1:CZ0+(CZ1-CZ0)*deck; K.tilesH(CX0+.15,CX1-.15,CZ0+.15,zt-.15,CY1-.1,{cols:DECK,w:1.6,d:1.75,h:.14,v:.1}); lenses(H,deck===1?1:0,zt); }
  // soffit: small light panels and recessed lights over each island
  K.tilesH(CX0+.2,CX1-.2,CZ0+.2,CZ1-.2,CY0-.08,{cols:[[200,200,196],[190,190,186],[208,208,204]],w:1.5,d:1.5,h:.1,mt:m.sign});
  if(lights) ISL.forEach(z=>[-11,-8.5,-6].forEach(x=>[-2.2,2.2].forEach(o=>bb(Q,x-.5,x+.5,CY0-.14,CY0-.06,z+o-.3,z+o+.3,LT))));
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// rows of round glass lenses set in concrete rings; glass 0 = open rings only
const lenses=(H,glass=1,zt=99)=>{ const {m,mesh,shade,pick,at,cy}=H, L=[], Q=[]; LX.forEach(x=>LZ.forEach(z=>{ if(z+1>zt) return; L.push([at(cy(1.12,1.2,.26,20),x,CY1+.12,z),shade(WHITE[0],.06)]); const D=glass?Q:L; if(!glass) L.push([at(cy(.9,.9,.04,16),x,CY1+.26,z),[22,24,26]]); else for(let i=0;i<8;i++) Q.push([at(new H.THREE.CylinderGeometry(.9,.9,.1,3,1,false,i*Math.PI/4+.04,Math.PI/4-.08),x,CY1+.27,z),shade(pick(LENS),.16)]); })); mesh(L); if(Q.length) mesh(Q,m.pane); };
const columns=(H,{h=CY0,clad=1}={})=>{ const {m,bb,mesh,shade,pick}=H, L=[]; ISL.forEach(z=>COLX.forEach(x=>{ bb(L,x-.34,x+.34,.3,h,z-.34,z+.34,[40,44,48]); if(clad){ const n=Math.round((h-1.2)/1.1); for(let k=0;k<n;k++){ const y=1.2+k*(h-1.2)/n; [[-.42,-.36],[.36,.42]].forEach(([a,b])=>{ bb(L,x+a,x+b,y+.04,y+(h-1.2)/n-.04,z-.4,z+.4,shade(pick(WHITE),.06)); bb(L,x-.4,x+.4,y+.04,y+(h-1.2)/n-.04,z+a,z+b,shade(pick(WHITE),.06)); }); } bb(L,x-.44,x+.44,.3,1.2,z-.44,z+.44,RD); [[.62,1.5,1.1],[.9,1.1,.72],[1.3,.72,.36],[1.8,.36,0]].forEach(([r,a,b])=>bb(L,x-r,x+r,h-a+.02,h-b-.02,z-r*.8,z+r*.8,shade(WHITE[1],.06))); } })); mesh(L); };
const islands=(H,{pumps=1}={})=>{ const {m,bb,mesh,shade,pick}=H, K=kit(H), L=[], Q=[];
  K.tilesH(CX0,CX1,CZ0,CZ1,0,{h:.15,w:2.3,d:1.5});
  ISL.forEach(z=>{ bb(L,IX0,IX1,.15,.45,z-.95,z+.95,[198,196,190]); bb(L,IX0-.05,IX1+.05,.15,.3,z-1.0,z+1.0,[160,158,152]); [IX0-.4,IX1+.4].forEach(x=>{ L.push([H.at(H.cy(.2,.2,1.1,10),x,.7,z),YL]); bb(L,x-.22,x+.22,1.24,1.3,z-.22,z+.22,[30,30,30]); });
    if(pumps) PUMPX.forEach(x=>K.pump(L,Q,x,z,.45)); bb(L,-8.85,-8.15,.45,1.35,z-.35,z+.35,[200,60,44]); bb(L,-8.8,-8.2,1.35,1.5,z-.3,z+.3,DK); });
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// price pylon facing the camera, clad to the ground; part: 0 posts only, 1 frame, 2 finished
const PRICES=[['SP95','1.74'],['SP98','1.82'],['E85','0.89'],['GAZOLE','1.65']], PRO=10.9, PRH=1.14;
const priceSign=(H,part=2)=>{ const {m,mesh,shade,pick,GEO,at,face,PI}=H, C=FR(H), L=[], Q=[], T=[], F=face('z',.42), put=(A,mt)=>{ const g=mesh(A,mt); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; return g; }, B=(A,x0,x1,y0,y1,z0,z1,q)=>A.push([at(GEO(x1-x0,y1-y0,z1-z0),(x0+x1)/2,(y0+y1)/2,(z0+z1)/2),q]);
  B(L,-2.9,2.9,0,.5,-.9,.9,[176,174,168]); [-1.7,1.7].forEach(x=>B(L,x-.24,x+.24,.5,part?PS-.3:PT-3,-.24,.24,[70,76,80]));
  if(part===1){ for(let y=2.2;y<PS;y+=2.2) B(L,-2.5,2.5,y,y+.16,-.3,.3,[70,76,80]); [-2.6,2.5].forEach(x=>B(L,x,x+.12,.5,PS-.3,-.3,.3,[70,76,80])); for(let k=0;k<8;k++){ const a=PI*k/8,b=PI*(k+1)/8; L.push([H.bg([Math.cos(a)*2.5,PS-.3+Math.sin(a)*2.5,0],[Math.cos(b)*2.5,PS-.3+Math.sin(b)*2.5,0],.12,.12,4),[70,76,80]]); } for(let k=0;k<4;k++) for(let i=0;i<4;i++) B(L,-2.6+i*1.3+.03,-1.3+i*1.3-.03,.5+k*1.1+.03,1.6+k*1.1-.03,.3,.42,shade(pick(GRN),.06)); }
  if(part>=2){ B(L,-2.55,2.55,.5,PS,-.34,.34,[26,30,32]);
    // cladding: green foot, white shaft, black price field, white panel, and the red round head of a road stone
    const clad=(y0,y1,cols,rows,z=1)=>{ for(let k=0;k<rows;k++) for(let i=0;i<4;i++) B(L,-2.6+i*1.3+.03,-1.3+i*1.3-.03,y0+(y1-y0)*k/rows+.03,y0+(y1-y0)*(k+1)/rows-.03,z>0?.32:-.42,z>0?.42:-.32,shade(pick(cols),.06)); };
    clad(.5,5.0,GRN,4); clad(5.0,PRO-.3,WHITE,5); clad(PRO+4*PRH+.1,PS,WHITE,1); clad(.5,5.0,GRN,4,-1); clad(5.0,PS,WHITE,11,-1); { const n=12,r=PH-PS; for(let i=0;i<n;i++){ const a=-r+2*r*i/n,b=a+2*r/n,h=Math.sqrt(r*r-((a+b)/2)**2); for(let y=0;y<h;y+=.9) B(L,a+.02,b-.02,PS+y+.02,PS+Math.min(h,y+.9)-.02,-.42,.42,shade(RD,.07)); } for(let k=0;k<14;k++){ const a=PI*k/14,b=PI*(k+1)/14; L.push([H.bg([Math.cos(a)*r,PS+Math.sin(a)*r,0],[Math.cos(b)*r,PS+Math.sin(b)*r,0],.3,.3,5),shade(WHITE[2],.05)]); } C.letters(T,F,0,PS+1.05,'N 7',1.35,W,{d0:.02,d1:.2,weight:.2}); }
    [-1,1].forEach(s=>{ for(let y=.5,k=0;y<PS-.2;y+=1.1,k++) B(L,s>0?2.55:-2.67,s>0?2.67:-2.55,y+.03,Math.min(PS,y+1.1)-.03,-.42,.42,shade(k<4?GRN[0]:W,.06)); });
    PRICES.forEach(([a,b],k)=>{ const y=PRO+(3-k)*PRH; B(L,-2.5,.42,y+.05,y+PRH-.05,.32,.44,shade(k===3?[196,146,48]:C.SIGNGREEN,.04)); B(L,.48,2.5,y+.05,y+PRH-.05,.32,.44,[20,22,24]); C.letters(Q,F,-1.04,y+PRH/2,a,a.length>5?.46:.6,[250,248,240],{d0:.02,d1:.12,weight:.2}); C.letters(Q,F,1.5,y+PRH/2,b,.56,[255,206,96],{d0:.02,d1:.12,weight:.2}); });
    C.letters(T,F,0,(PRO+4*PRH+PS)/2-.12,'ESSENCE',.74,RD,{d0:.02,d1:.2,weight:.22}); B(L,-2.75,2.75,PS-.08,PS+.1,-.46,.46,W); B(L,-2.75,2.75,PRO-.3,PRO-.02,-.46,.5,RD); }
  put(L); if(Q.length) put(Q,m.sign); if(T.length) put(T,m.sign);
  if(part>=2){ const g=put([[at(GEO(5.3,.34,.12),0,PRO-.62,.47),[1,1,1]]],m.team); g.material=m.team; }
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

registerBuilding({ id:'fr-shop-gas', name:'Station-Service', role:'French fuel canopy, repair bays and shop · 4 × 4 tiles', dist:86, ty:7, seed:1171,

build(H){
  const {m,bb,mesh,shade,pick,block,at,cy,bg,GEO}=H, K=kit(H), F=faces(H);
  // service building core: solid except the open bay, which shows its lift and benches
  const o=bayHole(OPEN); block(SX0,SX1-.1,SZ0,o[0],0,E1,m.black); block(SX0,SX1-.1,o[1],STZ,0,E1,m.black); block(SX0,SX1-6.5,o[0],o[1],0,E1,m.black); block(SX1-6.5,SX1-.1,o[0],o[1],BH+.35,E1,m.black); block(SX0,SX1-.1,STZ,SZ1,0,E2,m.black);
  { const L=[],Q=[],z=BAYS[OPEN]; bb(L,SX1-6.5,SX1,0,.12,o[0],o[1],[150,150,146]); [[o[0]+.02,o[0]+.12],[o[1]-.12,o[1]-.02]].forEach(([a,b])=>bb(L,SX1-6.5,SX1-.1,.1,BH+.35,a,b,[214,216,214])); bb(L,SX1-6.6,SX1-6.5,.1,BH+.35,o[0],o[1],[200,204,204]);
    [z-1.55,z+1.55].forEach(q=>{ bb(L,SX1-3.6,SX1-3.1,.12,3.9,q-.25,q+.25,YL); bb(L,SX1-3.75,SX1-2.95,.12,.25,q-.4,q+.4,DK); bb(L,SX1-3.9,SX1-1.6,1.25,1.4,q-.2,q+.2,DK); }); bb(L,SX1-3.55,SX1-3.15,3.9,4.1,z-1.8,z+1.8,YL);
    bb(L,SX1-6.4,SX1-5.6,.12,1.6,z-1.4,z+.2,[200,60,44]); for(let k=0;k<4;k++) bb(L,SX1-5.62,SX1-5.55,.4+k*.3,.5+k*.3,z-1.3,z+.1,[60,60,60]); bb(L,SX1-6.4,SX1-5.8,.12,.9,z+.6,z+1.3,DK);
    bb(Q,SX1-5,SX1-1,BH+.2,BH+.3,z-.15,z+.15,LT); mesh(L); mesh(Q,m.sign); }
  walls(H); roofs(H);
  // eyebrow slab wrapping the shop's sunlit and shaded faces, with a thin red edge and lights
  { const L=[],Q=[]; bb(L,SX1,SX1+EBD,EB,EB+.32,STZ+.2,SZ1+EBD,W); bb(L,SX0+.2,SX1,EB,EB+.32,SZ1,SZ1+EBD,W); bb(L,SX1+EBD-.05,SX1+EBD+.08,EB-.06,EB+.38,STZ+.2,SZ1+EBD+.08,RD); bb(L,SX0+.2,SX1+EBD+.08,EB-.06,EB+.38,SZ1+EBD-.05,SZ1+EBD+.08,RD);
    for(let z=STZ+1;z<SZ1+1;z+=2.4) bb(Q,SX1+.8,SX1+1.4,EB-.04,EB,z,z+.6,LT); for(let x=SX0+1.2;x<SX1;x+=2.4) bb(Q,x,x+.6,EB-.04,EB,SZ1+.8,SZ1+1.4,LT); mesh(L); mesh(Q,m.sign); }
  columns(H); canopyTop(H); islands(H); priceSign(H,2); props(H);
  // tall red letters on the street edge of the canopy
  K.C.roofsign(F.CZp,(CX0+CX1)/2,CY1+.1,'STATION',{size:2.3,q:RD,back:.35,foot:.3});
},

// 1: slabs poured, column stubs, fuel tanks on cradles waiting to go in, pallets of panels
build1(H){
  const {m,bb,mesh,shade,pick,block,at,cy,steelframe,siteboard,PRIMER}=H, K=kit(H), L=[];
  block(SX0-.2,SX1+.2,SZ0-.2,SZ1+.2,0,.45,m.slab); K.tilesH(SX0,SX1,SZ0,SZ1,.45,{h:.06,w:2.3,d:1.5});
  steelframe(SX0+.3,SX1-.3,SZ0+.3,STZ,E1,{nx:3,nz:4,floors:1,upto:.3}); steelframe(SX0+.3,SX1-.3,STZ,SZ1-.3,E2,{nx:3,nz:2,floors:2,upto:.2});
  K.tilesH(CX0,CX1,CZ0,CZ1,0,{h:.15,w:2.3,d:1.5}); ISL.forEach(z=>{ COLX.forEach(x=>{ bb(L,x-.6,x+.6,.15,.5,z-.6,z+.6,[150,150,146]); bb(L,x-.3,x+.3,.5,2.4,z-.3,z+.3,shade(PRIMER[0],.2)); }); });
  // two fuel tanks on timber cradles beside an open pit
  bb(L,-14.6,-3.0,0,.12,-16,-12.4,[60,56,50]); bb(L,-14.2,-3.4,.02,.14,-15.6,-12.8,[34,32,30]);
  [-14.8,-12.2].forEach((z,k)=>{ const x0=-12.5+k*.6,x1=-5.0+k*.6; L.push([at(cy(1.05,1.05,x1-x0,16),(x0+x1)/2,1.25,z+1.2,0,0,Math.PI/2),shade([232,232,226],.05)]); [x0+.4,x1-.4].forEach(x=>bb(L,x-.3,x+.3,0,.6,z+.2,z+2.2,[176,132,80])); [x0,x1].forEach(x=>L.push([at(cy(1.08,1.08,.12,16),x,1.25,z+1.2,0,0,Math.PI/2),GRN[0]])); });
  for(let k=0;k<5;k++) bb(L,-.0+4,8.6,.45+k*.16,.6+k*.16,SZ1+1,SZ1+2.4,shade(pick(WHITE),.05)); for(let k=0;k<4;k++) bb(L,9.4,13,.45+k*.3,.7+k*.3,SZ1+1,SZ1+2.2,shade(PRIMER[k%3],.2));
  mesh(L); siteboard(SX1+1.4,-12,0);
},
// 2: full steel frames, canopy beams up, island curbs poured, sign posts standing, first enamel panels
build2(H){
  const {m,bb,mesh,shade,pick,block,steelframe,siteboard,scaffold,face,PRIMER}=H, K=kit(H), F=faces(H), L=[];
  block(SX0-.2,SX1+.2,SZ0-.2,SZ1+.2,0,.45,m.slab); K.tilesH(SX0,SX1,SZ0,SZ1,.45,{h:.06,w:2.3,d:1.5});
  steelframe(SX0+.3,SX1-.3,SZ0+.3,STZ,E1,{nx:3,nz:4,floors:1}); steelframe(SX0+.3,SX1-.3,STZ,SZ1-.3,E2,{nx:3,nz:2,floors:2}); K.C.roofframe(RFS(K.C)); K.C.roofframe(RFB(K.C));
  block(SX0+.4,SX1-.4,STZ+.2,SZ1-.5,5.3,5.6,m.deck); block(SX0+.4,SX1-.4,SZ0+.4,STZ,E1-.4,E1-.15,m.deck);
  K.C.wall(F.SXn,SZ0,SZ1,.45,2.6,'nbrick',{band:0}); K.C.wall(F.SZn,SX0,SX1,.45,2.6,'nbrick',{band:0}); K.course(F.SXp,SZ0+.05,STZ,.45,1.2,{cols:GRN,len:.6,h:.38,stag:.5,holes:BAYS.map((z,i)=>bayHole(i))});
  scaffold(F.SZp,SX0,SX1,7.6,.8);
  // canopy: columns full height, primed beam grid, no deck yet
  islands(H,{pumps:0}); columns(H,{clad:0});
  ISL.forEach(z=>bb(L,CX0+.2,CX1-.2,CY0,CY0+.4,z-.2,z+.2,shade(PRIMER[0],.2))); [CX0+.3,-8.5,CX1-.3].forEach(x=>bb(L,x-.2,x+.2,CY0+.35,CY0+.72,CZ0+.2,CZ1-.2,shade(PRIMER[1],.2))); [CZ0+.3,CZ1-.3].forEach(z=>bb(L,CX0+.2,CX1-.2,CY0+.35,CY0+.72,z-.2,z+.2,shade(PRIMER[2],.2)));
  ISL.forEach(z=>COLX.forEach(x=>bb(L,x-.25,x+.25,CY0-.2,CY0+.2,z-.25,z+.25,shade(PRIMER[0],.2))));
  for(let z=CZ0+1.5;z<CZ1;z+=1.75) bb(L,CX0+.2,CX1-.2,CY0+.72,CY0+.86,z-.07,z+.07,shade([176,120,80],.2)); mesh(L); priceSign(H,0); siteboard(SX1+1.4,-12,0);
},
// 3: closed in except one bay and the shop's sunlit glass; canopy decked with two fascia sides on; sign cabinet framed
build3(H){
  const {m,bb,mesh,shade,pick,block,siteboard,scaffold,steelframe}=H, K=kit(H), F=faces(H), L=[];
  block(SX0,SX1-.1,SZ0,SZ1,0,E1,m.black); block(SX0,SX1-.1,STZ,SZ1,E1,E2,m.black);
  walls(H,{openBays:[0,OPEN],glassX:0,fasciaX:0}); roofs(H,{part:0});
  { const B=bayHole(0); F.SXp.bx(B[0]+.3,B[1]-.3,.1,BH,-.1,.05,m.black); }
  F.SXp.bx(STZ+.5,SZ1-.5,.5,4.6,-.1,.05,m.black); K.course(F.SXp,STZ,SZ1,5.6,E2,{cols:[[170,168,162],[180,178,172]],h:1.5,len:2.3});
  scaffold(F.SXp,STZ-.2,SZ1+.2,E2-1.2,.95);
  islands(H,{pumps:0}); columns(H); canopyTop(H,{sides:['zp','zn'],lights:0,deck:.6});
  { const g=F.CXp; g.bx(CZ0,CZ1,CY0,CY1,-.3,0,m.dark); for(let z=CZ0+.6;z<CZ1;z+=2.4) g.bb(L,z-.15,z+.15,CY0,CY1,-.05,.15,[168,84,52]); }
  [[-10.2,9.5],[-6.8,1.5]].forEach(([x,z])=>{ for(let k=0;k<4;k++) bb(L,x-.7+k*.47,x-.62+k*.47,.45,2.6,z-.6,z+.6,[196,150,92]); bb(L,x-.75,x+.75,2.55,2.7,z-.65,z+.65,[196,150,92]); });
  mesh(L); priceSign(H,1); siteboard(SX1+1.4,-12,0);
},
// 1: hit hard: shop and bays burnt open, canopy collapsed onto the pumps at its far end, sign bent over
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,steelframe,trim,BURNT,cy,bg}=H, K=kit(H), F=faces(H), L=[];
  scorch(CX0,SX1+2,SZ0,CZ1);
  steelframe(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,E1,{nx:3,nz:6,floors:1,upto:.75,cols:[[84,70,62],[70,60,54]],brace:0});
  { const C=K.C,WB=[[150,146,136],[130,124,114],...BURNT]; C.brokenwall(F.SXp,SZ0,STZ,s=>s<-11?5.6:s<-6?3.4:5.0,{cols:C.burn(SIL),holes:BAYS.map(z=>[z-BW/2,z+BW/2,0,BH])}); const wh=(a,b,n)=>[...Array(n)].map((_,i)=>[a+(b-a)*i/n+.25,a+(b-a)*(i+1)/n-.25,.8,4.2]); C.brokenwall(F.SXp,STZ,SZ1,s=>6.8-Math.abs(s-4)*.5,{cols:WB,holes:wh(STZ+.3,SZ1-.3,4)}); C.brokenwall(F.SZp,SX0,SX1,s=>s<6?7.2:4.9,{cols:WB,holes:wh(SX0+.3,SX1-.3,5)}); C.brokenwall(K.flip(H.face('x',SX0+.45)),SZ0,STZ,s=>5.4,{cols:C.burn(SIL)}); broken(K.flip(H.face('x',SX0+.45)),STZ,SZ1,s=>8.0,{cols:WB}); C.brokenwall(K.flip(H.face('z',SZ0+.45)),SX0,SX1,s=>5.0,{cols:C.burn(SIL)});
    C.brokenroof({...RFB(C),y:E1-1.2,keep:.4,drop:2.2}); C.brokenroof({...RFS(C),y:E2-2.2,keep:.35,drop:3}); C.tilefall(SX0,SX1+1.6,SZ0,SZ1,34,'tile',1.2); C.cheminee(4.2,-9.4,0,9.4,{w:.95,d:1.7,pots:2,cols:WHITE,burnt:1}); }
  // the sunlit bay door hangs out of its frame
  { const g=GEO(.2,3.6,3.2),z=BAYS[0]; L.push([at(g,SX1+.75,1.7,z,0,0,-.42),shade([86,108,92],.1)]); }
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
  trim(F.CZp,CX0+2,-6,CY1-.6,.3);
  { const g=H.group(-8.4,1.05,CZ1-.1),A=[]; K.C.letters(A,H.face('z',0),0,0,'STATION',2.2,[150,44,36],{d0:0,d1:.3,weight:.2}); H.add(H.merge(A),m.any,0,0,0,g); g.rotation.set(-1.0,.12,.06); g.position.z=CZ1-1.3; }
  // toppled pumps and the bent sign
  [[-10,-6.5,1.2],[-7,1.6,-.9]].forEach(([x,z,t])=>{ const g=GEO(1.1,2.0,.8); g.rotateX(t>0?1.35:-1.35); g.rotateY(t); g.translate(x,.5,z+(t>0?1.1:-1.1)); L.push([g,shade([120,116,110],.2)]); });
  { const Q=[],G=GEO,put=(w,h,d,x,y,z,q)=>Q.push([at(G(w,h,d),x,y,z,0,0,0),q]); put(5.2,7,.6,0,3.5,0,[46,46,46]); for(let k=0;k<7;k++) for(let i=0;i<4;i++) if((i*3+k*5)%7) put(1.22,.94,.12,-1.95+i*1.3,.55+k,.36,shade(k<4?[84,104,90]:[166,162,152],.25)); const U=[]; const ad=(w,h,d,x,y,z,q)=>U.push([at(G(w,h,d),x,y,z),q]); ad(5.2,7.4,.6,0,3.7,0,[40,40,40]); for(let k=0;k<7;k++) for(let i=0;i<4;i++) if((i*5+k*3)%6) ad(1.22,.96,.12,-1.95+i*1.3,.55+k*1.03,.36,shade(k<4?[58,62,62]:[176,172,162],.25)); K.C.letters(U,H.face('z',.4),0,6.0,'N 7',1.4,[140,42,36],{d0:.02,d1:.16,weight:.2}); const M=new H.THREE.Matrix4().makeRotationX(.95).setPosition(0,6.8,.1); U.forEach(([g,q])=>{ g.applyMatrix4(M); Q.push([g,q]); }); const g=mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  mesh(L);
},
// 2: low heap: a strip of canopy fascia, a pump on its side and the stumps of the sign posts
destroyed2(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT}=H, K=kit(H), F=faces(H), L=[];
  scorch(CX0,SX1+2,SZ0,CZ1);
  broken(K.flip(H.face('x',SX0+.5)),SZ0,SZ1,s=>1.8); broken(K.flip(H.face('z',SZ0+.5)),SX0,SX1,s=>1.5); broken(F.SXp,SZ0,SZ1,s=>s>STZ?1.4:.8);
  rubble(SX0+.2,SX1-.2,SZ0+.2,SZ1-.2,1.9,190); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.3,150,{cols:[...BURNT,[150,150,146]]});
  ISL.forEach(z=>{ bb(L,IX0,IX1,0,.45,z-.95,z+.95,[110,106,100]); COLX.forEach(x=>bb(L,x-.34,x+.34,0,1.0+((x+z)%3+3)%3*.4,z-.34,z+.34,[58,56,54])); });
  { const g=GEO(12,1.6,.3); g.rotateX(-1.3); g.rotateY(.18); g.translate(-8.6,.55,5.8); L.push([g,[60,58,56]]); for(let i=0;i<8;i++){ const p=GEO(1.3,.5,.12); p.rotateX(-1.3); p.rotateY(.18); p.translate(-13+i*1.4,.85,5.0+i*.25); L.push([p,shade([150,146,134],.2)]); } }
  { const g=GEO(1.1,2.0,.8); g.rotateZ(Math.PI/2); g.translate(-9.4,.6,-2.4); L.push([g,[118,114,108]]); }
  { const Q=[]; [-1.5,1.5].forEach(x=>Q.push([at(GEO(.56,2.6,.56),x,1.3,0),[58,56,54]])); Q.push([at(GEO(5.2,.7,3.6),.4,.4,2.2,0,.2,0),[44,42,40]]); const g=mesh(Q); g.position.set(PX,0,PZ); g.rotation.y=Math.PI/4; }
  mesh(L);
}});
}
