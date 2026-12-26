// Chinese bowling hall (cn-shop-bowling), 4 × 4 tiles: the counterpart of the Bowling Alley on the same plan.
// Kept: the long lane hall under a low barrel vault, the pin-and-ball picture sign on the shaded side, a glass lobby on the sunny front
// under a zig-zag roof of four folds, the tall sign pylon at the corner with a giant pin and ball on top, the arrow pointing at the doors.
// Chinese: the folds are four small tiled gables side by side on red columns, the vault is grey-green sheet between red ribs with a tiled
// eave along the street, white render over grey brick, lattice windows, 保龄球馆 (bowling hall) down the pylon and over the lobby.
{
// ---------- shared by every state (metres) ----------
const HX0=-19, HX1=4, HZ0=-15, HZ1=13, HE=9, RISE=3.6;           // lane hall box, wall top, vault rise
const VC=(HZ0+HZ1)/2, VH=(HZ1-HZ0)/2+.4;                          // vault centre line and half span (as the kit draws it)
const LX0=HX1, LX1=14, LF=16, LZ0=-12, LZ1=10, FW=5.5;            // lobby: back, glass line, roof front edge, ends, fold width
const YV0=6.6, SL=0, FR=1.9;                                    // lobby roof: valley height at the back, upsweep per metre, fold depth
const PX=13.2, PZ=-14.2, PT=20.2, PS=1.2;                          // sign pylon foot, platform height, pin scale (9 m pin x PS)                          // sign pylon foot, platform height, pin height
const DOOR=[-2.6,.6];
const ARY=14.4, ARX=-7.6;                                          // Googie arrow: height and end of the shaft (z)                                             // lobby entrance (z)
const tri=z=>{ const t=((z-LZ0)/FW)%1; return 1-Math.abs(t*2-1); };
const roofY=(x,z)=>YV0+(x-LX0)*SL+FR*tri(z);                      // top of the folded plate
const vaultY=z=>HE+RISE*Math.sqrt(Math.max(0,1-((z-VC)/VH)**2));   // top of the lane hall vault
const CREAM=[[236,234,225],[226,224,215],[243,241,233],[218,216,206],[231,229,220]];
const TURQ=[[124,34,27],[112,30,25],[136,40,31]], RD=TURQ[0], GLD=[236,196,104];
const STONE=[[176,160,136],[150,136,116],[190,176,152],[138,124,106],[164,146,122]];
const ORANGE=[176,46,34], W=[236,236,230], DK=[46,50,54], LT=[255,226,160];
// chaser bulbs: three phases, each built lit (named chaseOn<p>) and dull (chaseOff<p>, hidden); the animation darkens one phase at a time
const BULB=[255,214,120], BULD=[118,104,82], CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; });
const PROF=[[0,.61],[.45,.84],[.9,1.02],[1.35,1.16],[1.8,1.28],[2.25,1.37],[2.7,1.43],[3.15,1.42],[3.6,1.36],[4.05,1.24],[4.5,1.06],[4.95,.84],[5.4,.65],[5.75,.56],[6.0,.54],[6.2,.55],[6.45,.58],[6.7,.62],[7.15,.69],[7.6,.74],[8.05,.76],[8.5,.71],[8.8,.56],[9.0,.18]];
// every tiled roof, shared by all states: fold(i) are the four gables over the lobby, cap is the eave under the pin
const CX=LF-1.1, fold=(CK,i)=>({x0:LX0,x1:CX,z0:LZ0+i*FW,z1:LZ0+(i+1)*FW,y:YV0,h:FR,over:.42,lift:0,flare:0,kind:'gable',ax:'x',cols:CK.GREY_TILE,tw:.78,th:.8,band:0,rs:.62,gable:TURQ});
const capR=CK=>({x0:PX-1.45,x1:PX+1.45,z0:PZ-1.45,z1:PZ+1.45,y:PT-.75,h:.8,run:.55,over:.8,lift:.5,flare:.15,kind:'skirt',cols:CK.GREY_TILE,tw:.6,th:.6,band:0});
const colz=i=>Math.min(LZ1-.4,Math.max(LZ0+.4,LZ0+i*FW)), cols=(CK,sel=[0,1,2,3,4],h=YV0-.05)=>CK.pillars(sel.map(i=>[CX-.1,colz(i)]),0,h,.3);
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
// the kit's barrel vault with its sheets tinted grey-green
const gvault=(H,...a)=>{ const n=H.root.children.length; H.vault(...a); const c=H.root.children[n].geometry.attributes.color; for(let i=0;i<c.count;i++) c.setXYZ(i,c.getX(i)*.86,c.getY(i)*1.04,c.getZ(i)*.84); };
const RED_ROWS=[13,15];                                           // neck stripes on the pin

const kit=H=>{ const {THREE,m,PI,V,R,J,cy,at,bg,shade,pick,mesh,GEO,bb,face,skin,add,merge,group,dome}=H, CK=CN(H);
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  // block letters; on an x face the text runs toward -z so it reads left to right from the street
  const FONT={B:[[0,0,.22,1],[0,.88,.74,1],[0,.44,.72,.56],[0,0,.78,.12],[.72,.56,.94,.88],[.78,.12,1,.44]],O:[[0,0,.22,1],[.78,0,1,1],[0,0,1,.12],[0,.88,1,1]],
    W:[[0,0,.21,1],[.79,0,1,1],[.4,0,.6,.62],[0,0,1,.12]],L:[[0,0,.22,1],[0,0,1,.13]],A:[[0,0,.22,.88],[.78,0,1,.88],[.06,.86,.94,1],[0,.42,1,.54]],
    N:[[0,0,.22,1],[.78,0,1,1],[.22,.62,.4,.9],[.4,.38,.6,.66],[.6,.12,.78,.4]],E:[[0,0,.22,1],[0,.88,1,1],[0,.44,.8,.56],[0,0,1,.12]],S:[[0,.88,1,1],[0,.5,.22,.94],[0,.44,1,.56],[.78,.06,1,.5],[0,0,1,.12]]};
  const glyph=(F,G,ch,sL,y0,w,h,d0,d1,q)=>{ const dir=F.ax==='x'?-1:1; FONT[ch].forEach(([a,b,c,d])=>{ const s0=sL+dir*a*w,s1=sL+dir*c*w; F.bb(G,Math.min(s0,s1)+.02,Math.max(s0,s1)-.02,y0+b*h+.02,y0+d*h-.02,d0,d1,q); }); };
  const word=(F,txt,c,y0,w,h,gap,d0,d1,q)=>{ const G=[],dir=F.ax==='x'?-1:1,tot=txt.length*w+(txt.length-1)*gap; [...txt].forEach((ch,i)=>glyph(F,G,ch,c-dir*tot/2+dir*i*(w+gap),y0,w,h,d0,d1,q)); mesh(G,m.sign); };
  // giant bowling pin of small curved panels, white with two red neck stripes; returns the group
  const pin=(x,y,z,{par,burnt=0,upto=PROF.length-1,from=0}={})=>{ const g=group(x,y,z,par), L=[], n=14, C=[], WH=burnt?[[196,190,180],[150,144,136],[214,208,198],[120,114,108]]:[[244,242,236],[236,234,228],[250,248,244],[230,228,222]], RD=burnt?[[120,56,44]]:[[204,46,36],[190,40,32]]; g.scale.setScalar(PS);
    for(let j=from;j<Math.min(upto,PROF.length-1);j++){ const [y0,r0]=PROF[j],[y1,r1]=PROF[j+1], q=RED_ROWS.includes(j)?RD:WH;
      for(let i=0;i<n;i++){ const p=(i+(j%2)*.5)/n*2*PI; L.push([new THREE.LatheGeometry([new THREE.Vector2(r0,y0+.02),new THREE.Vector2(r1,y1-.02)],1,p,2*PI/n*.96),shade(pick(q),.1)]); }
      C.push(new THREE.Vector2(Math.max(.05,r0*.97),y0),new THREE.Vector2(Math.max(.05,r1*.97),y1)); }
    add(merge(L),m.any,0,0,0,g); if(C.length) add(new THREE.LatheGeometry(C,n),burnt?m.dark:m.steel,0,0,0,g); if(upto>=PROF.length-1) add(new THREE.SphereGeometry(.3,10,6),m.white,0,8.95,0,g); return g; };
  // flagstone veneer: irregular courses of warm stone
  const flag=(F,s0,s1,y0,y1,o={})=>CK.brick(F,s0,s1,y0,y1,{len:.9,h:.4,...o});
  const cream=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:1.25,th:1.7,cols:CREAM,...o});
  const conc=(F,s0,s1,y0,y1,o={})=>CK.brick(F,s0,s1,y0,y1,{len:.95,h:.42,...o});
  // lattice window with a stone sill
  const star=(F,s,y,r,L)=>{ CK.latwin(F,s-1.5,s+1.5,y-1.3,y+1.3,{nx:3,ny:2}); F.bb(L,s-1.8,s+1.8,y-1.65,y-1.42,0,.5,[206,200,186]); };
  const plates=(f0=0,f1=4)=>{ for(let i=f0;i<f1;i++) CK.tileroof(fold(CK,i)); };
  return {flip,word,pin,flag,cream,conc,star,plates};
};

registerBuilding({ id:'cn-shop-bowling', name:'Chinese Bowling Hall', role:'Bowling hall with a giant pin sign · 4 × 4 tiles', dist:94, ty:10.5, seed:121,
// the pylon's bulbs chase: down both edges of the BOWL board and along the arrow to the doors, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },
build(H){
  const {m,PI,THREE,add,cy,at,bg,shade,pick,mesh,GEO,bb,bx,face,skin,block,vault,glaze,trim,posts,unit,pipe,dome,stack,STEEL,YEL,CONC}=H, CK=CN(H), {flip,word,pin,flag,cream,conc,star,plates}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), BK=flip(face('x',HX0)), NZ=flip(face('z',HZ0));
  // ---------- lane hall: concrete plinth, cream panels, low barrel vault ----------
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); gvault(H,HX0,HX1,HZ0,HZ1,HE,RISE,'x',m.slab,{n:12,ov:.5});
  conc(ZF,HX0+.1,HX1-.1,.05,2.2,{holes:[[-16,-14,0,3.2],[-1.2,.8,0,3.2]]}); cream(ZF,HX0+.1,HX1-.1,2.2,HE-.1,{holes:[[-16,-14,0,3.2],[-1.2,.8,0,3.2],[-12.6,-3.4,3.6,7.6]]});
  conc(BK,HZ0+.1,HZ1-.1,.05,2.2); cream(BK,HZ0+.1,HZ1-.1,2.2,HE-.1); conc(NZ,HX0+.1,HX1-.1,.05,2.2); cream(NZ,HX0+.1,HX1-.1,2.2,HE-.1);
  [[HZ0+.1,LZ0],[LZ1,HZ1-.1]].forEach(([a,b])=>{ conc(XF,a,b,.05,2.2); cream(XF,a,b,2.2,HE-.1); });
  cream(XF,HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3}); cream(flip(face('x',HX0)),HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3});
  CK.pent(ZF,HX0-.1,HX1+.1,HE-.3,1.05,{h:.45,tw:.78,th:.6,band:1}); [[HZ0,LZ0],[LZ1,HZ1]].forEach(([a,b])=>trim(XF,a,b,HE-.6,.5));
  // LANES on the vault end over the lobby
  CK.hsign(XF,-1,11.0,'保龄球馆',{size:1.95});
  // arch ribs over the vault and roof plant
  { const L=[]; [-14.4,-8.6,-2.8].forEach(x=>{ for(let i=0;i<16;i++){ const a=HZ0-.2+i*(HZ1-HZ0+.4)/16,b=a+(HZ1-HZ0+.4)/16; L.push([bg([x,vaultY(a)+.22,a],[x,vaultY(b)+.22,b],.2,.2,5),RD]); } }); mesh(L); }
  unit(-15.6,vaultY(VC)-.1,VC-2.6,3.2,1.3,3.6,2); unit(-10.8,vaultY(VC)-.1,VC+2.2,2.6,1.2,2.6); unit(-5.4,vaultY(VC)-.1,VC-2.4,2.6,1.2,3.0,2);
  // turquoise pilasters at the frame lines, smoke hatches and a walkway on the vault crest
  { const L=[]; [-17.2,-13.4,-2.6,1.4].forEach(x=>ZF.bb(L,x-.28,x+.28,2.2,HE-.9,.1,.36,pick(TURQ))); mesh(L);
    const R=[]; [-17.6,-12.2,-7.4,-1.6].forEach(x=>[VC-6.2,VC+5.6].forEach(z=>{ const y=vaultY(z); bb(R,x-.9,x+.9,y-.1,y+.55,z-.7,z+.7,[200,204,206]); bb(R,x-1.0,x+1.0,y+.55,y+.7,z-.8,z+.8,[150,156,160]); })); for(let i=0;i<14;i++) bb(R,HX0+1+i*1.5,HX0+2.3+i*1.5,vaultY(VC+2.2)+.25,vaultY(VC+2.2)+.4,VC+1.9,VC+2.9,[176,182,186]); mesh(R); }
  // back wall: delivery door for pins and machines, lamps, downpipes
  { const B=flip(face('x',HX0)); H.shutter(B,-4,0,.1,4.2,[200,204,206]); const L=[],Q=[]; B.bb(L,-4.4,.4,4.2,4.7,0,.6,STEEL[1]); B.bb(L,4,6,0,3.0,0,.3,W); B.bb(L,4.2,5.8,.05,2.8,.1,.4,[140,40,30]); B.bb(L,3.6,6.4,3.2,3.4,0,.7,DK); [-2,5].forEach(z=>{ B.bb(L,z-.35,z+.35,5.4,5.6,0,.6,DK); B.bb(Q,z-.28,z+.28,5.3,5.4,.1,.55,LT); }); [-12,10].forEach(z=>pipe(L,[[HX0-.3,HE-.2,z],[HX0-.3,.2,z]],.14,W)); mesh(L); mesh(Q,m.sign); }
  // +Z street side: pin-and-ball picture sign, starbursts, exits, lamps, pipes
  { const L=[],Q=[],G=[]; ZF.bb(L,-12.6,-3.4,3.6,7.6,0,.3,[50,68,62]); ZF.bb(L,-12.8,-3.2,7.6,7.85,0,.5,W); ZF.bb(L,-12.8,-3.2,3.35,3.6,0,.55,W);
    // three pins and a ball, flat cut-outs
    [-11.2,-9.4,-7.6].forEach((s,k)=>{ const y=4.0,P=[[0,.22],[.2,.34],[.5,.44],[.8,.4],[1.1,.26],[1.4,.18],[1.7,.2],[2.0,.26],[2.3,.26],[2.6,.14]]; for(let i=0;i<P.length-1;i++){ const [a,r]=P[i],[b]=P[i+1]; ZF.bb(G,s-r,s+r,y+a,y+b,.3,.42,(i===5||i===6)?[214,58,44]:[246,242,234]); } });
    { const s=-5.0,y=5.0,r=1.0; for(let k=0;k<6;k++){ const h=r*Math.sqrt(1-((k+.5)/6*2-1)**2); ZF.bb(G,s-h,s+h,y-r+k*r/3,y-r+(k+1)*r/3,.3,.42,[230,118,40]); } }
    star(ZF,-15.2,6.0,1.6,L); star(ZF,-.8,6.0,1.6,L);
    [[-15,'E'],[-.2,'E']].forEach(([s])=>{ ZF.bb(L,s-1.0,s+1.0,0,3.2,0,.2,W); ZF.bb(L,s-.85,s+.85,.05,3.0,.1,.3,[140,40,30]); ZF.bb(L,s-1.4,s+1.4,3.4,3.62,0,1.5,DK); ZF.bb(L,s-1.4,s+1.4,0,.18,0,1.2,[170,166,158]); ZF.bb(L,s-.3,s+.3,3.66,3.9,.2,.9,DK); ZF.bb(Q,s-.24,s+.24,3.56,3.66,.25,.85,LT); });
    [-18.6,-7.9,3.6].forEach(x=>pipe(L,[[x,HE-.2,HZ1+.3],[x,.2,HZ1+.3]],.14,W)); [-18.95,3.95].forEach(x=>ZF.bb(L,x-.2,x+.2,.05,HE,.0,.36,W));
    [-17,-6.8,1.8].forEach(s=>{ ZF.bb(L,s-.35,s+.35,8.0,8.25,0,.75,DK); ZF.bb(Q,s-.28,s+.28,7.9,8.0,.1,.7,LT); });
    // roof edge gutter along the eave
    L.push([bg([HX0-.2,HE+.05,HZ1+.45],[HX1+.1,HE+.05,HZ1+.45],.22,.22,6),W],[bg([HX0-.2,HE+.05,HZ0-.45],[HX1+.1,HE+.05,HZ0-.45],.22,.22,6),W]);
    mesh(L); mesh(Q,m.sign); mesh(G,m.sign); }
  // ---------- lobby: glass front under the folded plate ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1), FN=flip(face('z',LZ0));
    block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.3,m.inW);
    CK.latwin(FX,LZ0+.3,DOOR[0]-.4,.5,6.0,{nx:7,ny:3,warm:.3}); CK.latwin(FX,DOOR[1]+.4,LZ1-.3,.5,6.0,{nx:7,ny:3,warm:.3}); CK.latwin(FX,DOOR[0]+.1,DOOR[1]-.1,3.6,6.0,{nx:3,ny:1,warm:.3});
    { const L=[]; FX.bb(L,DOOR[0]-.4,DOOR[1]+.4,0,3.4,0,.12,RD); mesh(L); CK.reddoors(FX,(DOOR[0]+DOOR[1])/2,2.8,2.95,{y0:.14}); }
    { const L=[]; FX.bb(L,LZ0,LZ1,.3,.5,0,.5,W); FX.bb(L,LZ0,LZ1,6.0,YV0,0,.4,RD); mesh(L); }
    // painted beam and team band along the colonnade
    { const L=[],F=face('x',CX-.35); CK.painted(L,F,LZ0,LZ1,5.75,YV0-.05,0,.5); mesh(L); trim(F,LZ0,LZ1,5.45,.42); }
    flag(FZ,LX0+.1,LX1-.1,.05,8,{top:x=>roofY(x,LZ1)-.15}); flag(FN,LX0+.1,LX1-.1,.05,8,{top:x=>roofY(x,LZ0)-.15}); trim(FZ,LX0,LX1+.1,4.2,.4);
    plates(); cols(CK); CK.lanterns(face('x',CX+.1),[-5.6,-2.7,.7,3.8],4.4,{r:.42,d:.7});
    CK.hsign(FX,(DOOR[0]+DOOR[1])/2,4.15,'入口',{size:.95});
    // apron at the door, planters of flagstone each side
    { const L=[]; for(let k=0;k<11;k++) bb(L,LX1,CX+.5,0,.14,LZ0+k*2+.02,LZ0+(k+1)*2-.02,shade([188,184,176],.08)); mesh(L); }
    { const L=[],Q=[]; [-5.4,3.2].forEach(z=>{ FX.bb(L,z-.4,z+.4,5.72,5.94,0,.6,DK); FX.bb(Q,z-.32,z+.32,5.6,5.72,.1,.55,LT); }); mesh(L); mesh(Q,m.sign); } }
  // ---------- sign pylon: twin masts, BOWL letter board, platform with pin and ball ----------
  { const F=face('x',PX+.6), L=[],T=[];
    flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0); flag(flip(face('x',PX-2.0)),PZ-2.0,PZ+2.0,.05,1.0); block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); flag(face('z',PZ+2.0),PX-2,PX+2,.05,1.0); flag(flip(face('z',PZ-2.0)),PX-2,PX+2,.05,1.0);
    [-1.45,1.45].forEach(o=>{ bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,RD); });
    bb(L,PX-.25,PX+.55,3.6,19.0,PZ-1.2,PZ+1.2,[150,40,30]); bb(L,PX-.3,PX+.62,19.0,19.3,PZ-1.6,PZ+1.6,W); bb(L,PX-.3,PX+.62,3.3,3.6,PZ-1.6,PZ+1.6,W);
    [2.2,19.6].forEach(y=>bb(L,PX-.4,PX+.4,y,y+.3,PZ-1.8,PZ+1.8,STEEL[1])); mesh(L);
    { const G=[]; [...'保龄球馆'].forEach((ch,i)=>CK.letters(G,F,PZ,16.2-i*3.5,ch,2.15,GLD,{d0:-.05,d1:.1})); mesh(G,m.sign); }
    skin(flip(face('x',PX-.25)),PZ-1.15,PZ+1.15,3.65,18.95,{tw:1.15,th:1.5,cols:TURQ,mt:m.any});
    // chaser bulbs down both edges of the board
    { const C=CHASE(); let k=0; for(let y=4;y<19;y+=.75,k++) [-1.05,1.05].forEach(o=>{ const p=(300-k)%3; bb(C.on[p],PX+.55,PX+.68,y,y+.18,PZ+o-.09,PZ+o+.09,BULB); bb(C.off[p],PX+.55,PX+.68,y,y+.18,PZ+o-.09,PZ+o+.09,BULD); }); chaseMesh(H,C); }
    trim(F,PZ-1.2,PZ+1.2,2.6,.25);
    // Googie arrow pointing down the front to the doors, chaser bulbs round it, hung from the mast
    { const A=face('x',PX-.15),G=[],Q=[],yc=ARY,s0=PZ+1.75,s1=ARX; A.bb(G,s0,s1,yc-.55,yc+.55,0,.5,ORANGE); A.bb(G,s0,s1,yc-.75,yc-.55,0,.5,W); A.bb(G,s0,s1,yc+.55,yc+.75,0,.5,W);
      for(let k=0;k<12;k++){ const y0=yc-1.5+k*.25,e=1-Math.abs(y0+.125-yc)/1.5; A.bb(G,s1-.05,s1+2.1*e+.05,y0,y0+.25,0,.5,e<.12?W:ORANGE); }
      const C=CHASE(); let k=0; for(let s=s0+.3;s<s1-.1;s+=.7,k++) [yc-.65,yc+.65].forEach(y=>{ A.bb(C.on[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULB); A.bb(C.off[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULD); });
      mesh(G); chaseMesh(H,C); const T=[]; T.push([H.bg([PX+.1,PT-1.2,PZ+1.4],[PX+.1,yc+.7,s1-.6],.06,.06,4),DK],[H.bg([PX+.1,yc-.75,PZ+1.4],[PX+.1,yc-.75,PZ+1.9],.2,.2,4),DK]); mesh(T); }
    // tiled cap and a round platform for the pin
    CK.tileroof(capR(CK)); block(PX-1.5,PX+1.5,PZ-1.5,PZ+1.5,PT-1.0,PT-.3,m.dark); add(cy(1.75,1.75,.5,24),m.steel,PX,PT+.25,PZ); add(cy(1.8,1.8,.18,24),m.white,PX,PT+.5,PZ); add(cy(1.85,1.85,.2,24),m.team,PX,PT+.25,PZ);

    pin(PX-.25,PT+.55,PZ);
    { const r=1.35,x=PX+1.05,z=PZ+.55,y=PT+.55+r; dome(x,y,z,r,{q:[[150,36,34],[134,30,30],[166,46,40],[142,34,32]],n:14,rows:8,t1:PI}); [[.45,.2],[.2,-.3],[-.05,.15]].forEach(([a,b])=>{ const p=[x+r*.55+a*.3,y+r*.62+b*.2,z+r*.45+a*.2]; add(new THREE.SphereGeometry(.17,8,6),m.black,...p); }); } }
},
// 1: slabs, first columns, lane boards and steel on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL,cy,add}=H, CK=CN(H), WD=[[214,176,124],[200,162,112],[224,188,138]];
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(PX-2,PX+2,PZ-2,PZ+2,0,1.0,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:4,floors:1,upto:.15,brace:0}); steelframe(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,YV0,{nx:2,nz:4,floors:1,upto:.18,brace:0});
  const L=[]; [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,3.4,PZ+o-.3,PZ+o+.3,shade(PRIMER[0],.2)));
  // maple lane boards, steel beams, cladding packs
  for(let k=0;k<4;k++) for(let j=0;j<5;j++) bb(L,-15,-5,.45+k*.24,.66+k*.24,-9+j*.5,-8.55+j*.5,shade(pick(WD),.2));
  for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,-14,-4,.45+k*.38,.8+k*.38,4+j*.7,4.45+j*.7,shade(pick(PRIMER),.2));
  for(let k=0;k<6;k++) bb(L,6,11,.4+k*.14,.52+k*.14,-9,-7.2,shade([226,220,206],.2));
  for(let k=0;k<5;k++) bb(L,6.2,10.8,.4+k*.16,.54+k*.16,4.2,6,shade([196,200,202],.2));
  [[HX0-.3,HZ0-.3],[HX0-.3,HZ1+.3],[LX1+.3,LZ0-.3],[LX1+.3,LZ1+.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL));
  [[7.2,-1],[9.6,-1],[7.2,1.4]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.4,.58,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.58+j*.36,.91+j*.36,z-.85,z+.85,shade(pick(CK.GREY_TILE),.22)); }); cols(CK,[0,1,2,3,4],1.7);
  mesh(L); siteboard(12.4,6.4,.4);
},
// 2: full frame, vault ribs, folded plate rafters, pylon masts, scaffold
build2(H){
  const {m,PI,face,block,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,PRIMER,STEEL}=H, CK=CN(H), {conc,flag}=kit(H), XF=face('x',HX1), ZF=face('z',HZ1), P=()=>shade(pick(PRIMER),.2);
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(PX-2,PX+2,PZ-2,PZ+2,0,1.0,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:4,floors:1}); conc(ZF,HX0+.1,HX1-.1,.05,2.2); conc(face('x',HX1),LZ1,HZ1-.1,.05,2.2);
  const L=[]; for(let i=0;i<=4;i++){ const x=HX0+.4+i*(HX1-HX0-.8)/4; for(let k=0;k<12;k++){ const a=HZ0+.4+k*(HZ1-HZ0-.8)/12,b=a+(HZ1-HZ0-.8)/12; L.push([bg([x,vaultY(a)-.1,a],[x,vaultY(b)-.1,b],.2,.2,4),P()]); } }
  [VC-6,VC,VC+6].forEach(z=>bb(L,HX0+.4,HX1-.4,vaultY(z)-.35,vaultY(z),z-.15,z+.15,P()));
  // lobby: posts, V-columns, fold rafters
  for(let i=0;i<=4;i++){ const z=LZ0+i*FW; bb(L,LX1-.2,LX1+.2,.4,YV0,z-.2,z+.2,P()); if(i<4) CK.roofframe(fold(CK,i)); } cols(CK); CK.roofframe({...capR(CK),deck:0});

  // pylon masts with ties, no board yet
  [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,P())); for(let y=4;y<PT;y+=3.2) bb(L,PX-.3,PX+.3,y,y+.3,PZ-1.6,PZ+1.6,P());
  for(let y=1.2;y<PT-3;y+=3.2) L.push([bg([PX,y,PZ-1.45],[PX,y+3.1,PZ+1.45],.08,.08,4),STEEL[0]]);
  mesh(L); flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0);
  scaffold(ZF,-18.6,-6,HE-1.5); siteboard(12.4,6.4,.4);
},
// 3: closed in, vault and lobby roof part sheeted, pylon board up, pin not yet on
build3(H){
  const {m,PI,face,block,vault,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,PRIMER,trim,glaze,posts,add,cy,STEEL}=H, CK=CN(H), {flip,word,cream,conc,flag,plates,pin}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), P=()=>shade(pick(PRIMER),.2);
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); conc(ZF,HX0+.1,HX1-.1,.05,2.2); cream(ZF,-9,HX1-.1,2.2,HE-.1,{holes:[[-1.2,.8,0,3.2]]}); ZF.bx(HX0,-9,2.2,HE-.4,-.3,.02,m.black);
  [[HZ0+.1,LZ0],[LZ1,HZ1-.1]].forEach(([a,b])=>{ conc(XF,a,b,.05,2.2); cream(XF,a,b,2.2,HE-.1); }); cream(flip(face('x',HX0)),HZ0+.1,HZ1-.1,2.2,HE-.1); cream(flip(face('z',HZ0)),HX0+.1,HX1-.1,2.2,HE-.1);
  gvault(H,-8,HX1,HZ0,HZ1,HE,RISE,'x',m.slab,{n:12,ov:.5,ends:1}); cream(XF,HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3});
  const L=[]; for(let i=0;i<=3;i++){ const x=HX0+.4+i*3.6; for(let k=0;k<12;k++){ const a=HZ0+.4+k*(HZ1-HZ0-.8)/12,b=a+(HZ1-HZ0-.8)/12; L.push([bg([x,vaultY(a)-.1,a],[x,vaultY(b)-.1,b],.2,.2,4),P()]); } } [VC-6,VC,VC+6].forEach(z=>bb(L,HX0+.4,-8,vaultY(z)-.35,vaultY(z),z-.15,z+.15,P()));
  trim(face('x',HX1),LZ1,HZ1,HE-.6,.5); CK.pent(ZF,-8.6,HX1+.1,HE-.3,1.05,{h:.45,tw:.78,th:.6});
  // lobby, half glazed, folds two of four sheeted
  { const FX=face('x',LX1); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.3,m.inW); CK.latwin(FX,LZ0+.3,DOOR[0]-.4,.5,6.0,{nx:7,ny:3,warm:.1}); FX.bx(DOOR[0]-.4,LZ1,.4,6.0,0,.1,m.black);
    for(let i=0;i<=4;i++) bb(L,LX1-.2,LX1+.2,.4,roofY(LX1,LZ0+i*FW),LZ0+i*FW-.2,LZ0+i*FW+.2,STEEL[1]); bb(L,LX1-.1,LX1+.4,6.0,YV0,LZ0,LZ1,STEEL[1]);
    plates(0,2); CK.roofframe(fold(CK,2)); CK.roofframe(fold(CK,3)); cols(CK); CK.painted(L,face('x',CX-.35),LZ0,LZ0+11,5.75,YV0-.05,0,.5);
    flag(face('z',LZ1),LX0+.1,9,.05,8,{top:x=>roofY(x,LZ1)-.15}); }
  // pylon: board and letters up, platform on, pin stands half built inside a lift frame
  { const F=face('x',PX+.6); block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0); flag(face('z',PZ+2.0),PX-2,PX+2,.05,1.0);
    [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,RD)); bb(L,PX-.25,PX+.55,3.6,19.0,PZ-1.2,PZ+1.2,[150,40,30]); bb(L,PX-.4,PX+.4,19.6,19.9,PZ-1.8,PZ+1.8,STEEL[1]);
    { const G=[]; [...'保龄球'].forEach((ch,i)=>CK.letters(G,F,PZ,16.2-i*3.5,ch,2.15,GLD,{d0:-.05,d1:.1})); mesh(G,m.sign); } CK.roofframe({...capR(CK),deck:0}); add(cy(1.75,1.75,.5,24),m.steel,PX,PT+.25,PZ);
    pin(PX-.25,PT+.55,PZ,{upto:9}); for(let k=0;k<4;k++){ const a=k*PI/2+PI/4; bb(L,PX-.25+Math.cos(a)*1.9-.08,PX-.25+Math.cos(a)*1.9+.08,PT+.5,PT+6,PZ+Math.sin(a)*1.9-.08,PZ+Math.sin(a)*1.9+.08,[222,170,44]); } bb(L,PX-2.2,PX+1.7,PT+5.9,PT+6.1,PZ-2.0,PZ+2.0,[222,170,44]); }
  mesh(L); scaffold(face('z',HZ1),HX0+.4,-9,HE-1); siteboard(12.4,6.4,.4); clean(H);
},
// 1: hit: vault gone, walls ragged, lobby roof fallen in, pylon snapped and the pin on the ground
destroyed1(H){
  const {m,PI,face,block,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,add,group,cy}=H, CK=CN(H), {flip,pin,word}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), BK=face('x',HX0+.5), NZ=face('z',HZ0+.5);
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab);
  steelframe(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,HE,{nx:4,nz:4,floors:1,upto:.7,cols:[[84,70,62],[70,60,54]],brace:0});
  const BC=[[176,168,152],[150,142,128],[120,114,104],[96,90,84],[196,188,170]], BC2={cols:BC};
  broken(ZF,HX0,HX1,s=>s<-15?7.6:s<-11?2.6+Math.sin(s*1.3)*1.2:s<-5?5.4-Math.abs(s+8)*.4:s<0?2.2:5.6,BC2); broken(face('x',HX1),HZ0,HZ1,s=>s>LZ1?7.2:s<LZ0?6.0:10.6-Math.abs(s-VC)*.45,BC2); broken(BK,HZ0,HZ1,s=>5.5-Math.abs(s)*.14,BC2); broken(NZ,HX0,HX1,s=>6.4+Math.sin(s*.5)*1.6,BC2);
  trim(ZF,-4,HX1,HE-.6-.2,.3);
  // two bent vault ribs still spanning part way
  { const L=[]; [[-13,.55],[-2,.38]].forEach(([x,f])=>{ const P=[]; for(let k=0;k<=7;k++){ const t=k/7,z=HZ0+.5+t*(HZ1-HZ0)*f; P.push([x+t*.6,6.3+Math.sin(t*PI*.8)*3.2-t*t*2.4,z]); } for(let k=0;k<7;k++) L.push([bg(P[k],P[k+1],.2,.2,4),[70,62,56]]); }); mesh(L); }
  // lobby: glass gone, two folds dropped to the floor, burnt V-columns
  { const L=[],FX=face('x',LX1); broken(face('z',LZ1),LX0,LX1,s=>4.8-Math.abs(s-9)*.3,{cols:[[112,114,112],[90,92,90],[128,130,126]],w:.95}); FX.bx(LZ0,LZ1,.4,1.0,0,.3,m.black);
    for(let i=0;i<=4;i++){ const z=LZ0+i*FW; bb(L,LX1-.2,LX1+.2,.4,i%2?6.2:3.4,z-.2,z+.2,[60,56,52]); }
    // first two folds still up but sagging, the others down in a heap
    CK.brokenroof({...fold(CK,3),y:5.2,sag:.5,keep:.65,drop:5.1}); CK.brokenroof({...fold(CK,2),y:4.0,sag:.9,keep:.5,drop:3.9}); CK.brokenroof({...fold(CK,0),x1:11,y:2.4,sag:1.0,keep:.45,drop:2.3}); cols(CK,[4,3],5.2); cols(CK,[2],3.6); CK.tilefall(LX0+1,LF-.4,-9,8,110,CK.GREY_TILE,1.2);
    for(let i=0;i<5;i++){ const z=-10.8+i*2.1; L.push([H.at(H.GEO(4.6,.24,2.0),8.2+(i%2)*1.6,.5+i*.12,z,(i%2?.3:-.25),.3*i,.2),shade(pick([[120,128,134],[96,104,110],[140,146,150]]),.3)]); }
    mesh(L); }
  // pylon snapped at 11 m, top lying across the lobby front, pin rolled off on the grass
  { const L=[]; block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); [-1.45,1.45].forEach((o,k)=>bb(L,PX-.35,PX+.35,1.0,k?11.2:9.4,PZ+o-.3,PZ+o+.3,shade([150,144,138],.2))); bb(L,PX-.25,PX+.55,3.6,10.4,PZ-1.2,PZ+1.2,[92,34,28]); bb(L,PX-.3,PX+.62,3.3,3.6,PZ-1.6,PZ+1.6,[150,146,140]);
    for(let i=0;i<5;i++) bb(L,PX-.25-i*.1,PX+.5,10.4+i*.3,10.7+i*.3,PZ-1.2+i*.3,PZ+1.1-i*.2,[40,44,46]);
    mesh(L); { const G=[]; [...'球馆'].forEach((ch,i)=>CK.letters(G,face('x',PX+.6),PZ,9.1-i*3.3,ch,2.0,[176,146,88],{d0:-.05,d1:.1})); mesh(G); } const g=group(14.25,1.62,-12.0); g.rotation.order='YXZ'; g.rotation.set(PI/2-.04,-.06,0); pin(0,0,0,{par:g,burnt:1}); }
  rubble(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,3.6,190,{ember:.1}); rubble(LX0+.2,LX1-.2,LZ0+.4,LZ1-.4,2.2,70,{ember:.08}); clean(H);
},
// 2: low heap; a pylon stump and the scorched pin lying in front
destroyed2(H){
  const {m,PI,face,block,broken,rubble,scorch,mesh,bb,group,shade}=H, CK=CN(H), {pin}=kit(H);
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.35,m.slab);
  broken(face('x',HX0+.6),HZ0,HZ1,s=>2.2); broken(face('z',HZ0+.6),HX0,HX1,s=>2.6-Math.max(0,s)*.08); broken(face('z',HZ1),HX0,-8,s=>1.6);
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,2.6,320); rubble(LX0,LX1,LZ0+.3,LZ1-.3,1.5,120); scorch(LX0,LX1,LZ0,LZ1); CK.tilefall(LX0,LF-.5,LZ0,LZ1,130,CK.GREY_TILE,1.0); CK.brokenroof({...fold(CK,3),x1:12,y:1.1,h:1.5,sag:.6,keep:.6,drop:1.0}); cols(CK,[4],2.6); clean(H);
  const L=[]; block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,.9,m.slab); [-1.45,1.45].forEach((o,k)=>bb(L,PX-.35,PX+.35,.9,k?3.4:2.4,PZ+o-.3,PZ+o+.3,shade([110,104,98],.2))); mesh(L);
  const g=group(14.6,1.3,-4.6); g.rotation.order='YXZ'; g.rotation.set(0,.35,PI/2); pin(0,0,0,{par:g,burnt:1,upto:17});
}});
}
