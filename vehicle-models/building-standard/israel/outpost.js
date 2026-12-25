// Israeli watch post (il-outpost), 1 × 1 tile: the same plan as `outpost`. Kept: the raised hut with windows on all four sides on four splayed legs, the
// ladder on the sunny side, the roof searchlight (`searchlight`, same bearing and swing), the radio mast on the back corner, the ring of cover round
// the feet, the generator and jerrycans underneath.
// Israeli: a small desert post. Sand-rendered hut with rounded corners and hooded concrete windows on cast concrete legs, a flat white-edged roof with a
// solar water heater under a desert camouflage net, and two rows of earth baskets round the feet instead of sandbags.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const LF=2.85, LT=2.2, DY=5.4;                 // legs: half spread at the foot and under the deck, deck height
const DK0=2.75;                                // deck half size
const HX=1.95, HY0=DY+.15, HY1=DY+2.95;        // hut half size, floor and wall top
const LAD=[3.45,DK0,1.55];                     // ladder: foot x, top x, z
const SB=3.55, BW=.8, BH=.66;                  // earth baskets: centre line of the ring, size of one
const MASTH=4.2;                               // radio mast above the roof
const HUT={x0:-HX,x1:HX,z0:-HX,z1:HX,r:.7}, RF={kind:'flat',...HUT,y:HY1+.12,over:.55,p:.34,bh:.24,t:1.25};
const WY=[HY0+1.05,HY0+2.2], DR=[-1.3,-.35], WM=(WY[0]+WY[1])/2, WHT=WY[1]-WY[0];
const RYT=HY1+.3;                              // top of the roof deck
const kit=H=>H.ilKit||(H.ilKit=IL(H));

registerBuilding({ id:'il-outpost', name:'Israeli watch post', role:'Early warning post · 1 × 1 tile', dist:44, ty:5.6, seed:617,
// the roof searchlight sweeps the approach: 50 degrees either way about its rest bearing and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('searchlight'); if(g) g.rotation.y+=.9*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const mesh=(L,mt)=>L.length?H.mesh(L,mt):null, C=kit(H);
  const {THREE,m,add,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,YEL,tufts,siteboard,rubble,scorch,BURNT,group}=H;
  const DKc=[62,64,58], LTc=[255,226,160], TAN=[[176,158,118],[164,146,108],[186,168,128]], PLANK=[[196,150,92],[180,134,80],[208,164,106]], CH=[[84,78,68],[68,63,56],[100,92,80]];
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2, CC=ruin?C.soot(C.BETON):C.BETON;
  if(ruin) scorch(-LF-.8,LF+.8,-LF-.8,LF+.8);
  const corners=[[1,1],[1,-1],[-1,-1],[-1,1]], leg=(a,b,t)=>[a*(LF+(LT-LF)*t),DY*t,b*(LF+(LT-LF)*t)];

  // ---------- footings, cast concrete legs, sand-painted bracing ----------
  { const L=[], q=()=>shade(pick(CC),.12), s=()=>shade(pick(ruin?CH:TAN),.12); corners.forEach(([a,b])=>bb(L,a*LF-.44,a*LF+.44,0,.35,b*LF-.44,b*LF+.44,shade(CC[1],.08)));
    if(!d2) corners.forEach(([a,b],k)=>{ const tt=b1?.24:d1&&k===2?.55:1, n=b1?1:4; for(let i=0;i<n;i++) C.beam(L,leg(a,b,tt*i/n),leg(a,b,tt*(i+.98)/n),.42,.42,q()); if(b1||(d1&&k===2)) [-.1,.1].forEach(o=>{ const p=leg(a,b,tt); L.push([bg([p[0]+o,p[1]-.1,p[2]],[p[0]+o,p[1]+.9,p[2]],.035,.035,4),C.REBAR]); }); });
    if(d1) C.beam(L,[-LF*.86,DY*.55,-LF*.86],[-LT-.3,DY*.78,-LT-.1],.34,.34,q());
    if(!b1&&!d2){ [[.35,2.7],[2.7,DY-.25]].forEach(([y0,y1],w)=>{ for(let e=0;e<4;e++){ if(d1&&(e===1||e===2)&&w===1) continue; const [a1,c1]=corners[e],[a2,c2]=corners[(e+1)%4],t0=y0/DY,t1=y1/DY; L.push([bg(leg(a1,c1,t0),leg(a2,c2,t1),.075,.075,5),s()],[bg(leg(a2,c2,t0),leg(a1,c1,t1),.075,.075,5),s()]); C.beam(L,leg(a1,c1,t1),leg(a2,c2,t1),.2,.24,q()); } }); } mesh(L); }

  // everything above the deck sits in a group, so the ruin can lean it as one; kit parts draw into the scene root and are moved into it
  const up=group(0,0,0); if(d1){ up.rotation.set(-.11,0,.12); up.position.set(.15,-.5,.1); }
  const inUp=fn=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>up.add(o)); }, put=(L,mt)=>{ const g=mesh(L,mt); if(g) up.add(g); return g; }, adda=(g,mt,x,y,z)=>add(g,mt,x,y,z,up);

  // ---------- deck: concrete slab edge, sand planks, rails ----------
  if(!b1&&!d2){ const L=[],q=()=>shade(pick(CC),.1); for(let e=0;e<4;e++) for(let i=0;i<3;i++){ const w=2*DK0/3,a=-DK0+i*w+.01,b=a+w-.02; [[a,b,-DK0,-DK0+.26],[a,b,DK0-.26,DK0],[-DK0,-DK0+.26,a,b],[DK0-.26,DK0,a,b]].slice(e,e+1).forEach(([x0,x1,z0,z1])=>bb(L,x0,x1,DY-.36,DY+.02,z0,z1,q())); }
    for(let i=0;i<8;i++) for(let j=0;j<4;j++){ if(b2&&(i+j)%3===0) continue; const e=(2*DK0-.4)/8,w=(2*DK0-.4)/4,z=-DK0+.2+i*e,x=-DK0+.2+j*w; if(j===3&&z>LAD[2]-.75&&z<LAD[2]+.4) continue; bb(L,x+.02,x+w-.02,DY-.08,DY+.05,z+.02,z+e-.02,shade(pick(ruin?CH:b2?PLANK:C.DECK),.12)); }
    if(!b2){ const G=[],RL=ruin?[96,86,66]:YEL, rails=[[[-DK0,-DK0],[DK0,-DK0]],[[DK0,-DK0],[DK0,LAD[2]-.55]],[[DK0,DK0],[-DK0,DK0]],[[-DK0,DK0],[-DK0,-DK0]],[[DK0,LAD[2]+.55],[DK0,DK0]]]; rails.forEach(([a,b],k)=>{ if(b3&&k===2) return; const n=Math.max(1,Math.round(Math.hypot(b[0]-a[0],b[1]-a[1])/1.2)); for(let e=0;e<=n;e++){ const x=a[0]+(b[0]-a[0])*e/n,z=a[1]+(b[1]-a[1])*e/n; G.push([bg([x,DY,z],[x,DY+1.1,z],.04,.04,4),RL]); } [.55,1.1].forEach(h=>G.push([bg([a[0],DY+h+(d1&&k===0?-.4:0),a[1]],[b[0],DY+h,b[1]],.04,.04,4),RL])); }); put(G); }
    put(L); }

  // ---------- hut ----------
  const X=face('x',HX), Z=face('z',HX), Xb=C.flip(face('x',-HX)), Zb=C.flip(face('z',-HX)), PX=[[.62,WM]], PZ=[[-.62,WM],[.62,WM]], WW=.95, hx=[[DR[0],DR[1],HY0,HY0+2.15],...C.holes(PX,WW,WHT)], hz=C.holes(PZ,WW,WHT);
  if(b2) inUp(()=>{ C.cframe({x0:-HX,x1:HX,z0:-HX,z1:HX},[HY1],{y0:HY0-.1,nx:2,nz:2,w:.28,slabs:0,props:0}); C.roofframe({...RF,part:.35,prop:2.4}); const P=[]; for(let k=0;k<5;k++) bb(P,-1.4,.2,DY+.05+k*.2,DY+.23+k*.2,-1.0,-.3,shade(C.BLOCK[2],.12)); mesh(P); });
  if(done||b3) inUp(()=>{ C.box(HUT,HY0,HY1,'sand',{len:.95,h:.8,gap:.035,hx,hz,hX:hz,hZ:hz}); const o={style:'deep',k:.62,q:C.BETON[2],warm:.25,ny:1,roll:0,nx:2};
    if(done) [[X,PX],[Z,PZ],[Xb,PZ],[Zb,PZ]].forEach(([F,P])=>C.windows(F,P,WW,WHT,o)); else [[X,PX],[Z,PZ],[Xb,PZ],[Zb,PZ]].forEach(([F,P])=>P.forEach(([s,y])=>F.bx(s-WW/2,s+WW/2,y-WHT/2,y+WHT/2,-.02,.05,m.black)));
    if(done){ const D=[],Q=[]; X.bb(D,DR[0]-.12,DR[1]+.12,HY0,HY0+2.27,0,.2,C.WHITEB[0]); X.bb(D,DR[0],DR[1],HY0+.02,HY0+2.13,.08,.25,C.GREENDK); X.bb(D,DR[0]+.22,DR[1]-.22,HY0+1.35,HY0+1.85,.25,.3,[96,140,150]); X.bb(D,DR[1]-.22,DR[1]-.12,HY0+.95,HY0+1.15,.25,.33,DKc); X.bb(D,DR[0]-.2,DR[1]+.2,HY0+2.36,HY0+2.52,0,.6,C.BETON[2]); X.bb(Q,DR[0]+.1,DR[1]-.1,HY0+2.28,HY0+2.36,.1,.5,LTc); mesh(D); mesh(Q,m.sign); } else X.bx(DR[0],DR[1],HY0,HY0+2.1,-.02,.05,m.black);
    if(b3){ C.roofframe({...RF,part:.6,prop:.6}); C.net(-2.0,.9,-2.0,1.4,RYT+1.05,{h:.55,step:1.7,y0:RYT,part:'frame'}); } else C.seamroof(RF); });
  if(d1) inUp(()=>{ adda(new THREE.BoxGeometry(2*HX,.3,2*HX),m.rub,0,HY0+.15,0); const o={y0:HY0,len:.6,h:.4,cols:[...C.soot(C.SAND),...C.BLOCK]}, tp=[1.6,2.3,1.5,2.0]; [[X,hx],[Z,hz],[Xb,hz],[Zb,hz]].forEach(([F,holes],i)=>C.brokenwall(F,-HX+.1,HX-.1,s=>HY0+tp[i]+Math.sin(s*3+i)*.45,{kind:'stone',...o,holes})); C.brokenroof({...RF,r:0,y:HY1-.75,over:.2,keep:.55,drop:1.6}); C.net(-1.9,1.2,-1.1,1.8,HY1+.1,{h:.4,step:1.6,y0:HY1-.8,part:'broken',t:.55}); add(at(GEO(1.3,.22,.08),0,0,0),m.team,-.9,HY0+1.7,HX+.24); });
  if(done){ const ry=RYT,L=[],Q=[];
    // searchlight: yoke, lamp and lens turn together on the pedestal, their own group pivoting at its axis
    { const sx=1.75,sz=1.75,yb=HY1+.44,Y=[],G=[]; L.push([at(cy(.22,.3,.5,10),sx,yb+.15,sz),DKc]); [-.4,.4].forEach(o=>bb(Y,-.06,.06,yb+.4,yb+1.1,o-.05,o+.05,DKc)); Y.push([at(cy(.36,.36,.7,14),.05,yb+.9,0,0,0,PI/2-.25),[214,206,184]]); G.push([at(cy(.3,.3,.08,14),.42,yb+1.0,0,0,0,PI/2-.25),[255,236,190]]); const sl=group(sx,0,sz,up); sl.name='searchlight'; sl.add(mesh(Y)); sl.add(mesh(G,m.sign)); }
    // radio mast with its team sleeve and red light, whip aerial
    const mx=-1.9,mz=-1.9,top=HY1+.44+MASTH; L.push([bg([mx,ry,mz],[mx,top,mz],.08,.05,6),[206,202,186]]); bb(L,mx-.25,mx+.25,ry-.05,ry+.18,mz-.25,mz+.25,DKc); for(let k=0;k<4;k++) L.push([bg([mx-.5+k*.33,top-1.1,mz],[mx-.5+k*.33,top-.5,mz],.022,.022,4),DKc]); L.push([bg([mx-.6,top-.8,mz],[mx+.6,top-.8,mz],.03,.03,4),DKc],[bg([-2.0,ry,1.9],[-2.0,ry+2.6,1.9],.03,.015,4),[60,60,56]]); adda(cy(.14,.14,.45,8),m.team,mx,top-1.7,mz); Q.push([at(new THREE.SphereGeometry(.1,8,6),mx,top+.06,mz),[240,60,40]]);
    put(L); put(Q,m.sign); inUp(()=>{ C.net(-2.25,.75,-2.25,1.35,ry+1.0,{h:.6,step:1.8,y0:ry,skirt:.5,t:.42}); C.solar(1.5,-1.0,ry,{n:2,k:.58}); C.coolers(-2.25,.9,HY0+.75,{n:1,k:.6,q:C.WHITEB[0]}); }); }

  // ---------- ladder up the sunny side ----------
  if(done||b3||d1){ const L=[], a=[LAD[0],0,LAD[2]], b=[LAD[1]+.05,DY,LAD[2]], P=(t,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+o], lc=d1?[104,92,68]:[70,74,70]; [-.35,.35].forEach(o=>L.push([bg(P(0,o),P(1,o),.055,.055,4),lc])); for(let t=.06;t<.99;t+=.065) L.push([bg(P(t,-.35),P(t,.35),.035,.035,4),lc]);
    if(!d1){ [-.42,.42].forEach(o=>L.push([bg([a[0]+.05,1.0,a[2]+o],[b[0],DY+1.1,b[2]+o],.035,.035,4),YEL],[bg([b[0],DY+1.1,b[2]+o],[b[0]-.5,DY+1.1,b[2]+o],.035,.035,4),YEL],[bg([a[0]+.05,0,a[2]+o],[a[0]+.05,1.0,a[2]+o],.035,.035,4),YEL])); bb(L,LAD[0]-.4,LAD[0]+.4,0,.12,LAD[2]-.55,LAD[2]+.55,C.BETON[1]); } mesh(L); }

  // ---------- earth baskets round the feet, gap at the ladder ----------
  if(!b1){ const o={rows:b2||d2?1:2,h:BH,w:BW,burnt:ruin}, e=SB+BW/2; C.hesco(-e,SB,LAD[2]-1.9+3.9,SB,o); C.hesco(-e,-SB,e,-SB,o); C.hesco(-SB,-SB+BW/2,-SB,SB-BW/2,o); if(!d2) C.hesco(SB,-SB+BW/2,SB,LAD[2]-.75,o); }

  // ---------- under the hut: generator, jerrycans, cable reel ----------
  if(done){ const L=[]; bb(L,-1.6,.2,0,.95,-1.4,-.4,TAN[0]); for(let k=0;k<5;k++) bb(L,.2,.24,.15+k*.15,.22+k*.15,-1.3,-.5,[70,66,52]); bb(L,-1.55,.15,.95,1.0,-1.35,-.45,[134,120,90]); L.push([bg([-1.3,.95,-.6],[-1.3,1.5,-.6],.06,.06,6),[60,60,60]]); [[.7,-.4],[.7,-.95],[1.15,-.65]].forEach(([x,z])=>{ bb(L,x-.18,x+.18,0,.55,z-.24,z+.24,TAN[2]); bb(L,x-.06,x+.06,.55,.65,z-.15,z+.15,[92,84,62]); });
    L.push([at(cy(.45,.45,.12,14),-1.0,.45,1.0,PI/2),[150,120,80]],[at(cy(.45,.45,.12,14),-1.0,.45,1.5,PI/2),[150,120,80]],[at(cy(.25,.25,.5,12),-1.0,.45,1.25,PI/2),[40,40,40]]); mesh(L); tufts([[-2.2,-2.2,.5]]); }

  // ---------- construction extras ----------
  if(b1){ const L=[]; C.hesco(-SB-BW/2,-SB,.6,-SB,{rows:1,h:BH,w:BW}); for(let k=0;k<6;k++) bb(L,-2.0,1.4,.1+(k>>1)*.24,.32+(k>>1)*.24,-1.4+(k%2)*.3,-1.14+(k%2)*.3,shade(pick(TAN),.1)); [-1.6,1.0].forEach(x=>bb(L,x-.12,x+.12,0,.1,-1.6,-.6,[150,120,80])); for(let k=0;k<6;k++) bb(L,.5+(k%3)*.55,1.0+(k%3)*.55,.12+(k/3|0)*.34,.44+(k/3|0)*.34,.9,1.7,shade(pick(C.BLOCK),.12)); bb(L,.4,2.2,0,.12,.8,1.8,[150,120,80]); for(let k=0;k<3;k++) bb(L,-2.3,-.6,k*.16,k*.16+.14,1.2,2.2,shade(pick(PLANK),.2)); mesh(L); siteboard(-2.0,.0,0); }
  if(b2||b3) siteboard(SB,-1.6,b2?BH-.1:BH*2-.1);
  if(b2){ const L=[]; for(let k=0;k<6;k++) bb(L,.6+(k%3)*.55,1.1+(k%3)*.55,(k/3|0)*.34,.32+(k/3|0)*.34,-2.2,-1.4,shade(pick(C.BLOCK),.12)); mesh(L); }
  // ---------- ruins ----------
  if(d1){ rubble(-LF+.4,LF-.4,-LF+.4,LF-.4,1.0,60,{ember:.1,cols:[...C.soot(C.SAND),...C.soot(C.BETON)]}); mesh([[bg([1.6,.2,-2.2],[2.5,.5,-1.0],.25,.25,10),[176,168,148]]]); }
  if(d2){ const o={kind:'stone',len:.6,h:.4,cols:[...C.soot(C.SAND),...C.SAND.map(q=>q.map(v=>v*.7))]}; rubble(-LF,LF,-LF,LF,1.5,130,{ember:.04,cols:[...C.soot(C.SAND),...C.soot(C.BETON),...C.SAND.map(q=>q.map(v=>v*.72))]}); const L=[]; [[[-2.9,.3,-2.9],[1.2,.9,-1.8]],[[2.9,.3,2.9],[-.6,.6,2.2]],[[2.9,.3,-2.9],[2.0,1.4,.4]]].forEach(([a,b])=>C.beam(L,a,b,.4,.4,shade(pick(CC),.15)));
    const g=group(.3,.35,-.1); g.rotation.set(.2,.35,-.16); const S=[]; for(let i=0;i<3;i++) for(let j=0;j<3;j++) if((i*3+j)%7!==2) bb(S,-2.1+i*1.4+.03,-.7+i*1.4-.03,.8,1.0,-2.1+j*1.4+.03,-.7+j*1.4-.03,shade(pick(C.soot(C.DECK)),.2)); bb(S,-1.9,1.9,.2,.8,-1.9,1.9,[70,64,56]); [[-2.3,2.3,-2.3,-2.05],[-2.3,-2.05,-2.05,2.3]].forEach(([a,b,c,d])=>bb(S,a,b,.8,1.3,c,d,shade(C.soot(C.WHITEB)[5],.1))); g.add(mesh(S)); mesh(L); C.net(-1.8,1.9,-1.9,1.6,1.7,{h:.3,step:2,y0:.3,part:'broken',t:.5}); }
}
}
