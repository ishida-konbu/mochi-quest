import * as T from './vendor/three.module.min.js';
import {visibleWorkArea} from './build-craft-scene.js';
import {cookingLayout} from './cooking-stage.js';
import {benchFrame,worktopPoint,COOKING_BENCH} from './living-layout.js';

export function createWorkbenchView({scene,camera,canvas,dialog,enter,draw,leave}) {
  const cradle=new T.Group(),socket=new T.Group(),bounds=new T.Box3(),center=new T.Vector3(),size=new T.Vector3();
  cradle.add(socket);
  // A small pool of warm light keeps the sample readable in a night-time kitchen.
  const lamp=new T.PointLight(0xffebc8,1.7,2.5);
  const plane=document.createElement('section');
  plane.className='work-surface';plane.tabIndex=0;plane.setAttribute('aria-label','作業台の見本。左右の矢印で回転、上下の矢印で拡大・縮小');
  plane.innerHTML='<div class="work-caption"><small></small><strong></strong></div><div class="work-gestures"><small>台を押して仮置き</small><button type="button" data-work="turn" aria-label="見本を少し回す">回す</button><button type="button" data-work="near" aria-label="見本に近づく">＋</button><button type="button" data-work="far" aria-label="作業台を広く見る">−</button></div>';
  const title=plane.querySelector('strong'),location=plane.querySelector('small');
  let shown=null,frame=null,observer=null,queued=0,zoom=1,turn=0,drag=null,focusHeight=.075;
  const aim=new T.Vector3(),benchCentre=new T.Vector3(),ray=new T.Raycaster();
  const tablePlane=new T.Plane(new T.Vector3(0,1,0),0);
  let sideways=-.12,depth=.105,bearing=.27,tilt=.5;
  function placeOnBoard(){
    const c=Math.abs(Math.cos(turn)),sn=Math.abs(Math.sin(turn)),scale=socket.scale.x;
    const halfWidth=(size.x*c+size.z*sn)*scale/2,halfDepth=(size.z*c+size.x*sn)*scale/2;
    function within(value,min,max,pad){
      return 2*pad>=max-min?(min+max)*.5:T.MathUtils.clamp(value,min+pad,max-pad);
    }
    const u=within(sideways,COOKING_BENCH.left,.37,halfWidth);
    const v=within(depth,COOKING_BENCH.back,COOKING_BENCH.front,halfDepth);
    const spot=worktopPoint(frame,u,v);
    cradle.position.set(spot.x,benchCentre.y,spot.z);
  }
  function eye(distance,angle,pitch){
    return new T.Vector3(Math.sin(angle)*Math.cos(pitch),Math.sin(pitch),Math.cos(angle)*Math.cos(pitch)).multiplyScalar(distance).add(aim);
  }
  function selectView(){
    const distance=camera.position.distanceTo(aim);
    const clear=visibleWorkArea(scene,cradle,aim,undefined,distance+1,true);
    const side=new T.Vector3(Math.cos(frame.yaw),0,-Math.sin(frame.yaw)).multiplyScalar(.19);
    const checks=[aim,aim.clone().add(side),aim.clone().sub(side)];
    let best=-1;
    for(const pitch of [.5,.75,.95])for(const angle of [.27,-.45,.72,-.9,1.5,-1.5,Math.PI]){
      const pos=eye(distance,frame.yaw+angle,pitch);
      const score=checks.filter(p=>clear(p,pos)).length;
      if(score>best){bearing=angle;tilt=pitch;best=score;}
      if(score===checks.length)return;
    }
  }
  function paint() {
    if(!shown)return;
    const a=canvas.getBoundingClientRect(),v=plane.getBoundingClientRect();
    if(!a.width||!v.width||!v.height)return;
    camera.aspect=a.width/a.height;camera.fov=44;
    const tangent=Math.tan(camera.fov*Math.PI/360);
    const distance=zoom*Math.max(.99/(2*tangent*camera.aspect*v.width/a.width),.72/(2*tangent*v.height/a.height));
    aim.copy(benchCentre);aim.y+=focusHeight;
    camera.position.copy(eye(distance,frame.yaw+bearing,tilt));
    camera.lookAt(aim);
    camera.setViewOffset(a.width,a.height,a.left+a.width/2-v.left-v.width/2,a.top+a.height/2-v.top-v.height/2,a.width,a.height);
    camera.updateProjectionMatrix();camera.updateMatrixWorld();
    placeOnBoard();
    cradle.rotation.y=frame.yaw+turn;cradle.updateMatrixWorld(true);
    draw(shown.site,benchCentre);
  }
  function requestPaint() {
    if(!queued)queued=requestAnimationFrame(()=>{queued=0;paint();});
  }
  function changeZoom(factor){zoom=T.MathUtils.clamp(zoom*factor,.60,1.45);requestPaint();}
  plane.addEventListener('click',e=>{
    const act=e.target.closest('button')?.dataset.work;
    if(act==='turn'){turn+=Math.PI/6;requestPaint();}
    if(act==='near'||act==='far')changeZoom(act === 'near' ? .85 : 1/.85);
  });
  plane.addEventListener('wheel',e=>{e.preventDefault();changeZoom(e.deltaY < 0 ? .90 : 1/.90);},{passive:false});
  plane.addEventListener('keydown',e=>{
    if(!['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key))return;
    e.preventDefault();e.stopPropagation();
    if(e.key==='ArrowUp'||e.key==='ArrowDown')changeZoom(e.key === 'ArrowUp' ? .9 : 1/.9);
    else {turn+=e.key === 'ArrowRight' ? .25 : -.25;requestPaint();}
  });
  plane.addEventListener('pointerdown',e=>{
    if(e.target.closest('button')||!e.isPrimary||e.button!==0)return;
    plane.setPointerCapture(e.pointerId);drag={id:e.pointerId,x:e.clientX,downX:e.clientX,downY:e.clientY};plane.focus({preventScroll:true});
  });
  plane.addEventListener('pointermove',e=>{
    if(!drag||drag.id!==e.pointerId)return;
    turn+=(e.clientX-drag.x)*.015;drag.x=e.clientX;requestPaint();
  });
  plane.addEventListener('pointerup',e=>{
    if(!drag||drag.id!==e.pointerId||Math.hypot(e.clientX-drag.downX,e.clientY-drag.downY)>5||!shown)return;
    const a=canvas.getBoundingClientRect();
    ray.setFromCamera({x:2*(e.clientX-a.left)/a.width-1,y:1-2*(e.clientY-a.top)/a.height},camera);
    const hit=new T.Vector3();
    tablePlane.constant=-benchCentre.y;
    if(!ray.ray.intersectPlane(tablePlane,hit))return;
    const dx=hit.x-frame.x,dz=hit.z-frame.z,c=Math.cos(frame.yaw),sn=Math.sin(frame.yaw);
    const u=dx*c-dz*sn,v=dx*sn+dz*c;
    if(u<COOKING_BENCH.left||u>COOKING_BENCH.right||v<COOKING_BENCH.back||v>COOKING_BENCH.front)return;
    // The other end of this worktop holds the fixed hand-water bowl.
    sideways=u;depth=v;requestPaint();
  });
  plane.addEventListener('lostpointercapture',()=>{drag=null;});
  function removeModel(){
    if(!shown)return;
    shown.model.removeFromParent();
    shown.model.userData.dispose?.();
  }
  function clear(){
    if(!shown)return;
    cancelAnimationFrame(queued);queued=0;observer?.disconnect();observer=null;
    removeModel();shown=null;frame=null;drag=null;
    cradle.removeFromParent();lamp.removeFromParent();plane.remove();delete dialog.dataset.workbench;
    leave();
  }
  function show(next){
    const layout=next.site&&cookingLayout(next.site);
    if(!layout||!next.model||!dialog.open){clear();return false;}
    const first=!shown;
    const moved=first || shown.site.id!==next.site.id || shown.kind!==next.kind;
    if(moved){turn=0;zoom=1;sideways=-.12;depth=.105;bearing=.27;tilt=.5;}
    if(shown && shown.model!==next.model)removeModel();
    shown=next;frame=benchFrame(layout);
    socket.position.set(0,0,0);socket.scale.setScalar(1);
    socket.add(next.model);next.model.updateMatrix();bounds.makeEmpty();
    // Measure in the sample's local frame, independent of its previous placement in the world.
    const local=new T.Matrix4(),inv=new T.Matrix4(),part=new T.Box3();
    socket.updateWorldMatrix(true,true);inv.copy(socket.matrixWorld).invert();
    next.model.traverse(o=>{
      if(!o.isMesh||!o.geometry)return;
      if(o.isInstancedMesh){if(!o.boundingBox)o.computeBoundingBox();part.copy(o.boundingBox);}
      else {if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();part.copy(o.geometry.boundingBox);}
      local.multiplyMatrices(inv,o.matrixWorld);bounds.union(part.applyMatrix4(local));
    });
    if(bounds.isEmpty())bounds.set(new T.Vector3(),new T.Vector3(.1,.1,.1));
    bounds.getSize(size);bounds.getCenter(center);
    const scale=next.kind==='food'?1:Math.min(1,.48/Math.max(.01,Math.hypot(size.x,size.z)),.48/Math.max(.01,size.y));
    socket.scale.setScalar(scale);socket.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    focusHeight=Math.max(.04,size.y*scale*.48);
    const middle=worktopPoint(frame,-.12,.105);
    benchCentre.set(middle.x,layout.y+COOKING_BENCH.top+.001,middle.z);
    placeOnBoard();
    lamp.position.copy(cradle.position);lamp.position.y+=.8;lamp.position.z+=.25;
    title.textContent=next.label;
    location.textContent=next.site.name+(next.remote?'　下見':'')+(scale<.99?'　縮尺見本':'');
    if(first){
      dialog.dataset.workbench=next.kind;dialog.append(plane);scene.add(cradle,lamp);enter();
      observer=new ResizeObserver(requestPaint);observer.observe(plane);
    }
    paint();
    if(moved){selectView();paint();}
    return true;
  }
  return {show,clear,resize:requestPaint,get active(){return !!shown;}};
}
