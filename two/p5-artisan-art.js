import { ARTISANS } from './p5-artisans.js';
import { wardrobe } from './story-attire.js';
import { createStoryCharacter, createStoryTool, poseStoryCharacter, storyTool } from './story-models.js';
import { Mesh, MeshBasicMaterial, Vector3 } from './vendor/three.module.min.js';
import { regionalGeometry } from './p5-build-art.js';
import { homesteadFinish } from './homestead-pigment.js';

const invisiblePaper=new MeshBasicMaterial({visible:false});

function personalPigment(actor,partName,color) {
  const part=actor.getObjectByName(partName);
  if(!part?.material)return;
  const original=part.material, material=original.clone();
  material.onBeforeCompile=original.onBeforeCompile;
  material.customProgramCacheKey=original.customProgramCacheKey;
  material.color.set(color);
  part.material=material;
}

function seaCraft(npc,actor) {
  if(npc.id==='p5.npc.ryugu-tamao') {
    // The existing fin and cooling fan remain intact. A real regional shell
    // dish follows the free fin; the kitchen has its own rose/sage pigments.
    personalPigment(actor,'bream-body','#f2d8cc');
    personalPigment(actor,'bream-fan','#c6ded0');
    const dish=new Mesh(regionalGeometry('p5.ryugu.r1.work'),homesteadFinish());
    dish.name='珠緒の冷やし器';dish.scale.setScalar(.44);
    dish.position.set(.45,.12,-.13);dish.castShadow=dish.receiveShadow=true;
    actor.getObjectByName('bream-fin').add(dish);
  } else if(npc.id==='p5.npc.ryugu-ruru') {
    personalPigment(actor,'octopus-mantle','#cce1d6');
    const paper=actor.getObjectByName('octopus-paper');
    // Keep the authored grasp and brush contact, but paint the actual regional
    // tide-pattern tray instead of reusing the story scribe's written letter.
    paper.material=invisiblePaper;
    actor.traverse(part=>{if(part.name.startsWith('scribe-stroke-'))part.visible=false;});
    const tray=new Mesh(regionalGeometry('p5.ryugu.r4.work'),homesteadFinish());
    tray.name='瑠々の潮紋盆';tray.scale.setScalar(.82);
    tray.position.set(-.47,-.28,.52);
    tray.quaternion.setFromUnitVectors(new Vector3(0,1,0),new Vector3(-.219,.344,.913).normalize());
    tray.castShadow=tray.receiveShadow=true;paper.add(tray);
  } else if(npc.id==='p5.npc.ryugu-shiohari') {
    personalPigment(actor,'turtle-shell','#d0dfce');
  }
}

// These are new identities. Only their own name keys join the same authored
// textile atlas, tailored garments and occupational tool library used in town.
// No story resident's garment, texture or material is changed.
for (const npc of Object.values(ARTISANS)) {
  const {swatch,cut,carry,dye}=npc.look;
  wardrobe[npc.name]=Object.freeze([swatch,cut,carry,dye]);
}

function replaceHeldTool(actor,side,role,index) {
  const held=storyTool(actor,side);
  const source=createStoryTool(role,index);
  const mesh=source.children.find(part=>part.isMesh);
  if(!held?.isMesh || !mesh) return;
  // Retain the original grip binding, so gifting/tasting can holster this tool.
  // The shared geometry belongs to the existing tool library; do not dispose it.
  held.geometry=mesh.geometry;
  held.material=mesh.material;
  held.position.set(0,0,0);
  held.rotation.set(0,0,0);
  held.scale.set(1,1,1);
  held.name=side==='right'?'汐梁の墨差し':'汐梁の納まり図';
}

export function createRegionalCharacter(npc) {
  const actor=createStoryCharacter(npc);
  if(!ARTISANS[npc.id])return actor;
  actor.userData.artisanId=npc.id;
  actor.userData.artisanTrack=npc.track;
  actor.userData.artisanAppearance=`${npc.species}/${npc.look.swatch}/${npc.look.cut}/${npc.look.carry}/${npc.look.dye}`;
  seaCraft(npc,actor);
  if(npc.id==='p5.npc.ryugu-shiohari') {
    // Keep the existing sea-turtle anatomy and wrist bindings. This resident
    // studies a measured plan; the story character's drum remains his own.
    const drum=actor.getObjectByName('turtle-drum');
    if(drum)drum.visible=false;
    replaceHeldTool(actor,'right','scribe',0);
    replaceHeldTool(actor,'left','scribe',1);
  }
  return actor;
}

export function poseRegionalCharacter(actor,time,engaged=false,action=null) {
  // A gentle inspection gesture for the turtle carpenter replaces the brisk
  // drummer's beat. The anatomical rig and held-tool contact remain unchanged.
  const id=actor.userData.artisanId;
  const sample=id==='p5.npc.ryugu-shiohari' ? .14*Math.sin(time*.65) :
    id==='p5.npc.ryugu-tamao' ? .25*Math.sin(time*.55) : time;
  poseStoryCharacter(actor,sample,engaged,action);
}
