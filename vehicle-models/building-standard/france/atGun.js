// French anti-tank emplacement (fr-atGun), 2 × 2 tiles: the same plan as `atGun`. Kept: the round ring with its sloped face, the drum, the gun on its
// turning platform, the crew bunker with the mast in the back corner, the portal on the shaded side, lockers, lamps, rail and ladder.
// French: a Vauban battery kept in service. The ring is cut limestone with a rounded cordon and a brick lining, the crew bunker has a slate
// roof with a zinc-capped dormer, and the gun is a 105 mm type: high angular shield with swept wings, split trails, double-baffle muzzle brake, three-tone paint.
// MOVING PARTS ARE THE SAME AS `atGun`: `turret` (userData.part 'TG') at (0,TY,0) turns about Y, `barrel` ('BG') at TRUN elevates about Z and
// recoils along X, the empty `muzzle` is at (MUZ+.05,0,0). Never change TY, TRUN or MUZ here without the US file. Kept under 16000 triangles.
{
// ---------- shared by every state (metres) ----------
const RO=12.5, RT=10.6, RI=9.5, YR=3.4, YC=3.8, FL=.6;      // ring: outer foot radius, glacis top radius, inner face, glacis top, coping top, pit floor
const DR=3.4, DY=3.0, TY=3.4;                               // drum radius and top, turret pivot height (top of the slewing ring)
const TRUN=[3.15,1.32,0], MUZ=9.6;                          // trunnion in turret space, muzzle distance along the barrel
const BK={x0:-11.7,x1:-4.6,z0:-11.7,z1:-4.6,h:6.2};         // crew and magazine bunker built into the back of the ring
const MAST=[-9.6,-9.6], MH=16.5;                            // sensor mast on the bunker roof
const PZ0=9.0, PZ1=12.4, PW=2.1, PH=3.3;                    // entrance portal through the ring (+Z side)
const RC=[[204,192,164],[194,182,155],[212,201,175],[186,174,147],[199,187,160]], BRK=[[196,122,86],[184,111,76],[206,134,97],[174,102,70]], CRM=[226,215,189];
const GRN=[[106,126,84],[98,117,77],[114,134,91]], BRN=[[128,100,72],[119,92,66]], BLK=[62,68,58];                 // three-tone paint
const RF={x0:BK.x0+.25,x1:BK.x1-.2,z0:BK.z0+.25,z1:BK.z1-.2,y:BK.h-.9,h:2.1,run:1.45,over:.45,kind:'skirt',mat:'slate',fine:1.25,s:.8}, RTOP=RF.y+RF.h;   // slate skirt of the crew bunker, its flat deck
const RK=H=>H.frKit||(H.frKit=FR(H));
const SEED=391;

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
const inPortal=(p,pad=0)=>Math.abs(p[0])<PW+.5+pad&&p[2]>PZ0-.3-pad;

// lapped panels on the two back faces (-X and -Z) of a box, seen from the other camera angles
const backs=(H,x0,x1,z0,z1,y0,y1,o={})=>{ const fl=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q)}); H.skin(fl(H.face('x',x0)),z0+.05,z1-.05,y0+.05,y1-.05,o); H.skin(fl(H.face('z',z0)),x0+.05,x1-.05,y0+.05,y1-.05,o); };
// ---------- parts ----------
// light roof in few pieces on the same numbers as the kit's seamroof (RF): lapped slates or zinc sheets, hips, gutter, team strip, flat deck on a skirt
function lightroof(H,o,{cols,tw=1.9,rows=1,rib=0}={}){ const {bg,at,GEO,mesh,shade,add,merge,m,bx}=H, C=RK(H), q=o.over, X0=o.x0-q,X1=o.x1+q,Z0=o.z0-q,Z1=o.z1+q,Y=o.y+o.h, k=o.kind==='skirt'?o.run+q:(Z1-Z0)/2, F=[[X1,o.y,Z1],[X1,o.y,Z0],[X0,o.y,Z0],[X0,o.y,Z1]], T=[[X1-k,Y,Z1-k],[X1-k,Y,Z0+k],[X0+k,Y,Z0+k],[X0+k,Y,Z1-k]], L=[], B=[], mid=(a,b,t)=>a.map((v,i)=>v+(b[i]-v)*t);
  for(let i=0;i<4;i++){ const j=(i+1)%4, out=[[1,0],[0,-1],[-1,0],[0,1]][i], len=Math.hypot(F[j][0]-F[i][0],F[j][2]-F[i][2]), n=Math.max(1,Math.round(len/tw)), P=bil(F[i],F[j],T[j],T[i]); loft(H,P,()=>[out[0],1,out[1]],n,rows,{cols,off:.1,stagger:rib?0:.5,k:.018,var:.2});
    if(rib) for(let u=1;u<n;u++){ const a=P(u/n,0),b=P(u/n,1); L.push([bg([a[0],a[1]+.14,a[2]],[b[0],b[1]+.14,b[2]],.05,.05,4),shade(C.ZQ,.06)]); }
    const up=(p,d)=>[p[0],p[1]+d,p[2]]; L.push([bg(up(F[i],.12),up(T[i],.14),.15,.15,5),shade(C.ZQ,.05)],[bg(up(F[i],.03),up(F[j],.03),.16,.16,5),shade(C.ZQ,.05)]); if(Math.hypot(T[i][0]-T[j][0],T[i][2]-T[j][2])>.2) L.push([bg(up(T[i],.13),up(T[j],.13),.15,.15,5),shade(C.ZQ,.05)]);
    const e=Math.max(1,Math.round(len/1.3)), ax=out[0]?0:1; for(let u=0;u<e;u++){ const p=mid(F[i],F[j],(u+.5)/e); B.push(at(ax?GEO(len/e-.12,.26,.08):GEO(.08,.26,len/e-.12),p[0]-out[0]*.02,p[1]-.25,p[2]-out[1]*.02)); } }
  bx(X0+.12,X1-.12,o.y-.4,o.y-.02,Z0+.12,Z1-.12,m.dark); if(o.kind==='skirt') bx(X0+k-.1,X1-k+.1,Y-.25,Y+.02,Z0+k-.1,Z1-k+.1,m.deck); mesh(L); add(merge(B),m.team); }
// concrete ring: sloped precast glacis outside, coping blocks, vertical inner face; f limits the height (0..1) for broken states
function ring(H,{upto=1,miss=()=>0,burnt=0,band=1,coping=1,inner=1}={}){ const {shade,pick,m,bb,mesh,PI,BURNT,CONC}=H, cols=burnt?RK(H).burn(RC):RC;
  const yTop=YR*upto, rTop=RO+(RT-RO)*upto, [P,R]=rev(0,0,RO,0,rTop,yTop,0,2*PI);
  const skip=(u,v)=>{ const p=P(u,v); return inBunker(p,.2)||inPortal(p)||miss(u,v); };
  loft(H,P,R,40,Math.max(1,Math.round(3*upto)),{cols,off:.14,skip,var:.18,k:.028});
  if(inner){ const [Pi,Ri]=rev(0,0,RI,FL,RI,FL+(YC-FL)*upto,0,2*PI); loft(H,Pi,(u,v)=>{ const r=Ri(u,v); return [-r[0],0,-r[2]]; },44,2,{cols:burnt?RK(H).burn(BRK):BRK,off:.08,skip:(u,v)=>{ const p=Pi(u,v); return inBunker(p,.1)||inPortal(p)||miss(u,v); },var:.14}); }
  // darker precast kerb round the foot
  if(!burnt&&upto>=.3){ const K=[]; for(let i=0;i<48;i++){ const t=(i+.5)/48*2*PI, p=[Math.cos(t)*RO,0,Math.sin(t)*RO]; if(inBunker(p,.5)||inPortal(p,.3)) continue; K.push([H.at(H.GEO(.5,.42,2*(RO+.1)*Math.tan(PI/48)-.07),Math.cos(t)*(RO+.05),.21,Math.sin(t)*(RO+.05),0,-t,0),shade([128,126,120],.12)]); } mesh(K,m.any); }
  // solid body of the ring under the panels
  const L=[]; for(let i=0;i<40;i++){ const t=(i+.5)/40*2*PI, c=Math.cos(t), s=Math.sin(t), rm=(RI+rTop)/2; if(inBunker([c*rm,0,s*rm],.6)||inPortal([c*rm,0,s*rm],.3)||miss((i+.5)/40,.5)) continue; const g=H.at(H.GEO(rTop-RI+.2,yTop,2*rm*Math.tan(PI/40)+.06),c*rm,yTop/2,s*rm,0,-t,0); L.push([g,[70,70,68]]); } mesh(L,m.any);
  if(coping&&upto>=1){ const C=[]; for(let i=0;i<40;i++){ const t0=i/40*2*PI+.006,t1=(i+1)/40*2*PI-.006,tm=(t0+t1)/2,p=[Math.cos(tm)*10,0,Math.sin(tm)*10]; if(inBunker(p,.4)||inPortal(p,.2)||miss((i+.5)/40,1)) continue; const g=H.at(H.GEO(RT-RI+.3,.36,2*RT*Math.tan(PI/40)-.06),Math.cos(tm)*(RI+RT)/2,YC-.2,Math.sin(tm)*(RI+RT)/2,0,-tm,0); C.push([g,burnt?shade(pick(BURNT),.2):shade(CRM,.08)]); const c=H.GEO(.34,.34,2*(RT+.1)*Math.tan(PI/40)-.02); c.rotateZ(PI/4); c.rotateY(-tm); c.translate(Math.cos(tm)*(RT+.12),YR-.02,Math.sin(tm)*(RT+.12)); C.push([c,burnt?shade(pick(BURNT),.2):shade(CRM,.06)]); } mesh(C,m.any);
    if(band&&!burnt){ const T=[]; for(let i=0;i<40;i++){ const tm=(i+.5)/40*2*PI,r=RT+(RO-RT)*.18,p=[Math.cos(tm)*r,0,Math.sin(tm)*r]; if(inBunker(p,.4)||inPortal(p,.4)||i%2) continue; const g=H.at(H.GEO(.12,.32,2*r*Math.tan(PI/40)*1.6),Math.cos(tm)*(r+.15),YR-.62,Math.sin(tm)*(r+.15),0,-tm,Math.atan((RO-RT)/YR)); T.push(g); } H.add(H.merge(T),m.team); } }
}
// pit floor: small precast slabs round the drum
function pit(H,{burnt=0}={}){ const {PI,m,mesh,BURNT}=H; H.add(H.cy(RI+.05,RI+.05,FL,48),m.slab,0,FL/2,0); const [P]=rev(0,0,DR+.2,FL,RI-.05,FL,0,2*PI); loft(H,P,()=>[0,1,0],24,3,{cols:burnt?BURNT:[[186,178,160],[194,187,170],[177,169,151]],off:.05,var:.1,core:0}); }
// concrete drum the turret turns on, with the steel slewing ring
function drum(H,{upto=1,burnt=0,ringOn=1}={}){ const {PI,m,mesh,bb,BURNT}=H, top=FL+(DY-FL)*upto; const [P,R]=rev(0,0,DR,FL,DR-.15,top,0,2*PI); H.add(H.cy(DR-.15,DR,top-FL,32),m.black,0,(top+FL)/2,0); loft(H,P,R,18,Math.max(1,Math.round(2*upto)),{cols:burnt?BURNT:RC,off:.1,core:0});
  if(ringOn&&upto>=1){ H.add(H.cy(DR-.1,DR-.1,TY-DY,32),burnt?m.rub:m.dark,0,(DY+TY)/2,0); H.add(H.cy(DR,DR,.12,32),burnt?m.rub:m.steel,0,TY-.1,0); } }
// armour plate between four corners, thin, painted on both sides
function sheet(H,L,A,B,C,D,q,n=1){ const f=bil(A,B,C,D), N=nrm([A,B,C,D],[1,.2,0]); for(let i=0;i<n;i++){ const K=[f(i/n,0),f((i+1)/n,0),f((i+1)/n,1),f(i/n,1)]; const c=q(i); plate4(H.THREE,L,K,N,.07,c,.025); plate4(H.THREE,L,K,N.map(v=>-v),.07,c.map(v=>v*.8),.025); } }
// the turning platform with the 105 mm gun's carriage on it: steel deck, wheels, split trails, shield, sight; returns {T,B} groups
function turret(H,{par,burnt=0,barrel=1,tilt,len=MUZ}={}){ const {group,add,merge,m,shade,pick,PI,at,GEO,cy,bg}=H, C=RK(H);
  const T=group(0,TY,0,par||H.root); T.name='turret'; T.userData.part='TG';
  const L=[], dim=q=>burnt?q.map(v=>v*.42+14):q, g=()=>shade(dim(pick(GRN)),.1), b=()=>shade(dim(pick(BRN)),.1), k=()=>shade(dim(BLK),.1), PR=3.95, DK=dim([46,50,46]);
  // platform: disc, deck plates cut to the circle, rim with team segments
  add(cy(PR,PR-.1,.26,28),burnt?m.rub:m.dark,0,.13,0,T);
  for(let i=0;i<7;i++){ const x=-PR+.62+i*1.12, w=Math.sqrt(Math.max(.1,PR*PR-Math.pow(Math.abs(x)+.5,2)))-.05; for(const s of [-1,1]) L.push([at(GEO(1.05,.1,w-.05),x,.31,s*w/2),shade(dim([126,130,122]),.14)]); }
  { const B=[]; for(let i=0;i<24;i++){ const t=(i+.5)/24*2*PI, G=at(GEO(.1,.3,2*PR*Math.tan(PI/24)-.08),Math.cos(t)*PR,.14,Math.sin(t)*PR,0,-t,0); if(i%2&&!burnt) B.push(G); else L.push([G,k()]); } if(B.length) add(merge(B),m.team,0,0,0,T); }
  // carriage: axle beam, saddle, cheeks up to the trunnions
  L.push([at(GEO(1.3,.46,4.0),.35,1.0,0),k()],[at(GEO(3.8,.6,1.6),1.2,.7,0),g()]);
  for(const s of [-1,1]){ L.push([at(GEO(1.7,1.4,.24),TRUN[0]-.45,1.12,s*.82),g()],[at(GEO(2.2,.7,.22),1.2,1.0,s*.84),b()],[at(cy(.3,.3,.2,10),TRUN[0],TRUN[1],s*.98,PI/2),k()]);
    // wheel: fat tyre, dished rim, hub, flat mudguard
    L.push([at(cy(1.02,1.02,.6,16),.35,1.36,s*2.3,PI/2),dim([38,38,37])],[at(cy(.6,.6,.68,12),.35,1.36,s*2.3,PI/2),g()],[at(cy(.26,.26,.78,8),.35,1.36,s*2.32,PI/2),k()]);
    // trail leg in box sections with a spade
    for(let i=0;i<3;i++){ const u=[-.2-i*1.75,.86-i*.06,s*(.95+i*.5)], v=[-1.9-i*1.75,.86-(i+1)*.06,s*(.95+(i+1)*.5)]; C.beam(L,u,v,.48-i*.04,.52-i*.04,i===1?b():g()); }
    L.push([at(GEO(.2,1.0,1.4),-5.5,.55,s*2.45,0,s*.28,.2),k()],[at(GEO(.5,.16,.9),-5.2,.98,s*2.38,0,s*.28,0),g()]); }
  // sight and seat on the left, elevating wheel, shells and boxes on the deck
  L.push([at(GEO(.8,.16,.7),-.5,1.35,-1.35),k()],[at(GEO(.14,.8,.7),-.88,1.75,-1.35),k()],[at(GEO(.2,.9,.2),-.5,.85,-1.35),DK],[at(cy(.42,.42,.07,12),1.1,1.75,-1.3,0,0,PI/2),DK]);
  L.push([at(GEO(1.2,.62,.8),1.55,3.6,-1.5),b()],[at(GEO(.06,.4,.56),2.18,3.62,-1.5),dim([60,110,120])],[at(GEO(.3,1.8,.3),1.4,2.4,-1.5),k()]);
  for(let i=0;i<4;i++){ const y=.55+(i>>1)*.4, z=1.75+(i%2)*.42; L.push([at(cy(.17,.17,1.5,8),-2.0,y,z,0,0,PI/2),dim([190,152,74])],[at(cy(.05,.17,.7,8),-.9,y,z,0,0,-PI/2),dim([78,88,76])]); }
  L.push([at(GEO(1.5,.8,.75),-2.0,.75,-1.9),g()],[at(GEO(1.5,.1,.8),-2.0,1.18,-1.9),b()]);
  // shield: tall angular leaves either side of the slot with cut lower corners, wings swept back, sloped top plates
  const S=[], P=(q)=>i=>q(); for(const s of [-1,1]){ if(burnt&&s>0){ sheet(H,S,[2.75,.45,.78],[2.45,.6,2.3],[2.2,1.5,2.5],[2.5,2.0,.78],P(g)); continue; }
    sheet(H,S,[3.0,.42,s*.66],[2.75,.42,s*1.7],[2.45,1.75,s*1.8],[2.72,1.75,s*.66],P(g)); sheet(H,S,[2.75,.42,s*1.7],[2.4,1.05,s*2.75],[2.2,1.75,s*2.8],[2.45,1.75,s*1.8],P(b)); sheet(H,S,[2.72,1.75,s*.66],[2.2,1.75,s*2.8],[1.75,3.45,s*2.35],[2.25,3.45,s*.66],i=>i?k():g(),2);
    sheet(H,S,[2.4,1.05,s*2.75],[1.35,1.2,s*3.7],[1.2,2.0,s*3.75],[2.2,1.75,s*2.8],P(k)); sheet(H,S,[2.2,1.75,s*2.8],[1.2,2.0,s*3.75],[.95,3.0,s*3.3],[1.75,3.45,s*2.35],P(g)); sheet(H,S,[2.25,3.45,s*.66],[1.75,3.45,s*2.35],[1.1,3.75,s*2.1],[1.5,3.75,s*.66],P(b)); }
  if(!burnt){ sheet(H,S,[2.6,2.2,-.66],[2.6,2.2,.66],[2.25,3.45,.66],[2.25,3.45,-.66],P(g)); sheet(H,S,[2.25,3.45,-.66],[2.25,3.45,.66],[1.5,3.75,.66],[1.5,3.75,-.66],P(g));
    const B=[]; for(const s of [-1,1]) for(let i=0;i<2;i++){ const z=s*(1.15+i*.86); B.push(at(GEO(.05,.24,.78),2.42-i*.13,2.95,z,0,s*.24,.27)); } add(merge(B),m.team,0,0,0,T); }
  add(merge(L.concat(S)),m.any,0,0,0,T);
  let BG=null; if(barrel){ BG=group(TRUN[0],TRUN[1],TRUN[2],T); BG.name='barrel'; BG.userData.part='BG'; gun(H,BG,{burnt,len}); if(tilt!==undefined) BG.rotation.z=tilt; }
  return {T,B:BG}; }
// the gun itself, in barrel space: +X along the bore, origin on the trunnion axis
function gun(H,P,{burnt=0,len=MUZ}={}){ const {add,merge,m,shade,pick,at,GEO,cy,PI}=H, dim=q=>burnt?q.map(v=>v*.42+14):q, g=()=>shade(dim(pick(GRN)),.1), b=()=>shade(dim(pick(BRN)),.1), k=()=>shade(dim(BLK),.08), L=[], X=(r0,r1,x0,x1,q,s=12,y=0,z=0)=>{ if(x1>len+.01) x1=len; if(x1<=x0) return; L.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,y,z,0,0,-PI/2),q]); };
  // breech block, cradle trough below, two recoil cylinders above
  L.push([at(GEO(1.2,1.15,1.15),-2.0,0,0),k()],[at(GEO(.5,.6,1.3),-2.05,-.1,0),dim([120,126,122])],[at(GEO(3.6,.46,1.0),.1,-.42,0),g()],[at(GEO(.5,.95,1.2),.05,-.1,0),b()],[at(GEO(.34,.95,1.05),1.75,.12,0),k()]);
  for(const s of [-1,1]) X(.18,.18,-1.4,2.3,g(),8,.5,s*.25);
  // tube in stepped sections, bore evacuator, then the double-baffle brake ending at the muzzle
  X(.5,.48,-1.5,1.9,g()); X(.43,.41,1.9,3.4,b()); X(.4,.38,3.44,4.9,g()); X(.38,.54,4.9,5.1,k()); X(.54,.54,5.1,6.2,g()); X(.54,.38,6.2,6.4,k()); X(.36,.34,6.4,7.5,b()); X(.34,.33,7.54,8.4,g()); X(.3,.3,3.3,8.5,k());
  if(len>8.7){ X(.3,.5,8.35,8.5,k()); L.push([at(GEO(.3,.92,1.24),8.66,0,0),g()],[at(GEO(.34,.6,.7),8.95,0,0),dim([24,25,23])],[at(GEO(.26,.86,1.12),9.22,0,0),g()]); X(.42,.36,9.33,9.555,k()); X(.24,.24,9.54,9.56,[14,14,14]); }
  if(!burnt) L.push([at(cy(.555,.555,.24,12),5.65,0,0,0,0,-PI/2),null]);
  const team=L.filter(e=>!e[1]).map(e=>e[0]), rest=L.filter(e=>e[1]);
  add(merge(rest),m.any,0,0,0,P); if(team.length) add(merge(team),m.team,0,0,0,P);
  const tip=new H.THREE.Object3D(); tip.name='muzzle'; tip.position.set(MUZ+.05,0,0); P.add(tip); }
// crew and magazine bunker: cut stone walls with corner blocks, slate skirt roof with a dormer, steel door into the pit
function bunker(H){ const {face,skin,bx,m,mesh,bb,shade,pick,unit}=H, C=RK(H), {x0,x1,z0,z1}=BK, h=RF.y, X=face('x',x1), Z=face('z',z1), PB={tw:1.9,th:.78,cols:RC,mt:m.any};
  bx(x0,x1,0,h,z0,z1,m.slab); const dX=[-8.6,-6.6,FL,FL+2.6];
  skin(X,z0+.05,z1-.05,.05,h-.05,{...PB,holes:[[dX[0]-.1,dX[1]+.1,0,dX[3]+.1]]}); skin(Z,x0+.05,x1-.05,.05,h-.05,{...PB,holes:[[-9.7,-6.5,3.1,4.5]]}); backs(H,x0,x1,z0,z1,0,h,{tw:2.5,th:1.5,cols:RC,mt:m.any});
  const L=[],Q=[]; for(let k=0;k<7;k++){ const w=k%2?.95:.6, y=k*.76; bb(L,x1-w,x1+.24,y+.02,y+.73,z1-(k%2?.6:.95),z1+.24,shade(CRM,.08)); }
  lightroof(H,RF,{cols:C.SLATE,tw:1.25,rows:4}); C.lucarne(RF,'x+',-8.1,{w:1.7,h:1.5,t:.1,top:'flat'});
  // burgundy door in a cream frame with a lamp; louvred vent on the other face
  X.bx(dX[0],dX[1],dX[2],dX[3],0,.06,m.black); for(let k=0;k<4;k++) X.bb(L,dX[0]+k*.5+.03,dX[0]+(k+1)*.5-.03,dX[2],dX[3],.06,.2,shade(C.BURG,.1)); X.bb(L,dX[0],dX[1],dX[2]+1.2,dX[2]+1.32,.2,.28,[52,56,60]); [dX[0]-.36,dX[1]].forEach(s=>{ for(let k=0;k<4;k++) X.bb(L,s,s+.36,dX[2]+k*.65,dX[2]+(k+1)*.65-.04,0,.34,shade(CRM,.08)); }); X.bb(L,dX[0]-.45,dX[1]+.45,dX[3],dX[3]+.42,0,.42,shade(CRM,.05)); X.bb(L,dX[0]+.6,dX[1]-.6,dX[3]+.5,dX[3]+.7,0,.7,[52,60,66]); X.bb(Q,dX[0]+.68,dX[1]-.68,dX[3]+.42,dX[3]+.5,.15,.62,[255,226,160]);
  for(let k=0;k<5;k++) Z.bb(L,-9.5,-6.7,3.25+k*.22,3.38+k*.22,.05,.36,[116,126,124]); Z.bb(L,-9.8,-6.4,2.9,3.1,0,.45,CRM); Z.bb(L,-9.8,-6.4,4.4,4.62,0,.45,CRM); [[-9.8,-9.55],[-6.65,-6.4]].forEach(([a,b])=>Z.bb(L,a,b,3.1,4.4,0,.36,CRM));
  mesh(L); mesh(Q,m.sign); unit(-7.2,RTOP,-9.6,1.6,.9,1.9,1); }
// sensor mast with a thermal sight head, beacon and the tallest team band
function mast(H,{upto=1,burnt=0,fallen=0}={}){ const {lattice,mesh,add,merge,m,shade,at,GEO,cy,group,PI,bg}=H, [mx,mz]=MAST, y0=RTOP, top=y0+(MH-y0)*upto, L=[];
  const g=fallen?group(-3.6,FL+.5,-2.6):null;
  const A=fallen?[0,0,0]:[mx,y0,mz], B=fallen?[8.5,0,0]:[mx,top,mz];
  if(fallen){ g.rotation.set(0,PI*.78,.14); }
  lattice(L,A,B,fallen?[0,1,0]:[1,0,0],[0,0,1],.42,burnt?[96,92,88]:[214,216,212],.09);
  if(!fallen&&upto>=1){ L.push([at(GEO(1.6,.15,1.6),mx,y0+.08,mz),[110,114,116]]); L.push([at(GEO(1.0,.12,1.0),mx,top,mz),[90,94,96]],[at(GEO(.95,.8,1.2),mx+.2,top+.5,mz),GRN[0]],[at(GEO(.06,.45,.65),mx+.69,top+.52,mz),[54,92,104]],[at(cy(.16,.16,1.6,6),mx-.3,top+1.2,mz-.3),[200,204,206]]);
    for(const y of [y0+4.2,y0+8.4]) L.push([at(GEO(1.3,.12,.18),mx,y,mz+.5),[214,160,40]],[at(GEO(.18,.12,1.3),mx+.5,y,mz),[214,160,40]]); }
  add(merge(L),m.any,0,0,0,g||H.root);
  if(!fallen&&upto>=1&&!burnt){ add(cy(.7,.7,.9,8),m.team,mx,top-2.0,mz); add(new H.THREE.SphereGeometry(.22,8,6),m.lamp,mx-.3,top+2.1,mz-.3); } }
// entrance portal through the ring on the shaded side
function portal(H,{burnt=0,door=1}={}){ const {face,skin,bx,m,mesh,bb,hazard,CONC,BURNT}=H, F=face('z',PZ1), cols=burnt?RK(H).burn(RC):RC;
  bx(-PW-.4,PW+.4,0,PH,PZ0,PZ1,burnt?m.rub:m.slab); skin(F,-PW-.35,PW+.35,.05,PH-.05,{tw:1.55,th:.8,cols,mt:m.any,holes:door?[[-1.1,1.1,0,2.5]]:[]}); for(const s of [-1,1]) skin(face('x',s*(PW+.4)),PZ0,PZ1,.05,PH-.05,{tw:1.8,th:.8,cols,mt:m.any});
  { const T=[]; for(let i=0;i<4;i++) for(let k=0;k<2;k++) T.push([H.at(H.GEO((2*PW+1.3)/4-.05,.34,(PZ1-PZ0+.4)/2-.05),-PW-.65+(i+.5)*(2*PW+1.3)/4,PH+.15,PZ0-.2+(k+.5)*(PZ1-PZ0+.4)/2),H.shade(burnt?[104,96,84]:CRM,.09)]); if(!burnt) [[2.3,.5,.3],[1.4,.42,.74]].forEach(([w,h,y])=>T.push([H.at(H.GEO(w,h-.03,.6),0,PH+y+h/2,PZ1-.05),H.shade(RC[2],.06)])); mesh(T); } if(burnt||!door) return;
  F.bx(-1.3,1.3,0,2.7,0,.12,m.steel); F.bx(-1.1,1.1,.05,2.5,.05,.14,m.black);
  const L=[],Q=[]; for(let k=0;k<4;k++) F.bb(L,-1.08+k*.54,-1.08+(k+1)*.54-.04,.06,2.48,.12,.24,H.shade([124,44,48],.1)); [.55,1.85].forEach(y=>F.bb(L,-1.02,1.02,y,y+.12,.24,.3,[52,56,60])); [-1.55,1.55].forEach(o=>{ for(let k=0;k<4;k++) F.bb(L,o-(k%2?.32:.22),o+(k%2?.32:.22),k*.68,(k+1)*.68-.04,0,.34,H.shade(CRM,.08)); }); F.bb(L,-1.6,1.6,2.9,3.05,0,.55,[60,64,70]); F.bb(Q,-.6,.6,2.82,2.9,.1,.5,[255,226,160]); mesh(L); mesh(Q,m.sign); }
// inside the pit: ammunition lockers, shells on a rack, floodlights on the coping
function kit(H){ const {mesh,bb,shade,pick,at,GEO,cy,rounds,m,add,bg,PI}=H, L=[];
  for(const t of [PI*.88,PI*.97,PI*1.5,PI*1.58]){ const r=RI-.55,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([at(GEO(.9,1.5,1.3),x,FL+.75,z,0,-t,0),shade(GRN[1],.1)],[at(GEO(.06,1.3,.55),x-Math.cos(t)*.47,FL+.75,z-Math.sin(t)*.47,0,-t,0),[80,96,64]],[at(GEO(.06,.14,.9),x-Math.cos(t)*.48,FL+1.35,z-Math.sin(t)*.48,0,-t,0),[214,160,40]]); }
  for(let i=0;i<4;i++){ const x=-2.4+(i&1)*.62,z=-7.9+(i>>1)*.62; L.push([at(cy(.24,.24,1.1,8),x,FL+.55,z),[190,152,74]],[at(cy(.05,.24,.8,8),x,FL+1.5,z),[78,88,76]]); }
  for(const [t,a] of [[PI*.78,1],[-PI*.22,-1]]){ const r=(RI+RT)/2,x=Math.cos(t)*r,z=Math.sin(t)*r; L.push([bg([x,YC,z],[x,YC+5.2,z],.1,.08,6),[200,204,206]],[at(GEO(.9,.5,.4),x-Math.cos(t)*.3,YC+5.1,z-Math.sin(t)*.3,0,-t,0),[60,64,70]]); add(GEO(.08,.36,.3),m.lamp,x-Math.cos(t)*.52,YC+5.0,z-Math.sin(t)*.52).rotation.y=-t; }
  // yellow guard rail along the coping round the back half
  for(let i=0;i<=18;i++){ const t=PI*.58+i/18*PI*.62, r=RI+.25, x=Math.cos(t)*r, z=Math.sin(t)*r; if(inBunker([x,0,z],.3)||inPortal([x,0,z],.3)) continue; L.push([bg([x,YC,z],[x,YC+1.05,z],.05,.05,4),[46,52,54]]); const t2=PI*.58+(i+1)/18*PI*.62; if(i<18&&!inBunker([Math.cos(t2)*r,0,Math.sin(t2)*r],.3)) for(const y of [.55,1.05]) L.push([bg([x,YC+y,z],[Math.cos(t2)*r,YC+y,Math.sin(t2)*r],.045,.045,4),[46,52,54]]); }
  // steel ladder over the glacis on the sunny side, drain scuppers and lifting anchors round the foot
  { const t=-.62, c=Math.cos(t), sn=Math.sin(t), ex=-sn, ez=c, at2=(r,y,o)=>[c*r+ex*o,y,sn*r+ez*o];
    for(const o of [-.28,.28]) L.push([bg(at2(RO+.25,0,o),at2(RT+.18,YR+.1,o),.05,.05,4),[60,64,66]],[bg(at2(RT+.18,YR+.1,o),at2(RT-.4,YC+1.0,o),.05,.05,4),[224,170,40]]);
    for(let k=1;k<8;k++){ const f=k/8; L.push([bg(at2(RO+.25+(RT-RO)*f,YR*f,-.28),at2(RO+.25+(RT-RO)*f,YR*f,.28),.035,.035,4),[60,64,66]]); } }
  mesh(L); }

registerBuilding({ id:'fr-atGun', name:'French anti-tank emplacement', role:'Fixed anti-armour gun · 2 × 2 tiles', dist:66, ty:5.6, seed:SEED,
build(H){ ring(H); pit(H); drum(H); bunker(H); mast(H); portal(H); kit(H); turret(H); },
// 1: ring footing, pit slab, drum starter bars, precast glacis units waiting on dunnage
build1(H){ const {mesh,bb,shade,pick,at,GEO,cy,bg,PI,siteboard,PRIMER,CONC,m,add}=H;
  H.add(H.cy(RO,RO,.35,48),m.slab,0,.175,0); pit(H); const L=[];
  for(let i=0;i<40;i++){ const t=i/40*2*PI; L.push([at(GEO(1.0,.5,1.9),Math.cos(t)*(RI+RT)/2,.6,Math.sin(t)*(RI+RT)/2,0,-t,0),shade(pick(RC),.15)]); }
  for(let i=0;i<24;i++){ const t=i/24*2*PI; L.push([bg([Math.cos(t)*(DR-.3),FL,Math.sin(t)*(DR-.3)],[Math.cos(t)*(DR-.3),FL+1.7,Math.sin(t)*(DR-.3)],.05,.05,4),[150,82,52]]); }
  [[-1,0],[1,0]].forEach(([s])=>{ for(let k=0;k<3;k++) L.push([at(GEO(2.4,.45,1.4),s*6.2,FL+.3+k*.5,4.2+(k%2)*.1),shade(pick(RC),.12)]); L.push([at(GEO(2.6,.15,.2),s*6.2,FL+.05,3.7),[150,110,70]],[at(GEO(2.6,.15,.2),s*6.2,FL+.05,4.7),[150,110,70]]); });
  for(let k=0;k<6;k++) L.push([at(GEO(5.5,.22,.22),-3+((k%3)-1)*.1,FL+.12+(k>>1)*.24,-5.2+(k%3)*.3),shade(pick(RK(H).OAK),.2)]);
  for(const [x,z] of [[-RO+.6,0],[RO-.6,0],[0,-RO+.6]]) L.push([at(GEO(.2,1.4,.2),x,.7,z),[224,170,40]]);
  mesh(L); siteboard(5.6,8.2,FL); },
// 2: drum cast, ring units going up with gaps, bunker frame and scaffold
build2(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,steelframe,scaffold,face,m,CONC}=H;
  const gap=(u,v)=>{ const k=Math.floor(u*40); return (k>=4&&k<9)||(k>=28&&k<31)||(v>.5&&k%3===1); };
  ring(H,{upto:.85,miss:gap,coping:0,band:0}); pit(H); drum(H,{ringOn:0});
  steelframe(BK.x0+.3,BK.x1-.3,BK.z0+.3,BK.z1-.3,BK.h-.9,{nx:2,nz:2,floors:2}); { const C=RK(H); C.roofframe({...RF,deck:0}); H.skin(face('x',BK.x1),BK.z0+.05,BK.z1-.05,.05,1.6,{tw:1.9,th:.78,cols:RC,mt:m.any}); }
  scaffold(face('x',BK.x1),BK.z0+.3,BK.z1-.6,4.6,.3); H.bx(-PW-.4,PW+.4,0,1.6,PZ0,PZ1,m.slab);
  const L=[]; for(let k=0;k<3;k++) L.push([at(GEO(2.2,.45,1.3),6.6,FL+.3+k*.5,-3.5),shade(pick(RC),.12)]); { const [P,R]=rev(0,0,DR-.05,DY,DR-.05,DY+1.6,0,2*PI); loft(H,P,R,14,1,{cols:[[196,150,92],[180,134,80],[208,164,106]],off:.06,core:0}); }
  for(let i=0;i<8;i++){ const t=i/8*2*PI+.2; L.push([at(GEO(.1,1.9,.1),Math.cos(t)*(DR+.12),DY+.95,Math.sin(t)*(DR+.12)),[60,62,64]]); } for(let i=0;i<16;i++){ const t=i/16*2*PI; L.push([H.bg([Math.cos(t)*(DR-.4),DY,Math.sin(t)*(DR-.4)],[Math.cos(t)*(DR-.4),DY+2.4,Math.sin(t)*(DR-.4)],.04,.04,4),[150,82,52]]); }
  mesh(L); siteboard(6.0,8.0,FL); },
// 3: ring closed, bunker clad, turret set down without its gun, barrel on cribbing, mast half up
build3(H){ const {mesh,bb,shade,pick,at,GEO,PI,siteboard,scaffold,face,m,group,steelframe}=H;
  ring(H,{band:0,miss:(u,v)=>{ const k=Math.floor(u*40); return v>.5&&(k===6||k===7); }}); pit(H); drum(H); bunker(H); portal(H,{door:0}); mast(H,{upto:.45});
  scaffold(face('z',BK.z1),BK.x0+.3,BK.x1-.3,4.4,.3);
  turret(H,{barrel:0}).T.rotation.y=-.5;
  const g=group(-2.2,FL+.45,4.6); g.rotation.y=.3; gun(H,g); const L=[]; for(const x of [-1.6,1.4,4.4]) L.push([at(GEO(.4,.45,1.4),-2.2+x*Math.cos(.3),FL+.22,4.6-x*Math.sin(.3),0,.3,0),[176,130,80]]); mesh(L);
  siteboard(6.0,8.0,FL); },
// 1 destroyed: ring smashed in places, turret blown off the ring and tipped, barrel snapped, bunker burnt out, mast down
destroyed1(H){ const {mesh,bb,shade,pick,at,GEO,PI,scorch,rubble,broken,face,m,BURNT,group}=H;
  scorch(-RO,RO,-RO,RO);
  const miss=(u,v)=>{ const k=Math.floor(u*40); return (k>=2&&k<6)||(k>=17&&k<19&&v>.4)||(k>=33&&k<36&&v>.3); };
  ring(H,{burnt:1,miss,band:0}); pit(H,{burnt:1}); drum(H,{burnt:1});
  const {x0,x1,z0,z1}=BK; H.bx(x0,x1,0,.5,z0,z1,m.slab); { const C=RK(H), o={kind:'ashlar',len:2.2,h:.9}; C.brokenwall(face('x',x1),z0,z1,s=>4.6-Math.abs(s+8)*.6,o); C.brokenwall(face('z',z1),x0,x1,s=>5.0-Math.abs(s+9)*.7,o); C.brokenwall(C.flip(face('x',x0+.1)),z0,z1,s=>5.0,o); C.brokenwall(C.flip(face('z',z0+.1)),x0,x1,s=>4.8,o); C.brokenroof({...RF,y:BK.h-1.9,keep:.45}); C.tilefall(x1-.5,x1+4,z0+1,z1+1,14,'slate',1.2); }
  portal(H,{burnt:1});
  const {T}=turret(H,{burnt:1,len:5.2,tilt:.42}); T.position.set(-.6,TY-.35,1.0); T.rotation.set(.26,.75,-.16); const g2=group(7.4,FL+.3,-6.1); g2.rotation.set(.2,.9,.05); const S=[]; S.push([at(H.cy(.27,.29,3.2,12),1.6,0,0,0,0,-PI/2),[52,50,48]],[at(GEO(.9,.6,.6),3.3,0,0),[48,46,44]]); H.add(H.merge(S),m.any,0,0,0,g2);
  mast(H,{fallen:1,burnt:1});
  rubble(-8.5,8.5,-8.5,8.5,1.2,90,{ember:.08}); rubble(x0,x1,z0,z1,2.4,50,{ember:.1});
  const T2=[]; T2.push(at(GEO(.12,.32,2.6),RO-.9,1.6,-2.6,0,0,.5)); H.add(H.merge(T2),m.team); },
// 2 destroyed: low ring stumps, heap in the pit, the barrel lying across it
destroyed2(H){ const {mesh,at,GEO,PI,scorch,rubble,m,group,cy}=H;
  scorch(-RO,RO,-RO,RO); ring(H,{upto:.3,burnt:1,band:0,coping:0,inner:0,miss:(u)=>{ const k=Math.floor(u*40); return k%7===3; }}); pit(H,{burnt:1});
  rubble(-9.5,9.5,-9.5,9.5,2.1,240,{ember:.05}); rubble(BK.x0,BK.x1,BK.z0,BK.z1,2.4,90);
  const g=group(-1.5,1.5,.6); g.rotation.set(.05,-.35,.07); gun(H,g,{burnt:1,len:7.6});
  const S=[]; S.push([at(cy(2.9,3.0,.6,20),0,0,0,.3,0,.2),[50,48,46]]); const s=H.add(H.merge(S),m.any,1.4,2.2,-1.8); }
}); }
