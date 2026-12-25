// Shahid Soleimani type catamaran missile corvette. 1 unit = 1 m: 65 m long, 20 m beam, 2.6 m draft.
// Two slim hulls under one deck with an open notch between the bows, faceted sloped houses, six slanted missile boxes in side bays, launch cells and a 30 mm gun forward, helicopter pad aft.
registerVehicle({ id:'ir-catamaran', nation:'Iran', name:'Catamaran missile corvette', role:'Twin-hulled missile corvette with six anti-ship missile boxes, launch cells and a helicopter pad', naval:true, draft:2.6,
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
const face=F((q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
// dish or drum directors: gunfire control and close-in
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
// row of bell-shaped emission sensors on a mast flank
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);t.userData.part='T';
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const octo=(g,r,x,m,t)=>{const o=add(memo('oc'+r+t,()=>new T.CylinderGeometry(r,r,t,8)),m,x,0,0,g);o.rotation.set(0,PI/8,-PI/2,'ZYX');return o};
const facet=(k,a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
const cells=(x,y,nx,nz,p,o={})=>{const h=o.h||.4,lx=o.lx??.25,lz=o.lz??.2,gp=o.gap||99,g=group(x,y,0);g.rotation.z=o.tilt||0;const gx=Math.floor((nx-1)/gp)*.35,gz=Math.floor((nz-1)/gp)*.35,L=nx*p+gx,W=nz*p+gz,R=(a,b)=>[[-a,-b],[a,-b],[a,b],[-a,b]];
 fuse(()=>{frustum(R(L/2+.35+lx,W/2+.35+lz),R(L/2+.35,W/2+.35),-.6,h,sup,g);bx(L+.12,.08,W+.12,blk0,0,h-.02,0,g);
  const put=(i,n,q)=>(i-(n-1)/2)*p+Math.floor(i/gp)*.35-q/2;
  for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const u=put(i,nx,gx),v=put(j,nz,gz),e=v<0?-1:1;bx(p*.88,.1,p*.88,lid,u,h+.05,v,g);bx(p*.7,.04,p*.7,trim,u,h+.14,v,g);bx(p*.5,.05,p*.1,lid,u,h+.17,v-e*p*.16,g);for(const d of[-.25,.25])bx(p*.14,.12,p*.12,steel,u+d*p,h+.08,v+e*p*.4,g)}
  const rim=(a,b,c,d)=>{bx(a,.16,b,sup,c,h-.02,d,g)};SD.forEach(s=>{rim(L+.55,.16,0,s*(W/2+.2));rim(.16,W+.55,s*(L/2+.2),0)});
  if(gp<99){for(let k=gp;k<nx;k+=gp){const u=(put(k-1,nx,gx)+put(k,nx,gx))/2;bx(.26,.17,W+.1,trim,u,h,0,g)}for(let k=gp;k<nz;k+=gp){const v=(put(k-1,nz,gz)+put(k,nz,gz))/2;bx(L+.1,.17,.26,trim,0,h,v,g)}}
 },root);return{L:L+.7+lx*2,W:W+.7+lz*2,top:h}};
const panelMast=(x,y,o)=>{const{w0,w1,h,r}=o,c=o.c??w0*.16,at=o.at??.42,g=group(x,y,0);g.rotation.y=PI/4;const O=(w,k)=>[[-w,-w+k],[-w+k,-w],[w-k,-w],[w,-w+k],[w,w-k],[w-k,w],[-w+k,w],[-w,w-k]],an=Math.atan((w0-w1)/h),wa=t=>lerp(w0,w1,t);
 frustum(O(w0+.25,c+.1),O(w0+.12,c+.06),-.1,.55,sup,g);frustum(O(w0,c),O(w1,c*w1/w0),0,h,sup,g);
 for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.y=i*PI/2;const f=group(wa(at),h*at,0,q);f.rotation.z=an;
  octo(f,r*1.14,.03,trim,.14);octo(f,r*1.02,.08,arr,.16);const n=5,p=r*1.72/n;fuse(()=>{for(let a=0;a<n;a++)for(let b=0;b<n;b++){const u=(a-2)*p,v=(b-2)*p;if(Math.abs(a-2)+Math.abs(b-2)<4)bx(.05,p*.86,p*.86,arr2,.17,u-p*.43,v,f)}
   for(let k=0;k<16;k++){const a=k*PI/8;bx(.08,.09,.09,steel,.1,Math.sin(a)*r*1.05-.045,Math.cos(a)*r*1.05,f)}
   bx(.1,.1,r*2.1,trim,.02,-r*1.45,0,f);for(let k=0;k<4;k++)bx(.1,.07,r*.9,dkg,.02,-r*1.45-.3-k*.17,-r*.35,f);bx(.12,.62,.5,trim,.01,-r*1.45-.85,r*.55,f);bx(.14,.5,.38,dkg,.02,-r*1.45-.79,r*.55,f);
   const H1=h*(1-at);for(let k=0;k<Math.floor((H1-r*1.3)/.34);k++)bx(.12,.045,.42,wire,.03,r*1.3+k*.34,-wa(.9)*.5,f);
  });if(o.stripe)bx(.07,.11,w1*1.5,tm,.02,(h*(1-at))/Math.cos(an)*.72,0,f);
  // sensor boxes under the crown
  const e=group(wa(.93),h*.93,0,q);e.rotation.z=an;fuse(()=>{SD.forEach(s=>{bx(.34,.5,.5,trim,.1,-.3,s*w1*.5,e);bx(.1,.34,.34,arr,.28,-.22,s*w1*.5,e)})})}
 const W=w1*1.28;frustum(O(w1,c*w1/w0),O(W,c*.7),h-.02,h+.35,trim,g);frustum(O(W,c*.7),O(W,c*.7),h+.35,h+.45,dkg,g);const P=O(W-.08,c*.7).map(([a,b])=>{const v=V(a,0,b).applyAxisAngle(V(0,1,0),PI/4);return[x+v.x,y+h+.45,v.z]});rail([...P,P[0]],1,wire,1.1,.03);return{top:y+h+.45,w:W}};
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const decoys=(x,y,z,ry)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.55,.65,.3,sup,0,-.05,0,g,14);bx(1,.16,1.3,trim,0,.24,0,g);SD.forEach(s=>bx(.5,.75,.1,trim,0,.35,s*.68,g));const q=group(0,.75,0,g);q.rotation.z=.5;bx(.95,.78,1.18,sup,0,-.36,0,q);bx(.05,.7,1.08,blk0,.48,-.32,0,q);for(let i=0;i<4;i++)for(let j=0;j<6;j++)tube(.07,.07,.1,dkg,.46,-.22+i*.17,(j-2.5)*.17,q,8);bx(.05,.5,.8,trim,-.49,-.24,0,q)},root);
const tagT=(t,o)=>{if(!o.aux)t.userData.part='T';return t},tagG=(b,o)=>{if(!o.aux)b.userData.part='GN';return b};
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
const gun30=(x,y,z=0,ry=0,o={})=>{const n=++tn;fuse(()=>{cy(1.12,1.25,.32,trim,x,y-.05,z,root,20);cy(1.02,1.02,.1,dkg,x,y+.25,z,root,20);bolts(x,y+.25,z,1.12,12)});const t=tagT(N(group(x,y+.34,z),'turret_'+n),o);t.rotation.y=ry;const O=(...a)=>facet(.72,...a);
 fuse(()=>{frustum(O(-1.9,1.9,1.45,.5,1.1),O(-2.05,2.1,1.55,.5,1.1),0,.42,sup,t);frustum(O(-2.05,2.1,1.55,.5,1.1),O(-1.3,.4,.8,.35,.5),.42,1.5,sup,t);bx(.8,.7,.42,dkg,.85,.42,0,t);bx(.08,.7,.7,trim,-1.42,.06,0,t);bx(.1,.55,.45,lid,-1.44,.13,0,t);SD.forEach(s=>{bx(.6,.36,.07,trim,-.5,.04,s*1.1,t);bx(.4,.24,.1,dkg,.2,.1,s*1.1,t);for(let i=0;i<3;i++)bx(.28,.04,.1,wire,-1.1,.08+i*.15,s*1.08,t)});
  cy(.2,.26,.3,trim,-.5,1.46,.0,t,12);bx(.42,.42,.5,sup,-.5,1.74,0,t);bx(.05,.2,.16,gl,-.27,1.84,-.1,t);bx(.05,.13,.13,gl,-.27,1.87,.13,t);bx(.5,.03,.55,trim,-.5,2.15,0,t)},t);bx(.5,.05,.8,tm,-.1,1.5,0,t);
 const b=tagG(N(group(.62,.88,0,t),'barrel_'+n),o);fuse(()=>{bx(.7,.36,.34,trim,.1,-.18,0,b);tube(.12,.09,.7,trim,.42,0,0,b,12);tube(.06,.045,1.7,dkg,1.1,0,0,b,10);tube(.075,.075,.3,dkg,2.75,0,0,b,10);for(let i=0;i<3;i++)tube(.085,.085,.03,trim,2.78+i*.1,0,0,b,10);tube(.03,.03,.02,blk0,3.04,0,0,b,8)},b);return t};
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
const deckDome=(x,y,z,r)=>{fuse(()=>{cy(r*.66,r*.85,r*.75,trim,x,y-.05,z,root,16);cy(r*.86,r*.7,.12,sup,x,y+r*.7-.08,z,root,16)});ball(r,dome,x,y+r*1.42,z)};
const irFunnel=(x0,x1,w,y0,y1,o={})=>{const h=y1-y0,F=blk(x0,x1,w,y0-.05,y1,sup,h*.13,h*.09,h*.07,[.5,.5]),n=o.n||2,r=o.r||.42;SD.forEach(s=>{const f=s>0?'S':'P',c=(F.A(y0+h*.4)+F.F(y0+h*.4))/2,L=x1-x0;louv(F,f,c,y0+h*.1,L*.52,h*.26);louv(F,f,c,y0+h*.44,L*.4,h*.18);hang(F,f,c+.05,y0+h*.76,L*.66,h*.09,tm,.1);fuse(()=>{for(const u of[-.36,.36])hang(F,f,c+L*u,y0+h*.36,.14,h*.44,trim,.14);bar([x1-h*.03-.5,y0,s*(w-.1)],[x1-h*.09-.5,y1-.1,s*(w-h*.07+.05)],.06,trim)})});ladder(x0+h*.07-.12,y0+.1,y1-.3,0);
 const q=(d,e)=>F.o(x0+F.a+d,x1-F.b-d,w-F.c-d);fuse(()=>{frustum(q(-.08),q(.05),y1-.05,y1+h*.13,blk0);const Y=y1+h*.13,X0=x0+F.a+r+.35,X1=x1-F.b-r-.35;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(X0,X1,n>1?i/(n-1):.5),z=s*(w-F.c)*.44;cy(r,r*1.06,.9,dkg,x,Y-.05,z,root,14);cy(r*1.08,r*1.08,.1,trim,x,Y+.55,z,root,14);cy(r*.8,r*.8,.05,blk0,x,Y+.82,z,root,12)})});return F};
const director=(x,y,z=0,ry=0,k=1)=>{fuse(()=>cy(.62*k,.8*k,.8*k,sup,x,y-.05,z,root,14));const t=N(group(x,y+.72*k,z),'radar_'+(++rn));t.rotation.y=ry;t.scale.set(k,k,k);fuse(()=>{cy(.66,.66,.2,dkg,0,0,0,t,14);bx(1,1.05,1.2,sup,0,.18,0,t);tube(.2,.8,.36,dome,.5,1.05,0,t,18);tube(.05,.05,.55,dkg,.7,1.05,0,t,6);SD.forEach(s=>{tube(.19,.19,.6,dkg,.1,.55,s*.74,t,10);tube(.15,.15,.03,gl,.7,.55,s*.74,t,10);bx(.4,.5,.12,trim,-.1,.35,s*.64,t)});bx(.5,.3,.5,trim,-.2,1.2,0,t)},t)};
const aerial=(a,b)=>bar(a,b,.022,dkg,root,3);
const ab212=(x,y,z=0,ry=0)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9aa19b),hs=paint(0x5d7270);
 fuse(()=>{loft([[-2.8,1.45,2.7,.5],[-1.6,.8,2.85,1.1],[2,.72,2.8,1.18],[3,.8,2.2,1],[3.7,.95,1.7,.65],[4.1,1.1,1.45,.3]],hb,h);loft([[-1.6,.78,1.3,1.13],[2,.7,1.25,1.21],[3,.78,1.2,1.03]],hs,h,.2);loft([[-2.6,2.6,3.2,.4],[-1,2.6,3.45,.7],[1.2,2.65,3.45,.7],[2,2.7,2.95,.5]],hb,h);loft([[-8,2.15,2.5,.13],[-5,1.95,2.6,.25],[-2.6,1.7,2.7,.45]],hb,h);bx(.6,.42,.62,org,-6.3,2.08,0,h);frustum([[-8.4,-.08],[-7.3,-.08],[-7.3,.08],[-8.4,.08]],[[-9,-.06],[-8.4,-.06],[-8.4,.06],[-9,.06]],2.2,4,hs,h);bx(.7,.07,2.6,hb,-6.1,2.35,0,h);bx(.06,.75,1.7,gl,2.72,1.85,0,h).rotation.z=.6;bx(.8,.04,.5,tm,-.4,3.43,0,h);
  SD.forEach(s=>{bx(.9,.7,.05,gl,1.75,1.8,s*1.17,h);bx(1,.65,.05,gl,.3,1.8,s*1.18,h);bx(1,.65,.05,gl,-.85,1.8,s*1.15,h);bar([.95,.9,s*1.2],[.95,2.6,s*1.16],.02,dkg,h);bar([-1.8,.05,s*1.25],[2,.05,s*1.25],.05,dkg,h);bar([2,.05,s*1.25],[2.5,.3,s*1.25],.05,dkg,h);[-1,1.2].forEach(u=>bar([u,.05,s*1.25],[u,.9,s*.6],.05,dkg,h));tube(.17,.17,.7,dkg,-3,2.95,s*.28,h,8);bx(.7,.3,.05,dkg,.9,3,s*.7,h)})},h);
 const r=N(group(0,3.4,0,h),'rotor_1');r.rotation.y=.75;fuse(()=>{cy(.08,.1,.65,dkg,0,-.05,0,r,8);bx(.9,.12,.2,dkg,0,.5,0,r);SD.forEach(s=>{const b=bx(6.6,.05,.36,blk0,s*3.8,.54,0,r);b.rotation.z=-s*.02;bx(.35,.06,.37,white,s*6.9,.47,0,r)});bx(.06,.06,1.8,dkg,0,.35,0,r)},r);
 const q=N(group(-8.55,3.5,.12,h),'rotor_2');q.rotation.z=.6;fuse(()=>{tube(.05,.05,.3,dkg,-.15,0,0,q,6).rotation.y=PI/2;bx(.13,2.2,.04,dkg,0,-1.1,.08,q)},q);return h};
// outer hull surface (H) of the pair; each hull is centred on zc
const WL=2.6,DY=7.0,zc=7.3,YW=4.7,tap=(s,p)=>s<.5?1:1-Math.pow((s-.5)/.5,p);
const H={draft:WL,xs:y=>-32.4+Math.max(0,WL-y)*.5,xb:y=>y>WL?29.2+(y-WL)*.62:29.2-(WL-y)*.35,yd:s=>DY+(s>.84?.75*Math.pow((s-.84)/.16,1.5):0),bw:s=>zc+1.95*tap(s,2.1)*(s<.2?lerp(.9,1,s/.2):1),bd:s=>zc+2.65*tap(s,3.4),yk:()=>0};
const keel=s=>s<.25?1.3*Math.pow((.25-s)/.25,1.4):0;
const inn=(s,y)=>{const b=1.95*tap(s,2.1)*(s<.2?lerp(.9,1,s/.2):1);return zc-(y>=WL?b+.35*tap(s,3)*clamp((y-WL)/3):b*Math.sqrt(1-Math.pow(1-clamp((y-keel(s))/(WL-keel(s))),2.6)))};
const out=(s,y)=>y>=WL?half(s,y):2*zc-inn(s,y);
const cskin=(lo,hi,m,rows,ns=48,pw=1)=>{const o=[],P=(f,i,j)=>{const s=i/ns,y=lerp(lo(s),hi(s),Math.pow(j/rows,pw));return[lerp(H.xs(y),H.xb(y),s),y,f(s,y)]},k=a=>[a[0],a[1],-a[2]];
 for(let j=0;j<rows;j++){for(let i=0;i<ns;i++){const[a,b,c,d]=[P(out,i,j),P(out,i+1,j),P(out,i+1,j+1),P(out,i,j+1)],[e,f,g,h]=[P(inn,i,j),P(inn,i+1,j),P(inn,i+1,j+1),P(inn,i,j+1)];quad(o,a,b,c,d);quad(o,k(a),k(d),k(c),k(b));quad(o,e,h,g,f);quad(o,k(e),k(f),k(g),k(h))}
  const a=P(inn,0,j),b=P(out,0,j),c=P(out,0,j+1),d=P(inn,0,j+1);quad(o,a,b,c,d);quad(o,k(a),k(d),k(c),k(b))}return mesh(o,m)};
cskin(keel,()=>WL-.4,low,7,48,1.8);cskin(()=>WL-.4,()=>WL+.35,blk0,1);cskin(()=>WL+.35,H.yd,hullM,4);
{const o=[],n=48;for(let i=0;i<n;i++){const P=(f,i)=>{const s=i/n,y=H.yd(s);return[lerp(H.xs(y),H.xb(y),s),y,f(s,y)]},a=P(inn,i),b=P(inn,i+1),c=P(out,i+1),d=P(out,i),k=a=>[a[0],a[1],-a[2]];quad(o,d,c,b,a);quad(o,k(a),k(b),k(c),k(d))}mesh(o,deck);
 // low bulwark round each bow, tunnel roof and the cross deck with its raked front
 const q=[],P=(f,s,u)=>{const y=H.yd(s)+u;return[lerp(H.xs(DY),H.xb(DY),s),y,f(s,H.yd(s))]};for(let i=0;i<8;i++){const a=lerp(.9,1,i/8),b=lerp(.9,1,(i+1)/8),h=s=>.55*clamp((s-.9)/.03),k=a=>[a[0],a[1],-a[2]];for(const f of[out,inn]){const v=[P(f,a,-.02),P(f,b,-.02),P(f,b,h(b)),P(f,a,h(a))];quad(q,...v);quad(q,...v.map(k))}}mesh(q,bul)}
frustum([[-32.3,-5.6],[18.6,-5.6],[18.6,5.6],[-32.3,5.6]],[[-32.3,-5.6],[21.6,-5.6],[21.6,5.6],[-32.3,5.6]],YW,DY,hullM);plate([[-32.2,-5.6],[21.5,-5.6],[21.5,5.6],[-32.2,5.6]],DY-.05,DY+.015,deck,root,0);
fuse(()=>{for(const z of[-3.4,-1.2,1.2,3.4])bx(50,.35,.3,hullM,-6.6,YW-.3,z);for(let i=0;i<6;i++){const q=bx(.1,1.7,.14,trim,20.0,5,-4.5+i*1.8);q.rotation.z=-.92}});
SD.forEach(s=>{
 patch(-32,28.4,q=>dk(q)-.98,q=>dk(q)-.66,tm,s,.07,30);
 fuse(()=>{patch(-32,29,WL+1.5,WL+1.6,trim,s,.08,30);for(let x=-30;x<26;x+=4)patch(x,x+.5,3.6,3.95,x%3?dkg:gl,s,.06);for(let x=-28;x<24;x+=6.5)patch(x,x+.3,q=>dk(q)-.4,q=>dk(q)-.18,dkg,s,.06);for(const x of[-22,-8,6]){patch(x-1,x+1,3.4,4.4,trim,s,.07);for(let i=0;i<5;i++)patch(x-.9,x+.9,3.48+i*.18,3.57+i*.18,dkg,s,.11)}
  for(let i=0;i<4;i++)for(const x of[-31.8,24.6])patch(x,x+.35,3.1+i*.4,3.25+i*.4,white,s,.05);patch(27.6,28.8,q=>dk(q)-2,q=>dk(q)-.95,dkg,s,.06);bx(.2,.95,.2,steel,28.2,5.3,s*(zAt(28.2,5.8)+.12));bx(.85,.24,.22,steel,28.2,5.3,s*(zAt(28.2,5.4)+.14))});
 {const h=1.85,W=persSeg('32',h,()=>{}),X=s>0?20.6:20.6+W;persNum('32',X,3.55,h,blk0,s,.07,.115);persNum('32',X,3.55,h,white,s,.11,.075)}
 // shafts, propellers, rudders on each hull
 fuse(()=>{bar([-27.5,1.1,s*zc],[-17,1.5,s*zc],.13,steel);bar([-26.2,1.1,s*zc],[-26,2.3,s*zc],.1,low);bx(1.2,1.7,.2,low,-30.2,.35,s*zc)});const pr=N(group(-27.6,1.1,s*zc),'propeller_'+(s>0?1:2));fuse(()=>{tube(.22,.15,.6,mats.brass,-.4,0,0,pr);for(let i=0;i<5;i++){const q=group(0,0,0,pr);q.rotation.x=i*PI*2/5;bx(.08,.85,.42,mats.brass,0,.08,0,q).rotation.y=.5}},pr);
 // bow fittings: capstan, chain, bollards, hatch, rail round both edges
 fuse(()=>{cy(.32,.38,.5,trim,27.4,dk(27.4)-.05,s*zc,root,12);cy(.45,.45,.12,steel,27.4,dk(27.4)+.42,s*zc,root,12);for(let i=0;i<8;i++)bx(.3,.1,i%2?.2:.1,dkg,27.8+i*.36,dk(27.8+i*.36)-.03,s*(zc+.25-i*.03));for(const x of[29,24.6,-31])for(const d of[0,.5]){cy(.12,.14,.42,steel,x+d,dk(x)-.04,s*(x>0?zc+(x>28?.45:1.6):9.3),root,8)}hatch(25,dk(25),s*(zc-.6),.75);vent(23.2,DY,s*(zc+1.4),.75);buoy(22.6,DY,s*(zc-1.7),s);cy(.03,.05,2.2,wire,30.6,dk(30.6)-.1,s*zc,root,5)});
 rail(edge(19.5,31.4,2.4,.14,s),.95,wire,1.6,.03);{const P=[];range(22,31.4,2.4,x=>{const u=sOf(x,dk(x));P.push([x,dk(x)-.03,s*(inn(u,dk(x))+.14)])});rail(P,.95,wire,1.6,.03)}});
rail([[21.4,DY,-5.0],[21.4,DY,5.0]],.95,wire,1.6,.03);
// ---- low faceted fore house: 30 mm gun, launch cells for six large and sixteen small missiles
const Y0=9.3,A0=flush(8,20.4,DY-.1,Y0,1.0,0,2.4,5.2,.1);lay(A0,deck,.2);
SD.forEach(s=>{const f=s>0?'S':'P';door(A0,f,10,DY+.05);louv(A0,f,12.6,7.5,1.6,1);fuse(()=>{for(const x of[14.6])hang(A0,f,x,8.2,.34,.34,gl,.12);hang(A0,'F',s*1.6,7.7,.9,.7,trim,.14);hang(A0,'F',s*1.6,7.78,.74,.54,dkg,.2);const q=wallAt(A0,1,s,8.1);bx(.1,1.1,2.6,trim,0,-.55,0,q);bx(.14,.95,2.4,sup,0,-.48,0,q)})});
rail([[8.8,Y0+.08,-8.1],[13.4,Y0+.08,-7.9],[17.5,Y0+.08,-3.6],[17.5,Y0+.08,3.6],[13.4,Y0+.08,7.9],[8.8,Y0+.08,8.1]],.95,wire,1.5,.03);
gun30(15.6,Y0+.05,0);
SD.forEach(s=>{const g=group(0,0,s*5.1),q=(()=>{fuse(()=>{const L=4.4,W=2.6,h=.3;frustum([[8.6,-W/2-.3],[8.6+L+.3,-W/2-.3],[8.6+L+.3,W/2+.3],[8.6,W/2+.3]],[[8.7,-W/2],[8.6+L,-W/2],[8.6+L,W/2],[8.7,W/2]],Y0,Y0+h+.1,sup,g);for(let i=0;i<3;i++){bx(1.2,.1,1.15,lid,9.5+i*1.35,Y0+h+.08,-.6,g);bx(.9,.05,.85,trim,9.5+i*1.35,Y0+h+.17,-.6,g);bx(.16,.12,.7,steel,9.0+i*1.35,Y0+h+.1,-.6,g)}for(let i=0;i<6;i++)for(let j=0;j<2;j++){bx(.52,.1,.46,lid,9.15+i*.68,Y0+h+.08,.35+j*.55,g);bx(.3,.05,.26,trim,9.15+i*.68,Y0+h+.17,.35+j*.55,g)}},root)})();locker(14.2,Y0+.05,s*4.6,1);hatch(16.6,Y0+.05,s*2.3,.7)});
// ---- main house: walls run on from the hull side; deep bays amidships for the missile boxes
const Y1=10.6,A=flush(-2.2,9,DY-.1,Y1,1.35,.5,.8,0,.1);lay(A,deck,.2);redge(A,-1.2,7.6,3);
const C=blk(-13.4,-1.4,2.15,DY-.1,Y1,sup,0,0,.25);roof(C,deck,.08,.15);
const B=flush(-15.6,-12.2,DY-.1,Y1,1.35,.9,.1,0,.1);lay(B,deck,.2);redge(B,-14.4,-12.5,1.6);
SD.forEach(s=>{const f=s>0?'S':'P';noor(-7.2,DY,s,3,{L:6.3,r:.6,a:.34,h:1.55,z:s*5.9,box:1});
 // blast plate behind the boxes, low screen at the deck edge
 fuse(()=>{for(let i=0;i<6;i++)bx(.1,3,.1,trim,-11.6+i*1.8,DY,s*2.25);rail(edge(-12,-2.4,2.4,.15,s),.95,wire,1.5,.03)});
 door(A,f,-.6,DY+.05);door(A,f,6.4,DY+.05);louv(A,f,1.7,8,1.8,1.2);louv(A,f,4,8,1.4,1.2);louv(B,f,-14,8.2,1.4,1.2);door(C,f,-12.4+.6,DY+.05);door(C,f,-2.6,DY+.05);dress(A,-1.2,7.6,DY+.2,1.8);
 fuse(()=>{for(const x of[-.6,2.8,5,7.4])hang(A,f,x,9.65,.34,.34,gl,.12)});
 // hangar face over the pad: doors, lamp, window
 fuse(()=>{const y=DY+.1;door(B,'A',s*6.6,y);door(B,'A',s*1.1,y);louv(B,'A',s*4,7.7,2.2,1.4);hang(B,'A',s*3.6,9.9,.9,.4,gl,.14);hang(B,'A',s*6.2,10.1,.3,.2,white,.34)});
 kamand(-13.6,Y1+.05,s*6.4,PI-s*.8,.62);raft(-13.2,Y1+.08,s*3.4,white);raft(-10.9,Y1+.08,s*1.4,white);
 whip(-15,Y1+.05,s*4.6,5.4,-.4,s*.8)});
// ---- bridge pyramid with its wrap of windows, sealed mast, pale domes
const Y2=14.6,BR=blk(-1.6,10.6,6.2,Y1-1.35,Y2,sup,1.4,3.3,1.9,[3.2,1.6]);roof(BR,deck,.08,.18);strip(BR,'F',-1.55,1.55,4,13.1,.8,trim);cornerGlass(BR,13.1,.8);
SD.forEach(s=>{const f=s>0?'S':'P';strip(BR,f,2.3,5.3,4,13.1,.8,trim);louv(BR,f,1.4,11.2,1.5,1);door(BR,f,3.4,Y1+.05);fuse(()=>{for(const x of[5.2,.8])hang(BR,f,x,11.9,.34,.34,gl,.12);row(BR,'F',s*.8,s*2,2,11,.34,.34,gl,.12)});dress(BR,.4,6,Y1+.2,1.5);
 rail([[6.7,Y2+.05,s*1.4],[4.6,Y2+.05,s*3.9],[.6,Y2+.05,s*4],[.1,Y2+.05,s*3]],.95,wire,1.3,.03);deckDome(5,Y2+.05,s*2.9,.5);deckDome(.9,Y2+.05,s*3.1,.62);decoys(7.4,Y1+.02,s*6.0,-s*.9);kamand(.6,Y1+.05,s*6.9,-s*PI/2+s*.6,.62);whip(3,Y2+.05,s*4,4.6,-.4,s*.9)});
bx(.6,.06,3.2,tm,6.5,Y2+.07,0);director(5.0,Y2+.05,0,0,.72);
const PM=panelMast(1.9,Y2,{w0:1.75,w1:.95,h:4.6,r:.95,at:.5,stripe:0});
fuse(()=>{cy(.6,.75,.5,trim,1.9,PM.top-.05,0,root,14);SD.forEach(s=>{bar([1.7,PM.top+.2,s*.5],[1.7,PM.top+.7,s*2.6],.06,trim);for(const k of[1.3,2,2.5]){cy(.03,.03,.9,dkg,1.7,PM.top+.2+k*.2,s*k,root,5);bx(.18,.24,.18,trim,1.7,PM.top-.05+k*.2,s*k)}});bar([1.2,PM.top,0],[1.0,PM.top+4.2,0],.06,trim)});ball(.95,dome,1.9,PM.top+1.2,0);
fuse(()=>{bx(1.3,.1,.9,trim,3.4,16.5,0);SD.forEach(s=>bar([3.9,16.5,s*.3],[2.9,15.6,s*.3],.05,trim))});bars(3.6,16.55,0,1.9,.35);
// ---- twin exhaust casing behind the mast, rockets, small gear
{const F=irFunnel(-8.6,-4.2,1.55,Y1,13.2,{n:2,r:.27});SD.forEach(s=>{rocket107(-3,Y1+.05,s*1.1,-s*.5);vent(-10.2,Y1+.05,s*.9,.8)});bx(.9,.06,1.6,tm,-12.0,Y1+.07,0)}
clutter(8.2,8.6,-3,3,Y0+.05,2);aerial([1.2,PM.top+3,0],[-14,Y1+1,0]);
// ---- helicopter pad over the stern, nets folded out along three sides
const FY=(()=>{const x0=-32.2,x1=-15.7,Y=DY+.1,cx=-25,cr=4;const w=x=>zAt(x,DY)-.12;plate([[x0,-w(x0)],[x1,-w(x1)],[x1,w(x1)],[x0,w(x0)]],DY-.02,Y,fd,root,0);
 SD.forEach(s=>fuse(()=>{range(x0+1,x1-1.1,1.9,x=>{const e=w(x)+.1,q=bx(1.75,.04,1,dkg,x,DY-.2,s*(e+.45));q.rotation.x=-s*.2;for(const u of[-.88,.88])bar([x+u,DY-.32,s*(e-.1)],[x+u,DY,s*(e+.95)],.035,wire,root,4);bar([x-.92,DY,s*(e+.95)],[x+.92,DY,s*(e+.95)],.035,wire,root,4)});for(let x=x0+1;x<x1;x+=3)cy(.09,.12,.12,trim,x,Y-.02,s*(w(x)-.2),root,6);bx(15.4,.04,.16,white,-23.9,Y-.01,s*8.9);bx(4.4,.04,.15,yel,-18.4,Y-.01,s*4)}));
 fuse(()=>{range(-8.6,8.6,1.75,z=>{const q=bx(.95,.04,1.6,dkg,x0-.5,DY-.2,z);q.rotation.z=-.2;bar([x0-.02,DY-.32,z-.82],[x0-1,DY,z-.82],.035,wire,root,4);bar([x0-1,DY,z-.86],[x0-1,DY,z+.86],.035,wire,root,4)});range(x0+2.4,x1-1,3,x=>bx(.05,.03,18.6,seam,x,Y-.015,0));for(let x=x0+2;x<x1-1;x+=2.1)for(let i=-4;i<=4;i++)bx(.22,.03,.22,steel,x,Y-.01,i*1.9+.3);bx(.18,.04,17.8,white,-19.6,Y-.01,0);bx(15.4,.04,.12,white,-23.9,Y-.012,0);SD.forEach(s=>bx(2.8,.04,.42,white,cx,Y-.005,s*1));bx(.42,.04,1.8,white,cx,Y-.005,0)});
 ring(cr-.34,cr,tm,cx,Y+.03,0,root,48);ring(cr*.72,cr*.72+.24,white,cx,Y+.028,0,root,48);persDeck('32',-30.4,Y,5.6,1.5,white,-PI/2);return Y})();
ab212(-22.6,FY,0,.08);
// stern: ramp door over the tunnel, boat inside it, quarter lamps
fuse(()=>{const x=-32.42;bx(.16,1.5,8.6,trim,x,5.0,0);bx(.2,1.3,4,dkg,x-.02,5.1,2.1);bx(.2,1.3,4,dkg,x-.02,5.1,-2.1);for(let i=0;i<4;i++)bx(.24,.05,8.3,trim,x-.03,5.25+i*.3,0);SD.forEach(s=>{bx(.18,.8,.8,trim,x,5.4,s*7.4);bx(.22,.6,.6,dkg,x-.02,5.5,s*7.4);bx(.12,.3,3,tm,x,6.1,s*7.4)})});
} });
