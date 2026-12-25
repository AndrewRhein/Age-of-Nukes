// Iranian watch post (ir-outpost), 1 × 1 tile: the same plan as `outpost`. Kept: the raised hut with windows on all four sides, the ladder on the sunny side,
// the deck with its rail, the roof searchlight (`searchlight`, same bearing and swing), the radio mast on the back corner, the ring of cover round the feet.
// Iranian: the four legs became a square brick pavilion with one tall pointed arch on each side, the hut is buff brick with pointed windows and turquoise
// corners, a low brick dome with a round skylight sits on its roof between stepped merlons, the cover is a low earth wall with merlons.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PV=2.55, PD=.95, DY=5.4;                 // pavilion half size, depth of its arches, deck height
const DK0=2.95;                                // deck half size
const HX=2.05, HY0=DY+.1, HY1=DY+2.95;         // hut half size, floor and wall top
const LAD=[3.75,DK0,1.55];                     // ladder: foot x, top x, z
const SB=3.55, SW=.55, SH=1.05;                // earth wall round the feet: centre line, thickness, height
const DR=1.4, DH=1.75, MASTH=4.2;              // dome radius and height, radio mast above the roof
const WW=1.0, WH=1.6, WS=HY0+.75, WP=[-.95,.95];   // windows: width, height, sill, places
const PI2=Math.PI*2, hut={x0:-HX,x1:HX,z0:-HX,z1:HX}, DKc=[62,58,48], TAN=[[186,164,118],[174,152,106],[196,176,132]];

registerBuilding({ id:'ir-outpost', name:'Iranian watch post', role:'Early warning post · 1 × 1 tile', dist:44, ty:5.6, seed:617,
// the roof searchlight sweeps the approach: 50 degrees either way about its rest bearing and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('searchlight'); if(g) g.rotation.y+=.9*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

function draw(H,st){
  const C=IR(H), {THREE,m,add,mesh,bb,bg,at,cy,GEO,face,shade,pick,PI,R,YEL,tufts,siteboard,rubble,scorch,group,block}=H, {flip}=C;
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2, raw=b1||b2, HP={cols:C.HEAP}, wd=()=>shade(pick(ruin?[[70,54,42],[58,46,38]]:raw||b3?C.WOOD:C.WALNUT),.16);
  const four=p=>[face('x',p),face('z',p),flip(face('x',-p)),flip(face('z',-p))]; if(ruin) scorch(-3.8,3.8,-3.8,3.8);

  // ---------- low earth wall round the feet, gap at the ladder, round corner posts ----------
  { const k=b1?.4:b2?.7:ruin?.5:1, S=[[-SB,SB,-SB,-SB],[-SB,-SB,-SB,SB],[-SB,SB,SB,SB],[SB,SB,-SB,LAD[2]-.75]], cols=raw?C.RAW:ruin?C.soot(C.MUD):C.MUD;
    S.forEach(([x0,x1,z0,z1],i)=>{ if(d2&&i===3) return; const o={x0:x0-SW/2,x1:x1+SW/2,z0:z0-SW/2,z1:z1+SW/2}, h=SH*k*(ruin?[1.3,.8,.9,.6][i]:1); C.box(o,0,h,raw?'buff':'mud',{k:.72,cols}); const L=[]; C.strip(L,C.segs(o,0,.9),h-.02,h+.12,-SW/2,.05,cols[2],{v:ruin?.3:.08}); mesh(L); if(done||b3) (x0===x1?[face('x',x0+SW/2)]:[face('z',z0+SW/2)]).forEach(F=>C.merlons(F,x0===x1?z0:x0,x0===x1?z1:x1,h+.1,{w:.85,h:.62,d:.4,cols:C.MUD})); }); }

  // ---------- brick pavilion: one tall pointed arch on each side ----------
  if(b1){ C.box({x0:-PV-.2,x1:PV+.2,z0:-PV-.2,z1:PV+.2},0,.3,'base',{k:.6}); [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b],i)=>{ const x=a*(PV-.5),z=b*(PV-.5); C.box({x0:x-.5,x1:x+.5,z0:z-.5,z1:z+.5},.3,1.5+i*.35,'buff',{k:.8,cols:C.RAW}); }); }
  else if(d2) { C.box({x0:-PV-.2,x1:PV+.2,z0:-PV-.2,z1:PV+.2},0,.3,'base',{k:.6,cols:C.soot(C.BASE)}); [[1,1,1.2],[1,-1,2.1],[-1,-1,2.9],[-1,1,1.6]].forEach(([a,b,h],i)=>{ const x=a*(PV-.5),z=b*(PV-.5); C.brokenwall(face('x',x+.45),z-.5,z+.5,s=>h+Math.sin(s*4)*.3,{t:.9,k:.8,len:.6,h:.3,rough:.4}); }); }
  else { C.box({x0:-PV-.2,x1:PV+.2,z0:-PV-.2,z1:PV+.2},0,.32,'base',{k:.6,cols:ruin?C.soot(C.BASE):C.BASE}); const c=PV-PD; if(b2){ [[-1,-1],[1,1],[1,-1],[-1,1]].forEach(([a,b])=>block(a*c-.1,a*c+.1,b*c-.1,b*c+.1,.3,DY-.4,m.black)); } four(c).forEach((F,i)=>{ if(d1&&i===0){ C.brokenwall(C.off(F,PD-.1),-PV,-1.45,s=>4.3,{t:.6,len:.6,h:.3,rough:.4,y0:.3}); C.brokenwall(C.off(F,PD-.1),1.45,PV,s=>5-Math.abs(s-2)*.4,{t:.6,len:.6,h:.3,rough:.4,y0:.3}); return; } const e=i%2?PV-.01:PV; C.arcade(F,-e,e,1,.32,DY-.62,{d:i%2?PD-.01:PD,pier:.95,ah:3.9,cols:raw?C.RAW:ruin?C.soot(C.BUFF):C.BUFF,kind:raw?C.RAW:undefined,band:0,back:'dark',burnt:ruin,tile:raw?0:1,ring:raw?C.RAW:C.CREAM}); }); if(!ruin&&!raw) block(-c-.05,c+.05,-c-.05,c+.05,.32,DY-.4,m.black); if(ruin) block(-c+.3,c-.3,-c+.3,c-.3,.3,4.0,m.dark); }

  // everything above the deck sits in a group, so the ruin can lean it as one; kit parts draw into the scene root and are moved into it
  const up=group(0,0,0); if(d1){ up.rotation.set(.05,0,-.13); up.position.set(.1,-.35,0); }
  const inUp=fn=>{ const n=H.root.children.length; fn(); H.root.children.slice(n).forEach(o=>up.add(o)); };

  // ---------- deck on wooden beams, rail ----------
  if(!b1&&!d2) inUp(()=>{ const L=[],o={x0:-DK0,x1:DK0,z0:-DK0,z1:DK0}; for(let i=0;i<6;i++){ const s=-DK0+.35+i*(2*DK0-.7)/5; bb(L,-DK0-.22,DK0+.22,DY-.42,DY-.2,s-.1,s+.1,wd()); bb(L,s-.1,s+.1,DY-.42,DY-.2,-DK0-.22,DK0+.22,wd()); } const n=9,e=2*DK0/n; for(let i=0;i<n;i++) if(!b2||i%4!==2) bb(L,-DK0,LAD[2]>-DK0+i*e-.5&&LAD[2]<-DK0+(i+1)*e+.35?DK0-.05:DK0,DY-.2,DY,-DK0+i*e+.02,-DK0+(i+1)*e-.02,wd());
    if(!b2){ const G=[]; four(DK0-.08).forEach((F,i)=>{ if(d1&&i===0) return; const seg=i?[[-DK0,DK0]]:[[-DK0,LAD[2]-.6],[LAD[2]+.6,DK0]]; seg.forEach(([a,b])=>{ C.gereh(G,F,a,b,DY+.1,DY+.86,{size:.72,q:ruin?C.soot(C.CREAM):C.TURQ,d0:-.08,t:.09,dd:.1}); F.bb(G,a,b,DY+.86,DY+1.0,-.14,.08,shade(ruin?[110,96,74]:C.CREAM[0],.05)); F.bb(G,a,b,DY,DY+.1,-.14,.08,shade(ruin?[110,96,74]:C.CREAM[1],.05)); }); }); mesh(G); if(!d1) four(DK0+.02).forEach(F=>C.teamline(F,-DK0-.05,DK0+.05,DY-.12,{h:.24,d:.08})); }
    mesh(L); });

  // ---------- hut: brick, pointed windows, low dome ----------
  const FS=four(HX), holes=C.archholes(WP.map(s=>[s,WS]),WW,WH), DOOR=[-.95,HY0], hx=[...C.archholes([DOOR],1.05,2.2),...C.archholes([[.95,WS]],WW,WH)];
  if(b2) inUp(()=>{ C.box(hut,DY-.06,HY0+1.5,'buff',{k:.7,cols:C.RAW}); const L=[]; [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b])=>bb(L,a*HX-(a>0?.35:0),a*HX+(a>0?0:.35),HY0+1.5,HY1,b*HX-(b>0?.35:0),b*HX+(b>0?0:.35),shade(pick(C.RAW),.1))); [-1,1].forEach(e=>{ bb(L,-HX,HX,HY1,HY1+.22,e*HX-.12,e*HX+.12,wd()); bb(L,e*HX-.12,e*HX+.12,HY1,HY1+.22,-HX,HX,wd()); }); mesh(L); C.dome(0,0,HY1+.1,DR+.3,{h:DH,drum:.2,cols:'brick',part:'frame',share:.15,wins:0,tile:0}); });
  if(done||b3) inUp(()=>{ C.box(hut,HY0,HY1,'buff',{k:.62,hx,hz:holes,hX:holes,hZ:holes}); FS.forEach((F,i)=>C.archwins(F,(i?WP:[.95]).map(s=>[s,WS]),WW,WH,{rw:.17,nx:2,ny:2,warm:.25,glass:done?1:0})); C.archwins(FS[0],[DOOR],1.05,2.2,{fill:'dark',sill:0,rw:.17}); if(done) C.doors(FS[0],DOOR[0],.9,1.55,{y0:HY0,n:1});
    const y=C.flatroof({...hut,y:HY1,p:.28,over:.2,bh:.3,t:1.2,...(done?{merlons:{w:.8,h:.6,d:.26}}:{band:0})}).top; if(done) C.dome(-.1,-.1,y,DR,{h:DH,drum:.3,cols:'brick',eye:1,wins:0,tile:0}); else C.dome(-.1,-.1,y,DR,{h:DH,drum:.3,cols:'brick',part:'frame',share:.6,wins:0,tile:0}); });
  if(d1) inUp(()=>{ block(-HX+.3,HX-.3,-HX+.3,HX-.3,DY-.1,DY+1.0,m.dark); const o={y0:HY0-.1,t:.35,len:.6,h:.3,rough:.35}, tp=[1.5,2.4,2.8,2.6]; FS.forEach((F,i)=>C.brokenwall(F,-HX+.1,HX-.1,s=>HY0+tp[i]+Math.sin(s*2.2+i)*.35-(i===1?Math.max(0,s)*.5:0),{...o,holes:i?holes:hx})); C.archwins(FS[1],[[-.95,WS]],WW,WH,{rw:.17,fill:'dark',burnt:1}); C.dome(-.3,-.3,HY1-.6,DR+.1,{h:DH,drum:.3,cols:'brick',part:'broken'}); C.teamline(FS[1],-1.9,-.6,HY0+.35,{h:.24,d:.2}); });

  // ---------- roof kit: searchlight, radio mast with team sleeve and red light, whip aerial, cooler ----------
  if(done){ const L=[],Q=[],ry=HY1+.2; { const sx=1.62,sz=1.62,yb=HY1+.44,Y=[],G=[]; L.push([at(cy(.24,.32,.7,10),sx,yb+.1,sz),DKc]); [-.42,.42].forEach(o=>bb(Y,-.07,.07,yb+.4,yb+1.15,o-.05,o+.05,DKc)); Y.push([at(cy(.42,.42,.8,14),.05,yb+.95,0,0,0,PI/2-.25),[214,194,146]]); G.push([at(cy(.36,.36,.08,14),.47,yb+1.06,0,0,0,PI/2-.25),[255,236,190]]); const sl=group(sx,0,sz,up); sl.name='searchlight'; sl.add(mesh(Y)); sl.add(mesh(G,m.sign)); }
    const mx=-1.7,mz=-1.7,top=HY1+.44+MASTH; L.push([bg([mx,ry,mz],[mx,top,mz],.09,.06,6),[206,202,186]]); [.55,.85].forEach(k=>L.push([bg([mx-.6,ry+MASTH*k,mz],[mx+.6,ry+MASTH*k,mz],.035,.035,4),DKc],[bg([mx,ry+MASTH*k,mz-.6],[mx,ry+MASTH*k,mz+.6],.035,.035,4),DKc])); L.push([bg([-1.75,ry,1.75],[-1.75,ry+2.6,1.75],.035,.02,4),[60,60,56]]); add(cy(.17,.17,.5,8),m.team,mx,top-1.3,mz); Q.push([at(new THREE.SphereGeometry(.12,8,6),mx,top+.06,mz),[240,60,40]]); mesh(L); mesh(Q,m.sign); }

  // ---------- ladder up the sunny side ----------
  if(done||b3||d1){ const L=[], a=[LAD[0],0,LAD[2]], b=[LAD[1]+.1,DY,LAD[2]], P=(t,o)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+o], q=ruin?[74,58,44]:C.WALNUT[2]; [-.38,.38].forEach(o=>L.push([bg(P(0,o),P(1.06,o),.075,.075,5),q])); for(let t=.07;t<.99;t+=.075) L.push([bg(P(t,-.38),P(t,.38),.05,.05,5),q]); mesh(L); }
  // ---------- under the wall: jerrycans and boxes ----------
  if(done){ const L=[]; [[-3.0,2.95],[-2.45,2.95]].forEach(([x,z])=>{ bb(L,x-.2,x+.2,0,.55,z-.25,z+.05,TAN[2]); }); mesh(L); tufts([[-3.7,-3.7,.5]]); }
  // ---------- on the site ----------
  if(b1){ const L=[]; C.paving(L,{x0:-PV-.1,x1:PV+.1,z0:-PV-.1,z1:PV+.1},.26,.36,{t:1.1,cols:C.CONCS}); [[1,1],[1,-1],[-1,-1],[-1,1]].forEach(([a,b],i)=>bb(L,a*(PV-.5)-.52,a*(PV-.5)+.52,1.5+i*.35,1.58+i*.35,b*(PV-.5)-.52,b*(PV-.5)+.52,C.RAW[2])); for(let k=0;k<4;k++) for(let i=0;i<3;i++) bb(L,-1.1+i*.62,-.52+i*.62,.32+k*.3,.6+k*.3,-.6,.2,shade(pick(C.RAW),.14)); for(let k=0;k<3;k++) bb(L,.2,1.0,.32+k*.18,.48+k*.18,.6,1.4,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); }
  if(raw||b3) siteboard(SB+.3,-1.4,0);
  // ---------- ruins ----------
  if(d1){ rubble(-2.8,3.2,-2.8,3.2,1.3,60,{ember:.1,...HP}); C.sherds(1.5,3.3,-2,2.8,12,{h:.6,k:.6}); }
  if(d2){ rubble(-3,3,-3,3,1.9,130,{ember:.04,...HP}); C.lay(()=>C.dome(0,0,0,DR+.1,{h:DH,drum:.3,cols:'brick',part:'broken',core:0}),[.6,1.0,.7],[.5,.2,-.45]); C.sherds(-2.4,3,-1,3,20,{h:1.1,k:.65}); const L=[]; for(let i=0;i<6;i++){ const a=R()*3.1,x=-1+R()*2,z=-1.4+R()*2.8; L.push([bg([x-Math.cos(a)*1.5,.9+R()*.6,z-Math.sin(a)*1.5],[x+Math.cos(a)*1.5,.9+R()*.9,z+Math.sin(a)*1.5],.1,.1,5),wd()]); } mesh(L); }
}
}
