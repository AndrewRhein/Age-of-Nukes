// Kirov class (Project 1144) nuclear battlecruiser. 1 unit = 1 m: 252 m long, 28.5 m beam.
// Long missile deck forward, stepped tower, combined mast and funnel, twin gun aft, sunken helicopter deck.
registerVehicle({ id:'ru-kirov', nation:'Russia', name:'Kirov-class Battlecruiser', role:'Nuclear-powered missile battlecruiser (Project 1144)', naval:true, draft:9.1,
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
const segs=(str,h,f)=>{const w=.58*h,t=.17*h,R={a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,(h-t)/2,(h+t)/2],f:[0,t,h/2,h],b:[w-t,w,h/2,h],e:[0,t,0,h/2],c:[w-t,w,0,h/2]};[...str].forEach((c,i)=>[...DG[+c]].forEach(k=>{const r=R[k];f(r[0]+i*h*.8,r[1]+i*h*.8,r[2],r[3])}))};
const hullNum=F((str,x,y,h,m,sd,out)=>segs(str,h,(a,b,c,d)=>sd>0?patch(x+a,x+b,y+c,y+d,m,1,out):patch(x-b,x-a,y+c,y+d,m,-1,out)));
const deckNum=F((str,x,y,z,h,m,ry,t=.12,p=root)=>{const g=group(x,y,z,p);g.rotation.y=ry;const W=(str.length*.8-.22)*h/2;segs(str,h,(a,b,c,d)=>bx(b-a,t,d-c,m,(a+b)/2-W,0,h/2-(c+d)/2,g));return g});
const rail=F((P,h,m,st=2,r=.06)=>{for(let i=0;i<P.length-1;i++){const a=P[i],b=P[i+1],L=Math.hypot(b[0]-a[0],b[2]-a[2]);for(const f of[.55,1])bar([a[0],a[1]+h*f,a[2]],[b[0],b[1]+h*f,b[2]],r,m,root,4);const n=Math.max(1,Math.round(L/st));for(let j=0;j<=n;j++)if(j||!i){const t=j/n;{const X=lerp(a[0],b[0],t),Y=lerp(a[1],b[1],t),Z=lerp(a[2],b[2],t);bar([X,Y,Z],[X,Y+h,Z],r,m,root,3)}}}});
const edge=(x0,x1,st,ins,sd)=>{const P=[];range(x0,x1,st,x=>{const y=dk(x);P.push([x,y-.03,sd*(zAt(x,y)-ins)])});return P};
// superstructure block with sloped walls, and things hung on its walls
const blk=(x0,x1,w,y0,y1,m,a=0,b=0,c=0,ch=0,p=root)=>{const o=(e,f,g)=>ch?[[e,-g+ch],[e+ch*.85,-g],[f-ch*.85,-g],[f,-g+ch],[f,g-ch],[f-ch*.85,g],[e+ch*.85,g],[e,g-ch]]:[[e,-g],[f,-g],[f,g],[e,g]];frustum(o(x0,x1,w),o(x0+a,x1-b,w-c),y0,y1,m,p);const t=y=>(y-y0)/(y1-y0);return{x0,x1,w,y0,y1,a,b,c,ch,p,o,Z:y=>w-c*t(y),F:y=>x1-b*t(y),A:y=>x0+a*t(y)}};
const roof=(b,m,h=.12,ins=.35)=>plate(b.o(b.x0+b.a+ins,b.x1-b.b-ins,b.w-b.c-ins),b.y1-.02,b.y1+h,m,b.p,0);
const hang=(b,f,u,y,w,h,m,t=.3)=>{if(w>=.8&&h>.5)(b.used=b.used||[]).push([f,u-w/2,u+w/2,y,y+h]);const c=y+h/2,k=b.y1-b.y0,o=f=='F'?bx(t,h,w,m,b.F(c),y,u,b.p):f=='A'?bx(t,h,w,m,b.A(c),y,u,b.p):bx(w,h,t,m,u,y,(f=='S'?1:-1)*b.Z(c),b.p);if(f=='F')o.rotation.z=Math.atan(b.b/k);else if(f=='A')o.rotation.z=-Math.atan(b.a/k);else o.rotation.x=(f=='S'?-1:1)*Math.atan(b.c/k);return o};
const row=F((b,f,u0,u1,n,y,w,h,m,t)=>{for(let i=0;i<n;i++)hang(b,f,n>1?lerp(u0,u1,i/(n-1)):u0,y,w,h,m,t)});
// weathering and fine structure
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
const strip=F((b,f,u0,u1,n,y,h,fr)=>{const L=u1-u0;hang(b,f,(u0+u1)/2,y,L,h,gl,.16);for(let i=0;i<=n;i++)hang(b,f,u0+L*i/n,y-.05,.12,h+.1,fr,.24);[y-.1,y+h].forEach(q=>hang(b,f,(u0+u1)/2,q,L+.12,.1,fr,.28))});
const door=F((b,f,u,y)=>{hang(b,f,u,y,.95,1.95,trim,.14);hang(b,f,u,y+.12,.75,1.7,sup,.2);hang(b,f,u+.25,y+.9,.1,.25,steel,.28)});
const louv=F((b,f,u,y,w,h)=>{hang(b,f,u,y,w,h,dkg,.16);const n=Math.round(h/.28);for(let i=0;i<n;i++)hang(b,f,u,y+.06+i*h/n,w-.1,.09,trim,.26)});
const vent=F((x,y,z,k=1)=>{cy(.22*k,.26*k,.7*k,sup,x,y-.05,z,root,8);cy(.4*k,.36*k,.22*k,trim,x,y+.62*k,z,root,8)});
const unit=F((x,y,z,w,h,d)=>{bx(w,h,d,trim,x,y-.03,z);bx(w*.7,.08,d*.7,dkg,x,y+h-.03,z)});
const ladder=F((x,y0,y1,z,ax)=>{for(const d of[-.25,.25])bar(ax?[x+d,y0,z]:[x,y0,z+d],ax?[x+d,y1,z]:[x,y1,z+d],.035,wire,root,4);for(let y=y0+.3;y<y1;y+=.45)ax?bx(.5,.05,.05,wire,x,y,z):bx(.05,.05,.5,wire,x,y,z)});
const seams=F((xs,rows,o)=>SD.forEach(sd=>{xs.forEach(x=>patch(x-.03,x+.03,H.draft+.6,q=>dk(q)-.05,seam,sd,o));rows.forEach(t=>patch(H.xs(9)+.6,H.xb(H.draft)-3,q=>lerp(H.draft+.6,dk(q),t),q=>lerp(H.draft+.6,dk(q),t)+.05,seam,sd,o,36))}));
const raft=F((x,y,z,m)=>{tube(.32,.32,1.25,m,x-.62,y+.42,z,root,8);for(const d of[-.38,.38]){bx(.09,.68,.68,trim,x+d,y+.08,z);bx(.09,.2,.8,dkg,x+d,y-.03,z)}});
// Russian Navy: blue-grey sides and houses, red-brown weather decks, black boot-top and funnel caps
const hullM=paint(0x5a6b78),sup=paint(0x657783),deck=paint(0x4c2e27),fd=paint(0x3f4648),low=paint(0x552824),trim=paint(0x505f69),dkg=paint(0x3f474c),lid=paint(0x59666c),can=paint(0x7b8b95),
 white=M(0xc9cbc8),blk0=M(0x1f2123),wire=M(0x7b878f),seam=M(0x51606a),gl=mats.glass,arr=M(0x3d484f),dome=M(0xa9b0b1,{flatShading:false}),steel=mats.steel,bul=paint(0x5a6b78,{side:T.DoubleSide}),net=M(0x4a555b,{side:T.DoubleSide});
let tn=0,rn=0;
// fittings on the bevelled corners of a block; f 1 front, -1 rear
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const face=F((q,w,h)=>{bx(.3,h+.6,w+.6,trim,.02,-h/2-.3,0,q);bx(.3,h,w,arr,.12,-h/2,0,q);for(let i=-2;i<=2;i++)bx(.3,h,.06,trim,.15,-h/2,i*w/5,q);for(let i=1;i<5;i++)bx(.3,.06,w,trim,.15,-h/2+i*h/5,0,q)});
const cornerGlass=F((b,y,h)=>SD.forEach(s=>{const q=wallAt(b,1,s,y+h/2),w=b.ch*1.31;bx(.16,h,w,gl,0,-h/2,0,q);const n=Math.round(w/1);for(let i=0;i<=n;i++)bx(.24,h+.1,.12,trim,0,-h/2-.05,-w/2+w*i/n,q);[-h/2-.1,h/2].forEach(e=>bx(.28,.1,w+.12,trim,0,e,0,q))}));
const wing=F((x,y,z0,z1,s,w)=>{const c=(z0+z1)/2,d=z1-z0;bx(w,.18,d,sup,x,y,s*c);bx(w,1.05,.1,sup,x,y+.15,s*(z1-.05));SD.forEach(k=>bx(.1,1.05,d,sup,x+k*(w/2-.05),y+.15,s*c));SD.forEach(k=>bar([x+k*w*.35,y+.05,s*(z1-.4)],[x+k*w*.35,y-1.5,s*(z0-.1)],.08,sup));cy(.15,.19,1,dkg,x+w*.25,y+.12,s*(z1-.55),root,6);bx(.42,.38,.42,trim,x+w*.25,y+1.1,s*(z1-.55))});
const yard=F((x,y,L,dy)=>SD.forEach(s=>{bar([x,y,s*.3],[x,y+dy,s*L],.09,trim);[.42,.7,.98].forEach((k,i)=>{cy(.045,.045,1.1+.25*i,dkg,x,y+dy*k-.02,s*L*k,root,5);bx(.24,.32,.24,trim,x,y+dy*k-.36,s*L*k)})}));
// pipes, lamps, hose boxes and junction boxes along a wall
const dress=F((b,u0,u1,y,H1)=>['S','P'].forEach(f=>range(u0,u1,1.25,x=>{const u=x+(R()-.5)*.6,k=R();if((b.used||[]).some(q=>q[0]==f&&u>q[1]-.5&&u<q[2]+.4&&q[3]<y+H1&&q[4]>y)||R()<.2)return;if(k<.3){hang(b,f,u,y+.7,.5,.65,trim,.3);hang(b,f,u,y+.8,.36,.44,dkg,.36)}else if(k<.62){hang(b,f,u,y+.1,.08,H1,trim,.2);hang(b,f,u+.16,y+.1,.05,H1*.8,seam,.18);hang(b,f,u+.08,y+H1*.55,.4,.1,trim,.26)}else if(k<.85){hang(b,f,u,y+H1*.8,.22,.16,white,.36);hang(b,f,u,y+H1*.8+.16,.34,.06,dkg,.44)}else{hang(b,f,u,y+.35,.8,.3,trim,.4);hang(b,f,u,y+.65,.9,.05,dkg,.46)}})));
const locker=F((x,y,z,w=1.4)=>{bx(w,.6,.55,trim,x,y-.03,z);bx(w+.08,.07,.63,sup,x,y+.55,z);bx(.1,.12,.66,dkg,x,y+.35,z)});
const reel=F((x,y,z)=>{for(const d of[-.4,.4])bx(.62,.72,.06,trim,x,y-.03,z+d);const o=cy(.26,.26,.8,dkg,x,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+.4});
const radome=F((x,y,z,r,h)=>{cy(r*.72,r*.86,h,sup,x,y-.05,z,root,18);cy(r*.92,r*.8,.22,trim,x,y+h-.1,z,root,18);ball(r,dome,x,y+h+r*.72,z)});
const decoy=F((x,y,z,ry)=>{const q=group(x,y,z);q.rotation.y=ry;bx(1.5,.35,1.7,trim,0,-.03,0,q);for(let i=0;i<4;i++)for(let j=0;j<4;j++)cy(.12,.12,1.2,dkg,-.5+i*.36,.24,-.55+j*.36,q,8).rotation.z=-.45});
const bars=F((x,y,z,L,ry)=>{cy(.2,.3,.6,dkg,x,y-.05,z,root,10);const r=N(group(x,y+.52,z),'radar_'+(++rn));r.rotation.y=ry;bx(.45,.3,.5,trim,0,-.02,0,r);bx(.24,.3,L,white,0,.26,0,r)});
// back-to-back planar search radar
const search3d=F((x,y,z,k,ry)=>{cy(.45,.6,.7,dkg,x,y-.05,z,root,14);const r=N(group(x,y+.62,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);cy(.4,.45,.5,trim,0,-.02,0,r,14);bx(1,.2,2.4,trim,0,.42,0,r);[1,-1].forEach(d=>{const q=group(d*.5,.5,0,r);q.rotation.z=d*.2;bx(.16,2.9,4,arr,0,0,0,q);[0,2.8].forEach(h=>bx(.24,.14,4.16,trim,0,h,0,q));SD.forEach(s=>bx(.24,2.9,.14,trim,0,0,s*2.02,q));for(let i=1;i<9;i++)bx(.22,.05,3.95,trim,0,i*.32,0,q)});bar([-.35,1.8,-1.4],[.35,1.8,-1.4],.06,trim,r);bar([-.35,1.8,1.4],[.35,1.8,1.4],.06,trim,r)});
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
  patch(-30,26,1.6,1.85,low,sd,.9,10);
  const [px,py,pz,pr,sx]=o.prop;bar([px,py,sd*pz],[sx,py+.7,sd*pz*.92],.3,steel);[1,-1].forEach(d=>bar([px+2.6,py+.05,sd*pz],[px+3,py+2.6,sd*pz+d*1.1],.2,low));
  const g=N(group(px,py,sd*pz),'propeller_'+(sd>0?1:2));fuse(()=>{tube(.5,.34,1.3,mats.brass,-.9,0,0,g);for(let i=0;i<5;i++){const q=group(0,0,0,g);q.rotation.x=i*PI*2/5;bx(.16,pr-.3,pr*.42,mats.brass,0,.25,0,q).rotation.y=.5}},g);
  bx(2.6,wl*.6,.42,low,px-4,.7,sd*pz);
  // mooring gear along the deck edge, capstan and chain, breakwater, edge rails
  fuse(()=>{for(const x of o.bol){const z=sd*Math.max(.7,zAt(x,dk(x))-1.05);bx(1.7,.12,.6,dkg,x+.45,dk(x)-.04,z);for(const d of[0,.9]){cy(.2,.24,.66,steel,x+d,dk(x)-.05,z,root,8);cy(.27,.27,.08,steel,x+d,dk(x)+.58,z,root,8)}const e=x+2.6;bx(.8,.3,.36,steel,e,dk(e)-.05,sd*Math.max(.5,zAt(e,dk(e))-.32))}});
  fuse(()=>{const x=o.cap,y=dk(x);bx(1.9,.3,1.8,dkg,x,y-.05,sd*1.7);cy(.6,.7,.9,trim,x,y+.1,sd*1.7,root,12);cy(.86,.86,.2,steel,x,y+.95,sd*1.7,root,12);bx(1.6,.9,.8,trim,x-2,y-.05,sd*1.7);
   for(let i=0;i<13;i++){const u=x+.9+i*.62;bx(.5,.16,i%2?.34:.16,dkg,u,dk(u)-.03,sd*(1.7-i*.03))}{const u=x+9;cy(.42,.55,.35,dkg,u,dk(u)-.05,sd*1.3,root,10)}});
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
const clutter=(x0,x1,z0,z1,y,n,keep=[])=>fuse(()=>{const Y=fy(y),K2=keep.map(k=>k.slice());for(let i=0,t=0;i<n&&t<n*14;t++){const x=lerp(x0,x1,R1());let z=lerp(z0,z1,R1());if(typeof y=='function'){const e=zAt(x,Y(x))-1.6;z=Math.max(-e,Math.min(e,z))}if(K2.some(k=>Math.hypot(k[0]-x,k[1]-z)<k[2]+.9))continue;K2.push([x,z,.8]);const k=R1(),h=Y(x);i++;
 if(k<.22)vent(x,h,z,.8+R1()*.6);else if(k<.42)locker(x,h,z,.9+R1()*.8);else if(k<.6)hatch(x,h,z,.9+R1()*.4);else if(k<.7)reel(x,h,z);else if(k<.86)box2(x,h,z,.7+R1()*.9,.6+R1()*.7,.6+R1()*.6);else{cy(.16,.2,.7,trim,x,h-.05,z,root,8);cy(.12,.12,.5,dkg,x+.5,h-.05,z,root,8);bx(.9,.06,.06,trim,x+.2,h+.3,z)}}});
// round launcher covers: the rotary long-range missile drum (r about 1.9) and the small short-range one
const drum=F((x,y,z,r,a)=>{const n=20;cy(r,r+.1,.28,dkg,x,y-.06,z,root,n);cy(r-.16,r-.12,.34,lid,x,y,z,root,n);const q=group(x,y+.33,z);q.rotation.y=a;cy(r*.32,r*.34,.12,trim,r*.48,-.02,0,q,14);bx(r*.5,.13,.14,dkg,r*.5,.02,0,q);bx(r*.16,.16,r*.55,steel,r*.1,0,0,q);cy(r*.14,r*.14,.1,dkg,-r*.45,0,0,q,10);if(r>1.4)for(let i=0;i<12;i++){const b=i*PI/6;bx(.12,.08,.12,steel,Math.cos(b)*(r-.32),-.02,Math.sin(b)*(r-.32),q)}});
// ---- guns
// AK-130 twin 130 mm mount, true size
const ak130=(x,y,ry)=>{const n=++tn;fuse(()=>{cy(3,3.15,.55,dkg,x,y-.15,0,root,24);cy(2.75,2.75,.2,trim,x,y+.35,0,root,24)});const t=N(group(x,y+.5,0),'turret_'+n);t.userData.part='T';t.rotation.y=ry;
 const O=(a,b,w,c,d)=>[[a,-w+c],[a+c,-w],[b-d,-w],[b,-w+c*1.2],[b,w-c*1.2],[b-d,w],[a+c,w],[a,w-c]];
 fuse(()=>{frustum(O(-3.5,2.7,2.45,.7,1.6),O(-3.6,3,2.6,.7,1.7),0,1,sup,t);frustum(O(-3.6,3,2.6,.7,1.7),O(-3.3,1.9,2.25,.7,1.5),1,2.7,sup,t);frustum(O(-3.3,1.9,2.25,.7,1.5),O(-2.9,.9,1.7,.6,1.1),2.7,3.15,sup,t);
  SD.forEach(s=>{bx(1.3,1.9,.8,dkg,1.9,.75,s*.85,t);bx(.9,.5,.8,trim,-.1,3,s*1.1,t);bx(.1,.28,.6,gl,.36,3.12,s*1.1,t);bx(.95,1.75,.12,trim,-1.6,.35,s*2.55,t);bx(.75,1.5,.14,sup,-1.6,.45,s*2.57,t);for(let i=0;i<5;i++)bx(.45,.06,.1,wire,-2.7,.4+i*.45,s*2.5,t);bx(1.1,.6,.12,dkg,.2,1.5,s*2.46,t);cy(.18,.2,.4,trim,-2.3,3.1,s*.9,t,8)});
  bx(.12,1.6,1.5,trim,-3.58,.4,0,t);bx(.14,1.35,.8,dkg,-3.62,.5,0,t);bx(1.2,.12,1,trim,-1.7,3.12,0,t)},t);
 bx(1.5,.07,1.3,tm,-1.7,3.22,0,t);
 const b=N(group(1.9,1.72,0,t),'barrel_'+n);b.userData.part='GN';fuse(()=>SD.forEach(s=>{const z=s*.85;bx(1.3,.86,.66,dkg,.2,-.43,z,b);tube(.36,.31,1.5,trim,.8,0,z,b,14);tube(.24,.2,2.3,trim,2.2,0,z,b,14);tube(.15,.13,3,dkg,4.4,0,z,b,12);tube(.19,.19,.42,dkg,7,0,z,b,12)}),b)};
// AK-630 six-barrel 30 mm mount: round shield, barrel cluster in a sleeve
const ak630=(x,y,z,ry)=>{const n=++tn;cy(1.15,1.25,.45,trim,x,y-.05,z,root,16);const t=N(group(x,y+.38,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{cy(.9,1.02,1.25,sup,0,-.02,0,t,16);const d=ball(.9,sup,0,1.2,0,t,.62);SD.forEach(s=>{bx(.9,.95,.35,sup,.1,.25,s*.82,t);bx(.4,.3,.12,dkg,-.3,.5,s*1.02,t)});bx(.5,.3,.5,dkg,-.35,1.6,0,t)},t);
 const b=N(group(.5,.95,0,t),'barrel_'+n);b.rotation.z=.08;fuse(()=>{bx(.8,.62,.6,trim,.1,-.31,0,b);tube(.23,.21,1.5,dkg,.4,0,0,b,12);tube(.17,.17,.5,blk0,1.85,0,0,b,10);tube(.22,.22,.1,dkg,2.15,0,0,b,12)},b)};
// Kashtan: two rotary guns and eight missile tubes on one turret
const kashtan=(x,y,z,ry)=>{const n=++tn;fuse(()=>{cy(1.45,1.6,.6,trim,x,y-.05,z,root,18);cy(1.15,1.2,.3,dkg,x,y+.5,z,root,18)});const t=N(group(x,y+.75,z),'turret_'+n);t.rotation.y=ry;fuse(()=>{frustum([[-1.2,-.8],[1,-.8],[1,.8],[-1.2,.8]],[[-.9,-.65],[.6,-.65],[.6,.65],[-.9,.65]],0,2.1,sup,t);cy(.5,.6,.35,trim,-.2,2.05,0,t,12);tube(.62,.5,.5,dome,.05,2.85,0,t,16);bx(.7,.9,.9,sup,-.35,2.4,0,t);bx(.5,.45,.45,dkg,.5,1.35,0,t)},t);
 const b=N(group(0,1.35,0,t),'barrel_'+n);b.rotation.z=.08;fuse(()=>SD.forEach(s=>{bx(.5,.4,1.1,trim,0,-.2,s*1,b);bx(1.7,.75,.62,sup,.1,-.5,s*1.45,b);tube(.24,.22,1.5,dkg,.9,-.12,s*1.45,b,10);tube(.18,.18,.4,blk0,2.35,-.12,s*1.45,b,10);for(let i=0;i<2;i++)for(let j=0;j<2;j++){tube(.17,.17,2.5,can,-1,.52+i*.38,s*(1.25+j*.4),b,8);tube(.13,.13,.04,blk0,1.49,.52+i*.38,s*(1.25+j*.4),b,8)}}),b)};
// RBU-6000: horseshoe of twelve rocket tubes
const rbu=(x,y,z,ry)=>{fuse(()=>{cy(.75,.95,.75,trim,x,y-.05,z,root,14);const t=group(x,y+.65,z);t.rotation.y=ry;SD.forEach(s=>bx(.7,1.1,.18,sup,-.1,0,s*.5,t));const b=group(0,1,0,t);b.rotation.z=.3;for(let i=0;i<12;i++){const a=-PI*.72+i/11*PI*1.44+PI/2,cz=Math.cos(a)*.78,cz2=Math.sin(a)*.78;tube(.15,.15,1.8,sup,-.8,cz2,cz,b,8);tube(.115,.115,.03,blk0,.99,cz2,cz,b,8)}[-.55,.5].forEach(u=>{const o=cy(.66,.66,.12,trim,u,-.06,0,b,14);o.rotation.z=PI/2;o.position.y=0})},root)};
// RBU-12000: ten tubes in two rows
const udav=(x,y,z)=>fuse(()=>{cy(1.25,1.45,.9,trim,x,y-.05,z,root,16);const t=group(x,y+.8,z);bx(1.5,.3,2.6,trim,0,0,0,t);SD.forEach(s=>bx(1.1,1.5,.25,sup,-.1,.2,s*1.3,t));const b=group(0,1.25,0,t);b.rotation.z=.28;for(let j=0;j<2;j++)for(let i=0;i<5;i++){tube(.21,.21,2.5,sup,-1.1,-.24+j*.48,(i-2)*.46,b,10);tube(.17,.17,.03,blk0,1.39,-.24+j*.48,(i-2)*.46,b,10)}[-.7,.6].forEach(u=>bx(.14,1.06,2.42,trim,u,-.53,0,b))},root);
// ---- radars and directors
// Top Pair: big curved mesh reflector backed by a second, tilted one
const topPair=(x,y,z,k,ry)=>{cy(.9*k,1.15*k,1*k,dkg,x,y-.05,z,root,16);const r=N(group(x,y+.9*k,z),'radar_'+(++rn));r.rotation.y=ry;r.scale.set(k,k,k);fuse(()=>{cy(.8,.85,.6,trim,0,-.02,0,r,16);bx(2.4,.35,2.6,trim,0,.5,0,r);
 const refl=(d,W,B,Tp,cv,tilt)=>{const q=group(d*.75,.7,0,r);if(d<0)q.rotation.y=PI;const q2=group(0,0,0,q);q2.rotation.z=-tilt;const n=12,X=z=>cv*z*z,top=z=>Tp-1.3*Math.pow(Math.abs(z)/W,4),bot=z=>B+.9*Math.pow(Math.abs(z)/W,4),o=[];
  for(let i=0;i<n;i++){const a=lerp(-W,W,i/n),b=lerp(-W,W,(i+1)/n);quad(o,[X(a),bot(a),a],[X(a),top(a),a],[X(b),top(b),b],[X(b),bot(b),b]);
   [0,.2,.4,.6,.8,1].forEach(f=>bar([X(a)+.05,lerp(bot(a),top(a),f),a],[X(b)+.05,lerp(bot(b),top(b),f),b],f%1?.035:.09,trim,q2,4))}
  mesh(o,net,q2);for(let i=0;i<=n;i++){const a=lerp(-W,W,i/n);bar([X(a)-.03,bot(a),a],[X(a)-.03,top(a),a],i%n?.045:.1,trim,q2,4)}
  // feed horn on its arms
  const m=(B+Tp)/2;bx(.3,.35,1.6,dkg,2.7,m-1.6,0,q2);SD.forEach(s=>{bar([2.7,m-1.45,s*.7],[X(W*.5),bot(W*.5)+.2,s*W*.5],.06,trim,q2,4)});bar([0,B+.1,0],[2.7,m-1.45,0],.08,trim,q2,4)};
 refl(1,4.6,0,4.7,.045,.12);refl(-1,4,.1,4.1,.05,.3);SD.forEach(s=>{bar([-.7,.7,s*1.6],[.7,3,s*1.6],.07,trim,r,4);bar([.7,.7,s*1.6],[-.7,3,s*1.6],.07,trim,r,4)})},r)};
// Top Dome guidance radar: large dome lying on a turntable, small domes round it; faces ry
const topDome=(x,y,z,ry,k=1)=>{fuse(()=>{cy(1.7*k,2*k,1*k,sup,x,y-.05,z,root,20);cy(1.9*k,1.8*k,.25*k,trim,x,y+.9*k,z,root,20)});const g=N(group(x,y+1.1*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(2.4,.5,3,trim,-.2,0,0,g);SD.forEach(s=>bx(1.5,1.9,.35,sup,-.3,.4,s*1.75,g));tube(1.9,2,1.3,sup,-.9,2.1,0,g,20);bx(1.3,2.2,2.6,sup,-1.4,1,0,g);const d=ball(1.95,dome,.4,2.1,0,g);d.scale.x=.82;ball(.52,dome,.75,.75,1.25,g);ball(.52,dome,.75,.75,-1.25,g);ball(.4,dome,.6,4.05,0,g);bx(.9,.4,.6,sup,-.1,3.85,0,g);SD.forEach(s=>tube(.32,.36,.7,dome,.2,3.5,s*1.75,g,10))},g)};
// Tomb Stone style planar guidance radar: tall slab under a rounded cover; faces ry
const slab=(x,y,z,ry,k=1)=>{cy(1.6*k,1.8*k,.8*k,trim,x,y-.05,z,root,18);const g=N(group(x,y+.7*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{cy(1.3,1.45,.5,dkg,0,-.02,0,g,16);frustum([[-1.3,-1.6],[.7,-1.6],[1.1,-1.2],[1.1,1.2],[.7,1.6],[-1.3,1.6]],[[-1.1,-1.4],[-.2,-1.4],[.2,-1.1],[.2,1.1],[-.2,1.4],[-1.1,1.4]],.4,4.1,sup,g);const q=group(1.13,.7,0,g);q.rotation.z=.24;bx(.16,3,2.2,dome,-.04,0,0,q);bx(.2,.1,2.3,trim,0,3,0,q);bx(.2,.1,2.3,trim,0,-.05,0,q)},g)};
// dish or drum directors: gunfire control (Kite Screech) and close-in (Bass Tilt, Cross Sword)
const dish=(x,y,z,ry,k=1)=>{cy(.5*k,.68*k,1*k,sup,x,y-.05,z,root,14);const g=N(group(x,y+1.6*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.9,.28,1.7,trim,-.1,-.75,0,g);SD.forEach(s=>bx(.6,1.3,.2,trim,-.1,-.6,s*.88,g));bx(1,1.1,1.2,sup,-.35,-.5,0,g);tube(.55,1,.45,sup,.1,.05,0,g,18);tube(1,1,.08,dome,.52,.05,0,g,18);tube(.1,.06,.7,dkg,.55,.05,0,g,6);bx(.5,.4,.45,dkg,-.3,.65,.2,g)},g)};
const tilt=(x,y,z,ry,k=1)=>{cy(.45*k,.6*k,.9*k,sup,x,y-.05,z,root,12);const g=N(group(x,y+1.4*k,z),'radar_'+(++rn));g.rotation.y=ry;g.scale.set(k,k,k);fuse(()=>{bx(.8,.22,1.2,trim,-.1,-.62,0,g);tube(.62,.68,.9,sup,-.55,0,0,g,16);const b=ball(.63,dome,.35,0,0,g);b.scale.x=.5;SD.forEach(s=>bx(.45,.9,.14,trim,-.1,-.5,s*.7,g));tube(.2,.2,.7,dome,-.2,.75,0,g,10)},g)};
// Osa twin launcher, retracted under its lid
const osa=F((x,y,z)=>{cy(1.75,1.85,.7,sup,x,y-.05,z,root,20);cy(1.55,1.65,.16,trim,x,y+.62,z,root,20);bx(2.7,.1,.1,dkg,x,y+.76,z);for(let i=0;i<8;i++){const a=i*PI/4+.2;bx(.2,.7,.2,trim,x+Math.cos(a)*1.8,y-.03,z+Math.sin(a)*1.8)}});
// row of bell-shaped emission sensors on a mast flank
const bells=F((x,y,z,n,p,s,r=.42)=>{bx(n*p+.3,.16,1.2,trim,x,y,z-s*.3);for(let i=0;i<n;i++){const u=x+(i-(n-1)/2)*p;cy(r*.8,r,.5,sup,u,y+.12,z,root,10);ball(r,dome,u,y+.72,z)}for(let i=0;i<n;i+=2)bar([x+(i-(n-1)/2)*p,y,z],[x+(i-(n-1)/2)*p,y-1.1,z-s*.75],.07,trim)});
const whip=(x,y,z,h,a=0,b=0)=>{cy(.2,.26,.6,trim,x,y-.05,z,root,8);bar([x,y+.4,z],[x+a,y+h,z+b],.05,dkg)};
const light=F((x,y,z,s=1)=>{cy(.12,.16,.9,trim,x,y-.05,z,root,8);const o=cy(.34,.34,.5,trim,x+.1,0,z,root,12);o.rotation.x=PI/2;o.position.y=y+1.1;const g=cy(.28,.28,.04,gl,x+.1,0,z+s*.27,root,12);g.rotation.x=PI/2;g.position.y=y+1.1});
// lattice mast: four legs, braced faces, one mesh
const lattice=F((x,y0,y1,a,b,n,r=.13)=>{const C=[[1,1],[1,-1],[-1,-1],[-1,1]],at=(k,f)=>[x+C[k%4][0]*lerp(a,b,f),lerp(y0,y1,f),C[k%4][1]*lerp(a,b,f)];for(let k=0;k<4;k++){bar(at(k,0),at(k,1),r*1.5,sup);for(let i=0;i<n;i++){bar(at(k,(i+1)/n),at(k+1,(i+1)/n),r*.8,sup);bar(at(k+(i%2),i/n),at(k+1-(i%2),(i+1)/n),r*.7,sup)}}});
// covered ship's boat on chocks under its davits; s = side
const boat=(x,y,z,s,L=9)=>{fuse(()=>{const g=group(x,y+.75,z),k=L/9;loft([[-4.4*k,.35,1.35,1],[-3*k,.05,1.4,1.35],[1.6*k,0,1.45,1.35],[3.4*k,.25,1.6,.9],[4.5*k,.8,1.75,.12]],can,g,.3);loft([[-2.9*k,1.35,2.1,.95],[.9*k,1.35,2.25,1],[1.9*k,1.4,1.75,.8]],dome,g,.3);bx(2.6*k,.32,2.04,gl,-.7*k,1.72,0,g);bx(1.1*k,.1,1.6,dkg,-3.6*k,1.38,0,g);SD.forEach(q=>bx(7.6*k,.12,.1,dkg,-.6*k,1.25,q*1.36,g));
  [-2.4,2].forEach(u=>{bx(.35,.9,2.2,trim,x+u*k,y-.05,z);const i=z-s*2,o=z+s*.2;bar([x+u*k,y-.05,i],[x+u*k,y+3.6,i],.17,trim,root,6);bar([x+u*k,y+3.6,i],[x+u*k,y+4.1,o],.15,trim,root,6);bar([x+u*k,y+4.1,o],[x+u*k,y+2.4,o],.03,dkg);bx(.3,.35,.3,dkg,x+u*k,y+3.8,o)})},root)};
const crane=(x,y,z,ry,L)=>fuse(()=>{cy(.75,.95,1.9,sup,x,y-.05,z,root,14);const g=group(x,y+1.8,z);g.rotation.y=ry;cy(.85,.85,.35,dkg,0,0,0,g,14);bx(1.9,1.5,1.7,sup,-.3,.3,0,g);bx(.08,.7,1.2,gl,.68,.85,0,g);SD.forEach(s=>{bar([.4,.8,s*.45],[L,1.1,s*.16],.13,sup,g,4);bar([.4,1.6,s*.4],[L*.7,1.6,s*.16],.08,sup,g,4)});for(let i=1;i<9;i++){const u=lerp(.6,L*.94,i/9);bar([u,.85+u*.02,.4-u/L*.25],[u+L/11,.85+u*.02,-.4+u/L*.25],.05,sup,g,4);bar([u,.9,0],[Math.min(u+L/18,L*.7),1.6,0],.05,sup,g,4)}bx(.6,.6,.5,dkg,L,.75,0,g)},root);
// Ka-27: coaxial rotors, short boom, twin fins, four wheels
const ka27=(x,y,z,ry)=>{const h=N(group(x,y,z),'aircraft_1');h.rotation.y=ry;const hb=paint(0x9aa6ac),hs=paint(0x5f6e78);fuse(()=>{
 loft([[-4.2,1.75,2.75,.5],[-3,1.15,2.95,.9],[-1.6,.72,3,1.12],[2.1,.7,3,1.15],[3.2,.8,2.65,1.05],[4.1,.95,1.95,.8],[4.6,1.1,1.55,.4]],hb,h,.3);loft([[-1.8,.68,1.15,1.14],[2.1,.66,1.15,1.18],[3.2,.77,1.15,1.07]],hs,h,.2);loft([[-6.9,2,2.45,.22],[-4.1,1.8,2.7,.48]],hb,h,.3);loft([[-2.6,2.9,3.5,.55],[-1.2,2.95,4,.95],[1,2.95,4,.95],[2.2,2.95,3.5,.7]],hb,h,.3);
 {const c=cy(.62,.66,.35,hs,3.05,.5,0,h,14)}bx(.06,1,1.75,gl,3.42,1.75,0,h).rotation.z=.62;
 SD.forEach(s=>{tube(.27,.27,.08,blk0,2.12,3.3,s*.42,h,10);tube(.2,.24,.5,dkg,-2.6,3.2,s*.85,h,10);bx(1,.8,.07,gl,2.3,1.75,s*1.13,h);bx(1.5,1.45,.07,hs,.2,1.1,s*1.15,h);bx(.6,.5,.08,gl,.2,1.85,s*1.16,h);bx(.6,.5,.08,gl,-1.2,1.85,s*1.12,h);
  bx(1.3,1.7,.1,hb,-6.9,1.7,s*1.75,h);bx(.4,1.75,.12,hs,-7.4,1.68,s*1.76,h);
  bar([1.9,1,s*1.05],[1.9,.35,s*1.35],.08,dkg,h);bar([-1.7,1.2,s*1],[-1.9,.4,s*1.75],.08,dkg,h);[[1.9,1.35,.25],[-1.9,1.78,.36]].forEach(([u,w,r])=>{const o=cy(r,r,.24,blk0,u,0,s*w,h,12);o.rotation.x=PI/2;o.position.y=r})});
 bx(1.1,.1,3.5,hb,-6.8,2.35,0,h)},h);
 const r=N(group(0,3.95,0,h),'rotor_1');r.rotation.y=.35;fuse(()=>{cy(.16,.2,2,dkg,0,-.05,0,r,10);[[.45,0],[1.7,.55]].forEach(([u,a])=>{cy(.38,.38,.22,dkg,0,u,0,r,12);for(let i=0;i<3;i++){const q=group(0,u+.1,0,r);q.rotation.y=a+i*PI*2/3;q.rotation.z=-.012;bx(.9,.12,.18,dkg,.75,-.05,0,q);bx(6.9,.06,.46,blk0,4.5,-.03,0,q)}})},r)};
// flight deck with folding nets and markings
const fdeck=(x0,x1,cx,cr,y0,ry)=>{const FY=y0+.14,w0=zAt(x0+.3,y0),w1=zAt(x1,y0),e=x1-x0;fuse(()=>{SD.forEach(s=>range(x0+1.7,x1-2,2.45,x=>{const e=zAt(x,y0),o=bx(2.3,.06,1.1,dkg,x,y0-.2,s*(e+.42));o.rotation.x=-s*.2;for(const u of[-1.15,1.15])bar([x+u,y0-.35,s*(zAt(x+u,y0)-.1)],[x+u,y0+.04,s*(e+1)],.05,wire,root,4);bar([x-1.2,y0+.04,s*(e+1)],[x+1.2,y0+.04,s*(e+1)],.05,wire,root,4)}));range(-w0+1,w0-1,2.4,z=>{const o=bx(1.1,.06,2.2,dkg,x0-.42,y0-.2,z);o.rotation.z=-.2;bar([x0-.95,y0-.02,z-1.1],[x0-.95,y0-.02,z+1.1],.05,wire,root,4)})});
 plate([[x0+.2,-w0+.3],[x1,-w1+.3],[x1,w1-.3],[x0+.2,w0-.3]],y0-.02,FY,fd,root,0);ring(cr-.42,cr,tm,cx,FY+.13,0,root,48);ring(cr*.62,cr*.62+.34,white,cx,FY+.12,0,root,48);
 fuse(()=>{const z=Math.min(w0,w1)-1;SD.forEach(s=>{bx(e-1.4,.1,.2,white,(x0+x1)/2,FY-.02,s*z);for(let x=x0+1.8;x<x1-1;x+=3.6)cy(.12,.15,.18,trim,x,FY-.04,s*(z+.42),root,8);bx(e*.34,.1,.18,white,x1-e*.22,FY-.02,s*z*.6).rotation.y=s*.3});bx(e-1.4,.1,.18,white,(x0+x1)/2,FY-.02,0);for(const x of[x0+1.5,cx+cr+.7])bx(.22,.1,z*2,white,x,FY-.02,0);range(x0+3.2,x1-1,4.6,x=>bx(.06,.05,w0*2-1.2,dkg,x,FY-.01,0));range(x0+4.4,x1-2.2,2.3,x=>{for(let z=-3;z<=3;z++)bx(.26,.05,.26,steel,x,FY-.01,z*w0*.27+.3)});[[.7,3,3.4,1.1],[.35,-2.6,2.4,1.8],[.55,3,2.6,.9]].forEach(q=>bx(q[2],.03,q[3],grime,x0+e*q[0],FY+.01,q[1]))});return FY};
// a block's walls dressed: scuttles, doors, belt line, vertical seams
const walls=(b,x0,x1,o={})=>{const h=b.y1-b.y0;['S','P'].forEach(f=>{const s=f=='S'?1:-1;fuse(()=>{if(o.ports)o.ports.forEach(y=>row(b,f,x0+1,x1-1,Math.round((x1-x0)/(o.st||2.6)),b.y0+y,.42,.42,gl,.14));(o.doors||[]).forEach(x=>door(b,f,x,b.y0+.12));(o.louv||[]).forEach(q=>louv(b,f,...q));
 range(x0+.6,x1-.6,2.9,x=>bar([x,b.y0+.1,s*(b.Z(b.y0+.1)+.02)],[x,b.y1-.1,s*(b.Z(b.y1-.1)+.02)],.045,seam));if(o.belt)bar([x0+.4,b.y0+o.belt,s*(b.Z(b.y0+o.belt)+.02)],[x1-.4,b.y0+o.belt,s*(b.Z(b.y0+o.belt)+.02)],.07,trim)});rail([[x1-.3,b.y1+.05,s*(b.w-b.c-.2)],[x0+.3,b.y1+.05,s*(b.w-b.c-.2)]],1,wire,1.9,.04)});if(o.dress!==0)dress(b,x0+1.4,x1-1.4,b.y0+.15,Math.min(h-.6,2.6))};
const WL=9.1,DY=16.6,QD=13.9,SB=.112,H={draft:WL,brk:SB,xs:y=>-125.4+Math.max(0,WL-y)*1.5,xb:y=>y>WL?114.6+(y-WL)*.8:114.6-(WL-y)*.6,yd:s=>s<SB?QD:DY+(s>.6?5.6*Math.pow((s-.6)/.4,1.9):0),
 bw:s=>12.7*(s<.5?lerp(.78,1,Math.sin(s/.5*PI/2)):1-Math.pow((s-.5)/.5,2)),bd:s=>14*(s<.45?lerp(.82,1,Math.sin(s/.45*PI/2)):1-Math.pow((s-.45)/.55,2.7)),yk:s=>s<.28?5.4*Math.pow((.28-s)/.28,1.4):0};

hull({num:'090',nx:80,ny:12.6,nh:3.5,bul:1.3,bs:.9,bulb:[106,2.8,2.7],tb:.62,team:[[-124.8,-98.8],[-96.8,110]],ports:[[-94,82,3.2,3],[-92,72,3.2,5.2],[-120,-101,3.6,2.8]],moor:[[106,108.8],[111,113.4],[-124.4,-122],[-119.6,-117]],anc:109,seam:8,st:9,prop:[-104,3.2,6,2.9,-62],
 bol:[108,98,84,58,40,16,-8,-32,-56,-78,-104,-121],cap:101.5,brk:93,rail:[[-96,109]],fz:[40,108]});
// ---- forecastle
udav(96.4,dk(96.4),0);
fuse(()=>{bx(1.8,.34,1.3,trim,110.4,dk(110.4)-.05,0);hatch(107.6,dk(107.6),0,1.2);SD.forEach(s=>{hatch(98.6,dk(98.6),s*4.6,1.3);vent(95.4,dk(95.4),s*5.4,1.3);reel(93.8,dk(93.8),s*3.2);vent(104,dk(104),s*4.4,1.2);locker(90,dk(90),s*5.6,1.6);hatch(86.6,dk(86.6),s*5.4,1.2)})});
clutter(90.4,100,-8,8,x=>dk(x),12,[[96.4,0,2.4],[93,0,3],[101.5,1.7,2],[101.5,-1.7,2],[88.6,0,3]]);
// two short-range launcher groups, then twelve rotary drums of the long-range missile
SD.forEach(s=>[[88.4,2],[85.7,2]].forEach(([x,z],i)=>drum(x,dk(x),s*z,1.05,i*2+s)));
fuse(()=>{const x=74.4,y=dk(x);const o=bx(19.4,.2,14.2,dkg,x,y-.06,0);o.rotation.z=Math.atan((dk(82)-dk(67))/15);SD.forEach(s=>{const o=bx(19.4,.26,.2,trim,x,y-.06,s*7.1);o.rotation.z=Math.atan((dk(82)-dk(67))/15)})});
for(let i=0;i<4;i++)for(let j=-1;j<2;j++){const x=67.4+i*4.65;drum(x,dk(x)+.14,j*4.5,1.98,i*1.7+j*2.1+1)}
// twenty slanted hatches over the heavy anti-ship missiles, five rows of four
fuse(()=>{const c=52.9,sl=Math.atan((dk(62)-dk(44))/18),o=bx(23.4,.2,18.2,dkg,c,dk(c)-.06,0);o.rotation.z=sl;SD.forEach(s=>{const o=bx(23.4,.26,.2,trim,c,dk(c)-.06,s*9.1);o.rotation.z=sl})});
for(let i=0;i<5;i++)for(let j=0;j<4;j++)fuse(()=>{const x=43.9+i*4.5,z=(j-1.5)*4.45,g=group(x,dk(x)+.12,z);g.rotation.y=(j<2?1:-1)*.12;g.rotation.z=.055;bx(4,.34,3.1,trim,0,-.08,0,g);bx(3.6,.22,2.7,lid,0,.2,0,g);bx(3.4,.08,.14,dkg,0,.41,.65,g);bx(3.4,.08,.14,dkg,0,.41,-.65,g);bx(.14,.08,2.5,dkg,.9,.41,0,g);[-.95,0,.95].forEach(q=>{bx(.6,.22,.3,steel,-1.95,.2,q,g)});SD.forEach(s=>bx(.3,.16,.3,steel,1.6,.38,s*1.05,g))},root);
// ---- forward superstructure: steep, nearly flush front, stepping away aft
const A0=blk(-.5,40.4,11.4,DY-.1,19.6,sup,.2,.4,.3,3.4),A1=blk(2,34.4,10.3,19.6,22.8,sup,.3,.3,.2,2.2),AF=blk(33,39.8,7.7,19.6,26,sup,0,.2,.2,2.6),A2=blk(10.4,38,7.9,22.8,26,sup,.3,.2,.2,2.2),A3=blk(13,40.1,8.3,26,29.4,sup,.3,-.25,-.05,3),A4=blk(14,31.4,5.5,29.4,33,sup,.4,.4,.2,1.7);
[A0,A1,AF,A2,A3,A4].forEach(b=>roof(b,deck,.1,.25));
walls(A0,3,37,{ports:[1.9],doors:[7,20,33],louv:[[13,17.4,2.8,1.5],[27,17.4,2.8,1.5]]});walls(A1,4.4,32,{ports:[1.9],doors:[10,24],louv:[[17,20.5,2.6,1.4]]});walls(A2,12.6,32,{ports:[1.8],doors:[13,29]});walls(A4,15.8,29.6,{ports:[2],doors:[18]});
strip(A3,'F',-4.8,4.8,10,27.3,1.15,trim);cornerGlass(A3,27.3,1.15);SD.forEach(s=>{const f=s>0?'S':'P';strip(A3,f,22,36.8,14,27.3,1.15,trim);door(A3,f,19.6,26.1);louv(A3,f,15.6,27,2.2,1.4)});
row(AF,'F',-4.6,4.6,6,24.2,.45,.45,gl,.14);row(AF,'F',-4.6,4.6,6,21.2,.45,.45,gl,.14);row(A0,'F',-7,7,8,18.2,.45,.45,gl,.14);row(A4,'F',-3.2,3.2,5,31.2,.5,.5,gl,.14);bx(.8,.08,8,tm,38.6,29.5,0);
SD.forEach(s=>{
 wing(33.4,25.95,8,12.4,s,4.2);light(32.2,26.15,s*11.4,s);light(34.6,26.15,s*10.8,s);
 kashtan(37,19.7,s*9.6,-s*.35);
 rail([[39.7,19.7,s*7.4],[37.6,19.7,s*10.4]],1,wire,1.6,.04);rail([[40.1,29.5,s*5],[37.7,29.5,s*8.1],[13.8,29.5,s*8.1]],1,wire,1.8,.04);rail([[30.8,33.1,s*3.6],[29.6,33.1,s*5]],1,wire,1.4,.04);
 dish(29.2,33.1,s*3.2,-s*.3,1.05);tilt(8.6,22.9,s*7.4,-s*1.4,1.3);tilt(33.4,29.5,s*6.4,-s*.6,1.15);
 radome(4.8,22.9,s*5.4,1.15,.9);decoy(4.4,22.9,s*8.6,-s*1.5);whip(36.4,29.5,s*7.6,9,1,s*1.4);whip(12.8,29.5,s*6.4,8,-1,s*1.4);whip(4.2,22.9,s*8,9,-1.4,s*2);
 for(let i=0;i<6;i++)raft(14+i*1.7,22.9,s*9.2,white);boat(16.6,DY,s*12.7,s,.1+7)
});
clutter(-.2,1.4,-8,8,19.7,6);clutter(3,9.8,-8.6,8.6,22.9,13,[[4.8,5.4,2],[4.8,-5.4,2],[8.6,7.4,1.6],[8.6,-7.4,1.6],[4.4,8.6,1.8],[4.4,-8.6,1.8]]);clutter(10.8,12.6,-6,6,26.1,5);clutter(32.4,37,-5.6,5.6,29.5,6,[[34.8,0,3],[33.4,6.4,1.6],[33.4,-6.4,1.6]]);
// forward guidance radar ahead of the tower
slab(34.8,29.5,0,0,1.3);
// tower and pyramid mast
const TB=blk(13.8,27.4,4.5,33,40.6,sup,.9,1.1,.7,1.5),PM=blk(15.4,25.8,3.4,40.6,50.4,sup,3,3,1.8,1.2);roof(TB,deck,.1,.2);walls(TB,16.4,24.8,{ports:[2],doors:[17.4],dress:0});
fuse(()=>{plate(PM.o(17.6,23.6,2.2),50.3,50.65,trim,root,0);plate(PM.o(17.9,23.3,1.9),50.63,50.72,deck,root,0)});
{const pl=(b,y)=>{fuse(()=>bx(b.F(y)-b.A(y)+2,.18,b.Z(y)*2+2,trim,(b.F(y)+b.A(y))/2,y,0));SD.forEach(s=>rail([[b.F(y)+.9,y+.1,0],[b.F(y)+.9,y+.1,s*(b.Z(y)+.9)],[b.A(y)-.9,y+.1,s*(b.Z(y)+.9)],[b.A(y)-.9,y+.1,0]],1,wire,1.5,.04))};pl(TB,36.9);pl(PM,43.8);pl(PM,47.2);
 const c=20.6;SD.forEach(s=>{const f=s>0?'S':'P';bells(c,34.6,s*(TB.Z(34.6)+.8),5,1.8,s,.55);bells(c,38.7,s*(TB.Z(38.7)+.8),4,1.8,s,.55);bells(c,41.8,s*(PM.Z(41.8)+.6),3,1.6,s,.46);bells(c,45.2,s*(PM.Z(45.2)+.5),2,1.6,s,.42);
  // satellite dish housings on sponsons beside the tower
  fuse(()=>{frustum([[14.6,s*4],[19,s*4],[19,s*6.6],[14.6,s*6.6]].sort(()=>0),[[14.2,s*3.8],[19.4,s*3.8],[19.4,s*7.4],[14.2,s*7.4]],33,34.4,sup)});
  fuse(()=>{cy(1.2,1.5,.9,trim,16.8,34.3,s*5.6,root,16)});ball(1.75,dome,16.8,36.1,s*5.7);
  fuse(()=>[[18,37.3],[23,37.3],[18.6,44.2],[22.6,44.2],[20.6,47.6]].forEach(([x,y])=>{const b=y<40?TB:PM;hang(b,f,x,y,1.3,1.3,trim,.16);hang(b,f,x,y+.15,1,1,arr,.26)}));
  fuse(()=>{hang(PM,'F',s*.9,44.4,1.3,1.7,trim,.16);hang(PM,'F',s*.9,44.6,1,1.3,arr,.26);hang(TB,'F',s*2,37.4,1.8,1.8,trim,.16);hang(TB,'F',s*2,37.55,1.5,1.5,arr,.26)});
  whip(23.4,50.7,s*1.7,6,.6,s*1.2)})}
yard(20.6,49,7.6,1);yard(20.6,45,6.2,.7);bars(25.9,43.9,1.4,3,.5);bars(26.8,37,-2.2,3.4,-.3);bars(15,43.9,-1.2,2.4,.9);ladder(14.4,33.1,40.6,1.2);ladder(12.1,26.1,29.4,2);
topPair(20.6,50.7,0,1.05,-.72);
// ---- waist: low deckhouse with boats, cranes and vents
const M0=blk(-53,-.4,8.2,DY-.1,20,sup,0,0,.2);roof(M0,deck,.1,.25);walls(M0,-52.4,-1,{ports:[1.9],doors:[-5,-17,-32,-48],louv:[[-11,17.4,3,1.6],[-24,17.4,3,1.6],[-41,17.4,3,1.6]]});
SD.forEach(s=>{boat(-10,DY,s*11.4,s,10);boat(-22.6,DY,s*11.4,s,10);boat(-35.6,DY,s*11.4,s,10);for(let i=0;i<5;i++)raft(-46+i*-1.7,DY,s*11.8,white);dish(-15.4,20.1,s*5.6,-s*1.5,1)});
crane(-4.6,20,0,PI*.97,12.5);
fuse(()=>{for(let i=0;i<3;i++)SD.forEach(s=>{bx(2.6,.9,2,trim,-7.4-i*3.5,19.98,s*3.4);bx(2.2,.1,1.6,dkg,-7.4-i*3.5,20.86,s*3.4);for(let k=0;k<4;k++)bx(.1,.1,1.5,trim,-8.1-i*3.5+k*.48,20.92,s*3.4)})});
clutter(-17,-1.4,-7.4,7.4,20.1,14,[[-4.6,0,2],[-7.4,3.4,2],[-7.4,-3.4,2],[-10.9,3.4,2],[-10.9,-3.4,2],[-14.4,3.4,2],[-14.4,-3.4,2],[-10,0,1.4],[-15.4,5.6,1.4],[-15.4,-5.6,1.4]]);
// ---- combined mast and funnel
const S0=blk(-49,-18,6.4,20,24.6,sup,.6,.6,.5,2.2),S1=blk(-46.6,-19.6,5.4,24.6,34.6,sup,2.6,1.6,1.1,1.8);roof(S0,deck,.1,.2);walls(S0,-46,-21,{ports:[2.2],doors:[-24,-40],louv:[[-31,21,4,2],[-36.4,21,3.4,2]]});
fuse(()=>{plate(S1.o(-43.7,-21.5,4),34.55,34.85,trim,root,0);plate(S1.o(-43.4,-21.8,3.7),34.83,34.92,deck,root,0)});
SD.forEach(s=>{const f=s>0?'S':'P';fuse(()=>{louv(S1,f,-39.6,27.4,5.4,3.4);louv(S1,f,-32,27.4,5.4,3.4);[-42,-28,-24.4].forEach(x=>hang(S1,f,x,29.6,.5,.5,gl,.14));for(let i=0;i<9;i++)hang(S1,f,-42+i*1.4,32,.9,1.5,dkg,.16);range(-45,-22,2.7,x=>bar([x,24.7,s*5.42],[x*.86-4.6,34.5,s*4.32],.05,seam));door(S1,f,-26,24.7)});hang(S1,f,-33.4,25.4,20,.5,tm,.14);
 bells(-25,31.4,s*(S1.Z(31.4)+.7),4,1.8,s,.52);bells(-25,27.6,s*(S1.Z(27.6)+.7),3,1.8,s,.5);rail([[-22.4,34.9,s*3.6],[-28.6,34.9,s*3.9]],1,wire,1.5,.04)});
const FT=blk(-43,-29.4,3.7,34.6,39,sup,.7,.9,.4,1.2),FC=blk(-42.3,-30.3,3.3,38.95,41,blk0,.4,.4,.15,1);fuse(()=>{SD.forEach(s=>{[-40,-36.3,-32.6].forEach(x=>{bx(3,.7,2.5,dkg,x,40.95,s*1.6);bx(2.6,.1,2.1,blk0,x,41.62,s*1.6);for(let k=0;k<5;k++)bx(.12,.14,2.1,dkg,x-1+k*.5,41.68,s*1.6)});const f=s>0?'S':'P';for(let i=0;i<8;i++)hang(FT,f,-41+i*1.35,35.6,.85,2.2,dkg,.16);hang(FT,f,-36.2,38.4,11.6,.12,trim,.3);door(FT,f,-30.4,34.9)})});
// mast standing on the forward end of the funnel block
const AM=blk(-28.6,-22,2.7,34.8,44.2,sup,1.7,1.9,1.5,.9);fuse(()=>{plate(AM.o(-27.6,-23.2,1.9),44.1,44.4,trim,root,0);bx(AM.F(39)-AM.A(39)+1.8,.16,AM.Z(39)*2+2,trim,-25.4,39,0)});
SD.forEach(s=>{const f=s>0?'S':'P';rail([[AM.F(39)+.8,39.1,0],[AM.F(39)+.8,39.1,s*(AM.Z(39)+.9)],[AM.A(39)-.8,39.1,s*(AM.Z(39)+.9)]],1,wire,1.4,.04);radome(-25.4,39.1,s*(AM.Z(39)+.4),.5,.3);fuse(()=>[[-25.4,36.2],[-25.4,41]].forEach(([x,y])=>{hang(AM,f,x,y,1.4,1.5,trim,.16);hang(AM,f,x,y+.16,1.1,1.15,arr,.26)}));whip(-23.6,44.4,s*1.4,5,.4,s*1);whip(-45.6,24.7,s*5.4,10,-1,s*1.6)});
yard(-25.4,42.8,6.6,.8);yard(-25.4,40.6,5,.5);search3d(-25.4,44.4,0,1.5,-.7);bars(-22.4,39.1,0,2.6,.4);
// ---- after superstructure
const C1=blk(-86,-52.8,9.9,DY-.1,20.4,sup,.4,0,.3,0),C2=blk(-80.6,-54,6.9,20.4,23.8,sup,.4,.4,.3,1.6),C3=blk(-69.6,-55.6,4.4,23.8,27.4,sup,.4,.4,.3,1.4);[C1,C2,C3].forEach(b=>roof(b,deck,.1,.25));
walls(C1,-85.4,-53.6,{ports:[2],doors:[-57,-70,-82],louv:[[-63.6,17.5,3,1.6],[-76,17.5,3,1.6]]});walls(C2,-78.6,-56,{ports:[2],doors:[-60,-74],louv:[[-67,21.4,2.6,1.5]]});walls(C3,-68,-57,{ports:[2],doors:[-62],dress:0});
topDome(-65,27.5,0,PI,1.3);dish(-75.4,23.9,0,PI,1.45);
SD.forEach(s=>{kashtan(-57.4,20.5,s*8.5,-s*1.45);kashtan(-83,20.5,s*7.6,PI+s*.5);tilt(-71.6,23.9,s*4.8,-s*1.8,1.25);radome(-57.8,27.5,s*2.5,.95,.8);whip(-55.4,23.9,s*6,10,1,s*2);whip(-80,23.9,s*5.8,8,-1,s*1.6);decoy(-71,20.5,s*8.5,-s*1.5);for(let i=0;i<4;i++)raft(-61.6-i*1.7,20.5,s*9,white);
 rail([[-85.4,20.5,0],[-85.4,20.5,s*9.4]],1,wire,1.8,.04);rail([[-80,23.9,0],[-80,23.9,s*4.8],[-79,23.9,s*6.2]],1,wire,1.6,.04);door(C1,'A',s*6.4,DY+.1);door(C2,'A',s*2,20.5);louv(C1,'A',s*3.4,17.4,2.2,1.7);[-1,1].forEach(q=>drum(-88.6,DY,s*(8.6+q*1.25),1.05,q))});
clutter(-79.6,-70.6,-5.6,5.6,23.9,9,[[-75.4,0,2.2],[-71.6,4.8,1.6],[-71.6,-4.8,1.6]]);clutter(-85,-81.4,-5,5,20.5,5);bx(.5,.08,9,tm,-78.2,23.92,0);
// ---- twin 130 mm mount, trained aft
ak130(-92,DY,PI);
clutter(-96.6,-87,-12,12,x=>dk(x),9,[[-92,0,5.2],[-88.6,8.6,3],[-88.6,-8.6,3],[-97,0,8]]);SD.forEach(s=>{rbu(-95.6,DY,s*9,s>0?PI-.5:PI+.5);clutter(-84,-56,s*10.9,s*12.2,x=>dk(x),13);clutter(-52,-40,s*9,s*10.6,x=>dk(x),4);clutter(2,38,s*12.3,s*13.6,x=>dk(x),5)});
// ---- sunken helicopter deck with its lift
const FY=fdeck(-125.2,-99.4,-114.6,6.2,QD);ka27(-113.4,FY,0,.05);
fuse(()=>{const x=-103.2;bx(6.6,.07,10.4,lid,x,FY-.01,0);SD.forEach(s=>{bx(6.9,.1,.22,blk0,x,FY-.01,s*5.3);bx(.22,.1,10.8,blk0,x+s*3.4,FY-.01,0);for(let i=0;i<4;i++)bx(.05,.09,10.2,dkg,x-2.4+i*1.6,FY-.01,0)})});
fuse(()=>{const x=-98.5;bx(.4,DY-QD-.02,zAt(-97,DY)*2-.3,sup,-98.05,QD,0);SD.forEach(s=>{bx(.4,2,1,trim,x,QD+.05,s*8);bx(.5,1.7,.8,dkg,x,QD+.15,s*8);for(let k=0;k<7;k++)bx(.4,.06,.9,dkg,x-.3,QD+.2+k*.38,s*10.4);for(const z of[1.9,4.6])bx(.35,1.7,2.2,dkg,x,QD+.2,s*z)})});SD.forEach(s=>rail([[-97.3,DY,0],[-97.3,DY,s*12]],1.05,wire,1.8,.04));
fuse(()=>{const x=-125.5;bx(.24,3.4,6.4,trim,x,9.9,0);bx(.28,3,6,dkg,x-.04,10.1,0);for(let i=0;i<6;i++)bx(.32,.08,5.9,trim,x-.06,10.4+i*.46,0);SD.forEach(s=>{[5.6,8].forEach(z=>{bx(.22,.8,1,trim,x,11,s*z);bx(.26,.6,.8,blk0,x-.02,11.1,s*z)});for(const u of[-62,-68.4]){patch(u,u+4.6,11.6,13.6,trim,s,.1);patch(u+.2,u+4.4,11.8,13.4,dkg,s,.16)}})});
} });
