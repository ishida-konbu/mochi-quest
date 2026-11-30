import { isTimberHidden, timberRevision } from './living-build-trees.js';
import * as THREE from './vendor/three.module.min.js';
import { kyoRidgeHeight } from './higashiyama.js';
import { kaedeTrees } from './kaede-grove.js';
import { BOUND, TREES, seasonAt, treeGround, wrapDelta } from './terrain.js';
import { isNishiyamaTree } from './mountain-woodland.js';
import { bambooFootGLSL, markCulms, prepareBambooCulms } from './bamboo-culms.js';
import { TREE_FORM_COUNT } from './forest-forms.js';
import { forestGeometry, forestMaterial, forestTexture } from './forest-mesh.js';
import { DEFAULT_SCENERY_QUALITY, SCENERY_PROFILES } from './scenery-quality.js';

const FAR = 42, STEP = 3;
// Retain the full branch mesh while the crown still subtends a large angle.
// Bamboo's narrow profile needs a shorter distance on the densely planted western slope.
const fadeStart = 2/3, hillFadeStart=.80;
const phaseDeclaration = 'varying float forestDistance,forestFade,inkTree,inkBamboo,kaedeInk; varying vec2 brushPoint;\n';
const crownVertex = `kaedeInk=leafDye; forestDistance=distance(root,cameraPosition);
  inkTree=crownStyle.x; inkBamboo=crownStyle.y<0.?1.:crownStyle.y;
  forestFade=smoothstep(crownStyle.z*mix(${fadeStart},${hillFadeStart},inkTree),crownStyle.z,forestDistance);`;
function brushProjection(height) {
  // Both silhouettes project the same brush marks around their common root.
  // Cancel perspective interpolation so a real branch and the baked view
  // at a different depth exchange coverage at the same screen position.
  return `#include <project_vertex>
    vec4 foot=projectionMatrix*viewMatrix*vec4(root,1.);
    brushPoint=(gl_Position.xy*foot.w-foot.xy*gl_Position.w)/
      (max(.01,${height})*vec2(projectionMatrix[0][0],projectionMatrix[1][1]));`;
}
const dither = 'float screenSeed=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));';
function fade(shader, far) {
  shader.fragmentShader = phaseDeclaration+shader.fragmentShader.replace('#include <alphatest_fragment>',
    `#include <alphatest_fragment>
    ${dither}
    float baked=forestFade;
    if(inkTree>0. && baked>0. && baked<1.) {
      // Exchange small overlapping sprays. A screen-door fade across the
      // entire crown leaves a visible mesh of holes around unmatched twigs.
      vec2 p=brushPoint*gl_FragCoord.w*vec2(15.,24.);
      p.x+=.31*p.y;
      vec2 cell=floor(p), f=fract(p);
      f=f*f*(3.-2.*f);
      vec4 corners=fract(sin(dot(cell,vec2(63.13,27.79))+vec4(0.,63.13,27.79,90.92))*4375.61);
      float threshold=mix(mix(corners.x,corners.y,f.x),mix(corners.z,corners.w,f.x),f.y);
      baked=step(threshold,baked);
    } else if(baked>0. && baked<1.) baked=step(screenSeed,baked);
    ${far?'if(baked<.5 || screenSeed<horizonFade) discard;':'if(solidCulm>.5 ? forestFade>=1. : baked>.5) discard;'}`);
}
// A row pair gives the ink of bare wood and leaves for one form and aspect.
// Both representations use the same palette in the changeover.
const crownPalette = `uniform sampler2D crownWashes;
  vec3 kaedeWash(vec3 original,float dye,float coverage) {
    return original*mix(vec3(1.),vec3(1.42,.81,.90),dye*coverage);
  }
  vec3 crownWash(vec3 color,float leaf,float row){
    float tone=sqrt(clamp(dot(color,vec3(.28,.56,.16)),0.,1.));
    vec2 uv=vec2((.5+255.*tone)/256.,1.-(row+leaf+.5)/${TREE_FORM_COUNT*4}.);
    return texture2D(crownWashes,uv).rgb;
  }`;
export function* prepareForest(scene, clock, boughs) {
  const trees = TREES.filter(t=>t.form!==undefined);
  // Count the largest group of near trees a camera cell can actually see.
  // The reserve includes neighbouring cells and the camera's update stride.
  const width=64,cellsAcross=2*BOUND/width;
  const cellAt=v=>Math.floor((v+BOUND)/width);
  const wrapped=i=>(i%cellsAcross+cellsAcross)%cellsAcross;
  const key=(i,j)=>wrapped(i)*cellsAcross+wrapped(j);
  const totals=new Uint16Array(TREE_FORM_COUNT),cameraCells=new Map(),groves=new Map();
  const maxDetailScale=Math.max(...Object.values(SCENERY_PROFILES).map(profile=>profile.detailScale));
  const bambooStands=[];
  for(const t of trees){
    const col=cellAt(t.x),row=cellAt(t.z),k=key(col,row);
    if(!groves.has(k))groves.set(k,{x:(col+.5)*width-BOUND,z:(row+.5)*width-BOUND,
      floor:Infinity,top:-Infinity,reach:0,trees:[]});
    const grove=groves.get(k), relief=kyoRidgeHeight(t.x,t.z);
    const wash=THREE.MathUtils.smoothstep(relief,0,3);
    const bamboo=t.kind==='moso';
    const hillReach=bamboo ? THREE.MathUtils.clamp(3.2*t.h,25,34) : THREE.MathUtils.clamp(5.4*t.h,30,58);
    const reach=THREE.MathUtils.lerp(FAR,hillReach,wash);
    const detailStart=THREE.MathUtils.lerp(fadeStart,hillFadeStart,wash)*reach;
    const nearRadius=reach*maxDetailScale+STEP+1;
    const ground=treeGround(t);
    grove.floor=Math.min(grove.floor,ground);
    grove.top=Math.max(grove.top,ground+t.h);
    grove.reach=Math.max(grove.reach,t.h*1.2);
    // Closely related inks keep scattered crowns in the hillside palette.
    // Leave the deeper shadows to the branches and the local lighting.
    const variation=t.seed%131;
    const tint=THREE.MathUtils.lerp(.86+variation*.0019,.83+variation*.0010,wash);
    const rotation=t.seed*2.39996323+(t.yawOffset??0);
    const dye=t.kind==='maple'&&kaedeTrees.has(t)?seasonAt(t.x,t.z).autumn:0;
    const record={tree:t,ground,rotation,wash,dye,bambooWash:bamboo?wash:0,detailStart,reach,tint};
    if(bamboo && isNishiyamaTree(t)){
      record.bambooRow=bambooStands.length;
      record.cos=Math.cos(rotation);record.sin=Math.sin(rotation);
      record.bambooWash=-record.bambooRow-1;
      // Beyond this distance a complete painted crown includes the stems.
      // Stagger the handover between clumps before the last foliage fades.
      const stemRange=relief>.5?640:314;
      record.stemRangeSq=(stemRange*(.86+.04*(t.seed%97)/96))**2;
      bambooStands.push(record);
    }
    grove.trees.push(record);
    for(let i=cellAt(t.x-nearRadius);i<=cellAt(t.x+nearRadius);i++)
      for(let j=cellAt(t.z-nearRadius);j<=cellAt(t.z+nearRadius);j++){
        const cell=key(i,j);
        if(!cameraCells.has(cell))cameraCells.set(cell,new Uint16Array(TREE_FORM_COUNT));
        const count=++cameraCells.get(cell)[t.form];
        totals[t.form]=Math.max(totals[t.form],count);
      }
  }
  for(const grove of groves.values()){
    grove.centreY=(grove.floor+grove.top)*.5;
    grove.radius=Math.hypot(width*Math.SQRT1_2,(grove.top-grove.floor)*.5)
      +grove.reach+STEP+1;
  }
  const loader=new THREE.TextureLoader();
  function read(name) {
    const texture=loader.load(forestTexture(name));
    texture.colorSpace=THREE.SRGBColorSpace;
    texture.anisotropy=4;
    return texture;
  }
  // Keep the full-resolution geometry bake for both styles. The small palette
  // translates its original highlights into dilute ink without blurring twigs
  // or allocating another full crown texture on a phone.
  const washes=read('kyo-crown-washes');
  washes.generateMipmaps=false;washes.minFilter=THREE.LinearFilter;washes.anisotropy=1;
  const denseMaterial=forestMaterial(read('forest-sprays'));
  const footLevels={value:null};
  denseMaterial.defaultAttributeValues={bambooCulm:[0]};
  const heroView = {value:new THREE.Vector3()}, heroRadius = {value:new THREE.Vector2()};
  const twoSidedFoliage = denseMaterial.onBeforeCompile;
  denseMaterial.onBeforeCompile = shader => {
    twoSidedFoliage(shader);
    shader.uniforms.forestClock=clock;
    shader.uniforms.bambooFootLevels=footLevels;
    shader.uniforms.heroView=heroView;
    shader.uniforms.heroRadius=heroRadius;
    shader.uniforms.crownWashes={value:washes};
    shader.vertexShader=bambooFootGLSL+phaseDeclaration+'uniform float forestClock; attribute float leafDye,bambooCulm; varying float solidCulm; attribute vec4 crownStyle; varying vec3 canopyView,nearWash;\n'+shader.vertexShader.replace('#include <begin_vertex>',
      `#include <begin_vertex>
       vec3 root=instanceMatrix[3].xyz;
       ${crownVertex}
       solidCulm=crownStyle.y<0. && abs(bambooCulm)>.5?1.:0.;
       if(crownStyle.y<0. && bambooCulm>.5)transformed.y+=footDrop(-crownStyle.y-1.,bambooCulm);
       vec2 ray=cameraPosition.xz-root.xz;
       float aspect=step(abs(dot(ray,instanceMatrix[2].xz)),abs(dot(ray,instanceMatrix[0].xz)));
       float tint=1.;
       #ifdef USE_INSTANCING_COLOR
         tint=instanceColor.r;
       #endif
       nearWash=vec3((crownStyle.w+aspect*${TREE_FORM_COUNT}.)*2.,tint,
         inkTree*smoothstep(.57,.80,forestDistance/crownStyle.z));
       transformed.x+=.0055*pow(max(0.,position.y),1.6)*sin(root.x*.18+root.z*.12+forestClock*1.25+position.y*2.);
      `);
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
      brushProjection('instanceMatrix[1].y')+`
        canopyView=mvPosition.xyz;
        // Align depth with the upright crown painting as it takes over.
        // Otherwise a metre of relief at one crossing reads as a false ink
        // outline inside the leaves in the depth-based finishing pass.
        float start=mix(${fadeStart},${hillFadeStart},inkTree);
        float flatten=.96*smoothstep(start-.09,start+.025,forestDistance/crownStyle.z);
        if(inkTree>0. && solidCulm<.5 && flatten>0.) {
          vec2 toFoot=root.xz-cameraPosition.xz;
          vec2 toBranch=(instanceMatrix*vec4(transformed,1.)).xz-cameraPosition.xz;
          float along=dot(toFoot,toBranch);
          if(along>.1) {
            float depth=mix(1.,dot(toFoot,toFoot)/along,flatten);
            gl_Position.z=-projectionMatrix[2].z*gl_Position.w+projectionMatrix[3].z/depth;
          }
        }`);
    fade(shader,false);
    // Perspective-project the branch fragment onto the plane of the hero. Only
    // fragments in front of the body enter the softly feathered viewing cone.
    shader.fragmentShader=crownPalette+'\nvarying float solidCulm; uniform vec3 heroView; uniform vec2 heroRadius; varying vec3 canopyView,nearWash;\n'+
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if(kaedeInk!=0.) diffuseColor.rgb=kaedeWash(diffuseColor.rgb,kaedeInk,treeLeaf);
        if(inkTree>0.) {
          // Near the footpath each folded spray carries a wash. Bark and the
          // broken margins of the foliage take the darkest brush pressure.
          float tone=dot(diffuseColor.rgb,vec3(.28,.56,.16));
          float lift=smoothstep(.025,.27,tone);
          vec3 ink=vec3(.020,.026,.016), leaf=vec3(.235,.266,.156);
          vec3 wash=mix(ink,leaf,.09+.83*lift);
          float fringe=1.-smoothstep(.36,.80,diffuseColor.a);
          vec3 bark=mix(vec3(.026,.024,.020),vec3(.30,.25,.17),lift);
          // A dilute green wash follows the jointed bamboo culms under the leaves.
          vec3 culm=mix(vec3(.046,.064,.038),vec3(.35,.41,.22),lift);
          bark=mix(bark,culm,inkBamboo);
          vec3 pigment=mix(bark, wash*(1.-.52*fringe),treeLeaf);
          if(nearWash.z>0.) {
            // Approximate the atlas bake's diffuse exposure before looking up
            // this form's wash. Preserve the live spray and twig coverage.
            vec3 baked=diffuseColor.rgb*(.83/nearWash.y);
            vec3 print=crownWash(baked,treeLeaf,nearWash.x)*nearWash.y*(.89+.11*diffuseColor.a);
            pigment=mix(pigment,print,nearWash.z);
          }
          diffuseColor.rgb=mix(diffuseColor.rgb,pigment,inkTree);
        }
      `).replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        normal=normalize(mix(normal,viewMatrix[1].xyz,nearWash.z));
      `).replace('#include <opaque_fragment>', `
        // A low spray touching the chase camera dissolves before its leaf card
        // fills the screen. The trunk and the high canopy still frame the path.
        float cameraLeaf=inkTree*treeLeaf*(1.-smoothstep(.45,3.4,-canopyView.z));
        if(screenSeed<cameraLeaf) discard;
        float foreground=smoothstep(-.03,.33,canopyView.z-heroView.z);
        if(foreground>0. && heroView.z<0.) {
          vec2 offset=canopyView.xy*(heroView.z/min(-.001,canopyView.z))-heroView.xy;
          float contour=length(offset/heroRadius);
          float clearSight=(1.-smoothstep(.91,1.68+.32*inkTree,contour))*foreground;
          if(screenSeed<clearSight) discard;
        }
        #include <opaque_fragment>
      `);
  };
  const near = [];
  for (let i=0; i<TREE_FORM_COUNT; i++) {
    const shape=forestGeometry(i,false,false,null,boughs?.get(i));
    shape.setAttribute('leafDye',new THREE.InstancedBufferAttribute(new Float32Array(totals[i]),1).setUsage(THREE.DynamicDrawUsage));
    if(shape.userData.culms)markCulms(shape);
    shape.setAttribute('crownStyle',new THREE.InstancedBufferAttribute(new Float32Array(totals[i]*4),4)
      .setUsage(THREE.DynamicDrawUsage));
    const mesh=new THREE.InstancedMesh(shape,denseMaterial,totals[i]);
    mesh.userData.timberForm=i;
    mesh.userData.timberRecord=t=>groves.get(key(cellAt(t.x),cellAt(t.z)))?.trees.find(r=>r.tree===t);
    mesh.name='Grove • '+i;
    mesh.count=0;mesh.frustumCulled=false;mesh.receiveShadow=true;
    mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    scene.add(mesh);
    near.push(mesh);
    yield;
  }
  const bambooCulms=prepareBambooCulms(scene,bambooStands,near,footLevels);
  // Two orthogonal baked views of each 3D crown occupy a single atlas. Each
  // far tree costs two triangles and samples the same local weather lighting.
  const geo = new THREE.InstancedBufferGeometry();
  const plane = new THREE.PlaneGeometry(1,1);
  geo.index=plane.index;geo.attributes={...plane.attributes};
  const roots = new THREE.InstancedBufferAttribute(new Float32Array(trees.length*4),4);
  const forms = new THREE.InstancedBufferAttribute(new Float32Array(trees.length*4),4);
  const styles = new THREE.InstancedBufferAttribute(new Float32Array(trees.length*3),3);
  const dyes = new THREE.InstancedBufferAttribute(new Float32Array(trees.length),1);
  for(const attribute of [roots,forms,styles,dyes]) attribute.setUsage(THREE.DynamicDrawUsage);
  geo.setAttribute('leafDye',dyes);
  geo.setAttribute('rootHeight',roots);
  geo.setAttribute('treeForm',forms);
  geo.setAttribute('crownStyle',styles);
  const farMaterial=new THREE.MeshLambertMaterial({map:read('forest-crowns'),alphaTest:.30,side:THREE.FrontSide});
  farMaterial.onBeforeCompile=shader=>{
    shader.uniforms.crownWashes={value:washes};
    shader.vertexShader=phaseDeclaration+'attribute float leafDye; attribute vec4 rootHeight,treeForm; attribute vec3 crownStyle; varying float forestTint,washRow,horizonFade;\n'+
      shader.vertexShader.replace('#include <beginnormal_vertex>','#include <beginnormal_vertex>\nobjectNormal=vec3(0.,1.,0.);').replace('#include <begin_vertex>',`
        vec3 root=rootHeight.xyz;
        ${crownVertex}
        horizonFade=smoothstep(treeForm.w*.90,treeForm.w,forestDistance);
        vec2 ray=normalize(cameraPosition.xz-root.xz+vec2(.0001));
        vec3 right=vec3(ray.y,0.,-ray.x);
        vec3 transformed=root+(right*(position.x*1.8)+vec3(0.,position.y*1.50+.58,0.))*rootHeight.w;
        float quarter=floor((atan(ray.x,ray.y)-treeForm.y)*.63661977+.5);
        float aspect=mod(quarter,2.);
        float u=mod(quarter,4.)>1.5 ? 1.-uv.x : uv.x;
        // The spare four views contain only the branches and bamboo leaves.
        float tile=treeForm.x+(crownStyle.y<0.?4.:0.);
        vMapUv=(vec2(mod(tile,8.)+aspect*8.,7.-floor(tile/8.))+vec2(u,uv.y))/vec2(16.,8.);
        forestTint=treeForm.z;
        washRow=(treeForm.x+aspect*${TREE_FORM_COUNT}.)*2.;
      `).replace('#include <project_vertex>',brushProjection('rootHeight.w'));
    shader.fragmentShader=crownPalette+'\nvarying float forestTint,washRow,horizonFade;\n'+
      shader.fragmentShader.replace('#include <map_fragment>', `
        vec4 crown=texture2D(map,vMapUv);
        if(kaedeInk!=0.) {
          // Separate red blades from umber branches in the baked crown.
          float chroma=1.-crown.g/max(.001,crown.r);
          crown.rgb=kaedeWash(crown.rgb,kaedeInk,smoothstep(.49,.76,chroma));
        }
        if(inkTree>0.) {
          float leaf=smoothstep(.82,.99,(crown.g+.0001)/(crown.r+.0001));
          vec3 wash=crownWash(crown.rgb,leaf,washRow);
          crown.rgb=mix(crown.rgb,wash*(.89+.11*crown.a),inkTree);
        }
        diffuseColor*=crown;
      `).replace('#include <color_fragment>',
      `#include <color_fragment>
        diffuseColor.rgb*=forestTint;
        // At town scale, isolated crowns and bamboo sprays share a little of
        // the ground wash. The translucent ink still carries the branch shape.
        float distantInk=inkTree*smoothstep(75.,235.,forestDistance);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.206,.248,.17),
          distantInk*(.14+.085*inkBamboo));
      `);
    fade(shader,true);
  };
  const distant = new THREE.Mesh(geo,farMaterial);
  distant.frustumCulled=false;distant.name='Distant tree crowns';scene.add(distant);
  const transform=new THREE.Object3D(), tint=new THREE.Color();
  const view=new THREE.Frustum(),projection=new THREE.Matrix4(),crown=new THREE.Sphere();
  const lastRotation=new THREE.Quaternion();
  let lastX=Infinity,lastY=Infinity,lastZ=Infinity,lastZoom=0,lastAspect=0,lastProfile,lastTimber;
  return function updateForest(camera, player, profile=SCENERY_PROFILES[DEFAULT_SCENERY_QUALITY]) {
    const eye=camera.position;
    const scale=player.buffs.full>0 ? 1.28 : 1;
    const ride=player.mount==='bike' ? .9 : player.mount==='turtle' ? .52 : 0;
    const pull=player.airStretch || 0;
    const height=scale*(.84+.57*pull)*(player.activity==='sleep' ? .74 : 1);
    const y=player.y+ride+height-(player.activity==='bath' ? .45 : 0);
    heroView.value.set(eye.x+wrapDelta(player.x-eye.x),y,eye.z+wrapDelta(player.z-eye.z))
      .applyMatrix4(camera.matrixWorldInverse);
    heroRadius.value.set(scale*(1.17-.18*pull),height+.29);
    const zoom=camera.projectionMatrix.elements[5],aspect=camera.projectionMatrix.elements[0];
    if ((eye.x-lastX)**2+(eye.y-lastY)**2+(eye.z-lastZ)**2<STEP*STEP &&
        Math.abs(lastRotation.dot(camera.quaternion))>.9999 && zoom===lastZoom && aspect===lastAspect && profile===lastProfile && lastTimber===timberRevision())return;
    lastTimber=timberRevision();
    lastProfile=profile;
    lastZoom=zoom;lastAspect=aspect;lastRotation.copy(camera.quaternion);
    view.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    lastX=eye.x;lastY=eye.y;lastZ=eye.z;
    for (const mesh of near) mesh.count=0;
    bambooCulms.reset();
    let used=0;
    const range=profile.treeRange,rangeSq=range*range;
    for(const grove of groves.values()){
      const gx=wrapDelta(grove.x-eye.x),gz=wrapDelta(grove.z-eye.z);
      const edgeX=Math.max(0,Math.abs(gx)-width/2),edgeZ=Math.max(0,Math.abs(gz)-width/2);
      if(edgeX*edgeX+edgeZ*edgeZ>rangeSq)continue;
      // Reject whole hillside stands before checking thousands of individual
      // crowns. Include the same movement/rotation tolerance as the leaf test.
      crown.center.set(eye.x+gx,grove.centreY,eye.z+gz);
      crown.radius=grove.radius+range*.031;
      if(!view.intersectsSphere(crown))continue;
      for(const record of grove.trees) {
        const {tree,ground,rotation,wash,dye,bambooWash,tint:brightness}=record;
        const dx=wrapDelta(tree.x-eye.x), dz=wrapDelta(tree.z-eye.z);
        const d2=dx*dx+dz*dz+(ground-eye.y)**2;
        if(d2>rangeSq || isTimberHidden(tree)) continue;
        const x=eye.x+dx,z=eye.z+dz;
        crown.center.set(x,ground+.58*tree.h,z);
        // Include the whole baked crown, a camera stride, and the permitted
        // turn between updates. A newly visible branch cannot pop at the edge.
        crown.radius=tree.h*1.2+STEP+1+Math.sqrt(d2)*.031;
        if(!view.intersectsSphere(crown))continue;
        const reach=record.reach*profile.detailScale;
        const detailStart=record.detailStart*profile.detailScale;
        if(d2<(reach+STEP+1)**2) {
          const mesh=near[tree.form], idx=mesh.count++;
          transform.position.set(x,ground,z);transform.rotation.y=rotation;transform.scale.setScalar(tree.h);
          transform.updateMatrix();mesh.setMatrixAt(idx,transform.matrix);
          mesh.setColorAt(idx,tint.setRGB(brightness,brightness,brightness));
          mesh.geometry.attributes.crownStyle.setXYZW(idx,wash,bambooWash,reach,tree.form);
          mesh.geometry.attributes.leafDye.setX(idx,dye);
        }
        if(d2>(detailStart-STEP-1)**2) {
          let farBambooWash=bambooWash;
          if(bambooWash<0){
            if(d2<record.stemRangeSq)bambooCulms.add(record,x,z);
            else farBambooWash=1;
          }
          roots.setXYZW(used,x,ground,z,tree.h);
          forms.setXYZW(used,tree.form,rotation%(Math.PI*2),brightness,range);
          styles.setXYZ(used,wash,farBambooWash,reach);dyes.setX(used,dye);used++;
        }
      }
    }
    for(const mesh of near) {
      mesh.visible=mesh.count>0;
      if(!mesh.visible) continue;
      mesh.instanceMatrix.clearUpdateRanges();mesh.instanceMatrix.addUpdateRange(0,16*mesh.count);
      mesh.instanceMatrix.needsUpdate=true;
      mesh.instanceColor.clearUpdateRanges();mesh.instanceColor.addUpdateRange(0,3*mesh.count);
      mesh.instanceColor.needsUpdate=true;
      for(const attr of [mesh.geometry.attributes.crownStyle,mesh.geometry.attributes.leafDye]){
        attr.clearUpdateRanges();attr.addUpdateRange(0,attr.itemSize*mesh.count);attr.needsUpdate=true;
      }
    }
    bambooCulms.flush();
    geo.instanceCount=used;
    for(const attribute of [roots,forms,styles,dyes]){
      attribute.clearUpdateRanges();attribute.addUpdateRange(0,attribute.itemSize*used);
      attribute.needsUpdate=true;
    }
  };
}
