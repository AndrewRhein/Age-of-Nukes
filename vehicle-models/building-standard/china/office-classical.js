// Chinese bank headquarters (cn-office-classical), 3 × 3 tiles: the same plan as `office-classical`. Kept: banking hall in front with
// a six-column portico on a granite stair, a round roof on a drum behind it, the tall stone office tower with its square clock
// turret on top. Chinese: the 1950s national style of the big state banks and ministries. Grey-green glazed roofs with upturned
// corners on the tower, the clock turret, the hall and the portico, a round hall roof with a gourd finial in place of the dome,
// red window lattice in cream stone, a painted beam over the columns with the 银行 (bank) board, guardian lions on the stair.
{
// ---------- shared by every state (metres) ----------
const QX0=-17, QX1=-2.5, QZ0=-11, QZ1=11, QB=8.4, SF=4, NF=7, QE=QB+NF*SF, QC=QE+1.8, QI=1.9, QM=QC+5.4;   // tower: base, floors, cornice, mansard
const UX=(QX0+QX1)/2, UZ=0, UH=3.1, UD=QM+6.2, UR=3.3;                                                  // cupola: centre, half size, drum top, dome radius
const HX0=-2.5, HX1=11, HZ0=-13.5, HZ1=13.5, HP=2.4, HE=15.4, HC=18.4, HA=19.4;                         // banking hall: plinth, entablature, cornice, attic
const PX=15.4, CXc=14.0, CR=.74, CZ=[-9.5,-5.7,-1.9,1.9,5.7,9.5], PK=HC+3.9, PW=10.9, SN=8, SR=HP/SN, SRun=.37; // portico, columns, pediment peak, stair
const DX=3.6, DR=6.4, DY=HA;                                                                            // hall dome
const LIME=[[232,220,194],[224,211,184],[240,229,206],[215,202,175],[229,216,190]];
const GRAN=[[150,146,140],[138,134,130],[160,156,150],[128,126,122]];
const BRZ=[[124,34,27],[104,29,24],[136,42,32]], GOLD=[218,176,80], LT=[255,226,160], DK=[46,48,50];
const COPR=[[88,112,94],[78,100,84],[100,124,104],[70,92,78],[94,116,102]];
// every tiled roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN_TILE}; return {
  tower:{x0:QX0,x1:QX1,z0:QZ0,z1:QZ1,y:QE+1.0,h:QM-QE-1.0,run:3.1,over:1.15,lift:1.3,flare:.25,kind:'skirt',brackets:1,...g},
  clock:{x0:UX-UH,x1:UX+UH,z0:-UH,z1:UH,y:UD,h:1.2,run:1.0,over:.95,lift:.7,tw:.8,th:.8,kind:'skirt',...g},
  top:{x0:UX-2.1,x1:UX+2.1,z0:-2.1,z1:2.1,y:UD+3.1,h:3.4,over:1.15,lift:.8,tw:.75,th:.8,kind:'hip',...g},
  hall:{x0:HX0,x1:HX1,z0:HZ0,z1:HZ1,y:HC-.2,h:1.2,run:1.4,over:.85,lift:.9,flare:.2,kind:'skirt',...g},
  porch:{x0:9.4,x1:PX-.2,z0:-PW,z1:PW,y:HC,h:3.5,over:1.1,lift:1.1,tw:.95,th:1,kind:'hipgable',ax:'z',brackets:1,...g},
  round:{cx:DX,cz:0,r:DR+1.15,rw:DR,y:DY+2.3,h:4.9,...g}}; };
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

const SOOT=[[96,92,88],[78,74,70],[112,106,100],[64,60,58]], SOOTL=[[150,140,126],[128,120,108],[110,104,96]];
const flip=F=>({ax:F.ax,p:F.p,bb:(L,a,b,c,d,e,f,q)=>F.bb(L,a,b,c,d,-f,-e,q),bx:(a,b,c,d,e,f,mt)=>F.bx(a,b,c,d,-f,-e,mt),bar:F.bar});
const TOWERF=H=>[[H.face('z',QZ1),QX0,QX1],[H.face('x',QX1),QZ0,QZ1],[flip(H.face('x',QX0)),QZ0,QZ1],[flip(H.face('z',QZ0)),QX0,QX1]];
const bays=(s0,s1,n)=>Array.from({length:n},(_,i)=>s0+(s1-s0)*(i+.5)/n);
const pedTop=z=>HC+(PK-HC)*Math.max(0,1-Math.abs(z)/PW);

function kit(H){
  const {m,face,bb,bx,mesh,shade,pick,add,cy,bg,at,GEO,R,THREE,glaze,PI}=H;
  const L=[],Q=[],S=[]; // bronze and dark trims, lamps, stone trims: merged by flush()
  const cop=m.W(0xa8f2d4,{t:'corrM',vc:1,gain:1.45}), copS=m.W(0xffffff,{vc:1,amt:.35,gain:1.35});
  // ashlar: running-bond stone courses with thin dark joints, each block its own shade. holes [s0,s1,y0,y1], top(s) caps height
  const stone=(F,s0,s1,y0,y1,{ph=.72,pw=1.45,cols=LIME,holes=[],top=null,d0=.03,d1=.16,gap=.06,v=.07,mt=m.any,var:vd=0}={})=>{ const out=[],rows=Math.max(1,Math.round((y1-y0)/ph)),h=(y1-y0)/rows;
    for(let j=0;j<rows;j++){ const c=y0+j*h,d=c+h; let iv=[[s0,s1]]; for(const [p,q,u,w] of holes){ if(w<=c+.03||u>=d-.03) continue; iv=iv.flatMap(([a,b])=>q<=a||p>=b?[[a,b]]:[[a,Math.max(a,p)],[Math.min(b,q),b]]).filter(([a,b])=>b-a>.08); }
      for(const [a,b] of iv){ let x=a-(j%2)*pw/2; while(x<b){ const p=Math.max(a,x),q=Math.min(b,x+pw); x+=pw; if(q-p<.08) continue; const dd=top?Math.min(d,top((p+q)/2)):d; if(dd-c<.1) continue; F.bb(out,p+gap/2,q-gap/2,c+gap/2,dd-gap/2,d0,d1+(vd?R()*vd:0),shade(pick(cols),v)); } } }
    if(out.length) mesh(out,mt); };
  const rustic=(F,s0,s1,y0,y1,o={})=>stone(F,s0,s1,y0,y1,{ph:1.05,pw:2.1,cols:GRAN,gap:.16,d1:.22,var:.06,...o});
  // a stone band: string course or cornice layer, in short pieces
  const band=(F,s0,s1,y0,y1,d,cols=LIME,pw=1.8)=>{ const n=Math.max(1,Math.round((s1-s0)/pw)),w=(s1-s0)/n; for(let i=0;i<n;i++) F.bb(S,s0+i*w+.02,s0+(i+1)*w-.02,y0,y1,0,d,shade(pick(cols),.05)); };
  // classical cornice: fascia, dentils, corona, cymatium
  const cornice=(F,s0,s1,y,{k=1,dent=1,cols=LIME}={})=>{ band(F,s0-.1*k,s1+.1*k,y,y+.35*k,.35*k,cols); if(dent) for(let s=s0;s<s1;s+=.5) F.bb(S,s,s+.26,y+.35*k,y+.62*k,0,.55*k,shade(cols[0],.04)); band(F,s0-.4*k,s1+.4*k,y+.62*k,y+.95*k,.85*k,cols); band(F,s0-.55*k,s1+.55*k,y+.95*k,y+1.2*k,1.05*k,cols); };
  // bronze-framed window with stone sill, lintel and keystone. returns its hole
  const win=(F,s,y0,w,h,{nx=2,ny=3,warm=.12,key=1,arch=0}={})=>{ glaze(F,s-w/2,s+w/2,y0,y0+h,nx,ny,{warm,fr:0,d:.06}); const B=[]; F.bb(B,s-w/2-.12,s+w/2+.12,y0-.1,y0+h+.1,.02,.1,BRZ[1]); for(let i=1;i<nx;i++) F.bb(B,s-w/2+w*i/nx-.05,s-w/2+w*i/nx+.05,y0,y0+h,.06,.18,BRZ[0]); for(let j=1;j<ny;j++) F.bb(B,s-w/2,s+w/2,y0+h*j/ny-.05,y0+h*j/ny+.05,.06,.18,BRZ[0]); L.push(...B);
    F.bb(S,s-w/2-.3,s+w/2+.3,y0-.32,y0-.08,0,.36,shade(LIME[3],.05)); if(key){ F.bb(S,s-w/2-.25,s+w/2+.25,y0+h+.08,y0+h+.5,0,.2,shade(LIME[0],.05)); F.bb(S,s-.22,s+.22,y0+h,y0+h+.62,0,.3,shade(LIME[2],.05)); } return [s-w/2-.12,s+w/2+.12,y0-.1,y0+h+(key?.5:.1)]; };
  const pilaster=(F,s,y0,y1,w=.9,d=.32)=>{ const n=Math.max(1,Math.round((y1-y0)/.72)),e=(y1-y0)/n; for(let j=0;j<n;j++) F.bb(S,s-w/2,s+w/2,y0+j*e+.03,y0+(j+1)*e-.03,0,d,shade(pick(LIME),.05)); F.bb(S,s-w/2-.15,s+w/2+.15,y0,y0+.45,0,d+.12,LIME[3]); F.bb(S,s-w/2-.18,s+w/2+.18,y1-.5,y1,0,d+.16,LIME[1]); };
  // round column: drums, base, capital
  const column=(x,z,y0,y1,r=CR,cols=LIME)=>{ const C=[],n=Math.round((y1-y0-1.3)/1.5),e=(y1-y0-1.3)/n; for(let j=0;j<n;j++){ const a=y0+.7+j*e, t=1-.12*(j/n); C.push([at(cy(r*t*.97,r*(1-.12*j/n),e-.05,16),x,a+e/2,z),shade(pick(cols),.05)]); for(let k=0;k<8;k++){ const t2=k/8*2*PI; C.push([at(GEO(.06,e-.1,.06),x+Math.sin(t2)*r*t*.98,a+e/2,z+Math.cos(t2)*r*t*.98),shade(cols[3]||cols[0],.05)]); } }
    C.push([at(GEO(r*2.5,.4,r*2.5),x,y0+.2,z),shade(cols[1],.04)],[at(cy(r*1.12,r*1.2,.3,16),x,y0+.55,z),shade(cols[0],.04)],[at(cy(r*1.15,r*.9,.45,16),x,y1-.9,z),shade(cols[2],.04)],[at(GEO(r*2.6,.45,r*2.6),x,y1-.22,z),shade(cols[0],.04)]); mesh(C); };
  const balustrade=(pts,y,{cols=LIME,h=1.2}={})=>{ for(let i=0;i<pts.length-1;i++){ const [a,b]=[pts[i],pts[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.round(l/.42); for(let k=0;k<n;k++){ const t=(k+.5)/n,x=a[0]+(b[0]-a[0])*t,z=a[1]+(b[1]-a[1])*t; S.push([at(cy(.1,.16,h-.4,6),x,y+.2+(h-.4)/2,z),shade(cols[k%2],.05)]); }
    const ang=Math.atan2(b[1]-a[1],b[0]-a[0]); [[y,y+.22,.5],[y+h-.22,y+h,.56]].forEach(([u,v,w])=>{ const g=GEO(l,v-u,w); g.rotateY(-ang); g.translate((a[0]+b[0])/2,(u+v)/2,(a[1]+b[1])/2); S.push([g,shade(cols[2],.04)]); }); } };
  const lampAt=(F,s,y)=>{ F.bb(L,s-.22,s+.22,y-.9,y,.05,.3,BRZ[0]); F.bb(L,s-.35,s+.35,y,y+.12,.0,.6,BRZ[1]); F.bb(Q,s-.25,s+.25,y-.75,y-.05,.3,.75,LT); };
  // copper sheets on a sloped plane (corner o, along u, down-slope v)
  const copper=(o,u,v)=>H.roof(o,u,v,cop,1.35,1.6);
  const flush=()=>{ if(L.length) mesh(L.splice(0)); if(Q.length) mesh(Q.splice(0),m.sign); if(S.length) mesh(S.splice(0)); };
  return {stone,rustic,band,cornice,win,pilaster,column,balustrade,lampAt,copper,cop,copS,flush,L,Q,S};
}

// ---------- the masses ----------
// tower walls: rusticated base with arched-looking doors, limestone floors in bays with windows, string courses. upto: height the stone reaches
function towerWalls(H,K,{upto=QE,floors=NF,team=1,faces=[0,1,2,3],cornice=1}={}){ const {m,bx}=H, {stone,rustic,band,cornice:cor,win,pilaster,lampAt,S}=K;
  bx(QX0,QX1,0,upto,QZ0,QZ1,m.black);
  TOWERF(H).forEach(([F,a,b],k)=>{ if(!faces.includes(k)) return; const n=Math.round((b-a)/2.95), B=bays(a,b,n), hb=[], hu=[];
    // base: two storeys of rusticated granite, tall ground windows, a bronze door on the street faces
    B.forEach((s,i)=>{ if(k<2&&i===Math.floor(n/2)){ hb.push(win(F,s,.5,2.2,5.6,{nx:2,ny:4,warm:.45})); F.bb(K.L,s-1.4,s+1.4,6.1,6.45,0,1.4,BRZ[1]); lampAt(F,s-1.7,4.4); lampAt(F,s+1.7,4.4); } else hb.push(win(F,s,1.4,1.6,4.6,{nx:2,ny:3,warm:.2})); });
    rustic(F,a,b,0,QB-.6,{holes:hb}); band(F,a-.15,b+.15,QB-.6,QB,.42,LIME);
    // upper floors
    const top=Math.min(upto,QE); for(let f=0;f<floors;f++){ const y=QB+f*SF; if(y+SF>top+.1) break; B.forEach(s=>hu.push(win(F,s,y+.9,1.5,2.5,{nx:2,ny:3,warm:.1,key:f%2===0}))); }
    stone(F,a,b,QB,top,{holes:hu}); for(let i=0;i<=n;i+=1){ if(i===0||i===n) pilaster(F,a+(b-a)*i/n+(i?-.45:.45),QB,top,1.0,.36); }
    if(top>=QB+3*SF) band(F,a-.1,b+.1,QB+3*SF-.25,QB+3*SF+.15,.3);
    if(cornice&&upto>=QE){ F.bx(a+.1,b-.1,QE,QE+1.0,-.6,0,m.black); band(F,a,b,QE,QE+1.0,.2,LIME); const Pb=[]; H.CK.painted(Pb,F,a,b,QE-.75,QE-.05,0,.3); H.mesh(Pb); } });
}
// mansard with dormers, a deck on top
function mansard(H,K,{sheets=1}={}){ const C=H.CK, o=roofs(C).tower; H.bx(QX0+.3,QX1-.3,QE,QE+1.0,QZ0+.3,QZ1-.3,H.m.black); if(sheets) C.tileroof(o); else C.roofframe({...o,part:.35,deck:1}); }
// square clock cupola: stone drum, clock faces, copper dome, lantern, gilt finial
function cupola(H,K,{dome=1,stone=1,team=1}={}){ const {m,bx,bb,mesh,add,cy,face,dome:dm,shade,bg}=H, {stone:st,band,pilaster,S,Q,L}=K, x0=UX-UH,x1=UX+UH,z0=UZ-UH,z1=UZ+UH;
  bx(x0,x1,QM,UD,z0,z1,m.black);
  [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b],k)=>{ if(!stone) return; const c=(a+b)/2, yc=QM+3.4; st(F,a,b,QM,UD-.5,{holes:[[c-1.7,c+1.7,yc-1.7,yc+1.7]]}); [a+.5,b-.5].forEach(s=>pilaster(F,s,QM,UD-.5,.9,.4)); band(F,a-.2,b+.2,UD-.5,UD,.5);
    // clock: dark dial ring, pale face with twelve marks, gilt hands
    F.bb(S,c-1.7,c+1.7,yc-1.7,yc+1.7,0,.12,LIME[2]); const C=[]; for(let i=0;i<24;i++){ const t=i/24*2*Math.PI; F.bb(C,c+Math.sin(t)*1.35-.2,c+Math.sin(t)*1.35+.2,yc+Math.cos(t)*1.35-.2,yc+Math.cos(t)*1.35+.2,.12,.26,i%2?[46,52,56]:GOLD); } F.bb(C,c-1.05,c+1.05,yc-1.05,yc+1.05,.12,.2,[240,236,222]); F.bb(C,c-.06,c+.06,yc,yc+.9,.2,.3,[30,30,30]); F.bb(C,c,c+.7,yc-.06,yc+.06,.2,.3,[30,30,30]); L.push(...C); });
  const C=H.CK, R=roofs(C); if(!dome){ C.roofframe({...R.clock,deck:0}); return; }
  C.tileroof(R.clock); const t=R.top; bx(t.x0,t.x1,UD+.8,t.y,t.z0,t.z1,m.black); [[face('x',t.x1),t.z0,t.z1],[face('z',t.z1),t.x0,t.x1],[flip(face('x',t.x0)),t.z0,t.z1],[flip(face('z',t.z0)),t.x0,t.x1]].forEach(([F,a,b],k)=>{ if(k<2) C.latwin(F,a+.35,b-.35,UD+1.35,t.y-.15,{nx:3,ny:1,warm:.4}); const G=[]; [a+.18,b-.18].forEach(s=>F.bb(G,s-.18,s+.18,UD+1,t.y,0,.26,shade(C.RED[0],.1))); H.mesh(G); }); C.tileroof(t); H.bar([UX,t.y+t.h,0],[UX,UD+10,0],.1,m.yel,6); }
// banking hall: granite plinth, pilastered limestone walls with tall windows, entablature, attic balustrade
function hallWalls(H,K,{upto=HC,ent=1,roof=1,faces=[0,1,2,3],team=1}={}){ const {m,bx,face}=H, {stone,rustic,band,cornice,win,pilaster,balustrade,lampAt,S}=K;
  bx(HX0,HX1,0,Math.min(upto,HC),HZ0,HZ1,m.black);
  const FZ=face('z',HZ1), FX=face('x',HX1), BZ=flip(face('z',HZ0)), BX=flip(face('x',HX0));
  [[FZ,HX0,HX1],[FX,HZ0,HZ1],[BZ,HX0,HX1],[BX,HZ0,HZ1]].forEach(([F,a,b],k)=>{ if(!faces.includes(k)) return; const n=k===1?3:4, B=bays(a,b,n), top=Math.min(upto,HE);
    rustic(F,a,b,0,HP,{ph:.8}); band(F,a-.1,b+.1,HP-.2,HP+.15,.4);
    const holes=[]; if(k===3){ stone(F,a,b,HP,top); } else { B.forEach((s,i)=>{ if(k===1) { if(top>HP+8) holes.push(win(F,s,HP+.2,2.5,8.2,{nx:3,ny:6,warm:.4,key:1})); } else { if(top>HP+9.4) holes.push(win(F,s,HP+1.6,2.3,7.6,{nx:3,ny:5,warm:.2})); if(top>HE-1) holes.push(win(F,s,HE-3.2,1.6,1.5,{nx:2,ny:1,warm:.1,key:0})); } });
      stone(F,a,b,HP,top,{holes}); for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n+(i===0?.55:i===n?-.55:0); if(top>HP+4) pilaster(F,s,HP+.15,top,1.1,.42); } }
    if(ent&&upto>=HC){ band(F,a-.2,b+.2,HE,HE+.85,.3); band(F,a-.2,b+.2,HE+.85,HC-.4,.2); const Pb=[]; H.CK.painted(Pb,F,a,b,HE+.95,HE+1.65,.1,.34); H.mesh(Pb); band(F,a,b,HC-.4,HC-.2,.25); } });
  if(ent&&upto>=HC){ const C=H.CK, o=roofs(C).hall; bx(HX0,HX1,HC-.5,HC-.2,HZ0+.1,HZ1-.1,m.black); if(roof) C.tileroof(o); else C.roofframe({...o,part:.4}); const T=[]; for(let x=HX0+o.run;x<HX1-o.run-.1;x+=1.3) for(let z=HZ0+o.run;z<HZ1-o.run-.1;z+=1.3) H.bb(T,x+.03,Math.min(HX1-o.run,x+1.3)-.03,HA-.06,HA+.06,z+.03,Math.min(HZ1-o.run,z+1.3)-.03,H.shade(H.pick([[132,130,126],[122,120,116],[140,138,132]]),.06)); if(roof) H.mesh(T); } }
// portico: stylobate, grand stair, columns, entablature and pediment; parts switch off for the stages
function portico(H,K,{cols=6,colTop=1,ped=1,stair=1,doors=1,team=1,roof=1}={}){ const {m,bx,bb,mesh,shade,pick,face,extrude,root,glaze}=H, {stone,rustic,band,cornice,column,copper,lampAt,S,L}=K;
  bx(HX1,PX,0,HP,-PW-.4,PW+.4,m.black); const FX=face('x',PX); rustic(FX,-PW-.4,PW+.4,0,HP,{ph:.8}); rustic(face('z',PW+.4),HX1,PX,0,HP,{ph:.8}); rustic(flip(face('z',-PW-.4)),HX1,PX,0,HP,{ph:.8});
  { const T=[]; for(let x=HX1;x<PX;x+=1.5) for(let z=-PW-.4;z<PW+.4;z+=1.5) bb(T,x+.03,Math.min(PX,x+1.5)-.03,HP-.06,HP+.04,z+.03,Math.min(PW+.4,z+1.5)-.03,shade(pick(GRAN),.06)); mesh(T); }
  if(stair){ const T=[]; for(let i=0;i<SN;i++){ const x=PX+(SN-1-i)*SRun, y=(i+1)*SR; for(let z=-8.4;z<8.4;z+=1.4) bb(T,x+.02,x+SRun+.02,y-SR,y,z+.02,Math.min(8.4,z+1.4)-.02,shade(pick(GRAN),.05)); } mesh(T); [-1,1].forEach(s=>{ const z=s*8.9; bx(PX,PX+SN*SRun+.2,0,HP+.3,z-.5,z+.5,m.black); stone(s>0?face('z',z+.5):flip(face('z',z-.5)),PX,PX+SN*SRun+.2,0,HP+.3,{cols:GRAN,ph:.8}); bb(S,PX-.2,PX+SN*SRun+.4,HP+.3,HP+.6,z-.6,z+.6,GRAN[2]); }); }
  // doors in the wall behind the columns
  if(doors){ const W=face('x',HX1); [-3.8,0,3.8].forEach(z=>{ H.CK.reddoors(W,z,2.2,4.2,{y0:HP}); glaze(W,z-1.1,z+1.1,HP+4.5,HP+5.6,3,1,{warm:.55,fr:0,d:.2}); const B=[]; W.bb(B,z-1.4,z+1.4,HP,HP+5.9,.05,.12,BRZ[1]); W.bb(B,z-1.5,z+1.5,HP+5.9,HP+6.4,0,.35,BRZ[0]); L.push(...B); W.bb(S,z-1.6,z+1.6,HP+6.4,HP+7.0,0,.3,LIME[2]); }); lampAt(W,-5.9,HP+4.6); lampAt(W,5.9,HP+4.6); }
  CZ.slice(0,cols).forEach(z=>column(CXc,z,HP,colTop?HE:HE-5));
  if(ped){ const F=face('x',PX-.2); bx(HX1,PX-.2,HE,HC-.4,-PW,PW,m.black); band(F,-PW-.2,PW+.2,HE,HE+.85,.3); band(F,-PW-.2,PW+.2,HE+.85,HC-.4,.2); { const Pb=[]; H.CK.painted(Pb,F,-PW,PW,HE+.95,HE+1.85,.1,.36); H.mesh(Pb); H.CK.hsign(face('x',PX+.2),0,HE+.75,'银行',{size:2.3}); }
    [-1,1].forEach(s=>{ const G=s>0?face('z',PW):flip(face('z',-PW)); band(G,HX1,PX,HE,HE+.85,.3); band(G,HX1,PX,HE+.85,HC-.4,.2); const Pb=[]; H.CK.painted(Pb,G,HX1,PX-.2,HE+.95,HE+1.85,.1,.36); H.mesh(Pb); });
    bx(HX1,PX-.2,HC-.5,HC-.2,-PW,PW,m.black); const o=roofs(H.CK).porch; if(roof) H.CK.tileroof(o); else H.CK.roofframe({...o,part:.45}); }
  if(stair&&doors) H.CK.lions(face('x',PX),[-8.9,8.9],1.6,{k:.86,y0:HP+.6}); }
// copper dome over the banking hall, on a short stone drum with round windows
function hallDome(H,K,{sheets=1,frame=1,part=0}={}){ const {m,add,cy,dome,mesh,bg,shade,pick,at,GEO,bb}=H; const D=[]; for(let i=0;i<20;i++){ const t=i/20*2*Math.PI; D.push([at(GEO(2.0,2.2,.4),DX+Math.sin(t)*DR,DY+1.1,Math.cos(t)*DR,0,t,0),shade(pick(LIME),.05)]); if(i%2){ D.push([at(GEO(1.5,1.3,.14),DX+Math.sin(t)*(DR+.2),DY+1.15,Math.cos(t)*(DR+.2),0,t,0),shade(H.CK.RED[0],.1)]); [-.35,.35].forEach(o=>D.push([at(GEO(.52,1.0,.1),DX+Math.sin(t)*(DR+.28)+Math.cos(t)*o,DY+1.15,Math.cos(t)*(DR+.28)-Math.sin(t)*o,0,t,0),shade(pick([[206,176,116],[92,142,150],[72,120,132]]),.2)])); } } mesh(D); add(cy(DR-.1,DR-.1,2.2,24),m.black,DX,DY+1.1,0); add(cy(DR+.2,DR+.2,.3,24),m.slab,DX,DY+2.1,0);
  if(sheets||frame) ringroof(H,H.CK,{...roofs(H.CK).round,mode:sheets?'tile':'frame',part}); }

// ---------- construction and ruin parts ----------
const PRIM=[[168,84,52],[154,74,46],[180,94,60]];
const slabs=H=>{ H.bx(QX0-.3,QX1,0,.4,QZ0-.3,QZ1+.3,H.m.slab); H.bx(HX0,PX,0,.4,HZ0-.3,HZ1+.3,H.m.slab); };
// primed steel frame of a box between y0 and y1
function frameBox(H,x0,x1,z0,z1,y0,y1,floors,{step=4.5,upto=floors,decks=upto,cols=PRIM}={}){ const {bb,mesh,shade,pick}=H, F=[],nx=Math.max(1,Math.round((x1-x0)/step)),nz=Math.max(1,Math.round((z1-z0)/step)),e=(y1-y0)/floors,top=y0+e*upto,c=()=>shade(pick(cols),.15);
  for(let i=0;i<=nx;i++) for(let j=0;j<=nz;j++){ if(i%nx&&j%nz&&(i+j)%2) continue; const x=x0+(x1-x0)*i/nx,z=z0+(z1-z0)*j/nz; bb(F,x-.22,x+.22,y0,top,z-.22,z+.22,c()); }
  for(let f=1;f<=upto;f++){ const y=y0+f*e; [z0,z1].forEach(z=>bb(F,x0,x1,y-.45,y,z-.18,z+.18,c())); [x0,x1].forEach(x=>bb(F,x-.18,x+.18,y-.45,y,z0,z1,c())); for(let i=1;i<nx;i++){ const x=x0+(x1-x0)*i/nx; bb(F,x-.14,x+.14,y-.4,y-.05,z0,z1,c()); }
    if(f<=decks){ const D=[]; for(let i=0;i<nx;i++) for(let j=0;j<nz;j++) bb(D,x0+(x1-x0)*i/nx+.2,x0+(x1-x0)*(i+1)/nx,y-.05,y+.15,z0+(z1-z0)*j/nz+.2,z0+(z1-z0)*(j+1)/nz,shade([176,174,168],.08)); mesh(D); } }
  mesh(F,H.m.beam); }
function crane(H,X,Z,top,front,back,hx,hy,load,dir=1){ const {bb:bb0,bg:bg0,mesh,add,cy,m}=H, C=[],Yq=[222,160,38], fx=x=>X+(x-X)*dir, bb=(L,a,b,c,d,e,f,q)=>bb0(L,Math.min(fx(a),fx(b)),Math.max(fx(a),fx(b)),c,d,e,f,q), bg=(a,b,r0,r1,n)=>bg0([fx(a[0]),a[1],a[2]],[fx(b[0]),b[1],b[2]],r0,r1,n); H.lattice(C,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.85,Yq,.13); H.lattice(C,[fx(X-back),top+1,Z],[fx(X+front),top+1,Z],[0,1,0],[0,0,1],.6,Yq,.11);
  bb(C,X-1.8,X+1.8,0,.7,Z-1.8,Z+1.8,[150,148,142]); bb(C,X-back-.2,X-back+2.6,top-.8,top+1.4,Z-1,Z+1,[176,174,168]); bb(C,X+.8,X+2.4,top-1.8,top+.2,Z+.6,Z+2.2,Yq); bb(C,X+1.0,X+2.6,top-1.4,top-.4,Z+.9,Z+2.3,[84,128,140]);
  [[X+front-2,top+1.6],[X-back+.6,top+1.6]].forEach(q=>C.push([bg([X,top+5.4,Z],[q[0],q[1],Z],.07,.07,4),[60,54,44]])); [-.7,.7].forEach(o=>C.push([bg([X+o,top+1.6,Z],[X,top+5.4,Z],.14,.14,4),Yq]));
  const hh=X+(hx-X)*dir; C.push([bg0([hx,top+.4,Z],[hx,hy+1.4,Z],.05,.05,4),[40,40,40]]); bb0(C,hx-.4,hx+.4,hy+1,hy+1.5,Z-.3,Z+.3,Yq); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>C.push([bg0([hx+a*.9,hy+.2,Z+b*.9],[hx,hy+1,Z],.04,.04,4),[40,40,40]])); if(load) load(C,hx,hy,Z); mesh(C); add(cy(.22,.22,.5,8),m.team,X,top+5.6,Z); }
// stone blocks on pallets, column drums waiting
const pallets=(H,P,x,z,n=2)=>{ for(let i=0;i<n;i++){ H.bb(P,x-1,x+1,0,.18,z-1+i*2.2,z+1+i*2.2,[170,130,82]); for(let a=0;a<2;a++) for(let b=0;b<2;b++) H.bb(P,x-.95+a*1,x-.02+a*1,.18,1.0,z-.95+b*1+i*2.2,z-.02+b*1+i*2.2,H.shade(H.pick(LIME),.05)); } };
const drums=(H,P,x,z,n=3)=>{ for(let i=0;i<n;i++) P.push([H.at(H.cy(CR,CR,1.4,16),x+i*1.7,CR,z,Math.PI/2,0,0),H.shade(H.pick(LIME),.05)]); };
// burnt stone wall: ragged strips with black window holes
function shell(H,F,s0,s1,hf,{wins=[],cols=SOOTL,t=.7}={}){ H.broken(F,s0,s1,hf,{cols,t,w:1.3}); const R=[]; wins.forEach(([a,b,c,d])=>{ const s=(a+b)/2; if(d<hf(s)-.4) { F.bb(R,a,b,c,d,.02,.12,H.shade([22,20,18],.3)); F.bb(R,a+.1,b-.1,d,d+.5,.02,.1,H.shade([52,46,40],.3)); } }); if(R.length) H.mesh(R); }
const towerWins=(a,b,k)=>{ const n=Math.round((b-a)/2.95), W=[]; bays(a,b,n).forEach(s=>{ W.push([s-.8,s+.8,1.4,6]); for(let f=0;f<NF;f++) W.push([s-.75,s+.75,QB+f*SF+.9,QB+f*SF+3.4]); }); return W; };

registerBuilding({ id:'cn-office-classical', name:'Bank Headquarters', role:'Bank head office: domed banking hall with a portico and a clock tower · 3 × 3 tiles', dist:132, ty:22, seed:310,

build(H){
  H.CK=CN(H); const K=kit(H); towerWalls(H,K); mansard(H,K); cupola(H,K); hallWalls(H,K); portico(H,K); hallDome(H,K);
  const {bx,face,unit}=H; [[-11.4,QM,-5.9],[-8.2,QM,5.9]].forEach(([x,y,z])=>unit(x,y,z,1.9,1.1,2.2,1)); H.CK.solarheater(DX-4.2,HA,-10.4,{n:2}); unit(DX-3.5,HA,10.4,2.4,1.1,2.2,1); K.flush();
},
// 1: footings and the granite plinth going in, the tower's first steel, stone and column drums on site
build1(H){
  const C=H.CK=CN(H), RF=roofs(C);
  const {m,bx,bb,mesh,shade,pick,face,siteboard,YEL}=H, K=kit(H), P=[];
  slabs(H);
  frameBox(H,QX0+.3,QX1-.3,QZ0+.3,QZ1-.3,.4,QB+.4,2,{step:3.6,upto:1,decks:1});
  // hall and portico plinth: granite courses half laid
  bx(HX0+.2,HX1,.4,1.4,HZ0+.2,HZ1-.2,m.black); { const T=[]; for(let x=HX0+.2;x<PX;x+=1.5) for(let z=HZ0+.2;z<HZ1-.2;z+=1.5){ if(x>=HX1&&Math.abs(z+.75)>PW+.4) continue; bb(T,x+.03,Math.min(PX,x+1.5)-.03,1.36,1.5,z+.03,Math.min(HZ1-.2,z+1.5)-.03,shade(pick([[150,148,142],[140,138,132],[160,156,150]]),.06)); } mesh(T); } K.rustic(face('z',HZ1-.2),HX0+.2,HX1,.4,1.5,{ph:.55}); K.rustic(face('x',HX1),HZ0+.2,HZ1-.2,.4,1.5,{ph:.55});
  bx(HX1,PX,.4,1.4,-PW-.4,PW+.4,m.black); K.rustic(face('x',PX),-PW-.4,PW+.4,.4,1.5,{ph:.55}); CZ.forEach(z=>bb(P,CXc-.9,CXc+.9,1.5,2.1,z-.9,z+.9,LIME[1]));
  pallets(H,P,6,-6,3); pallets(H,P,8.4,-6,2); drums(H,P,2,6.5,4); drums(H,P,2,9,3); { const B=[]; for(let i=0;i<6;i++) bb(B,-1+i*.05,8,.4+(i>>1)*.42,.8+(i>>1)*.42,-11.8+(i%2)*.7,-11.35+(i%2)*.7,shade(pick(PRIM),.2)); mesh(B); }
  [[QX0-.2,QZ1+.2],[PX+2.5,-9],[PX+2.5,9],[HX0,HZ1+.1]].forEach(([x,z])=>bb(P,x-.12,x+.12,0,1.5,z-.12,z+.12,YEL)); mesh(P);
  siteboard(17.4,11.6,0); K.flush();
},
// 2: the tower's steel frame to the roof, granite base cladding, the hall framed, the first columns stacked, a tower crane
build2(H){
  const C=H.CK=CN(H), RF=roofs(C);
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), P=[];
  slabs(H);
  frameBox(H,QX0+.3,QX1-.3,QZ0+.3,QZ1-.3,.4,QE,NF+2,{step:3.6}); frameBox(H,QX0+3.2,QX1-3.2,QZ0+3.2,QZ1-3.2,QE,QM-.1,1,{step:3.6});
  towerWalls(H,K,{upto:QB,faces:[0,1],cornice:0}); scaffold(face('z',QZ1),QX0+.3,QX1-.3,QB+SF*2.5,.5);
  hallWalls(H,K,{upto:HP,faces:[0,1,2,3]}); frameBox(H,HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HP,HC,2,{step:4.4,decks:1});
  portico(H,K,{cols:4,colTop:0,ped:0,doors:0});
  hallDome(H,K,{sheets:0}); C.roofframe({...RF.tower,deck:0}); C.roofframe({...RF.hall,deck:0});
  crane(H,1.2,-12.2,QM+4,13,5,-7.5,QE+1,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); },-1);
  pallets(H,P,PX+2.4,-12,2); drums(H,P,PX+1,11.8,2); mesh(P);
  siteboard(17.4,11.6,0); K.flush();
},
// 3: stone on; the mansard sheeted but the cupola waits for its dome, the hall dome is ribs only, the pediment unroofed
build3(H){
  const C=H.CK=CN(H), RF=roofs(C);
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), P=[];
  towerWalls(H,K); mansard(H,K); cupola(H,K,{dome:0,team:0});
  hallWalls(H,K,{faces:[1,2,3],roof:0}); { const F=face('z',HZ1); K.rustic(F,HX0,HX1,0,HP,{ph:.8}); K.stone(F,HX0,HX1,HP,HE-3.5); scaffold(F,HX0+.3,HX1-.3,HC-.8,.5); }
  portico(H,K,{roof:0}); hallDome(H,K,{sheets:0,part:.45});
  crane(H,1.2,-12.2,QM+4,13,5,UX+.4,UD+1.5,(C,hx,hy,Z)=>{ for(let i=0;i<3;i++) bb(C,hx-1.6,hx+1.6,hy-.4+i*.28,hy-.14+i*.28,Z-1.2,Z+1.2,shade(COPR[i],.1)); },-1);
  pallets(H,P,PX+2.4,-12,1); mesh(P);
  siteboard(17.4,11.6,0); K.flush();
},
// destroyed 1: burnt out; the tower a ragged stone shell, roofs and cupola gone, the hall dome fallen in, two columns down across the stair
destroyed1(H){
  const C=H.CK=CN(H), RF=roofs(C);
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,bg,at,cy,PI}=H, K=kit(H);
  scorch(QX0,PX+3,HZ0,HZ1);
  bx(QX0+.6,QX1-.6,0,2,QZ0+.6,QZ1-.6,m.dark); TOWERF(H).forEach(([F,a,b],k)=>shell(H,F,a,b,s=>QE-6-Math.abs(s-(a+b)/2+(k%2?3:-2))*.9-(k>1?3:0),{wins:towerWins(a,b,k)}));
  { const S=[]; for(let f=2;f<NF;f+=2){ const y=QB+f*SF; for(let x=QX0+.6;x<QX1-.6;x+=2.6) S.push([at(H.GEO(2.4,.3,.3),x+1.2,y,QZ1-.8,0,0,(H.R()-.5)*.3),shade(SOOT[0],.2)]); } mesh(S); }
  // hall: ragged walls, the dome's drum ring and a few bent ribs
  bx(HX0+.5,HX1-.5,0,1.6,HZ0+.5,HZ1-.5,m.dark); [[face('z',HZ1),HX0,HX1],[flip(face('z',HZ0)),HX0,HX1]].forEach(([F,a,b])=>shell(H,F,a,b,s=>HE-2-Math.abs(s-4)*.5+Math.sin(s)*1.2,{wins:bays(a,b,4).map(s=>[s-1.15,s+1.15,HP+1.6,HP+9.2])}));
  shell(H,face('x',HX1),HZ0,HZ1,s=>Math.abs(s)<PW?HE-1-Math.abs(s)*.3:HE-4,{wins:[-3.8,0,3.8].map(z=>[z-1.25,z+1.25,HP,HP+8])});
  { const R=[]; for(let i=0;i<10;i++){ const t=i/10*2*PI; R.push([at(H.GEO(2.6,1.6,.5),DX+Math.sin(t)*DR*.8,2.4,Math.cos(t)*DR*.8,(H.R()-.5)*.4,t,(H.R()-.5)*.4),shade(pick(SOOTL),.2)]); } [0,2,5,7].forEach(i=>{ const t=i/10*2*PI; R.push([bg([DX+Math.sin(t)*DR*.8,2.8,Math.cos(t)*DR*.8],[DX+Math.sin(t)*DR*.3,7+H.R()*3,Math.cos(t)*DR*.3],.12,.12,4),[60,58,54]]); }); mesh(R); }
  // portico: stair and plinth survive, four columns stand under a broken architrave, two lie across the steps
  portico(H,K,{cols:0,ped:0,doors:0}); [0,1,2,4].forEach(i=>K.column(CXc,CZ[i],HP,i===2?HE-3.5:HE,CR,SOOTL)); { const A=[]; bb(A,CXc-1,CXc+1,HE,HE+.9,CZ[0]-.9,CZ[2]+.9,shade(SOOTL[0],.1)); bb(A,CXc-1,CXc+1,HE-3.5,HE-2.7,CZ[4]-.9,CZ[4]+.9,shade(SOOTL[1],.1)); mesh(A);
    const D=[]; [[CZ[3],.3],[CZ[5],-.25]].forEach(([z,a])=>{ for(let j=0;j<3;j++) D.push([at(cy(CR,CR,1.45,16),PX-.2+j*1.5*Math.cos(a),HP-j*.45+.2,z+j*1.5*Math.sin(a),0,a,PI/2-.25),shade(pick(SOOTL),.06)]); }); mesh(D); }
  // the portico roof has dropped onto the columns that still stand, the tower keeps one torn corner of its eave
  C.brokenroof({...RF.porch,z1:3.2,y:HE+.9,h:2.8,sag:.9,keep:.5,drop:.6}); C.brokenroof({...RF.tower,over:.8,flare:.1,x1:-10.5,z0:QZ1-6,y:QE-10,h:2.4,run:1.6,sag:.4,keep:.55,drop:7,brackets:0}); C.hsign(face('x',PX),-5.4,HE+.2,'银行',{size:2.0,bg:[84,32,26],q:[164,136,80]});
  C.tilefall(HX0+1,PX+2.2,-10,11,90,C.GREEN_TILE,1.4);
  rubble(QX0,QX1,QZ0,QZ1,4,170,{ember:.08}); rubble(HX0,HX1,HZ0,HZ1,3.2,150,{ember:.1}); K.flush();
},
// destroyed 2: a low heap; three column stumps on the stylobate, the granite stair, a sheet of green copper dome in the rubble
destroyed2(H){
  const C=H.CK=CN(H), RF=roofs(C);
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,at,cy,PI}=H, K=kit(H);
  scorch(QX0,PX+3,HZ0,HZ1);
  portico(H,K,{cols:0,ped:0,doors:0,team:0}); [[0,5.5],[1,3.2],[4,7.2]].forEach(([i,h])=>K.column(CXc,CZ[i],HP,HP+h,CR,SOOTL));
  [[face('z',QZ1),QX0,QX1],[face('x',QX1),QZ0,QZ1]].forEach(([F,a,b])=>broken(F,a,b,s=>4+Math.max(0,Math.sin(s*.4))*5,{cols:SOOTL,t:.7}));
  { const C=[]; for(let j=0;j<3;j++) for(let i=0;i<5;i++){ const t=-.7+i*.35; C.push([at(H.GEO(1.5,.16,1.3),DX+2+Math.sin(t)*5-j*1.3,4.6-j*.9+Math.cos(t)*.6,-1+Math.cos(t)*1.2+i*1.3,.25,t,.35+j*.15),shade(pick(COPR),.15)]); } mesh(C); }
  C.tilefall(HX0,PX,-11,11,80,C.GREEN_TILE,2); C.tilefall(QX0,QX1,QZ0,QZ1,40,C.GREEN_TILE,3);
  rubble(QX0,QX1,QZ0,QZ1,7,280); rubble(HX0,HX1,HZ0,HZ1,5,220); rubble(HX1-1,PX,-PW,PW,3.6,60); K.flush();
},
}); }
