// Chinese research center (cn-research), 4 × 4 tiles: the same plan as `research`. Kept: five-storey lab block with ribbon windows, big test dome
// on a round drum, tall lattice mast, wind tunnel with its bell mouth along the front, cryogenic tanks and a missile on its cradle.
// Chinese: cream stone with red window frames, green tiled eaves round the lab, a tiled porch on red columns, a ring of tiled eave under the
// grey-green dome, a red and white mast, a tiled control room on the tunnel, the signs 研究中心 and 研究所.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const LX0=-22, LX1=-1.4, LZ0=-22, LZ1=-9, LE=22.4, FL=[0,5.2,9.6,14.0,18.4];   // lab tower: box, roof height, floor levels
const PZ1=-3.4, PE=9.4;                                                        // two-storey podium in front of the lab
const DX=10.4, DZ=-10.6, DR=9.2, DE=10.4, DS=.9;                               // test dome: centre, drum radius, drum height, dome squash
const MX=3.2, MZ=-19.2, MH=35, MW0=1.9, MW1=.55;                               // antenna mast: base, height, half widths
const TZ=11.2, TY=5.2;                                                         // wind tunnel axis
const TX=[-21.6,-16.6,-6.2,3.2,9.2,12.2];                                      // fan | diffuser | test section | contraction | settling | mouth
const TR=[3.9,3.9,2.7,2.7,4.6,4.6];

const PCH=[-15,-12.2,-9.4,-6.6];                                               // porch columns
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  lab:{x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LE,h:1.7,run:1.6,over:.95,lift:1.0,kind:'skirt',...g},
  core:{x0:LX0+2,x1:LX0+7,z0:LZ0+2,z1:LZ0+6,y:LE+4.9,h:2.0,over:.75,lift:.6,kind:'hip',tw:.75,th:.75,...g},
  porch:{x0:-15.4,x1:-6.2,z0:PZ1-.4,z1:-.6,y:7.2,h:2.5,over:.9,lift:.8,kind:'hipgable',ax:'x',ins:1.8,tw:.8,th:.8,...g},
  ctrl:{x0:TX[2]+.6,x1:TX[3]-2.4,z0:TZ-2.4,z1:TZ+2.6,y:TY+6.4,h:1.8,over:.75,lift:.55,kind:'hip',tw:.75,th:.75,...g} }; };
const MASTC=[[190,50,38],[224,224,216]], TUN=[[166,182,172],[156,172,162],[178,192,183],[148,164,154]];

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], DOMEC=[[112,134,122],[102,124,112],[122,144,132],[94,115,104],[108,129,118]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // lapped plate tube along X from x0 (radius r0) to x1 (radius r1)
  const tube=(L,x0,x1,r0,r1,cols,{yc=TY,zc=TZ,n=20,seg=1.7,core=1}={})=>{ const k=Math.max(1,Math.round(Math.abs(x1-x0)/seg)); for(let j=0;j<k;j++){ const a=x0+(x1-x0)*j/k,b=x0+(x1-x0)*(j+1)/k,r=r0+(r1-r0)*(j+.5)/k,sl=Math.atan2(r1-r0,x1-x0); for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI,g=GEO(Math.abs(b-a)/Math.cos(sl)-.08,.22,2*r*Math.tan(PI/n)-.06); g.rotateZ(sl); g.translate(0,r,0); g.rotateX(t); g.translate((a+b)/2,yc,zc); L.push([g,shade(pick(cols),.2)]); } }
    if(core) H.add(H.bg([x0,yc,zc],[x1,yc,zc],r0-.12,r1-.12,n),m.black); };
  const hoop=(L,x,r,q=W,{yc=TY,zc=TZ}={})=>L.push([at(H.cy(r,r,.3,24),x,yc,zc,0,0,PI/2),shade(q,.06)]);
  // band of dome panels between angles th0 and th1 from the top
  const domeBand=(L,r,th0,th1,rows,n,cols,{x=DX,y=DE,z=DZ,sy=DS,skip=()=>false}={})=>{ for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const a=th0+(th1-th0)*j/rows; L.push([at(new THREE.SphereGeometry(r,2,2,(i+(j%2)/2)/n*2*PI,2*PI/n*.93,a+.012,(th1-th0)/rows*.9).scale(1,sy,1),x,y,z),shade(pick(cols),.25)]); } };
  // drum of upright concrete panels, rows of 1.6 m
  const drum=(L,r,y0,y1,cols,{n=26,skip=()=>false,x=DX,z=DZ}={})=>{ const rows=Math.max(1,Math.round((y1-y0)/1.6)),e=(y1-y0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ if(skip(i,j)) continue; const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.07,e-.07,.3),x+Math.sin(t)*r,y0+(j+.5)*e,z+Math.cos(t)*r,0,t,0),shade(pick(cols),.18)]); } };
  const C=CN(H), {add,cy}=H;
  // red window frame over a glazed band
  const mull=(F,a,b,c,d,n,k=.12)=>{ const L=[],q=C.RED[0]; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(L,s-k,s+k,c-.1,d+.1,.05,.42,shade(q,.14)); } F.bb(L,a-.2,b+.2,d,d+.22,0,.5,shade(q,.12)); F.bb(L,a-.25,b+.25,c-.24,c,0,.6,shade(C.TRIM,.1)); mesh(L); };
  // ring of tiled eave under the dome: pans and rolls on a cone, dark fascia, team band on the edge
  const ringeave=({cols=C.GREEN_TILE,skip=()=>false,band=1,core=1}={})=>{ const L=[],B=[],n=60,r0=DR-.35,r1=DR+1.2,y0=DE+.25,y1=DE-.9,l=Math.hypot(r1-r0,y0-y1),an=Math.atan2(y0-y1,r1-r0),w=2*r1*Math.tan(PI/n); for(let i=0;i<n;i++){ if(skip(i)) continue; const t=i/n*2*PI,put=(g,r,y,rx=0)=>{ g.rotateX(rx); g.translate(0,y,r); g.rotateY(t); g.translate(DX,0,DZ); return g; }, q=shade(pick(cols),.34);
      L.push([put(GEO(w*.98,.1,l),(r0+r1)/2,(y0+y1)/2,an),q.map(v=>v*.62)]); [[.02,.5],[.48,1]].forEach(([a,b],k)=>L.push([bg([DX+Math.sin(t)*(r1+(r0-r1)*a),y1+(y0-y1)*a+.1+k*.03,DZ+Math.cos(t)*(r1+(r0-r1)*a)],[DX+Math.sin(t)*(r1+(r0-r1)*b),y1+(y0-y1)*b+.1+k*.03,DZ+Math.cos(t)*(r1+(r0-r1)*b)],.27,.24,6),shade(q,.12)])); L.push([put(GEO(w*.98,.4,.14),r1-.05,y1-.22),shade([70,34,27],.2)]); if(band) B.push(put(GEO(w*.9,.36,.12),r1+.08,y1-.2)); }
    mesh(L); if(B.length) add(H.merge(B),m.team); if(core) add(cy(r0,r1-.1,y0-y1,48),m.black,DX,(y0+y1)/2-.08,DZ); };
  // tapered square lattice tower
  const tower=(L,x,z,y0,h,w0,w1,Q,{top=1}={})=>{ const n=Math.max(1,Math.round(h/3.2)),C=[[1,1],[1,-1],[-1,-1],[-1,1]]; for(let k=0;k<n;k++){ const a=y0+h*k/n,b=y0+h*(k+1)/n,wa=w0+(w1-w0)*k/n,wb=w0+(w1-w0)*(k+1)/n, q=typeof Q==='function'?Q(k):Q; C.forEach(([i,j],c)=>{ const [i2,j2]=C[(c+1)%4]; L.push([bg([x+i*wa,a,z+j*wa],[x+i*wb,b,z+j*wb],.15,.15,4),q],[bg([x+i*wa,a,z+j*wa],[x+i2*wb,b,z+j2*wb],.07,.07,4),q],[bg([x+i2*wa,a,z+j2*wa],[x+i*wb,b,z+j*wb],.07,.07,4),q]); if(k<n-1||top) L.push([bg([x+i*wb,b,z+j*wb],[x+i2*wb,b,z+j2*wb],.08,.08,4),q]); }); } };
  return {mull,ringeave,rail,tube,hoop,domeBand,drum,tower};
}

registerBuilding({ id:'cn-research', name:'Chinese Research Center', role:'Researches military technology · 4 × 4 tiles', dist:118, ty:13, seed:89,

build(H){
  const {skin,CLAD,THREE,add,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,pipe,YEL,RED,BLU,c8,drum:drm,tufts,stack,silo,dome,dishAt,stairs}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM;
  const {mull,ringeave,rail,tube,hoop,domeBand,drum,tower}=kit(H), panels={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any}, white={cols:C.CREAM,tw:1.7,th:1.3,mt:m.any};

  // ---------- lab tower: five storeys of ribbon windows between white spandrels, sun fins, plant on the roof ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1);
    block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); const y=C.tileroof({...RF.lab,brackets:1}).top;
    const rib=FL.slice(1).map(f=>f>18?[f+.7,f+2.6]:[f+1.1,f+3.2]);
    [[FX,LZ0,LZ1,-11.7],[FZ,LX0,LX1,LX1-.8]].forEach(([F,s0,s1,e])=>{ skin(F,s0+.1,s1-.1,PE,LE-.05,{...white,holes:rib.filter(r=>r[0]>PE).map(([a,b])=>[s0+.8,e,a,b])}); rib.filter(r=>r[0]>PE).forEach(([a,b])=>{ const n=Math.round((e-s0-.8)/1.3); glaze(F,s0+.8,e,a,b,n,1,{warm:.18,fr:0}); mull(F,s0+.8,e,a,b,Math.round(n/2)); }); });
    C.vsign(FX,-10.35,21.0,'研究中心',{size:1.55});
    skin(flip(face('x',LX0)),LZ0+.1,LZ1-.1,.05,LE-.05,{...white}); skin(flip(face('z',LZ0)),LX0+.1,LX1-.1,.05,LE-.05,{...white});
    { const P=[],q=C.RED[0]; [LX0+.3,-11.6,LX1-.3].forEach(s=>FZ.bb(P,s-.28,s+.28,PE,LE-.8,0,.5,shade(q,.12))); [LZ0+.3,LZ1-.3].forEach(s=>FX.bb(P,s-.28,s+.28,0,LE-.8,0,.5,shade(q,.12))); mesh(P); }
    // lower floors on the sun side, behind the podium line
    skin(FX,LZ0+.1,LZ1-.1,.05,2.2,{...panels}); skin(FX,LZ0+.1,LZ1-.1,2.2,PE,{...white,holes:[[LZ0+.7,LZ1-.7,6.3,8.5],[LZ0+.7,LZ1-.7,1.4,3.6]]}); [[6.3,8.5],[1.4,3.6]].forEach(([a,b])=>{ glaze(FX,LZ0+.8,LZ1-.8,a,b,10,1,{warm:.22,fr:0}); mull(FX,LZ0+.8,LZ1-.8,a,b,5); });
    // roof: stair core, fume exhaust stacks in a row, air handlers, duct
    const R=[]; bb(R,LX0+2,LX0+7,y,y+3.2,LZ0+2,LZ0+6,[196,202,204]); mesh(R); skin(face('x',LX0+7),LZ0+2.05,LZ0+5.95,y+.05,y+3.1,{...white,tw:1.0}); skin(face('z',LZ0+6),LX0+2.05,LX0+6.95,y+.05,y+3.1,{...white,tw:1.0,holes:[[LX0+3.2,LX0+4.6,0,y+2.6]]}); bx(LX0+3.3,LX0+4.5,y,y+2.5,LZ0+6,LZ0+6.15,m.dark); C.tileroof({...RF.core,band:0});
    [-12.8,-10.2,-7.6,-5.0].forEach(x=>{ stack(x,LZ0+4.0,y+5.4,.55,{y0:y,band:0,q:[200,206,208]}); add(cy(.75,.75,.4,12),m.dark,x,y+.2,LZ0+4.0); });
    unit(-14.6,y,-12.8,2.8,1.5,3.2,2); unit(-10.8,y,-12.8,2.8,1.5,3.2,2); C.solarheater(-7.4,y,-12.6,{n:1,w:3}); C.solarheater(-4.4,y,-12.6,{n:1,w:3}); { const D=[]; bb(D,-14.4,-3.6,y+.3,y+1.3,-16.2,-15.4,[176,184,188]); for(let i=0;i<6;i++) bb(D,-14.2+i*1.9,-13.9+i*1.9,y,y+.3,-16.3,-15.3,DK); mesh(D); }
  }

  // ---------- podium: two storeys in front, glazed lobby and entrance canopy ----------
  { const FX=face('x',LX1), FZ=face('z',PZ1);
    block(LX0,LX1,LZ1,PZ1,0,PE,m.slab); const y=flat(LX0,LX1,LZ1,PZ1,PE,{p:.8});
    skin(FZ,LX0+.1,LX1-.1,.05,2.0,{...panels,holes:[[-14,-7.6,0,8]]}); skin(FZ,LX0+.1,LX1-.1,2.0,PE-.05,{...white,holes:[[LX0+.7,-14.4,5.9,8.2],[-7.2,LX1-.7,5.9,8.2],[-14,-7.6,0,8.2],[LX0+.7,-14.4,2.6,4.6],[-7.2,LX1-.7,2.6,4.6]]});
    [[LX0+.8,-14.6],[-7.0,LX1-.8]].forEach(([a,b])=>{ [[5.9,8.2],[2.6,4.6]].forEach(([c,d])=>{ const n=Math.round((b-a)/1.3); glaze(FZ,a,b,c,d,n,1,{warm:.25,fr:0}); mull(FZ,a,b,c,d,Math.max(1,Math.round(n/2))); }); });
    C.latwin(FZ,-13.8,-7.8,.2,8.0,{nx:6,ny:4,warm:.4}); skin(FX,LZ1+.1,PZ1-.1,.05,PE-.05,{...white,holes:[[LZ1+.7,PZ1-.7,5.9,8.2],[LZ1+.7,PZ1-.7,2.6,4.6]]}); [[5.9,8.2],[2.6,4.6]].forEach(([c,d])=>{ glaze(FX,LZ1+.8,PZ1-.8,c,d,4,1,{warm:.2,fr:0}); mull(FX,LZ1+.8,PZ1-.8,c,d,2); });
    { const P=[]; [LX0+.3,-14.2,-7.4,LX1-.3].forEach(s=>FZ.bb(P,s-.26,s+.26,0,PE,0,.46,shade(C.RED[0],.12))); mesh(P); } trim(FZ,LX0,LX1+.3,PE+.4,.55); trim(FX,LZ1,PZ1+.3,PE+.4,.55);
    const L=[],Q=[]; FZ.bb(L,-15.9,-5.7,0,.2,0,3.4,[190,186,174]); [-12.6,-9.0].forEach(s=>FZ.bb(Q,s-.6,s+.6,6.7,6.8,.4,2.4,LT)); [-12.6,-9.0].forEach(s=>FZ.bb(L,s-.7,s+.7,6.8,7.1,.0,2.5,DK));
    // porch: tiled roof on red columns, painted beam, the institute's board
    C.tileroof(RF.porch); C.pillars(PCH.map(x=>[x,-1.0]),.2,7.2,.34); C.painted(L,face('z',-1.25),-15.2,-6.4,6.1,6.9,0,.5); C.hsign(face('z',-.72),-10.8,5.55,'研究所',{size:1.5});
    [LX0+.6,LX1-.6].forEach(x=>pipe(L,[[x,PE,PZ1+.45],[x,.2,PZ1+.45]],.13,W)); mesh(L); mesh(Q,m.sign);
    unit(-19.4,y,-6.2,2.4,1.2,2.6,1); C.solarheater(-16.2,y,-6.2,{n:1,w:3}); C.solarheater(-4.6,y,-6.2,{n:1,w:3}); }

  // ---------- test dome: concrete drum, white panelled dome, equipment hatch to the sun, glazed link ----------
  { const L=[]; drum(L,DR,1.7,DE,CONC,{n:26}); drum(L,DR+.12,0,1.7,C.GRANITE,{n:26});
    // a ring of tall red-framed windows high on the drum
    for(let i=0;i<20;i++){ const t=(i+.5)/20*2*PI,p=(w,h,d,o,y,r)=>GEO(w,h,d).translate(o,y,r).rotateY(t).translate(DX,0,DZ); L.push([p(1.5,2.5,.3,0,6.7,DR+.08),shade(pick([[72,120,132],[92,142,150],[54,96,110],[196,160,92]]),.3)]); [-.78,0,.78].forEach(o=>L.push([p(.18,2.8,.36,o,6.7,DR+.12),shade(C.RED[0],.14)])); [5.4,7.3,8.05].forEach(y=>L.push([p(1.76,.18,.36,0,y,DR+.12),shade(C.RED[0],.14)])); }
    mesh(L); add(cy(DR-.1,DR-.1,DE,26),m.slab,DX,DE/2,DZ);
    dome(DX,DE,DZ,DR+.15,{q:DOMEC,n:44,rows:10,sy:DS});
    // meridian ribs and two stiffener rings in white, so the dome reads as a framed metal shell, not a heap of blocks
    { const B=[],P=(a,t,r)=>[DX+Math.sin(t)*Math.cos(a)*r,DE+Math.cos(t)*r*DS,DZ+Math.sin(t)*Math.sin(a)*r]; for(let i=0;i<16;i++){ const a=i/16*2*PI; for(let k=0;k<8;k++){ const t0=.2+k/8*(PI/2-.2),t1=.2+(k+1)/8*(PI/2-.2); B.push([bg(P(a,t0,DR+.32),P(a,t1,DR+.32),.13,.13,4),shade(W,.05)]); } }
      [.62,1.08].forEach(t=>{ for(let i=0;i<48;i++){ const a0=i/48*2*PI,a1=(i+1)/48*2*PI; B.push([bg(P(a0,t,DR+.3),P(a1,t,DR+.3),.11,.11,4),shade(W,.05)]); } }); mesh(B); }
    ringeave();
    const CP=[]; c8(CP,DX,DE+DR*DS-.3,DZ,1.6,.9,[214,208,194],16); c8(CP,DX,DE+DR*DS+.6,DZ,1.9,.25,C.GREEN_TILE[0],16); c8(CP,DX,DE+DR*DS+.85,DZ,1.1,.35,C.GREEN_TILE[2],14); CP.push([at(new THREE.SphereGeometry(.62,10,8),DX,DE+DR*DS+1.6,DZ),C.GOLD]); for(let i=0;i<8;i++){ const t=i/8*2*PI; CP.push([at(GEO(.5,.6,.2),DX+Math.sin(t)*1.7,DE+DR*DS+.3,DZ+Math.cos(t)*1.7,0,t,0),[60,66,70]]); }
    CP.push([bg([DX,DE+DR*DS+.8,DZ],[DX,DE+DR*DS+3.4,DZ],.08,.05,6),DK]); mesh(CP); add(new THREE.SphereGeometry(.22,8,6),m.lamp,DX,DE+DR*DS+3.5,DZ);
    // ladder over the dome to the top vent
    { const S=[]; for(let i=0;i<14;i++){ const a=.12+i/14*1.35,b=a+1.35/14; const p=(v,o)=>[DX+Math.sin(v)*(DR+.25)*Math.cos(.55)+o*.4*Math.sin(.55),DE+Math.cos(v)*(DR+.25)*DS,DZ+Math.sin(v)*(DR+.25)*Math.sin(.55)-o*.4*Math.cos(.55)]; [-1,1].forEach(o=>S.push([bg(p(a,o),p(b,o),.05,.05,4),DK])); S.push([bg(p(a,-1),p(a,1),.04,.04,4),DK]); } mesh(S); }
    // equipment hatch on the sunlit side: concrete box, big shutter, hazard frame
    const x0=DX+DR-1.6,x1=21.6,z0=DZ-2.8,z1=DZ+2.8,FX=face('x',x1),FZ=face('z',z1);
    block(x0,x1,z0,z1,0,7.6,m.slab); skin(FX,z0+.1,z1-.1,.05,7.55,{...panels,holes:[[z0+.8,z1-.8,0,5.4]]}); skin(FZ,x0+.1,x1-.1,.05,7.55,{...panels}); bx(x0-.2,x1+.3,7.6,8.2,z0-.3,z1+.3,m.steel);
    shutter(FX,z0+.8,z1-.8,.1,5.2,[176,184,186]); hazard(FX,z0+.3,z0+.8,0,5.4,0,.5,1); hazard(FX,z1-.8,z1-.3,0,5.4,0,.5,1); trim(FX,z0,z1+.3,6.4,.4); trim(FZ,x0,x1+.3,6.4,.4);
    const D=[],Q=[]; FX.bb(D,DZ-.4,DZ+.4,6.1,6.35,0,.85,DK); FX.bb(Q,DZ-.32,DZ+.32,6.0,6.1,.1,.8,LT); FX.bb(D,z0+.2,z1-.2,0,.12,0,1.4,[176,174,168]);
    // radiation trefoil-free hazard board: plain yellow square with a black dot
    FZ.bb(D,x1-2.8,x1-1.2,3.2,4.8,.1,.25,[226,176,40]); FZ.bb(D,x1-2.2,x1-1.8,3.8,4.2,.25,.32,[30,30,30]); mesh(D); mesh(Q,m.sign);
    // glazed link bridge from the lab to the drum at the second floor
    { const lz0=-13.8,lz1=-10.2,lx0=LX1,lx1=DX-DR+.6; bx(lx0,lx1,5.0,5.5,lz0,lz1,m.slab); bx(lx0,lx1,9.0,9.4,lz0,lz1,m.steel); glaze(face('z',lz1),lx0+.1,lx1-.1,5.5,9.0,3,2,{warm:.3}); glaze(flip(face('z',lz0)),lx0+.1,lx1-.1,5.5,9.0,3,2,{warm:.3}); bx(lx0+.6,lx0+1.1,0,5.0,lz0+.4,lz0+.9,m.steel); } }

  // ---------- antenna mast: tapered white lattice with dishes, panels, platforms and the team band ----------
  { const L=[]; tower(L,MX,MZ,0,MH,MW0,MW1,k=>MASTC[(k>>1)%2]); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
    [12,22,31].forEach((y,k)=>{ const w=MW0+(MW1-MW0)*y/MH+.9; bb(L,MX-w,MX+w,y,y+.15,MZ-w,MZ+w,[150,156,158]); rail(L,[[MX-w,MZ+w],[MX+w,MZ+w],[MX+w,MZ-w]],y+.15,YEL,.9); });
    [[26,0],[26,PI/2],[26,PI],[28.6,PI/4],[28.6,-PI/4]].forEach(([y,a])=>{ const w=MW0+(MW1-MW0)*y/MH+.2; bb(L,MX+Math.cos(a)*w-.35,MX+Math.cos(a)*w+.35,y,y+2.4,MZ+Math.sin(a)*w-.35,MZ+Math.sin(a)*w+.35,[230,230,226]); });
    L.push([bg([MX,MH,MZ],[MX,MH+5.5,MZ],.12,.06,6),[214,218,220]]); [[.35,.35,3],[-.35,.35,2.4]].forEach(([a,b,h])=>L.push([bg([MX+a,MH,MZ+b],[MX+a,MH+h,MZ+b],.04,.03,4),DK]));
    for(let y=.6;y<MH;y+=.55){ const w=MW0+(MW1-MW0)*y/MH; bb(L,MX+w+.05,MX+w+.12,y,y+.07,MZ-.25,MZ+.25,DK); } mesh(L);
    dishAt(MX+MW0*.9+1.0,13.6,MZ+MW0*.9+1.0,1.7,PI/4,.95); dishAt(MX+1.2,23.2,MZ+1.2,1.2,PI/4+.5,1.05);
    { const T=[]; for(let i=0;i<4;i++){ const w=MW0+(MW1-MW0)*(MH-3)/MH+.08,a=i*PI/2; T.push(at(GEO(2*w,1.1,.14),MX+Math.cos(a)*w,MH-3,MZ+Math.sin(a)*w,0,-a+PI/2,0)); } add(H.merge(T),m.team); }
    add(new THREE.SphereGeometry(.3,8,6),m.lamp,MX,MH+5.6,MZ); add(new THREE.SphereGeometry(.22,8,6),m.lamp,MX,22.3,MZ+MW1+.6); }

  // ---------- wind tunnel: fan housing, diffuser, glazed test section with control room, contraction, bell mouth ----------
  { const L=[],PAL=TUN;
    tube(L,TX[0],TX[1],TR[0],TR[1],PAL); tube(L,TX[1],TX[2],TR[1],TR[2],PAL); tube(L,TX[3],TX[4],TR[3],TR[4],PAL); tube(L,TX[4],TX[5],TR[4],TR[5],PAL);
    [TX[0]+.2,TX[1],TX[1]+5,TX[2],TX[3],TX[4],TX[5]-1.4].forEach((x,k)=>{ const r=x<=TX[1]?TR[0]:x<=TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):x<=TX[4]?TR[3]+(TR[4]-TR[3])*(x-TX[3])/(TX[4]-TX[3]):TR[4]; hoop(L,x,r+.2); });
    mesh(L);
    // bell mouth lip and honeycomb at the inlet, facing the sun
    { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateY(PI/2); g.translate(TX[5]+.2,TY,TZ); mesh([[g,[158,44,34]]]); const G=[]; for(let i=-4;i<=4;i++){ const h=Math.sqrt(Math.max(0,TR[5]**2-(i*.95)**2)); G.push([bg([TX[5],TY-h,TZ+i*.95],[TX[5],TY+h,TZ+i*.95],.06,.06,4),[60,66,70]]); G.push([bg([TX[5],TY+i*.95,TZ-h],[TX[5],TY+i*.95,TZ+h],.06,.06,4),[60,66,70]]); } mesh(G); add(at(cy(TR[5]-.1,TR[5]-.1,.3,24),0,0,0,0,0,PI/2),m.dark,TX[5]-.25,TY,TZ); }
    // exhaust fan on the shaded end: blades behind a grille
    { const F=[]; F.push([at(cy(1.0,1.0,1.4,14),TX[0]+.4,TY,TZ,0,0,PI/2),[60,64,66]]); for(let i=0;i<7;i++){ const g=GEO(.12,TR[0]-.8,.9); g.translate(0,(TR[0]-.8)/2+.6,0); g.rotateY(.5); g.rotateX(i/7*2*PI); g.translate(TX[0]-.3,TY,TZ); F.push([g,[150,156,158]]); } mesh(F); }
    // test section: square box with observation windows, control room on top, stairs up
    { const x0=TX[2],x1=TX[3],z0=TZ-3.0,z1=TZ+3.0,y0=TY-3.0,y1=TY+3.0,FZ=face('z',z1); block(x0,x1,z0,z1,y0,y1,m.slab); skin(FZ,x0+.1,x1-.1,y0+.05,y1-.05,{...white,holes:[[x0+.8,x1-.8,TY-1.1,TY+1.4]]}); glaze(FZ,x0+.9,x1-.9,TY-1.0,TY+1.3,6,1,{warm:.45,fr:0}); mull(FZ,x0+.9,x1-.9,TY-1.0,TY+1.3,3); skin(face('x',x1),z0+.1,z1-.1,y0+.05,y1-.05,{...white}); trim(FZ,x0,x1,y1-.4,.4);
      [x0+.8,x1-.8].forEach(x=>{ bx(x-.6,x+.6,0,y0,z0+.6,z1-.6,m.slab); });
      const c0=x0+.6,c1=x1-2.4,cz0=z0+.6,cz1=z1-.4,cy1=y1+3.4; block(c0,c1,cz0,cz1,y1,cy1,m.slab); C.latwin(face('z',cz1),c0+.2,c1-.2,y1+.9,cy1-.5,{nx:5,ny:1,warm:.5}); skin(face('z',cz1),c0+.05,c1-.05,y1+.05,y1+.9,{...white,tw:1.2}); skin(face('x',c1),cz0+.05,cz1-.05,y1+.05,cy1-.05,{...white,tw:1.2}); C.tileroof({...RF.ctrl,band:0});
      const S=[]; rail(S,[[c1,cz1+.2],[x1-.2,cz1+.2],[x1-.2,z0+.5]],y1); mesh(S); const Lg=[]; for(let yy=.4;yy<y1;yy+=.5) bb(Lg,x1+.3,x1+.42,yy,yy+.08,z0+.7,z0+1.5,DK); [z0+.65,z0+1.5].forEach(z=>bb(Lg,x1+.3,x1+.42,0,y1+1.1,z,z+.08,DK)); mesh(Lg); }
    // saddles under the tube
    { const S=[]; [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(S,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(pick(CONC),.1)); bb(S,x-.8,x+.8,0,.3,TZ-r*.8,TZ+r*.8,[170,168,162]); }); mesh(S); }
    // cable trays and a walkway along the top of the diffuser
    { const S=[]; rail(S,[[TX[1]+.5,TZ+.8],[TX[2]-.4,TZ+.8]],TY+TR[1]-.2,YEL,.9); bb(S,TX[1]+.5,TX[2]-.4,TY+TR[2]+.3,TY+TR[2]+.45,TZ-.7,TZ+.7,[150,154,156]); for(let x=TX[1]+1;x<TX[2]-.5;x+=2.4) bb(S,x,x+.15,TY+TR[2]-.5,TY+TR[2]+.3,TZ-.1,TZ+.1,DK); mesh(S); } }

  // ---------- cryogenic tanks and a test round on its cradle by the hatch ----------
  { silo(18.6,3.4,1.5,9.4,{rows:5,n:14,q:[222,226,224]}); silo(18.6,7.6,1.5,9.4,{rows:5,n:14,q:[222,226,224]});
    const P=[]; for(let i=0;i<5;i++) bb(P,14.6+i*.5,14.75+i*.5,.3,3.0,2.4,8.6,[176,184,188]); bb(P,14.4,17.0,0,.3,2.2,8.8,[170,168,162]); bb(P,14.4,17.0,3.0,3.2,2.2,8.8,DK); pipe(P,[[17.1,2.0,5.5],[18.6,2.0,5.5]],.12,[200,206,208]);
    // missile test article on a cradle, the kind of thing this place develops
    const mz=14.6; bb(P,12.4,21.0,0,.5,mz-1.1,mz+1.1,[86,112,66]); for(let i=0;i<7;i++) bb(P,12.5+i*1.22,13.1+i*1.22,.5,.56,mz+1.0,mz+1.1,i%2?[30,30,30]:[226,170,40]); bb(P,13.3,14.3,.5,1.3,mz-.8,mz+.8,DK);
    P.push([bg([17.2,.5,mz-.5],[17.9,2.0,mz-.5],.16,.16,6),[150,156,158]],[bg([17.2,.5,mz+.5],[17.9,2.0,mz+.5],.16,.16,6),[150,156,158]]);
    { const M=[]; M.push([GEO(8.6,.3,1.2).translate(3.0,-.05,0),[60,66,70]]); [-.7,.7].forEach(o=>M.push([GEO(8.4,.2,.14).translate(3.0,.2,o),[200,204,206]]));
      M.push([bg([-1.0,1.05,0],[6.2,1.05,0],.78,.78,14),[112,124,88]],[bg([6.2,1.05,0],[8.0,1.05,0],.78,.08,14),[176,58,42]],[bg([-1.3,1.05,0],[-1.0,1.05,0],.6,.7,14),DK]);
      for(let i=0;i<4;i++){ const a=i*PI/2+PI/4; M.push([at(GEO(1.4,.08,.9),-.4,1.05+Math.sin(a)*1.1,Math.cos(a)*1.1,a,0,0),[60,66,70]]); } M.push([at(cy(.82,.82,.5,14),2.6,1.05,0,0,0,PI/2),[222,218,204]]);
      const g=mesh(M); g.position.set(13.8,1.35,mz); g.rotation.z=.3; }
    [[6.2,4.4,H.GRN],[7.0,5.4,RED],[5.6,5.6,H.GRN]].forEach(q=>drm(P,...q)); for(let i=0;i<6;i++) c8(P,-.4+(i%3)*.6,0,4.2+(i>>1>0?.6:0)*(i>>1),.24,1.6,[60,110,70],10); mesh(P); }
  tufts([[-21.6,6],[21.6,-21.4],[1.4,21],[21.6,14],[-2,-21.6],[-21.6,21]]);
},

// 1: lab footing and first columns, dome base slab with the first ring of drum panels, tunnel saddles, mast footings
build1(H){
  const {m,block,face,skin,siteboard,steelframe,mesh,bb,shade,c8,PRIMER,YEL,PI,add,cy}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, panels={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any}, {drum}=kit(H);
  block(LX0,LX1,LZ0,PZ1,0,.5,m.slab); skin(face('z',PZ1),LX0+.1,LX1-.1,.05,.5,panels); steelframe(LX0+.5,LX1-.5,LZ0+.5,LZ1-.5,LE,{nx:4,nz:3,floors:5,upto:.13});
  add(cy(DR+.4,DR+.4,.5,32),m.slab,DX,.25,DZ); { const L=[]; drum(L,DR,.5,2.1,CONC,{skip:(i)=>i>17}); mesh(L); }
  const L=[]; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
  [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>bb(L,x-.8,x+.8,0,.3,TZ-3,TZ+3,[170,168,162])); [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,1.6,TZ-2.4,TZ+2.4,shade(CONC[0],.1)));
  for(let k=0;k<5;k++) bb(L,-2,8,.1+k*.34,.42+k*.34,1.2+(k%2)*.3,1.8+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<8;i++) bb(L,4+(i%4)*1.7,5.5+(i%4)*1.7,0,.5+(i>>2)*.5,4.4,6.8,shade([190,188,180],.12)); 
  for(let i=0;i<5;i++) L.push([H.at(H.cy(.34,.34,7,10),-16,.85+(i>2?.6:0),-14+(i%3)*.72+(i>2?.36:0),0,0,PI/2),shade(C.RED[0],.15)]); [[-9,-14],[-6.4,-14],[-9,-11.4]].forEach(([x,z])=>{ bb(L,x-1,x+1,.5,.7,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.7+j*.42,1.08+j*.42,z-.95,z+.95,shade(H.pick(C.GREEN_TILE),.25)); }); mesh(L);
  siteboard(15.4,17.4,0);
},

// 2: lab frame to the roof with floors and scaffold, drum half up, tunnel frames on the saddles, mast part way
build2(H){
  const {m,block,face,skin,siteboard,steelframe,scaffold,mesh,bb,bg,shade,PRIMER,PI,add,cy}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, panels={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any}, {drum,tower}=kit(H);
  block(LX0,LX1,LZ0,PZ1,0,.5,m.slab); steelframe(LX0+.5,LX1-.5,LZ0+.5,LZ1-.5,LE,{nx:4,nz:3,floors:5}); steelframe(LX0+.5,LX1-.5,LZ1+.2,PZ1-.5,PE,{nx:4,nz:1,floors:2,brace:0});
  FL.slice(1).forEach(y=>block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,y-.3,y,m.deck)); block(LX0+.4,LX1-.4,LZ1,PZ1-.4,4.4,4.7,m.deck); scaffold(face('z',PZ1),LX0+.6,-8,PE+.4,.3);
  skin(face('z',PZ1),LX0+.1,LX1-.1,.05,2.0,panels);
  C.roofframe({...RF.lab,deck:0,wood:0}); block(-15.9,-5.7,PZ1-.5,0,0,.2,m.slab); C.roofframe(RF.porch); C.pillars(PCH.map(x=>[x,-1.0]),.2,7.2,.34); { const L=[]; PCH.forEach(x=>bb(L,x-.15,x+.15,6.8,7.2,PZ1-.4,-1,shade(PRIMER[0],.2))); mesh(L); }
  add(cy(DR+.4,DR+.4,.5,32),m.slab,DX,.25,DZ); add(cy(DR-.1,DR-.1,6.0,26),m.slab,DX,3.2,DZ); { const L=[]; drum(L,DR,.5,6.9,CONC,{skip:(i,j)=>j>2&&i>12}); mesh(L); }
  const L=[]; tower(L,MX,MZ,0,18,MW0,MW0+(MW1-MW0)*18/MH,PRIMER[0],{top:1}); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162]));
  // tunnel: saddles and hoop frames waiting for their plates
  [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(L,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(CONC[1],.1)); for(let i=0;i<16;i++){ const a=i/16*2*PI,b=(i+1)/16*2*PI; L.push([bg([x,TY+Math.cos(a)*r,TZ+Math.sin(a)*r],[x,TY+Math.cos(b)*r,TZ+Math.sin(b)*r],.14,.14,4),shade(PRIMER[1],.1)]); } });
  [TX[2]+.8,TX[3]-.8].forEach(x=>bb(L,x-.6,x+.6,0,TY-3,TZ-2.4,TZ+2.4,shade(CONC[0],.1))); mesh(L); steelframe(TX[2],TX[3],TZ-3,TZ+3,TY+3,{nx:2,nz:1,floors:1,brace:0});
  siteboard(15.4,17.4,0);
},

// 3: lab clad but the top floor, drum done, dome half panelled on its ribs, tunnel plated without the mouth, mast topped out
build3(H){
  const {m,block,face,skin,siteboard,steelframe,scaffold,mesh,bb,bg,shade,PRIMER,PI,add,cy,glaze,flat,trim,posts}=H, C=CN(H), RF=roofs(C), CONC=C.CREAM, panels={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any}, white={cols:C.CREAM,tw:1.7,th:1.3,mt:m.any}, {mull,ringeave,drum,tower,domeBand,tube,hoop}=kit(H);
  // lab: four floors closed, top floor still frame, scaffold up the sun side
  block(LX0,LX1,LZ0,LZ1,0,FL[4],m.slab); block(LX0,LX1,LZ1,PZ1,0,PE,m.slab); flat(LX0,LX1,LZ1,PZ1,PE,{p:.8}); steelframe(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,LE,{nx:4,nz:3,floors:5,brace:0}); block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,LE-.3,LE,m.deck);
  const FX=face('x',LX1),FZ=face('z',LZ1),PZ=face('z',PZ1),rib=FL.slice(1).map(f=>[f+1.1,f+3.2]).filter(r=>r[0]>PE&&r[0]<FL[4]);
  [[FX,LZ0,LZ1],[FZ,LX0,LX1]].forEach(([F,s0,s1])=>{ skin(F,s0+.1,s1-.1,PE,FL[4]-.05,{...white,holes:rib.map(([a,b])=>[s0+.8,s1-.8,a,b])}); rib.forEach(([a,b])=>{ glaze(F,s0+.8,s1-.8,a,b,Math.round((s1-s0)/1.35),1,{warm:.1,fr:0}); mull(F,s0+.8,s1-.8,a,b,Math.round((s1-s0)/2.7)); }); });
  skin(FX,LZ0+.1,LZ1-.1,.05,PE,{...white}); skin(PZ,LX0+.1,LX1-.1,.05,PE-.05,{...white,holes:[[-14,-7.6,0,8.2]]}); C.latwin(PZ,-13.8,-7.8,.2,8.0,{nx:6,ny:4,warm:.1}); trim(PZ,LX0,LX1+.3,PE+.4,.55); scaffold(FX,LZ0+.4,PZ1-.4,LE-1,.4);
  // curved eave: tiles on the back and far half, bare frame at the near corner; porch half tiled
  C.roofframe({...RF.lab,deck:0,part:(sd,u)=>sd===1||sd===3||(sd===0&&u<.05)}); block(-15.9,-5.7,PZ1,0,0,.2,m.slab); C.roofframe({...RF.porch,part:.5}); C.pillars(PCH.map(x=>[x,-1.0]),.2,7.2,.34); ringeave({skip:i=>i<22||i>54,band:0,core:0});
  // dome: drum finished, lower rows of panels on, upper ribs bare
  { const L=[]; drum(L,DR,0,DE,CONC); domeBand(L,DR+.15,PI/2*.5,PI/2,4,28,DOMEC); for(let i=0;i<14;i++){ const a=i/14*2*PI; for(let k=0;k<6;k++){ const t0=k/6*PI/4,t1=(k+1)/6*PI/4,p=t=>[DX+Math.sin(t)*Math.cos(a)*(DR+.1),DE+Math.cos(t)*(DR+.1)*DS,DZ+Math.sin(t)*Math.sin(a)*(DR+.1)]; L.push([bg(p(t0),p(t1),.12,.12,4),shade(PRIMER[0],.1)]); } } mesh(L); add(cy(DR-.1,DR-.1,DE,26),m.slab,DX,DE/2,DZ); }
  // tunnel: fan, diffuser and test section plated; contraction and mouth still hoops
  { const L=[],PAL=TUN; tube(L,TX[0],TX[1],TR[0],TR[1],PAL); tube(L,TX[1],TX[2],TR[1],TR[2],PAL); [TX[3],TX[3]+2,TX[3]+4,TX[4],TX[5]-1.4].forEach(x=>{ const r=x<=TX[4]?TR[3]+(TR[4]-TR[3])*(x-TX[3])/(TX[4]-TX[3]):TR[4]; for(let i=0;i<16;i++){ const a=i/16*2*PI,b=(i+1)/16*2*PI; L.push([bg([x,TY+Math.cos(a)*r,TZ+Math.sin(a)*r],[x,TY+Math.cos(b)*r,TZ+Math.sin(b)*r],.14,.14,4),shade(PRIMER[1],.1)]); } });
    [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8,TX[4]-.6,TX[5]-1.2].forEach(x=>{ const r=x<TX[1]?TR[0]:x<TX[2]?TR[1]+(TR[2]-TR[1])*(x-TX[1])/(TX[2]-TX[1]):TR[4]; bb(L,x-.6,x+.6,0,TY-r+.6,TZ-r*.7,TZ+r*.7,shade(CONC[1],.1)); }); [-1,1].forEach(o=>L.push([bg([TX[3],TY+o*2.6,TZ],[TX[5]-1.4,TY+o*4.6,TZ],.12,.12,4),shade(PRIMER[2],.1)]));
    mesh(L); block(TX[2],TX[3],TZ-3,TZ+3,TY-3,TY+3,m.slab); skin(face('z',TZ+3),TX[2]+.1,TX[3]-.1,TY-2.95,TY+2.95,{...white}); [TX[2]+.8,TX[3]-.8].forEach(x=>H.bx(x-.6,x+.6,0,TY-3,TZ-2.4,TZ+2.4,m.slab)); }
  { const L=[]; tower(L,MX,MZ,0,MH,MW0,MW1,k=>MASTC[(k>>1)%2]); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[170,168,162])); mesh(L); }
  siteboard(15.4,17.4,0);
},

// 1: hit: lab gutted with floors showing, dome cracked open, mast folded over, tunnel broken at the test section
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI,add,cy}=H, {ringeave,drum,tower,domeBand,tube}=kit(H), C=CN(H), RF=roofs(C), BC=[[132,122,102],[104,96,82],[142,132,112],[82,76,68],[66,60,55]], BT=C.GREEN_TILE.map(q=>q.map(v=>v*.62+8)).concat([[46,44,42]]);
  scorch(-22,21.6,-21.8,16);
  // lab: ragged walls, burnt floor slabs sticking out, one corner still at full height
  block(LX0,LX1,LZ0,PZ1,0,.5,m.deck); broken(face('z',PZ1),LX0,LX1,s=>7.4-Math.abs(s+11)*.35,{cols:BC,w:1.3}); broken(face('x',LX1),LZ0,PZ1,s=>s<-15?16-(s+22)*.6:s<-9?9:6.2,{cols:BC,w:1.3}); broken(face('x',LX0+.5),LZ0,PZ1,s=>(s<-9?13.5:7)+Math.sin(s*.8)*2.6+Math.sin(s*2.1)*1.2,{cols:BC,w:1.3}); broken(face('z',LZ0+.5),LX0,LX1,s=>15.5+Math.sin(s*.6)*3.2+Math.sin(s*1.7)*1.4-(s>-6?5:0),{cols:BC,w:1.3}); broken(face('z',LZ1),LX0,LX1,s=>13-Math.abs(s+9)*.6,{cols:BC,w:1.3});
  { const L=[]; [5.2,9.6,14.0].forEach((y,k)=>{ for(let i=0;i<6;i++){ const x0=LX0+.6+i*3.3; if(H.R()<.3+k*.15) continue; bb(L,x0,x0+3.1,y-.3,y,LZ0+.6,LZ1-.4-(k*2.4),shade(pick(BC),.25)); } }); mesh(L); }
  trim(face('x',LX1),LZ0+1,LZ0+5,14.6,.4); rubble(LX0+.6,LX1-.6,LZ0+.6,PZ1-.6,4.0,190,{ember:.1});
  // the tiled eave hangs in patches on the torn lab, the porch sags on its burnt columns
  C.brokenroof({...RF.lab,y:12.6,h:1.9,sag:1.1,keep:.4,drop:12}); C.brokenroof({...RF.porch,y:6.6,sag:.8,keep:.45,drop:6.6}); C.tilefall(LX1,LX1+3,-9,-3,30,C.GREEN_TILE); C.tilefall(-16,-5,-1,2.4,60,C.GREEN_TILE); { const P=[]; PCH.forEach((x,i)=>{ const h=[6.8,5.2,6.6,3.4][i]; P.push([H.at(cy(.32,.35,h,10),x,h/2,-1.0),[92,36,29]]); }); mesh(P); }
  ringeave({cols:BT,skip:i=>(i>14&&i<40)||i%7===3||i%11===5,band:0,core:0});
  // dome: drum ragged, lower panels hang on, the crown is gone and the ring beam shows
  { const L=[]; drum(L,DR,0,DE,BC,{skip:(i,j)=>j>3&&(i>8&&i<16)||H.R()<.06*j}); domeBand(L,DR+.15,PI/2*.3,PI/2,5,28,BC,{skip:(i,j)=>(i>2&&i<12&&j<4)||(i>5&&i<9)||H.R()<.15}); for(let i=0;i<10;i++){ const a=i/10*2*PI+.3,p=t=>[DX+Math.sin(t)*Math.cos(a)*(DR+.1),DE+Math.cos(t)*(DR+.1)*DS-(t<.6?1.5:0),DZ+Math.sin(t)*Math.sin(a)*(DR+.1)]; if(i%3) L.push([bg(p(PI/2*.55),p(.4),.14,.14,4),[84,74,66]]); } mesh(L); add(cy(DR-.4,DR-.4,4.0,26),m.dark,DX,2.0,DZ); }
  rubble(DX-DR+1,DX+DR-1,DZ-DR+1,DZ+DR-1,3.6,140,{ember:.12});
  // hatch block burnt, shutter blown in
  block(DX+DR-1.6,21.6,DZ-2.8,DZ+2.8,0,4.4,m.dark); broken(face('x',21.6),DZ-2.8,DZ+2.8,s=>Math.abs(s-DZ)<1.8?0:6.6);
  // mast: lower section standing, the top folded down across the back
  { const L=[]; tower(L,MX,MZ,0,16,MW0,MW0+(MW1-MW0)*16/MH,k=>k%2?[120,116,110]:[124,52,42],{top:0}); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[120,116,110])); const C=[[1,1],[1,-1],[-1,-1],[-1,1]],w=1.2; for(let k=0;k<5;k++){ const a=[MX+k*3.6,16-k*2.8,MZ+k*.6],b=[MX+(k+1)*3.6,16-(k+1)*2.8,MZ+(k+1)*.6]; C.forEach(([i,j])=>L.push([bg([a[0],a[1]+i*w*.6,a[2]+j*w],[b[0],b[1]+i*w*.6,b[2]+j*w],.13,.13,4),[112,108,104]])); L.push([bg([a[0],a[1]-w*.6,a[2]-w],[b[0],b[1]+w*.6,b[2]+w],.07,.07,4),[112,108,104]]); } mesh(L); }
  // tunnel: fan and diffuser burnt in place, test section gone, contraction dropped nose-down
  { const L=[]; tube(L,TX[0],TX[1],TR[0],TR[1],BC,{core:0}); tube(L,TX[1],TX[2]-2.5,TR[1],TR[2]+.3,BC,{core:0}); mesh(L); add(H.bg([TX[0],TY,TZ],[TX[2]-2.5,TY,TZ],TR[0]-.3,TR[2],20),m.dark);
    const D=[]; [TX[0]+1.6,TX[1]-1.6,TX[1]+4.8].forEach(x=>bb(D,x-.6,x+.6,0,TY-TR[1]+.6,TZ-2.6,TZ+2.6,shade(BC[0],.1))); D.push([bg([TX[3]+.4,1.8,TZ+.4],[TX[5]-.6,3.2,TZ-.6],2.4,3.6,18),[92,88,84]]); bb(D,TX[2],TX[3],0,1.2,TZ-2.6,TZ+2.6,[84,80,76]); mesh(D); }
  rubble(TX[2]-1,TX[3]+1,TZ-3.2,TZ+3.2,2.4,60,{ember:.12});
},

// 2: low heap: the drum ring and the tunnel's bell mouth still say what stood here
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,c8,PI,add,THREE}=H, {drum}=kit(H), C=CN(H), RF=roofs(C), BC=[[96,92,88],[78,74,70],[112,108,102]];
  scorch(-22,21.6,-21.8,16); block(LX0,LX1,LZ0,PZ1,0,.4,m.deck); rubble(LX0+.3,LX1-.3,LZ0+.3,PZ1-.3,4.2,260); broken(face('z',LZ0+.5),LX0,LX1,()=>3.0); broken(face('x',LX0+.5),LZ0,PZ1,()=>2.6);
  { const L=[]; drum(L,DR,0,2.6,BC,{skip:(i,j)=>j>0&&(i%5===2||i%7===4)}); mesh(L); } rubble(DX-DR+.6,DX+DR-.6,DZ-DR+.6,DZ+DR-.6,3.2,170);
  C.brokenroof({x0:-18,x1:-8,z0:-18,z1:-9,y:2.0,h:2.2,run:1.8,over:1,lift:1,kind:'skirt',deck:0,cols:C.GREEN_TILE,keep:.55,sag:1.1,drop:2}); C.tilefall(LX0+2,LX1-1,LZ0+2,PZ1-1,110,C.GREEN_TILE,2.4); C.tilefall(-16,-5,-3,1.5,50,C.GREEN_TILE);
  { const g=new THREE.TorusGeometry(TR[5]+.25,.55,10,32); g.rotateX(PI/2-.12); g.translate(TX[4]+1,.75,TZ+1); mesh([[g,[96,42,34]]]); }
  rubble(TX[0],TX[3],TZ-3,TZ+3,1.8,110); const L=[]; [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>bb(L,MX+i*MW0-.6,MX+i*MW0+.6,0,.5,MZ+j*MW0-.6,MZ+j*MW0+.6,[110,106,100])); L.push([bg([MX,.5,MZ],[MX+9,1.2,MZ+2.4],.8,.4,4),[104,100,96]]); mesh(L);
}});
}
