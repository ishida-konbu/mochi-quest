import test from 'node:test';
import assert from 'node:assert/strict';
import { Group, Mesh, Texture } from '../two/vendor/three.module.min.js';
import { routePaintQueue } from '../two/ink.js';

test('route paint compiles the actual mesh under the world lights and uploads shared textures once', t => {
  t.mock.method(performance,'now',()=>0);
  const scene=new Group(), camera={}, inkTarget={}, previousTarget={};
  const requests=[], calls=[], tex=new Texture({width:8,height:8});
  const model=new Group(), first=new Mesh(), second=new Mesh();
  model.add(first,second);
  scene.environment={};
  let target=previousTarget, available=true;
  const renderer={
    extensions:{has:()=>available}, properties:{get:()=>({uniforms:{ink:{value:tex}}})},
    getContext:()=>({isContextLost:()=>false}),
    getRenderTarget:()=>target, setRenderTarget:value=>{target=value;},
    compile(subset,view,lights) {
      assert.equal(target,inkTarget);
      assert.equal(view,camera);
      assert.equal(lights,scene);
      const materials=new Set();
      subset.traverse(part=>{calls.push(part);materials.add(part.material);});
      return materials;
    },
    initTexture(texture){calls.push(texture);},
  };
  const idle={requestIdleCallback(callback){requests.push(callback);return requests.length;}};
  const staging=routePaintQueue(renderer,camera,inkTarget,idle);
  const key={};
  available=false;
  staging.request(key,0,()=>[first,second]);
  staging.advance(scene);
  assert.deepEqual(calls,[]);
  available=true;
  staging.request(key,0,()=>[first,second]);
  for(const _ of staging.prepareOpening(scene)) {}
  assert.deepEqual(calls,[first,second]);
  staging.advance(scene);
  while(requests.length)requests.shift()({timeRemaining:()=>10});
  assert.deepEqual(calls,[first,second,tex]);
  assert.equal(first.parent,model);
  assert.equal(target,previousTarget);
  assert.equal(requests.length,0);
  staging.request(key,0,()=>[first]);
  staging.advance(scene);
  assert.equal(calls.length,3);
  staging.reset();
  staging.request(key,0,()=>[first]);
  staging.advance(scene);
  while(requests.length)requests.shift()({timeRemaining:()=>10});
  assert.deepEqual(calls,[first,second,tex,first,tex]);
});

test('pending programs and late images leave idle time for other route materials', t=>{
  let now=0, ready=false, lookups=0, uploads=0, idleCallback;
  t.mock.method(performance,'now',()=>now);
  const scene=new Group();
  scene.environment={};
  const delayed=new Mesh(), next=new Mesh(), image=new Texture();
  delayed.material.map=image;
  const program={isReady:()=>ready,getUniforms(){assert.ok(ready);lookups++;}};
  const submitted=[];
  const renderer={
    getRenderTarget:()=>null,setRenderTarget(){},getContext:()=>({isContextLost:()=>false}),
    extensions:{has:()=>true},properties:{get:mat=>mat===delayed.material?{currentProgram:program}:{}},
    compile(subset){const materials=new Set();subset.traverse(mesh=>{submitted.push(mesh);materials.add(mesh.material);});return materials;},
    initTexture(texture){assert.equal(texture,image);assert.ok(texture.image);uploads++;},
  };
  const staging=routePaintQueue(renderer,{},null,{requestIdleCallback(cb){idleCallback=cb;return 1;}});
  staging.request(delayed,0,()=>[delayed]);
  staging.request(next,1,()=>[next],false);
  for(const _ of staging.prepareOpening(scene)) {}
  assert.deepEqual(submitted,[delayed]);
  staging.advance(scene);
  idleCallback({timeRemaining:()=>6});
  assert.deepEqual(submitted,[delayed,next]);
  assert.equal(lookups,0);
  assert.equal(uploads,0);
  now=32;ready=true;image.image={width:8,height:8};
  idleCallback({timeRemaining:()=>6});
  assert.equal(lookups,1);
  assert.equal(uploads,1);
});
