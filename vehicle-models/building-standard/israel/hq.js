// Israeli headquarters (il-hq), 5 × 5 tiles: the same plan as `hq`. Kept: tall command tower with the glazed operations floor and an antenna mast,
// four-storey staff wing with a raised pavilion, entrance hall in front of it, dishes and radome on the signals wing, vehicle wing with two bays,
// forecourt with the flag, path, booth and boom.
// Israeli: rough golden Jerusalem stone with arches on the lower two floors, a deep frame of pale concrete cells above it, flat roofs with rows of
// solar water heaters, a pavilion in stone with tall concrete fins and the board מטה (headquarters), an arcade as the entrance, a pale
// tower of smooth stone with white fins and a round-cornered lookout under white sun-shade rings, concrete T-walls at the forecourt edge.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-23.3, MX1=-6, MZ0=-22.8, MZ1=22.6, MH=17.6;         // main staff wing
const MF=[4.4,8.8,13.2,MH], FR0=9.2, FR1=17.1, EG=.85;         // its floors; concrete frame from, to, depth
const RX0=-6, RX1=8.5, RZ0=-22.8, RZ1=-10, RH=13.2;            // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=22.8, GH=9.2;                // vehicle wing
const TX0=8.5, TX1=17.5, TZ0=-20.5, TZ1=-11.5, TS=31;          // tower shaft
const BX0=6.5, BX1=20, BZ0=-23, BZ1=-9, BH=6.2;                // tower plinth
const OX0=6, OX1=20, OZ0=-23, OZ1=-9, OY0=33, OY1=39.6;        // operations floor
const KH=43.4, MAX=12.2, MAZ=-16.4, MTOP=62;                   // equipment house on top, antenna mast
const VZ0=-7, VZ1=7, VX1=-5.1, VH=22;                          // raised central pavilion of the main wing
const EX=1.0, EZ=5.9, EH=8.2, ED=1.2;                          // entrance hall: front of the hall, half width, height, depth of the arcade
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt
const main={x0:MX0,x1:MX1,z0:MZ0,z1:MZ1}, pav={x0:MX0+.4,x1:VX1,z0:VZ0,z1:VZ1}, sig={x0:RX0,x1:RX1,z0:RZ0,z1:RZ1}, veh={x0:GX0,x1:GX1,z0:GZ0,z1:GZ1}, pli={x0:BX0,x1:BX1,z0:BZ0,z1:BZ1};
const shaft={x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,r:1.5}, ops={x0:OX0+.8,x1:OX1-.8,z0:OZ0+.8,z1:OZ1-.8,r:4}, kio={x0:9.4,x1:15.2,z0:-19.2,z1:-13.6,r:1.2};
const RF={ main:{kind:'flat',...main,y:MH,over:1.0,p:1.05,ax:'z'}, pav:{kind:'flat',...pav,y:VH,over:.45,p:1.1}, sig:{kind:'flat',...sig,y:RH,over:.95,p:1.0}, veh:{kind:'flat',...veh,y:GH,over:.4,p:.95}, ops:{kind:'flat',...ops,y:OY1,over:1.15,p:1.0} };
const DK=[52,60,66], LT=[255,226,160];
const hall={x0:MX1-.5,x1:EX,z0:-EZ,z1:EZ};

const kit=H=>{
  const C=IL(H), {flip}=C, {m,bb,bx,shade,pick,face,glaze,mesh,block,at,cy,GEO}=H;
  // one front: arches, stone windows above them, then the concrete frame. bays n; glass 0 = openings only
  const front=(F,a,b,n,{top=MH,skip=[],far=0,glass=1,upper=1,nx}={})=>{ const S=C.spread(a+.3,b-.3,n), ok=(s,y)=>!skip.some(([p,q,u,v])=>s+1.2>p&&s-1.2<q&&y>u&&y<v), A=S.filter(s=>ok(s,1)).map(s=>[s,.85]), W=S.filter(s=>ok(s,6.7)).map(s=>[s,6.65]), h1=[...skip,...C.archholes(A,2.0,3.1),...C.holes(W,1.6,2.3)], t=Math.min(FR0-.35,top);
    if(far) C.windows(F,A.map(([s])=>[s,2.3]),1.7,2.2,{style:'plain'}); else C.archwins(F,A,2.0,3.1,{glass,warm:.2}); if(glass) C.windows(F,W,1.6,2.3,{style:far?'plain':'stone'}); C.wall(F,a,b,.02,t,'stone',{k:1.15,holes:h1});
    if(top<FR0) return; C.stringcourse(F,a,b,FR0-.17,{h:.34,d:.5}); if(upper) C.eggcrate(F,a,b,FR0,Math.min(FR1,top-.5),{nx:nx||Math.round((b-a)/2.75),ny:top>14?2:1,d:far?.4:EG,t:.34,glass}); C.wall(F,a,b,Math.min(FR1,top-.5),top,'conc',{}); };
  const cornerpost=(L,x,z,i,j,y0,y1)=>{ for(let y=y0;y<y1-.1;y+=1.9) bb(L,Math.min(x-.1*i,x+EG*i),Math.max(x-.1*i,x+EG*i),y+.015,Math.min(y1,y+1.9)-.015,Math.min(z-.1*j,z+EG*j),Math.max(z-.1*j,z+EG*j),shade(pick(C.BETON),.1)); };
  // entrance: three deep stone arches, sun roof, steps
  const entrance=(done=1)=>{ block(hall.x0,EX,-EZ,EZ,0,EH,m.slab); const F=face('x',EX); C.arcade(F,-EZ,EZ,3,.45,EH-.45,{d:ED,pier:1.05,ah:5.9,back:done?'glass':'dark',warm:.5}); block(EX,EX+ED+.5,-EZ-.2,EZ+.2,0,.45,m.slab); [face('z',EZ),flip(face('z',-EZ))].forEach(G=>C.wall(G,VX1,EX+ED,.02,EH,'stone',{k:1.1})); H.stairs(face('x',EX+ED+.5),-4.6,4.6,0,2,.22,.7,C.JERP[1]); if(done) C.flatroof({x0:VX1,x1:EX+ED,z0:-EZ,z1:EZ,y:EH,over:.45,p:.75,bh:.36}); };
  // tower: stone plinth, concrete shaft with fins and window strips, growing slabs
  const plinth=(glass=1)=>{ const P=[-20.2,-16,-11.8].map(s=>[s,.7]), PZ=[9.4,13.3,17.2].map(s=>[s,.7]); C.box(pli,.02,BH,'stone',{k:1.15,hx:C.archholes(P,2.6,4.2),hz:C.archholes(PZ,2.6,4.2)}); C.archwins(face('x',BX1),P,2.6,4.2,{glass,warm:.35,nx:3}); C.archwins(face('z',BZ1),PZ,2.6,4.2,{glass,warm:.3,nx:3}); };
  const tower=(glass=1)=>{ const hs=[],SF=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]]; SF.forEach(([F,a,b],i)=>{ const c=(a+b)/2,y0=BH+1.6,y1=TS-.4,W=[c-2,c,c+2],h=W.map(s=>[s-.5,s+.5,y0-.05,y1+.05]); W.forEach(s=>{ if(glass) glaze(F,s-.48,s+.48,y0,y1,1,11,{warm:.12,fr:0}); else F.bx(s-.48,s+.48,y0,y1,0,.05,m.black); }); hs.push(h); C.fins(F,c-3,c+3,BH+.9,TS+1.4,{step:2,d:.42,w:.4,cut:2.6,q:C.WHITEB}); const L=[]; for(let k=1;k<6;k++) W.forEach(s=>F.bb(L,s-.78,s+.78,y0+(y1-y0)*k/6-.28,y0+(y1-y0)*k/6+.28,.05,.3,shade(C.JERP[k%3],.1))); mesh(L); }); C.box(shaft,BH,TS+1.2,'smooth',{hx:hs[0],hz:hs[1],hX:hs[2],hZ:hs[3]});
    [[.75,TS+.9,TS+1.35,2],[1.45,TS+1.35,TS+1.8,2.8],[2.2,TS+1.8,OY0+.1,3.6]].forEach(([g,a,b,r])=>{ C.solid({...shaft,x0:TX0-g,x1:TX1+g,z0:TZ0-g,z1:TZ1+g,r},a,b,m.slab); C.ring({...shaft,x0:TX0-g,x1:TX1+g,z0:TZ0-g,z1:TZ1+g,r},(a+b)/2,{h:b-a-.04,d:.06,q:C.BETON[2]}); }); };
  const mast=()=>{ const A=[],{bg,lattice,add,THREE}=H; lattice(A,[MAX,KH,MAZ],[MAX,MTOP-4,MAZ],[1,0,0],[0,0,1],.65,[214,220,222],.11); A.push([bg([MAX,MTOP-4,MAZ],[MAX,MTOP,MAZ],.14,.08,6),[214,220,222]]);
    [50,55.5].forEach((y,k)=>{ const r=2.6-k; A.push([bg([MAX-r,y,MAZ],[MAX+r,y,MAZ],.08,.08,4),[200,204,206]],[bg([MAX,y,MAZ-r],[MAX,y,MAZ+r],.08,.08,4),[200,204,206]]); [[-r,0],[r,0],[0,-r],[0,r]].forEach(([a,b])=>A.push([bg([MAX+a,y-1.6,MAZ+b],[MAX+a,y+.4,MAZ+b],.06,.06,5),[200,204,206]])); }); mesh(A); bx(MAX-.78,MAX+.78,47,47.6,MAZ-.78,MAZ+.78,m.team); add(new THREE.SphereGeometry(.32,8,6),m.flame,MAX,MTOP+.2,MAZ); };
  return {C,flip,front,cornerpost,entrance,plinth,tower,mast};
};

registerBuilding({ id:'il-hq', name:'Israeli Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const T=kit(H), {C,flip}=T, {add,m,cy,at,bg,bb,bx,shade,face,glaze,hazard,unit,mesh,GEO,block,dome,dishAt,bigdoor,flag,BLU,c8,drum,tufts}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- main staff wing: golden stone with arches below, concrete cells above, rows of water heaters on the roof ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1);
    T.front(FX,MZ0,VZ0,4,{nx:6}); T.front(FX,VZ1,MZ1,4,{nx:6}); T.front(FZ,MX0,MX1,5,{skip:[[-16,-13,0,4.4]]}); T.front(flip(face('x',MX0)),MZ0,MZ1,11,{far:1}); T.front(flip(face('z',MZ0)),MX0,MX1,4,{far:1});
    T.cornerpost(L,MX1,MZ1,1,1,FR0-.2,FR1+.2); T.cornerpost(L,MX0,MZ1,-1,1,FR0-.2,FR1+.2);
    const y=C.seamroof(RF.main).top; C.solar(-9.6,15.4,y,{n:4,k:1.55}); C.solar(-15.4,15.4,y,{n:4,k:1.55}); C.solar(-20.6,-14,y,{n:3,k:1.55}); C.coolers(-20.6,12,y,{n:3,k:1.35}); C.coolers(-20.8,19,y,{n:2,k:1.35}); C.aerials(-21.8,-20.4,y,{n:3,h:5.5,ax:'x'});
    dishAt(-11.6,y+.1,-17.6,2.5,-2.0,-.7); dishAt(-11.4,y+.1,-12,1.9,-2.2,-.6);
    C.doors(FZ,-14.5,1.9,3.2); C.brow(FZ,-16,-13,3.7,{d:1.5,cols:C.BETON}); [-17.6,-10.6].forEach(x=>lampAt(FZ,x,4.5)); lampAt(FX,8.6,4.5); C.downpipe(FZ,[MX0+1.1],.1,8.6); }

  // ---------- central pavilion: one storey higher, stone, tall concrete fins and the name board ----------
  { block(pav.x0,VX1,VZ0,VZ1,0,VH,m.slab); const FX=face('x',VX1), hs=[[-5.4,5.4,EH-1,15.9]];
    glaze(FX,-5.3,5.3,EH,15.8,8,4,{warm:.22,fr:0}); C.fins(FX,-5.4,5.4,EH,16.1,{step:1.35,d:1.05,w:.34,cut:2.6}); { const K=[]; [11.0,13.4].forEach(y=>FX.bb(K,-5.3,5.3,y-.3,y+.3,.1,.5,shade(C.BETON[1],.05))); FX.bb(K,-5.9,5.9,15.9,16.3,0,1.35,C.BETON[2]); mesh(K); }
    C.wall(FX,VZ0,VZ1,.02,VH,'stone',{k:1.2,holes:hs}); [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>{ C.wall(F,pav.x0,VX1,MH,VH,'stone',{k:1.2}); C.wall(F,MX1,VX1,.02,MH,'stone',{k:1.2}); }); C.wall(flip(face('x',pav.x0)),VZ0,VZ1,MH,VH,'stone',{k:1.2});
    C.hsign(FX,0,19.2,'מטה',{size:2.5,pad:.9}); const y=C.seamroof(RF.pav).top; C.solar(-9.2,0,y,{n:4,k:1.5}); unit(-18.6,y,-2.6,3.2,1.5,4.4,2); C.coolers(-14.2,0,y,{n:3,k:1.3}); C.aerials(-19.5,4.6,y,{n:3,h:5,ax:'x'}); }
  T.entrance();

  // ---------- signals wing: three storeys, big dish and radome on the roof ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); T.front(face('z',RZ1),RX0,RX1,4,{top:RH,nx:5}); T.front(flip(face('z',RZ0)),RX0,RX1,4,{top:RH,far:1});
    const y=C.seamroof(RF.sig).top; dishAt(2.6,y+.1,-16.6,3.6,-1.9,-.75); block(1,4.2,-18.2,-15,y,y+1.3,m.steel); C.dome(-2.9,-17.4,y,2.3,{h:2.5,drum:1.1,n:18}); C.coolers(-3.6,-12.4,y,{n:2,ax:'x',k:1.3}); [-1,5].forEach(x=>lampAt(face('z',RZ1),x,4.5)); }

  // ---------- command tower ----------
  { T.plinth(); C.flatroof({...pli,y:BH,over:.35,p:.8,bh:.36,cols:C.JERP}); lampAt(face('x',BX1),-14,5.4); lampAt(face('x',BX1),-18.1,5.4); T.tower();
    // operations floor: two glazed tiers with round corners, white sun-shade rings, flat roof
    C.solid(ops,OY0,OY1,m.black); C.solid(ops,OY0,OY0+.45,m.white,.95); C.glassband(ops,OY0+.5,OY0+3.7,{rows:2,warm:.24,core:0,post:3}); C.glassband(ops,OY0+4.5,OY1-.1,{rows:1,warm:.12,core:0,post:3}); [[OY0+4.1,.7,1.0],[OY0+.2,.5,1.02]].forEach(([y,h,d])=>C.ring(ops,y,{h,d,q:C.WHITEB[2]}));
    { const R=[],S=C.segs(ops,.92,1.6); [.55,1.05].forEach(h=>C.strip(R,S,OY0+.45+h-.05,OY0+.45+h+.05,-.05,.05,[200,206,208],{v:0,gap:0})); S.forEach(s=>bb(R,s.a[0]-.05,s.a[0]+.05,OY0+.4,OY0+1.5,s.a[1]-.05,s.a[1]+.05,[200,206,208])); mesh(R); }
    const y=C.seamroof(RF.ops).top; C.box(kio,y,KH,'conc',{len:1.5,h:1,hx:[[-17.4,-15.6,y,y+2.3]]}); face('x',kio.x1).bb(L,-17.3,-15.7,y,y+2.2,.05,.2,C.GREENDK); C.flatroof({...kio,y:KH-.1,over:.2,p:.35,band:0,t:1.6});
    C.solar(12.6,-11.6,y,{n:2,ax:'x',k:1.35}); C.dome(17,-20,y,1.7,{h:1.9,drum:.9,n:14}); dishAt(8.9,y+.1,-20.4,1.6,-2.1,-.5); C.coolers(17.3,-13.4,y,{n:2,k:1.15}); [[18.4,-16.6],[7.4,-14]].forEach(([x,z])=>L.push([bg([x,y,z],[x,y+6,z],.08,.04,5),[96,102,106]])); T.mast();
    // caged ladder up the shaft's sunlit face
    const SX=face('x',TX1); for(let q=BH+1;q<OY0-.6;q+=.55) SX.bb(L,-12.95,-12.25,q,q+.09,.4,.52,DK); [-13,-12.24].forEach(s=>SX.bb(L,s,s+.1,BH+.6,OY0-.4,.38,.54,DK)); }

  // ---------- vehicle wing: two bays on the sunlit end, a long shaded window band under a concrete brow ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    bigdoor(FX,12.6,16.4,4.4,[96,128,112]); { const a=17.6,b=21.4,h=4.4; FX.bx(a,b,.05,h,-.6,.05,m.black); FX.bx(a,b,h-.9,h,0,.3,m.dark); hazard(FX,a-.6,a,0,h+.1,0,.6,1); hazard(FX,b,b+.6,0,h+.1,0,.6,1); FX.bx(a-.9,b+.9,h,h+.65,0,.95,m.steel); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); }
    H.truck(GX1+1.4,19.5,0,[150,142,112],'tarp'); const e=C.eggcrate(FX,GZ0+.6,GZ1-.6,5.9,8.6,{nx:4,ny:1,d:.8,sill:.2}); C.wall(FX,GZ0,GZ1,.02,GH,'stone',{k:1.15,holes:[[11.9,22.1,0,5.2],e]});
    { const A=C.spread(GX0+.6,GX1-.4,5).map(s=>[s,.9]), g=C.eggcrate(FZ,GX0+.4,GX1-.4,5.6,8.6,{nx:7,ny:1,d:.8,sill:.2}); C.archwins(FZ,A,2.0,3.2,{}); C.wall(FZ,GX0,GX1,.02,GH,'stone',{k:1.15,holes:[g,...C.archholes(A,2.0,3.2)]}); C.wall(flip(face('z',GZ0)),GX0,GX1,.02,GH,'stone',{k:1.15}); }
    const y=C.seamroof(RF.veh).top; C.solar(8.6,17,y,{n:3,k:1.5}); C.solar(3,17,y,{n:3,k:1.5}); C.coolers(-2.6,16.6,y,{n:3,k:1.35}); C.downpipe(FX,[GZ1-.4],.1,GH-.6); lampAt(FZ,2,4.7); lampAt(FZ,9.4,4.7);
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12.2+j*2.5+.03,12.2+(j+1)*2.5-.03,shade([168,162,148],.2)); mesh(S); } }

  // ---------- forecourt: path, flag mast, booth and boom, T-walls ----------
  { const S=[]; for(let i=0;i<11;i++) for(let j=0;j<2;j++) bb(S,EX+3.4+i*1.5+.03,EX+3.4+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade([196,178,140],.16));
    [[-8.4,-3.2],[3.4,9.4]].forEach(([a,b])=>{ bb(S,EX+4,20.6,0,.3,a,a+.25,[206,188,148]); bb(S,EX+4,20.6,0,.3,b-.25,b,[206,188,148]); });
    for(let x=EX+4.6;x<19;x+=3) [-2.6,2.6].forEach(z=>{ c8(S,x,0,z,.16,.9,[60,64,66]); c8(S,x,.85,z,.2,.1,[230,180,60]); });
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.JERP[1]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,C.JER[1]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    C.gatehouse(face('x',22.9),-5.2,2.7,2.7,3.0,{boomlen:5.6,side:1}); C.twall(22.9,3.4,22.9,9.6,{h:2.5}); }
  { const P=[]; drum(P,22.4,-8.8,[150,142,112]); drum(P,21.2,-8.2,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-23.4,23.8],[23,22.6],[23.4,-22.8],[-6.6,-23.4],[6.5,10.4]]);
},

// 1: slabs, first courses of stone, the tower's core, first concrete columns, bars and stone on site
build1(H){
  const T=kit(H), {C}=T, {m,block,face,siteboard,mesh,bb,shade,pick,YEL}=H;
  [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab)); block(MX1,EX+ED+.5,-EZ,EZ,0,.4,m.slab);
  C.box({...shaft,x0:TX0+1,x1:TX1-1,z0:TZ0+1,z1:TZ1-1},.5,8.4,'conc'); { const L=[]; bb(L,TX0+.6,TX1-.6,8.4,9.2,TZ0+.6,TZ1-.6,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX0+.6+i*2.3,TX0+.75+i*2.3,8.4,9.2,TZ1-.7,TZ1-.5,[60,60,60]); mesh(L); }
  C.cframe({x0:MX0+.4,x1:MX1-.4,z0:MZ0+.4,z1:MZ1-.4},[4.4],{y0:.5,nz:9,upto:.72}); C.cframe({x0:GX0+.4,x1:GX1-.4,z0:GZ0+.4,z1:GZ1-.4},[4.6],{y0:.5,upto:.6});
  const w=(F,a,b,h)=>{ C.wall(F,a,b,.02,h,'stone',{k:1.15}); }; w(face('x',BX1),BZ0,BZ1,2.5); w(face('z',BZ1),BX0,BX1,1.7); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,1.65,m.slab); w(face('z',MZ1),MX0,MX1,1.7); block(MX0+.3,MX1-.05,MZ1-.7,MZ1-.02,.4,1.65,m.slab); w(face('x',GX1),GZ0,GZ1,.85);
  const L=[]; for(let k=0;k<4;k++) for(let i=0;i<7;i++) bb(L,6+i*.24,6.1+i*.24,.3+k*.2,.42+k*.2,-4.6,1.6,shade(C.REBAR,.3)); [-3.6,.6].forEach(z=>bb(L,5.8,7.9,0,.3,z-.15,z+.15,[150,116,74])); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,6+i*1.5,7.3+i*1.5,.1+k*.62,.66+k*.62,3.6+j*1.3,4.75+j*1.3,shade(pick(C.JER),.14));
  [[MX1-.2,MZ1-.2],[RX1,RZ1],[GX1,GZ0]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,1.9,z-.12,z+.12,YEL)); mesh(L); siteboard(20.6,2,0);
},

// 2: concrete skeletons of every wing with boards and starter bars, stone climbing the ground floor, tower core with its yellow form, crane
build2(H){
  const T=kit(H), {C}=T, {m,block,face,siteboard,scaffold,mesh,bb,bg,shade,lattice,add,cy}=H;
  [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab)); block(MX1,EX+ED+.5,-EZ,EZ,0,.45,m.slab);
  C.box({...shaft,x0:TX0+1,x1:TX1-1,z0:TZ0+1,z1:TZ1-1},.5,27,'conc'); { const L=[]; bb(L,TX0+.4,TX1-.4,27,30.2,TZ0+.4,TZ1-.4,[222,160,38]); bb(L,TX0+.2,TX1-.2,26.6,27,TZ0+.2,TZ1-.2,[60,64,66]); for(let i=0;i<5;i++) [TZ0+.3,TZ1-.3].forEach(z=>bb(L,TX0+.4+i*1.95,TX0+.6+i*1.95,27,30.4,z-.12,z+.12,[60,60,60])); mesh(L); }
  const inn=(o,g=.35)=>({x0:o.x0+g,x1:o.x1-g,z0:o.z0+g,z1:o.z1-g}); C.cframe(inn(main),MF.slice(0,3),{y0:.4,nz:10,nx:4}); C.cframe(inn(main),[13.2,MH-.4],{y0:13.2,nz:10,nx:4,slabs:0}); C.roofframe({...RF.main,part:.3,over:.5}); C.cframe({...inn(pav),z0:VZ0,z1:VZ1},[MH,VH],{y0:MH,nz:3,nx:4,slabs:0}); C.roofframe({...RF.pav,part:.5});
  C.cframe(inn(sig),[4.4,8.8],{y0:.4}); C.cframe(inn(sig),[RH-.4],{y0:8.8,slabs:0}); C.roofframe({...RF.sig,over:.4}); C.cframe(inn(veh),[4.7,GH-.4],{y0:.4,slabs:0}); C.roofframe({...RF.veh,part:.4}); C.cframe(inn(pli),[BH],{y0:.4});
  // stone going up round the ground floors, arches turned but empty
  [[face('x',MX1),VZ1,MZ1,4],[face('z',MZ1),MX0,MX1,5],[face('z',RZ1),RX0,RX1,4]].forEach(([F,a,b,n])=>{ const A=C.spread(a+.3,b-.3,n).map(s=>[s,.85]); C.archwins(F,A,2,3.1,{glass:0}); C.wall(F,a,b,.02,4.3,'stone',{k:1.15,holes:C.archholes(A,2,3.1)}); }); C.wall(face('x',BX1),BZ0,BZ1,.02,3.4,'stone',{k:1.15}); C.wall(face('z',BZ1),BX0,BX1,.02,3.4,'stone',{k:1.15}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,3.2,m.slab); block(MX0+.5,MX1-.05,MZ1-.6,MZ1-.04,.4,4.2,m.slab); block(MX1-.6,MX1-.04,VZ1,MZ1-.05,.4,4.2,m.slab); C.wall(face('x',GX1),GZ0,GZ1,.02,2.2,'stone',{k:1.15,holes:[[12.6,16.4,0,3],[17.6,21.4,0,3]]});
  { const F=face('x',EX); block(EX-.6,EX,-EZ,EZ,.4,4.6,m.slab); C.arcade(F,-EZ,EZ,3,.45,6.4,{d:ED,pier:1.05,ah:5.9,back:'dark'}); }
  scaffold(face('z',GZ1),GX0+.3,GX1-.3,GH-1);
  { const K=[],X=4.6,Z=-6.4,top=36; lattice(K,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(K,[X-5,top+1,Z],[X+15,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(K,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[140,138,130]); bb(K,X-5.6,X-3.4,top-.6,top+1.6,Z-1,Z+1,[176,174,166]); bb(K,X+.6,X+2,top-1.6,top+.2,Z-1.6,Z-.4,[222,160,38]);
    const hx=X+13; K.push([bg([hx,top+.4,Z],[hx,20,Z],.06,.06,4),[40,40,40]]); for(let k=0;k<3;k++) bb(K,hx-1.6,hx+1.6,18.4+k*.75,19.1+k*.75,Z-1.1,Z+1.1,shade(C.JER[k],.1)); mesh(K); add(cy(.25,.25,.4,8),m.team,X,top+2.1,Z); add(cy(.12,.12,.6,6),m.steel,X,top+1.6,Z); }
  siteboard(20.6,2,0);
},

// 3: wings faced and roofed except one half of the forecourt front, pavilion fins without glass or name, lookout as bare concrete, no mast, no roof gear
build3(H){
  const T=kit(H), {C,flip}=T, {m,block,face,siteboard,scaffold,mesh,bb,shade,pick}=H, L=[];
  block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1); T.front(FX,MZ0,VZ0,4,{nx:6}); T.front(face('z',MZ1),MX0,MX1,5); T.front(FX,VZ1,MZ1,4,{glass:0,upper:0}); FX.bx(VZ1,MZ1,FR0,FR1,-.02,.04,m.black); C.eggcrate(FX,VZ1,MZ1,FR0,13,{nx:6,ny:1,d:EG,t:.34,glass:0}); T.cornerpost(L,MX1,MZ1,1,1,FR0-.2,FR1+.2); T.cornerpost(L,MX0,MZ1,-1,1,FR0-.2,FR1+.2); scaffold(FX,GZ0+.4,MZ1-.4,MH-1,.9); C.seamroof(RF.main); C.solar(-9.6,15.4,MH+.14,{n:2,k:1.55});
  block(pav.x0,VX1,VZ0,VZ1,0,VH,m.slab); { const F=face('x',VX1); F.bx(-5.3,5.3,EH,15.8,0,.05,m.black); C.fins(F,-5.4,5.4,EH,16.1,{step:1.35,d:1.05,w:.34,cut:2.6}); C.wall(F,VZ0,VZ1,.02,18.4,'stone',{k:1.2,holes:[[-5.4,5.4,EH-1,15.9]]}); C.wall(F,VZ0,VZ1,18.4,VH,C.BLOCK,{len:1.1,h:.6}); C.wall(face('z',VZ1),pav.x0,VX1,MH,VH,'stone',{k:1.2}); C.wall(face('z',VZ1),MX1,VX1,.02,MH,'stone',{k:1.2}); } C.roofframe({...RF.pav,part:.55});
  T.entrance(0); C.roofframe({kind:'flat',x0:VX1,x1:EX+ED,z0:-EZ,z1:EZ,y:EH+.4,over:.45,p:.75,ax:'z',prop:.4});
  block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); T.front(face('z',RZ1),RX0,RX1,4,{top:RH,nx:5}); C.seamroof(RF.sig);
  block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); { const F=face('x',GX1),D=[[12.6,16.4,0,4.4],[17.6,21.4,0,4.4]]; D.forEach(([a,b,,h])=>F.bx(a,b,.05,h,-.1,.05,m.black)); const e=C.eggcrate(F,GZ0+.6,GZ1-.6,5.9,8.6,{nx:4,ny:1,d:.8,sill:.2,glass:0}); F.bx(e[0],e[1],e[2],e[3],-.1,.05,m.black); C.wall(F,GZ0,GZ1,.02,GH,'stone',{k:1.15,holes:[...D,e]}); const G=face('z',GZ1),A=C.spread(GX0+.6,GX1-.4,5).map(s=>[s,.9]),g=C.eggcrate(G,GX0+.4,GX1-.4,5.6,8.6,{nx:7,ny:1,d:.8,sill:.2}); C.archwins(G,A,2,3.2,{}); C.wall(G,GX0,GX1,.02,GH,'stone',{k:1.15,holes:[g,...C.archholes(A,2,3.2)]}); } C.seamroof(RF.veh);
  T.plinth(); C.flatroof({...pli,y:BH,over:.35,p:.8,band:0,cols:C.JERP}); T.tower();
  C.solid(ops,OY0,OY0+.45,m.white,.95); C.ring(ops,OY0+.2,{h:.5,d:1.02,q:C.WHITEB[2]}); { const S=C.segs(ops,-.3,2.4); S.forEach(s=>bb(L,s.a[0]-.24,s.a[0]+.24,OY0+.4,OY1-.3,s.a[1]-.24,s.a[1]+.24,shade(pick(C.BETON),.1))); C.solid({...kio},OY0+.4,OY1-.3,m.slab); C.ring(ops,OY0+4.1,{h:.5,d:.3,q:C.BETON[2]}); } C.roofframe({...RF.ops,part:.5,prop:2.2});
  mesh(L); siteboard(20.6,2,0);
},

// hit: stone walls torn, concrete frames broken, roof slabs down in pieces, the tower snapped below the lookout, whose round roof and mast lie across the forecourt
destroyed1(H){
  const T=kit(H), {C}=T, {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,GEO,shade,pick,J,add}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), L=[];
  scorch(MX0,23,MZ0,MZ1); [main,sig,pli,veh].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,.5,m.slab));
  const hx=s=>Math.abs(s)<EZ?3:s<0?13-Math.abs(s+13)*.3:12.5-Math.abs(s-15)*.3, hz=s=>12.6-Math.abs(s+15)*.35, FX=face('x',MX1), FZ=face('z',MZ1);
  // walls with the arches still standing in them, black window holes
  const torn=(F,a,b,n,hf)=>{ const S=C.spread(a+.3,b-.3,n),A=S.filter(s=>hf(s)>4.6).map(s=>[s,.85]),W=S.filter(s=>hf(s)>8.6).map(s=>[s,6.65]),h=[...C.archholes(A,2,3.1),...C.holes(W,1.6,2.3)]; C.archwins(F,A,2,3.1,{glass:0,cols:BS,ring:[[150,130,96],[128,110,82]]}); const K=[]; W.forEach(([s,y])=>{ F.bb(K,s-1.1,s+1.1,y+1.2,y+1.6,0,.34,shade([152,134,100],.2)); F.bb(K,s-1.1,s+1.1,y-1.45,y-1.2,0,.4,shade([152,134,100],.2)); F.bx(s-.85,s+.85,y-1.2,y+1.2,-.1,.04,m.black); }); if(K.length) mesh(K); C.brokenwall(F,a,b,s=>Math.min(hf(s),8.7),{kind:'stone',holes:h,t:.6,rough:.5}); };
  torn(FX,MZ0,VZ0,4,hx); torn(FX,VZ1,MZ1,4,hx); torn(FZ,MX0,MX1,5,hz); [[FX,MZ0,VZ0,6],[FX,VZ1,MZ1,6],[FZ,MX0,MX1,6]].forEach(([F,a,b,n],i)=>C.eggcrate(F,a,b,FR0-.4,FR1-1,{nx:n,ny:2,d:EG,t:.34,glass:0,cols:BB,gone:[.42,.5,.4][i]}));
  C.cframe({x0:MX0+.5,x1:MX1-.5,z0:MZ0+.5,z1:MZ1-.5},[8.8,14],{y0:.4,nx:4,nz:8,slabs:0,props:0,upto:.99}); broken(face('x',MX0+.6),MZ0,MZ1,s=>15.4-Math.abs(s)*.12,{cols:BB}); broken(face('z',MZ0+.6),MX0,MX1,s=>15.6,{cols:BB}); C.brokenroof({...RF.main,y:MH-3.4,over:.4,keep:.5,drop:9});
  // pavilion: stone front torn, fins hanging
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-3?19:s<4?10:15,{kind:'stone',t:.6}); C.brokenwall(face('z',VZ1),pav.x0,VX1,s=>18.5-Math.abs(s+15)*.3,{kind:'stone',t:.5}); broken(face('x',pav.x0+.6),VZ0,VZ1,s=>20,{cols:BB}); C.brokenroof({...RF.pav,y:VH-3,keep:.5,drop:12}); C.fins(face('x',VX1),-6.4,-3.7,EH,15.2,{step:1.35,d:1.05,w:.34,q:BB});
  C.brokenwall(face('z',RZ1),RX0,RX1,s=>9.4-Math.abs(s-1)*.4,{kind:'stone'}); broken(face('z',RZ0+.6),RX0,RX1,s=>11.5,{cols:BB}); C.brokenroof({...RF.sig,y:RH-3.6,over:.4,keep:.45,drop:9});
  // tower: shaft standing to about 30 m with its fins
  C.solid(shaft,.4,25.6,m.dark,-.3); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>31-Math.abs(s+15)*.9,{kind:'smooth',t:.5}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>29-Math.abs(s-14)*.9,{kind:'smooth',t:.5}); broken(face('x',TX0+.5),TZ0,TZ1,s=>32,{cols:BB}); broken(face('z',TZ0+.5),TX0,TX1,s=>33,{cols:BB});
  [[face('x',TX1),-16],[face('z',TZ1),13]].forEach(([F,c],k)=>{ const K=[]; [-2,0,2].forEach((o,i)=>{ for(let y=8;y<22+i*1.6;y+=2.1) F.bb(K,c+o-.55,c+o+.55,y,y+1.8,.05,.34,shade([28,28,28],.3)); }); mesh(K); C.fins(F,c-3,c+1,BH+.9,k?22:25.5,{step:2,d:.8,w:.42,q:BB,cut:2.6}); });
  C.brokenwall(face('x',BX1),BZ0,BZ1,s=>5.4-Math.abs(s+16)*.2,{kind:'stone',holes:C.archholes([[-20.2,.7],[-16,.7]],2.6,4.2)}); C.archwins(face('x',BX1),[[-20.2,.7],[-16,.7]],2.6,4.2,{glass:0,cols:BS,ring:[[150,130,96],[128,110,82]]}); C.brokenwall(face('z',BZ1),BX0,BX1,s=>4.4,{kind:'stone'}); C.solid(pli,.4,3,m.dark,-.7);
  // the lookout's round roof slab and the mast lie from the tower foot into the forecourt
  { const n0=H.root.children.length, o={x0:-5.4,x1:5.4,z0:-5.4,z1:5.4,r:3.6}; C.solid(o,0,.5,m.dark); C.flatbroken({...o,y:.75,over:.4,keep:.95,p:1,drop:0}); C.ring(o,.4,{h:.8,d:.5,q:[150,146,136]}); H.lattice(L,[10,1.6,2.2],[16.5,1.0,13],[0,1,0],[.86,0,-.5],.6,[176,178,176],.12); const g=H.group(11.6,4.2,-2.4), kids=H.root.children.slice(n0).filter(k=>k!==g); kids.forEach(k=>g.add(k)); g.rotation.set(.95,.3,-.25,'YXZ'); bb(L,8.6,14.6,0,1.8,-6.6,-3.4,[90,86,80]); bb(L,9.6,13.4,0,.8,-3.6,-.4,[84,80,74]); }
  C.brokenwall(face('x',GX1),GZ0,GZ1,s=>s>12&&s<17?5.6:7-Math.abs(s-19)*.4,{kind:'stone',holes:[[12.6,16.4,0,4.4]]}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>6.4-Math.abs(s-4)*.3,{kind:'stone'}); broken(face('z',GZ0+.6),GX0,GX1,s=>7.4,{cols:BB}); C.brokenroof({...RF.veh,y:GH-2.4,keep:.5,drop:6});
  // entrance: two arches of the arcade stand
  block(MX1,EX+ED+.5,-EZ,EZ,0,.45,m.slab); block(EX-.5,EX,-EZ,1.6,.4,6,m.dark); C.arcade(face('x',EX),-EZ,2.1,2,.45,6.9,{d:ED,pier:1.05,ah:5.9,back:'dark',cols:BS,ring:[[150,130,96],[128,110,82]]});
  L.push([bg([FLX+4,0,FLZ+5],[FLX+4,7,FLZ+5],.13,.13,8),[200,204,206]],[bg([FLX+4,7,FLZ+5],[FLX+7.6,8.6,FLZ+7],.12,.12,8),[200,204,206]]); mesh(L); H.trim(face('x',TX1),-14.6,-12.6,18,.3); C.solar(-9.4,16,11.6,{n:2,k:1.5,burnt:1}); C.twall(22.9,3.4,22.9,9.6,{h:2.5,burnt:1});
  rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,6,260,{ember:.1,cols:[...BB,...BS]}); rubble(RX0,RX1,RZ0,RZ1,3.6,110,{ember:.08,cols:[...BB,...BS]}); rubble(BX0,BX1+1,BZ0,BZ1+1,3,110,{ember:.1,cols:[...BB,...BS]}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3,90,{cols:[...BB,...BS]});
},

// low heap of golden stone and concrete; the tower stump, one arch and the round roof slab still mark the place
destroyed2(H){
  const T=kit(H), {C}=T, {m,block,face,broken,rubble,scorch,mesh,bg,bb}=H, BS=C.soot(C.JER), BB=C.soot(C.BETON), HEAP={cols:[...BB,...BS,[214,184,128],[200,168,112],[196,190,176]]};
  scorch(MX0,23,MZ0,MZ1); broken(face('x',MX0+.6),MZ0,MZ1,s=>3.4-Math.abs(s)*.06,{cols:BB}); broken(face('z',MZ0+.6),MX0,RX1,s=>3.2,{cols:BB}); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>9-Math.abs(s+16)*.8,{kind:'smooth',t:.6,rough:.8}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>8.4-Math.abs(s-13)*.6,{kind:'smooth',t:.6,rough:.8}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,6,m.dark);
  [[face('x',MX1),VZ1+2,GZ0,1.8],[face('z',MZ1),MX0,-11,2],[face('x',BX1),BZ0,-14,1.8]].forEach(([F,a,b,h])=>C.brokenwall(F,a,b,s=>h,{kind:'stone',t:.7,rough:.5}));
  block(EX-.4,EX,-EZ,-1.6,0,5,m.dark); C.arcade(face('x',EX),-EZ,-1.4,1,.2,5.2,{d:1.1,pier:.9,ah:4.8,back:'dark',cols:BS,ring:[[150,130,96],[128,110,82]]});
  rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.6,320,HEAP); rubble(RX0,BX1,RZ0,BZ1,4.2,200,HEAP); rubble(GX0,GX1,GZ0,GZ1,2.4,120,HEAP); rubble(MX1,EX+4.5,-1,EZ+1,1.6,40,HEAP);
  { const n0=H.root.children.length, o={x0:-4.6,x1:4.6,z0:-4.6,z1:4.6,r:3.2}; C.solid(o,0,.5,m.dark); C.flatbroken({...o,y:.75,over:.3,keep:.85,p:.8,drop:0}); const g=H.group(10.6,1.5,-1.6); H.root.children.slice(n0).filter(k=>k!==g).forEach(k=>g.add(k)); g.rotation.set(.34,.4,-.12,'YXZ'); }
  const L=[]; bb(L,8.4,13,0,1.4,-4.6,.6,[84,80,74]); H.lattice(L,[13,1.0,3],[3.6,1.0,8.6],[0,1,0],[1,0,1].map(v=>v*.707),.5,[130,130,126],.11); mesh(L);
}});
}
