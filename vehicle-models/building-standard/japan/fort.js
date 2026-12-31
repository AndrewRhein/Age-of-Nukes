// Japanese fortress (jp-fort), 5 × 5 tiles: the same plan as `fort`. Kept: the battered plinth and thick curtain walls round the lot, four strong points on
// the corners with twin rapid guns, a deep twin gatehouse on the sunny +X side, the tall stepped citadel in the middle, the main gun turret on its roof
// (group `turret`, unchanged), the signals mast, the barrier at the gate.
// Japanese: a full castle. Leaning walls of fitted granite carry long white galleries with loopholes under silver tile roofs; the bastions are corner
// turrets of two tiers; the gate has iron-strapped doors under a long gallery with an undulating gable and the board 要塞 (fortress); the citadel is a
// five-tier keep with gables and golden fish, with a lower gun tower at its shoulder; the mast is red and white lattice.
{
const W=20.7, SH=6.6, B=.22, GH=11.7, GD=3.5;                 // curtain: outer line, top of the stone, lean, eave and depth of the galleries
const CT=18.1, CR=4.5, CY=7.6;                                // corner turrets: centre, half width, top of their stone foot
const GX0=14.6, GX1=21.2, GZ=3.9, GW=11.2, GY=7.4, GE=13.6;   // gatehouse: depth, half width of passage and house, passage height, eave
const K={x0:-12.6,x1:4.6,z0:-5.8,z1:11.0}, KY=12.4;           // keep: plan and top of its stone foot
const UX=6.0, UZ=-7.2, UR=3.5, UH=20.4;                       // gun tower: centre, half width, deck
const MX=-2.6, MZ=-9.2, MH=36;                                // signals mast
const DK=[52,60,66], LT=[255,226,160], ST=[104,113,116], OD=[[88,97,78],[80,89,71],[97,106,86]];

registerBuilding({ id:'jp-fort', name:'Japanese Fortress', role:'Hardened citadel, holds 12 infantry · 5 × 5 tiles', dist:138, ty:15, seed:733,

build(H){
  const C=JP(H), {flip}=C, {THREE,add,m,at,cy,bg,GEO,group,merge,bb,bx,shade,pick,face,mesh,block,hazard}=H, L=[],Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  const four=o=>[[face('x',o.x1),o.z0,o.z1],[face('z',o.z1),o.x0,o.x1],[flip(face('x',o.x0)),o.z0,o.z1],[flip(face('z',o.z0)),o.x0,o.x1]];

  // ---------- stone terrace round the lot, paved court ----------
  C.ishigaki({x0:-W,x1:W,z0:-W,z1:W},0,SH,{b:B,k:1.35,holes:[[0,-GZ,GZ,0,SH]]}); bx(-W+.4,GX0-1,0,SH-.05,-W+.4,W-.4,m.slab); [-1,1].forEach(s=>bx(GX0-1.1,W-.4,0,SH-.05,s>0?GZ:-W+.4,s>0?W-.4:-GZ,m.slab));
  { const S=[]; for(let i=0;i<13;i++) for(let j=0;j<13;j++) bb(S,-16.9+i*2.45+.05,-16.9+(i+1)*2.45-.05,SH-.1,SH+.06,-16.9+j*2.6+.05,-16.9+(j+1)*2.6-.05,shade([166,162,150],.14)); mesh(S); }

  // ---------- curtain galleries: white walls with loopholes under long tiled roofs ----------
  { const R=CT-CR+.2; [[-R,R,W-GD,W,'x'],[-R,R,-W,-W+GD,'x'],[-W,-W+GD,-R,R,'z']].forEach(([x0,x1,z0,z1,ax])=>{ const o={x0,x1,z0,z1}; block(x0+.05,x1-.05,z0+.05,z1-.05,SH-.1,GH,m.black); four(o).forEach(([F,a,b],i)=>{ if((ax==='x')===(i%2===1)) C.castlewall(F,a,b,SH,GH,{boards:.32,win:2.7,ww:.9,wh:1.15}); }); C.tileroof({...o,y:GH,h:2.0,over:.85,verge:0,kind:'gable',ax,gable:'none',tw:.9,th:.8}); }); }

  // ---------- four corner turrets on taller stone feet, twin rapid guns in the upper storey ----------
  [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([u,v])=>{ const o={x0:u*CT-CR,x1:u*CT+CR,z0:v*CT-CR,z1:v*CT+CR}; C.ishigaki(o,0,CY,{b:.2,k:1.25});
    const t=C.tenshu({...o,y:CY,n:2,h:[7.2,4.5],inn:1.15,over:.95,rh:1.3,boards:.3,win:2.4,gkinds:[[u*v>0?'chidori':'kara',u*v>0?'kara':'chidori']],toph:3.4,ax:u*v>0?'z':'x',gold:0,tw:.86,th:.76}).tiers[1];
    [[u>0?face('x',t.x1):flip(face('x',t.x0)),v*CT],[v>0?face('z',t.z1):flip(face('z',t.z0)),u*CT]].forEach(([F,c])=>{ const y=t.y+2.55; F.bb(L,c-1.0,c+1.0,y-.55,y+.6,.02,.3,OD[1]); F.bb(L,c-1.15,c+1.15,y+.6,y+.75,0,.5,OD[2]); [-.4,.4].forEach(d=>{ F.bb(L,c+d-.16,c+d+.16,y-.16,y+.16,.3,1.0,OD[0]); F.bb(L,c+d-.1,c+d+.1,y-.1,y+.1,1.0,2.3,[56,62,64]); }); }); });

  // ---------- gatehouse: two stone piers, iron-strapped doors, long gallery with an undulating gable ----------
  { [-1,1].forEach(s=>{ const o={x0:GX0,x1:GX1,z0:s>0?GZ:-GW,z1:s>0?GW:-GZ}; C.ishigaki(o,0,GY,{b:.2,k:1.25,sides:[1,s>0?1:0,0,s>0?0:1]}); const P=[],F=s>0?flip(face('z',GZ)):face('z',-GZ); bx(o.x0,o.x1,0,GY,o.z0,o.z1,m.black); for(let i=0;i<4;i++) for(let j=0;j<5;j++) F.bb(P,GX0+2+i*1.3+.03,GX0+2+(i+1)*1.3-.03,j*1.48+.02,(j+1)*1.48-.02,0,.12,shade(pick(C.ISHI),.14)); mesh(P); });
    bx(GX0,GX1-1.8,0,GY,-GZ,GZ,m.black); C.irondoors(face('x',GX1-1.7),0,GZ*2-.7,GY-1.2,{}); const g=face('x',GX1); [-GZ+.35,GZ-.35].forEach(s=>g.bb(L,s-.42,s+.42,0,GY-.2,-.9,.1,shade(C.POST,.1))); g.bb(L,-GZ,GZ,GY-1.1,GY-.15,-1.2,-.1,shade(C.POST,.1));
    const o={x0:GX0,x1:GX1+.3,z0:-GW,z1:GW}; block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,GY,GE,m.black); four(o).forEach(([F,a,b],i)=>C.castlewall(F,a,b,GY,GE,{boards:.34,win:i?2.4:0,holes:i?[]:C.slits(F,[-9.4,-6.9,6.9,9.4],GY+3.6,{w:1.1,h:1.4})}));
    C.tileroof({...o,y:GE,h:4.4,over:1.05,kind:'irimoya',ax:'z',gable:'lattice',gold:0}); const F=face('x',o.x1); C.karahafu(F,-5.2,5.2,GE-.75,2.7,{d:1.9,back:1.8,k:1.15,front:'white'}); C.hsign(F,0,GY+2.9,'要塞',{size:2.5,style:'white',d:.4});
    [-GZ-1.2,GZ+1.2].forEach(s=>lamp(face('x',GX1+.3),s,GY-.9)); [-GZ-.35,GZ].forEach(s=>hazard(face('x',GX1+.9),s,s+.35,0,2.4,0,.3,1)); }

  // ---------- citadel: five-tier keep on its own stone foot ----------
  C.ishigaki(K,SH-.05,KY,{b:.2,k:1.15}); C.tenshu({...K,y:KY,n:5,h:[4.8,4.6,4.4,4.2,4.2],inn:1.32,over:1.0,rh:1.35,boards:.2,win:2.6,gkinds:[['pair','chidori'],['kara','pair'],['chidori','kara'],[0,'chidori']],ax:'x',toph:4.0});

  // ---------- gun tower at the keep's shoulder: white walls, tiled eave round a flat deck, the main turret ----------
  { const o={x0:UX-UR,x1:UX+UR,z0:UZ-UR,z1:UZ+UR}; C.ishigaki(o,SH-.05,KY-1.6,{b:.18,k:1.05}); block(o.x0+.05,o.x1-.05,o.z0+.05,o.z1-.05,KY-1.7,UH-.1,m.slab); four(o).forEach(([F,a,b])=>C.castlewall(F,a,b,KY-1.6,UH-.6,{boards:.36,win:2.1,ww:1,wh:1.4})); C.tileroof({...o,y:UH-.6,h:.95,run:.95,over:.95,kind:'skirt',tw:.76,th:.66}); add(cy(2.9,3.0,.5,24),m.slab,UX,UH+.1,UZ); }
  { const g=group(UX,UH+.35,UZ); g.name='turret'; g.rotation.y=-.5; g.scale.setScalar(1.42); const L=[]; L.push([at(cy(1.75,1.95,.5,22),0,.25,0),ST],[at(cy(1.5,1.5,.2,22),0,.55,0),[70,78,80]]);
    // faceted housing: sloped cheeks, bustle, sight, hatch and rails
    const hull=(p,z,q)=>{ const s=new THREE.Shape(p.map(a=>new THREE.Vector2(...a))),e=new THREE.ExtrudeGeometry(s,{depth:2*z,bevelEnabled:false}); e.translate(0,0,-z); L.push([e.toNonIndexed(),q]); };
    hull([[-1.9,.6],[1.3,.6],[1.66,1.05],[1.5,1.5],[.5,2.05],[-1.6,2.05],[-1.9,1.6]],1.05,OD[2]); hull([[-1.7,.62],[.9,.62],[1.2,1.05],[.9,1.45],[.2,1.85],[-1.5,1.85]],1.42,OD[0]);
    bb(L,-1.3,-.3,2.05,2.35,-.75,.25,OD[1]); bb(L,.0,.5,2.05,2.6,.35,.85,[92,100,102]); bb(L,.5,.56,2.15,2.5,.42,.78,[40,66,78]); L.push([at(cy(.34,.34,.14,12),-.8,2.4,-.25),[84,92,80]]); for(let i=0;i<4;i++) bb(L,-1.55+i*.5,-1.2+i*.5,1.0,1.5,1.42,1.52,OD[i%3]); L.push([bg([-1.5,2.05,.8],[-1.5,4.2,.8],.035,.02,4),DK]);
    [-.35,.35].forEach(q=>{ L.push([at(cy(.13,.16,4.4,12),3.95,1.2,q,0,0,-Math.PI/2),[74,80,80]],[at(cy(.2,.2,.7,12),5.85,1.2,q,0,0,-Math.PI/2),[58,63,64]],[at(cy(.19,.19,.9,12),2.5,1.2,q,0,0,-Math.PI/2),[90,97,88]]); }); add(merge(L),m.any,0,0,0,g); }

  // ---------- signals mast, red and white ----------
  { block(MX-1.9,MX+1.9,MZ-1.9,MZ+1.9,SH-.1,SH+2.6,m.black); four({x0:MX-1.9,x1:MX+1.9,z0:MZ-1.9,z1:MZ+1.9}).forEach(([F,a,b])=>C.wall(F,a,b,SH,SH+2.6,'plaster',{})); C.redmast(MX,MZ,SH+2.5,MH,1.7,.35,{n:9,bow:1.4,r:.2,stripes:2}); [MH-5.6,MH-2.8].forEach(h=>[[.9,0],[-.9,0],[0,.9],[0,-.9]].forEach(([a,b])=>bb(L,MX+a-.18,MX+a+.18,h,h+1.8,MZ+b-.18,MZ+b+.18,C.WHT))); L.push([bg([MX,MH,MZ],[MX,MH+2.6,MZ],.1,.05,4),DK]); add(new THREE.BoxGeometry(1.3,.8,1.3),m.team,MX,MH-.6,MZ); add(new THREE.SphereGeometry(.28,8,6),m.lamp,MX,MH+2.7,MZ); }

  // ---------- threshold and barrier ----------
  { for(let i=0;i<5;i++) for(let j=0;j<4;j++) bb(L,17.9+i*1.15+.04,17.9+(i+1)*1.15-.04,0,.16,-GZ+.6+j*(GZ-.6)/2+.04,-GZ+.6+(j+1)*(GZ-.6)/2-.04,shade(pick(C.ISHI),.14)); for(let i=0;i<8;i++) bb(L,23.4,23.6,1.05,1.25,-3.3+i*.8,-3.3+(i+1)*.8,i%2?C.ORANGE:[236,236,230]); bb(L,23.2,23.8,0,1.35,-3.9,-3.3,[196,194,188]); bb(L,23.3,23.7,0,1.0,3.1,3.4,[196,194,188]); }
  mesh(L); mesh(Q,m.sign);
  H.tufts([[23,-11.5],[23,11.8],[-9,23],[9,23],[-23,5],[3,-23]]);
}});
}
