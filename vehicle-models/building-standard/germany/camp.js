// German barracks (de-camp), 4 × 4 tiles: the same plan as `camp`. Kept: the long dormitory with its rows of room windows and stair core,
// the lower second wing, the entrance in the corner, the mess hall, the two-door vehicle bay with a truck, the tall watch tower, the courtyard flag
// and the obstacle course.
// German: a northern brick garrison ("Kaserne"). Dark red clinker with green glazed courses, four stepped gables with cream blind arches in echelon,
// steep red-tiled roofs with rows of small dormers, a yellow board KASERNE, a square brick watch tower with a timbered cab and a pointed tiled cap,
// solar panels in neat rows on the vehicle bay.
{
// ---------- every number (metres) ----------
const FL=3.3, P0=1.0;                                                     // storey height, ground floor level
const AX0=-17.3, AX1=-7, AZ0=-16.2, AZ1=13.2, AE=P0+4*FL+.4, AR=7.7;      // dorm A: four floors and a tall roof, long face to +X
const BX0=-7, BX1=7, BZ0=-16.3, BZ1=-7, BE=P0+3*FL+.4, BR=6.8;            // dorm B: three floors and a roof, gable to the sun
const PX=AX1+1.2, PC=4.5, PW=4.3, PE=AE+1.2;                              // projecting stair bay of dorm A: front, middle, half width, foot of its gable
const LX0=-7, LX1=-1.6, LZ0=-7, LZ1=-1.5, LE=6.6;                         // entrance in the corner
const MX0=-2, MX1=10.5, MZ0=3.5, MZ1=14.8, ME=6.3, MR=6.6;                // mess hall, gable to the sun
const VX0=8, VX1=16.4, VZ0=-7.5, VZ1=2, VE=6.7, VR=9.2;                   // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TB=2.35, TC=21.3, TCH=3.3;                       // watch tower: centre, half width, cab floor, cab height
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                                // vehicle doors on the bay's +X face
const WW=1.35, WH=1.95, wy=f=>P0+f*FL+1.72;                               // windows
const roofs=()=>{ const g={mat:'biber',over:.6}; return {
  A:{...g,kind:'gable',x0:AX0,x1:AX1,z0:AZ0+.8,z1:AZ1-.8,y:AE,h:AR,ax:'z',overl:0,verge:0,gable:0},
  B:{...g,kind:'gable',x0:BX0-5,x1:BX1-.8,z0:BZ0,z1:BZ1,y:BE,h:BR,ax:'x',overl:0,verge:0,gable:0},
  P:{...g,kind:'gable',x0:AX1-5.4,x1:PX-.8,z0:PC-PW,z1:PC+PW,y:PE,h:5.6,over:.35,ax:'x',overl:0,verge:0,gable:0,band:0},
  M:{...g,kind:'gable',x0:MX0,x1:MX1-.8,z0:MZ0,z1:MZ1,y:ME,h:MR,over:.55,ax:'x',overl:.0,verge:0,gable:'klinker',ends:[-1]},
  L:{...g,kind:'hip',x0:LX0-1,x1:LX1,z0:LZ0-1,z1:LZ1,y:LE,h:3,over:.45,ax:'x',s:.8},
  V:{...g,kind:'skirt',x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:1.9,run:1.1,over:.5} }; };
const DK=[48,52,56], LT=[255,226,160], Gv=[176,182,186], YEL=[222,160,38];

registerBuilding({ id:'de-camp', name:'German Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=DE(H), RF=roofs(), {flip}=C, KL=C.KLINKER, CR=C.CREMEF;
  const {THREE,add,m,PI,cy,at,bg,bb,shade,pick,face,glaze,hazard,shutter,mesh,GEO,block,flag,truck,c8,tufts}=H, L=[], Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  const all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f]));
  // one brick front: grey stone foot, clinker with a green glazed course at every floor, white windows under light brick arches; frieze of little arches at the eave
  const front=(F,s0,s1,top,P,{holes=[],n=4,fr=1,warm=.16,w=WW,h=WH}={})=>{ const W=P.map(([s,f])=>[s,wy(f)]), hs=[...holes,...C.holes(W,w,h)]; C.fenster(F,W,w,h,{rahmen:C.ZIEGEL[2],style:'seg',k:.8,warm}); C.wall(F,s0,s1,.02,P0,'tuff',{h:.5,holes}); C.wall(F,s0,s1,P0,top-.05,'klinker',{holes:hs,bands:[...Array(n)].map((_,f)=>P0+f*FL+.2).slice(1)}); if(fr) C.bogenfries(F,s0,s1,top-.3,{h:.95,w:.95,d:.34,q:KL[2],q2:CR[1]}); };

  // ---------- dorm A: four floors, stepped gables at both ends, rows of dormers ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1), BZ=flip(face('z',AZ0)); block(AX0,AX1,AZ0,AZ1,0,AE,m.slab);
    front(FX,AZ0,AZ1,AE,all([-5.3,-2.4,10.9],[0,1,2,3]).filter(([s,f])=>s>0||f>1),{holes:[[PC-PW,PC+PW,0,AE+1]]}); front(FZ,AX0,AX1,AE,all([-15,-12.15,-9.3],[0,1,2,3]),{fr:0}); front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,9),[0,1,2,3])); front(BZ,AX0,AX1,AE,all([-15,-12.15,-9.3],[0,1,2,3]),{fr:0});
    C.seamroof(RF.A); const g={n:4,win:1.5,bands:[AE+1.7]}; C.giebel(FZ,AX0,AX1,AE,AE+AR+2.5,g); C.giebel(BZ,AX0,AX1,AE,AE+AR+2.5,g);
    C.gauben(RF.A,'x+',[-3.8,-.9,10.8],{t:.14,w:1.75,h:1.2}); C.gauben(RF.A,'x+',[-9,-4.6,10.6],{t:.56,w:1.5,h:.85,kind:'fleder'}); C.gauben(RF.A,'x-',C.spread(-14,11,7),{t:.14,w:1.75,h:1.2}); [[-13.6,-7.5],[-13.6,9.2]].forEach(([x,z])=>C.schornstein(x,z,AE+3,AE+AR+1.8,{w:1.2,d:1.8}));
    { const x=-12.15,z=-12.6,y=AE+AR-.4; L.push([bg([x,y,z],[x,y+8,z],.13,.08,6),[196,204,208]]); [4,5.8,7.2].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),DK])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+8.1,z); }
    // stair bay: tall glazed slot between blind arches, board, its own stepped gable
    { const G=face('x',PX), a=PC-PW, b=PC+PW, sl=[PC-.95,PC+.95,3.5,10.6]; block(AX1-1,PX,a,b,0,PE,m.slab); block(AX1-5.2,PX-.1,a+.1,b-.1,AE-1,PE+.1,m.slab);
      glaze(G,PC-.8,PC+.8,3.6,10.5,2,7,{warm:.3,fr:0}); [[-.95,-.8],[.8,.95]].forEach(([p,r])=>G.bb(L,PC+p,PC+r,3.5,10.6,0,.3,shade(CR[0],.05))); G.bb(L,PC-1.15,PC+1.15,10.6,10.95,0,.42,shade(CR[1],.05)); [5.3,7.9].forEach(y=>G.bb(L,PC-.8,PC+.8,y-.14,y+.14,.05,.24,C.STAHL));
      const W=[[PC-2.75,P0+1.72],[PC+2.75,P0+1.72]]; C.fenster(G,W,1.2,WH,{rahmen:C.ZIEGEL[2],style:'seg',k:.8}); C.wall(G,a,b,.02,P0,'tuff',{h:.5}); C.wall(G,a,b,P0,PE-.05,'klinker',{holes:[sl,...C.holes(W,1.2,WH),[PC-.9,PC+.9,0,3]],bands:[4.3,11.3]}); C.blenden(G,[[PC-2.75,4.7],[PC+2.75,4.7]],1.35,6,{win:2.2,cols:CR,ring:KL}); C.portefen(G,PC,1.6,2.3,{y0:.35,q:C.TANNE,fr:C.QUADER[2]}); H.stairs(G,PC-1.1,PC+1.1,0,2,.18,.42,C.TUFF[2]);
      [face('z',b),flip(face('z',a))].forEach(F=>{ C.wall(F,AX1,PX,.02,PE,'klinker',{}); C.wall(F,AX1-5,AX1,AE-.6,PE,'klinker',{}); }); C.seamroof(RF.P); C.giebel(G,a,b,PE,PE+8,{n:4,bands:[PE+1.5]}); H.trim(G,a,b,PE+.02,.34); C.hsign(G,PC,13.05,'KASERNE',{size:1.15,pad:.42}); }
    C.downpipe(FX,[-6.6,9.4],.1,AE-1.4,{q:[150,128,108]}); lamp(FX,10.9,P0+FL-.55); }

  // ---------- dorm B: three floors, stepped gable to the sun ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1); block(BX0,BX1,BZ0,BZ1,0,BE,m.slab);
    front(FZ,BX0,BX1,BE,[...all([.2,2.9,5.5],[0,1,2]),[-5.3,2],[-2.6,2]],{n:3}); front(FX,BZ0,BZ1,BE,all([-14.4,-11.65,-8.9],[0,1,2]),{n:3,fr:0}); front(flip(face('z',BZ0)),BX0,BX1,BE,all([-5.2,-2.5,.2,2.9,5.4],[0,1,2]),{n:3});
    C.seamroof(RF.B); C.giebel(FX,BZ0,BZ1,BE,BE+BR+2.4,{n:4,win:1.4,bands:[BE+1.5]}); H.trim(FX,BZ0,BZ1,BE+.02,.34); C.gauben(RF.B,'z+',[-3,0,3],{t:.15,w:1.75,h:1.2}); C.gauben(RF.B,'z+',[-1.5,1.9],{t:.56,w:1.5,h:.85,kind:'fleder'}); C.gauben(RF.B,'z-',[-3,0,3],{t:.15,w:1.75,h:1.2}); C.schornstein(-1.4,-13.4,BE+3,BE+BR+1.6,{w:1.8,d:1.1}); }

  // ---------- entrance in the corner: sandstone arch in brick under a small hipped roof, clock ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1), zc=(LZ0+LZ1)/2; block(LX0,LX1,LZ0,LZ1,0,LE,m.slab); const h=C.torbogen(FX,zc,2.3,4.0,{y0:.36,cols:C.QUADER}); C.wall(FX,LZ0,LZ1,.02,P0,'tuff',{h:.5,holes:[h]}); C.wall(FX,LZ0,LZ1,P0,LE,'klinker',{holes:[h]}); H.stairs(FX,zc-1.5,zc+1.5,0,2,.18,.5,C.TUFF[2]);
    const P=[[-5.6,3.2],[-3.1,3.2]]; C.fenster(FZ,P,1.3,2.9,{rahmen:C.ZIEGEL[2],style:'seg',k:.8,warm:.4}); C.wall(FZ,LX0,LX1,.02,P0,'tuff',{h:.5}); C.wall(FZ,LX0,LX1,P0,LE,'klinker',{holes:C.holes(P,1.3,2.9)}); C.seamroof(RF.L); lamp(FX,zc-2.1,4.4); lamp(FX,zc+2.1,4.4); }

  // ---------- mess hall: brick hall with tall windows, the biggest stepped gable, dormers and roof lights ----------
  { const FX=face('x',MX1), FZ=face('z',MZ1), zc=(MZ0+MZ1)/2; block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); const o={cols:KL,ring:C.ZIEGEL.slice(1,3),nx:2,ny:3,warm:.32,q:[232,228,216]}, D=[[zc-1.3,zc+1.3,0,3.4]];
    { const P=[[5.0,1.7],[13.3,1.7]], T=[[zc-2.35,1.7],[zc+2.35,1.7]], hs=[...C.archholes([...P,...T],1.35,3.7),...D]; C.archwins(FX,[...P,...T],1.35,3.7,o); C.wall(FX,MZ0,MZ1,.02,P0,'tuff',{h:.5,holes:D}); C.wall(FX,MZ0,MZ1,P0,ME-.05,'klinker',{holes:hs,bands:[1.3,5.9]}); C.portefen(FX,zc,1.9,2.7,{y0:.3,q:C.TANNE,fr:C.QUADER[2],warm:.6}); H.stairs(FX,zc-1.6,zc+1.6,0,2,.15,.5,C.TUFF[2]); FX.bb(L,zc-1.9,zc+1.9,3.45,3.65,0,1.5,C.STAHL); FX.bb(L,zc-1.8,zc+1.8,3.65,3.72,.1,1.4,shade(H.GLASS[1],.1)); [-1.8,1.8].forEach(e=>L.push([bg([MX1+1.4,3.6,zc+e],[MX1+.1,4.9,zc+e],.05,.05,4),C.STAHL])); }
    C.seamroof(RF.M); C.giebel(FX,MZ0,MZ1,ME,ME+MR+2.4,{n:4,win:1.4,bands:[ME+1.4]}); H.trim(FX,MZ0,MZ1,ME+.02,.34); C.gauben(RF.M,'z+',[0,2.9,5.8,8.2],{t:.15,w:1.75,h:1.15}); C.gauben(RF.M,'z+',[1.5,4.6],{t:.56,w:1.5,h:.8,kind:'fleder'}); C.gauben(RF.M,'z-',[2,5,8],{t:.15,w:1.75,h:1.15});
    { const P=[[.2,1.7],[3.0,1.7],[8.8,1.7]], hs=[...C.archholes(P,1.5,3.5),[4.9,7.1,0,3.0]]; C.archwins(FZ,P,1.5,3.5,o); C.wall(FZ,MX0,MX1,.02,P0,'tuff',{h:.5,holes:hs}); C.wall(FZ,MX0,MX1,P0,ME-.05,'klinker',{holes:hs,bands:[1.3]}); C.doors(FZ,6,1.8,2.7,{q:C.TANNE}); FZ.bb(L,4.7,7.3,3.05,3.25,0,1.3,C.STAHL); C.bogenfries(FZ,MX0,MX1-.1,ME-.25,{h:.85,w:.95,d:.32,q:KL[2],q2:CR[1]}); }
    C.wall(flip(face('z',MZ0)),MX0,MX1,.05,ME,'klinker',{}); C.wall(flip(face('x',MX0)),MZ0,MZ1,.05,ME,'klinker',{}); C.schornstein(1.3,11.4,ME+2,ME+MR+1.6,{w:1.1,d:1.6}); }

  // ---------- vehicle bay: two doors to the sun, one open with a truck inside, solar rows on the deck ----------
  { const FX=face('x',VX1), FZ=face('z',VZ1), G=C.MOOS; block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.2,VE,m.slab); block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.2,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const K=[]; for(let i=0;i<3;i++) bb(K,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.4,VE-1.2,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(K,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.6,G); shutter(FX,DOOR2[0],DOOR2[1],3.8,4.6,G); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.6,a,0,4.7,0,.6,1); hazard(FX,b,b+.6,0,4.7,0,.6,1); FX.bx(a-.8,b+.8,4.6,5.1,0,.8,m.steel); });
    const D=[[DOOR1[0]-.7,DOOR1[1]+.7,0,5.2],[DOOR2[0]-.7,DOOR2[1]+.7,0,5.2]], P=[[14.0,3.7],[11.4,3.7]], hz=[...C.holes(P,1.5,1.9),[8.4,10.4,0,2.9]]; C.wall(FX,VZ0,VZ1,.02,VE,'klinker',{holes:D,bands:[5.6]}); C.fenster(FZ,P,1.5,1.9,{rahmen:C.ZIEGEL[2],style:'seg',k:.8,warm:.3}); C.wall(FZ,VX0,VX1,.02,P0,'tuff',{h:.5,holes:hz}); C.wall(FZ,VX0,VX1,P0,VE,'klinker',{holes:hz,bands:[5.6]}); C.doors(FZ,9.4,1.5,2.6,{n:1,q:C.TANNE}); [flip(face('x',VX0)),flip(face('z',VZ0))].forEach((F,i)=>C.wall(F,i?VX0:VZ0,i?VX1:VZ1,.05,VE,'klinker',{}));
    lamp(FZ,12.7,5.1); lamp(FX,(DOOR1[1]+DOOR2[0])/2,5.5); const y=C.seamroof(RF.V).top; C.pvreihen(VX0+1.4,VX1-1.3,VZ0+1.4,VZ1-1.4,y,{step:2.0,d:1.5,w:1.1}); { const S=[]; for(let i=0;i<9;i++) bb(S,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([150,146,136],.3)); mesh(S); } truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[96,106,72],'tarp'); }

  // ---------- watch tower: square brick shaft with tall blind arches, timbered cab on corbels, pointed tiled cap ----------
  { const a=TB, F=[[face('x',TX+a),TZ],[face('z',TZ+a),TX],[flip(face('x',TX-a)),TZ],[flip(face('z',TZ-a)),TX]], c=2.95; block(TX-a,TX+a,TZ-a,TZ+a,0,TC,m.slab);
    F.forEach(([f,s],k)=>{ const D=k===0?[[s-.75,s+.75,0,2.7]]:[]; C.wall(f,s-a,s+a,.02,P0,'tuff',{h:.5,holes:D}); C.wall(f,s-a,s+a,P0,TC,'klinker',{holes:D,bands:[3.7,11.4,18.9]}); C.blenden(f,[4.6,12.2].flatMap(y=>[-1.05,1.05].map(e=>[s+e,y])),1.15,5.9,{win:1.5}); if(D.length) C.doors(f,s,1.2,2.4,{n:1,q:C.TANNE,fr:C.QUADER[2]}); C.bogenfries(f,s-a-.1,s+a+.1,TC-.9,{h:1.0,w:.95,d:.4,q:KL[2],q2:CR[1]}); C.vorkragung(f,s-c,s+c,TC-.1,c-a,{step:.8,h:.36}); });
    block(TX-c+.02,TX+c-.02,TZ-c+.02,TZ+c-.02,TC-.12,TC+TCH,m.black); [[face('x',TX+c),TZ],[face('z',TZ+c),TX],[flip(face('x',TX-c)),TZ],[flip(face('z',TZ-c)),TX]].forEach(([f,s])=>{ C.fachwerk(f,s-c,s+c,TC+.1,TC+1.6,{step:2,w:.19,pat:['strebe']}); glaze(f,s-c+.2,s+c-.2,TC+1.8,TC+TCH-.25,5,1,{warm:.35,fr:0}); [[s-c-.02,s-c+.24],[s-.1,s+.1],[s+c-.24,s+c+.02]].forEach(([p,r])=>f.bb(L,p,r,TC+1.6,TC+TCH,0,.3,shade(C.EICHE,.1))); f.bb(L,s-c-.05,s+c+.05,TC+1.58,TC+1.8,0,.36,shade(C.HOLZ[2],.1)); f.bb(L,s-c-.05,s+c+.05,TC+TCH-.25,TC+TCH,0,.34,shade(C.HOLZ[2],.1)); });
    C.seamroof({kind:'hip',mat:'biber',x0:TX-c,x1:TX+c,z0:TZ-c,z1:TZ+c,y:TC+TCH+.15,h:5.4,over:.5,s:.9,fine:.9}); C.knauf(TX,TC+TCH+5.5,TZ,.72);
    c8(L,TX+c+.55,TC+1.2,TZ+c+.2,.12,.8,DK); L.push([bg([TX+c,TC+1.4,TZ+c-.3],[TX+c+.7,TC+1.4,TZ+c+.2],.06,.06,4),DK],[at(cy(.4,.46,.75,12),TX+c+.6,TC+2.1,TZ+c+.2,0,0,PI/2),[60,66,70]]); add(cy(.34,.34,.1,12),m.lamp,TX+c+.98,TC+2.1,TZ+c+.2).rotation.z=PI/2; }

  // ---------- courtyard flag and obstacle course on the sunny side of the mess hall ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const WD=[[186,140,88],[168,124,76],[200,156,100]]; [3.6,6.9].forEach(z=>L.push([bg([12.3,0,z],[12.3,3.5,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,12.15,12.35,.2+i*.46,.62+i*.46,3.7,6.8,shade(pick(WD),.2));
    [3.2,7.2].forEach(z=>[14.0,16.7].forEach(x=>L.push([bg([x,0,z],[x,4.2,z],.13,.13,6),Gv]))); [14.0,16.7].forEach(x=>L.push([bg([x,4.2,3.2],[x,4.2,7.2],.12,.12,6),Gv])); [3.2,7.2].forEach(z=>L.push([bg([14.0,4.2,z],[16.7,4.2,z],.12,.12,6),Gv]));
    for(let i=0;i<=5;i++) L.push([bg([15.3,4.1,3.4+i*.72],[15.3,.2,3.4+i*.72],.05,.05,3),[170,146,98]]); for(let j=0;j<6;j++) L.push([bg([15.3,.4+j*.68,3.4],[15.3,.4+j*.68,7.0],.05,.05,3),[170,146,98]]); L.push([bg([15.3,4.2,3.2],[15.3,4.2,7.2],.08,.08,4),Gv]); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-1.2,1.6],[5.6,-5.6],[16.6,-8.8],[11.6,15.0],[-6.6,14.2]]);
} });
}
