// Floor construction in a working bay. All finished walking surfaces meet the
// existing 18 cm datum, including the tops of the open drainage grates.
import {hasShopCounter,drawShopCounter} from './p55-shop-counter.js';
import {drawGrainDelivery} from './p55-working-entrances.js';
const wood=['#997d5f','#a48a69','#ad9474','#a08464'];
function joists(b){
  for(const z of [-1.20,0,1.20])b.box('planedWood','#785e48',[0,.050,z],[3.16,.10,.15],{grain:'x',bevel:.005});
  for(const x of [-1.51,1.51])b.box('planedWood','#846b50',[x,.095,0],[.12,.084,2.80],{grain:'z',bevel:.004});
}
function planks(b,x0,x1,z0,z1,count,alongZ,material,tints,gap=.004){
  const pitch=(alongZ?(x1-x0):(z1-z0))/count;
  for(let i=0;i<count;i++){
    const x=alongZ?x0+(i+.5)*pitch:(x0+x1)/2,z=alongZ?(z0+z1)/2:z0+(i+.5)*pitch;
    b.box(material,tints[i%tints.length],[x,.147,z],[alongZ?pitch-gap:x1-x0,.066,alongZ?z1-z0:pitch-gap],{grain:alongZ?'z':'x',bevel:.004,seed:i});
  }
}
function beatenEarth(b,x0,x1){
  const base='#a49372',rows=8,cols=Math.ceil((x1-x0)*3.5);
  b.box('quarryStone','#93836a',[(x0+x1)/2,.071,0],[x1-x0,.138,2.798],{bevel:.009});
  // Hand-rammed aggregate, with two polished tracks from repeated loads.
  // A continuous triangular surface avoids seams between stamps.
  function corner(i,j){
    const nx=i/cols,nz=j/rows;
    const x=x0+nx*(x1-x0),z=(nz-.5)*2.8;
    const noise=Math.sin(i*4.96+j*13.77)*Math.cos(j*1.29+i);
    const worn=Math.exp(-((nx-.27)**2)/.012)+Math.exp(-((nx-.72)**2)/.012);
    return [x,.177+.0024*noise-.002*worn,z];
  }
  const tints=['#b19e7c','#b4a080','#b5a180','#b19d7b','#b3a080'];
  for(let j=0;j<rows;j++)for(let i=0;i<cols;i++){
    const a=corner(i,j),c=corner(i+1,j),d=corner(i+1,j+1),e=corner(i,j+1);
    for(const tri of [[a,e,d],[a,d,c]])b.face('limeWall',tints[(i+2*j)%5],tri,{uvs:tri.map(p=>[p[0]*1.7,p[2]*1.7])});
  }
  for(const x of [x0,x1])b.face('limeWall',base,[[x,.14,-1.4],[x,.177,-1.4],[x,.177,1.4],[x,.14,1.4]]);
  for(const z of [-1.4,1.4])b.face('limeWall',base,[[x0,.14,z],[x1,.14,z],[x1,.177,z],[x0,.177,z]]);
}
function netLoftFloor(b){
  // Wet gear is landed on the boards. Water escapes through a flush grate
  // into a shallow stone channel laid from the workbench towards the yard.
  const l=-.56,r=-.24;
  for(const [a,c,n] of [[-1.6,l,6],[r,1.6,10]])planks(b,a,c,-1.4,1.4,n,true,'dampWood',['#958675','#aa9b81','#a3947a']);
  b.box('dampStone','#676c60',[(l+r)/2,.061,0],[r-l,.076,2.8],{grain:'z',bevel:.009});
  for(const x of [l+.020,r-.020])b.box('quarryStone','#8c8c79',[x,.136,0],[.04,.085,2.8],{grain:'z',bevel:.004});
  for(let i=0;i<24;i++)b.box('planedWood',i%3?'#9d8e71':'#a99b80',[(l+r)/2,.154,-1.4+(i+.5)*2.8/24],[r-l-.006,.052,.083],{grain:'x',bevel:.007});
}
function mats(b){
  // A perimeter of polished boards accepts a guest without crossing the
  // woven sitting surface; the binding follows the long edges of each mat.
  planks(b,-1.6,1.6,-1.4,-1.13,2,false,'planedWood',wood);
  planks(b,-1.6,1.6,1.13,1.4,2,false,'planedWood',wood);
  const panels=[[-1.2,0,.8,2.26],[1.2,0,.8,2.26],[0,-.565,1.6,1.13],[0,.565,1.6,1.13]];
  for(const [x,z,w,h] of panels){
    const longZ=h>w;
    b.box('rush','#bdaf80',[x,.144,z],[w-.004,.072,h-.004],{grain:longZ?'x':'z',bevel:.004});
    for(const side of [-1,1]){
      const cx=longZ?x+side*(w/2-.021):x,cz=longZ?z:z+side*(h/2-.021);
      b.box('silk','#6f785e',[cx,.177,cz],[longZ?.040:w-.004,.006,longZ?h-.004:.040],{grain:longZ?'z':'x',bevel:.001});
    }
  }
}
export function drawHouseFloor(b,use,region){
  if(!['earth','shop','passage','wash','reception','veranda','work'].includes(use))return false;
  if(use==='earth'){
    beatenEarth(b,-1.6,1.6);
    if(region==='terraces')drawGrainDelivery(b);
    return true;
  }
  joists(b);
  if(use==='shop'||use==='passage'){
    if(hasShopCounter(region,use))drawShopCounter(b,region);
    beatenEarth(b,-1.6,-.51);
    b.box('cutTimber','#7d624a',[-.47,.126,0],[.08,.108,2.8],{grain:'z',bevel:.005});
    planks(b,-.43,1.6,-1.4,1.4,12,false,'planedWood',wood);
  }else if(use==='wash')netLoftFloor(b);
  else if(use==='reception')mats(b);
  else if(use==='veranda'){
    planks(b,-1.6,1.6,-1.386,1.386,24,true,'planedWood',['#b19a77','#b6a07c','#ad9775'],.015);
    for(const s of [-1,1])b.box('planedWood','#96805f',[0,.12,s*1.39],[3.2,.105,.02],{grain:'x',bevel:.003});
  }else planks(b,-1.6,1.6,-1.4,1.4,11,false,'planedWood',wood);
  return true;
}
