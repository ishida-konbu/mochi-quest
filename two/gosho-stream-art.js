import { Vector3 } from './vendor/three.module.min.js';
import { GOSHO_FALL_ROCKS,GOSHO_STREAM,GOSHO_STREAM_BRIDGE,goshoStreamBridgePoint } from './gosho-stream-layout.js';
import { nearGoshoPond } from './gosho-garden-layout.js';

export function dressGoshoStream(p,groundAt){
  const stone=['#7b8172','#858777','#676f64','#909280','#777b68'];
  for(const [i,q] of GOSHO_FALL_ROCKS.entries()){
    const y=groundAt(q.x,q.z);
    p.part('rock',q.x,y+q.rise*.29,q.z,q.rx,q.rise*.71,q.rz,stone[i],
      q.yaw,.10*Math.sin(i*3.8),.05*Math.cos(i),p.stone,true,true);
    p.part('rock',q.x+.17*Math.cos(q.yaw),y+q.rise*.57,q.z+.12,q.rx*.75,q.rise*.41,q.rz*.69,
      i%2?'#758261':'#737b58',q.yaw+.12,-.05,.07,p.stone,false,true);
  }

  // Gravel under water, and a few partly buried bank stones. The current's
  // transparent pigment allows both the stony bed and flowing highlights to show.
  const stations=GOSHO_STREAM.stations;
  for(let i=1;i<stations.length-1;i++){
    if(i===GOSHO_STREAM.lipIndex)continue;
    const q=stations[i];
    if(nearGoshoPond(q.x,q.z) && q.y===stations.at(-1).y)continue;
    for(let j=0;j<6;j++){
      const across=Math.sin(i*14.721+j*8.41),along=Math.cos(i*15.37+j*4.53)*.49;
      const reach=across*q.width*(j===0?1.23:.92);
      const x=q.x+q.nx*reach-q.nz*along,z=q.z+q.nz*reach+q.nx*along;
      const r=.045+.12*(j===0?1.22:Math.sin(i*5.8+j*3.2)**2),y=groundAt(x,z);
      p.part('rock',x,y+r*.10,z,r,r*.42,r*.70,stone[(i+j)%stone.length],
        i*1.7+j*.4,0,0,p.stone,false,true);
    }
  }

  const {width}=GOSHO_STREAM_BRIDGE,point=(t,u=0,dy=0)=>{
    const q=goshoStreamBridgePoint(t,u,groundAt);
    return new Vector3(q.x,q.y+dy,q.z);
  };
  for(let i=0;i<20;i++){
    const q=goshoStreamBridgePoint((i+.5)/20,0,groundAt);
    const slope=Math.atan2(point((i+1)/20).y-point(i/20).y,q.length/20);
    p.part('box',q.x,q.y-.09,q.z,width+.10,.18,q.length/20-.012,
      ['#a28a67','#9a7f5d','#af926d'][i%3],q.yaw,-slope,0,p.wood,true,true);
  }
  for(const side of [-1,1]){
    const u=side*width/2;
    for(let i=0;i<8;i++){
      p.link(point(i/8,u,.65),point((i+1)/8,u,.65),.068,'#806951',true,true,true,p.wood);
      p.link(point(i/8,u,-.18),point((i+1)/8,u,-.18),.105,'#78654d',true,true,true,p.wood);
    }
    for(let i=0;i<=4;i++){
      const q=point(i/4,u),bottom=groundAt(q.x,q.z)-.13,top=q.y+.73;
      p.part('box',q.x,(top+bottom)/2,q.z,.114,top-bottom,.114,'#786047',0,0,0,p.wood,true,true);
    }
  }
}
