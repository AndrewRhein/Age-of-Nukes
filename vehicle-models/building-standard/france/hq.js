// French headquarters (fr-hq), 5 × 5 tiles: the same plan as `hq`. Kept: tall command tower with the glazed operations floor and an antenna mast,
// four-storey staff wing with a raised pavilion, four-column entrance, dishes and radome on the signals wing, vehicle wing, forecourt with the
// flag, path, booth and boom.
// French: a ministry in cream limestone. Channelled ground floor, tall casements with iron rails, the top floor of every wing inside a steep blue-grey
// slate mansard with stone dormers, zinc edges and tall chimneys, a clock over the entrance, and a slate roof with an open stone lantern on the tower.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-23.4, MX1=-6, MZ0=-22.6, MZ1=22.6, ME=13.3;         // main staff wing: walls to the eave, fourth floor in the roof
const MF=[0,4.4,8.8];                                          // its floor levels under the eave
const RX0=-6, RX1=8.5, RZ0=-22.6, RZ1=-10, RE=9.0;             // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=22.6, GE=6.1;                // vehicle wing
const TX0=8.5, TX1=17.5, TZ0=-20.5, TZ1=-11.5, TS=31;          // tower shaft
const BX0=6.5, BX1=20, BZ0=-23, BZ1=-9, BH=6.2;                // tower plinth
const OX0=6, OX1=20, OZ0=-23, OZ1=-9, OY0=33, OY1=39.6;        // operations floor
const CX=13, CZ=-16, TY=40.4, LY=45.6, LR=2.3, LH=3.6, LC=4.0, MAST=62;   // tower roof foot, lantern foot, its half width, height, cap, tip of the mast
const VZ0=-7, VZ1=7, VX1=-5.1, VE=17.7;                        // raised central pavilion of the main wing
const EZ0=-5, EZ1=5, EX=-2.2, EH=7.4, PX=1.6;                  // entrance hall and portico column line
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt
const COLS=[-5.2,-1.75,1.75,5.2];
const CHM=[[-16.4,-8.0],[-16.4,8.0],[-20.6,21.2],[-20.6,-21.2]], CHT=22.6;   // chimneys: on the wing beside the pavilion and at its ends
// every roof, shared by all states
const roofs=()=>{ const g={mat:'slate',kind:'skirt'}; return {
  main:{x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:ME,h:4.7,run:1.25,over:.75,...g},
  pav:{x0:MX0+.6,x1:VX1,z0:VZ0,z1:VZ1,y:VE,h:6.4,run:2.0,over:.85,...g},
  sig:{x0:RX0,x1:RX1,z0:RZ0,z1:RZ1,y:RE,h:4.0,run:1.15,over:.65,...g},
  veh:{x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GE,h:3.3,run:1.05,over:.7,...g},
  top:{x0:OX0+1,x1:OX1-1,z0:OZ0+1,z1:OZ1-1,y:TY,h:5.2,run:3.0,over:.7,...g} }; };
const RB=[[126,118,102],[98,90,78],[146,136,116],[74,70,64],[112,104,90]];   // burnt limestone
const DK=[52,60,66], LT=[255,226,160], WT=[206,212,214];

registerBuilding({ id:'fr-hq', name:'French Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=FR(H), RF=roofs(), {flip}=C;
  const {THREE,add,m,cy,at,bg,bb,bx,shade,pick,face,glaze,hazard,unit,mesh,GEO,block,lattice,dome,dishAt,bigdoor,stairs,flag,BLU,c8,drum,tufts,barrier}=H;
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // one stone front: channelled ground floor, ashlar above, a tall casement per bay, iron rails on the first floor
  const front=(F,s0,s1,top,{lv=MF,skip=[],n,far=0}={})=>{ n=n||Math.round((s1-s0)/3.8); const S=C.spread(s0+.4,s1-.4,n), free=(s,y)=>!skip.some(([a,b,c,d])=>s+1>a&&s-1<b&&y+1.6>c&&y-1.4<d), hs=[...skip], g=lv[1]||top;
    lv.forEach((y,k)=>{ const h=k?2.7:2.3, P=S.map(s=>[s,y+(k?2.35:2.4)]).filter(([s,Y])=>free(s,Y)); C.fenetres(F,P,1.45,h,{style:far||k===0?'plain':k===1?'corniche':'stone',rail:k===1&&!far?1:0,warm:.15}); hs.push(...C.holes(P,1.45,h)); });
    C.wall(F,s0,s1,.02,g-.15,'refend',{holes:hs}); if(lv[1]) { C.stringcourse(F,s0,s1,g+.02,{h:.4,d:.46}); C.wall(F,s0+.02,s1-.02,g+.2,top-.7,'ashlar',{holes:hs}); } C.cornice(F,s0,s1,top-.05,{h:.95,d:.55,bs:1.0}); };
  const lucs=(o,id,S,k={})=>S.forEach(s=>C.lucarne(o,id,s,{t:.08,w:1.7,h:2.5,...k}));

  // ---------- main staff wing: three floors of stone, the fourth behind dormers in the slate ----------
  { block(MX0,MX1,MZ0,MZ1,0,ME,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1), S1=C.spread(MZ0+.4,VZ0-.4,4), S2=C.spread(VZ1+.4,MZ1-.4,4), S3=C.spread(MX0+.4,MX1-.4,5);
    front(FX,MZ0,VZ0,ME,{n:4}); front(FX,VZ1,MZ1,ME,{n:4}); front(FZ,MX0,MX1,ME,{n:5,skip:[[-16.4,-13,0,4.2]]}); front(flip(face('x',MX0)),MZ0,MZ1,ME,{n:12,far:1}); front(flip(face('z',MZ0)),MX0,MX1,ME,{n:5,far:1});
    [[MX1,MZ1,1,1],[MX1,MZ0,1,-1],[MX0,MZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,4.7,ME-1,i,j,{h:.8,l:1.2}));
    const y=C.seamroof(RF.main).top; lucs(RF.main,'x+',S1); lucs(RF.main,'x+',S2); lucs(RF.main,'z+',S3); C.spread(MZ0+.4,MZ1-.4,9).forEach(z=>C.lucarne(RF.main,'x-',z,{t:.08,w:1.6,h:2.4,top:'flat'}));
    CHM.forEach(([x,z],i)=>C.cheminee(x,z,ME+1,CHT-(i>1?1.2:0),{w:3.4,d:1.1}));
    unit(-19.6,y,-14.4,3.0,1.5,4.2,2); unit(-11.0,y,17.8,2.6,1.3,2.8); dishAt(-11.4,y+.1,-17.4,2.4,-2.0,-.7); dishAt(-11.4,y+.1,-12.2,1.8,-2.2,-.6);
    { const A=[]; for(let i=0;i<4;i++){ const z=11+i*2; A.push([bg([-19.6,y,z],[-19.6,y+4+(i%3)*1.2,z],.06,.04,5),[70,74,76]],[at(GEO(.5,.4,.5),-19.6,y+.2,z),[90,94,96]]); } A.push([bg([-19.6,y+2,11],[-19.6,y+2,17],.05,.05,4),[70,74,76]]); mesh(A); }
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(S,-14.8+j*1.5,-13.6+j*1.5,y,y+.6,11+i*1.9,12.6+i*1.9,shade([96,142,150],.3)); mesh(S,m.pane); }
    C.downpipe(FX,[MZ0+1.5,9.2],.1,ME-.9); C.downpipe(FZ,[MX0+1.6],.1,ME-.9); [-17.3,-10.4].forEach(z=>lampAt(FX,z,3.75));
    C.portefen(FZ,-14.7,1.8,3.0,{q:C.PINE}); FZ.bb(L,-16.3,-13.1,3.55,3.8,0,1.3,DK); }

  // ---------- central pavilion: one storey higher, projecting, clock over the entrance, tall truncated slate roof ----------
  { block(MX0+.6,VX1,VZ0,VZ1,0,VE,m.slab); const FX=face('x',VX1), Bk=flip(face('x',MX0+.6)), P=C.grid([-5.0,5.0],[6.75,11.15,15.1]), P2=[[-1.75,11.25],[1.75,11.25]], hs=[[EZ0-.6,EZ1+.6,0,9.0],...C.holes(P,1.45,2.6),...C.holes(P2,1.45,2.7)];
    C.wall(FX,VZ0,VZ1,.02,4.25,'refend',{holes:hs}); C.stringcourse(FX,VZ0,VZ1,4.42,{h:.4,d:.5}); C.wall(FX,VZ0+.02,VZ1-.02,4.6,VE-.7,'ashlar',{holes:[...hs,[-3.4,3.4,13.7,VE]]}); C.fenetres(FX,P,1.45,2.6,{style:'corniche'}); C.fenetres(FX,P2,1.45,2.7,{style:'corniche',warm:.3}); C.chaine(FX,[VZ0+.55,VZ1-.55],4.7,VE-1,{w:1.1,h:.8,d:.46}); C.chaine(FX,[-3.35,3.35],9.2,13.6,{w:.8,h:.8,d:.34}); C.cornice(FX,VZ0,VZ1,VE-.05,{h:1.0,d:.7,bs:1.0,e0:1,e1:1});
    [face('z',VZ1),flip(face('z',VZ0))].forEach(F=>{ C.wall(F,MX0+.62,VX1-.02,ME,VE-.6,'ashlar',{}); C.cornice(F,MX0+.6,VX1,VE-.05,{h:.95,d:.6}); F.bb(L,MX1,VX1,0,ME,0,.12,shade(C.LIME[0],.1)); }); C.wall(Bk,VZ0,VZ1,ME,VE-.05,'ashlar',{});
    C.seamroof({...RF.pav,crest:.8}); [-19,-10].forEach(x=>C.lucarne(RF.pav,'z+',x,{t:.06,w:1.6,h:2.4}));
    // clock in a stone dormer that breaks the eave, arched cap in zinc
    { const X=VX1+1.3,F=face('x',X),yc=17.0,A=13.7,B=20.0,W=3.3,rs=1.7; block(VX1-3.2,X,-W,W,A,B,m.slab); C.wall(F,-W,W,A,B,'ashlar',{len:1.4,h:.7,holes:[[-2.15,2.15,yc-2.15,yc+2.15]]}); C.horloge(F,0,yc,2.15); [[face('z',W),1],[flip(face('z',-W)),-1]].forEach(([G])=>C.wall(G,VX1-3.2,X,A,B,'ashlar',{len:1.4,h:.7})); C.chaine(F,[-W+.32,W-.32],A,B-.1,{w:.85,h:.7,d:.42});
      const S=[],M=[],n=10,p=k=>{ const t=Math.PI*k/n; return [Math.cos(t)*(W+.45),B+.1+Math.sin(t)*rs]; }; F.bb(S,-W-.4,W+.4,B-.25,B+.12,-.2,.6,shade(C.ST,.05)); for(let i=0;i<8;i++){ const s=-W+W*2*(i+.5)/8; F.bb(S,s-W/8+.01,s+W/8-.01,B+.1,B+.1+rs*Math.sqrt(1-(s/(W+.45))**2)-.1,-.6,.1,shade(C.LIME[i%5],.1)); } for(let i=0;i<n;i++){ const [a,u]=p(i),[b,v]=p(i+1); F.bar(S,[a,u],[b,v],.42,.62,shade(C.ST,.05)); for(let j=0;j<3;j++) C.beam(M,[X+.5-j*1.6,(u+v)/2+.24,(a+b)/2],[X-1.05-j*1.6,(u+v)/2+.24,(a+b)/2],1,.01,[0,0,0]); M.length=0; for(let j=0;j<3;j++){ const g=GEO(1.55,.14,Math.hypot(b-a,v-u)+.08); g.applyMatrix4(new THREE.Matrix4().makeRotationX(-Math.atan2(v-u,b-a))); g.translate(X-.15-j*1.6,(u+v)/2+.26,(a+b)/2); S.push([g,shade(pick(C.ZINC),.14)]); } } mesh(S); }
    C.balcon(FX,-3.7,3.7,9.55,{d:1.0,h:1.05,step:1.8}); C.downpipe(FX,[VZ1-1.5],4.7,VE-1,{d:.5}); }

  // ---------- entrance hall and portico: four stone columns, name on the frieze, balustrade over it ----------
  { block(VX1,EX,EZ0-.4,EZ1+.4,0,EH+1.4,m.slab); const FX=face('x',EX), P=[[-3.45,.45],[3.45,.45]];
    C.wall(FX,EZ0-.4,EZ1+.4,.02,EH+1.3,'refend',{holes:[...C.archholes(P,1.9,5.6),[-1.5,1.5,0,6.3]]}); C.archwins(FX,P,1.9,5.6,{nx:2,warm:.4}); C.archwins(FX,[[0,.45]],2.9,5.85,{nx:3,warm:.6}); C.portefen(FX,0,2.7,3.5,{y0:.45,q:C.PINE}); [face('z',EZ1+.4),flip(face('z',EZ0-.4))].forEach(F=>C.wall(F,VX1,EX,.02,EH+1.3,'refend',{}));
    const X=PX+.7, Fp=face('x',X), Fs=face('z',5.95); { const K=[]; COLS.forEach(z=>{ const y0=.45,y1=EH-.2,n=5; for(let i=0;i<n;i++) K.push([at(cy(.5-.016*i,.52-.016*i,(y1-y0-1.1)/n-.03,14),PX,y0+.5+(i+.5)*(y1-y0-1.1)/n,z),shade(C.ST,.1)]); K.push([at(GEO(1.35,.3,1.35),PX,y0+.15,z),shade(C.LIME[3],.08)],[at(cy(.6,.66,.24,14),PX,y0+.4,z),C.ST],[at(cy(.72,.46,.42,12),PX,y1-.38,z),C.ST],[at(GEO(1.4,.26,1.4),PX,y1-.1,z),C.ST]); }); mesh(K); }
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,EX+i*1.3+.02,EX+(i+1)*1.3-.02,0,.45,-6.3+j*2.1+.02,-6.3+(j+1)*2.1-.02,shade(C.STONE,.12)); mesh(S); } stairs(face('x',EX+5.2),-3.6,3.6,0,2,.2,.6,C.STONE);
    block(EX,X-.1,-5.95,5.95,EH-.2,EH+2.1,m.slab); [Fp,Fs].forEach((F,i)=>{ const a=i?EX:-5.95,b=i?X:5.95; C.stringcourse(F,a,b,EH-.05,{h:.3,d:.2}); C.wall(F,a+.02,b-.02,EH+.1,EH+2.0,'ashlar',{len:1.5,h:.62}); C.cornice(F,a,b,EH+2.55,{h:.6,d:.5,bs:.8,e1:1}); C.balustrade(F,a+.1,b-.1,EH+2.55,{h:1.0,step:3.0}); }); C.hsign(Fp,0,EH+1.02,'ÉTAT-MAJOR',{size:1.12,pad:.7}); H.trim(Fp,-5.95,5.95,EH+2.36,.56); H.trim(Fs,EX,X,EH+2.36,.56); block(EX,X-.05,-5.95,5.95,EH+2,EH+2.6,m.deck); }

  // ---------- signals wing: two storeys and dormers, big dish and radome on the roof ----------
  { block(RX0,RX1,RZ0,RZ1,0,RE,m.slab); front(face('z',RZ1),RX0,RX1,RE,{lv:[0,4.5],n:4}); front(flip(face('z',RZ0)),RX0,RX1,RE,{lv:[0,4.5],n:4,far:1});
    const y=C.seamroof(RF.sig).top; lucs(RF.sig,'z+',C.spread(RX0+.6,RX1-1.6,3),{w:1.5,h:2.2}); dishAt(1.2,y+.1,-16.8,3.5,-1.9,-.75); { const S=[]; bb(S,-.4,2.8,y,y+1.3,-18.4,-15.2,[150,152,150]); mesh(S); }
    dome(-2.6,y+1.2,-18.2,1.8,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); add(cy(1.8,1.9,1.2,14),m.steel,-2.6,y+.6,-18.2); [-1,5].forEach(x=>lampAt(face('z',RZ1),x,3.8)); }

  // ---------- command tower: plinth with arches, stone shaft, glazed operations floor, slate roof with a lantern, antenna mast ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); const BXf=face('x',BX1), BZf=face('z',BZ1), P=[-20.2,-16,-11.8].map(s=>[s,.7]), PZ=[9.2,13.25,17.3].map(s=>[s,.7]);
    [[BXf,BZ0,BZ1,P],[BZf,BX0,BX1,PZ]].forEach(([F,a,b,W],i)=>{ C.wall(F,a,b,.02,BH-.7,'refend',{holes:C.archholes(W,2.5,4.1)}); C.archwins(F,W,2.5,4.1,{warm:.35,nx:3,fill:.3,rd:.44}); C.cornice(F,a,b,BH,{h:.9,d:.45}); C.balustrade(F,a+.2,b-.2,BH,{h:1.0}); H.trim(F,a,b,BH-.02,.5); }); [flip(face('z',BZ0)),flip(face('x',BX0))].forEach((F,i)=>C.wall(F,i?BZ0:BX0,i?BZ1:BX1,.02,BH,'refend',{}));
    block(BX0,BX1,BZ0,BZ1,BH-.1,BH+.05,m.deck); lampAt(BXf,-13.9,4.9); lampAt(BXf,-18.1,4.9);
    // shaft: ashlar with toothed corner stones and three window strips
    block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); const SF=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]];
    SF.forEach(([F,a,b])=>{ const c=(a+b)/2,y0=BH+2.0,y1=TS-1.0,W=[[c-2.3,.95],[c,1.6],[c+2.3,.95]],hs=[]; W.forEach(([s,w],k)=>{ glaze(F,s-w/2,s+w/2,y0,y1,k===1?2:1,11,{warm:.12,fr:0}); hs.push([s-w/2-.08,s+w/2+.08,y0-.1,y1+.1]); [-1,1].forEach(e=>{ for(let i=0;i<9;i++) F.bb(L,s+e*(w/2+.14)-.14,s+e*(w/2+.14)+.14,y0+(y1-y0)*i/9+.02,y0+(y1-y0)*(i+1)/9-.02,0,.36,shade(C.ST,.1)); }); for(let i=1;i<5;i++) F.bb(L,s-w/2,s+w/2,y0+(y1-y0)*i/5-.42,y0+(y1-y0)*i/5+.42,.05,.27,shade(C.ZINC[3],.12)); F.bb(L,s-w/2-.4,s+w/2+.4,y0-.3,y0-.06,0,.5,shade(C.ST,.06)); F.bb(L,s-w/2-.4,s+w/2+.4,y1+.06,y1+.4,0,.5,shade(C.ST,.06)); }); C.wall(F,a+.02,b-.02,BH+.1,TS+1.0,'ashlar',{len:1.8,h:.9,holes:hs}); C.stringcourse(F,a,b,BH+1.1,{h:.5,d:.6}); C.stringcourse(F,a,b,19,{h:.4,d:.5}); });
    [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,BH+1.4,TS+.8,i,j,{h:1.0,l:1.5}));
    // stepped stone corbels carry the operations floor
    [[.6,TS+.9,TS+1.3],[1.2,TS+1.3,TS+1.75],[1.9,TS+1.75,OY0]].forEach(([o,a,b])=>block(TX0-o,TX1+o,TZ0-o,TZ1+o,a,b,m.marble)); SF.forEach(([F,a,b])=>{ for(let i=0;i<=6;i++){ const s=a+(b-a)*i/6; F.bb(L,s-.28,s+.28,TS-.4,TS+1.3,0,1.1,shade(C.ST,.08)); F.bb(L,s-.28,s+.28,TS+.6,TS+1.75,0,1.8,shade(C.ST,.08)); } });
    // operations floor: two glazed tiers in white frames between stone piers, gallery with iron rail
    block(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,OY0,OY1,m.black); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.marble);
    [face('x',OX1-.6),face('z',OZ1-.6),flip(face('x',OX0+.6)),flip(face('z',OZ0+.6))].forEach((F,k)=>{ const [a,b]=k%2?[OX0+.6,OX1-.6]:[OZ0+.6,OZ1-.6]; glaze(F,a+.1,b-.1,OY0+.5,OY0+3.9,10,2,{warm:.2,fr:0}); glaze(F,a+.6,b-.6,OY0+4.6,OY1-.7,9,1,{warm:.12,fr:0}); for(let i=0;i<6;i++) F.bb(L,a+(b-a)*i/6,a+(b-a)*(i+1)/6-.02,OY0+3.9,OY0+4.6,0,.5,shade(C.ZINC[i%5],.1)); [a+.35,a+(b-a)*.34,b-(b-a)*.34,b-.35].forEach((s,i)=>{ const w=i%3?.26:.4; for(let j=0;j<6;j++) F.bb(L,s-w,s+w,OY0+.4+j*1.0+.02,OY0+.4+(j+1)*1.0-.02,0,.6,shade(C.ST,.1)); }); });
    block(OX0+.3,OX1-.3,OZ0+.3,OZ1-.3,OY1-.8,TY,m.slab); [face('x',OX1-.3),face('z',OZ1-.3),flip(face('x',OX0+.3)),flip(face('z',OZ0+.3))].forEach((F,k)=>{ const [a,b]=k%2?[OX0+.3,OX1-.3]:[OZ0+.3,OZ1-.3]; C.cornice(F,a,b,TY,{h:1.4,d:.5,bs:1.0,e0:1,e1:1}); }); H.trim(face('x',OX1-.2),OZ0+.2,OZ1-.2,OY1-.6,.42); H.trim(face('z',OZ1-.2),OX0+.2,OX1-.2,OY1-.6,.42);
    C.ironrail(face('x',OX1-.1),OZ0,OZ1,OY0+.4,{h:1.05}); C.ironrail(face('z',OZ1-.1),OX0,OX1,OY0+.4,{h:1.05});
    const y=C.seamroof({...RF.top,band:0,crest:.7}).top; [-19.1,CZ,-12.9].forEach((z,i)=>i===1?C.lucarne(RF.top,'x+',z,{t:.05,w:1.7,h:2.5,top:'round'}):C.oeil(RF.top,'x+',z,{t:.16,w:.95,h:1.25,q:C.ST})); [9.9,CX,16.1].forEach((x,i)=>i===1?C.lucarne(RF.top,'z+',x,{t:.05,w:1.7,h:2.5,top:'round'}):C.oeil(RF.top,'z+',x,{t:.16,w:.95,h:1.25,q:C.ST}));
    const ty=C.campanile(CX,CZ,y,{r:LR,h:LH,roof:LC,prof:'bell',epi:0});
    // antenna mast on the lantern: slim lattice, cross-arms, team band, warning light
    { const A=[]; lattice(A,[CX,ty-1.0,CZ],[CX,MAST-3,CZ],[1,0,0],[0,0,1],.42,[206,212,216],.09); A.push([bg([CX,MAST-3.1,CZ],[CX,MAST,CZ],.12,.06,6),[214,220,222]]); [55.6,58.2].forEach((h,k)=>{ A.push([bg([CX-2.2+k*.7,h,CZ],[CX+2.2-k*.7,h,CZ],.08,.08,4),[190,196,200]],[bg([CX,h,CZ-2.2+k*.7],[CX,h,CZ+2.2-k*.7],.08,.08,4),[190,196,200]]); const r=2.2-k*.7; [[-r,0],[r,0],[0,-r],[0,r]].forEach(([a,b])=>A.push([bg([CX+a,h-1.3,CZ+b],[CX+a,h+.5,CZ+b],.06,.06,5),[190,196,200]])); }); mesh(A); bx(CX-.56,CX+.56,56.6,57.3,CZ-.56,CZ+.56,m.team); add(new THREE.SphereGeometry(.3,8,6),m.flame,CX,MAST+.15,CZ); }
    [[OX1-1.6,OZ0+1.6],[OX0+1.6,OZ0+1.6]].forEach(([x,z])=>L.push([bg([x,TY+1,z],[x,TY+8,z],.07,.04,5),[96,102,106]]));
    // caged ladder up the shaft's sunlit face
    const SX=face('x',TX1); for(let q=BH+2;q<TS;q+=.55) SX.bb(L,-19.35,-18.65,q,q+.09,.5,.62,DK); [-19.4,-18.64].forEach(s=>SX.bb(L,s,s+.1,BH+1.6,TS+.4,.48,.64,DK)); }

  // ---------- vehicle wing: two bays on the sunlit end, offices in the roof ----------
  { block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    bigdoor(FX,12.4,16.2,4.2,[92,118,102]); { const a=17.4,b=21.2,h=4.2; FX.bx(a,b,.05,h,-.6,.05,m.black); FX.bx(a,b,h-.9,h,0,.3,m.dark); hazard(FX,a-.6,a,0,h+.1,0,.6,1); hazard(FX,b,b+.6,0,h+.1,0,.6,1); FX.bx(a-.9,b+.9,h,h+.55,0,.8,m.steel); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); }
    H.truck(GX1+1.6,19.3,0,[92,100,72],'tarp'); C.wall(FX,GZ0,GZ1,.02,GE-.8,'refend',{holes:[[11.7,21.9,0,4.8]]}); C.cornice(FX,GZ0,GZ1,GE-.05,{h:.95,d:.55});
    [FZ,flip(face('z',GZ0))].forEach((F,i)=>{ const P=C.spread(GX0+.6,GX1-.6,5).map(s=>[s,2.7]); C.fenetres(F,P,1.6,2.7,{style:i?'plain':'stone'}); C.wall(F,GX0,GX1,.02,GE-.8,'refend',{holes:C.holes(P,1.6,2.7)}); C.cornice(F,GX0,GX1,GE-.05,{h:.95,d:.55}); });
    const y=C.seamroof(RF.veh).top; lucs(RF.veh,'x+',C.spread(GZ0+.4,GZ1-.4,3),{w:1.5,h:2.0}); lucs(RF.veh,'z+',C.spread(GX0+.6,GX1-.6,4),{w:1.5,h:2.0});
    unit(-.6,y,16.8,2.6,1.3,3.0,2); unit(5.4,y,16.8,2.6,1.3,3.0,2); C.downpipe(FX,[GZ1-.3],.1,GE-.9); lampAt(FZ,1.7,4.6); lampAt(FZ,9,4.6);
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12+j*2.5+.03,12+(j+1)*2.5-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: path, flag mast, gate booth and boom, stone gate piers ----------
  { const S=[]; for(let i=0;i<11;i++) for(let j=0;j<2;j++) bb(S,EX+6.4+i*1.5+.03,EX+6.4+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade([176,170,158],.16));
    [[-8.4,-3.2],[3.4,9.4]].forEach(([a,b])=>{ bb(S,EX+7,22.2,0,.3,a,a+.25,[190,184,170]); bb(S,EX+7,22.2,0,.3,b-.25,b,[190,184,170]); });
    for(let x=EX+7.6;x<19;x+=3) [-2.6,2.6].forEach(z=>{ c8(S,x,0,z,.16,.9,[50,56,58]); c8(S,x,.85,z,.2,.1,[196,200,198]); });
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.LIME[0]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,C.LIME[3]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    // sentry booth in stone with a slate cap; boom across the path
    { const x=21.3,z=-5.4,w=1.25,h=2.9; block(x-w,x+w,z-w,z+w,0,h,m.slab); [[face('x',x+w),z],[face('z',z+w),x],[flip(face('x',x-w)),z],[flip(face('z',z-w)),x]].forEach(([F,c],i)=>{ const P=i<2?[[c,1.75]]:[]; C.fenetres(F,P,1.2,1.5,{style:'plain',warm:.5,ny:2}); C.wall(F,c-w,c+w,.02,h,'ashlar',{len:.9,h:.5,holes:C.holes(P,1.2,1.5)}); }); C.cloche(x,z,h,w+.12,2.2,{prof:'bell',fine:.6,epi:.8}); C.boom(x-.2,z+w+.5,5.4,{ax:'z'}); }
    [3.1,8.9].forEach(z=>C.pier(22.2,z,{h:2.7,w:.9})); C.grille(22.2,3.6,22.2,8.4,{h:1.9,base:.5,piers:0}); }

  { const P=[]; drum(P,22.4,-8.6,[86,112,66]); drum(P,21.2,-8.2,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-23.4,23.4],[23,23],[23.4,-22.8],[-6.6,-23.2],[6.5,10.4]]);
},

// 1: slabs, first courses of channelled stone, the tower's core, first wing columns, steel and stone on site
build1(H){
  const C=FR(H), {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(MX1,PX+1.2,-6.3,6.3,0,.4,m.slab);
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,8.4,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,8.4,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,8.4,conc);
  { const L=[]; bb(L,TX0+.6,TX1-.6,8.4,9.2,TZ0+.6,TZ1-.6,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX0+.6+i*2.3,TX0+.75+i*2.3,8.4,9.2,TZ1-.7,TZ1-.5,[60,60,60]); mesh(L); }
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,ME,{nx:4,nz:8,floors:3,upto:.42}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GE,{nx:4,nz:2,floors:1,upto:.6});
  C.wall(face('x',BX1),BZ0,BZ1,.02,2.4,'refend',{}); C.wall(face('z',BZ1),BX0,BX1,.02,1.6,'refend',{}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,1.6,m.slab); C.wall(face('z',MZ1),MX0,MX1,.02,1.6,'refend',{}); block(MX0+.3,MX1-.3,MZ1-.7,MZ1,.4,1.6,m.slab); C.wall(face('x',GX1),GZ0,GZ1,.02,.9,'refend',{});
  const L=[]; for(let i=0;i<8;i++) bb(L,3.6,11,.1+(i>>1)*.4,.45+(i>>1)*.4,-4+(i%2)*.6,-3.55+(i%2)*.6,shade(PRIMER[0],.3)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,6+i*1.5,7.3+i*1.5,.1+k*.62,.66+k*.62,3+j*1.3,4.15+j*1.3,shade(pick(C.LIME),.12));
  [[MX1-.2,MZ1-.2],[RX1,RZ1],[GX1,GZ0]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,1.9,z-.12,z+.12,YEL)); mesh(L); siteboard(20.6,2,0);
},

// 2: tower core up with its climbing form, every wing framed, rafters of all the mansards, first slates, crane over the forecourt, stone base laid
build2(H){
  const C=FR(H), RF=roofs(), {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,at,shade,lattice,add,cy}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(MX1,PX+1.2,-6.3,6.3,0,.45,m.slab);
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,29,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,29,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,29,conc);
  { const L=[]; bb(L,TX0+.4,TX1-.4,29,32.2,TZ0+.4,TZ1-.4,[222,160,38]); bb(L,TX0+.2,TX1-.2,28.6,29,TZ0+.2,TZ1-.2,[60,64,66]); for(let i=0;i<5;i++) [TZ0+.3,TZ1-.3].forEach(z=>bb(L,TX0+.4+i*1.95,TX0+.6+i*1.95,29,32.4,z-.12,z+.12,[60,60,60])); mesh(L); }
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,ME,{nx:4,nz:8,floors:3}); steelframe(MX0+1,VX1-.3,VZ0+.2,VZ1-.2,VE,{nx:4,nz:2,floors:4,brace:0}); steelframe(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,RE,{nx:3,nz:3,floors:2}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GE,{nx:4,nz:2,floors:1}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:1});
  [4.4,8.8].forEach(y=>block(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,y-.3,y,m.deck)); block(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,4.1,4.4,m.deck);
  C.wall(face('x',MX1),MZ0,MZ1,.02,4.2,'refend',{holes:[[EZ0-.6,EZ1+.6,0,4.4]]}); C.wall(face('z',MZ1),MX0,MX1,.02,4.2,'refend',{}); C.wall(face('z',RZ1),RX0,RX1,.02,2.4,'refend',{}); C.wall(face('x',BX1),BZ0,BZ1,.02,3.2,'refend',{}); C.wall(face('z',BZ1),BX0,BX1,.02,3.2,'refend',{}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,2.6,m.slab); block(MX0+.5,MX1-.05,MZ1-.5,MZ1-.05,.4,4.2,m.slab); block(MX1-.5,MX1-.05,VZ1,MZ1-.05,.4,4.2,m.slab);
  C.roofframe({...RF.main,part:.3,deck:0}); C.roofframe({...RF.pav,part:.45,deck:0}); C.roofframe({...RF.sig,deck:0}); C.roofframe({...RF.veh,deck:0});
  CHM.slice(0,2).forEach(([x,z],i)=>C.cheminee(x,z,.5,i?17.5:20,{w:3.4,d:1.1,burnt:0,pots:1}));
  { const L=[]; COLS.forEach((z,i)=>{ const h=[3.2,5.4,6.6,4.4][i]; L.push([at(cy(.5,.52,h,14),PX,.45+h/2,z),shade(C.ST,.08)]); }); mesh(L); }
  scaffold(face('z',GZ1),GX0+.3,GX1-.3,GE-1);
  { const K=[],X=4.5,Z=-6.9,top=40; lattice(K,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(K,[X-5,top+1,Z],[X+15,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(K,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[140,138,130]); bb(K,X-5.6,X-3.4,top-.6,top+1.6,Z-1,Z+1,[176,174,166]); bb(K,X+.6,X+2,top-1.6,top+.2,Z-1.6,Z-.4,[222,160,38]);
    const hx=X+13; K.push([bg([hx,top+.4,Z],[hx,20,Z],.06,.06,4),[40,40,40]]); for(let k=0;k<4;k++) bb(K,hx-2.2,hx+2.2,18.6+k*.35,18.9+k*.35,Z-.5,Z+.5,shade([168,84,52],.2)); mesh(K); add(cy(.25,.25,.4,8),m.team,X,top+2.1,Z); add(cy(.12,.12,.6,6),m.steel,X,top+1.6,Z); }
  siteboard(20.6,2,0);
},

// 3: wings faced and slated but half the forecourt front still behind scaffold, pavilion roof half open, operations floor and tower roof framed
build3(H){
  const C=FR(H), RF=roofs(), {m,block,face,siteboard,scaffold,glaze,mesh,bb,shade,pick,cy,at}=H;
  const front=(F,s0,s1,lv,top,n)=>{ const P=C.grid(C.spread(s0+.4,s1-.4,n),lv.map(y=>y+2.35)), hs=C.holes(P,1.45,2.6), g=lv[1]||top; C.fenetres(F,P,1.45,2.6,{style:'plain',warm:.04}); C.wall(F,s0,s1,.02,g-.15,'refend',{holes:hs}); if(lv[1]) C.wall(F,s0+.02,s1-.02,g+.05,top-.7,'ashlar',{holes:hs}); C.cornice(F,s0,s1,top-.05,{h:.95,d:.55}); };
  block(MX0,MX1-.1,MZ0,MZ1,0,ME,m.slab); const FX=face('x',MX1),FZ=face('z',MZ1); front(FZ,MX0,MX1,MF,ME,5); front(FX,MZ0,VZ0,MF,ME,4); C.quoins(MX1,MZ1,4.7,ME-1,1,1,{h:.8,l:1.2});
  { const P=C.grid(C.spread(VZ1+.4,MZ1-.4,4),MF.map(y=>y+2.35)),h=C.holes(P,1.45,2.6); C.wall(FX,VZ1,MZ1,4.4,ME-.1,'concrete',{holes:h}); C.wall(FX,VZ1,MZ1,.02,4.25,'refend',{holes:h}); const K=[]; P.forEach(([s,y])=>FX.bb(K,s-.75,s+.75,y-1.3,y+1.3,0,.06,[18,18,18])); mesh(K); } scaffold(FX,VZ1,GZ0-.3,ME-1); scaffold(face('x',MX1),GZ0+.4,MZ1-.4,ME-1);
  C.seamroof(RF.main); C.spread(MZ0+.4,VZ0-.4,4).forEach(z=>C.lucarne(RF.main,'x+',z,{t:.08,w:1.7,h:2.5})); C.spread(MX0+.4,MX1-.4,5).forEach(x=>C.lucarne(RF.main,'z+',x,{t:.08,w:1.7,h:2.5})); CHM.slice(0,2).forEach(([x,z],i)=>C.cheminee(x,z,ME+1,CHT-i*2,{w:3.4,d:1.1}));
  // pavilion: walls up, clock dormer empty, roof half slated
  block(MX0+.6,VX1,VZ0,VZ1,0,VE,m.slab); { const F=face('x',VX1),ent=[EZ0-.6,EZ1+.6,0,8.8],emb=[-2.3,2.3,14.2,VE-1],P=C.grid([-5,5],[6.75,11.15,15.1]),hs=[emb,ent,...C.holes(P,1.45,2.6)]; C.wall(F,VZ0,VZ1,.02,4.25,'refend',{holes:[ent]}); C.wall(F,VZ0+.02,VZ1-.02,4.4,VE-.7,'ashlar',{holes:hs}); C.fenetres(F,P,1.45,2.6,{style:'plain',warm:.04}); F.bx(...emb,-.1,.05,m.black); F.bx(...ent,-.1,.05,m.black); C.chaine(F,[VZ0+.55,VZ1-.55],4.7,VE-1,{w:1.1,h:.8,d:.46}); C.cornice(F,VZ0,VZ1,VE-.05,{h:1,d:.7}); C.wall(face('z',VZ1),MX0+.62,VX1,ME,VE-.05,'ashlar',{}); }
  C.roofframe({...RF.pav,part:.6});
  // portico: columns and beam, no name yet
  block(VX1,PX+3,-6.3,6.3,0,.45,m.slab); { const K=[]; COLS.forEach(z=>{ for(let i=0;i<4;i++) K.push([at(cy(.5,.52,EH/4-.17,14),PX,.45+(i+.5)*(EH-.65)/4,z),shade(C.ST,.08)]); }); mesh(K); } block(VX1,PX+.6,-5.95,5.95,EH-.2,EH+2,m.slab); C.wall(face('x',PX+.6),-5.9,5.9,EH-.1,EH+1.95,'ashlar',{len:1.5,h:.62}); block(VX1,EX,EZ0-.4,EZ1+.4,.4,EH,m.dark);
  block(RX0,RX1,RZ0,RZ1,0,RE,m.slab); front(face('z',RZ1),RX0,RX1,[0,4.5],RE,4); C.seamroof(RF.sig);
  block(GX0,GX1,GZ0,GZ1,0,GE,m.slab); { const F=face('x',GX1),D=[[12.4,16.2,0,4.3],[17.4,21.2,0,4.3]]; C.wall(F,GZ0,GZ1,.02,GE-.8,'refend',{holes:D}); D.forEach(([a,b,,h])=>F.bx(a,b,.05,h,-.1,.05,m.black)); C.cornice(F,GZ0,GZ1,GE-.05,{h:.95,d:.55}); } front(face('z',GZ1),GX0,GX1,[0],GE,5); C.seamroof(RF.veh);
  // tower: shaft faced, operations floor slab and piers without glass, roof and lantern as bare timber
  block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); C.wall(face('x',BX1),BZ0,BZ1,.02,BH-.05,'refend',{}); C.wall(face('z',BZ1),BX0,BX1,.02,BH-.05,'refend',{});
  block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); [face('x',TX1),face('z',TZ1)].forEach((F,k)=>{ const [a,b]=k?[TX0,TX1]:[TZ0,TZ1],c=(a+b)/2; C.wall(F,a+.02,b-.02,BH+.1,TS+1.9,'ashlar',{len:1.8,h:.9,holes:[[c-.9,c+.9,BH+2,TS-1]]}); glaze(F,c-.8,c+.8,BH+2,TS-1,2,11,{warm:.05,fr:0}); }); [[TX1,TZ1,1,1],[TX1,TZ0,1,-1],[TX0,TZ1,-1,1]].forEach(([x,z,i,j])=>C.quoins(x,z,BH+1.4,TS+.8,i,j,{h:1.0,l:1.5}));
  [[.6,TS+.9,TS+1.3],[1.2,TS+1.3,TS+1.75],[1.9,TS+1.75,OY0]].forEach(([o,a,b])=>block(TX0-o,TX1+o,TZ0-o,TZ1+o,a,b,m.marble)); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.slab);
  { const L=[]; for(let i=0;i<5;i++) for(let j=0;j<5;j++){ if(i%4&&j%4) continue; const x=OX0+.8+i*3.1,z=OZ0+.8+j*3.1; bb(L,x-.3,x+.3,OY0+.4,OY1,z-.3,z+.3,shade(pick(C.LIME),.1)); } for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(L,OX0+i*14/6+.03,OX0+(i+1)*14/6-.03,OY1-.4,TY,OZ0+j*14/6+.03,OZ0+(j+1)*14/6-.03,shade([150,148,142],.12)); mesh(L); }
  C.roofframe({...RF.top,part:.35}); C.campanile(CX,CZ,LY,{r:LR,h:LH,roof:LC,part:'frame'});
  siteboard(20.6,2,0);
},

// hit: mansards burnt to the rafters, walls torn, the tower snapped below the operations floor, its slate lantern lying across the signals wing
destroyed1(H){
  const C=FR(H), RF=roofs(), {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,cy,GEO,shade,pick,trim,add}=H, BL=C.burn(C.LIME);
  scorch(MX0,23,MZ0,MZ1);
  const hx=s=>s>EZ0&&s<EZ1?3:s<0?12.6-Math.abs(s+13)*.35:13-Math.abs(s-15)*.35, hz=s=>12.8-Math.abs(s+15)*.35;
  C.brokenwall(face('x',MX1),MZ0,MZ1,hx,{kind:'ashlar',t:.6}); C.brokenwall(face('z',MZ1),MX0,MX1,hz,{kind:'ashlar',t:.6}); [[face('x',MX1),VZ1,MZ1],[face('x',MX1),MZ0,VZ0],[face('z',MZ1),MX0,MX1]].forEach(([F,a,b])=>C.wall(F,a,b,.02,3.9,'refend',{cols:BL}));
  { const R=[],W=[]; const rib=(F,a,b,n,hf)=>{ C.spread(a+.4,b-.4,n).forEach(s=>MF.forEach((y,k)=>{ if(hf(s)<y+4.2) return; F.bb(R,s-.72,s+.72,y+1.0,y+3.7,.06,k?.36:.42,shade([30,27,25],.3)); [-1,1].forEach(e=>F.bb(W,s+e*.86-.14,s+e*.86+.14,y+1.0,y+3.8,.1,.48,shade([158,150,134],.25))); F.bb(W,s-1.1,s+1.1,y+3.75,y+4.05,.1,.54,shade([158,150,134],.25)); })); }; rib(face('x',MX1),MZ0,VZ0,4,hx); rib(face('x',MX1),VZ1,MZ1,4,hx); rib(face('z',MZ1),MX0,MX1,5,hz); mesh(R); mesh(W); }
  broken(face('x',MX0+.6),MZ0,MZ1,s=>12.8-Math.abs(s)*.08,{cols:RB}); broken(face('z',MZ0+.6),MX0,MX1,s=>12.6,{cols:RB});
  const L=[]; [4.4,8.8].forEach((y,k)=>{ for(let i=0;i<4;i++) for(let j=0;j<10;j++){ if((i*3+j*7+k)%5===0||j>8-k*3) continue; L.push([at(GEO(4,.35,4.4),MX0+2.6+i*4.1,y-.2+H.J(.5),MZ0+2.6+j*4.4,H.J(.12),0,H.J(.12)),shade([96,92,88],.25)]); } });
  C.brokenroof({...RF.main,y:ME-1.2,keep:.55,drop:4}); CHM.forEach(([x,z],i)=>C.cheminee(x,z,.5,[CHT,15,18.5,20][i],{w:3.4,d:1.1,burnt:i===1?2:1}));
  // pavilion: front wall torn beside the empty clock dormer, slate roof down to its rafters
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-1?17:s<3?11.5:15,{kind:'ashlar',t:.6}); C.brokenwall(face('z',VZ1),MX0+.6,VX1,s=>16.6-Math.abs(s+15)*.3,{kind:'ashlar',t:.5}); broken(face('x',MX0+1.2),VZ0,VZ1,s=>17,{cols:RB}); C.brokenroof({...RF.pav,y:VE-1.4,keep:.5,drop:5});
  block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); C.brokenwall(face('z',RZ1),RX0,RX1,s=>8.4-Math.abs(s-1)*.4,{kind:'ashlar'}); broken(face('z',RZ0+.6),RX0,RX1,s=>8.6,{cols:RB}); broken(face('x',RX0+.6),RZ0,RZ1,s=>8.6,{cols:RB}); C.brokenroof({...RF.sig,y:RE-.9,keep:.5,drop:4});
  // tower: shaft standing to about 30 m, a piece of the operations floor hanging off the back
  block(TX0,TX1,TZ0,TZ1,0,26,m.dark); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>32-Math.abs(s+15)*.9,{kind:'ashlar',t:.5}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>30-Math.abs(s-14)*.9,{kind:'ashlar',t:.5}); broken(face('x',TX0+.5),TZ0,TZ1,s=>33,{cols:RB}); broken(face('z',TZ0+.5),TX0,TX1,s=>34,{cols:RB});
  [[face('x',TX1),-16],[face('z',TZ1),13]].forEach(([F,c])=>{ const K=[]; [[c-2.3,.95],[c,1.6],[c+2.3,.95]].forEach(([s,w])=>{ for(let y=8.4;y<25;y+=2.1) F.bb(K,s-w/2,s+w/2,y,y+1.8,.05,.36,shade([28,28,28],.3)); }); mesh(K); }); [[TX1,TZ1,1,1,24],[TX1,TZ0,1,-1,28],[TX0,TZ1,-1,1,25]].forEach(([x,z,i,j,h])=>C.quoins(x,z,BH+1,h,i,j,{h:1.0,l:1.5,q:[156,148,132]}));
  { const g=H.group(12,31.5,-19); g.rotation.set(-.35,0,.3); const P=[]; for(let i=0;i<5;i++) for(let j=0;j<3;j++) if((i+j)%4) P.push([at(GEO(2.5,.5,2.5),-5+i*2.6,0,-1+j*2.6),shade([150,146,136],.2)]); for(let i=0;i<5;i++) P.push([at(GEO(.5,3.2,.5),-5+i*2.6,1.8,4.2),shade([150,142,128],.2)]); P.push([at(GEO(13,.8,.7),0,3.5,4.2),[164,158,146]]); add(H.merge(P),m.any,0,0,0,g); }
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); C.wall(face('x',BX1),BZ0,BZ1,.02,3.6,'refend',{cols:BL}); broken(face('x',BX1),BZ0,BZ1,s=>4.8-Math.abs(s+16)*.2,{cols:BL}); broken(face('z',BZ1),BX0,BX1,s=>4.2,{cols:BL});
  // the lantern and mast lie from the tower foot over the signals wing into the forecourt
  { const n0=H.root.children.length; C.campanile(0,0,0,{r:LR,h:LH,roof:LC,part:'broken'}); const K=[]; H.lattice(K,[0,LH+LC-1,0],[0,LH+LC+7,0],[1,0,0],[0,0,1],.42,[150,154,156],.09); mesh(K); const g=H.group(9.4,2.6,-3.4), kids=H.root.children.slice(n0).filter(o=>o!==g); kids.forEach(o=>g.add(o)); g.rotation.set(1.52,0,.62,'YXZ'); g.scale.setScalar(1.05); bb(L,6.6,12.2,0,1.0,-6.4,-1.2,[90,86,80]); }
  block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); C.brokenwall(face('x',GX1),GZ0,GZ1,s=>s>12&&s<17?5.2:5.8-Math.abs(s-19)*.3,{kind:'refend',holes:[[12.4,16.2,0,4.2]]}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>5.6-Math.abs(s-4)*.2,{kind:'refend'}); broken(face('z',GZ0+.6),GX0,GX1,s=>5.6,{cols:RB}); C.brokenroof({...RF.veh,y:GE-.9,keep:.5,drop:5});
  block(VX1,PX+3,-6.3,6.3,0,.45,m.slab); [[COLS[0],EH-.2],[COLS[1],EH-.2],[COLS[2],4.2]].forEach(([z,h])=>L.push([bg([PX,.4,z],[PX,h,z],.52,.48,12),[196,188,170]])); bb(L,PX-1,PX+1,EH-.2,EH+1.4,COLS[0]-.8,COLS[1]+.9,[172,164,146]); L.push([bg([PX+1.6,.9,COLS[3]],[PX+7.6,.5,COLS[3]+2.4],.5,.5,12),[186,178,160]]);
  L.push([bg([FLX+3,0,FLZ+3.5],[FLX+3,7,FLZ+3.5],.13,.13,8),[200,204,206]],[bg([FLX+3,7,FLZ+3.5],[FLX+7,8.6,FLZ+5.6],.12,.12,8),[200,204,206]]);
  mesh(L); trim(face('x',TX1),-14.6,-12.6,18,.3); C.tilefall(MX1,14,7,11,40,'slate'); C.tilefall(8,20,-8.6,-6,30,'slate'); C.tilefall(14,22,-4,10,20,'slate');
  rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,6,260,{ember:.1}); rubble(RX0,RX1,RZ0,RZ1,3.6,110,{ember:.08}); rubble(BX0,BX1+1,BZ0,BZ1+1,3,110,{ember:.1}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3,90);
},

// low heap of limestone and slate; the tower stump and the fallen lantern still mark the place
destroyed2(H){
  const C=FR(H), {m,block,face,broken,rubble,scorch,mesh,bg,bb}=H, HEAP={cols:[...RB,[168,160,142],[186,178,160],[66,74,86],[58,64,74],[66,60,56]]}, BL=C.burn(C.LIME);
  scorch(MX0,23,MZ0,MZ1);
  broken(face('x',MX0+.6),MZ0,MZ1,s=>3.4-Math.abs(s)*.06,{cols:RB}); broken(face('z',MZ0+.6),MX0,RX1,s=>3.2,{cols:RB}); broken(face('x',TX1),TZ0,TZ1,s=>10-Math.abs(s+16)*.8,{t:.6,cols:RB}); broken(face('z',TZ1),TX0,TX1,s=>9-Math.abs(s-13)*.6,{t:.6,cols:RB}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,6,m.dark);
  C.wall(face('x',MX1),VZ1+2,GZ0,.02,1.6,'refend',{cols:BL}); C.wall(face('z',MZ1),MX0,-13,.02,1.6,'refend',{cols:BL}); C.wall(face('x',BX1),BZ0,-15,.02,1.6,'refend',{cols:BL}); [[MX1-.6,MX1,VZ1+2,GZ0],[MX0,-13,MZ1-.6,MZ1],[BX1-.6,BX1,BZ0,-15]].forEach(q=>block(...q,0,1.5,m.dark));
  rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.6,320,HEAP); rubble(RX0,BX1,RZ0,BZ1,4.2,200,HEAP); rubble(GX0,GX1,GZ0,GZ1,2.4,120,HEAP); rubble(MX1,EX+4.5,EZ0-1,EZ1+1,1.6,40,HEAP); C.cheminee(...CHM[0],0,5.2,{w:3.4,d:1.1,burnt:2});
  { const n0=H.root.children.length; C.campanile(0,0,0,{r:LR,h:LH-.8,roof:LC,part:'broken'}); const g=H.group(9.8,1.7,-3.4); H.root.children.slice(n0).filter(o=>o!==g).forEach(o=>g.add(o)); g.rotation.set(1.58,0,.62,'YXZ'); g.scale.set(1,1,.8); }
  const L=[]; bb(L,7.2,11.6,0,.8,-5.4,-1.4,[84,80,74]); L.push([bg([PX+3,.5,EZ1+.4],[PX+8.6,.5,EZ1+2.6],.5,.5,10),[170,162,146]]); mesh(L); C.tilefall(-22,-8,-20,20,120,'slate',1.4); C.tilefall(-5,12,12,22,50,'slate',1.2); C.tilefall(5,19,-21,-9,40,'slate',1.4);
}});
}
