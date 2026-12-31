// British officers' college (gb-academy), 4 × 4 tiles, finished building only: the same plan as `academy`. Kept: parade front with its portico in the sun, lecture
// hall under a roof that sweeps up behind it, glazed link, classroom wing, rappelling tower with balconies and ropes as the skyline, the gun on its plinth, the flag.
// British: a Georgian college. Yellow London brick with white sashes, a white eight-column portico with a plain attic and its clock, slate roof with rows of pots,
// lead over the lecture hall, and a round grey castle tower to climb.
{
const FX0=5, FX1=14, FZ0=-12, FZ1=21, FL=4.6, FB=1.2, FE=FB+3*FL;                 // parade front block
const PZ0=-1.5, PZ1=10.5, PX=19.4, PE=FE+.2, ZC=(PZ0+PZ1)/2;                      // portico
const HX0=-20.5, HX1=4.6, HZ0=-1, HZ1=20.5, HL=8, HH=16.5;                        // lecture hall
const hy=x=>HL+(HH-HL)*Math.sin(Math.min(1,Math.max(0,(HX1-x)/(HX1-HX0)))*Math.PI/2);
const WX0=-20.6, WX1=9.4, WZ0=-20.6, WZ1=-12.6, WFL=3.8, WE=1.0+4*WFL;            // classroom wing
const KX0=-20.5, KX1=4.6, KZ0=-12.6, KZ1=-1, KE=8.4;                              // glazed link
const TX=13.7, TZ=-17.7, TR=3.75, TE=33.2, TOP=[3.8,9.4,15,20.6,26.2];            // climbing tower: middle, radius, wall walk, drill openings
const DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'gb-academy', name:'British Military Academy', role:'Trains officers and elite infantry · 4 × 4 tiles', dist:114, ty:13, seed:79,

build(H){
  const C=GB(H), {flip}=C, {THREE,add,m,PI,cy,at,bg,bb,shade,pick,face,unit,mesh,GEO,block,flag,YEL,tufts}=H, W=C.PORT[2], L=[],Q=[];
  const lamp=(F,s,y)=>{ F.bb(L,s-.35,s+.35,y,y+.28,0,.85,DK); F.bb(Q,s-.28,s+.28,y-.12,y,.12,.78,LT); }, all=(S,Y)=>S.flatMap(s=>Y.map(y=>[s,y]));
  // a Georgian front: white channelled ground floor, brick above, sashes, white strings and cornice
  const front=(F,a,b,y1,S,Y,w,h,{foot=0,hs=[],head='flat'}={})=>{ const P=all(S,Y), HO=[...hs,...C.holes(P,w,h)]; C.sash(F,P,w,h,{head,nx:2,ny:4,k:.95}); if(foot) C.wall(F,a,b,0,foot,'stucco',{holes:HO}); C.wall(F,a,b,foot,y1,'stock',{holes:HO}); if(foot) C.stringcourse(F,a,b,foot+.15,{h:.4,d:.36}); C.cornice(F,a,b,y1+.05,{h:.85,d:.55,bs:.9}); };

  // ---------- parade front ----------
  { const FX=face('x',FX1), FZ=face('z',FZ1), Y=[0,1,2].map(f=>FB+f*FL+2.3), hs=[[PZ0-.6,PZ1+.6,0,FE]], foot=FB+FL-.1; block(FX0,FX1,FZ0,FZ1,0,FE,m.slab);
    front(FX,FZ0,FZ1,FE,[-10.4,-7.6,-4.8,13.8,16.6,19.4],Y,1.5,2.7,{foot,hs}); front(FZ,FX0,FX1,FE,[6.9,9.5,12.1],Y,1.5,2.7,{foot}); front(flip(face('x',FX0)),FZ0,FZ1,FE,[-10,-7,-4],Y,1.5,2.7,{foot}); C.wall(flip(face('z',FZ0)),FX0,FX1,0,FE,'stock');
    [[FX,FZ0,FZ1],[FZ,FX0,FX1],[flip(face('x',FX0)),FZ0,FZ1],[flip(face('z',FZ0)),FX0,FX1]].forEach(([F,a,b],i)=>{ C.balustrade(F,a,b,FE+.1,{h:1.3}); if(i<2) C.teamline(F,a,b,FE-1.15,{h:.4}); });
    const S=[]; for(let i=0;i<5;i++) for(let j=0;j<11;j++) bb(S,FX0+.4+i*1.64+.04,FX0+.4+(i+1)*1.64-.04,FE,FE+.14,FZ0+.4+j*2.93+.03,FZ0+.4+(j+1)*2.93-.03,shade(pick(C.LEAD),.16)); mesh(S); unit(8.2,FE+.12,-5.6,2.6,1.2,2.8,1);
    [-9.6,13.4,17.8].forEach(z=>C.chim(7.2,z,FE,FE+4.2,{w:1.1,d:3,pots:5})); [-6.2,15.2].forEach(z=>lamp(FX,z,FB+FL-.75)); C.railings(FX1+1.3,12.6,FX1+1.3,FZ1-.2,{h:1.3}); C.railings(FX1+1.3,FZ0+.2,FX1+1.3,-3.2,{h:1.3}); }

  // ---------- portico: eight white columns, deep entablature with the name, square attic with the clock ----------
  { const F=face('x',PX),za=PZ0-1.3,zb=PZ1+1.3; block(FX1,PX,PZ0-1.2,PZ1+1.2,0,FB,m.slab); C.wall(F,PZ0-1.2,PZ1+1.2,0,FB,'portland',{h:.6}); C.wall(face('z',PZ1+1.2),FX1,PX,0,FB,'portland',{h:.6});
    const S=[]; for(let i=0;i<4;i++) for(let k=0;k<6;k++) bb(S,PX,PX+.32*(4-i),FB*i/4,FB*(i+1)/4,PZ0-.4+k*2.13+.02,PZ0-.4+(k+1)*2.13-.02,shade(C.PORT[1],.08)); [PZ0-1.2,PZ1+1.2].forEach(z=>bb(S,PX-.2,PX+1.3,0,FB+.5,z-.35,z+.35,shade(W,.05))); mesh(S);
    { const G=face('x',FX1),P=[-.4,2.3,4.5,6.7,9.4]; G.bx(PZ0-.6,PZ1+.6,FB,FE,-.3,0,m.slab); const W1=[...P.map(s=>[s,FB+FL+2.4]),...P.map(s=>[s,FB+2*FL+2.1])],W0=[-.4,2,7,9.4].map(s=>[s,FB+2.3]); C.sash(G,[...W1,...W0],1.3,2.6,{head:'plain',nx:2,warm:.4}); C.fandoor(G,4.5,{w:1.9,h:2.7,y0:FB,q:C.DBLACK,steps:0}); C.wall(G,PZ0-.6,PZ1+.6,FB,FE,'stucco',{holes:[...C.holes([...W1,...W0],1.3,2.6),[3,6,FB,FB+4.4]]}); }
    const K=[],r=.6; for(let i=0;i<8;i++){ const z=PZ0-.55+i*(PZ1-PZ0+1.1)/7,n=9,h=(PE-FB-.8)/n; for(let j=0;j<n;j++) K.push([at(cy(r-.012*(j+1),r-.012*j,h-.05,14),PX-1,FB+.4+(j+.5)*h,z),shade(pick(C.PORT),.08)]); bb(K,PX-1.75,PX-.25,FB,FB+.4,z-.74,z+.74,W); bb(K,PX-1.75,PX-.25,PE-.35,PE,z-.74,z+.74,W); K.push([at(cy(.74,.56,.3,14),PX-1,PE-.5,z),W]); }
    const x0=FX1-.2,x1=PX+.15; block(x0,x1-.05,za,zb,PE,PE+3.1,m.slab); C.wall(face('x',x1),za,zb,PE+.4,PE+2.5,'portland'); C.wall(face('z',zb),x0,x1,PE+.4,PE+2.5,'portland'); C.wall(flip(face('z',za)),x0,x1,PE+.4,PE+2.5,'portland'); bb(K,x0,x1+.2,PE,PE+.4,za-.15,zb+.15,W); bb(K,x0,x1+.3,PE+2.5,PE+2.75,za-.3,zb+.3,C.PORT[1]); bb(K,x0,x1+.6,PE+2.75,PE+3.1,za-.6,zb+.6,W); mesh(K);
    C.hsign(face('x',x1+.1),ZC,PE+1.45,'OFFICER SCHOOL',{size:1.12,pad:.4}); C.teamline(face('z',zb),x0,x1,PE+1.45,{h:.4});
    // attic with the clock, the flag behind it
    const o={x0:FX1-1.4,x1:PX-.7,z0:ZC-3.6,z1:ZC+3.6},y0=PE+3.1,y1=y0+4.2,A=face('x',o.x1); C.box(o,y0,y1,'portland',{hx:[[ZC-1.9,ZC+1.9,y0+.2,y1-.2]]}); C.dial(A,ZC,y0+2.05,1.5); C.faces(o).forEach(([G,a,b])=>C.cornice(G,a,b,y1+.1,{h:.8,d:.55,bs:.9})); C.teamline(face('z',o.z1),o.x0,o.x1,y1-1.4,{h:.36}); mesh([[at(GEO(o.x1-o.x0+.3,.16,7.5),(o.x0+o.x1)/2,y1+.12,ZC),C.LEAD[0]],[at(GEO(o.x1-o.x0-1.6,.5,5),(o.x0+o.x1)/2,y1+.4,ZC),W]]); flag(PX-3.6,ZC,6.6,y1+.5,.8); }

  // ---------- lecture hall: lead roof with standing seams, tall arched windows on the shaded side ----------
  { const P=[]; for(let i=0;i<=12;i++){ const x=HX1-(HX1-HX0)*i/12; P.push([x,hy(x)]); } H.extrude([[HX0,0],[HX1,0],...P],HZ1-HZ0,m.slab,(HZ0+HZ1)/2,H.root,0);
    const z0=HZ0-.6,z1=HZ1+.7,xa=HX1+1.2,f=(u,v)=>{ const x=xa+(HX0-.3-xa)*v; return [x,hy(x)+.28-(x>HX1?(x-HX1)*.5:0),z0+(z1-z0)*u]; },n=14; C.surf(f,n,11,{cols:C.LEAD,mid:p=>[p[0]-3,p[1]-8,p[2]],t:.14,v:.2,stag:0});
    const R=[]; for(let i=0;i<=n;i++) for(let j=0;j<11;j++){ const a=f(i/n,j/11),b=f(i/n,(j+1)/11),k=i===0||i===n?.3:.13; a[1]+=.14; b[1]+=.14; R.push([bg(a,b,k,k,4),shade(i===0||i===n?W:C.LEAD[2],.08)]); }
    [[-9.6,3.2],[-9.6,9.8],[-9.6,16.4]].forEach(([x,z])=>{ bb(R,x-1.1,x+1.1,hy(x),hy(x)+1.3,z-1.5,z+1.5,W); for(let i=0;i<3;i++) R.push([at(GEO(2.0,.12,.9),x,hy(x)+1.4,z-1+i),shade(pick(C.GLASSC),.2)]); }); mesh(R);
    const FZ=face('z',HZ1),top=x=>hy(x)-.1,A=[[-17.6,1.6,10.6],[-13.2,1.6,10],[-8.8,1.6,9],[-4.4,1.6,7.6]]; A.forEach(([s,y,h])=>C.archwins(FZ,[[s,y]],2.3,h,{cols:C.STOCK,nx:3})); const hs=[...A.map(([s,y,h])=>[s-1.2,s+1.2,y,y+h]),[-1.2,2.0,0,4.3]];
    C.wall(FZ,HX0,HX1,0,HH,'stock',{top,holes:hs}); [-19.9,-15.4,-11,-6.6,-2.1,4.0].forEach(s=>C.wall(FZ,s-.5,s+.5,0,hy(s)-.8,'stock',{len:1,d0:.05,d1:.5})); C.wall(flip(face('x',HX0)),HZ0,HZ1,0,HH,'stock',{bands:C.courses(0,HH,4)}); C.wall(face('x',HX1),FZ1-.6,HZ1,0,HL,'stock'); C.wall(flip(face('z',HZ0)),HX0,HX1,KE-.6,HH,'stock',{top});
    C.fandoor(FZ,.4,{w:1.7,h:2.6,q:C.DGREEN}); for(let i=0;i<12;i++){ const x=HX0+i*(HX1-HX0)/12,q=x+(HX1-HX0)/12; FZ.bar(L,[x,hy(x)-.35],[q,hy(q)-.35],.55,.6,shade(W,.06)); } C.teamline(FZ,HX0,HX1,.95,{h:.4,d:.5}); lamp(FZ,3.2,4); }

  // ---------- link: a glass vault between hall and wing ----------
  { block(KX0,KX1,KZ0,KZ1,0,KE-.6,m.slab); C.wall(face('x',KX1),KZ0,KZ1,0,KE-.6,'stock'); C.wall(flip(face('x',KX0)),KZ0,KZ1,0,KE-.6,'stock'); C.trainshed({x0:KX0+.3,x1:KX1-.2,z0:KZ0+.6,z1:KZ1-.6,y:KE-.6,h:4.4,ax:'x',ends:'+-',band:0,ribs:3}); }

  // ---------- classroom wing: four floors of sashes, slate roof, pots ----------
  { block(WX0,WX1,WZ0,WZ1,0,WE,m.slab); const Y=[0,1,2,3].map(f=>1+f*WFL+1.9),SX=C.spread(WX0+.6,WX1-.6,10),SZ=[-18.7,-16.6,-14.5]; front(face('z',WZ1),WX0,WX1,WE,SX,Y,1.4,2.2); front(face('x',WX1),WZ0,WZ1,WE,SZ,Y,1.3,2.2); front(flip(face('z',WZ0)),WX0,WX1,WE,SX,Y,1.4,2.2); front(flip(face('x',WX0)),WZ0,WZ1,WE,SZ,Y,1.3,2.2);
    C.seamroof({x0:WX0,x1:WX1,z0:WZ0,z1:WZ1,y:WE,h:3.6,over:.6,kind:'hip',ax:'x',mat:'welsh'}); [-14.5,-6,2.5].forEach(x=>C.chim(x,-16.6,WE+1,WE+6,{w:1.1,d:3.2,pots:5})); }

  // ---------- climbing tower: round grey keep, drill openings and balconies to the sun, davits and ropes ----------
  { const y=C.drum(TX,TZ,TR,TE,{batter:.95,slits:0,band:1,w:1.25}),F=face('x',TX+TR-.16),X=TX+TR-.16,B=[],D=[];
    TOP.forEach((yy,k)=>[-1.15,1.15].forEach((o,i)=>{ if((k+i)%2&&k!==4) return; const s=TZ+o; F.bb(B,s-.62,s+.62,yy,yy+2.4,-.7,.2,[14,14,16]); F.bb(D,s-.95,s-.6,yy-.1,yy+2.5,-.9,.36,shade(W,.06)); F.bb(D,s+.6,s+.95,yy-.1,yy+2.5,-.9,.36,shade(W,.06)); F.bb(D,s-1.1,s+1.1,yy+2.4,yy+2.85,-.9,.44,shade(W,.06)); F.bb(D,s-1.1,s+1.1,yy-.35,yy,-.9,.5,shade(W,.06)); })); mesh(B);
    const G=face('z',TZ+TR-.16); TOP.slice(1).forEach(yy=>{ G.bb(D,TX-.85,TX+.85,yy+.1,yy+2.5,-.5,.14,shade(W,.06)); G.bb(D,TX-.5,TX+.5,yy+.4,yy+2.2,-.4,.2,[34,44,50]); });
    [TOP[1],TOP[3]].forEach(yy=>{ for(let i=0;i<4;i++) F.bb(D,TZ-2.5+i*1.25+.03,TZ-2.5+(i+1)*1.25-.03,yy-.55,yy-.35,-1.6,1.8,shade([150,154,156],.2)); [.2,.75].forEach(h=>{ F.bb(D,TZ-2.5,TZ+2.5,yy+h-.05,yy+h+.05,1.7,1.8,YEL); [-2.5,2.5].forEach(o=>F.bb(D,TZ+o-.05,TZ+o+.05,yy+h-.05,yy+h+.05,-1.2,1.8,YEL)); }); for(let i=0;i<=4;i++) F.bb(D,TZ-2.5+i*1.25-.05,TZ-2.5+i*1.25+.05,yy-.4,yy+.75,1.7,1.8,YEL); [-2.3,2.3].forEach(o=>D.push([bg([X-1.2,yy-2,TZ+o],[X+1.6,yy-.6,TZ+o],.09,.09,4),DK])); });
    [-1.7,1.7].forEach(o=>{ const z=TZ+o; D.push([bg([X-1.8,y+2,z],[X+2.4,y+2,z],.13,.13,6),YEL],[bg([X-.9,y,z],[X+1.6,y+2,z],.09,.09,4),YEL],[bg([X+2.3,y+1.9,z],[X+2.3,.4,z+.2],.045,.045,3),[40,38,36]]); }); D.push([bg([X+2.3,TOP[3],TZ],[X+2.3,.4,TZ+.2],.045,.045,3),[40,38,36]],[bg([TX-1,y,TZ],[TX-1,y+6,TZ],.1,.06,6),[196,204,208]]);
    for(let i=0;i<3;i++) bb(D,X+.8,X+3.4,0,.45,TZ-2.9+i*1.95,TZ-1.05+i*1.95,shade([96,108,70],.15)); mesh(D); add(new THREE.SphereGeometry(.22,8,6),m.lamp,TX-1,y+6.1,TZ); }

  // ---------- the gun on its stone plinth, corner pieces ----------
  { const gx=17.4,gz=15.8,OD=[52,74,52],y0=1.0; bb(L,gx-2.6,gx+2.6,0,y0,gz-1.7,gz+1.7,shade(C.PORT[1],.05)); bb(L,gx-2.75,gx+2.75,y0-.15,y0,gz-1.85,gz+1.85,W); [-1,1].forEach(o=>{ L.push([at(cy(.62,.62,.22,14),gx+.3,y0+.62,gz+o*1.05,PI/2),[40,40,38]],[at(cy(.3,.3,.3,10),gx+.3,y0+.62,gz+o*1.05,PI/2),OD],[bg([gx+.2,y0+.55,gz+o*.35],[gx-2.3,y0+.1,gz+o*1.1],.12,.12,4),OD]); }); bb(L,gx-.2,gx+.9,y0+.6,y0+1.2,gz-.6,gz+.6,OD); bb(L,gx+.7,gx+.8,y0+.6,y0+1.9,gz-1,gz+1,OD); L.push([bg([gx,y0+1.15,gz],[gx+2.4,y0+1.85,gz],.16,.13,10),OD],[bg([gx+2.3,y0+1.82,gz],[gx+2.6,y0+1.9,gz],.2,.2,10),[40,48,42]]); }
  mesh(L); mesh(Q,m.sign); tufts([[-20.8,21],[18.6,-12.6],[16.6,20.4],[4.8,20.8]]);
} });
}
