// Iranian anti-tank emplacement (ir-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round ring, the drum with the long gun on its turning turret,
// the crew bunker in the back corner with the sensor mast, the portal on the shaded side, lockers, lamps and ladder.
// Iranian: the ring is a leaning citadel wall in ochre earth with stepped merlons, a thin band of tile and small round towers, the bunker a mud-brick keep
// whose mast stands on a wind tower, the portal a small tiled arch; the gun sits in a round cast turret painted sand and brown.
// MOVING PARTS ARE THE SAME AS `atGun`: `turret` (userData.part 'TG') at (0,TY,0) turns about Y, `barrel` ('BG') at TRUN elevates about Z and
// recoils along X, the empty `muzzle` is at (MUZ+.05,0,0). Never change TY, TRUN, MUZ or gun() here without the US file. Merlons stay under the barrel's sweep.
{
// ---------- shared by every state (metres) ----------
const RO=12.45, RT=11.5, RI=9.5, YR=3.0, FL=.6;             // ring: outer foot radius, head radius, inner face, walk height, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.0};         // crew and magazine keep built into the back of the ring
const WT=[-9.5,-9.5,12.4,3.0], MH=18.4;                     // wind tower on the keep: x, z, height, width; top of the sensor mast
const PZ=11.55, PW=4.7, PH=4.35;                            // entrance portal through the ring (+Z side): wall plane, width, height
const TWS=[-.42,.4,2.35,3.15,5.15].map((a,i)=>[a,1.35]), TWH=3.35;   // small round towers on the ring: angle, radius; height
const SANDP=[[206,184,136],[196,174,126],[214,194,148]], BRNP=[[124,86,56],[112,77,50]];   // sand and brown paint
const SEED=391, PI2=Math.PI*2, nzz=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };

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
const inBunker=(p,pad=0)=>p[0]>BK.x0-pad&&p[0]<BK.x1+pad&&p[2]>BK.z0-pad&&p[2]<BK.z1+pad;
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW/2+pad&&p[2]>6;
const inTower=a=>TWS.some(([t])=>Math.abs(Math.atan2(Math.sin(a-t),Math.cos(a-t)))<.12);
// ---------- parts ----------
// the ring: leaning earth wall outside, straight one inside, walk between them, merlons on the edge. part 'done' | 'raw'; upto = share of the height; miss(a) leaves pieces out
function ring(H,{upto=1,raw=0,burnt=0,ml=1,band=1,tile=1,miss=()=>0,towers=1,ragged=0}={}){ const {shade,pick,m,mesh,PI,at,GEO,cy}=H, C=IR(H), cols=burnt?C.soot(C.MUD):raw?C.RAW:C.MUD, y1=YR*upto, on=r=>(u,v)=>{ const a=u/r,p=[Math.cos(a)*11,0,Math.sin(a)*11]; return !inBunker([p[0]*.95,0,p[2]*.95],-.2)&&!inPortal(p,-.1)&&!miss(a)&&(!ragged||v<y1-ragged*nzz(Math.floor(a*9),3)); };
  C.shell(C.conemap(0,0,RO,RT,0,YR),0,PI2*RO,0,y1,{len:raw?1.3:1.9,h:raw?.55:1.0,cols,v:raw?.17:.07,gap:raw?.05:0,closed:1,on:on(RO),...(burnt?{k0:-.7,back:0}:{})}); C.shell(C.cylmap(0,0,RI),0,PI2*RI,FL,y1,{len:raw?1.3:1.9,h:raw?.55:1.2,cols,v:raw?.17:.07,gap:raw?.05:0,closed:1,k0:burnt?.6:.1,k1:-.08,back:0,on:on(RI)});
  const L=[],B=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*PI2,c=Math.cos(t),s=Math.sin(t),rm=(RI+RT)/2; if(inBunker([c*rm,0,s*rm],.1)||inPortal([c*rm,0,s*rm],-.2)||miss(t)) continue; const h=y1-ragged*.7-.02; B.push([at(GEO(RT-RI-.1,h,2*rm*Math.tan(PI/40)+.04),c*rm,h/2,s*rm,0,-t,0),burnt?[62,52,44]:raw?C.RAW[1]:C.MUD[3]]); if(!burnt) L.push([at(GEO(RT-RI+.12,.14,2*RT*Math.tan(PI/40)-.03),c*rm,y1+.04,s*rm,0,-t,0),shade(pick(raw?C.CONCS:C.STRAW),.08)]); } mesh(B); if(L.length) mesh(L);
  const arcs=(fn)=>{ const N=96; let a0=null; for(let i=0;i<=N;i++){ const a=-PI/2+i/N*PI2,p=[Math.cos(a)*11,0,Math.sin(a)*11],ok=i<N&&!inBunker([p[0]*.95,0,p[2]*.95],.3)&&!inPortal(p,.1)&&!miss(a)&&!inTower(a); if(ok&&a0===null) a0=a; if(!ok&&a0!==null){ if(a-a0>.12) fn(a0,a); a0=null; } } };
  if(ml&&upto===1) arcs((a,b)=>C.merlonring(0,0,RT+.06,YR+.1,{a0:a,a1:b,w:1.45,h:1.0,d:.45,cols}));
  if(tile&&!raw) arcs((a,b)=>{ const r=RO-.317*1.4+.13,y=1.75; C.tiles(C.conemap(0,0,r,r-.222,y-.35,y+.35),[a*r,b*r,y-.35,y+.35],{pat:'chain',size:.7,ny:1,burnt}); });
  if(band) arcs((a,b)=>{ const n=Math.max(1,Math.round((b-a)*RT/1.4)),T=[],E=[]; for(let i=0;i<n;i++){ const t=a+(b-a)*(i+.5)/n,w=(b-a)*RT/n; T.push(at(GEO(.12,.34,w-.08),Math.cos(t)*(RT+.18),YR-.32,Math.sin(t)*(RT+.18),0,-t,0)); [-.25,.25].forEach(o=>E.push([at(GEO(.14,.14,w+.02),Math.cos(t)*(RT+.2),YR-.32+o,Math.sin(t)*(RT+.2),0,-t,0),C.CREAM[0]])); } H.add(H.merge(T),m.team); mesh(E); });
  if(towers) TWS.forEach(([a,r],i)=>{ if(miss(a)) return; C.roundtower(Math.cos(a)*(RO-1.25),Math.sin(a)*(RO-1.25),r,(raw?TWH*upto*.95:TWH),{taper:.88,k:.85,slits:burnt||raw?0:[[a-.02,2.0]],p:.2,full:TWH,merlons:ml&&!raw?1:0,...(burnt?{part:'broken'}:raw?{part:'frame',kind:'buff',cols:C.RAW}:{})}); }); }
function pit(H,{burnt=0}={}){ const {PI,m}=H, C=IR(H); H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,PI2); loft(H,P,()=>[0,1,0],24,3,{cols:burnt?C.soot(C.STRAW):C.TRAV,off:.05,var:.1,core:0}); }
// brick drum the turret turns on, with a tile band and the steel slewing ring
function drum(H,{upto=1,burnt=0,raw=0}={}){ const {m,cy,add}=H, C=IR(H), top=FL+(DY-FL)*upto; add(cy(DR-.1,DR-.1,top-FL,28),m.black,0,(top+FL)/2,0); C.shell(C.cylmap(0,0,DR-.06),0,PI2*DR,FL,top,{len:1.1,h:.5,cols:burnt?C.soot(C.BUFF):raw?C.RAW:C.BUFF,closed:1}); if(raw){ const L=[[H.at(cy(DR-.04,DR-.04,.1,28),0,top,0),C.CONCS[0]]]; H.mesh(L); return; } C.tiles(C.cylmap(0,0,DR+.12),[0,PI2*(DR+.12),top-.85,top-.15],{pat:'chain',size:.7,ny:1,burnt}); add(cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); add(cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); }
// the turret: round cast shell in lapped plates with brown patches, stowage bins, hatch, sight, searchlight; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {group,add,merge,m,shade,pick,PI,at,GEO,cy,bg}=H, SA=burnt?[[104,88,66],[90,76,58]]:SANDP, BR=burnt?[[70,54,42],[60,48,40]]:BRNP;
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  add(cy(3.0,3.1,.34,28),burnt?m.rub:m.dark,0,.16,0,T); if(!burnt) add(cy(3.2,3.2,.2,28),m.team,0,.32,0,T);
  const PR=[[1,.3],[1.03,.85],[.95,1.45],[.76,2.0],[.48,2.38],[.1,2.5]], S=(v)=>{ const k=Math.min(4.999,v*5),i=k|0,f=k-i; return [PR[i][0]+(PR[i+1][0]-PR[i][0])*f,PR[i][1]+(PR[i+1][1]-PR[i][1])*f]; }, P=(u,v)=>{ const a=u*PI2,[r,y]=S(v); return [Math.cos(a)*r*(Math.cos(a)>0?3.35:3.0),y,Math.sin(a)*r*2.75]; }, RN=(u,v)=>{ const a=u*PI2; return [Math.cos(a),.1+v*1.6,Math.sin(a)]; };
  loft(H,P,RN,18,5,{par:T,off:.1,k:.03,coreM:burnt?m.rub:m.dark,col:(i,j)=>shade(pick(nzz(Math.floor((i+j)/3)+7,Math.floor(j/2)*3+Math.floor(i/4))>.6?BR:SA),.1)});
  const L=[],s=()=>shade(pick(SA),.1),b=()=>shade(pick(BR),.1),k=()=>shade(burnt?[46,42,38]:[62,56,46],.1);
  // stowage bins round the back, tarp roll, spare track links on the cheeks
  L.push([at(GEO(1.25,1.0,3.8),-3.5,1.35,0),b()]); for(let i=0;i<4;i++) L.push([at(GEO(1.3,.12,.88),-3.5,1.9,-1.42+i*.95),s()],[at(GEO(.1,.8,.84),-4.16,1.35,-1.42+i*.95),i%2?s():b()]); L.push([at(cy(.3,.3,3.4,9),-3.6,2.2,0,PI/2),shade(burnt?[90,78,60]:[150,132,88],.08)]); for(const e of [-1,1]) for(let i=0;i<4;i++) L.push([at(GEO(.5,.55,.16),1.7-i*.56,1.1,e*(2.35+i*.13),0,-e*.22,0),k()]);
  // cupola with a heavy machine gun, loader's hatch, sight, searchlight beside the gun, smoke tubes, whip aerials
  L.push([at(cy(.72,.8,.5,14),-.7,2.6,-1.0),b()],[at(cy(.55,.55,.16,12),-.7,2.92,-1.0),k()],[at(cy(.55,.6,.25,12),-.7,2.5,1.05),s()],[at(GEO(.8,.62,.7),1.0,2.45,.95),s()],[at(GEO(.06,.4,.46),1.42,2.5,.95),burnt?[40,44,46]:[60,110,122]]); if(!burnt) L.push([at(GEO(.9,.3,.3),-.1,3.25,-1.0),k()],[at(cy(.07,.07,1.9,7),1.2,3.3,-1.0,0,0,-PI/2),k()],[at(GEO(.4,.35,.3),-.1,3.2,-1.35),b()]);
  L.push([at(cy(.42,.42,.4,12),3.0,2.2,-1.15,0,0,PI/2),s()]); if(!burnt) L.push([at(cy(.34,.34,.06,12),3.22,2.2,-1.15,0,0,PI/2),[222,216,190]]); for(const e of [-1,1]){ for(let i=0;i<4;i++) L.push([at(cy(.11,.11,.55,7),.2-i*.32,1.95,e*2.2,e*.75,0,-.3),k()]); L.push([bg([-2.2,2.0,e*1.4],[-2.4,4.7,e*1.5],.035,.018,4),k()]); }
  add(merge(L),m.any,0,0,0,T); if(!burnt){ const B=[]; for(const e of [-1,1]) for(let i=0;i<3;i++) B.push(at(GEO(.8,.26,.1),-3.55+i*.0,1.0+i*.0,e*1.95)); for(let i=0;i<4;i++) B.push(at(GEO(.06,.26,.8),-4.24,1.0,-1.42+i*.95)); add(merge(B),m.team,0,0,0,T); }
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI,BURNT}=H, OL=burnt?[[104,88,66],[88,74,56]]:SANDP, OD=burnt?[[70,54,42],[60,48,40]]:BRNP, L=[], X=(r0,r1,x0,x1,q,s=16)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,0,0,0,0,-PI/2),q]); };
  // mantlet and gun shield
  L.push([at(GEO(1.3,1.55,2.1),.05,0,0),shade(pick(OD),.08)],[at(GEO(.3,1.3,1.8),.75,0,0),shade(pick(OL),.1)]); for(const s of [-1,1]) for(const y of [-.45,.45]) L.push([at(GEO(.08,.12,.12),.92,y,s*.7),[50,52,48]]);
  L.push([at(GEO(.35,.3,.3),.85,.55,-.62),[40,44,46]]);
  // tube with thermal sleeve sections, bore evacuator, muzzle brake
  X(.5,.48,.9,1.5,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.4,.39,1.5+k*.62+.03,1.5+(k+1)*.62-.03,shade(pick(OL),.12)); X(.35,.35,1.5,4.0,[40,42,38]);
  X(.4,.56,4.0,4.3,shade(pick(OD),.05)); X(.56,.56,4.3,5.4,shade(pick(OL),.08)); X(.56,.4,5.4,5.7,shade(pick(OD),.05)); for(let k=0;k<4;k++) X(.37,.36,5.7+k*.7+.03,5.7+(k+1)*.7-.03,shade(pick(OL),.12)); X(.33,.33,5.7,8.6,[40,42,38]);
  if(len>8.7){ L.push([at(GEO(.95,.74,.8),9.08,0,0),shade(pick(OD),.06)]); for(const s of [-1,1]) for(const x of [8.85,9.3]) L.push([at(GEO(.24,.44,.1),x,0,s*.43),[34,36,34]]); L.push([at(GEO(.14,.14,.12),8.4,.38,0),[50,52,48]]); }
  if(!burnt) L.push([at(cy(.575,.575,.2,16),4.85,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// crew and magazine keep: leaning earth walls with merlons, turquoise door into the pit, a low dome and the wind tower on its roof
const KB=.05, KT=BK.h*KB, keep={x0:BK.x0,x1:BK.x1,z0:BK.z0,z1:BK.z1}, ktop={x0:BK.x0+KT,x1:BK.x1-KT,z0:BK.z0+KT,z1:BK.z1-KT}, KD=-7.6;
function bunker(H,{done=1}={}){ const {face}=H, C=IR(H); C.batter(keep,0,BK.h,{b:KB}); C.archwins(face('x',BK.x1+.06),[[KD,FL]],1.9,3.1,{fill:'dark',sill:0,rw:.28}); C.doors(face('x',BK.x1+.12),KD,1.7,2.1,{y0:FL}); C.archwins(face('z',BK.z1-.02),[[-8.2,3.7]],1.0,1.7,{fill:'dark',rw:.2}); C.flatroof({...ktop,y:BK.h,p:.3,over:.16,bh:.36,t:1.8,cols:C.MUD,...(done?{merlons:{w:1.3,h:1.0,d:.42},frieze:.6}:{band:0})}); if(done){ C.skydome(-6.4,-9.4,BK.h+.1,1.45,{h:1.7}); C.evapcoolers(-9.6,-6.3,BK.h+.1,{n:1,k:1.05,duct:0}); } }
// wind tower with the sensor mast: thermal sight head, red lamp and the tallest team sleeve
function mast(H,{part='done',pole=1}={}){ const {mesh,add,m,at,GEO,cy,bg,PI}=H, C=IR(H), [x,z,h,w]=WT, L=[]; if(part==='done') C.badgir(x,z,h,{w,y0:BK.h-.2,head:.7,slots:3}); else C.badgir(x,z,h,{w,y0:BK.h-.2,part:'frame',head:.7,kind:'buff',tile:0}); if(!pole) return;
  L.push([bg([x,h,z],[x,MH-1.2,z],.17,.12,7),[206,202,186]],[at(GEO(1.0,.14,1.0),x,MH-1.2,z),[90,84,70]],[at(GEO(.95,.8,1.2),x+.2,MH-.7,z),SANDP[0]],[at(GEO(.06,.45,.65),x+.7,MH-.68,z),[54,92,104]],[at(cy(.08,.08,.8,6),x-.3,MH-.1,z-.3),[200,196,180]]); [1.6,2.7].forEach(k=>L.push([bg([x-.8,h+k,z],[x+.8,h+k,z],.05,.05,4),[74,68,56]],[bg([x,h+k,z-.8],[x,h+k,z+.8],.05,.05,4),[74,68,56]])); mesh(L); add(cy(.42,.42,.8,10),m.team,x,h+.75,z); add(new H.THREE.SphereGeometry(.2,8,6),m.lamp,x-.3,MH+.35,z-.3); }
// entrance portal through the ring on the shaded side; it stays below the barrel
function portal(H,o={}){ const C=IR(H); C.iwan(H.face('z',PZ),0,PW,PH,{y0:0,d:.8,bk:2.6,yb:YR,b:.5,aw:2.5,ah:3.05,door:1,fill:'dark',kind:'mud',team:0,...o}); }
// inside the pit: ammunition lockers, shells; lamps on the ring, ladder over the wall on the sunny side
function kit(H){ const {mesh,shade,at,GEO,cy,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade(SANDP[1],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),BRNP[0]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  for(let i=0;i<4;i++){ const x=-2.4+(i&1)*.62,z=-7.9+(i>>1)*.62; L.push([at(cy(.24,.24,1.1,8),x,FL+.55,z),[190,152,74]],[at(cy(.05,.24,.8,8),x,FL+1.5,z),[96,82,58]]); }
  for(const t of [PI*.78,-PI*.22]){ const r=(RI+RT)/2-.3,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YR,z],[x,YR+5.6,z],.1,.08,6),[206,202,186]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YR+5.5,z-Math.sin(t)*.3,0,-t,0),[70,64,54]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.78,YR+5.4,z-Math.sin(t)*.78).rotation.y=-t; }
  { const t=-.05,c=Math.cos(t),sn=Math.sin(t),q=(r,y,o)=>[c*r-sn*o,y,sn*r+c*o]; for(const o of [-.32,.32]) L.push([bg(q(RO+.25,0,o),q(RT+.1,YR+1.3,o),.07,.07,5),[92,58,34]]); for(let k=1;k<9;k++){ const f=k/9; L.push([bg(q(RO+.25+(RT+.1-RO-.25)*f,(YR+1.3)*f,-.32),q(RO+.25+(RT+.1-RO-.25)*f,(YR+1.3)*f,.32),.05,.05,4),[92,58,34]]); } }
  mesh(L); }

registerBuilding({ id:'ir-atGun', name:'Iranian anti-tank emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ const {bb,mesh}=H,L=[]; ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: pit slab, first courses of the round wall, the foot of the drum, bricks and tiles stacked in the pit
build1(H){ const {mesh,bb,shade,pick,siteboard,m,face}=H, C=IR(H), L=[]; H.add(H.cy(RO,RO,.3,48),m.slab,0,.15,0); pit(H); ring(H,{upto:.42,raw:1,band:0,miss:a=>Math.abs(Math.atan2(Math.sin(a-1.05),Math.cos(a-1.05)))<.16}); drum(H,{upto:.35,raw:1}); C.batter(keep,0,1.7,{b:KB,kind:'buff',cols:C.RAW}); C.paving(L,{x0:BK.x0+.2,x1:BK.x1-.2,z0:BK.z0+.2,z1:BK.z1-.2},1.6,1.74,{t:1.6,cols:C.CONCS}); { const F=face('z',PZ+.7); [-1,1].forEach(e=>C.box({x0:Math.min(e*1.25,e*PW/2),x1:Math.max(e*1.25,e*PW/2),z0:PZ-1.9,z1:PZ+.7},0,1.86,'buff',{cols:C.RAW,hz:0})); [-1,1].forEach(e=>bb(L,Math.min(e*1.25,e*PW/2),Math.max(e*1.25,e*PW/2),1.86,1.96,PZ-1.9,PZ+.7,C.RAW[2])); [-1,1].forEach(e=>C.wall(F,Math.min(e*1.25,e*PW/2),Math.max(e*1.25,e*PW/2),0,1.9,'buff',{cols:C.RAW})); }
  for(let s=-1;s<2;s+=2) for(let k=0;k<4;k++) for(let i=0;i<4;i++) bb(L,s*6-1.4+i*.7,s*6-.76+i*.7,FL+.05+k*.36,FL+.37+k*.36,3.2,4.2,shade(pick(C.RAW),.14)); for(let k=0;k<4;k++) bb(L,-1.2,.2,FL+.05+k*.22,FL+.24+k*.22,5.6,6.9,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(5.6,7.4,FL); },
// 2: the round wall nearly up in raw brick, the drum in brick under a yellow centring ring, the keep with beams, the portal's bare frame
build2(H){ const {mesh,bb,bg,shade,pick,siteboard,scaffold,face,at,GEO,YEL}=H, C=IR(H), L=[]; pit(H); ring(H,{upto:.85,raw:1,band:0,miss:a=>Math.abs(Math.atan2(Math.sin(a-1.0),Math.cos(a-1.0)))<.13}); drum(H,{upto:.94,raw:1}); for(let i=0;i<16;i++){ const t=i/16*PI2; L.push([bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+1.9,Math.sin(t)*(DR-.4)],.05,.05,4),C.REBAR],[at(GEO(.12,.8,1.2),Math.cos(t)*(DR+.12),DY+.3,Math.sin(t)*(DR+.12),0,-t,0),shade(YEL,.12)]); }
  C.batter(keep,0,BK.h-.5,{b:KB,kind:'buff',cols:C.RAW}); for(let i=0;i<7;i++) bb(L,BK.x0+.1,BK.x1-.1,BK.h-.52,BK.h-.2,BK.z0+.6+i*.98,BK.z0+.85+i*.98,shade(pick(C.WOOD),.2)); for(let i=0;i<4;i++) bb(L,BK.x0+.5,BK.x1-2.6,BK.h-.2,BK.h-.08,BK.z0+.6+i*1.2,BK.z0+1.75+i*1.2,shade(pick(C.WOOD),.2)); C.badgir(WT[0],WT[1],9.4,{w:WT[3],y0:BK.h-.5,part:'frame',kind:'buff',tile:0,head:.1}); scaffold(face('x',BK.x1),BK.z0+.3,BK.z1-.6,4.6,.3); portal(H,{part:'frame'}); for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,5.4+i*.7,6.04+i*.7,FL+.05+k*.36,FL+.37+k*.36,-4,-3,shade(pick(C.RAW),.14)); mesh(L); siteboard(6.0,7.2,FL); },
// 3: earth render and tile band on, merlons only half way round, the turret set down without its gun, the barrel on timbers, the wind tower a frame
build3(H){ const {mesh,at,GEO,siteboard,scaffold,face,group,shade,pick}=H, C=IR(H); ring(H,{band:0,ml:0}); C.merlonring(0,0,RT+.06,YR+.1,{a0:PI2*.02,a1:PI2*.2,w:1.45,h:1.0,d:.45,cols:C.MUD}); pit(H); drum(H); bunker(H,{done:0}); portal(H,{tiled:.5}); mast(H,{part:'frame',pole:0}); scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,4.4,.3); turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.5,5.0); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-.4,3.2,6.8]) L.push([at(GEO(.4,.5,1.4),-2.2+x*Math.cos(.3),FL+.22,5.0-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L); siteboard(6.0,7.4,FL); },
// 1 destroyed: the round wall breached in three places, the turret blown off its ring and tipped, the barrel snapped, the keep burnt out, the wind tower down
destroyed1(H){ const {mesh,at,GEO,PI,scorch,rubble,face,m,group,R,J,shade,pick,bg}=H, C=IR(H), HP={cols:C.HEAP}, near=(a,t,w)=>Math.abs(Math.atan2(Math.sin(a-t),Math.cos(a-t)))<w; scorch(-RO,RO,-RO,RO); ring(H,{burnt:1,band:0,ml:0,ragged:1.3,miss:a=>near(a,.05,.2)||near(a,2.75,.16)||near(a,5.6,.17)}); C.merlonring(0,0,RT+.06,YR-.35,{a0:.55,a1:1.2,w:1.45,h:1.0,d:.45,cols:C.MUD,burnt:1,gone:.3}); pit(H,{burnt:1}); drum(H,{burnt:1}); portal(H,{part:'broken'});
  const {x0,x1,z0,z1}=BK,o={kind:'mud',rough:.7,t:.5}; H.bx(x0+.6,x1-.6,0,3.6,z0+.6,z1-.6,m.dark); C.brokenwall(face('x',x1-.1),z0,z1,s=>5.4-Math.abs(s+8)*.6,{...o,holes:[[KD-1,KD+1,0,3.4]]}); C.brokenwall(face('z',z1-.1),x0,x1,s=>5.8-Math.abs(s+9)*.7,o); C.brokenwall(C.flip(face('x',x0+.1)),z0,z1,s=>5.4,o); C.brokenwall(C.flip(face('z',z0+.1)),x0,x1,s=>5.2,o); C.badgir(WT[0],WT[1],WT[2],{w:WT[3],y0:BK.h-2.4,part:'broken'}); C.lay(()=>C.badgir(0,0,5.6,{w:2.7,head:.86,slots:3,poles:0}),[-6.2,4.6,-3.4],[1.05,.2,-.35]).traverse(q=>{ const a=q.geometry&&q.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=.55; a.needsUpdate=true; } });
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.4,TY-.3,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.0,FL+.3,-5.6); g2.rotation.set(.2,.9,.05); H.add(at(H.cy(.3,.34,3.4,12),1.6,0,0,0,0,-PI/2),m.rub,0,0,0,g2); rubble(-8.5,8.5,-8.5,8.5,1.2,100,{ember:.08,...HP}); rubble(x0+.4,x1,z0+.4,z1,2.4,50,{ember:.1,...HP});
  { const L=[]; for(const [t0,w] of [[.05,.35],[5.6,.3],[2.75,.3]]) for(let i=0;i<26;i++){ const t=t0+J(w*2),r=9.4+R()*2.4; L.push([at(GEO(.5+R()*.9,.25+R()*.4,.5+R()*.8),Math.cos(t)*r,.25+R()*.7,Math.sin(t)*r,J(.6),R()*3,J(.6)),shade(pick(C.HEAP),.25)]); } mesh(L); } C.sherds(-3,3,8.6,12,18,{h:1.1,k:.8}); { const a=.8; H.add(at(GEO(.12,.34,2.2),Math.cos(a)*(RT+.35),1.5+.7,Math.sin(a)*(RT+.35),0,-a,0),m.team); } },
// 2 destroyed: a low slumped ring, a heap in the pit, the barrel lying across it, two stumps of towers and shards of tile
destroyed2(H){ const {scorch,rubble,m,group,cy}=H, C=IR(H), HP={cols:C.HEAP}, near=(a,t,w)=>Math.abs(Math.atan2(Math.sin(a-t),Math.cos(a-t)))<w; scorch(-RO,RO,-RO,RO); ring(H,{upto:.5,burnt:1,band:0,ml:0,tile:0,towers:0,ragged:1.0,miss:a=>near(a,.05,.25)||near(a,2.75,.2)||near(a,5.6,.2)||near(a,4.6,.12)}); TWS.forEach(([a,r],i)=>C.roundtower(Math.cos(a)*(RO-1.25),Math.sin(a)*(RO-1.25),r,1.4+(i%3)*.5,{part:'broken',k:.85})); pit(H,{burnt:1}); rubble(-10.2,10.2,-10.2,10.2,2.1,260,{ember:.05,...HP}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.6,100,HP); const g=group(-1.5,1.6,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6}); H.mesh([[H.at(cy(1.6,2.7,1.1,14),1.8,1.9,-2.2,.35,0,.25),[96,80,60]],[H.at(cy(2.75,2.9,.4,18),1.7,1.45,-2.1,.35,0,.25),[74,60,46]]]); C.sherds(-6,8,2,11,46,{h:1.5,k:.9}); }
});
}
