// Iranian tea house (ir-shop-diner), 4 × 4 tiles: the counterpart of the Chrome Diner on the same plan.
// Kept: the long low dining hall with rounded ends and a ribbon of big lit windows, the entry on the sunlit front, the taller kitchen behind with its vent
// tower and cold store, the pole sign on the sunny corner with a round picture, a name board and blinking letters over a row of running bulbs.
// Iranian: a giant brass samovar with its china teapot stands on the roof, a small tiled portal is the entry, coloured glass over the windows, a timber porch
// with carpeted seats, the vent is a wind tower, the cold store an old clay ice house, the board says چایخانه (tea house) under a glass of tea; the blinking word is باز (open).
{
// ---------- shared by every state (metres) ----------
const EV=6.2, WB=.95, WM=3.3, WT=4.15;                                                 // hall roof, window band: sill, foot of the coloured lights, head
const KI={x0:-3,x1:5,z0:-11.3,z1:10.0,r:3.7}, KT={x0:-11.6,x1:-2.6,z0:-9.4,z1:4.4}, KE=7.8;            // hall, kitchen
const SM=[1.0,3.7], SH=11.6;                                                           // samovar on the roof
const GZ=-3.1, GW=4.7, GH=10.2, GD=2.1;                                                 // portal
const PO=[.3,7.0,2.3,4.9];                                                              // porch: from, to, depth, height
const YK=[-8.5,7.2,2.85,7.6];                                                           // ice house
const PX=8.4, PZ=-9.6, PH=17.6, PRY=Math.PI/4, FL=[-9.9,2.6,15.4,2.3];                 // pole sign, wind tower over the ovens
const LT=[255,226,160], BRASS=[[226,168,58],[212,150,46],[238,186,78],[202,140,42]], DKB=[120,76,26], CHINA=[[250,246,236],[240,234,222]], ROSE=[206,54,58];
const RF={ ki:{kind:'flat',...KI,y:EV,over:.16,p:.6,t:1.5,bh:.3}, kt:{kind:'flat',...KT,y:KE,over:.24,p:.7,t:1.6,bh:.3,merlons:{w:.95,h:.75}} };
const atK=s=>s.n[0]<-.6&&s.a[1]>KT.z0-.6&&s.a[1]<KT.z1+.4, atG=s=>s.n[0]>.9&&Math.abs((s.a[1]+s.b[1])/2-GZ)<GW/2+.2;

const kit=H=>{ const C=IR(H), {THREE,m,R,J,shade,pick,mesh,at,bg,GEO,cy,face,bb,block,root,group,PI}=H, {flip}=C, FX=face('x',KI.x1), KX=face('x',KT.x1), KZ=face('z',KT.z1), KB=flip(face('x',KT.x0)), KN=flip(face('z',KT.z0));
  const stand=(fn,x,y,z,ry=0,rx=0,rz=0)=>C.lay(fn,[x,y,z],[rx,ry,rz]);
  // round body from a list of [radius, height]; flute: every other strip pushed in and darker; on(i,j) leaves plates out
  const lathe=(x,y,z,P,{n=18,cols=BRASS,flute=0,on=null,mt=m.any,v=.1,k=1}={})=>{ const p=C.painter(), pt=(i,j,d)=>{ const a=i/n*2*PI,r=Math.max(.01,P[j][0]+d); return [x+Math.cos(a)*r,y+P[j][1],z+Math.sin(a)*r]; }; for(let j=0;j<P.length-1;j++) for(let i=0;i<n;i++){ if(on&&!on(i,j)) continue; const f=flute&&i%2, d=f?-flute:0, q=shade(C.K(pick(cols),(f?.86:1.04)*k),v), c=[x,y+(P[j][1]+P[j+1][1])/2-(P[j+1][0]<P[j][0]?.8:-.4),z]; p.poly([pt(i+.02,j,d),pt(i+.98,j,d),pt(i+.98,j+1,d),pt(i+.02,j+1,d)],q,c); p.poly([pt(i,j,-.12),pt(i+1,j,-.12),pt(i+1,j+1,-.12),pt(i,j+1,-.12)],DKB,c); if(flute&&i%2===0) [[i+.02],[i+.98]].forEach(([u])=>p.poly([pt(u,j,0),pt(u,j,-.14),pt(u,j+1,-.14),pt(u,j+1,0)],C.K(cols[1],.7),pt(i+.5,j,-.3))); } p.done(mt); };
  // giant samovar at the origin: tiled plinth, brass foot, fluted belly, crown with a china teapot, handles, tap toward the camera
  const samovar=({pot=1,plinth=1,on=null,k=1}={})=>{ const L=[], q=(a=1)=>shade(C.K(pick(BRASS),a*k),.08); if(plinth){ bb(L,-2.3,2.3,0,.35,-2.3,2.3,C.BASE[0]); block(-2.0,2.0,-2.0,2.0,.3,1.3,m.black); [face('x',2.0),face('z',2.0),flip(face('x',-2.0)),flip(face('z',-2.0))].forEach(F=>C.tile(F,-2.0,2.0,.35,1.3,{pat:'chain',size:.95,ny:1})); bb(L,-2.2,2.2,1.3,1.55,-2.2,2.2,C.CREAM[0]); }
    const y=1.55; [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([at(new THREE.SphereGeometry(.42,8,6),a*1.45,y+.3,b*1.45),q()])); bb(L,-1.75,1.75,y+.45,y+.75,-1.75,1.75,q(.95)); lathe(0,y+.75,0,[[1.5,0],[1.05,.35],[.8,.8],[1.05,1.15]],{on,k});
    lathe(0,y+1.9,0,[[1.05,0],[1.9,.45],[2.42,1.2],[2.68,2.2],[2.72,3.0],[2.45,3.75]],{n:32,flute:.08,on,k}); lathe(0,y+5.65,0,[[2.62,0],[2.62,.28],[1.9,.75],[1.35,1.0]],{n:24,on,k}); L.push([at(cy(2.78,2.78,.22,28),0,y+1.9+2.55,0),q(1.08)]);
    if(!on||pot){ lathe(0,y+6.6,0,[[1.35,0],[1.5,.3],[1.0,.45],[1.0,.95],[1.45,1.25],[1.45,1.4],[.5,1.45]],{n:18,k}); }
    [-1,1].forEach(e=>{ const u=[e*.707,-e*.707]; L.push([at(new THREE.TorusGeometry(.72,.17,7,16),u[0]*2.95,y+5.0,u[1]*2.95,0,PI/4,0),q(.9)]); L.push([at(cy(.26,.26,.5,8),u[0]*2.7,y+5.6,u[1]*2.7),C.WALNUT[0]]); });
    { const d=.707; L.push([bg([d*2.4,y+2.75,d*2.4],[d*3.6,y+2.65,d*3.6],.2,.17,8),q()],[bg([d*3.5,y+2.7,d*3.5],[d*3.62,y+1.95,d*3.62],.18,.15,8),q()],[bg([d*3.3,y+2.8,d*3.3],[d*3.3,y+3.45,d*3.3],.12,.1,8),q()]); L.push([at(GEO(.9,.2,.24),d*3.3,y+3.5,d*3.3,0,PI/4,0),q(1.05)]); }
    if(pot){ const Y=y+8.05; lathe(0,Y,0,[[.75,0],[1.2,.4],[1.28,.85],[.95,1.3],[.6,1.45]],{n:16,cols:CHINA,v:.05}); lathe(0,Y+1.45,0,[[.68,0],[.45,.28],[.1,.42]],{n:12,cols:CHINA,v:.05}); L.push([at(new THREE.SphereGeometry(.2,8,6),0,Y+1.95,0),ROSE],[at(cy(1.31,1.31,.14,20),0,Y+.62,0),ROSE],[bg([.75,Y+.55,-.75],[1.45,Y+1.35,-1.45],.2,.12,7),CHINA[0]],[at(new THREE.TorusGeometry(.52,.13,6,12),-.98,Y+.75,.98,0,PI/4,0),CHINA[1]]); for(let i=0;i<7;i++){ const a=i/7*2*PI+.3; L.push([at(new THREE.SphereGeometry(.2,7,5),Math.cos(a)*1.2,Y+.93,Math.sin(a)*1.2),i%2?ROSE:C.TURQ[1]]); } }
    mesh(L); };
  // rounded hall: tiled foot, long window with coloured top lights, pale plaster, tile band
  const hall=({glass=1,wall=1,tile=1,raw=0}={})=>{ C.solid(KI,0,EV,m.black,-.06); const L=[],S=C.segs(KI,0,.62).filter(s=>!atK(s)); if(tile) for(let j=0;j<2;j++) C.strip(L,S.slice(j),j*.43+.02,(j+1)*.43,0,.16,()=>pick(C.TURQ),{v:.12,gap:.04}); C.strip(L,C.segs(KI,0,1.2),WB-.1,WB,0,.42,C.WALNUT[1],{v:.05}); C.strip(L,C.segs(KI,0,1.2),WM-.08,WM+.08,0,.24,C.WALNUT[0],{v:.05}); C.strip(L,C.segs(KI,0,1.2),WT-.02,WT+.16,0,.42,C.WALNUT[1],{v:.05}); mesh(L);
    if(glass){ C.glassband(KI,WB,WM,{rows:1,w:1.35,core:0,warm:.42,post:0}); const G=[],W=[],T=C.segs(KI,0,.66); C.strip(G,T,WM+.08,WT,-.02,.1,(()=>{ let i=0; return ()=>C.ORO[(i++*3)%5]; })(),{v:.12,gap:.12}); mesh(G,m.pane); T.forEach((s,i)=>{ if(i%2===0) C.strip(W,[{...s,b:[s.a[0]+(s.b[0]-s.a[0])*.22,s.a[1]+(s.b[1]-s.a[1])*.22]}],WB,WT,0,.24,C.WALNUT[0],{v:.08}); }); mesh(W); }
    if(wall){ C.box(KI,WT+.1,EV,raw?'buff':'trav',{k:.6,core:0,...(raw?{cols:C.RAW}:{})}); if(!raw) C.friezering(KI,EV-.72,{h:.78,g:.04}); } };
  const A1=[[-9.4,3.0],[-5.6,3.0]], B1=[[-7,2.6],[-3.4,2.6],[.2,2.6]], N1=[[-9.4,2.6],[-6.4,2.6]], WS=[1.5,2.9];
  const kitchen=({glass=1,raw=0,h=KE}={})=>{ const k=raw?{cols:C.RAW,k:.68}:{k:.68}, o={glass:raw?0:glass,warm:.25,...(raw?{tile:0,ring:C.RAW}:{})}; C.solid(KT,0,h,m.black,-.05); C.wall(KZ,KT.x0,KT.x1,.02,h,'buff',{...k,holes:C.archholes(A1,...WS)}); C.wall(KB,KT.z0,KT.z1,.02,h,'buff',{...k,holes:C.archholes(B1,...WS)}); C.wall(KN,KT.x0,KT.x1,.02,h,'buff',{...k,holes:C.archholes(N1,...WS)}); C.wall(KX,KT.z0,KT.z1,Math.min(EV,h-.5),h,'buff',k); C.archwins(KZ,A1,...WS,o); C.archwins(KB,B1,...WS,o); C.archwins(KN,N1,...WS,o); if(!raw) C.friezering(KT,KE-.8,{h:.85,g:.04}); };
  // clay ice house: a cone in rings with a low arched door
  const ice=(h=YK[3],{on=null,cols=C.MUD,door=1}={})=>{ const [x,z,r]=YK, n=Math.round(6*h/YK[3]), r1=.7, rr=t=>r-(r-r1)*Math.pow(t/YK[3],1.12); if(!on) H.add(cy(rr(h)-.2,r-.15,h-.1,20),m.black,x,h/2,z); for(let i=0;i<n;i++){ const y0=i*YK[3]/6,y1=(i+1)*YK[3]/6; C.shell(C.conemap(x,z,rr(y0),rr(y1)+.12,y0,y1),0,2*PI*rr(y0),y0,y1,{len:1.1,h:.64,cols,closed:1,gap:.02,v:.08,k0:on?-.5:-.15,on:on&&((u,v)=>on(u/rr(y0),v)),back:0}); } const L=[]; for(let i=1;i<=n;i++){ const y=i*YK[3]/6; if(!on) L.push([at(cy(rr(y)+.26,rr(y)+.3,.2,24),x,y,z),shade(C.MUD[2],.06)]); } if(h===YK[3]&&!on) L.push([at(new THREE.SphereGeometry(r1+.1,10,6,0,2*PI,0,PI/2),x,h,z),C.MUD[1]],[at(cy(.22,.3,.5,8),x,h+.75,z),C.TURQ[1]]); if(L.length) mesh(L); if(door){ const F=face('z',z+r-.35); F.bx(x-.95,x+.95,0,2.9,-1,.02,m.black); C.wall(F,x-.95,x+.95,0,2.9,'mud',{k:.6,holes:C.archholes([[x,.05]],1.0,2.1)}); C.archwins(F,[[x,.05]],1.0,2.1,{fill:'lattice',sill:0}); } };
  const portal=o=>C.iwan(FX,GZ,GW,GH,{d:GD,bk:1.0,yb:EV+.7,b:.52,aw:2.9,ah:6.2,...o});
  // timber porch: three posts, seats with carpets and bolsters
  const porch=({part='done',seats=1}={})=>{ C.talar(FX,PO[0],PO[1],.35,PO[3]-.35,{n:3,d:PO[2],rail:0,part,hang:0,r:.17}); if(!seats) return; const L=[]; [1.95,5.35].forEach((s,i)=>{ FX.bb(L,s-1.25,s+1.25,.35,.85,.35,2.0,C.WALNUT[1]); FX.bb(L,s-1.15,s+1.15,.85,.97,.4,2.0,C.CARP[i]); FX.bb(L,s-.7,s+.7,.97,1.02,.7,1.7,C.CREAM[0]); FX.bb(L,s-.45,s+.45,1.02,1.06,.85,1.55,C.TEAL[1]); FX.bb(L,s-1.15,s+1.15,.97,1.35,.35,.65,C.OCHRE[1]); FX.bb(L,s-1.2,s+1.2,.2,.86,2.0,2.1,C.CARP[2]); [-.8,0,.8].forEach(o=>FX.bb(L,s+o-.22,s+o+.22,.32,.74,2.1,2.14,C.OCHRE[0])); }); mesh(L); };
  // pole sign in its own frame: x across, z toward the street
  const pole=({upto=1,boards=1,words=1,lit=1,team=1}={})=>stand(()=>{ const F=face('z',0),L=[],T=[],Q=[],h=PH*upto; F.bb(L,-1.9,1.9,0,.7,-1,1,C.BASE[1]); [-1.2,1.2].forEach(s=>{ for(let y=.7;y<h-.05;y+=.9) F.bb(L,s-.3,s+.3,y+.01,Math.min(h,y+.9)-.01,-.3,.3,shade(pick(((y/.9)|0)%3===1?C.TURQ:C.BUFF),.1)); }); for(let y=1.6;y<Math.min(h,PH-1);y+=2.4) F.bb(L,-1.2,1.2,y,y+.16,-.12,.12,C.WALNUT[0]); if(team&&h>6) [-1.2,1.2].forEach(s=>{ F.bb(T,s-.36,s+.36,4.5,5.1,-.36,.36,[1,1,1]); [4.4,5.1].forEach(y=>F.bb(L,s-.38,s+.38,y,y+.1,-.38,.38,C.CREAM[0])); });
    if(boards){ const y0=6.0,y1=8.5; for(let i=0;i<6;i++) F.bb(L,-2.7+i*.9+.005,-1.8+i*.9-.005,y0,y1,-.26,.26,shade(C.CREAM[2],.05)); [[-2.9,2.9,y1,y1+.18],[-2.9,2.9,y0-.18,y0],[2.7,2.9,y0-.1,y1+.1],[-2.9,-2.7,y0-.1,y1+.1]].forEach(a=>F.bb(L,...a,-.32,.34,C.TURQ[1]));
      if(words){ if(lit){ [['blinkOn',[190,44,32],m.sign,true],['blinkOff',[112,82,56],m.any,false]].forEach(([n,q,mt,v])=>{ const A=[]; C.letters(A,F,0,y0+1.45,'باز',1.45,q,{d0:.26,d1:.42}); const g=mesh(A,mt); g.name=n; g.visible=v; }); for(let p=0;p<3;p++){ const A=[],B=[]; for(let s=2.4,k=0;s>-2.6;s-=.42,k++) if(k%3===p) [[A,LT],[B,[118,104,82]]].forEach(([M,q])=>F.bb(M,s-.11,s+.11,y0+.08,y0+.3,.26,.42,q)); const a=mesh(A,m.sign),b=mesh(B,m.any); a.name='chaseOn'+p; b.name='chaseOff'+p; b.visible=false; } } else C.letters(Q,F,0,y0+1.45,'باز',1.45,[190,44,32],{d0:.26,d1:.42}); }
      F.bx(-3.4,3.4,9.6,12.4,-.3,.05,m.dark); if(words) C.hsign(F,0,11.0,'چایخانه',{size:1.32,pad:.5}); else { for(let i=0;i<6;i++) F.bb(L,-3.4+i*1.133+.01,-2.27+i*1.133-.01,9.5,12.5,.05,.3,shade(C.TEAL[0],.08)); }
      if(upto>=1){ const yc=PH-2.3,r=2.35; for(let i=0;i<3;i++) L.push([at(cy(r-.2-i*.45,r-.2-i*.45,.4+i*.06,28),0,yc,0,PI/2),shade([150,34,38],.06)]); for(let i=0;i<20;i++){ const a=i/20*2*PI; L.push([at(GEO(.72,.3,.66),Math.cos(a)*r,yc+Math.sin(a)*r,0,0,0,a+PI/2),shade(i%2?C.CREAM[0]:C.TURQ[1],.05)]); }
        // glass of tea with its waist, on a saucer with two sugar lumps
        if(words){ [[.62,1.05,.75],[.5,.75,.4],[.42,.4,.05],[.56,.05,-.4],[.64,-.4,-.75]].forEach(([w,a,b],i)=>F.bb(Q,-w,w,yc+b,yc+a,.27,.45,i?[226,104,28]:C.CREAM[0])); [[-1,.5],[1,.5]].forEach(([e])=>F.bb(Q,e*.72-.07,e*.72+.07,yc-.7,yc+1.0,.27,.42,C.CREAM[0])); F.bb(Q,-1.3,1.3,yc-1.0,yc-.8,.27,.5,C.CREAM[0]); F.bb(Q,-.9,.9,yc-1.2,yc-1.0,.27,.46,C.CREAM[1]); } } }
    mesh(L); if(Q.length) mesh(Q,m.sign); if(T.length) mesh(T,m.team); },PX,0,PZ,PRY);
  const vent=o=>C.badgir(FL[0],FL[1],FL[2],{w:FL[3],kind:'mud',slots:3,head:.46,...o});
  const slabs=()=>{ const L=[]; [KI,KT].forEach((o,i)=>{ C.solid(o,0,.4-i*.02,m.slab); C.paving(L,o,.36,.45,{t:1.7,cols:C.CONCS}); }); H.add(cy(YK[2],YK[2],.4,20),m.slab,YK[0],.2,YK[1]); FX.bx(PO[0],PO[1],0,.33,0,PO[2],m.slab); mesh(L); };
  return {C,FX,KX,KZ,KB,KN,stand,lathe,samovar,hall,kitchen,ice,portal,porch,pole,vent,slabs,A1,B1,N1,WS}; };

registerBuilding({ id:'ir-shop-diner', name:'Iranian Tea House', role:'Tea house with a giant brass samovar on the roof · 4 × 4 tiles', dist:62, ty:6.2, seed:1131,
// باز (open) blinks off and on, and the bulbs under it chase along the board, one in three dark at a time
anim:{ frames:12, fps:6, run(root,t){ const i=Math.round(t*12)%12, f=i%3, dark=i>=8; root.traverse(o=>{ const r=/^chase(On|Off)(\d)$/.exec(o.name); if(r){ const off=+r[2]===f; o.visible=r[1]==='On'?!off:off; } if(o.name==='blinkOn') o.visible=!dark; if(o.name==='blinkOff') o.visible=dark; }); } },

build(H){
  const K=kit(H), {C,FX,KZ}=K, {bb,mesh,m,face}=H, L=[], Q=[]; FX.bx(PO[0],PO[1],0,.33,0,PO[2],m.slab);
  K.hall(); const y=C.seamroof(RF.ki).top; C.lay(()=>K.samovar(),[SM[0],y,SM[1]]); C.skydome(1.0,-8.0,y,1.7,{cols:'brick'}); K.portal({merlons:1,team:1}); K.porch();
  { const F=face('x',KI.x1+GD); C.hsign(F,GZ,7.72,'چای',{size:.92,pad:.36}); }
  K.kitchen(); const t=C.seamroof(RF.kt).top; K.vent({y0:t-.1}); C.evapcoolers(-5.2,1.6,t,{n:2,k:.95}); C.evapcoolers(-5.2,-6.6,t,{n:2,k:.95}); C.skydome(-8.6,-1.6,t,1.6,{cols:'brick'}); C.watertanks(-9.6,-6.6,t,{n:1,k:.95});
  K.ice(); C.doors(KZ,-3.9,1.2,2.5); K.pole(); C.planter(5.9,8.5,{w:1.25}); [GZ-2.0,GZ+2.0].forEach(s=>{ const F=face('x',KI.x1+GD); F.bb(L,s-.1,s+.1,3.4,3.55,.1,.6,C.WALNUT[0]); F.bb(Q,s-.2,s+.2,2.8,3.4,.3,.7,LT); }); mesh(L); mesh(Q,m.sign);
},

// 1: slabs with their round ends, first turquoise tiles, raw brick at the edges, first ring of the ice house, footing of the sign
build1(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard,cy,at}=H, L=[]; K.slabs(); C.strip(L,C.segs(KI,0,.62).filter(s=>!atK(s)&&s.a[1]>-4),.02,.43,0,.16,()=>pick(C.TURQ),{v:.12}); C.segs(KI,-.45,2.1).filter(s=>!atK(s)).forEach(s=>{ const [x,z]=s.a; L.push([at(cy(.2,.2,.9,9),x,.85,z),shade(pick(C.CONCS),.1)]); [-1,1].forEach(e=>bb(L,x+e*.1-.03,x+e*.1+.03,1.2,2.2,z-.03,z+.03,C.REBAR)); });
  [[K.KB,KT.z0,KT.z1,1.9],[K.KN,KT.x0,KT.x1,1.7],[K.KZ,KT.x0,-6,1.1]].forEach(([f,a,b,h])=>{ f.bx(a+.05,b-.05,.3,h-.1,-.45,-.02,m.slab); C.wall(f,a,b,.35,h,'buff',{k:.68,cols:C.RAW}); }); K.ice(1.3,{door:0}); [GZ-GW/2,GZ+GW/2-.9].forEach(s=>{ K.FX.bx(s,s+.9,0,1.7,0,GD,m.slab); C.wall(H.face('x',KI.x1+GD),s,s+.9,0,1.9,'buff',{k:.68,cols:C.RAW}); C.wall(H.face('z',s+.9),KI.x1,KI.x1+GD,0,1.9,'buff',{k:.68,cols:C.RAW}); });
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,-7.6+j*1.05,-6.6+j*1.05,.45+k*.45,.86+k*.45,-3+i*1.1,-2+i*1.1,shade(pick(C.RAW),.14)); for(let k=0;k<4;k++) bb(L,.2,2.2,.45+k*.14,.57+k*.14,-6,-1.4,shade(pick(C.WOOD),.18));
  K.stand(()=>{ const M=[]; bb(M,-1.9,1.9,0,.7,-1,1,C.BASE[1]); [-1.2,1.2].forEach(x=>bb(M,x-.3,x+.3,.7,1.9,-.3,.3,C.RAW[0])); mesh(M); },PX,0,PZ,PRY); mesh(L); siteboard(-7.4,8.4-10,.45);
},

// 2: round posts under a slab being cast, raw brick kitchen, bare portal arch, posts of the porch, legs and hoops of the samovar standing on the roof
build2(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,cy,at,bg,PI}=H, L=[], c=()=>shade(pick(C.CONCS),.1); K.slabs(); const S=C.segs(KI,0,.62).filter(s=>!atK(s)); for(let j=0;j<2;j++) C.strip(L,S,j*.43+.02,(j+1)*.43,-.2,.16,()=>pick(C.TURQ),{v:.12}); C.segs(KI,-.4,2.0).filter(s=>!atK(s)).forEach(s=>L.push([at(cy(.17,.17,EV-.8,9),s.a[0],(EV-.4)/2+.1,s.a[1]),c()]));
  C.roofframe({...RF.ki,merlons:0,ax:'z',part:.45,prop:3}); K.kitchen({raw:1,h:5.8}); C.roofframe({...RF.kt,merlons:0,ax:'z',part:.35,prop:1.8}); K.vent({y0:5.4,part:'frame'}); K.portal({part:'frame'}); K.porch({part:'frame',seats:0}); K.ice(3.9,{door:0});
  { const y=EV+.1,[x,z]=SM,q=()=>shade(pick(BRASS),.1),P=[[1.0,2.6],[2.0,3.4],[2.6,4.8],[2.7,6.0],[2.3,7.4]]; bb(L,x-2,x+2,y,y+1.3,z-2,z+2,C.RAW[0]); [[-1,-1],[1,-1],[-1,1],[1,1]].forEach(([a,b])=>L.push([bg([x+a*1.4,y+1.2,z+b*1.4],[x+a*.5,y+2.7,z+b*.5],.16,.14,6),q()])); P.forEach(([r,h])=>L.push([at(new H.THREE.TorusGeometry(r,.11,6,24),x,y+h,z,PI/2),q()])); for(let i=0;i<12;i++){ const a=i/12*2*PI; for(let j=0;j<4;j++) L.push([bg([x+Math.cos(a)*P[j][0],y+P[j][1],z+Math.sin(a)*P[j][0]],[x+Math.cos(a)*P[j+1][0],y+P[j+1][1],z+Math.sin(a)*P[j+1][0]],.09,.09,5),q()]); } }
  mesh(L); scaffold(K.KZ,KT.x0+6,KT.x1-.2,6.2); K.pole({upto:.9,boards:0,words:0,lit:0,team:0}); siteboard(6.4,8.6,0);
},

// 3: plastered hall without glass, kitchen done, portal tiled half way, the brass belly of the samovar on, its shoulder and teapot still missing
build3(H){
  const K=kit(H), {C}=K, {m,bb,mesh,shade,pick,siteboard,scaffold,face}=H, L=[]; K.hall({glass:0}); { const G=[]; C.strip(G,C.segs(KI,0,1.35).filter(s=>s.a[1]>5),WB+.05,WM-.05,0,.09,()=>shade(pick(H.GLASS),.3),{v:.1,gap:.14}); mesh(G,m.pane); } const y=C.seamroof({...RF.ki,merlons:0,band:0}).top;
  C.lay(()=>K.samovar({pot:0,on:(i,j)=>true}),[SM[0],y,SM[1]]); K.portal({tiled:.5}); K.porch({seats:0}); K.FX.bx(PO[0],PO[1],0,.33,0,PO[2],m.slab); K.kitchen({glass:0}); const t=C.roofframe({...RF.kt,merlons:0,ax:'z',part:.8,prop:.3}).top; K.vent({y0:KE,part:'frame'}); K.ice();
  { const [x,z]=SM; [-2.95,2.95].forEach(a=>[-2.95,2.95].forEach(b=>bb(L,x+a-.07,x+a+.07,y,y+8.6,z+b-.07,z+b+.07,[176,182,186]))); [3.2,6.2].forEach(h=>{ [[-3,-2.4,-3,3],[-3,3,-3,-2.4]].forEach(([a,b,c,d])=>bb(L,x+a,x+b,y+h,y+h+.12,z+c,z+d,[196,150,92])); [[2.88,3.02,-3,3],[-3,3,2.88,3.02]].forEach(([a,b,c,d])=>bb(L,x+a,x+b,y+h,y+h+.12,z+c,z+d,[224,170,40])); }); }
  mesh(L); K.pole({words:0,lit:0,team:0}); siteboard(6.4,8.8,0);
},

// burnt out: hall ragged and sooty, roofs in, portal broken, the samovar tipped off its plinth over the front with a dent in its belly, sign broken
destroyed1(H){
  const K=kit(H), {C,KX,KZ,KB,KN}=K, {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,cy,GEO,PI,J,R}=H, L=[], ST=C.soot(C.TRAV), HP={cols:C.HEAP}; scorch(KT.x0,KI.x1+3,KI.z0,KI.z1+.6); C.solid(KI,0,.4,m.rub); C.solid(KT,0,.4,m.rub);
  const hf=(x,z)=>x>3&&z>1&&z<6.4?1.4:z<-6?5.4:z>6?4.6:3.2+Math.abs(Math.sin(z*.8))*1.2; C.segs(KI,0,.95).filter(s=>!atK(s)&&!atG(s)).forEach(s=>{ const h=hf((s.a[0]+s.b[0])/2,(s.a[1]+s.b[1])/2)+J(.5); for(let y=0;y<h;y+=.55) C.strip(L,[s],y,Math.min(h,y+.55)-.03,-.12,.08+R()*.05,()=>pick(y<.85?C.soot(C.TURQ):ST),{v:.2}); }); C.segs(KI,-.1,2.1).filter(s=>!atK(s)).forEach((s,i)=>L.push([at(cy(.12,.12,3.4+i%3,7),s.a[0],(3.4+i%3)/2,s.a[1],J(.05),0,J(.05)),[56,50,46]]));
  C.brokenroof({...RF.ki,r:0,x0:KI.x0+.4,x1:KI.x1-.6,z0:-9.6,z1:1,y:EV-1.5,keep:.5,drop:4,p:.3}); K.portal({part:'broken'});
  const h1=C.archholes(K.A1,...K.WS); C.archwins(KZ,K.A1,...K.WS,{glass:0,burnt:1}); [[KZ,KT.x0,KT.x1,s=>s<-5?7:5.2,h1],[KB,KT.z0,KT.z1,s=>7-Math.max(0,s)*.35,C.archholes(K.B1,...K.WS)],[KN,KT.x0,KT.x1,s=>7-Math.abs(s+8)*.3,C.archholes(K.N1,...K.WS)],[KX,KT.z0,KT.z1,s=>5.8+Math.sin(s)*.5,[]]].forEach(([f,a,b,h,q])=>C.brokenwall(f,a,b,h,{holes:q})); C.brokenroof({...RF.kt,y:KE-1.6,keep:.5,drop:5}); C.evapcoolers(-5.2,-6.4,KE-1.4,{n:2,k:.95,burnt:1}); K.vent({y0:4.6,part:'broken'}); K.ice(5.4,{door:0,cols:C.soot(C.MUD),on:(a,v)=>v<4.2+1.2*Math.sin(a*2+1)});
  rubble(KI.x0+.6,KI.x1-.7,KI.z0+1,KI.z1-1,2.4,150,{ember:.08,...HP}); rubble(KT.x0+.4,KT.x1-.4,KT.z0+.4,KT.z1-.4,2.6,110,{ember:.06,...HP}); C.sherds(5,8.4,-7,1,40,{h:.6});
  C.lay(()=>K.samovar({plinth:0,k:.82,pot:0,on:(i,j)=>!(i>3&&i<7&&j>2)}),[2.4,1.4,5.0],[.35,.5,-1.12]); C.lay(()=>{ const M=[]; K.lathe(0,0,0,[[.75,0],[1.2,.4],[1.28,.85],[.95,1.3],[.6,1.45]],{n:16,cols:CHINA.map(q=>C.K(q,.8))}); M.push([at(cy(1.31,1.31,.14,20),0,.62,0),ROSE]); mesh(M); },[7.3,1.0,7.6],[1.0,.4,.6]);
  K.stand(()=>{ const M=[],T=[]; bb(M,-1.9,1.9,0,.7,-1,1,C.BASE[3]); bb(M,.9,1.5,.7,8.2,-.3,.3,[126,98,66]); bb(M,-1.5,-.9,.7,3.0,-.3,.3,[112,86,58]); M.push([bg([-1.2,3.0,0],[-2.6,.5,2.4],.2,.2,5),[90,64,44]]); bb(T,.84,1.56,4.4,5.1,-.36,.36,[1,1,1]); mesh(M); mesh(T,m.team); },PX,0,PZ,PRY); K.stand(()=>{ C.hsign(face('z',0),0,0,'چایخانه',{size:1.2,bg:[20,52,54],q:[150,142,126],frame:[110,104,90],pad:.5}); const M=[]; bb(M,-3.2,3.2,-1.3,1.3,-.25,.05,[44,40,36]); mesh(M); },PX-.6,2.0,PZ+2.6,PRY,-.5,.42); mesh(L);
},

// low heap: tiled foot of the hall still drawing its round ends, stubs of the kitchen, the ring of the ice house, the samovar crushed on top
destroyed2(H){
  const K=kit(H), {C,KX,KZ,KB,KN}=K, {m,bb,bg,mesh,shade,pick,face,rubble,scorch,at,cy,J}=H, L=[], HP={cols:C.HEAP}; scorch(KT.x0,KI.x1+3,KI.z0,KI.z1+.6); C.solid(KI,0,.35,m.rub); C.solid(KT,0,.35,m.rub);
  C.segs(KI,0,.62).filter(s=>!atK(s)).forEach((s,i)=>{ const n=Math.sin(i*.7)>-.3?2:Math.sin(i*.7)>-.7?1:0; for(let j=0;j<n;j++) C.strip(L,[s],j*.43+.02,(j+1)*.43,-.3,.12,()=>pick(C.soot(C.TURQ)),{v:.2}); }); [[KZ,KT.x0,KT.x1],[KB,KT.z0,KT.z1],[KN,KT.x0,KT.x1],[KX,KT.z0,KT.z1]].forEach(([f,a,b],i)=>C.brokenwall(f,a,b,s=>1.4+Math.sin(s*.9+i)*1.0,{})); K.ice(2.6,{door:0,cols:C.soot(C.MUD),on:(a,v)=>v<1.6+.8*Math.sin(a*2)});
  [GZ-GW/2,GZ+GW/2-.8].forEach((s,i)=>{ K.FX.bx(s,s+.8,0,2.6-i,0,GD-.1,m.dark); C.brokenwall(face('x',KI.x1+GD),s,s+.8,()=>3.2-i,{kind:'tile',pat:'chain',t:.4}); }); rubble(KI.x0+.4,KI.x1-.5,KI.z0+.8,KI.z1-.8,2.4,230,HP); rubble(KT.x0+.4,KT.x1-.4,KT.z0+.4,KT.z1-.4,2.6,170,HP); C.sherds(4,8.2,-7,2,44,{h:.7});
  C.lay(()=>K.samovar({plinth:0,k:.66,pot:0,on:(i,j)=>!(i%7===3)&&!(i>2&&i<9&&j>1)}),[2.2,.7,4.6],[.3,.5,-1.45]); K.stand(()=>{ const M=[]; bb(M,-1.9,1.9,0,.7,-1,1,C.BASE[3]); bb(M,.9,1.5,.7,2.4,-.3,.3,[126,98,66]); mesh(M); },PX,0,PZ,PRY); K.stand(()=>{ const M=[]; for(let i=0;i<3;i++) M.push([at(cy(2.0-i*.45,2.0-i*.45,.4+i*.06,24),0,0,0),shade([112,40,40],.1)]); mesh(M); },6.6,.5,-6.6+13.8,0,.1,.12); mesh(L);
}});
}
