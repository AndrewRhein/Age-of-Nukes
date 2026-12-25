// Israeli heliport (il-heliport), 4 × 4 tiles: the same plan as `heliport`. Kept: the raised round pad on steel legs, the vaulted hangar with a
// helicopter rolling out, the operations block with the glazed control tower, footbridge, stair, windsock and the two fuel tanks.
// Israeli: white over golden stone. The hangar is a smooth white concrete shell on rough Jerusalem stone with arched windows and the board מסוקים
// (helicopters), the operations block is white Bauhaus with a rounded corner, a window ribbon and rows of solar water heaters, the tower is golden
// stone with white fins under a round-cornered cab with white sun-shade slabs. A Saraf gunship with stub wings and mast radar stands at the door.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-18, HX1=-4.2, HZ0=2.6, HZ1=17.4, HE=6.4, HR=4.4;          // hangar box, eaves, vault rise; ridge along X, door on +X end
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // hangar door opening and height
const OX0=-18, OX1=-7, OZ0=-17.6, OZ1=-3.6, OE=7.2;                 // operations block under the tower
const TX=-12.6, TZ=-12.4, TW=2.3, TY=17.6, CW=3.3, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge from the tower to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund

const W=[226,224,214], DK=[52,60,66], LT=[255,226,160], PADC=[[138,128,110],[130,120,103],[146,136,118],[124,115,99]];
const RED=[206,62,40], RW=[238,235,226], GATE=[138,156,166], SANDY=[200,176,128];
const SHELL=[[188,184,172],[176,172,161],[199,195,184],[166,162,151]];                        // white cast panels of the hangar vault
const BLK={x0:OX0+.3,x1:OX1,z0:OZ0+.3,z1:OZ1,r:{pp:2.0}}, OPS={kind:'flat',...BLK,y:OE,over:.4,p:.8,bh:.36};             // operations block and its roof
const SH={x0:TX-TW,x1:TX+TW,z0:TZ-TW,z1:TZ+TW}, CB={x0:TX-CW,x1:TX+CW,z0:TZ-CW,z1:TZ+CW,r:1.5}, WIN=[[TZ-.55,TZ+.55,OE+1.6,TY-1.6]];
let FACE;                                                           // the wall plane maker, set by kit(H)
const flip=F=>({ax:F.ax,p:F.p,sg:-1,bar:(L,a,b,w,d,q)=>FACE(F.ax,F.p-d).bar(L,a,b,w,d,q),bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});

// pieces shared by the states
function kit(H){
  const C=IL(H), {face}=H; FACE=face;
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  // annular sector of the pad, as one tinted piece
  const sector=(r0,r1,a0,a1,y0,y1,cx=PX,cz=PZ)=>{ const s=new THREE.Shape(),n=Math.max(2,Math.ceil((a1-a0)/.1)); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; i?s.lineTo(Math.cos(a)*r1,Math.sin(a)*r1):s.moveTo(Math.cos(a)*r1,Math.sin(a)*r1); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*r0,Math.sin(a)*r0); } const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(cx,y0,cz); return g; };
  // ring of tiles between r0 and r1, n pieces, each its own shade
  const ring=(L,r0,r1,n,y0,y1,cols,{off=0,gap=.07,skip=()=>false}={})=>{ const rm=(r0+r1)/2; for(let i=0;i<n;i++){ if(skip(i)) continue; const a=off+i/n*2*PI; L.push([sector(r0+gap/2,r1-gap/2,a+gap/rm/2,a+2*PI/n-gap/rm/2,y0,y1+(H.R()-.5)*.03),shade(pick(cols),.25)]); } };
  // guard rail along a polyline: two rails and posts
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // yellow and black door jambs; cream moulded band in short stones
  const jamb=(F,s0,s1,y0,y1,d)=>H.hazard(F,s0,s1,y0,y1,0,d,1);
  const band=(F,s0,s1,y0,y1,d)=>{ const L=[],n=Math.max(1,Math.round((s1-s0)/.9)); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.012,s0+(s1-s0)*(i+1)/n-.012,y0,y1,0,d,shade(C.WHITEB[i%3],.06)); mesh(L); };
  // the hangar shell: white cast panels on the arc, a raised rib every fourth panel; x0..x1 limits it, skip leaves panels out
  const half=(HZ1-HZ0)/2+.4, arcp=t=>[-Math.cos(t)*half,HE+Math.sin(t)*HR];
  const shell=(x0,x1,{cols=SHELL,skip=()=>0,dy=0,ribs=1}={})=>{ const L=[],n=11,k=Math.round((x1-x0)/1.5),e=(x1-x0)/k; for(let i=0;i<n;i++){ const [z0,y0]=arcp(i/n*PI),[z1,y1]=arcp((i+1)/n*PI),l=Math.hypot(z1-z0,y1-y0),a=-Math.atan2(y1-y0,z1-z0),c=[(z0+z1)/2,(y0+y1)/2],put=(w,h,x,o,q)=>L.push([at(GEO(w,h,l+.05),x,c[1]+Math.cos(a)*o+dy,HC+c[0]+Math.sin(a)*o,a),shade(q,.09)]); for(let j=0;j<k;j++){ if(skip(i,j,n,k)) continue; put(e-.05,.24,x0+(j+.5)*e,.05+((i+j)%2)*.03,pick(cols)); } if(ribs) for(let j=0;j<=k;j+=3) if(!skip(i,Math.min(j,k-1),n,k)) put(.42,.5,Math.min(x1-.2,Math.max(x0+.2,x0+j*e)),.12,cols[2]); } mesh(L); };
  // operations block: stone foot, white render, a window ribbon that runs round the corner under a white slab
  const opswalls=(glass=1)=>{ const FX=face('x',OX1),FZ=face('z',OZ1),bay=[-9.8,-5.2,0,4.3],dr=[-12,-9.4,0,3],lw=[OX0+1.4,-12.8,1.0,2.7]; C.solid(BLK,0,OE,m.black,-.01); C.box(BLK,.02,1.0,'base',{core:0,k:.7,hx:[bay],hz:[dr]}); C.box(BLK,1.0,4.3,'white',{core:0,len:1.6,h:1.05,hx:[bay],hz:[dr,lw]}); C.box(BLK,6.3,OE,'white',{core:0,len:1.6,h:.9}); if(!glass) return; C.glassband(BLK,4.3,6.3,{rows:1,w:1.2,core:0,warm:.2,post:3}); C.ring(BLK,4.22,{h:.26,d:.32,q:C.WHITEB[1]}); C.ring(BLK,6.38,{h:.3,d:.75,q:C.WHITEB[2]}); H.glaze(FZ,...lw,3,1,{warm:.3,fr:0}); };
  // tower shaft in golden stone with white fins either side of a tall window slot
  const shaft=(glass=1)=>{ C.box(SH,OE,TY,'stone',{k:.82,hx:WIN,hz:[[TX-.55,TX+.55,OE+1.6,TY-1.6]]}); [[face('x',SH.x1),TZ],[face('z',SH.z1),TX]].forEach(([F,c])=>{ if(glass) H.glaze(F,c-.5,c+.5,OE+1.7,TY-1.7,1,6,{warm:.3,fr:0}); else F.bx(c-.55,c+.55,OE+1.6,TY-1.6,0,.04,m.black); const L=[]; [-.72,.72].forEach(o=>{ for(let y=OE+1;y<TY-1;y+=2.1) F.bb(L,c+o-.17,c+o+.17,y+.02,Math.min(TY-.9,y+2.1)-.02,0,.5,shade(C.WHITEB[2],.05)); }); mesh(L); }); };
  // the cab: glass all round with rounded corners between two white slabs
  const cab=()=>{ [[1.0,TY-.05,.5],[.9,TY+CH-.02,.6]].forEach(([g,y,h])=>{ C.solid(CB,y,y+h,m.slab,g); C.ring({x0:CB.x0-g,x1:CB.x1+g,z0:CB.z0-g,z1:CB.z1+g,r:CB.r+g},y+h/2,{h:h-.03,d:.14,q:C.WHITEB[2]}); }); C.solid(CB,TY+.4,TY+CH,m.black,-.04); C.box(CB,TY+.45,TY+1.15,'white',{core:0,len:1.2,h:.7}); C.glassband(CB,TY+1.15,TY+CH,{rows:2,w:1.25,core:0,warm:.3,post:2}); return C.flatroof({...CB,y:TY+CH+.55,over:.45,p:.5,bh:.3,t:1.6}).top; };
  // horizontal tank along Z built of plates, on concrete saddles
  const htank=(x,z0,z1,r,yc,q=[200,206,204])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(j===2?SANDY:q,.16)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[150,156,158]])); mesh(C); };
  // Saraf gunship along +X, simplified from vehicles/24-il-saraf.js: stepped tandem cockpit, stub wings with rockets and missiles, four blades, radar on the mast
  const heli=(x,z,turn,{spin=.35,body=[160,149,112],burnt=0,blades=1,rotor=''}={})=>{ const L=[],G=[],D=burnt?[40,38,36]:[46,50,52],B=burnt?[70,66,60]:body,d=B.map(a=>a*.86),s=q=>shade(q,.12),gl=burnt?[30,32,34]:[58,96,108];
    // body: panels over a narrow core, cheek fairings
    bb(L,-2.3,2.5,.8,2.25,-.6,.6,s(d)); for(let i=0;i<4;i++) for(let j=0;j<2;j++) [-1,1].forEach(o=>bb(L,-2.25+i*1.2+.03,-1.08+i*1.2,.86+j*.7,1.52+j*.7,o>0?.6:-.68,o>0?.68:-.6,s(B)));
    [-1,1].forEach(o=>{ for(let i=0;i<4;i++) bb(L,-.8+i*1.05+.02,.24+i*1.05,.72+(i===3?.12:0),1.5,o>0?.62:-1.08,o>0?1.08:-.62,s(i%2?B:d)); L.push([bg([3.35,1.12,o*.8],[4.0,1.2,o*.45],.38,.2,8),s(d)]); });
    L.push([bg([-2.2,1.6,0],[-3.4,1.75,0],.82,.55,10),s(B)]); for(let i=0;i<4;i++) L.push([bg([-3.4-i*1.45,1.75+i*.1,0],[-4.83-i*1.45,1.85+i*.1,0],.55-i*.08,.48-i*.08,10),s(i%2?d:B)]);
    // nose with the sensor turret, stepped cockpit: gunner low in front, pilot behind
    bb(L,2.5,3.9,.85,1.75,-.52,.52,s(B)); L.push([bg([3.9,1.3,0],[4.55,1.2,0],.46,.3,10),s(d)]); L.push([at(H.cy(.26,.26,.7,10),4.5,1.02,0,PI/2),D]); [[2.05,3.3,2.05,-.5],[.75,1.95,2.72,-.42]].forEach(([a,b,y,r],k)=>{ bb(G,a,b-.25,1.7+k*.5,y+.35,-.5,.5,gl); G.push([at(GEO(.8,.1,.96),b+.05,y+.06,0,0,0,r-.35),burnt?gl:[74,116,126]]); bb(L,a-.06,a+.08,1.7+k*.5,y+.42,-.54,.54,s(d)); bb(L,a,b-.2,y+.33,y+.4,-.12,.12,s(d)); });
    // engines on the shoulders, mast
    bb(L,-2.0,.7,2.25,2.95,-.5,.5,s(d)); [-1,1].forEach(o=>{ L.push([bg([-1.9,2.42,o*.86],[.35,2.42,o*.86],.4,.42,10),s(B)],[bg([-2.7,2.55,o*1.0],[-1.9,2.42,o*.86],.3,.36,8),D],[bg([.35,2.42,o*.86],[.5,2.42,o*.86],.3,.3,8),D]); });
    L.push([bg([.1,2.9,0],[.1,3.6,0],.2,.16,8),D]); L.push([at(H.cy(.42,.42,.2,10),.1,3.66,0),D]); L.push([bg([.1,3.7,0],[.1,4.0,0],.12,.12,6),D]); if(!burnt) L.push([at(H.cy(.62,.62,.5,14),.1,4.25,0),s([176,166,130])],[at(H.cy(.4,.62,.18,14),.1,4.58,0),s([176,166,130])]);
    // stub wings: rocket pod outside, four missiles inside
    [-1,1].forEach(o=>{ bb(L,-.45,.75,1.42,1.62,o>0?.6:-2.5,o>0?2.5:-.6,s(B)); if(burnt) return; L.push([bg([-.9,1.05,o*2.2],[1.05,1.05,o*2.2],.27,.27,10),s([150,142,108])],[bg([1.05,1.05,o*2.2],[1.12,1.05,o*2.2],.22,.22,10),D]); [[0,1.22],[.36,1.22],[0,.9],[.36,.9]].forEach(([q,y])=>L.push([bg([-.7,y,o*(1.36+q)],[.75,y,o*(1.36+q)],.11,.11,6),D],[bg([.75,y,o*(1.36+q)],[.92,y,o*(1.36+q)],.11,.04,6),[206,190,120]])); });
    // tail: fin, stabilator, rotor on the left side, wheels, gun
    L.push([at(GEO(1.0,2.5,.18),-9.35,3.0,0,0,0,-.3),s(B)]); L.push([at(GEO(.8,.1,3.0),-9.1,1.55,0),s(d)]); if(blades) for(let k=0;k<4;k++) L.push([at(GEO(.16,1.4,.08),-9.6+Math.sin(k*PI/2+.5)*.68,3.7+Math.cos(k*PI/2+.5)*.68,-.3,0,0,-(k*PI/2+.5)),D]);
    [-1,1].forEach(o=>L.push([at(H.cy(.42,.42,.28,12),1.35,.42,o*1.02,PI/2),[30,28,27]],[bg([1.35,.42,o*.95],[.7,1.1,o*.7],.09,.09,5),D])); L.push([at(H.cy(.24,.24,.16,10),-8.9,.24,0,PI/2),[30,28,27]],[bg([-8.9,.24,0],[-8.6,1.7,0],.08,.08,5),D]); L.push([bg([2.7,.6,0],[4.3,.52,0],.06,.05,5),D]); bb(L,2.5,3.1,.42,.85,-.16,.16,D);
    if(!burnt) bb(L,-4.9,-4.5,1.4,2.3,-.5,.5,[196,176,128]);
    // the main rotor blades are their own mesh on a hub group, so the standing building can turn them
    const RB=[]; if(blades) for(let k=0;k<4;k++){ const a=spin+k/4*2*PI,len=burnt?3.2:6.9,g=GEO(len,.09,.54); g.translate(len/2+.4,0,0); g.rotateZ(burnt?-.25:-.025); g.rotateY(a); RB.push([g,k%2?[56,60,62]:[64,68,70]]); if(!burnt){ const t=GEO(.45,.1,.55); t.translate(len+.1,0,0); t.rotateZ(-.025); t.rotateY(a); RB.push([t,[214,170,60]]); } }
    const g=H.group(x,0,z), bd=H.mesh(L), q=H.mesh(G,m.pane); g.rotation.y=turn; g.scale.setScalar(1.13); g.add(bd); g.add(q);
    if(RB.length){ const h=H.group(.1,3.72,0,g); if(rotor) h.name=rotor; h.add(H.mesh(RB)); } return g; };
  // the round pad deck: tiles, markings, fascia; full says whether it is finished
  const deck=(y,{marks=1,full=1,part=1}={})=>{ const L=[],K=[];
    c8(L,PX,y-.25,PZ,1.55,.3,shade(PADC[0],.1),16); const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,y-.25,y+.05,PADC,{off:k*.17,skip:i=>i/n>part}); }
    H.add(H.cy(PR-.4,PR-.4,.5,48),m.black,PX,y-.55,PZ);
    ring(K,PR-.4,PR,40,y-1.05,y+.2,[RW],{gap:.04,skip:i=>i/40>part}); mesh(L); mesh(K);
    if(marks){ const M=[];
      // white H turned to read upright from the game camera
      const rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {C,jamb,band,shell,opswalls,shaft,cab,half,arcp,sector,ring,rail,htank,heli,deck};
}

registerBuilding({ id:'il-heliport', name:'Israeli Heliport', role:'Builds and services helicopters · 4 × 4 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its four-blade main rotor turns, a quarter of a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=2*Math.PI/4*t; } },

build(H){
  const {skin,CONC,THREE,add,extrude,root,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,vault,pipe,YEL,RED,BLU,c8,drum,tufts,lattice}=H;
  const {C,jamb,band,shell,opswalls,shaft,cab,ring,rail,htank,heli,deck}=kit(H), panels={tw:2.3,th:1.5,cols:CONC,mt:m.any};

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
    { const a=-1.15,x=PX+Math.cos(a)*(PR+.5),z=PZ+Math.sin(a)*(PR+.5),L2=[]; for(let k=0;k<6;k++) L2.push([bg([x,PY-.4+k*.94,z],[x,PY-.4+(k+1)*.94,z],.12,.11,8),k%2?RED:RW]); L2.push([bg([x,PY+5.0,z],[x-.2,PY+5.0,z+.9],.06,.06,6),DK]); for(let k=0;k<5;k++){ const t0=k/5,t1=(k+1)/5,r=t=>.62-t*.34,p=t=>[x-.25-t*3.6,PY+5.0-t*.8,z+.9+t*.9]; L2.push([bg(p(t0),p(t1),r(t0),r(t1),12),k%2?[240,240,234]:[206,50,36]]); } mesh(L2); }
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
    opswalls(); const y=C.seamroof(OPS).top;
    // crash tender bay with roller shutter facing the pad
    shutter(FX,-9.2,-5.8,.1,4.0,RED); jamb(FX,-9.7,-9.2,0,4.0,.42); jamb(FX,-5.8,-5.3,0,4.0,.42); C.doors(FZ,-10.7,1.7,2.7); C.brow(FZ,-12.2,-9.2,3.05,{d:1.1});
    [-8.8,-12.2,-15.8].forEach(x=>C.solar(x,-6.7,y,{n:2,k:1.3})); C.coolers(-16.2,-12.6,y,{n:2,k:1.2}); }

  // ---------- control tower: stone shaft, glazed cab between white slabs, antenna mast ----------
  { const x1=TX+TW,z0=TZ-TW,z1=TZ+TW, FX=face('x',x1), FZ=face('z',z1); shaft(); trim(FX,z0,z1+.2,TY-.75,.4); trim(FZ,TX-TW,x1+.2,TY-.75,.4);
    const y=cab(), c0=CB.x0,c1=CB.x1,d0=CB.z0,d1=CB.z1, R=[]; { const o={x0:c0-.8,x1:c1+.8,z0:d0-.8,z1:d1+.8,r:2.2}, S=C.segs(o,0,1.4); [.55,1.05].forEach(h=>C.strip(R,S,TY+.45+h-.04,TY+.45+h+.04,-.04,.04,[206,212,214],{v:0,gap:0})); S.forEach(s=>bb(R,s.a[0]-.04,s.a[0]+.04,TY+.4,TY+1.5,s.a[1]-.04,s.a[1]+.04,[206,212,214])); mesh(R); }
    // roof: small radar on a pedestal, whips, met mast with the team band
    const A=[]; bb(A,TX-.9,TX+.9,y,y+.8,TZ-.9,TZ+.9,C.WHITEB[1]); A.push([bg([TX,y+.8,TZ],[TX,y+1.4,TZ],.18,.18,8),DK]); bb(A,TX-1.9,TX+1.9,y+1.4,y+1.75,TZ-.25,TZ+.25,[214,218,216]);
    A.push([bg([c0+.9,y,d0+.9],[c0+.9,y+6.2,d0+.9],.12,.07,6),W]); [[c1-1.1,d0+1.1,3.4],[c0+1.1,d1-1.1,2.6]].forEach(([x,z,h])=>A.push([bg([x,y,z],[x,y+h,z],.05,.03,4),DK])); bb(A,c0+.4,c0+1.4,y+3.4,y+3.55,d0+.85,d0+.95,DK); mesh(A); add(cy(.16,.16,.9,8),m.team,c0+.9,y+4.2,d0+.9); add(new THREE.SphereGeometry(.22,8,6),m.lamp,c0+.9,y+6.3,d0+.9);
    // caged ladder up the sunlit face of the shaft
    const Lg=[]; for(let yy=OE+.8;yy<TY-.2;yy+=.55) FX.bb(Lg,z0+.3,z0+1.0,yy,yy+.08,.3,.42,DK); [z0+.25,z0+1.0].forEach(s=>FX.bb(Lg,s,s+.08,OE+.6,TY,.28,.44,DK)); mesh(Lg); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=TX+TW, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [xa+5.5].forEach(x=>{ bb(L,x-.25,x+.25,OE+.8,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: curved roof, door end facing the pad side, helicopter rolling out ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), IN=HX1-8.5, half=(HZ1-HZ0)/2+.4;
    const prof=(full)=>{ const s=new THREE.Shape(); s.moveTo(HZ0-HC,0); if(!full){ s.lineTo(DZ0-HC,0); s.lineTo(DZ0-HC,DH); s.lineTo(DZ1-HC,DH); s.lineTo(DZ1-HC,0); } s.lineTo(HZ1-HC,0); s.lineTo(HZ1-HC,HE); for(let i=1;i<20;i++){ const t=i/20*PI; s.lineTo(Math.cos(t)*half*.96,HE+Math.sin(t)*HR*.95); } s.lineTo(HZ0-HC,HE); return s; };
    const slab=(x0,x1,full,mt)=>{ const g=new THREE.ExtrudeGeometry(prof(full),{depth:x1-x0,bevelEnabled:false}); g.rotateY(-PI/2); g.translate(x1,0,HC); add(g,mt); };
    slab(HX0+.2,IN,1,m.clad); slab(IN,IN+.2,1,m.inW); slab(HX1-.35,HX1-.05,0,m.clad);
    shell(HX0-.5,HX1+.5);
    bx(IN,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); bx(IN,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); bx(IN,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW);
    { const Q=[]; [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,HE+2.2,HE+2.4,DZ0+1,DZ1-1,[255,236,190])); mesh(Q,m.sign); }
    // stacked door leaves either side of the opening, hazard posts, header
    { const L=[]; [[HZ0+.45,DZ0-.15],[DZ1+.15,HZ1-.45]].forEach(([a,b])=>{ FX.bb(L,a,b,.1,HE-.1,.02,.12,GATE.map(v=>v*.7)); for(let j=0;j<4;j++) FX.bb(L,a+.12,b-.12,.25+j*1.5,1.6+j*1.5,.12,.22,shade(GATE,.12)); }); mesh(L); }
    jamb(FX,DZ0-.15,DZ0+.35,0,DH,.5); jamb(FX,DZ1-.35,DZ1+.15,0,DH,.5); FX.bx(DZ0-.4,DZ1+.4,DH,DH+.55,0,.8,m.steel);
    const top=z=>HE+HR*.95*Math.sqrt(Math.max(0,1-((z-HC)/(half*.96))**2))-.2; C.wall(FX,HZ0+.1,HZ1-.1,DH+.5,HE+HR,'stone',{k:.95,top}); { const L=[]; for(let i=0;i<12;i++){ const a=i/12*PI,b=(i+1)/12*PI; FX.bar(L,[HC-Math.cos(a)*(half-.35),HE+Math.sin(a)*(HR-.3)],[HC-Math.cos(b)*(half-.35),HE+Math.sin(b)*(HR-.3)],.62,.62,shade(C.WHITEB[2],.05)); } mesh(L); };
    // long side: stone foot, ochre render, shuttered windows, staff door
    const AW=[-15.9,-13.0,-7.2].map(s=>[s,1.5]), DD=[-11.4,-9.2,0,3]; C.wall(FZ,HX0,HX1,.05,HE-.05,'stone',{k:.95,holes:[...C.archholes(AW,1.7,3.1),DD]}); C.archwins(FZ,AW,1.7,3.1,{warm:.2}); { const B=flip(face('z',HZ0)),Pb=C.spread(HX0,HX1,4).map(s=>[s,3.4]); C.wall(B,HX0,HX1,.05,HE-.05,'stone',{k:.95,holes:C.holes(Pb,1.3,2.3)}); C.windows(B,Pb,1.3,2.3,{style:'plain'}); }
    trim(FZ,HX0,HX1,HE-.35,.6); trim(FX,HZ0,DZ0-.1,HE-.35,.5); trim(FX,DZ1+.1,HZ1,HE-.35,.5);
    C.wall(flip(face('x',HX0)),HZ0+.1,HZ1-.1,.05,HE+HR,'stone',{k:.95,top});
    const L=[],Q=[]; FZ.bb(L,-11.2,-9.4,.1,2.8,0,.34,W); FZ.bb(L,-11.0,-9.6,.15,2.6,.2,.44,C.GREENDK); FZ.bb(L,-11.7,-8.9,3.0,3.2,0,1.2,C.WHITEB[2]); FZ.bb(L,-11.6,-9.0,0,.2,0,1.1,[190,190,184]);
    [-10.3].forEach(s=>{ FZ.bb(L,s-.35,s+.35,3.6,3.85,0,.85,DK); FZ.bb(Q,s-.28,s+.28,3.5,3.6,.1,.8,LT); }); 
    FZ.bb(L,HX0,HX1,HE-.1,HE+.15,0,.6,W); 
    // name board and an oval window over the door
    C.hsign(FX,HC,DH+2.35,'מסוקים',{size:1.55,pad:.5});
    // white fan cowls along the ridge
    for(let i=0;i<3;i++){ const x=HX0+2.8+i*3.8; bb(L,x-.75,x+.75,HE+HR,HE+HR+.75,HC-.75,HC+.75,shade(C.WHITEB[i%2],.04)); L.push([at(H.cy(.55,.55,.22,12),x,HE+HR+.86,HC),DK]); }
    mesh(L); mesh(Q,m.sign);
    // apron slab and lead-in line, helicopter half out of the door
    const A=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(A,HX1+i*2.3+.05,HX1+(i+1)*2.3-.05,0,.12,DZ0-.6+j*(DZ1-DZ0+1.2)/4+.05,DZ0-.6+(j+1)*(DZ1-DZ0+1.2)/4-.05,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(A,HX1-8,HX1+11.4,.12,.17,HC-.15,HC+.15,YEL); mesh(A);
    heli(HX1+4.2,HC,0,{spin:.9,rotor:'rotor'}); }

  // ---------- fuel farm: two tanks in a low bund, pump skid, hose reel ----------
  { const L=[]; for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(pick(C.SAND).map(v=>v*.86),.12)); for(let i=0;i<4;i++){ bb(L,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(L,FX0,FX0+.4,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.SAND).map(v=>v*.86),.12)); } for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ0,FZ0+.4,shade(pick(C.SAND).map(v=>v*.86),.12)); bb(L,FX0+.4,FX1-.4,0,.1,FZ0+.4,FZ1-.4,[150,148,142]); mesh(L);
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
  const {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,c8,PRIMER,YEL,PI}=H, {C}=kit(H);
  const L=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; bb(L,x-1,x+1,0,.45,z-1,z+1,[170,168,162]); if(i<5) c8(L,x,.45,z,.5,i<3?1.3:.6,shade(PRIMER[0],.15),12); }
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,1.5,'stone',{k:.95}); block(HX0+.2,HX1-.2,HZ1-.6,HZ1-.05,.4,1.4,m.slab); block(OX0,OX1,OZ0,OZ1,0,.45,m.slab);
  C.cframe({x0:OX0+.5,x1:OX1-.4,z0:OZ0+.5,z1:OZ1-.4},[3.6],{y0:.45,nx:3,nz:3,upto:.5}); block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,1.6,m.slab);
  for(let k=0;k<5;k++) bb(L,-1,7.6,.1+k*.34,.42+k*.34,10+(k%2)*.3,10.6+(k%2)*.3,shade(PRIMER[k%3],.25)); for(let i=0;i<3;i++) { for(let k=0;k<2;k++) for(let j=0;j<2;j++) bb(L,-1.6+i*1.4,-.35+i*1.4,.05+k*.6,.6+k*.6,13.2+j*1.4,14.5+j*1.4,shade(H.pick(C.JER),.12)); };
  for(let i=0;i<6;i++) bb(L,HX1+1,HX1+5,.1+(i>>1)*.3,.38+(i>>1)*.3,6+(i%2)*1.6,7.4+(i%2)*1.6,shade(H.pick(C.BETON),.1)); 
  [[HX0+.3,HZ0+.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,.45,1.8,z-.12,z+.12,YEL)); mesh(L);
  { const B=[]; bb(B,FX0,FX1,0,.3,FZ0,FZ1,[170,168,162]); [[FZ0+1.1],[FZ1-1.1]].forEach(([z])=>[12.6,15.6].forEach(x=>bb(B,x-1.2,x+1.2,.3,.8,z-.4,z+.4,[168,166,160]))); mesh(B); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 2: columns up with the ring girder and radial steel, hangar ribs, ops frame and tower core rising
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,PRIMER,STEEL,PI,THREE}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {ring,C}=kit(H), CC=C.BETON;
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(PRIMER[0],.12),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,PRIMER,{gap:.03}); for(let i=0;i<16;i++){ if(i>10) continue; const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),shade(PRIMER[1],.1)]); }
  // first deck plates laid over the girders
  { const L=[]; ring(L,1.6,PC+.4,14,PY-.6,PY-.45,[[160,158,152],[150,148,144]],{skip:i=>i>6}); mesh(L); }
  mesh(S);
  // hangar: slab, plinth and curved roof ribs
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); C.wall(face('z',HZ1),HX0,HX1,.02,3.0,'stone',{k:.95}); block(HX0+.6,HX1-.6,HZ1-.6,HZ1-.05,.4,2.9,m.slab); const R=[],half=(HZ1-HZ0)/2+.4;
  for(let x=HX0+.4;x<=HX1-.3;x+=3.4){ [HZ0+.2,HZ1-.2].forEach(z=>bb(R,x-.3,x+.3,0,HE,z-.3,z+.3,shade(CC[0],.12))); for(let i=0;i<10;i++){ const t0=i/10*PI,t1=(i+1)/10*PI; R.push([bg([x,HE+Math.sin(t0)*HR,HC-Math.cos(t0)*(half-.4)],[x,HE+Math.sin(t1)*HR,HC-Math.cos(t1)*(half-.4)],.34,.34,4),shade(CC[1],.12)]); } }
  [HE,HE+HR*.7].forEach(y=>[HC-5,HC+5,HC].forEach(z=>{ const yy=z===HC?HE+HR:y; R.push([bg([HX0+.4,yy,z],[HX1-.3,yy,z],.12,.12,4),shade(CC[2],.12)]); })); mesh(R);
  // ops frame and its roof timbers, tower core to half height with scaffold
  block(OX0,OX1,OZ0,OZ1,0,.45,m.slab); C.cframe({x0:OX0+.5,x1:OX1-.4,z0:OZ0+.5,z1:OZ1-.4},[3.9,OE],{y0:.45,nx:3,nz:3});
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,.45,12.4,m.slab); C.wall(face('x',TX+TW),TZ-TW,TZ+TW,OE+.2,12.3,'stone',{k:.82}); { const L=[]; bb(L,TX-TW-.15,TX+TW+.15,12.3,14.0,TZ-TW-.15,TZ+TW+.15,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX-TW+.2+i*1.3,TX-TW+.34+i*1.3,12.3,14.1,TZ+TW+.1,TZ+TW+.25,[60,60,60]); mesh(L); } scaffold(face('z',TZ+TW),TX-TW-.4,TX+TW+.4,12.4,.3);
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 3: deck laid and lit, net half on; hangar clad but door end open; tower cab frame only
build3(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,c8,STEEL,vault,flat,trim,glaze,posts,PI,THREE,add}=H, panels={tw:2.3,th:1.5,cols:CONC,mt:m.any}, {C,shell,opswalls,shaft,ring,deck,rail,htank}=kit(H);
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12); }
  ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03}); for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); } mesh(S,m.beam);
  deck(PY,{marks:0,part:.72}); { const L=[]; ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68]],{skip:i=>i>16}); mesh(L); }
  // hangar clad, door end still open frame
  const half=(HZ1-HZ0)/2+.4; block(HX0,HX1-6,HZ0,HZ1,0,HE,m.slab); shell(HX0-.5,HX1-3.4); { const R=[]; for(const x of [HX1-3,HX1-.2]) for(let i=0;i<12;i++){ const a=arcq(i/12),b=arcq((i+1)/12); R.push([bg([x,a[1],a[0]],[x,b[1],b[0]],.34,.34,4),shade(C.BETON[1],.1)]); } mesh(R); } { const P=[[HX0+.1,HE],[0,0]]; const g=new THREE.Shape(); g.moveTo(-half+.3,HE); for(let i=1;i<20;i++){ const a=arcq(i/20); g.lineTo((a[0]-HC)*.93,a[1]-.45); } g.lineTo(half-.3,HE); const e=new THREE.ExtrudeGeometry(g,{depth:HX1-6-HX0,bevelEnabled:false}); e.rotateY(-PI/2); e.translate(HX1-6,0,HC); add(e,m.slab); } bx2();
  function arcq(t){ return [HC-Math.cos(t*PI)*half,HE+Math.sin(t*PI)*HR]; }
  function bx2(){ H.bx(HX1-6,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC); H.bx(HX1-6,HX1-.3,0,HE,HZ0,HZ0+.35,m.inW); H.bx(HX1-6,HX1-.3,0,HE,HZ1-.35,HZ1,m.inW); H.bx(HX1-6.2,HX1-6,0,HE,HZ0+.4,HZ1-.4,m.inW); }
  const FZ=face('z',HZ1); { const A=[-15.9,-13.0,-7.2].map(s=>[s,1.5]); C.wall(FZ,HX0,HX1,.05,HE-.05,'stone',{k:.95,holes:C.archholes(A,1.7,3.1)}); C.archwins(FZ,A,1.7,3.1,{}); } 
  { const R=[]; [HZ0+.3,DZ0-.2,DZ1+.2,HZ1-.3].forEach(z=>bb(R,HX1-.4,HX1,0,HE+(z===HZ0+.3||z===HZ1-.3?0:HR*.6),z-.2,z+.2,shade(H.PRIMER[0],.1))); bb(R,HX1-.4,HX1,DH,DH+.5,DZ0-.2,DZ1+.2,shade(H.PRIMER[1],.1)); mesh(R); }
  scaffold(face('x',HX1),HZ0+.4,HZ1-.4,HE+1.2,.4);
  // ops block closed, tower shaft finished, cab still a steel cage
  opswalls(); C.seamroof(OPS); C.solar(-8.8,-6.7,OE+.14,{n:2,k:1.3}); shaft(0);
  H.bx(TX-CW-.9,TX+CW+.9,TY,TY+.4,TZ-CW-.9,TZ+CW+.9,m.slab); 
  { const L=[]; [[TX-CW,TZ-CW],[TX+CW,TZ-CW],[TX-CW,TZ+CW],[TX+CW,TZ+CW]].forEach(([x,z])=>bb(L,x-.25,x+.25,TY+.4,TY+CH+.1,z-.25,z+.25,C.BETON[1])); C.roofframe({kind:'flat',...CB,r:0,y:TY+CH+.2,over:.5,part:.55}); mesh(L); }
  { const B=[]; for(let i=0;i<3;i++) bb(B,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(H.pick(C.SAND).map(v=>v*.86),.12)); for(let i=0;i<4;i++) bb(B,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(H.pick(C.SAND).map(v=>v*.86),.12)); bb(B,FX0,FX1,0,.12,FZ0,FZ1,[150,148,142]); [FZ0+1.1,FZ1-1.1].forEach(z=>bb(B,14.4,16.8,.1,.8,z-.4,z+.4,[168,166,160])); mesh(B); htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); }
  siteboard(HX1+1.4,HZ1-1.2,0);
},

// 1: hit hard: deck broken and tipped, columns buckled, hangar roof gone, cab blown out
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,c8,BURNT,trim,PI}=H, {C,ring,heli,shell,arcp}=kit(H), yb={kind:'stone',k:.95}, BB=C.soot(C.BETON), BS=C.soot(C.JER);
  scorch(-18,17.6,-17.6,17.4);
  // pad: five columns still up, the deck slab split and dropped on one side
  const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC,up=[1,1,.45,1,.3,1,1,.6][i]; c8(S,x,0,z,.5,(PY-1.1)*up,shade([84,80,76],.15),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[110,106,100]); } mesh(S);
  { const L=[],D=[]; const tilt=(g)=>{ g.translate(-PX,-PY,-PZ); g.rotateX(.16); g.rotateZ(-.12); g.translate(PX,PY-1.6,PZ); return g; };
    const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,PY-.25,PY+.05,[[90,86,82],[74,70,66],[104,100,96]],{off:k*.17,skip:i=>{ const a=i/n; return (a>.18&&a<.42)||H.R()<.12; }}); }
    L.forEach(e=>tilt(e[0])); mesh(L); ring(D,PR-.4,PR,40,PY-1.05,PY+.2,[RW],{skip:i=>(i>9&&i<22)||H.R()<.2}); D.forEach((e,i)=>{ e[1]=shade(RW.map(v=>v*(i%3?.6:.46)),.2); tilt(e[0]); }); mesh(D); }
  rubble(PX-7,PX+8,PZ-6,PZ+8,2.6,90,{ember:.08});
  // ops block and tower: walls ragged, tower shaft snapped, cab gone
  block(OX0,OX1,OZ0,OZ1,0,.4,m.slab); C.brokenwall(face('x',OX1),OZ0,OZ1,s=>s<-12?6.4:3.6,{kind:'white'}); C.brokenwall(face('z',OZ1),OX0,OX1,s=>5.8-Math.abs(s+13)*.4,{kind:'white',holes:[[-12,-9.4,0,3]]}); C.brokenwall(face('x',OX0+.5),OZ0,OZ1,()=>6.6,yb); C.brokenwall(face('z',OZ0+.5),OX0,OX1,()=>6.8,yb); C.brokenroof({...OPS,y:5.9,keep:.45,drop:5,band:0});
  block(TX-TW+.5,TX+TW-.5,TZ-TW+.5,TZ+TW-.5,0,TY-9,m.dark); broken(face('x',TX+TW),TZ-TW,TZ+TW,s=>TY-4.8-(s-TZ+TW)*1.1,{w:1.5,cols:BS}); broken(face('z',TZ+TW),TX-TW,TX+TW,s=>TY-5.2-(TX+TW-s)*.6,{w:1.5,cols:BS}); broken(face('x',TX-TW+.5),TZ-TW,TZ+TW,s=>TY-7,{w:1.5}); broken(face('z',TZ-TW+.5),TX-TW,TX+TW,s=>TY-6-(s-TX)*.8,{w:1.5}); trim(face('x',TX+TW),TZ-TW,TZ+TW-1.2,TY-7.5,.35);
  // hangar: vault gone, ribs bent, end walls ragged
  block(HX0,HX1,HZ0,HZ1,0,.4,m.deck); C.brokenwall(face('z',HZ1),HX0,HX1,s=>4.6-Math.abs(s+11)*.25,yb); C.brokenwall(face('x',HX1),HZ0,HZ1,s=>s>DZ0&&s<DZ1?0:5.4,yb); shell(HX0,HX1-3,{cols:C.soot(SHELL),dy:-1.1,skip:(i,j,n,k)=>i>2+(j<4?1:0)||(i>0&&(j*7+i*3)%5===0)||j>k-3}); rubble(HX0+1,HX1+3,HZ0+1,HZ1-1,2.2,50,{cols:[...C.soot(SHELL),...SHELL.map(q=>q.map(v=>v*.8))]}); C.solar(-9,-6.7,4.6,{n:2,k:1.3,burnt:1}); broken(face('x',HX0+.5),HZ0,HZ1,s=>HE+2-Math.abs(s-HC)*.4); broken(face('z',HZ0+.5),HX0,HX1,()=>5.6);
  { const R=[],half=(HZ1-HZ0)/2; [HX0+3.8,HX0+7.2].forEach((x,k)=>{ for(let i=0;i<5;i++){ const t0=i/10*PI,t1=(i+1)/10*PI; R.push([bg([x,HE+Math.sin(t0)*HR-k,HC-Math.cos(t0)*half],[x+k*.6,HE+Math.sin(t1)*HR-k*1.6,HC-Math.cos(t1)*half],.18,.18,4),[70,62,56]]); } }); mesh(R); }
  rubble(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,2.6,110,{ember:.1}); rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,2.4,80,{ember:.08});
  { const g=H.group(2.6,1.5,4.6); g.rotation.set(.3,.5,.42); const L=[],a=CW; bb(L,-a-.6,a+.6,-.2,.2,-a-.6,a+.6,[96,92,86]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([x,z])=>bb(L,x*a-.14,x*a+.14,.2,2.8,z*a-.14,z*a+.14,[56,54,50])); for(let k=0;k<4;k++) for(let i=0;i<9;i++){ if(H.R()<.2) continue; const s=-a-.6+(i+.5)*(2*a+1.2)/9,q=shade(RW.map(v=>v*.62),.2),p=a+.6; k%2?bb(L,s-.36,s+.36,2.8,3.5,(k-2)*p-.1,(k-2)*p+.1,q):bb(L,(k-1)*p-.1,(k-1)*p+.1,2.8,3.5,s-.36,s+.36,q); } for(let i=0;i<8;i++) for(let j=0;j<3;j++) if(H.R()>.12) bb(L,-a-.4+i*(2*a+.8)/8,-a-.46+(i+1)*(2*a+.8)/8,3.0,3.3+(i%2)*.08,-a-.4+j*(2*a+.8)/3,-a-.46+(j+1)*(2*a+.8)/3,shade(C.K(pick(C.WHITEB),.6),.2)); bb(L,-a-.3,a+.3,2.8,3.05,-a-.3,a+.3,[40,38,36]); H.add(H.merge(L),m.any,0,0,0,g); }
  // burnt helicopter on the apron, rotor stumps drooping; tanks scorched
  heli(HX1+3.2,HC,.12,{burnt:1});
  { const L=[]; [[12.6,0],[15.6,.2]].forEach(([x,r])=>{ L.push([bg([x,2.2,FZ0+1],[x,2.2-r*4,FZ1-1],1.35,1.35,14),shade([84,80,76],.2)]); }); for(let i=0;i<4;i++) bb(L,FX0+i*1.75,FX0+(i+1)*1.75-.1,0,.6,FZ1-.4,FZ1,shade(pick(BURNT),.2)); mesh(L); }
},

// 2: low heap: column stumps ring the pad site, the bent windsock mast and a tank shell remain
destroyed2(H){
  const {m,block,face,broken,rubble,scorch,mesh,bb,bg,shade,c8,PI}=H, C=IL(H);
  scorch(-18,17.6,-17.6,17.4); const S=[]; for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,[1.4,.6,1.0,.4,1.2,.8,.5,1.1][i],[74,70,66],12); bb(S,x-.8,x+.8,0,.3,z-.8,z+.8,[96,92,88]); } mesh(S);
  rubble(PX-9,PX+9,PZ-9,PZ+9,1.8,150); block(HX0,HX1,HZ0,HZ1,0,.35,m.deck); broken(face('x',HX0+.5),HZ0,HZ1,()=>1.6); rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,1.6,140); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,1.7,110);
  block(TX-TW,TX+TW,TZ-TW,TZ+TW,0,1.3,m.dark); C.brokenwall(face('z',HZ1),HX0,HX1,s=>1.4+Math.sin(s*1.7)*.6,{kind:'stone'}); C.brokenwall(face('x',OX1),OZ0,OZ1,s=>1.6+Math.sin(s)*.7,{kind:'stone'}); rubble(HX0+.5,HX1,HZ0+.5,HZ1-.5,1.7,60,{cols:SHELL.map(q=>q.map(v=>v*.8))}); rubble(OX0+.5,OX1,OZ0+.5,OZ1-.5,2,60,{cols:[...C.JER.map(q=>q.map(v=>v*.8)),...C.soot(C.WHITEB)]});
  const L=[]; L.push([bg([PX+Math.cos(-1.15)*(PR+.5),.3,PZ+Math.sin(-1.15)*(PR+.5)],[PX+5,1.2,PZ-11.1],.1,.08,8),[170,166,160]]); L.push([bg([12.6,1.0,FZ0+1],[12.6,.9,FZ1-1.4],1.05,1.05,14),[74,70,66]]); mesh(L);
}});
}
