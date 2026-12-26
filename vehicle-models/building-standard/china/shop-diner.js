// Dumpling and noodle house (cn-shop-diner), 4 × 4 tiles: the Chinese counterpart of the Chrome Diner on the same plan.
// Kept: the long low dining car with rounded ends and a ribbon of big lit windows, the raised clerestory along its top, the entry
// vestibule on the sunny front, the taller kitchen with its exhaust stack and white cooler behind, the pole sign on the sunny corner.
// Chinese: grey brick with red lattice windows, a jade tile eave round the car and a second tiled roof on the clerestory, red corner
// columns and lanterns, a tiled porch. The sign shows a noodle bowl with chopsticks, 饺子馆 (dumpling house) and 面食 (noodles).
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
const CX0=-3, CX1=5, CZ0=-12, CZ1=11, CR=2.6;                 // diner car (rounded plan)
const Y_PL=.8, Y_W0=2.3, Y_W1=4.6, Y_CH=5.5, Y_EV=6.0;        // granite base, window sill and head, chrome top, eave
const MX0=-.1, MX1=2.1, MZ0=-9.0, MZ1=8.0, MY=8.95, MW=7.5;     // clerestory monitor
const VX0=CX1-.3, VX1=7.4, VZ0=-3.6, VZ1=.6, VE=4.75;         // glass entry vestibule
const KX0=-11.6, KX1=CX0+.2, KZ0=-8.6, KZ1=5.0, KE=7.2;            // kitchen
const QX0=-11.0, QX1=-5.8, QZ1=8.6, QE=4.6;                   // walk-in cooler
const PX=8.4, PZ=-10.0, PH=17.4, PRY=Math.PI/4;               // pole sign
const SX=-9.0, SZ=-5.0, SH=11.4;                             // exhaust stack
const CHR=[[122,127,127],[110,115,116],[134,138,137],[100,105,107],[128,130,126]];
const REDE=[[132,36,28],[120,32,26],[144,42,32]], GRAN=[[58,62,66],[50,54,58],[66,70,74],[46,50,54]];
const BUFF=[[236,234,225],[226,224,215],[243,241,233],[218,216,206],[231,229,220]];
const WHT=[[226,230,230],[216,220,221],[234,236,236],[208,213,215]], ROOFC=[[92,98,102],[84,90,95],[100,106,110]];
const DK=[52,60,66], LT=[255,226,160], NEON=[255,96,118], NEONB=[120,220,236];
// every tiled roof, shared by all states
const roofs=CK=>{ const g={cols:CK.JADE_TILE,tw:.8,th:.8}; return {
  car:{x0:CX0,x1:CX1,z0:CZ0,z1:CZ1,y:5.9,h:1.5,run:1.9,over:.8,lift:.8,flare:.2,kind:'skirt',...g},
  top:{x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:MY,h:1.05,over:.6,lift:.6,flare:.2,kind:'hipgable',...g},
  vest:{x0:VX0,x1:VX1,z0:VZ0,z1:VZ1,y:4.35,h:1.0,over:.55,lift:.45,flare:.15,kind:'hip',ax:'z',ins:1.4,...g,tw:.7,th:.7},
  kit:{x0:KX0,x1:KX1,z0:KZ0,z1:KZ1,y:KE,h:1.0,run:1.1,over:.65,lift:.7,flare:.15,kind:'skirt',...g}}; };
// drop meshes that ended up without any pieces
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
const EAVE=[[78,100,84],[150,118,60],[70,92,80],[120,36,28]], COLS=[[CX0+.35,CZ1-.35],[CX1-.35,CZ1-.35],[CX1-.35,CZ0+.35],[CX0+.35,CZ0+.35]];
const corners=CK=>CK.pillars(COLS,0,5.75,.24);
// chaser bulbs: three phases, each built lit (named chaseOn<p>) and dull (chaseOff<p>, hidden); the animation darkens one phase at a time
const BULD=[118,104,82], CHASE=()=>({on:[[],[],[]],off:[[],[],[]]});
const chaseMesh=(H,C,set)=>[0,1,2].forEach(p=>{ if(!C.on[p].length) return; const a=H.mesh(C.on[p],H.m.sign), b=H.mesh(C.off[p],H.m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; if(set){ set(a); set(b); } });
const P=rrect(CX0,CX1,CZ0,CZ1,CR);
const atBack=pm=>pm[2]<-.5&&pm[1]>KZ0-.2&&pm[1]<KZ1+.2;                  // where the kitchen joins the car
const atVest=pm=>pm[2]>.5&&pm[1]>VZ0-.1&&pm[1]<VZ1+.1;                  // where the vestibule joins the car

// the stainless car between heights, on any state
function car(H,K,{glass=1,top=Y_EV,chrome=CHR,red=REDE,lit=1,skipX=()=>false}={}){
  const {m,bx,add,cy}=H, {band,ribbon}=K;
  bx(CX0+.25,CX1-.25,0,top-.05,CZ0+CR,CZ1-CR,m.black); bx(CX0+CR,CX1-CR,0,top-.05,CZ0+.25,CZ1-.25,m.black);
  [[CX0+CR,CZ0+CR],[CX1-CR,CZ0+CR],[CX0+CR,CZ1-CR],[CX1-CR,CZ1-CR]].forEach(([x,z])=>add(cy(CR-.25,CR-.25,top-.05,16),m.black,x,(top-.05)/2,z));
  const sk=(pm,s)=>atBack(pm)||skipX(pm,s);
  band(P,0,Y_PL,{tw:1.2,cols:GRAN,d:.22,o:.04,skip:sk});
  band(P,Y_PL,Y_PL+.12,{tw:1.4,cols:[[150,154,156]],d:.34,o:.0,skip:sk});
  band(P,Y_PL+.12,Y_W0-.34,{tw:.95,th:.34,cols:chrome,d:.12,o:.1,v:.16,skip:sk});
  if(top<Y_W0) return;
  band(P,Y_W0-.34,Y_W0-.04,{tw:1.3,cols:red,d:.2,o:.06,skip:sk});
  if(glass) ribbon(P,Y_W0,Y_W1-.55,{pw:1.25,mull:red[0],warm:lit?.22:0,skip:(pm,s)=>sk(pm,s)||atVest(pm)});
  if(glass) ribbon(P,Y_W1-.5,Y_W1,{pw:.625,mull:red[0],warm:lit?.1:0,skip:(pm,s)=>sk(pm,s)||atVest(pm)});
  band(P,Y_W0-.08,Y_W0+.02,{tw:1.4,cols:[[230,232,232]],d:.36,o:0,skip:sk});
  band(P,Y_W1-.6,Y_W1-.48,{tw:1.25,cols:red,d:.3,o:.04,skip:pm=>sk(pm)||atVest(pm)});
  if(top<Y_W1+.1) return;
  band(P,Y_W1,Y_W1+.3,{tw:1.3,cols:red,d:.24,o:.06,skip:sk});
  band(P,Y_W1+.3,Y_W1+.8,{tw:.7,cols:EAVE,d:.2,o:.06,skip:sk});
  band(P,Y_W1+.8,Y_EV,{tw:1.3,cols:red,d:.14,o:.06,skip:sk});
}
// the pole sign, drawn in its own frame (x across, z toward the street), stood at the corner
function poleSign(H,K,{upto=1,boards=1,words=1,lit=1,team=1}={}){
  const {bb,shade,pick,at,THREE,m,GEO,cy,face,PI}=H, CK=CN(H), BRS=[196,156,72], F=face('z',0), L=[],Q=[],T=[],Wd=[], h=PH*upto;
  F.bb(L,-1.9,1.9,0,.7,-1.0,1.0,[160,158,152]);                                        // footing
  [-1.2,1.2].forEach(s=>{ F.bb(L,s-.22,s+.22,.7,h,-.22,.22,REDE[0]); F.bb(L,s-.32,s+.32,.7,1.0,-.32,.32,[120,126,130]); });
  for(let y=1.6;y<Math.min(h,PH-1);y+=2.6) F.bb(L,-1.2,1.2,y,y+.16,-.12,.12,[200,206,210]);     // ties
  if(team&&h>6) [-1.2,1.2].forEach(s=>F.bb(T,s-.24,s+.24,4.6,5.4,-.24,.24,[255,255,255]));
  for(let y=1.2;y<Math.min(h,12.6);y+=.45) F.bb(L,1.45,1.85,y,y+.07,-.06,.06,[50,54,58]); F.bb(L,1.42,1.5,1.2,Math.min(h,12.6),-.06,.06,[50,54,58]); F.bb(L,1.8,1.88,1.2,Math.min(h,12.6),-.06,.06,[50,54,58]);  // ladder
  if(boards){
    // EAT arrow: cream board with a stepped tip pointing down to the door, bulbs round it
    const y0=6.2,y1=8.6; F.bb(L,-2.4,3.0,y0,y1,-.28,.28,[234,224,196]); for(let i=0;i<4;i++) F.bb(L,-2.4-(i+1)*.45,-2.4-i*.45,y0+i*.3,y1-i*.3,-.24,.24,[234,224,196]);
    F.bb(L,-2.5,3.1,y1,y1+.16,-.32,.32,[200,206,210]); F.bb(L,-2.5,3.1,y0-.16,y0,-.32,.32,[200,206,210]); F.bb(L,3.0,3.16,y0-.16,y1+.16,-.32,.32,[200,206,210]);
    if(lit){ const C=CHASE(); let k=0; for(let s=-2.2;s<2.9;s+=.42,k++){ const p=(300-k)%3; F.bb(C.on[p],s-.08,s+.08,y0+.06,y0+.22,.28,.4,LT); F.bb(C.off[p],s-.08,s+.08,y0+.06,y0+.22,.28,.4,BULD); } chaseMesh(H,C,g=>{ g.position.set(PX,0,PZ); g.rotation.y=PRY; }); }
    if(words&&lit){ const A=[],B=[]; CK.letters(A,F,.35,y0+1.32,'面食',1.85,[186,36,28],{d0:.28,d1:.42}); CK.letters(B,F,.35,y0+1.32,'面食',1.85,[120,70,64],{d0:.28,d1:.42}); const a=H.mesh(A,m.sign), b=H.mesh(B,m.any); a.name='blinkOn'; b.name='blinkOff'; b.visible=false; [a,b].forEach(g=>{ g.position.set(PX,0,PZ); g.rotation.y=PRY; }); }
    else if(words) CK.letters(Q,F,.35,y0+1.32,'面食',1.85,[186,36,28],{d0:.28,d1:.42});
    // DINER board: red enamel, chrome frame, cream letters
    const d0=9.4,d1=12.0; F.bb(L,-3.6,3.6,d0,d1,-.3,.3,shade(REDE[0],.04)); F.bb(L,-3.75,3.75,d1,d1+.2,-.36,.36,BRS); F.bb(L,-3.75,3.75,d0-.2,d0,-.36,.36,BRS); [-3.75,3.55].forEach(s=>F.bb(L,s,s+.2,d0-.2,d1+.2,-.36,.36,BRS));
    if(lit) for(let s=-3.4;s<3.5;s+=.5) F.bb(Q,s-.07,s+.07,d1-.2,d1-.06,.3,.4,LT);
    if(words) CK.letters(Q,F,0,d0+1.25,'饺子馆',2.05,[244,204,112],{d0:.3,d1:.44});
    // disc with a noodle bowl and chopsticks on top
    if(upto>=1){ const yc=PH-2.3,r=2.2; L.push([at(cy(r,r,.5,28),0,yc,0,PI2,0,0),[226,214,186]],[at(new THREE.TorusGeometry(r,.16,6,32),0,yc,.0),REDE[1]]);
      if(words){ const W=[178,40,30]; for(let j=0;j<6;j++){ const w=1.55*Math.sqrt(1-Math.pow(j/6.4,2)); F.bb(Q,-w,w,yc-.05-(j+1)*.2,yc-.05-j*.2,.25,.46,j===1?[240,226,190]:W); } F.bb(Q,-.7,.7,yc-1.42,yc-1.2,.25,.46,W); F.bb(Q,-1.7,1.7,yc-.05,yc+.12,.25,.5,W);
        for(let i=0;i<6;i++) F.bb(Q,-1.25+i*.42,-.9+i*.42,yc+.12,yc+.36+(i%2)*.14,.25,.42,[226,178,84]);
        [0,.3].forEach(o=>{ const g=GEO(.13,2.3,.12); g.rotateZ(-.75); g.translate(.75+o,yc+.82-o*.5,.5); Q.push([g,[96,48,30]]); }); } }
  }
  K.stand([[L,m.any],[Q,m.sign],[T,m.team]],PX,0,PZ,PRY);
}
const PI2=Math.PI/2;

registerBuilding({ id:'cn-shop-diner', name:'Dumpling and Noodle House', role:'Storefront · 4 × 4 tiles', dist:62, ty:6.2, seed:1131,
// the neon EAT blinks off and on, and the bulbs under the arrow chase toward its tip, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const i=Math.round(t*12)%12, f=i%3, dark=i>=8; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } if(o.name==='blinkOn') o.visible=!dark; if(o.name==='blinkOff') o.visible=dark; }); } },

build(H){
  const {m,face,block,skin,flat,trim,glaze,posts,unit,stack,vault,bx,bb,shade,pick,mesh,add,cy,at,GEO,THREE,stairs,pdoor,R,J}=H, K=shopKit(H), CK=CN(H), RF=roofs(CK);
  const {courses,band,letters,lamp,ribbon}=K, L=[],Q=[];
  car(H,K);
  // jade tile eave all round the car, then the clerestory with lattice windows under its own tiled roof
  CK.tileroof(RF.car); corners(CK);
  { const X=face('x',MX1),B=flip(face('x',MX0)),Z=face('z',MZ1),N=flip(face('z',MZ0)); bx(MX0,MX1,Y_EV,MY,MZ0,MZ1,m.black);
    CK.latwin(X,MZ0+.3,MZ1-.3,MW,MY-.12,{nx:14,ny:1,warm:.45}); glaze(B,MZ0+.3,MZ1-.3,MW,MY-.12,14,1,{warm:.3,fr:0}); [X,B].forEach(F=>F.bb(L,MZ0,MZ1,MW-.25,MW-.04,0,.24,REDE[1]));
    [Z,N].forEach(F=>courses(F,MX0,MX1,MW-.3,MY,{th:.34,lmin:.8,lmax:1.1,cols:CHR,mt:m.any,v:.16})); CK.tileroof({...RF.top,band:0}); }
  // lanterns along the sunny windows, a stack of bamboo steamers at the door
  CK.lanterns(face('x',CX1+.1),[-9.2,-6.4,3.2,6.0,8.4],4.35,{r:.36,d:.95});
  bb(L,CX1+.3,CX1+1.7,.0,.85,1.5,3.1,REDE[1]); bb(L,CX1+.25,CX1+1.8,.85,.97,1.4,3.2,[176,150,104]); [1.95,2.7].forEach((z,i)=>{ for(let k=0;k<4-i;k++) L.push([at(cy(.36,.36,.24,12),CX1+1,1.1+k*.26,z),shade(k%2?[196,160,104]:[176,138,84],.12)]); L.push([at(cy(.1,.37,.14,12),CX1+1,1.05+(4-i)*.26,z),[206,172,116]]); });
  // entry vestibule: glass doors, chrome, OPEN letters, steps
  { const X=face('x',VX1),Z=face('z',VZ1),N=flip(face('z',VZ0)); bx(VX0,VX1-.1,0,VE,VZ0,VZ1,m.black);
    glaze(X,VZ0+.5,VZ1-.5,.25,3.0,4,2,{warm:.5,fr:0}); X.bb(L,VZ0+.3,VZ1-.3,3.0,3.3,0,.3,[220,226,228]);
    courses(X,VZ0,VZ1,3.3,VE-.4,{th:.28,lmin:.9,lmax:1.4,cols:CHR,mt:m.any,v:.16}); [VZ0+.15,VZ1-.15].forEach(s=>X.bb(L,s-.17,s+.17,0,VE-.4,0,.34,REDE[0])); [-2.55,-.45].forEach(s=>X.bb(L,s-.06,s+.06,.25,3.0,.05,.26,REDE[0]));
    CK.hsign(X,(VZ0+VZ1)/2,3.62,'面馆',{size:.78}); CK.lanterns(X,[VZ0-.1,VZ1+.1],3.2,{r:.34,d:.75});
    [Z,N].forEach(F=>{ courses(F,VX0,VX1,0,Y_PL,{th:.4,cols:GRAN,mt:m.any}); courses(F,VX0,VX1,Y_PL,VE-.4,{th:.28,lmin:.8,lmax:1.2,cols:CHR,mt:m.any,holes:[[VX0+.4,VX1-.4,Y_W0,Y_W1-.4]]}); glaze(F,VX0+.4,VX1-.4,Y_W0,Y_W1-.4,2,1,{warm:.4,fr:0}); });
    CK.tileroof({...RF.vest,band:0});
    stairs(X,VZ0+.3,VZ1-.3,0,3,.24,.42,[176,174,168]); [VZ0+.25,VZ1-.25].forEach(s=>{ X.bb(L,s-.06,s+.06,0,1.5,1.24,1.36,[190,184,170]); X.bb(L,s-.06,s+.06,.9,1.05,0,1.36,[190,184,170]); X.bb(L,s-.06,s+.06,1.4,1.55,0,1.36,[190,184,170]); });
  }

  // kitchen: buff brick, small high windows, staff door, parapet, stack and roof gear
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const Z=face('z',KZ1),B=flip(face('x',KX0)),N=flip(face('z',KZ0)),X=face('x',KX1);
    const brick={tw:1.3,th:1.0,cols:BUFF,mt:m.any};
    const wz=[-9.6,-7.4], hz=[[-5.1,-3.7,0,2.7]], wh=[...wz.map(s=>[s-.8,s+.8,5.0,6.2]),[-5.1,-3.5,4.9,6.1]];
    skin(Z,KX0+.05,KX1-.05,.05,KE-.05,{...brick,holes:[...hz,...wh]}); wz.forEach(s=>K.ribbon&&0); wz.forEach(s=>glaze(Z,s-.8,s+.8,5.0,6.2,2,1,{warm:.3})); glaze(Z,-5.1,-3.5,4.9,6.1,2,1,{warm:.3});
    pdoor(Z,-4.4,[150,156,160],{w:1.2,h:2.6}); lamp(Z,-4.4,3.4,L,Q);
    skin(B,KZ0+.05,KZ1-.05,.05,KE-.05,{...brick,holes:[[-6,-4.4,0,2.7],[-1,1,3.6,5]]}); pdoor(B,-5.2,[150,156,160],{w:1.4,h:2.6}); glaze(B,-1,1,3.6,5,2,1);
    skin(N,KX0+.05,KX1-.05,.05,KE-.05,{...brick,holes:[[-10,-8,3.6,5],[-7,-5,3.6,5]]}); glaze(N,-10,-8,3.6,5,2,1); glaze(N,-7,-5,3.6,5,2,1);
    skin(X,KZ0+.05,KZ1-.05,Y_EV-.4,KE-.05,brick);
    [Z,B,N].forEach(F=>{ const [a,b]=F===B?[KZ0,KZ1]:[KX0,KX1]; CK.brick(F,a,b,0,1.0,{cols:CHR,holes:F===Z?[[-5.1,-3.7,0,2.7]]:F===B?[[-6,-4.4,0,2.7]]:[],d1:.22}); F.bb(L,a,b,3.3,3.5,0,.24,REDE[1]); });
    const d=CK.tileroof(RF.kit),y=d.top; K.tiles(d.x0-.3,d.x1+.3,d.z0-.3,d.z1+.3,y);
    [[KX0+.4,KZ1],[KX1-.6,KZ1]].forEach(([x,z])=>{ bb(L,x-.12,x+.12,0,KE-.2,z+.05,z+.3,[92,97,99]); });                       // downpipes
    unit(-5.6,y,-1.2,2.2,1.3,3.2,2); CK.solarheater(-8.7,y,1.0,{n:2,w:2.1});
    stack(SX,SZ,SH,.6,{y0:y,band:0,q:[212,218,220]}); add(new THREE.ConeGeometry(1.0,.6,14),m.plateG,SX,SH+.7,SZ); add(cy(.08,.08,.5,6),m.steel,SX,SH+.3,SZ+.0);
    [[-6.6,-6.4],[-4.8,-6.4]].forEach(([x,z])=>{ add(cy(.45,.45,.7,10),m.steel,x,y+.35,z); add(cy(.75,.45,.3,12),m.plateG,x,y+.85,z); });
    // roof hatch and ladder down the shaded end
    bb(L,-10.0,-9.0,y,y+.5,-6.9,-5.9,[176,180,182]); for(let yy=.4;yy<KE-.5;yy+=.45) B.bb(L,-7.6,-6.8,yy,yy+.07,.0,.12,[50,54,58]); [-7.6,-6.8].forEach(s=>B.bb(L,s-.05,s+.05,.3,KE-.3,0,.14,[50,54,58])); }
  // walk-in cooler: white insulated panels, door with strap hinges, condensing unit on top
  { block(QX0,QX1,KZ1,QZ1,0,QE,m.slab); const Z=face('z',QZ1),X=face('x',QX1),B=flip(face('x',QX0)); const pan={tw:1.15,th:QE,cols:WHT,mt:m.any};
    skin(Z,QX0+.05,QX1-.05,.05,QE-.05,{...pan,holes:[[-9.6,-7.8,0,2.5]]}); Z.bb(L,-9.6,-7.8,.05,2.5,.05,.25,[236,238,236]); [-9.4,-8.0].forEach(s=>[.6,1.9].forEach(y=>Z.bb(L,s-.3,s+.3,y,y+.12,.2,.34,[150,156,160])));
    skin(X,KZ1+.05,QZ1-.05,.05,QE-.05,pan); skin(B,KZ1+.05,QZ1-.05,.05,QE-.05,pan);
    bx(QX0-.15,QX1+.15,QE,QE+.25,KZ1,QZ1+.15,m.plateG); K.tiles(QX0-.1,QX1+.1,KZ1+.3,QZ1+.1,QE+.25,()=>false,[[196,200,202],[186,190,192],[204,208,210]]); unit(-8.4,QE+.25,6.8,2.4,1.0,1.6,1);
    pipe2(); function pipe2(){ bb(L,-7.4,-7.2,QE+.25,KE-1,KZ1+.05,KZ1+.25,[60,64,68]); } }
  // the pole sign
  poleSign(H,K);
  mesh(L); mesh(Q,m.sign);
},

// 1: slabs poured, first columns of the car frame, brick and chrome on site, pole footing
build1(H){
  const {m,face,block,steelframe,siteboard,bx,bb,shade,pick,mesh,add,cy,PRIMER,YEL,skin,at,GEO}=H, K=shopKit(H), CK=CN(H), L=[];
  bx(CX0+.25,CX1-.25,0,.45,CZ0+CR,CZ1-CR,m.slab); bx(CX0+CR,CX1-CR,0,.45,CZ0+.25,CZ1-.25,m.slab); [[CX0+CR,CZ0+CR],[CX1-CR,CZ0+CR],[CX0+CR,CZ1-CR],[CX1-CR,CZ1-CR]].forEach(([x,z])=>add(cy(CR-.25,CR-.25,.45,16),m.slab,x,.225,z));
  K.band(P,0,.45,{tw:1.4,cols:[[170,168,162],[184,182,176]],d:.18,o:-.2,mt:m.any});
  for(let s=0;s<P.L;s+=2.6){ const p=P.at(s); if(atBack(p)) continue; bb(L,p[0]-p[2]*.4-.18,p[0]-p[2]*.4+.18,.45,2.0,p[1]-p[3]*.4-.18,p[1]-p[3]*.4+.18,shade(pick(PRIMER),.2)); } CK.pillars(COLS,0,1.7,.24);
  block(KX0,KX1,KZ0,KZ1,0,.5,m.slab); block(QX0,QX1,KZ1,QZ1,0,.4,m.slab);
  const brick={tw:1.2,th:.9,cols:BUFF,mt:m.any}; skin(flip(face('x',KX0)),KZ0+.05,KZ1-.05,.5,1.4,brick); skin(flip(face('z',KZ0)),KX0+.05,KX1-.05,.5,1.4,brick);
  for(let i=0;i<4;i++){ const x=-11+(i%2)*1.6,z=-2+(i>>1)*1.6; bb(L,x-.7,x+.7,.5,.65,z-.7,z+.7,[150,120,90]); for(let j=0;j<5;j++) bb(L,x-.6,x+.6,.65+j*.2,.83+j*.2,z-.6,z+.6,shade(pick(BUFF),.1)); }
  [[1,-5],[1,-2.6],[1,4]].forEach(([x,z],k)=>{ bb(L,x-.95,x+.95,.45,.62,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.62+j*.36,.95+j*.36,z-.85,z+.85,shade(pick(k?CK.JADE_TILE:CHR),.22)); });     // roof tile and brick on pallets
  bb(L,PX-1.9,PX+1.9,0,.7,PZ-1.0,PZ+1.0,[160,158,152]); [-1.2,1.2].forEach(o=>bb(L,PX+o*.707-.2,PX+o*.707+.2,.7,1.6,PZ-o*.707-.2,PZ-o*.707+.2,[200,206,210]));
  [[CX1+1.2,CZ0+1],[CX1+1.2,CZ1-1]].forEach(([x,z])=>bb(L,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL));
  mesh(L); siteboard(-6.0,7.6,0);
},

// 2: frame of the car and monitor, kitchen walls up, scaffold, pole posts standing
build2(H){
  const {m,face,block,steelframe,siteboard,scaffold,bx,bb,bg,shade,pick,mesh,add,cy,PRIMER,skin,at,GEO}=H, K=shopKit(H), CK=CN(H), RF=roofs(CK), L=[];
  bx(CX0+.25,CX1-.25,0,.45,CZ0+CR,CZ1-CR,m.slab); bx(CX0+CR,CX1-CR,0,.45,CZ0+.25,CZ1-.25,m.slab); [[CX0+CR,CZ0+CR],[CX1-CR,CZ0+CR],[CX0+CR,CZ1-CR],[CX1-CR,CZ1-CR]].forEach(([x,z])=>add(cy(CR-.25,CR-.25,.45,16),m.slab,x,.225,z));
  const col=()=>shade(pick(PRIMER),.2), pts=[]; for(let s=0;s<P.L-.5;s+=2.0){ const p=P.at(s); pts.push([p[0]-p[2]*.3,p[1]-p[3]*.3]); }
  pts.forEach(([x,z])=>bb(L,x-.16,x+.16,.45,Y_EV,z-.16,z+.16,col()));
  [Y_W0,Y_W1,Y_EV].forEach(y=>pts.forEach(([x,z],i)=>{ const [a,b]=pts[(i+1)%pts.length]; L.push([bg([x,y,z],[a,y,b],.12,.12,4),col()]); }));
  CK.roofframe({...RF.car,deck:0}); corners(CK); CK.roofframe(RF.top); CK.roofframe({...RF.kit,deck:0,wood:0}); K.band(P,Y_PL,Y_W0-.34,{tw:.95,th:.34,cols:CHR,d:.12,o:.1,v:.16,skip:pm=>atBack(pm)||pm[2]>.5&&pm[1]>-3});
  [MX0,MX1].forEach(x=>{ for(let z=MZ0;z<=MZ1+.01;z+=(MZ1-MZ0)/5) bb(L,x-.12,x+.12,Y_EV,MY,z-.12,z+.12,col()); L.push([bg([x,MY,MZ0],[x,MY,MZ1],.12,.12,4),col()]); });
  K.band(P,.45,Y_PL,{tw:1.2,cols:GRAN,d:.22,o:.04,skip:pm=>atBack(pm)});
  bx(CX0+.5,CX1-.5,Y_EV-.25,Y_EV-.1,CZ0+1,CZ1-1,m.deck);
  block(KX0,KX1,KZ0,KZ1,0,.5,m.slab); const brick={tw:1.2,th:.9,cols:BUFF,mt:m.any};
  const Z=face('z',KZ1),B=flip(face('x',KX0)),N=flip(face('z',KZ0));
  block(KX0+.3,KX1-.2,KZ0+.3,KZ1-.3,.5,6.2,m.black);
  skin(Z,KX0+.05,KX1-.05,.5,6.2,{...brick,holes:[[-5.1,-3.7,0,2.7],[-10.4,-8.8,5.0,6.2]]}); skin(B,KZ0+.05,KZ1-.05,.5,5.4,{...brick,holes:[[-6,-4.4,0,2.7]]}); skin(N,KX0+.05,KX1-.05,.5,4.6,brick);
  scaffold(Z,KX0,-6.0,6.0); steelframe(KX0+.3,KX1-.2,KZ0+.3,KZ1-.3,KE,{nx:3,nz:3,floors:1,brace:0});
  block(QX0,QX1,KZ1,QZ1,0,.4,m.slab);
  [-1.2,1.2].forEach(o=>{ bb(L,PX+o*.707-.2,PX+o*.707+.2,.7,PH-1,PZ-o*.707-.2,PZ-o*.707+.2,REDE[0]); }); bb(L,PX-1.9,PX+1.9,0,.7,PZ-1.0,PZ+1.0,[160,158,152]);
  for(let y=1.6;y<PH-1;y+=2.6) L.push([bg([PX-.85,y,PZ+.85],[PX+.85,y,PZ-.85],.08,.08,4),[200,206,210]]);
  mesh(L); siteboard(CX1+1.6,6.0,0);
},

// 3: car closed in except the sunny windows, monitor half roofed, kitchen and cooler done, pole boards blank
build3(H){
  const {m,face,block,skin,flat,trim,glaze,unit,stack,vault,bx,bb,bg,shade,pick,mesh,add,cy,at,GEO,THREE,scaffold,siteboard,pdoor,PRIMER}=H, K=shopKit(H), CK=CN(H), RF=roofs(CK), L=[],Q=[];
  car(H,K,{lit:0,glass:1,skipX:()=>false});
  // the sunny windows are still open: black holes with primed mullions over them
  for(let s=0;s<P.L;s+=1.25){ const p=P.at(s); if(p[2]>.5&&p[1]>-8&&p[1]<6&&!atVest(p)) bb(L,p[0]+p[2]*.12,p[0]+p[2]*.42,Y_W0,Y_W1,p[1]-.08,p[1]+.08,shade(pick(PRIMER),.2)); }
  CK.roofframe({...RF.car,part:.55}); corners(CK);
  bx(MX0,MX1,Y_EV,MY,MZ0,MZ1,m.black); [MX0,MX1].forEach(x=>{ for(let z=MZ0;z<=MZ1+.01;z+=(MZ1-MZ0)/5) bb(L,x-.12,x+.12,Y_EV,MY,z-.12,z+.12,shade(pick(PRIMER),.2)); });
  CK.roofframe({...RF.top,part:.45});
  // vestibule frame only
  [[VX0,VZ0],[VX1-.2,VZ0],[VX0,VZ1],[VX1-.2,VZ1]].forEach(([x,z])=>bb(L,x-.14,x+.14,0,VE,z-.14,z+.14,shade(pick(PRIMER),.2))); CK.roofframe({...RF.vest});
  scaffold(face('x',CX1),-11.4,-4.2,Y_EV-.5);
  { block(KX0,KX1,KZ0,KZ1,0,KE,m.slab); const Z=face('z',KZ1),B=flip(face('x',KX0)),N=flip(face('z',KZ0)),X=face('x',KX1); const brick={tw:1.2,th:.9,cols:BUFF,mt:m.any};
    skin(Z,KX0+.05,KX1-.05,.05,KE-.05,{...brick,holes:[[-5.1,-3.7,0,2.7],[-10.4,-8.8,5.0,6.2],[-8.2,-6.6,5.0,6.2]]}); glaze(Z,-10.4,-8.8,5.0,6.2,2,1); glaze(Z,-8.2,-6.6,5.0,6.2,2,1); pdoor(Z,-4.4,[150,156,160],{w:1.4,h:2.6});
    skin(B,KZ0+.05,KZ1-.05,.05,KE-.05,brick); skin(N,KX0+.05,KX1-.05,.05,KE-.05,brick); skin(X,KZ0+.05,KZ1-.05,Y_EV-.4,KE-.05,brick);
    const y=CK.tileroof(RF.kit).top; unit(-5.6,y,-1.2,2.2,1.3,3.2,2); stack(SX,SZ,SH-3,.6,{y0:y,band:0,q:[212,218,220]}); }
  { block(QX0,QX1,KZ1,QZ1,0,QE,m.slab); const pan={tw:1.15,th:QE,cols:WHT,mt:m.any}; skin(face('z',QZ1),QX0+.05,QX1-.05,.05,QE-.05,pan); skin(face('x',QX1),KZ1+.05,QZ1-.05,.05,QE-.05,pan); bx(QX0-.15,QX1+.15,QE,QE+.25,KZ1,QZ1+.15,m.plateG); }
  poleSign(H,K,{words:0,lit:0,team:0});
  mesh(L); siteboard(CX1+1.7,6.6,0); clean(H);
},

// 1: burnt out: roof and monitor gone, chrome shell ragged, kitchen walls broken, the pole sign down across the front
destroyed1(H){
  const {m,face,broken,rubble,scorch,bx,bb,bg,shade,pick,mesh,add,cy,at,GEO,THREE,BURNT,skin,trim,R,J}=H, K=shopKit(H), CK=CN(H), RF=roofs(CK), L=[];
  scorch(KX0,CX1+2,CZ0,CZ1); scorch(PX-3,PX+3,PZ-2.5,PZ+3);
  const SCH=[[112,114,112],[96,98,97],[124,126,122],[84,84,82],[66,64,62]], hf=s=>{ const p=P.at(s); return atBack(p)?0:Math.max(.6,4.6-Math.abs(Math.sin(s*.31))*2.8-(p[1]>-3&&p[1]<2&&p[2]>.5?3.4:0)); };
  bx(CX0+.5,CX1-.5,0,.5,CZ0+1,CZ1-1,m.rub);
  { const Lb=[]; for(let s=0;s<P.L;s+=1.1){ const h=hf(s)+J(.6); if(h<.3) continue; const pa=P.at(s),pb=P.at(s+1.0),dx=pb[0]-pa[0],dz=pb[1]-pa[1],l=Math.hypot(dx,dz),ry=Math.atan2(-dz/l,dx/l); for(let y=0;y<h;y+=.6) Lb.push([at(GEO(Math.max(.1,l-.05),Math.min(.56,h-y),.16),(pa[0]+pb[0])/2+pa[2]*.12,y+Math.min(.56,h-y)/2,(pa[1]+pb[1])/2+pa[3]*.12,J(.04),ry,J(.06)),(y>=Y_W0-.6&&y<Y_W0)||(y>=Y_W1&&y<Y_W1+.6)?shade([140,44,38],.2):shade(pick(y<Y_PL?BURNT:SCH),.3)]); } mesh(Lb); }
  // a few window posts still standing, black
  for(let s=0;s<P.L;s+=2.5){ const p=P.at(s); if(atBack(p)||hf(s)<2) continue; bb(L,p[0]-.08,p[0]+.08,0,Math.min(Y_EV-.6,hf(s)+1.2),p[1]-.08,p[1]+.08,[40,38,36]); }
  // the car's roof has dropped inside its walls, the far end of the clerestory roof still on its posts
  CK.brokenroof({...RF.car,z0:-11.6,z1:1.5,y:3.9,h:1.3,sag:1,keep:.5,drop:3.8}); CK.brokenroof({...RF.car,x0:-2.6,x1:4.4,z0:4.5,z1:10.4,y:2.2,h:1.2,sag:1.1,keep:.5,drop:2.1}); CK.brokenroof({...RF.top,z0:-9,z1:-3,y:5.6,sag:.7,keep:.55,drop:3});
  CK.brokenroof({...RF.kit,z0:-8.2,z1:0,y:6.0,h:.9,sag:.5,keep:.45,drop:5.8}); CK.tilefall(CX1,CX1+3,-3,10,45,CK.JADE_TILE); CK.pillars([COLS[2]],0,4.8,.24);
  // kitchen shell
  { const Z=face('z',KZ1),B=flip(face('x',KX0+.3)),N=flip(face('z',KZ0+.3)),X=face('x',KX1);
    broken(Z,KX0,KX1,s=>s>-5.2&&s<-3.6?0:6.2-Math.abs(s+8)*.5,{cols:[[168,164,154],[140,136,128],...BURNT]}); broken(B,KZ0,KZ1,s=>6.6-Math.max(0,s)*.4,{cols:[[168,164,154],...BURNT]}); broken(N,KX0,KX1,s=>6.8-Math.abs(s+7)*.3,{cols:[[168,164,154],...BURNT]}); broken(X,KZ0,KZ1,s=>5.6);
    trim(B,KZ0+.4,-3,5.6,.3); add(at(cy(.6,.6,8.4,12),0,0,0,.12,0,.1),m.rub,SX,4.2,SZ); }
  { const Z=face('z',QZ1); broken(Z,QX0,QX1,s=>3.4-Math.abs(s+9.5)*.4,{cols:[[180,180,176],[150,150,146],...BURNT]}); broken(face('x',QX1),KZ1,QZ1,s=>3.2,{cols:[[170,170,166],...BURNT]}); }
  rubble(CX0+.3,CX1-.3,CZ0+.5,CZ1-.5,2.4,150,{ember:.08}); rubble(KX0+.4,KX1-.4,KZ0+.4,KZ1-.4,2.8,120,{ember:.06});
  // pole sign: one post snapped, the boards lie across the lawn, the disc rolled against them
  { const T=[]; bb(L,PX-1.9,PX+1.9,0,.7,PZ-1.0,PZ+1.0,[120,118,112]); bb(L,PX+.85-.2,PX+.85+.2,.7,7.6,PZ-.85-.2,PZ-.85+.2,[110,112,114]); bb(L,PX-.85-.2,PX-.85+.2,.7,3.2,PZ+.85-.2,PZ+.85+.2,[100,100,100]);
    L.push([bg([PX-.85,3.2,PZ+.85],[PX-4.6,.4,PZ+2.8],.2,.2,4),[96,98,100]]); bb(T,PX+.85-.24,PX+.85+.24,4.6,5.4,PZ-.85-.24,PZ-.85+.24,[255,255,255]);
    L.push([at(GEO(7.2,2.6,.5),PX-1.6,1.0,PZ+3.0,-1.35,.5,0),[120,40,34]]); L.push([at(GEO(5.2,2.4,.5),PX+.4,.45,PZ+5.6,-1.5,.3,0),[150,142,124]]);
    L.push([at(cy(2.2,2.2,.5,28),PX-4.6,2.2,PZ+5.4,0,.8,1.45),[150,138,114]]); mesh(T,m.team); }
  mesh(L);
},

// 2: low heap; the snapped pole stump and the round disc are what is left to see
destroyed2(H){
  const {m,face,broken,rubble,scorch,bx,bb,shade,pick,mesh,add,cy,at,GEO,BURNT,J}=H, CK=CN(H), RF=roofs(CK), L=[];
  scorch(KX0,CX1+2,CZ0,CZ1); bx(CX0+.5,CX1-.5,0,.4,CZ0+1,CZ1-1,m.rub);
  { const Lb=[]; for(let s=0;s<P.L;s+=1.1){ const p=P.at(s); if(atBack(p)) continue; const h=.6+Math.abs(Math.sin(s*.7))*1.3; for(let y=0;y<h;y+=.6) Lb.push([at(GEO(1.0,Math.min(.56,h-y),.16),p[0]+p[2]*.12,y+Math.min(.56,h-y)/2,p[1]+p[3]*.12,0,Math.atan2(p[2],p[3])+Math.PI/2*0,0),shade(pick(BURNT),.3)]); } mesh(Lb); }
  broken(flip(face("x",KX0+.3)),KZ0,KZ1,s=>1.3-Math.max(0,s)*.05,{cols:[[160,156,146],...BURNT]}); broken(flip(face("z",KZ0+.3)),KX0,KX1,s=>1.2,{cols:[[160,156,146],...BURNT]});
  rubble(CX0,CX1,CZ0+.3,CZ1-.3,1.5,170); rubble(KX0+.2,KX1,KZ0+.2,KZ1+3,1.8,170); add(cy(.6,.6,1.6,12),m.rub,SX,.8,SZ); CK.brokenroof({...RF.top,x0:-.6,x1:3.4,z0:-8,z1:-1,y:.9,h:1.3,sag:.7,keep:.55,drop:.8}); CK.tilefall(CX0,CX1+2.5,CZ0+1,CZ1,110,CK.JADE_TILE,1.0); CK.tilefall(KX0,KX1,KZ0,KZ1,40,CK.JADE_TILE,1.2);
  bb(L,PX-1.9,PX+1.9,0,.6,PZ-1.0,PZ+1.0,[110,108,104]); bb(L,PX+.85-.2,PX+.85+.2,.6,2.4,PZ-.85-.2,PZ-.85+.2,[100,100,100]);
  L.push([at(cy(2.2,2.2,.45,28),PX-1.8,.25,PZ+4.4,0,0,0),[146,134,110]]); L.push([at(GEO(6.4,.4,2.4),PX-1,.25,PZ+1.4,0,.6,0),[104,44,38]]);
  mesh(L);
}});
}
