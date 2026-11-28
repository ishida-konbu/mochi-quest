import * as T from './vendor/three.module.min.js';

import {marketSheets,clothRoll,lotusSlice} from './p55-market-stock.js';

const tau=Math.PI*2,turn=2.399963;
const lathe=(points,n=20)=>new T.LatheGeometry(points.map(v=>new T.Vector2(...v)),n);
const dish=lathe([[.01,0],[.64,.02],[.9,.17],[1,.34],[.978,.41],[.924,.40],[.88,.28],[.63,.08],[.01,.07]],28);
const rim=new T.TorusGeometry(1,.031,5,28).rotateX(Math.PI/2);
const bottle=lathe([[.26,.01],[.51,.05],[.64,.25],[.65,.51],[.50,.73],[.23,.81],[.23,.95],[.28,.96],[.28,1],[.20,1],[.18,.91]]);
const pot=lathe([[.46,0],[.61,.07],[.76,.37],[.72,.68],[.50,.83],[.53,.88],[.49,.94],[.42,.94],[.4,.84]]);
const cube=new T.BoxGeometry(),grain=new T.IcosahedronGeometry(1,0),soft=new T.SphereGeometry(1,10,7);
const cane=new T.CylinderGeometry(1,1,1,9),ring=new T.TorusGeometry(1,.14,6,18);
const collar=new T.CylinderGeometry(1,1,1,16);
const leaf=new T.Shape();
leaf.moveTo(0,-1);leaf.quadraticCurveTo(.72,-.32,.52,.25);leaf.quadraticCurveTo(.34,.74,0,1);
leaf.quadraticCurveTo(-.48,.48,-.55,-.05);leaf.quadraticCurveTo(-.52,-.60,0,-1);
const blade=new T.ShapeGeometry(leaf,4).rotateX(-Math.PI/2);
const veins=blade.attributes.position;
for(let i=0;i<veins.count;i++)veins.setY(i,.18*(1-Math.abs(veins.getZ(i)))-.28*Math.abs(veins.getX(i)));
blade.computeVertexNormals();
const mapleShape=new T.Shape();
mapleShape.moveTo(-.04,-.87);
for(const [u,v] of [[.04,-.89],[.07,-.45],[.58,-.51],[.43,-.30],[.94,-.18],[.44,-.09],
  [.83,.61],[.34,.38],[.24,.50],[.18,.25],[0,1.0],[-.18,.25],[-.25,.49],[-.34,.37],
  [-.80,.61],[-.43,-.08],[-.94,-.18],[-.43,-.30],[-.58,-.51],[-.04,-.45]])mapleShape.lineTo(u,v);
mapleShape.closePath();
const mapleBlade=new T.ShapeGeometry(mapleShape).rotateX(-Math.PI/2);
const maplePigments=['#af5943','#bf7845','#ba6546','#b88648'];
export function bambooTray(form,x,y,z,w,d){
  form.draw(dish,[x,y,z],[w,.27,d],'#bc945c',undefined,'reed');
  form.draw(rim,[x,y+.107,z],[w,.34,d],'#cfaa6b',undefined,'reed');
  for(let k=0;k<12;k++){
    const a=k*tau/12;
    form.draw(soft,[x+w*Math.cos(a),y+.104,z+d*Math.sin(a)],[.012,.013,.014],'#857047',undefined,'reed');
  }
}
function jarSet(form,x,y,z,oil){
  for(const [dx,dz,scale,tint] of [[-.093,-.023,.25,'#94715a'],[.092,.03,.206,'#737965'],[.01,.092,.134,'#b78c67']]){
    const h=scale*(oil?1.15:.87),vessel=oil?bottle:pot;
    form.draw(vessel,[x+dx,y,z+dz],[scale*.68,h,scale*.68],tint,undefined,'ceramic');
    form.draw(collar,[x+dx,y+h*(oil?.985:.925),z+dz],[scale*(oil?.19:.31),.017,scale*(oil?.19:.31)],'#ad9267',undefined,'reed');
  }
}
const beans={azuki:'#86554c',walnut:'#9c7654',lotusSeed:'#c2a374',soy:'#c6a66c',marketSoy:'#d1b07d',whiteBean:'#e1d8b8',yuzu:'#dfa944',peachFruit:'#d99c94',fuki:'#8c9a63',lotusRoot:'#cbb088'};
const granular={rice:'#e7d9b6',sugar:'#eadbc7',coastSesame:'#cdb887',brownRice:'#b39469',dawnRed:'#bb8073',sesame:'#5c5045',millet:'#c2a04f',kinako:'#c4a06c',terraceBran:'#bd9e70',ryuguPearlSugar:'#e9e4ce',salt:'#e5dfcb',tideKuzu:'#d8cfb1',matcha:'#809057',snowIce:'#bad1d1',coastSand:'#c8b593'};
function pile(form,x,y,z,goods){
  const flour=Object.hasOwn(granular,goods),tint=(flour?granular:beans)[goods];
  const big=/peach|yuzu|walnut|lotusRoot/i.test(goods);
  const n=flour?52:big?17:35;
  form.draw(soft,[x,y+.034,z],[.245,.075,.178],tint,undefined,'plain');
  for(let i=0;i<n;i++){
    const a=i*turn,r=Math.sqrt((i+.4)/n),u=x+Math.cos(a)*r*.244,v=z+Math.sin(a)*r*.176;
    const py=y+.047+.074*(1-r*r),size=flour?.010:big?.041:.025;
    form.draw(goods==='lotusRoot'?lotusSlice:flour?grain:soft,[u,py,v],[size*(goods==='lotusRoot'?1.5:1),size*(flour?.65:.86),size*.89],tint,[.06*Math.sin(a),a,0],'plain');
    if(/yuzu|peach/i.test(goods)&&i%3===0)
      form.draw(blade,[u+.011,py+.036,v],[.021,.012,.030],'#697a50',[0,a,.01],'linen');

  }
}
function rolls(form,x,y,z,goods){
  const paper=/Paper|^paper/.test(goods),dyed=goods==='indigoCloth',silk=goods==='silkCloth';
  const colors=paper?['#ede1c3','#dfcfb1','#e9dcc1']:dyed?['#4c636e','#778684','#5d6b87']:
    silk?['#a87a81','#819987','#d6bc91']:['#b3a382','#9c9e8c','#c4ac89'];
  for(const [i,[dx,dz,l]] of [[-.08,-.068,.34],[.035,.047,.34],[-.04,.006,.32]].entries()){
    const h=y+.044+(i===2?.07:0),angle=.09*i-.13;
    form.draw(clothRoll,[x+dx,h,z+dz],[.043,l,.043],colors[i],[0,angle,Math.PI/2,'YXZ'],'linen');
    for(const sign of [-1,1]){
      form.draw(cane,[x+dx+sign*.113*Math.cos(angle),h,z+dz-sign*.113*Math.sin(angle)],[.046,.012,.046],'#97835c',[0,angle,Math.PI/2,'YXZ'],'reed');
    }
  }
}
function branchBundle(form,x,y,z,goods){
  const bamboo=goods==='bamboo',straw=/riceStraw|roofThatch|silverGrass/.test(goods);
  const color=bamboo?'#809168':straw?'#c7ad70':goods==='charcoal'?'#584e41':'#aa8a64';
  for(let i=0;i<9;i++){
    const row=i>5?2:i>2?1:0,k=i%3;
    const v=z+(k-1)*.055+(row%2)*.016,py=y+.027+.045*row,len=.39-.027*((i*7)%3);
    form.draw(cane,[x+(i%2)*.017,py,v],[.026,len,.026],color,[0,-.06,Math.PI/2,'YXZ'],'timber');
    if(bamboo)for(const xx of [-.127,.055])form.draw(cane,[x+xx,py,v+xx*.06],[.028,.012,.028],'#9b9c6e',[0,-.06,Math.PI/2,'YXZ'],'reed');
  }
  for(const dx of [-.115,.118])form.draw(ring,[x+dx,y+.08,z+.009],[.106,.076,.06],'#b29a69',[0,Math.PI/2,0],'reed');
}
function leaves(form,x,y,z,id){
  const dark=/Nori|kombu/.test(id),purple=id==='kyoshiso',pink=id==='sakura';
  for(let i=0;i<12;i++){
    const a=i*turn,r=.092*Math.sqrt(i/12),pos=[x+Math.sin(a)*r,y+.018+.008*i,z+Math.cos(a)*r];
    if(dark||id==='friedTofu'){
      form.draw(id==='friedTofu'?marketSheets.tofu:marketSheets.kelp,pos,[.218,id==='friedTofu'?.019:.009,.139],id==='friedTofu'?'#d7ab62':i%2?'#53593e':'#63694c',[0,a*.126,0],'plain');
    }else if(id==='mapleLeaf'){
      form.draw(mapleBlade,pos,[.123,.038,.139],maplePigments[i%maplePigments.length],[.045*Math.sin(a),a,.06],'linen');
    }else{
      form.draw(blade,pos,[.11,.038,.134],purple?(i%2?'#825764':'#694c58'):pink?'#cc9093':(i%2?'#849161':'#687b52'),[0,a,.06],'linen');
    }
  }
}
function craftPieces(form,x,y,z,goods){
  if(/Cord|Rope|Fiber/.test(goods)){
    for(let i=0;i<5;i++)form.draw(ring,[x,y+.018+i*.023,z],[.146,.108,.115],i%2?'#bd9a69':'#a98c64',[Math.PI/2,0,.04*i],'reed');
  }else if(/Tile|Tile$|roofBoard|roofBark|shellTile|Board|shipWood/.test(goods)){
    for(let i=0;i<4;i++)form.draw(cube,[x+i*.005,y+.022+i*.036,z],[.37,.038,.19],
      goods==='shellTile'?'#d7c7ac':/Tile/.test(goods)?'#7c8076':'#ad8e68',[0,.08*i-.09,0],goods==='shellTile'?'shell':'timber');
  }else if(/Fitting|hardware/.test(goods)){
    for(let i=0;i<6;i++)form.draw(ring,[x+.075*Math.sin(i*turn),y+.019+i*.009,z+.053*Math.cos(i*turn)],[.087,.067,.07],'#655a49',[Math.PI/2,.14,turn*i],'plain');
  }else{
    const clay=/Clay|clay|ceramic/.test(goods);
    for(let i=0;i<10;i++){
      const a=i*turn,r=Math.sqrt(i/10);
      form.draw(grain,[x+.158*r*Math.cos(a),y+.045+.066*(1-r),z+.115*r*Math.sin(a)],[.07,.048,.056],
        clay?(i%2?'#ac8066':'#b78e71'):(i%2?'#8e8b79':'#aaa38e'),[.11*i,a,.2],'ceramic');
    }
  }
}

// The cut gourd dries in long flat ribbons. Fold the ribbon back on itself
// with a little twist so the pale inner face shows at the rounded ends.
function foldedGourdRibbon(){
  const vertices=[],uv=[],indices=[];
  for(let i=0;i<=40;i++){
    const t=i/40,a=t*Math.PI*2.16;
    for(const edge of [-1,1]){
      const roll=a+.27*Math.sin(3*a);
      vertices.push(.173*Math.cos(a)+edge*.012*Math.cos(roll),
        .018+t*.019+.011*Math.sin(a)**2+edge*.008*Math.sin(roll),
        .043*Math.sin(a)+edge*.012*Math.sin(roll));
      uv.push(t,(edge+1)/2);
    }
    if(i<40){const k=i*2;indices.push(k,k+1,k+2,k+1,k+3,k+2);}
  }
  const geometry=new T.BufferGeometry();
  geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setIndex(indices);geometry.computeVertexNormals();
  return geometry;
}
const gourdRibbon=foldedGourdRibbon();
const nut=lathe([[.01,0],[.68,.03],[.91,.29],[.92,.51],[.72,.80],[.18,1.13],[.045,1.22],[0,1.23]],14);
const mushroomCap=lathe([[.09,-.06],[.58,-.035],[.98,.09],[1,.16],[.86,.48],[.52,.69],[0,.73]],16);
function woodlandHarvest(form,x,y,z,id){
  const fungi=id==='autumnMushroom',number=fungi?8:13;
  for(let i=0;i<number;i++){
    const a=i*turn,r=Math.sqrt((i+.4)/number),u=x+.198*r*Math.cos(a),v=z+.14*r*Math.sin(a);
    const size=(fungi?.055:.050)*(1+.13*Math.sin(3*i)),angle=[0,a,.12*Math.sin(i),'YXZ'];
    if(fungi){
      form.draw(cane,[u,y+size*.59,v],[size*.28,size*1.21,size*.29],'#d3c3a0',angle,'plain');
      form.draw(soft,[u,y+size*1.15,v],[size*.90,size*.14,size*.88],'#d4bc95',angle,'plain');
      form.draw(mushroomCap,[u,y+size*1.22,v],[size,size,size],i%2?'#986e4e':'#a47b53',angle,'plain');
    }else{
      form.draw(nut,[u,y+.008,v],[size,size,size*.80],i%3?'#925c3d':'#ab704a',angle,'plain');
      form.draw(soft,[u,y+.012,v],[size*.72,size*.13,size*.62],'#b99e78',angle,'plain');
    }
  }
}

export function marketStock(form,x,y,z,resource){
  if(resource==='kanpyo'){
    for(let i=0;i<7;i++)form.draw(gourdRibbon,[x,y+.012*i,z+(i%3-1)*.063],[1,1,1],i%2?'#decca4':'#eee1be',[0,.28*Math.sin(i*2),0],'plain');
  }else if(resource==='chestnut'||resource==='autumnMushroom')woodlandHarvest(form,x,y,z,resource);
  else if(Object.hasOwn(beans,resource)||Object.hasOwn(granular,resource))pile(form,x,y,z,resource);
  else if(/Cloth|cloth|Hemp|Paper|^paper|batting|beddingMat/.test(resource))rolls(form,x,y,z,resource);
  else if(/Wood|^bamboo$|roofThatch|silverGrass|riceStraw|charcoal|waterPipe/.test(resource))branchBundle(form,x,y,z,resource);
  else if(/fryOil|Sauce|vinegar|Nectar|Honey|Water|oilFinish|Lacquer|Miso/.test(resource))jarSet(form,x,y,z,!/Miso|Lacquer|Honey/.test(resource));
  else if(/Leaf|Nori|Aosa|Algae|kombu|kyoshiso|friedTofu|sakura|herb|bambooSkin/.test(resource))leaves(form,x,y,z,resource);
  else craftPieces(form,x,y,z,resource);
}

const tub=lathe([[.61,0],[.69,.055],[.81,.81],[.793,.86],[.745,.86],[.735,.76],[.63,.064],[.02,.057]],24);
const cup=lathe([[.38,0],[.48,.045],[.50,.12],[.80,.27],[.95,.53],[.96,.57],[.88,.57],[.78,.40],[.48,.18],[.12,.14]]);
function boundTub(form,x,y,z,full,lidded){
  const size=full?.33:.245,h=full?.34:.23;
  form.draw(tub,[x,y,z],[size,h,size],'#b6976e',undefined,'timber');
  for(const t of [.16,.68])form.draw(rim,[x,y+t*h,z],[size*(.69+t*.14),.35,size*(.69+t*.14)],'#675e47',undefined,'reed');
  if(lidded){
    form.draw(collar,[x,y+h*.87,z],[size*.81,.024,size*.81],'#bfaa80',undefined,'timber');
    form.draw(cube,[x,y+h*.87+.023,z],[size*1.46,.027,.041],'#9f805c',[0,.22,0],'timber');
  }else{
    form.draw(soft,[x,y+h*.70,z],[size*.72,.045,size*.72],'#96724c',undefined,'ceramic');
    form.draw(cube,[x+.08,y+h*.86,z-.02],[.032,.026,.215],'#ceb28a',[-.51,.34,.05,'YXZ'],'timber');
  }
}
function foldedPieces(form,x,y,z,id){
  const sheets=/Paper|paper/.test(id),dyed=id==='indigoCloth',silk=id==='silkCloth';
  const colors=sheets?['#e9ddc4','#f1e5cf','#d5c4a4']:silk?['#a87b7f','#d1bca4','#8b9b90']:
    dyed?['#526977','#6b7e88','#505e70']:['#9c967b','#b8af98','#898c78'];
  for(let i=0;i<6;i++){
    const h=sheets?.008:.020,dx=.013*Math.sin(i*1.8);
    form.draw(cube,[x+dx,y+h*(i+.5),z+Math.sin(i*2.2)*.008],[.445,h,.27],colors[i%colors.length],[0,.025*Math.sin(i),.003],sheets?'plain':'linen');
  }
  if(sheets){
    form.draw(cube,[x,y+.051,z],[.047,.012,.276],'#a98b64',undefined,'reed');
  }else{
    for(const u of [-.155,.151])form.draw(cube,[x+u,y+.121,z],[.012,.006,.267],'#e4d4af',undefined,'linen');
  }
}
function ochreBowls(form,x,y,z){
  for(const [dx,dz,size,n,shade] of [[-.12,.015,.14,4,'#aa805f'],[.13,-.056,.115,2,'#798775'],[.119,.117,.088,1,'#c5b394']]){
    for(let i=0;i<n;i++)form.draw(cup,[x+dx,y+i*size*.16,z+dz],[size,size,size],shade,undefined,'ceramic');
  }
}
function measuringBox(form,x,y,z){
  const wood='#b3966a';
  form.draw(cube,[x,y+.009,z],[.25,.018,.215],wood,undefined,'timber');
  for(const s of [-1,1]){
    form.draw(cube,[x+s*.116,y+.053,z],[.018,.09,.215],wood,undefined,'timber');
    form.draw(cube,[x,y+.053,z+s*.098],[.215,.09,.018],wood,undefined,'timber');
  }
}
export function dressMarketDisplay(form,x,y,z,goods,variant,low=false){
  const rollsOf=/Cloth|cloth|Hemp|Paper|^paper|batting|beddingMat/.test(goods);
  if(rollsOf){
    if(variant===0)foldedPieces(form,x,y,z,goods);
    else rolls(form,x,y,z,goods);
  }else if(goods==='marketMiso'){
    if(variant===0)boundTub(form,x,y,z,true,false);
    else if(variant===1)boundTub(form,x,y,z,false,true);
    else jarSet(form,x,y,z,false);
  }else if(goods==='ceramic'){
    if(variant===0)ochreBowls(form,x,y,z);else jarSet(form,x,y,z,variant===1);
  }else if(/Wood|bamboo$|Tile|Board|roofBark|shipWood|Cord|Rope|Fiber|riceStraw|silverGrass|roofThatch|charcoal/.test(goods) && variant>0){
    marketStock(form,x,y+.012,z,goods);
  }else if(/Lacquer|Honey|Water|Nectar|fryOil|Sauce|vinegar/.test(goods)){
    if(variant===0)boundTub(form,x,y,z,false,true);else marketStock(form,x,y,z,goods);
  }else if(variant===2 && Object.hasOwn(granular,goods)){
    measuringBox(form,x-.11,y,z+.038);
    form.draw(pot,[x+.109,y,z-.05],[.154,.263,.154],'#828370',undefined,'ceramic');
  }else{
    bambooTray(form,x,y,z,.36,.27);
    marketStock(form,x,y+.051,z,goods);
    if(variant===1 && !low && Object.hasOwn(beans,goods)){
      // A narrow measuring scoop lies across the lip, the bowl against the beans.
      form.draw(cup,[x+.15,y+.127,z-.04],[.067,.054,.067],'#b79462',undefined,'timber');
      form.draw(cube,[x+.189,y+.166,z-.135],[.023,.017,.153],'#b79462',[-.30,-.34,0,'YXZ'],'timber');
    }
  }
}
