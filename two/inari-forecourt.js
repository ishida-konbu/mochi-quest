// The road enters the open ground from the east, then turns towards the first
// torii at (405,-434). The market and the wedding porters occupy its south edge.
const yards=[
  {x:415,z:-424,rx:11,rz:6.4,yaw:.65},
  {x:428,z:-411,rx:16,rz:8.3,yaw:.24},
  {x:417,z:-405,rx:9.4,rz:6.6,yaw:.16},
];
export function inInariForecourt(x,z){
  if(x<402 || x>445 || z< -433 || z> -397)return false;
  return yards.some(yard=>{
    const dx=x-yard.x,dz=z-yard.z,c=Math.cos(yard.yaw),s=Math.sin(yard.yaw);
    return ((dx*c+dz*s)/yard.rx)**2+((dz*c-dx*s)/yard.rz)**2<1;
  });
}
// Apply the same surveyed ellipses to the terrain pigment and the planting
// plan. The irregular feather at their edges blends into undisturbed grass.
export const forecourtPigment=yards.map(({x,z,rx,rz,yaw})=>{
  const c=Math.cos(yaw).toFixed(6),s=Math.sin(yaw).toFixed(6);
  return `{vec2 p=field-vec2(${x.toFixed(1)},${z.toFixed(1)});
    float radius=length(vec2(dot(p,vec2(${c},${s}))/${rx.toFixed(1)},dot(p,vec2(-${s},${c}))/${rz.toFixed(1)}));
    wear=max(wear,1.-smoothstep(.88,1.08,radius+.095*(wash-.5)));}`;
}).join('\n');
