(() => {
  const items = Array.from(document.querySelectorAll('.faq details'));
  if (!items.length) return;

  // Navegadores com interpolate-size animam ::details-content nativamente no CSS.
  if (typeof CSS !== 'undefined' && CSS.supports && CSS.supports('interpolate-size', 'allow-keywords')) {
    return;
  }

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  items.forEach((details) => {
    const summary = details.querySelector('summary');
    const content = details.querySelector('p');
    if (!summary || !content || typeof details.animate !== 'function') return;

    let animation = null;

    summary.addEventListener('click', (event) => {
      if (reduceMotion()) return;
      event.preventDefault();

      if (animation) animation.cancel();
      const startHeight = details.offsetHeight;
      const opening = !details.open;

      if (opening) details.open = true;
      const endHeight = opening ? details.scrollHeight : summary.offsetHeight;

      details.style.overflow = 'hidden';
      animation = details.animate(
        { height: [`${startHeight}px`, `${endHeight}px`] },
        { duration: 320, easing: 'cubic-bezier(.22,1,.36,1)' }
      );

      animation.addEventListener('finish', () => {
        if (!opening) details.open = false;
        details.style.overflow = '';
        animation = null;
      }, { once: true });

      animation.addEventListener('cancel', () => {
        details.style.overflow = '';
        animation = null;
      }, { once: true });
    });
  });
})();
