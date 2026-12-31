// Japanese tank factory (jp-mill), 4 × 4 tiles: the same plan as `mill`. Kept: saw-tooth glass halls, tall assembly bay with a tank rolling out of its
// striped door, tower crane lifting a turret over the workshop, three exhaust stacks, workshop block with its second shutter.
// Japanese: clean white panels over a black-and-white net wall; the saw-teeth have silver tiled backs and white plaster ends; a great hipped gable
// roof of silver tiles crowns the assembly bay, its tank door stands under an undulating gable; the board 戦車工場 (tank factory);
// a workshop of charred boards with a tiled eave; red and white stacks; a Japanese tank in two-tone paint.
{
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=15, AE=17, NT=4, TH=6.0, TW=(AX1-AX0)/NT;   // saw-tooth production hall
const BX0=4, BX1=15.9, BZ0=-16, BZ1=-.4, BH=22.6, DZ=[-13,-3.4], DH=11;        // tall assembly bay and its tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=13.8, WH=13.2;                               // workshop and offices
const STACKS=[[6.4,-18,42,1.25],[9.6,-18,37,1.15],[12.6,-18,32,1.1]];          // exhaust stacks: x, z, height, radius
const JIB=9.2, TX=15.2, ZC=(DZ[0]+DZ[1])/2, DK=[52,60,66], LT=[255,226,160], BR=[70,62,56];

registerBuilding({ id:'jp-mill', name:'Japanese Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// in the game the tower crane on the workshop roof slews slowly with the turret on its hook, about thirty-five degrees
// toward the front over the workshop roof and back; it never swings the load over the taller assembly bay.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,extrude,root,m,V,cy,at,bg,merge,bar,bx,shade,pick,bb,face,trim,STEEL,glaze,posts,hazard,shutter,unit,mesh,GEO,block,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // band of factory windows in thin dark frames; returns its hole
  const band=(F,a,b,y0,y1,nx,ny,o={})=>{ glaze(F,a,b,y0,y1,nx,ny,{warm:.18,fr:0,...o}); const k=Math.max(1,Math.round((b-a)/2.4)); for(let i=0;i<=k;i++){ const s=a+(b-a)*i/k; F.bb(L,s-.1,s+.1,y0,y1,.05,.38,BR); } F.bb(L,a-.15,b+.15,y0-.22,y0,0,.5,C.WHT); F.bb(L,a-.15,b+.15,y1,y1+.2,0,.44,C.WHT); return [a-.12,b+.12,y0-.2,y1+.18]; };

  // ---------- production hall: net wall, white panels, two window bands; saw-teeth with tiled backs ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.black); const FZ=face('z',AZ1), BXf=flip(face('x',AX0)), BZf=flip(face('z',AZ0)), hz=[band(FZ,AX0+.7,AX1-.6,6.7,9.7,14,3),band(FZ,AX0+.7,AX1-.6,12.3,15.3,14,3)], dr=[-10.4,-2.6,0,6.1];
    C.namako(FZ,AX0,AX1,.02,4.6,{p:2.3,w:.32,holes:[dr]}); C.wall(FZ,AX0,AX1,4.6,AE,'panel',{holes:[...hz,dr]}); [[AX0,-10.4],[-2.6,AX1]].forEach(([a,b])=>FZ.bb(L,a,b,4.55,4.85,0,.4,C.WHT)); C.line(FZ,AX0,AX1,11,{h:.34}); trim(FZ,AX0,AX1,16.35,.4);
    const hb=[band(BXf,AZ0+1,AZ1-1,6.7,9.7,20,3),band(BXf,AZ0+1,AZ1-1,12.3,15.3,20,3)]; C.namako(BXf,AZ0,AZ1,.02,4.6,{p:2.3,w:.32}); C.wall(BXf,AZ0,AZ1,4.6,AE,'panel',{holes:hb}); C.wall(face('x',AX1),BZ1,AZ1,WH-.1,AE,'panel',{}); C.line(face('x',AX1),BZ1,AZ1,AE-.35,{h:.4,q:C.WHT}); C.namako(BZf,AX0,AX1,.02,4.6,{p:2.3,w:.32}); C.wall(BZf,AX0,AX1,4.6,AE,'panel',{});
    shutter(FZ,-9.6,-3.4,.1,5.4,[176,180,176]); hazard(FZ,-10.2,-9.6,0,5.4,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.4,0,.6,1); FZ.bb(L,-10.5,-2.5,5.4,6.1,0,.85,shade(C.POST,.1));
    for(let i=0;i<NT;i++){ const a=AX0+i*TW,b=a+TW,F=face('x',b); extrude([[a,AE],[b,AE],[b,AE+TH]],AZ1-AZ0-.3,m.black,0,root,0); C.hisashi(F,AZ0-.45,AZ1+.45,AE+.12,-(TW-.1),{h:TH,tw:.95,th:.85,brackets:0,eave:'white'}); glaze(F,AZ0+.5,AZ1-.5,AE+.6,AE+TH-.35,15,4,{warm:.12,d:.12,fr:0}); for(let k=0;k<=5;k++){ const z=AZ0+.4+k*(AZ1-AZ0-.8)/5; F.bb(L,z-.14,z+.14,AE+.4,AE+TH,0,.36,BR); } F.bb(L,AZ0-.4,AZ1+.4,AE+.1,AE+.55,0,.45,C.WHT); F.bb(L,AZ0-.45,AZ1+.45,AE+TH-.35,AE+TH+.05,0,.5,C.WHT);
      [[FZ,1],[BZf,0]].forEach(([G,f])=>{ C.wall(G,a+.1,b,AE,AE+TH,'plaster',{tw:.5,th:1.2,top:x=>AE+TH*(x-a)/TW-.3}); if(!f) return; G.bar(L,[a-.05,AE-.05],[b,AE+TH-.1],.42,.5,C.WHT); G.bb(L,b-.4,b+.05,AE,AE+TH,0,.45,C.WHT); G.bb(L,a+TW*.42,b-.4,AE+TH*.3-.14,AE+TH*.3+.14,0,.3,C.POST); G.bb(L,a+TW*.62-.14,a+TW*.62+.14,AE+.1,AE+TH*.55,0,.3,C.POST); }); } FZ.bb(L,AX0-.1,AX1,AE-.2,AE+.14,0,.5,C.WHT); }

  // ---------- assembly bay: great tiled roof, white panels, the tank door under an undulating gable ----------
  { const F=face('x',BX1),B=face('z',BZ1),D0=DZ[0]-.9,D1=DZ[1]+.9; [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>bx(BX1-.5,BX1,0,BH,a,b,m.slab)); bx(BX1-.5,BX1,DH,BH,DZ[0],DZ[1],m.slab); bx(BX0,BX1,0,BH,BZ0,BZ0+.4,m.slab); bx(BX0,BX1-.02,0,BH,BZ1-.4,BZ1,m.slab); bx(BX0,BX0+.4,0,BH,BZ0,BZ1,m.slab); bx(BX0,BX1,BH-.3,BH,BZ0,BZ1,m.deck);
    bx(BX0+.4,BX1+.2,0,.16,BZ0+.4,BZ1-.4,m.inC); bx(BX0+.42,BX0+.6,.1,BH-.4,BZ0+.4,BZ1-.4,m.inC); bx(BX0+.5,BX1-.5,.1,BH-.4,DZ[0]-1.2,DZ[0]-1.0,m.inC); { const S=[]; for(let i=0;i<3;i++){ const x=7+i*3; bb(S,x-.25,x+.25,DH+.4,DH+.9,BZ0+.4,BZ1-.4,[190,140,40]); } add(merge(S),m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    shutter(F,DZ[0],DZ[1],DH-1.7,DH,[176,180,176]); hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.6,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.6,1);
    const hd=[D0,D1,0,DH+.6], up=band(F,BZ0+1.1,BZ1-1.1,BH-3.3,BH-1.7,10,1); C.namako(F,BZ0,BZ1,.02,4.6,{p:2.3,w:.32,holes:[hd]}); C.wall(F,BZ0,BZ1,4.6,BH,'panel',{holes:[hd,up]}); C.wall(B,BX0,BX1,WH,BH,'panel',{}); C.wall(flip(face('z',BZ0)),BX0,BX1,.02,BH,'panel',{}); C.wall(flip(face('x',BX0)),BZ0,BZ1,AE,BH,'panel',{}); C.line(B,BX0,BX1,BH-2.6,{h:.34}); [[BX1,BZ1],[BX1,BZ0]].forEach(([x,z])=>bb(L,x-.3,x+.2,.1,BH,z-.25,z+.25,C.WHT));
    // timber gate posts, beam and the undulating gable over the door
    [D0-.45,D1+.45].forEach(z=>{ F.bb(L,z-.4,z+.4,.3,DH+.5,.1,1.1,shade(C.POST,.1)); F.bb(L,z-.6,z+.6,0,.7,0,1.3,C.ISHI[2]); [3,6.5,10].forEach(y=>F.bb(L,z-.46,z+.46,y-.16,y+.16,.05,1.18,C.IRON)); }); F.bb(L,D0-1.1,D1+1.1,DH,DH+.75,0,1.25,shade(C.POST,.1)); C.karahafu(F,D0-1.35,D1+1.35,DH+.7,2.5,{d:1.75,back:.2,k:1.15});
    C.hsign(F,(BZ0+BZ1)/2-.55,16.8,'戦車工場',{size:2.75,style:'white'});
    C.tileroof({x0:BX0+.3,x1:BX1,z0:BZ0,z1:BZ1,y:BH,h:4.9,over:1.0,kind:'irimoya',ax:'x',gable:'lattice',tw:1.0,th:.9});
    { const S=[]; for(let y=WH+1.4;y<BH-.8;y+=.55) B.bb(S,13.6,14.4,y,y+.09,.3,.42,DK); [13.55,14.41].forEach(s=>B.bb(S,s,s+.1,WH+1,BH-.6,.28,.44,DK)); [16,19].forEach(y=>B.bb(S,13.3,14.7,y,y+.12,.2,1.0,YEL)); mesh(S); } }

  // ---------- workshop and offices: charred boards over the net wall, lattice windows, flat roof behind a tiled eave ----------
  { block(WX0,WX1,WZ0,WZ1,0,WH,m.slab); const FX=face('x',WX1),FZ=face('z',WZ1), hx=[band(FX,.6,13.2,9.2,11.4,10,2,{warm:.3}),C.koshi(FX,8.2,13,4.2,6.9,{step:.55,warm:.45}),[.2,7,0,6.7],[9.0,11.8,0,3.1]], hz=[band(FZ,4.7,14.4,9.2,11.4,8,2,{warm:.3}),C.koshi(FZ,4.8,9.2,4.2,6.9,{step:.55,warm:.45}),C.koshi(FZ,10,14.3,4.2,6.9,{step:.55,warm:.45}),C.koshi(FZ,4.8,9.2,1.0,2.7,{step:.55})];
    shutter(FX,.9,6.3,.1,5.9,[142,48,40]); hazard(FX,.3,.9,0,5.9,0,.55,1); hazard(FX,6.3,6.9,0,5.9,0,.55,1); FX.bb(L,.1,7.1,5.9,6.6,0,.9,shade(C.POST,.1)); FX.bb(L,9.6,11.2,.1,2.8,0,.24,shade(C.SUGI[1],.1)); C.hisashi(FX,9.0,11.8,2.95,1.3,{tw:.6,th:.55});
    C.wall(FX,WZ0,WZ1,.02,7.7,'yaki',{holes:hx}); C.wall(FZ,WX0,WX1,.02,7.7,'yaki',{holes:hz}); C.wall(FX,WZ0,WZ1,7.9,WH,'plaster',{holes:hx}); C.wall(FZ,WX0,WX1,7.9,WH,'plaster',{holes:hz}); [[FX,WZ0,WZ1],[FZ,WX0,WX1]].forEach(([F,a,b])=>{ F.bb(L,a,b+.1,7.6,8.0,0,.5,C.WHT); [a+.2,b-.2].forEach(s=>F.bb(L,s-.2,s+.2,.05,WH,0,.36,shade(C.POST,.1))); }); C.hsign(FX,3.6,7.75,'整備',{size:1.55,style:'wood'});
    const y=C.tileroof({x0:WX0+.6,x1:WX1,z0:WZ0+.6,z1:WZ1,y:WH,h:.95,run:.95,over:.95,kind:'skirt',tw:.92,th:.76}).top; C.acroof(12.4,y,10.2,3,{k:1.4}); C.watertank(6.9,y,10.6,{w:2.8,d:2.4,h:2,leg:1.5}); [7.6,12.5].forEach(s=>lampAt(FX,s,8.25)); [5.4,14.2].forEach(s=>lampAt(FZ,s,8.25)); }

  // ---------- exhaust stacks: red and white, on a frame behind the bay ----------
  STACKS.forEach(([x,z,h,r])=>C.rwstack(x,z,h,r,{bands:5,bh:2.7}));
  { const S=[]; [6,14,22].forEach(y=>bb(S,4.9,13.9,y,y+.3,-16.85,-16.55,STEEL[0])); [4.9,13.7].forEach(x=>bb(S,x,x+.3,0,22.3,-16.85,-16.55,STEEL[1])); mesh(S,m.beam); }

  // ---------- tower crane standing on the workshop roof, turret on the hook ----------
  { const X=9.4,Z=3.6,y0=14,y1=31,L=[],JL=[],Yq=[222,160,38],w=.85; const lat=(A,B,ux,uy,L=JL)=>{ /* square lattice between A and B */ const a=V(...A),b=V(...B),n=Math.round(a.distanceTo(b)/1.6); const c=[[1,1],[1,-1],[-1,-1],[-1,1]].map(([i,j])=>ux.clone().multiplyScalar(i*w).addScaledVector(uy,j*w)); c.forEach((o,k)=>{ L.push([bg(a.clone().add(o).toArray(),b.clone().add(o).toArray(),.13,.13,4),shade(Yq,.2)]); for(let i=0;i<n;i++){ const p=a.clone().lerp(b,i/n).add(c[k]),q=a.clone().lerp(b,(i+1)/n).add(c[(k+1)%4]); L.push([bg(p.toArray(),q.toArray(),.075,.075,4),shade(Yq,.3)]); } }); };
    // the mast stays put; the jib, its ties, cab, trolley, hook and the turret on it slew as one group about the mast
    lat([X,y0,Z],[X,y1,Z],V(1,0,0),V(0,0,1),L); const n0=root.children.length; lat([X-6.5,y1+1,Z],[X+JIB,y1+1,Z],V(0,1,0),V(0,0,1)); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>JL.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>JL.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Yq])); bb(L,X-1.5,X+1.5,y0-.5,y0+1.3,Z-1.5,Z+1.5,[140,138,130]); add(merge(L),m.any); add(merge(JL),m.any);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2.0,m.yel); bx(X+1.0,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG);
    const hx=X+JIB-1.4,ty=14.9; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }


  // ---------- the finished tank, half out of the door ----------
  { C.tank(TX,ZC,0,{aim:PI}).scale.setScalar(1.2); for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(L,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); bx(15.2,17.4,0,.14,.6,6.6,m.slab); bb(L,15.0,16.6,.1,2.2,-18.9,-17.1,[176,180,176]); for(let i=0;i<5;i++) bb(L,16.6,16.9,.3,2,-18.7+i*.34,-18.55+i*.34,[196,200,198]); }
  [-11.6,-1.4].forEach(s=>lampAt(face('z',AZ1),s,5.3)); mesh(L); mesh(Q,m.sign);

  // ---------- modern clutter along the walls ----------
  const P=[]; [[16.0,-1.0,BLU],[16.1,-2.3,RED],[16.2,8.4,BLU],[17.4,8.9,YEL],[3.0,16.0,RED],[1.6,16.0,BLU],[2.3,17.0,RED]].forEach(q=>drum(P,...q));
  cont(8.4,0,16.4,[150,58,40]); cont(8.8,2.75,16.3,[176,150,84]); cont(-13.4,0,16.5,[86,112,66]);
  rounds(P,16.6,11.0); rounds(P,16.8,13.6); rounds(P,13.8,16.4); wheel(P,-1.0,16.2,4); wheel(P,-2.9,16.4,2); wheel(P,17.6,-14.8,3);
  { const x=-6.6,z=16.9; [-1.9,1.9].forEach(o=>{ [-.9,.9].forEach(q=>P.push([at(GEO(.2,1.9,.2),x+o,.95,z+q),YEL])); [.6,1.4].forEach(h=>P.push([at(GEO(.2,.16,2.0),x+o,h,z),YEL])); }); [[.8,-.55],[.8,.05],[.8,.6],[1.6,-.3],[1.6,.35]].forEach(([y,q])=>{ P.push([bg([x-3.2,y,z+q],[x+3.2,y,z+q],.2,.16,10),shade([92,98,66],.3)],[bg([x-.6,y,z+q],[x+.5,y,z+q],.28,.28,10),[62,66,46]]); }); }
  mesh(P); forklift(17.8,3.8,PI/2); [[18.6,8.4,.05],[18.8,11.8,-.04],[17.8,-17.2,PI/2]].forEach(q=>barrier(...q)); tufts([[-15.8,15.6],[3.6,15.5],[15.6,14.6],[16.6,-15.9],[18.2,10.0],[-10,17.3]]);
}});
}
