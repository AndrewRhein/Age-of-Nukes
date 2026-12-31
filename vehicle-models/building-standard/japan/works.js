// Japanese gun factory (jp-works), 4 × 4 tiles: the same plan as `works`. Kept: the long vaulted boring hall with its barrel door, the tall heat
// tower with a glowing barrel hanging in a glazed slot, crane arm and flue, the low shell shop, and the assembly pad in the sun where a towed howitzer
// is put together under a yellow gantry hoist (groups `hoist` and `chain`).
// Japanese: the vault is silver roof tile between white plaster end walls that rise in steps with tiled copings, over a black-and-white net wall,
// with the board 火砲工場 (gun factory); the heat tower is clad in charred black boards with a white crane house under a silver tiled hat; the shell
// shop is a white storehouse with a net wall; the flue is red and white; the howitzer wears two-tone paint.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const VX0=-20, VX1=6, VZ0=-6, VZ1=8, VE=13, VR=7;          // boring hall: box, eaves, vault rise
const VC=(VZ0+VZ1)/2, VHW=(VZ1-VZ0)/2+.4;                  // hall centre line and vault half span
const DZ0=VC-3.4, DZ1=VC+3.4, DH=9;                         // barrel door in the +X end
const TX0=-6, TX1=2, TZ0=-15, TZ1=-7, TH=32;                // heat-treatment tower
const SX0=-19, SX1=-.5, SZ0=VZ1, SZ1=15.5, SE=8.5;          // shell shop
const PX0=7.0, PX1=20.0, PZ0=-9.0, PZ1=9.6;                   // assembly pad
const GK=1.6, GX=13.5, GZ=.8, SY=1.4, CY=3.4, BY=4.5, DROP=.6, GAX=3.4, GBY=8.2;   // gun: drawn at 1.6 x real size about its centre, saddle bottom, cradle top, barrel axis (raised), hoist travel, gantry half span, gantry beam
const RIBX=[-18,-14,-10,-6,-2,2,5.6];                         // buttress positions
registerBuilding({ id:'jp-works', name:'Japanese Gun Factory', role:'Builds artillery · 4 × 4 tiles', dist:116, ty:14, seed:147,
// in the game the gantry hoist lowers the barrel toward the cradle and lifts it again, the chain paying out with it
anim:{ frames:16, fps:5, run(root,t){ const d=DROP*(1-Math.cos(2*Math.PI*t))/2, h=root.getObjectByName('hoist'), c=root.getObjectByName('chain'); if(!h) return; h.position.y=h.userData.y0-d; c.scale.y=c.userData.len+d; } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,glaze,hazard,shutter,mesh,block,pipe,YEL,BLU,RED,drum,rounds,tufts}=H, L=[], Q=[];
  const W=C.WHT, DK=[52,60,66], LT=[255,226,160], bar=(a,b,r,mt=m.steel)=>add(bg(a,b,r,r,8),mt), lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.9,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.84,LT); };

  // ---------- boring hall: charred boards and plaster to the eaves, vault of silver tiles ----------
  { block(VX0,VX1,VZ0,VZ1,0,VE,m.black); H.extrude([...Array(17)].map((_,i)=>{ const a=i/16*PI; return [VC-Math.cos(a)*(VHW-.35),VE+Math.sin(a)*(VR-.25)]; }),VX1-VX0-.4,m.black,0,H.root,0).rotation.set(0,-PI/2,0); { const k=H.root.children; k[k.length-1].position.set((VX0+VX1)/2,0,0); }
    const FZ=face('z',VZ1), NZ=flip(face('z',VZ0)), n=6, A=i=>[Math.cos(i/n*PI/2)*(VHW+(i?0:.55)),VE+Math.sin(i/n*PI/2)*VR-(i?0:.35)];
    for(let i=0;i<n;i++){ const [r0,y0]=A(i),[r1,y1]=A(i+1); [1,-1].forEach(s=>C.hisashi(face('z',VC+s*r1),VX0+.35,VX1-.35,y0+.06,s*(r0-r1+.12),{h:y1-y0+.05,tw:.92,th:.8,brackets:0,eave:'white',band:i?0:1})); }
    { const R1=[],X0=VX0+.4,X1=VX1-.4,k=22; for(let i=0;i<k;i++){ const p=X0+(X1-X0)*i/k+.03,q=X0+(X1-X0)*(i+1)/k-.03; bb(R1,p,q,VE+VR,VE+VR+.62,VC-.42,VC+.42,shade(pick(C.KAWARA),.12)); bb(R1,p,q,VE+VR+.62,VE+VR+.9,VC-.56,VC+.56,shade(C.KAWARA[0],.1)); bb(R1,p,q,VE+VR+.2,VE+VR+.32,VC-.47,VC+.47,W); } mesh(R1); }
    [-14.5,-7,.5].forEach(x=>C.koshiyane(x,VC,VE+VR+.2,3.6,2.4,{h:1.15,ax:'x'}));
    const hw=C.mado(FZ,C.spread(VX0+.4,VX1-.4,9),[11.3],2.3,1.6,{warm:.2}); C.wall(FZ,VX0,VX1,.02,9.6,'yaki',{}); C.wall(FZ,VX0,VX1,9.6,VE,'plaster',{holes:hw}); C.wall(NZ,VX0,VX1,.02,VE,'yaki',{}); FZ.bb(L,VX0,VX1,9.45,9.75,0,.42,W); RIBX.forEach(x=>{ FZ.bb(L,x-.22,x+.22,.5,VE-.3,0,.5,shade(C.POST,.1)); FZ.bb(L,x-.4,x+.4,0,.55,0,.8,C.ISHI[2]); }); }

  // ---------- stepped white end walls with tiled copings; the sun end carries net wall, barrel door and board ----------
  { const ST=[[VHW+.1,VE+2.6],[5.9,VE+5.2],[4.1,VE+7.3],[2.2,VE+8.9]], EX=face('x',VX1), top=z=>{ const a=Math.abs(z-VC); let t=VE+.6; ST.forEach(([r,y])=>{ if(a<=r) t=y; }); return t-.03; };
    [[VX1-.9,VX1,EX],[VX0,VX0+.9,flip(face('x',VX0))]].forEach(([a,b,F],e)=>{ ST.forEach(([r,y],i)=>{ block(a+.05,b-.05,VC-r+.05,VC+r-.05,i?ST[i-1][1]-.1:0,y,m.black); const y0=i?ST[i-1][1]:VE+.2, r1=i<3?ST[i+1][0]:0;
        [1,-1].forEach(s=>{ const E=s>0?face('z',VC+r-.05):flip(face('z',VC-r+.05)); C.wall(E,a,b,y0,y,'plaster',{tw:.9}); const z0=VC+s*r1,z1=VC+s*(r+.25),k=Math.max(1,Math.round(Math.abs(z1-z0)/.7)); for(let j=0;j<k;j++){ const p=z0+(z1-z0)*j/k,q=z0+(z1-z0)*(j+1)/k; bb(L,a-.3,b+.3,y+.05,y+.35,Math.min(p,q)+.03,Math.max(p,q)-.03,shade(pick(C.KAWARA),.12)); bb(L,a+.18,b-.18,y+.35,y+.68,Math.min(p,q)+.03,Math.max(p,q)-.03,shade(C.KAWARA[0],.12)); } bb(L,a-.15,b+.15,y-.1,y+.05,Math.min(z0,z1),Math.max(z0,z1)-.05,W); }); });
      const hd=e?[]:[[DZ0-.8,DZ1+.8,0,DH+.75],...C.mado(F,[VC-1.6,VC+1.6],[VE+5.3],1.9,1.7,{warm:.6,q:C.POST})]; C.namako(F,VZ0,VZ1,.02,4.4,{p:2.1,w:.3,holes:hd}); C.wall(F,VZ0,VZ1,4.4,VE+.6,'plaster',{holes:hd}); ST.forEach(([r,y],i)=>C.wall(F,VC-r,VC+r,i?ST[i-1][1]:VE+.6,y,'plaster',{holes:hd})); });
    shutter(EX,DZ0,DZ1,.1,DH,[142,48,40]); hazard(EX,DZ0-.6,DZ0,0,DH+.1,0,.6,1); hazard(EX,DZ1,DZ1+.6,0,DH+.1,0,.6,1); EX.bb(L,DZ0-1,DZ1+1,DH,DH+.7,0,.9,shade(C.POST,.1)); [[VZ0,DZ0-.9],[DZ1+.9,VZ1]].forEach(([p,q])=>EX.bb(L,p,q,4.3,4.6,0,.36,W)); C.hsign(EX,VC,VE+1.1,'火砲工場',{size:2.65,style:'white'}); [DZ0-1.5,DZ1+1.5].forEach(s=>lamp(EX,s,8)); }

  // ---------- heat tower: charred boards, glazed slot with a barrel hanging inside, white crane house under a tiled hat ----------
  { const slot=[TZ0+1.9,TZ1-2.5,4.5,TH-2.6], RX=TX1-1.8, zc=(slot[0]+slot[1])/2; const FX=face('x',TX1), FZ=face('z',TZ1), B=flip(face('x',TX0)), N=flip(face('z',TZ0));
    block(TX0,RX,TZ0,TZ1,0,TH,m.slab); block(RX,TX1,TZ0,slot[0],0,TH,m.slab); block(RX,TX1,slot[1],TZ1,0,TH,m.slab); block(RX,TX1,slot[0],slot[1],0,slot[2],m.slab); block(RX,TX1,slot[0],slot[1],slot[3],TH,m.slab);
    bx(RX,RX+.2,slot[2],slot[3],slot[0],slot[1],m.inC); bx(RX,TX1,slot[2],slot[2]+.15,slot[0],slot[1],m.inC);
    C.wall(FX,TZ0,TZ1,.02,TH,'yaki',{holes:[[slot[0]-.1,slot[1]+.1,slot[2]-.1,slot[3]+.1]]}); { const hs=C.mado(FZ,[-2],[24,28.6],2.6,1.6,{warm:.3,q:C.POST}); C.wall(FZ,TX0,TX1,VE+3,TH,'yaki',{holes:hs}); } C.wall(B,TZ0,TZ1,.02,TH,'yaki',{}); C.wall(N,TX0,TX1,.02,TH,'yaki',{});
    { const G=[]; [slot[0],slot[1]].forEach(s=>FX.bb(G,s-.2,s+.2,slot[2],slot[3],0,.45,W)); for(let yy=slot[2];yy<=slot[3]+.01;yy+=(slot[3]-slot[2])/7) FX.bb(G,slot[0],slot[1],yy-.1,yy+.1,0,.4,W); FX.bb(G,zc-.06,zc+.06,slot[2],slot[3],0,.3,W); mesh(G); }
    // the hanging barrel, glowing at its lower end where it leaves the furnace, on a two-fall hook
    add(cy(.5,.5,slot[3]-slot[2]-6,14),m.dark,TX1-.9,(slot[2]+slot[3])/2+1.4,zc); add(cy(.56,.6,2.4,14),m.flame,TX1-.9,slot[2]+2.9,zc); add(cy(.62,.62,.5,14),m.steel,TX1-.9,slot[3]-2.6,zc);
    [-.25,.25].forEach(o=>bar([TX1-.9,slot[3]-2.4,zc+o],[TX1-.9,slot[3]+.2,zc+o],.05,m.dark)); { const Q=[]; bb(Q,RX+.3,RX+.5,slot[2]+.3,slot[2]+1.4,slot[0]+.2,slot[1]-.2,[255,150,60]); for(let yy=slot[2]+5;yy<slot[3];yy+=6) bb(Q,RX+.2,RX+.6,yy,yy+.2,slot[0]+.3,slot[1]-.3,[255,236,190]); mesh(Q,m.sign); }
    for(let yy=6.4;yy<TH;yy+=6.4){ FX.bb(L,TZ0-.1,slot[0]-.2,yy-.15,yy+.15,0,.45,W); FX.bb(L,slot[1]+.2,TZ1+.1,yy-.15,yy+.15,0,.45,W); if(yy>VE+VR) FZ.bb(L,TX0-.1,TX1+.1,yy-.15,yy+.15,0,.45,W); } [[TX1,TZ1],[TX1,TZ0],[TX0,TZ1]].forEach(([x,z])=>bb(L,x-.25,x+.28,x===TX0?VE+4:0,TH,z-.28,z+.25,shade(C.POST,.1)));
    // furnace annex: fair-faced concrete, louvres, short flue
    { const x0=TX1,x1=VX1-.4,z0=TZ0+.6,z1=VZ0,h=6.4,AX=face('x',x1),K=[]; block(x0,x1,z0,z1,0,h,m.slab); C.wall(AX,z0,z1,.02,h,'conc',{holes:[[z0+1,z0+4.6,1.4,5.2]]}); C.wall(flip(face('z',z0)),x0,x1,.02,h,'conc',{}); AX.bx(z0+.9,z0+4.7,1.3,5.3,0,.15,m.black); for(let i=0;i<7;i++) AX.bb(K,z0+1,z0+4.6,1.5+i*.53,1.8+i*.53,.1,.5,[190,196,196]); mesh(K); const ff=C.tileroof({x0:x0-.4,x1,z0,z1,y:h,h:.6,run:.6,over:.6,kind:'skirt',tw:.7,th:.55}).top; C.acroof(x1-1.9,ff,z1-2.9,2,{k:1.3}); C.rwstack(x0+1.4,z0+1.6,h+5.6,.55,{y0:ff,bands:2,bh:1.8,team:0}); }
    // crane house
    const y=TH, o={x0:TX0-.6,x1:TX1+.6,z0:TZ0-.6,z1:TZ1+.6}; block(o.x0,o.x1,o.z0,o.z1,y,y+4,m.black); [[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]].forEach(([F,p,q],i)=>{ const h=i<2?[C.koshi(F,p+1.2,q-1.2,y+1.3,y+3,{warm:.5,step:.55})]:[]; C.wall(F,p,q,y,y+4,'plaster',{holes:h}); F.bb(L,p-.1,q+.1,y-.1,y+.3,0,.35,shade(C.POST,.1)); });
    C.tileroof({...o,y:y+4,h:3.6,over:1,kind:'irimoya',ax:'z',gable:'lattice',tw:.8,th:.7}); { const L=[],zc=(TZ0+TZ1)/2-.6; bb(L,TX1-1,TX1+3.2,y+2.9,y+3.7,zc-.35,zc+.35,[222,160,38]); bb(L,TX1+2.2,TX1+3.0,y+2.2,y+2.9,zc-.5,zc+.5,[60,64,66]); [-.2,.2].forEach(o=>L.push([bg([TX1+2.6,y+2.2,zc+o],[TX1+2.6,y-3.2,zc+o],.05,.05,4),[40,40,40]])); bb(L,TX1+2.3,TX1+2.9,y-3.8,y-3.2,zc-.3,zc+.3,[222,160,38]); L.push([bg([TX1-1,y+3.7,zc],[TX1+3.2,y+3.7,zc],.08,.08,4),[30,28,26]]); mesh(L); } add(new THREE.SphereGeometry(.3,8,6),m.lamp,TX1+3.2,y+4.0,(TZ0+TZ1)/2-.6);
    C.rwstack(TX0-1.4,TZ0+2.2,TH+7,1.05,{bands:5,bh:2.6}); [8,16,24,TH-1].forEach(yy=>bb(L,TX0-1.2,TX0,yy,yy+.3,TZ0+2,TZ0+2.4,[92,98,100]));
    const Q=[]; for(let yy=.5;yy<TH;yy+=.55) FX.bb(Q,TZ1-1.6,TZ1-.8,yy,yy+.09,.3,.42,DK); [TZ1-1.65,TZ1-.8].forEach(s=>FX.bb(Q,s,s+.1,.3,TH+.2,.28,.44,DK)); [6,12,18,24,30].forEach(yy=>FX.bb(Q,TZ1-1.9,TZ1-.5,yy,yy+.12,.2,1.0,YEL)); mesh(Q);  }

  // ---------- shell shop: white storehouse on a net wall, long tiled gable roof ----------
  { const o={x0:SX0,x1:SX1,z0:SZ0,z1:SZ1-.2}, FZ=face('z',o.z1), FX=face('x',SX1), dr=C.kuradoor(FZ,-8.2,0,{w:1.9,h:2.8}), hs=[-16.6,-12.6,-4].map(s=>C.kurawin(FZ,s,5.2,{w:1.4,h:1.4})); C.kura(o,0,7.6,{rh:2.7,ax:'x',p:1.9,over:.65,tw:.85,hx:[[SZ0+.8,SZ1-1,0,6]],hz:[dr,...hs]}); const p=SZ0+1.4,q=SZ1-1.6; shutter(FX,p,q,.1,5.4,[196,202,202]); hazard(FX,p-.6,p,0,5.5,0,.55,1); hazard(FX,q,q+.6,0,5.5,0,.55,1); FX.bb(L,p-.8,q+.8,5.4,6,0,.85,shade(C.POST,.1)); C.hisashi(FZ,-9.9,-6.5,3.3,1.2,{tw:.6,th:.55}); [-14.6,-3].forEach(s=>lamp(FZ,s,3.7)); }

  piece(H);
  { const P=[]; [VX0+.4,4].forEach(x=>pipe(L,[[x,VE-.4,VZ1+.55],[x,x>0?.2:8.6,VZ1+.55]],.13,W)); rounds(P,SX1+2.4,SZ1-1.6); rounds(P,SX1+4.8,SZ1-1.6,1.2); drum(P,PX0+.8,PZ0-.9,BLU); drum(P,PX0+2.0,PZ0-.8,RED); drum(P,SX1+1.2,SZ1-.8,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign); tufts([[VX0-.6,VZ1+.4],[PX1+.4,PZ0-.6],[TX0-1,TZ1+1],[SX0-.4,SZ1+.4]]);
}});

// The gun on the assembly pad: a towed howitzer along z, muzzle toward -z. The barrel hangs from the hoist over the cradle (group 'hoist', chain 'chain').
function piece(H){ const {m,add,bx,mesh,bb,bg,at,cy,GEO,group,shade,pick,PRIMER,YEL,THREE,PI,c8,wheel,block}=H;
  const OL=[104,116,76], OD=[86,96,62], DK=[52,58,62], ST=[150,156,160], burnt=0, BRN=[112,84,60], q=c=>burnt?shade([74,70,66],.15):shade(c,.08);
  block(PX0,PX1,PZ0,PZ1,0,burnt?.3:.4,burnt?m.rub:m.slab); const y0=burnt?.3:.4, Yt=y0;
  if(!burnt){ const L=[]; for(let i=0;i<5;i++) for(let j=0;j<6;j++) bb(L,PX0+i*(PX1-PX0)/5+.04,PX0+(i+1)*(PX1-PX0)/5-.04,y0,y0+.1,PZ0+j*(PZ1-PZ0)/6+.04,PZ0+(j+1)*(PZ1-PZ0)/6-.04,shade([166,164,158],.15)); 
    // painted bay lines and hazard corners
    [[PX0+.4,PZ0+.4],[PX1-.4,PZ0+.4],[PX1-.4,PZ1-.4],[PX0+.4,PZ1-.4]].forEach(([x,z])=>{ bb(L,x-.3,x+.3,y0+.1,y0+.14,z-.06,z+.06,YEL); bb(L,x-.06,x+.06,y0+.1,y0+.14,z-.3,z+.3,YEL); }); mesh(L); }
  const n0=H.root.children.length; core();
  // everything of the gun is drawn at real size, then scaled up about its centre on the pad
  { const r=H.root, k=r.children.slice(n0), g=new THREE.Group(); g.position.set(GX,Yt,GZ); g.scale.setScalar(GK); k.forEach(o=>{ r.remove(o); o.position.x-=GX; o.position.y-=Yt; o.position.z-=GZ; o.userData.y0=o.position.y; g.add(o); }); r.add(g); }
  finish();
  function core(){ const L=[], tz=GZ+4.4;
  // screw jack stands under the saddle and A-trestles under the trails
  const jack=(x,z,h)=>{ bb(L,x-.32,x+.32,Yt,Yt+.12,z-.32,z+.32,q(YEL)); L.push([at(cy(.13,.2,h-.3,8),x,Yt+.12+(h-.3)/2,z),q(YEL)]); bb(L,x-.22,x+.22,Yt+h-.18,Yt+h,z-.22,z+.22,q(DK)); };
  const trestle=(x,z,h)=>{ [-.55,.55].forEach(o=>L.push([bg([x+o,Yt,z-.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)],[bg([x+o,Yt,z+.5],[x+o*.3,Yt+h,z],.07,.07,4),q(YEL)])); bb(L,x-.4,x+.4,Yt+h-.06,Yt+h+.08,z-.12,z+.12,q(DK)); };
  const sad=burnt?[0,-(SY-.3)+.55,.32]:[0,0,0];   // tipped saddle: dropped off its jacks and rolled
  // saddle (lower carriage) on jacks, bare axle stubs with hubs: the wheels are off
  const S=[]; if(!burnt) [-.9,.9].forEach(o=>[GZ-.8,GZ+.6].forEach(z=>jack(GX+o,z,SY-Yt)));
  bb(S,-1.25,1.25,0,.8,-1.2,1.0,q(OL)); bb(S,-1.32,1.32,.8,.95,-1.3,1.1,q(OD)); bb(S,-1.28,-.1,.1,.78,.6,1.04,q(BRN)); bb(S,1.22,1.29,.05,.75,-.9,.3,q(BRN)); bb(S,-.7,.7,-.25,0,-.6,.4,q(DK));
  [-1,1].forEach(s=>{ S.push([at(cy(.16,.16,.75,10),s*1.62,-.2,-.1,0,0,PI/2),q(ST)],[at(cy(.42,.42,.16,14),s*2.02,-.2,-.1,0,0,PI/2),q(DK)]); for(let k=0;k<6;k++){ const a=k/6*2*PI; S.push([at(cy(.05,.05,.1,6),s*2.12,-.2+Math.sin(a)*.28,-.1+Math.cos(a)*.28,0,0,PI/2),q(ST)]); } });
  // split trails toward +z: one painted, one still in red primer
  [-1,1].forEach(s=>{ const c=s<0?OL:PRIMER[0]; S.push([bg([s*.8,.5,.9],[s*(burnt?1.8:2.1),(burnt?-.9:-.1),4.6],.3,.24,4),q(c)]); S.push([at(GEO(.9,.7,.12),s*(burnt?1.8:2.15),(burnt?-1.0:-.3),4.95),q(DK)]); });
  if(!burnt){ [-2.02,2.02].forEach(o=>trestle(GX+o,tz,.62)); mesh(L); }
  // cheeks and cradle with recoil cylinders (not in b3)
  { [-1,1].forEach(s=>bb(S,s*.62-.12,s*.62+.12,.95,CY-SY+.2,-1.0,.7,q(BRN))); [-1,1].forEach(s=>S.push([at(cy(.3,.3,.3,12),s*.8,CY-SY-.25,-.3,0,0,PI/2),q(DK)]));
    bb(S,-.5,.5,CY-SY-.55,CY-SY-.05,-3.6,1.2,q(DK)); [-.32,.32].forEach(o=>S.push([at(cy(.17,.17,4.0,10),o,CY-SY+.12,-1.4,PI/2,0,0),burnt?q(ST):[214,218,216]]));
    // elevating gear quadrant on the left cheek
    S.push([at(cy(.7,.7,.1,16,1),-.78,CY-SY-.6,-.1,0,0,PI/2),q(DK)]); }
  const sg=mesh(S); sg.position.set(GX,SY+sad[1],GZ); sg.rotation.z=sad[2];
  // the gantry: two A-frame legs on castors, a yellow box beam with a team band, a trolley and chain hoist
  const gz=GZ-2.3, G=[];
  if(!burnt){ [-1,1].forEach(s=>{ const x=GX+s*GAX; [-1.5,1.5].forEach(o=>G.push([bg([x,Yt+.5,gz+o],[x,GBY-.2,gz],.17,.17,6),YEL])); bb(G,x-.25,x+.25,Yt+.35,Yt+.6,gz-1.8,gz+1.8,YEL); [-1.6,1.6].forEach(o=>G.push([at(cy(.18,.18,.16,10),x,Yt+.2,gz+o,PI/2,0,0),DK])); G.push([bg([x,Yt+2.8,gz-1.0],[x,Yt+2.8,gz+1.0],.06,.06,4),YEL]); });
    bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.2,GBY+.5,gz-.3,gz+.3,YEL); bb(G,GX-GAX-.6,GX+GAX+.6,GBY+.5,GBY+.62,gz-.36,gz+.36,shade(YEL,.05)); bb(G,GX-GAX-.6,GX+GAX+.6,GBY-.32,GBY-.2,gz-.36,gz+.36,shade(YEL,.05));
    for(let i=0;i<5;i++){ const x=GX-GAX+.4+i*(2*GAX-.8)/4; [-1,1].forEach(o=>bb(G,x-.05,x+.05,GBY-.2,GBY+.5,gz+o*.31-.03,gz+o*.31+.03,shade(YEL,.12))); }
    // trolley and chain hoist body
    bb(G,GX-.6,GX+.6,GBY-.45,GBY-.2,gz-.5,gz+.5,DK); bb(G,GX-.4,GX+.4,GBY-1.3,GBY-.45,gz-.42,gz+.42,[208,150,40]); bb(G,GX+.4,GX+.75,GBY-1.1,GBY-.6,gz-.25,gz+.25,DK);
    mesh(G); bx(GX-1.4,GX+1.4,GBY-.05,GBY+.35,gz+.31,gz+.36,m.team);
    // chain from the hoist to the hook, scaled by the anim
    const top=GBY-1.3, hookY=BY+1.5, len=top-hookY, C=[]; C.push([at(cy(.045,.045,1,5),0,-.5,0),[60,58,54]],[at(cy(.045,.045,1,5),.12,-.5,0),[60,58,54]]); const ch=mesh(C); ch.name='chain'; ch.position.set(GX,top,gz); ch.scale.y=len; ch.userData.len=len;
    // hook block, spreader bar, slings and the barrel: one group the anim lowers
    const hg=group(0,0,0); hg.name='hoist'; const B=[];
    bb(B,GX-.26,GX+.26,hookY-.5,hookY,gz-.2,gz+.2,[208,150,40]); B.push([at(new THREE.TorusGeometry(.18,.06,6,10,PI*1.4),GX,hookY-.65,gz),[60,58,54]]);
    bb(B,GX-.1,GX+.1,BY+.9,BY+1.05,gz-1.9,gz+1.9,DK); [-1.8,1.8].forEach(o=>{ B.push([bg([GX,hookY-.7,gz],[GX,BY+1.05,gz+o],.04,.04,4),[60,58,54]],[bg([GX,BY+.9,gz+o],[GX,BY+.25,gz+o],.09,.09,4),[214,140,40]]); });
    // barrel: open breech ring at the back, plain muzzle (the brake is still on the pallet)
    const z0=GZ+1.6, z1=GZ-5.4, BS=[178,184,186]; B.push([at(cy(.34,.38,z0-z1-.6,18),GX,BY,(z0+z1)/2-.3,PI/2,0,0),BS]); for(let k=0;k<3;k++) B.push([at(cy(.42,.42,.22,18),GX,BY,GZ-.6-k*1.0,PI/2,0,0),[140,146,150]]);
    B.push([at(cy(.6,.6,.8,18),GX,BY,z0-.4,PI/2,0,0),[120,126,130]],[at(cy(.32,.32,.08,14),GX,BY,z0+.02,PI/2,0,0),[18,18,18]],[at(cy(.31,.31,.1,16),GX,BY,z1+.05,PI/2,0,0),[60,62,60]]);
    B.push([at(cy(.44,.44,.14,18),GX,BY,GZ-4.6,PI/2,0,0),[222,160,38]]); // yellow inspection tag near the muzzle
    add(H.merge(B),m.any,0,0,0,hg);
  }
  }
  function finish(){ const P=[]; 
    // wheels off and stacked, muzzle brake and breech block on a pallet
    wheel(P,PX1-1.6,PZ1-1.6,2);
    { const px=PX1-1.9,pz=PZ1-5.0; bb(P,px-1.4,px+1.4,Yt,Yt+.25,pz-.9,pz+.9,[150,120,84]); bb(P,px-1.2,px,Yt+.25,Yt+.95,pz-.7,pz+.7,q(OD)); [-.5,.5].forEach(o=>bb(P,px-1.05,px-.15,Yt+.4,Yt+.8,pz+o-.12,pz+o+.12,q(DK))); bb(P,px+.3,px+1.1,Yt+.25,Yt+.85,pz-.5,pz+.5,q(ST)); }
    // floodlight mast on the far corner, cable reel to the hoist
    if(!burnt){ P.push([bg([PX1-.6,0,PZ0-.6],[PX1-.6,10,PZ0-.6],.17,.11,8),[196,204,208]]); bb(P,PX1-.95,PX1-.25,0,.35,PZ0-.95,PZ0-.25,[180,180,174]); bb(P,PX1-.85,PX1-.25,9.9,10.4,PZ0-1.45,PZ0+.25,[60,68,74]); }
    mesh(P); if(!burnt){ const Q=[]; bb(Q,PX1-.95,PX1-.85,9.98,10.32,PZ0-1.35,PZ0+.15,[255,240,200]); mesh(Q,m.sign); } }
}
}
