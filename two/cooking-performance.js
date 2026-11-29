import { Vector3 } from './vendor/three.module.min.js';
import { createCookingStage } from './cooking-stage.js';
import {createCaptionedCookingScore} from './cooking-instructions.js';
export {createCaptionedCookingScore};
import { createCookingPerformer } from './cooking-performer.js';
import { fitCookingGrip } from './cooking-grip.js';
import { createCookingProps } from './cooking-props.js';
import { createActionSkipButton } from './action-skip.js';

// Commit the recipe only after the cook sets down the last serving.
export function createCookingPerformance({scene, camera, dialog, player, enter, draw, leave, playSound}) {
  const overlay = document.createElement('section');
  overlay.className = 'cook-view';
  overlay.innerHTML = '<div class="action-caption"><span class="cook-place"></span><h2 id="cook-title"></h2><div class="cook-step" role="status"></div></div>';
  const step = overlay.querySelector('.cook-step');
  const skipButton = createActionSkipButton(skip);overlay.append(skipButton);
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const startPoint = new Vector3();
  let run = null;

  function finish(outcome) {
    const current = run;
    if (!current) return;
    run = null;
    try {
      current.performer?.dispose();
      current.props?.dispose();
    } finally {
      current.stage?.dispose();
      overlay.remove();
      delete dialog.dataset.performance;
      delete dialog.dataset.cooking;
      dialog.setAttribute('aria-labelledby','dialog-title');
      if (dialog.open) dialog.dataset.living = '';
      document.getElementById('stage').classList.remove('performing');
      if (current.entered) leave();
    }
    if (outcome === 'complete') current.complete();
    if (outcome === 'back') current.back();
  }

  function render(dt, cut = false) {
    const {stage, performer, props, score, elapsed, closeUp} = run;
    const pose = score.sample(elapsed);
    const frame = fitCookingGrip(pose,performer.update(pose));
    props.update(frame);
    stage.positionCamera(camera,frame,{detail:closeUp,reducedMotion:reduced.matches,dt,cut});
    draw(dt);
    run.aspect = camera.aspect;
    if (step.textContent !== frame.label) step.textContent = frame.label;
  }

  function start({site, draft, name, complete, back, observation=false, teacherName=''}) {
    if (run || !site || !dialog.open) return false;
    run = {complete, back, elapsed:0, last:null, cue:0, closeUp:false, entered:false};
    try {
      const stage = run.stage = createCookingStage(scene,site);
      stage.group.updateWorldMatrix(true,false);
      stage.group.worldToLocal(startPoint.set(player.x,player.y,player.z));
      run.score = createCaptionedCookingScore(draft,stage.layout,{
        start:startPoint.toArray(), heading:player.heading - stage.group.rotation.y, mode:player.mode, full:player.buffs?.full>0,
      });
      run.performer = createCookingPerformer(stage.group,player);
      run.props = createCookingProps(draft,run.score.cookware,site.cookware);
      stage.group.add(run.props.group);
      overlay.querySelector('.cook-place').textContent = site.name+(observation?'　'+(teacherName?teacherName+'の':'')+'手本を見学':'');
      overlay.querySelector('#cook-title').textContent = name;
      step.textContent = '';
      delete dialog.dataset.living;
      dialog.dataset.performance = '';
      dialog.dataset.cooking = '';
      dialog.setAttribute('aria-labelledby','cook-title');
      dialog.append(overlay);
      document.getElementById('stage').classList.add('performing');
      run.entered = true;
      enter();
      render(0);
      skipButton.focus({preventScroll:true});
      return true;
    } catch (error) {
      console.error('餅作りの描画を開始できませんでした。',error);
      finish('abort');
      return false;
    }
  }

  function frame(now) {
    if (!run) return;
    if (run.last !== null && run.aspect === camera.aspect && now-run.last < 1000/60-.6) return;
    const dt = run.last === null ? 0 : Math.min(.15, Math.max(0,(now-run.last)/1000));
    run.last = now;
    run.elapsed = Math.min(run.score.duration,run.elapsed+dt);
    const cues = run.score.cues;
    while (run.cue < cues.length && cues[run.cue].time <= run.elapsed) playSound(cues[run.cue++].name);
    try {
      render(dt);
    } catch (error) {
      console.error('餅作りの描画を続けられませんでした。',error);
      finish('back');
      return;
    }
    if (run.elapsed >= run.score.duration) finish('complete');
  }

  function skip(){if(run)finish('complete');}
  dialog.addEventListener('cancel',event => {
    if (!run) return;
    event.preventDefault();
    finish('back');
  });
  return {
    start, frame, skip, close:() => finish('abort'),
    resetClock() { if (run) run.last=null; },
    get active() {return Boolean(run);},
  };
}
