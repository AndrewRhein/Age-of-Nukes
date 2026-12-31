// Victorian villa (gb-home-victorian), 2 × 2 tiles, finished building only: the same plan as `home-victorian`. Kept: steep front gable on the sunlit side, cross gable with a bay
// window on the shaded side, the round corner turret with its tall cone, the porch wrapped round the corner, the tall chimney, the kitchen behind.
// British: a seaside villa in banded red brick with white stone, coped gables, slate with a terracotta ridge, two-storey canted bay, porch in dark green iron and glass.
{
const X0=-6, X1=6, Z0=-5, Z1=5, PL=1, E=9.9, AR=6.3;                                   // main block, plinth, eaves, rise (ridge along x)
const BX0=-5.2, BX1=1.8, BZ1=9.6, BR=4.7, BC=-1.7;                                      // cross wing
const TX=5.6, TZ=-5, TR=2.4, TE=13.2, TT=21.2;                                           // turret: middle, radius, wall top, tip of the cone
const PX=8.75, PZ0=-2.5, PZ1=9.7, PE=4.7, PR=1.3, KX0=-9.3;                                // porch: edges, eave, rise; back of the kitchen
const Y1=3.4, Y2=7.4, BK={len:.78,h:.31,gap:.04,d1:.11}, BANDS=[2.1,5.45,8.9];
registerBuilding({ id:'gb-home-victorian', name:'Victorian Villa', role:'Red-brick seaside villa with a corner turret and glass porch · 2 × 2 tiles', dist:54, ty:7.6, seed:92,
build(H){
  const C=GB(H), {flip}=C, {THREE,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,PI}=H, L=[], G=[];
  const brick=(F,a,b,y1,P,o={})=>{ C.sash(F,P,1.25,2.5,{head:'seg',nx:2,warm:.1,k:.9}); C.wall(F,a,b,0,PL,'portland',{len:.9,h:.48,holes:o.hs||[]}); C.wall(F,a,b,PL,y1,'red',{...BK,bands:BANDS,holes:[...C.holes(P,1.25,2.5),...(o.hs||[])]}); };
  // ---------- main block and cross wing ----------
  const FX=face('x',X1), FZ=face('z',Z1), WX=face('x',BX1), WZ=face('z',BZ1); block(X0,X1,Z0,Z1,0,E,m.slab); block(BX0,BX1,Z1,BZ1,0,E,m.slab);
  brick(FX,Z0,Z1,E,[[-.9,Y1],[-1.1,Y2],[2.0,Y2]],{hs:[[1.05,3.25,0,5.0]]}); C.fandoor(FX,2.15,{w:1.35,h:2.4,y0:PL,steps:0,q:C.DGREEN}); brick(FZ,BX1,X1,E,[[3.9,Y1],[3.9,Y2]]); brick(FZ,X0,BX0,E,[]); brick(flip(face('x',X0)),Z0,Z1,E,[[-3.2,Y2],[0,Y2],[3.2,Y2]]); brick(flip(face('z',Z0)),X0,X1,E,[[-3.6,Y1],[-3.6,Y2],[-.4,Y1],[-.4,Y2]]);
  brick(WX,Z1,BZ1,E,[[7.05,Y1],[7.05,Y2]]); brick(WZ,BX0,BX1,E,[],{hs:[[BC-1.9,BC+1.9,0,8.8]]}); brick(flip(face('x',BX0)),Z1,BZ1,E,[]);
  const RA={x0:X0,x1:X1-.1,z0:Z0,z1:Z1,y:E,h:AR,over:.5,kind:'gable',ax:'x',mat:'welsh',fine:.72,gable:'brick',gcols:C.RED,band:0,gopt:{len:.78,h:.31}}, RB={x0:BX0,x1:BX1,z0:.6,z1:BZ1-.1,y:E,h:BR,over:.5,kind:'gable',ax:'z',mat:'welsh',fine:.72,gable:'brick',gcols:C.RED,band:0,gopt:{len:.78,h:.31}};
  C.seamroof(RA); C.seamroof(RB); C.gablend(face('x',X1),0,Z1-Z0,E,AR,{over:.5,n:3,round:1.5}); C.gablend(WZ,BC,BX1-BX0,E,BR,{over:.5,n:2,round:1.2}); C.stringcourse(FX,Z0,Z1,E+.1,{h:.34,d:.3}); C.stringcourse(WZ,BX0,BX1,E+.1,{h:.34,d:.3});
  C.canted(WZ,BC,3.8,0,8.5,{d:1.15,kind:'red',floors:[[1.9,4.5],[6.1,8.1]],slate:1,rh:1.2,warm:.15}); [[BX1,BZ1],[BX0,BZ1]].forEach(([x,z],i)=>C.quoins(x,z,PL,E-.3,i?-1:1,1,{h:.5,l:.6}));
  C.chim(-2.8,1.7,E+3.6,19.4,{w:1.0,d:2.9,kind:'red',pots:5}); C.chim(-5.1,0,E+5.2,18.8,{w:.95,d:2.3,kind:'red',pots:4});
  // ---------- corner turret ----------
  C.ringwall(TX,TZ,TR+.12,TR+.1,0,PL,{kind:'portland',len:.9,h:.48}); C.ringwall(TX,TZ,TR,TR,PL,TE,{kind:'red',len:.72,h:.31,bands:[...BANDS,12.6]}); [5.45,9.9].forEach(y=>L.push([at(cy(TR+.2,TR+.2,.3,28),TX,y,TZ),C.PORT[1]])); L.push([at(cy(TR+.45,TR+.2,.45,28),TX,TE,TZ),C.PORT[2]]);
  for(const y of [Y1,Y2,11.4]) for(let k=0;k<6;k++){ const a=PI*.5+(k-1.2)*PI/3.4,h=y>10?1.7:2.3,p=(r,yy)=>[TX+Math.sin(a)*r,yy,TZ+Math.cos(a)*r]; L.push([at(GEO(1.25,h+.5,.2),...p(TR+.0,y),0,a,0),C.STUC[2]],[at(GEO(1.5,.2,.5),...p(TR+.08,y-h/2-.2),0,a,0),C.PORT[2]],[at(GEO(1.4,.3,.36),...p(TR+.05,y+h/2+.22),0,a,0),C.PORT[1]]); for(const e of [-1,1]) for(let j=0;j<2;j++) G.push([at(GEO(.42,h/2-.08,.1),TX+Math.sin(a)*(TR+.13)+Math.cos(a)*e*.25,y+(j-.5)*h/2,TZ+Math.cos(a)*(TR+.13)-Math.sin(a)*e*.25,0,a,0),shade(pick(H.R()<.12?H.WARM:H.GLASS),.3)]); }
  C.surf(C.ringmap(TX,TZ,TR+.6,.08,TE+.2,TT),j=>Math.max(5,Math.round(24*(1-j/14))),14,{cols:(i,j)=>j===5||j===6?C.TERRA:pick(C.WELSH),stag:1,mid:p=>[TX,p[1]-3,TZ],t:.1}); C.epi(TX,TT-.25,TZ,.8,C.GILTB);
  // ---------- porch round the corner: iron posts, toothed fascia, glass roof ----------
  { const xa=PX+.4,za=PZ1+.5,yt=PE+PR,xi=X1+.12,zi=za-(xa-xi); block(X1,PX,PZ0,Z1,0,PL-.03,m.slab); block(BX1,PX,Z1,PZ1,0,PL-.03,m.slab); C.wall(face('x',PX),PZ0,PZ1,0,PL,'red',{...BK,bands:[.9],holes:[[1,3.3,0,PL]]}); C.wall(face('z',PZ1),BX1,PX,0,PL,'red',{...BK,bands:[.9]}); C.wall(flip(face('z',PZ0)),X1,PX,0,PL,'red',BK); H.stairs(face('x',PX),1.0,3.3,0,3,PL/3,.42,C.PORT[1]);
    for(let i=0;i<9;i++) for(let j=0;j<16;j++){ const x=BX1+i*.744,z=PZ0+j*.725; if(x<X1-.1&&z<Z1) continue; bb(L,x+.01,x+.73,PL,PL+.06,z+.01,z+.715,shade((i+j)%2?[214,206,188]:[74,70,72],.08)); }
    const q=(A,B,D,F,n)=>{ C.surf(C.quadmap(A,B,D,F),n,3,{cols:C.GLASSC,mid:p=>[p[0],0,p[2]],L:G,t:.06,lap:0,gap:.05,v:.3,back:0}); const f=C.quadmap(A,B,D,F); for(let i=0;i<=n;i++) C.beam(L,f(i/n,0),f(i/n,1),.08,.14,C.STUC[2],.06); C.beam(L,f(0,1),f(1,1),.14,.16,C.STUC[2],.06); };
    q([xa,PE,PZ0-.3],[xa,PE,za],[xi,yt,zi],[xi,yt,PZ0-.3],12); q([xa,PE,za],[BX1,PE,za],[BX1,yt,zi],[xi,yt,zi],8); q([xi,yt,zi],[BX1+.1,yt,zi],[BX1+.1,yt+.02,Z1+.1],[xi,yt+.02,Z1+.1],5);
    const FA=[[face('x',xa),PZ0-.3,za],[face('z',za),BX1,xa]]; FA.forEach(([F,a,b])=>{ C.teamline(F,a,b,PE-.02,{h:.26,d:.1}); const n=Math.round((b-a)/.34); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.02,a+(b-a)*(i+1)/n-.02,PE-.55-(i%2?.0:.18),PE-.15,-.06,.04,i%2?C.STUC[2]:C.DGREEN); });
    [[PX-.2,PZ0+.2],[PX-.2,.75],[PX-.2,3.55],[PX-.2,6.2],[PX-.2,PZ1-.2],[5.2,PZ1-.2],[BX1+.25,PZ1-.2]].forEach(([x,z])=>{ L.push([at(cy(.1,.13,PE-PL,8),x,(PE+PL)/2,z),C.IRONG],[at(cy(.2,.22,.5,8),x,PL+.25,z),C.IRONG],[at(cy(.24,.12,.3,8),x,PE-.65,z),C.IRONG]); [[1,0],[-1,0],[0,1],[0,-1]].forEach(([a,b])=>L.push([bg([x,PE-.95,z],[x+a*.55,PE-.35,z+b*.55],.05,.05,4),C.IRONG])); });
    [[PX-.15,PZ0,PX-.15,.9],[PX-.15,3.4,PX-.15,PZ1],[BX1,PZ1-.15,PX,PZ1-.15]].forEach(([a,b,c,d])=>C.railings(a,b,c,d,{h:.95,y:PL,step:.32,plinth:0,q:C.IRONG})); }
  // ---------- kitchen behind ----------
  { const F=flip(face('x',KX0)),a=-3.6,b=3.2; block(KX0,X0,a,b,0,5.4,m.slab); C.wall(F,a,b,0,5.4,'red',BK); [face('z',b),flip(face('z',a))].forEach(G=>C.wall(G,KX0,X0,0,7.2,'red',{...BK,top:x=>5.4+1.8*(x-KX0)/(X0-KX0)})); C.surf(C.quadmap([KX0-.35,5.35,a-.3],[KX0-.35,5.35,b+.3],[X0,7.4,b+.3],[X0,7.4,a-.3]),12,6,{cols:C.WELSH,stag:1,mid:p=>[p[0],0,p[2]]}); }
  C.pillarbox(PX+.6,PZ0-1.5,{k:.95}); [[2.6,PZ1+1.0],[-4.9,BZ1+.9]].forEach(([x,z])=>H.bush(L,x,.1,z,.7,.8,.7,8)); mesh(L); mesh(G,m.pane);
} });
}
