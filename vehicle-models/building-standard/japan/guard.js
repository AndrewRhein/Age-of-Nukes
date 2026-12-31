// Japanese guard tower (jp-guard), 2 × 2 tiles: the same plan as `guard`. Kept: the leaning blast skirt, the tall shaft with levels of firing slits, the
// overhanging fighting top with a slit band, the remote cannon turret on its open deck (`turret`, unchanged), the door portal on the sunny side behind
// sandbags, the wall along the shaded flank, ladder, searchlight and aerial.
// Japanese: a castle corner turret: fitted granite, a white shaft over black boards, one silver tiled eave with a gable, a white lookout storey whose
// deck lies behind a low parapet with a tiled coping; a roofed timber door; a white loopholed wall on a stone foot.
{
const A=3.95, SH=5.6, E1=13.0;                         // shaft: half size, top of the stone, eave
const B=4.15, FY0=14.3, FY1=18.1, PH=.8;               // fighting top: half size, foot, deck, parapet
const TX=.5, TR=1.85, DK=[52,60,66], LT=[255,226,160]; // turret ring centre and radius

registerBuilding({ id:'jp-guard', name:'Japanese Guard Tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon turret scans: about 25 degrees either way over the sunny side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,at,cy,bg,GEO,PI,group,bb,shade,pick,face,mesh,block}=H, L=[],Q=[];
  const four=a=>[face('x',a),face('z',a),flip(face('x',-a)),flip(face('z',-a))], box=a=>({x0:-a,x1:a,z0:-a,z1:a});
  // ---------- granite skirt, white shaft over black boards, tiled eave with gables ----------
  C.ishigaki(box(A),0,SH,{b:.22,k:.95}); block(-A+.1,A-.1,-A+.1,A-.1,0,FY0,m.black);
  four(A).forEach(F=>{ const h=[...C.slits(F,[-2.4,0,2.4],8.35,{w:1,h:.9}),...C.slits(F,[-1.6,1.6],10.95,{w:1.2,h:1.3})]; C.castlewall(F,-A,A,SH,E1,{boards:.5,win:0,holes:h}); F.bb(L,-A,A,9.2,9.45,0,.36,C.WHT); });
  C.tileroof({...box(A),y:E1,h:1.35,run:1.1,over:1.0,kind:'skirt',tw:.76,th:.66,deck:0}); C.chidori(face('x',A),0,E1+.3,3.9,1.75,{out:.45,len:1.6,tw:.56,th:.5}); C.karahafu(face('z',A),-2.1,2.1,E1+.05,1.25,{d:1.05,back:.9,k:.62,front:'white',band:0});
  // ---------- white fighting top: slit band, dark beams, deck behind a parapet with a tiled coping ----------
  block(-B+.1,B-.1,-B+.1,B-.1,FY0-.5,FY1,m.slab); four(B).forEach(F=>{ const h=C.slits(F,[-2.9,-1,1,2.9],16.2,{w:1.15,h:1.0}); C.wall(F,-B,B,FY0-.55,FY1,'plaster',{holes:h}); F.bb(L,-B-.05,B+.05,FY0-.75,FY0-.45,0,.34,shade(C.POST,.1)); for(let i=0;i<7;i++) F.bb(L,-B+.2+i*1.3-.12,-B+.2+i*1.3+.12,FY0-1.15,FY0-.75,-.4,.3,shade(C.POST,.1));
    F.bx(-B,B,FY1-.1,FY1+PH,-.42,-.02,m.black); for(let i=0;i<6;i++){ const a=-B+i*B/3; F.bb(L,a+.02,a+B/3-.02,FY1,FY1+PH,-.06,.06,shade(pick(C.PLASTER),.08)); F.bb(L,a+.02,a+B/3-.02,FY1,FY1+PH,-.5,-.4,shade(pick(C.PLASTER),.08)); } for(let i=0;i<14;i++){ const e=(2*B+.5)/14,a=-B-.25+i*e; F.bb(L,a+.03,a+e-.03,FY1+PH,FY1+PH+.2,-.72,.42,shade(pick(C.KAWARA),.14)); F.bb(L,a+.03,a+e-.03,FY1+PH+.2,FY1+PH+.4,-.46,.12,shade(pick(C.KAWARA),.14)); } F.bb(L,-B-.1,B+.1,FY1+PH+.4,FY1+PH+.54,-.34,0,C.KAWARA[0]); F.bb(L,-B-.03,B+.03,FY1-.5,FY1-.22,0,.26,shade(C.POST,.1)); });
  { const D=[]; for(let i=-3;i<3;i++) for(let j=-3;j<3;j++) bb(D,i*1.25+.04,(i+1)*1.25-.04,FY1-.05,FY1+.08,j*1.25+.04,(j+1)*1.25-.04,shade([128,126,120],.15)); mesh(D); }
  { const g=group(TX,FY1,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g);
    H.frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,m.hull,g);
    const L=[],Gl=[]; L.push([at(GEO(1.2,.9,.9),1.35,1.05,0),[70,76,62]],[at(cy(.11,.13,3.3,10),3.2,1.1,0,0,0,-PI/2),[52,56,50]],[at(cy(.17,.17,1.0,10),2.2,1.1,0,0,0,-PI/2),[74,80,64]],[at(cy(.16,.16,.42,10),4.85,1.1,0,0,0,-PI/2),[40,42,40]]); [-.24,.24].forEach(o=>L.push([at(GEO(.3,.06,.24),4.85,1.1+o,0),[40,42,40]]));
    L.push([at(GEO(.8,.55,.45),.2,1.95,-.95),[96,102,84]],[at(GEO(.9,.6,.5),-.5,.75,1.45),[86,96,70]],[at(GEO(.75,.06,.45),-.5,1.08,1.45),[62,70,52]],[bg([-1.2,1.75,.6],[-1.3,3.4,.6],.03,.02,4),[40,40,40]],[at(GEO(.5,.08,.5),-.9,1.78,-.4),[62,70,52]]); Gl.push([at(GEO(.06,.36,.3),.62,1.98,-.95),[60,110,126]]);
    g.add(mesh(L)); g.add(mesh(Gl,m.pane)); }

  { const sx=-3.0,sz=3.0; L.push([at(cy(.3,.38,.6,10),sx,FY1+.3,sz),DK]); [-.42,.42].forEach(o=>bb(L,sx-.08,sx+.08,FY1+.6,FY1+1.5,sz+o-.06,sz+o+.06,DK)); L.push([at(cy(.42,.42,.8,14),sx+.1,FY1+1.25,sz,0,0,PI/2-.3),[176,184,188]]); Q.push([at(cy(.36,.36,.1,14),sx+.5,FY1+1.38,sz,0,0,PI/2-.3),[255,236,190]]);
    const mx=-3.0,mz=-3.0,top=FY1+5.2; L.push(...[0,1,2,3].map(k=>[bg([mx,FY1+k*1.3,mz],[mx,FY1+1.3+k*1.3,mz],.13,.12,6),k%2?C.WHT:C.ORANGE])); [FY1+1.4,FY1+2.8].forEach(y=>L.push([bg([mx-.5,y,mz],[mx+.5,y,mz],.03,.03,4),DK])); add(cy(.16,.16,.6,8),m.team,mx,top-1.2,mz); Q.push([at(new THREE.SphereGeometry(.14,8,6),mx,top+.1,mz),[240,60,40]]); L.push([bg([mx+.8,FY1,mz-.6],[mx+.8,FY1+3.4,mz-.6],.03,.02,4),[60,60,60]]);
  }
  // ---------- service ladder on the back, roofed timber door, wall along the shaded flank ----------
  { const F=flip(face('x',-A)); [-.32,.32].forEach(o=>F.bb(L,2.6+o-.05,2.6+o+.05,SH,E1-.2,.35,.45,DK)); for(let y=SH+.4;y<E1-.3;y+=.45) F.bb(L,2.28,2.92,y,y+.07,.36,.44,DK); }
  { const o={x0:3.6,x1:5.45,z0:-1.6,z1:1.6}; block(o.x0,o.x1,o.z0,o.z1,0,3.1,m.black); const X=face('x',o.x1); const d=C.irondoors(X,0,2.0,2.45,{}); C.wall(X,-1.6,1.6,0,3.1,'stone',{holes:[d]}); C.wall(face('z',o.z1),o.x0,o.x1,0,3.1,'stone',{}); C.wall(flip(face('z',o.z0)),o.x0,o.x1,0,3.1,'stone',{}); C.tileroof({...o,y:3.1,h:1.1,over:.5,verge:.35,kind:'gable',ax:'x',tw:.56,th:.5,band:0,eave:'wood',gable:'white'}); X.bb(L,-.3,.3,2.72,2.95,.3,.8,DK); X.bb(Q,-.24,.24,2.62,2.72,.35,.78,LT); }
  C.dobei(-5.1,6.0,4.3,6.0,3.3,{foot:1.1,lines:0,t:.55});
  H.sandbags(6.75,-.4,3.8,3,PI/2); H.sandbags(5.9,2.6,1.6,3,0);
  { const P=[]; [[3.5,4.95],[4.3,4.95],[3.9,4.95,.55]].forEach(([x,z,y=0])=>bb(P,x-.38,x+.38,y,y+.52,z-.28,z+.28,shade([92,104,68],.15))); mesh(P); }
  mesh(L); mesh(Q,m.sign); H.tufts([[-5.1,-4.7,.7],[5,-4.9,.7],[-4.8,6.6,.6]]);
}});
}
