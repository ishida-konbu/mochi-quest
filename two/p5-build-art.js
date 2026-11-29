import {frameGeometryKey} from './p55-free-frame.js';
import {receptionBlinds} from './p55-working-entrances.js';
import {hasGuestBlinds} from './p5-access.js';
import {drawFrameFloor,drawFrameRoof} from './p55-free-frame-art.js';
import {regionalMattress,fittedBedRecord} from './p5-bed-layout.js';
import {equipmentOn,equipmentKey,equipmentProducts} from './p5-equipment.js';
import * as T from './vendor/three.module.min.js';
import {hokoraCarpentry} from './kaede-hokora-mesh.js';
import {drawWall,regionalBed,timberColumn} from './p55-frames.js';
import {homesteadFinish} from './homestead-pigment.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {drawRoofOrGardenOrnament} from './p5-build-ornaments.js';
import {drawCraftExample} from './p5-making-art.js';
import {drawRoof} from './p55-roof-carpentry.js';
import {packagePlan} from './p5-build-plan.js';
import {bathEquipment,drawBathFurnishings,drawBathShelf} from './p5-bath-furnishings.js';
import {drawRegionalBedding,drawBedFrame} from './p5-bedding-art.js';
import {drawKitchenStations} from './p5-kitchen-furnishings.js';
import {createRegionalKitchen} from './p5-cooking-kitchen.js';
import {bathDimensions,kitchenSite} from './p5-installation.js';

import {drawCustomBath} from './private-bath-shell.js';
import {bathLayoutKey,regionalBathLayout} from './private-bath-layout.js';
import {tubShell,bambooSpout} from './p55-bath-vessel.js';
import {drawFurniture} from './p55-furniture.js';
import {householdOrnament} from './p55-household-ornaments.js';
import {drawHouseFloor} from './p55-house-floors.js';
import {drawFloor,drawBeam,drawRail,drawSteps,drawBasin} from './p55-structural-carpentry.js';
import {drawPanel} from './p55-fittings.js';

const grain='#b59872',pale='#dfc6a1',joint='#765d48',iron='#544d46',straw='#b6a679',stone='#91938b',tau=Math.PI*2;
const palette={river:'#94795c',moon:'#a79569',shrine:'#937e4c',autumn:'#ab7351',inari:'#b54e3a',kyo:'#c0a47d',ryugu:'#809993',peach:'#a17c71',snow:'#ab9e88',todaiji:'#9c6e55',sakai:'#896751'};
const installedGeometry=new Map();
function surface(b,finish,color,nx,nz,fun){
  for(let j=0;j<nz;j++)for(let i=0;i<nx;i++){
    const corners=[[i,j],[i,j+1],[i+1,j+1],[i+1,j]].map(([u,v])=>[u/nx,v/nz]);
    b.face(finish,color,corners.map(([u,v])=>fun(u,v)),{uvs:corners.map(([u,v])=>[u*2,v*3])});
  }
}
function tub(b,d,col,record,lining=d){
  const dimensions=bathDimensions(d,record);
  const {rx,rz,x,z,bottom,seat,steps,rail,screenZ}=dimensions;
  if(equipmentOn(record,'tub')){
    if(dimensions.layout)drawCustomBath(b,dimensions);
    else tubShell(b,dimensions,lining,palette[lining.region]??col);
    // The low bathing seat is under water even before the sitter leans back.
    for(let j=0;j<7;j++){
      const u=(j-3)*.115,depth=1.05*Math.sqrt(1-(u/.47)**2);
      b.box('dampWood',j%2?grain:pale,[x+u,seat-.035,z],[.112,.07,depth],{grain:'z',bevel:.006});
    }
    // Two crosswise sleepers support every slat below its underside.
    const sleeperHeight=seat-.07-bottom;
    for(const offset of [-.24,.24]){
      b.box('wood',joint,[x,bottom+sleeperHeight/2,z+offset],[.79,sleeperHeight,.075],{grain:'x',bevel:.004});
    }
    for(const step of [...steps,...dimensions.innerSteps]){
      b.box('wood',pale,[x,step.top-.026,step.z],[step.width,.052,step.depth],{grain:'x',bevel:.009});
      for(const sign of [-1,1])b.box('wood',joint,[x+sign*step.width*.39,(step.top-.052)/2,step.z],[.070,step.top-.052,Math.min(step.depth,.085)],{grain:'y'});
    }
    for(const v of [rail.z0+.042,rail.z1-.042])b.box('wood',joint,[rail.x,rail.y/2,v],[.071,rail.y,.071],{grain:'y',bevel:.009});
    b.box('wood',pale,[rail.x,rail.y,(rail.z0+rail.z1)/2],[.083,.069,rail.z1-rail.z0],{grain:'z',bevel:.019});
  }
  const back=screenZ,w=d.width*.90;
  for(const u of [-w/2,w/2])b.box('wood',col,[u,.84,back],[.10,1.72,.11],{grain:'y',bevel:.01});
  for(let i=0;i<13+d.rank;i++){
    const pitch=w/(13+d.rank);
    b.box(d.region==='shrine'?'culmSkin':'wood',i%3?col:grain,[-w/2+(i+.5)*pitch,.79,back],[pitch-.018,1.49,.055],{grain:'y',seed:i});
  }
  for(const h of [.24,1.25])b.box('wood',joint,[0,h,back+.045],[w+.11,.066,.055]);
  if(equipmentOn(record,'inlet')){
    const spout=[x+dimensions.inletX,.84,z+dimensions.inletZ];
    bambooSpout(b,[spout[0],0,spout[2]],spout,.065);
    bambooSpout(b,spout,[spout[0]-.23,.82,spout[2]+.19],.054);
    b.box('quarryStone','#999888',[spout[0],.045,spout[2]],[.19,.09,.19],{bevel:.025});
    for(const y of [.764,.789]){
      const n=14;
      for(let i=0;i<n;i++){
        const pos=j=>[spout[0]+.070*Math.cos(tau*j/n),y+.004*Math.cos(tau*j/n),spout[2]+.070*Math.sin(tau*j/n)];
        b.beam('rope','#968057',pos(i),pos(i+1),.012,.014);
      }
    }
    // The outlet discharges into a stone-lined gutter. Its base reaches the
    // floor; the pierced cap stays outside the bather's step and handrail.
    const drainX=x+rx*.66,drainStart=z+rz*.69,drainEnd=z+rz*.91+.23;
    const drainMid=(drainStart+drainEnd)/2,length=drainEnd-drainStart;
    b.box('dampStone','#817f72',[drainX,.014,drainMid],[.21,.028,length],{grain:'z'});
    for(const sign of [-1,1])b.box('quarryStone','#a19c8f',[drainX+sign*.101,.028,drainMid],[.043,.056,length],{grain:'z',bevel:.008});
    for(let i=0;i<5;i++)b.box('forgedIron','#716c60',[drainX,.043,drainEnd-.026-i*.037],[.188,.019,.020],{bevel:.003});
  }
  drawBathShelf(b,bathEquipment(d,record).shelf,joint,pale);
}
function productGeometry(d,record={},distant=false){
  const b=hokoraCarpentry(),ink=palette[d.region]??grain;
  const L=record.length??3.2;
  const box=(x,y,z,w,h,depth,c=ink,finish='planedWood',axis='x',bevel=.008)=>b.box(finish,c,[x,y,z],[w,h,depth],{grain:axis,bevel});
  switch(d.part){
    case 'floor':if(record.frame)drawFrameFloor(b,d,ink,record);else if(!drawHouseFloor(b,record.surfaceUse,d.region))drawFloor(b,d,ink);break;
    case 'post':timberColumn(b,d,ink);break;
    case 'beam':drawBeam(b,d,L,ink);if(hasGuestBlinds(record))receptionBlinds(b,L);break;
    case 'roof':if(record.frame)drawFrameRoof(b,d,ink,record,distant);else drawRoof(b,d,ink,record.bay,distant);break;
    case 'wall':drawWall(b,d,L,ink);break;
    case 'fitting':drawPanel(b,d,record,L,ink);break;
    case 'furniture':drawFurniture(b,d,ink);break;
    case 'bed':regionalBed(b,d,ink);drawBedFrame(b,d,surface);break;
    case 'linen': case 'pillow': case 'cover':drawRegionalBedding(b,d,surface);break;
    case 'work':drawCraftExample(b,d,ink);break;
    case 'bath':{
      const installed=equipmentProducts[record.equipment?.tub?.kind],v=installed?defs[installed.parent]:d;
      tub(b,d,ink,record,v);drawBathFurnishings(b,d,record);break;
    }
    case 'kitchen':{
      if(equipmentOn(record,'bench')){
        const component=equipmentProducts[record.equipment?.bench?.kind];
        drawKitchenStations(b,d,palette[component?.region]??ink);
      }
      // Cooking vessels and the cook's precisely aligned mat use the regional kitchen rig.
      for(const x of [-1.5,1.5])for(const z of [-1.47,1.47])box(x,-.032,z,.18,.16,.18,stone,'stone');
      break;
    }
    case 'step':drawSteps(b,d);break;
    case 'rail':drawRail(b,d,L,ink);break;
    case 'basin':drawBasin(b,d);break;
    default:
      if(!drawRoofOrGardenOrnament(b,d))householdOrnament(b,d,ink);
  }
  const geometry=b.finish();
  if(record.frame && ['post','beam','wall','fitting'].includes(d.part))
    geometry.scale(1,record.frame.height/2.5,1);
  if(['bed','linen','pillow','cover'].includes(d.part)){
    const mat=record.bedFit??regionalMattress(d.rank);
    geometry.scale(mat.sx,1,mat.sz);geometry.translate(mat.offset,0,0);
  }
  return geometry;
}
export function regionalGeometry(kind,record={},distant=false,cache=installedGeometry){
  const d=defs[kind],key=[kind,distant,frameGeometryKey(d.part,record),hasGuestBlinds(record),bathLayoutKey(record.bathLayout),record.bedFit?.width,record.bedFit?.offset,record.surfaceUse??'',equipmentKey(record),record.length??3.2,!!record.open,record.bay?Object.values(record.bay).join(','):''].join('/');
  if(!cache.has(key))cache.set(key,productGeometry(d,record,distant));
  return cache.get(key);
}
// A package preview includes the same independently editable pieces as its receipt.
export function planPreview(d,material=homesteadFinish()){
  const group=new T.Group();
  const kitchens=[];
  const layout=packagePlan(d).map((row,id)=>({...row,id,parentId:row.floor}));
  for(const source of layout){
    const row=defs[source.kind].part==='bath'?{...source,bathLayout:regionalBathLayout(defs[source.kind])}:fittedBedRecord(source,layout,defs);
    const mesh=new T.Mesh(regionalGeometry(row.kind,row),material);
    const part=defs[row.kind].part;
    mesh.position.set(row.x,row.lift??(row.floor!==null&&['furniture','bed','linen','pillow','cover','ornament'].includes(part)?.18:0),row.z);
    if(part==='kitchen' && typeof document!=='undefined'){
      const kitchen=createRegionalKitchen(kitchenSite({id:'sample',kind:row.kind,x:0,y:0,z:0,yaw:0,regionId:d.region}));
      mesh.add(kitchen);kitchens.push(kitchen);
    }
    mesh.rotation.y=row.yaw;group.add(mesh);
  }
  group.userData.disposeKitchens=()=>kitchens.forEach(k=>k.userData.dispose());
  return group;
}
