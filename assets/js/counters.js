(() => {
  function formatCounterValue(target, value) {
    return target >= 10000
      ? Math.round(value).toLocaleString('pt-BR')
      : String(Math.round(value));
  }

  function computeCounterProgress(now, start, duration) {
    if (duration <= 0) return 1;
    return Math.max(0, Math.min(1, (now - start) / duration));
  }

  globalThis.ClubeDrica = Object.assign(globalThis.ClubeDrica || {}, {
    formatCounterValue,
    computeCounterProgress,
  });

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const nodes = Array.from(document.querySelectorAll('[data-count]'));
  if (!nodes.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const duration = 1100;

  function animateCounter(node) {
    if (node.dataset.done) return;
    node.dataset.done = '1';

    const target = Number(node.dataset.count);
    node.style.display = 'inline-block';
    node.style.minWidth = `${node.getBoundingClientRect().width}px`;
    node.style.fontVariantNumeric = 'tabular-nums';

    const start = performance.now();

    function step(now) {
      const progress = computeCounterProgress(now, start, duration);
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = formatCounterValue(target, target * eased);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        node.textContent = formatCounterValue(target, target);
        node.style.minWidth = '';
      }
    }

    step(start);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      animateCounter(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });

  nodes.forEach((node) => observer.observe(node));
})();
