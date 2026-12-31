// German airfield (de-airport), 11 × 3 tiles: plan, runway, hangar mouth, sliding doors and sockets of `airport`, to the centimetre. This one moves in
// the game: aircraft taxi through the hall and the twelve door leaves slide. Sockets `hangar_park`, `hangar_mouth`, `runway_end` and the leaf groups
// `doorN0`..`doorS5` are untouched; the clear opening is 70 m wide and 27 m high.
// German: a hall clad in larch boards under black steel trusses, the same black crosses in every bay of the long sides, white pylons, a dark roof with
// long solar fields, the yellow board FLUGHAFEN over the doors; a white round control tower with slim fins below a glass cab; the operations house
// and the fire station in white render under steep red tiled roofs with dormers.
{
const SEED=829;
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
// ---------- the numbers of `airport` (metres): footprint, mouth and sockets must not change ----------
const XB=-154, XA=-146, XF=-70, XE=154;                    // back of the workshop annex, back wall of the hall, hangar mouth, runway end
const ZI=35, ZO=39.4, ZD=37, ZL=41.4;                       // clear half width inside, outer wall face, runway deck edge, lot edge
const G=2.2, WALL=27, HDR=34, RISE=12;                     // deck top, clear height under the door header (spring line), wall top, roof rise
const HW=ZO+.6, RR=(HW*HW+RISE*RISE)/(2*RISE), RCY=HDR+RISE-RR;   // roof arc
const roofY=z=>RCY+Math.sqrt(Math.max(0,RR*RR-z*z));
const PYL=[XF-9,XF+2.4];                                   // door pylons either side of the mouth (x range), z ZI..ZL
const TW=[-48,-37.8], TR=2.5, TCY=48, TCR=3.2;             // control tower: position, shaft radius, cab floor, cab radius
const FS={x0:-36,x1:-10,z0:-41.4,z1:-36.4,h:7.6};             // crash and rescue station
const HB={x0:XA+.6,n:8,w:(XF-XA-1.2)/8};                     // bays of the side walls
const FUEL=[-64,-46];                                      // fuel farm x range on the near side
const SOCK={hangar_park:-110, hangar_mouth:XF, runway_end:XE-7};
const SLAB=[[150,150,146],[158,158,154],[144,144,140]], ASP=[[76,78,80],[82,84,86],[72,74,76],[86,88,90]], FLOOR=[[164,164,160],[172,172,168],[156,156,152]], ROOF=[[74,78,84],[66,70,76],[84,88,94],[61,64,71]], PV=[[34,42,58],[40,49,66],[30,37,52]], LARCH=[[196,140,86],[184,130,78],[208,153,99],[174,120,70]], BLK=[40,43,47], WHT=[[240,238,230],[232,230,221],[246,244,238]];
const DE1=H=>H.deKit||(H.deKit=DE(H));
// the hall: clinker foot, larch boards between black posts, a giant cross in every bay, ribbon of glass above
function walls(H){ const C=DE1(H), {bx,m,face,skin,glaze,trim,mesh}=H;
  for(const s of [-1,1]){ bx(XA,XF,0,HDR,s>0?ZI:-ZO,s>0?ZO:-ZI,m.slab); const F=s>0?face('z',ZO):C.flip(face('z',-ZO)), L=[]; C.wall(F,XA,XF,.05,4,'klinker',{k:2}); skin(F,XA,XF,4.1,HDR-.05,{tw:1.25,th:3.1,cols:LARCH,mt:m.any,holes:[[XA+1.5,XF-1.5,22,28.6]]}); glaze(F,XA+1.5,XF-1.5,22,28.6,46,3,{warm:.14});
    F.bb(L,XA,XF,3.8,4.6,0,.7,BLK); F.bb(L,XA,XF,21.2,22,0,1.1,BLK); F.bb(L,XA,XF,28.6,29.3,0,1.1,BLK); for(let k=0;k<HB.n;k++){ const a=HB.x0+k*HB.w,b=a+HB.w; F.bar(L,[a,4.6],[b,21.4],.6,.75,BLK); F.bar(L,[b,4.6],[a,21.4],.6,.8,BLK); } for(let k=0;k<=HB.n;k++){ const x=HB.x0+k*HB.w; F.bb(L,x-.5,x+.5,0,HDR,0,1.25,BLK); } F.bb(L,XA,XF,HDR-.5,HDR+.6,0,1.0,[226,226,220]); mesh(L); trim(F,XA,XF,HDR-1.8,.8); }
  bx(XA-.6,XA,0,HDR,-ZO,ZO,m.slab); }
// curved roof: anthracite sheets, two long solar fields on each side, roof lights along the ridge, thin light ribs over the posts
function roof(H){ const {m,mesh,bg,at,GEO,shade,pick}=H, x0=XA-1, x1=XF+1, zz=v=>-HW+2*HW*v, L=[], n=39, pv=j=>(j>=5&&j<16)||(j>=24&&j<35);
  loft(H,(u,v)=>[x0+(x1-x0)*u,roofY(zz(v)),zz(v)],(u,v)=>[0,roofY(zz(v))-RCY,zz(v)],n,40,{off:.14,mt:m.any,stagger:0,k:.03,col:(i,j)=>pv(j)&&i%10!==9&&i>0?shade(pick(PV),.22):j>17&&j<22&&i%5<3?shade([112,156,164],.2):shade(pick(ROOF),.16)});
  for(let k=0;k<=HB.n;k++){ const x=HB.x0+k*HB.w; for(let i=0;i<20;i++){ const a=zz(i/20),b=zz((i+1)/20); L.push([bg([x,roofY(a)+.45,a],[x,roofY(b)+.45,b],.36,.36,4),[206,206,198]]); } } for(const e of [x0,x1]) for(let i=0;i<20;i++){ const a=zz(i/20),b=zz((i+1)/20); L.push([bg([e,roofY(a),a],[e,roofY(b),b],.6,.6,4),BLK]); }
  for(let k=0;k<HB.n;k++){ const x=HB.x0+(k+.5)*HB.w; L.push([at(GEO(4,1.2,1.8),x,roofY(0)+.8,0),[150,156,160]],[at(GEO(4.4,.25,2.2),x,roofY(0)+1.5,0),BLK]); } mesh(L); }
// front: header with the yellow board, larch gable under a black steel truss; back gable in larch
function gables(H){ const C=DE1(H), {face,skin,bx,m,trim,mesh}=H, F=face('x',XF), L=[], Q=[], n=12, X=k=>-HW+1.2+k*(2*HW-2.4)/n, T=z=>roofY(z)-.7;
  bx(XF-6,XF,WALL,HDR,-ZO,ZO,m.slab); C.wall(F,-ZO,ZO,WALL+.05,HDR-.05,'weiss',{k:1.8}); trim(F,-ZO,ZO,WALL+.75,.8); F.bb(L,-ZO,ZO,WALL-.6,WALL,0,.9,BLK); for(let z=-30;z<=30;z+=6) F.bb(Q,z-.5,z+.5,WALL-.4,WALL-.2,.2,1.0,[255,226,160]);
  arcSlab(H,XF-.4,XF,m.slab); skin(F,-HW+.8,HW-.8,HDR+.1,roofY(0)-.3,{top:z=>roofY(z)-.4,tw:1.25,th:2.8,cols:LARCH,mt:m.any});
  F.bb(L,-HW+.3,HW-.3,HDR-.3,HDR+.7,0,1.5,BLK); for(let k=0;k<=n;k++){ const z=X(k); if(T(z)-HDR>1.2) F.bb(L,z-.32,z+.32,HDR,T(z),0,1.2,BLK); if(k<n){ const w=X(k+1); F.bar(L,[z,T(z)],[w,T(w)],.8,1.4,BLK); k<n/2?F.bar(L,[z,HDR+.5],[w,T(w)],.55,1.1,BLK):F.bar(L,[z,T(z)],[w,HDR+.5],.55,1.1,BLK); } }
  C.hsign(C.off(F,.4),0,WALL+4.5,'FLUGHAFEN',{size:4.6,pad:.45}); arcSlab(H,XA-.6,XA,m.slab); skin(C.flip(face('x',XA-.6)),-HW,HW,13,roofY(0),{top:z=>roofY(z)-.2,tw:1.25,th:3.1,cols:LARCH,mt:m.any}); mesh(L); mesh(Q,m.sign); }
// white door pylons: stacked door leaves on the front, yellow and black foot, light on top
function pylons(H){ const C=DE1(H), {face,bx,m,mesh,trim}=H, top=HDR+2; for(const s of [-1,1]){ const a=s>0?ZI:-ZL, b=s>0?ZL:-ZI, FX=face('x',PYL[1]), FZ=s>0?face('z',ZL):C.flip(face('z',-ZL)), L=[]; bx(PYL[0],PYL[1],0,top,a,b,m.slab); C.wall(FZ,PYL[0],PYL[1],.05,top,'weiss',{k:1.8}); C.wall(FX,a,b,WALL+.6,top,'weiss',{k:1.8});
    for(let k=0;k<5;k++){ const z=s>0?ZI+.1+k*1.26:-ZI-.1-k*1.26-1.2; FX.bb(L,z,z+1.2,0,WALL+.4,.05+k*.06,.25+k*.06,k%2?LARCH[1]:LARCH[2]); for(let y=5;y<WALL;y+=5.4) FX.bb(L,z+.04,z+1.16,y,y+.3,.25+k*.06,.34+k*.06,BLK); } FX.bb(L,a,b,WALL+.3,WALL+.8,0,.6,BLK); FX.bb(L,a-.05,b+.05,top-.1,top+.5,-(PYL[1]-PYL[0])-.05,.3,[236,234,226]); mesh(L); C.warnband(FX,a+.05,b-.05,.3,2.3,.5); C.warnband(FZ,PYL[0]+.1,PYL[1],.3,2.3,.3); trim(FX,a,b,top-1.9,.7); trim(FZ,PYL[0],PYL[1],top-1.9,.7); H.add(new H.THREE.SphereGeometry(.5,8,6),m.lamp,(PYL[0]+PYL[1])/2,top+.9,s*(ZI+ZL)/2); } }
// workshop annex behind the hall: clinker, ribbon window, solar rows
function annex(H){ const C=DE1(H), {face,flat,trim,bx,m}=H, h=13, B=C.flip(face('x',XB)); bx(XB,XA,0,h,-30,30,m.slab); for(const s of [-1,1]){ const F=s>0?face('z',30):C.flip(face('z',-30)), g=C.bandfenster(F,XB+1,XA-1,7,10,{warm:.3}); C.wall(F,XB,XA,.05,h-.05,'klinker',{k:1.6,holes:[g]}); trim(F,XB,XA,h-.5,.5); } const g=C.bandfenster(B,-28,28,7,10,{w:1.5,warm:.2}); C.wall(B,-30,30,.05,h-.05,'klinker',{k:1.6,holes:[g]}); flat(XB,XA,-30,30,h,{p:.7,o:.25}); C.pvreihen(XB+1.2,XA-1.4,-27,27,h+.15,{step:2.6,d:1.9,w:1.8}); }
// control tower: white round shaft with small windows, slim fins flaring under the cab, glass cab, antennas, radar
function tower(H){ const {m,mesh,bg,at,GEO,cy,PI,shade,pick,THREE,add,merge}=H, [x,z]=TW, C=[], G2=[], A=[], N=20, [P,R]=rev(x,z,TR,0,TR*.9,TCY,0,2*PI), r=TR*.9;
  add(cy(r-.1,TR-.1,TCY,16),m.black,x,TCY/2,z); loft(H,P,R,12,26,{cols:WHT,off:.12,var:.08,core:0}); for(let y=5;y<TCY-13;y+=4.6) for(const t of [.35,1.2]) C.push([at(GEO(.5,2.0,.9),x+Math.cos(t)*(TR-.12),y+(t>1?2.2:0),z+Math.sin(t)*(TR-.12),0,-t,0),[44,60,68]]);
  for(let i=0;i<N;i++){ const t=i/N*2*PI, c=Math.cos(t), s=Math.sin(t); C.push([bg([x+c*(r+.1),TCY-11,z+s*(r+.1)],[x+c*(TCR+.7),TCY-.2,z+s*(TCR+.7)],.11,.17,4),shade([196,140,86],.1)]); } add(cy(r+.3,r+.3,1.1,16),m.team,x,TCY-11.4,z);
  C.push([at(cy(TCR+.9,TCR+.5,.7,20),x,TCY+.05,z),[240,238,230]],[at(cy(TCR+1.1,TCR+.8,.6,20),x,TCY+5.8,z),[240,238,230]],[at(cy(TCR+.95,TCR+.95,.35,20),x,TCY+5.35,z),BLK],[at(cy(TCR*.6,TCR*.6,.9,12),x,TCY+6.5,z),[126,160,136]]); for(let i=0;i<10;i++){ const t=i/10*2*PI; C.push([bg([x+Math.cos(t)*(TCR+.05),TCY+.4,z+Math.sin(t)*(TCR+.05)],[x+Math.cos(t)*(TCR+.75),TCY+5.5,z+Math.sin(t)*(TCR+.75)],.09,.09,4),BLK]); } add(merge(C),m.any);
  for(let i=0;i<10;i++){ const t0=i/10*2*PI+.04,t1=(i+1)/10*2*PI-.04,q=(t,o,y)=>[x+Math.cos(t)*(TCR+o),TCY+y,z+Math.sin(t)*(TCR+o)],p=[]; quad(p,q(t0,0,.45),q(t1,0,.45),q(t1,.7,5.5),q(t0,.7,5.5),[Math.cos((t0+t1)/2),0,Math.sin((t0+t1)/2)]); G2.push([geo(THREE,p),i%4===1?[196,160,92]:shade([80,130,142],.3)]); } add(merge(G2),m.pane); add(cy(TCR-.1,TCR-.1,5,10),m.black,x,TCY+3,z);
  A.push([bg([x+1.2,TCY+6.9,z],[x+1.2,TCY+12,z],.08,.03,4),[200,204,206]],[bg([x-1.4,TCY+6.9,z+.6],[x-1.4,TCY+10.5,z+.6],.06,.03,4),[200,204,206]],[at(cy(.35,.4,.8,10),x-.4,TCY+7.4,z-1.2),[110,114,118]],[at(GEO(.4,.6,4.4),x-.4,TCY+8.0,z-1.2,0,.5,0),[214,216,214]]); add(merge(A),m.any); add(new THREE.SphereGeometry(.3,8,6),m.lamp,x+1.2,TCY+12.2,z); }
// white houses under steep red tiles, dormers to the runway: operations at the foot of the tower, fire station with its hose tower
function houses(H){ const C=DE1(H), {face,bx,m,mesh,shutter,hazard,trim}=H, {x0,x1,z0,z1,h}=FS, D=[[-33,-27],[-25.5,-19.5],[-18,-12]], L=[], K={mat:'biber',kind:'walm',hip:.4,ax:'x',over:.6,fine:1.35};
  { const a=-60,b=-51.2,c=-40.9,d=-35.2,e=7.6,P=C.spread(a+.4,b-.4,3).flatMap(s=>[[s,2.3],[s,5.6]]),Z=face('z',d),X=face('x',b); bx(a,b,0,e,c,d,m.slab); C.fenster(Z,P,1.5,2.0,{rahmen:'sand',shut:C.TANNE,k:1.1,warm:.3}); C.wall(Z,a,b,.05,e,'weiss',{holes:C.holes(P,1.5,2.0)}); [X,C.flip(face('x',a))].forEach(F=>C.wall(F,c,d,.05,e,'weiss',{})); C.wall(C.flip(face('z',c)),a,b,.05,e,'weiss',{}); const r={...K,x0:a,x1:b,z0:c,z1:d,y:e,h:5.4,over:.45,gable:'putz'}; C.seamroof(r); C.gauben(r,'z+',[-57.8,-53.4],{t:.16,w:2.1,h:1.3}); }
  { const Z=face('z',-34.9),a=-51.2,b=-42.5; bx(a,b,0,4.4,-41,-34.9,m.slab); const g=C.bandfenster(Z,a+.6,b-.6,1.4,3.6,{warm:.4}); C.wall(Z,a,b,.05,4.4,'weiss',{holes:[g]}); H.flat(a,b,-41,-34.9,4.4,{p:.4,o:.2}); C.wall(C.flip(face('z',-41)),a,b,.05,4.4,'weiss',{}); }
  { const Z=face('z',z1), X=face('x',x1), r={...K,x0,x1,z0:z0+.6,z1,y:h,h:5.6,over:.55,gable:'putz'}; bx(x0,x1,0,h,z0+.6,z1,m.slab); C.wall(Z,x0,x1,.05,h,'weiss',{holes:D.map(([a,b])=>[a-.7,b+.7,0,5.7])}); [X,C.flip(face('x',x0))].forEach(F=>C.wall(F,z0+.6,z1,.05,h,'weiss',{})); C.wall(C.flip(face('z',z0+.6)),x0,x1,.05,h,'weiss',{});
    D.forEach(([a,b])=>{ shutter(Z,a,b,.1,5.0,[190,56,42]); hazard(Z,a-.6,a,0,5.1,0,.4,1); hazard(Z,b,b+.6,0,5.1,0,.4,1); }); Z.bb(L,x0,x1,5.2,5.6,0,1.2,BLK); C.seamroof(r); C.gauben(r,'z+',[-32,-26,-20],{t:.16,w:2.2,h:1.35}); C.gauben(r,'z+',[-29,-23],{t:.56,w:1.7,h:.9,kind:'fleder'});
    const a=-13.4,b=-10.2,c=-41.2,d=-38.0,e=h+7.6; bx(a,b,0,e,c,d,m.slab); [[face('z',d),a,b],[face('x',b),c,d],[C.flip(face('x',a)),c,d],[C.flip(face('z',c)),a,b]].forEach(([F,p,q],i)=>{ C.fachwerk(F,p,q,h+3.4,e-.05,{step:1.6,w:.3,pat:['x']}); C.wall(F,p,q,h,h+3.4,'weiss',{}); }); C.seamroof({kind:'tent',mat:'biber',x:(a+b)/2,z:(c+d)/2,r:2.9,y:e,h:4.6,n:4,finial:0}); } mesh(L); }
// ---------- unchanged from the US airfield: deck, paint, fuel, airside, interior, sockets, door leaves ----------
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
function deck(H){ const {face,skin,bx,m,CONC}=H; const cols=CONC, x1=XE, PB={tw:2.3,th:1.1,cols,mt:m.any};
  bx(XA,XE,0,G-.03,-ZD,ZD,m.slab); bx(XA,XF,0,G-.03,-ZO,ZO,m.slab);
  skin(face('z',ZD),XF,XE,.05,G-.05,PB); skin(flip(face('z',-ZD)),XF,XE,.05,G-.05,PB); skin(face('x',XE),-ZD,ZD,.05,G-.05,PB);
  const xr=XE;
  const nx=Math.max(1,Math.round((xr-XF)/7.5)); for(const [a,b,c,n] of [[-ZD,-23,SLAB,3],[-23,23,ASP,10],[23,ZD,SLAB,3]]) loft(H,(u,v)=>[XF+(xr-XF)*u,G,a+(b-a)*v],()=>[0,1,0],nx,n,{cols:c,off:.05,var:.05,stagger:c===ASP?.5:0,coreM:m.dark});
  loft(H,(u,v)=>[XA+(XF-XA)*u,G,-ZI+2*ZI*v],()=>[0,1,0],12,10,{cols:FLOOR,off:.05,var:.05,stagger:0,coreM:m.dark}); }
function markings(H,x1=XE){ const {mesh,bb,at,GEO,cy,m,add,merge}=H, L=[],Q=[],y0=G+.1,y1=G+.16, W=[236,236,232], Y=[226,168,36];
  for(let x=XF+14;x<Math.min(x1,XE-20);x+=14) bb(L,x,x+8,y0,y1,-.5,.5,W);
  for(const s of [-1,1]) bb(L,XF+4,Math.min(x1,XE-2),y0,y1,s*22.4-.35,s*22.4+.35,W);
  if(x1>=XE) for(let k=0;k<14;k++){ const x=XE-70+((k*37)%50), z=((k*13)%9-4)*.9; bb(L,x,x+6+(k%4)*3,y0-.01,y1-.02,z-.6,z+.6,[52,52,52]); }
  if(x1>=XE){ for(let k=0;k<12;k++){ const z=-26+k*4.7; bb(L,XE-14,XE-4,y0,y1,z-1.3,z+1.3,W); } for(const s of [-1,1]){ bb(L,XE-48,XE-36,y0,y1,s*7.5-2.2,s*7.5+2.2,W); for(const x of [XE-74,XE-92]) for(const k of [0,1]) bb(L,x,x+10,y0,y1,s*(10+k*4)-1,s*(10+k*4)+1,W); } }
  bb(L,XA+2,XF+30,y0,y1,-.25,.25,Y); for(let k=0;k<6;k++) bb(L,XF+2+k*1.6,XF+2.8+k*1.6,y0,y1,-4,4,Y);
  for(const s of [-1,1]) bb(L,XA+4,XF-2,y0,y1,s*20-.2,s*20+.2,Y);
  mesh(L);
  for(let x=XF+8;x<Math.min(x1,XE-3);x+=15) for(const s of [-1,1]){ L.length=0; Q.push(at(new H.THREE.SphereGeometry(.42,8,6),x,G+.55,s*(ZD-.7))); bb(L,x-.25,x+.25,G,G+.35,s*(ZD-.7)-.25,s*(ZD-.7)+.25,[60,62,64]); mesh(L); }
  add(merge(Q),m.amber); if(x1>=XE){ const R=[],Gr=[]; for(let k=0;k<17;k++){ const z=-32+k*4; (k%2?R:Gr).push(at(new H.THREE.SphereGeometry(.45,8,6),XE-1.2,G+.55,z)); } add(merge(R),m.lamp); add(merge(Gr),m.signG); } }
function arcSlab(H,x0,x1,mt){ const P=[[-HW+.2,HDR]]; for(let k=0;k<=24;k++){ const z=-HW+.2+(2*HW-.4)*k/24; P.push([z,roofY(z)-.25]); } P.push([HW-.2,HDR]); const g=H.extrude(P,x1-x0,mt,0,H.root,0); g.rotation.y=-Math.PI/2; g.position.x=(x0+x1)/2; }
function fuel(H){ const {bx,m,mesh,at,cy,GEO,shade,PI}=H, [x0,x1]=FUEL, z0=37.4, z1=41.6, L=[]; bx(x0,x1,0,.25,z0,z1,m.slab); for(const [a,b,c,d] of [[x0,x1,z1-.3,z1],[x0,x1,z0,z0+.3],[x0,x0+.3,z0,z1],[x1-.3,x1,z0,z1]]) bx(a,b,0,1.0,c,d,m.slab);
  for(const [c,len] of [[-59.5,7.4],[-50.5,7.4]]){ for(const dx of [-2.6,2.6]) L.push([at(GEO(.4,1.2,3.2),c+dx,.85,39.5),[150,148,142]]); for(let k=0;k<5;k++) L.push([at(cy(1.6,1.6,len/5-.06,18),c-len/2+(k+.5)*len/5,2.55,39.5,0,0,PI/2),shade([228,228,222],.05)]); L.push([at(cy(.3,.3,.6,10),c,4.3,39.5),[120,124,128]],[at(GEO(len,.1,.08),c,2.55,41.12),null]); }
  const T=L.filter(e=>!e[1]).map(e=>e[0]); mesh(L.filter(e=>e[1])); if(T.length) H.add(H.merge(T),m.team); }
function airside(H){ const {mesh,bb,bg,at,GEO,cy,m,add,merge,THREE}=H, L=[],Q=[];
  L.push([bg([60,0,40],[60,8,40],.12,.1,6),[214,214,210]]); for(let k=0;k<5;k++) L.push([at(cy(.75-k*.09,.8-k*.09,1.3,10),60+.65+k*1.28,7.6-k*.12,40,0,0,PI2),k%2?[236,236,232]:[226,90,40]]);
  for(let k=0;k<4;k++){ const x=104+k*2.4; L.push([at(GEO(1.4,.8,1.0),x,.6,39.6),[60,62,64]],[at(GEO(.3,.3,.3),x,.2,39.6),[96,100,104]]); Q.push(at(GEO(.9,.3,.1),x,.7,39.05)); }
  L.push([bg([94,0,40.4],[94,11,40.4],.14,.1,6),[214,214,210]],[at(GEO(.6,4,1.6),94,8.6,40.4),[200,204,206]]);
  for(const s of [-1,1]) for(let k=0;k<3;k++){ L.push([at(GEO(.4,1.8,.4),XE-.8,.9,s*(38.8+k*1.0)),[60,62,64]]); Q.push(at(GEO(.3,.3,.5),XE-.6,1.9,s*(38.8+k*1.0))); }
  mesh(L); add(merge(Q),m.lamp); }
const PI2=-Math.PI/2+.08;
function interior(H){ const {bx,m,mesh,bb,glaze,face,at,GEO}=H, L=[];
  bx(XA,XA+.4,G,24,-ZI,ZI,m.inW); const F=face('x',XA+.4); glaze(F,-30,30,10,14,24,1,{warm:.4}); glaze(F,-30,30,4,7.5,24,1,{warm:.35}); F.bx(-31,31,8.8,9.4,0,2.6,m.steel); for(let z=-30;z<=30;z+=6) bb(L,XA+.4,XA+2.6,9.4,10.4,z-.05,z+.05,[226,168,36]);
  for(const s of [-1,1]) bb(L,XA,XF-6,WALL-2,WALL-1.2,s*(ZI-.4)-.4,s*(ZI-.4)+.4,[226,168,36]);
  for(let x=XA+8;x<XF-8;x+=12) for(const z of [-18,0,18]) bb(L,x-2,x+2,WALL+1.2,WALL+1.5,z-.4,z+.4,[255,236,190]);
  mesh(L); }
function signs(H){ const {mesh,bb}=H, L=[]; for(let x=XF+40;x<XE-10;x+=36) for(const s of [-1,1]){ const z=s*(ZD-1.6); bb(L,x-.1,x+.1,G,G+.5,z-.6,z+.6,[60,62,64]); bb(L,x-.15,x+.15,G+.5,G+1.5,z-1.2,z+1.2,[24,24,24]); bb(L,x+.15,x+.2,G+.75,G+1.25,z-.5,z+.5,[236,236,232]); }
  for(const s of [-1,1]){ bb(L,XF+6,XF+6.3,G,G+1.6,s*24-1.4,s*24+1.4,[60,62,64]); bb(L,XF+6.3,XF+6.4,G+.5,G+1.5,s*24-1.3,s*24+1.3,[200,40,30]); } mesh(L); }
function sockets(H){ for(const [name,x] of Object.entries(SOCK)){ const g=H.group(x,G,0); g.name=name; } }
const LEAF=ZI/6, LEAFX=k=>XF-1.3-k*.8;
const leafSpan=k=>[k?k*LEAF-.12:0,(k+1)*LEAF+.12];
const leafStow=k=>ZI+.2-leafSpan(k)[0];
function leaf(H,s,k,{stowed=1}={}){ const {group,add,merge,bb,m,GEO,at}=H, g=group(0,0,stowed?s*leafStow(k):0), [a0,b0]=leafSpan(k), a=Math.min(s*a0,s*b0), b=Math.max(s*a0,s*b0), x1=LEAFX(k), x0=x1-.5, top=WALL+.5, L=[];
  g.name=(s>0?'doorN':'doorS')+k; g.userData.part=g.name;
  bb(L,x0,x1,G+.05,top,a,b,k%2?LARCH[1]:LARCH[2]);
  for(let z=a+LEAF/3;z<b-.5;z+=LEAF/3) bb(L,x1,x1+.05,G+1.2,top-.4,z-.05,z+.05,[120,78,44]);
  for(let y=G+3.2;y<WALL-1;y+=3.4) bb(L,x1,x1+.1,y,y+.2,a+.2,b-.2,BLK);
  for(const z of [a,b-.26]) bb(L,x1,x1+.12,G+.05,top,z,z+.26,BLK);
  bb(L,x1,x1+.07,G+.05,G+1.3,a+.12,b-.12,[58,62,66]); bb(L,x1,x1+.07,15.2,16.8,a+.6,b-.6,[72,120,132]);
  if(k===0){ const e=s>0?a:b-.5; for(let i=0;i<10;i++) bb(L,x1+.05,x1+.14,G+1.3+i*2.4,G+2.5+i*2.4,e,e+.5,i%2?[24,21,18]:[226,168,36]); }
  for(const z of [a+.9,b-.9]) L.push([at(GEO(.3,.5,.5),x0+.25,G+.3,z),[60,62,64]]);
  add(merge(L),m.any,0,0,0,g); add(GEO(.08,1.1,b-a-.6),m.team,x1+.08,WALL-2.4,(a+b)/2,g); }
function doors(H){ for(const s of [-1,1]) for(let k=0;k<6;k++) leaf(H,s,k); }

registerBuilding({ id:'de-airport', name:'German Airfield', role:'Builds and launches aircraft · 11 × 3 tiles', dist:430, ty:10, span:420, seed:SEED,
build(H){ deck(H); markings(H); walls(H); roof(H); gables(H); pylons(H); doors(H); annex(H); interior(H); tower(H); houses(H); fuel(H); airside(H); signs(H); sockets(H); } });
}
