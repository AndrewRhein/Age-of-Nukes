// German half-timbered house (de-home-colonial, "Fachwerkhaus"), 2 × 2 tiles: the German counterpart of the Colonial House on the same plan.
// Kept: a symmetrical two-storey block with a long steep roof to the sun, a chimney at each end, dormers in the long slope, a two-storey gabled
// centrepiece on posts with steps in the middle of the front, a lower one-storey kitchen wing on +Z.
// German: dark timber frame with crosses and braces over cream render, the upper floor jettied on beam ends, a steep red beaver-tail roof with
// half-hipped ends and two rows of small dormers, a timbered cross gable over an open porch, green shutters, geranium boxes, a rubble stone kitchen.
{
// ---------- every number (metres) ----------
const X0=-5.2, X1=5.2, Z0=-7.9, Z1=7.9, JT=.32;            // main block, how far the upper floor hangs over
const PL=1.1, F2=4.85, E=8.5, RH=8.4, OV=.55;              // plinth top, upper floor, eave, rise of the roof
const AX=8.75, AZ=2.75, AF=4.85, AE=8.9, AH=4.9;           // cross gable: front, half width, its floor, eave, rise
const WX0=-4.5, WX1=2.4, WZ1=12.35, WE=4.7, WR=4.3;        // kitchen wing on +Z
const CH=[[-1.5,-5.9],[-1.5,5.9]], CHT=19.0;               // chimneys
const WW=1.1, WH=1.55, Y1=3.0, Y2=6.75;                    // windows
const roofs=()=>({ main:{kind:'walm',mat:'biber',x0:X0-JT,x1:X1+JT,z0:Z0-JT,z1:Z1+JT,y:E,h:RH,over:OV,ax:'z',hip:.34,fine:.78,s:.8,gstep:1.55,gst:2.75},
  bay:{kind:'gable',mat:'biber',x0:X1-4.6,x1:AX,z0:-AZ,z1:AZ,y:AE,h:AH,over:.5,ax:'x',fine:.78,s:.72,ends:[1],gstep:1.35,gst:9},
  wing:{kind:'walm',mat:'biber',x0:WX0,x1:WX1,z0:Z1-.5,z1:WZ1,y:WE,h:WR,over:.45,ax:'z',hip:.36,fine:.78,s:.72,ends:[1],gstep:1.3,gst:9} });

registerBuilding({ id:'de-home-colonial', name:'Half-timbered House', role:'Timber-framed town house with a steep tiled roof · 2 × 2 tiles', dist:56, ty:7.2, seed:91,
build(H){
  const {m,at,bb,shade,pick,face,mesh,block,bush,GEO,stairs}=H, C=DE(H), RF=roofs(), {flip}=C, L=[], Q=[], LT=[255,222,150], c=(WX0+WX1)/2;
  const FX=face('x',X1), FZ=face('z',Z1), BX=flip(face('x',X0)), BZ=flip(face('z',Z0)), T={step:1.75,w:.21}, hz={rahmen:'holz',k:.7,warm:.22}, gr={...hz,shut:C.TANNE};
  // ---------- main block: stone foot, framed ground floor, framed upper floor hanging over on beam ends ----------
  block(X0+.05,X1-.02,Z0+.05,Z1-.02,0,F2,m.slab); block(X0-JT+.05,X1+JT-.02,Z0-JT+.05,Z1+JT-.02,F2,E,m.slab);
  [[FX,Z0,-2.2],[FX,2.2,Z1],[FZ,WX1,X1],[FZ,X0,WX0],[BX,Z0,Z1],[BZ,X0,X1]].forEach(([F,a,b])=>{ C.wall(F,a,b,0,PL,'bosse',{len:1.15,h:.52,gap:.07,d1:.26}); F.bb(L,a,b,PL,PL+.12,0,.32,shade(C.QUADER[2],.1)); });
  const lo=[-6.35,-4.1,4.1,6.35], up=[-6.6,-4.2,4.2,6.6], lz=[3.75], uz=[-2.6,2.6];
  const G=(F,a,b,S,o={},ho=[])=>{ const P=S.map(s=>[s,Y1]); C.fachwerk(F,a,b,PL+.12,F2-.5,{...T,holes:[...C.holes(P,WW,WH),...ho],...o}); C.fenster(F,P,WW,WH,o.f||gr); };
  const U=(F,a,b,S,o={},ho=[])=>{ const F1=C.off(F,JT),P=S.map(s=>[s,Y2]); C.fachwerk(F1,a-JT,b+JT,F2+.22,E-.05,{...T,holes:[...C.holes(P,WW,WH),...ho],...o}); C.fenster(F1,P,WW,WH,o.f||{...gr,blumen:.9}); C.vorkragung(F,a-JT,b+JT,F2,JT,{step:.72}); };
  G(FX,Z0,Z1,lo,{},[[-1.9,1.9,0,F2]]); U(FX,Z0,Z1,up,{},[[-AZ,AZ,0,E+1]]); G(FZ,WX1,X1,[]); U(FZ,X0,X1,uz,{f:{...hz,shut:C.TANNE}}); G(BX,Z0,Z1,[-6,-2,2,6],{f:hz}); U(BX,Z0,Z1,[-6,-2,2,6],{f:hz}); G(BZ,X0,X1,[-2.6,2.6],{f:hz}); U(BZ,X0,X1,[-2.6,2.6],{f:hz});
  // ---------- roof: half hips, two rows of dormers, chimneys ----------
  { const g=[[-1.55,10.35],[1.55,10.35]]; C.seamroof({...RF.main,gholes:C.holes(g,1.0,1.35)}); C.fenster(face('z',Z1+JT),g,1.0,1.35,hz); C.fenster(flip(face('z',Z0-JT)),g,1.0,1.35,hz);
    C.gauben(RF.main,'x+',[-5.5,5.5],{t:.15,w:2.1,h:1.15,warm:.3}); C.gauben(RF.main,'x+',[-4.3,4.3],{t:.56,w:1.6,h:.82,kind:'fleder'}); C.gauben(RF.main,'x-',[-5,0,5],{t:.15,w:2.1,h:1.15});
    CH.forEach(([x,z])=>C.schornstein(x,z,E+5,CHT,{w:1.35,d:1.05})); }
  // ---------- cross gable: a framed room on posts over the open porch, its own steep gable to the sun ----------
  { const FA=face('x',AX), P=[[-1.22,6.9],[1.22,6.9]], g=[[0,AE+1.75]]; block(X1,AX-.02,-AZ+.05,AZ-.05,AF-.12,AE,m.slab); block(X0+3,AX-.3,-AZ+.3,AZ-.3,AE-.1,AE+.2,m.slab);
    C.fachwerk(FA,-AZ,AZ,AF+.2,AE-.05,{...T,step:1.3,holes:C.holes(P,1.15,1.65)}); C.fenster(FA,P,1.15,1.65,{...hz,warm:.35,blumen:1.05}); [face('z',AZ),flip(face('z',-AZ))].forEach(F=>{ C.fachwerk(F,X1+JT,AX,AF+.2,AE-.05,{...T,step:1.4,pat:['x']}); C.vorkragung(F,X1+.1,AX,AF,.05,{step:.7}); }); C.vorkragung(FA,-AZ,AZ,AF,.08,{step:.68});
    C.seamroof({...RF.bay,gholes:C.holes(g,1.0,1.3)}); C.fenster(FA,g,1.0,1.3,{...hz,warm:.5}); C.wetterhahn(AX+.1,AE+AH+.15,0,.95);
    // porch: slab, posts with braces, door between side lights, bench-high rail
    block(X1,AX+.25,-AZ,AZ,0,PL-.1,m.slab); [[face('x',AX+.25),-AZ,AZ],[face('z',AZ),X1,AX+.25],[flip(face('z',-AZ)),X1,AX+.25]].forEach(([F,a,b])=>C.wall(F,a,b,0,PL-.1,'bosse',{len:1.0,h:.5,gap:.07,d1:.2})); for(let i=0;i<4;i++) for(let j=0;j<3;j++) bb(L,X1+.05+j*1.25,X1+1.27+j*1.25,PL-.1,PL+.03,-AZ-.08+i*1.415,-AZ+1.3+i*1.415,shade(C.QUADER[2],.14));
    C.staender([[AX-.2,-AZ+.2],[AX-.2,-.98],[AX-.2,.98],[AX-.2,AZ-.2]],PL,AF-.55,{r:.16,brace:.75}); [1,-1].forEach(e=>{ const F=e>0?face('z',AZ-.1):flip(face('z',-AZ+.1)); C.fachwerk(F,X1+.1,AX-.35,PL,PL+1.0,{step:.9,w:.16,k:1,pat:['x'],d:.16}); }); [[-AZ+.35,-1.1],[1.1,AZ-.35]].forEach(([a,b])=>{ const F=face('x',AX-.28); F.bb(L,a,b,PL+.92,PL+1.06,0,.2,C.EICHE); F.bb(L,a,b,PL+.1,PL+.2,0,.16,C.EICHE); for(let s=a+.12;s<b;s+=.24) F.bb(L,s-.05,s+.05,PL+.2,PL+.92,.03,.12,shade(C.HOLZ[2],.15)); });
    C.fachwerk(FX,-AZ+.1,AZ-.1,PL,AF-.5,{step:1.2,holes:[[-.95,.95,PL,PL+2.75],...C.holes([[-1.75,3],[1.75,3]],.75,1.4)]}); C.fenster(FX,[[-1.75,3],[1.75,3]],.75,1.4,{...hz,warm:.6}); C.portefen(FX,0,1.6,2.6,{y0:PL,q:C.TANNE,fr:C.QUADER[2],warm:.7}); stairs(face('x',AX+.25),-1.15,1.15,0,3,(PL-.1)/3,.52,C.QUADER[2]);
    [-1.2,1.2].forEach(z=>{ FX.bb(L,z-.1,z+.1,PL+2.45,PL+2.55,0,.45,C.STAHL); FX.bb(Q,z-.13,z+.13,PL+1.98,PL+2.42,.24,.5,LT); }); }
  // ---------- kitchen wing: rubble stone with sandstone dressings, timbered half-hipped gable ----------
  { const WF=face('x',WX1), WG=face('z',WZ1), WB=flip(face('x',WX0)), pw=[[c-1.7,2.5],[c+1.7,2.5]], pe=[[11.35,2.5]], g=[[c,WE+1.35]]; block(WX0+.05,WX1-.05,Z1-.1,WZ1-.05,0,WE+.1,m.slab); const W={k:.8};
    C.wall(WF,Z1,WZ1,0,WE,'tuff',{...W,holes:[[8.35,9.95,0,3.05],...C.holes(pe,1.0,1.5)]}); C.wall(WG,WX0,WX1,0,WE-.05,'tuff',{...W,holes:C.holes(pw,1.1,1.55)}); C.wall(WB,Z1,WZ1,0,WE,'tuff',W); C.fenster(WG,pw,1.1,1.55,{rahmen:'creme',shut:C.TANNE,warm:.35}); C.fenster(WF,pe,1.0,1.5,{rahmen:'creme',shut:null,warm:.4,blumen:.9});
    C.portefen(WF,9.15,1.2,2.55,{y0:.4,q:C.TANNE,fr:C.QUADER[2],warm:.4}); stairs(WF,8.3,10.0,0,2,.2,.4,C.QUADER[2]); C.quoins(WX1,WZ1,.1,WE-.2,1,1,{q:C.QUADER[2],h:.55,l:.8}); C.quoins(WX0,WZ1,.1,WE-.2,-1,1,{q:C.QUADER[2],h:.55,l:.8});
    C.seamroof({...RF.wing,gholes:C.holes(g,1.0,1.15)}); C.fenster(WG,g,1.0,1.15,hz); C.vorkragung(WG,WX0,WX1,WE-.02,.05,{step:.7,h:.26}); C.gauben(RF.wing,'x+',[10.7],{t:.17,w:1.7,h:.95}); }
  // ---------- foot of the walls: low hedge, two tubs of flowers beside the steps ----------
  { const Gn=[]; [[-7.4,-3.4],[3.4,7.4]].forEach(([a,b])=>{ for(let z=a;z<b;z+=.42) bush(Gn,X1+.75,0,z,.42,.7,.3,3); }); [-1.95,1.95].forEach(z=>{ const x=AX+.95; L.push([at(GEO(.8,.62,.8),x,.31,z),shade(C.HOLZ[2],.12)],[at(GEO(.9,.1,.9),x,.62,z),shade(C.HOLZ[1],.1)]); for(let i=0;i<46;i++){ const a=H.R()*6.28,r=.42*Math.sqrt(H.R()),red=H.R()<.5; Gn.push([at(GEO(.22,.22,.22),x+Math.cos(a)*r,.8+H.R()*.35+(red?.15:0),z+Math.sin(a)*r,a,a,0),shade(red?[214,42,44]:[66,112,50],.4)]); } }); mesh(Gn,m.leaf); }
  C.downpipe(C.off(FX,JT),[Z0+.15,Z1-.15],.1,E-.7,{d:.36,r:.08,q:[150,128,108]});
  mesh(L); mesh(Q,m.sign);
} });
}
