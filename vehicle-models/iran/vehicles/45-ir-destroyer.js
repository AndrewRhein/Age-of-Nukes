// Large destroyer grown from the Jamaran (invented). 1 unit = 1 m: 140 m long, 17 m beam, 4.9 m draft.
// 114 mm gun, 32 launch cells, twin box launcher ahead of a tall white-domed bridge, array block under a high lattice mast with the big rectangular radar, eight slanted Noor canisters, hangar and a raised pad on pillars.
registerVehicle({ id:'ir-destroyer', nation:'Iran', name:'Large destroyer (Jamaran family)', role:'Destroyer with a 114 mm gun, 32 launch cells, a twin box launcher and eight Noor anti-ship missiles', naval:true, draft:4.9,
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
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const cells=(x,y,nx,nz,p,o={})=>{const h=o.h||.4,lx=o.lx??.25,lz=o.lz??.2,gp=o.gap||99,g=group(x,y,0);g.rotation.z=o.tilt||0;const gx=Math.floor((nx-1)/gp)*.35,gz=Math.floor((nz-1)/gp)*.35,L=nx*p+gx,W=nz*p+gz,R=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
 fuse(()=>{frustum(R(L/2+.35+lx,W/2+.35+lz),R(L/2+.35,W/2+.35),-.6,h,sup,g);bx(L+.12,.08,W+.12,blk0,0,h-.02,0,g);
  const put=(i,n,q)=>(i-(n-1)/2)*p+Math.floor(i/gp)*.35-q/2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const u=put(i,nx,gx),v=put(j,nz,gz),e=v<0?-1:1;bx(p*.88,.1,p*.88,lid,u,h+.05,v,g);bx(p*.7,.04,p*.7,trim,u,h+.14,v,g);bx(p*.5,.05,p*.1,lid,u,h+.17,v-e*p*.16,g);for(const d of[-.25,.25])bx(p*.14,.12,p*.12,steel,u+d*p,h+.08,v+e*p*.4,g)}
  const rim=(a,b,c,d)=>{bx(a,.16,b,sup,c,h-.02,d,g)};SD.forEach(s=>{rim(L+.55,.16,0,s*(W/2+.2));rim(.16,W+.55,s*(L/2+.2),0)});
  if(gp<99){for(let k=gp;k<nx;k+=gp){const u=(put(k-1,nx,gx)+put(k,nx,gx))/2;bx(.26,.17,W+.1,trim,u,h,0,g)}for(let k=gp;k<nz;k+=gp){const v=(put(k-1,nz,gz)+put(k,nz,gz))/2;bx(L+.1,.17,.26,trim,0,h,v,g)}}
 },root);return{L:L+.7+lx*2,W:W+.7+lz*2,top:h}};
const canisters=(x,y,s,o={})=>fuse(()=>{const L=o.L||4.7,r=o.r||.33,a=o.a??.42,p=r*2+.12,g=group(x,y,0),c=Math.cos(a)*L/2,h=Math.sin(a)*L/2,Y0=.62+h;const at=(q,j,f)=>[q,Y0+j*(p+.02)*Math.cos(a)+f*2*h,s*(f*2*c-j*(p+.02)*Math.sin(a))];
 bx(p*2+.5,.18,c*1.7,trim,0,-.05,0,g);SD.forEach(e=>{bx(.13,.2,c*1.86,dkg,e*(p*.5+.2),.1,0,g);const P=f=>{const v=at(0,0,f);return[e*(p+.04),v[1]-r-.06,v[2]]};for(const f of[.26,-.24]){const v=P(f);bar([v[0],.1,v[2]],[v[0],v[1]+p*1.6,v[2]],.07,trim,g,6)}bar([P(.26)[0],.12,P(-.1)[2]],[P(.26)[0],P(.26)[1]+.1,P(.26)[2]],.055,trim,g);bar(P(-.45),P(.42),.06,dkg,g)});
 for(const q of[-p/2,p/2])for(const j of[0,1]){const f=v=>at(q,j,v);bar(f(-.5),f(.5),r,can,g,12);for(const u of[-.49,-.3,-.02,.26,.485])bar(f(u-.012),f(u+.014),r+.045,trim,g,12);bar(f(.5),f(.512),r*.9,lid,g,12);bar(f(-.512),f(-.5),r*.85,dkg,g,12);const m=f(.1);bx(.1,.12,.5,trim,q,m[1]+r*.96,m[2],g).rotation.x=-s*a}
 for(const f of[.26,-.24]){const v=at(0,0,f);bx(p*2+.2,.09,.1,trim,0,v[1]-r-.1,v[2],g)}},root);
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const decoys=(x,y,z,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.55,.65,.3,sup,0,-.05,0,g,14);bx(1,.16,1.3,trim,0,.24,0,g);SD.forEach(s=>bx(.5,.75,.1,trim,0,.35,s*.68,g));const q=group(0,.75,0,g);q.rotation.z=.5;bx(.95,.78,1.18,sup,0,-.36,0,q);bx(.05,.7,1.08,blk0,.48,-.32,0,q);for(let i=0;i<4;i++)for(let j=0;j<6;j++)tube(.07,.07,.1,dkg,.46,-.22+i*.17,(j-2.5)*.17,q,8);bx(.05,.5,.8,trim,-.49,-.24,0,q)},root);
const tubes3=(x,y,z,ry=0)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.45,.55,.3,trim,0,-.05,0,g,14);bx(1.3,.14,.7,trim,0,.22,0,g);for(const[u,v]of[[-.24,.58],[.24,.58],[0,.99]]){tube(.21,.21,2.7,can,-1.35,v,u,g,14);for(const d of[-1.3,-.5,.35,1.2])tube(.235,.235,.07,trim,d,v,u,g,14);tube(.19,.19,.05,dkg,1.36,v,u,g,12);tube(.16,.1,.16,dkg,-1.5,v,u,g,10)}SD.forEach(s=>bar([-.3,.3,s*.3],[-.3,1.05,s*.3],.04,trim,g));bx(.3,.3,.24,sup,-.6,.2,.52,g)},root);
const rhib=(x,y,z,ry=0,L=7)=>fuse(()=>{const g=group(x,y,z),k=L/7;g.rotation.y=ry;g.scale.set(k,k,k);for(const u of[-1.7,1.5])bx(.16,.52,1.5,trim,u,-.05,0,g);loft([[-3.2,.42,1.05,.8],[0,.36,1.05,.82],[2.2,.46,1.15,.55],[3.2,.85,1.25,.12]],can,g,.3);
 SD.forEach(s=>{bar([-3.3,1.05,s*.93],[1.7,1.08,s*.93],.25,tubeM,g,10);bar([1.7,1.08,s*.93],[2.75,1.18,s*.52],.24,tubeM,g,10);bar([2.75,1.18,s*.52],[3.35,1.3,s*.1],.23,tubeM,g,10);for(let i=0;i<5;i++)tube(.262,.262,.06,trim,-2.8+i*1,1.06,s*.93,g,10);bar([-2.7,1.33,s*.93],[1.4,1.36,s*.93],.02,wire,g,4);bar([-2.5,1,s*.66],[-2.5,2.5,s*.56],.035,wire,g);bx(.42,.9,.38,blk0,-3.3,.85,s*.36,g);bx(.3,.16,.3,trim,-3.3,1.74,s*.36,g)});
 bx(4.6,.05,1.4,dkg,-.6,1,0,g);bar([-2.5,2.5,-.56],[-2.5,2.5,.56],.035,wire,g);bx(.2,.1,.5,trim,-2.5,2.52,0,g);bx(.7,.8,.8,can,.45,1.03,0,g);const w=bx(.05,.42,.78,gl,.72,1.8,0,g);w.rotation.z=.35;for(const u of[-.35,-1.05,-1.75]){bx(.5,.42,.5,trim,u,1.03,0,g);bx(.52,.1,.52,blk0,u,1.44,0,g);bx(.08,.42,.46,blk0,u-.24,1.48,0,g)}},root);
const oval=(a,b,e=2.8,cx=0,n=20)=>{const P=[];for(let i=0;i<n;i++){const t=-PI/2-(i+.5)*2*PI/n,c=Math.cos(t),d=Math.sin(t);P.push([cx-a*Math.sign(c)*Math.pow(Math.abs(c),2/e),b*Math.sign(d)*Math.pow(Math.abs(d),2/e)])}return P};
const domeShell=(p,L,m)=>{for(let i=0;i<L.length-1;i++)frustum(oval(...L[i][1]),oval(...L[i+1][1]),L[i][0],L[i+1][0],m,p)};
const tagT=(t,o)=>{if(!o.aux)t.userData.part='T';return t},tagG=(b,o)=>{if(!o.aux)b.userData.part='GN';return b};
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
const bx0=bx,cy0=cy,tube0=tube;
const fajr27=(x,y,z=0,ry=0,o={})=>{const n=++tn,k=o.k||1,bx=(w,h,d,m,X,Y,Z,p)=>bx0(w*k,h*k,d*k,m,X*k,Y*k,Z*k,p),cy=(a,b,h,m,X,Y,Z,p,q)=>cy0(a*k,b*k,h*k,m,X*k,Y*k,Z*k,p,q),tube=(a,b,L,m,X,Y,Z,p,q)=>tube0(a*k,b*k,L*k,m,X*k,Y*k,Z*k,p,q);fuse(()=>{cy0(1.72*k,1.85*k,.34,trim,x,y-.05,z,root,24);cy0(1.6*k,1.6*k,.12,dkg,x,y+.27,z,root,24);bolts(x,y+.27,z,1.74*k,18)});
 const t=tagT(N(group(x,y+.38,z),'turret_'+n),o);t.rotation.y=ry;
 fuse(()=>{domeShell(t,[[0,[1.95,1.62,3.2]],[.85,[2.0,1.66,3.2]],[1.55,[1.72,1.45,2.9,-.1]],[2.05,[1.2,1.05,2.6,-.2]],[2.22,[.72,.62,2.4,-.25]]].map(([h,[a,b,e,c=0]])=>[h*k,[a*k,b*k,e,c*k]]),sup);bx(1.25,1.25,.52,dkg,1.2,.62,0,t);bx(1.1,.07,.66,trim,1.12,1.86,0,t);SD.forEach(s=>{bx(.9,1.3,.07,trim,1.25,.58,s*.31,t);bx(.8,.75,.08,trim,-.55,.14,s*1.63,t);bx(.62,.55,.1,lid,-.55,.24,s*1.65,t);for(let i=0;i<4;i++)bx(.34,.045,.12,wire,-1.32,.12+i*.24,s*1.6,t);bx(.5,.3,.1,dkg,.35,.3,s*1.63,t)});
  bx(.1,.95,.85,trim,-1.98,.1,0,t);bx(.14,.75,.6,lid,-2.0,.2,0,t);cy(.3,.34,.2,trim,-.75,2.0,.5,t,12);cy(.26,.26,.07,lid,-.75,2.2,.5,t,12);bx(.42,.28,.36,trim,.2,1.98,-.52,t);bx(.05,.16,.24,gl,.42,2.04,-.52,t);cy(.1,.12,.24,trim,-1.2,1.98,-.4,t,8);for(const u of[-.9,-.1])bx(.05,.05,2.5,trim,u,1.52+(u>-.5?.02:0),0,t)},t);
 bx(1.0,.05,.62,tm,-.3,2.2,0,t);
 const b=tagG(N(group(1.0*k,1.2*k,0,t),'barrel_'+n),o);fuse(()=>{bx(.9,.6,.44,trim,.2,-.3,0,b);tube(.21,.16,1.1,trim,.6,0,0,b,14);tube(.105,.078,2.6,dkg,1.65,0,0,b,12);tube(.15,.15,.4,dkg,4.2,0,0,b,12);for(let i=0;i<4;i++)tube(.165,.165,.04,trim,4.22+i*.1,0,0,b,12);tube(.05,.05,.03,blk0,4.6,0,0,b,8)},b);return t};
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
const mehrab=(x,y,z=0,ry=0)=>{fuse(()=>{cy(1.12,1.3,1.1,sup,x,y-.1,z,root,18);bolts(x,y,z,1.4,12);cy(1.4,1.45,.08,trim,x,y-.04,z,root,18);ladder(x,y,y+1,z+1.32,1)});const n=++tn,t=N(group(x,y+1,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(1.02,1.02,.18,dkg,0,0,0,t,16);SD.forEach(s=>{bx(.85,1.05,.14,trim,0,.12,s*1.06,t);bx(.4,.4,.2,dkg,-.1,.6,s*1.12,t)})},t);const b=N(group(0,.95,0,t),'barrel_'+n);b.rotation.z=.2;
 fuse(()=>SD.forEach(s=>{bx(4.9,.82,.86,sup,.1,-.4,s*.5,b);[-2.2,-1.5,-.8,0,.8,1.5,2.2].forEach(u=>bx(.09,.9,.92,trim,u,-.44,s*.5,b));bx(.07,.74,.78,lid,2.58,-.36,s*.5,b);bx(.09,.06,.6,dkg,2.6,-.02,s*.5,b);bx(.07,.74,.78,dkg,-2.4,-.36,s*.5,b);bar([-2.2,.46,s*.5],[2.3,.46,s*.5],.04,dkg,b)}),b);SD.forEach(s=>bx(.9,.05,.5,tm,-1.15,.42,s*.5,b));return t};
const noor=(x,y,s,n,o={})=>fuse(()=>{const L=o.L||6,r=o.r||.42,a=o.a??.24,p=r*2+.28,q=group(x,y,o.z||0),h=o.h??1.05,rows=o.rows||1;q.rotation.y=-s*PI/2;const W=(n-1)*p;
 const g=group(0,h,0,q);g.rotation.z=a;for(let j=0;j<rows;j++)for(let i=0;i<n;i++){const z=(i-(n-1)/2)*p,v=j*(r*2+.22);const m=Math.round(L/.86);if(o.box){bx(L,r*1.9,r*1.9,can,0,v-r*.95,z,g);for(let c=0;c<=m;c++)bx(.11,r*2.12,r*2.12,trim,-L/2+.2+c*(L-.4)/m,v-r*1.06,z,g);bx(.07,r*1.7,r*1.7,lid,L/2+.03,v-r*.85,z,g);bx(.09,.07,r*1.5,dkg,L/2+.05,v-.03,z,g);bx(.09,r*1.5,.07,dkg,L/2+.05,v-r*.75,z,g);bx(.07,r*1.7,r*1.7,dkg,-L/2-.03,v-r*.85,z,g)}else{tube(r,r,L,can,-L/2,v,z,g,14);for(let c=0;c<=m;c++)tube(r+.06,r+.06,.12,trim,-L/2+.2+c*(L-.52)/m,v,z,g,14);for(const e of[L/2-.02,-L/2-.08])tube(r+.03,r+.03,.1,lid,e,v,z,g,14);tube(r*.72,r*.72,.04,i%2?org:dkg,L/2+.07,v,z,g,12)}bar([-L/2+.2,v+r+.03,.14*r+z],[L/2-.2,v+r+.03,.14*r+z],.03,dkg,g);bx(.5,.05,.28,yel,L*.08,v+r+.0,z,g)}
 // cradles and slanted legs
 for(const u of[-L*.32,L*.29]){const Y=h+u*Math.sin(a)-r*1.1,X=u*Math.cos(a);bx(.2,.14,W+p*.95,dkg,X,Y-.12,0,q);if(rows>1)bx(.14,.12,W+p*.95,dkg,u,r+.05,0,g);for(let i=0;i<=n;i+=Math.max(1,n>2?2:1)){const z=(i-n/2)*p*.94;bar([X-.55,-.06,z],[X,Y,z],.06,dkg,q);bar([X+.4,-.06,z],[X,Y,z],.06,dkg,q);if(rows>1)bar([X,Y,z],[X-Math.sin(a)*(r*3.4),Y+r*3.6,z],.06,dkg,q)}}
 SD.forEach(e=>bx(L*.8,.1,.16,dkg,0,-.04,e*(W/2+p*.4),q))},root);
const asr=(x,y,z=0,k=1,ry=.35)=>{fuse(()=>cy(.3*k,.42*k,.6*k,dkg,x,y-.05,z,root,12));const r=N(group(x,y+.5*k,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);fuse(()=>{bx(.55,.35,.75,dkg,0,-.03,0,r);const q=group(.05,.28,0,r);q.rotation.z=.16;bx(.24,2.15,3.9,trim,0,0,0,q);bx(.06,1.95,3.7,arr2,.14,.1,0,q);for(let i=0;i<8;i++)bx(.06,.05,3.7,sup,.18,.18+i*.24,0,q);for(let i=-5;i<6;i++)bx(.06,1.95,.05,sup,.18,.1,i*.36,q);SD.forEach(s=>{bar([-.1,.3,s*1],[-.6,1.4,0],.055,dkg,q);bar([-.12,1.9,s*1.5],[-.12,.3,s*.3],.05,dkg,q)});bx(.36,.85,.9,dkg,-.28,.55,0,q);bx(.16,.24,2.2,dome,.0,2.18,0,q)},r)};
const mastPlat=(x,y,a,b,k=1)=>{bx(a*2,.14,b*2,trim,x,y,0);bx(a*2-.2,.05,b*2-.2,deck,x,y+.12,0);rail([[x-a,y+.12,-b],[x+a,y+.12,-b],[x+a,y+.12,b],[x-a,y+.12,b],[x-a,y+.12,-b]],.95,wire,1.3,.035);SD.forEach(s=>{for(const e of[1,-1]){bar([x+e*a*.85,y,s*b*.85],[x+e*a*.25,y-1.7*k,s*b*.25],.07,sup)}})};
const irMast=(x,y0,h,o)=>{const a=o.a,b=o.b,n=o.n||Math.round(h/(a*1.7)),w=f=>lerp(a,b,f),r=o.r||.1;lattice(x,y0-.05,y0+h,a,b,n,r);fuse(()=>{(o.plats||[]).forEach(([f,hx,hz])=>mastPlat(x+(o.dx||0),y0+h*f,hx,hz,a));bx(b*2+.9,.16,b*2+.9,trim,x,y0+h,0);bx(b*2+.8,.05,b*2+.8,deck,x,y0+h+.13,0);ladder(x-a*.9,y0+.2,y0+h-.4,0);
  // trunk of cables up the middle, emission sensor drums at the platforms' corners
  cy(b*.32,a*.32,h,trim,x,y0,0,root,10);(o.plats||[]).forEach(([f,hx,hz],i)=>{if(i%2==0)SD.forEach(s=>{for(const e of[1,-1]){cy(.2,.24,.45,trim,x+(o.dx||0)+e*(hx-.35),y0+h*f+.12,s*(hz-.35),root,10);cy(.3,.3,.5,dome,x+(o.dx||0)+e*(hx-.35),y0+h*f+.55,s*(hz-.35),root,10)}})})});
 (o.yards||[]).forEach(([f,L])=>fuse(()=>{const Y=y0+h*f;SD.forEach(s=>{bar([x,Y,0],[x,Y+L*.07,s*L],.09,sup);bar([x,Y-L*.28,s*w(f)*.8],[x,Y+L*.04,s*L*.55],.05,sup);for(const[k,q]of[[.45,.3],[.72,.25],[.97,.22]]){const v=Y+L*.07*k;cy(.035,.035,1.3,dkg,x,v,s*L*k,root,5);bx(q,q*1.3,q,trim,x,v-q*1.25,s*L*k)}})}));
 (o.bars||[]).forEach(([f,L,e=1],i)=>{const X=x+e*(w(f)+.95);fuse(()=>{bx(1.5,.12,1,trim,x+e*(w(f)+.6),y0+h*f,0);bar([X+e*.2,y0+h*f,0],[x+e*w(f),y0+h*f-1.1,0],.07,sup)});bars(X,y0+h*f+.12,0,L,.5-i)});
 if(o.radar)asr(x,y0+h+.15,0,o.radar,o.ry??.35);else if(o.dome){deckDome(x,y0+h+.1,0,o.dome)}
 SD.forEach(s=>{if(o.whip)bar([x,y0+h+.1,s*(b+.35)],[x-.3,y0+h+o.whip,s*(b+.6)],.045,dkg)})};
const auxMast=(x,y,h=6,k=1)=>{lattice(x,y-.05,y+h,.62*k,.3*k,Math.round(h/1.3),.055*k);fuse(()=>{cy(.3*k,.3*k,.5,trim,x,y+h-.02,0,root,10);SD.forEach(s=>{bar([x,y+h*.84,0],[x,y+h*.88,s*2*k],.06,sup);cy(.03,.03,1,dkg,x,y+h*.87,s*1.9*k,root,5);bx(.18,.3,.18,trim,x,y+h*.85-.2,s*1.5*k)})});ball(.62*k,dome,x,y+h+.4+.5*k,0)};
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
const WL=4.9,DY=9.9,H={draft:WL,xs:y=>-69.3+Math.max(0,WL-y)*.8,xb:y=>y>WL?62.2+(y-WL)*.9:62.2-(WL-y)*.55,yd:s=>DY+(s>.52?3.4*Math.pow((s-.52)/.48,2):0),
 bw:s=>7.7*(s<.45?lerp(.84,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2)),bd:s=>8.5*(s<.4?lerp(.94,1,s/.4):1-Math.pow((s-.4)/.6,3)),yk:s=>s<.33?3*Math.pow((.33-s)/.33,1.4):0};
hull({num:'78',nx:46.4,ny:6.6,nh:3,bul:1.05,bs:.87,bulb:[58,1.7,2.4],tb:.42,team:[[-68.8,62]],ports:[[-62,50,2.7,2.35],[-56,34,2.7,3.9]],moor:[[60,61.6],[-68.4,-66.8]],anc:60.4,prop:[-60,2,3.3,1.9,-36],bk:[-22,22,1.2,.4],
 bol:[61.4,54.6,34.5,24,-62,-67],ck:.8,cap:56.4,cz:1.5,brk:51.8,rail:[[-37,60]],fz:[31,60]});
SD.forEach(s=>fuse(()=>{patch(-68.8,58,WL+1.3,WL+1.42,trim,s,.1,40);for(const x of[-30,-8,14]){patch(x-1.3,x+1.3,6.2,7.5,trim,s,.07);for(let i=0;i<5;i++)patch(x-1.15,x+1.15,6.32+i*.22,6.43+i*.22,dkg,s,.12)}}));
// ---- foredeck
const YG=dk(45.6);fajr27(45.6,YG-.04,0,0,{k:1.42});
const C1=cells(37.4,dk(37.4)+.15,5,8,1.12,{h:.6,lx:.5,lz:.4,gap:4});
SD.forEach(s=>{hatch(58.6,dk(58.6),s*.9,.8);hatch(53.8,dk(53.8),s*2.2,.9);vent(50,dk(50),s*3.2,.85);locker(41.6,dk(41.6),s*4.6,1.3);reel(48.8,dk(48.8),s*4.2);buoy(42.6,dk(42.6),s*5.6,s);davit(50.4,dk(50.4),s*4.6,s,1.8);locker(33,dk(33),s*6.3,1.3);vent(41.4,dk(41.4),s*3.2,.8);bx(5.2,.06,.4,tm,51.2,dk(51.2)-.02,s*1.2).rotation.z=.09;buoy(32,dk(32),s*6.9,s)});
clutter(47.5,56,-3,3,x=>dk(x),5,[[45.6,0,4.6],[53.8,2.2,1],[53.8,-2.2,1],[50,3.2,.8],[50,-3.2,.8],[51.2,1.2,1.6],[51.2,-1.2,1.6]]);
// ---- step with the twin box launcher
const Y1=12.9,S1=blk(23,32.6,5.7,DY-.1,Y1,sup,0,.7,.2,[1.6,.01]);roof(S1,deck,.08,.2);mehrab(28,Y1+.05,0);
SD.forEach(s=>{const f=s>0?'S':'P';fuse(()=>{row(S1,f,24.4,29.8,3,11.5,.4,.4,gl,.14);door(S1,f,28.6,dk(28.6)+.08)});rail([[31.6,Y1+.05,0],[31.6,Y1+.05,s*3.6],[30,Y1+.05,s*5.2],[23.6,Y1+.05,s*5.2]],1,wire,1.6,.035);locker(24.6,Y1+.05,s*4.4,1.2)});door(S1,'F',1.6,dk(32.4)+.05);louv(S1,'F',-1.8,dk(32.4)+.5,1.5,1);
// ---- long lower house with open side decks, wide block under the bridge
const L1=blk(-37,23.4,5.3,DY-.1,Y1,sup,0,0,.12),L1b=blk(1.6,23.6,7.5,DY-.1,Y1,sup,.2,1.4,.2,[2.6,.8]);roof(L1,deck,.08,.15);roof(L1b,deck,.1,.2);
walls(L1,-36,0,{ports:[1.9],st:3.1,doors:[-34.6,-25,-15.4,-4.4],dress:1});walls(L1b,3,19.6,{ports:[1.9],st:2.4,doors:[3.6,11.4,18.6],flush:1,dress:0});
SD.forEach(s=>{const f=s>0?'S':'P';for(const x of[-30,-20.4,-10.4])louv(L1,f,x,10.5,1.6,1.4);louv(L1b,f,7.4,10.5,1.6,1);louv(L1b,f,15,10.5,1.6,1);dress(L1b,3,20,DY+.2,1.6);pipes(-24,-2,Y1-.7,s*5.32,.05);
 rail([[22,Y1+.05,s*5.0],[20.8,Y1+.05,s*7.1],[1.9,Y1+.05,s*7.1]],1,wire,1.7,.035)});
// ---- second level and bridge with visor roof
const Y2=16.0,Y3=19.1,L2=blk(-.6,22.2,6.4,Y1,Y2,sup,.3,.9,.3,[1.8,.6]),L3=blk(8.4,20.6,6.0,Y2,Y3,sup,.5,-.3,.15,[2,.6]);roof(L2,deck,.08,.2);
walls(L2,.6,18.6,{ports:[1.9],st:2.3,doors:[1.4,10],dress:1,flush:1});row(L2,'F',-3.6,3.6,6,14.6,.42,.42,gl,.14);
{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]];plate(P(8.4,21.7,6.35,2.3,.6),Y3-.02,Y3+.2,trim,root,0);plate(P(8.7,21.4,6.05,2.2,.6),Y3+.15,Y3+.24,deck,root,0)}
const YR=Y3+.22;strip(L3,'F',-3.7,3.7,8,17.5,.95,trim);cornerGlass(L3,17.5,.95);row(L3,'F',-3,3,4,16.5,.34,.3,gl,.12);
SD.forEach(s=>{const f=s>0?'S':'P';strip(L3,f,10.4,18.4,8,17.5,.95,trim);door(L3,f,9.5,Y2+.1);irWing(16.6,Y2+.1,5.8,8.4,s,3);louv(L2,f,5.4,13.4,2,1.3);
 rail([[21.2,YR,0],[21.2,YR,s*3.6],[19,YR,s*5.8],[9,YR,s*5.8]],1,wire,1.5,.035);rail([[21,Y2+.05,s*3.6],[19.4,Y2+.05,s*5.6]],1,wire,1.4,.035);rail([[-.2,Y2+.05,s*5.9],[8,Y2+.05,s*5.9]],1,wire,1.6,.035);
 deckDome(18.4,YR,s*4.2,.85);kamand(4.4,Y2+.05,s*4.2,-s*PI/2+s*.5,.85);whip(9.4,YR,s*5.4,8,-.6,s*1.4);decoys(21.0,Y1+.05,s*5.1,-s*.8);raft(1.2,Y2+.05,s*4.9,white);
 for(let i=0;i<4;i++)raft(6+i*1.7,Y1+.08,s*6.9,white);ladder(-.75,Y1,Y2,s*4)});
director(18.6,YR,0,0,1.15);bx(.6,.05,6.4,tm,20.6,YR+.02,0);bars(16.6,YR,1.9,2.2,.5);clutter(9.4,17.6,-4.6,4.6,YR,4,[[12.4,0,4.6],[18.4,4.2,1.2],[18.4,-4.2,1.2],[16.6,1.9,1.4]]);
// ---- array block and the great lattice mast
const YA=23.4,AB=blk(8.6,16,3.5,Y3+.1,YA,sup,.55,.55,.5,[1.5,1.5]);roof(AB,deck,.08,.15);for(const f of['S','P'])panel(AB,f,12.3,20.3,2.4,2.4);panel(AB,'F',0,20.3,2.4,2.4);panel(AB,'A',0,20.3,2.4,2.4);
fuse(()=>SD.forEach(s=>{for(let i=0;i<7;i++){hang(AB,s>0?'S':'P',11.3+i*.33,20.35,.04,2.3,trim,.32);hang(AB,'F',-1+i*.33,20.35,.04,2.3,trim,.32)}}));
rail([[9.4,YA+.05,-2.7],[15.2,YA+.05,-2.7],[15.2,YA+.05,2.7],[9.4,YA+.05,2.7],[9.4,YA+.05,-2.7]],.95,wire,1.4,.035);
irMast(12.2,YA,12.4,{a:1.65,b:.75,n:6,r:.11,plats:[[.34,2.3,2.2],[.66,1.7,1.7]],yards:[[.5,5.4],[.86,4]],bars:[[.36,3,1],[.68,2.2,1]],radar:1.55,whip:4});
// ---- waist: funnel, eight canisters crossing their fire, boats
const F1=irFunnel(-10.6,-2.2,3.2,Y1,20.2,{n:3,r:.62});
noor(-14.6,Y1+.05,1,4,{L:6.4,r:.45});noor(-20.4,Y1+.05,-1,4,{L:6.4,r:.45});
SD.forEach(s=>{rhib(-6.4,DY+1.5,s*6.9,0,7);fuse(()=>{for(const u of[-8,-4.8]){bx(.25,1.6,1.7,trim,u,DY-.05,s*6.9);bar([u,Y1,s*4.9],[u,Y1+2.2,s*5.3],.13,sup,root,8);bar([u,Y1+2.15,s*5.3],[u,Y1+2.5,s*6.9],.11,sup,root,6);bar([u,Y1+2.5,s*6.9],[u,DY+2.6,s*6.9],.025,dkg)}});gun23(3.3,Y1+.08,s*6.3,-s*PI/2+s*.5);vent(-12.2,Y1+.05,s*3.6,1);locker(-17.5,Y1+.05,s*4.2,1.4);
 tubes3(-26.6,DY,s*6.6,-s*.35)});
auxMast(-25.4,Y1,8.4,1.25);aerial([-25.4,Y1+7.4,0],[11.6,YA+10.6,0]);SD.forEach(s=>aerial([12.2,YA+6.5,s*5.2],[-4,20.2,s*1.8]));
// ---- hangar and the raised pad on pillars
const Y4=18.3,HG=blk(-37.6,-28.2,5.5,Y1-.05,Y4,sup,.1,.7,.25,[.6,.6]);roof(HG,deck,.08,.2);walls(HG,-36.6,-29.6,{ports:[3.6],st:2.3,doors:[-30],dress:1});kamand(-31.4,Y4+.05,0,PI,1);
SD.forEach(s=>{const f=s>0?'S':'P';louv(HG,f,-34,13.6,2.2,1.5);deckDome(-35.4,Y4+.05,s*3.6,1.0);});
fuse(()=>{const y=Y1+.1;bx(.3,4.3,6.2,trim,-37.55,y,0);bx(.36,4.1,5.8,lid,-37.58,y+.02,0);for(let k=0;k<9;k++)bx(.42,.06,5.7,dkg,-37.6,y+.4+k*.42,0);SD.forEach(s=>{door(HG,'A',s*4.3,y);hang(HG,'A',s*3.9,17.3,.5,.3,white,.4)});bx(.7,.8,2.2,sup,-37.7,17.3,0);bx(.1,.5,1.9,gl,-38.08,17.45,0)});
const PY=padDeck(-69.2,-37.6,Y1,8.4,{num:'78',cx:-57.4,cr:5});ab212(-51.6,PY,0,.1);
// under the pad: after house, cable drums, stern gun tubs beside it
const U=blk(-55,-37.2,4.6,DY-.1,Y1-.4,sup);walls(U,-54,-38.4,{doors:[-39.6,-47,-53.6],flush:1,dress:0});SD.forEach(s=>{const f=s>0?'S':'P';louv(U,f,-43.4,10.4,1.4,1.3);louv(U,f,-50.4,10.4,1.4,1.3);
 fuse(()=>{const o=cy(.75,.75,1.4,wire,-64,0,s*2.2,root,14);o.rotation.x=PI/2;o.position.y=DY+1;SD.forEach(d=>{const p=cy(1,1,.1,dkg,-64,0,s*2.2+d*.75,root,14);p.rotation.x=PI/2;p.position.y=DY+1});bx(.8,1,2.2,trim,-65.2,DY-.05,s*2.2)});rail(edge(-68.8,-38,3.4,.2,s),1,wire,1.9,.035);locker(-59.6,DY,s*5,1.4)});
// waist guns on tubs over the side deck
SD.forEach(s=>{fuse(()=>{cy(1.9,1.5,.5,sup,-24.2,Y1-.45,s*6.2,root,18);bar([-24.2,Y1-.4,s*7],[-24.2,DY+.6,s*5.35],.12,sup);const g=group(-24.2,Y1+.05,s*6.2);for(let i=0;i<10;i++){const a=(i-4.5)*.3;bx(.07,.95,.6,sup,Math.sin(a)*1.82,0,s*Math.cos(a)*1.82,g,PI/2+a*s)}});gun40(-24.2,Y1+.05,s*6.2,-s*PI/2+s*.3)});
// transom: number, ports, ensign staff
fuse(()=>{const x=-69.42;bx(.18,2,2.6,trim,x,6.4,0);bx(.22,1.8,2.4,dkg,x-.02,6.5,0);SD.forEach(s=>{bx(.18,.7,.9,trim,x,7.2,s*4.6);bx(.22,.5,.7,blk0,x-.02,7.3,s*4.6)})});
} });
