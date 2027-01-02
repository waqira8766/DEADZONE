// Local +Z points down the barrel. Grip centre is the origin in metres.
export function fittings(id,evo,p,l,m,len,paint,lit,mag,bolt,issue){
 const black=0x18242c,slate=0x354654,silver=0xaebdc2,rubber=0x101920,gold=0xe3ae54;
 const sides=[-1,1],trim=evo?gold:silver;
 function collar(z,r,w,color=slate,y=.071){
   p.pipe(color,0,y,z,0,y,z+w,r,r,16);
 }
 function hose(points,r=.009,color=rubber){
   for(let i=1;i<points.length;i++)p.pipe(color,...points[i-1],...points[i],r,r,9);
 }
 if(id===2){
   // Octagonal guard, brass habaki, braided wrap and split fuller.
   p.pipe(black,0,0,.121,0,0,.142,.092,.092,8);
   p.pipe(trim,0,0,.142,0,0,.148,.088,.088,8);
   p.pipe(black,0,0,.148,0,0,.155,.079,.079,8);
   p.box(gold,0,0,.172,.036,.074,.045);
   for(const s of sides){
     for(let j=0;j<9;j++)p.box(j%2?trim:paint,s*.028,0,-.14+j*.03,.008,.047,.014,s*(j%2?.67:-.67));
     for(let j=0;j<7;j++){
       const t=j/8;
       p.box(evo?0x6a152e:slate,s*.0107,.008+.063*t*t,.195+j*.113,.003,.009,.114,-.017-j*.013);
     }
     if(evo)for(let j=0;j<5;j++)p.pipe(gold,0,s*(.05+j*.01),.125+j*.025,0,s*(.062+j*.01),.148+j*.025,.013,.004);
   }
   p.pipe(trim,0,0,-.19,0,0,-.164,.036,.034,12);
   hose([[0,0,-.18],[0,-.042,-.22],[0,-.122,-.19],[0,-.224,-.21]],.007,0xc43624);
   for(let j=-2;j<=2;j++)p.pipe(0xcd2f23,0,-.137,-.184,j*.018,-.23,-.21+j*.007,.008,.002);
   return;
 }
 // The back of the sight faces the player. Recess the glass behind a stepped rim.
 if(id===11||id===12||evo){
   collar(-.076,.048,.032,black,.19);
   collar(-.072,.049,.005,trim,.19);
   collar(-.077,.037,.002,0x284455,.19);
   collar(-.078,.031,.002,0x102732,.19);
   p.box(0x7aabb1,.012,.208,-.079,.016,.003,.002,0,0,-.48);
   l.box(lit,0,.19,-.079,.004,.004,.002);
   p.pipe(slate,.038,.19,.032,.062,.19,.032,.023,.023,12);
   p.pipe(black,.062,.19,.032,.066,.19,.032,.019,.019,12);
   p.box(trim,.066,.19,.032,.002,.003,.022);
 }else{
   p.box(slate,0,.15,.041,.073,.049,.008);
   p.box(0x112931,0,.152,.036,.055,.031,.004);
   for(const side of sides)l.box(lit,side*.018,.155,.033,.006,.008,.003);
 }
 // An offset charging handle with knurled grip and polished runner.
 if(issue!==21){
   p.box(rubber,.061,.077,.065,.009,.024,.143);
   p.box(slate,.066,.079,.065,.004,.012,.135);
   bolt.pipe(trim,.066,.079,.095,.09,.079,.095,.008,.008,8);
   bolt.pipe(black,.089,.079,.095,.115,.079,.095,.013,.016,8);
   for(let j=0;j<3;j++){
     const x=.096+j*.008;
     bolt.pipe(slate,x,.079,.095,x+.003,.079,.095,.016,.016,8);
   }
 }
 if(issue!==21)for(const side of sides){
   p.box(slate,side*.059,.109,.227,.006,.009,.099);
   p.box(trim,side*.062,.112,.198,.003,.003,.028);
   p.box(trim,side*.062,.112,.222,.003,.003,.009);
   for(let j=0;j<4;j++)p.box(rubber,side*.06,.084,.196+j*.021,.006,.026,.011,-.32);
 }
 // Receiver pins, ribbed grip, selector, ejection port, machined heel and trigger guard.
 for(const s of sides){
   for(const z of (issue===21?[-.026,.073,.156]:[-.026,.073,.156,.291]))for(const y of [.033,.094]){
     p.pipe(rubber,s*.052,y,z,s*.062,y,z,.009,.009,10);
     p.pipe(trim,s*.061,y,z,s*.064,y,z,.005,.005,6);
   }
   p.box(trim,s*.057,.084,.009,.012,.012,.044,-.44);
   p.box(evo?lit:0xdf532b,s*.061,.093,-.013,.005,.012,.012);
   p.box(slate,s*.046,.063,-.152,.014,.041,.144,-.04);
   for(let j=0;j<5;j++)p.box(rubber,s*.049,.062,-.087-.022*j,.014,.033,.009,-.36);
   for(let j=0;j<6;j++)p.box(black,s*.033,-.079+j*.016,-.007+j*.003,.009,.005,.055);
   if(evo&&issue!==21)for(let j=0;j<4;j++)l.box(lit,s*.065,.046,.193+j*.024,.004,.014,.012);
 }
 p.box(rubber,.061,.079,.111,.007,.034,.089);
 p.box(silver,.065,.08,.131,.007,.022,.039);
 p.box(gold,.068,.08,.107,.008,.012,.015);
 p.box(black,0,-.029,.07,.033,.011,.08);
 p.box(black,0,-.008,.104,.03,.05,.01);
 p.box(trim,0,-.001,.054,.015,.038,.009,-.34);
 p.box(rubber,0,.045,-.292,.087,.148,.012,.08);
 if(issue===21)return;
 if(id===0||id===10||id===11||id===14){
   for(let j=0;j<5;j++)mag.box(slate,0,-.112+j*.021,.151-j*.005,.079,.008,.091,-.23);
   mag.box(paint,0,-.139,.163,.082,.026,.098,-.23);
   if(id!==1&&id!==14&&!evo){
     for(let j=0;j<(id===10?4:8);j++)p.box(paint,0,.063,.333+j*.029,.123,.108,.021);
   }
 }
 if(id===0&&evo&&issue!==20){
   for(let j=0;j<6;j++){
     const a=j*Math.PI/3,x=Math.cos(a)*.049,y=Math.sin(a)*.049;
     m.pipe(black,x,y,len-.018,x,y,len+.037,.019,.019,12);
     m.pipe(gold,x,y,len+.037,x,y,len+.042,.018,.018,12);
     m.pipe(rubber,x,y,len+.042,x,y,len+.043,.011,.011,12);
   }
 }else if(id===1||id===14){
   for(let j=0;j<5;j++){
     const z=.024+j*.041;
     p.pipe(id===1?0xac2c24:0x596d39,-.075,.014,z,-.075,.103,z,.017,.017,10);
     p.pipe(gold,-.075,.088,z,-.075,.108,z,.018,.018,10);
   }
   for(let j=0;j<7;j++)m.box(black,0,-.057,.314+j*.021,.118,.087,.008);
   if(evo||id===14)for(const s of sides){
     const x=s*(id===1?.076:.051);
     p.pipe(slate,x,.064,.37,x,.064,len-.02,.032,.032,12);
     l.pipe(lit,x,.064,len-.044,x,.064,len-.028,.034,.034,12);
     p.pipe(black,x,.064,len-.02,x,.064,len,.03,.03,12);
   }
   collar(len-.04,.052,.057,slate);
   for(let j=0;j<5;j++)collar(len-.044+j*.013,.056,.006,trim);
 }else if(id===3||id===7||id===8||id===9){
   const r=id===7?.123:id===8?.101:.078;
   for(let j=0;j<7;j++){
     const z=.374+j*.047;
     collar(z,r,.021,j%2?paint:slate);
     l.pipe(lit,0,.071,z+.021,0,.071,z+.03,r*.96,r*.96,16);
   }
   for(const s of sides){
     const x=s*(r+.025);
     p.box(black,x,.071,.525,.055,.121,.342);
     p.box(paint,x,.074,.54,.061,.086,.27);
     l.box(lit,x+s*.032,.076,.532,.01,.017,.248);
     if(evo||id===9){
       p.box(trim,x,.07,.746,.04,.058,.31);
       l.box(lit,x,.07,.908,.037,.047,.017);
     }
     hose([[x,.103,.345],[x*1.2,.168,.29],[x,.172,.203],[s*.053,.099,.156]],.009,trim);
   }
   if(id===7||id===8){
     l.egg(lit,0,.071,len+.048,.071,.071,.071,16);
     for(let j=0;j<6;j++){
       const a=j*Math.PI/3,x=Math.cos(a)*.089,y=.071+Math.sin(a)*.089;
       p.pipe(trim,x,y,len-.041,x,y,len+.117,.02,.005,9);
     }
   }
 }else if(id===4||id===13||id===15){
   for(const s of sides){
     const x=s*.131;
     p.pipe(black,x,-.143,.144,x,.114,.144,.063,.063,14);
     p.pipe(paint,x,-.098,.144,x,.083,.144,.067,.067,14);
     p.pipe(trim,x,.104,.144,x,.146,.144,.036,.021,12);
     for(const y of [-.096,.057])p.pipe(slate,x,y,.144,x,y+.017,.144,.07,.07,14);
     hose([[x,.132,.144],[x,.17,.205],[x,.138,.292],[s*.062,.076,.409]],.012);
   }
   collar(.335,.095,.256,paint);
   for(let j=0;j<6;j++)collar(.346+j*.044,.099,.014,black);
   collar(.61,.087,.05,trim);
   if(id===15||id===4){
     hose([[0,-.061,.41],[0,-.041,.698],[0,.018,len+.04]],.015,gold);
     l.pipe(lit,0,.01,len+.027,0,.032,len+.108,.017,.003);
   }else{
     collar(len-.11,.105,.142,slate);collar(len+.032,.087,.003,rubber);
     for(let j=0;j<6;j++){
       const a=Math.PI*j/3;
       p.pipe(trim,Math.sin(a)*.11,Math.cos(a)*.11,.104,Math.sin(a)*.11,Math.cos(a)*.11,.286,.034,.034,10);
     }
   }
 }else if(id===12){
   for(const s of sides){
     for(const x of [.275,.402]){
       p.pipe(trim,s*x,.024,.26,s*x,.082,.26,.053,.053,16);
       p.pipe(black,s*x,.082,.26,s*x,.09,.26,.029,.029,16);
     }
     p.pipe(slate,s*.058,.049,.395,s*.275,.055,.26,.024);
     p.pipe(gold,s*.275,.075,.26,s*.402,.075,.26,.005);
     p.pipe(black,s*.275,.076,.26,s*.014,.086,.074,.005);
     if(evo)l.pipe(lit,s*.404,.052,.258,s*.14,.055,.45,.013);
   }
   mag.pipe(silver,0,.112,.156,0,.112,.713,.011);
   mag.pipe(lit,0,.112,.682,0,.112,.782,.039,.001);
 }else{
   collar(len-.075,.043,.122,black);
   for(let j=0;j<4;j++)collar(len-.065+.025*j,.045,.008,trim);
   collar(len+.047,.032,.003,rubber);
   if(id===11){
     for(const s of sides){
       p.pipe(black,0,.039,.522,s*.139,-.224,.731,.012);
       p.box(slate,s*.14,-.222,.727,.068,.02,.086);
     }
     collar(.216,.065,.098,slate,.19);
     l.pipe(0x59d5f3,0,.19,.315,0,.19,.317,.054);
     p.pipe(trim,0,.234,.112,0,.27,.112,.024,.024,12);
   }
   if(evo){
     for(const s of sides)p.box(paint,s*.067,.061,.387,.047,.091,.236);
     for(let j=0;j<5;j++)l.box(lit,0,.126,.351+j*.03,.11,.008,.014);
   }
 }
}

export function autonomous(T,Parts,gun,signal,id,evo){
 const g=new T.Group(),p=new Parts(),l=new Parts(),rotors=[];
 const plate=evo?0xcca758:0x849eac, shell=0x364a57,black=0x131e28,lit=evo?0xff6d27:0x54eaff;
 if(id===5){
   for(let i=0;i<(evo?18:12);i++){
     const a=i*2*Math.PI/(evo?18:12),x=Math.sin(a),z=Math.cos(a);
     p.box(i%2?plate:0xc8d4d1,x*.315,.012,z*.315,.118,.038,.16,0,a+.46);
     p.box(black,x*.2,.014,z*.2,.048,.041,.126,0,a);
     l.box(lit,x*.339,.036,z*.339,.07,.007,.017,0,a+.46);
   }
   p.ring(plate,0,.02,0,.268,.023,32);
   p.pipe(shell,0,-.054,0,0,.062,0,.161,.113,20);
   p.ring(black,0,.052,0,.113,.019,24);
   l.pipe(lit,0,.06,0,0,.074,0,.085,.073,18);
   p.pipe(plate,0,.075,0,0,.084,0,.05,.04,8);
 }else{
   p.box(shell,0,0,0,.34,.19,.45);
   p.box(plate,0,.081,-.03,.29,.09,.34);
   p.egg(black,0,-.079,.186,.106,.122,.12,14);
   l.pipe(lit,0,-.078,.28,0,-.078,.309,.057,.052,14);
   for(const s of [-1,1]){
     for(const j of [-1,1]){
       const x=s*.336,z=j*.31;
       p.pipe(shell,0,0,0,x,0,z,.049);
       p.ring(plate,x,.049,z,.206,.016,24);
       p.pipe(black,x,-.046,z,x,.069,z,.054,.041,12);
       l.box(lit,x,.049,z+j*.203,.066,.032,.023);
       const r=new Parts();
       for(let k=0;k<3;k++){
         const a=k*2*Math.PI/3;
         r.box(black,.094*Math.sin(a),0,.094*Math.cos(a),.047,.018,.176,.1,a);
       }
       const rotor=r.mount(g,gun);rotor.position.set(x,.077,z);rotors.push(rotor);
     }
     for(let i=0;i<(evo?3:1);i++){
       const x=s*(.121+i*.064);
       p.pipe(black,x,-.146,-.17,x,-.146,.24,.04,.04,12);
       p.pipe(plate,x,-.146,.169,x,-.146,.232,.047,.047,12);
       l.pipe(lit,x,-.146,.231,x,-.146,.287,.027,.002,9);
     }
   }
 }
 p.mount(g,gun);l.mount(g,signal);
 return {g,rotors};
}

// Separate receiver families for the industrial and experimental weapons.
// All bolts, trim and hoses are baked into the same indexed mesh. Only the
// working mechanism and illuminated elements need separate draw calls.
export function specialist(id,evo,p,l,m,len,paint,lit){
  const coal=0x111a23, iron=0x394651, steel=0x84949f, rim=0xc5d4d7;
  const brass=0xeaac53, copper=0xc86a35, enamel=0xe3eae6;
  const sides=[-1,1],tau=2*Math.PI,trim=evo?brass:steel;
  const bore=(part,c,z,end,r,r2=r,y=.071,x=0,n=14)=>part.pipe(c,x,y,z,x,y,end,r,r2,n);
  function line(part,c,r,points){
    for(let j=1;j<points.length;j++)part.pipe(c,...points[j-1],...points[j],r,r,7);
  }
  function bolt(s,x,y,z){
    p.pipe(coal,s*x,y,z,s*(x+.007),y,z,.012,.012,8);
    p.pipe(trim,s*(x+.007),y,z,s*(x+.009),y,z,.007,.007,6);
  }
  // Palm swell, chequering, trigger guard and safety.
  const pistol=id===17;
  p.box(coal,0,-.039,-.016,.074,.201,.089,.31);
  p.box(iron,0,-.13,-.045,.082,.029,.095,.25);
  p.box(trim,0,-.144,-.047,.075,.009,.086,.25);
  p.box(coal,0,-.048,.066,.031,.014,.104);
  p.box(iron,0,-.019,.113,.034,.074,.016,.21);
  p.box(trim,0,-.006,.062,.018,.048,.01,-.39);
  for(const s of sides){
    p.box(pistol?paint:iron,s*.036,-.045,-.017,.013,.128,.07,.31);
    for(let j=0;j<5;j++)p.box(coal,s*.042,-.09+j*.021,-.031+j*.006,.006,.006,.059,.43,0,0,0);
    bolt(s,.04,-.104,-.036);
  }
  if(!pistol){
    p.box(coal,0,.058,.133,.135,.122,.377);
    p.box(paint,0,.084,.139,.143,.088,.361);
    p.box(iron,0,.038,.225,.139,.037,.211);
    // Open stock with two rails, padded comb and rubber butt.
    for(const s of sides){
      p.pipe(iron,s*.043,.095,-.023,s*.043,.089,-.271,.019);
      p.pipe(steel,s*.042,.039,-.042,s*.042,-.029,-.251,.012);
      p.box(coal,s*.068,.076,.05,.011,.055,.123);
      p.box(trim,s*.074,.088,.043,.006,.008,.084);
      l.box(lit,s*.074,.067,.016,.006,.009,.016);
      for(const z of [-.025,.119,.282])bolt(s,.07,.104,z);
    }
    p.box(iron,0,.102,-.173,.104,.048,.162,-.065);
    p.box(coal,0,.053,-.262,.108,.194,.054,.085);
    for(let j=0;j<6;j++)p.box(iron,0,-.025+.028*j,-.294+.0024*j,.083,.009,.017,.085);
    p.box(iron,0,-.028,.206,.068,.111,.071,-.14);
    p.box(coal,0,-.083,.213,.079,.019,.08);
  }
  if(id===16){
    // Spear carrier runs between two guide rails. A barbed three-tine head
    // replaces the standard split tip on the evolved launcher.
    p.box(coal,0,.032,.522,.101,.042,.603);
    p.box(paint,0,.018,.507,.086,.025,.564);
    for(const s of sides){
      bore(p,iron,.29,.841,.027,.027,.074,s*.059,8);
      bore(p,trim,.325,.808,.011,.011,.103,s*.059,8);
      for(let j=0;j<5;j++)p.box(j%2?coal:paint,s*.069,.065,.505+j*.041,.023,.051,.028,.37);
      // Reel with wound cable, flanges, bearing cap and hub bolts.
      const spindle=(c,x,end,r)=>p.pipe(c,s*x,.053,.315,s*end,.053,.315,r,r,20);
      spindle(iron,.06,.179,.082);
      spindle(trim,.071,.083,.115);spindle(paint,.151,.164,.115);
      for(let j=0;j<6;j++)spindle(j%2?0x475261:steel,.084+j*.011,.093+j*.011,.096);
      spindle(coal,.164,.169,.087);spindle(steel,.169,.178,.058);spindle(iron,.178,.189,.03);
      spindle(brass,.189,.193,.016);
      for(let j=0;j<6;j++){
        const a=tau*j/6;
        bolt(s,.168,.053+Math.sin(a)*.073,.315+Math.cos(a)*.073);
      }
      line(p,brass,.006,[[s*.127,.149,.315],[s*.079,.132,.455],[s*.078,.125,.788],[s*.038,.084,.84]]);
      p.box(iron,s*.059,.077,.804,.073,.101,.064);
      l.box(lit,s*.059,.128,.808,.047,.007,.032);
      p.box(paint,s*.042,.167,.094,.022,.083,.042);
      l.box(lit,s*.042,.198,.071,.017,.013,.005);
    }
    for(const tine of (evo?[-1,0,1]:[0])){
      const x=.086*tine,tip=len-.066*Math.abs(tine);
      if(tine)m.pipe(trim,0,.071,.823,x,.071,.942,.021,.014,8);
      bore(m,rim,tine?.935:.305,tip-.107,tine?.014:.021,tine?.014:.021,.071,x,10);
      bore(m,evo?brass:iron,tip-.153,tip-.109,.031,.042,.071,x,8);
      bore(m,rim,tip-.11,tip,.045,.001,.071,x,5);
      for(const s of sides){
        m.pipe(trim,x+s*.018,.071,tip-.088,x+s*(evo?.046:.103),.071,tip-.205,.024,.002,5);
        if(!tine)m.pipe(rim,0,.071+s*.018,tip-.081,0,.071+s*.088,tip-.166,.019,.002,5);
      }
    }
  }else if(id===17){
    // Heavy break-frame revolver. The fluted cylinder indexes with each shot.
    p.box(paint,0,.055,.006,.095,.123,.128,-.16);
    p.box(iron,0,.092,-.066,.045,.088,.047,-.48);
    p.box(trim,0,.128,-.084,.056,.017,.041,-.35);
    p.box(iron,0,.153,.146,.085,.026,.278);
    p.box(iron,0,-.003,.156,.088,.021,.27);
    p.box(coal,0,.071,.232,.116,.145,.066);
    p.box(paint,0,.078,.31,.091,.125,.145);
    p.box(iron,0,.105,.398,.086,.069,.154);
    p.box(coal,0,.143,.331,.055,.018,.247);
    p.box(iron,0,.166,.056,.091,.032,.047);
    p.box(coal,0,.16,.443,.023,.032,.03);
    l.box(lit,0,.17,.426,.011,.012,.006);
    for(const s of sides){
      bolt(s,.047,.061,.004);bolt(s,.058,.031,.218);
      l.box(lit,s*.03,.17,.031,.012,.009,.006);
      p.box(iron,s*.049,.024,.021,.012,.013,.045,-.39);
    }
    bore(m,iron,.065,.199,.071,.071,0,0,24);
    for(const z of [.066,.181])bore(m,trim,z,z+.016,.075,.075,0,0,24);
    const count=evo?8:6;
    for(let j=0;j<count;j++){
      const a=j*tau/count,x=Math.cos(a),y=Math.sin(a);
      bore(m,coal,.084,.179,.019,.019,y*.058,x*.058,9);
      bore(m,evo?brass:steel,.085,.177,.009,.009,y*.07,x*.07,8);
      bore(m,brass,.059,.065,.017,.017,y*.049,x*.049,8);
    }
    bore(p,coal,.259,len,.041);
    bore(p,trim,len-.036,len,.055,.051);
    bore(l,lit,len,len+.002,.028);bore(p,coal,len+.002,len+.004,.019);
    for(let j=0;j<8;j++)bore(p,j%2?copper:iron,.28+j*.019,.291+j*.019,.051);
    for(const s of sides){
      p.box(iron,s*.058,.069,.309,.03,.094,.101);
      l.box(lit,s*.074,.08,.313,.005,.015,.061);
      for(const y of (evo?[.034,.104]:[.071])){
        bore(p,trim,.333,.385,.016,.01,y,s*.064,8);
        bore(p,trim,.467,len,.012,.022,y,s*.064,8);
        const arc=[[s*.064,y,.385],[s*.084,y+.013,.403],[s*.063,y-.006,.425],[s*.079,y-.013,.434],[s*.064,y,.467]];
        line(l,lit,.006,arc);
        line(l,0xecffff,.0025,arc.map(([x,y,z])=>[x+s*.005,y,z]));
      }
    }
  }else if(id===18){
    // Rear motor, belt feeder and cage. All rotating tubes share a single mesh.
    bore(p,coal,.216,.405,.15,.134);
    for(let j=0;j<4;j++)bore(p,j%2?iron:paint,.232+j*.041,.253+j*.041,.155);
    bore(p,trim,.396,.412,.141);
    p.box(iron,0,.211,.119,.101,.045,.207);
    for(const z of [.025,.201])p.box(iron,0,.161,z,.074,.091,.031);
    p.box(coal,0,.22,.111,.112,.041,.123);
    p.box(paint,-.149,.018,.179,.133,.209,.201);
    p.box(iron,-.149,.018,.179,.152,.233,.094);
    line(p,iron,.013,[[-.219,.002,.167],[-.264,.014,.167],[-.295,-.028,.167],[-.292,-.088,.167],[-.255,-.124,.167],[-.193,-.131,.167],[-.112,-.1,.167]]);
    for(let j=0;j<9;j++){
      const a=-Math.PI*.5+j*Math.PI/8;
      const x=-.228-.067*Math.cos(a),y=-.057+.07*Math.sin(a);
      bore(p,brass,.114,.216,.013,.012,y,x,8);
      bore(p,copper,.216,.249,.012,.002,y,x,8);
      bore(p,coal,.154,.171,.015,.015,y,x,8);
    }
    bore(p,iron,.044,.267,.078,.078,.046,.132);
    bore(p,trim,.04,.062,.081,.081,.046,.132);
    l.box(lit,.206,.047,.153,.009,.022,.11);
    const count=evo?8:6;
    bore(m,iron,.41,len-.071,.044,.033,0);
    for(const z of [.42,.673,len-.118]){
      bore(m,coal,z,z+.058,.126,.126,0,0,24);
      bore(m,paint,z+.008,z+.042,.131,.131,0,0,24);
      bore(m,trim,z+.043,z+.049,.127,.127,0,0,24);
    }
    for(let j=0;j<count;j++){
      const a=tau*j/count,x=.086*Math.cos(a),y=.086*Math.sin(a);
      bore(m,steel,.406,len,.024,.021,y,x,10);
      bore(m,iron,.49,.62,.028,.028,y,x,10);
      bore(m,coal,len-.062,len+.012,.03,.031,y,x,12);
      bore(m,trim,len-.017,len+.004,.033,.033,y,x,12);
      bore(m,0x05090c,len+.012,len+.013,.018,.018,y,x,10);
      bore(m,trim,len-.119,len-.058,.009,.009,y*1.39,x*1.39,6);
    }
  }else{
    // Vacuum-jacketed coolant flasks feed a finned heat exchanger. The six
    // crystalline nozzle vanes turn around a fixed luminous core.
    bore(p,iron,.269,.551,.103,.094);
    for(const s of sides){
      const x=s*.136;
      bore(p,iron,.013,.289,.077,.077,.059,x,16);
      bore(p,enamel,.031,.265,.081,.081,.059,x,16);
      for(const z of [.044,.208])bore(p,paint,z,z+.031,.086,.086,.059,x,16);
      bore(p,trim,.28,.331,.063,.028,.059,x);
      bore(p,coal,.003,.021,.056,.056,.059,x);
      bore(p,enamel,.001,.003,.043,.043,.059,x);
      p.box(iron,x,.059,-.001,.008,.069,.004,0,0,.73*s);
      p.box(iron,s*.215,.055,.138,.011,.058,.127);
      for(let j=0;j<5;j++)l.box(j<4?lit:steel,s*.222,.055,.096+j*.021,.005,.041,.013);
      line(p,iron,.014,[[x,.059,.326],[s*.149,.112,.363],[s*.114,.143,.47],[s*.053,.135,.566]]);
      line(l,lit,.005,[[x,.073,.326],[s*.149,.126,.363],[s*.114,.157,.47],[s*.053,.149,.566]]);
    }
    p.box(iron,0,.152,.081,.106,.065,.071);
    p.box(0x102231,0,.154,.043,.092,.048,.005);
    for(let j=0;j<5;j++)l.box(lit,-.031+j*.015,.147+.002*j,.039,.009,.015+j*.004,.005);
    for(let j=0;j<7;j++)bore(p,j%2?paint:steel,.339+.028*j,.352+.028*j,.112);
    bore(l,lit,.517,len-.05,.069,.042);
    bore(p,iron,.539,.612,.092,.105);
    bore(p,trim,.574,.591,.114);
    bore(p,iron,len-.12,len-.058,.066,.053);
    bore(l,0xd6ffff,len-.057,len,.043,.015);
    const count=evo?9:6;
    for(let j=0;j<count;j++){
      const a=tau*j/count,x=Math.cos(a),y=Math.sin(a);
      const end=len-(j%2?.08:.027);
      m.pipe(paint,x*.089,y*.089,.594,x*.133,y*.133,.686,.031,.044,5);
      m.pipe(enamel,x*.133,y*.133,.686,x*.071,y*.071,end,.044,.002,5);
      m.pipe(trim,x*.145,y*.145,.657,x*.145,y*.145,.711,.014,.016,6);
      if(evo)m.pipe(0x94edff,x*.14,y*.14,.685,x*.189,y*.189,.788,.026,.001,5);
    }
  }
}
