(() => {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const queryAll = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function markGroup(selector, groupSelector) {
    queryAll(groupSelector).forEach((group) => {
      queryAll(selector, group).forEach((el, index) => {
        el.classList.add('rv');
        el.style.setProperty('--i', String(index));
      });
    });
  }

  // Letreiro contínuo: duplica conteúdo para o laço não ter emenda
  const marqueeSpan = document.querySelector('.marquee span');
  if (marqueeSpan) {
    marqueeSpan.innerHTML += marqueeSpan.innerHTML;
  }

  // Tamanho real de cada traço SVG para o desenho progressivo
  queryAll('.scribble path, .manifesto__wave path, .footer__mark svg path').forEach((path) => {
    try {
      path.style.setProperty('--len', String(Math.ceil(path.getTotalLength() + 2)));
    } catch {
      // Ignora caso o SVG não esteja renderizado
    }
  });

  const hero = document.querySelector('.hero');
  const drawTargets = queryAll('.scribble, .manifesto__wave, .arch, .footer__mark, .hand');

  if (reduce || !('IntersectionObserver' in window)) {
    drawTargets.forEach((el) => el.classList.add('in'));
    if (hero) hero.classList.add('in');
    return;
  }

  markGroup('.cards .card', '.cards');
  markGroup('.pile li', '.pile');
  markGroup('.quote', '.quotes');
  markGroup('.tile', '.tiles');
  markGroup('.plan', '.plans');
  markGroup('.faq details', '.faq');
  markGroup('.badge', '.badges');

  queryAll(
    'main .headline, main .kicker, main .lead, main .statement, .panel, .world, .tabs, .footer__top, .manifesto__note, .stk'
  ).forEach((el) => el.classList.add('rv'));

  const badgeBox = document.getElementById('badges');
  const revealTargets = Array.from(new Set([
    ...queryAll('.rv').filter((el) => !el.classList.contains('badge')),
    ...drawTargets,
  ]));

  function cleanupReveal(el) {
    if (!el.classList.contains('rv')) return;

    const style = getComputedStyle(el);
    const durations = style.transitionDuration.split(',').map((d) => parseFloat(d) || 0);
    if (!durations.some((d) => d > 0)) {
      el.classList.remove('rv', 'in');
      return;
    }

    const waitProp = style.animationName !== 'none' ? 'opacity' : 'transform';

    const onEnd = (event) => {
      if (event.target !== el) return;
      if (event.type === 'transitionend' && event.propertyName !== waitProp) return;
      el.removeEventListener('transitionend', onEnd);
      el.removeEventListener('transitioncancel', onEnd);
      el.classList.remove('rv', 'in');
    };

    el.addEventListener('transitionend', onEnd);
    el.addEventListener('transitioncancel', onEnd);
  }

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      reveal(entry.target);
      observer.unobserve(entry.target);
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.01 });

  function reveal(el) {
    el.classList.add('in');
    cleanupReveal(el);
    if (el.matches('.statement, .lead, .panel')) {
      queryAll('.hand', el).forEach((hand) => {
        hand.classList.add('in');
        observer.unobserve(hand);
      });
    }
  }

  revealTargets.forEach((el) => observer.observe(el));

  if (badgeBox) {
    const badgesObserver = new IntersectionObserver((entries) => {
      if (!entries[0].isIntersecting) return;
      queryAll('.badge', badgeBox).forEach(reveal);
      badgesObserver.disconnect();
    }, { threshold: 0.15 });
    badgesObserver.observe(badgeBox);
  }

  if (hero) {
    requestAnimationFrame(() => {
      requestAnimationFrame(() => hero.classList.add('in'));
    });
  }

  // Parallax leve na faixa de foto (somente desktop com ponteiro fino)
  const heroImg = document.querySelector('.hero__photo img');
  const heroBox = heroImg && heroImg.parentElement;
  if (heroImg && heroBox && window.matchMedia('(pointer: fine)').matches) {
    let ticking = false;

    function updateParallax() {
      const rect = heroBox.getBoundingClientRect();
      if (rect.bottom > 0 && rect.top < window.innerHeight) {
        const offset = (rect.top + rect.height / 2 - window.innerHeight / 2) / window.innerHeight;
        heroImg.style.transform = `translateY(${(offset * -6).toFixed(2)}%) scale(1.12)`;
      }
      ticking = false;
    }

    function requestParallax() {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(updateParallax);
    }

    updateParallax();
    window.addEventListener('scroll', requestParallax, { passive: true });
    window.addEventListener('resize', requestParallax, { passive: true });
  }
})();
