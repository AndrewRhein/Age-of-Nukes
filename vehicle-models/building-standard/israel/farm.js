// Israeli barn (il-farm), 3 × 3 tiles: the same plan as `farm`. Kept: the row of three tall grain bins with their catwalk, the elevator leg with
// spouts to every bin and its blinking lights, the monitor barn with a raised centre nave over two aisles, the X-braced doors, bales and fuel tank.
// Israeli: a kibbutz barn in sand render between white piers under curved white concrete shells, green doors, a row of solar water heaters on the
// ridge, cast sand-coloured silos with low white domes and their grain painted on (wheat, corn, soya), the round concrete water tower on tall legs
// where the US barn has its dryer, a small rounded greenhouse at the front.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const BX0=-19, BX1=4, BZ0=-3, BZ1=15;                 // machine barn
const NZ0=2.5, NZ1=9.5, NC=(NZ0+NZ1)/2;               // raised centre nave between the two aisles
const EA=7.6, ES=10.4, EN=12.8, RN=2.5, OV=.8;        // aisle eaves, aisle roof at the nave wall, nave eaves, nave rise, overhang
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=15.4, CR=2.45, PEAK=BH+CR;   // grain bins in a row along the sunny side
const LX=6.6, LZ=8.2, LH=33, LW=1.2;                  // bucket elevator leg: lattice tower centre, head height, half width
const KZ=[9.55,10.45];                                // leg casings stand on the +Z face of the tower
const TWX=2.0, TWZ=-15.3, TWH=21.5;                   // kibbutz water tower behind the leg: centre and top of the tank
const CWY=PEAK+1.15;                                  // catwalk over the bin roofs
const GH=[-18.7,-12.7,15.7,19.0,3.5];                 // greenhouse at the front: x0 x1 z0 z1 height
const SDR=[-11.4,-4.2], MDR=[-2.4,2.8], DHT=6.2, NDR=[NZ0+.9,NZ1-.9];   // sliding doors, machine door, door height, door into the nave
const NAMES=['סויה','תירס','חיטה'], ANG=[.3,.4,.6];                  // soya, corn, wheat (front bin), and where round the bin they stand
const PX=[BX0+.45,-12.05,-3.55,BX1-.45], PZ=[BZ0+.45,NZ0+.05,NZ1-.05,BZ1-.45];  // white piers of the two seen walls
const W=[240,238,230], DK=[52,60,66], LT=[255,226,160], LAT=[186,196,200];
// heights of the shells across the barn
const nave=z=>{ const d=Math.abs(z-NC),h=(NZ1-NZ0)/2; return EN+.1+(d<h?RN*(1-(d/h)**2):-(d-h)*.35); };
const aisle=z=>{ const t=Math.max(0,z<NC?(NZ0-z)/(NZ0-BZ0):(z-NZ1)/(BZ1-NZ1)); return EA+.05+(t<1?(ES-EA+.1)*Math.sqrt(1-t**2.4):-(t-1)*1.2); };
const span=(a,b,f,n,p=1)=>[...Array(n+1)].map((_,i)=>{ const z=a+(b-a)*Math.pow(i/n,p); return [z,f(z)]; });
const PN=span(NZ0-OV,NZ1+OV,nave,12), PF=span(NZ1,BZ1+OV,aisle,9,.72), PB=span(NZ0,BZ0-OV,aisle,9,.72);
const top=z=>z<NZ0||z>NZ1?aisle(z)-.12:nave(z)-.12;

const kit=H=>{
  const C=IL(H), {flip}=C, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,add,glaze,shutter,hazard,pipe,lattice,YEL,THREE,block}=H, FZ=face('z',BZ1), FX=face('x',BX1);
  // cast shell over a profile [[z,y],...]: lapped white panels on a dark core. on(u,k) leaves panels out, dy lowers it, tilt shakes it
  const shell=(P,{x0=BX0-OV,x1=BX1+OV,w=2.3,cols=C.WHITEB,on=null,tilt=0,dy=0,core=1,edge=1}={})=>{ const L=[],D=[],n=Math.round((x1-x0)/w),e=(x1-x0)/n; for(let k=0;k<P.length-1;k++){ const [z0,y0]=P[k],[z1,y1]=P[k+1],l=Math.hypot(z1-z0,y1-y0),an=-Math.atan2(y1-y0,z1-z0); for(let i=0;i<n;i++){ if(on&&!on((i+.5)/n,k)) continue; const g=GEO(e-.07,.22,l+.02); at(g,x0+(i+.5)*e,(y0+y1)/2+.2+dy+H.J(tilt),(z0+z1)/2,an+H.J(tilt*.3),0,H.J(tilt*.2)); L.push([g,shade(pick(cols),.1)]); } if(core){ const g=GEO((x1-x0)-.2,.2,l+.04); D.push([at(g,(x0+x1)/2,(y0+y1)/2+.04+dy,(z0+z1)/2,an),[8,8,8]]); } }
    if(L.length) mesh(L); if(D.length) mesh(D,m.black); if(edge){ const E=[]; for(let k=0;k<P.length-1;k++) [x0,x1].forEach(x=>C.beam(E,[x,P[k][1]+.12+dy,P[k][0]],[x,P[k+1][1]+.12+dy,P[k+1][0]],.34,.5,cols[2])); mesh(E); } };
  const ribs=(L,P,{n=6,q=C.BETON,w=.42,dy=0,on=null}={})=>{ for(let i=0;i<=n;i++){ if(on&&!on(i)) continue; const x=BX0+.35+(BX1-BX0-.7)*i/n; for(let k=0;k<P.length-1;k++) C.beam(L,[x,P[k][1]-.1+dy,P[k][0]],[x,P[k+1][1]-.1+dy,P[k+1][0]],w,.4,shade(pick(q),.12)); } };
  const HZ=[[SDR[0],SDR[1],0,DHT+.3],[MDR[0]-.6,MDR[1]+.6,0,DHT+.8]], HX=[[NDR[0]-.6,NDR[1]+.6,0,7]], WZ=[[-17.05,4.9],[-14.0,4.9]], WX=[[-.35,4.6],[12.3,4.6]];
  // render walls up to h, concrete foot, white piers
  const walls=(h=99,{back=1,piers=1,kind='sand',o={}}={})=>{ const t=z=>Math.min(h,top(z)),hz=[...HZ,...C.holes(WZ,2.0,1.9)],hx=[...HX,...C.holes(WX,1.9,1.9)]; C.wall(FZ,BX0,BX1,.02,1.2,'conc',{holes:hz}); C.wall(FX,BZ0,BZ1,.02,1.2,'conc',{holes:hx}); C.wall(FZ,BX0,BX1,1.2,Math.min(h,EA),kind,{...o,holes:hz}); C.wall(FX,BZ0,BZ1,1.2,Math.min(h,EN+RN),kind,{...o,len:.95,holes:hx,top:t});
    if(back){ C.wall(flip(face('x',BX0)),BZ0,BZ1,.02,Math.min(h,EN+RN),kind,{...o,len:.95,top:t}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,Math.min(h,EA),kind,o); }
    if(piers){ const L=[]; PX.forEach(s=>{ for(let y=0;y<Math.min(h,EA)-.1;y+=1.9) FZ.bb(L,s-.42,s+.42,y+.015,Math.min(h,EA,y+1.9)-.015,0,.5,shade(pick(C.WHITEB),.07)); }); PZ.forEach(s=>{ const H1=Math.min(h,top(s)-.05); for(let y=0;y<H1-.1;y+=1.9) FX.bb(L,s-.42,s+.42,y+.015,Math.min(H1,y+1.9)-.015,0,.5,shade(pick(C.WHITEB),.07)); }); mesh(L); } };
  // cast silo: sand panels between thin white rings, low white dome with a hatch, caged ladder, aeration fan, the grain painted on.
  // cut(i) gives a ragged top per panel column (for the wrecks), roof:0 leaves it open
  const bin=(x,z,{h=BH,roof=1,band=1,cols=C.SAND,cut=null,fan=1,ladder=1,name=null,a=0}={})=>{ const n=22,rows=Math.max(1,Math.round(h/1.54)),e=h/rows,L=[],S=[]; add(cy(BR+.7,BR+.85,.5,28),m.slab,x,.25,z);
    for(let i=0;i<n;i++) for(let j=0;j<rows;j++){ const t=(i+(j%2)/2)/n*2*PI,tp=cut?Math.max(0,Math.min(h,cut(i))):h,y0=.5+j*e,y1=Math.min(.5+tp,y0+e); if(y1-y0<.25) continue; L.push([at(GEO(2*BR*Math.tan(PI/n)-.04,y1-y0-.05,.24),x+Math.sin(t)*BR,(y0+y1)/2,z+Math.cos(t)*BR,0,t,0),shade(pick(cols),.14)]); } mesh(L);
    const hb=cut?Math.max(.6,Math.min(h,...Array.from({length:n},(_,i)=>cut(i)))):h; add(cy(BR-.05,BR-.05,hb,n),m.black,x,.5+hb/2,z);
    if(!cut&&h>6) [.34,.67].forEach(k=>S.push([at(cy(BR+.22,BR+.22,.26,n*2),x,.5+h*k,z),C.WHITEB[0]]));
    if(roof){ C.dome(x,z,.5+h,BR+.12,{h:CR-.5,drum:.5,n:18}); S.push([at(cy(.8,1.0,.5,14),x,.5+PEAK-BH+h-.1,z),W],[at(cy(.5,.5,.4,12),x,.5+PEAK-BH+h+.3,z),DK]); }
    if(band) add(cy(BR+.2,BR+.2,.5,n*2),m.team,x,.5+h-.75,z);
    if(ladder){ const t=2.5,lx=x+Math.sin(t)*(BR+.45),lz=z+Math.cos(t)*(BR+.45),up=cut?Math.min(h,cut(9))*.8:h; for(let y=.9;y<up;y+=.5) S.push([at(GEO(.12,.07,.7),lx,.5+y,lz,0,t,0),DK]); [-.36,.36].forEach(o=>S.push([at(GEO(.08,up-1,.08),lx+Math.cos(t)*o,.5+(up+1)/2,lz-Math.sin(t)*o),DK])); for(let y=3;y<up;y+=1.4){ const c=at(new THREE.TorusGeometry(.5,.04,4,10,PI),0,0,0,PI/2,0,0); c.rotateY(t+PI/2); c.translate(x+Math.sin(t)*(BR+.75),.5+y,z+Math.cos(t)*(BR+.75)); S.push([c,DK]); } }
    if(fan){ const t=.6,p=(r,w)=>[x+Math.sin(t)*(BR+r),w,z+Math.cos(t)*(BR+r)]; S.push([at(GEO(1.6,1.3,1.1),...p(.75,1.45),0,t,0),C.STEELB[0]],[at(cy(.72,.72,.9,14),...p(1.6,1.55),PI/2,t,0),[214,170,46]],[at(cy(.45,.45,.7,10),...p(2.3,1.55),PI/2,t,0),[60,64,66]],[at(GEO(1.0,.5,1.0),...p(1.6,.5),0,t,0),[150,148,142]]); }
    // letters bent round the wall
    if(name){ const N=[],r=BR+.13; C.letters(N,face('x',0),0,h*.505+.5,name,1.75,C.SIGNTEAL,{d0:0,d1:.1,weight:.22}); N.forEach(([g])=>{ const p=g.attributes.position; for(let i=0;i<p.count;i++){ const d=p.getX(i),b=a+p.getZ(i)/r; p.setXYZ(i,x+Math.cos(b)*(r+d),p.getY(i),z+Math.sin(b)*(r+d)); } g.computeVertexNormals(); }); mesh(N,m.sign); }
    if(S.length) mesh(S); };
  // sliding doors: green boards, white bracing
  const xdoor=(F,a,b,h)=>{ F.bx(a,b,.05,h,0,.1,m.black); const L=[],c=(a+b)/2,n=Math.round((b-a)/.7),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.22,shade(C.K(C.GREENSH,1.25),.16)); [[a,c],[c,b]].forEach(([p,q])=>{ F.bb(L,p,q,.1,.4,.2,.36,W); F.bb(L,p,q,h-.42,h-.05,.2,.36,W); F.bb(L,p,p+.32,.1,h,.2,.36,W); F.bb(L,q-.32,q,.1,h,.2,.36,W); F.bar(L,[p+.2,.4],[q-.2,h-.4],.24,.34,W); F.bar(L,[p+.2,h-.4],[q-.2,.4],.24,.34,W); }); F.bb(L,a-.4,b+.4,h+.05,h+.4,0,.6,DK); mesh(L); };
  const tower=(L,h)=>{ lattice(L,[LX,0,LZ],[LX,h,LZ],[1,0,0],[0,0,1],LW,LAT,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,C.BETON[1]); };
  const cases=(L,h)=>{ KZ.forEach(z=>{ for(let y=1.8;y<h-.1;y+=2.4) bb(L,LX-.34,LX+.34,y+.02,Math.min(h,y+2.4)-.02,z-.27,z+.27,shade(pick(C.WHITEB),.08)); for(let y=4.2;y<h;y+=2.4) bb(L,LX-.42,LX+.42,y-.08,y+.08,z-.35,z+.35,C.STEELB[3]); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,C.STEELB[0]); bb(L,LX-1.4,LX+1.4,2.2,2.4,LZ+.9,LZ+3.0,DK); };
  const landing=(L,y)=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>[1.05,.55].forEach(h=>L.push([bg([a,y+h,b],[c,y+h,d],.05,.05,4),YEL]))); };
  const core=()=>{ block(BX0+.1,BX1-.1,BZ0+.1,NZ0,0,EA-.1,m.black); block(BX0+.1,BX1-.1,NZ1,BZ1-.1,0,EA-.1,m.black); block(BX0+.1,BX1-.1,NZ0,NZ1,0,EN,m.black); [[PF,0],[PB,1]].forEach(([P,k])=>P.slice(0,-1).forEach(([z,y],i)=>{ const z2=P[i+1][0]; if(Math.max(z,z2)>BZ1||Math.min(z,z2)<BZ0) return; block(BX0+.12,BX1-.12,Math.min(z,z2),Math.max(z,z2),EA-.2,Math.max(EA-.1,Math.min(y,P[i+1][1])-.15),m.black); })); };
  return {C,flip,FZ,FX,shell,ribs,walls,bin,xdoor,tower,cases,landing,core,WZ,WX,HZ,HX};
};

registerBuilding({ id:'il-farm', name:'Israeli Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const K=kit(H), {C,flip,FZ,FX}=K, {THREE,add,m,V,cy,at,bg,bb,shade,pick,face,trim,glaze,posts,hazard,shutter,mesh,GEO,block,lattice,pipe,YEL,tufts}=H;

  // ---------- monitor barn: tall centre nave with clerestory, lower aisles either side, all under curved white shells ----------
  { const NF=face('z',NZ1),ND=NDR,L=[],Q=[]; K.core(); block(BX0,BX1,BZ0,BZ1,0,.3,m.slab); K.walls(); K.shell(PF); K.shell(PB); K.shell(PN);
    C.windows(FZ,K.WZ,2.0,1.9,{style:'plain',warm:.25,roll:0}); C.windows(FX,K.WX,1.9,1.9,{style:'plain',warm:.25,roll:0});
    [NF,flip(face('z',NZ0))].forEach((F,i)=>glaze(F,BX0+.4,BX1-.4,ES+.45,EN-.05,18,1,{warm:i?.1:.16,fr:0})); posts(NF,[BX0+.3,-13.3,-7.5,-1.7,BX1-.3],ES,EN,.2,.3);
    K.xdoor(FZ,SDR[0],SDR[1],DHT); shutter(FZ,MDR[0],MDR[1],.1,DHT+.1,C.STEELB[0]); hazard(FZ,MDR[0]-.6,MDR[0],0,DHT+.2,0,.55,1); hazard(FZ,MDR[1],MDR[1]+.6,0,DHT+.2,0,.55,1); C.brow(FZ,MDR[0]-.7,MDR[1]+.7,DHT+.25,{d:1.0,h:.32});
    shutter(FX,ND[0],ND[1],.1,6.3,C.STEELB[0]); hazard(FX,ND[0]-.6,ND[0],0,6.4,0,.55,1); hazard(FX,ND[1],ND[1]+.6,0,6.4,0,.55,1); C.brow(FX,ND[0]-.8,ND[1]+.8,6.45,{d:1.1,h:.36});
    [[FZ,-7.8,6.72],[FZ,.2,5.95],[FX,NC,7.3]].forEach(([F,s,y],i)=>{ if(i===1) return; F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); });
    // grain-ear sign in the gable
    const sy=10.4; FX.bb(L,NC-1.6,NC+1.6,sy-1.4,sy+1.6,.1,.3,C.SIGNTEAL); const G=[[222,182,92],[206,166,80],[232,196,112]]; FX.bb(Q,NC-.06,NC+.06,sy-1.1,sy+1.25,.3,.42,G[0]); for(let k=0;k<5;k++) [-1,1].forEach(s=>{ const g=GEO(.12,.55,.26); g.rotateX(s*.55); g.rotateY(PI/2); g.translate(BX1+.4,sy-.5+k*.38,NC+s*.22); Q.push([g,pick(G)]); });
    // walkway deck along the ridge with a row of water heaters, skylights low on the front shell
    for(let i=0;i<9;i++) bb(L,-16.4+i*2.1,-14.35+i*2.1,nave(NC)-.1,nave(NC)+.5,NC-1.3,NC+1.3,shade(pick(C.DECK),.1));
    { const k=3; for(let i=0;i<5;i++) for(let j=0;j<2;j++) for(let r=0;r<2;r++){ const [z0,y0]=PF[k+r],[z1,y1]=PF[k+r+1],l=Math.hypot(z1-z0,y1-y0); Q.push([at(GEO(1.0,.12,l-.12),-16.3+i*4.2+j*1.12,(y0+y1)/2+.34,(z0+z1)/2,-Math.atan2(y1-y0,z1-z0),0,0),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.3)]); } }
    mesh(L); mesh(Q,m.sign); C.solar(-8.0,NC-.1,nave(NC)+.5,{n:5,ax:'x',k:1.45}); trim(FZ,BX0,BX1,EA-.5,.52); trim(FX,BZ0,NZ0-.5,7.0,.52); trim(FX,NZ1+.5,BZ1,7.0,.52); C.downpipe(FZ,[-3.0],.1,EA-.8,{d:.3}); }

  // ---------- cast silos ----------
  BIZ.forEach((z,i)=>K.bin(BIX,z,{name:NAMES[i],a:ANG[i]}));

  // ---------- bucket elevator leg: lattice tower, twin casings, head house, distributor and spouts ----------
  { const L=[]; K.tower(L,LH); K.cases(L,LH); [11,21,CWY-.4].forEach(y=>K.landing(L,y));
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,DK); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,DK));
    // head house on top with drive, one water heater and warning lights
    const hh={x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6}; C.box(hh,LH,LH+2.4,'white',{len:.8,h:.8,hx:[[LZ-.5,LZ+1.7,LH+.9,LH+1.7]],hz:[[LX-1.0,LX+1.0,LH+.9,LH+1.7]]}); glaze(face('x',hh.x1),LZ-.5,LZ+1.7,LH+.9,LH+1.7,3,1,{fr:0,warm:.3}); glaze(face('z',hh.z1),LX-1.0,LX+1.0,LH+.9,LH+1.7,3,1,{fr:0,warm:.3}); C.solid(hh,LH-.15,LH+.05,m.slab,.15);
    const yt=C.flatroof({...hh,y:LH+2.4,p:.42,over:.3,bh:.3,t:1.2,band:0}).top; C.teamband(hh,LH+2.35,{h:.34,g:.3}); C.solar(LX+.1,LZ+.6,yt,{n:1,k:1.2});
    L.push([at(cy(.85,.85,1.3,14),LX,LH-4.2,LZ),W],[at(new THREE.ConeGeometry(.85,1.0,14).rotateX(PI),LX,LH-5.35,LZ),C.STEELB[0]]); bb(L,LX-.3,LX+.3,LH-3.6,LH,LZ+.8,LZ+1.4,W);
    BIZ.forEach(z=>pipe(L,[[LX+.4,LH-5.6,LZ],[BIX,PEAK+.45,z]],.19,[176,188,192]));
    // catwalk truss from the tower across the bin roofs
    const d=V(BIX-LX-LW,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW,CWY,LZ],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.55,LAT,.1); lattice(L,[BIX,CWY,BIZ[2]],[BIX,CWY,BIZ[0]-1],[0,1,0],[1,0,0],.55,LAT,.1);
    for(let z=BIZ[0]-1;z<BIZ[2];z+=.7) bb(L,BIX-.6,BIX+.6,CWY+.55,CWY+.65,z,z+.6,[130,136,140]); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY+1.65,BIZ[0]-1],[BIX+o,CWY+1.65,BIZ[2]],.05,.05,4),YEL]); for(let z=BIZ[0]-1;z<=BIZ[2]+.1;z+=1.9) L.push([bg([BIX+o,CWY+.6,z],[BIX+o,CWY+1.65,z],.05,.05,4),YEL]); });
    BIZ.forEach(z=>bb(L,BIX-.25,BIX+.25,PEAK+.4,CWY-.5,z-.25,z+.25,DK));
    // dump pit with grate in front of the boot, unload conveyor along the yard
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,C.BETON[1]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,[40,42,44]); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,[200,160,44]); [BIZ[0],BIZ[1],-8.9,.5].forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,C.BETON[3]));
    mesh(L); [[LX-1.75,LZ-1.55],[LX+1.75,LZ+2.75]].forEach(([x,z])=>{ add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,LH+3.15,z).name='beaconOn'; const e=add(new THREE.SphereGeometry(.24,8,6),m.dark,x,LH+3.15,z); e.name='beaconOff'; e.visible=false; }); }

  // ---------- kibbutz water tower, greenhouse ----------
  C.watertower(TWX,TWZ,TWH,{r:3.1,th:5.0,cols:C.WHITEB}); C.greenhouse(...GH,{ax:'x'});

  // ---------- props: round hay bales, crates of oranges, fuel tank ----------
  { const HB=[[206,176,104],[194,162,92],[214,186,116]],L=[]; const bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); };
    [[-4.6,16.2],[-4.6,18.0],[-3.2,16.2],[-3.2,18.0]].forEach(([x,z])=>bale(x,0,z)); [-4.6,-3.2].forEach(x=>bale(x,1.55,17.1));
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<(i?2:3);k++){ const x=-10.6+i*1.45,z=16.3+j*1.5,y=k*.72; bb(L,x-.62,x+.62,y+.08,y+.68,z-.62,z+.62,shade([92,140,96],.16)); [.2,.42].forEach(h=>bb(L,x-.65,x+.65,y+h,y+h+.08,z-.65,z+.65,shade([70,112,76],.12))); if(k===(i?1:2)) for(let a=0;a<9;a++) L.push([at(GEO(.34,.34,.34),x-.38+(a%3)*.38,y+.74,z-.38+((a/3)|0)*.38,H.R(),H.R(),0),shade([234,142,40],.2)]); }
    bb(L,-20,-17.6,0,.5,4.6,9.4,C.BETON[2]); L.push([at(cy(.95,.95,3.6,16),-18.8,1.6,7,PI/2),shade(C.GREENSH,.05)]); [-1.2,1.2].forEach(o=>bb(L,-19.4,-18.2,.5,.9,7+o-.2,7+o+.2,DK)); mesh(L); }
  tufts([[-19.6,12.4],[4.8,15.6],[18.6,-8.8],[-2,-18.6],[11.8,17.6]]);
},

// 1: barn slab, concrete columns, the first blocks, silo footings with the first ring on the front one, leg footing, panels on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,cy,shade,pick,YEL,add}=H, L=[];
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); C.cframe({x0:BX0+.2,x1:BX1-.2,z0:BZ0+.2,z1:BZ1-.2},[EA],{y0:.5,nx:6,nz:4,upto:.4}); K.walls(1.2,{piers:0,back:0}); C.wall(K.FZ,BX0,-12,1.2,2.9,C.BLOCK.map(q=>C.K(q,1.45)),{len:.95,h:.48,top:s=>2.9-(s+19)*.14}); block(BX0+.1,-12,BZ1-.4,BZ1-.02,.4,1.85,m.slab);
  BIZ.forEach((z,i)=>i===2?K.bin(BIX,z,{h:1.7,roof:0,band:0,fan:0,ladder:0}):add(cy(BR+.7,BR+.85,.5,28),m.slab,BIX,.25,z));
  K.tower(L,4.6);
  add(cy(3.2,3.3,.6,20),m.slab,TWX,.3,TWZ); for(let i=0;i<6;i++){ const a=(i+.5)/6*2*PI,x=TWX+Math.cos(a)*2.7,z=TWZ+Math.sin(a)*2.7; bb(L,x-.3,x+.3,.5,2.9,z-.3,z+.3,shade(pick(C.BETON),.1)); bb(L,x-.05,x+.05,2.8,3.8,z-.05,z+.05,C.REBAR); }
  // stacks of curved white shell panels, bars, blocks
  for(let k=0;k<6;k++) for(let j=0;j<2;j++) bb(L,12.8+j*2.4,14.9+j*2.4,.1+k*.24,.31+k*.24,14.2,16.6,shade(pick(C.SAND),.1)); for(let k=0;k<5;k++) bb(L,-16,-10,.5+k*.3,.76+k*.3,2,4.4,shade(pick(C.WHITEB),.1)); for(let i=0;i<10;i++) bb(L,-8,1,.52+(i>>2)*.16,.62+(i>>2)*.16,9.6+(i%4)*.3,9.72+(i%4)*.3,shade(C.REBAR,.25)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-5+i*.65,-4.4+i*.65,.5+k*.5,.96+k*.5,12,13.2,shade(C.K(pick(C.BLOCK),1.45),.1));
  mesh(L); siteboard(9.4,16.6,0);
},

// 2: concrete frame with the bare curved ribs of all three shells, block walls climbing, one silo finished, two rising, leg and water tower half up
build2(H){
  const K=kit(H), {C}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[], GB=C.BLOCK.map(q=>C.K(q,1.5));
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); const o={x0:BX0+.2,x1:BX1-.2},f={y0:.4,nx:6,nz:1,slabs:0,props:0}; C.cframe({...o,z0:BZ0+.2,z1:NZ0},[EA],f); C.cframe({...o,z0:NZ1,z1:BZ1-.2},[EA],f); C.cframe({...o,z0:NZ0,z1:NZ1},[EN],f);
  [[EA,BZ0+.3],[EA,BZ1-.3],[ES,NZ0],[ES,NZ1],[EN,NZ0],[EN,NZ1]].forEach(([y,z])=>bb(L,BX0,BX1,y-.45,y,z-.25,z+.25,shade(C.BETON[0],.08))); [PF,PB,PN].forEach(P=>K.ribs(L,P)); [[PN,6],[PF,4],[PB,4]].forEach(([P,k])=>bb(L,BX0+.2,BX1-.2,P[k][1]-.2,P[k][1]+.1,P[k][0]-.15,P[k][0]+.15,shade(C.BETON[1],.08)));
  mesh(L); K.shell(PN,{x1:BX0+6.2,edge:0}); K.walls(1.2,{piers:0,back:0}); C.wall(K.FZ,BX0,BX1,1.2,4.6,GB,{len:.95,h:.48,holes:[...K.HZ,...C.holes(K.WZ,2.0,1.9)],top:s=>s<-11?4.6:s<-3.4?3.4:1.2}); block(BX0+.1,SDR[0],BZ1-.3,BZ1-.02,.4,3.4,m.black); block(SDR[1],MDR[0]-.6,BZ1-.3,BZ1-.02,.4,3.3,m.black); C.wall(K.FX,BZ0,NDR[0]-.7,1.2,3.8,GB,{len:.95,h:.48}); block(BX1-.3,BX1-.02,BZ0+.1,NDR[0]-.7,.4,3.7,m.black);
  scaffold(K.FZ,-7.6,BX1-.4,EA-1.4); K.bin(BIX,BIZ[0],{band:0}); K.bin(BIX,BIZ[1],{h:BH*.6,band:0,ladder:0,fan:0,roof:0}); K.bin(BIX,BIZ[2],{h:3.6,roof:0,band:0,fan:0,ladder:0});
  { const T=[]; K.tower(T,21); bb(T,LX-1.7,LX+1.7,10.8,11,LZ-1.7,LZ+1.7,[120,126,130]); for(let k=0;k<5;k++) for(let j=0;j<2;j++) bb(T,12.8+j*2.4,14.9+j*2.4,k*.24,.21+k*.24,14.2,16.6,shade(pick(C.SAND),.1)); mesh(T); } C.watertower(TWX,TWZ,TWH,{r:3.1,th:5.0,part:'frame'}); siteboard(9.4,16.6,0);
},

// 3: walls rendered but without piers' trim, aisle shells on, half the nave still ribs, silos up with the last dome missing, no head house or spouts yet
build3(H){
  const K=kit(H), {C,FZ,FX}=K, {m,block,siteboard,scaffold,shutter,hazard,mesh,bb,shade,pick,trim}=H, L=[];
  block(BX0,BX1,BZ0,BZ1,0,.3,m.slab); K.core(); K.walls(); K.shell(PF); K.shell(PB); K.shell(PN,{x1:-7.6}); K.ribs(L,PN,{on:i=>i>2}); bb(L,-8,BX1-.2,nave(NC)-.3,nave(NC),NC-.15,NC+.15,shade(C.BETON[1],.08)); mesh(L);
  { const B=[]; [...K.HZ,...C.holes(K.WZ,2.0,1.9)].forEach(q=>FZ.bb(B,q[0],q[1],Math.max(.05,q[2]),q[3],0,.05,[8,8,8])); [...K.HX,...C.holes(K.WX,1.9,1.9)].forEach(q=>FX.bb(B,q[0],q[1],Math.max(.05,q[2]),q[3],0,.05,[8,8,8])); mesh(B,m.black); } shutter(FZ,MDR[0],MDR[1],4.4,6.3,C.STEELB[0]); hazard(FZ,-3,-2.4,0,6.4,0,.55,1); hazard(FZ,2.8,3.4,0,6.4,0,.55,1); C.windows(FZ,[K.WZ[0]],2.0,1.9,{style:'plain',warm:.1,roll:0}); trim(FZ,BX0,BX1,EA-.5,.52); scaffold(FX,NZ0-.2,NZ1+.2,EN-1);
  K.bin(BIX,BIZ[0],{name:NAMES[0],a:ANG[0]}); K.bin(BIX,BIZ[1],{name:NAMES[1],a:ANG[1]}); K.bin(BIX,BIZ[2],{roof:0,fan:0});
  { const T=[]; K.tower(T,LH); K.cases(T,LH*.7); [11,21].forEach(y=>bb(T,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130])); for(let k=0;k<4;k++) bb(T,13,17.4,k*.24,.21+k*.24,14.2,16.6,shade(pick(C.WHITEB),.1)); mesh(T); } C.watertower(TWX,TWZ,TWH,{r:3.1,th:5.0,cols:C.WHITEB,band:0}); C.greenhouse(...GH,{ax:'x',part:'frame'}); siteboard(9.4,16.6,0);
},

// hit hard: the leg has folded over into the yard, the front silo is torn open, the shells have caved in between their ribs, the water tower lost its tank
destroyed1(H){
  const K=kit(H), {C}=K, {m,block,rubble,scorch,lattice,trim,mesh,bb,bg,shade,pick}=H, SO=C.soot(C.SAND), SW=C.soot(C.WHITEB), HEAP={cols:[...SO,...C.soot(C.BETON),[60,54,48]]}, L=[];
  scorch(BX0,19,-19,19); block(BX0,BX1,BZ0,BZ1,0,.6,m.deck);
  const hz=[...K.HZ,...C.holes(K.WZ,2.0,1.9)], hx=[...K.HX,...C.holes(K.WX,1.9,1.9)]; C.brokenwall(K.FZ,BX0,BX1,s=>s<-3?7.2-Math.abs(s+14)*.16:4.4-(s+3)*.3,{kind:'sand',holes:hz}); C.brokenwall(K.FX,BZ0,BZ1,s=>s>NZ0&&s<NZ1?11.2-Math.abs(s-NC)*.7:5.6,{kind:'sand',holes:hx}); C.brokenwall(C.flip(H.face('x',BX0)),BZ0,BZ1,s=>s>NZ0&&s<NZ1?12.6:7.6,{kind:'sand'}); C.brokenwall(C.flip(H.face('z',BZ0)),BX0,BX1,s=>7.2-Math.max(0,s)*.4,{kind:'sand'});
  PX.forEach((s,i)=>K.FZ.bb(L,s-.42,s+.42,0,[7.5,7.2,5.6,2.4][i],0,.5,shade(SW[i],.1))); C.cframe({x0:BX0+.5,x1:BX1-.5,z0:NZ0,z1:NZ1},[EN-1],{y0:.4,nx:6,nz:1,slabs:0,props:0,upto:.92}); const BR1=C.soot(C.BETON); K.ribs(L,PN,{q:BR1,dy:-1,on:i=>i<3||i===5}); K.ribs(L,PF,{q:BR1,on:i=>i<4}); K.ribs(L,PB,{q:BR1,on:i=>i<5});
  K.shell(PN,{cols:SW,dy:-1,tilt:.12,core:0,edge:0,on:(u,k)=>u<.42&&Math.sin(u*21+k*1.7)>-.35}); K.shell(PF,{cols:SW,tilt:.12,core:0,edge:0,on:(u,k)=>u<.55&&Math.sin(u*17+k*2.1)>.05}); C.solar(-15.6,NC,EN+.6,{n:2,ax:'x',k:1.35,burnt:1}); trim(K.FZ,BX0+.2,-13,6.0,.52); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.6,260,{ember:.1,...HEAP});
  // silos: back one standing but burnt, middle one open at the top, front one torn down low
  const o={cols:SO,band:0,roof:0,fan:0,ladder:0}; K.bin(BIX,BIZ[0],{...o,ladder:1,cut:i=>BH-(i%5)*.6-Math.max(0,Math.sin(i*.7))*2.2}); K.bin(BIX,BIZ[1],{...o,cut:i=>9.5+Math.sin(i*1.3)*2.4+(i>14?-4:0)}); K.bin(BIX,BIZ[2],{...o,cut:i=>2.6+Math.abs(Math.sin(i*.9))*3.6}); rubble(BIX-BR+.4,BIX+BR-.4,BIZ[2]-BR+.4,BIZ[2]+BR-.4,2.4,60,{ember:.12,...HEAP});
  // the leg: stub still standing, the rest folded over into the yard with the head house on the ground
  const GQ=[124,130,130]; lattice(L,[LX,0,LZ],[LX,12.5,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]);
  const a=[LX-.6,12.5,LZ+.6], b=[-5.4,1.6,17.6], d=[b[0]-a[0],b[1]-a[1],b[2]-a[2]], n=Math.hypot(...d), u=d.map(v=>v/n), p=[-u[2],0,u[0]].map(v=>v/Math.hypot(u[0],u[2])), q=[u[1]*p[2]-u[2]*p[1],u[2]*p[0]-u[0]*p[2],u[0]*p[1]-u[1]*p[0]];
  lattice(L,a,b,p,q,LW,GQ,.14); for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,-8.2+i,-7.23+i,j*1.2,j*1.2+1.17,16.4,19.0,shade(pick(SW),.15)); bb(L,-8.4,-4.0,2.4,2.62,16.2,19.2,SW[1]);
  KZ.forEach(z=>bb(L,LX-.34,LX+.34,1.8,9.8+(z-KZ[0])*3,z-.27,z+.27,[134,130,124])); L.push([bg([LX,9.8,KZ[1]],[LX+1.5,.6,KZ[1]+7.5],.3,.3,4),[134,130,124]]); L.push([bg([BIX,1,BIZ[1]+5],[LX+2,3.2,LZ-2],.19,.19,6),[104,100,96]],[bg([BIX-1,.3,BIZ[2]+2],[8,2.6,-2],.19,.19,6),[104,100,96]]); mesh(L);
  // water tower: legs snapped, the tank on the ground beside them
  C.watertower(TWX,TWZ,TWH,{r:3.1,th:5.0,part:'broken',cols:C.WHITEB}); { const B=[],cx=-5.4,cz=-13.8; for(let i=0;i<16;i++) for(let j=0;j<3;j++){ if((i*7+j*3)%11===0) continue; const t=i/16*2*PI; B.push([H.at(H.GEO(1.62,1.18,.3).rotateX(PI/2),0,0,0),0]); B.pop(); const g=H.GEO(1.18,1.2,.28); g.translate(0,0,3.0); g.rotateY(t); g.translate(0,.62+j*1.24,0); g.rotateZ(.32); g.translate(cx,.75,cz); B.push([g,shade(pick(SW),.16)]); } mesh(B); } rubble(-9.4,TWX+1,-18.5,-10.2,1.5,70,HEAP);
  C.greenhouse(...GH,{ax:'x',part:'broken'});
},

// low heap: ring stubs of the silos, the leg lattice flat in the yard, the barn down to its slab
destroyed2(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,lattice,mesh,bb,shade,pick,add,cy,at,GEO,J}=H, SO=C.soot(C.SAND), SW=C.soot(C.WHITEB), HEAP={cols:[...SO,...SW,[60,54,48]]}, L=[];
  scorch(BX0,19,-19,19); block(BX0,BX1,BZ0,BZ1,0,.5,m.deck); const o={kind:'sand'}; C.brokenwall(C.flip(face('z',BZ0)),BX0,BX1,s=>2.4-Math.max(0,s+4)*.08,o); C.brokenwall(C.flip(face('x',BX0)),BZ0,BZ1,s=>2.6,o); C.brokenwall(face('z',BZ1),BX0,BX1,s=>s<-12?1.8:.8,o); C.brokenwall(face('x',BX1),BZ0,BZ1,s=>s>NZ0&&s<NZ1?3.0:1.1,o); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.2,320,HEAP);
  // white shell panels on the heap
  for(let i=0;i<34;i++) L.push([at(GEO(1.8+H.R()*.6,.22,1.0+H.R()*.6),BX0+2+H.R()*19,.9+H.R()*1.2,BZ0+2+H.R()*14,J(.7),J(3),J(.7)),shade(pick(SW),.2)]);
  BIZ.forEach((z,k)=>K.bin(BIX,z,{cols:SO,band:0,roof:0,fan:0,ladder:0,cut:i=>[3.4,2.2,1.4][k]+Math.abs(Math.sin(i*(1.1+k*.4)))*2.4})); rubble(BIX-BR-1,BIX+BR,-18,9.4,1.6,110,HEAP);
  lattice(L,[LX-1,1.3,LZ+1.5],[-5,1.3,17.6],[0,1,0],[.62,0,.78],LW,[116,118,116],.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[110,106,100]); bb(L,-8.2,-4.2,0,1.8,16.4,18.9,SW[0]); add(cy(3.2,3.3,.5,20),m.deck,TWX,.25,TWZ); for(let i=0;i<6;i++){ const a=(i+.5)/6*2*PI,x=TWX+Math.cos(a)*2.7,z=TWZ+Math.sin(a)*2.7,h=1.2+(i*5%3)*.9; bb(L,x-.28,x+.28,.3,h,z-.28,z+.28,shade(pick(C.soot(C.BETON)),.15)); } mesh(L); rubble(TWX-3,TWX+3,TWZ-3,TWZ+3,1.8,50,HEAP);
},
}); }
