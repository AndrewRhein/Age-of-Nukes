// Garden-suburb house of 1910 (de-home-craftsman), 2 × 2 tiles: the same plan as `home-craftsman`. Kept: broad low house under one wide gable to the sun, the offset
// porch under its own lower gable with stout corner piers, a dormer in the +Z slope, a tall chimney on the +Z wall, the kitchen behind.
// German: gable and upper parts hung with violet-grey slate, cream render below on a stone foot, fir green shutters and door, half-hipped slate roof with a swept
// eyebrow dormer, the porch as a white arcade with round arches.
{
// ---------- every number (metres): the same as `home-craftsman` ----------
const X0=-7, X1=6, ZW=8.5, FL=.9, E=5.2, RI=6.3;                    // main house, floor, eave, rise (ridge along x)
const PX=9.5, PZ0=-8.2, PZ1=.7, PE=4.3, PR=3.6, PC=(PZ0+PZ1)/2;     // porch: front, ends, eave, rise, middle
const CHX=-3.4, CHT=12.2, RX0=-9.5, RZ=[-6.2,1.8], RE=3.8;          // chimney; kitchen
const SL=[[104,92,104],[92,81,93],[117,104,116],[84,73,86],[110,96,106]], SW=[[128,116,128],[114,102,116],[142,130,140],[104,92,106]];

registerBuilding({ id:'de-home-craftsman', name:'Garden Suburb House', role:'Slate-hung house of 1910 with an arcaded porch · 2 × 2 tiles', dist:52, ty:4.4, seed:977,
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, Q=C.QUADER, {m,bb,shade,pick,face,mesh,block,bush,stairs}=H, L=[], N=[], r={mat:'schiefer',cols:SL,cap:[118,106,116],fine:.8,s:.8}, w={rahmen:'weiss',k:.8,shut:C.TANNE,warm:.22}, p={rahmen:'weiss',k:.75,warm:.25}, YW=2.85, WW=1.15, WH=1.75;
  const put=(F,a,b,y1,P,ho=[],o=w)=>{ const hs=[...C.holes(P,WW,WH),...ho]; C.fenster(F,P,WW,WH,o); C.wall(F,a,b,0,FL,'bosse',{k:.62,holes:ho}); C.wall(F,a,b,FL,y1,'putz',{k:.8,holes:hs}); };
  // ---------- main house ----------
  block(X0+.05,X1-.02,-ZW+.05,ZW-.02,0,E,m.slab); const FX=face('x',X1), BX=flip(face('x',X0)), FZ=face('z',ZW), BZ=flip(face('z',-ZW));
  { const D=[[PC-.8,PC+.8,0,3.5]]; put(FX,-ZW,ZW,E,[[-6.3,YW],[-1.2,YW]],D,p); { const P=[[2.4,YW],[4.55,YW],[6.7,YW]]; C.fenster(FX,P,WW,WH,{...w,blumen:1}); C.wall(FX,PZ1,ZW,FL,E,'putz',{k:.8,holes:C.holes(P,WW,WH)}); } }
  put(FZ,X0,X1,E,[[-5.6,YW],[-1.0,YW],[1.6,YW],[4.2,YW]]); put(BZ,X0,X1,E,[[-4,YW],[0,YW],[3.6,YW]]); put(BX,-ZW,ZW,E,[[-7.4,YW],[4,YW],[6.6,YW]]);
  { const g=[[-2.2,E+1.75],[0,E+1.75],[2.2,E+1.75]], rf={...r,kind:'walm',x0:X0,x1:X1,z0:-ZW,z1:ZW,y:E,h:RI,over:.75,overl:.85,ax:'x',hip:.3,slant:.8,gable:'schiefer',gcols:SW,gholes:C.holes(g,1.15,1.6)}; C.seamroof(rf); C.fenster(FX,g,1.15,1.6,{...w,warm:.35,blumen:.9}); C.fenster(BX,g,1.15,1.6,p); C.vorkragung(FX,-ZW,ZW,E,.18,{step:.8,h:.28}); C.vorkragung(BX,-ZW,ZW,E,.18,{step:.8,h:.28});
    C.gauben(rf,'z+',[1.8],{t:.26,w:3.4,h:1.35,kind:'fleder',warm:.35}); C.gauben(rf,'z+',[-1.2,3.6],{t:.64,w:1.2,h:.7,kind:'fleder'}); C.gauben(rf,'z-',[-3,2.4],{t:.26,w:2.6,h:1.2,kind:'fleder'}); }
  // ---------- chimney of dark brick on the +Z wall ----------
  { const a=CHX-.85,b=CHX+.85,z=ZW+.75; block(a+.05,b-.05,ZW-.1,z-.02,0,E+.6,m.slab); [[face('z',z),a,b],[face('x',b),ZW,z],[flip(face('x',a)),ZW,z]].forEach(([F,s,e])=>{ C.wall(F,s,e,0,FL,'bosse',{k:.62}); C.wall(F,s,e,FL,E-.7,'klinker',{k:.7}); }); C.schornstein(CHX,ZW-.1,E-.75,CHT,{w:1.3,d:1.3,mat:'schiefer'}); for(let k=0;k<3;k++) bb(L,a+k*.09,b-k*.09,E-.7+k*.14,E-.56+k*.14,ZW-.3,z-k*.05,shade(Q[k],.1)); }
  // ---------- porch: white arcade under a slate-hung gable ----------
  { const F=face('x',PX), G=face('z',PZ1), K=flip(face('z',PZ0)), A=[PC-2.85,PC,PC+2.85].map(s=>[s,FL]), B=[[(X1+PX)/2+.1,FL]]; block(X1,PX-.03,PZ0+.03,PZ1-.03,0,FL-.03,m.slab); for(let i=0;i<3;i++) for(let j=0;j<8;j++) bb(L,X1+i*1.16+.02,X1+(i+1)*1.16-.02,FL-.03,FL+.04,PZ0+j*1.11+.02,PZ0+(j+1)*1.11-.02,shade(pick(Q),.2));
    block(X1,PX-.05,PZ0+.05,PZ1-.05,PE-.45,PE,m.slab); C.archwins(F,A,2.0,2.75,{cols:C.KALK,ring:[S[2],S[1]],rw:.2,glass:0,sill:0,nx:4,fill:.12}); C.wall(F,PZ0,PZ1,0,FL,'bosse',{k:.62}); C.wall(F,PZ0,PZ1,FL,PE,'kalk',{k:.7,holes:C.archholes(A,2.0,2.75)}); [G,K].forEach(f=>{ C.archwins(f,B,2.0,2.75,{cols:C.KALK,ring:[S[2],S[1]],rw:.2,glass:0,sill:0,nx:4,fill:.12}); C.wall(f,X1,PX,0,FL,'bosse',{k:.62}); C.wall(f,X1,PX,FL,PE,'kalk',{k:.7,holes:C.archholes(B,2.0,2.75)}); });
    [A[0],A[2]].forEach(([s])=>{ F.bb(L,s-1,s+1,FL+.72,FL+.84,-.3,-.05,C.TANNE); for(let k=0;k<8;k++) F.bb(L,s-.95+k*.25,s-.83+k*.25,FL,FL+.72,-.22,-.12,shade(C.TANNE,.1)); }); C.geranien(C.off(F,-.25),[[A[0][0],FL+.98],[A[2][0],FL+.98]],1.8,1); stairs(F,PC-1.1,PC+1.1,.05,3,FL/3,.42,Q[2]); C.portefen(FX,PC,1.4,2.5,{y0:FL,q:C.TANNE,fr:S[1],warm:.6});
    const g=[[PC,PE+1.35]]; C.seamroof({...r,kind:'walm',x0:X1-2.5,x1:PX,z0:PZ0,z1:PZ1,y:PE,h:PR,over:.55,overl:.5,ax:'x',hip:.32,ends:[1],gable:'schiefer',gcols:SW,gholes:C.holes(g,1.3,1.2)}); C.fenster(F,g,1.3,1.2,{...w,warm:.5}); C.vorkragung(F,PZ0,PZ1,PE,.14,{step:.75,h:.24}); F.bb(L,PC-.05,PC+.05,PE-.75,PE-.4,-.2,-.1,C.STAHL); }
  // ---------- kitchen behind ----------
  { const F=flip(face('x',RX0)); block(RX0+.05,X0,RZ[0]+.05,RZ[1]-.05,0,RE,m.slab); C.fenster(F,[[-4.2,2.5],[-.4,2.5]],1.1,1.5,p); C.wall(F,RZ[0],RZ[1],0,RE,'putz',{k:.8,holes:C.holes([[-4.2,2.5],[-.4,2.5]],1.1,1.5)}); [face('z',RZ[1]),flip(face('z',RZ[0]))].forEach(f=>C.wall(f,RX0,X0,0,RE,'putz',{k:.8})); C.seamroof({...r,kind:'hip',x0:RX0,x1:X0+2,z0:RZ[0],z1:RZ[1],y:RE,h:1.9,over:.4,ax:'z',ins:3}); }
  C.downpipe(FZ,[X0+.3,X1-.3],.1,E-.6,{r:.08,q:C.KUPFER}); { const G=[]; for(let z=1.4;z<8;z+=.5) bush(G,X1+.55,0,z,.35,.75,.3,3); for(let x=-.2;x<5.6;x+=.6) bush(G,x,0,ZW+.5,.4,.6,.25,2); mesh(G,m.leaf); }
  mesh(L);
} });
}
