// British stepped estate (gb-flats-terrace), 4 × 4 tiles, finished building only: the same plan as `flats-terrace`. Kept: two stepped blocks either side of a slot with the
// lobby, a terrace on the roof of every flat below, the stair and lift tower as the skyline feature.
// British: board-marked concrete of the 1960s, white upstands with planting, raking party walls running down the steps, a coloured front door on every deck, round concrete stair drums with slot windows.
{
const X0=-20, XE=20, Z0=-20, ZE=20, G=4.2, FH=3.3, SX=3.0, SZ=3.2, Y=k=>k?G+(k-1)*FH:0, x1=k=>XE-SX*k, BL=[{z0:-20,z1:k=>-3.2,n:10},{z0:3.2,z1:k=>ZE-SZ*Math.floor(k/2),n:7}], TOP=Y(10), TB=Y(7), KE=TOP+8.4;
const DOORS=[[164,34,32],[24,84,58],[222,160,44],[206,96,44],[36,38,40]], WHT=[[236,234,226],[226,223,213],[242,240,233]];
registerBuilding({ id:'gb-flats-terrace', name:'British Stepped Estate', role:'Concrete terraces with round stair drums · 4 × 4 tiles', dist:116, ty:16, seed:223,
build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,mesh,bb,bg,at,cy,GEO,shade,pick,face,block,bush,tufts,unit,glaze,R,PI}=H, L=[], I=[], QL=[], LF=[], DK=[52,60,66];
  const X=p=>face('x',p), Z=p=>face('z',p), Xn=p=>flip(face('x',p)), Zn=p=>flip(face('z',p)), hit=(s,y,hs)=>hs.some(([a,b,c,d])=>s>a-.6&&s<b+.6&&y+1>c&&y-1<d);
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.8,DK); F.bb(QL,s-.28,s+.28,y-.12,y,.12,.74,[255,226,160]); }, end=()=>{ if(L.length) mesh(L); if(I.length) mesh(I); if(QL.length) mesh(QL,m.sign); if(LF.length) mesh(LF,m.leaf); };
  let dn=0;
  // one storey of concrete: broad windows in white frames, one coloured door per flat of 6.3 m
  const storey=(F,a,b,y,h,{door=1,far=0}={})=>{ const n=Math.max(1,Math.round((b-a)/(far?3.4:5.6))),u=(b-a)/n,hs=[]; for(let i=0;i<n;i++){ const s=a+i*u; if(far){ glaze(F,s+.8,s+u-.8,y+1,y+h-.8,2,1,{warm:.1,fr:0}); hs.push([s+.7,s+u-.7,y+.9,y+h-.7]); continue; }
      glaze(F,s+2.05,s+u-.6,y+.95,y+h-.75,4,1,{warm:.14,fr:0}); [[s+1.9,s+u-.45,y+.8,y+.95],[s+1.9,s+u-.45,y+h-.75,y+h-.6]].forEach(q=>F.bb(L,...q,0,.26,WHT[2])); [s+1.98,s+u-.52].forEach(e=>F.bb(L,e-.09,e+.09,y+.8,y+h-.6,0,.24,WHT[2])); hs.push([s+1.85,s+u-.4,y+.75,y+h-.55]);
      if(door){ const q=DOORS[dn++%5]; F.bb(L,s+.5,s+1.65,y+.05,y+2.55,0,.1,WHT[2]); F.bb(L,s+.6,s+1.55,y+.1,y+2.45,.1,.18,shade(q,.08)); F.bb(L,s+.8,s+1.35,y+1.4,y+2.2,.18,.22,[70,90,94]); hs.push([s+.45,s+1.7,y,y+2.6]); } }
    C.wall(F,a,b,y+.03,y+h-.03,'board',{th:h/3,holes:hs}); };
  // white upstand with planting on the terrace edge
  const upst=(F,a,b,y,plant=1)=>{ const n=Math.max(1,Math.round((b-a)/2.1)); for(let i=0;i<n;i++) F.bb(L,a+(b-a)*i/n+.03,a+(b-a)*(i+1)/n-.03,y-.5,y+1.15,-.35,.34,shade(pick(WHT),.08)); F.bb(L,a,b,y-.62,y-.5,-.2,.2,[60,58,54]); if(plant){ F.bb(L,a+.2,b-.2,y,y+1.0,-.95,-.4,shade(C.BOARD[1],.1)); const k=Math.round((b-a)/2); for(let i=0;i<k;i++) if(R()<.75){ const s=a+(b-a)*(i+.5)/k,[px,,pz]=C.P3(F,s,0,-.6); bush(LF,px,y+1.15,pz,F.ax==='x'?.4:1.3,.4,F.ax==='x'?1.3:.4,3); } } };
  BL.forEach(({z0,z1,n},bi)=>{ for(let k=0;k<n;k++){ const y=Y(k),h=k?FH:G,xa=x1(k),za=z1(k),top=k===n-1,ys=y+h,FX=X(xa),FZ=Z(za); block(X0,xa,z0,za,y,ys,m.slab); storey(FX,z0,za,y,h); storey(FZ,X0,xa,y,h,{door:0}); storey(Xn(X0),z0,za,y,h,{far:1}); storey(Zn(z0),X0,xa,y,h,{far:1});
    upst(FX,z0,za,ys,!top); upst(FZ,X0,xa,ys,!top&&z1(k+1)<za); [Xn(X0),Zn(z0)].forEach((F,i)=>F.bb(L,i?X0:z0,i?xa:za,ys-.5,ys+.2,0,.3,shade(WHT[1],.06)));
    if(k===0||top){ C.teamline(FX,z0+.2,za-.2,ys-.14,{h:.34,d:.4}); C.teamline(FZ,X0+.2,xa-.2,ys-.14,{h:.34,d:.4}); }
    const xb=top?X0:x1(k+1),zb=top?z0:z1(k+1); for(let x=(top?X0+.3:xb+.05);x<xa-1.1;x+=1.5) for(let z=z0+.15;z<za-.6;z+=1.7) bb(L,x+.03,Math.min(xa-.4,x+1.47),ys,ys+.1,z+.03,Math.min(za-.4,z+1.67),shade(pick(C.BOARD),.2)); if(!top&&zb<za) for(let x=X0+.15;x<xb;x+=1.7) for(let z=zb+.05;z<za-.6;z+=1.5) bb(L,x+.03,x+1.67,ys,ys+.1,z+.03,z+1.47,shade(pick(C.BOARD),.2));
    // raking party walls run down the steps like a staircase of concrete fins
    if(!top){ const f=(bi?[z0+.3,z0+5.9]:[z0+.3,z0+5.6,z0+11.2,-3.5]); f.forEach(z=>{ if(z>zb) return; const F=face('z',z); C.prism(L,F,[[xb-.1,ys],[xa+.1,ys],[xa+.1,ys+1.5],[xb-.1,ys+FH+1.3]],-.24,.24,shade(pick(C.BOARD),.12)); F.bar(L,[xb-.1,ys+FH+1.35],[xa+.1,ys+1.55],.2,.36,shade(WHT[1],.05)); F.bar(L,[xb-.1,ys+FH+1.35],[xa+.1,ys+1.55],.2,-.05,shade(WHT[1],.05)); }); } } });
  // ---------- roofs ----------
  H.unit(-16,TOP+.1,-15.6,2.4,1.2,2.8,2); H.unit(-12,TOP+.1,-8,2.2,1.1,2.4,1); { const S=[]; for(let i=0;i<2;i++) for(let j=0;j<5;j++) bb(S,-17+i*1.6,-15.6+i*1.6,TOP+.5,TOP+.64,-12.4+j*1.5,-11+j*1.5,shade([92,128,138],.25)); mesh(S,m.pane); } { const r=[-15,-10.6,-6.2]; r.forEach(x=>{ C.box({x0:x-1.2,x1:x+1.2,z0:5,z1:8.4},TB,TB+1.9,'board'); bb(L,x-1.4,x+1.4,TB+1.9,TB+2.2,4.8,8.6,WHT[1]); }); H.unit(-2,TB+.1,6.4,2.2,1.1,2.4,1); }
  // ---------- stair drums: board-marked concrete, slot windows, white lids ----------
  const drum=(x,z,r,y0,y1,{band=1,a0=0}={})=>{ add(new THREE.CylinderGeometry(r-.05,r-.05,y1-y0,24),m.slab,x,(y0+y1)/2,z); C.surf(C.ringmap(x,z,r,r,y0,y1),Math.round(r*7),Math.round((y1-y0)/1.65),{cols:C.BOARD.map(q=>C.K(q,1.12)),mid:p=>[x,p[1],z],v:.12,gap:.06}); for(const e of [.5,2.6,-1]) for(let y=y0+1.2;y<y1-3;y+=FH) L.push([at(GEO(.95,2.5,.3),x+Math.sin(e)*(r+.08),y+1.1,z+Math.cos(e)*(r+.08),0,e,0),WHT[1]],[at(GEO(.6,2.1,.4),x+Math.sin(e)*(r+.08),y+1.1,z+Math.cos(e)*(r+.08),0,e,0),[34,46,50]]); L.push([at(cy(r+.4,r+.4,.6,28),x,y1+.2,z),WHT[1]],[at(cy(r-.3,r-.3,.5,24),x,y1+.7,z),C.BOARD[1]]); if(band) C.teamring(x,z,r+.1,y1-1,{h:.5}); };
  block(-20,-9.6,-3.2,3.2,0,TOP+2,m.slab); [Xn(-20)].forEach(F=>C.wall(F,-3.2,3.2,0,TOP+2,'board')); C.wall(X(-9.6),-3.2,3.2,G,TOP+2,'board'); C.wall(Z(3.2),-20,-9.6,TB,TOP+2,'board'); bb(L,-20.2,-9.4,TOP+2,TOP+2.5,-3.4,3.4,WHT[1]);
  drum(-10.4,.2,3.6,G,KE); drum(-16.6,-.4,2.7,TOP,KE-3.4,{band:0}); L.push([bg([-16.6,KE-3,-.4],[-16.6,KE+3.6,-.4],.1,.05,6),[210,214,214]]); drum(XE-6.4,0,2.9,0,Y(4)+1.2,{a0:.3});
  // walkway bridges across the slot, lobby under them
  [2,3].forEach(k=>{ const y=Y(k); bb(L,-6.8,XE-9,y-.3,y,-1.1,1.1,shade(C.BOARD[2],.1)); [-1.1,1.1].forEach(z=>{ for(let x=-6.8;x<XE-9.2;x+=2.5) bb(L,x+.03,Math.min(XE-9,x+2.47),y-.5,y+1.1,z-.13,z+.13,shade(pick(WHT),.08)); }); }); block(-9.6,XE-5,-3.2,3.2,0,G-.4,m.slab); glaze(X(XE-5),-3,3,.2,3.2,4,2,{warm:.4}); bb(L,-9.6,XE-3.4,G-.6,G-.1,-3.2,3.2,shade(WHT[1],.05)); for(let x=-9;x<XE-4.6;x+=2) bb(L,x+.03,x+1.97,G-.1,G,-3,3,shade(pick(C.BOARD),.2));
  tufts([[XE+.6,-19],[XE+.6,10],[0,ZE+.6],[-16,ZE+.6]]); end();
} });
}
