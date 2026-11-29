import test from 'node:test';
import assert from 'node:assert/strict';
import {createHudModel,normalizeHudSettings} from '../two/dynamic-hud.js';
const sample=(o={})=>({region:'sakura',hp:100,mp:100,active:false,tracking:false,...o});
test('default and malformed preferences',()=>{
  assert.deepEqual(normalizeHudSettings({mode:'bad',delay:-100,opacity:0,pinMap:1}),{mode:'dynamic',delay:2,opacity:30,pinHealth:false,pinMap:false,pinModes:false});
  assert.equal(normalizeHudSettings(null).mode,'dynamic');
});
test('arrival, idle, manual reveal',()=>{
  const h=createHudModel();assert.equal(h.update(0,sample()).place,'arrival');
  assert.equal(h.update(4500,sample()).place,'compact');
  const idle=h.update(6000,sample());assert.equal(idle.place,'hidden');assert.equal(idle.map,false);assert.equal(idle.health,false);
  h.reveal(6001);const peek=h.update(6001,sample());assert.equal(peek.map,true);assert.equal(peek.health,true);
  assert.equal(h.update(11002,sample()).map,false);
});
test('low HP/MP warnings override immersive mode and use hysteresis',()=>{
  const h=createHudModel({mode:'immersive'});assert.equal(h.update(0,sample({hp:14})).critical,true);
  assert.equal(h.update(9000,sample({hp:18})).critical,true);assert.equal(h.update(10000,sample({hp:31})).health,true);
  assert.equal(h.update(11000,sample({hp:36})).health,false);assert.equal(h.update(12000,sample({mp:10})).critical,true);
});
test('navigation, map interaction, active input',()=>{
  const h=createHudModel({mode:'immersive'});h.update(0,sample());
  assert.equal(h.update(8000,sample({tracking:true})).map,true);
  assert.equal(h.update(9000,sample({mapInteraction:true})).map,true);
  assert.equal(h.update(10000,sample()).map,false);h.configure({mode:'dynamic'});
  assert.equal(h.update(11000,sample({active:true})).map,true);
});
test('detailed and pinned states respect exclusive scene',()=>{
  const h=createHudModel({mode:'full',pinModes:true,pinMap:true});const normal=h.update(100,sample());
  assert.equal(normal.map,true);assert.equal(normal.modes,true);assert.equal(normal.health,true);
  const blocked=h.update(200,sample({hp:8,suppressed:true}));
  assert.equal(blocked.health,false);assert.equal(blocked.map,false);assert.equal(blocked.modes,false);assert.equal(blocked.place,'hidden');
  assert.equal(h.update(300,sample({hp:8})).critical,true);
});
test('idle countdown cannot expire during input',()=>{
  const h=createHudModel({delay:2});for(const now of [0,3000,6000,9000])assert.equal(h.update(now,sample({active:true})).idle,false);
  assert.equal(h.update(12000,sample()).idle,true);
});
