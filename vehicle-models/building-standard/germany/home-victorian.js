// German Gründerzeit villa (de-home-victorian), 2 × 2 tiles: the same plan as `home-victorian`. Kept: tall main block with its gable to the sun, cross wing with a bay
// window on +Z, round corner turret with a tall pointed roof, veranda round the sunny corner with steps, corbelled chimney, low kitchen behind.
// German: buff brick with red sandstone corners, bands and window frames, a curved show gable, blue slate roofs and turret cone, a timbered wing gable, the veranda
// as a glazed winter garden in fir green iron with a balustraded terrace on it.
{
// ---------- every number (metres): the same as `home-victorian` ----------
const AX0=-6, AX1=6, AZ=5, PL=1.0, E=9.9, AR=6.4;                   // main block, plinth, eave, rise (ridge along x)
const BX0=-5.2, BX1=1.8, BZ1=9.4, BR=4.7, BC=-1.7;                 // cross wing on +Z
const TX=5.7, TZ=-5.0, TR=2.4, TE=13.2, TH=7.7;                    // turret: centre, radius, eave, cone
const PX1=8.6, PZ0=-2.4, PZ1=9.7, PE=4.7;                          // winter garden: front, start, end, eave
const KX0=-9.2, KZ0=-3.6, KZ1=3.2, KE=4.6;                         // kitchen
const Y1=3.1, Y2=7.4, WW=1.15, WH=2.2;                             // window middles and size
const BUFF=[[226,190,128],[216,178,116],[234,200,140],[206,168,108],[222,184,122]], SL=[[78,92,114],[68,82,104],[90,104,126],[60,72,94]];

registerBuilding({ id:'de-home-victorian', name:'Gründerzeit Villa', role:'Brick villa with a corner turret and winter garden · 2 × 2 tiles', dist:54, ty:7.6, seed:92,
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, {m,bb,shade,pick,face,mesh,block,bush,stairs}=H, L=[], N=[], w={rahmen:'sand',style:'stone',k:.8,warm:.2}, r={mat:'schiefer',cols:SL,fine:.78,s:.75};
  const brick=(F,a,b,y0,y1,holes=[],top)=>{ C.wall(F,a,b,y0,Math.min(y1,PL),'bosse',{k:.62,holes}); C.brick(F,a,b,PL,y1,{cols:BUFF,len:.72,h:.34,gap:.04,v:.2,holes,...(top?{top}:{})}); [PL+.05,5.2].forEach(y=>y<y1&&!holes.some(h=>h[0]<=a&&h[1]>=b)&&C.stringcourse(F,a,b,y,{h:.24,d:.24,q:S[1]})); };
  const FX=face('x',AX1), FZ=face('z',AZ), BX=flip(face('x',AX0)), BZ=flip(face('z',-AZ)), WF=face('x',BX1), WZ=face('z',BZ1), WB=flip(face('x',BX0)), O=(F,a,b,top,P,ho=[],o={})=>{ C.fenster(F,P,WW,WH,{...w,...o}); brick(F,a,b,0,top,[...C.holes(P,WW,WH),...ho]); };
  // ---------- main block with the curved gable ----------
  block(AX0+.05,AX1-.02,-AZ+.05,AZ-.02,0,E,m.slab); const D=[[1.1,3.0,PL,PL+3.2]];
  O(FX,-AZ+1.6,AZ,E,[[-1.2,Y2],[1.3,Y2],[3.7,Y2],[-1.2,Y1]],D); O(FZ,BX1,AX1,E,[[3.9,Y2]]); O(FZ,AX0,BX0,E,[]); O(BX,-AZ,AZ,E,[[-3,Y1],[0,Y2],[-3,Y2],[3,Y2]],[],{style:'plain'}); O(BZ,AX0,AX1,E,[[-3.6,Y1],[-.4,Y1],[-3.6,Y2],[-.4,Y2]],[],{style:'plain'}); C.portefen(FX,2.05,1.6,2.9,{y0:PL,q:C.TANNE,fr:S[1],warm:.6});
  const rf={...r,kind:'gable',x0:AX0,x1:AX1-.8,z0:-AZ,z1:AZ,y:E,h:AR,over:.6,overl:.0,verge:0,ax:'x',gable:'ziegel',ends:[-1]}; C.seamroof(rf); C.giebel(FX,-AZ,AZ,E,E+AR+1.5,{kind:'schweif',cols:BUFF,cap:S[2],t:.8,len:.72}); C.fenster(FX,[[0,E+2.2]],1.5,2.2,{...w,warm:.5}); C.fenster(FX,[[0,E+4.95]],.75,1.0,{...w,style:'plain'}); C.stringcourse(FX,-AZ-.1,AZ+.15,E,{h:.36,d:.42,q:S[2]}); C.quoins(AX1,AZ,PL,E-.2,1,1,{q:S[2],h:.55,l:.85}); C.gauben(rf,'z-',[-3,1.5],{t:.18,w:1.6,h:1.05}); C.gauben(rf,'z+',[3.9],{t:.16,w:1.5,h:1.05});
  // ---------- cross wing: timbered gable, bay window in sandstone ----------
  { block(BX0+.05,BX1-.02,AZ-.1,BZ1-.02,0,E,m.slab); O(WZ,BX0,BX1,E,[[-3.7,Y2],[BC,Y2],[.3,Y2],[-4.2,Y1],[.8,Y1]],[[BC-1.5,BC+1.5,0,PL+3.6]]); O(WF,AZ,BZ1,E,[[7.3,Y2]]); O(WB,AZ,BZ1,E,[[7.3,Y1],[7.3,Y2]],[],{style:'plain'}); C.quoins(BX1,BZ1,PL,E-.2,1,1,{q:S[2],h:.55,l:.85}); C.quoins(BX0,BZ1,PL,E-.2,-1,1,{q:S[2],h:.55,l:.85});
    const g=[[BC,E+1.7]]; C.seamroof({...r,kind:'gable',x0:BX0,x1:BX1,z0:1,z1:BZ1,y:E,h:BR,over:.55,overl:.5,ax:'z',ends:[1],gable:'fachwerk',gcols:C.OCKERF,gq:C.OCHSE,gstep:1.4,gst:9,gholes:C.holes(g,1,1.3)}); C.fenster(WZ,g,1,1.3,{rahmen:'holz',k:.7}); C.vorkragung(WZ,BX0,BX1,E,.1,{step:.7,h:.26,q:C.OCHSE});
    const z=BZ1+1.35, F=face('z',z), P=[[BC-.72,Y1],[BC+.72,Y1]]; block(BC-1.6,BC+1.6,BZ1-.1,z-.02,0,PL+3.7,m.slab); C.fenster(F,P,1.0,2.1,w); C.wall(F,BC-1.65,BC+1.65,0,PL+3.7,'quader',{k:.6,holes:C.holes(P,1.0,2.1)}); [face('x',BC+1.65),flip(face('x',BC-1.65))].forEach(G=>{ const q=[[BZ1+.7,Y1]]; C.fenster(G,q,.7,2.1,w); C.wall(G,BZ1,z,0,PL+3.7,'quader',{k:.6,holes:C.holes(q,.7,2.1)}); C.balustrade(G,BZ1+.1,z,PL+3.75,{h:.8,q:S[2],step:1.3}); }); C.balustrade(F,BC-1.7,BC+1.7,PL+3.75,{h:.8,q:S[2],step:1.7}); C.stringcourse(F,BC-1.8,BC+1.8,PL+3.7,{h:.26,d:.3,q:S[1]}); }
  C.schornstein(-2.6,1.6,E+3,E+AR+2.4,{w:1.5,d:1.0,mat:'schiefer',cols:BUFF});
  // ---------- turret ----------
  { const a=[-1.25,-.55,.15]; C.rundturm(TX,TZ,TR,0,PL,{cols:C.BOSSE,h:.5,len:1.0}); C.rundturm(TX,TZ,TR-.05,PL,TE,{cols:BUFF,h:.36,len:.72,slits:[...a.map(q=>[q,Y1,.85,2]),...[...a,.85,-2].map(q=>[q,Y2,.85,2]),...[...a,.85,1.55,-2,-2.8].map(q=>[q,11.5,.85,1.9])]}); const B=[]; [[PL+.05,.24],[5.2,.24],[E,.36],[TE-.2,.36]].forEach(([y,h])=>C.ringbox(B,TX,TZ,y,TR-.03,{h,d:.26,n:18,q:S[1]})); mesh(B); C.kegel(TX,TZ,TE+.12,TR+.42,TH,{mat:'schiefer',n:20,fine:.8,ball:.7}); }
  // ---------- winter garden with a terrace on it ----------
  { const G=[38,72,56], ya=PL, d=2.05; [[AX1,PX1,PZ0,PZ1],[BX1,AX1+.1,AZ,PZ1]].forEach(([a,b,c,e])=>{ block(a,b-.03,c+.03,e-.03,0,PL,m.slab); block(a,b-.4,c+.4,e-.4,PL,PL+.06,m.inC); block(a,b,c,e,PE-.1,PE+.12,m.deck); }); block(AX1,AX1+.05,PZ0+.4,AZ,PL,PE-.2,m.inC);
    const X=face('x',PX1), Z=face('z',PZ1), Q=flip(face('z',PZ0)); [[X,PZ0,d-.95],[X,d+.95,PZ1],[Z,BX1+.02,PX1],[Q,AX1,PX1]].forEach(([F,a,b])=>{ F.bx(a,b,PL,PE,-.25,-.02,m.black); C.wall(F,a,b,0,PL,'bosse',{k:.62}); C.glashaut(F,a,b,PL,PE-.35,{w:.95,floor:4,rows:3,q:G,d:.24,warm:.1}); }); X.bx(d-.95,d+.95,PL,PE,-.25,-.02,m.black); C.portefen(X,d,1.5,3.0,{y0:PL,q:G,fr:G,warm:.6});
    [[X,PZ0-.1,PZ1+.1],[Z,BX1,PX1+.1],[Q,AX1,PX1+.1]].forEach(([F,a,b],i)=>{ F.bb(L,a,b,PE-.35,PE+.12,-.3,.14,shade(S[1],.06)); if(i<2) H.trim(F,a+.1,b-.1,PE-.12,.12); C.balustrade(F,a+.05,b-.05,PE+.14,{h:.85,q:S[2],step:2.4}); }); stairs(X,d-1.1,d+1.1,.05,3,PL/3,.42,S[2]); }
  // ---------- kitchen ----------
  { const F=flip(face('x',KX0)); block(KX0+.05,AX0,KZ0+.05,KZ1-.05,0,KE,m.slab); C.fenster(F,[[-1.6,2.7],[1.2,2.7]],1.0,1.7,{...w,style:'plain'}); brick(F,KZ0,KZ1,0,KE,C.holes([[-1.6,2.7],[1.2,2.7]],1.0,1.7)); brick(face('z',KZ1),KX0,AX0,0,KE); brick(flip(face('z',KZ0)),KX0,AX0,0,KE); C.seamroof({...r,kind:'hip',x0:KX0,x1:AX0+1.5,z0:KZ0,z1:KZ1,y:KE,h:2.1,over:.45,ax:'z',ins:2.4}); }
  C.downpipe(FZ,[AX1-.5],.1,E-.7,{r:.08,q:C.KUPFER}); { const G=[]; for(let z=AZ+.6;z<BZ1-.2;z+=.6) bush(G,BX0-.3,0,z+.3,.4,.8,.2,2); [[2.6,BZ1+1.6],[-5.0,BZ1+1.7]].forEach(([x,z])=>bush(G,x,0,z,.8,1.2,.6,9)); mesh(G,m.leaf); }
  mesh(L);
} });
}
