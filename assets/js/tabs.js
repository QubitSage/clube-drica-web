(() => {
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
      let nextIndex = -1;
      if (event.key === 'ArrowRight') nextIndex = (index + 1) % tabs.length;
      else if (event.key === 'ArrowLeft') nextIndex = (index - 1 + tabs.length) % tabs.length;
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = tabs.length - 1;
      if (nextIndex >= 0) {
        event.preventDefault();
        selectTab(tabs[nextIndex], true);
      }
    });
  });
})();
