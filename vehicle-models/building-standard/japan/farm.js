// Japanese farm (jp-farm), 3 × 3 tiles: the same plan as `farm`. Kept: the row of three round grain bins with their catwalk, the tall bucket elevator with
// spouts to every bin and its blinking lights, the tower dryer behind, the long barn with its sliding doors and machine door, bales and fuel tank.
// Japanese: the barn is a steep thatched farmhouse with paper windows in its gables, a second thatched gable over the machine door with the board 農場
// (farm), walls of charred boards; white bins with red-brown caps, a white elevator with a small tiled hat, the dryer as a slim black-board tower.
{
const BX0=-18.7, BX1=3.8, BZ0=-2.8, BZ1=14.6, EA=6.0, RH=11.6;                  // thatched barn: walls, eaves, roof rise
const GX0=-5.2, GX1=3.6, GZ=15.4, GE=7.0, GH=7.4;                             // cross gable over the machine door
const BIX=13.4, BIZ=[-13.6,-4.3,5.0], BR=4.4, BH=15.4, CR=BR*.56, PEAK=BH+CR;   // grain bins in a row along the sunny side
const LX=6.6, LZ=8.2, LH=33, LW=1.2, KZ=[9.55,10.45];                         // bucket elevator leg: lattice tower centre, head height, half width; casings
const DX=2.2, DZ=-15.6, DH=20.5, DW=2.2, DD=1.8, CWY=PEAK+1.15;                 // tower dryer behind the leg; catwalk over the bin roofs
const GALV=[[228,230,226],[219,222,219],[236,237,232],[211,214,212]], W=[232,232,226], DK=[52,60,66], LT=[255,226,160];

// grain bin: corrugated rings over a concrete footing, stiffeners, cone roof with ribs, ladder, roof stair, aeration fan.
const bin=(H,x,z,{h=BH,cols=GALV,CAP}={})=>{
  const {mesh,at,cy,GEO,shade,pick,PI,THREE,add,m,bg,bb,YEL}=H, n=22, rows=Math.round(h/1.71), e=h/rows, L=[], S=[];
  add(cy(BR+.7,BR+.85,.5,28),m.slab,x,.25,z);
  for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI, top=h; for(let j=0;j<rows;j++){ const y0=.5+j*e, y1=Math.min(.5+top,y0+e)-.06; if(y1-y0<.25) continue; L.push([at(GEO(2*BR*Math.tan(PI/n)-.06,y1-y0-.04,.2),x+Math.sin(t)*BR,(y0+y1)/2+.02,z+Math.cos(t)*BR,0,t,0),shade(pick(cols),.26)]); } }
  mesh(L); const hb=h; add(cy(BR-.05,BR-.05,hb,n),m.black,x,.5+hb/2,z);
  { for(let j=0;j<rows;j++) for(let k=1;k<5;k++) S.push([at(cy(BR+.15,BR+.15,.12,n),x,.5+j*e+k*e/5,z),shade(cols[0].map(a=>a*.93),.08)]); for(let i=0;i<n;i+=2){ const t=i/n*2*PI; S.push([at(GEO(.16,h,.14),x+Math.sin(t)*(BR+.16),.5+h/2,z+Math.cos(t)*(BR+.16),0,t,0),shade(cols[1].map(a=>a*.9),.1)]); } }
  { const R0=BR+.38; add(cy(R0+.04,R0+.04,.24,n*2),m.dark,x,.5+h+.02,z); const D=[]; for(let i=0;i<n;i++) D.push([at(new THREE.ConeGeometry(R0,CR,n,1,true,i/n*2*PI,2*PI/n-.03),x,.5+h+CR/2+.08,z),shade(pick(CAP),.2)]); mesh(D); add(new THREE.ConeGeometry(R0-.08,CR-.05,n),m.black,x,.5+h+CR/2,z);
    for(let i=0;i<n;i+=2){ const t=i/n*2*PI; S.push([bg([x+Math.sin(t)*(R0+.02),.5+h+.18,z+Math.cos(t)*(R0+.02)],[x+Math.sin(t)*.9,.5+h+CR-.1,z+Math.cos(t)*.9],.07,.07,4),shade(CAP[2],.1)]); }
    S.push([at(cy(.95,1.15,.5,14),x,.5+h+CR-.05,z),shade(CAP[0],.1)],[at(cy(.6,.6,.4,12),x,.5+h+CR+.35,z),DK]);
    // roof vents and a stair with hand rail up the sunny side of the cone
    [1.0,3.1,5.2].forEach(t=>S.push([at(GEO(.7,.45,.7),x+Math.sin(t)*R0*.62,.5+h+CR*.38+.25,z+Math.cos(t)*R0*.62,0,t,0),W]));
    const ts=1.75, P=(k,up)=>[x+Math.sin(ts)*(R0-k*(R0-1.1)),.5+h+.2+k*(CR-.3)+up,z+Math.cos(ts)*(R0-k*(R0-1.1))]; for(let k=0;k<10;k++){ const p=P(k/9,.12); S.push([at(GEO(.75,.08,.3),...p,0,ts,0),[90,96,100]]); } [-.45,.45].forEach(o=>{ const q=[Math.cos(ts)*o,0,-Math.sin(ts)*o], a=P(0,1.05), b=P(1,1.05); S.push([bg([a[0]+q[0],a[1],a[2]+q[2]],[b[0]+q[0],b[1],b[2]+q[2]],.05,.05,4),YEL]); for(let k=0;k<4;k++){ const p=P(k/3,0); S.push([bg([p[0]+q[0],p[1],p[2]+q[2]],[p[0]+q[0],p[1]+1.05,p[2]+q[2]],.05,.05,4),YEL]); } }); }
  add(cy(BR+.22,BR+.22,.5,n*2),m.team,x,.5+h-1.0,z); S.push([at(cy(BR+.2,BR+.2,.34,n*2),x,.5+h*.36,z),[150,44,38]]);
  // caged ladder on the sunny side
  { const t=1.75, lx=x+Math.sin(t)*(BR+.45), lz=z+Math.cos(t)*(BR+.45), up=h; for(let y=.9;y<up;y+=.5) S.push([at(GEO(.12,.07,.7),lx,.5+y,lz,0,t,0),DK]); [-.36,.36].forEach(o=>S.push([at(GEO(.08,up-1,.08),lx+Math.cos(t)*o,.5+(up+1)/2,lz-Math.sin(t)*o),DK])); for(let y=3;y<up;y+=1.4){ const c=at(new THREE.TorusGeometry(.5,.04,4,10,PI),0,0,0,PI/2,0,0); c.rotateY(t+PI/2); c.translate(x+Math.sin(t)*(BR+.75),.5+y,z+Math.cos(t)*(BR+.75)); S.push([c,DK]); } }
  // aeration fan on the base, facing the camera side
  { const t=.6, fx=x+Math.sin(t)*(BR+.75), fz=z+Math.cos(t)*(BR+.75); S.push([at(GEO(1.6,1.3,1.1),fx,1.45,fz,0,t,0),[176,182,184]],[at(cy(.72,.72,.9,14),x+Math.sin(t)*(BR+1.6),1.55,z+Math.cos(t)*(BR+1.6),PI/2,t,0),[214,170,46]],[at(cy(.45,.45,.7,10),x+Math.sin(t)*(BR+2.3),1.55,z+Math.cos(t)*(BR+2.3),PI/2,t,0),[60,64,66]],[at(GEO(1.0,.5,1.0),x+Math.sin(t)*(BR+1.6),.5,z+Math.cos(t)*(BR+1.6),0,t,0),[150,148,142]]);
    // manhole door
    const d=2.4; S.push([at(GEO(1.2,1.0,.12),x+Math.sin(d)*(BR+.2),1.3,z+Math.cos(d)*(BR+.2),0,d,0),[150,156,160]]); }
  mesh(S);
};

registerBuilding({ id:'jp-farm', name:'Japanese Barn', role:'Grows, dries and stores grain · 3 × 3 tiles', dist:100, ty:12, seed:47,
// the warning lights on the elevator head house blink slowly
anim:{ frames:8, fps:6, run(root,t){ const dark=Math.round(t*8)%8>=5; root.traverse(o=>{ if(o.name==='beaconOn') o.visible=!dark; if(o.name==='beaconOff') o.visible=dark; }); } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,PI,V,cy,at,bg,bb,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,lattice,pipe,YEL,tufts}=H, L0=[];

  // ---------- barn: charred boards under one steep thatched roof, a thatched cross gable over the machine door ----------
  { const FZ=face('z',BZ1), GF=face('z',GZ), FX=face('x',BX1), L=L0, SD=[-13.6,-7.2], MD=[-3.3,1.7], P=shade, post=(F,s,y1,w=.24)=>F.bb(L,s-w,s+w,.05,y1,0,.34,P(C.POST,.1));
    block(BX0+.05,BX1-.05,BZ0+.05,BZ1-.05,0,EA,m.black); block(GX0+.05,GX1-.05,9,GZ-.05,0,GE,m.black);
    const hz=[[SD[0]-.1,SD[1]+.1,0,4.75],C.koshi(FZ,-17.9,-14.7,1.5,3.7,{warm:.7})], hx=[C.koshi(FX,-1.6,1.6,1.4,3.8,{warm:.7}),C.koshi(FX,11.2,14,1.4,3.8,{warm:.7}),[3.6,8.6,0,4.7]];
    C.wall(FZ,BX0,GX0,.02,EA,'yaki',{holes:hz}); C.wall(FX,BZ0,BZ1,.02,EA,'yaki',{holes:hx}); C.wall(flip(face('x',BX0)),BZ0,BZ1,.02,EA,'yaki',{}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,EA,'yaki',{});
    [BX0+.24,-14.2,-6.6].forEach(s=>post(FZ,s,EA)); [BZ0+.24,3.1,9.1].forEach(s=>post(FX,s,EA)); FZ.bb(L,BX0,GX0,4.7,5.0,0,.36,P(C.POST,.1)); FX.bb(L,BZ0,BZ1,4.75,5.05,0,.36,P(C.POST,.1));
    C.gassho({x0:BX0,x1:BX1,z0:BZ0,z1:BZ1},EA,RH,{ax:'x',over:1.15,verge:.8,band:1});
    // cross gable
    const gd=[MD[0]-.6,MD[1]+.6,0,5.2]; C.wall(GF,GX0,GX1,.02,GE,'yaki',{holes:[gd]}); C.wall(face('x',GX1),9,GZ,.02,GE,'yaki',{}); C.wall(flip(face('x',GX0)),BZ1,GZ,.02,GE,'yaki',{}); [GX0+.3,GX1-.3].forEach(s=>post(GF,s,GE,.3));
    C.gassho({x0:GX0,x1:GX1,z0:6,z1:GZ},GE,GH,{ax:'z',over:.8,verge:.7,band:1}); C.hsign(GF,(GX0+GX1)/2,6.25,'農場',{size:2.0,style:'white',d:.5});
    shutter(GF,MD[0],MD[1],.1,4.7,[176,180,176]); hazard(GF,MD[0]-.5,MD[0],0,4.7,0,.55,1); hazard(GF,MD[1],MD[1]+.5,0,4.7,0,.55,1); GF.bb(L,MD[0]-.7,MD[1]+.7,4.7,5.1,0,.8,P(C.POST,.1));
    // sliding doors in cedar with pale braces, nave door on the sunny gable
    { const [a,b]=SD,h=4.5,c=(a+b)/2,n=8,w=(b-a)/n; FZ.bx(a,b,.05,h,0,.1,m.black); for(let i=0;i<n;i++) FZ.bb(L,a+i*w+.03,a+(i+1)*w-.03,.1,h-.05,.08,.22,shade(pick(C.SUGI),.14)); [[a,c],[c,b]].forEach(([p,q])=>{ [[p,q,.1,.36],[p,q,h-.36,h-.05],[p,p+.26,.1,h],[q-.26,q,.1,h]].forEach(r=>FZ.bb(L,...r,.2,.34,C.WHT)); FZ.bar(L,[p+.2,.4],[q-.2,h-.4],.2,.32,C.WHT); FZ.bar(L,[p+.2,h-.4],[q-.2,.4],.2,.32,C.WHT); }); }
    shutter(FX,4.1,8.1,.1,4.2,[176,180,176]); hazard(FX,3.6,4.1,0,4.2,0,.5,1); hazard(FX,8.1,8.6,0,4.2,0,.5,1); FX.bb(L,3.4,8.8,4.2,4.6,0,.8,P(C.POST,.1)); }

  // ---------- grain bins ----------
  BIZ.forEach(z=>bin(H,BIX,z,{CAP:C.SEKI}));

  // ---------- bucket elevator leg: lattice tower, twin casings, head house, distributor and spouts ----------
  { const L=[],GQ=[232,234,230];
    lattice(L,[LX,0,LZ],[LX,LH,LZ],[1,0,0],[0,0,1],LW,GQ,.14); bb(L,LX-1.7,LX+1.7,0,.35,LZ-1.7,LZ+1.7,[160,158,152]);
    // casings from the boot to the head
    KZ.forEach(z=>{ bb(L,LX-.34,LX+.34,1.8,LH,z-.27,z+.27,[236,236,230]); for(let y=4;y<LH;y+=2.4) bb(L,LX-.42,LX+.42,y,y+.16,z-.35,z+.35,[176,40,36]); }); bb(L,LX-1.3,LX+1.3,0,2.2,LZ+1.0,LZ+2.9,[176,182,184]); bb(L,LX-1.4,LX+1.4,2.2,2.4,LZ+.9,LZ+3.0,DK);
    // landings with rails, ladder up the sunny side
    [11,21,CWY-.4].forEach(y=>{ bb(L,LX-1.7,LX+1.7,y-.2,y,LZ-1.7,LZ+1.7,[120,126,130]); [[LX-1.7,LZ-1.7,LX+1.7,LZ-1.7],[LX+1.7,LZ-1.7,LX+1.7,LZ+1.7],[LX-1.7,LZ-1.7,LX-1.7,LZ+1.7]].forEach(([a,b,c,d])=>{ L.push([bg([a,y+1.05,b],[c,y+1.05,d],.05,.05,4),YEL],[bg([a,y+.55,b],[c,y+.55,d],.05,.05,4),YEL]); }); });
    for(let y=.6;y<LH;y+=.5) bb(L,LX+LW+.12,LX+LW+.2,y,y+.07,LZ-.35,LZ+.35,DK); [-.38,.38].forEach(o=>bb(L,LX+LW+.12,LX+LW+.22,.3,LH,LZ+o-.04,LZ+o+.04,DK));
    // head house on top with drive, rail and warning light
    C.wallbox({x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6},LH-.6,LH+2,'panel'); C.tileroof({x0:LX-1.6,x1:LX+1.6,z0:LZ-1.4,z1:LZ+2.6,y:LH+2,h:1.5,over:.6,verge:.5,kind:'gable',ax:'z',cols:C.SEKI,tw:.7,th:.6,band:0,gable:'white'}); bb(L,LX+1.6,LX+2.3,LH+.4,LH+1.6,LZ+1.2,LZ+2.2,[150,156,158]); L.push([at(cy(.32,.32,.9,10),LX+1.95,LH+1.0,LZ+.6,PI/2),[70,74,78]]);
    // distributor and the spouts to each bin and to the dryer
    L.push([at(cy(.85,.85,1.3,14),LX,LH-4.2,LZ),[206,212,214]],[at(new THREE.ConeGeometry(.85,1.0,14).rotateX(PI),LX,LH-5.35,LZ),[186,192,194]]); bb(L,LX-.3,LX+.3,LH-3.6,LH,LZ+.8,LZ+1.4,shade(GALV[0],.1));
    BIZ.forEach(z=>pipe(L,[[LX+.4,LH-5.6,LZ],[BIX,PEAK+.35,z]],.19,[160,168,172])); pipe(L,[[LX-.2,LH-5.6,LZ-.4],[DX,DH+1.6,DZ]],.19,[160,168,172]);
    // catwalk truss from the tower across the bin roofs
    const d=V(BIX-LX-LW,0,BIZ[2]-LZ).normalize(); lattice(L,[LX+LW,CWY,LZ],[BIX,CWY,BIZ[2]],[0,1,0],[-d.z,0,d.x],.55,GQ,.1); lattice(L,[BIX,CWY,BIZ[2]],[BIX,CWY,BIZ[0]-1],[0,1,0],[1,0,0],.55,GQ,.1);
    for(let z=BIZ[0]-1;z<BIZ[2];z+=.7) bb(L,BIX-.6,BIX+.6,CWY+.55,CWY+.65,z,z+.6,[130,136,140]); [-.62,.62].forEach(o=>{ L.push([bg([BIX+o,CWY+1.65,BIZ[0]-1],[BIX+o,CWY+1.65,BIZ[2]],.05,.05,4),YEL]); for(let z=BIZ[0]-1;z<=BIZ[2]+.1;z+=1.9) L.push([bg([BIX+o,CWY+.6,z],[BIX+o,CWY+1.65,z],.05,.05,4),YEL]); });
    BIZ.forEach(z=>bb(L,BIX-.25,BIX+.25,PEAK+.5,CWY-.5,z-.25,z+.25,DK));
    // dump pit with grate in front of the boot
    bb(L,LX-2.2,LX+2.6,0,.25,LZ+2.9,LZ+6.2,[156,154,148]); for(let i=0;i<9;i++) bb(L,LX-1.8+i*.48,LX-1.62+i*.48,.25,.32,LZ+3.2,LZ+5.9,[40,42,44]); hazard(face('z',LZ+6.2),LX-2.2,LX+2.6,.05,.3,0,.12,0);
    // unload conveyor from the bin bases along the yard to the boot
    pipe(L,[[BIX-BR-.4,1.0,BIZ[0]],[8.6,1.0,BIZ[0]],[8.6,1.0,LZ+1.9],[LX+1.3,1.0,LZ+1.9]],.3,[200,160,44]); BIZ.slice(0,2).forEach(z=>bb(L,8.2,9.0,0,.75,z-.3,z+.3,[150,148,142])); bb(L,8.2,9.0,0,.75,-9.2,-8.6,[150,148,142]); bb(L,8.2,9.0,0,.75,.2,.8,[150,148,142]);
    mesh(L); trim(face('x',LX+1.6),LZ-1.4,LZ+2.6,LH-.1,.34); trim(face('z',LZ+2.6),LX-1.6,LX+1.6,LH-.1,.34);
    [LZ-1.7,LZ+2.9].forEach(z=>{ const x=LX; add(new THREE.SphereGeometry(.24,8,6),m.lamp,x,LH+4.35,z).name='beaconOn'; const d=add(new THREE.SphereGeometry(.24,8,6),m.dark,x,LH+4.35,z); d.name='beaconOff'; d.visible=false; }); }

  // ---------- tower dryer: screened column, burner housings, wet holding hopper on top ----------
  { const x0=DX-DW,x1=DX+DW,z0=DZ-DD,z1=DZ+DD,FX=face('x',x1),FZ=face('z',z1),L=[]; block(x0-.4,x1+.4,z0-.4,z1+.4,0,.5,m.slab); block(x0+.1,x1-.1,z0+.1,z1-.1,.5,DH,m.dark);
    const SC=C.YAKI; [FX,FZ].forEach((F,k)=>{ const a=k?x0:z0,b=k?x1:z1; C.wall(F,a+.1,b-.1,3.2,DH-5.2,'yaki',{}); C.wall(F,a+.1,b-.1,DH-5.2,DH-1.2,'plaster',{}); F.bb(L,a,b,DH-5.35,DH-5.05,0,.35,W); F.bb(L,a,b,2.9,3.2,0,.35,W); F.bb(L,a,b,DH-1.2,DH-.9,0,.35,W); [a+.05,b-.35].forEach(s=>F.bb(L,s,s+.3,.5,DH,0,.32,W));  });
    C.wall(flip(face('x',x0)),z0+.1,z1-.1,3.2,DH,'yaki',{}); C.wall(flip(face('z',z0)),x0+.1,x1-.1,3.2,DH,'yaki',{});
    // burner and fan housings at the foot
    bb(L,x1,x1+1.4,.5,2.9,z0+.3,z1-.3,[214,170,46]); L.push([at(cy(.8,.8,.5,14),x1+1.45,1.7,DZ,0,0,PI/2),[60,64,66]]); bb(L,x0+.3,x1-.3,.5,2.9,z1,z1+1.1,[208,214,216]); for(let i=0;i<4;i++) bb(L,x0+.6+i*1.0,x0+1.2+i*1.0,1.0,2.5,z1+1.1,z1+1.18,DK);
    // wet hopper and hood on top, ladder and landings
    C.tileroof({x0,x1,z0,z1,y:DH-.9,h:2.1,over:.8,verge:.6,kind:'gable',ax:'x',cols:C.SEKI,tw:.72,th:.62,band:0,gable:'white'});
    for(let y=.8;y<DH-1.2;y+=.5) bb(L,x1+.12,x1+.2,y,y+.07,z1-1.1,z1-.4,DK); [-1.1,-.4].forEach(o=>bb(L,x1+.12,x1+.22,.5,DH-1.2,z1+o-.04,z1+o+.04,DK));
    pipe(L,[[x1+1.4,2.6,DZ-.6],[8.6,1.0,DZ+1]],.26,[200,160,44]);
    mesh(L); trim(FX,z0,z1,DH-1.75,.36); trim(FZ,x0,x1,DH-1.75,.36); }

  // ---------- props: round hay bales, fuel tank ----------
  { const L=[];
    // round hay bales: net-wrapped, stacked against the barn front
    const HB=[[206,176,104],[194,162,92],[214,186,116]]; const bale=(x,y,z)=>{ const q=shade(pick(HB),.2); L.length=0; L.push([at(cy(.88,.88,1.3,16),x,y+.88,z,0,0,PI/2),q],[at(cy(.8,.8,1.34,16),x,y+.88,z,0,0,PI/2),q.map(a=>a*.82)]); [-.4,0,.4].forEach(o=>L.push([at(cy(.9,.9,.06,16),x+o,y+.88,z,0,0,PI/2),q.map(a=>a*.72)])); mesh(L); };
    [[-17.6,16.8],[-17.6,18.6],[-14.6,16.8]].forEach(([x,z])=>bale(x,0,z)); [[-16.2,16.8],[-16.2,18.6],[-13.2,16.8],[-13.2,18.6],[-14.6,18.6]].forEach(([x,z])=>bale(x,0,z)); [[-16.9,17.7],[-14,17.7]].forEach(([x,z])=>bale(x,1.6,z));
    // diesel tank on a bund at the far end
    const T=[]; bb(T,-20,-17.6,0,.5,4.6,9.4,[160,158,152]); T.push([at(cy(.95,.95,3.6,16),-18.8,1.6,7,PI/2),[200,62,48]]); [-1.2,1.2].forEach(o=>bb(T,-19.4,-18.2,.5,.9,7+o-.2,7+o+.2,DK)); mesh(T); }
  mesh(L0); tufts([[-19.6,12.4],[4.8,15.6],[18.6,-8.8],[-2,-18.6],[11.8,17.6]]);
}
});
}
