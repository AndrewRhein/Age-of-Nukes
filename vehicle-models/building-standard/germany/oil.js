// German oil pump (de-oil), 3 × 3 tiles: the same plan as `oil`. Kept: the big nodding pumpjack on its pad with the horse head over the wellhead (all its
// moving parts), the row of three tanks in their walled yard with a catwalk, separator, heater-treater, flare stack, control shelter with its radio mast.
// German: like the old fields of the Lüneburg Heath. The pumpjack is black and yellow with a striped head; the tanks are round clinker towers with cream
// courses under red tiled cones, their yard walled in clinker; the shelter is a little brick valve house with a stepped gable and a steep red roof.
{
const PI=Math.PI, PVX=3.0, PVY=12.2, TH=-.12;                     // walking beam pivot on the samson post, beam tilt (head down)
const BT=-8.8, BH=8.0, RH=9.6;                        // beam tail and head ends from the pivot, horse head radius
const WHX=PVX+RH, WHZ=0;                              // the wellhead sits under the bridle
const GX=-7.6, GY=5.0, CRK=2.8, PHI=1.2, CZ=2.0;    // gearbox crankshaft, crank radius and angle, crank planes
const PX0=-13.2, PX1=WHX+2.2, PZ0=-3.6, PZ1=3.6;      // concrete pad under the unit
const TK=[[-12.6,-10.8],[-7,-10.8],[-1.4,-10.8]], TR=2.5, TKH=8.6;   // tank battery
const BRX0=-15.6, BRX1=1.6, BRZ0=-14.0, BRZ1=-7.6;    // containment wall round the tanks
const SPX=7.8, SPZ=-10.2, HTX=12.2, HTZ=-11.6;        // separator (horizontal) and heater-treater (vertical)
const FLX=12.6, FLZ=-4.6, FLH=17.5;                   // flare stack
const CHX0=-14.2, CHX1=-8.8, CHZ0=6.3, CHZ1=11.1, CHH=4.5, CHR=4.6;                  // valve house
const YQ=[244,196,40], Y2=[34,36,40], W=[238,235,226], DK=[52,58,62], LT=[255,226,160], PIPE=[176,180,182];
const rot=(dx,dy,t=TH)=>[PVX+dx*Math.cos(t)-dy*Math.sin(t),PVY+dx*Math.sin(t)+dy*Math.cos(t)];

// the pumpjack: skid, samson post, walking beam, horse head, gearbox, cranks, counterweights, pitmans, motor and guards.
// o.beam:0 leaves the beam and head off, o.q tints the steel, o.th sets the beam tilt
const pumpjack=(H,o={})=>{ const {at,cy,GEO,bg,bb,shade,pick,mesh,PI,extrude,root,m,trim,face,YEL}=H, q=o.q||YQ, q2=o.q2||Y2, dk=o.dk||[60,64,66], t=o.th??TH, L=[], R=(a,b)=>rot(a,b,t), A=!!o.anim, Bm=A?[]:L, Kc=A?[]:L, Pm=A?[]:L, Bc=A?[]:L, Rd=A?[]:L, Cb=A?[]:L;
  // skid of two I-beams on the pad
  [-1.3,1.3].forEach(z=>{ bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk); bb(L,-12.4,PVX+3.2,.95,1.08,z-.42,z+.42,dk); }); for(let x=-11.6;x<PVX+3;x+=2.6) bb(L,x-.2,x+.2,.4,1.0,-1.3,1.3,dk);
  // samson post: A-frame legs, braces, saddle bearing, ladder on the front leg
  [[-2.4,-1.5],[2.4,-1.5],[-2.4,1.5],[2.4,1.5]].forEach(([dx,dz])=>L.push([bg([PVX+dx,1.0,dz],[PVX+dx*.18,PVY-.7,dz*.35],.34,.28,6),shade(q,.1)]));
  [[3.8,.75],[6.6,.6]].forEach(([y,k])=>{ [-1.5,1.5].forEach(dz=>L.push([bg([PVX-2.4*k,y,dz*k*1.1],[PVX+2.4*k,y,dz*k*1.1],.1,.1,4),shade(q2,.1)])); L.push([bg([PVX-2.4*k,y,-1.5*k*1.1],[PVX-2.4*k,y,1.5*k*1.1],.1,.1,4),shade(q2,.1)],[bg([PVX+2.4*k,y,-1.5*k*1.1],[PVX+2.4*k,y,1.5*k*1.1],.1,.1,4),shade(q2,.1)]); });
  if(!o.noTop){ bb(L,PVX-.7,PVX+.7,PVY-.8,PVY-.2,-.8,.8,dk); L.push([at(cy(.32,.32,1.6,10),PVX,PVY-.25,0,PI/2),[150,156,160]]);
    for(let k=0;k<17;k++){ const s=k/17, x=PVX+2.4-2.0*s, y=1.0+(PVY-1.8)*s; bb(L,x-.06,x+.06,y,y+.07,1.0,1.5,DK); } }
  // walking beam: a box girder with stiffeners, tilted about the pivot
  if(o.beam!==0){ const len=BH-BT, c=R((BT+BH)/2,.65); Bm.push([at(GEO(len,1.15,.82),c[0],c[1],0,0,0,t),shade(q,.08)]); for(let i=0;i<9;i++){ const p=R(BT+.6+i*(len-1.2)/8,.65); Bm.push([at(GEO(.12,1.18,.9),p[0],p[1],0,0,0,t),shade(q2,.08)]); }
    const e=R(BT,.6); bb(Bm,e[0]-.35,e[0]+.35,e[1]-.35,e[1]+.35,-CZ-.55,CZ+.55,dk); const r0=R(BT+.9,.1); Bm.push([at(GEO(1.4,.5,1.0),r0[0],r0[1],0,0,0,t),dk]);
    // horse head: an arc centred on the pivot so the bridle hangs straight down onto the well
    const a0=.36,a1=-.52,n=o.noHead?0:10,P=[]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; P.push([PVX+Math.cos(a+t)*RH,PVY+Math.sin(a+t)*RH]); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n, k=i===0||i===n?6.9:6.4; P.push([PVX+Math.cos(a+t)*(i===n?7.2:k),PVY+Math.sin(a+t)*(i===n?7.2:k)+(i===0?0:0)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2; Bm.push([at(GEO(RH-ri,RH*Math.abs(a1-a0)/n-.06,1.4),PVX+Math.cos(a+t)*rr,PVY+Math.sin(a+t)*rr,0,0,0,a+t),shade(i%2?q:q2,.14)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n; Bm.push([at(GEO(.3,RH*Math.abs(a1-a0)/n+.04,1.2),PVX+Math.cos(a+t)*(RH+.12),PVY+Math.sin(a+t)*(RH+.12),0,0,0,a+t),[44,46,48]]); }
    [.72,.0,-.72].forEach((dz,j)=>{ for(let i=1;i<n;i+=3){ const a=a0+(a1-a0)*i/n; Bm.push([at(GEO(.9,.09,.06),PVX+Math.cos(a+t)*(RH-.6),PVY+Math.sin(a+t)*(RH-.6),dz?dz:.74,0,0,a+t),shade(q2,.1)]); } });
    // bridle, carrier bar, polished rod down into the stuffing box
    if(o.bridle!==0){ [-.24,.24].forEach(dz=>Bc.push([bg([WHX+.05,PVY+.2,dz],[WHX+.05,3.6,dz],.05,.05,4),[34,34,36]])); bb(Cb,WHX-.3,WHX+.4,3.4,3.65,-.5,.5,dk); Rd.push([bg([WHX+.05,3.4,0],[WHX+.05,1.5,0],.07,.07,6),[214,218,220]]); }
    // walkway and rail along the top of the beam toward the head
    for(let i=0;i<8;i++){ const p=R(.6+i*.8,1.2); Bm.push([at(GEO(.7,.08,.6),p[0],p[1],0,0,0,t),[120,126,130]]); } }
  // gearbox on its pedestal, cranks with counterweights, pitman arms up to the equalizer
  const GB=o.gb||[84,94,102]; bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+1.5,2.4,GY+.75,-1.0,1.0,GB); bb(L,GX-1.5,GX+1.6,GY+.75,GY+.95,-1.1,1.1,GB.map(a=>a*.8)); for(let i=0;i<4;i++) bb(L,GX-1.3+i*.85,GX-1.12+i*.85,2.5,GY+.7,1.0,1.1,GB.map(a=>a*1.15));
  L.push([at(cy(.36,.36,2*CZ+.4,12),GX,GY,0,PI/2),[150,156,160]],[at(cy(.95,.95,.35,18),GX-1.9,2.9,1.32,PI/2),[60,64,66]]);
  const pin=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK]; [-CZ,CZ].forEach(z=>{ Kc.push([at(GEO(CRK+1.6,.8,.32),(GX+pin[0])/2-Math.cos(PHI)*.6,(GY+pin[1])/2-Math.sin(PHI)*.6,z,0,0,PHI),shade(q,.06)]);
    // counterweights: two heavy blocks on the long end of each crank, striped edge
    [1.0,1.75].forEach((k,j)=>{ const x=GX-Math.cos(PHI)*k*1.2, y=GY-Math.sin(PHI)*k*1.2; const zc=z-(z>0?.44:-.44); Kc.push([at(GEO(1.5,2.3,.55),x,y,zc,0,0,PHI),shade(o.cw||[48,52,56],.06)]); Kc.push([at(GEO(.14,2.35,.6),x+Math.cos(PHI)*.76,y+Math.sin(PHI)*.76,zc,0,0,PHI),[226,226,220]]); });
    const e=R(BT,.15), zp=z+(z>0?.36:-.36); if(o.beam!==0) Pm.push([bg([pin[0],pin[1],zp],[e[0],e[1],zp],.2,.2,6),shade(q2,.06)]); Kc.push([at(cy(.22,.22,.9,10),pin[0],pin[1],z,PI/2),[40,42,44]]); });
  if(o.beam!==0){ const e=R(BT,.15); Bm.push([at(cy(.2,.2,2*CZ+1.1,8),e[0],e[1],0,PI/2),dk]); }
  // prime mover: motor on a slide base with the belt guard up to the gearbox sheave
  bb(L,-12.6,-9.6,1.0,1.4,-1.3,1.3,dk); L.push([at(cy(.85,.85,2.2,14),-11.2,2.35,0,0,0,PI/2),[52,92,70]]); for(let i=0;i<6;i++) L.push([at(cy(.9,.9,.08,14),-11.9+i*.28,2.35,0,0,0,PI/2),[44,80,60]]); bb(L,-12.4,-12.2,1.4,3.0,-.7,.7,[44,80,60]);
  L.push([bg([-10.2,2.35,1.3],[GX-1.6,3.1,1.3],.62,.62,4),[214,170,46]]);
  // crank guard fence
  const fz=CZ+1.3, fx0=GX-4.0, fx1=GX+3.6; [[fx0,-fz,fx1,-fz],[fx1,-fz,fx1,fz],[fx1,fz,fx0,fz],[fx0,fz,fx0,-fz]].forEach(([a,b,c,d])=>{ [.6,1.25].forEach(h=>L.push([bg([a,.4+h,b],[c,.4+h,d],.05,.05,4),YEL])); const n=Math.max(1,Math.round(Math.hypot(c-a,d-b)/1.8)); for(let k=0;k<=n;k++){ const x=a+(c-a)*k/n,z=b+(d-b)*k/n; L.push([bg([x,.4,z],[x,1.65,z],.06,.06,4),YEL]); } });
  mesh(L);
  // the moving parts each get their own group, pivoted where they turn, so the anim can nod the beam and turn the cranks
  if(A){ const {group,add,merge}=H, gr=(n,x,y,P,par)=>{ const g=group(x,y,0,par); g.name=n; if(P&&P.length) add(merge(P),m.any,-x,-y,0,g); return g; };
    gr('beam',PVX,PVY,Bm); gr('crank',GX,GY,Kc); gr('carrier',0,0,Cb); gr('prod',0,1.5,Rd); gr('bridle',0,PVY+.2,Bc);
    // pitmans: outer turns about the crank pin, mid stretches along the arm, inner undoes the built angle
    const e=R(BT,.15), a=Math.atan2(e[1]-pin[1],e[0]-pin[0]), po=gr('pitman',pin[0],pin[1]); po.rotation.z=a; const mid=group(0,0,0,po); mid.name='pitstretch'; const inn=group(0,0,0,mid); inn.rotation.z=-a; add(merge(Pm),m.any,-pin[0],-pin[1],0,inn); } };

// wellhead: cellar, casing and tubing heads, flow tee with gate valves, stuffing box
const wellhead=(H,{rod=1}={})=>{ const {at,cy,GEO,bb,mesh,PI}=H, L=[], X=WHX, Z=WHZ; bb(L,X-1.3,X+1.3,.0,.42,Z-1.3,Z+1.3,[150,148,142]); bb(L,X-1.0,X+1.0,.42,.46,Z-1.0,Z+1.0,[40,42,44]);
  L.push([at(cy(.42,.42,.6,14),X,.75,Z),[120,130,136]],[at(cy(.52,.52,.18,14),X,1.08,Z),[96,104,110]],[at(cy(.3,.3,.5,12),X,1.4,Z),[120,130,136]]); if(rod) L.push([at(cy(.2,.24,.5,10),X,1.85,Z),[214,170,46]]);
  [[1,0],[0,1]].forEach(([a,b],k)=>{ L.push([at(cy(.16,.16,1.6,10),X+a*.8,1.25,Z+b*.8,b?PI/2:0,0,a?PI/2:0),[176,180,182]],[at(cy(.3,.3,.32,10),X+a*.7,1.25,Z+b*.7,b?PI/2:0,0,a?PI/2:0),[96,104,110]],[at(cy(.28,.28,.08,12),X+a*.7,1.75,Z+b*.7),k?[60,120,70]:[190,48,36]],[at(cy(.05,.05,.4,6),X+a*.7,1.55,Z+b*.7),[60,64,66]]); });
  L.push([at(GEO(.3,.4,.3),X-.55,1.4,Z-.4),[240,240,236]]); mesh(L); };
// horizontal vessel made of shell courses, with dished heads and weld rings
const vessel=(H,L,{x=SPX,y=2.4,z=SPZ,r=1.1,len=5.2,q=[214,216,212]}={})=>{ const {at,cy,shade,PI,THREE}=H, n=5; for(let k=0;k<n;k++) L.push([at(cy(r,r,len/n-.06,18),x-len/2+(k+.5)*len/n,y,z,0,0,PI/2),shade(q,.14)]); for(let k=0;k<=n;k++) L.push([at(cy(r+.04,r+.04,.06,18),x-len/2+k*len/n,y,z,0,0,PI/2),q.map(a=>a*.78)]); [-1,1].forEach(s=>L.push([at(new THREE.SphereGeometry(r,14,8,0,2*PI,0,PI/2).scale(1,.55,1),x+s*len/2,y,z,0,0,-s*PI/2),shade(q,.1)])); };

registerBuilding({ id:'de-oil', name:'German Oil Pump', role:'Pumps crude from a well · 3 × 3 tiles', dist:80, ty:6.8, seed:29,
// in the game the pumpjack nods: the cranks turn a full circle, the pitmans pull the walking beam's tail down and the
// horse head lifts the bridle and polished rod about six metres, then lets them back down. One stroke every three seconds.
anim:{ frames:16, fps:5, run(root,t){ const A=PHI+2*Math.PI*t, P=[GX+Math.cos(A)*CRK,GY+Math.sin(A)*CRK], P0=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK];
  // the tail follows the crank pin up and down (the pitman stays near its length): solve the beam tilt for that tail height
  const ty=rot(BT,.15)[1]+P[1]-P0[1]; let a=-.5,b=1.1; for(let i=0;i<40;i++){ const c=(a+b)/2; if(rot(BT,.15,c)[1]>ty) a=c; else b=c; } const th=(a+b)/2, d=th-TH, lift=RH*d, e=rot(BT,.15,th);
  const g=n=>root.getObjectByName(n); g('beam').rotation.z=d; g('crank').rotation.z=A-PHI; g('carrier').position.y=lift; g('prod').scale.y=(1.9+lift)/1.9; g('bridle').scale.y=(PVY+.2-3.6-lift)/(PVY+.2-3.6);
  const pm=g('pitman'); pm.position.x=P[0]; pm.position.y=P[1]; pm.rotation.z=Math.atan2(e[1]-P[1],e[0]-P[0]); const e0=rot(BT,.15); g('pitstretch').scale.x=Math.hypot(e[0]-P[0],e[1]-P[1])/Math.hypot(e0[0]-P0[0],e0[1]-P0[1]); } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,root,m,cy,at,bg,bb,shade,pick,face,trim,hazard,mesh,GEO,block,silo,lattice,pipe,YEL,RED,drum,tufts}=H, KL=C.KLINKER, CR=C.CREMEF;

  // ---------- pad, pumpjack and wellhead ----------
  { block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); C.wall(face('x',PX1),PZ0,PZ1,.02,.4,'bosse',{h:.4,len:1.3,d1:.1}); C.wall(face('z',PZ1),PX0,PX1,.02,.4,'bosse',{h:.4,len:1.3,d1:.1}); hazard(face('z',PZ1),PX0,PX1,.38,.5,0,.1,0); hazard(face('x',PX1),PZ0,PZ1,.38,.5,0,.1,0);
    { const S=[]; for(let i=0;i<12;i++) for(let j=0;j<4;j++) bb(S,PX0+.05+i*2.33,PX0+2.32+i*2.33,.38,.44,PZ0+.1+j*1.77,PZ0+1.82+j*1.77,shade(pick(C.BETON),.1)); mesh(S); }
    pumpjack(H,{anim:1,q:YQ,q2:Y2,dk:C.STAHL,gb:C.K(C.TANNE,1.15),cw:C.STAHL}); wellhead(H);
    const L=[],n=12,len=BH-BT-1.6; for(let i=0;i<n;i++){ const s=BT+.8+(i+.5)*len/n, p=rot(s,.65); [-1,1].forEach(k=>L.push(at(GEO(len/n-.12,.36,.06),p[0],p[1],k*.45,0,0,TH))); } add(H.merge(L),m.team,-PVX,-PVY,0,root.getObjectByName('beam')); const K=[]; bb(K,PVX-.7,PVX+.7,PVY-1.2,PVY-.95,-.82,.82,[0,0,0]); mesh(K,m.team);
    const P=[],Q=[]; [[PX1-.6,PZ1-.6],[PX0+.6,PZ1-.6]].forEach(([x,z])=>{ P.push([bg([x,.4,z],[x,5.4,z],.1,.08,6),DK]); bb(P,x-.2,x+.5,5.2,5.5,z-.5,z+.5,DK); bb(Q,x-.15,x+.45,5.08,5.2,z-.42,z+.42,LT); }); mesh(P); mesh(Q,m.sign); }

  // ---------- tanks: clinker towers under tiled cones in a clinker yard, catwalk along the sunny side ----------
  { block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); const L=[]; [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX1,BRZ0,BRZ0+.4],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>{ block(a,b,c,d,0,1.5,m.slab); const lx=b-a>d-c,n=Math.round((lx?b-a:d-c)/1.2); for(let i=0;i<n;i++) lx?bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,1.5,1.72,c-.12,d+.12,shade(C.QUADER[2],.1)):bb(L,a-.12,b+.12,1.5,1.72,c+(d-c)*i/n+.02,c+(d-c)*(i+1)/n-.02,shade(C.QUADER[2],.1)); });
    C.wall(face('z',BRZ1),BRX0,BRX1,.02,1.5,'klinker',{}); C.wall(face('x',BRX1),BRZ0,BRZ1,.02,1.5,'klinker',{}); C.wall(flip(face('x',BRX0)),BRZ0,BRZ1,.02,1.5,'klinker',{}); C.wall(flip(face('z',BRZ0)),BRX0,BRX1,.02,1.5,'klinker',{});
    TK.forEach(([x,z])=>{ [[.3,1.2,C.TUFF],[1.2,3.6,KL],[3.6,4.0,CR],[4.0,6.4,KL],[6.4,6.8,CR],[6.8,TKH+.3,KL]].forEach(([a,b,q])=>C.lathe(x,z,a,[[TR+(q===CR?.06:0),0],[TR+(q===CR?.06:0),b-a]],{n:20,cols:q,th:q===CR?.4:.46,v:.2,lap:.05})); C.kragsteine(x,z,TKH-.5,TKH+.3,TR,TR+.35); C.kegel(x,z,TKH+.35,TR+.55,3.7,{mat:'biber',n:22,fine:.85,ball:.62});
      for(let i=0;i<5;i++){ const t=.35+i*.62; if(i===2) continue; L.push([at(GEO(.62,1.5,.2),x+Math.sin(t)*(TR+.02),5.2,z+Math.cos(t)*(TR+.02),0,t,0),shade(CR[1],.06)],[at(GEO(.34,1.1,.2),x+Math.sin(t)*(TR+.08),5.15,z+Math.cos(t)*(TR+.08),0,t,0),shade(H.GLASS[1],.2)]); } });
    { const y=TKH-1.4,z0=TK[0][1]+TR+.12,a=TK[0][0]-1.2,b=TK[2][0]+TR+.2,n=Math.round((b-a)/1.1); for(let i=0;i<n;i++) bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,y-.14,y,z0,z0+1.1,shade([120,126,130],.1)); [.5,1.0].forEach(h=>L.push([bg([a,y+h,z0+1.1],[b,y+h,z0+1.1],.06,.06,4),YEL])); for(let x=a;x<=b+.1;x+=(b-a)/8) L.push([bg([x,y,z0+1.1],[x,y+1,z0+1.1],.06,.06,4),YEL]); [...TK.map(q=>q[0]),b-.2].forEach(x=>L.push([bg([x,y-1.4,z0-.2],[x,y-.1,z0+1.0],.09,.09,4),DK]));
      const lx=b-.7; [lx-.4,lx+.4].forEach(x=>bb(L,x-.05,x+.05,.3,y+.9,z0+1.15,z0+1.25,DK)); for(let yy=.6;yy<y;yy+=.5) bb(L,lx-.4,lx+.4,yy,yy+.08,z0+1.15,z0+1.25,DK); }
    { const G=[]; pipe(G,[[TK[0][0],.9,TK[0][1]+TR+.1],[TK[0][0],.9,BRZ1+.9],[TK[2][0]+2,.9,BRZ1+.9]],.2,C.GELB); TK.slice(1).forEach(([x,z])=>pipe(G,[[x,.9,z+TR+.1],[x,.9,BRZ1+.9]],.2,C.GELB)); mesh(G); } mesh(L); }

  // ---------- separator and heater-treater on the flowline from the well ----------
  { const L=[]; // flowline from the wellhead on short stands, then on a low rack to the vessels
    pipe(L,[[WHX+.8,1.25,WHZ],[WHX+1.6,1.25,WHZ],[WHX+1.6,1.25,PZ0-1.2],[SPX+3,1.25,PZ0-1.2],[SPX+3,1.25,SPZ+1.4]],.16,[30,32,34]); [[WHX+1.6,-2],[WHX+1.6,PZ0-1.2],[SPX+5,PZ0-1.2]].forEach(([x,z])=>bb(L,x-.1,x+.1,0,1.1,z-.4,z+.4,DK));
    // separator: horizontal vessel on saddles, heads, gauge glass, relief valve
    vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110]));
    L.push([bg([SPX+1,3.5,SPZ],[SPX+1,4.4,SPZ],.12,.12,6),[190,48,36]],[at(cy(.2,.2,.4,8),SPX-1,3.6,SPZ),[150,156,160]]); bb(L,SPX-2.2,SPX-2.0,1.6,3.2,SPZ+1.1,SPZ+1.2,[96,160,178]);
    // heater-treater: tall vertical vessel with its fire tube stack and burner box
    silo(HTX,HTZ,1.5,8.1,{y0:.3,q:[208,210,206],rows:5,n:14,dome:1}); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,[150,148,142]);
    L.push([bg([HTX+1,1.8,HTZ+.6],[HTX+2,1.8,HTZ+.6],.36,.36,8),[96,104,110]],[bg([HTX+2,1.8,HTZ+.6],[HTX+2,11.6,HTZ+.6],.22,.22,8),[150,156,160]],[at(cy(.34,.34,.4,8),HTX+2,11.7,HTZ+.6),DK]); bb(L,HTX+1.6,HTX+2.6,.2,1.2,HTZ,HTZ+1.2,[214,170,46]);
    
    // vessel to tanks
    pipe(L,[[SPX-2.6,1.2,SPZ],[SPX-4,1.2,SPZ],[SPX-4,1.2,BRZ1+.9]],.16,PIPE); pipe(L,[[HTX-1.5,1.4,HTZ],[SPX+3.6,1.4,HTZ],[SPX+3.6,1.4,SPZ-.6]],.16,PIPE);
    mesh(L); }

  // ---------- flare stack: guyed, knock-out drum at the foot, pilot and tip ----------
  { const L=[]; bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[150,148,142]); L.push([at(cy(.9,.9,2.6,14),FLX-1.8,1.6,FLZ+1.4,0,0,PI/2),C.GELB]); [-1,1].forEach(o=>bb(L,FLX-1.8+o*.8-.2,FLX-1.8+o*.8+.2,0,.8,FLZ+1,FLZ+1.8,[96,104,110]));
    for(let y=2.4;y<FLH-1;y+=2.4) L.push([at(cy(.36,.36,.2,10),FLX,y,FLZ),[120,126,130]]); for(let i=0;i<10;i++) L.push([at(cy(.34,.34,(FLH-.6)/10,10),FLX,.3+(i+.5)*(FLH-.6)/10,FLZ),i%2?C.SCHWARZ:C.GELB]); L.push([at(cy(.5,.42,1.0,10),FLX,FLH-.1,FLZ),[70,74,78]],[bg([FLX+.5,FLH-3,FLZ],[FLX+.5,FLH+.2,FLZ],.06,.06,4),[150,156,160]]);
    [[2.4,1.4],[-2.2,2.2],[.4,-2.6]].forEach(([a,b])=>{ L.push([bg([FLX,FLH*.7,FLZ],[FLX+a*2.1,.1,FLZ+b*1.4],.035,.035,4),[50,52,54]]); bb(L,FLX+a*2.1-.3,FLX+a*2.1+.3,0,.3,FLZ+b*1.4-.3,FLZ+b*1.4+.3,[150,148,142]); });
    pipe(L,[[FLX-3.1,1.6,FLZ+1.4],[FLX-3.6,1.6,FLZ+1.4],[FLX-3.6,1.6,SPZ+.3],[SPX+2.8,1.6,SPZ+.3]],.12,[214,170,46]);
    mesh(L); add(cy(.4,.4,1.2,10),m.team,FLX,FLH-2.6,FLZ); add(new THREE.SphereGeometry(.22,8,6),m.flame,FLX,FLH+.55,FLZ); }

  // ---------- valve house: clinker with a stepped gable to the sun, steep tiled roof, radio mast ----------
  { const FX=face('x',CHX1),FZ=face('z',CHZ1),L=[],Q=[],zc=(CHZ0+CHZ1)/2, P=[[CHX0+1.4,2.5],[CHX1-1.4,2.5]], RF={kind:'gable',mat:'biber',x0:CHX0,x1:CHX1-.6,z0:CHZ0,z1:CHZ1,y:CHH,h:CHR,over:.45,ax:'x',fine:.8,s:.75,overl:0,verge:0,gable:'klinker',ends:[-1]}; block(CHX0+.05,CHX1-.05,CHZ0+.05,CHZ1-.05,0,CHH,m.slab);
    const d=[[zc-.85,zc+.85,0,2.9]]; C.wall(FX,CHZ0,CHZ1,.02,.6,'tuff',{h:.5,holes:d}); C.wall(FX,CHZ0,CHZ1,.6,CHH,'klinker',{holes:d,bands:[3.7]}); C.portefen(FX,zc,1.2,2.4,{y0:.2,q:C.TANNE,fr:C.QUADER[2],warm:.6}); C.wall(FZ,CHX0,CHX1,.02,.6,'tuff',{h:.5}); C.wall(FZ,CHX0,CHX1,.6,CHH-.05,'klinker',{holes:C.holes(P,1.05,1.6),bands:[3.9]}); C.fenster(FZ,P,1.05,1.6,{rahmen:C.ZIEGEL[2],style:'seg',k:.8,warm:.5}); C.wall(flip(face('x',CHX0)),CHZ0,CHZ1,.02,CHH,'klinker',{}); C.wall(flip(face('z',CHZ0)),CHX0,CHX1,.02,CHH,'klinker',{});
    C.seamroof(RF); C.giebel(FX,CHZ0,CHZ1,CHH,CHH+CHR+1.5,{n:3,t:.6,win:1.1}); trim(FX,CHZ0,CHZ1,CHH+.02,.28); C.gauben(RF,'z+',[-12.1],{t:.14,w:1.6,h:.95,warm:.6}); C.schornstein(CHX0+1.2,CHZ0+1.5,CHH+1.5,CHH+CHR+1.2,{w:.8,d:.8});
    [zc-1.5,zc+1.5].forEach(z=>{ FX.bb(L,z-.12,z+.12,2.7,2.85,0,.5,DK); FX.bb(Q,z-.16,z+.16,2.2,2.7,.25,.55,LT); });
    const mx=CHX0+.6,mz=CHZ0-1.1; lattice(L,[mx,0,mz],[mx,11.5,mz],[1,0,0],[0,0,1],.32,DK,.06); bb(L,mx-.6,mx+.6,0,.3,mz-.6,mz+.6,C.BETON[1]); L.push([at(cy(.6,.6,.2,14),mx+.5,9.9,mz+.3,0,0,PI/2-.3),[226,226,220]],[bg([mx,11.5,mz],[mx,12.6,mz],.05,.03,4),DK]); add(new THREE.SphereGeometry(.2,8,6),m.lamp,mx,12.7,mz);
    mesh(L); mesh(Q,m.sign);
    // cable tray from the shelter to the motor
    const T=[]; for(let z=CHZ0-.4;z>PZ1;z-=1.6) bb(T,CHX1+.5,CHX1+.7,0,.7,z-.1,z+.1,DK); bb(T,CHX1+.3,CHX1+.9,.7,.8,PZ1+.1,CHZ0-.3,[150,156,160]); bb(T,CHX1+.3,-11.6,.7,.8,PZ1-.4,PZ1+.1,[150,156,160]); mesh(T); }

  // ---------- props: rod and pipe rack, drums, spare sucker rods ----------
  { const P=[]; for(let i=0;i<6;i++) P.push([bg([-6.6,.5+(i>>1)*.22,6.6+(i%2)*.24],[4.6,.5+(i>>1)*.22,6.6+(i%2)*.24],.08,.08,6),[150,154,156]]); [-5.6,-.6,3.6].forEach(x=>{ bb(P,x-.15,x+.15,0,1.3,6.2,7.4,[70,80,88]); bb(P,x-.15,x+.15,0,.4,6.0,7.6,YEL); });
    for(let i=0;i<5;i++) P.push([bg([-6.4,.3+(i%3)*.5,9.4+(i>>1)*.5],[1.2,.3+(i%3)*.5,9.4+(i>>1)*.5],.24,.24,10),shade([60,104,64],.3)]); [-5.4,-.4].forEach(x=>bb(P,x-.2,x+.2,0,.3,9,10.8,[96,80,64]));
    drum(P,PX1+.4,PZ1+1.6,RED); drum(P,PX1+1.9,PZ1+1.4,C.MOOS); drum(P,PX1+1.2,PZ1+2.8,RED); mesh(P); }
  tufts([[-15.6,4],[15.2,3.6],[3.8,-7],[-4,12.4],[15.8,-14]]);
} });
}
