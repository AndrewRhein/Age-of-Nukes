// Israeli oil pump (il-oil), 3 × 3 tiles: the same plan as `oil`. Kept: the big nodding pumpjack on its pad with the horse head over the wellhead (all its
// moving parts), the row of three tanks with the catwalk behind it, separator, heater-treater, flare stack, control shelter with its radio mast.
// Israeli: a desert field. Sand-coloured tanks with white rings inside a white rendered yard wall, a pumpjack with white legs and a yellow and white
// head, a pad of sand concrete, the board נפט (oil), a white hut with rounded corners, green shutters and water heaters, a solar field and one date palm.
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
const CHX0=-15.2, CHX1=-8.6, CHZ0=6.0, CHZ1=11.2, CHH=4.4, CHR=1.5;   // control hut, radius of its rounded corners
const PLM=[-6.4,12.6,7.4];                            // date palm beside the hut: x, z, height
const YQ=[222,160,38], Y2=[196,138,30], W=[240,238,230], WP=[226,226,218], DK=[52,60,66], LT=[255,226,160];
const TQ=[[226,208,172],[216,198,162],[234,218,186]], SOOT=[[92,82,68],[70,62,54],[108,96,78],[124,110,90],[60,54,48]], CON=[[206,196,172],[198,187,162],[214,205,182],[190,179,155]], PIPE=[176,180,182];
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
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2; Bm.push([at(GEO(RH-ri,RH*Math.abs(a1-a0)/n-.06,1.4),PVX+Math.cos(a+t)*rr,PVY+Math.sin(a+t)*rr,0,0,0,a+t),shade(o.q?(i%2?q:q2):i%2?q:WP,.1)]); }
    for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n; Bm.push([at(GEO(.3,RH*Math.abs(a1-a0)/n+.04,1.2),PVX+Math.cos(a+t)*(RH+.12),PVY+Math.sin(a+t)*(RH+.12),0,0,0,a+t),[44,46,48]]); }
    [.72,.0,-.72].forEach((dz,j)=>{ for(let i=1;i<n;i+=3){ const a=a0+(a1-a0)*i/n; Bm.push([at(GEO(.9,.09,.06),PVX+Math.cos(a+t)*(RH-.6),PVY+Math.sin(a+t)*(RH-.6),dz?dz:.74,0,0,a+t),shade(q2,.1)]); } });
    // bridle, carrier bar, polished rod down into the stuffing box
    if(o.bridle!==0){ [-.24,.24].forEach(dz=>Bc.push([bg([WHX+.05,PVY+.2,dz],[WHX+.05,3.6,dz],.05,.05,4),[34,34,36]])); bb(Cb,WHX-.3,WHX+.4,3.4,3.65,-.5,.5,dk); Rd.push([bg([WHX+.05,3.4,0],[WHX+.05,1.5,0],.07,.07,6),[214,218,220]]); }
    // walkway and rail along the top of the beam toward the head
    for(let i=0;i<8;i++){ const p=R(.6+i*.8,1.2); Bm.push([at(GEO(.7,.08,.6),p[0],p[1],0,0,0,t),[120,126,130]]); } }
  // gearbox on its pedestal, cranks with counterweights, pitman arms up to the equalizer
  const GB=o.gb||[142,162,172]; bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+1.5,2.4,GY+.75,-1.0,1.0,GB); bb(L,GX-1.5,GX+1.6,GY+.75,GY+.95,-1.1,1.1,GB.map(a=>a*.8)); for(let i=0;i<4;i++) bb(L,GX-1.3+i*.85,GX-1.12+i*.85,2.5,GY+.7,1.0,1.1,GB.map(a=>a*1.15));
  L.push([at(cy(.36,.36,2*CZ+.4,12),GX,GY,0,PI/2),[150,156,160]],[at(cy(.95,.95,.35,18),GX-1.9,2.9,1.32,PI/2),[60,64,66]]);
  const pin=[GX+Math.cos(PHI)*CRK,GY+Math.sin(PHI)*CRK]; [-CZ,CZ].forEach(z=>{ Kc.push([at(GEO(CRK+1.6,.8,.32),(GX+pin[0])/2-Math.cos(PHI)*.6,(GY+pin[1])/2-Math.sin(PHI)*.6,z,0,0,PHI),shade(q,.06)]);
    // counterweights: two heavy blocks on the long end of each crank, striped edge
    [1.0,1.75].forEach((k,j)=>{ const x=GX-Math.cos(PHI)*k*1.2, y=GY-Math.sin(PHI)*k*1.2; const zc=z-(z>0?.44:-.44); Kc.push([at(GEO(1.5,2.3,.55),x,y,zc,0,0,PHI),shade(o.cw||[48,52,56],.06)]); Kc.push([at(GEO(.14,2.35,.6),x+Math.cos(PHI)*.76,y+Math.sin(PHI)*.76,zc,0,0,PHI),[226,226,220]]); });
    const e=R(BT,.15), zp=z+(z>0?.36:-.36); if(o.beam!==0) Pm.push([bg([pin[0],pin[1],zp],[e[0],e[1],zp],.2,.2,6),shade(o.q?q2:WP,.06)]); Kc.push([at(cy(.22,.22,.9,10),pin[0],pin[1],z,PI/2),[40,42,44]]); });
  if(o.beam!==0){ const e=R(BT,.15); Bm.push([at(cy(.2,.2,2*CZ+1.1,8),e[0],e[1],0,PI/2),dk]); }
  // prime mover: motor on a slide base with the belt guard up to the gearbox sheave
  bb(L,-12.6,-9.6,1.0,1.4,-1.3,1.3,dk); L.push([at(cy(.85,.85,2.2,14),-11.2,2.35,0,0,0,PI/2),[52,112,82]]); for(let i=0;i<6;i++) L.push([at(cy(.9,.9,.08,14),-11.9+i*.28,2.35,0,0,0,PI/2),[42,94,68]]); bb(L,-12.4,-12.2,1.4,3.0,-.7,.7,[42,94,68]);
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
const vessel=(H,L,{x=SPX,y=2.4,z=SPZ,r=1.1,len=5.2,q=[214,216,212]}={})=>{ const {at,cy,shade,PI,THREE}=H, n=5; for(let k=0;k<n;k++) L.push([at(cy(r,r,len/n-.06,18),x-len/2+(k+.5)*len/n,y,z,0,0,PI/2),shade(q,.14)]); for(let k=0;k<=n;k++) L.push([at(cy(r+.04,r+.04,.06,18),x-len/2+k*len/n,y,z,0,0,PI/2),q.map(a=>a*.78)]); [-1,1].forEach(s=>L.push([at(new THREE.SphereGeometry(r,14,8,0,2*PI,0,PI/2).scale(1,.55,1),x+s*len/2,y,z,0,0,-s*PI/2),shade(q,.1)])); };
// a tank shell cut to a ragged height per plate column (for the wrecks and the half-built shells)
const shell=(H,x,z,cut,{cols=TQ,y0=.3,rows=5,n=16,h=TKH}={})=>{ const {mesh,at,GEO,shade,pick,PI,add,cy,m}=H, L=[], e=h/rows; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=Math.max(0,Math.min(h,cut(i))); for(let j=0;j<rows;j++){ const a=y0+j*e, b=Math.min(y0+top,a+e)-.05; if(b-a<.2) continue; L.push([at(GEO(2*TR*Math.tan(PI/n)-.05,b-a,.22),x+Math.sin(t)*TR,(a+b)/2,z+Math.cos(t)*TR,0,t,0),shade(pick(cols),.3)]); } } mesh(L); const lo=Math.max(.4,Math.min(...Array.from({length:n},(_,i)=>cut(i)))); add(cy(TR-.05,TR-.05,lo,n),m.black,x,y0+lo/2,z); };
// the horse head lying on the ground: arc plates flat at height y, turned by ry about the vertical
const headFlat=(H,cx,cz,ry,{q=YQ,q2=Y2,y=.62}={})=>{ const {at,GEO,shade,mesh}=H, L=[], a0=.36,a1=-.52,n=10; for(let i=0;i<n;i++){ const a=a0+(a1-a0)*(i+.5)/n, ri=6.3+1.0*Math.abs(i+.5-n/2)/(n/2), rr=(RH+ri)/2, lx=Math.cos(a)*rr-RH+1.4, lz=Math.sin(a)*rr; L.push([at(GEO(RH-ri,1.2,RH*Math.abs(a1-a0)/n-.06),cx+lx*Math.cos(ry)+lz*Math.sin(ry),y,cz-lx*Math.sin(ry)+lz*Math.cos(ry),0,ry-a,0),shade(i%2?q:q2,.14)]); } mesh(L); };


const HEADW={q:YQ,q2:WP};
const kit=H=>{ const C=IL({...H,PRIMER:[[156,174,184],[146,165,176],[137,156,168]]}), {flip}=C, {face,m,mesh,bb,block,shade,pick,at,GEO,glaze}=H, hut={x0:CHX0,x1:CHX1,z0:CHZ0,z1:CHZ1,r:{pp:CHR,np:CHR}}, RFH={kind:'flat',...hut,y:CHH,over:.3,p:.6,bh:.28,t:1.5}, FX=face('x',CHX1), FZ=face('z',CHZ1);
  // sand-coloured concrete pad with cut slabs
  const pad=(cols=CON)=>{ const L=[],o={x0:PX0,x1:PX1,z0:PZ0,z1:PZ1}; block(PX0+.05,PX1-.05,PZ0+.05,PZ1-.05,0,.34,m.slab); C.paving(L,o,.3,.4,{cols,t:1.75,v:.26}); mesh(L); C.wall(face('x',PX1),PZ0,PZ1,.02,.38,'conc',{cols,h:.4}); C.wall(face('z',PZ1),PX0,PX1,.02,.38,'conc',{cols,h:.4}); };
  // tank yard: low rendered wall round the tanks. h = height so far
  const berm=(h=1.3,cols=null)=>{ block(BRX0,BRX1,BRZ0,BRZ1,0,.3,m.deck); [[BRX0,BRX1,BRZ1-.4,BRZ1],[BRX0,BRX1,BRZ0,BRZ0+.4],[BRX0,BRX0+.4,BRZ0,BRZ1],[BRX1-.4,BRX1,BRZ0,BRZ1]].forEach(([a,b,c,d])=>block(a,b,c,d,0,h-.02,m.slab)); const L=[],k=cols||C.WHITEB; C.wall(face('z',BRZ1),BRX0,BRX1,.05,h,k,{h:.8}); C.wall(face('x',BRX1),BRZ0,BRZ1,.05,h,k,{h:.8}); const n=9,e=(BRX1-BRX0+.3)/n; for(let i=0;i<n;i++) bb(L,BRX0-.1+i*e+.01,BRX0-.1+(i+1)*e-.01,h,h+.14,BRZ1-.5,BRZ1+.2,shade(k[i%k.length],.05)); for(let i=0;i<4;i++) bb(L,BRX1-.5,BRX1+.2,h,h+.14,BRZ0+i*1.6+.01,BRZ0+(i+1)*1.6-.01,shade(k[i%k.length],.05)); mesh(L); };
  // white desert hut with rounded corners, deep shaded porch opening. h = wall height so far
  const DR=[CHZ0+.7,CHZ0+2.0,.35,2.9], WIN=[CHX0+2.0,CHX1-2.0,1.75,3.0];
  const walls=(h=CHH,kind='white',{glass=1}={})=>{ C.solid(hut,0,.35,m.slab,.35); C.box(hut,.35,h,kind,{len:1.1,h:.8,core:m.black,hx:[DR],hz:h>1.8?[WIN]:[]}); if(glass){ glaze(FZ,...WIN,3,1,{warm:.35,fr:0}); const L=[]; FZ.bb(L,WIN[0]-.15,WIN[1]+.15,WIN[2]-.18,WIN[2],0,.4,W); FZ.bb(L,WIN[0]-.3,WIN[1]+.3,WIN[3],WIN[3]+.2,0,1.0,W); [WIN[0],WIN[1]].forEach((s,i)=>{ for(let k=0;k<4;k++) FZ.bb(L,i?s:s-.62,i?s+.62:s,WIN[2]+k*.312+.02,WIN[2]+(k+1)*.312-.02,.05,.26,shade(C.GREENSH,.08)); }); mesh(L); C.doors(FX,(DR[0]+DR[1])/2,1.1,2.5,{y0:.35}); } };
  // solar field: tilted near-black panels on white frames
  const pv=(x0,z,n)=>{ const S=[],L=[],t=.62; for(let i=0;i<n;i++){ const x=x0+i*2.1; for(let a=0;a<2;a++) for(let b=0;b<2;b++) S.push([at(GEO(.9,.08,.86),x-.47+a*.94,1.25-(b-.5)*.9*Math.sin(t),z+(b-.5)*.9*Math.cos(t),t,0,0),shade(C.SOLAR,.5)]); L.push([at(GEO(2.0,.07,1.9),x,1.2,z,t,0,0),W]); [-.7,.7].forEach(o=>{ bb(L,x+o-.05,x+o+.05,0,1.6,z-.66,z-.56,[150,156,160]); bb(L,x+o-.05,x+o+.05,0,.75,z+.5,z+.6,[150,156,160]); }); } mesh(L); mesh(S,m.pane); };
  return {C,flip,FX,FZ,hut,RFH,pad,berm,walls,pv,DR,WIN}; };

registerBuilding({ id:'il-oil', name:'Israeli Oil Pump', role:'Pumps crude from a well · 3 × 3 tiles', dist:80, ty:6.8, seed:29,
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
    C.hsign(face('x',PX1-.55),-1.95,2.95,'נפט',{size:1.12,pad:.45}); [-3.2,-.7].forEach(z=>bb(P,PX1-.7,PX1-.5,.4,4.0,z-.1,z+.1,[150,156,160]));
    mesh(P); mesh(Q,m.sign); hazard(face('z',PZ1),PX0,PX1,.38,.46,0,.06,0); }

  // ---------- tank battery inside its concrete wall, catwalk across the tops, stair down ----------
  { K.berm();
    TK.forEach(([x,z])=>silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:.5})); { const E=[]; TK.forEach(([x,z])=>{ [3.4,TKH+.18].forEach(y=>E.push([at(cy(TR+.16,TR+.16,.3,32),x,y,z),W])); for(let i=0;i<16;i++) E.push([at(new THREE.CylinderGeometry(TR-.05,TR-.05,.12,1,1,false,i/16*2*PI,2*PI/16-.04),x,.3+TKH+.2,z),shade(pick(C.WHITEB),.08)]); }); mesh(E); }
    const L=[],y=TKH+.6; bb(L,TK[0][0]-1.2,TK[2][0]+1.2,y-.15,y,TK[0][1]-.6,TK[0][1]+.6,[120,126,130]); [-.62,.62].forEach(o=>{ L.push([bg([TK[0][0]-1.2,y+1.05,TK[0][1]+o],[TK[2][0]+1.2,y+1.05,TK[0][1]+o],.05,.05,4),YEL]); for(let x=TK[0][0]-1.2;x<=TK[2][0]+1.3;x+=1.8) L.push([bg([x,y,TK[0][1]+o],[x,y+1.05,TK[0][1]+o],.05,.05,4),YEL]); });
    // stair from the catwalk down the sunny end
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
    silo(HTX,HTZ,1.5,8.1,{y0:.3,q:C.WHITEB[1],rows:5,n:14,dome:1}); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,CON[0]);
    L.push([bg([HTX+1,1.8,HTZ+.6],[HTX+2,1.8,HTZ+.6],.36,.36,8),[96,104,110]],[bg([HTX+2,1.8,HTZ+.6],[HTX+2,11.6,HTZ+.6],.22,.22,8),[150,156,160]],[at(cy(.34,.34,.4,8),HTX+2,11.7,HTZ+.6),DK]); bb(L,HTX+1.6,HTX+2.6,.2,1.2,HTZ,HTZ+1.2,[214,170,46]);
    
    // vessel to tanks
    pipe(L,[[SPX-2.6,1.2,SPZ],[SPX-4,1.2,SPZ],[SPX-4,1.2,BRZ1+.9]],.16,PIPE); pipe(L,[[HTX-1.5,1.4,HTZ],[SPX+3.6,1.4,HTZ],[SPX+3.6,1.4,SPZ-.6]],.16,PIPE);
    mesh(L); }

  // ---------- flare stack: guyed, knock-out drum at the foot, pilot and tip ----------
  { const L=[]; bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,CON[0]); L.push([at(cy(.9,.9,2.6,14),FLX-1.8,1.6,FLZ+1.4,0,0,PI/2),C.STEELB[0]]); [-1,1].forEach(o=>bb(L,FLX-1.8+o*.8-.2,FLX-1.8+o*.8+.2,0,.8,FLZ+1,FLZ+1.8,[96,104,110]));
    for(let y=2.4;y<FLH-1;y+=2.4) L.push([at(cy(.36,.36,.2,10),FLX,y,FLZ),[120,126,130]]); L.push([at(cy(.32,.32,FLH-.6,10),FLX,(FLH-.6)/2+.3,FLZ),[176,180,182]],[at(cy(.5,.42,1.0,10),FLX,FLH-.1,FLZ),[70,74,78]],[bg([FLX+.5,FLH-3,FLZ],[FLX+.5,FLH+.2,FLZ],.06,.06,4),[150,156,160]]);
    [[2.4,1.4],[-2.2,2.2],[.4,-2.6]].forEach(([a,b])=>{ L.push([bg([FLX,FLH*.7,FLZ],[FLX+a*2.1,.1,FLZ+b*1.4],.035,.035,4),[50,52,54]]); bb(L,FLX+a*2.1-.3,FLX+a*2.1+.3,0,.3,FLZ+b*1.4-.3,FLZ+b*1.4+.3,CON[0]); });
    pipe(L,[[FLX-3.1,1.6,FLZ+1.4],[FLX-3.6,1.6,FLZ+1.4],[FLX-3.6,1.6,SPZ+.3],[SPX+2.8,1.6,SPZ+.3]],.12,[214,170,46]);
    mesh(L); add(cy(.4,.4,1.2,10),m.team,FLX,FLH-2.6,FLZ); add(new THREE.SphereGeometry(.22,8,6),m.flame,FLX,FLH+.55,FLZ); }

  // ---------- control hut: white render with rounded corners, green door, water heaters, radio mast, solar field, date palm ----------
  { const L=[],Q=[]; K.walls(); const y=C.flatroof(K.RFH).top; C.solar(CHX1-1.7,(CHZ0+CHZ1)/2,y,{n:2,k:1.25}); C.solar(CHX1-4.3,(CHZ0+CHZ1)/2,y,{n:2,k:1.25}); C.coolers(CHX0+.9,CHZ0+1.6,y,{n:1,k:1.1});
    // shaded porch on slim posts in front of the door
    C.pergola(CHX1+.05,CHX1+1.9,CHZ0+.1,CHZ0+2.6,.2,2.9,{ax:'z',step:.5}); bb(L,CHX1+.3,CHX1+2.0,0,.2,CHZ0,CHZ0+2.8,CON[1]); K.FX.bb(L,CHZ1-1.9-.4,CHZ1-1.9+.4,1.2,2.6,0,.35,C.STEELB[0]); K.FX.bb(L,CHZ0+2.25,CHZ0+2.75,2.9,3.12,0,.7,DK); K.FX.bb(Q,CHZ0+2.3,CHZ0+2.7,2.8,2.9,.1,.62,LT);
    const mx=CHX0+.6,mz=CHZ0-.9; lattice(L,[mx,0,mz],[mx,11.5,mz],[1,0,0],[0,0,1],.32,[196,200,202],.06); bb(L,mx-.6,mx+.6,0,.3,mz-.6,mz+.6,CON[0]); L.push([at(cy(.6,.6,.2,14),mx+.5,9.6,mz+.3,0,0,PI/2-.3),[226,226,220]],[bg([mx,11.5,mz],[mx,12.6,mz],.05,.03,4),[60,64,66]]); add(new THREE.SphereGeometry(.2,8,6),m.lamp,mx,12.7,mz); mesh(L); mesh(Q,m.sign);
    C.palm(PLM[0],PLM[1],PLM[2],{k:1.1}); K.pv(-3.0,10.2,4);
    // cable tray from the hut to the motor
    const E=[]; for(let z=CHZ0-.4;z>PZ1;z-=1.1) bb(E,CHX1-1.0,CHX1-.8,0,.7,z-.1,z+.1,DK); bb(E,CHX1-1.2,CHX1-.6,.7,.8,PZ1+.1,CHZ0,[150,156,160]); bb(E,-11.6,CHX1-.6,.7,.8,PZ1-.4,PZ1+.1,[150,156,160]); mesh(E); }

  // ---------- props: rod and pipe rack, drums, spare sucker rods ----------
  { const P=[]; for(let i=0;i<6;i++) P.push([bg([-6.6,.5+(i>>1)*.22,6.6+(i%2)*.24],[4.6,.5+(i>>1)*.22,6.6+(i%2)*.24],.08,.08,6),[150,154,156]]); [-5.6,-.6,3.6].forEach(x=>{ bb(P,x-.15,x+.15,0,1.3,6.2,7.4,C.STEELB[3]); bb(P,x-.15,x+.15,0,.4,6.0,7.6,YEL); });
    drum(P,PX1+.6,PZ1+1.6,RED); drum(P,PX1+1.9,PZ1+1.4,[196,176,136]); drum(P,PX1+1.2,PZ1+2.8,C.GREENSH); mesh(P); }
  tufts([[-15.6,4],[15.2,3.6],[3.8,-7],[-1,12.8],[15.8,-14]]);
},
// 1: pad poured round the drilled well, skid laid, the walking beam and gearbox waiting on cribbing, tank yard wall started, blocks for the hut
build1(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,bg,shade,pick,YEL}=H; K.pad(); wellhead(H,{rod:0});
  const L=[],dk=[60,64,66]; [-1.3,1.3].forEach(z=>{ bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk); bb(L,-12.4,PVX+3.2,.95,1.08,z-.42,z+.42,dk); });
  [-4,1,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[176,136,86])); bb(L,-7.0,9.8,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-6.4+i*2,-6.26+i*2,.5,1.48,5.9,6.7,Y2);
  bb(L,-3.6,-.4,0,.3,9.2,11.8,[176,136,86]); bb(L,-3.4,-.6,.3,2.5,9.4,11.6,[142,162,172]); for(let i=0;i<6;i++) L.push([bg([1.4,.4+(i>>1)*.42,9.2+(i%2)*.5],[9.4,.4+(i>>1)*.42,9.2+(i%2)*.5],.2,.2,6),shade(WP,.08)]); [2.4,8].forEach(x=>bb(L,x-.2,x+.2,0,.25,8.8,10.4,[176,136,86]));
  K.berm(.8,C.BLOCK.map(q=>C.K(q,1.55))); C.solid(K.hut,0,.35,m.slab,.35); C.box(K.hut,.35,1.5,C.BLOCK.map(q=>C.K(q,1.55)),{len:.9,h:.4,core:0,hx:[K.DR]}); C.solid(K.hut,.3,1.0,m.dark,-.2); for(let k=0;k<6;k++) bb(L,-12,-4,.3+k*.3,.55+k*.3,-11.4,-9.6,shade(pick(TQ),.1));
  [[PX1+.4,PZ1+.4],[PX1+.4,PZ0-.4]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.6,z-.12,z+.12,YEL)); mesh(L); siteboard(12.4,7.2,0);
},

// 2: samson post up, gearbox and cranks set, the beam still on the ground; tank shells rising ring by ring; hut in blocks under a roof slab being cast
build2(H){
  const K=kit(H), {C}=K, {m,face,siteboard,mesh,bb,scaffold}=H; K.pad(); wellhead(H,{rod:0}); pumpjack(H,{beam:0});
  const L=[]; [-4,1,6].forEach(x=>bb(L,x-.4,x+.4,0,.5,5.2,7.4,[176,136,86])); bb(L,-7.0,9.8,.5,1.45,5.95,6.65,YQ); for(let i=0;i<9;i++) bb(L,-6.4+i*2,-6.26+i*2,.5,1.48,5.9,6.7,Y2); mesh(L); K.berm(1.3,C.BLOCK.map(q=>C.K(q,1.55)));
  shell(H,TK[0][0],TK[0][1],()=>TKH); shell(H,TK[1][0],TK[1][1],()=>TKH*.6); shell(H,TK[2][0],TK[2][1],()=>TKH*.2); scaffold(face('z',BRZ1-.2),TK[0][0]-2,TK[1][0]+2,TKH-1,.2);
  K.walls(2.9,C.BLOCK.map(q=>C.K(q,1.55)),{glass:0}); C.cframe({x0:CHX0+.3,x1:CHX1-.3,z0:CHZ0+.3,z1:CHZ1-.3},[CHH-.4],{y0:2.7,nx:2,nz:1,w:.36,slabs:0,props:0}); C.roofframe({...K.RFH,ax:'x',part:.4,prop:1.2}); siteboard(12.4,7.2,0);
},

// 3: beam up and the horse head going on, tanks closed with the catwalk half laid, vessels and flare set, hut rendered with its roof bare
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,mesh,bb,at,cy,silo}=H; K.pad(); wellhead(H,{rod:0}); pumpjack(H,{bridle:0,noHead:1}); K.berm();
  TK.forEach(([x,z],k)=>k<2?silo(x,z,TR,TKH,{y0:.3,q:TQ[0],dome:0,rows:5,n:16,band:.5}):shell(H,x,z,()=>TKH)); const L=[],y=TKH+.6; TK.slice(0,2).forEach(([x,z])=>[3.4,TKH+.18].forEach(h=>L.push([at(cy(TR+.16,TR+.16,.3,32),x,h,z),W]))); bb(L,TK[0][0]-1.2,TK[1][0]+1.2,y-.15,y,TK[0][1]-.6,TK[0][1]+.6,[120,126,130]);
  vessel(H,L); [-1.6,1.6].forEach(o=>bb(L,SPX+o-.3,SPX+o+.3,0,1.7,SPZ-.9,SPZ+.9,[96,104,110])); silo(HTX,HTZ,1.5,8.1,{y0:.3,q:C.WHITEB[1],rows:5,n:14,dome:0}); bb(L,HTX-1.3,HTX+1.3,0,.3,HTZ-1.3,HTZ+1.3,CON[0]); bb(L,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,CON[0]); L.push([at(cy(.32,.32,FLH*.7,10),FLX,FLH*.35+.3,FLZ),[176,180,182]]);
  [8,12].forEach(x=>bb(L,x-.4,x+.4,0,.3,4.6,7.6,[176,136,86])); mesh(L); headFlat(H,11.4,6.1,0,{y:.9,...HEADW}); K.walls(CHH,'white',{glass:0}); C.roofframe({...K.RFH,ax:'x',part:.7,prop:.3}); siteboard(12.4,9.6,0);
},

// hit hard: the walking beam has come down across the pad, horse head torn off, one tank burst, flare bent over, hut blown open, palm snapped
destroyed1(H){
  const K=kit(H), {C}=K, {m,block,face,rubble,scorch,mesh,bb,bg,at,cy,shade,pick,PI,trim}=H, dk=[44,44,42], SW=C.soot(C.WHITEB), HEAP={cols:[...SW,[60,54,48]]};
  scorch(-15,17,-14,12); K.pad(C.soot(CON)); wellhead(H,{rod:0}); pumpjack(H,{beam:0,q:[132,122,104],q2:[104,96,82],dk,gb:[84,88,88],cw:[40,40,38]});
  const L=[]; L.push([bg([GX+1.2,GY+1.2,-.6],[PVX+6,.9,2.4],.62,.62,4),[142,108,48]],[bg([PVX+.2,PVY-.6,0],[PVX+2.4,PVY-3.6,1.6],.2,.2,4),[104,96,82]]); mesh(L); headFlat(H,PVX+10.8,4.6,-.5,{q:[180,136,46],q2:[160,154,142]});
  K.berm(1.1,SW); shell(H,TK[0][0],TK[0][1],i=>TKH-(i%4)*.4,{cols:SOOT}); shell(H,TK[1][0],TK[1][1],i=>i>3&&i<10?1.2+Math.abs(Math.sin(i))*1.4:TKH*.8-(i%3)*.6,{cols:SOOT}); shell(H,TK[2][0],TK[2][1],i=>4.4+Math.sin(i*1.7)*1.6,{cols:SOOT});
  rubble(BRX0+.5,BRX1-.5,BRZ1-3.4,BRZ1-.5,1.2,70,{ember:.25}); trim(face('z',BRZ1),BRX0+1,BRX0+5,.8,.25);
  const V=[]; V.push([at(cy(1.1,1.1,5.2,18),SPX,1.6,SPZ,0,.3,PI/2-.15),[92,90,86]],[at(cy(1.5,1.5,5.4,18),HTX,2.9,HTZ),[104,100,94]]); bb(V,FLX-1.4,FLX+1.4,0,.3,FLZ-1.4,FLZ+1.4,[130,122,106]); V.push([bg([FLX,.3,FLZ],[FLX,6,FLZ],.32,.32,8),[104,102,98]],[bg([FLX,6,FLZ],[FLX-7.4,2.2,FLZ+2.4],.32,.32,8),[104,102,98]]);
  // hut: ragged white walls, half its slab hanging, one heater left; palm trunk thrown flat
  C.solid(K.hut,0,.35,m.deck,.3); const o={kind:'white',y0:.35,rough:.6}; C.brokenwall(K.FZ,CHX0+.4,CHX1-.4,s=>s<-11?3.9:2.4+Math.sin(s*2)*.5,{...o,holes:[K.WIN]}); C.brokenwall(K.FX,CHZ0,CHZ1-.4,s=>s<8?3.8:1.8,{...o,holes:[K.DR]}); C.brokenwall(C.flip(face('x',CHX0)),CHZ0,CHZ1,s=>4.1,o); C.brokenwall(C.flip(face('z',CHZ0)),CHX0,CHX1,s=>4.2,o); C.brokenroof({...K.RFH,y:CHH-1.2,over:-.2,keep:.42,drop:3}); C.solar(-12.4,7.6,CHH-1.0,{n:1,k:1.25,burnt:1}); rubble(CHX0+.3,CHX1-.3,CHZ0+.3,CHZ1-.3,1.6,50,HEAP); rubble(GX-3,GX+4,-3,3,1.4,50,{ember:.12});
  V.push([bg([PLM[0],0,PLM[1]],[PLM[0]+.2,1.5,PLM[1]+.1],.28,.24,7),[62,50,40]],[bg([PLM[0]+.6,.3,PLM[1]-.4],[PLM[0]+6.0,.35,PLM[1]-1.4],.22,.16,7),[74,60,46]]); for(let i=0;i<9;i++) V.push([bg([PLM[0]+6.0,.4,PLM[1]-1.4],[PLM[0]+6.0+Math.cos(i*.7)*1.7,.12+(i%3)*.3,PLM[1]-1.4+Math.sin(i*.7)*1.6],.12,.05,4),shade([72,66,40],.3)]); mesh(V);
},

// low heap: the pad with the burnt skid and gearbox, the horse head flat on the ground, tank stubs in their yard
destroyed2(H){
  const K=kit(H), {C}=K, {m,block,rubble,scorch,mesh,bb,bg,at,cy,PI}=H, dk=[44,44,42], SW=C.soot(C.WHITEB);
  scorch(-15,17,-14,12); K.pad(C.soot(CON));
  const L=[]; [-1.3,1.3].forEach(z=>bb(L,-12.4,PVX+3.2,.4,1.0,z-.3,z+.3,dk)); bb(L,GX-1.9,GX+1.9,1.0,2.4,-1.4,1.4,dk); bb(L,GX-1.4,GX+.6,2.4,2.7,-1.0,.4,[84,88,88]); L.push([bg([PVX-2.4,1,-1.5],[PVX+4,1.4,-4.6],.24,.2,6),[122,114,98]],[bg([PVX+2.4,1,1.5],[PVX+6.6,.8,4.8],.24,.2,6),[122,114,98]],[bg([GX+1.6,1.4,.4],[PVX+7.2,.7,1.8],.6,.6,4),[130,100,46]]); mesh(L);
  headFlat(H,PVX+10.8,4.6,-.5,{q:[156,118,44],q2:[136,130,120]}); wellhead(H,{rod:0}); rubble(PX0+.5,PX1-.5,PZ0+.3,PZ1-.3,1.3,140);
  K.berm(.7,SW); TK.forEach(([x,z],k)=>shell(H,x,z,i=>[1.0,.6,1.4][k]+Math.abs(Math.sin(i*(1.2+k*.3)))*.8,{cols:SOOT})); rubble(BRX0+.4,BRX1-.4,BRZ0+.4,BRZ1-.4,1.4,110);
  const V=[]; V.push([at(cy(1.1,1.1,4.6,18),SPX,1.0,SPZ,0,.4,PI/2),[86,84,80]],[bg([FLX-1,.4,FLZ],[FLX-9,.6,FLZ+3],.3,.3,8),[98,96,92]]); mesh(V); rubble(HTX-2,HTX+2,HTZ-2,HTZ+2,1.6,30,{cols:SW});
  C.solid(K.hut,0,.35,m.deck,.3); C.brokenwall(K.FZ,CHX0+.4,CHX1-.4,s=>1.3,{kind:'white',y0:.3}); rubble(CHX0,CHX1,CHZ0,CHZ1,1.4,60,{cols:[...SW,[226,222,210],[60,54,48]]});
},
}); }
