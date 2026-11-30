// Move the old survey as a rigid body beyond the neck. Farther north, taper
// the same displacement into the track at the edge of the susuki fields.
export const OLD_TODAIJI = {x:430,z:850};
export const TODAIJI = {x:128,z:970};
const turn=Math.PI/12, c=Math.cos(turn), s=Math.sin(turn);
const tx=TODAIJI.x-c*OLD_TODAIJI.x+s*OLD_TODAIJI.z;
const tz=TODAIJI.z-s*OLD_TODAIJI.x-c*OLD_TODAIJI.z;
const neck=345, cape=780, span=cape-neck;
function weight(z) {
  const t=Math.max(0,Math.min(1,(z-neck)/span));
  return t*t*(3-2*t);
}
export function todaijiPoint(x,z) {
  const w=weight(z);
  return [x+w*((c-1)*x-s*z+tx),z+w*(s*x+(c-1)*z+tz)];
}
export function todaijiYaw(yaw,x,z) {
  const w=weight(z);
  return yaw-Math.atan2(w*s,1+w*(c-1));
}
export function todaijiPose(x,z,yaw) {
  return [...todaijiPoint(x,z),todaijiYaw(yaw,x,z)];
}
// Invert the same transform for each terrain sample. The neck has a
// monotone longitudinal coordinate once its output X is fixed.
export function originalTodaijiPoint(x,z) {
  if(z<=neck || z>=1250 || x<=-420 || x>=850)return [x,z];
  const rigidZ=-(x-tx)*s+(z-tz)*c;
  if(rigidZ>=cape)return [(x-tx)*c+(z-tz)*s,rigidZ];
  let v=Math.max(neck,Math.min(cape,rigidZ));
  for(let i=0;i<7;i++){
    const w=weight(v),a=1+w*(c-1),b=w*s;
    const u=(x+b*v-w*tx)/a;
    const error=b*u+a*v+w*tz-z;
    if(Math.abs(error)<1e-8)return [u,v];
    const t=Math.max(0,Math.min(1,(v-neck)/span)),dw=6*t*(1-t)/span;
    const db=s*dw,da=(c-1)*dw;
    const du=(db*v+b-dw*tx-da*u)/a;
    v-=error/(db*u+b*du+da*v+a+dw*tz);
  }
  const w=weight(v);
  return [(x+w*(s*v-tx))/(1+w*(c-1)),v];
}
export function inOldTodaijiSurvey(x,z) {
  return x> -170 && x<680 && z>neck && z<1090;
}
