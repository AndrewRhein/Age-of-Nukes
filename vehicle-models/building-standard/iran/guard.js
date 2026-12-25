// Iranian guard tower (ir-guard), 2 × 2 tiles: the same plan as `guard`. Kept: the blast skirt at the foot, the shaft with three levels of firing slits, the
// overhanging fighting top with its slit band, the remote cannon turret on its open roof (`turret`, same place and swing), the door portal on the sunny
// side, the caged ladder, searchlight, mast, the same height and lot.
// Iranian: a round citadel tower in ochre earth that narrows upward, inside a low leaning wall with stepped merlons and small round corner towers; a tiled
// portal as the door, thin bands of tile, a crown of big stepped merlons, and a round cast gun turret in sand and brown.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const W=5.5, WH=2.9, WB=.09;                         // low outer wall: half size, height, lean
const R0=4.45, R1=3.65, SY=14.2;                      // round shaft: foot, head, top
const FR=4.75, FY0=15.2, FY1=18.4, PP=.45;            // fighting top: radius, floor, roof deck, parapet
const TX=.5, TR=1.85, PED=1.35;                       // turret ring centre (x), radius, height of its earth drum
const CT=[[-W+.5,W-.5],[W-.5,W-.5],[W-.5,-W+.5]], CR=1.35, CH=3.5;   // small corner towers
const SLY=[5.6,8.9,12.0], SLA=[[.28,-.55,1.35,2.15],[-.12,.75,1.75],[.35,-.5,1.3,2.2]];   // slits: heights, angles from +X to +Z
const LA=2.62, SW=.42, SH=1.35;                       // ladder angle, slit size
const PI2=Math.PI*2, DK=[56,54,48], LT=[255,226,160];
const SAND=[[206,184,136],[196,174,126],[214,194,148]], BRN=[[124,86,56],[112,77,50]], STEELD=[58,52,44];
const wall={x0:-W,x1:W,z0:-W,z1:W}, rad=y=>R0+(R1-R0)*y/SY, P=(a,r,y)=>[Math.cos(a)*r,y,Math.sin(a)*r];
const nz=(a,b)=>{ const s=Math.sin(a*12.9898+b*78.233)*43758.5453; return s-Math.floor(s); };

registerBuilding({ id:'ir-guard', name:'Iranian guard tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon turret scans: about 25 degrees either way over the sunny side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },
build(H){ draw(H,'done'); }, build1(H){ draw(H,'b1'); }, build2(H){ draw(H,'b2'); }, build3(H){ draw(H,'b3'); }, destroyed1(H){ draw(H,'d1'); }, destroyed2(H){ draw(H,'d2'); }});

// round cast turret in lapped plates, sand with brown patches, long cannon along +X. tilt = barrel angle
function gunhouse(H,g,ruin,tilt=0){ const {mesh,at,GEO,shade,pick,m,cy,PI,THREE}=H, L=[], sa=()=>shade(ruin?[112,98,74]:pick(SAND),.1), br=()=>shade(ruin?[78,60,46]:pick(BRN),.1), k=()=>shade(ruin?[40,36,32]:STEELD,.1);
  const pr=[[1.7,.42],[1.75,.85],[1.5,1.4],[1.02,1.78],[.3,1.92]], n=16; for(let j=0;j<4;j++) for(let i=0;i<n;i++){ const a0=i/n*PI2+.02,a1=(i+1)/n*PI2-.02,[r0,y0]=pr[j],[r1,y1]=pr[j+1],c=(a,r,y,o)=>[Math.cos(a)*(r+o)*1.12,y+o*.6,Math.sin(a)*(r+o)*.98]; const G=new THREE.BufferGeometry(),A=c(a0,r0,y0+.02,.05),B=c(a1,r0,y0+.02,.05),D=c(a1,r1,y1,.05),E=c(a0,r1,y1,.05); G.setAttribute('position',new THREE.Float32BufferAttribute([...A,...E,...B,...B,...E,...D],3)); G.computeVertexNormals(); L.push([G,nz(Math.floor(i/3)+j,j*.7+Math.floor(i/3))>.58?br():sa()]); }
  g.add(mesh([[at(cy(1.6,1.7,.9,16),0,.85,0),[30,26,22]],[at(cy(.8,1.4,.5,16),0,1.35,0),[30,26,22]]]));
  // hatch, sight box, smoke tubes, stowage at the back
  L.push([at(cy(.42,.46,.24,12),-.55,1.98,.5),br()],[at(cy(.3,.3,.14,12),-.55,2.12,.5),k()],[at(GEO(.6,.6,.5),.25,2.1,-.55),sa()],[at(GEO(.75,.7,2.3),-2.0,.95,0),br()]); [-.75,0,.75].forEach(z=>L.push([at(GEO(.86,.12,.6),-2.0,1.36,z),sa()])); [-1,1].forEach(s=>{ for(let i=0;i<3;i++) L.push([at(cy(.1,.1,.5,8),.7-i*.28,1.05,s*1.62,s*.7,0,-.5),k()]); }); if(!ruin) L.push([at(cy(.03,.02,1.9,4),-1.45,2.6,.8),k()]);
  const X=(r,x0,x1,c)=>{ const c0=Math.cos(tilt),s0=Math.sin(tilt),o=1.2,u=(x0+x1)/2-o; L.push([at(cy(r,r,x1-x0,10),o+u*c0,1.02+u*s0,0,0,0,-PI/2+tilt),c]); }; L.push([at(GEO(.8,.7,.95),1.6,1.0,0),br()]); X(.21,1.8,2.9,sa()); X(.14,2.9,ruin?3.7:4.7,br()); if(!ruin) X(.23,3.5,4.05,sa()); if(!ruin) X(.2,4.6,5.05,k());
  g.add(mesh(L)); if(!ruin) g.add(mesh([[at(GEO(.06,.36,.36),.58,2.15,-.55),[60,110,126]]],m.pane)); }

function draw(H,st){
  const {THREE,m,add,mesh,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,YEL,tufts,siteboard,rubble,scorch,group}=H, C=IR(H), {flip}=C;
  const done=st==='done', b1=st==='b1', b2=st==='b2', b3=st==='b3', d1=st==='d1', d2=st==='d2', ruin=d1||d2, raw=b1||b2, SM=C.soot(C.MUD), HP={cols:C.HEAP};
  const FACES=[face('x',W),face('z',W),flip(face('x',-W)),flip(face('z',-W))], wd=()=>shade(pick(ruin?[[70,54,42],[58,46,38]]:raw||b3?C.WOOD:C.WALNUT),.18);
  if(ruin) scorch(-W-.3,W+.9,-W-.3,W+.4);

  // ---------- low outer wall: leaning earth, stepped merlons, small round corner towers ----------
  if(ruin){ const hf=[s=>s<-1?2.6:1.7,s=>2.3+Math.sin(s*1.1)*.8,s=>2.8,s=>2.6]; FACES.forEach((F,i)=>C.brokenwall(F,-W+.2,W-.2,s=>(d2?.5:1)*hf[i](s),{kind:'mud',t:.6,rough:.5,holes:i?[]:[[-1.8,1.8,0,4]]})); CT.forEach(([x,z],i)=>C.roundtower(x,z,CR,d2?1.2+i*.3:2.2+(i%2)*.8,{part:'broken',k:.7})); H.block(-W+.7,W-.7,-W+.7,W-.7,0,.5,m.dark); }
  else { const h=b1?1.4:b2?2.6:WH; if(raw) C.batter(wall,0,h,{b:WB,kind:'buff',cols:C.RAW,k:.9}); else { const t=C.batter(wall,.7,h,{b:WB,k:.8}); FACES.slice(0,2).forEach(F=>C.wall(F,-W,W,0,.75,'base',{k:.6})); FACES.slice(2).forEach(F=>C.wall(F,-W,W,0,.75,'base',{k:.6})); C.merlons(t,h,{cols:C.MUD,w:1.15,h:.95,d:.4}); } const L=[],i=WB*h; C.paving(L,{x0:-W+i,x1:W-i,z0:-W+i,z1:W-i},h-.08,h+.05,{t:1.6,cols:raw?C.CONCS:C.STRAW}); mesh(L);
    CT.forEach(([x,z],k)=>C.roundtower(x,z,CR,b1?1.7+k*.2:b2?3.0:CH,{taper:.85,k:.72,slits:0,p:.3,merlons:done||b3&&k!==1?1:0,...(raw?{part:'frame',cols:C.RAW,kind:'buff'}:{}),full:CH})); }

  // ---------- tiled door portal ----------
  { const F=face('x',W-.35), o={y0:0,d:.75,bk:.9,yb:WH,b:.45,aw:2.1,ah:4.0,kind:'mud',fill:'dark',door:1}; if(b1){ F.bx(-1.7,1.7,0,1.9,-.4,.6,m.slab); C.wall(C.off(F,.6),-1.7,1.7,0,1.9,'buff',{k:.8,cols:C.RAW,holes:[[-1,1,0,2]]}); C.off(F,.6).bx(-1,1,0,1.9,0,.04,m.black); } else if(!d2) C.iwan(F,0,3.5,6.0,{...o,...(b2?{part:'frame'}:b3?{tiled:.5}:d1?{part:'broken'}:{merlons:{w:.85,h:.7,d:.25}})}); else { F.bx(-1.7,-.95,0,2.6,-.6,.6,m.dark); C.brokenwall(C.off(F,.6),-1.7,-.9,s=>3,{kind:'tile',t:.3}); } }

  // ---------- round shaft ----------
  const slit=(a,r,y,L,B)=>{ const t=.2; B.push([at(GEO(.12,SH,SW),...P(a,r+.12,y),0,-a,0),[12,10,8]],[at(GEO(.12,SW*.71,SW*.71).applyMatrix4(new THREE.Matrix4().makeRotationX(PI/4)),...P(a,r+.12,y+SH/2),0,-a,0),[12,10,8]]); const q=()=>shade(pick(ruin?C.soot(C.CREAM):C.CREAM),.06); [-1,1].forEach(e=>L.push([at(GEO(.3,SH+.1,t).translate(0,0,e*(SW/2+t/2)),...P(a,r+.1,y),0,-a,0),q()],[at(GEO(.32,.62,t).applyMatrix4(new THREE.Matrix4().makeRotationX(-e*PI/4)).translate(0,SH/2+.18,e*(SW/2-.02)),...P(a,r+.1,y),0,-a,0),q()])); L.push([at(GEO(.42,.2,SW+.7),...P(a,r+.12,y-SH/2-.1),0,-a,0),q()]); };
  if(b1) C.roundtower(0,0,R0,4.0,{part:'frame',kind:'buff',cols:C.RAW,full:SY,taper:R1/R0,slits:0,k:1.1});
  else if(b2) C.roundtower(0,0,R0,SY,{part:'frame',kind:'buff',cols:C.RAW,full:SY,taper:R1/R0,slits:0,k:1.1});
  else if(!ruin) C.roundtower(0,0,R0,SY,{taper:R1/R0,slits:0,p:0,merlons:0});
  else if(d1){ C.shell(C.conemap(0,0,R0,R1,0,SY),0,PI2*R0,.4,SY,{len:1.5,h:1,cols:SM,k0:-.6,closed:1,back:0,rough:.12,on:(u,v)=>{ const a=u/R0-.45; return v<SY-(Math.cos(a)>.35?(Math.cos(a)-.35)*6.5:0)-nz(Math.round(u),1)*1.0; }}); add(cy(R1-.8,R0-.7,SY-5,18),m.dark,0,(SY-5)/2,0); mesh([[at(cy(1.9,2.3,5.6,12),-1.3,SY-2.8,-.9),SM[1]]]); }
  else { C.shell(C.conemap(0,0,R0,R1,0,SY),0,PI2*R0,.3,6,{len:1.5,h:1,cols:SM,k0:-.6,closed:1,back:0,rough:.14,on:(u,v)=>v<2.6-1.9*Math.cos(u/R0-.6)+Math.sin(u*1.4)*.6}); add(cy(R0-1.1,R0-.7,1.4,16),m.dark,0,.7,0); }
  if(!b1&&!d2){ const L=[],B=[]; SLY.forEach((y,j)=>SLA[j].forEach(a=>{ if(b2&&y>9||d1&&(y>10||y>7&&a<1.2)) return; slit(a,rad(y),y,L,B); })); mesh(L); mesh(B,m.black);
    if(done||b3) [7.25,13.35].forEach(y=>{ const r=rad(y)+.16; C.tiles(C.cylmap(0,0,r),[0,PI2*r,y-.42,y+.42],{pat:'chain',size:.84,ny:1}); const E=[]; [-.5,.5].forEach(o=>C.hoop(E,0,0,y+o,.16,r+.1,C.CREAM[0],.25)); mesh(E); });
    if(d1){ const y=7.25,r=rad(y)+.16; C.tiles(C.cylmap(0,0,r),[r*.9,PI2*r,y-.42,y+.42],{pat:'chain',size:.84,ny:1,burnt:1}); } }

  // ---------- fighting top: earth corbels with dark drop holes, slit band, crown of stepped merlons ----------
  const corbels=(o={})=>{ const L=[],n=20,{on,cols=C.MUD}=o; if(!on) add(cy(FR-.25,R1-.1,FY0-SY+.02,24),m.black,0,(FY0+SY)/2,0); for(let i=0;i<n;i++){ const a=(i+.5)/n*PI2; if(on&&!on(a)) continue; [[R1+.25,SY-.35,.35],[R1+.65,SY,.45],[FR-.1,SY+.42,.45]].forEach(([r,y,h])=>L.push([at(GEO(.9,h,.62),...P(a,r-.45,y+h/2),0,-a,0),shade(pick(cols),.1)])); } mesh(L); };
  if(b2){ corbels({cols:C.RAW}); const L=[]; L.push([at(cy(FR+.1,FR+.1,.3,24),0,FY0+.02,0),C.CONCS[0]]); for(let i=0;i<10;i++){ const a=i/10*PI2,b=(i+1)/10*PI2; L.push([bg(P(a,FR-.4,FY0),P(a,FR-.4,FY1),.17,.17,5),wd()],[bg(P(a,FR-.4,FY1-.1),P(b,FR-.4,FY1-.1),.15,.15,5),wd()],[bg(P(a,FR-.4,FY1),P(a+PI,FR-.4,FY1),.13,.13,5),wd()]); L.push([bg(P(a,FR+.05,FY0+1.1),P(b,FR+.05,FY0+1.1),.05,.05,4),YEL],[bg(P(a,FR+.05,FY0),P(a,FR+.05,FY0+1.1),.05,.05,4),YEL]); } mesh(L); C.shell(C.cylmap(0,0,FR-.2),1.4*FR,4.6*FR,FY0+.15,FY0+1.9,{cols:C.RAW,k0:-.4}); }
  if(done||b3){ corbels(); add(cy(FR-.12,FR-.12,FY1-FY0,28),m.black,0,(FY0+FY1)/2,0); const l=PI2*FR,L=[],B=[]; C.shell(C.cylmap(0,0,FR),0,l,FY0,FY1+.05,{len:1.5,h:1.05,cols:C.MUD,v:.07,gap:0,closed:1}); C.hoop(L,0,0,FY0+.06,.26,FR+.26,C.CREAM[1],.4); for(let i=0;i<12;i++) slit((i+.5)/12*PI2,FR,FY0+1.3,L,B); L.push([at(cy(FR+.02,FR+.02,.14,28),0,FY1,0),shade(C.STRAW[0],.06)]); mesh(L); mesh(B,m.black); C.shell(C.cylmap(0,0,FR+.06),0,l,FY1,FY1+PP,{len:1.3,h:.5,cols:C.MUD,k0:-.42,closed:1,back:0});
    if(done){ C.merlonring(0,0,FR+.14,FY1+PP,{w:1.75,h:1.25,d:.5,cols:C.MUD}); C.teamring(0,0,FR+.08,FY1-.3,{h:.5}); } else C.merlonring(0,0,FR+.14,FY1+PP,{w:1.75,h:1.25,d:.5,cols:C.MUD,a0:1.8,a1:5}); C.roundtower(TX,0,TR+.35,FY1+PED,{y0:FY1,slits:0,p:0,merlons:0,taper:.94,k:.6}); }
  if(d1){ const back=a=>Math.cos(a-.45)<.3; corbels({on:back,cols:SM}); C.shell(C.cylmap(0,0,FR),0,PI2*FR,FY0-.1,FY1,{len:1.5,h:.95,cols:SM,k0:-.5,closed:1,back:0,on:(u,v)=>{ const a=u/FR; return back(a)&&v<FY1-1.6*Math.max(0,Math.cos(a-.45)+.4)-nz(Math.round(u),v)*.9; }}); C.merlonring(0,0,FR+.14,FY1-.15,{w:1.75,h:1.25,d:.5,cols:SM,a0:2.7,a1:4.6,gone:.2}); const L=[]; for(let i=0;i<7;i++){ const z=-3.4+i*.9; L.push([bg([-3.6,FY0+.2,z],[-.2+R()*2.4,FY0-.1-R()*1.2,z+J(.8)],.14,.14,5),wd()]); } mesh(L); C.teamring; { const T=[]; for(let i=0;i<4;i++){ const a=2.05+i*.2; T.push(at(GEO(.1,.42,.84),...P(a,FR+.2,FY0+.7),0,-a,0)); } add(H.merge(T),m.team); } }

  // ---------- roof weapon and kit ----------
  if(done){ const g=group(TX,FY1+PED,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.2,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g); gunhouse(H,g,0);
    const L=[],Q=[],sx=-2.7,sz=2.6; L.push([at(cy(.3,.38,.9,10),sx,FY1+.45,sz),DK]); [-.42,.42].forEach(o=>bb(L,sx-.08,sx+.08,FY1+.9,FY1+1.8,sz+o-.06,sz+o+.06,DK)); L.push([at(cy(.44,.44,.8,14),sx+.1,FY1+1.55,sz,0,0,PI/2-.3),SAND[2]]); Q.push([at(cy(.38,.38,.1,14),sx+.5,FY1+1.68,sz,0,0,PI/2-.3),[255,236,190]]);
    const mx=-3.0,mz=-2.6,top=FY1+5.2; L.push([bg([mx,FY1,mz],[mx,top,mz],.1,.06,6),[206,202,186]]); [FY1+3.2,FY1+4.5].forEach(y=>L.push([bg([mx-.55,y,mz],[mx+.55,y,mz],.04,.04,4),DK])); add(cy(.2,.2,.7,8),m.team,mx,top-1.3,mz); Q.push([at(new THREE.SphereGeometry(.16,8,6),mx,top+.1,mz),[240,60,40]]); mesh(L); mesh(Q,m.sign); tufts([[-W+.2,W+.4,.7],[W-.4,-W-.2,.6]]); }
  if(b3){ const L=[]; bb(L,-3.0,-1.6,FY1,FY1+1.0,1.2,2.4,C.WOOD[0]); L.push([at(cy(TR,TR+.1,.3,24),TX,FY1+PED+.15,0),[86,78,64]]); mesh(L); }
  // ---------- caged service ladder ----------
  if(done||b3){ const L=[],y0=WH+.3,y1=SY-.2,Pt=(o,y,d)=>{ const a=LA-.5,r=rad(y)+d; return [Math.cos(a)*r-Math.sin(a)*o,y,Math.sin(a)*r+Math.cos(a)*o]; }; [-.3,.3].forEach(o=>L.push([bg(Pt(o,y0,.45),Pt(o,y1,.45),.05,.05,4),DK])); for(let y=y0+.3;y<y1;y+=.55) L.push([bg(Pt(-.3,y,.45),Pt(.3,y,.45),.035,.035,4),DK]); for(let y=y0+2.2;y<y1;y+=1.4){ const c=[[-.4,.45],[-.36,.9],[0,1.1],[.36,.9],[.4,.45]]; for(let k=0;k<4;k++) L.push([bg(Pt(...[c[k][0],y,c[k][1]]),Pt(...[c[k+1][0],y,c[k+1][1]]),.04,.04,4),DK]); } mesh(L); }
  // ---------- wooden beams through the shaft ----------
  if(!b1&&!ruin){ const L=[]; for(let i=0;i<9;i++){ const a=i/9*PI2+.25,y=10.45,r=rad(y); L.push([bg(P(a,r-.2,y),P(a,r+.75,y),.11,.11,6),wd()]); } mesh(L); }

  // ---------- on the site ----------
  if(raw){ const L=[]; for(let k=0;k<3;k++) for(let i=0;i<4;i++) bb(L,-5+i*.75,-4.35+i*.75,(b1?1.45:2.65)+k*.42,(b1?1.82:3.02)+k*.42,4.1,5.0,shade(pick(C.RAW),.14)); if(b1) for(let k=0;k<4;k++) bb(L,3.4,4.6,1.45+k*.22,1.65+k*.22,3.4,4.5,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); }
  if(b1||b2) siteboard(W+.5,-3.2,0); if(b3) siteboard(W+.5,-3.2,0);
  // ---------- ruins ----------
  if(d1){ const g=group(1.8,WH+2.1,1.7); g.rotation.set(.35,-.9,-.5); g.scale.setScalar(1.2); gunhouse(H,g,1,-.3); rubble(-W+.8,W-.2,-W+.8,W-.2,2.6,170,{ember:.08,...HP}); C.sherds(1,W-.4,-2,W-.4,22,{h:1.6,k:.8}); }
  if(d2){ rubble(-W+.2,W,-W+.2,W,3.0,300,{ember:.04,...HP}); const g=group(1.4,1.7,1.9); g.rotation.set(.3,.9,.15); g.scale.setScalar(1.25); gunhouse(H,g,1,-.25); C.lay(()=>{ C.shell(C.cylmap(0,0,FR),0,FR*1.9,0,1.5,{len:1.4,h:.75,cols:SM,k0:-.5}); C.merlonring(0,0,FR+.1,1.5,{w:1.7,h:1.2,d:.5,cols:SM,a0:0,a1:1.9}); },[-3.4,1.5,-1.6],[.35,-.2,.35]); C.sherds(-3,W,-3,W-.4,40,{h:2,k:.8}); }
}
}
