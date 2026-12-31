// Tudor house (gb-home-craftsman), 2 × 2 tiles, finished building only: the same plan as `home-craftsman`. Kept: a low broad house under one wide gable to the sunlit front, the
// gabled porch at one side of it, the dormer and the tall chimney on the shaded slope, the kitchen behind.
// British: black-and-white timber over a red-brick foot, upper floor hung out on a beam, herringbone studs, leaded windows, dark clay tiles, three twisted brick chimneys.
{
const X0=-7, X1=6, Z0=-8.2, Z1=8.2, G=2.9, E=5.7, RI=5.3, J=.5;                          // main block, top of the brick, eaves, rise, overhang of the upper floor
const PX=10.0, PZ0=-7.9, PZ1=.3, PE=3.9, PR=3.0, RX0=-10.0, DOOR=-3.8, TILE=[[104,58,44],[92,50,38],[116,66,50],[82,45,35]];                      // porch: front, sides, eave, rise; back of the kitchen
registerBuilding({ id:'gb-home-craftsman', name:'Tudor House', role:'Black-and-white timbered house with twisted chimneys · 2 × 2 tiles', dist:52, ty:4.4, seed:977,
build(H){
  const C=GB(H), {flip}=C, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bush}=H, L=[], Q=[], BLK=C.BLK, BR={len:.7,h:.28,gap:.035,d1:.1};
  // leaded window: many small panes in black lead, a projecting sill
  const win=(F,s,y0,w,h,d=0)=>{ const n=Math.round(w/.38),k=Math.round(h/.42),E=d?C.off(F,d):F; H.glaze(E,s-w/2,s+w/2,y0,y0+h,n,k,{warm:.2,fr:0,d:.05}); for(let i=0;i<=n;i++) E.bb(L,s-w/2+w*i/n-(i%2?.03:.075),s-w/2+w*i/n+(i%2?.03:.075),y0,y0+h,0,i%2?.12:.24,i%2?[84,88,88]:BLK); E.bb(L,s-w/2-.15,s+w/2+.15,y0-.2,y0,0,.42,BLK); E.bb(L,s-w/2-.15,s+w/2+.15,y0+h,y0+h+.18,0,.34,BLK); return [s-w/2-.05,s+w/2+.05,y0-.1,y0+h+.1]; };
  const tp=(c,hw,y,h,o)=>s=>y+h*(1-Math.abs(s-c)/(hw+o))-.12;
  // ---------- brick ground floor, jettied timber floor ----------
  block(X0,X1,Z0,Z1,0,E,m.slab); block(X0,X1+J,Z0-J+.1,Z1+J-.1,G,E,m.slab);
  const FX=face('x',X1),FZ=face('z',Z1),BX=flip(face('x',X0)),NZ=flip(face('z',Z0)), UX=face('x',X1+J),UZ=face('z',Z1+J-.1),VZ=flip(face('z',Z0-J+.1));
  const foot=(F,a,b,hs=[])=>{ C.wall(F,a,b,0,.6,'portland',{len:.8,h:.3,holes:hs}); C.wall(F,a,b,.6,G,'red',{...BR,holes:hs}); }; foot(FX,Z0,Z1,[win(FX,5.3,1.0,3.4,1.5),[DOOR-1,DOOR+1,0,G]]); foot(FZ,X0,X1,[win(FZ,2.6,1.0,2.6,1.5),win(FZ,-5.2,1.0,1.5,1.5)]); foot(BX,Z0,Z1); foot(NZ,X0,X1,[win(NZ,2.4,1,2.2,1.5),win(NZ,-2.4,1,2.2,1.5)]);
  C.jetty(FX,Z0,Z1,G,{d:J}); C.jetty(FZ,X0,X1+J,G,{d:J}); C.jetty(NZ,X0,X1+J,G,{d:J});
  const RF={x0:X0,x1:X1+J+.2,z0:Z0-J+.1,z1:Z1+J-.1,y:E,h:RI,over:.6,kind:'gable',ax:'x',mat:'clay',trim:[60,54,48],cols:TILE,cap:TILE[2],fine:.72,band:0}, hw=Z1+J-.1, top=tp(0,hw,E,RI,.6);
  C.timber(UX,Z0-J+.1,Z1+J-.1,G,E,{step:1.05,herring:.3,w:.2,holes:[win(UX,5.0,3.6,2.6,1.5),win(UX,.9,3.6,1.6,1.5)]}); C.timber(UZ,X0,X1+J,G,E,{step:1.05,w:.2,herring:.3,holes:[win(UZ,3.6,3.7,1.9,1.35),win(UZ,.2,3.7,1.5,1.35)]}); C.timber(VZ,X0,X1+J,G,E,{step:1.05,w:.2,herring:.3,holes:[win(VZ,0,3.7,2.2,1.35)]}); C.timber(BX,Z0,Z1,G,E,{step:1.05,w:.2,herring:.2});
  // the great gable, its second storey a little further out
  { const F=face('x',X1+J+.35); C.prism(L,F,[[-hw,E],[hw,E],[0,E+RI-.45]],-1,-.02,[30,28,28]); UX.bb(L,-hw,hw,E-.2,E+.14,0,.55,BLK); C.timber(F,-hw+.3,hw-.3,E+.05,E+RI,{step:1.0,w:.2,herring:.4,top,holes:[win(F,0,E+.75,2.8,1.6)]}); for(const s of [-1,1]) for(let i=0;i<6;i++){ const p=t=>[s*(hw+.5)*(1-t),E-.05+(RI)*t]; F.bar(L,p(i/6),p((i+1)/6-.005),.42,.62,shade(BLK,.12)); } F.bb(L,-.16,.16,E+RI-1.3,E+RI+.75,.1,.66,BLK);
    const B=flip(face('x',X0)); C.prism(L,B,[[-hw,E],[hw,E],[0,E+RI-.45]],-1,-.02,[30,28,28]); C.timber(B,-hw+.3,hw-.3,E,E+RI,{step:1.05,w:.2,herring:.3,top}); }
  C.seamroof(RF); C.teamline(face('z',Z1+J+.42),X0+.1,X1+J,E-.05,{h:.24,d:.1}); C.dormer({...RF,mat:0},'z+',2.0,{t:.2,w:2.3,h:1.6,top:'gable',cols:TILE,cheek:C.STUC,q:[52,48,46]}); 
  // ---------- gabled porch on oak posts over a brick wall ----------
  { const F=face('x',PX),c=(PZ0+PZ1)/2,w=(PZ1-PZ0)/2,t=tp(c,w,PE,PR,.45); C.prism(L,F,[[PZ0,PE],[PZ1,PE],[c,PE+PR-.4]],-.9,-.02,[30,28,28]); C.timber(F,PZ0+.15,PZ1-.15,PE+.05,PE+PR,{step:.85,w:.18,herring:.3,top:t}); F.bb(L,PZ0-.1,PZ1+.1,PE-.32,PE+.1,-.35,.22,BLK); for(const s of [-1,1]) for(let i=0;i<4;i++){ const p=k=>[c+s*(w+.38)*(1-k),PE-.05+PR*k]; F.bar(L,p(i/4),p((i+1)/4-.005),.34,.42,shade(BLK,.12)); }
    C.seamroof({x0:X1-.4,x1:PX+.05,z0:PZ0,z1:PZ1,y:PE,h:PR,over:.4,kind:'gable',ax:'x',mat:'clay',trim:[60,54,48],cols:TILE,cap:TILE[2],fine:.72,band:0});
    for(const z of [PZ0+.2,DOOR-1.35,DOOR+1.35,PZ1-.2]){ bb(L,PX-.42,PX-.1,.2,PE-.3,z-.16,z+.16,shade(BLK,.15)); for(const e of [-1,1]) if(z+e*.8>PZ0&&z+e*.8<PZ1) L.push([bg([PX-.26,PE-1.2,z],[PX-.26,PE-.35,z+e*.75],.09,.09,4),BLK]); } for(const z of [PZ0+.12,PZ1-.12]) bb(L,X1,PX-.1,PE-.3,PE,z-.12,z+.12,BLK);
    for(const [a,b] of [[PZ0,DOOR-1.2],[DOOR+1.2,PZ1]]){ block(PX-.5,PX,a,b,0,1.15,m.slab); C.wall(F,a,b,0,1.15,'red',BR); bb(L,PX-.58,PX+.14,1.15,1.32,a-.05,b+.05,C.PORT[1]); } for(const [Z,z] of [[face('z',PZ1),PZ1-.4],[flip(face('z',PZ0)),PZ0]]){ block(X1,PX,z,z+.4,0,1.15,m.slab); C.wall(Z,X1,PX,0,1.15,'red',BR); bb(L,X1,PX+.1,1.15,1.32,z-.08,z+.48,C.PORT[1]); }
    for(let i=0;i<4;i++) for(let j=0;j<8;j++) bb(L,X1+i*.9+.02,X1+(i+1)*.9-.02,0,.2,PZ0+j*1.02+.02,PZ0+(j+1)*1.02-.02,shade([176,166,146],.16)); FX.bb(L,DOOR-1,DOOR+1,0,G,.0,.1,BLK); for(let i=0;i<5;i++) FX.bb(L,DOOR-.7+i*.28+.01,DOOR-.42+i*.28-.01,.2,2.55,.1,.22,shade([104,70,44],.16)); [.7,1.9].forEach(y=>FX.bb(L,DOOR-.65,DOOR+.65,y,y+.1,.22,.28,[44,42,40])); FX.bb(Q,DOOR+1.2,DOOR+1.45,1.9,2.3,.1,.4,[255,226,160]); }
  // ---------- twisted chimneys, a plain one, kitchen ----------
  { const z=Z1+J+.2; block(-4.9,-1.9,Z1,z+.35,0,E+.6,m.slab); C.faces({x0:-4.9,x1:-1.9,z0:Z1,z1:z+.35}).forEach(([F,a,b],i)=>{ if(i!==3) C.wall(F,a,b,0,E+.6,'red',{...BR,bands:[2.9,5.6]}); }); C.twist(-3.4,z-.45,E+.4,13.6,{n:3,ax:'x',r:.44,base:1.7}); C.twist(-2.6,-3.0,E+2.4,13.0,{n:2,ax:'z',r:.4,base:2.2}); }
  { const a=-6,b=1.6; block(RX0,X0,a,b,0,3.6,m.slab); C.wall(flip(face('x',RX0)),a,b,0,3.6,'red',BR); for(const F of [face('z',b),flip(face('z',a))]) C.wall(F,RX0,X0,0,5,'red',{...BR,top:x=>3.6+1.4*(x-RX0)/(X0-RX0)}); C.surf(C.quadmap([RX0-.4,3.5,a-.3],[RX0-.4,3.5,b+.3],[X0,5.3,b+.3],[X0,5.3,a-.3]),14,6,{cols:TILE,stag:1,mid:p=>[p[0],0,p[2]]}); }
  [[7.0,2.0],[7.0,4.0],[7.0,6.4],[2.6,9.2]].forEach(([x,z])=>bush(L,x,.1,z,.7,.7,.7,8)); mesh(L); if(Q.length) mesh(Q,m.sign);
} });
}
