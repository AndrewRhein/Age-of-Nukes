// Iranian advanced shipyard (ir-shipyard), 5 × 5 tiles: the same plan as `shipyard`. Kept: the huge building hall with its open end, a warship on
// the inclined slipway, the hammerhead crane over the slip, the outfitting block along the front, hull sections on cradles.
// Iranian: the boat is a two-hulled missile corvette in sand-grey with sea-green decks and a sloped tower. The hall is sand concrete with buttresses and
// giant pointed bays, merlons, and a pointed vault with turquoise ribs along the ridge; its open end is one huge tiled portal with the board کشتی سازی
// (shipbuilding). The outfitting block is buff brick: an arcade, deep pale bays, a small tiled gate and a round corner tower with merlons.
{
// ---------- shared by every state (metres) ----------
const HX0=-23, HX1=3.6, HZ0=-15, HZ1=4.6, PL=3.0, HE=25.5;     // building hall: plan, plinth height, eaves
const MZ0=-8.2, MZ1=-1.8, MH=2.8;                              // roof lantern along the ridge line
const DZ0=-10.4, DZ1=.4, DH=19.4, IX=-8;                     // hall door (z span, height) and depth of the lit bay inside
const AX0=-23, AX1=1.8, AZ0=4.6, AZ1=12.6, AE=12.4;           // outfitting block along the front
const SX1=23, SZ0=-14.4, SZ1=4.4, SY1=.5;                     // slipway: end, sides, height at the sea end
const SUBZ=-5.0, SR=3.4;                                      // warship: centre line, height of its axis over the cradles
const SLOPE=(PL-SY1)/(SX1-HX1), ANG=Math.atan(SLOPE);         // slipway fall
const PIV=[HX1+4.6,PL+1.5+SR-4.6*SLOPE,SUBZ];                 // warship axis origin, a little out of the door
const CRX=19.2, CRZ=-18.6, CRH=36, JZ0=-23.4, JZ1=2.4;        // hammerhead crane: tower, jib height and jib ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[190,182,158],[180,172,148],[200,192,168],[172,164,140],[194,186,162]], DECKQ=[[46,140,128],[38,126,116],[56,154,142]], REDH=[[150,64,48],[138,56,42],[160,74,56]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], YELS=[[224,162,40],[214,152,34],[232,172,50]], PALE=[[40,178,164],[28,160,148],[62,194,178]];
const SHEET=[[206,184,140],[196,174,130],[216,194,152],[186,164,120],[202,180,136]], CR=[[214,192,150],[204,182,140],[224,204,164]], DOORC=[34,164,150];   // sand concrete, pale cast concrete, shutters
const STW=[[214,190,146],[204,180,136],[224,202,160],[194,170,126]];
const COLX=[HX0+.6,-16.25,-9.55,-2.95,HX1-.6], BAYS=[[-21.7,-17],[-15.5,-10.3],[-8.8,-3.7],[-2.2,2.3]];                      // portal frames and the bays between them
const HROOF={kind:'flat',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,over:.42,p:1.1,merlons:{w:1.7,h:1.3}}, ANN={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1}, AROOF={kind:'flat',...ANN,y:AE,over:.35,p:.8,bh:.36,merlons:{w:1.5,h:1.1}};
const GATE=[-9.7,-4.5,0,5.2], ARX=-10.6, TWR=[AX1-1.5,AZ1-1.35,3.2,16.4], PZ=[-13.4,3.4], PTOP=30.4, PDP=2.2, ARW=11.8, ARH=20.8;   // workshop gate, end of the arcade, corner tower (x, z, radius, deck), tiled portal: z span, top, depth, its arch
const il=H=>{ if(!H.ilKit){ const C=H.ilKit=IR(H); HROOF.cols=C.CONCS; HROOF.merlons.cols=C.CONCS; } return H.ilKit; };
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
const flipF=F=>({ax:F.ax,p:F.p,sg:-1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// ---------- the warship: two slim hulls under a wide raked deck, a sloped tower with a pyramid mast, launch cells and a gun on the foredeck ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,7.0,13.4], KEEL=-3.3, UY=.2, DY=2.7;                    // stern, -, start of the bow taper, stem; keel, underside of the bridging deck, deck
const rad=x=>x>12?0:-KEEL;                                                 // depth of the keels under the axis, for the cradles
const bw=x=>x<SB[2]?4.6:4.6-1.5*Math.pow(Math.min(1,(x-SB[2])/(SB[3]-SB[2])),1.8), hw=x=>x<4?1.25:Math.max(.12,1.25*(1-Math.pow((x-4)/8.8,1.7))), hy=x=>x<8?KEEL:KEEL+2.0*Math.pow((x-8)/5.4,2), hz=x=>Math.min(3.15,bw(x)-1.1);
function warship(H,{x0=SB[0],x1=SB[3],sail=1,tiles=()=>1,cols=null,rings=0,burnt=0,group}={}){ const {THREE,add,m,merge,shade,pick,bg,at,cy,GEO}=H, g=group, L=[], C=[], S=[], G=[];
  const cf=(x,t,own)=>typeof cols==='function'?cols(x,t)||pick(own).map(v=>burnt?v*.74:v):cols?pick(cols):pick(own), ang={up:0,side:Math.PI/2};
  const put=(P,r,x,t,own,k=.05)=>{ quad(C,...P,r); if(tiles(x,x+1.4,t)) plate4(THREE,L,P,r,.06,shade(cf(x,t,own),.12),k); };
  const st=[]; for(let x=x0;x<x1-.05;x+=1.5) st.push([x,Math.min(x1,x+1.5)]);
  st.forEach(([a,b])=>{ // the two hulls: red under water, sand-grey above, inner and outer sides
    if(a<12.4) [-1,1].forEach(s=>{ const e=Math.min(b,12.7), p=(x,y,k)=>[x,Math.max(y,hy(x)),s*(hz(x)+k*hw(x)*(y<-2.4?.45:1))]; [-1,1].forEach(k=>[[KEEL,-2.4,REDH],[-2.4,-1.35,REDH],[-1.35,UY,TILE]].forEach(([y0,y1,q])=>put([p(a,y0,k),p(e,y0,k),p(e,y1,k),p(a,y1,k)],[0,0,s*k],a,ang.side,q))); put([p(a,KEEL,-1),p(e,KEEL,-1),p(e,KEEL,1),p(a,KEEL,1)],[0,-1,0],a,ang.side,REDH); });
    // bridging deck: raked sides, underside, deck
    const n=6; [-1,1].forEach(s=>[[UY,1.4],[1.4,DY]].forEach(([y0,y1])=>{ const q=(x,y)=>[x+(x>12.9?(y-DY)*.3:0),y,s*(bw(x)-.5*(1-(y-UY)/(DY-UY)))]; put([q(a,y0),q(b,y0),q(b,y1),q(a,y1)],[0,0,s],a,ang.side,TILE); }));
    for(let i=0;i<n;i++){ const f0=-1+2*i/n,f1=-1+2*(i+1)/n; put([[a,DY,f0*bw(a)],[b,DY,f0*bw(b)],[b,DY,f1*bw(b)],[a,DY,f1*bw(a)]],[0,1,0],a,ang.up,DECKQ); } quad(C,[a,UY,-bw(a)+.5],[b,UY,-bw(b)+.5],[b,UY,bw(b)-.5],[a,UY,bw(a)-.5],[0,-1,0]); });
  // both ends closed
  { const X=x1; for(let i=0;i<4;i++){ const f0=-1+i/2,f1=-1+(i+1)/2,w=bw(X),u=X>12.9?.75:0; put([[X-u,UY,f0*(w-.5)],[X-u,UY,f1*(w-.5)],[X,DY,f1*w],[X,DY,f0*w]],[1,0,0],X-1,ang.side,TILE); } quad(C,[x0,UY,-bw(x0)],[x0,UY,bw(x0)],[x0,DY,bw(x0)],[x0,DY,-bw(x0)],[-1,0,0]); [-1,1].forEach(s=>[[x0,-1],[Math.min(x1,12.7),1]].forEach(([x,e])=>quad(C,[x,hy(x),s*(hz(x)-hw(x))],[x,hy(x),s*(hz(x)+hw(x))],[x,UY,s*(hz(x)+hw(x))],[x,UY,s*(hz(x)-hw(x))],[e,0,0]))); }
  add(geo(THREE,C),burnt?m.rub:m.black,0,0,0,g);
  if(rings) rings.forEach(x=>[-1,1].forEach(s=>{ S.push([GEO(.35,DY-UY+.1,.2).translate(x,(DY+UY)/2,s*(bw(x)-.05)),PRIM[0]]); }));
  if(sail){ // sloped tower: four leaning faces in small plates, dark bridge band, pyramid mast
    const B=[-1.6,6.6,3.7], T=[.4,4.6,2.0], y0=DY, y1=DY+5.0, face4=(b,t,ya,yb,nx,ny,own)=>{ const c=(k,x,z)=>{ const f=(k-ya)/(yb-ya),X0=b[0]+(t[0]-b[0])*f,X1=b[1]+(t[1]-b[1])*f,Z=b[2]+(t[2]-b[2])*f; return [X0+(X1-X0)*x,k,-Z+2*Z*z]; }; for(let j=0;j<ny;j++){ const a=ya+(yb-ya)*j/ny,e=ya+(yb-ya)*(j+1)/ny; for(let i=0;i<nx;i++){ const p=i/nx,q=(i+1)/nx; [[0,-1],[1,1]].forEach(([z,s])=>put2([c(a,p,z),c(a,q,z),c(e,q,z),c(e,p,z)],[0,.3,s],p,own)); } for(let i=0;i<Math.max(2,nx-1);i++){ const n=Math.max(2,nx-1),p=i/n,q=(i+1)/n; [[0,-1],[1,1]].forEach(([x,s])=>put2([c(a,x,p),c(a,x,q),c(e,x,q),c(e,x,p)],[s,.3,0],p,own)); } } }, C2=[], put2=(P,r,x,own)=>{ quad(C2,...P,r); plate4(THREE,L,P,r,.07,shade(burnt?pick(BURNTQ):pick(own),.12),.04); }, BURNTQ=[[96,88,74],[74,66,56],[116,106,88]];
    face4(B,T,y0,y1,5,4,TILE); quad(C2,[T[0],y1,-T[2]],[T[1],y1,-T[2]],[T[1],y1,T[2]],[T[0],y1,T[2]],[0,1,0]); S.push([GEO(T[1]-T[0]+.2,.24,2*T[2]+.2).translate((T[0]+T[1])/2,y1+.1,0),burnt?[70,64,56]:DECKQ[1]]);
    face4([1.0,3.6,1.15],[1.7,2.7,.42],y1+.2,y1+4.6,2,3,TILE); add(geo(THREE,C2),burnt?m.rub:m.black,0,0,0,g);
    S.push([bg([2.2,y1+4.5,0],[2.2,y1+6.8,0],.1,.06,6),[214,206,184]]);
    if(!burnt){ S.push([new THREE.SphereGeometry(.75,12,8).translate(2.2,y1+4.9,0),[240,232,210]],[GEO(.3,.35,2.6).translate(2.2,y1+6.2,0),[214,206,184]]); // bridge band, raked with the faces
      const fx=y=>B[1]+(T[1]-B[1])*(y-y0)/(y1-y0),fz=y=>B[2]+(T[2]-B[2])*(y-y0)/(y1-y0),a=y0+3.05,b=y0+4.0; for(let i=0;i<5;i++){ const p=-.86+i*.344,q=p+.3; const P=[[fx(a)+.05,a,p*fz(a)],[fx(a)+.05,a,q*fz(a)],[fx(b)+.05,b,q*fz(b)],[fx(b)+.05,b,p*fz(b)]]; plate4(THREE,G,P,[1,.3,0],.14,i===3?[196,160,92]:[84,128,140],0); } [-1,1].forEach(s=>{ for(let i=0;i<4;i++){ const x=4.6-i*1.0; plate4(THREE,G,[[x,a,s*fz(a)],[x+.8,a,s*fz(a)],[x+.8,b,s*fz(b)],[x,b,s*fz(b)]],[0,.3,s],.14,i===2?[196,160,92]:[84,128,140],0); } });
      // launch cells and the gun on the foredeck, slanted missile boxes behind the tower
      for(let i=0;i<2;i++) for(let j=0;j<4;j++) S.push([GEO(.8,.34,.82).translate(7.6+i*.95,DY+.17,-1.5+j*1.0),shade(TILE[2],.1)]); S.push([at(cy(1.0,1.15,.4,14),10.9,DY+.2,0),[120,112,94]],[GEO(1.5,.95,1.3).translate(10.8,DY+.85,0),TILE[1]],[bg([11.4,DY+1.0,0],[13.6,DY+1.35,0],.13,.1,8),[96,90,78]]);
      [-3.6,-5.4].forEach((x,k)=>[-1,1].forEach(s=>{ for(let i=0;i<2;i++) S.push([GEO(.75,.75,3.4).rotateX(-s*.32).translate(x-i*.0,DY+1.1+i*.82,s*(k?.8:.8)),shade(k?DECKQ[0]:TILE[0],.1)]); }));
      [-1,1].forEach(s=>{ let p=null; for(let x=Math.max(x0,-9);x<=x1-.4;x+=1.5){ const q=[x,DY+.95,s*(bw(x)-.15)]; S.push([bg([x,DY,q[2]],q,.05,.05,4),[236,226,196]]); if(p) S.push([bg(p,q,.05,.05,4),[236,226,196]]); p=q; } }); } }
  if(S.length) add(merge(S),m.any,0,0,0,g); if(G.length) add(merge(G),m.sign,0,0,0,g);
  if(L.length) add(merge(L),m.any,0,0,0,g); }
const shipGroup=(H)=>{ const g=H.group(PIV[0],PIV[1],PIV[2]); g.rotation.z=-ANG; return g; };
// world height of the hull bottom at x, and of the slipway top at x
const subBottom=x=>{ const lx=(x-PIV[0])/Math.cos(ANG); if(lx>12) return -9; return PIV[1]-(x-PIV[0])*SLOPE-rad(lx)/Math.cos(ANG); };
const slipY=x=>x<=HX1?PL:PL-(x-HX1)*SLOPE;

// ---------- slipway: sloped concrete ramp, ground ways, cradles ----------
function slipway(H,{ways=1,cradles=1,steps=1,burnt=0}={}){ const {THREE,m,extrude,root,mesh,bb,shade,pick,CONC,BURNT,bg,c8,YEL,face,skin}=H, L=[], cols=burnt?BURNT:[[206,186,148],[196,176,138],[216,196,160],[186,166,128]];
  extrude([[HX1-.2,0],[SX1,0],[SX1,SY1],[HX1-.2,PL]],SZ1-SZ0,m.slab,(SZ0+SZ1)/2,root,0);
  // top: sloped concrete bays
  const n=Math.round((SX1-HX1)/2.4),k=Math.round((SZ1-SZ0)/2.3); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n,z0=SZ0+j*(SZ1-SZ0)/k,z1=z0+(SZ1-SZ0)/k; plate4(THREE,L,[[x0,slipY(x0),z0],[x1,slipY(x1),z0],[x1,slipY(x1),z1],[x0,slipY(x0),z1]],[0,1,0],.08,shade(pick(cols),.14),.02); }
  // sides: concrete panels following the slope
  [SZ1,SZ0].forEach((z,e)=>{ for(let i=0;i<n;i++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n; for(let y=0;y<slipY(x0)-.1;y+=1.5){ const ya=Math.min(slipY(x0),y+1.5),yb=Math.min(slipY(x1),y+1.5); if(yb<=y+.05) continue; plate4(THREE,L,[[x0,y,z],[x1,y,z],[x1,yb,z],[x0,ya,z]],[0,0,e?-1:1],.08,shade(pick(cols),.14),.03); } } });
  // sea end: stepped quay edge
  if(steps) for(let i=0;i<3;i++) bb(L,SX1-.2-i*.6,SX1+.2-i*.6,0,SY1*.35*(i+1)+.02,SZ0,SZ1,shade(pick(cols),.1));
  mesh(L);
  if(ways){ const W=[]; [SUBZ-2.6,SUBZ+2.6].forEach(z=>{ W.push([bg([HX1-.2,PL+.2,z],[SX1-.6,SY1+.2,z],.4,.4,4),[80,86,90]],[bg([HX1-.2,PL+.45,z],[SX1-.6,SY1+.45,z],.14,.14,4),[150,154,154]]); }); mesh(W); }
  if(cradles){ const Cr=[]; for(let x=HX1+1.8;x<SX1-1;x+=3.2){ const b=subBottom(x),y=slipY(x); if(b<y+.3) continue; [SUBZ-3.15,SUBZ+3.15].forEach(z=>bb(Cr,x-.45,x+.45,y+.2,b-.2,z-.5,z+.5,YEL)); bb(Cr,x-.5,x+.5,b-.7,b-.2,SUBZ-4.4,SUBZ+4.4,[222,160,38]); [SUBZ-3.15,SUBZ+3.15].forEach(z=>bb(Cr,x-.55,x+.55,b-.25,b+.02,z-1.1,z+1.1,[150,112,68])); } mesh(Cr); }
  // edge rails along both sides of the slip
  if(!burnt){ const R=[]; [SZ0+.2,SZ1-.2].forEach(z=>{ [.6,1.12].forEach(h=>R.push([bg([HX1+.3,PL+h,z],[SX1-.3,SY1+h,z],.055,.055,4),YEL])); for(let x=HX1+.3;x<=SX1-.2;x+=2.2) R.push([bg([x,slipY(x),z],[x,slipY(x)+1.12,z],.055,.055,4),YEL]); }); mesh(R); } }

// ---------- the building hall ----------
// buttresses outside both long walls (and a beam over the roof while building). y1 = height reached, beams 0 = columns only
function portals(H,{y1=HE+1.9,beams=1,cols=CR,which=COLX,foot=0}={}){ const {mesh,bb,shade,pick}=H,L=[]; which.forEach(x=>{ [[HZ1,1,x<AX1?AE:0],[HZ0,-1,x<1?13.2:0]].forEach(([z,e,yb])=>{ const y0=foot?0:yb,top=typeof y1==='function'?y1(x,e):y1; if(top<=y0) return; const n=Math.max(1,Math.round((top-y0)/2.4)); for(let k=0;k<n;k++){ const a=y0+(top-y0)*k/n,b=y0+(top-y0)*(k+1)/n; bb(L,x-.54,x+.54,a+.02,b-.02,e>0?z-.4:z-1.15,e>0?z+1.15:z+.4,shade(pick(cols),.07)); } }); if(beams){ const n=8,z0=HZ0-1.15,z1=HZ1+1.15; for(let k=0;k<n;k++) bb(L,x-.54,x+.54,HE+.85,HE+1.95,z0+(z1-z0)*k/n+.02,z0+(z1-z0)*(k+1)/n-.02,shade(pick(cols),.07)); } }); mesh(L); }
function plinth(H){ const C=il(H),{face}=H; H.block(HX0,HX1,HZ0,HZ1,0,PL,H.m.slab); C.wall(face('x',HX1),HZ0,HZ1,.05,PL,'base',{holes:[[DZ0,DZ1,0,PL+.1]]}); C.wall(face('z',HZ1),HX0,HX1,.05,PL,'base',{}); C.wall(flipF(face('x',HX0)),HZ0,HZ1,.05,PL,'conc',{}); C.wall(flipF(face('z',HZ0)),HX0,HX1,.05,PL,'conc',{}); }
function hall(H,{roofDone=1,doorWall=1}={}){ const C=il(H),{m,block,face,glaze,mesh,bb,shade,pick,unit,pipe,hazard}=H, FX=face('x',HX1), FZ=face('z',HZ1), W=[232,230,222], DK=[52,60,66], LT=[255,226,160], SK={cols:SHEET,len:1.35,h:1.75};
  plinth(H);
  // solid hall behind the lit bay, walls around the bay
  block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,HZ0+.1,DZ0,PL,HE,m.clad); block(IX,HX1,DZ1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,DZ0,DZ1,DH+1.4,HE,m.clad);
  // the bay inside: lit floor, back wall, crane rails and lamps under the roof
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS));
  { const Q=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(Q,x-.6,x+.6,DH+.9,DH+1.42,z-.3,z+.3,LT)); mesh(Q,m.lamp); }
  // long wall: one giant pointed bay between every two buttresses
  const top=HE-.1, L=[], P=BAYS.map(([a,b])=>[(a+b)/2,AE+1.7]); C.archwins(FZ,P,4.1,8.6,{warm:.2,nx:4,ny:5}); C.wall(FZ,HX0,HX1,PL,top,'conc',{holes:C.archholes(P,4.1,8.6)}); C.frieze(FZ,HX0,HX1,HE-1.15,{h:1.3,d:.35,size:1.3});
  C.wall(flipF(face('x',HX0)),HZ0,HZ1,PL,top,'conc',{k:1.2}); C.wall(flipF(face('z',HZ0)),HX0,HX1,PL,top,'conc',{k:1.2});
  if(doorWall){ // the open end: one huge tiled portal, higher than the hall
    const hs=[[PZ[0]+.1,PZ[1]-.1,0,60]]; C.wall(FX,HZ0,HZ1,PL,top,'conc',{holes:hs}); hallPortal(H,typeof doorWall==='object'?doorWall:{merlons:1,team:1}); if(doorWall===1) C.hsign(face('x',HX1+PDP+.1),SUBZ+1.0,25.0,'کشتی سازی',{size:2.05,pad:.4});
    [[SUBZ-ARW/2-.95,SUBZ-ARW/2-.1],[SUBZ+ARW/2+.1,SUBZ+ARW/2+.95]].forEach(([a,b])=>hazard(face('x',HX1+PDP),a,b,PL,PL+7,-.05,.42,1)); }
  if(roofDone){ const y=C.seamroof(HROOF).top; portals(H,{beams:0,y1:HE-2.2});
    // the ridge lantern as a pointed vault with turquoise ribs and a glazed end, coolers beside it
    const lx0=HX0+2,lx1=HX1-1.6; block(lx0,lx1,MZ0-1.2,MZ1+1.2,y,y+1.4,m.black); C.wall(face('z',MZ1+1.2),lx0,lx1,y,y+1.5,'trav',{}); C.wall(face('x',lx1),MZ0-1.2,MZ1+1.2,y,y+1.5,'trav',{}); C.barrel(lx0,lx1,MZ0-1.2,MZ1+1.2,y+1.4,{ax:'x',h:4.4,kind:'trav',pattern:'ribs',ends:'tile'});
    BAYS.slice(0,3).forEach(([a,b])=>C.evapcoolers((a+b)/2,1.9,y,{n:2,ax:'x',k:1.45})); BAYS.forEach(([a,b],i)=>C.evapcoolers((a+b)/2,HZ0+2.4,y,{n:2,ax:'x',k:1.45})); }
  else portals(H,{y1:HE-2.2,beams:0});
  // stair up the plinth to a staff door on the sunny end, lamps, downpipes
  const Q=[]; if(doorWall) [PZ[0]+.9,PZ[1]-.9].forEach(s=>{ const F=face('x',HX1+PDP); F.bb(L,s-.45,s+.45,DH-9,DH-8.65,0,1,DK); F.bb(Q,s-.36,s+.36,DH-9.1,DH-9.0,.12,.94,LT); });
  mesh(L); mesh(Q,m.sign); }

const hallPortal=(H,o={})=>il(H).iwan(H.face('x',HX1),SUBZ,PZ[1]-PZ[0],PTOP,{d:PDP,bk:1.4,yb:HE+1.4,b:1.5,aw:ARW,ah:ARH,open:1,kind:'conc',...o});
// ---------- outfitting block along the front: brick, an arcade, deep pale bays above it, a small tiled gate, round corner tower ----------
function annexWalls(H,{glass=1,y1=AE,raw=0}={}){ const C=il(H),{face,m,block}=H,FZ=face('z',AZ1),FI=face('z',AZ1-1.1),FX=face('x',AX1),o=raw?{cols:C.RAW}:{}, WX=[[6.6,1.4],[6.6,6.6]], UPR=[5.9,AE-1.5];
  block(AX0,AX1,AZ0,AZ1-1.1,0,y1,m.black); C.wall(FI,AX0,ARX,.02,5.2,'buff',o); C.arcade(FI,AX0,ARX,4,.02,Math.min(y1,5.9)-.04,{d:1.1,pier:.8,ah:4.9,cols:raw?C.RAW:C.TRAV,ring:raw?C.RAW:C.CREAM,tile:raw?0:1,band:0,back:glass?'glass':'dark',warm:.4,kind:raw?C.RAW:'buff'}); const full=y1>8, hx=C.archholes(full?WX:[],1.7,3.4); if(full) block(AX0+.02,AX1-.02,AZ1-1.2,AZ1-.02,5.6,y1,m.black); C.archwins(FX,full?WX:[],1.7,3.4,{glass,warm:.3}); C.wall(FX,AZ0,AZ1,.02,y1,'buff',{...o,holes:hx}); C.wall(flipF(face('x',AX0)),AZ0,AZ1,.02,y1,'buff',{...o,k:1.2}); C.iwan(FZ,(GATE[0]+GATE[1])/2,7.2,Math.min(y1,10.6),{d:.7,bk:1,yb:1,b:.8,aw:5.2,ah:raw?4.0:6.6,open:1,merlons:0,...(raw?{part:'frame'}:{})}); if(!full) return;
  C.eggcrate(FZ,AX0,ARX,...UPR,{nx:5,ny:1,d:.8,t:.55,cols:C.TRAV,glass,warm:.3,sill:.12}); C.wall(FZ,AX0,AX1,UPR[1],AE,'buff',{glaze:0}); C.wall(FZ,ARX,AX1,.02,UPR[1],'buff',{holes:[[GATE[0]-1,GATE[1]+1,0,10.5]]}); C.frieze(FZ,AX0,ARX,AE-.75,{h:.95,d:.3,size:.95}); }
const cornertower=(H,part='done',h=TWR[3])=>il(H).roundtower(TWR[0],TWR[1],TWR[2],h,{kind:'buff',taper:.93,part,full:TWR[3],band:part==='done',tile:part==='done',merlons:1,p:.8,...(part==='frame'?{cols:il(H).RAW}:{})});
function annex(H,{done=1}={}){ const C=il(H),{face,shutter,hazard,mesh}=H,FZ=face('z',AZ1); annexWalls(H);
  shutter(face('z',AZ1-.9),GATE[0],GATE[1],.1,4.4,DOORC); hazard(face('z',AZ1+.7),GATE[0]-.55,GATE[0]-.02,0,4,0,.4,1); hazard(face('z',AZ1+.7),GATE[1]+.02,GATE[1]+.55,0,4,0,.4,1);
  const y=C.seamroof(AROOF).top; if(done){ C.evapcoolers(-19.6,9.4,y,{n:3,ax:'x',k:1.5}); C.evapcoolers(-11.6,9.4,y,{n:2,ax:'x',k:1.5}); C.watertanks(-6.6,8.6,y,{n:2,k:1.35,ax:'x'}); } cornertower(H,done?'done':'frame',done?TWR[3]:12.8); }

// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(typeof cols==='function'?cols(k,n):cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: plated tower, slewing deck, deep yellow truss jib with a king post and stays ----------
function crane(H,{tower=1,jib=1,hook=1}={}){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=1.4+(CRH-1.4)*tower;
  bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[206,184,142]); tube(H,L,[CRX,1.4,CRZ],[CRX,top,CRZ],[2.7,2.7],[2.7-.7*tower,2.7-.7*tower],'y',(k,n)=>k%6===5?PALE:STW,{seg:1.75,col:1.35});
  // caged ladder and rest platforms on the sunny face
  { const x=CRX+2.7,z0=CRZ-.6,z1=CRZ+.6; for(let y=2;y<top-1;y+=.6) L.push([new THREE.BoxGeometry(.12,.08,1.2).translate(x+.5,y,CRZ),[60,64,66]]); [z0,z1].forEach(z=>L.push([bg([x+.5,1.4,z],[x+.25,top,z],.05,.05,4),[60,64,66]])); for(let y=7;y<top-2;y+=7) bb(L,x-.1,x+1.4,y,y+.15,z0-.6,z1+.6,YEL); }
  if(tower>=1){ const y=CRH; bb(L,CRX-2.4,CRX+2.4,y,y+.5,CRZ-2.4,CRZ+2.4,[96,104,108]); c8(L,CRX,y+.5,CRZ,2.4,.6,[60,64,66],20); bb(L,CRX-2.8,CRX+2.8,y+1.1,y+1.6,CRZ-3.2,CRZ+3.2,[110,116,120]);
    bb(L,CRX+1.8,CRX+3.7,y-2.3,y+.1,CRZ+1.0,CRZ+2.8,[238,226,196]); bb(L,CRX+3.7,CRX+3.82,y-1.9,y-.5,CRZ+1.2,CRZ+2.6,[84,128,140]); bb(L,CRX+2.0,CRX+3.7,y-1.9,y-.5,CRZ+2.8,CRZ+2.92,[84,128,140]); }
  mesh(L); if(tower>=1) trim(face('x',CRX+2.05),CRZ-2.05,CRZ+2.05,CRH-3.2,.12);
  if(jib&&tower>=1){ const J=[],T=[],y0=CRH+1.6,y1=CRH+6.2,hw=1.8,Y=YELS, n0=H.root.children.length;
    [[-hw,y0],[hw,y0],[-hw,y1],[hw,y1]].forEach(([dx,y])=>J.push([bg([CRX+dx,y,JZ0],[CRX+dx,y,JZ1],.26,.26,4),shade(Y[0],.06)]));
    for(let z=JZ0,k=0;z<JZ1-.1;z+=2.3,k++){ const z2=Math.min(JZ1,z+2.3); [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,k%2?y0:y1,z],[CRX+dx,k%2?y1:y0,z2],.13,.13,4),shade(Y[1],.06)],[bg([CRX+dx,y0,z],[CRX+dx,y1,z],.13,.13,4),shade(Y[1],.06)])); J.push([bg([CRX-hw,y1,z],[CRX+hw,y1,z2],.1,.1,4),Y[2]],[bg([CRX-hw,y0,z],[CRX+hw,y0,z],.1,.1,4),Y[2]],[bg([CRX-hw,y1,z],[CRX+hw,y1,z],.1,.1,4),Y[2]]); }
    [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,y0,JZ1],[CRX+dx,y1,JZ1],.13,.13,4),Y[1]]));
    // king post over the tower and stays to both ends
    const kp=[CRX,y1+7.5,CRZ]; [[-hw,-1.4],[hw,-1.4],[-hw,1.4],[hw,1.4]].forEach(([dx,dz])=>J.push([bg([CRX+dx*.8,y1,CRZ+dz],kp,.2,.16,4),Y[0]])); [JZ0+.4,JZ1-.2,(CRZ+JZ1)/2].forEach(z=>[-.5,.5].forEach(o=>J.push([bg([CRX+o,kp[1]-.2,kp[2]],[CRX+o*3,y1+.1,z],.07,.07,4),[60,60,60]]))); add(new THREE.SphereGeometry(.34,8,6),m.lamp,kp[0],kp[1]+.3,kp[2]);
    // walkway, machinery house and counterweight at the back end
    bb(J,CRX-hw-.2,CRX+hw+.2,y1+.26,y1+.38,JZ0+4.6,JZ1,[150,154,154]); [-hw,hw].forEach(dx=>[.6,1.1].forEach(h=>J.push([bg([CRX+dx,y1+.38+h,JZ0+4.6],[CRX+dx,y1+.38+h,JZ1],.05,.05,4),YEL])));
    for(let i=0;i<4;i++) for(let k=0;k<3;k++) bb(J,CRX-2.5+(k===1?.0:0),CRX+2.5,y0-.6+i*1.95+.02,y0+1.33+i*1.95,JZ0+k*1.53+.02,JZ0+(k+1)*1.53-.02,shade(i===2?PALE[0]:pick(STW),.1)); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[210,184,136]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); if(hook){ [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// ---------- pipe and module shop leaning on the back of the hall ----------
function backShop(H,{done=1}={}){ const C=il(H),{m,block,face,mesh,shade,pick,shutter,hazard}=H, X0=-23,X1=1,Z0=-23,Z1=HZ0,E=13.2, FX=face('x',X1), dr=[[Z0+3.6,.02]], B=flipF(face('z',Z0));
  block(X0,X1,Z0,Z1,0,E,m.black); C.archwins(FX,dr,4.8,8.6,{fill:'dark',sill:0,rw:.5}); C.wall(FX,Z0,Z1,2.0,E-.1,'conc',{holes:C.archholes(dr,4.8,8.6)}); C.wall(FX,Z0,Z1,.02,2.0,'base',{holes:C.archholes(dr,4.8,8.6)}); shutter(FX,Z0+1.3,Z0+5.9,.1,5.4,DOORC); hazard(FX,Z0+.6,Z0+1.15,0,5,0,.5,1); hazard(FX,Z0+6.05,Z0+6.6,0,5,0,.5,1); C.frieze(FX,Z0,Z1,E-1.0,{h:1.1,d:.3,size:1.1});
  C.wall(B,X0,X1,.02,E-.1,'conc',{k:1.2}); C.wall(flipF(face('x',X0)),Z0,Z1,.02,E-.1,'conc',{k:1.2});
  const y=C.flatroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,over:.35,p:.8,merlons:{w:1.5,h:1.1}}).top; if(done){ C.evapcoolers(-3.2,-19,y,{n:2,k:1.5}); C.skydome(-8.4,-19,y,2.4,{cols:'brick'}); C.skydome(-14.4,-19,y,2.4,{cols:'brick'}); } }

// hull sections waiting in the yard: slices of the two-hulled ship on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m,block}=H, L=[], w=r*1.02, n=Math.round(len/1.35), y0=1.0, y1=4.0, y2=6.7; [-1,1].forEach(s=>{ const zc=z+s*(w-1.15); block(x+.05,x+len-.05,zc-1.0,zc+1.0,y0+.1,y1+.1,m.dark); }); block(x+.05,x+len-.05,z-w+.05,z+w-.05,y1,y2-.05,m.dark);
  for(let i=0;i<n;i++){ const a=x+len*i/n+.03,b=x+len*(i+1)/n-.03; [-1,1].forEach(s=>{ const zc=z+s*(w-1.15); for(let j=0;j<2;j++) [-1,1].forEach(k=>bb(L,a,b,y0+j*1.5+.03,y0+(j+1)*1.5-.03,zc+k*1.02-.07,zc+k*1.02+.07,shade(pick(j?q:REDH),.12))); for(let j=0;j<2;j++) bb(L,a,b,y1+j*1.35+.03,y1+(j+1)*1.35-.03,z+s*w-.07,z+s*w+.07,shade(pick(q),.12)); }); for(let k=0;k<5;k++) bb(L,a,b,y2-.06,y2+.08,z-w+2*w*k/5+.03,z-w+2*w*(k+1)/5-.03,shade(pick(q===PRIM?PRIM:DECKQ),.1)); }
  // open end: frames and stiffeners
  [-1,1].forEach(s=>{ const zc=z+s*(w-1.15); [y0+.1,2.4,y1-.1].forEach(y=>bb(L,x+len-.1,x+len+.08,y,y+.22,zc-1.0,zc+1.0,shade(q[0],.1))); [-1,0,1].forEach(o=>bb(L,x+len-.1,x+len+.08,y0,y1,zc+o*.95-.1,zc+o*.95+.1,shade(q[0],.1))); }); [y1,5.3,y2-.2].forEach(y=>bb(L,x+len-.1,x+len+.08,y,y+.25,z-w,z+w,shade(q[0],.1))); for(let k=0;k<=5;k++) bb(L,x+len-.1,x+len+.08,y1,y2,z-w+2*w*k/5-.1,z-w+2*w*k/5+.1,shade(q[0],.1));
  [x+.6,x+len-.6].forEach(cx=>bb(L,cx-.45,cx+.45,0,1.0,z-w,z+w,[222,160,38])); mesh(L); }

registerBuilding({ id:'ir-shipyard', name:'Iranian Advanced Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,BLU,RED,face}=H;
  hall(H); annex(H); backShop(H); slipway(H);
  const g=shipGroup(H); warship(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.2,9.4,4.0,{q:PRIM,r:3.4}); hullRing(H,11.4,9.4,3.6,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[202,168,112],0); H.cont(19.4,2.75,11.1,[40,150,140],0);
  { const P=[]; drum(P,21.6,8.4,BLU); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,BLU); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
},

// 1: plinth and slipway poured, crane foundation and first tower section, hull rings delivered
build1(H){
  const {m,block,mesh,bb,shade,pick,siteboard,steelframe,lattice,PRIMER,YEL,face,skin,CONC}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  plinth(H);
  { const L=[]; COLX.forEach((x,i)=>[HZ0-.4,HZ1+.4].forEach((z,e)=>{ if(e&&x<AX1) bb(L,x-.54,x+.54,0,2+i*.7,HZ1-.4,HZ1+1.15,shade(pick(CR),.1)); bb(L,x-.5,x+.5,PL,PL+1.2+(i%3)*.8,e?HZ1-1.3:HZ0+.2,e?HZ1-.3:HZ0+1.2,shade(pick(CR),.1)); })); for(let x=HX0+1;x<HX1-1;x+=6.4) for(let z=HZ0+1;z<HZ1-1;z+=6.6) bb(L,x-.06,x+.06,PL,PL+1.4,z-.06,z+.06,[132,80,56]); mesh(L); }
  { const C=il(H); C.solid(ANN,0,.5,m.slab); C.cframe({x0:AX0+.4,x1:ARX,z0:AZ0+1.6,z1:AZ1-.5},[4.4],{y0:.5,nx:4,nz:2,upto:.7}); cornertower(H,'frame',3.4); [[PZ[0],SUBZ-ARW/2],[SUBZ+ARW/2,PZ[1]]].forEach(([a,b])=>{ block(HX1-1,HX1+PDP-.1,a+.05,b-.05,0,6.2,m.black); C.wall(face('x',HX1+PDP),a,b,.5,6.3,'buff',{cols:C.RAW}); C.wall(face('z',b),HX1-1,HX1+PDP,.5,6.3,'buff',{cols:C.RAW}); }); }
  slipway(H,{ways:0,cradles:0});
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); tube(H,L,[CRX,1.4,CRZ],[CRX,5.0,CRZ],[2.7,2.7],[2.62,2.62],'y',PALE,{seg:1.75,col:1.35}); for(let i=0;i<6;i++) bb(L,14,21,.1+(i>>1)*.4,.42+(i>>1)*.4,8.6+(i%2)*.8,9.2+(i%2)*.8,shade(PRIMER[0],.3)); mesh(L); }
  hullRing(H,13.2,13.4,4.4,{q:PRIM});
  siteboard(22.4,8.6,0);
},

// 2: the hall's portal frames stand full height with the plinth panels on, the annex framed, the crane tower up, the first boat rings inside
build2(H){
  const {m,block,face,skin,CONC,mesh,bb,shade,pick,siteboard,steelframe,scaffold}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  plinth(H);
  { const L=[],X=COLX,c=()=>shade(pick(CR),.12); X.forEach(x=>{ [HZ0+.2,HZ1-.2].forEach(z=>{ for(let y=PL;y<HE;y+=2.5) bb(L,x-.6,x+.6,y+.02,Math.min(HE,y+2.5)-.02,z-.6,z+.6,c()); }); for(let k=0;k<6;k++) bb(L,x-.6,x+.6,HE-1.1,HE,HZ0-.4+k*3.4+.02,HZ0-.4+(k+1)*3.4-.02,c()); [HZ0,HZ1].forEach(z=>[-.4,0,.4].forEach(o=>bb(L,x+o-.05,x+o+.05,HE,HE+1.3,z-.05,z+.05,[104,78,62]))); }); [HZ0+.4,HZ1-.4].forEach(z=>{ [PL+8,PL+16,HE-.6].forEach(y=>bb(L,HX0+.4,HX1-.4,y-.3,y,z-.2,z+.2,c())); }); [PL+8,PL+16].forEach(y=>bb(L,HX1-.6,HX1-.2,y-.3,y,HZ0,HZ1,c()));
    for(let i=0;i<X.length-1;i++){ L.push([H.bg([X[i],PL+.3,HZ1-.4],[X[i+1],HE-1.2,HZ1-.4],.12,.12,4),c()]); } mesh(L); }
  scaffold(face('z',HZ1),HX0+.4,-6,10); annexWalls(H,{y1:5.9,glass:0,raw:1}); { const C=il(H); C.cframe({x0:AX0+.4,x1:AX1-5.6,z0:AZ0+1.6,z1:AZ1-.8},[AE-.4],{y0:5.8,nx:5,nz:2}); cornertower(H,'frame',9); hallPortal(H,{part:'frame'}); C.roofframe({kind:'vault',x0:HX0+2,x1:HX1-1.6,z0:MZ0-1.2,z1:MZ1+1.2,y:HE+.2,ax:'x',n:1,h:4.4,part:.3}); }
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-12.4,PL+1.5+SR,SUBZ); warship(H,{group:g,x0:-6,x1:6,sail:0,cols:PRIM}); { const L=[]; [-7,-4,-1].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-4.2,SUBZ+4.2,[222,160,38])); mesh(L); }
  crane(H,{jib:0});
  siteboard(22.4,8.6,0);
},

// 3: hall clad except the door end, roof half on; annex closed; crane complete; the ship joined but its tower and bow paint missing, half inside
build3(H){
  const {m,block,face,skin,CONC,glaze,mesh,bb,shade,pick,siteboard,steelframe,scaffold,posts,trim,flat,unit}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  hall(H,{roofDone:0,doorWall:{tiled:.5}});
  { const C=il(H); C.roofframe({...HROOF,merlons:0,part:.6,ax:'x'}); C.roofframe({kind:'vault',x0:HX0+2,x1:HX1-1.6,z0:MZ0-1.2,z1:MZ1+1.2,y:HE+1.2,ax:'x',n:1,h:4.4,part:.75}); }
  scaffold(face('x',HX1+PDP),SUBZ+ARW/2+.1,PZ[1]+.2,PTOP-3,.3); scaffold(face('x',HX1+PDP),PZ[0]-.2,SUBZ-ARW/2-.1,PTOP-3,.3); annex(H,{done:0}); scaffold(face('z',AZ1),-6,AX1,AE-1);
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-7.4,PL+1.5+SR,SUBZ); warship(H,{group:g,x0:-10,x1:SB[3],sail:0,cols:(a)=>a<4?0:pick(PRIM),rings:[-1,4]}); { const L=[]; [-10,-6,-2].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-4.2,SUBZ+4.2,[222,160,38])); mesh(L); }
  crane(H,{hook:0});
  siteboard(22.4,8.6,0);
},

// 1: just hit: the hall roof gone and walls torn, the ship burnt with its tower standing, the crane jib down across the slip
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,lattice}=H;
  const C=il(H), BS=C.soot(C.CONCS), BW=C.soot(CR), FZH=face('z',HZ1); scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab);
  steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:5,nz:4,floors:3,upto:.62,cols:[[104,98,88],[84,79,71]],brace:0});
  { const P=[[(BAYS[0][0]+BAYS[0][1])/2,AE+1.7],[(BAYS[1][0]+BAYS[1][1])/2,AE+1.7]],o={kind:'conc',y0:PL}; C.archwins(FZH,P,4.1,8.6,{glass:0,burnt:1}); C.brokenwall(FZH,HX0,HX1,s=>s<-10?HE-1.2-Math.abs(s+18)*.25:15-Math.abs(s+4)*.5,{...o,holes:C.archholes(P,4.1,8.6)}); C.brokenwall(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>HE*.85+Math.sin(s)*.8,o); C.brokenwall(flipF(face('z',HZ0+.6)),HX0,HX1,s=>HE*.86-Math.max(0,s)*.4,o); hallPortal(H,{part:'broken'}); C.sherds(HX1+PDP,HX1+9,HZ0+1,HZ1,60,{h:PL+.4,k:1.5}); C.barrel(HX0+2,-9,MZ0-1.2,MZ1+1.2,HE*.72,{ax:'x',h:4.4,kind:'trav',part:'broken'}); }
  portals(H,{beams:0,foot:1,cols:BW,y1:(x,e)=>e>0?[21,18.5,23,16,14][COLX.indexOf(x)]:HE*.8}); C.brokenroof({...HROOF,merlons:0,x1:-7,y:HE*.62,keep:.5,drop:8}); C.evapcoolers(-19.4,1.0,HE*.62+.1,{n:2,k:1.4,burnt:1}); { const L=[],p=[[COLX[1],17.6,HZ1+.4],[COLX[1]+1.2,PL+1,HZ0+7]],q=[[COLX[3],15.4,HZ0+1],[COLX[3]-1,PL+1.4,HZ1-2]]; [p,q].forEach(([a,b])=>{ for(let k=0;k<6;k++) C.beam(L,a.map((v,i)=>v+(b[i]-v)*k/6),a.map((v,i)=>v+(b[i]-v)*(k+.96)/6),1.1,1.1,shade(pick(BW),.12)); }); mesh(L); }
  rubble(HX0+1,HX1-1,HZ0+1,HZ1-1,4.4,240,{ember:.1,cols:C.HEAP});
  C.solid(ANN,0,.4,m.slab); { const FI=face('z',AZ1-1.1),FZ=face('z',AZ1),P=[[-20.4,5.9],[-17.8,5.9]]; C.arcade(FI,AX0,-13.7,3,.02,5.9,{d:1.1,pier:.8,ah:4.9,cols:C.soot(C.TRAV),back:'dark',burnt:1}); C.archwins(FZ,P,1.9,4,{glass:0,burnt:1}); C.brokenwall(FZ,AX0,-13.7,s=>12-Math.max(0,s+18)*.9,{y0:5.9,holes:C.archholes(P,1.9,4)}); C.iwan(FZ,(GATE[0]+GATE[1])/2,7.2,10.6,{d:.7,bk:1,yb:1,b:.8,aw:5.2,ah:6.6,open:1,part:'broken'}); C.brokenwall(face('x',AX1),AZ0,AZ1-3.2,s=>5.4); cornertower(H,'broken',12.6); steelframe(AX0+.8,AX1-6,AZ0+1,AZ1-1.8,9,{nx:5,nz:2,floors:2,cols:[[112,92,66],[92,74,54]],brace:0}); C.brokenroof({...AROOF,merlons:0,x1:-8,y:8.4,keep:.45,drop:8}); } broken(flipF(face('z',AZ0+.4)),AX0,AX1,s=>AE*.7,{cols:BW});  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.4,110,{ember:.1,cols:C.HEAP});
  slipway(H,{burnt:1});
  const g=shipGroup(H); warship(H,{group:g,x0:-8,cols:(a)=>a>-4&&a<3?pick(BURNT):0,burnt:1,tiles:(a,b,t)=>!(a>-3&&a<2&&Math.cos(t)>.2)});
  // the crane: tower stands, the jib broke off and lies across the slip
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[120,118,112]); tube(H,L,[CRX,1.4,CRZ],[CRX,CRH*.8,CRZ],[2.7,2.7],[2.14,2.14],'y',[[150,130,96],[120,102,74],[44,108,100]],{seg:1.75,col:1.35}); H.broken(H.face('x',CRX+2.2),CRZ-2.2,CRZ+2.2,s=>CRH*.8+1.5+Math.sin(s*2)*1.2,{t:.3});
    const A=[CRX-1,CRH*.78,CRZ+1],B=[SX1-2.4,1.2,SZ1+1.4]; [[-1.4,0],[1.4,0],[-1.4,3],[1.4,3]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy*.8,A[2]],[B[0]+dx,B[1]+dy,B[2]],.22,.22,4),[150,112,40]])); for(let i=0;i<10;i++){ const t0=i/10,t1=(i+1)/10,p=t=>A.map((v,k)=>v+(B[k]-v)*t); const a=p(t0),b=p(t1); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-1.4,b[1]+3,b[2]],.12,.12,4),[140,104,38]],[bg([a[0]+1.4,a[1],a[2]],[b[0]+1.4,b[1]+3,b[2]],.12,.12,4),[140,104,38]]); }
    mesh(L); }
},

// 2: low heap: hall plinth with burnt stumps, the boat's broken bow on the slip, the crane jib lying across it
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,at,GEO,R,J}=H;
  const C=il(H), BS=C.soot(C.CONCS), BW=C.soot(CR), FZH=face('z',HZ1); scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); block(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,PL,PL+.12,m.rub);
  { const o={kind:'conc',y0:PL}; C.brokenwall(FZH,HX0,HX1,s=>PL+2.2+Math.sin(s*.7)*1.6,o); C.brokenwall(flipF(face('z',HZ0+.6)),HX0,HX1,s=>PL+2.8+Math.sin(s*.5),o); C.brokenwall(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>PL+2.4,o); [[PZ[0],SUBZ-ARW/2,8.6],[SUBZ+ARW/2,PZ[1],6.0]].forEach(([a,b,h])=>{ block(HX1-1,HX1+PDP-.1,a+.05,b-.05,0,h-1.6,m.dark); C.brokenwall(face('x',HX1+PDP),a,b,s=>h,{kind:'tile',pat:'star',t:.5,rough:.8}); C.brokenwall(face('z',b),HX1-1,HX1+PDP,s=>h-.7,{t:.5}); }); C.lay(()=>C.barrel(0,9,-4.4,4.4,0,{ax:'x',h:4.6,kind:'trav',part:'broken',ends:0}),[-19,PL+.4,-5.6],[.1,.2,0]); C.sherds(HX0+2,HX1+8,HZ0+1,HZ1-1,90,{h:PL+1.4,k:1.5}); }
  // heap on the hall floor: burnt sheets, bent beams, a few embers
  { const L=[],Q=[]; for(let i=0;i<320;i++){ const u=R(),v=R(),x=HX0+1+(HX1-HX0-2)*u,z=HZ0+1+(HZ1-HZ0-2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=PL+.1+2.6*f*(.3+R()*.7),k=R(); L.push([at(k<.7?GEO(.8+R()*1.6,.18+R()*.3,.6+R()*1.2):GEO(2+R()*2.6,.22,.22),x,y,z,J(.8),R()*3,J(.8)),k<.7?shade(pick(i%3?C.HEAP:BS),.3):shade([112,70,50],.4)]); if(R()<.05) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); mesh(Q,m.sign); }
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.2,160,{cols:C.HEAP}); C.sherds(AX0+1,AX1,AZ0+1,AZ1+1,50,{h:1.2,k:1.3}); cornertower(H,'broken',3.4); C.brokenwall(face('z',AZ1),AX0,AX1-3,s=>1.9+Math.sin(s*1.3)*1.1); portals(H,{beams:0,foot:1,cols:BW,y1:(x,e)=>e>0?[6.5,5,7,5.4,4.6][COLX.indexOf(x)]:0,which:COLX}); slipway(H,{burnt:1,cradles:0,ways:1});
  const g=H.group(PIV[0]-3,PL+2.4,SUBZ); g.rotation.z=-ANG; g.scale.set(1,.55,1); warship(H,{group:g,x0:2,x1:SB[3],sail:0,cols:BURNT,burnt:1,tiles:(a,b,t)=>Math.sin(a*3+t)<.6});
  { const L=[]; const A=[CRX-7,1.4,CRZ+4],B=[CRX-1,1.4,SZ1+.6]; [[-1.4,0],[1.4,0],[-1.4,2.4],[1.4,2.4]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy,A[2]],[B[0]+dx,B[1]+dy*.6,B[2]],.22,.22,4),[140,104,38]])); for(let i=0;i<9;i++){ const t=i/9,p=A.map((v,k)=>v+(B[k]-v)*t); L.push([bg([p[0]-1.4,p[1],p[2]],[p[0]+1.4,p[1]+2.2,p[2]+2.4],.12,.12,4),[130,96,36]]); } bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[110,108,104]); tube(H,L,[CRX,1.4,CRZ],[CRX,4.6,CRZ],[2.7,2.7],[2.6,2.6],'y',[[130,112,82],[100,84,62]]); mesh(L); }
}});
}
