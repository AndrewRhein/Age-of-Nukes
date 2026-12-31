// Japanese maintenance works (jp-repair), 4 × 4 tiles: the same plan as `repair`. Kept: the tall open service hall and crane bay, the overhead travelling
// crane lifting the turret off a tank raised on a scissor lift (group `trolley`), a truck in for service, the parts racks, the two-storey workshop
// behind and the engine test cell with its tall stack.
// Japanese: the hall is a great black hipped gable roof with a lattice gable to the sun, on dark timber-coloured posts with stone feet and the board
// 整備工場 (maintenance works) hung from its beam; workshop and test cell in charred black boards under thin tiled eaves, with a white upper storey,
// dark red shutters and drink machines; a red and white stack; the tank in two-tone paint.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const CX0=-6, CX1=13, CZ0=-13, CM=-1, CZ1=11, RHI=16.2, RLO=13.6;   // service canopy (CZ0..CM) and open crane bay (CM..CZ1); roof height at the back and at the eave
const COLZ=[-13,-7,-1], RUNZ=[5,11], RY=10.4;                  // canopy column lines, crane bay column lines, crane runway height
const LX=4.2, LZ=5, LY=2.4;                                    // scissor lift: centre and deck height
const BX=LX+.6, HY=7.9;                                       // crane bridge line (x) and the turret's height on the hook
const OX0=-15, OX1=-6, OZ0=-13, OZ1=3, OE=10.5;               // workshop and stores block
const TX0=-15, TX1=-8.4, TZ0=3, TZ1=10.4, TE=6.4, SKX=-12.6, SKZ=7.4, SKH=24;  // engine test cell and its silencer stack
const RF=13.4, TG=RF-.3;                                     // service hall: eave, and the head of the columns

registerBuilding({ id:'jp-repair', name:'Japanese Maintenance Works', role:'Repairs vehicles · 4 × 4 tiles', dist:80, ty:9, seed:211,
// the crane trolley runs slowly along the bridge with the turret on its hook, two metres each way over the hull and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('trolley'); if(g) g.position.x+=2.0*Math.sin(2*Math.PI*t); } },

build(H){
  const C=JP(H), {flip}=C, KU=C.KURO, {STEEL,THREE,add,group,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,hazard,shutter,mesh,GEO,block,pipe,YEL,BLU,RED,c8,drum,cont,wheel,tufts}=H, L0=[], Q0=[];
  const W=C.WHT, DK=[52,60,66], LT=[255,226,160], Yq=[222,160,38], lamp=(F,s,y)=>{ F.bb(L0,s-.4,s+.4,y,y+.3,0,.9,DK); F.bb(Q0,s-.32,s+.32,y-.12,y,.12,.84,LT); };

  // ---------- floor: concrete slab with painted bay lines and a drain ----------
  { const L=[]; for(let i=0;i<8;i++) for(let j=0;j<10;j++) bb(L,CX0+i*(CX1-CX0+.6)/8+.04,CX0+(i+1)*(CX1-CX0+.6)/8-.04,0,.22,CZ0+j*(CZ1-CZ0)/10+.04,CZ0+(j+1)*(CZ1-CZ0)/10-.04,shade([166,164,158],.14)); mesh(L);
    const P=[]; [[LX-6,LX+6,LZ-3.6,LZ-3.45],[LX-6,LX+6,LZ+3.45,LZ+3.6],[LX+5.85,LX+6,LZ-3.6,LZ+3.6]].forEach(([a,b,c,d])=>bb(P,a,b,.22,.25,c,d,YEL)); for(let i=0;i<10;i++) bb(P,CX1+.2,CX1+.5,.05,.26,CZ0+1+i*2.2,CZ0+2+i*2.2,i%2?[26,24,20]:YEL);
    for(let i=0;i<8;i++) bb(P,CX0+1+i*2.1,CX0+2.7+i*2.1,.22,.25,LZ+6.2,LZ+6.5,[40,42,44]); mesh(P); }

  // ---------- service hall: dark posts on stone feet, crane runway on brackets, tie beams, great black roof ----------
  { const L=[]; [CX0+.4,CX1-.4].forEach(x=>COLZ.concat(RUNZ).forEach(z=>{ const h=z>CM?RY+1.4:TG+.2; bb(L,x-.42,x+.42,.4,h,z-.42,z+.42,shade(C.POST,.1)); [3.4,7.4].forEach(y=>bb(L,x-.48,x+.48,y,y+.2,z-.48,z+.48,C.IRON)); bb(L,x-.75,x+.75,0,.6,z-.75,z+.75,C.ISHI[2]);
      const s=x<0?1:-1; bb(L,x,x+s*1.1,RY-1.4,RY-.4,z-.2,z+.2,C.POST); L.push([bg([x,RY-3,z],[x+s*.9,RY-1.4,z],.12,.12,4),STEEL[0]]); }));
    // runway girders along Z with rails
    [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.35,x+.35,RY-.4,RY+.5,CZ0-.3,CZ1+.3,STEEL[1]); bb(L,x-.1,x+.1,RY+.5,RY+.7,CZ0-.3,CZ1+.3,[60,64,66]); }); [CX0+1.3,CX1-1.3].forEach(x=>{ bb(L,x-.4,x+.4,RY+.5,RY+1.4,CZ1-.6,CZ1-.1,[40,40,40]); L.push([bg([x,RY-.6,RUNZ[0]],[x,RY-.6,CZ1],.1,.1,4),STEEL[0]]); [RUNZ[0],CZ1].forEach(z=>L.push([bg([x,RY-.4,z],[x,RY-2.6,z+(z>RUNZ[0]?-2.4:2.4)],.1,.1,4),STEEL[0]])); });
    mesh(L); }
  { const L=[], P=shade(C.POST,.05), x0=CX0-.1, x1=CX1+.1, FX=face('x',CX1+.1), FZ=face('z',CM+.4); COLZ.forEach(z=>bb(L,x0,x1,RF-1.1,RF-.3,z-.32,z+.32,P)); [CX0+.4,CX0+6.5,CX1-6.5,CX1-.4].forEach(x=>bb(L,x-.32,x+.32,RF-.7,RF,CZ0-.2,CM+.4,P)); for(let i=0;i<9;i++){ const z=CZ0+.2+i*1.45; FX.bb(L,z-.12,z+.12,RF-1,RF-.1,0,.3,C.WHT); } for(let i=0;i<13;i++){ const x=CX0+.7+i*1.46; FZ.bb(L,x-.12,x+.12,RF-1,RF-.1,0,.3,C.WHT); } FX.bb(L,CZ0-.3,CM+.5,RF-1.3,RF-1,0,.42,P); FZ.bb(L,x0,x1,RF-1.3,RF-1,0,.42,P);
    [-1,1].forEach(s=>[CX1-.4].forEach(x=>COLZ.forEach(z=>{ const e=z+s*1.8; if(e<CZ0||e>CM) return; L.push([bg([x,RF-3,z],[x,RF-1.2,e],.16,.16,4),P]); }))); mesh(L); block(CX0,CX1,CZ0,CM,RF-.25,RF,m.dark);
    C.tileroof({x0:CX0+.1,x1:CX1-.1,z0:CZ0+.4,z1:CM+.1,y:RF,h:4.7,over:1.1,kind:'irimoya',ax:'x',cols:KU,gable:'lattice',eave:'wood',tw:.88,th:.78}); C.koshiyane((CX0+CX1)/2,(CZ0+CM)/2,RF+4.4,5.4,2.2,{h:1,ax:'x',cols:KU}); C.hsign(FX,(CZ0+CM)/2,RF-2.65,'整備工場',{size:1.95,style:'white',d:.5}); }

  // ---------- the scissor lift and the tank on it, turret off ----------
  { const L=[]; bb(L,LX-5.2,LX+5.2,.22,.6,LZ-2.6,LZ+2.6,[60,64,66]); [-1,1].forEach(s=>{ const z=LZ+s*2.3; for(let k=0;k<2;k++) L.push([bg([LX-4.4+k*.5,.6,z],[LX+4.4-k*.5,LY-.3,z],.16,.16,4),Yq],[bg([LX+4.4-k*.5,.6,z],[LX-4.4+k*.5,LY-.3,z],.16,.16,4),Yq]); L.push([at(cy(.18,.18,4.8,8),LX,(LY+.3)/2,LZ,PI/2),[70,70,70]]); });
    L.push([bg([LX-2.5,.6,LZ],[LX-.6,LY-.4,LZ],.32,.32,10),[200,204,204]],[bg([LX-2.5,.6,LZ],[LX-1.9,1.2,LZ],.42,.42,10),Yq]);
    bb(L,LX-5.4,LX+5.4,LY-.3,LY,LZ-2.8,LZ+2.8,[78,84,88]); for(let i=0;i<14;i++) bb(L,LX-5.4+i*.78,LX-5.0+i*.78,LY-.3,LY+.02,LZ+2.78,LZ+2.86,i%2?[26,24,20]:YEL); [LZ-2.75,LZ+2.75].forEach(z=>[LX-5.3,LX+5.3].forEach(x=>c8(L,x,LY,z,.08,1.1,YEL)));
    mesh(L); C.tank(LX,LZ,0,{y:LY,turret:0}); }

  // a truck in for service under the roof, bonnet up
  H.truck(4.4,-7.2,0,[104,114,76],'tarp');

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

  // ---------- workshop: charred boards, white upper storey with lattice windows, dark red shutter, drink machines ----------
  { const o={x0:OX0+.5,x1:OX1,z0:OZ0+.5,z1:OZ1}, FX=face('x',OX1), FZ=face('z',OZ1); block(o.x0,OX1,o.z0,OZ1,0,OE,m.black); const hs=[-11,-7.2,-3.4,.6].map(s=>C.koshi(FX,s-1.3,s+1.3,7.4,9.2,{warm:.5})), hd=[-11.2,-4.2,0,6.4], dr=[-2.2,.3,0,3], hz=[-13.2,-10.6].map(s=>C.koshi(FZ,s-1,s+1,7.5,9.2,{warm:.5}));
    [[FX,o.z0,OZ1,[...hs,hd,dr]],[FZ,o.x0,OX1,hz],[flip(face('x',o.x0)),o.z0,OZ1,[]],[flip(face('z',o.z0)),o.x0,OX1,[]]].forEach(([F,a,b,h],i)=>{ C.wall(F,a,b,.02,6.7,'yaki',{holes:h}); C.wall(F,a,b,6.7,OE,'plaster',{holes:h}); F.bb(L0,a,b,6.58,6.84,0,.42,W); [a+.2,b-.2].forEach(s=>F.bb(L0,s-.2,s+.2,.05,OE,0,.38,shade(C.POST,.1))); });
    shutter(FX,-10.8,-4.6,.1,5.8,[150,48,40]); hazard(FX,-11.2,-10.8,0,5.9,0,.55,1); hazard(FX,-4.6,-4.2,0,5.9,0,.55,1); FX.bb(L0,-11.4,-4,5.8,6.4,0,.9,shade(C.POST,.1)); C.shoji(FX,-2,.1,.1,2.8,{n:2}); C.hisashi(FX,-2.6,2.9,3.1,1.3,{cols:KU,tw:.55,th:.5}); C.vending(FX,1.6,2); lamp(FX,-12.1,4.6);
    const y=C.tileroof({...o,x0:o.x0+.3,z0:o.z0+.2,y:OE,h:.95,run:.9,over:.8,kind:'skirt',cols:KU,tw:.82,th:.68}).top; C.watertank(-12.2,y,.2,{w:2.8,d:2.4,h:1.9,leg:1.5}); C.acroof(-12.4,y,-7.6,5,{k:1.4}); C.acroof(-10,y,-7.6,5,{k:1.4}); }

  // ---------- engine test cell in boards, red and white stack on a white silencer ----------
  { const o={x0:TX0+.5,x1:TX1,z0:TZ0,z1:TZ1-.3}, FX=face('x',TX1), FZ=face('z',o.z1), L=[]; block(o.x0,o.x1,o.z0,o.z1,0,TE,m.black); C.wall(FX,TZ0,o.z1,.02,TE,'yaki',{holes:[[TZ0+1.1,TZ1-1.1,0,5.1]]}); shutter(FX,TZ0+1.6,TZ1-1.6,.1,4.6,[196,202,202]); hazard(FX,TZ0+1.1,TZ0+1.6,0,4.7,0,.5,1); hazard(FX,TZ1-1.6,TZ1-1.1,0,4.7,0,.5,1); FX.bb(L,TZ0+.9,TZ1-.9,4.6,5.1,0,.7,shade(C.POST,.1));
    C.wall(FZ,o.x0,o.x1,.02,TE,'yaki',{holes:[[TX0+1.4,TX0+5.2,2.2,5]]}); FZ.bx(TX0+1.4,TX0+5.2,2.2,5,0,.1,m.black); for(let i=0;i<5;i++) FZ.bb(L,TX0+1.4,TX0+5.2,2.3+i*.55,2.6+i*.55,.1,.45,[196,202,202]); C.wall(flip(face('x',o.x0)),o.z0,o.z1,.02,TE,'yaki',{}); [[FX,TZ0+.2],[FX,o.z1-.2],[FZ,o.x0+.2],[FZ,o.x1-.2]].forEach(([F,s])=>F.bb(L,s-.2,s+.2,.05,TE,0,.38,shade(C.POST,.1)));
    const y=C.tileroof({...o,x0:o.x0+.3,z0:o.z0+.6,y:TE,h:.8,run:.75,over:.75,kind:'skirt',cols:KU,tw:.72,th:.6}).top; for(let j=0;j<3;j++) L.push([at(cy(1.5,1.5,1.0,16),SKX,y+.5+j*1.05,SKZ),shade(C.PANEL[0],.08)]); C.rwstack(SKX,SKZ,SKH,.95,{y0:y+3.1,bands:5,bh:2.3}); bb(L,SKX-.2,SKX+.2,y,SKH-6,SKZ+1.2,SKZ+1.5,[150,156,158]); [12,16].forEach(yy=>bb(L,SKX-.2,SKX+.2,yy,yy+.3,SKZ+.7,SKZ+1.3,[150,156,158])); pipe(L,[[TX1-1.4,y+.1,TZ0+1.8],[TX1-1.4,y+1.4,TZ0+1.8],[SKX+1.3,y+1.4,SKZ-.6]],.36,[206,212,212]); mesh(L); }

  // ---------- parts racking along the back of the canopy, tool containers, props ----------
  { const P=[],z0=CZ0+.6,z1=CZ0+2.0; for(let i=0;i<5;i++){ const xa=-4.6+i*3.4,xb=xa+3.2; [xa,xb].forEach(x=>[z0,z1].forEach(z=>bb(P,x-.07,x+.07,.22,5.6,z-.07,z+.07,[70,78,84]))); [1.6,3.4,5.4].forEach(y=>[z0,z1].forEach(z=>bb(P,xa,xb,y,y+.16,z-.06,z+.06,[214,110,40])));
      [.22,1.76,3.56].forEach((y,k)=>{ const kind=(i+k)%3; if(kind===0) bb(P,xa+.3,xb-.3,y,y+1.1,z0+.15,z1-.15,shade([150,122,84],.25)); else if(kind===1) for(let w=0;w<3;w++) P.push([at(cy(.55,.55,.3,12),xa+.7+w*.9,y+.6,(z0+z1)/2,PI/2),[34,32,30]]); else for(let w=0;w<4;w++) bb(P,xa+.25+w*.7,xa+.85+w*.7,y,y+.9,z0+.2,z1-.2,shade(pick([[86,112,66],[60,96,130],[150,150,146]]),.2)); }); }
    // track links stacked on the apron, road wheels, drums, a tool trolley
    for(let k=0;k<4;k++) bb(P,CX1+.9,CX1+3.0,.0+k*.28,.24+k*.28,CZ0+1,CZ0+3.6,shade([60,58,56],.2)); wheel(P,CX1+1.7,CZ1-1.2,4); wheel(P,CX1+1.6,CZ1-3.2,2); [[CX1+1.4,LZ-3.2,BLU],[CX1+2.4,LZ-3.6,RED],[CX1+1.5,LZ-4.4,BLU]].forEach(q=>drum(P,...q));
    bb(P,CX1-2.6,CX1-1.2,.22,1.3,LZ+3.9,LZ+4.8,[198,48,34]); bb(P,CX1-2.7,CX1-1.1,1.3,1.4,LZ+3.85,LZ+4.85,[40,40,40]); mesh(P);
    cont(-3.7,.22,6.4,[214,216,212],1); cont(-3.7,.22,-6.6,[150,48,40],1);
    tufts([[OX0-.4,OZ0-.6],[CX1+1,CZ0-.4],[TX0-.4,TZ1+.4],[CX1+2.8,CZ1+.2]]); }
  mesh(L0); mesh(Q0,m.sign);
}});
}
