(() => {
  const page = document.getElementById("projects-page");
  const title = document.getElementById("projects-page-title");
  const header = document.querySelector(".site-header");
  const headerLogo = header.querySelector(".logo img");
  const originalLogoSource = headerLogo.getAttribute("src");
  const transparentLogoSource = originalLogoSource;
  const transparentLogo = new Image();
  transparentLogo.src = transparentLogoSource;

  function setTransparentLogo(active) {
    const source = active ? transparentLogoSource : originalLogoSource;
    if (headerLogo.getAttribute("src") !== source) headerLogo.setAttribute("src", source);
  }
  const hero = page.querySelector(".projects-hero");
  const heroStage = hero.querySelector(".projects-hero-stage");
  const worksSection = page.querySelector(".what-we-do");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let heroFrame = 0;
  let burstValue = 0;
  let lastBurstTime = 0;
  let introPlayed = false;
  let introAnimations = [];
  function finishIntro() {
    introAnimations.forEach(animation => animation.cancel());
    introAnimations = [];
  }
  function playIntro() {
    if (introPlayed) return;
    introPlayed = true;
    if (reducedMotion.matches) return;
    const timing = { duration: 700, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'backwards' };
    introAnimations = [
      heroStage.querySelector('.hero-mark').animate([
        { opacity: 0, transform: 'translate(-50%, -50%) scale(.95)' },
        { opacity: 1, transform: 'translate(-50%, -50%) scale(1)' }
      ], timing),
      heroStage.querySelector('.projects-hero-intro').animate([
        { opacity: 0, transform: 'translateX(-20px)' },
        { opacity: 1, transform: 'translateX(0)' }
      ], { ...timing, delay: 140 }),
      heroStage.querySelector('.hero-projects').animate([
        { opacity: 0, transform: 'translateX(20px)' },
        { opacity: 1, transform: 'translateX(0)' }
      ], { ...timing, delay: 200 })
    ];
    // Release animation overrides so the scroll-driven opacity takes over.
    introAnimations.forEach(animation => {
      animation.finished.then(() => animation.cancel()).catch(() => {});
    });
  }

  function renderHero(time = performance.now()) {
    heroFrame = 0;
    if (page.hidden) return;
    if (page.scrollTop > 0 || reducedMotion.matches) finishIntro();
    if (reducedMotion.matches) {
      if (worksSection.parentElement === heroStage) hero.after(worksSection);
    } else if (worksSection.parentElement !== heroStage) {
      heroStage.append(worksSection);
    }
    const progress = reducedMotion.matches ? 1 : Math.min(1, Math.max(0,
      (page.scrollTop - hero.offsetTop) / (heroStage.offsetHeight * .85)));
    heroStage.style.setProperty("--hero-progress", progress.toFixed(4));
    setTransparentLogo(progress > 0);
    const burstTarget = reducedMotion.matches ? 1 : Math.min(1, Math.max(0,
      ((page.scrollTop - hero.offsetTop) / heroStage.offsetHeight - 1.1) / .65));
    const delta = lastBurstTime ? Math.min(50, time - lastBurstTime) : 16.67;
    lastBurstTime = time;
    // Smooth wheel steps over time; ease both ends of the circular reveal.
    if (reducedMotion.matches || page.scrollTop === 0 || page.scrollTop > hero.offsetTop + hero.offsetHeight) {
      burstValue = burstTarget;
    } else {
      burstValue += (burstTarget - burstValue) * (1 - Math.exp(-delta / 110));
      if (Math.abs(burstTarget - burstValue) < .0002) burstValue = burstTarget;
    }
    const burstEase = burstValue * burstValue * (3 - 2 * burstValue);
    const radius = Math.hypot(heroStage.clientWidth, heroStage.clientHeight) / 2 + 2;
    worksSection.style.setProperty("--burst-radius", `${(radius * burstEase).toFixed(2)}px`);
    worksSection.style.setProperty("--burst-content", Math.min(1, burstValue / .6).toFixed(4));
    worksSection.style.clipPath = burstValue === 1 ? 'none' : '';
    worksSection.style.willChange = burstValue > 0 && burstValue < 1 ? 'clip-path' : 'auto';
    worksSection.inert = burstValue === 0;
    if (burstValue !== burstTarget) queueHero();
    else lastBurstTime = 0;
  }

  function queueHero() {
    if (!heroFrame) heroFrame = requestAnimationFrame(renderHero);
  }
  page.addEventListener("scroll", queueHero, { passive: true });
  window.addEventListener("resize", queueHero);
  reducedMotion.addEventListener("change", queueHero);
  const logoBanner = document.querySelector(".logo-banner");
  const footer = document.querySelector("footer#contact");
  page.querySelector('.projects-next-link')?.addEventListener('click', event => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    page.scrollTo({
      top: page.scrollTop + footer.getBoundingClientRect().top - page.getBoundingClientRect().top,
      behavior: reducedMotion.matches ? 'instant' : 'smooth'
    });
    footer.tabIndex = -1;
    footer.focus({ preventScroll: true });
  });
  const headerPlaceholder = document.createTextNode("");
  const logoBannerPlaceholder = document.createTextNode("");
  const footerPlaceholder = document.createTextNode("");
  header.before(headerPlaceholder);
  logoBanner.before(logoBannerPlaceholder);
  footer.before(footerPlaceholder);
  let returnFocus;
  let previousOverflow = "";
  let inactiveElements = [];

  function scrollToDesign() {
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (page.hidden || location.hash !== '#/projects/design') return;
      const section = page.querySelector('.design-gallery');
      page.scrollTo({ top: page.scrollTop + section.getBoundingClientRect().top - page.getBoundingClientRect().top, behavior: 'instant' });
      const heading = section.querySelector('h2');
      heading.tabIndex = -1;
      heading.focus({ preventScroll: true });
    }));
  }
  function renderRoute() {
    const isDesign = location.hash === '#/projects/design';
    const isProjects = location.hash === "#/projects" || isDesign;
    if (isProjects === !page.hidden) {
      if (isDesign) scrollToDesign();
      else if (isProjects) page.scrollTo({ top: 0, behavior: 'instant' });
      return;
    }

    if (isProjects) {
      returnFocus = document.activeElement;
      previousOverflow = document.body.style.overflow;
      heroStage.prepend(header);
      page.append(logoBanner, footer);
      inactiveElements = [...document.body.children]
        .filter(element => element !== page && !["SCRIPT", "STYLE"].includes(element.tagName)
          && !element.matches(".menu, .menu-dim, .policy-modal, .inquiry-dialog, .site-cursor, .channel-shortcut, .floating"))
        .map(element => [element, element.inert]);
      inactiveElements.forEach(([element]) => { element.inert = true; });
      document.body.style.overflow = "hidden";
      document.body.classList.add("projects-route-open");
      document.documentElement.classList.add("projects-route-open");
      page.hidden = false;
      page.scrollTop = 0;
      renderHero();
      playIntro();
      document.title = "PROJECTS | MEDI&MEDI";
      title.focus({ preventScroll: true });
      if (isDesign) scrollToDesign();
    } else {
      finishIntro();
      page.hidden = true;
      setTransparentLogo(false);
      headerPlaceholder.after(header);
      logoBannerPlaceholder.after(logoBanner);
      footerPlaceholder.after(footer);
      document.body.classList.remove("projects-route-open");
      document.documentElement.classList.remove("projects-route-open");
      document.body.style.overflow = previousOverflow;
      inactiveElements.forEach(([element, wasInert]) => { element.inert = wasInert; });
      inactiveElements = [];
      document.title = "MEDI&MEDI";
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true });
      const target = document.getElementById(location.hash.slice(1));
      if (target) requestAnimationFrame(() => target.scrollIntoView());
      else if (location.hash === "#/") window.scrollTo(0, 0);
    }
  }

  window.addEventListener("hashchange", renderRoute);
  window.addEventListener('load', () => {
    if (location.hash === '#/projects/design') scrollToDesign();
  }, { once: true });
  renderRoute();
})();
