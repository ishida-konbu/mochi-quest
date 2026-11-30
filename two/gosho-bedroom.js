import { GOSHO_BED } from './gosho-layout.js';
import { homesteadFinish } from './homestead-pigment.js';
import { hokoraCarpentry } from './kaede-hokora-mesh.js';
import { regionalGeometry } from './p5-build-art.js';

function fitTextile(kind,width,depth,bottom,top){
  const geometry=regionalGeometry('p5.kyo.r5.'+kind).clone();
  geometry.computeBoundingBox();
  const {min,max}=geometry.boundingBox;
  const w=max.x-min.x,h=max.y-min.y,d=max.z-min.z;
  geometry.translate(-(min.x+max.x)/2,-min.y,-(min.z+max.z)/2);
  geometry.scale(width/w,(top-bottom)/h,depth/d);
  geometry.translate(0,bottom,0);
  return geometry;
}

function sleepingPlatform(){
  const {width:w,depth:d}=GOSHO_BED,b=hokoraCarpentry();
  const finish='#614739',edge='#927354',brass='#b99968';
  b.box('planedWood',finish,[0,.144,0],[w,.094,d],{bevel:.019,grain:'z'});
  b.box('planedWood',edge,[0,.191,0],[w-.034,.018,d-.033],{bevel:.006,grain:'z'});
  for(const x of [-w/2+.135,w/2-.135])for(const z of [-d/2+.12,d/2-.12]){
    b.box('planedWood',finish,[x,.065,z],[.13,.13,.14],{bevel:.012,grain:'y'});
    b.box('metal',brass,[x,.029,z],[.136,.024,.147],{bevel:.006});
  }
  // Two portable tatami mats sit below the bedding in the board-floored bay.
  for(const side of [-1,1]){
    const x=side*.73;
    b.box('rush','#b5a47b',[x,.027,-.08],[1.44,.054,3.46],{bevel:.009,grain:'z',seed:side+3});
    for(const edgeX of [-.69,.69])
      b.box('silk','#6e725b',[x+edgeX,.052,-.08],[.041,.018,3.43],{bevel:.004,grain:'z'});
  }
  return b.finish();
}

export function dressGoshoBed(p,deck){
  const b=GOSHO_BED,material=homesteadFinish();
  p.shapes.goshoBedPlatform=sleepingPlatform();
  p.shapes.goshoBedLinen=fitTextile('linen',b.width-.10,b.depth-.10,.19,b.top);
  p.shapes.goshoBedPillow=fitTextile('pillow',1.26,.42,b.top-.018,.399);
  p.shapes.goshoBedCover=fitTextile('cover',1.66,.45,b.top-.027,.344);
  const place=(shape,z,tint)=>p.part(shape,b.x,deck,z,1,1,1,tint,b.yaw,0,0,material,true,true);
  place('goshoBedPlatform',b.z,'#fff');
  place('goshoBedLinen',b.z,'#ece2c6');
  place('goshoBedPillow',b.pillowZ,'#c1c8aa');
  place('goshoBedCover',b.z+1.10,'#bd7e81');
}
