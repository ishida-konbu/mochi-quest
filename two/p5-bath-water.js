import {Group,Vector2,Vector3,BufferGeometry,Float32BufferAttribute,Mesh,MeshPhysicalMaterial,CylinderGeometry} from './vendor/three.module.min.js';
import {bathDimensions} from './p5-bath-profile.js';
import {wrapDelta} from './terrain.js';
import {fruitClearance} from './bath-fruit-clearance.js';
import {bathKindOf} from './p5-bath-kinds.js';
import {bathFloats,bathFloatLayout,maxBathFloats,yuzuWake} from './p5-bath-floats.js';
import {addSpringSurface} from './spring-water.js';
import {createSteam,steamSource} from './steam.js';

const finishes={
  clear:{color:'#7caaa2',opacity:.16,roughness:.18},
  cloudy:{color:'#c9d7d0',opacity:.87,roughness:.28},
  herbal:{color:'#365b39',opacity:.85,roughness:.23},
  kampo:{color:'#36251d',opacity:.94,roughness:.25},
  yuzu:{color:'#c2b173',opacity:.29,roughness:.20},
};

function tubFinish(spring,clock,wash,extent,contacts){
  const m=spring.clone();
  m.name='私設浴槽の湯面';
  m.transparent=true;m.depthWrite=false;m.clearcoat=.34;m.clearcoatRoughness=.20;
  // Retain the shared spring's sky, bather reflection and displaced wake.
  // The private vessel already has a real bed and a joiner's seat beneath it.
  m.onBeforeCompile=shader=>{
    spring.onBeforeCompile(shader);
    shader.uniforms.poolTime=clock;
    shader.uniforms.bathWash=wash;
    shader.uniforms.tubExtent={value:extent};
    shader.uniforms.floatContacts=contacts.points;
    shader.uniforms.contactCount=contacts.count;shader.uniforms.floatDrift=contacts.drift;
    shader.vertexShader='varying vec2 vesselPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\nvesselPoint=position.xz;');
    shader.fragmentShader='varying vec2 vesselPoint; uniform vec2 bathWash; uniform vec2 tubExtent; uniform float floatDrift; uniform int contactCount; uniform vec3 floatContacts['+maxBathFloats+'];\n'+shader.fragmentShader
      .replace('#include <roughnessmap_fragment>',`
        #include <roughnessmap_fragment>
        float mineralDepth=bathWash.x,decoction=bathWash.y;
        float radial=length(vesselPoint);
        float depth=1.-smoothstep(.55,1.,radial);
        float grazing=1.-clamp(dot(normalize(cameraPosition-poolPoint),vec3(0.,1.,0.)),0.,1.);
        float folds=pebble(vesselPoint*2.7+vec2(.024*poolTime,-.015*poolTime)+wave*.52);
        float vein=pebble(vesselPoint*5.4+vec2(folds,-folds)+.012*poolTime);
        float ridge=length(vesselPoint-vec2(-.46,-1.19))+.025*sin(13.*vesselPoint.x+.56*poolTime);
        float line=.5+.5*cos(ridge*30.-poolTime*1.36);
        float stroke=pow(line,19.)*smoothstep(.48,.72,vein)*(.30+.70*grazing);
        float meniscus=smoothstep(.982,.999,radial);
        float contact=0., wetEdge=0.;
        for(int i=0;i<${maxBathFloats};i++){
          if(i>=contactCount)break;
          vec3 item=floatContacts[i];
          float t=poolTime*.58+float(i)*2.47;
          vec2 drift=floatDrift*vec2(.018*sin(t),.022*cos(.89*t));
          vec2 offset=vesselPoint*tubExtent-item.xy-drift;
          float reach=item.z+.15;
          if(dot(offset,offset)>reach*reach)continue;
          float dist=length(offset)-item.z;
          float arc=.60+.40*dot(offset/max(.001,length(offset)),vec2(-.64,.77));
          float base=exp(-abs(dist-.008)*170.);
          wetEdge=max(wetEdge,base);
          float run=fract(t*.24);
          float wake=exp(-abs(dist-.018-.105*run)*130.)*sin(3.14159*run);
          contact=max(contact,arc*(.85*base+.56*wake));
        }
        diffuseColor.rgb=diffuse*(.91+.09*folds);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.80,.83,.78),mineralDepth*(.08+.43*folds+.22*depth));
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.013,.008,.006),decoction*(.28+.58*depth));
        float amber=decoction*(1.-depth)*(.28+.38*folds);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.155,.055,.013),amber);
        diffuseColor.a=clamp(opacity+.36*grazing*grazing+stroke*.24+meniscus*.14+wetEdge*.28+contact*.27
          -amber*.42+mineralDepth*(.07*depth-.23*(1.-depth)+.048*(vein-.5)),.13,.97);
        diffuseColor.rgb+=mix(vec3(.24,.28,.25),vec3(.15,.085,.040),decoction)*stroke+vec3(.045,.055,.050)*meniscus+vec3(.33,.35,.29)*contact;
        wave*=.65;
      `);
  };
  m.customProgramCacheKey=()=>'private-bath-water-wash';
  return m;
}

export function privateBathWater(def,clock={value:0},initialKind='clear',record){
  const d=bathDimensions(def,record),group=new Group(),rx=d.rx*d.waterScale,rz=d.rz*d.waterScale;
  group.name='浴槽に張られた湯';
  group.position.set(d.x,d.waterY,d.z);
  addSpringSurface(group,rx,rz,0);
  const surface=group.children[0],wash={value:new Vector2()};
  let surfaceShape,stream;
  if(d.layout?.shape==='edges'){
    const coords=[0,0,0],uvs=[.5,.5],indices=[];
    for(const [x,z] of d.outline){coords.push(x/d.rx,0,z/d.rz);uvs.push(.5+x/(2*d.rx),.5+z/(2*d.rz));}
    for(let i=0;i<d.outline.length;i++)indices.push(0,i+1,(i+1)%d.outline.length+1);
    surfaceShape=new BufferGeometry();
    surfaceShape.setAttribute('position',new Float32BufferAttribute(coords,3));
    surfaceShape.setAttribute('uv',new Float32BufferAttribute(uvs,2));
    surfaceShape.setIndex(indices);surfaceShape.computeVertexNormals();surface.geometry=surfaceShape;
  }
  if(d.layout?.supply==='spring'&&(!record.equipment||record.equipment.inlet)){
      stream=new Mesh(new CylinderGeometry(.029,.022,.82-d.waterY,9),
        new MeshPhysicalMaterial({color:'#b6d6cb',transparent:true,opacity:.64,roughness:.14,depthWrite:false}));
      stream.name='筧から落ちる源泉';
      stream.position.set(d.inletX-.23,(.82-d.waterY)/2,d.inletZ+.19);group.add(stream);
  }
  const contacts={points:{value:Array.from({length:maxBathFloats},()=>new Vector3())},count:{value:0},drift:{value:1}};
  const material=tubFinish(surface.material,clock,wash,new Vector2(rx,rz),contacts);
  surface.material=material;
  const steam=createSteam([steamSource('bath',0,.01,0,{rx:d.rx*.5,rz:d.rz*.5,width:.32,count:5})],clock);
  group.add(steam);
  let floats,kind,wake;
  function removeFloats(){
    if(!floats)return;
    floats.removeFromParent();floats.geometry.dispose();floats.material.dispose();floats=null;
  }
  let clearance=null,desired=[],lastClock;
  function setKind(value){
    const next=bathKindOf({bathKind:value});
    if(next===kind)return;
    kind=next;
    const finish=finishes[kind];
    material.color.set(finish.color);material.opacity=finish.opacity;material.roughness=finish.roughness;
    wash.value.set(Number(kind==='cloudy'),Number(kind==='kampo'));
    removeFloats();
    const layout=bathFloatLayout(kind,rx,rz);
    contacts.count.value=layout.length;
    layout.forEach((item,i)=>contacts.points.value[i].copy(item));
    wake=kind==='yuzu'?yuzuWake(layout,rx,rz):null;
    desired=layout.map(p=>p.clone());
    clearance=wake?fruitClearance(layout,rx,rz,d.layout?d.outline.map(([x,z])=>[x*d.waterScale,z*d.waterScale]):null):null;contacts.drift.value=1;
    floats=bathFloats(kind,layout,clock,contacts);
    if(floats)group.add(floats);

  }
  setKind(initialKind);
  return {group,steam,get kind(){return kind;},setKind,updateBather(player,yaw,body){
    if(!wake)return;
    const distance=player&&record?Math.hypot(wrapDelta(player.x-record.x),wrapDelta(player.z-record.z)):0;
    const approach=Math.max(0,Math.min(1,1-(distance-Math.max(d.rx,d.rz)-.75)/2.2));
    const visitor=approach>0?player:null;
    wake(visitor,yaw,desired,contacts.drift,approach);
    const dt=Math.min(.10,Math.max(0,clock.value-(lastClock??clock.value-1/30)));lastClock=clock.value;
    for(let i=0;i<desired.length;i++)contacts.points.value[i].copy(desired[i]);
    clearance(contacts.points.value,contacts.drift,visitor?body:null,group,dt);
  },dispose(){
    removeFloats();surfaceShape?.dispose();stream?.geometry.dispose();stream?.material.dispose();material.dispose();steam.geometry.dispose();steam.material.dispose();group.removeFromParent();
  }};
}
