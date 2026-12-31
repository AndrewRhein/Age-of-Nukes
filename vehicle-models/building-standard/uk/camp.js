// British barracks (gb-camp), 4 × 4 tiles, finished building only: the same plan as `camp`. Kept: tall five-floor dormitory with a stair core, lower second
// dormitory, entrance lobby, mess hall, two-door vehicle bay with a truck, the watch tower as the skyline and the courtyard flag.
// British: a Victorian garrison in deep red brick with white stone courses, slate roofs with terracotta ridges, coped gables and rows of chimney pots,
// a battlemented gatehouse with two eight-sided towers and a portcullis, and a banded brick watch tower.
{
const FL=3.3, P0=1.0;                                              // storey height, ground floor level
const AX0=-17.5, AX1=-7, AZ0=-16.3, AZ1=13.4, AE=P0+5*FL;         // dorm A
const BX0=-7, BX1=7, BZ0=-16.3, BZ1=-7, BE=P0+4*FL;               // dorm B
const LX1=-1.5, LZ0=-7, LZ1=-1.5, LE=6.4;                         // entrance lobby
const MX0=-2, MX1=10.5, MZ0=3.7, MZ1=14.6, ME=6.4;                // mess hall behind the gatehouse
const VX0=8, VX1=16.3, VZ0=-7.4, VZ1=1.9, VE=7.6;                 // vehicle bay
const TX=12.6, TZ=-12.4, TW=2.6, TC=20.6;                         // watch tower: middle, half width, floor of its cab
const GX=11.2, GZ=9.1;                                            // gatehouse: wall behind it, middle
const C0=2.9, C1=6.3, PZ0=7.6, PZ1=13.4, PX=AX1+1.1;              // stair tower and gabled bay on dorm A
const DOORS=[[-6.3,-3.2],[-1.9,1.2]], WW=1.35, WH=2.05, wy=f=>P0+f*FL+1.75;
const DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'gb-camp', name:'British Barracks', role:'Trains standard infantry · 4 × 4 tiles', dist:92, ty:10, seed:78,
// the courtyard flag flies, as in `camp`.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=2.6,z=-4.4,h=13.5,y0=0,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,cy,at,bg,bb,shade,pick,face,hazard,shutter,mesh,GEO,block,flag,truck,RED,drum,tufts}=H, L=[],Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); }, all=(S,F)=>S.flatMap(s=>F.map(f=>[s,f])), five=[0,1,2,3,4], four=[0,1,2,3];
  // a brick front: stone foot, white course at every floor and between, sashes under striped arches from [s, floor]
  const front=(F,a,b,top,W,{hs=[],n=5,w=WW}={})=>{ const P=W.map(([s,f])=>[s,wy(f)]), B=[]; for(let f=0;f<n;f++) B.push(P0+f*FL+1.75); C.sash(F,P,w,WH,{head:'seg',nx:2,ny:4,k:.95}); C.wall(F,a,b,0,P0,'portland',{holes:hs,len:1.4,h:.5}); C.wall(F,a,b,P0,top,'red',{holes:[...hs,...C.holes(P,w,WH)],bands:B}); for(let f=1;f<n;f++) C.stringcourse(F,a,b,P0+f*FL+.1,{h:.3,d:.32}); C.cornice(F,a,b,top+.02,{h:.75,d:.45,bs:.8}); };

  // ---------- dorm A ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const FX=face('x',AX1), FZ=face('z',AZ1);
    front(FX,AZ0,AZ1,AE,[...all([.6,-2.2,-4.9],five),...all([-14.6,-11.8,-9],[4])],{hs:[[C0,C1,0,AE+1],[PZ0,PZ1,0,AE+1]]}); front(FZ,AX0,AX1,AE,all([-15.6,-12.25,-8.9],five)); front(flip(face('x',AX0)),AZ0,AZ1,AE,all(C.spread(AZ0+1,AZ1-1,9),five)); front(flip(face('z',AZ0)),AX0,AX1,AE,all([-15.2,-12.2,-9.2],five));
    const RA={x0:AX0,x1:AX1,z0:AZ0,z1:AZ1,y:AE,h:5.2,over:.55,kind:'gable',ax:'z',mat:'welsh',gable:'brick',gcols:C.RED}; C.seamroof(RA); C.gablend(FZ,(AX0+AX1)/2,AX1-AX0,AE,5.2,{over:.55,n:3,round:1.5});
    [-13,-4.6,3].forEach(z=>C.chim(-12.25,z,AE+4,AE+8.4,{w:1.15,d:3,kind:'red',pots:5}));
    // gabled bay with wide windows
    { const F=face('x',PX),c=(PZ0+PZ1)/2; block(AX1-3,PX,PZ0,PZ1,0,AE,m.slab); front(F,PZ0,PZ1,AE,all([c-1.35,c+1.35],five),{w:1.5}); C.wall(face('z',PZ1),AX1,PX,0,AE,'red'); C.wall(flip(face('z',PZ0)),AX1,PX,0,AE,'red'); C.seamroof({x0:AX1-5,x1:PX,z0:PZ0,z1:PZ1,y:AE,h:4,over:.4,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED,band:0}); C.gablend(F,c,PZ1-PZ0,AE,4,{over:.4,n:2}); }
    // stair tower with a slate cap
    { const x1=AX1+1.2,o={x0:AX1-2.2,x1,z0:C0,z1:C1},T=AE+3.4,c=(C0+C1)/2,F=face('x',x1),W=[0,1,2,3,4].map(i=>[c,3.9+i*3.2]); block(o.x0,o.x1,o.z0,o.z1,0,T,m.slab); C.sash(F,W,1.2,2.3,{head:'seg',nx:2,warm:.35}); C.fandoor(F,c,{w:1.25,h:2.1,q:C.DGREEN,columns:0}); C.wall(F,C0,C1,0,T,'red',{bands:C.courses(0,T,3.3),holes:[...C.holes(W,1.2,2.3),[c-1.15,c+1.15,0,3.1]]}); [face('z',C1),flip(face('z',C0)),flip(face('x',o.x0))].forEach((G,i)=>C.wall(G,i<2?o.x0:C0,i<2?o.x1:C1,i<2?0:AE,T,'red',{bands:C.courses(0,T,3.3)})); C.cornice(F,C0,C1,T,{h:.6,d:.35,bs:.7}); C.seamroof({kind:'tent',x:(o.x0+o.x1)/2,z:c,r:2.35,n:4,y:T,h:3.8,over:.35,mat:'welsh',fine:.8,band:0}); C.epi((o.x0+o.x1)/2,T+3.7,c,.8,C.GILTB); }
    [-3.55,-.8].forEach(z=>lamp(FX,z,3.9)); C.downpipe(FX,[1.9],.2,AE-.8,{r:.12}); }

  // ---------- dorm B ----------
  { block(BX0,BX1,BZ0,BZ1,0,BE,m.slab); front(face('z',BZ1),BX0,BX1,BE,all([-.3,2.45,5.2],four),{n:4}); front(face('x',BX1),BZ0,BZ1,BE,all([-14.4,-11.65,-8.9],four),{n:4}); front(flip(face('z',BZ0)),BX0,BX1,BE,all([-5,-2,1,4.5],four),{n:4});
    C.seamroof({x0:BX0-4,x1:BX1,z0:BZ0,z1:BZ1,y:BE,h:4,over:.55,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED}); C.gablend(face('x',BX1),(BZ0+BZ1)/2,BZ1-BZ0,BE,4,{over:.55}); C.chim(2.2,(BZ0+BZ1)/2,BE+3,BE+7,{w:1.1,d:2.8,kind:'red',pots:5}); }

  // ---------- entrance lobby: gabled porch ----------
  { const F=face('x',LX1),c=(LZ0+LZ1)/2; block(AX1,LX1,LZ0,LZ1,0,LE,m.slab); C.fandoor(F,c,{w:1.9,h:2.6,q:C.DGREEN}); C.wall(F,LZ0,LZ1,0,LE,'red',{bands:C.courses(0,LE,1.65),holes:[[c-1.6,c+1.6,0,4.3]]}); { const G=face('z',LZ1),P=[[-4.2,2.8]]; C.sash(G,P,1.6,2.2,{head:'seg',warm:.5}); C.wall(G,AX1,LX1,0,LE,'red',{bands:C.courses(0,LE,1.65),holes:C.holes(P,1.6,2.2)}); } C.seamroof({x0:AX1,x1:LX1,z0:LZ0,z1:LZ1,y:LE,h:2.8,over:.4,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED}); C.gablend(F,c,LZ1-LZ0,LE,2.8,{over:.4,n:1,round:1}); }

  // ---------- mess hall, and the gatehouse in front of it ----------
  { block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); const FZ=face('z',MZ1); C.millfront(FZ,MX0,MX1,0,ME,{nx:4,ny:1,w:1.9,warm:.35}); [[flip(face('z',MZ0)),MX0,MX1],[flip(face('x',MX0)),MZ0,MZ1],[face('x',MX1),MZ0,MZ1]].forEach(([F,a,b])=>C.wall(F,a,b,0,ME,'red'));
    C.seamroof({x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:4.4,over:.45,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED}); C.chim(1.2,(MZ0+MZ1)/2,ME+3,ME+7,{w:1,d:2.2,kind:'red'}); { const S=[]; mesh(S.concat([[at(GEO(.1,.1,.1),MX0+1,1,MZ1-.2),DK]])); }
    const F=face('x',GX); block(MX1,GX,GZ-4.6,GZ+4.6,0,10.6,m.slab); C.wall(flip(face('x',MX1)),GZ-4.6,GZ+4.6,ME,10.6,'red'); [face('z',GZ+4.6),flip(face('z',GZ-4.6))].forEach(G=>C.wall(G,MX1,GX+1.2,ME-3,10.6,'red')); C.gatetowers(F,GZ,{w:8.4,h:10.6,r:1.55,th:14.2,d:1.3,kind:'red',n:8,ah:6.6,bands:C.courses(0,14.2,2.4),open:0}); C.hsign(face('x',GX+2.1),GZ,8.6,'BARRACKS',{size:1.16,pad:.35});
    [GZ-3.4,GZ+3.4].forEach(z=>C.sentrybox(GX+3.0,z)); { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX+1.5+i*1.3+.03,GX+2.8+i*1.3-.03,0,.1,GZ-2.6+j*1.3+.03,GZ-1.3+j*1.3-.03,shade(C.PORT[3],.16)); mesh(S); } }

  // ---------- vehicle bay: two arched doors, one open with the truck, battlements ----------
  { const FX=face('x',VX1),FZ=face('z',VZ1),VR=9.2,A=DOORS.map(([a,b])=>[(a+b)/2,.05]); block(VX0,VR,VZ0,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,DOORS[1][0]-.1,0,VE,m.slab); block(VR,VX1,DOORS[1][1]+.1,VZ1,0,VE,m.slab); block(VR,VX1,VZ0,VZ1,5.5,VE,m.slab); block(VR,VX1,DOORS[1][0]-.1,DOORS[1][1]+.1,0,.12,m.inC);
    DOORS.forEach(([a,b],i)=>{ shutter(FX,a,b,i?4.2:.1,4.6,C.DGREEN); const k=[],c=(a+b)/2,w=b-a; FX.bb(k,a,b,4.6,5.5,0,.1,[34,40,42]); for(let j=0;j<8;j++){ const p=t=>[a-.15+(w+.3)*t,4.7+.8*Math.sin(Math.PI*t)]; FX.bar(k,p(j/8),p((j+1)/8),.5,.42,shade(j%2?C.PORT[1]:C.RED[2],.1)); } mesh(k); hazard(FX,a-.4,a,0,4.6,0,.5,1); hazard(FX,b,b+.4,0,4.6,0,.5,1); });
    C.wall(FX,VZ0,VZ1,0,VE,'red',{bands:C.courses(0,VE,1.65),holes:DOORS.map(([a,b])=>[a-.1,b+.1,0,5.4])}); C.millfront(FZ,VX0,VX1,0,VE,{nx:3,ny:1,w:1.7,corbel:0}); C.wall(flip(face('z',VZ0)),VX0,VX1,0,VE,'red'); C.wall(flip(face('x',VX0)),VZ0,VZ1,0,VE,'red'); const y=C.leadroof({x0:VX0,x1:VX1,z0:VZ0,z1:VZ1},VE,{par:{kind:'red',w:1.0,g:.7,h:.85,cap:C.PORT[2]}}); H.unit(10.6,y,-4.4,2.4,1.2,2.6,1); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<3;j++) bb(S,13+i*1.3,14.1+i*1.3,y,y+.35,-5.2+j*1.6,-4+j*1.6,shade([86,122,134],.3)); mesh(S,m.pane); } lamp(FX,-2.55,6); { const S=[]; for(let i=0;i<4;i++) bb(S,VX1,VX1+1,0,.12,DOORS[1][0]+i*.78+.02,DOORS[1][0]+(i+1)*.78-.02,shade([150,146,136],.3)); mesh(S); } truck(12.3,-.35,0,[96,106,72],'tarp'); }

  // ---------- watch tower: banded brick shaft, corbelled battlements, glazed lookout with a slate cap ----------
  { const o={x0:TX-TW,x1:TX+TW,z0:TZ-TW,z1:TZ+TW},B=C.courses(0,TC,2.3),e=.55,o2={x0:o.x0-e,x1:o.x1+e,z0:o.z0-e,z1:o.z1+e},K=[]; block(o.x0,o.x1,o.z0,o.z1,0,TC,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const c=(a+b)/2,P=[4,8.6,13.2].map(y=>[c,y]); C.sash(F,P,1.1,2.3,{head:'seg',nx:2}); C.wall(F,a,b,0,1.2,'portland',{len:1.3,h:.6}); C.wall(F,a,b,1.2,TC-1.6,'red',{bands:B,holes:C.holes(P,1.1,2.3)}); [a+.4,b-.4].forEach(s=>C.wall(F,s-.4,s+.4,1.2,TC-1.6,'red',{len:.8,d0:.05,d1:.45,bands:B})); [[1.6,1.1,.3],[1.1,.55,.55],[.55,0,.75]].forEach(([p,q,d],j)=>{ const n=j?5:7; for(let k=0;k<n;k++) F.bb(K,a-.2*j+(b-a+.4*j)*k/n+(j?.02:.12),a-.2*j+(b-a+.4*j)*(k+1)/n-(j?.02:.12),TC-p,TC-q,0,d,shade(j===1?C.RED[k%5]:C.PORT[1],.08)); }); });
    mesh(K); const y=C.leadroof(o2,TC,{par:{kind:'red',w:.95,g:.65,h:.85,cap:C.PORT[2]}}),w=1.85,h=3.3; block(TX-w,TX+w,TZ-w,TZ+w,y,y+h,m.black); C.faces({x0:TX-w,x1:TX+w,z0:TZ-w,z1:TZ+w}).forEach(([F,a,b])=>{ H.glaze(F,a+.15,b-.15,y+1.1,y+h-.3,4,1,{warm:.35,fr:0}); C.wall(F,a,b,y-.1,y+1.05,'red'); const k=[]; F.bb(k,a-.05,b+.05,y+1.0,y+1.2,0,.26,C.STUC[2]); F.bb(k,a-.05,b+.05,y+h-.3,y+h,0,.26,C.STUC[2]); [a+.08,b-.08].forEach(s=>F.bb(k,s-.1,s+.1,y+1,y+h,0,.24,C.STUC[2])); mesh(k); });
    C.seamroof({kind:'tent',x:TX,z:TZ,r:w*1.414,n:4,y:y+h,h:3.4,over:.6,mat:'welsh',fine:.8}); const M=[]; M.push([bg([TX,y+h+3,TZ],[TX,31.9,TZ],.12,.07,6),[196,204,208]]); [[1.5,1.5],[-1.5,1.5],[1.5,-1.5]].forEach(([a,b],i)=>M.push([bg([TX+a,y+h+.6,TZ+b],[TX+a,y+h+3.6+i*.5,TZ+b],.07,.05,5),[96,102,106]])); mesh(M); add(new THREE.SphereGeometry(.22,8,6),m.lamp,TX,32,TZ); }

  flag(2.6,-4.4,13.5,0,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
  { const P=[]; drum(P,14.6,VZ1+.8,[86,112,66]); drum(P,15.5,VZ1+.7,RED); mesh(P); } C.pillarbox(PX+.8,PZ0-.4,{k:1.15});
  mesh(L); mesh(Q,m.sign); tufts([[-1.2,1.6],[5.6,-5.6],[16.6,-8.8],[-6.6,14.2]]);
} });
}
