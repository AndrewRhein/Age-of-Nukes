// German guard tower (de-guard), 2 × 2 tiles: the same plan as `guard`. Kept: battered foot, tall shaft with firing slits, overhanging fighting top with a slit band,
// the cannon on the roof (group `turret`, same swing), steel door behind sandbags on the sunny side, blast wall along the shaded flank.
// German: the round tower of a town gate. Rubble shaft with red sandstone slits, corbels, a half-timbered fighting top, a red tiled roof cut off for the gun deck,
// a slim round stair turret at the back corner under a tall red cone, the blast wall as a piece of town wall with a tiled coping.
{
// ---------- every number (metres) ----------
const R0=5.3, KH=3.0, SR=3.65, SY=13.2;                       // foot: radius, height; shaft: radius, top
const FR0=4.85, FY0=14.5, FY1=17.3, DY=19.0, DR=3.15;         // fighting top: radius, floor, eave; gun deck and its radius
const TX=.5, TR=1.85;                                         // gun ring centre (x), radius
const SX=-3.1, SZ=3.1, SR2=1.35, ST=19.4;                     // stair turret: middle, radius, eave
const DP=[4.1,5.75,1.45,3.6];                                 // door portal: x0, x1, half width, height
const WZ=6.2, WX0=-5.0, WX1=4.3, WH=3.3;                      // blast wall
const RUB=[[158,140,118],[146,128,107],[172,154,130],[136,119,100],[164,150,132]], FOOT=[[128,116,102],[118,106,92],[138,126,112]], DK=[52,56,60], LT=[255,226,160];

registerBuilding({ id:'de-guard', name:'German Guard Tower', role:'Attacks nearby land, sea and air units · 2 × 2 tiles', dist:72, ty:9.5, seed:433,
// the roof cannon scans: about 25 degrees either way over the sunny side and back
anim:{ frames:16, fps:6, run(root,t){ const g=root.getObjectByName('turret'); if(g) g.rotation.y+=.45*Math.sin(2*Math.PI*t); } },

build(H){
  const C=DE(H), {flip,facet}=C, S=C.SAND, Q=C.QUADER, {THREE,m,PI,add,mesh,bx,bb,bg,at,cy,GEO,face,glaze,hazard,shade,pick,frustum,group,tufts,sandbags}=H, L=[], N=[];
  // ---------- battered foot and round shaft ----------
  C.rundturm(0,0,R0-.1,0,KH,{cols:FOOT,h:.75,len:1.3,taper:.82}); { const B=[]; C.ringbox(B,0,0,KH+.08,SR,{h:.32,d:.85,n:22,q:Q[3]}); [7.9,11.0].forEach(y=>C.ringbox(B,0,0,y,SR-.03,{h:.28,d:.26,n:22,q:S[1]})); mesh(B); }
  C.rundturm(0,0,SR,KH-.1,SY,{cols:RUB,h:.66,len:1.2,slits:[[.45,6.2],[1.15,6.2],[-.2,9.5],[.8,9.5],[1.7,9.5],[.4,12],[1.2,12],[3,9.5],[4,6.2],[5,9.5]].map(([a,y])=>[a,y,.62,1.5])});
  C.kragsteine(0,0,SY-.3,FY0,SR,FR0,{n:20,q:S[2]});
  // ---------- fighting top: timbered, a slit band between the rails, team ring under it ----------
  { const n=12,w=FR0*Math.tan(PI/n); add(cy(FR0-.02,FR0-.02,FY1-FY0,n).rotateY(PI/2-PI/n),m.black,0,(FY0+FY1)/2,0); for(let k=0;k<n;k++){ const f=facet(0,0,FR0,k*2*PI/n); C.fachwerk(f,-w,w,FY0,FY0+1.6,{step:1.6,w:.22,pat:['x'],d:.26}); glaze(f,-w+.15,w-.15,FY0+1.75,FY1-.25,2,1,{warm:.35,fr:0}); [[-w-.03,-w+.16],[w-.16,w+.03]].forEach(([a,b])=>f.bb(L,a,b,FY0,FY1,0,.28,shade(C.EICHE,.15))); f.bb(L,-w-.04,w+.04,FY0+1.56,FY0+1.75,0,.34,shade(C.HOLZ[1],.1)); f.bb(L,-w-.04,w+.04,FY1-.25,FY1,0,.3,shade(C.HOLZ[1],.1)); }
    const B=[]; C.ringbox(B,0,0,FY0-.18,FR0-.1,{h:.36,d:.36,n:26,q:[1,1,1],gap:.1}); mesh(B.map(e=>e[0]),m.team); }
  // ---------- red roof cut off for the gun deck, low battlements round it ----------
  { C.lathe(0,0,FY1+.1,[[FR0+.65,0],[FR0+.05,.35],[DR+.35,DY-FY1-.1]],{n:26,cols:C.BIBER,th:.42}); const B=[]; C.ringbox(B,0,0,FY1-.02,FR0+.5,{h:.26,d:.14,n:28,q:C.HOLZ[1]}); C.ringbox(B,0,0,DY+.12,DR,{h:.5,d:.45,n:18,q:S[2]}); C.ringbox(B,0,0,DY+.55,DR+.02,{h:.4,d:.4,n:18,every:2,q:Q[2]}); mesh(B); add(cy(DR+.1,DR+.1,.3,24),m.deck,0,DY-.1,0); }
  // ---------- the cannon ----------
  { const y=DY+.05, CB=[106,74,52], CK=[46,48,46], g=group(TX,y,0); g.name='turret'; g.rotation.y=-.18; g.scale.setScalar(1.25); add(cy(TR,TR+.1,.45,24),m.dark,0,.22,0,g); add(cy(TR+.12,TR+.12,.14,24),m.team,0,.4,0,g);
    frustum([[1.5,-.9],[1.5,.9],[-.2,1.35],[-1.6,1.25],[-1.6,-1.25],[-.2,-1.35]],[[1.05,-.7],[1.05,.7],[-.3,1.0],[-1.45,.95],[-1.45,-.95],[-.3,-1.0]],.45,1.75,m.hull,g);
    const L=[],Gl=[]; L.push([at(GEO(1.2,.9,.9),1.35,1.05,0),CB],[at(cy(.11,.13,3.3,10),3.2,1.1,0,0,0,-PI/2),[52,56,50]],[at(cy(.17,.17,1.0,10),2.2,1.1,0,0,0,-PI/2),CB],[at(cy(.16,.16,.42,10),4.85,1.1,0,0,0,-PI/2),[40,42,40]]); [-.24,.24].forEach(o=>L.push([at(GEO(.3,.06,.24),4.85,1.1+o,0),[40,42,40]]));
    L.push([at(GEO(.8,.55,.45),.2,1.95,-.95),CK],[at(GEO(.9,.6,.5),-.5,.75,1.45),CB],[at(GEO(.75,.06,.45),-.5,1.08,1.45),CK],[at(GEO(.9,.05,1.1),-.7,1.78,.1),CB],[bg([-1.2,1.75,.6],[-1.3,3.4,.6],.03,.02,4),[40,40,40]],[at(GEO(.5,.08,.5),-.9,1.8,-.4),CK]); Gl.push([at(GEO(.06,.36,.3),.62,1.98,-.95),[60,110,126]]); g.add(mesh(L)); g.add(mesh(Gl,m.pane)); }
  // ---------- stair turret with its cone, searchlight mast ----------
  C.kragsteine(SX,SZ,5.2,7.2,.5,SR2,{n:12,q:S[2]}); C.rundturm(SX,SZ,SR2,7.2,ST,{cols:C.PUTZ,h:.8,len:.95,slits:[[1.3,9.6,.5,1.2],[.9,12.6,.5,1.2],[1.9,15.6,.5,1.2],[1.1,18.2,.5,1.1]]}); { const B=[]; [7.3,13.9,ST-.1].forEach(y=>C.ringbox(B,SX,SZ,y,SR2-.02,{h:.26,d:.22,n:12,q:S[1]})); mesh(B); } C.kegel(SX,SZ,ST+.15,SR2+.55,5.2,{mat:'biber',n:14,fine:.75,ball:.55,band:0});
  { const x=-2.5,z=-2.2,t=DY+4.6; L.push([bg([x,DY-.4,z],[x,t,z],.09,.06,6),[200,206,208]]); [1.6,3].forEach(h=>L.push([bg([x-.5,DY+h,z],[x+.5,DY+h,z],.03,.03,4),DK])); add(cy(.16,.16,.6,8),m.team,x,t-1.2,z); N.push([at(new THREE.SphereGeometry(.14,8,6),x,t+.1,z),[240,60,40]]); }
  // ---------- door portal: sandstone arch under a little tiled roof ----------
  { const [x0,x1,w,h]=DP, X=face('x',x1); bx(x0-1.2,x1-.02,0,h,-w,w,m.slab); const hs=C.torbogen(X,0,1.8,2.8,{cols:Q,q:C.STAHL}); C.wall(X,-w,w,0,h,'quader',{k:.7,holes:[hs]}); [face('z',w),flip(face('z',-w))].forEach(F=>C.wall(F,x0-1,x1,0,h,'quader',{k:.7})); C.seamroof({kind:'gable',mat:'biber',x0:x0-1.4,x1,z0:-w,z1:w,y:h,h:1.7,over:.3,ax:'x',fine:.7,s:.6,ends:[1],gable:'putz',band:0}); hazard(X,-w,-w+.3,0,2.2,.2,.42,1); hazard(X,w-.3,w,0,2.2,.2,.42,1); }
  // ---------- blast wall: rubble with a tiled coping and one slit bay ----------
  { bx(WX0+.05,WX1-.05,0,WH,WZ-.35,WZ+.35,m.slab); [face('z',WZ+.4),flip(face('z',WZ-.4))].forEach(F=>C.wall(F,WX0,WX1,0,WH,'tuff',{cols:RUB,k:.9})); [face('x',WX1),flip(face('x',WX0))].forEach(F=>C.wall(F,WZ-.4,WZ+.4,0,WH,'quader',{k:.6})); C.seamroof({kind:'gable',mat:'biber',x0:WX0,x1:WX1,z0:WZ-.4,z1:WZ+.4,y:WH,h:.75,over:.28,overl:.12,ax:'x',fine:.62,s:.5,gable:'putz',band:0}); const F=face('z',WZ+.5); [-3.2,-.35,2.5].forEach(s=>{ F.bb(L,s-.45,s+.45,1.2,2.5,0,.16,S[1]); F.bb(L,s-.2,s+.2,1.45,2.25,.1,.2,[12,12,14]); }); }
  sandbags(DP[1]+1.0,-.4,3.8,3,PI/2); sandbags(DP[1]+.1,2.6,1.6,3,0);
  { [[3.5,5.0],[4.3,5.0],[3.9,5.0,.55]].forEach(([x,z,y=0])=>bb(L,x-.38,x+.38,y,y+.52,z-.28,z+.28,shade([92,104,68],.15))); }
  mesh(L); mesh(N,m.sign); tufts([[-R0+.2,-R0+.6,.7],[R0-.3,-R0+.4,.7],[-R0+.5,WZ+.6,.6]]);
} });
}
