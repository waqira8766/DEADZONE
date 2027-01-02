// The rendered time comes from the run clock so pausing and replaying cannot
// advance a storm. Districts have their own local time and prevailing weather.
//              sun       horizon   night     lamps     hour  rain offset
const districts=[
  [0xffc48d,0x8a9da1,0x122e3e,0xffac59,16.8, .12],
  [0xffb777,0xb39a81,0x392b38,0xff8346, 7.1, .61],
  [0xc1f4f0,0x8baeb6,0x143a40,0x86ffef,20.8, .34],
  [0xff9555,0xba7651,0x411f26,0xff7733,17.4, .65],
  [0xb0dfff,0x6e94ac,0x162e4f,0x8dd8ff, 4.8, .17],
  [0xc3cfff,0x9195bb,0x232745,0xffc069,18.7, .37],
  [0xffb47c,0xc09d7c,0x3c2831,0xff9251,13.2, .73],
  [0xffb1b8,0x997c91,0x311d43,0xf594bd,22.1, .95],
  [0x92f4da,0x6f998f,0x0e3436,0x72ffc9, 6.2, .28]
];
const clamp=x=>Math.min(1,Math.max(0,x));
function ramp(a,b,x){
  const v=clamp((x-a)/(b-a));
  return v*v*(3-2*v);
}
export function createAtmosphere(T,scene,city,key,fill,spot){
  const bounce=scene.children.find(o=>o.isHemisphereLight);
  const tint=new T.Color(),sunColor=new T.Color(),orb=new T.Vector3(),direction=new T.Vector3();
  let torch=true,switchIndex=-1,lastClock=-1,notice='',until=0;
  let disabled=new Set(),lamps;
  function alert(text){
    notice=text;until=lastClock+1.35;
  }
  function toggleFlashlight(){
    torch=!torch;alert(torch?'LIGHT ON':'LIGHT OFF');return torch;
  }
  function togglePower(){
    if(switchIndex<0){alert('MOVE CLOSER TO A LAMP');return null}
    const on=disabled.has(switchIndex);
    if(on)disabled.delete(switchIndex);else disabled.add(switchIndex);
    alert(on?'POWER RESTORED':'POWER CUT');return on;
  }
  function update(st,low){
    const x=st.px*.05,z=st.py*.05,time=st.runTimeS;
    key.target.position.set(x,0,z);
    st.sunColor=sunColor;
    if(!st.phase){
      key.position.set(x-15,10,z-12);key.color.setHex(0x79ddff);
      bounce.color.setHex(0xcce1ee);bounce.groundColor.setHex(0x83786d);bounce.intensity=1.42;
      spot.intensity=0;lastClock=-1;switchIndex=-1;notice='';return;
    }
    if(lastClock<0||time<lastClock||lamps!==city.userData.lamps){
      lamps=city.userData.lamps||[];disabled.clear();notice='';
    }
    lastClock=time;
    const d=st.district,[sun,haze,night,lamp,start,offset]=districts[d];
    const angle=(time/156+(st.city?18.45:start)/24)*2*Math.PI;
    const altitude=-Math.cos(angle),day=ramp(-.33,.38,altitude);
    const front=(time/91+offset)%1;
    const manual=st.weather!=null;
    const rain=manual?Number(st.weather===0):ramp(.01,.09,front)*(1-ramp(.24,.35,front));
    const mist=manual?Number(st.weather===2):ramp(.24,.36,front)*(1-ramp(.42,.57,front));
    const storm=rain*ramp(.08,.16,front)*(1-ramp(.19,.27,front));
    const lightning=st.reduced?0:storm*2.2*Math.exp(-(((time+2.1)%7.8-.41)**2)/.024);
    st.night=day<.4;st.daylight=day;st.rain=rain;st.mist=mist;
    st.weather=rain>.28?0:mist>.42?2:1;
    st.flashlight=torch;
    st.lampColor=lamp;st.outages=disabled;st.lamps=lamps;
    st.lightNotice=time<until?notice:'';
    sunColor.setHex(0x719ee8).multiplyScalar(.24).lerp(tint.setHex(sun),day).multiplyScalar(1-.63*storm-.51*mist);
    const dusk=1-Math.abs(2*day-1);
    scene.fog.color.setHex(night).lerp(tint.setHex(haze),day)
      .lerp(tint.setHex(0x548593),.21*rain+.12*mist)
      .lerp(tint.setHex(0xffc28a),dusk*.14).lerp(tint.setHex(0xbad9ee),lightning*.13);
    scene.fog.density=st.immersive?.011+.004*rain+.022*mist+.003*storm:.005+.002*rain+.005*mist;
    scene.background.copy(scene.fog.color);
    key.color.setHex(0x8abfff).lerp(tint.setHex(sun),day).lerp(tint.setHex(0xd8eeff),lightning*.4);
    key.intensity=1.82+day*1.43-.32*storm+lightning;
    // Keep the visible disc, directional shadows and specular reflections together.
    // At night the opposite arc supplies cool moonlight.
    orb.set(Math.sin(angle)*(day*2-1)*18,5+Math.abs(altitude)*24,-17).normalize();
    key.position.copy(key.target.position).addScaledVector(orb,32);
    st.orb=orb;
    fill.color.setHex(0x67cedc).lerp(tint.setHex(0xffe8ca),day).lerp(tint.setHex(0x96dcef),rain*.32);
    fill.intensity=.92+day*.55;
    fill.position.set(-Math.sin(angle)*8,8,15);
    bounce.color.setHex(0x80b8ce).lerp(tint.setHex(0xcce1ee),day);
    bounce.groundColor.setHex(0x574555).lerp(tint.setHex(0x897766),day);
    bounce.intensity=1.05+day*.42+lightning*.4;
    if(st.field.floor===2){
      key.position.set(x+4,5,z-2);key.color.setHex(0x99ffea);key.intensity=2.4;
      fill.color.setHex(0xffdec2);fill.intensity=1.5;
      bounce.color.setHex(0xd4fff3);bounce.groundColor.setHex(0x75878e);bounce.intensity=2;
      scene.fog.density=.006;
    }
    // Select at most two powered lamps without reordering their switch IDs.
    let first=-1,second=-1,near=3.6**2,a=24**2,b=a;
    switchIndex=-1;
    for(let i=0;i<lamps.length;i++){
      const p=lamps[i],dist=(p.x-.5-x)**2+(p.z-z)**2;
      if(dist<near){switchIndex=i;near=dist}
      if(disabled.has(i)||dist>=b)continue;
      if(dist<a){second=first;b=a;first=i;a=dist}
      else{second=i;b=dist}
    }
    st.streetlight=a<5.75**2;
    st.nearSwitch=switchIndex>=0;
    st.lampPower=st.nearSwitch&&!disabled.has(switchIndex);
    const lights=city.userData.lights||[];
    st.roadLights=lights;
    for(let i=0;i<lights.length;i++){
      const p=lamps[i?second:first],l=lights[i];
      l.intensity=0;
      if(!p||(i&&low))continue;
      l.position.copy(p);l.color.setHex(lamp);
      l.intensity=(56-29*day+7*rain)*(1-ramp(105,576,i?b:a));
    }
    spot.intensity=torch?47+18*(1-day):0;
    spot.angle=st.immersive?.395:.48;spot.penumbra=.72;
    spot.distance=24-7*mist;
    spot.position.set(x,1.52+.05*st.elevation-.56*st.stance-.54*st.prone,z);
  }
  function aim(st,camera){
    if(!st.phase||!torch)return;
    if(st.immersive){
      camera.getWorldDirection(direction);
      direction.y-=.033;direction.normalize();
    }else direction.set(Math.cos(st.aim),-.174,Math.sin(st.aim)).normalize();
    st.torchDirection=direction;
    spot.position.addScaledVector(direction,.37);
    spot.target.position.copy(spot.position).addScaledVector(direction,12);
  }
  return {update,aim,toggleFlashlight,togglePower,get flashlight(){return torch}};
}
