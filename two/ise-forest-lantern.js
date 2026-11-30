import * as T from './vendor/three.module.min.js';
import { ISE_FOREST_LANTERNS, ISE_LANTERN_MASONRY as WALL, ISE_LANTERN_PLINTH as PLINTH,
  ISE_LANTERN_POST as POST, ISE_LANTERN_CHAMBER as CHAMBER, ISE_LANTERN_ROOF as ROOF,
  ISE_LANTERN_FINIAL as FINIAL, iseLanternFoundation, iseLanternPoint } from './ise-forest-lantern-layout.js';

const granite=['#9c9c8d','#a7a391','#8f9184','#b0aa98','#999981','#a19f92','#908d80'];
const ash='#8e9187', pale='#b7afa0', weathered='#858978', joint='#676c5d';

function cornerRing(y,x,z,cut){
  return [[x-cut,y,-z],[-x+cut,y,-z],[-x,y,-z+cut],[-x,y,z-cut],
    [-x+cut,y,z],[x-cut,y,z],[x,y,z-cut],[x,y,-z+cut]];
}

// Course edges and the granite roof are closed solids, with real chamfered
// silhouettes and grain running up their vertical faces.
function stoneProfile(levels){
  const rings=levels.map(q=>cornerRing(...q)),xyz=[],uv=[];
  const face=(a,b,c,cap=false)=>{
    for(const q of [a,b,c]){
      xyz.push(...q);
      uv.push(.5+.67*(cap || Math.abs(a[0]-b[0])>Math.abs(a[2]-b[2])?q[0]:q[2]),
        .5+.67*(cap?q[2]:q[1]));
    }
  };
  const first=rings[0],last=rings.at(-1);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    face([0,first[0][1],0],first[j],first[i],true);
    face([0,last[0][1],0],last[i],last[j],true);
    for(let k=1;k<rings.length;k++){
      const from=rings[k-1],to=rings[k];
      face(from[i],from[j],to[j]);
      face(from[i],to[j],to[i]);
    }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  g.computeVertexNormals();
  return g;
}

function inscription(){
  const image=document.createElement('canvas');
  image.width=128;image.height=324;
  const g=image.getContext('2d');
  g.font='600 88px "Yu Mincho", "Hiragino Mincho ProN", "Noto Serif CJK JP", serif';
  g.textAlign='center';g.textBaseline='middle';
  for(const [i,glyph] of [...'常夜燈'].entries()){
    const y=56+106*i;
    g.fillStyle='#d6cfb6';g.fillText(glyph,66,y+2);
    g.fillStyle='#494d40';g.fillText(glyph,64,y);
  }
  const map=new T.CanvasTexture(image);
  map.colorSpace=T.SRGBColorSpace;
  return new T.MeshLambertMaterial({map,alphaTest:.27,polygonOffset:true,polygonOffsetFactor:-1});
}

export function dressIseForestLanterns(p,groundAt){
  p.shapes.iseStoneCourse=stoneProfile([[-.5,.469,.446,.049],[-.36,.5,.479,.053],
    [.22,.487,.5,.058],[.5,.454,.45,.092]]);
  // The low hip carries the eaves on all four sides. Above it the two
  // ends rise vertically into the ridge, as in an irimoya stone cap.
  p.shapes.iseStoneRoof=stoneProfile([[ROOF.bottom,ROOF.rx,ROOF.rz,.095],[6.415,1.04,.99,.071],
    [6.49,.91,.92,.061],[6.59,.68,.83,.045],[6.72,.48,.736,.029],
    [6.94,.13,.736,.022],[ROOF.top,.125,.736,.021]]);
  p.shapes.iseStoneShaft=stoneProfile([[POST.bottom,POST.rx,POST.rz,.083],
    [2.58,.50,.455,.075],[4.94,.432,.408,.068],[POST.top,.48,.45,.072]]);
  const lettering=inscription();

  for(const q of ISE_FOREST_LANTERNS){
    const {grade,foot}=iseLanternFoundation(q,groundAt);
    function part(shape,u,y,v,sx,sy,sz,color,turn=0,mat=p.stone,pitch=0){
      const [x,z]=iseLanternPoint(q,u,v);
      p.part(shape,x,grade+y,z,sx,sy,sz,color,q.yaw+turn,pitch,0,mat);
    }
    function slab(bottom,top,rx,rz,color){
      part('iseStoneCourse',0,(bottom+top)/2,0,2*rx,top-bottom,2*rz,color);
    }

    // Alternating long and short faces carry the joints around every corner.
    // The dark core sits behind the cut faces where the joints open.
    const rises=[foot-grade,.365,.72,1.065,1.437];
    for(let row=0;row<4;row++){
      const lower=rises[row],upper=rises[row+1],h=upper-lower;
      const rx=WALL.rx-row*.104,rz=WALL.rz-row*.106;
      slab(lower-.013,upper+.018,rx-.088,rz-.088,joint);
      for(let side=0;side<4;side++){
        const angle=side*Math.PI/2,across=side%2?rz:rx,far=side%2?rx:rz;
        const joins=(side+row)%2 ? [-1,-.43,.21,1] : [-1,-.55,.03,.52,1];
        const left=(row%2===side%2)?.02:.18;
        const run=across-left;
        for(let i=1;i<joins.length;i++){
          const start=joins[i-1],end=joins[i],u=(start+end)*run/2;
          const nose=far-.153,drift=.012*Math.sin((i+2*side+5*row)*5.16);
          part('iseStoneCourse',u*Math.cos(angle)+nose*Math.sin(angle),lower+h/2+drift,
            nose*Math.cos(angle)-u*Math.sin(angle),(end-start)*run-.018,h-.026,.296,
            granite[(i*3+row+side+(q.side>0?2:0))%granite.length],angle);
        }
      }
    }
    slab(1.425,WALL.top,1.195,1.245,pale);
    slab(PLINTH.bottom,1.81,PLINTH.rx,PLINTH.rz,ash);
    slab(1.81,2.05,.876,.887,pale);
    slab(2.05,2.27,.746,.752,weathered);
    slab(2.27,PLINTH.top,.636,.618,pale);
    part('iseStoneShaft',0,0,0,1,1,1,ash);
    part('plane',0,3.80,-.438,.446,1.52,1,'#fff',Math.PI,lettering,-.02);

    slab(CHAMBER.bottom,5.31,CHAMBER.rx,CHAMBER.rz,pale);
    slab(5.31,5.444,.633,.611,ash);
    for(const u of [-.523,.523])for(const v of [-.497,.497])
      part('iseStoneCourse',u,5.828,v,.204,.817,.205,weathered);
    for(let side=0;side<4;side++){
      const a=side*Math.PI/2,s=Math.sin(a),c=Math.cos(a),v=side%2?.498:.47;
      part('box',s*v,5.882,c*v,.983,.047,.052,pale,a);
      for(const u of [-.18,.18])part('box',u*c+s*v,5.828,v*c-u*s,.059,.749,.062,ash,a);
    }
    part('box',0,5.812,0,.733,.695,.693,'#fff',0,p.lamps.shoji);
    slab(6.19,CHAMBER.top,.694,.656,pale);
    part('iseStoneRoof',0,0,0,1,1,1,weathered);
    part('iseStoneCourse',0,7.042,0,.323,.168,1.481,ash);
    part('round',0,FINIAL.bottom+.139,0,FINIAL.rx,.161,FINIAL.rz,pale);
    part('finial',0,FINIAL.top-.203,0,.224,.405,.224,ash);

    p.lamps.covered(q.x,grade+5.82,q.z,.55,foot,true,4.8);
  }
}
