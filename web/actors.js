import {kits} from './bench.js';
import {issueFor,issues} from './issue.js';
import {reloadPose,supportGrip} from './reload.js';
import {budget} from './budget.js';
import {fittings,autonomous,specialist} from './arsenal.js';
import {swordPose,turn,infectedMotion} from './motion.js';
import {createRigs} from './rigs.js';
// DEADZONE • Field equipment, infected and survivor animation.
// All dimensions in metres. Local +Z is forward. Each rigid body segment is a
// single indexed mesh, regardless of how many panels or fittings it carries.
export function createActors(T, scene) {
  const PI = Math.PI, TAU = PI * 2, S = 0.05;
  const {sin, cos, sqrt, atan2, max, min, abs} = Math;
  const clamp = (x,a,b) => min(b,max(a,x));
  const V = (x=0,y=0,z=0) => new T.Vector3(x,y,z);
  const X = V(1,0,0), Y = V(0,1,0), DOWN = V(0,-1,0), Z = V(0,0,1);
  const group = parent => { const g = new T.Group(); parent.add(g); return g; };
  const root = group(scene); root.name = 'Field units';
  // Seeded ripstop and oxide grain. UVs are in object space so the weave stays
  // attached to sleeves, straps and boots while the bones move.
  function weave() {
    const n=128, pixels=new Uint8Array(n*n*4);
    let seed=213359;
    for(let y=0;y<n;y++) for(let x=0;x<n;x++) {
      seed=(Math.imul(1664525,seed)+1013904223)>>>0;
      const random=seed/4294967296;
      const d=240+random*15-((x+y)%4===0?14:0)-((x-y)%16===0?12:0)
        - (sin(x*TAU/32)*cos(y*TAU/64)+1)*5;
      const i=(x+y*n)*4; pixels[i]=pixels[i+1]=pixels[i+2]=d; pixels[i+3]=255;
    }
    const t=new T.DataTexture(pixels,n,n,T.RGBAFormat);
    t.wrapS=t.wrapT=T.RepeatWrapping; t.magFilter=T.LinearFilter;
    t.minFilter=T.LinearMipmapLinearFilter; t.generateMipmaps=true; t.needsUpdate=true;
    return t;
  }
  const cloth=weave();
  const field = new T.MeshStandardMaterial({vertexColors:true, map:cloth, roughness:.76,
    metalness:.09, emissive:0x15212a, emissiveIntensity:.38});
  const firearm = new T.MeshStandardMaterial({vertexColors:true, map:cloth, roughness:.38,
    metalness:.43, emissive:0x1c2830, emissiveIntensity:.36});
  const signal = new T.MeshBasicMaterial({vertexColors:true,toneMapped:false});
  const blood = new T.MeshStandardMaterial({vertexColors:true, map:cloth, roughness:.71,
    metalness:.025, emissive:0x231914, emissiveIntensity:.33});
  const black=0x1e272b, leather=0x333638, gunmetal=0x45505a, edge=0x829098,
    nickel=0xbcc4c2, brass=0xc89144, tan=0xb49869, red=0x992d27, ivory=0xe6ddc8;
  const tintCache=new Map();
  function rgb(hex) {
    if (!tintCache.has(hex)) tintCache.set(hex,new T.Color(hex));
    return tintCache.get(hex);
  }
  // Loft an elliptical or softly squared section along the local Y axis.
  // Each section specifies [height, halfWidth, halfDepth, forward, lateral].
  // The normal is computed from neighboring ring tangents, including the seam.
  const vec=V(), basis=new T.Quaternion(), angle=new T.Euler();
  const unit=new T.Quaternion();
  const sphereRings=new Map(), ringXY=new Map();
  function rings(n,squareness) {
    const key=n*100+squareness;
    if(!ringXY.has(key)) {
      const a=[];
      for(let i=0;i<n;i++) {
        const t=(i+(squareness<1?.5:0))*TAU/n;
        const x=sin(t), z=cos(t);
        a.push([Math.sign(x)*abs(x)**squareness,Math.sign(z)*abs(z)**squareness]);
      }
      ringXY.set(key,a);
    }
    return ringXY.get(key);
  }
  class Parts {
    constructor(){this.pos=[];this.idx=[];this.cols=[];this.uv=[];}
    shape(hex,x,y,z,rows,n=10,q=unit,sq=1) {
      const a=this.pos.length/3, col=rgb(hex), xy=rings(n,sq);
      for(let j=0;j<rows.length;j++) {
        const [h,rx,rz,dz=0,dx=0]=rows[j];
        const ao=(j===0?.73:j===1?.9:1)*(j===rows.length-1?1.07:1);
        for(let i=0;i<n;i++) {
          const [u,v]=xy[i];
          vec.set(u*rx+dx,h,v*rz+dz).applyQuaternion(q);
          this.pos.push(vec.x+x,vec.y+y,vec.z+z);
          this.uv.push((vec.x+vec.z*.54+x)*2.5,(vec.y+vec.z*.64+y)*2.5);
          this.cols.push(col.r*ao,col.g*ao,col.b*ao);
          if(j>0) {
            const l=a+(j-1)*n+i, r=a+(j-1)*n+(i+1)%n;
            this.idx.push(l,r,l+n,r,r+n,l+n);
          }
        }
      }
      const b=a+(rows.length-1)*n;
      for(let i=1;i<n-1;i++) this.idx.push(a,a+i+1,a+i,b,b+i,b+i+1);
      return this;
    }
    box(hex,x,y,z,w,h,d,rx=0,ry=0,rz=0,bevel=.12) {
      const k=min(h*.27,w*bevel,d*bevel), a=w*.5,b=h*.5,c=d*.5;
      basis.setFromEuler(angle.set(rx,ry,rz,'YXZ'));
      const rows = bevel===0 ? [[-b,a,c],[b,a,c]] :
        [[-b,a-k*.62,c-k*.62],[-b+k,a,c],[b-k,a,c],[b,a-k*.62,c-k*.62]];
      return this.shape(hex,x,y,z,rows,bevel===0?4:8,basis,bevel===0?.001:.19);
    }
    egg(hex,x,y,z,rx,ry,rz,n=10,ax=0,ay=0,az=0) {
      const count=n<8?4:n<12?6:8;
      if(!sphereRings.has(count)){
        const rings=[];
        for(let i=0;i<=count;i++) {
          const a=(i/count-.5)*PI; rings.push([sin(a),max(.035,cos(a))]);
        }
        sphereRings.set(count,rings);
      }
      basis.setFromEuler(angle.set(ax,ay,az,'YXZ'));
      return this.shape(hex,x,y,z,sphereRings.get(count).map(([y,r])=>[y*ry,r*rx,r*rz]),n,basis);
    }
    pipe(hex,x1,y1,z1,x2,y2,z2,r,r2=r,n=7) {
      vec.set(x2-x1,y2-y1,z2-z1);
      const len=vec.length();
      if(len<.00001)return this;
      basis.setFromUnitVectors(Y,vec.divideScalar(len));
      return this.shape(hex,x1,y1,z1,[[0,r,r],[len,r2,r2]],n,basis);
    }
    ring(hex,x,y,z,r,thick,n=12) {
      for(let i=0;i<n;i++) {
        const u=i*TAU/n,v=(i+1)*TAU/n;
        this.pipe(hex,x+r*cos(u),y,z+r*sin(u),x+r*cos(v),y,z+r*sin(v),thick,thick,5);
      }
      return this;
    }
    geo(){
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(this.pos,3));
      g.setAttribute('color',new T.Float32BufferAttribute(this.cols,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(this.uv,2));
      g.setIndex(this.idx); g.computeVertexNormals(); g.computeBoundingSphere();
      return g;
    }
    mount(parent,mat=field){
      const m=new T.Mesh(this.geo(),mat);
      m.castShadow=mat!==signal; m.receiveShadow=mat!==signal;
      parent.add(m);return m;
    }
  }
  function shadowTexture(){
    const data=new Uint8Array(64*64*4);
    for(let y=0;y<64;y++)for(let x=0;x<64;x++){
      const i=(x+y*64)*4;
      data[i]=data[i+1]=data[i+2]=255;
      data[i+3]=Math.round(255*max(0,1-((x-31.5)**2+(y-31.5)**2)/990)**2);
    }
    const map=new T.DataTexture(data,64,64,T.RGBAFormat);
    map.magFilter=T.LinearFilter; map.minFilter=T.LinearFilter; map.needsUpdate=true;
    return map;
  }
  const shade=new T.MeshBasicMaterial({map:shadowTexture(),color:0x0f141a,
    transparent:true,opacity:.82,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
  const shadePlane=new T.PlaneGeometry(1,1);shadePlane.rotateX(-PI/2);
  const shadow=new T.InstancedMesh(shadePlane,shade,360);
  shadow.frustumCulled=false; shadow.instanceMatrix.setUsage(T.DynamicDrawUsage);
  root.add(shadow);
  const stm=new T.Matrix4();
  function contact(x,z,w,d,height=0) {
    if(shadow.count>=360)return;
    stm.makeScale(w,1,d);stm.setPosition(x,height+.035,z);
    shadow.setMatrixAt(shadow.count++,stm);
  }
  const palette=[
    // fatigues, plate, webbing, painted bands, lamps, smoked faceplate
    [0x4c625d,0x788876,0x9b956f,0xe4c895,0xa2edff,0x315069],
    [0x3d4553,0x666d79,0x635955,0xc94c35,0xff8c69,0x692d2b],
    [0x415c71,0x7a9096,0x6f7165,0xe1ae35,0x8cf8ff,0x204861],
    [0x8c4832,0x7c7265,0x594e40,0xe49733,0xffbd59,0x6e3820],
    [0x445e55,0x98a79a,0x817d64,0xdee4df,0x96ffbb,0x184644],
    [0x5e5544,0x9a896b,0x807157,0xc39351,0xffdd91,0x5c4527]
  ];
  // Sewn pockets and raised closures are part of the torso batch.
  function pouch(p,x,y,z,w,h,col,fastener) {
    p.box(col,x,y,z,w,h,.076);
    p.box(col,x,y+h*.23,z+.037,w*1.02,h*.46,.025,.06);
    p.box(fastener,x,y+h*.03,z+.053,w*.26,h*.34,.009);
  }
  function torso(id){
    const p=new Parts(), lit=new Parts();
    const [suit,plate,web,mark,lamp]=palette[id];
    const bulk=[1.03,.92,.97,1.11,.94,1][id];
    p.shape(suit,0,0,0,[[-.12,.164,.131],[.03,.19,.136],[.19,.165,.124],
      [.39,.224,.139],[.52,.254,.133],[.59,.20,.116],[.638,.087,.083]],14);
    p.shape(plate,0,0,0,[[.105,.192,.135],[.14,.217,.156],[.38,.24,.168],
      [.48,.224,.15],[.57,.18,.129],[.59,.159,.113]],12,unit,.47);
    p.shape(black,0,0,0,[[.566,.119,.108],[.609,.146,.121],[.66,.138,.117],
      [.69,.11,.1]],12);
    p.shape(web,0,0,0,[[.58,.139,.118],[.595,.152,.133],[.62,.149,.135],
      [.647,.118,.12]],14);
    p.shape(leather,0,0,0,[[-.034,.208,.164],[.037,.206,.158]],14,unit,.52);
    p.box(gunmetal,0,.002,.166,.115,.071,.032);
    p.box(edge,0,.002,.187,.074,.038,.012);
    p.box(plate,0,.38,.156,.31,.234,.048,-.08);
    for(let i=-2;i<=2;i++) {
      p.box(web,i*.063,.385,.179,.049,.018,.012);
      p.box(web,i*.063,.419,.179,.049,.016,.012);
    }
    for(const s of [-1,1]) {
      p.box(web,s*.155,.48,.148,.067,.25,.042,.22,0,.15*s);
      p.box(leather,s*.151,.478,.179,.065,.047,.017,.23,0,.15*s);
      p.box(edge,s*.151,.483,.192,.052,.008,.009,.23,0,.15*s,0);
      p.box(plate,s*.187,.554,.012,.114,.084,.259,.04,0,-.27*s);
      p.box(mark,s*.194,.596,.02,.059,.012,.178,.04,0,-.27*s);
      p.box(web,s*.169,.002,.13,.086,.098,.102,0,.34*s);
      p.box(leather,s*.166,.355,-.156,.059,.435,.078,0,0,-.08*s);
      pouch(p,s*.057,.219,.193,.103,.166,web,leather);
      pouch(p,s*.157,.216,.166,.089,.142,web,leather);
      p.box(gunmetal,s*.055,.312,.185,.084,.037,.051);
      p.box(brass,s*.055,.327,.196,.073,.012,.035);
    }
    // Radio, cable, safety latch and individually painted unit stripe.
    p.box(black,.158,.406,.203,.097,.121,.039);
    p.pipe(gunmetal,.194,.452,.21,.201,.621,.188,.008);
    for(let i=0;i<4;i++)p.box(edge,.152,.394+i*.014,.227,.059,.004,.006,0,0,0,0);
    lit.box(lamp,.129,.449,.226,.019,.009,.006);
    p.box(black,0,.495,.18,.171,.077,.022);
    for(let i=0;i<=id;i++)p.box(mark,(i-id/2)*.021,.493,.194,.012,.041,.008,0,0,-.22,0);
    p.box(web,0,.312,-.202,.356,.42,.159);
    p.box(plate,0,.315,-.273,.339,.295,.075);
    p.box(leather,0,.493,-.22,.354,.074,.161);
    for(const s of [-1,1]){
      p.box(black,s*.091,.306,-.306,.045,.365,.022);
      p.box(mark,s*.091,.446,-.318,.037,.05,.01);
      p.box(edge,s*.091,.352,-.322,.047,.028,.009);
    }
    if(id===3 || id===2){
      for(const s of [-1,1]){
        const x=s*.117;
        p.shape(id===3?0xb7412a:0x556f7e,x,.31,-.327,[[-.239,.05,.05],[-.22,.097,.097],[.18,.097,.097],[.221,.074,.074],[.244,.037,.037]],12);
        for(const y of [.165,.334,.446])p.pipe(y===.334?mark:gunmetal,x,y,-.327,x,y+.038,-.327,.101,.101,12);
        p.pipe(brass,x,.55,-.327,x,.59,-.327,.028);
        p.pipe(black,x,.59,-.327,s*.18,.616,-.12,.018);
        lit.box(lamp,x,.39,-.426,.031,.059,.012);
      }
    } else if(id===1){
      // Scabbard crosses the pack and remains visible from overhead.
      p.pipe(black,-.29,-.071,-.359,.286,.776,-.336,.04,.034,8);
      p.pipe(brass,.265,.742,-.337,.286,.776,-.336,.054,.054,8);
    } else {
      p.pipe(gunmetal,-.14,.49,-.236,-.18,.77,-.271,.013,.007);
      p.pipe(black,.18,.12,-.337,.18,.48,-.337,.046);
      p.pipe(mark,.18,.435,-.337,.18,.49,-.337,.05);
    }
    return {p,lit,bulk};
  }
  function helmet(id){
    const [suit,plate,web,mark,lamp,glass]=palette[id],p=new Parts(),lit=new Parts();
    p.shape(black,0,0,0,[[-.178,.07,.081,.022],[-.129,.113,.124,.022],[-.025,.136,.151],
      [.065,.137,.137],[.148,.082,.098]],16);
    // Hard-shell helmet, rolled rim, side rails and communications set.
    p.shape(plate,0,0,0,[[.032,.158,.186],[.066,.17,.194],[.142,.153,.161],
      [.185,.091,.115],[.202,.032,.045]],16,unit,.8);
    p.shape(black,0,0,0,[[.025,.164,.196],[.049,.17,.198]],16,unit,.8);
    p.box(mark,0,.178,-.002,.053,.043,.211);
    p.box(plate,0,.063,.153,.298,.038,id===5?.228:.121,.065);
    p.box(black,0,-.007,.132,.273,.102,.079);
    p.box(glass,0,-.007,.169,.256,.079,.036);
    lit.box(lamp,0,.009,.19,.198,.012,.008);
    for(const s of [-1,1]){
      p.egg(gunmetal,s*.149,-.03,-.008,.047,.079,.061);
      p.box(web,s*.156,.052,-.052,.035,.071,.168);
      for(let i=0;i<3;i++)p.box(black,s*.174,.055,-.11+i*.049,.011,.044,.028);
      p.pipe(leather,s*.11,-.05,.099,s*.073,-.134,.142,.023);
      p.box(plate,s*.081,-.081,.129,.057,.107,.035,.2,s*.54);
      if(id===1)p.pipe(mark,s*.132,.065,.072,s*.191,.232,.074,.037,.004);
      if(id===3 || id===4){
        p.pipe(black,s*.081,-.108,.138,s*.11,-.119,.211,.051,.063,12);
        p.pipe(mark,s*.11,-.119,.211,s*.117,-.122,.224,.062,.054,12);
        p.pipe(gunmetal,s*.117,-.122,.224,s*.12,-.123,.229,.045,.045,12);
      }
    }
    p.box(plate,0,-.102,.148,.126,.106,.075,.14);
    for(let i=-2;i<=2;i++)p.box(black,i*.019,-.108,.189,.009,.058,.009,.14,0,0,0);
    p.box(gunmetal,0,.117,.176,.089,.073,.053);
    if(id===4){
      p.box(red,0,.12,.207,.076,.023,.012);p.box(red,0,.12,.208,.024,.066,.012);
    } else if(id===2 || id===5)for(const s of [-1,1]){
      p.pipe(black,s*.047,.115,.148,s*.047,.115,.246,.042,.037,12);
      lit.pipe(lamp,s*.047,.115,.246,s*.047,.115,.248,.027,.027,12);
    } else p.box(mark,0,.119,.205,.045,.025,.011);
    p.pipe(black,.18,-.04,.001,.135,-.127,.17,.006);
    p.pipe(black,.135,-.127,.17,.081,-.122,.212,.008,.014);
    return {p,lit};
  }
  function limb(id,side,leg,lower){
    const [suit,plate,web,mark]=palette[id],p=new Parts(), r=leg?.112:.082;
    const l=leg?.402:.319;
    p.shape(suit,0,0,0,[[-l-.025,r*.64,r*.64],[-l+.02,r*.85,r*.87],[-l+.055,r*.81,r*.8],
      [-l+.087,r*.94,r*.91],[-l+.108,r*.87,r*.9],[-l*.44,r,r*1.09],[-.054,r*1.036,r*1.06],[.017,r*.87,r*.87],[.041,r*.35,r*.38]],10);
    if(leg && !lower){
      p.box(web,side*.091,-.181,.012,.073,.18,.143);
      p.box(plate,side*.117,-.137,.012,.046,.061,.147);
      p.shape(leather,0,0,0,[[-.302,.106,.111],[-.265,.107,.117]],10);
    } else if(leg){
      p.box(plate,0,-.048,.086,.166,.178,.076,-.14);
      p.box(web,0,-.046,.124,.121,.101,.021,-.14);
      p.box(leather,0,-.346,.003,.179,.171,.19);
      p.box(black,0,-.418,.047,.183,.124,.299);
      p.box(leather,0,-.417,.139,.181,.104,.143);
      p.box(black,0,-.475,.052,.191,.042,.322);
      for(let j=0;j<4;j++)p.box(web,0,-.304-j*.023,.102,.108,.009,.016,.1,0,.08*(j%2?1:-1));
    } else if(!lower){
      p.egg(plate,side*.032,-.044,0,.106,.13,.123,12);
      p.box(mark,side*.115,-.066,.006,.023,.049,.155,0,0,-.12*side);
      p.shape(web,0,0,0,[[-.231,.088,.092],[-.188,.093,.097]],10);
    } else {
      p.box(plate,0,-.128,.066,.121,.193,.047,.08);
      p.shape(leather,0,0,0,[[-.26,.075,.078],[-.22,.082,.086]],10);
      p.egg(black,0,-.299,0,.071,.079,.072);
      for(let i=0;i<3;i++)p.box(gunmetal,0,-.281-i*.022,.052,.092,.017,.033);
    }
    return p;
  }
  function weapon(id,evo,kit=kits[id]||0,issue=0){
    const g=new T.Group(),p=new Parts(),l=new Parts(),m=new Parts();
    const mag=new Parts(),bolt=new Parts(),shellParts=new Parts();
    const twin=issue===21,trident=issue===20,arc=issue===22;
    if(id===5||id===6)return autonomous(T,Parts,firearm,signal,id,evo);
    const paint=evo?0xcc8e3a:trident?0x337875:twin?0xa24b2a:arc?0x435499:[0x74805e,0x944432,0x932331,0x347098,0xaf431d,0x728da0,0x738271,0x683998,0x176a6d,0x406899,0x756958,0x798064,0x65807c,0xbc6c28,0x9e4230,0xb03921,0xdf6b29,0x225494,0x66764a,0x2680a7][id];
    const light=arc?0x7bdfff:trident?0x76ffcf:[0xffbf66,0xff773d,0xff4444,0x6aeaff,evo?0x6cdfff:0xff781f,0x73ecfb,0xa5edff,0xdf75ff,0x51ffdc,0x83eaff,0x87e9ef,0xffc866,0x7edfff,0xff9742,0xff9f6e,0xff8525,0xffb542,0x56c8ff,0xff923b,0x60ecff][id];
    const blade=id===2, bow=id===12, flame=id===15, heavy=id===13||flame||id===4;
    const barrel=evo&&id===0&&!trident||id===18||id===19, rail=id===9||id===3||id===7||id===8;
    const len=twin?.715:trident?.844:arc?1.036:id>=16?[1.164,.498,.954,.894][id-16]:blade?1.035:id===10?.479:id===11?.955:heavy?.76:id===1?.85:.714;
    if(id>=16)specialist(id,evo,p,l,m,len,paint,light);
    else if(blade){
      p.pipe(black,0,0,-.17,0,0,.136,.029);
      for(let i=0;i<11;i++)p.pipe(paint,0,0,-.153+.025*i,0,0,-.145+.025*i,.031);
      p.box(brass,0,0,.133,.146,.109,.028);
      for(let i=0;i<8;i++){
        const z=.133+i*.113,y=.063*(i/8)**2;
        p.box(nickel,0,y,z+.056,.021,.066-i*.005,.119,-.012-i*.017);
        l.box(evo?0xff5d38:0xd6efff,0,y-.027+i*.0025,z+.056,.023,.009,.123,-.012-i*.017);
      }
    }else{
      p.box(black,0,.052,twin?.083:.125,.107,.123,twin?.26:.346);
      p.box(paint,0,.077,twin?.104:.211,.118,.078,twin?.209:.338);
      p.box(gunmetal,0,-.017,.012,.066,.143,.073,.28);
      p.box(leather,0,.068,-.142,.09,.078,.237,.08);
      p.box(black,0,.05,-.253,.095,.157,.073,.08);
      p.box(edge,0,.065,-.21,.095,.021,.126);
      if(!twin)p.box(black,0,.056,.364,.094,.089,.202);
      if(heavy||barrel){
        mag.pipe(gunmetal,-.088,-.02,.182,.088,-.02,.182,.11,.11,16);
        for(const s of [-1,1])mag.pipe(paint,s*.088,-.02,.182,s*.098,-.02,.182,.084,.084,12);
      } else if(!bow&&id!==1){
        mag.box(gunmetal,0,-.057,.142,.074,.171,.087,-.23);
        mag.box(black,0,-.136,.161,.081,.017,.095,-.23);
        mag.pipe(brass,0,.021,.098,0,.021,.176,.012);
      }
      for(let i=0;i<(twin?6:10);i++)p.box(black,0,.122,.013+.031*i,.077,.021,.019,0,0,0,0);
      for(const s of [-1,1]) {
        if(!twin)for(let j=0;j<5;j++)p.box(black,s*.06,.076,.183+.036*j,.009,.026,.019,0,0,0,0);
        p.pipe(nickel,s*.053,.062,.046,s*.061,.062,.046,.01);
        if(bow){
          p.pipe(paint,0,.062,.48,s*.318,.057,.409,.031,.026);
          p.pipe(black,s*.318,.057,.409,s*.418,.056,.251,.022,.015);
          p.pipe(ivory,s*.418,.056,.251,0,.06,.108,.004);
          p.pipe(gunmetal,s*.418,.033,.251,s*.418,.079,.251,.045);
        }
        if(rail) {
          p.box(paint,s*.064,.075,.489,.054,.119,.439);
          l.box(light,s*.094,.081,.513,.009,.023,.354);
        }
      }
      if(twin){
        // A break action hinged at the front of the receiver. Both tubes,
        // the fore-end and the front sight rotate around this same pin.
        p.pipe(brass,-.081,.013,.21,.081,.013,.21,.021,.021,12);
        for(const s of [-1,1]){
          const x=s*.041;
          m.pipe(edge,x,.071,.209,x,.071,len,.041,.038,16);
          m.pipe(black,x,.071,.228,x,.071,len-.04,.042,.039,16);
          m.pipe(brass,x,.071,len-.05,x,.071,len-.035,.041,.041,16);
          m.pipe(0x0c1114,x,.071,len,x,.071,len+.002,.031,.031,16);
          m.pipe(0x141e23,x,.071,.205,x,.071,.21,.032,.032,16);
          if(kit&8)m.pipe(black,x,.071,len,x,.071,len+.12,.04,.04,16);
        }
        m.box(0x733d25,0,.011,.39,.146,.073,.252);
        for(let j=0;j<8;j++)m.box(paint,0,.01,.307+j*.023,.15,.078,.009);
        m.box(brass,0,.116,len-.027,.012,.022,.023);
      }else if(barrel){
        for(let i=0;i<6;i++){
          const x=cos(i*PI/3)*.049,y=sin(i*PI/3)*.049;
          m.pipe(edge,x,y,.303,x,y,len,.016);
        }
        for(const z of [.39,.595,.681])m.pipe(paint,0,0,z,0,0,z+.021,.078,.078,14);
      } else {
        const rad=heavy?.067:bow?.009:id===1?.035:.024;
        p.pipe(edge,0,.071,.31,0,.071,len,rad,rad,12);
        p.pipe(black,0,.071,len-.09,0,.071,len+.006,rad*1.29,rad*1.29,12);
        p.pipe(paint,0,.071,len-.077,0,.071,len-.061,rad*1.35,rad*1.35,12);
        if(id===1 || id===14){
          p.pipe(edge,0,.003,.289,0,.003,len-.058,.027);
          m.box(id===1?0x95633c:paint,0,-.061,.376,.108,.079,.163);
        }
        if(flame || id===3){
          for(let i=0;i<5;i++)p.pipe(brass,0,.071,.391+i*.043,0,.071,.41+i*.043,.073,.073,12);
          l.pipe(flame?0xff7722:light,0,.038,len,0,.038,len+.043,.019,.005);
        }
        if(trident){
          for(const s of [-1,1]){
            p.pipe(gunmetal,s*.058,.071,.32,s*.058,.071,len,.029,.029,12);
            p.box(paint,s*.067,.073,.495,.057,.11,.33);
            l.box(light,s*.098,.077,.498,.007,.014,.244);
            p.pipe(black,s*.058,.071,len-.108,s*.058,.071,len+.026,.035,.035,12);
            for(const z of [.656,.764,.793])p.pipe(brass,s*.058,.071,z,s*.058,.071,z+.011,.036);
          }
        }
        if(arc){
          for(let i=0;i<8;i++){
            const z=.414+i*.062;
            p.pipe(i%2?gunmetal:paint,0,.071,z,0,.071,z+.037,.085,.076,10);
            l.pipe(light,0,.071,z+.037,0,.071,z+.046,.068,.068,10);
          }
          for(const s of [-1,1]){
            p.box(edge,s*.088,.068,.654,.017,.043,.56);
            mag.box(light,s*.039,-.059,.145,.009,.081,.034,-.23);
          }
        }
      }
      if(id===11||bow||evo){
        p.box(black,0,.145,.094,.064,.061,.099);
        p.pipe(black,0,.19,-.057,0,.19,.247,.042,.054,10);
        p.pipe(edge,0,.19,.199,0,.19,.242,.058,.058);
        l.pipe(0x70c4da,0,.19,.246,0,.19,.248,.039);
      }else{
        p.box(black,0,.149,.072,.079,.064,.058);
        l.box(light,0,.152,.103,.058,.034,.011);
      }
      if(evo)for(const s of [-1,1])l.box(light,s*.06,.049,.105,.011,.015,.096);
    }
    if(id<16)fittings(id,evo,p,l,m,len,paint,light,mag,bolt,issue);
    if(id===1){
      shellParts.pipe(red,0,0,0,0,0,.082,.023,.023,12);
      shellParts.pipe(brass,0,0,-.009,0,0,.012,.025,.025,12);
    }
    if(id===18||id===19){
      mag.box(gunmetal,0,-.118,.095,.125,.224,.134);
      for(let j=0;j<5;j++)mag.box(j===1?light:paint,0,-.21+j*.032,.095,.135,.012,.142);
    }
    if(kit&1){
      p.box(black,0,.193,.174,.077,.07,.225);
      p.pipe(gunmetal,0,.23,.068,0,.23,.291,.049,.052,16);
      l.pipe(0x58dcd8,0,.23,.062,0,.23,.067,.035,.035,14);
      for(let j=0;j<4;j++)p.pipe(edge,0,.23,.095+.014*j,0,.23,.1+.014*j,.052);
    }
    if(kit&2){
      const grip=twin?m:p;
      grip.box(gunmetal,0,-.018,.355,.063,.045,.131);
      grip.box(black,0,-.08,.355,.062,.15,.063,-.14);
      for(let j=0;j<5;j++)grip.box(edge,0,-.053-j*.019,.35+j*.003,.066,.006,.069);
    }
    if(kit&4&&id!==1&&id!==17&&!bow&&id!==16){
      mag.box(gunmetal,0,-.112,.148,.081,.234,.099,-.08);
      for(let j=0;j<4;j++)mag.box(black,0,-.141-j*.023,.158,.086,.012,.103,-.08);
      mag.box(light,0,-.221,.159,.086,.009,.098);
    }
    if(kit&8&&!twin){
      p.pipe(black,0,.071,len-.035,0,.071,len+.146,.044,.039,16);
      for(let j=0;j<5;j++)p.pipe(edge,0,.071,len+j*.028,0,.071,len+.007+j*.028,.045);
      p.pipe(black,0,.071,len+.147,0,.071,len+.151,.021);
    }
    p.mount(g,firearm);l.mount(g,signal);
    const moving=m.pos.length?m.mount(g,firearm):null;
    const magazine=mag.pos.length?mag.mount(g,firearm):null;
    const handle=bolt.pos.length?bolt.mount(g,firearm):null;
    const shell=shellParts.pos.length?shellParts.mount(g,firearm):null;
    if(shell)shell.visible=false;
    if(twin){
      moving.geometry.translate(0,-.013,-.21);
      moving.position.set(0,.013,.21);
    }
    if(barrel||id===17)moving.position.y=.071;
    const flash=new Parts();
    for(let i=0;i<5;i++)flash.pipe(i%2?0xffbb45:0xfff2c5,0,.071,len,cos(i*1.257)*.093,.071+sin(i*1.257)*.093,len+.105+i*.022,.041,.001,5);
    const fire=flash.mount(g,signal); fire.visible=false;
    const supportZ=id===17?.049:id===1?.366:id>=16?.204:undefined;
    const articulated=[moving,magazine,handle,shell].filter(Boolean).map(mesh=>[mesh,g.children.indexOf(mesh)]);
    let spin=0,heat=0,recovery=0,chamber=0;
    // Keep the preview and first-person copy on the same mechanical timeline.
    function syncParts(copy){
      for(const [src,i] of articulated){
        const dst=copy.children[i];
        dst.position.copy(src.position);
        dst.quaternion.copy(src.quaternion);
        dst.visible=src.visible;
      }
    }
    function cycle(dt,shot=false,preview=false,r=null){
      if(shot)recovery=1;
      const stroke=r?.slide||0,drop=r?.drop||0;
      if(handle)handle.position.z=-.093*Math.max(stroke,Math.sin(PI*recovery)*.66);
      if(magazine){
        magazine.visible=drop<.997;
        magazine.position.set(.128*drop,(bow?.079:heavy?-.242:-.212)*drop,.035*drop-(bow?.126*stroke:0));
        magazine.rotation.z=.19*drop;
      }
      if(shell){
        shell.visible=!!r?.shell;
        if(shell.visible){
          shell.position.set(r.x,r.y,r.z-.048);
          shell.rotation.x=twin?.5*r.open:-.23;
        }
      }
      if(twin){
        moving.rotation.x=.54*(r?.open||0);
      }else if(id===17){
        moving.position.x=.173*(r?.open||0);
        moving.position.z=-.047*drop;
        if(shot)chamber+=TAU/(evo?8:6);
        spin+=(chamber-spin)*(1-Math.exp(-31*dt));
        moving.rotation.z=spin;
      }else if(barrel){
        const idle=preview?4.8:id===19?1.45:0;
        heat=shot?1:heat*Math.exp(-dt*3.1);
        spin=(spin+dt*(idle+heat*(id===19?9:23)))%TAU;
        moving.rotation.z=spin;
      }else if(moving){
        const offset=id===16?.198:.078;
        moving.position.z=-offset*Math.max(sin(PI*recovery),stroke);
        if(id===16)moving.position.y=.079*drop;
      }
      recovery=max(0,recovery-dt/(id===16?.46:.27));
    }
    return {g,moving,fire,barrel,blade,bow,len,id,issue,heavy:heavy||barrel,supportZ,syncParts,cycle};
  }
  const hero=group(root),upper=group(hero),lower=group(hero),head=group(upper);
  head.position.set(0,.771,.032);
  const rigs=createRigs(root);
  const profiles=new Map(), guns=new Map();
  let current=null,held=null;
  function fallbackProfile(id) {
    if(!profiles.has(id)){
      const t=torso(id),h=helmet(id);
      const pieces=[t.p.mount(upper),t.lit.mount(upper,signal),h.p.mount(head),h.lit.mount(head,signal)];
      pieces[0].scale.x=pieces[1].scale.x=t.bulk;
      const arms=[],legs=[];
      for(const s of [-1,1]) for(const leg of [false,true]) {
        const parent=leg?lower:upper;
        const a=limb(id,s,leg,false).mount(parent),b=limb(id,s,leg,true).mount(parent);
        pieces.push(a,b); (leg?legs:arms).push({a,b,s});
      }
      profiles.set(id,{pieces,arms,legs});
    }
    if(current!==profiles.get(id)){
      if(current)current.pieces.forEach(o=>o.visible=false);
      current=profiles.get(id);current.pieces.forEach(o=>o.visible=true);
    }
  }
  function gear(gun,evo,issue){
    const key=(issue?.id??gun)+(evo?100:0)+kits[gun]*1000;
    if(!guns.has(key)){
      guns.set(key,weapon(gun,evo,kits[gun],issue?.id));
      // A run can hold six weapons. Retire older previews and superseded
      // levels after gear changes, without releasing any shared material.
      if(guns.size>9){
        const stale=guns.keys().next().value;
        guns.get(stale).g.traverse(o=>o.geometry?.dispose());
        guns.delete(stale);
      }
    }
    if(held!==guns.get(key)){
      if(held)held.g.removeFromParent();
      held=guns.get(key);upper.add(held.g);
      guns.delete(key);guns.set(key,held);
    }
  }
  const elbow=V(),d=V(),bend=V(),dest=V();
  function placeArm(a,b,s,hand) {
    a.position.set(s*.268,.513,0);
    d.subVectors(hand,a.position);const len=d.length();d.normalize();
    bend.set(s*.43,-1,-.28);bend.addScaledVector(d,-bend.dot(d)).normalize();
    elbow.lerpVectors(a.position,hand,.5).addScaledVector(bend,sqrt(max(.002,.31*.31-len*len*.25)));
    b.position.copy(elbow);
    d.subVectors(elbow,a.position);a.scale.y=d.length()/.319;a.quaternion.setFromUnitVectors(DOWN,d.normalize());
    d.subVectors(hand,elbow);b.scale.y=d.length()/.3;b.quaternion.setFromUnitVectors(DOWN,d.normalize());
  }
  const drones=[weapon(6,false),weapon(6,true)];
  const blades=[false,true].map(evo=>{
    const base=weapon(5,evo).g;
    return Array.from({length:6},(_,i)=>i?base.clone():base);
  });
  for(const d of drones)root.add(d.g);
  for(const b of blades.flat())root.add(b);
  const tmp=new T.Object3D(),frame=new T.Matrix4(), trunk=new T.Matrix4(), seg=new T.Matrix4(), pose=new T.Matrix4();
  const pools=new Map(),all=[];
  function batch(parts,mat,cap) {
    const m=new T.InstancedMesh(parts.geo(),mat,cap); m.frustumCulled=false;
    m.instanceMatrix.setUsage(T.DynamicDrawUsage);m.count=0;root.add(m);all.push(m);return m;
  }
  function infected(k,sector){
    const key=k===6?6+sector:k;
    if(pools.has(key))return pools.get(key);
    const p=new Parts(),arm=new Parts(),leg=new Parts(),lights=new Parts();
    const coat=[0x917a69,0xad4330,0x536477,0x83903b,0xc86a29,0x755387,0x875141][k];
    const skin=[0xa49d82,0xb86854,0x997665,0x91ad63,0xbe8053,0x93788a,0x987366][k];
    const runner=k===1,brute=k===2,elite=k===5,boss=k===6,big=brute||elite||boss;
    const accent=boss?[0xf2a543,0xff5554,0xbcfc61,0xff681e,0x4ae0ee,0xffcb4a,0xffab76,0xff685e,0x67facc][sector]:
      [0xf9bb75,0xff5136,0xffb74e,0xc3ff40,0xff8829,0xe698ff][k];
    const w=boss?.364:brute?.345:elite?.303:runner?.18:.222;
    // Pull the first ring into tattered cloth without adding faces to the batch.
    function fray(part,start,tears){
      tears.forEach((drop,i)=>{part.pos[start+i*3+1]-=drop;});
    }
    const hem=p.pos.length;
    p.shape(coat,0,0,0,[[-.06,runner?.164:.201,.151],[.13,runner?.141:.177,.144],[.341,w,.152,.044],
      [.51,w*1.08,.179,.072],[.573,w*.85,.155,.093],[.596,.097,.112,.138]],8);
    fray(p,hem,[.006,.112,.021,.073,.012,.146,.058,.097]);
    p.box(leather,0,.022,.009,runner?.321:.38,.059,.296,0,0,0,0);
    p.shape(skin,0,.69,.205,[[-.152,.065,.084,.051],[-.093,.093,.107,.029],
      [-.022,.13,.131,.007],[.046,.136,.13],[.131,.103,.116,-.032],[.16,.062,.072,-.049]],8);
    // Recessed eye sockets, a broken nose and a crooked, hanging jaw.
    p.box(0x391e20,0,.63,.343,.143,.079,.034,.14,0,.09,0);
    p.box(ivory,.005,.656,.362,.097,.016,.011,0,0,.09,0);
    p.box(skin,-.01,.586,.326,.146,.034,.063,.18,0,.17,0);
    p.pipe(0x63433a,0,.717,.326,-.006,.675,.361,.012,.025,4);
    if(!big){
      p.shape(0x502625,0,0,0,[[.238,.016,.013,.177,.039],[.389,.074,.023,.212,-.029],
        [.497,.099,.021,.244,-.021],[.561,.046,.018,.242]],5);
      p.box(red,-.081,.43,.231,.052,.15,.027,.21,0,.31,0);
      p.box(skin,.038,.364,.221,.131,.029,.019,.2,0,-.35,0);
    }
    for(const s of [-1,1]){
      p.box(0x281f22,s*.057,.724,.32,.111,.067,.043,0,s*.36,s*.21,0);
      lights.box(accent,s*.057,.723,.344,.063,.028,.012,0,s*.36,s*.23,0);
      p.box(skin,s*.059,.758,.324,.119,.031,.047,.21,s*.36,s*.24,0);
      if(big){
        const pad=boss?.202:brute?.177:.134;
        p.shape(gunmetal,s*w,.491,.058,[[-.109,pad*.87,.154],[.021,pad,.196],
          [brute?.158:.122,pad*.69,.141,0,-s*.038]],6,unit,.58);
        p.box(coat,s*.133,.362,.213,.218,.281,.082,.1,s*.14,0,0);
        lights.box(accent,s*.144,.438,.266,.134,.027,.019,0,s*.14,-s*.22,0);
      }
      if(k===3||k===4||boss&&(sector===2||sector===3)){
        p.egg(skin,s*.13,.38,-.099,.122,.198,.165,7);
        lights.egg(accent,s*.163,.404,-.151,.094,.139,.13,6);
      }
      if(elite||boss){
        for(let i=0;i<3;i++)p.pipe(i===0?nickel:tan,s*(.26-i*.056),.51,-.025,
          s*((boss?.56:.496)-i*.109),(boss?.73:.684)+i*.095,-.175,.064,.005,5);
        lights.box(accent,s*w,.545,.239,.136,.038,.067,0,0,-s*.28,0);
        if(elite)lights.pipe(accent,s*.204,.565,-.077,s*.381,.825,-.166,.041,.004,4);
        if(boss)p.pipe(gunmetal,s*.096,.791,.136,s*.244,1.041,.066,.078,.012,5);
      }
    }
    if(brute||boss&&sector===0){
      p.shape(gunmetal,0,.807,.177,[[-.063,.178,.178],[.033,.17,.172],[.102,.113,.115]],8,unit,.65);
      p.box(black,0,.766,.327,.344,.039,.116,0,0,0,0);
    }
    if(k===4){p.egg(0xba522b,0,.21,.098,.269,.254,.209,7);lights.egg(accent,0,.197,.24,.178,.148,.095,7);}
    if(runner){
      for(let i=0;i<3;i++)p.pipe(i?red:0xc83d26,0,.806-i*.021,.225-i*.065,
        0,.94-i*.043,.096-i*.114,.062,.006,5);
      p.pipe(coat,-.061,.546,-.045,-.112,.375,-.368,.076,.009,4);
    }
    if(boss){
      const s=sector;
      if(s===6){
        for(const side of [-1,1])for(let n=0;n<3;n++)p.box(0x534f43,side*(.32-n*.035),.59-n*.077,.134,.232,.088,.142,0,0,side*.24);
      }
      if(s===7)for(const side of [-1,1]){
        p.pipe(gunmetal,side*.157,.65,-.169,side*.362,1.03,-.198,.083,.057);
        lights.egg(accent,side*.362,1.03,-.198,.05,.05,.05);
      }
      if(s===8)for(let i=-2;i<=2;i++)p.pipe(0x394954,.097*i,.63,-.102,.145*i,1.24-.083*abs(i),-.193,.076,.023);
      if(s===1||s===4)for(let i=-1;i<=1;i++)p.pipe(gunmetal,i*.173,.461,-.134,i*.216,.963-abs(i)*.082,-.193,.093,.114);
      if(s===3||s===5)p.box(s===3?0xb74f24:0x62737b,0,.36,.239,.555,.327,.135,.071);
      lights.egg(accent,0,.379,.29,.111,.113,.061);
    }
    const cuff=arm.pos.length;
    arm.shape(coat,0,0,0,[[-.231,big?.117:.087,.092],[-.065,big?.135:.09,.087],[.04,.076,.077]],6);
    fray(arm,cuff,[.072,.005,.103,.029,.078,.013]);
    arm.pipe(skin,0,-.218,0,0,-.578,.144,big?.108:runner?.064:.077,big?.075:.044,6);
    arm.shape(skin,0,-.599,.163,[[-.105,.044,.029,.032],[-.031,big?.093:.067,.066],[.054,.052,.048,-.02]],6);
    if(brute){
      arm.box(gunmetal,0,-.403,.079,.231,.272,.212,-.4,0,0,0);
      arm.box(brass,0,-.454,.101,.243,.045,.223,-.4,0,0,0);
    }
    if(elite||runner)arm.pipe(ivory,0,-.633,.187,0,-.754,.279,.041,.004,4);
    if(boss){
      arm.box(gunmetal,0,-.389,.07,.236,.248,.202,-.4);
      if(sector===5)arm.pipe(edge,0,-.496,.116,0,-.856,.31,.12,.041);
    }
    leg.shape(0x46484b,0,0,0,[[-.804,.071,.066],[-.61,.081,.086],[-.42,.074,.08,.057],[-.291,.103,.112,.051],[.037,.109,.105]],6);
    leg.box(leather,0,-.807,.042,.164,.137,.265,0,0,0,0);
    // The sandbox permits one species to fill the entire arena.
    const count=boss?18:500;
    const pack={body:batch(p,blood,count),light:batch(lights,signal,count),
      arm:batch(arm,blood,count*2),leg:batch(leg,blood,count*2),w};
    pools.set(key,pack);return pack;
  }
  const dmgTint=new T.Color();
  const headings=new Map();
  const armRest=V(0,-.599,.163).normalize(),armAim=V();
  const invChest=new T.Quaternion(),armRotation=new T.Quaternion();
  let stamp=0;
  function drawEnemy(z,st,dead,sector){
    const k=clamp(z.kind|0,0,6), pack=infected(k,sector);
    const {body,light,arm,leg,w}=pack;
    if(body.count>=body.instanceMatrix.count)return;
    const x=z.x*S,zz=z.y*S;
    const f=dead?1-(1-z.fallT)**2:0;
    const size=[1,.93,1.35,1.03,1.13,1.51,2.23][k];
    const t=dead?0:z.animT,m=dead?null:headings.get(z.id);
    const yaw=dead?PI*.5-z.angle:m.yaw;
    const wgt=m?.weight||0,stagger=m?.stagger||0;
    const rush=m?.mode==='rush';
    const stride=sin(t)*(k===1?.73:.46)*(1-f)*(rush?1.16:1-.82*wgt)*(1-stagger);
    tmp.position.set(x,(.862-.049*abs(stride)-.689*f)*size,zz);
    const shift=(m?.forward||0)*size;
    tmp.position.x+=sin(yaw)*shift;tmp.position.z+=cos(yaw)*shift;
    tmp.rotation.set(-f*1.51,yaw,0,'YXZ');tmp.scale.setScalar(size);tmp.updateMatrix();frame.copy(tmp.matrix);
    contact(tmp.position.x,tmp.position.z,size*1.39,size*(1.19+f));
    tmp.scale.setScalar(1);tmp.position.set(0,0,0);
    tmp.rotation.set((1-f)*((k===1?.45:.207)+(m?.pitch||0)+.32*stagger),
      stride*.21+(m?.twist||0),.096*sin(t*.51)*(1-f)*(1-wgt)+(m?.roll||0));
    if(wgt)invChest.copy(tmp.quaternion).invert();
    tmp.updateMatrix();trunk.multiplyMatrices(frame,tmp.matrix);
    const flags=z.flags||0;
    dmgTint.setHex(dead?0x928982:flags&1?0xffb59c:flags&4?0x8bdeff:flags&2?0xff9752:flags&8?0x9dd9ef:0xffffff);
    if(flags&1)dmgTint.multiplyScalar(2.15);
    body.setColorAt(body.count,dmgTint);body.setMatrixAt(body.count++,trunk);
    if(!dead)light.setMatrixAt(light.count++,trunk);
    for(const s of [-1,1]){
      tmp.position.set(s*.112,0,0);tmp.rotation.set(s*stride+f*.065,0,s*(.061+f*.197));tmp.updateMatrix();
      seg.multiplyMatrices(frame,tmp.matrix);leg.setMatrixAt(leg.count++,seg);
      tmp.position.set(s*w,.482,.052);
      tmp.rotation.set((k===1?-.32:-.932)+stride*.43*s+f*.94+.73*stagger,0,s*(.135+f*.81));
      if(wgt){
        // Aim the rigid proxy's shoulder-to-wrist axis along the same vector
        // as the skinned IK target, without extra meshes or draw calls.
        armAim.copy(s===m.side?m.lead:m.guard).applyQuaternion(invChest);
        armAim.x-=s*w;armAim.y-=.09;
        armRotation.setFromUnitVectors(armRest,armAim.normalize());
        tmp.quaternion.slerp(armRotation,wgt);
      }
      tmp.updateMatrix();seg.multiplyMatrices(trunk,tmp.matrix);arm.setMatrixAt(arm.count++,seg);
    }
  }
  let time=0,travelYaw=0,step=0,walkBlend=0,prevX,prevZ;
  function update(st,dt,low){
    shadow.count=0;
    const menu=st.phase===0,id=clamp(st.heroId|0,0,5),levels=st.wepLv;
    const gun=menu?(st.starter>=254?[0,2,3,1,10,12][id]:issues[st.starter-20]?.slot??st.starter):id===2&&st.activeGun===0&&!levels[0]?3:st.activeGun;
    st.kitMask=kits[gun]||0;
    gear(gun,!menu&&levels[gun]>=6,issueFor(st,gun));
    if(menu)time+=dt;
    const t=menu?time:st.timeS;
    const x=st.px*S,z=st.py*S;
    const mov=!menu&&st.phase===1&&st.pvx**2+st.pvy**2>70;
    const dash=!menu&&st.dashT>0, firing=!menu&&st.muzzleT>0;
    const yaw=menu?.21+(st.lookOffset||0)+(st.reduced?0:.135*sin(t*.74)):PI/2-st.aim;
    if(held.fire)held.fire.visible=false;
    const cue=!menu&&st.cues.find(e=>e.kind===2&&e.source===gun);
    if(held.issue===21)held.shotSide=st.field.rounds?1:-1;
    const reload=held.reload=reloadPose(st,held);
    held.kick=cue&&cue!==held.lastCue?1:menu||reload.reach?0:(held.kick||0)*Math.exp(-25*dt);
    held.cycle?.(dt,!!cue&&cue!==held.lastCue,menu,reload);
    held.lastCue=cue;
    if(!st.first&&!st.car?.time)contact(x,z,1.45,1.26,st.lift||st.mantle?0:st.elevation*.05);
    const ready=rigs.survivor(st,held,dt,yaw,mov);
    hero.visible=ready===false&&!st.first;
    const label=document.getElementById('pedestal-lbl');
    if(label)label.classList.toggle('pending-model',menu&&ready===null);
    if(hero.visible){
      fallbackProfile(id);
      if(held.g.parent!==upper)upper.add(held.g);
      const cut=held.blade&&st.bladeTime>0?1-st.bladeTime/st.bladePeriod:0;
      const pose=held.blade?swordPose(cut,st.cut):null;
      const slash=held.blade?pose.twist:0;
      const dist=Math.hypot(x-prevX,z-prevZ);
      if(mov&&dist>0&&dist<4){
        step+=TAU*dist/(Math.hypot(st.pvx,st.pvy)>130?3.55:1.52);
        travelYaw=turn(travelYaw,atan2(x-prevX,z-prevZ),26,dt);
      }else if(!mov)travelYaw=yaw;
      walkBlend+=(Number(mov&&dist>.001)-walkBlend)*(1-Math.exp(-21*dt));
      prevX=x;prevZ=z;
      const tuck=st.roll>0?Math.sin(PI*st.roll/.48):0;
      const pull=st.mantle>0?Math.sin(PI*st.mantle/.62):0;
      const leap=st.lift?min(1,st.elevation/15):0;
      hero.rotation.set(0,0,0);
      hero.position.set(x,.919-.41*st.stance-.26*st.prone-.105*sin(PI*st.land/.17)+st.elevation*.05-.23*tuck-.13*pull+(mov?.034*abs(cos(st.walkT)):.011*sin(t*2.63))-(dash?.114:0),z);
      const backwards=mov&&cos(travelYaw-yaw)<-.38&&!st.roll;
      lower.rotation.y=mov?travelYaw+(backwards?PI:0):yaw-(menu?.32:0);
      upper.rotation.set(dash?.45:menu?.008:.073,yaw+slash*1.18,mov?.032*sin(st.walkT):.012,'YXZ');
      if(st.prone){
        lower.rotation.order='YXZ';lower.rotation.y=yaw;lower.rotation.x=st.prone*1.46;
        upper.rotation.x+=st.prone*1.13;
      }else lower.rotation.x=0;
      head.rotation.set(menu?.045+.041*sin(t*1.71):-.041-.69*st.prone,menu?.159*sin(t*.623):0,.02);
      for(const {s,a,b} of current.legs){
        const u=(backwards?-step:step)+(s<0?PI:0), stride=sin(u)*walkBlend+s*.18*(1-walkBlend);
        const knee=.2+1.6*st.stance*(1-st.prone)+.74*sin(PI*st.land/.17)+1.49*tuck+(pull+leap)*(s>0?1.25:.52)+(1-tuck)*walkBlend*(.15+1.14*max(0,cos(u+.47)));
        const thigh=-stride*.59-knee*.48;
        a.position.set(s*.111,0,0);a.rotation.set(thigh,0,s*.116);
        b.position.set(0,-.402,0).applyQuaternion(a.quaternion).add(a.position);
        b.rotation.set(thigh+knee,0,s*.116);
      }
      const g=held.g;
      g.position.set(-.144,menu?.29:.412,.369-(firing?.041:0));
      g.rotation.set(held.blade?-.59-slash*.31:menu?.42+sin(t*1.7)*.024:firing?-.156:-.073,menu?.68:0,menu?-.137:0,'YXZ');
      g.rotation.x-=1.13*st.prone;
      g.rotation.x+=reload.pitch;g.rotation.z+=reload.bank;
      g.position.z-=reload.lift*.072;
      if(held.blade&&!menu){
        g.position.copy(pose.grip);g.position.y+=.47;
        g.rotation.set(pose.pitch,pose.yaw,pose.roll,'YXZ');
      }
      for(const {a,b,s} of current.arms){
        dest.set(s<0?0:.017,s<0?-.019:held.blade?0:.007,s<0?0:held.blade?-.108:(held.supportZ??.313));
        if(s>0&&!held.blade)supportGrip(dest,held,.313);
        dest.applyQuaternion(g.quaternion).add(g.position);placeArm(a,b,s,dest);
      }
      held.g.visible=!(st.roll>0||st.mantle>0);
        if(st.roll>0){
          hero.rotation.y=travelYaw;hero.rotateX(2*PI*(1-st.roll/.48));
          lower.rotation.y=upper.rotation.y=0;
        }
        if(st.mantle>0){
          upper.rotation.x=.54*pull;
          for(const {a,b,s} of current.arms)placeArm(a,b,s,dest.set(s*.25,.48-.43*pull,.63));
        }
    }
    const pod=drones[+(levels[6]>=6)],drone=pod.g;
    for(const d of drones)d.g.visible=!st.car?.time&&d===pod&&levels[6]>0;
    if(drone.visible){
      const da=menu?.4:st.droneAng;
      drone.position.set(x+cos(da)*(menu?.94:2.2),st.elevation*.05+(menu?1.58:2.22)+.09*sin(t*4),z+sin(da)*2.2);
      drone.rotation.y=yaw;
      for(let i=0;i<4;i++)pod.rotors[i].rotation.y=t*35*(i%2?-1:1);
    }
    const lv=levels[5],count=menu||!lv||st.car?.time?0:min(6,1+lv);
    const set=blades[+(lv>=6)];
    for(const bank of blades)for(const blade of bank)blade.visible=false;
    for(let i=0;i<count;i++){
      const a=st.orbitAng+i*TAU/count,r=(86+lv*5)*S*(1+.15*(st.pasLv?.[4]||0))*(id===3?1.22:1);
      tmp.position.set(x+cos(a)*r,.91,z+sin(a)*r);tmp.rotation.set(.13,t*24,.07);tmp.scale.setScalar(1);tmp.updateMatrix();
      set[i].visible=true;set[i].position.copy(tmp.position);set[i].rotation.copy(tmp.rotation);
    }

    for(const m of all)m.count=0;
    const district=clamp(st.district|0,0,8);
    const forwardX=cos(st.viewYaw),forwardY=sin(st.viewYaw);
    stamp++;
    if(!menu)for(const z of st.zombies){
      const dx=z.x-st.px,dy=z.y-st.py;
      // The third-person boom can reach behind the survivor. Keep its full
      // travel and a margin for attacks, wide lenses and camera blends.
      z.culled=abs(dx)>880||abs(dy)>620||
        (st.immersive&&!st.blending&&!st.intro&&dx*forwardX+dy*forwardY<(st.first?-70:-218));
      if(z.culled)continue;
      const motion=infectedMotion(headings.get(z.id),z,st,dt);
      motion.stamp=stamp;
      headings.set(z.id,motion);
    }
    for(const [id,direction] of headings)if(direction.stamp!==stamp)headings.delete(id);
    const animated=rigs.enemies(st,dt,low,contact,headings);
    const fallen=st.corpses.length>budget.bodies?st.corpses.slice(-budget.bodies):st.corpses;
    if(!menu)for(const dead of [false,true])for(const unit of (dead?fallen:st.zombies)){
      if(dead?(abs(unit.x-st.px)>880||abs(unit.y-st.py)>620):unit.culled)continue;
      if(!animated.has(unit.id))drawEnemy(unit,st,dead,district);
    }
    for(const m of all){
      m.visible=m.count>0;
      if(m.visible){
        // Avoid submitting a 500-unit buffer for three visible walkers.
        const a=m.instanceMatrix;
        a.clearUpdateRanges();a.addUpdateRange(0,m.count*16);a.needsUpdate=true;
        if(m.instanceColor){
          const c=m.instanceColor;c.clearUpdateRanges();c.addUpdateRange(0,m.count*3);c.needsUpdate=true;
        }
      }
    }
    shadow.instanceMatrix.needsUpdate=true;
  }
  return {update,weapon,available:rigs.available,prepare:rigs.prepare,get held(){return held}};
}
