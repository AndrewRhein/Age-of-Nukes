// Japanese headquarters (jp-hq), 5 × 5 tiles: the same plan as `hq`. Kept: long four-storey staff wing with a raised pavilion and an entrance in
// front of it, signals wing with dishes, tall command tower with a glazed operations floor and an antenna mast, vehicle wing with two bays,
// forecourt with the flag, path, booth and boom.
// Japanese: the pavilion is a white castle keep in four tiers with silver tile roofs, gables and golden fish on a base of fitted granite, its entrance
// a porch with an undulating gable and the board 司令部 (headquarters); the command tower is a red and white lattice broadcast tower with a white
// two-deck operations floor; white-tiled wings with dark posts and thin tiled eaves; the vehicle wing is a storehouse with a black-and-white net wall.
{
const MX0=-23.7, MX1=-6, MZ0=-23.0, MZ1=22.9, MH=17.6, FL=4.4;   // main staff wing
const RX0=-6, RX1=8.5, RZ0=-23.0, RZ1=-10, RH=13.2;              // signals wing joining the tower
const GX0=-6, GX1=12.6, GZ0=11, GZ1=22.8, GH=8.6;                // vehicle wing
const TX=13.2, TZ=-16, BX0=6.5, BX1=20, BZ0=-22.9, BZ1=-9.1, BH=6.2;   // tower and its plinth
const OY0=33, OY1=39.4, OR=5.7, MTOP=61.4;                       // operations floor, top of the mast
const VX0=-21.6, VX1=-5.5, VZ=7, VS=8.6;                         // keep: box and top of its stone base
const PW=11, PX=1.4;                                             // entrance porch: width, front line
const FLX=12, FLZ=1.5;                                           // flag mast in the forecourt
const DOORS=[[12.6,16.4],[17.6,21.4]], DK=[52,60,66], LT=[255,226,160], BR=[92,66,48];

registerBuilding({ id:'jp-hq', name:'Japanese Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,unit,mesh,block,dome,dishAt,stairs,flag,BLU,c8,drum,tufts}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // one front of a wing: granite ground floor with dark lattice windows, white tile above between dark posts, one wide window a bay
  const front=(F,a,b,top,{far=0,skip=[],bay=2.95,y0=0}={})=>{ const n=Math.max(1,Math.round((b-a)/bay)),w=(b-a)/n,S=C.spread(a,b,n),lv=Math.round(top/FL),ok=s=>!skip.some(([p,q])=>s+1>p&&s-1<q),hs=skip.map(q=>[q[0],q[1],0,q[2]]),hu=[];
    const P=S.filter(ok); if(!y0){ if(far) hs.push(...C.mado(F,P,[2.5],1.9,1.8,{q:BR})); else P.forEach(s=>hs.push(C.koshi(F,s-1,s+1,1.4,3.5,{step:.5,warm:.35}))); C.wall(F,a,b,.02,FL-.15,'stone',{holes:hs}); }
    const SU=S.filter(s=>!skip.some(([p,q,h])=>h>FL&&s+1>p&&s-1<q)); hu.push(...C.mado(F,SU,[...Array(lv-1)].map((_,k)=>(k+1)*FL+2.35),2.1,2.1,{q:BR,warm:.11})); C.wall(F,a,b,Math.max(y0,FL+.15),top-.1,'tile',{holes:[...hu,...skip.filter(q=>q[2]>FL).map(q=>[q[0],q[1],0,q[2]])]});
    for(let i=0;i<=n;i++){ const s=Math.min(b-.2,Math.max(a+.2,a+i*w)); if(skip.some(([p,q,h])=>h>FL&&s>p&&s<q)) continue; for(let y=Math.max(y0,FL);y<top-.2;y+=FL) F.bb(L,s-.2,s+.2,y+.02,Math.min(top-.1,y+FL)-.02,0,.42,shade(BR,.14)); }
    for(let k=1;k<lv;k++) for(let i=0;i<n;i++){ const s=a+(i+.5)*w; if(!skip.some(([p,q,h])=>h>k*FL&&s>p&&s<q)) F.bb(L,a+i*w+.02,a+(i+1)*w-.02,k*FL-.17,k*FL+.17,0,.5,shade(k===1?C.ISHI[2]:C.WHT,.08)); } };
  const eave=(o,y,band=1)=>C.tileroof({...o,y,h:.85,run:.75,over:.85,kind:'skirt',band,tw:.8,th:.62});

  // ---------- main staff wing: water tanks, air conditioners and dishes on a flat roof behind a thin tiled eave ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1); front(FX,MZ0,-VZ-.6,MH); front(FX,VZ+.6,MZ1,MH); front(FZ,MX0,MX1,MH,{skip:[[-14.6,-11.6,3.6]]}); front(flip(face('x',MX0)),MZ0,MZ1,MH,{far:1}); front(flip(face('z',MZ0)),MX0,MX1,MH,{far:1});
    const y=eave({x0:MX0,x1:MX1,z0:MZ0,z1:MZ1},MH).top; C.watertank(-19.6,y,18.4,{w:3.4,d:2.8,h:2.2,leg:1.7}); C.watertank(-15.2,y,18.4,{w:3.4,d:2.8,h:2.2,leg:1.7}); C.acroof(-10.4,y,16.2,4,{rows:2,k:1.5}); C.acroof(-20.2,y,12.2,2,{k:1.5}); C.acroof(-20.4,y,-13.6,4,{k:1.5}); C.watertank(-20.2,y,-19.6,{w:2.8,d:2.6,round:1,h:2.2});
    dishAt(-12.2,y+.1,-18.2,2.5,-2.0,-.7); dishAt(-11.6,y+.1,-12.4,1.9,-2.2,-.6);
    { const c=-13.1; FZ.bb(L,c-1.1,c+1.1,0,3.0,0,.3,BR); FZ.bb(L,c-.9,c-.05,.1,2.8,.2,.42,C.POST); FZ.bb(L,c+.05,c+.9,.1,2.8,.2,.42,C.POST); C.wall(FZ,-14.6,-11.6,3.0,3.6,'stone',{}); C.wall(FZ,-14.6,c-1.1,.02,3.0,'stone',{}); C.wall(FZ,c+1.1,-11.6,.02,3.0,'stone',{}); C.hisashi(FZ,-15,-11.2,3.5,1.5,{}); lampAt(FZ,-16.2,3.7); } }

  // ---------- the keep: fitted granite base, one tall white storey between the wings, three more tiers above their roofs ----------
  { C.ishigaki({x0:VX0,x1:VX1,z0:-VZ,z1:VZ},0,VS,{b:.2,k:1.15,sides:[1,1,0,0]}); block(VX0,VX1-.1,-VZ+.1,VZ-.1,0,MH,m.black); const FX=face('x',VX1),hs=[10.9,15.0].flatMap(y=>C.slits(FX,C.spread(-VZ+.6,VZ-.6,5),y,{w:1.4,h:1.6})); C.castlewall(FX,-VZ,VZ,VS-.2,MH+.2,{boards:.1,win:0,holes:hs}); [12.75,13.15].forEach((y,i)=>FX.bb(L,-VZ,VZ,y,y+.24,0,.42-.1*i,shade(i?C.POST:C.WHT,.08))); { const G=face('z',VZ); C.castlewall(G,VX0,VX1,MH-1,MH+.2,{boards:0,win:0}); C.castlewall(G,MX1,VX1,VS,MH-1,{boards:.16,win:0}); C.castlewall(flip(face('x',VX0)),-VZ,VZ,MH,MH+.2,{boards:0,win:0}); }
    C.tenshu({x0:VX0,x1:VX1,z0:-VZ,z1:VZ,y:MH+.2,n:4,h:[.6,5.1,4.7,4.1],inn:1.2,over:.9,rh:1.3,boards:.18,win:2.5,gkinds:[['chidori','chidori'],['kara','chidori'],['chidori','kara']],ax:'z',toph:3.4}); }

  // ---------- entrance: timber porch with an undulating tiled gable, the board, wide stone steps ----------
  { const F=face('x',-3.9), y=6.1; block(-6,-2.6,-PW/2+.9,PW/2-.9,0,y,m.black); const W=face('x',-2.6),d=C.shoji(W,-2.4,2.4,.7,4.0,{n:4,kick:.3}); C.wall(W,-PW/2+.9,PW/2-.9,.02,y,'timber',{nx:6,holes:[d],foot:1.1}); [face('z',PW/2-.9),flip(face('z',-PW/2+.9))].forEach(G=>C.wall(G,-6,-2.6,.02,y,'timber',{nx:2}));
    C.karahafu(face('x',-2.6),-PW/2,PW/2,y,2.9,{d:PX+2.6,back:1.6,k:1.25}); const X=PX-.7; [-PW/2+.9,-2.9,2.9,PW/2-.9].forEach(z=>{ bb(L,X-.3,X+.3,.5,y,z-.3,z+.3,shade(C.POST,.1)); bb(L,X-.5,X+.5,0,.6,z-.5,z+.5,shade(C.ISHI[2],.08)); }); bb(L,X-.25,X+.25,y-1.0,y-.4,-PW/2+.3,PW/2-.3,shade(C.POST,.1)); C.hsign(face('x',X+.3),0,y-.85,'司令部',{size:1.75,style:'wood'}); C.chochin(face('x',X+.2),[-4.3,4.3],3.7,{r:.5,h:1.4,d:.6}); stairs(face('x',-2.6),-3.8,3.8,0,3,.24,1.3,C.ISHI[2]); }

  // ---------- signals wing: three storeys, big dish and a white radome ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); front(face('z',RZ1),RX0,BX0,RH); C.wall(face('z',RZ1),BX0,RX1,BH,RH-.1,'tile',{}); front(flip(face('z',RZ0)),RX0,RX1,RH,{far:1}); C.wall(face('x',RX1),RZ0,RZ1,BH,RH-.1,'tile',{});
    const y=eave({x0:RX0+.8,x1:RX1,z0:RZ0,z1:RZ1},RH).top; dishAt(.4,y+.1,-17.2,3.6,-1.9,-.75); block(-1.2,2.0,-18.8,-15.6,y,y+1.3,m.steel); add(cy(1.9,2.0,1.2,14),m.steel,5.2,y+.6,-19.4); dome(5.2,y+1.2,-19.4,1.9,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); C.acroof(-1.4,y,-12.6,3,{ax:'x',k:1.3}); }

  // ---------- command tower: stone plinth, red and white lattice with a lift shaft inside, white operations floor, mast ----------
  { const o={x0:BX0+.6,x1:BX1-.6,z0:BZ0+.6,z1:BZ1-.6}; C.ishigaki(o,0,2.6,{b:.24,sori:1}); block(o.x0,o.x1,o.z0,o.z1,2.6,BH,m.black); const PX1=face('x',o.x1),PZ1=face('z',o.z1),h1=[-20.2,-16,-11.8].map(s=>C.koshi(PX1,s-1.5,s+1.5,3.4,5.3,{step:.5})),h2=[9.4,13.3,17.2].map(s=>C.koshi(PZ1,s-1.4,s+1.4,3.4,5.3,{step:.5})); C.wall(PX1,o.z0,o.z1,2.6,BH,'plaster',{holes:h1}); C.wall(PZ1,o.x0,o.x1,2.6,BH,'plaster',{holes:h2}); C.wall(flip(face('z',o.z0)),o.x0,o.x1,2.6,BH,'plaster',{}); const y=eave(o,BH).top;
    C.redmast(TX,TZ,y-.2,MTOP-3.6,5.1,.42,{n:11,bow:1.75,r:.46,stripes:2,arch:1});
    // lift shaft and stairs up the middle
    { const S=[]; for(let k=0;k<13;k++){ const a=y+k*(OY0-2-y)/13,b=y+(k+1)*(OY0-2-y)/13; bb(S,TX-1.25,TX+1.25,a+.03,b-.03,TZ-1.25,TZ+1.25,shade(C.TILEW[0],.1)); if(k%2) bb(S,TX+1.25,TX+1.33,a+.4,b-.4,TZ-.5,TZ+.5,[70,110,122]),bb(S,TX-.5,TX+.5,a+.4,b-.4,TZ+1.25,TZ+1.33,[60,96,108]); } mesh(S); bx(TX-1.36,TX+1.36,20,20.7,TZ-1.36,TZ+1.36,m.team); }
    // operations floor: two glazed decks between white bands with chamfered corners
    { const R=OR,oct=(r,a,b,q,mt)=>add(at(cy(r,r,b-a,8),0,0,0,0,Math.PI/8,0),mt||m.black,TX,(a+b)/2,TZ), side=(r,a,b,cols,n,mt)=>{ const S=[],ap=r*Math.cos(Math.PI/8),w=2*r*Math.sin(Math.PI/8); for(let i=0;i<8;i++) for(let k=0;k<n;k++){ const g=H.GEO(.2,b-a-.06,w/n-.06); g.translate(ap,(a+b)/2,-w/2+(k+.5)*w/n); g.rotateY(i*Math.PI/4); g.translate(TX,0,TZ); S.push([g,shade(pick(cols),mt?.4:.12)]); } mesh(S,mt); }, k=R/Math.cos(Math.PI/8);
      add(at(cy(k,k*.55,2.2,8),0,0,0,0,Math.PI/8,0),m.slab,TX,OY0-1.0,TZ); oct(k-.12,OY0,OY1,0,m.black); side(k,OY0,OY0+.8,C.PANEL,4); side(k-.05,OY0+.85,OY0+2.6,[...H.GLASS,H.WARM[0]],4,m.pane); side(k+.1,OY0+2.65,OY0+3.6,C.PANEL,4); side(k-.05,OY0+3.65,OY0+5.3,H.GLASS,4,m.pane); side(k+.12,OY0+5.35,OY1+.5,C.PANEL,4); oct(k,OY1-.1,OY1+.1,0,m.deck); const TB=[],ap=k*Math.cos(Math.PI/8)+.16,w=2*k*Math.sin(Math.PI/8); for(let i=0;i<8;i++) for(let j=0;j<4;j++){ const g=H.GEO(.14,.44,w/4-.1); g.translate(ap,OY0+3.12,-w/2+(j+.5)*w/4); g.rotateY(i*Math.PI/4); g.translate(TX,0,TZ); TB.push(g); } mesh(TB,m.team);
      const r0=[]; for(let i=0;i<8;i++){ const a=i*Math.PI/4+Math.PI/8,b=a+Math.PI/4,P=(t,h)=>[TX+Math.cos(t)*k*.98,OY1+.5+h,TZ+Math.sin(t)*k*.98]; [.55,1.05].forEach(h=>r0.push([bg(P(a,h),P(b,h),.05,.05,4),[226,228,226]])); r0.push([bg(P(a,0),P(a,1.05),.06,.06,4),[226,228,226]]); } mesh(r0); dishAt(TX-3.2,OY1+.2,TZ-2.6,1.4,-2.1,-.5); C.acroof(TX+3,OY1+.1,TZ-1.2,2,{k:1.15}); }
    // upper deck, whip and lamps
    { const S=[]; [[49.2,2.1,1.5],[50.7,1.8,.3]].forEach(([a,r,h])=>{ for(let i=0;i<8;i++){ const g=H.GEO(.2,h-.05,r*.8); g.translate(r,a+h/2,0); g.rotateY(i*Math.PI/4); g.translate(TX,0,TZ); S.push([g,shade(C.PANEL[0],.1)]); } S.push([at(cy(r,r*.8,.3,8),TX,a,TZ),[190,194,192]]); }); [53.4,56].forEach((q,i)=>{ const r=1.7-i*.5; [[1,0],[0,1]].forEach(([a,b])=>{ S.push([bg([TX-r*a,q,TZ-r*b],[TX+r*a,q,TZ+r*b],.08,.08,4),[226,228,226]]); [-1,1].forEach(s=>S.push([bg([TX+s*r*a,q-1,TZ+s*r*b],[TX+s*r*a,q+.7,TZ+s*r*b],.07,.07,4),[226,228,226]])); }); }); for(let k=0;k<4;k++) S.push([bg([TX,MTOP-3.8+k*.95,TZ],[TX,MTOP-2.87+k*.95,TZ],.2-.03*k,.18-.03*k,6),k%2?[236,234,226]:C.ORANGE]); mesh(S); add(new THREE.SphereGeometry(.32,8,6),m.flame,TX,MTOP+.2,TZ); } }

  // ---------- vehicle wing: storehouse, black-and-white net wall below, white plaster above, gable to the forecourt ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1), hd=DOORS.map(([a,b])=>[a-.7,b+.7,0,5.1]);
    shutter(FX,...DOORS[0],.1,4.4,[176,180,176]); { const [a,b]=DOORS[1]; FX.bx(a,b,.05,4.4,-.6,.05,m.black); FX.bx(a,b,3.5,4.4,0,.3,m.dark); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); } DOORS.forEach(([a,b])=>{ hazard(FX,a-.6,a,0,4.5,0,.6,1); hazard(FX,b,b+.6,0,4.5,0,.6,1); FX.bb(L,a-.8,b+.8,4.4,5.05,0,.8,shade(C.POST,.1)); });
    C.namako(FX,GZ0,GZ1,.02,3.6,{holes:hd,p:1.8,w:.26}); C.wall(FX,GZ0,GZ1,3.6,GH,'plaster',{holes:hd}); H.truck(GX1+1.4,19.5,0,[104,114,76],'tarp');
    { const S=C.spread(GX0+.4,GX1-.4,5), hs=S.map(s=>C.kurawin(FZ,s,5.9,{w:1.3,h:1.5})), hk=[S[1]].map(s=>C.koshi(FZ,s-1.2,s+1.2,1.0,2.8,{step:.5})); hk.push(C.kuradoor(FZ,S[3],0,{w:1.8,h:2.7})); C.namako(FZ,GX0,GX1,.02,3.6,{holes:hk,p:1.8,w:.26}); C.wall(FZ,GX0,GX1,3.6,GH,'plaster',{holes:hs}); [FX,FZ].forEach((F,i)=>{ if(i) F.bb(L,GX0,GX1+.1,3.55,3.8,0,.36,C.WHT); }); C.wall(flip(face('z',GZ0)),MX1,GX1,.02,GH,'plaster',{}); }
    C.tileroof({x0:GX0+.6,x1:GX1,z0:GZ0,z1:GZ1,y:GH,h:4.1,over:1.0,kind:'irimoya',ax:'x',gable:'lattice',gold:0});
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12.2+j*2.5+.03,12.2+(j+1)*2.5-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: stone path, flag mast, clipped pines, plaster wall with a tiled coping, booth and boom ----------
  { const S=[],X=PX+.4; for(let i=0;i<14;i++) for(let j=0;j<3;j++) bb(S,X+i*1.42+.03,X+(i+1)*1.42-.03,0,.12,-2.4+j*1.6+.03,-2.4+(j+1)*1.6-.03,shade(pick(C.ISHI),.12)); bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.ISHI[2]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    C.niwaki(6.6,6.4,5.6,{k:1.15}); C.niwaki(8.2,-5.6,4.8,{k:1.1,dir:-1});
    const z=-4.6,x=21.2,o={x0:x-1.3,x1:x+1.3,z0:z-1.3,z1:z+1.3}; block(o.x0,o.x1,o.z0,o.z1,0,2.9,m.black); [face('x',o.x1),face('z',o.z1)].forEach((F,i)=>{ const c=i?x:z,h=C.koshi(F,c-.85,c+.85,1.2,2.4,{step:.42,warm:1}); C.wall(F,c-1.3,c+1.3,.02,2.9,'timber',{nx:2,foot:.9,rails:[],holes:[h]}); }); C.tileroof({...o,y:2.9,h:1.3,over:.6,kind:'hip',tw:.6,th:.55,band:1,eave:'wood',rs:.55});
    { const B=[]; bb(B,x-.3,x+.3,0,1.1,z+1.6,z+2.2,[60,64,66]); for(let i=0;i<8;i++) bb(B,x-.08,x+.08,.95,1.12,z+2.2+i*.7,z+2.9+i*.7,i%2?[230,230,226]:[196,40,34]); mesh(B); } C.dobei(22.4,3.6,22.4,9.8,2.3,{lines:3}); C.dobei(22.4,-8.4,22.4,-6.4,2.3,{lines:3}); }
  { const P=[]; drum(P,22.6,11.6,[104,114,76]); drum(P,22.2,12.9,BLU); mesh(P); }
  [-18,-12].forEach(z=>lampAt(face('x',MX1),z>-VZ?0:z,3.75)); lampAt(face('x',MX1),9.2,3.75); mesh(L); mesh(Q,m.sign);
  tufts([[-23.9,23.6],[23,22.6],[23.2,-22.8],[-6.6,-23.8],[6.5,10.4]]);
}});
}
