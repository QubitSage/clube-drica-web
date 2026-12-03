(() => {
  function getCarouselArrowState(scrollLeft, clientWidth, scrollWidth) {
    const maxScroll = scrollWidth - clientWidth;
    const prevDisabled = scrollLeft <= 2;
    const nextDisabled = maxScroll <= 2 || scrollLeft >= maxScroll - 2;
    return { prevDisabled, nextDisabled };
  }

  globalThis.ClubeDrica = Object.assign(globalThis.ClubeDrica || {}, {
    getCarouselArrowState,
  });

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const row = document.getElementById('badges');
  const arrows = Array.from(document.querySelectorAll('.arrows button'));
  if (!row || !arrows.length) return;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  function syncArrows() {
    const { prevDisabled, nextDisabled } = getCarouselArrowState(
      row.scrollLeft,
      row.clientWidth,
      row.scrollWidth
    );
    arrows.forEach((button) => {
      button.disabled = Number(button.dataset.dir) < 0 ? prevDisabled : nextDisabled;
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
