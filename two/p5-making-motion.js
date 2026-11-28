// Finishing passes at the near edge of the workbench. The left pad holds the
// work against the table while the right pad moves the working end or tool.
import {craftExample} from './p5-making-objects.js';

const operations={
  stitch:['blanket','bag','mat','curtain','screen'],
  twist:['cord','knot','net'],
  weave:['basket','vaseBasket','steamer','weave','blind','charcoal','bale','thatch'],
  press:['paper','lattice','lantern','plaster'],
  shape:['dish','glaze','tile','finial','teaware'],
  polish:['shell','shellboard','shellbox','stone','plinth','fluted','drain'],
  brush:['tag','inlay','wave'],
};
const labels={stitch:'端を押さえて返し縫いする',twist:'二筋を撚り合わせて締める',weave:'横材を交互に通す',
  press:'表を押さえ、縁までなで付ける',shape:'縁にへらを当ててならす',polish:'砥石で縁を磨く',brush:'刷毛で表を塗り上げる',
  fit:'部材を合わせ、楔を押し込む'};
export function handFinishing(d){
  let op;
  if(d.part==='work'){
    const {form}=craftExample(d.region,d.rank);
    op=Object.keys(operations).find(k=>operations[k].includes(form))??'fit';
  }else if(['linen','pillow','cover'].includes(d.part))op=/藁|むしろ|畳|御簾/.test(d.name)&&d.part!=='pillow'?'weave':'stitch';
  else if(d.part==='fitting'&&/障子|襖|紙/.test(d.name))op='press';
  else if(d.part==='fitting'&&/御簾|簾/.test(d.name))op='weave';
  else if(d.part==='ornament'&&/鴟尾|丸瓦/.test(d.name))op='shape';
  if(!op)return null;
  return {tool:'plane',operation:op,kind:d.id,label:d.name+'の'+labels[op],duration:5.0};
}
const clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x);};
export const workEdge={left:.257,right:.582,z:.692};
export function finishStroke(op,q,height){
  const phase=clamp((q-.18)/.64),wave=phase*Math.PI*6;
  const swing=Math.sin(wave),lift=(1-Math.cos(wave))*.5,step=phase*.11;
  const {left,right,z}=workEdge;
  let moving=[right,height,z],brace=[left,height,z-.018],roll=0,angle=0;
  switch(op){
    case 'stitch':
      moving=[right+.014*swing,height+.105*lift,z-.05+step];roll=.45*swing;angle=.56*swing;break;
    case 'twist':
      moving=[right-.086*lift,height+.047*lift,z+.048*swing];brace=[left+.078*lift,height+.020*(1-lift),z-.044*swing];roll=.18*swing;break;
    case 'weave':
      moving=[right-.155*lift,height+.029*(1-lift),z-.057+step];brace=[left,height+.018*lift,z-.05+step];roll=.35*swing;break;
    case 'shape':
      moving=[right-.061*lift,height+.030*lift,z+.067*swing];roll=.52*swing;angle=.16+.42*swing;break;
    case 'press':case 'brush':
      moving=[right-.156*lift,height+.032*Math.max(0,-swing),z-.033+step*.5];roll=.22*swing;angle=.14*swing;break;
    case 'polish':
      moving=[right-.067*lift,height+.007*lift,z+.068*swing];roll=.26*swing;angle=.18*swing;break;
    default:
      moving=[right-.082*lift,height+.052*(1-lift),z-.017];brace=[left,height,z];roll=.33*lift;
  }
  const grasp=ease((q-.015)/.14)*(1-ease((q-.85)/.14));
  const pressure=.35+.47*lift;
  return {grasp,phase,lift,angle,holds:[moving,brace],position:moving,rotation:[angle,0,-roll*.22],
    palms:[{normal:[0,1,0],wristRoll:Math.max(-.19,Math.min(.19,roll)),curl:[.1*lift,0,.3*lift],pressure},
      {normal:[0,1,0],wristRoll:-roll*.23,curl:[0,0,.13*lift],pressure:.55}],
    weightShift:[-.024*lift,.042*lift],effort:lift*.54};
}
