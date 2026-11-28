import { Box3, Group, Mesh, Vector3 } from './vendor/three.module.min.js';
import { SCENES } from './mochiyori-story.js';
import { makeCookingServing } from './living-craft-art.js';
import { homesteadFinish } from './homestead-pigment.js';
import { hokoraCarpentry } from './kaede-hokora-mesh.js';
import { regionalVessel } from './story-tableware.js';
import { groundHeight, staticVolumeAt } from './terrain.js';
import { createTastingRig, easeTaste } from './p5-tasting-rig.js';

const tasteDuration=3.85, biteTime=2.21;
const canceled=() => ({ok:false,reason:'お餅を手元に戻しました。'});
const lostPlace=() => ({ok:false,reason:'試食台を置ける場所で、工房の方にお声がけください。'});

function standGeometry(height,width,depth) {
  const work=hokoraCarpentry(), w=width/2,d=depth/2;
  work.box('wood','#aa8255',[0,height-.018,0],[width,.036,depth],{bevel:.008});
  for(const z of [-d+.034,d-.034]){
    work.box('wood','#715034',[0,height-.085,z],[width-.046,.079,.044],{bevel:.007});
    for (const x of [-w+.052,w-.052]){
      work.beam('wood','#826143',[x*1.05,.008,z*1.08],[x,height-.026,z],.06,.06,{bevel:.009});
    }
  }
  if(height>.40)for(const x of [-w+.052,w-.052]){
    work.box('wood','#795538',[x,.24,0],[.048,.049,depth-.09],{bevel:.006});
  }
  return work.finish();
}

const rayPoint=new Vector3();
function clearShot(eye,focus) {
  for(let fraction=0;fraction<.95;fraction+=.045) {
    const p=rayPoint.copy(eye).lerp(focus,fraction);
    if(staticVolumeAt(p.x,p.z,p.y-.10,.10,.21))return false;
  }
  return true;
}

function cameraShot(camera,actor,dish,bounds) {
  const size=bounds.getSize(new Vector3());
  const focus=new Vector3().copy(dish).lerp(bounds.getCenter(new Vector3()),camera.aspect<1?.32:.46);
  focus.y=Math.max(focus.y,bounds.min.y+size.y*.55);
  const fov=camera.aspect<1 ? 44 : 35, radius=Math.max(2.25,size.y*1.90,size.z*(camera.aspect<1?2.30:1.45));
  for (const angle of [.93,-.94,.72,-.69,1.18,-1.17]) for(const distance of [radius,radius*.83]) {
    const yaw=actor.rotation.y+angle;
    const eye=new Vector3(focus.x+Math.sin(yaw)*distance,focus.y+.45,focus.z+Math.cos(yaw)*distance);
    if(clearShot(eye,focus))return {eye,focus,fov,aspect:camera.aspect};
  }
  return null;
}

export function createRegionalTastingView({scene,camera,dialog,actorFor,enter,draw,leave}) {
  let run=null;
  const overlay=document.createElement('section');
  overlay.className='cook-view';
  overlay.innerHTML='<header class="cook-heading"><div><span class="cook-place"></span><h2 id="tasting-title"></h2></div><button type="button" data-tasting-back>試食をやめる</button></header>'+
    '<div class="cook-strip"><div class="cook-step" role="status"></div><div class="cook-progress" aria-hidden="true"><i></i></div></div>';
  const back=overlay.querySelector('button'), name=overlay.querySelector('.cook-place');
  const title=overlay.querySelector('h2'), line=overlay.querySelector('.cook-step'), bar=overlay.querySelector('i');

  function finish(returnToBook) {
    const current=run;
    if(!current)return;
    run=null;
    current.rig.release();
    current.display.removeFromParent();
    current.geometry.dispose();
    current.meal.traverse(n=>n.geometry?.dispose());
    overlay.remove();
    delete dialog.dataset.tasting;
    delete dialog.dataset.performance;
    dialog.setAttribute('aria-labelledby','dialog-title');
    if(dialog.open)dialog.dataset.living='';
    document.getElementById('stage').classList.remove('performing');
    leave();
    if(returnToBook)current.done(current.result ?? canceled());
  }

  function render() {
    if(run.shot.aspect!==camera.aspect)run.shot=cameraShot(camera,run.actor,run.rig.focus,run.bounds) ?? run.shot;
    const { elapsed,shot,rig }=run;
    const k=easeTaste(elapsed/tasteDuration);
    camera.position.copy(shot.eye).lerp(shot.focus,k*.045);
    camera.lookAt(shot.focus);
    if(camera.fov!==shot.fov){camera.fov=shot.fov;camera.updateProjectionMatrix();}
    draw(() => rig.apply(elapsed));
    const wording=elapsed<.53?'お餅を試食台へ':elapsed<2.12?'餅を確かめる':elapsed<2.75?'ひと口味わう':'味と香りを確かめる';
    if(line.textContent!==wording)line.textContent=wording;
    bar.style.transform='scaleX('+Math.min(1,elapsed/tasteDuration)+')';
    if(elapsed>=biteTime && !run.result) {
      run.result=run.commit();
      if(!run.result.ok){finish(true);return;}
      back.textContent='暮らし帖へ戻る';
    }
    if(elapsed>=tasteDuration)finish(true);
  }

  function drawFrame() {
    try { render(); } catch(error){
      console.error('試食を続けられませんでした。',error);
      if(run){run.result??={ok:false,reason:'試食を中断しました。お餅は手元にあります。'};finish(true);}
    }
  }

  function start({npc,recipe,site,commit,done}) {
    if(run || !dialog.open)return false;
    const actor=actorFor(npc.id);
    if(!actor?.visible){done(lostPlace());return false;}
    actor.updateWorldMatrix(true,true);
    const food=makeCookingServing(recipe.draft);
    if(food.skin.morphTargetInfluences)food.skin.morphTargetInfluences[0]=1;
    const meal=food.group;
    const box=new Box3().setFromObject(meal), measures=box.getSize(new Vector3());
    meal.scale.setScalar(Math.min(1,.255/Math.max(measures.x,measures.z)));
    const discard=() => meal.traverse(n=>n.geometry?.dispose());
    const bounds=new Box3().setFromObject(actor);
    const rig=createTastingRig(actor,npc.species,meal);
    if(!rig){discard();done(lostPlace());return false;}
    const plate=regionalVessel(SCENES.findIndex(s=>s.region===site.region)+1);
    plate.scale.setScalar(.63);
    plate.position.copy(rig.standAt);
    plate.position.y-=.63*plate.userData.floor;
    plate.rotation.y=actor.rotation.y;
    const {x,z}=plate.position, floor=groundHeight(x,z,actor.position.y+.08);
    const height=plate.position.y-floor;
    const shot=cameraShot(camera,actor,rig.focus,bounds);
    if(!shot || height<.13 || height>2.08 || staticVolumeAt(x,z,floor+.034,.22,height-.045)){
      discard();rig.release();done(lostPlace());return false;
    }

    const geometry=standGeometry(height,.48,.43), stand=new Mesh(geometry,homesteadFinish()), display=new Group();
    stand.position.set(x,floor,z);
    stand.rotation.y=actor.rotation.y;
    stand.receiveShadow=stand.castShadow=true;
    display.add(stand,plate,meal);
    scene.add(display);
    run={actor,bounds,rig,display,meal,geometry,shot,elapsed:0,last:null,commit,done,result:null};
    name.textContent=npc.name+'の試食';
    title.textContent=recipe.name;
    back.textContent='試食をやめる';
    delete dialog.dataset.living;
    dialog.dataset.performance='';
    dialog.dataset.tasting='';
    dialog.setAttribute('aria-labelledby','tasting-title');
    dialog.append(overlay);
    document.getElementById('stage').classList.add('performing');
    enter();
    drawFrame();
    back.focus({preventScroll:true});
    return true;
  }

  function frame(now) {
    if(!run)return;
    if(run.last!==null && now-run.last<1000/60-.6)return;
    const dt=run.last===null ? 0 : Math.min(.15,(now-run.last)/1000);
    run.last=now;
    run.elapsed+=dt;
    drawFrame();
  }
  back.onclick=()=>finish(true);
  dialog.addEventListener('cancel',event=>{
    if(run){event.preventDefault();finish(true);}
  });
  return { start, frame, close:()=>finish(false), resetClock(){ if(run)run.last=null; }, get active(){return !!run;} };
}
