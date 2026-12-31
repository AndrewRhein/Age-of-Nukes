// British lumberyard (gb-lumber), 2 × 2 tiles, finished building only: the same plan as `lumber`. Kept: gabled saw hall, open saw line under its canopy with the
// giant blade, the log conveyor climbing into the hall (named logs), sawdust silo with the cyclone, log piles, planks, loader, the three trees.
// British: an oak-framed Tudor saw hall, black studs and herringbone on white plaster over a Cotswold stone foot, jettied storey and gable, steep stone-slate
// roofs, black oak posts with a toothed station valance along the saw line, a banded red-brick silo with a slate cone and the name board on the eave.
{
const HX0=-15, HX1=-1, HZ0=-12, HZ1=11, E=12.6, RI=7.2, RC=-8;   // saw hall: walls, eaves, roof rise, ridge line
const CX1=9.4, CZ0=-12, CZ1=7, CH=9.5;                          // saw-line canopy: outer frame line, depth, eave
const SX=4.6, SZ=-15.6, SR=2.6, SH=16;                           // sawdust silo
const CVA=[15,1.0,9.2], CVB=[-1,8.8,9.2];                         // log conveyor: foot and head
const BLADE=[2.6,3.2,-2.5];                                      // the big saw blade
const TREES=tree=>{ tree(-15.4,14.4,8.5,1.9); tree(11.6,-15.4,10,2.2); tree(15.8,-13.4,7,1.6); };
const CCZ0=[CZ0+.4,-5.8,.6,CZ1-.4];
const W=[232,230,222], DK=[40,40,42], GN=[[36,82,62],[30,72,54],[44,92,70]], BK0=[34,32,31];

registerBuilding({ id:'gb-lumber', name:'British Lumberyard', role:'Gathers and saws timber · 2 × 2 tiles', dist:88, ty:8.5, seed:55,
// in the game the log conveyor runs: the logs ride up the belt one slot (three roller pitches) per loop, the top one
// disappears into the hall's intake and a fresh log grows onto the belt at the foot.
anim:{ frames:12, fps:5, run(root,t){ const dx=(CVB[0]-CVA[0])*3/14*t, dy=(CVB[1]-CVA[1])*3/14*t;
  root.traverse(o=>{ if(o.name==='clog'){ o.position.x+=dx; o.position.y+=dy; } }); const e=root.getObjectByName('clognew'); if(t>0){ const k=t*t*(3-2*t); e.visible=true; e.scale.setScalar(Math.max(.01,k)); } } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,PI,V,J,cy,at,bg,shade,pick,bb,face,mesh,GEO,block,pipe,YEL,c8,tufts,tree,wheels,place}=H, STEEL=GN;
  const WD=[[168,124,76],[186,140,88],[150,108,64]], BK=[[104,74,50],[90,62,42],[118,86,58]];
const log=(L,a,b,r)=>{ const A=V(...a),B=V(...b),d=B.clone().sub(A).normalize().multiplyScalar(.06); L.push([bg(a,b,r,r*.93,9),shade(pick(BK),.35)],[bg(B.clone().add(d.clone().multiplyScalar(-.5)).toArray(),B.clone().add(d).toArray(),r*.86,r*.86,9),shade([206,164,108],.2)],[bg(A.clone().sub(d).toArray(),a,r*.86,r*.86,9),shade([206,164,108],.2)]); };

  // ---------- saw hall: stone foot, two timbered storeys, timbered gable, stone-slate roof ----------
  { const Y1=2.4,Y2=7.5,J1=.3,J2=.6,FX=face('x',HX1),FZ=face('z',HZ1),F2=face('z',HZ1+J1),F3=face('z',HZ1+J2),c=(HX0+HX1)/2,hw=(HX1-HX0)/2,D=[-10.8,-5.2,6.2],over=.75,k=RI/(hw+over),tp=x=>E+RI-k*Math.abs(x-c)-.4, L=[],Q=[];
    block(HX0,HX1,HZ0,HZ1,0,E,m.slab); block(HX0,HX1,HZ1-.1,HZ1+J1,Y2,E,m.slab); { const g=H.extrude([[HX0,E],[HX1,E],[c,E+RI-.5]],HZ1+J2-HZ0,m.white,(HZ0+HZ1+J2)/2,H.root,0); }
    const hs=[[D[0]-.3,D[1]+.3,0,D[2]+.3],[-4.4,-2.2,0,3.3]], P1=[[-13,4.9],[-3.1,5.3]], P2=[-12.9,-9.65,-6.35,-3.1].map(s=>[s,10.1]);
    C.wall(FZ,HX0,HX1,.02,Y1,'cots',{holes:hs}); C.sash(FZ,P1,1.7,2,{head:'plain',nx:4,ny:4,warm:.3}); C.timber(FZ,HX0,HX1,Y1,Y2,{holes:[...hs,...C.holes(P1,1.7,2)],herring:.3}); C.jetty(F2,HX0,HX1,Y2+.05,{d:.35}); C.sash(F2,P2,2,2.3,{head:'plain',nx:5,ny:4,warm:.3}); C.timber(F2,HX0,HX1,Y2,E,{holes:C.holes(P2,2,2.3),herring:.5});
    C.jetty(F3,HX0,HX1,E+.1,{d:.3}); C.timber(F3,HX0+.1,HX1-.1,E,E+RI,{top:tp,herring:0,step:1.1}); [[FX,HZ0,HZ1],[flip(face('x',HX0)),HZ0,HZ1],[flip(face('z',HZ0)),HX0,HX1]].forEach(([F,a,b])=>{ C.wall(F,a,b,.02,Y1,'cots'); C.timber(F,a,b,Y1,Y2,{herring:.25}); C.timber(F,a,b,Y2,E,{herring:.35}); }); C.timber(flip(face('z',HZ0)),HX0+.1,HX1-.1,E,E+RI,{top:tp,herring:0});
    C.seamroof({x0:HX0,x1:HX1,z0:HZ0,z1:HZ1+J2,y:E,h:RI,over,kind:'gable',ax:'z',mat:'cotswold',fine:1.05,band:0}); [-1,1].forEach(s=>L.push([bg([c+s*(hw+over),E+.05,HZ1+J2+over+.05],[c,E+RI+.05,HZ1+J2+over+.05],.24,.24,4),BK0])); C.teamline(F2,HX0,HX1,E-.42,{h:.4,d:.3});
    // braced oak doors, staff door, lamps, saw-blade sign
    { const n=8,w=(D[1]-D[0])/n; FZ.bx(D[0],D[1],.05,D[2],0,.08,m.black); for(let i=0;i<n;i++) FZ.bb(L,D[0]+i*w+.03,D[0]+(i+1)*w-.03,.1,D[2],.08,.2,shade(pick(GN),.16)); [[D[0],-8],[-8,D[1]]].forEach(([a,b])=>{ [[.1,.45],[D[2]-.4,D[2]-.05]].forEach(([p,q])=>FZ.bb(L,a+.03,b-.03,p,q,.2,.34,W)); [[a,a+.28],[b-.28,b]].forEach(([p,q])=>FZ.bb(L,p,q,.1,D[2],.2,.34,W)); FZ.bar(L,[a+.2,.4],[b-.2,D[2]-.4],.24,.32,W); }); [[D[0]-.35,D[0]],[D[1],D[1]+.35]].forEach(([a,b])=>FZ.bb(L,a,b,0,D[2]+.35,0,.5,BK0)); FZ.bb(L,D[0]-.35,D[1]+.35,D[2],D[2]+.4,0,.55,BK0); }
    FZ.bb(L,-4.35,-2.25,.05,3.3,0,.34,BK0); FZ.bb(L,-4.1,-2.5,.15,3.1,.3,.44,GN[1]); FZ.bb(L,-3.75,-2.85,2,2.8,.44,.5,[128,186,200]); FZ.bb(L,-4.6,-2.0,0,.22,0,1.2,[190,186,170]);
    [-12,-4.7].forEach(x=>{ FZ.bb(L,x-.35,x+.35,6.5,6.8,0,.8,DK); FZ.bb(Q,x-.28,x+.28,6.38,6.5,.1,.75,[255,222,150]); });
    { const y=E+2.9,r=1.65,z=HZ1+J2+.35; for(let i=0;i<18;i++){ const t=i/18*2*PI; L.push([at(GEO(.4,.55,.22),c+Math.sin(t)*r,y+Math.cos(t)*r,z,0,0,-t+.5),[206,214,218]]); } L.push([at(cy(r,r,.24,24),c,y,z,PI/2),[214,222,226]],[at(cy(.6,.6,.34,16),c,y,z+.02,PI/2),[34,38,42]]); }
    mesh(L); mesh(Q,m.sign); }

  // ---------- open saw line: oak posts and braces, stone-slate roof with a toothed valance ----------
  { const x1=CX1,z0=CZ0,z1=CZ1,L=[],FC=face('x',x1); block(-1,x1+.4,z0,z1+.4,0,.3,m.slab); CCZ0.forEach(z=>{ bb(L,x1-.75,x1-.05,.9,9.4,z-.34,z+.34,shade(BK0,.1)); bb(L,x1-.95,x1+.15,.2,.95,z-.5,z+.5,shade(C.COTS[0],.1)); L.push([bg([x1-.4,6.6,z],[x1-3.2,9.6,z],.24,.24,4),BK0]); [-1,1].forEach(s=>{ if(z+s*2>z0&&z+s*2<z1) L.push([bg([x1-.4,7.4,z],[x1-.4,9.3,z+s*1.9],.2,.2,4),BK0]); }); bb(L,-1,x1,9.4,9.9,z-.22,z+.22,BK0); }); bb(L,x1-.75,x1-.05,9.1,9.8,z0,z1,BK0); mesh(L);
    C.seamroof({kind:'lean',A:[x1+1.5,9.85,z1+.6],B:[x1+1.5,9.85,z0-.6],C:[-1.1,12.9,z0-.6],D:[-1.1,12.9,z1+.6],mat:'cotswold',fine:1.05,band:0,s:.7}); C.valance(FC,z0-.4,z1+.4,9.35,{d:1.35,h:.8}); C.hsign(face('x',x1+1.7),(z0+z1)/2,10.55,'SAWMILL',{size:1.5,pad:.4,bg:C.SIGNGRN}); C.teamline(face('x',x1+1.55),z0-.5,z1+.5,9.55,{h:.3,d:.22});
const S=[]; bb(S,2.2,6.2,.3,1.9,-11,5.6,shade([60,92,78],.2)); for(let i=0;i<17;i++) S.push([bg([2.3,2.0,-10.6+i],[6.1,2.0,-10.6+i],.2,.2,7),[70,70,68]]); [3.0,5.4].forEach(x=>bb(S,x-.12,x+.12,1.9,2.3,-11,5.6,YEL)); log(S,[4.2,2.95,-10.6],[4.2,2.95,-3.4],.78); for(let i=0;i<3;i++) bb(S,3.4+i*.6,3.9+i*.6,2.2,3.4,-1.4,5.2,shade(WD[i],.2)); bb(S,1.2,2.2,.3,4.4,-3.4,-1.6,[60,92,78]); mesh(S); const b=at(cy(2.3,2.3,.14,28),0,0,0,0,0,PI/2); b.rotateY(0); add(b,m.plateG,2.6,3.2,-2.5); const T=[]; for(let i=0;i<24;i++){ const t=i/24*2*PI; T.push([at(GEO(.16,.5,.3),2.6,3.2+Math.sin(t)*2.35,-2.5+Math.cos(t)*2.35,-t+.6),[196,200,198]]); } mesh(T); add(at(cy(.5,.5,.4,12),0,0,0,0,0,PI/2),m.dark,2.7,3.2,-2.5); }
// log conveyor climbing into the hall
  { const L=[],a=CVA,b=CVB; [-1.1,1.1].forEach(o=>L.push([bg([a[0],a[1],a[2]+o],[b[0],b[1],b[2]+o],.24,.24,4),YEL])); const n=14, LG=[]; for(let i=0;i<=n;i++){ const t=i/n,x=a[0]+(b[0]-a[0])*t,y=a[1]+(b[1]-a[1])*t; L.push([bg([x,y+.1,8.1],[x,y+.1,10.3],.14,.14,5),[64,62,60]]); if(i%4===1) [-1.1,1.1].forEach(o=>L.push([bg([x,0,9.2+o],[x,y,9.2+o],.18,.18,4),STEEL[1]])); if(i%3===1&&i<13){ const G=[]; log(G,[x,y+.95,7.4],[x,y+.95,11.0],.66); LG.push([G,x,y+.95]); } } mesh(L);
    // each log on the belt is its own group so the anim can carry them up into the hall; a spare copy of the lowest log,
    // hidden in the still, grows in at the foot while the others ride up one slot
    LG.forEach(([G,x,y],j)=>{ const g=H.group(x,y,9.2); g.name='clog'; add(H.merge(G),m.any,-x,-y,-9.2,g); if(j===0){ const e=H.group(x,y,9.2); e.name='clognew'; e.visible=false; add(H.merge(G),m.any,-x,-y,-9.2,e); } }); block(-1.3,.2,7.4,11.0,8.0,11.6,m.black); block(.2,.3,7.8,10.6,8.4,11.2,m.black); }
  { const L=[],F=face('x',.2); C.boards(F,7.4,11,8,11.6,{cols:GN,w:.4,holes:[[7.8,10.6,8.4,11.2]]}); C.boards(face('z',11),-1.3,.2,8,11.6,{cols:GN,w:.4}); bb(L,-1.4,.7,11.6,11.8,7.2,11.3,DK); mesh(L); }
  // glazed control cabin, guard rail along the floor edge, bay lights, kick strip
  { const L=[],D=[],Q=[]; [-8.6,-2.6,3.6].forEach(z=>{ bb(Q,2.6,6.4,9.1,9.3,z-.2,z+.2,[255,236,190]); bb(L,2.4,6.6,9.3,9.55,z-.28,z+.28,DK); }); mesh(Q,m.sign);
bb(L,5.9,8.2,.3,1.5,3.6,6.2,W); bb(D,5.95,8.15,1.5,3.0,3.65,6.15,[96,160,178]); [[5.9,3.6],[8.05,3.6],[5.9,6.05],[8.05,6.05]].forEach(([x,z])=>bb(L,x,x+.15,1.5,3.1,z,z+.15,DK)); bb(L,5.75,8.35,3.0,3.25,3.45,6.35,DK);
    [[-11.0,-6.4],[-5.2,0]].forEach(([a,b])=>{ [.75,1.25].forEach(h=>L.push([bg([9.55,h+.2,a],[9.55,h+.2,b],.07,.07,5),YEL])); for(let i=0;i<4;i++){ const z=a+(b-a)*i/3; L.push([bg([9.55,.2,z],[9.55,1.45,z],.08,.08,5),YEL]); } });
    // black and yellow kick strip on the slab edge
    for(let i=0;i<38;i++) bb(L,9.8,9.92,.02,.32,-12+i*.51,-11.49+i*.51,i%2?[26,24,20]:YEL);
    mesh(L); mesh(D,m.pane); }
// conveyor finish: drive motor, side guards, hand rail, feet
  { const L=[],a=CVA,b=CVB,p=(t,h,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t+h,9.2+o]; [-1.35,1.35].forEach(o=>L.push([bg(p(.02,-.35,o),p(.98,-.35,o),.13,.13,4),[70,80,88]])); for(let i=0;i<9;i++) L.push([bg(p(.06+i*.11,-.35,1.35),p(.06+i*.11,.95,1.35),.06,.06,4),YEL]); L.push([bg(p(.06,.95,1.35),p(.94,.95,1.35),.07,.07,5),YEL]); bb(L,CVA[0]-.6,CVA[0]+.7,.25,1.5,10.7,11.7,GN[1]); L.push([bg([CVA[0]+.05,.9,11.6],[CVA[0]+.05,.9,12.5],.4,.4,10),[60,68,74]]); [[CVA[0],8.1],[CVA[0],10.3]].forEach(([x,z])=>bb(L,x-.5,x+.5,0,.25,z-.45,z+.45,[180,180,174])); mesh(L); }

  // ---------- sawdust silo: banded brick drum, slate cone, green cyclone and ducts ----------
  { C.ringwall(SX,SZ,SR,SR,0,14.4,{kind:'red',bands:[3.6,7.4],len:.9,h:.44}); C.teamring(SX,SZ,SR+.05,12.9,{h:.45}); C.seamroof({kind:'tent',x:SX,z:SZ,r:SR+.05,n:8,y:14.4,h:3.4,over:.4,mat:'welsh',fine:.8,band:0,finial:0}); const L=[]; const t=.9,x=SX+Math.sin(t)*(SR+.3),z=SZ+Math.cos(t)*(SR+.3); for(let y=.4;y<14;y+=.55) L.push([at(GEO(.8,.09,.12),x,y,z,0,t,0),DK]); [-.38,.38].forEach(o=>L.push([at(GEO(.09,14,.09),x+Math.cos(t)*o,7,z-Math.sin(t)*o),DK]));
    pipe(L,[[-2,14.4,-9],[0.6,19.2,-12.6],[SX,20.2,SZ]],.5,GN[2]); pipe(L,[[4.2,3,-11.2],[4.2,3,-13.4]],.5,GN[0]); L.push([at(new THREE.CylinderGeometry(1.5,.3,2.6,12),SX,18.6,SZ),GN[1]]); c8(L,SX,19.9,SZ,1.55,1.6,GN[2]); c8(L,SX,20.75,SZ,1.62,.14,W); mesh(L); }
// log piles, sawn stacks, stump, loader, trees
  { const L=[]; const pile=(x,z,n,r,l,al)=>{ for(let k=0;k<n;k++) for(let j=0;j<n-k;j++){ const o=(j-(n-k-1)/2)*r*2.04,y=r+k*r*1.76; al?log(L,[x-l/2+J(.5),y,z+o],[x+l/2+J(.5),y,z+o],r):log(L,[x+o,y,z-l/2+J(.5)],[x+o,y,z+l/2+J(.5)],r); } }; pile(14.0,-7.6,5,.78,5.6,1); pile(-9.8,13.5,3,.74,6.8,1); pile(11.6,13.4,3,.7,5.2,1); const st=(x,z,ry)=>{ for(let k=0;k<6;k++) for(let j=0;j<4;j++) ry?bb(L,x-1.2+j*.6,x-.66+j*.6,.3+k*.42,.66+k*.42,z-2.4,z+2.4,shade(pick(WD),.3)):bb(L,x-2.6,x+2.6,.3+k*.42,.66+k*.42,z-1.2+j*.6,z-.66+j*.6,shade(pick(WD),.3)); [-1.6,1.6].forEach(o=>ry?bb(L,x-1.3,x+1.3,0,.3,z+o-.15,z+o+.15,BK[0]):bb(L,x+o-.15,x+o+.15,0,.3,z-1.3,z+1.3,BK[0])); }; st(-2.6,13.6,0); st(4.4,13.8,0); st(12.2,5.2,1); [[12.4,-7.6,4.4],[15.6,-7.6,4.4],[-12.0,13.5,2.6],[-7.6,13.5,2.6]].forEach(([x,z,w])=>{ bb(L,x-.16,x+.16,0,.3,z-w,z+w,DK); [-1,1].forEach(o=>bb(L,x-.16,x+.16,0,2.6,z+o*w-.16,z+o*w+.16,YEL)); }); [[-2.6,13.6],[4.4,13.8]].forEach(([x,z])=>[-1.5,1.5].forEach(o=>bb(L,x+o-.09,x+o+.09,.26,2.86,z-1.26,z+1.26,DK))); [-1.4,1.4].forEach(o=>bb(L,10.94,13.42,.26,2.86,5.2+o-.09,5.2+o+.09,DK)); mesh(L); }
  { const L=[]; bb(L,-2.6,1.6,.9,2.1,-1.1,1.1,YEL); bb(L,-2.5,-1.1,2.1,2.5,-.95,.95,[52,58,62]); [-.7,.7].forEach(o=>bb(L,1.55,1.68,1.5,1.85,o-.2,o+.2,[255,240,200])); L.push([bg([-1.8,2.4,.6],[-1.8,3.5,.6],.09,.09,6),[60,66,70]]); bb(L,-.4,0,4.15,4.4,-.2,.2,[240,130,40]); bb(L,-1.0,.6,2.1,3.9,-.95,.95,[70,112,124]); bb(L,-1.2,.8,3.9,4.15,-1.1,1.1,YEL); wheels(L,[[-1.7,-1.2],[-1.7,1.2],[1.2,-1.2],[1.2,1.2]],.95,.6); [-.8,.8].forEach(o=>L.push([bg([1.2,2.2,o],[4.0,1.4,o],.2,.18,4),YEL],[bg([4.0,.5,o],[5.8,.6,o],.14,.1,4),[60,58,56]])); bb(L,3.8,4.1,.3,2.4,-1.3,1.3,[90,88,84]); log(L,[4.9,1.3,-2.2],[4.9,1.3,2.2],.62); place(L,15.0,2.4,PI/2); }
  TREES(tree); tufts([[-15.4,11.6],[9.8,7.6],[13.6,-3],[1,12]]);
} });
}
