import {budget} from './budget.js';
// World-space effects. Two streamed geometry batches share one tileable noise map.
// All sizes are metres, times are seconds. Event coordinates come from the simulation.
import * as T from './vendor/three.module.min.js';
const V=T.Vector3, TAU=Math.PI*2, {sin,cos,exp,sqrt,min,max,random}=Math;
const sat=x=>max(0,min(1,x)), rand=(a,b)=>a+(b-a)*random();
const at=(e,h=1.28)=>new V(e.x*.05,h,e.y*.05);
const dir=(a,y=0)=>new V(cos(a),y,sin(a));
const ice=0x66d9ff,amber=0xff8b24,hot=0xffe5a7,core=0xfff9ef,red=0xff4120;
const apexColors=[0xffb24b,0xff7171,0xb9e957,0xff510d,0x4ddfda,0xff9937,0xbe8dfb,0x90ccff,0x57deff];
const playerRadius=17.5,contact=.55;

function turbulence(){
  let seed=809;
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const size=256,data=new Uint8Array(size*size*4);
  const lattice=Array.from({length:size*size},rnd);
  function noise(x,y,n){
    x*=n;y*=n;
    const i=Math.floor(x),j=Math.floor(y),f=x-i,g=y-j;
    const a=f*f*(3-2*f),b=g*g*(3-2*g);
    const p=(i,j)=>lattice[(i&(n-1))+size*(j&(n-1))];
    return (p(i,j)*(1-a)+p(i+1,j)*a)*(1-b)+(p(i,j+1)*(1-a)+p(i+1,j+1)*a)*b;
  }
  for(let j=0;j<size;j++)for(let i=0;i<size;i++){
    const x=i/size,y=j/size,k=(j*size+i)*4;
    let v=0,w=.48;
    for(let n=8;n<=128;n*=2,w*=.55)v+=w*noise(x,y,n);
    data[k]=sat(v)*255;data[k+1]=noise(x,y,16)*255;data[k+2]=rnd()*255;data[k+3]=255;
  }
  const tex=new T.DataTexture(data,size,size);
  tex.wrapS=tex.wrapT=T.RepeatWrapping;
  tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipMapLinearFilter;
  tex.generateMipmaps=true;tex.needsUpdate=true;
  return tex;
}

function batch(scene,texture,additive,capacity){
  const geo=new T.BufferGeometry();
  const make=(name,n)=>{
    const attr=new T.BufferAttribute(new Float32Array(capacity*4*n),n).setUsage(T.DynamicDrawUsage);
    geo.setAttribute(name,attr);return attr;
  };
  const pos=make('position',3),rgba=make('tint',4),param=make('uvfx',4);
  const indices=[];
  for(let i=0;i<capacity*4;i+=4)indices.push(i,i+1,i+2,i,i+2,i+3);
  geo.setIndex(indices);
  const mat=new T.ShaderMaterial({
    uniforms:{noiseMap:{value:texture}},transparent:true,depthWrite:false,
    side:T.DoubleSide,forceSinglePass:true,blending:additive?T.AdditiveBlending:T.NormalBlending,
    vertexShader:`
      attribute vec4 tint,uvfx;
      varying vec4 shade,f; varying float elevation;
      void main(){elevation=position.y; shade=tint; f=uvfx; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
    `,
    fragmentShader:`
      uniform sampler2D noiseMap;
      varying vec4 shade,f; varying float elevation;
      void main(){
        vec2 p=f.xy;
        float k=f.z,t=f.w;
        vec4 c=shade;
        if(k>5.5){
          // A soft cone with a narrow bright core. Geometry follows the
          // emitter and tapers towards its origin, without any extra pass.
          float axial=(p.y+1.)*.5;
          float lateral=max(0.,1.-p.x*p.x);
          c.a*=lateral*lateral*(1.-smoothstep(.08,1.,axial));
        }else if(k>.5){
          float r=dot(p,p);
          if(r>1.)discard;
          if(k<1.5)c.a*=pow(1.-sqrt(r),2.65);
          else {
            vec2 uv=p*.28+vec2(t*.057,-t*.16);
            vec3 a=texture2D(noiseMap,uv).rgb;
            float n=texture2D(noiseMap,uv*1.36+a.rg*.144+t*.047).r;
            float h=1.-sqrt(r)+.84*(a.r-.5)+.68*(n-.5);
            float edge=1.-smoothstep(.58,1.,r);
            if(k<2.5){
              c.rgb*=.48+.95*n+.45*a.g;
              c.a*=smoothstep(.01,.66,h)*edge*smoothstep(.0,.21,elevation);
            }else if(k<4.5){
              float heat=clamp(h*.92+.49*(a.g-.5)-p.y*.16,0.,1.);
              vec3 flame=mix(c.rgb*vec3(.48,.21,.26),c.rgb*1.45,smoothstep(.07,.6,heat));
              vec3 white=k<3.5 ? vec3(1.22,1.,.62) : vec3(.8,1.14,1.2);
              c.rgb=mix(flame,white,smoothstep(.46,1.,heat));
              c.a*=edge*smoothstep(.035,.46,h)*smoothstep(-.03,.27,elevation);
            }else {
              c.a*=smoothstep(.09,.43,h)*edge*(.65+.35*a.b);
            }
          }
        }
        gl_FragColor=c;
      }`
  });
  const mesh=new T.Mesh(geo,mat);mesh.renderOrder=additive?9:8;
  mesh.frustumCulled=false;scene.add(mesh);
  let count=0;
  function quad(a,b,c,d,col,alpha,mode=0,seed=0,ab=alpha,ac=alpha,ad=alpha){
    if(count>=capacity*4)return;
    const r=(col>>16)/255,g=(col>>8&255)/255,bl=(col&255)/255;
    function vertex(p,x,y,opacity){
      pos.setXYZ(count,p.x,p.y,p.z);rgba.setXYZW(count,r,g,bl,opacity);
      param.setXYZW(count++,x,y,mode,seed);
    }
    vertex(a,-1,-1,alpha);vertex(b,1,-1,ab);vertex(c,1,1,ac);vertex(d,-1,1,ad);
  }
  function flush(){
    geo.setDrawRange(0,count/4*6);mesh.visible=count>0;
    if(count)for(const attr of [pos,rgba,param]){
      attr.clearUpdateRanges();attr.addUpdateRange(0,count*attr.itemSize);attr.needsUpdate=true;
    }
    count=0;
  }
  return {quad,flush};
}

export function createCombatFX(scene,camera,light){
  const tex=turbulence(),lightFX=batch(scene,tex,true,4096),smoke=batch(scene,tex,false,580);
  const right=new V(),up=new V(),view=new V(),east=new V(1,0,0),north=new V(0,0,1);
  const motes=[],history=[],trail=[];
  let now=0,lastTime=-1,low=false,lastCut=0,stepDistance=0,previous,previousState;
  let flash=0,reduced=false,danger=red,apex=amber;
  const offset=(p,v,n)=>p.clone().addScaledVector(v,n);
  function sprite(p,r,color,a,k=1,seed=0,stretch=1,spin=0,ground=false){
    if(a<.006||r<=0)return;
    const x=ground?east:right,y=ground?north:up;
    const u=x.clone().multiplyScalar(cos(spin)*r).addScaledVector(y,sin(spin)*r);
    const v=y.clone().multiplyScalar(cos(spin)*r*stretch).addScaledVector(x,-sin(spin)*r*stretch);
    const l=p.clone().sub(u),h=p.clone().add(u);
    (k>=2?smoke:lightFX).quad(l.clone().sub(v),h.clone().sub(v),h.add(v),l.add(v),color,a,k,seed);
  }
  function line(a,b,w,color,alpha,tail=1,end=1){
    const side=b.clone().sub(a).cross(view).normalize().multiplyScalar(w*.5);
    lightFX.quad(a.clone().sub(side),a.clone().add(side),offset(b,side,end),offset(b,side,-end),color,alpha*tail,0,0,alpha*tail,alpha,alpha);
  }
  function streak(a,b,w,color,alpha){
    line(a,b,w*4,color,alpha*.17,0);
    line(a,b,w*1.6,color,alpha*.46,.1);
    line(a,b,w,core,alpha,0);
  }
  function ring(center,r,w,col,a){
    let old,inner;
    const segments=low?22:40;
    for(let i=0;i<=segments;i++){
      const v=dir(TAU*i/segments),p=offset(center,v,r),q=offset(p,v,-w);
      if(old)lightFX.quad(old,p,q,inner,col,a,0,0,a,0,0);
      old=p;inner=q;
    }
  }
  function emit(kind,p,v,life,r,col,gravity=0,drag=0){
    if(motes.length>=Math.min(budget.motes,low?380:760))return;
    motes.push({kind,p:p.clone(),v,life,r,col,gravity,drag,age:0,seed:random()*48});
  }
  function sparks(p,n,col,speed,angle=null){
    for(let i=0;i<(low?n*.62:n);i++){
      const v=dir(angle===null?random()*TAU:angle+rand(-1,1),rand(-.4,1.2)).multiplyScalar(rand(.22,1)*speed);
      emit('spark',p,v,rand(.13,.56),rand(.012,.046),i%3?col:hot,16,2.1);
    }
  }
  function illuminate(p,c,strength){
    if(reduced)strength*=.28;
    if(strength<=flash)return;
    light.position.copy(p);light.color.setHex(c);flash=strength;
  }
  function explode(e){
    const p=at(e,.38),r=min(6,max(1.2,e.size*.05)),blue=e.kind===1&&e.source===1;
    const bombard=e.kind===0&&e.source===9;
    const col=bombard?apex:blue?ice:0xff5a0a;
    illuminate(at(e,1.5),bombard?apex:blue?ice:amber,65*r);
    emit('flash',p,new V(),.21,r*1.72,bombard?apex:blue?ice:hot);
    emit('shock',at(e,.12),new V(),.36,bombard?r:r*1.25,bombard?apex:blue?ice:0xffcc83);
    emit('char',at(e,.048),new V(),5,r*1.18,0x100f12);
    const n=reduced?4:low?10:16;
    for(let i=0;i<n;i++){
      const a=i*2.4+rand(-.3,.3),d=rand(.32,1),v=dir(a,rand(.15,.8)).multiplyScalar(d*r);
      emit('flame',p,v.clone().multiplyScalar(3.2),rand(.31,.67),r*rand(.36,.67),col,-1.6,4.6);
      emit('smoke',p,v.clone().multiplyScalar(2.8),rand(.95,1.92),r*rand(.42,.74),0x38363a,-1.3,3.4);
      emit('dust',at(e,.23),dir(a,.063).multiplyScalar(r*4),rand(.54,1.05),r*.42,0x968374,0,3.1);
      emit('chip',p,dir(a,rand(.3,1.6)).multiplyScalar(rand(4,10)),rand(.48,1.18),rand(.025,.089),0x292125,19,1);
    }
    sparks(p,reduced?6:54,bombard?apex:blue?ice:amber,22);
  }
  function event(e,held,kit,driving){
    if(driving&&(e.kind===2||e.kind===6))return;
    const p=at(e),k=e.source,aim=dir(e.angle);
    if(e.kind<=1){explode(e);return}
    if(e.kind===10){
      const force=sat(e.size-1),tint=k===6?apex:k===5?0xd989ff:k===3?0xbaff44:amber;
      p.y=.86;
      emit('contact',p,new V(),.13,1.05+.63*force,tint);
      emit('dust',p,aim.multiplyScalar(3+force*3),.36,.68+.34*force,k===3?0x789d37:0x922823,1,3);
      if(reduced)return;
      illuminate(p,tint,7+force*9);
      sparks(p,6+force*6,tint,8+force*6,e.angle);
      if(!low&&force>.5)emit('shock',at(e,.11),new V(),.23,1.5+force,tint);
      for(let i=0;i<(low?2:5);i++){
        const v=dir(e.angle+rand(-.87,.87),rand(.18,.8)).multiplyScalar(rand(3,6)+force*3);
        emit('chip',p,v,.54,rand(.035,.077),k===3?0x546421:0x5c1415,17,1.6);
      }
    }else if(e.kind===2){
      if(k!==held.id)return; // Auxiliary weapons do not flash the held barrel.
      const twin=held.issue===21,arc=held.issue===22,trident=held.issue===20;
      const tip=held.g.localToWorld(new V(twin?(held.shotSide||1)*.041:0,.071,held.len));
      const axis=held.g.getWorldDirection(new V());
      const tint=arc||k===3||k===9||k===17||k===19?ice:k===7?0xcc66ff:trident||k===8?0x58ffce:amber;
      if(k!==12&&k!==16&&!(kit&8)){
        illuminate(tip,tint,18*e.size);
        emit('muzzle',tip,axis,.066,(trident?.4:.69)*e.size,tint);
        if(trident&&!reduced)for(const side of [-1,1]){
          const nozzle=held.g.localToWorld(new V(side*.058,.071,held.len+.024));
          emit('muzzle',nozzle,axis,.055,.32,tint);
        }
        if(arc&&!reduced)emit('shock',tip,new V(),.12,.49,ice);
        emit('smoke',tip,axis.clone().multiplyScalar(1.9),.41,.31,0x939496,-2,2);
        if(k===1||k===11||k===13)sparks(tip,7,tint,6,e.angle);
      }
      if(!twin&&!arc&&[0,1,10,11,14,18].includes(k)){
        const breech=held.g.localToWorld(new V(-.065,.09,.09));
        emit('brass',breech,dir(e.angle+1.62,1.1).multiplyScalar(rand(1.6,2.7)),1.42,.045,0xffce74,13,1);
      }
    }else if(e.kind<=5){
      const wall=e.kind===4,metal=wall||e.size===2,slash=k===5;
      const critical=e.kind===3&&e.size===3;
      const c=k===4?0xacff36:k===9?apex:slash||k===17||k===19?ice:critical?0xffbd58:metal?amber:0xff6033;
      if(wall&&e.size===0)p.y=.06;
      if(e.size===3)p.y=1.7;
      if(k===19||k===17){
        emit('shock',p,new V(),.19,k===19?1.37:.86,ice);
        sparks(p,6,ice,4.1,e.angle);
      }
      if(wall){
        illuminate(p,c,3.7);
        emit('char',at(e,.053),new V(),2.4,.26,0x1e1912);
      }
      // Hit cues give the target centre. Bring the flare to the incoming
      // side of the body so the mesh doesn't swallow the first frame.
      if(e.kind===3)p.addScaledVector(aim,metal?-.65:-.31);
      if(metal||slash||critical)sparks(p,slash?12:8,c,slash?11:7,e.angle);
      else sparks(p,low?3:5,c,5,e.angle);
      if(critical)illuminate(p,c,8);
      emit(e.kind===3?'contact':'flash',p,new V(),critical?.145:.098,critical?1.25:metal||slash?1.04:.64,c);
      emit('dust',p,aim.multiplyScalar(1.7),.34,.62,metal?0xb4aaa3:k===4?0x7cb92f:0x842626,1,3);
      if(!metal)for(let i=0;i<5;i++)emit('chip',p,dir(e.angle+rand(-.72,.72),rand(-.5,.6)).multiplyScalar(rand(2,6)),.46,.028,0x570f12,13,2);
    }else if(e.kind===6){
      const c=k?red:ice;
      illuminate(offset(p,aim,1),c,10);
      sparks(offset(p,aim,1.25),7,c,6,e.angle);
    }else if(e.kind===8){
      const hit=offset(p,aim,-.32);
      const tint=k===6?apex:k===5?0xdc95ff:danger;
      emit('contact',hit,new V(),.11,k===6?1.42:k===2?1.1:.88,tint);
      emit('dust',hit,aim.multiplyScalar(2.1),.31,.51,0x9c3928,1,4);
      sparks(hit,k===6?10:6,tint,4.8,e.angle);
    }else if(e.kind===9){
      const c=k===1?0x96f7ed:k===2?0xff875e:0xffcc84;
      sparks(p,k===1?17:k===3?4:10,c,k===1?9:6,e.angle);
      if(k!==3){emit('flash',p,new V(),.089,k===1?.81:.5,c);illuminate(p,c,k===1?19:8)}
    }else if(e.kind===7){
      const c=[amber,red,ice,amber,0x64ff99,0x82edff][k];
      emit('shock',at(e,.13),new V(),.61,8,c);
      sparks(p,26,c,10);illuminate(p,c,38);
    }
  }
  function drawMotes(dt){
    let count=0;
    for(const m of motes){
      if(m.age>=m.life)continue;
      motes[count++]=m;
      const {kind,p,v,r,col,seed,age}=m;
      const f=age/m.life,a=1-f;
      if(kind==='spark'){
        const q=offset(p,v,-min(.049,.56/max(.1,v.length())));
        line(q,p,r*2.5,col,a*.32,0);
        line(q,p,r,col,a,0);sprite(p,r*4,col,a*.56);
      }else if(kind==='brass'||kind==='chip'){
        const angle=seed+min(age,.84)*21;
        const end=offset(p,dir(angle,.61*sin(angle*2)),r);
        const side=dir(angle+1.57).multiplyScalar(r*.48);
        const start=offset(p,dir(angle),-r);
        smoke.quad(start.clone().sub(side),start.add(side),end.clone().add(side),end.sub(side),col,sat(a*5));
        if(kind==='brass')line(p,end,.024,col,a);
      }else if(kind==='muzzle'){
        const len=r*(.5+.6*a);
        sprite(p,len*1.8,col,a*.87);
        sprite(offset(p,v,len*.26),len*.49,col,a,3,seed);
        line(p,offset(p,v,len),len*.24,hot,a,.96,.01);
        for(let i=0;i<5;i++){
          const ray=offset(p,v,len*(.25+.16*sin(i+seed)));
          ray.addScaledVector(dir(seed+i*2.51,sin(i*4.11)),len*.26);
          line(p,ray,len*.095,hot,.8*a,.95,.01);
        }
      }else if(kind==='shock'){
        ring(p,r*(1-a*a*a),r*.091,col,a*a*.65);
        sprite(p,r*(1-a*a)*1.8,col,a*a*.5,1,0,1,0,true);
      }else if(kind==='char')sprite(p,r,col,sat(a*3)*.92,5,seed,1,seed,true);
      else if(kind==='flash'||kind==='contact'){
        sprite(p,r*(1+.5*f),col,a*a*(reduced?.55:1.4));
        if(kind==='contact'&&!reduced){
          sprite(p,r*.33,core,a);
          sprite(p,r*(.55+.9*f),col,a*a,1,0,.072,seed*.008-.18);
        }
      }
      else if(kind==='flame'){
        const sz=r*(.38+.66*sin(f*2.89));
        sprite(p,sz,col,sat(a*1.72),(col&255)>(col>>16)?4:3,seed+age*2,1.19,seed+f);
        sprite(p,sz*1.53,col,a*.113);
      }else if(kind==='smoke'){
        sprite(p,r*(.34+f*1.29),col,sat(f*7)*sat(a*1.8)*.78,2,seed+age,.94,seed+f*.57);
      }else if(kind==='dust'){
        sprite(p,r*(.51+.68*f),col,.76*a,2,seed+age,.83,seed+f*.31);
      }
      if(kind!=='muzzle'){
        p.addScaledVector(v,dt);v.multiplyScalar(exp(-m.drag*dt));v.y-=m.gravity*dt;
        if(p.y<.045&&m.gravity>0){
          p.y=.045;v.y=Math.abs(v.y)*.32;v.x*=.6;v.z*=.6;
        }
      }
      m.age+=dt;
    }
    motes.length=count;
  }
  // Sample the physical blade in world space. The fading strip joins consecutive
  // poses, while the outgoing pressure wave uses the actual collision radius.
  function sword(st,held){
    if(st.cut!==lastCut){history.length=0;lastCut=st.cut}
    const u=1-st.bladeTime/st.bladePeriod;
    const color=st.wepLv[2]>=6?red:ice;
    if(held.blade&&u>.17&&u<.61){
      const tip=held.g.localToWorld(new V(0,.06,held.len));
      const base=held.g.localToWorld(new V(0,0,.167));
      if(history.length>=18)history.shift();
      if(history.at(-1)?.time!==now)history.push({tip,base,time:now});
      sprite(tip,.53,color,.72);
      streak(base,tip,.034,color,.99);
    }
    while(history.length&&now-history[0].time>.151)history.shift();
    if(history.length<2)return;
    const tips=new T.CatmullRomCurve3(history.map(sample=>sample.tip));
    const grips=new T.CatmullRomCurve3(history.map(sample=>sample.base));
    const steps=(history.length-1)*4;
    let edge=history[0].tip,hand=history[0].base;
    for(let i=1;i<=steps;i++){
      const u=i/steps,b=tips.getPoint(u),base=grips.getPoint(u);
      const opacity=sat(1-(now-history[history.length-1].time)/.105)*Math.pow(u,.8);
      lightFX.quad(edge,b,base,hand,color,.47*opacity,0,0,.51*opacity,0,0);
      line(edge,b,.097,color,opacity*.35);
      line(edge,b,.032,core,opacity);
      edge=b;hand=base;
    }
  }
  function crescent(b,p,forward){
    const side=new V(-forward.z,0,forward.x),r=b.radius*.05;
    const color=b.evo?red:ice,fade=sat(b.life/.115);
    let prior,tail,outer,oldWeight=0;
    const count=low?20:32;
    for(let j=0;j<=count;j++){
      const t=2*j/count-1,weight=(1-t*t)*fade;
      const head=offset(p,side,t*r*1.11).addScaledVector(forward,-r*.66*t*t);
      head.y+=.44*t+.093*sin(t*3);
      const back=offset(head,forward,-r*(.15+.62*(1-t*t)));
      const second=offset(head,forward,-r*(.07+.1*(1-t*t)));
      if(j){
        lightFX.quad(prior,head,back,tail,color,oldWeight*.68,0,0,weight*.68,0,0);
        const width=.061*sqrt(max(.01,weight));
        line(prior,head,width*2.8,color,(weight+oldWeight)*.15);
        line(prior,head,width,core,(weight+oldWeight)*.49);
        line(outer,second,.026,color,oldWeight*.86);
      }
      prior=head;tail=back;outer=second;oldWeight=weight;
    }
    sprite(p,r*.79,color,fade*.49);
  }
  function bullet(b){
    const p=at(b,1.28+b.altitude*.05),k=b.kind,v=new V(b.vx,b.vz||0,b.vy).normalize();
    if(k===5){crescent(b,p,v);return}
    const tint=k===4?0xaaff16:k===9?apex:k===7?0xe452ff:k===8?0x33ffde:k===2||k===12||k===17||k===19?ice:b.evo?0xff6737:amber;
    if(k===16){
      line(offset(p,v,-1.6),p,.069,0x435669,1);
      line(offset(p,v,-1.55),p,.018,0xe0d9c3,1);
      line(p,offset(p,v,.32),.16,0xeaf8ff,.98,1,.07);
      streak(offset(p,v,-2.4),offset(p,v,-1.4),.034,tint,.95);
    }else if(k===19||k===17){
      const frozen=k===19;
      sprite(p,frozen?.83:.56,ice,.91);
      streak(offset(p,v,frozen?-.77:-1.42),p,frozen?.129:.066,ice,.92);
      if(frozen)sprite(offset(p,v,-.44),.55,0xb8e9fe,.42,2,b.life*6,1.28);
    }else if(k===15){
      sprite(p,1.32,tint,.96,3,now*3+b.life*4,1.28);
      sprite(offset(p,v,-.63),.87,amber,.67,3,now*3);
    }else if(k===3||k===13||k===6){
      if(k!==6){
        const progress=1-sat(b.life*(k===13?Math.hypot(b.vx,b.vy)/552:1.3));
        p.y=.28+1.1*(1-progress)+sin(progress*Math.PI)*2.45;
      }
      sprite(p,.22,0x232020,1,5,9);
      sprite(p,.56,amber,.8);
      streak(offset(p,v,-.95),p,.068,tint,.94);
      if(k===6||k===3)sprite(offset(p,v,-.24),.37,amber,.88,3,now*4);
    }else if([4,7,8,9].includes(k)){
      const r=k===7?.72:.42;
      sprite(p,r*2.27,tint,.85);sprite(p,r,tint,1,k===9&&(tint&255)>(tint>>16)?4:3,now*3);
      streak(offset(p,v,-r*2),p,r*.31,k===9?danger:tint,.93);
    }else{
      const len=(reduced?.55:1)*min(k===11?2.8:k===1||k===14?.85:k===12?.95:1.85,
        max(.36,Math.hypot(b.vx,b.vy)*.0017));
      streak(offset(p,v,-len),p,k===11?.067:.042,tint,.88);
      sprite(p,.26,tint,.86);
    }
  }
  // Strike direction is locked on the first observed windup. Charge beams
  // already contain the simulation's exact origin and committed endpoint.
  const windups=new Map(),nearby=[],scores=[];
  const edgeA=new V(),edgeB=new V(),innerA=new V(),innerB=new V();
  function warningArc(z,angle,charge){
    const reach=(z.r+playerRadius+15)*.05,steps=low?8:14;
    const x=z.x*.05,y=z.y*.05,fade=.36+.53*charge;
    for(let i=0;i<=steps;i++){
      const a=angle+Math.PI*(i/steps-.5),dx=cos(a),dz=sin(a);
      const inner=reach-(reduced?.14:.08+.26*charge);
      edgeB.set(x+dx*reach,.106,y+dz*reach);
      innerB.set(x+dx*inner,.106,y+dz*inner);
      if(i)lightFX.quad(edgeA,edgeB,innerB,innerA,danger,fade,0,0,fade,0,0);
      edgeA.copy(edgeB);innerA.copy(innerB);
    }
  }
  function swipe(z,angle,tint){
    // .55 is contact, not a guarantee of damage. Only cue 8 makes a hit flash.
    const head=sat((contact+.116-z.atkAnim)/.232);
    const opacity=sat(head*3)*sat((z.atkAnim-.34)/.16);
    if(opacity<=0||reduced)return;
    const heavy=z.kind===2||z.kind===6,side=z.id%2?1:-1;
    const reach=z.r*.05+.62,height=heavy?2.1:1.32,steps=low?4:7;
    const x=z.x*.05,y=z.y*.05;
    let prior=0;
    for(let i=0;i<=steps;i++){
      const u=i/steps,t=max(0,head-(1-u)*.49)-.5;
      const yaw=angle+side*t*(heavy?.86:2.52);
      const r=reach*(1-.78*t*t),h=height-t*(heavy?2.86:.86);
      const dx=cos(yaw),dz=sin(yaw),weight=u*opacity;
      edgeB.set(x+dx*r,h,y+dz*r);
      innerB.set(x+dx*(r-.32),h-.13,y+dz*(r-.32));
      if(i){
        lightFX.quad(edgeA,edgeB,innerB,innerA,tint,prior*.66,0,0,weight*.66,0,0);
        line(edgeA,edgeB,heavy?.064:.037,hot,weight,prior/weight);
      }
      edgeA.copy(edgeB);innerA.copy(innerB);prior=weight;
    }
  }
  function lane(b,z,charge,tint){
    const start=new V(b.x1*.05,.115,b.y1*.05),end=new V(b.x2*.05,.115,b.y2*.05);
    const axis=end.clone().sub(start).normalize(),side=new V(-axis.z,0,axis.x);
    const radius=(z.r+playerRadius)*.05;
    lightFX.quad(offset(start,side,-radius),offset(start,side,radius),
      offset(end,side,radius),offset(end,side,-radius),danger,.035+.062*charge);
    for(const sign of [-1,1]){
      const a=offset(start,side,sign*radius),q=offset(end,side,sign*radius);
      line(a,q,.088,danger,.55+.42*charge);
      line(q,offset(q,side,-sign*.43),.09,tint,.95);
    }
    line(start,end,.066,danger,.74);
    const tip=start.clone().lerp(end,reduced?.82:.12+.86*charge);
    for(const sign of [-1,1])line(offset(tip,axis,-.69).addScaledVector(side,sign*.64),tip,.12,tint,.98);
  }
  function rush(z,angle,tint,district){
    const boss=z.kind===6,p=at(z,.13),forward=dir(angle),side=dir(angle+Math.PI/2);
    const r=z.r*.05;
    for(const sign of [-1,1]){
      const q=offset(p,side,sign*r*.66);
      if(!reduced){
        const tail=offset(q,forward,boss?-3.75:z.kind===5?-2.56:-1.24);
        tail.y+=boss?.41:.15;
        if(boss&&district===8)tail.addScaledVector(side,sign*1.18);
        line(tail,q,boss?.33:.13,tint,.64,0);
        line(tail,q,.054,hot,.86,0);
        if(boss&&district===3)sprite(tail,.68,tint,.72,3,now*3+sign,1.54);
        if(boss&&district===0)line(offset(tail,side,.28*sign),offset(q,side,.28*sign),.09,amber,.85,0);
      }
      sprite(q,r*.76,danger,.84,1,0,1,0,true);
    }
  }
  function infected(st){
    // Rank first, then draw only a handful of actions, even in a stampede.
    // No per-enemy meshes or timers. Replays and paused frames use atkAnim.
    const limit=low?4:9;
    nearby.length=scores.length=0;
    if(!st.field.floor)for(const z of st.zombies){
      const f=z.flags;
      if(z.culled||z.hp<=0||(!(f&96)&&(!(z.atkAnim>.34)||f&4)))continue;
      const d=(st.px-z.x)**2+(st.py-z.y)**2;
      if(d>(z.kind===6?880:420)**2)continue;
      const score=d-(z.kind===6?1000000:z.kind===5&&f&176?200000:0);
      let i=nearby.length;
      if(i>=limit&&score>=scores[limit-1])continue;
      while(i&&scores[i-1]>score){
        if(i<limit){scores[i]=scores[i-1];nearby[i]=nearby[i-1]}
        i--;
      }
      scores[i]=score;nearby[i]=z;
    }
    for(const [id,track] of windups)if(!nearby.some(z=>z.id===id))windups.delete(id);
    for(const z of nearby){
      const f=z.flags,boss=z.kind===6,elite=z.kind===5;
      const tint=boss?apex:elite?0xd989ff:z.kind===3?0xbaff44:danger;
      const dx=st.px-z.x,dy=st.py-z.y;
      let track=windups.get(z.id);
      if(!track||(!(f&32)&&z.atkAnim>track.anim+.01)){
        track={angle:Math.atan2(dy,dx),x:z.x,y:z.y,
          ranged:(z.kind===3||boss)&&(dx*dx+dy*dy>(z.r+playerRadius+12)**2||(!boss&&st.elevation>=21))};
        windups.set(z.id,track);
      }
      const prev=track.flags;
      track.anim=z.atkAnim;track.flags=f;
      if(f&32&&(track.x!==z.x||track.y!==z.y))track.angle=Math.atan2(z.y-track.y,z.x-track.x);
      track.x=z.x;track.y=z.y;
      if(f&64){
        const p=at(z,boss?2.3:1.62),r=z.r*.05;
        sprite(p,r*.98,0x66ffd4,.59);
        for(const sign of [-1,1]){
          const tip=offset(p,right,sign*r*.55),base=offset(p,right,sign*r*.78);
          line(offset(base,up,.21),tip,.067,0x85ffcf,.92);
          line(offset(base,up,-.21),tip,.067,0x85ffcf,.92);
        }
        if(prev!==undefined&&!(prev&64)&&!reduced){
          sparks(at(z,.42),boss?12:6,tint,boss?9:5);
          emit('dust',at(z,.21),new V(0,.57,0),.4,r*1.22,0x998b7d);
        }
        continue;
      }
      if(f&32){rush(z,track.angle,tint,st.district);continue}
      if((boss||elite)&&(f&128)){
        const b=st.beams.find(b=>b.kind===3&&!!b.evo===boss&&(b.x1-z.x)**2+(b.y1-z.y)**2<16**2);
        if(b){
          track.angle=Math.atan2(b.y2-b.y1,b.x2-b.x1);
          lane(b,z,sat((1-z.atkAnim)/.44),tint);
          continue;
        }
      }
      const charge=sat((1-z.atkAnim)/(1-contact));
      if(track.ranged){
        const mouth=offset(at(z,boss?2.6:1.48),dir(track.angle),boss?.78:.43);
        const strength=sat((z.atkAnim-.41)/.14);
        sprite(mouth,(boss?2.3:.92)*(.44+.56*charge),tint,strength*(.54+.54*charge));
        if(!reduced)sprite(mouth,boss?.43:.2,core,strength*charge);
        continue;
      }
      if(!boss&&st.elevation>=21)continue;
      if(z.atkAnim>contact)warningArc(z,track.angle,charge);
      swipe(z,track.angle,tint);
    }
  }
  function beam(b){
    // Charge lanes are consumed once per live attacker above. The simulation
    // can send several overlapping kind-3 beams for a single Stalker.
    if(b.kind===3)return;
    const sky=b.kind===2;
    const a=new V(b.x1*.05,1.32,b.y1*.05);
    const end=sky?new V(a.x,16,a.z):new V(b.x2*.05,a.y,b.y2*.05);
    if(b.kind===4){
      const toward=end.clone().sub(a).normalize();
      crescent({radius:28,evo:true,life:b.a*.25},a.lerp(end,1-b.a*b.a),toward);
      line(a,end,.075,red,b.a*.75,.1);
      return;
    }
    if(b.kind===1){
      streak(a,end,.16*b.a,b.evo?amber:ice,b.a);
      return;
    }
    const tint=sky?apex:b.evo?0xd578ff:ice;
    let last=a;
    const count=min(42,Math.ceil(a.distanceTo(end)*3.7)+3);
    for(let i=1;i<=count;i++){
      const p=a.clone().lerp(end,i/count);
      const r=sky?.47:.136;
      if(i!==count)p.add(new V(rand(-r,r),rand(-r,r),rand(-r,r)));
      line(last,p,.19,tint,b.a*.23);line(last,p,.081,tint,b.a*.78);
      line(last,p,.034,core,b.a);sprite(p,.33,tint,b.a*.27);
      if(i%4===2)line(p,offset(p,dir(i,rand(-1,1)),r*3),.028,tint,b.a,.9,.02);
      last=p;
    }
    sprite(sky?a:end,sky?2.4:1.16,tint,b.a);
  }
  function zone(z){
    const p=at(z,.095),r=z.r*.05,a=sat(z.a*4);
    if(z.kind===3){
      // Remains visible below the first-person warning, even if the blast
      // centre falls outside the view. Inner ring contracts towards impact.
      ring(p,r,.17,danger,.94);
      if(!reduced)ring(p,r*sat(z.a),.12,hot,.94);
      sprite(p,r,danger,.42+.31*(1-z.a),1,0,1,0,true);
      return;
    }
    if(z.kind===2){
      sprite(p,r*1.21,0x110718,a,5,now,1,now,true);
      for(let i=0;i<4;i++){
        let last=p;
        for(let j=1;j<=16;j++){
          const t=j/16,q=offset(p,dir(i*1.571+now*3+t*3),t*r);
          q.y+=.6*(1-t);
          line(last,q,.04+.12*t,0xd175ff,a*(1-t));last=q;
        }
      }
      return;
    }
    const blue=z.kind===1,c=blue?ice:0xff5609,n=low?17:29;
    sprite(p,r*1.45,c,.87*a,1,0,1,0,true);
    for(let i=0;i<n;i++){
      const t=now+i*13.43,s=r*(.19+.06*sin(t*8));
      const q=offset(p,dir(i*2.4),sqrt(i/n)*r*.88);
      q.y=s*.79;
      sprite(q,s,c,.85*a,blue?4:3,t*2,1.46+.41*cos(t*9),sin(t*6)*.23);
      if(i%4===0){
        const h=(t*1.15)%1;q.y+=h*1.61;
        line(q,offset(q,up,.096),.034,hot,(1-h)*a);
      }
    }
  }
  function shafts(st,p){
    if(low)return;
    for(let i=0;i<st.lamps.length;i++){
      const lamp=st.lamps[i];
      if(st.outages.has(i))continue;
      const r2=(lamp.x-p.x)**2+(lamp.z-p.z)**2;
      if(r2>32**2)continue;
      const origin=new V(lamp.x,lamp.fixtureY??5.62,lamp.z),base=new V(lamp.x,.08,lamp.z);
      const opacity=(1-r2/1024)*(.14+.11*st.mist+.05*st.rain-.045*st.daylight);
      sprite(origin,1.88,st.lampColor,opacity*3.8);
      lightFX.quad(offset(origin,right,-.24),offset(origin,right,.24),
        offset(base,right,2.9),offset(base,right,-2.9),st.lampColor,opacity,6);
    }
    if(!st.flashlight||st.first||st.car?.time>0||!st.torchDirection)return;
    const axis=st.torchDirection,side=new V(-axis.z,0,axis.x).normalize();
    const start=offset(p,axis,.53);start.y+=1.4+st.elevation*.05-.56*st.stance;
    const end=offset(start,axis,9);
    lightFX.quad(offset(start,side,-.07),offset(start,side,.07),
      offset(end,side,2.5),offset(end,side,-2.5),0xb4eaff,.064+.06*st.mist,6);
  }
  function dashTrail(st,p){
    if(st.reduced||st.first){trail.length=0;return}
    if(st.dashT>0&&previous&&p.distanceToSquared(previous)<25){
      if(!trail.length)trail.push({p:previous,time:now-.02});
      if(p.distanceToSquared(trail[trail.length-1].p)>.012){
        if(trail.length>=18)trail.shift();
        trail.push({p,time:now});
      }
    }
    while(trail.length&&now-trail[0].time>.185)trail.shift();
    for(let i=1;i<trail.length;i++){
      const a=trail[i-1],b=trail[i],fade=sat(1-(now-b.time)/.185);
      const edge=new V(b.p.z-a.p.z,0,a.p.x-b.p.x).normalize();
      for(const sign of [-1,1]){
        const left=offset(a.p,edge,sign*.38),right=offset(b.p,edge,sign*.38);
      left.y=right.y=.61+st.elevation*.05;
        line(left,right,.18,ice,fade*.3);
        line(left,right,.035,0xa5fff2,fade*.88);
      }
    }
  }
  function tireSpray(st,p,dt){
    if(!previous||dt<=0)return;
    const distance=Math.hypot(p.x-previous.x,p.z-previous.z);
    if(distance<=0||distance>5)return;
    const speed=sat(distance/(dt*16)),wet=st.rain>.15;
    // Space puffs by road distance so idle and paused cars leave no trail.
    stepDistance+=distance;
    const spacing=reduced?2.6:low?1.28:.78;
    const spray=stepDistance>=spacing,streaks=!low&&speed>.46;
    if(!spray&&!streaks)return;
    if(spray)stepDistance%=spacing;
    const forward=dir(st.aim),side=new V(-forward.z,0,forward.x);
    const axle=offset(p,forward,-1.45);
    for(const sign of [-1,1]){
      const tire=offset(axle,side,sign*.91);
      if(spray){
        const v=forward.clone().multiplyScalar(-1-speed*2).addScaledVector(side,sign*rand(.42,1.2));
        v.y=wet?1.2:.65;
        emit('dust',tire,v,wet?.26:.39,.19+.28*speed,wet?0x9eb8ca:0x9d8873,wet?4:0,1.7);
      }
      if(streaks){
        const tail=offset(tire,forward,-2.3*speed).addScaledVector(side,.18*sign);
        line(tail,tire,.045,wet?0xbce5ff:0xffce94,(speed-.46)*.66,0);
      }
    }
  }
  function update(st,dt,held,small){
    reduced=!!st.reduced;
    low=small||reduced||budget.live<=7;now+=dt;
    danger=st.danger?parseInt(st.danger.slice(1),16):red;
    apex=apexColors[st.district]??amber;
    right.setFromMatrixColumn(camera.matrixWorld,0);
    up.setFromMatrixColumn(camera.matrixWorld,1);
    view.setFromMatrixColumn(camera.matrixWorld,2);
    if(!st.phase||st.runTimeS<lastTime||previousState?.field.floor!==st.field.floor||previousState?.district!==st.district){
      motes.length=history.length=trail.length=0;flash=stepDistance=0;previous=null;
      windups.clear();nearby.length=0;
    }
    lastTime=st.runTimeS;
    flash*=exp(-17*dt);
    if(st.phase){
      const p=new V(st.px*.05,.085,st.py*.05);
      const driving=st.car?.time>0;
      if(driving!==(previousState?.car?.time>0)){
        previous=null;stepDistance=history.length=trail.length=0;
      }
      const reach=(st.immersive?(low?33:49):low?24:33)**2;
      const near=(o,extra=0)=>(o.x-st.px)**2+(o.y-st.py)**2<reach*400+extra;
      shafts(st,p);
      p.y+=st.elevation*.05;
      if(driving)tireSpray(st,p,dt);
      else dashTrail(st,p);
      if(!driving&&previous){
        const distance=p.distanceTo(previous);
        stepDistance+=distance;
        if(distance>0&&stepDistance>(st.dashT>0?.43:1.86)){
          const v=previous.clone().sub(p).normalize().multiplyScalar(1.4);
          emit('dust',p,v,.33,st.dashT>0?.76:.28,0x8d867c,-1.75,1.4);
          stepDistance=0;
        }
      }
      previous=p;
      if(st!==previousState)for(const e of st.cues)if(near(e))event(e,held,st.kitMask,driving);
      previousState=st;
      infected(st);
      if(!driving)sword(st,held);
      for(const b of st.beams)beam(b);
      const count=min(6,st.wepLv[5]+1);
      if(!driving&&!st.field.floor&&st.wepLv[5])for(let i=0;i<count;i++){
        const a=st.orbitAng+i*TAU/count;
        const radius=(86+st.wepLv[5]*5)*.05*(1+.15*st.pasLv[4])*(st.heroId===3?1.22:1);
        const center=new V(p.x,.91,p.z);
        for(let j=0;j<6;j++)line(offset(center,dir(a-.062*(j+1)),radius),offset(center,dir(a-.062*j),radius),.087,st.wepLv[5]>=6?amber:ice,(6-j)*.095);
      }
      for(const b of st.bullets)if(near(b))bullet(b);
      for(const z of st.zones)if(near(z,400000))zone(z);
      for(let i=Math.max(0,st.decals.length-budget.marks);i<st.decals.length;i++){
        const d=st.decals[i];
        if(near(d))sprite(at(d,.034),d.r*.072,d.kind===2?0x110f10:d.kind===1?0x456710:0x550e14,.78,5,d.x,1,d.y,true);
      }
      drawMotes(dt);
    }
    light.intensity=flash;
    smoke.flush();lightFX.flush();
  }
  return {update};
}
