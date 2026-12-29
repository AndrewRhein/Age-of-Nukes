// Preserve the gallery pose by default. The game baker uses the underlying presidential rig.
function worldLeader(spec){
  const {pose,coat,tie,cut,complexion,width,build,smile}=spec;
  const details=new Set(spec.details.split(' ')),has=k=>details.has(k);
  const lady=has('lady');
  const skin={
    fair:0xe6b18b,pink:0xe3a182,warm:0xda9c6d,tan:0xc98a61,
    brown:0xb57650,bronze:0xaf6944,deep:0x854c31
  }[complexion];
  const hair={
    black:0x241f20,brown:0x543529,gray:0xa69d92,snow:0xe6e3d9,
    sand:0x927456,blond:0xe9c368,gold:0xc18743
  }[spec.hair];
  function tone(hex,k){
    const byte=n=>Math.max(0,Math.min(255,Math.round((hex>>n&255)*k)));
    return byte(16)<<16|byte(8)<<8|byte(0);
  }
  function stance(J,arm){
    const hand=(s,grip,extended=[])=>{
      const p=s===1?'r_':'l_';
      for(const f of ['index','middle','ring','pinky']){
        const a=extended.includes(f)?.045:grip;
        J[p+f].rotation.set(s*a,0,0);
        J[p+f+'2'].rotation.x=s*a;
      }
    };
    if(['victory','fist','bless'].includes(pose)){
      arm(1,[.22,1.525,.382],[-.3,-1,.58],[0,-1.36,3.02]);
      hand(1,1.42,pose==='fist'?[]:['index','middle']);
      if(pose==='victory'){J.r_index.rotation.z=.28;J.r_middle.rotation.z=-.32;}
    }
    if(pose==='prayer'||pose==='diamond'){
      const prayer=pose==='prayer';
      for(const s of [-1,1]){
        arm(s,[.31,prayer?1.28:1.095,s*(prayer?.036:.170)],[0,-1,s*.7],
          prayer?[0,0,2.91]:[s*1.27,0,.11]);
        hand(s,prayer?.04:.19);
      }
    }
    if(pose==='heart')arm(1,[.215,1.298,.04],[0,-1,.75],[1.74,0,-.18]);
    if(pose==='guard')for(const s of [-1,1]){
      arm(s,[s>0?.39:.281,s>0?1.33:1.45,s*.184],[0,-1,.15*s],[0,0,2.47]);
      hand(s,1.51);
    }
    if(pose==='saw'||pose==='book'||pose==='mittens'){
      for(const s of [-1,1]){
        const height=pose==='mittens'?(s>0?1.32:1.20):pose==='saw'?(s>0?1.23:1.14):1.15;
        arm(s,[.302,height,s*.19],[-.05,-1,s*.49],[1.53*s,0,.19]);
        hand(s,.88);
      }
    }
    if(pose==='mic'){
      arm(1,[.28,1.4,.058],[0,-1,.37],[0,.25,2]);
      arm(-1,[.15,1.577,-.45],[0,-1,-.8],[0,0,3.1]);
      hand(-1,1.3);hand(1,1.04);
    }
    if(pose==='orb')arm(-1,[.29,1.185,-.23],[0,-1,-.36],[0,.15,1.41]);
    if(pose==='case'||has('bag')){
      arm(-1,[.068,.917,-.303],[0,-1,-.45],[0,.55,.19]);hand(-1,1.15);
    }
    if(lady){
      for(const s of ['r_','l_'])J[s+'hand'].scale.setScalar(.98);
    }
  }
  function finish({THREE,root,J,A,M,cloth,curve,lathe,C,ell,rbox,V,uni,lapel,shadow,skin,shirt,bootM,base,deep,lit,lock}){
    const head=J.head;
    const original=new Set(root.children);
    const carried=new THREE.Group();
    carried.name='accessory';
    const cache=new Map(),paint=c=>{
      if(typeof c!=='number')return c;
      if(!cache.has(c))cache.set(c,cloth(c));
      return cache.get(c);
    };
    const gold=M(0xe8b54b,{metalness:.24,roughness:.46}),black=0x171923,white=0xfff9e8,
      silver=0xc9d5e1,red=0xc12734,blue=0x214688;
    const group=(parent,x,y,z)=>{
      const o=new THREE.Group();parent.add(o);o.position.set(x,y,z);return o;
    };
    const add=(parent,geo,c,x,y,z)=>A(geo,paint(c),x,y,z,parent);
    const egg=(p,c,x,y,z,l,h,w)=>add(p,ell(l,h,w,16,10),c,x,y,z);
    const box=(p,c,x,y,z,l,h,w,r=.004)=>add(p,rbox(l,h,w,r),c,x,y,z);
    const disk=(p,c,x,y,z,r,h,top=r)=>add(p,C(r,h,28,top),c,x,y,z);
    const line=(p,c,r,points,n=12)=>curve(p,points,r,paint(c),n);
    const band=(p,c,x,y,z,r,h,depth=1)=>disk(p,c,x,y,z,r,h).scale.x=depth;
    const badge=(p,c,x,y,z,r)=>disk(p,c,x,y,z,r,.009).rotateZ(Math.PI/2);
    const coatShell=(c,hem,radius,waist=.225)=>{
      const g=lathe([[.001,hem],[radius,hem],[radius-.012,hem+.05],[waist,.96],[.213,1.32],[.159,1.461],[.074,1.51],[.001,1.516]],32);
      return add(root,g.scale(.796,1,1),c,0,0,0);
    };
    const ribbon=(c,points,w,offset=0)=>{
      const v=[],ind=[];
      for(const [x,y,z] of points){
        const n=v.length/3;
        v.push(x,y,z+offset-w/2,x+.006,y,z+offset,x,y,z+offset+w/2);
        if(n)for(let i=n;i<n+2;i++)ind.push(i-3,i,i+1,i-3,i+1,i-2);
      }
      const g=new THREE.BufferGeometry();
      g.setAttribute('position',new THREE.Float32BufferAttribute(v,3));
      g.setIndex(ind);g.computeVertexNormals();
      const m=paint(c).clone();m.side=THREE.DoubleSide;add(root,g,m,0,0,0);
    };
    // Recolour the *actual* trouser and arm meshes, keeping their seams.
    function dress(bone,c){
      bone.traverse(o=>{
        if(o.isMesh&&(o.material===uni||o.material===lapel))o.material=paint(c);
      });
    }
    for(const s of ['r_','l_']){
      if(has('lady')||has('vest')||has('parka')||has('print')||has('maple')||has('stars'))
        dress(J[s+'thigh'],has('vest')?white:has('skirt')?0xcea284:0x292733);
      if(has('vest'))dress(J[s+'upperarm'],white);
      if(lady){
        J[s+'foot'].scale.set(.86,1,.88);
        egg(head,gold,.003,.035,s==='r_'?.096:-.096,.009,.013,.009);
      }
    }
    if(has('skirt'))coatShell(uni,.51,.267);
    if(has('longcoat')||has('vest'))coatShell(uni,.686,.285);
    if(lady&&!has('sari')){
      ribbon(shirt,[[.165,1.18,0],[.171,1.33,0],[.139,1.435,0],[.084,1.503,0]],.102);
      for(const s of [-1,1])line(root,lapel,.025,[[.17,1.18,s*.021],[.17,1.32,s*.074],[.112,1.466,s*.101],[.028,1.49,s*.065]]);
      for(let i=0;i<3;i++)badge(root,gold,.171,1.155-.079*i,.013,.013);
    }
    if(has('bow')){
      for(const s of [-1,1])egg(root,black,.155,1.448,s*.043,.022,.042,.047).rotation.x=s*.42;
      egg(root,black,.18,1.449,0,.024,.026,.026);
      for(let i=-2;i<=2;i++)egg(root,white,.18,1.45+.013*(i%2),i*.031,.004,.005,.005);
    }
    if(has('pearls')||has('necklace')){
      for(let i=0;i<=18;i++){
        const a=i*Math.PI/18;
        egg(root,has('pearls')?white:gold,.057+.127*Math.sin(a),1.48-.148*Math.sin(a),.121*Math.cos(a),.012,.012,.012);
      }
      if(has('brooch'))for(let j=0;j<6;j++)egg(root,silver,.146,1.346+.023*Math.cos(j),-.166+.024*Math.sin(j),.014,.016,.016);
    }
    if(has('bald')||has('wildwire')){
      for(const s of [-1,1]){
        egg(head,base,-.039,.106,.073*s,.057,.044,.018);
        for(let i=0;i<12;i++){
          const f=i/11,m=has('wildwire')?.047:.006;
          lock([[.021,.108+.029*f,s*.081],[-.014,.135+.021*f,s*(.09+m)],[-.079,.075+.052*f,s*.058]],.009,i%2?lit:base);
        }
      }
      egg(head,base,-.078,.092,0,.029,.059,.073);
      if(has('wildwire'))for(const s of [-1,1])for(let j=0;j<12;j++){
        const f=j/11;
        lock([[.035,.135,s*.072],[.01,.171+f*.028,s*.095],[-.037,.168,s*(.131+f*.03)],[-.101,.114+f*.081,s*.099]],.009,j%2?base:lit);
      }
      if(has('portwine'))for(const [x,y,z,r] of [[.061,.185,.018,.024],[.075,.168,.033,.02],[.086,.158,.014,.016],[.054,.189,.041,.014]])
        egg(head,0xa23b45,x,y,z,r*.8,r,r);
    }
    if(has('bob')||has('bouffant')){
      for(const s of [-1,1]){
        egg(head,base,-.025,.091,s*.082,.079,.102,.033);
        for(let j=0;j<9;j++){
          const f=j/8;
          lock([[.055-.126*f,.175,s*.046],[.07-.145*f,.118,s*.092],[.042-.115*f,.039,s*.099],[.014-.09*f,.012,s*.094]],.023,j%3?base:lit);
        }
      }
      egg(head,deep,-.066,.085,0,.056,.111,.092);
    }
    if(has('streak'))for(let j=0;j<7;j++)lock([[.096,.147,.062-.006*j],[.087,.207,.037-.004*j],[.016,.256,.055-.006*j],[-.078,.19,.062]],.011,paint(j%2?silver:white));
    if(has('tufts')||has('mop')){
      const mop=has('mop');
      egg(head,base,-.005,.171,0,.119,.084,.109);
      for(let j=0;j<45;j++){
        const a=j*2.39996,x=Math.cos(a),z=Math.sin(a),w=Math.sin(3.1*j);
        const end=(mop?.099:.112)+.018*w+(mop?.085:.049)*Math.max(0,x);
        if(mop)egg(head,j%5?base:deep,.093*x,.157+.035*w+.041*Math.max(0,x),.098*z,.037,.037,.038);
        lock([[.019*x,.239,.027*z],[.071*x+.016,.248+.021*w,.072*z],[.118*x,.186+.021*w,.116*z],[.132*x+.026*w,end,.121*z]],mop?.017:.015,[lit,base,base,deep][j%4]);
      }
    }
    if(has('flat')){
      box(head,black,-.008,.18,0,.204,.088,.163,.024);
      for(let j=-6;j<=6;j++){
        const z=j*.012;
        lock([[.091,.149,z],[.092,.207,z],[.039,.231,z],[-.068,.223,z],[-.104,.17,z]],.012,j%3?base:deep);
      }
    }
    if(has('beard')||has('longbeard')||has('stubble')){
      const long=has('longbeard'),short=has('stubble'),length=long?.087:short?.019:.044;
      for(const s of [-1,1]){
        for(let i=0;i<15;i++){
          const f=i/14,z=.084*Math.sin(f*1.5)*s,x=.099*Math.cos(f*1.5);
          lock([[x,.006+.068*f*f,z],[x+.01,-.006+.054*f*f,z],[x+.006,-length*(1-f*.69),z*.73]],short?.008:.014,[base,deep,base,lit][i%4]);
        }
        line(head,deep,short?.005:.008,[[.105,.032,0],[.104,.029,s*.021],[.094,.018,s*.035]]);
      }
    }
    // Headwear. The brim, crown and decorations are separate forms so
    // the identity still reads when the figure faces away from the camera.
    if(has('hat')||has('bowler')){
      const formal=has('hat'),color=formal?uni:black;
      band(head,color,.006,.196,0,formal?.176:.134,.016,1.07);
      if(formal){
        disk(head,color,0,.233,0,.115,.078,.109);
        disk(head,lapel,0,.211,0,.117,.019);
        for(let i=0;i<6;i++)egg(head,i%2?white:0xefe3ab,.088+.028*Math.cos(i),.227,.088+.029*Math.sin(i),.024,.023,.017);
        egg(head,0xf5b22f,.103,.239,.099,.023,.019,.022);
      }else{
        egg(head,black,0,.196,0,.11,.093,.105);
        disk(head,0x484145,0,.209,0,.11,.023);
      }
    }
    if(has('crown')){
      disk(head,gold,0,.199,0,.119,.043,.133);
      egg(head,0x751644,0,.235,0,.121,.074,.12);
      for(let i=0;i<12;i++){
        const t=i*Math.PI/6,x=.128*Math.cos(t),z=.128*Math.sin(t);
        egg(head,i%2?red:0x1487b9,x,.205,z,.014,.014,.014);
        if(i%3===0)line(head,gold,.012,[[x,.213,z],[x,.273,z],[x*.64,.302,z*.64],[0,.314,0]]);
        egg(head,white,x,.225,z,.009,.009,.009);
      }
      egg(head,gold,0,.324,0,.025,.022,.025);
      box(head,gold,0,.362,0,.016,.067,.014);
      box(head,gold,0,.37,0,.016,.014,.046);
      for(const s of [-1,1])egg(head,0xd99170,0,.076,s*.101,.019,.043,.017);
    }
    if(has('cape')){
      egg(root,0x971532,-.19,.904,0,.142,.678,.40);
      for(const s of [-1,1]){
        line(root,white,.049,[[-.28,.294,s*.344],[-.14,1.108,s*.338],[.039,1.47,s*.258],[.165,1.352,0]]);
        for(let j=0;j<6;j++)egg(root,black,.081,1.473-.107*j/6,s*(.232-.033*j),.009,.014,.01);
      }
      egg(root,gold,.33,1.263,-.255,.105,.105,.105);
      box(root,gold,.33,1.401,-.255,.024,.102,.023);
      box(root,gold,.33,1.421,-.255,.024,.021,.085);
    }
    if(has('beret')){
      egg(head,0xb9132d,0,.193,0,.132,.058,.148).rotation.x=-.16;
      badge(head,gold,.125,.2,.018,.024);
    }
    if(has('cap')||has('visor')){
      const dress=has('visor'),color=dress?0x795736:uni;
      disk(head,color,0,.194,0,.111,dress?.082:.065,dress?.146:.109);
      egg(head,dress?black:shadow,.107,.163,0,.083,.012,.101);
      if(dress)disk(head,gold,0,.172,0,.123,.018);
      badge(head,gold,dress?.13:.111,.20,0,.016);
    }
    if(has('veil')||has('ghutra')||has('keffiyeh')){
      const veil=has('veil'),weave=has('keffiyeh')?black:red;
      egg(head,white,-.021,.171,0,veil?.132:.142,veil?.096:.098,veil?.126:.134);
      egg(root,white,-.084,1.56,0,.171,.29,.224);
      for(const s of [-1,1]){
        const tail=has('keffiyeh')&&s<0?.953:1.28;
        const path=[[.021,1.849,s*.078],[.075,1.724,s*.157],[.048,1.53,s*.192],[.112,1.405,s*.248],[.151,tail,s*.274]];
        line(root,white,veil?.043:.058,path);
        if(!veil){
          for(let i=0;i<4;i++)line(root,weave,.006,path.map(([x,y,z])=>[x+.052,y,z+s*(i-1.5)*.019]));
          for(let i=0;i<10;i++){
            const f=i/10;
            line(root,weave,.005,[[.103+.091*f,1.703-f*.374,s*(.121+.117*f)],[.113+.087*f,1.69-f*.374,s*(.177+.112*f)]]);
          }
        }
      }
      if(!veil){
        for(let j=-5;j<=5;j++){
          const t=j*.018;
          const y=.268-t*t*2.46;
          line(head,weave,.006,[[.103,.211,t],[.057,y-.014,t],[-.023,y,t],[-.094,y-.021,t],[-.144,.185,t]]);
        }
        for(const h of [.193,.216])band(head,black,-.011,h,0,.14,.019,1.07);
      }
    }
    if(has('turban')){
      egg(head,black,0,.19,0,.132,.09,.13);
      for(let i=0;i<5;i++)disk(head,i%2?0x29262d:black,0,.159+.02*i,0,.136-i*.003,.029).rotation.x=i%2?.14:-.14;
    }
    if(has('cigar')){
      line(head,0x623820,.011,[[.1,.022,.019],[.151,.015,.043],[.194,.016,.067]]);
      egg(head,0xff7e33,.194,.016,.067,.011,.011,.011);
    }
    if(has('bag')||has('dispatch')){
      const brief=has('dispatch'),c=brief?0xa42d27:black;
      const bag=group(carried,.066,.652,-.325);
      box(bag,c,0,0,0,brief?.436:.318,.24,.127,.021);
      box(bag,brief?0xd34c34:0x353239,0,.074,-.062,brief?.43:.312,.086,.019);
      line(bag,black,.014,[[.086,.108,0],[.068,.189,0],[-.063,.189,0],[-.093,.108,0]]);
      box(bag,gold,0,.028,-.078,.063,.029,.01);
    }
    if(has('tricolor')||has('brazil')||has('sari')){
      const sari=has('sari');
      if(sari)coatShell(0xe2d9b9,.116,.31);
      const path=[[.18,.934,.165],[.218,1.029,.114],[.23,1.22,0],[.176,1.407,-.12],[.065,1.468,-.189]];
      const colors=sari?[0x922639,0xeee2bf,0xe49c35]:has('brazil')?[0x166d37,0xffd53d,0x166d37]:[blue,white,red];
      colors.forEach((m,i)=>ribbon(m,path,sari?.074:.044,(i-1)*(sari?.071:.042)));
      if(!sari){
        badge(root,gold,.222,1.067,.087,.05);
        badge(root,blue,.233,1.067,.087,.03);
      }
    }
    if(has('judo')){
      for(const s of [-1,1])line(root,white,.032,[[.038,1.478,.101*s],[.176,1.346,.08*s],[.201,1.207,0],[.178,1.008,-.111*s]]);
      band(root,black,0,1.024,0,.235,.079,.86);
      for(const s of [-1,1])box(root,black,.212,.92,s*.044,.022,.234,.044).rotation.x=-s*.34;
      egg(root,black,.218,1.031,0,.048,.041,.042);
    }
    if(has('military')||has('tunic')||has('sweater')||has('vest')||has('print')||has('maple')){
      band(root,lapel,0,1.481,0,.115,.068,.89);
      if(!has('sweater'))for(let i=0;i<6;i++)
        badge(root,has('military')?gold:weltColor(),.165,1.387-.078*i,0,.012);
      if(has('military')||has('tunic')){
        for(const s of [-1,1]){
          box(root,uni,.142,1.307,s*.126,.027,.102,.118,.012).rotation.y=-s*.53;
          box(root,lapel,.155,1.342,s*.127,.029,.033,.127).rotation.y=-s*.53;
          if(has('military'))box(root,has('medals')?gold:shadow,.022,1.465,s*.181,.098,.022,.177);
        }
      }
      if(has('redpin'))badge(root,red,.157,1.39,-.109,.021);
      if(has('stars'))for(let j=0;j<7;j++)badge(root,white,.166,1.34+.028*Math.sin(j*.52),-.183+j*.024,.009);
      if(has('medals'))for(let j=0;j<5;j++){
        box(root,[red,blue,white][j%3],.174,1.363,-.067-.03*j,.016,.063,.028);
        badge(root,gold,.185,1.32,-.067-.03*j,.018);
      }
      if(has('print')){
        // Paint a woven pattern on a close-fitting shell rather than
        // enlarging the torso with separate raised motifs.
        const palette=[0xd88423,0x1e4838,0xb04126,0xf7c049,0x234642,0xd54b27];
        for(let row=0;row<13;row++){
          const y=.89+.041*row;
          const width=.232+.037*Math.abs(y-1.084)/.29;
          const b=lathe([[width,y],[width+.001,y+.042]],48);
          const colors=palette.map(paint);
          b.clearGroups();
          for(let i=0;i<48;i++){
            const v=Math.abs((i%8)-4);
            const q=row%6;
            const slot=q===0?1:q===3?3:(v+q)%6;
            b.addGroup(i*6,6,slot);
          }
          b.scale(.75,1,1);
          // Preserve single-material meshes for the kit exporter.
          for(let k=0;k<colors.length;k++){
            const indices=[];
            for(const g of b.groups)if(g.materialIndex===k)for(let i=g.start;i<g.start+6;i++)indices.push(b.index.getX(i));
            if(!indices.length)continue;
            const part=b.clone();part.clearGroups();part.setIndex(indices);
            add(root,part,colors[k],0,0,0);
          }
        }
      }
    }
    function weltColor(){return tone(coat,1.4);}
    if(has('sweater')||has('maple')){
      const z=has('maple')?0:-.104;
      if(has('maple')){
        for(const a of [-1.18,-.58,0,.58,1.18]){
          const y=Math.cos(a)*.064,v=Math.sin(a)*.064;
          egg(root,white,.186,1.25+y,z+v,.014,.082,.033).rotation.x=a;
        }
        box(root,white,.18,1.203,0,.014,.136,.015);
      }else{
        box(root,blue,.158,1.355,z,.018,.035,.118);
        box(root,0xfad338,.158,1.323,z,.018,.033,.118);
      }
    }
    if(has('pope')||has('monk')||has('robe')||has('bisht')){
      const papal=has('pope'),monk=has('monk'),trim=has('bisht');
      coatShell(uni,.126,.328);
      if(papal){
        egg(head,white,-.025,.204,0,.079,.026,.075);
        add(root,lathe([[.313,1.341],[.316,1.352],[.294,1.454],[.087,1.514]],30).scale(.72,1,1),white,0,0,0);
        band(root,white,0,1.51,0,.114,.066);
        band(root,white,0,1.033,0,.243,.083,.84);
        line(root,0x686872,.008,[[.122,1.512,.103],[.239,1.365,.065],[.237,1.246,0],[.239,1.365,-.065],[.122,1.512,-.103]]);
        box(root,0x575763,.239,1.17,0,.021,.193,.032);
        box(root,0x575763,.239,1.2,0,.021,.031,.138);
        for(let i=0;i<8;i++)badge(root,0xcac2b0,.187,.946-i*.072,0,.012);
      }else if(monk){
        ribbon(0xf3a11d,[[.213,.78,.145],[.225,1.12,.027],[.198,1.4,-.128],[.06,1.492,-.165]],.284);
        for(let i=0;i<4;i++)line(root,0xffb622,.028,[[.186,.92,.149],[.214,1.15+i*.033,-.046],[.153,1.4+i*.02,-.173],[-.071,1.433,-.197]]);
      }else{
        egg(root,trim?black:0x292424,-.141,.835,0,.153,.692,.358);
        for(const s of [-1,1]){
          const pts=[[.132,.224,s*.259],[.125,.724,s*.189],[.166,1.221,s*.155],[.066,1.474,s*.158]];
          line(root,trim?black:0x57453d,.103,pts);
          line(root,trim?gold:0x886d52,.018,pts.map(([x,y,z])=>[x+.091,y,z-.042*s]));
        }
      }
    }
    if(has('book')){
      box(carried,0x185b49,.322,1.17,0,.066,.289,.29,.012);
      badge(carried,gold,.359,1.17,0,.056);
      badge(carried,0x1d6148,.364,1.17,0,.044);
    }
    if(has('parka')){
      band(root,0x413636,0,1.461,0,.193,.081,.81);
      for(const s of [-1,1]){
        const y=s>0?1.322:1.199;
        egg(carried,0x8d6648,.317,y,s*.105,.076,.067,.151);
        for(let j=0;j<3;j++)egg(carried,j===1?0x47393b:0xe8d8af,.325,y,s*(.124+j*.032),.077,.068,.022);
      }
    }
    if(has('mic')){
      line(carried,black,.023,[[.325,1.346,.068],[.301,1.476,.046],[.225,1.575,.025]]);
      box(carried,white,.284,1.49,.043,.08,.077,.082);
      egg(carried,0x36373b,.224,1.571,.024,.051,.06,.051);
    }
    if(has('saw')){
      const saw=group(carried,.316,1.012,0);
      saw.rotation.x=.19;
      box(saw,0xe75816,0,0,0,.208,.214,.411,.03);
      box(saw,0x292728,.102,0,.036,.031,.145,.24,.009);
      for(let j=-3;j<=3;j++)box(saw,0x6a625b,.119,0,.037+j*.031,.007,.104,.01);
      for(const s of [-1,1])line(saw,black,.022,[[0,.044,s*.18],[-.012,.163,s*.194],[.03,.204,s*.106],[.056,.093,s*.065]]);
      box(saw,black,0,0,.496,.043,.15,.677,.018);
      box(saw,silver,.011,0,.498,.038,.124,.677,.018);
      disk(saw,silver,0,0,.829,.064,.036).rotation.z=Math.PI/2;
      for(let j=0;j<15;j++)for(const s of [-1,1])box(saw,black,0,.074*s,.217+.043*j,.041,.024,.026);
    }
    if(carried.children.length)root.add(carried);
    if(typeof keepLeaderRig!=='undefined' && keepLeaderRig){
      // Tailoring is authored in world coordinates. Bind it once in the
      // resting pose so badges and garments follow the body during a fall.
      root.updateMatrixWorld(true);
      for(const piece of [...root.children]){
        if(original.has(piece))continue;
        if(piece===carried){J.chest.attach(piece);continue;}
        const bounds=new THREE.Box3().setFromObject(piece);
        const center=bounds.getCenter(new THREE.Vector3());
        (center.y<1.05?J.hips:J.chest).attach(piece);
      }
      return;
    }
    // Freeze the display mesh in world space. Gallery entries hold no
    // joints, gesture controls, skin weights or animation data.
    root.updateMatrixWorld(true);
    const pieces=[];
    root.traverse(o=>{if(o.isMesh)pieces.push(o);});
    for(const m of pieces){
      m.geometry=m.geometry.clone().applyMatrix4(m.matrixWorld);
      m.position.set(0,0,0);m.scale.set(1,1,1);m.quaternion.identity();
    }
    root.clear();
    for(const m of pieces)root.add(m);
  }
  return presidentModel({
    pose,cut,tie:tie||0,stance,finish,plain:!tie,glasses:has('shades')?'aviator':has('wire')?'wire':'',
    head:[1.31,1.25,width],smile,jaw:lady?.84:.77+.22*width,ears:has('crown')?1.4:1,
    nose:lady?.9:1.05,bulk:build,brow:tone(hair,.61),lip:lady?0xb54946:tone(skin,.68),
    suit:[coat,tone(coat,1.18),tone(coat,1.37),tone(coat,.56)],
    skin:[skin,tone(skin,.81),tone(skin,1.11),tone(skin,.93)],
    hair:[tone(hair,.62),hair,tone(hair,1.25)]
  });
}
