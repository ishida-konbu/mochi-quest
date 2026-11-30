import { GOSHO_BED, GOSHO_BEDSIDE } from './gosho-layout.js';
import { estateFooting, estateFootpath, SAIMOCHI_HOME_ESCORT } from './saimochi-estate-travel.js';
import { cartPosition, measureRoute } from './trade-routes.js';

const {atan2,PI}=Math;
const clamp=t=>Math.max(0,Math.min(1,t));
const ease=t=>clamp(t)**2*(3-2*clamp(t));
const mix=(a,b,t)=>a+(b-a)*t;
const facing=(a,b)=>atan2(b[0]-a[0],b[1]-a[1]);
const bedside=[GOSHO_BEDSIDE.x,GOSHO_BEDSIDE.z];
export const SAIMOCHI_BED_TRANSITION=5.8;
export function saimochiBedroomRoute(start){
  const terrace=estateFootpath(start,0,[81,-864]);
  return measureRoute([...terrace.points,[81,-866.5],[78.4,-868.7],[76.05,-869.65],
    [75.3,-870.88],[75.3,-871.05],[72.5,-871.05],bedside]);
}
export function saimochiBedPose(elapsed){
  const b=GOSHO_BED,p=clamp(elapsed/SAIMOCHI_BED_TRANSITION),settle=ease((p-.12)/.88);
  const pitch=ease((p-.41)/.59),height=ease(p/.48);
  const x=mix(GOSHO_BEDSIDE.x,b.x,settle),z=mix(GOSHO_BEDSIDE.z,b.z,settle);
  return {x,z,y:estateFooting(b.x,b.z)+height*b.top,yaw:b.yaw+PI*(1-ease(p/.34)),pace:0,dip:0,hands:0,
    phase:p===1?'sleep':'bed-transition',recline:pitch,doze:ease((p-.48)/.45),
    seated:ease((p-.12)/.36)*(1-pitch)};
}

const period=105, promenadeSpeed=1.14;
const chats=[[0,1],[2,3],[4,5],[6,7]];
const promenade=[
  {id:2,at:12,points:[[84.18,-863.31],[82.05,-863.30],[82.05,-853.93],[86,-850.55],[91,-850.26]]},
  {id:7,at:43,points:[[71.1,-863.30],[74.4,-863.31],[76.25,-863.44]]},
  {id:1,at:74,points:[[90.55,-863.31],[91.68,-863.39],[92.08,-863.80]]},
].map(({id,...q})=>{
  const route=measureRoute([SAIMOCHI_HOME_ESCORT[id],...q.points]);
  return {id,at:q.at,route,walk:route.length/promenadeSpeed,look:6};
});
function stance([x,z],yaw,phase,pace=0){
  return {x,z,y:estateFooting(x,z),yaw,phase,pace,dip:0,hands:0};
}
function roaming(walk,seconds){
  const {route,walk:out,look}=walk;
  const back=seconds>out+look,sightline=seconds>=out && !back;
  const travel=Math.min(out,back?seconds-out-look:seconds);
  const d=(back?out-travel:travel)*promenadeSpeed;
  const p=cartPosition(route,Math.max(0,Math.min(route.length,d)),1);
  const turn=back?1:sightline?ease((seconds-out)/look):0;
  return stance([p.x,p.z],p.bearing+PI*turn,sightline?'estate-look':'estate-stroll',sightline?0:.83);
}
export function saimochiEstateLeisure(elapsed,remaining){
  const slot=Math.floor(elapsed/period),t=elapsed-slot*period;
  // Finish each outing early enough to be at the veranda for the luggage call.
  const depart=remaining>=period-t;
  const strolling=new Map();
  if(depart)for(const p of promenade){
    const travel=t-p.at;
    if(travel>0 && travel<2*p.walk+p.look)strolling.set(p.id,roaming(p,travel));
  }
  return SAIMOCHI_HOME_ESCORT.map((p,i)=>{
    const walking=strolling.get(i);
    if(walking)return walking;
    const group=chats.find(g=>g.includes(i));
    const friends=group.filter(j=>!strolling.has(j));
    if(friends.length<2)return stance(p,0,'estate-watch');
    const dialogue=elapsed+group[0]*1.5,turn=Math.floor(dialogue/4.1),speaker=friends[turn%friends.length];
    const other=speaker===i?friends[(turn+1)%friends.length]:speaker;
    const active=(Math.floor(elapsed/21)+group[0])%5!==4;
    if(!active)return stance(p,0,'estate-watch');
    const q=stance(p,facing(p,SAIMOCHI_HOME_ESCORT[other]),'estate-talk');
    const beat=dialogue%4.1,fade=ease(beat/.6)*(1-ease((beat-3.4)/.7));
    return {...q,speaking:speaker===i?fade:0,listening:speaker===i?0:fade};
  });
}
