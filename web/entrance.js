import {coverHeights} from './scenery.js';
// Film the live boss during the existing Blood warning. This lens replaces the
// gameplay lens for one draw only. The simulation and player's aim never move.
export function bossLens(T,titles,places){
  const view=new T.PerspectiveCamera(39,1,.08,180);
  const look=new T.Vector3(),eye=new T.Vector3(),to=new T.Vector3();
  const ray=new T.Ray(),hit=new T.Vector3(),box=new T.Box3();
  const hud=document.getElementById('hud');
  const title=document.createElement('div');
  title.id='encounter';
  title.innerHTML='<small></small><strong></strong><span>Fire or dodge to skip</span>';
  document.body.append(title);title.hidden=true;
  let dismissed=false,active=false,branch=0;
  const angles=[0,1.08,-1.08,1.43,-1.43,1.78,-1.78];
  function prepare(st,disabled){
    if(!st.phase||st.bossWarnT<=0){dismissed=false;branch=0}
    if(!disabled&&st.phase===1&&st.bossWarnT>0&&(st.pvx**2+st.pvy**2>1100||st.blending))dismissed=true;
    st.intro=!disabled&&!dismissed&&!st.reduced&&st.phase===1&&st.bossWarnT>.08&&
      st.contract%4===1&&!(st.contract&4);
  }
  function lens(st,main){
    const boss=st.intro&&st.zombies.find(z=>z.kind===6);
    let rolling=!!(boss&&boss.skinned);
    if(rolling){
      const t=Math.min(1,1-st.bossWarnT/1.4),wide=main.aspect>1.12;
      const distance=(wide?5.85:7.4)-t*.72;
      const base=Math.atan2(st.py-boss.y,st.px-boss.x);
      let angle;
      look.set(boss.x*.05,1.70+.22*t,boss.y*.05);
      // Choose a consistent side of the target, including both ends of the move.
      // This keeps the camera out of the pillars on the Overpass.
      function blocked(a){
        eye.set(look.x+distance*Math.cos(a),.72+.29*t,look.z+distance*Math.sin(a));
        ray.set(look,to.subVectors(eye,look).normalize());
        for(const o of st.obstacles){
          box.min.set(o.x*.05-.14,0,o.y*.05-.14);
          box.max.set((o.x+o.w)*.05+.14,coverHeights[o.kind],(o.y+o.h)*.05+.14);
          if(ray.intersectBox(box,hit)&&look.distanceToSquared(hit)<distance*distance)return true;
        }
        return false;
      }
      if(!active)branch=angles.findIndex(a=>!blocked(base+a-.17)&&!blocked(base+a+.17));
      angle=base+(angles[branch]||0)-.17+.34*t;
      if(branch<0||blocked(angle)){rolling=false;dismissed=true}
      view.aspect=main.aspect;view.fov=wide?41:47;
      view.position.copy(eye);
      if(wide)look.addScaledVector(to.set(-Math.sin(angle),0,Math.cos(angle)),1.04);
      view.lookAt(look);view.updateProjectionMatrix();
    }
    if(rolling!==active){
      active=rolling;
      title.hidden=!rolling;
      hud.classList.toggle('boss-shot',rolling);
      if(rolling){
        title.children[0].textContent='BOSS RUSH   /   '+places[st.district];
        title.children[1].textContent=titles[st.district];
      }
    }
    return rolling?view:main;
  }
  return {prepare,lens};
}
