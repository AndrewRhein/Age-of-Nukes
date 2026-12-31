// Bungalow of 1958 (de-home-midcentury), 2 × 2 tiles: the same plan as `home-midcentury`. Kept: long low house with a glass front to the sun, lower bedroom wing and open
// carport on thin posts at the +Z end, a screen beside the coloured front door, one tall chimney slab that cuts through the roof.
// German: low copper roof gone green with standing seams and a glazed gable, pale grey render, floor-high sliding windows with a yellow-and-cream striped awning, the
// chimney wall in dark clinker, a perforated screen, a crazy-paved terrace, larch under the eaves.
{
// ---------- every number (metres): the same as `home-midcentury` ----------
const X0=-6, X1=4, Z0=-8, Z1=4, FL=.45, ZC=-2, E=4.5, RI=2.5;       // main house, ridge along x over ZC
const WX1=-1.2, WZ1=11.05, WE=3.9;                                  // bedroom wing
const CX1=4.6, CY=3.5, CP=[5.0,7.8,10.5];                          // carport
const SX=[-2.2,6.9], SZ=[-6.8,-5.7], ST=9.6;                       // chimney slab
const DOOR=2.6, GL=[-5.2,.9], GR=[[178,182,180],[168,172,171],[188,192,189]], DK=[44,48,52];

registerBuilding({ id:'de-home-midcentury', name:'Bungalow 1958', role:'Low house with a copper roof and carport · 2 × 2 tiles', dist:52, ty:3.8, seed:987,
build(H){
  const C=DE(H), {flip}=C, KL=C.KLINKER, LA=C.LAERCHE, {m,at,GEO,bb,bg,shade,pick,face,mesh,block,bush,glaze,R}=H, L=[], N=[], hw=(Z1-Z0)/2, top=z=>E+RI*(1-Math.abs(z-ZC)/hw);
  // ---------- slab with irregular stone paving on the terrace ----------
  block(X0-.3,CX1+.3,Z0-.3,WZ1+.3,0,FL-.03,m.slab); { const S=[]; let z=Z0-.3; while(z<WZ1+.25){ const d=.8+R()*.5,z1=Math.min(WZ1+.3,z+d); let x=X0-.3; while(x<CX1+.28){ const x1=Math.min(CX1+.3,x+.8+R()*.9); bb(S,x+.03,x1-.03,FL-.03,FL+.03,z+.03,z1-.03,shade(pick([[196,186,166],[182,172,154],[204,196,178],[176,150,128]]),.18)); x=x1; } z=z1; } mesh(S); [[face('x',CX1+.3),Z0-.3,WZ1+.3],[face('z',WZ1+.3),X0-.3,CX1+.3]].forEach(([F,a,b])=>C.wall(F,a,b,0,FL,'tuff',{k:.62})); }
  // ---------- main house ----------
  const F=face('x',X1), B=flip(face('x',X0)), G=face('z',Z1), K=flip(face('z',Z0)); block(X0+.05,X1-.02,Z0+.05,Z1-.02,FL,E,m.slab); const pane=(f,a,b,y0,y1,n,ny=1)=>{ glaze(f,a,b,y0,y1,n,ny,{warm:.18,fr:0}); for(let i=0;i<=n;i++) f.bb(L,a+(b-a)*i/n-.07,a+(b-a)*i/n+.07,y0,y1,0,.2,[236,234,226]); [[y0-.06,y0+.1],[y1-.1,y1+.06]].forEach(([p,q])=>f.bb(L,a-.07,b+.07,p,q,0,.22,[236,234,226])); return [a-.08,b+.08,y0-.08,y1+.08]; };
  { const h=pane(F,GL[0],GL[1],FL+.05,3.55,4,2), hb=pane(B,-5.4,1,FL+.05,3.3,4,2), hk=pane(K,2.2,3.6,1.8,3.3,1); C.wall(F,Z0,Z1,FL,E,GR,{k:.85,holes:[h,[DOOR-.75,DOOR+.95,FL,3.35],[SZ[0],SZ[1],0,9]]}); C.wall(B,Z0,Z1,FL,E,GR,{k:.85,holes:[hb]}); C.wall(G,X0,X1,FL,E,GR,{k:.85}); C.wall(K,X0,X1,FL,E,GR,{k:.85,holes:[hk]});
    F.bb(L,DOOR-.6,DOOR+.6,FL,3.2,.02,.16,[222,154,36]); for(let k=0;k<4;k++) F.bb(L,DOOR-.42,DOOR+.1,1.0+k*.52,1.32+k*.52,.16,.22,shade([240,190,80],.1)); glaze(F,DOOR+.64,DOOR+.94,FL+.05,3.2,1,3,{fr:0,warm:.5}); F.bb(N,DOOR-1.2,DOOR-.9,2.4,2.8,.05,.25,[255,222,150]);
    // striped awning over the glass front
    const n=16,w=(GL[1]-GL[0]+.4)/n; for(let i=0;i<n;i++){ const g=GEO(1.45,.07,w-.01); L.push([at(g,X1+.78,3.62,GL[0]-.2+(i+.5)*w,0,0,-.42),shade(i%2?[232,226,210]:[222,158,48],.08)]); L.push([at(GEO(.05,.28,w-.01),X1+1.44,3.2,GL[0]-.2+(i+.5)*w),shade(i%2?[232,226,210]:[222,158,48],.08)]); } }
  // ---------- low copper roof, glazed gable over larch ----------
  { const rf={kind:'gable',mat:'kupfer',x0:X0,x1:X1,z0:Z0,z1:Z1,y:E,h:RI,th:1.5,over:1.0,overl:1.05,ax:'x',s:.75,gable:'bretter',gcols:LA,ends:[1,-1]}; C.seamroof(rf); for(let i=0;i<8;i++){ const a=-4.9+i*.72,b=a+.66,t=Math.min(top(a),top(b))-.55; if(t-E-.25>.25) { glaze(F,a,b,E+.25,t,1,1,{warm:.3,fr:0,d:.16}); [a,b].forEach(s=>F.bb(L,s-.05,s+.05,E+.2,top(s)-.4,0,.3,[236,234,226])); } } F.bb(L,-5.0,1.0,E+.1,E+.26,0,.32,[236,234,226]); for(const z of [-7.6,-2,3.6]) bb(L,X1-.1,X1+.95,top(z)-.55,top(z)-.28,z-.11,z+.11,shade(LA[1],.1)); [[-3.2,-.6]].forEach(([x,s])=>L.push([bg([x,E+1.9,s],[x,E+3.2,s],.12,.12,8),C.KUPFER])); }
  // ---------- chimney slab in dark clinker ----------
  { const [a,b]=SX,[c,d]=SZ, sd=[[face('x',b),c,d],[face('z',d),a,b],[flip(face('x',a)),c,d],[flip(face('z',c)),a,b]], x1=4.7; block(x1-.05,b-.03,c+.03,d-.03,0,3.4,m.slab); block(a+.03,x1-.03,c+.03,d-.03,FL,ST,m.slab);
    C.wall(face('x',b),c,d,0,3.4,'klinker',{k:.7}); C.wall(face('x',x1),c,d,3.4,ST,'klinker',{k:.7}); [face('z',d),flip(face('z',c))].forEach(f=>{ C.wall(f,X1,b,0,3.4,'klinker',{k:.7}); C.wall(f,a,x1,E-.5,ST,'klinker',{k:.7}); C.wall(f,X1,x1,3.4,E,'klinker',{k:.7}); H.trim(f,a+.2,x1-.1,ST-.8,.14); }); C.wall(flip(face('x',a)),c,d,E,ST,'klinker',{k:.7}); for(let i=0;i<6;i++) bb(L,a-.12+i*(x1-a+.24)/6+.01,a-.12+(i+1)*(x1-a+.24)/6-.01,ST,ST+.2,c-.14,d+.14,shade([206,204,196],.08)); for(let i=0;i<2;i++) bb(L,x1+i*1.1+.01,x1+(i+1)*1.1+(i?.12:0),3.4,3.58,c-.12,d+.12,shade([206,204,196],.08)); [-.4,1.6].forEach(x=>bb(L,x,x+.9,ST+.2,ST+.75,c+.25,d-.25,shade(KL[3],.1))); }
  // ---------- bedroom wing and carport under flat copper-edged roofs ----------
  { const W=face('x',WX1), Z=face('z',WZ1), V=flip(face('x',X0)); block(X0+.05,WX1-.02,Z1,WZ1-.02,FL,WE,m.slab); const h=pane(Z,-5.2,-2,1.6,3.2,3), hv=pane(V,5.2,9.8,1.7,3.2,4), hw2=[[5.1,6.3,FL,3.0]]; C.doors(W,5.7,1.0,2.4,{y0:FL,n:1,q:LA[0],fr:[236,234,226]}); C.wall(Z,X0,WX1,FL,WE,GR,{k:.85,holes:[h]}); C.wall(V,Z1,WZ1,FL,WE,GR,{k:.85,holes:[hv]}); H.skin(W,Z1,WZ1,FL,WE,{tw:.42,th:1.4,cols:LA,mt:m.any,holes:hw2});
    const flach=(x0,x1,z0,z1,y)=>{ block(x0,x1,z0,z1,y-.02,y+.24,m.deck); const n=Math.round((x1-x0)/.8); for(let i=0;i<n;i++) for(let j=0;j<3;j++) bb(L,x0+(x1-x0)*i/n+.02,x0+(x1-x0)*(i+1)/n-.02,y+.24,y+.31,z0+(z1-z0)*j/3+.01,z0+(z1-z0)*(j+1)/3-.01,shade(pick(C.PATINA),.22)); for(let i=0;i<=n;i++) bb(L,x0+(x1-x0)*i/n-.03,x0+(x1-x0)*i/n+.03,y+.3,y+.4,z0,z1,shade(C.PATINA[2],.1)); [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1]].forEach(([f,a,b],i)=>{ f.bb(L,a-.05,b+.05,y-.08,y+.42,-.05,.12,shade(C.PATINA[1],.06)); if(i<2) { const T=[],k=Math.round(b-a); for(let q=0;q<k;q++) f.bb(T,a+(b-a)*q/k+.05,a+(b-a)*(q+1)/k-.05,y+.04,y+.26,.12,.18,[1,1,1]); mesh(T.map(e=>e[0]),m.team); } }); };
    flach(X0-.45,WX1+.35,Z1+.1,WZ1+.35,WE); flach(WX1+.1,CX1+.35,Z1+.3,WZ1+.35,CY); CP.forEach(z=>{ [CX1-.15,CX1-.55].forEach((x,i)=>L.push([bg([x,FL,z],[CX1-.35+(i?-.0:.0),CY,z],.06,.06,8),DK])); }); bb(L,WX1,CX1+.1,CY-.28,CY-.08,WZ1-.3,WZ1-.1,LA[1]); bb(L,WX1,CX1+.1,CY-.28,CY-.08,Z1+1,Z1+1.2,LA[1]); }
  // ---------- perforated screen, planting ----------
  { const x=X1+1.0; for(let i=0;i<7;i++) for(let j=0;j<6;j++){ const z=1.0+i*.42-.0,y=FL+j*.42; if(z+.42>4.1) continue; [[0,.42,0,.08],[0,.42,.34,.42],[0,.08,.08,.34],[.34,.42,.08,.34]].forEach(([a,b,c,d])=>bb(L,x,x+.2,y+c,y+d,z+a+.005,z+b-.005,shade([222,218,208],.08))); } bb(L,x-.05,x+.25,FL+2.52,FL+2.62,.95,4.0,DK);
    const G=[]; for(let z=-4.6;z<.6;z+=.6) bush(G,X1+.5,FL,z,.3,.45,.25,2); mesh(G,m.leaf); }
  mesh(L); mesh(N,m.sign);
} });
}
