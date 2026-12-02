(() => {
  const section = document.querySelector(".what-we-do");
  if (!section) return;
  const wheel = section.querySelector(".what-we-do-wheel");
  const originals = [...wheel.children];
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (!reducedMotion.matches) {
    const page = document.querySelector('#projects-page');
    const copy = section.querySelector('.what-we-do-copy');
    section.classList.add('has-focus-reveal');
    let revealFrame = 0;
    function revealCopy() {
      revealFrame = 0;
      if (page.hidden || section.inert) return;
      // Wait for the hero's circular transition to expose this section.
      if (section.parentElement.matches('.projects-hero-stage')
        && Number(section.style.getPropertyValue('--burst-content')) < .8) return;
      const rect = copy.getBoundingClientRect();
      const viewport = page.getBoundingClientRect();
      if (rect.bottom <= viewport.top || rect.top >= viewport.bottom - viewport.height * .1) return;
      section.classList.add('is-focus-revealed');
      observer.disconnect();
      page.removeEventListener('scroll', queueReveal);
      window.removeEventListener('resize', queueReveal);
    }
    function queueReveal() {
      if (!revealFrame) revealFrame = requestAnimationFrame(revealCopy);
    }
    const observer = new IntersectionObserver(queueReveal, { root: page, threshold: .15 });
    observer.observe(copy);
    page.addEventListener('scroll', queueReveal, { passive: true });
    window.addEventListener('resize', queueReveal);
    reducedMotion.addEventListener('change', () => {
      if (!reducedMotion.matches) return;
      cancelAnimationFrame(revealFrame);
      section.classList.add('is-focus-revealed');
      observer.disconnect();
      page.removeEventListener('scroll', queueReveal);
      window.removeEventListener('resize', queueReveal);
    });
  }
  for (let repeat = 0; repeat < 3; repeat += 1) {
    originals.forEach(item => {
      const clone = item.cloneNode(true);
      clone.classList.remove("is-active");
      clone.setAttribute("aria-hidden", "true");
      wheel.append(clone);
    });
  }
  const faces = [...wheel.children];
  faces.forEach((face, index) => {
    face.style.setProperty("--face-angle", `${index * 18}deg`);
  });
  let step = 0;
  let timer;
  function advanceWheel() {
    step += 1;
    wheel.style.setProperty("--wheel-angle", `${step * 18}deg`);
    const active = (faces.length - step % faces.length) % faces.length;
    faces.forEach((face, index) => face.classList.toggle("is-active", index === active));
  }
  function updatePlayback() {
    clearInterval(timer);
    const playing = !reducedMotion.matches && !document.hidden;
    section.classList.toggle("is-playing", playing);
    if (!playing) return;
    advanceWheel();
    timer = setInterval(advanceWheel, 1500);
  }
  document.addEventListener("visibilitychange", updatePlayback);
  reducedMotion.addEventListener("change", updatePlayback);
  updatePlayback();
})();
