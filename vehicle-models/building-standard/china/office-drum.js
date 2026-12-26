// Chinese round office tower (cn-office-drum), 3 × 3 tiles: the same plan as `office-drum`. Kept: one round glass tower standing on a
// square two-storey base with a planted terrace, slab edges ringing every floor, the open ring at the top round the roof plant,
// and the square lift core rising behind it with the mast. Chinese: the tower is the round hall and the round earth house made
// modern. Three round tiled eaves step up its height, red columns run up the glass, the base is ochre rammed-earth panels with red
// lattice windows under a tiled eave, the core carries a small hip roof, a gate frame stands at each street door.
{
// ---------- shared by every state (metres) ----------
const C0=.4, R0=13.0, NS=56;                                    // drum centre (x=z=C0), radius, facade segments
const PX0=-17, PX1=17, PZ0=-17, PZ1=17, PY=9.4;                 // square stone base, two tall storeys
const LY=PY, FL=3.9, NFL=7, DE=LY+NFL*FL, CRN=DE+6.2;           // drum: first floor on the base, storey, floors, roof, crown
const KX0=-8.8, KX1=-2.8, KZ0=-8.8, KZ1=-2.8, KY=DE+12.6;       // lift core inside the back of the drum
const DT=Math.PI/4;                                             // direction of the street corner (+x,+z)
const GRAN=[[198,164,116],[186,152,105],[208,175,128],[177,144,99],[192,158,111]];
const WHITE=[[232,222,198],[223,212,187],[240,231,210],[216,205,180]], FIN=[[128,36,29],[114,31,26],[140,42,33]];
const CONC=[[178,176,170],[168,166,160],[188,186,180]], CORE=[[222,208,178],[212,198,167],[231,218,190]], DK=[44,48,52], LT=[255,226,160], MULL=[[58,64,68],[50,56,60]];
const SED=[[92,120,62],[104,132,70],[82,108,56]], PAV=[[164,162,156],[154,152,146],[172,170,164]];
const SOOT=[[62,60,58],[50,48,46],[74,70,66],[42,40,38]], PRIM=[[168,84,52],[154,74,46],[180,94,60]];
const TR=6;                                                     // outward reach of the top eave ring, eave to rim
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREY_TILE}; return {
  base:{x0:PX0,x1:PX1,z0:PZ0,z1:PZ1,y:PY-1.2,h:1.3,run:1.2,over:1.0,lift:.9,flare:.2,kind:'skirt',...g},
  low:{cx:C0,cz:C0,r:R0+1.75,ri:R0-.1,rw:R0,y:yOf(3)+.1,h:.95,...g}, mid:{cx:C0,cz:C0,r:R0+1.75,ri:R0-.1,rw:R0,y:yOf(5)+.1,h:.95,...g},
  top:{cx:C0,cz:C0,r:R0+2.1,ri:R0-2.6,rw:R0,y:DE-.1,h:3.3,band:1,...g},
  core:{x0:KX0,x1:KX1,z0:KZ0,z1:KZ1,y:KY,h:3.2,over:1.15,lift:.8,tw:.8,th:.85,kind:'hip',...g}}; };
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const P=(r,t)=>[C0+Math.sin(t)*r,C0+Math.cos(t)*r];
const inPod=(x,z,o=0)=>x>PX0-o&&x<PX1+o&&z>PZ0-o&&z<PZ1+o, inDrum=(x,z,o=0)=>Math.hypot(x-C0,z-C0)<R0+o;
const yOf=f=>f<=1?LY:LY+(f-1)*FL;                                // floor level of storey f (1 = first drum floor, on the base)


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

function kit(H){
  const C=CN(H), RF=roofs(C);
  const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,R,THREE,glaze,PI}=H;
  const L=[],Q=[],W=[];
  // a box hugging the ring at angle t: width = chord of dt at radius r, depth from r+d0 to r+d1
  const rbox=(A,r,t,dt,y0,y1,d0,d1,q,wk=1)=>{ const w=2*(r+d0)*Math.sin(Math.abs(dt)/2)*wk, [x,z]=P(r+(d0+d1)/2,t); A.push([at(GEO(Math.max(.05,w),y1-y0,d1-d0),x,(y0+y1)/2,z,0,t,0),q]); };
  // stack-bonded panels on a flat face
  const grid=(F,s0,s1,y0,y1,{pw=1.4,ph=1.4,cols=GRAN,d0=.03,d1=.16,gap=.07,holes=[],v=.06,mt=m.any}={})=>{ const out=[],rows=Math.max(1,Math.round((y1-y0)/ph)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.1); }
      for(const [a,b] of iv){ const n=Math.max(1,Math.round((b-a)/pw)),w=(b-a)/n; for(let i=0;i<n;i++) F.bb(out,a+i*w+gap/2,a+(i+1)*w-gap/2,c+gap/2,d-gap/2,d0,d1+(R()-.5)*.02,shade(pick(cols),v)); } }
    if(out.length) mesh(out,mt); };
  const curtain=(F,s0,s1,y0,y1,{pw=1.4,ny=2,warm=.1,cap=.18}={})=>{ const nx=Math.max(1,Math.round((s1-s0)/pw)); glaze(F,s0,s1,y0,y1,nx,ny,{warm,fr:0,d:.1}); const M=[]; for(let i=0;i<=nx;i++){ const s=s0+(s1-s0)*i/nx; F.bb(M,s-.07,s+.07,y0,y1,.1,.1+cap,MULL[i%2]); } mesh(M,m.beam); };
  // drum glass for storeys f0..f1-1 on the arc t0..t1, skip(t) leaves a segment out
  const drumGlass=(f0,f1,{t0=0,t1=2*PI,warm=.1,skip=null,fins=1,edges=1}={})=>{ const B=[],G=[],E=[],Fi=[],n=Math.round(NS*(t1-t0)/(2*PI)),dt=(t1-t0)/n;
    for(let f=f0;f<f1;f++){ const y0=yOf(f),y1=yOf(f+1),gy0=y0+.75,gy1=y1-.25; for(let i=0;i<n;i++){ const t=t0+(i+.5)*dt; if(skip&&skip(t,f)) continue;
        rbox(B,R0,t,dt,y0,y1,-.15,0,[14,16,18]); const rows=2; for(let j=0;j<rows;j++) rbox(G,R0,t,dt,gy0+(gy1-gy0)*j/rows+.06,gy0+(gy1-gy0)*(j+1)/rows-.06,0,.06,shade(pick(R()<warm?H.WARM:H.GLASS),.35),.9);
        if(edges) rbox(E,R0,t,dt,y0-.2,y0+.75,0,.22,shade(pick(WHITE),.05),.985); if(fins&&i%2===0) fin(Fi,t0+i*dt,y0,y1); else { const [x,z]=P(R0+.12,t0+i*dt); Fi.push([at(GEO(.12,gy1-gy0,.2),x,(gy0+gy1)/2,z,0,t0+i*dt,0),MULL[0]]); } } }
    mesh(B); mesh(G,m.pane); if(E.length) mesh(E); if(Fi.length) mesh(Fi); };
  // fins as thin boxes: width .16 along the tangent; rbox with tiny dt gives near-zero width, so use this
  const fin=(A,t,y0,y1,d0=.05,d1=.62,q=FIN[0])=>{ const [x,z]=P(R0+(d0+d1)/2,t); A.push([at(GEO(.42,y1-y0,d1-d0),x,(y0+y1)/2,z,0,t,0),shade(q,.04)]); };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.3,s+.3,y,y+.26,0,.7,DK); F.bb(Q,s-.24,s+.24,y-.12,y,.1,.64,LT); };
  const rail=(pts,y,q=[176,184,188])=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.6)); [.55,1.1].forEach(h=>L.push([bg([a[0],y+h,a[1]],[b[0],y+h,b[1]],.05,.05,4),q])); for(let k=0;k<=n;k++){ const x=a[0]+(b[0]-a[0])*k/n,z=a[1]+(b[1]-a[1])*k/n; L.push([bg([x,y,z],[x,y+1.1,z],.05,.05,4),q]); } } };
  // tiled flat surface, optionally skipping a test
  const tiles=(x0,x1,z0,z1,y,cols,t=1.3,skip=null,mt=m.any)=>{ const C=[]; for(let x=x0;x<x1-.05;x+=t) for(let z=z0;z<z1-.05;z+=t){ const cx=Math.min(x1,x+t),cz=Math.min(z1,z+t); if(skip&&skip((x+cx)/2,(z+cz)/2)) continue; bb(C,x+.03,cx-.03,y,y+.1,z+.03,cz-.03,shade(pick(cols),.08)); } if(C.length) mesh(C,mt); };
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(W.length) mesh(W.splice(0)); };
  return {C,RF,rbox,grid,curtain,drumGlass,fin,lampAt,rail,tiles,flush,L,Q,W};
}

// ---------- masses ----------
// podium: dark granite, a glazed ground storey behind granite piers, punched windows above, roof terrace round the drum
function podium(H,K,{roof=1,clad=[0,1,2,3],team=1}={}){ const {m,face,bx,bb,mesh,shade,pick,trim,pdoor,add,cy}=H, {grid,curtain,lampAt,rail,tiles,L,Q,C,RF}=K;
  bx(PX0,PX1,0,PY,PZ0,PZ1,m.black);
  const faces=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]];
  faces.forEach(([F,a,b],k)=>{ if(!clad.includes(k)){ grid(F,a,b,0,PY,{pw:2.3,ph:1.5,cols:CONC,d1:.1}); return; }
    const n=7,w=(b-a)/n, holes=[], door=k<2?3:-1;
    for(let i=0;i<n;i++){ const s=a+(i+.5)*w; if(i===door){ holes.push([s-1.9,s+1.9,.1,PY-2.5]); C.reddoors(F,s,3.0,3.4); C.latwin(F,s-1.7,s+1.7,4.1,PY-2.7,{nx:4,ny:1,warm:.6}); continue; } const sg=F.bar&&k>1; holes.push([s-1.35,s+1.35,.9,3.7],[s-1.35,s+1.35,4.9,PY-2.0]); (sg?curtain:C.latwin)(F,s-1.35,s+1.35,.9,3.7,sg?{pw:.75,ny:2,warm:.2}:{nx:3,ny:2,warm:.3}); (sg?curtain:C.latwin)(F,s-1.35,s+1.35,4.9,PY-2.0,sg?{pw:.75,ny:2,warm:.1}:{nx:3,ny:2,warm:.18}); }
    grid(F,a,b,0,PY,{pw:w/3,ph:PY/6,holes,d1:.18}); for(let i=0;i<=n;i++){ const s=a+i*w; F.bb(L,s-.34,s+.34,0,PY-1.3,0,.36,shade(pick(GRAN),.04)); F.bb(L,s-.5,s+.5,0,1.0,0,.46,[132,128,122]); }
    F.bb(L,a,b,4.2,4.5,0,.3,WHITE[1]); F.bb(L,a,b,0,.35,0,.5,shade(GRAN[3],.04));
    if(door>=0){ const s=a+(door+.5)*w; C.paifang(F,s-2.7,s+2.7,4.7,{d:1.0,text:k?'大厦':'',cols:C.GREY_TILE,over:.6,r:.32}); F.bb(L,s-2.8,s+2.8,0,.12,0,1.7,[176,174,168]); C.lanterns(F,[s-3.5,s+3.5],4.0,{r:.42,d:.8}); } });
  // base roof: a terrace round the drum's foot: pavers, a sedum ring, planters, rail
  bx(PX0,PX1,PY,PY+.1,PZ0,PZ1,m.black);
  if(roof!==0) C.tileroof({...RF.base,deck:0}); else C.roofframe({...RF.base,deck:0});
  if(roof){ const ring=(x,z)=>{ const d=Math.hypot(x-C0,z-C0); return d>R0+1.4&&d<R0+3.2; };
    tiles(PX0+1.3,PX1-1.3,PZ0+1.3,PZ1-1.3,PY+.1,PAV,1.3,(x,z)=>inDrum(x,z,.2)||ring(x,z)); tiles(PX0+1.3,PX1-1.3,PZ0+1.3,PZ1-1.3,PY+.14,SED,1.1,(x,z)=>!ring(x,z));
    { const B=[],T=[]; [[12.8,15.3,12.8,15.3],[12.8,15.3,-15.3,-12.8],[-15.3,-12.8,12.8,15.3]].forEach(([a,b,c,d])=>{ bb(T,a,b,PY+.1,PY+.9,c,d,shade([124,122,118],.1)); H.bush(B,(a+b)/2,PY+.9,(c+d)/2,(b-a)*.8,.7,(d-c)*.8,14); }); mesh(T); add(H.merge(B),m.leaf); }
    H.unit(-13.9,PY+.1,-13.9,2.6,1.3,2.6,2); }
  pdoor(flip(face('x',PX0)),-4,[60,66,70]); pdoor(flip(face('z',PZ0)),6,[60,66,70]);
}
// the drum: lobby, glazed storeys with slab edges and fins, roof deck, open fin crown. floors: storeys built; glassTo: storeys glazed
function drum(H,K,{floors=NFL+1,glassTo=NFL+1,skip=null,crown=1,team=1,roof=1,rings=2,coreTo=null}={}){ const {m,add,cy,bb,mesh,shade,pick,at,GEO,PI,bg}=H, {rbox,drumGlass,fin,tiles,L,Q,C,RF}=K;
  const top=yOf(floors), ct=coreTo??top; add(cy(R0-.15,R0-.15,ct-LY,NS),m.black,C0,(ct+LY)/2,C0); if(ct<top){ const a=Math.acos(-.25); add(new H.THREE.CylinderGeometry(R0-.15,R0-.15,top-ct,NS,1,false,DT+a,2*PI-2*a),m.black,C0,(top+ct)/2,C0); }
  add(cy(R0+.35,R0+.35,.35,NS),m.slab,C0,LY+.18,C0);
  drumGlass(1,Math.min(glassTo,floors),{skip:skip?(t,f)=>skip(t,f):null,warm:.08});
  if(rings) [[RF.low,3],[RF.mid,5]].forEach(([o,f])=>{ if(glassTo>f&&rings>=(f===5?2:1)) ringroof(H,C,o); });
  if(floors>=NFL+1&&roof){ add(cy(R0+.3,R0+.3,.5,NS),m.slab,C0,DE+.05,C0); const E=[]; for(let i=0;i<NS;i++){ const t=(i+.5)/NS*2*PI; K.rbox(E,R0,t,2*PI/NS,DE-.25,DE+.25,0,.3,shade(pick(WHITE),.05),.985); } mesh(E);
    tiles(C0-R0+1,C0+R0-1,C0-R0+1,C0+R0-1,DE+.3,[[132,132,128],[122,122,118],[140,140,134]],1.3,(x,z)=>!inDrum(x,z,-3.4));
    H.unit(C0+3.4,DE+.4,C0-5,3.2,1.5,3.6,2); H.unit(C0-5.2,DE+.4,C0+3.4,2.6,1.3,3,2); C.solarheater(C0+3.6,DE+.4,C0+2.4,{n:3,w:2.2});
  }
  // the crown: a deep ring of tiles round the open roof, with a low wall inside it that hides the plant
  if(crown&&floors>=NFL+1){ ringroof(H,C,RF.top); const A=[], y=RF.top.y+RF.top.h, r=RF.top.ri; for(let i=0;i<32;i++){ const t=(i+.5)/32*2*PI; rbox(A,r-.35,t,2*PI/32,DE+.2,y+.05,0,.3,shade(pick(CORE),.08),.97); } mesh(A); }
}
// lift core: board-marked concrete panels, slot windows, plant room, team band, mast
function core(H,K,{top=KY,clad=1,finished=1}={}){ const {m,face,bx,bb,mesh,add,bg,glaze,trim,THREE,shade,pick}=H, {grid,L,C,RF}=K;
  bx(KX0,KX1,0,top,KZ0,KZ1,m.black);
  [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b],k)=>{ const c=(a+b)/2, slot=[[c-.5,c+.5,PY+1,top-4]]; grid(F,a,b,0,top,{pw:2,ph:1.4,cols:clad?CORE:CONC,holes:clad?slot:[],d1:.14}); if(clad) glaze(F,c-.5,c+.5,PY+1,top-4,1,Math.round((top-4-PY-1)/1.9),{warm:.3,fr:0}); });
  if(finished){ if(finished===1){ C.tileroof(RF.core); const y=top+RF.core.h, x=(KX0+KX1)/2, z=(KZ0+KZ1)/2; add(bg([x,y,z],[x,top+6.6,z],.12,.06,6),m.yel); } else C.roofframe({...RF.core,part:.4});
    [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1]].forEach(([F,a,b])=>{ C.painted(L,F,a,b,top-1.5,top-.7,0,.3); C.vsign(F,(a+b)/2,top-2.6,'中心',{size:2.5}); }); }
}

// ---------- construction and ruin parts ----------
// a round floor slab in segments: concrete edge ring and inner pieces, with an optional ragged test
function ringSlab(H,K,y,{r=R0-.1,cols=CONC,skip=null,edge=WHITE}={}){ const {mesh,shade,pick,at,GEO,PI}=H, A=[], n=NS; for(let i=0;i<n;i++){ const t=(i+.5)/n*2*PI; if(skip&&skip(t,y)) continue; K.rbox(A,0,t,2*PI/n,y-.3,y,r*.55,r,shade(pick(cols),.08),1); K.rbox(A,0,t,2*PI/n,y-.35,y+.02,r-.2,r+.15,shade(pick(edge),.05),1); }
  for(let i=0;i<10;i++){ const t=(i+.5)/10*2*PI; if(skip&&skip(t,y)) continue; K.rbox(A,0,t,2*PI/10,y-.3,y,.5,r*.56,shade(pick(cols),.08),1.06); } mesh(A); }
// perimeter columns of the drum between two levels
function ringCols(H,K,y0,y1,{n=24,cols=PRIM,skip=null,r=R0-.6}={}){ const {mesh,shade,pick,at,GEO,PI}=H, A=[]; for(let i=0;i<n;i++){ const t=i/n*2*PI; if(skip&&skip(t)) continue; const [x,z]=P(r,t); A.push([at(GEO(.45,y1-y0,.45),x,(y0+y1)/2,z,0,t,0),shade(pick(cols),.1)]); } mesh(A); }
function frameBox(H,x0,x1,z0,z1,y0,y1,floors,{step=4.6,upto=floors,decks=upto,cols=PRIM,skip=null}={}){ const {bb,mesh,shade,pick}=H, F=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step)),e=(y1-y0)/floors,top=y0+e*upto,c=()=>shade(pick(cols),.15);
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz; if((i%nx&&j%nz&&(i+j)%2)||(skip&&skip(x,z))) continue; bb(F,x-.22,x+.22,y0,top,z-.22,z+.22,c()); }
  for(let f=1;f<=upto;f++){ const y=y0+f*e; [z0,z1].forEach(z=>bb(F,x0,x1,y-.45,y,z-.18,z+.18,c())); [x0,x1].forEach(x=>bb(F,x-.18,x+.18,y-.45,y,z0,z1,c())); for(let i=1;i<nx;i++){ const x=x0+(x1-x0)*i/nx; bb(F,x-.14,x+.14,y-.4,y-.05,z0,z1,c()); }
    if(f<=decks){ const D=[]; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++){ const a=x0+(x1-x0)*i/nx,b=x0+(x1-x0)*(i+1)/nx,c2=z0+(z1-z0)*j/nz,d=z0+(z1-z0)*(j+1)/nz; if(skip&&skip((a+b)/2,(c2+d)/2)) continue; bb(D,a+.2,b,y-.05,y+.15,c2+.2,d,shade([176,174,168],.08)); } mesh(D); } }
  mesh(F,H.m.beam); }
function crane(H,X,Z,top,front,back,hx,hy,load){ const {bb,bg,mesh,add,cy,m}=H, C=[],Yq=[222,160,38]; H.lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[X-back,top+1,Z],[X+front,top+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
  bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,top-.8,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
  [[X+front-2,top+1.6],[X-back+.6,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
  C.push([bg([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
const crates=(H,A,x,z,n=2)=>{ for(let i=0;i<n;i++){ H.bb(A,x-1.1,x+1.1,0,.2,z-.9+i*2,z+.9+i*2,[150,120,80]); H.bb(A,x-1,x+1,.2,2.2,z-.75+i*2,z+.75+i*2,H.shade([176,140,92],.15)); H.bb(A,x-1.05,x+1.05,1.2,1.4,z-.8+i*2,z+.8+i*2,[120,96,64]); } };
const slabs=H=>{ const {bx,add,cy,m}=H; bx(PX0,PX1,0,.45,PZ0,PZ1,m.slab); add(cy(R0+.4,R0+.4,.45,NS),m.slab,C0,.225,C0); };
// burnt glazed storeys of the drum up to height hf(t): charred fins and slab edges, black voids
function drumBurnt(H,K,hf){ const {mesh,shade,pick,PI,at,GEO,add,cy,m}=H, A=[]; for(let f=1;f<=NFL;f++){ const y=yOf(f); ringSlab(H,K,y,{cols:SOOT,edge:[[110,106,100],[88,84,80],[124,118,110]],skip:(t,yy)=>yy>hf(t)-.3||(H.R()<.1&&f>2)}); }
  ringCols(H,K,.2,LY,{n:24,cols:SOOT}); for(let f=1;f<NFL;f++){ const y=yOf(f); ringCols(H,K,y,y+FL,{n:24,cols:SOOT,skip:t=>y+FL>hf(t)-.2||H.R()<.2}); }
  for(let i=0;i<NS;i+=2){ const t=i/NS*2*PI, h=hf(t); if(H.R()>.4) K.fin(A,t,LY,Math.max(LY+1,h-1-H.R()*7),.05,.9,shade(pick(SOOT),.2)); } mesh(A);
  const hm=Math.min(...Array.from({length:12},(_,i)=>hf(i/12*2*PI))); add(cy(R0-2.2,R0-2.2,hm-3,24),m.dark,C0,(hm-3)/2,C0); }

registerBuilding({ id:'cn-office-drum', name:'Round Tower Office', role:'Round office tower with stepped eaves on a square base · 3 × 3 tiles', dist:126, ty:19, seed:311,

build(H){
  const K=kit(H); podium(H,K); core(H,K); drum(H,K); K.flush();
},
// 1: rafts poured, the core's first lift in its formwork, first ring of drum columns, podium columns, panels on site
build1(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,bg,YEL}=H, K=kit(H), A=[];
  slabs(H);
  bx(KX0,KX1,.45,5.4,KZ0,KZ1,m.slab); { const F=[]; [[KX0-.3,KX1+.3,KZ0-.3,KZ0+.1],[KX0-.3,KX1+.3,KZ1-.1,KZ1+.3],[KX0-.3,KX0+.1,KZ0,KZ1],[KX1-.1,KX1+.3,KZ0,KZ1]].forEach(q=>{ const lx=q[1]-q[0]>q[3]-q[2],n=Math.round(Math.max(q[1]-q[0],q[3]-q[2])/1.2); for(let i=0;i<n;i++){ const t0=i/n,t1=(i+1)/n-.02; lx?bb(F,q[0]+(q[1]-q[0])*t0,q[0]+(q[1]-q[0])*t1,5.4,6.8,q[2],q[3],shade([196,150,92],.15)):bb(F,q[0],q[1],5.4,6.8,q[2]+(q[3]-q[2])*t0,q[2]+(q[3]-q[2])*t1,shade([196,150,92],.15)); } }); bb(F,KX0-.5,KX1+.5,6.8,7.0,KZ0-.5,KZ1+.5,YEL); mesh(F); }
  frameBox(H,PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.45,PY,2,{upto:1,decks:1,step:4.8});
  crates(H,A,-6,13,1); crates(H,A,13.5,-6,2); for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(A,-14+i*1.8,-12.4+i*1.8,0,1.2,13+j*1.8,14.6+j*1.8,shade(pick(GRAN),.1)); { for(let i=0;i<6;i++) bb(A,12+i*.05,17,(i>>1)*.42,(i>>1)*.42+.4,-14+(i%2)*.7,-13.55+(i%2)*.7,shade(pick(PRIM),.2)); }
  [[PX0,PZ1+.4],[PX1+.4,PZ0],[C0+R0*.75,C0+R0*.75]].forEach(([x,z])=>bb(A,x-.12,x+.12,0,1.4,z-.12,z+.12,YEL)); mesh(A);
  siteboard(15.6,-11,0); K.flush();
},
// 2: the core cast to height in its climbing form, the drum's floors stacked to the eighth, the podium framed, a tower crane
build2(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), A=[];
  slabs(H);
  core(H,K,{top:KY-3.4,clad:0,finished:0}); { const F=[],t=KY-3.4,Yq=[222,160,38]; bb(F,KX0-.7,KX1+.7,t,t+.3,KZ0-.7,KZ1+.7,Yq); for(let x=KX0-.6;x<=KX1+.6;x+=1.4) [KZ0-.6,KZ1+.6].forEach(z=>bb(F,x-.05,x+.05,t,t+1.2,z-.05,z+.05,Yq)); [KZ0-.6,KZ1+.6].forEach(z=>bb(F,KX0-.7,KX1+.7,t+1.1,t+1.2,z-.05,z+.05,Yq)); mesh(F); }
  const fTop=5; ringCols(H,K,LY,yOf(fTop),{n:24}); for(let f=1;f<=fTop;f++) ringSlab(H,K,yOf(f),{edge:CONC}); ringCols(H,K,yOf(fTop),yOf(fTop)+2.2,{n:24,skip:t=>Math.cos(t-DT)>.3});
  frameBox(H,PX0+.3,PX1-.3,PZ0+.3,PZ1-.3,.45,PY,2,{step:4.8}); scaffold(face('z',PZ1),PX0+.3,PX1-.3,PY-1.2,.5);
  podium(H,K,{roof:0,clad:[2,3],team:0}); [K.RF.low].forEach(o=>ringroof(H,K.C,{...o,mode:'frame'}));
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+3,yOf(fTop)+2,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); });
  crates(H,A,13.8,-7,2); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// 3: glass hung to the seventh floor and on the shaded side to the top, the street side's last storeys open, no crown yet
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold,PI}=H, K=kit(H), A=[];
  podium(H,K,{clad:[0,2,3]}); core(H,K,{finished:2});
  drum(H,K,{skip:(t,f)=>f>=5&&Math.cos(t-DT)>-.25,crown:0,roof:0,rings:1,coreTo:yOf(5)}); ringroof(H,K.C,{...K.RF.mid,mode:'frame',part:.4}); ringroof(H,K.C,{...K.RF.top,mode:'frame',part:.35});
  for(let f=5;f<=NFL;f++) ringSlab(H,K,yOf(f+1),{skip:t=>Math.cos(t-DT)<=-.25,edge:CONC}); ringCols(H,K,yOf(5),yOf(NFL+1),{n:24,skip:t=>Math.cos(t-DT)<=-.25}); bx(C0-R0+.6,C0+R0-.6,yOf(NFL+1)-.3,yOf(NFL+1),C0-2,C0+2,m.slab);
  crane(H,-14.2,14.4,yOf(NFL+1)+10,20,4,C0+4,yOf(NFL+1)+1.5,(C,hx,hy,Z)=>{ for(let i=0;i<5;i++) bb(C,hx-1.4,hx+1.4,hy-.4+i*.24,hy-.18+i*.24,Z-1.1,Z+1.1,shade(pick(H.GLASS),.2)); });
  crates(H,A,13.8,-7,1); mesh(A); siteboard(15.6,-11,0); K.flush();
},
// destroyed 1: the drum burnt out, glass gone, its upper storeys collapsed on the street side; the core stands
destroyed1(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,trim,PI}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  drumBurnt(H,K,t=>DE-14-10*Math.cos(t-DT)+Math.sin(t*5)*1.5);
  bx(KX0+.3,KX1-.3,0,KY-14,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1],[flip(face('x',KX0)),KZ0,KZ1],[flip(face('z',KZ0)),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>KY-11-Math.abs(s-(a+b)/2)*1.2,{w:1.4,cols:[[150,146,140],[120,116,110],[96,92,88]]})); trim(face('x',KX1),KZ0+.6,KZ1-1.6,KY-17,.3);
  const pf=[[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]]; bx(PX0+.5,PX1-.5,0,1.4,PZ0+.5,PZ1-.5,m.dark);
  pf.forEach(([F,a,b])=>broken(F,a,b,s=>PY-2-Math.abs(Math.sin(s*.35))*4,{w:1.4,cols:[[122,102,76],[96,80,62],[76,66,54]]}));
  // torn rings of tile still cling to the lower floors, the rest lies on the base
  ringroof(H,K.C,{...K.RF.low,mode:'broken',keep:.5}); K.C.brokenroof({...K.RF.base,y:PY-2.6,x1:2,z0:2,sag:.4,keep:.5,drop:5}); K.C.tilefall(PX0+1,PX1-.5,PZ0+1,PZ1-.5,120,K.C.GREY_TILE,2.2);
  rubble(C0-R0,C0+R0+2,C0-R0,C0+R0+2,4,180,{ember:.1}); rubble(PX0,PX1,PZ0,PZ1,3,150,{ember:.06}); K.flush();
},
// destroyed 2: a low ring of stacked slabs, the core's stump, rubble
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken}=H, K=kit(H);
  scorch(PX0,PX1,PZ0,PZ1);
  [7.6,7.92].forEach((y,f)=>ringSlab(H,K,y,{cols:SOOT,edge:[[96,92,88],[80,76,72]],skip:t=>H.R()<.25||Math.cos(t-DT)>.6-f*.5}));
  ringCols(H,K,.2,7.4,{n:24,cols:SOOT,skip:t=>H.R()<.4||Math.cos(t-DT)>.6});
  bx(KX0+.3,KX1-.3,0,6,KZ0+.3,KZ1-.3,m.dark); [[face('x',KX1),KZ0,KZ1],[face('z',KZ1),KX0,KX1]].forEach(([F,a,b])=>broken(F,a,b,s=>9-Math.abs(s-(a+b)/2)*.8,{w:1.4,cols:[[150,146,140],[120,116,110],[96,92,88]]}));
  [[face('z',PZ1),PX0,PX1],[face('x',PX1),PZ0,PZ1],[flip(face('x',PX0)),PZ0,PZ1],[flip(face('z',PZ0)),PX0,PX1]].forEach(([F,a,b])=>broken(F,a,b,s=>2.5+Math.max(0,Math.sin(s*.45))*3,{w:1.4,cols:[[122,102,76],[96,80,62],[76,66,54]]}));
  K.C.tilefall(PX0+1,PX1-1,PZ0+1,PZ1-1,120,K.C.GREY_TILE,3);
  rubble(C0-R0,C0+R0,C0-R0,C0+R0,5,260); rubble(PX0,PX1,PZ0,PZ1,4,230); K.flush();
},
}); }
