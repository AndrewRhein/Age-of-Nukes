// British tank factory (gb-mill), 4 × 4 tiles, finished building only: the same plan as `mill`. Kept: long glass-roofed production hall, tall assembly bay with a
// tank rolling out of its striped door, three stacks behind it, the tower crane lifting a turret (named `slew`), the workshop block with its shutter.
// British: Victorian railway works. Red mill fronts with rows of arched windows and white courses, iron-and-glass train-shed vaults with a radial fan of
// glass at every end in place of the saw teeth, square brick chimneys with flared caps, a yellow London-brick workshop, a Challenger-like tank.
{
const PI=Math.PI;
const AX0=-16, AX1=4, AZ0=-15, AZ1=14.9, AE=16.4, AR=5.9;              // production hall: walls, eaves, rise of its two vaults
const BX0=4, BX1=16, BZ0=-16, BZ1=-.4, BE=17, BR=6.6, DZ=[-13,-3.4], DH=11;  // assembly bay: eaves, rise of its vault, tank door
const WX0=4, WX1=15, WZ0=-.4, WZ1=14, WH=13.2;                          // workshop and offices
const STACKS=[[6.2,-17.75,42,2.5],[9.7,-17.75,36,2.35],[13,-17.75,30.5,2.2]];  // chimneys: x, z, height, width at the foot
const CX=9.4, CZ=3.6, CY0=14, CY1=31, JIB=9.2, TX=15.2, ZC=(DZ[0]+DZ[1])/2;
const DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'gb-mill', name:'British Tank Factory', role:'Builds and repairs tanks · 4 × 4 tiles', dist:100, ty:14, seed:81,
// the tower crane slews as in `mill`: about thirty-five degrees over the workshop roof and back.
anim:{ frames:16, fps:5, run(root,t){ root.getObjectByName('slew').rotation.y=-.3*(1-Math.cos(2*Math.PI*t)); } },

build(H){
  const C=GB(H), {flip}=C, {THREE,add,root,m,V,at,bg,bar,bx,shade,bb,pick,face,hazard,shutter,unit,mesh,GEO,block,lattice,pipe,RED,BLU,YEL,drum,cont,rounds,wheel,barrier,tufts,forklift,STEEL}=H, L=[],Q=[];
  const lampAt=(F,s,y)=>{ F.bb(L,s-.4,s+.4,y,y+.3,0,.95,DK); F.bb(Q,s-.32,s+.32,y-.12,y,.12,.88,LT); };

  // ---------- production hall: mill front, two train-shed vaults side by side ----------
  { block(AX0,AX1,AZ0,AZ1,0,AE,m.slab); const FZ=face('z',AZ1),D=[-10.2,-2.8,0,6.1]; C.millfront(FZ,AX0,AX1,0,AE-.9,{nx:5,ny:3,w:2.5,holes:[D],warm:.18}); C.millfront(flip(face('x',AX0)),AZ0,AZ1,0,AE-.9,{nx:7,ny:3,w:2.5}); C.wall(flip(face('z',AZ0)),AX0,AX1,0,AE,'red',{bands:C.courses(0,AE,4)}); C.wall(flip(face('x',AX0)),AZ0,AZ1,AE-.9,AE,'red'); C.wall(FZ,AX0,AX1,AE-.9,AE,'red');
    shutter(FZ,-9.6,-3.4,.1,5.4,C.DGREEN); hazard(FZ,-10.2,-9.6,0,5.4,0,.6,1); hazard(FZ,-3.4,-2.8,0,5.4,0,.6,1); FZ.bx(-10.3,-2.7,5.4,6.1,0,.8,m.slab);
    const c=(AX0+AX1)/2; [[AX0,c],[c,AX1]].forEach(([a,b])=>C.trainshed({x0:a+.15,x1:b-.15,z0:AZ0+.4,z1:AZ1,y:AE,h:AR,ax:'z',ends:'+-',glass:.68,band:0,over:.3,spokes:8,ribs:2.5})); C.teamline(FZ,AX0,AX1,AE-.5,{h:.4,d:.72}); block(c-.4,c+.4,AZ0,AZ1,AE-.1,AE+.4,m.deck); C.wall(face('x',AX1),BZ1,AZ1,WH,AE,'red',{bands:[AE-1.6]}); }

  // ---------- tall assembly bay: open tank door, the name, the great glass fan ----------
  { const F=face('x',BX1),B=face('z',BZ1),x0=BX0,x1=BX1; [[BZ0,DZ[0]],[DZ[1],BZ1]].forEach(([a,b])=>bx(x1-.5,x1,0,BE,a,b,m.slab)); bx(x1-.5,x1,DH,BE,DZ[0],DZ[1],m.slab); bx(x0,x1,0,BE,BZ0,BZ0+.4,m.slab); bx(x0,x1-.02,0,BE,BZ1-.4,BZ1,m.slab); bx(x0,x0+.4,0,BE,BZ0,BZ1,m.slab); bx(x0,x1,BE-.3,BE,BZ0,BZ1,m.deck);
    bx(x0+.4,x1+.2,0,.16,BZ0+.4,BZ1-.4,m.inC); bx(x0+.42,x0+.6,.1,BE-.4,BZ0+.4,BZ1-.4,m.inC); bx(x0+.5,x1-.5,.1,BE-.4,DZ[0]-1.2,DZ[0]-1,m.inC); { const K=[]; for(let i=0;i<3;i++) bb(K,6.75+i*3,7.25+i*3,DH+.4,DH+.9,BZ0+.4,BZ1-.4,[190,140,40]); mesh(K,m.inS); [-11,-8.2,-5.4].forEach(z=>bx(6,15,DH+.2,DH+.45,z-.2,z+.2,m.lamp)); }
    hazard(F,DZ[0]-.8,DZ[0],0,DH,-.2,.7,1); hazard(F,DZ[1],DZ[1]+.8,0,DH,-.2,.7,1); F.bx(DZ[0]-1,DZ[1]+1,DH,DH+.75,-.1,.95,m.steel); shutter(F,DZ[0],DZ[1],DH-2.2,DH,C.DGREEN);
    C.wall(F,BZ0,BZ1,0,BE,'red',{bands:C.courses(0,BE,1.85),holes:[[DZ[0]-.8,DZ[1]+.8,0,DH+.75]]}); [BZ0+.75,BZ1-.75].forEach(s=>{ C.wall(F,s-.75,s+.75,0,BE,'red',{bands:C.courses(0,BE,1.85),d0:.05,d1:.6}); }); C.wall(B,x0,x1,13.6,BE,'red',{bands:C.courses(13,BE,1.85)}); C.wall(flip(face('z',BZ0)),x0,x1,0,BE,'red',{bands:C.courses(0,BE,1.85)}); C.wall(flip(face('x',x0)),BZ0,BZ1,AE,BE,'red');
    C.hsign(face('x',x1+.5),ZC,14.15,'TANK WORKS',{size:1.62,pad:.5}); C.trainshed({x0:x0+.2,x1,z0:BZ0+.1,z1:BZ1-.1,y:BE,h:BR,ax:'x',ends:'+-',glass:.66,ribs:2.4,over:.35,spokes:11,band:0}); C.teamline(F,BZ0,BZ1,BE-.72,{h:.44,d:.7}); C.teamline(B,x0,x1,BE-.6,{h:.4,d:.4});
    { const p=(k,t)=>[]; [BZ0+.75,BZ1-.75].forEach(z=>{ C.box({x0:x1-1.1,x1:x1+.65,z0:z-.85,z1:z+.85},BE,BE+2.4,'red',{len:.8}); C.oct(x1-.22,z,.95,BE+2.4,BE+3.0,{kind:C.PORT,cap:'spire',ch:1.7,slits:0,n:4}); }); } [-13.9,-8.2,-2.6].forEach(s=>lampAt(F,s,12.4)); }

  // ---------- workshop and offices: yellow London brick, wide arched windows, lead roof ----------
  { const FX=face('x',WX1),FZ=face('z',WZ1); block(WX0,WX1,WZ0,WZ1,0,WH,m.slab); C.millfront(FX,WZ0,WZ1,0,WH-.7,{nx:4,ny:3,w:2.3,kind:'stock',holes:[[.4,6.8,0,6.4]],warm:.25,corbel:0}); C.millfront(FZ,WX0,WX1,0,WH-.7,{nx:3,ny:3,w:2.3,kind:'stock',warm:.28,corbel:0}); [FX,FZ].forEach((F,i)=>{ const a=i?WX0:WZ0,b=i?WX1:WZ1; C.wall(F,a,b,WH-.7,WH+.9,'stock'); C.cornice(F,a,b,WH+.95,{h:.95,d:.6,bs:.9,e1:1}); H.trim(F,a+.1,b+.1,WH-.1,.5); });
    shutter(FX,1,6.2,.1,5.6,[172,60,44]); hazard(FX,.4,1,0,5.6,0,.55,1); hazard(FX,6.2,6.8,0,5.6,0,.55,1); FX.bx(.2,7,5.6,6.3,0,.9,m.slab); bx(WX0,WX1,WH,WH+.4,WZ0,WZ1,m.deck); { const S=[]; for(let i=0;i<6;i++) bb(S,WX0+.3+i*1.75+.04,WX0+.3+(i+1)*1.75-.04,WH+.4,WH+.52,WZ0+.2,WZ1-.3,shade(pick(C.LEAD),.16)); mesh(S); }
    [[1.9,11.6]].forEach(([a,z])=>{ unit(12.6,WH+.5,z,2.8,1.4,3); unit(6.6,WH+.5,z,2.4,1.2,2.4); }); C.chim(5.4,1.6,WH,WH+4.2,{w:1,d:2.2,kind:'stock'}); [.1,7.4].forEach(s=>lampAt(FX,s,7)); }

  // ---------- square chimneys with flared caps ----------
  STACKS.forEach(([x,z,h,w])=>C.millstack(x,z,h,w,{taper:.7}));

  // ---------- tower crane on the workshop roof, turret on the hook ----------
  { const X=CX,Z=CZ,y1=CY1,K=[],J=[],Y=[222,160,38]; lattice(K,[X,CY0,Z],[X,y1,Z],[1,0,0],[0,0,1],.85); bb(K,X-1.5,X+1.5,CY0-.7,CY0+.4,Z-1.5,Z+1.5,[140,138,130]); mesh(K); const n0=root.children.length; lattice(J,[X-6.5,y1+1,Z],[X+JIB,y1+1,Z],[0,1,0],[0,0,1],.85); [[X+JIB-1,y1+1.6],[X-5.4,y1+1.6]].forEach(q=>J.push([bg([X,y1+5,Z],[q[0],q[1],Z],.08,.08,4),[60,54,44]])); [-.7,.7].forEach(o=>J.push([bg([X+o,y1+1.6,Z],[X,y1+5,Z],.14,.14,4),Y])); mesh(J);
    bx(X-6.6,X-4.6,y1-1.2,y1+.8,Z-.9,Z+.9,m.slab); bx(X+.8,X+2.3,y1-1.7,y1+.2,Z+.5,Z+2,m.yel); bx(X+1,X+2.4,y1-1.3,y1-.4,Z+.7,Z+2.1,m.signG); const hx=X+JIB-1.4,ty=16.5; bx(hx-.7,hx+.7,y1-.2,y1+.3,Z-.7,Z+.7,m.dark); [-.25,.25].forEach(o=>bar([hx+o,ty+3,Z],[hx+o,y1,Z],.08,m.dark,4)); bx(hx-.5,hx+.5,ty+2.6,ty+3.4,Z-.35,Z+.35,m.yel); [[-1,-.9],[1,-.9],[-1,.9],[1,.9]].forEach(([a,b])=>bar([hx+a,ty+.95,Z+b],[hx,ty+2.7,Z],.06,m.dark,4)); const t=C.turret(); t.scale.setScalar(1.25); t.position.set(hx,ty,Z); t.rotation.y=PI/2;
    const G=H.group(X,0,Z); G.name='slew'; root.children.slice(n0).filter(o=>o!==G).forEach(o=>{ o.position.x-=X; o.position.z-=Z; G.add(o); }); }

  // ---------- the finished tank, slabs, stores along the walls ----------
  C.tank(TX,ZC,0,{aim:PI}).scale.setScalar(1.2); { const S=[]; for(let i=0;i<4;i++) for(let j=0;j<2;j++) bb(S,16.1+j*2.3,18.3+j*2.3,0,.14,DZ[0]+i*2.4+.05,DZ[0]+(i+1)*2.4-.1,shade([150,146,136],.3)); for(let i=0;i<5;i++) bb(S,15.1,17.2,0,.13,1+i*1.04+.03,1+(i+1)*1.04-.03,shade([150,146,136],.3)); mesh(S); }
  const P=[]; [[16.1,-2.1,RED],[16.2,8.3,BLU],[17.2,8.9,YEL],[3,15.9,RED],[1.8,15.9,BLU]].forEach(q=>drum(P,...q)); cont(-13.2,0,16.4,[34,84,60]); cont(8.6,0,16.1,[150,44,36]); rounds(P,16.6,11); rounds(P,16.8,13.4); wheel(P,-1,16.1,4); wheel(P,17.6,-14.8,3); mesh(P); forklift(17.6,3.6,PI/2); [[18.4,11.8,-.04]].forEach(q=>barrier(...q));
  lampAt(face('z',AZ1),-12.6,5.6); lampAt(face('z',AZ1),-.4,5.6); mesh(L); mesh(Q,m.sign); tufts([[-15.8,15.5],[3.6,15.4],[16.6,-15.9],[18.2,10]]);
} });
}
