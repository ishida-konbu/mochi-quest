import { ISE_BRIDGE } from './ise-landscape.js';

// The gate stands on the landward end of the western bridge approach.
export const ISE_BRIDGE_TORII = {
  x:ISE_BRIDGE.x-ISE_BRIDGE.length/2-7,z:ISE_BRIDGE.z,yaw:Math.PI/2,
  opening:6.6,height:7.9,radius:.31,
};

export function iseBridgeToriiPoint(u) {
  return {x:ISE_BRIDGE_TORII.x,z:ISE_BRIDGE_TORII.z-u};
}

export function iseBridgeToriiSolids(put,groundAt) {
  const {x,z,yaw,opening,height,radius}=ISE_BRIDGE_TORII, base=groundAt(x,z);
  for(const side of [-1,1]){
    const q=iseBridgeToriiPoint(side*(opening/2+radius));
    put(q.x,q.z,radius,radius,yaw,base+height,'oval',false,0,groundAt(q.x,q.z)-.62);
  }
  put(x,z,(opening+1.78)*.5,.14,yaw,base+.755*height-.095,'ceiling',false);
  put(x,z,(opening+2.43)*.5,.29,yaw,base+height-.465,'ceiling',false);
}
