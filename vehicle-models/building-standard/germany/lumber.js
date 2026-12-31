// German lumberyard (de-lumber), 2 × 2 tiles: the same plan as `lumber`. Kept: the saw hall with its big door and the saw-blade sign, the open saw line
// under a long canopy with the giant blade, the log conveyor climbing into the hall (moving logs), the sawdust silo with its cyclone, logs and sawn stacks.
// German: a Black-Forest sawmill. A huge dark shingled roof with half-hipped ends hangs far over the front, runs on as a long lean-to over the saw line on
// braced oak posts; lime-white foot, larch boards, a timber gallery full of geraniums, solar rows on the sunny slope, a green board SÄGEWERK, three firs.
{
const PI=Math.PI, HX0=-15, HX1=-1, HZ0=-12, HZ1=11, E=11.6, RH=8.6, FT=5.0;      // saw hall: walls, eave, rise of the roof, white foot
const CX1=9.4, CZ0=-12, CZ1=7;                                                  // canopy
const SX=4.6, SZ=-15.6, SR=2.6, SH=16;                                           // sawdust silo
const CVA=[15,1.0,9.2], CVB=[-1,8.8,9.2];                                         // log conveyor: foot and head
const FIRS=[[-15.6,14.6,9.5,1.9],[11.6,-15.4,12,2.2],[15.8,-13.4,8.6,1.7]], LT=[255,222,150];
const SHING=[[92,78,68],[80,68,60],[104,89,77],[72,61,55]];

registerBuilding({ id:'de-lumber', name:'German Lumberyard', role:'Gathers and saws timber · 2 × 2 tiles', dist:88, ty:8.5, seed:55,
// in the game the log conveyor runs: the logs ride up the belt one slot (three roller pitches) per loop, the top one
// disappears into the hall's intake and a fresh log grows onto the belt at the foot.
anim:{ frames:12, fps:5, run(root,t){ const dx=(CVB[0]-CVA[0])*3/14*t, dy=(CVB[1]-CVA[1])*3/14*t;
  root.traverse(o=>{ if(o.name==='clog'){ o.position.x+=dx; o.position.y+=dy; } }); const e=root.getObjectByName('clognew'); if(t>0){ const k=t*t*(3-2*t); e.visible=true; e.scale.setScalar(Math.max(.01,k)); } } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,V,J,R,cy,at,bg,shade,pick,bb,face,STEEL,mesh,GEO,block,pipe,YEL,c8,tufts,wheels,place}=H, ST=C.STAHL, EI=C.EICHE, LA=[[204,150,94],[190,137,84],[216,164,108]];
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]], DK=[52,60,66], W=[238,235,226];
  const log=(L,a,b,r)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06); L.push([bg(a,b,r,r*.93,9),shade(pick(BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade([206,164,108],.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade([206,164,108],.2)]); };

  // ---------- saw hall: white foot, larch boards, gallery, half-hipped shingle roof ----------
  { const Z=face('z',HZ1), X=face('x',HX1), BX=flip(face('x',HX0)), BZ=flip(face('z',HZ0)), dr=[-10.8,-5.2], hd=[-11.3,-4.7,0,6.9], Q=[], L=[]; block(HX0+.05,HX1-.05,HZ0+.05,HZ1-.05,0,E+.4,m.slab);
    const lo=[[-13.2,2.9]], up=[[-13,9.35],[-9.7,9.35],[-6.3,9.35],[-3,9.35]], dh=[-4.1,-2.5,0,3.1];
    [[Z,HX0,HX1,[hd,dh,...C.holes(lo,1.4,1.8)],C.holes(up,1.5,2)],[X,HZ0,HZ1,[],[]],[BX,HZ0,HZ1,C.holes([-8,-3,2,7].map(s=>[s,2.9]),1.4,1.8),C.holes([-8,-3,2,7].map(s=>[s,8.6]),1.4,1.8)],[BZ,HX0,HX1,[],C.holes([[-11,8.6],[-5,8.6]],1.4,1.8)]].forEach(([F,a,b,h,u])=>{ C.wall(F,a,b,.02,1,'bosse',{h:.5,len:1.3,holes:h}); C.wall(F,a,b,1,FT,'kalk',{holes:h}); C.boards(F,a,b,FT+.25,E+.6,{cols:LA,vert:1,w:.5,holes:[...h,...u]}); F.bb(L,a,b,FT,FT+.3,0,.3,shade(EI,.1)); });
    const f={rahmen:'weiss',warm:.3}; C.fenster(Z,lo,1.4,1.8,{...f,shut:C.TANNE,blumen:1}); C.fenster(Z,up,1.5,2,{...f,shut:C.TANNE}); [2.9,8.6].forEach(y=>C.fenster(BX,[-8,-3,2,7].map(s=>[s,y]),1.4,1.8,f)); C.fenster(BZ,[[-11,8.6],[-5,8.6]],1.4,1.8,f);
    C.holzbalkon(Z,HX0+.1,HX1-.1,7.3,{d:1.5,h:1.05,blumen:1});
    const RF={kind:'walm',mat:'schiefer',cols:SHING,cap:SHING[2],x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:E,h:RH,over:.8,overl:1.9,ax:'z',hip:.38,slant:.75,gable:'bretter',gcols:LA,trim:EI}; C.seamroof(RF); C.pvdach(RF,'x+',-9.6,3.6,.3,.82); C.gauben(RF,'x+',[7.4],{t:.34,w:1.9,h:1.1,kind:'fleder'}); C.gauben(RF,'x-',[-8,-2,4],{t:.3,w:1.9,h:1.1,kind:'fleder'}); C.schornstein(-10.6,-7.5,E+4,E+RH+1.4,{w:1.1,d:1.4});
    // sliding door in green boards, staff door, saw blade in the gable
    { const [a,b]=dr,n=9,w=(b-a)/n,h=6.2,P=[C.TANNE,C.K(C.TANNE,1.2),C.K(C.TANNE,1.35)]; Z.bx(a,b,.05,h,0,.1,m.black); for(let i=0;i<n;i++) Z.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.24,shade(pick(P),.12)); const c=(a+b)/2; [[a,c],[c,b]].forEach(([p,q])=>{ [.1,h/2-.15,h-.4].forEach(y=>Z.bb(L,p,q,y,y+.3,.22,.38,W)); [p,q-.26].forEach(s=>Z.bb(L,s,s+.26,.1,h,.22,.38,W)); [[.4,h/2-.15],[h/2+.15,h-.4]].forEach(([u,v])=>Z.bar(L,[p+.2,u],[q-.2,v],.2,.36,W)); }); Z.bb(L,a-.5,b+.5,h+.05,h+.45,0,.6,EI); [a-.3,b+.3].forEach(s=>Z.bb(L,s-.2,s+.2,0,h+.1,0,.4,EI)); }
    C.doors(Z,-3.3,1.4,2.8,{n:1,q:C.TANNE}); [-12.2,-1.9].forEach(x=>{ Z.bb(L,x-.35,x+.35,5.6,5.9,0,.9,DK); Z.bb(Q,x-.28,x+.28,5.48,5.6,.1,.85,LT); });
    { const y=14.35,r=1.75,B=[]; for(let i=0;i<18;i++){ const t=i/18*2*PI; B.push([at(GEO(.42,.6,.22),-8+Math.sin(t)*r,y+Math.cos(t)*r,HZ1+.36,0,0,-t+.5),[206,214,218]]); } B.push([at(cy(r,r,.24,24),-8,y,HZ1+.36,PI/2),[214,222,226]],[at(cy(.6,.6,.34,16),-8,y,HZ1+.38,PI/2),[34,38,42]],[at(cy(.2,.2,.44,10),-8,y,HZ1+.4,PI/2),[214,222,226]]); mesh(B,m.bladeS); }
    mesh(L); mesh(Q,m.sign); }

  // ---------- open saw line: the roof runs on over it on braced oak posts ----------
  { const L=[],Q=[],z0=CZ0,z1=CZ1,x1=CX1; block(-1,x1+.4,z0,z1+.4,0,.3,m.slab); const P=[z0+.4,-5.8,.6,z1-.4]; P.forEach(z=>bb(L,x1-.9,x1+.1,.2,.8,z-.48,z+.48,C.BOSSE[2])); C.staender(P.map(z=>[x1-.4,z]),.8,9.3,{ax:'z',r:.36,brace:1.5}); P.forEach(z=>{ bb(L,-1,x1+.6,9.35,9.8,z-.22,z+.22,shade(EI,.1)); L.push([bg([x1-.4,7.4,z],[x1-2.8,9.6,z],.2,.2,4),shade(EI,.1)]); }); bb(L,x1-.75,x1-.05,8.95,9.4,z0,z1,shade(EI,.1));
    C.seamroof({kind:'lean',mat:'schiefer',cols:SHING,cap:SHING[2],trim:EI,over:0,A:[11,9.75,z0-.6],B:[11,9.75,z1+.6],C:[-1.1,12.7,z1+.6],D:[-1.1,12.7,z0-.6]}); H.trim(face('x',x1+.05),z0,z1,9.05,.3);
    // the end toward the camera: rafters, boarded triangle
    { const F=face('z',z1+.2); C.boards(F,-.9,10.2,9.75,12.6,{cols:LA,vert:1,w:.5,top:s=>12.35-(s+1.1)*.244}); }
    { const q=Math.atan2(2.95,12.1); for(let i=0;i<3;i++) for(let j=0;j<4;j++) for(let k=0;k<2;k++){ const t=3+j*1.1; Q.push([at(GEO(1,.16,.7),-1.1+Math.cos(q)*t+.1,12.7-Math.sin(q)*t+.32,-9+i*5.4+k*.8,0,0,-q),shade(pick([[70,104,118],[86,122,134],[58,90,104]]),.35)]); } mesh(Q.splice(0),m.pane); }
    C.hsign(face('x',11.05),-2.5,9.7,'SÄGEWERK',{size:1.5,art:'gruen',pad:.45}); [-7.4,2.4].forEach(z=>L.push([bg([10.9,11.4,z],[9.4,10.3,z],.09,.09,5),ST]));
    C.boards(face('x',-1),z0,z1,.4,9.9,{cols:LA,vert:1,w:.55,back:0}); [-8.6,-2.6,3.6].forEach(z=>{ bb(Q,2.6,6.4,9.1,9.3,z-.2,z+.2,[255,236,190]); bb(L,2.4,6.6,9.25,9.45,z-.28,z+.28,DK); }); mesh(Q,m.sign); mesh(L);
    const S=[]; bb(S,2.2,6.2,.3,1.9,-11,5.6,shade([112,116,108],.2)); for(let i=0;i<17;i++) S.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),[70,70,68]]); [3.0,5.4].forEach(x=>bb(S,x-.12,x+.12,1.9,2.3,-11,5.6,YEL)); log(S,[4.2,2.95,-10.6],[4.2,2.95,-3.4],.78); for(let i=0;i<3;i++) bb(S,3.4+i*.6,3.9+i*.6,2.2,3.4,-1.4,5.2,shade(WD[i],.2)); bb(S,1.2,2.2,.3,4.4,-3.4,-1.6,C.TANNE); mesh(S); const b=at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2); b.rotateY(0); add(b,m.plateG,2.6,3.2,-2.5); const T=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),2.6,3.2+Math.sin(t)*2.35,-2.5+Math.cos(t)*2.35,-t+.6),[196,200,198]]); } mesh(T); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,2.7,3.2,-2.5); }
  { const L=[],D=[];
    // glazed control cabin on the saw line, guard rail along the floor edge
    bb(L,5.9,8.2,.3,1.5,3.6,6.2,W); bb(D,5.95,8.15,1.5,3.0,3.65,6.15,[96,160,178]); [[5.9,3.6],[8.05,3.6],[5.9,6.05],[8.05,6.05]].forEach(([x,z])=>bb(L,x,x+.15,1.5,3.1,z,z+.15,DK)); bb(L,5.75,8.35,3.0,3.25,3.45,6.35,DK);
    [[-11.0,-6.4],[-5.2,0]].forEach(([a,b])=>{ [.75,1.25].forEach(h=>L.push([bg([9.55,h+.2,a],[9.55,h+.2,b],.07,.07,5),YEL])); for(let i=0;i<4;i++){ const z=a+(b-a)*i/3; L.push([bg([9.55,.2,z],[9.55,1.45,z],.08,.08,5),YEL]); } });
    // black and yellow kick strip on the slab edge
    for(let i=0;i<38;i++) bb(L,9.8,9.92,.02,.32,-12+i*.51,-11.49+i*.51,i%2?[26,24,20]:YEL);
    mesh(L); mesh(D,m.pane); }
  // log conveyor climbing into the hall
  { const L=[],a=CVA,b=CVB; [-1.1,1.1].forEach(o=>L.push([bg([a[0],a[1],a[2]+o],[b[0],b[1],b[2]+o],.24,.24,4),YEL])); const n=14, LG=[]; for(let i=0;i<=n;i++){ const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),STEEL[1]])); if(i%3===1&&i<13){ const G=[]; log(G,[x,y+.95,7.4],[x,y+.95,11.0],.66); LG.push([G,x,y+.95]); } } mesh(L);
    // each log on the belt is its own group so the anim can carry them up into the hall; a spare copy of the lowest log,
    // hidden in the still, grows in at the foot while the others ride up one slot
    LG.forEach(([G,x,y],j)=>{ const g=H.group(x,y,9.2); g.name='clog'; add(H.merge(G),m.any,-x,-y,-9.2,g); if(j===0){ const e=H.group(x,y,9.2); e.name='clognew'; e.visible=false; add(H.merge(G),m.any,-x,-y,-9.2,e); } }); block(-1.3,.2,7.4,11.0,8.0,11.2,m.steel); block(.2,.3,7.8,10.6,8.4,10.9,m.black); }
  // conveyor finish: drive motor, side guards, hand rail, feet
  { const L=[],a=CVA,b=CVB,p=(t,h,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,9.2+o]; [-1.35,1.35].forEach(o=>L.push([bg(p(.02,-.35,o),p(.98,-.35,o),.13,.13,4),[70,80,88]])); for(let i=0;i<9;i++) L.push([bg(p(.06+i*.11,-.35,1.35),p(.06+i*.11,.95,1.35),.06,.06,4),YEL]); L.push([bg(p(.06,.95,1.35),p(.94,.95,1.35),.07,.07,5),YEL]); bb(L,CVA[0]-.6,CVA[0]+.7,.25,1.5,10.7,11.7,C.TANNE); L.push([bg([CVA[0]+.05,.9,11.6],[CVA[0]+.05,.9,12.5],.4,.4,10),[60,68,74]]); [[CVA[0],8.1],[CVA[0],10.3]].forEach(([x,z])=>bb(L,x-.5,x+.5,0,.25,z-.45,z+.45,[180,180,174])); mesh(L); }

  // ---------- sawdust silo: larch boards in steel hoops, shingled cap, steel cyclone ----------
  { const L=[],x=SX,z=SZ,q=(k,r,y)=>[x+Math.sin(k)*r,y,z+Math.cos(k)*r]; add(cy(SR+.4,SR+.5,.5,20),m.slab,x,.25,z); C.lathe(x,z,.5,[[SR,0],[SR,SH-.5]],{n:28,cols:LA,th:3.9,v:.16,lap:.06}); [2.4,5.3,8.2,11.1].forEach(y=>C.ringbox(L,x,z,y,SR+.02,{h:.24,d:.16,n:20,q:ST})); { const B=[]; C.ringbox(B,x,z,13.6,SR+.02,{h:.7,d:.16,n:20,q:[1,1,1]}); mesh(B.map(e=>e[0]),m.team); }
    C.lathe(x,z,SH,[[SR+.45,0],[1.1,1.7]],{n:18,cols:SHING,th:.6}); add(cy(SR+.3,SR,.3,18),m.slab,x,SH-.12,z); { const t=.9,o=q(t,SR+.3,0); for(let y=.9;y<SH;y+=.55) L.push([at(GEO(.8,.09,.12),o[0],y,o[2],0,t,0),ST]); [-.38,.38].forEach(e=>L.push([at(GEO(.09,SH-.5,.09),o[0]+Math.cos(t)*e,SH/2+.2,o[2]-Math.sin(t)*e),ST])); }
    pipe(L,[[-3,14.8,-9],[0.6,19.2,-12.6],[SX,20.2,SZ]],.55,[200,206,208]); pipe(L,[[4.2,3,-11.2],[4.2,3,-13.4]],.5); L.push([at(new THREE.CylinderGeometry(1.5,.3,2.6,12),SX,18.6,SZ),[186,194,198]]); c8(L,SX,19.9,SZ,1.55,1.6,[204,210,212]); mesh(L); }
  // log piles, sawn stacks, stump, loader, trees
  { const L=[]; const pile=(x,z,n,r,l,al)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; al?log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r):log(L,[x+o,y,z-l/2+J(.5)],[x+o,y,z+l/2+J(.5)],r); } }; pile(14.0,-7.6,5,.78,5.6,1); pile(-9.8,13.5,3,.74,6.8,1); pile(11.6,13.4,3,.7,5.2,1); const st=(x,z,ry)=>{ for(let k=0;k<6;k++) for(let j=0;j<4;j++) ry?bb(L,x-1.2+j*.6,x-.66+j*.6,.3+k*.42,.66+k*.42,z-2.4,z+2.4,shade(pick(WD),.3)):bb(L,x-2.6,x+2.6,.3+k*.42,.66+k*.42,z-1.2+j*.6,z-.66+j*.6,shade(pick(WD),.3)); [-1.6,1.6].forEach(o=>ry?bb(L,x-1.3,x+1.3,0,.3,z+o-.15,z+o+.15,BK[1]):bb(L,x+o-.15,x+o+.15,0,.3,z-1.3,z+1.3,BK[1])); }; st(-2.6,13.6,0); st(4.4,13.8,0); st(12.2,5.2,1); [[12.4,-7.6,4.4],[15.6,-7.6,4.4],[-12.0,13.5,2.6],[-7.6,13.5,2.6]].forEach(([x,z,w])=>{ bb(L,x-.16,x+.16,0,.3,z-w,z+w,[70,80,88]); [-1,1].forEach(o=>bb(L,x-.16,x+.16,0,2.6,z+o*w-.16,z+o*w+.16,YEL)); }); [[-2.6,13.6],[4.4,13.8]].forEach(([x,z])=>[-1.5,1.5].forEach(o=>bb(L,x+o-.09,x+o+.09,.26,2.86,z-1.26,z+1.26,C.TANNE))); [-1.4,1.4].forEach(o=>bb(L,10.94,13.42,.26,2.86,5.2+o-.09,5.2+o+.09,C.TANNE)); mesh(L); }
  { const L=[]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,YEL); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,[52,58,62]); [-.7,.7].forEach(o=>bb(L,1.55,1.68,1.5,1.85,o-.2,o+.2,[255,240,200])); L.push([bg([-1.8,2.4,.6],[-1.8,3.5,.6],.09,.09,6),[60,66,70]]); bb(L,-.4,0,4.15,4.4,-.2,.2,[240,130,40]); bb(L,-1.0,.6,2.1,3.9,-.95,.95,[70,112,124]); bb(L,-1.2,.8,3.9,4.15,-1.1,1.1,YEL); wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),YEL],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[90,88,84]); log(L,[4.9,1.3,-2.2],[4.9,1.3,2.2],.62); place(L,15.0,2.4,PI/2); } 
  // three firs where the US yard has its trees
  { const L=[]; FIRS.forEach(([x,z,h,r])=>{ L.push([bg([x,0,z],[x,h*.3,z],.26,.2,7),BK[0]]); for(let i=0;i<7;i++){ const t=i/7,q=r*(1-t*.86),y=h*(.13+t*.78); for(let k=0;k<9;k++){ const a=k/9*2*PI+i*.35; L.push([at(new THREE.ConeGeometry(q*.36,q*.95,5).scale(1,1,.6),x+Math.sin(a)*q*.52,y+J(.12),z+Math.cos(a)*q*.52,0,a,0).translate(0,0,0),shade([[42,84,52],[52,98,60],[36,72,46]][(k+i)%3],.25)]); } L.push([at(new THREE.ConeGeometry(q*.72,h*.24,9),x,y+h*.07,z),shade([46,90,56],.15)]); } }); mesh(L,m.leaf); }
  tufts([[-15.4,11.6],[9.8,7.6],[13.6,-3],[1,12]]);
} });
}
