// Masuleh row (ir-home-townhouses), 2 × 2 tiles: the Iranian counterpart of the Townhouses on the same plan.
// Kept: three attached houses of different height and colour, steps up to every door, the two-storey bay on the middle house, balconies on the others,
// a lower part at the back of each, small gear on the skyline.
// Iranian: the mountain village where the roof of one house is the yard of the next: three tones of ochre earth on a stone foot, each roof one floor
// above the last, rows of lattice windows with coloured glass, timber galleries, turquoise rails, pointed doorways in tile, carpets and pomegranates.
{
// ---------- shared by every state (metres) ----------
const XF=5.6, XS=1.5, XM=-3.6, XB=-7.5, BASE=1.5, FH=3.5, GD=1.55;      // street wall, set-back top floor, its back, rear wall, door sill, floor height, gallery depth
const OCH=[[[236,186,88],[228,176,78],[242,196,102],[220,166,70]],[[244,220,164],[236,210,152],[248,227,177],[228,200,140]],[[216,142,66],[206,132,58],[224,152,78],[196,122,52]]];
const HS=[ {z0:3.4,z1:10.2,n:2,door:-2.0}, {z0:-3.4,z1:3.4,n:3,door:2.1}, {z0:-10.2,z1:-3.4,n:4,door:-2.0} ].map((h,i)=>({...h,i,c:(h.z0+h.z1)/2,d:(h.z0+h.z1)/2+h.door,T:BASE+FH*(h.n-0)-.2,E:BASE+FH*(h.n+1)-.6,cols:OCH[i]}));   // T terrace, E roof
const BAY=[-.75,4.0,1.25];                                             // timber bay of the middle house: middle, width, depth
const roofs=HS.map(h=>{ const f={kind:'flat',cols:h.cols,z0:h.z0+.05,z1:h.z1-.05,over:.16,t:1.4}; return { top:{...f,x0:XM,x1:XS,y:h.E,p:.5,bh:.24}, ter:{...f,x0:XS,x1:XF,y:h.T,p:.35,band:0}, rear:{...f,x0:XB,x1:XM,y:h.T,p:.35,band:0} }; });
// ---------- small helpers shared by the Iranian homes (same text in every ir-home file). W: walls {f,a,b,c,d,kind,h:holes,o} ----------
const home=(H,C,W)=>{ const {m,bb,bg,mesh,shade,pick,R,J}=H, CHAR=[[60,48,38],[78,60,46],[44,38,33]], ks=k=>k==='buff'?.62:.8;
  const skin=(i,o={},y1)=>{ const w=W[i]; C.wall(w.f,w.a,w.b,w.c,y1??w.d,w.kind,{k:ks(w.kind),holes:w.h||[],...(w.o||{}),...o}); };
  const raw=(i,y1,o={})=>{ const w=W[i],c=o.y0??w.c,t=Math.min(y1,w.d); if(t-c<.3) return; w.f.bx(w.a+.05,w.b-.05,c-.1,t-.05,-.34,-.01,m.black); C.wall(w.f,w.a,w.b,c,t,'buff',{k:.62,cols:C.RAW,holes:w.h||[],...o}); };
  const broke=(i,hf,o={})=>{ const w=W[i]; C.brokenwall(w.f,w.a,w.b,hf,{kind:w.kind,y0:w.c,rough:.7,t:.45,holes:w.h||[],...o}); };
  const foot=(burnt=0)=>W.forEach(w=>{ if(w.c>0&&w.c<2) C.wall(w.f,w.a,w.b,0,w.c,'base',{k:.6,h:w.c>1?w.c/2:w.c,cols:burnt?C.soot(C.BASE):C.BASE}); });
  const pile=(x,z,y,cols,{n=4,w=.42,h=.22,d=.85,rows=4,cc=1}={})=>{ const L=[]; for(let k=0;k<rows;k++) for(let i=0;i<n;i++) for(let j=0;j<cc;j++) if(k<rows-1||i<n-1) bb(L,x+i*w,x+(i+.93)*w,y+k*h,y+(k+.92)*h,z+j*d,z+(j+.95)*d,shade(pick(cols),.14)); mesh(L); };
  const beams=(o,y0,y1,n,r=.13)=>{ const L=[]; for(let i=0;i<n;i++){ const a=R()*3.14,l=1.1+R()*1.2,x=o.x0+l*.7+R()*(o.x1-o.x0-l*1.4),z=o.z0+l*.7+R()*(o.z1-o.z0-l*1.4),y=y0+R()*(y1-y0); L.push([bg([x-Math.cos(a)*l,y,z-Math.sin(a)*l],[x+Math.cos(a)*l,y+J(.8),z+Math.sin(a)*l],r,r,5),shade(pick(CHAR),.25)]); } mesh(L); };
  return {skin,raw,broke,foot,pile,beams,CHAR}; };
const tools=(H,C)=>{ const {face,m,block,mesh,bb,shade,pick}=H,{flip}=C, X=face('x',XF), XT=face('x',XS), M={len:1.6,h:1.0,v:.07,gap:0}, W=[], WW=1.15, WH=2.0, Y=k=>BASE+FH*k;
  HS.forEach((h,i)=>{ const add=(f,a,b,c,d,part,P=[],ex=[])=>W.push({f,a,b,c,d,i,part,P,kind:h.cols,o:M,h:[...C.archholes(P,WW,WH),...ex]}), lo=HS[i-1], F=face('z',h.z1), fl=[...Array(h.n)].map((_,k)=>k);
    add(X,h.z0,h.z1,BASE,h.T,'s',[[h.c-Math.sign(h.door)*1.9,BASE+.7],...(i===1?[]:[[h.c-Math.sign(h.door)*.15,BASE+.7]])],[[h.d-.85,h.d+.85,BASE,BASE+2.9],...fl.slice(1).map(k=>i===1?[BAY[0]-BAY[1]/2,BAY[0]+BAY[1]/2,Y(k),Y(k)+3.2]:[h.c-2.6,h.c+2.6,Y(k)+.35,Y(k)+2.65])]);
    add(XT,h.z0,h.z1,h.T,h.E,'t',[],[[h.c-2.6,h.c+2.6,h.T+.4,h.T+2.5]]); add(flip(face('x',XB)),h.z0,h.z1,BASE,h.T,'r',fl.flatMap(k=>[[h.c-1.7,Y(k)+.8],[h.c+1.7,Y(k)+.8]])); add(flip(face('x',XM)),h.z0,h.z1,h.T,h.E,'r',[[h.c-1.6,h.T+.7],[h.c+1.6,h.T+.7]]);
    if(!lo){ add(F,XB,XF,BASE,h.T,'z',[[-5.6,BASE+.7],[-2.6,BASE+.7],[4.1,BASE+.7],[-5.6,Y(1)+.7]],[[-2.9,2.5,Y(1)+.35,Y(1)+2.65]]); add(F,XM,XS,h.T,h.E,'z',[[-2.4,h.T+.7],[.3,h.T+.7]]); } else { add(F,XS,XF,lo.T,h.T,'z',[[3.6,lo.T+.8]]); add(F,XM,XS,lo.E,h.E,'z',[[-2.4,lo.E+1.0],[.3,lo.E+1.0]]); add(F,XB,XM,lo.T,h.T,'z',[[-5.6,lo.T+.8]]); }
    if(i===2){ const N=flip(face('z',h.z0)); add(N,XB,XF,BASE,h.T,'z',fl.slice(1).flatMap(k=>[-5.4,-2.2,1,4.1].map(s=>[s,Y(k)+.7]))); add(N,XM,XS,h.T,h.E,'z',[[-2.2,h.T+.7]]); } });
  const T=home(H,C,W), win=(w,o={})=>w.P.length&&C.archwins(w.f,w.P,WW,WH,{fill:'orosi',nx:3,ny:3,rw:.2,ring:w.i===1?C.WALNUT:C.CREAM,...o});
  const foot=(burnt=0)=>{ const o={k:.62,h:.5,cols:burnt?C.soot(C.BASE):C.BASE}; [[X,HS[2].z0,HS[0].z1],[face('z',HS[0].z1),XB,XF],[flip(face('x',XB)),HS[2].z0,HS[0].z1],[flip(face('z',HS[2].z0)),XB,XF]].forEach(([f,a,b])=>C.wall(f,a,b,0,BASE,'base',o)); block(XB+.1,XF-.1,HS[2].z0+.1,HS[0].z1-.1,0,BASE-.1,burnt?m.dark:m.slab); };
  const core=(h,mt=m.black)=>{ block(XB+.03,XF-.03,h.z0+.02,h.z1-.02,0,h.T,mt); block(XM+.03,XS-.03,h.z0+.02,h.z1-.02,h.T-.1,h.E,mt); };
  // steps straight out to the street
  const steps=(h,burnt=0)=>H.stairs(X,h.d-1.0,h.d+1.0,0,5,BASE/5,.38,(burnt?C.soot(C.TRAV):C.TRAV)[0]);
  const door=(h,o={})=>{ C.archwins(X,[[h.d,BASE]],1.5,2.85,{fill:'dark',sill:0,rw:.26,...o}); if(!o.burnt) C.doors(X,h.d,1.3,2.0,{y0:BASE}); };
  // timber gallery with a turquoise rail; f, ends, floor height
  const gallery=(f,a,b,y,o={})=>{ C.talar(f,a,b,y,3.25,{n:4,d:GD,rail:0,cols:C.STRAW,...o}); if(o.part) return; const L=[],g=C.off(f,GD-.2); C.gereh(L,g,a+.1,b-.1,y+.1,y+.9,{size:.72,q:C.TURQ,d0:-.05,t:.09,dd:.1}); g.bb(L,a,b,y+.9,y+1.06,-.12,.14,shade(C.CREAM[0],.05)); mesh(L); };
  // bay of carved timber, two floors of coloured glass
  const bay=(o={})=>{ const [c,w,d]=BAY,f=C.off(X,d),L=[],y0=Y(1)-.1,y1=Y(3)-.35,q=()=>shade(pick(o.cols||C.WALNUT),.12); block(XF-.1,XF+d-.05,c-w/2+.05,c+w/2-.05,y0,y1,o.mt||m.black); [face('z',c+w/2),flip(face('z',c-w/2))].forEach(g=>{ for(let k=0;k<11;k++) g.bb(L,XF,XF+d-.02,y0+(y1-y0)*k/11+.02,y0+(y1-y0)*(k+1)/11-.02,-.1,.06,q()); }); [y0,Y(2)-.2,y1-.3].forEach(y=>f.bb(L,c-w/2-.12,c+w/2+.12,y,y+.42,-.1,.2,q())); for(let i=0;i<4;i++) f.bb(L,c-w/2+.2+i*(w-.4)/3-.14,c-w/2+.2+i*(w-.4)/3+.14,y0-.5,y0,-d,.05,q()); for(let i=0;i<4;i++) if(!o.bare) bb(L,XF-.05,XF+d+.3,y1,y1+.2,c-w/2-.25+i*(w+.5)/4+.01,c-w/2-.25+(i+1)*(w+.5)/4-.01,shade(C.STRAW[i],.05)); mesh(L); if(!o.empty) [1,2].forEach(k=>C.orosi(f,c,Y(k)+1.75,w-.3,2.25,{n:3})); };
  // ends of the roof beams under the eaves
  const ends=(h,q=C.WALNUT)=>{ const L=[]; [[X,h.T],[XT,h.E]].forEach(([f,y])=>{ for(let s=h.z0+.35;s<h.z1-.2;s+=.72) f.bb(L,s-.11,s+.11,y-.42,y-.18,0,.5,shade(pick(q),.1)); }); if(!h.i) for(let s=XB+.4;s<XF;s+=.72) face('z',h.z1).bb(L,s-.11,s+.11,h.T-.42,h.T-.18,0,.45,shade(pick(q),.1)); mesh(L); };
  return {...T,W,X,XT,Y,win,foot,core,steps,door,gallery,bay,ends}; };

registerBuilding({ id:'ir-home-townhouses', name:'Masuleh Row', role:'Three ochre houses climbing a hillside, with timber galleries and lattice windows · 2 × 2 tiles', dist:56, ty:7.8, seed:95,

build(H){
  const {m,face,mesh,shade}=H, C=IR(H), T=tools(H,C), {X,XT,Y,W}=T, Q=[], L=[];
  T.foot(); HS.forEach(h=>T.core(h)); W.forEach((w,i)=>{ T.skin(i); T.win(w); });
  HS.forEach((h,i)=>{ T.steps(h); T.door(h); T.ends(h); X.bb(Q,h.d+1.15,h.d+1.4,BASE+1.8,BASE+2.25,.05,.32,[255,222,150]); C.orosi(XT,h.c,h.T+1.45,5.0,2.0,{n:4});
    const r=roofs[i]; C.seamroof(r.rear); const y=C.seamroof(r.top).top, t=C.seamroof(r.ter).top; C.frieze(XT,h.z0,h.z1,h.E+.02-.62,{h:.4,pat:'zig',edge:.1});
    // the terrace: turquoise rail, carpet over it, a pomegranate
    { const g=face('x',XF+.12); C.gereh(L,g,h.z0+.1,h.z1-.1,t+.25,t+1.0,{size:.72,q:C.TURQ,d0:-.15,t:.09,dd:.1}); g.bb(L,h.z0+.05,h.z1-.05,t+1.0,t+1.16,-.22,.04,shade(C.CREAM[0],.05)); if(!i){ const e=face('z',h.z1+.1); C.gereh(L,e,XS+.1,XF,t+.25,t+1.0,{size:.72,q:C.TURQ,d0:-.15,t:.09,dd:.1}); e.bb(L,XS+.05,XF+.1,t+1.0,t+1.16,-.22,.04,shade(C.CREAM[0],.05)); } C.carpet(C.off(g,.06),h.c+[1.6,-1.3,1.6][i],t-.05,1.5,2.1,{seed:[0,1,3][i]}); C.pomegranate(XF-1.0,h.z1-1.2,{y:t,k:.78}); C.planter(XF-.9,h.z0+1.2,{kind:'pom',y:t,w:.75,h:.55}); }
    if(i===0) C.evapcoolers(-1.2,h.c+1.2,y,{n:1,k:.9}); if(i===1){ C.evapcoolers(-1.3,h.c-1.4,y,{n:1,k:.9}); C.chimney(-2.4,h.c+1.8,y-.2,y+2.1,{w:.9,d:.9,cols:h.cols}); } if(i===2){ C.watertanks(-1.2,h.c+1.4,y,{n:1,k:.9}); C.chimney(-2.4,h.c-1.8,y-.2,y+2.2,{w:.9,d:.9,cols:h.cols}); } });
  // ---------- galleries on the low and the high house and on the shaded side, timber bay on the middle one ----------
  const G=[[X,HS[0].c-3.0,HS[0].c+3.0,1],[X,HS[2].c-3.0,HS[2].c+3.0,1],[X,HS[2].c-3.0,HS[2].c+3.0,2],[X,HS[2].c-3.0,HS[2].c+3.0,3]]; G.forEach(([f,a,b,k])=>{ C.orosi(f,(a+b)/2,Y(k)+1.5,5.0,2.2,{n:4}); T.gallery(f,a,b,Y(k),{roof:k===1&&f===X&&a<0?0:1}); }); { const f=face('z',HS[0].z1); C.orosi(f,-.2,Y(1)+1.5,5.2,2.2,{n:4}); T.gallery(f,-3.3,2.9,Y(1),{d:1.0}); } T.bay(); mesh(L); mesh(Q,m.sign);
},

// 1: stone foot of the whole row, first bricks, door steps, timber and bricks on site
build1(H){
  const {m,mesh,siteboard}=H, C=IR(H), T=tools(H,C), L=[]; T.foot(); C.paving(L,{x0:XB+.1,x1:XF-.1,z0:HS[2].z0+.1,z1:HS[0].z1-.1},BASE-.12,BASE+.02,{t:1.8,cols:C.CONCS}); mesh(L); T.W.forEach((w,i)=>{ if(w.c===BASE) T.raw(i,BASE+[.8,1.4,2.0][w.i]); }); HS.forEach(h=>T.steps(h)); [-3.4,3.4].forEach((z,k)=>H.block(XB+.3,XF-.3,z-.2,z+.2,BASE,BASE+1.2-k*.3,m.slab)); T.pile(-3,-8.6,BASE,C.WOOD,{n:7,w:.34,d:4.4}); T.pile(-1.5,5.4,BASE,C.RAW,{n:5,cc:2,w:.5,h:.28}); T.pile(6.8,4.6+2.6,0,C.TURQ,{n:3,cc:2}); siteboard(7.0,-.6,0);
},

// 2: raw brick shells of all three at their stepped heights, timber roof beams, galleries and the bay as bare timber
build2(H){
  const {m,mesh,bb,shade,pick,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {X,Y,W}=T, L=[], w=()=>shade(pick(C.WOOD),.2); T.foot(); W.forEach((q,i)=>T.raw(i,q.part==='t'||(q.c>=HS[q.i].T-.1)?q.c+1.6:q.d-.3)); HS.forEach((h,i)=>{ T.steps(h); C.roofframe({...roofs[i].ter,ax:'z',part:.6,prop:1.5}); C.roofframe({...roofs[i].rear,ax:'z',part:.99,prop:.3}); [XM+.2,-1,XS-.2].forEach(x=>[h.z0+.25,h.c,h.z1-.25].forEach(z=>bb(L,x-.13,x+.13,h.T-.1,h.E,z-.13,z+.13,w()))); for(let z=h.z0+.25;z<h.z1;z+=.9) bb(L,XM-.2,XS+.4,h.E,h.E+.22,z-.1,z+.1,w()); [XM+.2,XS-.2].forEach(x=>bb(L,x-.12,x+.12,h.E-.22,h.E,h.z0+.1,h.z1-.1,w())); });
  [[HS[0].c,1],[HS[2].c,1],[HS[2].c,2],[HS[2].c,3]].forEach(([c,k])=>T.gallery(X,c-3,c+3,Y(k),{part:'frame'})); T.bay({empty:1,cols:C.WOOD,mt:m.dark}); mesh(L); scaffold(X,HS[1].z0+.1,HS[1].z0+1.3,HS[1].T-1.6,.3); siteboard(7.0,-.6,0);
},

// 3: ochre earth on the two lower houses, the high one still brick above, windows open, galleries roofed but without rails
build3(H){
  const {m,siteboard,scaffold}=H, C=IR(H), T=tools(H,C), {X,Y,W}=T; T.foot(); HS.forEach(h=>T.core(h)); W.forEach((w,i)=>{ if(w.i<2){ T.skin(i); T.win(w,{fill:w.i?'dark':'orosi'}); } else T.raw(i,99); }); HS.forEach((h,i)=>{ T.steps(h); T.door(h); T.ends(h,C.WOOD); C.roofframe({...roofs[i].top,ax:'x',part:[.99,.99,.4][i],prop:.3,cols:h.cols}); C.roofframe({...roofs[i].ter,ax:'z',part:[.99,.99,.5][i],prop:.3,cols:h.cols}); C.roofframe({...roofs[i].rear,ax:'z',part:.99,cols:h.cols}); }); C.orosi(X,HS[0].c,Y(1)+1.5,5.0,2.2,{n:4}); C.talar(X,HS[0].c-3,HS[0].c+3,Y(1),3.25,{n:4,d:GD,rail:0}); [1,2,3].forEach(k=>T.gallery(X,HS[2].c-3,HS[2].c+3,Y(k),{part:'frame'})); T.bay({empty:1}); T.pile(3.0,6.4,HS[0].T+.3,C.WOOD,{n:4,w:.3,d:2}); scaffold(X,HS[1].z0+.1,HS[1].z0+1.3,HS[1].T-1.6,.3); siteboard(7.0,-.6,0);
},

// burnt out: earth fronts sooty and split, roof beams fallen in, the bay hanging, galleries half gone
destroyed1(H){
  const {m,block,rubble,scorch}=H, C=IR(H), T=tools(H,C), {X,Y,W}=T, HP={cols:[...OCH.flatMap(q=>C.soot(q).slice(0,6)),...C.HEAP.slice(0,8)]}; scorch(XB,XF+2,HS[2].z0,HS[0].z1); T.foot(1);
  W.forEach((w,k)=>{ const h=HS[w.i],top=w.d-(w.part==='t'?1.3:.4)-(w.i===2?1.2:0),cut=w.part==='s'?(w.i===2?s=>s>h.c?h.T-4.4-(s-h.c)*.5:h.T-1.2:s=>h.T-.8-Math.max(0,s-h.c)*.5):w.part==='t'?s=>w.c+1.5+Math.sin(s*2)*.8:s=>top+Math.sin(s*1.1+k)*.6-(w.i===2&&w.part==='z'?Math.max(0,s)*.35:0); if(w.i===2&&w.part==='z'&&w.a>=XS) return; C.brokenwall(w.f,w.a,w.b,cut,{kind:w.kind,cols:C.soot(w.kind),y0:w.c,rough:.7,t:.45,holes:w.h}); if(w.part==='s'||(w.part==='z'&&!w.i&&w.c<3)) T.win(w,{burnt:1,fill:'dark'}); });
  HS.forEach((h,i)=>{ T.steps(h,1); T.door(h,{burnt:1}); const L=[],q=C.soot(C.CONCS); for(let k=1;k<h.n;k++) C.paving(L,{x0:XB+.4,x1:XF-.4,z0:h.z0+.2,z1:h.z1-.2},T.Y(k)-.5,T.Y(k)-.25,{t:1.7,cols:q,tilt:.05,on:(u,v)=>Math.sin(u*7+k*2+i)+Math.cos(v*6+k)>-.4}); if(L.length) H.mesh(L); C.brokenroof({...roofs[i].top,y:h.E-(i===2?3.6:1.8),keep:.5,drop:2.4}); if(i<2) C.brokenroof({...roofs[i].ter,y:h.T-.8,keep:.5,drop:2.4}); T.beams({x0:XS,x1:XF,z0:h.z0,z1:h.z1},h.T-1.2,h.T-.4-(i===2?2:0),4,.12); block(XB+.5,XF-.6,h.z0+.4,h.z1-.4,BASE,T.Y(h.n-1)-.6,m.dark); });
  T.bay({bare:1,empty:1,cols:[[70,54,42],[58,46,38]],mt:m.dark}); [[HS[0].c,1],[HS[2].c,1],[HS[2].c,2]].forEach(([c,k])=>T.gallery(X,c-3,c+3,Y(k),{part:'broken'})); C.carpet(C.off(X,.2),HS[1].c+2.2,HS[1].T-2.0,1.5,1.9,{seed:1}); C.teamline(H.face('z',HS[0].z1),XB+.3,XB+3,7.4,{h:.22,d:.2}); T.beams({x0:XF,x1:XF+1.6,z0:-9,z1:9},.5,1.4,9,.12); C.sherds(XF+.1,XF+2,-9,9,50,{h:.6,k:.8}); rubble(XF,XF+1.7,-9.5,-4,1.5,40,HP); rubble(XF,XF+1.5,1,6,1.2,30,HP);
},

// low stepped heap of ochre earth and charred beams, one doorway left standing
destroyed2(H){
  const {m,rubble,scorch}=H, C=IR(H), T=tools(H,C), {W}=T, HP={cols:[...OCH.flatMap(q=>[...C.soot(q).slice(0,3),C.K(q[0],.8)]),...C.HEAP.slice(0,6)]}; scorch(XB,XF+2,HS[2].z0,HS[0].z1); T.foot(1); W.forEach((w,k)=>{ if(w.c!==BASE) return; const b=BASE+[.9,1.5,2.6][w.i]; C.brokenwall(w.f,w.a,w.b,s=>b+Math.sin(s*1.1+k)*.6,{kind:w.kind,cols:C.soot(w.kind),y0:BASE,rough:.6,t:.45,holes:w.part==='s'?[[HS[w.i].d-.9,HS[w.i].d+.9,BASE,9]]:[]}); }); HS.forEach((h,i)=>{ T.steps(h,1); if(i!==1) T.door(h,{burnt:1}); T.beams({x0:XB+.5,x1:XF,z0:h.z0,z1:h.z1},BASE+.8,BASE+1.8+i*.7,7,.14); C.lay(()=>rubble(XB+.4,XF-.3,h.z0+.1,h.z1-.1,2.4+i*.9,170,HP),[0,BASE-.3,0]); });
  C.sherds(XB+1,XF+1.8,-9.5,9.5,80,{h:1.0,k:.8}); rubble(XF,XF+1.6,-9,9,1.3,90,HP); C.carpet(H.face('x',XF+.4),1.0,1.0,1.5,1.7,{seed:1});
}});
}
