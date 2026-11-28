import test from 'node:test';
import assert from 'node:assert/strict';
import { ARTISANS, ARTISAN_ASSIGNMENTS } from '../two/p5-artisans.js';
import { LESSONS } from '../two/p5-catalog.js';
import { createLivingWorld } from '../two/living-save.js';
import { regionalSiteFor } from '../two/p5-sites.js';
import { renderLessons } from '../two/p5-lessons-book.js';
import { artisanGreeting, artisanKnownLessons } from '../two/p5-artisan-conversations.js';

// The book's view contract is small and renderer-independent. These nodes
// record accessible text and invoke the actual domain callbacks; they do not
// stand in for visual inspection or a cooking performance.
function node(tag, text = '', cls = '') {
  return {tag, text, cls, dataset:{}, children:[], append(...children) { this.children.push(...children); }};
}
const descendants = root => [root,...root.children.flatMap(descendants)];
const textOf = root => descendants(root).map(n => n.text).join('\n');
function view(region = 'river') {
  const world = createLivingWorld(12 * 60), area = node('main'), site = regionalSiteFor(region, world);
  const game = {notebook:null,state:{regionId:region,player:{...site.counter,grounded:true}}};
  let saves = 0;
  const shared = {area,world,game,el:node,
    section(title,parent) { const s=node('section');s.append(node('h3',title));parent.append(s);return s; },
    button(label,click) { const b=node('button',label);b.click=click;return b; },
    field(label,input) {const f=node('label',label);f.append(input);return f;},
    select(options,chosen,change,label) {const s=node('select',label);s.options=options;s.chosen=chosen;s.change=change;return s;},
    route(goal) {return node('button',goal.name);},
    save() {saves++;},
    choose() {area.children=[];renderLessons(shared,site);},
  };
  shared.choose();
  return {world,area,shared,saved:()=>saves,
    click(label) {const b=descendants(area).find(n=>n.tag==='button'&&n.text===label);assert.ok(b,label);b.click();}};
}

test('the local book introduces three named artisans and a lesson reports to its own mentor', () => {
  const page = view();
  const profiles=descendants(page.area).filter(n=>n.cls==='artisan-profile');
  assert.deepEqual(profiles.map(n=>n.dataset.artisan),Object.values(ARTISAN_ASSIGNMENTS.river));
  for (const npc of Object.values(ARTISAN_ASSIGNMENTS.river).map(id=>ARTISANS[id])) {
    const text=textOf(page.area);
    assert.ok(text.includes(npc.introduction));
    assert.ok(text.includes(npc.teachingStyle));
    assert.ok(text.includes(npc.dailyDetail));
    assert.ok(text.includes(npc.greeting));
  }
  const lesson = LESSONS['p5.river.r1.food'], npc = ARTISANS[lesson.issuerNpcId];
  const entry=descendants(page.area).find(n=>n.tag==='button'&&n.text.startsWith('第1段')&&n.text.includes(npc.name));
  assert.ok(entry);entry.click();
  page.click('手ほどきを引き受ける');
  assert.equal(page.world.apprenticeship.accepted[lesson.id].status,'accepted');
  // A completed performance is a fixture here. The real performance is not
  // replaced with an automatic completion in the game.
  page.world.apprenticeship.accepted[lesson.id]={status:'ready',mode:'practice',step:2,rehearsal:false};
  page.shared.choose();
  page.click(npc.name+'に報告する');
  assert.equal(page.world.apprenticeship.learnedIds[lesson.unlockId],lesson.id);
  assert.deepEqual(artisanKnownLessons(page.world,npc),[lesson.id]);
  assert.equal(artisanGreeting(page.world,npc),npc.workLine);
  assert.equal(page.saved(),2);
  assert.ok(!descendants(page.area).some(n=>n.text===npc.name+'に報告する'),'no repeat reward button');
});

test('secret workyards show the contact gate before any new artisan biography or name', () => {
  for (const region of ['peach','ryugu']) {
    const page=view(region), text=textOf(page.area);
    assert.ok(text.includes('現地の取次所'));
    for (const id of Object.values(ARTISAN_ASSIGNMENTS[region])) {
      const npc=ARTISANS[id];
      assert.ok(!text.includes(npc.name));
      assert.ok(!text.includes(npc.introduction));
    }
    assert.equal(descendants(page.area).filter(n=>n.cls==='artisan-profile').length,0);
  }
});

test('a former teacher\'s memories do not make a new artisan claim that shared history', () => {
  const page=view(), npc=ARTISANS[ARTISAN_ASSIGNMENTS.river.food], id='p5.river.r1.food';
  page.world.apprenticeship.completed[id]=100;
  page.world.apprenticeship.learnedIds[LESSONS[id].unlockId]=id;
  page.world.npcState.character_01_02={routineSlot:'rest',relationship:80,knownFacts:[id],recentTastings:[]};
  assert.deepEqual(artisanKnownLessons(page.world,npc),[]);
  assert.equal(artisanGreeting(page.world,npc),npc.greeting);
  page.shared.choose();
  assert.ok(!textOf(page.area).includes(npc.name+'と納めた手ほどき'));
});
