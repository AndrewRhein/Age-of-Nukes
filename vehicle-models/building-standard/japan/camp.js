// Japanese barracks (jp-camp), 4 × 4 tiles: the same plan as `camp`. Kept: the long five-storey dormitory with its rows of room windows and the stair
// core with the chevrons, the four-storey second wing, the entrance in the corner, the mess hall, the two-door vehicle bay with a truck, the tall
// watch tower, the courtyard flag and the obstacle course.
// Japanese: the dormitory is white plaster between dark posts over a black-and-white net wall, under one long straight silver tile roof, with the
// board 兵舎 (barracks) down its front; the second wing has long balconies with frosted rails, water tanks and air conditioners; the mess hall is a
// drill hall with a great hipped gable roof and an undulating porch; the watch tower is a slim castle turret on fitted granite with golden fish.
{
const FL=3.3, P0=1.0;                                                         // storey height, ground floor level
const AX0=-17, AX1=-7, AZ0=-16.1, AZ1=13.4, AE=P0+5*FL+.3;                    // dorm A: 5 floors, long face to +X
const BX0=-7, BX1=7, BZ0=-16.2, BZ1=-7, BE=P0+4*FL+.3;                        // dorm B: 4 floors, balconies to +Z
const LX0=-7, LX1=-1.9, LZ0=-7, LZ1=-1.7, LE=5.6;                             // entrance
const MX0=-1.6, MX1=9.6, MZ0=4, MZ1=14.4, MH=6.0;                             // drill and mess hall
const VX0=8, VX1=16.3, VZ0=-7.4, VZ1=1.8, VE=7.2, VR=9.2;                     // vehicle bay; VR = back of the open bay
const TX=12.6, TZ=-12.4, TB=2.9, TS=7.4;                                      // watch tower: centre, half width of the turret, top of the stone
const CORE=4.5, C0=CORE-1.5, C1=CORE+1.5, CX=AX1+.9;                          // stair core on dorm A's lit face
const DOOR1=[-6.4,-3.2], DOOR2=[-2.0,1.2];                                    // vehicle doors on the bay's +X face
const wy=f=>P0+f*FL+1.8, GF=P0+FL, DK=[52,60,66], LT=[255,226,160], BR=[92,66,48];
const all=[0,1,2,3,4];

registerBuilding({ id:'jp-camp', name:'Japanese Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(2.6,-4.4,13.5,0,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,shade,pick,face,hazard,shutter,mesh,block,flag,truck,stairs,YEL,RED,c8,drum,tufts}=H, L=[],Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); };
  // dormitory front: net wall below, plaster and dark posts above, one sliding window a room
  const front=(F,a,b,top,S,{fl=all,skip=[],nx}={})=>{ const lo=fl.includes(0)?C.mado(F,S,[wy(0)],1.5,1.5,{warm:.1}):[], up=C.mado(F,S,fl.filter(f=>f).map(wy),1.75,1.7,{warm:.1}); C.namako(F,a,b,.02,GF,{p:1.65,w:.24,holes:[...lo,...skip]}); const n=nx||Math.max(2,Math.round((b-a)/7)); C.wall(F,a,b,GF,top,'timber',{nx:n,foot:0,rails:[.25,.49,.73],pw:.3,holes:[...up,...skip]}); };

  // ---------- dorm A: five floors under one long tiled roof ----------
  { const FX=face('x',AX1), FZ=face('z',AZ1), sg=[-1.75,.95,6.5,15.6], S=[-14.9,-12.4,-9.9,-7.4,-4.9,-2.5,7.6,9.8,12.0]; block(AX0,AX1,AZ0,AZ1,0,AE,m.black); front(FX,AZ0,AZ1,AE,S,{skip:[[C0,C1,0,AE],sg],nx:4}); front(FZ,AX0,AX1,AE,[-10.8,-8.5]); front(flip(face('x',AX0)),AZ0,AZ1,AE,C.spread(AZ0,AZ1,11)); front(flip(face('z',AZ0)),AX0,AX1,AE,C.spread(AX0,AX1,4));
    C.tileroof({x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AE,h:3.5,over:.85,verge:.7,kind:'gable',ax:'z',gable:'white',tw:.92,th:.82}); C.vsign(FX,-.4,15.2,'兵舎',{size:3.0,style:'white',d:.45}); C.wall(FX,sg[0],sg[1],sg[2],7.0,'plaster',{});
    // stair core: charred boards, tall window, chevrons under a small tiled hat
    { const F=face('x',CX), top=AE+1.9; block(AX1-3,CX,C0,C1,0,top,m.black); H.glaze(F,CORE-.65,CORE+.65,P0+2.6,AE-2.2,2,7,{warm:.25,fr:0}); C.wall(F,C0,C1,.02,top,'yaki',{holes:[[CORE-.75,CORE+.75,P0+2.5,AE-2.1],[C0,C1,AE-1.9,AE+1.3],[CORE-.95,CORE+.95,0,2.9]]}); [face('z',C1),flip(face('z',C0))].forEach(G=>C.wall(G,AX1-3,CX,.02,top,'yaki',{})); F.bb(L,C0+.05,C1-.05,AE-1.85,AE+1.25,.05,.26,[40,42,46]); for(let i=0;i<3;i++){ const yy=AE-1.5+i*.85; F.bar(L,[CORE-1.05,yy+.75],[CORE,yy],.32,.4,YEL); F.bar(L,[CORE,yy],[CORE+1.05,yy+.75],.32,.4,YEL); }
      C.tileroof({x0:AX1-3,x1:CX,z0:C0,z1:C1,y:top,h:1.5,over:.6,kind:'gable',verge:.45,ax:'x',tw:.62,th:.56,band:0,gable:'white'}); F.bb(L,CORE-.95,CORE+.95,0,2.85,0,.2,C.WHT); F.bb(L,CORE-.7,CORE+.7,.05,2.6,.1,.3,shade(C.SUGI[1],.1)); C.hisashi(F,CORE-1.35,CORE+1.35,3.0,1.1,{tw:.55,th:.5}); }
    { const x=-12,z=-14.6,y=AE+3.6; L.push([bg([x,y,z],[x,y+7.5,z],.12,.07,6),[196,204,208]]); [2.6,4.8,6.6].forEach(h=>L.push([bg([x-.9,y+h,z],[x+.9,y+h,z],.05,.05,4),[60,66,70]])); add(new THREE.SphereGeometry(.22,8,6),m.lamp,x,y+7.6,z); }
    C.exstair(FZ,-16.4,-12.6,P0,FL,4,{}); [1,2,3,4].forEach(f=>FZ.bb(L,-15.9,-14.9,P0+f*FL,P0+f*FL+2.3,.28,.36,[196,200,198])); }

  // ---------- dorm B: long balconies with frosted rails, water tanks and air conditioners ----------
  { const FZ=face('z',BZ1), FX=face('x',BX1), y0=P0+2*FL; block(BX0,BX1,BZ0,BZ1,0,BE,m.black); const hs=C.balconies(FZ,-6.1,6.9,[y0,y0+FL],{fl:FL,div:4.33,d:1.25,futon:.3}); hs.push(...C.balconies(FZ,-1.2,6.9,[P0+FL],{fl:FL,div:4.05,d:1.25})); hs.push(...C.mado(FZ,[.6,3.1,5.6],[wy(0)],1.6,1.6)); C.wall(FZ,BX0,BX1,.02,BE,'tile',{holes:hs});
    const hx=C.mado(FX,C.spread(BZ0,BZ1,3),[0,1,2,3].map(wy),1.7,1.6), hb=C.mado(flip(face('z',BZ0)),C.spread(BX0,BX1,5),[0,1,2,3].map(wy),1.7,1.6); C.wall(FX,BZ0,BZ1,.02,BE,'tilegrey',{holes:hx}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BE,'tile',{holes:hb});
    const y=C.tileroof({x0:BX0+.6,x1:BX1,z0:BZ0,z1:BZ1,y:BE,h:.7,run:.7,over:.75,kind:'skirt',tw:.78,th:.62}).top; C.watertank(3.6,y,-13.4,{w:3,d:2.4,h:2,leg:1.6}); C.watertank(-.4,y,-13.4,{w:3,d:2.4,h:2,leg:1.6}); C.acroof(1.6,y,-9.3,5,{ax:'x',k:1.35}); }

  // ---------- entrance in the corner: timber lattice under a hipped tile roof ----------
  { block(LX0,LX1,LZ0,LZ1,0,LE,m.black); const F=face('x',LX1),G=face('z',LZ1),h1=C.koshi(F,LZ0+.6,LZ1-.6,.5,3.9,{warm:.8,step:.5}),h2=C.koshi(G,LX0+.6,LX1-.6,.9,3.9,{warm:.8,step:.5}); C.wall(F,LZ0,LZ1,.02,LE,'timber',{nx:3,foot:.45,rails:[],holes:[h1]}); C.wall(G,LX0,LX1,.02,LE,'timber',{nx:3,foot:.45,rails:[],holes:[h2]}); C.tileroof({x0:LX0,x1:LX1,z0:LZ0,z1:LZ1,y:LE,h:2.1,over:.8,kind:'hip',tw:.72,th:.64,eave:'wood',band:0}); C.chochin(F,[LZ1-.3],3.1,{d:.7}); stairs(F,LZ0+1,LZ1-1,0,2,.2,.5,C.ISHI[2]); }

  // ---------- drill and mess hall: great hipped gable roof, undulating porch to the sun ----------
  { const FX=face('x',MX1),FZ=face('z',MZ1),c=(MZ0+MZ1)/2; block(MX0,MX1,MZ0,MZ1,0,MH,m.black); const hz=[C.shoji(FZ,-.4,3.4,.9,3.6,{n:3}),C.shoji(FZ,4.6,8.4,.9,3.6,{n:3})], hx=[C.koshi(FX,MZ0+.5,MZ0+2.1,1.2,3.6),C.koshi(FX,MZ1-2.1,MZ1-.5,1.2,3.6),C.koshi(FX,c-1.9,c+1.9,.4,3.4,{warm:.8,step:.5})]; C.wall(FZ,MX0,MX1,.02,MH,'timber',{nx:4,holes:hz,rails:[.72]}); C.wall(FX,MZ0,MZ1,.02,MH,'timber',{nx:4,holes:hx,rails:[.72]}); C.wall(flip(face('z',MZ0)),MX0,MX1,.02,MH,'timber',{}); C.wall(flip(face('x',MX0)),MZ0,MZ1,.02,MH,'timber',{});
    C.tileroof({x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:MH,h:5.2,over:1.15,kind:'irimoya',ax:'z',gable:'lattice',eave:'wood',tw:.92,th:.82});
    C.karahafu(FX,c-3.3,c+3.3,MH-1.35,1.95,{d:2.9,back:.6,k:.85}); [-2.7,2.7].forEach(o=>{ bb(L,MX1+2.3,MX1+2.7,.3,MH-1.3,c+o-.2,c+o+.2,shade(C.POST,.1)); bb(L,MX1+2.15,MX1+2.85,0,.4,c+o-.35,c+o+.35,C.ISHI[2]); }); C.noren(face('x',MX1+2.45),c,4.6,MH-1.75,{h:1.1,n:5,d:.1}); stairs(FX,c-2.2,c+2.2,0,2,.2,.9,C.ISHI[2]); lamp(FZ,3.99,4.7); }

  // ---------- vehicle bay: storehouse walls, two doors to the sun, one open with a truck inside ----------
  { const FX=face('x',VX1), FZ=face('z',VZ1), hd=[DOOR1,DOOR2].map(([a,b])=>[a-.6,b+.6,0,5.4]); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,VE-1.4,VE,m.slab); block(VR,VX1,VZ0,DOOR1[1]+.6,0,VE,m.slab); block(VR,VX1,DOOR1[1]+.6,DOOR2[0]-.6,0,VE,m.slab); block(VR,VX1,DOOR2[1]+.6,VZ1,0,VE,m.slab);
    block(VR,VR+.2,DOOR2[0],DOOR2[1],0,VE-1.4,m.inC); block(VR,VX1,DOOR2[0]-.6,DOOR2[1]+.6,0,.12,m.inC); { const S=[]; for(let i=0;i<3;i++) bb(S,VR+.6+i*1.4,VR+1.0+i*1.4,VE-1.6,VE-1.4,DOOR2[0]+.3,DOOR2[1]-.3,[255,236,190]); mesh(S,m.sign); }
    shutter(FX,DOOR1[0],DOOR1[1],.1,4.9,[176,180,176]); shutter(FX,DOOR2[0],DOOR2[1],4.0,4.9,[176,180,176]); [DOOR1,DOOR2].forEach(([a,b])=>{ hazard(FX,a-.5,a,0,4.9,0,.55,1); hazard(FX,b,b+.5,0,4.9,0,.55,1); FX.bb(L,a-.7,b+.7,4.9,5.4,0,.75,shade(C.POST,.1)); });
    C.wall(FX,VZ0,VZ1,.02,VE,'plaster',{holes:hd}); const k=C.kurawin(FZ,14.2,5.2,{w:1.1,h:1.15}),d=C.kuradoor(FZ,10.2,0,{w:1.5,h:2.6}); C.namako(FZ,VX0,VX1,.02,3.5,{holes:[d],p:1.65,w:.24}); C.wall(FZ,VX0,VX1,3.5,VE,'plaster',{holes:[k]}); FZ.bb(L,VX0,VX1,3.45,3.7,0,.34,C.WHT); C.wall(flip(face('x',VX0)),VZ0,VZ1,.02,VE,'plaster',{}); C.wall(flip(face('z',VZ0)),VX0,VX1,.02,VE,'plaster',{});
    const y=C.tileroof({x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:.8,run:.8,over:.8,kind:'skirt',tw:.78,th:.62}).top; C.acroof(11.2,y,-4,2,{k:1.35}); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<4;j++) bb(S,13+i*1.2,14+i*1.2,y,y+.35,-5+j*1.4,-3.9+j*1.4,shade([86,122,134],.3)); mesh(S,m.pane); }
    for(let i=0;i<9;i++) bb(L,VX1,VX1+.9,0,.12,DOOR2[0]-.4+i*.45,DOOR2[0]-.4+i*.45+.38,shade([150,146,136],.3)); truck(12.3,(DOOR2[0]+DOOR2[1])/2,0,[104,114,76],'tarp'); lamp(FZ,12.2,4.2); }

  // ---------- watch tower: slim castle turret on a tall stone foot, glazed lookout under the top roof ----------
  { const o={x0:TX-TB,x1:TX+TB,z0:TZ-TB,z1:TZ+TB}; C.ishigaki(o,0,TS,{b:.13,sori:1.3}); const t=C.tenshu({...o,x0:o.x0+.1,x1:o.x1-.1,z0:o.z0+.1,z1:o.z1-.1,y:TS,n:2,h:[11.6,4.3],inn:.6,over:.85,rh:1.15,boards:.3,win:0,tw:.78,th:.68,gkinds:[['chidori','chidori']],toph:3,ax:'z',gold:1}).tiers[1]; [face('x',o.x1-.1),face('z',o.z1-.1),flip(face('x',o.x0+.1)),flip(face('z',o.z0+.1))].forEach((F,i)=>{ const c=i%2?TX:TZ; [TS+5.4,TS+8.9].forEach(y=>C.slits(F,[c-1.35,c+1.35],y,{w:1.1,h:1.4})); F.bb(L,c-TB+.1,c+TB-.1,TS+7,TS+7.3,0,.4,shade(C.POST,.1)); }); [face('x',t.x1),face('z',t.z1),flip(face('x',t.x0)),flip(face('z',t.z0))].forEach((F,i)=>{ const a=i%2?t.x0:t.z0,b=i%2?t.x1:t.z1; H.glaze(F,a+.25,b-.25,t.y+1.4,t.top-.75,4,1,{warm:.3,fr:0,d:.3}); F.bb(L,a-.1,b+.1,t.y+1.1,t.y+1.35,0,.45,C.WHT); });
    c8(L,TX+TB-.35,TS+11.7,TZ+TB+.1,.12,1.2,DK); L.push([at(cy(.34,.44,.7,12),TX+TB-.35,TS+13.1,TZ+TB+.1,PI/2,0,0),[60,66,70]]); add(cy(.3,.3,.12,12),m.lamp,TX+TB-.35,TS+13.1,TZ+TB+.5).rotation.x=PI/2; const G=face('z',o.z1+.25); C.irondoors(G,TX,1.5,2.5); }

  // ---------- courtyard flag, obstacle course, a clipped pine ----------
  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const Gv=[176,182,186],WD=[[186,140,88],[168,124,76],[200,156,100]]; [3.6,6.6].forEach(z=>L.push([bg([16.0,0,z],[16.0,3.6,z],.14,.14,6),Gv])); for(let i=0;i<7;i++) bb(L,15.85,16.05,.2+i*.48,.64+i*.48,3.7,6.5,shade(pick(WD),.2)); bb(L,16.05,16.9,2.3,2.45,3.6,6.6,Gv); [3.6,6.6].forEach(z=>L.push([bg([16.85,0,z],[16.85,2.4,z],.08,.08,4),Gv]));
    [9,14].forEach(z=>[14,16.6].forEach(x=>L.push([bg([x,0,z],[x,4.4,z],.13,.13,6),Gv]))); [14,16.6].forEach(x=>L.push([bg([x,4.4,9],[x,4.4,14],.12,.12,6),Gv])); [9,14].forEach(z=>L.push([bg([14,4.4,z],[16.6,4.4,z],.12,.12,6),Gv])); for(let i=0;i<=6;i++) L.push([bg([15.3,4.3,9.2+i*.77],[15.3,.2,9.2+i*.77],.04,.04,3),[150,130,90]]); for(let j=0;j<6;j++) L.push([bg([15.3,.5+j*.7,9.2],[15.3,.5+j*.7,13.8],.04,.04,3),[150,130,90]]); }
  C.niwaki(-3.6,1.6,4.6,{k:1.05}); mesh(L); mesh(Q,m.sign);
  { const P=[]; drum(P,13.4,VZ1+.9,[104,114,76]); drum(P,14.8,VZ1+.9,[104,114,76]); drum(P,14.1,VZ1+1.9,RED); mesh(P); }
  tufts([[-1.2,2.6],[5.6,-5.6],[16.8,-8.4],[11.8,15.2],[-6.6,14.4]]);
}});
}
