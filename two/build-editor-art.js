// Each sheet contains a single region and rank. The frames are orthographic
// views of regionalGeometry / planPreview, in catalog order, then their fixtures.
import {REGIONAL_MODULES} from './p5-build-catalog.js';
import {equipmentList} from './p5-equipment.js';

const sheets=new Map(),frames=new Map();
for(const def of Object.values(REGIONAL_MODULES)){
  const key=def.region+'-'+def.rank;
  if(!sheets.has(key))sheets.set(key,[]);
  sheets.get(key).push(def);
}
for(const [key,defs] of sheets){
  const entries=defs.concat(defs.flatMap(d=>equipmentList(d.id)));
  const rows=Math.ceil(entries.length/6);
  entries.forEach((d,i)=>frames.set(d.id,{key,rows,i}));
}
export function blueprintImage(kind){
  const frame=frames.get(kind);
  if(!frame){
    const img=document.createElement('img');img.className='blueprint-art';img.alt='';img.width=200;img.height=120;
    img.loading='lazy';img.decoding='async';img.draggable=false;
    if(['camp','hut','fence','floor','posts','wall','roof','chest','stand','free-size'].includes(kind)){
      img.src=new URL('./assets/build-cards/'+kind+'.webp',import.meta.url).href;
    }
    return img;
  }
  const {key,rows,i}=frame,art=document.createElement('span');
  art.className='blueprint-art blueprint-frame';art.setAttribute('aria-hidden','true');
  art.style.backgroundImage='url("'+new URL('./assets/blueprints/'+key+'.webp',import.meta.url).href+'")';
  art.style.backgroundSize='600% '+(rows*100)+'%';
  art.style.backgroundPosition=(i%6)*20+'% '+(Math.floor(i/6)*100/(rows-1))+'%';
  return art;
}
