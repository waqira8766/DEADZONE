// Metres, in simulation obstacle order. The window opening uses the sill height.
export const coverHeights=[1.51,4.2,5.8,1.69,1.79,2.7,1.5,.9,2.3,1.4,1.2,1,4,4,4,3.2,4,1,4,1.05,4];

// One baked field for contact shade, storm water and feathered tire wear.
// R = incident light, G = water height. Reuses the asphalt normal map for
// breakup and the view vector for reflections, with no extra scene pass.
export function stormRoad(T,mat,obstacles,d,width=150,depth=110){
  const cv=document.createElement('canvas');
  cv.width=1024; cv.height=768;
  const c=cv.getContext('2d'),pi=Math.PI;
  let seed=7443+d;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  c.scale(cv.width/width,cv.height/depth);
  c.fillStyle='#ff0000';c.fillRect(0,0,width,depth);
  for(const [size,opacity] of [[9,.11],[4,.23],[1.1,.38]]){
    c.strokeStyle='rgba(0,0,0,'+opacity+')';c.lineWidth=size;
    c.strokeRect(0,0,width,depth);
  }
  // Wrap ambient occlusion around the entire footprint including corners.
  for(const [i,o] of obstacles.entries()){
    const h=coverHeights[o.kind]||1.5;
    const w=o.w*.05,l=o.h*.05;
    c.save();c.translate(o.x*.05+w*.5,o.y*.05+l*.5);
    const vehicle=o.kind>=3&&o.kind<=5;
    if(vehicle)c.rotate(i%2?.1:-.09);
    for(let j=0;j<10;j++){
      const padding=.03+(j/9)**2*(vehicle?1.5:1.08);
      c.fillStyle='rgba(0,0,0,'+(.16-j*.013)+')';
      c.fillRect(-w*.5-padding,-l*.5-padding,w+padding*2,l+padding*2);
    }
    for(let j=0;j<4;j++){
      const x=h*(.16+j*.08),z=h*(.11+j*.069);
      c.fillStyle='rgba(0,0,0,.077)';
      c.fillRect(-w*.5+x,-l*.5+z,w,l);
    }
    c.restore();
  }
  for(const z of [25,55,85]){
    for(const s of [-1,1])for(const offset of [1.66,3.32]){
      const g=c.createLinearGradient(0,z+s*offset-.58,0,z+s*offset+.58);
      g.addColorStop(0,'#0000');g.addColorStop(.5,'#11000034');g.addColorStop(1,'#0000');
      c.fillStyle=g;c.fillRect(0,z+s*offset-.58,150,1.16);
    }
  }
  c.globalCompositeOperation='lighter';
  function pool(x,z,w,l){
    c.save();c.translate(x,z);c.rotate(.38*rnd()-.19);c.scale(w,l);
    const g=c.createRadialGradient(0,0,0,0,0,1.33);
    g.addColorStop(0,'#00ed00');g.addColorStop(.58,'#009900');g.addColorStop(1,'#0000');
    c.fillStyle=g;c.beginPath();
    for(let i=0;i<50;i++){
      const a=i*2*pi/50,r=.92+.18*Math.sin(5*a)+.09*Math.cos(9*a)+rnd()*.22;
      c.lineTo(r*Math.cos(a),r*Math.sin(a));
    }
    c.closePath();c.fill();c.restore();
  }
  const wet=d===0||d===4||d===8;
  for(let i=0;i<(width>150?990:wet?345:d===3?110:225);i++){
    const x=rnd()*width,z=rnd()*depth,w=1.4+rnd()*3.8,l=.4+rnd()*1.44;
    pool(x,z,w,l);
    if(i%2===0)pool(x+w*.77,z+l*.34,w*.54,l*.74);
  }
  for(const z of [25,55,85])for(const s of [-1,1]){
    for(let x=6;x<150;x+=16)pool(x,z+s*5.5,4+6*rnd(),.5+.63*rnd());
  }
  pool(71.7,51.8,2.95,1.27);pool(78.42,54.35,2.34,.87);
  const relief=new T.CanvasTexture(cv);
  relief.flipY=false;
  mat.addEventListener('dispose',()=>relief.dispose());
  const sky=new T.Color([0xb3d7e9,0xbad2dc,0xbbf5f3,0xffbc8e,0x94d9ff,0xc6dcfa,0xf6dbbe,0x9cd6e6,0x9ce3ce][d]);
  const reflectedSky=sky.clone(),weather=new T.Vector3();
  const sunDir=new T.Vector3(),sunTint=new T.Color(),lampTint=new T.Color();
  const lamps=[new T.Vector4(),new T.Vector4()];
  mat.onBeforeCompile=s=>{
    s.uniforms.rainField={value:relief};
    s.uniforms.roadSize={value:new T.Vector2(width,depth)};
    s.uniforms.horizon={value:reflectedSky};s.uniforms.weather={value:weather};
    s.uniforms.roadSun={value:sunDir};s.uniforms.roadTint={value:sunTint};
    s.uniforms.roadLamps={value:lamps};s.uniforms.lampTint={value:lampTint};
    s.vertexShader='varying vec2 pavement;\n'+s.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\npavement=vec2(uv.x,1.-uv.y);');
    s.fragmentShader=`varying vec2 pavement;uniform sampler2D rainField;uniform vec2 roadSize;
      uniform vec3 horizon,weather,roadSun,roadTint,lampTint;
      uniform vec4 roadLamps[2];
      `+s.fragmentShader
    .replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      vec2 wetData=texture2D(rainField,pavement).rg;
      float runoff=smoothstep(.35,.81,wetData.g+(.15-diffuseColor.g)*1.6+.15*weather.x);
      runoff*=weather.y;
      roughnessFactor=mix(roughnessFactor,.25-.08*weather.x,runoff);
      diffuseColor.rgb*=mix(1.,.49,runoff);
    `)
    .replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 waterN=inverseTransformDirection(normal,viewMatrix);
      normal=normalize(mix(normal,nonPerturbedNormal,.92*runoff));
      if(weather.z>0. && runoff>.12){
        vec2 uv=mod(pavement*roadSize*1.6,1.)-.5;
        float t=fract(weather.z+fract(dot(floor(pavement*roadSize*1.6),vec2(.3183,.6179))));
        float edge=1.-smoothstep(.0,.092,abs(length(uv)-t*.49));
        waterN.xz+=uv*edge*(1.-t)*weather.x;
      }
    `)
    .replace('#include <opaque_fragment>',`
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec3 ray=reflect(-eye,normalize(vec3(waterN.x*.18,1.,waterN.z*.18)));
      float fresnel=1.-clamp(eye.y,0.,1.);
      float block=fract(54.72*fract(dot(floor(16.*ray.xz),vec2(.0671,.0058))));
      float line=smoothstep(.04,.29,ray.y-block*.137);
      vec3 env=horizon*(.14+line*.28);
      float sun=max(0.,dot(ray,roadSun));
      env+=roadTint*pow(sun,38.)*(.4+.6*line);
      // Stretch the two powered fixtures in the viewing direction, with
      // the same ripple normal and switch state as the asphalt lighting.
      if(runoff>.04){
        for(int j=0;j<2;j++){
          vec4 lamp=roadLamps[j];
          if(lamp.w<=0.)continue;
          vec3 delta=lamp.xyz-vec3(pavement.x*roadSize.x,0.,pavement.y*roadSize.y);
          vec3 v=normalize(delta);
          float gleam=max(0.,dot(ray,v));
          float streak=pow(gleam,38.)+.9*pow(gleam,140.);
          env+=lampTint*lamp.w*streak/(.36+.007*dot(delta,delta));
        }
      }
      float light=runoff*(.17+.54*fresnel*fresnel);
      outgoingLight=(mix(outgoingLight,env,light)+totalSpecular*(.09+.16*weather.x))*wetData.r;
      #include <opaque_fragment>
    `);
  };
  return (st,low)=>{
    sunDir.copy(st.orb);sunTint.copy(st.sunColor);lampTint.setHex(st.lampColor);
    for(let j=0;j<2;j++){
      const l=st.roadLights?.[j];
      if(l?.intensity)lamps[j].set(l.position.x,l.position.y,l.position.z,l.intensity/25);
      else lamps[j].w=0;
    }
    reflectedSky.copy(sky).multiplyScalar(.31+.69*st.daylight);
    weather.set(st.rain,(wet?.83:.48)+st.rain*(wet?.17:.52),
      low||st.reduced||st.rain<.05?0:1+(st.runTimeS*1.21)%1);
  };
}

// Sculpt original vehicle shells in place before static batching. Reuses
// original colour, wheel locations, dispatch light animation and collider.
function bodywork(T,mesh,sections){
  // Rows describe height, rear and front x, half-track and corner radius.
  const rows=sections.map(([y,a,b,w,r])=>[
    [a+r,y,w],[b-r,y,w],[b,y,w-r],[b,y,-w+r],
    [b-r,y,-w],[a+r,y,-w],[a,y,-w+r],[a,y,w-r]
  ]);
  const v=[];
  for(let j=1;j<rows.length;j++)for(let i=0;i<8;i++){
    const a=rows[j-1],b=rows[j],n=(i+1)%8;
    v.push(...a[i],...a[n],...b[i],...b[i],...a[n],...b[n]);
  }
  const bot=rows[0],top=rows[rows.length-1];
  for(let i=1;i<7;i++)v.push(...bot[0],...bot[i+1],...bot[i],...top[0],...top[i],...top[i+1]);
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(v,3));
  geo.computeVertexNormals();
  mesh.geometry.dispose();mesh.geometry=geo;
  mesh.position.set(0,0,0);
}

export function dressVehicles(T,city,obstacles){
  const tool=new T.Object3D(),tint=new T.Color(),pi=Math.PI;
  const paint=new T.MeshStandardMaterial({metalness:.22,roughness:.61});
  function batch(geo,mat,n){
    const m=new T.InstancedMesh(geo,mat,n);m.count=0;city.add(m);return m;
  }
  const trim=batch(new T.BoxGeometry(),paint,1400);
  const hubs=batch(new T.CylinderGeometry(1,1,1,12).rotateX(pi/2),paint,220);
  const led=batch(new T.BoxGeometry(),new T.MeshBasicMaterial(),120);
  const sacks=batch(new T.CapsuleGeometry(.26,.61,2,6).rotateZ(pi/2),new T.MeshStandardMaterial({roughness:.97}),320);
  sacks.castShadow=true;
  const canvas=document.createElement('canvas');canvas.width=512;canvas.height=152;
  const c=canvas.getContext('2d');
  c.fillStyle='#bec2ba';c.fillRect(0,0,512,152);
  c.fillStyle='#182730';c.font='900 italic 116px sans-serif';c.fillText('POLICE',53,109,411);
  c.fillStyle='#4c686c';c.fillRect(0,126,512,12);
  for(let i=0;i<512;i+=28)c.fillRect(i,6,14,12);
  for(let i=0;i<300;i++){c.fillStyle='#14202834';c.fillRect(i*197%512,i*31%152,3,i%19)}
  const logo=new T.CanvasTexture(canvas);logo.colorSpace=T.SRGBColorSpace;logo.anisotropy=2;
  const badges=batch(new T.PlaneGeometry(),new T.MeshStandardMaterial({map:logo,roughness:.69}),22);
  for(const [idx,o] of obstacles.entries()){
    if(o.kind<3||o.kind>6)continue;
    const x=(o.x+o.w*.5)*.05,z=(o.y+o.h*.5)*.05,w=o.w*.05,l=o.h*.05;
    const g=city.children.find(m=>m.isGroup&&Math.abs(m.position.x-x)<.01&&Math.abs(m.position.z-z)<.01);
    if(!g)continue;
    const yaw=g.rotation.y,cs=Math.cos(yaw),sn=Math.sin(yaw);
    function add(m,X,y,Z,W,H,L,color,tilt=0,spin=0){
      if(m.count>=m.instanceMatrix.count)return;
      tool.position.set(x+cs*X+sn*Z,y,z+cs*Z-sn*X);
      tool.scale.set(W,H,L);
      tool.rotation.set(0,yaw+spin,tilt,'YXZ');tool.updateMatrix();
      m.setMatrixAt(m.count,tool.matrix);m.setColorAt(m.count++,tint.setHex(color));
    }
    const dark=0x152125,black=0x0c1117,chrome=0xb1b5ae;
    if(o.kind===6){
      for(const old of g.children.slice(0,3)){
        old.geometry.dispose();old.material.dispose();g.remove(old);
      }
      for(const s of [-1,1])for(let row=0;row<3;row++){
        const n=Math.round(w/1.29)+row%2;
        for(let i=0;i<n;i++){
          const f=(i*11+row*23+idx*17+s*7)%41;
          add(sacks,((i+.5)/n-.5)*w,.261+row*.435+.02*Math.sin(f),s*l*(.207-.014*row),w/n*.98,1.06,l*.78,[0x857650,0x847962,0x8c8168,0x6b6758][Math.abs(f)%4],.054*Math.sin(f),.095*Math.cos(f));
        }
      }
      continue;
    }
    const bus=o.kind===5,police=o.kind===4;
    if(!bus){
      const [low,hood,cab,glass]=g.children;
      // Rounded sill, staggered waistline, sloped bonnet, windshield and roof.
      bodywork(T,low,[
        [.205,-.47*w,.46*w,.432*l,.21],[.38,-w*.496,.494*w,.492*l,.24],
        [.835,-.5*w,.5*w,.5*l,.24],[1.026,-.484*w,.475*w,.469*l,.23],
        [1.086,-.32*w,.245*w,.445*l,.15]
      ]);
      bodywork(T,glass,[
        [1.044,-.363*w,.291*w,.459*l,.14],[1.57,-.232*w,.147*w,.388*l,.145]
      ]);
      bodywork(T,cab,[
        [1.549,-.24*w,.158*w,.403*l,.14],[1.62,-.23*w,.141*w,.392*l,.16],
        [1.67,-.187*w,.096*w,.344*l,.23]
      ]);
      hood.position.set(w*.366,1.053,0);hood.scale.set(.82,.4,.87);hood.rotation.z=-.075;
      glass.material.color.setHex(0x385566);glass.material.metalness=.17;
      for(const wheel of g.children.slice(4,8)){
        const wheelGeo=wheel.geometry;
        if(wheelGeo.parameters?.radialSegments===10){
          wheelGeo.dispose();wheel.geometry=new T.CylinderGeometry(.422,.422,.32,16).rotateX(pi/2);
        }
      }
    }
    for(const s of [-1,1]){
      const radius=bus?.52:.42;
      for(const end of [-1,1]){
        const X=end*w*(bus?.34:.32),Z=s*(l*.48+(bus?.181:.165));
        add(hubs,X,radius,Z,radius*.69,radius*.69,.041,0x737e82);
        add(hubs,X,radius,Z+s*.024,radius*.53,radius*.53,.047,dark);
        add(hubs,X,radius,Z+s*.055,radius*.26,radius*.26,.037,chrome);
        for(let j=0;j<5;j++){
          const a=j*pi*2/5;
          add(trim,X+.153*Math.sin(a),radius+.153*Math.cos(a),Z+s*.049,.056,.116,.021,0x879290,-a);
        }
      }
      if(bus){
        add(trim,0,1.17,s*l*.504,w*.975,.141,.06,0xecd69d);
        add(trim,0,1,s*l*.504,w*.975,.082,.053,black);
        add(trim,w*.336,1.32,s*l*.517,1.33,2.26,.044,dark);
        for(const a of [-1,1]){
          add(trim,w*.336+.313*a,1.64,s*l*.527,.529,1.21,.038,0x355267);
          add(trim,w*.336+.313*a,.7,s*l*.527,.53,.52,.033,0x744625);
        }
        for(let j=0;j<8;j++)add(trim,-w*.412,.61+j*.055,s*l*.51,.69,.026,.053,black);
        add(trim,s*w*.501,1.81,0,.057,.99,l*.845,dark);
        add(trim,s*w*.506,1.86,0,.05,.89,l*.792,0x37515b);
        add(trim,s*w*.509,1.8,0,.051,.99,.057,black);
        for(const k of [-1,1])add(led,s*w*.503,.89,k*l*.381,.059,.165,.41,s>0?0xffd28b:0xe83f2e);
        for(let j=0;j<7;j++)add(led,w*(j-3)*.143,2.42,s*l*.504,.128,.066,.044,0xff9d43);
      }else{
        add(trim,-.04*w,.349,s*l*.495,.474*w,.14,.077,dark);
        for(const [X,angle] of [[-.292,-1],[.214,1]]){
          add(trim,w*X,1.33,s*l*.417,.092,Math.hypot(.55,.129*w),.123,dark,angle*Math.atan2(.129*w,.55));
        }
        add(trim,-w*.044,1.324,s*l*.431,.094,.534,.094,black);
        add(trim,-w*.035,1.061,s*l*.458,w*.644,.055,.065,0x747f87);
        add(trim,-w*.053,.71,s*l*.497,.03,.645,.036,black);
        add(trim,.188*w,1.191,s*l*.495,.213,.114,.194,0x434f54);
        if(police)add(badges,-.042*w,.706,s*(l*.5+.016),w*.419,.502,1,0xffffff,0,s<0?pi:0);
        for(const offset of [-.197,.015])add(trim,w*offset,.943,s*l*.497,.193,.044,.061,chrome);
        add(trim,-.497*w,.794,s*l*.31,.09,.21,.529,0x571e20);
        add(led,-.507*w,.808,s*l*.31,.035,.096,.49,0xf63825);
        add(trim,.502*w,.806,s*l*.127,.054,.25,.249*l,dark);
        add(trim,s*w*.498,.522,0,.07,.144,.39,0xbeb69d);
      }
    }
  }
}
