registerVehicle({id:'us-lcs',nation:'United States',name:'Independence-type littoral ship',role:'Fast trimaran with a huge helicopter deck',naval:true,draft:4.5,build(K){
// ---- small toolbox ----
const {THREE:T,root,mats,M,paint,add,box,group}=K, team=mats.team, G={}, N={}, PI=Math.PI;
const geo=(k,f)=>G[k]||(G[k]=f()), name=(g,n)=>{N[n]=(N[n]||0)+1;g.name=n+'_'+N[n];return g;};
const bx=(w,h,d,m,x,y,z,p=root)=>add(geo('b'+[w,h,d],()=>Math.min(w,h,d)>1?box(w,h,d,.08):new T.BoxGeometry(w,h,d)),m,x,y,z,p);
const cy=(a,b,h,s,m,x,y,z,p=root,ax='y')=>{const o=add(geo('c'+[a,b,h,s],()=>new T.CylinderGeometry(a,b,h,s)),m,x,y,z,p);if(ax==='x')o.rotation.z=PI/2;if(ax==='z')o.rotation.x=PI/2;return o;};
const ball=(r,m,x,y,z,p=root)=>add(geo('s'+r,()=>new T.SphereGeometry(r,12,8)),m,x,y,z,p);
const ring=(r,w,h,m,x,y,z,p=root)=>add(geo('r'+[r,w,h],()=>{const s=new T.Shape();s.absarc(0,0,r,0,PI*2);const o=new T.Path();o.absarc(0,0,r-w,0,PI*2,true);s.holes.push(o);const g=new T.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:12});g.rotateX(-PI/2);return g;}),m,x,y,z,p);
const tris=(pos,m,p=root)=>{const g=new T.BufferGeometry(),n=pos.length/3,uv=new Float32Array(n*2);g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();for(let i=0;i<n;i++){uv[i*2]=pos[i*3]+pos[i*3+2]*.7;uv[i*2+1]=pos[i*3+1]+pos[i*3+2]*.7;}g.setAttribute('uv',new T.BufferAttribute(uv,2));return add(g,m,0,0,0,p);};
// solid from 4 bottom + 4 top corners
const hex=(q,m,p)=>{const c=[0,1,2].map(i=>q.reduce((a,b)=>a+b[i],0)/8),o=[];
  for(const f of [[0,1,2,3],[4,5,6,7],[0,1,5,4],[1,2,6,5],[2,3,7,6],[3,0,4,7]])for(const t of [[0,1,2],[0,2,3]]){const [a,b,d]=t.map(i=>q[f[i]]),u=b.map((v,i)=>v-a[i]),w=d.map((v,i)=>v-a[i]),n=[u[1]*w[2]-u[2]*w[1],u[2]*w[0]-u[0]*w[2],u[0]*w[1]-u[1]*w[0]];
    const s=n[0]*(a[0]+b[0]+d[0]-3*c[0])+n[1]*(a[1]+b[1]+d[1]-3*c[1])+n[2]*(a[2]+b[2]+d[2]-3*c[2]);s<0?o.push(...a,...d,...b):o.push(...a,...b,...d);}
  return tris(o,m,p);};
// tapered block: bottom rect [x0,x1,z0,z1] at y0, top rect at y1
const RC=[[0,2],[1,2],[1,3],[0,3]], taper=(b,t,y0,y1,m,p)=>hex([...RC.map(([i,j])=>[b[i],y0,b[j]]),...RC.map(([i,j])=>[t[i],y1,t[j]])],m,p);
// rounded body through sections [x, centreY, halfHeight, halfWidth], x ascending
const loft=(S,m,p,e=.75,n=12,z=0)=>{const f=v=>Math.sign(v)*Math.abs(v)**e,R=S.map(s=>[...Array(n)].map((_,i)=>{const a=(i+.5)/n*PI*2;return [s[0],s[1]+s[2]*f(Math.sin(a)),z+s[3]*f(Math.cos(a))];})),o=[],l=R[R.length-1];
  for(let i=0;i<R.length-1;i++)for(let j=0;j<n;j++){const k=(j+1)%n;o.push(...R[i][j],...R[i+1][j],...R[i+1][k],...R[i][j],...R[i+1][k],...R[i][k]);}
  for(let j=1;j<n-1;j++){o.push(...R[0][0],...R[0][j],...R[0][j+1]);o.push(...l[0],...l[j+1],...l[j]);}
  return tris(o,m,p);};
const bar=(a,b,w,m,p=root)=>{const A=new T.Vector3(...a),B=new T.Vector3(...b),l=A.distanceTo(B).toFixed(1),o=add(geo('k'+w+l,()=>new T.BoxGeometry(w,w,+l+.05)),m,0,0,0,p);o.position.copy(A).lerp(B,.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),B.sub(A).normalize());return o;};
const rail=(P,y,m,p=root,step=4.4,h=1.15)=>{for(let i=0;i<P.length-1;i++){const [a,b]=[P[i],P[i+1]],l=Math.hypot(b[0]-a[0],b[1]-a[1]),n=Math.max(1,Math.round(l/step));for(const k of [.55,1])bar([a[0],y+h*k,a[1]],[b[0],y+h*k,b[1]],.06,m,p);for(let j=i?1:0;j<=n;j++)bx(.07,h,.07,m,a[0]+(b[0]-a[0])*j/n,y+h/2,a[1]+(b[1]-a[1])*j/n,p);}};
const SEG={0:'abcdef',1:'bc',2:'abged',3:'abgcd',4:'fgbc',5:'afgcd',6:'afgedc',7:'abc',8:'abcdefg',9:'abcdfg'};
// each stroke of a number as [x0,x1,y0,y1]
const strokes=(str,h)=>{const t=h*.13,w=h*.52,o=[];[...str].forEach((c,i)=>{const X=i*h*.72;for(const s of SEG[c])o.push(({a:[0,w,h-t,h],d:[0,w,0,t],g:[0,w,h/2-t/2,h/2+t/2],b:[w-t,w,h/2,h],c:[w-t,w,0,h/2],f:[0,t,h/2,h],e:[0,t,0,h/2]})[s].map((v,k)=>k<2?v+X:v));});return o;};
const deckNum=(str,h,x,y,z,m,stern)=>{const g=group(x,y,z),W=(str.length-1)*h*.72+h*.52;if(stern)g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));for(const [a,b,c,e] of strokes(str,h))bx(+(b-a).toFixed(2),.22,+(e-c).toFixed(2),m,(a+b)/2-W/2,.1,h/2-(c+e)/2,g);return g;};
// ---- shared small materials (muted) ----
const white=M(0xc4c6c0),yel=M(0x8c8060),blk=M(0x202324),org=M(0x9a5834),red=M(0x74382f),glass=M(0x1c2c34,{roughness:.35}),steel=M(0x44494a,{roughness:.75}),lite=M(0x959c9a),bronze=M(0x85703f,{roughness:.55}),rub=mats.rubber,rust=M(0x7b6a59),rl=M(0x79827f);
// ---- aircraft (nose +X, wheels at y=0, true metres; scale the group) ----
const heliAt=(x,y,z,r,s,p=root)=>{const g=name(group(x,y,z,p),'aircraft');g.rotation.y=r;g.scale.set(s,s,s);return g;};
const rotor=(p,x,y,z,R,n,ch,o={})=>{const g=name(group(x,y,z,p),'rotor');cy(.35,.45,.4,8,steel,0,0,0,g);for(let i=0;i<n;i++){const h=group(0,.08,0,g);h.rotation.y=o.fold?PI+(i-(n-1)/2)*.13:(o.a||.4)+i*PI*2/n;h.rotation.z=-.02;bx(R-.8,.09,ch,blk,R/2-.4,0,0,h);bx(.8,.1,ch,yel,R-.5,0,0,h);bx(1.4,.2,.25,steel,.8,0,0,h);}return g;};
const tailRotor=(p,x,y,z,R)=>{const g=name(group(x,y,z,p),'rotor');cy(.16,.16,.4,6,steel,0,0,0,g,'z');for(let i=0;i<4;i++){const h=group(0,0,.12,g);h.rotation.z=i*PI/2+.4;bx(R,.24,.08,blk,R/2,0,0,h);}};
const wheel=(p,x,z,r=.42,top=1)=>{cy(r,r,.32,10,rub,x,r,z,p,'z');bx(.16,top,.16,steel,x,r+top/2,z*.93,p);};
const hawk=(p,c,c2,fold)=>{
  loft([[-4.6,2.1,.7,.7],[-3,1.9,1.05,1.1],[2.4,1.85,1.1,1.15],[4,1.65,.9,1],[5.1,1.4,.6,.75],[5.6,1.3,.3,.4]],c,p);
  loft([[-10.6,2.7,.26,.18],[-4,2.25,.65,.6]],c,p);loft([[-3.8,3.1,.3,.7],[-2.4,3.25,.5,1.05],[1.4,3.25,.45,.95],[2.3,2.95,.25,.6]],c2,p);
  hex([[2.6,2.1,-1.1],[4.55,1.9,-.82],[4.55,1.9,.82],[2.6,2.1,1.1],[2.2,2.9,-.8],[2.9,2.78,-.7],[2.9,2.78,.7],[2.2,2.9,.8]],glass,p);bx(1.9,.08,.12,c,3.6,2.4,0,p).rotation.z=-.5;
  for(const s of [1,-1]){bx(1.8,1.3,.1,c2,-.4,1.85,s*1.16,p);bx(.6,.5,.12,glass,-.8,2.2,s*1.19,p);bx(.6,.5,.12,glass,.1,2.2,s*1.19,p);bx(.7,.6,.12,glass,1.75,2.2,s*1.13,p);cy(.28,.34,.9,8,blk,-3.8,3.2,s*.68,p,'x');cy(.3,.3,.15,8,blk,1.3,3.3,s*.72,p,'x');wheel(p,2.3,s*1.35);bx(.9,.25,.4,c2,2.2,1.1,s*1.15,p);bx(1,.12,2,c,-10.1,2.75,s*1,p);cy(.24,.24,2,8,c2,-1.8,1.3,s*1.5,p,'x');bx(.3,.2,.6,c2,-1.8,1.4,s*1.25,p);}
  hex([[-11.4,2.5,-.13],[-9.6,2.5,-.13],[-9.6,2.5,.13],[-11.4,2.5,.13],[-12.4,4.9,-.1],[-11.4,4.9,-.1],[-11.4,4.9,.1],[-12.4,4.9,.1]],c,p);bx(.8,.4,.27,team,-11.75,4.5,0,p);
  wheel(p,-9.2,0,.3,1.7);tailRotor(p,-11.8,4.6,.25,1.5);cy(.18,.3,.8,6,steel,0,3.85,0,p);rotor(p,0,4.2,0,8.2,4,.55,{fold});};
const tug=(x,y,z,r,s,c=yel)=>{const g=group(x,y,z);g.rotation.y=r;g.scale.set(s,s,s);bx(4,.7,2,c,0,.85,0,g);bx(1.1,1,1.5,c,-.9,1.6,0,g);bx(.12,.55,1.3,glass,-.3,1.75,0,g);bx(1.2,.1,1.6,lite,-.9,2.15,0,g);for(const i of [-1.2,1.2])for(const k of [1,-1])cy(.42,.42,.32,8,rub,i,.42,k*.95,g,'z');return g;};
const rhib=(p,x,y,z,r,s)=>{const g=group(x,y,z,p);g.rotation.y=r;g.scale.set(s,s,s);loft([[-3.8,.6,.5,.9],[2,.6,.55,1],[4.2,.85,.25,.2]],steel,g);for(const k of [1,-1])loft([[-4,.95,.3,.3],[2,.95,.32,.32],[4,1.15,.18,.18]],blk,g,1,8,k*1);bx(6,.15,1.6,lite,-.8,1,0,g);bx(1,1,.8,lite,-.4,1.5,0,g);bx(.1,.4,.7,glass,.12,2,0,g);bx(.5,1,.7,blk,-4,1.1,0,g);for(const k of [-.75,.75])bx(.1,1.4,.1,steel,-2.7,1.7,k,g);bx(.3,.1,1.6,org,-2.7,2.4,0,g);return g;};
// remote gun mount
const gun=(x,y,z,r,s,c)=>{const b=group(x,y,z);b.scale.set(s,s,s);cy(1.1,1.25,.6,12,c,0,.3,0,b);const t=name(group(0,.6,0,b),'turret');t.rotation.y=r;taper([-1.1,1,-.7,.7],[-.9,.5,-.55,.55],0,1.2,c,t);bx(.7,.08,.7,team,-.2,1.22,0,t);bx(.5,.45,.4,glass,.3,1.4,.4,t);const q=name(group(.6,.7,0,t),'barrel');q.rotation.z=.25;bx(1,.4,.4,steel,.2,0,0,q);cy(.07,.09,2.8,8,steel,1.9,0,0,q,'x');cy(.12,.12,.3,8,blk,3.2,0,0,q,'x');bx(.8,.7,.45,c,0,.6,-.9,t);bx(.8,.7,.45,c,0,.6,.9,t);return b;};
const dome=(r,x,y,z,h=1,p=root,m=lite)=>{cy(r*.5,r*.65,h,8,lite,x,y+h/2,z,p);ball(r,m,x,y+h+r*.75,z,p);};
const screw=(x,y,z,R,n,p=root)=>{const g=name(group(x,y,z,p),'propeller');cy(R*.2,R*.26,R*.6,8,bronze,0,0,0,g,'x');for(let i=0;i<n;i++){const h=group(0,0,0,g);h.rotation.x=i*PI*2/n;bx(.18,+(R*.86).toFixed(2),+(R*.5).toFixed(2),bronze,0,R*.52,0,h).rotation.y=.6;}return g;};
const windows=(x0,x1,n,y,z,w,h,fr)=>{for(let i=0;i<n;i++){const x=n>1?x0+(x1-x0)*i/(n-1):x0;if(fr)bx(w+.3,h+.3,.24,fr,x,y,z);bx(w,h,.4,glass,x,y,z);}};
const windowsX=(z0,z1,n,y,x,w,h)=>{for(let i=0;i<n;i++)bx(.4,h,w,glass,x,y,n>1?z0+(z1-z0)*i/(n-1):z0);};
const whip=(x,y,z,h,p=root)=>{cy(.2,.25,.6,6,lite,x,y+.3,z,p);cy(.05,.09,h,5,lite,x,y+h/2,z,p);};
// four-legged lattice mast with cross bracing, n bays
const lattice=(x,z,y0,y1,a,b,n,m,w=.2)=>{const P=(k,i)=>{const r=a+(b-a)*k/n;return [x+r*[1,1,-1,-1][i%4],y0+(y1-y0)*k/n,z+r*[1,-1,-1,1][i%4]];};for(let i=0;i<4;i++){bar(P(0,i),P(n,i),w*1.3,m);for(let k=0;k<n;k++){bar(P(k,i),P(k+1,i+1),w*.7,m);bar(P(k+1,i),P(k+1,i+1),w*.8,m);}}bx(b*2+.3,.2,b*2+.3,m,x,y1,z);};
// platform with railing
const deckRail=(x0,x1,z0,z1,y,m,rm)=>{bx(x1-x0,.25,z1-z0,m,(x0+x1)/2,y,(z0+z1)/2);rail([[x0,z0],[x1,z0],[x1,z1],[x0,z1],[x0,z0]].map(p=>[p[0]+(p[0]===x0?.1:-.1),p[1]+(p[1]===z0?.1:-.1)]),y+.12,rm,root,2.8,1.1);};
// louvred vent, door, ladder on a wall facing z (k = +-1)
const vent=(x,y,z,k,w,h,c)=>{bx(w,h,.3,c,x,y,z);const n=Math.round(h/.45);for(let j=0;j<n;j++)bx(w-.3,.16,.44,blk,x,y-h/2+(j+.5)*h/n,z);};
const door=(x,y,z,c,c2)=>{bx(1.3,2.3,.24,c,x,y+1.2,z);bx(.95,1.9,.4,c2,x,y+1.2,z);};
const ladder=(x,y0,y1,z,m)=>{for(const s of [-.3,.3])bx(.08,y1-y0,.4,m,x+s,(y0+y1)/2,z);for(let y=y0+.4;y<y1;y+=.6)bx(.6,.08,.44,m,x,y,z);};
// ===== TRIMARAN HULL (true 127.6 x 31.6 m, draft 4.5) =====
const D=13.3,CH=8.5,d=4.5,grey=paint(0x79848a),greyB=paint(0x6f7a7f),greyC=paint(0x808a8e),sup=paint(0x7c878c),deck=M(0x33383a),deckB=M(0x2e3335),deckC=M(0x3a3f41),bot=paint(0x5f322b),boot=M(0x1c1e1f),seam=M(0x727b7f),scuff=M(0x272b2c),gA=paint(0x69737a),gB=paint(0x59636a);
const lerpT=(T,x)=>{if(x<=T[0][0])return T[0][1];for(let i=0;i<T.length-1;i++){const [a,b]=T[i],[c,e]=T[i+1];if(x<=c)return b+(e-b)*(x-a)/(c-a);}return T[T.length-1][1];};
const HC=[[-63.4,15.3],[-40,15.8],[-10,15.8],[-3,14.9],[6,12.7],[16,10],[26,8],[36,6.1],[46,4.05],[54,2.35],[60,1],[63.8,.12]];
const ck=u=>Math.max(0,(u-24)/39.8), rk=y=>(D-y)*(y>d?.5:.62), PX=(u,y)=>u-rk(y)*ck(u)**1.3;
const hz=(u,y)=>{const c=lerpT(HC,u);if(y>=CH)return Math.max(.1,c-(y-CH)*.14*Math.min(1,c/5));
  const B=5.5*Math.min(1,Math.max(0,(63.8-u)/52))**.8, k=y<2.4?.3+.7*Math.sqrt(1-(1-Math.max(0,y)/2.4)**2):1;return Math.max(.08,Math.min(B*k*(1+.02*y),c));};
const HZ=(x,y)=>{let u=x;for(let i=0;i<5;i++)u=x+rk(y)*ck(u)**1.3;return hz(Math.min(63.8,u),y);};
const US=[-63.4,-52,-40,-25,-10,-6.5,-3,1.5,6,11,16,21,26,31,36,41,46,50,54,57,60,62,63.8];
const skin=(lv,m,uA=-63.4)=>{const o=[],q=(a,b,c,e,f)=>f?o.push(...a,...b,...c,...a,...c,...e):o.push(...a,...c,...b,...a,...e,...c),P=(u,y,s)=>[PX(u,y)+(y<CH&&u<-63?2.6:0),y,s*hz(u,y)];
  for(let i=0;i<US.length-1;i++)for(let j=0;j<lv.length-1;j++)for(const s of [1,-1])q(P(US[i],lv[j],s),P(US[i+1],lv[j],s),P(US[i+1],lv[j+1],s),P(US[i],lv[j+1],s),s>0);
  for(let j=0;j<lv.length-1;j++){q(P(-63.4,lv[j],1),P(-63.4,lv[j],-1),P(-63.4,lv[j+1],-1),P(-63.4,lv[j+1],1),false);q(P(63.8,lv[j],1),P(63.8,lv[j],-1),P(63.8,lv[j+1],-1),P(63.8,lv[j+1],1),true);}
  if(lv[0]===0)for(let i=0;i<US.length-1;i++)q(P(US[i],0,1),P(US[i+1],0,1),P(US[i+1],0,-1),P(US[i],0,-1),false);return tris(o,m);};
skin([0,.35,1,2.4,4.1],bot);skin([4.1,5],boot);skin([5,6.7],grey);
// tunnel roof: from the centre hull out to the chine
{const o=[];for(let i=0;i<US.length-1;i++)for(const s of [1,-1]){const a=US[i],b=US[i+1],A=[PX(a,6.7),6.7,s*hz(a,6.69)],B=[PX(b,6.7),6.7,s*hz(b,6.69)],C=[PX(b,CH),CH,s*hz(b,CH)],E=[PX(a,CH),CH,s*hz(a,CH)];s>0?o.push(...A,...B,...C,...A,...C,...E):o.push(...A,...C,...B,...A,...E,...C);}
 o.push(-60.8,6.7,5.6,-63.4,CH,15.3,-63.4,CH,-15.3,-60.8,6.7,5.6,-63.4,CH,-15.3,-60.8,6.7,-5.6);tris(o,greyB);}
skin([CH,10.9,D-.1],grey);
// outriggers
const AZ=13.95,ah=(x,y)=>{const e=4+y*.75,B=(y<4?.35+.95*Math.sqrt(Math.max(0,y-1)/3):1.3+(y-4)*.12),s=Math.min(1,Math.max(0,(e-x)/30));return Math.max(.06,B*(1-(1-s)**1.7));};
for(const s of [1,-1])for(const [lv,m] of [[[1,1.6,2.6,4.1],bot],[[4.1,5],boot],[[5,6.6,8.3],grey]]){const o=[],n=14,V=(i,y,k)=>{const x=-62.4+(4+y*.75+62.4)*(1-(1-i/n)**1.3);return [x,y,s*AZ+k*ah(x,y)];},q=(a,b,c,e,f)=>f?o.push(...a,...b,...c,...a,...c,...e):o.push(...a,...c,...b,...a,...e,...c);
  for(let j=0;j<lv.length-1;j++){for(let i=0;i<n;i++)for(const k of [1,-1])q(V(i,lv[j],k),V(i+1,lv[j],k),V(i+1,lv[j+1],k),V(i,lv[j+1],k),k>0);q(V(0,lv[j],1),V(0,lv[j],-1),V(0,lv[j+1],-1),V(0,lv[j+1],1),false);}
  if(lv[0]===1)for(let i=0;i<n;i++)q(V(i,1,1),V(i+1,1,1),V(i+1,1,-1),V(i,1,-1),false);tris(o,m);}
// raised patches on the upper hull side
const patch=(x0,x1,y0,y1,out,m,s,t=0)=>{const f=(x,y,k)=>[x,y,s*(HZ(x,y)+k)],a=x0+t,b=x1-t;return hex([f(a,y0,-.2),f(b,y0,-.2),f(b,y0,out),f(a,y0,out),f(x0,y1,-.2),f(x1,y1,-.2),f(x1,y1,out),f(x0,y1,out)],m);};
const both=(...a)=>{patch(...a,1);patch(...a,-1);};
const num=(str,x,y,h,m,out)=>{for(const s of [1,-1]){const w=(str.length-1)*h*.72+h*.52;for(const [a,b,c,e] of strokes(str,h))s>0?patch(x-w/2+a,x-w/2+b,y+c,y+e,out,m,s):patch(x+w/2-b,x+w/2-a,y+c,y+e,out,m,s);}};
{const X=[-63.2,-40,-10,-3,6,16,26,36,46,54,58.5,61.5];for(let i=0;i<11;i++){both(X[i],X[i+1],12.05,12.5,.09,team);both(X[i],X[i+1],8.5,8.68,.1,greyB);}}
num('24',45,8.95,2.5,blk,.07);num('24',45.14,9.09,2.5,white,.12);
for(let i=0;i<13;i++){both(-60+i*8.7,-59.92+i*8.7,8.7,12,.07,seam);}for(const y of [10.4])for(let i=0;i<5;i++)both(-63+i*20,-43+i*20,y,y+.06,.07,seam);
for(const s of [1,-1]){
  for(let i=0;i<16;i++){const x=-58+i*5.6;if(x>29)continue;if(i%3)patch(x,x+.36,11.1,11.46,.08,blk,s);else{patch(x,x+1.5,10.8,11.8,.08,seam,s);for(let k=0;k<3;k++)patch(x+.12,x+1.38,10.92+k*.3,11.06+k*.3,.13,blk,s);}}
  for(const x of [-34,-13,20,33])patch(x,x+.9,9.1,10.9,.08,greyC,s);
  // side loading door
  patch(-26,-18,8.9,11.7,.09,seam,s);patch(-25.8,-18.2,9.05,11.55,.14,greyB,s);for(let i=0;i<4;i++)patch(-24.2+i*1.7,-24.05+i*1.7,9.1,11.5,.19,seam,s);
  for(let i=0;i<8;i++)patch(-9.6,-9.1,8.8+i*.42,8.86+i*.42,.14,rl,s);
  patch(54.4,55.6,10.2,11.4,.1,blk,s);{const z=s*(HZ(55,10.6)+.14);bx(.16,1.3,.14,steel,55,10.6,z);bx(1,.22,.2,steel,55,10,z);patch(54.8,55.2,8.6,10,.08,rust,s,.12);}
  patch(58.6,59.6,11.4,11.9,.1,blk,s);patch(-61.5,-60.4,11,11.7,.1,blk,s);
  for(let i=0;i<4;i++)bx(.3,.2,.12,lite,-61.6,4.9+i*.7,s*(AZ+ah(-61.6,4.9+i*.7)));
  bx(3.2,2.6,.3,bot,-58.5,1.9,s*AZ);bx(26,.12,.7,bot,-26,1.35,s*5.1).rotation.x=s*-.5;bx(3.4,.14,1.6,bot,30,1.2,s*3.5);
  for(let i=0;i<7;i++)bx(.1,1.5,.1,seam,-56+i*8,7.3,s*(AZ+ah(-56+i*8,7.3)));
}
// ===== DECK SHEET =====
{const e=US.map(u=>[u,hz(u,D)-.02]),P=[...e.map(p=>[p[0],p[1]]),...e.slice().reverse().map(p=>[p[0],-p[1]])];K.plate(P,D-.3,D-.05,grey,root,0);K.plate(P.map(([x,z])=>[x>60?x-.7:x+(x<-60?.25:0),z*.975]),D-.1,D,deck,root,0);}
// ===== SUPERSTRUCTURE, flush with the hull sides =====
const R=20.7,B0=[[-27.5,15.05],[-9,15.05],[-2,13.95],[7,11.7],[16,9.2],[22.5,6.1],[24.5,3.2]],B1=[[-27.5,12.7],[-9.4,12.7],[-3,11.7],[4.4,9.7],[10.6,7.3],[14.6,4.6],[15.6,2.3]];
const ringP=B=>[...B.map(([x,z])=>[x,-z]),...B.slice().reverse()];K.frustum(ringP(B0),ringP(B1),D-.1,R,sup);
const sz=(x,y)=>{const k=(y-D)/(R-D);return lerpT(B0.map((p,i)=>[p[0]+(B1[i][0]-p[0])*k,p[1]+(B1[i][1]-p[1])*k]),x);};
const wp=(x0,x1,y0,y1,out,m,s)=>{const f=(x,y,k)=>[x,y,s*(sz(x,y)+k)];return hex([f(x0,y0,-.15),f(x1,y0,-.15),f(x1,y0,out),f(x0,y0,out),f(x0,y1,-.15),f(x1,y1,-.15),f(x1,y1,out),f(x0,y1,out)],m);};
K.plate(ringP(B1.map(([x,z])=>[x-(x>0?.35:-.2),z-.3])),R-.05,R+.08,deckC,root,0);
for(const s of [1,-1]){
  for(const x of [-26.4,-19,-12,-4,3,9.6])wp(x,x+.07,D+.2,R-.15,.07,seam,s);for(const [a,b] of [[-27.4,-9.3],[-9.3,-2.5],[-2.5,5.5]])wp(a,b,17,17.07,.07,seam,s);
  for(const [x,y] of [[-24,18],[-21,18],[-15,18],[-6.6,18.2],[-.6,18.4]]){wp(x,x+2,y,y+1.5,.09,seam,s);for(let i=0;i<5;i++)wp(x+.12,x+1.88,y+.12+i*.27,y+.25+i*.27,.15,blk,s);}
  for(const x of [-25.4,-10.8,6.4]){wp(x,x+1,D+.15,D+2.1,.08,seam,s);wp(x+.12,x+.88,D+.28,D+1.98,.13,greyC,s);}
  for(let i=0;i<9;i++)wp(-22.6+i*3,-22.25+i*3,16.1,16.45,.08,blk,s);
  for(let i=0;i<13;i++)wp(-17.2,-16.75,D+.4+i*.52,D+.46+i*.52,.16,rl,s);
  wp(-9,-7,D+.5,D+1.7,.3,greyC,s);wp(8.6,9.8,17.4,18.3,.25,greyC,s);wp(-20,-18.6,15,15.8,.22,greyC,s);wp(.8,3.6,14.6,16.6,.12,greyB,s);wp(1,3.4,14.8,16.4,.17,sup,s);
  wp(-27.2,-9.6,20.1,20.24,.14,rl,s);
}
// raked front: panels and small ports
{const nx=(R-D),ny=24.5-15.6,a=Math.atan2(ny,nx),g=group((24.5+15.6)/2,(D+R)/2,0);g.rotation.z=a;for(const z of [-1.7,0,1.7]){bx(.12,2.2,1.4,seam,.02,-.6,z,g);bx(.12,2,1.2,z?greyC:greyB,.07,-.6,z,g);}for(const z of [-1.2,1.2])bx(.16,.4,.5,blk,.02,2.6,z,g);bx(.12,.08,4.8,seam,.03,1.4,0,g);}
// ===== HANGAR FACE =====
for(const s of [1,-1]){const z=s*5.6;bx(.2,5.5,8.6,seam,-27.55,D+2.8,z);bx(.2,5.1,8.1,greyB,-27.65,D+2.6,z);for(let i=0;i<9;i++)bx(.12,.1,8.1,seam,-27.75,D+.35+i*.57,z);for(const k of [-4.2,4.2])bx(.3,5.4,.16,steel,-27.65,D+2.75,z+k);
  bx(.3,.18,8.8,steel,-27.65,D+5.6,z);bx(.35,.3,.7,mats.lamp,-27.7,D+6.3,z);bx(.2,2,1,seam,-27.55,D+1.1,s*11.7);bx(.25,1.7,.76,greyC,-27.6,D+1.05,s*11.7);bx(.5,.9,.9,greyC,-27.7,D+2.6,s*13.2);bx(.3,.6,.6,red,-27.65,D+.9,s*13.2);
  for(let i=0;i<4;i++)bx(.3,.12,.5,steel,-27.6,D+1.4+i*1.4,s*10.5);bx(.14,6,.14,rl,-27.6,D+3.4,s*10.5);}
bx(.4,.7,1.6,glass,-27.6,D+6.35,0);bx(.5,.12,1.9,sup,-27.7,D+6.8,0);bx(.25,2.2,1.1,seam,-27.55,D+1.2,0);bx(.3,1.9,.85,greyC,-27.6,D+1.1,0);
// ===== BRIDGE =====
const BR=[[-3.4,7.2],[6.4,7.2],[9.6,6],[12.2,3.6],[12.9,2]],off=(B,dx,dz)=>B.map(([x,z])=>[x+(x>0?dx:0),z+dz]);
K.frustum(ringP(off(BR,.6,.35)),ringP(off(BR,.2,.1)),R,R+1.15,sup);K.frustum(ringP(off(BR,.16,.04)),ringP(off(BR,-.35,-.3)),R+1.15,R+2.45,glass);K.frustum(ringP(off(BR,.1,.05)),ringP(off(BR,-.2,-.15)),R+2.45,R+2.95,sup);
{const E=off(BR,.16,.04),F=off(BR,-.35,-.3),N2=[8,3,3,1];for(const s of [1,-1]){for(let i=0;i<4;i++)for(let k=0;k<N2[i];k++){const t=k/N2[i],p=(Q,y)=>[Q[i][0]+(Q[i+1][0]-Q[i][0])*t,y,s*(Q[i][1]+(Q[i+1][1]-Q[i][1])*t)];bar(p(E,R+1.15),p(F,R+2.45),.15,sup);}bar([E[4][0],R+1.15,s*E[4][1]],[F[4][0],R+2.45,s*F[4][1]],.15,sup);bar([E[4][0],R+1.15,s*.7],[F[4][0],R+2.45,s*.7],.13,sup);
  bx(2.6,1,.25,sup,1.2,R+1.8,s*7.05);for(let i=0;i<3;i++)bx(.06,.1,.9,steel,E[4][0]-.2,R+1.3+i*.05,s*.5*i);}}
const RB=R+2.95;bx(3,.1,7.6,team,8,RB+.02,0);
rail([[9.4,-5.6],[6.2,-6.9],[-3.2,-6.9]],RB,rl,root,2.6,1);rail([[9.4,5.6],[6.2,6.9],[-3.2,6.9]],RB,rl,root,2.6,1);rail([[9.4,-5.6],[11.6,-3.5],[12.2,0],[11.6,3.5],[9.4,5.6]],RB,rl,root,2.6,1);
// ===== MAST: faceted enclosed base, platforms, pole top =====
taper([-3,4,-2.6,2.6],[-1.9,2.3,-1.3,1.3],RB,RB+4.6,sup);deckRail(-2.6,3.4,-2,2,RB+4.7,greyB,rl);taper([-1.3,1.6,-.95,.95],[-.8,.8,-.55,.55],RB+4.7,RB+7.4,sup);bx(2.4,.12,2.2,greyB,0,RB+7.4,0);
{const g=name(group(.2,RB+7.5,0),'radar');cy(.3,.42,.7,12,steel,0,.35,0,g);bx(.55,1.5,2.7,lite,.05,1.4,0,g);bx(.12,1.25,2.4,seam,.36,1.4,0,g);bx(.3,.5,1.1,steel,-.35,1.2,0,g);g.rotation.y=.5;}
{const g=name(group(2.7,RB+4.8,0),'radar');cy(.14,.18,.6,8,steel,0,.3,0,g);bx(.18,.22,2.1,lite,0,.65,0,g);}
for(const s of [1,-1]){bx(.12,.14,3.4,rl,-.6,RB+6.2,s*2.1);bar([-.6,RB+5,s*.9],[-.6,RB+6.2,s*2.8],.08,rl);for(const k of [1.9,2.8,3.7]){cy(.03,.04,1.2,5,rl,-.6,RB+6.8,s*k);bx(.24,.35,.24,seam,-.6,RB+6.3,s*k);}bx(.9,.7,.5,greyC,.6,RB+3.5,s*1.8);bx(1,.12,1.5,greyB,.3,RB+2.6,s*2.6);ball(.45,lite,.3,RB+3.05,s*2.9);bx(1.3,1,.12,seam,-.6,RB+1.4,s*2.38);bar([-2.2,RB+4.8,s*1.6],[-1.1,RB+9.6,s*.3],.07,rl);}
cy(.05,.09,4.6,6,rl,-1.1,RB+9.6,0);bx(.08,.08,1.8,rl,-1.1,RB+10.6,0);for(const s of [1,-1])cy(.03,.03,.7,5,rl,-1.1,RB+10.9,s*.8);bx(.9,.12,.9,greyB,-1.1,RB+7.5,0);
dome(.75,6.4,RB,4,.5);dome(.75,6.4,RB,-4,.5);dome(1,-6.6,R+.05,7.2,.6);dome(1,-6.6,R+.05,-7.2,.6);dome(.45,10,RB,-1.6,.4);dome(.45,10,RB,1.6,.4);
for(const s of [1,-1]){bx(.6,.5,.5,mats.lamp,10.3,RB+.5,s*3);cy(.06,.06,.6,6,steel,10.3,RB+.25,s*3);bx(1.1,.7,.8,greyC,-1.6,RB+.35,s*4.8);bx(.8,.4,.8,seam,3.2,RB+.2,s*5.2);whip(-3,RB,s*6.4,5.5);whip(-26.6,R,s*11.9,6);whip(-10,R,s*11.7,5.5);}
// ===== ROOF: uptakes, SeaRAM, rafts, vents =====
for(const s of [1,-1]){const z=s*4.6;taper([-15.6,-8.4,z-2,z+2],[-15,-9.6,z-1.55,z+1.55],R,R+2.7,sup);bx(5.55,.35,3.3,team,-12.3,R+2.45,z);bx(4.9,.12,2.6,blk,-12.3,R+2.74,z);for(let i=0;i<4;i++)cy(.36,.4,.7,12,blk,-14.1+i*1.2,R+3,z+(i%2?.55:-.55)).rotation.z=.2;
  for(const k of [1,-1])for(let i=0;i<2;i++)vent(-13.6+i*2.6,R+1.2,z+k*1.8,k,1.9,1.3,seam);}
{const b=group(-22.6,R+.05,0);cy(.95,1.1,.4,14,sup,0,.2,0,b);const t=name(group(0,.4,0,b),'turret');t.rotation.y=PI;for(const s of [1,-1])bx(.9,1.6,.25,sup,0,.75,s*.8,t);bx(.9,.6,1.1,seam,-.5,.4,0,t);const q2=name(group(0,1.4,0,t),'barrel');q2.rotation.z=.15;bx(2.6,1.05,1.35,greyC,.1,0,0,q2);for(let i=0;i<4;i++)for(let j=0;j<3;j++)bx(.08,.28,.27,seam,1.42,-.34+j*.34,-.48+i*.32,q2);cy(.42,.45,1.1,14,lite,-.35,2.4,0,t);ball(.42,lite,-.35,2.95,0,t);ball(.3,lite,.4,2.3,0,t);bx(.6,.3,.5,steel,-.3,1.9,0,t);}
for(const s of [1,-1]){rail([[-27.2,s*12.4],[-9.6,s*12.4],[-3.4,s*11.4]],R+.05,rl,root,2.8,1);for(let i=0;i<5;i++){cy(.34,.34,1.25,12,lite,-25.6+i*1.5,R+.5,s*11.6,root,'x');bx(.12,.3,.8,steel,-25.6+i*1.5,R+.2,s*11.6);}
  bx(1.5,.7,1.2,greyC,-18.4,R+.4,s*7.6);bx(1.2,.9,1.2,seam,-19,R+.45,s*3.2);cy(.3,.3,.9,10,lite,-20.6,R+.45,s*9);bx(1.1,.18,1.1,seam,-16.8,R+.12,s*10);bx(.9,.6,1.6,greyC,-4.6,R+.35,s*9.8);bx(5,.1,.16,rl,-18,R+.14,s*6);
  // remote and pintle guns
  {const b=group(-7.4,R+.05,s*10.6);cy(.4,.5,.5,12,sup,0,.25,0,b);const t=name(group(0,.5,0,b),'turret');t.rotation.y=-s*1.2;bx(.7,.55,.7,sup,0,.3,0,t);bx(.35,.35,.3,seam,0,.75,.2,t);const q2=name(group(.3,.45,0,t),'barrel');cy(.045,.05,1.7,8,steel,.9,0,0,q2,'x');bx(.7,.16,.18,steel,.1,0,0,q2);}}
rail([[-27.2,-12.4],[-27.2,12.4]],R+.05,rl,root,2.8,1);bx(1.2,.14,9,team,-26.2,R+.1,0);
for(let i=0;i<3;i++)bx(1.6,.14,1.6,greyB,-18.4+i*4.2,R+.1,0);
// ===== FOREDECK =====
{const b=group(41,D,0);cy(1.75,1.85,.28,18,greyB,0,.12,0,b);const t=name(group(0,.26,0,b),'turret');K.frustum([[-1.9,-1.15],[1,-1.35],[2.1,-.6],[2.1,.6],[1,1.35],[-1.9,1.15]],[[-1.5,-.6],[.4,-.75],[.95,-.35],[.95,.35],[.4,.75],[-1.5,.6]],0,2.2,greyC,t);bx(1.1,.06,.9,seam,-.7,2.2,0,t);bx(.06,1.2,.9,seam,-1.78,1,0,t).rotation.z=-.18;
 const q2=name(group(1.2,1.25,0,t),'barrel');q2.rotation.z=.05;bx(.9,.5,.5,steel,.3,0,0,q2);cy(.075,.1,3.7,10,steel,2.3,0,0,q2,'x');cy(.13,.13,.7,10,steel,1,0,0,q2,'x');cy(.1,.1,.24,10,blk,4.2,0,0,q2,'x');}
// strike-missile boxes: closed canisters on low racks, facing outboard
for(const s of [1,-1]){const g=group(s>0?30.2:33.2,D,s*.6);g.rotation.y=-s*1.25;bx(2.8,.3,2.1,seam,-.2,.2,0,g);const q2=group(-1.2,.75,0,g);q2.rotation.z=.3;for(const y of [0,.86])for(const z of [-.45,.45]){bx(3.7,.78,.78,greyC,1.4,y,z,q2);bx(.08,.66,.66,seam,3.28,y,z,q2);for(const x of [.2,2.5])bx(.12,.84,.84,greyB,x,y,z,q2);}for(const z of [-.7,.7])bar([1.2,.2,z],[1.4,1.1,z],.14,steel,g);}
bx(.8,.1,5,team,51.6,D+.03,0);
for(const s of [1,-1]){const P=[26,31,36,41,46,50,54,57,60].map(u=>[u,s*(hz(u,D)-.35)]);rail([[24.6,s*(hz(24.6,D)-.35)],...P],D,rl,root,2.4,1.05);
  for(const x of [49.4,56.6]){const z=s*(hz(x,D)-.75);bx(.9,.12,.36,steel,x,D+.06,z);for(const k of [-.26,.26])cy(.1,.12,.42,10,steel,x+k,D+.3,z);}
  bar([53,D+.1,s*.42],[57.6,D+.1,s*.42],.14,steel);cy(.28,.34,.55,12,seam,52.9,D+.28,s*.5);bx(.8,.5,.7,greyC,46.4,D+.25,s*1.6);cy(.16,.2,.6,10,lite,37.6,D+.3,s*3.6);ball(.18,lite,37.6,D+.66,s*3.6);
  bx(1.1,.16,1.1,seam,36.4,D+.05,s*2.1);bx(.9,.22,.9,greyB,36.4,D+.05,s*2.1);bx(1.2,.7,.8,greyC,25.6,D+.35,s*5.2);}
bx(1.3,.18,1.3,seam,46.4,D+.05,0);bx(1.1,.26,1.1,greyB,46.4,D+.05,0);cy(.04,.07,2.4,6,rl,62,D+1.1,0);rail([[60,.45],[62.4,0],[60,-.45]],D,rl,root,2,1.05);
for(let i=0;i<7;i++){const x=27+i*4.4,w=2*(hz(x,D)-.6);bx(.06,.1,+w.toFixed(1),scuff,x,D+.02,0);}
for(const s of [1,-1])bar([25,D+.04,s*3.4],[47,D+.04,s*1.9],.07,scuff);
for(let i=0;i<8;i++)bar([25.5+i*3,D+.05,-(hz(25.5+i*3,D)-1.1)],[26.8+i*3,D+.05,-(hz(26.8+i*3,D)-1.1)],.1,white),bar([25.5+i*3,D+.05,hz(25.5+i*3,D)-1.1],[26.8+i*3,D+.05,hz(26.8+i*3,D)-1.1],.1,white);
// ===== FLIGHT DECK =====
let sd=5;const rnd=()=>(sd=sd*16807%2147483647)/2147483647;const CX=-45.5;
for(let i=0;i<6;i++)for(let j=0;j<5;j++)if(rnd()<.45)bx(5.7,.06,5.7,rnd()>.5?deckB:deckC,-60+i*5.8,D+.01,-11.7+j*5.85);
for(let i=0;i<7;i++)bx(.06,.09,29,scuff,-62.9+i*5.8,D+.02,0);for(let i=0;i<6;i++)bx(35,.09,.06,scuff,-45.4,D+.02,-14.6+i*5.85);
for(let i=0;i<8;i++)bx(2+rnd()*3,.1,.22,scuff,-58+i*3.6,D+.02,(rnd()-.5)*9);
ring(7.4,.3,.13,white,CX,D,0);ring(6.6,.42,.12,team,CX,D,0);ring(2.2,.2,.13,white,CX,D,0);
for(const s of [1,-1]){bx(34.4,.13,.22,white,-45.6,D+.05,s*14.1);for(let i=0;i<8;i++)bx(1.9,.13,.2,white,-61+i*4.3,D+.05,s*8.7);}
for(const x of [-62.7,-28.8])bx(.22,.13,28.2,white,x,D+.05,0);for(let i=0;i<12;i++)bx(1.5,.13,.2,white,-61.4+i*2.8,D+.05,0);bx(.2,.13,17,white,CX,D+.05,0);
deckNum('24',2.2,-31.4,D+.03,10.6,white);bx(.9,.12,27,team,-61.6,D+.04,0);
for(let i=0;i<8;i++)for(const z of [-11.8,-5,5,11.8])cy(.13,.13,.1,8,seam,-60+i*4.2,D+.01,z);
for(const s of [1,-1])for(let i=0;i<9;i++){const x=-61.4+i*3.9;bx(3.7,.06,1.3,i%2?steel:seam,x,D-.32,s*15.5).rotation.x=s*-.18;bx(3.9,.07,.07,rl,x,D-.2,s*16.1);bx(.07,.07,1.4,rl,x+1.9,D-.28,s*15.5);if(i%2)bx(.2,.16,.16,mats.lamp,x,D+.06,s*14.6);}
for(let i=0;i<7;i++){const z=-12.6+i*4.2;bx(1.2,.06,4,i%2?steel:seam,-64,D-.32,z);bx(.07,.07,4.2,rl,-64.6,D-.26,z);}
// ===== STERN =====
{const X=-63.45;bx(.2,3.8,9.4,seam,X,10.7,0);const r=group(X-.1,8.9,0);r.name='ramp';bx(.2,3.4,8.8,greyB,-.05,1.8,0,r);for(let i=0;i<6;i++)bx(.14,.1,8.8,seam,-.13,.4+i*.56,0,r);for(const s of [1,-1])bx(.3,3.5,.2,steel,-.08,1.8,s*4.4,r);
 for(const s of [1,-1]){bar([X-.1,12.6,s*3.4],[X-1,12.6,s*3.4],.3,steel);bar([X-.9,12.6,s*3.4],[X-.9,10.2,s*3.4],.07,blk);bx(.2,1.9,1,seam,X,10,s*6.6);bx(.26,1.6,.76,greyC,X,10,s*6.6);
  for(let i=0;i<2;i++){bx(.2,1.2,1.7,seam,X,11.2,s*(9.2+i*2.6));for(let k=0;k<4;k++)bx(.28,.12,1.45,blk,X,10.8+k*.27,s*(9.2+i*2.6));}bx(.24,.6,.9,blk,X,9.5,s*13);bx(.24,.3,.4,mats.lamp,X,12.4,s*8);}
 const g=group(X-.02,9.4,11.6);g.quaternion.setFromRotationMatrix(new T.Matrix4().makeBasis(new T.Vector3(0,0,1),new T.Vector3(-1,0,0),new T.Vector3(0,-1,0)));for(const [a,b,c,e] of strokes('24',1))bx(+(b-a).toFixed(2),.24,+(e-c).toFixed(2),white,(a+b)/2-.62,.02,.5-(c+e)/2,g);
 // four waterjets under the centre transom
 for(const z of [-3.75,-1.3,1.3,3.75]){bx(.9,1.9,2,steel,-61,2.8,z);const o=ring(.85,.16,1.7,steel,-61.2,2.8,z);o.rotation.z=PI/2;const p=name(group(-62.2,2.8,z),'propeller');cy(.16,.2,1.4,8,bronze,.4,0,0,p,'x');for(let k=0;k<5;k++){const h=group(0,0,0,p);h.rotation.x=k*PI*.4;bx(.1,.56,.34,bronze,0,.4,0,h).rotation.y=.6;}bx(1.1,.12,1.5,steel,-62.4,3.75,z);for(const k of [-.75,.75])bx(1,.5,.1,steel,-62.4,3.45,z+k);}}
// ===== AIRCRAFT AND DECK GEAR =====
hawk(heliAt(CX+1,D+.02,0,0,1.02),gA,gB);
{const p=heliAt(-32.6,D+.02,-8.6,.12,1);loft([[-1.8,1.25,.35,.35],[-.6,1.25,.6,.55],[1.2,1.15,.55,.5],[2.2,.95,.2,.2]],gA,p,.8,10);loft([[-4.6,1.55,.09,.09],[-1.4,1.4,.24,.2]],gA,p,1,8);loft([[-1,1.75,.15,.25],[.2,1.8,.25,.32],[1,1.6,.12,.2]],gB,p,.8,8);ball(.24,blk,1.6,.6,0,p);
 for(const s of [1,-1]){bx(2.6,.08,.1,steel,.2,.06,s*.75,p);for(const x of [-.5,.9])bar([x,.06,s*.75],[x,.9,s*.35],.07,steel,p);}bx(.7,.9,.06,gA,-4.5,1.9,0,p);bx(.4,.05,1.3,gA,-3.9,1.6,0,p);cy(.06,.1,.6,8,steel,0,2.2,0,p);const g=name(group(0,2.5,0,p),'rotor');cy(.14,.16,.14,8,steel,0,0,0,g);for(const a of [0,PI]){const h=group(0,0,0,g);h.rotation.y=a+.1;bx(3.9,.05,.22,blk,2,0,0,h);}
 const t=name(group(-4.6,1.7,.1,p),'rotor');bx(1.2,.1,.04,blk,0,0,.05,t);}
tug(-30.6,D+.02,3.4,1.9,.8);for(let i=0;i<4;i++)bx(.9,.7+.2*(i%2),.9,[greyC,seam,lite,greyB][i],-29.2,D+.36,-1.6+i*-1.1);
}});
