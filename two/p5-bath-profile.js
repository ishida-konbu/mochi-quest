// Installation-local metres. All model, water, foothold and collision stations
// are derived from the two actual polygonal faces of a stave.
import {shellWaterScale} from './private-bath-shell.js';
import {bathOutline} from './private-bath-layout.js';
export function bathDimensions(def,record){
  const layout=record?.bathLayout;
  const rx=layout?layout.width/4:Math.min(def.width*.45,1.35+def.rank*.12),rz=layout?layout.depth/4:Math.min(def.depth*.455,1.23+def.rank*.13);
  const x=-Math.min(def.width*.065,.09),z=def.rank===1?.016:-Math.min(def.depth*.019,.16);
  const lip=.70,seat=.237,waterY=.63,sides=def.rank<3?28:36;
  const front=z+rz;
  const outer=front+1.00;
  const steps=[
    {z:front+.92,depth:.44,width:1.18,top:.19},
    {z:front+.60,depth:.35,width:1.00,top:.38},
    {z:front+.31,depth:.34,width:.94,top:.52},
  ];
  const innerSteps=[{z:front+.075,depth:.20,width:.92,top:.69},{z:front-.16,depth:.35,width:.88,top:.53},{z:front-.46,depth:.36,width:.84,top:.39}];
  const outline=bathOutline(rx,rz,layout,sides);
  const inletX=rx*(layout ? .53 : .81);
  let inletZ=-rz*.64;
  if(layout){
    const rear=[];
    outline.forEach(([ax,az],i)=>{
      const [cx,cz]=outline[(i+1)%outline.length];
      if((ax>inletX)!==(cx>inletX))rear.push(az+(cz-az)*(inletX-ax)/(cx-ax));
    });
    inletZ=Math.min(...rear)-.055;
  }
  return {x,z,rx,rz,lip,seat,waterY,sides,steps,innerSteps,layout,outline,inletX,inletZ,screenZ:-def.depth/2+.056,
    rail:{x:x-.73,z0:front-.42,z1:outer-.04,y:1.02},innerFoot:.925,innerLip:.967,outerFoot:.957,
    bottom:.105,waterScale:layout?shellWaterScale(layout.material):.956,front};
}

// The removable tub includes its full entry flight. Small packages extend
// their front landing into the outside aisle, so survey that strip too.
export function bathApron(def){
  if(def?.part!=='bath')return null;
  const b=bathDimensions(def),edge=def.depth/2;
  const outer=b.steps[0].z+b.steps[0].depth*.5+.36;
  return outer>edge ? {x:b.x-.08,z:(edge+outer)/2,w:1.56,d:outer-edge,outer}:null;
}

const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),smooth=x=>{x=clamp(x);return x*x*(3-2*x);};
const mix=(a,b,t)=>a+(b-a)*t;
function plantTrail(track,t){
  if(t<=track[0][0])return track[0].slice(1,4);
  for(let i=1;i<track.length;i++){
    const [when,...to]=track[i], [last,...from]=track[i-1];
    if(t>when)continue;
    const q=clamp((t-last)/(when-last)),e=smooth(q),arch=to[3]??0;
    return [mix(from[0],to[0],e),mix(from[1],to[1],e)+arch*Math.sin(Math.PI*q),mix(from[2],to[2],e)];
  }
  return track.at(-1).slice(1,4);
}
// Time reversal follows the identical contact marks, including a cancellation
// halfway through a weight transfer. Each leg has its own stance interval.
export function privateSteps(p,b,t){
  const co=Math.cos(b.heading),si=Math.sin(b.heading),dx=p.x-b.x,dz=p.z-b.z;
  const u=dx*co-dz*si,v=dx*si+dz*co,g=p.buffs?.full>0?1.28:1;
  const feet=[-1,1].map((side,i)=>{
    const x=side*.29*g,entry=[u+x,p.y,v+.02],seat=[x,b.seatY,.11*g],low=[x,b.stepY[0],b.stepZ[0]],middle=[x,b.stepY[1],b.stepZ[1]],upper=[x,b.stepY[2],b.stepZ[2]];
    const rest=(when,at,arch=0)=>[when,...at,arch];
    const trail=i===0?
      [rest(0,entry),rest(.018,entry),rest(.16,low,.14),rest(.25,low),rest(.34,upper,.095),rest(.42,upper),
       rest(.61,[x,b.lipY+.091,b.lipRadius*.40],.21),rest(.675,[x,b.lipY+.091,b.lipRadius*.40]),rest(.845,seat,.054),rest(1,seat)]:
      [rest(0,entry),rest(.11,entry),rest(.27,middle,.13),rest(.355,middle),rest(.47,[x,b.lipY+.095,b.lipRadius+.085],.14),
       rest(.545,[x,b.lipY+.095,b.lipRadius+.085]),rest(.72,[x,b.lipY+.076,b.lipRadius*.27],.13),rest(.965,seat,.053),rest(1,seat)];
    const [sx,sy,sz]=plantTrail(trail,t);return {x:b.x+co*sx+si*sz,y:sy,z:b.z-si*sx+co*sz};
  });
  const weight=smooth(t/.060)*(1-smooth((t-.90)/.10));
  const rock=.045*(Math.sin(t*Math.PI*5)*weight);
  const path=[ [0,u,p.y,v],[.10,u*.85,mix(p.y,b.stepY[0],.77),mix(v,b.stepZ[0],.12)],
    [.19,u*.50,b.stepY[1]+.30,b.lipRadius+1.00],[.29,u*.23,b.lipY+.14,b.lipRadius+.73],
    [.40,u*.04,b.lipY+.20,b.lipRadius+.50],[.49,0,b.lipY+.17,b.lipRadius+.19],
    [.62,0,b.lipY+.15,b.lipRadius*.49],[.735,0,b.lipY+.13,.068],
    [.77,0,b.lipY+.087,0],[.91,0,b.seatY+.068,0],[1,0,b.seatY,0] ];
  const [sx,y,sz]=plantTrail(path,t);
  return {feet,rail:b.rail,heading:b.heading,weight,rock,travel:t,x:b.x+co*sx+si*sz,y,z:b.z-si*sx+co*sz};
}

export function privateBathCameraLift(pose,pitch){
  const raised=Math.max(0,pitch);
  return .12*(pose?.recline || 0)*(pose?.settle || 0)*Math.max(0,1-raised/1.35);
}
