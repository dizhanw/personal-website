/* Original helmeted robot mascot; no external media or tracking. */
(() => {
  'use strict';
  const STORAGE_KEY = 'portfolio.robot';

  function clampPosition(position, bounds) {
    return { x: Math.max(bounds.minX, Math.min(bounds.maxX, Number.isFinite(position.x) ? position.x : bounds.maxX)),
      y: Math.max(bounds.minY, Math.min(bounds.maxY, Number.isFinite(position.y) ? position.y : bounds.maxY)) };
  }

  function readSettings(storage) {
    const defaults = { x: 1, y: 1, paused: false, minimized: false };
    try {
      const raw = storage?.getItem(STORAGE_KEY);
      if (!raw || raw.length > 2048) return defaults;
      const data = JSON.parse(raw);
      if (!data || data.version !== 1 || ![data.x, data.y].every((value) => Number.isFinite(value) && value >= 0 && value <= 1)
        || typeof data.paused !== 'boolean' || typeof data.minimized !== 'boolean') return defaults;
      return { x: data.x, y: data.y, paused: data.paused, minimized: data.minimized };
    } catch { return defaults; }
  }

  function mount(host, { text, storage }) {
    if (storage === undefined) { try { storage = window.localStorage; } catch { /* Optional preference storage. */ } }
    const handle = host.querySelector('[data-robot-handle]');
    const pause = host.querySelector('[data-robot-pause]');
    const minimize = host.querySelector('[data-robot-minimize]');
    const show = host.querySelector('[data-robot-show]');
    const expanded = host.querySelector('.robot-expanded');
    const header = document.querySelector('header');
    const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
    const settings = readSettings(storage);
    if (motion.matches) settings.paused = true;
    let position;
    let dragging;
    let suppressClick = false;
    let greetingTimer;

    function bounds() {
      const box = host.getBoundingClientRect();
      const maxX = Math.max(8, window.innerWidth - box.width - 8);
      const maxY = Math.max(8, window.innerHeight - box.height - 8);
      return { minX: 8, maxX, minY: Math.min(maxY, Math.max(8, header.getBoundingClientRect().bottom + 8)), maxY };
    }

    function place(next) {
      position = clampPosition(next, bounds());
      // CSSOM numeric properties preserve the strict self-only style policy.
      host.style.left = position.x + 'px';
      host.style.top = position.y + 'px';
      host.dataset.positioned = 'true';
    }

    function save() {
      const limits = bounds();
      settings.x = (position.x - limits.minX) / (limits.maxX - limits.minX || 1);
      settings.y = (position.y - limits.minY) / (limits.maxY - limits.minY || 1);
      try { storage?.setItem(STORAGE_KEY, JSON.stringify({ version: 1, ...settings })); } catch { /* Dragging remains usable. */ }
    }

    function render() {
      host.dataset.paused = String(settings.paused);
      host.dataset.minimized = String(settings.minimized);
      expanded.hidden = settings.minimized;
      show.hidden = !settings.minimized;
      pause.disabled = motion.matches;
      pause.textContent = settings.paused ? '▶' : 'Ⅱ';
      pause.setAttribute('aria-pressed', String(settings.paused));
      pause.setAttribute('aria-label', text(settings.paused ? 'robotResume' : 'robotPause'));
      if (position) place(position);
    }

    [handle, pause, minimize, show].forEach((button) => { button.disabled = false; });
    host.hidden = false;
    render();
    const initialBounds = bounds();
    place({ x: initialBounds.minX + settings.x * (initialBounds.maxX - initialBounds.minX),
      y: initialBounds.minY + settings.y * (initialBounds.maxY - initialBounds.minY) });

    handle.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || event.isPrimary === false) return;
      event.preventDefault();
      handle.focus({ preventScroll: true });
      suppressClick = false;
      dragging = { id: event.pointerId, x: event.clientX, y: event.clientY, origin: { ...position }, moved: false };
      handle.setPointerCapture(event.pointerId);
      host.dataset.dragging = 'true';
    });
    handle.addEventListener('pointermove', (event) => {
      if (!dragging || dragging.id !== event.pointerId) return;
      const dx = event.clientX - dragging.x, dy = event.clientY - dragging.y;
      if (Math.abs(dx) + Math.abs(dy) > 4) dragging.moved = true;
      if (dragging.moved) place({ x: dragging.origin.x + dx, y: dragging.origin.y + dy });
    });
    function endDrag(event) {
      if (!dragging || dragging.id !== event.pointerId) return;
      suppressClick = dragging.moved;
      dragging = undefined;
      host.dataset.dragging = 'false';
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      save();
    }
    handle.addEventListener('pointerup', endDrag);
    handle.addEventListener('pointercancel', endDrag);
    handle.addEventListener('lostpointercapture', endDrag);
    handle.addEventListener('click', () => {
      if (suppressClick) { suppressClick = false; return; }
      window.clearTimeout(greetingTimer);
      host.dataset.greeting = 'true';
      greetingTimer = window.setTimeout(() => { host.dataset.greeting = 'false'; }, 1200);
    });
    handle.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey) return;
      const step = event.shiftKey ? 40 : 12;
      const deltas = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] };
      if (Object.hasOwn(deltas, event.key)) {
        event.preventDefault();
        place({ x: position.x + deltas[event.key][0], y: position.y + deltas[event.key][1] });
        save();
      } else if (event.key === 'Home') {
        event.preventDefault(); const limits = bounds(); place({ x: limits.maxX, y: limits.maxY }); save();
      }
    });
    pause.addEventListener('click', () => { settings.paused = !settings.paused; render(); save(); });
    minimize.addEventListener('click', () => { settings.minimized = true; render(); save(); show.focus({ preventScroll: true }); });
    show.addEventListener('click', () => { settings.minimized = false; render(); save(); handle.focus({ preventScroll: true }); });
    motion.addEventListener('change', () => { if (motion.matches) settings.paused = true; render(); });
    window.addEventListener('resize', () => { if (position) place(position); });
    return { refreshLanguage: render };
  }

  const api = { clampPosition, readSettings, mount };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else window.PortfolioRobot = api;
})();
