// Israeli guard tower (il-guard), 2 × 2 tiles: the same plan as `guard`. Kept: the battered blast skirt, the shaft with three levels of hooded firing slits,
// the overhanging fighting top with its slit band, the remote cannon turret on its open roof (`turret`, same place and swing), the door portal on the
// sunny side, the T-walls along the shaded flank, the caged ladder, searchlight, mast, the same height and lot.
// Israeli: a square tower in rough golden stone with rounded corners on a skirt of big blocks, an arched stone door behind earth baskets, a smooth white
// fighting top with round corners and one long shaded slit, a sand-grey angular turret with a missile box, a solar water heater and net on the deck.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const K0=5.35, K1=4.35, KH=3.0;                       // blast skirt: half size at foot and head, height
const S=3.75, SY1=13.4;                               // shaft: half size, top (corbel starts here)
const F=4.8, FY0=14.6, FY1=18.4, PH=.85;              // fighting top: half size, floor of the walls, roof deck, parapet height
const TX=.5, TR=1.85;                                 // turret ring centre (x) and radius
const DP=[4.15,5.75,-1.55,1.55,3.6];                  // door portal: x0, x1, z0, z1, height
const TW=[6.2,-5.0,3.6];                              // T-walls: z line, first x, height
const SLY=[5.5,8.5,11.4];                             // firing slit levels in the shaft
const FSY=[15.55,16.9];                              // slit band in the fighting top
const LADZ=-2.1;                                      // caged ladder: x on the shaded face
const sq=(a,r)=>({x0:-a,x1:a,z0:-a,z1:a,r}), SHAFT=sq(S,1.0), TOP=sq(F,1.55), PORT={x0:DP[0],x1:DP[1],z0:DP[2],z1:DP[3]};
const SLIT=(k,face)=>k===1?[0]:face?[-1.35,1.35]:[1.35,-.55], SW=1.3, SHT=.8;
const TSAND=[[186,176,140],[176,166,130],[196,186,150]], TDARK=[116,108,84];
const kit=H=>H.ilKit||(H.ilKit=IL(H));
// the overhanging top would black the shaft out in the kit's contact shade, so its stones take a softer one while fn draws
const soft=(H,fn)=>{ const m=H.m, a=m.any; m.any=m._ig||(m._ig=m.W(0xffffff,{vc:1,gain:1.18,amt:.45,occ:.3})); fn(); m.any=a; };

registerBuilding({ id:'il-guard', name:'Israeli guard tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon turret scans: about 25 degrees either way over the sunny side and back (kept inside the fighting top's outline)
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

// sand-grey remote turret in flat lapped plates: long wedge nose, missile box on one cheek, sight on the other. gun = barrel tilt or null
function gunhouse(H,g,ruin,tilt=0){ const {mesh,at,GEO,shade,pick,frustum,m,cy,PI}=H, Q=ruin?[[92,86,72],[78,72,60],[104,98,80]]:TSAND, D=ruin?[52,49,44]:TDARK, L=[], q=()=>shade(pick(Q),.1), k=()=>shade(D,.1);
  const bot=[[2.05,-.5],[2.05,.5],[.7,1.42],[-1.75,1.42],[-1.75,-1.42],[.7,-1.42]], top=[[.95,-.42],[.95,.42],[.45,1.05],[-1.6,1.05],[-1.6,-1.05],[.45,-1.05]], y0=.46, y1=1.55; frustum(bot,top,y0,y1,m.dark,g);
  const pl=(A,B,C2,E,c)=>{ const n=[0,1,2].map(i=>(A[i]+B[i]+C2[i]+E[i])/4), V=[A,B,C2,E].map(p=>p.map((v,i)=>v+(n[i]-v)*.035)); const e1=V[1].map((v,i)=>v-V[0][i]),e2=V[3].map((v,i)=>v-V[0][i]); let N=[e1[1]*e2[2]-e1[2]*e2[1],e1[2]*e2[0]-e1[0]*e2[2],e1[0]*e2[1]-e1[1]*e2[0]]; const l=Math.hypot(...N); N=N.map(v=>v/l); if(N[0]*n[0]+N[1]*.6+N[2]*n[2]<0) N=N.map(v=>-v); const W=V.map(p=>p.map((v,i)=>v+N[i]*.1)), G=new H.THREE.BufferGeometry(), p=[], tr=(a,b,c,o)=>{ const u=b.map((v,i)=>v-a[i]),w=c.map((v,i)=>v-a[i]),x=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]]; x[0]*o[0]+x[1]*o[1]+x[2]*o[2]<0?p.push(...a,...c,...b):p.push(...a,...b,...c); }; tr(W[0],W[1],W[2],N); tr(W[0],W[2],W[3],N); for(let i=0;i<4;i++){ const j=(i+1)%4,o=V[i].map((v,t)=>(v+V[j][t])/2-n[t]); tr(V[i],V[j],W[j],o); tr(V[i],W[j],W[i],o); } G.setAttribute('position',new H.THREE.Float32BufferAttribute(p,3)); G.computeVertexNormals(); L.push([G,c]); };
  for(let i=0;i<6;i++){ const j=(i+1)%6,n=i===2||i===4?3:i===3?2:1, A=(R0,t,y)=>[R0[i][0]+(R0[j][0]-R0[i][0])*t,y,R0[i][1]+(R0[j][1]-R0[i][1])*t]; for(let e=0;e<n;e++) pl(A(bot,e/n,y0),A(bot,(e+1)/n,y0),A(top,(e+1)/n,y1),A(top,e/n,y1),q()); }
  for(let a=0;a<3;a++) for(const s of [-1,1]) L.push([at(GEO(.62,.08,.98),-1.25+a*.68,y1+.05,s*.53),q()]); L.push([at(GEO(.62,.08,.8),.72,y1+.04,0),q()]);
  // chains under the bustle, hatch, sight box, whip aerial
  for(let i=0;i<8;i++) L.push([at(GEO(.08,.3,.08),-1.86,.42,-1.1+i*.31),k()]); L.push([at(GEO(.3,.6,1.9),-1.95,1.05,0),k()],[at(cy(.36,.4,.2,12),-.9,y1+.18,.45),q()],[at(GEO(.6,.55,.5),.1,y1+.33,-.55),q()]);
  if(!ruin) L.push([at(cy(.03,.02,1.9,4),-1.45,y1+1,.8),[60,58,52]]);
  // missile box with four tubes on the shaded cheek
  L.push([at(GEO(1.5,.72,.7),-.1,1.25,1.75),q()],[at(GEO(.2,.8,.78),-.1,1.25,1.75),k()],[at(GEO(.5,.3,.4),-.2,1.0,1.35),k()]); for(const a of [-1,1]) for(const b of [-1,1]) L.push([at(cy(.13,.13,.1,10),.67,1.25+a*.17,1.75+b*.17,0,0,PI/2),[24,24,22]]);
  // cannon: mantlet, sleeve, long barrel, brake
  const X=(r,x0,x1,c)=>{ const c0=Math.cos(tilt),s0=Math.sin(tilt),o=1.2,u=(x0+x1)/2-o; L.push([at(cy(r,r,x1-x0,10),o+u*c0,1.02+u*s0,0,0,0,-PI/2+tilt),c]); }; L.push([at(GEO(.7,.62,.75),1.5,1.0,0),k()]); X(.18,1.8,2.9,q()); X(.12,2.9,ruin?3.7:4.7,k()); if(!ruin) X(.18,4.55,5.05,[50,48,42]);
  g.add(mesh(L)); if(!ruin) g.add(mesh([[at(GEO(.06,.36,.34),.43,y1+.35,-.55),[60,110,126]]],m.pane)); }

function draw(H,st){
  const {THREE,m,add,mesh,bb,bx,bg,at,cy,GEO,face,shade,pick,PI,R,J,YEL,frustum,tufts,siteboard,scaffold,rubble,scorch,group}=H, C=kit(H), {flip,beam}=C;
  const DK=[56,58,56], LT=[255,226,160], BURN=C.soot(C.JER), WB=C.soot(C.WHITEB);
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2;
  if(ruin) scorch(-K0-.3,K0+1.8,-K0-.3,TW[0]+.6);
  const FX=face('x',S),FZ=face('z',S),FACES=[[FX,0],[FZ,1],[flip(face('x',-S)),1],[flip(face('z',-S)),1]];

  // ---------- blast skirt: three set-back lifts of big stone blocks, pale coping ----------
  { const n=b1||d2?1:3; for(let i=0;i<n;i++){ const a=K0+(K1-K0)*i/2, y0=i*KH/3, y1=y0+KH/3; C.box(sq(a,1.3),y0+.01,y1,'base',{core:b1?m.slab:m.black,h:KH/3,len:1.7,cols:ruin?BURN:C.JER}); if(!ruin&&!b1) C.ring(sq(a,1.3),y1,{h:.16,d:.16,q:C.JERP[1]}); } if(!b1&&!d2) C.solid(sq(K1-.02,1.3),KH-.1,KH+.02,m.slab); }

  // ---------- shaft: rough golden stone, pale string courses, hooded slits ----------
  const slits=(kind,y)=>SLIT(SLY.indexOf(y),kind).map(s=>[s,y]);
  if(!b1&&!d2){ const top=d1?null:SY1; if(b2) C.solid(SHAFT,KH,SY1,m.slab,-.25);
    const PT=FACES.map(([f,kind])=>SLY.flatMap(y=>slits(kind,y)));
    soft(H,()=>{ if(d1){ C.solid(SHAFT,KH,SY1-2.6,m.rub,-.2); C.solid(sq(2.2),SY1-3,SY1+.5,m.rub); const hf=[s=>SY1-1.9+Math.sin(s*2)*.8,s=>SY1-.2-Math.max(0,s)*.35,s=>SY1,s=>SY1-Math.max(0,s)*.5]; FACES.forEach(([f],i)=>C.brokenwall(f,-S+.95,S-.95,hf[i],{kind:'stone',y0:KH,len:1.3,h:.62,holes:C.holes(PT[i],SW,SHT)})); [['pp',1,1,0,SY1-1.6],['np',-1,1,1,SY1-.3],['nn',-1,-1,2,SY1],['pn',1,-1,3,SY1-2.4]].forEach(([k,a,b,q,t])=>C.roundwall(a*(S-1),b*(S-1),1,PI/2*q,PI/2*(q+1),KH,t,'stone',{cols:BURN})); }
      else { const y1=b2?8.6:SY1; C.box(SHAFT,KH,y1,'stone',{core:b2?0:m.black,k:.95,rough:.12,hx:C.holes(PT[0],SW,SHT),hz:C.holes(PT[1],SW,SHT),hX:C.holes(PT[2],SW,SHT),hZ:C.holes(PT[3],SW,SHT)}); if(b2) C.cframe(sq(S-.1),[11,SY1],{y0:8.4,nx:2,nz:2,w:.5,slabs:0,props:0}); }
      // slits: pale stone frame, dark slot, projecting concrete hood
      const L=[],B=[]; FACES.forEach(([f],i)=>PT[i].forEach(([s,y])=>{ if((b2&&y>8)||(d1&&i===0&&y>10)) return; const q=()=>shade(ruin?pick(WB):C.JERP[1],.07); f.bb(L,s-SW/2-.26,s+SW/2+.26,y+SHT/2,y+SHT/2+.24,0,.42,q()); f.bb(L,s-SW/2-.22,s+SW/2+.22,y-SHT/2-.24,y-SHT/2,0,.34,q()); [-1,1].forEach(e=>f.bb(L,s+e*(SW/2+.12)-.12,s+e*(SW/2+.12)+.12,y-SHT/2,y+SHT/2,0,.34,q())); f.bb(B,s-SW/2,s+SW/2,y-SHT/2,y+SHT/2,.02,.12,[14,14,14]); })); mesh(L); mesh(B,m.black);
      if(!d1) [7.05,10.05].forEach(y=>{ if(b2&&y>8) return; C.ring(SHAFT,y,{h:.3,d:.26,q:C.JERP[0]}); }); }); }
  if(d2){ FACES.forEach(([f],i)=>C.brokenwall(f,-S+.2,S-.2,s=>[2.0,2.6,4.1,3.7][i]+Math.sin(s*2.2+i)*.7,{kind:'stone',y0:.9,len:1.3,h:.62})); C.solid(sq(S-.5),.5,1.4,m.rub); }

  // ---------- fighting top: stepped corbel, white walls with round corners and one long slit all round, parapet ----------
  if(b2){ C.cframe(sq(F-.15),[FY1],{y0:FY0,nx:2,nz:2,w:.5,slabs:0,props:0}); C.roofframe({kind:'flat',...TOP,y:FY0,over:0,p:0,part:.5,prop:1.0}); C.roofframe({kind:'flat',...TOP,y:FY1,over:0,p:PH,part:.35,prop:3.3}); }
  if(done||b3||d1){ const cor=o=>[[sq(S+.3,1.1),SY1-.02,SY1+.42],[sq(S+.65,1.3),SY1+.42,SY1+.84],[sq(F-.05,1.5),SY1+.84,FY0]].forEach(([o1,a,b],i)=>{ if(d1&&i===2) return; C.solid(o1,a,b,d1?m.rub:m.slab,-.05); const L=[]; C.strip(L,C.segs(o1,0,1.5),a+.02,b-.02,-.3,0,()=>pick(d1?WB:C.BETON),{v:.1}); mesh(L); }); soft(H,cor);
    if(!d1){ const sun=s=>!(b3&&(s.side==='x+'||s.side==='pp'||s.side==='pn')), [a,b]=FSY; C.solid(TOP,FY0,FY1,m.black,-.17); if(!b3) C.box(TOP,FY0,a,'white',{core:0,len:1.5,h:1.15}); else { C.box({...TOP,r:{np:1.55,nn:1.55}},FY0,a,'white',{core:0,len:1.5,h:1.15,hx:0}); }
      const L=[],G=[],SG=C.segs(TOP,0,1.3).filter(sun); C.strip(L,SG,a-.02,a+.12,-.35,.16,C.WHITEB[2],{v:.05}); SG.forEach((s,i)=>{ if(i%2) return; L.push([at(GEO(.4,b-a,.34),s.a[0]-s.n[0]*.12,(a+b)/2,s.a[1]-s.n[1]*.12,0,-Math.atan2(s.n[1],s.n[0]),0),shade(C.WHITEB[1],.06)]); }); C.strip(G,C.segs(TOP,-.14,1.1).filter(sun),a+.2,b-.05,-.02,.05,()=>pick(R()<.12?[[190,150,84]]:[[34,48,52],[44,62,66],[28,38,42]]),{v:.2,gap:.1}); mesh(G,m.pane);
      C.strip(L,SG,b,b+.22,-.5,.34,C.WHITEB[2],{v:.05}); C.strip(L,SG,b+.22,FY1-.02,-.2,.13,()=>pick(C.WHITEB),{v:.08}); C.strip(L,C.segs(TOP,0,1.5),FY1-.02,FY1+PH,-.25,.13,()=>pick(C.WHITEB),{v:.08}); C.strip(L,C.segs(TOP,0,1.5),FY1+PH,FY1+PH+.14,-.32,.2,[250,248,241],{v:.04}); C.paving(L,TOP,FY1-.05,FY1+.08,{g:-.2,cols:C.DECK,t:1.5}); C.solid(TOP,FY1-.3,FY1-.04,m.slab,-.1); mesh(L);
      if(b3){ const P=[]; [-F+.35,-1.6,1.6,F-.35].forEach(z=>bb(P,F-.6,F-.2,FY0,FY1,z-.2,z+.2,shade(pick(C.BETON),.1))); bb(P,F-.6,F-.2,FY0,FY0+.3,-F+.4,F-.4,C.BETON[1]); mesh(P); } else C.teamband(TOP,FY1-.55,{h:.42,g:.14}); }
    else { const SG=C.segs(TOP,0,1.2), L=[], hh=(x,z)=>FY0+Math.max(0,2.6-.42*(x*.9+z*.35)+Math.sin(x*3+z*2)*.5); C.solid(sq(F-.4,1.3),SY1+.84,FY0+.3,m.rub); SG.forEach((s,i)=>{ const x=(s.a[0]+s.b[0])/2,z=(s.a[1]+s.b[1])/2,h=Math.min(FY1+.6,hh(x,z)); C.strip(L,[s],SY1+.84,FY0,-.3,-.05,pick(WB),{v:.15}); if(h>FY0+.3){ C.strip(L,[s],FY0,Math.min(h,FSY[0]),-.4,.1,pick(WB),{v:.18}); if(h>FSY[0]+.6&&i%2) C.strip(L,[s],FSY[0],Math.min(h,FSY[1]),-.4,0,pick(WB),{v:.18}); if(h>FSY[1]) { C.strip(L,[s],FSY[1],FSY[1]+.2,-.5,.5,pick(WB),{v:.15}); C.strip(L,[s],FSY[1]+.2,h,-.4,.1,pick(WB),{v:.18}); } } }); mesh(L); add(at(GEO(1.4,.36,.1),-1.6,FSY[0]-.6,F+.17),m.team);
      C.brokenroof({kind:'flat',x0:-F+.3,x1:1.2,z0:-F+.3,z1:F-.3,y:FY1-1.0,over:0,keep:.5,p:0,drop:2.5}); } }

  // ---------- roof weapon: remote turret on a ring ----------
  if(done){ const g=group(TX,FY1,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g); gunhouse(H,g,0); }
  if(b3){ const L=[]; L.push([at(cy(TR,TR+.1,.45,24),TX,FY1+.22,0),[86,84,72]]); bb(L,-3.6,-2.1,FY1,FY1+1.0,1.6,2.9,[196,150,92]); bb(L,-.4,2.2,FY1,FY1+.5,-3.6,-2.6,[196,150,92]); mesh(L); }
  // ---------- roof kit: searchlight, mast with team sleeve, solar heater, net over the back corner, cameras ----------
  if(done){ const L=[],Q=[], sx=-3.2,sz=3.2; L.push([at(cy(.3,.38,.6,10),sx,FY1+.3,sz),DK]); [-.42,.42].forEach(o=>bb(L,sx-.08,sx+.08,FY1+.6,FY1+1.5,sz+o-.06,sz+o+.06,DK)); L.push([at(cy(.42,.42,.8,14),sx+.1,FY1+1.25,sz,0,0,PI/2-.3),[214,206,184]]); Q.push([at(cy(.36,.36,.1,14),sx+.5,FY1+1.38,sz,0,0,PI/2-.3),[255,236,190]]);
    const mx=-3.7,mz=-3.0,top=FY1+5.2; L.push([bg([mx,FY1,mz],[mx,top,mz],.09,.06,6),[206,202,186]]); [FY1+3.2,FY1+4.6].forEach(y=>L.push([bg([mx-.5,y,mz],[mx+.5,y,mz],.03,.03,4),DK])); add(cy(.16,.16,.6,8),m.team,mx,top-1.2,mz); Q.push([at(new THREE.SphereGeometry(.14,8,6),mx,top+.1,mz),[240,60,40]]);
    [1,-1].forEach(s=>{ L.push([at(GEO(.5,.28,.28),F+.1,FY1+PH-.1,s*3.1),[232,230,222]]); }); [-2.6,2.6].forEach(z=>{ bb(L,F-.1,F+.5,SY1+1.0,SY1+1.25,z-.3,z+.3,DK); Q.push([at(GEO(.4,.08,.46),F+.22,SY1+.95,z),LT]); }); mesh(L); mesh(Q,m.sign);
    C.solar(2.6,-3.2,FY1+.08,{n:1,k:.85,two:1}); C.net(-4.2,-1.4,-4.2,.4,FY1+1.6,{h:.6,step:2.4,y0:FY1+.08,skirt:.6,t:.5}); }
  // ---------- caged service ladder up the shaded face ----------
  if(done||b3){ const L=[], y0=KH+.1, y1=SY1+.2, P=(s,y,d)=>[s,y,S+d]; [-.3,.3].forEach(o=>L.push([bg(P(LADZ-.4+o,y0,.45),P(LADZ-.4+o,y1,.45),.045,.045,4),DK])); for(let y=y0+.3;y<y1;y+=.42) L.push([bg(P(LADZ-.7,y,.45),P(LADZ-.1,y,.45),.03,.03,4),DK]); for(let y=y0+2.2;y<y1;y+=1.1){ const pts=[[-.42,.45],[-.36,.85],[0,1.1],[.36,.85],[.42,.45]].map(([o,d])=>P(LADZ-.4+o,y,d)); for(let k=0;k<4;k++) L.push([bg(pts[k],pts[k+1],.03,.03,4),DK]); } [[-.36,.85],[0,1.1],[.36,.85]].forEach(([o,d])=>L.push([bg(P(LADZ-.4+o,y0+2.2,d),P(LADZ-.4+o,y1-.2,d),.03,.03,4),DK])); mesh(L); }
  // ---------- door portal on the sunny face: stone arch, green steel door, flat concrete canopy ----------
  if(!b1){ const [x0,x1,z0,z1,h]=DP, X=face('x',x1), ph=d2?1.4:d1?2.7:h; bx(x0,x1,0,ph-.05,z0+.05,z1-.05,ruin?m.rub:m.slab);
    if(ruin){ C.brokenwall(X,z0,z1,s=>ph,{kind:'stone',len:.9,h:.5,holes:d1?[[-.8,.8,0,2.2]]:[]}); C.brokenwall(face('z',z1),x0,x1,s=>ph,{kind:'stone',len:.9,h:.5}); if(d1) X.bx(-.8,.8,0,2.1,0,.05,m.black); }
    else { C.archwins(X,[[0,.02]],1.7,2.75,{style:'round',glass:0,rw:.32,sill:0}); C.box(PORT,.02,h,'stone',{core:0,k:.62,rough:.08,hx:C.archholes([[0,.02]],1.7,2.75)}); const L=[],Q=[]; bb(L,x0,x1+.45,h,h+.32,z0-.25,z1+.25,shade(C.BETON[2],.05)); bb(L,x0,x1+.35,h+.32,h+.42,z0-.15,z1+.15,shade(C.WHITEB[1],.05));
      if(done){ for(let k=0;k<4;k++) X.bb(L,-.8+k*.4+.02,-.8+(k+1)*.4-.02,.06,k===0||k===3?2.15:2.5,.05,.18,shade(C.GREENDK,.1)); [.5,1.5].forEach(y=>X.bb(L,-.78,.78,y,y+.12,.18,.25,DK)); X.bb(L,.1,.24,1.05,1.4,.18,.32,C.ALU); X.bb(L,-.3,.3,h-.28,h-.06,.1,.6,DK); X.bb(Q,-.24,.24,h-.36,h-.28,.18,.56,LT); mesh(Q,m.sign); } mesh(L); } }
  // ---------- concrete T-walls along the shaded flank, earth baskets before the door ----------
  { const n=b1?2:b2?4:b3?5:6, w=1.56; if(!ruin) C.twall(TW[1],TW[0],TW[1]+n*w,TW[0],{h:TW[2],w}); else C.twall(TW[1],TW[0],TW[1]+n*w,TW[0],{h:TW[2],w,burnt:1,gone:d2?.75:.4});
    const o={h:.95,w:1.0,burnt:ruin}; if(done||b3||d1){ C.hesco(DP[1]+1.0,.2,DP[1]+1.0,4.2,{rows:b3?1:2,...o}); C.hesco(DP[1]+1.0,-4.4,DP[1]+1.0,-2.4,{rows:b3?1:2,...o}); } else if(d2) C.hesco(DP[1]+.9,.2,DP[1]+.9,4.2,{rows:1,...o}); }
  if(done){ const P=[]; [[5.6,3.2],[5.6,2.4],[5.6,2.8,.55]].forEach(([x,z,y=0])=>{ bb(P,x-.3,x+.3,y,y+.52,z-.36,z+.36,shade(TSAND[1],.12)); bb(P,x+.3,x+.33,y+.18,y+.32,z-.1,z+.1,YEL); }); mesh(P); tufts([[-K0+.2,-K0+.6,.7],[K0-.3,-K0+.4,.7],[-K0+.5,TW[0]+.6,.6]]); }

  // ---------- construction extras ----------
  if(b1){ const L=[]; [-1,1].forEach(a=>[-1,0,1].forEach(b=>{ [[a*(S-.5),b*(S-.5)],[b*(S-.5),a*(S-.5)]].forEach(([x,z])=>[-.15,.15].forEach(o=>bb(L,x+o-.04,x+o+.04,.9,2.9,z-.04,z+.04,C.REBAR))); })); bb(L,-S,S,1,1.25,-S,-S+.6,C.BETON[1]); bb(L,-S,S,1,1.25,S-.6,S,C.BETON[0]); bb(L,-S,-S+.6,1,1.25,-S,S,C.BETON[2]); bb(L,S-.6,S,1,1.25,-S,S,C.BETON[1]);
    for(let k=0;k<9;k++) bb(L,-2.4+(k%3)*1.05,-1.45+(k%3)*1.05,1.0+(k/3|0)*.5,1.46+(k/3|0)*.5,.8,1.9,shade(pick(C.JER),.12)); for(let k=0;k<3;k++) for(let i=0;i<6;i++) bb(L,-1.8,2.6,1.02+k*.14,1.1+k*.14,-2.4+i*.2,-2.32+i*.2,shade(C.REBAR,.3)); bb(L,6.0,7.4,0,.15,-3.4,-1.8,[150,120,80]); for(let k=0;k<4;k++) bb(L,6.05+(k%2)*.65,6.65+(k%2)*.65,.15,.65,-3.3+(k>>1)*.75,-2.65+(k>>1)*.75,shade(pick(C.JER),.12)); mesh(L); siteboard(6.6,1.6,0); }
  if(b2){ scaffold(FZ,-3.2,2.4,12.6,.3); siteboard(6.6,-2.6,0); const L=[]; for(let k=0;k<6;k++) bb(L,6.0,7.2,(k>>1)*.5,(k>>1)*.5+.46,1.9+(k%2)*.8,2.65+(k%2)*.8,shade(pick(C.JER),.12)); mesh(L); }
  if(b3) siteboard(6.6,-.9,0);
  // ---------- ruins ----------
  const RC={cols:[...BURN,...C.JER.map(q=>q.map(v=>v*.74)),...WB]};
  if(d1){ const g=group(TX+1.45,FY0+1.0,-.5); g.rotation.set(.25,-.5,-.6); g.scale.setScalar(1.2); gunhouse(H,g,1,-.4); add(cy(TR,TR,.4,20),m.rub,TX-.4,FY0+.5,0).rotation.z=.15; const L=[]; for(let i=0;i<28;i++) L.push([at(GEO(.4+R()*.9,.14,.3+R()*.6),J(6.4),FY0+.35,J(6.4),J(.7),R()*3,J(.7)),shade(pick(WB),.3)]); mesh(L); rubble(-K0+.9,K0,-K0+.4,K0,2.2,150,{ember:.08,...RC}); }
  if(d2){ rubble(-K0,K0+.6,-K0,K0+.4,3.1,290,{ember:.04,...RC}); const g=group(2.2,1.5,1.7); g.rotation.set(.3,.6,.15); g.scale.setScalar(1.25); gunhouse(H,g,1,-.25); const L=[], c=group(-1.9,2.0,-1.0); c.rotation.set(.25,.3,-.3); C.strip(L,C.segs({x0:-1.8,x1:1.8,z0:-1.8,z1:1.8,r:1.2},0,1).filter((s,i)=>i%4),0,1.2,-.35,0,()=>pick(C.soot(C.WHITEB)),{v:.2}); C.strip(L,C.segs({x0:-1.8,x1:1.8,z0:-1.8,z1:1.8,r:1.2},0,1).filter((s,i)=>i%5),1.2,1.4,-.5,.4,()=>pick(C.soot(C.WHITEB)),{v:.2}); c.add(mesh(L)); }
}
}
