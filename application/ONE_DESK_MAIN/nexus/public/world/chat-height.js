'use strict';

(() => {
  const divider = document.getElementById('chat-divider');
  const chat = document.getElementById('conversation');
  const stage = document.getElementById('stage');
  const log = document.getElementById('world-log');
  const storageKey = 'one-desk-world-chat-overlap';
  let share = 0;
  let drag = null;
  try {
    const saved = Number(localStorage.getItem(storageKey));
    if (Number.isFinite(saved)) share = Math.max(0, Math.min(1, saved));
  } catch {}

  function applyHeight() {
    const pixels = Math.round(stage.clientHeight * share);
    const follow = log.scrollHeight - log.scrollTop - log.clientHeight <= 2;
    chat.style.setProperty('--chat-overlap', pixels + 'px');
    divider.setAttribute('aria-valuenow', String(Math.round(share * 100)));
    divider.setAttribute('aria-valuetext', share ? Math.round(share * 100) + '% of map covered' : 'Original chat height');
    if (follow) log.scrollTop = log.scrollHeight;
  }
  function setShare(value) {
    share = Math.max(0, Math.min(1, value));
    applyHeight();
  }
  function remember() {
    try { localStorage.setItem(storageKey, String(share)); } catch {}
  }
  divider.addEventListener('pointerdown', event => {
    if (event.button !== 0 || !event.isPrimary || drag || !stage.clientHeight) return;
    drag = { id: event.pointerId, y: event.clientY, start: share };
    divider.setPointerCapture(event.pointerId);
    divider.focus({ preventScroll: true });
    divider.classList.add('dragging');
    event.preventDefault();
  });
  window.addEventListener('pointermove', event => {
    if (event.pointerId === drag?.id && stage.clientHeight)
      setShare(drag.start + (drag.y - event.clientY) / stage.clientHeight);
  });
  function finishDrag(event) {
    if (!drag || (event.pointerId != null && event.pointerId !== drag.id)) return;
    drag = null;
    divider.classList.remove('dragging');
    remember();
  }
  window.addEventListener('pointerup', finishDrag);
  window.addEventListener('pointercancel', finishDrag);
  window.addEventListener('blur', finishDrag);
  divider.addEventListener('keydown', event => {
    const step = 32 / Math.max(1, stage.clientHeight);
    const values = { ArrowUp: share + step, ArrowDown: share - step, Home: 0, End: 1 };
    if (!Object.hasOwn(values, event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    setShare(values[event.key]);
    remember();
  });
  divider.addEventListener('keyup', event => {
    if (['ArrowUp', 'ArrowDown', 'Home', 'End'].includes(event.key)) event.stopPropagation();
  });
  new ResizeObserver(applyHeight).observe(stage);
  applyHeight();
})();
