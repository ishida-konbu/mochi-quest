// The same exploration-style action prompt is used inside modal performances.
export function createActionSkipButton(onSkip, doc=document) {
  const button=doc.createElement('button');
  button.type='button';
  button.className='action-skip';
  button.setAttribute('aria-keyshortcuts','E');
  button.innerHTML='<kbd aria-hidden="true">E</kbd> <span>スキップ</span>';
  button.onclick=()=>onSkip();
  return button;
}

// Consume E before dialogue, movement and nearby interactions. Holding E
// must neither skip a newly started animation nor repeat its transaction.
export function handleActionSkipKey(event, actions) {
  if(event.code!=='KeyE' || event.ctrlKey || event.metaKey || event.altKey || event.isComposing)return false;
  const action=actions.find(a=>a.active);
  if(!action)return false;
  event.preventDefault();
  if(!event.repeat)action.skip();
  return true;
}
