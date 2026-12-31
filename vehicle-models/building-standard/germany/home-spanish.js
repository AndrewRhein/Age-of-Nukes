// Bavarian country house (de-home-spanish), 2 × 2 tiles: the same plan as `home-spanish`. Kept: two-storey main block, arcade before it, lower wing with a big front to
// the sun, square corner tower with a pyramid roof, garden wall with a gate and a fountain, chimney on the +Z gable.
// German: lime-white walls, low broad red roofs with a deep overhang, dark timber balconies full of red geraniums, painted window surrounds, green shutters, the
// arcade carries a terrace, the tower ends in an open timber lookout.
{
// ---------- every number (metres): the same as `home-spanish` ----------
const MX0=-8, MX1=-1.5, MZ0=-6, MZ1=7, ME=9.2, MR=2.3;              // main block, eave, rise (ridge along z)
const WX1=8, WZ0=-6, WZ1=-1, WE=6.2, WR=1.8, WC=-3.5;               // wing, ridge along x
const TX0=4.7, TX1=8.3, TZ0=-9.7, TZ1=-6.1, TF=12.6, TE=15.6, TR=2.9; // tower: plan, floor of the lookout, eave, roof
const LX1=1.7, LZ0=-1, LZ1=6.6, LE=4.9;                             // arcade: front, ends, terrace
const GX=8.4, GZ=7.5, GH=1.1;                                       // garden wall
const F2=5.1, FOOT=.8;

registerBuilding({ id:'de-home-spanish', name:'Bavarian Country House', role:'White country house with flowered balconies · 2 × 2 tiles', dist:54, ty:6.4, seed:93,
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, HZ=C.HOLZ, {m,cy,at,add,GEO,bb,bg,shade,pick,face,mesh,block,bush,stairs}=H, L=[], N=[], r={mat:'biber',fine:.78,s:.72}, sh={rahmen:'weiss',k:.75,shut:C.TANNE,warm:.22}, pl={rahmen:'weiss',k:.7,warm:.2};
  const kalk=(F,a,b,y0,y1,holes=[])=>{ if(y0<FOOT) C.wall(F,a,b,y0,FOOT,'tuff',{k:.62,holes}); C.wall(F,a,b,Math.max(FOOT,y0),y1,'kalk',{k:.85,holes}); };
  // ---------- main block ----------
  block(MX0+.05,MX1-.02,MZ0+.05,MZ1-.02,0,ME,m.slab); const F=face('x',MX1), G=face('z',MZ1), B=flip(face('x',MX0)), Nn=flip(face('z',MZ0));
  { const U=[[.4,7.0],[2.8,7.0],[5.2,7.0]], D=[[.4,2.5],[5.2,2.5]]; C.luftl(F,U,1.05,1.6); C.fenster(F,U,1.05,1.6,sh); C.fenster(F,D,1.05,1.6,pl); kalk(F,MZ0,MZ1,0,ME,[...C.holes(U,1.05,1.6),...C.holes(D,1.05,1.6),[2,3.6,0,3.1],[WZ0,WZ1,0,WE]]); C.portefen(F,2.8,1.4,2.5,{y0:.35,q:C.TANNE,fr:S[2],warm:.6});
    const P=[[-6.5,2.6],[-3.0,2.6],[-6.5,6.9],[-3.0,6.9]]; C.luftl(G,P.slice(0,2),1.05,1.6); C.fenster(G,P,1.05,1.6,sh); kalk(G,MX0,MX1,0,ME,C.holes(P,1.05,1.6)); C.holzbalkon(G,MX0+.1,MX1-.1,F2+.55,{d:1.0,h:.95,blumen:1,q:HZ[0]});
    const Q=[[-4,2.6],[0,2.6],[4,2.6],[-4,6.9],[0,6.9],[4,6.9]]; C.fenster(B,Q,1.05,1.6,sh); kalk(B,MZ0,MZ1,0,ME,C.holes(Q,1.05,1.6)); const q=[[-6.3,6.9],[-3.2,6.9],[-4.8,2.6]]; C.fenster(Nn,q,1.05,1.6,sh); kalk(Nn,MX0,MX1,0,ME,C.holes(q,1.05,1.6));
    const g=[[(MX0+MX1)/2,ME+.95]]; C.seamroof({...r,kind:'gable',x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:MR,over:.75,overl:1.25,ax:'z',gable:'bretter',gholes:C.holes(g,.9,.9)}); C.fenster(G,g,.9,.9,{rahmen:'holz',k:.6,warm:.6}); C.schornstein(-5.6,5.4,ME+1,ME+MR+1.5,{w:1.0,d:1.0,cols:C.KALK}); C.schornstein(-4.2,-3.6,ME+1,ME+MR+1.3,{w:1.0,d:1.0,cols:C.KALK}); }
  // ---------- wing: two low floors, balcony over the whole front ----------
  { const X=face('x',WX1), Z=face('z',WZ1), Y=flip(face('z',WZ0)); block(MX1,WX1-.02,WZ0+.05,WZ1-.02,0,WE,m.slab); const P=[[-4.9,2.2],[-2.1,2.2]], U=[[-4.95,5.2],[-2.05,5.2]]; C.luftl(X,P,1.1,1.5); C.fenster(X,P,1.1,1.5,sh); C.fenster(X,U,1.0,1.5,{...sh,warm:.5}); C.portefen(X,WC,.95,2.1,{y0:4.0,q:HZ[2],fr:HZ[1],warm:.8}); kalk(X,WZ0,WZ1,0,WE,[...C.holes(P,1.1,1.5),...C.holes(U,1.0,1.5),[WC-.6,WC+.6,3.95,6.2]]); C.holzbalkon(X,WZ0+.05,WZ1-.05,3.95,{d:.95,h:.95,blumen:1.2,q:HZ[0]});
    const V=[[.2,2.3],[2.9,2.3],[5.6,2.3],[2.9,5.2],[5.6,5.2]]; C.fenster(Z,V,1.0,1.45,sh); kalk(Z,MX1,WX1,0,WE,C.holes(V,1.0,1.45)); kalk(Y,MX1,WX1,0,WE); C.seamroof({...r,kind:'gable',x0:MX1-1,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:WR,over:.7,overl:1.15,ax:'x',ends:[1],gable:'bretter'}); }
  // ---------- tower: white shaft, painted corners, open timber lookout under a pyramid roof ----------
  { const sides=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]], cx=(TX0+TX1)/2, cz=(TZ0+TZ1)/2; block(TX0+.05,TX1-.05,TZ0+.05,TZ1-.05,0,TF,m.slab);
    sides.forEach(([f,a,b],i)=>{ const c=(a+b)/2,P=i===1?[[c,10.4]]:[[c,2.6],[c,6.4],[c,10.4]]; C.fenster(f,P,.95,1.5,sh); kalk(f,a,b,0,TF,C.holes(P,.95,1.5)); [[a,a+.5],[b-.5,b]].forEach(([p,q])=>{ for(let y=FOOT;y<TF-.6;y+=.8) f.bb(L,p,q,y+.02,y+.4,.1,.17,shade([214,150,72],.1)); }); C.vorkragung(f,a-.3,b+.3,TF,.35,{step:.6,h:.26}); const e=C.off(f,.35); H.trim(f,a,b,TF-.95,.14);
      e.bb(L,a-.35,b+.35,TF+.15,TF+.3,-.2,.1,HZ[1]); const n=16; for(let k=0;k<n;k++) e.bb(L,a-.35+(b-a+.7)*k/n+.02,a-.35+(b-a+.7)*(k+1)/n-.02,TF+.25,TF+1.15,-.02,.06,shade(HZ[k%2],.12)); e.bb(L,a-.4,b+.4,TF+1.12,TF+1.26,-.08,.14,HZ[2]); if(i<2) C.geranien(C.off(f,.2),[[a+.75,TF+1.3],[b-.75,TF+1.3]],1.5,.9); e.bb(L,a-.35,b+.35,TE-.25,TE,-.12,.1,HZ[0]); });
    block(TX0-.3,TX1+.3,TZ0-.3,TZ1+.3,TF-.05,TF+.15,m.deck); C.staender([[TX0-.2,TZ1+.2],[cx,TZ1+.2],[TX1+.2,TZ1+.2]],TF+.1,TE-.1,{ax:'x',r:.12,brace:.7}); C.staender([[TX1+.2,TZ0-.2],[TX1+.2,cz],[TX1+.2,TZ1+.2]],TF+.1,TE-.1,{r:.12,brace:.7}); C.staender([[TX0-.2,TZ0-.2],[TX0-.2,TZ1+.2]],TF+.1,TE-.1,{r:.12}); C.staender([[TX0-.2,TZ0-.2],[TX1+.2,TZ0-.2]],TF+.1,TE-.1,{ax:'x',r:.12}); block(cx-.6,cx+.6,cz-.6,cz+.6,TF,TE,m.black); bb(L,cx-.7,cx+.7,TF,TE,cz-.7,cz+.7,shade(HZ[1],.1));
    C.seamroof({...r,kind:'hip',x0:TX0-.3,x1:TX1+.3,z0:TZ0-.3,z1:TZ1+.3,y:TE,h:TR,over:.35,ax:'x',ins:2.05}); C.wetterhahn(cx,TE+TR-.1,cz,.85); }
  // ---------- arcade with a terrace on it ----------
  { const X=face('x',LX1), Z=face('z',LZ1), P=[.55,2.8,5.05].map(z=>[z,.35]); block(MX1,LX1,LZ0,LZ1,0,.32,m.slab); block(LX1-.6,LX1-.02,LZ0,LZ1,3.9,LE-.2,m.slab); block(MX1,LX1,LZ0,LZ1,LE-.3,LE,m.deck); block(LX1-.62,LX1-.55,LZ0,LZ1,.3,LE-.2,m.black); C.archwins(X,P,1.75,3.3,{cols:C.KALK,ring:[S[2],S[1]],rw:.24,nx:4,glass:0,sill:0}); C.wall(X,LZ0,LZ1,.32,LE,'kalk',{k:.8,holes:C.archholes(P,1.75,3.3)}); C.archwins(Z,[[.2,.35]],1.7,3.3,{cols:C.KALK,ring:[S[2],S[1]],rw:.24,glass:0,sill:0}); C.wall(Z,MX1,LX1,.32,LE,'kalk',{k:.8,holes:C.archholes([[.2,.35]],1.7,3.3)}); H.trim(X,LZ0,LZ1,LE-.35,.14); C.holzbalkon(X,LZ0,LZ1,LE+.1,{d:.35,h:.95,blumen:1.1,q:HZ[0]}); C.holzbalkon(Z,MX1,LX1,LE+.1,{d:.3,h:.95,blumen:1,q:HZ[0]}); stairs(X,1.9,3.7,.05,2,.16,.4,C.QUADER[2]); }
  // ---------- garden: low wall with a timber rail, roofed gate, stone fountain ----------
  { const X=face('x',GX), Z=face('z',GZ), g=[2.9,4.9]; [[GX-.35,GX,WZ1+.4,g[0]],[GX-.35,GX,g[1],GZ],[MX1+.2,GX,GZ-.35,GZ]].forEach(q=>block(...q,0,GH,m.slab)); [[WZ1+.4,g[0]],[g[1],GZ]].forEach(([a,b])=>{ C.wall(X,a,b,0,GH,'tuff',{k:.62}); C.wall(flip(face('x',GX-.35)),a,b,0,GH,'tuff',{k:.62}); }); C.wall(Z,MX1+.2,GX,0,GH,'tuff',{k:.62}); [[WZ1+.4,g[0]],[g[1],GZ]].forEach(([a,b])=>bb(L,GX-.45,GX+.1,GH,GH+.14,a,b,shade(C.QUADER[2],.1))); bb(L,MX1+.2,GX+.1,GH,GH+.14,GZ-.45,GZ+.1,shade(C.QUADER[2],.1));
    C.staender([[GX-.18,g[0]],[GX-.18,g[1]]],0,2.7,{r:.14,brace:.6}); C.seamroof({...r,kind:'gable',x0:GX-.55,x1:GX+.2,z0:g[0]-.1,z1:g[1]+.1,y:2.7,h:.75,over:.2,overl:.25,ax:'z',gable:'bretter',band:0,fine:.6,s:.45}); for(let k=0;k<7;k++) X.bb(L,g[0]+.18+k*.24,g[0]+.36+k*.24,.1,1.25+Math.sin(k/6*Math.PI)*.25,-.25,-.15,shade(C.TANNE,.12));
    const x=4.9,z=2.2; C.rundturm(x,z,1.25,0,.75,{cols:C.QUADER,h:.37,len:.7}); add(cy(1.05,1.05,.06,18),m.pane,x,.74,z); add(cy(.2,.26,1.7,8),m.slab,x,.85,z); add(cy(.55,.2,.3,10),m.slab,x,1.7,z);
    const G=[]; [[2.7,6.4],[7.3,6.4],[7.3,.2]].forEach(([a,b])=>bush(G,a,0,b,.6,1.1,.6,9)); for(let z=-.6;z<1.6;z+=.6) bush(G,GX+.5,0,z,.3,.8,.25,2); mesh(G,m.leaf); }
  mesh(L);
} });
}
