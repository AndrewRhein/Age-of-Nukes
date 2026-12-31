// German barn (de-farm), 3 × 3 tiles: the same plan as `farm`. Kept: the row of three tall round grain stores with their catwalk, the tall elevator leg with
// spouts to every store and its blinking lights, the tower dryer behind, the big barn with X-braced sliding doors and two machine doors, bales and fuel tank.
// German: a Lower-Saxon hall house. One huge half-hipped red tile roof pulled down over low timber-framed walls with red brick infill, a green barn door in a
// cream timbered gable, eyebrow dormers and a gabled loading hatch; the stores are clad in larch under tall slate cones, the leg is black steel with a
// timbered head house under a red tiled cap, the dryer a clinker tower.
{
const PI=Math.PI, BX0=-19, BX1=4, BZ0=-3, BZ1=15, NC=6, EA=6.7, RH=10.2, PL=.8;      // barn: walls, eave, rise of the roof, plinth
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=14.2, CH=7;                          // grain stores: row, radius, wall and cone height
const LX=6.6, LZ=8.2, LH=33, LW=1.2, KZ=[9.55,10.45];                                // elevator leg
const DX=2.2, DZ=-15.6, DH=20.5, DW=2.2, DD=1.8, CWY=17.4;                            // dryer; catwalk between the cones
const SD=[-11.4,-4.2], MD=[-2.4,2.8], DHT=5.6;                                        // sliding doors, machine door
const LT=[255,226,160], WH=[238,235,226];

registerBuilding({ id:'de-farm', name:'German Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const C=DE(H), {flip}=C, {THREE,add,m,cy,at,bg,bb,shade,pick,face,hazard,shutter,mesh,GEO,block,lattice,pipe,trim,YEL,tufts}=H, L=[], Q=[], ST=C.STAHL, LA=C.LAERCHE, LB=[[212,162,106],[200,150,96],[222,174,120]];
  const lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,ST); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- hall house: timber frame with brick infill, one huge half-hipped roof ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1), BX=flip(face('x',BX0)), BZ=flip(face('z',BZ0)), T={step:1.9,w:.27,cols:[[222,124,92],[210,112,82],[232,138,104]]}, W=[[-17,3.5],[-14.2,3.5]], WX=[[-.6,3.5],[12.6,3.5]], WB=[-16,-11,-6,-1].map(s=>[s,3.5]);
    block(BX0+.05,BX1-.05,BZ0+.05,BZ1-.05,0,EA,m.slab);
    const hz=[...C.holes(W,1.5,1.9),[SD[0]-.4,SD[1]+.4,0,DHT+.45],[MD[0]-.7,MD[1]+.7,0,DHT+.7]], g=C.torbogen(FX,NC,5,5.3,{cols:C.QUADER,q:C.TANNE,y0:0}), hx=[...C.holes(WX,1.4,1.9),g];
    [[FZ,BX0,BX1,hz],[FX,BZ0,BZ1,hx],[BX,BZ0,BZ1,[]],[BZ,BX0,BX1,C.holes(WB,1.4,1.9)]].forEach(([F,a,b,h])=>{ C.wall(F,a,b,.02,PL,'bosse',{len:1.3,h:.4,d1:.26,holes:h}); C.fachwerk(F,a,b,PL,EA-.05,{...T,holes:h}); });
    const f={rahmen:'weiss',warm:.3}; C.fenster(FZ,W,1.5,1.9,{...f,shut:null}); C.fenster(FX,WX,1.4,1.9,{...f,blumen:1}); C.fenster(BZ,WB,1.4,1.9,f);
    const G=[[NC-2.6,EA+1.75],[NC,EA+1.75],[NC+2.6,EA+1.75]], RF={kind:'walm',mat:'biber',x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:EA,h:RH,over:.8,ax:'x',hip:.34,gstep:1.8,gst:3.1,gholes:C.holes(G,1.3,1.6)}; C.seamroof(RF); C.fenster(FX,G,1.3,1.6,{...f,warm:.5}); C.fenster(BX,G,1.3,1.6,f); C.vorkragung(FX,BZ0,BZ1,EA-.05,.1,{step:.95});
    C.gauben(RF,'z+',[-15.6,-12,-3.4],{t:.2,w:1.9,h:1.05,kind:'fleder'}); C.gauben(RF,'z+',[-13.8,-9.6,-1.8],{t:.55,w:1.6,h:.85,kind:'fleder'}); C.gauben(RF,'z+',[-7.8],{t:.06,w:2.9,h:2.0,kind:'spitz'}); C.gauben(RF,'z-',[-15,-10,-5,0],{t:.2,w:1.9,h:1.05,kind:'fleder'});
    // crossed boards on the ends of the ridge, weather cock
    [[BX1-1.9,1],[BX0+1.9,-1]].forEach(([x])=>[-1,1].forEach(e=>L.push([bg([x,EA+RH-.2,NC-e*.5],[x,EA+RH+1.7,NC+e*.75],.13,.1,4),WH]))); C.wetterhahn(-7.5,EA+RH+.2,NC,1);
    // sliding doors in fir green with white braces, machine door with hazard posts
    { const [a,b]=SD,h=DHT,c=(a+b)/2,n=10,w=(b-a)/n,P=[C.TANNE,C.K(C.TANNE,1.16),C.K(C.TANNE,1.3)]; FZ.bx(a,b,.05,h,0,.1,m.black); for(let i=0;i<n;i++) FZ.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.24,shade(pick(P),.15)); [[a,c],[c,b]].forEach(([p,q])=>{ [[.1,.42],[h-.4,h-.05]].forEach(([u,v])=>FZ.bb(L,p,q,u,v,.22,.4,WH)); FZ.bb(L,p,p+.3,.1,h,.22,.4,WH); FZ.bb(L,q-.3,q,.1,h,.22,.4,WH); FZ.bar(L,[p+.2,.4],[q-.2,h-.4],.24,.38,WH); FZ.bar(L,[p+.2,h-.4],[q-.2,.4],.24,.38,WH); }); FZ.bb(L,a-.5,b+.5,h+.05,h+.42,0,.6,C.EICHE); }
    shutter(FZ,MD[0],MD[1],.1,DHT,C.MOOS); hazard(FZ,MD[0]-.6,MD[0],0,DHT+.1,0,.55,1); hazard(FZ,MD[1],MD[1]+.6,0,DHT+.1,0,.55,1); FZ.bx(MD[0]-.7,MD[1]+.7,DHT+.1,DHT+.6,0,.8,m.steel); lamp(FX,NC-3.6,4.9); lamp(FX,NC+3.6,4.9); C.downpipe(FZ,[BX0+.2,BX1-.2],.1,EA-.6,{q:[150,128,108]}); }

  // ---------- grain stores: larch boards, steel hoops, tall slate cones ----------
  BIZ.forEach(z=>{ const x=BIX, r=[], P=(t,R,y)=>[x+Math.sin(t)*R,y,z+Math.cos(t)*R]; add(cy(BR+.6,BR+.75,.6,28),m.slab,x,.3,z); C.lathe(x,z,.6,[[BR,0],[BR,BH-.6]],{n:46,cols:LB,th:4.7,v:.16,lap:.06}); [2.3,5.7,9.1,12.3].forEach(y=>C.ringbox(r,x,z,y,BR+.02,{h:.24,d:.16,n:28,q:ST}));
    for(let i=0;i<10;i++){ const t=i/10*2*PI; r.push([at(GEO(.26,BH-1,.2),...P(t,BR+.1,.6+(BH-1)/2),0,t,0),shade(C.HOLZ[2],.15)]); } mesh(r); C.kegel(x,z,BH,BR+.62,CH,{mat:'schiefer',n:26,ball:.8});
    // caged ladder, hatch, aeration fan
    { const t=1.75,[lx,,lz]=P(t,BR+.5,0); for(let y=.9;y<BH-.4;y+=.5) L.push([at(GEO(.12,.07,.7),lx,.5+y,lz,0,t+PI/2,0),ST]); [-.36,.36].forEach(o=>L.push([at(GEO(.08,BH-1,.08),lx+Math.cos(t)*o,.5+BH/2,lz-Math.sin(t)*o),ST]));
      const a=.6; L.push([at(GEO(1.6,1.3,1.1),...P(a,BR+.75,1.25),0,a,0),[176,182,184]],[at(cy(.72,.72,.9,14),...P(a,BR+1.6,1.35),PI/2,a,0),C.GELB],[at(cy(.45,.45,.7,10),...P(a,BR+2.3,1.35),PI/2,a,0),ST],[at(GEO(1,.7,1),...P(a,BR+1.6,.35),0,a,0),C.BETON[1]],[at(GEO(1.3,1.5,.2),...P(2.4,BR+.12,1.6),0,2.4,0),C.TANNE]); } });

  // ---------- elevator leg: black steel, larch casings, timbered head house under a tiled cap ----------
  { lattice(L,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,ST,.15); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,C.BETON[1]); block(LX-.75,LX+.75,LZ-.75,LZ+.75,LH-3.4,LH,m.black);
    KZ.forEach(z=>{ for(let y=1.8;y<LH-.2;y+=2.4) bb(L,LX-.36,LX+.36,y,Math.min(LH,y+2.3),z-.3,z+.3,shade(pick(LA),.15)); for(let y=4.1;y<LH;y+=2.4) bb(L,LX-.42,LX+.42,y,y+.16,z-.36,z+.36,ST); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,LA[0]); bb(L,LX-1.4,LX+1.4,2.2,2.45,LZ+.9,LZ+3.0,ST);
    [11,21].forEach(y=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>[.55,1.05].forEach(k=>L.push([bg([a,y+k,b],[c,y+k,d],.05,.05,4),YEL]))); });
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,ST); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,ST));
    { const a=LX-2,b=LX+2,c=LZ-1.8,d=LZ+2.9,t=LH+3.4; block(a+.05,b-.05,c+.05,d-.05,LH-.2,t,m.slab); [[face('x',b),c,d],[face('z',d),a,b],[flip(face('x',a)),c,d],[flip(face('z',c)),a,b]].forEach(([F,p,q],i)=>{ const W=i<2?[[(p+q)/2,LH+1.9]]:[]; C.fachwerk(F,p,q,LH+.1,t-.05,{step:1.5,w:.2,holes:C.holes(W,1.1,1.3)}); C.fenster(F,W,1.1,1.3,{rahmen:'weiss',warm:1}); C.vorkragung(F,p,q,LH,.12,{step:.9}); }); C.seamroof({kind:'hip',mat:'biber',x0:a,x1:b,z0:c,z1:d,y:t+.1,h:2.6,over:.45,s:.75,fine:.8,ax:'z'});
      [[a-.2,d+.2],[b+.2,c-.2]].forEach(([x,z],i)=>{ const y=t+.75; L.push([bg([x,t-.1,z],[x,y,z],.07,.07,5),ST]); add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,y+.15,z).name='beaconOn'; const e=add(new THREE.SphereGeometry(.26,8,6),m.dark,x,y+.15,z); e.name='beaconOff'; e.visible=false; }); }
    // distributor, spouts to every store and to the dryer, catwalk between the cones
    L.push([at(cy(.95,.95,1.3,14),LX,LH-4.2,LZ),C.GELB],[at(new THREE.ConeGeometry(.95,1.0,14).rotateX(PI),LX,LH-5.35,LZ),C.GELB]); BIZ.forEach(z=>pipe(L,[[LX+.4,LH-5.6,LZ],[BIX,BH+CH-.4,z]],.19,[168,176,180])); pipe(L,[[LX-.2,LH-5.6,LZ-.4],[DX,DH+2,DZ]],.19,[168,176,180]);
    const d=H.V(BIX-LX-LW,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW,CWY,LZ],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.5,ST,.1); lattice(L,[BIX,CWY,BIZ[2]],[BIX,CWY,BIZ[0]],[0,1,0],[1,0,0],.5,ST,.1); for(let z=BIZ[0];z<BIZ[2];z+=.7) bb(L,BIX-.6,BIX+.6,CWY+.5,CWY+.6,z,z+.6,shade(pick(LA),.15)); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY+1.55,BIZ[0]],[BIX+o,CWY+1.55,BIZ[2]],.05,.05,4),YEL]); for(let z=BIZ[0];z<=BIZ[2]+.1;z+=1.55) L.push([bg([BIX+o,CWY+.55,z],[BIX+o,CWY+1.55,z],.05,.05,4),YEL]); });
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,C.BETON[1]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,ST); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,C.GELB); [BIZ[0],BIZ[1],-8.9,.5].forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,C.BETON[1])); }

  // ---------- dryer: clinker tower with blind arches, tiled cap, burner at its foot ----------
  { const x0=DX-DW,x1=DX+DW,z0=DZ-DD,z1=DZ+DD,o={bands:[6,15.5]}; block(x0,x1,z0,z1,0,DH,m.slab); [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b],i)=>{ C.wall(F,a,b,.02,1,'tuff',{h:.5}); C.wall(F,a,b,1,DH,'klinker',o); if(i<2){ C.blenden(F,[[(a+b)/2-.85,7.4],[(a+b)/2+.85,7.4]],1.05,6.6,{win:1.4}); C.bogenfries(F,a,b,DH-.3,{h:.95,w:.9,d:.34,q:C.KLINKER[2],q2:C.CREMEF[1]}); } });
    C.seamroof({kind:'hip',mat:'biber',x0,x1,z0,z1,y:DH,h:3.6,over:.5,s:.85,fine:.85,ax:'x'}); bb(L,x1,x1+1.4,.3,2.9,z0+.3,z1-.3,C.GELB); L.push([at(cy(.8,.8,.5,14),x1+1.45,1.7,DZ,0,0,PI/2),ST]); bb(L,x1,x1+1.3,0,.35,z0+.2,z1-.2,C.BETON[1]); bb(L,x0+.3,x1-.3,0,2.9,z1,z1+1.1,[176,182,184]); for(let i=0;i<4;i++) bb(L,x0+.6+i,x0+1.2+i,1.0,2.5,z1+1.1,z1+1.18,ST);
    for(let y=.8;y<DH-1;y+=.5) bb(L,x1+.3,x1+.38,y+2.4>DH?DH-1:y+2.2,(y+2.4>DH?DH-1:y+2.2)+.07,z1-1.1,z1-.4,ST); [-1.1,-.4].forEach(k=>bb(L,x1+.12,x1+.4,2.9,DH-.6,z1+k-.04,z1+k+.04,ST)); pipe(L,[[x1+1.4,2.6,DZ-.6],[8.6,1.0,DZ+1]],.26,C.GELB); }

  // ---------- props: round bales, fuel tank ----------
  { const HB=[[206,176,104],[194,162,92],[214,186,116]], bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); };
    [-17.6,-16.2,-14.6,-13.2].forEach(x=>[16.8,18.6].forEach(z=>bale(x,0,z))); [-16.9,-13.9].forEach(x=>bale(x,1.6,17.7));
    bb(L,-20,-19.05,0,.5,4.4,9.6,C.BETON[1]); L.push([at(cy(.6,.6,4.2,16),-19.55,1.35,7,PI/2),shade(C.TANNE,.05)]); [-1.3,1.3].forEach(o=>bb(L,-19.95,-19.15,.5,.9,7+o-.2,7+o+.2,ST)); }
  mesh(L); mesh(Q,m.sign); tufts([[-19.6,12.4],[4.8,15.6],[18.6,-8.8],[-2,-18.6],[11.8,17.6]]);
} });
}
