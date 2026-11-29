import test from 'node:test';
import assert from 'node:assert/strict';
import {createActionSkipButton,handleActionSkipKey} from '../two/action-skip.js';

const key=(overrides={})=>({code:'KeyE',repeat:false,prevented:false,preventDefault(){this.prevented=true;},...overrides});
test('E skips only an active action, consumes repeat and never consumes other shortcuts',()=>{
  let skipped=0;const inactive={active:false,skip(){assert.fail('inactive action skipped');}},active={active:true,skip(){skipped++;}};
  for(const e of [key({code:'KeyQ'}),key({ctrlKey:true}),key({metaKey:true}),key({altKey:true}),key({isComposing:true})]){
    assert.equal(handleActionSkipKey(e,[inactive,active]),false);assert.equal(e.prevented,false);
  }
  const idle=key();assert.equal(handleActionSkipKey(idle,[inactive]),false);assert.equal(idle.prevented,false);
  const held=key({repeat:true});assert.equal(handleActionSkipKey(held,[inactive,active]),true);assert.equal(held.prevented,true);assert.equal(skipped,0);
  const press=key();assert.equal(handleActionSkipKey(press,[inactive,active]),true);assert.equal(press.prevented,true);assert.equal(skipped,1);
});
test('the common native button exposes E and uses the same completion handler for taps',()=>{
  let skipped=0;const attrs={};const doc={createElement(tag){assert.equal(tag,'button');return {setAttribute(k,v){attrs[k]=v;}};}};
  const button=createActionSkipButton(()=>skipped++,doc);
  assert.equal(button.type,'button');assert.equal(button.className,'action-skip');assert.equal(attrs['aria-keyshortcuts'],'E');
  assert.match(button.innerHTML,/<kbd[^>]*>E<\/kbd> <span>スキップ<\/span>/);button.onclick();assert.equal(skipped,1);
});
