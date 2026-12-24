// Russian headquarters (ru-hq), 5 × 5 tiles: the same plan as `hq`. Kept: tall command tower with the glazed operations floor,
// four-storey staff wing with a raised pavilion and star, dishes, radome and lattice mast on the signals wing, vehicle wing, forecourt with
// the flag, path, booth and boom.
// Russian: a Stalin-era ministry. Ochre render, white giant pilasters and window surrounds, granite base, malachite sheet-metal roofs,
// a columned portico with the word ШТАБ, and a tower that steps back above the operations floor to a gilded spire and star.
{
// Shared by every state, so nothing shifts between them. Units are metres.
const MX0=-23.4, MX1=-6, MZ0=-22.6, MZ1=22.6, MH=17.6;         // main staff wing
const MF=[0,4.4,8.8,13.2];                                     // its floor levels
const RX0=-6, RX1=8.5, RZ0=-22.6, RZ1=-10, RH=13.2;            // signals wing joining the tower
const GX0=-6, GX1=13, GZ0=11, GZ1=22.6, GH=9.2;                // vehicle wing
const TX0=8.5, TX1=17.5, TZ0=-20.5, TZ1=-11.5, TS=31;          // tower shaft
const BX0=6.5, BX1=20, BZ0=-22.8, BZ1=-9.2, BH=6.2;            // tower plinth
const OX0=6, OX1=20, OZ0=-23, OZ1=-9, OY0=33, OY1=39.6;        // operations floor
const CX=13, CZ=-16, S1=4.9, Y1=45.4, S2=3.2, Y2=49.6, TOP=63; // set-backs above it: centre, half widths, heights, tip of the star
const VZ0=-7, VZ1=7, VX1=-5.1, VH=22;                          // raised central pavilion of the main wing
const EZ0=-5, EZ1=5, EX=-2.2, EH=8.4, PX=1.6;                  // entrance hall and portico column line
const FLX=12, FLZ=1.5;                                         // flag mast in the forecourt
const LX=-3.2, LZ=-13.4, LTOP=36;                              // lattice mast on the signals wing
const COLS=[-5.2,-1.75,1.75,5.2];
// every sheet-metal roof, shared by all states
const roofs=C=>{ const g={cols:C.GREEN}; return {
  main:{x0:MX0,x1:MX1,z0:MZ0,z1:MZ1,y:MH,h:1.9,run:2.0,over:.85,kind:'skirt',snow:'rail',...g},
  pav:{x0:MX0+.6,x1:VX1,z0:VZ0,z1:VZ1,y:VH,h:5.2,over:.95,kind:'hip',ax:'x',...g},
  sig:{x0:RX0,x1:RX1,z0:RZ0,z1:RZ1,y:RH,h:1.5,run:1.5,over:.75,kind:'skirt',snow:'rail',...g},
  veh:{x0:GX0,x1:GX1,z0:GZ0,z1:GZ1,y:GH,h:1.6,run:1.7,over:.85,kind:'skirt',snow:'rail',...g},
  plinth:{x0:BX0,x1:BX1,z0:BZ0,z1:BZ1,y:BH,h:1.5,run:1.6,over:.75,kind:'skirt',...g} }; };
const RB=[[128,112,92],[98,86,74],[150,128,96],[74,68,62],[112,100,86]];   // burnt ochre render

const DK=[52,60,66], LT=[255,226,160], WT=[214,220,222];

registerBuilding({ id:'ru-hq', name:'Russian Headquarters', role:'Commands the base, trains engineers · 5 × 5 tiles', dist:136, ty:20, seed:101,
// the flag in the forecourt flies: ripples run out along the cloth and swell in a gust, then settle back to the built pose.
// The cloth is regenerated from the kit's own flag formula (flag(FLX,FLZ+3.5,15,.4,.8)) with a travelling phase.
anim:{ frames:12, fps:6, run(root,ph){ const g=root.getObjectByName('flag'), e=g&&g.children[0]; if(!e) return;
  const x=FLX,z=FLZ+3.5,h=15,y0=.4,s=.8,nx=10,ny=4,P=[],ix=[], a=2*Math.PI*ph, amp=.32+.55*Math.sin(Math.PI*ph)**2;
  for(let i=0;i<=nx;i++) for(let j=0;j<=ny;j++){ const t=i/nx,w=Math.sin(t*6.5+j*.4-a)*amp*t*s; P.push([x+t*4.2*s+w*.3,y0+h-.4-j*.68*s-t*.4*s,z+w-t*1.4*s]); if(i<nx&&j<ny){ const q=i*(ny+1)+j,b=q+ny+1; ix.push(q,q+1,b+1,q,b+1,b, q,b+1,q+1,q,b,b+1); } }
  const pos=e.geometry.attributes.position; ix.forEach((k,n)=>pos.setXYZ(n,...P[k])); pos.needsUpdate=true; e.geometry.computeVertexNormals(); } },

build(H){
  const C=RU(H), RF=roofs(C), {flip}=C;
  const {THREE,add,m,V,cy,at,bg,bb,bx,shade,pick,face,glaze,posts,hazard,unit,mesh,GEO,block,lattice,dome,dishAt,bigdoor,stairs,flag,YEL,BLU,c8,drum,tufts,barrier}=H;
  const L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };
  // one classical front: granite ground floor, rendered floors above, a window per bay, giant pilasters between every second pair
  const front=(F,s0,s1,top,{lv=MF,skip=[],n,y0=0,pil=1,w=1.6,kind='ochre'}={})=>{ n=n||Math.round((s1-s0)/3.7); const S=C.spread(s0+.4,s1-.4,n), free=(s,y)=>!skip.some(([a,b,c,d])=>s+1>a&&s-1<b&&y+1.6>c&&y-1.4<d), hs=[...skip]; const g=lv[1];
    lv.forEach((y,k)=>{ if(y<y0-.1||y+4>top+.2) return; const P=S.map(s=>[s,y+(k?2.5:2.55)]).filter(([s,Y])=>free(s,Y)), h=k===0?2.0:2.5; C.windows(F,P,w,h,{style:k===0?'plain':k===1?'ped':'class',ny:2,warm:.16}); hs.push(...C.holes(P,w,h)); });
    if(y0<g) { C.rustic(F,s0,s1,.02,g-.1,{holes:hs}); C.stringcourse(F,s0,s1,g+.05,{h:.5,d:.5}); } C.wall(F,s0+.02,s1-.02,Math.max(g,y0)+.1,top-.05,kind,{holes:hs});
    if(pil&&y0<g){ const e=(s1-s0-.8)/n, P=[]; for(let i=0;i<=n;i+=2) P.push(i===0?s0+.42:i>=n?s1-.42:s0+.4+i*e); if(n%2) P.push(s1-.42); C.pilasters(F,P.filter(s=>free(s,g+4)),g+.3,top-.95,{w:.72,d:.34}); }
    C.cornice(F,s0,s1,top-.12,{h:.95,d:.62,bs:1.2,e1:0}); };

  // ---------- main staff wing ----------
  { block(MX0,MX1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1), FZ=face('z',MZ1);
    front(FX,MZ0,VZ0,MH,{n:4}); front(FX,VZ1,MZ1,MH,{n:4}); front(FZ,MX0,MX1,MH,{n:5,skip:[[-16.4,-13,0,4.2]]}); front(flip(face('x',MX0)),MZ0,MZ1,MH,{n:12}); front(flip(face('z',MZ0)),MX0,MX1,MH,{n:5});
    const y=C.seamroof(RF.main).top;
    unit(-18.6,y,-17.2,3.0,1.5,4.2,2); unit(-18.6,y,-11.4,3.0,1.5,4.0,2); unit(-11.4,y,17.4,2.6,1.3,2.8); unit(-18.6,y,17.6,2.6,1.3,2.8);
    dishAt(-11.6,y+.1,-17.0,2.4,-2.0,-.7); dishAt(-11.6,y+.1,-11.4,1.8,-2.2,-.6);
    { const A=[]; for(let i=0;i<4;i++){ const z=10+i*2; A.push([bg([-18.8,y,z],[-18.8,y+4+(i%3)*1.2,z],.06,.04,5),[70,74,76]],[at(GEO(.5,.4,.5),-18.8,y+.2,z),[90,94,96]]); } A.push([bg([-18.8,y+2,10],[-18.8,y+2,16],.05,.05,4),[70,74,76]]); mesh(A); }
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(S,-14.6+j*1.5,-13.4+j*1.5,y,y+.6,9.4+i*1.9,11+i*1.9,shade([96,142,150],.3)); mesh(S,m.pane); }
    C.downpipe(FX,[MZ0+.5,8.0,MZ1-.4],.1,MH-1.1); C.downpipe(FZ,[MX0+.4,MX1-.5],.1,MH-1.1); [-16,-10.5,10.5,16].forEach(z=>lampAt(FX,z,4.0));
    C.doors(FZ,-14.7,1.7,2.9); FZ.bb(L,-16.3,-13.1,3.2,3.45,0,1.4,DK); 
  }

  // ---------- central pavilion: one storey higher, projecting, star over the entrance, its own hipped roof ----------
  { block(MX0+.6,VX1,VZ0,VZ1,0,VH,m.slab); const FX=face('x',VX1), Fa=face('z',VZ1), Fb=flip(face('z',VZ0)), Bk=flip(face('x',MX0+.6)), lv=[...MF,17.6];
    const ent=[EZ0-.6,EZ1+.6,0,EH+3.2], c=0, yc=17.0, emb=[c-3.3,c+3.3,yc-3.4,yc+3.4];
    { const S=[-5.1,5.1], P=C.grid(S,[11.3,15.7]).concat([[-1.7,11.55],[1.7,11.55]]); const hs=[ent,emb,...C.holes(P,1.5,2.35)]; C.rustic(FX,VZ0,VZ1,.02,4.3,{holes:[ent]}); C.windows(FX,P.slice(0,4),1.5,2.35,{ny:2}); C.windows(FX,[[-5.1,19.6],[5.1,19.6]],1.5,1.6,{ny:2}); C.wall(FX,VZ0+.02,VZ1-.02,4.4,VH-.05,'ochre',{holes:[...hs.slice(0,2+4),...C.holes([[-5.1,19.6],[5.1,19.6]],1.5,1.6)]}); }
    C.pilasters(FX,[VZ0+.5,-3.75,3.75,VZ1-.5],4.6,VH-.95,{w:.95,d:.5}); C.cornice(FX,VZ0,VZ1,VH-.12,{h:1.0,d:.75,bs:1.0,e0:1,e1:1});
    [Fa,Fb].forEach(F=>{ const S=C.spread(MX0+1.4,VX1-.8,5),P=S.map(s=>[s,20.0]); C.windows(F,P,1.4,1.5,{ny:2}); C.wall(F,MX0+.62,VX1-.02,MH,VH-.05,'ochre',{holes:C.holes(P,1.4,1.5)}); C.cornice(F,MX0+.6,VX1,VH-.12,{h:.95,d:.62}); F.bb(L,MX1,VX1,0,MH,0,.12,shade(C.OCHRE[0],.1)); }); C.wall(Bk,VZ0,VZ1,MH,VH-.05,'ochre',{});
    // star on a dark stone medallion in a white frame
    { const S=[]; for(let i=0;i<6;i++) for(let j=0;j<6;j++) FX.bb(S,c-2.95+i*.985,c-2+i*.985,yc-2.95+j*.985,yc-2+j*.985,.05,.26,shade([72,58,54],.18)); mesh(S); } [[c-3.35,c+3.35,yc-3.35,yc-2.97],[c-3.35,c+3.35,yc+2.97,yc+3.35],[c-3.35,c-2.97,yc-3.35,yc+3.35],[c+2.97,c+3.35,yc-3.35,yc+3.35]].forEach(a=>FX.bb(L,...a,0,.5,C.WHITE)); C.star(FX,c,yc-.2,2.6,{q:[240,232,212],d:.28});
    C.seamroof(RF.pav); C.dormer(RF.pav,'x+',0,{t:.16,w:2.0,h:1.9,top:'arch'}); C.dormer(RF.pav,'z+',-18,{t:.2,w:1.6,h:1.6,top:'arch'}); C.dormer(RF.pav,'z+',-10.6,{t:.2,w:1.6,h:1.6,top:'arch'});
    C.downpipe(FX,[VZ1-1.2],.1,VH-1.1,{d:.75}); }

  // ---------- entrance hall and portico: four columns, name on the frieze, pediment ----------
  { block(VX1,EX,EZ0-.4,EZ1+.4,0,EH+1,m.slab); const FX=face('x',EX), FZ=face('z',EZ1+.4), P=[[-3.45,.45],[3.45,.45]];
    C.rustic(FX,EZ0-.4,EZ1+.4,.02,EH+.9,{cols:C.PALE,holes:[...C.archholes(P,1.9,6),[-1.5,1.5,0,6.6]],d1:.24}); C.archwins(FX,P,1.9,6,{cols:C.PALE,ring:[C.WHITE],q:C.WHITE,warm:.4,nx:2}); C.archwins(FX,[[0,.45]],2.9,6.1,{cols:C.PALE,ring:[C.WHITE],q:C.WHITE,warm:.6,nx:3}); C.doors(FX,0,2.7,3.7,{y0:.45}); [FZ,flip(face('z',EZ0-.4))].forEach(F=>C.rustic(F,VX1,EX,.02,EH+.9,{cols:C.PALE,d1:.24}));
    const X=PX+.7, Fp=face('x',X), Fs=face('z',5.95); { const K=[]; COLS.forEach(z=>{ const y0=.45,y1=EH-.2,n=4; for(let i=0;i<n;i++) K.push([at(cy(.5-.02*i,.52-.02*i,(y1-y0-1.1)/n-.02,14),PX,y0+.5+(i+.5)*(y1-y0-1.1)/n,z),shade(C.WHITE,.08)]); K.push([at(GEO(1.35,.3,1.35),PX,y0+.15,z),shade(C.STONE,.08)],[at(cy(.6,.66,.24,14),PX,y0+.4,z),C.WHITE],[at(cy(.72,.46,.42,12),PX,y1-.38,z),C.WHITE],[at(GEO(1.4,.26,1.4),PX,y1-.1,z),C.WHITE]); }); mesh(K); }
    { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<6;j++) bb(S,EX+i*1.3+.02,EX+(i+1)*1.3-.02,0,.45,-6.3+j*2.1+.02,-6.3+(j+1)*2.1-.02,shade(C.STONE,.12)); mesh(S); } stairs(face('x',EX+5.2),-3.6,3.6,0,2,.2,.6,C.STONE);
    // entablature: red board with pale letters, cornice, pediment, team strip
    block(EX,X-.1,-5.95,5.95,EH-.2,EH+2.1,m.slab); [Fp,Fs].forEach((F,i)=>{ const a=i?EX:-5.95,b=i?X:5.95; C.stringcourse(F,a,b,EH-.05,{h:.3,d:.2}); C.wall(F,a+.02,b-.02,EH+.1,EH+2.0,'white',{tw:1.2,th:.95}); }); C.hsign(Fp,0,EH+1.05,'ШТАБ',{size:1.35,pad:1.2,bg:[136,38,32]});
    H.trim(Fp,-5.95,5.95,EH+2.3,.5); H.trim(Fs,EX,X,EH+2.3,.5); C.pediment(face('x',X-.1),-5.6,5.6,EH+2.7,2.5,{cols:C.WHITEW,star:.72,back:X-VX1-.3}); 
    C.seamroof({x0:VX1+.1,x1:X-.7,z0:-5.6,z1:5.6,y:EH+2.7,h:2.75,over:.3,kind:'gable',ax:'x',cols:C.GREEN,band:0,snow:0,gable:'render',s:.7}); }

  // ---------- signals wing: three storeys, big dish, radome and the lattice mast on the roof ----------
  { block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); front(face('z',RZ1),RX0,RX1,RH,{lv:MF.slice(0,3),n:4}); front(flip(face('z',RZ0)),RX0,RX1,RH,{lv:MF.slice(0,3),n:4});
    const y=C.seamroof(RF.sig).top; dishAt(1.4,y+.1,-17.0,3.5,-1.9,-.75); { const S=[]; bb(S,-.2,3.0,y,y+1.3,-18.6,-15.4,[150,152,150]); mesh(S); }
    dome(-2.6,y+1.2,-18.6,1.8,{q:[[226,228,226],[214,218,218],[234,236,234]],n:14,rows:4}); add(cy(1.8,1.9,1.2,14),m.steel,-2.6,y+.6,-18.6); [-1,5].forEach(x=>lampAt(face('z',RZ1),x,4.0));
    { const A=[],n=6; for(let i=0;i<n;i++){ const a=y+(LTOP-3-y)*i/n,b=y+(LTOP-3-y)*(i+1)/n; lattice(A,[LX,a,LZ],[LX,b,LZ],[1,0,0],[0,0,1],.62,i%2?[226,222,212]:[190,46,36],.12); } A.push([bg([LX,LTOP-3,LZ],[LX,LTOP,LZ],.13,.07,6),[214,220,222]]); [26.5,31].forEach((h,k)=>{ A.push([bg([LX-2.2+k,h,LZ],[LX+2.2-k,h,LZ],.08,.08,4),[200,204,206]],[bg([LX,h,LZ-2.2+k],[LX,h,LZ+2.2-k],.08,.08,4),[200,204,206]]); [[-2.2+k,0],[2.2-k,0],[0,-2.2+k],[0,2.2-k]].forEach(([a,b])=>A.push([bg([LX+a,h-1.5,LZ+b],[LX+a,h+.4,LZ+b],.06,.06,5),[200,204,206]])); }); bb(A,LX-1.1,LX+1.1,y-.1,y+.35,LZ-1.1,LZ+1.1,[150,150,146]); mesh(A); add(new THREE.SphereGeometry(.28,8,6),m.flame,LX,LTOP+.15,LZ); } }

  // ---------- command tower ----------
  { block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); const BXf=face('x',BX1), BZf=face('z',BZ1), P=[-20.2,-16,-11.8].map(s=>[s,.7]), PZ=[9.2,13.25,17.3].map(s=>[s,.7]);
    [[BXf,BZ0,BZ1,P],[BZf,BX0,BX1,PZ]].forEach(([F,a,b,W])=>{ C.rustic(F,a,b,.02,BH-.6,{holes:C.archholes(W,2.5,4.0)}); C.archwins(F,W,2.5,4.0,{cols:C.GRANITE,ring:[C.WHITE,C.STONE],q:C.WHITE,warm:.35,nx:3,fill:.3,rd:.44}); C.cornice(F,a,b,BH-.1,{h:.8,d:.6}); }); [flip(face('z',BZ0)),flip(face('x',BX0))].forEach((F,i)=>C.rustic(F,i?BZ0:BX0,i?BZ1:BX1,.02,BH,{}));
    C.seamroof(RF.plinth); lampAt(BXf,-13.9,4.9); lampAt(BXf,-18.1,4.9);
    // shaft: white ribs rising the whole height between three window strips
    block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); const SF=[[face('x',TX1),TZ0,TZ1],[face('z',TZ1),TX0,TX1],[flip(face('x',TX0)),TZ0,TZ1],[flip(face('z',TZ0)),TX0,TX1]];
    SF.forEach(([F,a,b],q)=>{ const c=(a+b)/2,y0=BH+1.8,y1=TS-1.2,W=[[c-2.55,1.0],[c,1.7],[c+2.55,1.0]],hs=[]; W.forEach(([s,w],k)=>{ glaze(F,s-w/2,s+w/2,y0,y1,k===1?2:1,11,{warm:.12,fr:0}); hs.push([s-w/2-.08,s+w/2+.08,y0-.1,y1+.1]); const n=5; for(let i=1;i<n;i++) F.bb(L,s-w/2,s+w/2,y0+(y1-y0)*i/n-.5,y0+(y1-y0)*i/n+.5,.05,.3,shade([112,116,108],.12)); }); C.wall(F,a+.02,b-.02,BH+.1,TS+1.9,'ochre',{tw:1.5,holes:hs}); C.pilasters(F,[a+.45,c-1.4,c+1.4,b-.45],BH+1.0,TS+.9,{w:.8,d:.55}); C.stringcourse(F,a,b,BH+1.0,{h:.6,d:.7}); });
    // stepped cornices carry the operations floor
    [[.75,TS+.8,TS+1.3],[1.35,TS+1.3,TS+1.75],[2.0,TS+1.75,OY0]].forEach(([o,a,b])=>block(TX0-o,TX1+o,TZ0-o,TZ1+o,a,b,m.white)); SF.forEach(([F,a,b])=>{ for(let i=0;i<=8;i++){ const s=a+(b-a)*i/8; F.bb(L,s-.2,s+.2,TS+.3,TS+1.75,.6,1.9,shade(C.WHITE,.08)); } });
    // operations floor: two glazed tiers between pale posts, gallery with rail
    block(OX0+.6,OX1-.6,OZ0+.6,OZ1-.6,OY0,OY1,m.black); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.white);
    [face('x',OX1-.6),face('z',OZ1-.6),flip(face('x',OX0+.6)),flip(face('z',OZ0+.6))].forEach((F,k)=>{ const [a,b]=k%2?[OX0+.6,OX1-.6]:[OZ0+.6,OZ1-.6]; glaze(F,a+.1,b-.1,OY0+.5,OY0+3.9,10,2,{warm:.2,fr:0}); glaze(F,a+.6,b-.6,OY0+4.6,OY1-.9,9,1,{warm:.12,fr:0}); for(let i=0;i<6;i++) F.bb(L,a+(b-a)*i/6,a+(b-a)*(i+1)/6-.02,OY0+3.9,OY0+4.6,0,.5,shade(C.OCHRE[1],.1)); [a+.25,a+(b-a)*.25,(a+b)/2,b-(b-a)*.25,b-.25].forEach(s=>F.bb(L,s-.24,s+.24,OY0+.4,OY1-.6,0,.55,shade(C.WHITE,.06))); });
    const y=OY1+.9; block(OX0+.2,OX1-.2,OZ0+.2,OZ1-.2,OY1-.8,y,m.slab); [face('x',OX1-.2),face('z',OZ1-.2),flip(face('x',OX0+.2)),flip(face('z',OZ0+.2))].forEach((F,k)=>{ const [a,b]=k%2?[OX0+.2,OX1-.2]:[OZ0+.2,OZ1-.2]; C.cornice(F,a,b,y,{h:1.5,d:.55,bs:1.0,e0:1,e1:1}); }); H.trim(face('x',OX1+.1),OZ0,OZ1,OY1-.75,.3); H.trim(face('z',OZ1+.1),OX0,OX1,OY1-.75,.3);
    [face('x',OX1-.1),face('z',OZ1-.1),flip(face('x',OX0+.1)),flip(face('z',OZ0+.1))].forEach((F,k)=>{ const [a,b]=k%2?[OX0+.4,OX1-.4]:[OZ0+.4,OZ1-.4]; C.balustrade(F,a,b,y,{h:1.0,step:3.3}); });
    { const O=[]; [[OX1-.75,OZ1-.75],[OX0+.75,OZ1-.75],[OX1-.75,OZ0+.75],[OX0+.75,OZ0+.75]].forEach(([x,z])=>C.obelisk(O,x,y,z,1.35)); const R=[]; [.6,1.1].forEach(h=>{ [[[OX0,OZ1],[OX1,OZ1]],[[OX1,OZ1],[OX1,OZ0]]].forEach(([a,b])=>R.push([bg([a[0],OY0+.4+h,a[1]],[b[0],OY0+.4+h,b[1]],.05,.05,4),WT])); }); for(let i=0;i<=8;i++){ const k=i/8*14; R.push([bg([OX0+k,OY0+.4,OZ1],[OX0+k,OY0+1.5,OZ1],.05,.05,4),WT],[bg([OX1,OY0+.4,OZ0+k],[OX1,OY0+1.5,OZ0+k],.05,.05,4),WT]); } mesh(O); mesh(R); }
    // two set-backs with corner obelisks, then the spire
    [[S1,y,Y1,3,2.9,1.1,.95],[S2,Y1,Y2,2,2.3,1.0,.8]].forEach(([s,a,b,n,wh,ww,ob],q)=>{ block(CX-s,CX+s,CZ-s,CZ+s,a,b,m.slab); [face('x',CX+s),face('z',CZ+s),flip(face('x',CX-s)),flip(face('z',CZ-s))].forEach((F,k)=>{ const c=k%2?CX:CZ,P=C.spread(c-s+.7,c+s-.7,n).map(t=>[t,a+.7]); C.wall(F,c-s,c+s,a,b-.9,'ochre',{tw:1.2,th:1.1,holes:C.archholes(P,ww,wh)}); C.archwins(F,P,ww,wh,{cols:C.OCHRE,ring:[C.WHITE],rw:.3,rd:.24,q:C.WHITE,nx:2,warm:.35}); const e=(2*s-1.4)/n,D=[...Array(n+1)].map((_,i)=>c-s+.7+i*e); C.pilasters(F,D.map((v,i)=>i===0?c-s+.35:i===n?c+s-.35:v),a,b-.85,{w:.5,d:.28}); C.cornice(F,c-s,c+s,b,{h:.8,d:.5,bs:.8,e0:1,e1:1}); }); if(!q) C.seamroof({x0:CX-s,x1:CX+s,z0:CZ-s,z1:CZ+s,y:b+.12,h:.8,run:1.3,over:.45,kind:'skirt',cols:C.GREEN,band:0,s:.5,tw:.8}); const O=[],r=s-.5; if(q===0) [[1,1],[1,-1],[-1,1],[-1,-1]].forEach(([i,j])=>C.obelisk(O,CX+i*(r+.1),b+.35,CZ+j*(r+.1),ob)); if(O.length) mesh(O); });
    { const D=[]; for(let k=0;k<8;k++){ const a=(k+.5)/8*2*Math.PI; D.push([at(new THREE.CylinderGeometry(2.0,2.1,1.9,1,1,true,k/8*2*Math.PI,2*Math.PI/8*.98),CX,Y2+.95,CZ),shade(C.OCHRE[k%4],.08)],[at(GEO(.7,1.1,.12),CX+Math.sin(a)*1.95,Y2+.95,CZ+Math.cos(a)*1.95,0,a,0),[70,112,124]]); } add(cy(1.95,2.0,1.9,8),m.black,CX,Y2+.95,CZ); D.push([at(cy(2.4,2.15,.35,8),CX,Y2+2.0,CZ,0,Math.PI/8,0),C.WHITE]); mesh(D); }
    C.spire(CX,CZ,Y2+2.1,TOP,{r:1.55,rs:1.5});
    { const w=[]; [[9.2,-19.8],[16.8,-19.8]].forEach(([x,z])=>w.push([bg([x,y,z],[x,y+5.6,z],.07,.04,5),[96,102,106]])); mesh(w); }
    // caged ladder up the shaft's sunlit face
    const SX=face('x',TX1); for(let q=BH+2;q<TS;q+=.55) SX.bb(L,-14.95,-14.25,q,q+.09,.5,.62,DK); [-15,-14.24].forEach(s=>SX.bb(L,s,s+.1,BH+1.6,TS+.4,.48,.64,DK)); }

  // ---------- vehicle wing: two bays on the sunlit end, offices above ----------
  { block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); const FX=face('x',GX1), FZ=face('z',GZ1);
    bigdoor(FX,12.4,16.2,4.4,[116,136,118]); { const a=17.4,b=21.2,h=4.4; FX.bx(a,b,.05,h,-.6,.05,m.black); FX.bx(a,b,h-.9,h,0,.3,m.dark); hazard(FX,a-.6,a,0,h+.1,0,.6,1); hazard(FX,b,b+.6,0,h+.1,0,.6,1); FX.bx(a-.9,b+.9,h,h+.65,0,.95,m.steel); bx(GX1-6,GX1-.2,.05,.2,a+.2,b-.2,m.inC); }
    H.truck(GX1+1.6,19.3,0,[92,104,64],'tarp'); { const P=C.spread(GZ0+.6,GZ1-.6,3).map(s=>[s,6.9]); C.windows(FX,P,1.5,2.1,{ny:2}); C.wall(FX,GZ0+.02,GZ1-.02,5.0,GH-.05,'ochre',{holes:C.holes(P,1.5,2.1)}); C.rustic(FX,GZ0,GZ1,.02,5,{holes:[[11.7,21.9,0,5.2]]}); C.pilasters(FX,[GZ0+.4,GZ1-.4],5.1,GH-.8,{w:.7,d:.34}); C.cornice(FX,GZ0,GZ1,GH-.12,{h:.8,d:.62}); }
    front(FZ,GX0,GX1,GH,{lv:[0,4.6],n:5}); front(flip(face('z',GZ0)),GX0,GX1,GH,{lv:[0,4.6],n:5}); const y=C.seamroof(RF.veh).top;
    unit(-.6,y,16.8,2.6,1.3,3.0,2); unit(5.4,y,16.8,2.6,1.3,3.0,2); C.downpipe(FX,[GZ1-.3],.1,GH-1); lampAt(FZ,9.4,4.1); lampAt(FZ,-1.2,4.1);
    { const S=[]; for(let i=0;i<3;i++) for(let j=0;j<4;j++) bb(S,GX1+i*1.4+.03,GX1+(i+1)*1.4-.03,0,.12,12+j*2.5+.03,12+(j+1)*2.5-.03,shade([150,150,146],.2)); mesh(S); } }

  // ---------- forecourt: path, flag mast, gate booth and boom ----------
  { const S=[]; for(let i=0;i<11;i++) for(let j=0;j<2;j++) bb(S,EX+6.4+i*1.5+.03,EX+6.4+(i+1)*1.5-.03,0,.1,-2.2+j*2.2+.03,-2.2+(j+1)*2.2-.03,shade([176,170,158],.16));
    [[-8.4,-3.2],[3.4,9.4]].forEach(([a,b])=>{ bb(S,EX+7,22.4,0,.3,a,a+.25,[186,182,172]); bb(S,EX+7,22.4,0,.3,b-.25,b,[186,182,172]); });
    for(let x=EX+7.6;x<20;x+=3) [-2.6,2.6].forEach(z=>{ c8(S,x,0,z,.16,.9,[60,64,66]); c8(S,x,.85,z,.2,.1,[230,180,60]); });
    bb(S,FLX-1.1,FLX+1.1,0,.4,FLZ+2.4,FLZ+4.6,C.GRANITE[2]); bb(S,FLX-1.4,FLX+1.4,0,.2,FLZ+2.1,FLZ+4.9,C.GRANITE[1]); mesh(S); flag(FLX,FLZ+3.5,15,.4,.8); { const r=H.root, cloth=r.children[r.children.length-1], g=H.group(0,0,0); g.name='flag'; g.add(cloth); }
    C.gatehouse(face('x',22.6),-5.2,2.9,2.9,2.9,{boomlen:5.6,side:1}); [[22.4,6.4],[22.4,9.4]].forEach(([a,b])=>barrier(a,b,0)); }

  // ---------- fuel drums by the tower ----------
  { const P=[]; drum(P,22.4,-8.6,[86,112,66]); drum(P,21.2,-8.4,BLU); mesh(P); }
  mesh(L); mesh(Q,m.sign);
  tufts([[-23.4,23.4],[23,23],[23.4,-22.8],[-6.6,-23.2],[6.5,10.4]]);
},

// 1: slabs, granite base courses starting, the tower's core, first wing columns, steel and stone on site
build1(H){
  const C=RU(H), {m,block,face,skin,CONC,siteboard,steelframe,mesh,bb,shade,pick,PRIMER,YEL}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(MX1,PX+1.2,-6.3,6.3,0,.4,m.slab);
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,8.4,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,8.4,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,8.4,conc);
  { const L=[]; bb(L,TX0+.6,TX1-.6,8.4,9.2,TZ0+.6,TZ1-.6,[222,160,38]); for(let i=0;i<4;i++) bb(L,TX0+.6+i*2.3,TX0+.75+i*2.3,8.4,9.2,TZ1-.7,TZ1-.5,[60,60,60]); mesh(L); }
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,MH,{nx:4,nz:8,floors:4,upto:.32}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GH,{nx:4,nz:2,floors:2,upto:.4});
  C.rustic(face('x',BX1),BZ0,BZ1,.02,2.4,{}); C.rustic(face('z',BZ1),BX0,BX1,.02,1.6,{}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,1.6,m.slab); C.rustic(face('z',MZ1),MX0,MX1,.02,1.6,{}); block(MX0+.3,MX1-.3,MZ1-.7,MZ1,.4,1.6,m.slab); C.rustic(face('x',GX1),GZ0,GZ1,.02,.9,{});
  const L=[]; for(let i=0;i<8;i++) bb(L,3.6,11,.1+(i>>1)*.4,.45+(i>>1)*.4,-4+(i%2)*.6,-3.55+(i%2)*.6,shade(PRIMER[0],.3)); for(let k=0;k<3;k++) for(let i=0;i<3;i++) for(let j=0;j<2;j++) bb(L,6+i*1.5,7.3+i*1.5,.1+k*.62,.66+k*.62,3+j*1.3,4.15+j*1.3,shade(pick(C.GRANITE),.12));
  [[MX1-.2,MZ1-.2],[RX1,RZ1],[GX1,GZ0]].forEach(([x,z])=>bb(L,x-.12,x+.12,.5,1.9,z-.12,z+.12,YEL)); mesh(L); siteboard(20.6,2,0);
},

// 2: tower core up with its climbing form, every wing framed, bare rafters of the roofs, crane over the forecourt, granite base laid
build2(H){
  const C=RU(H), RF=roofs(C), {m,block,face,skin,CONC,siteboard,steelframe,scaffold,mesh,bb,bg,shade,lattice,add,cy}=H, conc={tw:2.3,th:1.5,cols:CONC,mt:m.any};
  block(MX0,MX1,MZ0,MZ1,0,.5,m.slab); block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); block(MX1,PX+1.2,-6.3,6.3,0,.45,m.slab);
  // tower core to near full height, yellow climbing formwork on top
  block(TX0+1,TX1-1,TZ0+1,TZ1-1,.5,29,m.slab); skin(face('x',TX1-1),TZ0+1.05,TZ1-1.05,.5,29,conc); skin(face('z',TZ1-1),TX0+1.05,TX1-1.05,.5,29,conc);
  { const L=[]; bb(L,TX0+.4,TX1-.4,29,32.2,TZ0+.4,TZ1-.4,[222,160,38]); bb(L,TX0+.2,TX1-.2,28.6,29,TZ0+.2,TZ1-.2,[60,64,66]); for(let i=0;i<5;i++) [TZ0+.3,TZ1-.3].forEach(z=>bb(L,TX0+.4+i*1.95,TX0+.6+i*1.95,29,32.4,z-.12,z+.12,[60,60,60])); mesh(L); }
  steelframe(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,MH,{nx:4,nz:8,floors:4}); steelframe(MX0+1,VX1-.3,VZ0+.2,VZ1-.2,VH,{nx:4,nz:2,floors:5,brace:0}); steelframe(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,RH,{nx:3,nz:3,floors:3}); steelframe(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,GH,{nx:4,nz:2,floors:2}); steelframe(BX0+.3,BX1-.3,BZ0+.3,BZ1-.3,BH,{nx:3,nz:3,floors:1});
  MF.slice(1).forEach(y=>block(MX0+.4,MX1-.4,MZ0+.4,MZ1-.4,y-.3,y,m.deck)); block(RX0+.3,RX1-.3,RZ0+.3,RZ1-.3,4.1,4.4,m.deck);
  // granite base and the first rendered bays
  C.rustic(face('x',MX1),MZ0,MZ1,.02,4.3,{holes:[[EZ0-.6,EZ1+.6,0,4.4]]}); C.rustic(face('z',MZ1),MX0,MX1,.02,4.3,{}); C.rustic(face('z',RZ1),RX0,RX1,.02,2.4,{}); C.rustic(face('x',BX1),BZ0,BZ1,.02,3.2,{}); C.rustic(face('z',BZ1),BX0,BX1,.02,3.2,{}); block(BX0+.3,BX1-.05,BZ0+.3,BZ1-.05,.4,2.6,m.slab); block(MX0+.5,MX1-.05,MZ1-.5,MZ1-.05,.4,4.3,m.slab); block(MX1-.5,MX1-.05,VZ1,MZ1-.05,.4,4.3,m.slab);
  // roofs as bare timber: the pavilion already part boarded and sheeted, eaves over the wings
  C.roofframe({...RF.pav,part:.36}); C.roofframe({...RF.main,deck:0,wood:0}); C.roofframe({...RF.sig,deck:0,wood:0}); C.roofframe({...RF.veh,deck:0,wood:0});
  { const L=[]; COLS.forEach((z,i)=>{ const h=[3.2,6.2,8.2,4.4][i]; L.push([H.at(cy(.5,.52,h,14),PX,.45+h/2,z),shade(C.WHITE,.08)]); }); mesh(L); }
  scaffold(face('z',GZ1),GX0+.3,GX1-.3,GH-1);
  // tower crane standing in the forecourt corner
  { const K=[],X=4.5,Z=-6.9,top=40; lattice(K,[X,0,Z],[X,top,Z],[1,0,0],[0,0,1],.8,[222,160,38],.13); lattice(K,[X-5,top+1,Z],[X+15,top+1,Z],[0,1,0],[0,0,1],.6,[222,160,38],.11); bb(K,X-1.5,X+1.5,0,.7,Z-1.5,Z+1.5,[140,138,130]); bb(K,X-5.6,X-3.4,top-.6,top+1.6,Z-1,Z+1,[176,174,166]); bb(K,X+.6,X+2,top-1.6,top+.2,Z-1.6,Z-.4,[222,160,38]);
    const hx=X+13; K.push([bg([hx,top+.4,Z],[hx,20,Z],.06,.06,4),[40,40,40]]); for(let k=0;k<4;k++) bb(K,hx-2.2,hx+2.2,18.6+k*.35,18.9+k*.35,Z-.5,Z+.5,shade([168,84,52],.2)); mesh(K); add(cy(.25,.25,.4,8),m.team,X,top+2.1,Z); add(cy(.12,.12,.6,6),m.steel,X,top+1.6,Z); }
  siteboard(20.6,2,0);
},

// 3: wings rendered and roofed but the forecourt face still behind scaffold, half the pavilion roof open, operations floor framed, the spire a bare skeleton
build3(H){
  const C=RU(H), RF=roofs(C), {m,block,face,siteboard,steelframe,scaffold,glaze,mesh,bb,shade,pick,add,cy,at}=H;
  const front=(F,s0,s1,lv,top,n,o={})=>{ const P=C.grid(C.spread(s0+.4,s1-.4,n),lv.map((y,k)=>y+(k?2.55:2.5))), hs=C.holes(P,1.6,2.4); C.windows(F,P,1.6,2.4,{style:'plain',ny:2,warm:.04}); C.rustic(F,s0,s1,.02,lv[1]-.1,{holes:[...hs,...(o.holes||[])]}); C.wall(F,s0+.02,s1-.02,lv[1]+.1,top-.05,'ochre',{holes:[...hs,...(o.holes||[])]}); if(o.pil!==0) C.cornice(F,s0,s1,top-.12,{h:.95,d:.62}); };
  // main wing: closed at the back, one half of the forecourt face still brickwork behind scaffold
  block(MX0,MX1-.1,MZ0,MZ1,0,MH,m.slab); const FX=face('x',MX1),FZ=face('z',MZ1); front(FZ,MX0,MX1,MF,MH,5); front(FX,MZ0,VZ0,MF,MH,4); C.pilasters(FZ,[MX0+.42,-14.7,MX1-.42],4.7,MH-.95,{w:.72,d:.34});
  { const P=C.grid(C.spread(VZ1+.4,MZ1-.4,4),MF.map(y=>y+2.55)),h=C.holes(P,1.6,2.4); C.brick(FX,VZ1,MZ1,4.4,MH-.1,{len:1.5,h:.55,holes:h}); C.rustic(FX,VZ1,MZ1,.02,4.3,{holes:h}); const K=[]; P.forEach(([s,y])=>FX.bb(K,s-.8,s+.8,y-1.2,y+1.2,0,.06,[18,18,18])); mesh(K); } scaffold(FX,VZ1,GZ0-.3,MH-1); scaffold(face('x',MX1),GZ0+.4,MZ1-.4,MH-1);
  C.seamroof(RF.main);
  // pavilion: walls up, medallion empty, roof boarded and half sheeted
  block(MX0+.6,VX1,VZ0,VZ1,0,VH,m.slab); { const F=face('x',VX1),emb=[-3.3,3.3,13.6,20.4],ent=[EZ0-.6,EZ1+.6,0,EH+2]; const P=C.grid([-5.1,5.1],[11.3,15.7]); C.rustic(F,VZ0,VZ1,.02,4.3,{holes:[ent]}); C.wall(F,VZ0+.02,VZ1-.02,4.4,VH-.05,'ochre',{holes:[emb,ent,...C.holes(P,1.5,2.35)]}); C.windows(F,P,1.5,2.35,{style:'plain',ny:2,warm:.04}); F.bx(-3.3,3.3,13.6,20.4,-.1,.05,m.black); F.bx(...ent,-.1,.05,m.black); C.cornice(F,VZ0,VZ1,VH-.12,{h:1,d:.75}); C.wall(face('z',VZ1),MX0+.62,VX1,MH,VH-.05,'ochre',{}); }
  C.roofframe({...RF.pav,part:.6});
  // portico: columns and beam, no pediment
  block(VX1,PX+3,-6.3,6.3,0,.45,m.slab); { const K=[]; COLS.forEach(z=>{ for(let i=0;i<4;i++) K.push([at(cy(.5,.52,EH/4-.17,14),PX,.45+(i+.5)*(EH-.65)/4,z),shade(C.WHITE,.08)]); }); mesh(K); } block(EX,PX+.6,-5.95,5.95,EH-.2,EH+2,m.slab); C.wall(face('x',PX+.6),-5.9,5.9,EH-.1,EH+1.95,'white',{tw:1.2,th:1}); C.roofframe({x0:VX1+.1,x1:PX,z0:-5.6,z1:5.6,y:EH+2.1,h:2.75,over:.3,kind:'gable',ax:'x'});
  // signals wing closed; roof bare of gear
  block(RX0,RX1,RZ0,RZ1,0,RH,m.slab); front(face('z',RZ1),RX0,RX1,MF.slice(0,3),RH,4); C.seamroof(RF.sig);
  // vehicle wing done but doors not yet fitted
  block(GX0,GX1,GZ0,GZ1,0,GH,m.slab); { const F=face('x',GX1),P=C.spread(GZ0+.6,GZ1-.6,3).map(s=>[s,6.9]),D=[[12.4,16.2,0,4.5],[17.4,21.2,0,4.5]]; C.windows(F,P,1.5,2.1,{style:'plain',ny:2,warm:.04}); C.wall(F,GZ0+.02,GZ1-.02,5,GH-.05,'ochre',{holes:C.holes(P,1.5,2.1)}); C.rustic(F,GZ0,GZ1,.02,5,{holes:D}); D.forEach(([a,b,,h])=>F.bx(a,b,.05,h,-.1,.05,m.black)); } front(face('z',GZ1),GX0,GX1,[0,4.6],GH,5); C.seamroof(RF.veh);
  // tower: shaft rendered, operations floor slab and posts, no glass, set-backs and spire framed
  block(BX0,BX1,BZ0,BZ1,0,BH,m.slab); C.rustic(face('x',BX1),BZ0,BZ1,.02,BH-.6,{}); C.rustic(face('z',BZ1),BX0,BX1,.02,BH-.6,{}); C.seamroof(RF.plinth);
  block(TX0,TX1,TZ0,TZ1,BH,TS+2,m.slab); [face('x',TX1),face('z',TZ1)].forEach((F,k)=>{ const [a,b]=k?[TX0,TX1]:[TZ0,TZ1],c=(a+b)/2; C.wall(F,a+.02,b-.02,BH+.1,TS+1.9,'ochre',{holes:[[c-.9,c+.9,BH+1.8,TS-1.2]]}); glaze(F,c-.8,c+.8,BH+1.8,TS-1.2,2,11,{warm:.05,fr:0}); C.pilasters(F,[a+.45,c-1.4,c+1.4,b-.45],BH+1,TS+.9,{w:.8,d:.55}); });
  [[.75,TS+.8,TS+1.3],[1.35,TS+1.3,TS+1.75],[2.0,TS+1.75,OY0]].forEach(([o,a,b])=>block(TX0-o,TX1+o,TZ0-o,TZ1+o,a,b,m.white)); block(OX0,OX1,OZ0,OZ1,OY0-.2,OY0+.4,m.slab);
  { const L=[],W=()=>shade(pick(C.WHITEW),.1),P=()=>shade([168,84,52],.2); for(let i=0;i<5;i++) for(let j=0;j<5;j++){ if(i%4&&j%4) continue; const x=OX0+.8+i*3.1,z=OZ0+.8+j*3.1; bb(L,x-.25,x+.25,OY0+.4,OY1,z-.25,z+.25,W()); } for(let i=0;i<6;i++) for(let j=0;j<6;j++) bb(L,OX0+i*14/6+.03,OX0+(i+1)*14/6-.03,OY1-.4,OY1+.2,OZ0+j*14/6+.03,OZ0+(j+1)*14/6-.03,shade([150,148,142],.12));
    [[S1,OY1+.2,Y1],[S2,Y1,Y2]].forEach(([s,a,b])=>{ for(let i=0;i<4;i++) for(let j=0;j<4;j++){ if(i%3&&j%3) continue; const x=CX-s+.2+i*(2*s-.4)/3,z=CZ-s+.2+j*(2*s-.4)/3; bb(L,x-.17,x+.17,a,b,z-.17,z+.17,P()); } [CX-s+.2,CX+s-.2].forEach(x=>bb(L,x-.17,x+.17,b-.4,b,CZ-s,CZ+s,P())); [CZ-s+.2,CZ+s-.2].forEach(z=>bb(L,CX-s,CX+s,b-.4,b,z-.17,z+.17,P())); }); for(let i=0;i<5;i++) bb(L,CX-S2,CX+S2,Y2-.1,Y2+.1,CZ-S2+i*S2*.4,CZ-S2+(i+.95)*S2*.4,shade([150,148,142],.12)); mesh(L); }
  C.spire(CX,CZ,Y2,TOP-3,{r:1.9,part:'frame'});
  siteboard(20.6,2,0);
},

// hit: wing roofs burnt to the rafters, walls torn, the tower snapped below the operations floor, the gilded spire lying across the signals wing
destroyed1(H){
  const C=RU(H), RF=roofs(C), {m,block,face,broken,rubble,scorch,mesh,bb,bg,at,cy,GEO,shade,pick,trim,add}=H;
  scorch(MX0,23,MZ0,MZ1);
  const hx=s=>s>EZ0&&s<EZ1?3:s<0?14.5-Math.abs(s+13)*.4:16-Math.abs(s-15)*.4, hz=s=>15.5-Math.abs(s+15)*.4;
  // staff wing: ragged burnt render over a granite base, black window holes, floors showing
  C.brokenwall(face('x',MX1),MZ0,MZ1,hx,{kind:'ochre',t:.6}); C.brokenwall(face('z',MZ1),MX0,MX1,hz,{kind:'ochre',t:.6}); C.rustic(face('x',MX1),VZ1,MZ1,.02,4,{cols:C.burn(C.GRANITE)}); C.rustic(face('x',MX1),MZ0,VZ0,.02,4,{cols:C.burn(C.GRANITE)}); C.rustic(face('z',MZ1),MX0,MX1,.02,4,{cols:C.burn(C.GRANITE)});
  { const R=[],W=[]; const rib=(F,a,b,n,hf)=>{ const S=C.spread(a+.4,b-.4,n); S.forEach(s=>MF.forEach((y,k)=>{ if(hf(s)<y+4.4) return; F.bb(R,s-.8,s+.8,y+1.3,y+3.7,.06,k?.36:.42,shade([30,27,25],.3)); [-1,1].forEach(e=>F.bb(W,s+e*.95-.14,s+e*.95+.14,y+1.3,y+3.8,.1,.46,shade([150,142,130],.25))); F.bb(W,s-1.2,s+1.2,y+3.75,y+4.0,.1,.5,shade([150,142,130],.25)); })); }; rib(face('x',MX1),MZ0,VZ0,4,hx); rib(face('x',MX1),VZ1,MZ1,4,hx); rib(face('z',MZ1),MX0,MX1,5,hz); mesh(R); mesh(W); }
  C.pilasters(face('z',MZ1),[MX0+.5,-14.7],4.3,11.6,{w:.72,d:.36,q:[168,160,146],cap:0}); C.pilasters(face('x',MX1),[MZ1-.5,11.4],4.3,10.8,{w:.72,d:.36,q:[168,160,146],cap:0});
  broken(face('x',MX0+.6),MZ0,MZ1,s=>16.6-Math.abs(s)*.1,{cols:RB}); broken(face('z',MZ0+.6),MX0,MX1,s=>16.4,{cols:RB});
  const L=[]; [4.4,8.8].forEach((y,k)=>{ for(let i=0;i<4;i++) for(let j=0;j<10;j++){ if((i*3+j*7+k)%5===0||j>8-k*3) continue; L.push([at(GEO(4,.35,4.4),MX0+2.6+i*4.1,y-.2+H.J(.5),MZ0+2.6+j*4.4,H.J(.12),0,H.J(.12)),shade([96,92,88],.25)]); } });
  C.brokenroof({...RF.main,y:MH-1.5,keep:.5}); 
  // pavilion: front wall with the medallion frame half gone, hip roof down to its rafters
  C.brokenwall(face('x',VX1),VZ0,VZ1,s=>s<-1?19.5:s<3?12.5:17.5,{kind:'ochre',t:.6}); C.brokenwall(face('z',VZ1),MX0+.6,VX1,s=>19.6-Math.abs(s+15)*.3,{kind:'ochre',t:.5}); broken(face('x',MX0+1.2),VZ0,VZ1,s=>20.5,{cols:RB}); C.brokenroof({...RF.pav,y:VH-1.6,keep:.42,drop:5});
  // signals wing gutted, eaves hanging
  block(RX0,RX1,RZ0,RZ1,0,.5,m.slab); C.brokenwall(face('z',RZ1),RX0,RX1,s=>11-Math.abs(s-1)*.5,{kind:'ochre'}); broken(face('z',RZ0+.6),RX0,RX1,s=>12.4,{cols:RB}); broken(face('x',RX0+.6),RZ0,RZ1,s=>11,{cols:RB}); C.brokenroof({...RF.sig,y:RH-1,keep:.45,drop:4});
  // tower: shaft standing to about 30 m with its white ribs, a piece of the operations floor hanging off the back
  block(TX0,TX1,TZ0,TZ1,0,26,m.dark); C.brokenwall(face('x',TX1),TZ0,TZ1,s=>32-Math.abs(s+15)*.9,{kind:'ochre',t:.5}); C.brokenwall(face('z',TZ1),TX0,TX1,s=>30-Math.abs(s-14)*.9,{kind:'ochre',t:.5}); broken(face('x',TX0+.5),TZ0,TZ1,s=>33,{cols:RB}); broken(face('z',TZ0+.5),TX0,TX1,s=>34,{cols:RB});
  [[face('x',TX1),-16],[face('z',TZ1),13]].forEach(([F,c])=>{ const K=[]; [[c-2.55,1],[c,1.7],[c+2.55,1]].forEach(([s,w])=>{ for(let y=8;y<25;y+=2.1) F.bb(K,s-w/2,s+w/2,y,y+1.8,.05,.36,shade([28,28,28],.3)); }); mesh(K); C.pilasters(F,[c-4,c-1.4],BH+1,27,{w:.8,d:.5,q:[172,164,150],cap:0,base:0}); C.pilasters(F,[c+1.4,c+4],BH+1,23,{w:.8,d:.5,q:[160,152,138],cap:0,base:0}); });
  { const g=H.group(12,31.5,-19); g.rotation.set(-.35,0,.3); const P=[]; for(let i=0;i<5;i++) for(let j=0;j<3;j++) if((i+j)%4) P.push([at(GEO(2.5,.5,2.5),-5+i*2.6,0,-1+j*2.6),shade([150,146,136],.2)]); for(let i=0;i<5;i++) P.push([at(GEO(.4,3.2,.4),-5+i*2.6,1.8,4.2),shade([150,142,128],.2)]); P.push([at(GEO(13,.8,.7),0,3.5,4.2),[164,158,146]]); add(H.merge(P),m.any,0,0,0,g); }
  block(BX0,BX1,BZ0,BZ1,0,.5,m.slab); C.rustic(face('x',BX1),BZ0,BZ1,.02,3.6,{cols:C.burn(C.GRANITE)}); broken(face('x',BX1),BZ0,BZ1,s=>4.8-Math.abs(s+16)*.2,{cols:C.burn(C.GRANITE)}); broken(face('z',BZ1),BX0,BX1,s=>4.2,{cols:C.burn(C.GRANITE)}); C.brokenroof({...RF.plinth,y:BH-1.4,keep:.35,drop:4});
  // the spire: gilded needle lying from the tower foot over the signals wing into the forecourt, star and all
  { const G=[],A=[15.4,22,-9.6],B=[5.2,1.2,7.6],n=13,p=t=>A.map((v,i)=>v+(B[i]-v)*t); for(let i=0;i<n;i++){ const r=t=>1.2*Math.pow(1-t,1.25)+.1; G.push([bg(p(i/n),p((i+.94)/n),r(i/n),r((i+1)/n),8),shade(pick(i%3===2||i<2?C.burn(C.GILT).slice(0,4):C.GILT).map(v=>v*.68),.3)]); } [.3,.62].forEach(t=>G.push([bg(p(t),p(t+.02),1.35*(1-t)+.05,1.35*(1-t)+.05,8),C.K(C.GILT[1],.6)])); mesh(G); C.star3(4.9,2.0,8.4,1.4,{q:[196,152,70],turn:1.1}); }
  // vehicle wing: burnt, one door frame still standing
  block(GX0,GX1,GZ0,GZ1,0,.5,m.slab); C.brokenwall(face('x',GX1),GZ0,GZ1,s=>s>12&&s<17?5.2:7.6-Math.abs(s-19)*.4,{kind:'ochre'}); C.brokenwall(face('z',GZ1),GX0,GX1,s=>7.2-Math.abs(s-4)*.3,{kind:'ochre'}); C.rustic(face('z',GZ1),GX0,GX1,.02,3.2,{cols:C.burn(C.GRANITE)}); broken(face('z',GZ0+.6),GX0,GX1,s=>7.8,{cols:RB}); C.brokenroof({...RF.veh,y:GH-1.2,keep:.4,drop:5});
  // portico: two columns standing with a piece of the beam, the others down
  block(VX1,PX+3,-6.3,6.3,0,.45,m.slab); [[COLS[0],EH-.2],[COLS[1],EH-.2],[COLS[2],4.6]].forEach(([z,h])=>L.push([bg([PX,.4,z],[PX,h,z],.52,.48,12),[206,198,184]])); bb(L,PX-1,PX+1,EH-.2,EH+1.4,COLS[0]-.8,COLS[1]+.9,[176,166,150]); L.push([bg([PX+1.6,.9,COLS[3]],[PX+7.6,.5,COLS[3]+2.4],.5,.5,12),[196,188,174]]);
  L.push([bg([FLX,0,FLZ+3.5],[FLX,7,FLZ+3.5],.13,.13,8),[200,204,206]],[bg([FLX,7,FLZ+3.5],[FLX+5,8.6,FLZ+5.6],.12,.12,8),[200,204,206]]);
  mesh(L); trim(face('x',TX1),-14.6,-12.6,18,.3); C.sheetfall(MX1,14,7,11,16,C.GREEN); C.sheetfall(8,20,-8.6,-4,14,C.GREEN);
  rubble(MX0+.5,MX1-.5,MZ0+.5,MZ1-.5,6,260,{ember:.1}); rubble(RX0,RX1,RZ0,RZ1,3.6,110,{ember:.08}); rubble(BX0,BX1+1,BZ0,BZ1+1,3,110,{ember:.1}); rubble(GX0+.4,GX1-.4,GZ0+.4,GZ1-.4,3,90);
},

// low heap of render, granite and green sheets; the tower stump and the gilded spire still mark the place
destroyed2(H){
  const C=RU(H), {m,block,face,broken,rubble,scorch,mesh,bg,shade,pick}=H, HEAP={cols:[...RB,[160,150,134],[190,182,168],[56,78,68],[66,60,56]]}, BG=C.burn(C.GRANITE);
  scorch(MX0,23,MZ0,MZ1);
  broken(face('x',MX0+.6),MZ0,MZ1,s=>3.4-Math.abs(s)*.06,{cols:RB}); broken(face('z',MZ0+.6),MX0,RX1,s=>3.2,{cols:RB}); broken(face('x',TX1),TZ0,TZ1,s=>10-Math.abs(s+16)*.8,{t:.6,cols:RB}); broken(face('z',TZ1),TX0,TX1,s=>9-Math.abs(s-13)*.6,{t:.6,cols:RB}); block(TX0+.5,TX1-.5,TZ0+.5,TZ1-.5,0,6,m.dark);
  C.rustic(face('x',MX1),VZ1+2,GZ0,.02,1.6,{cols:BG}); C.rustic(face('z',MZ1),MX0,-13,.02,1.6,{cols:BG}); C.rustic(face('x',BX1),BZ0,-15,.02,1.6,{cols:BG}); [[MX1-.6,MX1,VZ1+2,GZ0],[MX0,-13,MZ1-.6,MZ1],[BX1-.6,BX1,BZ0,-15]].forEach(q=>block(...q,0,1.5,m.dark));
  rubble(MX0+.3,MX1-.3,MZ0+.3,MZ1-.3,3.6,320,HEAP); rubble(RX0,BX1,RZ0,BZ1,4.2,200,HEAP); rubble(GX0,GX1,GZ0,GZ1,2.4,120,HEAP); rubble(MX1,EX+4.5,EZ0-1,EZ1+1,1.6,40,HEAP);
  { const G=[],P=[[12.6,1.5,-7.4],[5,1.5,1.4],[1.4,1.1,8.6]],n=10; for(let i=0;i<n;i++){ const t=i/n,f=t=>{ const k=t*2,a=k<1?P[0]:P[1],b=k<1?P[1]:P[2],u=k<1?k:k-1; return a.map((v,i)=>v+(b[i]-v)*u); },r=t=>1.15*(1-t)+.12; G.push([bg(f(t),f(Math.min(.999,t+.096)),r(t),r(t+.1),8),shade(pick(C.GILT).map(v=>v*(i%3===2?.45:.72)),.25)]); } mesh(G); C.star3(1.0,1.55,9.4,1.3,{q:[178,138,64],turn:1.0}); }
  const L=[]; L.push([bg([PX+3,.5,EZ1+.4],[PX+8.6,.5,EZ1+2.6],.5,.5,10),[170,162,150]]); mesh(L); C.sheetfall(-22,-8,-20,20,60,C.GREEN,1.4); C.sheetfall(-5,12,12,22,26,C.GREEN,1.2); C.sheetfall(5,19,-21,-9,20,C.GREEN,1.4);
}});
}
