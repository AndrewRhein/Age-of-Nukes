// Japanese machine gun bunker (jp-bunker), 2 × 2 tiles: the same plan as `bunker`. Kept: the low casemate dug into a grassed earth mound, the long
// embrasure with its machine gun over the sunny side, the entrance trench with steps, side door and low earth wings, periscope, vents, hatch, sandbags.
// Japanese: the casemate is a castle wall of fitted, leaning granite under a thick black tiled visor; a timber door with iron straps under its own
// tiled eave, trench walls of the same stone, a grove of bamboo on the mound.
{
const X0=-3.6, X1=5.3, ZW=4.2, CH=3.9, S1=1.1, DY=4.6;                        // casemate: back, front, half width, eave, top of the leaning foot, roof deck
const SL=[1.45,2.45], SW=2.75;                                                // embrasure: height band, half width
const MB=[[-8.4,-8.3],[-1.5,-8.3],[-1.5,8.3],[-8.4,8.3]], MT=[[-5.4,-4.4],[-2.7,-4.4],[-2.7,4.4],[-5.4,4.4]], MH=5.0;   // earth mound behind
const DX=[-.6,1.4], DZ=[4.35,5.7], DH=3.0, SILL=.9;                           // door portal on the +Z side, raised sill
const TR=[-1.25,1.95], TZ1=8.2, WING=[[1.95,4.9],[5.0,8.0],1.35];              // trench between retaining walls, low earth wing beyond it
const DK=[52,60,66], LT=[255,226,160];

registerBuilding({ id:'jp-bunker', name:'Japanese Machine Gun Bunker', role:'Suppresses infantry, holds four soldiers · 2 × 2 tiles', dist:44, ty:2.6, seed:521,

build(H){
  const C=JP(H), {flip}=C, {THREE,m,add,bx,bb,bg,at,cy,GEO,face,shade,pick,PI,R,J,mesh,block}=H, L=[],Q=[], YEL=[214,170,46], GRASS=m._berm||(m._berm=m.W(0xffffff,{t:'grass',occ:.3,amb:.5,gain:1.02}));
  // ---------- earth mound and low wings, turf, bamboo ----------
  { const mh=MH, lay=(f)=>MB.map((p,i)=>[p[0]+(MT[i][0]-p[0])*f,p[1]+(MT[i][1]-p[1])*f]); const prof=[[0,0],[.24,.15],[.5,.34],[.72,.56],[.88,.78],[1,1]]; for(let k=0;k<5;k++){ const ya=prof[k][0]*MH, yb=Math.min(mh,prof[k+1][0]*MH); if(yb<=ya) break; const fa=prof[k][1], fb=prof[k][1]+(prof[k+1][1]-prof[k][1])*(yb-ya)/(prof[k+1][0]*MH-ya); H.frustum(lay(fa),lay(fb),ya,yb,GRASS); }
    { const wh=WING[2]; H.frustum([[WING[0][0],WING[1][0]],[WING[0][1],WING[1][0]],[WING[0][1],WING[1][1]],[WING[0][0],WING[1][1]]],[[WING[0][0],WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]-.3],[WING[0][1]-1.4,WING[1][0]+.9],[WING[0][0],WING[1][0]+.9]],0,wh,GRASS);
      H.frustum([[-1.5,-8.0],[4.9,-8.0],[4.9,-5.0],[-1.5,-5.0]],[[-1.5,-5.9],[3.5,-5.9],[3.5,-4.7],[-1.5,-4.7]],0,wh,GRASS); }
    { 
      const T=[]; for(let k=0;k<46;k++){ const u=R(),v=R(); const x=-8.0+u*6.2, z=-7.8+v*15.6, edge=Math.min((x+8.4)/3.0,(8.3-Math.abs(z))/3.9,1); const yy=Math.max(0,Math.min(1,edge))*MH*.92; T.push([x,z,.7,yy]); }
      [[2.4,-7.0],[3.6,-6.4],[3.2,6.6],[4.2,7.2],[1.0,-7.4]].forEach(([x,z])=>T.push([x,z,.6,.2])); T.forEach(([x,z,sc,y])=>{ const L=[]; for(let j=0;j<7;j++){ const b=R()*6.28; L.push([bg([x+Math.cos(b)*.2,y-.05,z+Math.sin(b)*.2],[x+Math.cos(b)*(.35+R()*.35)*sc,y+(.35+R()*.5)*sc,z+Math.sin(b)*(.35+R()*.35)*sc],.11,.02,4),shade([64,112,36],.6)]); } add(H.merge(L),m.leaf); }); }
  }
  [[-6.3,-3.4,4.6],[-5.7,-1.3,5.4],[-6.2,1.0,5.0],[-5.2,3.1,4.4],[-4.7,-4.6,3.8]].forEach(([x,z,h])=>C.bamboo(x,z,h+2.2));
  // ---------- casemate of fitted granite, embrasure between stone cheeks ----------
  C.ishigaki({x0:X0,x1:X1+.35,z0:-ZW-.3,z1:ZW+.3},0,S1,{b:.4,sori:1.1,k:.8,sides:[1,1,0,1]}); block(X0,X1-.3,-ZW,ZW,0,CH,m.black); const xs=X1+.25; C.wall(face('x',X1),-ZW,ZW,S1,CH,'stone',{holes:[[-SW,SW,...SL]]}); C.wall(face('z',ZW),X0,X1,S1,CH,'stone',{holes:[[2.9,4.3,...SL]]}); C.wall(flip(face('z',-ZW)),X0,X1,S1,CH,'stone',{});
  { const F=face('x',X1); F.bx(-SW,SW,...SL,-.5,.1,m.black); F.bb(L,-SW-.4,SW+.4,SL[1],SL[1]+.36,-.4,.5,shade(C.ISHI[2],.06)); F.bb(L,-SW-.4,SW+.4,SL[0]-.3,SL[0],-.4,.55,shade(C.ISHI[2],.06)); [-SW-.4,SW].forEach(s=>F.bb(L,s,s+.4,...SL,-.4,.5,shade(C.ISHI[0],.06))); [-1.4,1.4].forEach(s=>F.bb(L,s-.09,s+.09,...SL,0,.2,DK)); }
  { const y=(SL[0]+SL[1])/2;
  { const G=[]; G.push([at(GEO(.12,.7,1.2),xs-.2,y,0),[60,64,58]],[at(cy(.11,.11,1.3,10),xs+.35,y+.02,0,0,0,-PI/2),[52,56,50]],[at(cy(.07,.07,1.3,8),xs+1.55,y+.02,0,0,0,-PI/2),[34,36,34]],[at(cy(.11,.11,.24,8),xs+2.2,y+.02,0,0,0,-PI/2),[24,26,24]]); [-.07,.07].forEach(o=>G.push([at(GEO(.4,.04,.04),xs+.3,y+.12,o),[40,42,40]])); mesh(G); }
  }
  { const F=face('z',ZW); F.bx(2.9,4.3,...SL,-.6,.12,m.black); F.bb(L,2.6,4.6,SL[1],SL[1]+.3,-.3,.42,shade(C.ISHI[2],.06)); F.bb(L,2.6,4.6,SL[0]-.25,SL[0],-.3,.42,shade(C.ISHI[2],.06)); }
  // ---------- thick black tiled visor round a slab deck, roof kit ----------
  block(X0+.1,X1-.1,-ZW+.1,ZW-.1,CH-.2,DY,m.slab); C.tileroof({x0:X0+.2,x1:X1+.2,z0:-ZW-.1,z1:ZW+.1,y:CH-.05,h:1.0,run:1.35,over:.55,kind:'skirt',cols:C.KURO,tw:.72,th:.6});
  C.karahafu(face('x',X1+.2),-2.2,2.2,CH,1.05,{d:.6,back:1.0,k:.62,front:'wood',band:0,cols:C.KURO});
  { const ry=DY; L.push([at(cy(.16,.18,1.2,10),3.2,ry+.6,-2.3),[70,76,62]],[at(GEO(.42,.36,.3),3.28,ry+1.3,-2.3),[60,66,54]]); Q.push([at(GEO(.04,.16,.24),3.5,ry+1.32,-2.3),[60,110,126]]);
    [[1.6,2.5],[3.0,2.1]].forEach(([x,z])=>{ L.push([at(cy(.18,.18,.9,10),x,ry+.45,z),[176,182,186]],[at(cy(.42,.42,.12,12),x,ry+.98,z),[150,156,160]],[at(cy(.2,.32,.18,12),x,ry+.86,z),[150,156,160]]); });
    bb(L,.3,1.5,ry,ry+.3,-2.9,-1.7,[150,158,164]); bb(L,.25,1.55,ry+.3,ry+.38,-2.95,-1.65,DK); L.push([bg([1.9,ry,1.0],[1.9,ry+3.0,1.0],.035,.02,4),[60,60,60]]); bb(L,1.75,2.05,ry,ry+.25,.85,1.15,DK);
    H.sandbags(3.9,-.6,1.9,2,PI/2,ry);
  }
  // ---------- roofed door, steps, trench walls ----------
  { bx(DX[0]-.2,DX[1]+.2,0,DH,DZ[0]-.4,DZ[1],m.black); const Z=face('z',DZ[1]),d=C.irondoors(Z,(DX[0]+DX[1])/2,1.3,1.75,{y0:SILL}); C.wall(Z,DX[0]-.2,DX[1]+.2,0,DH,'stone',{holes:[d]}); C.wall(face('x',DX[1]+.2),DZ[0],DZ[1],0,DH,'stone',{}); C.hisashi(Z,DX[0]-.45,DX[1]+.45,DH-.05,.95,{cols:C.KURO,tw:.5,h:.62}); Z.bb(Q,.2,.6,2.72,2.82,.35,.7,LT);
    for(let k=0;k<3;k++) bb(L,DX[0]+.1,DX[1]-.1,0,SILL-k*.3,DZ[1]+k*.32,DZ[1]+(k+1)*.32,shade(C.ISHI[2],.08)); bb(L,TR[0]+.2,TR[1]-.2,0,.06,DZ[1]+.96,TZ1,[132,128,118]); for(let k=0;k<4;k++) bb(L,TR[0]+.45+(k%2)*.4,TR[1]-.75+(k%2)*.3,.06,.16,DZ[1]+1.1+k*.4,DZ[1]+1.45+k*.4,shade(pick(C.ISHI),.1));
    [[TR[0],3.2,.6],[TR[1],1.7,.5]].forEach(([x,h0,h1])=>{ for(let k=0;k<4;k++){ const z=DZ[1]-.1+k*.65,h=h0+(h1-h0)*k/3.4; for(let y=0,j=0;y<h-.1;y+=.5,j++) bb(L,x-.24,x+.24,y+.02,Math.min(h,y+.5)-.02,z+(j%2)*.12+.02,z+.63+(j%2)*.12,shade(pick(C.ISHI),.16)); } }); }
  { const A=[]; [[1.25,7.3,0],[1.25,7.8,0],[1.25,7.55,.42]].forEach(([x,z,y])=>bb(A,x-.3,x+.3,y,y+.4,z-.22,z+.22,shade([88,100,64],.12))); mesh(A); H.sandbags(3.4,5.75,2.6,2,0,WING[2]-.15); }
  mesh(L); mesh(Q,m.sign);
}});
}
