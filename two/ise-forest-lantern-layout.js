const {cos,sin,abs,min,max}=Math;

// Surveyed on the travelled centreline at the last turn into the cedar grove.
export const ISE_LANTERN_ENTRANCE={x:339.378662109375,z:581.8284912109375,yaw:.651};
const offset=3.94;
export const ISE_LANTERN_MASONRY={rx:1.43,rz:1.48,top:1.53};
export const ISE_LANTERN_PLINTH={rx:1.02,rz:1.04,bottom:1.53,top:2.43};
export const ISE_LANTERN_POST={rx:.54,rz:.49,bottom:2.43,top:5.11};
export const ISE_LANTERN_CHAMBER={rx:.73,rz:.68,bottom:5.11,top:6.32};
export const ISE_LANTERN_ROOF={rx:1.07,rz:1.02,bottom:6.32,top:7.06};
export const ISE_LANTERN_FINIAL={rx:.28,rz:.28,bottom:7.06,top:7.53};

export function iseLanternPoint(q,u,v){
  const c=cos(q.yaw),s=sin(q.yaw);
  return [q.x+u*c+v*s,q.z-u*s+v*c];
}

export const ISE_FOREST_LANTERNS=[-1,1].map(side=>{
  const [x,z]=iseLanternPoint(ISE_LANTERN_ENTRANCE,side*offset,0);
  return {x,z,yaw:ISE_LANTERN_ENTRANCE.yaw,side};
});

// The courses are level, while the buried footing follows the verge.
export function iseLanternFoundation(q,groundAt){
  const {rx,rz}=ISE_LANTERN_MASONRY;
  const samples=[groundAt(q.x,q.z)];
  for(const u of [-rx,0,rx])for(const v of [-rz,0,rz])
    samples.push(groundAt(...iseLanternPoint(q,u,v)));
  return {grade:max(...samples),foot:min(...samples)-.23};
}

export function nearIseLanternFooting(x,z,pad=0){
  const {rx,rz}=ISE_LANTERN_MASONRY;
  return ISE_FOREST_LANTERNS.some(q=>{
    const dx=x-q.x,dz=z-q.z,c=cos(q.yaw),s=sin(q.yaw);
    return abs(dx*c-dz*s)<rx+pad && abs(dx*s+dz*c)<rz+pad;
  });
}

export function iseForestLanternSolids(put,groundAt){
  const courses=[ISE_LANTERN_MASONRY,ISE_LANTERN_PLINTH,ISE_LANTERN_POST,
    ISE_LANTERN_CHAMBER,ISE_LANTERN_ROOF,ISE_LANTERN_FINIAL];
  for(const q of ISE_FOREST_LANTERNS){
    const {grade,foot}=iseLanternFoundation(q,groundAt);
    for(const {rx,rz,bottom,top} of courses)
      put(q.x,q.z,rx,rz,q.yaw,grade+top,'wall',false,0,bottom===undefined?foot:grade+bottom);
  }
}
