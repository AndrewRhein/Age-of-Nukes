// Iranian observation tower (ir-lookout), 1 × 1 tile: the same plan as `lookout`. Kept: the small guard house at the foot, the tall slender shaft with its
// ladder, the cab with a balcony all round, big binoculars, the mast with the flashing red light (`beacon`), the dish, the same height and lot.
// Iranian: one great wind tower. A leaning earth guard house with stepped merlons and a small tiled portal, a square earth shaft with tile bands and wooden
// poles, a loggia of open pointed arches on wooden beams as the cab, and on top of it the slotted head of the wind catcher.
{
// ---------- shared by every state, so nothing shifts between them (metres) ----------
const PL=3.75, HB=3.35, HE=5.5, BT=.05;              // plinth half size; guard house half size, wall top, lean
const SW=3.7, SH=21.6;                               // shaft: width, top
const LY=22.9, LC=2.45, LD=1.1, LP=1.05, LH=4.6;     // lookout loggia: floor, half size of its core, depth of the arches, parapet, height
const LO=LC+LD, RY=LY+LH;                            // loggia half size, its roof
const HW=4.1, HT=33.7;                               // wind catcher head: width, top
const MAST=36, SL=[[.95,9.6],[-.95,13.2],[.95,16.8]];   // antenna top, slits in the shaft: s, y
const house={x0:-HB,x1:HB,z0:-HB,z1:HB}, sq=w=>({x0:-w/2,x1:w/2,z0:-w/2,z1:w/2}), HT0=HB-BT*HE;
const PI2=Math.PI*2, DK=[52,60,66];
const tools=(H,C)=>{ const {m,bb,bg,at,cy,GEO,mesh,face,shade,pick,add,PI,THREE}=H, {flip}=C, W=C.WALNUT, wd=()=>shade(pick(W),.16);
  const four=p=>[face('x',p),face('z',p),flip(face('x',-p)),flip(face('z',-p))];
  const plinth=(mt)=>{ H.bx(-PL,PL,0,.3,-PL,PL,mt||m.slab); four(PL).forEach(F=>C.wall(F,-PL,PL,0,.36,'base',{k:.6,cols:mt?C.soot(C.BASE):C.BASE})); const L=[]; C.paving(L,{x0:-PL,x1:PL,z0:-PL,z1:PL},.28,.4,{t:1.3,cols:mt?C.soot(C.STRAW):C.STRAW}); mesh(L); };
  const portal=(o={})=>C.iwan(face('x',HB-.1),0,3.5,6.1,{y0:.38,d:.42,bk:.7,yb:HE,b:.42,aw:1.95,ah:4.2,door:1,fill:'dark',kind:'mud',...o});
  const walls=(h=HE,o={})=>{ const t=C.batter(house,.36,h,{b:BT,k:.72,...o}); if(!o.cols) C.wall(face('z',HB+.02),-HB,HB,.36,1.2,'base',{k:.6}); return t; };
  const shaft=(y0,y1,o={})=>C.box(sq(SW),y0,y1,'mud',{k:.72,...o});
  // wooden beams through the shaft, tile bands, tall slits
  const dress=()=>{ const L=[],B=[]; four(SW/2).forEach((F,i)=>{ if(i<2) SL.forEach(([s,y])=>{ F.bb(B,s*.75-.2,s*.75+.2,y-.7,y+.7,.1,.2,[14,12,10]); [-1,1].forEach(e=>F.bb(L,s*.75+e*.29-.08,s*.75+e*.29+.08,y-.8,y+.8,0,.34,C.CREAM[0])); F.bb(L,s*.75-.45,s*.75+.45,y+.7,y+.9,0,.28,C.CREAM[0]); }); [11.4,18.6].forEach(y=>C.frieze(F,-SW/2-.12,SW/2+.12,y,{h:.85,d:.14,edge:.14})); }); [8.2,15.0].forEach(y=>[-.95,.95].forEach(o=>{ L.push([at(cy(.1,.1,SW+1.5,6),0,y,o,0,0,PI/2),wd()],[at(cy(.1,.1,SW+1.5,6),o,y+.22,0,PI/2),wd()]); })); mesh(B,m.black); mesh(L); };
  // caged ladder up the shaded side
  const ladder=(y0,y1)=>{ const F=face('z',SW/2),L=[],q=[74,70,62],x=1.28,P=(s,y,d)=>C.P3(F,s,y,d); [-.28,.28].forEach(o=>L.push([bg(P(x+o,y0,.55),P(x+o,y1,.55),.05,.05,4),q])); for(let y=y0+.4;y<y1;y+=.55) L.push([bg(P(x-.28,y,.55),P(x+.28,y,.55),.035,.035,4),q]); for(let y=y0+2.4;y<y1;y+=1.5){ const c=[[-.36,.55],[-.36,.95],[0,1.15],[.36,.95],[.36,.55]]; for(let i=0;i<4;i++) L.push([bg(P(x+c[i][0],y,c[i][1]),P(x+c[i+1][0],y,c[i+1][1]),.04,.04,4),q]); } mesh(L); };
  // stepped earth head of the shaft, wooden beams and the floor of the loggia
  const corbel=(mt=C.MUD,beams=1)=>{ const L=[]; [[SW/2+.18,SH-.5,SH],[SW/2+.5,SH,SH+.45],[SW/2+.9,SH+.45,LY-.3]].forEach(([r,a,b])=>C.strip(L,C.segs(sq(2*r),0,1.1),a,b,-.8,.02,mt[2%mt.length],{v:.1})); H.block(-SW/2-.4,SW/2+.4,-SW/2-.4,SW/2+.4,SH-.4,LY-.3,m.black); if(beams) for(let i=0;i<7;i++){ const s=-LO+.35+i*(2*LO-.7)/6; bb(L,-LO-.35,LO+.35,LY-.52,LY-.3,s-.12,s+.12,wd()); bb(L,s-.12,s+.12,LY-.52,LY-.3,-LO-.35,LO+.35,wd()); } C.strip(L,C.segs(sq(2*LO+.1),0,1.2),LY-.3,LY,-LO-.05,.06,C.CREAM[1],{v:.08}); mesh(L); };
  const loggia=(o={})=>{ H.block(-LC,LC,-LC,LC,LY,RY,m.black); four(LC).forEach((F,i)=>{ const e=i%2?LO-.02:LO; C.arcade(F,-e,e,2,LY+LP,LH-LP,{d:i%2?LD-.02:LD,pier:.62,ah:2.6,cols:C.MUD,kind:'mud',band:0,warm:.45,...o}); }); if(!o.bare) four(LO-.1).forEach(F=>C.frieze(F,-LO,LO,LY+LP/2,{h:LP-.3,d:.12,edge:.14})); };
  const lid=(o={})=>C.flatroof({...sq(2*LO),y:RY,p:.35,over:.18,bh:.44,t:1.4,cols:C.MUD,merlons:{w:1.05,h:.85,d:.3},...o});
  const head=(o={})=>C.badgir(0,0,HT,{y0:RY+.1,w:HW,head:.86,slots:3,kind:'mud',tile:1,...o});
  // a part that has fallen: turned and dulled
  const fallen=(fn,p,r,s=1,k=.55)=>C.lay(fn,p,r,s).traverse(o=>{ const a=o.geometry&&o.geometry.attributes.color; if(a){ for(let i=0;i<a.array.length;i++) a.array[i]*=k; a.needsUpdate=true; } });
  return {fallen,four,plinth,portal,walls,shaft,dress,ladder,corbel,loggia,lid,head,wd}; };

registerBuilding({ id:'ir-lookout', name:'Iranian observation tower', role:'Long-range spotting · 1 × 1 tile', dist:66, ty:16.5, seed:361,
// the red obstruction light on top of the mast flashes: on for half a second in every two
anim:{ frames:8, fps:4, run(root,t){ const b=root.getObjectByName('beacon'); if(b) b.visible=t<.25; } },

build(H){
  const {THREE,m,mesh,bb,bg,at,cy,GEO,face,PI,shade,tufts,dishAt}=H, C=IR(H), T=tools(H,C), L=[];
  T.plinth(); const t=T.walls(); T.portal({merlons:{w:.8,h:.6,d:.22}}); C.archwins(face('z',HB-.12),[[-1.2,1.9]],1.05,1.9,{fill:'lattice',q:C.TURQ,rw:.2}); C.flatroof({...t,y:HE,p:.3,over:.14,bh:.3,t:1.4,cols:C.MUD,merlons:{w:1.15,h:.95,d:.34}});
  T.shaft(HE,SH); T.dress(); T.ladder(HE+.6,LY-.6); T.corbel(); T.loggia(); T.lid(); T.head();
  // mast with the red light, dish, big binoculars between the arches
  { const a=[-.9,HT,-.9]; L.push([bg(a,[a[0],MAST,a[2]],.12,.07,6),[206,204,190]]); [.55,.8].forEach(k=>L.push([bg([a[0]-.7,HT+(MAST-HT)*k,a[2]],[a[0]+.7,HT+(MAST-HT)*k,a[2]],.05,.05,4),DK],[bg([a[0],HT+(MAST-HT)*k,a[2]-.6],[a[0],HT+(MAST-HT)*k,a[2]+.6],.05,.05,4),DK])); H.add(cy(.26,.26,.55,10),m.team,a[0],HT+.9,a[2]); const b=H.group(0,0,0); b.name='beacon'; b.add(mesh([[at(new THREE.SphereGeometry(.24,8,6),a[0],MAST+.15,a[2]),[240,60,40]]],m.sign)); dishAt(.9,HT+.1,.9,.75,PI/4,.8); }
  { const F=face('x',LO-.2),D=[34,36,34],O=[150,140,104]; const s=-1.45,y=LY+LP+.75; [-.2,.2].forEach(o=>{ const [x,,z]=C.P3(F,s+o,y,0); L.push([at(cy(.2,.16,1.2,10),x+.05,y,z,0,0,-PI/2),O],[at(cy(.23,.23,.18,10),x+.7,y,z,0,0,-PI/2),D]); }); F.bb(L,s-.08,s+.08,LY+LP-.1,y,-.1,.1,D); }
  mesh(L); tufts([[-PL+.6,-PL+.3,.6],[-1.6,PL-.2,.6]]);
},

// 1: plinth laid, first courses of the leaning walls, the foot of the portal, the stump of the shaft with bricks and tiles on site
build1(H){ const {mesh,bb,shade,pick,siteboard,m}=H, C=IR(H), T=tools(H,C), L=[]; T.plinth(); C.batter(house,.36,1.9,{b:BT,k:.8,kind:'buff',cols:C.RAW}); C.box(sq(SW),1.9,4.4,'buff',{k:.8,cols:C.RAW}); const F=H.face('x',HB-.1); F.bx(-1.75,1.75,.38,2.9,-.4,.4,m.slab); C.wall(C.off(F,.42),-1.75,1.75,.38,2.9,'buff',{k:.8,cols:C.RAW}); C.off(F,.42).bx(-.95,.95,.4,2.9,.1,.16,m.black);
  for(let k=0;k<3;k++) for(let i=0;i<3;i++) bb(L,-2.9+i*.62,-2.35+i*.62,1.95+k*.36,2.27+k*.36,2.1,3.0,shade(pick(C.RAW),.14)); for(let k=0;k<4;k++) bb(L,1.9,2.9,1.95+k*.2,2.13+k*.2,2.0,2.9,shade(pick(k%2?C.TURQ:C.TEAL),.14)); mesh(L); siteboard(PL-.03,2.6,.35); },

// 2: guard house and shaft in raw brick, the loggia only piers and wooden beams with a yellow work deck
build2(H){ const {mesh,bb,bg,shade,pick,siteboard,YEL,at,cy,m,PI}=H, C=IR(H), T=tools(H,C), L=[], w=()=>shade(pick(C.WOOD),.2); T.plinth(); C.batter(house,.36,HE-.2,{b:BT,k:.8,kind:'buff',cols:C.RAW}); T.portal({part:'frame'}); C.box(sq(SW),HE-.2,SH,'buff',{k:.8,cols:C.RAW}); [8.2,15.0].forEach(y=>[-.95,.95].forEach(o=>L.push([at(cy(.1,.1,SW+1.5,6),0,y,o,0,0,PI/2),w()],[at(cy(.1,.1,SW+1.5,6),o,y+.22,0,PI/2),w()]))); T.corbel(C.RAW);
  H.block(-LC+.6,LC-.6,-LC+.6,LC-.6,LY,LY+2.2,m.black); C.box(sq(2*LC-1),LY,LY+2.3,'buff',{k:.8,cols:C.RAW,core:0}); [-1,0,1].forEach(i=>[-1,0,1].forEach(j=>{ if(i||j){ const x=i*(LO-.35),z=j*(LO-.35),h=2.6+(i+j)*.3; for(let k=0;k<3;k++) bb(L,x-.3,x+.3,LY+h*k/3,LY+h*(k+1)/3-.02,z-.3,z+.3,shade(pick(C.RAW),.12)); } })); [-1,1].forEach(e=>{ bb(L,-LO,LO,LY+3.3,LY+3.55,e*(LO-.35)-.12,e*(LO-.35)+.12,w()); bb(L,e*(LO-.35)-.12,e*(LO-.35)+.12,LY+3.3,LY+3.55,-LO,LO,w()); [-1,0,1].forEach(k=>{ bb(L,e*(LO-.35)-.08,e*(LO-.35)+.08,LY,LY+3.3,k*2.3-.08,k*2.3+.08,w()); }); });
  const r=LO+.45; [LY+.2,LY+1.2].forEach(y=>[-1,1].forEach(e=>L.push([bg([-r,y,e*r],[r,y,e*r],.05,.05,4),YEL],[bg([e*r,y,-r],[e*r,y,r],.05,.05,4),YEL]))); [-1,-.33,.33,1].forEach(k=>[-1,1].forEach(e=>L.push([bg([k*r,LY-.3,e*r],[k*r,LY+1.2,e*r],.05,.05,4),YEL],[bg([e*r,LY-.3,k*r],[e*r,LY+1.2,k*r],.05,.05,4),YEL]))); mesh(L); siteboard(PL-.03,2.6,.35); },

// 3: earth render on the shaft, the portal tiled half way, the loggia open, the head of the wind catcher still a frame of posts
build3(H){ const {siteboard,mesh,face,bb,shade,pick,scaffold}=H, C=IR(H), T=tools(H,C); T.plinth(); const t=T.walls(); T.portal({tiled:.5}); C.flatroof({...t,y:HE,p:.3,over:.14,bh:.3,t:1.4,cols:C.MUD,band:0}); T.shaft(HE,SH); T.dress(); T.ladder(HE+.6,LY-.6); T.corbel(); T.loggia({bare:1,back:'dark',cols:C.RAW,kind:C.RAW,tile:0}); C.frieze(face('x',LO-.1),-LO,LO,LY+LP/2,{h:LP-.3,d:.12,edge:.14}); C.frieze(face('z',LO-.1),-LO,LO,LY+LP/2,{h:LP-.3,d:.12,edge:.14}); T.lid({band:0,merlons:0}); C.badgir(0,0,HT-3,{y0:RY+.1,w:HW,head:.7,slots:3,kind:'mud',part:'frame',tile:0}); siteboard(PL-.03,2.6,.35); },

// 1: hit: the wind catcher has fallen beside the shaft, half of the loggia is gone, the walls are torn, one side of the portal stands
destroyed1(H){ const {m,mesh,bg,shade,pick,scorch,rubble,face,R}=H, C=IR(H), T=tools(H,C), o={kind:'mud',rough:.7,t:.45}, HP={cols:C.HEAP}; scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); T.plinth(m.dark);
  T.four(HB-.15).forEach((F,i)=>C.brokenwall(F,-HB+.1,HB-.1,s=>[4.6,4.9,4.4,4.2][i]+Math.sin(s*1.3+i)*.7,{...o,y0:.36,holes:i===1?[[-1.75,-.65,1.9,3.8]]:i===0?[[-1.7,1.7,.3,5]]:[]})); T.portal({part:'broken'});
  C.solid(sq(SW),.4,17.4,m.dark,-.35); C.box({x0:-SW/2+.1,x1:.7,z0:-SW/2+.1,z1:.7},17,LY-.3,'mud',{k:.6,cols:C.soot(C.MUD)}); T.four(SW/2).forEach((F,i)=>C.brokenwall(F,-SW/2,SW/2,s=>i<2?18.6+Math.sin(s*1.4+i*2)*1.6:21.2+Math.sin(s*2)*.4,{...o,y0:3,t:.35,rough:.5})); T.four(SW/2).forEach(F=>C.frieze(F,-SW/2-.12,SW/2+.12,11.4,{h:.85,d:.14,edge:.14,burnt:1}));
  // the far half of the loggia still hangs on its beams
  { const L=[],q=()=>shade(pick([[70,54,42],[58,46,38]]),.2); for(let i=0;i<5;i++){ const s=-LO+.4+i*.95; L.push([bg([-LO-.3,LY-.4,s],[1.2+R()*1.6,LY-.4-R()*.5,s],.13,.13,5),q()]); } C.strip(L,C.segs({x0:-LO,x1:.6,z0:-LO,z1:.6},0,1.1),LY-.3,LY,-1.4,.05,C.soot(C.CREAM)[0],{v:.2}); mesh(L); H.block(-LO+.3,.2,-LO+.3,.2,LY-.9,LY-.1,m.dark); const f1=face('x',-LC),f2=face('z',-LC); C.arcade(face('x',-LO+.05),-LO,.5,1,LY,4.2,{d:.8,pier:.6,ah:3.2,cols:C.soot(C.MUD),back:'dark',band:0,burnt:1}); C.arcade(face('z',-LO+.05),-LO,.5,1,LY,4.0,{d:.8,pier:.6,ah:3.1,cols:C.soot(C.MUD),back:'dark',band:0,burnt:1}); }
  { const F=face('z',SW/2); C.teamline(F,-1.6,.9,14.4,{h:.34,d:.2}); } T.fallen(()=>C.badgir(0,0,4.6,{w:3.3,y0:0,head:.86,slots:3,cap:1,poles:0}),[.35,3.5,1.45],[.2,.1,-.9],.68); C.sherds(-PL+.4,PL-.4,1.6,PL-.4,18,{h:.8,k:.7}); rubble(-PL+.3,PL-.3,-PL+.3,PL-.3,2.0,100,{ember:.1,...HP}); },

// 2: low heap of earth, the stump of the shaft, the slotted head lying on top, tiles
destroyed2(H){ const {m,scorch,rubble,mesh,face}=H, C=IR(H), T=tools(H,C), o={kind:'mud',rough:.7,t:.45}; scorch(-PL-.2,PL+.2,-PL-.2,PL+.2); T.plinth(m.dark);
  T.four(HB-.15).forEach((F,i)=>C.brokenwall(F,-HB+.1,HB-.1,s=>[1.1,1.5,2.2,2.4][i]+Math.sin(s*1.6+i)*.9,{...o,y0:.36})); C.solid(sq(SW),.4,2.6,m.dark,-.4); T.four(SW/2).forEach((F,i)=>C.brokenwall(F,-SW/2,SW/2,s=>3.6+Math.sin(s*1.8+i*1.5)*.9,{...o,y0:.4,t:.35}));
  rubble(-PL+.2,PL-.2,-PL+.2,PL-.2,2.3,190,{ember:.04,cols:C.HEAP}); T.fallen(()=>C.badgir(0,0,3.8,{w:3.1,y0:0,head:.86,slots:3,cap:0,poles:0}),[-.4,1.7,1.6],[.25,.15,-1.2],.82,.7); C.sherds(-PL+.4,PL-.3,-1,PL-.3,34,{h:1.2,k:.7}); }
});
}
