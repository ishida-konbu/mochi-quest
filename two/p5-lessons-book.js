import {syncBuildTerrain} from './living-build.js';
import { LESSONS, NPCS, REGIONAL, TRACK_NAMES, apprenticeshipMaterialName, apprenticeshipMaterialUnit, lessonId } from './p5-catalog.js';
import { OPERATION_NAMES, sampleRecipe } from './p5-cooking.js';
import { acceptLesson, advanceLesson, chooseLessonMode, lessonPieces, lessonStatus, localVisible,
  nextLessonStep, observationMaterial, pauseLesson, reportLesson, resumeLesson } from './p5-lessons.js';
import { busyInStory, contactFor, giftRegionalMochi, meetRegionalContact, regionalGiftPreview, regionalRoutine, residentsFor } from './p5-people.js';
import { nearestRegionalSite, regionalSiteFor } from './p5-sites.js';
import { worldClockLabel } from './world-clock.js';
import { REGIONAL_MODULES } from './p5-build-catalog.js';
import { makingPreview } from './p5-making-preview.js';
import { artisanGreeting, artisanKnownLessons } from './p5-artisan-conversations.js';

const selection = new WeakMap();
const parts = ['敷地の安定した土台','床の端の柱受け','柱に沿う仕切り溝','出入り口の通り道'];
const marks = ['base','edge','partition','path'];
const makingAction = {
  prep:'材料と道具を作業台に揃える',
  work:'見本どおりに加工する',
  'hand-over':'仕上がりを確かめて工作台に置く',
  demonstrate:'職人の手元を見る',
};

function atWork(world,game) {
  return nearestRegionalSite(game.state.player,game.state.regionId,world);
}

export function renderLessons(shared, nearbySite = null) {
  const { area,world,game,el,section,button,route,choose,save } = shared;
  const region = game.state.regionId, home = REGIONAL[region], site = nearbySite ?? atWork(world,game);
  const entry = selection.get(world);
  const chosen = entry?.current === region && localVisible(world,entry.region,region) ? REGIONAL[entry.region] : home;
  const change = (patch = {},message = '') => {
    selection.set(world,{ current:region, region:chosen?.id ?? region, id:null, ...patch });
    choose('lessons',message);
  };
  const display = (r, id = null, message = '') => {
    if (r.ok) save();
    change({ id },(r.message ?? r.reason)+(r.ok ? message : ''));
  };
  const apply = (operation,id,message) => display(operation(atWork(world,game)),id,message);

  if (home?.secret && !localVisible(world,region,true)) {
    const contact = contactFor(world,region);
    const introduction = section('現地の取次所',area);
    if (!site) {
      introduction.append(el('p','どのような仕事場か、現地で聞いてみましょう。'));
      const gate = regionalSiteFor(region,world);
      if (gate) introduction.append(route({ ...gate,name:'現地の取次所' }));
    } else {
      const flag = contact.discovered ? 'localIntroduced' : 'discovered';
      introduction.append(el('p',contact.discovered ? '近くにいる方に声をかけてみましょう。' : '人の手が入った仕事場が見つかりました。'));
      introduction.append(button(contact.discovered ? '取次の方に挨拶する' : '取次所を確かめる',
        () => apply(near => meetRegionalContact(world,near,flag))));
    }
    return;
  }
  if (home?.secret && site && !contactFor(world,region).tradePermission) {
    const intro = section('里で使う材料',area);
    intro.append(el('p','この土地で使う材料を分けてもらえるか尋ねられます。'));
    intro.append(button('取次の方にお願いする',() => apply(near => {
      const result=meetRegionalContact(world,near,'tradePermission');
      if(result.ok)syncBuildTerrain(world);
      return result;
    })));
  }

  const visible = Object.values(REGIONAL).filter(r => localVisible(world,r.id,region));
  if (!chosen) return;
  const directory = section('工房の案内',area);
  const options = Object.fromEntries(visible.map(r => [r.id,r.name]));
  const selector = shared.select(options,chosen.id,id => change({ region:id }),'地域');
  directory.append(shared.field('地域',selector));
  const local = site?.region === chosen.id;
  if (!local) {
    const goal = regionalSiteFor(chosen.id,world);
    directory.append(el('p','現地の仕事場で、受けられる手ほどきと材料を聞けます。'));
    if (goal) directory.append(route({ ...goal, ...(goal.counter ?? {}), name:goal.name }));
  }
  if (local && entry?.current === region && entry.id && LESSONS[entry.id]?.regionId === chosen.id) {
    const lesson = LESSONS[entry.id];
    const view = section(lesson.title,area);
    const busy = () => busyInStory(game.notebook,lesson.issuerNpcId);
    const instructor = NPCS[lesson.issuerNpcId];
    const routine = regionalRoutine(instructor,world.worldMinute,busy());
    appendArtisan(shared,view,instructor,site,routine);
    const lessonLine = `${instructor.name}「${lesson.dialog}」`;
    if (routine.slot === 'story') view.append(el('p',`${instructor.name}は別の仕事に出ています。受付に稽古の手順を預けています。`,'living-note'));
    view.append(el('p',lessonLine));
    view.append(el('p','教習場所　'+site.name,'living-note'));
    appendLessonReward(shared,view,lesson);
    const status = lessonStatus(world,lesson,true);
    const submit = (operation,extra = '') => apply(operation,lesson.id,extra);
    if (status === 'completed' || status === 'available') {
      view.append(el('p','師匠の材料を使う稽古は無料です。見本は教習の作業台で使います。'));
      if (!routine.available && routine.slot !== 'story') view.append(el('p',appointment(routine),'living-note'));
      view.append(button(status === 'completed' ? '復習を申し込む' : routine.available ? '手ほどきを引き受ける' : '工房の受付に申し込む',
        () => submit(near => acceptLesson(world,lesson.id,near,busy()))));
    } else if (status === 'accepted') {
      const window = regionalRoutine(instructor,world.worldMinute);
      if (!window.available) {
        view.append(el('p',appointment(window)));
        if (game.restSite?.()) view.append(button('休める場所を使う',() => choose('rest')));
      } else {
        view.append(button('支給品で稽古する',() => submit(near => chooseLessonMode(world,lesson.id,near,'practice',busy()))));
        const material = observationMaterial(lesson), observe = button('職人の見本を見学する',
          () => submit(near => chooseLessonMode(world,lesson.id,near,'observe',busy())));
        if (material) {
          observe.disabled = (world.materials[material] ?? 0) < 2;
          view.append(el('p',`見学には ${apprenticeshipMaterialName(material)} 2${apprenticeshipMaterialUnit(material)}をお持ちください。手順の確認に使った品は持ち帰れます。`));
        }
        view.append(observe);
      }
    } else if (status === 'paused') {
      view.append(button('預けた見本で稽古を再開する',() => submit(near => resumeLesson(world,lesson.id,near))));
    } else if (status === 'ready') {
      const next = LESSONS[lessonId(lesson.regionId,lesson.rank+1,lesson.track)];
      const follow = next ? '　次の稽古は「'+next.subject.title+'」です。' : '';
      view.append(button(instructor.name+'に報告する',() => submit(near => reportLesson(world,lesson.id,near),follow)));
    } else if (status === 'observing' || status === 'practicing') {
      const event = nextLessonStep(world,lesson.id);
      appendStep(shared,view,lesson,event,status,submit,r => display(r,lesson.id));
    }
    if (['accepted','ready','observing','practicing'].includes(status)) {
      view.append(button('中断して作業台に預ける',() => submit(near => pauseLesson(world,lesson.id,near))));
    }
    view.append(button('指南の一覧へ',() => change()));
    return;
  }

  if (local) directory.append(el('p','前の段を納めると、同じ技の次の手ほどきを受けられます。','living-note'));
  for (const [track,title] of Object.entries(TRACK_NAMES)) {
    if (!local && !chosen.tiers.some(({rank}) => {
      const id=lessonId(chosen.id,rank,track);
      return Object.hasOwn(world.apprenticeship.accepted,id) || Object.hasOwn(world.apprenticeship.completed,id);
    })) continue;
    const group=section(title,area);
    const mentor = NPCS[chosen.teachers[track][0]];
    if (local) appendArtisan(shared,group,mentor,site,regionalRoutine(mentor,world.worldMinute));
    for (const {rank} of chosen.tiers) {
      const lesson=LESSONS[lessonId(chosen.id,rank,track)];
      const status=lessonStatus(world,lesson,region);
      if (!local && status === 'available') break;
      const instructor=NPCS[lesson.issuerNpcId];
      if (status === 'unknown') break;
      const suffix={completed:'（習得済み）', accepted:'（受注済み）', observing:'（見学中）',
        practicing:'（稽古中）', ready:'（報告待ち）', paused:'（中断中）'}[status] ?? '';
      if (local) {
        const routine = regionalRoutine(instructor,world.worldMinute,busyInStory(game.notebook,instructor.id));
        const desk = status === 'available' && !routine.available ? '（受付）' : '';
        group.append(button(`第${rank}段　${lesson.subject.title}　${instructor.name}${suffix || desk}`,() => change({ id:lesson.id })));
      } else group.append(el('p',`第${rank}段　${lesson.subject.title}${suffix}`));
    }
  }
  if (local) appendGifts(shared,site);
}

function appendArtisan({el,world}, parent, npc, site, routine) {
  if (!npc.track) return;
  const card = el('div',undefined,'artisan-profile');
  card.dataset.artisan = npc.id;
  card.append(el('h4',npc.name+'（'+npc.kana+'）　'+npc.occupation),el('p',npc.introduction));
  if (routine.available) card.append(el('p',npc.name+'「'+artisanGreeting(world,npc)+'」','artisan-voice'));
  else card.append(el('p',appointment(routine),'living-note'));
  const detail = el('details',undefined,'living-details');
  detail.append(el('summary',npc.name+'の仕事と日々'));
  detail.append(el('p',npc.teachingStyle),el('p',npc.dailyDetail));
  detail.append(el('p',`仕事場　${site.name} ／ 手ほどき ${routine.start}:00–${routine.end}:00`,'living-note'));
  const memories = artisanKnownLessons(world,npc).length;
  if (memories) detail.append(el('p',`${npc.name}と納めた手ほどき　${memories}段`,'living-note'));
  card.append(detail);
  parent.append(card);
}

function appointment(routine) {
  if (routine.slot === 'story') return '指南役は別の仕事に出ています。工房の受付にお声がけください。';
  return routine.label+'の時間です。次の稽古は '+worldClockLabel(routine.nextMinute)+' から始められます。';
}

function appendLessonReward({el},parent,lesson) {
  const { subject:s, track } = lesson;
  if (track === 'food') {
    parent.append(el('p',s.name+'　'+s.description));
    parent.append(el('p','一仕込み（4食分）　'+s.ingredients.map(i => apprenticeshipMaterialName(i.id)+' '+i.amount+i.unit).join('、'),'living-note'));
    parent.append(el('p','習得すると手本が暮らし帖に載ります。同じ技法に対応した公共工房や自宅の台所で作れます。','living-note'));
  } else if (track === 'build') {
    parent.append(el('p',s.package+'の設計図'));
    parent.append(el('p',[s.post,s.wall,s.floor,s.roof,s.door,s.furniture,s.bedding,s.decoration,s.bath,s.kitchen].join('、'),'living-note'));
    parent.append(el('p','習得した部材は、普請が許された敷地で使えます。','living-note'));
  } else {
    parent.append(el('p',s.name+'　'+s.description));
    parent.append(el('p','習得すると対応する作業台で、型紙を使って製作できます。','living-note'));
  }
}

function appendStep(shared,parent,lesson,event,status,submit,display) {
  const { el,button,choose,world,game } = shared;
  const { id,track,subject } = lesson;
  const finish = (near,answer) => advanceLesson(world,id,near,event,answer);
  const advance = answer => submit(near => finish(near,answer));
  if (track === 'food') {
    const recipe = sampleRecipe(subject.id);
    if (event === 'demonstrate') {
      parent.append(el('p',recipe.stages.map(s => OPERATION_NAMES[s.operation]).join(' → '),'living-note'));
      parent.append(button(status === 'observing' ? '職人の一仕込みを見学する' : '工房で指導付きの一仕込みを作る',() => {
        const near = atWork(world,game);
        if (!near) return choose('lessons','工房の作業台に近づいてください。');
        const opened = shared.cook?.({
          site:near, draft:recipe, name:subject.name, observation:status === 'observing', teacherName:NPCS[lesson.issuerNpcId].name,
          complete:() => {
            // The performance owns the foot lock until its finishing frame.
            // The site was checked again immediately before acquiring it.
            submit(() => finish(near));
          },
          back:() => submit(() => pauseLesson(world,id,near)),
        });
        if (opened === false || opened === undefined) choose('lessons','空いている作業台の前から稽古を始めてください。');
      }));
    } else if (event === 'serve') {
      parent.append(button(status === 'observing' ? '受け取った見本を試食台へ運ぶ' : '仕上げた餅を一食分、試食台に置く',() => advance()));
    } else {
      parent.append(el('p',`工程を確かめましょう。見本の仕上げは「${subject.description}」でした。`));
      appendChoices(shared,parent,[
        [subject.description,'supported'],
        ['材料を下処理せず、はじめに全部一緒に盛る','other'],
      ],lesson,advance);
    }
  } else if (track === 'build') {
    const pieces = lessonPieces(lesson), step = world.apprenticeship.accepted[id].step;
    if (event.startsWith('place-') || event.startsWith('carry-')) showSample(shared,parent,lesson,['floor','post','wall'][step]);
    if (event.startsWith('place-')) {
      const board = el('div',undefined,'living-goods');
      parent.append(el('p',`修繕模型に「${pieces[step]}」を置きます。支えがある場所を選び、出入り口は空けておきましょう。`));
      for (const [i,mark] of marks.entries()) {
        const used = i < step && pieces[i];
        const b = button(used ? parts[i]+'　'+used : parts[i],() => advance(mark));
        b.disabled = !!used;
        board.append(b);
      }
      parent.append(board);
    } else if (event.startsWith('carry-')) {
      parent.append(el('p','職人の模型台へ指定された部材を運びましょう。'));
      parent.append(button(pieces[step]+'の見本を運ぶ',() => advance()));
    } else {
      parent.append(el('p','職人の模型では、床を土台に据え、縁や柱に部材をつないでいます。出入り口を空けた絵札を選びましょう。'));
      appendChoices(shared,parent,[['土台と柱に据え、出入り口を空ける','supported'],
        ['通り道に据え、支えがない側に部材を渡す','other']],lesson,advance);
    }
  } else if (event === 'check') {
    parent.append(el('p',`職人は「${subject.description}」と見せてくれました。作業台で見た手順を選びましょう。`));
    appendChoices(shared,parent,[[subject.description,'supported'],['部材を揃えず、仕上げの受け渡しを先にする','other']],lesson,advance);
  } else {
    const sample=showSample(shared,parent,lesson,'work');
    if (event === 'work' || event === 'demonstrate') parent.append(el('p',subject.description));
    const material = observationMaterial(lesson);
    const label = event === 'carry' ? (material ? apprenticeshipMaterialName(material)+'を2つ作業台へ持っていく' : '支給された部材を作業台へ運ぶ') : makingAction[event];
    parent.append(button(label,() => {
      const workshop=atWork(world,game);
      if (!workshop || !shared.performMaking || !sample || event !== 'work' || !/木工|木栓|継ぎ|枘|板継|溝を刻/.test(subject.description)) return advance();
      const x=workshop.center.x, z=workshop.center.z;
      const bench={ ...workshop, x,z,y:workshop.floorY(x,z) };
      shared.performMaking(sample,bench,() => finish(workshop),result => {
        if (result.ok) display(result);
        else submit(near => {
          const paused=pauseLesson(world,id,near);
          return paused.ok ? {ok:true,message:paused.message} : result;
        });
      });
    }));
  }
}

function showSample(shared,parent,lesson,part) {
  const {el,world,game}=shared;
  const def=REGIONAL_MODULES[lesson.id.replace(/\.[^.]+$/,'.'+part)];
  if (!def) return null;
  const figure=el('figure',undefined,'living-sample'), canvas=el('canvas');
  figure.append(canvas,el('figcaption',def.name+'の見本'));
  parent.append(figure);
  try { makingPreview(canvas,def,shared,atWork(world,game)); }
  catch (error) { console.warn('立体見本を表示できませんでした。',error); canvas.remove(); }
  return def;
}

function appendChoices({button},parent,choices,lesson,advance) {
  if (lesson.rank % 2 === 0) choices.reverse();
  for (const [label,answer] of choices) parent.append(button(label,() => advance(answer)));
}

function appendGifts({area,world,game,el,section,button,select,field,save,choose,performTaste},site) {
  const batches = world.batches.flatMap(batch => {
    const recipe = world.recipes.find(r => r.id === batch.recipeId);
    return recipe && !batch.secretRegions?.some(origin => !localVisible(world,origin,site.region))
      ? [[batch.id,recipe.name+'（'+batch.quantity+'個）']] : [];
  });
  const residents = residentsFor(site.region).filter(npc => regionalRoutine(npc,world.worldMinute,busyInStory(game.notebook,npc.id)).available);
  const place = section('工房の人に餅を渡す',area);
  if (!batches.length || !residents.length) {
    place.append(el('p',!residents.length ? '仕事の時間に来ると、仕事場の人に餅を渡せます。' : '渡せる餅を手元に一つ用意しましょう。','living-note'));
    return;
  }
  let batchId=batches[0][0];
  const offered = select(Object.fromEntries(batches),String(batchId),id => { batchId=Number(id); },'手元の餅');
  place.append(field('手元の餅',offered));
  for(const npc of residents) place.append(button(npc.name+'に一つ渡す',() => {
    const near=atWork(world,game), busy=()=>busyInStory(game.notebook,npc.id);
    const offered=regionalGiftPreview(world,npc.id,batchId,near,busy());
    const done=r=>choose('lessons',r.message||r.reason);
    if(!offered.ok){done(offered);return;}
    performTaste({
      npc,recipe:offered.recipe,site:near,
      commit() {
        const result=giftRegionalMochi(world,npc.id,offered.portion.batchId,atWork(world,game),busy(),offered.portion);
        if(result.ok)save();
        return result;
      },
      done,
    });
  }));
}
