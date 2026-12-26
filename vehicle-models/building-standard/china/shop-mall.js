// Chinese shopping centre (cn-shop-mall), 4 × 4 tiles: the counterpart of the Shopping Mall on the same plan.
// Kept: two big department stores joined by a glass-vaulted concourse, the tall round glass rotunda as the landmark on the sunny front,
// a row of small shop units on the shaded side, the shopping-bag sign, the solar roof and the twin-leg pylon by the drive.
// Chinese: jade tile eaves round both stores and the shop row, the rotunda carries a round double-eaved jade roof with a gilt finial instead
// of a dome, red lattice glazing, a tiled gate at the doors, 百货 (department store) and 商场 (shopping centre) signs.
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
const A1={x0:-28,x1:-14,z0:-18,z1:16,h:18.6};                 // back department store
const A2={x0:-9,x1:12,z0:-26,z1:-7,h:15.4};                   // sunny-corner department store
const CC={x0:-14,x1:12,z0:-7,z1:7,h:11.2,vr:3.8};               // concourse and its glass vault
const SW={x0:-14,x1:3.4,z0:7,z1:16,h:8.2};                    // shop units along the shaded side
const RX=13.6, RZ=0, RR=6.0, RH=19.6, RD=6.2, RS=33.0;         // rotunda: centre, radius, eave, dome rise, spire top
const PX=9.8, PZ=12.0, PH=20.6;                             // pylon sign
const SAND=[[230,215,182],[221,205,170],[237,224,194],[213,196,161],[226,211,177]], RDC=[124,34,27], EAVE=[[78,100,84],[150,118,60],[70,92,80],[120,36,28]], WHT=[[222,226,228],[212,218,220],[230,233,234],[204,210,213]];
const DK=[52,60,66], LT=[255,226,160], STEELC=[[92,102,110],[78,88,96],[108,118,126]];
const FASCIA=[[128,36,28],[58,92,75],[108,64,34]];
const T1Y=RH-.25, T2Y=23.7, R2=4.5;                          // round roofs: lower eave, upper eave, radius of the upper glass ring
const CYL=(r,y0,y1,H,mt,n=24)=>H.add(H.cy(r,r,y1-y0,n),mt,RX,(y0+y1)/2,RZ);
// every straight tiled roof, shared by all states
const roofs=CK=>{ const g={cols:CK.JADE_TILE,kind:'skirt',flare:.15}, B=(b,o)=>({x0:b.x0,x1:b.x1,z0:b.z0,z1:b.z1,y:b.h-.4,...g,...o}); return {
  s1:B(A1,{h:1.6,run:1.7,over:.75,lift:1.0,tw:1.05,th:1.1}), s2:B(A2,{h:1.6,run:1.7,over:.75,lift:1.0,tw:1.05,th:1.1}), sw:B(SW,{h:1.0,run:1.0,over:.7,lift:.6,tw:.85,th:.8}),
  cap:{x0:-4.0,x1:4.0,z0:-.8,z1:.8,y:PH+.25,h:1.15,over:.75,lift:.6,flare:.15,kind:'hip',ax:'x',ins:1.4,band:0,tw:.8,th:.75,cols:CK.JADE_TILE}}; };
const turned=(H,x,z,ry,fn)=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(g=>{ g.position.set(x,0,z); g.rotation.y=ry; }); };
const clean=H=>{ const Z=[]; H.root.traverse(o=>{ if(o.isMesh&&!o.geometry.attributes.position.count) Z.push(o); }); Z.forEach(o=>o.parent.remove(o)); };
// round tiled roof on the rotunda axis, from radius r0 at the eave up to r1; cover(a 0..1 round, t 0..1 up) leaves gaps
const ring=(r0,r1,y,h)=>(a,t)=>{ const r=r0+(r1-r0)*t+.25*Math.pow(1-t,3), A=a*2*Math.PI; return [RX+Math.cos(A)*r,y+h*(.5*t+.5*t*t)+.28*Math.pow(1-t,4),RZ+Math.sin(A)*r]; };
const roundroof=(H,CK,{r0,r1,y,h,cover=()=>1,cols=CK.JADE_TILE,hips=8,rim=1})=>{ const {THREE,GEO,shade,pick,mesh,V,at,cy}=H, S=ring(r0,r1,y,h), L=[], K=[], n=Math.round(2*Math.PI*r0/.95/8)*8, len=Math.hypot(r0-r1,h), rows=Math.round(len/.95);
  for(let j=0;j<rows;j++){ const t0=j/rows,t1=(j+1)/rows,tm=(t0+t1)/2,rm=r0+(r1-r0)*tm,st=2*Math.PI*rm/n<.26?4:2*Math.PI*rm/n<.52?2:1; for(let i=0;i<n;i+=st){ const a=(i+st/2)/n; if(!cover(a,tm)) continue; const w=2*Math.PI*rm/n*st, p=V(...S(a,t0)), q=V(...S(a,t1)), d=q.clone().sub(p), l=d.length(); d.normalize(); const e=V(-Math.sin(a*2*Math.PI),0,Math.cos(a*2*Math.PI)), N=new THREE.Vector3().crossVectors(e,d); if(N.y<0){ N.negate(); e.negate(); } const M=new THREE.Matrix4().makeBasis(e.clone(),d,N), c=p.clone().add(q).multiplyScalar(.5), s=shade(pick(cols),.32);
      const put=(g,k)=>{ g.applyMatrix4(new THREE.Matrix4().makeRotationX(.05)).applyMatrix4(M); g.translate(c.x+N.x*k,c.y+N.y*k,c.z+N.z*k); return g; };
      L.push([put(GEO(w*.98,l+.05,.08),.06),s.map(v=>v*.62)],[put(new THREE.CylinderGeometry(w*.27,w*.3,l+.03,5,1,true,-Math.PI/2,Math.PI),.09),s]); if(j===0) K.push([at(GEO(.3,.34,.42),...S(a,0),0,-a*2*Math.PI,0),s.map(v=>Math.min(255,v*1.2+8))]); } }
  // dark cone under the tiles, eave board, rafter ends, ridges with raised tips
  if(rim){ const P=[]; for(let j=0;j<=6;j++){ const q=S(0,j/6); P.push(new THREE.Vector2(q[0]-RX-.02,q[1]-.04)); } const g=new THREE.LatheGeometry(P,48); g.translate(RX,0,RZ); const b=H.add(g,H.m.black); b.material=b.material.clone(); b.material.side=THREE.DoubleSide; b.material.onBeforeCompile=H.m.black.onBeforeCompile; b.material.customProgramCacheKey=H.m.black.customProgramCacheKey; }
  for(let i=0;i<40;i++){ if(!cover((i+.5)/40,0)) continue; CK.beam(K,S(i/40,0),S((i+1)/40,0),.18,.34,shade([70,34,27],.2),-.22); }
  for(let i=0;i<hips;i++){ const a=(i+.5)/hips; if(!cover(a,.1)) continue; for(let j=0;j<6;j++) if(cover(a,(j+.5)/6)){ CK.beam(K,S(a,j/6),S(a,(j+1)/6),.36,.32,shade([62,94,76],.15),.22); } const A=a*2*Math.PI,o=S(a,0); K.push([at(GEO(.34,.34,.9),o[0]+Math.cos(A)*.3,o[1]+.38,o[2]+Math.sin(A)*.3,0,-A+Math.PI/2,0),[92,130,108]],[at(GEO(.3,.6,.3),o[0]+Math.cos(A)*.7,o[1]+.68,o[2]+Math.sin(A)*.7),[104,142,120]]); }
  mesh(L); mesh(K); };
// its bare rafters and rings; to = how far round they still stand
const roundframe=(H,CK,{r0,r1,y,h,to=1,n=24,q=null})=>{ const S=ring(r0,r1,y,h), L=[], c=()=>H.shade(q||H.pick([[196,150,92],[180,134,80],[208,164,106]]),.22); for(let i=0;i<=n*to-.01;i++) for(let j=0;j<4;j++) CK.beam(L,S(i/n,j/4),S(i/n,(j+1)/4),.2,.28,c(),-.1); [0,.35,.7,1].forEach(t=>{ if(r0+(r1-r0)*t<.6) return; for(let i=0;i<32*to-.01;i++) CK.beam(L,S(i/32,t),S((i+1)/32,t),.18,.22,c(),t?.06:-.12); }); H.mesh(L); };
const LOW={r0:RR+.9,r1:R2+.1,y:T1Y,h:1.5}, TOP={r0:R2+1.15,r1:.35,y:T2Y,h:3.7};
const finial=(H,L)=>{ const y=T2Y+TOP.h, {at,cy,THREE}=H; [[.85,.55,.7,.35],[.45,.45,.5,.95],[.62,.62,.16,1.25]].forEach(([a,b,h,o])=>L.push([at(cy(a,b,h,14),RX,y+o,RZ),[176,136,66]])); L.push([at(new THREE.SphereGeometry(.72,14,10),RX,y+1.85,RZ),[214,170,86]],[at(cy(.2,.34,.6,10),RX,y+2.7,RZ),[176,136,66]],[at(new THREE.SphereGeometry(.36,10,8),RX,y+3.2,RZ),[226,184,98]],[at(new THREE.ConeGeometry(.18,1.6,8),RX,y+4.1,RZ),[214,170,86]]); };
const RP=rrect(RX-RR,RX+RR,RZ-RR,RZ+RR,RR), inR=(x,z,o=0)=>Math.hypot(x-RX,z-RZ)<RR+o;
const BURNTS=[[116,110,102],[96,92,86],[130,122,112],[80,76,72]];

function mallKit(H,K){
  const {m,R,bb,bg,shade,pick,mesh,at,GEO,THREE,add,cy,GLASS,WARM,face,skin,glaze,trim,flat,unit,PI}=H, CK=CN(H), L=[],Q=[];
  // glass barrel vault along x: arched steel ribs, panes between, white ridge and eave rails
  const glassVault=(x0,x1,zc,hw,E,rise,{panes=1,upto=1,ribs=1}={})=>{ const n=10,P=[]; for(let i=0;i<=n;i++){ const t=PI*i/n; P.push([zc-Math.cos(t)*hw,E+Math.sin(t)*rise]); } const nb=Math.max(2,Math.round((x1-x0)/2.4)),w=(x1-x0)/nb,G=[],B=[];
    for(let k=0;k<=nb;k++){ const x=x0+k*w; if(ribs) for(let i=0;i<n;i++) L.push([bg([x,P[i][1],P[i][0]],[x,P[i+1][1],P[i+1][0]],.13,.13,4),[226,230,232]]); }
    if(panes) for(let k=0;k<Math.round(nb*upto);k++) for(let i=0;i<n;i++){ const [z0,y0]=P[i],[z1,y1]=P[i+1],l=Math.hypot(z1-z0,y1-y0),an=Math.atan2(y1-y0,z1-z0),xc=x0+(k+.5)*w; G.push([at(GEO(w-.2,.08,l-.12),xc,(y0+y1)/2,(z0+z1)/2,-an,0,0),shade(pick(R()<.1?[[176,206,206]]:[[120,170,176],[140,186,190],[108,156,166]]),.12)]); }
    if(G.length) mesh(G,m.pane); [P[0],P[n]].forEach(([z,y])=>L.push([at(GEO(x1-x0,.3,.4),(x0+x1)/2,y+.05,z),[214,220,222]])); L.push([at(GEO(x1-x0,.25,.5),(x0+x1)/2,E+rise+.1,zc),[214,220,222]]); };
  // a small shop unit front: glass, door, coloured fascia with letters, canopy and lamp
  const unitFront=(F,s0,s1,col,word,{lit=1}={})=>{ glaze(F,s0+.4,s1-.4,.3,3.6,Math.max(2,Math.round((s1-s0)/1.4)),2,{warm:lit?.35:0,fr:0}); F.bb(L,s0+.1,s0+.42,0,5.3,0,.34,RDC); F.bb(L,s1-.42,s1-.1,0,5.3,0,.34,RDC);
    F.bb(L,s0+.1,s1-.1,3.7,5.3,0,.3,shade(col,.05)); F.bb(L,s0,s1,5.3,5.5,0,.5,[226,230,232]); F.bb(L,s0+.3,s1-.3,3.6,3.75,0,.9,[92,40,32]); if(word) CK.letters(Q,F,(s0+s1)/2,4.5,word,1.2,[244,212,130],{d0:.3,d1:.42}); if(lit) CK.lanterns(F,[s0+.75,s1-.75],2.7,{r:.36,d:.7}); };
  // dark membrane roof tiles over a flat deck, leaving holes for skylights
  const deck=(x0,x1,z0,z1,y,skip=()=>false)=>{ const D=[],q=[[84,88,92],[76,80,84],[92,96,100]]; for(let x=x0+.6;x<x1-.7;x+=1.5) for(let z=z0+.6;z<z1-.7;z+=1.5){ const w=Math.min(1.42,x1-.6-x),d=Math.min(1.42,z1-.6-z); if(skip(x+w/2,z+d/2)) continue; D.push([at(GEO(w,.08,d),x+w/2,y+.04,z+d/2),shade(pick(q),.1)]); } mesh(D); };
  // a solar array of small cells on low frames
  const solar=(x0,x1,z0,z1,y)=>{ const S=[],F=[]; for(let x=x0;x<x1-.1;x+=2.2) for(let z=z0;z<z1-.1;z+=1.2){ F.push([at(GEO(2.0,.5,.12),x+1,y+.25,z+.1),[60,64,68]]); S.push([at(GEO(2.0,.08,1.0),x+1,y+.6,z+.55,-.25,0,0),shade([40,62,96],.15)]); } mesh(F); mesh(S); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); L.length=Q.length=0; };
  return {L,Q,glassVault,unitFront,deck,solar,flush};
}

// department store 1: warm precast panels, glass entrance box, STYLE letters, roof gear
function store1(H,K,M,{upto=1,entry=1,roofs:rf=1,part=1}={}){
  const {m,face,block,skin,glaze,trim,flat,unit,bb,bx,shade,pick}=H, CK=CN(H), RF=roofs(CK), {L,Q}=M, h=A1.h*upto, pc={tw:2.3,th:1.5,cols:SAND,mt:m.any};
  block(A1.x0,A1.x1,A1.z0,A1.z1,0,h,m.slab); const Z=face('z',A1.z1),N=flip(face('z',A1.z0)),B=flip(face('x',A1.x0)),X=face('x',A1.x1);
  skin(Z,A1.x0+.05,A1.x1-.05,.05,h-.05,{...pc,holes:entry?[[-25,-17,0,6.4]]:[]}); skin(N,A1.x0+.05,A1.x1-.05,.05,h-.05,pc); skin(B,A1.z0+.05,A1.z1-.05,.05,h-.05,{...pc,holes:[[-12,-6,0,4.6]]}); skin(X,A1.z0+.05,A1.z1-.05,.05,h-.05,pc);
  if(upto<1) return;
  // horizontal reveals and a ribbon of high windows on the visible faces
  [[Z,A1.x0,A1.x1],[X,A1.z0,A1.z1]].forEach(([F,a,b])=>{ if(F!==Z) F.bb(L,a,b,8.6,8.9,0,.3,shade(SAND[3],.04)); if(F===Z) CK.latwin(F,a+1.4,b-1.4,10.2,12.8,{nx:9,ny:2,warm:.2}); else CK.latwin(F,8.6,b-1.0,11.4,13.6,{nx:5,ny:2,warm:.2}); CK.painted(L,F,a,b,A1.h-2.9,A1.h-2.2,0,.36); });
  if(entry){ const L2=L; CK.latwin(Z,-25,-17,.1,5.7,{nx:6,ny:3,warm:.4}); CK.pillars([[-25.3,A1.z1+1.8],[-16.7,A1.z1+1.8]],0,5.8,.3); Z.bb(L2,-25.6,-16.4,5.8,6.4,0,2.1,RDC); CK.pent(Z,-25.8,-16.2,6.7,2.3,{cols:CK.JADE_TILE,h:.8}); CK.hsign(Z,-21,9.2-.1,'百货',{size:2.0}); K.lamp(Z,-26.2,4,L,Q); K.lamp(Z,-15.8,4,L,Q); }
  H.bigdoor(B,-12,-6,4.6,[150,158,150]);
  if(rf){ const d=part<1?CK.roofframe({...RF.s1,part}):CK.tileroof(RF.s1), y=d.top; M.deck(d.x0-.5,d.x1+.5,d.z0-.5,d.z1+.5,y,(x,z)=>x>-20.6&&x<-18.4); unit(-24,y,-12,3,1.6,4,2); unit(-24,y,-4,3,1.6,4,2); unit(-18,y,6,2.4,1.2,3,1); CK.solarheater(-24,y+.08,6,{n:3,w:2.4}); for(let z=-14;z<12;z+=3.2) bb(L,-20.4,-18.6,y,y+.7,z,z+2.2,[150,190,196]); }
}
// department store 2: cool metal panels, dark glass band, a corner glass stair, shopping-bag sign
function store2(H,K,M,{upto=1,sign=1,roofs:rf=1,glass=1,part=1}={}){
  const {m,face,block,skin,glaze,trim,flat,unit,bb,bx,shade,pick}=H, CK=CN(H), RF=roofs(CK), {L,Q}=M, h=A2.h*upto, mp={tw:1.7,th:1.2,cols:CK.RENDER,mt:m.any};
  block(A2.x0,A2.x1,A2.z0,A2.z1,0,h,m.slab); const X=face('x',A2.x1),Z=face('z',A2.z1),N=flip(face('z',A2.z0)),B=flip(face('x',A2.x0));
  const hx=[[-24.6,-20.4,0,h],[-16,-10,0,4.8]];
  skin(X,A2.z0+.05,A2.z1-.05,.05,h-.05,{...mp,holes:glass?hx:[]}); skin(N,A2.x0+.05,A2.x1-.05,.05,h-.05,{...mp,holes:[[0,6,0,4.6]]}); skin(B,A2.z0+.05,A2.z1-.05,.05,h-.05,mp); skin(Z,A2.x0+.05,A2.x1-.05,CC.h-.5,h-.05,mp);
  if(glass){ CK.latwin(X,-24.6,-20.4,.1,h-1.6,{nx:3,ny:8,warm:.25}); CK.latwin(X,-16,-10,.2,4.5,{nx:4,ny:2,warm:.45}); CK.pent(X,-16.8,-9.2,4.9,1.9,{cols:CK.JADE_TILE,h:.7}); K.lamp(X,-16.8,3.6,L,Q); K.lamp(X,-9.2,3.6,L,Q); }
  if(upto<1) return;
  CK.latwin(X,-19.6,-7.8,7.4,9.2,{nx:9,ny:1,warm:.2}); N.bb(L,A2.x0,A2.x1,8.0,8.2,0,.3,STEELC[0]);
  [[X,A2.z0,A2.z1],[N,A2.x0,A2.x1],[Z,A2.x0,A2.x1]].forEach(([F,a,b])=>{ CK.painted(L,F,a,b,A2.h-1.0,A2.h-.4,0,.3); });
  if(sign){ // shopping-bag picture sign on the sunny wall
    const c=-14,y=9.9; X.bb(L,c-2.4,c+2.4,y,y+3.5,0,.3,[150,38,30]); X.bb(Q,c-1.2,c+1.2,y+.5,y+2.4,.3,.45,[248,244,232]); X.bar(Q,[c-.7,y+2.4],[c-.5,y+3.1],.14,.45,[248,244,232]); X.bar(Q,[c+.7,y+2.4],[c+.5,y+3.1],.14,.45,[248,244,232]); X.bar(Q,[c-.5,y+3.1],[c+.5,y+3.1],.14,.45,[248,244,232]); X.bb(Q,c-.8,c+.8,y+1.2,y+1.4,.45,.52,[214,160,52]); }
  if(rf){ const d=part<1?CK.roofframe({...RF.s2,part}):CK.tileroof(RF.s2), y=d.top; M.deck(d.x0-.5,d.x1+.5,d.z0-.5,d.z1+.5,y); unit(-5,y,-21,3,1.6,4,2); unit(-5,y,-13,2.2,1.2,2.6,1); M.solar(-1.4,9.4,-23.6,-9.6,y+.08); }
}
// concourse walls and vault, and the shop units
function concourse(H,K,M,{vault=1,panes=1,shops=1,upto=1,roofs:rf=1}={}){
  const {m,face,block,skin,glaze,trim,flat,unit,bb,bx,shade,pick}=H, CK=CN(H), RF=roofs(CK), {L,Q}=M, st={tw:2.3,th:1.5,cols:SAND,mt:m.any};
  block(CC.x0,CC.x1,CC.z0,CC.z1,0,CC.h*upto,m.slab); const N=flip(face('z',CC.z0));
  skin(N,CC.x0+.05,CC.x1-.05,A2.h*upto>CC.h?CC.h-.5:.05,CC.h*upto-.05,st);
  if(upto>=1){ [[face('z',CC.z1),CC.x0,CC.x1],[N,CC.x0,CC.x1]].forEach(([F,a,b])=>{ F.bb(L,a,b,CC.h-.35,CC.h,0,.45,[226,230,232]); }); bx(CC.x0,CC.x1,CC.h-.2,CC.h+.1,CC.z0,CC.z1,m.deck);
    if(vault) M.glassVault(CC.x0,CC.x1-.5,0,CC.z1-1.4,CC.h,CC.vr,{panes}); }
  // shop units on the shaded side
  const h=SW.h*upto; block(SW.x0,SW.x1,SW.z0,SW.z1,0,h,m.slab); const Z=face('z',SW.z1),X=face('x',SW.x1);
  const ws=['鞋店','茶','书店'],n=3,w=(SW.x1-SW.x0)/n;
  for(let i=0;i<n;i++){ const a=SW.x0+i*w,b=a+w; if(shops) M.unitFront(Z,a,b,FASCIA[i],ws[i]); else Z.bx(a+.3,b-.3,.1,3.6,-.1,0,m.black); }
  skin(Z,SW.x0+.05,SW.x1-.05,5.5,h-.05,{tw:1.25,th:1.4,cols:SAND,mt:m.any}); skin(X,SW.z0+.05,SW.z1-.05,.05,h-.05,{tw:1.25,th:1.4,cols:SAND,mt:m.any,holes:[[10,13,0,3.4]]}); if(shops) glaze(X,10,13,.1,3.4,2,2,{warm:.3});
  if(upto>=1&&rf){ const d=shops?CK.tileroof(RF.sw):CK.roofframe({...RF.sw,part:.5}), y=d.top; M.deck(d.x0-.5,d.x1+.5,d.z0-.5,d.z1+.5,y); [-10,-2].forEach(x=>unit(x,y,11.4,1.8,1.0,2.2,1)); }
}
// the rotunda: glass drum on a stone plinth, floor bands, ribbed glass dome and spire
function rotunda(H,K,M,{upto=1,glass=1,dome=1,domeGlass=1,spire=1,entry=1,ribsOnly=0}={}){
  const {m,bb,bg,shade,pick,mesh,at,GEO,add,cy,THREE,PI}=H, CK=CN(H), {L,Q}=M, h=RH*upto, CHRW=[[226,230,232],[214,220,222]];
  add(cy(RR-.25,RR-.25,h-.1,24),m.black,RX,(h-.1)/2,RZ);
  const sk=pm=>pm[0]<CC.x1-.3&&Math.abs(pm[1])<CC.z1-.2&&false;
  K.band(RP,0,1.0,{tw:1.6,cols:SAND,d:.3,o:0,mt:m.any});
  if(glass){ K.ribbon(RP,1.0,Math.min(h,RH-1.6),{pw:1.5,mull:RDC,rows:Math.max(1,Math.round((Math.min(h,RH-1.6)-1)/2.4)),warm:.09,skip:(pm)=>pm[0]<RX-RR*.75}); }
  [5.2,10.4,15.0].filter(y=>y<h).forEach(y=>K.band(RP,y-.3,y+.3,{tw:.8,cols:EAVE,d:.28,o:.12,mt:m.any}));
  if(h<RH) return;
  K.band(RP,RH-1.6,RH-.2,{tw:.9,cols:EAVE,d:.4,o:.02,mt:m.any}); { const E=rrect(RX-RR-.95,RX+RR+.95,RZ-RR-.95,RZ+RR+.95,RR+.95); if(domeGlass) K.band(E,T1Y-.34,T1Y+.02,{tw:.95,d:.16,o:.1,mt:m.team}); }
  if(dome){ const RP2=rrect(RX-R2,RX+R2,RZ-R2,RZ+R2,R2); CYL(R2-.2,RH-.4,T2Y+.4,H,m.black); K.ribbon(RP2,RH+1.0,T2Y-.35,{pw:1.2,rows:1,warm:.3,mull:RDC}); K.band(RP2,T2Y-.4,T2Y+.1,{tw:.8,cols:EAVE,d:.3,o:0,mt:m.any});
    if(domeGlass){ roundroof(H,CK,LOW); roundroof(H,CK,TOP); } else { roundroof(H,CK,{...LOW,cover:a=>a>.35&&a<.85}); roundframe(H,CK,LOW); roundframe(H,CK,TOP); }
    if(spire){ const F=[]; finial(H,F); mesh(F); const E=rrect(RX-TOP.r0-.05,RX+TOP.r0+.05,RZ-TOP.r0-.05,RZ+TOP.r0+.05,TOP.r0+.05); K.band(E,T2Y-.3,T2Y+.05,{tw:.95,d:.16,o:.1,mt:m.team}); } }
  if(entry){ // entrance canopy and doors on the sunny side
    const X=H.face('x',RX+RR-.1); H.glaze(X,-2.4,2.4,.05,3.2,4,1,{warm:.5,fr:0}); CK.paifang(H.face('x',RX+RR-.35),-3.5,3.5,4.3,{d:1.1,text:'商场',cols:CK.JADE_TILE,over:.65,rh:1.0,r:.36}); CK.lanterns(X,[-2.7,2.7],3.4,{r:.42,d:1.0});
    X.bb(L,-4,4,0,.12,0,2.4,[196,190,180]); }
}
// pylon sign: two slim legs, a big cabinet with MALL on its faces, a bag picture panel below
function pylon(H,K,M,{upto=1,cab=1,words=1,team=1}={}){
  const {m,face,bb,shade,mesh}=H, CK=CN(H), F=face('z',0), A=[],B=[],T=[], h=PH*upto, ry=Math.PI/4;
  F.bb(A,-2.4,2.4,0,.6,-1.2,1.2,[170,168,162]); [-1.7,1.7].forEach(s=>F.bb(A,s-.32,s+.32,.6,Math.min(h,PH-4.4),-.32,.32,RDC));
  for(let y=2.6;y<Math.min(h,PH-5);y+=2.4) F.bb(A,-1.7,1.7,y,y+.14,-.1,.1,[196,200,204]);
  if(team&&h>8) [-1.7,1.7].forEach(s=>F.bb(T,s-.36,s+.36,6.0,6.8,-.36,.36,[255,255,255]));
  if(cab&&upto>=1){ const y0=PH-4.6; F.bb(A,-3.9,3.9,y0,PH,-.7,.7,[158,40,30]); F.bb(A,-4.05,4.05,PH,PH+.3,-.8,.8,[196,156,72]); F.bb(A,-4.05,4.05,y0-.3,y0,-.8,.8,[196,156,72]); [-4.05,3.85].forEach(s=>F.bb(A,s,s+.2,y0,PH,-.8,.8,[196,156,72])); turned(H,PX,PZ,ry,()=>CK.tileroof(roofs(CK).cap));
    if(words) CK.letters(B,F,0,y0+2.25,'商场',3.2,[246,214,120],{d0:.7,d1:.84});
    F.bb(A,-2.0,2.0,y0-4.4,y0-.3,-.4,.4,[248,244,232]); F.bb(B,-.9,.9,y0-3.7,y0-1.6,.4,.5,[176,64,52]); F.bar(B,[-.55,y0-1.6],[-.35,y0-1.0],.12,.5,[176,64,52]); F.bar(B,[.55,y0-1.6],[.35,y0-1.0],.12,.5,[176,64,52]); F.bar(B,[-.35,y0-1.0],[.35,y0-1.0],.12,.5,[176,64,52]); }
  K.stand([[A,m.any],[B,m.sign],[T,m.team]],PX,0,PZ,ry);
}

registerBuilding({ id:'cn-shop-mall', name:'Chinese Shopping Centre', role:'Storefront · 4 × 4 tiles', dist:122, ty:12, seed:1161,

build(H){
  const K=shopKit(H), M=mallKit(H,K);
  store1(H,K,M); store2(H,K,M); concourse(H,K,M); rotunda(H,K,M); pylon(H,K,M);
  M.flush(); clean(H);
},

// 1: slab, pile caps, the first ring of rotunda columns and the store frames starting
build1(H){
  const {m,block,steelframe,siteboard,bb,shade,pick,mesh,add,cy,PRIMER}=H, CK=CN(H), L=[]; [[1.2,10],[3.4,10],[1.2,12.2],[-20,4],[-20,6.4]].forEach(([x,z])=>{ bb(L,x-.95,x+.95,.5,.68,z-.9,z+.9,[176,140,90]); for(let j=0;j<3;j++) for(let i=0;i<4;i++) bb(L,x-.9+i*.46,x-.48+i*.46,.68+j*.36,1.01+j*.36,z-.85,z+.85,shade(pick(CK.JADE_TILE),.22)); });
  block(A1.x0,A1.x1,A1.z0,A1.z1,0,.5,m.slab); block(A2.x0,A2.x1,A2.z0,A2.z1,0,.5,m.slab); block(CC.x0,CC.x1,CC.z0,SW.z1,0,.5,m.slab); add(cy(RR,RR,.5,24),m.slab,RX,.25,RZ);
  steelframe(A1.x0+.5,A1.x1-.5,A1.z0+.5,A1.z1-.5,A1.h,{nx:3,nz:6,floors:2,upto:.22}); steelframe(A2.x0+.5,A2.x1-.5,A2.z0+.5,A2.z1-.5,A2.h,{nx:4,nz:3,floors:2,upto:.18});
  for(let i=0;i<12;i++){ const a=i/12*2*Math.PI; bb(L,RX+Math.cos(a)*(RR-.4)-.18,RX+Math.cos(a)*(RR-.4)+.18,.5,3.4,RZ+Math.sin(a)*(RR-.4)-.18,RZ+Math.sin(a)*(RR-.4)+.18,shade(pick(PRIMER),.2)); }
  for(let i=0;i<4;i++) for(let j=0;j<5;j++) bb(L,-6+i*2.6,-3.8+i*2.6,.5+j*.32,.78+j*.32,1,4,shade(pick(SAND),.08));
  bb(L,PX-2.4*.707-1,PX+2.4*.707+1,0,.6,PZ-2.4*.707-1,PZ+2.4*.707+1,[170,168,162]);
  mesh(L); siteboard(9,10,.5);
},

// 2: frames of the stores and shop units, vault arches and dome ribs up, scaffold on the rotunda
build2(H){
  const {m,block,steelframe,siteboard,scaffold,bb,bg,shade,pick,mesh,add,cy,face,PRIMER,skin}=H, CK=CN(H), RF=roofs(CK), K=shopKit(H), M=mallKit(H,K), L=[];
  block(A1.x0,A1.x1,A1.z0,A1.z1,0,.5,m.slab); block(A2.x0,A2.x1,A2.z0,A2.z1,0,.5,m.slab); block(CC.x0,CC.x1,CC.z0,SW.z1,0,.5,m.slab); add(cy(RR,RR,.5,24),m.slab,RX,.25,RZ);
  steelframe(A1.x0+.3,A1.x1-.3,A1.z0+.3,A1.z1-.3,A1.h,{nx:3,nz:6,floors:2}); steelframe(A2.x0+.3,A2.x1-.3,A2.z0+.3,A2.z1-.3,A2.h,{nx:4,nz:3,floors:2}); steelframe(CC.x0+.2,CC.x1-.3,CC.z0+.3,CC.z1-.3,CC.h,{nx:5,nz:2,floors:1,brace:0}); steelframe(SW.x0+.2,SW.x1-.3,SW.z0+.3,SW.z1-.3,SW.h,{nx:4,nz:1,floors:1,brace:0});
  M.glassVault(CC.x0,CC.x1-.5,0,CC.z1-1.4,CC.h,CC.vr,{panes:0}); M.L.forEach(e=>e[1]=shade(pick(PRIMER),.15));
  const col=()=>shade(pick(PRIMER),.2); for(let i=0;i<16;i++){ const a=i/16*2*Math.PI,x=RX+Math.cos(a)*(RR-.3),z=RZ+Math.sin(a)*(RR-.3); bb(L,x-.16,x+.16,.5,RH,z-.16,z+.16,col()); if(i%2===0){ const u=RX+Math.cos(a)*(R2-.1),v=RZ+Math.sin(a)*(R2-.1); bb(L,u-.14,u+.14,RH-.3,T2Y+.4,v-.14,v+.14,col()); L.push([bg([x,RH-.2,z],[u,RH-.2,v],.12,.12,4),col()]); } }
  roundframe(H,CK,LOW); roundframe(H,CK,TOP); CK.roofframe({...RF.s1,deck:0}); CK.roofframe({...RF.s2,deck:0}); CK.roofframe({...RF.sw,deck:0});
  [5.2,10.4,15.0,RH].forEach(y=>{ for(let i=0;i<16;i++){ const a=i/16*2*Math.PI,b=(i+1)/16*2*Math.PI; L.push([bg([RX+Math.cos(a)*(RR-.3),y,RZ+Math.sin(a)*(RR-.3)],[RX+Math.cos(b)*(RR-.3),y,RZ+Math.sin(b)*(RR-.3)],.12,.12,4),col()]); } });
  skin(face('z',A1.z1),A1.x0+.05,A1.x1-.05,.5,6,{tw:2.3,th:1.5,cols:SAND,mt:m.any}); skin(face('x',A2.x1),A2.z0+.05,A2.z1-.05,.5,4.4,{tw:1.25,th:1.7,cols:WHT});
  scaffold(face('z',SW.z1),SW.x0,SW.x1,SW.h-1.5); bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,[170,168,162]);
  mesh(L); M.flush(); siteboard(PX+4.6,PZ+1.0,0);
},

// 3: stores closed in, vault half glazed, rotunda glass going in with the dome still open ribs, pylon without its board
build3(H){
  const {m,face,scaffold,siteboard,bb,shade,pick,mesh,PRIMER}=H, K=shopKit(H), M=mallKit(H,K);
  store1(H,K,M,{entry:0}); store2(H,K,M,{sign:0,part:.5}); concourse(H,K,M,{panes:1,shops:0});
  rotunda(H,K,M,{glass:1,domeGlass:0,spire:0,entry:0}); pylon(H,K,M,{cab:0,team:0,upto:.75});
  scaffold(face('x',A2.x1),A2.z0+.4,-15.4,A2.h-1.5); siteboard(PX+4.6,PZ+1.0,0);
  M.flush(); clean(H);
},

// 1: burnt out: roofs fallen in, the vault a row of bare bent arches, the dome a broken cage, the pylon board on the lawn
destroyed1(H){
  const {m,face,broken,rubble,scorch,bb,bg,shade,pick,mesh,at,GEO,BURNT,trim,add,cy,THREE}=H, CK=CN(H), RF=roofs(CK), L=[], BC=[...BURNTS,...BURNT];
  scorch(A1.x0,RX+RR,A2.z0,A1.z1);
  broken(face('z',A1.z1),A1.x0,A1.x1,s=>A1.h-4-Math.abs(Math.sin(s*.25))*7,{cols:BC}); broken(flip(face('x',A1.x0+.45)),A1.z0,A1.z1,s=>A1.h-2-Math.abs(s)*.25,{cols:BC}); broken(flip(face('z',A1.z0+.45)),A1.x0,A1.x1,s=>A1.h-3,{cols:BC}); broken(face('x',A1.x1),A1.z0,A1.z1,s=>A1.h-6-Math.abs(s)*.2,{cols:BC});
  broken(face('x',A2.x1),A2.z0,A2.z1,s=>A2.h-3-Math.abs(s+16)*.8,{cols:BC}); broken(flip(face('z',A2.z0+.45)),A2.x0,A2.x1,s=>A2.h-2-Math.abs(Math.sin(s*.3))*5,{cols:BC}); broken(flip(face('x',A2.x0+.45)),A2.z0,A2.z1,s=>A2.h-5,{cols:BC});
  broken(face('z',SW.z1),SW.x0,SW.x1,s=>SW.h-2-Math.abs(Math.sin(s*.4))*3,{cols:BC}); broken(face('x',SW.x1),SW.z0,SW.z1,s=>4,{cols:BC});
  // bare vault arches, some fallen
  { const hw=CC.z1-1.4; for(let x=CC.x0+2;x<CC.x1-1;x+=4.8){ const k=Math.round((x-CC.x0)/4.8)%3; let p=null; for(let i=0;i<=10;i++){ if(k===1&&i>6) break; const t=Math.PI*i/10,q=[x,CC.h-3+Math.sin(t)*(CC.vr+3)-(k===2?Math.sin(t)*2.6:0),-Math.cos(t)*hw]; if(p) L.push([bg(p,q,.14,.14,4),[70,66,62]]); p=q; } bb(L,x-.2,x+.2,0,CC.h-3,-hw-.2,-hw+.2,[70,66,62]); bb(L,x-.2,x+.2,0,CC.h-3,hw-.2,hw+.2,[70,66,62]); } }
  // the rotunda: broken ring of mullions and a part of the dome cage
  for(let i=0;i<24;i++){ const a=i/24*2*Math.PI,x=RX+Math.cos(a)*(RR-.2),z=RZ+Math.sin(a)*(RR-.2),h=RH*(.35+.6*Math.abs(Math.sin(i*1.7))); bb(L,x-.12,x+.12,0,h,z-.12,z+.12,[64,62,60]); }
  roundframe(H,CK,{...LOW,y:RH-5.4,to:.55,q:[60,50,44]}); roundroof(H,CK,{...LOW,y:RH-5.4,rim:0,cols:CK.BURNTILE(CK.JADE_TILE),cover:(a,t)=>a<.5&&Math.sin(a*31)+Math.cos(t*7+a*9)>-.1}); L.push([at(new THREE.TorusGeometry(RR-.1,.22,4,24,Math.PI*1.2),RX,RH-5.5,RZ,Math.PI/2,0,0),[70,60,54]]);
  // the cap of the rotunda has dropped inside the ring; store eaves hang torn, tiles over the forecourt
  roundframe(H,CK,{...TOP,y:3.2,q:[60,50,44]}); roundroof(H,CK,{...TOP,y:3.2,rim:0,cols:CK.BURNTILE(CK.JADE_TILE),cover:(a,t)=>Math.sin(a*25)+Math.cos(t*8+a*13)>-.4});
  CK.brokenroof({...RF.s1,x0:-27.4,x1:-14.6,z0:-17.4,z1:0,y:A1.h-6.4,sag:.8,keep:.5,drop:11}); CK.brokenroof({...RF.s1,x0:-27,x1:-15,z0:2,z1:15.4,y:9.4,sag:1.2,keep:.45,drop:9}); CK.brokenroof({...RF.s2,x0:-8.4,x1:11.4,z0:-25.4,z1:-8,y:A2.h-6,sag:.9,keep:.5,drop:9}); CK.brokenroof({...RF.sw,x0:-13.4,x1:2.8,z0:7.6,z1:15.4,y:4.6,sag:.6,keep:.5,drop:4.4}); CK.tilefall(RX+1,RX+RR+1.2,-6,6,60,CK.JADE_TILE); CK.tilefall(-13,3,15.6,17.4,40,CK.JADE_TILE);
  { for(let i=0;i<24;i+=1){ const a=i/24*2*Math.PI; if(Math.sin(i*1.7)<-.2) continue; bb(L,RX+Math.cos(a)*(RR-.2)-.6,RX+Math.cos(a)*(RR-.2)+.6,0,1.0,RZ+Math.sin(a)*(RR-.2)-.6,RZ+Math.sin(a)*(RR-.2)+.6,shade(pick(SAND),.2).map(v=>v*.6)); } }
  rubble(A1.x0+.4,A1.x1-.4,A1.z0+.4,A1.z1-.4,3.4,200,{ember:.07}); rubble(A2.x0+.4,A2.x1-.4,A2.z0+.4,A2.z1-.4,3.0,150,{ember:.07}); rubble(CC.x0,CC.x1,CC.z0+.3,SW.z1-.3,2.6,200,{ember:.05}); rubble(RX-RR+.6,RX+RR-.6,RZ-RR+.6,RZ+RR-.6,2.4,60);
  trim(face('z',A1.z1),A1.x0+.4,-22,A1.h-8,.3);
  // pylon: legs bent, the MALL cabinet down on the lawn
  bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,[150,148,142]); L.push([bg([PX-1.2,.6,PZ+1.2],[PX-1.6,9,PZ+.4],.3,.3,4),[150,150,150]],[bg([PX+1.2,.6,PZ-1.2],[PX+2.4,6,PZ-3.6],.3,.3,4),[140,140,140]]);
  L.push([at(GEO(6.8,1.4,4.6),PX+4.0,.7,PZ+.6,0,.4,0),[116,34,28]]); L.push([at(GEO(4,3.6,.8),PX+.4,1.6,PZ-.6,.3,.8,0),[200,196,188]]);
  mesh(L); clean(H);
},

// 2: low heap; bent vault arches and the base of the rotunda ring remain
destroyed2(H){
  const {m,face,broken,rubble,scorch,bb,bg,shade,pick,mesh,at,GEO,BURNT}=H, CK=CN(H), RF=roofs(CK), L=[], BC=[...BURNTS,...BURNT];
  scorch(A1.x0,RX+RR,A2.z0,A1.z1);
  broken(flip(face('x',A1.x0+.45)),A1.z0,A1.z1,s=>2+Math.abs(Math.sin(s*.3))*1.4,{cols:BC}); broken(flip(face('z',A2.z0+.45)),A2.x0,A2.x1,s=>1.8+Math.abs(Math.sin(s*.5)),{cols:BC}); broken(face('z',A1.z1),A1.x0,A1.x1,s=>1.6,{cols:BC});
  rubble(A1.x0+.3,A2.x1-.3,A2.z0+.3,A1.z1-.3,3.6,620);
  { const hw=CC.z1-1.4; [[CC.x0+6.8,5.1,10],[CC.x0+16.4,3.0,7],[CC.x0+11.6,4.2,4]].forEach(([x,r,n])=>{ let p=null; for(let i=0;i<=n;i++){ const t=Math.PI*i/10,q=[x+i*.08,.3+Math.sin(t)*r,-Math.cos(t)*hw]; if(p){ L.push([bg(p,q,.2,.2,4),[66,62,58]]); L.push([bg([p[0]+.5,p[1]-.4,p[2]],[q[0]+.5,q[1]-.4,q[2]],.12,.12,4),[72,66,60]]); } p=q; } }); }
  bb(L,PX-.6,PX+.6,.6,3.2,PZ-.6,PZ+.6,[140,140,140]);
  for(let i=0;i<24;i++){ const a=i/24*2*Math.PI; bb(L,RX+Math.cos(a)*(RR-.3)-.5,RX+Math.cos(a)*(RR-.3)+.5,0,.6+Math.abs(Math.sin(i*1.3))*1.4,RZ+Math.sin(a)*(RR-.3)-.5,RZ+Math.sin(a)*(RR-.3)+.5,shade(BURNTS[i%4],.2)); }
  rubble(RX-RR+.4,RX+RR-.4,RZ-RR+.4,RZ+RR-.4,2.0,80);
  bb(L,PX-2.4,PX+2.4,0,.6,PZ-2.4,PZ+2.4,[140,138,132]); L.push([at(GEO(6.8,1.4,4.6),PX+4.0,.7,PZ+.6,0,.4,0),[96,34,28]]);
  CK.tilefall(A1.x0,A2.x1,A2.z0+2,A1.z1,330,CK.JADE_TILE,2.6); roundframe(H,CK,{...TOP,y:1.4,h:2.6,q:[60,50,44]}); roundroof(H,CK,{...TOP,y:1.4,h:2.6,rim:0,cols:CK.BURNTILE(CK.JADE_TILE),cover:(a,t)=>Math.sin(a*25)+Math.cos(t*8+a*13)>-.1});
  mesh(L); clean(H);
}});
}
