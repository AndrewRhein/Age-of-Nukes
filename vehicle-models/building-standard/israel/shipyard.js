// Israeli advanced shipyard (il-shipyard), 5 × 5 tiles: the same plan as `shipyard`. Kept: the huge building hall with its open end, the
// submarine on the inclined slipway, the hammerhead crane over the slip, the outfitting block along the front, hull rings on cradles.
// Israeli: blue-grey steel and white concrete. White portal frames stand outside the hall and run over its roof, blue-grey sheets, louvres and glass
// between them, the board מספנה (shipyard) on a white slab over the door, rows of solar water heaters on every flat roof. The outfitting block is
// white Bauhaus: a rounded corner, two window ribbons running round it and a round-cornered stair tower. White crane tower, blue-black boat with bow planes.
{
// ---------- shared by every state (metres) ----------
const HX0=-23, HX1=3.6, HZ0=-15, HZ1=4.6, PL=3.0, HE=25.5;     // building hall: plan, plinth height, eaves
const MZ0=-8.2, MZ1=-1.8, MH=2.8;                              // roof lantern along the ridge line
const DZ0=-10.4, DZ1=.4, DH=19.4, IX=-8;                     // hall door (z span, height) and depth of the lit bay inside
const AX0=-23, AX1=1.8, AZ0=4.6, AZ1=12.6, AE=12.4;           // outfitting block along the front
const SX1=23, SZ0=-14.4, SZ1=4.4, SY1=.5;                     // slipway: end, sides, height at the sea end
const SUBZ=-5.0, SR=3.4;                                      // submarine: centre line, hull radius
const SLOPE=(PL-SY1)/(SX1-HX1), ANG=Math.atan(SLOPE);         // slipway fall
const PIV=[HX1+4.6,PL+1.5+SR-4.6*SLOPE,SUBZ];                 // submarine axis origin, a little out of the door
const CRX=19.2, CRZ=-18.6, CRH=36, JZ0=-23.4, JZ1=2.4;        // hammerhead crane: tower, jib height and jib ends

const sm=(a,b,x)=>{ const t=Math.min(1,Math.max(0,(x-a)/(b-a))); return t*t*(3-2*t); };
const TILE=[[50,60,66],[56,67,73],[45,54,60],[61,72,78],[53,63,69]], PRIM=[[168,86,54],[156,78,50],[178,94,60]], YELS=[[224,162,40],[214,152,34],[232,172,50]], PALE=[[214,210,199],[205,201,190],[222,219,209]];
const SHEET=[[128,150,163],[119,141,154],[137,159,171],[111,133,147],[124,146,159]], CR=[[222,218,207],[213,209,198],[230,227,217]], DOORC=[112,134,148];   // blue-grey sheets, white cast concrete, shutters
const STW=[[142,164,177],[133,155,168],[151,172,184],[126,148,161]];
const COLX=[HX0+.6,-16.25,-9.55,-2.95,HX1-.6], BAYS=[[-21.7,-17],[-15.5,-10.3],[-8.8,-3.7],[-2.2,2.3]];                      // portal frames and the bays between them
const HROOF={kind:'flat',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,over:.42,p:1.1}, ANN={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,r:{pp:3.2}}, AROOF={kind:'flat',...ANN,y:AE,over:.4,p:.8,bh:.36};
const ST={x0:AX1-5.0,x1:AX1,z0:AZ1-5.0,z1:AZ1,r:{pp:3.2,np:1.2,pn:1.2,nn:1}}, GATE=[-8.8,-3.0,0,4.8];                    // stair tower, workshop gate
const il=H=>H.ilKit||(H.ilKit=IL(H));
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
function plate4(THREE,L,C,r,off,q,k=.045){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
const flipF=F=>({ax:F.ax,p:F.p,sg:-1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});

// ---------- the submarine: hull of revolution in anechoic tiles, sail with planes, X-rudders and pump-jet ----------
// local frame: x along the axis (bow +), y up, z across; the group sits on the slipway, tilted with it
const SB=[-24,-13,8.6,13.2];                                // stern tip, end of the parallel body, start of the bow, bow tip
const rad=x=>x<SB[1]?SR*(.3+.7*Math.pow(Math.max(0,(x-SB[0])/(SB[1]-SB[0])),.75)):x<SB[2]?SR:SR*Math.sqrt(Math.max(0,1-Math.pow((x-SB[2])/(SB[3]-SB[2]),2)));
function submarine(H,{x0=SB[0],x1=SB[3],sail=1,tiles=()=>1,cols=TILE,core=1,rings=0,burnt=0,group}={}){ const {THREE,add,m,merge,shade,pick,bg}=H, g=group, L=[], C=[], n=26, cp=typeof cols==='function'?(a=>cols(a,0)):(()=>pick(cols));
  const st=[]; for(let x=x0;x<x1-.01;){ const d=x>SB[2]?.8:1.45; st.push([x,Math.min(x1,x+d)]); x+=d; }
  const P=(x,a,r)=>[x,(r??rad(x))*Math.cos(a),(r??rad(x))*Math.sin(a)];
  st.forEach(([a,b],i)=>{ for(let k=0;k<n;k++){ const t0=(k+(i%2)*.5)/n*2*Math.PI,t1=t0+2*Math.PI/n,rb=Math.max(.05,rad(b)); if(core) quad(C,P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1),[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)]);
    if(tiles(a,b,(t0+t1)/2)) plate4(THREE,L,[P(a,t0),P(b,t0,rb),P(b,t1,rb),P(a,t1)],[x1>SB[2]&&a>SB[2]?.6:0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.045,shade(typeof cols==='function'?cols(a,t0):pick(cols),.12),.05); } });
  if(x0>SB[0]+.1){ for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n; tri(C,[x0,0,0],P(x0,t0),P(x0,t1),[-1,0,0]); } }
  if(core) add(geo(THREE,C),burnt?m.rub:m.black,0,0,0,g);
  // rings: weld seams between hull sections, in primer, while the boat is still being joined
  if(rings) rings.forEach(x=>{ const G=new THREE.CylinderGeometry(rad(x)+.1,rad(x)+.1,.35,26,1,true); G.rotateZ(Math.PI/2); G.translate(x,0,0); L.push([G,PRIM[0]]); });
  if(sail){ const s0=2.6,s1=7.2,y0=SR-.3,y1=SR+4.2,w=.9,S=[];
    S.push([new THREE.BoxGeometry(s1-s0,y1-y0,2*w).translate((s0+s1)/2,(y0+y1)/2,0),[30,32,34]]); { const c=new THREE.CylinderGeometry(w,w,y1-y0,12,1,false,0,Math.PI); c.translate(s1,(y0+y1)/2,0); S.push([c,[30,32,34]]); }
    for(let x=s0;x<s1-.05;x+=1.25) for(let y=y0+.3;y<y1-.05;y+=1.1) [-1,1].forEach(s=>plate4(THREE,L,[[x,y,s*w],[Math.min(s1,x+1.25),y,s*w],[Math.min(s1,x+1.25),Math.min(y1,y+1.1),s*w],[x,Math.min(y1,y+1.1),s*w]],[0,0,s],.06,shade(cp(x),.12)));
    S.push([new THREE.BoxGeometry(s1-s0+.8,.22,2*w+.3).translate((s0+s1)/2+.3,y1+.1,0),[44,46,48]]);
    if(burnt===0) [-1,1].forEach(s=>S.push([new THREE.BoxGeometry(1.6,.24,2.4).translate(SB[2]+.6,1.7,s*(SR-.2)),[40,48,54]])); { const G=new THREE.BoxGeometry(2.0,3.0,.7); G.rotateZ(.55); G.translate(s0-.1,y0+1.1,0); S.push([G,[36,42,47]]); }
    [[3.8,2.8,.16],[4.6,2.2,.14],[5.4,1.6,.12],[6.2,2.6,.18]].forEach(([x,h,r])=>S.push([bg([x,y1,0],[x,y1+h,0],r,r*.8,6),[60,64,66]]));
    if(burnt===0) S.push([new THREE.BoxGeometry(.6,.6,.6).translate(5.4,y1+1.9,0),[60,64,66]]);
    add(merge(S),m.any,0,0,0,g); }
  if(x0<SB[0]+.1){ const R=[]; // X rudders, pump-jet shroud and its cone
    [Math.PI/4,3*Math.PI/4,5*Math.PI/4,7*Math.PI/4].forEach(a=>{ const G=new THREE.BoxGeometry(3.4,3.2,.3); G.translate(0,1.6+rad(SB[0]+3)*.6,0); G.rotateX(a); G.translate(SB[0]+3.4,0,0); R.push([G,[32,34,36]]); });
    const sh=new THREE.CylinderGeometry(2.0,2.3,2.6,20,1,true); sh.rotateZ(Math.PI/2); sh.translate(SB[0]+.6,0,0); R.push([sh,[40,42,44]]); add(merge(R),Object.assign(m.any.clone(),{side:THREE.DoubleSide}),0,0,0,g); }
  if(L.length) add(merge(L),m.any,0,0,0,g); }
const subGroup=(H)=>{ const g=H.group(PIV[0],PIV[1],PIV[2]); g.rotation.z=-ANG; return g; };
// world height of the hull bottom at x, and of the slipway top at x
const subBottom=x=>{ const lx=(x-PIV[0])/Math.cos(ANG); return PIV[1]-(x-PIV[0])*SLOPE-rad(lx)/Math.cos(ANG); };
const slipY=x=>x<=HX1?PL:PL-(x-HX1)*SLOPE;

// ---------- slipway: sloped concrete ramp, ground ways, cradles ----------
function slipway(H,{ways=1,cradles=1,steps=1,burnt=0}={}){ const {THREE,m,extrude,root,mesh,bb,shade,pick,CONC,BURNT,bg,c8,YEL,face,skin}=H, L=[], cols=burnt?BURNT:[[178,172,158],[169,163,149],[186,181,168],[162,156,142]];
  extrude([[HX1-.2,0],[SX1,0],[SX1,SY1],[HX1-.2,PL]],SZ1-SZ0,m.slab,(SZ0+SZ1)/2,root,0);
  // top: sloped concrete bays
  const n=Math.round((SX1-HX1)/2.4),k=Math.round((SZ1-SZ0)/2.3); for(let i=0;i<n;i++) for(let j=0;j<k;j++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n,z0=SZ0+j*(SZ1-SZ0)/k,z1=z0+(SZ1-SZ0)/k; plate4(THREE,L,[[x0,slipY(x0),z0],[x1,slipY(x1),z0],[x1,slipY(x1),z1],[x0,slipY(x0),z1]],[0,1,0],.08,shade(pick(cols),.14),.02); }
  // sides: concrete panels following the slope
  [SZ1,SZ0].forEach((z,e)=>{ for(let i=0;i<n;i++){ const x0=HX1+i*(SX1-HX1)/n,x1=x0+(SX1-HX1)/n; for(let y=0;y<slipY(x0)-.1;y+=1.5){ const ya=Math.min(slipY(x0),y+1.5),yb=Math.min(slipY(x1),y+1.5); if(yb<=y+.05) continue; plate4(THREE,L,[[x0,y,z],[x1,y,z],[x1,yb,z],[x0,ya,z]],[0,0,e?-1:1],.08,shade(pick(cols),.14),.03); } } });
  // sea end: stepped quay edge
  if(steps) for(let i=0;i<3;i++) bb(L,SX1-.2-i*.6,SX1+.2-i*.6,0,SY1*.35*(i+1)+.02,SZ0,SZ1,shade(pick(cols),.1));
  mesh(L);
  if(ways){ const W=[]; [SUBZ-2.6,SUBZ+2.6].forEach(z=>{ W.push([bg([HX1-.2,PL+.2,z],[SX1-.6,SY1+.2,z],.4,.4,4),[80,86,90]],[bg([HX1-.2,PL+.45,z],[SX1-.6,SY1+.45,z],.14,.14,4),[150,154,154]]); }); mesh(W); }
  if(cradles){ const Cr=[]; for(let x=HX1+1.8;x<SX1-1;x+=3.2){ const b=subBottom(x),y=slipY(x); if(b<y+.3) continue; [SUBZ-2.6,SUBZ+2.6].forEach(z=>bb(Cr,x-.45,x+.45,y+.2,b+.5,z-.5,z+.5,YEL)); bb(Cr,x-.5,x+.5,b-.2,b+.4,SUBZ-3.2,SUBZ+3.2,[222,160,38]); bb(Cr,x-.55,x+.55,b+.3,b+.55,SUBZ-1.6,SUBZ+1.6,[150,112,68]); } mesh(Cr); }
  // edge rails along both sides of the slip
  if(!burnt){ const R=[]; [SZ0+.2,SZ1-.2].forEach(z=>{ [.6,1.12].forEach(h=>R.push([bg([HX1+.3,PL+h,z],[SX1-.3,SY1+h,z],.055,.055,4),YEL])); for(let x=HX1+.3;x<=SX1-.2;x+=2.2) R.push([bg([x,slipY(x),z],[x,slipY(x)+1.12,z],.055,.055,4),YEL]); }); mesh(R); } }

// ---------- the building hall ----------
// white portal frames: columns outside both long walls and a beam over the roof. y1 = height reached, beams 0 = columns only
function portals(H,{y1=HE+1.9,beams=1,cols=CR,which=COLX,foot=0}={}){ const {mesh,bb,shade,pick}=H,L=[]; which.forEach(x=>{ [[HZ1,1,x<AX1?AE:0],[HZ0,-1,x<1?13.2:0]].forEach(([z,e,yb])=>{ const y0=foot?0:yb,top=typeof y1==='function'?y1(x,e):y1; if(top<=y0) return; const n=Math.max(1,Math.round((top-y0)/2.4)); for(let k=0;k<n;k++){ const a=y0+(top-y0)*k/n,b=y0+(top-y0)*(k+1)/n; bb(L,x-.54,x+.54,a+.02,b-.02,e>0?z-.4:z-1.15,e>0?z+1.15:z+.4,shade(pick(cols),.07)); } }); if(beams){ const n=8,z0=HZ0-1.15,z1=HZ1+1.15; for(let k=0;k<n;k++) bb(L,x-.54,x+.54,HE+.85,HE+1.95,z0+(z1-z0)*k/n+.02,z0+(z1-z0)*(k+1)/n-.02,shade(pick(cols),.07)); } }); mesh(L); }
function plinth(H){ const C=il(H),{face}=H; H.block(HX0,HX1,HZ0,HZ1,0,PL,H.m.slab); C.wall(face('x',HX1),HZ0,HZ1,.05,PL,'conc',{holes:[[DZ0,DZ1,0,PL+.1]]}); C.wall(face('z',HZ1),HX0,HX1,.05,PL,'conc',{}); C.wall(flipF(face('x',HX0)),HZ0,HZ1,.05,PL,'conc',{}); C.wall(flipF(face('z',HZ0)),HX0,HX1,.05,PL,'conc',{}); }
function hall(H,{roofDone=1,doorWall=1}={}){ const C=il(H),{m,block,face,glaze,mesh,bb,shade,pick,unit,pipe,hazard}=H, FX=face('x',HX1), FZ=face('z',HZ1), W=[232,230,222], DK=[52,60,66], LT=[255,226,160], SK={cols:SHEET,len:1.35,h:1.75};
  plinth(H);
  // solid hall behind the lit bay, walls around the bay
  block(HX0+.1,IX,HZ0+.1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,HZ0+.1,DZ0,PL,HE,m.clad); block(IX,HX1,DZ1,HZ1-.1,PL,HE,m.clad); block(IX,HX1,DZ0,DZ1,DH+1.4,HE,m.clad);
  // the bay inside: lit floor, back wall, crane rails and lamps under the roof
  block(IX,HX1,DZ0,DZ1,PL,PL+.12,m.inC); block(IX,IX+.3,DZ0,DZ1,PL,DH+1.4,m.inC); [DZ0+.4,DZ1-.4].forEach(z=>block(IX,HX1-.4,z-.3,z+.3,DH-1.2,DH-.6,m.inS));
  { const Q=[]; for(let x=IX+2;x<HX1-1;x+=3.2) [SUBZ-4.4,SUBZ+4.4].forEach(z=>bb(Q,x-.6,x+.6,DH+.9,DH+1.42,z-.3,z+.3,LT)); mesh(Q,m.lamp); }
  // long wall: glass high up and louvres below it in every bay
  const top=HE-.1, up=BAYS.map(([a,b])=>[a,b,HE-6.4,HE-2.0]), lo=BAYS.map(([a,b])=>[a,b,AE+1.9,AE+5.4]), L=[]; C.wall(FZ,HX0,HX1,PL,top,'steel',{...SK,holes:[...up,...lo]}); up.forEach(q=>{ glaze(FZ,...q,4,3,{warm:.14,fr:0}); FZ.bb(L,q[0]-.2,q[1]+.2,q[3],q[3]+.35,0,1.0,W); FZ.bb(L,q[0]-.2,q[1]+.2,q[2]-.35,q[2],0,.6,W); }); lo.forEach(q=>{ C.louvres(FZ,...q,{step:.6,d:.4}); FZ.bb(L,q[0]-.2,q[1]+.2,q[3],q[3]+.3,0,.7,W); });
  C.wall(flipF(face('x',HX0)),HZ0,HZ1,PL,top,'steel',SK); C.wall(flipF(face('z',HZ0)),HX0,HX1,PL,top,'steel',SK);
  if(doorWall){ const sg=[[HZ0+1.3,DZ0-2,HE-9.4,HE-2.4],[DZ1+2,HZ1-1.3,HE-9.4,HE-2.4]]; C.wall(FX,HZ0,HZ1,PL,top,'steel',{...SK,holes:[[DZ0-1.2,DZ1+1.2,0,HE],...sg]}); sg.forEach(q=>{ glaze(FX,...q,2,6,{warm:.2,fr:0}); FX.bb(L,q[0]-.15,q[1]+.15,q[2]-.35,q[2],0,.6,W); FX.bb(L,q[0]-.15,q[1]+.15,q[3],q[3]+.3,0,.8,W); });
    // white slab over the door with the board, white jambs
    const BF=C.off(FX,.75); block(HX1-.6,HX1+.75,DZ0-1.6,DZ1+1.6,DH+2.2,HE+3.1,m.slab); C.wall(BF,DZ0-1.6,DZ1+1.6,DH+2.2,HE+3.1,CR,{len:1.7,h:1.1}); [[face('z',DZ1+1.6),1],[flipF(face('z',DZ0-1.6)),1]].forEach(([F])=>C.wall(F,HX1-.6,HX1+.75,DH+2.2,HE+3.1,CR,{len:1.4,h:1.1})); C.wall(flipF(face('x',HX1-.6)),DZ0-1.6,DZ1+1.6,HE,HE+3.1,CR,{len:1.7,h:1.1}); for(let z=DZ0-1.7;z<DZ1+1.6;z+=2.02) bb(L,HX1-.8,HX1+1.0,HE+3.1,HE+3.4,z+.02,Math.min(DZ1+1.7,z+2.02)-.02,W); C.hsign(BF,(DZ0+DZ1)/2,HE+.2,'מספנה',{size:2.35,pad:.6});
    for(const [a,b] of [[HZ0-.1,HZ0+1.0],[DZ0-1.75,DZ0-1.2],[DZ1+1.2,DZ1+1.75],[HZ1-1.0,HZ1+.1]]) for(let y=PL;y<HE-.2;y+=2.46) FX.bb(L,a,b,y+.02,Math.min(HE,y+2.46)-.02,0,.75,shade(pick(CR),.07));
    // door: raised panel stack in a header, hazard jambs
    const D=[]; FX.bb(D,DZ0-1.2,DZ1+1.2,DH,DH+2.2,0,1.2,[96,112,122]); for(let i=0;i<4;i++) for(let k=0;k<6;k++){ const w=(DZ1-DZ0+2)/6; FX.bb(D,DZ0-1+k*w+.03,DZ0-1+(k+1)*w-.03,DH+.15+i*.5,DH+.6+i*.5,1.2,1.4,shade(pick(SHEET),.12)); } mesh(D);
    hazard(FX,DZ0-1.2,DZ0-.2,PL,DH,-.1,1.0,1); hazard(FX,DZ1+.2,DZ1+1.2,PL,DH,-.1,1.0,1); hazard(FX,DZ0-1.2,DZ1+1.2,DH-.5,DH,-.1,.95,0); }
  if(roofDone){ const y=C.seamroof(HROOF).top; portals(H);
    // glazed lantern along the ridge between white slabs, heaters in the bays toward the sun, smoke vents behind
    const lx0=HX0+2,lx1=HX1-2.6; block(lx0,lx1,MZ0,MZ1,y,y+MH,m.black); glaze(face('z',MZ1),lx0+.2,lx1-.2,y+.5,y+MH-.2,20,2,{warm:.12}); glaze(face('x',lx1),MZ0+.2,MZ1-.2,y+.5,y+MH-.2,5,2,{warm:.12}); C.flatroof({x0:lx0,x1:lx1,z0:MZ0,z1:MZ1,y:y+MH,over:.6,p:.45,band:0,bh:.4});
    BAYS.forEach(([a,b])=>C.solar((a+b)/2-.2,1.45,y,{n:2,k:1.4})); BAYS.forEach(([a,b],i)=>C.coolers((a+b)/2,HZ0+3.2,y,{n:2,k:1.4})); }
  else portals(H,{y1:HE-.1,beams:0});
  // stair up the plinth to a staff door on the sunny end, lamps, downpipes
  const Q=[]; [HZ0+1.25,HZ1-1.25].forEach(z=>pipe(L,[[HX1+.3,HE-.2,z],[HX1+.3,PL+.2,z]],.14,W)); [DZ0-3,DZ1+3].forEach(s=>{ FX.bb(L,s-.45,s+.45,DH-5,DH-4.65,0,1,DK); FX.bb(Q,s-.36,s+.36,DH-5.1,DH-5.0,.12,.94,LT); });
  { const s0=HZ0+1.4; for(let i=0;i<6;i++) FX.bb(L,s0+i*.45,s0+(i+1)*.45,0,PL*(i+1)/6,0,1.6,shade(C.BETON[1],.1)); FX.bb(L,s0+2.7,s0+5,PL-.1,PL,0,1.6,C.BETON[1]); FX.bb(L,s0+3,s0+4.6,PL,PL+2.8,0,.2,W); FX.bb(L,s0+3.2,s0+4.4,PL+.05,PL+2.6,.1,.3,C.GREENDK); FX.bb(L,s0+2.8,s0+4.8,PL+3.0,PL+3.25,0,1.4,W); }
  mesh(L); mesh(Q,m.sign); }

// ---------- outfitting block along the front: white, a rounded corner, two window ribbons all the way round, stair tower, heaters ----------
function annexWalls(H,{glass=1,y1=AE}={}){ const C=il(H),K={len:1.8,h:1.15}, P=[-21,-17.4,-13.8,-10.6].map(s=>[s,2.2]), dr=[-1.9,.0,0,2.9]; C.solid(ANN,0,y1,H.m.black,-.01); C.box(ANN,.02,4.5,CR,{...K,core:0,hz:[GATE,dr,...C.holes(P,2.4,1.8)]}); if(y1<8) return; C.box(ANN,7.0,8.4,CR,{...K,h:.7,core:0}); C.box(ANN,10.9,AE,CR,{...K,h:.75,core:0});
  [[7.05,.8],[10.95,.8],[4.4,.35],[8.3,.35]].forEach(([y,d])=>C.ring(ANN,y,{h:.3,d,q:CR[2]})); if(!glass) return; C.glassband(ANN,4.5,7.0,{rows:2,w:1.25,core:0,warm:.2,post:3}); C.glassband(ANN,8.4,10.9,{rows:2,w:1.25,core:0,warm:.2,post:3}); C.windows(H.face('z',AZ1),P,2.4,1.8,{style:'plain',warm:.3}); C.doors(H.face('z',AZ1),-.95,1.5,2.7); C.brow(H.face('z',AZ1),-2.3,.4,3.1,{d:1.2}); }
function annex(H,{done=1}={}){ const C=il(H),{face,shutter,hazard,mesh}=H,FZ=face('z',AZ1); annexWalls(H);
  shutter(FZ,-8.2,-3.6,.1,4.2,DOORC); hazard(FZ,-8.8,-8.2,0,4.3,0,.55,1); hazard(FZ,-3.6,-3.0,0,4.3,0,.55,1); FZ.bx(-9,-2.8,4.3,4.75,0,.95,H.m.white);
  const y=C.seamroof(AROOF).top; if(done){ [-20.6,-17,-13.4,-9.8].forEach(x=>C.solar(x,8.7,y,{n:2,k:1.5})); C.coolers(-6,7.2,y,{n:2,k:1.4}); }
  // stair tower on the corner with the same radius
  C.solid(ST,AE-.2,AE+4.2,H.m.black,-.01); C.box(ST,AE,AE+1.3,CR,{core:0,len:1.6,h:.65}); C.glassband(ST,AE+1.3,AE+3.4,{rows:2,w:1.2,core:0,warm:.3,post:3}); C.box(ST,AE+3.4,AE+4.2,CR,{core:0,len:1.6,h:.8}); C.flatroof({...ST,y:AE+4.2,over:.55,p:.5,band:0,bh:.32}); }

// ---------- a tapered box member clad in small panels ----------
function tube(H,L,A,B,hA,hB,ax,cols,{seg=1.7,col=1.4,core=1,mt}={}){ const {THREE,shade,pick,add,m}=H,I={x:0,y:1,z:2},a=I[ax],[c1,c2]=[0,1,2].filter(i=>i!==a),len=Math.hypot(B[0]-A[0],B[1]-A[1],B[2]-A[2]),n=Math.max(1,Math.round(len/seg));
  const pt=(s,i,j)=>{ const p=A.map((v,k)=>v+(B[k]-v)*s),h=[hA[0]+(hB[0]-hA[0])*s,hA[1]+(hB[1]-hA[1])*s]; p[c1]+=i*h[0]; p[c2]+=j*h[1]; return p; };
  for(let k=0;k<n;k++){ const s0=k/n,s1=(k+1)/n; [[1,0],[-1,0],[0,1],[0,-1]].forEach(([fi,fj])=>{ const r=[0,0,0]; if(fi) r[c1]=fi; else r[c2]=fj; const w=fi?Math.max(hA[1],hB[1])*2:Math.max(hA[0],hB[0])*2,nc=Math.max(1,Math.round(w/col));
    for(let q=0;q<nc;q++){ const g0=-1+2*q/nc,g1=-1+2*(q+1)/nc,C=fi?[pt(s0,fi,g0),pt(s1,fi,g0),pt(s1,fi,g1),pt(s0,fi,g1)]:[pt(s0,g0,fj),pt(s1,g0,fj),pt(s1,g1,fj),pt(s0,g1,fj)]; plate4(THREE,L,C,r,.07,shade(pick(typeof cols==='function'?cols(k,n):cols),.14),.035); } }); }
  if(core){ const p=[],c=[0,1].map(s=>[[-1,-1],[1,-1],[1,1],[-1,1]].map(([i,j])=>pt(s,i*.98,j*.98))); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,c[0][i],c[0][j],c[1][j],c[1][i],[0,1,2].map(k=>(c[0][i][k]+c[0][j][k])/2-(A[k]+B[k])/2)); } quad(p,...c[0],A.map((v,k)=>v-B[k])); quad(p,...c[1],B.map((v,k)=>v-A[k])); add(geo(THREE,p),mt||m.dark); } }

// ---------- hammerhead crane: plated tower, slewing deck, deep yellow truss jib with a king post and stays ----------
function crane(H,{tower=1,jib=1,hook=1}={}){ const {mesh,bb,bg,shade,pick,add,m,THREE,face,trim,YEL,c8}=H, L=[], top=1.4+(CRH-1.4)*tower;
  bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[190,186,174]); tube(H,L,[CRX,1.4,CRZ],[CRX,top,CRZ],[2.7,2.7],[2.7-.7*tower,2.7-.7*tower],'y',(k,n)=>k%6===5?PALE:STW,{seg:1.75,col:1.35});
  // caged ladder and rest platforms on the sunny face
  { const x=CRX+2.7,z0=CRZ-.6,z1=CRZ+.6; for(let y=2;y<top-1;y+=.6) L.push([new THREE.BoxGeometry(.12,.08,1.2).translate(x+.5,y,CRZ),[60,64,66]]); [z0,z1].forEach(z=>L.push([bg([x+.5,1.4,z],[x+.25,top,z],.05,.05,4),[60,64,66]])); for(let y=7;y<top-2;y+=7) bb(L,x-.1,x+1.4,y,y+.15,z0-.6,z1+.6,YEL); }
  if(tower>=1){ const y=CRH; bb(L,CRX-2.4,CRX+2.4,y,y+.5,CRZ-2.4,CRZ+2.4,[96,104,108]); c8(L,CRX,y+.5,CRZ,2.4,.6,[60,64,66],20); bb(L,CRX-2.8,CRX+2.8,y+1.1,y+1.6,CRZ-3.2,CRZ+3.2,[110,116,120]);
    bb(L,CRX+1.8,CRX+3.7,y-2.3,y+.1,CRZ+1.0,CRZ+2.8,[226,224,214]); bb(L,CRX+3.7,CRX+3.82,y-1.9,y-.5,CRZ+1.2,CRZ+2.6,[84,128,140]); bb(L,CRX+2.0,CRX+3.7,y-1.9,y-.5,CRZ+2.8,CRZ+2.92,[84,128,140]); }
  mesh(L); if(tower>=1) trim(face('x',CRX+2.05),CRZ-2.05,CRZ+2.05,CRH-3.2,.12);
  if(jib&&tower>=1){ const J=[],T=[],y0=CRH+1.6,y1=CRH+6.2,hw=1.8,Y=YELS, n0=H.root.children.length;
    [[-hw,y0],[hw,y0],[-hw,y1],[hw,y1]].forEach(([dx,y])=>J.push([bg([CRX+dx,y,JZ0],[CRX+dx,y,JZ1],.26,.26,4),shade(Y[0],.06)]));
    for(let z=JZ0,k=0;z<JZ1-.1;z+=2.3,k++){ const z2=Math.min(JZ1,z+2.3); [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,k%2?y0:y1,z],[CRX+dx,k%2?y1:y0,z2],.13,.13,4),shade(Y[1],.06)],[bg([CRX+dx,y0,z],[CRX+dx,y1,z],.13,.13,4),shade(Y[1],.06)])); J.push([bg([CRX-hw,y1,z],[CRX+hw,y1,z2],.1,.1,4),Y[2]],[bg([CRX-hw,y0,z],[CRX+hw,y0,z],.1,.1,4),Y[2]],[bg([CRX-hw,y1,z],[CRX+hw,y1,z],.1,.1,4),Y[2]]); }
    [-hw,hw].forEach(dx=>J.push([bg([CRX+dx,y0,JZ1],[CRX+dx,y1,JZ1],.13,.13,4),Y[1]]));
    // king post over the tower and stays to both ends
    const kp=[CRX,y1+7.5,CRZ]; [[-hw,-1.4],[hw,-1.4],[-hw,1.4],[hw,1.4]].forEach(([dx,dz])=>J.push([bg([CRX+dx*.8,y1,CRZ+dz],kp,.2,.16,4),Y[0]])); [JZ0+.4,JZ1-.2,(CRZ+JZ1)/2].forEach(z=>[-.5,.5].forEach(o=>J.push([bg([CRX+o,kp[1]-.2,kp[2]],[CRX+o*3,y1+.1,z],.07,.07,4),[60,60,60]]))); add(new THREE.SphereGeometry(.34,8,6),m.lamp,kp[0],kp[1]+.3,kp[2]);
    // walkway, machinery house and counterweight at the back end
    bb(J,CRX-hw-.2,CRX+hw+.2,y1+.26,y1+.38,JZ0+4.6,JZ1,[150,154,154]); [-hw,hw].forEach(dx=>[.6,1.1].forEach(h=>J.push([bg([CRX+dx,y1+.38+h,JZ0+4.6],[CRX+dx,y1+.38+h,JZ1],.05,.05,4),YEL])));
    bb(J,CRX-2.5,CRX+2.5,y0-.6,y1+2.6,JZ0,JZ0+4.6,[226,224,214]); for(let i=0;i<6;i++) bb(J,CRX+2.5,CRX+2.62,y0+.2,y1+2.0,JZ0+.4+i*.7,JZ0+.8+i*.7,[150,156,158]); bb(J,CRX-2.7,CRX+2.7,y1+2.6,y1+2.9,JZ0-.2,JZ0+4.8,[96,104,108]); bb(J,CRX-2.3,CRX+2.3,y0-4.2,y0-.6,JZ0+.2,JZ0+2.8,[112,114,114]);
    // trolley over the boat, hook and spreader beam
    const tz=SUBZ-.2; bb(T,CRX-2.1,CRX+2.1,y0-1.3,y0,tz-1.5,tz+1.5,[62,66,68]); if(hook){ [-.45,.45].forEach(o=>T.push([bg([CRX+o,y0-1.3,tz],[CRX+o,21.2,tz],.06,.06,4),[34,34,34]])); bb(T,CRX-.7,CRX+.7,20.2,21.2,tz-.5,tz+.5,YEL); bb(T,CRX-3.6,CRX+3.6,19.4,19.8,tz-.3,tz+.3,YEL); [-3.2,3.2].forEach(o=>T.push([bg([CRX+o,19.8,tz],[CRX,20.2,tz],.05,.05,4),[34,34,34]])); }
    mesh(J); { const g=H.group(0,0,0); g.name='trolley'; add(H.merge(T),m.any,0,0,0,g); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,CRX,y1+.6,JZ1);
    trim(face('x',CRX+hw+.27),JZ0+4.8,JZ1-.4,(y0+y1)/2,.1);
    // everything above the slewing ring goes into one group turning about the tower axis, so the anim can slew the jib
    const G=H.group(CRX,0,CRZ); G.name='jib'; H.root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=CRX; o.position.z-=CRZ; G.add(o); }); } }

// ---------- pipe and module shop leaning on the back of the hall ----------
function backShop(H,{done=1}={}){ const C=il(H),{m,block,face,glaze,mesh,shade,pick,shutter,hazard}=H, X0=-23,X1=1,Z0=-23,Z1=HZ0,E=13.2, FX=face('x',X1), D=[[Z0+1.2,Z0+6.4,0,6.8]], B=flipF(face('z',Z0)), SK={cols:SHEET,len:1.35,h:1.75};
  block(X0,X1,Z0,Z1,0,E,m.clad); C.wall(FX,Z0,Z1,2.2,E-.1,'steel',{...SK,holes:D}); C.wall(FX,Z0,Z1,.05,2.15,'conc',{holes:D}); shutter(FX,Z0+1.8,Z0+5.8,.1,6.2,DOORC); hazard(FX,Z0+1.2,Z0+1.8,0,6.3,0,.55,1); hazard(FX,Z0+5.8,Z0+6.4,0,6.3,0,.55,1); { const L=[]; FX.bb(L,Z0+.9,Z0+6.7,6.3,6.8,0,.9,CR[2]); [Z0+.45,Z1-.6].forEach(s=>{ for(let y=0;y<E-.1;y+=2.2) FX.bb(L,s-.42,s+.42,y+.02,y+2.18,0,.5,shade(pick(CR),.07)); }); mesh(L); }
  const w=[X0+1,X1-1,8.6,10.8]; C.wall(B,X0,X1,.05,E-.1,'steel',{...SK,holes:[w]}); glaze(B,X0+1,X1-1,8.7,10.7,18,2,{warm:.2}); C.wall(flipF(face('x',X0)),Z0,Z1,.05,E-.1,'steel',SK);
  const y=C.flatroof({x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,over:.35,p:.8}).top; if(done){ C.solar(-2.2,-19,y,{n:2,k:1.5}); C.solar(-6.4,-19,y,{n:2,k:1.5}); C.coolers(-14,-19,y,{n:3,k:1.4}); } }

// hull rings waiting in the yard: cut sections of pressure hull on cradles
function hullRing(H,x,z,len,{q=PRIM,r=SR}={}){ const {THREE,mesh,bb,shade,pick,add,m}=H, L=[], n=22; for(let k=0;k<n;k++){ const t0=k/n*2*Math.PI,t1=t0+2*Math.PI/n,P=(xx,t)=>[xx,r+.9+r*Math.cos(t),z+r*Math.sin(t)]; for(let s=0;s<len-.05;s+=1.4){ const a=x+s,b=Math.min(x+len,a+1.4); plate4(THREE,L,[P(a,t0),P(b,t0),P(b,t1),P(a,t1)],[0,Math.cos((t0+t1)/2),Math.sin((t0+t1)/2)],.07,shade(pick(q),.12),.05); } }
  const c=new THREE.CylinderGeometry(r,r,len,n,1,true); c.rotateZ(Math.PI/2); c.translate(x+len/2,r+.9,z); add(c,Object.assign(m.dark.clone(),{side:THREE.DoubleSide}));
  const f=[]; for(let k=0;k<n;k++){ const t=k/n*2*Math.PI; f.push([new THREE.BoxGeometry(.3,.5,1.0).rotateX(t).translate(x+.15,r+.9+(r-.25)*Math.cos(t),z+(r-.25)*Math.sin(t)),[120,124,126]]); } mesh(f);
  [x+.6,x+len-.6].forEach(cx=>{ bb(L,cx-.5,cx+.5,0,1.6,z-r*.8,z+r*.8,[222,160,38]); }); mesh(L); }

registerBuilding({ id:'il-shipyard', name:'Israeli Advanced Shipyard', role:'Builds submarines and capital ships · 5 × 5 tiles', dist:128, ty:17, seed:47,
// in the game the hammerhead crane works over the slip: its trolley runs out along the jib toward the tip carrying the
// hook and spreader and back over the boat, while the whole jib slews a few degrees and back.
anim:{ frames:16, fps:5, run(root,t){ const a=2*Math.PI*t; root.getObjectByName('trolley').position.z+=5.6*(1-Math.cos(a))/2; root.getObjectByName('jib').rotation.y=.1*Math.sin(a); } },

build(H){
  const {m,mesh,bb,shade,pick,drum,tufts,BLU,RED,face}=H;
  hall(H); annex(H); backShop(H); slipway(H);
  const g=subGroup(H); submarine(H,{group:g});
  crane(H);
  // inside the bay: a work platform tower each side of the boat
  { const L=[],G=[176,182,186]; [SUBZ-5.6,SUBZ+5.6].forEach(z=>{ for(let x=IX+1.2;x<HX1-1.5;x+=3){ [z-.6,z+.6].forEach(zz=>bb(L,x-.07,x+.07,PL,PL+12,zz-.07,zz+.07,G)); } for(let y=PL+2.4;y<PL+12;y+=2.4) bb(L,IX+1,HX1-1.4,y-.12,y,z-.7,z+.7,shade([196,150,92],.2)); }); mesh(L); }
  // yard: two hull rings for the next boat, gas bottles, drums
  hullRing(H,6.4,9.2,4.0,{q:PRIM,r:3.4}); hullRing(H,11.2,9.2,3.4,{q:TILE,r:3.4});
  H.cont(19.4,0,11.0,[86,112,66],0); H.cont(19.4,2.75,11.1,[214,210,200],0);
  { const P=[]; drum(P,21.6,8.4,BLU); drum(P,22.2,9.6,RED); drum(P,20.8,9.8,BLU); for(let i=0;i<6;i++) H.c8(P,8.4+i*.5,0,-19.8,.22,1.6,i%2?[60,110,72]:[200,200,196]); mesh(P); }
  tufts([[-22.8,12.4],[22.6,6.4],[22.8,-21],[5.4,13.2]]);
},

// 1: plinth and slipway poured, crane foundation and first tower section, hull rings delivered
build1(H){
  const {m,block,mesh,bb,shade,pick,siteboard,steelframe,lattice,PRIMER,YEL,face,skin,CONC}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  plinth(H);
  { const L=[]; COLX.forEach((x,i)=>[HZ0-.4,HZ1+.4].forEach((z,e)=>{ if(e&&x<AX1) bb(L,x-.54,x+.54,0,2+i*.7,HZ1-.4,HZ1+1.15,shade(pick(CR),.1)); bb(L,x-.5,x+.5,PL,PL+1.2+(i%3)*.8,e?HZ1-1.3:HZ0+.2,e?HZ1-.3:HZ0+1.2,shade(pick(CR),.1)); })); for(let x=HX0+1;x<HX1-1;x+=6.4) for(let z=HZ0+1;z<HZ1-1;z+=6.6) bb(L,x-.06,x+.06,PL,PL+1.4,z-.06,z+.06,[132,80,56]); mesh(L); }
  il(H).solid(ANN,0,.5,m.slab); il(H).cframe({x0:AX0+.4,x1:AX1-.5,z0:AZ0+1.6,z1:AZ1-.5},[4.4],{y0:.5,nx:5,nz:2,upto:.7});
  slipway(H,{ways:0,cradles:0});
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[170,168,162]); tube(H,L,[CRX,1.4,CRZ],[CRX,5.0,CRZ],[2.7,2.7],[2.62,2.62],'y',PALE,{seg:1.75,col:1.35}); for(let i=0;i<6;i++) bb(L,14,21,.1+(i>>1)*.4,.42+(i>>1)*.4,8.6+(i%2)*.8,9.2+(i%2)*.8,shade(PRIMER[0],.3)); mesh(L); }
  hullRing(H,13.2,13.6,4.4,{q:PRIM});
  siteboard(22.4,8.6,0);
},

// 2: the hall's portal frames stand full height with the plinth panels on, the annex framed, the crane tower up, the first boat rings inside
build2(H){
  const {m,block,face,skin,CONC,mesh,bb,shade,pick,siteboard,steelframe,scaffold}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  plinth(H);
  { const L=[],X=COLX,c=()=>shade(pick(CR),.12); X.forEach(x=>{ [HZ0+.2,HZ1-.2].forEach(z=>{ for(let y=PL;y<HE;y+=2.5) bb(L,x-.6,x+.6,y+.02,Math.min(HE,y+2.5)-.02,z-.6,z+.6,c()); }); for(let k=0;k<6;k++) bb(L,x-.6,x+.6,HE-1.1,HE,HZ0-.4+k*3.4+.02,HZ0-.4+(k+1)*3.4-.02,c()); [HZ0,HZ1].forEach(z=>[-.4,0,.4].forEach(o=>bb(L,x+o-.05,x+o+.05,HE,HE+1.3,z-.05,z+.05,[104,78,62]))); }); [HZ0+.4,HZ1-.4].forEach(z=>{ [PL+8,PL+16,HE-.6].forEach(y=>bb(L,HX0+.4,HX1-.4,y-.3,y,z-.2,z+.2,c())); }); [PL+8,PL+16].forEach(y=>bb(L,HX1-.6,HX1-.2,y-.3,y,HZ0,HZ1,c()));
    for(let i=0;i<X.length-1;i++){ L.push([H.bg([X[i],PL+.3,HZ1-.4],[X[i+1],HE-1.2,HZ1-.4],.12,.12,4),c()]); } mesh(L); }
  scaffold(face('z',HZ1),HX0+.4,-6,10); annexWalls(H,{y1:4.4,glass:0}); { const C=il(H),L=[]; C.paving(L,ANN,4.2,4.5,{cols:C.BETON}); mesh(L); C.cframe({x0:AX0+.4,x1:AX1-.8,z0:AZ0+1.6,z1:AZ1-.8},[8.4,AE-.4],{y0:4.4,nx:6,nz:2}); }
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-14,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-6,x1:6,sail:0,rings:[-3,0,3],cols:PRIM}); { const L=[]; [-17,-14.2,-11.4].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{jib:0});
  siteboard(22.4,8.6,0);
},

// 3: hall clad except the door end, roof half on; annex closed; crane complete; the boat joined but sail and tiles unfinished, still inside
build3(H){
  const {m,block,face,skin,CONC,glaze,mesh,bb,shade,pick,siteboard,steelframe,scaffold,posts,trim,flat,unit}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  hall(H,{roofDone:0,doorWall:0});
  // door end still open framing; half the roof on
  { const L=[],c=()=>shade(pick(CR),.12); [HZ0+.4,DZ0-1.4,DZ1+1.4,HZ1-.4].forEach(z=>bb(L,HX1-.5,HX1+.1,PL,HE,z-.45,z+.45,c())); [PL+8,PL+16,DH+1].forEach(y=>bb(L,HX1-.5,HX1+.1,y-.3,y,HZ0,HZ1,c())); for(let x=HX0+.4;x<HX1;x+=3.2) bb(L,x-.2,x+.2,HE-.6,HE,HZ0,HZ1,c()); mesh(L); }
  { const C=il(H); C.roofframe({...HROOF,part:.6,ax:'x'}); C.solar(-19.4,1.45,HE+.14,{n:2,k:1.4}); const L=[]; COLX.slice(0,3).forEach(x=>{ for(let k=0;k<8;k++) bb(L,x-.54,x+.54,HE+.85,HE+1.95,HZ0-1.15+k*2.74+.02,HZ0-1.15+(k+1)*2.74-.02,shade(pick(CR),.07)); [HZ0-.4,HZ1+.4].forEach(z=>bb(L,x-.54,x+.54,HE-.1,HE+.9,z-.75,z+.75,shade(pick(CR),.07))); }); mesh(L); }
  scaffold(face('x',HX1),DZ1+1.6,HZ1-.4,HE-2); annex(H,{done:0}); scaffold(face('z',AZ1),-6,AX1,AE-1);
  slipway(H,{cradles:0});
  const g=H.group(PIV[0]-12,PL+1.5+SR,SUBZ); submarine(H,{group:g,x0:-10,x1:SB[3],sail:0,tiles:(a)=>a<4,rings:[-1,4]}); { const L=[]; [-16,-12.4,-8.8].forEach(x=>bb(L,x-.5,x+.5,PL,PL+1.6,SUBZ-2.8,SUBZ+2.8,[222,160,38])); mesh(L); }
  crane(H,{hook:0});
  siteboard(22.4,8.6,0);
},

// 1: just hit: the hall roof gone and walls torn, the boat burnt with its sail standing, the crane jib down across the slip
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,lattice}=H;
  const C=il(H), BS=C.soot(SHEET), BW=C.soot(CR); scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab);
  steelframe(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,HE,{nx:5,nz:4,floors:3,upto:.62,cols:[[104,98,88],[84,79,71]],brace:0});
  broken(face('z',HZ1),HX0,HX1,s=>HE*.6-Math.abs(s+8)*.5,{w:1.3,cols:BS}); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?PL+(s>DZ1-3?6:0):HE*.7-Math.abs(s-HZ0)*.3,{w:1.3,cols:BS}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>HE*.75,{w:1.3,cols:BS}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>HE*.8-Math.max(0,s)*.4,{w:1.3,cols:BS});
  portals(H,{beams:0,foot:1,cols:BW,y1:(x,e)=>e>0?[21,18.5,23,16,14][COLX.indexOf(x)]:HE*.8}); C.brokenroof({...HROOF,x1:-7,y:HE*.62,keep:.5,drop:8}); C.solar(-19.4,1.0,HE*.62+.1,{n:2,k:1.4,burnt:1}); { const L=[],p=[[COLX[1],17.6,HZ1+.4],[COLX[1]+1.2,PL+1,HZ0+7]],q=[[COLX[3],15.4,HZ0+1],[COLX[3]-1,PL+1.4,HZ1-2]]; [p,q].forEach(([a,b])=>{ for(let k=0;k<6;k++) C.beam(L,a.map((v,i)=>v+(b[i]-v)*k/6),a.map((v,i)=>v+(b[i]-v)*(k+.96)/6),1.1,1.1,shade(pick(BW),.12)); }); mesh(L); }
  // the name board slid down in front of the hall
  { const n0=H.root.children.length,L=[]; for(let i=0;i<7;i++) for(let j=0;j<4;j++) if(H.R()>.16) bb(L,-.5,0,-2.6+j*1.3,-1.34+j*1.3,-6+i*1.72,-4.32+i*1.72,shade(pick(BW),.14)); mesh(L); C.hsign(face('x',0),0,0,'מספנה',{size:2.1,pad:.4,q:[190,184,170],bg:[34,62,68]}); const g=H.group(HX1+1.6,13.4,-6.2),k=H.root.children.slice(n0).filter(o=>o!==g); k.forEach(o=>g.add(o)); g.rotation.set(.2,0,.12,'YXZ'); const M=[]; [-10.6,-1].forEach(z=>bb(M,HX1-.8,HX1+1.4,PL,13,z-.5,z+.5,shade(pick(BW),.1))); mesh(M); }
  rubble(HX0+1,HX1-1,HZ0+1,HZ1-1,4.4,240,{ember:.1,cols:[...BS,...BW,...BURNT]});
  C.solid(ANN,0,.4,m.slab); { const h=[[AX0+1,-13,4.5,6.9],[AX0+1,-13,8.4,10.6],GATE]; C.brokenwall(face('z',AZ1),AX0,AX1-3.2,s=>AE-.4-Math.max(0,s+15)*.6,{kind:CR,holes:h}); C.brokenwall(face('x',AX1),AZ0,AZ1-3.2,s=>5.4,{kind:CR}); const L=[]; C.strip(L,C.segs(ANN,0,1.2).filter(s=>s.side==='pp'),.3,3.9,-.4,.05,()=>pick(BW)); C.strip(L,C.segs(ANN,0,1.2).filter((s,i)=>s.side==='pp'&&i%2),3.9,6.2,-.4,.05,()=>pick(BW)); mesh(L); steelframe(AX0+.8,AX1-1.6,AZ0+1,AZ1-.8,9,{nx:6,nz:2,floors:2,cols:[[112,106,95],[92,87,78]],brace:0}); C.brokenroof({...AROOF,x1:-6,r:0,y:8.4,keep:.45,drop:8}); C.solar(-17,8.6,8.4,{n:2,k:1.5,burnt:1}); } broken(flipF(face('z',AZ0+.4)),AX0,AX1,s=>AE*.7,{cols:BW}); trim(face('z',AZ1),AX0+.3,-15,3.6,.3); rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.4,110,{ember:.1,cols:[...BW,...BURNT]});
  slipway(H,{burnt:1});
  const g=subGroup(H); submarine(H,{group:g,x0:-8,cols:(a)=>a>-2&&a<4?pick(BURNT):pick(TILE),burnt:1,tiles:(a,b,t)=>!(a>-3&&a<5&&Math.cos(t)>.2)});
  // the crane: tower stands, the jib broke off and lies across the slip
  { const L=[]; bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[120,118,112]); tube(H,L,[CRX,1.4,CRZ],[CRX,CRH*.8,CRZ],[2.7,2.7],[2.14,2.14],'y',[[150,146,140],[120,116,110],[96,92,88]],{seg:1.75,col:1.35}); H.broken(H.face('x',CRX+2.2),CRZ-2.2,CRZ+2.2,s=>CRH*.8+1.5+Math.sin(s*2)*1.2,{t:.3});
    const A=[CRX-1,CRH*.78,CRZ+1],B=[SX1-2.4,1.2,SZ1+1.4]; [[-1.4,0],[1.4,0],[-1.4,3],[1.4,3]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy*.8,A[2]],[B[0]+dx,B[1]+dy,B[2]],.22,.22,4),[150,112,40]])); for(let i=0;i<10;i++){ const t0=i/10,t1=(i+1)/10,p=t=>A.map((v,k)=>v+(B[k]-v)*t); const a=p(t0),b=p(t1); L.push([bg([a[0]-1.4,a[1],a[2]],[b[0]-1.4,b[1]+3,b[2]],.12,.12,4),[140,104,38]],[bg([a[0]+1.4,a[1],a[2]],[b[0]+1.4,b[1]+3,b[2]],.12,.12,4),[140,104,38]]); }
    mesh(L); }
},

// 2: low heap: hall plinth with burnt stumps, the boat's broken bow on the slip, the crane jib lying across it
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,BURNT,at,GEO,R,J}=H;
  const C=il(H), BS=C.soot(SHEET), BW=C.soot(CR); scorch(HX0,SX1,HZ0,AZ1); block(HX0,HX1,HZ0,HZ1,0,PL,m.slab); block(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,PL,PL+.12,m.rub);
  broken(face('z',HZ1),HX0,HX1,s=>PL+1.8+Math.sin(s*.7)*.8,{w:1.3,cols:BS}); broken(face('x',HX1),HZ0,HZ1,s=>PL+1.4+Math.sin(s)*.5,{w:1.3,cols:BS}); broken(flipF(face('z',HZ0+.6)),HX0,HX1,s=>PL+2.6,{w:1.3,cols:BS}); broken(flipF(face('x',HX0+.6)),HZ0,HZ1,s=>PL+2.2,{w:1.3,cols:BS});
  // heap on the hall floor: burnt sheets, bent beams, a few embers
  { const L=[],Q=[]; for(let i=0;i<320;i++){ const u=R(),v=R(),x=HX0+1+(HX1-HX0-2)*u,z=HZ0+1+(HZ1-HZ0-2)*v,f=Math.sin(Math.PI*u)*Math.sin(Math.PI*v),y=PL+.1+2.6*f*(.3+R()*.7),k=R(); L.push([at(k<.7?GEO(.8+R()*1.6,.18+R()*.3,.6+R()*1.2):GEO(2+R()*2.6,.22,.22),x,y,z,J(.8),R()*3,J(.8)),k<.7?shade(pick(i%3?i%2?BS:BW:BURNT),.35):shade([112,70,50],.4)]); if(R()<.05) Q.push([at(GEO(.4,.12,.3),x,y+.3,z),[255,122,32]]); } mesh(L); mesh(Q,m.sign); }
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,2.2,160,{cols:[...BW,...CR.map(q=>q.map(v=>v*.8)),...BURNT]}); C.brokenwall(face('z',AZ1),AX0,AX1-3,s=>1.7+Math.sin(s*1.3)*.6,{kind:CR}); portals(H,{beams:0,foot:1,cols:BW,y1:(x,e)=>e>0?[6.5,5,7,5.4,4.6][COLX.indexOf(x)]:0,which:COLX}); slipway(H,{burnt:1,cradles:0,ways:1});
  const g=H.group(PIV[0]-3,PL+2.4,SUBZ); g.rotation.z=-ANG; g.scale.set(1,.55,1); submarine(H,{group:g,x0:2,x1:SB[3],sail:0,cols:BURNT,burnt:1,tiles:(a,b,t)=>Math.cos(t)<.6});
  { const L=[]; const A=[CRX-7,1.4,CRZ+4],B=[CRX-1,1.4,SZ1+.6]; [[-1.4,0],[1.4,0],[-1.4,2.4],[1.4,2.4]].forEach(([dx,dy])=>L.push([bg([A[0]+dx,A[1]+dy,A[2]],[B[0]+dx,B[1]+dy*.6,B[2]],.22,.22,4),[140,104,38]])); for(let i=0;i<9;i++){ const t=i/9,p=A.map((v,k)=>v+(B[k]-v)*t); L.push([bg([p[0]-1.4,p[1],p[2]],[p[0]+1.4,p[1]+2.2,p[2]+2.4],.12,.12,4),[130,96,36]]); } bb(L,CRX-3.8,CRX+3.8,0,1.4,CRZ-3.8,CRZ+3.8,[110,108,104]); tube(H,L,[CRX,1.4,CRZ],[CRX,4.6,CRZ],[2.7,2.7],[2.6,2.6],'y',[[120,116,110],[96,92,88]]); mesh(L); }
}});
}
