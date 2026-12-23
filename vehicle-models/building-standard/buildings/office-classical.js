// Bank & Trust Headquarters (city style `office-classical`), 3 × 3 tiles. Replaces B-110.
// Shape comes from the type: a Beaux-Arts bank, freshly cleaned and repointed. In front, the banking hall as a temple:
// a granite plinth and grand stair, a six-column portico under a pediment facing the sunlit street, and a copper dome
// over the hall roof behind a balustrade. Behind it, the bank's office tower in limestone over a rusticated granite base,
// crowned by a copper mansard with dormers and a square clock cupola with a copper dome and lantern (the skyline feature).
// Limestone leads, laid as small ashlar courses; copper roofs in lapped green sheets; bronze window frames.
{
// ---------- shared by every state (metres) ----------
const QX0=-17, QX1=-2.5, QZ0=-11, QZ1=11, QB=8.4, SF=4, NF=7, QE=QB+NF*SF, QC=QE+1.8, QI=1.9, QM=QC+5.4;   // tower: base, floors, cornice, mansard
const UX=(QX0+QX1)/2, UZ=0, UH=3.1, UD=QM+6.2, UR=3.3;                                                  // cupola: centre, half size, drum top, dome radius
const HX0=-2.5, HX1=11, HZ0=-13.5, HZ1=13.5, HP=2.4, HE=15.4, HC=18.4, HA=19.8;                         // banking hall: plinth, entablature, cornice, attic
const PX=15.4, CXc=14.0, CR=.74, CZ=[-9.5,-5.7,-1.9,1.9,5.7,9.5], PK=HC+3.9, PW=10.9, SN=8, SR=HP/SN, SRun=.37; // portico, columns, pediment peak, stair
const DX=3.6, DR=6.4, DY=HA;                                                                            // hall dome
const LIME=[[222,214,194],[214,206,186],[230,223,205],[206,198,178],[218,211,192]];
const GRAN=[[150,146,140],[138,134,130],[160,156,150],[128,126,122]];
const BRZ=[[78,62,44],[66,52,38],[90,72,50]], GOLD=[218,176,80], LT=[255,226,160], DK=[46,48,50];
const COPR=[[98,156,132],[88,146,124],[108,166,140],[82,138,118],[102,160,136]];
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
    if(cornice&&upto>=QE){ cor(F,a,b,QE,{k:1.4}); if(team&&k<2) H.trim(F,a+.6,b-.6,QE-.55,.32); } });
}
// mansard with dormers, a deck on top
function mansard(H,K,{sheets=1,dormers=1}={}){ const {m,bx,bb,mesh,shade,pick,face,glaze}=H, {copper,S,L}=K, y0=QC+.6, h=QM-y0;
  bx(QX0+.2,QX1-.2,QC-.1,y0,QZ0+.2,QZ1-.2,m.black);
  if(sheets){ const c=QI*.5; copper([QX0-c,QM,QZ1-QI],[QX1-QX0+2*c,0,0],[0,-h,QI]); copper([QX1-QI,QM,QZ1+c],[0,0,-(QZ1-QZ0+2*c)],[QI,-h,0]); copper([QX1+c,QM,QZ0+QI],[-(QX1-QX0+2*c),0,0],[0,-h,-QI]); copper([QX0+QI,QM,QZ0-c],[0,0,QZ1-QZ0+2*c],[-QI,-h,0]);
    const B=[]; [[QX0,QZ0],[QX0,QZ1],[QX1,QZ0],[QX1,QZ1]].forEach(([x,z])=>B.push([H.bg([x,y0,z],[x+Math.sign(UX-x)*QI,QM,z+Math.sign(UZ-z)*QI],.2,.2,6),COPR[3]])); mesh(B); }
  else { const B=[]; [[QZ0+.4,QZ1-.4,'x'],[QX0+.4,QX1-.4,'z']].forEach(()=>{}); for(let x=QX0+.6;x<QX1;x+=2.4) [[QZ1,1],[QZ0,-1]].forEach(([z,s])=>B.push([H.bg([x,y0,z],[x,QM,z-s*QI],.14,.14,4),[168,84,52]])); for(let z=QZ0+.6;z<QZ1;z+=2.4) [[QX1,1],[QX0,-1]].forEach(([x,s])=>B.push([H.bg([x,y0,z],[x-s*QI,QM,z],.14,.14,4),[168,84,52]])); mesh(B); }
  bx(QX0+QI,QX1-QI,QM-.3,QM,QZ0+QI,QZ1-QI,m.black); { const T=[]; for(let x=QX0+QI;x<QX1-QI-.05;x+=1.3) for(let z=QZ0+QI;z<QZ1-QI-.05;z+=1.3) bb(T,x+.03,Math.min(QX1-QI,x+1.3)-.03,QM-.1,QM+.02,z+.03,Math.min(QZ1-QI,z+1.3)-.03,shade(pick([[132,130,126],[122,120,116],[140,138,132]]),.06)); mesh(T); }
  if(dormers){ const D=(F,s)=>{ const o=QI*.55,y=y0+1.1; F.bb(S,s-1.05,s+1.05,y-.2,y+2.6,-o,0,shade(LIME[0],.05)); F.bb(S,s-1.25,s+1.25,y+2.6,y+3.0,-o-.2,.25,LIME[2]); glaze(F,s-.6,s+.6,y+.25,y+2.2,1,2,{warm:.15,fr:0}); F.bb(L,s-.7,s+.7,y+.15,y+2.3,-.02,.04,BRZ[1]); F.bb(S,s-.85,s+.85,y,y+.2,0,.3,LIME[3]); };
    const FZ=face('z',QZ1-QI*.42), FX=face('x',QX1-QI*.42); bays(QX0+2,QX1-2,4).forEach(s=>D(FZ,s)); bays(QZ0+2,QZ1-2,5).forEach(s=>{ if(Math.abs(s)>2) D(FX,s); }); }
}
// square clock cupola: stone drum, clock faces, copper dome, lantern, gilt finial
function cupola(H,K,{dome=1,stone=1,team=1}={}){ const {m,bx,bb,mesh,add,cy,face,dome:dm,shade,bg}=H, {stone:st,band,pilaster,S,Q,L}=K, x0=UX-UH,x1=UX+UH,z0=UZ-UH,z1=UZ+UH;
  bx(x0,x1,QM,UD,z0,z1,m.black);
  [[face('x',x1),z0,z1],[face('z',z1),x0,x1],[flip(face('x',x0)),z0,z1],[flip(face('z',z0)),x0,x1]].forEach(([F,a,b],k)=>{ if(!stone) return; const c=(a+b)/2, yc=QM+3.4; st(F,a,b,QM,UD-.5,{holes:[[c-1.7,c+1.7,yc-1.7,yc+1.7]]}); [a+.5,b-.5].forEach(s=>pilaster(F,s,QM,UD-.5,.9,.4)); band(F,a-.2,b+.2,UD-.5,UD,.5);
    // clock: dark dial ring, pale face with twelve marks, gilt hands
    F.bb(S,c-1.7,c+1.7,yc-1.7,yc+1.7,0,.12,LIME[2]); const C=[]; for(let i=0;i<24;i++){ const t=i/24*2*Math.PI; F.bb(C,c+Math.sin(t)*1.35-.2,c+Math.sin(t)*1.35+.2,yc+Math.cos(t)*1.35-.2,yc+Math.cos(t)*1.35+.2,.12,.26,i%2?[46,52,56]:GOLD); } F.bb(C,c-1.05,c+1.05,yc-1.05,yc+1.05,.12,.2,[240,236,222]); F.bb(C,c-.06,c+.06,yc,yc+.9,.2,.3,[30,30,30]); F.bb(C,c,c+.7,yc-.06,yc+.06,.2,.3,[30,30,30]); L.push(...C); });
  if(team) H.trim(face('x',x1),z0+.3,z1-.3,UD-1.05,.3), H.trim(face('z',z1),x0+.3,x1-.3,UD-1.05,.3);
  if(!dome){ const T=[]; for(let x=x0;x<x1-.05;x+=1.2) bb(T,x+.04,Math.min(x1,x+1.2)-.04,UD,UD+.12,z0,z1,shade([196,150,92],.15)); for(let i=0;i<8;i++){ const t=i/8*2*Math.PI; T.push([bg([UX+Math.sin(t)*UR,UD+.1,UZ+Math.cos(t)*UR],[UX+Math.sin(t)*UR*.45,UD+.1+UR*1.1,UZ+Math.cos(t)*UR*.45],.1,.1,4),[168,84,52]]); } mesh(T); }
  if(dome){ bx(x0-.3,x1+.3,UD,UD+.5,z0-.3,z1+.3,m.slab); add(cy(UR,UR,.8,24),m.slab,UX,UD+.9,UZ); dm(UX,UD+1.3,UZ,UR,{q:COPR,n:16,rows:5,sy:1.25});
    const R=[]; for(let i=0;i<8;i++){ const t=i/8*2*Math.PI; R.push([bg([UX+Math.sin(t)*UR,UD+1.3,UZ+Math.cos(t)*UR],[UX+Math.sin(t)*UR*.5,UD+1.3+UR*1.08,UZ+Math.cos(t)*UR*.5],.09,.09,4),COPR[3]]); } mesh(R);
    const ly=UD+1.3+UR*1.2; add(cy(.9,.9,.3,12),m.slab,UX,ly,UZ); const P=[]; for(let i=0;i<6;i++){ const t=i/6*2*Math.PI; P.push([H.at(cy(.12,.12,1.6,6),UX+Math.sin(t)*.7,ly+.95,UZ+Math.cos(t)*.7),LIME[0]]); } mesh(P); add(cy(.55,.55,1.4,10),m.amber,UX,ly+.95,UZ); dm(UX,ly+1.75,UZ,.95,{q:COPR,n:10,rows:3}); bx(UX-.05,UX+.05,ly+2.6,ly+4.6,UZ-.05,UZ+.05,m.yel); add(new H.THREE.SphereGeometry(.3,8,6),m.yel,UX,ly+2.9,UZ); }
}
// banking hall: granite plinth, pilastered limestone walls with tall windows, entablature, attic balustrade
function hallWalls(H,K,{upto=HC,ent=1,faces=[0,1,2,3],team=1}={}){ const {m,bx,face}=H, {stone,rustic,band,cornice,win,pilaster,balustrade,lampAt,S}=K;
  bx(HX0,HX1,0,Math.min(upto,HC),HZ0,HZ1,m.black);
  const FZ=face('z',HZ1), FX=face('x',HX1), BZ=flip(face('z',HZ0)), BX=flip(face('x',HX0));
  [[FZ,HX0,HX1],[FX,HZ0,HZ1],[BZ,HX0,HX1],[BX,HZ0,HZ1]].forEach(([F,a,b],k)=>{ if(!faces.includes(k)) return; const n=k===1?3:4, B=bays(a,b,n), top=Math.min(upto,HE);
    rustic(F,a,b,0,HP,{ph:.8}); band(F,a-.1,b+.1,HP-.2,HP+.15,.4);
    const holes=[]; if(k===3){ stone(F,a,b,HP,top); } else { B.forEach((s,i)=>{ if(k===1) { if(top>HP+8) holes.push(win(F,s,HP+.2,2.5,8.2,{nx:3,ny:6,warm:.4,key:1})); } else { if(top>HP+9.4) holes.push(win(F,s,HP+1.6,2.3,7.6,{nx:3,ny:5,warm:.2})); if(top>HE-1) holes.push(win(F,s,HE-3.2,1.6,1.5,{nx:2,ny:1,warm:.1,key:0})); } });
      stone(F,a,b,HP,top,{holes}); for(let i=0;i<=n;i++){ const s=a+(b-a)*i/n+(i===0?.55:i===n?-.55:0); if(top>HP+4) pilaster(F,s,HP+.15,top,1.1,.42); } }
    if(ent&&upto>=HC){ band(F,a-.2,b+.2,HE,HE+.85,.3); band(F,a-.2,b+.2,HE+.85,HC-.4,.2); cornice(F,a,b,HC-.4,{k:1}); if(team&&k<2) H.trim(F,a+.4,b-.4,HE+1.35,.26); } });
  if(ent&&upto>=HC){ bx(HX0,HX1,HC-.4,HC+.7,HZ0+.3,HZ1-.3,m.black); { const T=[]; for(let x=HX0+.3;x<HX1-.3;x+=1.3) for(let z=HZ0+.4;z<HZ1-.4;z+=1.3) H.bb(T,x+.03,Math.min(HX1-.3,x+1.3)-.03,HC+.66,HC+.78,z+.03,Math.min(HZ1-.4,z+1.3)-.03,H.shade(H.pick([[132,130,126],[122,120,116],[140,138,132]]),.06)); H.mesh(T); }
    balustrade([[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ0+.3]],HC+.78,{h:1.35});
    { const D=[]; [[HX0+.3,HZ1-.3],[HX1-.3,HZ1-.3],[HX1-.3,HZ0+.3],[HX0+.3,HZ0+.3],[HX1-.3,-PW],[HX1-.3,PW],[3,HZ1-.3],[3,HZ0+.3],[HX1-.3,6.5],[HX1-.3,-6.5]].forEach(([x,z])=>H.bb(D,x-.4,x+.4,HC+.7,HC+2.4,z-.4,z+.4,H.shade(LIME[1],.04))); H.mesh(D); } }
}
// portico: stylobate, grand stair, columns, entablature and pediment; parts switch off for the stages
function portico(H,K,{cols=6,colTop=1,ped=1,stair=1,doors=1,team=1,roof=1}={}){ const {m,bx,bb,mesh,shade,pick,face,extrude,root,glaze}=H, {stone,rustic,band,cornice,column,copper,lampAt,S,L}=K;
  bx(HX1,PX,0,HP,-PW-.4,PW+.4,m.black); const FX=face('x',PX); rustic(FX,-PW-.4,PW+.4,0,HP,{ph:.8}); rustic(face('z',PW+.4),HX1,PX,0,HP,{ph:.8}); rustic(flip(face('z',-PW-.4)),HX1,PX,0,HP,{ph:.8});
  { const T=[]; for(let x=HX1;x<PX;x+=1.5) for(let z=-PW-.4;z<PW+.4;z+=1.5) bb(T,x+.03,Math.min(PX,x+1.5)-.03,HP-.06,HP+.04,z+.03,Math.min(PW+.4,z+1.5)-.03,shade(pick(GRAN),.06)); mesh(T); }
  if(stair){ const T=[]; for(let i=0;i<SN;i++){ const x=PX+(SN-1-i)*SRun, y=(i+1)*SR; for(let z=-8.4;z<8.4;z+=1.4) bb(T,x+.02,x+SRun+.02,y-SR,y,z+.02,Math.min(8.4,z+1.4)-.02,shade(pick(GRAN),.05)); } mesh(T); [-1,1].forEach(s=>{ const z=s*8.9; bx(PX,PX+SN*SRun+.2,0,HP+.3,z-.5,z+.5,m.black); stone(s>0?face('z',z+.5):flip(face('z',z-.5)),PX,PX+SN*SRun+.2,0,HP+.3,{cols:GRAN,ph:.8}); bb(S,PX-.2,PX+SN*SRun+.4,HP+.3,HP+.6,z-.6,z+.6,GRAN[2]); }); }
  // doors in the wall behind the columns
  if(doors){ const W=face('x',HX1); [-3.8,0,3.8].forEach(z=>{ glaze(W,z-1.2,z+1.2,HP,HP+5.6,2,3,{warm:.55,fr:0,d:.12}); const B=[]; W.bb(B,z-1.4,z+1.4,HP,HP+5.9,.05,.12,BRZ[1]); W.bb(B,z-1.5,z+1.5,HP+5.9,HP+6.4,0,.35,BRZ[0]); L.push(...B); W.bb(S,z-1.6,z+1.6,HP+6.4,HP+7.0,0,.3,LIME[2]); }); lampAt(W,-5.9,HP+4.6); lampAt(W,5.9,HP+4.6); }
  CZ.slice(0,cols).forEach(z=>column(CXc,z,HP,colTop?HE:HE-5));
  if(ped){ const F=face('x',PX-.2); bx(HX1,PX-.2,HE,HC-.4,-PW,PW,m.black); band(F,-PW-.2,PW+.2,HE,HE+.85,.3); band(F,-PW-.2,PW+.2,HE+.85,HC-.4,.2); cornice(F,-PW,PW,HC-.4,{k:1});
    [-1,1].forEach(s=>{ const G=s>0?face('z',PW):flip(face('z',-PW)); band(G,HX1,PX,HE,HE+.85,.3); band(G,HX1,PX,HE+.85,HC-.4,.2); cornice(G,HX1+.4,PX-.2,HC-.4,{k:1}); });
    if(team) H.trim(F,-PW+.6,PW-.6,HE+1.35,.26);
    // tympanum: ashlar cut to the raking line, a gilt cartouche, raking cornices, copper roof
    { const g=extrude([[-PW,HC+.8],[PW,HC+.8],[0,PK-.2]],PX-.6-HX1,m.black,0,root,0); g.rotation.y=-Math.PI/2; g.position.x=(HX1+PX-.6)/2; }
    const T=face('x',PX-.6); stone(T,-PW+1,PW-1,HC+.8,PK-.4,{top:z=>pedTop(z)-.55}); { const C=[]; T.bb(C,-1.3,1.3,HC+1.2,HC+2.8,.12,.3,GOLD); T.bb(C,-1,1,HC+1.45,HC+2.55,.3,.38,[240,236,222]); mesh(C); }
    [-1,1].forEach(s=>{ const B=[]; for(let i=0;i<3;i++) T.bar(B,[s*(PW+.3-i*.05),HC+.6+i*.25],[0,PK+.05+i*.25],.32,.5+i*.35,shade(LIME[i],.04)); mesh(B); });
    if(roof){ copper([HX1-.4,PK+.85,0],[PX-HX1+.3,0,0],[0,-(PK-HC)-.3,PW+.9]); copper([PX-.1,PK+.85,0],[-(PX-HX1+.3),0,0],[0,-(PK-HC)-.3,-(PW+.9)]); } else { const B=[]; for(let x=HX1;x<PX;x+=1.5) [-1,1].forEach(sg=>B.push([H.bg([x,PK,0],[x,HC+.4,sg*(PW+.3)],.14,.14,4),[168,84,52]])); B.push([H.bg([HX1,PK,0],[PX-.3,PK,0],.2,.2,4),[168,84,52]]); mesh(B); } }
}
// copper dome over the banking hall, on a short stone drum with round windows
function hallDome(H,K,{sheets=1}={}){ const {m,add,cy,dome,mesh,bg,shade,pick,at,GEO,bb}=H; const D=[]; for(let i=0;i<20;i++){ const t=i/20*2*Math.PI; D.push([at(GEO(2.0,2.2,.4),DX+Math.sin(t)*DR,DY+1.1,Math.cos(t)*DR,0,t,0),shade(pick(LIME),.05)]); if(i%2) D.push([at(GEO(.9,1.0,.1),DX+Math.sin(t)*(DR+.2),DY+1.15,Math.cos(t)*(DR+.2),0,t,0),[70,110,120]]); } mesh(D); add(cy(DR-.1,DR-.1,2.2,24),m.black,DX,DY+1.1,0); add(cy(DR+.35,DR+.35,.35,24),m.slab,DX,DY+2.35,0);
  if(sheets){ dome(DX,DY+2.5,0,DR,{q:COPR,n:20,rows:5,sy:.62}); } const R=[]; for(let i=0;i<10;i++){ const t=i/10*2*Math.PI; for(let j=0;j<5;j++){ const a=j/5*Math.PI/2,b=(j+1)/5*Math.PI/2; R.push([bg([DX+Math.sin(t)*DR*Math.cos(a)*1.01,DY+2.5+DR*.62*Math.sin(a),Math.cos(t)*DR*Math.cos(a)*1.01],[DX+Math.sin(t)*DR*Math.cos(b)*1.01,DY+2.5+DR*.62*Math.sin(b),Math.cos(t)*DR*Math.cos(b)*1.01],.1,.1,4),sheets?COPR[3]:[168,84,52]]); } } mesh(R);
  if(sheets){ add(cy(1.2,1.3,1.0,12),m.slab,DX,DY+2.5+DR*.62+.3,0); H.dome(DX,DY+2.5+DR*.62+.8,0,1.2,{q:COPR,n:10,rows:3}); } }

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

registerBuilding({ id:'office-classical', name:'Bank & Trust Headquarters', role:'Bank head office: domed banking hall with a portico and a clock tower · 3 × 3 tiles', dist:132, ty:22, seed:310,

build(H){
  const K=kit(H); towerWalls(H,K); mansard(H,K); cupola(H,K); hallWalls(H,K); portico(H,K); hallDome(H,K);
  const {bx,face,unit}=H; [[-15.2,QM,-7],[-4.4,QM,7.6]].forEach(([x,y,z])=>unit(x,y,z,1.6,.9,1.8,1)); K.flush();
},
// 1: footings and the granite plinth going in, the tower's first steel, stone and column drums on site
build1(H){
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
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), P=[];
  slabs(H);
  frameBox(H,QX0+.3,QX1-.3,QZ0+.3,QZ1-.3,.4,QE,NF+2,{step:3.6}); frameBox(H,QX0+QI,QX1-QI,QZ0+QI,QZ1-QI,QE,QM,1,{step:3.6});
  towerWalls(H,K,{upto:QB,faces:[0,1],cornice:0}); scaffold(face('z',QZ1),QX0+.3,QX1-.3,QB+SF*2.5,.5);
  hallWalls(H,K,{upto:HP,faces:[0,1,2,3]}); frameBox(H,HX0+.3,HX1-.3,HZ0+.3,HZ1-.3,HP,HC,2,{step:4.4,decks:1});
  portico(H,K,{cols:4,colTop:0,ped:0,doors:0});
  hallDome(H,K,{sheets:0});
  crane(H,1.2,-12.2,QM+4,13,5,-7.5,QE+1,(C,hx,hy,Z)=>{ for(let i=0;i<4;i++) bb(C,hx-3,hx+3,hy-.4+(i>>1)*.3,hy-.12+(i>>1)*.3,Z-.5+(i%2)*.6,Z-.1+(i%2)*.6,shade(PRIM[i%2],.1)); },-1);
  pallets(H,P,PX+2.4,-12,2); drums(H,P,PX+1,11.8,2); mesh(P);
  siteboard(17.4,11.6,0); K.flush();
},
// 3: stone on; the mansard sheeted but the cupola waits for its dome, the hall dome is ribs only, the pediment unroofed
build3(H){
  const {m,bx,bb,mesh,shade,pick,face,siteboard,scaffold}=H, K=kit(H), P=[];
  towerWalls(H,K); mansard(H,K,{dormers:0}); cupola(H,K,{dome:0,team:0});
  hallWalls(H,K,{faces:[1,2,3]}); { const F=face('z',HZ1); K.rustic(F,HX0,HX1,0,HP,{ph:.8}); K.stone(F,HX0,HX1,HP,HE-3.5); scaffold(F,HX0+.3,HX1-.3,HC-.8,.5); }
  portico(H,K,{roof:0}); hallDome(H,K,{sheets:0});
  crane(H,1.2,-12.2,QM+4,13,5,UX+.4,UD+1.5,(C,hx,hy,Z)=>{ for(let i=0;i<3;i++) bb(C,hx-1.6,hx+1.6,hy-.4+i*.28,hy-.14+i*.28,Z-1.2,Z+1.2,shade(COPR[i],.1)); },-1);
  pallets(H,P,PX+2.4,-12,1); mesh(P);
  siteboard(17.4,11.6,0); K.flush();
},
// destroyed 1: burnt out; the tower a ragged stone shell, roofs and cupola gone, the hall dome fallen in, two columns down across the stair
destroyed1(H){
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
  rubble(QX0,QX1,QZ0,QZ1,4,170,{ember:.08}); rubble(HX0,HX1,HZ0,HZ1,3.2,150,{ember:.1}); K.flush();
},
// destroyed 2: a low heap; three column stumps on the stylobate, the granite stair, a sheet of green copper dome in the rubble
destroyed2(H){
  const {m,bx,bb,mesh,shade,pick,face,scorch,rubble,broken,at,cy,PI}=H, K=kit(H);
  scorch(QX0,PX+3,HZ0,HZ1);
  portico(H,K,{cols:0,ped:0,doors:0,team:0}); [[0,5.5],[1,3.2],[4,7.2]].forEach(([i,h])=>K.column(CXc,CZ[i],HP,HP+h,CR,SOOTL));
  [[face('z',QZ1),QX0,QX1],[face('x',QX1),QZ0,QZ1]].forEach(([F,a,b])=>broken(F,a,b,s=>4+Math.max(0,Math.sin(s*.4))*5,{cols:SOOTL,t:.7}));
  { const C=[]; for(let j=0;j<3;j++) for(let i=0;i<5;i++){ const t=-.7+i*.35; C.push([at(H.GEO(1.5,.16,1.3),DX+2+Math.sin(t)*5-j*1.3,4.6-j*.9+Math.cos(t)*.6,-1+Math.cos(t)*1.2+i*1.3,.25,t,.35+j*.15),shade(pick(COPR),.15)]); } mesh(C); }
  rubble(QX0,QX1,QZ0,QZ1,7,280); rubble(HX0,HX1,HZ0,HZ1,5,220); rubble(HX1-1,PX,-PW,PW,3.6,60); K.flush();
},
}); }
