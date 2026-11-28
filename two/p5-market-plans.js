import {worktopPoint} from './living-layout.js';
import {MARKET_LOTS} from './p5-market-lots.js';

// The first seller receives deliveries. The two bracketed pairs of baskets
// offer the same food and building materials (and keep their old receipt IDs).
const sellers = {
  river: [
    ['若葉売り','riverLeaf','mat','food'], ['渡しの縄売り','hempRope','mat','materials'],
  ],
  shrine: [
    ['笹と山菜の筵','bambooLeaf','mat','food'], ['竹皮の包み屋','bambooSkin','mat','materials'],
  ],
  market: [
    ['菜の露店','salt','existing'], ['造り酒屋の酢売り','vinegar','existing'],
    ['蔵の味噌屋','marketMiso','pavilion','food'], ['木綿商','cloth','awning','materials'], ['油売り','fryOil','counter'],
  ],
  spring: [
    ['湯宿の木の実屋','walnut','counter'], ['峠の山菜売り','fuki','mat','food'],
    ['湯場の木工店','sugiBoard','awning','materials'],
  ],
  terraces: [
    ['棚田の米屋','rice','existing'], ['小豆と糠の筵','azuki','mat','food'],
    ['稲藁の編み屋','riceStraw','awning','materials'],
  ],
  coast: [
    ['潮干しの海苔売り','coastNori','mat','food'], ['浜の網縄売り','hempRope','mat','materials'],
  ],
  snow: [
    ['雪宿の木の実屋','walnut','counter','food'], ['炭俵の筵','charcoal','mat','materials'],
  ],
  autumn: [
    ['栗ときのこの筵','chestnut','mat','food'], ['谷の木工見世','roofBoard','mat','materials'],
  ],
  moon: [
    ['月見の穀売り','millet','mat','food'], ['薄の茅売り','silverGrass','mat','materials'],
  ],
  dawn: [
    ['浦の柚子売り','yuzu','mat','food'], ['祝いの麻布売り','dawnHemp','mat','materials'],
  ],
  kyo: [
    ['京の取次店','matcha','existing'], ['白餡と砂糖の店','whiteBean','pavilion','food'],
    ['和紙問屋','mulberryPaper','awning','materials'], ['絹の反物屋','silkCloth','awning'],
    ['京の菜売り','kyoshiso','mat'],
  ],
  peach: [
    ['桃と花蜜の筵','peachFruit','mat','food'], ['花紐の結び屋','peachFiber','mat','materials'],
  ],
  ryugu: [
    ['真珠糖の菓子屋','ryuguPearlSugar','pavilion'], ['潮藻と塩の見世','ryuguAlgae','awning','food'],
    ['潮紐の編み屋','seaCord','awning','materials'], ['貝板の細工屋','shellTile','pavilion'],
    ['潮葛売り','tideKuzu','mat'],
  ],
  todaiji: [
    ['門前の蓮売り','lotusSeed','counter'], ['門前の豆見世','azuki','mat','food'],
    ['瓦と礎石の見本所','templeTile','awning','materials'],
  ],
  inari: [
    ['門前の油揚げ屋','friedTofu','counter','food'], ['参道の朱塗見世','redLacquer','awning','materials'],
    ['干瓢売り','kanpyo','mat'],
  ],
  tsuruga: [
    ['北前の昆布問屋','kombu','awning','food'], ['湊の船具屋','hempRope','awning','materials'],
    ['湊の醤油売り','marketSoySauce','counter'],
  ],
  sakai: [
    ['堺の胡麻問屋','coastSesame','awning','food'], ['窯元の器見世','ceramic','pavilion','materials'],
    ['湊の金具売り','hardware','awning'],
  ],
};

const width=3.30, depth=2.10;
function grounded(frame,u,v,floorY) {
  const point=worktopPoint(frame,u,v);
  return {...point,y:floorY(point.x,point.z)};
}

export function placeMarketBaskets(bay,indices,floorY) {
  const spacing=indices.length===4?.78:1.60;
  return indices.map((index,i)=>{
    const u=(i-(indices.length-1)/2)*spacing;
    const basket=grounded(bay,u,.54,floorY),visit=grounded(bay,u,1.44,floorY);
    basket.y+=bay.mat.lift;
    return {index,basket,visit,compact:indices.length===4};
  });
}

export function makeMarketBay(region,lot,seller,main,floorY) {
  const [x,z,yaw]=lot,[name,merchandise,style,share]=seller;
  const bay={id:region+'.'+merchandise,region,name,merchandise,style,existing:style==='existing',
    main,x,z,y:floorY(x,z),yaw,width,depth};
  const reach=bay.existing && region==='terraces'?1.12:bay.existing && region==='market'?1.62:1.65;
  bay.front=grounded(bay,0,reach,floorY);
  bay.display=grounded(bay,0,-.38,floorY);
  bay.mat={x,z,y:bay.y,yaw,width,depth,lift:.035};
  bay.slots=placeMarketBaskets(bay,share==='food'?[0,1]:share==='materials'?[2,3]:[],floorY);
  return bay;
}

export function marketFrontage(bays) {
  const main=bays[0];
  return {...main.front,yaw:main.yaw,existing:main.existing,counter:{...main.display,yaw:main.yaw},bays};
}

export function createMarketPlan({region},floorY) {
  const bays=MARKET_LOTS[region].map((lot,i)=>makeMarketBay(region,lot,sellers[region][i],i===0,floorY));
  return {...marketFrontage(bays),size:bays.length>=5?'large':bays.length>=3?'medium':'small'};
}

export function marketBasketSlots(bays) {
  return bays.flatMap(bay=>bay.slots.map(slot=>({...slot,bay}))).sort((a,b)=>a.index-b.index);
}

// Protect the mat and its approach from construction. Turning the rectangle
// into the seller's frame preserves the usable land beside a diagonal row.
export function marketPlanOverlap(bays,x,z,r=0) {
  return bays.some(bay=>{
    const dx=x-bay.x,dz=z-bay.z,c=Math.cos(bay.yaw),s=Math.sin(bay.yaw);
    const u=dx*c-dz*s,v=dx*s+dz*c;
    const side=Math.max(0,Math.abs(u)-bay.width/2-.22);
    const end=Math.max(0,-bay.depth/2-.22-v,v-2.30);
    return side*side+end*end<=r*r;
  });
}

export function marketPlanContacts(bays) {
  const contacts=[];
  for(const bay of bays){
    if(bay.existing)continue;
    function add(u,v,w,d,bottom,top,kind='box',support=true,rise=0) {
      const p=worktopPoint(bay,u,v);
      contacts.push({...p,yaw:bay.yaw,w,d,bottom,top,kind,support,rise});
    }
    const y=bay.display.y;
    if(bay.style==='mat'){
      for(const u of [-.44,.44])add(u,-.38,.72,.54,y+.032,y+.19,'oval');
      add(0,-.74,.58,.047,y+.28,y+.64,'box',false);
    }else if(bay.style==='counter'){
      add(0,-.38,1.76,.76,y-.12,y+.79);
      add(0,-.68,1.58,.063,y+1.34,y+1.73,'box',false);
      for(const u of [-.62,.62])add(u,-.68,.06,.063,y+.79,y+1.34,'box',false);
    }else{
      add(0,-.38,2.64,.68,y-.10,y+.64);
      const pavilion=bay.style==='pavilion';
      for(const u of [-1.49,1.49])for(const v of [-.90,.90]){
        add(u,v,.11,.11,bay.y-.20,bay.y+(pavilion?2.50:v<0?2.98:2.46),'oval',false);
      }
      add(0,0,width+.36,depth+.24,bay.y+2.34,bay.y+2.50,'roof');
      contacts.at(-1).marketRoof={style:bay.style,region:bay.region,y:bay.y};
    }
  }
  return contacts;
}
