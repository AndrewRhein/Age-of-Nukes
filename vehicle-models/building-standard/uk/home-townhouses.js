// Georgian terrace (gb-home-townhouses), 2 × 2 tiles, finished building only: the same plan as `home-townhouses`. Kept: a row of three attached houses, the near one a floor taller,
// raised ground floors with steps down to the street on the sunlit front, lower parts behind, party-wall stacks, a tall end chimney.
// British: one red brick, one white stucco, one yellow-brown London brick; black, red and green doors under fanlights, iron balconies, one long railing, long rows of clay pots.
{
const XF=6.2, XB=-7.2, XM=-3.4, BASE=2;                                              // front, rear, back of the tall part, raised ground floor
const HS=[{z0:-9.8,z1:-3.3,E:13.2,el:5.8,kind:'red',door:0,q:'DBLACK',cols:[-8.6,-6.55,-4.5]},{z0:-3.3,z1:3.3,E:13.2,el:9.2,kind:'stucco',door:2,q:'DRED',cols:[-2.05,0,2.05]},{z0:3.3,z1:9.8,E:16.4,el:9.2,kind:'stock',door:0,q:'DGREEN',cols:[4.5,6.55,8.6]}];
const ROWS=[[3.95,2.2],[7.55,2.7],[11.1,2.0],[14.5,1.6]], WW=1.15, RX=9.0;
registerBuilding({ id:'gb-home-townhouses', name:'Georgian Terrace', role:'Row of three attached town houses · 2 × 2 tiles', dist:56, ty:8.2, seed:951,
build(H){
  const C=GB(H), {flip}=C, {m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block}=H, L=[], FX=face('x',XF), BR={len:.78,h:.31,gap:.04,d1:.11}, opt=k=>k==='stucco'?{len:1.3,h:.52,gap:.05,cols:[[216,210,196],[208,202,187],[224,218,205]]}:BR;
  HS.forEach((h,i)=>{ const {z0,z1,E,el,kind,cols}=h, nf=i===2?4:3, d=cols[h.door], P=[], hs=[[d-1.15,d+1.15,BASE,BASE+3.75]]; block(XM,XF,z0,z1,0,E,m.slab); block(XB,XM,z0,z1,0,el,m.slab);
    // basement, front wall with three bays of sashes, door
    const lo=cols.filter((c,k)=>k!==h.door).map(c=>[c,1.05]); C.sash(FX,lo,1.1,1.1,{head:'plain',nx:3,ny:2,warm:.2}); C.wall(FX,z0,z1,0,BASE,'stucco',{len:1.2,h:.5,gap:.07,holes:C.holes(lo,1.1,1.1)}); FX.bb(L,z0,z1,BASE-.14,BASE+.1,0,.24,C.PORT[1]);
    ROWS.slice(0,nf).forEach(([y,wh],f)=>{ const p=cols.filter((c,k)=>f||k!==h.door).map(c=>[c,y]); C.sash(FX,p,WW,wh,{head:kind==='stucco'?'stone':'flat',ny:wh<2?2:4,k:.85,warm:.1,cols:kind==='stock'?[188,84,56]:C.TERRA}); hs.push(...C.holes(p,WW,wh)); });
    C.wall(FX,z0,z1,BASE,E-.3,kind,{...opt(kind),holes:hs}); C.stringcourse(FX,z0,z1,5.75,{h:.3,d:.28}); C.fandoor(FX,d,{w:1.3,h:2.35,y0:BASE,steps:0,q:C[h.q]}); C.cornice(FX,z0,z1,E-.1,{h:.6,d:.45,bs:.6}); C.wall(FX,z0,z1,E-.1,E+.75,kind,opt(kind)); FX.bb(L,z0,z1,E+.72,E+.94,-.4,.22,C.PORT[2]); C.teamline(FX,z0+.1,z1-.1,E+.32,{h:.24,d:.15});
    // iron balcony at the first floor
    { const y=5.98,a=z0+.45,b=z1-.45; FX.bb(L,a,b,y-.02,y+.14,0,.85,C.PORT[3]); const n=Math.round((b-a)/.24); for(let k=0;k<=n;k++) FX.bb(L,a+(b-a)*k/n-.025,a+(b-a)*k/n+.025,y+.14,y+1.05,.76,.81,[26,28,30]); FX.bb(L,a,b,y+1.02,y+1.12,.72,.85,[26,28,30]); [a,b].forEach(s=>FX.bb(L,s-.03,s+.03,y+.14,y+1.1,.05,.82,[26,28,30])); }
    // steps, railings of the area, all in one line
    { bb(L,XF,XF+1.0,0,BASE,d-.95,d+.95,shade(C.PORT[1],.06)); H.stairs(face('x',XF+1),d-.95,d+.95,0,7,BASE/7,.3,C.PORT[1]); [d-1,d+1].forEach(z=>{ C.railings(XF+.05,z,XF+1.0,z,{h:1.05,y:BASE,step:.3,plinth:0}); for(let k=0;k<8;k++){ const t=k/7; L.push([bg([XF+1+t*1.9,BASE*(1-t),z],[XF+1+t*1.9,BASE*(1-t)+1.05,z],.03,.03,4),[26,28,30]]); } L.push([bg([XF+1,BASE+1.05,z],[XF+2.9,1.05,z],.05,.05,4),[26,28,30]]); }); [[z0,d-1],[d+1,z1]].forEach(([a,b])=>{ if(b-a>.5) C.railings(RX,a,RX,b,{h:1.25,step:.3}); }); for(let k=0;k<3;k++) for(let j=0;j<6;j++) bb(L,XF+k*.93+.02,XF+(k+1)*.93-.02,0,.1,z0+(z1-z0)*j/6+.02,z0+(z1-z0)*(j+1)/6-.02,shade([150,146,136],.12)); }
    // rear walls and low part
    { const R=flip(face('x',XM)),B=flip(face('x',XB)),p=cols.map(c=>[c,E-2.2]),q=cols.slice(0,2).flatMap(c=>[[c,3],...(el>7?[[c,6.9]]:[])]); C.sash(R,p,WW,1.9,{ny:4,k:.8}); C.wall(R,z0,z1,el-.2,E+.6,kind==='stucco'?'stock':kind,{...BR,holes:C.holes(p,WW,1.9)}); C.sash(B,q,WW,2,{ny:4,k:.8}); C.wall(B,z0,z1,0,el+.6,kind==='stucco'?'stock':kind,{...BR,holes:C.holes(q,WW,2)}); B.bb(L,z0,z1,el+.6,el+.8,-.35,.15,C.PORT[1]); for(let k=0;k<3;k++) for(let j=0;j<5;j++) bb(L,XB+k*1.25+.02,XB+(k+1)*1.25-.02,el,el+.12,z0+(z1-z0)*j/5+.02,z0+(z1-z0)*(j+1)/5-.02,shade(pick(C.LEAD),.12)); }
    // slate roof behind the parapet, dormers on the lower two
    const RF={x0:XM+.35,x1:XF-.55,z0:z0+.12,z1:z1-.12,y:E+.25,h:3.0,over:.05,kind:'gable',ax:'z',mat:'welsh',fine:.72,gable:'brick',gcols:C.RED,band:0}; C.seamroof(RF); [z0+1.75,z1-1.75].forEach(z=>C.lucarne(RF,'x+',z,{t:.2,w:1.1,h:1.4,top:'flat',q:C.STUC[2]})); });
  // ---------- end walls, party walls, stacks ----------
  { const EZ=face('z',9.8),EN=flip(face('z',-9.8)),mx=(XM+XF)/2; const up=(F,kind,x0,x1,E)=>C.wall(F,x0,x1,0,E+3.9,kind,{...BR,top:x=>E+.7+Math.max(0,2.7*(1-Math.abs(x-mx)/((XF-XM)/2)))}); const W=[[4.3,3.9],[4.3,7.5],[4.3,11],[4.3,14.3]]; C.sash(EZ,W,1.1,2.0,{ny:4,k:.85}); C.wall(EZ,XM,XF,0,16.4+3.9,'stock',{...BR,holes:C.holes(W,1.1,2),top:x=>17.1+Math.max(0,2.7*(1-Math.abs(x-mx)/((XF-XM)/2)))}); C.wall(EZ,XB,XM,0,9.8,'stock',BR); up(EN,'red',XM,XF,13.2); C.wall(EN,XB,XM,0,6.4,'red',BR);
    [5.75].forEach(y=>C.stringcourse(EZ,XM,XF,y,{h:.3,d:.24})); C.quoins(XF,9.8,2.2,16,1,1,{h:.5,l:.65}); C.quoins(XF,-9.8,2.2,12.8,1,-1,{h:.5,l:.65}); block(XM+.1,XF-.4,3.0,3.32,13,17.1,m.slab); C.wall(flip(face('z',2.98)),XM,XF,13.4,20.2,'stock',{...BR,top:x=>17.1+Math.max(0,2.7*(1-Math.abs(x-mx)/((XF-XM)/2)))}); C.wall(flip(face('z',3.28)),XB,XM,5.8,9.8,'stock',BR);
    for(const [F,E] of [[EZ,17.1],[EN,13.9]]) for(const s of [-1,1]) for(let i=0;i<4;i++){ const p=t=>[mx+s*4.8*(1-t),E+.12+2.7*t]; F.bar(L,p(i/4),p((i+1)/4),.3,.3,shade(C.PORT[2],.06)); }
    // tall chimney breast on the end wall, then a stack on every party wall
    const a=-.6,b=2.2; block(a,b,9.8,10.65,0,18.4,m.slab); C.faces({x0:a,x1:b,z0:9.7,z1:10.65}).forEach(([F,s,t],i)=>{ if(i!==3) C.wall(F,s,t,0,18.4,'stock',BR); }); C.chim((a+b)/2,9.95,18,21.9,{w:3.0,d:1.3,pots:6,kind:'stock'}); C.chim(mx,3.15,17.8,22.0,{w:3.8,d:1.1,pots:8,kind:'stock'}); C.chim(mx,-3.3,14.6,18.9,{w:3.8,d:1.1,pots:8,kind:'red'}); C.chim(mx,-9.35,14.6,18.7,{w:3.4,d:1.0,pots:7,kind:'red'}); }
  mesh(L);
} });
}
