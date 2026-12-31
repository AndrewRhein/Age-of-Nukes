// Hanse row (de-home-townhouses), 2 × 2 tiles: the same plan as `home-townhouses`. Kept: a closed row of narrow three- and four-storey houses with their fronts to the
// sun, a bay window, steps up to every door, chimneys, lower backs.
// German: four gabled merchants' houses side by side, each other: dark clinker with a stepped gable, ochre render with a curved gable, white render with a stepped gable
// and a sandstone bay, dark timber framing with a straight gable, all under steep red tiled roofs.
{
// ---------- every number (metres) ----------
const XF=6.4, XB=-7.4, BASE=1.6, Z0=-9.9, WD=4.95;                 // front and rear wall, ground floor, first party wall, width of a house
const HS=[{k:'klinker',E:12.4,T:20.2,g:'treppe'},{k:'ocker',E:13.6,T:21.0,g:'schweif'},{k:'kalk',E:11.6,T:19.2,g:'treppe'},{k:'fachwerk',E:12.5,h:5.4}];
const FL=3.3, WW=1.05, WH=1.75;                                     // storey height, windows

registerBuilding({ id:'de-home-townhouses', name:'Hanse Row', role:'Four gabled town houses in a row · 2 × 2 tiles', dist:56, ty:8.2, seed:951,
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, KL=C.KLINKER, {m,bb,shade,pick,face,mesh,block,bush,stairs}=H, L=[], N=[], G=[], X=face('x',XF), B=flip(face('x',XB)), OCK=[[232,176,92],[222,164,82],[240,188,106]];
  HS.forEach((h,i)=>{ const a=Z0+i*WD, b=a+WD, c=(a+b)/2, E=h.E, nf=Math.floor((E-BASE)/FL), rise=(E-BASE)/nf, wy=f=>BASE+f*rise+1.55, S2=[c-1.45,c,c+1.45], sty=[{rahmen:C.ZIEGEL[2],style:'seg',k:.75,warm:.25},{rahmen:'weiss',style:'stone',k:.75,warm:.2,shut:0},{rahmen:'sand',style:'plain',k:.75,warm:.22},{rahmen:'holz',k:.7,warm:.28}][i];
    const d=i%2?c+1.2:c-1.2, bay=i===2; block(XB+.05,XF-.02,a+.02,b-.02,0,E,m.slab);
    // windows: door on the ground floor, two windows beside it, three (two in the timbered house) above
    const P=[]; for(let f=0;f<nf;f++) (f?S2:(i%2?[c-1.45,c-.05]:[c+.05,c+1.45])).forEach(s=>{ if(!(bay&&f>0&&f<3&&s!==S2[0])) P.push([s,wy(f)]); }); const ho=[...C.holes(P,WW,WH),[d-.75,d+.75,0,BASE+3.0]]; C.fenster(X,P,WW,WH,{...sty,...(i===1||i===3?{blumen:.45}:{})});
    C.wall(X,a,b,0,BASE,i===0?'tuff':'bosse',{k:.62,holes:ho}); const R=[]; for(let f=0;f<nf;f++) [c-1.2,c+1.2].forEach(s=>R.push([s,wy(f)])); C.fenster(B,R,WW,WH,{rahmen:'weiss',k:.7}); C.wall(B,a,b,0,BASE,'tuff',{k:.7});
    if(i===3){ C.wall(X,a,b,BASE,BASE+rise-.1,'putz',{k:.8,holes:ho}); for(let f=1;f<nf;f++){ C.fachwerk(X,a,b,BASE+f*rise+.18,BASE+(f+1)*rise-.04,{step:1.5,w:.2,holes:C.holes(P,WW,WH)}); C.vorkragung(X,a,b,BASE+f*rise,.12,{step:.62,h:.22}); C.fachwerk(B,a,b,BASE+f*rise+.18,BASE+(f+1)*rise-.04,{step:1.5,w:.2,holes:C.holes(R,WW,WH)}); } C.wall(B,a,b,BASE,BASE+rise,'putz',{holes:C.holes(R,WW,WH)}); }
    else { [[X,ho],[B,C.holes(R,WW,WH)]].forEach(([F,q])=>C.wall(F,a,b,BASE,E,i===1?OCK:h.k,{k:.75,holes:q,...(i===0?{bands:[BASE+rise,BASE+2*rise]}:{})})); if(i) for(let f=1;f<nf;f++) C.stringcourse(X,a,b,BASE+f*rise+.18,{h:.2,d:.2,q:i===1?C.ELFEN:S[1]}); }
    // roofs and gables
    const rf={kind:'gable',mat:'biber',x0:XB,x1:XF-(i<3?.7:0),z0:a+.05,z1:b-.05,y:E,h:h.h||(h.T-E-2.3),over:.12,overl:i<3?0:.35,verge:i<3?0:1,ax:'x',fine:.78,s:.6,band:i===3?1:0}, g=[[c,E+1.7]];
    if(i<3){ C.seamroof({...rf,gable:i===0?'klinker':'putz',ends:[-1]}); C.giebel(X,a+.04,b-.04,E,h.T,h.g==='treppe'?{n:3,win:1.15,t:.62,cols:i===0?KL:C.KALK,ncols:i===0?C.CREMEF:S,cap:i===0?C.QUADER[2]:S[2],ring:i===0?undefined:C.QUADER,bands:[]}:{kind:'schweif',cols:OCK,cap:C.ELFEN,t:.62,len:.9}); H.trim(X,a+.1,b-.1,E+.02,.26); if(i===1) C.fenster(X,[[c-.7,E+1.75],[c+.7,E+1.75],[c,E+4.1]],.85,1.3,sty); }
    else { C.seamroof({...rf,gable:'fachwerk',gstep:1.3,gst:2.7,gholes:C.holes(g,1,1.35)}); C.fenster(X,g,1,1.35,sty); C.vorkragung(X,a,b,E-.02,.12,{step:.62,h:.22}); }
    C.schornstein([-3,-.6,-3.4,-.8][i],c+(i%2?1.0:-1.0),E+2.5,E+rf.h+1.5,{w:1.0,d:.8,cols:i===2?C.KALK:KL});
    // door in cut stone, steps with side walls, lamp
    C.portefen(X,d,1.15,2.5,{y0:BASE,q:[C.TANNE,[122,42,32],[44,72,96],C.HOLZ[2]][i],fr:[C.QUADER[2],C.ELFEN,S[1],C.HOLZ[0]][i],warm:.7}); X.bb(L,d-.95,d+.95,0,BASE-.02,0,1.1,shade(C.QUADER[1],.1)); stairs(X,d-.9,d+.9,1.1,6,BASE/6-.02,.42,C.QUADER[2]); [d-1.02,d+.9].forEach(s=>{ for(let k=0;k<3;k++) X.bb(L,s,s+.14,0,BASE+.55-k*.5,.05+k*1.15,1.2+k*1.15,shade([C.TUFF[0],C.QUADER[0],S[0],C.BOSSE[0]][i],.12)); }); const l=d+(i%2?-1.0:1.0); X.bb(L,l-.09,l+.09,BASE+2.55,BASE+2.65,0,.4,C.STAHL); X.bb(N,l-.12,l+.12,BASE+2.1,BASE+2.52,.2,.44,[255,222,150]);
    // bay window over two floors in the white house
    if(bay){ const x1=XF+1.0, y0=BASE+rise+.1, y1=BASE+3*rise-.1, F=face('x',x1), a1=c-.62, b1=c+2.1, q=[0,1].flatMap(f=>[c+.1,c+1.4].map(s=>[s,wy(f+1)])); block(XF,x1-.02,a1,b1,y0,y1,m.slab); C.fenster(F,q,.9,WH,{rahmen:'sand',style:'stone',k:.7,warm:.35}); C.wall(F,a1,b1,y0,y1,'quader',{k:.55,cols:S,holes:C.holes(q,.9,WH)}); [face('z',b1),flip(face('z',a1))].forEach(f=>C.wall(f,XF,x1,y0,y1,'quader',{k:.55,cols:S})); for(let k=0;k<3;k++) bb(L,XF,x1-.25*(k+1),y0-.25*(k+1),y0-.25*k,a1+.2*(k+1),b1-.2*(k+1),shade(S[k],.1)); C.seamroof({kind:'hip',mat:'kupfer',x0:XF-1,x1,z0:a1,z1:b1,y:y1,h:.95,over:.18,ax:'z',ins:1.0,s:.5,band:0}); } });
  // ---------- side walls of the end houses ----------
  { const h=HS[3], z=Z0+4*WD, F=face('z',z), rise=(h.E-BASE)/3, xs=[-5.2,-2.0,1.2,4.4]; C.wall(F,XB,XF,0,BASE,'bosse',{k:.62}); const P=xs.flatMap(x=>[0,1,2].map(f=>[x,BASE+f*rise+1.75])); C.fenster(F,P,WW,WH,{rahmen:'holz',shut:C.TANNE,k:.7,warm:.2}); C.wall(F,XB,XF,BASE,BASE+rise-.1,'putz',{k:.85,holes:C.holes(P,WW,WH)}); [1,2].forEach(f=>{ C.fachwerk(F,XB,XF,BASE+f*rise+.18,BASE+(f+1)*rise-.04,{step:1.7,w:.2,holes:C.holes(P,WW,WH)}); C.vorkragung(F,XB,XF,BASE+f*rise,.12,{step:.7,h:.22}); }); C.gauben({kind:'gable',mat:'biber',x0:XB,x1:XF,z0:z-WD+.05,z1:z-.05,y:h.E,h:h.h,over:.12,ax:'x',fine:.78,s:.6},'z+',[-4.4,-.8,2.8],{t:.16,w:1.5,h:1.0});
    const K=flip(face('z',Z0)); C.wall(K,XB,XF,0,BASE,'tuff',{k:.7}); C.wall(K,XB,XF,BASE,HS[0].E,'klinker',{k:.85,bands:[5.2,8.8]}); }
  for(let x=-6.4;x<5.6;x+=.6) bush(G,x,0,Z0+4*WD+.55,.4,.7,.3,2); mesh(G,m.leaf); mesh(L); mesh(N,m.sign);
} });
}
