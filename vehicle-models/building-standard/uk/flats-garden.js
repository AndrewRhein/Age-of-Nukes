// British garden suburb (gb-flats-garden), 4 × 4 tiles, finished building only: the same plan as `flats-garden`. Kept: two wings folded round a green court open to the sun, the
// taller corner pavilion as skyline, gabled bays on both court fronts, passages through the wings, the small clubhouse on the lawn.
// British: steep clay-tile roofs sweeping down almost to the ground, black-and-white timbered cross gables, cream render over red brick, tall ribbed chimney stacks.
{
const E0=6.4, RH=11.0, G=3.4, PE=12.6, PH=11.4, PX0=-20.2, PX1=-8;
registerBuilding({ id:'gb-flats-garden', name:'British Garden Suburb', role:'Cottage flats under sweeping clay roofs · 4 × 4 tiles', dist:104, ty:11, seed:102,
build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bush,tufts,unit,glaze,R,PI}=H, L=[], I=[], QL=[], LF=[], DK=[52,60,66];
  const X=p=>face('x',p), Z=p=>face('z',p), Xn=p=>flip(face('x',p)), Zn=p=>flip(face('z',p)), hit=(s,y,hs)=>hs.some(([a,b,c,d])=>s>a-.6&&s<b+.6&&y+1>c&&y-1<d);
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.8,DK); F.bb(QL,s-.28,s+.28,y-.12,y,.12,.74,[255,226,160]); }, end=()=>{ if(L.length) mesh(L); if(I.length) mesh(I); if(QL.length) mesh(QL,m.sign); if(LF.length) mesh(LF,m.leaf); };
  // a wall with rows of sashes: S along the wall, Y = middles, hs = holes for doors and bays
  const front=(F,a,b,y0,y1,kind,S,Y,{w=1.35,h=2.05,head='seg',hs=[],nx=2,ny=4,warm=.14,...o}={})=>{ const P=S.flatMap(s=>Y.map(y=>[s,y])).filter(p=>!hit(...p,hs)); C.sash(F,P,w,h,{head,nx,ny,warm,k:.95}); C.wall(F,a,b,y0,y1,kind,{holes:[...hs,...C.holes(P,w,h)],...o}); };
  const TILE=[[118,64,48],[106,56,42],[130,72,54],[95,50,38]], TRM=[70,60,50], cl={mat:'clay',trim:TRM,fine:.9,cols:TILE,cap:TILE[2]};
  const wallrow=(F,a,b,S,hs=[],top=E0)=>{ front(F,a,b,0,G,'red',S,[1.95],{hs,w:1.5,h:1.7,nx:3,ny:3,head:'plain'}); C.wall(F,a,b,G,top,'render',{holes:hs}); C.sash(F,S.filter(s=>!hit(s,G+1.3,hs)).map(s=>[s,G+1.5]),1.7,1.6,{head:'plain',nx:4,ny:3,k:.9}); F.bb(L,a,b,G-.1,G+.16,0,.28,C.BLK); };
  // timbered gable of width w standing at d out from wall F: brick, then two jettied timber storeys running into the point
  const tgab=(F0,c,w,h,dep,{eave=8.8,d=1.3,door=0}={})=>{ const F=C.off(F0,d),x=F0.ax==='x',p=F.p,hw=w/2,top=s=>eave+h*(1-Math.abs(s-c)/(hw+.6))-.1,o=x?{x0:p-dep,x1:p,z0:c-hw,z1:c+hw}:{x0:c-hw,x1:c+hw,z0:p-dep,z1:p},U=C.off(F,.4); block(o.x0,o.x1,o.z0,o.z1,0,eave,m.slab);
    const W=[c-hw*.52,c+hw*.52],hs=door?[[c-1.5,c+1.5,0,G]]:[]; front(F,c-hw,c+hw,0,G,'red',door?W.map((s,i)=>s+(i?.6:-.6)):W,[1.95],{hs,w:1.5,h:1.7,nx:3,ny:3,head:'plain'}); if(door){ C.fandoor(F,c,{w:1.3,h:2.1,q:C.DGREEN,columns:0}); }
    C.faces(o).forEach(([f,a,b])=>{ if(f.ax!==F.ax) { C.wall(f,a,b,0,G,'red'); C.timber(f,a,b,G,eave,{step:1.1,w:.22}); } }); C.jetty(F,c-hw,c+hw,G+.1,{d:.4}); const win=(f,s,y,ww,hh)=>{ const n=Math.round(ww/.5); glaze(f,s-ww/2,s+ww/2,y,y+hh,n,3,{warm:.2,fr:0}); for(let i=0;i<=n;i++) f.bb(L,s-ww/2+ww*i/n-.05,s-ww/2+ww*i/n+.05,y,y+hh,0,.22,i%2?C.STUC[2]:C.BLK); f.bb(L,s-ww/2-.15,s+ww/2+.15,y-.2,y,0,.5,C.BLK); f.bb(L,s-ww/2-.15,s+ww/2+.15,y+hh,y+hh+.18,0,.34,C.BLK); return [s-ww/2-.06,s+ww/2+.06,y-.1,y+hh+.1]; };
    const A=win(U,c-hw*.5,G+1.6,2.2,1.9),B=win(U,c+hw*.5,G+1.6,2.2,1.9),D=win(U,c,eave+.9,2.4,1.7); C.prism(L,U,[[c-hw,G],[c+hw,G],[c+hw,eave],[c,eave+h-.4],[c-hw,eave]],-1,-.02,[30,28,28]); C.timber(U,c-hw,c+hw,G+.1,eave,{step:1.05,w:.26,herring:.35,holes:[A,B]}); C.timber(U,c-hw+.2,c+hw-.2,eave,eave+h,{step:1.05,w:.26,herring:.5,top,holes:[D]}); U.bb(L,c-hw,c+hw,eave-.2,eave+.16,0,.5,C.BLK);
    for(const s of [-1,1]) for(let i=0;i<5;i++){ const q=t=>[c+s*(hw+.55)*(1-t),eave-.1+h*t]; U.bar(L,q(i/5),q((i+1)/5-.005),.5,.72,shade(C.STUC[1],.08)); } C.seamroof({...o,...(x?{x1:p+.15,ax:'x'}:{z1:p+.15,ax:'z'}),y:eave,h,over:.55,kind:'gable',band:0,...cl}); };
  const stack=(x,z,y0,y1,ax='z')=>{ const [w,d]=ax==='z'?[1.5,3.6]:[3.6,1.5]; C.chim(x,z,y0,y1,{w,d,kind:'red',pots:6}); C.faces({x0:x-w/2,x1:x+w/2,z0:z-d/2,z1:z+d/2}).forEach(([F,a,b])=>{ const n=b-a>2?4:2; for(let i=0;i<n;i++){ const s=a+(b-a)*(i+.5)/n; for(let y=y0;y<y1-1.2;y+=.9) F.bb(L,s-.2,s+.2,y,Math.min(y1-1,y+.87),0,.3,shade(pick(C.RED),.18)); } }); };
  // ---------- wings: walls low, the roof does the rest ----------
  const W={x0:-19.6,x1:-8.6,z0:-8,z1:19.6}, N={x0:-8,x1:19.6,z0:-19.6,z1:-8.6}; [W,N].forEach(o=>block(o.x0,o.x1,o.z0,o.z1,0,E0,m.slab));
  wallrow(X(-8.6),-8,19.6,[-5.4,-1.4,8.6,18],[[3,6.2,0,E0]]); wallrow(Z(-8.6),-8,19.6,[-5.4,-1.4,2.4,10.2,18],[[4.6,7.8,0,E0]]); wallrow(Xn(-19.6),-8,19.6,C.spread(-8,19.6,7)); wallrow(Zn(-19.6),-8,19.6,C.spread(-8,19.6,7));
  [[X(-8.6),4.6],[Z(-8.6),6.2]].forEach(([F,s])=>{ F.bb(L,s-1.3,s+1.3,0,4,0,.06,[12,12,12]); C.wall(F,s-1.6,s-1.2,0,3.6,'red',{len:.4,d1:.4}); C.wall(F,s+1.2,s+1.6,0,3.6,'red',{len:.4,d1:.4}); for(let i=0;i<9;i++){ const a=PI*(i+.5)/9; F.bar(L,[s-Math.cos(PI*i/9)*1.4,3.4+Math.sin(PI*i/9)*1.4],[s-Math.cos(PI*(i+1)/9)*1.4,3.4+Math.sin(PI*(i+1)/9)*1.4],.5,.42,shade(i===4?C.PORT[2]:pick(C.RED),.1)); } C.wall(F,s-1.6,s+1.6,4.9,E0,'render'); lamp(F,s,5.4); });
  C.seamroof({...W,z0:-12,y:E0,h:RH,over:.6,kind:'gable',ax:'z',...cl}); C.seamroof({...N,x0:-12,y:E0,h:RH,over:.6,kind:'gable',ax:'x',...cl});
  // broad timbered ends of the wings, cross gables on the court fronts and backs
  tgab(Z(19.6),-14.1,10.4,8.6,6,{d:0,eave:8.4}); tgab(X(19.6),-14.1,10.4,8.6,6,{d:0,eave:8.4,door:1}); tgab(X(-8.6),13,7.0,6.6,6,{door:1}); tgab(Z(-8.6),14,7.0,6.6,6,{});
  const RW={...W,y:E0,h:RH,over:.6,kind:'gable',ax:'z'},RN={...N,y:E0,h:RH,over:.6,kind:'gable',ax:'x'}; [[RW,'x+',-2.6],[RW,'x+',6.4],[RN,'z+',-2.6],[RN,'z+',7.6],[RW,'x-',-1],[RW,'x-',10],[RN,'z-',4],[RN,'z-',13]].forEach(([r,s,p])=>C.dormer(r,s,p,{t:.22,w:3,h:1.9,top:'gable',cols:TILE,cheek:C.STUC,q:C.STUC[2]}));
  stack(-14.1,7.6,E0+8,24.4,'x'); stack(5.4,-14.1,E0+8,24.4,'z');
  // ---------- corner pavilion: three storeys of render and timber under a great tent roof ----------
  { const o={x0:PX0+.4,x1:PX1+.4,z0:PX0+.4,z1:PX1+.4}; block(o.x0,o.x1,o.z0,o.z1,0,PE,m.slab); C.faces(o).forEach(([F,a,b],i)=>{ const S=C.spread(a,b,3); if(i>1) wallrow(F,a,b,S,[],E0); C.timber(F,a,b,E0,PE,{step:1.1,w:.26,herring:.35,holes:C.holes(S.map(s=>[s,PE-1.7]),1.8,1.7)}); C.sash(F,S.map(s=>[s,PE-1.7]),1.8,1.7,{head:'plain',nx:4,ny:3,k:.9}); });
    C.seamroof({kind:'tent',x:(o.x0+o.x1)/2,z:(o.z0+o.z1)/2,r:(o.x1-o.x0)/2*1.414,n:4,y:PE,h:PH,over:.7,...cl}); const c=(o.x0+o.x1)/2; stack(c,c,PE+7.5,30,'z'); }
  // ---------- clubhouse on the lawn: clay tent on oak posts ----------
  { const a=5.4,b=13.6,c=9.5; for(let i=0;i<5;i++) for(let j=0;j<5;j++) bb(L,a-.4+i*1.8+.03,a-.4+(i+1)*1.8-.03,0,.2,7.1+j*1.8+.03,7.1+(j+1)*1.8-.03,shade(C.PORT[3],.18)); const o={x0:a+.4,x1:b-.4,z0:7.9,z1:15.1}; C.box({x0:a+.4,x1:b-.4,z0:7.9,z1:15.1},.2,1.3,'red'); block(o.x0+.4,o.x1-.4,8.3,14.7,1,3.2,m.inW); C.faces(o).forEach(([F,p,q])=>{ glaze(F,p+.3,q-.3,1.35,2.9,10,2,{warm:.25,fr:0,d:-.2}); for(let i=0;i<=5;i++){ const s=p+.12+(q-p-.24)*i/5; F.bb(L,s-.15,s+.15,1.2,3.3,-.2,.2,C.BLK); } F.bb(L,p,q,2.95,3.3,-.2,.24,C.BLK); }); C.seamroof({kind:'tent',x:c,z:11.5,r:3.8*1.414,n:4,y:3.3,h:4.6,over:.8,...cl,fine:.7,band:0}); C.epi(c,7.8,11.5,.8,C.PORT[2]); }
  // ---------- court: brick-edged paths, hedges, vegetable beds ----------
  for(let i=0;i<9;i++) bb(L,-7+i*1.3,-5.75+i*1.3,0,.1,11,12.4,shade(C.PORT[3],.2)); for(let i=0;i<8;i++) bb(L,9,10.3,0,.1,-6.4+i*1.6,-4.95+i*1.6,shade(C.PORT[3],.2)); [[-3,2,-4.6,-3],[-3,2,-1.8,-.2]].forEach(([a,b,c,d])=>{ C.box({x0:a,x1:b,z0:c,z1:d},0,.5,'red',{len:.7,h:.25}); for(let x=a+.6;x<b;x+=1.1) bush(LF,x,.7,(c+d)/2,.7,.4,1.1,5); }); for(let z=-6;z<18;z+=2.2) if(Math.abs(z-4.6)>2&&Math.abs(z-13)>4) bush(LF,-7.5,.6,z,.6,.8,1.6,8); for(let x=-5;x<18;x+=2.2) if(Math.abs(x-6.2)>2&&Math.abs(x-14)>4) bush(LF,x,.6,-7.5,1.6,.8,.6,8);
  tufts([[16,2],[2,18],[17,17]]); end();
} });
}
