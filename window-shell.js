(() => {
  'use strict';
  const frame = document.getElementById('message-window');
  const titlebar = frame.querySelector('.lyoko-titlebar');
  const collapseButton = document.getElementById('window-collapse');
  const maximizeButton = document.getElementById('window-maximize');
  const closeButton = document.getElementById('window-close');
  const restoreButton = document.getElementById('window-restore');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let maximized = false;
  let collapsed = false;
  let closed = false;
  let drag = null;
  let animationTimer;
  let closeTimer;
  let resizeFrame;

  const effects = () => !motion.matches && !document.body.classList.contains('effects-off');
  const viewportHeight = () => window.visualViewport && window.visualViewport.scale === 1 ? window.visualViewport.height : window.innerHeight;
  function defaultGeometry() {
    const narrow = window.innerWidth <= 760;
    const tiny = window.innerWidth <= 370;
    const x = narrow ? (tiny ? 10 : 14) : Math.min(64, Math.max(22, window.innerWidth * .04));
    const y = narrow ? (tiny ? 12 : 18) : (window.innerHeight <= 530 ? 15 : Math.min(48, Math.max(22, window.innerHeight * .045)));
    return {x, y, width: window.innerWidth - 2 * x, height: Math.max(120, viewportHeight() - 2 * y)};
  }
  let normalGeometry = defaultGeometry();
  function writeGeometry(rect) {
    frame.style.left = rect.x + 'px';
    frame.style.top = rect.y + 'px';
    frame.style.width = rect.width + 'px';
    frame.style.height = rect.height + 'px';
  }
  function maximizeGeometry() {
    const gap = window.innerWidth <= 760 ? 10 : 14;
    return {x: gap, y: gap, width: window.innerWidth - gap * 2, height: Math.max(120, viewportHeight() - gap * 2)};
  }
  writeGeometry(normalGeometry);

  function animateOpen() {
    clearTimeout(animationTimer);
    frame.classList.remove('wm-opening', 'wm-closing');
    if (!effects()) return;
    frame.classList.add('wm-opening');
    animationTimer = setTimeout(() => frame.classList.remove('wm-opening'), 680);
  }
  animateOpen();

  function setCollapsed(value) {
    collapsed = value;
    frame.classList.toggle('is-collapsed', value);
    collapseButton.setAttribute('aria-expanded', String(!value));
    collapseButton.setAttribute('aria-label', value ? 'Развернуть содержимое окна' : 'Свернуть содержимое окна');
    collapseButton.title = value ? 'Развернуть содержимое' : 'Свернуть';
    frame.querySelector('.document-meta').inert = value;
    frame.querySelector('.window-body').inert = value;
  }
  collapseButton.addEventListener('click', () => setCollapsed(!collapsed));

  function toggleMaximize() {
    if (closed) return;
    if (collapsed) setCollapsed(false);
    maximized = !maximized;
    frame.classList.toggle('is-maximized', maximized);
    maximizeButton.setAttribute('aria-pressed', String(maximized));
    maximizeButton.setAttribute('aria-label', maximized ? 'Восстановить размер окна' : 'Развернуть окно');
    maximizeButton.title = maximized ? 'Восстановить размер' : 'Развернуть';
    writeGeometry(maximized ? maximizeGeometry() : normalGeometry);
  }
  maximizeButton.addEventListener('click', toggleMaximize);
  titlebar.addEventListener('dblclick', event => {
    if (!event.target.closest('button') && window.innerWidth > 760) toggleMaximize();
  });

  closeButton.addEventListener('click', () => {
    if (closed) return;
    closed = true;
    frame.inert = true;
    frame.classList.remove('wm-opening');
    function finish() {
      if (!closed) return;
      frame.hidden = true;
      frame.classList.remove('wm-closing');
      restoreButton.hidden = false;
      restoreButton.focus({preventScroll: true});
    }
    if (effects()) {
      frame.classList.add('wm-closing');
      closeTimer = setTimeout(finish, 290);
    } else finish();
  });
  restoreButton.addEventListener('click', () => {
    clearTimeout(closeTimer);
    closed = false;
    frame.hidden = false;
    frame.inert = false;
    restoreButton.hidden = true;
    animateOpen();
    collapseButton.focus({preventScroll: true});
  });

  titlebar.addEventListener('pointerdown', event => {
    if (event.button !== 0 || event.target.closest('button, a, input') || window.innerWidth <= 760 || maximized || closed) return;
    const rect = frame.getBoundingClientRect();
    drag = {id: event.pointerId, startX: event.clientX, startY: event.clientY, x: rect.left, y: rect.top, width: rect.width, height: rect.height};
    titlebar.setPointerCapture(event.pointerId);
    frame.classList.add('is-dragging');
    event.preventDefault();
  });
  titlebar.addEventListener('pointermove', event => {
    if (!drag || event.pointerId !== drag.id) return;
    const x = Math.max(12, Math.min(window.innerWidth - drag.width - 12, drag.x + event.clientX - drag.startX));
    const y = Math.max(12, Math.min(viewportHeight() - drag.height - 12, drag.y + event.clientY - drag.startY));
    normalGeometry.x = x;
    normalGeometry.y = y;
    frame.style.left = x + 'px';
    frame.style.top = y + 'px';
  });
  function finishDrag(event) {
    if (!drag || event.pointerId !== drag.id) return;
    if (titlebar.hasPointerCapture(event.pointerId)) titlebar.releasePointerCapture(event.pointerId);
    drag = null;
    frame.classList.remove('is-dragging');
  }
  titlebar.addEventListener('pointerup', finishDrag);
  titlebar.addEventListener('pointercancel', finishDrag);
  titlebar.addEventListener('lostpointercapture', () => {drag = null; frame.classList.remove('is-dragging');});

  function resize() {
    cancelAnimationFrame(resizeFrame);
    resizeFrame = requestAnimationFrame(() => {
      if (window.visualViewport && window.visualViewport.scale !== 1) return;
      normalGeometry = defaultGeometry();
      writeGeometry(maximized ? maximizeGeometry() : normalGeometry);
    });
  }
  window.addEventListener('resize', resize);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', resize);
})();
