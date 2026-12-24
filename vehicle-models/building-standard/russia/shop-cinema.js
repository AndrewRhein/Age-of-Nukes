// Russian cinema (ru-shop-cinema), 4 × 4 tiles: the counterpart of the Movie Palace on the same plan.
// Kept: the front hall with its raised middle bay, the deep canopy over the doors, the tall blade sign with running bulbs, the ticket
// kiosk, the long auditorium under a curved roof with side exits, the taller stage house at the back with its iron stair.
// Russian: a Soviet modernist picture house, КОСМОС. White slabs and fins, a wide glazed foyer under a folded-plate roof, space mosaics on
// the middle bay and the hall's end wall, КИНО in big red letters down the white fin with a satellite on top, hand-painted film posters.
{
const LX0=3, LX1=11, LZ0=-13, LZ1=13, LH=12.6;               // front hall
const TZ0=-5.2, TZ1=5.2, TH=18.6, TX=LX1+.6;                 // raised middle bay
const AX0=-13, AX1=LX0, AZ0=-12, AZ1=12, AH=14.6, AR=4.4;    // auditorium
const FX0=-18.5, FX1=AX0, FZ0=-9.5, FZ1=9.5, FH=22.4;        // stage house
const MY0=4.4, MY1=6.9, MTIP=15.0, MW=5.6;                  // canopy: underside, top, tip x, half width
const BX0=LX1+.4, BX1=LX1+3.7, BZ=.45, BY0=MY1+.2, BY1=29.6; // blade sign
const KX0=12.0, KX1=13.9, KZ=1.0, KH=3.0;                   // ticket kiosk
const FY0=LH+.1, FY1=LH+1.9, FN=3, FO=1.0;                   // folded plate: valley, crest, folds per wing, overhang
const WT=[[232,232,226],[224,225,219],[239,239,233],[217,219,214]], SIL=[[206,199,182],[197,190,172],[214,207,191],[189,181,163]];   // white slabs, pale silicate brick
const SHELL=[[150,160,166],[140,150,157],[160,170,175],[132,142,149]], STEEL=[[176,184,188],[164,172,177]], RED=[214,40,30], WHITE=[238,238,232], IRON=[60,64,68], GR=[[116,112,110],[106,102,101],[126,122,118]];
const BUL=[255,236,180], BULD=[128,120,104], LT=[255,226,160];
const CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C,set)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; if(set){ set(a); set(b); } });
// ---------- mosaics: a colour for every small stone, u 0..1 left to right on screen, v 0..1 up ----------
const BLUE=[[24,58,120],[30,72,140],[20,48,102]], SEA=[[30,120,150],[36,138,162],[26,104,138]], SUN=[[240,176,50],[232,150,40]], ORG=[[222,96,40],[206,80,36]], IVORY=[[240,232,208],[228,220,196]], CRIM=[[186,40,36],[168,34,32]];
const skyMosaic=(x,y,W,Ht)=>{ // the hall's end wall: a rocket climbing past the sun; x,y in metres from the lower left
  const sx=2.0,sy=Ht-2.5,d=Math.hypot(x-sx,y-sy),a=Math.atan2(y-sy,x-sx); if(d<1.35) return SUN; if(d<1.75) return ORG; if(d<3.1&&Math.cos(a*10)>.35) return d<2.5?SUN:ORG;
  const c=Math.SQRT1_2,px=x-3.7,py=y-4.9,u=(px*.5+py*.866),v=(px*.866-py*.5);            // along and across the rocket
  if(u>-2.2&&u<3.6){ const w=u>1.6?1.0*Math.sqrt(1-(u-1.6)/2.0):1.0; if(Math.abs(v)<w) return u>2.3?CRIM:(Math.hypot(u-1.1,v)<.5?BLUE:IVORY); if(u<-.5&&Math.abs(v)<1.0+(-.5-u)*.62) return CRIM; }
  if(u<=-2.2&&u>-4.4&&Math.abs(v)<.85*(1-(-2.2-u)/2.6)) return Math.abs(v)<.4?SUN:ORG;
  const e=Math.hypot(x-5.6,y+5.2); if(e<6.9) return SEA; if(e<7.35) return IVORY; for(const [a,b] of [[.8,4.6],[5.7,9.2],[1.3,2.9],[6.1,5.0],[3.9,8.6]]) if(Math.abs(x-a)+Math.abs(y-b)<.42) return IVORY; return d<4.1?[[44,100,168],[38,90,156]]:BLUE; };
const orbitMosaic=(x,y,W,Ht)=>{ // the middle bay: rings round a sun behind the fin
  const px=x-W/2,py=y-Ht*.52,d=Math.hypot(px,py*.92); for(const [a,b,r] of [[3.6,2.2,.62],[-3.7,3.0,.8],[-2.7,-3.6,.6],[3.9,-3.4,.75]]) if(Math.hypot(px-a,py-b)<r) return px>0?(py>0?CRIM:IVORY):(py>0?SUN:[[70,160,110],[58,142,96]]);
  if(d<1.7) return SUN; if(d<2.2) return ORG; const k=(d-2.2)/1.35,i=Math.floor(k); return k-i<.28?(i%2?SUN:IVORY):(i%2?SEA:BLUE); };
const POST=[ // hand-painted posters, 10 × 12 dabs
  {n:'ПОЛЁТ',p:{b:[28,60,120],w:[238,234,220],r:[204,46,36],y:[240,180,60],s:[80,140,190]},g:['bbbbbbwbbb','bwbbbbbbbb','bbbbwwbbsb','bbbbwwbbbb','bbbwwwwbbb','bbbwsswbbb','bbbwwwwbbw','bsbwwwwbbb','bbrwwwwrbb','brrwwwwrrb','bbbbyybbbb','bbbbyybbbb']},
  {n:'БУРЯ',p:{o:[232,140,56],y:[246,206,110],k:[52,40,44],w:[240,234,216],t:[32,110,124],u:[60,150,156]},g:['oooooooooo','ooooowoooo','oyyoowwooo','oyyowwwwoo','oooowwwwoo','ooowwwwwwo','ooooookooo','okkkkkkkko','tokkkkkkto','ttutttuttt','tuttuuttut','tttuttttut']},
  {n:'ДРУЗЬЯ',p:{g:[226,206,130],s:[206,150,112],h:[72,46,34],b:[44,84,150],r:[196,50,42],k:[120,40,34]},g:['gggggggggg','gghhggkkgg','ghhhhkkkkg','ghsshkssgg','ggssggssgg','ggssggssgg','gbbbbrrrrg','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr']},
  {n:'НОЧЬ',p:{v:[70,44,104],m:[244,232,180],k:[30,26,44],w:[240,196,84],q:[104,70,140]},g:['vvvvvvvvvv','vvvvvvmmvv','vvvvvmmmmv','vqvvvmmmmv','vvvvvvmmvv','vvvkvvvvvv','vvkkkvvvkk','kvkwkvvkkk','kkkkkkvkwk','kwkkwkkkkk','kkkwkkkwkk','kkkkkkkkkk']}];

const tools=H=>{ const {m,R,PI,THREE,bb,bg,at,cy,GEO,add,shade,pick,mesh,face,block,bx,skin,glaze,trim,flat,stairs}=H, C=RU(H), flip=C.flip, L=[],Q=[];
  const X=face('x',LX1),XT=face('x',TX),Z=face('z',LZ1),N=flip(face('z',LZ0)), WINGS=[[LZ0,TZ0],[TZ1,LZ1]], slabs={tw:1.9,th:1.45,cols:WT};
  const dirOf=F=>(F.ax==='x'?-1:1)*(F.sg===-1?-1:1);
  const mosaic=(F,s0,s1,y0,y1,fn,{top=null,k=1,t=.37}={})=>{ const G=[],nx=Math.round((s1-s0)/t),ny=Math.round((y1-y0)/t),w=(s1-s0)/nx,h=(y1-y0)/ny,dr=dirOf(F); F.bx(s0,s1,y0,top?Math.max(y0+.1,Math.min(top(s0),top(s1))-.4):y1,-.2,.04,m.black); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const c=(i+.5)*w,y=(j+.5)*h; if(top&&y0+y>top(s0+c)) continue; F.bb(G,s0+i*w+.025,s0+(i+1)*w-.025,y0+j*h+.025,y0+(j+1)*h-.025,.03,.12+R()*.04,C.K(shade(pick(fn(dr>0?c:s1-s0-c,y,s1-s0,y1-y0)),.2),k)); } mesh(G,m.sign); };
  const frame=(F,a,b,c,d,t=.26,k=.3,q=WHITE)=>[[a-t,b+t,d,d+t],[a-t,b+t,c-t,c],[a-t,a,c,d],[b,b+t,c,d]].forEach(r=>F.bb(L,...r,0,k,shade(q,.05)));
  const poster=(F,s,k,{y=.8}={})=>{ const P=POST[k%4],w=2.9,h=3.5,dr=dirOf(F); frame(F,s-w/2,s+w/2,y,y+h+.85,.16,.3,[196,186,160]); F.bb(L,s-w/2,s+w/2,y,y+.85,0,.2,WHITE); C.letters(Q,F,s,y+.43,P.n,.5,[186,34,28],{d0:.2,d1:.27}); P.g.forEach((r,j)=>[...r].forEach((ch,i)=>{ const c=s+dr*((i+.5)/10-.5)*w; F.bb(Q,c-w/20+.008,c+w/20-.008,y+.85+h*(11-j)/12+.008,y+.85+h*(12-j)/12,.05,.2,shade(P.p[ch],.12)); })); F.bb(Q,s-w/2,s+w/2,y+h+1.05,y+h+1.13,.35,.5,LT); };
  const fins=(F,a,b,y0,y1,n,d=.5)=>{ for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; for(let k=0;k<3;k++) F.bb(L,s-.12,s+.12,y0+(y1-y0)*k/3+.01,y0+(y1-y0)*(k+1)/3-.01,0,d,shade(WT[i%2],.05)); } };
  // folded plate over one wing, part = share laid (from the middle bay outward)
  const folds=(a,b,{part=1,cols=WT,frameOnly=0}={})=>{ const G=[],n=FN*2,w=(b-a)/n,x0=LX0,x1=LX1+FO,nx=6; for(let i=0;i<n;i++){ const up=i%2===0,z0=a+i*w,z1=z0+w,ya=up?FY0:FY1,yb=up?FY1:FY0,an=Math.atan2(yb-ya,w),l=Math.hypot(w,yb-ya); if(frameOnly||i/n>=part){ [x0+.2,(x0+x1)/2,x1-.15].forEach(x=>L.push([bg([x,ya,z0],[x,yb,z1],.11,.11,4),shade(H.pick(H.PRIMER),.1)])); if(up) L.push([bg([x0,yb,z1],[x1,yb,z1],.12,.12,4),shade(H.pick(H.PRIMER),.1)]); else L.push([bg([x0,yb,z1],[x1,yb,z1],.12,.12,4),shade(H.pick(H.PRIMER),.1)]); continue; }
      for(let k=0;k<nx;k++) G.push([at(GEO((x1-x0)/nx-.04,.26,l+.1),x0+(x1-x0)*(k+.5)/nx,(ya+yb)/2+.12,(z0+z1)/2,-an,0,0),shade(pick(cols),.09)]); }
    if(G.length) mesh(G); };
  const tymp=(a,b,glass=1)=>{ const n=FN*2,w=(b-a)/n; for(let i=0;i<FN;i++){ const c=a+(i*2+1)*w; X.bx(c-w*.8,c+w*.8,FY0,FY0+.35,-.4,-.05,m.black); if(glass){ const G=[]; for(let k=-2;k<2;k++){ const s=c+(k+.5)*w*.42,h=(FY1-FY0)*(1-(Math.abs(k+.5)*.42+.21)); X.bb(G,s-w*.19,s+w*.19,FY0+.05,FY0+h,-.3,-.1,shade(pick(R()<.4?H.WARM:H.GLASS),.3)); } mesh(G,m.pane); } } };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };

  // front hall: glazed foyer between white fins, posters below, mosaic bay in the middle and on the end wall
  const hall=({glass=1,art=1,roofs=1,upto=TH,part=1}={})=>{ block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); block(LX0,TX,TZ0,TZ1,0,upto,m.slab);
    WINGS.forEach(([a,b],i)=>{ C.rustic(X,a,b,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(X,a+.02,b-.02,.7,5.5,'white',{...slabs}); C.wall(X,a+.02,b-.02,LH-1.5,LH-.02,'white',{...slabs,th:1.5}); X.bx(a,b,5.5,LH-1.5,-.1,.03,m.black); if(glass){ glaze(X,a+.2,b-.2,5.6,LH-1.6,6,3,{warm:.34,fr:0}); fins(X,a+.35,b-.35,5.3,LH-1.3,6,.55); } X.bb(L,a,b,5.2,5.55,0,.62,WHITE); X.bb(L,a,b,LH-1.55,LH-1.2,0,.62,WHITE);
      if(art){ const c=(a+b)/2; [c-1.85,c+1.85].forEach((s,k)=>poster(X,s,i*2+k,{y:.55})); } });
    C.rustic(Z,LX0,LX1,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(Z,LX0,LX1,.7,LH-.02,'white',{...slabs,holes:[[LX0+.7,LX1-.7,1.2,LH-1.3]]}); if(art) mosaic(Z,LX0+.7,LX1-.7,1.2,LH-1.3,skyMosaic); frame(Z,LX0+.7,LX1-.7,1.2,LH-1.3);
    C.rustic(N,LX0,LX1,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(N,LX0,LX1,.7,LH-.02,'white',{...slabs,holes:[[LX0+1,LX1-1,5.5,LH-1.5]]}); if(glass){ glaze(N,LX0+1,LX1-1,5.5,LH-1.5,4,3,{warm:.2,fr:0}); fins(N,LX0+1,LX1-1,5.3,LH-1.3,4,.4); }
    // middle bay
    C.wall(XT,TZ0,TZ1,3.6,upto-.02,'white',{...slabs,holes:[[TZ0+.5,TZ1-.5,7.3,TH-1.0]]}); if(art&&upto>=TH) mosaic(XT,TZ0+.5,TZ1-.5,7.3,TH-1.0,orbitMosaic); frame(XT,TZ0+.5,TZ1-.5,7.3,TH-1.0,.3,.34); XT.bx(TZ0,TZ1,0,3.6,-.1,.02,m.black); if(glass) glaze(XT,TZ0+.5,TZ1-.5,.1,3.5,8,2,{warm:.5,fr:0}); XT.bb(L,TZ0,TZ1,3.5,3.8,0,.3,WHITE);
    [face('z',TZ1),flip(face('z',TZ0))].forEach(F=>C.wall(F,LX0,TX,LH,upto-.02,'white',slabs)); C.wall(flip(face('x',LX0)),TZ0,TZ1,AH,upto-.02,'white',slabs);
    if(roofs){ WINGS.forEach(([a,b])=>{ trim(X,a+.1,b-.1,LH-.75,.42); bx(LX0,LX1+.1,LH-.05,LH+.12,a,b,m.deck); tymp(a,b); folds(a,b,{part}); }); trim(Z,LX0+.2,LX1-.1,LH-.75,.42);
      if(upto>=TH&&part>=1){ // thin overhanging slab, a low lantern and a second slab
        const slab=(x0,x1,z0,z1,y,h)=>{ const n=Math.round((z1-z0)/1.9),k=Math.round((x1-x0)/1.9); for(let i=0;i<n;i++) for(let j=0;j<k;j++) bb(L,x0+(x1-x0)*j/k+.02,x0+(x1-x0)*(j+1)/k-.02,y,y+h,z0+(z1-z0)*i/n+.02,z0+(z1-z0)*(i+1)/n-.02,shade(pick(WT),.07)); };
        trim(XT,TZ0+.2,TZ1-.2,TH-.55,.42); slab(LX0-.3,TX+.5,TZ0-.6,TZ1+.6,TH,.45); block(LX0+1.4,TX-1.9,TZ0+1.8,TZ1-1.8,TH+.45,TH+2.1,m.black); glaze(face('x',TX-1.9),TZ0+1.9,TZ1-1.9,TH+.55,TH+2,5,1,{warm:.4,fr:0}); glaze(face('z',TZ1-1.8),LX0+1.5,TX-2,TH+.55,TH+2,4,1,{warm:.4,fr:0}); slab(LX0+.8,TX-1.2,TZ0+1.2,TZ1-1.2,TH+2.1,.4); } } };

  // canopy: thin white slabs with the name on a lit board and running bulbs
  const canopy=({boards=1,lit=1,words=1}={})=>{ const xw=TX,fx=MTIP; [[fx,0,PI/2,MW*2,'КОСМОС',1.42],[(xw+fx)/2,MW,0,fx-xw,'ЗАЛ',.95],[(xw+fx)/2,-MW,PI,fx-xw,'ЗАЛ',.95]].forEach(([x,z,ry,l,word,size])=>{ const F=face('z',0),A=[],B=[],put=g=>{ g.position.set(x,0,z); g.rotation.y=ry; }; F.bb(A,-l/2,l/2,MY0,MY1,-.5,0,[70,74,80]);
      if(boards){ [[MY1-.3,MY1],[MY0,MY0+.3]].forEach(([p,r])=>F.bb(A,-l/2-.15,l/2+.15,p,r,0,.34,shade(WHITE,.04))); const n=Math.round(l/1.15); for(let i=0;i<n;i++) F.bb(B,-l/2+l*i/n+.02,-l/2+l*(i+1)/n-.02,MY0+.32,MY1-.32,0,.1,shade([250,244,224],.05));
        if(lit){ const S=CHASE(); let k=0; for(let s=-l/2+.2;s<l/2-.1;s+=.42,k++) [[S.on,BUL],[S.off,BULD]].forEach(([T,q])=>[[MY1-.24,MY1-.06],[MY0+.06,MY0+.24]].forEach(([p,r])=>F.bb(T[k%3],s-.09,s+.09,p,r,.34,.46,q))); chaseMesh(H,S,put); }
        if(words) C.letters(B,F,0,(MY0+MY1)/2,word,size,RED,{d0:.1,d1:.3,weight:.2}); }
      if(A.length) put(mesh(A)); if(B.length) put(mesh(B,m.sign)); });
    for(let x=xw;x<fx-.05;x+=.85){ const e=Math.min(fx,x+.85); for(let i=0;i<6;i++){ const z=-MW+.1+i*(2*MW-.2)/6; L.push([at(GEO(e-x-.04,.2,(2*MW-.2)/6-.04),(x+e)/2,MY1-.1,z+(MW-.1)/6),shade(pick(boards?WT:H.PRIMER),.08)]); } L.push([at(GEO(e-x-.04,.18,2*MW-.3),(x+e)/2,MY0+.09,0),[226,224,214]]); if(lit) Q.push([at(GEO(.3,.06,2*MW-1),(x+e)/2,MY0-.02,0),[255,244,214]]); }
    [-MW+.9,MW-.9].forEach(z=>{ L.push([bg([14.0,0,z],[14.0,MY0+.1,z],.16,.16,10),WHITE]); }); };

  // white fin with КИНО, bulbs on its edge and a small satellite above
  const fin=({upto=1,skinOn=1,words=1,lit=1,top=1}={})=>{ const T=[],y1=BY0+(BY1-BY0)*upto; bb(L,BX0,BX0+.3,BY0,y1,-BZ-.1,BZ+.1,IRON);
    if(!skinOn){ const P=()=>shade(pick(H.PRIMER),.15); for(let y=BY0;y<y1;y+=1.3) [-1,1].forEach(s=>{ bb(L,BX0,BX1,y,y+.13,s*BZ-.07,s*BZ+.07,P()); L.push([bg([BX0+.2,y,s*BZ],[BX1,Math.min(y1,y+1.3),s*BZ],.06,.06,4),P()]); }); [-1,1].forEach(s=>bb(L,BX1-.16,BX1,BY0,y1,s*BZ-.08,s*BZ+.08,P())); return; }
    for(let y=BY0;y<y1-.05;y+=1.15) for(let i=0;i<2;i++){ const w=(BX1-BX0-.3)/2,a=BX0+.3+i*w; bb(L,a+.02,a+w-.02,y+.02,Math.min(y1,y+1.15)-.02,-BZ,BZ,shade(pick(WT),.07)); } bb(L,BX1,BX1+.22,BY0,y1,-BZ-.08,BZ+.08,RED);
    if(lit){ const S=CHASE(); let k=0; for(let y=BY0+.3;y<y1-.3;y+=.5,k++) [[S.on,BUL],[S.off,BULD]].forEach(([O,q])=>O[(300-k)%3].push([at(GEO(.16,.16,.16),BX1+.28,y,0),q])); chaseMesh(H,S); }
    [face('z',BZ),flip(face('z',-BZ))].forEach(F=>{ for(let y=BY0;y<y1-.05;y+=1.15) for(let i=0;i<2;i++){ const w=(BX1-BX0-.3)/2,a=BX0+.3+i*w; F.bb(Q,a+.05,a+w-.05,y+.05,Math.min(y1,y+1.15)-.05,-.1,.05,shade([214,214,206],.08)); } });
    if(words) [face('z',BZ),flip(face('z',-BZ))].forEach(F=>[...'КИНО'].forEach((ch,i)=>C.letters(Q,F,(BX0+.3+BX1)/2,BY1-3.35-i*4.95,ch,3.3,RED,{d0:.05,d1:.26,weight:.2})));
    if(top){ bb(L,BX0-.05,BX1+.35,BY1,BY1+.35,-BZ-.2,BZ+.2,WHITE); bb(T,BX0+.05,BX1+.25,BY1-.95,BY1-.35,-BZ-.09,BZ+.09,[1,1,1]); mesh(T.map(e=>e[0]),m.team); const c=(BX0+BX1)/2,y=BY1+2.9; add(cy(.09,.16,2.4,8),m.steel,c,BY1+1.5,0); Q.push([at(new THREE.SphereGeometry(.72,14,10),c,y,0),[232,190,96]]); [[-1.9,1.5,.9],[-1.9,1.5,-.9],[-2.3,.6,.6],[-2.3,.6,-.6]].forEach(([a,b,d])=>L.push([bg([c-.3,y+.2,d*.4],[c+a,y+b*1.2,d*1.4],.07,.04,5),[210,214,216]])); } };

  // auditorium under a ribbed shell, and the stage house
  const shell=({part=1,ribs=0}={})=>{ const hw=(AZ1-AZ0)/2+.45,n=16,nx=11,x0=AX0-.4,x1=AX1+.05,G=[],P=i=>{ const t=PI*i/n; return [-Math.cos(t)*hw,AH+Math.sin(t)*AR]; }; if(!ribs) H.vault(AX0,AX1-.1,AZ0,AZ1,AH-.14,AR-.1,'x',m.slab,{n:14,ov:.3});
    for(let k=0;k<nx;k++) for(let i=0;i<n;i++){ if(ribs||k/nx>=part) continue; const [z0,y0]=P(i),[z1,y1]=P(i+1),l=Math.hypot(z1-z0,y1-y0); G.push([at(GEO((x1-x0)/nx-.05,.16,l-.03),x0+(x1-x0)*(k+.5)/nx,(y0+y1)/2+.1,(z0+z1)/2,-Math.atan2(y1-y0,z1-z0),0,0),shade(pick(SHELL),.1)]); }
    if(G.length) mesh(G); for(let k=0;k<=nx;k++){ if(ribs&&k%2) continue; for(let i=0;i<n;i++){ const [z0,y0]=P(i),[z1,y1]=P(i+1),x=Math.min(x1-.1,x0+(x1-x0)*k/nx); L.push([bg([x,y0+.18,z0],[x,y1+.18,z1],.12,.12,4),ribs?shade(pick(H.PRIMER),.12):shade(WT[3],.06)]); } } [0,n].forEach(i=>{ const [z,y]=P(i); for(let k=0;k<8;k++) bb(L,x0+(x1-x0)*k/8+.01,x0+(x1-x0)*(k+1)/8-.01,y-.3,y+.2,z-.25,z+.25,ribs?shade(pick(H.PRIMER),.1):shade(WHITE,.05)); }); };
  const back=({upto=1,doors=1,roof=1,fh=FH}={})=>{ const h=AH*upto, AZf=face('z',AZ1),AN=flip(face('z',AZ0)),AB=flip(face('x',AX0)),AX=face('x',AX1), sb={cols:SIL,len:1.3,h:.62}, ex=[-9.6,-2.2], hz=doors?ex.map(s=>[s-.8,s+.8,0,2.6]):[]; block(AX0,AX1,AZ0,AZ1,0,h,m.slab);
    [AZf,AN].forEach(F=>{ C.brick(F,AX0,AX1,.05,h-1.9,{...sb,holes:hz}); C.wall(F,AX0,AX1,h-1.9,h-.02,'white',slabs); F.bb(L,AX0,AX1,h-2.05,h-1.8,0,.4,WHITE); fins(F,AX0+.4,AX1-.4,0,h-.1,5,.55);
      // blue and yellow stones in the fields between the fins
      const G=[],w=(AX1-AX0-.8)/5; for(let i=0;i<5;i++) for(let a=0;a<4;a++) for(let j=0;j<3;j++){ const s=AX0+.4+i*w+.42+a*(w-.84)/4; F.bb(G,s+.03,s+(w-.84)/4-.03,h-4.2+j*.62+.02,h-4.2+(j+1)*.62-.02,.05,.2,shade(pick((a+i+j)%3===0?SUN:(a+j)%2?BLUE:SEA),.14)); } mesh(G,m.sign); trim(F,AX0+.5,AX1-.5,h-1.1,.42); });
    if(roof){ const hw=(AZ1-AZ0)/2+.4,top=s=>AH+AR*Math.sqrt(Math.max(0,1-(s/hw)**2))-.12; C.wall(AX,AZ0,AZ1,LH-.5,AH+AR,'white',{...slabs,top}); C.wall(AB,AZ0,AZ1,.05,AH+AR,'white',{...slabs,top}); shell(); [-9,-4].forEach(x=>{ add(cy(.7,.8,1.2,12),m.plateG,x,AH+AR+.5,0); add(cy(1.0,.7,.4,12),m.steel,x,AH+AR+1.3,0); }); }
    if(doors) ex.forEach(s=>[AZf,AN].forEach(F=>{ C.doors(F,s,1.4,2.4,{q:[40,92,128],n:2,glassy:0}); for(let k=0;k<2;k++) F.bb(L,s-1.3+k*1.3,s-.02+k*1.3,2.85,3.1,0,1.5,shade(WHITE,.05)); stairs(F,s-.9,s+.9,0,2,.2,.45,[176,174,168]); F.bb(Q,s-.25,s+.25,3.2,3.45,.05,.35,[120,230,140]); }));
    block(FX0,FX1,FZ0,FZ1,0,fh,m.slab); const FZ=face('z',FZ1),FN2=flip(face('z',FZ0)),FB=flip(face('x',FX0)),FXf=face('x',FX1); [[FZ,FX0,FX1,.05,[[-17.4,-15.0,0,3.6]]],[FN2,FX0,FX1,.05,[]],[FB,FZ0,FZ1,.05,[]],[FXf,FZ0,FZ1,AH-.3,[]]].forEach(([F,a,b,y,holes])=>{ C.brick(F,a,b,y,fh-3,{...sb,holes}); C.wall(F,a,b,fh-3,fh-.02,'white',slabs); F.bb(L,a-.1,b+.1,fh-3.15,fh-2.85,0,.35,WHITE); });
    if(doors) H.bigdoor(FZ,-17.4,-15.0,3.6,[70,110,140]);
    if(fh>=FH){ [FZ,FN2].forEach(F=>trim(F,FX0+.2,FX1-.2,FH-1.0,.42)); trim(FXf,FZ0+.2,FZ1-.2,FH-1.0,.42); const y=flat(FX0,FX1,FZ0,FZ1,FH,{p:.55,o:.4,mt:m.slab}); const D=[]; for(let x=FX0+.5;x<FX1-.6;x+=1.5) for(let z=FZ0+.5;z<FZ1-.6;z+=1.5) D.push([at(GEO(1.4,.08,1.42),x+.72,y+.04,z+.72),shade(pick([[98,102,106],[88,92,97],[106,110,114]]),.1)]); mesh(D); [-6,0,6].forEach(z=>{ bb(L,-17.0,-15.4,y,y+1.2,z-.8,z+.8,shade(pick(WT),.06)); bb(L,-17.15,-15.25,y+1.2,y+1.4,z-.95,z+.95,[96,102,108]); });
      for(let k=0;k<3;k++){ const y=4.6+k*5.2; FZ.bb(L,FX0+.2,FX1-.2,y-.14,y,.1,1.4,IRON); FZ.bb(L,FX0+.2,FX1-.2,y+1.0,y+1.08,1.32,1.4,IRON); for(let s=FX0+.3;s<FX1-.2;s+=.5) FZ.bb(L,s-.03,s+.03,y,y+1.05,1.33,1.38,IRON); FZ.bar(L,[FX0+.4,y-.1],[FX1-.4,y+5.0],.16,.2,IRON); } } };
  // the fallen top of the fin, face up on the ground, foot at x,z and running to -Z
  const fallen=(x,z,letters,k=.8)=>{ const F=face('z',0),A=[],B=[],n=letters.length*4,h=letters.length*4.95+1; for(let i=0;i<n;i++) for(let j=0;j<2;j++) F.bb(A,-1.5+j*1.5+.02,-.02+j*1.5,h*i/n+.03,h*(i+1)/n-.03,-.8,0,C.K(shade(pick(WT),.16),k)); F.bb(A,1.5,1.72,.4,h,-.85,.06,C.K(RED,.7)); F.bb(A,-1.55,1.75,h,h+.3,-.9,.1,C.K(WHITE,k)); [...letters].reverse().forEach((ch,i)=>C.letters(B,F,0,2.9+i*4.95,ch,3.3,C.K(RED,.86),{d0:0,d1:.16,weight:.2})); [[A,m.any],[B,m.any]].forEach(([l,mt])=>{ const g=mesh(l,mt); g.rotation.set(-PI/2,0,0); g.position.set(x,.95,z); }); };
  return {C,L,Q,X,XT,Z,N,WINGS,mosaic,folds,flush,hall,canopy,fin,back,shell,fallen,frame,slabs}; };

registerBuilding({ id:'ru-shop-cinema', name:'Russian Cinema', role:'Storefront · 4 × 4 tiles', dist:86, ty:12.5, seed:1141,
// the bulbs on the canopy and the fin run: one in three goes dark, stepping along the row
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const {m,face,bx,bb,shade,glaze,stairs}=H, T=tools(H), {C,L}=T; T.back(); T.hall(); T.canopy(); T.fin();
  { bx(KX0,KX1,0,KH,-KZ,KZ,m.black); const X=face('x',KX1),Z=face('z',KZ),N=C.flip(face('z',-KZ)); [X,Z,N].forEach(F=>{ const [a,b]=F===X?[-KZ,KZ]:[KX0,KX1]; F.bb(L,a,b,0,1.1,0,.12,shade([40,112,146],.05)); glaze(F,a+.1,b-.1,1.2,2.5,2,1,{warm:.5,fr:0}); F.bb(L,a,b,2.5,KH,0,.14,WHITE); }); bb(L,KX0-.2,KX1+.2,KH,KH+.25,-KZ-.2,KZ+.2,WHITE); }
  for(let i=0;i<6;i++) bb(L,LX1,MTIP-.4,0,.12,-MW+.5+i*1.7+.02,-MW+.5+(i+1)*1.7-.02,shade([180,176,168],.08)); stairs(face('x',TX),TZ0+.6,TZ1-.6,0,1,.12,.5,[190,186,178]);
  T.flush();
},

// 1: slab, first steel, pale brick started, white slabs and the canopy steel on site
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,PRIMER,face}=H, T=tools(H), {C,L}=T;
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FH,{nx:2,nz:4,floors:4,upto:.14}); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH,{nx:4,nz:4,floors:3,upto:.2});
  const o={cols:SIL,len:1.3,h:.62}; C.brick(C.flip(face('z',AZ0)),AX0,AX1,.5,2.4,o); C.brick(C.flip(face('x',FX0)),FZ0,FZ1,.5,1.8,o); C.brick(face('z',AZ1),AX0,-6,.5,1.8,o);
  for(let i=0;i<4;i++){ const x=5+(i%2)*2.4,z=i>1?8:-9; bb(L,x-.8,x+.8,.5,.65,z-.8,z+.8,C.WOOD[1]); for(let j=0;j<6;j++) bb(L,x-.75,x+.75,.65+j*.22,.84+j*.22,z-.75,z+.75,shade(pick(i%2?SIL:WT),.08)); }
  for(let j=0;j<3;j++) bb(L,4.4,10.6,.5+j*.3,.78+j*.3,-1.2+j*.05,1.2,shade(pick(PRIMER),.2)); T.flush(); siteboard(LX1+1.2,9.0,0);
},

// 2: all frames up with the shell ribs and the folded roof's rafters, brick rising, scaffold on the foyer
build2(H){
  const {m,block,steelframe,siteboard,scaffold,face}=H, T=tools(H), {C}=T;
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FH,{nx:2,nz:4,floors:4}); steelframe(AX0+.3,AX1,AZ0+.3,AZ1-.3,AH,{nx:4,nz:4,floors:2}); steelframe(LX0,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:2,nz:5,floors:2}); steelframe(LX0,LX1+.3,TZ0,TZ1,TH,{nx:2,nz:2,floors:4,brace:0});
  T.shell({ribs:1}); T.WINGS.forEach(([a,b])=>T.folds(a,b,{frameOnly:1})); T.fin({upto:.3,skinOn:0});
  const o={cols:SIL,len:1.3,h:.62}; C.brick(C.flip(face('z',AZ0)),AX0,AX1,.5,7.4,o); C.brick(face('z',AZ1),AX0,AX1,.5,4.6,o); C.brick(C.flip(face('x',FX0)),FZ0,FZ1,.5,9,o); C.brick(face('z',FZ1),FX0,FX1,.5,6,o);
  T.flush(); scaffold(face('x',LX1+.3),LZ0+.4,LZ1-.4,LH-1.5); siteboard(LX1+2.4,-9.5,0);
},

// 3: closed in; no glass, mosaics or letters yet, half the folds open, the fin a lattice
build3(H){
  const {scaffold,siteboard,face}=H, T=tools(H);
  T.back(); T.hall({glass:0,art:0,part:.5}); T.canopy({boards:0,lit:0,words:0}); T.fin({upto:.6,skinOn:0}); T.mosaic(T.Z,LX0+.7,LX1-.7,1.2,LH-1.3,skyMosaic,{top:s=>5.8+Math.sin(s)*.5}); T.flush();
  scaffold(face('x',LX1+.6),LZ0+.4,-5.6,LH-1.8); scaffold(face('z',LZ1),LX0,LX1,LH-1.5); siteboard(LX1+3.0,-10.4,0);
},

// 1: gutted: shell burnt to its ribs, white slabs sooty, half the mosaic still on the wall, the fin down with two letters showing
destroyed1(H){
  const {m,face,rubble,scorch,bb,bg,at,GEO,shade,pick,PI,trim}=H, T=tools(H), {C,L}=T, F=face, sil={cols:C.burn(SIL)}, wt={kind:WT,rough:1.4,keep:.72}, flip=C.flip;
  scorch(FX0,MTIP,AZ0-1,AZ1+1); H.block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,0,.5,m.dark);
  C.brokenwall(F('z',AZ1),AX0,AX1,s=>AH-3-Math.abs(Math.sin(s*.4))*6-(s>-6&&s<-1?4:0),{cols:C.burn(SIL)}); C.brokenwall(flip(F('z',AZ0)),AX0,AX1,s=>AH-2-Math.abs(Math.sin(s*.3))*5,sil); C.brokenwall(flip(F('x',AX0)),AZ0,AZ1,s=>AH-4,sil);
  C.brokenwall(F('z',FZ1),FX0,FX1,s=>FH-5-(s+16)*1.2,sil); C.brokenwall(flip(F('z',FZ0)),FX0,FX1,s=>FH-3,sil); C.brokenwall(flip(F('x',FX0)),FZ0,FZ1,s=>FH-2-Math.abs(s)*.6,sil); C.brokenwall(F('x',FX1),FZ0,FZ1,s=>FH-8,sil);
  C.brokenwall(T.X,LZ0,TZ0,s=>LH-3-Math.abs(s+9)*.9,wt); C.brokenwall(T.X,TZ1,LZ1,s=>s>9?4.2:LH-4.5,wt); C.brokenwall(T.N,LX0,LX1,s=>LH-2.4,wt); const mt=s=>s>-2&&s<2.4?7.6:TH-4-Math.abs(s)*.8; C.brokenwall(T.XT,TZ0,TZ1,mt,{...wt,holes:[[TZ0,TZ1,0,3.6]]});
  T.mosaic(F('x',TX+.24),TZ0+.5,TZ1-.5,7.3,TH-1,orbitMosaic,{top:s=>mt(s)-1.2+Math.sin(s*3)*.5,k:.8}); const zt=s=>9.6-Math.abs(s-5)*.7; C.brokenwall(T.Z,LX0,LX1,zt,wt); T.mosaic(F('z',LZ1+.24),LX0+.7,LX1-.7,1.2,LH-1.3,skyMosaic,{top:s=>zt(s)-.9+Math.sin(s*2.6)*.6,k:.8});
  [6,8.6,11.2].forEach(s=>{ T.X.bb(L,s-.14,s+.14,3.4,LH-4+Math.sin(s)*1.4,0,.5,shade([150,146,136],.15)); }); [-11.6,-9.1,-6.6].forEach(s=>T.X.bb(L,s-.14,s+.14,5,LH-2.6+Math.sin(s),0,.5,shade([150,146,136],.15))); trim(F('z',FZ1),FX0+.4,-16.4,FH-8.4,.3);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,3.2,170,{ember:.08}); rubble(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,2.6,90,{ember:.06}); rubble(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,3.0,80);
  [[-11.4,14],[-7.6,9],[-3.8,14],[-.6,5]].forEach(([x,n])=>{ const hw=(AZ1-AZ0)/2-.2; let p=null; for(let i=0;i<=n;i++){ const t=PI*i/14,q=[x,AH-2.2+(AR+2.2)*Math.sin(t),-Math.cos(t)*hw]; if(p) L.push([bg(p,q,.16,.16,4),[64,58,54]],[bg([p[0],p[1]-.7,p[2]],[q[0],q[1]-.7,q[2]],.1,.1,4),[70,62,56]]); p=q; } });
  // folded plates slumped over the wing, canopy hanging, fin snapped
  [[6.2,8.6,.35,.5],[8.8,7.4,-.3,.62],[11.2,6.0,.4,.75]].forEach(([z,y,a,b])=>{ for(let k=0;k<4;k++) L.push([at(GEO(1.7,.26,2.3),4.6+k*1.75,y-k*.9,z,a,0,-b),C.K(shade(pick(WT),.16),.62)]); });
  for(let k=0;k<5;k++) L.push([at(GEO(1.3,2.3,.4),11.7+k*.55,4.7-k*.8,-1.2-k*.95,0,.95,-.62),C.K(shade(WHITE,.1),.6)]); L.push([at(GEO(6.0,2.3,.5),13.3,MY0+1.1,3.2,0,-.75,0),C.K(WHITE,.55)]); L.push([at(GEO(.3,.3,6),13.6,MY0+2.3,3.2,0,.8,0),C.K(RED,.7)]); bb(L,TX,TX+.4,MY0,MY1,-2,6,[60,58,60]);
  bb(L,BX0,BX0+.3,BY0-3,BY0+9,-BZ-.1,BZ+.1,[50,52,54]); for(let y=BY0;y<BY0+7.6;y+=1.15) for(let i=0;i<2;i++) bb(L,BX0+.3+i*1.4,BX0+1.68+i*1.4-(y>BY0+6?i:0),y+.02,y+1.12,-BZ,BZ,C.K(shade(pick(WT),.2),.6)); T.fallen(13.0,-1.9,'КИ',.72);
  T.flush();
},

// 2: a low heap; the stub of the stage house, a scrap of mosaic and one red letter are left
destroyed2(H){
  const {m,face,rubble,scorch,at,GEO,shade,pick,BURNT}=H, T=tools(H), {C,L}=T, flip=C.flip, sil={cols:C.burn(SIL)}, wt={kind:WT,keep:.6};
  scorch(FX0,MTIP,AZ0-1,AZ1+1); H.block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,0,.6,m.dark); rubble(LX0-1,LX1-.2,LZ0+.2,LZ1-.2,2.6,150,{cols:[...BURNT,...WT.map(q=>C.K(q,.66))]}); C.brokenwall(flip(face('x',FX0)),FZ0,FZ1,s=>s<-5?5.6-(s+9.5):1.4,sil); C.brokenwall(flip(face('z',FZ0)),FX0,FX1,s=>s<-16?5.4:1.6,sil); C.brokenwall(flip(face('z',AZ0)),AX0,AX1,s=>1.6+Math.abs(Math.sin(s))*.8,sil); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.6,sil); C.brokenwall(T.X,LZ0,LZ1,s=>1.6+Math.abs(Math.sin(s*.7)),wt);
  const zt=s=>4.4-Math.abs(s-5.4)*.55; C.brokenwall(T.Z,LX0,LX1,zt,wt); T.mosaic(face('z',LZ1+.24),LX0+.7,LX1-.7,1.2,LH-1.3,skyMosaic,{top:s=>zt(s)-.3,k:.7});
  rubble(FX0+.2,LX1-.2,AZ0+.2,AZ1-.2,2.8,340,{cols:[...BURNT,...WT.map(q=>C.K(q,.66)),...SIL.map(q=>C.K(q,.62)),[36,84,120]]});
  for(let i=0;i<9;i++) L.push([at(GEO(1.7,.25,2.2),5+((i*37)%7)*.7-2,1.7+(i%3)*.4,-9+i*2.2,.3-(i%3)*.3,i,.25),C.K(shade(pick(WT),.15),.66)]); T.fallen(13.0,-3.6,'И',.62); T.flush();
}});
}
