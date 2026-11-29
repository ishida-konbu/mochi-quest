import {frameDefaults,frameRanges} from './p55-free-frame.js';

const names={
  width:'柱間（間口）',depth:'柱間（奥行）',height:'階高',
  eave:'四方の軒の出',projection:'前側の片持ち',rise:'屋根の高さ'
};

export function frameControls(onChange){
  const ui=document.createElement('details');ui.className='build-frame-options';
  ui.innerHTML='<summary>自由間取り・柱と屋根を組む</summary><label class="build-frame-toggle"><input type="checkbox"> 柱と梁をまとめて普請する</label>';
  const toggle=ui.querySelector('.build-frame-toggle'),enabled=toggle.querySelector('input');
  const controls=document.createElement('div');ui.append(controls);
  const numbers={};
  let pending=false;

  function labelFor(title,control){
    const label=document.createElement('label');
    label.append(title,control);controls.append(label);
  }

  for(const [key,[min,max]] of Object.entries(frameRanges)){
    const input=document.createElement('input');
    input.type='number';input.min=min;input.max=max;input.step='any';input.required=true;
    input.inputMode='decimal';
    const field=document.createElement('span');field.className='build-frame-number';
    const unit=document.createElement('span');unit.textContent='m';unit.setAttribute('aria-hidden','true');
    field.append(input,unit);labelFor(names[key],field);
    numbers[key]=input;
    input.oninput=()=>{
      pending=true;
      if(!input.validity.valid)emit();
    };
    input.onchange=emit;
    input.onblur=()=>{if(pending)emit();};
    input.onkeydown=event=>{
      if(event.key==='Enter'){event.preventDefault();input.blur();}
    };
  }

  function select(title,options){
    const select=document.createElement('select');
    for(const [value,name] of options)select.add(new Option(name,value));
    labelFor(title,select);select.onchange=emit;
    return select;
  }
  const roof=select('上部',[['full','屋根を葺く'],['open','上階を載せる（梁まで）'],['skirt','上階を載せる（階段側を開けた庇）']]);
  const level=select('床の位置',[1,2,3,4,5].map(v=>[v,v+'階']));
  const help=document.createElement('p');
  help.textContent='寸法はメートル単位で入力します。グリッドを使うと建物の位置は25 cm刻みです。上階は下階の梁に重ねます。外階段は自動で付き、壁と建具は後から取り付けられます。';
  controls.append(help);

  function emit(){
    pending=false;
    controls.hidden=!enabled.checked;
    const storey=Number(level.value);
    if(!enabled.checked){onChange(null,storey,'');return;}
    const frame={roof:roof.value};
    let error='';
    for(const [key,input] of Object.entries(numbers)){
      if(input.validity.valid)input.removeAttribute('aria-invalid');
      else input.setAttribute('aria-invalid','true');
      if(!input.validity.valid && !error)error=names[key]+'は '+input.min+'〜'+input.max+' m で入力してください。';
      frame[key]=input.valueAsNumber;
    }
    onChange(error?null:frame,storey,error);
  }

  function configure(dedicated){
    pending=false;
    for(const [key,input] of Object.entries(numbers)){
      input.value=frameDefaults[key];
      input.removeAttribute('aria-invalid');
    }
    roof.value=frameDefaults.roof;level.value=1;
    enabled.checked=dedicated;toggle.hidden=dedicated;controls.hidden=!dedicated;
    ui.open=dedicated;
  }

  enabled.onchange=emit;
  configure(false);
  return {ui,start:()=>configure(true),reset:()=>configure(false),setEnabled(value){ui.hidden=!value;}};
}
