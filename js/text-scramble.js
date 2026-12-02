// Keep the real text's layout and accessible name while decorative glyphs resolve.
export function setupTextScramble({ targets, trigger, page }) {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  if (reduced.matches || !('IntersectionObserver' in window)) return;
  const symbols = '#%/+_<>*';
  let scrambleFrame = 0;
  let finished = false;
  const lines = targets.map(element => {
    const text = element.textContent;
    const source = document.createElement('span');
    source.className = 'scramble-source';
    source.textContent = text;
    const overlay = document.createElement('span');
    overlay.className = 'scramble-overlay';
    overlay.setAttribute('aria-hidden', 'true');
    element.replaceChildren(source, overlay);
    element.classList.add('scramble-text');
    return { element, text, source, overlay, cells: [] };
  });
  function finishScramble() {
    finished = true;
    cancelAnimationFrame(scrambleFrame);
    lines.forEach(({element, text}) => {
      element.classList.remove('scramble-text');
      element.textContent = text;
    });
    copyObserver.disconnect();
  }
  function startScramble() {
    lines.forEach(line => {
      const size = parseFloat(getComputedStyle(line.element).fontSize);
      line.cells = Array.from(line.text, (letter, index) => {
        const range = document.createRange();
        range.setStart(line.source.firstChild, index);
        range.setEnd(line.source.firstChild, index + 1);
        const cell = document.createElement('span');
        cell.className = 'scramble-cell';
        cell.style.width = `${range.getBoundingClientRect().width / size}em`;
        line.overlay.append(cell);
        return cell;
      });
    });
    const started = performance.now();
    let lastTick = -1;
    function tick(now) {
      if (reduced.matches || document.hidden || page.hidden) { finishScramble(); return; }
      const elapsed = now - started;
      if (elapsed >= 1050) { finishScramble(); return; }
      const step = Math.floor(elapsed / 55);
      if (step !== lastTick) {
        lastTick = step;
        lines.forEach((line, lineIndex) => {
          const progress = Math.max(0, Math.min(1, (elapsed - lineIndex * 130) / 790));
          const resolved = Math.floor(progress * (line.text.length + 3));
          line.cells.forEach((cell, index) => {
            const letter = line.text[index];
            cell.textContent = letter === ' ' ? '\u00a0'
              : index < resolved - 2 || progress === 1 ? letter
              : (lineIndex === 0 || index <= resolved) && elapsed >= lineIndex * 130
                ? symbols[Math.floor(Math.random() * symbols.length)] : '\u00a0';
          });
        });
      }
      scrambleFrame = requestAnimationFrame(tick);
    }
    scrambleFrame = requestAnimationFrame(tick);
  }
  const copyObserver = new IntersectionObserver(entries => {
    if (finished || page.hidden || !entries.some(entry => entry.isIntersecting)) return;
    copyObserver.disconnect();
    startScramble();
  }, { root: page, threshold: .35 });
  copyObserver.observe(trigger);
  reduced.addEventListener('change', () => { if (reduced.matches && !finished) finishScramble(); });
}
