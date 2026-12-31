// German helipad (de-heliport), 4 × 4 tiles: the same plan as `heliport`. Kept: the raised round pad on steel legs with its stair, windsock and
// footbridge, the control tower over the operations block, the hangar with a helicopter rolling out (its rotor turns), the fuel farm.
// German: hangar and operations house are timber-framed, dark oak on cream over a rubble stone foot, under steep half-hipped roofs of red beaver-tail
// tiles with rows of small dormers; the tower has a timbered glass cab under a pointed tiled cap; the pad a yellow edge; yellow board HELIPORT.
{
// ---------- every number (metres) ----------
const PX=7, PZ=-7.2, PR=9.6, PY=9, PC=6.6;                          // landing pad: centre, radius, deck height, column ring
const HX0=-17.6, HX1=-4.2, HZ0=2.9, HZ1=17.1, HE=6.6, HR=7.4;        // hangar box, eave, rise; ridge along X, door on +X end
const DZ0=4.6, DZ1=15.4, DH=6.0, HC=(HZ0+HZ1)/2;                    // hangar door opening and height
const OX0=-17.6, OX1=-7.4, OZ0=-17.2, OZ1=-3.9, OG=4.7, OE=8.0, OR=5.6; // operations house under the tower: stone floor, eave, rise
const TX=-12.5, TZ=-12.4, TW=2.3, TY=17.6, CW=3.1, CH=3.5;           // tower: centre, shaft half width, cab floor, cab half width and height
const BZ=-11.2;                                                     // footbridge to the pad, centre line
const FX0=10.4, FX1=17.4, FZ0=7.6, FZ1=17.4;                        // fuel farm bund
const W=[214,220,222], DK=[48,52,56], LT=[255,226,160], PADC=[[112,118,118],[104,110,112],[120,126,126],[98,104,106]];

// pieces shared by the states
function kit(H){
  const {THREE,PI,GEO,at,bg,bb,mesh,shade,pick,c8,m}=H;
  // annular sector of the pad, as one tinted piece
  const sector=(r0,r1,a0,a1,y0,y1,cx=PX,cz=PZ)=>{ const s=new THREE.Shape(),n=Math.max(2,Math.ceil((a1-a0)/.1)); for(let i=0;i<=n;i++){ const a=a0+(a1-a0)*i/n; i?s.lineTo(Math.cos(a)*r1,Math.sin(a)*r1):s.moveTo(Math.cos(a)*r1,Math.sin(a)*r1); } for(let i=n;i>=0;i--){ const a=a0+(a1-a0)*i/n; s.lineTo(Math.cos(a)*r0,Math.sin(a)*r0); } const g=new THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-PI/2); g.translate(cx,y0,cz); return g; };
  // ring of tiles between r0 and r1, n pieces, each its own shade
  const ring=(L,r0,r1,n,y0,y1,cols,{off=0,gap=.07}={})=>{ const rm=(r0+r1)/2; for(let i=0;i<n;i++){ const a=off+i/n*2*PI; L.push([sector(r0+gap/2,r1-gap/2,a+gap/rm/2,a+2*PI/n-gap/rm/2,y0,y1+(H.R()-.5)*.03),shade(pick(cols),.25)]); } };
  // guard rail along a polyline: two rails and posts
  const rail=(L,pts,y,q=H.YEL,h=1.1)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [h*.5,h].forEach(k=>L.push([bg([a[0],y+k,a[1]],[b[0],y+k,b[1]],.055,.055,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+h,z],.055,.055,4),q]); } } };
  // horizontal tank along Z built of plates, on concrete saddles
  const htank=(x,z0,z1,r,yc,q=[200,206,204])=>{ const L=[],n=18,rows=Math.round((z1-z0)/1.6),e=(z1-z0)/rows; for(let j=0;j<rows;j++) for(let i=0;i<n;i++){ const t=(i+(j%2)/2)/n*2*PI; L.push([at(GEO(2*r*Math.tan(PI/n)-.05,.22,e-.08),x+Math.sin(t)*r,yc+Math.cos(t)*r,z0+(j+.5)*e,0,0,-t),shade(q,.22)]); } mesh(L); H.add(at(H.cy(r-.04,r-.04,z1-z0-.06,n),0,0,0,PI/2),m.black,x,yc,(z0+z1)/2);
    const C=[]; [z0,z1].forEach((zz,k)=>C.push([at(new THREE.SphereGeometry(r,14,8).scale(1,1,.35),x,yc,zz),shade(q,.1)])); [z0+1.1,z1-1.1].forEach(zz=>{ bb(C,x-r*.9,x+r*.9,0,yc-r*.55,zz-.4,zz+.4,[168,166,160]); }); [z0+(z1-z0)*.3,z0+(z1-z0)*.7].forEach(zz=>C.push([at(H.cy(r+.06,r+.06,.18,n),x,yc,zz,PI/2),[150,156,158]])); mesh(C); };
  // medium transport helicopter along +X; rotor turned by spin, blades drooped
  const heli=(x,z,turn,{spin=.35,body=[96,108,74],rotor=''}={})=>{ const L=[],G=[],D=[46,50,52],B=body,s=q=>shade(q,.12);
    // cabin: lapped panels so the side never reads as one flat face
    bb(L,-2.6,3.6,.9,3.3,-1.25,1.25,s(B)); for(let i=0;i<5;i++) for(let j=0;j<2;j++){ bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,1.25,1.33,s(B)); bb(L,-2.5+i*1.2+.04,-1.34+i*1.2-.04,1.0+j*1.12+.04,2.08+j*1.12,-1.33,-1.25,s(B)); }
    bb(L,-2.4,3.4,3.3,3.55,-1.1,1.1,s(B.map(a=>a*.92))); bb(L,-1.6,2.6,3.5,4.2,-.85,.85,s(B.map(a=>a*.95))); [-1,1].forEach(o=>{ L.push([bg([2.2,3.85,o*.55],[2.95,3.85,o*.55],.42,.36,10),s(B.map(a=>a*.8))]); L.push([bg([2.95,3.85,o*.55],[3.12,3.85,o*.55],.32,.32,10),D]); });
    // nose and glazed cockpit
    L.push([bg([3.5,2.1,0],[5.9,1.9,0],1.2,.7,10),s(B)]); bb(L,4.4,5.5,.95,1.45,-.7,.7,s(B.map(a=>a*.85)));
    G.push([at(GEO(1.5,1.0,2.0),4.15,2.75,0,0,0,-.55),[58,96,108]],[at(GEO(.9,.7,1.6),5.1,2.15,0,0,0,-.9),[48,84,98]]);
    // tail boom, fin and tail rotor
    L.push([bg([-2.5,2.6,0],[-9.6,3.1,0],.68,.28,10),s(B)]); L.push([at(GEO(2.0,2.5,.16),-10.1,4.1,0,0,0,-.38),s(B)]); L.push([at(GEO(1.8,.12,1.6),-8.6,3.25,0),s(B)]);
    { for(let k=0;k<3;k++) L.push([at(GEO(.18,2.6,.2),-10.3,4.6,.28,k*2.1,0,0),D]); }
    // sponsons, wheels, door and steps
    [-1,1].forEach(o=>{ L.push([bg([-1.2,1.15,o*1.45],[1.8,1.15,o*1.45],.42,.46,10),s(B.map(a=>a*.9))]); L.push([at(H.cy(.42,.42,.3,12),-.2,.42,o*1.55,PI/2),[30,28,27]]); L.push([bg([-.2,.42,o*1.4],[-.2,1.1,o*1.1],.08,.08,4),D]); });
    L.push([at(H.cy(.32,.32,.26,12),4.4,.33,0,PI/2),[30,28,27]]); L.push([bg([4.4,.33,0],[4.4,1.0,0],.07,.07,4),D]);
    bb(L,.6,2.0,1.1,2.9,1.33,1.38,s(B.map(a=>a*.82))); bb(G,-1.9,-.6,2.3,2.95,1.32,1.4,[58,96,108]); bb(G,-1.9,-.6,2.3,2.95,-1.4,-1.32,[58,96,108]);
    { bb(L,-2.0,-1.2,2.4,2.8,1.36,1.42,[236,236,230]); bb(L,-1.8,-1.4,2.2,3.0,1.36,1.42,[236,236,230]); bb(L,3.0,3.5,2.0,2.3,-1.32,1.32,[60,64,66]); }
    // rotor head and five blades
    L.push([bg([.6,4.2,0],[.6,4.85,0],.22,.18,8),D]); L.push([at(H.cy(.5,.5,.28,10),.6,4.9,0),D]);
    // the main rotor blades are their own mesh on a hub group, so the standing building can turn them
    const RB=[]; for(let k=0;k<5;k++){ const a=spin+k/5*2*PI,len=7.8,g=GEO(len,.09,.48); g.translate(len/2+.4,0,0); g.rotateZ(-.025); g.rotateY(a); RB.push([g,k%2?[56,60,62]:[64,68,70]]); }
    const g=H.mesh(L); g.position.set(x,0,z); g.rotation.y=turn; const q=H.mesh(G,m.pane); q.position.set(x,0,z); q.rotation.y=turn;
    if(RB.length){ const h=H.group(.6,5.0,0,g); if(rotor) h.name=rotor; h.add(H.mesh(RB)); } return g; };
  // the round pad deck: tiles, markings, fascia
  const deck=(y)=>{ const L=[],K=[];
    c8(L,PX,y-.25,PZ,1.55,.3,shade(PADC[0],.1),16); const R0=[1.6,3.2,4.8,6.4,8.0,PR-.35]; for(let k=0;k<R0.length-1;k++){ const rm=(R0[k]+R0[k+1])/2,n=Math.round(2*PI*rm/2.3); ring(L,R0[k],R0[k+1],n,y-.25,y+.05,PADC,{off:k*.17}); }
    H.add(H.cy(PR-.4,PR-.4,.5,48),m.black,PX,y-.55,PZ);
    ring(K,PR-.4,PR,48,y-1.05,y+.2,[[244,196,40],[236,186,34]],{gap:.04}); mesh(L); mesh(K);
    { const M=[],rot=(w,l,a,b)=>{ const g=GEO(w,.06,l); g.rotateY(PI/4); g.translate(PX+(a+b)/Math.SQRT2,y+.1,PZ+(b-a)/Math.SQRT2); return g; };
      // white H turned to read upright from the game camera
      [-1.9,1.9].forEach(o=>M.push([rot(1.1,6.2,o,0),[242,242,236]])); M.push([rot(2.8,1.0,0,0),[242,242,236]]);
      const T=[]; ring(T,5.5,6.1,28,y+.04,y+.1,[[226,176,40],[234,184,46]],{gap:.12}); ring(T,8.55,8.9,36,y+.04,y+.1,[[238,238,232]],{gap:.5}); mesh(T); mesh(M); } };
  return {sector,ring,rail,htank,heli,deck};
}

registerBuilding({ id:'de-heliport', name:'German Helipad', role:'Builds and services helicopters · 4 × 4 tiles', dist:92, ty:8, seed:84,
// the helicopter at the hangar door idles: its five-blade main rotor turns, a fifth of a turn repeats the pose
anim:{ frames:8, fps:8, run(root,t){ const r=root.getObjectByName('rotor'); if(r) r.rotation.y-=2*Math.PI/5*t; } },

build(H){
  const C=DE(H), {flip}=C, {CONC,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,STEEL,hazard,shutter,mesh,GEO,block,pipe,YEL,RED,c8,drum,tufts}=H;
  const {ring,rail,htank,heli,deck}=kit(H), T1={step:1.8,w:.24}, hz={rahmen:'holz',k:.9,warm:.3}, gr={...hz,shut:C.TANNE,blumen:.8}, L0=[], Q0=[];
  const lamp=(F,s,y)=>{ F.bb(L0,s-.35,s+.35,y,y+.25,0,.9,DK); F.bb(Q0,s-.28,s+.28,y-.1,y,.1,.82,LT); };

  // ---------- landing pad: deck on a ring of steel columns, radial girders, net, lights ----------
  { const L=[],S=[];
    for(let i=0;i<8;i++){ const a=(i+.5)/8*2*PI,x=PX+Math.cos(a)*PC,z=PZ+Math.sin(a)*PC; c8(S,x,0,z,.5,PY-1.1,shade(W,.08),12); bb(S,x-.8,x+.8,0,.35,z-.8,z+.8,[170,168,162]); c8(S,x,PY-1.6,z,.62,.5,shade(W,.08),12);
      const b=(i+1.5)/8*2*PI,x2=PX+Math.cos(b)*PC,z2=PZ+Math.sin(b)*PC; S.push([bg([x,.6,z],[x2,PY*.5,z2],.14,.14,6),STEEL[1]],[bg([x,PY*.5,z],[x2,.6,z2],.14,.14,6),STEEL[1]]); }
    // ring girder and radial cantilevers under the deck
    ring(S,PC-.45,PC+.45,24,PY-1.6,PY-.6,[[84,94,102],[92,102,110]],{gap:.03});
    for(let i=0;i<16;i++){ const a=i/16*2*PI; S.push([bg([PX+Math.cos(a)*1.2,PY-1.0,PZ+Math.sin(a)*1.2],[PX+Math.cos(a)*(PR-.3),PY-.75,PZ+Math.sin(a)*(PR-.3)],.3,.3,4),STEEL[0]]); S.push([bg([PX+Math.cos(a)*PC,PY-1.5,PZ+Math.sin(a)*PC],[PX+Math.cos(a)*(PR-.5),PY-.9,PZ+Math.sin(a)*(PR-.5)],.12,.12,4),STEEL[1]]); }
    mesh(S,m.beam); deck(PY);
    // safety net round the edge: dark mesh on outriggers, yellow lip
    ring(L,PR,PR+1.25,40,PY-.42,PY-.34,[[58,64,68],[66,72,76]],{gap:.06}); ring(L,PR+1.18,PR+1.36,40,PY-.42,PY-.1,[C.SCHWARZ,[34,34,36]],{gap:.03});
    for(let i=0;i<20;i++){ const a=i/20*2*PI; L.push([bg([PX+Math.cos(a)*(PR-.1),PY-.9,PZ+Math.sin(a)*(PR-.1)],[PX+Math.cos(a)*(PR+1.3),PY-.36,PZ+Math.sin(a)*(PR+1.3)],.07,.07,4),DK]); }
    mesh(L);
    // perimeter lights: green inset lights, amber floodlights on four short masts
    { const G=[],Q=[]; for(let i=0;i<16;i++){ const a=(i+.25)/16*2*PI; bb(G,PX+Math.cos(a)*(PR-.2)-.17,PX+Math.cos(a)*(PR-.2)+.17,PY+.15,PY+.38,PZ+Math.sin(a)*(PR-.2)-.17,PZ+Math.sin(a)*(PR-.2)+.17,[110,236,130]); }
      [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); Q.push([bg([x,PY-.4,z],[x,PY+1.6,z],.07,.07,6),DK]); bb(Q,x-.3,x+.3,PY+1.5,PY+1.85,z-.3,z+.3,DK); }); mesh(G,m.sign); mesh(Q); [.35,2.0,3.6,5.2].forEach(a=>{ const x=PX+Math.cos(a)*(PR+.6),z=PZ+Math.sin(a)*(PR+.6); add(new THREE.BoxGeometry(.5,.12,.5),m.lamp,x,PY+1.45,z); }); }
    // windsock on the back-right rim: striped sock streaming off a white mast
    { const a=-1.15,x=PX+Math.cos(a)*(PR+.5),z=PZ+Math.sin(a)*(PR+.5),L2=[]; L2.push([bg([x,PY-.4,z],[x,PY+5.2,z],.1,.08,8),W]); L2.push([bg([x,PY+5.0,z],[x-.2,PY+5.0,z+.9],.06,.06,6),DK]); for(let k=0;k<5;k++){ const t0=k/5,t1=(k+1)/5,r=t=>.62-t*.34,p=t=>[x-.25-t*3.6,PY+5.0-t*.8,z+.9+t*.9]; L2.push([bg(p(t0),p(t1),r(t0),r(t1),12),k%2?[240,240,234]:[236,110,38]]); } mesh(L2); }
  }


  // ---------- stair from the pad's front edge to the ground: two flights and a landing ----------
  { const L=[],T=[],xa=8.6,xb=14.4,ym=4.6,ZA=[4.0,5.1],ZB=[5.3,6.4],G=[150,154,156];
    const flight=(x0,y0,x1,y1,z0,z1)=>{ const n=Math.round(Math.abs(y1-y0)/.26); for(let i=0;i<n;i++){ const t=(i+.5)/n,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t; bb(T,x-.2,x+.2,y-.06,y+.05,z0+.08,z1-.08,shade(G,.15)); } [z0,z1].forEach(z=>L.push([bg([x0,y0-.2,z],[x1,y1-.2,z],.1,.1,4),STEEL[1]])); const zr=z1+.02; L.push([bg([x0,y0+1.05,zr],[x1,y1+1.05,zr],.05,.05,4),YEL]); for(let k=0;k<=4;k++){ const t=k/4; L.push([bg([x0+(x1-x0)*t,y0+(y1-y0)*t,zr],[x0+(x1-x0)*t,y0+(y1-y0)*t+1.05,zr],.05,.05,4),YEL]); } };
    bb(L,5.6,xa,PY-.32,PY-.02,2.2,5.2,G); flight(xa,PY,xb,ym,ZA[0],ZA[1]); bb(L,xb,xb+1.7,ym-.3,ym,3.9,6.5,G); flight(xb,ym,xa,.05,ZB[0],ZB[1]);
    rail(L,[[xb+1.7,3.9],[xb+1.7,6.5]],ym); [[xb+1.5,4.1],[xb+1.5,6.3],[xb+.2,6.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,ym-.3,z-.12,z+.12,STEEL[1])); bb(L,5.8,6.1,0,PY-.3,4.8,5.1,STEEL[1]); bb(L,xa-.6,xa+.6,0,.1,ZB[0],ZB[1],[170,168,162]);
    mesh(L); mesh(T); }

  // ---------- operations house: rubble ground floor with the crash tender, framed upper floor, half-hipped roof ----------
  { const RF={kind:'walm',mat:'biber',x0:OX0,x1:OX1,z0:OZ0,z1:OZ1,y:OE,h:OR,over:.45,ax:'z',hip:.4,fine:.9,gstep:1.7,gst:9}, D=[[-9.9,-5.1,0,4.55]]; block(OX0,OX1,OZ0,OZ1,0,OE,m.slab);
    [[face('x',OX1),OZ0,OZ1,D,[-15.4,-13,-8.4,-6]],[face('z',OZ1),OX0,OX1,[[-12,-9.4,0,3.1]],[-15.2,-12.5,-9.8]],[flip(face('x',OX0)),OZ0,OZ1,[],[-15,-10.5,-6]],[flip(face('z',OZ0)),OX0,OX1,[],[-15,-10]]].forEach(([F,a,b,h,S],i)=>{ const P=(i?i>1?S:[-15.2,-8.4]:[-15.4,-13,-10.9].slice(0,2)).map(s=>[s,2.5]), U=S.map(s=>[s,6.6]); C.fenster(F,P,1.2,1.6,{rahmen:'creme',shut:C.TANNE,k:.9,warm:.3}); C.wall(F,a,b,.02,OG,'tuff',{holes:[...h,...C.holes(P,1.2,1.6)]}); C.fachwerk(F,a,b,OG+.25,OE-.05,{...T1,holes:C.holes(U,1.2,1.6)}); C.fenster(F,U,1.2,1.6,i>1?hz:gr); C.vorkragung(F,a,b,OG,.12,{step:.75}); });
    const FX=face('x',OX1); shutter(FX,-9.2,-5.8,.1,4.0,C.MOOS); hazard(FX,-9.8,-9.2,0,4.0,0,.5,1); hazard(FX,-5.8,-5.2,0,4.0,0,.5,1); FX.bx(-9.9,-5.1,4.0,4.5,0,.8,m.steel); C.doors(face('z',OZ1),-10.7,1.7,2.8,{q:C.TANNE,n:1}); C.quoins(OX1,OZ1,.1,OG-.3,1,1,{q:C.QUADER[2],h:.6,l:1});
    C.seamroof(RF); C.gauben(RF,'x+',[BZ],{t:.02,w:2.7,h:2.5,kind:'spitz'}); C.gauben(RF,'x+',[-7.2],{t:.14,w:1.8,h:1.15}); C.gauben(RF,'x-',[-15,-11,-7],{t:.14,w:1.8,h:1.15}); lamp(face('z',OZ1),-10.7,3.5); }

  // ---------- control tower: white shaft with stone corners, timbered glass cab, pointed tiled cap ----------
  { const x0=TX-TW,x1=TX+TW,z0=TZ-TW,z1=TZ+TW, c0=TX-CW,c1=TX+CW,d0=TZ-CW,d1=TZ+CW, Y1=TY+CH; block(x0,x1,z0,z1,OE,TY,m.slab); block(c0,c1,d0,d1,TY,Y1,m.black);
    [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b],i)=>{ const P=[[(a+b)/2,14.6]]; C.wall(F,a,b,OE,TY,'kalk',{k:.9,holes:C.holes(P,1.2,1.7)}); C.fenster(F,P,1.2,1.7,{rahmen:'sand',warm:.4}); if(i<2) trim(F,a,b,16.2,.36); });
    [[1,1],[1,-1],[-1,1]].forEach(([i,j])=>C.quoins(TX+i*TW,TZ+j*TW,OE+1,TY-.3,i,j,{q:C.SAND[2],h:.6,l:.9}));
    [[face('x',c1),d0,d1,x1],[face('z',d1),c0,c1,z1],[flip(face('x',c0)),d0,d1,x0],[flip(face('z',d0)),c0,c1,z0]].forEach(([F,a,b,p],i)=>{ C.fachwerk(F,a,b,TY+.15,TY+1.35,{step:1.5,w:.2,pat:['x']}); H.glaze(F,a+.15,b-.15,TY+1.45,Y1-.2,5,2,{warm:.35,fr:0}); for(let k=0;k<=4;k++){ const s=a+.1+k*(b-a-.2)/4; F.bb(L0,s-.11,s+.11,TY+1.35,Y1,0,.24,C.EICHE); } F.bb(L0,a-.05,b+.05,Y1-.25,Y1,0,.3,C.EICHE); C.vorkragung(i%2?(i>1?flip(face('z',p)):face('z',p)):(i>1?flip(face('x',p)):face('x',p)),a,b,TY,CW-TW,{step:.7}); });
    C.seamroof({kind:'tent',mat:'biber',x:TX,z:TZ,r:5.3,y:Y1,h:5.3,n:4,fine:.8,s:.8,finial:0}); L0.push([bg([TX,Y1+4.9,TZ],[TX,Y1+7.3,TZ],.09,.05,6),W]); bb(L0,TX-.5,TX+.5,Y1+6.3,Y1+6.42,TZ-.05,TZ+.05,DK); add(new THREE.SphereGeometry(.2,8,6),m.lamp,TX,Y1+7.4,TZ); }

  // ---------- footbridge from the tower to the pad edge ----------
  { const xa=-8.6, xb=PX-Math.sqrt(PR*PR-(BZ-PZ)**2)+.3, y=PY-.2, L=[];
    bx(xa,xb,y-.6,y,BZ-1.1,BZ+1.1,m.steel); for(let x=xa+.1;x<xb-.6;x+=1.25) bb(L,x,x+1.15,y,y+.1,BZ-1.0,BZ+1.0,shade([150,154,156],.2)); rail(L,[[xa,BZ+1.05],[xb,BZ+1.05]],y+.1); rail(L,[[xa,BZ-1.05],[xb,BZ-1.05]],y+.1);
    [-5.2].forEach(x=>{ bb(L,x-.25,x+.25,0,y-.6,BZ-.25,BZ+.25,STEEL[1]); }); mesh(L); }

  // ---------- hangar: framed walls on a stone foot, open front under a timbered half-hipped gable, the helicopter rolling out ----------
  { const FX=face('x',HX1), FZ=face('z',HZ1), IN=HX1-8.5, RF={kind:'walm',mat:'biber',x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HE,h:HR,over:.5,ax:'x',hip:.36,fine:.95,gstep:1.9,gst:2.7,gq:C.EICHE};
    block(HX0,IN,HZ0,HZ1,0,HE,m.slab); bx(IN,HX1,HE-.35,HE+.05,HZ0,HZ1,m.slab); bx(IN,IN+.15,0,HE-.3,HZ0+.3,HZ1-.3,m.inW); [[HZ0,DZ0-.6],[DZ1+.6,HZ1]].forEach(([a,b])=>block(IN,HX1-.02,a,b,0,HE,m.slab)); bx(IN,HX1-.3,.02,.14,HZ0+.3,HZ1-.3,m.inC);
    { const Q=[]; [IN+2,IN+5.5].forEach(x=>bb(Q,x-.2,x+.2,HE-.6,HE-.4,DZ0+1,DZ1-1,[255,236,190])); mesh(Q,m.sign); }
    hazard(FX,DZ0-.6,DZ0,0,DH,0,.5,1); hazard(FX,DZ1,DZ1+.6,0,DH,0,.5,1); FX.bb(L0,HZ0-.1,HZ1+.1,DH,HE+.15,-.1,.5,C.EICHE); [[HZ0,DZ0-.6],[DZ1+.6,HZ1]].forEach(([a,b])=>C.wall(FX,a,b,.02,DH,'tuff',{}));
    const g=[[HC-2.9,HE+4.3],[HC+2.9,HE+4.3]]; C.seamroof({...RF,gholes:C.holes(g,1.1,1.4)}); C.fenster(FX,g,1.1,1.4,{...hz,warm:.5}); C.hsign(FX,HC,HE+1.75,'HELIPORT',{size:1.3,pad:.4});
    C.gauben(RF,'z+',[-15.2,-11,-6.8],{t:.13,w:1.9,h:1.2}); C.gauben(RF,'z+',[-13.1,-8.9],{t:.54,w:1.5,h:.8,kind:'fleder'}); C.gauben(RF,'z-',[-14,-9],{t:.13,w:1.9,h:1.2});
    const P=[-15.8,-13.2,-7.4].map(s=>[s,4.2]), D=[[-11.5,-9.1,0,3.2]]; C.wall(FZ,HX0,HX1,.02,1.9,'tuff',{holes:D}); C.fachwerk(FZ,HX0,HX1,2.05,HE-.05,{...T1,holes:[...D,...C.holes(P,1.3,1.6)]}); FZ.bb(L0,HX0,-11.5,1.88,2.08,0,.34,C.EICHE); FZ.bb(L0,-9.1,HX1,1.88,2.08,0,.34,C.EICHE); C.fenster(FZ,P,1.3,1.6,gr); C.doors(FZ,-10.3,1.7,2.8,{q:C.TANNE,n:1}); lamp(FZ,-10.3,3.5);
    [[flip(face('x',HX0)),HZ0,HZ1],[flip(face('z',HZ0)),HX0,HX1]].forEach(([F,a,b])=>{ C.wall(F,a,b,.02,1.9,'tuff',{}); C.fachwerk(F,a,b,2,HE-.05,T1); }); C.downpipe(FZ,[HX1-.4],.1,HE-.5,{q:[150,128,108]});
    // apron slab and lead-in line, helicopter half out of the door
    const A=[]; for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(A,HX1+i*2.3+.05,HX1+(i+1)*2.3-.05,0,.12,DZ0-.6+j*(DZ1-DZ0+1.2)/4+.05,DZ0-.6+(j+1)*(DZ1-DZ0+1.2)/4-.05,shade(pick(CONC),.15)); bb(A,HX1-8,HX1+11.4,.12,.17,HC-.15,HC+.15,YEL); mesh(A);
    heli(HX1+4.2,HC,0,{spin:.9,rotor:'rotor'}); }

  // ---------- fuel farm: two tanks in a low bund, pump skid, hose reel ----------
  { const L=[]; for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ1-.4,FZ1,shade(pick(C.QUADER),.12)); for(let i=0;i<4;i++){ bb(L,FX1-.4,FX1,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.QUADER),.12)); bb(L,FX0,FX0+.4,0,.9,FZ0+i*2.45+.04,FZ0+(i+1)*2.45-.04,shade(pick(C.QUADER),.12)); } for(let i=0;i<3;i++) bb(L,FX0+i*2.35+.04,FX0+(i+1)*2.35-.04,0,.9,FZ0,FZ0+.4,shade(pick(C.QUADER),.12)); bb(L,FX0+.4,FX1-.4,0,.1,FZ0+.4,FZ1-.4,[150,148,142]); mesh(L);
    htank(12.6,FZ0+1.0,FZ1-1.0,1.35,2.2); htank(15.6,FZ0+1.0,FZ1-1.0,1.35,2.2);
    const P=[]; bb(P,FX0+.6,FX0+2.2,.1,1.4,FZ0-2.6,FZ0-.4,C.GELB); bb(P,FX0+.5,FX0+2.3,1.4,1.6,FZ0-2.7,FZ0-.3,DK); c8(P,FX0+1.4,1.6,FZ0-1.5,.5,.5,[60,64,66]); pipe(P,[[FX0+1.4,1.0,FZ0-.4],[FX0+1.4,1.0,FZ0+1.2],[12.6,1.0,FZ0+1.2]],.12,[176,182,186]);
    P.push([at(cy(.7,.7,.5,14),FX0+3.6,1.0,FZ0-1.5,PI/2),C.GELB],[at(cy(.45,.45,.56,12),FX0+3.6,1.0,FZ0-1.5,PI/2),[30,28,27]]); bb(P,FX0+3.1,FX0+4.1,0,.55,FZ0-1.8,FZ0-1.2,DK);
    // catwalk over the tanks with a yellow rail and a ladder
    bb(P,12.2,16.0,3.75,3.9,FZ0+3,FZ0+4.4,[150,154,156]); rail(P,[[12.2,FZ0+4.4],[16.0,FZ0+4.4]],3.9); for(let yy=.4;yy<3.8;yy+=.5) bb(P,16.9,17.0,yy,yy+.08,FZ0+3.2,FZ0+4.2,DK); [FZ0+3.2,FZ0+4.2].forEach(z=>bb(P,16.9,17.0,0,4.6,z-.04,z+.04,DK));
    mesh(P); }

  // ---------- small things the base uses: drums, tow bar, ground power unit ----------
  { const P=[]; [[-1.6,1.2,C.MOOS],[-.4,1.6,RED],[-1.2,-.2,C.MOOS]].forEach(q=>drum(P,...q)); bb(P,6.2,8.4,.1,1.4,16.0,17.4,C.MOOS); bb(P,6.3,8.3,1.4,1.55,16.1,17.3,DK); H.wheels(P,[[6.7,16.0],[7.9,16.0],[6.7,17.4],[7.9,17.4]],.3,.2); mesh(P); }
  mesh(L0); mesh(Q0,m.sign); tufts([[-18,1.6],[17.8,5.4],[9.4,17.6],[-3,17.8],[17.6,-17],[-6,-17.8]]);
} });
}
