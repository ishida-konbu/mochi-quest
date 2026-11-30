// The status sheet stays collapsed on fresh touch exploration.  The same
// native button controls it throughout the session, without saving UI state.
export function bindPlayerHudToggle(button) {
  button.setAttribute('aria-expanded', 'false');
  button.addEventListener('click', () => {
    const open = button.getAttribute('aria-expanded') !== 'true';
    button.setAttribute('aria-expanded', String(open));
    button.title = open ? '旅の記録を閉じる' : '旅の記録を開く';
  });
}
