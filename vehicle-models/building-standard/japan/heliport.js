// Japanese helipad (jp-heliport), 4 × 4 tiles: the same plan as `heliport`. Kept: the raised round landing pad with its H, net, lights and stair, the
// hangar with a helicopter rolling out (rotor hub group `rotor`), the control cab on its tower with a footbridge, windsock and fuel farm.
// Japanese: the pad stands on concrete legs with a red and white rim; the hangar is a low hall in charred black boards under a great black hipped gable
// roof; the control tower is boarded black with the blade board ヘリポート (heliport) and a cab of lit paper screens under a tiled hat; the operations
// block has timber lattice windows and a thin tiled eave; the helicopter wears two-tone paint.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-18, HX1=-4.2, HZ0=2.6, HZ1=17.4, HE=6.4, HR=4.4;          // hangar box, eaves, vault rise; ridge along X, door on +X end
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // hangar door opening and height
const OX0=-18, OX1=-7, OZ0=-17.6, OZ1=-3.6, OE=7.2;                 // operations block under the tower
const TX=-12.6, TZ=-12.4, TW=2.3, TY=17.6, CW=3.3, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge from the tower to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund
const W=[226,228,226], DK=[52,60,66], LT=[255,226,160], PADC=[[112,118,118],[104,110,112],[120,126,126],[98,104,106]];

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
  const htank=(x,z0,z1,r,yc,q=[228,230,226])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(q,.22)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[176,40,36]])); mesh(C); };
  // medium transport helicopter along +X in two-tone green and brown; rotor turned by spin, blades drooped
  const heli=(x,z,turn,{spin=.35,body=[104,114,78],burnt=0,blades=1,rotor=''}={})=>{ const L=[],G=[],D=burnt?[50,48,46]:[46,50,52],B=burnt?[70,66,60]:body,s=q=>shade(q,.12), BRN=[116,90,64];
    // cabin: lapped panels so the side never reads as one flat face
    bb(L,-2.6,3.6,.9,3.3,-1.25,1.25,s(B)); for(let i=0;i<5;i++) for(let j=0;j<2;j++){ bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,1.25,1.33,s((i*2+j)%3?B:BRN)); bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,-1.33,-1.25,s((i*2+j)%3?B:BRN)); }
    bb(L,-2.4,3.4,3.3,3.55,-1.1,1.1,s(B.map(a=>a*.92))); bb(L,-1.6,2.6,3.5,4.2,-.85,.85,s(B.map(a=>a*.95))); [-1,1].forEach(o=>{ L.push([bg([2.2,3.85,o*.55],[2.95,3.85,o*.55],.42,.36,10),s(B.map(a=>a*.8))]); L.push([bg([2.95,3.85,o*.55],[3.12,3.85,o*.55],.32,.32,10),D]); });
    // nose and glazed cockpit
    L.push([bg([3.5,2.1,0],[5.9,1.9,0],1.2,.7,10),s(B)]); bb(L,4.4,5.5,.95,1.45,-.7,.7,s(B.map(a=>a*.85)));
    G.push([at(GEO(1.5,1.0,2.0),4.15,2.75,0,0,0,-.55),[58,96,108]],[at(GEO(.9,.7,1.6),5.1,2.15,0,0,0,-.9),[48,84,98]]);
    // tail boom, fin and tail rotor
    L.push([bg([-2.5,2.6,0],[-9.6,3.1,0],.68,.28,10),s(B)]); L.push([bg([-4.6,2.76,0],[-6.6,2.9,0],.6,.5,10),s(BRN)],[at(GEO(2.0,2.5,.16),-10.1,4.1,0,0,0,-.38),s(B)]); L.push([at(GEO(1.8,.12,1.6),-8.6,3.25,0),s(B)]);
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
    [0,1].forEach(k=>ring(K,PR-.4,PR,32,y-1.05,y+.2,k?[[238,236,228]]:[JP(H).ORANGE],{gap:.04,skip:i=>i%2!==k})); mesh(L); mesh(K);
    if(marks){ const M=[],rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      // white H turned to read upright from the game camera
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {sector,ring,rail,htank,heli,deck};
}
registerBuilding({ id:'jp-heliport', name:'Japanese Helipad', role:'Builds and services helicopters · 4 × 4 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its five-blade main rotor turns, a fifth of a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=2*Math.PI/5*t; } },

build(H){
  const C=JP(H), {flip}=C, KU=C.KURO, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,hazard,shutter,mesh,GEO,block,pipe,YEL,RED,BLU,c8,drum,tufts}=H, {ring,rail,htank,heli,deck}=kit(H);
  const post=(F,L,S,y0,y1,w=.24,d=.46)=>S.forEach(s=>F.bb(L,s-w,s+w,y0,y1,0,d,shade(C.POST,.1)));

  // ---------- landing pad: deck on a ring of steel columns, radial girders, net, lights ----------
  { const L=[],S=[];
    for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.6,PY-1.1,shade(C.CONCJ[1],.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.66,.5,shade(C.CONCJ[2],.08),12);
      const b=(i+1.5)/8*2*PI,x2=PX+Math.cos(b)*PC,z2=PZ+Math.sin(b)*PC; S.push([bg([x,.6,z],[x2,PY*.5,z2],.14,.14,6),STEEL[1]],[bg([x,PY*.5,z],[x2,.6,z2],.14,.14,6),STEEL[1]]); }
    // ring girder and radial cantilevers under the deck
    ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,C.CONCJ.slice(0,3),{gap:.03});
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
    { const a=-1.15,x=PX+Math.cos(a)*(PR+.5),z=PZ+Math.sin(a)*(PR+.5),L2=[]; L2.push([bg([x,PY-.4,z],[x,PY+5.2,z],.1,.08,8),W]); L2.push([bg([x,PY+5.0,z],[x-.2,PY+5.0,z+.9],.06,.06,6),DK]); for(let k=0;k<5;k++){ const t0=k/5,t1=(k+1)/5,r=t=>.62-t*.34,p=t=>[x-.25-t*3.6,PY+5.0-t*.8,z+.9+t*.9]; L2.push([bg(p(t0),p(t1),r(t0),r(t1),12),k%2?[240,240,234]:C.ORANGE]); } mesh(L2); }
    // access stair landing at the footbridge: hatch and step on the deck edge
  }


  // ---------- stair from the pad's front edge to the ground: two flights and a landing ----------
  { const L=[],T=[],xa=8.6,xb=14.4,ym=4.6,ZA=[4.0,5.1],ZB=[5.3,6.4],G=[150,154,156];
    const flight=(x0,y0,x1,y1,z0,z1)=>{ const n=Math.round(Math.abs(y1-y0)/.26); for(let i=0;i<n;i++){ const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t; bb(T,x-.2,x+.2,y-.06,y+.05,z0+.08,z1-.08,shade(G,.15)); } [z0,z1].forEach(z=>L.push([bg([x0,y0-.2,z],[x1,y1-.2,z],.1,.1,4),STEEL[1]])); const zr=z1+.02; L.push([bg([x0,y0+1.05,zr],[x1,y1+1.05,zr],.05,.05,4),YEL]); for(let k=0;k<=4;k++){ const t=k/4; L.push([bg([x0+(x1-x0)*t,y0+(y1-y0)*t,zr],[x0+(x1-x0)*t,y0+(y1-y0)*t+1.05,zr],.05,.05,4),YEL]); } };
    bb(L,5.6,xa,PY-.32,PY-.02,2.2,5.2,G); flight(xa,PY,xb,ym,ZA[0],ZA[1]); bb(L,xb,xb+1.7,ym-.3,ym,3.9,6.5,G); flight(xb,ym,xa,.05,ZB[0],ZB[1]);
    rail(L,[[xb+1.7,3.9],[xb+1.7,6.5]],ym); [[xb+1.5,4.1],[xb+1.5,6.3],[xb+.2,6.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,ym-.3,z-.12,z+.12,STEEL[1])); bb(L,5.8,6.1,0,PY-.3,4.8,5.1,STEEL[1]); bb(L,xa-.6,xa+.6,0,.1,ZB[0],ZB[1],[170,168,162]);
    mesh(L); mesh(T); }

  // ---------- operations block: charred boards, white upper storey with lattice windows, thin black tiled eave ----------
  { const FX=face('x',OX1), FZ=face('z',OZ1), L=[]; block(OX0+.3,OX1,OZ0+.3,OZ1,0,OE,m.black); const h1=[-15.6,-12].map(s=>C.koshi(FX,s-1.4,s+1.4,4.3,6,{warm:.6})), hb=[-9.9,-5.1,0,4.8], h2=[-15.8,-12.4,-9].map(s=>C.koshi(FZ,s-1.3,s+1.3,4.3,6,{warm:.6})), dr=[-12.3,-9.1,0,3];
    [[FX,OZ0,OZ1,[...h1,hb]],[FZ,OX0,OX1,[...h2,dr]],[flip(face('x',OX0+.3)),OZ0,OZ1,[]],[flip(face('z',OZ0+.3)),OX0,OX1,[]]].forEach(([F,a,b,hs])=>{ C.wall(F,a,b,.02,3.7,'yaki',{holes:hs}); C.wall(F,a,b,3.7,OE,'plaster',{holes:hs}); F.bb(L,a,b,3.58,3.82,0,.36,C.WHT); });
    shutter(FX,-9.2,-5.8,.1,4.2,[150,48,40]); hazard(FX,-9.8,-9.2,0,4.3,0,.55,1); hazard(FX,-5.8,-5.2,0,4.3,0,.55,1); FX.bb(L,-10,-5,4.3,4.8,0,.9,shade(C.POST,.1)); C.shoji(FZ,-12.1,-9.3,.1,2.8,{n:3}); C.hisashi(FZ,-12.7,-8.7,3,1.2,{cols:KU,tw:.55,th:.5}); post(FX,L,[OZ0+.3,OZ1-.25],0,OE); post(FZ,L,[OX0+.3,OX1-.25],0,OE); mesh(L);
    const y=C.tileroof({x0:OX0+.9,x1:OX1,z0:OZ0+.9,z1:OZ1,y:OE,h:.8,run:.75,over:.8,kind:'skirt',cols:KU,tw:.75,th:.6}).top; C.watertank(-15.8,y,-6.6,{w:2.6,d:2.2}); C.acroof(-15.9,y,-15.2,2,{k:1.3}); }

  // ---------- control tower: charred boards, blade board, cab of lit paper screens under a black tiled hat ----------
  { const x0=TX-TW,x1=TX+TW,z0=TZ-TW,z1=TZ+TW, FX=face('x',x1), FZ=face('z',z1), L=[], y0=OE+.7; block(x0,x1,z0,z1,OE,TY,m.black); const hz=C.mado(FZ,[TX],[10.4,13.8],1.6,1.4,{warm:.5,q:C.POST}); C.wall(FX,z0,z1,y0,TY,'yaki',{}); C.wall(FZ,x0,x1,y0,TY,'yaki',{holes:hz}); C.wall(flip(face('x',x0)),z0,z1,y0,TY,'yaki',{}); C.wall(flip(face('z',z0)),x0,x1,y0,TY,'yaki',{});
    [[x1,z1],[x1,z0],[x0,z1]].forEach(([x,z])=>bb(L,x-.22,x+.24,OE,TY,z-.22,z+.24,shade(C.POST,.1))); [12.2].forEach(y=>[FX,FZ].forEach((F,i)=>F.bb(L,i?x0:z0,i?x1:z1,y-.12,y+.12,0,.34,shade(C.POST,.1)))); C.vsign(FX,TZ+.35,TY-.75,'ヘリポート',{size:1.42,style:'white',d:.42}); trim(FX,z0,z1+.2,TY-.4,.4); trim(FZ,x0,x1+.2,TY-.4,.4);
    const c0=TX-CW,c1=TX+CW,d0=TZ-CW,d1=TZ+CW; for(let i=0;i<8;i++) bb(L,c0-.9,c1+.9,TY,TY+.36,d0-.9+i*(2*CW+1.8)/8+.02,d0-.9+(i+1)*(2*CW+1.8)/8-.02,shade(pick(C.SUGI),.1)); rail(L,[[c0-.8,d1+.8],[c1+.8,d1+.8],[c1+.8,d0-.8],[c0-.8,d0-.8],[c0-.8,d1+.8]],TY+.36,C.POST,1);
    bx(c0+.15,c1-.15,TY+.36,TY+CH,d0+.15,d1-.15,m.black); [[face('x',c1),d0,d1],[face('z',d1),c0,c1],[flip(face('x',c0)),d0,d1],[flip(face('z',d0)),c0,c1]].forEach(([F,a,b])=>{ const h=C.shoji(F,a+.35,b-.35,TY+1.2,TY+CH-.45,{n:4,kick:0}); C.wall(F,a,b,TY+.36,TY+CH,'yaki',{holes:[h]}); post(F,L,[a+.15,b-.15],TY+.36,TY+CH,.16,.36); });
    C.tileroof({x0:c0,x1:c1,z0:d0,z1:d1,y:TY+CH,h:2.9,over:1.15,kind:'irimoya',ax:'z',cols:KU,gable:'lattice',eave:'wood',tw:.74,th:.64,band:0});
    const y=TY+CH; for(let k=0;k<5;k++) L.push([bg([TX,y+2.4+k*.9,TZ],[TX,y+3.3+k*.9,TZ],.15-.02*k,.13-.02*k,6),k%2?[238,236,228]:C.ORANGE]); bb(L,TX-.09,TX+.09,y+5,y+5.2,TZ-1.1,TZ+1.1,W); add(new THREE.SphereGeometry(.22,8,6),m.lamp,TX,y+7,TZ);
    for(let yy=OE+.8;yy<TY;yy+=.55) FX.bb(L,z0+.35,z0+.95,yy,yy+.08,.3,.42,[196,202,202]); [z0+.3,z0+.95].forEach(s=>FX.bb(L,s,s+.08,OE+.6,TY+.4,.28,.44,[196,202,202])); mesh(L); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=TX+TW, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [xa+5.5].forEach(x=>{ bb(L,x-.25,x+.25,OE+.8,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: hall of charred boards under a great black hipped gable roof, gable to the sun, helicopter rolling out ----------
  { const x0=HX0+.5,z0=HZ0+.4,z1=HZ1-.4, FX=face('x',HX1), FZ=face('z',z1), IN=HX1-8.5, L=[], Q=[]; block(x0,IN,z0,z1,0,HE,m.black); block(IN,HX1,z0,DZ0,0,HE,m.black); block(IN,HX1,DZ1,z1,0,HE,m.black); block(IN,HX1,DZ0,DZ1,DH,HE,m.black);
    bx(IN,HX1-.1,.02,.14,DZ0,DZ1,m.inC); bx(IN,IN+.2,0,DH,DZ0,DZ1,m.inW); bx(IN,HX1-.3,0,DH,DZ0,DZ0+.15,m.inW); bx(IN,HX1-.3,0,DH,DZ1-.15,DZ1,m.inW); [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,DH-.2,DH-.02,DZ0+1,DZ1-1,[255,236,190]));
    hazard(FX,DZ0-.15,DZ0+.35,0,DH,0,.5,1); hazard(FX,DZ1-.35,DZ1+.15,0,DH,0,.5,1); FX.bb(L,z0,z1,DH,DH+.45,0,.7,shade(C.POST,.1)); C.wall(FX,z0,z1,.02,HE,'yaki',{holes:[[DZ0-.15,DZ1+.15,0,DH+.45]]}); post(FX,L,[DZ0-.45,DZ1+.45],0,HE,.28,.6); [DZ0-.45,DZ1+.45].forEach(s=>FX.bb(L,s-.42,s+.42,0,.5,0,.8,C.ISHI[2]));
    const hs=[-15.4,-12.2,-6.6].map(s=>C.koshi(FZ,s-1.1,s+1.1,2.1,4.4,{warm:.5})), dr=[-10.7,-8.2,0,3.1]; C.shoji(FZ,-10.5,-8.4,.1,2.9,{n:2}); C.wall(FZ,x0,HX1,.02,HE,'yaki',{holes:[...hs,dr]}); C.wall(FZ,x0,HX1,.02,.6,'stone',{holes:[dr]}); post(FZ,L,[x0+.2,-13.8,-7.7,HX1-.2],0,HE); C.wall(flip(face('x',x0)),z0,z1,.02,HE,'yaki',{}); C.wall(flip(face('z',z0)),x0,HX1,.02,HE,'yaki',{});
    C.hisashi(FZ,-11,-7.9,3.2,.85,{cols:KU,tw:.5,th:.45}); C.tileroof({x0,x1:HX1-.4,z0,z1,y:HE,h:5.4,over:1.05,kind:'irimoya',ax:'x',cols:KU,gable:'lattice',eave:'wood',tw:.92,th:.82}); C.koshiyane((x0+HX1)/2,HC,HE+5.1,4.4,2.2,{h:1,ax:'x',cols:KU}); [DZ0-1.2,DZ1+1.2].forEach(s=>C.chochin(FX,[s],4.7,{r:.42,h:1.1,d:.75}));
    for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(L,HX1+i*2.3+.05,HX1+(i+1)*2.3-.05,0,.12,DZ0-.6+j*3+.05,DZ0-.6+(j+1)*3-.05,shade(pick(C.CONCJ),.15)); bb(L,HX1-8,HX1+11.4,.12,.17,HC-.15,HC+.15,YEL); mesh(L); mesh(Q,m.sign); heli(HX1+4.2,HC,0,{spin:.9,rotor:'rotor'}); }

  // ---------- fuel farm: two tanks in a low bund, pump skid, hose reel ----------
  { const L=[]; for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(pick(C.CONCJ),.15)); for(let i=0;i<4;i++){ bb(L,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.CONCJ),.15)); bb(L,FX0,FX0+.4,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.CONCJ),.15)); } for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ0,FZ0+.4,shade(pick(C.CONCJ),.15)); bb(L,FX0+.4,FX1-.4,0,.1,FZ0+.4,FZ1-.4,[150,148,142]); mesh(L);
    htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); htank(15.6,FZ0+1.0,FZ1-1.0,1.35,2.2);
    const P=[]; bb(P,FX0+.6,FX0+2.2,.1,1.4,FZ0-2.6,FZ0-.4,[196,62,44]); bb(P,FX0+.5,FX0+2.3,1.4,1.6,FZ0-2.7,FZ0-.3,DK); c8(P,FX0+1.4,1.6,FZ0-1.5,.5,.5,[60,64,66]); pipe(P,[[FX0+1.4,1.0,FZ0-.4],[FX0+1.4,1.0,FZ0+1.2],[12.6,1.0,FZ0+1.2]],.12,[176,182,186]);
    P.push([at(cy(.7,.7,.5,14),FX0+3.6,1.0,FZ0-1.5,PI/2),[196,62,44]],[at(cy(.45,.45,.56,12),FX0+3.6,1.0,FZ0-1.5,PI/2),[30,28,27]]); bb(P,FX0+3.1,FX0+4.1,0,.55,FZ0-1.8,FZ0-1.2,DK);
    // catwalk over the tanks with a yellow rail and a ladder
    bb(P,12.2,16.0,3.75,3.9,FZ0+3,FZ0+4.4,[150,154,156]); rail(P,[[12.2,FZ0+4.4],[16.0,FZ0+4.4]],3.9); for(let yy=.4;yy<3.8;yy+=.5) bb(P,16.9,17.0,yy,yy+.08,FZ0+3.2,FZ0+4.2,DK); [FZ0+3.2,FZ0+4.2].forEach(z=>bb(P,16.9,17.0,0,4.6,z-.04,z+.04,DK));
    mesh(P); }

  // ---------- small things the base uses: drums, tow bar, ground power unit ----------
  { const P=[]; [[-1.6,1.2,BLU],[-.4,1.6,RED],[-1.2,-.2,BLU]].forEach(q=>drum(P,...q)); bb(P,6.2,8.4,.1,1.4,16.0,17.4,[214,170,44]); bb(P,6.3,8.3,1.4,1.55,16.1,17.3,DK); H.wheels(P,[[6.7,16.0],[7.9,16.0],[6.7,17.4],[7.9,17.4]],.3,.2); mesh(P); }
  tufts([[-18,1.6],[17.8,5.4],[9.4,17.6],[-3,17.8],[17.6,-17],[-6,-17.8]]);
}});
}
