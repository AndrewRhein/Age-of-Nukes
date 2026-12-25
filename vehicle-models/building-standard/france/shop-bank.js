// French bank (fr-shop-bank), 4 x 4 tiles: the same plan as `shop-bank`. Kept: the hall with arched windows and a cut-off corner entrance,
// the teller wing with its drive-up canopy, the office block behind, the square clock tower at the back end and the flag.
// French: a provincial bank of the 1900s. Cream stone with a channelled base, a slate mansard with round dormers, BANQUE on two stone gables,
// a domed slate rotunda with a zinc finial over the corner door, a slate bell-shaped dome on the clock tower, CAISSE on a glass and iron canopy.
{
// ---------- shared by every state (metres) ----------
const HX0=-15, HX1=3, HZ0=-2, HZ1=15, CH=4, HE=10.5, HP=11.7, SB=1.4, FR=8.9;   // banking hall, chamfer, cornice, parapet, base and frieze lines
const OX0=-15, OX1=3, OZ0=-15, OZ1=-2, OE=7.8;                                // back office block
const TX0=3, TX1=9, TZ0=-9, TZ1=4, TE=6.0;                                    // teller wing
const WX0=3, WX1=9, WZ0=-15, WZ1=-9, WE=18.4, WB=21.0, WT=26.0;                // clock tower: shaft top, belfry top, roof tip
const KX0=9, KX1=16, KZ0=-12, KZ1=3, KY0=5.0, KY1=6.3, KI=12.6;               // drive-up canopy, island line
const CXc=HX1-CH/2, CZc=HZ1-CH/2;                                              // centre of the cut-off corner
const HWZ=[-12.6,-9.1,-5.6,-2.1], HWX=[5.6,9.0];                              // arched hall windows: on the +Z face (x), on the +X face (z)
const BRICK=[[214,202,174],[206,193,164],[222,211,186],[198,186,158],[217,206,180]], STONE=[[234,224,200],[226,215,190],[240,231,210],[230,219,195]];   // cream limestone, paler trims
const GRAN=[[188,176,150],[178,166,140],[196,185,160],[170,158,133]], GILT=[226,204,150];                                                                 // darker stone base, letter colour
const SIGNQ=[104,34,42];
const RC=H=>H._fr||(H._fr=window.FR(H));
// every sheet-metal roof, shared by all states
const RF=C=>({ hall:{x0:-13.6,x1:-1.6,z0:-.4,z1:11.6,y:HE+1.5,h:5.4,h1:3.9,run:1.3,over:.45,kind:'mansard',ax:'z',mat:'slate',top:'zinc',band:0,s:.8,fine:.9,crest:.6}, office:{x0:OX0,x1:OX1,z0:OZ0,z1:OZ1-.3,y:OE+.1,h:2.6,run:1.0,over:.3,kind:'skirt',mat:'slate',band:0,s:.8,fine:.9} });
const TUX=.1, TUZ=12.1;                                                                                                                                    // corner turret
// draw something round the origin and carry it into a group
const into=(H,g,fn)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>{ if(o!==g) g.add(o); }); return g; };
const BRZ=[110,84,52], DK=[44,48,52], LT=[255,226,160], W=[246,244,238], FR2=[70,84,78];

const kit=(H,par=H.root)=>{ const {m,R,shade,pick,GEO,bb,at,add,merge,PI,GLASS,WARM,bg,cy,THREE,V}=H, mesh=(L,mt=m.any)=>L.length?add(merge(L),mt,0,0,0,par):null;
  const flip=F=>({ax:F.ax,p:F.p,fl:1,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt)});
  const cut=(P,holes)=>{ for(const [p,q,u,v] of holes) P=P.flatMap(([A,B,C,D])=>p>=B||q<=A||u>=D||v<=C?[[A,B,C,D]]:[[A,Math.max(A,p),C,D],[Math.min(B,q),B,C,D],[Math.max(A,p),Math.min(B,q),C,Math.max(C,u)],[Math.max(A,p),Math.min(B,q),Math.min(D,v),D]]).filter(([A,B,C,D])=>B-A>.07&&D-C>.07); return P; };
  const course=(F,s0,s1,y0,y1,{len=1.5,h=.62,cols=BRICK,holes=[],d0=.03,d1=.15,gap=.05,v=.1,mt=m.any,stag=.5,jit=.2,top=null}={})=>{ const L=[],rows=Math.max(1,Math.round((y1-y0)/h)),rh=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*rh; let s=s0-(j%2)*stag*len; while(s<s1-.02){ const l=len*(1-jit/2+R()*jit),a=Math.max(s0,s),b=Math.min(s1,s+l); s+=l; if(b-a<.06) continue; const up=top?Math.min(c+rh,top((a+b)/2)):c+rh; if(up-c<.06) continue; const q=shade(pick(cols),v); cut([[a,b,c,up]],holes).forEach(([A,B,C,D])=>F.bb(L,A+gap/2,B-gap/2,C+gap/2,D-gap/2,d0,d1+(R()-.5)*.02,q)); } } mesh(L,mt); };
  const stone=(F,s0,s1,y0,y1,o={})=>course(F,s0,s1,y0,y1,{len:1.5,h:.7,cols:STONE,v:.08,jit:.2,...o});
  const C=RC(H), word=(F,str,c,y,size,{q=GILT,d0=.16,d1=.3}={})=>{ const L=[]; C.letters(L,H.face(F.ax,F.p),c,y,str,size,q,{d0,d1}); mesh(L,m.sign); };
  // stone frieze: panels with raised blocks between plain fields
  const majol=(F,s0,s1,y0,y1)=>{ const L=[],n=Math.round((s1-s0)/.75),e=(s1-s0)/n; F.bb(L,s0,s1,y0,y1,.0,.06,[150,138,116]); for(let i=0;i<n;i++){ const a=s0+i*e; if(i%2) F.bb(L,a+.04,a+e-.04,y0+.05,y1-.05,.05,.16,shade(pick(BRICK),.08)); else [0,1,2].forEach(k=>F.bb(L,a+.05+k*e/3,a+(k+.8)*e/3,y0+.05,y1-.05,.05,.3,shade(pick(STONE),.05))); } mesh(L); };
  // stone gable: a straight attic b high with a low curved pediment h high on it and a zinc coping
  const koko=(F,c,w,y0,b,h,{depth=.8,cols=BRICK,med=1,q=1}={})=>{ const pr=t=>(Math.sqrt(Math.max(0,1-(.86*t)**2))-.51)/.49, top=s=>y0+b+h*Math.max(0,pr(Math.min(1,Math.abs(s-c)/(w/2)))), L=[],B=[],n=Math.max(8,Math.round(w/.55)),e=w/n;
    for(let i=0;i<n;i++) F.bb(B,c-w/2+i*e,c-w/2+(i+1)*e,y0,Math.min(top(c-w/2+i*e),top(c-w/2+(i+1)*e)),-depth,.02,[120,114,102]); mesh(B); course(F,c-w/2,c+w/2,y0,y0+b+h,{cols,top:s=>top(s)-.12,len:1.1,h:.55});
    for(let i=0;i<n*2;i++){ const a=c-w/2+i*e/2,d=a+e/2,y=top((a+d)/2),dy=Math.abs(top(a)-top(d)); F.bb(L,a-.02,d+.02,y-.22-dy/2,y+.12+dy/2,-depth-.05,.4,shade(pick(STONE),.05).map(v=>v*q)); F.bb(L,a-.02,d+.02,y+.12+dy/2,y+.22+dy/2,-depth-.12,.5,shade([164,172,177],.06).map(v=>v*q)); }
    [-1,1].forEach(o=>{ for(let y=y0;y<y0+b;y+=.6) F.bb(L,c+o*(w/2-.1)-.42,c+o*(w/2-.1)+.42,y+.02,Math.min(y0+b,y+.6)-.02,-depth-.05,.36,shade(pick(STONE),.05).map(v=>v*q)); if(med){ F.bb(L,c+o*(w/2-.1)-.5,c+o*(w/2-.1)+.5,y0+b,y0+b+.3,-depth-.1,.5,shade(STONE[2],.04)); F.bb(L,c+o*(w/2-.1)-.3,c+o*(w/2-.1)+.3,y0+b+.3,y0+b+1.1,-.5,.2,shade(STONE[0],.04)); } });
    if(med) for(let k=-2;k<=2;k++) F.bb(L,c+k*.42-.15,c+k*.42+.15,y0+b+.1,y0+b+.9-Math.abs(k)*.14,.1,.3,shade(STONE[1],.05)); mesh(L); };
  const tilesH=(x0,x1,z0,z1,y,{w=1.5,d=2.3,cols=[[184,182,176],[174,172,166],[192,190,184]],h=.08,v=.08,gap=.06}={})=>{ const L=[],nx=Math.max(1,Math.round((x1-x0)/w)),nz=Math.max(1,Math.round((z1-z0)/d)); for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(L,x0+i*(x1-x0)/nx+gap/2,x0+(i+1)*(x1-x0)/nx-gap/2,y,y+h,z0+j*(z1-z0)/nz+gap/2,z0+(j+1)*(z1-z0)/nz-gap/2,shade(pick(cols),v)); mesh(L); };
  // round-arched window: panes in a stone surround, beaded arch, keystone, sill; returns the holes to leave in the brick
  const arch=(F,s,y0,y1,w=2.0,{glass=1}={})=>{ const r=w/2,yc=y1-r,B=[],Q=[],L=[],rows=Math.round((yc-y0)/.8),rh=(yc-y0)/rows,holes=[[s-r-.32,s+r+.32,y0-.3,yc]];
    if(glass){ F.bb(B,s-r,s+r,y0,yc,-.04,.04,[14,16,18]); for(let i=0;i<3;i++) for(let j=0;j<rows;j++) F.bb(Q,s-r+i*w/3+.07,s-r+(i+1)*w/3-.07,y0+j*rh+.07,y0+(j+1)*rh-.07,.03,.09,shade(pick(R()<.15?WARM:GLASS),.4));
      for(let k=0;k<4;k++){ const a=yc+k*r/4,b=yc+(k+1)*r/4,hw=Math.sqrt(Math.max(0,r*r-((a+b)/2-yc)**2)); F.bb(B,s-hw,s+hw,a,b,-.04,.04,[14,16,18]); F.bb(Q,s-hw+.07,s+hw-.07,a+.05,b-.05,.03,.09,shade(pick(GLASS),.4)); }
      F.bb(L,s-.05,s+.05,y0,y1,0,.14,FR2); F.bb(L,s-r,s+r,yc-.05,yc+.05,0,.14,FR2); } else F.bb(B,s-r,s+r,y0,yc+r*.9,-.1,.02,[14,16,18]);
    for(let k=0;k<6;k++){ const a=yc+k*(r+.3)/6,b=yc+(k+1)*(r+.3)/6,hw=Math.sqrt(Math.max(0,(r+.3)**2-((a+b)/2-yc)**2)); holes.push([s-hw,s+hw,a,b]); }
    // stone jambs and a beaded arch of voussoirs
    [-1,1].forEach(o=>{ for(let y=y0;y<yc-.05;y+=.7) F.bb(L,s+o*r+(o>0?0:-.32),s+o*r+(o>0?.32:0),y+.03,Math.min(yc,y+.7)-.03,0,.2,shade(pick(STONE),.06)); });
    for(let k=0;k<=8;k++){ const t=k/8*PI,x=s-Math.cos(t)*(r+.16),y=yc+Math.sin(t)*(r+.16),e=k===4?.32:.19; F.bb(L,x-e,x+e,y-e,y+e+(k===4?.15:0),0,k===4?.3:.22,shade(pick(STONE),.06)); }
    F.bb(L,s-r-.45,s+r+.45,y0-.3,y0,0,.42,shade(STONE[0],.05)); mesh(B); if(Q.length) mesh(Q,m.pane); mesh(L); return holes; };
  // sash window with a stone lintel and sill
  const sash=(F,s,y,w=1.3,h=2.0)=>{ const B=[],Q=[],L=[]; F.bb(B,s-w/2,s+w/2,y,y+h,-.04,.04,[14,16,18]); for(let i=0;i<2;i++) for(let j=0;j<2;j++) F.bb(Q,s-w/2+i*w/2+.07,s-w/2+(i+1)*w/2-.07,y+j*h/2+.07,y+(j+1)*h/2-.07,.03,.09,shade(pick(R()<.15?WARM:GLASS),.4)); F.bb(L,s-w/2,s+w/2,y+h/2-.05,y+h/2+.05,0,.14,W);
    F.bb(L,s-w/2-.25,s+w/2+.25,y+h,y+h+.35,0,.22,shade(pick(STONE),.05)); F.bb(L,s-w/2-.2,s+w/2+.2,y-.2,y,0,.32,shade(pick(STONE),.05)); mesh(B); mesh(Q,m.pane); mesh(L); return [s-w/2-.05,s+w/2+.05,y-.05,y+h+.05]; };
  // stone cornice with dentils
  const cornice=(F,s0,s1,y)=>{ const L=[]; F.bb(L,s0-.2,s1+.2,y,y+.2,0,.45,shade(STONE[0],.04)); for(let s=s0+.1;s<s1-.1;s+=.42) F.bb(L,s,s+.22,y+.2,y+.42,0,.38,shade(pick(STONE),.05)); F.bb(L,s0-.35,s1+.35,y+.42,y+.66,0,.7,shade(STONE[2],.04)); F.bb(L,s0-.45,s1+.45,y+.66,y+.82,0,.82,shade(STONE[1],.04)); mesh(L); };
  const lamp=(F,s,y)=>{ const L=[],Q=[]; F.bb(L,s-.12,s+.12,y-.2,y+.9,0,.15,DK); F.bb(L,s-.25,s+.25,y+.2,y+.95,.15,.6,DK); F.bb(Q,s-.18,s+.18,y+.28,y+.85,.2,.55,LT); mesh(L); mesh(Q,m.sign); };
  const clock=(F,s,y,r=1.5)=>{ const L=[],Q=[],n=24; for(let i=0;i<n;i++){ const t=i/n*2*PI; F.bb(L,s+Math.cos(t)*(r+.12)-.17,s+Math.cos(t)*(r+.12)+.17,y+Math.sin(t)*(r+.12)-.17,y+Math.sin(t)*(r+.12)+.17,0,.3,shade(pick(STONE),.05)); }
    for(let k=-4;k<=4;k++){ const hw=Math.sqrt(r*r-(k*r/4.5)**2); F.bb(Q,s-hw,s+hw,y+k*r/4.5-r/9,y+k*r/4.5+r/9,.08,.18,[246,240,222]); }
    for(let i=0;i<12;i++){ const t=i/12*2*PI; F.bb(L,s+Math.cos(t)*r*.82-.07,s+Math.cos(t)*r*.82+.07,y+Math.sin(t)*r*.82-.07,y+Math.sin(t)*r*.82+.07,.18,.24,[30,30,30]); }
    F.bb(L,s-.06,s+.06,y,y+r*.72,.24,.3,[30,30,30]); F.bb(L,s,s+r*.5,y-.06,y+.06,.24,.3,[30,30,30]); mesh(L); mesh(Q,m.sign); };
  return {C,flip,cut,course,stone,word,majol,koko,tilesH,arch,sash,cornice,lamp,clock,mesh};
};
const faces=H=>{ const {face}=H, K=kit(H); return {HZp:face('z',HZ1), HXp:face('x',HX1), HXn:K.flip(face('x',HX0)), OZn:K.flip(face('z',OZ0)), OXn:K.flip(face('x',OX0)), OXp:face('x',OX1),
  TXp:face('x',TX1), TZp:face('z',TZ1), WXp:face('x',WX1), WZp:face('z',WZ1), WZn:K.flip(face('z',WZ0)), WXn:K.flip(face('x',WX0)), KZp:face('z',KZ1), KXp:face('x',KX1)}; };
// the cut-off corner: a group turned to face the viewer, with its own face object (local x along the bay, local z out)
const corner=H=>{ const g=H.group(CXc,0,CZc); g.rotation.y=Math.PI/4; const K=kit(H,g), F={ax:'z',p:0,bb:(L,a,b,c,d,e,f,q)=>H.bb(L,a,b,c,d,e,f,q),bx:(a,b,c,d,e,f,mt)=>H.add(H.box(b-a,d-c,f-e,0),mt,(a+b)/2,(c+d)/2,(e+f)/2,g)}; return {g,K,F,hw:CH*Math.SQRT2/2}; };
const prism=(H,pts,y0,y1,mt)=>{ const s=new H.THREE.Shape(pts.map(p=>new H.THREE.Vector2(p[0],-p[1]))),g=new H.THREE.ExtrudeGeometry(s,{depth:y1-y0,bevelEnabled:false}); g.rotateX(-Math.PI/2); g.translate(0,y0,0); return H.add(g,mt); };
const hallPlan=[[HX0,HZ0],[HX1,HZ0],[HX1,HZ1-CH],[HX1-CH,HZ1],[HX0,HZ1]];

const GZ=-7, GX=4.9;                                                           // gable centres on the two streets
const gable=(H,F,c,o)=>{ const K=kit(H); K.koko(F,c,8.6,HP-.25,2.3,1.2,o); K.C.hsign(F,c,HP+1.02,'BANQUE',{size:1.35,bg:SIGNQ,pad:.4}); };
// rotunda over the corner door: round stone drum with arched windows, slate dome, zinc lantern
const turret=(H,{roof=1}={})=>{ const {bb,mesh,shade,pick,at,cy,GEO,m}=H, C=RC(H), L=[], r=2.35, y0=HP-.3, y1=HP+2.7;
  L.push([at(cy(r-.1,r-.1,y1-HE,8),TUX,(HE+y1)/2,TUZ,0,Math.PI/8),[60,56,52]]);
  for(let k=0;k<8;k++){ const t=k/8*2*Math.PI, w=2*r*Math.tan(Math.PI/8), P=(g,yy,d,o,q)=>{ g.translate(o,0,d); g.rotateY(t); g.translate(TUX,yy,TUZ); L.push([g,q]); };
    for(let y=y0;y<y1-.1;y+=.6) for(const o of [-1,1]) P(GEO(w*.24,.56,.2),y+.3,r+.02,o*w*.38,shade(pick(STONE),.06)); P(GEO(w*.54,.6,.14),y0+.3,r,0,shade(pick(BRICK),.08)); P(GEO(w*.54,.45,.2),y1-.25,r,0,shade(pick(STONE),.06)); P(GEO(w*.5,1.75,.06),y0+1.5,r-.02,0,[70,104,112]); P(GEO(.08,1.75,.12),y0+1.5,r,0,[238,234,222]); P(GEO(w*.5,.08,.12),y0+1.7,r,0,[238,234,222]); P(GEO(w+.22,.32,.55),y1-.1,r+.1,0,shade(STONE[2],.05)); }
  mesh(L); if(roof) C.cloche(TUX,TUZ,y1+.05,r+.25,3.0,{n:8,prof:'dome',mat:'slate',fine:.62}); };
// ---- pieces shared between stages ----
// banking hall walls; parts lets the construction stage leave the entrance bay, cornice or a face unfinished
const hallWalls=(H,{entrance=1,cornX=1,glassX=1,upto=HP}={})=>{ const {m,bb,mesh,shade,pick,trim,GLASS}=H, K=kit(H), F=faces(H), L=[];
  // +Z street face: stone base, brick, arched windows, frieze with BANK, cornice, parapet
  let holes=[]; HWZ.forEach(x=>holes.push(...K.arch(F.HZp,x,SB+.5,7.9,2.0)));
  K.stone(F.HZp,HX0,HX1-CH,.05,SB,{holes,cols:GRAN}); K.course(F.HZp,HX0,HX1-CH,SB+.25,Math.min(upto,FR),{holes}); K.stone(F.HZp,HX0,HX1-CH,SB,SB+.25,{h:.25,len:2.2,holes});
  if(upto>=HE){ K.stone(F.HZp,HX0,HX1-CH,FR,FR+.4,{h:.4,len:1.8}); K.majol(F.HZp,HX0,HX1-CH,FR+.4,HE); K.cornice(F.HZp,HX0,HX1-CH,HE); K.course(F.HZp,HX0,HX1-CH,HE+.82,HP-.2,{}); bb(L,HX0-.1,HX1-CH,HP-.2,HP,HZ1-.1,HZ1+.35,shade(STONE[1],.04)); trim(F.HZp,HX0,HX1-CH,FR+.05,.32); }
  // +X side face above the teller wing: arched windows, same bands
  holes=[]; if(glassX) HWX.forEach(z=>holes.push(...K.arch(F.HXp,z,SB+.5,7.9,2.0))); else HWX.forEach(z=>holes.push(...K.arch(F.HXp,z,SB+.5,7.9,2.0,{glass:0})));
  K.stone(F.HXp,TZ1,HZ1-CH,.05,SB,{holes,cols:GRAN}); K.course(F.HXp,TZ1,HZ1-CH,SB+.25,Math.min(upto,FR),{holes}); K.stone(F.HXp,TZ1,HZ1-CH,SB,SB+.25,{h:.25,len:2.2,holes}); K.course(F.HXp,HZ0,TZ1,TE,Math.min(upto,FR),{});
  if(upto>=HE){ K.stone(F.HXp,HZ0,HZ1-CH,FR,FR+.4,{h:.4,len:1.8}); K.majol(F.HXp,HZ0,HZ1-CH,FR+.4,HE); if(cornX){ K.cornice(F.HXp,HZ0,HZ1-CH,HE); K.course(F.HXp,HZ0,HZ1-CH,HE+.82,HP-.2,{}); bb(L,HX1-.1,HX1+.35,HP-.2,HP,HZ0,HZ1-CH,shade(STONE[1],.04)); } trim(F.HXp,HZ0,HZ1-CH,FR+.05,.32); }
  if(upto>=HE){ gable(H,F.HZp,GZ); if(cornX) gable(H,F.HXp,GX); }
  // -X end: brick with two arched windows
  holes=[]; [3,9].forEach(z=>holes.push(...K.arch(F.HXn,z,SB+.5,7.9,2.0))); K.stone(F.HXn,HZ0,HZ1,.05,SB,{holes,cols:GRAN}); K.course(F.HXn,HZ0,HZ1,SB,Math.min(upto,HP),{holes}); if(upto>=HE) K.stone(F.HXn,HZ0,HZ1,FR,HE,{h:.8,len:1.8,d0:.15,d1:.3});
  // the entrance bay on the cut corner
  const C=corner(H), hw=C.hw; if(entrance){ const P=[],Q=[],B=[];
    C.K.stone(C.F,-hw,hw,.05,HE,{holes:[[-2.4,2.4,0,6.9]]});
    // portal: pilasters, round arch, bronze doors, transom, steps
    C.F.bb(B,-1.3,1.3,.6,5.2,-.04,.02,[14,16,18]); [-1.2,.05].forEach(s=>{ C.F.bb(P,s,s+1.15,.6,3.6,.02,.12,BRZ); C.F.bb(P,s+.2,s+.95,1.6,3.3,.12,.16,[96,140,150]); }); C.F.bb(P,-1.3,1.3,3.6,3.75,.02,.16,BRZ);
    for(let k=0;k<3;k++){ const hwk=Math.sqrt(1.3*1.3-(k*.45+.2)**2); C.F.bb(Q,-hwk+.1,hwk-.1,3.85+k*.45,4.25+k*.45,.02,.08,shade(pick(GLASS),.4)); }
    [-1,1].forEach(o=>{ for(let y=.6;y<5.0;y+=.7) C.F.bb(P,o*1.3+(o>0?0:-.55),o*1.3+(o>0?.55:0),y+.03,y+.67,0,.45,shade(pick(STONE),.05)); C.F.bb(P,o*1.85-.35,o*1.85+.35,.6,6.2,.3,.7,shade(STONE[2],.04)); C.F.bb(P,o*1.85-.45,o*1.85+.45,6.2,6.5,.3,.8,shade(STONE[0],.04)); });
    for(let k=0;k<=8;k++){ const t=k/8*Math.PI,x=-Math.cos(t)*1.55,y=3.6+Math.sin(t)*1.55,e=k===4?.34:.22; C.F.bb(P,x-e,x+e,y-e,y+e,0,.4,shade(pick(STONE),.05)); }
    C.F.bb(P,-2.4,2.4,6.5,6.9,0,.9,shade(STONE[2],.04)); for(let k=0;k<3;k++) C.F.bb(P,-2.3,2.3,.2*k,.2*(k+1),.45+(2-k)*.5,.95+(2-k)*.5,shade(pick(STONE),.04)); C.F.bb(P,-2.3,2.3,0,.6,.1,.5,shade(STONE[1],.04));
    C.K.lamp(C.F,-2.55,3.0); C.K.lamp(C.F,2.55,3.0); C.K.clock(C.F,0,8.0,.85);
    if(upto>=HE){ C.K.stone(C.F,-hw,hw,FR,HE,{h:.8,len:1.8,d0:.15,d1:.3}); C.K.cornice(C.F,-hw,hw,HE); C.K.course(C.F,-hw,hw,HE+.82,HP-.2,{}); C.F.bb(P,-hw,hw,HP-.2,HP,-.1,.35,shade(STONE[1],.04)); turret(H); }
    C.K.mesh(B); C.K.mesh(Q,m.pane); C.K.mesh(P); }
  // stone quoins on the outer corners
  [[HX0,HZ1],[HX1,HZ0]].forEach(([x,z])=>{ for(let y=SB;y<FR;y+=.96) bb(L,x-.3,x+.3,y,y+.46,z-.3,z+.3,shade(pick(STONE),.05)); });
  mesh(L);
};
const hallRoof=(H,{units=1}={})=>{ const {m,bb,mesh,shade,pick,unit}=H, K=kit(H), C=K.C, L=[];
  K.course(K.flip(H.face('z',HZ0)),HX0,HX1,OE,HE,{});
  K.tilesH(HX0+.3,HX1-.3,HZ0+.3,HZ1-CH,HE+.3,{cols:[[96,98,100],[106,108,110],[88,90,92]],w:1.4,d:1.4,gap:.1}); bb(L,HX0,HX1,HE+.1,HE+.3,HZ0,HZ1-CH,[40,40,40]);
  K.course(K.flip(H.face('z',HZ0+.1)),HX0,HX1,HE,HP,{}); K.course(K.flip(H.face('x',HX0+.1)),HZ0,HZ1,HE,HP,{});
  { const R=RF(C).hall; H.block(R.x0+.2,R.x1-.2,R.z0+.2,R.z1-.2,HE+.2,R.y+.05,m.slab); [[H.face('x',R.x1),R.z0,R.z1],[H.face('z',R.z1),R.x0,R.x1],[K.flip(H.face('x',R.x0)),R.z0,R.z1],[K.flip(H.face('z',R.z0)),R.x0,R.x1]].forEach(([G,a,b])=>K.course(G,a,b,HE+.3,R.y,{h:.55}));
    if(units){ C.seamroof(R); C.lucarne(R,'x+',-1.0,{w:1.5,h:2.3,top:'round'}); C.lucarne(R,'z+',-11.6,{w:1.5,h:2.3,top:'round'}); C.lucarne(R,'z+',-3.6,{w:1.5,h:2.3,top:'round'}); C.lucarne(R,'x-',5.6,{w:1.5,h:2.3,top:'round'}); C.cheminee(-13.0,.2,HE+1,HE+8.4,{w:1,d:2.2}); C.cheminee(-2.6,.4,HE+1,HE+8.0,{w:1,d:2.2}); } else C.roofframe({...R,part:.45}); }
  mesh(L);
};
const office=(H,{upto=OE,glass=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,unit}=H, K=kit(H), F=faces(H), L=[];
  block(OX0,OX1,OZ0,OZ1,0,upto,m.black);
  const row=(G,a,b,n)=>{ const H1=[]; for(let i=0;i<n;i++){ const s=a+(i+.5)*(b-a)/n; [1.6,4.9].forEach(y=>{ if(y+2<upto) H1.push(glass?K.sash(G,s,y):[s-.7,s+.7,y,y+2]); }); } return H1; };
  const h1=row(F.OZn,OX0+1,OX1-1,6); K.stone(F.OZn,OX0,OX1,.05,1.0,{holes:h1,cols:GRAN}); K.course(F.OZn,OX0,OX1,1.0,upto,{holes:h1});
  const h2=row(F.OXn,OZ0+1,OZ1-.5,4); K.stone(F.OXn,OZ0,OZ1,.05,1.0,{cols:GRAN,holes:[...h2,[-12.6,-11,0,3]]}); K.course(F.OXn,OZ0,OZ1,1.0,upto,{holes:[...h2,[-12.6,-11,0,3]]}); F.OXn.bb(L,-12.5,-11.1,.05,2.9,.02,.12,[86,60,44]); K.lamp(F.OXn,-13.1,2.3);
  K.course(F.OXp,TZ0,OZ1,TE,Math.min(upto,OE),{});
  if(upto>=OE){ { const t=K.C.seamroof(RF(K.C).office).top; K.tilesH(OX0+1,OX1-1,OZ0+1,OZ1-1.3,t-.03,{cols:[[96,98,100],[106,108,110],[88,90,92]],w:1.4,d:1.4,gap:.1}); K.C.lucarne(RF(K.C).office,'z-',-11,{w:1.3,h:1.9}); K.C.lucarne(RF(K.C).office,'z-',-5,{w:1.3,h:1.9}); unit(-6,t,-9,2.6,1.2,2.6,2); K.C.cheminee(-12.2,-5.5,t-.2,t+2.6,{w:.9,d:2.2}); } trim(F.OZn,OX0,OX1,OE-.55,.3); }
  mesh(L);
};
const tellerWing=(H,{done=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,GLASS}=H, K=kit(H), F=faces(H), L=[], Q=[];
  block(TX0,TX1,TZ0,TZ1,0,TE,m.black);
  // two teller bays on the canopy side: projecting stone surrounds, glass, stainless drawer trays
  const TB=[-5.6,-.6], holes=TB.map(z=>[z-1.5,z+1.5,.9,3.4]);
  K.stone(F.TXp,TZ0,TZ1,.05,1.0,{holes,cols:GRAN}); K.course(F.TXp,TZ0,TZ1,1.0,TE-.9,{holes}); K.stone(F.TXp,TZ0,TZ1,TE-.9,TE,{h:.45,len:1.6});
  TB.forEach(z=>{ F.TXp.bb(L,z-1.45,z+1.45,.9,3.4,-.05,.04,[14,16,18]); if(done){ F.TXp.bb(Q,z-1.35,z+1.35,1.5,3.3,.02,.08,shade(pick(GLASS),.4)); F.TXp.bb(L,z-1.6,z+1.6,1.0,1.5,0,.7,[196,200,202]); F.TXp.bb(L,z-.5,z+.5,1.15,1.4,.7,.95,[160,164,166]); F.TXp.bb(Q,z-.6,z+.6,3.45,3.75,.05,.2,LT); }
    F.TXp.bb(L,z-1.8,z+1.8,3.4,3.75,0,.35,shade(STONE[0],.04)); [-1,1].forEach(o=>F.TXp.bb(L,z+o*1.6-.2,z+o*1.6+.2,.05,3.4,0,.3,shade(pick(STONE),.05))); });
  // street end: night deposit and a small arched window
  const h=K.arch(F.TZp,7.0,1.6,4.8,1.4); K.stone(F.TZp,TX0,TX1,.05,1.0,{cols:GRAN,holes:[...h,[4.2,5.2,1.1,2.0]]}); K.course(F.TZp,TX0,TX1,1.0,TE-.9,{holes:[...h,[4.2,5.2,1.1,2.0]]}); K.stone(F.TZp,TX0,TX1,TE-.9,TE,{h:.45,len:1.6});
  F.TZp.bb(L,4.2,5.2,1.1,2.0,.0,.18,[150,154,156]); F.TZp.bb(L,4.35,5.05,1.6,1.75,.18,.22,DK);
  if(done){ [[TX0,TX1+.15,TZ1-.25,TZ1+.15],[TX1-.25,TX1+.15,TZ0,TZ1+.15]].forEach(([a,b,c,d])=>bb(L,a,b,TE,TE+.45,c,d,shade(STONE[1],.04))); bb(L,TX0,TX1,TE-.1,TE+.05,TZ0,TZ1,[40,40,40]); K.tilesH(TX0+.1,TX1-.25,TZ0+.1,TZ1-.25,TE+.05,{cols:[[96,98,100],[106,108,110]],w:1.4,d:1.4}); trim(F.TZp,TX0,TX1,TE-.45,.4); trim(F.TXp,TZ0,TZ1,TE-.45,.4); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// clock tower: brick shaft with stone bands, clock stage, open belfry, copper pyramid; upto cuts it while it rises
const tower=(H,{upto=WT,clockF=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block,THREE,add}=H, K=kit(H), F=faces(H), L=[];
  const top=Math.min(upto,WE); block(WX0+.1,WX1-.1,WZ0+.1,WZ1-.1,0,top,m.black);
  const sides=[[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]];
  sides.forEach(([G,a,b],k)=>{ const c=(a+b)/2, holes=[[c-.45,c+.45,TE+1.5,TE+4.5],[c-.45,c+.45,11.2,13.4]]; K.stone(G,a,b,.05,1.0,{cols:GRAN}); K.course(G,a+.35,b-.35,1.0,Math.min(top,15.0),{holes}); [6.4,14.6].forEach(y=>{ if(y<top) K.stone(G,a,b,y,y+.4,{h:.4,len:1.4}); });
    if(top>7) G.bb(L,c-.45,c+.45,TE+1.5,TE+4.5,-.04,.06,[14,16,18]); if(top>13) G.bb(L,c-.45,c+.45,11.2,13.4,-.04,.06,[14,16,18]);
    // corner pilasters of stone
    [a,b-.35].forEach(s=>{ for(let y=1;y<Math.min(top,15);y+=.96) G.bb(L,s,s+.35,y,y+.46,0,.22,shade(pick(STONE),.05)); });
    if(top>=WE){ K.stone(G,a,b,15.0,WE,{h:.85,len:1.4}); if(clockF&&k<2) K.clock(G,c,16.7,1.35); } });
  if(top>=WE){ trim(F.WXp,WZ0,WZ1,14.3,.35); trim(F.WZp,WX0,WX1,14.3,.35);
    // belfry: four corner piers and arched openings, bell inside
    const bf=WE+.25; bb(L,WX0-.25,WX1+.25,WE,bf,WZ0-.25,WZ1+.25,shade(STONE[2],.04)); [[WX0,WZ0],[WX0,WZ1-1],[WX1-1,WZ0],[WX1-1,WZ1-1]].forEach(([x,z])=>{ for(let y=bf;y<WB-.5;y+=.48) bb(L,x,x+1,y,y+.45,z,z+1,shade(pick(BRICK),.2)); });
    [[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]].forEach(([G,a,b])=>{ const c=(a+b)/2; for(let k=0;k<=6;k++){ const t=k/6*Math.PI,x=c-Math.cos(t)*1.75,y=WB-1.6+Math.sin(t)*.9; G.bb(L,x-.2,x+.2,y-.2,y+.2,-.95,-.1,shade(pick(STONE),.05)); } G.bb(L,a+1,b-1,WB-.5,WB,-.95,-.1,shade(pick(BRICK),.2)); G.bb(L,a,b,bf,bf+.9,-.95,-.05,shade(pick(STONE),.05)); });
    L.push([H.at(H.cy(.5,.95,1.4,12),(WX0+WX1)/2,WB-1.7,(WZ0+WZ1)/2),[176,140,64]]); bb(L,WX0-.35,WX1+.35,WB,WB+.45,WZ0-.35,WZ1+.35,shade(STONE[2],.04));
    // stone balustrade corners, slate bell dome, open zinc-capped lantern
    const cx=(WX0+WX1)/2, cz=(WZ0+WZ1)/2, y0=WB+.45; [[WX0,WZ0],[WX0,WZ1],[WX1,WZ0],[WX1,WZ1]].forEach(([x,z])=>{ bb(L,x-.32+(x<cx?.2:-.2),x+.32+(x<cx?.2:-.2),y0,y0+1.1,z-.32+(z<cz?.2:-.2),z+.32+(z<cz?.2:-.2),shade(STONE[0],.05)); L.push([H.at(new THREE.SphereGeometry(.34,8,6),x+(x<cx?.2:-.2),y0+1.35,z+(z<cz?.2:-.2)),STONE[2]]); });
    K.C.cloche(cx,cz,y0-.05,2.75,4.3,{n:4,prof:'dome',mat:'slate',fine:.7,epi:0}); K.C.campanile(cx,cz,y0+4.0,{r:.85,h:1.4,roof:1.5,n:8,mat:'zinc'}); [[F.WXp,cz],[F.WZp,cx]].forEach(([G,c])=>K.C.ovale(G,[[c,y0+.9]],1.0,1.3,{q:STONE[0]})); add(H.cy(.09,.09,.7,6),m.team,cx,y0+7.9,cz); }
  mesh(L);
};
// drive-up canopy: stone-faced fascia with DRIVE UP, brick piers on the island, tube kiosks, lane arrows
const driveUp=(H,{deck=1,kiosks=1}={})=>{ const {m,bb,mesh,shade,pick,trim,block}=H, K=kit(H), F=faces(H), L=[], Q=[];
  K.tilesH(KX0,KX1,KZ0-1,KZ1+1.5,0,{h:.1,w:2.3,d:1.5});
  bb(L,KI-.7,KI+.7,.1,.4,KZ0+.5,KZ1-.5,[200,198,192]); [KZ0+.3,KZ1-.3].forEach(z=>{ L.push([H.at(H.cy(.18,.18,1.1,10),KI,.65,z),[232,182,40]]); });
  [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>{ for(let y=.4;y<KY0;y+=.48) bb(L,KI-.45,KI+.45,y,y+.45,z-.45,z+.45,shade(pick(GRAN),.1)); bb(L,KI-.55,KI+.55,KY0-.3,KY0,z-.55,z+.55,shade(STONE[0],.04)); });
  if(kiosks) [-7.6,-.6].forEach(z=>{ bb(L,KI-.35,KI+.35,.4,1.9,z-.4,z+.4,[208,200,184]); bb(L,KI+.35,KI+.55,1.0,1.7,z-.3,z+.3,DK); bb(Q,KI+.5,KI+.58,1.3,1.6,z-.2,z+.2,LT); bb(L,KI-.12,KI+.12,1.9,KY0,z-.12,z+.12,[176,178,180]); bb(L,KI-.45,KI+.45,1.9,2.25,z-.5,z+.5,shade(STONE[0],.04)); });
  [10.6,14.6].forEach(x=>[-9,-2.5].forEach(z=>{ bb(L,x-.12,x+.12,.1,.13,z-.8,z+.8,W); bb(L,x-.4,x+.4,.1,.13,z+.6,z+.8,W); }));
  if(deck){ block(KX0,KX1,KZ0,KZ1,KY0,KY1-.2,m.black); [[F.KXp,KZ0,KZ1],[F.KZp,KX0,KX1],[K.flip(H.face('z',KZ0)),KX0,KX1]].forEach(([G,a,b])=>{ K.stone(G,a,b,KY0,KY1,{h:.65,len:1.6}); G.bb(L,a-.1,b+.1,KY1,KY1+.18,-.05,.35,shade(STONE[2],.04)); });
    trim(F.KXp,KZ0,KZ1,KY1-.3,.3); K.C.hsign(F.KZp,(KX0+KX1)/2,KY0+.72,'CAISSE',{size:.95,bg:SIGNQ,pad:.4});
    // glass and iron roof light over the lanes, zinc edge
    { const {at,GEO,bg}=H,x0=KX0+.9,x1=KX1-.9,z0=KZ0+.9,z1=KZ1-.9,xc=(x0+x1)/2,y=KY1+.15,h=1.5,G=[],I=K.C.IRON[0],n=10,e=(z1-z0)/n,sl=Math.hypot(xc-x0,h),an=Math.atan2(h,xc-x0); K.tilesH(KX0+.1,KX1-.1,KZ0+.1,KZ1-.1,KY1-.1,{cols:K.C.ZINC,w:1.2,d:1.2}); H.extrude([[x0+.05,y],[x1-.05,y],[xc,y+h-.05]],z1-z0-.1,m.black,(z0+z1)/2,H.root,0); for(let i=0;i<n;i++) for(let j=0;j<3;j++) [-1,1].forEach(o=>{ const t=(j+.5)/3; G.push([at(GEO(sl/3-.08,.08,e-.12),xc+o*(xc-x0)*(1-t),y+h*t+.04,z0+(i+.5)*e,0,0,-o*an),shade(pick([[112,148,150],[126,162,162],[98,134,138]]),.25)]); });
      K.C.wall(H.face('z',z1-.05),x0+.1,x1-.1,y,y+h,K.C.IRON,{tw:.8,th:.5,top:s=>y+h*(1-Math.abs(s-xc)/(xc-x0))}); mesh(G,m.pane); for(let i=0;i<=n;i++) [-1,1].forEach(o=>L.push([bg([xc+o*(xc-x0),y+.08,z0+i*e],[xc,y+h+.08,z0+i*e],.07,.07,4),I])); bb(L,xc-.14,xc+.14,y+h,y+h+.22,z0-.1,z1+.1,[164,172,177]); [x0,x1].forEach(x=>bb(L,x-.12,x+.12,y-.2,y+.14,z0-.1,z1+.1,I)); [z0,z1].forEach(z=>K.C.beam(L,[x0,y,z],[x1,y,z],.14,.3,I)); }
    for(let z=KZ0+1;z<KZ1;z+=2.5) [10.6,14.6].forEach(x=>bb(Q,x-.5,x+.5,KY0-.06,KY0,z,z+.5,LT)); }
  mesh(L); if(Q.length) mesh(Q,m.sign);
};
// ATM kiosk and flag by the corner
const kiosk=H=>{ const {m,bb,mesh,shade,pick,flag}=H, K=kit(H), L=[], Q=[], x0=11, x1=13.4, z0=8, z1=10.4;
  bb(L,x0,x1,0,3.0,z0,z1,[40,40,40]); [[H.face('x',x1),z0,z1],[H.face('z',z1),x0,x1],[K.flip(H.face('x',x0)),z0,z1]].forEach(([G,a,b])=>{ K.course(G,a,b,.05,3.0,{holes:G.ax==='x'&&G.p===x1?[[8.7,9.7,1.0,2.2]]:[]}); });
  bb(L,x1,x1+.12,1.0,2.2,8.7,9.7,DK); bb(Q,x1+.1,x1+.14,1.5,2.0,8.8,9.6,[150,200,210]); bb(L,x1,x1+.4,1.0,1.1,8.7,9.7,[160,164,166]); bb(L,x0-.2,x1+.2,3.0,3.3,z0-.2,z1+.2,shade(STONE[1],.04)); bb(Q,x1+.05,x1+.18,2.5,2.7,8.8,9.6,LT);
  K.C.cloche(12.2,9.2,3.25,1.45,1.7,{n:8,prof:'bell',mat:'zinc',fine:.6}); mesh(L); mesh(Q,m.sign); flag(9.4,13.4,9.5,0,.85); };

registerBuilding({ id:'fr-shop-bank', name:'French Bank', role:'Stone corner bank with a slate-domed clock tower and drive-up cashier · 4 × 4 tiles', dist:86, ty:8, seed:1191,

build(H){
  const {m,bb,mesh,shade,block}=H, K=kit(H);
  prism(H,hallPlan,0,HE+.1,m.black); hallWalls(H); hallRoof(H); office(H); tellerWing(H); tower(H); driveUp(H); kiosk(H);
  // forecourt steps at the corner and a narrow paved strip along the street
  K.tilesH(HX0,HX1-CH-.2,HZ1,HZ1+1.4,0,{w:1.2,d:1.4}); K.tilesH(TX0,KX1,TZ1,TZ1+1.4,0,{w:1.2,d:1.4});
},

// 1: footings and slabs; the vault box and its round door arrive first; first steel and pallets of brick
build1(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,PRIMER,block,at,cy}=H, K=kit(H), L=[];
  prism(H,hallPlan,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,WZ0,TZ1,0,.5,m.slab); block(WX0-.4,WX1+.4,WZ0-.4,WZ1+.4,0,1.2,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,HE,{nx:4,nz:3,floors:2,upto:.18}); steelframe(WX0+.6,WX1-.6,WZ0+.6,WZ1-.6,WE,{nx:1,nz:1,floors:4,upto:.14});
  vault(H,0); for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,6+i*1.1,7+i*1.1,.5+k*.5,.95+k*.5,6,7.2,shade(pick(BRICK),.15)); for(let k=0;k<4;k++) bb(L,10,14.6,k*.3,k*.3+.26,-4,-2.8,shade(PRIMER[k%3],.2));
  K.tilesH(KX0,KX1,KZ0-1,KZ1+1.5,0,{h:.1,w:2.3,d:1.5}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.6,KI+.6,.1,.5,z-.6,z+.6,[150,150,146]));
  mesh(L); siteboard(10.5,8,0);
},
// 2: frames of every mass, the tower's frame at full height, scaffold on the street front, first brick courses
build2(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,scaffold,block}=H, K=kit(H), F=faces(H), L=[];
  prism(H,hallPlan,0,.5,m.slab); block(OX0,OX1,OZ0,OZ1,0,.5,m.slab); block(TX0,TX1,WZ0,TZ1,0,.5,m.slab);
  steelframe(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,HE,{nx:4,nz:3,floors:2}); steelframe(OX0+.4,OX1-.4,OZ0+.4,OZ1,OE,{nx:4,nz:3,floors:2}); steelframe(TX0+.3,TX1-.3,TZ0,TZ1-.3,TE,{nx:2,nz:3,floors:1});
  steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WB,{nx:1,nz:1,floors:6});
  block(HX0+.4,HX1-.4,HZ0+.4,HZ1-CH,5.0,5.3,m.deck);
  K.stone(F.HZp,HX0,HX1-CH,.5,SB); K.course(F.HZp,HX0,HX1-CH,SB,2.6,{holes:HWZ.map(x=>[x-1.3,x+1.3,SB+.2,9])}); K.stone(F.HXn,HZ0,HZ1,.5,SB); K.course(F.HXn,HZ0,HZ1,SB,3.4,{}); K.stone(F.OXn,OZ0,OZ1,.5,1.0); K.course(F.OXn,OZ0,OZ1,1.0,2.4,{});
  vault(H,1); scaffold(F.HZp,HX0,HX1-CH,HE-1.5,.4);
  driveUp(H,{deck:0,kiosks:0}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.2,KI+.2,KY0,KY1,z-.2,z+.2,[168,84,52])); [KZ0+.3,KZ1-.3].forEach(z=>bb(L,KX0,KX1,KY0+.2,KY0+.7,z-.15,z+.15,[168,84,52])); bb(L,KI-.15,KI+.15,KY0+.2,KY0+.7,KZ0,KZ1,[168,84,52]);
  { const R=RF(K.C); K.C.roofframe(R.hall); K.C.cloche(6,-12,WB-.1,2.75,4.3,{n:4,prof:'dome',part:'frame'}); K.C.cloche(TUX,TUZ,HP+2.75,2.6,3.0,{n:8,prof:'dome',part:'frame'}); for(let k=0;k<4;k++) bb(L,TUX+(k%2?1.5:-1.5)-.15,TUX+(k%2?1.5:-1.5)+.15,.5,HP+2.8,TUZ+(k>1?1.5:-1.5)-.15,TUZ+(k>1?1.5:-1.5)+.15,[168,84,52]); const h=R.hall; [h.x0+.3,h.x1-.3].forEach(x=>[h.z0+.3,h.z1-.3].forEach(z=>bb(L,x-.15,x+.15,HE,h.y+.1,z-.15,z+.15,[168,84,52]))); }
  mesh(L); siteboard(10.5,8,0);
},
// 3: hall and teller wing bricked in, entrance bay and +X cornice missing, tower brick to the clock stage, canopy framed
build3(H){
  const {m,bb,mesh,shade,pick,steelframe,siteboard,scaffold,block}=H, K=kit(H), F=faces(H), L=[];
  prism(H,hallPlan,0,HE+.1,m.black); hallWalls(H,{entrance:0,cornX:0,glassX:0}); hallRoof(H,{units:0}); office(H); tellerWing(H,{done:0});
  { const C=corner(H); C.F.bx(-C.hw,C.hw,.5,HE,-.3,0,m.dark); for(let s=-C.hw+.5;s<C.hw;s+=1.4) C.F.bb(L,s-.12,s+.12,.5,HE,0,.2,[168,84,52]); C.K.mesh(L.splice(0)); scaffold(C.F,-C.hw,C.hw,HE-1,.3); }
  K.C.cloche(6,-12,WB-.1,2.75,4.3,{n:4,prof:'dome',part:'frame'});
  tower(H,{upto:15}); steelframe(WX0+.4,WX1-.4,WZ0+.4,WZ1-.4,WB,{nx:1,nz:1,floors:6,brace:0}); scaffold(F.WXp,WZ0-.3,WZ1+.3,14.2,.4);
  driveUp(H,{deck:0}); [KZ0+1.5,(KZ0+KZ1)/2,KZ1-1.5].forEach(z=>bb(L,KI-.2,KI+.2,KY0,KY1,z-.2,z+.2,[168,84,52])); [KZ0+.3,KZ1-.3].forEach(z=>bb(L,KX0,KX1,KY0+.2,KY0+.7,z-.15,z+.15,[168,84,52])); for(let x=KX0+.5;x<KX1;x+=1.6) bb(L,x-.1,x+.1,KY0+.7,KY0+1.0,KZ0,KZ1,[168,84,52]);
  mesh(L); siteboard(10.5,8,0);
},
// 1: gutted: roof gone, brick walls burnt to ragged tops, the entrance arch and vault door stand, the tower is snapped
destroyed1(H){
  const {m,bb,mesh,shade,pick,at,GEO,broken,rubble,scorch,BURNT,trim,steelframe}=H, K=kit(H), F=faces(H), L=[];
  const SOOT=[[150,140,122],[118,109,96],[168,157,137],[88,80,72]];
  scorch(HX0,KX1,OZ0,HZ1);
  broken(F.HZp,HX0,HX1-CH,s=>s<-9?8.4:s<-4?5.0:7.0,{cols:SOOT}); broken(F.HXp,HZ0,HZ1-CH,s=>s>6?6.8:4.4,{cols:SOOT}); broken(K.flip(H.face('x',HX0+.45)),HZ0,HZ1,s=>9.2-Math.abs(s-6)*.3,{cols:SOOT}); broken(K.flip(H.face('z',OZ0+.45)),OX0,OX1,s=>6.4-Math.max(0,s+4)*.3,{cols:SOOT}); broken(K.flip(H.face('x',OX0+.45)),OZ0,OZ1,s=>5.8,{cols:SOOT});
  broken(F.TXp,TZ0,TZ1,s=>s>0?3.6:4.8,{cols:SOOT}); trim(F.HZp,HX0+.5,-10,FR-1.6,.3);
  // the entrance portal survives as a stone arch
  { const C=corner(H),P=[]; [-1,1].forEach(o=>{ for(let y=0;y<5.0;y+=.7) C.F.bb(P,o*1.3+(o>0?0:-.6),o*1.3+(o>0?.6:0),y+.03,y+.67,0,.5,shade(pick(STONE),.08).map(a=>a*.8)); }); for(let k=0;k<=8;k++){ if(k===6) continue; const t=k/8*Math.PI,x=-Math.cos(t)*1.6,y=3.6+Math.sin(t)*1.6; C.F.bb(P,x-.24,x+.24,y-.24,y+.24,0,.5,shade(pick(STONE),.08).map(a=>a*.75)); } for(let k=0;k<3;k++) C.F.bb(P,-2.3,2.3,.2*k,.2*(k+1),.45+(2-k)*.5,.95+(2-k)*.5,shade(pick(STONE),.04).map(a=>a*.7)); C.K.mesh(P); }
  vault(H,2);
  rubble(HX0+.3,HX1-.3,HZ0+.3,HZ1-CH,2.8,170,{ember:.08,cols:[...SOOT,[150,146,138]]}); rubble(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,2.4,120,{cols:[...SOOT,[150,146,138]]});
  // tower snapped above the clock stage: ragged brick shaft, clock face hanging askew, roof down on the canopy
  [[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]].forEach(([G,a,b],k)=>broken(G,a,b,s=>k<2?14.5-Math.abs(s-(a+b)/2)*1.2:15.5,{cols:SOOT,t:.5}));
  { const g=GEO(.3,2.6,2.6); g.rotateX(.5); g.rotateZ(.3); g.translate(WX1+.3,12.8,(WZ0+WZ1)/2); L.push([g,[180,170,150]]); }
  // the tent roof of the tower lies on its side across the canopy, the hall roof has burnt through, one gable still stands
  { const C=K.C, R=RF(C), g=H.group(9.4,4.6,-2.6); g.rotation.order='YXZ'; g.rotation.set(0,.5,-1.15); into(H,g,()=>C.cloche(0,0,-1.6,2.75,4.3,{n:4,prof:'dome',mat:'slate',fine:.7})); C.brokenroof({...R.hall,y:HE-1.4,keep:.4,drop:6}); C.tilefall(-1,8,-8,3,26,'slate'); C.cheminee(-13.0,.2,0,HE+5.6,{w:1,d:2.2,burnt:1});
    K.koko(F.HZp,GZ,8.6,4.6,4.6,1.2,{cols:SOOT,q:.72,med:0}); C.hsign(F.HZp,GZ,8.2,'BANQUE',{size:1.35,q:[176,164,136],bg:[72,34,36],pad:.4}); }
  // canopy: deck sagging off its piers
  [KZ0+1.5,(KZ0+KZ1)/2].forEach(z=>{ for(let y=.4;y<KY0-1.2;y+=.48) bb(L,KI-.45,KI+.45,y,y+.45,z-.45,z+.45,shade(pick(SOOT),.2)); });
  { const g=GEO(KX1-KX0,.8,KZ1-KZ0-2); g.rotateX(.18); g.rotateZ(-.12); g.translate((KX0+KX1)/2,3.1,(KZ0+KZ1)/2-.6); L.push([g,[56,52,50]]); }
  mesh(L);
},
// 2: heap of brick: the vault door and the foot of the tower stand out
destroyed2(H){
  const {m,bb,mesh,shade,pick,GEO,broken,rubble,scorch}=H, K=kit(H), F=faces(H), L=[];
  const SOOT=[[150,140,122],[118,109,96],[168,157,137],[88,80,72]];
  scorch(HX0,KX1,OZ0,HZ1);
  broken(K.flip(H.face('x',HX0+.5)),HZ0,HZ1,s=>2.0,{cols:SOOT}); broken(K.flip(H.face('z',OZ0+.5)),OX0,OX1,s=>1.6,{cols:SOOT}); broken(F.HZp,HX0,HX1-CH,s=>1.4,{cols:SOOT});
  rubble(HX0+.2,HX1-.2,OZ0+.2,HZ1-.2,2.0,240,{cols:[...SOOT,[150,146,138],[200,192,176]]}); rubble(TX0,KX1,KZ0,TZ1,1.0,90,{cols:[...SOOT,[150,146,138]]});
  [[F.WXp,WZ0,WZ1],[F.WZp,WX0,WX1],[F.WZn,WX0,WX1],[F.WXn,WZ0,WZ1]].forEach(([G,a,b])=>broken(G,a,b,s=>3.4,{cols:SOOT,t:.5}));
  vault(H,3);
}});

// the bank vault: a steel box and its round door, shown while it goes in and after the fire
function vault(H,st){ const {m,bb,mesh,shade,pick,at,cy,PI}=H, L=[], x=-7, z=5, y=st===0?.5:st===3?0:.5;
  if(st===0){ for(let k=0;k<2;k++) bb(L,x-4.2,x-.2,y,y+.3,z-1.5+k*2,z-1.2+k*2,[176,132,80]); L.push([at(cy(1.7,1.7,.7,20),x-2.2,y+.6,z,0,0,0),[176,180,182]]); L.push([at(cy(1.2,1.2,.75,20),x-2.2,y+.62,z),[150,154,156]]); mesh(L); return; }
  if(st===1||st===2){ bb(L,x-3,x+1,y,y+4.2,z-2.5,z+2.5,[124,128,130]); }
  const dz=st===3?z+1.2:z+2.55, h=st===3?1.71:2.4, tilt=st===3?.35:0;
  L.push([at(cy(1.75,1.75,.5,22),x-1,y+h,dz,PI/2-tilt,0,0),[188,192,194]],[at(cy(1.3,1.3,.56,22),x-1,y+h,dz+.02,PI/2-tilt,0,0),[160,164,166]],[at(cy(.36,.36,.7,10),x-1,y+h,dz+.08,PI/2-tilt,0,0),[96,100,104]]);
  for(let k=0;k<4;k++){ const t=k*PI/2+PI/4; L.push([at(H.GEO(.12,1.3,.12),x-1+Math.cos(t)*.5,y+h+Math.sin(t)*.5,dz+.35,0,0,t+PI/2),[200,204,206]]); }
  mesh(L); }
}
