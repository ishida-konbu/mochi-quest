import { TREE_FAMILIES,TREE_FORMS_PER_FAMILY } from './forest-forms.js';

// At the east lawn and the turning points of the circuit, keep gaps between
// groves so the next view opens onto water, a bridge or the south veranda.
const specimens=[
  ['zelkova',2,120.4,-835.7,8.8,1.82],['oak',1,124,-824.6,6.3,-1.55],
  ['maple',0,119.8,-817.9,6.2,.84],['willow',0,101.8,-825.2,6.1,-1.12],
  ['zelkova',2,105.3,-815.4,8.2,.4],['oak',1,93.6,-815.1,6.2,2.71],
  ['maple',0,68.7,-814.6,6.1,-.71],['cypress',0,59.8,-815.6,7.9,.44],
  ['willow',0,60.7,-823.1,5.1,.58],['oak',1,49.2,-817.9,6.2,-.47],
  ['zelkova',2,43.1,-839.2,9.6,2.47],['maple',0,47.1,-843.6,6.1,-.36],
  ['oak',1,43.0,-852.2,6.0,.69],['maple',0,55.8,-850.1,5.1,1.92],
  ['cypress',0,39.7,-868.9,9.3,-2.10],['zelkova',2,43.6,-875,8.8,.64],
  ['oak',1,55.2,-875.5,6.4,-.37],['cypress',0,60.4,-878.4,8.2,1.55],
  ['maple',0,64.2,-854.9,5.4,.78],['maple',1,100.6,-843.4,5.1,1.32],
  ['zelkova',2,120.8,-875.2,8.8,-.36],['oak',1,122.3,-868.7,6.6,1.29],
];
export const GOSHO_GARDEN_TREES=specimens.map(([kind,habit,x,z,h,yaw])=>({
  kind,form:TREE_FAMILIES.findIndex(([name])=>name===kind)*TREE_FORMS_PER_FAMILY+habit,x,z,h,yaw,
}));

// The outward leg follows the slope up to a mossy bank below the waterfall.
// The return comes around a maple stand to rejoin the pond's north shore.
export const GOSHO_FALLS_WALK={w:1.36,points:[
  [57,-842],[53.2,-844],[49,-847.8],[48.7,-851.0],[49.85,-853.8],
  [50.9,-857.0],[53.4,-856.6],[55.6,-853.9],[59.4,-851.5],[63,-846],
]};
