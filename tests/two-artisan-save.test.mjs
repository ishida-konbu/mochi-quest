import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTISANS, LEGACY_ARTISAN_ASSIGNMENTS } from '../two/p5-artisans.js';
import { LESSONS, NPCS, REGIONAL, lessonId } from '../two/p5-catalog.js';
import { createLivingWorld, readLivingWorld, validLivingWorld } from '../two/living-save.js';
import { BASIC_RECIPE, craftRecipe } from '../two/living-craft.js';
import { advanceLesson, reportLesson, resumeLesson } from '../two/p5-lessons.js';
import { giftRegionalMochi, residentsFor, syncRegionalRoutine, validNpcState } from '../two/p5-people.js';

const history = (relationship = 0) => ({ routineSlot:'rest', relationship, knownFacts:[], recentTastings:[] });
const fullContact = () => ({ discovered:true, localIntroduced:true, tradePermission:true,
  exportPermission:false, publicDisclosurePermission:false });

function oldCompletedWorld() {
  const world = createLivingWorld(12*60);
  world.contacts.peach = fullContact();
  world.contacts.ryugu = fullContact();
  for (const lesson of Object.values(LESSONS)) {
    world.apprenticeship.completed[lesson.id] = lesson.rank;
    world.apprenticeship.learnedIds[lesson.unlockId] = lesson.id;
    const id = LEGACY_ARTISAN_ASSIGNMENTS[lesson.regionId][lesson.track][lesson.rank-1];
    const state = world.npcState[id] ??= history(37);
    state.knownFacts.push(lesson.id);
  }
  return world;
}

test('all 255 pre-reassignment lessons retain their original memories, unlocks and personal friendships on reload', () => {
  const old = oldCompletedWorld();
  assert.equal(Object.keys(old.apprenticeship.completed).length,255);
  // These recorded cast assignments include teachers who changed by rank.
  assert.equal(LEGACY_ARTISAN_ASSIGNMENTS.river.food[0],'character_01_02');
  assert.deepEqual(LEGACY_ARTISAN_ASSIGNMENTS.dawn.food,
    ['character_10_02','character_10_02','character_10_01','character_10_01','character_10_01']);
  assert.deepEqual(LEGACY_ARTISAN_ASSIGNMENTS.kyo.make,
    ['character_11_06','character_11_06','p5.npc.kyo-master','character_11_06','p5.npc.kyo-master']);
  const batch = craftRecipe(old,BASIC_RECIPE,{regionId:'river'}).batch;
  old.npcState.character_01_02.recentTastings.push({recipeId:batch.recipeId,minute:700,score:76});
  old.tastings.push({recipeId:batch.recipeId,recipientId:'character_01_02',minute:700,
    message:'おはなに餅を一つ渡した。「ふわっと香るのがいいですね。」'});
  const before = structuredClone(old);
  assert.ok(validLivingWorld(old));
  const loaded = readLivingWorld(15,old);
  assert.deepEqual(loaded,before);
  assert.deepEqual(old,before,'validation and restoration never mutate the input snapshot');
  assert.deepEqual(readLivingWorld(15,loaded),before,'a second load does not copy or re-award anything');
  for (const id of Object.keys(ARTISANS)) {
    if (!Object.hasOwn(before.npcState,id)) assert.equal(loaded.npcState[id],undefined,
      'a different person does not inherit an old teacher\'s friendship or tasting');
  }
});

test('an accepted lesson resumes with its new mentor without changing old friendships or awarding it twice', () => {
  const world = createLivingWorld(12*60), id = lessonId('river',2,'food');
  const prior = lessonId('river',1,'food');
  world.apprenticeship.completed[prior] = 10;
  world.apprenticeship.learnedIds[LESSONS[prior].unlockId] = prior;
  world.npcState.character_01_02 = history(45);
  world.npcState.character_01_02.knownFacts = [prior];
  world.apprenticeship.accepted[id] = {status:'paused',mode:'practice',step:1,rehearsal:false};
  const loaded = readLivingWorld(15,world);
  assert.ok(loaded);
  const site = {id:'p5.workshop.river',region:'river'};
  assert.ok(resumeLesson(loaded,id,site).ok);
  assert.ok(advanceLesson(loaded,id,site,'serve').ok);
  assert.equal(loaded.apprenticeship.accepted[id].status,'ready');
  assert.equal(loaded.apprenticeship.learnedIds[LESSONS[id].unlockId],undefined);
  assert.ok(reportLesson(loaded,id,site).ok);
  const teacher = LESSONS[id].issuerNpcId;
  assert.notEqual(teacher,'character_01_02');
  assert.deepEqual(loaded.npcState.character_01_02,world.npcState.character_01_02);
  assert.equal(loaded.npcState[teacher].relationship,1);
  assert.deepEqual(loaded.npcState[teacher].knownFacts,[id]);
  assert.equal(loaded.apprenticeship.learnedIds[LESSONS[id].unlockId],id);
  const completed = structuredClone(loaded);
  assert.equal(reportLesson(loaded,id,site).ok,false);
  assert.deepEqual(loaded,completed);
  assert.deepEqual(readLivingWorld(15,loaded),loaded);
});

test('historical knowledge only accepts the original teacher and completed lessons at the recorded rank', () => {
  const world = oldCompletedWorld();
  const wrongPerson = structuredClone(world);
  wrongPerson.npcState.character_01_01.knownFacts.push(lessonId('river',1,'food'));
  assert.equal(validNpcState(wrongPerson,LESSONS),false);
  const wrongRank = structuredClone(world);
  wrongRank.npcState.character_10_02.knownFacts.push(lessonId('dawn',3,'food'));
  assert.equal(validNpcState(wrongRank,LESSONS),false);
  const unfinished = structuredClone(world);
  delete unfinished.apprenticeship.completed[lessonId('river',1,'food')];
  assert.equal(validNpcState(unfinished,LESSONS),false);
  const stranger = structuredClone(world);
  stranger.npcState['not-a-resident'] = history(80);
  assert.equal(validNpcState(stranger,LESSONS),false);
  const secretLeak = structuredClone(world);
  delete secretLeak.contacts.peach;
  assert.equal(validNpcState(secretLeak,LESSONS),false);
});

test('old buyer-only records remain readable and former mentors are not assigned the new workyard routine', () => {
  const world = createLivingWorld(12*60);
  for (const region of Object.values(REGIONAL)) {
    if (region.secret) world.contacts[region.id] = fullContact();
    world.npcState[region.buyer] = history(19);
  }
  world.npcState.character_01_02 = history(45);
  assert.ok(validLivingWorld(world));
  assert.deepEqual(readLivingWorld(15,world),world);
  assert.equal(residentsFor('river').some(n => n.id==='character_01_02'),false);
  syncRegionalRoutine(world,NPCS.character_01_02);
  assert.equal(world.npcState.character_01_02.routineSlot,'rest');
});

test('a new artisan evaluates a gift using their personal taste without touching a former teacher\'s history', () => {
  const npc = Object.values(ARTISANS).find(n => !REGIONAL[n.region].secret && n.taste !== REGIONAL[n.region].demand[0]);
  assert.ok(npc,'the authored artisans include individual tastes beyond regional demand');
  const world = createLivingWorld(12*60);
  world.npcState.character_01_02 = history(45);
  const former = structuredClone(world.npcState.character_01_02);
  const batch = craftRecipe(world,BASIC_RECIPE,{regionId:'river'}).batch;
  const attributes = REGIONAL[npc.region].demand.filter(key => key !== npc.taste);
  const expected = Math.round(batch.attributes[npc.taste]*.6 +
    attributes.reduce((sum,key) => sum+batch.attributes[key],0)/Math.max(1,attributes.length)*.4);
  const result = giftRegionalMochi(world,npc.id,batch.id,{id:'p5.workshop.'+npc.region,region:npc.region});
  assert.ok(result.ok,result.reason);
  assert.equal(world.npcState[npc.id].recentTastings[0].score,expected);
  assert.deepEqual(world.npcState.character_01_02,former);
  assert.equal(batch.quantity,3,'the actual gift still consumes one mochi');
});
