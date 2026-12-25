// Karbala class landing craft. 1 unit = 1 m: 55 m long, 12 m beam, 2.1 m draft.
// Square bow closed by a tall drop ramp, open turquoise vehicle well between two high side walls with walkways, sand-grey wheelhouse aft with twin funnels, light guns and rocket tubes.
registerVehicle({ id:'ir-karbala', nation:'Iran', name:'Karbala class landing craft', role:'Landing craft that puts troops and vehicles ashore over a bow ramp', naval:true, draft:2.1,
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
const N=(g,n)=>{g.name=n;return g};
const mesh=(pos,m,p=root)=>{const g=new T.BufferGeometry(),uv=[];for(let i=0;i<pos.length;i+=3)uv.push(pos[i]+pos[i+2]*.7,pos[i+1]+pos[i+2]*.7);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return add(g,m,0,0,0,p)};
const quad=(o,a,b,c,d)=>o.push(...a,...b,...c,...a,...c,...d);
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
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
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
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
// slim upper mast for a panel mast: faceted ESM collar, pole, yards, spinning navigation bar, lamps
const bolts=(x,y,z,r,n)=>{for(let i=0;i<n;i++){const a=i*2*PI/n;bx(.1,.08,.1,steel,x+r*Math.cos(a),y,z+r*Math.sin(a))}};
const gun23=(x,y,z=0,ry=0)=>{const n=++tn,t=N(group(x,y,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(.42,.62,.34,trim,0,-.05,0,t,14);cy(.2,.26,.55,sup,0,.26,0,t,12);bx(.9,.1,.8,trim,-.2,.76,0,t);bx(.34,.1,.4,blk0,-.85,.9,0,t);bx(.07,.45,.4,blk0,-1.02,.95,0,t);bar([-.6,.8,0],[-.85,.92,0],.05,dkg,t);SD.forEach(s=>{bx(.5,.42,.26,can,-.1,.9,s*.62,t);bx(.52,.04,.3,trim,-.1,1.31,s*.62,t);const q=group(.34,.72,s*.42,t);q.rotation.y=-s*.25;q.rotation.z=.12;bx(.05,1.0,.62,sup,0,0,0,q);bx(.07,.05,.62,trim,0,.5,0,q)})},t);
 const b=N(group(.1,1.18,0,t),'barrel_'+n);b.rotation.z=.2;fuse(()=>SD.forEach(s=>{bx(.8,.2,.13,dkg,-.15,-.1,s*.17,b);tube(.036,.03,1.5,dkg,.25,0,s*.17,b,8);tube(.05,.034,.2,blk0,1.72,0,s*.17,b,8)}),b);return t};
const kamand=(x,y,z=0,ry=0,k=1)=>{const n=++tn;fuse(()=>{cy(1.12*k,1.25*k,.5*k,sup,x,y-.05,z,root,20);cy(1.0*k,1.0*k,.12*k,dkg,x,y+.43*k,z,root,20);bolts(x,y+.44*k,z,1.1*k,12)});const t=N(group(x,y+.54*k,z),'turret_'+n);t.rotation.y=ry;t.scale.set(k,k,k);
 fuse(()=>{const O=(a,b,w,c)=>[[a,-w+c],[a+c,-w],[b-c,-w],[b,-w+c],[b,w-c],[b-c,w],[a+c,w],[a,w-c]];frustum(O(-1.1,.8,1,.3),O(-1.1,.85,1,.3),0,.95,sup,t);frustum(O(-1.1,.85,1,.3),O(-.9,.35,.72,.22),.95,1.6,sup,t);bx(.6,.75,.6,dkg,.6,.45,0,t);SD.forEach(s=>{const c=cy(.42,.42,.3,trim,0,0,0,t,14);c.rotation.x=PI/2;c.position.set(-.35,.5,s*1.02);bx(.5,.4,.08,trim,.35,.1,s*1.0,t)});bx(.08,.7,.8,trim,-1.12,.15,0,t);
  // tracking dish and camera box on the roof
  cy(.22,.3,.3,trim,-.45,1.55,-.2,t,12);bx(.4,.7,.5,sup,-.5,1.8,-.2,t);tube(.12,.5,.24,dome,-.32,2.2,-.2,t,16);tube(.04,.04,.3,dkg,-.14,2.2,-.2,t,6);bx(.42,.4,.36,trim,-.45,1.6,.42,t);bx(.04,.22,.22,gl,-.23,1.7,.42,t)},t);
 const b=N(group(.75,.82,0,t),'barrel_'+n);b.rotation.z=.1;fuse(()=>{tube(.26,.26,.5,trim,-.1,0,0,b,14);tube(.2,.2,.1,dkg,.4,0,0,b,12);for(let i=0;i<6;i++){const a=i*PI/3;tube(.04,.035,1.7,blk0,.45,.11*Math.cos(a),.11*Math.sin(a),b,7)}for(const u of[1.0,1.95])tube(.17,.17,.07,dkg,u,0,0,b,12)},b);return t};
const rocket107=(x,y,z=0,ry=0)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;cy(.34,.5,.5,trim,0,-.05,0,g,12);bx(.6,.12,.8,trim,0,.42,0,g);SD.forEach(s=>bx(.4,.6,.08,sup,0,.5,s*.46,g));const q=group(0,.95,0,g);q.rotation.z=.5;for(let i=0;i<4;i++)for(let j=0;j<3;j++){tube(.075,.075,1.2,can,-.55,(j-1)*.18,(i-1.5)*.19,q,8);tube(.05,.05,.02,blk0,.65,(j-1)*.18,(i-1.5)*.19,q,8)}for(const u of[-.4,.35])bx(.07,.62,.84,trim,u,-.31,0,q);bx(.3,.3,.2,dkg,-.2,-.1,.52,q)},root);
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
const irWing=(x,y,z0,z1,s,w)=>{wing(x,y,z0,z1,s,w);light(x-w*.2,y+.15,s*(z1-.7),s)};
const WL=2.1,DY=3.9,YW=6.7,ZI=4.5,H={draft:WL,xs:y=>-27.2+Math.max(0,WL-y)*1.7,xb:y=>y>WL?23.6+(y-WL)*.56:23.6-(WL-y)*3.2,yd:()=>DY,
 bw:s=>5.75*(s<.2?lerp(.94,1,Math.sin(s/.2*PI/2)):s<.76?1:1-.16*Math.pow((s-.76)/.24,1.9)),bd:s=>6.0*(s<.14?lerp(.97,1,Math.sin(s/.14*PI/2)):s<.8?1:1-.11*Math.pow((s-.8)/.2,2)),yk:s=>s<.24?1.2*Math.pow((.24-s)/.24,1.4):s>.74?1.5*Math.pow((s-.74)/.26,1.5):0};
hull({num:'102',nx:17.6,ny:4.2,nh:0.01,bul:.02,bs:.99,nojack:1,bulb:[12,.1,1],tb:.3,team:[],ports:[],moor:[],prop:[-22.6,.85,2.9,.8,-15],bk:[-12,10,.5,.12],bol:[],brk:0,rail:[],fz:[-8,20]});
// ---- side walls carried up from the hull: outer plating, inner wall, walkway on top
const XA=-10.4,XE=H.xb(DY),Zo=x=>zAt(Math.min(x,XE-.05),DY);
SD.forEach(s=>{const o=[],i2=[],t=[],n=26,g=(o,a,b,c,d)=>s>0?quad(o,a,b,c,d):quad(o,a,d,c,b),P=(x,y,z)=>[x+(x>XE-.01?(y-DY)*.56:0),y,s*z];for(let i=0;i<n;i++){const a=lerp(XA,XE,i/n),b=lerp(XA,XE,(i+1)/n),A=Zo(a),B=Zo(b);g(o,P(a,DY,A),P(b,DY,B),P(b,YW,B),P(a,YW,A));g(i2,P(b,DY,ZI),P(a,DY,ZI),P(a,YW,ZI),P(b,YW,ZI));g(t,P(a,YW,ZI),P(a,YW,A),P(b,YW,B),P(b,YW,ZI))}
 mesh(o,hullM);mesh(i2,sup);mesh(t,deck)
 // front ends of the walls, raked with the bow
 const e=[],B=Zo(XE);g(e,[XE,DY-.02,s*ZI],[XE+(YW-DY)*.56,YW,s*ZI],[XE+(YW-DY)*.56,YW,s*B],[XE,DY-.02,s*B]);g(e,[XE,DY-.02,s*ZI],[XE,DY-.02,s*B],[XE+(YW-DY)*.56,YW,s*B],[XE+(YW-DY)*.56,YW,s*ZI]);mesh(e,hullM);
 // team stripe and rubbing strakes drawn on the wall
 const wallP=(x0,x1,y0,y1,m,out)=>{const q=[],k=Math.max(1,Math.round((x1-x0)/2));for(let i=0;i<k;i++){const a=lerp(x0,x1,i/k),b=lerp(x0,x1,(i+1)/k);g(q,[a,y0,s*(Zo(a)+out)],[b,y0,s*(Zo(b)+out)],[b,y1,s*(Zo(b)+out)],[a,y1,s*(Zo(a)+out)])}return mesh(q,m)};
 wallP(XA,23.8,5.85,6.15,tm,.05);
 fuse(()=>{for(let x=XA+.6;x<24;x+=1.9)bx(.09,YW-DY,.16,sup,x,DY,s*(ZI-.06));bx(34,.1,.14,trim,XA+17.2,YW-.7,s*(ZI-.08));for(let x=XA+1.2;x<22;x+=3.8){wallP(x,x+.9,DY+.1,DY+.36,blk0,.03);bx(.9,.24,.06,blk0,x+.45,DY+.12,s*(ZI-.02))}bar([XA,DY-.05,s*Zo(XA)],[XE-.4,DY-.05,s*Zo(XE-.4)],.13,trim,root,6);bar([XA,YW,s*Zo(XA)],[XE+1.4,YW,s*(Zo(XE)+.0)],.07,trim,root,6);bar([XA,YW,s*ZI],[XE+1.4,YW,s*ZI],.06,trim,root,6)});
 {const h=1.55,W=persSeg('102',h,()=>{}),X=s>0?16.0:16.0+W;persSeg('102',h,(a,b)=>[[.17,blk0,.05],[.11,white,.1]].forEach(([t,m,o])=>{const p=[X+s*a[0],4.12+a[1],s*(Zo(X+s*a[0])+o)],q=[X+s*b[0],4.12+b[1],s*(Zo(X+s*b[0])+o)],d=[q[0]-p[0],q[1]-p[1]],L=Math.hypot(...d),B=bx(L+t,t*1.7,.05,m,0,0,0);B.position.set((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2);B.rotation.z=Math.atan2(d[1],d[0]);B.rotation.y=-s*Math.atan2(Math.abs(q[2])-Math.abs(p[2]),Math.abs(d[0])+.001)*0}))}
 // walkway rails outside and inside, stanchion lamps, tyres hung over the side
 rail([[XA,YW,s*(Zo(XA)-.1)],[8,YW,s*(Zo(8)-.1)],[16,YW,s*(Zo(16)-.1)],[24,YW,s*(Zo(24)-.1)]],1,wire,1.7,.028);rail([[XA,YW,s*(ZI+.08)],[24,YW,s*(ZI+.08)]],1,wire,1.9,.024);
 fuse(()=>{for(const x of[-7,-1,5,11]){const o=add(memo('ty',()=>new T.TorusGeometry(.42,.17,8,16)),blk0,x,4.15,s*(Zo(x)+.16));bar([x,4.5,s*(Zo(x)+.1)],[x,YW,s*(Zo(x)+.02)],.025,dkg,root,4)}});
 [2,13].forEach(x=>fuse(()=>{bar([x,YW-.05,s*(ZI+.12)],[x,YW+2.6,s*(ZI+.12)],.05,sup,root,6);bx(.24,.2,.44,mats.lamp,x,YW+2.45,s*(ZI-.08));bx(.32,.06,.54,trim,x,YW+2.65,s*(ZI-.08))}));
 locker(-8.6,YW,s*(ZI+.72),1.1);buoy(-3.4,YW,s*(ZI+.6),s);buoy(9,YW,s*(ZI+.6),s);raft(4.6,YW,s*(ZI+.72),white);vent(-6.4,YW,s*(ZI+.75),.6);vent(15.6,YW,s*(ZI+.65),.55);hatch(0,YW,s*(ZI+.75),.7);hatch(11.2,YW,s*(ZI+.7),.7);
 // bow: gun on the wall head, windlass, bitts
 gun23(19.4,YW,s*(ZI+.42+.2),-s*.35);fuse(()=>{const x=22.6,z=s*(ZI+.55);bx(1,.14,.9,dkg,x,YW-.02,z);const o=cy(.26,.26,.7,trim,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=YW+.42;for(const d of[-.38,.38]){const q=cy(.36,.36,.06,steel,x,0,z+d,root,14);q.rotation.x=PI/2;q.position.y=YW+.42}for(const d of[0,.42]){cy(.1,.12,.34,steel,24.2+d,YW-.02,z,root,8);cy(.14,.14,.05,steel,24.2+d,YW+.32,z,root,8)}bar([21.4,YW,z],[24.9,YW+1.5,s*(ZI-.3)],.07,trim,root,6)});
});
// hull side dressing under the walls
SD.forEach(s=>fuse(()=>{patch(-26.8,22,2.95,3.05,trim,s,.07,20);for(let i=0;i<4;i++)for(const x of[-26,20])patch(x,x+.3,2.35+i*.34,2.48+i*.34,white,s,.05);for(let x=-24;x<20;x+=4.4)patch(x,x+.24,3.3,3.54,x%3?gl:dkg,s,.05);for(const x of[-18,-14]){patch(x-.8,x+.8,2.75,3.6,trim,s,.05);for(let i=0;i<4;i++)patch(x-.7,x+.7,2.84+i*.18,2.92+i*.18,dkg,s,.09)}}));
// flat bow face under the ramp sill
{const pane=(a,b,m)=>{const o=[],n=3;for(let i=0;i<n;i++){const y0=lerp(a,b,i/n),y1=lerp(a,b,(i+1)/n),A=(y,z)=>[H.xb(y),y,z],w0=half(1,y0),w1=half(1,y1);quad(o,A(y0,w0),A(y0,-w0),A(y1,-w1),A(y1,w1))}return mesh(o,m)};pane(H.yk(1),WL-.5,low);pane(WL-.5,WL+.7,blk0);pane(WL+.7,DY,hullM)}
// ---- bow ramp stowed upright: girders outside, treads inside, cables to the wall heads
{const g=N(group(XE-.1,DY-.03,0),'ramp');g.rotation.z=-Math.atan(.56);const h=5.0,w=4.36;
 fuse(()=>{bx(.16,h,w*2,hullM,0,0,0,g);bx(.05,h-.2,w*2-.4,fd,-.1,.1,0,g);for(let i=0;i<15;i++)for(const z of[-2.05,2.05])bx(.07,.06,3.4,dkg,-.13,.25+i*.32,z,g);for(let i=0;i<=8;i++)bx(.28,h-.08,.12,sup,.18,.04,lerp(-w+.08,w-.08,i/8),g);for(let i=0;i<=5;i++)bx(.22,.12,w*2,sup,.17,lerp(.04,h-.14,i/5),0,g);bx(.34,.16,w*2+.08,steel,.04,h-.03,0,g);
  for(const z of[-3,-1,1,3]){const q=group(.04,h+.08,z,g);q.rotation.z=.5;bx(.1,.9,1.8,trim,0,0,0,q);for(const d of[-.7,0,.7])bx(.1,.84,.08,dkg,.08,0,d,q)}for(let i=0;i<9;i++){const o=cy(.15,.15,.5,steel,0,0,lerp(-w+.4,w-.4,i/8),g,8);o.rotation.x=PI/2;o.position.y=0}},g);bx(.05,.34,6.4,tm,.33,h-.95,0,g);
 SD.forEach(s=>fuse(()=>{bar([19.6,YW+2.0,s*(ZI+.1)],[XE+2.5,YW+1.7,s*(ZI-.2)],.03,dkg);cy(.12,.18,2.2,sup,19.0+.7,YW-.05,s*(ZI+.1),root,8);bx(.34,.3,.26,dkg,19.7,YW+2,s*(ZI+.1));bar([20.4,DY+1.4,s*(ZI-.1)],[XE+1.0,DY+2.2,s*(ZI-.2)],.1,steel,root,8);bx(.8,.8,.3,trim,20.2,DY+1,s*(ZI-.12))}))}
// ---- vehicle well: dark plating, lashing sockets, lanes
bx(XE-XA,.05,ZI*2-.1,fd,(XE+XA)/2-.1,DY-.01,0);
fuse(()=>{for(let i=0;i<18;i++)bx(.06,.03,ZI*2-.3,dkg,XA+1+i*1.92,DY+.03,0);SD.forEach(s=>{bx(31,.03,.13,white,6.4,DY+.035,s*3.9);for(let i=0;i<9;i++)bx(1.7,.03,.13,white,-7.6+i*3.5,DY+.035,0)})});
for(const z of[-3.1,-1.1,1.1,3.1])fuse(()=>{for(let i=0;i<17;i++){const x=XA+1.9+i*1.92;cy(.13,.13,.04,trim,x,DY+.03,z,root,8);bx(.2,.015,.04,blk0,x,DY+.07,z);bx(.04,.015,.2,blk0,x,DY+.07,z)}});
bx(.7,.05,7.6,tm,-9,DY+.04,0);
// ---- stern house, hull wide, then the narrow tower with the wheelhouse
const Y1=6.7,Y2=9.3,Y3=12.1,A=flush(-26.6,XA+.02,DY-.1,Y1,.12,.2,0,0,.02);lay(A,deck,.14);
SD.forEach(s=>{const f=s>0?'S':'P';fuse(()=>{for(let x=-25;x<-12;x+=1.9)hang(A,f,x,5.5,.36,.36,gl,.12);hang(A,f,-18.5,5.95,15.8,.3,tm,.09)});louv(A,f,-22,4.35,1.5,.8);louv(A,f,-13.4,4.35,1.4,.8);rail([[XA,Y1+.05,s*5.7],[-26.3,Y1+.05,s*5.6],[-26.3,Y1+.05,0]],1,wire,1.7,.03);dress(A,-25,-12,DY+.1,1.2);door(A,'F',s*2.4,DY+.05);louv(A,'F',s*.8,DY+.6,.9,1.2);stair(-7.4,DY,XA-.1,Y1+.05,s*3.9);door(A,'A',s*2.2,DY+.05);louv(A,'A',s*4.2,4.8,1.2,1)});rail([[XA+.1,Y1+.05,-3.4],[XA+.1,Y1+.05,3.4]],1,wire,1.6,.03);
const B=blk(-20.4,-11.6,3.7,Y1,Y2,sup,.15,.4,.12,[1.1,.35]),C=blk(-18.6,-11.6,3.5,Y2,Y3,sup,.3,-.35,-.04,[1.2,.35]);roof(B,deck,.08,.14);
{const P=(a,b,w,n,r)=>[[a,-w+r],[a+r,-w],[b-n,-w],[b,-w+n],[b,w-n],[b-n,w],[a+r,w],[a,w-r]];plate(P(-18.8,-10.8,3.95,1.35,.4),Y3-.02,Y3+.16,trim,root,0);plate(P(-18.65,-10.95,3.8,1.3,.4),Y3+.13,Y3+.2,deck,root,0);const q=P(-18.5,-11.1,3.7,1.3,.4).map(([a,b])=>[a,Y3+.18,b]);rail([...q,q[0]],.95,wire,1.3,.028)}
strip(C,'F',-2.1,2.1,5,Y2+1.25,.95,trim);cornerGlass(C,Y2+1.25,.95);row(B,'F',-2,2,4,Y1+1.1,.42,.42,gl,.13);
SD.forEach(s=>{const f=s>0?'S':'P';strip(C,f,-17,-13,5,Y2+1.25,.95,trim);door(C,f,-17.9,Y2+.08);row(B,f,-18.4,-13.4,4,Y1+1.1,.42,.42,gl,.13);door(B,f,-19.6,Y1+.06);irWing(-13.6,Y2+.05,3.4,5.7,s,2.1);dress(B,-19,-12.4,Y1+.1,1.5);ladder(-20.55,Y1,Y2,s*2);
 deckDome(-12.6,Y3+.18,s*2.5,.5);whip(-18,Y3+.18,s*3.2,4.6,-.5,s*.9);raft(-25.2+.4,Y1+.08,s*4.9,white);raft(-23.2,Y1+.08,s*4.9,white);light(-11.9,Y3+.18,s*1.2,s);rail([[-19.9,Y2+.05,s*3.3],[-19.9,Y2+.05,0]],.95,wire,1.4,.028);
 rocket107(-15,Y1+.05,s*4.85,-s*.35);locker(-21.2,Y1+.08,s*2,1);
 // side-by-side funnels
 const n=root.children.length;irFunnel(-23.6,-21.4,1.0,Y1,Y1+3.6,{n:1,r:.24});root.children.slice(n).forEach(o=>o.position.z+=s*2.6)});
bx(.45,.05,3.2,tm,-11.55,Y3+.2,0);clutter(-18,-12.2,-1.6,1.6,Y3+.18,3,[[-15.8,0,1.5]]);
irMast(-15.8,Y3+.15,5.6,{a:.72,b:.34,n:5,r:.055,plats:[[.46,1.1,1.1]],yards:[[.62,2.6],[.88,1.8]],bars:[[.48,1.9,1]],radar:.8,whip:2});
kamand(-24.4,Y1+.05,0,PI,.8);
// stern: transom door, ports, stern anchor on its rail, ensign staff
fuse(()=>{const x=-26.75;bx(.14,1.5,2.2,trim,x-.4,2.4,0);bx(.3,.5,.4,steel,x-.5,3.2,0);bx(.2,1.5,.2,steel,x-.62,2.5,0);bx(.24,.24,1.2,steel,x-.62,2.5,0);SD.forEach(s=>{for(const z of[2.2,4.4]){bx(.14,.5,.7,trim,x-.42,3.05,s*z);bx(.16,.36,.54,blk0,x-.44,3.12,s*z)}})});bar([-26.4,Y1,0],[-26.9,Y1+2.2,0],.035,wire,root,5);
} });
