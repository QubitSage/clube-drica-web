(() => {
  const BADGE_FALLBACK_SRC = 'images/fallback-print.svg';

  function resolveFallbackTitle(headingText, imgAlt) {
    const trimmedHeading = typeof headingText === 'string' ? headingText.trim() : '';
    if (trimmedHeading) return trimmedHeading;
    return typeof imgAlt === 'string' ? imgAlt.trim() : '';
  }

  globalThis.ClubeDrica = Object.assign(globalThis.ClubeDrica || {}, {
    BADGE_FALLBACK_SRC,
    resolveFallbackTitle,
  });

  if (typeof document === 'undefined') return;

  const images = document.querySelectorAll('.tile__img img, .tabpanel__photo img, .badge__photo img');
  if (!images.length) return;

  const SVG_NS = 'http://www.w3.org/2000/svg';

  function applyFallback(img) {
    const box = img.closest('.tile__img, .tabpanel__photo, .badge__photo');
    if (!box || box.classList.contains('is-fallback')) return;

    box.classList.add('is-fallback');

    if (box.classList.contains('badge__photo')) {
      const fallbackImg = document.createElement('img');
      fallbackImg.className = 'img-fallback__img';
      fallbackImg.src = BADGE_FALLBACK_SRC;
      fallbackImg.width = 473;
      fallbackImg.height = 1024;
      fallbackImg.alt = '';
      fallbackImg.setAttribute('aria-hidden', 'true');
      box.appendChild(fallbackImg);
      return;
    }

    const wrap = document.createElement('div');
    wrap.className = 'img-fallback';
    wrap.setAttribute('aria-hidden', 'true');

    const svg = document.createElementNS(SVG_NS, 'svg');
    svg.setAttribute('class', 'img-fallback__mark');
    svg.setAttribute('viewBox', '0 0 100 100');

    const use = document.createElementNS(SVG_NS, 'use');
    use.setAttribute('href', '#i-spark');
    svg.appendChild(use);
    wrap.appendChild(svg);

    const tile = box.closest('.tile');
    const heading = tile && tile.querySelector('h3');
    const title = resolveFallbackTitle(heading && heading.textContent, img.alt);
    if (title) {
      const span = document.createElement('span');
      span.className = 'img-fallback__title';
      span.textContent = title;
      wrap.appendChild(span);
    }

    box.appendChild(wrap);
  }

  images.forEach((img) => {
    img.addEventListener('error', () => applyFallback(img));
    if (img.dataset.broken === '1' || (img.complete && img.naturalWidth === 0 && img.currentSrc)) {
      applyFallback(img);
    }
  });
})();
