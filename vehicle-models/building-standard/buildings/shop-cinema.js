// Movie Palace (city style `shop-cinema`), 4 × 4 tiles. Storefront.
// Shape comes from the type: an art-deco picture palace. The cream stucco lobby faces the sunny street with a stepped
// central tower, fluted pilasters, a zigzag frieze and glass-block strips. A wedge-shaped marquee with chaser bulbs
// juts out over the doors and the chrome ticket booth, and a tall lit blade sign rises from it as the skyline feature.
// Behind: the long brick auditorium with exit stairs, and the taller fly tower over the stage at the back.
{
// ---------- shop kit (shared helpers, copied per city style) ----------
const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const FONT={A:['111','101','111','101','101'],B:['110','101','110','101','110'],C:['111','100','100','100','111'],D:['110','101','101','101','110'],E:['111','100','110','100','111'],F:['111','100','110','100','100'],G:['111','100','101','101','111'],H:['101','101','111','101','101'],I:['111','010','010','010','111'],K:['101','101','110','101','101'],L:['100','100','100','100','111'],M:['10001','11011','10101','10001','10001'],N:['1001','1101','1011','1001','1001'],O:['111','101','101','101','111'],P:['111','101','111','100','100'],R:['110','101','110','101','101'],S:['111','100','111','001','111'],T:['111','010','010','010','010'],U:['101','101','101','101','111'],V:['101','101','101','101','010'],W:['10001','10001','10101','11011','10001'],Y:['101','101','010','010','010'],'2':['111','001','111','100','111'],'4':['101','101','111','001','001'],'-':['000','000','111','000','000'],' ':['00','00','00','00','00']};
const wordW=w=>[...w].reduce((a,ch)=>a+FONT[ch][0].length,0)+w.length-1;
// rounded rectangle path walked counter-clockwise from the +X side; at(s) gives [x,z,nx,nz]
const rrect=(x0,x1,z0,z1,r)=>{ const S=[]; let L=0, PI=Math.PI;
  const line=(ax,az,bx,bz,nx,nz)=>{ const l=Math.hypot(bx-ax,bz-az); if(l>1e-6) S.push({s0:L,l,f:t=>[ax+(bx-ax)*t,az+(bz-az)*t,nx,nz]}); L+=l; };
  const arc=(cx,cz,a0)=>{ const l=r*PI/2; if(l>1e-6) S.push({s0:L,l,f:t=>{ const a=a0+t*PI/2; return [cx+Math.cos(a)*r,cz+Math.sin(a)*r,Math.cos(a),Math.sin(a)]; }}); L+=l; };
  line(x1,z0+r,x1,z1-r,1,0); arc(x1-r,z1-r,0); line(x1-r,z1,x0+r,z1,0,1); arc(x0+r,z1-r,PI/2); line(x0,z1-r,x0,z0+r,-1,0); arc(x0+r,z0+r,PI); line(x0+r,z0,x1-r,z0,0,-1); arc(x1-r,z0+r,1.5*PI);
  const at=s=>{ s=((s%L)+L)%L; const g=S.find(g=>s<=g.s0+g.l+1e-9)||S[S.length-1]; return g.f((s-g.s0)/g.l); };
  const inside=(x,z,o=0)=>{ const cx=(x0+x1)/2,cz=(z0+z1)/2,dx=Math.max(0,Math.abs(x-cx)-((x1-x0)/2-r)),dz=Math.max(0,Math.abs(z-cz)-((z1-z0)/2-r)); return Math.hypot(dx,dz)<=r+o; };
  return {L,at,inside,x0,x1,z0,z1,r}; };
function shopKit(H){
  const {m,R,J,bb,shade,pick,mesh,at,GEO,THREE,add,PI,GLASS,WARM,bg,cy,group}=H;
  const stuc=m.W(0xffffff,{vc:1,t:'stucco',amt:.22,gain:1.3}), paint=m.W(0xffffff,{vc:1,amt:.16,gain:1.28});
  // running-bond courses of small pieces (stucco panels, stone, tile), holes [s0,s1,y0,y1]
  const courses=(F,s0,s1,y0,y1,{th=.82,lmin=1.1,lmax=1.6,cols,holes=[],d0=.05,d1=.14,mt=stuc,gap=.06,v=.1}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/th)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ let x=a-R()*lmin; while(x<b){ const l=lmin+R()*(lmax-lmin),p=Math.max(a,x),q=Math.min(b,x+l); x+=l; if(q-p<.12) continue; F.bb(L,p+gap/2,q-gap/2,c+gap/2,d-gap/2,d0,d1+(R()-.5)*.03,shade(pick(cols),v)); } } }
    mesh(L,mt); };
  // pixel letters on a face; k is the pixel size, c the centre along the wall, y the bottom
  const letters=(F,word,c,y,k,{d=.22,q=[244,238,222],mt=m.sign,dir=null,lift=0,out=null}={})=>{ const G=[],dr=dir??((F.ax==='x'?-1:1)*(F.fl?-1:1)),w=wordW(word)*k; let x=-w/2;
    [...word].forEach(ch=>{ const g=FONT[ch]; g.forEach((row,j)=>[...row].forEach((b,i)=>{ if(b!=='1') return; const s=c+dr*(x+(i+.5)*k); F.bb(G,s-k/2+.03,s+k/2-.03,y+(4-j)*k+.03,y+(5-j)*k-.03,lift,lift+d,shade(q,.06)); })); x+=(g[0].length+1)*k; }); if(out) out.push(...G); else mesh(G,mt); return w; };
  // the same, stacked one letter above the next (blade signs)
  const lettersV=(F,word,c,yTop,k,o={})=>{ [...word].forEach((ch,i)=>letters(F,ch,c,yTop-(i+1)*6*k,k,o)); };
  // pieces lapped round a path P between heights y0 and y1
  const band=(P,y0,y1,{tw=1.3,th=null,cols,d=.16,o=0,mt=m.any,v=.12,skip=null,gap=.06,s0=0,s1=null,stag=1}={})=>{ const L=[],E=s1??P.L,rows=Math.max(1,Math.round((y1-y0)/(th||(y1-y0)))),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const off=stag?(j%2)*tw/2:0,n=Math.ceil((E-s0)/tw)+1; for(let i=-1;i<n;i++){ const a=Math.max(s0,s0+i*tw+off),b=Math.min(E,s0+(i+1)*tw+off); if(b-a<.12) continue; const pa=P.at(a),pb=P.at(b),pm=P.at((a+b)/2); if(skip&&skip(pm,(a+b)/2,j)) continue;
      const dx=pb[0]-pa[0],dz=pb[1]-pa[1],l=Math.hypot(dx,dz),ry=Math.atan2(-dz/l,dx/l),dd=d+(R()-.5)*.03,cx=(pa[0]+pb[0])/2+pm[2]*(o+dd/2),cz=(pa[1]+pb[1])/2+pm[3]*(o+dd/2);
      L.push([at(GEO(Math.max(.05,l-gap),h-gap,dd),cx,y0+(j+.5)*h,cz,0,ry,0),cols?shade(pick(cols),v):[255,255,255]]); } }
    if(L.length) mesh(L,mt); return L.length; };
  // glass ribbon round a path: black backing, panes and slim mullions
  const ribbon=(P,y0,y1,{pw=1.3,rows=1,warm=.14,skip=null,s0=0,s1=null,o=0,mull=[214,220,222]}={})=>{ const B=[],Q=[],M=[],E=s1??P.L,n=Math.max(1,Math.round((E-s0)/pw)),w=(E-s0)/n,h=(y1-y0)/rows;
    for(let i=0;i<n;i++){ const a=s0+i*w,b=a+w,pa=P.at(a),pb=P.at(b),pm=P.at((a+b)/2); if(skip&&skip(pm,(a+b)/2)) continue; const dx=pb[0]-pa[0],dz=pb[1]-pa[1],l=Math.hypot(dx,dz),ry=Math.atan2(-dz/l,dx/l),cx=(pa[0]+pb[0])/2,cz=(pa[1]+pb[1])/2;
      B.push([at(GEO(l+.04,y1-y0,.12),cx+pm[2]*(o+.06),(y0+y1)/2,cz+pm[3]*(o+.06),0,ry,0),[14,16,18]]);
      for(let j=0;j<rows;j++) Q.push([at(GEO(l-.16,h-.16,.06),cx+pm[2]*(o+.15),y0+(j+.5)*h,cz+pm[3]*(o+.15),0,ry,0),shade(pick(R()<warm?WARM:GLASS),.4)]);
      M.push([at(GEO(.12,y1-y0,.16),pa[0]+pm[2]*(o+.16),(y0+y1)/2,pa[1]+pm[3]*(o+.16),0,ry,0),mull]); }
    mesh(B); mesh(Q,m.pane); mesh(M,paint); };
  // thin lit tube along a path or a face (neon-like trim)
  const tubeP=(P,y,q,{o=.3,s0=0,s1=null,skip=null,r=.09}={})=>{ const L=[],E=s1??P.L,n=Math.max(2,Math.round((E-s0)/.8)); for(let i=0;i<n;i++){ const a=s0+(E-s0)*i/n,b=s0+(E-s0)*(i+1)/n,pa=P.at(a),pb=P.at(b); if(skip&&skip(pa,a)) continue; L.push([bg([pa[0]+pa[2]*o,y,pa[1]+pa[3]*o],[pb[0]+pb[2]*o,y,pb[1]+pb[3]*o],r,r,5),q]); } if(L.length) mesh(L,m.sign); };
  const lamp=(F,s,y,L,Q,{DK=[52,60,66],LT=[255,226,160]}={})=>{ F.bb(L,s-.3,s+.3,y,y+.28,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  // bulbs in a row (marquee chasers)
  const bulbs=(F,s0,s1,y,d,Q,{step=.45,q=[255,230,150]}={})=>{ for(let s=s0;s<=s1+1e-6;s+=step) F.bb(Q,s-.09,s+.09,y-.09,y+.09,d,d+.16,shade(q,.08)); };
  // turn a list built in a local frame (x across, z out) and stand it at (x,z) facing angle ry
  const stand=(Ls,x,y,z,ry)=>Ls.forEach(([L,mt])=>{ if(!L.length) return; const g=mesh(L,mt); g.position.set(x,y,z); g.rotation.y=ry; });
  // dark membrane tiles laid over a flat roof deck, skip(x,z) leaves room for gear
  const tiles=(x0,x1,z0,z1,y,skip=()=>false,q=[[84,88,92],[76,80,84],[92,96,100]])=>{ const D=[]; for(let x=x0+.6;x<x1-.7;x+=1.5) for(let z=z0+.6;z<z1-.7;z+=1.5){ const w=Math.min(1.42,x1-.6-x),d=Math.min(1.42,z1-.6-z); if(skip(x+w/2,z+d/2)) continue; D.push([at(GEO(w,.08,d),x+w/2,y+.04,z+d/2),shade(pick(q),.1)]); } if(D.length) mesh(D); };
  return {stuc,paint,courses,letters,lettersV,band,ribbon,tubeP,lamp,bulbs,stand,tiles};
}
const LX0=3, LX1=11, LZ0=-13, LZ1=13, LH=12.6;               // lobby wings
const TZ0=-5.2, TZ1=5.2, TH=18.6;                          // central tower of the lobby front
const AX0=-13, AX1=LX0, AZ0=-12, AZ1=12, AH=14.6, AR=4.4;            // auditorium
const FX0=-18.5, FX1=AX0, FZ0=-9.5, FZ1=9.5, FH=22.4;        // fly tower over the stage
const MY0=4.4, MY1=6.9, MTIP=15.0, MW=5.6;                  // marquee: underside, top, tip x, half width at the wall
const BX0=LX1+.4, BX1=LX1+3.6, BZ=.45, BY0=MY1+.2, BY1=30.4; // blade sign
const KX0=12.0, KX1=13.9, KZ=1.0, KH=3.0;                   // ticket booth
const CREAM=[[236,226,204],[226,216,194],[242,234,214],[220,210,188],[232,222,200]], CREAMD=[[206,192,166],[196,182,156],[214,200,174]];
const BRICK=[[150,78,58],[138,70,52],[160,86,64],[130,66,50],[146,76,56]], WINE=[[136,36,50],[122,30,44],[148,44,58]], GOLD=[[214,166,72],[200,152,62],[224,178,86]];
const DK=[52,60,66], LT=[255,226,160], BUL=[255,232,160], NEONR=[255,92,110], NEONG=[255,200,96];
// chaser bulbs: three phases, each built lit (named chaseOn<p>) and dull (chaseOff<p>, hidden); the animation darkens one phase at a time
const BULD=[118,104,82], CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C,set)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; if(set){ set(a); set(b); } });
const BURNTB=[[110,80,70],[92,70,62],[124,92,80],[80,64,58]];

function deco(H,K){
  const {m,R,bb,shade,pick,mesh,face,skin,glaze,bg}=H, L=[],Q=[];
  // fluted pilaster: three slim ribs with a stepped cap
  const pilaster=(F,s,y0,y1,{w=.9,d=.45,cap=1}={})=>{ for(let i=-1;i<=1;i++) F.bb(L,s+i*w/3-w/7,s+i*w/3+w/7,y0,y1,0,d-(i?0:-.08),shade(pick(CREAMD),.06)); F.bb(L,s-w/2-.05,s+w/2+.05,y0,y0+.5,0,d+.08,shade(CREAMD[0],.05)); if(cap){ F.bb(L,s-w/2-.1,s+w/2+.1,y1,y1+.3,0,d+.12,shade(GOLD[0],.06)); F.bb(L,s-w/3,s+w/3,y1+.3,y1+.9,0,d,shade(CREAMD[1],.05)); } };
  // zigzag frieze between two gold lines
  const zigzag=(F,s0,s1,y,h=.9)=>{ F.bb(L,s0,s1,y-.12,y,0,.3,shade(GOLD[1],.05)); F.bb(L,s0,s1,y+h,y+h+.12,0,.3,shade(GOLD[1],.05)); const n=Math.max(2,Math.round((s1-s0)/.9)),w=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*w; F.bar(L,[a+.05,y+.08],[a+w/2,y+h-.08],.18,.26,shade(WINE[0],.08)); F.bar(L,[a+w/2,y+h-.08],[a+w-.05,y+.08],.18,.26,shade(WINE[0],.08)); } };
  // glass-block strip: small square lit cells
  const gblock=(F,s0,s1,y0,y1)=>{ F.bx(s0,s1,y0,y1,0,.1,m.black); const nx=Math.max(1,Math.round((s1-s0)/.45)),ny=Math.max(1,Math.round((y1-y0)/.45)),w=(s1-s0)/nx,h=(y1-y0)/ny; for(let i=0;i<nx;i++) for(let j=0;j<ny;j++) F.bb(Q,s0+i*w+.04,s0+(i+1)*w-.04,y0+j*h+.04,y0+(j+1)*h-.04,.06,.16,shade(R()<.5?[236,226,190]:[214,222,212],.08)); };
  // poster case: gold frame, lit border, a coloured one-sheet
  const POST=[[[60,90,140],[230,200,90],[210,70,50]],[[40,40,50],[220,220,210],[190,40,50]],[[200,120,50],[40,70,60],[240,220,170]],[[90,60,110],[240,180,80],[230,230,230]]];
  const poster=(F,s,y,k)=>{ const w=1.3,h=2.0,p=POST[k%POST.length]; F.bb(L,s-w/2-.18,s+w/2+.18,y-.18,y+h+.18,0,.3,shade(GOLD[0],.05)); F.bb(Q,s-w/2-.06,s+w/2+.06,y-.06,y+h+.06,.28,.34,BUL); F.bb(Q,s-w/2,s+w/2,y,y+h,.3,.38,p[0]); F.bb(Q,s-w/3,s+w/3,y+h*.45,y+h*.85,.36,.42,p[1]); F.bb(Q,s-w/2+.1,s+w/2-.1,y+.15,y+.4,.36,.42,p[2]); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  return {L,Q,pilaster,zigzag,gblock,poster,flush};
}

// lobby front and sides; part = 1 finished, or a stage switch
function lobby(H,K,D,{glass=1,crown=1,front=1,lit=1,upto=TH}={}){
  const {m,face,block,skin,glaze,trim,flat,bx,bb,shade,pick,unit,posts}=H, {courses}=K, {L,Q,pilaster,zigzag,gblock,poster}=D;
  const X=face('x',LX1),Z=face('z',LZ1),N=flip(face('z',LZ0)),XT=face('x',LX1+.6);
  block(LX0,LX1,LZ0,LZ1,0,Math.min(LH,upto),m.slab); if(upto>LH) block(LX0,LX1+.6,TZ0,TZ1,0,Math.min(TH,upto),m.slab);
  const st={th:.8,lmin:1.1,lmax:1.6,cols:CREAM,mt:K.stuc};
  if(front){
    // wings: base, doors and posters at street level, windows above, pilasters
    [[LZ0,TZ0],[TZ1,LZ1]].forEach(([a,b])=>{ const holes=[[a+1.6,b-1.6,8.0,10.4]]; courses(X,a,b,1.0,Math.min(LH,upto)-.1,{...st,holes}); courses(X,a,b,0,1.0,{th:.5,lmin:.9,lmax:1.3,cols:WINE,mt:m.any}); if(glass) glaze(X,a+1.6,b-1.6,8.0,10.4,4,2,{warm:.2}); [a+.5,b-.5].forEach(s=>pilaster(X,s,0,Math.min(LH,upto)-.8)); });
    // tower: doors under the marquee, glass-block strips and a stepped crown above
    const tt=Math.min(TH,upto); const holes=[[TZ0+.6,TZ1-.6,0,3.4],[-3.6,-2.2,8.6,16.0],[2.2,3.6,8.6,16.0]];
    courses(XT,TZ0,TZ1,0,tt-.1,{...st,holes}); if(glass){ glaze(XT,TZ0+.6,TZ1-.6,.1,3.4,8,2,{warm:lit?.45:0,fr:0}); XT.bb(L,TZ0+.4,TZ1-.4,3.4,3.7,0,.3,shade(GOLD[0],.05)); if(tt>16){ gblock(XT,-3.6,-2.2,8.6,16.0); gblock(XT,2.2,3.6,8.6,16.0); } }
    if(tt>15) [TZ0+.4,-1.1,1.1,TZ1-.4].forEach(s=>pilaster(XT,s,7.6,tt-1.5,{w:.8})); if(crown&&upto>=TH) zigzag(XT,TZ0+.2,TZ1-.2,TH-1.4,.9);
    if(lit) [-10.4,-7.6,7.6,10.4].forEach((s,i)=>poster(X,s,.9,i));
  }
  // sides: cream stucco on the short return walls, windows, pilasters
  [[Z,LX0,LX1],[N,LX0,LX1]].forEach(([F,a,b])=>{ const h=Math.min(LH,upto); courses(F,a,b,1.0,h-.1,{...st,holes:[[a+2.4,b-2.4,8.0,10.4]]}); courses(F,a,b,0,1.0,{th:.5,lmin:.9,lmax:1.3,cols:WINE,mt:m.any}); if(glass) glaze(F,a+2.4,b-2.4,8.0,10.4,3,2,{warm:.2}); pilaster(F,b-.5,0,h-.8); });
  if(upto>=LH){ [[Z,LX0,LX1],[N,LX0,LX1],[X,LZ0,TZ0],[X,TZ1,LZ1]].forEach(([F,a,b])=>{ zigzag(F,a+.2,b-.2,LH-2.6,.8); trim(F,a+.1,b-.1,LH-.9,.4); }); const y=flat(LX0,LX1,LZ0,LZ1,LH,{p:.7,o:.25,mt:m.slab}); K.tiles(LX0,LX1,LZ0,LZ1,y); unit(6.6,y,-9.2,2.2,1.2,3.0,2); unit(6.6,y,9.2,2.2,1.2,3.0,2); }
  if(upto>=TH){ const TS=face('z',TZ1),TN=flip(face('z',TZ0)); [TS,TN].forEach(F=>courses(F,LX0,LX1+.6,LH,TH-.1,st)); K.tiles(LX0,LX1+.6,TZ0,TZ1,flat(LX0,LX1+.6,TZ0,TZ1,TH,{p:.6,o:.2,mt:m.slab})); trim(XT,TZ0+.2,TZ1-.2,TH-.25,.45);
    if(crown){ // stepped crown: two smaller tiers with gold caps
      [[TZ0+1.6,TZ1-1.6,TH+.6,TH+2.2,LX1-.2],[TZ0+3.2,TZ1-3.2,TH+2.2,TH+3.6,LX1-.8]].forEach(([a,b,y0,y1,xf])=>{ bx(LX0+1,xf,y0,y1,a,b,m.slab); const F=face('x',xf); courses(F,a,b,y0,y1-.2,{...st,th:.7}); F.bb(L,a-.15,b+.15,y1-.2,y1+.05,0,.3,shade(GOLD[0],.05)); [face('z',b),flip(face('z',a))].forEach(G=>courses(G,LX0+1,xf,y0,y1-.2,{...st,th:.7})); }); } }
}

// the marquee: a deep three-sided canopy over the doors, lit letter boards on every face, chaser bulbs
function marquee(H,K,D,{boards=1,lit=1,words=1}={}){
  const {bb,shade,pick,mesh,at,GEO,m,bg,face}=H, L=[],Q=[], xw=LX1+.6, fx=MTIP;
  const faces=[[(xw+fx)/2+0,fx,0,Math.PI/2,MW*2,'TONIGHT','PREMIERE',.26,.14],[(xw+fx)/2,0,MW,0,fx-xw,'NOW','SHOWING',.22,.1],[(xw+fx)/2,0,-MW,Math.PI,fx-xw,'NOW','SHOWING',.22,.1]];
  faces.forEach(([cx,X1,z,ry,l,w1,w2,k1,k2],i)=>{ const F=face('z',0),A=[],B=[],x=i===0?fx:cx;
    F.bb(A,-l/2,l/2,MY0,MY1,-.5,0,[48,46,50]);
    if(boards){ F.bb(A,-l/2-.15,l/2+.15,MY1-.32,MY1,0,.32,shade(GOLD[0],.05)); F.bb(A,-l/2-.15,l/2+.15,MY0,MY0+.32,0,.32,shade(GOLD[0],.05)); F.bb(A,-l/2+.1,l/2-.1,MY0+.32,MY1-.32,0,.12,[246,240,222]);
      if(lit){ const C=CHASE(); let k=0; for(let s=-l/2+.2;s<l/2-.1;s+=.4,k++){ const p=k%3; [[C.on,BUL],[C.off,BULD]].forEach(([S,q])=>{ F.bb(S[p],s-.09,s+.09,MY1-.25,MY1-.07,.32,.44,q); F.bb(S[p],s-.09,s+.09,MY0+.07,MY0+.25,.32,.44,q); }); } chaseMesh(H,C,g=>{ g.position.set(x,0,z); g.rotation.y=ry; }); }
      if(words){ K.letters(F,w1,0,MY0+.95,k1,{q:[44,38,48],mt:m.any,lift:.12,out:A}); K.letters(F,w2,0,MY0+.4,k2,{q:[150,34,48],mt:m.any,lift:.12,out:A}); } }
    K.stand([[A,m.any],[B,m.sign]],x,0,z,ry); });
  for(let x=xw;x<fx-.05;x+=.8){ const e=Math.min(fx,x+.8); L.push([at(GEO(e-x-.04,.22,2*MW-.3),(x+e)/2,MY1-.11,0),shade([70,66,74],.1)],[at(GEO(e-x-.04,.18,2*MW-.3),(x+e)/2,MY0+.09,0),[230,220,196]]); if(lit) Q.push([at(GEO(.3,.06,2*MW-1),(x+e)/2,MY0-.02,0),[255,240,200]]); }
  if(boards&&lit) [[fx,MW],[fx,-MW]].forEach(([x,z])=>bb(Q,x-.15,x+.15,MY0-.1,MY1+.1,z-.15,z+.15,NEONR));
  [-MW+1,MW-1].forEach(z=>L.push([bg([LX1+.6,MY1+3.6,z],[LX1+3.0,MY1,z*.85],.06,.06,4),[60,64,68]]));
  mesh(L); if(Q.length) mesh(Q,m.sign);
}
// the blade sign: a tall fin with stacked letters on both faces, neon edges and a stepped crest
function blade(H,K,{upto=1,skin=1,words=1,lit=1,team=1}={}){
  const {bb,shade,pick,mesh,face,m,cy,add,at,GEO}=H, L=[],Q=[],T=[],top=BY0+(BY1-BY0)*upto;
  bb(L,BX0,BX0+.3,BY0,top,-BZ-.1,BZ+.1,[60,64,68]);                                        // back spine on the wall
  if(!skin){ // lattice frame only
    for(let y=BY0;y<top;y+=1.2){ bb(L,BX0,BX1,y,y+.12,-BZ,-BZ+.12,[170,90,60]); bb(L,BX0,BX1,y,y+.12,BZ-.12,BZ,[170,90,60]); } [BX1-.15].forEach(x=>{ bb(L,x,x+.15,BY0,top,-BZ,-BZ+.15,[170,90,60]); bb(L,x,x+.15,BY0,top,BZ-.15,BZ,[170,90,60]); }); mesh(L); return; }
  // body: wine-red panels lapped up the fin, cream edge, neon edges
  for(let y=BY0,j=0;y<top-.05;y+=1.1,j++) for(let i=0;i<2;i++){ const a=BX0+.3+i*(BX1-BX0-.3)/2,b=a+(BX1-BX0-.3)/2; bb(L,a+.03,b-.03,y+.03,Math.min(top,y+1.1)-.03,-BZ,BZ,shade(pick(WINE),.08)); }
  bb(L,BX1-.05,BX1+.25,BY0,top,-BZ-.05,BZ+.05,shade(CREAM[0],.04));
  if(lit){ const C=CHASE(); let k=0; for(let y=BY0+.3;y<top-.3;y+=.5,k++){ const p=(300-k)%3; C.on[p].push([at(GEO(.14,.14,.14),BX1+.32,y,0),BUL]); C.off[p].push([at(GEO(.14,.14,.14),BX1+.32,y,0),BULD]); } chaseMesh(H,C); [-1,1].forEach(s=>{ bb(Q,BX0+.4,BX1-.2,top-.15,top-.02,s*BZ-.05,s*BZ+.05,NEONR); bb(Q,BX1-.2,BX1-.1,BY0,top,s*(BZ+.02)-.04,s*(BZ+.02)+.04,NEONG); }); }
  if(words&&upto>=1){ const F=face('z',BZ),G=flip(face('z',-BZ)); [F,G].forEach(E=>K.lettersV(E,'PALACE',(BX0+.25+BX1)/2,BY1-1.0,.5,{q:[250,236,190],lift:.0,out:Q})); }
  if(upto>=1){ // stepped crest with a lit ball
    [[0,1.0,.0],[1.0,1.9,.45],[1.9,2.6,.9]].forEach(([a,b,o])=>bb(L,BX0+o,BX1-o*.6,BY1+a,BY1+b,-BZ-.15+o*.15,BZ+.15-o*.15,shade(GOLD[0],.06)));
    if(team) bb(T,BX0+.2,BX1+.2,BY1-.9,BY1-.2,-BZ-.08,BZ+.08,[255,255,255]); add(cy(.12,.12,1.6,6),m.steel,(BX0+BX1)/2,BY1+3.4,0); Q.push([at(new H.THREE.SphereGeometry(.42,10,8),(BX0+BX1)/2,BY1+4.3,0),[255,214,120]]); }
  mesh(L); if(Q.length) mesh(Q,m.sign); if(T.length) mesh(T,m.team);
}
// auditorium and fly tower
function hall(H,K,D,{upto=1,doors=1,fly=1,flyUp=FH}={}){
  const {m,face,block,skin,glaze,trim,flat,bx,bb,shade,pick,unit,posts,stairs}=H, {L,Q,pilaster}=D, h=AH*upto;
  const brick={tw:1.2,th:.9,cols:BRICK,mt:m.any};
  block(AX0,AX1,AZ0,AZ1,0,h,m.slab); const Z=face('z',AZ1),N=flip(face('z',AZ0)),X=face('x',AX1),B=flip(face('x',AX0));
  const exits=[-9.6,-2.2], hz=exits.map(s=>[s-.8,s+.8,0,2.6]);
  skin(Z,AX0+.05,AX1-.05,.05,h-.05,{...brick,holes:doors?hz:[]}); skin(N,AX0+.05,AX1-.05,.05,h-.05,{...brick,holes:doors?hz:[]});
  skin(X,AZ0+.05,AZ1-.05,LH-.6,h-.05,brick); skin(B,AZ0+.05,AZ1-.05,.05,h-.05,brick);
  [Z,N].forEach(F=>{ for(let s=AX0+1.8;s<AX1-1;s+=3.7) pilaster(F,s,0,h-1.2,{w:.8,d:.35,cap:upto>=1}); F.bb(L,AX0,AX1,0,.6,0,.3,[150,148,142]); });
  if(upto>=1){ [[Z,AX0,AX1],[N,AX0,AX1],[B,AZ0,AZ1],[X,AZ0,AZ1]].forEach(([F,a,b])=>{ F.bb(L,a-.1,b+.1,AH-2.0,AH-1.75,0,.4,shade(CREAMD[0],.05)); }); trim(Z,AX0+.2,AX1-.2,AH-1.2,.45); trim(N,AX0+.2,AX1-.2,AH-1.2,.45);
    H.vault(AX0,AX1,AZ0,AZ1,AH,AR,'x',m.slab,{n:14,ov:.5}); const hw=(AZ1-AZ0)/2+.4,top=s=>AH+AR*Math.sqrt(Math.max(0,1-(s/hw)**2))-.15;
    skin(X,AZ0+.05,AZ1-.05,AH-.05,AH+AR,{...brick,top}); skin(B,AZ0+.05,AZ1-.05,AH-.05,AH+AR,{...brick,top});
    [-9,-4].forEach(x=>{ H.add(H.cy(.7,.8,1.2,12),m.plateG,x,AH+AR+.4,0); H.add(H.cy(1.0,.7,.4,12),m.steel,x,AH+AR+1.2,0); }); }
  if(doors){ exits.forEach(s=>{ [Z,N].forEach(F=>{ F.bb(L,s-.7,s+.7,.05,2.5,.05,.25,[120,40,50]); F.bb(L,s-.95,s+.95,2.7,2.95,0,1.2,[70,74,78]); F.bb(Q,s-.25,s+.25,3.05,3.35,.05,.4,[120,230,140]); stairs(F,s-.9,s+.9,0,2,.2,.45,[176,174,168]); K.lamp(F,s+1.2,2.9,L,Q); }); }); }
  if(fly){ const fh=flyUp; block(FX0,FX1,FZ0,FZ1,0,fh,m.slab); const FZ=face('z',FZ1),FN=flip(face('z',FZ0)),FB=flip(face('x',FX0)),FXf=face('x',FX1);
    skin(FZ,FX0+.05,FX1-.05,.05,fh-.05,{...brick,holes:[[-17.4,-15.0,0,3.6]]}); skin(FN,FX0+.05,FX1-.05,.05,fh-.05,brick); skin(FB,FZ0+.05,FZ1-.05,.05,fh-.05,brick); if(fh>AH) skin(FXf,FZ0+.05,FZ1-.05,AH-.3,fh-.05,brick);
    if(fh>=FH){ [FZ,FN].forEach(F=>{ F.bb(L,FX0-.1,FX1+.1,FH-1.6,FH-1.35,0,.4,shade(CREAMD[0],.05)); [FX0+.4,FX1-.4].forEach(s=>pilaster(F,s,0,FH-2,{w:.8,d:.35})); }); trim(FZ,FX0+.2,FX1-.2,FH-.9,.45); const y=flat(FX0,FX1,FZ0,FZ1,FH,{p:.7,o:.25}); K.tiles(FX0,FX1,FZ0,FZ1,y);
      [-6,0,6].forEach(z=>{ bb(L,-17.2,-16.2,y,y+.9,z-.5,z+.5,[150,156,160]); bb(L,-17.3,-16.1,y+.9,y+1.05,z-.6,z+.6,[90,96,100]); }); }
    if(doors){ H.bigdoor(FZ,-17.4,-15.0,3.6,[150,158,150]); }
    // fire escape stair up the sunny side of the fly tower
    if(fh>=FH-1){ const W=[60,64,68]; for(let k=0;k<3;k++){ const y=4.6+k*5.2; FZ.bb(L,FX0+.2,FX1-.2,y-.14,y,.1,1.4,W); FZ.bb(L,FX0+.2,FX1-.2,y+1.0,y+1.08,1.32,1.4,W); for(let s=FX0+.3;s<FX1-.2;s+=.5) FZ.bb(L,s-.03,s+.03,y,y+1.05,1.33,1.38,W); FZ.bar(L,[FX0+.4,y-.1],[FX1-.4,y+5.0],.16,.2,W); } } }
}

registerBuilding({ id:'shop-cinema', name:'Movie Palace', role:'Storefront · 4 × 4 tiles', dist:86, ty:12.5, seed:1141,
// the marquee and blade-sign chaser bulbs run: one bulb in three goes dark, stepping along the row
anim:{ frames:12, fps:6, run(root,t){ const f=Math.round(t*12)%3; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } }); } },

build(H){
  const {m,face,bx,bb,shade,mesh,add,cy,at,GEO,THREE,glaze,stairs}=H, K=shopKit(H), D=deco(H,K);
  hall(H,K,D); lobby(H,K,D); marquee(H,K,D); blade(H,K);
  // ticket booth: chrome and glass kiosk with a little stepped roof
  { const L=[],Q=[]; bx(KX0,KX1,0,KH,-KZ,KZ,m.black); const X=face('x',KX1),Z=face('z',KZ),N=flip(face('z',-KZ));
    [X,Z,N].forEach(F=>{ const [a,b]=F===X?[-KZ,KZ]:[KX0,KX1]; F.bb(L,a,b,0,1.1,0,.12,shade(GOLD[1],.05)); glaze(F,a+.1,b-.1,1.2,2.5,2,1,{warm:.5,fr:0}); F.bb(L,a,b,2.5,KH,0,.14,[214,220,224]); });
    bb(L,KX0-.2,KX1+.2,KH,KH+.25,-KZ-.2,KZ+.2,shade(GOLD[0],.05)); bb(L,KX0+.2,KX1-.2,KH+.25,KH+.6,-KZ+.2,KZ-.2,[214,220,224]); mesh(L); }
  bb(D.L,LX1,MTIP-.5,0,.12,-MW+.6,MW-.6,[188,176,160]); stairs(face('x',LX1+.6),TZ0+.6,TZ1-.6,0,1,.12,.5,[196,186,170]);
  D.flush();
},

// 1: slab, footings and the first steel, bricks and the marquee steel on site
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,mesh,PRIMER,skin,face}=H, L=[];
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,FH,{nx:2,nz:4,floors:4,upto:.14}); steelframe(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,AH,{nx:4,nz:4,floors:3,upto:.2});
  const brick={tw:1.2,th:.9,cols:BRICK,mt:m.any}; skin(flip(face('z',AZ0)),AX0+.05,AX1-.05,.5,2.3,brick); skin(flip(face('x',FX0)),FZ0+.05,FZ1-.05,.5,1.4,brick);
  for(let i=0;i<6;i++){ const x=5+(i%3)*1.7,z=-8+(i>>1&1)*1.7+(i>2?10:0); bb(L,x-.7,x+.7,.5,.65,z-.7,z+.7,[150,120,90]); for(let j=0;j<5;j++) bb(L,x-.6,x+.6,.65+j*.2,.83+j*.2,z-.6,z+.6,shade(pick(BRICK),.1)); }
  for(let j=0;j<3;j++) bb(L,4.4,10.6,.5+j*.3,.78+j*.3,-1.2+j*.05,1.2,shade(pick(PRIMER),.2));
  mesh(L); siteboard(LX1+1.2,9.0,0);
},

// 2: frames of all three masses, fly tower tallest, lobby frame with scaffold, first brick
build2(H){
  const {m,block,steelframe,siteboard,scaffold,bb,shade,pick,mesh,PRIMER,skin,face}=H;
  block(AX0,LX1,AZ0,AZ1,0,.5,m.slab); block(LX0,LX1,LZ0,LZ1,0,.5,m.slab); block(FX0,FX1,FZ0,FZ1,0,.5,m.slab);
  steelframe(FX0+.3,FX1-.3,FZ0+.3,FZ1-.3,FH,{nx:2,nz:4,floors:4}); steelframe(AX0+.3,AX1,AZ0+.3,AZ1-.3,AH,{nx:4,nz:4,floors:2});
  steelframe(LX0,LX1-.3,LZ0+.3,LZ1-.3,LH,{nx:2,nz:5,floors:3}); steelframe(LX0,LX1+.3,TZ0,TZ1,TH,{nx:2,nz:2,floors:4,brace:0});
  const brick={tw:1.2,th:.9,cols:BRICK,mt:m.any}; skin(flip(face('z',AZ0)),AX0+.05,AX1-.05,.5,7.4,brick); skin(face('z',AZ1),AX0+.05,AX1-.05,.5,4.6,brick); skin(flip(face('x',FX0)),FZ0+.05,FZ1-.05,.5,9.0,brick); skin(face('z',FZ1),FX0+.05,FX1-.05,.5,6.0,brick);
  scaffold(face('x',LX1+.3),LZ0+.4,LZ1-.4,LH-1.5); siteboard(LX1+2.4,-9.5,0);
},

// 3: auditorium and fly tower closed, lobby front half stuccoed, marquee frame, blade sign framed half way up
build3(H){
  const {m,face,bx,bb,shade,mesh,scaffold,siteboard,block,steelframe}=H, K=shopKit(H), D=deco(H,K);
  hall(H,K,D,{doors:1}); lobby(H,K,D,{glass:0,crown:0,lit:0,upto:TH});
  marquee(H,K,D,{boards:0,lit:0,words:0}); blade(H,K,{upto:.55,skin:0});
  scaffold(face('x',LX1+.6),LZ0+.4,-5.6,LH-1.8); scaffold(face('z',LZ1),LX0,LX1,LH-1.5); siteboard(LX1+3.0,-10.4,0);
  D.flush();
},

// 1: gutted: roofs gone, walls burnt and ragged, the blade sign snapped and hanging, marquee down on one side
destroyed1(H){
  const {m,face,broken,rubble,scorch,bx,bb,bg,shade,pick,mesh,add,cy,at,GEO,BURNT,trim,THREE}=H, K=shopKit(H), L=[],Q=[];
  scorch(FX0,MTIP,AZ0-1,AZ1+1);
  const BC=[...BURNTB,...BURNT], CB=[[150,140,126],[124,116,104],...BURNT];
  broken(face('z',AZ1),AX0,AX1,s=>AH-3-Math.abs(Math.sin(s*.4))*6-(s>-6&&s<-1?5:0),{cols:BC}); broken(flip(face('z',AZ0+.45)),AX0,AX1,s=>AH-2-Math.abs(Math.sin(s*.3))*5,{cols:BC}); broken(flip(face('x',AX0+.45)),AZ0,AZ1,s=>AH-4,{cols:BC});
  broken(face('z',FZ1),FX0,FX1,s=>FH-5-(s+16)*1.2,{cols:BC}); broken(flip(face('z',FZ0+.45)),FX0,FX1,s=>FH-3,{cols:BC}); broken(flip(face('x',FX0+.45)),FZ0,FZ1,s=>FH-2-Math.abs(s)*.6,{cols:BC}); broken(face('x',FX1),FZ0,FZ1,s=>FH-8,{cols:BC});
  broken(face('x',LX1),LZ0,TZ0,s=>LH-3-Math.abs(s+9)*.9,{cols:CB}); broken(face('x',LX1),TZ1,LZ1,s=>s>9?3:LH-5,{cols:CB}); broken(face('x',LX1+.6),TZ0,TZ1,s=>s>-2&&s<2.4?4.6:TH-4-Math.abs(s)*.8,{cols:CB});
  broken(face('z',LZ1),LX0,LX1,s=>LH-4,{cols:CB}); broken(flip(face('z',LZ0+.45)),LX0,LX1,s=>LH-2.4,{cols:CB});
  trim(face('z',FZ1),FX0+.4,-16.4,FH-8.4,.3);
  rubble(AX0+.4,AX1-.4,AZ0+.4,AZ1-.4,3.2,170,{ember:.08}); rubble(LX0+.3,LX1-.3,LZ0+.3,LZ1-.3,2.6,90,{ember:.06}); rubble(FX0+.4,FX1-.4,FZ0+.4,FZ1-.4,3.0,80);
  // marquee: the near half hangs down to the ground, the far half still on the wall
  L.push([at(GEO(6.8,2.4,.5),13.0,2.6,-3.4,.0,.75,-.55),[60,56,58]]); L.push([at(GEO(6.6,.3,.4),13.1,3.7,-3.7,.0,.75,-.55),[150,120,70]]);
  L.push([at(GEO(6.0,2.4,.5),13.4,MY0+1.1,3.2,0,-.75,0),[56,54,58]]); bb(L,LX1+.6,LX1+1.0,MY0,MY1,-2,6,[60,58,60]);
  // blade: lower part still on the wall, the top fallen across the rubble, letters still showing
  bb(L,BX0,BX0+.3,BY0,BY0+9,-BZ-.1,BZ+.1,[50,52,54]); for(let y=BY0;y<BY0+8;y+=1.1) bb(L,BX0+.3,BX1-.4,y+.03,y+1.07,-BZ,BZ,shade([96,40,46],.15));
  // burnt arch trusses of the auditorium roof, one still whole, one snapped at the crown
  [[-10.4,14],[-5.6,8],[-1.0,5]].forEach(([x,n])=>{ const hw=(AZ1-AZ0)/2-.2; let p=null; for(let i=0;i<=n;i++){ const t=Math.PI*i/14,q=[x,AH-2.2+(AR+2.2)*Math.sin(t),-Math.cos(t)*hw]; if(p) L.push([bg(p,q,.16,.16,4),[58,52,48]],[bg([p[0],p[1]-.7,p[2]],[q[0],q[1]-.7,q[2]],.1,.1,4),[66,58,52]]); p=q; } });
  // the fallen top of the fin lies face up on the lawn, letters still readable
  for(let k=0;k<11;k++){ const z=-1.6-k*1.0; bb(L,12.2,15.0,.0,.7+(k%3)*.05,z-.48,z+.48,shade([112,42,50],.1)); } bb(L,12.0,15.3,0,1.1,-13.0,-12.2,shade(GOLD[0],.1)); bb(L,14.9,15.3,.0,.85,-12.2,-1.2,shade(CREAM[1],.1));
  { [...'PAL'].forEach((ch,i)=>{ FONT[ch].forEach((row,j)=>[...row].forEach((c,q)=>{ if(c!=='1') return; const z0=-2.2-i*3.0-q*.5; bb(Q,12.6+(4-j)*.5,13.05+(4-j)*.5,.72,.8,z0-.45,z0,[236,222,184]); })); }); }
  mesh(L); mesh(Q,m.sign);
},

// 2: low heap; the corner of the fly tower and the fallen blade with its gold crest are left
destroyed2(H){
  const {m,face,broken,rubble,scorch,bb,shade,pick,mesh,at,GEO,BURNT}=H, L=[];
  scorch(FX0,MTIP,AZ0-1,AZ1+1); const BC=[...BURNTB,...BURNT];
  broken(flip(face('x',FX0+.45)),FZ0,FZ1,s=>s<-5?5.6-(s+9.5):1.4,{cols:BC}); broken(flip(face('z',FZ0+.45)),FX0,FX1,s=>s<-16?5.4:1.4,{cols:BC});
  broken(flip(face('z',AZ0+.45)),AX0,AX1,s=>1.6+Math.abs(Math.sin(s))*.8,{cols:BC}); broken(face('z',AZ1),AX0,AX1,s=>1.2,{cols:BC}); broken(face('x',LX1),LZ0,LZ1,s=>1.4+Math.abs(Math.sin(s*.7)),{cols:[[150,140,126],...BURNT]});
  rubble(FX0+.2,LX1-.2,AZ0+.2,AZ1-.2,2.8,320);
  for(let k=0;k<10;k++) bb(L,3.0-k*1.12-.5,3.0-k*1.12+.5,.1,1.0,-8.4,-7.2,shade([104,40,46],.1)); bb(L,-8.6,-6.4,.1,1.2,-8.6,-7.0,[200,152,64]);
  mesh(L);
}});
}
