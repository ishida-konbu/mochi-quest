import {frameDefaults} from './p55-free-frame.js';
export function frameControls(onChange){
  const ui=document.createElement('details');ui.className='build-frame-options';
  ui.innerHTML='<summary>自由間取り・柱と屋根を組む</summary><label><input type="checkbox"> 柱と梁をまとめて普請する</label>';
  const enabled=ui.querySelector('input'),controls=document.createElement('div');ui.append(controls);
  const selects={};
  function select(key,title,options){
    const label=document.createElement('label'),el=document.createElement('select');
    label.append(title,el);controls.append(label);selects[key]=el;
    for(const [value,name] of options)el.add(new Option(name,value));
    return el;
  }
  const ranges=[['width','柱間（間口）',3,12,.5],['depth','柱間（奥行）',3,12,.5],['height','階高',2.5,4,.25],
    ['eave','四方の軒の出',.25,2,.25],['projection','前側の片持ち',0,2,.25],['rise','屋根の高さ',.5,3,.25]];
  for(const [key,title,min,max,step] of ranges){
    const options=[];for(let v=min;v<=max;v+=step)options.push([v,v+' m']);
    select(key,title,options).value=frameDefaults[key];
  }
  select('roof','上部',[['full','屋根を葺く'],['open','上階を載せる（梁まで）'],['skirt','上階を載せる（階段側を開けた庇）']]);
  select('level','床の位置',[1,2,3,4,5].map(v=>[v,v+'階']));
  const help=document.createElement('p');help.textContent='グリッドを入れると位置は25 cm刻みです。上階は下階の梁に重ねます。間口と奥行を小さくすると、上に向けて細くできます。外階段は自動で付きます。壁と建具は後から取り付けられます。';controls.append(help);
  function emit(){
    controls.hidden=!enabled.checked;
    const f=Object.fromEntries(Object.keys(frameDefaults).map(k=>[k,k==='roof'?selects[k].value:Number(selects[k].value)]));
    onChange(enabled.checked?f:null,Number(selects.level.value));
  }
  controls.hidden=true;ui.onchange=emit;
  return {ui,reset(){enabled.checked=false;controls.hidden=true;ui.open=false;},setEnabled(value){ui.hidden=!value;}};
}
