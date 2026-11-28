import {moulding,ellipse} from './p55-joinery.js';

import {householdTools} from './p55-household-tools.js';

export function furnitureForm(name){
  if(/箪笥/.test(name))return 'drawers';
  if(/長持|櫃|箱/.test(name))return 'coffer';
  if(/棚|厨子/.test(name))return 'shelf';
  if(/衣桁/.test(name))return 'hanger';
  if(name==='升')return 'measure';
  if(name==='巾着籠')return 'basket';
  if(/三方|餅運び盆|祝い膳$/.test(name))return 'tray';
  return 'table';
}
export function furnitureDimensions(name){
  const form=furnitureForm(name);
  return ({measure:[.39,.39,.27],basket:[.52,.45,.43],tray:[.68,.44,.29],hanger:[1.10,.52,1.08],
    drawers:[1.10,.58,.85],coffer:[1.10,.58,.85],shelf:[1.10,.58,.85],table:[1.10,.58,.53]})[form];
}
export function drawFurniture(b,d,ink){
  const form=furnitureForm(d.name),[W,D,H]=furnitureDimensions(d.name),dark='#705941',light='#c3a378';
  householdTools(b,d,form,H);
  const lacquer=/漆|朱塗|婚礼|螺鈿/.test(d.name),metal='forgedIron',timber=lacquer?'urushi':'planedWood';
  const col=lacquer?(d.region==='inari'?'#9f4c3c':'#68493e'):ink;
  const block=(x,y,z,w,h,dep,tint=col,grain='x',mat=timber,seed=0)=>
    b.box(mat,tint,[x,y,z],[w,h,dep],{grain,seed,bevel:Math.min(.009,h*.13,w*.1,dep*.1)});
  function boards(y,w,dep,thick,n=4){
    for(let j=0;j<n;j++)block(0,y,(j-(n-1)/2)*dep/n,w,thick,dep/n-.002,j%3===1&&!lacquer?'#b59873':col,'x',timber,j);
  }
  function ringHandle(x,y,z){
    for(const s of [-1,1]){
      // Two lobed back plates and pins carry a folding bow handle.
      const points=ellipse(x+s*.064,y,.024,.034,16).map(([u,v])=>[u,v,z]);
      b.face(metal,'#786e59',points);
      block(x+s*.064,y,z+.010,.020,.020,.022,'#918675','x',metal);
    }
    moulding(b,metal,'#8b7d63',[[x-.065,y],[x-.073,y-.034],[x-.049,y-.054],[x,y-.061],[x+.049,y-.054],[x+.073,y-.034],[x+.065,y]],z+.022,.013,.014);
  }
  if(form==='measure'||form==='tray'){
    const floor=form==='measure'?.022:.095,lip=form==='measure'?H:H*.84;
    if(form==='tray'){
      for(const x of [-W*.32,W*.32])block(x,floor/2,0,.049,floor,D*.72);
      for(const z of [-D*.35,D*.35])block(0,floor*.56,z,W*.68,floor*.75,.042);
    }
    // Recess the floor into the rim, with ledges under each long edge.
    for(const z of [-1,1])block(0,floor-.009,z*(D*.5-.035),W-.050,.022,.045,dark);
    boards(floor,W-.023,D-.024,.034,3);
    for(const z of [-1,1])block(0,(floor+lip)/2,z*(D/2-.010),W,lip-floor,.024);
    for(const x of [-1,1])block(x*(W/2-.013),(floor+lip)/2,0,.026,lip-floor,D-.044,col,'z');
    for(const x of [-1,1])for(const z of [-1,1])for(let i=0;i<3;i++)
      block(x*(W/2-.016),floor+(lip-floor)*(i+.5)/3,z*(D/2-.009),.031,.018,.023,light,'z','cutTimber');
    return;
  }
  if(form==='basket'){
    const sides=32,p=(i,y,r)=>[W*.5*r*Math.sin(i*2*Math.PI/sides),y,D*.5*r*Math.cos(i*2*Math.PI/sides)];
    b.face('rush',light,Array.from({length:sides},(_,i)=>p(i,.018,.68)));
    for(let i=0;i<sides;i++){
      b.beam('culmSkin','#b3a170',p(i,.005,.69),p(i,H,.96),.014,.012);
      for(let j=0;j<9;j++){
        const h=.027+j*.044,r=.69+.27*h/H;
        const at=(u,height)=>p(u,height,r+.023*(u%2?1:-1)*(j%2?1:-1));
        b.face('rush',j%3?light:'#ab9567',[at(i,h),at(i+1,h),at(i+1,h+.039),at(i,h+.039)]);
      }
      b.beam('culmSkin',light,p(i,H-.012,.96),p(i+1,H-.012,.96),.025,.026);
      // The terminating weavers are bound over a two-piece split bamboo rim.
      b.beam('culmSkin','#b7a16e',p(i,H+.001,.93),p(i+1,H+.001,.93),.014,.013);
      if(i%2===0)b.beam('rope','#8b7958',p(i,H+.003,.93),p(i+.35,H-.032,.985),.009,.008);
    }
    return;
  }
  if(form==='hanger'){
    for(const x of [-.44,.44]){
      block(x,.040,0,.14,.08,D);
      block(x,H*.5,0,.052,H-.055,.063,col,'y');
    }
    for(const x of [-.44,.44])for(const z of [-1,1]){
      b.beam(timber,col,[x,.064,z*.157],[x,.236,z*.024],.039,.033,{bevel:.004});
      block(x,.21,z*.030,.018,.024,.012,dark,'z','cutTimber');
    }
    for(const y of [.19,H-.038])block(0,y,0,W,.068,.067);
    return;
  }
  const chest=form==='drawers'||form==='coffer';
  if(chest){
    boards(.095,W-.035,D-.025,.074);
    // Sides and back are housed in the plinth. The lid overlaps on four sides.
    for(const x of [-1,1])block(x*(W/2-.044),H*.51,0,.063,H-.145,D-.040,col,'y');
    for(let j=0;j<6;j++)block((j-2.5)*(W-.13)/6,H*.51,-D*.45,(W-.13)/6-.002,H-.16,.034,col,'y',timber,j);
    for(const x of [-1,1])block(x*(W/2-.081),.040,0,.11,.080,D-.042,dark,'z');
    boards(H-.03,W,D,.060,4);
    const front=D*.46,framed=/船|鉄|金具|港|欅|商家/.test(d.name);
    if(form==='drawers'){
      const levels=/商家|総桐|衣装/.test(d.name)?4:3;
      for(let j=0;j<levels;j++){
        const height=(H-.208)/levels,y=.126+height*(j+.5),count=(j===levels-1&&d.rank>2)?2:1;
        for(let k=0;k<count;k++){
          const width=(W-.143)/count,u=(k-(count-1)/2)*width;
          block(u,y,front-.018,width-.009,height-.009,.047,(j+k)%3||lacquer?col:light,'x',timber,j+3*k);
          ringHandle(u,y+.022,front+.007);
        }
      }
    }else{
      for(let j=0;j<4;j++)block(0,.170+j*.145,front-.019,W-.12,.15,.047,col,'x',timber,j);
      block(0,H-.115,front-.014,W-.055,.093,.061,col);
      block(0,H-.174,front+.018,.070,.19,.014,'#746856','y',metal);
      for(const x of [-W*.31,W*.31])ringHandle(x,H*.55,front+.006);
    }
    if(form==='coffer'){
      // Strap hinges bridge the joint between the hinged lid and its carcass.
      for(const x of [-W*.31,W*.31]){
        block(x,H-.077,-D*.49,.053,.116,.011,'#766c59','y',metal);
        block(x,H-.024,-D*.493,.085,.018,.018,'#988a70','x',metal);
      }
    }else{
      // Raised panel sides keep long grain vertical and reveal the housed
      // rails around the short panel, even when the drawer fronts face away.
      for(const s of [-1,1])for(const y of [.178,H-.114]){
        block(s*(W*.5-.011),y,0,.023,.044,D*.84,col,'z');
        for(const z of [-D*.344,D*.344])block(s*(W*.5+.001),y,z,.008,.022,.026,dark,'x','cutTimber');
      }
    }
    if(framed)for(const x of [-1,1])for(const y of [.126,H-.085]){
      const pos=x*(W/2-.079);
      block(pos,y,front+.006,.114,.032,.013,'#685e50','x',metal);
      block(x*(W/2-.037),y+(y<.2?1:-1)*.039,front+.006,.030,.079,.013,'#685e50','y',metal);
    }
    return;
  }
  const bamboo=/竹|網代/.test(d.name),leg=bamboo?'culmSkin':timber;
  for(const x of [-1,1])for(const z of [-1,1]){
    const foot=[x*.46,.002,z*.211],shoulder=[x*.427,H-.04,z*.194];
    b.beam(leg,col,foot,shoulder,bamboo?.054:.067,.061,{bevel:.009});
    if(bamboo)for(const y of [.13,H-.12])block(x*.444,y,z*.204,.067,.020,.071,light,'y',leg);
  }
  boards(H-.032,W,D,.064);
  // A short transverse cleat under each end carries the top boards across
  // the splayed legs. Its embedded ledge meets their actual shoulder height.
  for(const x of [-.427,.427]){
    block(x,H-.071,0,.062,.056,.464,col,'z');
    for(const z of [-.205,.205])block(x,H-.071,z,.025,.027,.058,dark,'z','cutTimber');
  }
  if(form==='shelf'){
    const racks=/干|編|網|籠/.test(d.name);
    for(const y of [.16,.48]){
      for(const z of [-.215,.215])block(0,y-.018,z,.95,.060,.047,dark);
      if(racks)for(let i=0;i<14;i++)block((i-6.5)*.067,y+.015,0,.044,.019,.47,light,'z','culmSkin',i);
      else boards(y,.99,.48,.044);
      block(0,y+.071,-.222,.97,.068,.026,col);
    }
  }else{
    const desk=/机|帳場|工台|計り台/.test(d.name);
    for(const z of [-.196,.196])block(0,H-.087,z,.93,.097,.048,dark);
    for(const x of [-.43,.43])block(x,H-.096,0,.055,.116,.42,col,'z');
    if(desk){
      block(0,H-.119,.199,.65,.117,.050,col);
      ringHandle(0,H-.107,.228);
    }
    for(const x of [-.446,.446])block(x,.153,0,.050,.053,.423,col,'z');
    block(0,.155,0,.92,.055,.036,col);
  }
}
