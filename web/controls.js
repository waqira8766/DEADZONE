// Keep the action labels live. SVG silhouettes are masked separately from text
// so swapping JUMP for CLIMB never replaces or re-parses a DOM icon.
const symbols={
  fire:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="2.2" fill="black" stroke="none"/><path d="M12 1v6m0 10v6M1 12h6m10 0h6"/>',
  jump:'<path d="M2 21h7m6 0h7M12 18V3M5 10l7-7 7 7M5 16l7-7 7 7"/>',
  climb:'<path d="M2 20h7v-6h6V8h7M4 12l9-9M6 3h7v7"/>',
  vault:'<circle cx="16" cy="4" r="2" fill="black" stroke="none"/><path d="m2 11 5-4 5 1 3 5h4M12 8l-4 5-5 3m5-3 6-3 7 2M10 22v-5h10v5M8 17h14"/>',
  blocked:'<circle cx="12" cy="12" r="9"/><path d="m6 6 12 12"/>',
  roll:'<path d="M5 8a8.3 8.3 0 1 1-1 8M2 5l2 6 6-2M8 16a4 4 0 1 0 1-5"/><circle cx="12" cy="14" r="1.8" fill="black" stroke="none"/>',
  overdrive:'<path d="M14 2 4 14h7l-1 8 10-13h-7Z"/><path d="M2 9h3M1 5h7m9 12h5m-7 3h4"/>',
  'blade rush':'<path d="M5 19 19 5M7 14 21 2l-2 7-9 8M3 13l8 8M2 22l3-3"/>',
  'emp storm':'<path d="m14 2-7 11h5l-2 9 7-12h-5zM5 6a9 9 0 0 0 0 12m14 0a9 9 0 0 0 0-12"/>',
  firestorm:'<path d="M10 2c2 7-6 7-6 13a8 8 0 0 0 16 0c0-3-1-5-3-7l-2 4c2-6-2-9-5-10ZM9 20c-1-3 2-5 3-7 1 3 4 4 3 7"/>',
  lifeline:'<path d="m12 2 9 4v6c0 5-5 8-9 10-4-2-9-5-9-10V6zM8 12h8m-4-4v8"/>',
  deadeye:'<path d="M1 12q11-15 22 0Q12 27 1 12Z"/><circle cx="12" cy="12" r="4"/><path d="M12 1v4m0 14v4"/>'
};
const masks={};
for(const [id,path] of Object.entries(symbols)){
  const svg='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="black" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">'+path+'</svg>';
  masks[id]='url("data:image/svg+xml,'+encodeURIComponent(svg)+'")';
}
function bind(id,label,resolve){
  const button=document.getElementById(id);
  if(!button)return;
  let prev;
  const update=()=>{
    const glyph=resolve(label?.textContent.trim().toLowerCase());
    if(glyph===prev)return;
    prev=glyph;
    button.style.setProperty('--control-icon',masks[glyph]);
    button.dataset.glyph=glyph;
  };
  update();
  if(label)new MutationObserver(update).observe(label,{childList:true,characterData:true,subtree:true});
}
bind('shoot',null,()=> 'fire');
bind('btn-dash',null,()=> 'roll');
bind('jump',document.getElementById('jump'),text=>text==='crossing'?'vault':masks[text]?text:'jump');
bind('power',document.getElementById('power-name'),text=>masks[text]?text:'overdrive');
