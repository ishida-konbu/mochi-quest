import {CAST} from './mochiyori-story.js';
import {placeKey} from './mochiyori-progress.js';
const byName=new Map(CAST.map(person=>[person.name,person]));
const schedules=new WeakMap();
const festivalGuests = ['弥平','八重','桃子','墨八','お澄','ささ','ちよ'];
export function storyReservations(book){
  const chapter=book?.current?.();
  const ready=!!(chapter && book?.ready?.());
  const prior=book && schedules.get(book);
  if(prior && prior.chapter===chapter && prior.ready===ready && prior.index===book.index)return prior.visitors;
  const visitors = new Map();
  for (const clue of chapter?.clues || []) {
    const where = placeKey(clue.region, clue.place);
    if (clue.characterId) visitors.set(clue.characterId, where);
  }
  // In the fifth chapter reports along the mountain road must lead to the missing artisan himself.
  if (book?.index >= 4) visitors.set(byName.get('弥平').id, placeKey('peach'));
  const summoned = ready ? ({
    mystery_01:['八重'], mystery_02:['楓','八重'], mystery_03:['望','お冬','結','八重'],
    mystery_06:['宗伯','お澄','すずり','勘兵衛','八重'],
    mystery_07:['宗伯','八重','すずり','お澄','勘兵衛','版次','弥平'],
    festival:['おこげ','ささ','弥平','八重','お澄','桃子','墨八','ちよ']
  }[chapter.id] || []) : [];
  for (const name of summoned) visitors.set(byName.get(name).id, placeKey(chapter.verdictRegion,chapter.verdictPlace));
  if (book && !chapter) for (const name of festivalGuests) visitors.set(byName.get(name).id,placeKey('kyo'));
  if(book)schedules.set(book,{chapter,ready,index:book.index,visitors});
  return visitors;
}
