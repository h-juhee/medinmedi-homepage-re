(() => {
  const page = document.querySelector('#projects-page');
  const section = page?.querySelector('.projects-next');
  if (!section || !('IntersectionObserver' in window)) return;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let played = false;
  const observer = new IntersectionObserver(entries => {
    if (!page.hidden && entries.some(entry => entry.isIntersecting)) reveal();
  }, { root: page, rootMargin: '0px 0px -8% 0px', threshold: 0 });
  function reveal() {
    if (played) return;
    played = true;
    section.classList.add('is-next-visible');
    observer.disconnect();
  }
  section.classList.add('has-next-reveal');
  if (reduced.matches) reveal();
  else observer.observe(section);
  section.addEventListener('focusin', reveal);
  reduced.addEventListener('change', () => { if (reduced.matches) reveal(); });
})();
