import * as T from './vendor/three.module.min.js';
import {regionalFoodFinish} from './p5-cooking-finish.js';

const smooth=(x,a,b)=>T.MathUtils.smoothstep(x,a,b);
const tau=2*Math.PI;
// One rice sheet is folded at the short rear edge and pinched along the two
// front edges. u travels between the lifted ear tips; v crosses the fold.
function sheet(u,v){
  const a=Math.abs(u), ear=smooth(a,.48,.99);
  const back=-.111+.024*(1-a*a)+.002*Math.sin(8*u);
  const pressed=.155-.25*(Math.sqrt(u*u+.004)-.06)-.007*a*a+.0025*Math.sin(12*u);
  const front=T.MathUtils.lerp(pressed,back+.0025,smooth(a,.86,1));
  const z=back+(front-back)*v;
  const t=Math.max(0,1-u*u);
  const cushion=(Math.sin(Math.PI*v)**.63)*t**1.16;
  const crease=.010*Math.exp(-((a-(.62+.12*v))**2)/.003)*Math.sin(Math.PI*v);
  const curl=(.079+(u>0?.007:0))*ear*ear*(.78+.22*v);
  const bottom=.0015+.007*(1-cushion)+curl;
  const span=.0028+.0062*(1-smooth(a,.88,1))+.007*(1-a)+.071*cushion-crease;
  return {x:.203*u,z,back,front,bottom,span,cushion,ear};
}
// Small blisters puff from the same skin. Their browned edges and pale crowns
// disappear into the pressed seam instead of projecting off its thin corners.
function blister(x,z){
  const px=x*72+9,pz=z*72+15,ix=Math.floor(px),iz=Math.floor(pz);let height=0;
  for(let k=-1;k<=1;k++)for(let j=-1;j<=1;j++){
    const n=Math.sin((ix+j)*51.23+(iz+k)*71.19)*8921.65;
    const f=n-Math.floor(n),g=(f*17.31)%1;
    const dx=(px-ix-j-.18-.62*f)/( .21+.19*g),dz=(pz-iz-k-.19-.58*g)/(.23+.24*f);
    height+=Math.max(0,1-dx*dx-dz*dz)**2;
  }
  return Math.min(1,height);
}
function physical(u,v,level,hem=0){
  const p=sheet(u,v),b=blister(p.x,p.z);
  return [p.x,p.bottom+level*p.span+.002*b*p.cushion*level,
    p.z+hem*(1-.86*smooth(Math.abs(u),.89,1))*(.88+.12*Math.cos(32*u))];
}
export function makeFoxPocket(formable=false){
  const xyz=[],uv=[],rgb=[],index=[],unfolded=[],unfried=[];
  const color=new T.Color(),pale=new T.Color('#fff0d1');
  function grid(nx,ny,point,finish){
    const offset=xyz.length/3,light=new T.Color(finish[1]);
    for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
      const u=i/nx,v=j/ny,[x,h,z]=point(u,v),spot=blister(x,z);
      const mottled=.45+.18*Math.sin(x*69+z*40)+.15*Math.cos(z*67-x*21)+.17*spot;
      color.set(finish[0]).lerp(light,Math.max(0,Math.min(1,mottled)));
      rgb.push(color.r,color.g,color.b);xyz.push(x,h,z);
      // Food atlas tile 4 is the existing porous fried-skin surface.
      uv.push((.022+.95*(x/.44+.5))/4,(2.024+.95*(z/.33+.45))/4);
      if(formable){
        const sideWeight=smooth(Math.abs(x),.08,.20);
        unfolded.push(x*(1-.18*sideWeight),Math.max(.001,h*(1-.74*sideWeight))*.72,z*1.18);
        unfried.push(pale.r,pale.g,pale.b);
      }
      const a=offset+j*(nx+1)+i;
      if(i<nx&&j<ny)index.push(a,a+nx+1,a+1,a+1,a+nx+1,a+nx+2);
    }
  }
  const crust=['#be864d','#edc283'],edge=['#b17b48','#dba568'];
  grid(96,36,(u,v)=>physical(2*u-1,v,1),crust);
  grid(64,20,(u,v)=>physical(1-2*u,v,0),['#b78046','#d99c5b']);
  // A pressed edge has two lips separated by a recessed hairline, all closed.
  const seam=[[1,0],[.86,.0034],[.64,.0042],[.52,.0017],[.44,-.0004],[.33,.0025],[.12,.0028],[0,0]];
  for(let i=0;i<seam.length-1;i++)grid(80,1,(u,v)=>physical(2*u-1,1,
    T.MathUtils.lerp(seam[i][0],seam[i+1][0],v),T.MathUtils.lerp(seam[i][1],seam[i+1][1],v)),
    i===3?['#97623d','#b08255']:edge);
  grid(64,7,(u,v)=>physical(1-2*u,0,v,-.003*Math.sin(v*Math.PI)),edge);
  for(const side of [-1,1])grid(9,6,(u,v)=>physical(side,u,v),edge);
  const geo=new T.BufferGeometry();
  const attribute=(data,n)=>new T.Float32BufferAttribute(data,n);
  geo.setIndex(index);geo.setAttribute('position',attribute(xyz,3));
  geo.setAttribute('uv',attribute(uv,2));geo.setAttribute('color',attribute(rgb,3));geo.computeVertexNormals();
  if(formable){
    geo.morphAttributes.position=[attribute(unfolded,3),geo.attributes.position];
    geo.morphAttributes.color=[geo.attributes.color,attribute(unfried,3)];
  }
  const mesh=new T.Mesh(geo,regionalFoodFinish(null,'wrap'));
  mesh.name='二つの耳を薄く折った狐の揚げ餅';mesh.userData.foxFold=true;
  mesh.castShadow=mesh.receiveShadow=true;return mesh;
}

// The cut rice and sesame paste are confined to the interval between the
// two real sheets at this depth. Leave a fried border around the cut face.
export function foxPocketCut(cut,triangle){
  const crumb=new T.Color('#edd4a7'),paste=new T.Color('#c5a26e'),seed=new T.Color('#e7d1a2');
  const slice=x=>{
    const u=x/.203,edge=sheet(u,0),v=(cut-edge.back)/(edge.front-edge.back);
    return {v,p:sheet(u,Math.min(1,Math.max(0,v)))};
  };
  let prior;
  for(let i=0;i<=100;i++){
    const x=(i/100-.5)*.40,{v,p}=slice(x);
    if(v<=.023||v>=.977){prior=null;continue;}
    const lower=p.bottom+.0033,upper=p.bottom+p.span-.0036;
    const core=Math.max(0,1-(x/.073)**2)**.64;
    const mid=lower+.47*(upper-lower);
    const bands=[lower,mid-.014*core,mid+.019*core,upper];
    if(prior)for(let k=0;k<3;k++){
      const a={x:prior.x,y:prior.bands[k]},b={x,y:bands[k]},c={x,y:bands[k+1]},d={x:prior.x,y:prior.bands[k+1]};
      triangle(a,b,c,k===1?paste:crumb,cut+.00053,k===1);
      triangle(a,c,d,k===1?paste:crumb,cut+.00053,k===1);
    }
    prior={x,bands};
  }
  for(let j=0;j<36;j++){
    const x=.068*Math.sin(j*2.39996)*Math.sqrt((j+.5)/36),{p}=slice(x);
    const y=p.bottom+.47*p.span+.010*Math.cos(2.39996*j)*Math.sqrt((j+.5)/36);
    const c=j%5?seed:paste.clone().multiplyScalar(.68),a=j*.96,r=.0026;
    const ell=t=>({x:x+r*Math.cos(t)*Math.cos(a)-.0009*Math.sin(t)*Math.sin(a),y:y+r*Math.cos(t)*Math.sin(a)+.0009*Math.sin(t)*Math.cos(a)});
    for(let k=0;k<6;k++)triangle({x,y},ell(k*tau/6),ell((k+1)*tau/6),c,cut+.00065,true);
  }
}
