// French deco apartments (fr-flats-deco), 4 × 4 tiles: the same plan as `flats-deco`. Kept: the round tower on the front corner stepping back in two
// crown rings, the slim pylon with the entrance, a tall strip of glass and the mast on its diagonal, two lower wings with rounded ends and stair strips,
// the low back block, long level lines round every corner.
// French: a Paris block of 1932. Smooth cream stone in fine courses over a channelled ground storey, wide windows between level stone bands, iron balconies
// that run round the corner bays, top floors set back behind zinc slopes with dormers and broad chimneys, a glazed lantern under a ribbed zinc dome, a
// glass and iron canopy, and a CAFÉ with a striped awning on the street.
{
// ---------- shared by every state (metres) ----------
const FL=3.85, P0=.6, fy=f=>P0+f*FL;                                   // storey height, ground floor level, floor f
const DX=8, DZ=8, DR=8.4, DN=8, DE=fy(DN), HW=DR*Math.tan(Math.PI/16);  // corner tower: middle, half width (16 sides), eave, half a side
const R2=6.3, R3=4.4, C2=DE+4.9, C3=C2+3.1;                             // colonnade ring and top drum
const EX0=2, EX1=16, EZ0=-18, EZ1=6, EN=6, EE=fy(EN), ER=5;             // east wing (sunlit), rounded corner at (EX1,EZ0)
const WX0=-18, WX1=6, WZ0=2, WZ1=16, WN=5, WE=fy(WN), WR=5;             // west wing (shaded), rounded corner at (WX0,WZ1)
const BX0=-18, BX1=2, BZ0=-18, BZ1=2, BN=3, BE=fy(BN);                  // back block
const PY0=7.2, PY1=10.4, PW=2.6, PH=DE+9.4, PM=52;                      // pylon on the tower's diagonal: x out, z across, top, mast tip
const SE=[-4.4,-1.2], SW=[-4.8,-1.6], ED=5.6;                           // stair strips, where the wing walls meet the tower
const rad=a=>a*Math.PI/180, EC=[EX1-ER,EZ0+ER], WC=[WX0+WR,WZ1-WR], EA=[105,135,165].map(rad), WA=[-75,-45,-15].map(rad), EH2=ER*Math.tan(rad(15));
const DA=[...Array(16)].map((_,k)=>rad(k*22.5-157.5));                  // sides of the tower, from +Z toward +X
const FRONT=a=>a>-.45&&a<2.0;                                           // sides that reach the street
const CREAM=[[226,214,188],[218,206,179],[233,222,198],[214,202,175],[229,217,191]], DK=[52,60,66], LT=[255,226,160], IRON=[46,50,54];
const ES=[-11.2,-7.2], ES2=[.9,4.0], WS=[-11.2,-7.4], WS2=[.5,3.8], SHOP=[-12.4,-5.2];   // window lines, bakery front
const WWD=2.5, WHT=2.2, SIGN=[SHOP[0]-1,SHOP[1]+1,fy(1),fy(2)];     // no windows behind the shop sign

function kit(H){
  const C=FR(H), {THREE,m,PI,at,bg,cy,bb,shade,pick,face,mesh,add,GEO,block,root}=H, flip=C.flip, WQ=C.ST;
  // catch everything each fn draws and hand its triangles over in one mesh per material, moved by its matrix and cut at planes a*x+b*z<=d
  const redraw=(runs,cuts=[])=>{ const B=new Map(); runs.forEach(([fn,M])=>{ const n=root.children.length; fn(); const kids=root.children.slice(n); kids.forEach(o=>{ o.updateMatrixWorld(true); o.traverse(q=>{ if(!q.geometry) return; const g=q.geometry.index?q.geometry.toNonIndexed():q.geometry.clone(); g.applyMatrix4(q.matrixWorld); if(M) g.applyMatrix4(M); if(!B.has(q.material)) B.set(q.material,[]); B.get(q.material).push(g); }); root.remove(o); }); });
    B.forEach((G,mt)=>{ const p=[],nn=[],c=[],col=G.every(g=>g.attributes.color); G.forEach(g=>{ const P=g.attributes.position.array,N=g.attributes.normal.array,K=col?g.attributes.color.array:null; for(let i=0;i<P.length;i+=9){ let T=[0,3,6].map(o=>[...P.slice(i+o,i+o+3),...N.slice(i+o,i+o+3),...(K?K.slice(i+o,i+o+3):[])]); cuts.forEach(cut=>{ const f=v=>cut[2]-cut[0]*v[0]-cut[1]*v[2],Q=[]; T.forEach((a,k)=>{ const b=T[(k+1)%T.length],u=f(a),w=f(b); if(u>=0) Q.push(a); if(u*w<0) Q.push(a.map((v,j)=>v+(b[j]-v)*u/(u-w))); }); T=Q; }); for(let k=1;k<T.length-1;k++) [T[0],T[k],T[k+1]].forEach(v=>{ p.push(v[0],v[1],v[2]); nn.push(v[3],v[4],v[5]); if(K) c.push(v[6],v[7],v[8]); }); } });
      if(!p.length) return; const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(p,3)); g.setAttribute('normal',new THREE.Float32BufferAttribute(nn,3)); if(col) g.setAttribute('color',new THREE.Float32BufferAttribute(c,3)); add(g,mt); }); };
  const turn=(a,cx,cz)=>new THREE.Matrix4().makeRotationY(a-PI/2).setPosition(cx,0,cz);
  const around=(A,fn,cx=DX,cz=DZ)=>redraw(A.map((a,k)=>[()=>fn(a,k),turn(a,cx,cz)]));
  const pylon=fn=>redraw([[fn,turn(PI/4,DX,DZ)]]);
  const prism=(cx,cz,r,n,y0,y1,mt=m.slab)=>{ const q=r/Math.cos(PI/n)-.02,g=cy(q,q,y1-y0,n); g.rotateY(PI/n); add(g,mt,cx,(y0+y1)/2,cz); };
  const dark=(F,P,w,h)=>{ const k=[]; P.forEach(([s,y])=>F.bb(k,s-w/2,s+w/2,y-h/2,y+h/2,0,.05,[18,18,18])); if(k.length) mesh(k); };
  const cream=(F,a,b,y0,y1,o={})=>C.wall(F,a+.02,b-.02,y0,y1,'ashlar',{cols:CREAM,len:1.6,h:.7,gap:.04,v:.12,holes:o.holes||[]});
  const wy=f=>fy(f)+2.0;
  // level stone bands, one under the sills and a thinner one over the heads of every storey
  const bands=(F,a,b,f0,f1)=>{ const L=[],n=Math.max(1,Math.round((b-a)/2.4)); for(let f=f0;f<f1;f++) [[.36,.86,.32],[3.12,3.34,.26]].forEach(([u,v,d])=>{ if(f===1&&F.ax==='x'&&F.p===EX1&&a<SIGN[1]&&u<3) return; for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.01,a+(b-a)*(i+1)/n-.01,fy(f)+u,fy(f)+v,0,d,shade([242,235,216],.05)); }); mesh(L); };
  // a wall with windows on the lines S, floors f0..f1-1. raw = bare brick with black holes. The ground storey is rusticated granite
  const facade=(F,a,b,S,f0,f1,{raw=0,warm=.14,skip=[],bare=[],ground=1,pil=1,top=1,ws='plain',w=WWD}={})=>{ const P=[]; for(let f=Math.max(1,f0);f<f1;f++) S.forEach(s=>P.push([s,wy(f)])); const ok=P.filter(([s,y])=>![...skip,...bare].some(q=>s>q[0]&&s<q[1]&&y>q[2]&&y<q[3])), hs=[...C.holes(ok,w,WHT),...skip];
    if(f0===0){ const G=ground?S.filter(s=>!skip.some(q=>s>q[0]-.6&&s<q[1]+.6&&2>q[2]&&2<q[3])).map(s=>[s,1.5]):[]; if(raw) dark(F,G.map(([s,y])=>[s,y+1.15]),1.7,2.3); else if(G.length) C.archwins(F,G,1.7,2.3,{rise:.4,cols:CREAM,ring:[C.ST],q:C.WHITE,nx:2,ny:2,warm:.25,rw:.3,rd:.42}); C.wall(F,a+.02,b-.02,.02,fy(1)-.1,'refend',{h:.72,len:1.7,d1:.3,holes:[...C.archholes(G,1.7,2.3),...skip]}); }
    const y0=f0?fy(f0):fy(1)-.1,y1=fy(f1); if(y1>y0+.5){ if(raw){ dark(F,ok,w,WHT); C.brick(F,a,b,y0,y1,{holes:hs}); } else { if(ok.length) C.fenetres(F,ok,w,WHT,{style:ws,k:.78,warm}); cream(F,a,b,y0,y1-.05,{holes:hs}); } }
    if(!raw){ if(f0===0) C.stringcourse(F,a,b,fy(1)-.05,{h:.45,d:.48}); if(top){ C.cornice(F,a,b,y1+.05,{h:.7,d:.5,brackets:0,bs:1.15}); } bands(F,a,b,Math.max(1,f0),f1); } };
  const balcony=(F,s,y,w=3.0,d=1.0)=>C.balcon(F,s-w/2,s+w/2,y,{d,h:.95});
  // rounded end of a wing: three flat sides
  const roundEnd=(c,A,n,{raw=0,warm=.14,balc=[],top=1,f0=0}={})=>{ const F=face('x',ER); around(A,()=>{ facade(F,-EH2,EH2,[0],f0,n,{raw,warm,pil:0,top,w:2.1}); if(!raw&&top){ C.ironrail(F,-EH2,EH2,fy(n)+.05,{h:.95}); H.trim(F,-EH2-.05,EH2+.05,fy(n)-1.35,.4); } const G=face('x',ER+1.15),h=(ER+1.15)*Math.tan(rad(15)); balc.forEach(f=>{ const y=fy(f)+.42,L=[]; [0,1,2].forEach(i=>F.bb(L,-EH2-.1+i*(2*EH2+.2)/3+.01,-EH2-.1+(i+1)*(2*EH2+.2)/3-.01,y-.24,y,-.1,1.15,shade(WQ,.06))); F.bb(L,-h,h,y-.3,y+.02,.85,1.2,shade(WQ,.05)); [-.7,.7].forEach(k=>F.bb(L,k-.16,k+.16,y-.75,y-.24,0,.8,shade(WQ,.06))); mesh(L); C.ironrail(G,-h,h,y,{h:.95}); }); },...c); };
  const wingcore=(x0,x1,z0,z1,c,r,h,e)=>{ if(e){ block(x0,c[0],z0,z1,0,h,m.slab); block(c[0],x1,c[1],z1,0,h,m.slab); } else { block(c[0],x1,z0,z1,0,h,m.slab); block(x0,c[0],z0,c[1],0,h,m.slab); } const q=r/Math.cos(rad(15))-.03,g=cy(q,q,h,12); g.rotateY(e?0:0); add(g,m.slab,c[0],h/2,c[1]); };
  // top storeys set back behind zinc slopes; the rounded ends stay open terraces
  const RF={ e:{x0:EX0+.5,x1:EX1-1.3,z0:EZ0+4.4,z1:EZ1+3,y:EE+.1,h:3.4,run:1.2,over:.1,kind:'skirt',band:0,mat:'zinc',fine:.85,s:.7}, w:{x0:WX0+4.4,x1:WX1+3,z0:WZ0+.5,z1:WZ1-1.3,y:WE+.1,h:3.4,run:1.2,over:.1,kind:'skirt',band:0,mat:'zinc',fine:.85,s:.7}, b:{x0:BX0,x1:BX1+.5,z0:BZ0,z1:BZ1+.5,y:BE,h:2.6,run:1.0,over:.45,kind:'skirt',mat:'zinc',band:1} };
  const cap=(part='done',y=C3)=>C.cloche(DX,DZ,y,R3+.25,3.3,{n:8,prof:'dome',mat:'zinc',part,epi:.7});
  const cutE=EA.map(a=>[Math.sin(a),Math.cos(a),Math.sin(a)*EC[0]+Math.cos(a)*EC[1]+ER-.75]), cutW=WA.map(a=>[Math.sin(a),Math.cos(a),Math.sin(a)*WC[0]+Math.cos(a)*WC[1]+WR-.75]);
  const wingroof=(k,fn,o={})=>redraw([[()=>fn({...RF[k],...o}),null]],k==='e'?cutE:cutW);
  // sixteen-sided corner tower
  const ring=f=>{ const y=fy(f)+.34,G=face('x',DR+1.0),h=(DR+1.0)*Math.tan(Math.PI/16),L=[]; [[-.26,.02,-.3,.12,1],[-.5,-.26,-.3,-.25,.97]].forEach(([u,v,a,b,k])=>[0,1].forEach(i=>G.bb(L,-h*k+i*h*k+.01,i*h*k-.01,y+u,y+v,-1.1,b,shade(WQ,.05)))); mesh(L); C.ironrail(G,-h,h,y,{h:.95}); };
  const tower=(n,{raw=0,warm=.16}={})=>{ prism(DX,DZ,DR,16,0,fy(n)-.03); const F=face('x',DR); around(DA,(a,k)=>{ const f=FRONT(a)&&a>-.2&&a<1.8, pyl=Math.abs(a-PI/4)<.1, f0=f?0:WN-1, S=pyl?[]:[0], m6=Math.min(n,6); facade(F,-HW,HW,S,f0,m6,{raw,warm,pil:0,top:0,ground:!pyl,ws:'plain'});
      if(!raw&&n>=6){ C.cornice(F,-HW-.06,HW+.06,EE+.05,{h:.6,d:.42,brackets:0,bs:1.1}); if(f&&!pyl) [2,4].forEach(q=>ring(q)); }
      if(n>6){ const P=pyl?[]:[[0,fy(6)+1.1]]; if(raw){ dark(F,P.map(([s,y])=>[s,y+2.5]),1.9,5); C.brick(F,-HW,HW,EE,fy(n),{holes:P.map(([s,y])=>[s-.95,s+.95,y,y+5])}); } else { if(P.length) C.archwins(F,P,1.9,5.1,{rise:.25,cols:CREAM,ring:[WQ],q:C.WHITE,nx:2,ny:4,warm:.18,rw:.3,rd:.34}); cream(F,-HW,HW,EE,DE-.05,{holes:C.archholes(P,1.9,5.1)}); C.cornice(F,-HW-.08,HW+.08,DE+.05,{h:.8,d:.6,brackets:0,bs:1.1}); H.trim(F,-HW-.04,HW+.04,DE-1.4,.42); C.ironrail(F,-HW,HW,DE+.05,{h:.95}); } } }); };
  // colonnade ring and drum under the tent roof
  const cols12=(k=12,q=WQ)=>{ const L=[]; for(let i=0;i<k;i++){ const t=(i+.5)*PI/6,x=DX+Math.sin(t)*5.95,z=DZ+Math.cos(t)*5.95,h=C2-DE-1.2; L.push([at(GEO(1.0,.35,1.0),x,DE+.25,z,0,t,0),shade(q,.06)]); for(let j=0;j<3;j++) L.push([at(cy(.36-j*.012,.37-j*.012,h/3-.03,10),x,DE+.42+(j+.5)*h/3,z),shade(q,.07)]); L.push([at(GEO(1.0,.3,1.0),x,DE+.5+h,z,0,t,0),shade(q,.05)]); } mesh(L); };
  const T12=[...Array(12)].map((_,k)=>rad(k*30)), h2=R2*Math.tan(rad(15)), h3=R3*Math.tan(rad(15)), hc=5.5*Math.tan(rad(15));
  const rotunda=()=>{ prism(DX,DZ,5.5,12,DE,C2); prism(DX,DZ,R2,12,C2-1.05,C2-.02); prism(DX,DZ,R3,12,C2,C3-.02); around(T12,()=>{ const F=face('x',5.5),G=face('x',R2),D=face('x',R3); H.glaze(F,-hc+.2,hc-.2,DE+.35,C2-1.3,2,3,{warm:.5,fr:0}); C.pilasters(F,[-hc,hc],DE,C2-1.1,{w:.5,d:.34,cap:0,base:0}); C.wall(G,-h2,h2,C2-1.05,C2-.4,'ashlar',{cols:CREAM,len:1.2,h:.32}); C.cornice(G,-h2-.08,h2+.08,C2+.02,{h:.7,d:.45,brackets:0,bs:.85}); C.ironrail(G,-h2,h2,C2,{h:.95}); const P=[[0,C2+1.75]]; C.fenetres(D,P,1.0,1.2,{style:'plain',nx:2,ny:2,k:.7,warm:.4}); cream(D,-h3,h3,C2,C3-.05,{tw:1.2,th:1,holes:C.holes(P,1.0,1.2)}); C.cornice(D,-h3-.07,h3+.07,C3,{h:.6,d:.4,brackets:0}); H.trim(D,-h3-.05,h3+.05,C3-.72,.3); }); };
  const boxsides=(x0,x1,z0,z1)=>[[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('z',z0)),x0,x1],[flip(face('x',x0)),z0,z1]];
  // attic over a stair strip
  const strip=(F,[a,b],n,{raw=0,door=0}={})=>{ const c=(a+b)/2,y1=fy(n)+1.9,p=F.p; F.bx(a,b,0,y1,-2,.35,m.slab); const G=face(F.ax,p+.35),P=[]; for(let f=1;f<n;f++) P.push([c,fy(f)+.1+1.2]); const D=[[c-1.0,c+1.0,0,3.4]]; const q=F.ax==='x'?'z':'x'; [[b,1],[a,-1]].forEach(([s,e])=>{ const g=face(q,s); C.wall(e>0?g:flip(g),p-2,p+.33,fy(1),y1,raw?'brick':'ashlar',raw?{}:{cols:CREAM,len:1.2,h:.7}); }); if(raw){ dark(G,P,1.5,2.6); C.brick(G,a,b,.05,y1,{holes:[...C.holes(P,1.5,2.6),D[0]]}); G.bx(...D[0],0,.05,m.black); return; }
    P.forEach(([s,y])=>{ H.glaze(G,s-.75,s+.75,y-1.3,y+1.3,2,4,{warm:.3,fr:0}); }); C.wall(G,a+.02,b-.02,.02,fy(1)-.1,'refend',{h:.72,len:1.4,d1:.26,holes:D}); cream(G,a,b,fy(1)-.1,y1-.05,{tw:1.2,holes:C.holes(P,1.5,2.6)}); C.pilasters(G,[a+.36,b-.36],fy(1)+.15,y1-.95,{w:.6,d:.26}); C.stringcourse(G,a,b,fy(1)-.05,{h:.45,d:.4}); C.cornice(G,a,b,y1,{h:.5,d:.4,brackets:0,bs:.8}); block(...(F.ax==='x'?[p-1.6,p+.2,a+.5,b-.5]:[a+.5,b-.5,p-1.6,p+.2]),y1,y1+1.0,m.slab); C.wall(face(F.ax,p+.2),a+.5,b-.5,y1+.3,y1+1.0,'ashlar',{cols:CREAM,len:1,h:.34}); C.stringcourse(face(F.ax,p+.2),a+.4,b-.4,y1+1.05,{h:.22,d:.24}); F.bx(a,b,y1-.05,y1+.35,-2,.1,m.slab); C.doors(G,c,1.6,2.7,{y0:.15}); const L=[],Q=[]; G.bb(L,c-1.5,c+1.5,3.4,3.65,0,1.2,shade(WQ,.05)); G.bb(L,c-1.2,c+1.2,0,.15,0,.9,shade(C.STONE,.08)); G.bb(Q,c-.3,c+.3,3.28,3.4,.4,.9,LT); mesh(L); mesh(Q,m.sign); };
  const back=(o={})=>{ const B=flip(face('x',BX0)),N=flip(face('z',BZ0)),S=[-15.4,-11.6,-7.8,-4,-.4]; [[B,BZ0,BZ1],[N,BX0,BX1]].forEach(([F,a,b])=>facade(F,a,b,S,0,BN,{ws:'plain',...o})); };
  // entrance on the pylon: stepped stone frame, iron and glass doors, canopy
  const gate=F=>{ const L=[]; [[2.35,4.9,.35],[1.95,4.5,.62]].forEach(([w,h,d])=>{ [-1,1].forEach(k=>{ for(let j=0;j<4;j++) F.bb(L,k>0?1.2:-w,k>0?w:-1.2,h*j/4+.01,h*(j+1)/4-.01,.02,d,shade(WQ,.06)); }); F.bb(L,-w,w,4.1,h,.02,d,shade(WQ,.05)); }); mesh(L); F.bx(-1.2,1.2,.05,4.1,0,.2,m.black); C.portefen(face('x',F.p+.2),0,2.1,3.5,{y0:.35,q:C.RAIL,warm:.6}); C.marquise(F,-2.4,2.4,4.75,{d:1.9}); H.stairs(face('x',F.p+.5),-1.9,1.9,0,2,.16,.45,C.LIME[1]); };
  return {C,flip,gate,cap,redraw,turn,around,pylon,prism,dark,cream,facade,balcony,roundEnd,wingcore,wingroof,tower,rotunda,cols12,boxsides,strip,back,RF,T12,HWR:[h2,h3]}; }

registerBuilding({ id:'fr-flats-deco', name:'French Deco Apartments', role:'Paris apartment block of the 1930s with a round corner tower · 4 × 4 tiles', dist:112, ty:14, seed:103,

build(H){
  const {m,face,block,bb,shade,pick,mesh,add,at,bg,cy,GEO,PI,THREE,unit,bush,tufts,glaze}=H, K=kit(H), {C,flip,facade,balcony,cream}=K, WQ=C.WHITE, L=[];
  // ---------- back block: three storeys, eave roof round a deck with planters ----------
  { block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); K.back(); const y=C.seamroof(K.RF.b).top; unit(-4,y,-13,2.4,1.2,2.4,1); const G=[]; for(let i=0;i<3;i++){ const x=-13.4+i*4.2; bb(L,x-1.5,x+1.5,y,y+.6,-14.6,-13.4,shade(C.LIME[1],.06)); bush(G,x,y+.7,-14,1.3,.4,.4,8); } mesh(G,m.leaf); C.cheminee(-12.6,-2,y-.4,y+2.6,{w:1.0,d:2.6}); }

  // ---------- east wing: six storeys, bakery at street level, balconies, rounded end ----------
  { const F=face('x',EX1),B=flip(face('x',EX0)),S=flip(face('z',EZ0)); K.wingcore(EX0,EX1,EZ0,EZ1,EC,ER,EE,1); const sh=[SHOP[0],SHOP[1],0,3.75];
    facade(F,EC[1],SE[0],ES,0,EN,{skip:[sh],bare:[SIGN]}); facade(F,SE[1],ED+.8,ES2,0,EN); facade(S,EX0,EC[0],[4.2,8.4],0,EN,{pil:0}); facade(B,EZ0,EZ1-3,[-15.6,-11.6,-7.6,-3.6,.2],BN,EN,{pil:0,ws:'plain'}); K.roundEnd(EC,EA,EN,{balc:[2,4]});
    H.trim(F,EC[1],SE[0],EE-1.35,.4); H.trim(F,SE[1],ED+.8,EE-1.35,.4); C.ironrail(F,EC[1],SE[0]-.1,EE+.05,{h:.95}); C.ironrail(F,SE[1]+.1,ED+.4,EE+.05,{h:.95}); C.ironrail(S,EX0,EC[0],EE+.05,{h:.95}); C.ironrail(B,EZ0,EZ1-3,EE+.05,{h:.95});
    K.strip(F,SE,EN); [2,4].forEach(f=>{ balcony(F,ES[1],fy(f)+.42,2.9); balcony(F,ES2[0]+.1,fy(f)+.42,2.7); }); [3].forEach(f=>balcony(F,ES2[1],fy(f)+.42,2.7));
    K.wingroof('e',o=>C.seamroof(o)); [-11.4,-8,-4.6].forEach(z=>C.lucarne(K.RF.e,'x+',z,{t:.05,w:1.7,h:2.2,top:'flat'})); H.unit(6.4,EE+3.5,-10.6,2.2,1.1,2.4,1); C.cheminee(9.4,-5.4,EE+3,EE+6.6,{w:1.0,d:3.2}); { const G=[]; [[EX1-2.6,EZ0+2.2,1.2,2.2],[EX1-6.5,EZ0+1.3,3.4,.8]].forEach(([x,z,w,d])=>{ bb(L,x-w/2,x+w/2,EE,EE+.6,z-d/2,z+d/2,shade(C.LIME[2],.05)); bush(G,x,EE+.7,z,w*.42,.45,d*.42,10); }); mesh(G,m.leaf); }
    // the bakery: big lit shop windows, a door, a striped awning, the sign, loaves on a board
    const [a,b]=SHOP; F.bx(a,b,0,3.75,0,.06,m.black); glaze(F,a+.25,a+2.55,.8,3.5,2,2,{warm:.85,fr:0}); glaze(F,b-2.55,b-.25,.8,3.5,2,2,{warm:.85,fr:0}); const c=(a+b)/2; C.doors(F,c,1.5,2.9,{y0:.1,q:C.WINE}); [a,a+2.6,b-2.85,b-.25].forEach(s=>F.bb(L,s,s+.25,0,3.75,0,.36,shade(C.LIME[2],.06))); [[a+.25,a+2.6],[b-2.6,b-.25]].forEach(([p,q])=>{ F.bb(L,p,q,0,.8,0,.32,shade(C.LIME[3],.08)); F.bb(L,p,q,.8,.95,0,.44,shade(C.LIME[2],.05)); });
    const n=12; for(let i=0;i<n;i++){ const s=a+(b-a)*(i+.5)/n; L.push([at(GEO(1.5,.09,(b-a)/n-.02),EX1+.95,3.55,s,0,0,-.42),i%2?[236,226,204]:C.BURG],[at(GEO(.07,.34,(b-a)/n-.02),EX1+1.62,3.1,s),i%2?[236,226,204]:C.BURG]); }
    F.bx(c-3.2,c+3.2,fy(1)+.35,fy(1)+3.0,0,.12,m.slab); C.hsign(face('x',EX1+.1),c,fy(1)+1.68,'CAFÉ',{size:1.6,bg:C.SIGNBURG,pad:.7}); }

  // ---------- west wing: five storeys, rounded shaded end ----------
  { const F=face('z',WZ1),B=flip(face('x',WX0)),N=flip(face('z',WZ0)); K.wingcore(WX0,WX1,WZ0,WZ1,WC,WR,WE,0); facade(F,WC[0],SW[0],WS,0,WN); facade(F,SW[1],ED+.8,WS2,0,WN); facade(B,WZ0,WC[1],[4.4,8.4],0,WN,{pil:0}); facade(N,WX0,WX1-3,[-15.6,-11.6,-7.6,-3.6,.2],BN,WN,{pil:0,ws:'plain'}); K.roundEnd(WC,WA,WN,{balc:[2,4]});
    H.trim(F,WC[0],SW[0],WE-1.35,.4); H.trim(F,SW[1],ED+.8,WE-1.35,.4); C.ironrail(F,WC[0],SW[0]-.1,WE+.05,{h:.95}); C.ironrail(F,SW[1]+.1,ED+.4,WE+.05,{h:.95}); C.ironrail(B,WZ0,WC[1],WE+.05,{h:.95}); C.ironrail(N,WX0,WX1-3,WE+.05,{h:.95});
    K.strip(F,SW,WN); [2,4].forEach(f=>{ balcony(F,WS[1],fy(f)+.42,2.9); balcony(F,WS2[0]+.1,fy(f)+.42,2.7); }); balcony(F,WS2[1],fy(3)+.42,2.7); K.wingroof('w',o=>C.seamroof(o)); [-11,-7.6,-4.2].forEach(x=>C.lucarne(K.RF.w,'z+',x,{t:.05,w:1.7,h:2.2,top:'flat'})); C.cheminee(-7,7.6,WE+3,WE+6.6,{w:3.2,d:1.0}); { const G=[]; bb(L,WX0+1.6,WX0+2.6,WE,WE+.6,WZ0+2,WZ0+7,shade(C.LIME[2],.05)); bush(G,WX0+2.1,WE+.7,WZ0+4.5,.45,.45,2.1,12); mesh(G,m.leaf); } }

  // ---------- corner tower with its colonnade and tent roof ----------
  K.tower(DN); K.prism(DX,DZ,DR-.3,16,DE-.1,DE+.1,m.deck); K.rotunda(); K.cap();

  // ---------- pylon: portal, a column of framed windows with balconies, stepped head, mast ----------
  K.pylon(()=>{ block(PY0,PY1,-PW,PW,0,PH,m.slab); const F=face('x',PY1),A=[],P=[1,2,3,4,5,6,7].map(f=>[0,wy2(f)]),T=[[0,DE+1.4]]; const GS=[-1.05,1.05,fy(2)+.5,fy(DN)-1.2]; H.glaze(F,...GS,4,22,{warm:.22,fr:0}); [-1.2,1.2].forEach(s=>F.bb(A,s-.16,s+.16,GS[2]-.3,GS[3]+.3,0,.5,shade(WQ,.04))); [GS[2]-.3,GS[3]].forEach(y=>F.bb(A,-1.36,1.36,y,y+.3,0,.5,shade(WQ,.04))); for(let f=3;f<DN;f++) F.bb(A,-1.05,1.05,fy(f)-.05,fy(f)+.12,.05,.3,shade(WQ,.04)); C.archwins(F,T,2.2,5.0,{rise:.3,cols:CREAM,ring:[WQ],q:C.WHITE,nx:3,ny:5,warm:.4}); const hs=[GS,...C.archholes(T,2.2,5.0)];
    C.wall(F,-PW,PW,.02,fy(1)+1.9,'refend',{h:.72,len:1.5,d1:.3}); cream(F,-PW,PW,fy(1)+1.9,PH-.05,{tw:1.3,holes:hs}); [[face('z',PW),PY0+.6,PY1],[flip(face('z',-PW)),PY0+.6,PY1]].forEach(([G,a,b])=>{ C.wall(G,a,b,.02,fy(1)+1.9,'refend',{h:.72,len:1.4,d1:.3}); cream(G,a,b,fy(1)+1.9,DE-1,{tw:1.2}); cream(G,PY0,PY1,DE-1,PH-.05,{tw:1.2}); C.cornice(G,PY0,PY1,PH,{h:1.0,d:.5,brackets:0,bs:.9}); C.cornice(G,PY0+1.2,PY1,DE+.05,{h:1.0,d:.35,brackets:0,bs:.9}); H.trim(G,PY0,PY1,PH-1.3,.42); }); cream(flip(face('x',PY0)),-PW,PW,DE,PH-.05,{tw:1.2}); C.cornice(flip(face('x',PY0)),-PW,PW,PH,{h:1.0,d:.5,brackets:0,bs:.9});
    C.pilasters(F,[-PW+.5,PW-.5],fy(1)+2.2,DE-.9,{w:.6,d:.3,cap:0,base:0}); C.pilasters(F,[-PW+.5,-PW+1.1,PW-1.1,PW-.5],DE+.3,PH-1.1,{w:.34,d:.26,cap:0,base:0}); C.cornice(F,-PW,PW,DE+.05,{h:1.0,d:.55,brackets:0,bs:.85,e0:1,e1:1}); C.cornice(F,-PW,PW,PH,{h:1.0,d:.5,brackets:0,bs:.85,e0:1,e1:1}); H.trim(F,-PW-.05,PW+.05,PH-1.3,.42);
    K.gate(F); C.hsign(F,0,DE+7.0,'1932',{size:1.05,pad:.3,bg:C.SIGNGREEN});
    // stepped head and a slim mast
    [[.5,1.3],[1.05,2.4]].forEach(([i,h],k)=>{ const b=[PY0+i,PY1-i,-PW+i*1.3,PW-i*1.3],y=PH+(k?1.3:0),y1=PH+h; block(...b,y,y1,m.slab); K.boxsides(...b).forEach(([G,p,q])=>{ C.wall(G,p,q,y,y1-.05,'ashlar',{cols:CREAM,len:1,h:.42}); C.cornice(G,p,q,y1+.03,{h:.35,d:.22,brackets:0}); }); }); const x=(PY0+PY1)/2; A.push([bg([x,PH+2.3,0],[x,PM,0],.2,.07,8),[222,224,222]],[at(new THREE.SphereGeometry(.34,10,8),x,PM-.1,0),C.ZQ],[at(cy(.34,.5,.5,8),x,PH+2.7,0),shade(WQ,.05)]); [PH+5,PH+6.4].forEach(y=>A.push([bg([x,y,-.8],[x,y,.8],.05,.05,4),[200,204,206]])); mesh(A); add(cy(.3,.3,.9,10),m.team,x,PH+3.9,0); });

  // ---------- planting strip along the base ----------
  { const G=[]; [[EX1+.4,EX1+1.1,SE[1]+.5,4.6],[-12.4,SW[0]-.5,WZ1+.4,WZ1+1.1],[SW[1]+.5,4.6,WZ1+.4,WZ1+1.1]].forEach(([a,b,c,d])=>{ bb(L,a-.1,b+.1,0,.42,c,d,shade(C.LIME[1],.06)); bush(G,(a+b)/2,.45,(c+d)/2,(b-a)*.42,.25,(d-c)*.42,Math.round((b-a)*(d-c)*1.1)); }); mesh(G,m.leaf); tufts([[17.6,-17],[-18.6,17],[-19,-18.6]]); }
  mesh(L);
  function wy2(f){ return fy(f)+2.0; }
},

// 1: granite footings, ground columns of the tower, first brick piers, stone and timber on site
build1(H){
  const {m,block,face,siteboard,bb,mesh,shade,pick,YEL,at,GEO,CONC}=H, K=kit(H), {C,flip}=K, L=[];
  block(EX0,EC[0],EZ0,EZ1,0,P0,m.slab); block(EC[0],EX1,EC[1],EZ1,0,P0,m.slab); block(WX0,WX1,WZ0,WC[1],0,P0,m.slab); block(WC[0],WX1,WC[1],WZ1,0,P0,m.slab); block(BX0,BX1,BZ0,BZ1,0,P0,m.slab); K.prism(...EC,ER,12,0,P0); K.prism(...WC,WR,12,0,P0); K.prism(DX,DZ,DR,16,0,P0);
  [[face('x',EX1),EC[1],ED],[face('z',WZ1),WC[0],ED],[flip(face('x',BX0)),BZ0,WC[1]],[flip(face('z',BZ0)),BX0,EC[0]]].forEach(([F,a,b])=>C.wall(F,a,b,.02,P0+.15,'refend',{h:.38,d1:.26})); const lo=n=>()=>C.wall(face('x',n),-n*.27,n*.27,.02,P0+.15,'refend',{h:.38,d1:.26}); K.around(EA,lo(ER),...EC); K.around(WA,lo(WR),...WC); K.around(DA.filter(a=>a>-.2&&a<1.8),()=>C.wall(face('x',DR),-HW,HW,.02,P0+.15,'refend',{h:.38,d1:.26}));
  for(let k=0;k<16;k++){ const t=rad(k*22.5+11.25),h=k%4===1?2.6:3.9; L.push([at(GEO(.9,h,.7),DX+Math.sin(t)*(DR-.6),P0+h/2,DZ+Math.cos(t)*(DR-.6),0,t,0),shade(pick(CONC),.14)]); } [-12,-8.6,-4.4,-1.2].forEach((z,i)=>{ const h=[3.4,2.7,3.1,1.9][i]; block(EX1-.8,EX1-.02,z-.6,z+.6,P0,h,m.slab); C.brick(face('x',EX1),z-.6,z+.6,P0+.15,h,{len:.8}); C.brick(face('z',z+.6),EX1-.8,EX1,P0,h,{len:.8}); });
  K.pylon(()=>{ block(PY0,PY1-.1,-PW+.1,PW-.1,0,5.2,m.slab); C.brick(face('x',PY1-.1),-PW+.1,PW-.1,.05,5.2,{}); C.brick(face('z',PW-.1),PY0,PY1-.1,.05,5.2,{}); });
  [[-12,-12],[-9,-12],[-12,-9]].forEach(([x,z])=>{ bb(L,x-1,x+1,P0,P0+.16,z-1,z+1,[170,130,82]); for(let i=0;i<4;i++) for(let j=0;j<4;j++) bb(L,x-.95+i*.48,x-.5+i*.48,P0+.16,P0+1.2,z-.95+j*.48,z-.5+j*.48,shade(pick(C.BRICK),.2)); }); for(let k=0;k<6;k++) bb(L,-14,-5,P0+(k>>1)*.4,P0+.36+(k>>1)*.4,8+(k%2)*.7,8.55+(k%2)*.7,shade(pick(C.WOOD),.2)); for(let i=0;i<4;i++) bb(L,-3+i*1.4,-1.8+i*1.4,P0,P0+.9,-14,-12.6,shade(C.LIME[i%4],.1)); mesh(L); siteboard(14.5,2.5,P0);
},

// 2: brick shells at different heights over the granite, floors stacked in the tower, bare rafters on the back block, pylon ahead of the rest
build2(H){
  const {m,block,face,siteboard,scaffold,bb,mesh,shade,pick,at,GEO,CONC,PI}=H, K=kit(H), {C,flip,facade}=K, raw={raw:1}, L=[], eN=4, wN=3;
  block(BX0,BX1,BZ0,BZ1,0,BE-.05,m.slab); K.back(raw); C.roofframe({...K.RF.b,deck:0});
  K.wingcore(EX0,EX1,EZ0,EZ1,EC,ER,fy(eN)-.05,1); const F=face('x',EX1),G=face('z',WZ1),sh=[SHOP[0],SHOP[1],0,3.75]; F.bx(...sh,0,.05,m.black); facade(F,EC[1],ED+.8,[...ES,-2.8,...ES2],0,eN,{...raw,skip:[sh]}); K.roundEnd(EC,EA,eN,raw); facade(flip(face('z',EZ0)),EX0,EC[0],[4.2,8.4],0,eN,raw);
  K.wingcore(WX0,WX1,WZ0,WZ1,WC,WR,fy(wN)-.05,0); facade(G,WC[0],ED+.8,[...WS,-3.2,...WS2],0,wN,raw); K.roundEnd(WC,WA,wN,raw); facade(flip(face('x',WX0)),WZ0,WC[1],[4.4,8.4],0,wN,raw);
  // concrete columns and floors above the brick
  const post=(x,z,y0,y1)=>bb(L,x-.28,x+.28,y0,y1,z-.28,z+.28,shade(pick(CONC),.1)); [[EX0+.6,EC[0],EZ0+.6,1,eN,EN],[WX0+5,WX1-1,WZ0+.6,0,wN,WN]].forEach(([a,b,c,e,n,N])=>{ for(let f=n+1;f<=N;f++) block(...(e?[EX0+.3,EX1-.5,EC[1],EZ1]:[WC[0],WX1,WZ0+.3,WZ1-.5]),fy(f)-.35,fy(f)-.05,m.slab); (e?[EC[1]+.4,-8.4,-4,.4,4.6].flatMap(z=>[EX0+.6,9,EX1-.9].map(x=>[x,z])):[WC[0]+.4,-8.4,-4,.4,4.6].flatMap(x=>[WZ0+.6,9,WZ1-.9].map(z=>[x,z]))).forEach(([x,z])=>post(x,z,fy(n)-.1,fy(N)-.3)); });
  K.tower(4,raw); for(let f=5;f<=DN;f++) K.prism(DX,DZ,DR,16,fy(f)-.35,fy(f)-.05); for(let k=0;k<16;k++){ const t=rad(k*22.5+11.25); L.push([at(GEO(.6,DE-fy(4)-.2,.6),DX+Math.sin(t)*(DR-.7),(DE+fy(4))/2-.15,DZ+Math.cos(t)*(DR-.7),0,t,0),shade(pick(CONC),.1)]); } for(let k=0;k<12;k++){ const t=(k+.5)*PI/6; L.push([at(GEO(.5,[4,3,2.2,3.4][k%4],.5),DX+Math.sin(t)*5.9,DE+[4,3,2.2,3.4][k%4]/2-.1,DZ+Math.cos(t)*5.9,0,t,0),shade(pick(CONC),.1)]); }
  K.pylon(()=>{ block(PY0,PY1,-PW,PW,0,PH-5,m.slab); const P=[2,3,4,5,6,7].map(f=>[0,fy(f)+2]); K.dark(face('x',PY1),P,2,2.6); face('x',PY1).bx(-1.2,1.2,.1,4.4,0,.05,m.black); C.brick(face('x',PY1),-PW,PW,.05,PH-5,{holes:[...C.holes(P,2,2.6),[-1.2,1.2,0,4.4]]}); C.brick(face('z',PW),PY0,PY1,.05,PH-5,{}); C.brick(flip(face('z',-PW)),PY0,PY1,.05,PH-5,{}); C.brick(flip(face('x',PY0)),-PW,PW,DE,PH-5,{}); });
  scaffold(F,EC[1]+.2,5,EE-1.5,.4); mesh(L); siteboard(17.3,-9,0);
},

// 3: wings rendered and glazed, west roof half sheeted, east roof in rafters, tower rendered to the sixth floor with brick above, columns up, pylon in brick
build3(H){
  const {m,block,face,siteboard,scaffold,PI,bb,mesh,shade}=H, K=kit(H), {C,flip,facade,cream}=K, o={warm:0};
  block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); K.back(o); C.seamroof(K.RF.b);
  { const F=face('x',EX1),sh=[SHOP[0],SHOP[1],0,3.75]; K.wingcore(EX0,EX1,EZ0,EZ1,EC,ER,EE,1); F.bx(...sh,0,.05,m.black); facade(F,EC[1],SE[0],ES,0,EN,{...o,skip:[sh],bare:[SIGN]}); facade(F,SE[1],ED+.8,ES2,0,EN,o); facade(flip(face('z',EZ0)),EX0,EC[0],[4.2,8.4],0,EN,{...o,pil:0}); facade(flip(face('x',EX0)),EZ0,EZ1-3,[-15.6,-11.6,-7.6,-3.6,.2],BN,EN,{raw:1}); K.roundEnd(EC,EA,EN,o); K.strip(F,SE,EN,{raw:1}); K.wingroof('e',r=>C.roofframe(r),{deck:0}); }
  { const F=face('z',WZ1); K.wingcore(WX0,WX1,WZ0,WZ1,WC,WR,WE,0); facade(F,WC[0],SW[0],WS,0,WN,o); facade(F,SW[1],ED+.8,WS2,0,WN,o); facade(flip(face('x',WX0)),WZ0,WC[1],[4.4,8.4],0,WN,{...o,pil:0}); facade(flip(face('z',WZ0)),WX0,WX1-3,[-15.6,-11.6,-7.6,-3.6,.2],BN,WN,{raw:1}); K.roundEnd(WC,WA,WN,{...o,balc:[2,4]}); K.strip(F,SW,WN,{raw:1}); K.wingroof('w',r=>C.roofframe(r),{part:.5}); }
  K.tower(6,o); K.prism(DX,DZ,DR,16,EE,DE); K.around(DA,a=>{ const F=face('x',DR),P=Math.abs(a-PI/4)<.1?[]:[[0,fy(6)+3.6]]; K.dark(F,P,1.9,5); C.brick(F,-HW,HW,EE,DE,{holes:C.holes(P,1.9,5)}); }); K.cols12(12); K.prism(DX,DZ,R2,12,C2-1.05,C2-.4); K.prism(DX,DZ,4.7,12,DE,C2-1); K.around(K.T12,()=>C.brick(face('x',R2),-K.HWR[0],K.HWR[0],C2-1.05,C2-.4,{})); K.cap('frame',C2+.2);
  K.pylon(()=>{ block(PY0,PY1,-PW,PW,0,PH-1.2,m.slab); const F=face('x',PY1),P=[2,3,4,5,6,7].map(f=>[0,fy(f)+2]),T=[[-1.1,1.1,DE+1.4,DE+6.2]]; C.fenetres(F,P.slice(0,3),2.0,2.6,{style:'stone',k:.8,warm:0}); K.dark(F,P.slice(3),2,2.6); F.bx(...T[0],0,.05,m.black); const y=fy(5)+.2; C.wall(F,-PW,PW,.02,fy(1)+1.9,'refend',{h:.72,len:1.5,d1:.3}); cream(F,-PW,PW,fy(1)+1.9,y,{tw:1.3,holes:C.holes(P,2.0,2.6)}); C.brick(F,-PW,PW,y,PH-1.2,{holes:[...C.holes(P,2,2.6),...T]}); [face('z',PW),flip(face('z',-PW))].forEach(G=>{ C.wall(G,PY0+.6,PY1,.02,fy(1)+1.9,'refend',{h:.72,len:1.4,d1:.3}); cream(G,PY0+.6,PY1,fy(1)+1.9,y,{tw:1.2}); C.brick(G,PY0,PY1,y,PH-1.2,{}); }); C.brick(flip(face('x',PY0)),-PW,PW,DE,PH-1.2,{}); K.gate(F); });
  scaffold(face('x',EX1),SE[1]+.3,5,EE-1.4,.6); siteboard(17.3,-9,0);
},

// 1: burnt out: ragged cream walls with white frames round black holes, the tower torn open, its little roof fallen on the east wing, pylon snapped
destroyed1(H){
  const {m,block,face,rubble,scorch,mesh,bb,shade,pick,at,GEO,THREE,PI,J}=H, K=kit(H), {C,flip}=K, L=[], CB=C.burn(CREAM), o={kind:'ashlar',t:.6};
  scorch(EX0,EX1,EZ0,EZ1); scorch(WX0,WX1,WZ0,WZ1); scorch(BX0,BX1,BZ0,BZ1); scorch(DX-DR,DX+DR,DZ-DR,DZ+DR);
  const wall=(F,a,b,S,hf,{fr=1,f0=1,g=[]}={})=>{ const P=[]; for(let f=f0;f<8;f++) S.forEach(s=>{ if(Math.min(hf(s-1),hf(s+1))>fy(f)+4) P.push([s,fy(f)+2]); }); const D=[],W=[],q=()=>shade([200,192,172],.14); P.forEach(([s,y])=>{ F.bb(D,s-.95,s+.95,y-1.3,y+1.3,-.62,-.5,[14,13,12]); if(!fr) return; [-1,1].forEach(e=>F.bb(W,s+e*1.0-.14,s+e*1.0+.14,y-1.35,y+1.35,.02,.32,q())); F.bb(W,s-1.25,s+1.25,y+1.22,y+1.5,.02,.42,q()); F.bb(W,s-1.25,s+1.25,y-1.5,y-1.22,.02,.42,q()); }); if(D.length) mesh(D); if(W.length) mesh(W); g.forEach(h=>F.bx(...h,-.62,-.5,m.black)); C.brokenwall(F,a,b,hf,{...o,holes:[...C.holes(P,1.9,WHT),...g]}); if(fr) C.wall(F,a+.05,b-.05,.02,Math.min(fy(1)-.1,hf(a)-.6,hf(b)-.6,3.9),'refend',{cols:C.burn(C.LIME),h:.72,len:1.7,d1:.24,holes:g}); };
  block(EX0+.7,EX1-.7,EC[1],EZ1,0,2,m.dark); block(EX0+.7,EC[0],EZ0+.7,EC[1],0,2,m.dark); block(WC[0],WX1,WZ0+.7,WZ1-.7,0,1.6,m.dark); block(WX0+.7,WC[0],WZ0+.7,WC[1],0,1.6,m.dark); block(BX0+.7,BX1,BZ0+.7,BZ1,0,1.4,m.dark); K.prism(DX,DZ,DR-.9,16,0,3,m.dark);
  const eh=s=>s<-8?18-(s+13)*.9:s<-1?14-(s+8)*.9:9+(s+1)*1.6, wh=s=>s<-7?14-(s+13)*.8:s<0?9+Math.sin(s)*1.2:10+s*.8;
  wall(face('x',EX1),EC[1],ED+.8,[...ES,-2.8,...ES2],eh,{g:[[SHOP[0]+.3,SHOP[0]+2.6,.8,3.5],[SHOP[1]-2.6,SHOP[1]-.3,.8,3.5],[-9.55,-8.05,0,3]]}); wall(face('z',WZ1),WC[0],ED+.8,[...WS,-3.2,...WS2],wh,{g:[-11.2,-7.4,.5,3.8].map(s=>[s-.85,s+.85,1.5,3.7])}); K.around(EA,(a,k)=>{ const h=[18.2,17.5,14.5][k]; wall(face('x',ER),-EH2,EH2,[0],()=>h,{g:[[-.85,.85,1.5,3.7]]}); },...EC); K.around(WA,(a,k)=>{ const h=[12.5,14.8,14.5][k]; wall(face('x',WR),-EH2,EH2,[0],()=>h,{g:[[-.85,.85,1.5,3.7]]}); },...WC);
  wall(flip(face('z',BZ0)),BX0,EC[0],[-15.4,-11.6,-7.8,-4,-.4,4.2,8.4],s=>s<2?10.5-Math.abs(s+10)*.3:12+(s-2)*.8); wall(flip(face('x',BX0)),BZ0,WC[1],[-15.4,-11.6,-7.8,-4,-.4,4.4,8.4],s=>s<2?11-Math.abs(s+6)*.35:12+(s-2)*.3); C.brokenwall(face('x',EX0+.6),EZ0,4,s=>19-Math.abs(s+11)*.5,o); C.brokenwall(face('z',WZ0+.6),WX0,2,s=>14-Math.abs(s+8)*.4,o);
  // corner tower: the front still stands six and seven floors high, torn down toward the back
  K.around(DA,a=>{ const d=Math.abs(((a-.35+3*PI)%(2*PI))-PI),h=Math.max(9,34.5-d*11+Math.sin(a*2.7)*1.6),f=a>-.2&&a<1.8,pyl=Math.abs(a-PI/4)<.1; if(!f&&h<WE-4&&a>-2.2) return; wall(face('x',DR),-HW,HW,pyl?[]:[0],()=>h,{fr:f?1:0,f0:f?1:WN,g:f&&!pyl?[[-.85,.85,1.5,3.7]]:[]}); });
  [2,4,5].forEach((f,k)=>{ for(let i=0;i<14;i++){ const t=i/14*2*PI,r=5.6; if(i%5===k) continue; L.push([at(GEO(2.6,.32,4.2),DX+Math.sin(t)*r,fy(f)-.2+J(.2),DZ+Math.cos(t)*r,J(.06),t,J(.06)),shade(pick([[110,104,96],[92,88,82],[126,120,110]]),.12)]); } });
  [1,2,3].forEach(f=>{ for(let x=EX0+1.6;x<EX1-1.6;x+=2.5) for(let z=EZ0+2;z<0;z+=2.5) if(Math.hypot(x-EC[0],Math.min(0,z-EC[1]))<4&&eh(z)>fy(f)+2&&Math.abs(Math.sin(x*3+z*5+f))>.35) bb(L,x-1.2,x+1.2,fy(f)-.35,fy(f)-.05,z-1.2,z+1.2,shade(pick([[110,104,96],[92,88,82],[126,120,110]]),.14)); });
  K.wingroof('e',r=>C.brokenroof(r),{y:EE-6.5,keep:.3,drop:9}); K.wingroof('w',r=>C.brokenroof(r),{y:WE-6.2,keep:.4,drop:8}); C.brokenroof({...K.RF.b,y:BE-2,keep:.35,drop:7});
  // the zinc dome with its drum, tipped into the west wing
  { const M=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.5,.2,.62)).setPosition(-5.2,8.2,9.2); K.redraw([[()=>{ C.cloche(0,0,0,R3+.25,3.3,{n:8,prof:'dome',mat:'zinc',part:'broken',epi:0}); K.prism(0,0,R3-.6,12,0,1.6,m.dark); K.prism(0,0,R3,12,-2.2,0,m.dark); for(let k=0;k<12;k++) K.redraw([[()=>C.brokenwall(face('x',R3),-1.17,1.17,s=>2.1,{kind:'ashlar',t:.1,rough:.4}),K.turn(rad(k*30),0,0)]].map(([f,A])=>[f,new THREE.Matrix4().makeTranslation(0,-2.2,0).multiply(A)])); },M]]); }
  // snapped pylon and its broken portal
  K.pylon(()=>{ const F=face('x',PY1),P=[2,3,4,5,6].map(f=>[0,fy(f)+2]),W=[]; block(PY0+.6,PY1-.62,-PW+.6,PW-.6,0,28,m.dark); P.forEach(([s,y])=>{ F.bx(-1,1,y-1.3,y+1.3,-.62,-.5,m.black); [-1,1].forEach(e=>F.bb(W,e*1.15-.14,e*1.15+.14,y-1.4,y+1.4,.02,.34,[198,190,172])); F.bb(W,-1.4,1.4,y+1.3,y+1.58,.02,.42,[198,190,172]); F.bb(W,-1.4,1.4,y-1.6,y-1.3,.02,.42,[190,182,164]); }); mesh(W); F.bx(-1.15,1.15,0,4.4,-.62,-.5,m.black); C.brokenwall(F,-PW,PW,s=>33+s*1.2,{...o,holes:[...C.holes(P,2,2.6),[-1.15,1.15,0,4.4]]}); C.brokenwall(face('z',PW),PY0,PY1,s=>34,o); C.brokenwall(flip(face('z',-PW)),PY0,PY1,s=>29,o); C.pilasters(F,[-PW+.42,PW-.42],fy(1)+2.2,21,{w:.7,d:.36,cap:0,q:[186,178,158]}); C.wall(F,-PW,PW,.02,3.6,'refend',{cols:C.burn(C.LIME),h:.72,len:1.5,d1:.24,holes:[[-1.15,1.15,0,4.4]]}); H.trim(F,-PW,-PW+1.6,22.4,.4); });
  { const T=[]; C.letters(T,face('x',EX1),-10.4,fy(1)+.3,'CA',1.35,[214,204,184],{d0:.2,d1:.4}); mesh(T); const G=face('x',EX1); [-12.1,-10.7,-9.3].forEach((s,i)=>G.bb(L,s,s+1.34,fy(1)-.55,fy(1)+1.25-i*.3,.02,.22,shade([104,34,28],.14))); }
  mesh(L); const pile=[...CB,...C.burn(C.BRICK),[180,172,152],[120,116,108]]; rubble(EX0+.7,EX1-1.4,EZ0+1.4,EZ1,5,170,{ember:.08,cols:pile}); rubble(WX0+1.4,WX1,WZ0+.7,WZ1-1.4,4.4,150,{ember:.08,cols:pile}); rubble(BX0+.7,BX1,BZ0+.7,BZ1,4,130,{cols:pile}); rubble(DX-6,DX+6,DZ-6,DZ+6,7,150,{ember:.1,cols:pile}); C.tilefall(BX0+2,BX1-2,BZ0+2,BZ1-2,14,'zinc',4);
},

// 2: a low ring of the tower and the stump of the pylon in the heap, the tent roof lying on top
destroyed2(H){
  const {m,face,rubble,scorch,mesh,bb,shade,pick,at,GEO,THREE,PI}=H, K=kit(H), {C,flip}=K, o={kind:'ashlar',rough:.9}, L=[];
  scorch(EX0,EX1,EZ0,EZ1); scorch(WX0,WX1,WZ0,WZ1); scorch(BX0,BX1,BZ0,BZ1); scorch(DX-DR,DX+DR,DZ-DR,DZ+DR);
  C.brokenwall(face('x',EX1),EC[1],ED+.8,s=>2.4+Math.sin(s*.8)*.8,o); C.brokenwall(face('z',WZ1),WC[0],ED+.8,s=>2.2+Math.sin(s)*.6,o); C.brokenwall(flip(face('z',BZ0)),BX0,EC[0],s=>3.4+Math.sin(s*.5)*.8,o); C.brokenwall(flip(face('x',BX0)),BZ0,WC[1],s=>3.2+Math.sin(s*.6)*.8,o); K.around(EA,(a,k)=>C.brokenwall(face('x',ER),-EH2,EH2,s=>[2.8,3.8,3][k],o),...EC); K.around(WA,(a,k)=>C.brokenwall(face('x',WR),-EH2,EH2,s=>[3,2.2,2.6][k],o),...WC);
  K.around(DA.filter(a=>a>-.2&&a<1.8),a=>{ const F=face('x',DR); C.brokenwall(F,-HW,HW,s=>4.4+Math.sin(a*5)*1.8,o); C.wall(F,-HW,HW,.02,2.1,'refend',{cols:C.burn(C.LIME),h:.7,d1:.24}); }); K.pylon(()=>{ const F=face('x',PY1); F.bx(-1.15,1.15,0,4.2,-.62,-.5,m.black); C.brokenwall(F,-PW,PW,s=>8.4-s*.9,{...o,holes:[[-1.15,1.15,0,4.2]]}); C.brokenwall(face('z',PW),PY0,PY1,s=>5.6,o); C.brokenwall(flip(face('z',-PW)),PY0,PY1,s=>8.6,o); C.wall(F,-PW,PW,.02,3.6,'refend',{cols:C.burn(C.LIME),h:.72,len:1.5,d1:.24,holes:[[-1.15,1.15,0,4.2]]}); });
  const pile=[...C.burn(CREAM),...C.burn(C.BRICK),[226,208,170],[190,182,162],[120,116,108]]; rubble(EX0,EX1-1,EZ0+1,EZ1,4.2,190,{cols:pile}); rubble(WX0+1,WX1,WZ0,WZ1-1,3.8,170,{cols:pile}); rubble(BX0+.5,BX1,BZ0+.5,BZ1,3.4,150,{cols:pile}); rubble(DX-DR+1,DX+DR-1,DZ-DR+1,DZ+DR-1,6,170,{cols:pile}); C.tilefall(WX0+3,WX1,WZ0+2,WZ1-3,14,'zinc',4);
  { const M=new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(.3,.2,.34)).setPosition(5.6,5.0,5.4); K.redraw([[()=>{ C.cloche(0,0,0,R3+.25,3.3,{n:8,prof:'dome',mat:'zinc',part:'broken',epi:0}); K.prism(0,0,R3-.6,12,0,1.6,m.dark); K.prism(0,0,R3,12,-1.2,0,m.dark); },M]]); }
  for(let i=0;i<4;i++) L.push([at(GEO(1.0,.8,1.0),13+i*.5,1.2,-9+i*2.2,.3*i,i,.2),shade([200,192,172],.1)]); mesh(L);
}
}); }
