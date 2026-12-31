// British anti-aircraft emplacement (gb-flak), 2 × 2 tiles, finished building only: the same plan as `flak`. Kept: the tall tower with the rapid-fire gun on top, search radar mast,
// magazine block behind, loading wing on the sunny side, ammunition hoist, outside stair, fuel tank.
// Moving parts as in `flak`: `mount` is fixed, `turret` (userData.part 'TR') turns about Y, `barrel` ('E') elevates about Z (rest .32 rad), `muzzle` marks its end.
// British: a round coastal gun tower in yellow-brown brick, tapered, with a white band and a corbelled white head; brick stores with arched windows, a slate roof, white lattice mast.
{
const SEED=577, PLY=20.2, PR=5.5, R0=4.75, R1=3.85;                    // platform deck top and radius, tower radius at the foot and under the head
const A={x0:-11.0,x1:11.0,z0:-11.0,z1:-3.6,h:5.0}, B={x0:3.7,x1:11.0,z0:-3.6,z1:9.4,h:4.4};
const MOUNT=1.55, SC=1.35, EY=2.35, ELEV=.32, TIP=[4.75,.55,0], RM=[-3.55,-3.55], RMH=28.5;
const MG=[[62,92,70],[56,84,63],[68,100,76],[52,78,59]], WH=[[236,236,232],[228,229,226],[242,242,238]];
// the gun mount: fixed cabinet, turning turret with yoke, elevating gun with radome and gatling barrels
function mount(H,{par,burnt=0,y=PLY,gunOn=1,elev=ELEV}={}){ const {group,add,merge,m,shade,pick,at,GEO,cy,PI,bg,THREE}=H, MO=group(0,y,0,par||H.root); MO.name='mount'; MO.scale.setScalar(SC); y=0; const P=MO, W=burnt?[[86,84,80],[74,72,70]]:WH, G=burnt?[[60,58,56],[70,66,62]]:MG, L=[];
  // fixed cabinet with doors and louvres
  L.push([at(GEO(3.3,MOUNT-.1,3.3),0,y+(MOUNT-.1)/2,0),shade(pick(G),.06)]);
  for(const s of [-1,1]){ for(const u of [-.8,.8]){ L.push([at(GEO(.06,1.0,1.3),s*1.68,y+.75,u),shade(pick(G),.1)],[at(GEO(1.3,1.0,.06),u,y+.75,s*1.68),shade(pick(G),.1)]); } L.push([at(GEO(.08,.16,.1),s*1.73,y+.8,-.3),[50,52,54]]); }
  L.push([at(GEO(3.5,.12,3.5),0,y+MOUNT-.06,0),[96,100,104]]);
  add(merge(L),m.any,0,0,0,P);
  if(!burnt){ const B=[]; for(const s of [-1,1]){ B.push(at(GEO(2.8,.16,.05),0,y+1.35,s*1.68)); B.push(at(GEO(.05,.16,2.8),s*1.68,y+1.35,0)); } add(merge(B),m.team,0,0,0,P); }
  if(!gunOn) return null;
  const T=group(0,y+MOUNT,0,P); T.name='turret'; T.userData.part='TR';
  const K=[]; K.push([at(cy(1.65,1.7,.14,24),0,.07,0),[96,100,104]],[at(cy(1.55,1.6,.5,24),0,.39,0),shade(pick(G),.05)]);
  for(let i=0;i<20;i++){ const t=i/20*2*PI; K.push([at(GEO(.1,.1,.1),Math.cos(t)*1.64,.16,Math.sin(t)*1.64),[60,62,64]]); }
  for(const s of [-1,1]){ K.push([at(GEO(1.3,2.25,.26),0,1.68,s*1.22),shade(pick(G),.06)],[at(GEO(.32,1.7,.18),-.45,1.4,s*1.42),shade(pick(G),.08)],[at(GEO(.32,1.7,.18),.45,1.4,s*1.42),shade(pick(G),.08)],[at(cy(.36,.36,.24,14),0,EY,s*1.46,PI/2),[90,94,98]]); }
  K.push([at(GEO(.8,.6,.36),-.3,1.7,1.62),shade(pick(G),.05)],[at(GEO(.9,.6,.6),.3,1.0,-1.6),shade(pick(G),.05)]);
  add(merge(K),m.any,0,0,0,T);
  const E=group(0,EY,0,T); E.name='barrel'; E.userData.part='E'; E.rotation.z=elev;
  const Q=[], X=(r0,r1,x0,x1,yy,q,s=16)=>Q.push([at(cy(r1,r0,x1-x0,s),(x0+x1)/2,yy,0,0,0,-PI/2),q]);
  // ammunition drum and gun body under the radome
  X(.78,.78,-2.1,.5,-.35,shade(pick(G),.05)); for(const x of [-1.8,-.9,0,.4]) X(.82,.82,x,x+.1,-.35,[96,100,104]); X(.62,.7,-2.5,-2.1,-.35,shade(pick(G),.05));
  Q.push([at(GEO(2.6,.42,1.25),-.1,.5,0),shade(pick(G),.05)]);
  X(.34,.34,.4,1.6,.55,shade(pick(G),.05)); X(.28,.28,1.6,1.75,.55,[80,84,88]);
  for(let k=0;k<6;k++){ const a=k/6*2*PI; Q.push([at(cy(.062,.062,3.1,6),3.2,.55+Math.cos(a)*.2,Math.sin(a)*.2,0,0,-PI/2),[52,54,56]]); }
  X(.3,.3,2.75,2.9,.55,[80,84,88]); X(.3,.3,4.5,4.72,.55,[80,84,88]);
  for(const s of [-1,1]){ Q.push([bg([-.2,-.1,s*.55],[.8,.4,s*.3],.09,.09,4),shade(pick(G),.05)]); }
  // radome: white cylinder, domed cap, flat search face
  Q.push([at(cy(1.0,1.0,1.75,20),-.15,1.68,0),shade(pick(W),.03)],[at(new THREE.SphereGeometry(1.0,20,8,0,2*PI,0,PI/2),-.15,2.55,0),shade(pick(W),.03)],[at(cy(1.04,1.04,.08,20),-.15,.82,0),[120,124,128]],[at(cy(1.03,1.03,.05,20),-.15,2.55,0),[200,200,196]]);
  Q.push([at(cy(.55,.55,1.2,14),.55,1.15,0),shade(pick(W),.03)],[at(GEO(.7,.7,.7),-1.15,1.2,0),shade(pick(G),.05)]);
  Q.push([at(GEO(.5,.42,.38),.35,.85,-.95),shade(pick(G),.05)],[at(cy(.13,.13,.06,10),.62,.85,-.95,0,0,PI/2),[50,92,108]]);
  if(burnt) Q.forEach(e=>e[1]=shade(pick(e[1][0]>200?W:G),.2));
  add(merge(Q),m.any,0,0,0,E);
  if(!burnt){ const B=[at(cy(1.02,1.02,.22,20),-.15,2.25,0)]; add(merge(B),m.team,0,0,0,E); }
  const tip=new THREE.Object3D(); tip.name='muzzle'; tip.position.set(...TIP); E.add(tip);
  return {T,E}; }
registerBuilding({ id:'gb-flak', name:'British Anti-aircraft Emplacement', role:'Rapid-fire air defence · 2 × 2 tiles', dist:80, ty:14.5, seed:SEED,
build(H){
  const C=GB(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,add,merge,face,block,PI}=H, L=[], Q=[], K=[], BR={len:.72,h:.32,gap:.035,d1:.1};
  const rr=y=>R0+(R1-R0)*y/18.4, P=(a,r,y)=>[Math.sin(a)*r,y,Math.cos(a)*r], G=(a,r,y,w,h,d,q)=>L.push([at(GEO(w,h,d),...P(a,r,y),0,a,0),q]);
  // ---------- round tower ----------
  C.ringwall(0,0,R0+.35,R0+.15,0,1.1,{kind:'portland',len:1.2,h:.55}); C.ringwall(0,0,R0,rr(18.4),1.1,18.4,{kind:'stock',len:.72,h:.34,v:.22});
  [[8.6,1.0],[14.6,.4]].forEach(([y,h])=>{ C.ringwall(0,0,rr(y)+.2,rr(y+h)+.2,y,y+h,{kind:'portland',len:1.1,h:h>.5?.5:.4}); }); C.teamring(0,0,rr(9.1)+.2,9.1,{h:.36});
  [[5.6,.3],[12.2,0],[16.4,.3]].forEach(([y,o])=>{ for(let k=0;k<6;k++){ const a=(k+o)/6*2*PI+.42,r=rr(y); G(a,r+.06,y,1.3,2.0,.3,shade(C.PORT[1],.06)); G(a,r+.16,y-.05,.72,1.5,.2,[14,16,18]); G(a,r+.12,y-1.1,1.6,.22,.5,shade(C.PORT[2],.05)); } });
  // corbelled white head, parapet, deck
  for(let k=0;k<22;k++){ const a=k/22*2*PI; [[17.5,.55,.25],[18.05,.55,.75],[18.6,.55,1.25]].forEach(([y,h,d])=>G(a,R1-.3+d/2,y+h/2,.62,h,1.0+d,shade(C.PORT[1],.08))); }
  C.ringwall(0,0,PR-.1,PR-.1,19.1,PLY+.1,{kind:'portland',len:1.1,h:.5}); C.teamring(0,0,PR-.02,19.6,{h:.34}); C.surf(C.ringmap(0,0,PR-.12,.3,PLY+.14,PLY+.2),j=>[26,18,12,6][j],4,{cols:C.LEAD.map(q=>C.K(q,.8)),mid:()=>[0,0,0],v:.16,t:.08});
  { const n=20; for(let k=0;k<n;k++){ const a=k/n*2*PI,b=(k+1)/n*2*PI,r=PR-.2; L.push([bg(P(a,r,PLY),P(a,r,PLY+1.25),.05,.05,4),C.IRONW]); [.65,1.2].forEach(y=>L.push([bg(P(a,r,PLY+y),P(b,r,PLY+y),.045,.045,4),C.IRONW])); } }
  // ---------- iron stair winding round the tower, from the shaded side to the deck ----------
  { const a0=.55, a1=a0-2*PI*1.02, n=78, wd=1.25; for(let i=0;i<n;i++){ const t=i/n,a=a0+(a1-a0)*t,y=.3+(PLY-1.3)*t,r=rr(Math.min(18,y)); G(a,r+wd/2+.1,y,.52,.1,wd,shade(C.IRONG,.12)); if(i%3===0){ L.push([bg(P(a,r+wd,y),P(a,r+wd,y+1.05),.045,.045,4),C.IRONW],[bg(P(a,r+wd-.1,y-.05),P(a,r,y-1.1),.06,.06,4),C.IRONG]); } if(i<n-1){ const b=a0+(a1-a0)*(i+1)/n,y2=.3+(PLY-1.3)*(i+1)/n,r2=rr(Math.min(18,y2)); [1.05,.55].forEach(h=>L.push([bg(P(a,r+wd,y+h),P(b,r2+wd,y2+h),.045,.045,4),C.IRONW])); L.push([bg(P(a,r+wd,y-.08),P(b,r2+wd,y2-.08),.09,.09,4),C.IRONG]); } } }
  // ---------- magazine behind: brick, arched windows, slate gable ----------
  { const Z=face('z',A.z1), X=face('x',A.x1), W=[[-9.6,1.3],[-6.4,1.3]]; block(A.x0,A.x1,A.z0,A.z1,0,A.h,m.slab); C.archwins(Z,W,1.7,2.8,{cols:C.STOCK,nx:3}); C.wall(Z,A.x0,B.x0,0,A.h,'stock',{...BR,holes:C.archholes(W,1.7,2.8),bands:[.4,4.5]}); const V=[[-9.0,1.3],[-5.6,1.3]]; C.archwins(X,V,1.5,2.8,{cols:C.STOCK,nx:3}); C.wall(X,A.z0,A.z1,0,A.h,'stock',{...BR,holes:C.archholes(V,1.5,2.8),bands:[.4,4.5]}); C.wall(flip(face('x',A.x0)),A.z0,A.z1,0,A.h,'stock',{...BR,bands:[4.5]}); { const N=flip(face('z',A.z0)),S=C.spread(A.x0+.8,A.x1-.8,5).map(s=>[s,1.3]); C.archwins(N,S,1.7,2.8,{cols:C.STOCK}); C.wall(N,A.x0,A.x1,0,A.h,'stock',{...BR,holes:C.archholes(S,1.7,2.8),bands:[4.5]}); }
    C.seamroof({x0:A.x0+.25,x1:A.x1-.25,z0:A.z0+.25,z1:A.z1-.25,y:A.h,h:2.9,over:.3,kind:'gable',ax:'x',mat:'welsh',fine:.8,gable:'brick',gcols:C.STOCK,gopt:{len:.72,h:.32}}); C.gablend(face('x',A.x1-.25),(A.z0+A.z1)/2,A.z1-A.z0-.5,A.h,2.9,{over:.3,n:1,round:1}); C.chim(8.0,-7.3,A.h+1.8,A.h+5.2,{w:.95,d:2.0,pots:4,kind:'stock'}); }
  // ---------- loading wing: battlement-free parapet, green roller door under a stone arch ----------
  { const X=face('x',B.x1), Z=face('z',B.z1), d=[-.6,4.4], W=[[7.35,1.2]]; block(B.x0,B.x1,B.z0,B.z1,0,B.h,m.slab); H.shutter(X,d[0],d[1],.1,3.3,C.DGREEN); H.hazard(X,d[0]-.45,d[0],0,3.3,0,.5,1); H.hazard(X,d[1],d[1]+.45,0,3.3,0,.5,1); X.bb(L,d[0]-.7,d[1]+.7,3.3,3.85,0,.5,C.PORT[2]); C.wall(X,B.z0,B.z1,0,B.h,'stock',{...BR,holes:[[d[0]-.4,d[1]+.4,0,3.8]]});
    const V=[[7.2,1.2]]; C.archwins(X,V,1.6,2.4,{cols:C.STOCK}); const S=[[5.6,1.2],[9.1,1.2]]; C.archwins(Z,S,1.6,2.4,{cols:C.STOCK}); C.wall(Z,B.x0,B.x1,0,B.h,'stock',{...BR,holes:C.archholes(S,1.6,2.4)}); C.wall(flip(face('x',B.x0)),B.z0+4,B.z1,0,B.h,'stock',BR); const o={x0:B.x0,x1:B.x1,z0:B.z0,z1:B.z1}; [[X,B.z0,B.z1],[Z,B.x0,B.x1]].forEach(([F,a,b])=>{ C.cornice(F,a,b,B.h+.05,{h:.5,d:.3,bs:.6}); C.wall(F,a,b,B.h,B.h+.8,'stock',BR); F.bb(L,a-.1,b+.1,B.h+.8,B.h+1.0,-.4,.25,C.PORT[2]); C.teamline(F,a,b,B.h+.42,{h:.28,d:.16}); });
    const n=6; for(let i=0;i<n;i++) for(let j=0;j<5;j++) bb(L,B.x0+(B.x1-B.x0-.3)*i/n+.03,B.x0+(B.x1-B.x0-.3)*(i+1)/n-.03,B.h,B.h+.12,B.z0+(B.z1-B.z0-.3)*j/5+.03,B.z0+(B.z1-B.z0-.3)*(j+1)/5-.03,shade(C.K(pick(C.LEAD),.82),.14)); H.unit(8.6,B.h+.12,6.6,2.2,1.1,2.4,1); [[X,-2.4,3.0]].forEach(([F,s,y])=>{ F.bb(L,s-.35,s+.35,y,y+.25,0,.8,[52,60,66]); F.bb(Q,s-.28,s+.28,y-.1,y,.1,.72,[255,226,160]); }); }
  // ammunition hoist up the sunny face: white iron lattice with a green car
  { const x0=R0-.5,x1=R0+.9,y0=B.h,y1=PLY-.6; [[x0,-.8],[x0,.8],[x1,-.8],[x1,.8]].forEach(([x,z])=>L.push([bg([x,y0,z],[x,y1,z],.09,.09,4),C.IRONW])); const n=9,e=(y1-y0)/n; for(let i=0;i<n;i++){ const a=y0+i*e,b=a+e; [[[x1,-.8],[x1,.8]],[[x0,.8],[x1,.8]]].forEach(([p,q])=>L.push([bg([p[0],a,p[1]],[q[0],b,q[1]],.05,.05,4),C.IRONW],[bg([p[0],b,p[1]],[q[0],b,q[1]],.06,.06,4),C.IRONW])); } bb(L,x0+.1,x1-.1,11.2,13.0,-.65,.65,C.DGREEN); bb(L,x0-.1,x1+.2,y1,y1+.35,-1,1,C.PORT[1]); }
  // ---------- radar mast, fuel tank behind railings ----------
  { const [x,z]=RM; H.lattice(L,[x,PLY,z],[x,RMH,z],[1,0,0],[0,0,1],.34,[232,235,230],.09); L.push([at(GEO(.9,.12,.9),x,RMH,z),[96,100,104]],[at(cy(.3,.34,.5,10),x,RMH+.3,z),[110,114,118]],[at(GEO(.5,.25,3.6),x,RMH+.68,z,0,.6,0),[180,184,186]]); for(let i=0;i<6;i++) L.push([at(GEO(.14,1.1,.55).translate(0,0,-1.5+i*.6),x+.2*Math.cos(.6),RMH+1.2,z-.2*Math.sin(.6),0,.6,0),shade([222,224,220],.08)]); add(cy(.55,.55,1.0,8),m.team,x,RMH-1.6,z); add(new THREE.SphereGeometry(.2,8,6),m.lamp,x,RMH+1.95,z);
    block(-10.6,-4.8,6.2,9.2,0,.25,m.slab); for(const x of [-9.4,-6.0]) L.push([at(GEO(.4,1.0,2.0),x,.75,7.7),C.PORT[3]]); for(let k=0;k<5;k++) L.push([at(cy(1.15,1.15,.94,18),-9.6+k*.95,1.9,7.7,0,0,PI/2),shade(MG[k%2],.1)]); [-10.1,-5.3].forEach(x=>L.push([at(cy(1.2,1.2,.1,18),x,1.9,7.7,0,0,PI/2),C.PORT[1]])); L.push([at(cy(.25,.25,.5,10),-7.7,3.2,7.7),[120,124,128]]); add(GEO(4.4,.26,.05),m.team,-7.7,1.9,8.87); C.railings(-10.8,9.4,-4.6,9.4,{h:1.1}); C.railings(-10.8,6.0,-10.8,9.4,{h:1.1}); C.railings(-4.6,6.6,-4.6,9.4,{h:1.1}); }
  mesh(L); mesh(Q,m.sign); mount(H);
} });
}
