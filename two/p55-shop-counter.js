import {shopCurtain} from './p55-working-entrances.js';
// The shop-front floor owns its counter and its cash box as one installed
// piece. A through-passage and the merchant's private furniture stay clear.
export const counter={x:.44,z:.96,width:1.14,depth:.49,top:.83};
export const hasShopCounter=(region,use)=>use==='shop'&&(region==='market'||region==='sakai'||region==='kyo');
export const isShopFloor=s=>s?.surfaceUse==='shop'&&s.planEdition===4&&/^p5\.(market|sakai|kyo)\.r[1-5]\.floor$/.test(s.kind);
export function shopPosition(s){
  const c=Math.cos(s.yaw),n=Math.sin(s.yaw);
  return {...s,x:s.x+counter.x*c+counter.z*n,z:s.z-counter.x*n+counter.z*c};
}
export function drawShopCounter(b,region){
  shopCurtain(b,counter,region);
  const {x,z,width:w,depth:d,top:h}=counter;
  const box=(u,y,v,width,height,depth,tone,grain='x')=>b.box('planedWood',tone,[x+u,y,z+v],[width,height,depth],{grain,bevel:.005});
  for(const u of [-.47,.47])for(const v of [-.176,.176])box(u,(h+.18)/2,v,.064,h-.18,.069,'#876647','y');
  for(const v of [-.18,.18])box(0,h-.106,v,1.00,.13,.044,'#967859');
  for(const u of [-.47,.47])box(u,.28,0,.048,.051,.38,'#8e7051','z');
  for(let j=0;j<3;j++)box(0,h-.026,(j-1)*d/3,w,.052,d/3-.002,j%2?'#b89773':'#b29975');
  // Two small lips form a groove for the bottom edge of the price tablet.
  for(const dz of [.193,.213])box(0,h+.007,dz,1.03,.014,.012,'#8f7151');
  // Sliding cash drawer is recessed into the shopkeeper's side.
  box(-.17,h-.138,-.205,.47,.105,.028,'#795e49');
  b.box('forgedIron','#63594d',[x-.17,h-.136,z-.224],[.086,.012,.018],{bevel:.004});
}
