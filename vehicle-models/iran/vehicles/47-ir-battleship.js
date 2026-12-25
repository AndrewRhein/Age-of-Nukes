// Battleship (invented): the Jamaran's look taken to the grand. 1 unit = 1 m: 235 m long, 33 m beam, 9.5 m draft.
// Three rounded triple 406 mm turrets, six twin 130 mm turrets along the sides, forty slanted missile tubes in four banks, eight round launchers, a stepped tower under a huge lattice mast, two funnels, raised helicopter pad on pillars.
registerVehicle({ id:'ir-battleship', nation:'Iran', name:'Battleship', role:'Battleship with nine 406 mm guns, twelve 130 mm guns and forty slanted anti-ship missile tubes', naval:true, draft:9.5,
build(K){
const {THREE:T,root,group,mats,M,paint}=K, PI=Math.PI, tm=mats.team, SD=[1,-1], G={};
// small repeated parts are built one by one, then fused into one mesh per material
let cap=null;const cp=f=>(...a)=>{const o=f(...a);cap&&cap.push(o);return o},add=cp(K.add),plate=cp(K.plate),frustum=cp(K.frustum);
const fuse=(fn,into)=>{const old=cap,L=cap=[],r=fn(),B=new Map();cap=old;
 L.forEach(o=>{if(!o.parent)return;const p=into||o.parent,k=B.get(p)||B.set(p,new Map()).get(p);(k.get(o.material)||k.set(o.material,[]).get(o.material)).push(o)});
 B.forEach((k,p)=>k.forEach((l,m)=>{if(l.length<2){old&&old.push(l[0]);return}const P=[],Q=[],U=[],v=new T.Vector3(),n=new T.Matrix3();
  l.forEach(o=>{o.updateMatrix();const X=o.matrix.clone();for(let q=o.parent;q!==p;q=q.parent){q.updateMatrix();X.premultiply(q.matrix)}n.getNormalMatrix(X);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry,a=g.attributes;
   for(let i=0;i<a.position.count;i++){v.fromBufferAttribute(a.position,i).applyMatrix4(X);P.push(v.x,v.y,v.z);v.fromBufferAttribute(a.normal,i).applyMatrix3(n).normalize();Q.push(v.x,v.y,v.z);U.push(a.uv.getX(i),a.uv.getY(i))}o.parent.remove(o)});
  const g=new T.BufferGeometry();[['position',P,3],['normal',Q,3],['uv',U,2]].forEach(([k,a,s])=>g.setAttribute(k,new T.Float32BufferAttribute(a,s)));add(g,m,0,0,0,p)}));return r};
const F=f=>(...a)=>fuse(()=>f(...a));
const memo=(k,f)=>G[k]||(G[k]=f()), lerp=(a,b,t)=>a+(b-a)*t, clamp=v=>Math.max(0,Math.min(1,v)), V=(...a)=>new T.Vector3(...a);
const range=(a,b,st,f)=>{const n=Math.max(1,Math.round((b-a)/st));for(let i=0;i<=n;i++)f(a+(b-a)*i/n,i)};
// box / cylinder standing on y; tube along +X starting at x; bar between two points
const bx=(w,h,d,m,x,y,z,p=root,ry=0)=>{const o=add(memo('b'+[w,h,d].map(v=>v.toFixed(2)),()=>new T.BoxGeometry(w,h,d)),m,x,y+h/2,z,p);o.rotation.y=ry;return o};
const cy=(a,b,h,m,x,y,z,p=root,n=10)=>add(memo('c'+[a,b,h.toFixed(2),n],()=>new T.CylinderGeometry(a,b,h,n)),m,x,y+h/2,z,p);
const tube=(r0,r1,L,m,x,y,z,p=root,n=10)=>{const o=add(memo('c'+[r1,r0,L,n],()=>new T.CylinderGeometry(r1,r0,L,n)),m,x+L/2,y,z,p);o.rotation.z=-PI/2;return o};
const bar=(a,b,r,m,p=root,n=5)=>{const A=V(...a),D=V(...b).sub(A),L=D.length(),o=add(memo('u'+n,()=>new T.CylinderGeometry(1,1,1,n,1,n<6)),m,(a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,p);o.scale.set(r,L,r);o.quaternion.setFromUnitVectors(V(0,1,0),D.normalize());return o};
const ball=(r,m,x,y,z,p=root,sy=1)=>{const o=add(memo('s'+r,()=>r<.7?new T.SphereGeometry(r,10,6):r<1.3?new T.SphereGeometry(r,14,9):new T.SphereGeometry(r,20,13)),m,x,y,z,p);o.scale.y=sy;return o};
const ring=(a,b,m,x,y,z,p=root,n=32)=>{const o=add(new T.RingGeometry(a,b,n),m,x,y,z,p);o.rotation.x=-PI/2;return o};
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
// loft through chamfered sections [x, yBottom, yTop, halfWidth]
const loft=(S,m,p=root,c=.35)=>{const o=[],R=S.map(([x,a,b,w])=>{const h=(b-a)*c,k=w*(1-c);return[[x,a,k],[x,a+h,w],[x,b-h,w],[x,b,k],[x,b,-k],[x,b-h,-w],[x,a+h,-w],[x,a,-k]]});
 for(let i=0;i<R.length-1;i++)for(let j=0;j<8;j++){const k=(j+1)%8;quad(o,R[i][j],R[i+1][j],R[i+1][k],R[i][k])}
 for(let j=1;j<7;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);const e=R[R.length-1];o.push(...e[0],...e[j+1],...e[j])}return mesh(o,m,p)};
// hull surface: s 0 (stern) .. 1 (bow)
const half=(s,y)=>{s=clamp(s);const d=H.draft,k=H.yk(s);if(y>=d)return lerp(H.bw(s),H.bd(s),Math.pow(clamp((y-d)/(H.yd(s)-d)),.8));return H.bw(s)*Math.sqrt(1-Math.pow(1-clamp((y-k)/(d-k)),2.6))};
const hp=(s,y,o=0)=>[lerp(H.xs(y),H.xb(y),s),y,half(s,y)+o], sOf=(x,y)=>(x-H.xs(y))/(H.xb(y)-H.xs(y)), zAt=(x,y)=>half(sOf(x,y),y);
const dk=x=>{let y=H.yd(.5);for(let i=0;i<4;i++)y=H.yd(clamp(sOf(x,y)));return y};
const samp=(a,b,n)=>{const q=[];for(let i=0;i<=n;i++)q.push(lerp(a,b,i/n));if(H.brk&&H.brk>a&&H.brk<b)q.push(H.brk-.0006,H.brk+.0006);return q.sort((x,y)=>x-y)};
const skin=(lo,hi,m,rows,s0=0,s1=1,ns=44,pw=1)=>{const o=[],SV=samp(s0,s1,ns),P=(i,j)=>{const s=SV[i];return hp(s,lerp(lo(s),hi(s),Math.pow(j/rows,pw)))},f=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<SV.length-1;i++){const a=P(i,j),b=P(i+1,j),c=P(i+1,j+1),d=P(i,j+1);quad(o,a,b,c,d);quad(o,f(a),f(d),f(c),f(b))}if(!s0){const a=P(0,j),d=P(0,j+1);quad(o,f(a),a,d,f(d))}}return mesh(o,m)};
const deckCap=(m,ns=44)=>{const o=[],SV=samp(0,1,ns),P=i=>hp(SV[i],H.yd(SV[i]));for(let i=0;i<SV.length-1;i++){const a=P(i),b=P(i+1);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}return mesh(o,m)};
const fy=v=>typeof v=='function'?v:()=>v;
const patch=(x0,x1,ya,yb,m,sd,out,n=1)=>{const o=[],A=fy(ya),Bb=fy(yb),P=(i,j)=>{const x=lerp(x0,x1,i/n),y=j<2?A(x):Bb(x);return[x,y,sd*(zAt(x,y)+(j%3?out:0))]};
 for(let i=0;i<n;i++)for(let j=0;j<3;j++)sd>0?quad(o,P(i,j),P(i+1,j),P(i+1,j+1),P(i,j+1)):quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));return mesh(o,m)};
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// small wall fittings placed by a seeded random
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Iranian navy: sand-grey hull and houses, turquoise blue-green decks, black boot-topping, pale domes (paints of navies/28-ir-jamaran)
const hullM=paint(0x9c9a8d),sup=paint(0xa6a497),deck=paint(0x3f5f5b),fd=paint(0x34504e),low=paint(0x5e2d26),trim=paint(0x8a9189),dkg=paint(0x4d5350),lid=paint(0x7f867c),can=paint(0x7b8880),
 white=M(0xc0beb2),blk0=M(0x222423),wire=M(0x98978a),seam=M(0x928e7d),gl=M(0x1b2c33,{roughness:.35}),arr=M(0x5b625d),arr2=M(0x6a726c),dome=M(0xc6c4b8,{flatShading:false}),steel=mats.steel,tubeM=M(0x4c524e),yel=M(0xa38f58),org=M(0x8c5a3e),bul=paint(0x9c9a8d,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// Persian digits drawn as strokes: persNum on the hull side (x = left edge as read), persDeck flat on a deck
const PD={0:[.4,[[.2,.42],[.32,.54],[.2,.66],[.08,.54],[.2,.42]]],1:[.38,[[.04,1],[.24,.62],[.3,0]]],2:[.68,[[.02,1],[.2,.6],[.24,0]],[[.13,.76],[.3,.62],[.5,.66],[.6,1]]],3:[.84,[[.02,1],[.18,.6],[.22,0]],[[.12,.76],[.26,.64],[.4,.7],[.46,.94]],[[.42,.76],[.54,.64],[.7,.7],[.78,1]]],7:[.7,[[.02,1],[.34,0],[.66,1]]],8:[.7,[[.02,0],[.34,1],[.66,0]]],9:[.56,[[.46,.62],[.2,.54],[.06,.74],[.2,.97],[.42,.92],[.46,.62],[.5,0]]]};
const persSeg=(str,h,f)=>{let q=0;[...str].forEach(c=>{const[w,...L]=PD[c];L.forEach(l=>{for(let i=0;i<l.length-1;i++)f([(q+l[i][0])*h,l[i][1]*h],[(q+l[i+1][0])*h,l[i+1][1]*h])});q+=w+.16});return(q-.16)*h};
const persNum=(str,x,y,h,m,sd,out,t=.085)=>{const o=[];persSeg(str,h,(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],L=Math.hypot(dx,dy),n=[-dy/L*h*t,dx/L*h*t],e=[dx/L*h*t*.6,dy/L*h*t*.6],P=(p,k,i)=>{const X=x+sd*(p[0]+i*e[0]+k*n[0]),Y=y+p[1]+i*e[1]+k*n[1];return[X,Y,sd*(zAt(X,Y)+out)]};quad(o,P(a,-1,-1),P(b,-1,1),P(b,1,1),P(a,1,-1))});return mesh(o,m)};
const persDeck=(str,x,y,z,h,m,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;const W=persSeg(str,h,()=>{});persSeg(str,h,(a,b)=>{const o=bx(Math.hypot(b[0]-a[0],b[1]-a[1])+h*.1,.05,h*.17,m,(a[0]+b[0]-W)/2,-.02,h/2-(a[1]+b[1])/2,g);o.rotation.y=Math.atan2(b[1]-a[1],b[0]-a[0])})});
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  {const W=persSeg(o.num,o.nh,()=>{}),X=sd>0?o.nx:o.nx+W;persNum(o.num,X,o.ny,o.nh,blk0,sd,.13,.115);persNum(o.num,X,o.ny,o.nh,white,sd,.19,.075)}
  fuse(()=>{o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.7,q=>dk(q)-1.8,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.56,q=>dk(q)-1.94,blk0,sd,.16)});
   {const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  (o.props||[o.prop]).forEach(([px,py,pz,pr,sx,nr],pi)=>{bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(pi*2+(sd>0?1:2)));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  nr||bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz)});
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*(o.cz||1.7));cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*(o.cz||1.7),root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*(o.cz||1.7),root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*(o.cz||1.7));
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min((o.cz||1.7)-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min((o.cz||1.7)*.76,zAt(u,dk(u))-.6),root,10)}});
  if(o.brk)fuse(()=>{const x=o.brk,y=dk(x),w=zAt(x,y)*.84,q=group(x,y-.15,0);const a=.52;const L=w/Math.cos(a);const g2=group(0,0,0,q);g2.rotation.y=sd>0?a:-a;bx(.14,1.25,L,hullM,0,0,sd*L/2,g2);for(let i=1;i<6;i++)bx(.9,.85,.08,hullM,-.45,0,sd*L*i/6,g2)});
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.8,.2,sd),1.05,wire,2.3,.04));
 });
 cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
 fuse(()=>range(o.fz[0],o.fz[1],4.6,x=>bx(.07,.05,zAt(x,dk(x))*1.8,seam,x,dk(x),0)));
 // transom
 const y=H.yd(0),tw=half(0,y);bx(.2,o.tb,tw*1.7,tm,SX-.02,y-1.15-o.tb,0);
};
// ---- deck gear
const hatch=F((x,y,z,w=1.1,d=w)=>{bx(w,.26,d,trim,x,y-.05,z);bx(w-.2,.1,d-.2,lid,x,y+.2,z);bx(.12,.1,d*.7,dkg,x-w*.36,y+.24,z)});
const box2=F((x,y,z,w,h,d,ry=0)=>{const g=group(x,y,z);g.rotation.y=ry;bx(w,h,d,sup,0,-.05,0,g);bx(w+.1,.09,d+.1,trim,0,h-.05,0,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,d/2,g);bx(w*.5,h*.5,.06,dkg,0,h*.25,-d/2,g)});
// small real clutter strewn over a deck: vents, lockers, hatches, reels, boxes, pipe runs; keep[] holds circles left clear
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}};
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// lattice mast: four legs, braced faces, one mesh
const lattice=F((x,y0,y1,a,b,n,r=.13)=>{const C=[[1,1],[1,-1],[-1,-1],[-1,1]],at=(k,f)=>[x+C[k%4][0]*lerp(a,b,f),lerp(y0,y1,f),C[k%4][1]*lerp(a,b,f)];for(let k=0;k<4;k++){bar(at(k,0),at(k,1),r*1.5,sup);for(let i=0;i<n;i++){bar(at(k,(i+1)/n),at(k+1,(i+1)/n),r*.8,sup);bar(at(k+(i%2),i/n),at(k+1-(i%2),(i+1)/n),r*.7,sup)}}});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
// dish or drum directors: gunfire control and close-in
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
// row of bell-shaped emission sensors on a mast flank
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const decoys=(x,y,z,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.55,.65,.3,sup,0,-.05,0,g,14);bx(1,.16,1.3,trim,0,.24,0,g);SD.forEach(s=>bx(.5,.75,.1,trim,0,.35,s*.68,g));const q=group(0,.75,0,g);q.rotation.z=.5;bx(.95,.78,1.18,sup,0,-.36,0,q);bx(.05,.7,1.08,blk0,.48,-.32,0,q);for(let i=0;i<4;i++)for(let j=0;j<6;j++)tube(.07,.07,.1,dkg,.46,-.22+i*.17,(j-2.5)*.17,q,8);bx(.05,.5,.8,trim,-.49,-.24,0,q)},root);
const tubes3=(x,y,z,ry=0)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.45,.55,.3,trim,0,-.05,0,g,14);bx(1.3,.14,.7,trim,0,.22,0,g);for(const[u,v]of[[-.24,.58],[.24,.58],[0,.99]]){tube(.21,.21,2.7,can,-1.35,v,u,g,14);for(const d of[-1.3,-.5,.35,1.2])tube(.235,.235,.07,trim,d,v,u,g,14);tube(.19,.19,.05,dkg,1.36,v,u,g,12);tube(.16,.1,.16,dkg,-1.5,v,u,g,10)}SD.forEach(s=>bar([-.3,.3,s*.3],[-.3,1.05,s*.3],.04,trim,g));bx(.3,.3,.24,sup,-.6,.2,.52,g)},root);
const oval=(a,b,e=2.8,cx=0,n=20)=>{const P=[];for(let i=0;i<n;i++){const t=-PI/2-(i+.5)*2*PI/n,c=Math.cos(t),d=Math.sin(t);P.push([cx-a*Math.sign(c)*Math.pow(Math.abs(c),2/e),b*Math.sign(d)*Math.pow(Math.abs(d),2/e)])}return P};
const domeShell=(p,L,m)=>{for(let i=0;i<L.length-1;i++)frustum(oval(...L[i][1]),oval(...L[i+1][1]),L[i][0],L[i+1][0],m,p)};
const tagT=(t,o)=>{if(!o.aux)t.userData.part='T';return t},tagG=(b,o)=>{if(!o.aux)b.userData.part='GN';return b};
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
const twin130=(x,y,ry=0,o={})=>{const n=++tn,k=o.k||1;fuse(()=>{cy(3.15*k,3.35*k,.55,sup,x,y-.1,o.z||0,root,28);cy(2.95*k,2.95*k,.14,dkg,x,y+.42,o.z||0,root,28);bolts(x,y+.44,o.z||0,3.12*k,24)});
 const t=tagT(N(group(x,y+.55,o.z||0),'turret_'+n),o);t.rotation.y=ry;const S=L=>L.map(([h,[a,b,e,c=0]])=>[h*k,[a*k,b*k,e,c*k]]);
 fuse(()=>{domeShell(t,S([[0,[3.7,2.75,4.2]],[1.0,[3.8,2.85,4.2]],[2.35,[2.95,2.35,3.6,-.5]],[2.95,[2.15,1.75,3.2,-.75]]]),sup);frustum(oval(2.05*k,1.65*k,3.2,-.75*k),oval(2.05*k,1.65*k,3.2,-.75*k),2.9*k,2.98*k,deck,t);
  for(const g of[-.8,.8]){bx(2.1*k,1.6*k,.74*k,dkg,2.45*k,.65*k,g*k,t);SD.forEach(s=>bx(1.6*k,1.7*k,.09,trim,2.5*k,.62*k,(g+s*.42)*k,t));bx(1.7*k,.09,.95*k,trim,2.3*k,2.26*k,g*k,t)}
  SD.forEach(s=>{bx(1.3*k,1.15*k,.1,trim,-1.2*k,.1*k,s*2.82*k,t);bx(1.05*k,.95*k,.14,lid,-1.2*k,.2*k,s*2.82*k,t);for(let i=0;i<6;i++)bx(.45,.05,.16,wire,-2.7*k,(.15+i*.28)*k,s*2.7*k,t);bx(.8*k,.4*k,.12,dkg,.9*k,.4*k,s*2.82*k,t);
   bx(.75*k,.5*k,.62*k,trim,-.1*k,2.6*k,s*1.75*k,t);bx(.06,.28*k,.4*k,gl,.28*k,2.72*k,s*1.75*k,t);cy(.36*k,.4*k,.22,trim,-1.5*k,2.95*k,s*.85*k,t,12);cy(.3*k,.3*k,.08,lid,-1.5*k,2.95*k+.2,s*.85*k,t,12)});
  bx(.12,1.4*k,1.3*k,trim,-3.78*k,.12*k,0,t);bx(.16,1.15*k,1*k,lid,-3.8*k,.22*k,0,t);bx(.9*k,.3*k,.7*k,trim,-2.1*k,2.92*k,0,t)},t);
 bx(1.2*k,.06,1.1*k,tm,-.5*k,2.98*k,0,t);
 const b=tagG(N(group(2.2*k,1.5*k,0,t),'barrel_'+n),o);fuse(()=>[-.8*k,.8*k].forEach(z=>{bx(1.4*k,.72*k,.58*k,trim,.1,-.36*k,z,b);tube(.3*k,.22*k,1.5*k,trim,.75*k,0,z,b,14);tube(.17*k,.12*k,4.6*k,dkg,2.2*k,0,z,b,12);tube(.2*k,.2*k,.3*k,trim,2.25*k,0,z,b,12);tube(.17*k,.17*k,.45*k,dkg,6.55*k,0,z,b,12);tube(.075*k,.075*k,.04,blk0,6.98*k,0,z,b,8)}),b);return t};
const tri406=(x,y,yb,ry=0)=>{const n=++tn;fuse(()=>{cy(6.7,6.95,y-yb+.1,sup,x,yb-.1,0,root,32);cy(7.0,7.0,.16,trim,x,y-.32,0,root,32);cy(6.4,6.5,.42,dkg,x,y-.05,0,root,32);bolts(x,y+.0,0,6.75,36);for(let i=0;i<18;i++){const a=i*PI/9+.1;bx(.18,Math.max(.3,y-yb-.35),.36,trim,x+Math.cos(a)*6.84,yb,Math.sin(a)*6.84,root,-a)}});
 const t=N(group(x,y+.35,0),'turret_'+n);t.rotation.y=ry;t.userData.part='T';
 fuse(()=>{domeShell(t,[[0,[8.6,6.7,4.4]],[.5,[8.9,6.95,4.4]],[1.9,[8.9,6.95,4.4]],[4.2,[7.1,5.8,3.8,-1.3]],[5.1,[5.7,4.7,3.4,-2.0]]],sup);frustum(oval(5.5,4.5,3.4,-2),oval(5.5,4.5,3.4,-2),5.05,5.17,deck,t);
  // gun ports: dark slots with cheeks and a hood, bellows round each barrel's root
  for(const g of[-3,0,3]){const q=group(8.0,1.5,g,t);q.rotation.z=.62;bx(.5,3.5,1.7,dkg,-.35,-.6,0,q);bx(.9,.2,2.0,trim,-.35,2.85,0,q);SD.forEach(k=>bx(.8,3.6,.15,trim,-.3,-.6,k*.93,q));for(let i=0;i<4;i++)bx(.55,.05,1.6,trim,-.35,1.1+i*.42,0,q)}
  // rangefinder arm with its two end hoods, across the rear of the roof
  bx(1.5,1.1,13.4,trim,-4.6,3.35,0,t);SD.forEach(s=>{frustum([[-5.7,s*6.6-.75],[-3.4,s*6.6-.75],[-3.4,s*6.6+.75],[-5.7,s*6.6+.75]],[[-5.4,s*6.6-.55],[-3.7,s*6.6-.55],[-3.7,s*6.6+.55],[-5.4,s*6.6+.55]],3.0,4.7,sup,t);bx(.08,.7,.7,gl,-3.5,3.5,s*6.6,t);bx(1.1,.6,.08,trim,-4.55,3.4,s*7.38,t);
   for(const u of[-5.6,-2.4,.8,4]){bx(2.4,1.15,.1,trim,u,.62,s*6.95,t);bx(2.1,.9,.14,sup,u,.74,s*6.97,t)}for(let i=0;i<9;i++)bx(.55,.06,.22,wire,-7.2+0,.2+i*.42,s*(6.6-Math.max(0,i-4)*.24),t);
   for(const[u,v]of[[-.6,2.1],[-2.6,3.1]]){bx(1.25,.18,1.1,trim,u,5.12,s*v,t);bx(1.05,.1,.9,lid,u,5.28,s*v,t);bx(.1,.1,.6,dkg,u-.4,5.36,s*v,t)}cy(.34,.38,.5,trim,-5.6,5.12,s*2.6,t,10);cy(.48,.42,.18,trim,-5.6,5.58,s*2.6,t,10);cy(.6,.75,.45,sup,1.6,5.0,s*2.2,t,12);bx(1,.7,1,sup,1.6,5.4,s*2.2,t);bx(.08,.35,.6,gl,2.1,5.55,s*2.2,t);
   for(let i=0;i<5;i++)cy(.045,.045,1,wire,-6.7+i*1.8,5.1,s*(i==0?3.2:i==4?3.4:4.2),t,5);bar([-6.7,6.05,s*3.2],[-4.9,6.05,s*4.2],.035,wire,t,4);bar([-4.9,6.05,s*4.2],[-1.3,6.05,s*4.2],.035,wire,t,4);bar([-1.3,6.05,s*4.2],[.5,6.05,s*3.4],.035,wire,t,4);bar([-6.7,6.05,s*3.2],[-6.7,6.05,0],.035,wire,t,4);
   bx(.16,2.2,1.1,trim,-8.82,.3,s*2.8,t);bx(.22,1.95,.9,lid,-8.84,.42,s*2.8,t);bx(.28,.1,.3,steel,-8.86,1.3,s*2.6,t)});bx(.16,1.8,2.6,trim,-8.84,.4,0,t);for(let i=0;i<6;i++)bx(.24,.1,2.4,dkg,-8.84,.55+i*.27,0,t);for(let i=0;i<4;i++)bx(.12,.08,8.4,trim,-3.6+i*1.5,5.14,0,t)},t);
 bx(2.0,.06,2.6,tm,-3.4,5.19,0,t);
 const b=N(group(2.6,2.55,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>[-3,0,3].forEach(z=>{bx(3.2,1.4,1.3,dkg,2.4,-.7,z,b);for(let i=0;i<6;i++)tube(1.0-i*.045,.98-i*.045,.2,tubeM,4.2+i*.3,0,z,b,16);tube(.72,.68,2.4,trim,5.9,0,z,b,16);tube(.6,.5,4.4,trim,8.3,0,z,b,16);tube(.66,.66,.26,dkg,8.2,0,z,b,16);tube(.5,.4,5,trim,12.7,0,z,b,16);tube(.54,.54,.22,dkg,12.6,0,z,b,16);tube(.42,.47,.6,trim,17.5,0,z,b,16);tube(.24,.24,.06,blk0,18.07,0,z,b,12)}),b);return t};
const gun40=(x,y,z=0,ry=0)=>{const n=++tn,t=N(group(x,y,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(1.15,1.25,.22,trim,0,-.05,0,t,18);cy(1.05,1.05,.14,dkg,0,.16,0,t,18);bx(2.3,.12,1.7,trim,-.1,.28,0,t);
  frustum([[-.5,-1],[.95,-1],[1.15,-.75],[1.15,.75],[.95,1],[-.5,1]],[[-.35,-.82],[.45,-.82],[.6,-.6],[.6,.6],[.45,.82],[-.35,.82]],.38,1.75,sup,t);bx(.7,1.05,.34,dkg,.72,.75,0,t);SD.forEach(s=>{bx(1.1,.9,.06,sup,-1,.4,s*.9,t);bx(.6,.45,.08,trim,.1,.6,s*.98,t);bx(.35,.4,.35,trim,-.9,.42,s*.5,t);bx(.36,.5,.07,trim,-1.08,.75,s*.5,t)});bx(.7,.7,.7,trim,-.7,.95,0,t);for(let i=0;i<5;i++)bx(.5,.05,.09,yel,-.7,1.68,-.26+i*.13,t)},t);
 const b=N(group(.55,1.25,0,t),'barrel_'+n);b.rotation.z=.12;fuse(()=>{bx(.8,.32,.3,trim,-.1,-.16,0,b);tube(.1,.075,.7,trim,.3,0,0,b,10);tube(.05,.042,2.1,dkg,.95,0,0,b,10);tube(.05,.09,.28,dkg,3.0,0,0,b,10)},b);return t};
const gun23=(x,y,z=0,ry=0)=>{const n=++tn,t=N(group(x,y,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(.42,.62,.34,trim,0,-.05,0,t,14);cy(.2,.26,.55,sup,0,.26,0,t,12);bx(.9,.1,.8,trim,-.2,.76,0,t);bx(.34,.1,.4,blk0,-.85,.9,0,t);bx(.07,.45,.4,blk0,-1.02,.95,0,t);bar([-.6,.8,0],[-.85,.92,0],.05,dkg,t);SD.forEach(s=>{bx(.5,.42,.26,can,-.1,.9,s*.62,t);bx(.52,.04,.3,trim,-.1,1.31,s*.62,t);const q=group(.34,.72,s*.42,t);q.rotation.y=-s*.25;q.rotation.z=.12;bx(.05,1.0,.62,sup,0,0,0,q);bx(.07,.05,.62,trim,0,.5,0,q)})},t);
 const b=N(group(.1,1.18,0,t),'barrel_'+n);b.rotation.z=.2;fuse(()=>SD.forEach(s=>{bx(.8,.2,.13,dkg,-.15,-.1,s*.17,b);tube(.036,.03,1.5,dkg,.25,0,s*.17,b,8);tube(.05,.034,.2,blk0,1.72,0,s*.17,b,8)}),b);return t};
const kamand=(x,y,z=0,ry=0,k=1)=>{const n=++tn;fuse(()=>{cy(1.12*k,1.25*k,.5*k,sup,x,y-.05,z,root,20);cy(1.0*k,1.0*k,.12*k,dkg,x,y+.43*k,z,root,20);bolts(x,y+.44*k,z,1.1*k,12)});const t=N(group(x,y+.54*k,z),'turret_'+n);t.rotation.y=ry;t.scale.set(k,k,k);
 fuse(()=>{const O=(a,b,w,c)=>[[a,-w+c],[a+c,-w],[b-c,-w],[b,-w+c],[b,w-c],[b-c,w],[a+c,w],[a,w-c]];frustum(O(-1.1,.8,1,.3),O(-1.1,.85,1,.3),0,.95,sup,t);frustum(O(-1.1,.85,1,.3),O(-.9,.35,.72,.22),.95,1.6,sup,t);bx(.6,.75,.6,dkg,.6,.45,0,t);SD.forEach(s=>{const c=cy(.42,.42,.3,trim,0,0,0,t,14);c.rotation.x=PI/2;c.position.set(-.35,.5,s*1.02);bx(.5,.4,.08,trim,.35,.1,s*1.0,t)});bx(.08,.7,.8,trim,-1.12,.15,0,t);
  // tracking dish and camera box on the roof
  cy(.22,.3,.3,trim,-.45,1.55,-.2,t,12);bx(.4,.7,.5,sup,-.5,1.8,-.2,t);tube(.12,.5,.24,dome,-.32,2.2,-.2,t,16);tube(.04,.04,.3,dkg,-.14,2.2,-.2,t,6);bx(.42,.4,.36,trim,-.45,1.6,.42,t);bx(.04,.22,.22,gl,-.23,1.7,.42,t)},t);
 const b=N(group(.75,.82,0,t),'barrel_'+n);b.rotation.z=.1;fuse(()=>{tube(.26,.26,.5,trim,-.1,0,0,b,14);tube(.2,.2,.1,dkg,.4,0,0,b,12);for(let i=0;i<6;i++){const a=i*PI/3;tube(.04,.035,1.7,blk0,.45,.11*Math.cos(a),.11*Math.sin(a),b,7)}for(const u of[1.0,1.95])tube(.17,.17,.07,dkg,u,0,0,b,12)},b);return t};
const rocket107=(x,y,z=0,ry=0)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.34,.5,.5,trim,0,-.05,0,g,12);bx(.6,.12,.8,trim,0,.42,0,g);SD.forEach(s=>bx(.4,.6,.08,sup,0,.5,s*.46,g));const q=group(0,.95,0,g);q.rotation.z=.5;for(let i=0;i<4;i++)for(let j=0;j<3;j++){tube(.075,.075,1.2,can,-.55,(j-1)*.18,(i-1.5)*.19,q,8);tube(.05,.05,.02,blk0,.65,(j-1)*.18,(i-1.5)*.19,q,8)}for(const u of[-.4,.35])bx(.07,.62,.84,trim,u,-.31,0,q);bx(.3,.3,.2,dkg,-.2,-.1,.52,q)},root);
const noor=(x,y,s,n,o={})=>fuse(()=>{const L=o.L||6,r=o.r||.42,a=o.a??.24,p=r*2+.28,q=group(x,y,o.z||0),h=o.h??1.05,rows=o.rows||1;q.rotation.y=-s*PI/2;const W=(n-1)*p;
 const g=group(0,h,0,q);g.rotation.z=a;for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const z=(i-(n-1)/2)*p,v=j*(r*2+.22);const m=Math.round(L/.86);if(o.box){bx(L,r*1.9,r*1.9,can,0,v-r*.95,z,g);for(let c=0;c<=m;c++)bx(.11,r*2.12,r*2.12,trim,-L/2+.2+c*(L-.4)/m,v-r*1.06,z,g);bx(.07,r*1.7,r*1.7,lid,L/2+.03,v-r*.85,z,g);bx(.09,.07,r*1.5,dkg,L/2+.05,v-.03,z,g);bx(.09,r*1.5,.07,dkg,L/2+.05,v-r*.75,z,g);bx(.07,r*1.7,r*1.7,dkg,-L/2-.03,v-r*.85,z,g)}else{tube(r,r,L,can,-L/2,v,z,g,14);for(let c=0;c<=m;c++)tube(r+.06,r+.06,.12,trim,-L/2+.2+c*(L-.52)/m,v,z,g,14);for(const e of[L/2-.02,-L/2-.08])tube(r+.03,r+.03,.1,lid,e,v,z,g,14);tube(r*.72,r*.72,.04,i%2?org:dkg,L/2+.07,v,z,g,12)}bar([-L/2+.2,v+r+.03,.14*r+z],[L/2-.2,v+r+.03,.14*r+z],.03,dkg,g);bx(.5,.05,.28,yel,L*.08,v+r+.0,z,g)}
 // cradles and slanted legs
 for(const u of[-L*.32,L*.29]){const Y=h+u*Math.sin(a)-r*1.1,X=u*Math.cos(a);bx(.2,.14,W+p*.95,dkg,X,Y-.12,0,q);if(rows>1)bx(.14,.12,W+p*.95,dkg,u,r+.05,0,g);for(let i=0;i<=n;i+=Math.max(1,n>2?2:1)){const z=(i-n/2)*p*.94;bar([X-.55,-.06,z],[X,Y,z],.06,dkg,q);bar([X+.4,-.06,z],[X,Y,z],.06,dkg,q);if(rows>1)bar([X,Y,z],[X-Math.sin(a)*(r*3.4),Y+r*3.6,z],.06,dkg,q)}}
 SD.forEach(e=>bx(L*.8,.1,.16,dkg,0,-.04,e*(W/2+p*.4),q))},root);
const roundCells=(x,y,z,r=2.1)=>fuse(()=>{cy(r+.3,r+.55,.5,sup,x,y-.1,z,root,24);cy(r+.12,r+.12,.1,dkg,x,y+.38,z,root,24);cy(r,r,.14,lid,x,y+.4,z,root,24);for(let i=0;i<8;i++){const a=i*PI/4+.2;cy(r*.23,r*.23,.12,i?trim:org,x+Math.cos(a)*r*.68,y+.5,z+Math.sin(a)*r*.68,root,12);cy(r*.16,r*.16,.06,sup,x+Math.cos(a)*r*.68,y+.6,z+Math.sin(a)*r*.68,root,12);const q=group(x+Math.cos(a)*r*.93,y+.5,z+Math.sin(a)*r*.93);q.rotation.y=-a;bx(.18,.12,.34,steel,0,0,0,q)}cy(r*.24,r*.3,.2,trim,x,y+.5,z,root,12);cy(.12,.12,.1,steel,x,y+.68,z,root,8)});
const asr=(x,y,z=0,k=1,ry=.35)=>{fuse(()=>cy(.3*k,.42*k,.6*k,dkg,x,y-.05,z,root,12));const r=N(group(x,y+.5*k,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);fuse(()=>{bx(.55,.35,.75,dkg,0,-.03,0,r);const q=group(.05,.28,0,r);q.rotation.z=.16;bx(.24,2.15,3.9,trim,0,0,0,q);bx(.06,1.95,3.7,arr2,.14,.1,0,q);for(let i=0;i<8;i++)bx(.06,.05,3.7,sup,.18,.18+i*.24,0,q);for(let i=-5;i<6;i++)bx(.06,1.95,.05,sup,.18,.1,i*.36,q);SD.forEach(s=>{bar([-.1,.3,s*1],[-.6,1.4,0],.055,dkg,q);bar([-.12,1.9,s*1.5],[-.12,.3,s*.3],.05,dkg,q)});bx(.36,.85,.9,dkg,-.28,.55,0,q);bx(.16,.24,2.2,dome,.0,2.18,0,q)},r)};
const mastPlat=(x,y,a,b,k=1)=>{bx(a*2,.14,b*2,trim,x,y,0);bx(a*2-.2,.05,b*2-.2,deck,x,y+.12,0);rail([[x-a,y+.12,-b],[x+a,y+.12,-b],[x+a,y+.12,b],[x-a,y+.12,b],[x-a,y+.12,-b]],.95,wire,1.3,.035);SD.forEach(s=>{for(const e of[1,-1]){bar([x+e*a*.85,y,s*b*.85],[x+e*a*.25,y-1.7*k,s*b*.25],.07,sup)}})};
const irMast=(x,y0,h,o)=>{const a=o.a,b=o.b,n=o.n||Math.round(h/(a*1.7)),w=f=>lerp(a,b,f),r=o.r||.1;lattice(x,y0-.05,y0+h,a,b,n,r);fuse(()=>{(o.plats||[]).forEach(([f,hx,hz])=>mastPlat(x+(o.dx||0),y0+h*f,hx,hz,a));bx(b*2+.9,.16,b*2+.9,trim,x,y0+h,0);bx(b*2+.8,.05,b*2+.8,deck,x,y0+h+.13,0);ladder(x-a*.9,y0+.2,y0+h-.4,0);
  // trunk of cables up the middle, emission sensor drums at the platforms' corners
  cy(b*.32,a*.32,h,trim,x,y0,0,root,10);(o.plats||[]).forEach(([f,hx,hz],i)=>{if(i%2==0)SD.forEach(s=>{for(const e of[1,-1]){cy(.2,.24,.45,trim,x+(o.dx||0)+e*(hx-.35),y0+h*f+.12,s*(hz-.35),root,10);cy(.3,.3,.5,dome,x+(o.dx||0)+e*(hx-.35),y0+h*f+.55,s*(hz-.35),root,10)}})})});
 (o.yards||[]).forEach(([f,L])=>fuse(()=>{const Y=y0+h*f;SD.forEach(s=>{bar([x,Y,0],[x,Y+L*.07,s*L],.09,sup);bar([x,Y-L*.28,s*w(f)*.8],[x,Y+L*.04,s*L*.55],.05,sup);for(const[k,q]of[[.45,.3],[.72,.25],[.97,.22]]){const v=Y+L*.07*k;cy(.035,.035,1.3,dkg,x,v,s*L*k,root,5);bx(q,q*1.3,q,trim,x,v-q*1.25,s*L*k)}})}));
 (o.bars||[]).forEach(([f,L,e=1],i)=>{const X=x+e*(w(f)+.95);fuse(()=>{bx(1.5,.12,1,trim,x+e*(w(f)+.6),y0+h*f,0);bar([X+e*.2,y0+h*f,0],[x+e*w(f),y0+h*f-1.1,0],.07,sup)});bars(X,y0+h*f+.12,0,L,.5-i)});
 if(o.radar)asr(x,y0+h+.15,0,o.radar,o.ry??.35);else if(o.dome){deckDome(x,y0+h+.1,0,o.dome)}
 SD.forEach(s=>{if(o.whip)bar([x,y0+h+.1,s*(b+.35)],[x-.3,y0+h+o.whip,s*(b+.6)],.045,dkg)})};
const deckDome=(x,y,z,r)=>{fuse(()=>{cy(r*.66,r*.85,r*.75,trim,x,y-.05,z,root,16);cy(r*.86,r*.7,.12,sup,x,y+r*.7-.08,z,root,16)});ball(r,dome,x,y+r*1.42,z)};
const irFunnel=(x0,x1,w,y0,y1,o={})=>{const h=y1-y0,F=blk(x0,x1,w,y0-.05,y1,sup,h*.13,h*.09,h*.07,[.5,.5]),n=o.n||2,r=o.r||.42;SD.forEach(s=>{const f=s>0?'S':'P',c=(F.A(y0+h*.4)+F.F(y0+h*.4))/2,L=x1-x0;louv(F,f,c,y0+h*.1,L*.52,h*.26);louv(F,f,c,y0+h*.44,L*.4,h*.18);hang(F,f,c+.05,y0+h*.76,L*.66,h*.09,tm,.1);fuse(()=>{for(const u of[-.36,.36])hang(F,f,c+L*u,y0+h*.36,.14,h*.44,trim,.14);bar([x1-h*.03-.5,y0,s*(w-.1)],[x1-h*.09-.5,y1-.1,s*(w-h*.07+.05)],.06,trim)})});ladder(x0+h*.07-.12,y0+.1,y1-.3,0);
 const q=(d,e)=>F.o(x0+F.a+d,x1-F.b-d,w-F.c-d);fuse(()=>{frustum(q(-.08),q(.05),y1-.05,y1+h*.13,blk0);const Y=y1+h*.13,X0=x0+F.a+r+.35,X1=x1-F.b-r-.35;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(X0,X1,n>1?i/(n-1):.5),z=s*(w-F.c)*.44;cy(r,r*1.06,.9,dkg,x,Y-.05,z,root,14);cy(r*1.08,r*1.08,.1,trim,x,Y+.55,z,root,14);cy(r*.8,r*.8,.05,blk0,x,Y+.82,z,root,12)})});return F};
const director=(x,y,z=0,ry=0,k=1)=>{fuse(()=>cy(.62*k,.8*k,.8*k,sup,x,y-.05,z,root,14));const t=N(group(x,y+.72*k,z),'radar_'+(++rn));t.rotation.y=ry;t.scale.set(k,k,k);fuse(()=>{cy(.66,.66,.2,dkg,0,0,0,t,14);bx(1,1.05,1.2,sup,0,.18,0,t);tube(.2,.8,.36,dome,.5,1.05,0,t,18);tube(.05,.05,.55,dkg,.7,1.05,0,t,6);SD.forEach(s=>{tube(.19,.19,.6,dkg,.1,.55,s*.74,t,10);tube(.15,.15,.03,gl,.7,.55,s*.74,t,10);bx(.4,.5,.12,trim,-.1,.35,s*.64,t)});bx(.5,.3,.5,trim,-.2,1.2,0,t)},t)};
const aerial=(a,b)=>bar(a,b,.022,dkg,root,3);
const irWing=(x,y,z0,z1,s,w)=>{wing(x,y,z0,z1,s,w);light(x-w*.2,y+.15,s*(z1-.7),s)};
const padDeck=(x0,x1,PY,hw,o={})=>{const L=x1-x0,cx=o.cx??x0+L*.36,cr=o.cr||4.3,c=1.1,nk=1.1,P=(d,q=0)=>[[x0+q,-hw+c+d],[x0+c,-hw+d],[x1,-hw+d],[x1,hw-d],[x0+c,hw-d],[x0+q,hw-c-d]];plate(P(0),PY-.42,PY,sup,root,0);plate(P(.12,.12),PY-.05,PY+.05,fd,root,0);const Y=PY+.05;
 fuse(()=>{range(x0+3,x1-1.5,3.1,x=>bx(.05,.03,hw*2-.4,seam,x,Y-.015,0));[-.5,.5].forEach(k=>bx(L-1.5,.03,.05,seam,(x0+x1)/2,Y-.015,k*hw));for(let x=x0+2.5;x<x1-1;x+=2.2)for(let i=-3;i<=3;i++)bx(.24,.03,.24,steel,x,Y-.005,i*hw*.27+.35)});
 SD.forEach(s=>{fuse(()=>{range(x0+.9,x1-1,3.0,x=>{const y=dk(x),z=Math.min(zAt(x,y)-.3,hw-.5);bx(.2,PY-y,.2,sup,x,y-.05,s*z);bar([x,y+(PY-y)*.5,s*z],[x+1.4,PY-.35,s*z],.06,sup);bar([x,y+(PY-y)*.52,s*z],[x,PY-.35,s*(z-1.3)],.06,sup);bx(.12,.28,hw*2-1.2,trim,x,PY-.66,0)});
   range(x0+1.8,x1-1.1,1.9,x=>{const q=bx(1.75,.04,nk,dkg,x,PY-.14,s*(hw+.5*nk));q.rotation.x=-s*.2;for(const u of[-.88,.88])bar([x+u,PY-.26,s*(hw-.05)],[x+u,PY+.05,s*(hw+nk)],.04,wire,root,4);bar([x-.92,PY+.05,s*(hw+nk)],[x+.92,PY+.05,s*(hw+nk)],.04,wire,root,4);bar([x-.92,PY-.1,s*(hw+nk*.5)],[x+.92,PY-.1,s*(hw+nk*.5)],.03,wire,root,4)});
   for(let x=x0+2;x<x1;x+=3.4)cy(.1,.13,.14,trim,x,Y-.02,s*(hw-.25),root,6);bx(L-1.8,.04,.18,white,(x0+x1)/2+.4,Y-.01,s*(hw-.6))});bx(L*.24,.04,.16,yel,x1-L*.14,Y-.01,s*hw*.5)});
 fuse(()=>range(-hw+1.6,hw-1.6,1.7,z=>{const q=bx(nk,.04,1.55,dkg,x0-.45,PY-.14,z);q.rotation.z=-.2;bar([x0+.05,PY-.26,z-.8],[x0-1.05,PY+.05,z-.8],.04,wire,root,4);bar([x0-1.05,PY+.05,z-.83],[x0-1.05,PY+.05,z+.83],.04,wire,root,4)}));
 ring(cr-.36,cr,tm,cx,Y+.03,0,root,48);ring(cr*.72,cr*.72+.26,white,cx,Y+.028,0,root,48);fuse(()=>{SD.forEach(s=>bx(cr*.72,.04,.46,white,cx,Y-.01,s*cr*.25));bx(.46,.04,cr*.45,white,cx,Y-.01,0);bx(.2,.04,hw*2-1.3,white,cx+cr+1.2,Y-.01,0);bx(L-1.8,.04,.12,white,(x0+x1)/2+.4,Y-.012,0)});bx(.4,.04,hw*2-1.6,tm,x1-.6,Y-.01,0);if(o.num)persDeck(o.num,x0+1.9,Y,hw*.55,1.5,white,-PI/2);return Y};
const ab212=(x,y,z=0,ry=0)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9aa19b),hs=paint(0x5d7270);
 fuse(()=>{loft([[-2.8,1.45,2.7,.5],[-1.6,.8,2.85,1.1],[2,.72,2.8,1.18],[3,.8,2.2,1],[3.7,.95,1.7,.65],[4.1,1.1,1.45,.3]],hb,h);loft([[-1.6,.78,1.3,1.13],[2,.7,1.25,1.21],[3,.78,1.2,1.03]],hs,h,.2);loft([[-2.6,2.6,3.2,.4],[-1,2.6,3.45,.7],[1.2,2.65,3.45,.7],[2,2.7,2.95,.5]],hb,h);loft([[-8,2.15,2.5,.13],[-5,1.95,2.6,.25],[-2.6,1.7,2.7,.45]],hb,h);bx(.6,.42,.62,org,-6.3,2.08,0,h);frustum([[-8.4,-.08],[-7.3,-.08],[-7.3,.08],[-8.4,.08]],[[-9,-.06],[-8.4,-.06],[-8.4,.06],[-9,.06]],2.2,4,hs,h);bx(.7,.07,2.6,hb,-6.1,2.35,0,h);bx(.06,.75,1.7,gl,2.72,1.85,0,h).rotation.z=.6;bx(.8,.04,.5,tm,-.4,3.43,0,h);
  SD.forEach(s=>{bx(.9,.7,.05,gl,1.75,1.8,s*1.17,h);bx(1,.65,.05,gl,.3,1.8,s*1.18,h);bx(1,.65,.05,gl,-.85,1.8,s*1.15,h);bar([.95,.9,s*1.2],[.95,2.6,s*1.16],.02,dkg,h);bar([-1.8,.05,s*1.25],[2,.05,s*1.25],.05,dkg,h);bar([2,.05,s*1.25],[2.5,.3,s*1.25],.05,dkg,h);[-1,1.2].forEach(u=>bar([u,.05,s*1.25],[u,.9,s*.6],.05,dkg,h));tube(.17,.17,.7,dkg,-3,2.95,s*.28,h,8);bx(.7,.3,.05,dkg,.9,3,s*.7,h)})},h);
 const r=N(group(0,3.4,0,h),'rotor_1');r.rotation.y=.75;fuse(()=>{cy(.08,.1,.65,dkg,0,-.05,0,r,8);bx(.9,.12,.2,dkg,0,.5,0,r);SD.forEach(s=>{const b=bx(6.6,.05,.36,blk0,s*3.8,.54,0,r);b.rotation.z=-s*.02;bx(.35,.06,.37,white,s*6.9,.47,0,r)});bx(.06,.06,1.8,dkg,0,.35,0,r)},r);
 const q=N(group(-8.55,3.5,.12,h),'rotor_2');q.rotation.z=.6;fuse(()=>{tube(.05,.05,.3,dkg,-.15,0,0,q,6).rotation.y=PI/2;bx(.13,2.2,.04,dkg,0,-1.1,.08,q)},q);return h};
const WL=9.5,DY=16.8,H={draft:WL,xs:y=>-117.2+Math.max(0,WL-y)*1.4,xb:y=>y>WL?105+(y-WL)*.98:105-(WL-y)*.5,yd:s=>DY+(s>.56?5*Math.pow((s-.56)/.44,1.9):0),
 bw:s=>15.5*(s<.45?lerp(.66,1,Math.pow(Math.sin(s/.45*PI/2),.9)):1-Math.pow((s-.45)/.55,2.2)),bd:s=>16.5*(s<.42?lerp(.78,1,Math.pow(Math.sin(s/.42*PI/2),.9)):1-Math.pow(Math.max(0,s-.46)/.54,2.9)),yk:s=>s<.28?5.4*Math.pow((.28-s)/.28,1.4):0};
hull({num:'91',nx:82,ny:12.1,nh:4.6,bul:1.25,bs:.905,bulb:[98.5,2.5,3],tb:.62,team:[[-116.6,102]],ports:[[-108,86,3.4,3.1],[-100,70,3.4,5.2]],moor:[[99.4,101.8],[-116.2,-113.8],[-110.8,-108.4]],anc:100.6,
 props:[[-98,3.2,4,2.5,-60],[-87,3.3,8,2.5,-48,1]],bk:[-34,34,1.8,.8],bol:[101,92,80,55,-48,-92,-103,-113],ck:1.05,cap:93,cz:2,brk:87,rail:[[-94,101]],fz:[50,101]});
SD.forEach(s=>fuse(()=>{patch(-116.6,93,WL+2.1,WL+2.28,trim,s,.14,48);for(const x of[-70,-46,-22,0,22]){patch(x-1.9,x+1.9,11.2,13,trim,s,.09);for(let i=0;i<7;i++)patch(x-1.75,x+1.75,11.3+i*.24,11.42+i*.24,dkg,s,.15)}
 for(let i=0;i<9;i++)bar([-60+i*14,WL-.3,s*(zAt(-60+i*14,WL)-.05)],[-60+i*14,dk(-60+i*14)-1.2,s*(zAt(-60+i*14,dk(0)-1)+.02)],.09,trim)}));
// ---- forecastle and the forward pair of turrets
const T1=67.5,T2=38.4,D1=dk(T1),YB=22;
SD.forEach(s=>{hatch(96,dk(96),s*1.6,1.2);vent(84.6,dk(84.6),s*5.2,1.3);reel(83.6,dk(83.6),s*2.6);locker(80.6,dk(80.6),s*7,1.7);davit(89.6,dk(89.6),s*5.2,s,2.2);hatch(77.6,dk(77.6),s*8.4,1.2);buoy(75,dk(75),s*(zAt(75,dk(75))-.9),s);locker(53,dk(53),s*(zAt(53,dk(53))-1),1.7);buoy(48,dk(48),s*(zAt(48,dk(48))-.9),s);bx(7,.07,.7,tm,90.4,dk(90.4)-.03,s*.62).rotation.z=.085});
clutter(78,86,-6.4,6.4,x=>dk(x),10,[[84.6,5.2,1.2],[84.6,-5.2,1.2],[83.6,2.6,1],[83.6,-2.6,1]]);SD.forEach(s=>clutter(49,74,s*10,s*13,x=>dk(x),10,[[T1,0,10]]));
tri406(T1,D1+1.5,D1-.4);
const D0=blk(24,49.6,11.2,DY-.1,YB,sup,0,1.4,.6,[5.6,.01]);roof(D0,deck,.1,.25);walls(D0,27,43,{ports:[2.6],st:2.8,doors:[29,41.6],dress:1,flush:1});row(D0,'F',-4,4,5,20.4,.48,.48,gl,.14);door(D0,'F',0,dk(49)+.05);
SD.forEach(s=>{rail([[47.8,YB+.1,0],[47.8,YB+.1,s*5],[43,YB+.1,s*10.2],[28.4,YB+.1,s*10.2]],1,wire,1.8,.04);gun40(45.4,YB+.08,s*5.4,-s*.4);for(let i=0;i<4;i++)raft(28.4+i*1.65,YB+.1,s*9.8,white);louv(D0,s>0?'S':'P',35.6,17.8,3,1.7)});
tri406(T2,YB+1.6,YB);
// ---- the citadel, side decks left open for the secondary turrets and boats
const Y1=22,A=blk(-47,24.6,10,DY-.1,Y1,sup,0,0,.25);roof(A,deck,.1,.2);walls(A,-46,23,{ports:[1.5,3.6],st:3.3,doors:[-44,-36,-14,-2.4,12.6,22.6],dress:1,flush:1});
SD.forEach(s=>{const f=s>0?'S':'P';for(const x of[-26,-20,2])louv(A,f,x,17.8,3,1.8);rail([[24,Y1+.1,s*9.5],[-46.6,Y1+.1,s*9.5]],1,wire,2,.04);pipes(-32,-8,Y1-1,s*10.05,.07);
 // secondary battery: three twin 130 mm turrets a side on low barbettes
 [[19.6,0],[5.6,0],[-38.6,PI]].forEach(([x,a])=>{twin130(x,DY,a,{aux:true,k:.82,z:s*13.3})});
 boat(-10.6,DY,s*13.6,s,10);boat(-22.4,DY,s*13.6,s,10);for(let i=0;i<3;i++)raft(-30.6+i*1.7,DY,s*14.6,white);buoy(-3,DY,s*15.4,s);locker(-3.4,DY,s*14,1.5);locker(12.6,DY,s*14.6,1.5);vent(12.4,DY,s*12,1.1)});
// ---- stepped tower
const Y2=27,Y3=31.6,Y4=35.6,L2=blk(1.6,26.4,8.6,Y1,Y2,sup,.4,1.2,.35,[3,.8]),L3=blk(3,23.6,7.4,Y2,Y3,sup,.4,1,.3,[2.8,.8]),L4=blk(4,22.4,7.0,Y3,Y4,sup,.5,-.4,.1,[2.6,.8]);[L2,L3].forEach(b=>roof(b,deck,.1,.15));
walls(L2,3,21.6,{ports:[2.8],st:2.6,doors:[4,13.4,20.6],dress:1,flush:1});walls(L3,4.4,18.6,{ports:[2.7],st:2.4,doors:[5,17],dress:1,flush:1});row(L2,'F',-4.6,4.6,6,24.8,.48,.48,gl,.14);row(L3,'F',-3.6,3.6,5,29.4,.48,.48,gl,.14);
{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]];plate(P(4.2,23.9,7.5,2.9,.8),Y4-.02,Y4+.24,trim,root,0);plate(P(4.5,23.6,7.2,2.8,.8),Y4+.2,Y4+.3,deck,root,0);
 // gallery round the tower below the bridge
 plate(P(2.6,25.0,8.5,3.2,.9),Y3-.18,Y3+.02,trim,root,0);plate(P(2.8,24.8,8.3,3.1,.9),Y3-.02,Y3+.08,deck,root,0);const q=P(2.9,24.7,8.2,3.1,.9).map(([a,b])=>[a,Y3+.06,b]);rail([...q,q[0]],1,wire,1.7,.035);fuse(()=>range(5,20,3,x=>SD.forEach(s=>bar([x,Y3-.1,s*8.2],[x,Y3-1.6,s*7.15],.08,sup))))}
const YR=Y4+.28;strip(L4,'F',-4.1,4.1,9,33.5,1.15,trim);cornerGlass(L4,33.5,1.15);row(L4,'F',-3.4,3.4,5,32.3,.42,.38,gl,.12);
SD.forEach(s=>{const f=s>0?'S':'P';strip(L4,f,7.4,19.4,11,33.5,1.15,trim);door(L4,f,5.6,Y3+.1);irWing(17,Y3+.2,6.8,11.4,s,3.8);louv(L2,f,8.6,23,2.6,1.4);louv(L3,f,11,27.8,2.4,1.3);
 rail([[23.4,YR,0],[23.4,YR,s*4.2],[20.6,YR,s*7],[4.8,YR,s*7]],1,wire,1.7,.04);rail([[25,Y2+.1,0],[25,Y2+.1,s*5],[22.6,Y2+.1,s*8]],1,wire,1.6,.04);
 kamand(26.5,YB+.1,s*8.9,-s*.7,1);fuse(()=>{cy(1.5,1.15,.7,sup,12.6,Y2-.6,s*9.3,root,18);bar([12.6,Y2-.4,s*9.8],[12.6,Y1+2.2,s*8.4],.12,sup)});kamand(12.6,Y2+.08,s*9.3,-s*.9,.92);deckDome(20.6,YR,s*4.8,1.15);deckDome(6,YR,s*5.2,1);whip(4.8,YR,s*6.4,10,-.9,s*1.8);decoys(4.2,Y2+.1,s*7.6,-s*PI/2)});
director(20.8,YR,0,0,1.7);bx(.9,.06,7,tm,22.7,YR+.02,0);clutter(17.6,19.4,-3.4,3.4,YR,3,[[20.8,0,1.6]]);
// tall pyramid with array faces, then the great lattice mast and its radar
const YT=46.4,TB=blk(3.6,17.6,5.1,Y4+.2,YT,sup,2.5,2.9,2.2,[2,2]);roof(TB,deck,.1,.15);const wide=[['S',10.4],['P',10.4],['F',0],['A',0]];wide.forEach(([f,u])=>panel(TB,f,u,39.6,3.8,3.8));
fuse(()=>{for(let i=0;i<9;i++){const d=-1.7+i*.42;wide.forEach(([f,u])=>hang(TB,f,u+d,39.65,.05,3.7,trim,.32))}SD.forEach(s=>{const f=s>0?'S':'P';louv(TB,f,10.2,36.8,3,1.5);row(TB,f,8.6,12.4,3,44.9,.45,.45,gl,.13);hang(TB,f,10.4,44.0,6,.4,tm,.12)})});
plate([[4.6,-4.1],[16.4,-4.1],[16.4,4.1],[4.6,4.1]],YT-.02,YT+.2,trim,root,0);plate([[4.8,-3.9],[16.2,-3.9],[16.2,3.9],[4.8,3.9]],YT+.16,YT+.27,deck,root,0);const YM=YT+.24;rail([[4.7,YM,-4],[16.3,YM,-4],[16.3,YM,4],[4.7,YM,4],[4.7,YM,-4]],1,wire,1.6,.04);
SD.forEach(s=>{deckDome(14.7,YM,s*2.7,.95);deckDome(6.1,YM,s*2.8,.75)});
irMast(10.4,YM,14.6,{a:2.2,b:1,n:6,r:.15,plats:[[.34,3,2.9],[.66,2.3,2.3]],yards:[[.5,8],[.84,6]],bars:[[.36,3.8,1],[.68,2.8,1]],radar:2.5,whip:5.5});
// ---- two funnels with the missile banks between them, after mast
irFunnel(-10.4,.6,4.6,Y1,33.4,{n:3,r:.8});irFunnel(-37,-27.6,4.2,Y1,31.4,{n:2,r:.85});
SD.forEach(s=>{for(const x of[-15,-22.4])noor(x,Y1+.08,s,5,{L:7.6,r:.52,a:.36,rows:2,z:s*5.0,h:1.75});gun40(-4.8,Y1+.1,s*7.2,-s*PI/2+s*.3);gun23(-9.6,Y1+.1,s*7.4,-s*PI/2-s*.3);gun40(-32.4,Y1+.1,s*7.0,-s*PI/2-s*.4);rocket107(-26.8,Y1+.1,s*8.4,-s*PI/2)});
fuse(()=>bx(13.4,2.6,.4,trim,-18.7,Y1,0));
const AM=blk(-46.4,-38,4.8,Y1,27.4,sup,.6,.6,.4,[1,1]);roof(AM,deck,.1,.15);walls(AM,-45,-39.4,{ports:[3],st:2.2,doors:[-39.8],flush:1,dress:1});irMast(-42.2,27.45,12,{a:1.8,b:.85,n:5,r:.13,plats:[[.42,2.4,2.4]],yards:[[.62,6],[.88,4.4]],bars:[[.44,3,-1]],radar:1.8,ry:-.6,whip:4.5});rail([[-45.6,27.5,-4.2],[-38.8,27.5,-4.2],[-38.8,27.5,4.2],[-45.6,27.5,4.2],[-45.6,27.5,-4.2]],1,wire,1.6,.04);
SD.forEach(s=>{deckDome(-43.4,Y1+.08,s*7.3,1.7);aerial([-42.2,37.6,s*5.4],[10.4,YM+7.4,s*7.4]);kamand(-39.6,27.5,s*3.2,-s*PI/2-s*.7,.85)});aerial([-42.2,39,0],[9.6,YM+12,0]);
// ---- round launchers, third turret
for(const x of[-51.4,-57])for(const z of[-12,-4.1,4.1,12])if(Math.abs(z)<5||x>-55)roundCells(x,DY,z,2.35);SD.forEach(s=>{kamand(-58,DY,s*11.4,PI+s*.8,1.05);locker(-62,DY,s*13,1.6);buoy(-55,DY,s*15,s);door(A,'A',s*4,DY+.05);louv(A,'A',s*7.4,18,2.8,2)});
tri406(-73,DY+1.6,DY-.1,PI);
SD.forEach(s=>{clutter(-88,-63,s*9.8,s*12.6,x=>dk(x),11,[[-73,0,10],[-58,s*11.4,2],[-88,s*9,2.4]]);tubes3(-88,DY,s*10.4,PI+s*.5);gun23(-84.4,DY,s*10.6,PI+s*.8)});
// ---- raised helicopter pad on pillars, after house under it
const YP=20.3,PY=padDeck(-117,-94.4,YP,13.2,{num:'91',cx:-107.2,cr:5.6});ab212(-103,PY,0,.1);SD.forEach(s=>deckDome(-96.2,PY-.02,s*11.4,.8));
const U=blk(-108,-94.2,7,DY-.1,YP-.4,sup);walls(U,-107,-95,{doors:[-96.4,-101.4,-106.4],flush:1,dress:0});SD.forEach(s=>{louv(U,s>0?'S':'P',-99,17.5,1.8,1.4);louv(U,s>0?'S':'P',-104,17.5,1.8,1.4);rail(edge(-116.4,-94.8,3.6,.2,s),1,wire,1.9,.035);louv(U,'F',s*4,17.4,2,1.6);fuse(()=>{SD.forEach(d=>{const p=cy(1.1,1.1,.12,dkg,-112,0,s*4+d*.8,root,14);p.rotation.x=PI/2;p.position.y=DY+1.1});const o=cy(.8,.8,1.5,wire,-112,0,s*4,root,14);o.rotation.x=PI/2;o.position.y=DY+1.1;bx(.8,1.1,2.4,trim,-113.2,DY-.05,s*4)})});door(U,'F',0,DY+.05);
fuse(()=>{const x=-117.26;bx(.22,3.2,6.4,trim,x,11.2,0);bx(.26,2.8,6,dkg,x-.03,11.4,0);for(let i=0;i<6;i++)bx(.3,.07,5.9,trim,x-.05,11.7+i*.44,0);SD.forEach(s=>{bx(.22,1.9,1.9,trim,x,11.6,s*6);bx(.26,1.7,1.7,dkg,x-.03,11.7,s*6)})});
} });
