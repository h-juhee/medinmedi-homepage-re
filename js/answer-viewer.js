(() => {
  const carousel = document.querySelector('.answer-carousel');
  if (!carousel) return;
  const dialog = document.createElement('dialog');
  dialog.className = 'answer-viewer';
  dialog.setAttribute('aria-labelledby', 'answer-viewer-title');
  dialog.innerHTML = `<header><h2 id="answer-viewer-title">AI 답변 사례</h2><button type="button" class="viewer-close" aria-label="확대 화면 닫기" autofocus>×</button></header>
    <div class="viewer-viewport" tabindex="0" aria-label="확대 이미지. 방향키로 이동할 수 있습니다."><img draggable="false" alt=""></div>
    <footer><div class="viewer-controls"><button type="button" class="viewer-minus" aria-label="축소">−</button><output aria-live="polite">250%</output><button type="button" class="viewer-plus" aria-label="확대">+</button></div><p>확대 후 드래그해서 읽어보세요.</p></footer>`;
  document.body.append(dialog);
  const viewport = dialog.querySelector('.viewer-viewport');
  const image = viewport.querySelector('img');
  const output = dialog.querySelector('output');
  const minus = dialog.querySelector('.viewer-minus');
  const plus = dialog.querySelector('.viewer-plus');
  const pointers = new Map();
  let zoom = 2.5, x = 0, y = 0, baseWidth = 0, baseHeight = 0, opener, overflow;
  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  function paint() {
    const w = baseWidth * zoom, h = baseHeight * zoom;
    x = w <= viewport.clientWidth ? (viewport.clientWidth - w) / 2 : clamp(x, viewport.clientWidth - w, 0);
    y = h <= viewport.clientHeight ? (viewport.clientHeight - h) / 2 : clamp(y, viewport.clientHeight - h, 0);
    image.style.width = `${baseWidth}px`;
    image.style.height = `${baseHeight}px`;
    image.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`;
    output.value = `${Math.round(zoom * 100)}%`;
    minus.disabled = zoom <= 1;
    plus.disabled = zoom >= 6;
  }
  function fit() {
    if (!dialog.open || !image.naturalWidth) return;
    const ratio = Math.min(viewport.clientWidth / image.naturalWidth, viewport.clientHeight / image.naturalHeight);
    baseWidth = image.naturalWidth * ratio;
    baseHeight = image.naturalHeight * ratio;
    paint();
  }
  function magnify(next, cx = viewport.clientWidth / 2, cy = viewport.clientHeight / 2) {
    next = clamp(next, 1, 6);
    x = cx - (cx - x) * next / zoom;
    y = cy - (cy - y) * next / zoom;
    zoom = next;
    paint();
  }
  carousel.querySelectorAll('a').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.setAttribute('aria-label', `${link.querySelector('img').alt} 확대해서 보기`);
    const hint = document.createElement('span');
    hint.className = 'answer-expand-hint';
    hint.textContent = '⛶ 눌러서 크게 보기';
    hint.setAttribute('aria-hidden', 'true');
    link.append(hint);
  });
  carousel.addEventListener('click', event => {
    const link = event.target.closest('a');
    if (!link || carousel.swiper?.allowClick === false || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    opener = link;
    zoom = 2.5; x = 0; y = 0;
    image.alt = link.querySelector('img').alt;
    image.src = link.href;
    overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    dialog.showModal();
    fit();
  });
  image.addEventListener('load', fit);
  dialog.querySelector('.viewer-close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    pointers.clear();
    viewport.classList.remove('is-dragging');
    document.body.style.overflow = overflow;
    opener?.focus({ preventScroll: true });
  });
  minus.addEventListener('click', () => magnify(zoom - .5));
  plus.addEventListener('click', () => magnify(zoom + .5));
  const location = event => {
    const rect = viewport.getBoundingClientRect();
    return { x: event.clientX - rect.left, y: event.clientY - rect.top };
  };
  viewport.addEventListener('pointerdown', event => {
    if (event.button !== 0) return;
    pointers.set(event.pointerId, location(event));
    viewport.setPointerCapture(event.pointerId);
    viewport.classList.add('is-dragging');
  });
  viewport.addEventListener('pointermove', event => {
    if (!pointers.has(event.pointerId)) return;
    const old = [...pointers.values()];
    pointers.set(event.pointerId, location(event));
    const next = [...pointers.values()];
    if (next.length === 1) {
      x += next[0].x - old[0].x; y += next[0].y - old[0].y;
    } else {
      const center = points => ({ x: (points[0].x + points[1].x) / 2, y: (points[0].y + points[1].y) / 2 });
      const distance = points => Math.hypot(points[0].x - points[1].x, points[0].y - points[1].y);
      const a = center(old), b = center(next);
      const nextZoom = clamp(zoom * distance(next) / Math.max(1, distance(old)), 1, 6);
      x = b.x - (a.x - x) * nextZoom / zoom;
      y = b.y - (a.y - y) * nextZoom / zoom;
      zoom = nextZoom;
    }
    paint();
  });
  const release = event => {
    pointers.delete(event.pointerId);
    if (!pointers.size) viewport.classList.remove('is-dragging');
  };
  viewport.addEventListener('pointerup', release);
  viewport.addEventListener('pointercancel', release);
  viewport.addEventListener('lostpointercapture', release);
  viewport.addEventListener('wheel', event => {
    event.preventDefault();
    const point = location(event);
    magnify(zoom * Math.exp(-event.deltaY * .002), point.x, point.y);
  }, { passive: false });
  viewport.addEventListener('keydown', event => {
    const moves = { ArrowLeft: [40, 0], ArrowRight: [-40, 0], ArrowUp: [0, 40], ArrowDown: [0, -40] };
    if (moves[event.key]) {
      event.preventDefault();
      x += moves[event.key][0]; y += moves[event.key][1]; paint();
    }
  });
  new ResizeObserver(fit).observe(viewport);
})();
