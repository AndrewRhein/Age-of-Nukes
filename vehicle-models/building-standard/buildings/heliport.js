// Helipad (game id `heliport`), 3 × 3 tiles. Builds and services helicopters.
// Shape comes from the job: a raised round landing pad on steel legs in the sun, a small curved hangar
// with a helicopter rolling out, a glazed control cab on a short tower, a windsock and a fuel farm.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-18, HX1=-4.2, HZ0=2.6, HZ1=17.4, HE=6.4, HR=4.4;          // hangar box, eaves, vault rise; ridge along X, door on +X end
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // hangar door opening and height
const OX0=-18, OX1=-7, OZ0=-17.6, OZ1=-3.6, OE=7.2;                 // operations block under the tower
const TX=-12.6, TZ=-12.4, TW=2.3, TY=17.6, CW=3.3, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge from the tower to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund

const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], PADC=[[112,118,118],[104,110,112],[120,126,126],[98,104,106]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// pieces shared by the states
function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  // annular sector of the pad, as one tinted piece
  const sector=(r0,r1,a0,a1,y0,y1,cx=PX,cz=PZ)=>{ const s=new THREE.Shape(),n=Math.max(2,Math.ceil((a1-a0)/.1)); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; i?s.lineTo(Math.cos(a)*r1,Math.sin(a)*r1):s.moveTo(Math.cos(a)*r1,Math.sin(a)*r1); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*r0,Math.sin(a)*r0); } const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(cx,y0,cz); return g; };
  // ring of tiles between r0 and r1, n pieces, each its own shade
  const ring=(L,r0,r1,n,y0,y1,cols,{off=0,gap=.07,skip=()=>false}={})=>{ const rm=(r0+r1)/2; for(let i=0;i<n;i++){ if(skip(i)) continue; const a=off+i/n*2*PI; L.push([sector(r0+gap/2,r1-gap/2,a+gap/rm/2,a+2*PI/n-gap/rm/2,y0,y1+(H.R()-.5)*.03),shade(pick(cols),.25)]); } };
  // guard rail along a polyline: two rails and posts
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // horizontal tank along Z built of plates, on concrete saddles
  const htank=(x,z0,z1,r,yc,q=[200,206,204])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(q,.22)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[150,156,158]])); mesh(C); };
  // medium transport helicopter along +X; rotor turned by spin, blades drooped
  const heli=(x,z,turn,{spin=.35,body=[128,138,114],burnt=0,blades=1,rotor=''}={})=>{ const L=[],G=[],D=burnt?[50,48,46]:[46,50,52],B=burnt?[70,66,60]:body,s=q=>shade(q,.12);
    // cabin: lapped panels so the side never reads as one flat face
    bb(L,-2.6,3.6,.9,3.3,-1.25,1.25,s(B)); for(let i=0;i<5;i++) for(let j=0;j<2;j++){ bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,1.25,1.33,s(B)); bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,-1.33,-1.25,s(B)); }
    bb(L,-2.4,3.4,3.3,3.55,-1.1,1.1,s(B.map(a=>a*.92))); bb(L,-1.6,2.6,3.5,4.2,-.85,.85,s(B.map(a=>a*.95))); [-1,1].forEach(o=>{ L.push([bg([2.2,3.85,o*.55],[2.95,3.85,o*.55],.42,.36,10),s(B.map(a=>a*.8))]); L.push([bg([2.95,3.85,o*.55],[3.12,3.85,o*.55],.32,.32,10),D]); });
    // nose and glazed cockpit
    L.push([bg([3.5,2.1,0],[5.9,1.9,0],1.2,.7,10),s(B)]); bb(L,4.4,5.5,.95,1.45,-.7,.7,s(B.map(a=>a*.85)));
    G.push([at(GEO(1.5,1.0,2.0),4.15,2.75,0,0,0,-.55),[58,96,108]],[at(GEO(.9,.7,1.6),5.1,2.15,0,0,0,-.9),[48,84,98]]);
    // tail boom, fin and tail rotor
    L.push([bg([-2.5,2.6,0],[-9.6,3.1,0],.68,.28,10),s(B)]); L.push([at(GEO(2.0,2.5,.16),-10.1,4.1,0,0,0,-.38),s(B)]); L.push([at(GEO(1.8,.12,1.6),-8.6,3.25,0),s(B)]);
    if(blades){ for(let k=0;k<3;k++) L.push([at(GEO(.18,2.6,.2),-10.3,4.6,.28,k*2.1,0,0),D]); }
    // sponsons, wheels, door and steps
    [-1,1].forEach(o=>{ L.push([bg([-1.2,1.15,o*1.45],[1.8,1.15,o*1.45],.42,.46,10),s(B.map(a=>a*.9))]); L.push([at(H.cy(.42,.42,.3,12),-.2,.42,o*1.55,PI/2),[30,28,27]]); L.push([bg([-.2,.42,o*1.4],[-.2,1.1,o*1.1],.08,.08,4),D]); });
    L.push([at(H.cy(.32,.32,.26,12),4.4,.33,0,PI/2),[30,28,27]]); L.push([bg([4.4,.33,0],[4.4,1.0,0],.07,.07,4),D]);
    bb(L,.6,2.0,1.1,2.9,1.33,1.38,s(B.map(a=>a*.82))); bb(G,-1.9,-.6,2.3,2.95,1.32,1.4,[58,96,108]); bb(G,-1.9,-.6,2.3,2.95,-1.4,-1.32,[58,96,108]); if(burnt) G.forEach(e=>e[1]=[30,32,34]);
    if(!burnt){ bb(L,-2.0,-1.2,2.4,2.8,1.36,1.42,[236,236,230]); bb(L,-1.8,-1.4,2.2,3.0,1.36,1.42,[236,236,230]); bb(L,3.0,3.5,2.0,2.3,-1.32,1.32,[60,64,66]); }
    // rotor head and five blades
    L.push([bg([.6,4.2,0],[.6,4.85,0],.22,.18,8),D]); L.push([at(H.cy(.5,.5,.28,10),.6,4.9,0),D]);
    // the main rotor blades are their own mesh on a hub group, so the standing building can turn them
    const RB=[]; if(blades) for(let k=0;k<5;k++){ const a=spin+k/5*2*PI,len=burnt?3.6:7.8,g=GEO(len,.09,.48); g.translate(len/2+.4,0,0); g.rotateZ(burnt?-.25:-.025); g.rotateY(a); RB.push([g,k%2?[56,60,62]:[64,68,70]]); }
    const g=H.mesh(L); g.position.set(x,0,z); g.rotation.y=turn; const q=H.mesh(G,m.pane); q.position.set(x,0,z); q.rotation.y=turn;
    if(RB.length){ const h=H.group(.6,5.0,0,g); if(rotor) h.name=rotor; h.add(H.mesh(RB)); } return g; };
  // the round pad deck: tiles, markings, fascia; full says whether it is finished
  const deck=(y,{marks=1,full=1,part=1}={})=>{ const L=[],K=[];
    c8(L,PX,y-.25,PZ,1.55,.3,shade(PADC[0],.1),16); const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,y-.25,y+.05,PADC,{off:k*.17,skip:i=>i/n>part}); }
    H.add(H.cy(PR-.4,PR-.4,.5,48),m.black,PX,y-.55,PZ);
    ring(K,PR-.4,PR,48,y-1.05,y+.2,[[206,212,214],[196,202,206]],{gap:.04,skip:i=>i/48>part}); mesh(L); mesh(K);
    if(marks){ const M=[],rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      // white H turned to read upright from the game camera
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {sector,ring,rail,htank,heli,deck};
}

registerBuilding({ id:'heliport', name:'Helipad', role:'Builds and services helicopters · 3 × 3 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its five-blade main rotor turns, a fifth of a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=2*Math.PI/5*t; } },

build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,pipe,YEL,RED,BLU,c8,drum,tufts,lattice}=H;
  const {ring,rail,htank,heli,deck}=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};

  // ---------- landing pad: deck on a ring of steel columns, radial girders, net, lights ----------
  { const L=[],S=[];
    for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12);
      const b=(i+1.5)/8*2*PI,x2=PX+Math.cos(b)*PC,z2=PZ+Math.sin(b)*PC; S.push([bg([x,.6,z],[x2,PY*.5,z2],.14,.14,6),STEEL[1]],[bg([x,PY*.5,z],[x2,.6,z2],.14,.14,6),STEEL[1]]); }
    // ring girder and radial cantilevers under the deck
    ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03});
    for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); S.push([bg([PX+Math.cos(a)*PC,PY-1.5,PZ+Math.sin(a)*PC],[PX+Math.cos(a)*(PR-.5),PY-.9,PZ+Math.sin(a)*(PR-.5)],.12,.12,4),STEEL[1]]); }
    mesh(S,m.beam); deck(PY);
    // safety net round the edge: dark mesh on outriggers, yellow lip
    ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68],[66,72,76]],{gap:.06}); ring(L,PR+1.18,PR+1.36,40,PY-.42,PY-.1,[YEL,[214,160,38]],{gap:.03});
    for(let i=0;i<20;i++){ const a=i/20*2*PI; L.push([bg([PX+Math.cos(a)*(PR-.1),PY-.9,PZ+Math.sin(a)*(PR-.1)],[PX+Math.cos(a)*(PR+1.3),PY-.36,PZ+Math.sin(a)*(PR+1.3)],.07,.07,4),DK]); }
    mesh(L);
    // perimeter lights: green inset lights, amber floodlights on four short masts
    { const G=[],Q=[]; for(let i=0;i<16;i++){ const a=(i+.25)/16*2*PI; bb(G,PX+Math.cos(a)*(PR-.2)-.17,PX+Math.cos(a)*(PR-.2)+.17,PY+.15,PY+.38,PZ+Math.sin(a)*(PR-.2)-.17,PZ+Math.sin(a)*(PR-.2)+.17,[110,236,130]); }
      [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); Q.push([bg([x,PY-.4,z],[x,PY+1.6,z],.07,.07,6),DK]); bb(Q,x-.3,x+.3,PY+1.5,PY+1.85,z-.3,z+.3,DK); }); mesh(G,m.sign); mesh(Q); [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); add(new THREE.BoxGeometry(.5,.12,.5),m.lamp,x,PY+1.45,z); }); }
    // windsock on the back-right rim: striped sock streaming off a white mast
    { const a=-1.15,x=PX+Math.cos(a)*(PR+.5),z=PZ+Math.sin(a)*(PR+.5),L2=[]; L2.push([bg([x,PY-.4,z],[x,PY+5.2,z],.1,.08,8),W]); L2.push([bg([x,PY+5.0,z],[x-.2,PY+5.0,z+.9],.06,.06,6),DK]); for(let k=0;k<5;k++){ const t0=k/5,t1=(k+1)/5,r=t=>.62-t*.34,p=t=>[x-.25-t*3.6,PY+5.0-t*.8,z+.9+t*.9]; L2.push([bg(p(t0),p(t1),r(t0),r(t1),12),k%2?[240,240,234]:[236,110,38]]); } mesh(L2); }
    // access stair landing at the footbridge: hatch and step on the deck edge
  }


  // ---------- stair from the pad's front edge to the ground: two flights and a landing ----------
  { const L=[],T=[],xa=8.6,xb=14.4,ym=4.6,ZA=[4.0,5.1],ZB=[5.3,6.4],G=[150,154,156];
    const flight=(x0,y0,x1,y1,z0,z1)=>{ const n=Math.round(Math.abs(y1-y0)/.26); for(let i=0;i<n;i++){ const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t; bb(T,x-.2,x+.2,y-.06,y+.05,z0+.08,z1-.08,shade(G,.15)); } [z0,z1].forEach(z=>L.push([bg([x0,y0-.2,z],[x1,y1-.2,z],.1,.1,4),STEEL[1]])); const zr=z1+.02; L.push([bg([x0,y0+1.05,zr],[x1,y1+1.05,zr],.05,.05,4),YEL]); for(let k=0;k<=4;k++){ const t=k/4; L.push([bg([x0+(x1-x0)*t,y0+(y1-y0)*t,zr],[x0+(x1-x0)*t,y0+(y1-y0)*t+1.05,zr],.05,.05,4),YEL]); } };
    bb(L,5.6,xa,PY-.32,PY-.02,2.2,5.2,G); flight(xa,PY,xb,ym,ZA[0],ZA[1]); bb(L,xb,xb+1.7,ym-.3,ym,3.9,6.5,G); flight(xb,ym,xa,.05,ZB[0],ZB[1]);
    rail(L,[[xb+1.7,3.9],[xb+1.7,6.5]],ym); [[xb+1.5,4.1],[xb+1.5,6.3],[xb+.2,6.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,ym-.3,z-.12,z+.12,STEEL[1])); bb(L,5.8,6.1,0,PY-.3,4.8,5.1,STEEL[1]); bb(L,xa-.6,xa+.6,0,.1,ZB[0],ZB[1],[170,168,162]);
    mesh(L); mesh(T); }
  // ---------- operations block: two storeys, flat roof, ribbon windows ----------
  { const FX=face('x',OX1), FZ=face('z',OZ1);
    block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); const y=flat(OX0,OX1,OZ0,OZ1,OE,{p:.8});
    skin(FX,OZ0+.1,OZ1-.1,.05,2.2,{...panels,holes:[[-9.4,-5.6,0,4.4]]}); skin(FX,OZ0+.1,OZ1-.1,2.2,OE-.05,{holes:[[OZ0+.6,OZ1-.6,4.4,6.2],[-9.4,-5.6,0,4.4]]}); glaze(FX,OZ0+.7,OZ1-.7,4.5,6.1,11,1,{warm:.2});
    skin(FZ,OX0+.1,OX1-.1,.05,2.2,{...panels,holes:[[-12,-9.4,0,3]]}); skin(FZ,OX0+.1,OX1-.1,2.2,OE-.05,{holes:[[OX0+.6,OX1-.6,4.4,6.2],[-12,-9.4,0,3]]}); glaze(FZ,OX0+.7,OX1-.7,4.5,6.1,9,1,{warm:.25});
    // crash tender bay with roller shutter facing the pad
    shutter(FX,-9.2,-5.8,.1,4.2,[178,64,48]); hazard(FX,-9.8,-9.2,0,4.3,0,.55,1); hazard(FX,-5.8,-5.2,0,4.3,0,.55,1); FX.bx(-10,-5,4.3,4.8,0,.9,m.steel);
    posts(FX,[OZ0+.25,OZ1-.25],0,OE,.24,.4); posts(FZ,[OX0+.25,OX1-.25],0,OE,.24,.4); trim(FX,OZ0,OZ1+.3,OE+.4,.5); trim(FZ,OX0,OX1+.3,OE+.4,.5);
    const L=[]; FZ.bb(L,-11.9,-9.5,.1,2.9,0,.34,W); FZ.bb(L,-11.7,-9.7,.15,2.7,.2,.44,[44,98,150]); FZ.bb(L,-12.3,-9.1,3.1,3.3,0,1.5,DK); mesh(L);
    skin(flip(face('x',OX0)),OZ0+.1,OZ1-.1,.05,OE-.05,{}); skin(flip(face('z',OZ0)),OX0+.1,OX1-.1,.05,OE-.05,{});
    unit(-16.2,y,-15.8,2.4,1.2,2.6,1); unit(-16.4,y,-6.4,2.2,1.1,2.2,1); }

  // ---------- control tower: concrete shaft, glazed cab with balcony, antenna mast ----------
  { const x0=TX-TW,x1=TX+TW,z0=TZ-TW,z1=TZ+TW, FX=face('x',x1), FZ=face('z',z1);
    block(x0,x1,z0,z1,OE,TY,m.slab); skin(FX,z0+.05,z1-.05,OE+.8,TY-.05,{...panels,tw:1.55,holes:[[TZ-.5,TZ+.5,OE+1.2,TY-1.2]]}); skin(FZ,x0+.05,x1-.05,OE+.8,TY-.05,{...panels,tw:1.55}); glaze(FX,TZ-.45,TZ+.45,OE+1.3,TY-1.3,1,6,{warm:.3,fr:0});
    trim(FX,z0,z1+.2,TY-1.0,.4); trim(FZ,x0,x1+.2,TY-1.0,.4); skin(flip(face('x',x0)),z0+.05,z1-.05,OE+.8,TY-.05,{...panels,tw:1.55}); skin(flip(face('z',z0)),x0+.05,x1-.05,OE+.8,TY-.05,{...panels,tw:1.55});
    // balcony slab and rail round the cab
    const c0=TX-CW,c1=TX+CW,d0=TZ-CW,d1=TZ+CW; bx(c0-.9,c1+.9,TY,TY+.4,d0-.9,d1+.9,m.slab); const R=[]; rail(R,[[c0-.8,d1+.8],[c1+.8,d1+.8],[c1+.8,d0-.8]],TY+.4,[206,212,214]); mesh(R);
    // cab: glazing on every side, dark mullions, deep overhanging roof
    bx(c0,c1,TY+.4,TY+1.1,d0,d1,m.slab); [face('x',c1),face('z',d1),flip(face('x',c0)),flip(face('z',d0))].forEach((F,k)=>{ const s0=k%2?c0:d0,s1=k%2?c1:d1; glaze(F,s0+.15,s1-.15,TY+1.1,TY+CH,5,2,{warm:.35,fr:0}); });
    bx(c0-.9,c1+.9,TY+CH,TY+CH+.55,d0-.9,d1+.9,m.dark); bx(c0-.6,c1+.6,TY+CH+.55,TY+CH+.7,d0-.6,d1+.6,m.deck);
    const T=[]; [[c0,d0],[c0,d1],[c1,d0],[c1,d1]].forEach(([x,z])=>bb(T,x-.14,x+.14,TY+1.1,TY+CH,z-.14,z+.14,DK)); bb(T,c0-.95,c1+.95,TY+CH+.05,TY+CH+.25,d1+.85,d1+.98,W); bb(T,c1+.85,c1+.98,TY+CH+.05,TY+CH+.25,d0-.95,d1+.95,W); mesh(T);
    // roof: small radar on a pedestal, whips, met mast with the team band
    const y=TY+CH+.7, A=[]; bb(A,TX-.9,TX+.9,y,y+.8,TZ-.9,TZ+.9,[176,182,186]); A.push([bg([TX,y+.8,TZ],[TX,y+1.4,TZ],.18,.18,8),DK]); bb(A,TX-1.9,TX+1.9,y+1.4,y+1.75,TZ-.25,TZ+.25,[214,218,216]);
    A.push([bg([c0+.6,y,d0+.6],[c0+.6,y+6.2,d0+.6],.12,.06,6),W]); [[c1-.4,d0+.4,3.4],[c0+.4,d1-.4,2.6]].forEach(([x,z,h])=>A.push([bg([x,y,z],[x,y+h,z],.05,.03,4),DK])); bb(A,c0+.1,c0+1.1,y+4.4,y+4.55,d0+.55,d0+.65,DK); mesh(A); add(cy(.16,.16,.9,8),m.team,c0+.6,y+5.0,d0+.6); add(new THREE.SphereGeometry(.22,8,6),m.lamp,c0+.6,y+6.3,d0+.6);
    // caged ladder up the sunlit face of the shaft
    const Lg=[]; for(let yy=OE+.8;yy<TY;yy+=.55) FX.bb(Lg,z0+.5,z0+1.2,yy,yy+.08,.3,.42,DK); [z0+.45,z0+1.2].forEach(s=>FX.bb(Lg,s,s+.08,OE+.6,TY+.4,.28,.44,DK)); mesh(Lg); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=TX+TW, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [xa+5.5].forEach(x=>{ bb(L,x-.25,x+.25,OE+.8,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: curved roof, door end facing the pad side, helicopter rolling out ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), IN=HX1-8.5, half=(HZ1-HZ0)/2+.4;
    const prof=(full)=>{ const s=new THREE.Shape(); s.moveTo(HZ0-HC,0); if(!full){ s.lineTo(DZ0-HC,0); s.lineTo(DZ0-HC,DH); s.lineTo(DZ1-HC,DH); s.lineTo(DZ1-HC,0); } s.lineTo(HZ1-HC,0); s.lineTo(HZ1-HC,HE); for(let i=1;i<20;i++){ const t=i/20*PI; s.lineTo(Math.cos(t)*half*.96,HE+Math.sin(t)*HR*.95); } s.lineTo(HZ0-HC,HE); return s; };
    const slab=(x0,x1,full,mt)=>{ const g=new THREE.ExtrudeGeometry(prof(full),{depth:x1-x0,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(x1,0,HC); add(g,mt); };
    slab(HX0+.2,IN,1,m.clad); slab(IN,IN+.2,1,m.inW); slab(HX1-.35,HX1-.05,0,m.clad);
    vault(HX0,HX1,HZ0,HZ1,HE,HR,'x',m.clad,{n:12,ends:0});
    bx(IN,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); bx(IN,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); bx(IN,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW);
    { const Q=[]; [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,HE+2.2,HE+2.4,DZ0+1,DZ1-1,[255,236,190])); mesh(Q,m.sign); }
    // stacked door leaves either side of the opening, hazard posts, header
    shutter(FX,HZ0+.4,DZ0-.15,.1,HE-.1,[188,196,198]); shutter(FX,DZ1+.15,HZ1-.4,.1,HE-.1,[188,196,198]);
    hazard(FX,DZ0-.15,DZ0+.35,0,DH,0,.5,1); hazard(FX,DZ1-.35,DZ1+.15,0,DH,0,.5,1); FX.bx(DZ0-.4,DZ1+.4,DH,DH+.55,0,.8,m.steel);
    skin(FX,HZ0+.3,HZ1-.3,DH+.5,HE+HR,{top:z=>HE+HR*.95*Math.sqrt(Math.max(0,1-((z-HC)/(half*.96))**2))-.25});
    // long side: concrete plinth, high windows, staff door, posts, eave trim
    skin(FZ,HX0+.1,HX1-.1,.05,1.6,{...panels,holes:[[-11.4,-9.2,0,3]]}); skin(FZ,HX0+.1,HX1-.1,1.6,HE-.05,{holes:[[HX0+1,HX1-1,4.2,5.5],[-11.4,-9.2,0,3]]}); glaze(FZ,HX0+1.1,HX1-1.1,4.3,5.4,10,1,{warm:.15});
    posts(FZ,[HX0+.25,-11.2,HX1-.25],0,HE,.24,.4); trim(FZ,HX0,HX1,HE-.35,.5); trim(FX,HZ0,HZ1,HE-.35,.5);
    skin(flip(face('x',HX0)),HZ0+.3,HZ1-.3,.05,HE+HR,{top:z=>HE+HR*.95*Math.sqrt(Math.max(0,1-((z-HC)/(half*.96))**2))-.25}); skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HE-.05,{});
    const L=[],Q=[]; FZ.bb(L,-11.2,-9.4,.1,2.8,0,.34,W); FZ.bb(L,-11.0,-9.6,.15,2.6,.2,.44,[44,98,150]); FZ.bb(L,-11.7,-8.9,3.0,3.2,0,1.4,DK); FZ.bb(L,-11.6,-9.0,0,.2,0,1.1,[190,190,184]);
    [-15.6,-6.6].forEach(s=>{ FZ.bb(L,s-.35,s+.35,3.6,3.85,0,.85,DK); FZ.bb(Q,s-.28,s+.28,3.5,3.6,.1,.8,LT); }); [DZ0-1.0,DZ1+1.0].forEach(s=>{ FX.bb(L,s-.35,s+.35,DH+.9,DH+1.15,0,.9,DK); FX.bb(Q,s-.28,s+.28,DH+.8,DH+.9,.1,.85,LT); });
    FZ.bb(L,HX0,HX1,HE-.1,HE+.15,0,.6,W); [HX0+.5,HX1-.5].forEach(x=>pipe(L,[[x,HE,HZ1+.45],[x,.2,HZ1+.45]],.13,W));
    // bay number board over the door
    FX.bb(L,HC-1.3,HC+1.3,DH+.9,DH+1.9,.1,.3,[44,98,150]); [[-.75,-.45],[-.1,.2],[.5,.8]].forEach(([a,b])=>FX.bb(L,HC+a,HC+b,DH+1.05,DH+1.75,.3,.38,[240,244,244]));
    // ridge vents along the curved roof
    for(let i=0;i<4;i++) bb(L,HX0+2+i*3.2,HX0+3.6+i*3.2,HE+HR+.3,HE+HR+.95,HC-.55,HC+.55,i%2?[176,184,188]:[160,168,172]);
    mesh(L); mesh(Q,m.sign);
    // apron slab and lead-in line, helicopter half out of the door
    const A=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(A,HX1+i*2.3+.05,HX1+(i+1)*2.3-.05,0,.12,DZ0-.6+j*(DZ1-DZ0+1.2)/4+.05,DZ0-.6+(j+1)*(DZ1-DZ0+1.2)/4-.05,shade(pick(CONC),.15)); bb(A,HX1-8,HX1+11.4,.12,.17,HC-.15,HC+.15,YEL); mesh(A);
    heli(HX1+4.2,HC,0,{spin:.9,rotor:'rotor'}); }

  // ---------- fuel farm: two tanks in a low bund, pump skid, hose reel ----------
  { const L=[]; for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(pick(CONC),.15)); for(let i=0;i<4;i++){ bb(L,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(CONC),.15)); bb(L,FX0,FX0+.4,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(CONC),.15)); } for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ0,FZ0+.4,shade(pick(CONC),.15)); bb(L,FX0+.4,FX1-.4,0,.1,FZ0+.4,FZ1-.4,[150,148,142]); mesh(L);
    htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); htank(15.6,FZ0+1.0,FZ1-1.0,1.35,2.2);
    const P=[]; bb(P,FX0+.6,FX0+2.2,.1,1.4,FZ0-2.6,FZ0-.4,[196,62,44]); bb(P,FX0+.5,FX0+2.3,1.4,1.6,FZ0-2.7,FZ0-.3,DK); c8(P,FX0+1.4,1.6,FZ0-1.5,.5,.5,[60,64,66]); pipe(P,[[FX0+1.4,1.0,FZ0-.4],[FX0+1.4,1.0,FZ0+1.2],[12.6,1.0,FZ0+1.2]],.12,[176,182,186]);
    P.push([at(cy(.7,.7,.5,14),FX0+3.6,1.0,FZ0-1.5,PI/2),[196,62,44]],[at(cy(.45,.45,.56,12),FX0+3.6,1.0,FZ0-1.5,PI/2),[30,28,27]]); bb(P,FX0+3.1,FX0+4.1,0,.55,FZ0-1.8,FZ0-1.2,DK);
    // catwalk over the tanks with a yellow rail and a ladder
    bb(P,12.2,16.0,3.75,3.9,FZ0+3,FZ0+4.4,[150,154,156]); rail(P,[[12.2,FZ0+4.4],[16.0,FZ0+4.4]],3.9); for(let yy=.4;yy<3.8;yy+=.5) bb(P,16.9,17.0,yy,yy+.08,FZ0+3.2,FZ0+4.2,DK); [FZ0+3.2,FZ0+4.2].forEach(z=>bb(P,16.9,17.0,0,4.6,z-.04,z+.04,DK));
    mesh(P); }

  // ---------- small things the base uses: drums, tow bar, ground power unit ----------
  { const P=[]; [[-1.6,1.2,BLU],[-.4,1.6,RED],[-1.2,-.2,BLU]].forEach(q=>drum(P,...q)); bb(P,6.2,8.4,.1,1.4,16.0,17.4,[214,170,44]); bb(P,6.3,8.3,1.4,1.55,16.1,17.3,DK); H.wheels(P,[[6.7,16.0],[7.9,16.0],[6.7,17.4],[7.9,17.4]],.3,.2); mesh(P); }
  tufts([[-18,1.6],[17.8,5.4],[9.4,17.6],[-3,17.8],[17.6,-17],[-6,-17.8]]);
},

// 1: pad footings and the first columns, hangar and ops slabs, steel on site
build1(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,c8,PRIMER,YEL,PI}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  const L=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; bb(L,x-1,x+1,0,.45,z-1,z+1,[170,168,162]); if(i<5) c8(L,x,.45,z,.5,i<3?1.3:.6,shade(PRIMER[0],.15),12); }
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,.45,panels); block(OX0,OX1,OZ0,OZ1,0,.45,m.slab);
  steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,upto:.18}); block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,1.6,m.slab);
  for(let k=0;k<5;k++) bb(L,-1,7.6,.1+k*.34,.42+k*.34,10+(k%2)*.3,10.6+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<3;i++) bb(L,-1.6+i*1.1,-.6+i*1.1,0,.9,13.2,16.2,[190,182,160]);
  for(let i=0;i<6;i++) bb(L,HX1+1,HX1+5,.1+(i>>1)*.3,.38+(i>>1)*.3,6+(i%2)*1.6,7.4+(i%2)*1.6,shade([170,176,178],.2));
  [[HX0+.3,HZ0+.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.45,1.8,z-.12,z+.12,YEL)); mesh(L);
  { const B=[]; bb(B,FX0,FX1,0,.3,FZ0,FZ1,[170,168,162]); [[FZ0+1.1],[FZ1-1.1]].forEach(([z])=>[12.6,15.6].forEach(x=>bb(B,x-1.2,x+1.2,.3,.8,z-.4,z+.4,[168,166,160]))); mesh(B); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 2: columns up with the ring girder and radial steel, hangar ribs, ops frame and tower core rising
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,PRIMER,STEEL,PI,THREE}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {ring}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(PRIMER[0],.12),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,PRIMER,{gap:.03}); for(let i=0;i<16;i++){ if(i>10) continue; const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),shade(PRIMER[1],.1)]); }
  // first deck plates laid over the girders
  { const L=[]; ring(L,1.6,PC+.4,14,PY-.6,PY-.45,[[160,158,152],[150,148,144]],{skip:i=>i>6}); mesh(L); }
  mesh(S);
  // hangar: slab, plinth and curved roof ribs
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,1.6,{...panels}); const R=[],half=(HZ1-HZ0)/2+.4;
  for(let x=HX0+.4;x<=HX1-.3;x+=3.4){ [HZ0+.2,HZ1-.2].forEach(z=>bb(R,x-.2,x+.2,0,HE,z-.2,z+.2,shade(PRIMER[0],.12))); for(let i=0;i<10;i++){ const t0=i/10*PI,t1=(i+1)/10*PI; R.push([bg([x,HE+Math.sin(t0)*HR,HC-Math.cos(t0)*(half-.4)],[x,HE+Math.sin(t1)*HR,HC-Math.cos(t1)*(half-.4)],.18,.18,4),shade(PRIMER[1],.12)]); } }
  [HE,HE+HR*.7].forEach(y=>[HC-5,HC+5,HC].forEach(z=>{ const yy=z===HC?HE+HR:y; R.push([bg([HX0+.4,yy,z],[HX1-.3,yy,z],.12,.12,4),shade(PRIMER[2],.12)]); })); mesh(R);
  // ops frame, tower core to half height with scaffold
  block(OX0,OX1,OZ0,OZ1,0,.45,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2}); block(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE/2-.2,OE/2+.1,m.deck);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,12.4,m.slab); skin(face('x',TX+TW),TZ-TW+.05,TZ+TW-.05,OE+.8,12.3,{...panels,tw:1.55}); scaffold(face('z',TZ+TW),TX-TW-.4,TX+TW+.4,12.4,.3);
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 3: deck laid and lit, net half on; hangar clad but door end open; tower cab frame only
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,STEEL,vault,flat,trim,glaze,posts,PI,THREE,add}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {ring,deck,rail,htank}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03}); for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); } mesh(S,m.beam);
  deck(PY,{marks:0,part:.72}); { const L=[]; ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68]],{skip:i=>i>16}); mesh(L); }
  // hangar clad, door end still open frame
  const half=(HZ1-HZ0)/2+.4; block(HX0,HX1-6,HZ0,HZ1,0,HE,m.clad); vault(HX0,HX1,HZ0,HZ1,HE,HR,'x',m.clad,{n:12,ends:0}); bx2();
  function bx2(){ H.bx(HX1-6,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); H.bx(HX1-6,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); H.bx(HX1-6,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW); H.bx(HX1-6.2,HX1-6,0,HE+HR*.9,HZ0+.4,HZ1-.4,m.inW); }
  const FZ=face('z',HZ1); skin(FZ,HX0+.1,HX1-.1,.05,1.6,{...panels}); skin(FZ,HX0+.1,HX1-.1,1.6,HE-.05,{holes:[[HX0+1,HX1-1,4.2,5.5]]}); glaze(FZ,HX0+1.1,HX1-1.1,4.3,5.4,10,1,{warm:.15});
  { const R=[]; [HZ0+.3,DZ0-.2,DZ1+.2,HZ1-.3].forEach(z=>bb(R,HX1-.4,HX1,0,HE+(z===HZ0+.3||z===HZ1-.3?0:HR*.6),z-.2,z+.2,shade(H.PRIMER[0],.1))); bb(R,HX1-.4,HX1,DH,DH+.5,DZ0-.2,DZ1+.2,shade(H.PRIMER[1],.1)); mesh(R); }
  scaffold(face('x',HX1),HZ0+.4,HZ1-.4,HE+1.2,.4);
  // ops block closed, tower shaft finished, cab still a steel cage
  block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); flat(OX0,OX1,OZ0,OZ1,OE,{p:.8}); const FX=face('x',OX1),FZ2=face('z',OZ1); skin(FX,OZ0+.1,OZ1-.1,.05,OE-.05,{holes:[[OZ0+.6,OZ1-.6,4.4,6.2]]}); glaze(FX,OZ0+.7,OZ1-.7,4.5,6.1,11,1,{warm:.2}); skin(FZ2,OX0+.1,OX1-.1,.05,OE-.05,{holes:[[OX0+.6,OX1-.6,4.4,6.2]]}); glaze(FZ2,OX0+.7,OX1-.7,4.5,6.1,9,1,{warm:.2}); trim(FX,OZ0,OZ1+.3,OE+.4,.5);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,OE,TY,m.slab); skin(face('x',TX+TW),TZ-TW+.05,TZ+TW-.05,OE+.8,TY-.05,{...panels,tw:1.55}); skin(face('z',TZ+TW),TX-TW+.05,TX+TW-.05,OE+.8,TY-.05,{...panels,tw:1.55});
  H.bx(TX-CW-.9,TX+CW+.9,TY,TY+.4,TZ-CW-.9,TZ+CW+.9,m.slab); steelframe(TX-CW,TX+CW,TZ-CW,TZ+CW,CH+.4,{nx:2,nz:2,floors:1,brace:0,cols:[[84,94,102],[92,102,110]]});
  { const L=[]; [[TX-CW,TZ-CW],[TX+CW,TZ-CW],[TX-CW,TZ+CW],[TX+CW,TZ+CW]].forEach(([x,z])=>bb(L,x-.15,x+.15,TY+.4,TY+CH+.4,z-.15,z+.15,[84,94,102])); bb(L,TX-CW-.2,TX+CW+.2,TY+CH+.2,TY+CH+.5,TZ-CW-.2,TZ+CW+.2,[84,94,102]); mesh(L); }
  { const B=[]; for(let i=0;i<3;i++) bb(B,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(H.pick(CONC),.15)); for(let i=0;i<4;i++) bb(B,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(H.pick(CONC),.15)); bb(B,FX0,FX1,0,.12,FZ0,FZ1,[150,148,142]); [FZ0+1.1,FZ1-1.1].forEach(z=>bb(B,14.4,16.8,.1,.8,z-.4,z+.4,[168,166,160])); mesh(B); htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 1: hit hard: deck broken and tipped, columns buckled, hangar roof gone, cab blown out
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI}=H, {ring,heli}=kit(H);
  scorch(-18,17.6,-17.6,17.4);
  // pad: five columns still up, the deck slab split and dropped on one side
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC,up=[1,1,.45,1,.3,1,1,.6][i]; c8(S,x,0,z,.5,(PY-1.1)*up,shade([84,80,76],.15),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[110,106,100]); } mesh(S);
  { const L=[],D=[]; const tilt=(g)=>{ g.translate(-PX,-PY,-PZ); g.rotateX(.16); g.rotateZ(-.12); g.translate(PX,PY-1.6,PZ); return g; };
    const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,PY-.25,PY+.05,[[90,86,82],[74,70,66],[104,100,96]],{off:k*.17,skip:i=>{ const a=i/n; return (a>.18&&a<.42)||H.R()<.12; }}); }
    L.forEach(e=>tilt(e[0])); mesh(L); ring(D,PR-.4,PR,48,PY-1.05,PY+.2,[[110,106,100],[92,88,84]],{skip:i=>(i>9&&i<22)||H.R()<.2}); D.forEach(e=>tilt(e[0])); mesh(D); }
  rubble(PX-7,PX+8,PZ-6,PZ+8,2.6,90,{ember:.08});
  // ops block and tower: walls ragged, tower shaft snapped, cab gone
  block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); broken(face('x',OX1),OZ0,OZ1,s=>s<-12?6.4:3.6); broken(face('z',OZ1),OX0,OX1,s=>5.8-Math.abs(s+13)*.4); broken(face('x',OX0+.5),OZ0,OZ1,()=>6.6); broken(face('z',OZ0+.5),OX0,OX1,()=>6.8);
  block(TX-TW+.5,TX+TW-.5,TZ-TW+.5,TZ+TW-.5,0,TY-9,m.dark); broken(face('x',TX+TW),TZ-TW,TZ+TW,s=>TY-4.8-(s-TZ+TW)*1.1,{w:1.5}); broken(face('z',TZ+TW),TX-TW,TX+TW,s=>TY-5.2-(TX+TW-s)*.6,{w:1.5}); broken(face('x',TX-TW+.5),TZ-TW,TZ+TW,s=>TY-7,{w:1.5}); broken(face('z',TZ-TW+.5),TX-TW,TX+TW,s=>TY-6-(s-TX)*.8,{w:1.5}); trim(face('x',TX+TW),TZ-TW,TZ+TW-1.2,TY-7.5,.35);
  // hangar: vault gone, ribs bent, end walls ragged
  block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); broken(face('z',HZ1),HX0,HX1,s=>4.6-Math.abs(s+11)*.25); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:5.4); broken(face('x',HX0+.5),HZ0,HZ1,s=>HE+2-Math.abs(s-HC)*.4); broken(face('z',HZ0+.5),HX0,HX1,()=>5.6);
  { const R=[],half=(HZ1-HZ0)/2; [HX0+3.8,HX0+7.2].forEach((x,k)=>{ for(let i=0;i<5;i++){ const t0=i/10*PI,t1=(i+1)/10*PI; R.push([bg([x,HE+Math.sin(t0)*HR-k,HC-Math.cos(t0)*half],[x+k*.6,HE+Math.sin(t1)*HR-k*1.6,HC-Math.cos(t1)*half],.18,.18,4),[70,62,56]]); } }); mesh(R); }
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,2.6,110,{ember:.1}); rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,2.4,80,{ember:.08});
  // burnt helicopter on the apron, rotor stumps drooping; tanks scorched
  heli(HX1+3.2,HC,.12,{burnt:1});
  { const L=[]; [[12.6,0],[15.6,.2]].forEach(([x,r])=>{ L.push([bg([x,2.2,FZ0+1],[x,2.2-r*4,FZ1-1],1.35,1.35,14),shade([84,80,76],.2)]); }); for(let i=0;i<4;i++) bb(L,FX0+i*1.75,FX0+(i+1)*1.75-.1,0,.6,FZ1-.4,FZ1,shade(pick(BURNT),.2)); mesh(L); }
},

// 2: low heap: column stumps ring the pad site, the bent windsock mast and a tank shell remain
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,c8,PI}=H;
  scorch(-18,17.6,-17.6,17.4); const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,[1.4,.6,1.0,.4,1.2,.8,.5,1.1][i],[74,70,66],12); bb(S,x-.8,x+.8,0,.3,z-.8,z+.8,[96,92,88]); } mesh(S);
  rubble(PX-9,PX+9,PZ-9,PZ+9,1.8,150); block(HX0,HX1,HZ0,HZ1,0,.35,m.deck); broken(face('x',HX0+.5),HZ0,HZ1,()=>1.6); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,1.6,140); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,1.7,110);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,0,1.3,m.dark);
  const L=[]; L.push([bg([PX+Math.cos(-1.15)*(PR+.5),.3,PZ+Math.sin(-1.15)*(PR+.5)],[PX+5,1.2,PZ-12.5],.1,.08,8),[170,166,160]]); L.push([bg([12.6,1.0,FZ0+1],[12.6,.9,FZ1-1.4],1.05,1.05,14),[74,70,66]]); mesh(L);
}});
}
