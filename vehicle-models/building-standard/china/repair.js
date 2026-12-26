// Chinese repair depot (cn-repair), 4 × 4 tiles: the same plan as `repair`. Kept: open-sided service canopy with rooflights under external girders,
// yellow travelling crane lifting the turret off a tank on a scissor lift, workshop block behind, engine test cell with its tall silencer stack.
// Chinese: green tiled eaves with upturned corners round the canopy, the workshop and the test cell, red steel columns with a painted beam,
// grey brick below white panels, red window frames, solar water heaters, a red and white stack, the board 维修厂, a Chinese tank.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11, RHI=16.2, RLO=13.6;   // service canopy (CZ0..CM) and open crane bay (CM..CZ1); roof height at the back and at the eave
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // canopy column lines, crane bay column lines, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                       // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;               // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.0, SKZ=7.4, SKH=24;  // engine test cell and its silencer stack
const RF=13.3, RD0=RF+1.5, TG=RD0+2.1;                        // service hall: eave height, roof deck inside the tiled eave, top chord of the girders on it
const GZ=[-10.7,-7,-3.3], GX0=-4.1, GX1=11.1;                  // girder lines on the deck and their ends
// every tiled roof, shared by all states
const roofs=C=>{ const g={kind:'skirt',cols:C.GREEN_TILE}; return {
  hall:{x0:CX0,x1:CX1,z0:CZ0,z1:CM,y:RF,h:1.5,run:1.9,over:.9,lift:1.0,tw:1.0,...g},
  shop:{x0:OX0,x1:OX1-.6,z0:OZ0,z1:OZ1,y:OE-.1,h:1.3,run:1.4,over:.85,lift:.8,tw:.95,...g},
  cell:{x0:TX0,x1:TX1,z0:TZ0-1.1,z1:TZ1,y:TE-.1,h:1.1,run:1.1,over:.8,lift:.7,tw:.85,th:1.0,...g} }; };
const REDS=[[124,34,27],[114,31,25],[134,40,31]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
// red window frame over a glazed band
const mull=(H,C,F,a,b,c,d,n,k=.11)=>{ const L=[],q=C.RED[0]; for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; F.bb(L,s-k,s+k,c-.1,d+.1,.05,.4,H.shade(q,.14)); } F.bb(L,a-.2,b+.2,d,d+.2,0,.44,H.shade(q,.12)); F.bb(L,a-.25,b+.25,c-.22,c,0,.5,H.shade(C.TRIM,.1)); H.mesh(L); };
// columns of the hall and the crane bay with stone bases, brackets and the two runway girders
function columns(H,cols,run){ const {mesh,bb,bg,shade,pick,STEEL}=H,L=[],c=()=>shade(pick(cols),.14); [CX0+.4,CX1-.4].forEach(x=>COLZ.concat(RUNZ).forEach(z=>{ const h=z>CM?RY+1.4:RF; bb(L,x-.34,x+.34,.2,h,z-.26,z+.26,c()); bb(L,x-.14,x+.14,.2,h,z-.4,z+.4,c()); bb(L,x-.65,x+.65,0,.45,z-.65,z+.65,shade([168,164,154],.1)); bb(L,x-.42,x+.42,h-.9,h-.6,z-.46,z+.46,[170,132,62]); const s=x<0?1:-1; bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,c()); L.push([bg([x,RY-3,z],[x+s*.9,RY-1.4,z],.12,.12,4),c()]); }));
  [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.1,CZ1+.3,shade(pick(run),.1)); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.1,CZ1+.3,[60,64,66]); bb(L,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40]); L.push([bg([x,RY-.6,RUNZ[0]],[x,RY-.6,CZ1],.1,.1,4),shade(pick(run),.1)]); [RUNZ[0],CZ1].forEach(z=>L.push([bg([x,RY-.4,z],[x,RY-2.6,z+(z>RUNZ[0]?-2.4:2.4)],.1,.1,4),shade(pick(run),.1)])); });
  // ring beam under the eave
  [CX0+.4,CX1-.4].forEach(x=>bb(L,x-.25,x+.25,RF-.5,RF,CZ0,CM,c())); COLZ.forEach(z=>bb(L,CX0,CX1,RF-.5,RF,z-.2,z+.2,c())); mesh(L,H.m.beam); }
// the three girders standing on the roof deck
function girders(H,ch,web){ const {mesh,bg,shade}=H,G=[]; GZ.forEach(z=>{ const n=8,d=(GX1-GX0)/n; G.push([bg([GX0,RD0+.1,z],[GX1,RD0+.1,z],.2,.2,4),shade(ch,.1)],[bg([GX0,TG,z],[GX1,TG,z],.24,.24,4),shade(ch,.1)]); for(let i=0;i<=n;i++){ const x=GX0+i*d; G.push([bg([x,RD0,z],[x,TG,z],i%n?.1:.2,i%n?.1:.2,4),shade(web,.1)]); if(i<n) G.push([bg(i%2?[x,TG,z]:[x,RD0+.1,z],i%2?[x+d,RD0+.1,z]:[x+d,TG,z],.09,.09,4),shade(web,.1)]); } }); [-1.2,3.5,8.2].forEach(x=>G.push([bg([x,TG,GZ[0]],[x,TG,GZ[2]],.08,.08,4),shade(web,.1)])); mesh(G,H.m.beam); }
// painted beam between the columns on the open sides
function beams(H,C){ const L=[],FX=H.face('x',CX1-.4),FZ=H.face('z',CM); C.painted(L,FX,CZ0,CM,RF-1.95,RF-1.15,.3,.62); C.painted(L,FZ,CX0,CX1,RF-1.95,RF-1.15,.2,.52); H.mesh(L); }
function silencer(H,yt,h,band=1){ const {m,at,cy,mesh,shade}=H; H.silo(SKX,SKZ,1.5,3.2,{y0:yt,dome:0,rows:2,n:14,q:[196,196,184]}); H.stack(SKX,SKZ,h,.85,{y0:yt+3.2,band,q:[188,184,170]}); if(band){ const L=[]; [4.9,7.3].forEach(d=>L.push([at(cy(.94,.94,1.2,14),SKX,h-d,SKZ),shade([160,38,29],.1)],[at(cy(.92,.92,1.2,14),SKX,h-d-1.2,SKZ),[222,220,210]])); mesh(L); } }

registerBuilding({ id:'cn-repair', name:'Chinese Repair Depot', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const {skin,CONC,CLAD,STEEL,WARM,THREE,add,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,posts,hazard,shutter,unit,mesh,GEO,block,flat,roof,stack,pipe,lattice,tank,turret,YEL,BLU,RED,GRN,c8,drum,cont,wheel,tufts}=H;
  const C=CN(H), RF_=roofs(C), RD=C.RED[0], br={len:1.2,h:.55};
  const W=[214,220,222], DK=[52,60,66], LT=[255,226,160], Yq=[222,160,38];

  // ---------- floor: concrete slab with painted bay lines and a drain ----------
  { const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade([166,164,158],.14)); mesh(L);
    const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL);
    for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+6.2,LZ+6.5,[40,42,44]); mesh(P); }

  // ---------- service hall: red steel columns, a deep tiled eave all round, and inside it a flat deck with rooflights under three girders ----------
  { columns(H,REDS,STEEL); beams(H,C); const y=C.tileroof(RF_.hall).top; girders(H,[206,212,214],[150,158,162]);
    { const Q=[],U=[]; [-8.85,-5.15].forEach(zc=>{ for(let x=-1.2;x<10.4;x+=1.25){ bb(U,x,x+1.2,y,y+.32,zc-1.2,zc+1.2,[214,220,222]); [-1,1].forEach(s=>Q.push([at(GEO(1.1,.1,1.15),x+.6,y+.62,zc+s*.55,s*.48,0,0),shade(pick([[70,104,110],[86,122,124],[58,90,96],[96,130,130]]),.35)])); } }); mesh(U); mesh(Q,m.pane); }
    unit(-2.7,y,-8.85,2.0,1.1,2.2,1); unit(-2.7,y,-5.15,2.0,1.1,2.2,1);
    const G=[]; [CZ0+.5,CM-.5].forEach(z=>pipe(G,[[CX1+.1,RF-.7,z],[CX1+.1,.3,z]],.13,W)); mesh(G);
    // the depot's board on the beam, facing the sun
    C.hsign(face('x',CX1+.2),-4,RF-2.5,'维修厂',{size:1.6}); }

  // ---------- the scissor lift and the tank on it, turret off ----------
  { const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); });
    L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]);
    bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>c8(L,x,LY,z,.08,1.1,YEL)));
    mesh(L); C.tank(LX,LZ,0,{y:LY,turret:0}); }

  // a truck in for service under the roof, bonnet up
  H.truck(4.4,-7.2,0,[88,104,70],'tarp');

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

  // ---------- workshop and stores block: grey brick below, white panels above, tiled eave round the roof, roller door into the hall ----------
  { block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); const yo=C.tileroof(RF_.shop).top; const FX=face('x',OX1), FZ=face('z',OZ1), B=flip(face('x',OX0)), N=flip(face('z',OZ0));
    const hx=[[-11,-4.4,0,6],[OZ0+.8,OZ1-.8,6.9,8.7],[-1.8,1.6,0,3.1]]; C.wall(FX,OZ0+.05,OZ1-.05,.05,4.4,'greybrick',{...br,holes:hx}); C.wall(FX,OZ0+.1,OZ1-.1,4.4,OE-.1,'white',{holes:hx}); glaze(FX,OZ0+.9,OZ1-.9,7.0,8.6,12,1,{warm:.25,fr:0}); mull(H,C,FX,OZ0+.9,OZ1-.9,7.0,8.6,6);
    shutter(FX,-10.8,-4.6,.1,5.8,[150,112,76]); hazard(FX,-11.4,-10.8,0,5.9,0,.55,1); hazard(FX,-4.6,-4,0,5.9,0,.55,1); FX.bx(-11.6,-3.8,5.8,6.4,0,.9,m.steel);
    C.reddoors(FX,-.1,1.8,2.8); const L=[],Q=[]; FX.bb(L,-2.1,1.9,3.2,3.4,0,1.3,C.GREEN_TILE[1]);
    C.wall(FZ,TX1+.05,OX1-.05,.05,OE-.1,'greybrick',br); C.wall(FZ,OX0+.1,TX1,TE+1,OE-.1,'white'); C.wall(B,OZ0+.05,OZ1-.05,.05,4.4,'greybrick',br); C.wall(B,OZ0+.1,OZ1-.1,4.4,OE-.1,'white',{holes:[[OZ0+1,OZ1-1,6.6,8.4]]}); glaze(B,OZ0+1,OZ1-1,6.6,8.4,12,1,{warm:.2,fr:0}); mull(H,C,B,OZ0+1,OZ1-1,6.6,8.4,6); C.wall(N,OX0+.05,OX1-.05,.05,4.4,'greybrick',br); C.wall(N,OX0+.1,OX1-.1,4.4,OE-.1,'white');
    [OZ0+.3,OZ1-.3].forEach(s=>FX.bb(L,s-.26,s+.26,0,OE-.4,0,.46,shade(RD,.12))); [OX0+.3,OX1-.3].forEach(s=>FZ.bb(L,s-.26,s+.26,s<TX1?TE+1:0,OE-.4,0,.46,shade(RD,.12))); [-8.2,-1.8].forEach(s=>{ FX.bb(L,s-.4,s+.4,6.45,6.7,0,.9,DK); FX.bb(Q,s-.32,s+.32,6.33,6.45,.12,.84,LT); });
    mesh(L); mesh(Q,m.sign); unit(-11.6,yo,-9.4,2.8,1.3,3.2,2); C.solarheater(-11.2,yo,-3.0,{n:2,w:2.7}); }

  // ---------- engine test cell and silencer stack: the skyline ----------
  { block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const yt=C.tileroof(RF_.cell).top; const FX=face('x',TX1), FZ=face('z',TZ1);
    C.wall(FX,TZ0+.05,TZ1-.05,.05,TE-.1,'greybrick',{...br,holes:[[TZ0+1.4,TZ1-1.4,0,4.8]]}); shutter(FX,TZ0+1.6,TZ1-1.6,.1,4.6,[150,112,76]); hazard(FX,TZ0+1.1,TZ0+1.6,0,4.7,0,.5,1); hazard(FX,TZ1-1.6,TZ1-1.1,0,4.7,0,.5,1);
    C.wall(FZ,TX0+.05,TX1-.05,.05,TE-.1,'greybrick',{...br,holes:[[TX0+1,TX0+5.6,1.6,4.6]]}); C.wall(flip(face('x',TX0)),TZ0+.05,TZ1-.05,.05,TE-.1,'greybrick',br); const L=[]; FZ.bx(TX0+.9,TX0+5.7,1.5,4.7,0,.15,m.black); for(let i=0;i<5;i++) FZ.bb(L,TX0+1,TX0+5.6,1.75+i*.58,2.05+i*.58,.1,.5,[150,156,158]); [TX0+.9,TX0+3.3,TX0+5.7].forEach(s=>FZ.bb(L,s-.12,s+.12,1.4,4.8,0,.55,shade(RD,.12))); [1.45,4.75].forEach(y=>FZ.bb(L,TX0+.7,TX0+5.9,y-.12,y+.12,0,.58,shade(RD,.12))); [TX0+.25,TX1-.25].forEach(s=>FZ.bb(L,s-.22,s+.22,0,TE-.4,0,.42,shade(RD,.12)));
    silencer(H,yt,SKH); bb(L,SKX-.3,SKX+.3,yt,SKH-9.5,SKZ+1.0,SKZ+1.3,STEEL[0]); [12,14].forEach(y=>bb(L,SKX-.25,SKX+.25,y,y+.3,SKZ+.6,SKZ+1.1,STEEL[0]));
    pipe(L,[[TX1-1.7,yt-.1,TZ0+1.2],[TX1-1.7,yt+1.2,TZ0+1.2],[SKX+1.2,yt+1.2,SKZ-.8]],.34,[176,184,188]); mesh(L); }

  // ---------- parts racking along the back of the canopy, tool containers, props ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,[74,98,80]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,110,40])));
      [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([150,122,84],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([[86,112,66],[120,112,92],[150,150,146]]),.2)); }); }
    // track links stacked on the apron, road wheels, drums, a tool trolley
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); [[CX1+1.4,LZ-3.2,GRN],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,GRN]].forEach(q=>drum(P,...q));
    bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[86,104,78],1); cont(-3.7,.22,-6.6,[176,66,40],1);
    tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+.4],[CX1+2.8,CZ1+.2]]); }
},

// 1: floor slab, column bases with first column stubs, block foundations, red columns and roof tiles delivered
build1(H){
  const C=CN(H), {m,block,face,siteboard,mesh,bb,shade,pick,PRIMER,at,cy,PI}=H;
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,TZ0,TZ1,0,.5,m.slab); C.wall(face('x',OX1),OZ0+.05,OZ1-.05,.05,1.6,'greybrick',{len:1.2,h:.55}); block(OX1-.5,OX1,OZ0,OZ1,.5,1.6,m.slab);
  const L=[]; [CX0+.4,CX1-.4].forEach(x=>COLZ.forEach(z=>{ bb(L,x-.65,x+.65,0,.45,z-.65,z+.65,[168,164,154]); bb(L,x-.34,x+.34,.4,z<0?2.4:1.2,z-.26,z+.26,shade(pick(REDS),.14)); }));
  for(let i=0;i<8;i++) bb(L,LX-4,LX+4,.22+(i>>1)*.36,.52+(i>>1)*.36,LZ-1+(i%2)*.7,LZ-.6+(i%2)*.7,shade(i<4?PRIMER[0]:REDS[0],.25)); [[1.5,8.2],[4.1,8.2],[1.5,10.6]].forEach(([x,z])=>{ bb(L,x-1,x+1,.2,.4,z-1,z+1-(z>9?.7:0),[150,116,74]); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,x-.95+i*.48,x-.52+i*.48,.4+j*.42,.78+j*.42,z-.95,z+.95-(z>9?.7:0),shade(pick(C.GREEN_TILE),.25)); });
  mesh(L); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 2: columns, runways, the curved eave frame and the girders up; block framed with its first floor, scaffold; test cell walls rising
build2(H){
  const C=CN(H), RF_=roofs(C), {m,block,face,siteboard,steelframe,scaffold,PRIMER}=H, br={len:1.2,h:.55};
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); columns(H,REDS,PRIMER); C.roofframe({...RF_.hall,deck:0}); girders(H,PRIMER[0],PRIMER[1]);
  block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); steelframe(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE,{nx:2,nz:3,floors:2}); block(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OE/2-.3,OE/2,m.deck); C.roofframe({...RF_.shop,deck:0});
  C.wall(face('x',OX1),OZ0+.05,OZ1-.05,.05,4.4,'greybrick',br); block(OX1-.4,OX1,OZ0,OZ1,.4,4.4,m.slab); block(TX0,TX1,TZ0,TZ1,0,3.2,m.slab); C.wall(face('x',TX1),TZ0+.05,TZ1-.05,.05,3.1,'greybrick',br); C.wall(face('z',TZ1),TX0+.05,TX1-.05,.05,3.1,'greybrick',br); siteboard(CX1+1.6,CZ1-2.4,0);
},

// 3: tiles on the back and far half of the hall roof, crane rails in but no bridge; block closed, its eave still in frame; cell done, stack half up
build3(H){
  const C=CN(H), RF_=roofs(C), {m,block,face,siteboard,scaffold,shutter,mesh,bb,shade,STEEL,PRIMER}=H, br={len:1.2,h:.55};
  block(CX0,CX1+.6,CZ0,CZ1,0,.22,m.slab); columns(H,REDS,STEEL); C.roofframe({...RF_.hall,part:(sd,u)=>sd===1||sd===3||(sd===0&&u<0)}); girders(H,[206,212,214],[150,158,162]);
  { const L=[]; for(let i=0;i<4;i++) bb(L,LX-5.2,LX+5.2,.22+i*.3,.48+i*.3,LZ-2.6,LZ+2.6,shade([78,84,88],.2)); mesh(L); }
  block(OX0,OX1,OZ0,OZ1,0,OE,m.slab); C.roofframe({...RF_.shop,part:(sd,u)=>sd===1||sd===3}); const FX=face('x',OX1); C.wall(FX,OZ0+.05,OZ1-.05,.05,4.4,'greybrick',{...br,holes:[[-11,-4.4,0,6]]}); C.wall(FX,OZ0+.1,OZ1-.1,4.4,OE-.1,'white',{holes:[[-11,-4.4,0,6]]}); shutter(FX,-10.8,-4.6,.1,5.8,[150,112,76]);
  C.wall(face('z',OZ1),TX1+.05,OX1-.05,.05,5.4,'greybrick',br); scaffold(face('z',OZ1),TX1,OX1,OE-1);
  block(TX0,TX1,TZ0,TZ1,0,TE,m.slab); const yt=C.tileroof({...RF_.cell,band:0}).top; C.wall(face('x',TX1),TZ0+.05,TZ1-.05,.05,TE-.1,'greybrick',br); C.wall(face('z',TZ1),TX0+.05,TX1-.05,.05,TE-.1,'greybrick',br); silencer(H,yt,15,0);
  siteboard(CX1+1.6,CZ1-2.4,0);
},

// 1: roof torn away, the crane bridge down across the lift, tank burnt, block ragged, stack snapped
destroyed1(H){
  const C=CN(H), RF_=roofs(C), {m,block,face,broken,rubble,scorch,trim,tank,mesh,bb,bg,shade,pick,BURNT,cy,at,PI}=H;
  scorch(OX0,CX1+2,CZ0,CZ1); block(CX0,CX1+.6,CZ0,CZ1,0,.1,m.rub);
  // surviving columns, some bent; one runway still on its brackets
  { const L=[],B=[[104,42,34],[84,38,32],[70,48,42]]; [CX0+.4,CX1-.4].forEach((x,i)=>COLZ.concat(RUNZ).forEach((z,j)=>{ const h=[[13,14.6,9,10,11.4],[6,11,12.6,4,9.4]][i][j]; if((i+j)%3===2) L.push([bg([x,0,z],[x+(i?-2.4:1.6),h*.8,z-1.2],.3,.3,4),shade(pick(B),.2)]); else bb(L,x-.3,x+.3,0,h,z-.24,z+.24,shade(pick(B),.2)); }));
    bb(L,CX0+.95,CX0+1.65,RY-.4,RY+.5,CZ0-.3,CZ1+.3,[74,66,60]); L.push([bg([CX0+1.3,RY+1,LZ-1],[CX1-.6,1.4,LZ+.6],.7,.7,4),[150,112,40]],[bg([CX0+1.3,RY+1,LZ+.6],[CX1-.6,1.4,LZ+2.2],.6,.6,4),[136,100,36]]);
    // one roof girder still hung off its back column, the other end down on the floor; a second fallen flat
    [[[CX0+.4,12.6,COLZ[0]],[CX1-1.2,.5,COLZ[0]+1.6]],[[CX0+1.2,.4,COLZ[1]+.6],[CX1-.8,.5,COLZ[1]-.8]]].forEach(([A,B],k)=>{ const n=8, up=k?[0,.2,2.6]:[0,2.6,0]; for(let i=0;i<=n;i++){ const P=A.map((v,j)=>v+(B[j]-v)*i/n), Q=P.map((v,j)=>v+up[j]); L.push([bg(P,Q,.09,.09,4),[96,90,84]]); if(i<n){ const P2=A.map((v,j)=>v+(B[j]-v)*(i+1)/n); L.push([bg(i%2?Q:P,i%2?P2:P2.map((v,j)=>v+up[j]),.08,.08,4),[88,82,76]]); } } L.push([bg(A,B,.18,.18,4),[104,96,90]],[bg(A.map((v,j)=>v+up[j]),B.map((v,j)=>v+up[j]),.2,.2,4),[104,96,90]]); });
    for(let i=0;i<6;i++){ const xa=CX0+1+i*2.6; L.push([at(GEO2(2.4,.2,1.4),xa,.5+(i%3)*.25,CZ0+2.6+(i%2)*1.6,.2,i,.3),shade([96,92,88],.3)]); } mesh(L); }
  // the tiled eaves sag over the wreck, half their tiles gone
  C.brokenroof({...RF_.hall,y:11.4,h:1.6,sag:1.3,keep:.45,drop:11.4}); C.brokenroof({...RF_.shop,y:7.4,sag:.8,keep:.42,drop:7.4}); C.brokenroof({...RF_.cell,y:4.7,sag:.5,keep:.45,drop:4.7}); C.tilefall(CX1-.5,CX1+2.6,-13,-1,60,C.GREEN_TILE); C.tilefall(-4,10,-1,2,60,C.GREEN_TILE); C.tilefall(-8,-4.6,3.4,10,24,C.GREEN_TILE);
  { const L=[]; bb(L,LX-5.2,LX+5.2,.1,.6,LZ-2.6,LZ+2.6,[50,52,54]); bb(L,LX-5.4,LX+3,.6,1.2,LZ-2.8,LZ+2.8,[60,58,56]); mesh(L); const t=tank(LX,LZ,.1,{y:.9,turret:0,hull:m.rub,dark:m.rub}); t.rotation.z=.08; }
  broken(face('x',OX1),OZ0,OZ1,s=>s>-11&&s<-4.4?0:7-Math.abs(s+4)*.25); broken(face('z',OZ1),OX0,OX1,s=>8-Math.abs(s+10)*.3); broken(flip(face('x',OX0+.4)),OZ0,OZ1,s=>9.4); broken(flip(face('z',OZ0+.4)),OX0,OX1,s=>9); trim(face('z',OZ1),OX0+.2,-11,6.2,.3);
  rubble(OX0+.5,OX1-.5,OZ0+.5,OZ1-.5,3,100,{ember:.1}); rubble(CX0+.5,CX1-.5,CZ0+.5,CZ1-.5,1.6,110,{ember:.08});
  broken(face('x',TX1),TZ0,TZ1,s=>4.6); broken(face('z',TZ1),TX0,TX1,s=>5); H.stack(SKX,SKZ,11,.85,{band:0,q:[104,100,96]}); { const L=[]; L.push([bg([SKX,6.4,SKZ-1],[SKX+1.6,4.2,SKZ-13],.85,.85,12),[110,106,100]]); mesh(L); }
  function GEO2(a,b,c){ return new H.THREE.BoxGeometry(a,b,c); }
},

// 2: low heap; a bent yellow crane girder over the burnt tank is what is left
destroyed2(H){
  const C=CN(H), {m,face,broken,rubble,scorch,tank,mesh,bg,bb}=H;
  scorch(OX0,CX1+2,CZ0,CZ1); rubble(OX0+.4,OX1-.4,OZ0+.4,OZ1-.4,2.2,120); rubble(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,1.4,40); rubble(CX0+.4,CX1-.4,CZ0+.4,CZ1-.4,1.2,120); C.brokenroof({x0:-3,x1:9,z0:-12,z1:-3,y:1.3,h:1.6,run:1.8,over:.9,lift:.9,kind:'skirt',deck:0,cols:C.GREEN_TILE,keep:.55,sag:.9,drop:1.3}); C.tilefall(OX0+1,OX1-1,OZ0+1,OZ1-1,60,C.GREEN_TILE,1.5); C.tilefall(-4,12,-2,2,60,C.GREEN_TILE); C.tilefall(TX0+.5,TX1,TZ0+.5,TZ1,24,C.GREEN_TILE,.9);
  broken(flip(face('x',OX0+.4)),OZ0,OZ1,s=>2.2); broken(flip(face('z',OZ0+.4)),OX0,OX1,s=>1.9);
  const t=tank(LX,LZ,.2,{turret:0,hull:m.rub,dark:m.rub}); t.rotation.z=.04; const L=[]; L.push([bg([CX0+1,.6,LZ-3],[CX1-1,2.6,LZ+1.4],.6,.6,4),[130,100,40]],[bg([CX1-1,2.6,LZ+1.4],[CX1+.4,.4,LZ+2.6],.55,.55,4),[120,92,36]]); bb(L,CX1-.8,CX1,0,4.2,COLZ[1]-.24,COLZ[1]+.24,[88,38,32]); mesh(L);
}});

}
