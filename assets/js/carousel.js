(() => {
  const row = document.getElementById('badges');
  const arrows = Array.from(document.querySelectorAll('.arrows button'));
  if (!row || !arrows.length) return;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncArrows() {
    const maxScroll = row.scrollWidth - row.clientWidth;
    const atStart = row.scrollLeft <= 2;
    const atEnd = maxScroll <= 2 || row.scrollLeft >= maxScroll - 2;
    arrows.forEach((button) => {
      button.disabled = Number(button.dataset.dir) < 0 ? atStart : atEnd;
    });
  }

  arrows.forEach((button) => {
    button.addEventListener('click', () => {
      if (button.disabled) return;
      const direction = Number(button.dataset.dir);
      row.scrollBy({
        left: direction * (row.clientWidth * 0.8),
        behavior: reduceMotion() ? 'auto' : 'smooth',
      });
    });
  });

  row.addEventListener('scroll', syncArrows, { passive: true });
  window.addEventListener('resize', syncArrows, { passive: true });
  syncArrows();
})();
