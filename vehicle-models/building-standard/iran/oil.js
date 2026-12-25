// Iranian oil pump (ir-oil), 3 × 3 tiles: the same plan as `oil`. Kept: the big nodding pumpjack on its pad with the horse head over the wellhead (all its
// moving parts), the row of three tanks with the catwalk behind it, separator, heater-treater, flare stack, control shelter with its radio mast.
// Iranian: a mud-brick oil fort. The tanks wear rings of star tile and turquoise lids and stand in a yard of ochre earth walls with stepped merlons and
// round corner towers, the valve house is a vaulted earth house with pointed openings and a tall wind tower, the pumpjack stands on
// turquoise legs with a sunburst head, a real gas flame burns on the flare, the board نفت (oil).
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PVX=3.0, PVY=12.2, TH=-.12;                     // walking beam pivot on the samson post, beam tilt (head down)
const BT=-8.8, BH=8.0, RH=9.6;                        // beam tail and head ends from the pivot, horse head radius
const WHX=PVX+RH, WHZ=0;                              // the wellhead sits under the bridle
const GX=-7.6, GY=5.0, CRK=2.8, PHI=1.2, CZ=2.0;    // gearbox crankshaft, crank radius and angle, crank planes
const PX0=-13.2, PX1=WHX+2.2, PZ0=-3.6, PZ1=3.6;      // concrete pad under the unit
const TK=[[-12.6,-10.8],[-7,-10.8],[-1.4,-10.8]], TR=2.5, TKH=8.6;   // tank battery
const BRX0=-15.6, BRX1=1.8, BRZ0=-14.0, BRZ1=-7.2;    // containment wall round the tanks
const SPX=7.8, SPZ=-10.2, HTX=12.2, HTZ=-11.6;        // separator (horizontal) and heater-treater (vertical)
const FLX=12.6, FLZ=-4.6, FLH=17.5;                   // flare stack
const CHX0=-15.2, CHX1=-8.6, CHZ0=6.0, CHZ1=11.2, CHH=4.4, CHR=1.5;   // control hut, radius of its rounded corners
const BGX=-13.7, BGZ=4.65, BGH=14.6;                     // wind tower behind the valve house
const YQ=[222,160,38], Y2=[196,138,30], W=[238,226,196], WP=[34,164,150], DK=[52,60,66], LT=[255,226,160];
const TQ=[[232,220,194],[222,209,182],[240,230,206]], SOOT=[[92,82,68],[70,62,54],[108,96,78],[124,110,90],[60,54,48]], CON=[[212,190,150],[202,180,140],[220,200,162],[194,172,132]], PIPE=[176,180,182];
const rot=(dx,dy,t=TH)=>[PVX+dx*Math.cos(t)-dy*Math.sin(t),PVY+dx*Math.sin(t)+dy*Math.cos(t)];

// the pumpjack: skid, samson post, walking beam, horse head, gearbox, cranks, counterweights, pitmans, motor and guards.
// o.beam:0 leaves the beam and head off, o.q tints the steel, o.th sets the beam tilt
const pumpjack=(H,o={})=>{ const q3=o.q2||[204,206,200]; const {at,cy,GEO,bg,bb,shade,pick,mesh,PI,extrude,root,m,trim,face,YEL}=H, q=o.q||YQ, q2=o.q2||Y2, dk=o.dk||[60,64,66], t=o.th??TH, L=[], R=(a,b)=>rot(a,b,t), A=!!o.anim, Bm=A?[]:L, Kc=A?[]:L, Pm=A?[]:L, Bc=A?[]:L, Rd=A?[]:L, Cb=A?[]:L;
  // skid of two I-beams on the pad
  [-1.3,1.3].forEach(z=>{ bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk); bb(L,-12.4,PVX+3.2,.95,1.08,z-.42,z+.42,dk); }); for(let x=-11.6;x<PVX+3;x+=2.6) bb(L,x-.2,x+.2,.4,1.0,-1.3,1.3,dk);
  // samson post: A-frame legs, braces, saddle bearing, ladder on the front leg
  [[-2.4,-1.5],[2.4,-1.5],[-2.4,1.5],[2.4,1.5]].forEach(([dx,dz])=>L.push([bg([PVX+dx,1.0,dz],[PVX+dx*.18,PVY-.7,dz*.35],.34,.28,6),shade(o.q?q:WP,.08)]));
  [[3.8,.75],[6.6,.6]].forEach(([y,k])=>{ [-1.5,1.5].forEach(dz=>L.push([bg([PVX-2.4*k,y,dz*k*1.1],[PVX+2.4*k,y,dz*k*1.1],.1,.1,4),shade(q3,.1)])); L.push([bg([PVX-2.4*k,y,-1.5*k*1.1],[PVX-2.4*k,y,1.5*k*1.1],.1,.1,4),shade(q3,.1)],[bg([PVX+2.4*k,y,-1.5*k*1.1],[PVX+2.4*k,y,1.5*k*1.1],.1,.1,4),shade(q3,.1)]); });
  if(!o.noTop){ bb(L,PVX-.7,PVX+.7,PVY-.8,PVY-.2,-.8,.8,dk); L.push([at(cy(.32,.32,1.6,10),PVX,PVY-.25,0,PI/2),[150,156,160]]);
    for(let k=0;k<17;k++){ const s=k/17, x=PVX+2.4-2.0*s, y=1.0+(PVY-1.8)*s; bb(L,x-.06,x+.06,y,y+.07,1.0,1.5,DK); } }
  // walking beam: a box girder with stiffeners, tilted about the pivot
  if(o.beam!==0){ const len=BH-BT, c=R((BT+BH)/2,.65); Bm.push([at(GEO(len,1.15,.82),c[0],c[1],0,0,0,t),shade(q,.08)]); for(let i=0;i<9;i++){ const p=R(BT+.6+i*(len-1.2)/8,.65); Bm.push([at(GEO(.12,1.18,.9),p[0],p[1],0,0,0,t),shade(q2,.08)]); }
    const e=R(BT,.6); bb(Bm,e[0]-.35,e[0]+.35,e[1]-.35,e[1]+.35,-CZ-.55,CZ+.55,dk); const r0=R(BT+.9,.1); Bm.push([at(GEO(1.4,.5,1.0),r0[0],r0[1],0,0,0,t),dk]);
    // horse head: an arc centred on the pivot so the bridle hangs straight down onto the well
    const a0=.36,a1=-.52,n=o.noHead?0:10,P=[]; for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; P.push([PVX+Math.cos(a+t)*RH,PVY+Math.sin(a+t)*RH]); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n, k=i===0||i===n?6.9:6.4; P.push([PVX+Math.cos(a+t)*(i===n?7.2:k),PVY+Math.sin(a+t)*(i===n?7.2:k)+(i===0?0:0)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2; Bm.push([at(GEO(RH-ri,RH*Math.abs(a1-a0)/n-.06,1.4),PVX+Math.cos(a+t)*rr,PVY+Math.sin(a+t)*rr,0,0,0,a+t),shade(o.q?(i%2?q:q2):[q,WP,W,WP][i%4],.1)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n; Bm.push([at(GEO(.3,RH*Math.abs(a1-a0)/n+.04,1.2),PVX+Math.cos(a+t)*(RH+.12),PVY+Math.sin(a+t)*(RH+.12),0,0,0,a+t),[44,46,48]]); }
    [.72,.0,-.72].forEach((dz,j)=>{ for(let i=1;i<n;i+=3){ const a=a0+(a1-a0)*i/n; Bm.push([at(GEO(.9,.09,.06),PVX+Math.cos(a+t)*(RH-.6),PVY+Math.sin(a+t)*(RH-.6),dz?dz:.74,0,0,a+t),shade(q2,.1)]); } });
    // bridle, carrier bar, polished rod down into the stuffing box
    if(o.bridle!==0){ [-.24,.24].forEach(dz=>Bc.push([bg([WHX+.05,PVY+.2,dz],[WHX+.05,3.6,dz],.05,.05,4),[34,34,36]])); bb(Cb,WHX-.3,WHX+.4,3.4,3.65,-.5,.5,dk); Rd.push([bg([WHX+.05,3.4,0],[WHX+.05,1.5,0],.07,.07,6),[214,218,220]]); }
    // walkway and rail along the top of the beam toward the head
    for(let i=0;i<8;i++){ const p=R(.6+i*.8,1.2); Bm.push([at(GEO(.7,.08,.6),p[0],p[1],0,0,0,t),[120,126,130]]); } }
  // gearbox on its pedestal, cranks with counterweights, pitman arms up to the equalizer
  const GB=o.gb||[206,186,146]; bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+1.5,2.4,GY+.75,-1.0,1.0,GB); bb(L,GX-1.5,GX+1.6,GY+.75,GY+.95,-1.1,1.1,GB.map(a=>a*.8)); for(let i=0;i<4;i++) bb(L,GX-1.3+i*.85,GX-1.12+i*.85,2.5,GY+.7,1.0,1.1,GB.map(a=>a*1.15));
  L.push([at(cy(.36,.36,2*CZ+.4,12),GX,GY,0,PI/2),[150,156,160]],[at(cy(.95,.95,.35,18),GX-1.9,2.9,1.32,PI/2),[60,64,66]]);
  const pin=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK]; [-CZ,CZ].forEach(z=>{ Kc.push([at(GEO(CRK+1.6,.8,.32),(GX+pin[0])/2-Math.cos(PHI)*.6,(GY+pin[1])/2-Math.sin(PHI)*.6,z,0,0,PHI),shade(q,.06)]);
    // counterweights: two heavy blocks on the long end of each crank, striped edge
    [1.0,1.75].forEach((k,j)=>{ const x=GX-Math.cos(PHI)*k*1.2, y=GY-Math.sin(PHI)*k*1.2; const zc=z-(z>0?.44:-.44); Kc.push([at(GEO(1.5,2.3,.55),x,y,zc,0,0,PHI),shade(o.cw||[48,52,56],.06)]); Kc.push([at(GEO(.14,2.35,.6),x+Math.cos(PHI)*.76,y+Math.sin(PHI)*.76,zc,0,0,PHI),[226,226,220]]); });
    const e=R(BT,.15), zp=z+(z>0?.36:-.36); if(o.beam!==0) Pm.push([bg([pin[0],pin[1],zp],[e[0],e[1],zp],.2,.2,6),shade(o.q?q2:W,.06)]); Kc.push([at(cy(.22,.22,.9,10),pin[0],pin[1],z,PI/2),[40,42,44]]); });
  if(o.beam!==0){ const e=R(BT,.15); Bm.push([at(cy(.2,.2,2*CZ+1.1,8),e[0],e[1],0,PI/2),dk]); }
  // prime mover: motor on a slide base with the belt guard up to the gearbox sheave
  bb(L,-12.6,-9.6,1.0,1.4,-1.3,1.3,dk); L.push([at(cy(.85,.85,2.2,14),-11.2,2.35,0,0,0,PI/2),[24,146,134]]); for(let i=0;i<6;i++) L.push([at(cy(.9,.9,.08,14),-11.9+i*.28,2.35,0,0,0,PI/2),[12,88,94]]); bb(L,-12.4,-12.2,1.4,3.0,-.7,.7,[12,88,94]);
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
const wellhead=(H,{rod=1}={})=>{ const {at,cy,GEO,bb,mesh,PI}=H, L=[], X=WHX, Z=WHZ; bb(L,X-1.3,X+1.3,.0,.42,Z-1.3,Z+1.3,CON[0]); bb(L,X-1.0,X+1.0,.42,.46,Z-1.0,Z+1.0,[40,42,44]);
  L.push([at(cy(.42,.42,.6,14),X,.75,Z),[120,130,136]],[at(cy(.52,.52,.18,14),X,1.08,Z),[96,104,110]],[at(cy(.3,.3,.5,12),X,1.4,Z),[120,130,136]]); if(rod) L.push([at(cy(.2,.24,.5,10),X,1.85,Z),[214,170,46]]);
  [[1,0],[0,1]].forEach(([a,b],k)=>{ L.push([at(cy(.16,.16,1.6,10),X+a*.8,1.25,Z+b*.8,b?PI/2:0,0,a?PI/2:0),[176,180,182]],[at(cy(.3,.3,.32,10),X+a*.7,1.25,Z+b*.7,b?PI/2:0,0,a?PI/2:0),[96,104,110]],[at(cy(.28,.28,.08,12),X+a*.7,1.75,Z+b*.7),k?[60,120,70]:[190,48,36]],[at(cy(.05,.05,.4,6),X+a*.7,1.55,Z+b*.7),[60,64,66]]); });
  L.push([at(GEO(.3,.4,.3),X-.55,1.4,Z-.4),[240,240,236]]); mesh(L); };



// horizontal vessel made of shell courses, with dished heads and weld rings
const vessel=(H,L,{x=SPX,y=2.4,z=SPZ,r=1.1,len=5.2,q=[228,214,184]}={})=>{ const {at,cy,shade,PI,THREE}=H, n=5; for(let k=0;k<n;k++) L.push([at(cy(r,r,len/n-.06,18),x-len/2+(k+.5)*len/n,y,z,0,0,PI/2),shade(q,.14)]); for(let k=0;k<=n;k++) L.push([at(cy(r+.04,r+.04,.06,18),x-len/2+k*len/n,y,z,0,0,PI/2),q.map(a=>a*.78)]); [-1,1].forEach(s=>L.push([at(new THREE.SphereGeometry(r,14,8,0,2*PI,0,PI/2).scale(1,.55,1),x+s*len/2,y,z,0,0,-s*PI/2),shade(q,.1)])); };
// a tank shell cut to a ragged height per plate column (for the wrecks and the half-built shells)
const shell=(H,x,z,cut,{cols=TQ,y0=.3,rows=5,n=16,h=TKH}={})=>{ const {mesh,at,GEO,shade,pick,PI,add,cy,m}=H, L=[], e=h/rows; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=Math.max(0,Math.min(h,cut(i))); for(let j=0;j<rows;j++){ const a=y0+j*e, b=Math.min(y0+top,a+e)-.05; if(b-a<.2) continue; L.push([at(GEO(2*TR*Math.tan(PI/n)-.05,b-a,.22),x+Math.sin(t)*TR,(a+b)/2,z+Math.cos(t)*TR,0,t,0),shade(pick(cols),.3)]); } } mesh(L); const lo=Math.max(.4,Math.min(...Array.from({length:n},(_,i)=>cut(i)))); add(cy(TR-.05,TR-.05,lo,n),m.black,x,y0+lo/2,z); };
// the horse head lying on the ground: arc plates flat at height y, turned by ry about the vertical
const headFlat=(H,cx,cz,ry,{q=YQ,q2=Y2,y=.62}={})=>{ const {at,GEO,shade,mesh}=H, L=[], a0=.36,a1=-.52,n=10; for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2, lx=Math.cos(a)*rr-RH+1.4, lz=Math.sin(a)*rr; L.push([at(GEO(RH-ri,1.2,RH*Math.abs(a1-a0)/n-.06),cx+lx*Math.cos(ry)+lz*Math.sin(ry),y,cz-lx*Math.sin(ry)+lz*Math.cos(ry),0,ry-a,0),shade(i%2?q:q2,.14)]); } mesh(L); };


const HEADW={q:YQ,q2:WP};
const kit=H=>{ const C=IR(H), {flip}=C, {face,m,mesh,bb,block,shade,pick,at,cy}=H, hut={x0:CHX0,x1:CHX1,z0:CHZ0,z1:CHZ1}, RFH={kind:'vault',...hut,y:CHH,ax:'x',n:1,h:2.7,ov:.4,kind2:0}, FX=face('x',CHX1), FZ=face('z',CHZ1);
  // sand-coloured concrete pad with cut slabs
  const pad=(cols=CON)=>{ const L=[],o={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}; block(PX0+.05,PX1-.05,PZ0+.05,PZ1-.05,0,.34,m.slab); C.paving(L,o,.3,.4,{cols,t:1.75,v:.26}); mesh(L); C.wall(face('x',PX1),PZ0,PZ1,.02,.38,'conc',{cols,h:.4}); C.wall(face('z',PZ1),PX0,PX1,.02,.38,'conc',{cols,h:.4}); };
  // tank yard: earth walls with stepped merlons and round corner towers. h = height so far
  const TW=[[BRX0+.7,BRZ1-.5],[BRX1-.7,BRZ1-.5],[BRX1-.7,BRZ0+1]], berm=(h=1.7,{raw=0,ml=1,tw=4.4,part='done'}={})=>{ block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.6,BRZ1-.03],[BRX0,BRX1,BRZ0,BRZ0+.5],[BRX0,BRX0+.5,BRZ0,BRZ1],[BRX1-.6,BRX1-.03,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,h-.02,m.slab)); const w=raw?{cols:C.RAW}:{}, kd=raw?'buff':'mud'; C.wall(face('z',BRZ1),BRX0,BRX1,.05,h,kd,w); C.wall(face('x',BRX1),BRZ0,BRZ1,.05,h,kd,w); C.wall(flip(face('x',BRX0)),BRZ0,BRZ1,.05,h,kd,w); C.wall(flip(face('z',BRZ0)),BRX0,BRX1,.05,h,kd,w); if(ml){ [[face('z',BRZ1),BRX0+2,BRX1-2],[face('x',BRX1),BRZ0+2,BRZ1-2],[flip(face('x',BRX0)),BRZ0+1,BRZ1-2],[flip(face('z',BRZ0)),BRX0+1,BRX1-2]].forEach(([F,a,b])=>C.merlons(F,a,b,h,{w:1.25,h:.95,d:.5,cols:C.MUD})); } TW.forEach(([x,z],i)=>C.roundtower(x,z,1.45,part==='done'?tw:tw*[.8,1,.6][i],{part,merlons:1,tile:part==='done',slits:0,k:.8,p:.5,full:tw})); };
  // valve house: earth walls, pointed door and windows, a brick vault with a tiled gable, wind tower at the back corner. h = wall height so far
  const DP=[[CHZ0+1.5,.35]], WZ=[[CHX0+1.5,1.2],[CHX0+3.3,1.2],[CHX0+5.1,1.2]], WX=[[CHZ0+3.8,1.2]];
  const walls=(h=CHH,{glass=1,raw=0}={})=>{ const o=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.45}, full=h>4; C.solid(hut,0,.35,m.slab,.35); const a=full?C.archholes(DP,1.7,3.2):[[CHZ0+.65,CHZ0+2.35,0,9]], b=full?C.archholes(WZ,1.15,2.3):[], c=full?C.archholes(WX,1.15,2.3):[]; C.box(hut,.35,h,raw?'buff':'mud',{k:.8,core:m.black,hx:[...a,...c],hz:b,...(raw?{cols:C.RAW}:{})}); if(full){ C.archwins(FX,DP,1.7,3.2,{...o,fill:'dark',sill:0}); C.archwins(FX,WX,1.15,2.3,o); C.archwins(FZ,WZ,1.15,2.3,o); } if(glass&&full){ C.doors(FX,DP[0][0],1.2,2.4,{y0:.35}); C.frieze(FZ,CHX0,CHX1,CHH-.4,{h:.62,d:.22,size:.62}); } };
  const tower=(part='done')=>C.badgir(BGX,BGZ,BGH,{w:2.7,part,band:1,k:.8});
  // rings of tile and a turquoise lid on a tank
  const dress=([x,z],lid=1)=>{ const E=[],R2=TR+.36,U=2*PI2*R2; [[4.9,7.4,'star',7],[1.7,2.7,'chain',16]].forEach(([a,b,pat,nx])=>{ C.tiles(C.cylmap(x,z,R2),[0,U,a,b],{pat,nx,ny:1}); [a-.12,b+.12].forEach(y=>E.push([at(cy(R2+.12,R2+.12,.24,28),x,y,z),C.CREAM[0]])); }); mesh(E); if(lid) C.dome(x,z,TKH+.1,TR-.15,{h:1.7,drum:.35,wins:0,tile:0,fin:0,pattern:1}); }; const PI2=Math.PI;
  return {C,flip,FX,FZ,hut,RFH,pad,berm,walls,tower,dress}; };

registerBuilding({ id:'ir-oil', name:'Iranian Oil Pump', role:'Pumps crude from a well · 3 × 3 tiles', dist:80, ty:6.8, seed:29,
// in the game the pumpjack nods: the cranks turn a full circle, the pitmans pull the walking beam's tail down and the
// horse head lifts the bridle and polished rod about six metres, then lets them back down. One stroke every three seconds.
anim:{ frames:16, fps:5, run(root,t){ const A=PHI+2*Math.PI*t, P=[GX+Math.cos(A)*CRK,GY+Math.sin(A)*CRK], P0=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK];
  // the tail follows the crank pin up and down (the pitman stays near its length): solve the beam tilt for that tail height
  const ty=rot(BT,.15)[1]+P[1]-P0[1]; let a=-.5,b=1.1; for(let i=0;i<40;i++){ const c=(a+b)/2; if(rot(BT,.15,c)[1]>ty) a=c; else b=c; } const th=(a+b)/2, d=th-TH, lift=RH*d, e=rot(BT,.15,th);
  const g=n=>root.getObjectByName(n); g('beam').rotation.z=d; g('crank').rotation.z=A-PHI; g('carrier').position.y=lift; g('prod').scale.y=(1.9+lift)/1.9; g('bridle').scale.y=(PVY+.2-3.6-lift)/(PVY+.2-3.6);
  const pm=g('pitman'); pm.position.x=P[0]; pm.position.y=P[1]; pm.rotation.z=Math.atan2(e[1]-P[1],e[0]-P[0]); const e0=rot(BT,.15); g('pitstretch').scale.x=Math.hypot(e[0]-P[0],e[1]-P[1])/Math.hypot(e0[0]-P0[0],e0[1]-P0[1]); } },

build(H){
  const K=kit(H), {C}=K, {skin,CONC,CLAD,THREE,add,extrude,frustum,root,m,PI,V,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,silo,lattice,pipe,YEL,RED,BLU,c8,drum,tufts,pdoor}=H;

  // ---------- pad, pumpjack and wellhead ----------
  { K.pad();
    pumpjack(H,{anim:1}); wellhead(H);
    // team band along the side of the walking beam and on the samson saddle
    const L=[],n=12,len=BH-BT-1.6; for(let i=0;i<n;i++){ const s=BT+.8+(i+.5)*len/n, p=rot(s,.65); [-1,1].forEach(k=>L.push(at(GEO(len/n-.12,.36,.06),p[0],p[1],k*.45,0,0,TH))); } add(H.merge(L),m.team,-PVX,-PVY,0,root.getObjectByName('beam'));
    const TB=[]; bb(TB,PVX-.7,PVX+.7,PVY-1.2,PVY-.95,-.82,.82,[0,0,0]); mesh(TB,m.team);
    // pad details: anchor bolts, a drip tray, pad lamp post and sign
    const P=[],Q=[]; [[PX1-.6,PZ1-.6],[PX0+.6,PZ1-.6]].forEach(([x,z])=>{ P.push([bg([x,.4,z],[x,5.4,z],.1,.08,6),[196,204,208]]); bb(P,x-.2,x+.5,5.2,5.5,z-.5,z+.5,DK); bb(Q,x-.15,x+.45,5.08,5.2,z-.42,z+.42,LT); });
    C.hsign(face('x',PX1-.55),-1.7,3.2,'نفت',{size:1.55,pad:.4}); [-2.9,-.5].forEach(z=>bb(P,PX1-.7,PX1-.5,.4,3.0,z-.12,z+.12,C.WALNUT[0]));
    mesh(P); mesh(Q,m.sign); hazard(face('z',PZ1),PX0,PX1,.38,.46,0,.06,0); }

  // ---------- tank battery inside its concrete wall, catwalk across the tops, stair down ----------
  { K.berm();
    TK.forEach(([x,z])=>silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:0})); TK.forEach(t=>K.dress(t)); TK.forEach(([x,z])=>C.teamring(x,z,TR+.3,3.8,{h:.5}));
    const L=[],y=TKH+.45,zc=TK[0][1]+TR+.1; bb(L,TK[0][0]-1.2,TK[2][0]+TR+.5,y-.18,y,zc-.55,zc+.45,C.WALNUT[0]); TK.forEach(([x])=>bb(L,x-.12,x+.12,y-.7,y-.18,zc-.5,zc+.4,C.WALNUT[1])); [.42].forEach(o=>{ L.push([bg([TK[0][0]-1.2,y+.95,zc+o],[TK[2][0]+TR+.5,y+.95,zc+o],.06,.06,4),YEL]); for(let x=TK[0][0]-1.2;x<=TK[2][0]+3;x+=1.6) L.push([bg([x,y,zc+o],[x,y+.95,zc+o],.05,.05,4),YEL]); });
    // stair from the catwalk down the sunny end
    // caged ladder up the sunny end tank to the catwalk, with a landing rail
    { const lx=TK[2][0]+TR+.35,lz=TK[2][1]+TR; for(let yy=.6;yy<y;yy+=.5) bb(L,lx,lx+.12,yy,yy+.08,lz-.4,lz+.4,DK); [lz-.42,lz+.42].forEach(zz=>bb(L,lx,lx+.1,.3,y+1.1,zz-.05,zz+.05,DK)); for(let yy=2.6;yy<y+1;yy+=1.2){ L.push([bg([lx+.05,yy,lz-.45],[lx+.9,yy,lz-.45],.04,.04,4),YEL],[bg([lx+.9,yy,lz-.45],[lx+.9,yy,lz+.45],.04,.04,4),YEL],[bg([lx+.9,yy,lz+.45],[lx+.05,yy,lz+.45],.04,.04,4),YEL]); } [[lz-.45],[lz+.45]].forEach(([zz])=>L.push([bg([lx+.9,2.6,zz],[lx+.9,y+1.0,zz],.04,.04,4),YEL]));  }
    // thief hatches, vents, level gauges and the load line to the truck stand
    TK.forEach(([x,z])=>{ L.push([at(cy(.3,.3,.7,10),x,TKH+2.3,z),C.OCHRE[0]]); });
    const G=[]; pipe(G,[[TK[0][0],.9,TK[0][1]+TR+.1],[TK[0][0],.9,BRZ1+.9],[TK[2][0]+2,.9,BRZ1+.9]],.18,PIPE); TK.slice(1).forEach(([x,z])=>pipe(G,[[x,.9,z+TR+.1],[x,.9,BRZ1+.9]],.18,PIPE)); mesh(G);
    mesh(L); }

  // ---------- separator and heater-treater on the flowline from the well ----------
  { const L=[]; // flowline from the wellhead on short stands, then on a low rack to the vessels
    pipe(L,[[WHX+.8,1.25,WHZ],[WHX+1.6,1.25,WHZ],[WHX+1.6,1.25,PZ0-1.2],[SPX+3,1.25,PZ0-1.2],[SPX+3,1.25,SPZ+1.4]],.16,[30,32,34]); [[WHX+1.6,-2],[WHX+1.6,PZ0-1.2],[SPX+5,PZ0-1.2]].forEach(([x,z])=>bb(L,x-.1,x+.1,0,1.1,z-.4,z+.4,DK));
    // separator: horizontal vessel on saddles, heads, gauge glass, relief valve
    vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110]));
    L.push([bg([SPX+1,3.5,SPZ],[SPX+1,4.4,SPZ],.12,.12,6),[190,48,36]],[at(cy(.2,.2,.4,8),SPX-1,3.6,SPZ),[150,156,160]]); bb(L,SPX-2.2,SPX-2.0,1.6,3.2,SPZ+1.1,SPZ+1.2,[96,160,178]);
    // heater-treater: tall vertical vessel with its fire tube stack and burner box
    silo(HTX,HTZ,1.5,8.1,{y0:.3,q:TQ[0],rows:5,n:14,dome:1}); { const E=[]; [[5.6,7.4,'star',6]].forEach(([a,b,pat,nx])=>{ C.tiles(C.cylmap(HTX,HTZ,1.84),[0,2*PI*1.84,a,b],{pat,nx,ny:1}); [a-.1,b+.1].forEach(y=>E.push([at(cy(1.96,1.96,.2,24),HTX,y,HTZ),C.CREAM[0]])); }); mesh(E); } bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,CON[0]);
    L.push([bg([HTX+1,1.8,HTZ+.6],[HTX+2,1.8,HTZ+.6],.36,.36,8),[96,104,110]],[bg([HTX+2,1.8,HTZ+.6],[HTX+2,11.6,HTZ+.6],.22,.22,8),[150,156,160]],[at(cy(.34,.34,.4,8),HTX+2,11.7,HTZ+.6),DK]); bb(L,HTX+1.6,HTX+2.6,.2,1.2,HTZ,HTZ+1.2,[214,170,46]);
    
    // vessel to tanks
    pipe(L,[[SPX-2.6,1.2,SPZ],[SPX-4,1.2,SPZ],[SPX-4,1.2,BRZ1+.9]],.16,PIPE); pipe(L,[[HTX-1.5,1.4,HTZ],[SPX+3.6,1.4,HTZ],[SPX+3.6,1.4,SPZ-.6]],.16,PIPE);
    mesh(L); }

  // ---------- flare stack: guyed, knock-out drum at the foot, pilot and tip ----------
  { const L=[]; bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,CON[0]); L.push([at(cy(.9,.9,2.6,14),FLX-1.8,1.6,FLZ+1.4,0,0,PI/2),C.TURQ[0]]); [-1,1].forEach(o=>bb(L,FLX-1.8+o*.8-.2,FLX-1.8+o*.8+.2,0,.8,FLZ+1,FLZ+1.8,[96,104,110]));
    for(let y=2.4;y<FLH-1;y+=2.4) L.push([at(cy(.36,.36,.2,10),FLX,y,FLZ),[120,126,130]]); L.push([at(cy(.32,.32,FLH-.6,10),FLX,(FLH-.6)/2+.3,FLZ),[176,180,182]],[at(cy(.5,.42,1.0,10),FLX,FLH-.1,FLZ),[70,74,78]],[bg([FLX+.5,FLH-3,FLZ],[FLX+.5,FLH+.2,FLZ],.06,.06,4),[150,156,160]]);
    [[2.4,1.4],[-2.2,2.2],[.4,-2.6]].forEach(([a,b])=>{ L.push([bg([FLX,FLH*.7,FLZ],[FLX+a*2.1,.1,FLZ+b*1.4],.035,.035,4),[50,52,54]]); bb(L,FLX+a*2.1-.3,FLX+a*2.1+.3,0,.3,FLZ+b*1.4-.3,FLZ+b*1.4+.3,CON[0]); });
    pipe(L,[[FLX-3.1,1.6,FLZ+1.4],[FLX-3.6,1.6,FLZ+1.4],[FLX-3.6,1.6,SPZ+.3],[SPX+2.8,1.6,SPZ+.3]],.12,[214,170,46]);
    mesh(L); add(cy(.46,.46,1.2,10),m.team,FLX,FLH-3.4,FLZ); { const E=[]; [FLH-2.4,FLH-4.4,6,9].forEach(y=>E.push([at(cy(.5,.5,.7,12),FLX,y,FLZ),y>10?C.CREAM[0]:C.TURQ[0]])); mesh(E); const G=[]; [[0,.75,2.4,0],[.35,.5,1.7,.5],[-.3,.45,1.4,-.4]].forEach(([o,r,h,t])=>{ const g=new THREE.ConeGeometry(r,h,7); g.rotateZ(t*.3-.2); g.translate(FLX+o-.05,FLH+.3+h/2,FLZ+o*.3); G.push(g); }); add(H.merge(G),m.flame); const c=new THREE.ConeGeometry(.4,1.1,7); c.translate(FLX+.05,FLH+.95,FLZ+.12); add(c,m.lamp); } }

  // ---------- valve house: earth walls, brick vault with a tiled gable, wind tower with the radio mast on top ----------
  { const L=[],Q=[]; K.walls(); C.seamroof(K.RFH); C.teamline(K.FZ,CHX0,CHX1,.75,{d:.12}); K.tower(); C.evapcoolers(CHX0+1.2,CHZ0-.9,0,{n:1,k:1.1}); bb(L,CHX1+.05,CHX1+1.9,0,.2,CHZ0+.2,CHZ0+2.9,CON[1]); K.FX.bb(L,CHZ1-.95,CHZ1-.2,1.0,2.4,0,.35,C.OCHRE[0]); K.FX.bb(L,CHZ0+2.65,CHZ0+3.1,3.7,3.92,0,.7,DK); K.FX.bb(Q,CHZ0+2.7,CHZ0+3.05,3.6,3.7,.1,.62,LT);
    L.push([bg([BGX,BGH-.2,BGZ],[BGX,BGH+2.8,BGZ],.09,.05,5),[196,186,160]]); [.9,1.8].forEach(h=>L.push([bg([BGX-.7,BGH+h,BGZ],[BGX+.7,BGH+h,BGZ],.05,.05,4),[196,186,160]])); add(new THREE.SphereGeometry(.2,8,6),m.lamp,BGX,BGH+2.9,BGZ); C.planter(CHX1+.9,CHZ1-.7,{w:1.2}); mesh(L); mesh(Q,m.sign);
    // cable tray from the hut to the motor
    const E=[]; for(let z=CHZ0-.4;z>PZ1;z-=1.1) bb(E,CHX1-1.0,CHX1-.8,0,.7,z-.1,z+.1,DK); bb(E,CHX1-1.2,CHX1-.6,.7,.8,PZ1+.1,CHZ0,[150,156,160]); bb(E,-11.6,CHX1-.6,.7,.8,PZ1-.4,PZ1+.1,[150,156,160]); mesh(E); }

  // ---------- props: rod and pipe rack, drums, spare sucker rods ----------
  { const P=[]; for(let i=0;i<6;i++) P.push([bg([-6.6,.5+(i>>1)*.22,6.6+(i%2)*.24],[4.6,.5+(i>>1)*.22,6.6+(i%2)*.24],.08,.08,6),[150,154,156]]); [-5.6,-.6,3.6].forEach(x=>{ bb(P,x-.15,x+.15,0,1.3,6.2,7.4,C.WALNUT[1]); bb(P,x-.15,x+.15,0,.4,6.0,7.6,YEL); });
    drum(P,PX1+.6,PZ1+1.6,RED); drum(P,PX1+1.9,PZ1+1.4,[196,176,136]); drum(P,PX1+1.2,PZ1+2.8,C.TURQ[1]); for(let i=0;i<6;i++) P.push([bg([-4.4,.34+(i>>1)*.5,9.4+(i%2)*.62+(i>>1)*.1],[5.2,.34+(i>>1)*.5,9.4+(i%2)*.62+(i>>1)*.1],.29,.29,8),shade(C.TURQ[i%3],.08)]); [-3,3.6].forEach(x=>bb(P,x-.2,x+.2,0,.2,8.9,10.6,C.WALNUT[0])); mesh(P); }
  tufts([[-15.6,4],[15.2,3.6],[3.8,-7],[-1,12.8],[15.8,-14]]);
},
// 1: pad poured round the drilled well, skid laid, the walking beam and gearbox waiting on cribbing, tank yard wall started, blocks for the hut
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,bg,shade,pick,YEL}=H; K.pad(); wellhead(H,{rod:0});
  const L=[],dk=[60,64,66]; [-1.3,1.3].forEach(z=>{ bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk); bb(L,-12.4,PVX+3.2,.95,1.08,z-.42,z+.42,dk); });
  [-4,1,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[176,136,86])); bb(L,-7.0,9.8,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-6.4+i*2,-6.26+i*2,.5,1.48,5.9,6.7,Y2);
  bb(L,-3.6,-.4,0,.3,9.2,11.8,[176,136,86]); bb(L,-3.4,-.6,.3,2.5,9.4,11.6,[142,162,172]); for(let i=0;i<6;i++) L.push([bg([1.4,.4+(i>>1)*.42,9.2+(i%2)*.5],[9.4,.4+(i>>1)*.42,9.2+(i%2)*.5],.2,.2,6),shade(WP,.08)]); [2.4,8].forEach(x=>bb(L,x-.2,x+.2,0,.25,8.8,10.4,[176,136,86]));
  K.berm(.8,{raw:1,ml:0,tw:1.8,part:'frame'}); K.walls(1.6,{raw:1}); C.box({x0:BGX-1.35,x1:BGX+1.35,z0:BGZ-1.35,z1:BGZ+1.35},0,2.4,'buff',{cols:C.RAW}); for(let i=0;i<3;i++) bb(L,-1.6+i*1.2,-.5+i*1.2,.02,.9,12.2,13.3,shade(C.TURQ[i],.1)); for(let k=0;k<6;k++) bb(L,-12,-4,.3+k*.3,.55+k*.3,-11.4,-9.6,shade(pick(TQ),.1));
  [[PX1+.4,PZ1+.4],[PX1+.4,PZ0-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(12.4,7.2,0);
},

// 2: samson post up, gearbox and cranks set, the beam still on the ground; tank shells rising ring by ring; hut in blocks under a roof slab being cast
build2(H){
  const K=kit(H), {C}=K, {m,face,siteboard,mesh,bb,scaffold}=H; K.pad(); wellhead(H,{rod:0}); pumpjack(H,{beam:0});
  const L=[]; [-4,1,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[176,136,86])); bb(L,-7.0,9.8,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-6.4+i*2,-6.26+i*2,.5,1.48,5.9,6.7,Y2); mesh(L); K.berm(1.7,{raw:1,ml:0,part:'frame'}); K.tower('frame');
  shell(H,TK[0][0],TK[0][1],()=>TKH); shell(H,TK[1][0],TK[1][1],()=>TKH*.6); shell(H,TK[2][0],TK[2][1],()=>TKH*.2); scaffold(face('z',BRZ1-.2),TK[0][0]-2,TK[1][0]+2,TKH-1,.2);
  K.walls(CHH,{glass:0,raw:1}); C.roofframe({...K.RFH,part:.4}); siteboard(12.4,7.2,0);
},

// 3: beam up and the horse head going on, tanks closed with the catwalk half laid, vessels and flare set, valve house up with its vault half laid
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,at,cy,silo}=H; K.pad(); wellhead(H,{rod:0}); pumpjack(H,{bridle:0,noHead:1}); K.berm(1.7,{ml:0}); K.tower();
  TK.forEach(([x,z],k)=>k<2?silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:0}):shell(H,x,z,()=>TKH)); K.dress(TK[0]); K.dress(TK[1],0); const L=[],y=TKH+.6;
  vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110])); silo(HTX,HTZ,1.5,8.1,{y0:.3,q:TQ[0],rows:5,n:14,dome:0}); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,CON[0]); bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,CON[0]); L.push([at(cy(.32,.32,FLH*.7,10),FLX,FLH*.35+.3,FLZ),[176,180,182]]);
  [8,12].forEach(x=>bb(L,x-.4,x+.4,0,.3,4.6,7.6,[176,136,86])); mesh(L); headFlat(H,11.4,6.1,0,{y:.9,...HEADW}); K.walls(CHH,{glass:0}); C.roofframe({...K.RFH,part:.8}); siteboard(12.4,9.6,0);
},

// hit hard: the walking beam has come down across the pad, horse head torn off, one tank burst, flare bent over, valve house blown open, wind tower snapped
destroyed1(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,PI,trim}=H, dk=[44,44,42], SW=C.soot(C.MUD), HEAP={cols:C.HEAP};
  scorch(-15,17,-14,12); K.pad(C.soot(CON)); wellhead(H,{rod:0}); pumpjack(H,{beam:0,q:[132,122,104],q2:[104,96,82],dk,gb:[84,88,88],cw:[40,40,38]});
  const L=[]; L.push([bg([GX+1.2,GY+1.2,-.6],[PVX+6,.9,2.4],.62,.62,4),[142,108,48]],[bg([PVX+.2,PVY-.6,0],[PVX+2.4,PVY-3.6,1.6],.2,.2,4),[104,96,82]]); mesh(L); headFlat(H,PVX+10.8,4.6,-.5,{q:[180,136,46],q2:[40,112,104]});
  K.berm(.4,{raw:0,ml:0,tw:4.4,part:'broken'}); C.brokenwall(face('z',BRZ1),BRX0+1.6,BRX1-1.6,s=>1.9+Math.sin(s*1.3)*.7,{kind:'mud',t:.5}); C.brokenwall(face('x',BRX1),BRZ0+2,BRZ1-1.6,s=>1.6+Math.sin(s)*.5,{kind:'mud',t:.5}); { const [x,z]=TK[0],R2=TR+.36; C.tiles(C.cylmap(x,z,R2),[0,2*PI*R2,4.9,7.2],{pat:'star',nx:7,ny:1,dim:.62,on:(u,v)=>Math.sin(u*1.7)+Math.sin(v*2.1)>-.8}); } shell(H,TK[0][0],TK[0][1],i=>TKH-(i%4)*.4,{cols:SOOT}); shell(H,TK[1][0],TK[1][1],i=>i>3&&i<10?1.2+Math.abs(Math.sin(i))*1.4:TKH*.8-(i%3)*.6,{cols:SOOT}); shell(H,TK[2][0],TK[2][1],i=>4.4+Math.sin(i*1.7)*1.6,{cols:SOOT});
  rubble(BRX0+.5,BRX1-.5,BRZ1-3.4,BRZ1-.5,1.2,70,{ember:.25}); trim(face('z',BRZ1),BRX0+1,BRX0+5,.8,.25);
  const V=[]; V.push([at(cy(1.1,1.1,5.2,18),SPX,1.6,SPZ,0,.3,PI/2-.15),[92,90,86]],[at(cy(1.5,1.5,5.4,18),HTX,2.9,HTZ),[104,100,94]]); bb(V,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[130,122,106]); V.push([bg([FLX,.3,FLZ],[FLX,6,FLZ],.32,.32,8),[104,102,98]],[bg([FLX,6,FLZ],[FLX-7.4,2.2,FLZ+2.4],.32,.32,8),[104,102,98]]);
  // valve house: earth walls torn, half its vault fallen in, the wind tower snapped
  C.solid(K.hut,0,.35,m.deck,.3); { const o={kind:'mud',y0:.35,rough:.6}, B=[[CHX0+1.5,1.2],[CHX0+3.3,1.2]]; C.archwins(K.FZ,B,1.15,2.3,{glass:0,burnt:1}); C.brokenwall(K.FZ,CHX0,CHX1,s=>s<-11?4.3:2.2+Math.sin(s*2)*.5,{...o,holes:C.archholes(B,1.15,2.3)}); C.brokenwall(K.FX,CHZ0,CHZ1,s=>s<8.6?4.4:2,{...o,holes:[[CHZ0+.65,CHZ0+2.35,0,3.4]]}); C.brokenwall(C.flip(face('x',CHX0)),CHZ0,CHZ1,s=>4.1,o); C.brokenwall(C.flip(face('z',CHZ0)),CHX0,CHX1,s=>4.2,o); C.barrel(CHX0,CHX0+3.2,CHZ0,CHZ1,CHH-.2,{ax:'x',h:2.7,part:'broken',ends:0}); C.badgir(BGX,BGZ,BGH*.66,{w:2.7,part:'broken',k:.8}); rubble(CHX0+.3,CHX1-.3,CHZ0+.3,CHZ1-.3,1.9,60,HEAP); C.sherds(CHX0,CHX1+2,CHZ1,CHZ1+1.6,20,{h:.4}); C.sherds(BRX0+1,BRX1+1,BRZ1,BRZ1+1.6,24,{h:.4}); rubble(GX-3,GX+4,-3,3,1.4,50,{ember:.12}); }
  mesh(V);
},

// low heap: the pad with the burnt skid and gearbox, the horse head flat on the ground, tank stubs in their yard
destroyed2(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,PI}=H, dk=[44,44,42], SW=C.HEAP;
  scorch(-15,17,-14,12); K.pad(C.soot(CON));
  const L=[]; [-1.3,1.3].forEach(z=>bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk)); bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+.6,2.4,2.7,-1.0,.4,[84,88,88]); L.push([bg([PVX-2.4,1,-1.5],[PVX+4,1.4,-4.6],.24,.2,6),[122,114,98]],[bg([PVX+2.4,1,1.5],[PVX+6.6,.8,4.8],.24,.2,6),[122,114,98]],[bg([GX+1.6,1.4,.4],[PVX+7.2,.7,1.8],.6,.6,4),[130,100,46]]); mesh(L);
  headFlat(H,PVX+10.8,4.6,-.5,{q:[156,118,44],q2:[38,100,94]}); wellhead(H,{rod:0}); rubble(PX0+.5,PX1-.5,PZ0+.3,PZ1-.3,1.3,140);
  K.berm(.4,{ml:0,tw:2.2,part:'broken'}); C.brokenwall(face('z',BRZ1),BRX0+1.6,BRX1-1.6,s=>.9+Math.sin(s*1.3)*.8,{kind:'mud',t:.5}); C.sherds(BRX0+1,BRX1-1,BRZ0+1,BRZ1+1.4,60,{h:1.2,k:1.2}); TK.forEach(([x,z],k)=>shell(H,x,z,i=>[1.0,.6,1.4][k]+Math.abs(Math.sin(i*(1.2+k*.3)))*.8,{cols:SOOT})); rubble(BRX0+.4,BRX1-.4,BRZ0+.4,BRZ1-.4,1.4,110);
  const V=[]; V.push([at(cy(1.1,1.1,4.6,18),SPX,1.0,SPZ,0,.4,PI/2),[86,84,80]],[bg([FLX-1,.4,FLZ],[FLX-9,.6,FLZ+3],.3,.3,8),[98,96,92]]); mesh(V); rubble(HTX-2,HTX+2,HTZ-2,HTZ+2,1.6,30,{cols:SW});
  C.solid(K.hut,0,.35,m.deck,.3); C.brokenwall(K.FZ,CHX0,CHX1,s=>1.3+Math.sin(s*1.6),{kind:'mud',y0:.3}); C.badgir(BGX,BGZ,3.6,{w:2.7,part:'broken',k:.8}); C.lay(()=>C.badgir(0,0,7,{w:2.5,part:'broken',k:.8}),[-13.4,1.4,7.4],[0,.4,-1.5]); C.sherds(CHX0+1,CHX1+1.6,CHZ0,CHZ1+1,30,{h:1}); rubble(CHX0,CHX1,CHZ0,CHZ1,1.4,60,{cols:SW});
},
}); }
