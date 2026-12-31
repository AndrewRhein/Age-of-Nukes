// Black Forest farm (de-home-farmhouse), 2 × 2 tiles: the same plan as `home-farmhouse`. Kept: long two-storey main house with its long side to the sun, a covered
// front over the whole length with steps in the middle, lower kitchen wing on +Z, chimney at the far end, wind pump with its tank on the sunny corner (group `wheel`,
// same slow turn).
// German: one enormous half-hipped roof of dark shingles hanging deep over all sides, the upper floor in dark timber boards with a gallery full of geraniums, a low
// white-washed stone foot with small windows, stacked firewood, the pump on a boarded timber tower.
{
// ---------- every number (metres) ----------
const X0=-5, X1=4, Z0=-8, Z1=5, F2=3.9, E=6.7;                      // walls, upper floor, eave
const GX=5.75;                                                     // front of the gallery, the roof reaches over it
const WX0=-4.4, WX1=1.6, WZ1=11.0, WE=3.9, WR=3.5;                 // kitchen wing
const WPX=7.7, WPZ=-6.6, WPH=16.4;                                 // wind pump: middle, top of the tower
const DOOR=-1.2, SH=[[74,66,60],[64,57,52],[86,77,69],[57,51,47],[80,70,62]], BR=[[112,70,42],[98,60,36],[126,80,50],[106,66,40]], GALV=[[176,182,184],[164,170,172],[188,192,194]];

registerBuilding({ id:'de-home-farmhouse', name:'Black Forest Farm', role:'Farmhouse under a huge shingled roof · 2 × 2 tiles', dist:54, ty:6.8, seed:963,
// the pump wheel turns slowly in the breeze; 18 blades, so two blade pitches loop seamlessly
anim:{ frames:8, fps:6, run(root,t){ const g=root.getObjectByName('wheel'); if(g) g.rotation.x+=2*Math.PI*(2/18)*t; } },
build(H){
  const C=DE(H), {flip}=C, S=C.SAND, HZ=C.HOLZ, {m,PI,cy,at,add,GEO,bb,bg,shade,pick,face,mesh,block,bush,stairs}=H, L=[], N=[], r={mat:'pfanne',cols:SH,cap:SH[2],tw:.62,th:.62,s:.85}, wn={rahmen:'weiss',k:.7,warm:.35}, wh={...wn,shut:[150,46,38]};
  // upright boards in lengths, each its own shade
  const bretter=(F,a,b,y0,y1,holes=[])=>H.skin(F,a,b,y0,y1,{tw:.34,th:1.5,cols:BR,mt:m.any,holes});
  const FX=face('x',X1), BX=flip(face('x',X0)), FZ=face('z',Z1), BZ=flip(face('z',Z0));
  // ---------- white stone foot ----------
  block(X0+.05,X1-.02,Z0+.05,Z1-.02,0,E,m.slab); const lo=(F,a,b,S2,ho=[])=>{ const P=S2.map(s=>[s,2.35]); C.fenster(F,P,1.0,1.3,wn); C.wall(F,a,b,0,.8,'tuff',{k:.7,holes:ho}); C.wall(F,a,b,.8,F2-.1,'kalk',{k:.8,holes:[...C.holes(P,1.0,1.3),...ho]}); };
  const dh=C.torbogen(FX,DOOR,1.5,2.9,{y0:.35,cols:S,q:HZ[1]}); lo(FX,Z0,Z1,[-6.8,-4.6,1.3,3.5],[dh]); lo(BX,Z0,Z1,[-6,-2,2]); lo(FZ,X0,X1,[3.0]); lo(BZ,X0,X1,[-3,.2,2.8]);
  // ---------- timber upper floor, gallery with geraniums along the front and round the near end ----------
  { const U=[-6.6,-4.4,-2.2,0,2.2,4.0].map(s=>[s,5.45]), V=[[-3.0,5.45],[2.6,5.45]]; C.fenster(FX,U,1.0,1.35,wh); bretter(FX,Z0,Z1,F2,E,C.holes(U,1.0,1.35)); [[BX,Z0,Z1,[[-6,5.45],[-2,5.45],[2,5.45]]],[FZ,X0,X1,V],[BZ,X0,X1,[[-2.6,5.45],[1.6,5.45]]]].forEach(([F,a,b,P])=>{ C.fenster(F,P,1.0,1.35,wh); bretter(F,a,b,F2,E,C.holes(P,1.0,1.35)); C.vorkragung(F,a,b,F2,.12,{step:.8,h:.28,q:HZ[1]}); });
    C.holzbalkon(FX,Z0,Z1,F2,{d:GX-X1,h:1.0,blumen:1.2,post:E-F2-.1,step:2.55,q:HZ[0]}); C.staender([-7.9,-5.4,-2.7,.3,2.7,4.9].map(z=>[GX-.15,z]),0,F2-.4,{r:.15,brace:.8}); block(X1,GX+.1,Z0,Z1,0,.3,m.slab); for(let k=0;k<12;k++) bb(L,X1+.05,GX+.15,.3,.36,Z0+k*1.083+.02,Z0+(k+1)*1.083-.02,shade(pick(C.QUADER),.2)); [face('x',GX+.1),face('z',Z1)].forEach((F,i)=>C.wall(F,i?X1:Z0,i?GX+.1:Z1,0,.3,'tuff',{h:.3,k:.7})); stairs(face('x',GX+.1),DOOR-1.1,DOOR+1.1,.05,1,.18,.45,C.QUADER[2]); }
  // ---------- the roof: half-hipped, over house and gallery together, small dormers ----------
  { const rf={...r,kind:'walm',x0:X0,x1:GX+.05,z0:Z0,z1:Z1,y:E,h:7.4,over:.62,overl:1.05,ax:'z',hip:.42,slant:.85,gable:'bretter',gcols:BR,gholes:C.holes([[.4,8.5]],1.5,1.3)}; C.seamroof(rf); [FZ,BZ].forEach(F=>{ C.fenster(F,[[.02,8.5],[.78,8.5]],.68,1.25,wn); }); C.gauben(rf,'x+',[-4.9,2.0],{t:.2,w:2.3,h:1.0,warm:.4,fill:BR}); C.gauben(rf,'x+',[-1.45],{t:.5,w:1.5,h:.8,kind:'fleder'}); C.gauben(rf,'x-',[-4.5,1.5],{t:.2,w:2.0,h:1.0,fill:BR}); C.schornstein(-1.2,-4.6,E+4,E+8.6,{w:1.3,d:1.3,cols:C.KALK}); }
  // ---------- kitchen wing ----------
  { const F=face('x',WX1), G=face('z',WZ1), B=flip(face('x',WX0)), c=(WX0+WX1)/2; block(WX0+.05,WX1-.02,Z1-.1,WZ1-.02,0,WE,m.slab); lo(F,Z1,WZ1,[7.2],[[8.7,9.9,0,2.9]]); lo(G,WX0,WX1,[c-1.5,c+1.5]); lo(B,Z1,WZ1,[8]); C.portefen(F,9.3,1.0,2.4,{y0:.35,q:C.TANNE,fr:S[1],warm:.4}); stairs(F,8.6,10,.05,2,.17,.4,C.QUADER[2]);
    const g=[[c,WE+1.25]]; C.seamroof({...r,kind:'walm',x0:WX0,x1:WX1,z0:Z1-.5,z1:WZ1,y:WE,h:WR,over:.6,overl:.7,ax:'z',hip:.38,ends:[1],gable:'bretter',gcols:BR,gholes:C.holes(g,1.2,1.1)}); C.fenster(G,g,1.2,1.1,wh); C.geranien(G,[[c,WE+.68]],1.6,1); C.vorkragung(G,WX0,WX1,WE,.1,{step:.7,h:.24,q:HZ[1]});
    // firewood under the eave
    for(let i=0;i<13;i++) for(let j=0;j<5;j++) L.push([at(cy(.12,.12,.55,7),-3.9+i*.24+(j%2)*.12-.0,.14+j*.22,WZ1+.32,PI/2),shade(pick([[196,150,96],[182,136,84],[208,164,110]]),.3)]); }
  // ---------- wind pump: boarded timber tower, head, wheel to +X, vane, tank ----------
  { const x=WPX,z=WPZ,G=[],hy=WPH+.75,wd=y=>1.12-.8*y/WPH,Cn=[[1,1],[1,-1],[-1,-1],[-1,1]],T=()=>shade(HZ[2],.15); Cn.forEach(([i,j])=>{ G.push([bg([x+i*1.12,0,z+j*1.12],[x+i*.32,WPH,z+j*.32],.12,.1,4),T()]); bb(G,x+i*1.0-.2,x+i*1.0+.2,0,.35,z+j*1.0-.2,z+j*1.0+.2,C.TUFF[2]); }); for(let n=1;n<=6;n++){ const y=n*WPH/6,y0=y-WPH/6,w=wd(y),w0=wd(y0); Cn.forEach(([i,j],k)=>{ const [p,q]=Cn[(k+1)%4]; G.push([bg([x+i*w,y,z+j*w],[x+p*w,y,z+q*w],.07,.07,4),T()],[bg([x+i*w0,y0,z+j*w0],[x+p*w,y,z+q*w],.06,.06,4),T()],[bg([x+p*w0,y0,z+q*w0],[x+i*w,y,z+j*w],.06,.06,4),T()]); }); }
    bb(G,x-.6,x+.6,WPH-.15,WPH+.05,z-.6,z+.6,HZ[0]); bb(G,x-.4,x+.6,WPH+.05,hy+.25,z-.28,z+.28,C.STAHL); G.push([bg([x+.6,hy,z],[x+1.05,hy,z],.14,.14,8),[70,74,78]]);
    const W=[]; for(let k=0;k<18;k++){ const a=k/18*PI*2; W.push([at(GEO(.06,1.5,.34),0,Math.cos(a)*1.25,Math.sin(a)*1.25,a,0,0),shade(GALV[2],.1)]); } for(const q of [.55,1.95]) for(let k=0;k<18;k++){ const a=k/18*PI*2,b=(k+1)/18*PI*2; W.push([bg([0,Math.cos(a)*q,Math.sin(a)*q],[0,Math.cos(b)*q,Math.sin(b)*q],.05,.05,4),GALV[0]]); } { const g=H.group(x+1.1,hy,z); g.name='wheel'; add(H.merge(W),m.any,0,0,0,g); } G.push([at(cy(.22,.22,.3,10),x+1.12,hy,z,0,0,PI/2),[60,62,64]]);
    G.push([bg([x-.4,hy,z],[x-3.0,hy+.2,z],.06,.06,4),C.STAHL]); bb(G,x-3.9,x-2.5,hy-.55,hy+.75,z-.05,z+.05,[214,218,220]); { const V=[]; [[.05,.11],[-.11,-.05]].forEach(([a,b])=>bb(V,x-3.85,x-2.55,hy+.1,hy+.3,z+a,z+b,[1,1,1])); add(H.merge(V.map(e=>e[0])),m.team); }
    L.push([bg([x,1.1,z],[x,WPH,z],.04,.04,4),[70,74,78]]); bb(L,x-.25,x+.25,0,1.4,z-.25,z+.25,C.TANNE); L.push([bg([x,1.0,z+.2],[x,1.0,z+1.6],.07,.07,6),[70,74,78]]); { const q=[]; for(let k=0;k<16;k++){ const a=k/16*PI*2; q.push([at(GEO(.42,.85,.1),x+Math.cos(a)*1.1,.43,z+2.6+Math.sin(a)*1.1,0,-a+PI/2,0),shade(pick(C.LAERCHE),.2)]); } mesh(q); add(cy(1.05,1.05,.75,16),m.black,x,.4,z+2.6); add(cy(1.02,1.02,.04,16),m.signG,x,.79,z+2.6); } mesh(G); }
  { const G=[]; [[-3.6,-1.9],[.4,4.4]].forEach(([a,b])=>{ for(let z=a;z<b;z+=.55) if(Math.abs(z-DOOR)>1.3) bush(G,GX+.5,0,z,.35,.6,.3,3); }); mesh(G,m.leaf); }
  mesh(L);
} });
}
