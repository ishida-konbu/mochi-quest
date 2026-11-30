// The raised court shares a survey with the approach, scenery and contacts.
// Local +Z points out through the entrance toward the river crossing.
export const ISE_SHRINE = {x:533, z:637, yaw:-Math.PI/3};
const c=Math.cos(ISE_SHRINE.yaw), s=Math.sin(ISE_SHRINE.yaw);
export function iseShrinePoint(u,v) {
  return {x:ISE_SHRINE.x+u*c+v*s,z:ISE_SHRINE.z-u*s+v*c};
}

export const ISE_ARRIVAL = iseShrinePoint(0,25);
export const ISE_COURT = {z:-2,width:35,depth:27,top:.9,bottom:-.7};
export const ISE_STEPS = Array.from({length:5},(_,i)=>({
  z:13.66-i*.48,width:6.4,depth:.48,top:.18*(i+1),
}));
export const ISE_TORII = [
  {z:18.2,opening:6,height:5.65,radius:.24,base:0},
  {z:10.94,opening:5.8,height:4.65,radius:.19,base:ISE_COURT.top},
];
export function iseGateBase(gate,u,groundAt,origin) {
  if (gate.base) return gate.base;
  const {x,z}=iseShrinePoint(u,gate.z);
  return groundAt(x,z)-origin;
}
export const ISE_HALLS = [
  {x:0,z:-4.4,width:11.4,depth:5.35,y:ISE_COURT.top,floor:1.65,
    eave:5.02,peak:7.52,roofWidth:14.8,roofDepth:8.4,ridgeLogs:10},
  ...[-10.1,10.1].map(x=>({x,z:-9.8,width:3.5,depth:2.85,y:ISE_COURT.top,floor:.92,
    eave:2.94,peak:4.11,roofWidth:4.75,roofDepth:4.32,ridgeLogs:3})),
];

export function iseHallSteps(hall) {
  const count=Math.ceil(hall.floor/.26);
  return Array.from({length:count},(_,i)=>({
    x:hall.x,z:hall.z+hall.depth*.5+.77+(count-i-.5)*.37,
    width:hall.width*.36,depth:.37,top:hall.floor*(i+1)/count,
  }));
}

function fence(rx, back, front, gate, height, slatted) {
  const depth=front-back, z=(front+back)/2;
  const frontBoards=gate ? [-1,1].map(side=>({x:side*(rx+gate/2)/2,length:rx-gate/2}))
    : [{x:0,length:2*rx}];
  return [
    {x:0,z:back,length:2*rx,turn:0,height,slatted},
    ...[-1,1].map(side=>({x:side*rx,z,length:depth,turn:Math.PI/2,height,slatted})),
    ...frontBoards.map(boards=>({...boards,z:front,turn:0,height,slatted})),
  ];
}
export const ISE_FENCES = [
  // The inner torii stands over the uninterrupted boards across the stair.
  ...fence(17.05,-14.98,ISE_TORII[1].z,0,1.62,false),
  ...fence(12.85,-13.55,5.92,4.85,1.36,true),
];

export function iseShrineSolids(put,groundAt) {
  const origin=groundAt(ISE_SHRINE.x,ISE_SHRINE.z);
  function local(u,v,w,d,top,kind,support,bottom,turn=0,rise=0) {
    const {x,z}=iseShrinePoint(u,v);
    return put(x,z,w/2,d/2,ISE_SHRINE.yaw+turn,origin+top,kind,support,rise,origin+bottom);
  }
  local(0,ISE_COURT.z,ISE_COURT.width,ISE_COURT.depth,
    ISE_COURT.top,'floor',true,ISE_COURT.bottom);
  for (const q of ISE_STEPS) local(0,q.z,q.width,q.depth,q.top,'floor',true,-.35);
  for (const side of [-1,1]) local(side*3.35,12.79,.36,2.53,.865,'wall',false,-.035);
  for (const q of ISE_TORII) {
    for (const side of [-1,1]){
      const u=side*(q.opening/2+q.radius);
      const delta=iseGateBase(q,u,groundAt,origin);
      local(u,q.z,2*q.radius,2*q.radius,delta+q.height,'oval',false,delta-.55);
    }
    const y=iseGateBase(q,0,groundAt,origin);
    local(0,q.z,q.opening+1.78,.28,y+.755*q.height-.095,'ceiling',false,0);
    local(0,q.z,q.opening+2.4,.55,y+q.height-.39,'ceiling',false,0);
  }
  for (const q of ISE_FENCES) local(q.x,q.z,q.length,.35,ISE_COURT.top+q.height+.043,
    'wall',false,ISE_COURT.top,q.turn);

  for (const hall of ISE_HALLS) {
    const {x,z,width,depth,y,floor,eave,peak,roofWidth,roofDepth}=hall;
    local(x,z,width+1,depth+1.54,y+floor,'slab',true,y+floor-.23);
    local(x,z,width,depth,y+eave,'wall',false,y+floor);
    for (const side of [-1,1]) for (const u of [-width*.43,0,width*.43])
      local(x+u,z+side*depth*.4,.4,.4,y+floor,'oval',false,y);
    const steps=iseHallSteps(hall);
    for (const step of steps)
      local(step.x,step.z,step.width,step.depth,y+step.top,'floor',true,y);
    const verandaWidth=width+1, verandaDepth=depth+1.54;
    for (const side of [-1,1]) {
      local(x+side*verandaWidth/2,z,.14,verandaDepth,y+floor+.62,'wall',false,y+floor+.15);
      const span=(verandaWidth-steps[0].width)/2;
      local(x+side*(verandaWidth-span)/2,z+verandaDepth/2,span,.14,
        y+floor+.62,'wall',false,y+floor+.15);
      const roof=local(x,z+side*roofDepth/4,roofWidth,roofDepth/2,y+eave+.16,
        'roof',true,y+eave-.24,side===1?0:Math.PI,peak-eave);
      roof.form='leanTo';
      roof.thickness=.34;
    }
  }
}
