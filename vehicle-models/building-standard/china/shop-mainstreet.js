// Old shophouse row (cn-shop-mainstreet), 4 × 4 tiles: the Chinese counterpart of the Main Street Block on the same plan.
// Kept: a corner block of side-by-side shops of different heights and wall colours, big display windows, tall windows above, the square
// clock tower on the pale corner building as the landmark, the low stock-room annex behind.
// Chinese: every shop has its own grey tile roof, a tiled eave over red columns instead of an awning, lattice windows and an upright blade
// sign: 药店 (chemist), 书店 (books), 五金 (hardware), 茶馆 (tea house), 鞋店 (shoes), 菜市场 (food market). The tower ends in a bell loft.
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
const GF=5.4, UF=4.3;                                     // ground floor and upper floor heights
const XF=12, ZF=16, X0=-20, Z0=-16;                       // street fronts (+X, +Z) and back edges
// buildings: box, floors, top (parapet) height, wall colours, shop
const BLD={
  A:{x0:-4,x1:XF,z0:7,z1:ZF,fl:3,top:GF+2*UF+1.5,wall:'stone',sign:'药店',bl:[88,30,26],aw:[[44,92,70],[232,226,206]],face:'xz',team:1},
  B:{x0:3,x1:XF,z0:-1,z1:7,fl:2,top:GF+UF+1.3,wall:'red',sign:'书店',bl:[40,66,54],aw:[[132,34,40],[236,228,208]],face:'x'},
  b:{x0:-4,x1:3,z0:-1,z1:7,fl:1,top:GF+.5,wall:'red',sign:null,face:'',dark:1},
  C:{x0:-4,x1:XF,z0:-9,z1:-1,fl:3,top:GF+2*UF+1.5,wall:'buff',sign:'五金店',bl:[118,34,27],aw:[[46,80,120],[230,226,214]],face:'x',team:1},
  D:{x0:2,x1:XF,z0:Z0,z1:-9,fl:2,top:GF+UF+.9,wall:'paint',sign:'茶馆',bl:[74,50,34],aw:[[186,98,40],[240,230,206]],face:'x'},
  d:{x0:-4,x1:2,z0:Z0,z1:-9,fl:1,top:GF+.3,wall:'paint',sign:null,face:'',dark:1},
  E:{x0:-12,x1:-4,z0:6,z1:ZF,fl:2,top:GF+UF+1.6,wall:'dark',sign:'鞋店',bl:[118,34,27],aw:[[96,40,70],[232,224,210]],face:'z',team:1},
  e:{x0:-12,x1:-4,z0:-2,z1:6,fl:1,top:GF+.7,wall:'dark',sign:null,face:'',dark:1},
  F:{x0:X0,x1:-12,z0:-2,z1:ZF,fl:1,top:GF+2.4,wall:'red',sign:'菜市场',bl:[40,66,54],aw:[[52,104,60],[236,232,214]],face:'z'},
  G:{x0:X0,x1:-4,z0:Z0,z1:-2,fl:1,top:GF+.6,wall:'red',sign:null,face:''}};
const TX0=7.6, TX1=XF, TZ0=11.6, TZ1=ZF, TY0=BLD.A.top, TY1=29.6, TB=32.4, TR=37.6;   // clock tower: shaft, belfry top, roof peak
const WALL={stone:[[222,206,172],[212,195,160],[231,216,184],[204,187,152]],red:[[122,127,127],[110,115,116],[134,138,137],[100,105,107],[128,130,126]],buff:[[236,234,225],[226,224,215],[243,241,233],[218,216,206]],paint:[[176,190,174],[168,182,166],[186,198,184],[162,176,160]],dark:[[98,102,104],[88,92,95],[108,112,113],[82,86,89]]};
const TRIM={stone:[232,226,210],red:[224,216,198],buff:[150,54,42],paint:[240,236,224],dark:[224,214,190]};
const IRON=[128,36,28], DK=[52,60,66], LT=[255,226,160], COPPER=[[96,150,128],[86,138,118],[106,160,138],[80,128,110]];
const RDC=[124,34,27], TCX=(TX0+TX1)/2, TCZ=(TZ0+TZ1)/2;
// every tiled roof, shared by all states: one per street building, plus the eave and the cap of the tower
const roofs=CK=>{ const g={cols:CK.GREY_TILE,tw:.85,th:.9}, B=(id,o)=>{ const b=BLD[id]; return {x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.top-.3,band:b.team?1:0,...g,...o}; }; return {
  A:B('A',{h:1.5,run:1.7,over:.6,lift:.7,flare:.15,kind:'skirt'}), B:B('B',{h:2.7,over:.5,lift:.15,flare:.05,kind:'gable',ax:'z',gable:WALL.red}),
  C:B('C',{h:1.4,run:1.6,over:.55,lift:.6,flare:.12,kind:'skirt'}), D:B('D',{h:2.6,over:.55,lift:.6,flare:.15,kind:'hipgable',ax:'z'}),
  E:B('E',{h:2.7,over:.5,lift:.15,flare:.05,kind:'gable',ax:'x',gable:WALL.dark}), F:B('F',{h:2.9,over:.55,lift:.7,flare:.15,tg:.4,kind:'hipgable',ax:'z'}),
  S:{x0:TX0,x1:TX1,z0:TZ0,z1:TZ1,y:TY1,h:.9,run:.5,over:.85,lift:.7,flare:.2,kind:'skirt',...g,tw:.75,th:.7},
  T:{x0:TX0+.35,x1:TX1-.35,z0:TZ0+.35,z1:TZ1-.35,y:TB+.5,h:3.0,over:1.15,lift:1.0,flare:.3,kind:'hip',...g,tw:.75,th:.8}}; };
const loft=(CK,y1=TB+.45)=>CK.pillars([[1,1],[1,-1],[-1,1],[-1,-1]].map(([i,j])=>[TCX+i*1.6,TCZ+j*1.6]),TY1+.8,y1,.22);
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const BURNTB=[[110,80,70],[92,70,62],[124,92,80],[80,64,58]];

function street(H,K){
  const {m,face,skin,glaze,win,trim,bb,shade,pick,mesh,at,GEO,add,cy,R,J,pdoor}=H, CK=CN(H), L=[],Q=[];
  const brick=k=>({tw:k==='stone'?1.5:1.15,th:k==='stone'?.9:.8,cols:WALL[k],mt:m.any});
  // a striped canvas awning, sloping out from the wall
  const awning=(F,s0,s1,y,d,[c1,c2])=>{ const n=Math.max(2,Math.round((s1-s0)/.7)),w=(s1-s0)/n; for(let i=0;i<n;i++){ const a=s0+i*w; const g=GEO(w-.03,.1,d); g.rotateX(.5); g.translate(0,y-Math.sin(.5)*d/2,d/2*Math.cos(.5)); if(F.ax==='x') g.rotateY(Math.PI/2*(F.fl?-1:1)); const sv=a+w/2; F.ax==='x'?g.translate(F.p,0,sv):g.translate(sv,0,F.p); L.push([g,shade(i%2?c2:c1,.06)]); const v=GEO(w-.03,.5,.06); v.translate(0,y-Math.sin(.5)*d-.2,d*Math.cos(.5)); if(F.ax==='x') v.rotateY(Math.PI/2*(F.fl?-1:1)); F.ax==='x'?v.translate(F.p,0,sv):v.translate(sv,0,F.p); L.push([v,shade(i%2?c2:c1,.06)]); } };
  // one shop front: piers, bulkhead, display glass with a recessed door, prism transom, letter board, awning
  const shop=(F,s0,s1,b,{door=null,awn=1}={})=>{ const c=door??(s0+s1)/2, k=b.wall;
    F.bx(s0+.5,s1-.5,0,GF-.6,-.2,0,m.black);
    [s0+.25,s1-.25].forEach(s=>{ F.bb(L,s-.3,s+.3,0,GF-.4,0,.45,shade(IRON,.08)); F.bb(L,s-.4,s+.4,GF-1.4,GF-1.1,0,.55,shade(IRON,.08)); });
    F.bb(L,s0+.55,s1-.55,0,.75,0,.22,shade([96,64,46],.1)); for(let s=s0+.8;s<s1-.8;s+=1.2) F.bb(L,s,s+.9,.15,.6,.2,.27,shade([112,76,54],.1));
    glaze(F,s0+.55,c-.95,.75,3.3,Math.max(1,Math.round((c-.95-s0-.55)/1.3)),1,{warm:.35,fr:0}); glaze(F,c+.95,s1-.55,.75,3.3,Math.max(1,Math.round((s1-.55-c-.95)/1.3)),1,{warm:.35,fr:0});
    F.bx(c-.95,c+.95,0,3.3,-.6,0,m.black); F.bb(L,c-.65,c+.65,0,2.7,-.5,-.35,shade([80,56,40],.08)); F.bb(Q,c-.4,c+.4,1.3,2.4,-.36,-.3,[214,196,150]);
    glaze(F,s0+.55,s1-.55,3.4,4.0,Math.max(2,Math.round((s1-s0)/.8)),1,{warm:.1,fr:0});
    F.bb(L,s0+.4,s1-.4,4.05,4.25,0,.4,shade(TRIM[k],.05)); F.bb(L,s0+.45,s1-.45,4.25,GF-.45,0,.24,shade([34,40,38],.06));
    F.bb(L,c-1.6,c+1.6,GF-1.15,GF-.05,0,.5,b.bl); CK.letters(Q,F,c,GF-.6,b.sign,.95,[240,206,120],{d0:.5,d1:.58});
    F.bb(L,s0,s1,GF-.45,GF-.15,0,.5,shade(TRIM[k],.05));
    if(awn){ CK.pent(F,s0+.35,s1-.35,3.35,1.5,{h:.6,tw:.7,th:.6,lift:.25}); CK.lanterns(F,[s0+.9,s1-.9],2.65,{r:.32,d:1.15}); } };
  // upper floors: tall sash windows between piers, a cornice with brackets, team band, parapet
  const upper=(F,s0,s1,b,{n=null,cornice=1,team=1,deco=1}={})=>{ const k=b.wall, top=b.top, nw=n??Math.max(2,Math.round((s1-s0-1)/2.6)), ws=Array.from({length:nw},(_,i)=>s0+(s1-s0)*(i+.5)/nw), holes=[];
    for(let f=0;f<b.fl-1;f++){ const y=GF+f*UF+2.2; ws.forEach(s=>holes.push([s-.85,s+.85,y-1.35,y+1.35])); }
    skin(F,s0+.05,s1-.05,GF-.15,top-.05,{...brick(k),holes});
    for(let f=0;f<b.fl-1;f++){ const y=GF+f*UF+2.2; ws.forEach(s=>{ CK.latwin(F,s-.75,s+.75,y-1.25,y+1.25,{nx:2,ny:2,warm:.2}); F.bb(L,s-1.0,s+1.0,y-1.6,y-1.35,0,.45,shade(TRIM[k],.05)); if(deco) F.bb(L,s-.95,s+.95,y+1.35,y+1.55,0,.35,shade(TRIM[k],.05)); }); }
    if(cornice) CK.painted(L,F,s0,s1,top-.95,top-.45,0,.28); };
  // plain side or back wall
  const plain=(F,s0,s1,b,{doors=[],wins=[]}={})=>{ const k=b.wall,holes=[...doors.map(s=>[s-.7,s+.7,0,2.6]),...wins.map(([s,y])=>[s-.7,s+.7,y-1,y+1])]; skin(F,s0+.05,s1-.05,.05,b.top-.05,{...brick(k),holes}); doors.forEach(s=>pdoor(F,s,[90,96,92],{w:1.3,h:2.5})); wins.forEach(([s,y])=>win(F,s,y,1.2,1.8,{nx:1,ny:2,warm:.1,q:TRIM[k]})); F.bb(L,s0,s1,b.top-.3,b.top,0,.3,shade(TRIM[k],.05)); };
  // shaped parapets over the street front: stepped gable, raised name panel, tall false front
  const parapet=(F,s0,s1,b,{}={})=>{ const k=b.wall,c=(s0+s1)/2,w=s1-s0,t=b.top,cap=(a,e,y)=>F.bb(L,a-.12,e+.12,y-.05,y+.25,-.1,.45,shade(TRIM[k],.05));
  };
  // dark membrane tiles on a flat roof, with a hatch and a brick chimney on the party wall
  const deck=(x0,x1,z0,z1,y,dark)=>{ const D=[],q=dark?[[84,88,92],[76,80,84],[92,96,100]]:[[104,108,110],[96,100,104],[112,116,118]]; for(let x=x0+.5;x<x1-.6;x+=1.5) for(let z=z0+.5;z<z1-.6;z+=1.5) D.push([at(GEO(Math.min(1.42,x1-.5-x),.08,Math.min(1.42,z1-.5-z)),x+Math.min(1.42,x1-.5-x)/2,y+.04,z+Math.min(1.42,z1-.5-z)/2),shade(pick(q),.1)]); mesh(D);
    if(!dark&&x1-x0>7) CK.solarheater(x0+3.4,y+.08,z0+3,{n:2,w:2.1}); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  return {L,Q,brick,awning,shop,upper,plain,parapet,deck,flush};
}
// the whole block; opt.only limits which buildings, opt.fronts draws shop fronts, opt.tower the clock tower
function block(H,K,S,{fronts=1,tower=1,roofs:rf=1,part='',only='ABCDEFG',upto=1}={}){
  const {m,face,block:blk,flat,unit,bb,shade,mesh,trim}=H, CK=CN(H), RF=roofs(CK);
  for(const id of only.split('').flatMap(c=>BLD[c.toLowerCase()]&&c!==c.toLowerCase()?[c,c.toLowerCase()]:[c])){ const b=BLD[id], X=face('x',b.x1), Z=face('z',b.z1), N=flip(face('z',b.z0)), B=flip(face('x',b.x0)); blk(b.x0,b.x1,b.z0,b.z1,0,b.top*upto,m.slab);
    if(b.face.includes('x')){ if(fronts) S.shop(X,b.z0,b.z1,b,{door:id==='A'?b.z1-2.6:null}); S.upper(X,b.z0,b.z1,b); if(b.ped) S.parapet(X,b.z0,b.z1,b); } else S.plain(X,b.z0,b.z1,b,{doors:id==='G'?[-12]:[]});
    if(b.face.includes('z')){ if(fronts) S.shop(Z,b.x0,b.x1,b,{door:id==='A'?b.x1-2.6:null}); S.upper(Z,b.x0,b.x1,b); if(b.ped) S.parapet(Z,b.x0,b.x1,b); } else S.plain(Z,b.x0,b.x1,b);
    S.plain(N,b.x0,b.x1,b,{wins:id==='D'?[[0,7.4],[6,7.4]]:[]}); S.plain(B,b.z0,b.z1,b,{doors:id==='F'||id==='G'?[b.z0+3]:[],wins:id==='F'?[[8,3.6]]:[]});
    if(rf){ const r=RF[id]; let y; if(r){ const d=part.includes(id)?CK.roofframe({...r,part:id==='C'?0:.5}):CK.tileroof(r); y=d.top; if(r.kind==='skirt') S.deck(d.x0-.3,d.x1+.3,d.z0-.3,d.z1+.3,y,1); } else { y=flat(b.x0,b.x1,b.z0,b.z1,b.top,{p:.5,o:.12}); S.deck(b.x0,b.x1,b.z0,b.z1,y,b.dark); }
      if(id==='C'){ unit(1.2,y,-5,2.6,1.3,3.2,2); CK.solarheater(6.6,y+.08,-5,{n:2,w:2.0}); }
      if(id==='G'){ [-9,-6].forEach(x=>bb(S.L,x-1.0,x+1.0,y,y+.4,-12,-8,[176,182,186])); unit(-15,y,-7,2.4,1.2,3.0,2); trim(face('x',b.x1),b.z0+.2,b.z1-.2,b.top-.6,.4); } } }
  if(tower) clock(H,K,S);
}
// the clock tower on the corner building
function clock(H,K,S,{upto=1,faces=1,cap=1}={}){
  const {m,face,skin,bb,shade,pick,mesh,at,GEO,add,cy,THREE,roof,trim,bx}=H, CK=CN(H), RF=roofs(CK), {L,Q}=S, st={tw:1.2,th:.9,cols:WALL.stone,mt:m.any}, top=TY0+(TB-TY0)*upto;
  bx(TX0,TX1,TY0-.5,Math.min(TY1,top),TZ0,TZ1,m.slab); const X=face('x',TX1),Z=face('z',TZ1),N=flip(face('z',TZ0)),B=flip(face('x',TX0));
  [[X,TZ0,TZ1],[Z,TX0,TX1],[N,TX0,TX1],[B,TZ0,TZ1]].forEach(([F,a,b])=>{ skin(F,a+.05,b-.05,TY0,Math.min(TY1,top)-.05,{...st,holes:[[(a+b)/2-.45,(a+b)/2+.45,TY0+1.5,TY0+3.6]]}); H.glaze(F,(a+b)/2-.45,(a+b)/2+.45,TY0+1.5,TY0+3.6,1,2,{warm:.1,fr:0});
    [a+.2,b-.2].forEach(s=>F.bb(L,s-.25,s+.25,TY0,Math.min(TY1,top),0,.3,shade(WALL.stone[1],.04)));
    if(top>=TY1){ if(faces){ const c=(a+b)/2,yc=TY1-2.8; const g=[]; F.bb(L,c-1.6,c+1.6,yc-1.6,yc+1.6,0,.25,shade(TRIM.stone,.04));
      Q.push([F.ax==='x'?at(cy(1.35,1.35,.12,24),F.p+(F.fl?-.32:.32),yc,c,0,0,Math.PI/2):at(cy(1.35,1.35,.12,24),c,yc,F.p+(F.fl?-.32:.32),Math.PI/2,0,0),[246,240,222]]);
      for(let i=0;i<12;i++){ const t=i/12*2*Math.PI,r=1.12,s=c+Math.sin(t)*r,y=yc+Math.cos(t)*r; F.bb(L,s-.07,s+.07,y-.07,y+.07,.36,.42,[30,30,32]); }
      F.bar(L,[c,yc],[c,yc+.9],.11,.46,[28,28,30]); F.bar(L,[c,yc],[c+.62*(F.ax==='x'?-1:1)*(F.fl?-1:1),yc-.25],.13,.46,[28,28,30]); } } });
  if(top>TY0+9) [[X,TCZ],[Z,TCX]].forEach(([F,c])=>CK.painted(L,F,c-2.2,c+2.2,TY0+8.4,TY0+9,0,.4));
  if(top>=TB&&cap){ // tiled eave over the clocks, then an open bell loft on red columns under an upswept roof
    const y=CK.tileroof(RF.S).top; loft(CK); CK.tileroof(RF.T); L.push([at(cy(.5,.85,1.3,14),TCX,TB-1.0,TCZ),[176,140,64]],[at(cy(.1,.1,1.4,8),TCX,TB+.2,TCZ),[70,60,44]]);
    [[-1,0],[1,0],[0,-1],[0,1]].forEach(([i,j])=>{ const a=[TCX+(i?i*1.6:-1.6),TCZ+(j?j*1.6:-1.6)],b=[TCX+(i?i*1.6:1.6),TCZ+(j?j*1.6:1.6)]; CK.beam(L,[a[0],y+.8,a[1]],[b[0],y+.8,b[1]],.13,.13,RDC); for(let k=1;k<6;k++){ const x=a[0]+(b[0]-a[0])*k/6,z=a[1]+(b[1]-a[1])*k/6; bb(L,x-.05,x+.05,y-.05,y+.8,z-.05,z+.05,RDC); } CK.beam(L,[a[0],TB+.15,a[1]],[b[0],TB+.15,b[1]],.2,.5,[84,104,88]); }); }
}

registerBuilding({ id:'cn-shop-mainstreet', name:'Old Shophouse Row', role:'Storefronts · 4 × 4 tiles', dist:90, ty:13, seed:1151,

build(H){
  const K=shopKit(H), S=street(H,K); block(H,K,S);
  // upright blade signs between the shops, facing up and down the street
  { const CK=CN(H), X=H.face('x',XF), Z=H.face('z',ZF); [[X,10.4,13.6,'药店'],[X,-.4,9.6,'书店'],[X,-8.4,13.0,'五金'],[X,-15.2,9.4,'茶馆']].forEach(([F,s,y,t])=>CK.vsign(F,s,y,t,{size:1.45,out:.35})); CK.vsign(Z,-5.0,9.8,'鞋店',{size:1.45,out:.35}); CK.hsign(Z,-16,6.05,'菜市场',{size:1.25}); CK.vsign(X,TCZ,24.2,'商业',{size:1.7}); CK.vsign(Z,TCX,24.2,'商业',{size:1.7}); }
  S.flush();
},

// 1: one slab for the block, the first steel of the corner building and the party walls started
build1(H){
  const {m,block:blk,steelframe,siteboard,bb,shade,pick,mesh,skin,face,PRIMER}=H, L=[];
  blk(X0,XF,Z0,ZF,0,.45,m.slab); steelframe(BLD.A.x0+.4,XF-.4,BLD.A.z0+.4,ZF-.4,BLD.A.top,{nx:3,nz:2,floors:3,upto:.25});
  const br={tw:1.15,th:.8,mt:m.any}; skin(flip(face('z',Z0)),X0+.05,XF-.05,.45,2.0,{...br,cols:WALL.red}); skin(flip(face('x',X0)),Z0+.05,ZF-.05,.45,1.6,{...br,cols:WALL.red}); skin(face('z',-1),-4,XF-.4,.45,2.4,{...br,cols:WALL.red});
  for(let i=0;i<6;i++){ const x=-10+(i%3)*1.7,z=-6+(i>>1&1)*1.7+(i>2?4:0); bb(L,x-.7,x+.7,.45,.6,z-.7,z+.7,[150,120,90]); for(let j=0;j<5;j++) bb(L,x-.6,x+.6,.6+j*.2,.78+j*.2,z-.6,z+.6,shade(pick(i%2?WALL.buff:WALL.red),.1)); }
  for(let j=0;j<3;j++) bb(L,0,8,.45+j*.28,.7+j*.28,-12+j*.05,-10.6,shade(pick(PRIMER),.2));
  { const CK=CN(H); [[1,4],[3.2,4],[1,1.6]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.45,.62,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.62+j*.36,.95+j*.36,z-.85,z+.85,shade(pick(CK.GREY_TILE),.22)); }); }
  mesh(L); siteboard(XF+1.0,-3,0);
},

// 2: frames for every shop, the front buildings framed to the roof, scaffold on the street, tower frame begun
build2(H){
  const {m,block:blk,steelframe,siteboard,scaffold,skin,face}=H, CK=CN(H), RF=roofs(CK); 'ABCDEF'.split('').forEach(k=>CK.roofframe({...RF[k],deck:0})); CK.roofframe({...RF.S,deck:0});
  blk(X0,XF,Z0,ZF,0,.45,m.slab);
  for(const id of 'ABbCDdEeFG'){ const b=BLD[id]; steelframe(b.x0+.3,b.x1-.3,b.z0+.3,b.z1-.3,b.top-.6,{nx:Math.max(1,Math.round((b.x1-b.x0)/5)),nz:Math.max(1,Math.round((b.z1-b.z0)/5)),floors:b.fl,brace:id==='A'}); }
  steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TY1,{nx:1,nz:1,floors:6,brace:0});
  const br=k=>({tw:1.15,th:.8,cols:WALL[k],mt:m.any}); skin(flip(face('z',Z0)),-4,XF-.05,.45,7,br('paint')); skin(flip(face('x',X0)),Z0+.05,ZF-.05,.45,5.4,br('red')); skin(face('z',-1),-4,XF-.4,.45,BLD.B.top,br('red')); skin(face('z',7),-4,XF-.4,.45,BLD.B.top,br('stone'));
  scaffold(face('z',ZF),-12,-4.4,9); siteboard(XF+1.2,-5,0);
},

// 3: the block closed in, shop fronts boarded and unsigned, awnings missing, the clock tower still without clocks and roof
build3(H){
  const {m,face,bb,scaffold,siteboard,steelframe}=H, K=shopKit(H), S=street(H,K);
  block(H,K,S,{fronts:0,tower:0,part:'BCE'});
  // boarded shop fronts: plywood over the openings
  for(const id of 'ABCDEF'){ const b=BLD[id]; const Fs=[]; if(b.face.includes('x')) Fs.push([face('x',b.x1),b.z0,b.z1]); if(b.face.includes('z')) Fs.push([face('z',b.z1),b.x0,b.x1]);
    Fs.forEach(([F,a,c])=>{ F.bb(S.L,a,c,0,GF-.2,-.1,.1,[60,62,60]); for(let s=a+.4;s<c-.4;s+=1.22) F.bb(S.L,s,Math.min(c-.4,s+1.18),.1,4.0,.1,.18,H.shade([200,170,120],.15)); }); }
  clock(H,K,S,{upto:.78,faces:0}); steelframe(TX0+.3,TX1-.3,TZ0+.3,TZ1-.3,TB,{nx:1,nz:1,floors:6,brace:0,upto:1});
  { const CK=CN(H), RF=roofs(CK); CK.roofframe({...RF.S,deck:0}); loft(CK); CK.roofframe({...RF.T,part:.4}); }
  scaffold(face('x',XF),-16,-1.4,BLD.C.top-1.5); siteboard(XF+1.2,10,0);
  S.flush(); clean(H);
},

// 1: burnt out: roofs fallen in, fronts gutted, the tower cracked open with its roof gone, awnings burnt
destroyed1(H){
  const {m,face,broken,rubble,scorch,bb,bg,shade,pick,mesh,at,GEO,BURNT,trim,add,cy}=H, CK=CN(H), RF=roofs(CK), L=[];
  scorch(X0,XF+1,Z0,ZF+1); const C=k=>[...WALL[k].map(c=>c.map(v=>v*.62)),...BURNT];
  for(const id of 'ABbCDdEeFG'){ const b=BLD[id], hf=s=>b.top*(.55+.35*Math.abs(Math.sin(s*.5+b.x0)))-(b.fl===1?1:0);
    if(b.face.includes('x')||id==='G') broken(face('x',b.x1),b.z0,b.z1,s=>Math.max(0,hf(s)-(id==='A'&&s>12?6:0)),{cols:C(b.wall)}); if(b.face.includes('z')) broken(face('z',b.z1),b.x0,b.x1,s=>hf(s)*.9,{cols:C(b.wall)});
    if(id==='D'||id==='G') broken(flip(face('z',b.z0+.45)),b.x0,b.x1,s=>hf(s),{cols:C(b.wall)}); if(id==='F'||id==='G') broken(flip(face('x',b.x0+.45)),b.z0,b.z1,s=>hf(s)*.8,{cols:C(b.wall)});
    rubble(b.x0+.3,b.x1-.3,b.z0+.3,b.z1-.3,Math.min(3,b.top*.22),Math.round((b.x1-b.x0)*(b.z1-b.z0)/3),{ember:.06}); }
  // party walls standing higher than the fronts
  broken(face('z',-1),-4,XF-.4,s=>BLD.C.top-2-Math.max(0,s-4)*.9,{cols:C('buff')}); broken(face('z',7),-4,XF-.4,s=>BLD.A.top-3-Math.max(0,s-2)*.7,{cols:C('stone')});
  // the clock tower: three walls up to the clock level, the clock face hanging, the copper roof down in the street
  { const sc=WALL.stone.map(c=>c.map(v=>v*.7)); bb(L,TX0,TX1,0,TY0,TZ0,TZ1,[60,56,52]); broken(face('x',TX1),TZ0,TZ1,s=>TY1-3-(s-12)*.8,{cols:sc}); broken(face('z',TZ1),TX0,TX1,s=>TY1-2-Math.abs(s-9)*1.2,{cols:sc}); broken(flip(face('x',TX0+.45)),TZ0,TZ1,s=>TY1-5,{cols:sc});
    L.push([at(cy(1.35,1.35,.14,24),XF+.3,TY1-6,13.8,.3,0,Math.PI/2+.25),[200,194,176]]); trim(face('z',TZ1),TX0+.3,TX1-1.2,TY1-1.0-3,.3);
    CK.brokenroof({...RF.T,x0:9.6,x1:13.0,z0:6.8,z1:10.2,y:1.5,h:2.4,over:.8,sag:.5,keep:.7,drop:1.5}); }
  [['B',4.6],['C',8.6],['D',5.6],['E',5.2],['F',4.6]].forEach(([k,y])=>{ const r=RF[k]; CK.brokenroof({...r,x0:r.x0+.6,x1:r.x1-.6,z0:r.z0+.5,z1:r.z1-.5,y,h:r.h*.85,sag:.9,keep:.45,drop:y-.4}); }); CK.tilefall(XF-.4,XF+2.2,-14,5,60,CK.GREY_TILE,.5);
  mesh(L); clean(H);
},

// 2: low heap; the stump of the clock tower and the green copper roof in the rubble remain
destroyed2(H){
  const {m,face,broken,rubble,scorch,bb,shade,pick,mesh,BURNT}=H, CK=CN(H), RF=roofs(CK), L=[];
  scorch(X0,XF+1,Z0,ZF+1); const C=k=>[...WALL[k].map(c=>c.map(v=>v*.6)),...BURNT];
  broken(flip(face('z',Z0+.45)),X0,XF,s=>1.4+Math.abs(Math.sin(s*.6))*.9,{cols:C('paint')}); broken(flip(face('x',X0+.45)),Z0,ZF,s=>1.6+Math.abs(Math.sin(s*.4)),{cols:C('red')}); broken(face('x',XF),Z0,7,s=>.9+Math.abs(Math.sin(s)),{cols:C('buff')});
  rubble(X0+.3,XF-.3,Z0+.3,ZF-.3,3.0,460);
  broken(face('x',TX1),TZ0,TZ1,s=>5.6-(s-12)*.6,{cols:WALL.stone.map(c=>c.map(v=>v*.7))}); broken(face('z',TZ1),TX0,TX1,s=>5.0-Math.abs(s-9)*.5,{cols:WALL.stone.map(c=>c.map(v=>v*.7))});
  CK.brokenroof({...RF.T,x0:9.4,x1:12.8,z0:4.6,z1:8.0,y:1.0,h:2.2,over:.8,sag:.6,keep:.65,drop:.9}); CK.tilefall(X0,XF,Z0,ZF,260,CK.GREY_TILE,2.0);
  mesh(L); clean(H);
}});
}
