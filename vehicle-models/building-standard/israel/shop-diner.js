// Tel Aviv Café (il-shop-diner), 4 × 4 tiles: the Israeli counterpart of the Chrome Diner on the same plan.
// Kept: the long low car with rounded ends and a ribbon of big lit windows, the raised lantern along its roof, the glass entry on the sunlit
// front, the taller kitchen behind with its flue and cold store, the pole sign on the sunny corner with a coffee cup, a name board and a blinking arrow.
// Israeli: a white Bauhaus kiosk with round ends on a green tile foot, a green and white striped awning all the way round, the board בית קפה on the
// lantern, a kitchen in golden stone with solar water heaters on a pale flat roof, white posts, bougainvillea by the door.
{
// ---------- shared by every state (metres) ----------
const EV=6.3, WB=.95, WT=4.35, AY0=4.0, AY1=5.15, AD=1.35;                    // kiosk roof, window band, awning: hem, top, depth
const KI={x0:-3,x1:5,z0:-11.3,z1:10.0,r:3.7}, TI={x0:-1.5,x1:3.1,z0:-8.2,z1:6.8,r:2.1}, TE=8.7;      // kiosk, lantern on its roof
const VE={x0:4.6,x1:7.3,z0:-3.7,z1:.7,r:{pp:.9,pn:.9}}, VH=5.4;               // glass entry
const KT={x0:-11.6,x1:-2.6,z0:-8.6,z1:5.0}, KE=7.2, CO={x0:-11.0,x1:-5.8,z0:5.0,z1:8.6}, CE=4.6;   // kitchen, cold store
const PX=8.4, PZ=-10.0, PH=17.4, PRY=Math.PI/4, SX=-9.6, SZ=-5.6, SH=11.4;    // pole sign, flue
const GRT=[[38,112,82],[30,98,72],[48,126,92],[34,106,78]], AWN=[[42,124,84],[244,242,234]], SIGNG=[24,84,62], CUPD=[150,92,54], CREAM=[250,244,228], LT=[255,226,160];
const RF={ ki:{kind:'flat',...KI,y:EV,over:.22,p:.55,t:1.5,bh:.32}, ti:{kind:'flat',...TI,y:TE,over:.3,p:.3,t:1.4,band:0}, kt:{kind:'flat',...KT,y:KE,over:.28,p:.75,t:1.7,bh:.34}, ve:{kind:'flat',...VE,y:VH-.35,over:.32,p:.2,t:1.2,band:0} };
const atK=s=>s.n[0]<-.6&&s.a[1]>KT.z0-.6&&s.a[1]<KT.z1+.4, atV=s=>s.n[0]>.7&&(s.a[1]+s.b[1])/2>VE.z0-.5&&(s.a[1]+s.b[1])/2<VE.z1+.5;

const bits=(H,C)=>{ const {THREE,m,shade,pick,mesh,at,GEO,cy,face,bb,root,group,PI}=H, L0=[];
  // a slab between four top corners, t thick
  const hex=(L,P,t,q)=>{ const T=P,B=P.map(([x,y,z])=>[x,y-t,z]),c=[0,1,2].map(i=>(T.concat(B)).reduce((a,p)=>a+p[i],0)/8),pos=[],tri=(a,b,d)=>{ const u=[0,1,2].map(i=>b[i]-a[i]),v=[0,1,2].map(i=>d[i]-a[i]),n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],o=n[0]*(a[0]-c[0])+n[1]*(a[1]-c[1])+n[2]*(a[2]-c[2]); pos.push(...a,...(o>0?[...b,...d]:[...d,...b])); },quad=(a,b,d,e)=>{ tri(a,b,d); tri(a,d,e); }; quad(...T); quad(...B); for(let i=0;i<4;i++) quad(T[i],T[(i+1)%4],B[(i+1)%4],B[i]); const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.computeVertexNormals(); L.push([g,q]); };
  // striped awning round an outline: sloping cloth and a short hanging hem
  const awning=(o,y0,y1,d,{cols=AWN,w=.95,on=()=>1,val=.42,cloth=1,v=.06}={})=>{ const L=[],S=C.segs(o,0,w).filter(on); S.forEach((s,i)=>{ const a=Math.atan2(s.n[1],s.n[0]),na=[Math.cos(a-s.da/2),Math.sin(a-s.da/2)],nb=[Math.cos(a+s.da/2),Math.sin(a+s.da/2)],p=(P,n,k,y)=>[P[0]+n[0]*k,y,P[1]+n[1]*k],q=cols[i%cols.length]; if(cloth){ hex(L,[p(s.a,na,.1,y1),p(s.b,nb,.1,y1),p(s.b,nb,d,y0),p(s.a,na,d,y0)],.1,shade(q,v)); hex(L,[p(s.a,na,d-.06,y0+.02),p(s.b,nb,d-.06,y0+.02),p(s.b,nb,d+.03,y0+.02),p(s.a,na,d+.03,y0+.02)],val,shade(q,v)); } else if(i%2===0) C.beam(L,p(s.a,na,.1,y1),p(s.a,na,d,y0),.08,.08,[196,202,204]); if(!cloth) C.beam(L,p(s.a,na,d,y0),p(s.b,nb,d,y0),.08,.08,[196,202,204]); }); if(L.length) mesh(L); };
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0)=>{ const n=root.children.length; fn(); const K=root.children.slice(n),g=group(x,y,z); K.forEach(k=>g.add(k)); g.rotation.order='YXZ'; g.rotation.set(rx,ry,rz); return g; };
  // ragged standing remains of a wall round an outline
  const shell=(o,hf,cols,{y0=0,dy=.55,step=.95,on=()=>1}={})=>{ const L=[]; C.segs(o,0,step).filter(on).forEach((s,i)=>{ const h=hf((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2,i)+H.J(.5); for(let y=y0,j=0;y<h;y+=dy,j++) C.strip(L,[s],y,Math.min(h,y+dy)-.03,-.12,.08+H.R()*.05,()=>pick(typeof cols==='function'?cols(y):cols),{v:.2}); }); if(L.length) mesh(L); };
  // kiosk body: tile foot, ledge, windows, white wall to the roof
  const kiosk=({glass=1,wall=1,tiles=1}={})=>{ C.solid(KI,0,EV,m.black,-.06); const L=[],S=C.segs(KI,0,.62).filter(s=>!atK(s)); if(tiles) for(let j=0;j<2;j++) C.strip(L,S.slice(j),j*.43+.02,(j+1)*.43,0,.16,()=>pick(GRT),{v:.12,gap:.04}); C.strip(L,C.segs(KI,0,1.2),WB-.1,WB,0,.4,C.WHT,{v:.04}); mesh(L); if(glass) C.glassband(KI,WB,WT,{rows:2,w:1.35,core:0,warm:.24,post:1}); if(wall) C.box(KI,WT,EV,'white',{k:.7,core:0}); };
  const lantern=({glass=1}={})=>{ C.solid(TI,EV,TE,m.black,-.06); C.box(TI,EV,EV+.75,'white',{k:.6,core:0}); if(glass) C.glassband(TI,EV+.75,TE-.55,{rows:1,w:1.1,core:0,warm:.3,post:1}); C.box(TI,TE-.55,TE,'white',{k:.6,core:0}); };
  const kw=[[-9.6,5.2],[-7.2,5.2]], kb=[[-5.6,4.6],[-1.8,4.6],[2.0,4.6]], kn=[[-9.6,4.6],[-6.0,4.6]], KW=()=>({hz:[...C.holes(kw,1.3,1.5),[-5.2,-3.8,0,2.7]],hX:[...C.holes(kb,1.3,1.6),[2.9,4.3,0,2.6]],hZ:C.holes(kn,1.3,1.6)});
  const FK={z:face('z',KT.z1),b:C.flip(face('x',KT.x0)),n:C.flip(face('z',KT.z0)),x:face('x',KT.x1)};
  const signChaser=(L,pts,LTq=LT)=>{};
  // the pole sign in its own frame: x across, z toward the street
  const pole=({upto=1,boards=1,words=1,lit=1,team=1}={})=>stand(()=>{ const F=face('z',0),L=[],T=[],Q=[],h=PH*upto; F.bb(L,-1.9,1.9,0,.7,-1,1,shade(C.BETON[1],.05)); [-1.2,1.2].forEach(s=>{ for(let y=.7;y<h-.05;y+=1.8) F.bb(L,s-.2,s+.2,y+.01,Math.min(h,y+1.8)-.01,-.2,.2,shade(C.WHITEB[0],.05)); F.bb(L,s-.3,s+.3,.7,1.0,-.3,.3,GRT[0]); }); for(let y=1.6;y<Math.min(h,PH-1);y+=2.4) F.bb(L,-1.2,1.2,y,y+.16,-.12,.12,[206,210,208]); if(team&&h>6) [-1.2,1.2].forEach(s=>F.bb(T,s-.24,s+.24,4.4,5.1,-.24,.24,[1,1,1]));
    if(boards){ const y0=6.0,y1=8.6; for(let i=0;i<5;i++) F.bb(L,-3.0+i*1.08+.005,-1.92+i*1.08-.005,y0,y1,-.26,.26,shade(C.SIGNSAND,.07)); for(let i=0;i<4;i++) F.bb(L,-3.0-(i+1)*.42,-3.0-i*.42,y0+.1+i*.32,y1-.1-i*.32,-.22,.22,shade(C.SIGNSAND,.04)); [[-3.0,2.5,y1,y1+.16],[-3.0,2.5,y0-.16,y0],[2.4,2.56,y0-.16,y1+.16]].forEach(a=>F.bb(L,...a,-.32,.32,C.WHT));
      if(words){ if(lit){ [['blinkOn',[176,56,34],m.sign,true],['blinkOff',[112,82,56],m.any,false]].forEach(([n,q,mt,v])=>{ const A=[]; C.letters(A,F,-.35,y0+1.42,'פתוח',1.3,q,{d0:.26,d1:.42}); const g=mesh(A,mt); g.name=n; g.visible=v; }); for(let p=0;p<3;p++){ const A=[],B=[]; for(let s=2.2,k=0;s>-2.9;s-=.42,k++) if(k%3===p) [[A,LT],[B,[118,104,82]]].forEach(([M,q])=>F.bb(M,s-.09,s+.09,y0+.08,y0+.26,.26,.4,q)); const a=mesh(A,m.sign),b=mesh(B,m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; } } else C.letters(Q,F,-.35,y0+1.42,'פתוח',1.3,[176,56,34],{d0:.26,d1:.42}); }
      for(let i=0;i<7;i++) for(let j=0;j<2;j++) F.bb(L,-3.5+i+.01,-2.5+i-.01,9.4+j*1.65+.01,11.05+j*1.65-.01,-.3,.05,shade(SIGNG,.12)); if(words) C.hsign(F,0,11.05,'קפה',{size:1.62,bg:SIGNG,pad:.8}); else { for(let i=0;i<6;i++) F.bb(L,-3.3+i*1.1+.01,-2.2+i*1.1-.01,9.4,12.7,.05,.3,shade(SIGNG,.08)); }
      if(upto>=1){ const yc=PH-2.2,r=2.2; for(let i=0;i<3;i++) L.push([at(cy(r-.2-i*.45,r-.2-i*.45,.4+i*.06,28),0,yc,0,PI/2),shade(CUPD,.08)]); for(let i=0;i<20;i++){ const a=i/20*2*PI; L.push([at(GEO(.66,.26,.62),Math.cos(a)*r,yc+Math.sin(a)*r,0,0,0,a+PI/2),shade(CREAM,.05)]); }
        if(words){ [[-.95,.65,-.75,.35],[-.72,.42,-.98,-.75],[.65,1.12,-.02,.16],[.95,1.12,-.5,.16],[.55,1.12,-.55,-.38],[-1.3,1.0,-1.28,-1.08]].forEach(([a,b,c,d])=>F.bb(Q,a,b,yc+c,yc+d,.27,.45,CREAM)); [-.65,-.15,.35].forEach((s,i)=>{ F.bb(Q,s-.08,s+.08,yc+.55,yc+.95,.27,.42,CREAM); F.bb(Q,s+.06,s+.22,yc+.9,yc+1.3,.27,.42,CREAM); }); } } }
    mesh(L); if(Q.length) mesh(Q,m.sign); if(T.length) mesh(T,m.team); },PX,0,PZ,PRY);
  return {hex,awning,stand,shell,kiosk,lantern,kw,kb,kn,KW,FK,pole}; };

registerBuilding({ id:'il-shop-diner', name:'Tel Aviv Café', role:'White rounded kiosk with a striped awning · 4 × 4 tiles', dist:62, ty:6.2, seed:1131,
// פתוח (open) blinks off and on, and the bulbs under the arrow chase toward its tip, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const i=Math.round(t*12)%12, f=i%3, dark=i>=8; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } if(o.name==='blinkOn') o.visible=!dark; if(o.name==='blinkOff') o.visible=dark; }); } },

build(H){
  const {m,face,bb,mesh,shade,pick,unit,stack,add,cy,THREE,stairs,pdoor}=H, C=IL(H), B=bits(H,C), L=[], Q=[], F=B.FK;
  // ---------- the kiosk with its awning, and the lantern along the roof with the name board ----------
  B.kiosk(); B.awning(KI,AY0,AY1,AD,{on:s=>!atK(s)&&!atV(s)}); C.seamroof(RF.ki); B.lantern(); C.seamroof(RF.ti); C.hsign(face('x',TI.x1+.12),-.7,TE-.62,'בית קפה',{size:1.42,bg:SIGNG,pad:.7});
  { const S=C.segs(KI,.12,1.1).filter(s=>!atK(s)&&!atV(s)),G=[]; S.forEach((s,i)=>{ if(i%2) C.strip(G,[s],AY1+.12,AY1+.3,0,.2,LT,{v:.03,gap:.75}); }); mesh(G,m.sign); }
  // ---------- glass entry: rounded white corners, board with the pastries, steps, a bougainvillea ----------
  { const X=face('x',VE.x1), Z=face('z',VE.z1); C.solid(VE,0,VH-.4,m.black,-.05); C.glassband(VE,.3,3.35,{rows:2,w:1.05,core:0,warm:.5,post:1}); C.box(VE,3.35,VH-.35,'white',{k:.55,core:0}); C.ring(VE,.17,{h:.34,d:.1,q:GRT[0]}); C.seamroof(RF.ve); C.hsign(X,-1.5,4.3,'מאפים',{size:.72,bg:SIGNG,pad:.5}); [-2.05,-.95].forEach(s=>X.bb(L,s-.06,s+.06,1.3,2.3,.1,.26,[206,178,110])); stairs(X,-2.9,-.1,0,2,.17,.4,C.BETON[2]); bb(Q,VE.x1+.05,VE.x1+.3,2.9,3.2,-3.2,-3.0,LT); bb(Q,VE.x1+.05,VE.x1+.3,2.9,3.2,.0,.2,LT); C.planter(6.6,2.2,{kind:'boug',w:1.3,h:.8,round:1,cols:C.JERP,plant:.85}); }
  // ---------- kitchen in golden stone: deep small windows, shutters, heaters, flue, cooling units ----------
  { C.box(KT,0,KE,'stone',{k:.72,...B.KW()}); const o={style:'stone',k:.62,q:C.JERP[0],shut:C.GREENSH,nx:2,ny:2,warm:.25}; C.windows(F.z,B.kw,1.3,1.5,{...o,shut:null}); C.windows(F.b,B.kb,1.3,1.6,o); C.windows(F.n,B.kn,1.3,1.6,o); pdoor(F.z,-4.5,GRT[0],{w:1.2,h:2.6}); C.brow(F.z,-5.5,-3.5,2.9,{d:1.0}); pdoor(F.b,3.6,GRT[0],{w:1.2,h:2.5});
    const y=C.seamroof(RF.kt).top; C.solar(-4.7,-5.0,y,{n:3,k:1.12}); C.solar(-7.6,2.2,y,{n:2,k:1.12}); C.solar(-4.7,2.2,y,{n:2,k:1.12}); C.coolers(-10.2,.2,y,{n:2,k:1.0}); unit(-7.5,y,-1.5,2.0,1.2,2.4,1); stack(SX,SZ,SH,.55,{y0:y,band:0,q:[226,228,224]}); add(new THREE.ConeGeometry(.95,.55,14),m.plateG,SX,SH+.62,SZ); add(cy(.08,.08,.4,6),m.steel,SX,SH+.28,SZ); }
  // ---------- cold store: white panels ----------
  { C.box(CO,0,CE,'white',{k:.8,hz:[[-9.6,-7.8,0,2.6]]}); const Z=face('z',CO.z1); Z.bb(L,-9.6,-7.8,.05,2.55,.02,.22,[216,222,220]); Z.bb(L,-8.1,-7.95,1.0,1.7,.22,.36,[120,126,128]); C.flatroof({...CO,y:CE,p:.3,over:.15,band:0,t:1.6}); unit(-8.4,CE+.1,6.8,2.2,1.0,1.6,1); }
  B.pole(); mesh(L); mesh(Q,m.sign);
},

// 1: slab with its round ends, first green tiles, starter bars, first courses of stone, footing of the sign
build1(H){
  const {m,bb,mesh,shade,pick,siteboard,cy,at}=H, C=IL(H), B=bits(H,C), F=B.FK, L=[];
  [KI,KT,CO].forEach((o,i)=>{ C.solid(o,0,.4-i*.02,m.slab); C.paving(L,o,.36,.45,{t:1.7,cols:C.BETON}); }); C.strip(L,C.segs(KI,0,.62).filter((s,i)=>!atK(s)&&s.a[1]>-4),.02,.43,0,.16,()=>pick(GRT),{v:.12}); C.segs(KI,-.45,2.1).filter(s=>!atK(s)).forEach(s=>{ const [x,z]=s.a; L.push([at(cy(.2,.2,.9,9),x,.85,z),shade(pick(C.BETON),.1)]); [-1,1].forEach(e=>bb(L,x+e*.1-.03,x+e*.1+.03,1.2,2.2,z-.03,z+.03,C.REBAR)); });
  [[F.b,KT.z0,KT.z1],[F.n,KT.x0,KT.x1]].forEach(([f,a,b])=>{ f.bx(a+.05,b-.05,.3,1.7,-.45,-.02,m.slab); C.wall(f,a,b,.35,1.8,'stone',{k:.72}); }); F.z.bx(KT.x0+.05,-6,.3,.95,-.45,-.02,m.slab); C.wall(F.z,KT.x0,-6,.35,1.0,'stone',{k:.72});
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,-7.6+j*1.05,-6.6+j*1.05,.45+k*.45,.86+k*.45,-3+i*1.1,-2+i*1.1,shade(pick(C.JER),.14)); for(let k=0;k<4;k++) bb(L,.2,2.2,.45+k*.14,.57+k*.14,-6,-1.4,shade(pick(C.WOOD),.18));
  B.stand(()=>{ const M=[]; bb(M,-1.9,1.9,0,.7,-1,1,C.BETON[1]); [-1.2,1.2].forEach(x=>bb(M,x-.2,x+.2,.7,1.7,-.2,.2,C.WHITEB[0])); mesh(M); },PX,0,PZ,PRY); mesh(L); siteboard(-6,7.4,.4);
},

// 2: round concrete posts under a slab being cast, ribs of the lantern, stone climbing the kitchen frame, bare posts of the sign
build2(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face,cy,at,bg}=H, C=IL(H), B=bits(H,C), F=B.FK, L=[], c=()=>shade(pick(C.BETON),.1);
  [KI,KT,CO].forEach((o,i)=>{ C.solid(o,0,.4-i*.02,m.slab); C.paving(L,o,.36,.45,{t:1.7,cols:C.BETON}); }); const S=C.segs(KI,0,.62).filter(s=>!atK(s)); for(let j=0;j<2;j++) C.strip(L,S,j*.43+.02,(j+1)*.43,-.2,.16,()=>pick(GRT),{v:.12}); C.segs(KI,-.4,2.0).filter(s=>!atK(s)).forEach(s=>L.push([at(cy(.17,.17,EV-.8,9),s.a[0],(EV-.4)/2+.1,s.a[1]),c()]));
  C.roofframe({...RF.ki,ax:'z',part:.45,prop:3}); C.segs(TI,-.2,1.9).forEach(s=>L.push([at(cy(.12,.12,TE-EV,7),s.a[0],(EV+TE)/2,s.a[1]),c()])); { const M=[]; C.strip(M,C.segs(TI,0,1.2),TE-.35,TE,-.35,.05,()=>pick(C.BETON),{v:.1}); mesh(M); }
  C.cframe({...KT,x1:KT.x1-.5},[KE],{y0:.4,nx:2,nz:3,slabs:0,props:0}); C.solid({...KT,x0:KT.x0+.1,x1:KT.x1-.6,z0:KT.z0+.1,z1:KT.z1-.1},.4,3.6,m.black); C.box(KT,.4,3.9,'stone',{k:.72,core:0,...B.KW()}); C.roofframe({...RF.kt,ax:'z',part:.35,prop:2.8});
  [[KI.x1+.9,-2.8],[KI.x1+.9,-.2]].forEach(([x,z])=>bb(L,x-.16,x+.16,0,VH-.6,z-.16,z+.16,c())); C.solid(VE,0,.3,m.slab); mesh(L); scaffold(F.z,KT.x0,CO.x1,5.4); B.pole({upto:.9,boards:0,words:0,lit:0,team:0}); siteboard(6.6,5.6,0);
},

// 3: white walls, glass in at the shaded end, bare hoops where the awning will hang, half the roofs laid, blank boards on the sign
build3(H){
  const {m,bb,mesh,shade,pick,siteboard,scaffold,face,stack}=H, C=IL(H), B=bits(H,C), F=B.FK, L=[];
  B.kiosk({glass:0}); C.strip(L,C.segs(KI,0,1.35).filter(s=>!atK(s)),WB,WT,-.1,.1,[196,202,200],{v:.05,gap:1.18}); { const G=[]; C.strip(G,C.segs(KI,0,1.35).filter(s=>s.a[1]>5),WB+.05,WT-.05,0,.09,()=>shade(pick(H.GLASS),.3),{v:.1,gap:.14}); mesh(G,m.pane); } B.awning(KI,AY0,AY1,AD,{cloth:0,on:s=>!atK(s)&&!atV(s)}); C.roofframe({...RF.ki,ax:'z',part:.99}); B.lantern({glass:0}); C.roofframe({...RF.ti,ax:'z',part:.5,prop:.3});
  C.solid(VE,0,.3,m.slab); [[VE.x1-.3,VE.z0+.3],[VE.x1-.3,VE.z1-.3]].forEach(([x,z])=>bb(L,x-.14,x+.14,.3,VH-.6,z-.14,z+.14,shade(C.BETON[0],.1))); C.paving(L,{...VE,r:.9},VH-.6,VH-.35,{t:1.2,cols:C.BETON});
  C.box(KT,0,KE,'stone',{k:.72,...B.KW()}); C.windows(F.z,B.kw,1.3,1.5,{style:'stone',k:.62,q:C.JERP[0],nx:2,ny:2}); C.windows(F.b,B.kb,1.3,1.6,{style:'stone',k:.62,q:C.JERP[0],nx:2,ny:2}); { const y=C.roofframe({...RF.kt,ax:'z',part:.8,prop:.3}).top; stack(SX,SZ,SH-2.6,.55,{y0:y,band:0,q:[226,228,224]}); } C.box(CO,0,CE,'white',{k:.8,hz:[[-9.6,-7.8,0,2.6]]}); C.roofframe({...CO,kind:'flat',y:CE,p:.3,over:.15,part:.6,prop:.3});
  for(let k=0;k<3;k++) bb(L,-1.2,1.2,EV+.15+k*.16,EV+.29+k*.16,8,9.2,shade(AWN[k%2],.06)); mesh(L); scaffold(face('x',KI.x1),-9.6,-4.4,EV-.6,.3); B.pole({words:0,lit:0,team:0}); siteboard(6.6,5.6,0);
},

// burnt out: white shell ragged and sooty, rags of the awning on bent hoops, roofs in, the stone kitchen standing, the sign broken over the front
destroyed1(H){
  const {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,cy,GEO,PI,J}=H, C=IL(H), B=bits(H,C), F=B.FK, L=[], SW=C.soot(C.WHITEB), SJ=C.soot(C.JER), HEAP={cols:[...SW,...SJ,[60,54,50]]};
  scorch(KT.x0,KI.x1+2,KI.z0,KI.z1+1); C.solid(KI,0,.4,m.rub); C.solid(KT,0,.4,m.rub);
  const hf=(x,z)=>x>3&&z>-5&&z<2?.9:z<-6?5.2:z>6?4.2:2.4+Math.abs(Math.sin(z*.8))*1.5; B.shell(KI,hf,y=>y<.85?C.soot(GRT):SW,{on:s=>!atK(s)}); C.segs(KI,-.1,2.1).filter(s=>!atK(s)).forEach((s,i)=>L.push([at(cy(.12,.12,3.4+i%3,7),s.a[0],(3.4+i%3)/2,s.a[1],J(.05),0,J(.05)),[56,50,46]]));
  B.awning(KI,AY0-.5,AY1-.6,AD,{cols:[[50,74,54],[128,122,110]],v:.3,on:s=>!atK(s)&&(s.a[1]<-7||s.a[1]>7.6)&&Math.sin(s.a[0]*9+s.a[1]*5)>-.45}); C.brokenroof({...RF.ki,r:0,x0:KI.x0+.4,x1:KI.x1-.6,z0:-9,z1:-1.5,y:EV-1.5,keep:.5,drop:4,p:.3}); { const D=[]; C.paving(D,{...TI,z1:-2},0,.24,{t:1.5,cols:SW,on:(u,v)=>(u*7+v*5)%1>.2}); B.stand(()=>mesh(D),.6,3.4,4.0,.3,.16,-.3); }
  [[F.z,KT.x0,KT.x1,s=>s<-5?6.4:4.6,B.KW().hz],[F.b,KT.z0,KT.z1,s=>6.6-Math.max(0,s)*.35,B.KW().hX],[F.n,KT.x0,KT.x1,s=>6.8-Math.abs(s+8)*.3,B.KW().hZ],[F.x,KT.z0,KT.z1,s=>5.4+Math.sin(s)*.5,[]]].forEach(([f,a,b,h,q])=>C.brokenwall(f,a,b,h,{kind:'stone',cols:SJ,holes:q})); C.brokenroof({...RF.kt,y:KE-1.5,keep:.5,drop:5}); C.solar(-4.9,-5.4,KE-1.3,{n:2,k:1.12,burnt:1}); L.push([at(cy(.5,.55,6,12),SX,3.6,SZ,.14,0,.1),[74,68,62]]);
  C.brokenwall(face('z',CO.z1),CO.x0,CO.x1,s=>3.4-Math.abs(s+9.5)*.35,{kind:'white'}); C.brokenwall(face('x',CO.x1),CO.z0,CO.z1,s=>3.0,{kind:'white'}); C.brokenwall(C.flip(face('x',CO.x0)),CO.z0,CO.z1,s=>3.6,{kind:'white'});
  rubble(KI.x0+.6,KI.x1-.7,KI.z0+1,KI.z1-1,2.2,140,{ember:.08,...HEAP}); rubble(KT.x0+.4,KT.x1-.4,KT.z0+.4,KT.z1-.4,2.6,110,{ember:.06,...HEAP}); rubble(CO.x0+.4,CO.x1-.4,CO.z0,CO.z1-.4,1.4,40,HEAP);
  // the sign: one post standing with its scrap of team colour, the boards and the cup disc in front of the kiosk
  B.stand(()=>{ const M=[],T=[]; bb(M,-1.9,1.9,0,.7,-1,1,C.BLOCK[2]); bb(M,1.0,1.4,.7,8.2,-.2,.2,[126,122,114]); bb(M,-1.4,-1.0,.7,3.0,-.2,.2,[112,106,98]); M.push([bg([-1.2,3.0,0],[-2.6,.5,3.4],.2,.2,5),[112,106,98]]); bb(T,.96,1.44,4.4,5.1,-.24,.24,[1,1,1]); mesh(M); mesh(T,m.team); },PX,0,PZ,PRY);
  B.stand(()=>{ C.hsign(face('z',0),0,0,'קפה',{size:1.5,bg:[26,44,36],q:[132,124,108],frame:[84,78,70],pad:.7}); const M=[]; bb(M,-3,3,-1.5,1.5,-.25,.05,[44,40,36]); mesh(M); },PX-1.0,1.5,PZ+4.6,.75,-1.05,.1); B.stand(()=>{ const M=[]; for(let i=0;i<3;i++) M.push([at(cy(2.0-i*.45,2.0-i*.45,.4+i*.06,24),0,0,0,PI/2),shade([96,66,46],.1)]); for(let i=0;i<20;i++){ const a=i/20*2*PI; if(i%6) M.push([at(GEO(.66,.26,.62),Math.cos(a)*2.2,Math.sin(a)*2.2,0,0,0,a+PI/2),shade([136,128,114],.12)]); } [[-.95,.65,-.75,.35],[.95,1.12,-.5,.16],[-1.3,1.0,-1.28,-1.08]].forEach(([a,b,c,d])=>bb(M,a,b,c,d,.2,.42,[190,182,164])); mesh(M); },6.6,1.7,1.6,1.0,-.5,.4); mesh(L);
},

// low heap: green tile foot of the kiosk still drawing its round ends, stubs of the stone kitchen, the cup disc lying flat
destroyed2(H){
  const {m,bb,mesh,shade,pick,rubble,scorch,at,cy,GEO,PI}=H, C=IL(H), B=bits(H,C), F=B.FK, L=[], SW=C.soot(C.WHITEB), SJ=C.soot(C.JER), HEAP={cols:[...SW,...C.WHITEB.map(q=>C.K(q,.85)),...SJ,[60,54,50]]};
  scorch(KT.x0,KI.x1+2,KI.z0,KI.z1+1); C.solid(KI,0,.3,m.rub); C.solid(KT,0,.3,m.rub); B.shell(KI,(x,z,i)=>.8+Math.abs(Math.sin(i*.9))*1.2,y=>y<.8?C.soot(GRT).concat(GRT.map(q=>C.K(q,.7))):SW,{on:s=>!atK(s),dy:.42});
  [[F.b,KT.z0,KT.z1,s=>2.6-Math.max(0,s)*.2],[F.n,KT.x0,KT.x1,s=>2.2+Math.sin(s)*.4],[F.z,KT.x0,KT.x1,s=>1.2]].forEach(([f,a,b,h])=>C.brokenwall(f,a,b,h,{kind:'stone',cols:SJ})); rubble(KI.x0+.4,KI.x1-.4,KI.z0+.7,KI.z1-.7,1.7,220,HEAP); rubble(KT.x0+.2,KT.x1-.2,KT.z0+.2,KT.z1-.2,2.1,190,HEAP); rubble(CO.x0,CO.x1,CO.z0,CO.z1-.2,1.2,60,HEAP);
  B.stand(()=>{ const M=[]; bb(M,-1.9,1.9,0,.6,-1,1,C.BLOCK[2]); bb(M,1.0,1.4,.6,2.4,-.2,.2,[112,106,98]); mesh(M); },PX,0,PZ,PRY); L.push([at(cy(2.0,2.0,.42,24),PX-1.5,.25,PZ+4.4),shade([96,66,46],.1)]); for(let i=0;i<20;i++){ const a=i/20*2*PI; if(i%5) L.push([at(GEO(.66,.5,.26),PX-1.5+Math.cos(a)*2.1,.27,PZ+4.4+Math.sin(a)*2.1,0,PI/2-a,0),shade([140,132,118],.12)]); } mesh(L);
}});
}
