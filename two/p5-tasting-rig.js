import { Box3, Vector3 } from './vendor/three.module.min.js';
import { storyGrip, storyTool, poseStoryHands } from './story-hands.js';

// Mouth landmarks are local to the existing painted face, muzzle or beak.
const anatomy = {
  '兎':['head',[0,-.034,.421],.17,'right'],
  '蛙':['head',[0,-.058,.388],.19,'right'],
  '老蛙':['head',[0,-.058,.388],.19,'right'],
  '猿':['mask',[0,-.092,.322],.18,'right'],
  '猪':['mask',[0,-.085,.366],.40],
  '鹿':['mask',[0,.620,.825],.23],
  '牛':['head',[0,-.159,.733],.34],
  '亀':['turtleNeck',[0,.399,.765],.21],
  // Blunt bill endpoint of turtleProfile in ryugu-performers.js, in the
  // turtle-head mesh's own coordinates (its collar pivot is already applied).
  '海亀':['turtle-head',[.077,.153,.700],.14,'right'],
  '狐':['mask',[0,-.055,.365],.38],
  '鯛':['bream-body',[.020,.111,.889],.21],
  '蛸':['octopus-mantle',[0,-.277,.268],.07,'right'],
  '魚人':['head',[0,.092,.444],.22,'right'],
  '象':['head',[0,-.130,.428],.10,'right'],
};

export const easeTaste = n => {
  const t=Math.max(0,Math.min(1,n));
  return t*t*(3-2*t);
};

export function createTastingRig(actor,species,meal) {
  const entry=anatomy[species];
  if (!entry) return null;
  const [part, landmark, pitch, side]=entry;
  const head=actor.getObjectByName(part);
  if (!head) return null;
  const grip=side && storyGrip(actor,side), tool=grip ? storyTool(actor,side) : null;
  const savedTool=tool?.visible;
  const forward=new Vector3(0,0,1).transformDirection(actor.matrixWorld);
  const mouth=new Vector3(), handOrigin=new Vector3(), target=new Vector3(), held=new Vector3(), center=new Vector3();
  const originalScale=meal.scale.clone();
  const height=new Box3().setFromObject(meal).getSize(new Vector3()).y;
  const initialHead=head.rotation.clone(), initialActor=actor.rotation.clone();
  const initialPosition=actor.position.clone();
  const face = (nod, chew=0) => {
    if (species==='鯛') {
      // Bream tilt the body and fins together, about the shoulder.
      actor.rotation.copy(initialActor);actor.rotateX(pitch*nod+chew);
      actor.position.copy(initialPosition).addScaledVector(forward,-.93*Math.sin(pitch*nod));
      actor.position.y+=.93*(1-Math.cos(pitch*nod));
    } else {
      head.rotation.copy(initialHead);
      head.rotation.x+=pitch*nod+chew;
      head.rotation.y*=1-.76*nod;
    }
    actor.updateMatrixWorld(true);
    return head.localToWorld(mouth.fromArray(landmark));
  };
  face(1);
  // The front of the portion remains outside the skin up to the contact frame.
  const bite=mouth.clone().addScaledVector(forward,.069);
  bite.y-=height*.64;
  face(0);
  const standAt=bite.clone();
  if (grip) {
    if (tool) tool.visible=false;
    grip.getWorldPosition(handOrigin);
    standAt.copy(handOrigin).addScaledVector(forward,.103);
    standAt.y-=.065;
  }
  const sharedFoodOffset=.051;
  const lift = (position,weight=1) => {
    target.copy(position).addScaledVector(forward,-sharedFoodOffset);
    target.y-=height*.24;
    target.lerp(handOrigin,1-weight);
    poseStoryHands(actor,{[side]:target});
    grip.getWorldPosition(held).addScaledVector(forward,sharedFoodOffset);
    held.y+=height*.24;
    return held;
  };
  let usesGrip=Boolean(grip);
  if (grip) {
    // An animal's outstretched foreleg is never stretched to compensate for
    // an unreachable paw pose. From the short tray it can lean down instead.
    if (lift(bite).distanceTo(bite)>.115 || lift(standAt).distanceTo(standAt)>.105) {
      usesGrip=false;
      standAt.copy(bite);
      poseStoryHands(actor);
      if (tool) tool.visible=savedTool;
    }
  }

  function apply(elapsed) {
    const nibble=easeTaste((elapsed-1.11)/1.04), relax=easeTaste((elapsed-2.66)/.82);
    const chew=(elapsed>=2.20 && elapsed<3.15) ? .024*Math.sin((elapsed-2.20)*22)*(1-easeTaste((elapsed-2.92)/.23)) : 0;
    face(nibble*(1-relax),chew);
    center.copy(standAt);
    const taking=easeTaste((elapsed-.52)/.45), raising=easeTaste((elapsed-1.03)/1.09);
    if (usesGrip) {
      center.lerp(bite,raising);
      if (elapsed<2.58) {
        const contact=lift(center,taking);
        // During the reach the portion belongs to its plate. Lift is only
        // visible once the palm is on the serving.
        if (taking===1) center.copy(contact);
      } else {
        const reachDown=easeTaste((elapsed-2.58)/.57);
        lift(center.lerp(standAt,reachDown),1-easeTaste((elapsed-3.08)/.39));
      }
    }
    meal.position.copy(center);
    meal.rotation.y=initialActor.y+(usesGrip?.36*raising:0);
    const eaten=easeTaste((elapsed-2.13)/.24);
    if (usesGrip && (elapsed>=1.03 && elapsed<=2.37)) meal.position.addScaledVector(forward,-.043*eaten);
    meal.scale.copy(originalScale).multiplyScalar(1-.96*eaten);
    meal.visible=eaten<.998;
  }
  function release() {
    poseStoryHands(actor);
    head.rotation.copy(initialHead);
    actor.rotation.copy(initialActor);
    actor.position.copy(initialPosition);
    if(tool)tool.visible=savedTool;
    actor.updateMatrixWorld(true);
  }
  return {standAt,apply,release,focus:bite.clone(),usesGrip};
}
