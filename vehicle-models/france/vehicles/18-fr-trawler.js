// Breton stern trawler. 1 unit = 1 m: 24 m long, 7.2 m beam, 2.7 m draft.
// Rounded red steel hull with a white line, white wheelhouse forward on a raised shelter deck, net drums, winches and a gantry over the stern ramp, orange nets.
registerVehicle({ id:'fr-trawler', nation:'France', name:'Chalutier breton', role:'Stern trawler that hauls in fish with a big net', naval:true, draft:2.7,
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
// painted lettering from straight strokes on a 4 x 6 grid; P maps (along, up) to a point on the plating
const AB={A:'0014 1416 1636 3644 4440 0343',B:'0006 0636 3645 4544 4433 3303 3342 4241 4130 3000',D:'0006 0626 2644 4442 4220 2000',E:'0006 0040 0646 0333',G:'4646 4606 0600 0040 4043 4323',I:'2026',J:'4641 4130 3010 1001',L:'0600 0040',M:'0006 0623 2346 4640',N:'0006 0640 4046',O:'0006 0646 4640 4000',R:'0006 0636 3645 4544 4433 3303 2340',S:'4606 0603 0343 4340 4000',T:'2026 0646',U:'0600 0040 4046',V:'0620 2046','-':'1333','0':'0006 0646 4640 4000','1':'3036 1536','2':'0646 4643 4303 0300 0040','4':'0603 0343 4640','7':'0646 4620'};
const word=(str,h,m,P)=>{const o=[],u=h/6,t=h*.085;[...str].forEach((c,i)=>{(AB[c]||'').split(' ').forEach(s=>s&&line(i,[+s[0],+s[1],+s[2],+s[3]]))});
 function line(i,[a,b,c,d]){a+=i*5.6;c+=i*5.6;let x0=a*u,y0=b*u,x1=c*u,y1=d*u;const L=Math.hypot(x1-x0,y1-y0),ex=(x1-x0)/L*t,ey=(y1-y0)/L*t;x0-=ex;y0-=ey;x1+=ex;y1+=ey;const n=Math.ceil(L/u/1.5),f=(k,e)=>P(lerp(x0,x1,k/n)+e*ey,lerp(y0,y1,k/n)-e*ex);for(let k=0;k<n;k++)quad(o,f(k,1),f(k+1,1),f(k+1,-1),f(k,-1))}
 return mesh(o,m)};
const wlen=(s,h)=>(s.length*5.6-1.6)*h/6;
const hullWord=(s,x,y,h,m,out=.09)=>SD.forEach(sd=>{const w=wlen(s,h);word(s,h,m,(u,v)=>{const X=x+sd*(u-w/2);return[X,y+v,sd*(zAt(X,y+v)+out)]})});
let sd0=11;const R=()=>(sd0=sd0*16807%2147483647)/2147483647;
const rust=M(0x6b4630,{transparent:true,opacity:.22,depthWrite:false}),grime=M(0x2e3230,{transparent:true,opacity:.22,depthWrite:false});
const streaks=F((x0,x1,st,top,lo,o)=>SD.forEach(sd=>range(x0,x1,st,x=>{x+=R()*st*.7;const y=dk(x)-top-R()*.8,L=(y-lo)*(.25+R()*.6);patch(x,x+.1+R()*.22,y-L,y,R()<.6?rust:grime,sd,o)})));
// red plating with a white line, black boot-top, white house, grey-green decks, cream gantry, orange nets
const hullM=paint(0xac2c22),hull2=paint(0x8a261f),sup=paint(0xe4e3da),deck=paint(0x4c5a50),plank=paint(0x7a6549),low=paint(0x23282a),trim=paint(0xb7b8b0),dkg=paint(0x3f4446),bulM=paint(0xcfcec4,{side:T.DoubleSide}),orange=paint(0xc85a20),cream=paint(0xd6cba6),green=paint(0x2f6350),
 white=M(0xe6e5dd),blk0=M(0x1a1c1d),wire=M(0xc6c8c2),seam=M(0x55452f),gl=mats.glass,dome=M(0xd3d4cf,{flatShading:false}),steel=mats.steel,rustM=paint(0x7a4224),netO=M(0xb9531f,{flatShading:false}),netD=M(0x8f3f1b,{flatShading:false}),rope=M(0x3d6a58),ropeY=M(0xb99a56),fishA=M(0x9fadb3),fishB=M(0x74858e),yel=paint(0xc09a36),float=M(0xd9d4c2,{flatShading:false}),buoyO=M(0xc2571f,{flatShading:false});
let sd1=77;const R1=()=>(sd1=sd1*48271%2147483647)/2147483647;
const wallAt=(b,f,s,y)=>{const n=b.ch,g=group(f>0?b.F(y)-n*.425:b.A(y)+n*.425,y,s*(b.Z(y,f>0?b.x1:b.x0)-n/2));g.rotation.y=f>0?-s*.705:-s*(PI-.705);const q=group(0,0,0,g);q.rotation.z=Math.atan(((f>0?b.b:b.a)*.65+b.c*.76)/(b.y1-b.y0));return q};
const Zc=(r,l,m,x,y,z,p=root,n=12)=>{const o=cy(r,r,l,m,x,0,z,p,n);o.rotation.x=PI/2;o.position.y=y;return o};
const tor=(r,t,m,x,y,z,p=root,n=14,k=5)=>add(memo('t'+[r,t,n,k],()=>new T.TorusGeometry(r,t,k,n)),m,x,y,z,p);
// ---- hull: round-bilged, long after deck, shelter deck raised from x = -1.4 to the flared bow
const WL=2.7,DY=4.0,SH=6.15,H={draft:WL,brk:.4405,xs:y=>-11.85+Math.max(0,WL+.4-y)*.75,xb:y=>y>WL?10.1+(y-WL)*.40:10.1-(WL-y)*.42,yd:s=>s<H.brk?DY+.22*Math.pow(clamp((.3-s)/.3),2):SH+1.05*Math.pow((s-H.brk)/(1-H.brk),1.9),
 bw:s=>3.45*(s<.32?lerp(.66,1,Math.sin(s/.32*PI/2)):s<.42?1:1-Math.pow((s-.42)/.58,2.15)),bd:s=>3.6*(s<.13?lerp(.80,1,Math.sqrt(1-Math.pow(1-s/.13,2))):s<.5?1:1-Math.pow((s-.5)/.5,2.7)),yk:s=>s<.28?1.7*Math.pow((.28-s)/.28,1.25):0};
const BH=s=>H.yd(s)+(s<H.brk?1.12:lerp(.55,1.0,clamp((s-.72)/.2)));
const bot=()=>WL-.15,lt=()=>WL+.30;
skin(H.yk,bot,low,8,0,1,64,1.8);skin(bot,lt,low,1,0,1,64);skin(lt,()=>WL+.42,white,1,0,1,64);skin(()=>WL+.42,H.yd,hullM,6,0,1,64);
deckCap(plank,64);
skin(H.yd,s=>BH(s),hullM,1,.002,1,64);
{const o=[],SV=samp(.004,.985,58),P=(s,k)=>{const y=k?BH(s)-.02:H.yd(s)-.02,q=hp(s,H.yd(s));return[q[0]+(k?.12*s:0),y,Math.max(.02,half(s,y)-.08)]};for(let i=0;i<SV.length-1;i++)[1,-1].forEach(d=>{const f=a=>[a[0],a[1],a[2]*d],a=f(P(SV[i],0)),b=f(P(SV[i+1],0)),c=f(P(SV[i+1],1)),e=f(P(SV[i],1));quad(o,a,b,c,e)});mesh(o,bulM)}
const top=x=>BH(clamp(sOf(x,dk(x)+.7))),BX=-1.36;
SD.forEach(s=>{
 // cap rail, white line under it, slim team line, stays, rubbing strakes, freeing ports
 fuse(()=>{[[-11.75,BX-.15],[BX+.1,11.35]].forEach(([a,b])=>{const P=[];range(a,b,.75,x=>P.push([x,top(x)+.02,s*Math.max(.05,zAt(x,top(x))-.03)]));for(let i=0;i<P.length-1;i++)bar(P[i],P[i+1],.085,white,root,6)})});
 patch(-11.7,BX-.15,x=>top(x)-.34,x=>top(x)-.20,tm,s,.03,18);patch(BX+.15,9.9,x=>dk(x)-.98,x=>dk(x)-.84,tm,s,.03,18);
 patch(BX+.10,11.0,x=>dk(x)-.10,x=>dk(x)+.10,white,s,.035,22);patch(-11.75,BX-.12,x=>DY-.02,x=>DY+.18,white,s,.035,18);
 fuse(()=>{range(-11.1,BX-.5,.92,x=>{const y=dk(x);bx(.06,1.05,.22,bulM,x,y-.02,s*(zAt(x,y)-.18))});range(4.6,9.6,.95,x=>{const y=dk(x);bx(.06,.62,.18,bulM,x,y-.02,s*(zAt(x,y)-.15))})});
 patch(-11.7,3.9,x=>x<BX?DY-.36:DY-.36+Math.pow((x-BX)/10.8,1.5)*1.3,x=>x<BX?DY-.18:DY-.18+Math.pow((x-BX)/10.8,1.5)*1.3,hull2,s,.10,26);patch(-11.3,4,()=>WL+.62,()=>WL+.74,hull2,s,.08,24);
 fuse(()=>{[-10.6,-8.6,-6.6,-4.6,-2.7].forEach(x=>{const y=dk(x);patch(x,x+.66,y+.22,y+.44,blk0,s,.02)});for(let i=0;i<5;i++)[-11,8.0].forEach(x=>patch(x,x+.2,WL+.5+i*.24,WL+.58+i*.24,white,s,.025));[-.6,.45,1.5,2.55,3.6].forEach(x=>{const y=dk(x)-1.42;Zc(.21,.1,trim,x,y,s*zAt(x,y),root,14);Zc(.155,.14,gl,x,y,s*zAt(x,y),root,14)})});
 fuse(()=>{[-10.3,-8.3,-6.3,-4.3,-2.4,1.2].forEach(x=>{const y=dk(x)-.02,l=.55+R()*.7;patch(x-.1,x+.08+R()*.16,y-l,y,rust,s,.105,1);patch(x+.12,x+.2,y-l*.6,y,rust,s,.109,1)})});
 // anchor in its pocket
 fuse(()=>{const x=8.75,y=5.05,z=s*zAt(x,y);patch(x-.40,x+.38,y+.02,y+.72,dkg,s,.03,2);bx(.11,.85,.1,steel,x,y-.3,z+s*.10);bx(.72,.14,.15,steel,x,y-.32,z+s*.08);SD.forEach(k=>bx(.11,.34,.13,steel,x+k*.31,y-.28,z+s*.10))});
 // tyre fenders on ropes, floats along the after rail
 fuse(()=>[-9.4,-5.6,-2.0].forEach(x=>{const y=3.72,z=s*(zAt(x,y)+.15);tor(.33,.12,mats.rubber,x,y,z,root,16,7);bar([x,y+.33,z],[x,top(x),s*(zAt(x,top(x))+.02)],.02,ropeY,root,4)}));
 fuse(()=>[[-4.5,buoyO],[-4.0,yel],[-3.5,buoyO],[-7.7,buoyO],[-7.2,float]].forEach(([x,m])=>{const y=top(x)-.40,z=s*(zAt(x,y)+.21);ball(.21,m,x,y,z);cy(.05,.07,.1,blk0,x,y+.19,z,root,6);bar([x,y+.2,z],[x,top(x),s*zAt(x,top(x))],.015,ropeY,root,4)}));
});
streaks(-11,8.4,.95,.45,WL+.45,.03);
hullWord('GV-4127',6.02,4.62,.62,white,.05);
// stern: bulwark halves, ramp mouth with roller and wear bars, name on the transom
fuse(()=>{SD.forEach(s=>{bx(.09,1.12,1.45,hullM,-11.80,DY+.20,s*2.08);bx(.05,1.04,1.38,bulM,-11.71,DY+.22,s*2.05);bx(.15,.09,1.5,white,-11.80,DY+1.30,s*2.08);bx(.13,.13,1.4,tm,-11.83,DY+1.0,s*2.08)})});
fuse(()=>{const y=DY+.2;bx(.08,1.5,2.5,dkg,-11.86,y-1.52,0);SD.forEach(s=>{bx(.12,1.5,.12,trim,-11.88,y-1.52,s*1.3);bx(.36,.42,.12,dkg,-11.78,y-.05,s*1.4)});for(let i=0;i<5;i++)bx(.13,.05,2.4,rustM,-11.87,y-1.44+i*.30,0);Zc(.14,2.7,steel,-11.84,y+.05,0)});
SD.forEach(s=>word(s<0?'MARIE':'JO',.26,white,(u,v)=>[-11.80,3.62+v,(s<0?-2.62:1.75)+u]));
// plank seams, break bulkhead with doors, shelter deck plating
fuse(()=>{range(-3.1,3.1,.28,z=>bx(9.9,.02,.022,seam,-6.35,DY+.004,z))});
{const o=[],P=i=>{const s=lerp(H.brk+.004,.985,i/20);const q=hp(s,H.yd(s));return[q[0],q[1]+.015,q[2]-.08]};for(let i=0;i<20;i++){const a=P(i),b=P(i+1);a[2]=Math.max(.01,a[2]);b[2]=Math.max(.01,b[2]);quad(o,a,b,[b[0],b[1],-b[2]],[a[0],a[1],-a[2]])}mesh(o,deck)}
const BK=blk(-2.06,-1.2,3.42,DY-.03,SH+.04,sup);
fuse(()=>{SD.forEach(s=>{hang(BK,'A',s*2.1,DY+.06,.92,1.86,trim,.06);hang(BK,'A',s*2.1,DY+.13,.78,1.72,green,.10);hang(BK,'A',s*2.1,DY+1.15,.34,.4,gl,.13);hang(BK,'A',s*2.1+.27,DY+.85,.06,.16,steel,.16)});hang(BK,'A',0,DY+.25,1.5,1.4,dkg,.06);for(let i=0;i<6;i++)hang(BK,'A',0,DY+.34+i*.21,1.4,.08,trim,.12);[-1.05,1.05].forEach(z=>{hang(BK,'A',z,DY+1.75,.28,.14,mats.lamp,.16)})});
SD.forEach(d=>fuse(()=>{const z=d*3.0;for(const k of[-.2,.2])bar([-2.16,DY,z+k],[-2.16,SH+1.0,z+k],.024,wire);for(let i=0;i<7;i++)bar([-2.16,DY+.25+i*.32,z-.2],[-2.16,DY+.25+i*.32,z+.2],.017,wire)}));
rail([[-1.72,SH+.03,-2.75],[-1.72,SH+.03,2.75]],1.0,wire,.9,.026);
SD.forEach(s=>{const P=[];range(BX+.1,4.6,.9,x=>P.push([x,top(x),s*(zAt(x,top(x))-.05)]));rail(P,.55,wire,.9,.022)});
// ---- shaft, propeller, rudder, keel
bar([-10,1.15,0],[-7,1.3,0],.13,steel);{const g=N(group(-10.05,1.15,0),'propeller');fuse(()=>{tube(.19,.13,.5,mats.brass,-.32,0,0,g);for(let i=0;i<4;i++){const q=group(0,0,0,g);q.rotation.x=i*PI/2;bx(.06,.74,.42,mats.brass,-.05,.09,0,q).rotation.y=.6}},g)}bx(.85,2.2,.13,low,-10.85,.35,0);bx(14.5,.35,.18,low,-.5,-.02,0);
// ---- white house forward: deckhouse with rounded front, raked wheelhouse above
const DH=dk(3)-.03,A=blk(1.25,7.05,2.35,DH,8.15,sup,.05,.18,.05,[.8,.12]);roof(A,deck,.05,-.10);
const W=blk(2.55,6.75,2.05,8.15,10.35,sup,.10,-.38,-.02,[.6,.08]);roof(W,sup,.13,-.26);
const pane=F((b,f,u,y,w,h)=>{hang(b,f,u,y-.05,w+.1,h+.1,trim,.05);hang(b,f,u,y,w,h,gl,.08)});
[-1.12,-.375,.375,1.12].forEach(z=>pane(W,'F',z,9.0,.62,.92));SD.forEach(s=>{const q=wallAt(W,1,s,9.46);bx(.07,1.02,.68,trim,0,-.51,0,q);bx(.1,.92,.58,gl,0,-.46,0,q)});
// red band round the wheelhouse foot
{const y0=8.32,y1=8.62,q=y=>{const x0=W.A(y)-.03,x1=W.F(y)+.03,w=W.Z(y)+.03,n=.62,r=.1;return[[x0,-w+r],[x0+r*.85,-w],[x1-n*.85,-w],[x1,-w+n],[x1,w-n],[x1-n*.85,w],[x0+r*.85,w],[x0,w-r]]};frustum(q(y0),q(y1),y0,y1,hullM)}
['S','P'].forEach((f,k)=>{const s=k?-1:1;[5.7,4.92].forEach(x=>pane(W,f,x,9.0,.64,.92));fuse(()=>{hang(W,f,3.55,8.22,.76,1.9,trim,.05);hang(W,f,3.55,8.29,.64,1.76,green,.08);hang(W,f,3.55,9.35,.38,.5,gl,.11);hang(W,f,3.80,8.95,.05,.14,steel,.14)});
 fuse(()=>{[2.05,3.1,4.15,5.2].forEach(x=>{const y=7.35,z=s*(A.Z(y)+.02);Zc(.22,.07,trim,x,y,z,root,14);Zc(.16,.11,gl,x,y,z,root,14)})});
 {const x=2.95,y=8.98,o=tor(.28,.078,buoyO,x,y,s*(W.Z(y)+.08));for(let i=0;i<4;i++){const a=i*PI/2+.78;bx(.13,.13,.17,white,x+Math.cos(a)*.28,y+Math.sin(a)*.28-.065,s*(W.Z(y)+.08))}}
 fuse(()=>{bx(.55,.36,.05,blk0,6.2,10.5,s*2.1);bx(.3,.2,.16,s>0?M(0x2b7a4a):mats.red,6.2,10.52,s*2.22);bar([3.2,8.86,s*(W.Z(8.8)+.1)],[6.2,8.86,s*(W.Z(8.8)+.1)],.02,wire,root,5);range(3.2,6.2,1,x=>bx(.03,.03,.12,wire,x,8.85,s*(W.Z(8.8)+.05)))});
 rail([[6.6,8.21,s*2.05],[4.9,8.21,s*2.42],[1.4,8.21,s*2.42],[1.32,8.21,s*.2]],.95,wire,.8,.025)});
[-1.25,-.42,.42,1.25].forEach(z=>pane(A,'F',z,7.05,.56,.56));
fuse(()=>{const f='A';hang(A,f,1.3,DH+.08,.8,1.75,trim,.05);hang(A,f,1.3,DH+.14,.68,1.62,green,.08);hang(A,f,1.3,DH+1.05,.36,.4,gl,.11);hang(W,f,-1.05,8.95,.7,.75,trim,.05);hang(W,f,-1.05,9.0,.6,.65,gl,.08);hang(W,f,1.05,8.95,.7,.75,trim,.05);hang(W,f,1.05,9.0,.6,.65,gl,.08);
 for(const d of[-.2,.2])bar([1.16,DH,-1.5+d],[1.16,8.95,-1.5+d],.024,wire);for(let i=0;i<8;i++)bar([1.16,DH+.3+i*.28,-1.7],[1.16,DH+.3+i*.28,-1.3],.017,wire)});
// wheelhouse roof: team panel, lattice mast with radar, lights, domes, search lamp, horn
bx(1.5,.05,.8,tm,4.1,10.47,1.15);bx(1.5,.05,.8,tm,4.1,10.47,-1.15);
fuse(()=>{SD.forEach(s=>{bar([3.55,10.4,s*.45],[3.2,14.0,s*.22],.06,sup,root,8);bar([2.85,10.4,s*.35],[3.1,14.0,s*.18],.045,sup,root,6)});range(10.9,13.7,.56,y=>{const t=(y-10.4)/3.6,w=lerp(.45,.22,t),x=lerp(3.55,3.2,t),u=lerp(2.85,3.1,t);bar([x,y,-w],[x,y,w],.025,sup,root,5);SD.forEach(s=>bar([x,y,s*w],[u,y+.25,s*w*.8],.02,sup,root,5))});bx(.8,.06,.7,trim,3.55,12.2,0);bx(.7,.06,.6,trim,3.3,13.95,0);bar([3.15,13.2,-1.3],[3.15,13.2,1.3],.035,sup,root,6);
 SD.forEach(s=>{bar([3.15,13.2,s*1.2],[3.15,14.6,s*1.2],.016,dkg);bar([3.15,13.2,s*.65],[3.15,13.75,s*.65],.02,dkg);bx(.15,.19,.15,mats.lamp,3.15,12.96,s*.85);bar([5.7,10.4,s*1.7],[5.55,12.9,s*1.82],.016,dkg);bx(.2,.22,.3,mats.lamp,2.35,10.52,s*1.2);bx(.06,.14,.06,trim,2.45,10.42,s*1.2)});bar([3.2,14,0],[3.2,15.0,0],.03,sup,root,6);cy(.07,.07,.18,mats.lamp,3.2,14.95,0,root,8)});
{const g=N(group(3.75,12.46,0),'radar');fuse(()=>{cy(.15,.18,.22,trim,0,-.22,0,g,12);bx(.16,.15,2.0,white,0,0,0,g);bx(.03,.07,1.8,orange,.09,.035,0,g)},g);g.rotation.y=.35}
{const g=N(group(3.4,14.22,0),'radar_2');fuse(()=>{cy(.11,.14,.2,trim,0,-.2,0,g,12);bx(.12,.12,1.3,white,0,0,0,g)},g);g.rotation.y=-.5}
fuse(()=>{cy(.19,.22,.22,trim,5.6,10.45,-.8,root,12);ball(.30,dome,5.6,10.84,-.8);cy(.14,.17,.18,trim,5.0,10.45,.0,root,12);ball(.22,dome,5.0,10.75,.0);cy(.06,.08,.3,trim,6.1,10.44,.7,root,8);tube(.17,.13,.24,trim,6.03,10.86,.7);tube(.14,.14,.02,mats.lamp,6.27,10.86,.7);tube(.1,.03,.42,mats.brass,6.0,10.60,-.1);bx(.12,.12,.12,trim,6.0,10.46,-.1)});
// twin funnels on the shelter deck aft of the house, raft canisters, vents, folded deck crane to port
SD.forEach(s=>{const F1=blk(.0,.95,.36,SH+.02,8.75,sup,.12,.10,.03,.12,group(0,0,s*1.95));fuse(()=>{bx(1.02,.36,.76,hullM,.48,7.85,0,F1.p);bx(1.03,.10,.77,tm,.48,7.98,0,F1.p);bx(.92,.22,.70,blk0,.48,8.58,0,F1.p);bar([.62,8.75,0],[.34,9.35,0],.09,blk0,F1.p,10);bar([.24,8.75,.12],[.14,9.1,.12],.045,dkg,F1.p,8);for(let i=0;i<4;i++)bx(.55,.05,.79,dkg,.48,6.7+i*.13,0,F1.p)},F1.p)});
fuse(()=>{tube(.29,.29,1.2,white,1.7,8.58,1.85,root,14);[2.0,2.6].forEach(x=>{tube(.305,.305,.05,dkg,x-.02,8.58,1.85,root,14);bx(.07,.26,.64,steel,x,8.18,1.85)});tube(.29,.29,1.2,white,1.7,8.58,-1.85,root,14);[2.0,2.6].forEach(x=>{tube(.305,.305,.05,dkg,x-.02,8.58,-1.85,root,14);bx(.07,.26,.64,steel,x,8.18,-1.85)});
 [[-.7,1.0],[-.7,-.2]].forEach(([x,z])=>{cy(.10,.10,.55,sup,x,SH,z,root,8);cy(.21,.18,.15,sup,x,SH+.5,z,root,10)});bx(.9,.5,.9,sup,.45,SH,.35);bx(1.0,.07,1.0,green,.45,SH+.5,.35)});
{const g=N(group(-.55,SH,-1.05),'crane');fuse(()=>{cy(.24,.32,.9,cream,0,0,0,g,14);cy(.30,.30,.12,steel,0,.88,0,g,14);bx(.5,.45,.42,cream,-.05,.98,0,g)},g);const a=[-.1,1.35,0],b=[-1.0,3.35,.0],c=[-3.4,2.75,.0];fuse(()=>{bar(a,b,.15,cream,g,6);bar(b,c,.11,cream,g,6);bar([.05,1.1,0],[-.55,2.45,0],.06,steel,g,8);bar([-.85,2.7,0],[-1.7,3.28,0],.05,steel,g,8);Zc(.16,.34,steel,b[0],b[1],0,g,12);bar(c,[c[0],c[1]-.55,0],.018,blk0,g,4);bx(.14,.24,.12,orange,c[0],c[1]-.78,0,g);for(let i=0;i<3;i++)cable3(g,a,b,c,.05+i*.05)},g)}
function cable3(g,a,b,c,o){bar([a[0]+.05,a[1],o],[b[0]+.05,b[1]+.13,o],.014,blk0,g,4);bar([b[0]+.05,b[1]+.13,o],[c[0],c[1]+.12,o],.014,blk0,g,4)}
// ---- foredeck: windlass, chain, bitts, vents, stem rail, light mast
fuse(()=>{const x=8.35,y=dk(x);bx(.65,.14,1.9,dkg,x,y,0);Zc(.26,.9,green,x,y+.45,0,root,14);SD.forEach(s=>{Zc(.35,.05,green,x,y+.45,s*.46,root,14);Zc(.18,.32,steel,x,y+.45,s*.78,root,12);bx(.38,.54,.08,green,x,y+.08,s*.60)});for(let i=0;i<8;i++){const u=x+.4+i*.18;bx(.15,.05,i%2?.11:.05,dkg,u,dk(u)+.02,.2)}});
SD.forEach(s=>fuse(()=>{[[7.7,1.5],[9.5,.6]].forEach(([x,z])=>{const y=dk(x);bx(.62,.06,.26,dkg,x,y,s*z);for(const d of[-.18,.18]){cy(.075,.085,.36,steel,x+d,y+.03,s*z,root,8);cy(.105,.105,.04,steel,x+d,y+.37,s*z,root,8)}});const x=7.5,y=dk(x);cy(.09,.09,.55,sup,x,y,s*.8,root,8);cy(.18,.15,.13,sup,x,y+.5,s*.8,root,10)}));
SD.forEach(s=>{const P=[];range(7.2,11.0,.75,x=>P.push([x,top(x),s*Math.max(.04,zAt(x,top(x))-.04)]));rail(P,.45,wire,.75,.024)});
fuse(()=>{const x=10.6,y=top(10.5);bar([x,y-.2,0],[x+.05,y+1.7,0],.035,white);cy(.07,.07,.15,mats.lamp,x+.05,y+1.65,0,root,8);for(let i=0;i<4;i++)tor(.22-.01*i,.03,ropeY,7.55,dk(7.55)+.05+i*.045,0).rotation.x=PI/2});
// ---- after deck: split trawl winches, fish hatch, crates
SD.forEach(q=>{const g=N(group(-2.75,DY+.66,q*1.25),'winch');fuse(()=>{Zc(.40,.8,steel,0,0,0,g,16);for(let i=0;i<8;i++)tor(.42,.035,i%3?steel:rustM,0,0,-.35+i*.1,g,14,4);SD.forEach(s=>{Zc(.60,.06,green,0,0,s*.44,g,20);for(let i=0;i<4;i++){const k=group(0,0,s*.48,g);k.rotation.z=i*PI/4;bx(1.1,.05,.03,trim,0,-.025,0,k)}bx(.66,.76,.09,green,0,-.68,s*.58,g)});bx(.95,.1,1.4,dkg,0,-.68,0,g);bx(.40,.46,.34,green,.55,-.62,0,g)},g)});
fuse(()=>{bx(1.35,.34,1.5,sup,-4.55,DY-.02,0);bx(1.45,.1,1.6,green,-4.55,DY+.3,0);SD.forEach(s=>bx(.3,.06,.08,steel,-4.55,DY+.4,s*.5));[-.45,.45].forEach(x=>bx(.05,.04,1.6,dkg,-4.55+x,DY+.4,0))});
const crate=(x,z,n,m,ry)=>{const g=group(x,DY,z);g.rotation.y=ry;fuse(()=>{for(let k=0;k<n;k++){const y=k*.3;bx(.78,.05,.52,m,0,y,0,g);SD.forEach(d=>{bx(.78,.27,.035,m,0,y,d*.25,g);bx(.035,.27,.5,m,d*.37,y,0,g)})}for(let i=0;i<11;i++){const f=add(memo('f',()=>new T.SphereGeometry(1,6,4)),R1()<.6?fishA:fishB,(R1()-.5)*.5,n*.3-.05+R1()*.04,(R1()-.5)*.32,g);f.scale.set(.17,.045,.065);f.rotation.y=R1()*6}},g)};
crate(-3.95,2.35,2,green,.05);crate(-4.85,2.4,1,white,-.1);crate(-5.7,2.35,2,green,.04);crate(-3.95,-2.4,1,white,.1);crate(-4.8,-2.35,2,green,0);crate(-5.65,-2.4,1,green,.06);
// ---- two net drums, one behind the other and stepped up, wound with orange trawl
const drum=(x,y,w,r,n)=>{const g=N(group(x,y,0),'netdrum_'+n);fuse(()=>{Zc(.62*r,w*2-.1,netO,0,0,0,g,18);const k=Math.round(w*2/.24);for(let i=0;i<k;i++){const t=tor(+(.62*r+.02).toFixed(2),.10,i%4==1?rope:i%3?netO:netD,0,0,-w+.18+i*(w*2-.36)/(k-1),g,18,5);t.scale.setScalar(1+R1()*.07);t.rotation.y=(R1()-.5)*.1}
  SD.forEach(s=>{Zc(.98*r,.07,cream,0,0,s*w,g,24);for(let i=0;i<6;i++){const q=group(0,0,s*(w+.06),g);q.rotation.z=i*PI/3;bx(.08,.90*r,.05,hullM,0,.03,0,q)}Zc(.22,.12,steel,0,0,s*(w+.07),g,14);Zc(.10,.5,steel,0,0,s*(w+.2),g,10);const z=s*(w+.3),h=y-DY;frustum([[-.5,z-.09],[.5,z-.09],[.5,z+.09],[-.5,z+.09]],[[-.16,z-.09],[.16,z-.09],[.16,z+.09],[-.16,z+.09]],-h,.18,cream,g)});bx(.5,.5,.32,green,.05,-.4,w+.62,g);for(let i=0;i<9;i++){const a=R1()*4-.4;ball(.11,i%3?float:yel,Math.cos(a)*.72*r,Math.sin(a)*.72*r,-w+.3+i*(w*2-.6)/8,g)}},g)};
drum(-6.75,DY+1.05,1.45,1,1);drum(-8.75,DY+1.65,1.45,.92,2);
// loose net spilling from the after drum down to the ramp
{const o=[],P=(i,j)=>{const t=i/10,x=lerp(-9.35,-11.6,t),z=(j/8-.5)*lerp(2.5,2.0,t);return[x,DY+.16+1.55*Math.pow(1-t,2.6)+.09*Math.sin(i*1.7+j*2.1)+.07*Math.sin(j*3.3),z+.06*Math.sin(i*2.3)]};for(let i=0;i<10;i++)for(let j=0;j<8;j++)quad(o,P(i,j),P(i,j+1),P(i+1,j+1),P(i+1,j));const m=paint(0xa94a1c,{side:T.DoubleSide});mesh(o,m);fuse(()=>{for(let j=0;j<=8;j+=2)for(let i=0;i<10;i++){const a=P(i,j),b=P(i+1,j);bar([a[0],a[1]+.02,a[2]],[b[0],b[1]+.02,b[2]],.025,j%4?netO:rope,root,4)}for(let i=1;i<10;i+=2)for(let j=0;j<8;j++){const a=P(i,j),b=P(i,j+1);bar([a[0],a[1]+.02,a[2]],[b[0],b[1]+.02,b[2]],.018,netO,root,4)}[[2,1],[4,6],[6,2],[8,7],[5,4]].forEach(([i,j],k)=>{const a=P(i,j);ball(.12,k%2?yel:float,a[0],a[1]+.1,a[2])})})}
// ---- gantry over the ramp: raked legs, top beam with team panel, blocks, warps, lamps
const GX=-10.35,GY=9.35;{const g=N(group(0,0,0),'gantry');fuse(()=>{SD.forEach(s=>{const z=s*2.72;frustum([[GX-.34,z-.17],[GX+.34,z-.17],[GX+.34,z+.17],[GX-.34,z+.17]],[[GX-.17,z-.17],[GX+.17,z-.17],[GX+.17,z+.17],[GX-.17,z+.17]],DY-.02,GY,cream,g);bx(.95,.08,.65,steel,GX,DY+.08,z,g);bar([-8.0,DY+.1,z],[GX,7.9,z],.11,cream,g,8);bx(.42,.09,.42,steel,-8.0,DY,z,g);bar([GX,GY-1.2,s*2.62],[GX,GY,s*1.5],.09,cream,g,6);[5.6,7.0,8.3].forEach(y=>bx(.62-.10*(y-5.6),.08,.37,trim,GX,y,z,g));
  for(let i=0;i<11;i++)bar([GX+.36-i*.014,DY+.5+i*.42,z-.13],[GX+.36-i*.014,DY+.5+i*.42,z+.13],.018,steel,g,4);
  bar([GX,GY+.1,s*2.0],[GX,GY-.35,s*2.0],.03,steel,g);Zc(.23,.1,steel,GX,GY-.52,s*2.0,g,14);bx(.12,.55,.16,orange,GX,GY-.76,s*2.0,g);bar([GX+.1,GY-.32,s*2.0],[-2.75,DY+1.15,s*1.35],.02,blk0,g,4);bar([GX,GY-.62,s*2.0],[GX-1.35,DY+1.35,s*2.75],.02,blk0,g,4);
  bar([GX,GY+.35,s*1.4],[3.1,12.9,s*.12],.02,blk0,g,4);bx(.18,.26,.36,mats.lamp,GX+.26,GY-.05,s*1.15,g)});
  bx(.44,.44,5.8,cream,GX,GY,0,g);bx(.46,.05,2.8,tm,GX,GY+.42,0,g);[-1.45,1.45].forEach(z=>bx(.47,.48,.09,trim,GX,GY-.02,z,g));SD.forEach(s=>{bar([GX,GY+.4,s*.5],[GX,GY+1.3,0],.045,cream,g,6)});cy(.09,.09,.18,mats.lamp,GX,GY+1.25,0,g,10);},g);
 // hinged catwalk rail across the top
 rail([[GX+.2,GY+.44,-2.7],[GX+.2,GY+.44,-1.5]],.6,wire,.6,.02);rail([[GX+.2,GY+.44,1.5],[GX+.2,GY+.44,2.7]],.6,wire,.6,.02);
 // cambered trawl doors hung on the quarters
 SD.forEach(s=>{const x0=-10.75,q=group(x0,DY+.55,s*(zAt(x0,DY)+.20),g);q.rotation.x=s*.04;fuse(()=>{const S=new T.Shape();S.absellipse(0,0,1.08,.72,0,PI*2);const k=new T.ExtrudeGeometry(S,{depth:.1,bevelEnabled:false,curveSegments:10});k.translate(0,0,-.05);add(k,rustM,0,0,0,q);[-.36,0,.36].forEach(y=>bx(1.72,.07,.17,dkg,0,y-.03,0,q));bx(.07,1.3,.17,dkg,.1,-.65,0,q);bx(.44,.06,.22,steel,-.1,.12,s*.05,q);bar([0,.6,0],[0,.88,-s*.3],.04,steel,q)},q)})}
// ---- the full cod-end, orange mesh, hung from the gantry over the ramp
{const net=N(group(GX,GY-.1,0),'net'),pf=[[.07,-.1],[.12,-.40],[.30,-.70],[.56,-1.05],[.74,-1.55],[.80,-2.1],[.72,-2.6],[.48,-2.95],[.12,-3.12]],NN=12,rad=(k,a)=>pf[k][0]*(1+.05*Math.sin(a*3+k)),pt=(k,a,f=1)=>[f*rad(k,a)*Math.cos(a),pf[k][1],f*rad(k,a)*Math.sin(a)];
 fuse(()=>{bar([0,.15,0],[0,-.2,0],.045,blk0,net);const o=[];for(let k=0;k<8;k++)for(let i=0;i<NN;i++){const a=i/NN*2*PI,b=(i+1)/NN*2*PI;quad(o,pt(k+1,a,.94),pt(k,a,.94),pt(k,b,.94),pt(k+1,b,.94))}mesh(o,fishB,net);
  for(let i=0;i<NN;i++)for(const d of [1,-1])for(let k=0;k<8;k++)bar(pt(k,(i+d*k*.5)/NN*2*PI),pt(k+1,(i+d*(k+1)*.5)/NN*2*PI),.026,i%5?netO:rope,net,3);
  for(let i=0;i<90;i++){const t=2+R1()*4.9,k=Math.floor(t),f=t-k,a=i*2.399,r=lerp(pf[k][0],pf[k+1][0],f)*.94,m=add(memo('f',()=>0),i%3?fishA:fishB,r*Math.cos(a),lerp(pf[k][1],pf[k+1][1],f),r*Math.sin(a),net);m.scale.set(.2,.055,.08);m.rotation.order='YXZ';m.rotation.set(PI/2,-a+PI/2,R1()*2.4-1.2)}
  [2,4,6].forEach(k=>{const t=tor(+(pf[k][0]*1.03).toFixed(2),.035,netD,0,pf[k][1],0,net,20,5);t.rotation.x=PI/2})},net)}
}});
