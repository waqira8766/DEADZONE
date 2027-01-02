// Group connected triangles before separating parts. Each shell keeps its shape.
export function diagram(group){
  let entries=null,previous=0;
  return amount=>{
    if(amount===previous)return;
    if(!entries){
      entries=[];
      group.traverse(mesh=>{
        if(!mesh.isMesh||!mesh.geometry.index)return;
        const attr=mesh.geometry.attributes.position,index=mesh.geometry.index.array;
        const parent=Int32Array.from({length:attr.count},(_,i)=>i);
        function root(i){
          while(parent[i]!==i){parent[i]=parent[parent[i]];i=parent[i]}
          return i;
        }
        for(let i=0;i<index.length;i+=3){
          const v=root(index[i]);
          parent[root(index[i+1])]=v;parent[root(index[i+2])]=v;
        }
        const sums=new Map(),src=attr.array.slice(),offset=new Float32Array(src.length);
        for(let i=0;i<attr.count;i++){
          const key=root(i);
          if(!sums.has(key))sums.set(key,[0,0,0,0]);
          const c=sums.get(key);
          for(let j=0;j<3;j++)c[j]+=src[i*3+j];
          c[3]++;
        }
        for(let i=0;i<attr.count;i++){
          const c=sums.get(root(i)),x=c[0]/c[3],y=c[1]/c[3],z=c[2]/c[3];
          offset[3*i]=Math.abs(x)>.036?Math.sign(x)*.095:0;
          offset[3*i+1]=y>.135?.15:y<-.025?-.16:0;
          offset[3*i+2]=z>.49?.23:z<-.05?-.16:z>.29?.09:0;
        }
        entries.push({src,offset,attr,mesh});
      });
    }
    for(const {src,offset,attr,mesh} of entries){
      for(let i=0;i<src.length;i++)attr.array[i]=src[i]+amount*offset[i];
      attr.needsUpdate=true;
      mesh.geometry.boundingSphere=null;mesh.geometry.boundingBox=null;
    }
    previous=amount;
  };
}
export const kits=Array(20).fill(0);
try{
 const saved=JSON.parse(localStorage.dzOptics);
 for(let i=0;i<20;i++)if(Number.isInteger(saved[i]))kits[i]=saved[i]&15;
}catch{}

// Half angle of the widest standing volley, including random dispersion.
// Standard = rank 1; evolved = rank 6. See game.blood and equipment.blood.
const spread={
  0:[.025,.08+.025],1:[2*.082,5*.082],9:[0,.12],
  10:[.065,.07+.065],11:[0,0],12:[0,2*.11],13:[0,.28],
  14:[2*.115,6*.115],15:[.065,.21+.065],16:[0,.136],
  17:[0,0],18:[.065,.022+.065],19:[.123,2*.123],
  20:[.045,.09],21:[4*.062,7*.062],22:[0,0]
};
export function compareKit(id,evo,saved,draft){
  if(!spread[id])return null;
  const angle='±'+(spread[id][Number(evo)]*180/Math.PI).toFixed(1)+'°';
  // Attachments affect first-person animation and zoom, not shot dispersion.
  const stats=[
    ['Damage',8,108],['Recoil',2,72],['Range',8,90],['Accuracy',0,0]
  ];
  return stats.map(([name,bit,value])=>{
    const format=kit=>bit?((kit&bit?value:100)+'%'):angle;
    return [name,format(saved),format(draft)];
  });
}
