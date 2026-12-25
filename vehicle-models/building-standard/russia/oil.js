// Russian oil pump (ru-oil), 3 × 3 tiles: the same plan and the same moving pumpjack as `oil`. Kept: nodding pumpjack on its pad, wellhead under
// the bridle, tank battery with catwalk behind it, separator, heater-treater, guyed flare stack, crew hut with radio mast, pipe racks.
// Russian: pumpjack in Soviet machine blue with a red-and-white horse head and red counterweights, the post, motor and wellhead boarded in against
// the frost as in Siberia, silver tanks with a wide red band and НЕФТЬ in red letters over them, a banded flare stack, a log crew house
// with a green tin roof, carved white windows and a tin stove pipe.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PVX=3.0, PVY=12.2, TH=-.12;                     // walking beam pivot on the samson post, beam tilt (head down)
const BT=-8.8, BH=8.0, RH=9.6;                        // beam tail and head ends from the pivot, horse head radius
const WHX=PVX+RH, WHZ=0;                              // the wellhead sits under the bridle
const GX=-7.6, GY=5.0, CRK=2.8, PHI=1.2, CZ=2.0;    // gearbox crankshaft, crank radius and angle, crank planes
const PX0=-13.2, PX1=WHX+2.2, PZ0=-3.6, PZ1=3.6;      // concrete pad under the unit
const TK=[[-12.6,-10.8],[-7,-10.8],[-1.4,-10.8]], TR=2.5, TKH=8.6;   // tank battery
const BRX0=-15.6, BRX1=1.6, BRZ0=-14.0, BRZ1=-7.6;    // containment wall round the tanks
const SPX=7.8, SPZ=-10.2, HTX=12.2, HTZ=-11.6;        // separator (horizontal) and heater-treater (vertical)
const FLX=12.6, FLZ=-4.6, FLH=17.5;                   // flare stack
const CHX0=-13.8, CHX1=-7.9, CHZ0=6.5, CHZ1=11, CHH=4.2;     // log crew house
const YQ=[58,122,158], Y2=[46,102,136], HR=[186,52,40], HW=[232,230,222], PINE=[[176,132,84],[162,119,74],[188,144,95],[152,110,68]], BPINE=[[74,56,42],[56,46,38],[96,72,50],[44,38,34]], ST=[[64,76,86],[56,68,78],[72,84,94]], W=[214,220,222], DK=[52,60,66], LT=[255,226,160];
const TQ=[[200,206,208],[190,196,199],[209,214,215]], SOOT=[[70,68,66],[58,56,54],[84,80,76],[96,92,88]], PIPE=[176,180,182];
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
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2; Bm.push([at(GEO(RH-ri,RH*Math.abs(a1-a0)/n-.06,1.4),PVX+Math.cos(a+t)*rr,PVY+Math.sin(a+t)*rr,0,0,0,a+t),shade((i>>1)%2?HW:HR,.1)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n; Bm.push([at(GEO(.3,RH*Math.abs(a1-a0)/n+.04,1.2),PVX+Math.cos(a+t)*(RH+.12),PVY+Math.sin(a+t)*(RH+.12),0,0,0,a+t),[44,46,48]]); }
    [.72,.0,-.72].forEach((dz,j)=>{ for(let i=1;i<n;i+=3){ const a=a0+(a1-a0)*i/n; Bm.push([at(GEO(.9,.09,.06),PVX+Math.cos(a+t)*(RH-.6),PVY+Math.sin(a+t)*(RH-.6),dz?dz:.74,0,0,a+t),[128,130,130]]); } });
    // bridle, carrier bar, polished rod down into the stuffing box
    if(o.bridle!==0){ [-.24,.24].forEach(dz=>Bc.push([bg([WHX+.05,PVY+.2,dz],[WHX+.05,3.6,dz],.05,.05,4),[34,34,36]])); bb(Cb,WHX-.3,WHX+.4,3.4,3.65,-.5,.5,dk); Rd.push([bg([WHX+.05,3.4,0],[WHX+.05,1.5,0],.07,.07,6),[214,218,220]]); }
    // walkway and rail along the top of the beam toward the head
    for(let i=0;i<8;i++){ const p=R(.6+i*.8,1.2); Bm.push([at(GEO(.7,.08,.6),p[0],p[1],0,0,0,t),[120,126,130]]); } }
  // gearbox on its pedestal, cranks with counterweights, pitman arms up to the equalizer
  const GB=o.gb||[92,104,110]; bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+1.5,2.4,GY+.75,-1.0,1.0,GB); bb(L,GX-1.5,GX+1.6,GY+.75,GY+.95,-1.1,1.1,GB.map(a=>a*.8)); for(let i=0;i<4;i++) bb(L,GX-1.3+i*.85,GX-1.12+i*.85,2.5,GY+.7,1.0,1.1,GB.map(a=>a*1.15));
  L.push([at(cy(.36,.36,2*CZ+.4,12),GX,GY,0,PI/2),[150,156,160]],[at(cy(.95,.95,.35,18),GX-1.9,2.9,1.32,PI/2),[60,64,66]]);
  const pin=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK]; [-CZ,CZ].forEach(z=>{ Kc.push([at(GEO(CRK+1.6,.8,.32),(GX+pin[0])/2-Math.cos(PHI)*.6,(GY+pin[1])/2-Math.sin(PHI)*.6,z,0,0,PHI),shade(q,.06)]);
    // counterweights: two heavy blocks on the long end of each crank, striped edge
    [1.0,1.75].forEach((k,j)=>{ const x=GX-Math.cos(PHI)*k*1.2, y=GY-Math.sin(PHI)*k*1.2; const zc=z-(z>0?.44:-.44); Kc.push([at(GEO(1.5,2.3,.55),x,y,zc,0,0,PHI),shade(o.cw||HR,.08)]); Kc.push([at(GEO(.14,2.35,.6),x+Math.cos(PHI)*.76,y+Math.sin(PHI)*.76,zc,0,0,PHI),[226,226,220]]); });
    const e=R(BT,.15), zp=z+(z>0?.36:-.36); if(o.beam!==0) Pm.push([bg([pin[0],pin[1],zp],[e[0],e[1],zp],.2,.2,6),shade(q2,.06)]); Kc.push([at(cy(.22,.22,.9,10),pin[0],pin[1],z,PI/2),[40,42,44]]); });
  if(o.beam!==0){ const e=R(BT,.15); Bm.push([at(cy(.2,.2,2*CZ+1.1,8),e[0],e[1],0,PI/2),dk]); }
  // prime mover: motor on a slide base with the belt guard up to the gearbox sheave
  bb(L,-12.6,-9.6,1.0,1.4,-1.3,1.3,dk); L.push([at(cy(.85,.85,2.2,14),-11.2,2.35,0,0,0,PI/2),[60,96,140]]); for(let i=0;i<6;i++) L.push([at(cy(.9,.9,.08,14),-11.9+i*.28,2.35,0,0,0,PI/2),[48,80,120]]); bb(L,-12.4,-12.2,1.4,3.0,-.7,.7,[48,80,120]);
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
// a tank shell cut to a ragged height per plate column (for the wrecks and the half-built shells)
const shell=(H,x,z,cut,{cols=TQ,y0=.3,rows=5,n=16,h=TKH}={})=>{ const {mesh,at,GEO,shade,pick,PI,add,cy,m}=H, L=[], e=h/rows; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=Math.max(0,Math.min(h,cut(i))); for(let j=0;j<rows;j++){ const a=y0+j*e, b=Math.min(y0+top,a+e)-.05; if(b-a<.2) continue; L.push([at(GEO(2*TR*Math.tan(PI/n)-.05,b-a,.22),x+Math.sin(t)*TR,(a+b)/2,z+Math.cos(t)*TR,0,t,0),shade(pick(cols),.3)]); } } mesh(L); const lo=Math.max(.4,Math.min(...Array.from({length:n},(_,i)=>cut(i)))); add(cy(TR-.05,TR-.05,lo,n),m.black,x,y0+lo/2,z); };
// the horse head lying on the ground: arc plates flat at height y, turned by ry about the vertical
const headFlat=(H,cx,cz,ry,{q=HR,q2=HW,y=.62}={})=>{ const {at,GEO,shade,mesh}=H, L=[], a0=.36,a1=-.52,n=10; for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2, lx=Math.cos(a)*rr-RH+1.4, lz=Math.sin(a)*rr; L.push([at(GEO(RH-ri,1.2,RH*Math.abs(a1-a0)/n-.06),cx+lx*Math.cos(ry)+lz*Math.sin(ry),y,cz-lx*Math.sin(ry)+lz*Math.cos(ry),0,ry-a,0),shade((i>>1)%2?q2:q,.12)]); } mesh(L); };

// roofs and boarded housings, one set of numbers for every state
const HOUSE=C=>({x0:CHX0,x1:CHX1,z0:CHZ0,z1:CHZ1,y:CHH,h:2.7,over:.6,kind:'gable',ax:'x',cols:C.GREEN,gcols:C.BLUEB,carved:1,tw:.8,th:3,s:.7});
const POSTB={x0:PVX-2.7,x1:PVX+2.7,z0:-1.9,z1:1.9,y:3.5}, MOTB={x0:-13.1,x1:-11.2,z0:-1.7,z1:1.7,y:3.7}, WELB={x0:WHX-1.55,x1:WHX+1.55,z0:-1.5,z1:1.5,y:2.15};
const POSTR=C=>({...POSTB,h:1.0,run:1.0,kind:'skirt',deck:0,over:.35,cols:C.GREEN,tw:.6,th:1.4,s:.6,band:0,snow:0}), MOTR=C=>({...MOTB,h:1.1,over:.2,kind:'gable',ax:'z',cols:C.GREEN,gcols:PINE,tw:.6,th:1.4,s:.6,band:0,snow:0});
const WELR=C=>({...WELB,h:.75,run:.95,kind:'skirt',over:.3,cols:C.GREEN,tw:.6,th:1.4,s:.5,band:0,snow:0});
// four plank walls round a box; o.top cuts them ragged for the wreck, o.cols the timber
const planks=(H,C,b,{y0=.4,cols=PINE,top=null,holes=[],solid=1}={})=>{ const {face,bx,m,mesh}=H, L=[]; if(solid) bx(b.x0+.12,b.x1-.12,y0,b.y-.05,b.z0+.12,b.z1-.12,m.slab); [[face('x',b.x1),b.z0,b.z1,holes],[C.flip(face('x',b.x0)),b.z0,b.z1,[]],[face('z',b.z1),b.x0,b.x1,[]],[C.flip(face('z',b.z0)),b.x0,b.x1,[]]].forEach(([F,s,e,h])=>{ C.boards(F,s,e,y0,b.y,{cols,vert:1,w:.4,holes:h,top}); [y0+.35,b.y-.4].forEach(y=>{ if(!top) F.bb(L,s,e,y-.11,y+.11,.14,.22,[128,92,58]); }); }); if(L.length) mesh(L); };
// wide painted band round a tank
const ring=(H,x,z,r,y0,y1,q,n=16)=>{ const {GEO,at,PI,shade,mesh}=H,L=[]; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,y1-y0,.24),x+Math.sin(t)*r,(y0+y1)/2,z+Math.cos(t)*r,0,t,0),shade(q,.2)]); } mesh(L); };
// red and white flare riser up to a height
const riser=(L,H,x,z,y0,y1,r)=>{ const {at,cy,shade}=H,n=Math.round((y1-y0)/1.75),e=(y1-y0)/n; for(let i=0;i<n;i++) L.push([at(cy(r,r,e-.04,12),x,y0+(i+.5)*e,z),shade(i%2?HW:HR,.12)]); };
// log walls of the crew house. h = how high they stand, win 0 leaves the openings bare
const house=(H,C,{h=CHH,win=1}={})=>{ const {face,block,m,bx,mesh,pdoor}=H, X=face('x',CHX1), Z=face('z',CHZ1), zc=(CHZ0+CHZ1)/2, WZ=C.spread(CHX0+.5,CHX1-.5,2).map(s=>[s,2.55]), DO=[CHZ0+.55,CHZ0+2.05,.4,2.9], WX=[[CHZ1-1.25,2.5]];
  block(CHX0+.1,CHX1-.1,CHZ0+.1,CHZ1-.1,.35,h,m.slab); C.logs(X,CHZ0,CHZ1,.35,h,{cols:C.LOG,holes:[DO,...C.holes(WX,1.1,1.5)]}); C.logs(Z,CHX0,CHX1,.35,h,{cols:C.LOG,holes:C.holes(WZ,1.2,1.5)}); C.logs(C.flip(face('x',CHX0)),CHZ0,CHZ1,.35,h,{}); C.logs(C.flip(face('z',CHZ0)),CHX0,CHX1,.35,h,{});
  [[CHX0,CHZ0,-1,-1],[CHX1,CHZ0,1,-1],[CHX0,CHZ1,-1,1],[CHX1,CHZ1,1,1]].forEach(([x,z,a,b])=>C.logcorner(x,z,.35,h,a,b,{o:.4}));
  if(win){ C.windows(X,WX,1.1,1.5,{style:'carved',k:.72,nx:2,ny:2,warm:.4}); C.windows(Z,WZ,1.2,1.5,{style:'carved',k:.72,nx:2,ny:2,warm:.4}); C.doors(X,CHZ0+1.3,1.3,2.4,{y0:.45,n:1,q:[58,104,128]}); } };

registerBuilding({ id:'ru-oil', name:'Russian Oil Pump', role:'Pumps crude from a well · 3 × 3 tiles', dist:80, ty:6.8, seed:29,
// in the game the pumpjack nods: the cranks turn a full circle, the pitmans pull the walking beam's tail down and the
// horse head lifts the bridle and polished rod about six metres, then lets them back down. One stroke every three seconds.
anim:{ frames:16, fps:5, run(root,t){ const A=PHI+2*Math.PI*t, P=[GX+Math.cos(A)*CRK,GY+Math.sin(A)*CRK], P0=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK];
  // the tail follows the crank pin up and down (the pitman stays near its length): solve the beam tilt for that tail height
  const ty=rot(BT,.15)[1]+P[1]-P0[1]; let a=-.5,b=1.1; for(let i=0;i<40;i++){ const c=(a+b)/2; if(rot(BT,.15,c)[1]>ty) a=c; else b=c; } const th=(a+b)/2, d=th-TH, lift=RH*d, e=rot(BT,.15,th);
  const g=n=>root.getObjectByName(n); g('beam').rotation.z=d; g('crank').rotation.z=A-PHI; g('carrier').position.y=lift; g('prod').scale.y=(1.9+lift)/1.9; g('bridle').scale.y=(PVY+.2-3.6-lift)/(PVY+.2-3.6);
  const pm=g('pitman'); pm.position.x=P[0]; pm.position.y=P[1]; pm.rotation.z=Math.atan2(e[1]-P[1],e[0]-P[0]); const e0=rot(BT,.15); g('pitstretch').scale.x=Math.hypot(e[0]-P[0],e[1]-P[1])/Math.hypot(e0[0]-P0[0],e0[1]-P0[1]); } },

build(H){
  const C=RU(H), {skin,CONC,CLAD,THREE,add,extrude,frustum,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,silo,lattice,pipe,YEL,RED,BLU,c8,drum,tufts,pdoor}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)}), panels={tw:2.3,th:.4,cols:CONC,mt:m.any};

  // ---------- pad, pumpjack and wellhead ----------
  { block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); skin(face('x',PX1),PZ0+.1,PZ1-.1,.02,.4,panels); skin(face('z',PZ1),PX0+.1,PX1-.1,.02,.4,panels);
    pumpjack(H,{anim:1}); wellhead(H);
    planks(H,C,POSTB,{solid:0,holes:[[-.55,.55,1.7,2.7]]}); C.windows(face('x',POSTB.x1),[[0,2.2]],1,.9,{style:'plain',k:.6,nx:2,ny:1,warm:.3}); C.seamroof(POSTR(C)); planks(H,C,MOTB); C.seamroof(MOTR(C)); planks(H,C,WELB); C.seamroof(WELR(C));
    // team band along the side of the walking beam and on the samson saddle
    const L=[],n=12,len=BH-BT-1.6; for(let i=0;i<n;i++){ const s=BT+.8+(i+.5)*len/n, p=rot(s,.65); [-1,1].forEach(k=>L.push(at(GEO(len/n-.12,.36,.06),p[0],p[1],k*.45,0,0,TH))); } add(H.merge(L),m.team,-PVX,-PVY,0,root.getObjectByName('beam'));
    const K=[]; bb(K,PVX-.7,PVX+.7,PVY-1.2,PVY-.95,-.82,.82,[0,0,0]); mesh(K,m.team);
    // pad details: anchor bolts, a drip tray, pad lamp post and sign
    const P=[],Q=[]; [[PX1-.6,PZ1-.6],[PX0+.6,PZ1-.6]].forEach(([x,z])=>{ P.push([bg([x,.4,z],[x,5.4,z],.1,.08,6),[196,204,208]]); bb(P,x-.2,x+.5,5.2,5.5,z-.5,z+.5,DK); bb(Q,x-.15,x+.45,5.08,5.2,z-.42,z+.42,LT); });
    bb(P,PX1-1.6,PX1-.4,.4,2.2,PZ1-.3,PZ1-.2,[196,204,208]); bb(P,PX1-2.0,PX1,2.2,3.3,PZ1-.32,PZ1-.18,[30,36,40]); [[0,.3],[.4,.7],[.8,1.1]].forEach(([a,b])=>bb(Q,PX1-1.7+a,PX1-1.7+b,2.4,3.1,PZ1-.18,PZ1-.12,[232,196,112]));
    mesh(P); mesh(Q,m.sign); hazard(face('z',PZ1),PX0,PX1,.38,.46,0,.06,0); }

  // ---------- tank battery inside its concrete wall, catwalk across the tops, stair down ----------
  { const F=face('z',BRZ1),FX=face('x',BRX1); block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX1,BRZ0,BRZ0+.4],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,1.3,m.slab)); skin(F,BRX0+.1,BRX1-.1,.05,1.3,{...panels,th:1.3}); skin(FX,BRZ0+.1,BRZ1-.1,.05,1.3,{...panels,th:1.3});
    TK.forEach(([x,z])=>{ silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:.5}); ring(H,x,z,TR+.09,7.15,8.7,HR); });
    C.roofsign(face('z',TK[0][1]+.75),TK[1][0],TKH+.55,'НЕФТЬ',{size:2,back:.35,foot:1.0});
    const L=[],y=TKH+.6; bb(L,TK[0][0]-1.2,TK[2][0]+1.2,y-.15,y,TK[0][1]-.6,TK[0][1]+.6,[120,126,130]); [-.62,.62].forEach(o=>{ L.push([bg([TK[0][0]-1.2,y+1.05,TK[0][1]+o],[TK[2][0]+1.2,y+1.05,TK[0][1]+o],.05,.05,4),YEL]); for(let x=TK[0][0]-1.2;x<=TK[2][0]+1.3;x+=1.8) L.push([bg([x,y,TK[0][1]+o],[x,y+1.05,TK[0][1]+o],.05,.05,4),YEL]); });
    // caged ladder up the sunny end tank to the catwalk, with a landing rail
    { const lx=TK[2][0]+TR+.35,lz=TK[2][1]; for(let yy=.6;yy<y;yy+=.5) bb(L,lx,lx+.12,yy,yy+.08,lz-.4,lz+.4,DK); [lz-.42,lz+.42].forEach(zz=>bb(L,lx,lx+.1,.3,y+1.1,zz-.05,zz+.05,DK)); for(let yy=2.6;yy<y+1;yy+=1.2){ L.push([bg([lx+.05,yy,lz-.45],[lx+.9,yy,lz-.45],.04,.04,4),YEL],[bg([lx+.9,yy,lz-.45],[lx+.9,yy,lz+.45],.04,.04,4),YEL],[bg([lx+.9,yy,lz+.45],[lx+.05,yy,lz+.45],.04,.04,4),YEL]); } [[lz-.45],[lz+.45]].forEach(([zz])=>L.push([bg([lx+.9,2.6,zz],[lx+.9,y+1.0,zz],.04,.04,4),YEL])); bb(L,TK[2][0]+1.2,lx,y-.15,y,lz-.6,lz+.6,[120,126,130]); }
    // thief hatches, vents, level gauges and the load line to the truck stand
    TK.forEach(([x,z])=>{ L.push([at(cy(.35,.35,.5,10),x-1,TKH+.6,z),[150,156,160]],[bg([x+1,TKH+.3,z-.8],[x+1,TKH+1.6,z-.8],.12,.12,6),[150,156,160]],[at(cy(.22,.22,.3,8),x+1,TKH+1.7,z-.8),DK]); bb(L,x+TR*.7,x+TR*.7+.14,.8,TKH-.4,z+TR*.7,z+TR*.7+.14,[60,64,66]); });
    const G=[]; pipe(G,[[TK[0][0],.9,TK[0][1]+TR+.1],[TK[0][0],.9,BRZ1+.9],[TK[2][0]+2,.9,BRZ1+.9]],.18,PIPE); TK.slice(1).forEach(([x,z])=>pipe(G,[[x,.9,z+TR+.1],[x,.9,BRZ1+.9]],.18,PIPE)); mesh(G);
    mesh(L); }

  // ---------- separator and heater-treater on the flowline from the well ----------
  { const L=[]; // flowline from the wellhead on short stands, then on a low rack to the vessels
    pipe(L,[[WHX+.8,1.25,WHZ],[WHX+1.6,1.25,WHZ],[WHX+1.6,1.25,PZ0-1.2],[SPX+3,1.25,PZ0-1.2],[SPX+3,1.25,SPZ+1.4]],.16,[30,32,34]); [[WHX+1.6,-2],[WHX+1.6,PZ0-1.2],[SPX+5,PZ0-1.2]].forEach(([x,z])=>bb(L,x-.1,x+.1,0,1.1,z-.4,z+.4,DK));
    // separator: horizontal vessel on saddles, heads, gauge glass, relief valve
    vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110]));
    L.push([bg([SPX+1,3.5,SPZ],[SPX+1,4.4,SPZ],.12,.12,6),[190,48,36]],[at(cy(.2,.2,.4,8),SPX-1,3.6,SPZ),[150,156,160]]); bb(L,SPX-2.2,SPX-2.0,1.6,3.2,SPZ+1.1,SPZ+1.2,[96,160,178]);
    // heater-treater: tall vertical vessel with its fire tube stack and burner box
    silo(HTX,HTZ,1.5,8.1,{y0:.3,q:TQ[0],rows:5,n:14,dome:1}); ring(H,HTX,HTZ,1.6,5.3,6.6,HR,14); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,[150,148,142]);
    L.push([bg([HTX+1,1.8,HTZ+.6],[HTX+2,1.8,HTZ+.6],.36,.36,8),[96,104,110]],[bg([HTX+2,1.8,HTZ+.6],[HTX+2,11.6,HTZ+.6],.22,.22,8),[150,156,160]],[at(cy(.34,.34,.4,8),HTX+2,11.7,HTZ+.6),DK]); bb(L,HTX+1.6,HTX+2.6,.2,1.2,HTZ,HTZ+1.2,[214,170,46]);
    
    // vessel to tanks
    pipe(L,[[SPX-2.6,1.2,SPZ],[SPX-4,1.2,SPZ],[SPX-4,1.2,BRZ1+.9]],.16,PIPE); pipe(L,[[HTX-1.5,1.4,HTZ],[SPX+3.6,1.4,HTZ],[SPX+3.6,1.4,SPZ-.6]],.16,PIPE);
    mesh(L); }

  // ---------- flare stack: guyed, knock-out drum at the foot, pilot and tip ----------
  { const L=[]; bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[150,148,142]); L.push([at(cy(.9,.9,2.6,14),FLX-1.8,1.6,FLZ+1.4,0,0,PI/2),[206,208,204]]); [-1,1].forEach(o=>bb(L,FLX-1.8+o*.8-.2,FLX-1.8+o*.8+.2,0,.8,FLZ+1,FLZ+1.8,[96,104,110]));
    riser(L,H,FLX,FLZ,.3,FLH-.3,.36); L.push([at(cy(.5,.42,1.0,10),FLX,FLH-.1,FLZ),[70,74,78]],[bg([FLX+.5,FLH-3,FLZ],[FLX+.5,FLH+.2,FLZ],.06,.06,4),[150,156,160]]);
    [[2.4,1.4],[-2.2,2.2],[.4,-2.6]].forEach(([a,b])=>{ L.push([bg([FLX,FLH*.7,FLZ],[FLX+a*2.1,.1,FLZ+b*1.4],.035,.035,4),[50,52,54]]); bb(L,FLX+a*2.1-.3,FLX+a*2.1+.3,0,.3,FLZ+b*1.4-.3,FLZ+b*1.4+.3,[150,148,142]); });
    pipe(L,[[FLX-3.1,1.6,FLZ+1.4],[FLX-3.6,1.6,FLZ+1.4],[FLX-3.6,1.6,SPZ+.3],[SPX+2.8,1.6,SPZ+.3]],.12,[214,170,46]);
    mesh(L); add(cy(.46,.46,1.2,10),m.team,FLX,FLH-2.6,FLZ); add(new THREE.SphereGeometry(.22,8,6),m.flame,FLX,FLH+.55,FLZ); }

  // ---------- log crew house: carved windows, green tin roof with a stove pipe, radio mast, loudspeaker lamp ----------
  { const FX=face('x',CHX1),FZ=face('z',CHZ1),L=[],Q=[]; block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.slab); house(H,C); C.seamroof(HOUSE(C));
    // stove pipe with a tin hood, door lamp, step
    { const x=CHX0+1.7,z=CHZ0+1.3; L.push([at(cy(.26,.26,3.2,10),x,CHH+2.4,z),[150,156,160]],[at(cy(.31,.31,.1,10),x,CHH+3.2,z),[110,116,120]],[at(new THREE.ConeGeometry(.5,.4,10),x,CHH+4.25,z),[110,118,124]],[at(cy(.05,.05,.5,5),x,CHH+4.0,z),[70,74,78]]); }
    FX.bb(L,CHZ0+.4,CHZ0+2.2,0,.38,.2,1.1,[150,148,142]); FX.bb(L,CHZ0+.95,CHZ0+1.65,3.35,3.5,.1,.7,DK); FX.bb(Q,CHZ0+1.0,CHZ0+1.6,3.25,3.35,.15,.65,LT);
    const mx=CHX0+.6,mz=CHZ0-1.3; lattice(L,[mx,0,mz],[mx,11.5,mz],[1,0,0],[0,0,1],.32,[196,200,202],.06); bb(L,mx-.6,mx+.6,0,.3,mz-.6,mz+.6,[150,148,142]); [2,5,8].forEach(y=>bb(L,mx-.4,mx+.4,y,y+1.4,mz-.4,mz-.3,HR)); L.push([at(cy(.6,.6,.2,14),mx+.5,9.6,mz+.3,0,0,PI/2-.3),[226,226,220]],[bg([mx,11.5,mz],[mx,12.6,mz],.05,.03,4),[60,64,66]]); add(new THREE.SphereGeometry(.2,8,6),m.lamp,mx,12.7,mz);
    mesh(L); mesh(Q,m.sign); }
    // cable tray from the shelter to the motor
  { const T=[]; bb(T,-11.6,-11.0,.7,.8,PZ1-.3,CHZ0-.3,[150,156,160]); [CHZ0-.7,PZ1+.4].forEach(z=>bb(T,-11.4,-11.2,0,.7,z-.1,z+.1,DK)); mesh(T); }

  // ---------- props: rod and pipe rack, drums, spare sucker rods ----------
  { const P=[]; for(let i=0;i<6;i++) P.push([bg([-6.6,.5+(i>>1)*.22,6.6+(i%2)*.24],[4.6,.5+(i>>1)*.22,6.6+(i%2)*.24],.08,.08,6),[150,154,156]]); [-5.6,-.6,3.6].forEach(x=>{ bb(P,x-.15,x+.15,0,1.3,6.2,7.4,[70,80,88]); bb(P,x-.15,x+.15,0,.4,6.0,7.6,YEL); });
    for(let i=0;i<5;i++) P.push([bg([-6.4,.3+(i%3)*.5,9.4+(i>>1)*.5],[1.2,.3+(i%3)*.5,9.4+(i>>1)*.5],.24,.24,10),shade([60,104,64],.3)]); [-5.4,-.4].forEach(x=>bb(P,x-.2,x+.2,0,.3,9,10.8,[96,80,64]));
    drum(P,PX1+.6,PZ1+1.6,RED); drum(P,PX1+1.9,PZ1+1.4,BLU); drum(P,PX1+1.2,PZ1+2.8,RED); mesh(P); }
  tufts([[-15.6,4],[15.2,3.6],[3.8,-7],[-4,12.4],[15.8,-14]]);
},
// 1: pad poured round the drilled well, skid laid, the walking beam and gearbox waiting on cribbing, tank berm footing
build1(H){
  const {m,block,face,skin,CONC,siteboard,mesh,bb,bg,at,cy,GEO,shade,pick,PRIMER,YEL,PI}=H, panels={tw:2.3,th:.4,cols:CONC,mt:m.any};
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); skin(face('x',PX1),PZ0+.1,PZ1-.1,.02,.4,panels); skin(face('z',PZ1),PX0+.1,PX1-.1,.02,.4,panels); wellhead(H,{rod:0});
  const L=[],dk=[60,64,66]; [-1.3,1.3].forEach(z=>{ bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk); bb(L,-12.4,PVX+3.2,.95,1.08,z-.42,z+.42,dk); });
  // beam on cribbing beside the pad, gearbox crate, samson legs in a bundle
  [-6,0,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[150,112,68])); bb(L,-8.4,8.4,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-7.8+i*2,-7.66+i*2,.5,1.48,5.9,6.7,Y2);
  bb(L,-12.6,-9.4,0,.3,5.4,8.0,[150,112,68]); bb(L,-12.4,-9.6,.3,2.5,5.6,7.8,[84,94,102]); for(let i=0;i<6;i++) L.push([bg([-6+i*.0,.4+(i>>1)*.42,9.2+(i%2)*.5],[6,.4+(i>>1)*.42,9.2+(i%2)*.5],.2,.2,6),shade(YQ,.1)]); [-4,4].forEach(x=>bb(L,x-.2,x+.2,0,.25,8.8,10.4,[150,112,68]));
  block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,.9,m.slab));
  block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.slab); for(let k=0;k<6;k++) bb(L,-12,-4,.3+k*.3,.55+k*.3,-11.4,-9.6,shade([200,196,186],.15));
  [[PX1+.4,PZ1+.4],[PX0-.4,PZ1+.4],[PX1+.4,PZ0-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(10.6,7.2,0);
},

// 2: samson post up, gearbox and cranks set, the beam still on the ground; tank shells rising ring by ring
build2(H){
  const C=RU(H), {m,block,face,skin,CONC,siteboard,mesh,bb,bg,shade,pick,YEL,flat,steelframe,scaffold}=H, panels={tw:2.3,th:.4,cols:CONC,mt:m.any};
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); skin(face('x',PX1),PZ0+.1,PZ1-.1,.02,.4,panels); skin(face('z',PZ1),PX0+.1,PX1-.1,.02,.4,panels); wellhead(H,{rod:0}); pumpjack(H,{beam:0});
  const L=[]; [-6,0,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[150,112,68])); bb(L,-8.4,8.4,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-7.8+i*2,-7.66+i*2,.5,1.48,5.9,6.7,Y2); mesh(L);
  block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX1,BRZ0,BRZ0+.4],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,1.3,m.slab));
  shell(H,TK[0][0],TK[0][1],()=>TKH); shell(H,TK[1][0],TK[1][1],()=>TKH*.6); shell(H,TK[2][0],TK[2][1],()=>TKH*.2);
  scaffold(face('z',BRZ1-.2),TK[0][0]-2,TK[1][0]+2,TKH-1,.2);
  block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.slab); house(H,C,{h:2.6,win:0}); C.roofframe(HOUSE(C)); planks(H,C,MOTB); C.roofframe(MOTR(C)); { const P=[]; [[POSTB.x0,-1.9],[POSTB.x1,-1.9],[POSTB.x0,1.9],[POSTB.x1,1.9],[CHX0+.3,CHZ0+.3],[CHX1-.3,CHZ0+.3],[CHX0+.3,CHZ1-.3],[CHX1-.3,CHZ1-.3]].forEach(([x,z],i)=>bb(P,x-.14,x+.14,i<4?.4:2.5,i<4?3.5:CHH,z-.14,z+.14,[188,144,95])); mesh(P); }
  siteboard(10.6,7.2,0);
},

// 3: beam up and the horse head going on, tanks closed with the catwalk half laid, vessels and flare set, shelter clad
build3(H){
  const C=RU(H), {m,block,face,skin,CONC,siteboard,mesh,bb,bg,at,cy,GEO,shade,pick,YEL,flat,silo,scaffold,glaze,trim,add,THREE,PI}=H, panels={tw:2.3,th:.4,cols:CONC,mt:m.any};
  block(PX0,PX1,PZ0,PZ1,0,.4,m.slab); skin(face('x',PX1),PZ0+.1,PZ1-.1,.02,.4,panels); skin(face('z',PZ1),PX0+.1,PX1-.1,.02,.4,panels); wellhead(H,{rod:0}); pumpjack(H,{bridle:0,noHead:1});
  block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX1,BRZ0,BRZ0+.4],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,1.3,m.slab)); skin(face('z',BRZ1),BRX0+.1,BRX1-.1,.05,1.3,{...panels,th:1.3});
  TK.forEach(([x,z],k)=>k<2?(silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:.5}),k<1&&ring(H,x,z,TR+.09,7.15,8.7,HR)):shell(H,x,z,()=>TKH));
  const L=[],y=TKH+.6; bb(L,TK[0][0]-1.2,TK[1][0]+1.2,y-.15,y,TK[0][1]-.6,TK[0][1]+.6,[120,126,130]);
  vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110])); silo(HTX,HTZ,1.5,8.1,{y0:.3,q:TQ[0],rows:5,n:14,dome:0}); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,[150,148,142]);
  bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[150,148,142]); riser(L,H,FLX,FLZ,.3,FLH*.7,.36);
  // the horse head on cribbing, waiting for the crane
  [8,12].forEach(x=>bb(L,x-.4,x+.4,0,.3,4.6,7.6,[150,112,68])); mesh(L); headFlat(H,11.4,6.1,0,{y:.9});
  block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.slab); house(H,C); C.roofframe({...HOUSE(C),part:.55}); planks(H,C,MOTB); C.seamroof(MOTR(C)); planks(H,C,POSTB,{solid:0}); C.roofframe(POSTR(C));
  siteboard(10.6,9.6,0);
},

// 1: hit hard: the walking beam has come down across the pad, horse head torn off, one tank burst, flare bent over
destroyed1(H){
  const C=RU(H), {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,cy,GEO,shade,pick,PI,add,THREE,trim,steelframe}=H, dk=[44,44,42];
  scorch(-15,17,-14,12); block(PX0,PX1,PZ0,PZ1,0,.4,m.deck); wellhead(H,{rod:0}); pumpjack(H,{beam:0,q:[52,82,102],q2:[44,68,84],dk,gb:[66,64,60],cw:[92,42,36]});
  const L=[]; L.push([bg([GX+1.2,GY+1.2,-.6],[PVX+6,.9,2.4],.62,.62,4),[56,90,112]],[bg([PVX+.2,PVY-.6,0],[PVX+2.4,PVY-3.6,1.6],.2,.2,4),[46,70,86]]); mesh(L); headFlat(H,PVX+10.8,4.6,-.5,{q:[112,44,36],q2:[120,114,106]});
  // tanks: one burst open, two burnt, oil fire still smouldering in the berm
  block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,1.1,m.slab));
  shell(H,TK[0][0],TK[0][1],i=>TKH-(i%4)*.4,{cols:SOOT}); shell(H,TK[1][0],TK[1][1],i=>i>3&&i<10?1.2+Math.abs(Math.sin(i))*1.4:TKH*.8-(i%3)*.6,{cols:SOOT}); shell(H,TK[2][0],TK[2][1],i=>4.4+Math.sin(i*1.7)*1.6,{cols:SOOT});
  rubble(BRX0+.5,BRX1-.5,BRZ1-3.4,BRZ1-.5,1.2,70,{ember:.25}); trim(face('z',BRZ1),BRX0+1,BRX0+5,.8,.25);
  // vessels dented and blackened, flare stack bent over toward the pad
  const V=[]; V.push([at(cy(1.1,1.1,5.2,18),SPX,1.6,SPZ,0,.3,PI/2-.15),[70,68,64]],[at(cy(1.5,1.5,5.4,18),HTX,2.9,HTZ),[74,72,68]]); bb(V,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[110,106,100]); V.push([bg([FLX,.3,FLZ],[FLX,6,FLZ],.32,.32,8),[90,88,84]],[bg([FLX,6,FLZ],[FLX-7.4,2.2,FLZ+2.4],.32,.32,8),[90,88,84]]); mesh(V);
  block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.deck); C.brokenlogs(face('x',CHX1),CHZ0,CHZ1,s=>3.4-Math.abs(s-9)*.5,{y0:.35}); C.brokenlogs(face('z',CHZ1),CHX0,CHX1,s=>3.2+Math.sin(s)*.5,{y0:.35,holes:[[-12.6,-11.4,1.7,3.2]]}); C.brokenlogs(face('x',CHX0+.3),CHZ0,CHZ1,s=>3.4,{y0:.35}); C.brokenroof({...HOUSE(C),y:CHH-1.1,drop:2.6}); C.chimney(CHX0+1.7,CHZ0+1.3,.35,5,{w:.9,d:.9,burnt:1});
  planks(H,C,{...POSTB},{solid:0,cols:BPINE,top:s=>1.7+Math.abs(Math.sin(s*2.3))*1.5}); planks(H,C,{...WELB},{solid:0,cols:BPINE,top:s=>1+Math.abs(Math.sin(s*3.1))*1.1}); rubble(CHX0,CHX1,CHZ0,CHZ1,1.4,30);
  rubble(GX-3,GX+4,-3,3,1.4,50,{ember:.12});
},

// 2: low heap: the pad with the burnt skid and gearbox, the horse head flat on the ground, tank stubs in the berm
destroyed2(H){
  const C=RU(H), {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,PI}=H, dk=[44,44,42];
  scorch(-15,17,-14,12); block(PX0,PX1,PZ0,PZ1,0,.4,m.deck);
  const L=[]; [-1.3,1.3].forEach(z=>bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk)); bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+.6,2.4,2.7,-1.0,.4,[66,64,60]); L.push([bg([PVX-2.4,1,-1.5],[PVX+4,1.4,-4.6],.24,.2,6),[46,70,86]],[bg([PVX+2.4,1,1.5],[PVX+6.6,.8,4.8],.24,.2,6),[46,70,86]],[bg([GX+1.6,1.4,.4],[PVX+7.2,.7,1.8],.6,.6,4),[52,80,98]]); mesh(L);
  headFlat(H,PVX+10.8,4.6,-.5,{q:[98,42,35],q2:[106,100,94]}); wellhead(H,{rod:0}); rubble(PX0+.5,PX1-.5,PZ0+.3,PZ1-.3,1.3,140);
  block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); TK.forEach(([x,z],k)=>shell(H,x,z,i=>[1.0,.6,1.4][k]+Math.abs(Math.sin(i*(1.2+k*.3)))*.8,{cols:SOOT})); rubble(BRX0+.4,BRX1-.4,BRZ0+.4,BRZ1-.4,1.4,110);
  const V=[]; V.push([at(cy(1.1,1.1,4.6,18),SPX,1.0,SPZ,0,.4,PI/2),[66,64,60]],[bg([FLX-1,.4,FLZ],[FLX-9,.6,FLZ+3],.3,.3,8),[84,82,78]]); mesh(V); rubble(HTX-2,HTX+2,HTZ-2,HTZ+2,1.6,30);
  block(CHX0-.3,CHX1+.3,CHZ0-.3,CHZ1+.3,0,.35,m.deck); rubble(CHX0,CHX1,CHZ0,CHZ1,1.1,40); C.brokenlogs(face('z',CHZ1),CHX0,CHX1,s=>1.1,{y0:.35}); C.brokenlogs(face('x',CHX1),CHZ0,CHZ1,s=>.9,{y0:.35}); C.sheetfall(CHX0,CHX1,CHZ0,CHZ1,8,C.burn(C.GREEN),1.3); C.chimney(CHX0+1.7,CHZ0+1.3,.35,2.6,{w:.9,d:.9,burnt:2});
},
}); }
