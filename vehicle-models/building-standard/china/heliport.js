// Chinese helipad (cn-heliport), 4 × 4 tiles: the same plan as `heliport`. Kept: the raised round pad with its H on steel legs, the curved
// hangar with a helicopter rolling out, the control tower on the operations block, footbridge, stair, windsock and fuel farm.
// Chinese: the tower cab wears a tiled hip roof with a second eave below it, green tiled eaves with upturned corners run round the hangar and
// the operations block, the hangar's curved roof is grey-green with red ribs, cream walls, red window frames, a red gate at the hangar door,
// the pad stands on red columns, signs 直升机 (helicopter) and 机库 (hangar), and the helicopter is a Z-20.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-18, HX1=-4.2, HZ0=2.6, HZ1=17.4, HE=7.2, HR=2.9;          // hangar box, eaves, rise of the curved roof; ridge along X, door on +X end
const VX0=HX0+1.6, VX1=HX1-1.6, VZ0=HZ0+1.7, VZ1=HZ1-1.7, VE=HE+1.35;  // the curved roof stands inside the tiled eave
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // hangar door opening and height
const OX0=-18, OX1=-7, OZ0=-17.6, OZ1=-3.6, OE=7.2;                 // operations block under the tower
const TX=-12.6, TZ=-12.4, TW=2.3, TY=17.6, CW=3.3, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge from the tower to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund

// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  hangar:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:1.5,run:1.6,over:.75,lift:.8,flare:.15,kind:'skirt',tw:1.0,th:1.0,rs:.8,...g},
  ops:{x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OE,h:1.2,run:1.4,over:.8,lift:.8,flare:.15,kind:'skirt',tw:1.0,th:1.0,rs:.8,...g},
  tier:{x0:TX-TW,x1:TX+TW,z0:TZ-TW,z1:TZ+TW,y:TY-1.7,h:1.6,run:.1,over:1.7,lift:.8,flare:.1,kind:'skirt',deck:0,tw:.95,th:.95,rs:.8,...g},
  cab:{x0:TX-CW,x1:TX+CW,z0:TZ-CW,z1:TZ+CW,y:TY+CH+.2,h:3.2,over:1.25,lift:1.1,flare:.15,kind:'hip',tw:1.0,th:1.0,rs:.9,...g} }; };
const BCREAM=[[122,112,94],[104,96,82],[136,126,106],[84,78,70],[66,62,56]], GVAULT=[[104,120,112],[94,110,102],[114,130,121],[86,102,95]];
const PORCH=[DZ0-.7,DZ1+.7];                                       // red gate columns at the hangar door
const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], PADC=[[112,118,118],[104,110,112],[120,126,126],[98,104,106]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// pieces shared by the states
function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  const C=CN(H), RF=roofs(C), cream={tw:2.0,th:1.3,cols:C.CREAM,mt:m.any}, base={tw:1.8,th:1.0,cols:C.GRANITE,mt:m.any}, RD=C.RED[0];
  // curved grey-green sheet roof inside the eave, red ribs, small ridge. part = share sheeted, from the far end
  const curve=({part=1,cols=null}={})=>{ const L=[],K=[],D=[],hw=(VZ1-VZ0)/2,n=12,P=i=>[VE+Math.sin(i/n*PI)*HR,HC-Math.cos(i/n*PI)*hw],nx=Math.round((VX1-VX0)/1.7),w=(VX1-VX0)/nx; for(let j=0;j<nx*part;j++) for(let i=0;i<n;i++){ const [a,b]=P(i),[c,d]=P(i+1),l=Math.hypot(c-a,d-b),g=GEO(w-.1,.2,l+.08); g.rotateX(-Math.atan2(c-a,d-b)); g.translate(VX0+(j+.5)*w,(a+c)/2+.08,(b+d)/2); L.push([g,shade(pick(GVAULT),.3)]); const e=GEO(w,.1,l+.06); e.rotateX(-Math.atan2(c-a,d-b)); e.translate(VX0+(j+.5)*w,(a+c)/2,(b+d)/2); D.push(e); }
    for(let k=0;k<=4;k++){ const x=VX0+.1+k*(VX1-VX0-.2)/4; for(let i=0;i<n;i++){ const [a,b]=P(i),[c,d]=P(i+1); K.push([bg([x,a+.24,b],[x,c+.24,d],.17,.17,4),shade(cols?pick(cols):RD,.12)]); } }
    if(L.length){ mesh(L,m.sheetX2); H.add(H.merge(D),m.black); for(let x=VX0;x<VX0+(VX1-VX0)*part-.1;x+=1.4) C.beam(K,[x+.03,VE+HR+.45,HC],[Math.min(VX1,x+1.37),VE+HR+.45,HC],.42,.5,shade(C.GREEN_TILE[3],.2)); }
    mesh(K); };
  // solid end of the curved roof
  const endwall=(x0,x1,mt)=>{ const s=new THREE.Shape(),hw=(VZ1-VZ0)/2; s.moveTo(-hw,VE-.3); s.lineTo(hw,VE-.3); for(let i=0;i<=16;i++) s.lineTo(Math.cos(i/16*PI)*hw*.98,VE+Math.sin(i/16*PI)*HR*.96); const g=new THREE.ExtrudeGeometry(s,{depth:x1-x0,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(x1,0,HC); H.add(g,mt); };
  const arc=z=>VE+HR*Math.sqrt(Math.max(0,1-((z-HC)/((VZ1-VZ0)/2))**2));
  // red frame round a window band
  const redband=(F,a,b,y0,y1,n)=>{ const L=[]; for(let i=0;i<=n;i++) F.bb(L,a+(b-a)*i/n-.12,a+(b-a)*i/n+.12,y0-.05,y1+.05,.05,.42,shade(RD,.12)); F.bb(L,a-.2,b+.2,y1,y1+.22,0,.5,shade(RD,.12)); F.bb(L,a-.2,b+.2,y0-.26,y0,0,.6,shade([238,228,204],.1)); mesh(L); };
  // annular sector of the pad, as one tinted piece
  const sector=(r0,r1,a0,a1,y0,y1,cx=PX,cz=PZ)=>{ const s=new THREE.Shape(),n=Math.max(2,Math.ceil((a1-a0)/.1)); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; i?s.lineTo(Math.cos(a)*r1,Math.sin(a)*r1):s.moveTo(Math.cos(a)*r1,Math.sin(a)*r1); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*r0,Math.sin(a)*r0); } const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(cx,y0,cz); return g; };
  // ring of tiles between r0 and r1, n pieces, each its own shade
  const ring=(L,r0,r1,n,y0,y1,cols,{off=0,gap=.07,skip=()=>false}={})=>{ const rm=(r0+r1)/2; for(let i=0;i<n;i++){ if(skip(i)) continue; const a=off+i/n*2*PI; L.push([sector(r0+gap/2,r1-gap/2,a+gap/rm/2,a+2*PI/n-gap/rm/2,y0,y1+(H.R()-.5)*.03),shade(pick(cols),.25)]); } };
  // guard rail along a polyline: two rails and posts
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // horizontal tank along Z built of plates, on concrete saddles
  const htank=(x,z0,z1,r,yc,q=[200,206,204])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(q,.22)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[150,156,158]])); mesh(C); };
  // Z-20 along +X: low wide cabin, twin engine humps, satcom fairing behind the rotor, kinked tail with stabilator, tail wheel; five blades
  const heli=(x,z,turn,{spin=.35,body=[92,106,86],burnt=0,blades=1,rotor=''}={})=>{ const L=[],G=[],D=burnt?[50,48,46]:[46,50,52],B=burnt?[70,66,60]:body,s=q=>shade(q,.12), gl=[52,84,94];
    bb(L,-2.8,3.4,.75,2.9,-1.3,1.3,s(B)); for(let i=0;i<5;i++) for(let j=0;j<2;j++) [[1.3,1.38],[-1.38,-1.3]].forEach(([p,q])=>bb(L,-2.7+i*1.2+.04,-1.54+i*1.2-.04,.85+j*1.02+.04,1.87+j*1.02,p,q,s(B)));
    // roof deck, engine humps with side exhausts, satcom fairing
    bb(L,-2.6,3.2,2.9,3.12,-1.15,1.15,s(B.map(a=>a*.92))); bb(L,-.7,2.3,3.1,3.75,-.45,.45,s(B)); [-1,1].forEach(o=>{ L.push([bg([-1.5,3.4,o*.78],[1.7,3.4,o*.78],.4,.36,10),s(B.map(a=>a*.88))]); L.push([bg([1.7,3.4,o*.78],[1.92,3.4,o*.78],.29,.29,10),D],[bg([-1.4,3.45,o*.85],[-2.1,3.6,o*1.2],.26,.24,8),D]); });
    L.push([bg([-.8,3.45,0],[-3.4,3.05,0],.5,.26,10),s(B)]);
    // nose: two steps down to a blunt chin, glazed cockpit
    L.push([at(GEO(1.9,1.1,2.4),4.1,1.4,0),s(B)],[at(GEO(1.3,.75,2.0),5.4,1.35,0,0,0,-.12),s(B)],[at(new THREE.SphereGeometry(.34,8,6),5.7,.85,0),D]);
    G.push([at(GEO(1.7,.9,2.2),4.0,2.32,0,0,0,-.5),gl],[at(GEO(.8,.8,2.44),3.6,1.95,0),gl]); bb(L,3.2,4.6,2.0,2.95,-.07,.07,s(B)); bb(L,3.15,3.5,1.2,2.95,-1.32,1.32,s(B));
    // tail boom, kinked fin, stabilator, canted tail rotor, tail wheel
    L.push([bg([-2.6,2.3,0],[-9.0,2.35,0],.8,.36,10),s(B)],[bg([-8.7,2.3,0],[-10.5,4.7,0],.4,.22,6),s(B)],[at(GEO(1.5,2.2,.18),-9.75,3.5,0,0,0,.62),s(B)],[at(GEO(1.0,.12,3.6),-9.2,2.2,0),s(B)]);
    if(blades) for(let k=0;k<2;k++) L.push([at(GEO(.16,2.7,.2),-10.5,4.6,.36,k*1.57+.4,0,0),D]);
    L.push([at(H.cy(.26,.26,.2,10),-8.6,.27,0,PI/2),[30,28,27]],[bg([-8.6,.27,0],[-8.2,1.95,0],.07,.07,4),D]);
    // fixed main wheels on struts, sliding door, windows
    [-1,1].forEach(o=>{ L.push([at(H.cy(.42,.42,.3,12),2.5,.42,o*1.55,PI/2),[30,28,27]],[bg([2.5,.42,o*1.45],[1.7,1.2,o*1.3],.1,.1,5),D],[bg([2.5,.42,o*1.45],[2.7,1.6,o*1.3],.08,.08,4),D]); bb(L,-1.9,.5,.85,2.75,Math.min(o*1.38,o*1.45),Math.max(o*1.38,o*1.45),s(B.map(a=>a*.84))); [[-1.6,-.9],[-.4,.3],[1.0,1.9]].forEach(([a,b])=>bb(G,a,b,1.9,2.55,Math.min(o*1.4,o*1.5),Math.max(o*1.4,o*1.5),gl)); });
    if(burnt) G.forEach(e=>e[1]=[30,32,34]);
    // rotor head and five blades
    L.push([bg([.6,3.7,0],[.6,4.85,0],.22,.18,8),D]); L.push([at(H.cy(.5,.5,.28,10),.6,4.9,0),D]);
    // the main rotor blades are their own mesh on a hub group, so the standing building can turn them
    const RB=[]; if(blades) for(let k=0;k<5;k++){ const a=spin+k/5*2*PI,len=burnt?3.6:7.8,g=GEO(len,.09,.48); g.translate(len/2+.4,0,0); g.rotateZ(burnt?-.25:-.025); g.rotateY(a); RB.push([g,k%2?[56,60,62]:[64,68,70]]); if(!burnt){ const t=GEO(.5,.1,.5); t.translate(7.6,0,0); t.rotateZ(-.025); t.rotateY(a); RB.push([t,[214,170,44]]); } }
    const g=H.mesh(L); g.position.set(x,0,z); g.rotation.y=turn; const q=H.mesh(G,m.pane); q.position.set(x,0,z); q.rotation.y=turn;
    if(RB.length){ const h=H.group(.6,5.0,0,g); if(rotor) h.name=rotor; h.add(H.mesh(RB)); } return g; };
  // the round pad deck: tiles, markings, fascia; full says whether it is finished
  const deck=(y,{marks=1,full=1,part=1}={})=>{ const L=[],K=[];
    c8(L,PX,y-.25,PZ,1.55,.3,shade(PADC[0],.1),16); const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,y-.25,y+.05,PADC,{off:k*.17,skip:i=>i/n>part}); }
    H.add(H.cy(PR-.4,PR-.4,.5,48),m.black,PX,y-.55,PZ);
    ring(K,PR-.4,PR,48,y-1.05,y+.2,[[228,216,188],[216,204,174]],{gap:.04,skip:i=>i/48>part}); ring(K,PR-.42,PR+.05,48,y-.75,y-.45,[RD,C.RED[2]],{gap:.12,skip:i=>i/48>part}); mesh(L); mesh(K);
    if(marks){ const M=[],rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      // white H turned to read upright from the game camera
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {C,RF,cream,base,RD,curve,endwall,arc,redband,sector,ring,rail,htank,heli,deck};
}

registerBuilding({ id:'cn-heliport', name:'Chinese Helipad', role:'Builds and services helicopters · 4 × 4 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its five-blade main rotor turns, a fifth of a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=2*Math.PI/5*t; } },

build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,pipe,YEL,RED,BLU,c8,drum,tufts,lattice}=H;
  const {C,RF,cream,base,RD,curve,endwall,arc,redband,ring,rail,htank,heli,deck}=kit(H);

  // ---------- landing pad: deck on a ring of steel columns, radial girders, net, lights ----------
  { const L=[],S=[];
    for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(RD,.12),12); c8(S,x,.35,z,.66,.4,[196,188,170],12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.9,z,.66,.75,shade(C.BRASS,.12),12);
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
  // ---------- operations block: two storeys in cream stone, tiled eave round a flat roof with solar water heaters ----------
  { const FX=face('x',OX1), FZ=face('z',OZ1);
    block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); const y=C.tileroof({...RF.ops,brackets:0}).top;
    const wx=[[OZ0+.6,OZ1-.6,3.9,5.9],[-9.9,-5.1,0,4.9]], wz=[[OX0+.6,OX1-.6,3.9,5.9],[-12.6,-8.8,0,3.2]];
    skin(FX,OZ0+.1,OZ1-.1,.05,1.1,{...base,holes:wx}); skin(FX,OZ0+.1,OZ1-.1,1.1,OE-.05,{...cream,holes:wx}); glaze(FX,OZ0+.8,-10.2,4.2,5.7,6,1,{warm:.2,fr:0}); redband(FX,OZ0+.8,-10.2,4.2,5.7,3);
    skin(FZ,OX0+.1,OX1-.1,.05,1.1,{...base,holes:wz}); skin(FZ,OX0+.1,OX1-.1,1.1,OE-.05,{...cream,holes:wz}); glaze(FZ,OX0+.8,OX1-.8,4.2,5.7,9,1,{warm:.25,fr:0}); redband(FZ,OX0+.8,OX1-.8,4.2,5.7,5);
    // crash tender bay with roller shutter facing the pad
    shutter(FX,-9.2,-5.8,.1,4.2,[178,52,38]); hazard(FX,-9.8,-9.2,0,4.3,0,.55,1); hazard(FX,-5.8,-5.2,0,4.3,0,.55,1); FX.bx(-10,-5,4.3,4.8,0,.9,m.steel);
    const L=[]; [OZ0+.3,OZ1-.3].forEach(s=>FX.bb(L,s-.3,s+.3,0,OE-.4,0,.42,shade(RD,.12))); [OX0+.3,OX1-.3].forEach(s=>FZ.bb(L,s-.3,s+.3,0,OE-.4,0,.42,shade(RD,.12))); mesh(L);
    C.reddoors(FZ,-10.7,2.0,2.7); C.pent(FZ,-12.6,-8.8,3.15,1.3,{cols:C.GREEN_TILE,h:.6,tw:.7,th:.7});
    skin(flip(face('x',OX0)),OZ0+.1,OZ1-.1,.05,OE-.05,cream); skin(flip(face('z',OZ0)),OX0+.1,OX1-.1,.05,OE-.05,cream);
    unit(-15.4,y,-15.0,1.9,1.1,1.9,1); C.solarheater(-13.2,y,-7.0,{n:2,w:2.2}); }

  // ---------- control tower: cream shaft, second eave, glazed cab with balcony under a tiled hip roof, radar on the finial ----------
  { const x0=TX-TW,x1=TX+TW,z0=TZ-TW,z1=TZ+TW, FX=face('x',x1), FZ=face('z',z1), T0=OE+.8;
    block(x0,x1,z0,z1,OE,TY,m.slab); skin(FX,z0+.05,z1-.05,T0,TY-.05,{...cream,tw:1.55}); skin(FZ,x0+.05,x1-.05,T0,TY-.05,{...cream,tw:1.55,holes:[[TX-.8,TX+.8,OE+2,TY-3.4]]}); C.latwin(FZ,TX-.65,TX+.65,OE+2.2,TY-3.6,{nx:1,ny:4});
    skin(flip(face('x',x0)),z0+.05,z1-.05,T0,TY-.05,{...cream,tw:1.55}); skin(flip(face('z',z0)),x0+.05,x1-.05,T0,TY-.05,{...cream,tw:1.55});
    const E=[]; [[x1,z1],[x1,z0],[x0,z1]].forEach(([x,z])=>bb(E,x-.22,x+.22,OE,TY,z-.22,z+.22,shade(RD,.1))); mesh(E);
    C.tileroof({...RF.tier,band:0}); C.vsign(FX,TZ+.75,14.35,'直升机',{size:1.4});
    // balcony slab and rail round the cab
    const c0=TX-CW,c1=TX+CW,d0=TZ-CW,d1=TZ+CW; bx(c0-.9,c1+.9,TY,TY+.4,d0-.9,d1+.9,m.slab); const R=[]; rail(R,[[c0-.8,d1+.8],[c1+.8,d1+.8],[c1+.8,d0-.8]],TY+.4,[214,204,176]); mesh(R);
    // cab: glazing on every side behind red frames
    bx(c0,c1,TY+.4,TY+1.1,d0,d1,m.slab); [face('x',c1),face('z',d1),flip(face('x',c0)),flip(face('z',d0))].forEach((F,k)=>{ const s0=k%2?c0:d0,s1=k%2?c1:d1; glaze(F,s0+.15,s1-.15,TY+1.1,TY+CH-.2,5,1,{warm:.35,fr:0}); });
    const T=[]; [[c0,d0],[c0,d1],[c1,d0],[c1,d1]].forEach(([x,z])=>bb(T,x-.24,x+.24,TY+.4,TY+CH+.2,z-.24,z+.24,shade(RD,.1))); [TY+.9,TY+CH-.25].forEach(y=>{ bb(T,c0,c1,y,y+.3,d1,d1+.3,shade(RD,.1)); bb(T,c1,c1+.3,y,y+.3,d0,d1,shade(RD,.1)); }); mesh(T);
    const y=C.tileroof({...RF.cab,brackets:0}).top, A=[]; A.push([bg([TX,y+.8,TZ],[TX,y+2.7,TZ],.16,.13,6),DK]); bb(A,TX-1.9,TX+1.9,y+2.5,y+2.9,TZ-.22,TZ+.22,[224,226,222]); A.push([bg([c0-.6,TY+.4,d0-.6],[c0-.6,TY+10.4,d0-.6],.1,.06,6),W]); mesh(A); add(new THREE.SphereGeometry(.22,8,6),m.lamp,c0-.6,TY+10.5,d0-.6);
    // caged ladder up the sunlit face of the shaft
    const Lg=[]; for(let yy=OE+.8;yy<TY-1.6;yy+=.55) FX.bb(Lg,z0+.5,z0+1.2,yy,yy+.08,.3,.42,DK); [z0+.45,z0+1.2].forEach(s=>FX.bb(Lg,s,s+.08,OE+.6,TY-1.2,.28,.44,DK)); mesh(Lg); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=TX+TW, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [xa+5.5].forEach(x=>{ bb(L,x-.25,x+.25,OE+.8,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: curved grey-green roof rising out of a tiled eave, red gate at the door, helicopter rolling out ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), IN=HX1-8.5;
    block(HX0,IN,HZ0,HZ1,0,HE,m.slab); bx(IN,IN+.2,.1,HE,HZ0+.3,HZ1-.3,m.inW); [[HZ0,DZ0],[DZ1,HZ1]].forEach(([a,b])=>bx(HX1-.35,HX1-.02,0,HE,a,b,m.slab)); bx(HX1-.35,HX1-.02,DH,HE,HZ0,HZ1,m.slab);
    bx(IN,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); bx(IN,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); bx(IN,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW);
    C.tileroof({...RF.hangar}); curve(); endwall(VX0,VX0+.3,m.slab); endwall(VX1-.5,VX1-.2,m.black);
    { const G=face('x',VX1-.2),K=[],n=8,w=(VZ1-VZ0-1)/n; for(let i=0;i<n;i++){ const a=VZ0+.5+i*w,t=Math.min(arc(a),arc(a+w))-.3; if(t-VE<.5) continue; glaze(G,a+.03,a+w-.03,VE,t,1,Math.max(1,Math.round((t-VE)/1.3)),{warm:.12,fr:0}); G.bb(K,a-.08,a+.08,VE,t,0,.35,shade(RD,.12)); } mesh(K); C.roofsign(face('x',VX1+.7),HC,VE-.1,'机库',{size:2.0,q:[226,52,36]}); }
    { const Q=[]; [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,HE-.35,HE-.18,DZ0+1,DZ1-1,[255,236,190])); mesh(Q,m.sign); }
    // stacked door leaves either side of the opening, hazard posts, red columns and a painted beam over the door
    shutter(FX,HZ0+.4,DZ0-.15,.1,DH,[196,186,160]); shutter(FX,DZ1+.15,HZ1-.4,.1,DH,[196,186,160]);
    hazard(FX,DZ0-.15,DZ0+.35,0,DH,0,.5,1); hazard(FX,DZ1-.35,DZ1+.15,0,DH,0,.5,1); C.pillars(PORCH.map(z=>[HX1+.62,z]),0,DH+.75,.32); { const P=[]; C.painted(P,FX,HZ0,HZ1,DH+.02,DH+.75,.02,.95); mesh(P); }
    // long side: granite plinth, high windows, staff door, red posts
    const ho=[[HX0+1,HX1-1,3.7,5.6],[-12,-8.6,0,3.3]]; skin(FZ,HX0+.1,HX1-.1,.05,1.1,{...base,holes:ho}); skin(FZ,HX0+.1,HX1-.1,1.1,HE-.05,{...cream,holes:ho}); glaze(FZ,HX0+1.2,HX1-1.2,4.0,5.4,10,1,{warm:.15,fr:0}); redband(FZ,HX0+1.2,HX1-1.2,4.0,5.4,5);
    skin(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HE-.05,cream); skin(flip(face('z',HZ0)),HX0+.1,HX1-.1,.05,HE-.05,cream); skin(flip(face('x',VX0)),VZ0+.2,VZ1-.2,VE-.3,VE+HR,{...cream,top:z=>arc(z)-.15});
    C.reddoors(FZ,-10.3,1.9,2.6); C.pent(FZ,-12.1,-8.5,3.05,1.3,{cols:C.GREEN_TILE,h:.6,tw:.7,th:.7});
    const L=[],Q=[]; [HX0+.35,HX1-.35].forEach(s=>FZ.bb(L,s-.32,s+.32,0,HE-.4,0,.45,shade(RD,.12)));
    [-15.6,-6.4].forEach(s=>{ FZ.bb(L,s-.35,s+.35,3.0,3.25,0,.85,DK); FZ.bb(Q,s-.28,s+.28,2.9,3.0,.1,.8,LT); });
    [HX0+1.1,HX1-1.1].forEach(x=>pipe(L,[[x,HE,HZ1+.3],[x,.2,HZ1+.3]],.12,W)); mesh(L); mesh(Q,m.sign);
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

// 1: pad footings and the first red columns, hangar and ops slabs, steel, roof tiles and columns on site
build1(H){
  const {m,block,face,skin,siteboard,steelframe,mesh,bb,shade,pick,c8,PRIMER,YEL,PI}=H, {C,cream,base,RD}=kit(H);
  const L=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; bb(L,x-1,x+1,0,.45,z-1,z+1,[170,168,162]); if(i<5) c8(L,x,.45,z,.5,i<3?1.9:.9,shade(RD,.15),12); }
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,.45,base); block(OX0,OX1,OZ0,OZ1,0,.45,m.slab); skin(face('x',OX1),OZ0+.1,OZ1-.1,.05,.45,base);
  steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2,upto:.18}); block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,2.2,m.slab); skin(face('x',TX+TW),TZ-TW,TZ+TW,.5,2.2,{...cream,tw:1.55}); skin(face('z',TZ+TW),TX-TW,TX+TW,.5,2.2,{...cream,tw:1.55});
  for(let k=0;k<5;k++) bb(L,-1,7.6,.1+k*.34,.42+k*.34,10+(k%2)*.3,10.6+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<3;i++) L.push([H.at(H.cy(.32,.32,6.4,10),1,.35+(i>>1)*.6,13+(i%2)*.7+(i>>1)*.35,0,0,PI/2),shade(RD,.15)]);
  [[-1.6,6.6],[1.0,6.6],[-14.6,8],[-12,8]].forEach(([x,z])=>{ const y=x<HX1?.45:0; bb(L,x-1,x+1,y,y+.2,z-1,z+1,[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,y+.2+j*.42,y+.58+j*.42,z-.95,z+.95,shade(pick(C.GREEN_TILE),.25)); });
  [[HX0+.3,HZ0+.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.45,1.8,z-.12,z+.12,YEL)); mesh(L);
  { const B=[]; bb(B,FX0,FX1,0,.3,FZ0,FZ1,[170,168,162]); [FZ0+1.1,FZ1-1.1].forEach(z=>[12.6,15.6].forEach(x=>bb(B,x-1.2,x+1.2,.3,.8,z-.4,z+.4,[168,166,160]))); mesh(B); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 2: columns up with the ring girder and radial steel, hangar ribs, ops frame and tower core rising
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,PRIMER,STEEL,PI,THREE}=H, {C,RF,cream,base,RD,curve,ring}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(RD,.12),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,PRIMER,{gap:.03}); for(let i=0;i<16;i++){ if(i>10) continue; const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),shade(PRIMER[1],.1)]); }
  // first deck plates laid over the girders
  { const L=[]; ring(L,1.6,PC+.4,14,PY-.6,PY-.45,[[160,158,152],[150,148,144]],{skip:i=>i>6}); mesh(L); }
  mesh(S);
  // hangar: slab, plinth, posts, bare rafters of the eave with the arch ribs standing inside it
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); skin(face('z',HZ1),HX0+.1,HX1-.1,.05,1.1,base); steelframe(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HE,{nx:4,nz:1,floors:1}); C.roofframe({...RF.hangar,deck:0,wood:0}); curve({part:0,cols:PRIMER});
  { const R=[]; [0,.5,1].forEach(t=>R.push([bg([VX0+.1,VE+Math.sin(t*PI)*HR+.2,HC-Math.cos(t*PI)*(VZ1-VZ0)/2],[VX1-.1,VE+Math.sin(t*PI)*HR+.2,HC-Math.cos(t*PI)*(VZ1-VZ0)/2],.14,.14,4),shade(PRIMER[2],.12)])); mesh(R); } C.pillars(PORCH.map(z=>[HX1+.62,z]),0,DH+.75,.32);
  // ops frame with its eave rafters, tower core to half height with scaffold
  block(OX0,OX1,OZ0,OZ1,0,.45,m.slab); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,OE,{nx:3,nz:3,floors:2}); block(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE/2-.2,OE/2+.1,m.deck); C.roofframe({...RF.ops,deck:0});
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,13.4,m.slab); skin(face('x',TX+TW),TZ-TW+.05,TZ+TW-.05,.5,13.3,{...cream,tw:1.55}); skin(face('z',TZ+TW),TX-TW+.05,TX+TW-.05,.5,13.3,{...cream,tw:1.55}); scaffold(face('z',TZ+TW),TX-TW-.4,TX+TW+.4,13.0,.3);
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 3: deck laid and lit, net half on; hangar clad but door end open; tower cab frame only
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,STEEL,vault,flat,trim,glaze,posts,PI,THREE,add}=H, {C,RF,cream,base,RD,curve,endwall,redband,ring,deck,rail,htank}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(RD,.12),12); c8(S,x,.35,z,.66,.4,[196,188,170],12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.9,z,.66,.75,shade(C.BRASS,.12),12); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03}); for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); } mesh(S,m.beam);
  deck(PY,{marks:0,part:.72}); { const L=[]; ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68]],{skip:i=>i>16}); mesh(L); }
  // hangar walls up, eave tiled except the door end, curved roof half sheeted
  block(HX0,HX1-6,HZ0,HZ1,0,HE,m.slab); H.bx(HX1-6,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); H.bx(HX1-6,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); H.bx(HX1-6,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW);
  const FZ=face('z',HZ1), ho=[[HX0+1,HX1-1,3.7,5.6]]; skin(FZ,HX0+.1,HX1-.1,.05,1.1,base); skin(FZ,HX0+.1,HX1-.1,1.1,HE-.05,{...cream,holes:ho}); glaze(FZ,HX0+1.2,HX1-1.2,4.0,5.4,10,1,{warm:.1,fr:0}); redband(FZ,HX0+1.2,HX1-1.2,4.0,5.4,5);
  C.roofframe({...RF.hangar,part:(sd,u,t)=>{ const r=(HX1-HX0)>(HZ1-HZ0)?[1,1,0,1][sd]:[0,1,1,1][sd]; return !!r; }}); curve({part:.55}); endwall(VX0,VX0+.3,m.slab); C.pillars(PORCH.map(z=>[HX1+.62,z]),0,DH+.75,.32);
  { const R=[]; [HZ0+.3,DZ0-.2,DZ1+.2,HZ1-.3].forEach(z=>bb(R,HX1-.4,HX1,0,HE,z-.2,z+.2,shade(H.PRIMER[0],.1))); bb(R,HX1-.4,HX1,DH,DH+.5,HZ0,HZ1,shade(H.PRIMER[1],.1)); mesh(R); }
  scaffold(face('x',HX1),HZ0+.4,DZ0+2.4,HE-1.4,.9);
  // ops block closed under its tiled eave, tower shaft finished, cab still open posts under bare rafters
  block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); C.tileroof({...RF.ops,band:0}); const FX=face('x',OX1),FZ2=face('z',OZ1); skin(FX,OZ0+.1,OZ1-.1,.05,OE-.05,{...cream,holes:[[OZ0+.6,-10,3.9,5.9],[-9.4,-5.6,0,4.3]]}); FX.bx(-9.4,-5.6,.05,4.3,-.1,.06,m.black); glaze(FX,OZ0+.8,-10.2,4.2,5.7,6,1,{warm:.1,fr:0}); redband(FX,OZ0+.8,-10.2,4.2,5.7,3); skin(FZ2,OX0+.1,OX1-.1,.05,OE-.05,{...cream,holes:[[OX0+.6,OX1-.6,3.9,5.9]]}); glaze(FZ2,OX0+.8,OX1-.8,4.2,5.7,9,1,{warm:.1,fr:0}); redband(FZ2,OX0+.8,OX1-.8,4.2,5.7,5);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,OE,TY,m.slab); skin(face('x',TX+TW),TZ-TW+.05,TZ+TW-.05,OE+.8,TY-.05,{...cream,tw:1.55}); skin(face('z',TZ+TW),TX-TW+.05,TX+TW-.05,OE+.8,TY-.05,{...cream,tw:1.55}); C.roofframe({...RF.tier,part:.5});
  H.bx(TX-CW-.9,TX+CW+.9,TY,TY+.4,TZ-CW-.9,TZ+CW+.9,m.slab);
  { const L=[]; [[TX-CW,TZ-CW],[TX+CW,TZ-CW],[TX-CW,TZ+CW],[TX+CW,TZ+CW]].forEach(([x,z])=>bb(L,x-.24,x+.24,TY+.4,TY+CH+.2,z-.24,z+.24,shade(RD,.1))); mesh(L); } C.roofframe(RF.cab);
  { const B=[]; for(let i=0;i<3;i++) bb(B,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(H.pick(CONC),.15)); for(let i=0;i<4;i++) bb(B,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(H.pick(CONC),.15)); bb(B,FX0,FX1,0,.12,FZ0,FZ1,[150,148,142]); [FZ0+1.1,FZ1-1.1].forEach(z=>bb(B,14.4,16.8,.1,.8,z-.4,z+.4,[168,166,160])); mesh(B); htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 1: hit hard: deck broken and tipped, columns buckled, hangar roof gone, cab blown out
destroyed1(H){
  const {m,block,face,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI}=H, {C,RF,ring,heli}=kit(H), broken=(F,a,b,h,o={})=>H.broken(F,a,b,h,{cols:BCREAM,...o});
  scorch(-18,17.6,-17.6,17.4);
  // pad: five columns still up, the deck slab split and dropped on one side
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC,up=[1,1,.45,1,.3,1,1,.6][i]; c8(S,x,0,z,.5,(PY-1.1)*up,shade([92,38,30],.2),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[110,106,100]); } mesh(S);
  { const L=[],D=[]; const tilt=(g)=>{ g.translate(-PX,-PY,-PZ); g.rotateX(.16); g.rotateZ(-.12); g.translate(PX,PY-1.6,PZ); return g; };
    const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,PY-.25,PY+.05,[[90,86,82],[74,70,66],[104,100,96]],{off:k*.17,skip:i=>{ const a=i/n; return (a>.18&&a<.42)||H.R()<.12; }}); }
    L.forEach(e=>tilt(e[0])); mesh(L); ring(D,PR-.4,PR,48,PY-1.05,PY+.2,[[110,106,100],[92,88,84]],{skip:i=>(i>9&&i<22)||H.R()<.2}); D.forEach(e=>tilt(e[0])); mesh(D); }
  rubble(PX-7,PX+8,PZ-6,PZ+8,2.6,90,{ember:.08});
  // ops block and tower: walls ragged, tower shaft snapped, cab gone
  block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); broken(face('x',OX1),OZ0,OZ1,s=>s<-12?6.4:3.6); broken(face('z',OZ1),OX0,OX1,s=>5.8-Math.abs(s+13)*.4); broken(face('x',OX0+.5),OZ0,OZ1,()=>6.6); broken(face('z',OZ0+.5),OX0,OX1,()=>6.8);
  block(TX-TW+.5,TX+TW-.5,TZ-TW+.5,TZ+TW-.5,0,TY-9,m.dark); broken(face('x',TX+TW),TZ-TW,TZ+TW,s=>TY-4.8-(s-TZ+TW)*1.1,{w:1.5}); broken(face('z',TZ+TW),TX-TW,TX+TW,s=>TY-5.2-(TX+TW-s)*.6,{w:1.5}); broken(face('x',TX-TW+.5),TZ-TW,TZ+TW,s=>TY-7,{w:1.5}); broken(face('z',TZ-TW+.5),TX-TW,TX+TW,s=>TY-6-(s-TX)*.8,{w:1.5}); trim(face('x',TX+TW),TZ-TW,TZ+TW-1.2,TY-8.6,.35);
  // the tiled eave of the ops block hangs in pieces, the second eave still clings to the shaft, the cab roof lies on the rubble
  C.brokenroof({...RF.ops,y:5.4,sag:.7,keep:.42,drop:5.4}); C.brokenroof({...RF.tier,y:11.2,sag:.5,keep:.6,drop:5}); C.brokenroof({...RF.cab,x0:-4.6,x1:-.2,z0:-3.4,z1:1.0,y:1.3,h:2.4,sag:1.0,keep:.6,drop:1.6}); C.tilefall(-7,1,-6,2,50,C.GREEN_TILE);
  // hangar: curved roof gone, eave torn, ribs bent, end walls ragged
  block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); broken(face('z',HZ1),HX0,HX1,s=>4.6-Math.abs(s+11)*.25); broken(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:5.4); broken(face('x',HX0+.5),HZ0,HZ1,s=>HE+1-Math.abs(s-HC)*.3); broken(face('z',HZ0+.5),HX0,HX1,()=>5.6); C.brokenroof({...RF.hangar,y:5.2,sag:.9,keep:.42,drop:5.2});
  { const R=[]; [HX0+3.8,HX0+7.2].forEach((x,k)=>{ bb(R,x-.18,x+.18,0,5.2,HZ0+1.0,HZ0+1.36,[84,46,38]); for(let i=0;i<5;i++){ const p=t=>[x+k*.6*t,5+Math.sin(t*2.3)*(3.4-k),HZ0+1.2+t*7.5]; R.push([bg(p(i/5),p((i+1)/5),.18,.18,4),[96,44,36]]); } }); [4.6,2.8].forEach((h,i)=>R.push([H.at(H.cy(.3,.33,h,10),HX1+.62,h/2,PORCH[i]),[96,36,29]])); mesh(R); }
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,2.6,110,{ember:.1}); rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,2.4,80,{ember:.08}); C.tilefall(HX0+1,HX1+3,HZ0+1,HZ1-.5,70,C.GREEN_TILE,1.6);
  // burnt helicopter on the apron, rotor stumps drooping; tanks scorched
  heli(HX1+3.2,HC,.12,{burnt:1});
  { const L=[]; [[12.6,0],[15.6,.2]].forEach(([x,r])=>{ L.push([bg([x,2.2,FZ0+1],[x,2.2-r*4,FZ1-1],1.35,1.35,14),shade([84,80,76],.2)]); }); for(let i=0;i<4;i++) bb(L,FX0+i*1.75,FX0+(i+1)*1.75-.1,0,.6,FZ1-.4,FZ1,shade(pick(BURNT),.2)); mesh(L); }
},

// 2: low heap: column stumps ring the pad site, the bent windsock mast and a tank shell remain
destroyed2(H){
  const {m,block,face,rubble,scorch,mesh,bb,bg,shade,c8,PI}=H, {C,RF}=kit(H), broken=(F,a,b,h)=>H.broken(F,a,b,h,{cols:BCREAM});
  scorch(-18,17.6,-17.6,17.4); const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,[1.4,.6,1.0,.4,1.2,.8,.5,1.1][i],[92,38,30],12); bb(S,x-.8,x+.8,0,.3,z-.8,z+.8,[96,92,88]); } mesh(S);
  rubble(PX-9,PX+9,PZ-9,PZ+9,1.8,150); block(HX0,HX1,HZ0,HZ1,0,.35,m.deck); broken(face('x',HX0+.5),HZ0,HZ1,()=>1.6); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,1.6,140); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,1.7,110);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,0,1.3,m.dark);
  C.tilefall(HX0+.5,HX1,HZ0+.5,HZ1-.5,90,C.GREEN_TILE,1.4); C.tilefall(OX0+.5,OX1,OZ0+.5,OZ1-.5,80,C.GREEN_TILE,1.5); C.brokenroof({...RF.cab,x0:-12,x1:-7.4,z0:-9.6,z1:-5,y:.9,h:1.5,sag:.8,keep:.6,drop:.9});
  const L=[]; L.push([bg([PX+Math.cos(-1.15)*(PR+.5),.3,PZ+Math.sin(-1.15)*(PR+.5)],[PX+5,1.2,PZ-12.5],.1,.08,8),[170,166,160]]); L.push([bg([12.6,1.0,FZ0+1],[12.6,.9,FZ1-1.4],1.05,1.05,14),[74,70,66]]); mesh(L);
}});
}
