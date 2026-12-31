// British mansion block (gb-flats-prewar), 4 × 4 tiles, finished building only: the same plan as `flats-prewar`. Kept: the U round an entrance court open to the sunlit street,
// a taller nine-storey back range, two seven-storey wings, the lobby pavilion, the court railing, and one roof tower where the US house has its water tank.
// British: deep red brick with white stone courses, canted bays under rows of coped gables, purple slate with red ridges, white iron balconies, slate-capped turrets at the court corners.
{
const X0=-20.1, X1=19.9, Z0=-20.1, Z1=20, SX=-7, WN=-7.5, WS=7.5, GF=4.6, FH=3.4, EW=GF+6*FH-1.4, ES=GF+8*FH-1.8;
const Y6=[0,1,2,3,4,5].map(i=>GF+i*FH+1.75), Y8=[0,1,2,3,4,5,6,7].map(i=>GF+i*FH+1.7);
registerBuilding({ id:'gb-flats-prewar', name:'British Mansion Block', role:'Red-brick mansion flats round a court · 4 × 4 tiles', dist:120, ty:18, seed:199,
build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bush,tufts,unit,glaze,R,PI}=H, L=[], I=[], QL=[], LF=[], DK=[52,60,66];
  const X=p=>face('x',p), Z=p=>face('z',p), Xn=p=>flip(face('x',p)), Zn=p=>flip(face('z',p)), hit=(s,y,hs)=>hs.some(([a,b,c,d])=>s>a-.6&&s<b+.6&&y+1>c&&y-1<d);
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.8,DK); F.bb(QL,s-.28,s+.28,y-.12,y,.12,.74,[255,226,160]); }, end=()=>{ if(L.length) mesh(L); if(I.length) mesh(I); if(QL.length) mesh(QL,m.sign); if(LF.length) mesh(LF,m.leaf); };
  // a wall with rows of sashes: S along the wall, Y = middles, hs = holes for doors and bays
  const front=(F,a,b,y0,y1,kind,S,Y,{w=1.35,h=2.05,head='seg',hs=[],nx=2,ny=4,warm=.14,...o}={})=>{ const P=S.flatMap(s=>Y.map(y=>[s,y])).filter(p=>!hit(...p,hs)); C.sash(F,P,w,h,{head,nx,ny,warm,k:.95}); C.wall(F,a,b,y0,y1,kind,{holes:[...hs,...C.holes(P,w,h)],...o}); };
  // coped cross gable standing on wall F, its roof running dep metres back into the main roof
  const gab=(F,c,w,y,h,dep,{mat='welsh',cols=C.RED,kind='brick',n=2,round=1}={})=>{ const p=F.p,x=F.ax==='x'; C.seamroof({...(x?{x0:p-dep,x1:p,z0:c-w/2,z1:c+w/2,ax:'x'}:{x0:c-w/2,x1:c+w/2,z0:p-dep,z1:p,ax:'z'}),y,h,over:.4,kind:'gable',mat,gable:kind,gcols:cols,band:0}); C.gablend(F,c,w,y,h,{over:.4,n,round}); };
  // iron balcony: slab, posts, bars, rail
  const balc=(F,a,b,y,{d=1.3,q=C.IRONW,step=.36,h=1.05,sl=C.PORT[2]}={})=>{ F.bb(L,a,b,y-.26,y,0,d,shade(sl,.06)); F.bb(I,a,b,y+h,y+h+.12,d-.12,d,q); F.bb(I,a,b,y+.12,y+.2,d-.1,d-.02,q); [a,b].forEach(s=>{ F.bb(I,s-.06,s+.06,y+h,y+h+.12,0,d,q); F.bb(I,s-.07,s+.07,y,y+h,d-.14,d,q); }); const n=Math.round((b-a)/step); for(let i=1;i<n;i++){ const s=a+(b-a)*i/n; F.bb(I,s-.045,s+.045,y,y+h,d-.1,d-.02,q); } };
  const course=(F,a,b,top,n)=>{ for(let k=0;k<n;k+=1) C.stringcourse(F,a,b,GF+k*FH+.05,{h:k?.3:.55,d:k?.24:.45}); C.cornice(F,a,b,top+.05,{h:.85,d:.5,bs:.9}); };
  // one seen front: white stone ground floor, brick above, canted bays from the first floor to the eave under a coped gable
  const seen=(F,a,b,top,n,S,B,{hs=[],y0=0,gh=4.6,gw=7,dep=6,bal=[],Y=Y6}={})=>{ const H2=[...hs,...B.map(c=>[c-1.9,c+1.9,GF+.2,top+1])], y=Y.slice(0,n);
    if(!y0){ front(F,a,b,0,GF,'portland',[...S,...B],[2.4],{w:1.5,h:2.3,hs,warm:.25,head:'plain'}); } front(F,a,b,Math.max(GF,y0),top,'red',S,y0?y.filter(q=>q>y0+1):y,{hs:H2}); course(F,a,b,top,n);
    B.forEach(c=>{ C.canted(F,c,4.0,Math.max(GF,y0)+.1,top+.3,{d:1.15,kind:'red',floors:(y0?y.filter(q=>q>y0+1):y).map(q=>[q-.95,q+1.0]),warm:.16}); gab(F,c,gw,top+.35,gh,dep); }); C.wall(F,a,b,top-.1,top+.35,'red'); };
  // ---------- back range ----------
  block(X0,SX,Z0,Z1,0,ES,m.slab); { const r={x0:X0,x1:SX,z0:Z0,z1:Z1,y:ES,h:5.4,over:.5,kind:'gable',ax:'z',mat:'welsh',gable:'brick',gcols:C.RED};
    seen(X(SX),WN,WS,ES,8,[-5.8,5.8],[0],{Y:Y8,gw:8,gh:5,hs:[[-4.4,4.4,0,6]]}); [[Z0,WN],[WS,Z1]].forEach(([a,b])=>seen(X(SX),a,b,ES,8,[a+2,b-2],[(a+b)/2],{Y:Y8,y0:EW,gw:7}));
    seen(Z(Z1),X0,SX,ES,8,[-18.3,-13.55,-8.8],[],{Y:Y8}); C.gablend(Z(Z1),(X0+SX)/2,SX-X0,ES,5.4,{over:.5,n:3,round:1.6}); balc(Z(Z1),-15.2,-11.9,Y8[1]-1.1); [3,5,7].forEach(k=>balc(Z(Z1),-15.2,-11.9,Y8[k]-1.1));
    front(Xn(X0),Z0,Z1,0,ES,'red',C.spread(Z0,Z1,10),Y8,{}); front(Zn(Z0),X0,SX,0,ES,'red',C.spread(X0,SX,4),Y8,{}); C.seamroof(r);
    [[-13.5,-4.6],[-13.5,4.8],[-13.5,14]].forEach(([x,z])=>C.chim(x,z,ES+3.5,ES+8.6,{w:1.3,d:3.4,kind:'red',pots:6})); }
  // ---------- roof tower with a slate cap, where the US house has its tank ----------
  { const x=-13.5,z=-14,y=ES+1.5; C.box({x0:x-2.6,x1:x+2.6,z0:z-2.6,z1:z+2.6},y,ES+5.6,'red',{bands:[ES+4.6]}); C.faces({x0:x-2.6,x1:x+2.6,z0:z-2.6,z1:z+2.6}).forEach(([F,a,b])=>C.cornice(F,a,b,ES+5.7,{h:.6,d:.4,bs:.8})); C.oct(x,z,2.5,ES+5.6,ES+8.6,{kind:'red',cap:0,bands:[ES+6.4,ES+8],band:1}); C.seamroof({kind:'tent',x,z,r:2.6,n:8,y:ES+8.6,h:4.2,over:.45,mat:'welsh',cap:C.WELSH[2],fine:.8,band:0}); C.epi(x,ES+12.7,z,.8,C.GILTB); }
  // ---------- wings ----------
  const wing=(a,b,south)=>{ block(SX,X1,a,b,0,EW,m.slab); const c=(a+b)/2;
    seen(X(X1),a,b,EW,6,[a+1.5,b-1.5].filter(s=>Math.abs(s)>10),[c],{gw:9,gh:5.4,hs:[[c-1.5,c+1.5,0,4.2]]}); { const F=X(X1); C.fandoor(F,c,{w:1.6,h:2.7,q:C.DBLACK}); [-1,1].forEach(k=>{ lamp(F,c+k*2.3,3.4); [1,3,4].forEach(j=>0); }); }
    const F=south?Z(Z1):Z(WN); seen(F,SX,X1,EW,6,[-5.4,2.05,3.55,10.8,12.3,18.6],[-1.7,7.2,16].slice(0,3),{}); if(south) C.teamline(F,SX,X1,EW-1.1,{h:.36,d:.34}); C.teamline(X(X1),a,b,EW-1.1,{h:.36,d:.34});
    [1,2,3,4,5].forEach(k=>[[1.1,4.5],[9.8,13.2]].forEach(([p,q])=>balc(F,p,q,Y6[k]-1.1)));
    front(south?Zn(WS):Zn(Z0),SX,X1,0,EW,'red',C.spread(SX,X1,7),Y6,{});
    C.seamroof({x0:SX-3,x1:X1,z0:a,z1:b,y:EW,h:5.2,over:.45,kind:'gable',ax:'x',mat:'welsh',gable:'brick',gcols:C.RED,band:0}); [2.8,11.6].forEach(x=>C.chim(x,c,EW+3.4,EW+8.4,{w:1.3,d:3.4,kind:'red',pots:6}));
    const tz=south?WS+1.1:WN-1.1; C.oct(X1-1.2,tz,1.75,0,EW+2.6,{kind:'red',cap:0,bands:[GF,GF+FH,GF+2*FH,GF+3*FH,GF+4*FH,GF+5*FH,EW+2.2],slits:1}); C.seamroof({kind:'tent',x:X1-1.2,z:tz,r:1.85,n:8,y:EW+2.6,h:5.4,over:.35,mat:'welsh',cap:C.WELSH[2],fine:.7,band:0}); C.epi(X1-1.2,EW+7.9,tz,.7,C.GILTB); };
  wing(Z0,WN,0); wing(WS,Z1,1);
  // ---------- lobby pavilion, court, railing ----------
  { const o={x0:SX,x1:-1.8,z0:-4.2,z1:4.2}, F=X(-1.8); C.box(o,0,5.2,'portland',{hx:[[-1.7,1.7,0,4.6],...C.holes([[-3,2.4],[3,2.4]],1.3,2.4)],hz:C.holes([[-4.4,2.4]],1.5,2.4)}); C.sash(F,[[-3,2.4],[3,2.4]],1.3,2.4,{head:'plain',warm:.5}); C.sash(Z(4.2),[[-4.4,2.4]],1.5,2.4,{head:'plain',warm:.5}); C.fandoor(F,0,{w:2,h:2.8,q:C.DGREEN}); C.cornice(F,-4.2,4.2,5.3,{h:.8,d:.5,bs:.9}); C.cornice(Z(4.2),SX,-1.8,5.3,{h:.8,d:.5,bs:.9}); C.balustrade(F,-4.2,4.2,5.3,{h:1}); C.leadroof({x0:SX,x1:-2.4,z0:-3.8,z1:3.8},5.3,{par:{band:0,h:.2,b:.2}}); lamp(F,-1.9,3.6); lamp(F,1.9,3.6); }
  for(let x=-.6;x<X1;x+=1.3) for(let k=-1;k<1;k++) bb(L,x,x+1.24,0,.1,k*1.3+.03,k*1.3+1.27,shade(C.PORT[3],.18)); [-4.6,4.6].forEach(z=>{ C.box({x0:0,x1:17.6,z0:z-1.6,z1:z+1.6},0,.6,'red',{len:.8,h:.3}); for(let x=1.4;x<17;x+=2.2) bush(LF,x,.8,z,1.5,.6,2.2,8); });
  [-5.8,-1.7,1.7,5.8].forEach(z=>{ C.box({x0:18.6,x1:19.7,z0:z-.55,z1:z+.55},0,2.7,'red',{len:.6,h:.3}); bb(L,18.4,19.9,2.7,3.05,z-.75,z+.75,C.PORT[2]); L.push([at(new THREE.SphereGeometry(.45,10,8),19.15,3.4,z),C.PORT[2]]); }); [[-5.3,-2.2],[2.2,5.3]].forEach(([a,b])=>C.railings(19.15,a,19.15,b,{h:2}));
  C.pillarbox(20.4,-9.6,{k:1.3}); tufts([[-6.6,20.6],[19,20.7],[20.4,14.6]]); end();
} });
}
