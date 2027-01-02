// A starter ID selects a model and firing mechanism for the entire run.
// Progression, fusions and attachments remain on the original receiver.
export const issues=[
  {id:20,slot:0,name:'Trident',evo:'Fivefold',pair:0,load:'Triple shot',
    desc:'Three piercing darts in a tight fan. One cartridge per volley, 15 per magazine.',
    evoDesc:'Five piercing darts per cartridge with a faster firing cycle.'},
  {id:21,slot:1,name:'Breach Twin',evo:'Double Fault',pair:1,load:'Double barrel',
    desc:'Two quick shots before the breech opens. Nine pellets per shell at close range.',
    evoDesc:'Fifteen piercing pellets per shell. The magazine mod speeds up reloading.'},
  {id:22,slot:11,name:'Arc Driver',evo:'Stormline',pair:0,load:'Chain shock',
    desc:'Five charged slugs per cell. The first hit arcs to nearby infected.',
    evoDesc:'Faster electrical slugs pierce fourteen more targets and arc farther.'}
];
export function issueFor(st,slot){
  const issue=issues[st.starter-20];
  return issue?.slot===slot?issue:null;
}
