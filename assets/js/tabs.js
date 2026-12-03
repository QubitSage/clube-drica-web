(() => {
  function getNextTabIndex(key, currentIndex, total) {
    if (total <= 0) return -1;
    if (key === 'ArrowRight') return (currentIndex + 1) % total;
    if (key === 'ArrowLeft') return (currentIndex - 1 + total) % total;
    if (key === 'Home') return 0;
    if (key === 'End') return total - 1;
    return -1;
  }

  globalThis.ClubeDrica = Object.assign(globalThis.ClubeDrica || {}, {
    getNextTabIndex,
  });

  if (typeof document === 'undefined' || typeof window === 'undefined') return;

  const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
  if (!tabs.length) return;

  const reduceMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let activeTab = tabs.find((t) => t.getAttribute('aria-selected') === 'true') || tabs[0];

  function animatePanel(panel) {
    panel.classList.remove('is-in');
    void panel.offsetWidth;
    const items = panel.querySelectorAll('li');
    items.forEach((li, index) => {
      li.style.setProperty('--i', String(index));
    });
    panel.classList.add('is-in');
  }

  function keepTabInView(tab) {
    const bar = tab.parentElement;
    if (!bar || bar.scrollWidth <= bar.clientWidth) return;
    const left = tab.offsetLeft - 12;
    const right = tab.offsetLeft + tab.offsetWidth + 12;
    const behavior = reduceMotion() ? 'auto' : 'smooth';
    if (left < bar.scrollLeft) {
      bar.scrollTo({ left, behavior });
    } else if (right > bar.scrollLeft + bar.clientWidth) {
      bar.scrollTo({ left: right - bar.clientWidth, behavior });
    }
  }

  function selectTab(nextTab, moveFocus = false) {
    if (!nextTab) return;
    activeTab = nextTab;
    let activePanel = null;

    tabs.forEach((tab) => {
      const selected = tab === activeTab;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      if (panel) {
        panel.hidden = !selected;
        if (selected) activePanel = panel;
      }
    });

    if (activePanel) animatePanel(activePanel);
    keepTabInView(activeTab);
    if (moveFocus) activeTab.focus();
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', (event) => {
      const nextIndex = getNextTabIndex(event.key, index, tabs.length);
      if (nextIndex >= 0) {
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
      }
    });
  });
})();
