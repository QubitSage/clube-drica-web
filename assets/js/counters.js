(() => {
  const nodes = Array.from(document.querySelectorAll('[data-count]'));
  if (!nodes.length) return;

  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reduce || !('IntersectionObserver' in window)) return;

  const duration = 1100;

  function formatValue(target, value) {
    return target >= 10000
      ? Math.round(value).toLocaleString('pt-BR')
      : String(Math.round(value));
  }

  function animateCounter(node) {
    if (node.dataset.done) return;
    node.dataset.done = '1';

    const target = Number(node.dataset.count);
    node.style.display = 'inline-block';
    node.style.minWidth = `${node.getBoundingClientRect().width}px`;
    node.style.fontVariantNumeric = 'tabular-nums';

    const start = performance.now();

    function step(now) {
      const progress = Math.max(0, Math.min(1, (now - start) / duration));
      const eased = 1 - Math.pow(1 - progress, 3);
      node.textContent = formatValue(target, target * eased);
      if (progress < 1) {
        requestAnimationFrame(step);
      } else {
        node.textContent = formatValue(target, target);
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
