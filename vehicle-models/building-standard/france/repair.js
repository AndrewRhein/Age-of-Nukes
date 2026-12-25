// French repair depot (fr-repair), 4 × 4 tiles: the same plan as `repair`. Kept: the tall open-sided steel service hall under external
// lattice girders, the yellow overhead crane lifting the turret off a tank raised on a scissor lift, the workshop block behind, the engine
// test cell with its tall stack.
// French: an old railway works put to new use. Riveted grey-green iron columns with arched brackets, twin zinc and glass train-shed roofs, a
// northern brick workshop with cream bands and arched windows under a slate roof, a round turntable with rails under the lift, a round
// brick chimney, the sign RÉPARATIONS over the open side, a three-tone tank.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11, RHI=16.2, RLO=13.6;   // service canopy (CZ0..CM) and open crane bay (CM..CZ1); roof height at the back and at the eave
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // canopy column lines, crane bay column lines, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                       // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;               // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;  // engine test cell and its silencer stack
const RF=13.4, TG=RF+2.8;                                     // service hall: flat roof deck hung under external lattice girders (top chord TG)
const SHED=[[118,130,138],[108,120,128],[128,140,147],[99,111,120]], WINE=[124,44,48], PINE=[58,88,72], BANDS=[2.6,5.3,OE-.9];   // roof sheets, doors, cream courses
const TT=5.75;                                                // radius of the turntable round the lift
const roofs=C=>{ const shed=(z0,z1)=>({x0:CX0-.1,x1:CX1+.1,z0,z1,y:RF+.12,h:1.75,over:.45,kind:'gable',ax:'x',gable:'render',gcols:C.CREAM,mat:'zinc',cols:SHED,s:.6,band:0}); return { a:shed(-12.75,-7.45), b:shed(-6.55,-1.25),
  shop:{x0:OX0+.2,x1:OX1-.1,z0:OZ0+.2,z1:OZ1-.1,y:OE,h:3.1,over:.6,kind:'hip',ax:'z',mat:'slate',fine:.85,s:.8,band:1} }; };
const RH=x=>TG;                                              // column head height on the hall lines

const kit=H=>{
  const C=FR(H), {PI,m,bb,bg,at,GEO,mesh,shade,pick,BURNT}=H, flip=C.flip;
  const pan=(F,a,b,y0,y1,holes=[],o={})=>C.wall(F,a,b,y0,y1,'nbrick',{len:1.0,h:.44,bands:BANDS.filter(v=>v>y0&&v<y1-.3),holes});
  // glass panes let into the zinc slopes of the service hall, on the side that faces the player
  const lights=(xs)=>{ const Q=[],U=[],an=Math.atan2(1.75,3.1); [-10.1,-3.9].forEach(zc=>xs.forEach(x=>[-1,1].forEach(s=>{ const z=zc+s*1.6,y=RF+.12+1.75*(1-1.6/3.1); U.push([at(GEO(2.1,.34,1.9),x,y+.22,z,s*an,0,0),[206,212,208]]); [-.5,.5].forEach(o=>[-.42,.42].forEach(p=>Q.push([at(GEO(.9,.1,.76),x+o,y+.42-Math.sin(an)*p,z+Math.cos(an)*p*s,s*an,0,0),shade(pick([[70,108,112],[86,126,128],[58,94,100],[98,136,138]]),.3)]))); }))); mesh(U); mesh(Q,m.pane); };
  const fallen=(A,B,r)=>{ const L=[],n=7; for(let i=0;i<n;i++){ const a=A.map((v,j)=>v+(B[j]-v)*i/n),b=A.map((v,j)=>v+(B[j]-v)*(i+.95)/n); L.push([bg(a,b,r,r,14),shade(pick(i===3?C.CREAM:C.NBRICK).map(v=>v*.62),.2)]); } mesh(L); };
  const wreck=(F,a,b,h,o={})=>C.brokenwall(F,a,b,h,{kind:'nbrick',bands:BANDS,...o});
  // iron arch between two columns, with a ring in each corner
  const arch=(F,a,b,y,L)=>{ const n=10,w=(b-a)/2,c=(a+b)/2,q=C.IRON[0],r=1.5,p=t=>[c-Math.cos(PI*t)*w,y-r+Math.sin(PI*t)*r]; for(let i=0;i<n;i++) F.bar(L,p(i/n),p((i+1)/n+.01),.24,.26,shade(q,.08)); [a+.75,b-.75].forEach(s=>{ for(let k=0;k<8;k++){ const u=k/4*PI,v=(k+1)/4*PI; F.bar(L,[s+Math.cos(u)*.42,y-.46+Math.sin(u)*.42],[s+Math.cos(v)*.42,y-.46+Math.sin(v)*.42],.12,.2,C.IRON[2]); } }); };
  // turntable: stone kerb, dark pit, timber deck and two pairs of rails; part = share of the deck laid
  const turntable=(part=1,rails=1,k0=1)=>{ const L=[],y=.24,n=30; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; L.push([at(GEO(2*TT*Math.tan(PI/n)-.05,.16,.62),LX+Math.sin(t)*TT,y+.02,LZ+Math.cos(t)*TT,0,t,0),shade(C.K(pick(C.CREAM),k0),.12)],[at(GEO(2*(TT-.5)*Math.tan(PI/n),.06,.4),LX+Math.sin(t)*(TT-.5),y,LZ+Math.cos(t)*(TT-.5),0,t,0),[44,44,44]]); }
    for(let x=-5;x<4.9;x+=.5){ if((x+5)/10>part) break; const k=Math.sqrt(Math.max(0,(TT-.75)**2-(Math.abs(x+.25)+.25)**2)); if(k>.6) bb(L,LX+x+.03,LX+x+.47,y-.02,y+.06,LZ-k,LZ+k,shade(C.K([128,104,78],k0),.22)); }
    if(rails) [-1.1,1.1].forEach(o=>{ bb(L,LX-4.8,LX+4.8,y+.06,y+.2,LZ+o*2.72-.08,LZ+o*2.72+.08,[96,98,98]); bb(L,LX+o-.08,LX+o+.08,y,y+.14,CZ0+2.6,LZ-TT-.35,[96,98,98]); }); mesh(L); };
  return {C,flip,pan,lights,fallen,wreck,arch,turntable,RF:roofs(C)};
};

registerBuilding({ id:'fr-repair', name:'French Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const {skin,CONC,CLAD,WARM,THREE,add,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,stack,pipe,lattice,tank,turret,YEL,BLU,RED,GRN,c8,drum,cont,wheel,tufts}=H;
  const K=kit(H), {C,flip,pan}=K, STEEL=C.IRON;
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], Yq=[222,160,38];

  // ---------- floor: concrete slab with painted bay lines and a drain ----------
  { const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade([166,164,158],.14)); mesh(L);
    const P=[]; for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL); mesh(P); K.turntable(); }

  // ---------- service hall: steel columns rising through a flat roof to three external lattice girders that carry it,
  // crane runway on brackets; the roof itself is small lapped sheets with rooflight ridges and extract fans between the girders
  { const L=[]; [CX0+.4,CX1-.4].forEach(x=>COLZ.concat(RUNZ).forEach(z=>{ const h=z>CM?RY+1.4:TG+.2; bb(L,x-.32,x+.32,.2,h,z-.24,z+.24,STEEL[1]); bb(L,x-.12,x+.12,.2,h,z-.38,z+.38,STEEL[0]); bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]);
      const s=x<0?1:-1; bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,STEEL[1]); L.push([bg([x,RY-3,z],[x+s*.9,RY-1.4,z],.12,.12,4),STEEL[0]]); if(z<=CM) bb(L,x-.42,x+.42,TG+.2,TG+.4,z-.42,z+.42,DK); }));
    // runway girders along Z with rails
    [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.3,CZ1+.3,STEEL[1]); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); }); [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40]); L.push([bg([x,RY-.6,RUNZ[0]],[x,RY-.6,CZ1],.1,.1,4),STEEL[0]]); [RUNZ[0],CZ1].forEach(z=>L.push([bg([x,RY-.4,z],[x,RY-2.6,z+(z>RUNZ[0]?-2.4:2.4)],.1,.1,4),STEEL[0]])); });
    mesh(L,m.beam); }
  { const G=[], GW=C.K(C.IRON[2],1.18), GD=C.IRON[0]; COLZ.forEach(z=>{ const xa=CX0+.4, xb=CX1-.4, n=9, d=(xb-xa)/n; G.push([bg([xa,RF+.25,z],[xb,RF+.25,z],.2,.2,4),GW],[bg([xa,TG,z],[xb,TG,z],.24,.24,4),GW]); for(let i=0;i<=n;i++){ const x=xa+i*d; G.push([bg([x,RF+.25,z],[x,TG,z],.1,.1,4),GD]); if(i<n) G.push([bg(i%2?[x,TG,z]:[x,RF+.25,z],i%2?[x+d,RF+.25,z]:[x+d,TG,z],.09,.09,4),GD]); } });
    for(let x=CX0+2.4;x<CX1-1;x+=4.2) G.push([bg([x,TG,COLZ[0]],[x,TG,COLZ[2]],.08,.08,4),GD]); mesh(G,m.beam); }
  { bx(CX0-.7,CX1+.7,RF-.25,RF,CZ0-.7,CM+.7,m.deck); C.seamroof(K.RF.a); C.seamroof(K.RF.b); K.lights([-2.4,1.6,5.6,9.6]);
    // gutters in the valleys under the girders, extract cowls on the ridges
    const U=[]; COLZ.forEach(z=>bb(U,CX0-.6,CX1+.6,RF+.02,RF+.22,z-.35,z+.35,[120,130,132])); [-10.1,-3.9].forEach(z=>[-.4,7.6].forEach(x=>{ U.push([at(cy(.42,.42,1.0,12),x,RF+2.25,z),[176,184,188]],[at(cy(.24,.66,.4,12),x,RF+2.9,z),[140,148,152]]); })); mesh(U); }
  // fascia: deep white edge on the open sides with the team band, gutter and downpipes on the sunlit edge
  { const FX=face('x',CX1+.3), FZ=face('z',CM+.3), Fs=[]; FX.bb(Fs,CZ0-.7,CM+.7,RF-1.1,RF+.55,0,.3,C.CREAM[1]); for(let i=0;i<10;i++){ const xa=CX0-.7+i*(CX1-CX0+1.4)/10; FZ.bb(Fs,xa+.04,xa+(CX1-CX0+1.4)/10-.04,RF-1.1,RF+.55,0,.3,shade(C.CREAM[1],.08)); } mesh(Fs); { const L=[]; for(let k=0;k<2;k++){ K.arch(face('x',CX1-.32),COLZ[k]+.3,COLZ[k+1]-.3,RF-.9,L); } for(let k=0;k<3;k++){ const w=(CX1-CX0-1.4)/3; K.arch(face('z',CM-.12),CX0+.7+k*w,CX0+.7+(k+1)*w,RF-.9,L); } mesh(L); }
    trim(FX,CZ0-.7,CM+.7,RF-.55,.4); trim(FZ,CX0-.7,CX1+.7,RF-.55,.4);
    const G=[]; G.push([bg([CX1+.8,RF-1.1,CZ0-.7],[CX1+.8,RF-1.1,CM+.7],.24,.24,8),W]); [CZ0+.3,CM-.3].forEach(z=>pipe(G,[[CX1+.8,RF-1.2,z],[CX1-.1,RF-2,z],[CX1-.1,.3,z]],.13,W)); mesh(G); }

  { const F=face('x',CX1+.85), L=[]; C.hsign(F,-7,RF+.9,'RÉPARATIONS',{size:1.1,pad:.45}); [-10.6,-7,-3.4].forEach(z=>F.bb(L,z-.12,z+.12,RF-.3,RF+1.9,-.6,.04,[84,90,94])); mesh(L); }

  // ---------- the scissor lift and the tank on it, turret off ----------
  { const L=[]; bb(L,LX-4.9,LX+4.9,.3,.6,LZ-2.4,LZ+2.4,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); });
    L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]);
    bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[128,132,132]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>c8(L,x,LY,z,.08,1.1,YEL)));
    mesh(L); C.tank(LX,LZ,0,{y:LY,turret:0}); }

  // a truck in for service under the roof, bonnet up
  H.truck(4.4,-7.2,0,[92,110,70],'tarp');

  // ---------- overhead crane: yellow box bridge on end trucks, trolley, the turret on the hook ----------
  { const L=[],x0=CX0+1.3,x1=CX1-1.3; [x0,x1].forEach(x=>{ bb(L,x-.6,x+.6,RY+.7,RY+1.6,LZ-2.2,LZ+2.2,Yq); [-1.6,1.6].forEach(o=>L.push([at(cy(.36,.36,.4,10),x,RY+.75,LZ+o,0,0,PI/2),[40,40,40]])); });
    bb(L,x0,x1,RY+1.0,RY+2.4,LZ-1.4,LZ-.4,Yq); bb(L,x0,x1,RY+1.0,RY+2.4,LZ+.4,LZ+1.4,Yq); for(let i=0;i<10;i++){ const x=x0+.8+i*1.6; bb(L,x-.06,x+.06,RY+1.1,RY+2.3,LZ+1.38,LZ+1.48,shade(Yq,.15)); } [x0+.2,x1-.2].forEach(x=>bb(L,x-.3,x+.3,RY+2.4,RY+2.6,LZ-1.5,LZ+1.5,[200,146,36])); [x0+.7,x1-.7].forEach(x=>{ for(let i=0;i<5;i++) bb(L,x-.62,x+.62,RY+.75+i*.18,RY+.84+i*.18,LZ+2.2,LZ+2.26,i%2?[26,24,20]:YEL); });
    // trolley and hoist: their own group with the pendant, lamp and the turret on the hook, so it can run along the bridge
    mesh(L); L.length=0; const tg=group(0,0,0); tg.name='trolley';
    bb(L,BX-1.3,BX+1.3,RY+2.4,RY+3.4,LZ-1.6,LZ+1.6,[60,64,66]); L.push([at(cy(.55,.55,2.4,12),BX,RY+3.0,LZ,PI/2),[90,96,100]]); bb(L,BX-1.4,BX+1.4,RY+3.4,RY+3.55,LZ-1.7,LZ+1.7,STEEL[1]);
    [-.3,.3].forEach(o=>L.push([bg([BX+o,RY+1.0,LZ],[BX+o,HY+2.6,LZ],.05,.05,4),[40,40,40]])); bb(L,BX-.5,BX+.5,HY+1.8,HY+2.6,LZ-.35,LZ+.35,YEL); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([BX,HY+1.8,LZ],[BX+a*1.1,HY+.9,LZ+b*1.0],.04,.04,4),[40,40,40]]));
    // control pendant, warning lamp
    L.push([bg([BX+1.2,RY+2.4,LZ+1.2],[BX+1.2,4.4,LZ+1.2],.03,.03,4),[30,30,30]]); bb(L,BX+1.0,BX+1.4,3.6,4.4,LZ+1.0,LZ+1.4,YEL); tg.add(mesh(L)); add(new THREE.SphereGeometry(.25,8,6),m.lamp,BX,RY+3.8,LZ,tg);
    trim(face('z',LZ+1.4),x0+.4,x1-.4,RY+1.7,.12);
    const t=C.turret(); t.scale.setScalar(1.12); t.position.set(BX-.2,HY,LZ); t.rotation.y=.35; tg.add(t); }

  // ---------- workshop and stores block: concrete below, sheets above, roller door into the canopy ----------
  { block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); C.seamroof(K.RF.shop); C.lucarne(K.RF.shop,'z+',-10.45,{t:.16,w:1.5,h:1.7}); [-9.6,-2.2].forEach(z=>C.lucarne(K.RF.shop,'x+',z,{t:.16,w:1.5,h:1.6})); const FX=face('x',OX1), FZ=face('z',OZ1), B=flip(face('x',OX0)), N=flip(face('z',OZ0));
    const hx=[[-11.4,-4,0,6.4],[-1.9,1.7,0,3.2]], PX=C.grid([-11.5,-8.5,-5.5,-2.5,.6],[7.95]); pan(FX,OZ0+.1,OZ1-.1,.05,OE-.1,[...hx,...C.holes(PX,1.7,1.9)]); C.fenetres(FX,PX,1.7,1.9,{style:'seg',warm:.25});
    shutter(FX,-10.8,-4.6,.1,5.8,WINE); hazard(FX,-11.4,-10.8,0,5.9,0,.55,1); hazard(FX,-4.6,-4,0,5.9,0,.55,1); FX.bx(-11.6,-3.8,5.8,6.4,0,.9,m.steel);
    const L=[],Q=[]; FX.bb(L,-1.7,1.5,.1,3.0,0,.34,W); FX.bb(L,-1.5,1.3,.15,2.8,.2,.44,PINE); FX.bb(L,-.9,.7,1.7,2.6,.4,.5,[128,186,200]); FX.bb(L,-2.1,1.9,3.2,3.4,0,1.5,DK);
    { const P=[[-13.2,8.35],[-10.4,8.35]]; pan(FZ,OX0+.1,OX1-.1,.05,OE-.1,C.holes(P,1.7,1.9)); C.fenetres(FZ,P,1.7,1.9,{style:'seg',warm:.2}); }
    pan(B,OZ0+.1,OZ1-.1,.05,OE-.1); pan(N,OX0+.1,OX1-.1,.05,OE-.1);
    [-8.2,-1.8].forEach(s=>{ FX.bb(L,s-.4,s+.4,6.7,7.0,0,.9,DK); FX.bb(Q,s-.32,s+.32,6.58,6.7,.12,.84,LT); }); FX.bb(L,OZ0+.6,OZ1-.6,7.1,7.35,0,.55,W);
    C.downpipe(FZ,[-7.0],.1,OE-.6,{d:.42});
    mesh(L); mesh(Q,m.sign); C.cheminee(-12.6,-8.2,OE+.6,OE+3.9,{w:.8,d:2.0,cols:C.NBRICK}); [[OX1,OZ1,1,1],[OX0,OZ1,-1,1]].forEach(([x,z,a,b])=>C.quoins(x,z,x<-9?TE+1.4:.1,OE-.6,a,b,{h:.8,l:1})); C.stringcourse(FX,OZ0,OZ1,6.62,{h:.4,d:.34}); }

  // ---------- engine test cell and silencer stack: the skyline ----------
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const yt=flat(TX0,TX1,TZ0,TZ1,TE,{p:.6}); const FX=face('x',TX1), FZ=face('z',TZ1);
    pan(FX,TZ0+.1,TZ1-.1,.05,TE-.1,[[TZ0+1.1,TZ1-1.1,0,4.8]]); shutter(FX,TZ0+1.6,TZ1-1.6,.1,4.6,WINE); hazard(FX,TZ0+1.1,TZ0+1.6,0,4.7,0,.5,1); hazard(FX,TZ1-1.6,TZ1-1.1,0,4.7,0,.5,1);
    pan(FZ,TX0+.1,TX1-.1,.05,TE-.1,[[TX0+.9,TX0+5.1,2.1,5.3]]); const L=[]; for(let i=0;i<5;i++) FZ.bb(L,TX0+1,TX0+5,2.3+i*.58,2.6+i*.58,.1,.5,[150,156,158]); FZ.bx(TX0+.9,TX0+5.1,2.1,5.3,0,.15,m.black); trim(FZ,TX0,TX1,TE-.45,.45); trim(FX,TZ0,TZ1,TE-.45,.45);
    pan(flip(face('x',TX0)),TZ0+.1,TZ1-.1,.05,TE-.1);
    // silencer: fat drum on the roof, stack, guy frame
    H.silo(SKX,SKZ,1.5,3.2,{y0:yt,dome:0,rows:2,n:14,q:[214,140,102]}); C.bstack(SKX,SKZ,SKH-.2,1.0,{y0:yt+3.2,taper:.82}); 
    pipe(L,[[TX1-1.2,yt+.2,TZ0+1.6],[TX1-1.2,yt+1.2,TZ0+1.6],[SKX+1.4,yt+1.2,SKZ-.6]],.36,[176,184,188]); mesh(L); }

  // ---------- parts racking along the back of the canopy, tool containers, props ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,[88,110,102]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[222,160,38])));
      [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([150,122,84],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([[86,112,66],[60,96,130],[150,150,146]]),.2)); }); }
    // track links stacked on the apron, road wheels, drums, a tool trolley
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); [[CX1+1.4,LZ-3.2,[84,110,90]],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,[84,110,90]]].forEach(q=>drum(P,...q));
    bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[78,108,88],1); cont(-3.7,.22,-6.6,[176,66,40],1);
    tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+.4],[CX1+2.8,CZ1+.2]]); }
},

// 1: floor slab, column bases with first column stubs, block foundations, steel delivered
build1(H){
  const BR=[[212,134,94],[200,121,83],[222,147,106],[216,203,175]], {m,block,face,skin,CONC,siteboard,mesh,bb,shade,pick,c8,YEL,PRIMER}=H, {pan}=kit(H);
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); kit(H).turntable(0,0); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,TZ0,TZ1,0,.5,m.slab); pan(face('x',OX1),OZ0+.1,OZ1-.1,.05,1.6); block(OX1-.5,OX1,OZ0,OZ1,.5,1.6,m.slab);
  const L=[]; [CX0+.4,CX1-.4].forEach(x=>COLZ.forEach(z=>{ bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]); bb(L,x-.3,x+.3,.4,z<0?2.4:1.2,z-.24,z+.24,shade(pick(PRIMER),.2)); }));
  for(let i=0;i<8;i++) bb(L,LX-4,LX+4,.22+(i>>1)*.36,.52+(i>>1)*.36,LZ-1+(i%2)*.7,LZ-.6+(i%2)*.7,shade(PRIMER[0],.3)); for(let k=0;k<4;k++) bb(L,0,5,.22+k*.3,.48+k*.3,6,8.4,shade(pick(BR),.14)); for(let k=0;k<4;k++) bb(L,-2+k*.42,-1.76+k*.42,.45,2.6,-6,-3.2,shade(pick(BR),.14)); [-5.7,-3.5].forEach(z=>bb(L,-2.3,-.2,.22,.45,z-.2,z+.2,[120,92,60]));
  mesh(L); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 2: columns, runways and trusses up; block framed with its first floor, scaffold; stack drum on the cell
build2(H){
  const {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,pick,PRIMER}=H, K=kit(H), {C,pan}=K;
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); canopyFrame(H,PRIMER,1,1); K.turntable(.5,0); C.roofframe({...K.RF.a,wood:0,step:2.1}); C.roofframe({...K.RF.b,wood:0,step:2.1}); C.roofframe({...K.RF.shop}); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); steelframe(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE,{nx:2,nz:3,floors:2}); block(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE/2-.3,OE/2,m.deck);
  pan(face('x',OX1),OZ0+.1,OZ1-.1,.05,5.2,[[-11.4,-4,0,6]]); { const F=face('z',OZ1); block(TX1,OX1-.05,OZ1-.4,OZ1-.05,0,5.1,m.black); pan(F,TX1,OX1-.1,.05,5.2); } scaffold(face('z',OZ1),TX1,OX1,OE-1); block(TX0,TX1,TZ0,TZ1,0,3.2,m.slab); pan(face('x',TX1),TZ0+.1,TZ1-.1,.05,3.1); pan(face('z',TZ1),TX0+.1,TX1-.1,.05,3.1); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 3: back half of the roof sheeted, crane rails in but no bridge; block closed except its front; cell done, stack half up
build3(H){
  const {m,block,face,skin,CONC,CLAD,siteboard,scaffold,roof,flat,glaze,trim,shutter,stack,mesh,bb,bx,shade,PRIMER,STEEL}=H, K=kit(H), {C,pan}=K;
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); canopyFrame(H,C.IRON,1,0); K.turntable(); bx(CX0-.7,CX1+.7,RF-.25,RF,CZ0-.7,CM+.7,m.deck); C.seamroof(K.RF.a); C.roofframe({...K.RF.b,wood:0,part:.35});
  { const L=[]; for(let i=0;i<4;i++) bb(L,LX-5.2,LX+5.2,.22+i*.3,.48+i*.3,LZ-2.6,LZ+2.6,shade([78,84,88],.2)); mesh(L); }
  block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); C.roofframe({...K.RF.shop,part:.6}); { const PX=C.grid([-11.5,-8.5,-5.5,-2.5,.6],[7.95]); pan(face('x',OX1),OZ0+.1,OZ1-.1,.05,OE-.1,[[-11,-4.4,0,6],...C.holes(PX,1.7,1.9)]); C.fenetres(face('x',OX1),PX,1.7,1.9,{style:'seg'}); } shutter(face('x',OX1),-10.8,-4.6,.1,5.8,WINE);
  { const P=[[-13.2,8.35],[-10.4,8.35]]; pan(face('z',OZ1),OX0+.1,OX1-.1,.05,OE-.1,C.holes(P,1.7,1.9)); C.fenetres(face('z',OZ1),P,1.7,1.9,{style:'seg',warm:0}); } scaffold(face('z',OZ1),TX1,OX1,OE-1);
  block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const yt=flat(TX0,TX1,TZ0,TZ1,TE,{p:.6}); pan(face('x',TX1),TZ0+.1,TZ1-.1,.05,TE-.1); pan(face('z',TZ1),TX0+.1,TX1-.1,.05,TE-.1); H.silo(SKX,SKZ,1.5,3.2,{y0:yt,dome:0,rows:2,n:14,q:[214,140,102]}); C.bstack(SKX,SKZ,15,1.0,{y0:yt+3.2,full:SKH-.2,taper:.82});
  siteboard(CX1+1.6,CZ1-2.4,0);
},

// 1: roof torn away, the crane bridge down across the lift, tank burnt, block ragged, stack snapped
destroyed1(H){
  const {m,block,face,broken,rubble,scorch,trim,tank,mesh,bb,bg,shade,pick,BURNT,cy,at,PI}=H, K=kit(H), {C,flip,wreck}=K;
  scorch(OX0,CX1+2,CZ0,CZ1); block(CX0,CX1+.6,CZ0,CZ1,0,.1,m.rub);
  // surviving columns, some bent; one runway still on its brackets
  { const L=[],B=[[84,70,62],[70,60,54]]; [CX0+.4,CX1-.4].forEach((x,i)=>COLZ.concat(RUNZ).forEach((z,j)=>{ const h=[[13,14.6,9,10,11.4],[6,11,12.6,4,9.4]][i][j]; if((i+j)%3===2) L.push([bg([x,0,z],[x+(i?-2.4:1.6),h*.8,z-1.2],.3,.3,4),shade(pick(B),.2)]); else bb(L,x-.3,x+.3,0,h,z-.24,z+.24,shade(pick(B),.2)); }));
    bb(L,CX0+.95,CX0+1.65,RY-.4,RY+.5,CZ0-.3,CZ1+.3,[74,66,60]); L.push([bg([CX0+1.3,RY+1,LZ-1],[CX1-.6,1.4,LZ+.6],.7,.7,4),[150,112,40]],[bg([CX0+1.3,RY+1,LZ+.6],[CX1-.6,1.4,LZ+2.2],.6,.6,4),[136,100,36]]);
    // one roof girder still hung off its back column, the other end down on the floor; a second fallen flat
    [[[CX0+.4,12.6,COLZ[0]],[CX1-1.2,.5,COLZ[0]+1.6]],[[CX0+1.2,.4,COLZ[1]+.6],[CX1-.8,.5,COLZ[1]-.8]]].forEach(([A,B],k)=>{ const n=8, up=k?[0,.2,2.6]:[0,2.6,0]; for(let i=0;i<=n;i++){ const P=A.map((v,j)=>v+(B[j]-v)*i/n), Q=P.map((v,j)=>v+up[j]); L.push([bg(P,Q,.09,.09,4),[96,90,84]]); if(i<n){ const P2=A.map((v,j)=>v+(B[j]-v)*(i+1)/n); L.push([bg(i%2?Q:P,i%2?P2:P2.map((v,j)=>v+up[j]),.08,.08,4),[88,82,76]]); } } L.push([bg(A,B,.18,.18,4),[104,96,90]],[bg(A.map((v,j)=>v+up[j]),B.map((v,j)=>v+up[j]),.2,.2,4),[104,96,90]]); });
    for(let i=0;i<6;i++){ const xa=CX0+1+i*2.6; L.push([at(GEO2(2.4,.2,1.4),xa,.5+(i%3)*.25,CZ0+2.6+(i%2)*1.6,.2,i,.3),shade([96,92,88],.3)]); } mesh(L); }
  { const L=[]; bb(L,LX-4.9,LX+4.9,.1,.6,LZ-2.4,LZ+2.4,[50,52,54]); bb(L,LX-5.4,LX+3,.6,1.2,LZ-2.8,LZ+2.8,[60,58,56]); mesh(L); K.turntable(.4,0,.5); const t=C.tank(LX,LZ,.1,{y:.9,turret:0,hull:m.rub,dark:m.rub}); t.rotation.z=.08; }
  wreck(face('x',OX1),OZ0,OZ1,s=>s>-11&&s<-4.4?0:7-Math.abs(s+4)*.25); wreck(face('z',OZ1),OX0,OX1,s=>8.8-Math.abs(s+12)*.4); wreck(flip(face('x',OX0+.4)),OZ0,OZ1,s=>9.4); wreck(flip(face('z',OZ0+.4)),OX0,OX1,s=>9); trim(face('z',OZ1),OX0+.2,-11,6.2,.3);
  rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,3,100,{ember:.1}); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.6,110,{ember:.08});
  wreck(face('x',TX1),TZ0,TZ1,s=>4.6); wreck(face('z',TZ1),TX0,TX1,s=>5); C.bstack(SKX,SKZ,12.5,1.0,{part:'broken'}); K.fallen([SKX+1.4,6.6,SKZ-3],[SKX+2.6,4.2,SKZ-15],.85);
  // the zinc roofs: one gable still hung at the back over burnt rafters, the other down in sheets; the slates of the workshop roof fallen in
  C.brokenroof({...K.RF.a,y:10.6,drop:10,keep:.5}); C.brokenroof({...K.RF.shop,x0:OX0+.6,x1:OX1-.6,z0:OZ0+.6,z1:OZ1-.6,y:7.4,h:2.0,over:.1,drop:6,keep:.45}); C.sheetfall(CX0+1,CX1-.6,CZ0+4,CZ1-.6,26,SHED,1.2); C.tilefall(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,50,'slate',3); { const g=H.GLASS; H.GLASS=[[20,22,24],[30,32,34]]; C.fenetres(face('x',OX1),[[-2.5,4.6],[.6,4.4]],1.7,1.9,{style:'seg',warm:0}); H.GLASS=g; }
  function GEO2(a,b,c){ return new H.THREE.BoxGeometry(a,b,c); }
},

// 2: low heap; a bent yellow crane girder over the burnt tank is what is left
destroyed2(H){
  const {m,face,broken,rubble,scorch,tank,mesh,bg,bb}=H, K=kit(H), {C,flip,wreck}=K;
  scorch(OX0,CX1+2,CZ0,CZ1); rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.2,120); rubble(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,1.4,40); rubble(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,1.2,120);
  wreck(flip(face('x',OX0+.4)),OZ0,OZ1,s=>2.2); wreck(flip(face('z',OZ0+.4)),OX0,OX1,s=>1.9);
  C.sheetfall(CX0+1,CX1-.6,CZ0+1,CZ1-.6,24,SHED,.9); C.tilefall(OX0+1,OX1-1,OZ0+1,OZ1-1,50,'slate',2); K.fallen([SKX+1,1.6,SKZ-3],[SKX+2.4,1.9,SKZ-13],.8); const t=C.tank(LX,LZ,.2,{turret:0,hull:m.rub,dark:m.rub}); t.rotation.z=.04; const L=[]; L.push([bg([CX0+1,.6,LZ-3],[CX1-1,2.6,LZ+1.4],.6,.6,4),[130,100,40]],[bg([CX1-1,2.6,LZ+1.4],[CX1+.4,.4,LZ+2.6],.55,.55,4),[120,92,36]]); bb(L,CX1-.8,CX1,0,4.2,COLZ[1]-.24,COLZ[1]+.24,[70,60,54]); mesh(L);
}});

// canopy columns, runways and trusses (construction); sheets=0 leaves the roof open
function canopyFrame(H,cols,full){ const {mesh,bb,bg,shade,pick}=H, L=[], c=()=>shade(pick(cols),.2);
  [CX0+.4,CX1-.4].forEach(x=>COLZ.concat(RUNZ).forEach(z=>{ bb(L,x-.6,x+.6,0,.4,z-.6,z+.6,[150,148,142]); bb(L,x-.3,x+.3,.2,z>CM?RY+1.4:RH(x),z-.24,z+.24,c()); const s=x<0?1:-1; bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,c()); }));
  [CX0+1.3,CX1-1.3].forEach(x=>bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.3,CZ1+.3,c()));
  COLZ.forEach(z=>{ const xa=CX0+.4, xb=CX1-.4, n=9, d=(xb-xa)/n; L.push([bg([xa,RF+.25,z],[xb,RF+.25,z],.18,.18,4),c()],[bg([xa,TG,z],[xb,TG,z],.2,.2,4),c()]); for(let i=0;i<=n;i++){ const x=xa+i*d; L.push([bg([x,RF+.25,z],[x,TG,z],.09,.09,4),c()]); if(i<n) L.push([bg(i%2?[x,TG,z]:[x,RF+.25,z],i%2?[x+d,RF+.25,z]:[x+d,TG,z],.08,.08,4),c()]); } });
  [CX0+.4,CX1-.4].forEach(x=>bb(L,x-.3,x+.3,RF-.6,RF,CZ0-.2,CM+.2,c())); for(let i=0;i<6;i++){ const x=CX0+.4+i*(CX1-CX0-.8)/5; bb(L,x-.1,x+.1,RF-.3,RF-.1,CZ0,CM,c()); } mesh(L); }
}
