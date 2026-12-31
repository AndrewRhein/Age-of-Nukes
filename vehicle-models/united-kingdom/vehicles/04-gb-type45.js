// Type 45 air-defence destroyer. 1 unit = 1 m: 152.4 m long, 21.2 m beam, 5.3 m draft.
// One tall smooth pyramid with the great radar ball on its crown, a single broad funnel, a slim signal mast, and the black search-radar slab on its own tower ahead of the hangar.
registerVehicle({ id:'gb-type45', nation:'United Kingdom', name:'Type 45 destroyer', role:'Air-defence destroyer with 48 vertical launch cells and a 4.5 inch gun', naval:true, draft:5.3,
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
const DG=['abcdef','bc','abged','abgcd','fgbc','afgcd','afgedc','abc','abcdefg','abcdfg'];
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};let q=0;[...str].forEach(c=>{const o=c=='1'?-.41*h:0;[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+q+o,r[1]+q+o,r[2],r[3])});q+=h*(c=='1'?.4:.8)})};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const[n,r]=Array.isArray(ch)?ch:[ch,ch],o=(e,f,g)=>n?[[e,-g+r],[e+r*.85,-g],[f-n*.85,-g],[f,-g+n],[f,g-n],[f-n*.85,g],[e+r*.85,g],[e,g-r]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch:n,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c,u),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Royal Navy: pale grey sides and houses, dark grey weather decks, black boot-top
const hullM=paint(0x959da0),sup=paint(0xa0a7a9),deck=paint(0x3b4144),fd=paint(0x303537),low=paint(0x5c2a24),trim=paint(0x7d8588),dkg=paint(0x434b50),lid=paint(0x646e73),can=paint(0x868f93),
 white=M(0xcfd1cd),blk0=M(0x1d2022),wire=M(0x7d878c),seam=M(0x79838a),gl=mats.glass,arr=M(0x3f484d),dome=M(0xb4b9b7,{flatShading:false}),steel=mats.steel,bul=paint(0x959da0,{side:T.DoubleSide}),net=M(0x4a5358,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const decoy=F((x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// complete hull: plating, boot topping, team line, scuttles, numbers, moorings, running gear
const hull=o=>{const wl=H.draft,n=72,SX=H.xs(H.yd(0)),BX=H.xb(wl);
 skin(H.yk,()=>wl-.5,low,8,0,1,n,1.8);skin(()=>wl-.5,()=>wl+.7,blk0,1,0,1,n);skin(()=>wl+.7,H.yd,hullM,5,0,1,n);deckCap(deck,n);skin(H.yd,s=>H.yd(s)+o.bul*clamp((s-o.bs)/.02),bul,1,o.bs,1,18);
 {const b=add(new T.SphereGeometry(o.bulb[1],16,12),low,o.bulb[0],o.bulb[1]+.02,0);b.scale.x=o.bulb[2]}
 const xs=[];range(SX+5,BX-6,o.seam||7,x=>xs.push(x));seams(xs,[.36,.68],.05);streaks(SX+2,BX-10,o.st||8,1.4,wl+.9,.09);
 SD.forEach(sd=>{o.team.forEach(([a,b])=>patch(a,b,q=>dk(q)-1.15-o.tb,q=>dk(q)-1.15,tm,sd,.15,Math.round((b-a)/3.4)));
  fuse(()=>{o.ports.forEach(([a,b,st,d])=>{for(let x=a;x<b;x+=st){const y=dk(x)-d,p=cy(.21,.21,.24,gl,x,0,sd*zAt(x,y),root,6);p.rotation.x=PI/2;p.position.y=y}});
   for(let x=SX+4;x<BX-10;x+=7.6)patch(x,x+.55,q=>dk(q)-.55,q=>dk(q)-.25,dkg,sd,.12);
   for(let x=SX+24;x<BX-36;x+=12.5)patch(x,x+.7,wl+1.6,wl+2.05,dkg,sd,.12)});
  const W=o.nh*(o.num.length*.8-.2);hullNum(o.num,sd>0?o.nx:o.nx+W,o.ny,o.nh,blk0,sd,.12);hullNum(o.num,sd>0?o.nx+.35:o.nx+W-.35,o.ny+.3,o.nh,white,sd,.2);
  fuse(()=>{o.moor.forEach(([a,b])=>{patch(a,b,q=>dk(q)-2.7,q=>dk(q)-1.8,trim,sd,.1);patch(a+.2,b-.2,q=>dk(q)-2.56,q=>dk(q)-1.94,blk0,sd,.16)});
   {const x=o.anc,y=dk(x)-4.6;patch(x-1.2,x+1.3,q=>dk(q)-4.4,q=>dk(q)-2.5,dkg,sd,.12);bx(.35,2.1,.35,steel,x,y,sd*(zAt(x,y+1)+.2));bx(1.9,.45,.45,steel,x,y,sd*(zAt(x,y)+.26));SD.forEach(k=>bx(.3,.8,.35,steel,x+k*.8,y+.3,sd*(zAt(x,y+.4)+.26)))}
   for(let i=0;i<6;i++)for(const x of[SX+1.4,o.anc-6])patch(x,x+.5,wl+.9+i*.6,wl+1.12+i*.6,white,sd,.12)});
  patch(o.bk[0],o.bk[1],o.bk[2],o.bk[2]+.22,low,sd,o.bk[3],10);
  (o.props||[o.prop]).forEach(([px,py,pz,pr,sx,nr],pi)=>{bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(pi*2+(sd>0?1:2)));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  nr||bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz)});
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*1.7);cy(.6*o.ck,.7*o.ck,.9,trim,x,y+.1,sd*1.7,root,12);cy(.86*o.ck,.86*o.ck,.2,steel,x,y+.95,sd*1.7,root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*1.7);
   for(let i=0;i<13;i++){const u=x+.9+i*(o.ck<.7?.5:.62);bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*Math.min(1.7-i*.03,zAt(u,dk(u))-.55))}{const u=x+(o.ck<.7?7.4:8.8);cy(.42*o.ck,.55*o.ck,.35,dkg,u,dk(u)-.05,sd*Math.min(1.3,zAt(u,dk(u))-.6),root,10)}});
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
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
// lattice mast: four legs, braced faces, one mesh
const lattice=F((x,y0,y1,a,b,n,r=.13)=>{const C=[[1,1],[1,-1],[-1,-1],[-1,1]],at=(k,f)=>[x+C[k%4][0]*lerp(a,b,f),lerp(y0,y1,f),C[k%4][1]*lerp(a,b,f)];for(let k=0;k<4;k++){bar(at(k,0),at(k,1),r*1.5,sup);for(let i=0;i<n;i++){bar(at(k,(i+1)/n),at(k+1,(i+1)/n),r*.8,sup);bar(at(k+(i%2),i/n),at(k+1-(i%2),(i+1)/n),r*.7,sup)}}});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
// dish or drum directors: gunfire control and close-in
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
// row of bell-shaped emission sensors on a mast flank
const bells=F((x,y,z,n,p,s,r=.42)=>{bx(n*p+.3,.16,1.2,trim,x,y,z-s*.3);for(let i=0;i<n;i++){const u=x+(i-(n-1)/2)*p;cy(r*.8,r,.5,sup,u,y+.12,z,root,10);ball(r,dome,u,y+.72,z)}for(let i=0;i<n;i+=2)bar([x+(i-(n-1)/2)*p,y,z],[x+(i-(n-1)/2)*p,y-1.1,z-s*.75],.07,trim)});
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,cr,y0,nk)=>{const FY=y0+.14,w0=zAt(x0+.3,y0),w1=zAt(x1,y0),e=x1-x0;fuse(()=>{SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,y0),o=bx(2.3,.06,1.1*nk,dkg,x,y0-.2,s*(e+.42*nk));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,y0-.35,s*(zAt(x+u,y0)-.1)],[x+u,y0+.04,s*(e+nk)],.05,wire,root,4);bar([x-1.2,y0+.04,s*(e+nk)],[x+1.2,y0+.04,s*(e+nk)],.05,wire,root,4)}));range(-w0+1,w0-1,2.4,z=>{const o=bx(1.1*nk,.06,2.2,dkg,x0-.42*nk,y0-.2,z);o.rotation.z=-.2;bar([x0-.95*nk,y0-.02,z-1.1],[x0-.95*nk,y0-.02,z+1.1],.05,wire,root,4)})});
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],y0-.02,FY,fd,root,0);ring(cr-.42,cr,tm,cx,FY+.13,0,root,48);ring(cr*.62,cr*.62+.34,white,cx,FY+.12,0,root,48);
 fuse(()=>{const z=Math.min(w0,w1)-1;SD.forEach(s=>{bx(e-1.4,.1,.2,white,(x0+x1)/2,FY-.02,s*z);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.12,.15,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.18,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});bx(e-1.4,.1,.18,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+cr+.7])bx(.22,.1,z*2,white,x,FY-.02,0);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)bx(.26,.05,.26,steel,x,FY-.01,z*w0*.27+.3)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]))});return FY};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 range(x0+.6,x1-.6,2.9,x=>bar([x,b.y0+.1,s*(b.Z(b.y0+.1,x)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1,x)+.02)],.045,seam));if(o.belt){const q=X=>[X,b.y0+o.belt,s*(b.Z(b.y0+o.belt,X)+.02)];for(let i=0;i<8;i++)bar(q(lerp(x0+.4,x1-.4,i/8)),q(lerp(x0+.4,x1-.4,(i+1)/8)),.07,trim)}});if(!o.flush)rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
// superstructure slab whose walls carry on from the hull side: base follows the deck edge, walls lean in by c, faceted nose
const flush=(x0,x1,y0,y1,c,a=0,b=0,n=0,ins=.14)=>{const e=x1-n*.85,w=x=>zAt(Math.min(x,e),dk(Math.min(x,e)))-ins,X=[];range(x0,e,4.5,x=>X.push([x,w(x)]));if(n)X.push([x1,w(e)-n]);
 const L=x1-x0,o=(t,d=0)=>{const P=X.map(([x,z])=>[clamp((x-x0)/L)*(L-(a+b)*t-2*d)+x0+a*t+d,z-c*t-d]);return[...P.map(([x,z])=>[x,-z]),...P.slice().reverse()]};
 frustum(o(0),o(1),y0,y1,sup);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w:w((x0+x1)/2),y0,y1,a,b,c,ch:n,p:root,o,Z:(y,u=(x0+x1)/2)=>w(u)-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const lay=(b,m=deck,ins=.25)=>plate(b.o(1,ins),b.y1-.02,b.y1+.1,m,root,0);
const redge=(b,x0,x1,st=4)=>SD.forEach(s=>{const P=[],y=b.y1+.05;range(x0,x1,st,x=>P.push([x,y,s*(b.Z(b.y1,x)-.18)]));rail(P,1,wire,2,.04)});
const panel=F((b,f,u,y,w,h,m=arr)=>{hang(b,f,u,y-.1,w+.2,h+.2,trim,.18);hang(b,f,u,y,w,h,m,.28);hang(b,f,u,y+h/2-.03,w,.06,trim,.34);hang(b,f,u,y,.06,h,trim,.34)});
// vertical launch hatches in a grid on a raised, sheer-following coaming
const vls=(x0,x1,w,h,f)=>{const m=(x0+x1)/2,L=x1-x0,g=group(m,dk(m),0);g.rotation.z=Math.atan((dk(x1)-dk(x0))/L);fuse(()=>{bx(L,h+.5,w*2,sup,0,-.5,0,g);bx(L+.12,.1,w*2+.12,trim,0,h-.14,0,g);f(g,h)},root);return g};
const cells=(g,y,cx,cz,nx,nz,px,pz,m)=>{for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){const x=cx+(i-(nx-1)/2)*px,z=cz+(j-(nz-1)/2)*pz;bx(px*.94,.08,pz*.94,dkg,x,y-.02,z,g);bx(px*.82,.13,pz*.82,m,x,y,z,g);bx(px*.5,.05,pz*.5,trim,x,y+.12,z,g);const s=j<nz/2?-1:1;for(const d of[-.24,.24])bx(px*.12,.12,pz*.16,dkg,x+px*d,y+.05,z+s*pz*.4,g)}};
// faceted single-barrel mount: k scales the 100 mm shield up to the 130 mm one
const gun=(x,y,k,bl,cal)=>{const n=++tn;fuse(()=>{cy(1.95*k,2.1*k,.5,dkg,x,y-.2,0,root,24);cy(1.75*k,1.8*k,.16,trim,x,y+.28,0,root,24)});const t=N(group(x,y+.4,0),'turret_'+n);
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+d*.75],[b,w-d*.75],[b-d,w],[a+c,w],[a,w-c]].map(q=>[q[0]*k,q[1]*k]);
 fuse(()=>{frustum(O(-2.3,1.95,1.5,.5,1.1),O(-2.45,2.15,1.68,.5,1.2),0,.75*k,sup,t);frustum(O(-2.45,2.15,1.68,.5,1.2),O(-1.75,.75,.92,.35,.6),.75*k,2.35*k,sup,t);
  bx(1.35*k,1.15*k,.62*k,dkg,1.05*k,.5*k,0,t);bx(.1,1.2*k,1.1*k,trim,-2.4*k,.12*k,0,t);bx(.12,1*k,.62*k,dkg,-2.43*k,.2*k,0,t);cy(.3*k,.34*k,.2,trim,-1.2*k,2.33*k,.42*k,t,10);bx(.5*k,.26*k,.4*k,trim,.1*k,2.33*k,-.35*k,t);bx(.05,.16*k,.28*k,gl,.36*k,2.38*k,-.35*k,t);
  SD.forEach(s=>{bx(.8*k,.55*k,.08,trim,-1.1*k,.12*k,s*1.56*k,t);for(let i=0;i<3;i++)bx(.34*k,.05,.1,wire,-1.95*k,(.2+i*.2)*k,s*1.6*k,t)})},t);
 bx(.95*k,.06,.8*k,tm,-.75*k,2.35*k,-.0,t);
 const b=N(group(1*k,1.22*k,0,t),'barrel_'+n);fuse(()=>{const c=cal;bx(1*k,.78*k,.56*k,trim,.1*k,-.39*k,0,b);frustum([[.7*k,-.34*k],[1.45*k,-.2*k],[1.45*k,.2*k],[.7*k,.34*k]],[[.7*k,-.24*k],[1.35*k,-.15*k],[1.35*k,.15*k],[.7*k,.24*k]],-.32*k,.32*k,sup,b);tube(c*2.1,c*1.7,bl*.34,trim,1.2*k,0,0,b,14);tube(c*1.35,c*1.05,bl*.66,dkg,1.2*k+bl*.32,0,0,b,12);tube(c*1.4,c*1.4,.3,dkg,1.2*k+bl-.32,0,0,b,12);tube(c*.6,c*.6,.03,blk0,1.2*k+bl-.03,0,0,b,8)},b)};
// broad funnel: casing, black cap, uptakes, louvres on both sides
const funnel=(b,ch,n,r,hc=1)=>{const y=b.y1,c=blk(b.x0+b.a+.25,b.x1-b.b-.25,b.w-b.c-.2,y-.05,y+hc,blk0,.35,.35,.15,Array.isArray(ch)?ch:ch);
 fuse(()=>{const L=c.x1-c.x0;for(let i=0;i<n;i++)SD.forEach(s=>{const x=lerp(c.x0+r+.7,c.x1-r-.7,n>1?i/(n-1):.5),z=s*(c.w-.35)*.46;cy(r,r*1.05,.7,dkg,x,y+hc-.05,z,root,14);cy(r*.8,r*.8,.06,blk0,x,y+hc+.63,z,root,14)});bx(L-1,.12,.14,dkg,(c.x0+c.x1)/2,y+hc-.02,0)});return c};
// pipe run on brackets, lifebuoy in its rack, small deck davit, wall cable trunk, inclined ladder between levels
const pipes=F((x0,x1,y,z,r=.07)=>{[0,.24].forEach(d=>bar([x0,y+.2,z+d],[x1,y+.2,z+d],r,d?trim:lid,root,6));range(x0+.3,x1-.3,1.8,x=>bx(.1,.26,.5,dkg,x,y-.03,z+.12))});
const buoy=F((x,y,z,s)=>{const o=add(memo('to',()=>new T.TorusGeometry(.3,.085,6,14)),dome,x,y+.62,z);bx(.5,.09,.14,dkg,x,y+.24,z);bar([x-.2,y-.03,z],[x-.2,y+.3,z],.035,wire,root,4);bar([x+.2,y-.03,z],[x+.2,y+.3,z],.035,wire,root,4)});
const davit=F((x,y,z,s,h=2.2)=>{cy(.13,.17,h,trim,x,y-.05,z,root,8);bar([x,y+h-.1,z],[x+.2,y+h+.45,z+s*1.1],.09,trim,root,6);bar([x+.2,y+h+.45,z+s*1.1],[x+.2,y+h-.5,z+s*1.1],.025,dkg);cy(.2,.2,.3,dkg,x,y+.7,z+s*.1,root,8)});
const trunk=F((b,f,us,y0,y1)=>us.forEach(u=>{const n=5;for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,i/n),.16,(y1-y0)/n,trim,.2);for(let i=0;i<n;i++)hang(b,f,u,lerp(y0,y1,(i+.5)/n),.5,.08,dkg,.28)}));
const stair=F((x0,y0,x1,y1,z)=>{SD.forEach(d=>{bar([x0,y0,z+d*.35],[x1,y1,z+d*.35],.06,trim,root,4);bar([x0,y0+.95,z+d*.35],[x1,y1+.95,z+d*.35],.035,wire,root,4);bar([x0,y0,z+d*.35],[x0,y0+.95,z+d*.35],.035,wire,root,4)});const n=Math.round((y1-y0)/.28);for(let i=1;i<n;i++)bx(.24,.05,.7,dkg,lerp(x0,x1,i/n),lerp(y0,y1,i/n),z)});
// four anti-ship missile boxes on one frame, firing to side s
const exocet=(x,y,s,L=5.8)=>fuse(()=>{const g=group(x,y,0);bx(2.9,.22,L*.72,trim,0,-.04,0,g);SD.forEach(k=>{bar([k*1.1,.1,s*L*.3],[k*1.1,1.75,s*L*.3],.1,trim,g);bar([k*1.1,.1,-s*L*.3],[k*1.1,1.7,s*L*.3],.07,trim,g)});bar([-1.1,1.6,s*L*.3],[1.1,1.6,s*L*.3],.08,trim,g);const t=group(0,.85,0,g);t.rotation.x=-s*.2;
 for(const a of[-.6,.6])for(const b of[0,1.08]){bx(.98,.96,L,can,a,b-.45,0,t);for(const k of[-.49,-.27,0,.27,.49])bx(1.08,1.05,.13,trim,a,b-.49,k*L,t);bx(.8,.78,.08,dkg,a,b-.36,s*(L/2+.02),t);bx(.8,.78,.08,lid,a,b-.36,-s*(L/2+.02),t);bx(.5,.07,L*.7,trim,a,b+.5,0,t)}},root);
// big three-engined ship's helicopter, five blades
const helo=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x737d82),hs=paint(0x586267),tu=M(0x484f53);fuse(()=>{
 loft([[-9.3,2.3,2.85,.26],[-7,2,2.9,.4],[-5,1.65,3,.6],[-3.6,.95,3.1,1.05],[-2.4,.55,3.15,1.25],[2.1,.52,3.15,1.25],[3.2,.55,3,1.2],[4.2,.62,2.45,1.05],[5,.78,1.75,.72],[5.4,1,1.4,.3]],hb,h,.28);
 loft([[-4.2,2.9,3.2,.3],[-2.8,2.95,3.6,.75],[-1.4,3,3.8,1.02],[1.5,3,3.75,1],[2.4,3,3.35,.5]],hb,h,.3);loft([[3.3,2.3,3.02,1.02],[4.2,2,2.55,.98],[4.85,1.75,2.05,.62]],gl,h,.25);
 frustum([[-9.4,-.13],[-8.3,-.13],[-8.3,.13],[-9.4,.13]],[[-10.3,-.1],[-9.3,-.1],[-9.3,.1],[-10.3,.1]],2.4,5,hb,h);bx(.9,.09,2.3,hb,-9.1,2.7,1.15,h);
 SD.forEach(s=>{bx(1.1,.7,.06,gl,3,2,s*1.2,h);bx(1.9,1.8,.06,hs,.7,.85,s*1.25,h);bx(.7,.6,.08,gl,.7,1.95,s*1.26,h);bx(.5,.5,.07,gl,-1.4,2,s*1.24,h);tube(.3,.26,.35,blk0,1.9,3.35,s*.62,h,12);tube(.32,.26,.7,dkg,-3.3,3.35,s*.85,h,12);const q=group(0,0,s*1.45,h);loft([[-3.8,.85,1.25,.2],[-3.1,.6,1.35,.42],[-1.7,.6,1.35,.42],[-1.2,.75,1.15,.2]],hb,q,.3);
  bar([-2.3,.9,s*1.5],[-2.3,.34,s*1.6],.1,dkg,h);for(const[u,w,r,d]of[[-2.3,1.6,.34,.26],[4,.16,.24,.14]]){const o=cy(r,r,d,blk0,u,0,s*w,h,14);o.rotation.x=PI/2;o.position.y=r}bx(1.3,.34,.05,tm,-6.3,2.3,s*.49,h)});
 tube(.3,.3,1.1,hs,-2.6,3.75,0,h,12);tube(.24,.24,.05,blk0,-1.5,3.75,0,h,12);bar([4,.8,0],[4,.25,0],.09,dkg,h);cy(.6,.68,.3,hs,1.6,.32,0,h,16);ball(.24,blk0,5.2,.95,0,h);bx(1.5,.06,.4,tm,-6.1,2.93,0,h)},h);
 const r=N(group(-.1,3.75,0,h),'rotor_1');fuse(()=>{cy(.14,.2,.7,dkg,0,-.1,0,r,10);cy(.36,.4,.2,dkg,0,.42,0,r,12);for(let i=0;i<5;i++){const b=group(0,.52,0,r);b.rotation.y=i*PI*2/5+.5;b.rotation.z=-.02;bx(1,.1,.16,dkg,.7,-.05,0,b);bx(6.9,.06,.52,tu,4.62,-.06,0,b)}},r);
 const t=N(group(-9.75,4.6,-.12,h),'rotor_2');fuse(()=>{for(let i=0;i<2;i++){const q=group(0,0,-.12,t);q.rotation.z=i*PI/2+.4;bx(.2,3.2,.06,tu,0,-1.6,0,q)}const o=cy(.12,.12,.4,dkg,0,0,0,t,8);o.rotation.x=PI/2;o.position.y=0},t)};
// semi-rigid boat on a cradle
const rhib=(x,y,z,ry=0)=>fuse(()=>{const g=group(x,y,z);g.rotation.y=ry;for(const u of[-1.7,1.5])bx(.18,.5,1.5,dkg,u,-.05,0,g);loft([[-3.4,.4,1.05,.8],[0,.35,1.05,.82],[2.2,.45,1.15,.55],[3.3,.85,1.25,.12]],trim,g,.3);SD.forEach(s=>{bar([-3.5,1.05,s*.95],[1.7,1.08,s*.95],.27,dkg,g,10);bar([1.7,1.08,s*.95],[3.4,1.3,s*.12],.25,dkg,g,10);bar([-2.4,1,s*.7],[-2.4,2.6,s*.7],.04,trim,g,4)});bar([-2.4,2.6,-.7],[-2.4,2.6,.7],.04,trim,g,4);bx(.8,.85,.8,can,.3,1,0,g);bx(.08,.4,.8,gl,.68,1.8,0,g);for(const k of[-.7,-1.5])bx(.5,.5,.6,blk0,k,1,0,g);bx(.7,.8,.8,blk0,-3.2,.9,0,g)},root);
// long-range volume search radar: one great black slab, leaning back, on a turntable
const s1850=(x,y,z,ry)=>{fuse(()=>{cy(1.5,1.9,.7,sup,x,y-.05,z,root,20);cy(1.35,1.35,.2,dkg,x,y+.6,z,root,20)});const r=N(group(x,y+.8,z),'radar_'+(++rn));r.rotation.y=ry;const bk=M(0x17191b),b2=M(0x24272a);
 fuse(()=>{cy(1.1,1.25,.8,trim,0,-.02,0,r,18);bx(2,1.3,3.4,sup,-.7,.6,0,r);bx(1.2,1,2.2,trim,-1.5,1.7,0,r);const q=group(.35,.75,0,r);q.rotation.z=.2;
  const O=(a,b,w,c)=>[[a,-w+c],[b,-w],[b,w],[a,w-c]];frustum(O(-.45,.3,3.7,.4),O(-.45,.3,4.15,.4),0,.55,bk,q);frustum(O(-.45,.3,4.15,.4),O(-.45,.3,4.15,.4),.55,3.6,bk,q);frustum(O(-.45,.3,4.15,.4),O(-.45,.3,3.7,.4),3.6,4.15,bk,q);
  for(let i=1;i<9;i++)bx(.07,.05,7.9,b2,.31,.25+i*.4,0,q);for(let i=0;i<9;i++)bx(.05,3.7,.06,b2,.31,.2,(i-4)*.92,q);for(let i=0;i<7;i++)bx(.4,3.5,.12,b2,-.55,.3,(i-3)*1.1,q);bx(.3,.16,7,trim,-.72,1.1,0,q);bx(.3,.16,7,trim,-.72,2.9,0,q);bx(.3,.22,5,white,0,4.15,0,q);
  SD.forEach(s=>{bar([-1.3,1.2,s*1.4],[-1.1,3.6,s*2.8],.1,trim,r);bar([-1.4,1.8,s*.8],[-1.25,4.4,s*.8],.09,trim,r)})},r)};
const WL=5.3,DY=12,H={draft:WL,xs:y=>-75.9+Math.max(0,WL-y)*1.2,xb:y=>y>WL?66.6+(y-WL)*.86:66.6-(WL-y)*.5,yd:s=>DY+(s>.62?2.9*Math.pow((s-.62)/.38,1.7):0),
 bw:s=>9.2*(s<.45?lerp(.82,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2)),bd:s=>10.3*(s<.4?lerp(.91,1,Math.sin(s/.4*PI/2)):1-Math.pow(Math.max(0,s-.43)/.57,2.6)),yk:s=>s<.3?3.2*Math.pow((.3-s)/.3,1.4):0};
hull({num:'36',nx:47,ny:8.3,nh:3,bul:1.15,bs:.86,bulb:[61.2,1.8,2.4],tb:.42,team:[[-75.4,64.4]],ports:[],moor:[[60.6,62.4],[64.6,66.2],[-75,-73.2],[-70.8,-69]],anc:63,prop:[-63.6,2.4,4,2.2,-38],bk:[-24,24,1.3,.4],seam:7,st:7,
 bol:[63.2,57.4,45.6,-52.6,-62,-72.8],ck:.8,cap:60.6,brk:57.2,rail:[[27.6,63.6]],fz:[27,63]});
const HN=paint(0x9aa1a3);
// ---- foredeck: the 4.5 inch gun in its flat-sided shield, then 48 launch cells on a raised box, eight missile tubes crossed behind it
gun(51.6,dk(51.6)-.02,1.12,6.4,.115);
vls(33.6,45,5.6,1.9,(g,h)=>{for(let i=0;i<3;i++)SD.forEach(s=>{const x=(i-1)*3.45;bx(3,.07,5,deck,x,h-.02,s*2.68,g);cells(g,h,x,s*2.68,2,4,1.3,1.18,dkg);bx(3,.05,.12,trim,x,h-.01,s*.14,g);bx(.18,.14,5,deck,x+1.6,h-.02,s*2.68,g)});for(const u of[-1.72,1.72])bx(.4,.12,10.4,deck,u,h-.02,0,g);
 SD.forEach(s=>{for(let i=0;i<5;i++){bx(1.4,1.1,.1,trim,-4.3+i*2.15,h-1.5,s*5.6,g);bx(1.1,.8,.14,dkg,-4.3+i*2.15,h-1.35,s*5.6,g)}for(let i=0;i<4;i++){bx(.1,1.1,1.3,trim,5.7,h-1.5,s*(.9+i*1.35),g)}})});
SD.forEach(s=>{ladder(33.5,dk(33.5),dk(33.5)+1.7,s*3.4);hatch(58.8,dk(58.8),s*2.2,.9);vent(55.8,dk(55.8),s*3.4,.9);locker(47.8,dk(47.8),s*5.4,1.5);reel(54.2,dk(54.2),s*4.6);buoy(49.4,dk(49.4),s*5.6,s);davit(46.8,dk(46.8),s*6.9,s,1.8);box2(38.6,dk(38.6),s*7.4,1,.8,.7);vent(41.4,dk(41.4),s*7,.9);hatch(35.2,dk(35.2),s*7.6,.9);locker(43.4,dk(43.4),s*6.8,1.3)});
hatch(62.4,dk(62.4),0,.9);clutter(54.4,58.6,-3.2,3.2,x=>dk(x),6,[[55.8,3.4,1],[55.8,-3.4,1]]);bx(3,.08,.4,tm,58.4,dk(58.4)-.01,0);
// crossed launchers for eight anti-ship missiles in round tubes
SD.forEach(s=>fuse(()=>{const g=group(s>0?31.7:29.6,dk(30),s*.6);bx(1.7,.25,3.6,trim,0,-.04,0,g);const t=group(0,1.05,0,g);t.rotation.x=-s*.24;for(const a of[-.42,.42])for(const b of[0,.8]){const o=cy(.34,.34,4.9,can,a,0,0,t,14);o.rotation.x=PI/2;o.position.y=b;for(const k of[-.46,-.2,.2,.46]){const q=cy(.38,.38,.14,trim,a,0,k*4.9,t,14);q.rotation.x=PI/2;q.position.y=b}for(const k of[-1,1]){const q=cy(.3,.3,.06,k==s?dkg:lid,a,0,k*2.46,t,14);q.rotation.x=PI/2;q.position.y=b}}SD.forEach(k=>{bar([k*.7,.1,s*1.3],[k*.7,1.9,s*1.3],.1,trim,g);bar([k*.7,.1,-s*1.3],[k*.7,1.3,-s*1.3],.08,trim,g)})},root));
// ---- main block: one clean slab whose walls carry on from the hull, sloped front with the bridge above it
const Y1=18.4,TB=23.4,A=flush(-13.6,27.4,DY-.1,Y1,1,.1,2.6,4);lay(A);redge(A,-13,8.4);walls(A,-12.6,21.6,{doors:[-11,2.6,19.4],belt:3.2,flush:1,dress:0});
const BR=blk(6.6,24.9,8.4,Y1,TB,sup,.4,1.9,.9,[4.2,.8]);roof(BR,deck,.1,.25);walls(BR,8.2,18.6,{doors:[9.2],dress:0,belt:2.2});strip(BR,'F',-3.5,3.5,8,21.5,1.15,trim);cornerGlass(BR,21.5,1.15);
row(A,'F',-3.2,3.2,3,16,.42,.42,gl,.14);door(A,'F',0,dk(26)+.25);
SD.forEach(s=>{const f=s>0?'S':'P';strip(BR,f,12.6,19.4,6,21.5,1.15,trim);wing(16.6,18.6,7.9,9.7,s,3.2);light(15.8,18.75,s*8.7,s);louv(A,f,-7.6,15,2.6,1.7);louv(A,f,-4.2,15,2.6,1.7);louv(A,f,12.4,15,2.2,1.4);
 fuse(()=>{for(const x of[-10,5.4,9.4,15.8])hang(A,f,x,17,.4,.4,gl,.14);for(let i=0;i<6;i++)hang(A,f,-12+i*6,17.7,.32,.18,white,.36);hang(A,f,7.4,12.7,3.4,2,seam,.1);hang(A,f,7.4,12.8,3.2,1.8,HN,.15)});
 rail([[22.2,23.5,0],[22.2,23.5,s*3.2],[18.6,23.5,s*6.9],[7.6,23.5,s*7.2]],1,wire,1.7,.035);
 // satellite domes either side of the mast foot, fire control, small guns on their platforms
 radome(4.4,18.5,s*7,1.45,1.5);tilt(19.4,23.5,s*4.8,-s*.35,.85);whip(8,23.5,s*6.7,8,-.8,s*1.6);radome(14.6,23.45,s*6.5,.42,.4);decoy(-1.4,18.5,s*7.4,-s*1.5);for(let i=0;i<4;i++)raft(-10.6+i*1.65,18.5,s*8.6,white);
 const n=++tn;fuse(()=>{cy(.6,.8,.8,trim,.9,Y1,s*8,root,12)});const t=N(group(.9,Y1+.75,s*8),'turret_'+n);t.rotation.y=-s*.35;fuse(()=>{cy(.5,.5,.12,dkg,0,-.05,0,t,12);bx(1,.7,.8,sup,-.1,0,0,t);bx(.12,1.1,1.5,sup,.45,.05,.1,t);bx(.5,.5,.35,dkg,-.3,.65,.35,t);tube(.12,.1,.9,trim,.4,.55,0,t,8);tube(.065,.055,2,dkg,1.2,.55,0,t,8)},t)});
bx(.8,.08,6.6,tm,21.2,23.49,0);
{cy(.75,.95,.8,sup,18.2,23.4,0,root,16);const g=N(group(18.2,24.15,0),'director_1');fuse(()=>{cy(.7,.7,.2,dkg,0,-.02,0,g,14);bx(.9,1.1,1.1,sup,-.1,.15,0,g);SD.forEach(s=>{tube(.3,.3,.9,trim,-.4,.8,s*.75,g,12);tube(.24,.24,.04,gl,.5,.8,s*.75,g,12)})},g)}
bars(20.6,23.5,-2.4,2.2,.4);
// ---- the great mast: one unbroken pyramid from the bridge roof, broad corners, the radar ball on a short neck
const MX=11,PM=blk(4.2,17.4,5.7,Y1,37.6,sup,4.5,4.1,3.9,[3,3]);
['S','P'].forEach(f=>{const s=f=='S'?1:-1;panel(PM,f,MX,25.4,2.8,2);panel(PM,f,MX,29.4,2.2,1.6);panel(PM,f,MX,32.6,1.5,1.1);louv(PM,f,MX-3,20.4,1.8,1.6);
 fuse(()=>{for(let i=0;i<3;i++){const y=24.4+i*4.4;[-1,1].forEach(k=>{const L=2.5-.55*i,w=y1=>PM.Z(y1)+.02;bar([MX-L,y,s*w(y)],[MX+L,y,s*w(y)],.05,seam)})}bx(4.6,.14,1.4,trim,MX,30.9,s*3.5);for(const u of[MX-1.8,MX+1.8])bar([u,30.9,s*4.1],[u,29.4,s*3.2],.09,trim)});
 rail([[MX+2.2,31,s*2.9],[MX+2.2,31,s*4.15],[MX-2.2,31,s*4.15],[MX-2.2,31,s*2.9]],1,wire,1.4,.035);radome(MX-1.3,31,s*3.6,.42,.3);bells(MX,35.4,s*(PM.Z(35.4)+.55),2,1.3,s,.34);yard(MX-1.9,33.6,5.2,.7)});
panel(PM,'F',0,27.4,2.4,2);panel(PM,'F',0,31.4,1.7,1.4);panel(PM,'A',0,31.6,1.6,1.4);door(PM,'A',0,18.55);trunk(PM,'A',[-1.9,1.8],19.6,30);
bars(MX+5.1,26.6,0,2.6,-.3);fuse(()=>{bx(2.6,.14,1.9,trim,MX+4.6,26.5,0);SD.forEach(s=>bar([MX+5.6,26.5,s*.7],[MX+3.6,24.8,s*.7],.08,trim))});
fuse(()=>{cy(2.2,1.75,.6,trim,MX,37.3,0,root,24);cy(2.5,2.5,.18,dkg,MX,37.85,0,root,24);cy(1.5,1.8,.9,sup,MX,38,0,root,24);cy(1.75,1.5,.3,trim,MX,38.7,0,root,24)});{const P=[];for(let i=0;i<=12;i++){const a=i*PI/6;P.push([MX+Math.cos(a)*2.4,38.02,Math.sin(a)*2.4])}rail(P,.9,wire,2,.03)}
// ball: smooth shell, a flat round array on each side, a lightning rod
{const g=N(group(MX,41.6,0),'radar_ball');fuse(()=>{const b=add(new T.SphereGeometry(3,36,24),dome,0,0,0,g);for(const a of[0,PI/2]){const o=add(new T.TorusGeometry(3,.035,6,48),trim,0,0,0,g);o.rotation.y=a+.5}const e=add(new T.TorusGeometry(3,.035,6,48),trim,0,0,0,g);e.rotation.x=PI/2;
 SD.forEach(s=>{const q=group(0,0,0,g);q.rotation.y=.5+(s>0?0:PI);const d=tube(2.15,2.05,.16,dome,2.04,0,0,q,32);tube(2.18,2.18,.05,trim,2.03,0,0,q,32);tube(1.88,1.88,.03,can,2.19,0,0,q,32)});cy(.18,.24,.25,trim,0,2.94,0,g,10);bar([0,3.1,0],[0,4.2,0],.04,dkg,g)},g)}
// ---- broad funnel with one dark cap; team line just under it
const FN=blk(-12.8,-2.6,4.8,Y1,28.2,sup,1.9,1.3,1.3,[1.8,1.8]);walls(FN,-10,-5,{doors:[-9.8],dress:0,flush:1});SD.forEach(s=>{const f=s>0?'S':'P';louv(FN,f,-7,19.8,2.8,2.2);louv(FN,f,-7.4,23,4,2);hang(FN,f,-7.4,26.3,4.6,.4,tm,.14)});funnel(FN,[1.4,1.4],2,.82,1.3);louv(FN,'F',0,23,3.4,2.2);
// ---- after block runs straight on to the hangar, with a cut-out boat bay on each side
const B=flush(-49.6,-13.4,DY-.1,Y1,1,.6,0);lay(B);redge(B,-49,-14);walls(B,-48.4,-14.6,{doors:[-47.4,-36.6,-15.8],belt:3.2,flush:1,dress:0});
SD.forEach(s=>{const f=s>0?'S':'P';fuse(()=>{const z=B.Z(15.4,-25);hang(B,f,-25.4,13.3,12.6,3.9,trim,.24);hang(B,f,-25.4,13.5,12.2,3.5,blk0,.3);for(const u of[-31.6,-19.2])hang(B,f,u,13.2,.3,4.1,sup,.5);hang(B,f,-25.4,17.2,12.8,.24,sup,.6)});rhib(-26,13.35,s*(B.Z(14.4,-26)-.15));fuse(()=>{for(const u of[-28.6,-22.6]){const z=B.Z(17,-26);bar([u,17.15,s*(z-.6)],[u,17.3,s*(z+1)],.12,sup,root,6);bar([u,17.2,s*(z+.9)],[u,14.6,s*(z+.5)],.03,dkg)}});
 louv(B,f,-41.4,15.4,2.8,1.8);louv(B,f,-44.6,15.4,2.2,1.4);fuse(()=>{for(const x of[-33.6,-39,-46.4])hang(B,f,x,17,.4,.4,gl,.14);for(let i=0;i<5;i++)hang(B,f,-47+i*7,17.7,.32,.18,white,.36);hang(B,f,-35.6,12.5,2,1.9,seam,.1);hang(B,f,-35.6,12.6,1.8,1.7,HN,.15)})});
// slim signal mast behind the funnel
const CM=blk(-20.6,-16.4,1.9,Y1,31,sup,1.1,1.1,1.05,[.7,.7]);{const x=-18.5;fuse(()=>{cy(1.1,.9,.16,trim,x,30.95,0,root,16);cy(.32,.45,7,trim,x,31,0,root,12);cy(.16,.22,2.4,trim,x,38,0,root,8);cy(.5,.5,.9,dome,x,39.6,0,root,14);cy(.6,.6,.12,trim,x,39.5,0,root,14);cy(.8,.7,.14,trim,x,35.4,0,root,14)});yard(x,32.6,4.2,.6);yard(x,34.8,3.2,.5);yard(x,37,2.2,.4);panel(CM,'F',0,24,1.2,1.4);SD.forEach(s=>panel(CM,s>0?'S':'P',x,26,1.1,1.2));ladder(-20.4,18.6,30,0);SD.forEach(s=>{whip(-15,18.5,s*6.4,8,-.5,s*1.2);radome(-22.6,18.5,s*5.4,.9,.8);fuse(()=>{for(let i=0;i<4;i++)bar([x,34.9,s*(1+i*.7)],[x-3-i*.5,18.5,s*(3+i*1.1)],.02,dkg,root,3)})})}
// ---- tower for the black search radar
const RT=blk(-42.4,-31,4.9,Y1,27.2,sup,2.2,2.6,1.7,[2,2]);walls(RT,-38.4,-35,{doors:[-38.6],dress:0,flush:1});fuse(()=>plate(RT.o(-40.6,-33.2,3.7),27.15,27.35,trim,root,0));{const P=RT.o(-40.3,-33.5,3.5).map(([x,z])=>[x,27.35,z]);rail([...P,P[0]],.95,wire,1.7,.035)}
{const n0=root.children.length;s1850(-36.9,27.35,0,-.62)}SD.forEach(s=>{const f=s>0?'S':'P';panel(RT,f,-36.4,23,2.2,1.9);louv(RT,f,-35.6,19.6,2.4,1.7);hang(RT,f,-36.6,26.1,3.4,.36,tm,.14)});panel(RT,'F',0,22.4,2.4,2);trunk(RT,'A',[-1.4,1.4],18.8,26.6);
// hangar roof gear
SD.forEach(s=>{radome(-45.6,18.5,s*6.4,1.1,.8);tilt(-47.4,18.5,s*2.6,PI+s*.5,.85);light(-48.6,18.5,s*4.4,-s);whip(-48,18.5,s*8.2,8,-1,s*1.4);for(let i=0;i<5;i++)raft(-33+i*1.65,18.5,s*8.2,white);decoy(-41.6,18.5,s*7.4,-s*1.5);buoy(-39,18.5,s*8.6,s);pipes(-31,-23,18.5,s*3.2,.05);clutter(-31,-15,s*5.6,s*7.4,18.5,9,[[-15,s*6.4,.9],[-22.6,s*5.4,1.4]]);clutter(-12,-3,s*5.6,s*7.2,18.5,5);clutter(7.8,18,s*6,s*6.8,23.5,3,[[14.6,s*6.5,.7],[8,s*6.7,1]])});bx(.8,.08,11,tm,-48.7,18.49,0);
clutter(-48,-43.4,-5,5,18.5,5,[[-47.4,2.6,1.1],[-47.4,-2.6,1.1]]);rail([[-49,18.5,-8],[-49,18.5,8]],1,wire,1.6,.035);
// hangar doors
fuse(()=>{const y=DY+.1,X=B.A(DY+2.6);bx(.34,5.4,8.6,trim,X+.06,y,0);bx(.4,5.2,8.2,lid,X,y+.02,0);for(let k=0;k<10;k++)bx(.46,.06,8.1,dkg,X-.01,y+.4+k*.5,0);SD.forEach(d=>{door(B,'A',d*5.6,DY+.15);door(B,'A',d*8.2,DY+.15);louv(B,'A',d*7,15.4,1.6,1.2)});bx(.7,.9,2.2,sup,X+.3,16,-6);bx(.12,.55,1.9,gl,X-.08,16.2,-6)});
// ---- flight deck
const FY=fdeck(-75.5,-49.8,-63,5.8,DY,.3);helo(-62,FY,0,.05);
fuse(()=>{const x=-75.95;bx(.2,2.8,4,trim,x,7.4,1.8);bx(.24,2.5,3.7,dkg,x-.03,7.55,1.8);for(let i=0;i<5;i++)bx(.28,.06,3.6,trim,x-.04,7.8+i*.46,1.8);bx(.2,1.8,1.8,trim,x,8,-2.6);bx(.24,1.6,1.6,dkg,x-.03,8.1,-2.6);SD.forEach(s=>{bx(.2,.7,1,trim,x,9.4,s*6);bx(.24,.5,.8,blk0,x-.02,9.5,s*6)})});
bar([-75.6,DY,0],[-76.2,DY+3.2,0],.05,wire,root,6);
}});
