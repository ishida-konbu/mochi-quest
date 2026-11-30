import * as THREE from './vendor/three.module.min.js';
import { ISE_BRIDGE, ISE_NAME, onIseBridge } from './ise-landscape.js';
import { ISE_COURT, ISE_SHRINE, iseShrinePoint } from './ise-shrine-layout.js';

const {abs,cos,sin,hypot,max,min,PI}=Math;
const smooth=THREE.MathUtils.smoothstep;

let stonePaper;
function pebblePaper() {
  if(stonePaper)return stonePaper;
  // Paint one repeating survey of small, rounded stones. Ground colour
  // remains visible in the shaded seams between the three-dimensional chips.
  const size=256, cells=33, span=size/cells, data=new Uint8Array(size*size*4);
  let seed=0x49534550;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;};
  for(let i=0;i<data.length;i+=4){
    const value=116+random()*15;
    data.set([value+8,value+5,value,255],i);
  }
  for(let i=0;i<cells;i++)for(let j=0;j<cells;j++){
    const x=(i+.19+.62*random())*span,z=(j+.19+.62*random())*span;
    const rx=(.28+.26*random())*span,rz=(.29+.23*random())*span;
    const tone=167+72*random(),angle=random()*PI,c=cos(angle),s=sin(angle);
    const warm=12*(random()-.1), radius=max(rx,rz)*1.22;
    for(let u=Math.floor(x-radius);u<=Math.ceil(x+radius);u++){
      for(let v=Math.floor(z-radius);v<=Math.ceil(z+radius);v++){
        const dx=u+.5-x,dz=v+.5-z;
        const m=(dx*c+dz*s)/rx, n=(dz*c-dx*s)/rz;
        const round=m*m+n*n;
        const edge=max(0,min(1,5.4*(1.12-round)));
        if(edge===0)continue;
        const relief=8*dx/rx+11*dz/rz, light=tone+17*Math.sqrt(max(0,1-round))-relief;
        const offset=((v+size)%size*size+(u+size)%size)*4;
        for(const [channel,value] of [[0,light+warm],[1,light+.33*warm],[2,light-warm]]){
          const previous=data[offset+channel];
          data[offset+channel]=min(255,previous+(value-previous)*edge);
        }
      }
    }
  }
  stonePaper=new THREE.DataTexture(data,size,size);
  stonePaper.colorSpace=THREE.SRGBColorSpace;
  stonePaper.wrapS=stonePaper.wrapT=THREE.RepeatWrapping;
  stonePaper.magFilter=THREE.LinearFilter;
  stonePaper.minFilter=THREE.LinearMipmapLinearFilter;
  stonePaper.generateMipmaps=true;
  stonePaper.anisotropy=8;
  stonePaper.needsUpdate=true;
  return stonePaper;
}

export function createGravelSurface(rows,columns,survey,{color='#f8f3e6',wash}={}) {
  const positions=[],uv=[],indices=[],covers=[];
  for(let row=0;row<rows;row++)for(let col=0;col<=columns;col++){
    const [x,y,z,cover]=survey(row,col/columns);
    positions.push(x,y,z);uv.push(x*.61,z*.61);covers.push(cover);
    if(row+1<rows && col<columns){
      const p=row*(columns+1)+col, q=p+columns+1;
      indices.push(p,q,p+1,p+1,q,q+1);
    }
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  g.setAttribute('gravelCover',new THREE.Float32BufferAttribute(covers,1));
  g.setIndex(indices);g.computeVertexNormals();
  // The ring and river bands take opposite directions around their curves.
  // Keep the visible normal pointed out of the terrain for both layouts.
  const normal=g.getAttribute('normal');
  let y=0;
  for(let i=0;i<normal.count;i++)y+=normal.getY(i);
  if(y<0){
    for(let i=0;i<indices.length;i+=3)[indices[i+1],indices[i+2]]=[indices[i+2],indices[i+1]];
    g.setIndex(indices);g.computeVertexNormals();
  }
  const m=new THREE.MeshStandardMaterial({map:pebblePaper(),color,
    roughness:.95,bumpMap:stonePaper,bumpScale:.018});
  m.customProgramCacheKey=()=>wash?'ise-gravel-riverbed':'ise-gravel-dry';
  m.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float gravelCover; varying float gravelEdge; varying vec2 gravelWorld;\n'+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n gravelEdge=gravelCover; gravelWorld=position.xz;');
    shader.fragmentShader='varying float gravelEdge; varying vec2 gravelWorld;\n'+shader.fragmentShader
      .replace('#include <map_fragment>',`#include <map_fragment>
        float rim=.18*sin(gravelWorld.x*28.8+gravelWorld.y*69.1)+.10*sin(gravelWorld.x*92.8-gravelWorld.y*41.4);
        if(gravelEdge < .31+rim)discard;
      `);
    if(wash){
      shader.uniforms.riverWash={value:wash};
      shader.fragmentShader='uniform sampler2D riverWash;\n'+shader.fragmentShader.replace('#include <map_fragment>',
        `#include <map_fragment>
         vec3 mineral=texture2D(riverWash,gravelWorld*.31).rgb;
         diffuseColor.rgb*=.74+.42*mineral;
        `);
    }
  };
  const surface=new THREE.Mesh(g,m);
  surface.receiveShadow=true;
  return surface;
}

// Start a little before the first works of the wooden crossing.
export function iseGravelStartsAt({points}) {
  let start=points.findIndex(([x,z])=>onIseBridge(x,z));
  if(start<0)return points.length-1;
  let metres=0;
  while(start>0 && metres<21){
    metres+=hypot(points[start][0]-points[start-1][0],points[start][1]-points[start-1][1]);
    start--;
  }
  return start;
}

function approachRibbon(points,halfWidth,groundAt) {
  return createGravelSurface(points.length,14,(i,across)=>{
    const [x,z]=points[i],prev=points[max(0,i-1)],next=points[min(i+1,points.length-1)];
    const dx=next[0]-prev[0],dz=next[1]-prev[1],length=hypot(dx,dz)||1;
    const width=halfWidth*(1+.045*sin(x*.93+z*.37)+.04*cos(x*.58-z*.83));
    const side=(2*across-1)*width;
    const u=x+dz/length*side,v=z-dx/length*side;
    const cover=(1-smooth(abs(2*across-1),.83,1))*smooth(i,0,3);
    const beneath=onIseBridge(u,v) && abs(u-ISE_BRIDGE.x)<ISE_BRIDGE.length/2-.12;
    return [u,groundAt(u,v)+.044,v,beneath?0:cover];
  });
}

export function createIseGravel(approach,groundAt) {
  const group=new THREE.Group();
  group.name=ISE_NAME+'の玉砂利';
  const start=iseGravelStartsAt(approach);
  const path=approach.points.slice(start);
  // Continue the surveyed road directly up to the foot of the stone steps.
  const approachEnd=13.95, approachBegin=25, segments=14;
  for(let i=1;i<=segments;i++){
    const z=approachBegin+(approachEnd-approachBegin)*i/segments;
    const p=iseShrinePoint(0,z);
    path.push([p.x,p.z]);
  }
  group.add(approachRibbon(path,approach.width*.615,groundAt));

  const w=ISE_COURT.width/2,d=ISE_COURT.depth/2;
  const perimeter=createGravelSurface(193,14,(i,t)=>{
    const angle=i/192*PI*2,x=cos(angle),z=sin(angle);
    const edge=1/max(abs(x)/(w+.14),abs(z)/(d+.14));
    const width=4.8+.47*sin(angle*5.0+.1)+.31*cos(angle*9);
    const distance=edge-.35+t*width;
    const p=iseShrinePoint(x*distance,ISE_COURT.z+z*distance);
    const cover=1-smooth(t,.74,1);
    return [p.x,groundAt(p.x,p.z)+.032,p.z,cover];
  });
  group.add(perimeter);

  const base=groundAt(ISE_SHRINE.x,ISE_SHRINE.z);
  const court=createGravelSurface(26,34,(i,t)=>{
    const {z,width,depth,top}=ISE_COURT;
    const p=iseShrinePoint((t-.5)*width,z+(i/25-.5)*depth);
    return [p.x,base+top+.004,p.z,1];
  });
  group.add(court);
  return group;
}
