// Render one 8-bar cue off the main thread. The loop has a short silent tail
// and reuses one buffer across deployments, pause and master mute.
export async function startScore(context,output){
  const beat=.75,rate=24000;
  const render=new OfflineAudioContext(1,32*beat*rate,rate);
  function note(at,key,length,level,attack,type='sine'){
    const tone=render.createOscillator(),env=render.createGain();
    const t=at*beat,end=t+length*beat;
    tone.type=type;
    tone.frequency.value=440*2**((key-69)/12);
    env.gain.setValueAtTime(0,t);
    env.gain.linearRampToValueAtTime(level,t+attack);
    env.gain.exponentialRampToValueAtTime(.0001,end-.012);
    env.gain.linearRampToValueAtTime(0,end);
    tone.connect(env).connect(render.destination);
    tone.start(t);tone.stop(end);
  }
  const roots=[38,38,34,36,38,41,39,33];
  for(const [bar,root] of roots.entries()){
    const t=bar*4;
    note(t,root,3.95,.105,.48,'triangle');
    note(t+.25,root+19,3.6,.048,.81);
    for(const offset of [0,1.5,2.25,3.5]){
      note(t+offset,root-5,.46,offset===0?.14:.068,.009);
      note(t+offset,root+7,.29,.034,.006,'triangle');
    }
  }
  for(const [t,key] of [[3,65],[5.5,64],[6.25,57],[11,60],[14,55],[18.5,69],[19.25,65],[23,60],[26.5,58],[29,57]]){
    note(t,key,2.45,.045,.023);
    note(t+.5,key+12,1.9,.012,.055);
  }
  const source=context.createBufferSource();
  source.buffer=await render.startRendering();
  source.loop=true;
  source.connect(output);
  source.start();
  return source;
}
