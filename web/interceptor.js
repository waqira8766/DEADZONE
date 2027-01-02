// Unit 07. Metres, +Z forward; the suspension moves independently of the contact patches.
export function interceptor(T,scene){
  const {PI,sin,cos,abs,min,max,hypot}=Math,clamp=(x,a,b)=>max(a,min(b,x));
  const root=new T.Group(),body=new T.Group();
  root.name='Interceptor 07';root.visible=false;root.add(body);scene.add(root);
  const sides=[-1,1],track=.842,radius=.375,front=1.16,rear=-1.34,axles=[rear,front];
  const black=0x0d141a,iron=0x233038,gun=0x41535b,edge=0x829497,
    paint=0x34565c,chine=0x54747a,glass=0x102a37,sky=0x285065,
    orange=0xff762f,ivory=0xefe6c9,ice=0xc5faff,red=0xff392d,amber=0xffa027;

  // Duplicate vertices only at panel seams, so the bevels keep their hard normals.
  function batch(){
    const pos=[],rgb=[],idx=[],tint=new T.Color();
    const v=new T.Vector3(),axis=new T.Vector3(0,0,1),q=new T.Quaternion();
    function face(color,...points){
      const base=pos.length/3;
      tint.setHex(color);
      for(const p of points){
        pos.push(...p);rgb.push(tint.r,tint.g,tint.b);
      }
      for(let i=2;i<points.length;i++)idx.push(base,base+i-1,base+i);
    }
    function block(x,y,z,w,h,l,color,rotation){
      const p=[];
      for(let i=0;i<8;i++){
        v.set((i&1?w:-w)/2,(i&2?h:-h)/2,(i&4?l:-l)/2);
        if(rotation)v.applyQuaternion(rotation);
        p.push([x+v.x,y+v.y,z+v.z]);
      }
      for(const [a,b,c,d] of [[0,2,3,1],[4,5,7,6],[0,4,6,2],[1,3,7,5],[0,1,5,4],[2,6,7,3]])
        face(color,p[a],p[b],p[c],p[d]);
    }
    function beam(a,b,w,h,color){
      v.set(b[0]-a[0],b[1]-a[1],b[2]-a[2]);
      const len=v.length();
      q.setFromUnitVectors(axis,v.normalize());
      block((a[0]+b[0])/2,(a[1]+b[1])/2,(a[2]+b[2])/2,w,h,len,color,q);
    }
    function geometry(){
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
      geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
      geo.setIndex(idx);geo.computeVertexNormals();
      return geo;
    }
    return {face,block,beam,geometry};
  }
  const hull=batch(),lamp=batch(),wheel=batch(),{face,block,beam}=hull;
  block(0,.37,-.04,1.33,.38,3.9,black);

  // Each transverse station follows the sill, wheel opening, shoulder and hood.
  // z, half breadth, lower cut, shoulder height, deck height
  const stations=[
    [-2.07,.78,.31,.75,.88],[-1.86,.92,.27,.85,.94],
    [-1.78,.94,.51,.87,.95],[-1.64,.95,.72,.89,.96],
    [-1.48,.96,.8,.91,.97],[-1.2,.96,.8,.91,.98],[-1.04,.95,.72,.89,.98],
    [-.90,.94,.51,.87,.98],[-.81,.92,.25,.85,.98],
    [.63,.92,.25,.85,.98],[.72,.94,.51,.87,.98],
    [.86,.95,.72,.89,.97],[1.02,.96,.8,.91,.955],[1.3,.96,.8,.9,.925],
    [1.46,.95,.72,.876,.902],[1.6,.94,.51,.844,.878],
    [1.68,.92,.26,.826,.865],[1.88,.8,.32,.755,.83]
  ];
  for(const s of sides){
    let prev;
    for(const [z,w,b,y,h] of stations){
      const p=[[0,b,z],[s*(w-.07),b,z],[s*w,b+(y-b)*.36,z],[s*w,y,z],
        [s*(w-.09),y+.076,z],[s*.59,h,z],[0,h,z]];
      if(prev)for(let i=0;i<6;i++)
        face([black,iron,paint,chine,paint,paint][i],prev[i],p[i],p[i+1],prev[i+1]);
      if(z===-2.07||z===1.88)face(iron,...p);
      prev=p;
    }
    // Flared steel arches, with a dark return lip into the wheel well.
    for(const z of axles){
      const arc=(a,r,x)=>[s*x,radius+sin(a)*r,z+cos(a)*r];
      let prev;
      for(let i=0;i<=12;i++){
        const a=-.22+i*(PI+.44)/12;
        const p=[arc(a,.422,.69),arc(a,.422,1.003),arc(a,.447,1.025),
          arc(a,.496,1.012),arc(a,.53,.936),arc(a,.528,.84)];
        if(prev)for(let k=0;k<5;k++)
          face([black,gun,iron,chine,gun][k],prev[k],p[k],p[k+1],prev[k+1]);
        if(i%3===1)block(s*1.018,p[3][1]-.026*sin(a),p[3][2]-.026*cos(a),.011,.026,.026,edge);
        prev=p;
      }
    }
    block(s*.91,.265,-.09,.142,.14,1.47,iron);
    block(s*.968,.325,-.09,.052,.03,1.41,edge);
    block(s*.983,.263,-.09,.024,.046,1.08,orange);
    const panel=(y,z)=>[s*.932,y,z];
    face(gun,panel(.39,-.77),panel(.39,.58),panel(.78,.52),panel(.81,-.71));
    face(paint,panel(.81,-.71),panel(.78,.52),[s*.947,.66,.45],[s*.947,.64,-.59]);
    block(s*.95,.76,-.44,.04,.046,.2,black);
    block(s*.972,.766,-.44,.014,.023,.14,edge);
    for(let i=0;i<3;i++){
      const z=.13+i*.128;
      face(i===2?ivory:orange,[s*.94,.42,z-.115],[s*.94,.42,z-.03],
        [s*.94,.619,z+.076],[s*.94,.619,z-.009]);
    }
    beam([s*.77,1.01,.52],[s*.944,1.066,.44],.045,.052,iron);
    block(s*.944,1.075,.432,.152,.089,.137,gun);
    block(s*.944,1.08,.36,.12,.057,.01,sky);
    lamp.block(s*.987,1.083,.503,.054,.02,.009,amber);
  }

  // Raked glasshouse, reinforced pillars, rear screen slats and stepped roof.
  for(const s of sides){
    const a=[s*.783,.95,-1.59],b=[s*.78,.95,.806],
      c=[s*.617,1.39,.075],d=[s*.63,1.39,-.917];
    face(glass,a,b,c,d);
    face(sky,[s*.65,1.317,-1.022],[s*.65,1.317,.19],c,d);
    beam(a,d,.102,.081,paint);beam(b,c,.084,.07,chine);
    beam([s*.79,.972,-.48],[s*.625,1.393,-.48],.079,.096,iron);
    beam(a,b,.09,.083,gun);beam(d,c,.083,.072,edge);
    for(const [lo,hi,color] of [[a,d,glass],[b,c,sky]]){
      face(color,lo,hi,[0,hi[1],hi[2]],[0,lo[1],lo[2]]);
    }
    const screen=(x,k)=>[s*x,.95+.44*k,.812-.731*k];
    face(0x3e6472,screen(.033,.74),screen(.64,.59),screen(.616,.95),screen(.033,.95));
    beam(screen(.08,.075),screen(.635,.168),.016,.017,black);
    beam([s*.57,1.446,-.84],[s*.56,1.446,.02],.055,.045,iron);
    block(s*.47,1.45,-.394,.026,.013,.812,orange);
  }
  beam([0,.946,.82],[0,1.397,.09],.043,.047,iron);
  for(let j=1;j<=5;j++){
    const k=j/6;
    block(0,.968+.44*k,-1.614+.673*k,1.54-.28*k,.042,.076,iron);
  }
  block(0,1.397,-.42,1.255,.081,1.04,paint);
  block(0,1.422,-.421,1.03,.048,.942,gun);
  block(0,1.439,.043,1.18,.059,.133,black);
  for(let j=-4;j<=4;j++)lamp.block(j*.123,1.452,.112,.097,.033,.016,abs(j)===4?amber:ice);
  // Roof stencil reads from the chase camera.
  for(const z of [-.765,-.17])block(.19,1.45,z,.286,.006,.079,ivory);
  for(const x of [.088,.292])block(x,1.45,-.47,.082,.006,.46,ivory);
  block(-.18,1.45,-.17,.302,.006,.079,ivory);
  beam([-.285,1.45,-.19],[-.083,1.45,-.794],.086,.006,ivory);

  // Raised induction cowl, identification chevrons and radiator grille.
  for(const s of sides){
    const l=[s*.404,1.01,.78],r=[s*.284,.931,1.62];
    face(gun,l,r,[0,.931,1.62],[0,1.01,.78]);
    face(iron,l,r,[s*.4,.865,1.62],[s*.488,.981,.78]);
    face(black,r,[0,.931,1.62],[0,.867,1.62],[s*.4,.865,1.62]);
    const stripe=(x,z)=>[s*x,1.016-(z-.78)*.079/.84,z];
    for(let i=0;i<2;i++){
      const z=1.02+.226*i;
      face(i?orange:ivory,stripe(.335,z),stripe(0,z+.169),stripe(0,z+.256),stripe(.329,z+.087));
    }
    for(let i=0;i<4;i++)block(s*.505,.968-.019*i,.975+.125*i,.131,.022,.064,black);
    block(s*.64,.681,1.884,.431,.187,.05,black);
    lamp.block(s*.634,.724,1.913,.37,.048,.017,ice);
    lamp.block(s*.731,.647,1.913,.172,.054,.017,ice);
    lamp.block(s*.478,.65,1.913,.048,.081,.017,amber);
    lamp.beam([s*.817,.717,1.902],[s*.919,.761,1.708],.032,.039,amber);
    // V-blade with a replaceable cutting edge and hazard stripes.
    const blade=(u,v)=>[s*u,.146+v*.405,2.15-.21*u-.138*v];
    face(gun,blade(0,0),blade(1,0),blade(1,1),blade(0,1));
    face(iron,blade(1,0),blade(1,1),[s*.953,.488,1.637],[s*.949,.224,1.748]);
    face(edge,blade(0,1),blade(1,1),[s*.94,.529,1.706],[0,.533,1.87]);
    for(let i=0;i<4;i++){
      const x=.37+.15*i,mark=(u,v)=>[s*u,.146+v*.405,2.155-.21*u-.138*v];
      face(i===3?ivory:orange,mark(x-.122,.16),mark(x-.041,.16),mark(x+.086,.8),mark(x+.005,.8));
    }
    beam([0,.177,2.11],[s*.994,.177,1.903],.071,.088,iron);
    beam([s*.333,.291,2.042],[s*.333,.81,1.969],.078,.075,iron);
    beam([s*.333,.779,1.967],[s*.261,.862,1.804],.074,.066,gun);
    block(s*.332,.45,2.007,.094,.069,.081,edge);
  }
  block(0,.654,1.891,.813,.279,.047,black);
  for(let j=0;j<4;j++)block(0,.591+j*.051,1.921,.806,.022,.019,gun);
  block(0,.796,1.968,.734,.06,.064,gun);
  block(0,.607,1.98,.70,.048,.058,iron);

  // A wide tail signature stays visible above the spray, including in a high camera.
  block(0,.667,-2.075,1.57,.196,.061,black);
  block(0,.384,-2.079,1.637,.155,.142,iron);
  block(0,.548,-2.085,.449,.131,.028,ivory);
  block(0,.548,-2.102,.355,.059,.009,iron);
  block(0,.99,-1.962,1.704,.071,.18,gun);
  lamp.block(0,.97,-2.055,.566,.026,.012,red);
  for(const s of sides){
    block(s*.535,.938,-1.954,.077,.16,.109,iron);
    block(s*.533,.314,-2.095,.306,.149,.096,edge);
    block(s*.533,.314,-2.146,.255,.102,.008,black);
    for(let i=0;i<3;i++){
      lamp.block(s*(.345+i*.153),.675,-2.111,.116,.096,.016,red);
      block(s*(.064+i*.119),.272,-2.028,.034,.149,.217,black);
    }
    lamp.block(s*.52,.747,-2.112,.512,.022,.017,red);
    lamp.beam([s*.764,.734,-2.103],[s*.92,.77,-1.891],.034,.045,red);
    block(s*.772,.404,-2.142,.064,.055,.014,orange);
  }
  const armor=new T.Mesh(hull.geometry(),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.46,metalness:.36
  }));
  const lights=new T.Mesh(lamp.geometry(),new T.MeshBasicMaterial({
    vertexColors:true,toneMapped:false
  }));
  body.add(armor,lights);

  // One revolved tyre, rim and hub, instanced at all four corners. Local +X faces out.
  const ring=(x,r,a)=>[x,r*cos(a),r*sin(a)];
  const profile=[[-.14,0],[-.14,.33],[-.108,.369],[.108,.369],[.146,.334],
    [.15,.264],[.143,.243],[.153,.239],[.153,.204],[.123,.193],[.122,0]];
  for(let i=0;i<24;i++){
    const a=i*PI/12,b=a+PI/12;
    for(let k=0;k<profile.length-1;k++){
      const [x,r]=profile[k],[y,t]=profile[k+1];
      wheel.face([black,0x1b2125,black,0x23292e,0x15191c,black,gun,edge,gun,black][k],
        ring(x,r,a),ring(x,r,b),ring(y,t,b),ring(y,t,a));
    }
    for(const s of sides)wheel.face(0x252c2f,ring(0,radius,a),ring(0,radius,a+.132),
      ring(s*.113,.372,b-.025),ring(s*.113,.372,a+.087));
    if(i%3===0){
      wheel.face(i===0?orange:gun,ring(.154,.062,a),ring(.154,.062,a+.48),
        ring(.154,.214,a+.244),ring(.154,.214,a-.025));
      const bolt=ring(.164,.093,a+.19);
      wheel.block(...bolt,.022,.021,.021,ivory);
    }
    wheel.face(iron,[.169,0,0],ring(.169,.073,a),ring(.169,.073,b));
  }
  const tires=new T.InstancedMesh(wheel.geometry(),new T.MeshStandardMaterial({
    vertexColors:true,side:T.DoubleSide,roughness:.78,metalness:.18
  }),4);
  tires.frustumCulled=false;
  const hub=new T.Object3D();
  root.add(tires);

  // Soft contact shadow, pools of headlight and rear reflections in one alpha batch.
  const pos=[],rgba=[],idx=[],tint=new T.Color();
  function point(x,z,color,alpha){
    tint.setHex(color);pos.push(x,.042,z);rgba.push(tint.r,tint.g,tint.b,alpha);
    return pos.length/3-1;
  }
  function patch(x,z,w,l,color,alpha,flat){
    const base=point(x,z,color,alpha);
    for(let i=0;i<=24;i++){
      const a=i*PI/12,dx=w*cos(a),dz=l*sin(a);
      const j=point(x+dx*flat,z+dz*flat,color,alpha);
      point(x+dx,z+dz,color,0);
      if(i)idx.push(base,j,j-2,j-2,j,j+1,j-2,j+1,j-1);
    }
  }
  patch(0,0,1.49,2.82,0x030911,.68,.63);
  for(const s of sides){
    for(const z of axles)patch(s*track,z,.34,.53,black,.82,.37);
    patch(s*.576,-2.24,.39,1.08,red,.25,.07);
    let last;
    for(const [z,w,alpha] of [[1.86,.27,0],[2.38,.5,.27],[3.42,.83,.15],[6.9,1.54,0]]){
      const x=s*(.61+.066*(z-1.86)),j=point(x-w,z,ice,0);
      point(x,z,ice,alpha);point(x+w,z,ice,0);
      if(last!=null)for(let i=0;i<2;i++)idx.push(last+i,j+i,j+i+1,last+i,j+i+1,last+i+1);
      last=j;
    }
  }
  function decal(positions,colors,indices){
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
    geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));geo.setIndex(indices);
    const mat=new T.MeshBasicMaterial({transparent:true,depthWrite:false,vertexColors:true,
      side:T.DoubleSide,toneMapped:false});
    mat.forceSinglePass=true;
    const m=new T.Mesh(geo,mat);m.renderOrder=2;root.add(m);return m;
  }
  decal(pos,rgba,idx);

  // Distance-sampled wheel paths stay on the asphalt when the car turns.
  const count=18,path=new Float32Array(count*4);
  pos.length=rgba.length=idx.length=0;
  for(const s of sides)for(let i=0;i<count;i++){
    const fade=1-i/(count-1);
    const j=point(0,0,ice,0);point(0,0,ice,.49*fade*fade);point(0,0,sky,0);
    if(i)idx.push(j-3,j,j+1,j-3,j+1,j-2,j-2,j+1,j+2,j-2,j+2,j-1);
  }
  const wake=decal(pos,rgba,idx),trail=wake.geometry.attributes.position;
  trail.setUsage(T.DynamicDrawUsage);wake.frustumCulled=false;wake.renderOrder=3;
  let size=0,dir=1,spin=0,yaw=0,velocity=0,bank=0,pitch=0,steer=0,impact=0,hits=0;
  function spray(x,z,c,s,speed,forward,wet,low){
    const sign=forward<0?-1:1;
    if(sign!==dir)size=0;
    dir=sign;
    wake.visible=wet>.02&&speed>1.25;
    if(!wake.visible){size=0;return}
    const axle=dir>0?rear:front,px=x+c*axle,pz=z+s*axle;
    const d=hypot(px-path[4],pz-path[5]);
    if(d>3)size=0;
    if(!size){
      path[4]=px;path[5]=pz;path[6]=s;path[7]=-c;size=2;
    }else if(d>.20&&(px!==path[0]||pz!==path[1])){
      path.copyWithin(4,0);size=min(count,size+1);
    }
    path[0]=px;path[1]=pz;path[2]=s;path[3]=-c;
    const strength=min(1,(speed-1.25)/12);
    wake.material.opacity=wet*strength;
    for(let k=0;k<2;k++)for(let i=0;i<count;i++){
      const sample=min(i,size-1),j=sample*4,u=sample/(count-1),width=.1+u*.39*strength;
      const dx=path[j]-x,dz=path[j+1]-z;
      for(let n=0;n<3;n++){
        const offset=sides[k]*(track+u*.39)+(n-1)*width;
        const xx=dx+offset*path[j+2],zz=dz+offset*path[j+3];
        const lift=low||n!==1?0:strength*.108*max(0,1-5*u);
        trail.setXYZ((k*count+i)*3+n,s*xx-c*zz,.05+lift,c*xx+s*zz);
      }
    }
    trail.needsUpdate=true;
  }

  return function update(st,dt,low){
    if(!st.phase||!(st.car?.time>0)){root.visible=false;size=0;return}
    const x=st.px*.05,z=st.py*.05,a=st.aim,c=cos(a),s=sin(a);
    const vx=st.pvx*.05,vz=st.pvy*.05,forward=vx*c+vz*s,speed=hypot(vx,vz);
    const turn=PI/2-a,step=st.phase===1?clamp(dt,0,.1):0;
    if(!root.visible){
      yaw=turn;hits=st.car.hits;velocity=forward;
      bank=pitch=steer=impact=spin=0;
    }
    root.visible=true;root.position.set(x,0,z);root.rotation.y=turn;
    const rate=step?Math.atan2(sin(turn-yaw),cos(turn-yaw))/step:0;
    const accel=step?(forward-velocity)/step:0;
    const blend=1-Math.exp(-step*9);
    if(st.car.hits>hits)impact=1;
    hits=st.car.hits;yaw=turn;velocity=forward;
    steer+=(clamp(rate*.085,-.125,.125)-steer)*blend;
    bank+=(clamp(rate*forward*.002,-.049,.049)-bank)*blend;
    pitch+=(clamp(-accel*.0011,-.026,.026)-pitch)*blend;
    impact*=Math.exp(-step*10);
    spin=(spin+forward*step/radius)%(2*PI);
    body.rotation.set(st.reduced?0:pitch+.019*impact,0,st.reduced?0:bank);
    body.position.y=st.reduced?0:.009*sin(spin*.74)*min(1,speed*.08)-.027*impact;
    let i=0;
    for(const axle of axles)for(const side of sides){
      hub.position.set(side*track,radius,axle);
      hub.rotation.set(spin,axle===front?steer:0,side<0?PI:0,'YXZ');
      hub.updateMatrix();tires.setMatrixAt(i++,hub.matrix);
    }
    tires.instanceMatrix.needsUpdate=true;
    armor.castShadow=!low;
    armor.material.roughness=.48-.19*(st.rain??0);
    spray(x,z,c,s,speed,forward,st.reduced?0:(st.rain??1),low);
  };
}
