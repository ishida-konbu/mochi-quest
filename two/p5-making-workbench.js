import {Group,Mesh,Vector3} from './vendor/three.module.min.js';
import {hokoraCarpentry} from './kaede-hokora-mesh.js';
import {homesteadFinish} from './homestead-pigment.js';
import {regionalGeometry} from './p5-build-art.js';
import {REGIONAL_MODULES as defs} from './p5-build-catalog.js';
import {modelFinishingTool} from './p55-finishing-tools.js';
import {workEdge} from './p5-making-motion.js';

const colours={kyo:'#b0946c',ryugu:'#5f9288',market:'#47657c',river:'#b59c72',dawn:'#be7267',snow:'#b5ac96'};
function mesh(builder,name){const m=new Mesh(builder.finish(),homesteadFinish());m.castShadow=m.receiveShadow=true;m.name=name;return m;}
export function makeFinishingBay(cut,h,table){
  const {operation:op}=cut,def=defs[cut.kind],group=new Group(),material=homesteadFinish(),{left,right,z}=workEdge;
  const cx=(left+right)/2,ink=colours[def.region]??'#a08261';
  const bench=hokoraCarpentry();
  bench.box('wood','#ac8864',[cx,h+.013,.44],[.79,.026,.74],{grain:'z',bevel:.009});
  bench.box('wood','#aa906d',[cx,h+.061,.47],[.70,.072,.67],{grain:'z',bevel:.005});
  bench.beam('wood','#8e7253',[.55,h-.11,.47],[.55,h+.001,.75],.065,.06);
  group.add(table,mesh(bench,'仕上げ用の当て板'));
  // Lay the actual finished body on its back when a screen or curtain is
  // being worked flat. Bed linen is cut and hemmed before it is unfolded.
  const product=regionalGeometry(cut.kind).clone();product.computeBoundingBox();
  let dim=product.boundingBox.getSize(new Vector3());
  if(dim.y>dim.z*1.75){product.rotateX(-Math.PI/2);product.computeBoundingBox();dim=product.boundingBox.getSize(new Vector3());}
  const bounds=product.boundingBox,center=bounds.getCenter(new Vector3());
  const scale=Math.min(.65/Math.max(.01,dim.x),.50/Math.max(.01,dim.z),.20/Math.max(.01,dim.y));
  product.translate(-center.x,-bounds.min.y,-bounds.max.z);
  const piece=new Mesh(product,material);piece.scale.setScalar(scale);piece.position.set(cx,h+.097,z-.024);
  piece.name=def.name;piece.castShadow=piece.receiveShadow=true;group.add(piece);
  const y=h+.095,base=hokoraCarpentry(),hand=hokoraCarpentry();
  const box=(b,texture,tint,at,size,options={})=>b.box(texture,tint,at,size,{bevel:.002,...options});
  const rod=(b,texture,tint,a,c,w,d=w)=>b.beam(texture,tint,a,c,w,d,{bevel:w*.16});
  const top=h+.125;
  // The last unfinished edge is a separate working surface. Its grain, folds
  // and loose ends stay at the same marks the two mitts reach.
  if(op==='stitch'||op==='press'||op==='brush'){
    const textile=op==='stitch',paper=op==='press'&&!/土|壁/.test(def.name);
    const texture=textile?'noren':paper?'washi':op==='brush'?'wood':'stone';
    const tint=textile?ink:paper?'#d5cba8':op==='brush'?'#985e42':'#b3a38c';
    box(base,texture,tint,[cx,top-.018,z-.018],[.54,.036,.23],{grain:'x'});
    if(textile){
      box(base,'noren',ink,[right-.015,top-.001,z],[.052,.014,.24],{grain:'z'});

    }
  }else if(op==='twist'||op==='weave'){
    for(let k=0;k<(op==='twist'?2:11);k++){
      const x=op==='twist'?left+k*(right-left):left-.035+k*.038;
      rod(base,'rope',k%2?ink:'#d5bc83',[x,top-.012,z-.20],[x,top-.006,z+.037],op==='twist'?.022:.014);
    }
    if(op==='weave')for(let j=0;j<6;j++)rod(base,'rush',j%2?'#c6ad73':ink,[left-.04,top-.012,z-.19+j*.025],[right+.025,top-.012,z-.19+j*.025],.018,.012);
  }else{
    const mineral=op==='polish'||op==='shape';
    box(base,mineral?'stone':'wood',op==='shape'?'#a87961':mineral?'#92938b':ink,[cx,y,z-.025],[.54,.060,.22],{grain:'x',bevel:.019});
  }
  modelFinishingTool(hand,op);
  group.add(mesh(base,'仕上げ中の縁'));
  const hasTool=['stitch','brush','shape','polish','fit'].includes(op);
  const tool=hasTool?mesh(hand,{stitch:'縫い針',brush:'塗り刷毛',shape:'木べら',polish:'仕上げ砥',fit:'楔'}[op]):null;
  if(tool)group.add(tool);
  const strandCount=op==='twist'?2:op==='stitch'||op==='weave'?1:0;
  const strands=[];
  for(let i=0;i<strandCount;i++){
    const b=hokoraCarpentry(),width=op==='stitch'?.007:.019;
    rod(b,op==='weave'?'rush':'rope',i?'#9d774c':op==='stitch'?'#e6cba3':'#dec58e',[0,0,0],[0,1,0],width);
    const geo=b.finish(),segments=[];
    for(let j=0;j<9;j++){const segment=new Mesh(geo,material);segment.castShadow=true;segments.push(segment);group.add(segment);}
    strands.push(segments);
  }
  const up=new Vector3(0,1,0),a=new Vector3(),b=new Vector3(),dir=new Vector3();
  function strandPoint(out,u,i,f){
    const end=f.position,start=[op==='stitch'?right-.025:left,top+.006,z-.04+(op==='stitch'?f.progress*.10:0)];
    const angle=u*Math.PI*5+f.progress*Math.PI*6+i*Math.PI;
    if(op==='twist'){
      start[0]=f.hands[1][0]*f.grasp+left*(1-f.grasp);
      start[2]=f.hands[1][2]*f.grasp+z*(1-f.grasp);
    }
    const twist=op==='twist'?.012*Math.sin(u*Math.PI):0;
    return out.set(start[0]+(end[0]-start[0])*u,start[1]+(end[1]-start[1])*u+.014*Math.sin(u*Math.PI)+twist*Math.sin(angle)+(op==='stitch'?.072*u:0),
      start[2]+(end[2]-start[2])*u+twist*Math.cos(angle));
  }
  return {group,update(f){
    if(tool){tool.position.fromArray(f.position);tool.rotation.set(...f.rotation);}
    for(const [i,segments] of strands.entries())for(const [j,seg] of segments.entries()){
      strandPoint(a,j/segments.length,i,f);strandPoint(b,(j+1)/segments.length,i,f);
      dir.subVectors(b,a);seg.position.copy(a);seg.scale.y=dir.length();seg.quaternion.setFromUnitVectors(up,dir.normalize());
    }
  },dispose(){const used=new Set();group.traverse(m=>{if(m.geometry)used.add(m.geometry);});used.forEach(g=>g.dispose());}};
}
