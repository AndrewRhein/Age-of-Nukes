// Makran type base ship. 1 unit = 1 m: 222 m long, 36 m beam, 11 m draft.
// A converted tanker: long low turquoise deck with pipe runs, raised helicopter platform behind the forecastle, six missile speedboats on cradles, two deck cranes, stacks of workshop containers, white-domed accommodation block and funnel aft.
registerVehicle({ id:'ir-makran', nation:'Iran', name:'Makran type base ship', role:'Converted tanker that repairs and supplies ships and carries six missile speedboats', naval:true, draft:11,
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
   if(o.anc){const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   if(o.anc)for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  (o.props||[o.prop]).forEach(([px,py,pz,pr,sx,nr],pi)=>{bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(pi*2+(sd>0?1:2)));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  nr||bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz)});
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  if(o.cap)fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*(o.cz||1.7));cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*(o.cz||1.7),root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*(o.cz||1.7),root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*(o.cz||1.7));
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min((o.cz||1.7)-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min((o.cz||1.7)*.76,zAt(u,dk(u))-.6),root,10)}});
  if(o.brk)fuse(()=>{const x=o.brk,y=dk(x),w=zAt(x,y)*.84,q=group(x,y-.15,0);const a=.52;const L=w/Math.cos(a);const g2=group(0,0,0,q);g2.rotation.y=sd>0?a:-a;bx(.14,1.25,L,hullM,0,0,sd*L/2,g2);for(let i=1;i<6;i++)bx(.9,.85,.08,hullM,-.45,0,sd*L*i/6,g2)});
  o.rail.forEach(([a,b])=>rail(edge(a,b,4.8,.2,sd),1.05,wire,2.3,.04));
 });
 if(!o.nojack)cy(.06,.09,3.6,wire,H.xb(H.yd(1))-2.2,dk(BX+8)-.1,0,root,5);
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
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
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
const speedboat=(x,y,z,ry=0,L=14)=>fuse(()=>{const g=group(x,y,z),k=L/14;g.rotation.y=ry;g.scale.set(k,k,k);for(const u of[-4,2.5])bx(.4,.7,2.2,trim,u,-.05,0,g);loft([[-7,.45,1.5,1.45],[-2,.3,1.55,1.6],[3,.4,1.7,1.35],[5.6,.9,1.85,.75],[7,1.55,1.95,.1]],trim,g,.3);loft([[-6.6,1.5,1.62,1.3],[-1,1.55,1.68,1.4],[4,1.68,1.82,1.0],[6.2,1.8,1.92,.3]],deck,g,.2);loft([[-1.6,1.6,2.75,.95],[1.2,1.6,2.75,.95],[2.8,1.65,1.95,.8]],sup,g,.25);loft([[.9,2.1,2.62,.98],[2.1,1.95,2.3,.9]],gl,g,.2);bx(1.2,.6,2.2,dkg,-6.3,1.5,0,g);SD.forEach(s=>{bx(.5,.8,.4,blk0,-7.2,.8,s*.6,g);bar([-5.2,1.9,s*1.05],[-1.4,2.45,s*1.05],.27,can,g,12);for(const f of[0,.5,1])bar([-5.2+f*3.75,1.9+f*.54,s*1.05],[-5.1+f*3.75,1.915+f*.54,s*1.05],.32,trim,g,12);bar([-1.2,2.7,s*.5],[-1.2,4,0],.05,wire,g)});cy(.06,.06,.7,dkg,-1.2,3.9,0,g,6);bx(.16,.14,1,dome,-1.2,4.2,0,g)},root);
const buff=paint(0xa09a80),rustB=paint(0x6b4a3b),oliv=paint(0x5f6350),tk=M(0x6b5d45),brz=M(0x7a6440),sand=paint(0x9a8a69),teal=paint(0x4f7370),blu=paint(0x55666c),spb=paint(0x46565c),spc=paint(0xb3b2a6);
const kcrane=(x,y,z,h,ry,L,el,k=1)=>{const g=N(group(x,y,z),'crane');fuse(()=>{cy(1.15*k,1.45*k,h,sup,0,-.05,0,g,18);cy(1.55*k,1.55*k,.3,trim,0,h-.4,0,g,18);cy(1.9*k,2*k,.35,trim,0,-.05,0,g,18);for(let i=0;i<Math.floor(h/.45);i++)bx(.05,.05,.5,wire,-1.46*k,.3+i*.45,0,g);if(k>1.2){const P=[];for(let i=0;i<=12;i++){const a=i*PI/6;P.push([2.7*k*Math.cos(a),h-.9,2.7*k*Math.sin(a)])}cy(2.75*k,2.75*k,.16,trim,0,h-1.05,0,g,20);for(let i=0;i<12;i++){for(const f of[.5,1])bar([P[i][0],P[i][1]+f,P[i][2]],[P[i+1][0],P[i+1][1]+f,P[i+1][2]],.035,wire,g,4);bar(P[i],[P[i][0],P[i][1]+1,P[i][2]],.035,wire,g,4)}}},g);
 const t=group(0,h,0,g);t.rotation.y=ry;fuse(()=>{cy(1.4*k,1.4*k,.4,dkg,0,-.1,0,t,18);bx(2.8*k,2.1*k,2.2*k,sup,-.5*k,.25,0,t);bx(2.9*k,.12,2.3*k,trim,-.5*k,.25+2.1*k,0,t);bx(1.5*k,1.8*k,1.05*k,sup,.6*k,.4,1.5*k,t);bx(.1,.95*k,.85*k,gl,1.36*k,1.05*k,1.5*k,t);bx(1.1*k,.95*k,.08,gl,.62*k,1.05*k,2.04*k,t);bx(1.6*k,1.5*k,1.9*k,trim,-2.5*k,.4,0,t);for(let i=0;i<4;i++)bx(1.3*k,.06,1.94*k,dkg,-2.5*k,.7+i*.3*k,0,t);const w=cy(.45*k,.45*k,1.5*k,dkg,-1.4*k,0,0,t,14);w.rotation.x=PI/2;w.position.y=2.75*k;
 const b=group(.6*k,1.75*k,0,t);b.rotation.z=el;const J=(x,a)=>[[x,-a],[x,a]];frustum([[0,-.68*k],[L,-.34*k],[L,.34*k],[0,.68*k]],[[0,-.6*k],[L,-.3*k],[L,.3*k],[0,.6*k]],-.4*k,.55*k,buff,b);for(let i=1;i<9;i++)bx(.12,1.05*k,(1.36-i*.075)*k,trim,L*i/9,-.45*k,0,b);bx(1.2*k,1*k,.95*k,dkg,L,-.45*k,0,b);for(const s of SD)bar([.8*k,-1.4*k,s*.35*k],[L*.36,-.35*k,s*.35*k],.2*k,steel,b,8);bar([-1.8*k,2*k,0],[L*.97,.75*k,0],.05,dkg,b);bar([-1.8*k,2*k,.3],[L*.97,.75*k,.2],.05,dkg,b);for(const s of SD)bar([-1.8*k,2*k,0],[0,.3,s*.5*k],.15*k,trim,b,6);bar([1,.6*k,.55*k],[L*.9,.62*k,.3*k],.03,wire,b,4);
 const hx=Math.cos(el)*L+.7*k,hy=Math.sin(el)*L+1.8*k,D=Math.min(hy+h*.55,7*k);for(const s of SD)bar([hx,hy-.3,s*.22*k],[hx,hy-D,s*.12*k],.04,dkg,t);bx(.7*k,.95*k,.55*k,yel,hx,hy-D-.9*k,0,t);bar([hx,hy-D-.9*k,0],[hx,hy-D-1.5*k,0],.1*k,dkg,t);const q=group(L*.62,0,0,b);bx(.5,.3,.4,mats.lamp,0,-.75*k,0,q)},t)};
const cont=(x,y,z,m,L=6.06)=>fuse(()=>{bx(L,2.5,2.4,m,x,y,z);for(let i=0;i<=Math.round(L/.55);i++)SD.forEach(s=>bx(.16,2.2,.08,m,x-L/2+.2+i*(L-.4)/Math.round(L/.55),y+.15,z+s*1.22));SD.forEach(s=>{[0,2.38].forEach(h=>bx(L+.06,.14,.14,trim,x,y+h,z+s*1.18));SD.forEach(k=>bx(.16,2.56,.16,trim,x+k*(L/2-.05),y,z+s*1.16))});bx(.06,2.1,2,trim,x+L/2+.02,y+.2,z);for(const q of[-.5,.5])bx(.1,2,.06,wire,x+L/2+.05,y+.25,z+q)});
const prop=(x,y,z,r,m=brz)=>fuse(()=>{bx(r*1.7,.3,r*1.7,tk,x,y-.03,z);cy(r*.2,r*.27,r*.5,m,x,y+.25,z,root,14);cy(r*.09,r*.14,r*.2,m,x,y+.25+r*.48,z,root,10);for(let i=0;i<5;i++){const q=group(x,y+.4+r*.12,z);q.rotation.y=i*PI*2/5;const b=group(0,0,0,q);b.rotation.x=.42;const P=[[r*.12,-r*.14],[r*.55,-r*.36],[r*.96,-r*.2],[r,r*.06],[r*.7,r*.3],[r*.12,r*.14]];frustum(P,P,0,.07,m,b)}});
const drumR=(x,y,z,r,w,m=blk0)=>fuse(()=>{for(const d of[-w/2,w/2]){const o=cy(r,r,.08,tk,x,0,z+d,root,16);o.rotation.x=PI/2;o.position.y=y+r}const o=cy(r*.66,r*.66,w-.1,m,x,0,z,root,14);o.rotation.x=PI/2;o.position.y=y+r});
const WL=11,DY=19,H={draft:WL,xs:y=>-108.6+Math.max(0,WL-y)*1.1-Math.max(0,y-WL)*.2,xb:y=>y>WL?106.4+(y-WL)*.26:106.4-(WL-y)*.1,yd:s=>s>.905?DY+3:DY+(s>.904?0:0),
 bw:s=>17.6*(s<.24?lerp(.7,1,Math.sin(s/.24*PI/2)):s<.8?1:Math.pow(Math.max(0,1-Math.pow((s-.8)/.2,2.4)),.72)),bd:s=>18*(s<.2?lerp(.88,1,Math.sin(s/.2*PI/2)):s<.83?1:Math.pow(Math.max(0,1-Math.pow((s-.83)/.17,2.6)),.62)),yk:s=>s<.24?7*Math.pow((.24-s)/.24,1.4):0};
hull({num:'231',nx:76,ny:14.1,nh:3.6,bul:1.2,bs:.915,bulb:[101.6,3.3,2.2],tb:.6,team:[[-108.4,86]],ports:[],moor:[[98.6,101],[-109,-106]],anc:99.6,prop:[-94,3.6,4.6,2.7,-60],bk:[-46,46,2,.9],
 bol:[94,-101,-107],ck:1,cap:95.4,cz:3.2,brk:0,rail:[[-108.6,85]],fz:[-60,88]});
// break of the forecastle, seen from aft: steel face with doors and lockers
const XF=(()=>{let x=80;while(dk(x)<DY+1&&x<100)x+=.02;return x})();
{const w=zAt(XF+.3,DY+3)-.1;bx(.5,3.05,w*2,sup,XF+.05,DY-.05,0);fuse(()=>{SD.forEach(s=>{for(const z of[3,9])bx(.7,2,1.05,trim,XF-.02,DY+.05,s*z);bx(.7,1.2,2,dkg,XF-.02,DY+1,s*6);for(let i=0;i<4;i++)bx(.8,.08,1.9,trim,XF-.02,DY+1.1+i*.28,s*6)});});rail([[XF+.1,DY+3,-w],[XF+.1,DY+3,w]],1,wire,1.9,.045);SD.forEach(s=>stair(XF-3.4,DY,XF,DY+3.05,s*(w-2)))}
SD.forEach(s=>fuse(()=>{patch(-108,96,WL+3,WL+3.2,trim,s,.16,46);patch(-108,86,DY-.62,DY-.44,trim,s,.12,46);for(let x=-100;x<94;x+=15.5)patch(x,x+.1,WL+.8,q=>dk(q)-.3,seam,s,.06);for(let x=-96;x<80;x+=8)patch(x,x+.9,16.9,17.35,x%3?dkg:gl,s,.12);
 for(const x of[-84,-70,56]){patch(x-2,x+2,14.6,16.4,trim,s,.12);for(let i=0;i<7;i++)patch(x-1.9,x+1.9,14.75+i*.23,14.86+i*.23,dkg,s,.18)}
 for(const x of[-30,30]){patch(x-.16,x+.16,WL+.8,17.4,trim,s,.14);for(let i=0;i<10;i++)patch(x+.5,x+1.2,WL+.9+i*.6,WL+1.14+i*.6,white,s,.14)}
 // big rubber fenders hung over the side, accommodation ladder
 for(const x of[-46,-8,34,60]){const z=s*(18.0+1.05);tube(1.05,1.05,4.4,blk0,x-2.2,13.6,z,root,14);for(const u of[-1.9,-.6,.7,1.9])tube(1.13,1.13,.2,dkg,x+u-.1,13.6,z,root,14);for(const u of[-2,2])bar([x+u,14.4,z-s*.3],[x+u,DY,s*17.8],.05,dkg,root,4)}
 {const z=s*18.3;bar([-66,DY-.2,z],[-52,13.4,z],.14,trim,root,4);bar([-66,DY-.2,z+s*.8],[-52,13.4,z+s*.8],.14,trim,root,4);for(let i=0;i<20;i++)bx(.3,.07,.8,dkg,lerp(-66,-52,(i+.5)/20),lerp(DY-.2,13.4,(i+.5)/20)-.05,z+s*.4);for(const u of[0,.33,.66,1])bar([lerp(-66,-52,u),lerp(DY-.2,13.4,u),z+s*.8],[lerp(-66,-52,u),lerp(DY-.2,13.4,u)+1,z+s*.8],.04,wire,root,4);bar([-66,DY+.8,z+s*.8],[-52,14.4,z+s*.8],.04,wire,root,4);bx(1.6,.2,1.6,trim,-66.5,DY-.35,z)}}));
// deck plating panels, a few mismatched
{const dA=paint(0x3a5854),dB=paint(0x456964);fuse(()=>{for(let x=-62;x<56;x+=7)for(let z=-16.8;z<12;z+=5.6){const q=R();if(q>.4)continue;bx(7,.05,5.6,q<.2?dA:dB,x+3.5,DY-.015,z+2.8)}})}
// ---- forecastle
const Y5=DY+3;SD.forEach(s=>{hatch(92,Y5,s*7,1.3);vent(90.4,Y5,s*3.4,1.5);locker(89,Y5,s*10,1.8);reel(98.4,Y5,s*6.2);buoy(91,Y5,s*11.6,s);gun23(94.4,Y5,s*9.4,-s*.5);bx(1.6,.06,3.2,tm,88.4,Y5+.01,s*5.4)});
clutter(88.4,98,-5,5,Y5,5,[[95.4,3.2,3],[95.4,-3.2,3],[90.4,3.4,1.3],[90.4,-3.4,1.3]]);auxMast(100.4,Y5,8,1.2);
// ---- helicopter platform on pillars over the tank deck
const YP=DY+6,PY=padDeck(56,84.2,YP,16.6,{num:'231',cx:72,cr:7});ab212(72.4,PY,0,.08);ab212(61.4,PY,-9.8,.0).name='aircraft_2';
SD.forEach(s=>{stair(50.6,DY,56,YP,s*12);rail([[84.1,PY,s*1],[84.1,PY,s*16.4]],1,wire,1.9,.04)});
// ---- pipe runs along the centre line on their gallows, cross pipes amidships
fuse(()=>{for(const[z,r,m]of[[-1.5,.3,trim],[-.75,.24,lid],[-.1,.3,trim],[.6,.22,rustB],[1.2,.28,lid]])tube(r,r,113,m,-60,DY+1.3,z,root,8);range(-58,52,6.2,x=>{bx(.3,1.25,.3,sup,x,DY-.05,-2);bx(.3,1.25,.3,sup,x,DY-.05,1.75);bx(.35,.25,4.2,sup,x,DY+.75,-.12)});
 for(let i=0;i<4;i++){const x=-6.8+i*1.2;for(const s of SD){bar([x,DY+1.5,0],[x,DY+1.5,s*13.6],.24,i%2?rustB:lid,root,8);bar([x,DY+1.5,s*13.6],[x,DY+1.5,s*13.9],.4,steel,root,10);bx(.4,1.5,.4,sup,x,DY-.05,s*12.6);cy(.1,.1,.5,steel,x,DY+1.7,s*11,root,6);cy(.4,.4,.08,org,x,DY+2.2,s*11,root,10)}}
 // catwalk over the pipes
 bx(110,.1,1,dkg,-4,DY+2.5,-.15);range(-58,50,6,x=>SD.forEach(s=>bar([x,DY+.9,s*.45-.15],[x,DY+3.5,s*.45-.15],.06,trim,root,4)));for(const s of SD)for(const h of[3.05,3.5])bar([-59,DY+h,s*.5-.15],[51,DY+h,s*.5-.15],.045,wire,root,4)});
// ---- six missile speedboats on their cradles, bows out
const BT=[44.8,25.8,6.8];
SD.forEach(s=>BT.forEach((x,i)=>{{const n=root.children.length;speedboat(x-.6,DY+.55,s*(9.6),s*-.16,18.4);root.children.slice(n).forEach(o=>{if(o.material===trim)o.material=spb;else if(o.material===sup)o.material=spc})}fuse(()=>{for(const u of[-4.6,3.4])bx(.7,.75,5,sand,x+u,DY-.03,s*(9.6+u*.16));bx(10,.3,.4,trim,x-.6,DY-.02,s*11.4).rotation.y=-s*.16;bx(10,.3,.4,trim,x-.6,DY-.02,s*7.8).rotation.y=-s*.16;for(const u of[-6,6])SD.forEach(d=>bar([x+u,DY,s*9.6+d*2.9],[x+u*.8,DY+1.5,s*9.6+d*1.4],.05,dkg,root,4))});bx(.1+1.1,.05,.8,tm,x-6.4,DY+2.55,s*(9.6-6*.16)).rotation.y=-s*.16}));
// ---- cranes: boat crane between the cradles, stores crane by the workshops
kcrane(34.4,DY,0,9.4,PI-.16,27,.3,1.9);kcrane(-9.6,DY,-3.4,8.4,PI+.24,25,.38,1.75);kcrane(-60.4,DY,13.6,5.4,-.28,13,.34,.95);
// ---- workshop containers: two rows in stacks, an awning, open workshops with lamps
const box=(x,y,z,m,r)=>{cont(x,y,z,m,12.2);if(r)fuse(()=>{bx(1.6,.5,1.1,trim,x-3.6,y+2.5,z);bx(1.3,.1,.8,dkg,x-3.6,y+3,z);cy(.18,.18,.6,trim,x+4,y+2.5,z+.5,root,8)})};
const CM=[teal,sand,can,rustB,oliv,blu,buff];let cq=0;const cm=()=>CM[(cq=cq*5+3)%7===cq%7?(cq+1)%7:cq%7];
SD.forEach(s=>[[-51.4,3],[-38.4,2],[-25.2,3]].forEach(([x,n],i)=>{for(let r=0;r<3;r++){const z=s*(5.0+r*2.62),h=n-(r==0&&i!=1?0:r==2?1:(i+r)%2);for(let k=0;k<h;k++)box(x,DY+.02+k*2.6,z,CM[(i*3+r*2+k*4+(s>0?0:3))%7],k==h-1&&(r+i)%2)}}));
SD.forEach(s=>{// doors and windows cut into the outer row, ladders to the upper row, a roof over the working space
 fuse(()=>{const z=s*(5+2.62*2+1.26);for(const x of[-51.4,-38.4,-25.2]){for(const u of[-4,-1,3.4]){bx(1.1,2,.1,trim,x+u,DY+.15,z);bx(.9,1.8,.14,sup,x+u,DY+.2,z)}for(const u of[-2.6,1.2,5]){bx(1,.7,.1,trim,x+u,DY+1.2,z);bx(.85,.55,.14,gl,x+u,DY+1.28,z)}}
  bx(13,.14,5.4,sand,-38.4,DY+5.5,s*13.2);for(let i=0;i<9;i++)bx(.12,.2,5.4,trim,-44.6+i*1.55,DY+5.56,s*13.2);for(const x of[-44.6,-38.4,-32.2])bar([x,DY,s*15.7],[x,DY+5.55,s*15.7],.09,trim,root,6)});
 noor(-16.6,DY,s,4,{L:7.4,r:.62,a:.3,h:1.5,z:s*8.6,box:true});
 for(const[x,z]of[[-64,8],[52.6,14.6]])gun40(x,DY,s*z,-s*PI/2+s*.3);
 [[-48,16],[-30,16],[18,15.6],[50,8]].forEach(([x,z])=>locker(x,DY,s*z,1.7));for(let i=0;i<4;i++)buoy(-52+i*30,DY,s*17.2,s);for(const x of[-58,-20,52])for(const d of[0,1]){cy(.3,.36,.8,steel,x+d*1.2,DY-.05,s*16.8,root,8);cy(.42,.42,.1,steel,x+d*1.2,DY+.72,s*16.8,root,8)}});
prop(-61,DY,-12.4,2.4);drumR(-12,DY,14.6,1.1,1.2);drumR(-15,DY,-14.8,1,1.2);clutter(-60,54,12.6,15.4,DY,9,[[-38,13,8],[-16.6,9,8],[-60.4,13.6,4],[-64,8,3],...BT.map(x=>[x,11,9])]);clutter(-60,54,-15.4,-12.6,DY,9,[[-38,-13,8],[-16.6,-9,8],[-61,-12.4,4],...BT.map(x=>[x,-11,9])]);
fuse(()=>{for(let i=0;i<5;i++)tube(.25,.25,9,i%2?rustB:steel,-1+9*0+0,DY+.3+(i>2?.45:0),15+(i%3)*.55,root,10);for(let i=0;i<10;i++)cy(.18,.18,1.5,i%3?can:oliv,-22.5+(i%5)*.45,DY,-15.8+Math.floor(i/5)*.45,root,8)});
// ---- accommodation block: five white-framed decks, wheelhouse with wings to the ship's sides
const LV=[DY+4,DY+7.2,DY+10.4,DY+13.6,DY+16.8,DY+20.2],B0=blk(-91,-68,16.4,DY-.1,LV[0],sup,0,.3,.1,[1.6,.6]);roof(B0,deck,.1,.2);walls(B0,-90,-70,{ports:[2.1],st:2.2,doors:[-88.6,-80,-71.6],dress:1,flush:1});row(B0,'F',-14,14,12,DY+2,.7,.7,gl,.14);[-9,0,9].forEach(z=>door(B0,'F',z,DY+.05));
SD.forEach(s=>rail([[-68.6,LV[0]+.1,0],[-68.6,LV[0]+.1,s*14.6],[-70,LV[0]+.1,s*16],[-90.6,LV[0]+.1,s*16]],1,wire,1.9,.045));
for(let k=1;k<5;k++){const y=LV[k-1],b=blk(-88.4+k*.3,-70-k*.25,12.2-k*.15,y,LV[k],sup,.05,.2,.05,[1.4,.5]);roof(b,deck,.08,.15);SD.forEach(s=>{const f=s>0?'S':'P';row(b,f,-86,-73,8,y+1.3,.66,.75,gl,.14);door(b,f,-86.9+k*.3,y+.1);k<4&&stair(-88.4,y+.12,-84.2,LV[k]+.05,s*12.8)});row(b,'F',-10,10,13,y+1.3,.75,.75,gl,.14);row(b,'A',-9,9,9,y+1.3,.75,.75,gl,.14);
 if(k>1){fuse(()=>{plate([[-89.4,-13.2],[-68.9,-13.2],[-68.9,13.2],[-89.4,13.2]],y-.02,y+.12,trim,root,0)});rail([[-89.3,y+.1,-13.1],[-69,y+.1,-13.1],[-69,y+.1,13.1],[-89.3,y+.1,13.1],[-89.3,y+.1,-13.1]],1,wire,2,.045)}}
const W=blk(-84.6,-69.4,11.4,LV[4],LV[5],sup,.4,-.6,-.05,[2.4,.7]);strip(W,'F',-8.6,8.6,16,LV[4]+1.5,1.3,trim);cornerGlass(W,LV[4]+1.5,1.3);
{const y=LV[4];fuse(()=>{SD.forEach(s=>{bx(5,.24,7.4,sup,-73.4,y-.02,s*14.6);bx(5,1.15,.12,sup,-73.4,y+.2,s*18.2);SD.forEach(k=>bx(.12,1.15,7.2,sup,-73.4+k*2.44,y+.2,s*14.7));for(const u of[-1.8,1.8])bar([-73.4+u,y,s*17.4],[-73.4+u,y-3.6,s*11.8],.14,sup)})});SD.forEach(s=>{const f=s>0?'S':'P';strip(W,f,-81,-72,8,y+1.5,1.3,trim);door(W,f,-83,y+.1);light(-74.4,y+.2,s*17,s);buoy(-71.4,y+.2,s*17.6,s)})}
{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]],y=LV[5];plate(P(-84.8,-68.1,12.1,2.8,.8),y-.02,y+.26,trim,root,0);plate(P(-84.6,-68.4,11.8,2.7,.8),y+.22,y+.32,deck,root,0);const q=P(-84.4,-68.5,11.7,2.7,.8).map(([a,b])=>[a,y+.3,b]);rail([...q,q[0]],1,wire,1.9,.045)}
const YR=LV[5]+.3;SD.forEach(s=>{deckDome(-71.2,YR,s*7.8,1.35);deckDome(-81.4,YR,s*8.6,1.15);whip(-83.6,YR,s*10.8,10,-1,s*1.8);kamand(-88,LV[0]+.1,s*14.4,PI-s*.7,1.1);kamand(-71.2,LV[0]+.1,s*14,-s*.6,1.1);boat(-79.6,LV[0]+.1,s*14.4,s,9);for(let i=0;i<4;i++)raft(-89.6+0+i*1.6,DY,s*17.3,white)});
bx(1.1,.06,8.4,tm,-69.8,YR+.02,0);director(-71.6,YR,0,0,1.4);clutter(-82,-73,-6,6,YR,7,[[-76.8,0,4]]);
irMast(-77,YR,14.4,{a:2,b:.95,n:6,r:.14,plats:[[.36,2.9,2.7],[.68,2.2,2.2]],yards:[[.52,8],[.86,5.6]],bars:[[.38,4,1],[.7,3,1]],radar:2,whip:6});
// ---- funnel with its casing, free-fall lifeboat on the stern rail, stern pad gear
const FC=blk(-103,-91.4,8.4,DY-.1,DY+6.4,sup,.2,0,.15,[1,.01]);roof(FC,deck,.08,.2);walls(FC,-102,-92.4,{ports:[4.6],st:2.4,doors:[-101,-94],dress:1,flush:1});SD.forEach(s=>{louv(FC,s>0?'S':'P',-97.4,DY+1.4,3.2,2);rail([[-91.6,DY+6.5,s*8],[-102.6,DY+6.5,s*8],[-102.6,DY+6.5,0]],1,wire,1.8,.045);vent(-101,DY+6.5,s*6.6,1.4);vent(-93,DY+6.5,s*6.6,1.4)});
irFunnel(-101.2,-93,4.2,DY+6.4,DY+20.4,{n:3,r:.8});aerial([-77,YR+13.4,0],[-97,DY+20.6,0]);aerial([-77,YR+8,0],[37,DY+13,0]);
fuse(()=>{const g=group(-105.4,DY+3.4,0);g.rotation.z=.5;SD.forEach(s=>{bx(9.6,.3,.3,yel,0,-1.2,s*1.1,g);bar([-107.6,DY-.05,s*1.3],[-107.4,DY+1.2,s*1.3],.16,yel);bar([-102.4,DY-.05,s*1.3],[-102.4,DY+4,s*1.3],.16,yel)});loft([[-4.2,-.4,.5,.4],[-3,-.95,1.05,1.15],[1.8,-.95,1.3,1.25],[3.4,-.7,1.5,1],[4,-.3,1.2,.6]],org,g,.35);bx(1,.5,1.6,org,2.2,1.2,0,g);bx(.06,.34,1.3,gl,1.68,1.3,0,g)});
SD.forEach(s=>{reel(-105.2,DY,s*6);hatch(-104.6,DY,s*10,1.3);vent(-93.4,DY,s*11.6,1.2)});
fuse(()=>{const x=-110.25;SD.forEach(s=>{bx(.3,1.8,3.4,trim,x,15.6,s*7.4);bx(.4,1.5,3,blk0,x-.03,15.75,s*7.4)})});
} });
