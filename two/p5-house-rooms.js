import {REGIONAL_MODULES as products} from './p5-build-catalog.js';

// Plans are read from the back wall to the street (+z). "/" advances one
// bay towards the street; "+" is a separate roof across an outdoor passage.
// B bed, T shop, Q wash, E receiving earth floor, W work, M meals, S store,
// H guest seat, V veranda, A through-passage. The letters never enter saves.
const houses={
  river:    {yard:'landing',side:-1,plans:['B','BW','BM/WV','BMW/QVB','BSM/WVB+QEV']},
  shrine:   {yard:'court',side:1,plans:['B','BV','BW/VH','BWV+BHV','BSM/WVH+BVH']},
  market:   {yard:'street',side:-1,plans:['B','B/T','BS/AT','BSB/ATT','BSB/ASA/ATT']},
  spring:   {yard:'baths',side:1,plans:['B','B/Q','BS/QV','BSB/QMV','BSB/WMS/QVV']},
  terraces: {yard:'harvest',side:-1,plans:['B','B/E','BM/WE','BMB/WEA','BSB/MWS/EWA']},
  coast:    {yard:'landing',side:1,plans:['B','B/Q','BW/WQ','BMW/BWQ','BSB/MWW/QVA']},
  snow:     {yard:'shelter',side:-1,plans:['B','B/E','BM/ES','BSB/MES','BSB/MWS/EEA']},
  autumn:   {yard:'court',side:1,plans:['B','BV','BH+WV','BHV+BWS','BSH/WVV+BWH']},
  moon:     {yard:'court',side:-1,plans:['B','BV','BM/VV','BHV/BMV','BSB/MHV/VVH']},
  dawn:     {yard:'landing',side:-1,plans:['B','BV','BW/VQ','BMQ/BWV','BSB/MSW/VQV']},
  kyo:      {yard:'court',side:1,plans:['B','B/T','B/W+A/T','BHV+BHM','BSH/HVV+BHV']},
  peach:    {yard:'court',side:-1,plans:['B','BH','BV+WH','BVH+BWH','BSH/HVV+BWV']},
  ryugu:    {yard:'court',side:1,plans:['B','BQ','BV+QH','BHV+BQV','BSH/HVV+BQV']},
  todaiji:  {yard:'court',side:1,plans:['B','BH','BH/HV','BHH/BWV','BSB/WHH/HVV']},
  inari:    {yard:'street',side:1,plans:['B','BT','BS/TH','BSB/HTT','BSB/HMS/TVT']},
  tsuruga:  {yard:'landing',side:-1,plans:['B','B/E','BS/EW','BSB/EWT','BSB/SWA/EWT']},
  sakai:    {yard:'street',side:1,plans:['B','B/T','SB/TA','BSB/TTA','BSB/ASW/TTA']},
};
const surface={T:'shop',Q:'wash',E:'earth',W:'work',S:'work',M:'reception',H:'reception',V:'veranda',A:'passage'};
export const floorUse=role=>surface[role];

export function householdPlan(def,kitchen,bath,pavilion,add) {
  const config=houses[def.region], rank=def.rank, {side}=config;
  const machiya=def.region==='kyo'&&(rank===2||rank===3);
  const yard=machiya?'street':config.yard;
  const wings=config.plans[rank-1].split('+').map(v=>v.split('/'));
  const gap=machiya?3.6:yard==='court'?2.5:1.65;
  const width=wings.reduce((sum,rooms)=>sum+rooms[0].length*3.2,0)+(wings.length-1)*gap;
  const depth=Math.max(...wings.map(rows=>rows.length))*2.8;
  const backService=yard==='street';
  const serviceDepth=Math.max(kitchen.depth,bath.depth);
  const free=def.depth-depth-serviceDepth;
  const homeZ=(backService?1:-1)*(serviceDepth*.5+free*.22);
  let left=-width/2;
  for(const rooms of wings){
    const nx=rooms[0].length,nz=rooms.length;
    const offset=rank===1?side*.36:0;
    const x=left+nx*1.6+offset;
    const z=homeZ+(depth-nz*2.8)*.5;
    pavilion([x,z,nx,nz,0,0,0,0,rank],1,{rooms,side,yard});
    left+=nx*3.2+gap;
  }
  const margin=Math.min(.45,Math.max(.12,free*.15));
  const sign=backService?-1:1;
  const serviceZ=d=>sign*(def.depth*.5-d*.5-margin);
  // Keep a continuous yard aisle between independently usable service huts.
  // Their entry mats face out to the approach instead of the house wall.
  const kitchenSide=yard==='harvest'||yard==='landing'?-side:side;
  const aisle=Math.min(3,Math.max(.9,(def.width-kitchen.width-bath.width)*.54));
  add('kitchen',kitchenSide*(bath.width+aisle)/2,serviceZ(kitchen.depth),backService?Math.PI:0);
  add('bath',-kitchenSide*(kitchen.width+aisle)/2,serviceZ(bath.depth),backService?Math.PI:0);
  // Low tools beside the half-bay leave the threshold and the bath approach
  // free. Each piece remains independently payable, removable and refundable.
  // The narrow townhouse wings leave a real unroofed tsuboniwa. Its low
  // water basin stays in the back half; the street-side crossing stays free.
  if(machiya&&rank===3)add('basin',0,homeZ-.94,0);
  const marker=yard==='harvest'||yard==='landing'?'work':yard==='court'?'step':null;
  if(marker&&rank>=2){
    const x=side*(def.width/2-.71);
    add(marker,x,homeZ,0);
  }
}

export function estateRooms(stage,x){
  switch(stage){
    case 1:return ['SHS','HHH','VHV'];
    case 2:return [x<0?'BH':'HB'];
    case 3:return ['V','V'];
    case 4:return ['H'];
    case 5:return ['EW'];
    case 6:return ['QV'];
  }
}

// Openings are made from the actual beam of the selected bay. A closed
// sliding leaf always has its own fixed half-panel and room for its full travel.
export function householdEnclosure(layout,edges,parts,add,stage,estate=false) {
  const {rooms,yard,side}=layout,nx=rooms[0].length,nz=rooms.length;
  const at=(i,j)=>rooms[j]?.[i];
  const privateRoom=r=>r==='B'||r==='S';
  for(const e of edges){
    const {i,j,along,x,z,yaw,floor,length,beam}=e;
    const a=along?at(i,j-1):at(i-1,j),c=at(i,j);
    const border=!a||!c,role=a||c;
    const south=along&&j===nz,sideEdge=!along&&(i===0||i===nx);
    if(estate && stage===1 && south && i===Math.floor(nx/2))parts[beam].guestBlinds=true;
    const sideEntry=sideEdge&&i===(side>0?nx:0);
    let wall=false,door=false;
    if(border){
      const gallery=role==='V'||estate&&stage===3||estate&&stage===1&&south;
      const open=south&&['Q','E','A','W','T','H'].includes(role);
      // The shop frontage has a half counter beside an open display bay.
      wall=!open||role==='T'||role==='H'&&yard==='shelter';
      door=wall&&(privateRoom(role)||!open&&((south||sideEntry)||yard==='shelter'));
      if(rooms.length*nx===1){
        wall=!south||yard==='shelter'||yard==='street';
        door=wall&&(south||sideEntry&&yard!=='street');
      }
      if(gallery){wall=false;door=false;}
      if((role==='Q'||role==='E')&&sideEntry){wall=false;door=false;}
      if(yard==='shelter'&&role==='E'){wall=true;door=true;}
    }else{
      if(a===c)continue;
      const sleep=privateRoom(a)||privateRoom(c);
      const receiving=(a==='H'||c==='H')&&(a==='W'||c==='W'||a==='Q'||c==='Q');
      const windLobby=yard==='shelter'&&((a==='E')!==(c==='E'));
      wall=sleep||receiving||windLobby;
      door=wall;
    }
    if(border&&!door){
      const dx=Math.round(Math.sin(yaw)),dz=Math.round(Math.cos(yaw));
      const offset=wall?length*.25:0;
      (parts[floor].approaches??=[]).push([dx,dz,dz*offset,-dx*offset]);
    }
    if(!wall)continue;
    // The sleeping wings are entered from the court. Park the internal
    // screen against the rear half, leaving the passage on the courtyard side.
    const face=estate&&stage===2&&!border&&!along ? -Math.PI/2 : yaw;
    const panel=add('wall',x,z,face,floor,[beam],{stage,length});
    if(door)add('fitting',x,z,face,floor,[panel],{stage,length,interior:!border});
  }
}

const furnishings={
  Q:/網掛け|干し棚|荷籠台|炭籠棚|桶|籠台/,
  E:/仕分け机|米俵棚|米籠台|荷籠台|炭籠棚|計り台/,
  W:/大作業机|仕分け机|海苔干し|果実干し|仕事|細工|台|机/,
  T:/帳場机|計り台|器棚|飾り棚/,
  H:/漆の文机|螺鈿風の文机|引出し文机|写経文机|文机|長机|膳棚|配膳|果実籠/,
  M:/膳棚|配膳|腰掛け|膳|文机|机/,
  S:/箪笥|長持|櫃|棚/,
};
function roomFurniture(def,role){
  // Completed lower lessons remain available to the household: a fresh
  // catch needs a drying rack; the catch's ledger belongs in the chest.
  const preferred=furnishings[role];
  if(!preferred)return def.prefix+'furniture';
  const lowest=def.region==='kyo'&&def.rank===5?5:1;
  for(let r=def.rank;r>=lowest;r--){
    const id='p5.'+def.region+'.r'+r+'.furniture';
    for(const item of [id,id+'.b'])if(products[item]&&preferred.test(products[item].name))return item;
  }
  return def.prefix+'furniture';
}

export function householdFurnish(def,layout,floors,parts,add,stage){
  const {rooms,side}=layout;
  const roles=rooms.join('').split('');
  for(const [i,role] of roles.entries()){
    const floor=floors[i],{x,z}=parts[floor];
    parts[floor].roomRole=role;
    const use=floorUse(role);
    if(use)parts[floor].surfaceUse=use;
    if(role==='B'){
      const compact=roles.length===1;
      const streetRoom=compact&&layout.yard==='street';
      const hand=compact?(def.region==='snow'||streetRoom?-1:1):def.region==='kyo'&&stage===2?side:-1;
      const bed=add('bed',x+hand*.70,z,compact?Math.PI:0,floor,[],{stage});
      for(const part of ['linen','pillow','cover'])add(part,parts[bed].x,z,parts[bed].yaw,bed,[],{stage});
      if(compact)add('furniture',x-hand*.88,z-(streetRoom?.27:.72),0,floor,[],{stage});
    }else if(role!=='A'&&role!=='V'){
      const innerHall=def.region==='kyo'&&stage===2;
      const wallSide=role==='T'||innerHall?-side:side;
      // Long edge against the side wall; the central aisle faces the yard.
      const offset=role==='H'||role==='M'?.68:1.04;
      const fx=innerHall?x:x+wallSide*offset,fz=z+(innerHall?-.83:-.18);
      add('furniture',fx,fz,innerHall?0:-wallSide*Math.PI/2,floor,[],{stage,kind:roomFurniture(def,role)});
      if(role==='W'||role==='Q'||role==='E'){
        add('work',x-wallSide*.95,z-.71,0,floor,[],{stage});
      }
    }
  }
}
