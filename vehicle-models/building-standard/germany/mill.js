// German tank factory (de-mill), 4 × 4 tiles: the same plan as `mill`. Kept: four saw-tooth glass halls, the tall assembly bay with a tank rolling
// out of its striped door, three stacks, the tower crane lifting a turret, the workshop block with its second shutter.
// German: a Ruhr works in the Zollverein manner. Strict cubes of dark red clinker set in a black steel grid, long ribbons of glass running round
// them; the assembly bay like the Berlin turbine hall of 1909, with a wall of glass between grooved concrete pylons under a many-sided gable, a green
// copper roof and the yellow board PANZERWERK; tall round clinker stacks with steel hoops and corbelled crowns, a workshop in the manner of the
// first modern factory (glass corner in thin steel, buff brick base and attic), solar rows on its roof, a tank with an arrow-shaped turret.
{
// ---------- every number (metres) ----------
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=6.2;          // saw-tooth production hall: walls, eaves, teeth, tooth height
const BX0=4, BX1=16, BZ0=-16, BZ1=-.4, BH=21.6, DZ=[-13,-3.4], DH=11;  // tall assembly bay and its tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2;                        // workshop and offices
const CROWN=[[8.1,0],[6.5,3.1],[3.5,5.4],[0,6.2]];           // half outline of the many-sided gable over the bay: distance from the middle, height over the wall
const STACKS=[[6.4,-17.9,42,1.4],[9.7,-17.9,37,1.3],[12.8,-17.9,32,1.2]];  // exhaust stacks: x, z, height, radius
const JIB=9.2, TX=15.2;                                               // reach of the crane jib; the finished tank, half out of the door
const BUFF=[[214,182,128],[202,169,115],[224,193,141],[192,158,106]];  // buff Westphalian brick

registerBuilding({ id:'de-mill', name:'German Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const {THREE,add,root,m,V,cy,at,bg,merge,bar,bx,shade,bb,pick,face,trim,STEEL,hazard,shutter,mesh,GEO,pipe,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift}=H, C=DE(H), {flip}=C, S=C.STAHL;
  const L=[], Q=[], W=[214,220,222], DK=[48,52,56], LT=[255,226,160]; const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- main production hall: clinker in a steel grid, two ribbons of glass, saw-tooth north lights ----------
  { bx(AX0,AX1,0,AE,AZ0+.14,AZ1-.14,m.slab); const F=face('z',AZ1-.1), hs=[[-10.3,-2.7,0,6.2]], cell=(i,j)=>j===3||j===5?'g':'b';
    C.wall(F,AX0,AX1,.02,1.4,'tuff',{holes:hs}); C.stahlfach(F,AX0+.2,AX1-.2,1.4,AE-.2,{nx:8,ny:7,cell,holes:hs,warm:.16}); C.stahlfach(flip(face('x',AX0+.1)),AZ0+.2,AZ1-.2,1.4,AE-.2,{nx:10,ny:6,cell:(i,j)=>j===2||j===4?'g':'b'}); C.stahlfach(flip(face('z',AZ0+.1)),AX0+.2,AX1-.2,1.4,AE-.2,{nx:7,ny:6,cell:(i,j)=>j===2||j===4?'g':'b'});
    C.shedreihe(AX0,AX1,AZ0,AZ1,AE,NT,TH,{mat:'blech'}); F.bb(L,AX0-.05,AX1,AE-.25,AE+.2,0,.6,S); trim(face('z',AZ1+.2),AX0+.1,AX1-.1,AE-.62,.34);
    shutter(face('z',AZ1),-9.6,-3.4,.1,5.6,C.MOOS); hazard(face('z',AZ1),-10.2,-9.6,0,5.7,0,.5,1); hazard(face('z',AZ1),-3.4,-2.8,0,5.7,0,.5,1); bx(-10.4,-2.6,5.6,6.2,AZ1-.1,AZ1+.7,m.steel); }

  // ---------- tall assembly bay: shutter up, a tank rolling out; steel grid, glass slots at the corners, the board over the door ----------
  { const x0=BX0,x1=BX1,z0=BZ0,z1=BZ1,F=face('x',x1),B=face('z',z1),D0=DZ[0]-.8,D1=DZ[1]+.8;
    [[z0,DZ[0]],[DZ[1],z1]].forEach(([a,b])=>bx(x1-.5,x1,0,BH,a,b,m.slab)); bx(x1-.5,x1,DH,BH,DZ[0],DZ[1],m.slab); bx(x0,x1,0,BH,z0,z0+.4,m.slab); bx(x0,x1-.02,0,BH,z1-.4,z1,m.slab); bx(x0,x0+.4,0,BH,z0,z1,m.slab); bx(x0,x1,BH-.3,BH,z0,z1,m.deck);
    bx(x0+.4,x1+.2,0,.16,z0+.4,z1-.4,m.inC); bx(x0+.42,x0+.6,.1,BH-.4,z0+.4,z1-.4,m.inC); bx(x0+.5,x1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC);
    { const K=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(K,x-.25,x+.25,DH+.4,DH+.9,z0+.4,z1-.4,[190,140,40]); } add(merge(K),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    hazard(F,D0,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],D1,0,DH,-.2,.7,1); F.bx(DZ[0]-1.0,DZ[1]+1.0,DH,DH+.75,-.1,.95,m.steel); shutter(F,DZ[0],DZ[1],DH-2.2,DH,[168,174,164]); trim(F,z0,z1+.1,DH+1.25,.55); trim(B,x0+7.2,x1,DH+1.25,.55);
    // sunny front: grooved concrete pylons at the corners, a wall of glass between them, the many-sided gable with the board above
    const cz=(z0+z1)/2, CB={cols:C.BETON,len:2.4,h:.74,gap:.07,d0:.03,d1:.42,v:.1}; [[z0-.05,D0-.05],[D1+.05,z1+.05]].forEach(([a,b])=>{ C.brick(F,a,b,.02,DH+.95,CB); C.brick(F,a,b,DH+1.6,BH-.05,CB); });
    C.stahlfach(F,D0+.1,D1-.1,DH+1.7,BH-.15,{nx:5,ny:3,cell:()=>'g',warm:.2,d:.38}); F.bb(L,z0-.2,z1+.2,BH-.2,BH+.25,0,.3,S);
    { const pts=[...CROWN.map(([o,y])=>[cz-o,BH+.25+y]),...CROWN.slice(0,-1).reverse().map(([o,y])=>[cz+o,BH+.25+y])], top=z=>{ for(let i=0;i<pts.length-1;i++){ const [a,u]=pts[i],[b,v]=pts[i+1]; if(z>=a&&z<=b&&b-a>.01) return u+(v-u)*(z-a)/(b-a)-.12; } return BH+.3; };
      C.giebelfeld(F,z0+.05,z1-.05,BH+.25,BH+6.6,top,{cols:C.BETON,len:1.9,h:.78,v:.1,d1:.3}); C.giebelfeld(flip(face('x',x0+.1)),z0+.05,z1-.05,BH,BH+6.6,top,{cols:C.ZECHE,len:.95,h:.44,v:.24});
      for(let i=0;i<pts.length-1;i++){ const [a,u]=pts[i],[b,v]=pts[i+1],up=v>=u; C.seamroof({kind:'lean',mat:'kupfer',band:0,s:.6,...(up?{A:[x0,u+.1,a],B:[x1+.35,u+.1,a],C:[x1+.35,v+.1,b],D:[x0,v+.1,b]}:{A:[x1+.35,v+.1,b],B:[x0,v+.1,b],C:[x0,u+.1,a],D:[x1+.35,u+.1,a]})}); F.bar(L,[a,u],[b,v],.5,.8,shade(C.PATINA[2],.08)); }
      // roof light and vents along the ridge
      bx(x0+1.6,x1-2.2,BH+6.1,BH+7.1,cz-1.1,cz+1.1,m.dark); const G=[]; for(let i=0;i<6;i++) [-1,1].forEach(e=>G.push([at(GEO(1.25,.08,1.2),x0+2.3+i*1.36,BH+7.25,cz+e*.56,e*.35,0,0),shade(pick(H.GLASS),.3)])); mesh(G,m.pane); }
    C.stahlfach(B,x0+.2,x1-.2,14.1,BH-.1,{nx:4,ny:3,cell:(i,j)=>j===0||i===3?'g':'b',warm:.2}); C.stahlfach(flip(face('z',z0)),x0+.2,x1-.2,.6,BH-.1,{nx:4,ny:7,cell:(i,j)=>i===1?'g':'b'}); C.stahlfach(flip(face('x',x0)),z0+.2,z1-.2,AE,BH-.1,{nx:5,ny:2});
    C.hsign(C.off(F,.3),cz,BH+.5,'PANZERWERK',{size:1.32,pad:.4}); }

  // ---------- workshop: glass corner without a post, buff brick base and attic, second shutter ----------
  { const x0=WX0,x1=WX1,z0=WZ0,z1=WZ1,HH=WH,FX=face('x',x1),FZ=face('z',z1); bx(x0,x1,0,HH,z0,z1,m.slab); bx(x0,x1+.25,HH,HH+.9,z0,z1+.25,m.slab); bx(x0+.3,x1-.1,HH+.8,HH+.95,z0,z1-.1,m.deck);
    const g1=C.glashaut(FX,8.2,z1-.05,1.5,11.1,{w:1.15,floor:3.2,warm:.22}), g2=C.glashaut(FZ,x0+3.2,x1-.05,1.5,11.1,{w:1.12,floor:3.2,warm:.24}), g3=C.bandfenster(FX,.5,7.2,8.2,10.6,{ny:2,warm:.2,sill:BUFF[2]}); L.push([at(GEO(.22,9.7,.22),x1+.08,6.3,z1+.08),S]);
    const o={cols:BUFF,len:.9,h:.4}, hx=[g1,g3,[0,7.3,0,6.6]], hz=[g2,[4.5,6.2,0,3.0]]; C.wall(FX,z0,z1,.02,11.35,'klinker',{...o,holes:hx}); C.wall(FZ,x0,x1,.02,11.35,'klinker',{...o,holes:hz}); [[face('x',x1+.25),z0,z1+.25],[face('z',z1+.25),x0,x1+.25]].forEach(([F,a,b])=>{ F.bx(a,b,11.3,HH+.9,-.3,0,m.slab); C.wall(F,a,b,11.35,HH+.9,'klinker',{...o}); F.bb(L,a-.1,b+.1,HH+.88,HH+1.1,-.4,.3,W); F.bb(L,a,b,11.2,11.4,-.2,.3,S); trim(F,a+.05,b+.05,12.35,.3); });
    shutter(FX,.9,6.3,.1,5.9,C.MOOS); hazard(FX,.3,.9,0,6.0,0,.55,1); hazard(FX,6.3,6.9,0,6.0,0,.55,1); FX.bx(.1,7.1,5.9,6.5,0,.9,m.steel); C.doors(FZ,5.35,1.4,2.6,{n:1,q:C.TANNE}); FZ.bb(L,4.4,6.4,3.0,3.2,0,1.2,S);
    C.pvreihen(5.2,14.4,8.4,13.2,HH+.95,{step:2.3,d:1.6,w:1.2}); }

  // ---------- stacks: dark clinker, steel hoops, corbelled crowns, tied to a frame behind the bay ----------
  STACKS.forEach(([x,z,h,r])=>C.schlot(x,z,h,r,{}));
  { const K=[]; [6,14,22,29].forEach(y=>bb(K,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(K,x,x+.3,0,29.3,-16.85,-16.55,STEEL[1])); add(merge(K),m.beam); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=9.4,Z=3.6,y0=14,y1=31,L=[],JL=[],Yq=[222,160,38],w=.85; const lat=(A,B,ux,uy,L=JL)=>{ /* square lattice between A and B */ const a=V(...A),b=V(...B),n=Math.round(a.distanceTo(b)/1.6); const c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w)); c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(Yq,.2)]); for(let i=0;i<n;i++){ const p=a.clone().lerp(b,i/n).add(c[k]),q=a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]); L.push([bg(p.toArray(),q.toArray(),.075,.075,4),shade(Yq,.3)]); } }); };
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    lat([X,y0,Z],[X,y1,Z],V(1,0,0),V(0,0,1),L); const n0=root.children.length; lat([X-6.5,y1+1,Z],[X+JIB,y1+1,Z],V(0,1,0),V(0,0,1)); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); bb(L,X-1.5,X+1.5,y0-.5,y0+.4,Z-1.5,Z+1.5,[140,138,130]); add(merge(L),m.any); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- tank driving out on its slab ----------
  { C.tank(TX,(DZ[0]+DZ[1])/2,0,{aim:PI}).scale.setScalar(1.2); const K=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(K,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); mesh(K); bx(15.2,17.4,0,.14,.6,6.6,m.slab); }

  // ---------- finish: downpipes, lamps, rails ----------
  { const FX=face('x',16),OX=face('x',15),HZ=face('z',15),OZ=face('z',14); C.downpipe(HZ,[AX0+.1,AX1-.1],.1,16.0,{d:.62,q:[92,98,102]}); C.downpipe(FX,[-15.4],.1,21.6,{d:.6,q:[92,98,102]});
    const rail=(pts,y)=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.7)); [.6,1.15].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.06,.06,4),YEL])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y-.1,z],[x,y+1.15,z],.06,.06,4),YEL]); } } }; rail([[4.4,14.0],[15.0,14.0],[15.0,.2]],14.1);
    [-13.9,-8.2,-2.6].forEach(s=>lampAt(FX,s,DH+.9)); [-12.4,.9].forEach(s=>lampAt(HZ,s,5.4)); [.1,7.4].forEach(s=>lampAt(OX,s,7.2)); lampAt(OZ,6.9,4.6);
    bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[96,108,100]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[116,128,120]); mesh(L); mesh(Q,m.sign); }

  // ---------- goods along the walls ----------
  const P=[], RD=[168,60,40], GN=C.MOOS; [[16.0,-1.0,GN],[16.1,-2.3,RD],[16.2,8.4,GN],[17.4,8.9,YEL],[3.0,16.0,RD],[1.6,16.0,GN],[2.3,17.0,RD]].forEach(q=>drum(P,...q)); cont(8.4,0,16.4,[168,66,44]); cont(8.8,2.75,16.3,[196,186,164]); cont(-13.4,0,16.5,[70,98,66]);
  rounds(P,16.6,11.0); rounds(P,16.8,13.6); rounds(P,13.8,16.4); wheel(P,-1.0,16.2,4); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([92,98,66],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[62,66,46]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); [[18.6,8.4,.05],[18.8,11.8,-.04],[17.8,-17.2,PI/2]].forEach(q=>barrier(...q)); tufts([[-15.8,15.6],[3.6,15.5],[15.6,14.6],[16.6,-15.9],[18.2,10.0],[-10,17.3]]);
} });
}
