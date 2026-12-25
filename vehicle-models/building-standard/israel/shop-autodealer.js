// Car Agency (il-shop-autodealer), 4 × 4 tiles: the Israeli counterpart of the Car Dealership on the same plan.
// Kept: the double-height glass showroom with cars on the floor under a roof that sweeps up to the street, the tall arched entry portal, the car tower
// of glass with one car on every level, the low service shop behind with its row of bay doors, a car shown off at the front corner.
// Israeli: the workshop in golden Jerusalem stone with red bay doors and a pale flat roof full of solar water heaters, white concrete for the portal,
// the tower frame and the roof edge, white sun-shade fins, the boards סוכנות רכב (car agency), רכב (cars) and מוסך (garage). The show car at the corner
// stands in a glass bay with rounded corners instead of on an open ramp.
{
// ---------- shared by every state (metres) ----------
const SX0=-1, SX1=14, SZ0=-8, SZ1=9, SE=9.0, SG=6.6, CF=16, CZ=10.2;     // showroom box, roof at the back wall, glass head, canopy front and side
const RK=.15, roofY=x=>SE+(x-SX0)*RK;                                   // wing roof sweeps up toward the street
const TX0=6.4, TX1=14.4, TZ0=-16, TZ1=-8, TL=3.3, TN=7, TC=2.9;         // car tower plan, level height, levels, crown height
const TE=TL*TN;                                                           // top of the last level
const VX0=-17.8, VX1=SX0, VZ0=-15, VZ1=11.0, VE=7.6;                     // service shop
const AX1=TX0, AZ0=-15, AZ1=SZ0, AE=6.0;                                 // parts store behind the tower
const PZ=[-4.6,.2], PH=14.2, PD=1.6, PS=PH-3.3;                          // entry portal: span (z), height, projection, foot of its arch
const BAY={x0:13.6,x1:17.2,z0:1.7,z1:9.2,r:{pp:1.5,pn:1.5}}, BH=4.7;     // glass bay with the show car
const SILVER=[[240,238,230],[233,231,223],[245,243,236],[227,225,216]], W=[242,240,234], DK=[44,48,52], LT=[255,226,160], YEL=[224,170,40], REDD=[178,50,38];
const WING=[[222,216,202],[212,206,192],[230,225,212],[203,196,181]];
const CARS=[0xb8261c,0xe8e8e4,0x1d2226,0x9aa4aa,0x22508c,0xd8a020,0x2f6a4c,0x7a1e24], DOORS=[-16.4,-12.5,-8.6,-4.7];
const shop={x0:VX0,x1:VX1,z0:VZ0,z1:VZ1}, annex={x0:VX1,x1:AX1,z0:AZ0,z1:AZ1}, tow={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1};
const RF={ shop:{kind:'flat',...shop,y:VE,over:.3,p:.85,t:2.2}, annex:{kind:'flat',...annex,x1:AX1-.35,z1:AZ1-.35,y:AE,over:.2,p:.5,t:2,band:0}, tow:{kind:'flat',...tow,y:TE+TC,over:.35,p:.55,t:1.8,band:0}, bay:{kind:'flat',...BAY,x0:14.2,y:BH,over:.28,p:.22,t:1.3,band:0} };

const kit=H=>{ const C=IL(H), {THREE,m,PI,R,J,cy,at,bg,shade,pick,mesh,GEO,bb,face,add,merge,group,root,frustum,glaze}=H, {flip}=C;
  const hex=(L,T,t,q)=>{ const B=T.map(([x,y,z])=>[x,y-t,z]),c=[0,1,2].map(i=>(T.concat(B)).reduce((a,p)=>a+p[i],0)/8),pos=[],tr=(a,b,d)=>{ const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>d[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],k=n[0]*(a[0]-c[0])+n[1]*(a[1]-c[1])+n[2]*(a[2]-c[2]); pos.push(...a,...(k>0?[...b,...d]:[...d,...b])); },quad=(a,b,d,e)=>{ tr(a,b,d); tr(a,d,e); }; quad(...T); quad(...B); for(let i=0;i<4;i++) quad(T[i],T[(i+1)%4],B[(i+1)%4],B[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); L.push([g,q]); };
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0)=>{ const n=root.children.length; fn(); const K=root.children.slice(n),g=group(x,y,z); K.forEach(k=>g.add(k)); g.rotation.order='YXZ'; g.rotation.set(rx,ry,rz); return g; };
  // clear showroom glass: see-through panes in a mullion grid; the glass casts no shadow so the floor stays lit
  const CLR=[0,1].map(k=>{ const q=m.W(k?0x9ccdd2:0x7fb4bc,{amt:.1,gain:1.5,glow:.18,occ:0}); q.transparent=true; q.opacity=k?.3:.18; q.depthWrite=false; return q; });
  const clear=(F,s0,s1,y0,y1,nx,ny,{mull=[84,92,100],d=.12}={})=>{ const A=[[],[]],L=[],w=(s1-s0)/nx,h=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(A[(i*3+j)%4?0:1],s0+i*w+.06,s0+(i+1)*w-.06,y0+j*h+.06,y0+(j+1)*h-.06,d-.03,d+.03,[255,255,255]);
    A.forEach((g,k)=>{ if(g.length){ const q=add(merge(g.map(e=>e[0])),CLR[k]); q.castShadow=false; } });
    for(let i=0;i<=nx;i++) F.bb(L,s0+i*w-.09,s0+i*w+.09,y0,y1,0,d+.12,mull); for(let j=0;j<=ny;j++) F.bb(L,s0,s1,y0+j*h-.07,y0+j*h+.07,0,d+.1,mull); mesh(L); };
  // a car pointing +X before turning: body, glasshouse, roof, wheels, lamps. suv makes it taller
  const PAINT={}, paint=c=>PAINT[c]||(PAINT[c]=m.W(c,{amt:.25,gain:1.5}));
  const auto=(x,y,z,t,c,{suv=0,par,burnt=0,tilt=0}={})=>{ const g=group(x,y,z,par); g.rotation.order='YXZ'; g.rotation.y=t; g.rotation.x=tilt; const P=burnt?m.rub:paint(c), b0=.3, b1=suv?1.05:.82, l=suv?2.25:2.32, w=.92;
    frustum([[-l,-w],[l,-w],[l,w],[-l,w]],[[-l+.08,-w+.05],[l-.2,-w+.05],[l-.2,w-.05],[-l+.08,w-.05]],b0,b1,P,g);
    frustum([[l-.2,-w+.05],[l,-w+.08],[l,w-.08],[l-.2,w-.05]],[[l-.5,-w+.1],[l-.25,-w+.12],[l-.25,w-.12],[l-.5,w-.1]],b1-.02,b1+.06,P,g);
    const c0=suv?-l+.25:-1.45, c1=suv?1.0:.95, r0=suv?-l+.35:-1.0, r1=suv?.45:.2, ch=suv?.62:.56, G=burnt?m.black:m.signG;
    frustum([[c0,-w+.06],[c1,-w+.06],[c1,w-.06],[c0,w-.06]],[[r0,-w+.2],[r1,-w+.2],[r1,w-.2],[r0,w-.2]],b1,b1+ch,G,g);
    frustum([[r0,-w+.2],[r1,-w+.2],[r1,w-.2],[r0,w-.2]],[[r0+.05,-w+.24],[r1-.05,-w+.24],[r1-.05,w-.24],[r0+.05,w-.24]],b1+ch,b1+ch+.07,P,g);
    const L=[]; [[-1.45,-.86],[-1.45,.86],[1.45,-.86],[1.45,.86]].forEach(([a,b])=>{ L.push([at(cy(.36,.36,.26,12),a,.36,b,PI/2),[24,24,24]],[at(cy(.2,.2,.3,10),a,.36,b,PI/2),burnt?[60,58,56]:[196,200,204]]); });
    if(!burnt){ [-.62,.62].forEach(o=>{ L.push([at(GEO(.06,.14,.36),l+.01,b1-.16,o),[250,246,226]],[at(GEO(.06,.14,.36),-l-.01,b1-.16,o),[200,30,26]]); }); L.push([at(GEO(.05,.12,1.0),l+.02,.48,0),[40,42,44]]); }
    add(merge(L),m.any,0,0,0,g); return g; };
  // car silhouette picture sign
  const carSign=(F,c,y,k,G,q=[250,246,236])=>{ const dir=F.ax==='x'?-1:1, P=(a,b,e,f)=>{ const s0=c+dir*a*k,s1=c+dir*b*k; F.bb(G,Math.min(s0,s1),Math.max(s0,s1),y+e*k,y+f*k,.3,.42,q); };
    P(-2.2,2.2,.25,.8); P(-1.2,1.0,.8,1.35); P(-1.0,.8,1.35,1.42); [[-1.4,-1.0],[1.0,1.4]].forEach(([a,b])=>P(a,b,0,.3)); };
  // portal arch from angle t0 to t1 (0..PI), silver segments with a white street edge
  const arch=(t0,t1,{cols=SILVER,edge=W}={})=>{ const z0=PZ[0]-.8,z1=PZ[1]+.8,x0=SX1-.2,x1=SX1+PD,zc=(z0+z1)/2,a=(z1-z0)/2-.4,b=3.3-.4,P=t=>[zc-a*Math.cos(t),PS+b*Math.sin(t)],L=[],E=[],n=Math.max(1,Math.round((t1-t0)/PI*14));
    for(let k=0;k<n;k++){ const [za,ya]=P(t0+(t1-t0)*k/n),[zb,yb]=P(t0+(t1-t0)*(k+1)/n),dz=zb-za,dy=yb-ya,l=Math.hypot(dz,dy)+.08,th=Math.atan2(-dy,dz); L.push([at(GEO(PD,.8,l-.1),(x0+x1)/2,(ya+yb)/2,(za+zb)/2,th,0,0),shade(pick(cols),.1)]); E.push([at(GEO(.14,.9,l),x1+.06,(ya+yb)/2,(za+zb)/2,th,0,0),edge]); }
    mesh(L); mesh(E); };
  const F={z:face('z',VZ1),b:flip(face('x',VX0)),n:flip(face('z',VZ0)),x:face('x',VX1),an:flip(face('z',AZ0)),sx:face('x',SX1),sz:face('z',SZ1),tx:face('x',TX1),tz:face('z',TZ1),tb:flip(face('x',TX0)),tn:flip(face('z',TZ0))};
  const HD=DOORS.map(a=>[a,a+3.2,0,4.5]), hb=[[-11,4.4],[-6.6,4.4],[-2.2,4.4],[2.2,4.4],[6.6,4.4]], hn=[[-14.6,4.4],[-10.2,4.4],[-5.8,4.4]], HB=C.holes(hb,2.0,1.7), HN=C.holes(hn,2.0,1.7);
  // workshop walls in stone up to h
  const shopwalls=(h=VE,{kind='stone',core=m.black}={})=>{ H.block(VX0+.03,VX1-.03,VZ0+.03,VZ1-.03,0,h,core); const o=kind==='stone'?{k:1}:{len:1.0,h:.5,d1:.06,gap:.05}; [[F.z,VX0,VX1,HD],[F.b,VZ0,VZ1,HB],[F.n,VX0,VX1,HN],[F.x,SZ1,VZ1,[]]].forEach(([f,a,b,q])=>C.wall(f,a,b,.02,h,kind,{...o,holes:q})); };
  const annexwalls=(h=AE)=>{ H.block(AX1-7.4,AX1-.03,AZ0+.03,AZ1,0,h,m.black); C.wall(F.an,VX1,AX1,.02,h,'stone',{k:1}); C.wall(face('x',AX1),AZ0,TZ0,.02,h,'stone',{k:1}); };
  // the swept roof: pale panels with dark skylights in rows. z0..z1 = the part laid
  const wing=({z0=SZ0-.2,z1=CZ,cols=WING,sky=1,v=.09,dy=0,on=()=>1,edge=1}={})=>{ const L=[],G=[],D=[],nx=11,nz=Math.max(1,Math.round((z1-z0)/1.5)),X0=SX0-.2,X1=CF+.4,w=(X1-X0)/nx,d=(z1-z0)/nz,y=x=>roofY(x)+dy+.3; hex(D,[[X0,y(X0)-.1,z0+.05],[X1-.1,y(X1)-.1,z0+.05],[X1-.1,y(X1)-.1,z1-.05],[X0,y(X0)-.1,z1-.05]],.3,[44,46,48]); mesh(D); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ if(!on(i,j)) continue; const a=X0+i*w+.03,b=a+w-.06,c=z0+j*d+.03,e=c+d-.06,s=sky&&i%3===1&&j%4!==0&&j<nz-1; hex(s?G:L,[[a,y(a)+(s?.1:0),c],[b,y(b)+(s?.1:0),c],[b,y(b)+(s?.1:0),e],[a,y(a)+(s?.1:0),e]],.16,shade(s?[40,58,64]:pick(cols),s?.3:v)); } mesh(L); if(G.length) mesh(G,m.pane);
    if(edge){ const E=[],y0=roofY(X1); for(let z=z0;z<z1-.1;z+=1.7) bb(E,X1-.15,X1+.2,y0-.35,y0+.5,z+.01,Math.min(z1+.2,z+1.7)-.01,shade(pick(SILVER),.05)); for(let k=0;k<9;k++){ const a=X0+k*(X1-X0)/9,b=X0+(k+1)*(X1-X0)/9; C.beam(E,[a,roofY(a)+.1,z1+.05],[b,roofY(b)+.1,z1+.05],.3,.75,shade(pick(SILVER),.05)); } mesh(E); } };
  // tower: slabs with white edges, round white columns, lift
  const tower=({top=TE+TC-.1,n=TN,cols=SILVER}={})=>{ const L=[]; H.block(TX0,TX1,TZ0,TZ1,0,.4,m.slab); for(let i=0;i<=n;i++){ const y=i*TL; bb(L,TX0+.1,TX1-.1,y+.2,y+.52,TZ0+.1,TZ1-.1,[150,150,146]); const M=[]; C.strip(M,C.segs(tow,0,1.6),y+.12,y+.58,-.3,.16,()=>pick(cols),{v:.06}); L.push(...M); } [[TX0+.1,TZ0+.1],[TX1-.1,TZ0+.1],[TX0+.1,TZ1-.1],[TX1-.1,TZ1-.1]].forEach(([x,z])=>{ for(let y=.4;y<top-.1;y+=TL) L.push([at(cy(.36,.36,Math.min(TL,top-y)-.02,12),x,y+Math.min(TL,top-y)/2,z),shade(pick(cols),.06)]); }); bb(L,TX0+.5,TX0+2.0,.4,Math.min(TE,n*TL),TZ0+2.2,TZ1-2.2,[190,188,180]); [-1,1].forEach(o=>bb(L,TX0+2.0,TX0+2.2,.4,Math.min(TE,n*TL),(TZ0+TZ1)/2+o*1.6-.1,(TZ0+TZ1)/2+o*1.6+.1,YEL)); mesh(L); };
  const floor=(cols=[[226,222,212],[216,212,202]])=>{ H.block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); const L=[]; C.paving(L,{x0:SX0,x1:SX1,z0:SZ0,z1:SZ1},.34,.42,{t:1.5,cols}); C.solid({...BAY,x0:SX1},0,.35,m.slab); C.paving(L,{...BAY,x0:SX1},.34,.42,{t:1.2,cols}); mesh(L); };
  const portal=({h1=PS,h2=PS,cols=SILVER,v=.06}={})=>{ const x0=SX1-.2,x1=SX1+PD,z0=PZ[0]-.8,z1=PZ[1]+.8,L=[]; [[z0,PZ[0],h1],[PZ[1],z1,h2]].forEach(([a,b,h])=>{ for(let y=0;y<h-.1;y+=1.45) bb(L,x0,x1,y+.012,Math.min(h,y+1.45)-.012,a,b,shade(pick(cols),v)); }); mesh(L); };
  // glass bay: low plinth, clear curved panes, white roof
  const bay=({glass=1,roof=1}={})=>{ const O={...BAY,x0:SX1},S=C.segs(O,0,1.15).filter(s=>s.side!=='x-'),L=[],A=[]; C.strip(L,S,.0,.62,-.1,.14,()=>pick(C.JER),{v:.12}); C.strip(L,S,.62,.74,-.1,.2,W,{v:.04}); S.forEach(s=>L.push([at(cy(.07,.07,BH-1.0,6),s.a[0],.7+(BH-1.0)/2,s.a[1]),W])); if(glass){ C.strip(A,S,.76,BH-.36,-.03,.03,[255,255,255],{v:0,gap:.12}); const q=add(merge(A.map(e=>e[0])),CLR[0]); q.castShadow=false; } mesh(L); { const B=[]; C.strip(B,S,BH-.4,BH-.05,-.2,.16,()=>pick(SILVER),{v:.05}); mesh(B); } if(roof) C.flatroof(RF.bay); };
  const plate=(L,[x,z],r)=>L.push([at(cy(r,r,.14,28),x,.5,z),[206,204,196]],[at(cy(r-.18,r-.18,.18,28),x,.5,z),[120,124,126]]);
  return {C,hex,stand,clear,auto,carSign,arch,F,HD,HB,HN,hb,hn,shopwalls,annexwalls,wing,tower,floor,portal,bay,plate}; };

registerBuilding({ id:'il-shop-autodealer', name:'Car Agency', role:'Glass showroom with a car tower and a stone workshop · 4 × 4 tiles', dist:96, ty:9.5, seed:122,

build(H){
  const K=kit(H), {C,F,clear,auto,carSign}=K, {m,PI,at,bg,cy,shade,pick,mesh,GEO,bb,face,block,glaze,trim,unit,shutter,hazard}=H, L=[], Q=[], G=[];
  // ---------- workshop: golden stone, four red bay doors in white frames under one long sun shade, board, heaters ----------
  { K.shopwalls(); const y=C.seamroof(RF.shop).top; DOORS.forEach(a=>{ shutter(F.z,a,a+3.2,.1,4.5,REDD); glaze(F.z,a+.15,a+3.05,2.75,3.45,4,1,{warm:.35,d:.3,fr:0}); [[a-.3,a],[a+3.2,a+3.5]].forEach(([p,q])=>F.z.bb(L,p,q,0,4.75,0,.42,shade(pick(SILVER),.05))); F.z.bb(L,a,a+3.2,4.5,4.75,0,.42,shade(pick(SILVER),.05)); }); hazard(F.z,DOORS[0]-.3,DOORS[0]+.0,0,1.1,.42,.5,1); C.brow(F.z,VX0+.3,VX1-.2,4.8,{d:1.15}); C.hsign(F.z,-9.4,6.25,'מוסך',{size:.98,pad:.8}); [-15.6,-3.2].forEach(s=>{ F.z.bb(L,s-.35,s+.35,5.5,5.7,0,.8,DK); F.z.bb(Q,s-.28,s+.28,5.4,5.5,.1,.75,LT); });
    const o={style:'deep',k:.8,nx:2,ny:1,warm:.2}; C.windows(F.b,K.hb,2.0,1.7,o); C.windows(F.n,K.hn,2.0,1.7,o); C.solar(-14.6,-9.6,y,{n:4,k:1.4}); C.solar(-10.6,-9.6,y,{n:4,k:1.4}); C.solar(-14.6,5.6,y,{n:3,k:1.4}); C.solar(-10.6,5.6,y,{n:3,k:1.4}); unit(-4.8,y,4.4,3.0,1.3,3.6,2); unit(-12.4,y,-1.6,2.8,1.2,2.6,1); C.coolers(-4.6,-2.2,y,{n:3,k:1.35}); C.coolers(-5.0,-10.5,y,{n:2,k:1.35}); }
  K.annexwalls(); C.seamroof(RF.annex);
  // ---------- showroom: clear glass on two sides, cars on a pale floor, swept roof with a long board on its edge ----------
  { K.floor(); block(SX0,SX0+.3,SZ0,SZ1,.35,SE,m.slab); const BF=face('x',SX0+.3),M=[]; for(let s=SZ0+.2;s<SZ1-.2;s+=.32) BF.bb(M,s,s+.24,.4,SG,0,.12,shade([176,128,84],.18)); BF.bb(M,-6,-1,3.0,5.4,.12,.2,C.SIGNTEAL); bb(M,SX0+2.2,SX0+3.0,.42,1.5,-1.0,3.6,[236,236,232]); bb(M,SX0+2.1,SX0+3.1,1.5,1.62,-1.1,3.7,[60,64,68]); mesh(M); carSign(face('x',SX0+.2),-3.5,3.6,.85,G);
    block(SX0,SX1,SZ0,SZ1,SG+.2,SE,m.inW); clear(F.sx,SZ0+.3,PZ[0]-.8,.42,SG,2,2,{mull:W}); clear(F.sx,PZ[1]+.8,BAY.z0,.42,SG,1,2,{mull:W}); clear(F.sx,BAY.z0,SZ1-.3,BH+.2,SG,5,1,{mull:W}); clear(F.sz,SX0+.4,SX1-.3,.42,SG,8,2,{mull:W});
    glaze(F.sx,SZ0+.3,SZ1-.3,SG+.45,roofY(SX1)-.35,12,2,{warm:.14,fr:0}); { const P=[]; for(let x=SX0+.5;x<SX1-.5;x+=1.4) for(let j=0;j<4;j++){ const c=SG+.45+j*1.15,d=Math.min(c+1.1,roofY(x)-.15); if(d-c>.2) F.sz.bb(P,x+.03,x+1.35,c,d,0,.1,shade(pick([[72,120,132],[92,142,150],[54,96,110],[122,166,168]]),.12)); } mesh(P,m.pane); }
    C.fins(F.sx,PZ[1]+1.0,SZ1-.2,SG+.5,roofY(SX1)-.2,{step:1.15,d:.62,w:.14,q:C.WHITEB}); for(let i=0;i<10;i++){ F.sx.bb(L,SZ0+i*1.7+.01,SZ0+(i+1)*1.7-.01,SG,SG+.45,0,.5,shade(pick(SILVER),.05)); if(i<9) F.sz.bb(L,SX0+i*15/9+.01,SX0+(i+1)*15/9-.01,SG,SG+.45,0,.5,shade(pick(SILVER),.05)); } trim(F.sz,SX0,SX1,SG+.22,.56); trim(F.sx,SZ0,PZ[0]-.8,SG+.22,.56); trim(F.sx,PZ[1]+.8,SZ1,SG+.22,.56);
    C.wall(C.flip(face('z',SZ0)),SX0+.1,TX0,AE,SE+1,'white',{k:.9,top:x=>roofY(x)-.1}); block(SX0,TX0,SZ0,SZ0+.3,0,SE,m.slab); K.wing(); C.pilotis([[CF-.3,CZ-.4],[SX1+.0,CZ-.4],[SX0+.6,CZ-.4]],0,roofY(SX0)-.2,{r:.2}); [[CF-.3,CZ-.4],[SX1,CZ-.4]].forEach(([x,z])=>L.push([at(cy(.2,.2,roofY(x)-roofY(SX0)+.4,12),x,(roofY(x)+roofY(SX0)-.2)/2,z),shade(W,.04)]));
    { const f=face('x',CF+.05); C.hsign(f,5.75,roofY(CF)+1.55,'סוכנות רכב',{size:.94,pad:.5}); [2.2,5.7,9.2].forEach(z=>L.push([bg([CF-1.6,roofY(CF-1.6)+.2,z],[CF,roofY(CF)+2.0,z],.09,.09,5),[90,98,102]])); }
    auto(10.2,.42,4.6,.5,CARS[0]); auto(4.2,.42,5.2,-.2,CARS[4],{suv:1}); auto(6.6,.42,-4.4,.15,CARS[1]); auto(11.0,.42,-1.2,-.6,CARS[2],{suv:1}); }
  // ---------- the glass bay with the show car on its round plate ----------
  { K.bay(); K.plate(L,[15.5,5.4],1.25); auto(15.5,.6,5.4,-PI/2+.16,CARS[5]); for(let i=0;i<4;i++) bb(Q,14.6,14.9,BH-.5,BH-.42,3.0+i*1.6,3.5+i*1.6,LT); }
  // ---------- white arched portal ----------
  { const z0=PZ[0]-.8,z1=PZ[1]+.8,x1=SX1+PD,f=face('x',x1),zc=(z0+z1)/2; K.portal(); K.arch(0,PI,{edge:[250,248,242]}); f.bb(L,PZ[0]+.35,PZ[1]-.35,PS-1.0,PS+.9,-.6,-.3,C.SIGNTEAL); [PZ[0]+.8,PZ[1]-.8].forEach(z=>L.push([bg([x1-.45,PS+.9,z],[x1-.45,PS+2.4,z],.05,.05,4),DK])); carSign(face('x',x1-.6),zc,PS-.75,.6,G); trim(f,z0,PZ[0],PS-.6,.25); trim(f,PZ[1],z1,PS-.6,.25); const g=face('x',SX1+.1); clear(g,PZ[0],PZ[1],3.4,SG,3,1,{mull:W}); glaze(g,PZ[0]+.6,PZ[1]-.6,.4,3.3,4,1,{warm:.4,fr:0}); g.bb(L,PZ[0],PZ[1],3.3,3.5,0,.3,W); [[PZ[0],PZ[0]+.6],[PZ[1]-.6,PZ[1]]].forEach(([a,b])=>g.bb(L,a,b,.35,3.3,0,.3,W)); C.solid({x0:SX1,x1:SX1+2.6,z0:PZ[0]-.4,z1:PZ[1]+.4},0,.18,m.slab); }
  // ---------- car tower: white frame, clear glass, a car on every level, crown with the board ----------
  { K.tower(); for(let i=1;i<=TN;i++) [-2.2,0,2.2].forEach(o=>bb(Q,TX0+2.6,TX1-.6,i*TL+.05,i*TL+.2,(TZ0+TZ1)/2+o-.15,(TZ0+TZ1)/2+o+.15,[255,236,196])); for(let i=0;i<TN;i++) auto((TX0+TX1)/2+.9,i*TL+.55,(TZ0+TZ1)/2,i%2?.06:-.06,CARS[(i+1)%CARS.length],{suv:i%3===1});
    [[F.tx,TZ0+.4,TZ1-.4],[F.tz,TX0+.4,TX1-.4]].forEach(([f,a,b])=>{ for(let i=0;i<TN;i++) clear(f,a,b,i*TL+.58,(i+1)*TL+.12,4,1,{mull:[224,224,218]}); }); [[F.tb,TZ0+.4,TZ1-.4],[F.tn,TX0+.4,TX1-.4]].forEach(([f,a,b])=>{ for(let i=0;i<TN;i++) glaze(f,a,b,i*TL+.58,(i+1)*TL+.12,4,1,{warm:.1,fr:0}); });
    C.box(tow,TE+.58,TE+TC,'white',{k:.85}); C.seamroof(RF.tow); C.hsign(face('x',TX1+.12),(TZ0+TZ1)/2,TE+1.95,'רכב',{size:1.55,pad:1.0}); { const f=face('z',TZ1+.12); for(let i=0;i<6;i++) f.bb(L,TX0+.6+i*1.133+.005,TX0+.6+(i+1)*1.133-.005,TE+.75,TE+3.1,.06,.38,shade(C.SIGNTEAL,.07)); const M=[]; carSign(face('z',TZ1+.22),(TX0+TX1)/2,TE+1.15,1.02,M); mesh(M,m.sign); [[TE+.62,TE+.75],[TE+3.1,TE+3.23]].forEach(([a,b])=>f.bb(L,TX0+.45,TX1-.45,a,b,0,.48,W)); }
    trim(face('x',TX1+.15),TZ0,TZ1,TE+.35,.42); trim(face('z',TZ1+.15),TX0,TX1,TE+.35,.42); { const y=TE+TC+.15; C.solar(TX0+2.6,(TZ0+TZ1)/2,y,{n:2,k:1.4}); C.aerials(TX1-1.6,TZ0+1.6,y,{n:1,h:3}); Q.push([at(cy(.35,.35,.6,10),TX1-.9,y+.7,TZ1-.9),[255,200,120]]); L.push([bg([TX1-.9,y,TZ1-.9],[TX1-.9,y+.45,TZ1-.9],.12,.12,6),DK]); } }
  mesh(L); mesh(Q,m.sign); mesh(G,m.sign);
},

// 1: slabs, first stone courses at the back, column stubs with starter bars, footing of the tower
build1(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard,block}=H, L=[], st=(x,z,h=1.6)=>{ bb(L,x-.28,x+.28,.3,h,z-.28,z+.28,shade(pick(C.BETON),.1)); [-1,1].forEach(e=>bb(L,x+e*.17-.04,x+e*.17+.04,h-.1,h+1.0,z-.04,z+.04,C.REBAR)); };
  block(VX0,VX1,VZ0,VZ1,0,.38,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-7.4,AX1,AZ0,AZ1,0,.36,m.slab); C.solid({...BAY,x0:SX1},0,.35,m.slab); C.paving(L,shop,.34,.44,{t:2.2,cols:C.BETON}); C.paving(L,{x0:SX0,x1:SX1,z0:SZ0,z1:SZ1},.32,.42,{t:2.2,cols:C.BETON}); C.paving(L,tow,.55,.66,{t:2,cols:C.BETON});
  F.b.bx(VZ0+.05,VZ1-.05,.3,1.9,-.45,-.02,m.slab); C.wall(F.b,VZ0,VZ1,.3,2.1,'stone',{k:1}); F.n.bx(VX0+.05,VX1-.05,.3,1.9,-.45,-.02,m.slab); C.wall(F.n,VX0,VX1,.3,2.1,'stone',{k:1}); C.wall(F.an,VX1,AX1,.02,1.2,'stone',{k:1}); F.an.bx(VX1,AX1,.0,1.1,-.45,-.02,m.slab); DOORS.forEach(a=>st(a-.2,VZ1-.4)); [-3,3,8.6].forEach(z=>st(SX1-.4,z)); [2,7].forEach(x=>st(x,SZ1-.4)); [[TX0+.4,TZ0+.4],[TX1-.4,TZ0+.4],[TX0+.4,TZ1-.4],[TX1-.4,TZ1-.4]].forEach(([x,z])=>st(x,z,2.6));
  for(let k=0;k<4;k++) for(let i=0;i<4;i++) for(let j=0;j<2;j++) if(k<3||i<2) bb(L,-13+j*1.3,-11.8+j*1.3,.44+k*.55,.96+k*.55,-6+i*1.5,-4.6+i*1.5,shade(pick(C.JER),.14)); for(let k=0;k<5;k++) bb(L,2,8,.42+k*.14,.54+k*.14,2,4.4,shade(pick(C.WOOD),.18)); mesh(L); siteboard(11,5,.42);
},

// 2: concrete skeletons of all three parts, the tower already at full height, stone climbing the workshop
build2(H){
  const K=kit(H), {C,F}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,block}=H, L=[], c=()=>shade(pick(C.BETON),.1);
  block(VX0,VX1,VZ0,VZ1,0,.38,m.slab); block(SX0,SX1,SZ0,SZ1,0,.35,m.slab); block(TX0,TX1,TZ0,TZ1,0,.6,m.slab); block(AX1-7.4,AX1,AZ0,AZ1,0,.36,m.slab); C.solid({...BAY,x0:SX1},0,.35,m.slab); C.cframe(shop,[VE],{y0:.38,nx:4,nz:6,slabs:0,props:0}); block(VX0+.7,VX1-.5,VZ0+.7,VZ1-.7,.38,3.4,m.black); [[F.b,VZ0,VZ1,4.4],[F.n,VX0,VX1,4.4],[F.z,VX0,VX1,3.0],[F.an,VX1,AX1,3.2]].forEach(([f,a,b,h],i)=>{ if(i!==2) f.bx(a+.05,b-.05,.02,h-.1,-.5,-.02,m.slab); C.wall(f,a,b,.02,h,'stone',{k:1,holes:i===2?K.HD:[]}); }); C.roofframe({...RF.shop,ax:'z',part:.4,prop:3.2}); C.cframe({...annex,x0:VX1+.3,x1:AX1-.4,z1:AZ1-.3},[AE],{y0:.3,nx:2,nz:2,props:0});
  C.cframe({x0:SX0+.2,x1:SX1,z0:SZ0+.2,z1:SZ1},[SG+.4],{y0:.35,nx:3,nz:3,props:1}); for(let i=0;i<=4;i++){ const z=SZ0+(CZ-SZ0)*i/4; C.beam(L,[SX0-.2,roofY(SX0-.2)+.05,z],[CF+.4,roofY(CF+.4)+.05,z],.28,.4,c()); [SX0+.3,6.5,SX1-.3].forEach(x=>bb(L,x-.18,x+.18,SG+.2,roofY(x)+.0,Math.min(z,SZ1-.2)-.18,Math.min(z,SZ1-.2)+.18,c())); } [SX0,6.5,CF].forEach(x=>bb(L,x-.16,x+.16,roofY(x)-.15,roofY(x)+.2,SZ0,CZ,c())); C.cframe(tow,[...Array(TN)].map((_,i)=>(i+1)*TL+.5).concat([TE+TC]),{y0:.6,nx:1,nz:1,w:.6}); K.portal({h1:7.4,h2:5.2,cols:C.BETON});
  mesh(L); scaffold(F.tx,TZ0+.2,TZ1-.2,TE-2); siteboard(11,8,.42);
},

// 3: stone walls up, swept roof two thirds laid, glass at the far end and in the lower levels of the tower, portal without its arch
build3(H){
  const K=kit(H), {C,F,clear,auto}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,block,glaze,shutter,trim,cy,at}=H, L=[], c=()=>shade(pick(C.BETON),.1);
  K.shopwalls(); C.roofframe({...RF.shop,ax:'z',part:.75,prop:.3}); DOORS.slice(0,2).forEach(a=>{ shutter(F.z,a,a+3.2,.1,4.5,REDD); [[a-.3,a],[a+3.2,a+3.5]].forEach(([p,q])=>F.z.bb(L,p,q,0,4.75,0,.42,shade(pick(SILVER),.05))); }); C.windows(F.b,K.hb,2.0,1.7,{style:'deep',k:.8,nx:2,ny:1}); C.windows(F.n,K.hn,2.0,1.7,{style:'deep',k:.8,nx:2,ny:1}); K.annexwalls(); C.roofframe({...RF.annex,part:.99});
  K.floor(C.BETON); block(SX0,SX0+.3,SZ0,SZ1,.35,SE,m.slab); C.cframe({x0:SX0+.2,x1:SX1,z0:SZ0+.2,z1:SZ1},[SG+.4],{y0:.35,nx:3,nz:3,props:0}); block(SX0,SX1-.3,SZ0+.3,SZ1-.3,SG+.3,SE-.1,m.inW); for(let i=0;i<=4;i++){ const z=SZ0+(CZ-SZ0)*i/4; C.beam(L,[SX0-.2,roofY(SX0-.2)+.05,z],[CF+.4,roofY(CF+.4)+.05,z],.28,.4,c()); } bb(L,CF-.16,CF+.16,roofY(CF)-.15,roofY(CF)+.2,SZ0,CZ,c()); K.wing({z1:2.4,edge:0}); clear(F.sx,SZ0+.3,PZ[0]-.8,.42,SG,2,2,{mull:W}); clear(F.sz,SX0+.4,6,.42,SG,4,2,{mull:W}); glaze(F.sx,SZ0+.3,1,SG+.45,roofY(SX1)-.35,6,2,{warm:.05,fr:0}); K.bay({glass:0,roof:0}); K.portal({h2:PS*.65,cols:C.BETON}); C.pilotis([[CF-.3,CZ-.4]],0,roofY(CF)-.1,{r:.2,q:C.BETON}); auto(6.6,.42,-4.4,.15,CARS[1]);
  K.tower({top:TE+.6}); [[F.tx,TZ0+.4,TZ1-.4],[F.tz,TX0+.4,TX1-.4]].forEach(([f,a,b])=>{ for(let i=0;i<4;i++) clear(f,a,b,i*TL+.58,(i+1)*TL+.12,4,1,{mull:[224,224,218]}); }); [[TX0+.3,TZ0+.3],[TX1-.3,TZ0+.3],[TX0+.3,TZ1-.3],[TX1-.3,TZ1-.3]].forEach(([x,z])=>[-1,1].forEach(e=>bb(L,x+e*.12-.04,x+e*.12+.04,TE+.4,TE+1.7,z-.04,z+.04,C.REBAR))); mesh(L); scaffold(F.tz,TX0+.2,TX1-.2,TE-1,.6); siteboard(11,8,.42);
},

// hit: glass gone, half the swept roof folded onto the showroom floor, top levels of the tower pancaked, stone workshop open to the sky, burnt cars inside
destroyed1(H){
  const K=kit(H), {C,F,auto}=K, {m,PI,bb,bg,mesh,shade,pick,rubble,scorch,block,trim,face,at,GEO,cy,glaze}=H, L=[], SB=C.soot(C.BETON), SW=C.soot(C.WHITEB), SJ=C.soot(C.JER), HEAP={cols:[...SJ,...SB,[60,54,50]]}, st={kind:'stone',cols:SJ,rough:.7};
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.38,m.slab); block(VX1,AX1,AZ0,AZ1,0,.36,m.rub); K.floor([[126,122,114],[108,104,96]]); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab);
  C.brokenwall(F.z,VX0,VX1,s=>s<-12?6.8:s<-7?4.9+Math.sin(s)*.5:5.8,{...st,holes:K.HD}); C.brokenwall(F.b,VZ0,VZ1,s=>6.4+Math.sin(s*.7)*.6,{...st,holes:K.HB}); C.brokenwall(F.n,VX0,VX1,s=>6.6-Math.abs(s+9)*.15,{...st,holes:K.HN}); C.brokenwall(F.x,SZ1,VZ1,s=>5,st); C.brokenwall(F.an,VX1,AX1,s=>4.4-Math.abs(s)*.2,st); C.brokenroof({...RF.shop,y:VE-1.3,keep:.42,drop:6}); C.solar(-14.2,-10.6,VE-1.1,{n:2,k:1.4,burnt:1}); trim(F.z,-17.4,-13.4,5.3,.3); DOORS.forEach((a,i)=>{ if(i%2===0) for(let k=0;k<4;k++) F.z.bb(L,a+.05,a+3.15,3.0+k*.38,3.33+k*.38,0,.2,shade([96,42,34],.25)); });
  // showroom frame and the two halves of the roof
  [[SX1,SZ0+.3,9.2],[SX1,SZ1-.3,5.0],[SX0+.3,SZ1-.3,6.2],[SX1,-1.6,7.6],[4,SZ1-.3,3.2]].forEach(([x,z,h])=>bb(L,x-.24,x+.24,.4,h,z-.24,z+.24,shade(pick(SB),.15))); for(let i=0;i<9;i++){ const z=SZ0+.4+i*2.0; if(i>4&&i%2) continue; bb(L,SX1-.09,SX1+.12,.4,i<4?SG-(i%2)*1.8:1.6,z-.08,z+.08,[84,80,74]); } bb(L,SX1-.12,SX1+.2,SG-.1,SG+.3,SZ0,-1.2,shade(SB[0],.1)); C.brokenwall(face('x',SX0+.3),SZ0,SZ1,z=>z<0?8-Math.abs(z+4)*.3:3.4+Math.sin(z)*1.2,{kind:'conc'}); K.wing({z1:-.4,cols:SW,sky:0,v:.22,dy:-.35,edge:0,on:(i,j)=>(i*5+j*3)%9!==0});
  { const M=[],D=[]; for(let i=0;i<8;i++) for(let j=0;j<5;j++) if((i*3+j*7)%8) bb(M,-6+i*1.5+.03,-4.5+i*1.5-.03,0,.18,-3.7+j*1.5+.03,-2.2+j*1.5-.03,shade(pick(SW),.22)); bb(D,-5.9,5.9,-.25,-.02,-3.6,3.7,[44,42,40]); K.stand(()=>{ mesh(D); mesh(M); },6.6,3.1,5.6,0,.06,.4); }
  auto(6.6,.42,-4.4,.25,0,{burnt:1}); auto(11.4,.42,3.2,.9,0,{burnt:1});
  // glass bay: ribs, stone foot and the burnt show car; portal with half its arch
  { const S=C.segs({...BAY,x0:SX1},0,1.15).filter(s=>s.side!=='x-'); C.strip(L,S,0,.6,-.1,.14,()=>pick(SJ),{v:.2}); S.forEach((s,i)=>L.push([bg([s.a[0],.5,s.a[1]],[s.a[0]-(i%3)*.12,1.6+(i*7%5)*.55,s.a[1]+(i%2)*.15],.07,.07,6),[120,114,104]])); auto(15.4,.45,5.4,-PI/2+.3,0,{burnt:1}); } K.portal({h2:4.4,cols:SW,v:.2}); K.arch(0,PI*.42,{cols:SW,edge:[150,144,132]}); L.push([at(GEO(PD,.8,3.2),SX1+1.3,.6,PZ[1]-1.7,.25,.4),shade(SW[1],.2)]);
  // tower: four levels still up with their cars, the upper slabs down on one another
  { const n=4; for(let i=0;i<=n;i++){ bb(L,TX0+.1,TX1-.1,i*TL+.2,i*TL+.52,TZ0+.1,TZ1-.1,shade(SB[2],.12)); C.strip(L,C.segs(tow,0,1.6),i*TL+.12,i*TL+.58,-.3,.16,()=>pick(SW),{v:.18}); } [[TX0+.1,TZ0+.1,TE*.75],[TX1-.1,TZ0+.1,TE*.62],[TX0+.1,TZ1-.1,TE*.56],[TX1-.1,TZ1-.1,n*TL+.5]].forEach(([x,z,h])=>L.push([at(cy(.36,.36,h,12),x,h/2,z),shade(pick(SW),.15)])); for(let k=0;k<3;k++){ const y=n*TL+1.5+k*1.2,a=.2+k*.1; L.push([at(GEO(TX1-TX0,.36,TZ1-TZ0),(TX0+TX1)/2-.4*k,y,(TZ0+TZ1)/2,0,0,a),shade(SB[1],.15)]); for(let i=0;i<5;i++) for(let j=0;j<5;j++) L.push([at(GEO(1.5,.12,1.5),(TX0+TX1)/2-.4*k+(i-2)*1.58*Math.cos(a)-.22*Math.sin(a),y+(i-2)*1.58*Math.sin(a)+.22*Math.cos(a),(TZ0+TZ1)/2+(j-2)*1.58,0,0,a),shade(pick(SB),.2)]); } bb(L,TX0+.5,TX0+2,.4,n*TL+.3,TZ0+2.2,TZ1-2.2,shade(SB[2],.1)); for(let i=0;i<n;i++) auto((TX0+TX1)/2+.9,i*TL+.55,(TZ0+TZ1)/2,.1*i,0,{burnt:1}); glaze(F.tb,TZ0+.4,TZ1-.4,.58,2*TL,4,2,{warm:0,fr:0}); }
  mesh(L); rubble(VX0+.6,VX1-.6,VZ0+.6,VZ1-.6,3.0,170,{ember:.1,...HEAP}); rubble(SX0+.4,SX1-.4,SZ0+.4,SZ1-.4,1.8,80,{ember:.08,cols:[...SB,...SW]});
},

// low heap of golden stone and white concrete, the stub of the tower with one burnt car, the foot of the bay with the shell of the show car
destroyed2(H){
  const K=kit(H), {C,F,auto}=K, {m,PI,bb,mesh,shade,pick,rubble,scorch,block,at,GEO,cy}=H, L=[], SB=C.soot(C.BETON), SW=C.soot(C.WHITEB), SJ=C.soot(C.JER), st={kind:'stone',cols:SJ,rough:.6};
  scorch(VX0,CF,VZ0,VZ1); block(VX0,VX1,VZ0,VZ1,0,.38,m.slab); block(VX1,AX1,AZ0,AZ1,0,.36,m.rub); K.floor([[112,108,100],[96,92,86]]); block(TX0,TX1,TZ0,TZ1,0,.4,m.slab); C.brokenwall(F.b,VZ0,VZ1,s=>2.2+Math.sin(s)*.3,st); C.brokenwall(F.n,VX0,VX1,s=>2.6-Math.max(0,s+6)*.12,st); C.brokenwall(F.z,VX0,VX1,s=>1.4+Math.sin(s*1.4)*.4,{...st,holes:K.HD}); C.brokenwall(F.an,VX1,AX1,s=>1.6,st);
  L.push([at(GEO(TX1-TX0,.35,TZ1-TZ0),(TX0+TX1)/2,TL-.4,(TZ0+TZ1)/2,.12,0,-.14),shade(SB[2],.12)]); [[TX0+.1,TZ0+.1,4.4],[TX1-.1,TZ0+.1,3.8],[TX0+.1,TZ1-.1,4.1],[TX1-.1,TZ1-.1,3.4]].forEach(([x,z,h])=>L.push([at(cy(.36,.36,h,12),x,h/2,z),shade(pick(SW),.12)])); auto((TX0+TX1)/2+.9,.4,(TZ0+TZ1)/2,.2,0,{burnt:1}); C.strip(L,C.segs({...BAY,x0:SX1},0,1.15).filter(s=>s.side!=='x-'),0,.6,-.1,.14,()=>pick(SJ),{v:.2}); auto(15.4,.42,5.4,-PI/2+.3,0,{burnt:1}); K.portal({h1:2.6,h2:1.6,cols:SW,v:.2}); mesh(L);
  rubble(VX0+.4,VX1-.4,VZ0+.4,VZ1-.4,2.3,260,{cols:[...SJ,...C.JER.map(q=>C.K(q,.8)),...SB,[60,54,50]]}); rubble(SX0+.3,SX1-.3,SZ0+.3,SZ1-.3,1.6,150,{cols:[...SW,...C.WHITEB.map(q=>C.K(q,.85)),...SB]}); rubble(TX0,TX1,TZ0,TZ1,1.3,40,{cols:SB});
}});
}
