import * as T from '../../two/vendor/three.module.min.js';
import { catalogue,search } from './catalog.mjs';
import { createSample,inspectSample,createMaterialTrial } from './geometry.mjs';
const byId=id=>document.getElementById(id);
const status=message=>byId('status').textContent=message;
const rows=catalogue().filter(r=>['finish','homestead'].includes(r.kind)||(r.kind==='regional'&&r.part!=='package'));
function viewport(canvas){
  const renderer=new T.WebGLRenderer({canvas,antialias:true});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.5));
  renderer.setClearColor(0xe5dfd2);renderer.outputColorSpace=T.SRGBColorSpace;
  const scene=new T.Scene(), camera=new T.PerspectiveCamera(34,1,.01,1000);
  scene.add(new T.HemisphereLight(0xfff5dd,0x80756a,2));
  const light=new T.DirectionalLight(0xfff0d8,2.3);light.position.set(3,5,4);scene.add(light);
  let current, angle=.85, target=new T.Vector3(), distance=3;
  function draw(){
    renderer.setSize(Math.max(canvas.clientWidth,1),Math.max(canvas.clientHeight,1),false);
    camera.aspect=canvas.clientWidth/Math.max(canvas.clientHeight,1);
    camera.position.copy(target).add(new T.Vector3(Math.sin(angle)*distance,.52*distance,Math.cos(angle)*distance));camera.lookAt(target);
    camera.near=Math.max(.001,distance/100);camera.far=distance*30;camera.updateProjectionMatrix();
    renderer.render(scene,camera);
  }
  function replace(mesh){
    if(current){scene.remove(current);current.geometry.dispose();}
    current=mesh;scene.add(mesh);const box=new T.Box3().setFromObject(mesh);
    box.getCenter(target);distance=Math.max(.2,box.getSize(new T.Vector3()).length()*1.8);draw();
  }
  let last;
  canvas.style.touchAction='none';
  canvas.addEventListener('pointerdown',e=>{last=e.clientX;canvas.setPointerCapture(e.pointerId);});
  canvas.addEventListener('pointermove',e=>{if(last===undefined)return;angle+=(e.clientX-last)*.012;last=e.clientX;draw();});
  canvas.addEventListener('pointerup',()=>last=undefined);canvas.addEventListener('pointercancel',()=>last=undefined);
  new ResizeObserver(draw).observe(canvas);return {replace,draw};
}
const left=viewport(byId('existing')),right=viewport(byId('trial'));
function update(){
  const row=rows.find(r=>r.id===byId('asset').value);if(!row)return;
  try{const mesh=createSample(row,{distant:byId('distant').checked});left.replace(mesh);byId('metrics').textContent=JSON.stringify(inspectSample(mesh),null,2);status(row.name);}
  catch(e){status(e.message);}
}
function fill(){
  const current=byId('asset').value;
  const matches=search(rows,{query:byId('query').value,limit:50});
  byId('asset').replaceChildren(...matches.map(r=>new Option(r.name+' — '+r.id,r.id)));
  if(matches.some(r=>r.id===current))byId('asset').value=current;
  if(matches.length)update();else status('一致するアセットなし');
}
byId('query').addEventListener('input',fill);byId('asset').addEventListener('change',update);byId('distant').addEventListener('change',update);
let owned=[],trialMaterial;
let epoch=0;
const wood=rows.find(r=>r.id==='finish:planedWood');
const paint=()=>{right.replace(createSample(wood));byId('trialmetrics').textContent='既存 planedWood / 実際の共通材質。';};
function release(){for(const t of owned)t.dispose();owned=[];trialMaterial?.dispose();trialMaterial=undefined;}
byId('reset').addEventListener('click',()=>{epoch++;paint();release();status('比較を解除しました');});
async function readTexture(file,color){
  if(!file||file.size>8*1024*1024||!['image/jpeg','image/png','image/webp'].includes(file.type))throw Error('各画像はJPEG/PNG/WebP・8MiB以下');
  const image=await createImageBitmap(file);
  if(image.width>2048||image.height>2048||image.width<1||image.height<1){image.close();throw Error('画像は2048px以下にしてください');}
  // Canvas makes texture flipY work consistently (ImageBitmap ignores flipY).
  const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;canvas.getContext('2d').drawImage(image,0,0);image.close();
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=color?T.SRGBColorSpace:T.NoColorSpace;
  texture.wrapS=texture.wrapT=T.RepeatWrapping;return texture;
}
byId('compare').addEventListener('click',async()=>{
 const request=++epoch;const next=[];
 try{
   for(const role of ['baseColor','normal','roughness'])next.push(await readTexture(byId(role).files[0],role==='baseColor'));
   if(request!==epoch){next.forEach(t=>t.dispose());return;}
   const material=new T.MeshStandardMaterial({map:next[0],normalMap:next[1],roughnessMap:next[2],roughness:1,metalness:0});
   const width=byId('pilot').value==='hinoki_planks'?1.9:1.1;
   // The original writer projects UVs at .72m and .48m. Keep its mesh,
   // compare only planedWood faces, and preserve the existing end grain.
   for(const texture of next)texture.repeat.set(.72/width,.48/(width*texture.image.height/texture.image.width));
   byId('query').value='finish:planedWood';fill();
   right.replace(createMaterialTrial(material));release();owned=next;trialMaterial=material;
   byId('trialmetrics').textContent='同一造形の側面PBR試験（木口は既存） / '+byId('pilot').value+' / 元幅 '+width+'m / '+next.map(t=>t.image.width+'×'+t.image.height).join(', ')+' / 取得・権利・画風・性能未承認';
   status('ローカル比較のみ。既存アセットは変更していません。');
 }catch(e){next.forEach(t=>t.dispose());if(request===epoch)status(e.message);}
});
fill();paint();
// Existing texture loads are asynchronous; redraw a few times without a permanent render loop.
for(const delay of [100,500,1500,4000])setTimeout(()=>{left.draw();right.draw();},delay);
