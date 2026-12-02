import { setupTextScramble } from './text-scramble.js';
(() => {
  const page = document.querySelector('#projects-page');
  const section = page.querySelector('.design-gallery');
  const items = [...section.querySelectorAll('.design-gallery-list li')];
  const list = section.querySelector('.design-gallery-list');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  setupTextScramble({
    targets: [section.querySelector('h2'), ...section.querySelectorAll('.design-gallery-intro > span')],
    trigger: section.querySelector('h2'), page
  });
  const sequence = [...items].sort((a, b) => {
    const number = item => Number(item.querySelector('img').getAttribute('src').match(/design-work-(\d+)/)?.[1] || 0);
    return number(a) - number(b);
  });
  let revealed = 0, revealTimer = 0, revealFrame = 0;
  section.classList.add('has-card-reveal');
  function resetReveal() {
    clearTimeout(revealTimer);
    revealTimer = 0;
    revealed = 0;
    items.forEach(item => item.classList.remove('is-revealed'));
  }
  function revealCards() {
    revealFrame = 0;
    if (page.hidden) { resetReveal(); return; }
    if (reduced.matches) {
      clearTimeout(revealTimer);
      revealTimer = 0;
      items.forEach(item => item.classList.add('is-revealed'));
      revealed = sequence.length;
      return;
    }
    const top = section.getBoundingClientRect().top - page.getBoundingClientRect().top;
    if (top >= page.clientHeight) { resetReveal(); return; }
    if (revealTimer || revealed === sequence.length) return;
    const item = sequence[revealed];
    if (item.getBoundingClientRect().top - page.getBoundingClientRect().top > page.clientHeight * .92) return;
    item.classList.add('is-revealed');
    revealed++;
    revealTimer = setTimeout(() => { revealTimer = 0; queueReveal(); }, 180);
  }
  function queueReveal() {
    if (!revealFrame) revealFrame = requestAnimationFrame(revealCards);
  }
  function layoutCards() {
    if (page.hidden || !section.clientWidth) return;
    const width = section.clientWidth;
    if (window.innerWidth <= 767) {
      list.style.removeProperty('height');
      items.forEach(item => {
        item.style.removeProperty('left');
        item.style.removeProperty('top');
        item.style.order = sequence.indexOf(item);
      });
      queueReveal();
      return;
    }
    items.forEach(item => item.style.removeProperty('order'));
    const gap = width * .06;
    const columns = items.map((_, index) => [0, 1, 0, 1, 1, 0, 1][index] ?? index % 2);
    const columnWidths = [0, 0];
    items.forEach((item, index) => {
      columnWidths[columns[index]] = Math.max(columnWidths[columns[index]], item.offsetWidth);
    });
    const inset = (width - columnWidths[0] - gap - columnWidths[1]) / 2;
    const leftEdge = inset + columnWidths[0];
    section.style.setProperty('--design-intro-right', `${width - leftEdge - gap - items[1].offsetWidth}px`);
    const intro = section.querySelector('.design-gallery-intro');
    const headerBottom = intro.offsetTop + intro.offsetHeight + Math.max(24, width * .025);
    const nextTop = [Math.max(width * .203125, headerBottom), Math.max(width * .119792, headerBottom)];
    // Align visible artwork edges, including the book PNG's transparent right margin.
    const rightInsets = items.map(item =>
      item.querySelector('img').getAttribute('src').endsWith('design-work-02.png')
        ? item.offsetWidth * 72 / 1086 : 0);
    const widestInset = Math.max(...rightInsets.filter((_, index) => columns[index] === 0));
    items.forEach((item, index) => {
      const column = columns[index];
      const figure = item.querySelector('figure');
      const groupOffset = index === 5 || index === 6 ? width * .035 : 0;
      item.style.left = `${(column === 0
        ? leftEdge - widestInset - item.offsetWidth + rightInsets[index]
        : leftEdge + gap) - groupOffset}px`;
      item.style.top = `${nextTop[column]}px`;
      nextTop[column] += figure.offsetHeight + gap;
    });
    list.style.height = `${Math.max(...nextTop)}px`;
    queueReveal();
  }

  items.forEach(item => item.querySelector('img')?.addEventListener('load', layoutCards));
  window.addEventListener('resize', layoutCards);
  window.addEventListener('hashchange', layoutCards);
  window.addEventListener('hashchange', () => { resetReveal(); queueReveal(); });
  page.addEventListener('scroll', queueReveal, { passive: true });
  reduced.addEventListener('change', () => { resetReveal(); queueReveal(); });
  new ResizeObserver(layoutCards).observe(section);
  document.fonts.ready.then(layoutCards);
  document.fonts.addEventListener('loadingdone', layoutCards);
  layoutCards();
})();
