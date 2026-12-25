// Iranian barn (ir-farm), 3 × 3 tiles: the same plan as `farm`. Kept: the row of three tall round grain stores with their catwalk, the tall elevator leg
// with spouts to every store and its blinking lights, the barn with a raised centre nave over two aisles, the X-braced doors, bales and fuel tank.
// Iranian: everything in ochre earth. The stores are round pigeon towers with pale and tiled rings, the leg is a slender wind tower with timber poles, the
// nave has a pointed earth vault with a tiled gable, the aisles a row of small earth domes with skylights, the machine door a tiled portal with the board
// مزرعه (farm), and a stepped earth ice-house cone stands where the US barn has its dryer; crates of pomegranates and melons in front.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const PI=Math.PI;
const BX0=-19, BX1=4, BZ0=-3, BZ1=14.6;               // barn
const NZ0=2.5, NZ1=9.5, NC=(NZ0+NZ1)/2;               // raised centre nave between the two aisles
const EA=7.6, EN=11.4, RN=4;                          // roof of the aisles, springing of the nave vault, its rise
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.5, BH=19.6;   // pigeon towers in a row along the sunny side: middle, radius, height
const LX=6.6, LZ=8.3, LH=35.6, LW=3.5;                // wind tower with the elevator in it: middle, height, width
const YX=1.8, YZ=-14.4, YR=4.3, YH=17.8, YN=10;        // ice house: middle, radius, height, steps
const CWY=16.4;                                       // catwalk along the towers
const SDR=[-13.6,-6.4], DHT=6;                        // sliding doors
const PX=-.1, PW=7.6, PT=12.6, PD=.9, PA=[4.7,7.2];   // tiled portal of the machine door: middle, width, height, depth, its arch
const WZ=[[-17,2.6],[-4.9,2.6]], WX=[[-.3,2.6],[12.2,2.6]], NDR=[NC,5,6.6];   // pointed windows on +Z and +X (middle, sill), nave door
const DMS=[-16.4,-11.9,-7.4], DMB=[-16,-11,-6,-1], DR=2.1;   // small domes on the front and the back aisle
const DK=[52,60,66], LT=[255,226,160];
const RF={ front:{kind:'flat',x0:BX0,x1:BX1,z0:NZ1,z1:BZ1,y:EA,over:.3,p:.7,bh:.34,ax:'x',merlons:{w:1.3,h:.9}}, back:{kind:'flat',x0:BX0,x1:BX1,z0:BZ0,z1:NZ0,y:EA,over:.3,p:.7,bh:.34,ax:'x'}, nave:{kind:'vault',x0:BX0,x1:BX1,z0:NZ0,z1:NZ1,y:EN,h:RN,ax:'x',n:1,ov:.35} };

const kit=H=>{
  const C=IR(H), {flip}=C, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,add,shutter,hazard,lattice,YEL,block}=H, FZ=face('z',BZ1), FX=face('x',BX1), NF=face('z',NZ1);
  const PALE=[[236,218,178],[226,206,164],[244,228,192]], STR=[[228,202,158],[218,192,148],[236,211,168],[210,183,139]];   // vault; straw plaster of the barn, paler than the towers
  RF.front.cols=RF.back.cols=STR; RF.front.merlons.cols=STR;
  // earth walls up to h, openings framed in pale plaster and tile. raw = mud bricks still bare
  const CL=C.spread(BX0+.6,BX1-.6,8).map(s=>[s,EA+1.3]), walls=(h=99,{glass=1,raw=0,back=1}={})=>{ const o=raw?{glass:0,tile:0,cols:C.RAW,ring:C.RAW}:{glass,warm:.25}, kd=raw?'buff':'mud', q={cols:raw?C.RAW:STR}, a=Math.min(h,EA), n=Math.min(h,EN), up=h>6, sd=[[SDR[0]-.1,SDR[1]+.1,0,DHT+.35],[PX-PW/2+.1,PX+PW/2-.1,0,EA+1]], hz=[...sd,...(up?C.archholes(WZ,1.7,3):[])], nd=C.archholes([[NC,.05]],NDR[1],NDR[2]), hx=[...nd,...(up?C.archholes(WX,1.7,3):[])];
    if(up){ C.archwins(FZ,WZ,1.7,3,o); C.archwins(FX,WX,1.7,3,o); C.archwins(FX,[[NC,.05]],NDR[1],NDR[2],{...o,fill:'dark',sill:0}); } C.wall(FZ,BX0,BX1,.02,a,kd,{...q,holes:hz}); C.wall(FX,BZ0,NZ0,.02,a,kd,{...q,holes:hx}); C.wall(FX,NZ1,BZ1,.02,a,kd,{...q,holes:hx}); C.wall(FX,NZ0,NZ1,.02,n,kd,{...q,holes:hx});
    if(h>EA+.5){ if(h>EN-.1) C.archwins(NF,CL,1.2,1.9,{...o,rw:.2}); C.wall(NF,BX0,BX1,EA,n,kd,{...q,holes:h>EN-.1?C.archholes(CL,1.2,1.9):[]}); } if(back){ C.wall(flip(face('x',BX0)),BZ0,BZ1,.02,a,kd,{...q,k:1.2}); if(h>EA) C.wall(flip(face('x',BX0)),NZ0,NZ1,EA,n,kd,{...q,k:1.2}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,a,kd,{...q,k:1.2}); if(h>EA) C.wall(flip(face('z',NZ0)),BX0,BX1,EA,n,kd,{...q,k:1.2}); } };
  const core=()=>{ block(BX0+.1,BX1-.1,BZ0+.1,BZ1-.1,0,EA-.05,m.black); block(BX0+.1,BX1-.1,NZ0+.1,NZ1-.1,EA-.1,EN,m.black); };
  const portal=(o={})=>C.iwan(FZ,PX,PW,PT,{d:PD,bk:.9,yb:EA+.8,b:.72,aw:PA[0],ah:PA[1],open:1,kind:'mud',n:2,...o});
  // sliding doors: turquoise boards, pale bracing
  const xdoor=(F,a,b,h)=>{ F.bx(a,b,.05,h,0,.1,m.black); const L=[],W=C.CREAM[0],c=(a+b)/2,n=Math.round((b-a)/.7),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(L,a+i*w+.04,a+(i+1)*w-.04,.1,h-.05,.08,.22,shade(C.K(C.TURQ[1],.9),.16)); [[a,c],[c,b]].forEach(([p,q])=>{ F.bb(L,p,q,.1,.4,.2,.36,W); F.bb(L,p,q,h-.42,h-.05,.2,.36,W); F.bb(L,p,p+.32,.1,h,.2,.36,W); F.bb(L,q-.32,q,.1,h,.2,.36,W); F.bar(L,[p+.2,.4],[q-.2,h-.4],.24,.34,W); F.bar(L,[p+.2,h-.4],[q-.2,.4],.24,.34,W); }); F.bb(L,a-.4,b+.4,h+.05,h+.4,0,.6,C.WALNUT[0]); mesh(L); };
  const pigeon=(z,o={})=>{ C.pigeontower(BIX,z,BH,BR,o); };
  const wind=(o={})=>C.badgir(LX,LZ,LH,{w:LW,kind:'mud',slots:3,head:.34,k:1.15,...o});
  // stepped cone of the ice house. h = height reached
  const icehouse=(h=YH,{cols=C.MUD,cut=null}={})=>{ const L=[],e=YH/YN,rj=j=>.7+(YR-.7)*(1-Math.pow(j/YN,1.35)); for(let j=0;j<YN;j++){ const a=j*e,b=Math.min(h,a+e),r=rj(j); if(b-a<.2) break; C.shell(C.cylmap(YX,YZ,r),0,2*PI*r,a+.02,b,{closed:1,len:Math.min(1.7,r*.6),h:e/2,cols,v:.07,gap:.02,back:0,k0:-.3,k1:.1,on:cut?(u,v)=>v<cut(u/r):null}); if(cut) C.shell(C.cylmap(YX,YZ,r-.5),0,2*PI*(r-.5),a+.02,b,{closed:1,len:Math.min(1.7,r*.6),h:e/2,cols:[[74,62,50],[62,52,42]],v:.07,gap:0,back:0,k0:.3,k1:-.1,on:(u,v)=>v<cut(u/(r-.5))}); if(!cut){ L.push([at(cy(r+.18,r+.18,.2,26),YX,b,YZ),shade(b<YH-.1&&b>=h-.1?cols[0]:cols[2].map(a=>Math.min(255,a*1.1)),.05)]); add(cy(r-.05,r-.05,b-a,22),m.black,YX,(a+b)/2,YZ); } } if(!cut&&h>=YH){ L.push([at(cy(.5,.72,.8,12),YX,YH+.45,YZ),shade(cols[1],.05)],[at(cy(.4,.4,.1,10),YX,YH+.87,YZ),[20,16,12]]); C.tiles(C.cylmap(YX,YZ,rj(3)+.14),[0,2*PI*(rj(3)+.14),3*e+.3,3*e+1.4],{pat:'chain',size:1.1,ny:1}); } if(L.length) mesh(L); };
  // draw something in sooty earth
  const sooty=fn=>{ const sv=[...C.MUD]; C.MUD.splice(0,sv.length,...sv.map((q,i)=>C.K(q,i%2?.5:.68))); fn(); C.MUD.splice(0,sv.length,...sv); };
  const slabs=(mt=m.slab)=>block(BX0,BX1,BZ0,BZ1,0,.4,mt), foots=()=>{ BIZ.forEach(z=>add(cy(BR+.35,BR+.5,.5,28),m.slab,BIX,.25,z)); add(cy(YR+.3,YR+.4,.4,26),m.slab,YX,.2,YZ); };
  const inn=(z0,z1,g=.25)=>({x0:BX0+g,x1:BX1-g,z0:z0+g,z1:z1-g});
  return {C,flip,FZ,FX,NF,PALE,walls,core,portal,xdoor,pigeon,wind,icehouse,sooty,slabs,foots,inn};
};

registerBuilding({ id:'ir-farm', name:'Iranian Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on top of the wind tower blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const K=kit(H), {C,FZ,FX,NF}=K, {THREE,add,m,V,cy,at,bg,bb,shade,pick,hazard,shutter,mesh,GEO,lattice,pipe,YEL,tufts,R}=H, L=[], Q=[], WL=C.WALNUT;

  // ---------- barn: vaulted centre nave with a row of pointed windows, aisles with small domes ----------
  { K.core(); K.slabs(); K.walls(); C.barrel(BX0,BX1,NZ0,NZ1,EN,{ax:'x',h:RN,kind:'mud',pattern:'ribs',ends:'tile',cols:K.PALE,team:0,k:1.1}); C.teamline(NF,BX0+.2,BX1-.2,EN-.35,{d:.34,h:.42}); C.teamline(FX,NZ0+.2,NZ1-.2,EN-.35,{d:.34,h:.42});
    const y=C.seamroof(RF.front).top, y2=C.seamroof(RF.back).top; DMS.forEach(x=>C.skydome(x,(NZ1+BZ1)/2+.1,y,DR,{h:2.5})); DMB.forEach(x=>C.skydome(x,(BZ0+NZ0)/2,y2,DR,{h:2.4})); C.frieze(FX,NZ0,NZ1,8.6,{h:.95,d:.25,size:.95});
    K.xdoor(FZ,SDR[0],SDR[1],DHT); K.portal({team:1,merlons:1}); { const F=H.face('z',BZ1+PD+.05); C.hsign(F,PX,9.95,'مزرعه',{size:5.6/(C.textw('مزرعه',1)+.8),pad:.4}); shutter(FZ,PX-PA[0]/2,PX+PA[0]/2,.1,4.4,[116,72,42]); [-1,1].forEach(e=>{ const s=PX+e*(PA[0]/2+.3); hazard(H.face('z',BZ1+PD),s-.27,s+.27,0,4.2,-.05,.36,1); }); [-2.9,2.9].forEach(o=>{ F.bb(L,PX+o-.35,PX+o+.35,5.6,5.9,0,.9,DK); F.bb(Q,PX+o-.28,PX+o+.28,5.48,5.6,.12,.82,LT); }); }
    shutter(FX,NC-NDR[1]/2+.05,NC+NDR[1]/2-.05,.1,4.4,[116,72,42]); FZ.bb(L,-10.4,-9.6,6.75,7.05,0,.95,DK); FZ.bb(Q,-10.32,-9.68,6.63,6.75,.12,.88,LT); }

  // ---------- pigeon towers used as grain stores ----------
  K.foots(); BIZ.forEach(z=>K.pigeon(z));

  // ---------- wind tower with the elevator: spouts to every store, timber catwalk, warning lights ----------
  { K.wind({band:1}); const F=H.face('z',LZ+LW/2),X=H.face('x',LX+LW/2); C.archwins(F,[[LX,8],[LX,14]],1.1,2.2,{nx:2,ny:2,warm:.5}); C.archwins(X,[[LZ,6]],1.1,2.2,{nx:2,ny:2}); C.archwins(X,[[LZ,.05]],1.7,3.4,{fill:'dark',sill:0}); C.doors(X,LZ,1.3,2.4); for(let y=1;y<LH-.6;y+=.5) X.bb(L,LZ-1.55,LZ-.95,y,y+.07,.2,.32,DK); [-1.6,-.95].forEach(o=>X.bb(L,LZ+o,LZ+o+.07,.5,LH+.6,.2,.34,DK));
    // distributor under the slots and a timber spout to the turret of every store
    const sy=LH*.66-3.6; bb(L,LX+LW/2,LX+LW/2+1.1,sy-.7,sy+.7,LZ-1.4,LZ+.2,WL[1]); bb(L,LX+LW/2-.1,LX+LW/2+1.3,sy+.7,sy+.9,LZ-1.6,LZ+.4,C.CREAM[0]); BIZ.forEach(z=>pipe(L,[[LX+LW/2+.6,sy-.4,LZ-.7],[BIX,BH-1.2,z]],.21,[222,204,164]));
    // catwalk along the shoulders of the stores
    const d=V(BIX-LX-LW/2,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW/2,CWY,LZ-1],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.5,WL[2],.12); for(let k=0;k<2;k++) { const a=BIZ[2-k]-2,b=BIZ[1-k]+2; lattice(L,[BIX,CWY-1.6,a],[BIX,CWY-1.6,b],[0,1,0],[1,0,0],.5,WL[2],.12); for(let z=b;z<a-.1;z+=.62) bb(L,BIX-.6,BIX+.6,CWY-1.1,CWY-.98,z,z+.54,shade(pick(WL),.2)); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY-.1,b],[BIX+o,CWY-.1,a],.05,.05,4),WL[0]]); for(let z=b;z<=a+.1;z+=1.5) L.push([bg([BIX+o,CWY-1,z],[BIX+o,CWY-.1,z],.05,.05,4),WL[0]]); }); }
    // dump pit with grate, unload conveyor along the yard
    bb(L,LX-1.6,LX+2.4,0,.25,LZ+2.2,LZ+5.6,C.BASE[1]); for(let i=0;i<8;i++) bb(L,LX-1.3+i*.46,LX-1.12+i*.46,.25,.32,LZ+2.5,LZ+5.3,[60,50,40]); hazard(H.face('z',LZ+5.6),LX-1.6,LX+2.4,.05,.3,0,.12,0); pipe(L,[[BIX-BR,1.0,BIZ[0]],[8.2,1.0,BIZ[0]],[8.2,1.0,LZ-LW/2]],.3,[200,160,44]); [BIZ[0]+.6,BIZ[1],-8.9,.5].forEach(z=>bb(L,7.8,8.6,0,.75,z-.3,z+.3,C.BASE[3]));
    [[LX-1.5,LZ-1.5],[LX+1.5,LZ+1.5]].forEach(([x,z])=>{ add(new THREE.SphereGeometry(.26,8,6),m.lamp,x,LH+.26,z).name='beaconOn'; const e=add(new THREE.SphereGeometry(.26,8,6),m.dark,x,LH+.26,z); e.name='beaconOff'; e.visible=false; }); }

  // ---------- ice house ----------
  { K.icehouse(); const F=H.face('x',YX+YR+.05); C.archwins(F,[[YZ,.05]],1.7,2.9,{fill:'dark',sill:0}); }

  // ---------- props: straw bales, crates of pomegranates, melons, fuel tank ----------
  { const HB=[[206,176,104],[194,162,92],[214,186,116]]; const bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); };
    [[-18,16.4],[-18,18.2],[-16.6,16.4],[-16.6,18.2]].forEach(([x,z])=>bale(x,0,z)); [-18,-16.6].forEach(x=>bale(x,1.55,17.3));
    for(let i=0;i<3;i++) for(let j=0;j<2;j++) for(let k=0;k<(i?2:3);k++){ const x=-6.2+i*1.45-(j?0:.1),z=16.6+j*1.5,y=k*.72; bb(L,x-.62,x+.62,y+.08,y+.68,z-.62,z+.62,shade([176,134,84],.16)); [.2,.42].forEach(h=>bb(L,x-.65,x+.65,y+h,y+h+.08,z-.65,z+.65,shade([140,100,60],.12))); if(k===(i?1:2)) for(let a=0;a<9;a++) L.push([at(GEO(.36,.36,.36),x-.38+(a%3)*.38,y+.76,z-.38+((a/3)|0)*.38,R(),R(),0),shade([200,44,36],.25)]); }
    [[0,0,0],[1,0,0],[2,0,0],[.5,0,.85],[1.5,0,.85],[.5,.62,.4],[1.4,.62,.42]].forEach(([a,b,c])=>L.push([at(new THREE.SphereGeometry(.46,10,7).scale(1.25,.95,1),9.4+a*1.05,.45+b,17+c),shade(pick([[222,186,72],[92,140,70],[212,170,60]]),.14)]));
    bb(L,-20,-17.6-1.5,0,.5,3.4,8.2,C.BASE[2]); L.push([at(cy(.8,.8,3.6,16),-19.95,1.45,5.8,PI/2),shade(C.TURQ[1],.05)]); [-1.2,1.2].forEach(o=>bb(L,-20.4,-19.4,.5,.9,5.8+o-.2,5.8+o+.2,DK)); }
  mesh(L); mesh(Q,m.sign); tufts([[-19.6,12.4],[5.4,15.6],[18.6,-8.8],[-4,-17.6],[14.8,16.6]]);
},

// 1: barn slab, timber posts, first courses of mud brick, the ring of the front store and of the ice house, feet of the wind tower, bricks and tiles on site
build1(H){
  const K=kit(H), {C}=K, {m,block,siteboard,mesh,bb,shade,pick}=H, L=[], raw=(F,a,b,h)=>C.wall(F,a,b,.02,h,'buff',{cols:C.RAW}); K.slabs(); K.foots(); C.cframe(K.inn(BZ0,BZ1),[EA],{y0:.4,nx:6,nz:4,upto:.4});
  raw(K.FZ,BX0,SDR[0],2.6); raw(K.FZ,SDR[1],PX-PW/2,1.8); raw(K.FX,BZ0,NZ0,1.6); block(BX0+.1,SDR[0],BZ1-.5,BZ1-.02,.3,2.5,m.slab); block(SDR[1],PX-PW/2,BZ1-.5,BZ1-.02,.3,1.7,m.slab); block(BX1-.5,BX1-.02,BZ0+.1,NZ0,.3,1.5,m.slab); [[PX-PW/2,PX-PA[0]/2],[PX+PA[0]/2,PX+PW/2]].forEach(([a,b])=>{ block(a+.05,b-.05,BZ1-.5,BZ1+PD-.05,.1,3.1,m.slab); raw(H.face('z',BZ1+PD),a,b,3.2); C.wall(H.face('x',b),BZ1-.5,BZ1+PD,.02,3.2,'buff',{cols:C.RAW}); });
  C.roundtower(BIX,BIZ[2],BR,3,{part:'frame',full:BH*.74,taper:.8}); C.shell(C.cylmap(BIX,BIZ[1],BR),0,2*PI*BR,.3,1.5,{closed:1,cols:C.RAW,len:1.3,h:.6,k0:-.5,back:0}); K.icehouse(4.4); C.box({x0:LX-LW/2,x1:LX+LW/2,z0:LZ-LW/2,z1:LZ+LW/2},.02,4.6,'mud',{});
  for(let k=0;k<3;k++) for(let i=0;i<5;i++) for(let j=0;j<2;j++) bb(L,-15+i*1.5,-13.6+i*1.5,.4+k*.6,.96+k*.6,3+j*1.3,4.2+j*1.3,shade(pick(C.MUD),.14)); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-5+i*.9,-4.2+i*.9,.4+k*.4,.76+k*.4,4,6,shade(pick(i%2?C.TURQ:C.TEAL),.14)); for(let k=0;k<6;k++) bb(L,12,18,k*.26+.02,k*.26+.24,13+k%2*.3,14+k%2*.3,shade(pick(C.WOOD),.2)); mesh(L); siteboard(9.4,16.6,0);
},

// 2: timber frame with the ribs of the vault, mud-brick walls climbing, portal in raw brick, one store finished, two rising, wind tower and ice house half up
build2(H){
  const K=kit(H), {C}=K, {m,block,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[], f={y0:.4,nx:6,nz:1,slabs:0,props:0}; K.slabs(); K.foots(); C.cframe(K.inn(BZ0,NZ0),[EA],f); C.cframe(K.inn(NZ1,BZ1),[EA],f); C.cframe(K.inn(NZ0,NZ1,.1),[EN],f);
  K.walls(5.2,{raw:1,back:0}); block(BX0+.1,SDR[0]-.1,BZ1-.5,BZ1-.02,.3,5.1,m.black); block(SDR[1]+.1,PX-PW/2,BZ1-.5,BZ1-.02,.3,5.1,m.black); block(BX1-.5,BX1-.02,BZ0+.1,NC-2.6,.3,5.1,m.black); block(BX1-.5,BX1-.02,NC+2.6,BZ1-.1,.3,5.1,m.black); C.roofframe({...RF.nave,part:.3}); C.roofframe({...RF.front,part:.3,prop:3}); K.portal({part:'frame'}); scaffold(K.FZ,-6,-4,EA-1);
  K.pigeon(BIZ[0],{band:0}); C.roundtower(BIX,BIZ[1],BR,BH*.5,{part:'frame',full:BH*.74,taper:.8}); C.roundtower(BIX,BIZ[2],BR,4.4,{part:'frame',full:BH*.74,taper:.8}); C.box({x0:LX-LW/2,x1:LX+LW/2,z0:LZ-LW/2,z1:LZ+LW/2},.02,18,'mud',{}); bb(L,LX-2.2,LX+2.2,17.6,17.8,LZ-2.2,LZ+2.2,[196,150,92]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>bb(L,LX+a*2-.08,LX+a*2+.08,17.8,19.6,LZ+b*2-.08,LZ+b*2+.08,shade(pick(C.WOOD),.2))); K.icehouse(YH*.5);
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,12.6+i*1.4,13.9+i*1.4,k*.5+.02,k*.5+.48,13,14.4,shade(pick(C.MUD),.14)); mesh(L); siteboard(9.4,16.6,0);
},

// 3: walls plastered with dark openings, vault closed in raw brick for two thirds, domes in ribs, portal tiled half way, stores up with the last one short of its turret, wind tower without its cap
build3(H){
  const K=kit(H), {C}=K, {m,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[]; K.slabs(); K.foots(); K.core(); K.walls(99,{glass:0}); C.roofframe({...RF.nave,part:.66}); const y=C.seamroof({...RF.front,merlons:0}).top; C.seamroof({...RF.back,band:0}); DMS.forEach((x,i)=>C.dome(x,(NZ1+BZ1)/2+.1,y,DR,{h:2.5,drum:.35,cols:'mud',part:'frame',share:[.75,.45,.1][i],wins:0,tile:0})); K.portal({tiled:.55}); scaffold(K.FX,NZ0-.2,NZ1+.2,EN-1);
  K.pigeon(BIZ[0]); K.pigeon(BIZ[1]); C.roundtower(BIX,BIZ[2],BR,BH*.74,{part:'frame',full:BH*.74,taper:.8}); K.wind({part:'frame'}); K.icehouse(YH*.88); for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,12.6+i*.9,13.4+i*.9,k*.4+.02,k*.4+.38,13,15,shade(pick(i%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(9.4,16.6,0);
},

// hit hard: the wind tower has broken and its head lies across the yard, the front store is torn open, the vault and domes have caved in, the ice house is split
destroyed1(H){
  const K=kit(H), {C,flip}=K, {m,face,block,rubble,scorch,mesh,bb,bg}=H, L=[], BM=C.soot(C.MUD), HP={cols:[...C.soot(C.MUD),...C.HEAP.slice(-4)]}, q={kind:'mud',cols:BM,t:.6}, w={glass:0,burnt:1};
  scorch(BX0,19,-19,19); K.slabs(m.deck);
  { const D=[[NC,.05]],W1=[WZ[0]],hz=[[SDR[0],SDR[1],0,DHT+.3],[PX-PW/2,PX+PW/2,0,20],...C.archholes(W1,1.7,3)]; C.archwins(K.FZ,W1,1.7,3,w); C.brokenwall(K.FZ,BX0,BX1,s=>s<-5?7.5-Math.abs(s+14)*.12:5,{...q,holes:hz}); C.archwins(K.FX,D,NDR[1],NDR[2],{...w,sill:0}); C.brokenwall(K.FX,BZ0,BZ1,s=>s>NZ0&&s<NZ1?11-Math.abs(s-NC)*.4:5.8,{...q,holes:C.archholes(D,NDR[1],NDR[2])}); C.brokenwall(flip(face('x',BX0)),BZ0,BZ1,s=>s>NZ0&&s<NZ1?13:7.4,q); C.brokenwall(flip(face('z',BZ0)),BX0,BX1,s=>7.2-Math.max(0,s)*.4,q); C.brokenwall(K.NF,BX0,-4,s=>EN-.2-Math.abs(s+15)*.12,{...q,y0:EA-1}); }
  C.cframe(K.inn(NZ0,NZ1),[EN-1],{y0:.4,nx:6,nz:1,slabs:0,props:0,upto:.92}); C.brokenroof({...RF.nave,cols:K.PALE,y:EN-.5}); C.dome(DMS[0],(NZ1+BZ1)/2+.1,EA-.5,DR,{h:2.6,drum:.4,cols:'mud',part:'broken'}); C.dome(DMS[2]+.3,(NZ1+BZ1)/2,EA-1.4,DR,{h:2.6,drum:.4,cols:'mud',part:'broken'}); C.brokenroof({...RF.front,y:EA-1.2,keep:.4,drop:5}); K.portal({part:'broken',open:0}); C.teamline(K.FZ,BX0+.3,BX0+3.2,6.7,{d:.2}); rubble(BX0+.5,BX1-.5,BZ0+.5,BZ1-.5,3.6,260,{ember:.1,...HP});
  // stores: back one standing but burnt, middle one open at the top, front one torn down low
  K.foots(); [[BIZ[0],15.4],[BIZ[1],11.6],[BIZ[2],6]].forEach(([z,h],i)=>{ C.roundtower(BIX,z,BR,h,{part:'broken',full:BH*.74,taper:.8}); const r=BR*.985; if(i<2) C.tiles(C.cylmap(BIX,z,BR*(1-.2*6/(BH*.74))+.2),[0,2*PI*BR,5.6,6.5],{pat:'chain',size:.9,ny:1,dim:.7}); }); rubble(BIX-BR+.4,BIX+BR-.4,BIZ[2]-BR+.4,BIZ[2]+BR-.4,2.4,60,{ember:.12,...HP});
  // wind tower: stump standing, the head lies in the yard
  { const o={x0:LX-LW/2,x1:LX+LW/2,z0:LZ-LW/2,z1:LZ+LW/2}; C.solid(o,.1,9,m.dark,-.4); [face('x',o.x1),face('z',o.z1),flip(face('x',o.x0)),flip(face('z',o.z0))].forEach((F,i)=>C.brokenwall(F,i%2?o.x0:o.z0,i%2?o.x1:o.z1,s=>[11,12.6,14,13][i]+Math.sin(s*2+i),q)); K.sooty(()=>C.lay(()=>C.badgir(0,0,13,{w:LW,kind:'mud',slots:3,head:.62,tile:1,k:1.15}),[1.6,2.2,17.2],[0,0,PI/2-.08],.9)); }
  L.push([bg([BIX,1,BIZ[1]+5],[LX+2.4,3.2,LZ-2.4],.19,.19,6),[120,108,88]],[bg([BIX-1,.3,BIZ[2]+5],[9,2.6,-1],.19,.19,6),[120,108,88]]);
  K.icehouse(YH,{cols:BM,cut:a=>7.4+3.4*Math.sin(a+2.6)+1.1*Math.sin(a*5)}); H.add(H.cy(2.4,3.2,5.4,18),m.dark,YX,2.7,YZ); C.sherds(PX-4,PX+4,BZ1,18,34,{h:.6,k:1.3}); mesh(L);
},

// low heap of earth: ring stubs of the stores, the slotted head of the wind tower flat in the yard, the foot of the ice house, one pier of the portal
destroyed2(H){
  const K=kit(H), {C,flip}=K, {m,face,rubble,scorch,mesh,bb}=H, BM=C.soot(C.MUD), HP={cols:[...BM,...C.MUD.map(q=>C.K(q,.85)),...C.HEAP.slice(-3)]}, q={kind:'mud',cols:BM,t:.6}, L=[];
  scorch(BX0,19,-19,19); K.slabs(m.deck); C.brokenwall(flip(face('z',BZ0)),BX0,BX1,s=>1.8+1.4*Math.sin(s*.5),q); C.brokenwall(flip(face('x',BX0)),BZ0,BZ1,s=>2.2+1.2*Math.sin(s*.7),q); C.brokenwall(face('z',BZ1),BX0,PX-PW/2,s=>1.2+1.3*Math.sin(s*.8),q); C.brokenwall(face('x',BX1),BZ0,BZ1,s=>s>NZ0&&s<NZ1?2.8:1+Math.sin(s),q); rubble(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,2.4,320,HP);
  { const F=face('z',BZ1+PD),a=PX-PW/2,b=PX-PA[0]/2; H.block(a+.1,b-.1,BZ1,BZ1+PD-.1,0,4.4,m.dark); C.brokenwall(F,a,b,s=>5.6-(s-a)*.6,{kind:'tile',pat:'chain',t:.4}); C.brokenwall(face('x',b),BZ1,BZ1+PD,s=>4.4,q); } C.lay(()=>C.dome(0,0,0,DR,{h:2.6,drum:.3,cols:'mud',part:'broken'}),[-11,1.6,9.6],[.4,.2,-.3]); C.sherds(-8,6,8,18,50,{h:1.4,k:1.3});
  K.foots(); BIZ.forEach((z,k)=>C.roundtower(BIX,z,BR,[5.4,4.2,3.4][k],{part:'broken',full:BH*.74,taper:.8})); rubble(BIX-BR-1,BIX+BR,-18,9.4,1.6,110,HP); K.icehouse(YH,{cols:BM,cut:a=>3.4+1.8*Math.sin(a*2+1)+Math.sin(a*5)}); rubble(YX-3,YX+3,YZ-3,YZ+3,2,50,HP);
  K.sooty(()=>C.lay(()=>{ C.badgir(0,0,9,{w:LW,kind:'mud',slots:3,head:.8,tile:0,k:1.15}); },[4.6,1.4,16.2],[.06,.25,PI/2-.04],.86)); bb(L,LX-1.7,LX+1.7,0,1.4,LZ-1.7,LZ+1.7,BM[3]); mesh(L); rubble(LX-2,LX+2,LZ-2,LZ+2,2.4,40,HP);
}});
}
