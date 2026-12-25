// French cinema (fr-shop-cinema), 4 × 4 tiles: the counterpart of the Movie Palace on the same plan.
// Kept: the front hall with its raised middle bay, the deep canopy over the doors, the tall blade sign with running bulbs, the ticket
// kiosk, the long auditorium under a curved roof with side exits, the taller stage house at the back with its iron stair.
// French: an Art Deco cinéma of 1930. Cream stone front stepping up to a sunburst panel, a film reel over gold rays on the end wall, CINÉMA
// in cream letters down a wine-red blade with a fan on top, a brick hall with cream piers under zinc, a slate mansard on the stage house.
{
const LX0=3, LX1=11, LZ0=-13, LZ1=13, LH=12.6;               // front hall
const TZ0=-5.2, TZ1=5.2, TH=18.6, TX=LX1+.6;                 // raised middle bay
const AX0=-13, AX1=LX0, AZ0=-12, AZ1=12, AH=14.6, AR=4.4;    // auditorium
const FX0=-18.5, FX1=AX0, FZ0=-9.5, FZ1=9.5, FH=22.4;        // stage house
const MY0=4.4, MY1=6.9, MTIP=15.0, MW=5.6;                  // canopy: underside, top, tip x, half width
const BX0=LX1+.4, BX1=LX1+3.7, BZ=.45, BY0=MY1+.2, BY1=29.6; // blade sign
const KX0=12.0, KX1=13.9, KZ=1.0, KH=3.0;                   // ticket kiosk
const FY0=LH+.1, FY1=LH+2.9, PW=1.1;                         // stepped parapet: foot, crest beside the middle bay, thickness
const WT=[[230,218,190],[221,208,179],[237,226,201],[213,200,171]], SIL=[[198,114,78],[186,102,68],[208,126,90],[174,92,60]];   // cream stone, northern brick
const SHELL=[[128,137,144],[118,128,135],[138,147,153],[110,120,127]], STEEL=[[176,184,188],[164,172,177]], WINE=[116,34,42], GOLD=[224,184,92], LET=[250,240,214], WHITE=[236,226,202], IRON=[60,64,68], GR=[[128,104,88],[118,94,79],[138,113,96]];
const BUL=[255,236,180], BULD=[128,120,104], LT=[255,226,160];
const CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C,set)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; if(set){ set(a); set(b); } });
const STAGE=C=>({x0:FX0,x1:FX1,z0:FZ0,z1:FZ1,y:FH-3,h:3.4,run:.7,over:.35,kind:'skirt',mat:'slate',s:.9});   // stage house roof
// ---------- Deco panels: a colour for every small stone, u 0..1 left to right on screen, v 0..1 up ----------
const SUN=[[232,184,78],[222,170,64]], CRIM=[[128,38,46],[114,32,40]], IVORY=[[246,236,210],[236,224,196]], DARK=[[52,44,46],[62,50,50]], BUFF=[[214,186,140],[204,174,128]], TEAL=[[52,104,92],[44,92,82]];
const reelPanel=(x,y,W,Ht)=>{ // the hall's end wall: a film reel over rising rays, a strip of film along the foot
  if(y<1.5){ const e=(x%1.1)/1.1; return y<.32||y>1.18?(e>.3&&e<.7?IVORY:DARK):(e<.12?DARK:BUFF); } const cx=W/2,cy=Ht-3.3,d=Math.hypot(x-cx,y-cy);
  if(d<2.5){ if(d>2.1) return DARK; if(d<.42) return DARK; for(let k=0;k<5;k++){ const a=k*2*Math.PI/5+.3; if(Math.hypot(x-cx-Math.cos(a)*1.25,y-cy-Math.sin(a)*1.25)<.56) return DARK; } return IVORY; } if(d<2.9) return SUN;
  const a=Math.atan2(y-1.5,x-cx),k=Math.floor(a/(Math.PI/13)); return k%2?CRIM:(k%4?BUFF:SUN); };
const sunPanel=(x,y,W,Ht)=>{ // the middle bay: a sunburst behind the blade, framed by steps
  const px=Math.abs(x-W/2),d=Math.hypot(px,y); if(y>Ht-.8||px>W/2-.75) return (Math.floor(x/.74)+Math.floor(y/.74))%2?SUN:CRIM; if(d<2.6) return SUN; if(d<3.0) return DARK; const k=Math.floor(Math.atan2(y,px)/(Math.PI/20)); return k%2?IVORY:(k%4?CRIM:BUFF); };
const POST=[ // hand-painted posters, 10 × 12 dabs
  {n:'LUNE',p:{b:[44,40,58],w:[238,234,220],r:[204,46,36],y:[240,180,60],s:[120,150,150]},g:['bbbbbbwbbb','bwbbbbbbbb','bbbbwwbbsb','bbbbwwbbbb','bbbwwwwbbb','bbbwsswbbb','bbbwwwwbbw','bsbwwwwbbb','bbrwwwwrbb','brrwwwwrrb','bbbbyybbbb','bbbbyybbbb']},
  {n:'LA MER',p:{o:[232,140,56],y:[246,206,110],k:[52,40,44],w:[240,234,216],t:[32,110,124],u:[60,150,156]},g:['oooooooooo','ooooowoooo','oyyoowwooo','oyyowwwwoo','oooowwwwoo','ooowwwwwwo','ooooookooo','okkkkkkkko','tokkkkkkto','ttutttuttt','tuttuuttut','tttuttttut']},
  {n:'AMOUR',p:{g:[226,206,130],s:[206,150,112],h:[72,46,34],b:[54,60,58],r:[176,46,48],k:[120,40,34]},g:['gggggggggg','gghhggkkgg','ghhhhkkkkg','ghsshkssgg','ggssggssgg','ggssggssgg','gbbbbrrrrg','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr','bbbbbrrrrr']},
  {n:'PARIS',p:{v:[70,44,104],m:[244,232,180],k:[30,26,44],w:[240,196,84],q:[104,70,140]},g:['vvvvvvvvvv','vvvvvvmmvv','vvvvvmmmmv','vqvvvmmmmv','vvvvvvmmvv','vvvkvvvvvv','vvkkkvvvkk','kvkwkvvkkk','kkkkkkvkwk','kwkkwkkkkk','kkkwkkkwkk','kkkkkkkkkk']}];

const tools=H=>{ const {m,R,PI,THREE,bb,bg,at,cy,GEO,add,shade,pick,mesh,face,block,bx,skin,glaze,trim,flat,stairs}=H, C=window.FR(H), flip=C.flip, L=[],Q=[];
  const X=face('x',LX1),XT=face('x',TX),Z=face('z',LZ1),N=flip(face('z',LZ0)), WINGS=[[LZ0,TZ0],[TZ1,LZ1]], slabs={tw:1.9,th:1.45,cols:WT};
  const dirOf=F=>(F.ax==='x'?-1:1)*(F.sg===-1?-1:1);
  const mosaic=(F,s0,s1,y0,y1,fn,{top=null,k=1,t=.37}={})=>{ const G=[],nx=Math.round((s1-s0)/t),ny=Math.round((y1-y0)/t),w=(s1-s0)/nx,h=(y1-y0)/ny,dr=dirOf(F); F.bx(s0,s1,y0,top?Math.max(y0+.1,Math.min(top(s0),top(s1))-.4):y1,-.2,.04,m.black); for(let i=0;i<nx;i++) for(let j=0;j<ny;j++){ const c=(i+.5)*w,y=(j+.5)*h; if(top&&y0+y>top(s0+c)) continue; F.bb(G,s0+i*w+.025,s0+(i+1)*w-.025,y0+j*h+.025,y0+(j+1)*h-.025,.03,.12+R()*.04,C.K(shade(pick(fn(dr>0?c:s1-s0-c,y,s1-s0,y1-y0)),.2),k)); } mesh(G,m.sign); };
  const frame=(F,a,b,c,d,t=.26,k=.3,q=WHITE)=>[[a-t,b+t,d,d+t],[a-t,b+t,c-t,c],[a-t,a,c,d],[b,b+t,c,d]].forEach(r=>F.bb(L,...r,0,k,shade(q,.05)));
  const poster=(F,s,k,{y=.8}={})=>{ const P=POST[k%4],w=2.9,h=3.5,dr=dirOf(F); frame(F,s-w/2,s+w/2,y,y+h+.85,.16,.3,[196,186,160]); F.bb(L,s-w/2,s+w/2,y,y+.85,0,.2,WHITE); C.letters(Q,F,s,y+.43,P.n,.5,WINE,{d0:.2,d1:.27}); P.g.forEach((r,j)=>[...r].forEach((ch,i)=>{ const c=s+dr*((i+.5)/10-.5)*w; F.bb(Q,c-w/20+.008,c+w/20-.008,y+.85+h*(11-j)/12+.008,y+.85+h*(12-j)/12,.05,.2,shade(P.p[ch],.12)); })); F.bb(Q,s-w/2,s+w/2,y+h+1.05,y+h+1.13,.35,.5,LT); };
  const fins=(F,a,b,y0,y1,n,d=.5)=>{ for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n; for(let k=0;k<3;k++) F.bb(L,s-.12,s+.12,y0+(y1-y0)*k/3+.01,y0+(y1-y0)*(k+1)/3-.01,0,d,shade(WT[i%2],.05)); } };
  // stepped parapet over one wing, rising toward the middle bay, with a flat zinc roof behind. part = share built (outer steps first)
  const folds=(a,b,{part=1,cols=WT,frameOnly=0}={})=>{ const G=[],dir=a<0?1:-1,out=a<0?a:b,len=b-a,h=[.75,1.55,FY1-FY0],P=()=>shade(pick(H.PRIMER),.1); h.slice(0,part<1?1:3).forEach((hh,i)=>{ const z0=out+dir*len*[0,.3,.62][i],z1=out+dir*len*[.3,.62,1][i],s0=Math.min(z0,z1),s1=Math.max(z0,z1),x0=LX1-PW,y0=FY0-.1,y1=FY0+hh;
      if(frameOnly){ [s0+.15,s1-.15].forEach(z=>bb(L,LX1-.5,LX1-.25,LH-.2,y1,z-.12,z+.12,P())); bb(L,LX1-.5,LX1-.25,y1-.2,y1,s0,s1,P()); return; }
      block(x0,LX1,s0,s1,y0,y1,m.slab); C.wall(X,s0,s1,y0,y1,'white',{...slabs,th:1}); C.wall(flip(face('x',x0)),s0,s1,y0,y1,'white',{...slabs,th:1}); [face('z',s1),flip(face('z',s0))].forEach(F=>C.wall(F,x0,LX1,y0,y1,'white',{...slabs,th:1})); const n=Math.max(1,Math.round((s1-s0)/1.2)); for(let k=0;k<n;k++) bb(L,x0-.12,LX1+.3,y1,y1+.22,s0+(s1-s0)*k/n+.01,s0+(s1-s0)*(k+1)/n-.01,shade(WHITE,.05)); [-.36,0,.36].forEach((o,k)=>X.bb(L,(s0+s1)/2+o-.1,(s0+s1)/2+o+.1,y0+.15,y1+.2-Math.abs(o)*.6,0,.34,shade(k===1?GOLD:WINE,.06))); });
    if(frameOnly){ for(let k=0;k<=4;k++) bb(L,LX0,LX1,LH-.1,LH+.1,a+len*k/4-.1,a+len*k/4+.1,P()); return; }
    const nx=6,nz=Math.round(len/1.3); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) if(part>=1||(j+.5)/nz<part) G.push([at(GEO((LX1-PW-LX0)/nx-.05,.1,len/nz-.05),LX0+(LX1-PW-LX0)*(i+.5)/nx,FY0+.1,a+len*(j+.5)/nz),shade(pick(SHELL),.1)]); mesh(G); if(part>=1) H.unit((LX0+LX1)/2-1,FY0+.12,(a+b)/2,2.4,1.1,2.4,1); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };

  // front hall: glazed foyer between fluted piers, posters below, sunburst bay in the middle, film reel on the end wall
  const hall=({glass=1,art=1,roofs=1,upto=TH,part=1}={})=>{ block(LX0,LX1,LZ0,LZ1,0,LH,m.slab); block(LX0,TX,TZ0,TZ1,0,upto,m.slab);
    WINGS.forEach(([a,b],i)=>{ C.rustic(X,a,b,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(X,a+.02,b-.02,.7,5.5,'white',{...slabs}); C.wall(X,a+.02,b-.02,LH-1.5,LH-.02,'white',{...slabs,th:1.5}); X.bx(a,b,5.5,LH-1.5,-.1,.03,m.black); if(glass){ glaze(X,a+.2,b-.2,5.6,LH-1.6,6,3,{warm:.34,fr:0}); [0,2,4,6].forEach(k=>{ const c=a+.5+(b-a-1)*k/6; X.bb(L,c-.42,c+.42,5.3,LH-1.3,0,.45,shade(WT[k%4],.05)); [-.2,.2].forEach(o=>X.bb(L,c+o-.09,c+o+.09,5.4,LH-1.4,.45,.62,shade(WT[2],.04))); }); } X.bb(L,a,b,5.2,5.55,0,.62,WHITE); X.bb(L,a,b,LH-1.55,LH-1.2,0,.62,WHITE);
      if(art){ const c=(a+b)/2; [c-1.85,c+1.85].forEach((s,k)=>poster(X,s,i*2+k,{y:.55})); } });
    C.rustic(Z,LX0,LX1,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(Z,LX0,LX1,.7,LH-.02,'white',{...slabs,holes:[[LX0+.7,LX1-.7,1.2,LH-1.3]]}); if(art) mosaic(Z,LX0+.7,LX1-.7,1.2,LH-1.3,reelPanel); frame(Z,LX0+.7,LX1-.7,1.2,LH-1.3);
    C.rustic(N,LX0,LX1,0,.7,{cols:GR,h:.7,len:1.6,d1:.24}); C.wall(N,LX0,LX1,.7,LH-.02,'white',{...slabs,holes:[[LX0+1,LX1-1,5.5,LH-1.5]]}); if(glass){ glaze(N,LX0+1,LX1-1,5.5,LH-1.5,4,3,{warm:.2,fr:0}); fins(N,LX0+1,LX1-1,5.3,LH-1.3,4,.4); }
    // middle bay
    C.wall(XT,TZ0,TZ1,3.6,upto-.02,'white',{...slabs,holes:[[TZ0+.5,TZ1-.5,7.3,TH-1.0]]}); if(art&&upto>=TH) mosaic(XT,TZ0+.5,TZ1-.5,7.3,TH-1.0,sunPanel); frame(XT,TZ0+.5,TZ1-.5,7.3,TH-1.0,.3,.34); XT.bx(TZ0,TZ1,0,3.6,-.1,.02,m.black); if(glass) glaze(XT,TZ0+.5,TZ1-.5,.1,3.5,8,2,{warm:.5,fr:0}); XT.bb(L,TZ0,TZ1,3.5,3.8,0,.3,WHITE);
    [face('z',TZ1),flip(face('z',TZ0))].forEach(F=>C.wall(F,LX0,TX,LH,upto-.02,'white',slabs)); C.wall(flip(face('x',LX0)),TZ0,TZ1,AH,upto-.02,'white',slabs);
    if(roofs){ WINGS.forEach(([a,b])=>{ trim(X,a+.1,b-.1,LH-.75,.42); bx(LX0,LX1+.1,LH-.05,LH+.12,a,b,m.deck); folds(a,b,{part}); }); trim(Z,LX0+.2,LX1-.1,LH-.75,.42);
      if(upto>=TH&&part>=1){ // stepped crown with a fan of fins over the sunburst
        const step=(x0,x1,w,y0,y1)=>{ block(x0,x1,-w,w,y0,y1,m.slab); [face('x',x1),flip(face('x',x0))].forEach(F=>C.wall(F,-w,w,y0,y1,'white',{...slabs,th:1})); [face('z',w),flip(face('z',-w))].forEach(F=>C.wall(F,x0,x1,y0,y1,'white',{...slabs,th:1})); const n=Math.round(w*1.5),k=Math.round((x1-x0)/1.4); for(let i=0;i<n;i++) for(let j=0;j<k;j++) bb(L,x0-.15+(x1-x0+.4)*j/k+.01,x0-.15+(x1-x0+.4)*(j+1)/k-.01,y1,y1+.2,-w-.12+(2*w+.24)*i/n+.01,-w-.12+(2*w+.24)*(i+1)/n-.01,shade(pick(WT),.06)); };
        trim(XT,TZ0+.2,TZ1-.2,TH-.55,.42); step(LX0,TX,TZ1,TH-.1,TH+.25); step(LX0+1,TX-.4,3.9,TH+.45,TH+1.7); step(LX0+2,TX-.9,2.6,TH+1.9,TH+2.9); const F=face('x',TX-.4); [-3.2,-2.7,-2.2,2.2,2.7,3.2].forEach(o=>F.bb(L,o-.13,o+.13,TH+.5,TH+2.0,0,.34,shade(Math.abs(o)===2.7?GOLD:WINE,.06))); } } };

  // canopy: thin white slabs with the name on a lit board and running bulbs
  const canopy=({boards=1,lit=1,words=1}={})=>{ const xw=TX,fx=MTIP; [[fx,0,PI/2,MW*2,'CE SOIR',1.4],[(xw+fx)/2,MW,0,fx-xw,'FILMS',.8],[(xw+fx)/2,-MW,PI,fx-xw,'FILMS',.8]].forEach(([x,z,ry,l,word,size])=>{ const F=face('z',0),A=[],B=[],put=g=>{ g.position.set(x,0,z); g.rotation.y=ry; }; F.bb(A,-l/2,l/2,MY0,MY1,-.5,0,[70,74,80]);
      if(boards){ [[MY1-.3,MY1],[MY0,MY0+.3]].forEach(([p,r])=>F.bb(A,-l/2-.15,l/2+.15,p,r,0,.34,shade(WHITE,.04))); const n=Math.round(l/1.15); for(let i=0;i<n;i++) F.bb(B,-l/2+l*i/n+.02,-l/2+l*(i+1)/n-.02,MY0+.32,MY1-.32,0,.1,shade([250,244,224],.05));
        if(lit){ const S=CHASE(); let k=0; for(let s=-l/2+.2;s<l/2-.1;s+=.42,k++) [[S.on,BUL],[S.off,BULD]].forEach(([T,q])=>[[MY1-.24,MY1-.06],[MY0+.06,MY0+.24]].forEach(([p,r])=>F.bb(T[k%3],s-.09,s+.09,p,r,.34,.46,q))); chaseMesh(H,S,put); }
        if(words) C.letters(B,F,0,(MY0+MY1)/2,word,size,WINE,{d0:.1,d1:.3,weight:.2}); }
      if(A.length) put(mesh(A)); if(B.length) put(mesh(B,m.sign)); });
    for(let x=xw;x<fx-.05;x+=.85){ const e=Math.min(fx,x+.85); for(let i=0;i<6;i++){ const z=-MW+.1+i*(2*MW-.2)/6; L.push([at(GEO(e-x-.04,.2,(2*MW-.2)/6-.04),(x+e)/2,MY1-.1,z+(MW-.1)/6),shade(pick(boards?WT:H.PRIMER),.08)]); } L.push([at(GEO(e-x-.04,.18,2*MW-.3),(x+e)/2,MY0+.09,0),[226,224,214]]); if(lit) Q.push([at(GEO(.3,.06,2*MW-1),(x+e)/2,MY0-.02,0),[255,244,214]]); }
    [-MW+.9,MW-.9].forEach(z=>{ L.push([bg([14.0,0,z],[14.0,MY0+.1,z],.16,.16,10),WHITE]); }); };

  // wine-red blade with CINÉMA, bulbs on its edge and a gold fan above
  const fin=({upto=1,skinOn=1,words=1,lit=1,top=1}={})=>{ const T=[],y1=BY0+(BY1-BY0)*upto; bb(L,BX0,BX0+.3,BY0,y1,-BZ-.1,BZ+.1,IRON);
    if(!skinOn){ const P=()=>shade(pick(H.PRIMER),.15); for(let y=BY0;y<y1;y+=1.3) [-1,1].forEach(s=>{ bb(L,BX0,BX1,y,y+.13,s*BZ-.07,s*BZ+.07,P()); L.push([bg([BX0+.2,y,s*BZ],[BX1,Math.min(y1,y+1.3),s*BZ],.06,.06,4),P()]); }); [-1,1].forEach(s=>bb(L,BX1-.16,BX1,BY0,y1,s*BZ-.08,s*BZ+.08,P())); return; }
    for(let y=BY0;y<y1-.05;y+=1.15) for(let i=0;i<2;i++){ const w=(BX1-BX0-.3)/2,a=BX0+.3+i*w; bb(L,a+.02,a+w-.02,y+.02,Math.min(y1,y+1.15)-.02,-BZ,BZ,shade(WINE,.07)); } bb(L,BX1,BX1+.22,BY0,y1,-BZ-.08,BZ+.08,WHITE);
    if(lit){ const S=CHASE(); let k=0; for(let y=BY0+.3;y<y1-.3;y+=.5,k++) [[S.on,BUL],[S.off,BULD]].forEach(([O,q])=>O[(300-k)%3].push([at(GEO(.16,.16,.16),BX1+.28,y,0),q])); chaseMesh(H,S); }
    [face('z',BZ),flip(face('z',-BZ))].forEach(F=>{ for(let y=BY0;y<y1-.05;y+=1.15) for(let i=0;i<2;i++){ const w=(BX1-BX0-.3)/2,a=BX0+.3+i*w; F.bb(Q,a+.05,a+w-.05,y+.05,Math.min(y1,y+1.15)-.05,-.1,.05,shade([126,34,44],.08)); } });
    if(words) [face('z',BZ),flip(face('z',-BZ))].forEach(F=>[...'CINÉMA'].forEach((ch,i)=>C.letters(Q,F,(BX0+.3+BX1)/2,BY1-2.95-i*3.5,ch,2.2,LET,{d0:.05,d1:.26,weight:.2})));
    if(top){ bb(L,BX0-.05,BX1+.35,BY1,BY1+.35,-BZ-.2,BZ+.2,WHITE); bb(T,BX0+.05,BX1+.25,BY1-.95,BY1-.35,-BZ-.09,BZ+.09,[1,1,1]); mesh(T.map(e=>e[0]),m.team); const c=(BX0+BX1)/2; [[1.5,.9],[1.05,.8],[.6,.7]].reduce((y,[w,h],i)=>{ bb(L,c-w,c+w,y,y+h,-BZ+.05*i,BZ-.05*i,shade(i===1?WINE:WHITE,.05)); return y+h; },BY1+.35); for(let i=0;i<7;i++){ const t=(i-3)*.36,g=GEO(.24,2.3-Math.abs(i-3)*.16,.3); g.translate(0,1.25,0); g.rotateZ(t); g.translate(c,BY1+2.3,0); Q.push([g,i%2?LET:GOLD]); } } };

  // auditorium under a ribbed shell, and the stage house
  const shell=({part=1,ribs=0}={})=>{ const hw=(AZ1-AZ0)/2+.45,n=16,nx=11,x0=AX0-.4,x1=AX1+.05,G=[],P=i=>{ const t=PI*i/n; return [-Math.cos(t)*hw,AH+Math.sin(t)*AR]; }; if(!ribs) H.vault(AX0,AX1-.1,AZ0,AZ1,AH-.14,AR-.1,'x',m.slab,{n:14,ov:.3});
    for(let k=0;k<nx;k++) for(let i=0;i<n;i++){ if(ribs||k/nx>=part) continue; const [z0,y0]=P(i),[z1,y1]=P(i+1),l=Math.hypot(z1-z0,y1-y0); G.push([at(GEO((x1-x0)/nx-.05,.16,l-.03),x0+(x1-x0)*(k+.5)/nx,(y0+y1)/2+.1,(z0+z1)/2,-Math.atan2(y1-y0,z1-z0),0,0),shade(pick(SHELL),.1)]); }
    if(G.length) mesh(G); for(let k=0;k<=nx;k++){ if(ribs&&k%2) continue; for(let i=0;i<n;i++){ const [z0,y0]=P(i),[z1,y1]=P(i+1),x=Math.min(x1-.1,x0+(x1-x0)*k/nx); L.push([bg([x,y0+.18,z0],[x,y1+.18,z1],.12,.12,4),ribs?shade(pick(H.PRIMER),.12):shade(WT[3],.06)]); } } [0,n].forEach(i=>{ const [z,y]=P(i); for(let k=0;k<8;k++) bb(L,x0+(x1-x0)*k/8+.01,x0+(x1-x0)*(k+1)/8-.01,y-.3,y+.2,z-.25,z+.25,ribs?shade(pick(H.PRIMER),.1):shade(WHITE,.05)); }); };
  const back=({upto=1,doors=1,roof=1,fh=FH}={})=>{ const h=AH*upto, AZf=face('z',AZ1),AN=flip(face('z',AZ0)),AB=flip(face('x',AX0)),AX=face('x',AX1), sb={cols:SIL,len:1.3,h:.62,bands:[2.4,4.9,7.4,9.9]}, ex=[-9.6,-2.2], hz=doors?ex.map(s=>[s-.8,s+.8,0,2.6]):[]; block(AX0,AX1,AZ0,AZ1,0,h,m.slab);
    [AZf,AN].forEach(F=>{ C.brick(F,AX0,AX1,.05,h-1.9,{...sb,holes:hz}); C.wall(F,AX0,AX1,h-1.9,h-.02,'white',slabs); F.bb(L,AX0,AX1,h-2.05,h-1.8,0,.4,WHITE); fins(F,AX0+.4,AX1-.4,0,h-.1,5,.55);
      // gold and wine-red chevrons in the fields between the fins
      const G=[],w=(AX1-AX0-.8)/5; for(let i=0;i<5;i++) for(let a=0;a<4;a++) for(let j=0;j<3;j++){ const s=AX0+.4+i*w+.42+a*(w-.84)/4; F.bb(G,s+.03,s+(w-.84)/4-.03,h-4.2+j*.62+.02,h-4.2+(j+1)*.62-.02,.05,.2,shade(pick(j===(a%2?0:1)?CRIM:j===(a%2?1:2)?BUFF:IVORY),.1)); } mesh(G,m.sign); trim(F,AX0+.5,AX1-.5,h-1.1,.42); });
    if(roof){ const hw=(AZ1-AZ0)/2+.4,top=s=>AH+AR*Math.sqrt(Math.max(0,1-(s/hw)**2))-.12; C.wall(AX,AZ0,AZ1,LH-.5,AH+AR,'white',{...slabs,top}); C.wall(AB,AZ0,AZ1,.05,AH+AR,'white',{...slabs,top}); shell(); [-9,-4].forEach(x=>{ add(cy(.7,.8,1.2,12),m.plateG,x,AH+AR+.5,0); add(cy(1.0,.7,.4,12),m.steel,x,AH+AR+1.3,0); }); }
    if(doors) ex.forEach(s=>[AZf,AN].forEach(F=>{ C.doors(F,s,1.4,2.4,{q:WINE,n:2,glassy:0}); for(let k=0;k<2;k++) F.bb(L,s-1.3+k*1.3,s-.02+k*1.3,2.85,3.1,0,1.5,shade(WHITE,.05)); stairs(F,s-.9,s+.9,0,2,.2,.45,[176,174,168]); F.bb(Q,s-.25,s+.25,3.2,3.45,.05,.35,[120,230,140]); }));
    block(FX0,FX1,FZ0,FZ1,0,fh-3,m.slab); const FZ=face('z',FZ1),FN2=flip(face('z',FZ0)),FB=flip(face('x',FX0)),FXf=face('x',FX1); [[FZ,FX0,FX1,.05,[[-17.4,-15.0,0,3.6]]],[FN2,FX0,FX1,.05,[]],[FB,FZ0,FZ1,.05,[]],[FXf,FZ0,FZ1,AH-.3,[]]].forEach(([F,a,b,y,holes])=>{ C.brick(F,a,b,y,fh-4,{...sb,bands:[2.4,7.4,12.4,17],holes}); C.wall(F,a,b,fh-4,fh-3.02,'white',slabs); C.stringcourse(F,a,b,fh-4,{h:.3,d:.3}); if(F!==FXf) C.chaine(F,[a+.55,b-.55],y+.1,fh-4.2,{w:1.0}); });
    if(doors) H.bigdoor(FZ,-17.4,-15.0,3.6,[52,92,74]);
    if(fh>=FH){ const RS=STAGE(C),y=C.seamroof(RS).top; C.oeil(RS,'z+',(FX0+FX1)/2,{t:.3,w:1.3,h:1.7}); [-5.5,0,5.5].forEach(z=>C.lucarne(RS,'x+',z,{w:1.5,h:2.0,top:'round'})); C.cheminee(FX0+1.6,-5,y-1,y+2.4,{w:.9,d:2.2,cols:C.NBRICK}); const D=[]; for(let x=FX0+.8;x<FX1-1.4;x+=1.3) for(let z=FZ0+.8;z<FZ1-1.4;z+=1.5) D.push([at(GEO(1.24,.08,1.42),x+.72,y+.04,z+.72),shade(pick([[98,102,106],[88,92,97],[106,110,114]]),.1)]); mesh(D); [-6,0,6].forEach(z=>{ bb(L,-17.0,-15.4,y,y+1.2,z-.8,z+.8,shade(pick(WT),.06)); bb(L,-17.15,-15.25,y+1.2,y+1.4,z-.95,z+.95,[96,102,108]); });
      for(let k=0;k<3;k++){ const y=4.6+k*5.2; FZ.bb(L,FX0+.2,FX1-.2,y-.14,y,.1,1.4,IRON); FZ.bb(L,FX0+.2,FX1-.2,y+1.0,y+1.08,1.32,1.4,IRON); for(let s=FX0+.3;s<FX1-.2;s+=.5) FZ.bb(L,s-.03,s+.03,y,y+1.05,1.33,1.38,IRON); FZ.bar(L,[FX0+.4,y-.1],[FX1-.4,y+5.0],.16,.2,IRON); } } };
  // the fallen top of the fin, face up on the ground, foot at x,z and running to -Z
  const fallen=(x,z,letters,k=.8)=>{ const F=face('z',0),A=[],B=[],n=letters.length*4,h=letters.length*3.5+1; for(let i=0;i<n;i++) for(let j=0;j<2;j++) F.bb(A,-1.5+j*1.5+.02,-.02+j*1.5,h*i/n+.03,h*(i+1)/n-.03,-.8,0,C.K(shade([126,34,44],.16),k)); F.bb(A,1.5,1.72,.4,h,-.85,.06,C.K(WHITE,.7)); F.bb(A,-1.55,1.75,h,h+.3,-.9,.1,C.K(WHITE,k)); [...letters].reverse().forEach((ch,i)=>C.letters(B,F,0,2.2+i*3.5,ch,2.4,C.K(LET,.8),{d0:0,d1:.16,weight:.2})); [[A,m.any],[B,m.any]].forEach(([l,mt])=>{ const g=mesh(l,mt); g.rotation.set(-PI/2,0,0); g.position.set(x,.95,z); }); };
  return {C,L,Q,X,XT,Z,N,WINGS,mosaic,folds,flush,hall,canopy,fin,back,shell,fallen,frame,slabs}; };

registerBuilding({ id:'fr-shop-cinema', name:'French Cinema', role:'Storefront · 4 × 4 tiles', dist:86, ty:12.5, seed:1141,
// the bulbs on the canopy and the fin run: one in three goes dark, stepping along the row
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const {m,face,bx,bb,shade,glaze,stairs}=H, T=tools(H), {C,L}=T; T.back(); T.hall(); T.canopy(); T.fin();
  { bx(KX0,KX1,0,KH,-KZ,KZ,m.black); const X=face('x',KX1),Z=face('z',KZ),N=C.flip(face('z',-KZ)); [X,Z,N].forEach(F=>{ const [a,b]=F===X?[-KZ,KZ]:[KX0,KX1]; F.bb(L,a,b,0,1.1,0,.12,shade(WINE,.05)); glaze(F,a+.1,b-.1,1.2,2.5,2,1,{warm:.5,fr:0}); F.bb(L,a,b,2.5,KH,0,.14,WHITE); }); bb(L,KX0-.2,KX1+.2,KH,KH+.25,-KZ-.2,KZ+.2,WHITE); }
  for(let i=0;i<6;i++) bb(L,LX1,MTIP-.4,0,.12,-MW+.5+i*1.7+.02,-MW+.5+(i+1)*1.7-.02,shade([180,176,168],.08)); stairs(face('x',TX),TZ0+.6,TZ1-.6,0,1,.12,.5,[190,186,178]);
  T.flush();
},

// 1: slab, first steel, pale brick started, stone slabs and the canopy steel on site
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,PRIMER,face}=H, T=tools(H), {C,L}=T;
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FH,{nx:2,nz:4,floors:4,upto:.14}); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH,{nx:4,nz:4,floors:3,upto:.2});
  const o={cols:SIL,len:1.3,h:.62}; C.brick(C.flip(face('z',AZ0)),AX0,AX1,.5,2.4,o); C.brick(C.flip(face('x',FX0)),FZ0,FZ1,.5,1.8,o); C.brick(face('z',AZ1),AX0,-6,.5,1.8,o);
  for(let i=0;i<4;i++){ const x=5+(i%2)*2.4,z=i>1?8:-9; bb(L,x-.8,x+.8,.5,.65,z-.8,z+.8,C.WOOD[1]); for(let j=0;j<6;j++) bb(L,x-.75,x+.75,.65+j*.22,.84+j*.22,z-.75,z+.75,shade(pick(i%2?SIL:WT),.08)); }
  for(let j=0;j<3;j++) bb(L,4.4,10.6,.5+j*.3,.78+j*.3,-1.2+j*.05,1.2,shade(pick(PRIMER),.2)); T.flush(); siteboard(LX1+1.2,9.0,0);
},

// 2: all frames up with the shell ribs and the mansard's rafters, brick rising, scaffold on the foyer
build2(H){
  const {m,block,steelframe,siteboard,scaffold,face}=H, T=tools(H), {C}=T;
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FH-3,{nx:2,nz:4,floors:4}); steelframe(AX0+.3,AX1,AZ0+.3,AZ1-.3,AH,{nx:4,nz:4,floors:2}); steelframe(LX0,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:2,nz:5,floors:2}); steelframe(LX0,LX1+.3,TZ0,TZ1,TH,{nx:2,nz:2,floors:4,brace:0});
  C.roofframe(STAGE(C)); T.shell({ribs:1}); T.WINGS.forEach(([a,b])=>T.folds(a,b,{frameOnly:1})); T.fin({upto:.3,skinOn:0});
  const o={cols:SIL,len:1.3,h:.62}; C.brick(C.flip(face('z',AZ0)),AX0,AX1,.5,7.4,o); C.brick(face('z',AZ1),AX0,AX1,.5,4.6,o); C.brick(C.flip(face('x',FX0)),FZ0,FZ1,.5,9,o); C.brick(face('z',FZ1),FX0,FX1,.5,6,o);
  T.flush(); scaffold(face('x',LX1+.3),LZ0+.4,LZ1-.4,LH-1.5); siteboard(LX1+2.4,-9.5,0);
},

// 3: closed in; no glass, panels or letters yet, parapets half up, the fin a lattice
build3(H){
  const {scaffold,siteboard,face}=H, T=tools(H);
  T.back(); T.hall({glass:0,art:0,part:.5}); T.canopy({boards:0,lit:0,words:0}); T.fin({upto:.6,skinOn:0}); T.mosaic(T.Z,LX0+.7,LX1-.7,1.2,LH-1.3,reelPanel,{top:s=>5.8+Math.sin(s)*.5}); T.flush();
  scaffold(face('x',LX1+.6),LZ0+.4,-5.6,LH-1.8); scaffold(face('z',LZ1),LX0,LX1,LH-1.5); siteboard(LX1+3.0,-10.4,0);
},

// 1: gutted: shell burnt to its ribs, stone front sooty, half the reel panel still on the wall, the fin down with two letters showing
destroyed1(H){
  const {m,face,rubble,scorch,bb,bg,at,GEO,shade,pick,PI,trim}=H, T=tools(H), {C,L}=T, F=face, sil={cols:C.burn(SIL)}, wt={kind:WT,rough:1.4,keep:.72}, flip=C.flip;
  scorch(FX0,MTIP,AZ0-1,AZ1+1); H.block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,0,.5,m.dark);
  C.brokenwall(F('z',AZ1),AX0,AX1,s=>AH-3-Math.abs(Math.sin(s*.4))*6-(s>-6&&s<-1?4:0),{cols:C.burn(SIL)}); C.brokenwall(flip(F('z',AZ0)),AX0,AX1,s=>AH-2-Math.abs(Math.sin(s*.3))*5,sil); C.brokenwall(flip(F('x',AX0)),AZ0,AZ1,s=>AH-4,sil);
  C.brokenwall(F('z',FZ1),FX0,FX1,s=>FH-5-(s+16)*1.2,sil); C.brokenwall(flip(F('z',FZ0)),FX0,FX1,s=>FH-3,sil); C.brokenwall(flip(F('x',FX0)),FZ0,FZ1,s=>FH-2-Math.abs(s)*.6,sil); C.brokenwall(F('x',FX1),FZ0,FZ1,s=>FH-8,sil);
  C.brokenwall(T.X,LZ0,TZ0,s=>LH-3-Math.abs(s+9)*.9,wt); C.brokenwall(T.X,TZ1,LZ1,s=>s>9?4.2:LH-4.5,wt); C.brokenwall(T.N,LX0,LX1,s=>LH-2.4,wt); const mt=s=>s>-2&&s<2.4?7.6:TH-4-Math.abs(s)*.8; C.brokenwall(T.XT,TZ0,TZ1,mt,{...wt,holes:[[TZ0,TZ1,0,3.6]]});
  T.mosaic(F('x',TX+.24),TZ0+.5,TZ1-.5,7.3,TH-1,sunPanel,{top:s=>mt(s)-1.2+Math.sin(s*3)*.5,k:.8}); const zt=s=>9.6-Math.abs(s-5)*.7; C.brokenwall(T.Z,LX0,LX1,zt,wt); T.mosaic(F('z',LZ1+.24),LX0+.7,LX1-.7,1.2,LH-1.3,reelPanel,{top:s=>zt(s)-.9+Math.sin(s*2.6)*.6,k:.8});
  [6,8.6,11.2].forEach(s=>{ T.X.bb(L,s-.14,s+.14,3.4,LH-4+Math.sin(s)*1.4,0,.5,shade([150,146,136],.15)); }); [-11.6,-9.1,-6.6].forEach(s=>T.X.bb(L,s-.14,s+.14,5,LH-2.6+Math.sin(s),0,.5,shade([150,146,136],.15))); trim(F('z',FZ1),FX0+.4,-16.4,FH-8.4,.3); C.tilefall(FX0+1,-6,-9,9,26,'slate',3); C.brokenroof({...STAGE(C),x0:FX0+.8,y:FH-8,keep:.4,drop:8});
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,3.2,170,{ember:.08}); rubble(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,2.6,90,{ember:.06}); rubble(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,3.0,80);
  [[-11.4,14],[-7.6,9],[-3.8,14],[-.6,5]].forEach(([x,n])=>{ const hw=(AZ1-AZ0)/2-.2; let p=null; for(let i=0;i<=n;i++){ const t=PI*i/14,q=[x,AH-2.2+(AR+2.2)*Math.sin(t),-Math.cos(t)*hw]; if(p) L.push([bg(p,q,.16,.16,4),[64,58,54]],[bg([p[0],p[1]-.7,p[2]],[q[0],q[1]-.7,q[2]],.1,.1,4),[70,62,56]]); p=q; } });
  // roof slabs slumped over the wing, canopy hanging, fin snapped
  [[6.2,8.6,.35,.5],[8.8,7.4,-.3,.62],[11.2,6.0,.4,.75]].forEach(([z,y,a,b])=>{ for(let k=0;k<4;k++) L.push([at(GEO(1.7,.26,2.3),4.6+k*1.75,y-k*.9,z,a,0,-b),C.K(shade(pick(WT),.16),.62)]); });
  for(let k=0;k<5;k++) L.push([at(GEO(1.3,2.3,.4),11.7+k*.55,4.7-k*.8,-1.2-k*.95,0,.95,-.62),C.K(shade(WHITE,.1),.6)]); L.push([at(GEO(6.0,2.3,.5),13.3,MY0+1.1,3.2,0,-.75,0),C.K(WHITE,.55)]); L.push([at(GEO(.3,.3,6),13.6,MY0+2.3,3.2,0,.8,0),C.K(WINE,.7)]); bb(L,TX,TX+.4,MY0,MY1,-2,6,[60,58,60]);
  bb(L,BX0,BX0+.3,BY0-3,BY0+9,-BZ-.1,BZ+.1,[50,52,54]); for(let y=BY0;y<BY0+7.6;y+=1.15) for(let i=0;i<2;i++) bb(L,BX0+.3+i*1.4,BX0+1.68+i*1.4-(y>BY0+6?i:0),y+.02,y+1.12,-BZ,BZ,C.K(shade(pick(WT),.2),.6)); T.fallen(13.0,-1.4,'CIN',.72);
  T.flush();
},

// 2: a low heap; the stub of the stage house, a scrap of the reel panel and one letter are left
destroyed2(H){
  const {m,face,rubble,scorch,at,GEO,shade,pick,BURNT}=H, T=tools(H), {C,L}=T, flip=C.flip, sil={cols:C.burn(SIL)}, wt={kind:WT,keep:.6};
  scorch(FX0,MTIP,AZ0-1,AZ1+1); H.block(LX0+.4,LX1-.4,LZ0+.4,LZ1-.4,0,.6,m.dark); rubble(LX0-1,LX1-.2,LZ0+.2,LZ1-.2,2.6,150,{cols:[...BURNT,...WT.map(q=>C.K(q,.66))]}); C.brokenwall(flip(face('x',FX0)),FZ0,FZ1,s=>s<-5?5.6-(s+9.5):1.4,sil); C.brokenwall(flip(face('z',FZ0)),FX0,FX1,s=>s<-16?5.4:1.6,sil); C.brokenwall(flip(face('z',AZ0)),AX0,AX1,s=>1.6+Math.abs(Math.sin(s))*.8,sil); C.brokenwall(face('z',AZ1),AX0,AX1,s=>1.6,sil); C.brokenwall(T.X,LZ0,LZ1,s=>1.6+Math.abs(Math.sin(s*.7)),wt);
  const zt=s=>4.4-Math.abs(s-5.4)*.55; C.brokenwall(T.Z,LX0,LX1,zt,wt); T.mosaic(face('z',LZ1+.24),LX0+.7,LX1-.7,1.2,LH-1.3,reelPanel,{top:s=>zt(s)-.3,k:.7});
  rubble(FX0+.2,LX1-.2,AZ0+.2,AZ1-.2,2.8,340,{cols:[...BURNT,...WT.map(q=>C.K(q,.66)),...SIL.map(q=>C.K(q,.62)),[104,44,48]]});
  for(let i=0;i<9;i++) L.push([at(GEO(1.7,.25,2.2),5+((i*37)%7)*.7-2,1.7+(i%3)*.4,-9+i*2.2,.3-(i%3)*.3,i,.25),C.K(shade(pick(WT),.15),.66)]); T.fallen(13.0,-3.6,'C',.62); T.flush();
}});
}
