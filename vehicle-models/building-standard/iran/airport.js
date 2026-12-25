// Iranian airfield (ir-airport), 11 × 3 tiles: the plan, runway, hangar mouth, sliding doors and sockets of `airport`, to the centimetre.
// This one moves in the game: aircraft taxi through the hall and the twelve door leaves slide. So every number below is the US one and only
// the skins changed. Sockets `hangar_park`, `hangar_mouth`, `runway_end` and the leaf groups `doorN0`..`doorS5` are untouched, and the arch
// of the portal springs from the top corners of the old mouth, so the clear opening is still 70 m wide and 27 m high, and more in the middle.
// Iranian: the front of the hall is one giant tiled portal with a pointed arch over the doors and the board فرودگاه (airport) in it; buff brick
// walls with a tall pointed window in every bay and a tile frieze; a pale vault with broad bands of turquoise tile and a row of brick domes on
// the ridge; a square sand concrete control tower with a round glass cab; a travertine operations block with pointed bays; a fire station with a wind tower.
{
const SEED=829;
let FACE;                                                   // set by ir(H): the wall plane maker, for flip().bar
const RIB=[238,227,199], PANE=[[84,130,140],[98,146,154],[70,114,126],[112,158,162]], RED=[206,62,40], RW=[238,235,226], GATE=[[66,146,138],[56,132,126]];   // cream, glass, windsock, door leaves
const VAULT=[[208,200,182],[200,191,173],[215,208,191],[192,183,165]], BAND=[[40,178,164],[28,160,148],[62,194,178],[22,146,138]];   // pale panels and turquoise bands of the roof
const ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]];
const ir=H=>{ FACE=H.face; return H.irKit||(H.irKit=IR(H)); };
// ---------- small geometry writers ----------
const tri=(p,a,b,c,r)=>{ const u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]],n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]]; if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) p.push(...a,...c,...b); else p.push(...a,...b,...c); };
const quad=(p,a,b,c,d,r)=>{ tri(p,a,b,c,r); tri(p,a,c,d,r); };
const geo=(THREE,p)=>{ const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); return g; };
const nrm=(C,r)=>{ const a=[C[2][0]-C[0][0],C[2][1]-C[0][1],C[2][2]-C[0][2]],b=[C[3][0]-C[1][0],C[3][1]-C[1][1],C[3][2]-C[1][2]]; let n=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]; const l=Math.hypot(...n)||1; n=n.map(v=>v/l); if(n[0]*r[0]+n[1]*r[1]+n[2]*r[2]<0) n=n.map(v=>-v); return n; };
// one lapped plate between four corners, lifted along its normal, with thin edges
function plate4(THREE,L,C,r,off,q,k=.035){ const n=nrm(C,r),c=[0,1,2].map(i=>(C[0][i]+C[1][i]+C[2][i]+C[3][i])/4),I=C.map(P=>P.map((v,i)=>v+(c[i]-v)*k)),F=I.map(P=>P.map((v,i)=>v+n[i]*off)),B=I.map(P=>P.map((v,i)=>v-n[i]*.03)),p=[];
  quad(p,F[0],F[1],F[2],F[3],n); for(let i=0;i<4;i++){ const j=(i+1)%4; quad(p,B[i],B[j],F[j],F[i],[0,1,2].map(a=>(F[i][a]+F[j][a])/2-c[a])); } L.push([geo(THREE,p),q]); }
// a surface P(u,v) covered in staggered panels over a dark core; R(u,v) points outwards
function loft(H,P,R,nu,nv,o={}){ const {THREE,shade,pick,add,merge,m}=H, L=[], core=[], off=o.off??.1, st=o.stagger??.5, cols=o.cols||H.CONC, sk=o.skip||(()=>0);
  for(let j=0;j<nv;j++){ const sh=(j%2)*st, v0=j/nv, v1=(j+1)/nv; for(let i=-1;i<nu;i++){ const a=Math.max(0,(i+sh)/nu), b=Math.min(1,(i+1+sh)/nu); if(b-a<.25/nu||sk((a+b)/2,(v0+v1)/2)) continue;
    plate4(THREE,L,[P(a,v0),P(b,v0),P(b,v1),P(a,v1)],R((a+b)/2,(v0+v1)/2),off+H.R()*(o.jit??.03),o.col?o.col(i,j):shade(pick(cols),o.var??.22),o.k??.035); } }
  if(o.core!==0) for(let i=0;i<nu;i++) for(let j=0;j<nv;j++){ if(sk((i+.5)/nu,(j+.5)/nv)) continue; quad(core,P(i/nu,j/nv),P((i+1)/nu,j/nv),P((i+1)/nu,(j+1)/nv),P(i/nu,(j+1)/nv),R((i+.5)/nu,(j+.5)/nv)); }
  if(core.length) add(geo(THREE,core),o.coreM||m.black,0,0,0,o.par||H.root); if(L.length) add(merge(L),o.mt||m.any,0,0,0,o.par||H.root); }
// surface of revolution between (r0,y0) and (r1,y1), angles a0..a1 (angle 0 = +X, PI/2 = +Z)
const rev=(cx,cz,r0,y0,r1,y1,a0,a1)=>[(u,v)=>{ const t=a0+(a1-a0)*u,r=r0+(r1-r0)*v; return [cx+Math.cos(t)*r,y0+(y1-y0)*v,cz+Math.sin(t)*r]; },(u,v)=>{ const t=a0+(a1-a0)*u; return [Math.cos(t)*(y1-y0),(r0-r1),Math.sin(t)*(y1-y0)]; }];
const bil=(A,B,C,D)=>(u,v)=>[0,1,2].map(i=>(A[i]*(1-u)+B[i]*u)*(1-v)+(D[i]*(1-u)+C[i]*u)*v);
// ---------- shared by every state (metres). Same footprint and sockets as the old model: 308 × 84 m (11 : 3). ----------
const XB=-154, XA=-146, XF=-70, XE=154;                    // back of the workshop annex, back wall of the hall, hangar mouth, runway end
const ZI=35, ZO=39.4, ZD=37, ZL=41.4;                       // clear half width inside, outer wall face, runway deck edge, lot edge
const G=2.2, WALL=27, HDR=34, RISE=12;                     // deck top, clear height under the door header (spring line), wall top, roof rise
const HW=ZO+.6, RR=(HW*HW+RISE*RISE)/(2*RISE), RCY=HDR+RISE-RR;   // roof arc
const roofY=z=>RCY+Math.sqrt(Math.max(0,RR*RR-z*z));
const PYL=[XF-9,XF+2.4];                                   // door pylons either side of the mouth (x range), z ZI..ZL
const TW=[-48,-37.8], TR=2.5, TCY=48, TCR=3.2;             // control tower: position, shaft radius, cab floor, cab radius
const FS={x0:-36,x1:-10,z0:-41.4,z1:-36.4,h:7.6};             // crash and rescue station
const FUEL=[-64,-46];                                      // fuel farm x range on the near side
const SOCK={hangar_park:-110, hangar_mouth:XF, runway_end:XE-7};
const SLAB=[[164,155,137],[171,162,144],[157,148,130]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]];
// the tiled portal: its top, top of the arch, how far the arch rises over the clear mouth, its face and back
const PT=50, PAH=44, PAR=PAH-WALL, PX1=XF+2.4, PX0=XF-1.2, BK=2.6;   // BK = scale of the brick
// broad tile bands across the vault, one over every buttress
const BAY=10.6, BX=k=>XA+2+k*BAY, BW=1.9, isBand=x=>{ const t=(x-XA-2)/BAY; return Math.abs(t-Math.round(t))*BAY<BW; };
const OPS={kind:'flat',x0:-60,x1:-38,z0:-40.8,z1:-35.4,y:9.6,over:.75,p:1.0,bh:.5,merlons:{w:2,h:1.4}}, STN={kind:'flat',x0:FS.x0+.4,x1:FS.x1-.2,z0:FS.z0+.6,z1:FS.z1-.2,y:FS.h,over:.45,p:.9,bh:.5,merlons:{w:2,h:1.4}};
const HOSE={x0:-12.4,x1:-9.4,z0:-41.2,z1:-38.4,r:0}, HH=FS.h+6.2;
const flip=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// raised runway deck with precast edge panels, concrete slabs, hangar floor. from/to limit it along X for construction
function deck(H,{x1=XE,slabs=1,burnt=0,craters=[],hall=0}={}){ const {face,skin,bx,m,CONC,BURNT}=H; const cols=burnt?BURNT:CONC, PB={tw:2.3,th:1.1,cols,mt:m.any};
  bx(XA,Math.min(x1,XE),0,G-.03,-ZD,ZD,m.slab); bx(XA,XF,0,G-.03,-ZO,ZO,m.slab);
  skin(face('z',ZD),XF,Math.min(x1,XE),.05,G-.05,PB); skin(flip(face('z',-ZD)),XF,Math.min(x1,XE),.05,G-.05,PB); if(x1>=XE) skin(face('x',XE),-ZD,ZD,.05,G-.05,PB);
  if(!slabs) return; const xr=Math.min(x1,XE), crater=(x,z)=>craters.some(([cx,cz,r])=>Math.hypot(x-cx,z-cz)<r);
  const nx=Math.max(1,Math.round((xr-XF)/7.5)); for(const [a,b,c,n] of [[-ZD,-23,SLAB,3],[-23,23,ASP,10],[23,ZD,SLAB,3]]) loft(H,(u,v)=>[XF+(xr-XF)*u,G,a+(b-a)*v],()=>[0,1,0],nx,n,{cols:burnt?BURNT:c,off:.05,var:.05,stagger:c===ASP?.5:0,coreM:m.dark,skip:(u,v)=>crater(XF+(xr-XF)*u,a+(b-a)*v)});
  loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:burnt||hall?BURNT:FLOOR,off:.05,var:.05,stagger:0,coreM:m.dark}); }
// runway paint, edge and end lights, taxi line into the hangar
function markings(H,{x1=XE,lights=1}={}){ const {mesh,bb,at,GEO,cy,m,add,merge}=H, L=[],Q=[],y0=G+.1,y1=G+.16, W=[236,236,232], Y=[226,168,36];
  for(let x=XF+14;x<Math.min(x1,XE-20);x+=14) bb(L,x,x+8,y0,y1,-.5,.5,W);
  for(const s of [-1,1]) bb(L,XF+4,Math.min(x1,XE-2),y0,y1,s*22.4-.35,s*22.4+.35,W);
  if(x1>=XE) for(let k=0;k<14;k++){ const x=XE-70+((k*37)%50), z=((k*13)%9-4)*.9; bb(L,x,x+6+(k%4)*3,y0-.01,y1-.02,z-.6,z+.6,[52,52,52]); }
  if(x1>=XE){ for(let k=0;k<12;k++){ const z=-26+k*4.7; bb(L,XE-14,XE-4,y0,y1,z-1.3,z+1.3,W); } for(const s of [-1,1]){ bb(L,XE-48,XE-36,y0,y1,s*7.5-2.2,s*7.5+2.2,W); for(const x of [XE-74,XE-92]) for(const k of [0,1]) bb(L,x,x+10,y0,y1,s*(10+k*4)-1,s*(10+k*4)+1,W); } }
  bb(L,XA+2,XF+30,y0,y1,-.25,.25,Y); for(let k=0;k<6;k++) bb(L,XF+2+k*1.6,XF+2.8+k*1.6,y0,y1,-4,4,Y);
  for(const s of [-1,1]) bb(L,XA+4,XF-2,y0,y1,s*20-.2,s*20+.2,Y);
  mesh(L); if(!lights) return;
  for(let x=XF+8;x<Math.min(x1,XE-3);x+=15) for(const s of [-1,1]){ L.length=0; Q.push(at(new H.THREE.SphereGeometry(.42,8,6),x,G+.55,s*(ZD-.7))); bb(L,x-.25,x+.25,G,G+.35,s*(ZD-.7)-.25,s*(ZD-.7)+.25,[60,62,64]); mesh(L); }
  add(merge(Q),m.amber); if(x1>=XE){ const R=[],Gr=[]; for(let k=0;k<17;k++){ const z=-32+k*4; (k%2?R:Gr).push(at(new H.THREE.SphereGeometry(.45,8,6),XE-1.2,G+.55,z)); } add(merge(R),m.lamp); add(merge(Gr),m.signG); } }
// the hall: concrete plinth, clad walls with ribbon glazing, pilasters, team trim at the eaves
function walls(H,{upto=1,burnt=0,miss=null,glass=1,trimOn=1}={}){ const C=ir(H),{face,bx,m,shade,pick}=H, top=HDR*upto, bw=(XF-XA-1.2)/8, W=[...Array(8)].map((_,k)=>XA+.6+(k+.5)*bw), ww=5.4, wh=22, sl=6.4;
  for(const s of [-1,1]){ bx(XA,XF,0,top,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const F=s>0?face('z',ZO):flip(face('z',-ZO)), gap=miss&&miss(s), A=W.filter(c=>!gap||c+ww/2<gap[0]||c-ww/2>gap[1]).map(c=>[c,sl]), holes=C.archholes(A,ww,wh), pan=(a,b)=>C.wall(F,a,b,4.2,top-.05,'buff',{k:BK,holes});
    C.wall(F,XA,XF,.05,4.2,'base',{k:1.5}); if(gap){ pan(XA,gap[0]); pan(gap[1],XF); } else pan(XA,XF); C.archwins(F,A,ww,wh,{nx:4,ny:9,rw:.85,rd:.9,warm:.2,glass});
    // stepped buttresses in sand concrete carry the bands of the vault
    const P=[]; for(let k=0;k<=8;k++){ const x=XA+.6+k*bw; for(let y=0;y<top-4;y+=2.8) F.bb(P,x-.85,x+.85,y+.04,Math.min(top-3.6,y+2.8),0,y<4?1.75:y<12?1.5:y<21?1.25:1.05,shade(pick(C.CONCS),.1)); } H.mesh(P);
    if(trimOn&&upto>=1){ C.frieze(F,XA,XF,HDR-1.9,{h:2.5,d:.8,size:2.5,edge:.45}); C.teamline(F,XA,XF,HDR-4.4,{h:.7,d:1.1}); } }
  // back wall of the hall (behind the annex) up to the roof
  if(upto>=1) { bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); } }
// slab in the shape of the roof arc above the header, between x0 and x1
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,HDR]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,HDR]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
function add2(H,L,mt){ if(L.length) H.add(H.merge(L),mt); }
// vault: pale panels with roof lights between broad bands of turquoise tile, brick domes along the ridge. x0..x1 limits it along X, sheets 0 = bands only
function roof(H,{x0=XA-1,x1=XF+1,ribs=1,sheets=1}={}){ const {m,mesh,at,GEO,shade,pick}=H, C=ir(H), L=[], T=[], NU=36, nb=Math.floor((XF+1-XA-2)/BAY)+1, zz=u=>-HW+2*HW*u;
  if(sheets) for(let k=-1;k<nb;k++){ const a=Math.max(x0,BX(k)+BW), b=Math.min(x1,BX(k+1)-BW); if(b-a<.5) continue; const n=Math.max(1,Math.round((b-a)/2.2));
    loft(H,(u,v)=>[a+(b-a)*u,roofY(zz(v)),zz(v)],(u,v)=>[0,roofY(zz(v))-RCY,zz(v)],n,NU,{off:.14,mt:m.any,stagger:.5,k:.03,col:(i,j)=>(j===24||j===25||j===10||j===11)?shade(pick(PANE),.25):shade(pick(VAULT),.1)}); }
  // tile bands: thick segments standing proud of the panels, with cream edges
  if(ribs) for(let k=0;k<nb;k++){ const x=BX(k); if(x<x0-.1||x>x1+.1) continue; const n=26; for(let i=0;i<n;i++){ const za=zz(i/n),zb=zz((i+1)/n),ya=roofY(za),yb=roofY(zb),l=Math.hypot(zb-za,yb-ya); [-1,1].forEach(o=>{ T.push([at(GEO(BW-.06,1.15,l/2-.06),x+o*BW/2,(ya*3+yb)/4+.25,(za*3+zb)/4,-Math.atan2(yb-ya,zb-za)),shade(BAND[(i+(o>0))%4],.08)],[at(GEO(BW-.06,1.15,l/2-.06),x+o*BW/2,(ya+yb*3)/4+.25,(za+zb*3)/4,-Math.atan2(yb-ya,zb-za)),shade(BAND[(i+1+(o>0))%4],.08)]); L.push([at(GEO(.4,1.3,l-.03),x+o*(BW+.18),(ya+yb)/2+.25,(za+zb)/2,-Math.atan2(yb-ya,zb-za)),shade(RIB,.06)]); }); } }
  if(sheets) for(let k=0;k<nb-1;k++){ const x=(BX(k)+BX(k+1))/2; if(x<x0+2||x>x1-2) continue; C.skydome(x,0,roofY(0)-.3,2.7,{cols:'brick',drum:.6}); }
  // cream gutter beam at both eaves
  if(sheets) for(const s of [-1,1]) for(let x=x0+.2;x<x1-.3;x+=2.65) H.bb(L,x,Math.min(x1,x+2.6),HDR-.3,HDR+.9,s>0?HW-.5:-HW-.35,s>0?HW+.35:-HW+.5,shade(RIB,.08));
  if(L.length) mesh(L); if(T.length) mesh(T,C.TM()); }
// the line of the pointed arch over the mouth: springs at the top corners of the clear opening
const archline=H=>ir(H).headline('persian',2*ZI,PAH,PAR);
// polygon [z,y] extruded between x0 and x1
const zslab=(H,P,x0,x1,mt)=>{ const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; return g; };
const archpts=(H,n=24)=>{ const h=archline(H); return [...Array(n+1)].map((_,i)=>{ const z=-ZI+2*ZI*i/n; return [z,h.yy(z)]; }); };
// behind the arch: door header box girder, glazed tympanum with the board, back gable
function gables(H,{header=1,glass=1}={}){ const C=ir(H),{face,bx,m,glaze,mesh,bb,shade}=H, F=face('x',XF), B=flip(face('x',XA-.6)), hd=archline(H);
  bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); arcSlab(H,XF-.4,XF,m.black); arcSlab(H,XA-.6,XA,m.slab); C.wall(B,-HW,HW,HDR,roofY(0),'buff',{k:BK,top:z=>roofY(z)-.2});
  { const L=[]; F.bb(L,-ZI,ZI,WALL-.02,WALL+.7,0,.9,[96,100,104]); for(let z=-30;z<=30;z+=6) F.bb(L,z-.5,z+.5,WALL+.05,WALL+.3,.2,1.0,[255,226,160]); mesh(L); }
  C.wall(B,-ZO,ZO,.05,HDR,'buff',{k:BK,glaze:5,holes:[[-30,30,0,13]]});
  zslab(H,[[-ZI+.2,WALL+.1],[ZI-.2,WALL+.1],...archpts(H).reverse().map(([z,y])=>[z,Math.max(WALL+.1,Math.min(y,roofY(z)-.2))])],XF-.3,XF+.05,m.black);
  if(!glass) return; const n=16,w=2*ZI/n; for(let k=0;k<n;k++){ const a=-ZI+k*w,b=a+w,t=Math.min(hd.yy(a),hd.yy(b),roofY(a)-.4,roofY(b)-.4); if(t-WALL<2) continue; glaze(F,a+.12,b-.12,WALL+.8,t+.4,2,Math.max(1,Math.round((t-WALL)/2.6)),{warm:.12,fr:0}); } const L=[]; for(let k=1;k<n;k++){ const z=-ZI+k*w; F.bb(L,z-.25,z+.25,WALL+.7,Math.min(hd.yy(z),roofY(z))-.1,.05,.9,shade(RIB,.05)); } mesh(L);
  if(header) C.hsign(face('x',XF+.7),0,32.4,'فرودگاه',{size:4.5,pad:.42}); }
// the giant tiled portal: brick mass with the arch cut out, star tile in a chain band, cream mouldings. part 'done' | 'frame' | 'broken', tiled = height of the tile
function portal(H,{part='done',tiled=PT}={}){ const C=ir(H),{face,m,mesh,shade,at,GEO}=H, F=face('x',PX1), hd=archline(H), raw=part==='frame', top=raw?PAH+3:PT, A=archpts(H), N=28, w=2*ZI/N;
  if(part==='broken'){ const hf=z=>z<-ZI+1?45:z<-8?46-(z+ZI)*.18+1.6*Math.sin(z*.9):0, hs=[...Array(12)].map((_,i)=>{ const a=-ZI+i*2.3; return [a,a+2.3,0,hd.yy(a+1.15)]; }); zslab(H,[[-ZL+.2,0],[-ZI-.1,0],[-ZI-.1,WALL],...A.filter(p=>p[0]<-9).map(([z,y])=>[z,y+.3]),[-9,45],[-ZL+.2,41]],PX0+.3,PX1-.2,m.dark); C.brokenwall(F,-ZL,-8,hf,{kind:'tile',pat:'star',size:5,t:.8,rough:1.6,holes:hs}); C.brokenwall(flip(face('z',-ZL)),PX0,PX1,x=>42,{t:.5}); C.brokenwall(face('x',PX1),ZI,ZL,z=>17,{kind:'tile',pat:'star',size:5,t:.8}); H.bx(PYL[0],PX1-.2,0,14,ZI+.1,ZL-.1,m.dark); return; }
  zslab(H,[[-ZL+.05,0],[-ZI,0],...A,[ZI,0],[ZL-.05,0],[ZL-.05,top-.1],[-ZL+.05,top-.1]],PX0+.1,PX1-.05,m.black);
  const cut=[...Array(N)].map((_,i)=>{ const a=-ZI+i*w; return [a,a+w,0,Math.max(hd.yy(a),hd.yy(a+w))]; }), kb=raw?{cols:C.RAW,k:BK}:{k:BK}; if(raw||tiled<PT) C.wall(F,-ZL,ZL,.05,top,'buff',{cols:C.RAW,k:BK,holes:cut});
  for(const s of [-1,1]){ const G=s>0?face('z',ZL):flip(face('z',-ZL)); C.wall(G,PX0,PX1,.05,top,'buff',kb); } C.wall(flip(face('x',PX0)),-ZL,ZL,HDR+1,top,'buff',{...kb,glaze:raw?0:5}); { const L=[]; for(let i=0;i<20;i++) H.bb(L,PX0-.3,PX1+.5,top-.1,top+.6,-ZL-.3+i*(2*ZL+.6)/20+.02,-ZL-.3+(i+1)*(2*ZL+.6)/20-.02,shade((raw?C.RAW:C.CREAM)[i%3],.06)); mesh(L); }
  // tiled soffit of the arch and its jambs
  if(!raw) for(const s of [-1,1]) C.tiles((u,v,k)=>[u,v,s*(ZI-k)],[PX0+.1,PX1,.3,Math.min(tiled,WALL)],{pat:'lattice',size:3.4,nx:1,k:.02,lift:.02});
  { const p=C.painter(); for(let i=0;i<24;i++){ const a=A[i],b=A[i+1]; p.poly([[XF,a[1],a[0]],[XF,b[1],b[0]],[PX1,b[1],b[0]],[PX1,a[1],a[0]]],shade(raw?C.RAW[i%4]:i%2?C.TURQ[i%5]:C.CREAM[i%3],.06),[XF,80,(a[0]+b[0])/2]); } p.done(raw?undefined:C.TM()); }
  if(raw) return; const M=C.fmap(F,.12), b=3.2, i1=ZL-b-.3, top2=PT-b-.3, on=tiled<PT?(u,v)=>v<tiled:null, o={on};
  const polys=[[[-i1,.4],[-ZI,.4],[-ZI,top2],[-i1,top2]],[[ZI,.4],[i1,.4],[i1,top2],[ZI,top2]]]; for(let i=0;i<N;i++){ const a=-ZI+i*w,c=a+w; polys.push([[a,hd.yy(a)],[c,hd.yy(c)],[c,top2],[a,top2]]); } C.tiles(M,{polys,box:[-i1,i1,.4,top2]},{pat:'star',size:6.2,...o});
  for(const s of [-1,1]) C.tiles(M,s>0?[ZL-b,ZL,.2,PT-b]:[-ZL,-ZL+b,.2,PT-b],{pat:'chain',size:b,nx:1,...o}); C.tiles(M,[-ZL,ZL,PT-b,PT],{pat:'chain',size:b,ny:1,...o});
  { const L=[],q=()=>shade(C.CREAM[1],.05),t=Math.min(tiled,PT); for(let y=0;y<t-.2;y+=4) for(const s of [-1,1]){ F.bb(L,s*(ZL-b-.15)-.32,s*(ZL-b-.15)+.32,y+.03,Math.min(top2,y+4)-.03,0,.5,q()); F.bb(L,s*(ZL-.25)-.32,s*(ZL-.25)+.32,y+.03,Math.min(PT,y+4)-.03,0,.5,q()); } if(tiled>=PT) for(let i=0;i<20;i++){ const a=-ZL+b+i*(2*ZL-2*b)/20; F.bb(L,a+.03,a+(2*ZL-2*b)/20-.03,top2-.17,top2+.47,0,.5,q()); } C.ringbars(L,F,0,0,hd,2*ZI,{rw:1.5,d:1.0,cols:C.CREAM,n:44}); mesh(L); }
  if(tiled>=PT){ C.teamline(F,-ZL,ZL,PT+.1,{h:.8,d:.7}); C.merlons({x0:PX0,x1:PX1,z0:-ZL,z1:ZL},PT+.6,{w:4,h:3.1,d:.9}); } }
// door pylons behind the portal, either side of the mouth: pockets of the door leaves, team band, obstruction light
function pylons(H,{upto=1,burnt=0,raw=0}={}){ const C=ir(H),{face,bx,m}=H, top=(HDR+2)*upto;
  for(const s of [-1,1]){ const z0=s>0?ZI:-41.4, z1=s>0?41.4:-ZI, F=s>0?face('z',41.4):flip(face('z',-41.4)), back=flip(face('x',PYL[0])), a=s>0?ZO:-41.4, b=s>0?41.4:-ZO; bx(PYL[0],PX0+.2,0,top,z0,z1,m.slab);
    if(burnt){ C.brokenwall(F,PYL[0],PX0,x=>top-1.5+Math.sin(x)*1.4,{t:.6}); continue; } const o={k:BK,...(raw?{cols:C.RAW}:{})}; C.wall(F,PYL[0],PX0,.05,4.2,'base',{k:1.5}); C.wall(F,PYL[0],PX0,4.2,top-.05,'buff',o); C.wall(back,a,b,.05,top-.05,'buff',o);
    if(upto>=1&&!raw){ bx(PYL[0]-.2,PX0+.1,top,top+.5,z0-.1,z1+.1,m.slab); C.teamline(F,PYL[0],PX0,HDR-4.4,{h:.7,d:.4}); C.merlons(F,PYL[0],PX0,top+.4,{w:2.6,h:2,d:.7}); C.evapcoolers((PYL[0]+PX0)/2+.2,s*(ZI+ZL)/2,top+.5,{n:1,k:2.4}); H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,PX1-1,PT+4.2,s*(ZL-1.8)); H.add(H.cy(.2,.2,3.6,6),m.steel,PX1-1,PT+2.4,s*(ZL-1.8)); } } }
// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// workshop annex across the back of the hall
function annex(H,{stage=3}={}){ const C=ir(H),{face,bx,m,glaze,trim}=H, h=13; bx(XB,XA,0,h,-30,30,m.slab); const Z=face('z',30), W=[-22.5,-13.5,-4.5,4.5,13.5,22.5];
  const hz=[[XB+1.2,XA-1.2,5.4,9.8]], hx=W.map(z=>[z-2.7,z+2.7,5.4,9.8]); for(const s of [-1,1]) C.wall(s>0?Z:flip(face('z',-30)),XB+.05,XA-.05,.05,h-.05,'conc',{k:1.4,holes:stage<3?[]:hz});
  if(stage<3) return; const B=flip(face('x',XB)); C.wall(B,-29.95,29.95,.05,h-.05,'conc',{k:1.4,holes:hx}); hx.forEach(q=>glaze(B,q[0]+.1,q[1]-.1,5.5,9.7,4,2,{warm:.25,fr:0})); glaze(Z,XB+1.3,XA-1.3,5.5,9.7,4,2,{warm:.25,fr:0}); glaze(flip(face('z',-30)),XB+1.3,XA-1.3,5.5,9.7,4,2,{warm:.25,fr:0});
  C.brow(B,-29,29,10.1,{d:.2,h:.4}); const y=C.flatroof({x0:XB,x1:XA-.6,z0:-30,z1:30,y:h,over:.16,p:.9,band:0}).top; [-21,-7,7,21].forEach(z=>C.evapcoolers(-150.4,z,y,{n:2,k:2.4})); C.watertanks(-149.8,0,y,{n:2,k:2}); C.teamline(Z,XB,XA,h-1.1,{h:.6,d:.3}); }
// control tower: square shaft in sand concrete with window strips, flared round glass cab, catwalk, antennas, rotating radar
function tower(H,{upto=1,burnt=0,cab=1,glass=1}={}){ const {m,mesh,bb,bg,at,GEO,cy,PI,shade,pick,BURNT,THREE,add,merge}=H, [x,z]=TW, top=TCY*upto;
  const K=ir(H), h=2.65, o={x0:x-h,x1:x+h,z0:z-h,z1:z+h}, S=[[H.face('x',o.x1),z],[H.face('z',o.z1),x],[flip(H.face('x',o.x0)),z],[flip(H.face('z',o.z0)),x]];
  if(burnt){ H.bx(x-h+.5,x+h-.5,0,top-4,z-h+.5,z+h-.5,m.dark); S.forEach(([F,c],i)=>K.brokenwall(F,c-h,c+h,s=>top-(i<2?3:.5)+Math.sin(s*1.9+i)*1.6,{kind:'conc',t:.5})); }
  else { H.bx(x-h+.05,x+h-.05,0,top,z-h+.05,z+h-.05,m.black); const N=[]; for(let y=5;y<top-8;y+=5.4) N.push([y,y+4]); S.forEach(([F,c],i)=>{ const hs=i<2?N.map(([a,b])=>[c-.8,c+.8,a,b]):[]; K.wall(F,c-h,c+h,.05,3.4,'base',{k:1.3}); K.wall(F,c-h,c+h,3.4,top,'conc',{k:1.4,holes:hs}); if(hs.length) H.glaze(F,c-.7,c+.7,N[0][0],N[N.length-1][1],1,N.length*2,{warm:.25,fr:0}); });
    if(upto>=1){ K.teamline(S[0][0],z-h,z+h,TCY-4.6,{h:.9,d:.3}); K.teamline(S[1][0],x-h,x+h,TCY-4.6,{h:.9,d:.3}); } }
  if(!cab) return;
  const C=[]; C.push([at(cy(TCR+.4,TR*.9+.2,2.2,16),x,TCY-1.1,z),burnt?[60,58,56]:[40,40,40]],[at(cy(TCR+.8,TCR+.8,.4,16),x,TCY+.2,z),burnt?[56,54,52]:[96,100,104]]);
  for(let i=0;i<10;i++){ const t=(i+.5)/10*2*PI; C.push([at(GEO(.2,5.2,.2),x+Math.cos(t)*(TCR+.25),TCY+3,z+Math.sin(t)*(TCR+.25),0,0,0),burnt?[50,48,46]:[60,64,68]]); }
  C.push([at(cy(TCR+.75,TCR+.7,.9,16),x,TCY+5.95,z),burnt?[56,54,52]:[206,210,212]],[at(cy(TCR*.6,TCR*.6,.9,12),x,TCY+6.5,z),burnt?[56,54,52]:[150,156,160]]);
  for(let i=0;i<16;i++){ const t=i/16*2*PI; C.push([bg([x+Math.cos(t)*(TCR+.75),TCY+.4,z+Math.sin(t)*(TCR+.75)],[x+Math.cos(t)*(TCR+.75),TCY+1.5,z+Math.sin(t)*(TCR+.75)],.04,.04,3),[226,168,36]]); }
  add(merge(C),m.any);
  if(!burnt){ const ring=(r0,y0,r1,y1,nv,q)=>{ const [P,R]=rev(x,z,r0,y0,r1,y1,0,2*PI); loft(H,P,R,16,nv,{stagger:0,off:.14,col:()=>shade(q,.08),core:0,k:.02}); }; ring(TR*.9+.2,TCY-2.4,TCR+.5,TCY-.05,2,RIB); // cream skirt
    // sun-shade rings: thick white slabs under and over the glass, a flat roof with a parapet
    const disc=(r,y0,h,q)=>{ const n=20,S=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; S.push([at(GEO(.9,h,2*r*Math.tan(PI/n)-.05),x+Math.cos(t)*(r-.45),y0+h/2,z+Math.sin(t)*(r-.45),0,-t,0),shade(q,.05)]); } mesh(S); H.add(cy(r-.5,r-.5,h-.06,20),m.slab,x,y0+h/2,z); };
    disc(TCR+.92,TCY-.1,.6,RIB); disc(TCR+.94,TCY+5.45,.65,RIB); disc(TCR+.7,TCY+6.1,.9,RIB); H.add(cy(TCR+.3,TCR+.3,.2,20),m.deck,x,TCY+6.95,z); }
  if(glass&&!burnt){ const G2=[]; for(let i=0;i<10;i++){ const t0=i/10*2*PI+.04,t1=(i+1)/10*2*PI-.04, a=[x+Math.cos(t0)*TCR,TCY+.45,z+Math.sin(t0)*TCR], b=[x+Math.cos(t1)*TCR,TCY+.45,z+Math.sin(t1)*TCR], c=[x+Math.cos(t1)*(TCR+.7),TCY+5.5,z+Math.sin(t1)*(TCR+.7)], d=[x+Math.cos(t0)*(TCR+.7),TCY+5.5,z+Math.sin(t0)*(TCR+.7)]; const p=[]; quad(p,a,b,c,d,[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)]); G2.push([geo(THREE,p),i%4===1?[196,160,92]:shade([80,130,142],.3)]); } add(merge(G2),m.pane); add(cy(TCR-.1,TCR-.1,5,10),m.black,x,TCY+3,z); }
  if(!burnt){ const A=[]; A.push([bg([x+1.2,TCY+6.9,z],[x+1.2,TCY+12,z],.08,.03,4),[200,204,206]],[bg([x-1.4,TCY+6.9,z+.6],[x-1.4,TCY+10.5,z+.6],.06,.03,4),[200,204,206]],[at(cy(.35,.4,.8,10),x-.4,TCY+7.4,z-1.2),[110,114,118]],[at(GEO(.4,.6,4.4),x-.4,TCY+8.0,z-1.2,0,.5,0),[214,216,214]]); add(merge(A),m.any); add(new THREE.SphereGeometry(.3,8,6),m.lamp,x+1.2,TCY+12.2,z); } }
// crash and rescue station: three bays facing the runway, a wind tower for the hoses, roof plant
function station(H,{stage=3}={}){ const C=ir(H),{face,bx,m,shutter}=H, {x0,x1,z1,h}=FS, z0=FS.z0+.4, Z=face('z',z1), X=face('x',x1), D=[[-33,-27],[-25.5,-19.5],[-18,-12]], walls=[[Z,x0,x1],[X,z0,z1],[flip(face('z',z0)),x0,x1],[flip(face('x',x0)),z0,z1]];
  bx(x0,x1,0,h,z0,z1,m.slab); walls.forEach(([F,a,b],i)=>C.wall(F,a,b,.05,h-.05,'buff',{k:1.8,holes:i?[]:D.map(([a,b])=>[a-.5,b+.5,0,5.7])})); if(stage<3) return;
  const L=[]; D.forEach(([a,b])=>{ shutter(Z,a,b,.1,5.2,RED); [[a-.55,a],[b,b+.55]].forEach(([p,q])=>Z.bb(L,p,q,0,5.2,0,.45,RW)); Z.bb(L,a-.55,b+.55,5.2,5.8,0,.7,RW); Z.bb(L,(a+b)/2-.12,(a+b)/2+.12,.1,5.2,.2,.42,RW); }); H.mesh(L); const y=C.seamroof(STN).top; C.evapcoolers(-31,-38.6,y,{n:2,ax:'x',k:1.9}); [-24,-18.4].forEach(q=>C.skydome(q,-38.7,y,1.9,{cols:'brick'}));
  // the hose tower is a wind tower
  C.badgir((HOSE.x0+HOSE.x1)/2,(HOSE.z0+HOSE.z1)/2,HH+3,{w:3,y0:h-.5,kind:'buff',head:.6,k:1.3}); }
// fuel farm on the near side, in a low bund
function fuel(H,{burnt=0}={}){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,burnt?m.rub:m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ if(burnt){ L.push([at(cy(1.6,1.6,len,16),c,1.3,39.5,.25,0,PI/2-.2),[52,50,48]]); continue; } for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),shade(k===2?[196,170,120]:[236,234,226],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
  const T=L.filter(e=>!e[1]).map(e=>e[0]); mesh(L.filter(e=>e[1])); if(T.length) H.add(H.merge(T),m.team); }
// small airside kit on the grass strips: windsock, PAPI, glide slope mast, approach light bar
function airside(H){ const {mesh,bb,bg,at,GEO,cy,m,add,merge,THREE}=H, L=[],Q=[];
  for(let k=0;k<5;k++) L.push([bg([60,k*1.8,40],[60,k*1.8+1.8,40],.2,.2,8),k%2?RW:RED]); for(let k=0;k<5;k++) L.push([at(cy(1.0-k*.12,1.12-k*.12,1.5,10),60+.75+k*1.48,7.9-k*.14,40,0,0,PI2),k%2?[236,236,232]:[206,50,36]]);
  for(let k=0;k<4;k++){ const x=104+k*2.4; L.push([at(GEO(1.4,.8,1.0),x,.6,39.6),[60,62,64]],[at(GEO(.3,.3,.3),x,.2,39.6),[96,100,104]]); Q.push(at(GEO(.9,.3,.1),x,.7,39.05)); }
  L.push([bg([94,0,40.4],[94,11,40.4],.14,.1,6),[214,214,210]],[at(GEO(.6,4,1.6),94,8.6,40.4),[200,204,206]]);
  for(const s of [-1,1]) for(let k=0;k<3;k++){ L.push([at(GEO(.4,1.8,.4),XE-.8,.9,s*(38.8+k*1.0)),[60,62,64]]); Q.push(at(GEO(.3,.3,.5),XE-.6,1.9,s*(38.8+k*1.0))); }
  mesh(L); add(merge(Q),m.lamp); }
const PI2=-Math.PI/2+.08;
// hall interior seen through the mouth: workshop gallery, lights, crane rails
function interior(H){ const {bx,m,mesh,bb,glaze,face,at,GEO}=H, L=[];
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
// operations block at the foot of the tower, facing the runway
function ops(H,{stage=3}={}){ const C=ir(H),{face,m}=H, {x0,x1,z0,z1,y:h}=OPS, Z=face('z',z1);
  if(stage<3){ C.cframe({x0:x0+.4,x1:x1-.4,z0:z0+.4,z1:z1-.2},[4.8,h],{nx:6,nz:1,upto:.9}); return; }
  const X=face('x',x1), P=C.spread(x0+.6,x1-.6,6).map(s=>[s,.9]), Q=[[(z0+z1)/2,.9]]; C.box(OPS,.02,4.8,'trav',{hz:C.archholes(P,2.2,3.3),hx:C.archholes(Q,2.2,3.3)}); C.archwins(Z,P,2.2,3.3,{warm:.25}); C.archwins(X,Q,2.2,3.3,{warm:.25}); C.box(OPS,4.8,h,'trav',{hz:0,hx:0}); C.eggcrate(Z,x0,x1+.6,4.8,h-.4,{nx:7,ny:1,d:.65,cols:C.TRAV}); C.eggcrate(X,z0,z1+.6,4.8,h-.4,{nx:2,ny:1,d:.65,cols:C.TRAV});
  const y=C.seamroof(OPS).top; C.evapcoolers(-55.4,-38.1,y,{n:2,ax:'x',k:1.8}); C.skydome(-41.6,-38.1,y,2.1,{cols:'brick'}); }
// runway distance signs and taxi hold signs along the edges
function signs(H){ const {mesh,bb}=H, L=[]; for(let x=XF+40;x<XE-10;x+=36) for(const s of [-1,1]){ const z=s*(ZD-1.6); bb(L,x-.1,x+.1,G,G+.5,z-.6,z+.6,[60,62,64]); bb(L,x-.15,x+.15,G+.5,G+1.5,z-1.2,z+1.2,[24,24,24]); bb(L,x+.15,x+.2,G+.75,G+1.25,z-.5,z+.5,[236,236,232]); }
  for(const s of [-1,1]){ bb(L,XF+6,XF+6.3,G,G+1.6,s*24-1.4,s*24+1.4,[60,62,64]); bb(L,XF+6.3,XF+6.4,G+.5,G+1.5,s*24-1.3,s*24+1.3,[200,40,30]); } mesh(L); }
function sockets(H){ for(const [name,x] of Object.entries(SOCK)){ const g=H.group(x,G,0); g.name=name; } }
// sliding hangar doors: six telescoping leaves each side of the mouth, under the door header. Each leaf is its own
// group (`doorN0`..`doorN5`, `doorS0`..`doorS5`, 0 at the centre line) built closed at group z = 0; the group is
// moved to its stowed place inside the pylon pocket, so the finished model shows the mouth open. The game bakes
// every leaf as a live part and slides it between the two.
const LEAF=ZI/6, LEAFX=k=>XF-1.3-k*.8;
const leafSpan=k=>[k?k*LEAF-.12:0,(k+1)*LEAF+.12];
const leafStow=k=>ZI+.2-leafSpan(k)[0];
function leaf(H,s,k,{stowed=1}={}){ const {group,add,merge,bb,m,GEO,at}=H, g=group(0,0,stowed?s*leafStow(k):0), [a0,b0]=leafSpan(k), a=Math.min(s*a0,s*b0), b=Math.max(s*a0,s*b0), x1=LEAFX(k), x0=x1-.5, top=WALL+.5, L=[];
  g.name=(s>0?'doorN':'doorS')+k; g.userData.part=g.name;
  bb(L,x0,x1,G+.05,top,a,b,GATE[k%2]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[104,122,132]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,[176,190,196]);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,[176,190,196]);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[96,146,154]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,H.HZ(i)); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }

registerBuilding({ id:'ir-airport', name:'Iranian Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ deck(H); markings(H); walls(H); roof(H); gables(H); portal(H); pylons(H); doors(H); annex(H); interior(H); ops(H); tower(H); station(H); fuel(H); airside(H); signs(H); sockets(H); },
// 1: piles and ground beams, hall floor and half the runway slab, first stubs of the hall columns, materials, fence posts
build1(H){ const {mesh,bb,at,GEO,shade,pick,m,siteboard,PRIMER,CONC,YEL}=H; H.bx(XA,XF,0,G,-ZO,ZO,m.slab); loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:FLOOR,off:.05,var:.05,stagger:0,core:0}); H.bx(XF,40,0,1.0,-ZD,ZD,m.rub); loft(H,(u,v)=>[XF+(40-XF)*u,1.0,-ZD+2*ZD*v],()=>[0,1,0],14,8,{cols:[[124,120,112],[132,128,120],[116,112,106]],off:.05,var:.1,core:0}); H.bx(40,XE,0,.4,-ZD,ZD,m.rub);
  const L=[]; for(let x=46;x<XE;x+=12) for(const z of [-30,-15,0,15,30]) bb(L,x-.4,x+.4,.4,1.0,z-.4,z+.4,[150,148,142]);
  for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.35,x+.35,G,8,s*(ZO-1)-.35,s*(ZO-1)+.35,shade(pick(PRIMER),.15)); }
  for(let k=0;k<12;k++) bb(L,-60+(k%4)*3,-57.6+(k%4)*3,G+.1+(k>>2)*.5,G+.55+(k>>2)*.5,18,20,shade(pick(CONC),.1)); for(let k=0;k<8;k++) bb(L,-60,-40,G+.1+(k>>1)*.3,G+.35+(k>>1)*.3,-20+(k%2)*.4,-19.7+(k%2)*.4,shade(pick(PRIMER),.2));
  { const C=ir(H); for(const s of [-1,1]){ const a=s>0?ZI:-ZL,b=s>0?ZL:-ZI; H.bx(PX0,PX1-.1,0,7.4,a+.1,b-.1,m.black); C.wall(H.face('x',PX1),a,b,.05,7.6,'buff',{k:BK,cols:C.RAW}); C.wall(s>0?H.face('z',ZL):H.face('z',-ZI),PX0,PX1,.05,7.6,'buff',{k:BK,cols:C.RAW}); } for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-34+i*3,-31.2+i*3,1.05+k*1.2,2.2+k*1.2,26,29,shade(pick(i>1?C.TURQ:C.RAW),.12)); }
  H.bx(TW[0]-3.4,TW[0]+3.4,0,1.2,TW[1]-3.4,TW[1]+3.2,m.slab); mesh(L); siteboard(-40,30,G); },
// 2: hall frame and arch ribs in primer, header truss, runway slab laid, tower shaft halfway with its jump form, station frame
build2(H){ const {mesh,bb,bg,at,GEO,shade,pick,m,siteboard,steelframe,scaffold,face,PRIMER,lattice}=H; deck(H); markings(H,{lights:0}); annex(H,{stage:1});
  const L=[]; for(const s of [-1,1]) for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8; bb(L,x-.35,x+.35,G,HDR,s*(ZO-1)-.35,s*(ZO-1)+.35,shade(pick(PRIMER),.15)); }
  roof(H,{x0:XA-1,x1:-98,sheets:0}); for(let x=XA+2;x<=XF;x+=10.6) for(let k=0;k<20;k++){ if(x<-98) break; const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za),za],[x,roofY(zb),zb],.5,.5,4),shade(pick(PRIMER),.15)]); }
  for(const s of [-1,1]) L.push([bg([XA,HDR,s*(ZO-1)],[XF,HDR,s*(ZO-1)],.35,.35,4),shade(pick(PRIMER),.15)]);
  lattice(L,[XF-3,WALL+3.5,-ZO],[XF-3,WALL+3.5,ZO],[1,0,0],[0,1,0],3.2,PRIMER[0],.22);
  portal(H,{part:'frame'}); pylons(H,{upto:.6,raw:1});
  mesh(L); tower(H,{upto:.55,cab:0}); const J=[]; const [x,z]=TW, y=TCY*.55; for(let i=0;i<8;i++){ const t=i/8*2*Math.PI; J.push([at(GEO(1.2,2.2,2.2),x+Math.cos(t)*(TR+.6),y+.6,z+Math.sin(t)*(TR+.6),0,-t,0),[196,150,92]]); } mesh(J);
  steelframe(FS.x0+.3,FS.x1-.3,FS.z0+.7,FS.z1-.3,FS.h,{nx:4,nz:1,floors:1}); ops(H,{stage:2}); scaffold(face('z',30),XB+.5,XA-.5,10,.3); siteboard(-40,30,G); },
// 3: hall clad but one bay, roof sheeted over the back half, ribs bare at the front, tower cab framed, station closed
build3(H){ const {mesh,siteboard,scaffold,face}=H; deck(H); markings(H); walls(H,{miss:s=>s>0?[-100,-80]:null}); roof(H,{x0:XA-1,x1:-104}); roof(H,{x0:-104,x1:XF+1,sheets:0}); gables(H,{glass:0}); portal(H,{tiled:36}); pylons(H); for(const s of [-1,1]) scaffold(face('x',PX1),s>0?ZI+.4:-ZL+.4,s>0?ZL-.4:-ZI-.4,46,.4); annex(H); interior(H);
  ops(H); tower(H,{glass:0}); station(H); fuel(H); scaffold(face('z',ZO),-101,-79,30,.4); siteboard(-40,30,G); sockets(H); },
// 1 destroyed: roof torn off with a few bent ribs and hanging sheets, walls burnt and ragged, header down on one side, tower snapped with its
// cab on the ground, runway cratered
destroyed1(H){ const C=ir(H),{mesh,bb,bg,at,GEO,shade,pick,m,scorch,rubble,broken,face,group,cy,BURNT}=H; const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4]], BP=C.soot(C.BUFF), BS=C.soot(C.JER), BG=C.soot(BAND);
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); rubble(x-r,x+r,z-r,z+r,1.4,30,{ember:.1}); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  const L=[]; for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)), hf=x=>16+9*Math.sin(x*.13+s)+(x>-90?-6:0); H.bx(XA,XF,0,6,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,hf,{t:.6,cols:BP});
    for(let k=0;k<=8;k++){ const x=XA+.6+k*(XF-XA-1.2)/8, y=Math.max(4,hf(x)+2); F.bb(L,x-.6,x+.6,0,y,0,.7,shade([140,136,128],.2)); } }
  broken(flip(face('x',XA-.6)),-ZO,ZO,z=>22-Math.abs(z)*.2,{cols:BP}); H.bx(XB,XA,0,6,-30,30,m.rub); broken(face('z',30),XB,XA,x=>9,{cols:BP}); broken(flip(face('x',XB)),-30,30,z=>8+2*Math.sin(z*.3),{cols:BP});
  const drop=t=>9+100*t; for(const x of [XA+12.6,XA+33.8,XA+55]) for(let k=0;k<7;k++){ if(!k) bb(L,x-.35,x+.35,0,HDR-9,-ZO+.3,-ZO+1,[64,60,56]); const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,roofY(za)-drop(k/20),za],[x+k*.4,roofY(zb)-drop((k+1)/20),zb],.42,.42,4),[64,60,56]]); }
  // broken shell still hanging on the bent ribs, more of it on the hall floor
  loft(H,(u,v)=>{ const t=v*.34,z=-HW+2*HW*t; return [XA+12+(XF-XA-32)*u,roofY(z)-drop(t)+.4,z]; },(u,v)=>[0,1,-.4],20,6,{cols:BG,off:.14,var:.3,jit:.5,core:0,skip:(u,v)=>v>.45+.4*Math.sin(u*19)||H.R()<.1});
  for(let i=0;i<46;i++) L.push([at(GEO(1.9,.14,3+H.R()*3),XA+4+H.R()*66,G+1.6+H.R()*3.6,-30+H.R()*60,H.J(.5),H.R()*6,H.J(.5)),shade(pick(i%3?BAND:BG),.3)]);
  portal(H,{part:'broken'}); C.sherds(XF+3,XF+20,-34,34,170,{h:.6,k:3}); H.bx(XF-6,XF,G,8,-ZO,-4,m.rub); { const g=group(XF-3,10.8,16); g.rotation.set(.3,0,.06); H.add(GEO(6,7,44),m.rub,0,0,0,g); const F=[]; for(let i=0;i<18;i++) for(let j=0;j<3;j++) if(H.R()>.15) bb(F,3,3.2,-3.4+j*2.27,-1.2+j*2.27,-22+i*2.44,-19.65+i*2.44,shade(pick(BP),.2)); H.add(H.merge(F),m.any,0,0,0,g); const sn=H.root.children.length; C.hsign(H.face('x',3.2),-4,.6,'فرودگاه',{size:3,frame:0}); H.root.children.slice(sn).forEach(o=>g.add(o)); }
  mesh(L);
  pylons(H,{upto:.6,burnt:1}); scorch(XA+1,XF-1,-ZI+1,ZI-1); C.sherds(XA+4,XF-2,-ZI+2,ZI-2,140,{h:5,k:2.6}); rubble(XA+2,XF-2,-ZI+1,ZI-1,5,520,{ember:.08,cols:[...BP,...BG,...H.BURNT]});
  H.bx(-60,-38,0,.6,-41,-35,m.rub); C.brokenwall(face('z',-35),-60,-38,x=>8-Math.abs(x+54)*.35,{kind:'trav'}); C.brokenwall(face('x',-38),-41,-35,z=>5,{kind:'trav'}); C.brokenroof({...OPS,merlons:0,y:7.6,keep:.35,drop:6}); 
  tower(H,{upto:.62,burnt:1,cab:0}); rubble(TW[0]-4,TW[0]+12,-ZD+1,-26,3,60,{ember:.1});
  // the cab lies on the apron below the shaft
  { const x=-33,z=-27, g=group(x,G+2.6,z); g.rotation.set(.35,.4,1.15); const K=[]; for(let i=0;i<16;i++) for(let j=0;j<3;j++){ if(H.R()<.16) continue; const t=(i+.5)/16*2*Math.PI, r=j===2?TCR+.9:TCR+.2, y=j===2?2.2:-2.6+j*1.1; K.push([at(GEO(.2,1.02,2*r*Math.tan(Math.PI/16)-.05),Math.cos(t)*r,y,Math.sin(t)*r,0,-t,0),shade(C.K(j===2?RIB:RW,.72),.2)]); } K.push([at(cy(TCR+.1,TCR+.1,.4,16),0,-1.0,0),[60,58,56]],[at(cy(.8,TCR+1.1,1.4,16),0,3.3,0),C.K(VAULT[0],.7)]); for(let i=0;i<8;i++){ const t=i/8*2*Math.PI; K.push([at(GEO(.25,3.4,.25),Math.cos(t)*(TCR+.2),.6,Math.sin(t)*(TCR+.2)),[50,48,46]]); } H.add(H.merge(K),m.any,0,0,0,g); H.add(cy(TCR-.3,TCR-.3,4.6,12),m.black,0,.3,0,g); }
  const {x0,x1,z0,z1}=FS; H.bx(x0,x1,0,.5,z0,z1,m.rub); C.brokenwall(face('z',z1),x0,x1,x=>6-Math.abs(x+23)*.25,{}); C.brokenwall(face('x',x1),z0,z1,z=>5.4,{}); C.badgir(-10.9,-39.8,HH+3,{w:3,kind:'buff',head:.5,part:'broken'}); rubble(x0,x1,z0,z1,2,40,{cols:BS}); fuel(H,{burnt:1}); },
// 2 destroyed: low walls and heaps where the hall stood, tower stump, craters on the runway
destroyed2(H){ const C=ir(H),{m,scorch,rubble,broken,face,at,GEO,bg,mesh,shade,pick}=H, BP=C.soot(C.BUFF), BS=C.soot(C.JER), BG=C.soot(BAND); const cr=[[-20,8,5],[30,-12,6],[88,16,5],[120,-4,4.5],[-50,-14,4],[60,4,5]];
  deck(H,{burnt:0,craters:cr,hall:1}); markings(H,{lights:0}); for(const [x,z,r] of cr){ scorch(x-r-2,x+r+2,z-r-2,z+r+2); H.add(H.cy(r,r*.8,.3,12),m.rub,x,G-.12,z); }
  for(const s of [-1,1]){ const F=s>0?face('z',ZO):flip(face('z',-ZO)); H.bx(XA,XF,0,3,s>0?ZI:-ZO,s>0?ZO:-ZI,m.rub); broken(F,XA,XF,x=>5+3*Math.sin(x*.21+s),{t:.6,cols:BP}); }
  rubble(XB+2.5,XF-1,-ZO+1,ZO-1,9,700,{ember:.05,cols:[...BP,...BG,...BS,...BAND]}); C.brokenwall(face('z',FS.z1),FS.x0,FS.x1,x=>2+Math.sin(x),{}); { const F=face('x',PX1); for(const [a,b,h] of [[-ZL,-ZI,13],[ZI,ZL,7]]){ H.bx(PYL[0]+2,PX1-.2,0,h-3,a+.2,b-.2,m.dark); C.brokenwall(F,a,b,z=>h,{kind:'tile',pat:'star',size:5,t:.8,rough:1.4}); C.brokenwall(b<0?face('z',b):face('z',ZL),PYL[0]+2,PX1,x=>h-2,{t:.6}); } C.sherds(XF-30,XF+14,-34,34,220,{h:3,k:3}); } rubble(FS.x0,FS.x1,FS.z0+.5,FS.z1,2.4,60);
  const L=[]; for(const x of [XA+22,XA+54]) for(let k=0;k<6;k++){ const za=-HW+2*HW*k/20, zb=-HW+2*HW*(k+1)/20; L.push([bg([x,G+8-k*1.1,za*.6],[x+.6,G+8-(k+1)*1.1,zb*.6],.42,.42,4),[64,60,56]]); }
  for(let i=0;i<60;i++){ const x=XA+4+H.R()*66, z=-32+H.R()*64, f=Math.sin(Math.PI*(x-XB)/(XF-XB))*Math.sin(Math.PI*(z+ZO)/(2*ZO)); L.push([at(GEO(1.9,.14,3+H.R()*3),x,Math.max(G+.5,8*f)+H.R(),z,H.J(.5),H.R()*6,H.J(.5)),shade(C.K(pick(i%2?BAND:VAULT),.8),.3)]); } mesh(L);
  tower(H,{upto:.18,burnt:1,cab:0}); fuel(H,{burnt:1}); C.brokenwall(face('z',-35),-60,-38,x=>2.2+Math.sin(x*.7),{kind:'trav'}); rubble(-60,-38,-41.2,-35,2.4,50); }
}); }
