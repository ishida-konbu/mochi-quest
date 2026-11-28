// Height above the bay's ground datum. The same section is sampled by the
// roof mesh, the travelling body's footprint and the camera.
export function marketRoofHeight(style,region,halfWidth,halfDepth,x,z) {
  const t=Math.min(1,Math.abs(z)/halfDepth);
  if(style==='awning'){
    const v=Math.min(1,Math.max(0,(z+halfDepth)/(2*halfDepth)));
    return 2.98-.52*v-.044*Math.sin(Math.PI*v);
  }
  const hip=Math.max(0,Math.min(1,(Math.abs(x)/halfWidth-.53)/.47));
  const upturn=region==='ryugu'?.10*hip**3*t*t:0;
  return 2.50+.88*(1-Math.max(hip,t))**1.27+upturn;
}
