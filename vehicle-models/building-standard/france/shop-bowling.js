// French bowling hall (fr-shop-bowling), 4 x 4 tiles: the same plan as `shop-bowling`. Kept: the lane hall under a low barrel vault, the glass lobby
// under a folded-plate roof on V-columns, and the sign pylon at the front corner with an arrow, a ball and a giant pin on top (same chasing bulbs).
// French: a 1950s salle des fêtes. White render with fluted fins and a stepped Art Deco gable with BOWLING, a pale zinc vault, folded plates laid with
// flat brown tiles over rubble-stone flanks, green iron V-columns, striped awnings, a mosaic of wooden quilles, JEUX down a dark green pylon.
{
// ---------- shared by every state (metres) ----------
const HX0=-19, HX1=4, HZ0=-15, HZ1=13, HE=9, RISE=3.6;           // lane hall box, wall top, vault rise
const VC=(HZ0+HZ1)/2, VH=(HZ1-HZ0)/2+.4;                          // vault centre line and half span (as the kit draws it)
const LX0=HX1, LX1=14, LF=16, LZ0=-12, LZ1=10, FW=5.5;            // lobby: back, glass line, roof front edge, ends, fold width
const YV0=7.0, SL=.15, FR=2.2;                                    // lobby roof: valley height at the back, upsweep per metre, fold depth
const PX=13.2, PZ=-14.2, PT=20.2, PS=1.2;                          // sign pylon foot, platform height, pin scale (9 m pin x PS)                          // sign pylon foot, platform height, pin height
const DOOR=[-2.6,.6];
const ARY=14.4, ARX=-7.6;                                          // Googie arrow: height and end of the shaft (z)                                             // lobby entrance (z)
const tri=z=>{ const t=((z-LZ0)/FW)%1; return 1-Math.abs(t*2-1); };
const roofY=(x,z)=>YV0+(x-LX0)*SL+FR*tri(z);                      // top of the folded plate
const vaultY=z=>HE+RISE*Math.sqrt(Math.max(0,1-((z-VC)/VH)**2));   // top of the lane hall vault
const CREAM=[[232,226,210],[223,216,199],[240,234,219],[214,206,188],[228,221,204]];                 // white render
const TURQ=[[126,44,48],[116,38,42],[136,52,54],[108,36,40]];                                  // burgundy enamel
const STONE=[[196,164,118],[176,140,98],[212,184,140],[160,124,86],[188,150,104],[206,176,128]];   // rubble stone
const NAVY=[34,74,56], GRAN=[[196,184,158],[186,174,148],[206,195,170]];
const RC=H=>H._fr||(H._fr=window.FR(H));
const ORANGE=[136,46,48], GREEN=[70,116,92], W=[242,236,220], DK=[46,50,54], LT=[255,226,160];
// chaser bulbs: three phases, each built lit (named chaseOn<p>) and dull (chaseOff<p>, hidden); the animation darkens one phase at a time
const BULB=[255,214,120], BULD=[118,104,82], CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; });
const PROF=[[0,.8],[.45,.95],[.9,1.04],[1.35,1.08],[1.8,1.1],[2.25,1.1],[2.7,1.08],[3.15,1.04],[3.6,.98],[4.05,.9],[4.5,.8],[4.95,.7],[5.4,.6],[5.75,.53],[6.0,.5],[6.2,.5],[6.45,.56],[6.7,.66],[7.15,.78],[7.6,.84],[8.05,.82],[8.5,.7],[8.8,.5],[9.0,.18]];
const RED_ROWS=[1,2,12,13,14], YEL_ROWS=[3,15];                     // painted hoops on the pin

// one plane of the folded roof in flat brown tiles: valley at za, ridge dz further on
const fold=(C,za,dz,{dy=0,x1=LF,sag=0,k=1,cols=null}={})=>{ const y0=YV0+dy+.05,y1=y0+(x1-LX0)*SL-sag; C.seamroof({kind:'lean',A:[LX0,y0,za],B:[x1,y1,za],C:[x1,y1+FR*k,za+dz],D:[LX0,y0+FR*k,za+dz],mat:'brown',...(cols?{cols}:{}),band:0,snow:0,s:.6,fine:1.05}); };
const kit=H=>{ const {THREE,m,PI,V,R,J,cy,at,bg,shade,pick,mesh,GEO,bb,face,skin,add,merge,group,dome}=H;
  const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
  const C=RC(H), sheet=(F,s0,s1,y0,y1,q)=>{ const L=[],n=Math.round((s1-s0)/.8); for(let i=0;i<n;i++) F.bb(L,s0+(s1-s0)*i/n+.02,s0+(s1-s0)*(i+1)/n-.02,y0,y1,.05,.26,shade(q,.1)); mesh(L); };
  // mosaic of small tiles: three skittles and a rolling ball. ruin(s) = height that is left
  const mosaic=(F,s0,s1,y0,y1,{k=1,ruin=null}={})=>{ const L=[],t=.3,n=Math.round((s1-s0)/t),r=Math.round((y1-y0)/t),e=(s1-s0)/n,f=(y1-y0)/r, prof=v=>v<0||v>1?0:v<.55?.62*Math.sin(.5+v*3.6):v<.7?.26:.42*Math.sqrt(Math.max(0,1-((v-.85)/.15)**2));
    const at1=(s,y)=>{ const u=s-s0,v=y-y0; if(v<.5) return [136,46,48]; const b=Math.hypot(u-7.5,v-1.75); if(b<1.25) return Math.hypot(u-7.1,v-2.1)<.42?[246,236,206]:[228,176,66]; for(const [c,h] of [[1.2,4.0],[3.0,4.0],[4.8,4.0]]){ const w=(v-.5)/h; if(Math.abs(u-c)<prof(w)) return (w>.2&&w<.3)||(w>.58&&w<.7)?[148,46,44]:w>.3&&w<.36?[232,186,70]:[250,242,222]; }
      const an=Math.atan2(v-.5,u-7.5),ray=Math.floor(an/(PI/11))%2; return ray?[38,82,64]:[52,102,80]; };
    for(let i=0;i<n;i++) for(let j=0;j<r;j++){ const s=s0+(i+.5)*e,y=y0+(j+.5)*f; if(ruin&&y>ruin(s)) continue; F.bb(L,s-e/2+.02,s+e/2-.02,y-f/2+.02,y+f/2-.02,.03,.2,shade(at1(s,y),.1).map(v=>v*k)); } mesh(L);
    if(!ruin){ const T=[]; [[s0-.25,s0,y0-.25,y1+.25],[s1,s1+.25,y0-.25,y1+.25],[s0,s1,y0-.25,y0],[s0,s1,y1,y1+.25]].forEach(a=>F.bb(T,...a,0,.36,W)); mesh(T); } };
  // giant bowling pin of small curved panels, white with two red neck stripes; returns the group
  const pin=(x,y,z,{par,burnt=0,upto=PROF.length-1,from=0}={})=>{ const g=group(x,y,z,par), L=[], n=14, C=[], WH=burnt?[[196,190,180],[150,144,136],[214,208,198],[120,114,108]]:[[244,242,236],[236,234,228],[250,248,244],[230,228,222]], RD=burnt?[[104,50,46]]:[[150,40,44],[138,34,40]], YE=burnt?[[120,104,70]]:[[236,190,76]]; g.scale.setScalar(PS);
    for(let j=from;j<Math.min(upto,PROF.length-1);j++){ const [y0,r0]=PROF[j],[y1,r1]=PROF[j+1], q=RED_ROWS.includes(j)?RD:YEL_ROWS.includes(j)?YE:WH;
      for(let i=0;i<n;i++){ const p=(i+(j%2)*.5)/n*2*PI; L.push([new THREE.LatheGeometry([new THREE.Vector2(r0,y0+.02),new THREE.Vector2(r1,y1-.02)],1,p,2*PI/n*.96),shade(pick(q),.1)]); }
      C.push(new THREE.Vector2(Math.max(.05,r0*.97),y0),new THREE.Vector2(Math.max(.05,r1*.97),y1)); }
    add(merge(L),m.any,0,0,0,g); if(C.length) add(new THREE.LatheGeometry(C,n),burnt?m.dark:m.steel,0,0,0,g); if(upto>=PROF.length-1) add(new THREE.SphereGeometry(.3,10,6),m.white,0,8.95,0,g); return g; };
  // flagstone veneer: irregular courses of warm stone
  const flag=(F,s0,s1,y0,y1,{top=null,holes=[]}={})=>skin(F,s0,s1,y0,y1,{tw:.95,th:.55,cols:STONE,mt:m.any,top,holes});
  const cream=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:1.05,th:.95,cols:CREAM,mt:m.any,...o});
  const conc=(F,s0,s1,y0,y1,o={})=>skin(F,s0,s1,y0,y1,{tw:2.3,th:1.5,cols:GRAN,mt:m.any,...o});
  // rhombus relief of nested tiles on a wall
  const star=(F,s,y,r,L)=>{ [[1,ORANGE,.2],[.68,W,.3],[.36,GREEN,.4]].forEach(([k,q,d])=>{ const n=9,h=2*r*k/n; for(let i=0;i<n;i++){ const c=y-r*k+(i+.5)*h,w=r*k*(1-Math.abs(c-y)/(r*k))+.08; F.bb(L,s-w*.72,s+w*.72,c-h/2+.01,c+h/2-.01,0,d,q); } }); };
  // the folded plate: four folds of two planes each, sloping up to the street
  const plates=(f0=0,f1=4,{mt=m.sheetZ}={})=>{ for(let i=f0;i<f1;i++){ const z=LZ0+i*FW; [[z,FW/2],[z+FW,-FW/2]].forEach(([za,dz])=>fold(C,za,dz)); } };
  const fascia=(L,f0=0,f1=4,q=W)=>{ for(let i=f0;i<f1;i++){ const z=LZ0+i*FW; [[z,z+FW/2],[z+FW/2,z+FW]].forEach(([a,b])=>L.push([bg([LF+.1,roofY(LF,a)+.15,a],[LF+.1,roofY(LF,b)+.15,b],.22,.22,6),q])); } };
  // stepped Deco gable over the vault end, fluted in the middle; h trims it for the building stage
  const deco=(upto=9)=>{ const F=face('x',HX1+.1),L=[],Bk=flip(face('x',HX1-.7)); [[13.8,HE,HE+1.3],[12.0,HE+1.3,HE+2.5],[9.6,HE+2.5,HE+3.6],[7.2,HE+3.6,HE+4.6]].slice(0,upto).forEach(([w,y0,y1])=>{ H.block(HX1-.7,HX1+.1,VC-w,VC+w,y0,y1,m.slab); cream(F,VC-w,VC+w,y0,y1); cream(Bk,VC-w,VC+w,y0,y1); cream(face('z',VC+w),HX1-.7,HX1+.1,y0,y1); cream(flip(face('z',VC-w)),HX1-.7,HX1+.1,y0,y1); const k=Math.round(w); for(let i=0;i<k;i++) bb(L,HX1-.85,HX1+.4,y1,y1+.22,VC-w-.1+(2*w+.2)*i/k+.01,VC-w-.1+(2*w+.2)*(i+1)/k-.01,shade(C.ST,.08)); [-1,1].forEach(o=>[.5,1.0,1.5].forEach((d,i)=>F.bb(L,VC+o*(w-d)-.13,VC+o*(w-d)+.13,y0+.1,y1-.1-i*.12,0,.32,shade(GREEN,.08)))); }); if(upto>3) [-2,-1,0,1,2].forEach(i=>F.bb(L,VC+i*.7-.2,VC+i*.7+.2,HE+4.2,HE+5.8-Math.abs(i)*.35,-.3,.35,shade(i%2?C.ST:ORANGE,.06))); mesh(L); };
  return {C,deco,sheet,mosaic,flip,pin,flag,cream,conc,star,plates,fascia};
};

registerBuilding({ id:'fr-shop-bowling', name:'French Bowling Hall', role:'Art Deco lane hall with a giant pin sign · 4 × 4 tiles', dist:94, ty:10.5, seed:121,
// the pylon's bulbs chase: down both edges of the BOWL board and along the arrow to the doors, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },
build(H){
  const {m,PI,THREE,add,cy,at,bg,shade,pick,mesh,GEO,bb,bx,face,skin,block,vault,glaze,trim,posts,unit,pipe,dome,stack,STEEL,YEL,CONC}=H, {C,deco,sheet,mosaic,flip,pin,flag,cream,conc,star,plates,fascia}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), BK=flip(face('x',HX0)), NZ=flip(face('z',HZ0));
  // ---------- lane hall: concrete plinth, cream panels, low barrel vault ----------
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); vault(HX0,HX1,HZ0,HZ1,HE,RISE,'x',m.slab,{n:12,ov:.5});
  conc(ZF,HX0+.1,HX1-.1,.05,2.2,{holes:[[-16,-14,0,3.2],[-1.2,.8,0,3.2]]}); cream(ZF,HX0+.1,HX1-.1,2.2,HE-.1,{holes:[[-16,-14,0,3.2],[-1.2,.8,0,3.2],[-12.8,-3.2,2.9,7.9]]});
  conc(BK,HZ0+.1,HZ1-.1,.05,2.2); cream(BK,HZ0+.1,HZ1-.1,2.2,HE-.1); conc(NZ,HX0+.1,HX1-.1,.05,2.2); cream(NZ,HX0+.1,HX1-.1,2.2,HE-.1);
  [[HZ0+.1,LZ0],[LZ1,HZ1-.1]].forEach(([a,b])=>{ conc(XF,a,b,.05,2.2); cream(XF,a,b,2.2,HE-.1); });
  cream(XF,HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3}); cream(flip(face('x',HX0)),HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3});
  trim(ZF,HX0,HX1+.1,HE-.6,.5); [[HZ0,LZ0],[LZ1,HZ1]].forEach(([a,b])=>trim(XF,a,b,HE-.6,.5));
  // sign on the vault end over the lobby
  { deco(); C.hsign(face('x',HX1+.15),-1,11.15,'BOWLING',{size:1.75,bg:C.SIGNBURG}); sheet(XF,HZ0+.1,HZ1-.1,HE-.1,HE+.1,ORANGE); }
  sheet(ZF,HX0+.1,-16,2.2,2.75,ORANGE); sheet(ZF,-14,-1.2,2.2,2.75,ORANGE); sheet(ZF,.8,HX1-.1,2.2,2.75,ORANGE); sheet(BK,HZ0+.1,HZ1-.1,7.3,7.85,ORANGE); sheet(NZ,HX0+.1,HX1-.1,7.3,7.85,ORANGE); mosaic(ZF,-12.6,-3.4,3.1,7.7);
  // arch ribs over the vault and roof plant
  { const L=[]; [-14.4,-8.6,-2.8].forEach(x=>{ for(let i=0;i<16;i++){ const a=HZ0-.2+i*(HZ1-HZ0+.4)/16,b=a+(HZ1-HZ0+.4)/16; L.push([bg([x,vaultY(a)+.22,a],[x,vaultY(b)+.22,b],.24,.24,5),ORANGE]); } }); mesh(L); }
  unit(-15.6,vaultY(VC)-.1,VC-2.6,3.2,1.3,3.6,2); unit(-10.8,vaultY(VC)-.1,VC+2.2,2.6,1.2,2.6); unit(-5.4,vaultY(VC)-.1,VC-2.4,2.6,1.2,3.0,2);
  // white fins and orange tile bands at the frame lines, smoke hatches and a walkway on the vault crest
  { const L=[]; [-17.2,-13.4,-2.6,1.4].forEach(x=>ZF.bb(L,x-.28,x+.28,2.2,HE-.9,.1,.42,W)); mesh(L);
    const R=[]; [-17.6,-12.2,-7.4,-1.6].forEach(x=>[VC-6.2,VC+5.6].forEach(z=>{ const y=vaultY(z); bb(R,x-.9,x+.9,y-.1,y+.55,z-.7,z+.7,[200,204,206]); bb(R,x-1.0,x+1.0,y+.55,y+.7,z-.8,z+.8,[150,156,160]); })); for(let i=0;i<14;i++) bb(R,HX0+1+i*1.5,HX0+2.3+i*1.5,vaultY(VC+2.2)+.25,vaultY(VC+2.2)+.4,VC+1.9,VC+2.9,[176,182,186]); mesh(R); }
  // back wall: delivery door for pins and machines, lamps, downpipes
  { const B=flip(face('x',HX0)); H.shutter(B,-4,0,.1,4.2,[200,204,206]); const L=[],Q=[]; B.bb(L,-4.4,.4,4.2,4.7,0,.6,STEEL[1]); B.bb(L,4,6,0,3.0,0,.3,W); B.bb(L,4.2,5.8,.05,2.8,.1,.4,NAVY); B.bb(L,3.6,6.4,3.2,3.4,0,.7,DK); [-2,5].forEach(z=>{ B.bb(L,z-.35,z+.35,5.4,5.6,0,.6,DK); B.bb(Q,z-.28,z+.28,5.3,5.4,.1,.55,LT); }); [-12,10].forEach(z=>pipe(L,[[HX0-.3,HE-.2,z],[HX0-.3,.2,z]],.14,W)); mesh(L); mesh(Q,m.sign); }
  // +Z street side: rhombus reliefs, exits, lamps, pipes
  { const L=[],Q=[],G=[]; 
    star(ZF,-15.2,6.0,1.5,L); star(ZF,-.6,6.0,1.5,L); C.awning(ZF,-16.4,-13.6,4.6,{d:1.3}); C.awning(ZF,-1.6,1.2,4.6,{d:1.3});
    [[-15,'E'],[-.2,'E']].forEach(([s])=>{ ZF.bb(L,s-1.0,s+1.0,0,3.2,0,.2,W); ZF.bb(L,s-.85,s+.85,.05,3.0,.1,.3,NAVY); ZF.bb(L,s-1.4,s+1.4,3.4,3.62,0,1.5,DK); ZF.bb(L,s-1.4,s+1.4,0,.18,0,1.2,[170,166,158]); ZF.bb(L,s-.3,s+.3,3.66,3.9,.2,.9,DK); ZF.bb(Q,s-.24,s+.24,3.56,3.66,.25,.85,LT); });
    [-18.6,3.6].forEach(x=>pipe(L,[[x,HE-.2,HZ1+.3],[x,.2,HZ1+.3]],.14,W)); [-18.95,3.95].forEach(x=>ZF.bb(L,x-.2,x+.2,.05,HE,.0,.36,W));
    [-17,-6.8,1.8].forEach(s=>{ ZF.bb(L,s-.35,s+.35,8.0,8.25,0,.75,DK); ZF.bb(Q,s-.28,s+.28,7.9,8.0,.1,.7,LT); });
    // roof edge gutter along the eave
    L.push([bg([HX0-.2,HE+.05,HZ1+.45],[HX1+.1,HE+.05,HZ1+.45],.22,.22,6),W],[bg([HX0-.2,HE+.05,HZ0-.45],[HX1+.1,HE+.05,HZ0-.45],.22,.22,6),W]);
    mesh(L); mesh(Q,m.sign); }
  // ---------- lobby: glass front under the folded plate ----------
  { const FX=face('x',LX1), FZ=face('z',LZ1), FN=flip(face('z',LZ0));
    block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.3,m.inW);
    glaze(FX,LZ0+.3,DOOR[0]-.4,.5,7.2,6,4,{warm:.28}); glaze(FX,DOOR[1]+.4,LZ1-.3,.5,7.2,6,4,{warm:.28}); glaze(FX,DOOR[0]+.1,DOOR[1]-.1,3.6,7.2,3,2,{warm:.3});
    { const L=[]; FX.bb(L,DOOR[0]-.4,DOOR[1]+.4,0,3.4,0,.3,W); FX.bb(L,DOOR[0]-.2,DOOR[1]+.2,.4,3.2,.1,.2,[24,30,34]); mesh(L); glaze(FX,DOOR[0]-.1,DOOR[1]+.1,.45,3.1,4,1,{warm:.5,d:.2,fr:0}); }
    { const L=[]; FX.bb(L,LZ0,LZ1,7.2,8.1,0,.45,STEEL[1]); FX.bb(L,LZ0,LZ1,.3,.5,0,.5,W); [LZ0+.3,-6.5,DOOR[0]-.4,DOOR[1]+.4,4.5,LZ1-.3].forEach(z=>FX.bb(L,z-.13,z+.13,.5,7.2,0,.4,W)); mesh(L,m.beam); }
    trim(FX,LZ0,LZ1,7.65,.6);
    skin(FX,LZ0+.2,LZ1-.2,8.1,roofY(LX1,0)+FR,{tw:.92,th:.9,cols:[[112,150,140],[142,174,160],[92,132,120],[222,178,96],[160,190,176]],mt:m.pane,top:z=>roofY(LX1,z)-.12});
    for(let i=0;i<=4;i++) posts(FX,[LZ0+i*FW],7.2,roofY(LX1,LZ0+i*FW),.16,.32);
    flag(FZ,LX0+.1,LX1-.1,.05,8,{top:x=>roofY(x,LZ1)-.15}); flag(FN,LX0+.1,LX1-.1,.05,8,{top:x=>roofY(x,LZ0)-.15}); trim(FZ,LX0,LX1+.1,4.2,.4);
    plates(); { const L=[]; fascia(L); for(let i=0;i<=4;i++){ const z=LZ0+i*FW; } [LZ0,LZ1].forEach(z=>L.push([bg([LX0,roofY(LX0,z)+.15,z],[LF+.1,roofY(LF,z)+.15,z],.2,.2,6),W])); mesh(L); }
    // orange V-columns under the overhang, one per valley
    { const L=[]; for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.9,Math.max(LZ0+.9,LZ0+i*FW)),x=LF-1.1; [-1,1].forEach(o=>{ const zt=z+o*.95; L.push([bg([x-.25,.2,z],[x+.35,roofY(x+.35,zt)-.12,zt],.19,.19,8),GREEN]); }); bb(L,x-.6,x+.1,0,.25,z-.35,z+.35,[180,176,168]); } mesh(L); }
    C.awning(FX,DOOR[0]-1.2,DOOR[1]+1.2,4.3,{d:1.5});
    // apron at the door, planters of flagstone each side
    { const L=[]; bb(L,LX1,LX1+1.6,0,.16,DOOR[0]-1.2,DOOR[1]+1.2,[188,184,176]); mesh(L); }
    { const L=[],Q=[]; [-5.4,3.2].forEach(z=>{ FX.bb(L,z-.4,z+.4,7.0,7.22,.4,1.2,DK); FX.bb(Q,z-.32,z+.32,6.9,7.0,.45,1.15,LT); }); mesh(L); mesh(Q,m.sign); } }
  // ---------- sign pylon: twin masts, BOWL letter board, platform with pin and ball ----------
  { const F=face('x',PX+.6), L=[],T=[];
    flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0); flag(flip(face('x',PX-2.0)),PZ-2.0,PZ+2.0,.05,1.0); block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); flag(face('z',PZ+2.0),PX-2,PX+2,.05,1.0); flag(flip(face('z',PZ-2.0)),PX-2,PX+2,.05,1.0);
    [-1.45,1.45].forEach(o=>{ bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,[226,230,232]); });
    bb(L,PX-.25,PX+.55,3.6,19.0,PZ-1.2,PZ+1.2,NAVY); bb(L,PX-.3,PX+.62,19.0,19.3,PZ-1.6,PZ+1.6,W); bb(L,PX-.3,PX+.62,3.3,3.6,PZ-1.6,PZ+1.6,W);
    [2.2,19.6].forEach(y=>bb(L,PX-.4,PX+.4,y,y+.3,PZ-1.8,PZ+1.8,STEEL[1])); mesh(L);
    { const G=[]; C.letters(G,F,PZ,18.7,'JEUX',2.2,[250,240,214],{d0:-.06,d1:.16,vert:1}); mesh(G,m.sign); }
    skin(flip(face('x',PX-.25)),PZ-1.15,PZ+1.15,3.65,18.95,{tw:1.15,th:1.5,cols:TURQ,mt:m.any});
    // chaser bulbs down both edges of the board
    { const C=CHASE(); let k=0; for(let y=4;y<19;y+=.75,k++) [-1.05,1.05].forEach(o=>{ const p=(300-k)%3; bb(C.on[p],PX+.55,PX+.68,y,y+.18,PZ+o-.09,PZ+o+.09,BULB); bb(C.off[p],PX+.55,PX+.68,y,y+.18,PZ+o-.09,PZ+o+.09,BULD); }); chaseMesh(H,C); }
    trim(F,PZ-1.2,PZ+1.2,2.6,.25);
    // Googie arrow pointing down the front to the doors, chaser bulbs round it, hung from the mast
    { const A=face('x',PX-.15),G=[],Q=[],yc=ARY,s0=PZ+1.75,s1=ARX; A.bb(G,s0,s1,yc-.55,yc+.55,0,.5,ORANGE); A.bb(G,s0,s1,yc-.75,yc-.55,0,.5,W); A.bb(G,s0,s1,yc+.55,yc+.75,0,.5,W);
      for(let k=0;k<12;k++){ const y0=yc-1.5+k*.25,e=1-Math.abs(y0+.125-yc)/1.5; A.bb(G,s1-.05,s1+2.1*e+.05,y0,y0+.25,0,.5,e<.12?W:ORANGE); }
      const C=CHASE(); let k=0; for(let s=s0+.3;s<s1-.1;s+=.7,k++) [yc-.65,yc+.65].forEach(y=>{ A.bb(C.on[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULB); A.bb(C.off[k%3],s-.09,s+.09,y-.09,y+.09,.5,.62,BULD); });
      mesh(G); chaseMesh(H,C); const T=[]; T.push([H.bg([PX+.1,PT-1.2,PZ+1.4],[PX+.1,yc+.7,s1-.6],.06,.06,4),DK],[H.bg([PX+.1,yc-.75,PZ+1.4],[PX+.1,yc-.75,PZ+1.9],.2,.2,4),DK]); mesh(T); }
    // round platform with a starburst rim
    add(cy(2.3,2.0,.5,24),m.steel,PX,PT+.25,PZ); add(cy(2.36,2.36,.18,24),m.white,PX,PT+.5,PZ); add(cy(1.7,1.7,.12,24),m.team,PX,PT-.05,PZ);
    { const S=[]; for(let k=0;k<12;k++){ const t=k/12*2*PI,l=k%2?.9:1.5; S.push([bg([PX+Math.cos(t)*1.2,PT+.1,PZ+Math.sin(t)*1.2],[PX+Math.cos(t)*Math.min(2.5,1.2+l),PT-.1-l*.5,PZ+Math.sin(t)*Math.min(2.5,1.2+l)],.09,.05,5),k%2?ORANGE:W]); } mesh(S); }
    pin(PX-.25,PT+.55,PZ);
    { const r=1.35,x=PX+1.05,z=PZ+.55,y=PT+.55+r; dome(x,y,z,r,{q:[[46,96,72],[38,84,62],[56,108,82],[42,90,68]],n:14,rows:8,t1:PI}); [[.45,.2],[.2,-.3],[-.05,.15]].forEach(([a,b])=>{ const p=[x+r*.55+a*.3,y+r*.62+b*.2,z+r*.45+a*.2]; add(new THREE.SphereGeometry(.17,8,6),m.black,...p); }); } }
},
// 1: slabs, first columns, lane boards and steel on site
build1(H){
  const {m,block,steelframe,siteboard,mesh,bb,shade,pick,PRIMER,YEL,cy,add}=H, WD=[[214,176,124],[200,162,112],[224,188,138]];
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(PX-2,PX+2,PZ-2,PZ+2,0,1.0,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:4,floors:1,upto:.15,brace:0}); steelframe(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,YV0,{nx:2,nz:4,floors:1,upto:.18,brace:0});
  const L=[]; [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,3.4,PZ+o-.3,PZ+o+.3,shade(PRIMER[0],.2)));
  // maple lane boards, steel beams, cladding packs
  for(let k=0;k<4;k++) for(let j=0;j<5;j++) bb(L,-15,-5,.45+k*.24,.66+k*.24,-9+j*.5,-8.55+j*.5,shade(pick(WD),.2));
  for(let k=0;k<3;k++) for(let j=0;j<3;j++) bb(L,-14,-4,.45+k*.38,.8+k*.38,4+j*.7,4.45+j*.7,shade(pick(PRIMER),.2));
  for(let k=0;k<6;k++) bb(L,6,11,.4+k*.14,.52+k*.14,-9,-7.2,shade([228,221,204],.12));
  for(let k=0;k<5;k++) bb(L,6.2,10.8,.4+k*.16,.54+k*.16,4.2,6,shade([196,200,202],.2));
  [[HX0-.3,HZ0-.3],[HX0-.3,HZ1+.3],[LX1+.3,LZ0-.3],[LX1+.3,LZ1+.3]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL));
  mesh(L); siteboard(12.4,6.4,.4);
},
// 2: full frame, vault ribs, folded plate rafters, pylon masts, scaffold
build2(H){
  const {m,PI,face,block,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,PRIMER,STEEL}=H, {conc,flag}=kit(H), XF=face('x',HX1), ZF=face('z',HZ1), P=()=>shade(pick(PRIMER),.2);
  block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(PX-2,PX+2,PZ-2,PZ+2,0,1.0,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,HE,{nx:4,nz:4,floors:1}); conc(ZF,HX0+.1,HX1-.1,.05,2.2); conc(face('x',HX1),LZ1,HZ1-.1,.05,2.2);
  const L=[]; for(let i=0;i<=4;i++){ const x=HX0+.4+i*(HX1-HX0-.8)/4; for(let k=0;k<12;k++){ const a=HZ0+.4+k*(HZ1-HZ0-.8)/12,b=a+(HZ1-HZ0-.8)/12; L.push([bg([x,vaultY(a)-.1,a],[x,vaultY(b)-.1,b],.2,.2,4),P()]); } }
  [VC-6,VC,VC+6].forEach(z=>bb(L,HX0+.4,HX1-.4,vaultY(z)-.35,vaultY(z),z-.15,z+.15,P()));
  // lobby: posts, V-columns, fold rafters
  for(let i=0;i<=4;i++){ const z=LZ0+i*FW,zc=Math.min(LZ1-.9,Math.max(LZ0+.9,z)); bb(L,LX1-.2,LX1+.2,.4,roofY(LX1,z),z-.2,z+.2,P()); [-1,1].forEach(o=>L.push([bg([LF-1.35,.2,zc],[LF-.75,roofY(LF-.75,zc+o*.95)-.12,zc+o*.95],.16,.16,6),[96,128,108]])); }
  for(let i=0;i<8;i++){ const z=LZ0+i*FW/2; L.push([bg([LX0,roofY(LX0,z),z],[LF,roofY(LF,z),z],.18,.18,4),P()]); }
  [LX0+.2,LX1,LF-.1].forEach(x=>{ for(let i=0;i<8;i++){ const a=LZ0+i*FW/2,b=a+FW/2; L.push([bg([x,roofY(x,a),a],[x,roofY(x,b),b],.15,.15,4),P()]); } });
  // pylon masts with ties, no board yet
  [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,P())); for(let y=4;y<PT;y+=3.2) bb(L,PX-.3,PX+.3,y,y+.3,PZ-1.6,PZ+1.6,P());
  for(let y=1.2;y<PT-3;y+=3.2) L.push([bg([PX,y,PZ-1.45],[PX,y+3.1,PZ+1.45],.08,.08,4),STEEL[0]]);
  mesh(L); flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0);
  scaffold(ZF,-18.6,-6,HE-1.5); siteboard(12.4,6.4,.4);
},
// 3: closed in, vault and lobby roof part sheeted, pylon board up, pin not yet on
build3(H){
  const {m,PI,face,block,vault,steelframe,siteboard,scaffold,mesh,bb,bg,shade,pick,PRIMER,trim,glaze,posts,add,cy,STEEL}=H, {C,deco,sheet,flip,cream,conc,flag,plates,fascia,pin}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), P=()=>shade(pick(PRIMER),.2);
  block(HX0,HX1,HZ0,HZ1,0,HE,m.slab); conc(ZF,HX0+.1,HX1-.1,.05,2.2); cream(ZF,-9,HX1-.1,2.2,HE-.1,{holes:[[-1.2,.8,0,3.2]]}); ZF.bx(HX0,-9,2.2,HE-.4,-.3,.02,m.black);
  [[HZ0+.1,LZ0],[LZ1,HZ1-.1]].forEach(([a,b])=>{ conc(XF,a,b,.05,2.2); cream(XF,a,b,2.2,HE-.1); }); cream(flip(face('x',HX0)),HZ0+.1,HZ1-.1,2.2,HE-.1); cream(flip(face('z',HZ0)),HX0+.1,HX1-.1,2.2,HE-.1);
  vault(-8,HX1,HZ0,HZ1,HE,RISE,'x',m.slab,{n:12,ov:.5,ends:1}); cream(XF,HZ0+.5,HZ1-.5,HE-.2,HE+RISE,{top:z=>vaultY(z)-.3}); deco(2);
  const L=[]; for(let i=0;i<=3;i++){ const x=HX0+.4+i*3.6; for(let k=0;k<12;k++){ const a=HZ0+.4+k*(HZ1-HZ0-.8)/12,b=a+(HZ1-HZ0-.8)/12; L.push([bg([x,vaultY(a)-.1,a],[x,vaultY(b)-.1,b],.2,.2,4),P()]); } } [VC-6,VC,VC+6].forEach(z=>bb(L,HX0+.4,-8,vaultY(z)-.35,vaultY(z),z-.15,z+.15,P()));
  trim(face('x',HX1),LZ1,HZ1,HE-.6,.5);
  // lobby: glass on the right half, folds two of four sheeted
  { const FX=face('x',LX1); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab); block(LX0,LX1-.15,LZ0+.15,LZ1-.15,.4,YV0-.3,m.inW); glaze(FX,LZ0+.3,DOOR[0]-.4,.5,7.2,6,4,{warm:.1}); FX.bx(DOOR[0]-.4,LZ1,.4,7.2,0,.1,m.black);
    for(let i=0;i<=4;i++) bb(L,LX1-.2,LX1+.2,.4,roofY(LX1,LZ0+i*FW),LZ0+i*FW-.2,LZ0+i*FW+.2,STEEL[1]); bb(L,LX1-.1,LX1+.4,7.2,8.1,LZ0,LZ1,STEEL[1]);
    plates(0,2); fascia(L,0,2); for(let i=4;i<8;i++){ const z=LZ0+i*FW/2; L.push([bg([LX0,roofY(LX0,z),z],[LF,roofY(LF,z),z],.18,.18,4),P()]); } [LX0+.2,LX1,LF-.1].forEach(x=>{ for(let i=4;i<8;i++){ const a=LZ0+i*FW/2,b=a+FW/2; L.push([bg([x,roofY(x,a),a],[x,roofY(x,b),b],.15,.15,4),P()]); } });
    for(let i=0;i<=4;i++){ const z=Math.min(LZ1-.9,Math.max(LZ0+.9,LZ0+i*FW)),x=LF-1.1; [-1,1].forEach(o=>L.push([bg([x-.25,.2,z],[x+.35,roofY(x+.35,z+o*.95)-.12,z+o*.95],.19,.19,8),GREEN])); }
    flag(face('z',LZ1),LX0+.1,9,.05,8,{top:x=>roofY(x,LZ1)-.15}); }
  // pylon: board and letters up, platform on, pin stands half built inside a lift frame
  { const F=face('x',PX+.6); block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); flag(face('x',PX+2.0),PZ-2.0,PZ+2.0,.05,1.0); flag(face('z',PZ+2.0),PX-2,PX+2,.05,1.0);
    [-1.45,1.45].forEach(o=>bb(L,PX-.35,PX+.35,1.0,PT,PZ+o-.3,PZ+o+.3,[226,230,232])); bb(L,PX-.25,PX+.55,3.6,19.0,PZ-1.2,PZ+1.2,NAVY); bb(L,PX-.4,PX+.4,19.6,19.9,PZ-1.8,PZ+1.8,STEEL[1]);
    { const G=[]; C.letters(G,F,PZ,18.7,'JE',2.2,[250,240,214],{d0:-.06,d1:.16,vert:1}); mesh(G,m.sign); } add(cy(2.3,2.0,.5,24),m.steel,PX,PT+.25,PZ);
    pin(PX-.25,PT+.55,PZ,{upto:9}); for(let k=0;k<4;k++){ const a=k*PI/2+PI/4; bb(L,PX-.25+Math.cos(a)*1.9-.08,PX-.25+Math.cos(a)*1.9+.08,PT+.5,PT+6,PZ+Math.sin(a)*1.9-.08,PZ+Math.sin(a)*1.9+.08,[222,170,44]); } bb(L,PX-2.2,PX+1.7,PT+5.9,PT+6.1,PZ-2.0,PZ+2.0,[222,170,44]); }
  mesh(L); scaffold(face('z',HZ1),HX0+.4,-9,HE-1); siteboard(12.4,6.4,.4);
},
// 1: hit: vault gone, walls ragged, lobby roof fallen in, pylon snapped and the pin on the ground
destroyed1(H){
  const {m,PI,face,block,broken,rubble,scorch,steelframe,mesh,bb,bg,shade,pick,BURNT,trim,add,group,cy}=H, {C,mosaic,flip,pin}=kit(H);
  const XF=face('x',HX1), ZF=face('z',HZ1), BK=face('x',HX0+.5), NZ=face('z',HZ0+.5);
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.45,m.slab); block(LX0,LX1,LZ0,LZ1,0,.4,m.slab);
  steelframe(HX0+.5,HX1-.5,HZ0+.5,HZ1-.5,HE,{nx:4,nz:4,floors:1,upto:.7,cols:[[84,70,62],[70,60,54]],brace:0});
  const BC=[[158,150,134],[136,128,113],[104,98,90],[80,76,70],[176,168,150]], BC2={cols:BC};
  broken(ZF,HX0,HX1,s=>s<-15?7.6:s<-12.8?3.4:s<-3?5.6-Math.abs(s+9)*.3:s<0?2.2:5.6,BC2); broken(face('x',HX1),HZ0,HZ1,s=>s>LZ1?7.2:s<LZ0?6.0:10.6-Math.abs(s-VC)*.45,BC2); broken(BK,HZ0,HZ1,s=>5.5-Math.abs(s)*.14,BC2); broken(NZ,HX0,HX1,s=>6.4+Math.sin(s*.5)*1.6,BC2);
  trim(ZF,-4,HX1,HE-.6-.2,.3);
  mosaic(ZF,-12.6,-3.4,2.2,6.8,{k:.7,ruin:s=>5.4-Math.abs(s+9)*.3+Math.sin(s*4)*.25});
  // two bent vault ribs still spanning part way
  { const L=[]; [[-13,.55],[-2,.38]].forEach(([x,f])=>{ const P=[]; for(let k=0;k<=7;k++){ const t=k/7,z=HZ0+.5+t*(HZ1-HZ0)*f; P.push([x+t*.6,6.3+Math.sin(t*PI*.8)*3.2-t*t*2.4,z]); } for(let k=0;k<7;k++) L.push([bg(P[k],P[k+1],.2,.2,4),[70,62,56]]); }); mesh(L); }
  // lobby: glass gone, two folds dropped to the floor, burnt V-columns
  { const L=[],FX=face('x',LX1); broken(face('z',LZ1),LX0,LX1,s=>roofY(s,LZ1)-2-Math.abs(s-9)*.3,{cols:[[132,108,78],[108,88,66],[84,70,56]],w:.95}); FX.bx(LZ0,LZ1,.4,1.0,0,.3,m.black);
    for(let i=0;i<=4;i++){ const z=LZ0+i*FW; bb(L,LX1-.2,LX1+.2,.4,i%2?6.2:3.4,z-.2,z+.2,[60,56,52]); }
    // first two folds still up but sagging, the others down in a heap
    for(let i=2;i<4;i++){ const z=LZ0+i*FW; [[z,FW/2],[z+FW,-FW/2]].forEach(([za,dz])=>fold(C,za,dz,{dy:-1-(3-i)*.6,x1:LF-1.5,sag:1.6,k:.7,cols:C.burn(C.BROWNTILE)})); }
    for(let i=2;i<5;i++){ const z=Math.min(LZ1-.9,LZ0+i*FW); [-1,1].forEach(o=>L.push([bg([LF-1.35,.2,z],[LF-.95,5.2-(4-i)*.6,z+o*.9],.16,.16,6),[54,72,62]])); }
    for(let i=0;i<5;i++){ const z=-10.8+i*2.1; L.push([H.at(H.GEO(4.6,.24,2.0),8.2+(i%2)*1.6,.5+i*.12,z,(i%2?.3:-.25),.3*i,.2),shade(pick([[120,128,134],[96,104,110],[140,146,150]]),.3)]); }
    mesh(L); }
  // pylon snapped at 11 m, top lying across the lobby front, pin rolled off on the grass
  { const L=[]; block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,1.0,m.slab); [-1.45,1.45].forEach((o,k)=>bb(L,PX-.35,PX+.35,1.0,k?11.2:9.4,PZ+o-.3,PZ+o+.3,shade([150,144,138],.2))); bb(L,PX-.25,PX+.55,3.6,10.4,PZ-1.2,PZ+1.2,[30,40,44]); bb(L,PX-.3,PX+.62,3.3,3.6,PZ-1.6,PZ+1.6,[150,146,140]);
    for(let i=0;i<5;i++) bb(L,PX-.25-i*.1,PX+.5,10.4+i*.3,10.7+i*.3,PZ-1.2+i*.3,PZ+1.1-i*.2,[40,44,46]);
    mesh(L); { const G=[]; C.letters(G,face('x',PX+.6),PZ,10.0,'UX',2.2,[166,158,140],{d0:-.06,d1:.16,vert:1}); mesh(G,m.sign); } const g=group(14.25,1.62,-12.0); g.rotation.order='YXZ'; g.rotation.set(PI/2-.04,-.06,0); pin(0,0,0,{par:g,burnt:1}); }
  rubble(HX0+.6,HX1-.6,HZ0+.6,HZ1-.6,3.6,190,{ember:.1}); rubble(LX0+.2,LX1-.2,LZ0+.4,LZ1-.4,2.2,70,{ember:.08});
},
// 2: low heap; a pylon stump and the scorched pin lying in front
destroyed2(H){
  const {m,PI,face,block,broken,rubble,scorch,mesh,bb,group,shade}=H, {pin}=kit(H);
  scorch(HX0,LF,HZ0,HZ1); block(HX0,HX1,HZ0,HZ1,0,.4,m.slab); block(LX0,LX1,LZ0,LZ1,0,.35,m.slab);
  broken(face('x',HX0+.6),HZ0,HZ1,s=>2.2); broken(face('z',HZ0+.6),HX0,HX1,s=>2.6-Math.max(0,s)*.08); broken(face('z',HZ1),HX0,-8,s=>1.6);
  rubble(HX0+.4,HX1-.4,HZ0+.4,HZ1-.4,2.6,320); rubble(LX0,LX1,LZ0+.3,LZ1-.3,1.5,120); scorch(LX0,LX1,LZ0,LZ1);
  const L=[]; block(PX-2.0,PX+2.0,PZ-2.0,PZ+2.0,0,.9,m.slab); [-1.45,1.45].forEach((o,k)=>bb(L,PX-.35,PX+.35,.9,k?3.4:2.4,PZ+o-.3,PZ+o+.3,shade([110,104,98],.2))); mesh(L);
  const g=group(14.6,1.3,-4.6); g.rotation.order='YXZ'; g.rotation.set(0,.35,PI/2); pin(0,0,0,{par:g,burnt:1,upto:17});
}});
}
