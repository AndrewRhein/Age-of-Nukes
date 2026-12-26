// Chinese waterfront office block (cn-office-chicago), 3 × 3 tiles: the same plan as `office-chicago`. Kept: the twelve-storey block on
// a two-storey stone base, a U round a light court with a skylight, rows of bay windows up both street fronts, the deep green edge
// at the roof and the eight-sided corner turret that rises above it. Chinese: the 1930s Shanghai river front. Grey brick banded with
// red brick, a jade tiled eave with upturned corners instead of the copper cornice, a two-tier pavilion roof on the turret,
// a stone gate with a tiled hood and red doors, characters along the roof edge.
{
// ---------- shared by every state (metres) ----------
const X0=-16,X1=16,Z0=-16,Z1=16;
const KX=5, KZ=2;                          // light court open to the +Z street: x -KX..KX, z KZ..Z1, above the base
const BT=10.6, FH=3.7, NF=10;              // base top (6.2 + 4.4), shaft storey, shaft storeys
const ST=BT+NF*FH, AT=ST+3.4;              // shaft top 47.6, attic top / cornice 51.0
const TX=12.4, TZ=12.4, TA=3.9;            // corner turret: centre and apothem (octagon)
const TT=AT+2*FH+.4;                       // turret drum top, two storeys over the cornice
const FL=i=>BT+i*FH;                       // level of shaft storey i
const BAYS=(a,b,n)=>Array.from({length:n},(_,i)=>[a+i*(b-a)/n,a+(i+1)*(b-a)/n]);
const SB=BAYS(Z0,TZ-TA,6), ORI=[1,4];      // +X street bays, the ones carrying an oriel
const WB=BAYS(X0,-KX,3), EB=[[KX,TX-TA]];  // +Z wing ends
const GX=[-15.6,-10.4,-5.2,0,5.2,10.4,15.6];
const inside=(x,z)=>z<=KZ+.3||Math.abs(x)>=KX-.3;
const BRICK=[[136,141,139],[125,130,129],[148,152,149],[116,121,122],[141,143,139]];
const BURNTB=[[82,80,76],[68,66,63],[96,93,88],[58,56,54]];
const TC=[[232,222,198],[222,211,186],[238,230,212],[214,203,178]];
const TCS=[[142,62,46],[130,54,40],[154,70,52],[122,50,38]];
const CU=[[74,112,92],[65,101,82],[86,124,103],[58,92,75]];
const EY=AT-.2, ED=1.75;                                        // tiled eave: height and reach
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.JADE_TILE}; return {
  neck:{cx:TX,cz:TZ,n:8,r:TA+1.5,ri:TA-.1,rw:TA,y:EY,h:1.25,lift:.5,tw:.85,...g},
  low:{cx:TX,cz:TZ,n:8,r:TA+1.45,ri:TA-1.0,rw:TA,y:TT,h:1.9,lift:.7,tw:.8,band:1,...g},
  top:{cx:TX,cz:TZ,n:8,r:TA+.75,ri:.3,rw:TA-.7,y:TT+4.3,h:4.9,lift:.7,tw:.75,...g},
  lift:{x0:-4,x1:2,z0:-12,z1:-6,y:AT+5.2,h:2.4,over:.8,lift:.5,tw:.8,th:.85,kind:'hipgable',ax:'x',band:0,...g}}; };
// ---------- tiled roofs that the shared kit does not have: round, eight-sided and one-sided ----------
const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]], vmid=(a,b)=>a.map((v,i)=>(v+b[i])/2), vlen=a=>Math.hypot(...a);
const laytile=(H,L,a,b,l,r,q,end)=>{ const {THREE,GEO,PI,J}=H, V=p=>new THREE.Vector3(...p), d=V(vsub(b,a)), ln=d.length(), w=vlen(vsub(r,l)); if(ln<.04||w<.04) return; d.normalize(); let e=V(vsub(r,l)).normalize(), n=new THREE.Vector3().crossVectors(e,d).normalize(); if(n.y<0){ n.negate(); } e=new THREE.Vector3().crossVectors(d,n).normalize(); const M=new THREE.Matrix4().makeBasis(e,d,n), c=vmid(a,b), put=(g,k)=>{ g.applyMatrix4(new THREE.Matrix4().makeRotationX(.05+J(.02))).applyMatrix4(M); g.translate(c[0]+n.x*k,c[1]+n.y*k,c[2]+n.z*k); return g; };
  L.push([put(GEO(w*.97,ln+.05,.08),.06),q.map(v=>v*.62)],[put(new THREE.CylinderGeometry(w*.27,w*.3,ln+.03,5,1,true,-PI/2,PI),.09),q]); if(end){ const g=GEO(w*.56,w*.5,w*.5); g.applyMatrix4(M); g.translate(a[0]+n.x*.14,a[1]+n.y*.14,a[2]+n.z*.14); L.push([g,q.map(v=>Math.min(255,v*1.25+8))]); } };
const WOODS=[[196,150,92],[180,134,80],[208,164,106]], CHARS=[[44,38,34],[58,48,42],[36,32,30]];
const sheet=(H,P,nt,na)=>{ const p=[]; for(let j=0;j<nt;j++) for(let i=0;i<na;i++){ const a=P(i/na,j/nt),b=P((i+1)/na,j/nt),c=P((i+1)/na,(j+1)/nt),d=P(i/na,(j+1)/nt); p.push(...a,...b,...c,...a,...c,...d,...a,...c,...b,...a,...d,...c); } const g=new H.THREE.BufferGeometry(); g.setAttribute('position',new H.THREE.Float32BufferAttribute(p,3)); g.computeVertexNormals(); H.add(g,H.m.black); };

// roof round a centre: n 0 = round, 8 = eight-sided with upturned corners. r eave radius (to the flat side), ri top radius, wall radius rw.
// mode 'tile' | 'frame' (bare rafters, part 0..1 of the way round tiled) | 'broken' (burnt rafters, torn patches, keep = share left)
const ringroof=(H,C,{cx,cz,n=0,r,ri=.4,rw=r-1.1,y,h,cols,lift=0,tw=.95,th=1.1,curve=.5,band=0,mode='tile',part=0,keep=.4,fin=1})=>{ const {m,PI,at,cy,shade,pick,GEO,mesh,merge,add,THREE}=H, seg=n?2*PI/n:0, L=[],K=[],B=[];
  const P=(a,t)=>{ let q=r+(ri-r)*t,g=0; if(n){ const d=((a+seg/2)%seg+seg)%seg-seg/2; g=Math.pow(Math.abs(d)/(seg/2),3); q=q/Math.cos(d)*(1+.05*g*(1-t)); } return [cx+Math.sin(a)*q,y+h*((1-curve)*t+curve*t*t)+lift*g*Math.pow(1-t,1.5),cz+Math.cos(a)*q]; };
  const N0=n?n*2*Math.max(1,Math.round(2*PI*r/tw/n/2)):8*Math.max(1,Math.round(2*PI*r/tw/8)), o=n?-seg/2:0, sl=vlen(vsub(P(0,1),P(0,0))), rows=Math.max(1,Math.round(sl/th)), nz=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };
  const on=(a,t)=>{ const u=((a/2/PI)%1+1)%1; return mode==='tile'||(mode==='frame'?u<part-t*.08:.5+.3*Math.sin(a*3.1+t*2)+.2*Math.sin(a*7.3+t*5)-.35*t+.12*(nz(Math.round(a*9),Math.round(t*7))-.5)>.95-keep); };
  const pal=mode==='broken'?C.BURNTILE(cols).concat(cols.map(q=>q.map(v=>v*.8))):cols, wq=()=>shade(pick(mode==='broken'?CHARS:WOODS),.24);
  if(mode==='tile') sheet(H,(u,t)=>P(u*2*PI+o,t),8,n?n*6:56);
  if(mode!=='frame'||part>0) for(let j=0;j<rows;j++){ const t0=j/rows,t1=(j+1)/rows,tc=(t0+t1)/2; let k=N0; while(2*PI*(r+(ri-r)*tc)/k<tw*.55&&k%2===0&&k/2>=(n||8)) k/=2; for(let i=0;i<k;i++){ const a=o+(i+.5)/k*2*PI,e=PI/k*.98; if(on(a,tc)) laytile(H,L,P(a,t0),P(a,t1),P(a-e,tc),P(a+e,tc),shade(pick(pal),.3),j===0); } }
  // eave board, rafter ends, team strip
  const ne=n?n*4:48; for(let i=0;i<ne;i++){ const a=o+i/ne*2*PI,b=o+(i+1)/ne*2*PI; if(mode==='broken'&&!on((a+b)/2,.05)) continue; C.beam(K,P(a,0),P(b,0),.18,.34,mode==='frame'?wq():shade([70,34,27],.2),-.2); if(band&&mode==='tile'){ const f=(q,k)=>{ const s=P(q,0),d=[s[0]-cx,s[2]-cz],l=Math.hypot(...d); return [s[0]+d[0]/l*k,s[1],s[2]+d[1]/l*k]; }, g=(b-a)*.05; C.beam(B,f(a+g,.2),f(b-g,.2),.2,.5,[255,255,255],-.22); } }
  const tw0=Math.min(1,Math.max(.05,(r-rw)/(r-ri))), nr=Math.round(2*PI*r/1.05); if(mode!=='broken') for(let i=0;i<nr;i++){ const a=o+(i+.5)/nr*2*PI; C.beam(K,P(a,.02),P(a,tw0),.24,.2,mode==='frame'?wq():shade([96,44,32],.25),-.45); }
  if(mode!=='tile'){ const k=n?n*3:28; for(let i=0;i<k;i++){ const a=o+i/k*2*PI; if(mode==='broken'&&nz(i,3)<.2) continue; const cut=mode==='broken'&&nz(i,9)<.35?3:5; let p=P(a,0); for(let s=1;s<=cut;s++){ const q=P(a,s/5); C.beam(K,p,q,.22,.3,wq(),-.18); p=q; } } [0,.35,.7,1].forEach(t=>{ for(let i=0;i<ne;i++) if(mode==='frame'||nz(i,t*9)>.3) C.beam(K,P(o+i/ne*2*PI,t),P(o+(i+1)/ne*2*PI,t),.2,.22,wq(),-.05); }); }
  const q=cols[2%cols.length].map(v=>v*.92), lt=q.map(v=>Math.min(255,v*1.25)); if(n&&mode==='tile') for(let i=0;i<n;i++){ const a=o+i*seg; for(let s=0;s<6;s++){ C.beam(K,P(a,s/6),P(a,(s+1)/6),.36,.34,shade(q,.2),.2); C.beam(K,P(a,s/6),P(a,(s+1)/6),.22,.18,shade(lt,.2),.4); } const p=P(a,0),d=vsub(p,P(a,.15)),l=vlen(d); C.beam(K,p,[p[0]+d[0]/l*.7,p[1]+.45,p[2]+d[2]/l*.7],.3,.3,lt,.12); }
  if(ri>1){ if(mode==='tile') for(let i=0;i<ne;i++) C.beam(K,P(o+i/ne*2*PI,1),P(o+(i+1)/ne*2*PI,1),.45,.5,shade(q,.2),.14); }
  else if(fin&&mode==='tile'){ const T=y+h; [[cy(.35,.8,.6,10),.2],[new THREE.SphereGeometry(.62,10,8),.95],[cy(.3,.42,.3,10),1.5],[new THREE.SphereGeometry(.42,10,8),1.85],[new THREE.ConeGeometry(.2,1.1,8),2.7]].forEach(([g,k],i)=>K.push([at(g,cx,T+k,cz),i%2?C.BRASS:lt])); }
  if(L.length) mesh(L); mesh(K); if(B.length) add(merge(B.map(e=>e[0])),m.team); return y+h; };

// a tiled eave along one side of a flat roof: outward direction sg on axis F, d deep, m0/m1 = turns the corner at that end
const eave=(H,C,F,sg,s0,s1,{y,d=1.7,h=1.2,m0=1,m1=1,cols,lift=.8,tw=1,band=1,mode='tile',part=1})=>{ const {m,shade,pick,mesh,merge,add,GEO,at}=H, L=[],K=[],B=[], a0=s0-(m0?d:0), a1=s1+(m1?d:0), lim=t=>[s0-(m0?d*(1-t):0),s1+(m1?d*(1-t):0)];
  const S=(s,t)=>{ const g=Math.max(m0?Math.pow(Math.max(0,1-(s-a0)/4),2):0,m1?Math.pow(Math.max(0,1-(a1-s)/4),2):0)*(1-t), e=F.p+sg*(d*(1-t)+.25*g), Y=y+h*(.5*t+.5*t*t)+lift*g; return F.ax==='x'?[e,Y,s]:[s,Y,e]; };
  const nc=Math.round((a1-a0)/tw), w=(a1-a0)/nc, rows=2, on=s=>mode==='tile'||(s-a0)/(a1-a0)<part;
  for(let i=0;i<nc;i++) for(let j=0;j<rows;j++){ const s=a0+(i+.5)*w; let t0=j/rows,t1=(j+1)/rows; const over=Math.max(s0-s,s-s1,0); t1=Math.min(t1,1-over/d+.12); if(t1-t0<.08||!on(s)) continue; const tc=(t0+t1)/2; laytile(H,L,S(s,t0),S(s,t1),S(s-w/2,tc),S(s+w/2,tc),shade(pick(cols),.3),j===0); }
  if(mode==='tile') sheet(H,(u,t)=>{ const [p,q]=lim(t); return S(p+(q-p)*u,t); },4,24);
  const wq=()=>shade(pick(WOODS),.24), n=Math.round((a1-a0)/1.05), q=cols[2%cols.length].map(v=>v*.92), lt=q.map(v=>Math.min(255,v*1.25)); for(let i=0;i<n;i++){ const p=a0+(a1-a0)*i/n,r=a0+(a1-a0)*(i+1)/n,c=(p+r)/2; C.beam(K,S(p,0),S(r,0),.16,.34,mode==='tile'?shade([70,34,27],.2):wq(),-.2); if(c>s0&&c<s1) C.beam(K,S(c,.02),S(c,1),.22,.2,mode==='tile'?shade([96,44,32],.25):wq(),-.42); if(band&&mode==='tile'){ const o=v=>{ const k=[...v]; k[F.ax==='x'?0:2]+=sg*.2; return k; }; C.beam(B,o(S(p+.05,0)),o(S(r-.05,0)),.2,.5,[255,255,255],-.22); } }
  const roll=(p,r)=>{ const k=Math.max(1,Math.round(vlen(vsub(r,p))/1)); for(let i=0;i<k;i++){ const f=t=>p.map((v,j)=>v+(r[j]-v)*t); C.beam(K,f((i+.02)/k),f((i+.97)/k),.42,.42,shade(mode==='tile'?q:pick(WOODS),.2),.12); } }; roll(S(s0,1),S(s1,1)); [[m0,s0,a0],[m1,s1,a1]].forEach(([k,p,e])=>{ if(!k) return; roll(S(e,0),S(p,1)); if(mode==='tile'){ const c=S(e,0); K.push([at(GEO(.32,.7,.32),c[0],c[1]+.5,c[2]),lt]); } });
  if(L.length) mesh(L); mesh(K); if(B.length) add(merge(B.map(e=>e[0])),m.team); };

const WT=[232,228,216], DK=[52,60,66], LT=[255,226,160], BRZ=[96,74,48];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
// the faces of the block: [face maker, s0, s1, bays, oriel bays, team]
const FACES=H=>{ const {face}=H; return [[face('x',X1),SB,ORI,1],[face('z',Z1),WB,[1],1],[face('z',Z1),EB,[],1],[flip(face('z',Z0)),BAYS(X0,X1,8),[],0],[flip(face('x',X0)),BAYS(Z0,Z1,8),[],0]]; };
const COURT=H=>{ const {face}=H; return [[face('x',-KX),KZ,Z1],[flip(face('x',KX)),KZ,Z1],[face('z',KZ),-KX,KX]]; };

// run fn and raise whatever it added so nothing dips under the ground (rubble pieces are tipped at random)
const lift=(H,fn)=>{ const R0=H.root,n=R0.children.length; fn(); const B=new H.THREE.Box3(); for(let i=n;i<R0.children.length;i++) B.expandByObject(R0.children[i]); const d=Math.max(0,-B.min.y); for(let i=n;i<R0.children.length;i++) R0.children[i].position.y+=d; };

function kit(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,GLASS,WARM,R,J,BURNT,dome}=H, C=CN(H), RF=roofs(C);
  const brick={tw:1.2,th:1.0,cols:BRICK,mt:m.any}, tc={tw:1.5,th:1.2,cols:TC,mt:m.any}, bbrick={tw:1.2,th:1.0,cols:BURNTB,mt:m.any};
  const L=[],Q=[],P=[];  // trims, lamps, panes
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.3,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.14,y,.1,.64,LT); };
  const flush=()=>{ if(L.length) mesh(L); if(Q.length) mesh(Q,m.sign); if(P.length) mesh(P,m.pane); L.length=Q.length=P.length=0; };
  // Chicago window: narrow sash, wide fixed light in two panes, narrow sash; upper sashes in two rows. burnt = empty hole
  const chiwin=(F,a,b,y0,y1,{burnt=0,warm=.12}={})=>{ F.bx(a,b,y0,y1,0,.1,m.black); if(burnt){ if(R()<.25) F.bb(P,a+.1,a+.6,y0+.1,y0+.6,.1,.16,shade(pick(GLASS),.4)); return; }
    const w=b-a, xs=[a,a+w*.2,a+w*.5,a+w*.8,b]; for(let i=0;i<4;i++){ const rows=i===0||i===3?2:1; for(let r=0;r<rows;r++){ const c=y0+(y1-y0)*r/rows,d=y0+(y1-y0)*(r+1)/rows; F.bb(P,xs[i]+.08,xs[i+1]-.08,c+.08,d-.08,.1,.18,shade(pick(R()<warm?WARM:GLASS),.4)); } }
    F.bb(L,a-.05,b+.05,y0-.12,y0+.04,0,.36,shade(WT,.06)); [xs[1],xs[3]].forEach(s=>F.bb(L,s-.09,s+.09,y0,y1,0,.24,shade(WT,.05))); };
  // brick shaft wall: piers and spandrels round the windows of storeys from..to; top(s) cuts it ragged for the ruins
  const shaft=(F,bays,from,to,{burnt=0,top=null,skip=[]}={})=>{ const holes=[],cols=burnt?BURNTB:BRICK;
    bays.forEach(([a,b],k)=>{ for(let i=from;i<to;i++){ const y=FL(i); if(top&&y+3.2>top((a+b)/2)) continue; if(skip.includes(k)&&!burnt) continue; chiwin(F,a+.72,b-.72,y+.85,y+3.25,{burnt}); holes.push([a+.72,b-.72,y+.85,y+3.25]);
      if(!burnt||R()<.85) F.bb(L,a+.62,b-.62,y+.1,y+.85,0,.22,shade(burnt?BURNT[2]:pick(TCS),.12)); } });
    const s0=bays[0][0],s1=bays[bays.length-1][1]; skin(F,s0,s1,FL(from),FL(to),{tw:1.2,th:1.0,cols,mt:m.any,holes,top}); };
  // terracotta base: shop windows below, mezzanine windows above, piers, cornice band
  const base=(F,s0,s1,{door=null,burnt=0,top=null}={})=>{ const n=Math.round((s1-s0)/4.1),e=(s1-s0)/n,holes=[];
    for(let i=0;i<n;i++){ const a=s0+i*e+.75,b=s0+(i+1)*e-.75,c=(a+b)/2; if(door&&c>door[0]&&c<door[1]) continue; holes.push([a,b,.9,5.4],[a,b,6.6,9.6]);
      if(burnt){ F.bx(a,b,.9,5.4,0,.1,m.black); F.bx(a,b,6.6,9.6,0,.1,m.black); continue; }
      F.bx(a,b,.9,5.4,0,.1,m.black); for(let j=0;j<3;j++) for(let r=0;r<2;r++) F.bb(P,a+j*(b-a)/3+.08,a+(j+1)*(b-a)/3-.08,r?4.2:1.0,r?5.3:4.1,.1,.18,shade(pick(R()<.22?WARM:GLASS),.4)); F.bb(L,a,b,4.1,4.2,0,.3,shade(BRZ,.1)); F.bb(L,a-.1,b+.1,.55,.9,0,.4,shade(TC[3],.1));
      chiwin(F,a,b,6.6,9.6,{warm:.18}); F.bb(L,a-.2,b+.2,6.1,6.6,0,.45,shade(TC[2],.08)); }
    skin(F,s0,s1,.02,BT,{tw:1.5,th:1.2,cols:burnt?BURNT:TC,mt:m.any,holes:door?[...holes,[door[0],door[1],0,8.4]]:holes,top});
    if(!burnt){ F.bb(L,s0-.3,s1+.3,BT-.6,BT,0,.7,shade(TC[2],.06)); F.bb(L,s0-.2,s1+.2,0,.35,0,.5,[150,140,124]); } };
  // oriel: angled bay of windows standing 1 m off the wall, storeys from..to
  const PB=(F,sa,da,sb,db,y0,y1,t,q,G=L)=>{ const A=F.ax==='x'?[F.p+da,sa]:[sa,F.p+da],B=F.ax==='x'?[F.p+db,sb]:[sb,F.p+db],l=Math.hypot(B[0]-A[0],B[1]-A[1]),g=GEO(l,y1-y0,t); g.rotateY(-Math.atan2(B[1]-A[1],B[0]-A[0])); g.translate((A[0]+B[0])/2,(y0+y1)/2,(A[1]+B[1])/2); G.push([g,q]); };
  const oriel=(F,c,from,to,{burnt=0,top=null}={})=>{ const w=1.75,d=1.4,FO=face(F.ax,F.p+d);
    for(let i=from;i<to;i++){ const y=FL(i); if(top&&y+3>top(c)) break; if(burnt){ FO.bx(c-w,c+w,y,y+.9,-.3,0,m.rub); FO.bb(L,c-w,c+w,y,y+.85,0,.12,shade(pick(BURNTB),.3)); [-1,1].forEach(s=>PB(F,c+s*w,d,c+s*(w+d),0,y,y+.85,.3,shade(pick(BURNTB),.3))); continue; }
      FO.bx(c-w,c+w,y,y+FH,-.35,0,m.black); chiwin(FO,c-w+.25,c+w-.25,y+.85,y+3.3); FO.bb(L,c-w,c+w,y+.05,y+.85,0,.18,shade(pick(TC),.1)); FO.bb(L,c-w,c+w,y+3.3,y+3.72,0,.2,shade(TC[0],.06));
      [-1,1].forEach(s=>{ const a=c+s*w,b=c+s*(w+d); PB(F,a,d,b,0,y+.85,y+3.3,.12,shade(pick(GLASS),.4),P); PB(F,a,d-.05,b,-.05,y,y+.85,.3,shade(pick(TC),.1)); PB(F,a,d-.05,b,-.05,y+3.3,y+3.72,.3,shade(TC[0],.06)); PB(F,a,d+.05,a+s*.25,d-.2,y,y+3.72,.3,shade(TC[2],.06)); }); }
    if(!burnt){ for(let k=0;k<3;k++) FO.bb(L,c-w+k*.3,c+w-k*.3,BT-k*.55,BT-k*.55+.55,-d,-d+1.05-k*.32,shade(TC[k%2],.06)); FO.bb(L,c-w-.1,c+w+.1,ST,ST+.45,-.2,.25,shade(CU[0],.1)); } };
  // octagonal facet helper: i 0..7, facing angle i*45°, x/z/y/size in its own frame
  const oct=(G,i,r,y0,y1,s0,s1,d,q,cx=TX,cz=TZ)=>{ const th=i*PI/4,s=(s0+s1)/2,x=cx+Math.cos(th)*(r+d/2)+Math.sin(th)*s,z=cz+Math.sin(th)*(r+d/2)-Math.cos(th)*s; G.push([at(GEO(s1-s0,y1-y0,d),x,(y0+y1)/2,z,0,PI/2-th,0),q]); };
  const W8=2*TA*Math.tan(PI/8);
  // corner turret shaft from 0 to h, storeys of the base and shaft, windows in each facet
  const turret=(h,{burnt=0,top=null}={})=>{ const r8=TA/Math.cos(PI/8); add(at(cy(r8-.05,r8-.05,h,8),0,0,0,0,PI/8,0),burnt?m.rub:m.black,TX,h/2,TZ); const G=[],cols=burnt?BURNTB:BRICK;
    for(let i=0;i<8;i++){ const ht=top?Math.min(h,top(i)):h; if(i>=4&&i<=6) { oct(G,i,TA,0,ht,-W8/2,W8/2,.3,shade(pick(cols),.2)); continue; }
      const lev=[0,6.6,...Array.from({length:Math.ceil((ht-BT)/FH)},(_,k)=>FL(k))].filter(y=>y<ht-1);
      lev.forEach((y,k)=>{ const base=y<BT, y1=Math.min(ht,k+1<lev.length?lev[k+1]:ht), wy0=y+(base?.9:.85), wy1=Math.min(y1-.3,y+(base?5:3.25)); const sp=base?TC:(burnt?BURNTB:TC);
        oct(G,i,TA,y,wy0,-W8/2,W8/2,.32,shade(pick(burnt?BURNT:base?TC:TCS),.1)); for(let yy=wy1;yy<y1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(y1,yy+1.0),-W8/2,W8/2,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2));
        [-1,1].forEach(s=>{ for(let yy=wy0;yy<wy1-.05;yy+=1.0) oct(G,i,TA,yy,Math.min(wy1,yy+1.0),s>0?W8/2-.42:-W8/2,s>0?W8/2:-W8/2+.42,.3,shade(pick(base?(burnt?BURNT:TC):cols),.2)); });
        if(wy1-wy0>.5){ if(burnt) oct(G,i,TA,wy0,wy1,-W8/2+.42,W8/2-.42,.08,[20,18,16]); else { const ww=W8-.84; for(let r=0;r<2;r++) for(let c=0;c<2;c++) oct(P,i,TA+.02,wy0+(wy1-wy0)*r/2+.07,wy0+(wy1-wy0)*(r+1)/2-.07,-ww/2+ww*c/2+.07,-ww/2+ww*(c+1)/2-.07,.12,shade(pick(R()<.14?WARM:GLASS),.4)); } } }); }
    mesh(G); };
  // tiled eave over stone brackets along a face; m0/m1: the eave turns the corner at that end
  const cornice=(F,s0,s1,y,{team=1,sg=1,m0=1,m1=1,mode='tile',part=1}={})=>{ F.bb(L,s0,s1,y-1.3,y-.35,0,.35,shade(TC[0],.06)); for(let s=s0+.4;s<s1-.3;s+=1.25) F.bb(L,s,s+.32,y-1.05,y-.3,.3,1.0,shade(TC[1],.08)); eave(H,C,F,sg,s0,s1,{y:EY,d:ED,h:1.35,m0,m1,cols:C.JADE_TILE,band:team,mode,part}); };
  // the block's faces with their corners: [face, s0, s1, direction, turns at s0, turns at s1]
  const EAVES=[[face('x',X1),Z0,TZ-TA,1,1,0],[face('z',Z1),X0,-KX,1,1,0],[face('z',Z1),KX,TX-TA,1,0,0],[flip(face('z',Z0)),X0,X1,-1,1,1],[flip(face('x',X0)),Z0,Z1,-1,1,1]];
  return {C,RF,EAVES,brick,tc,bbrick,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,PB,W8};
}

registerBuilding({ id:'cn-office-chicago', name:'Bund Office Block', role:'Office jobs for citizens · 3 × 3 tiles', dist:160, ty:30, seed:1061,

build(H){
  const {skin,THREE,add,m,PI,cy,at,bg,bb,bx,shade,pick,face,trim,mesh,GEO,block,unit,pipe,dome,flag,R,J,GLASS,WARM}=H;
  const {brick,tc,L,Q,P,lampAt,flush,chiwin,shaft,base,oriel,oct,turret,cornice,W8,C,RF,EAVES}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  // ---------- body: base fills the lot, the shaft is a U round the court ----------
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,AT,m.slab); block(X0,-KX,KZ,Z1,BT,AT,m.slab); block(KX,X1,KZ,TZ,BT,AT,m.slab); block(KX,TX,TZ,Z1,BT,AT,m.slab);
  const DOOR=[-6,-1.2];
  base(FX,Z0,TZ-TA,{door:DOOR}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,NF,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,NF)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ skin(F,a,b,BT,AT,brick); skin(F,a,b,.02,BT,{...tc}); });
  // light court in pale glazed brick: plain windows, skylight over the base
  { const W=[[214,212,204],[204,202,194],[222,220,212]], cw={tw:1.2,th:1.0,cols:W,mt:m.any}; COURT(H).forEach(([F,a,b])=>{ const holes=[]; BAYS(a,b,Math.round((b-a)/3)).forEach(([c,d])=>{ for(let i=0;i<NF;i++){ const y=FL(i); F.bx(c+.6,d-.6,y+.9,y+3.1,0,.1,m.black); F.bb(P,c+.7,d-.7,y+1.0,y+3.0,.1,.16,shade(pick(R()<.15?WARM:GLASS),.4)); F.bb(L,c+.5,d-.5,y+.78,y+.9,0,.3,shade(WT,.05)); holes.push([c+.6,d-.6,y+.9,y+3.1]); } }); skin(F,a,b,BT,AT,{...cw,holes}); F.bb(L,a,b,AT,AT+.5,0,.5,shade(TC[0],.05)); });
    bx(-KX,KX,BT,BT+.3,KZ,Z1-.4,m.deck); const G=[]; for(let z=KZ+1.2;z<Z1-2;z+=3){ [-1,1].forEach(s=>{ for(let j=0;j<3;j++) G.push([at(GEO(1.2,.1,2.6),s*(j+.5)*1.25,BT+.95-j*.4,z+1.3,0,0,-s*.32),shade(pick(GLASS),.4)]); }); bb(L,-.15,.15,BT+.3,BT+1.6,z,z+2.7,[150,150,146]); } mesh(G,m.pane); }
  // ---------- attic and cornice ----------
  FACES(H).forEach(([F,bays,ori,team])=>{ const a=bays[0][0],b=bays[bays.length-1][1],holes=[]; bays.forEach(([c,d])=>{ const s=(c+d)/2; F.bx(s-1.1,s+1.1,ST+.7,ST+2.3,0,.1,m.black); F.bb(P,s-1.0,s-.06,ST+.8,ST+2.2,.1,.16,shade(pick(GLASS),.4)); F.bb(P,s+.06,s+1.0,ST+.8,ST+2.2,.1,.16,shade(pick(GLASS),.4)); holes.push([s-1.1,s+1.1,ST+.7,ST+2.3]); });
    skin(F,a,b,ST,AT,{...tc,th:1.15,holes}); });
  EAVES.forEach(([F,a,b,sg,m0,m1])=>cornice(F,a,b,AT,{sg,m0,m1}));
  { const y=AT+1.15; [[X0,X1,Z0,KZ],[X0,-KX,KZ,Z1],[KX,X1,KZ,Z1]].forEach(([a,b,c,d])=>bx(a+.4,b-.4,AT,y-.1,c+.4,d-.4,m.deck)); }
  // ---------- portal on the street front ----------
  { const [a,b]=DOOR,c=(a+b)/2; FX.bx(a,b,0,8.4,-.4,0,m.black); const G=[]; [a-.45,b+.45].forEach(s=>{ for(let y=0;y<8.4;y+=1.05) FX.bb(G,s-.6,s+.6,y+.03,y+1.02,0,.75,shade(pick(TC),.06)); }); for(let i=0;i<4;i++) FX.bb(G,a-.9+i*(b-a+1.8)/4+.02,a-.9+(i+1)*(b-a+1.8)/4-.02,6.3,8.4,0,.7,shade(pick(TC),.06)); mesh(G);
    C.reddoors(FX,c,b-a-.5,5.0,{y0:.25}); for(let k=0;k<3;k++) FX.bb(P,a+.3+k*(b-a-.6)/3+.06,a+.3+(k+1)*(b-a-.6)/3-.06,5.5,6.2,.02,.12,shade(GLASS[3],.2)); C.hsign(face('x',X1+.7),c,7.15,'大楼',{size:1.45}); C.pent(face('x',X1+.1),a-1.3,b+1.3,8.7,1.5,{h:.95,cols:C.JADE_TILE}); C.lanterns(FX,[a-1.5,b+1.5],4.8,{r:.5,d:.95}); bx(X1,X1+1.4,0,.25,a-.6,b+.6,m.slab); }
  // side door and lamps on the shaded front, under the court
  { const s=0; FZ.bx(s-1.2,s+1.2,.1,3.4,-.1,.12,m.black); FZ.bb(L,s-1.1,s+1.1,.1,3.3,.05,.2,shade(BRZ,.1)); C.pent(FZ,s-2.2,s+2.2,3.9,1.4,{h:.8,cols:C.JADE_TILE}); lampAt(FZ,s-1.8,3.5); lampAt(FZ,s+1.8,3.5); }
  // ---------- corner turret with copper cupola ----------
  turret(TT); { const G=[],r8=TA/Math.cos(PI/8); for(let i=0;i<8;i++){ oct(G,i,TA,AT-1.3,AT,-W8/2,W8/2,.5,shade(pick(TC),.06)); }
    // the pavilion on top: lower eave, a storey of red lattice, upper eight-sided roof
    ringroof(H,C,RF.neck); ringroof(H,C,RF.low); const y0=TT+1.2, y1=RF.top.y+.35, r2=TA-.75; add(at(cy(r2/Math.cos(PI/8)-.05,r2/Math.cos(PI/8)-.05,y1-y0,8),0,0,0,0,PI/8,0),m.black,TX,(y0+y1)/2,TZ); const w2=2*r2*Math.tan(PI/8); for(let i=0;i<8;i++){ oct(P,i,r2,y0+.9,y1-.6,-w2/2+.2,w2/2-.2,.08,shade(pick(R()<.4?WARM:GLASS),.3)); [-w2/2,w2/2-.24].forEach(s=>oct(G,i,r2,y0,y1,s,s+.24,.3,shade(C.RED[0],.1))); [-.5,0,.5].forEach(s=>oct(G,i,r2,y0+.9,y1-.6,s-.05,s+.05,.16,shade(C.RED[1],.1))); oct(G,i,r2,y0,y0+.95,-w2/2,w2/2,.2,shade(pick(TC),.06)); oct(G,i,r2,y1-.6,y1,-w2/2,w2/2,.24,shade(C.RED[1],.1)); } mesh(G);
    ringroof(H,C,RF.top); }
  // ---------- roof: brick lift house with copper cap, skylights, roof plant, flag ----------
  { const y=AT+1.05,x0=-4,x1=2,z0=-12,z1=-6,h=4.4; block(x0,x1,z0,z1,y,y+h,m.slab); skin(face('x',x1),z0+.05,z1-.05,y,y+h,{...brick,holes:[[z0+1.6,z0+3.2,y,y+2.6]]}); skin(face('z',z1),x0+.05,x1-.05,y,y+h,brick); skin(flip(face('x',x0)),z0+.05,z1-.05,y,y+h,brick); skin(flip(face('z',z0)),x0+.05,x1-.05,y,y+h,brick);
    face('x',x1).bb(L,z0+1.7,z0+3.1,y,y+2.5,0,.15,[70,92,80]); lampAt(face('x',x1),z0+2.4,y+2.8); C.tileroof({...RF.lift,y:y+h});
    unit(9,y,-9,2.6,1.3,3,2); unit(-11,y,-12.4,2.2,1.1,2.2); unit(-11,y,8,2.4,1.2,2.6); [[6,-6],[8.4,4]].forEach(([x,z])=>{ const G=[]; for(let i=0;i<2;i++) for(let j=0;j<2;j++) bb(G,x+i*1.2,x+i*1.2+1.1,y+.2,y+.75,z+j*1.2,z+j*1.2+1.1,shade(pick(GLASS),.3)); mesh(G,m.pane); bb(L,x-.2,x+2.6,y,y+.3,z-.2,z+2.6,[150,146,140]); });
    flag(X1-1.9,-14.2,7.5,y,.8); C.roofsign(face('x',X1-.3),-4.6,y,'贸易大楼',{size:3.0}); C.solarheater(-10,y,-2,{n:3,w:2.4}); }
  flush();
},

// 1: caissons and grillage poured, first tier of primed steel up, brick and terracotta stacked on site
build1(H){
  const {m,bb,bx,shade,pick,mesh,face,siteboard,PRIMER,YEL}=H; const G=[];
  bx(X0-.4,X1+.4,0,.6,Z0-.4,Z1+.4,m.slab);
  GX.forEach(x=>GX.forEach(z=>{ const h=(x+z)>2?6.8:4.2; bb(G,x-.25,x+.25,.6,.6+h,z-.25,z+.25,shade(pick(PRIMER),.18)); bb(G,x-.6,x+.6,.6,.9,z-.6,z+.6,[150,148,142]); if(h>5&&x<15) bb(G,x,x+5.2,6.6,7,z-.15,z+.15,shade(pick(PRIMER),.18)); }));
  for(let i=0;i<5;i++) for(let j=0;j<3;j++) bb(G,-12+i*1.3,-11+i*1.3,.6,1.6+(j%2)*.2,4+j*1.3,5+j*1.3,shade(pick(BRICK),.2));
  for(let i=0;i<4;i++) bb(G,-12+i*1.6,-10.6+i*1.6,.6,1.4,-12,-10.6,shade(pick(TC),.1));
  for(let i=0;i<6;i++) bb(G,1,11,.6+(i>>1)*.36,.92+(i>>1)*.36,-8+(i%2)*.6,-7.6+(i%2)*.6,shade(pick(PRIMER),.2));
  [[X0,Z0],[X1,Z0],[X0,Z1],[X1,Z1]].forEach(([x,z])=>bb(G,x-.12,x+.12,.6,1.8,z-.12,z+.12,YEL));
  mesh(G); siteboard(X1-.6,-12,.6);
},

// 2: the steel skeleton rising tier by tier, tower crane in the court, terracotta base going on
build2(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,lattice,bg}=H; const {base,flush}=kit(H); const G=[];
  bx(X0-.4,X1+.4,0,.6,Z0-.4,Z1+.4,m.slab);
  const top=(x,z)=>x>8?7:z>KZ?9:11;                         // storeys of steel up per column line
  GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,.6,FL(top(x,z))+1.6,z-.25,z+.25,shade(pick(PRIMER),.15)); }));
  for(let i=-1;i<=11;i++){ const y=i<0?6.2:FL(i); for(let a=0;a<6;a++) GX.forEach(z=>{ const x=GX[a],x2=GX[a+1]; if(!inside(x,z)||!inside(x2,z)||i>=top(x,z)||i>=top(x2,z)) return; bb(G,x,x2,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); });
    for(let a=0;a<6;a++) GX.forEach(x=>{ const z=GX[a],z2=GX[a+1]; if(!inside(x,z)||!inside(x,z2)||i>=top(x,z)||i>=top(x,z2)) return; bb(G,x-.15,x+.15,y-.4,y,z,z2,shade(pick(PRIMER),.15)); }); }
  for(let i=0;i<7;i++){ const y=FL(i); bx(X0+.4,X1-.4,y-.6,y-.4,Z0+.4,KZ,m.slab); }
  mesh(G); base(face('x',X1),Z0,TZ-TA,{door:[-6,-1.2]}); base(face('z',Z1),X0,-6);
  scaffold(face('z',Z1),-6,TX-TA,9.5);
  { const x=0,z=9,h=FL(13),Y=[222,160,38],C=[]; lattice(C,[x,.6,z],[x,h,z],[1,0,0],[0,0,1],.8,Y); lattice(C,[x-5,h+1.1,z],[x+15,h+1.1,z],[0,1,0],[0,0,1],.55,Y,.1); C.push([bg([x,h+5.4,z],[x+12,h+1.7,z],.07,.07,4),[60,54,44]],[bg([x,h+5.4,z],[x-4.2,h+1.7,z],.07,.07,4),[60,54,44]]); [-.7,.7].forEach(o=>C.push([bg([x+o,h+1.7,z],[x,h+5.4,z],.13,.13,4),Y])); bb(C,x-1.6,x+1.6,.6,1.1,z-1.6,z+1.6,[150,148,140]);
    const hx=x+11; for(let k=0;k<3;k++) bb(C,hx-3,hx+3,h-12.6-k*.3,h-12.35-k*.3,z-.15+k*.05,z+.15,shade(pick(PRIMER),.1)); mesh(C);
    bx(x-5,x-3,h-.6,h+1.2,z-.9,z+.9,m.slab); bx(x+.8,x+2.2,h-1.6,h+.3,z+.6,z+2,m.yel); bx(hx-.6,hx+.6,h+.2,h+.6,z-.6,z+.6,m.dark); H.bar([hx,h+.2,z],[hx,h-12.1,z],.05,m.dark,4); }
  siteboard(X1+.1,-12,.6); flush();
},

// 3: shaft bricked to the eighth floor, top storeys, attic and cornice missing, cupola only steel ribs
build3(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,siteboard,scaffold,PRIMER,block,bg,PI}=H; const {base,shaft,oriel,turret,flush,C,RF,EAVES}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0)), UP=8;
  bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.slab);
  block(X0,X1,Z0,TZ,0,BT,m.slab); block(X0,TX,TZ,Z1,0,BT,m.slab); block(X0,X1,Z0,KZ,BT,FL(UP),m.slab); block(X0,-KX,KZ,Z1,BT,FL(UP),m.slab); block(KX,X1,KZ,TZ,BT,FL(UP),m.slab); block(KX,TX,TZ,Z1,BT,FL(UP),m.slab);
  base(FX,Z0,TZ-TA,{door:[-6,-1.2]}); base(FZ,X0,TX-TA); base(BZ,X0,X1); base(BX,Z0,Z1);
  FACES(H).forEach(([F,bays,ori])=>{ shaft(F,bays,0,UP,{skip:ori}); ori.forEach(k=>oriel(F,(bays[k][0]+bays[k][1])/2,0,UP-1)); });
  [[FX,TZ-TA,TZ],[FZ,TX-TA,TX]].forEach(([F,a,b])=>{ skin(F,a,b,BT,FL(UP),{tw:1.2,th:1.0,cols:BRICK,mt:m.any}); skin(F,a,b,.02,BT,{tw:1.5,th:1.2,cols:TC,mt:m.any}); });
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(5),{tw:1.2,th:1.0,cols:[[214,212,204],[204,202,194]],mt:m.any}));
  { const G=[]; GX.forEach(x=>GX.forEach(z=>{ if(!inside(x,z)) return; bb(G,x-.25,x+.25,FL(UP),AT,z-.25,z+.25,shade(pick(PRIMER),.15)); })); [FL(9),FL(10),AT].forEach(y=>{ [Z0+.4,KZ-.3].forEach(z=>bb(G,X0+.4,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15))); [X0+.4,X1-.4,-KX+.3,KX-.3].forEach(x=>bb(G,x-.15,x+.15,y-.4,y,Z0+.4,Z1-.4,shade(pick(PRIMER),.15))); [Z1-.4].forEach(z=>{ bb(G,X0+.4,-KX+.3,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); bb(G,KX-.3,X1-.4,y-.4,y,z-.15,z+.15,shade(pick(PRIMER),.15)); }); }); mesh(G); bx(X0+.4,X1-.4,FL(9)-.6,FL(9)-.4,Z0+.4,KZ,m.slab); }
  turret(TT); ringroof(H,C,{...RF.neck,mode:'frame',part:.4}); ringroof(H,C,{...RF.low,mode:'frame'}); { const G=[]; for(let i=0;i<8;i++){ const t=i*PI/4+PI/8,r=3.2; bb(G,TX+Math.sin(t)*r-.14,TX+Math.sin(t)*r+.14,TT,RF.top.y+.6,TZ+Math.cos(t)*r-.14,TZ+Math.cos(t)*r+.14,shade(C.RED[0],.1)); } mesh(G); } ringroof(H,C,{...RF.top,mode:'frame'});
  EAVES.slice(3).forEach(([F,a,b,sg,m0,m1])=>eave(H,C,F,sg,a,b,{y:EY,d:ED,h:1.35,m0,m1,cols:C.JADE_TILE,mode:'frame',part:.4}));
  scaffold(FZ,X0,-KX,FL(UP)+1); scaffold(FX,Z0,-7,FL(UP)+1); siteboard(X1+.1,-12,.3); flush();
},

// 1: burnt-out shell: brick walls stand with empty windows, floors and roof gone, cupola fallen, cornice ripped
destroyed1(H){
  const {m,bb,bx,shade,pick,mesh,face,skin,broken,rubble,scorch,BURNT,bg,R,J,PI,trim}=H; const {base,shaft,oriel,turret,flush,C,RF,EAVES}=kit(H);
  const FX=face('x',X1),FZ=face('z',Z1),BZ=flip(face('z',Z0)),BX=flip(face('x',X0));
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  const tX=s=>FL(7)-Math.max(0,s+2)*.8+Math.sin(s*.9)*1.6, tZ=s=>FL(5)+Math.max(0,-s-5)*.9+Math.cos(s)*1.4, tB=s=>FL(6)+Math.sin(s*.5)*3;
  bx(X0+.8,X1-.8,0,FL(2),Z0+.8,KZ-.8,m.rub); bx(X0+.8,-KX-.8,0,FL(1),KZ,Z1-.8,m.rub); bx(KX+.8,X1-.8,0,FL(1),KZ,Z1-.8,m.rub);
  base(FX,Z0,TZ-TA,{burnt:1}); base(FZ,X0,TX-TA,{burnt:1,top:s=>BT-1.5+Math.sin(s)*1.5}); base(BZ,X0,X1,{burnt:1}); base(BX,Z0,Z1,{burnt:1});
  FACES(H).forEach(([F,bays,ori],k)=>{ const t=k===0?tX:k<3?tZ:tB; shaft(F,bays,0,NF,{burnt:1,top:t}); ori.forEach(j=>oriel(F,(bays[j][0]+bays[j][1])/2,0,NF,{burnt:1,top:t})); });
  COURT(H).forEach(([F,a,b])=>skin(F,a,b,BT,FL(4),{tw:1.2,th:1.0,cols:BURNTB,mt:m.any,top:s=>FL(2)+Math.abs(Math.sin(s*.6))*8}));
  { const G=[]; for(let x=X0+3;x<X1-2;x+=5.2) for(let z=Z0+3;z<Z1-2;z+=5.2){ if(!inside(x,z)) continue; const h=FL(2)+R()*FL(3); G.push([bg([x,0,z],[x+J(1.2),h,z+J(1.2)],.22,.22,4),shade(pick(BURNT),.2)]); if(R()<.5) G.push([bg([x,h-1,z],[x+3+R()*2,h-3-R()*6,z+J(2)],.16,.16,4),shade(BURNT[1],.2)]); } mesh(G); }
  turret(FL(8),{burnt:1,top:i=>FL(8)-i*1.3}); trim(face('x',X1),-14,-10,BT-.4,.5);
  // the pavilion roof has dropped onto the burnt turret, jade tiles everywhere
  ringroof(H,C,{...RF.low,ri:.3,y:FL(8)-.4,h:3.6,mode:'broken',keep:.5}); lift(H,()=>C.tilefall(X0+1,X1-1,Z0+1,KZ,80,C.JADE_TILE,3)); lift(H,()=>C.tilefall(-KX,KX,KZ,Z1-1,30,C.JADE_TILE,1.5)); C.vsign(face('x',X1),-3.6,9.6,'大楼',{size:1.7,bg:[84,32,26],q:[164,136,80]});
  lift(H,()=>rubble(X0,X1,Z0,KZ,4.4,220,{ember:.08})); lift(H,()=>rubble(-KX,KX,KZ,Z1,3,80,{ember:.06})); flush();
},

// 2: heap of brick and terracotta, the turret stump and a corner of the base standing
destroyed2(H){
  const {m,bx,face,broken,rubble,scorch,bg,shade,pick,mesh,R,J,PI}=H; const {turret,C}=kit(H);
  scorch(X0-.4,X1+.4,Z0-.4,Z1+.4); bx(X0-.4,X1+.4,0,.3,Z0-.4,Z1+.4,m.rub);
  lift(H,()=>rubble(X0,X1,Z0,Z1,8.6,560,{cols:[...BURNTB,[150,140,124],[196,186,164],[120,80,60]]}));
  turret(11,{burnt:1,top:i=>11.4-i*.9});
  broken(face('z',Z0+.4),X0,X1,s=>4+Math.max(0,-s)*.3,{cols:BURNTB}); broken(face('x',X0+.4),Z0,Z1,s=>5.8-Math.abs(s)*.2,{cols:BURNTB});
  lift(H,()=>C.tilefall(X0+2,X1-2,Z0+2,Z1-2,130,C.JADE_TILE,4.5));
}});
}
