// Georgian house (gb-home-colonial), 2 × 2 tiles, finished building only: the same plan as `home-colonial`. Kept: symmetrical five-bay block with a chimney on
// each end, a columned white portico with steps on the sunlit front, a lower one-storey wing on the shaded side.
// British: yellow-brown London brick over a white channelled ground floor, tall white sashes under red flat arches, a black door with a fanlight, black spear
// railings, a slate roof behind a parapet with a red ridge, broad stacks with long rows of clay pots; the wing is a white iron conservatory.
{
const X0=-5.5, X1=5.5, Z0=-8.1, Z1=8.1, PL=.9, G1=5.0, E=11.5, PE=12.5;   // main block: plinth, top of the stucco floor, cornice, parapet
const PX=7.7, PZ=2.9, PH=5.3;                                           // portico: column line, half width, top
const WX0=-4.6, WX1=2.4, WZ1=12.5, WE=4.7, WR=2.3;                       // conservatory
const BAYS=[-6.3,-3.5,0,3.5,6.3], ENDS=[-3,0,3], CT=18.9;

registerBuilding({ id:'gb-home-colonial', name:'Georgian House', role:'London brick town house with a white portico · 2 × 2 tiles', dist:56, ty:7.2, seed:91,
build(H){
  const C=GB(H), {flip}=C, {m,cy,at,bb,shade,pick,face,mesh,GEO,block,bush}=H, L=[];
  block(X0,X1,Z0,Z1,0,PE-.6,m.slab);
  const front=(F,a,b,S,main)=>{ const g=S.filter(s=>!main||s).map(s=>[s,3.0]), f=S.map(s=>[s,6.95]), t=S.map(s=>[s,10.05]), hs=[...C.holes(g,1.35,2.35),...C.holes(f,1.35,2.75),...C.holes(t,1.35,1.6)], o={cols:[188,84,56],warm:.09}; if(main) hs.push([-1.6,1.6,0,4.85]);
    C.sash(F,g,1.35,2.35,{head:'plain',...o}); C.sash(F,f,1.35,2.75,{head:'flat',...o}); C.sash(F,t,1.35,1.6,{head:'flat',ny:2,k:.8,...o});
    C.wall(F,a,b,0,G1,'stucco',{len:1.5,h:.56,gap:.07,holes:hs}); C.stringcourse(F,a,b,G1+.22,{h:.42,d:.36}); C.wall(F,a,b,G1+.2,E-.5,'stock',{len:.78,h:.31,gap:.04,d1:.11,holes:hs}); C.cornice(F,a,b,E+.1,{h:.75,d:.5,bs:.62}); C.wall(F,a,b,E+.1,PE-.16,'stock',{len:.78,h:.31,gap:.04,d1:.11}); F.bb(L,a-.12,b+.12,PE-.18,PE+.04,-.4,.3,C.PORT[2]); };
  const FX=face('x',X1); front(FX,Z0,Z1,BAYS,1); front(face('z',Z1),X0,X1,ENDS); front(flip(face('x',X0)),Z0,Z1,BAYS); front(flip(face('z',Z0)),X0,X1,ENDS);
  C.teamline(FX,Z0,Z1,PE-.5,{h:.26,d:.17}); C.teamline(face('z',Z1),X0,X1,PE-.5,{h:.26,d:.17}); [[X1,Z1,1,1],[X1,Z0,1,-1]].forEach(([x,z,i,j])=>C.quoins(x,z,G1+.4,E-.7,i,j,{h:.5,l:.75}));

  // ---------- slate roof behind the parapet, dormers, end stacks ----------
  const RF={x0:X0+.75,x1:X1-.75,z0:Z0+.75,z1:Z1-.75,y:PE-.55,h:3.5,over:.2,kind:'hip',ax:'z',ins:3.6,mat:'welsh',fine:.72,band:0}; C.seamroof(RF); [-3.6,0,3.6].forEach(z=>C.lucarne(RF,'x+',z,{t:.22,w:1.15,h:1.5,top:'flat',q:C.STUC[2]}));
  [Z0+.75,Z1-.75].forEach(z=>C.chim(0,z,PE-1,CT-1.1,{w:3.9,d:1.05,pots:7,kind:'stock'}));

  // ---------- portico: paired white columns, entablature, iron rail; black door, steps, area railings ----------
  { const K=[],o={x0:X1,x1:PX+.45,z0:-PZ,z1:PZ}; block(X1,PX+.55,-PZ,PZ,0,PL-.02,m.slab); C.faces({...o,x1:PX+.6}).forEach(([F,a,b],i)=>{ if(i!==2) C.wall(F,a,b,0,PL,'portland',{len:.9,h:.44}); }); [-2.45,-1.65,1.65,2.45].forEach(z=>{ for(let i=0;i<4;i++) K.push([at(cy(.25-.012*i,.262-.012*i,(PH-PL-1.15)/4-.02,12),PX,PL+.2+(i+.5)*(PH-PL-1.15)/4,z),shade(C.STUC[2],.06)]); K.push([at(GEO(.74,.2,.74),PX,PL+.1,z),C.STUC[1]],[at(cy(.38,.26,.2,12),PX,PH-.88,z),C.STUC[2]],[at(GEO(.78,.14,.78),PX,PH-.72,z),C.STUC[2]]); }); mesh(K);
    block(X1,PX+.4,-PZ,PZ,PH-.65,PH-.04,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ if(i!==2) C.cornice(F,a,b,PH+.02,{h:.72,d:.34,bs:.5,q:C.STUC[2]}); }); block(X1,PX+.6,-PZ-.15,PZ+.15,PH-.03,PH+.1,m.deck); C.railings(PX+.3,-PZ+.1,PX+.3,PZ-.1,{h:1,y:PH+.1,step:.34,plinth:0}); C.railings(X1+.2,PZ-.1,PX+.3,PZ-.1,{h:1,y:PH+.1,step:.34,plinth:0}); C.railings(X1+.2,-PZ+.1,PX+.3,-PZ+.1,{h:1,y:PH+.1,step:.34,plinth:0});
    C.fandoor(FX,0,{w:1.5,h:2.4,y0:PL,steps:0,q:C.DRED}); H.stairs(face('x',PX+.6),-1.3,1.3,0,3,.3,.34,C.PORT[1]); { const T=[]; C.faces({x0:X1,x1:PX+.45,z0:-PZ,z1:PZ}); }
    [[-1,Z0+.1],[1,Z1-.1]].forEach(([e,z])=>{ C.railings(PX+.35,e*(PZ+.2),PX+.35,z,{h:1.25,step:.36}); C.railings(X1+.3,z,PX+.35,z,{h:1.25,step:.36}); }); }
  { const S=[]; [-1.75,1.75].forEach(z=>{ S.push([at(cy(.05,.07,1.7,6),PX+1.0,.85,z),[26,28,30]],[at(GEO(.34,.46,.34),PX+1.0,1.95,z),H.WARM[2]],[at(GEO(.44,.1,.44),PX+1.0,2.24,z),[26,28,30]]); }); mesh(S); }

  C.conservatory({x0:WX0,x1:WX1,z0:Z1,z1:WZ1},WE,WR,{bay:.9}); C.pillarbox(X1+1.4,Z1+.95,{k:1.0});
  [[6.6,-6.6],[6.6,-4.4],[6.6,4.4],[6.6,6.6]].forEach(([x,z,s])=>bush(L,x,.1,z,.9,.8,1.5,14)); mesh(L);
} });
}
