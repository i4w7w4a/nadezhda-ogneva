(() => {
  const header = document.querySelector('.masthead');
  const menu = header?.querySelector('.nav-toggle');
  const nav = header?.querySelector('.navigation');
  if (menu && nav) {
    const setMenu = open => {
      menu.setAttribute('aria-expanded', String(open));
      menu.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
      header.classList.toggle('is-open', open);
    };
    menu.addEventListener('click', event => {
      const open = !header.classList.contains('is-open');
      setMenu(open);
      if (open && event.detail === 0) nav.querySelector('a')?.focus();
    });
    document.addEventListener('click', event => {
      if (!menu.contains(event.target) && header.classList.contains('is-open')) setMenu(false);
    });
    document.addEventListener('focusin', event => {
      if (!header.contains(event.target)) setMenu(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && header.classList.contains('is-open')) {
        setMenu(false);
        menu.focus();
      }
    });
    matchMedia('(max-width:1000px)').addEventListener('change', () => setMenu(false));
  }
  // Start below the fold. A direct link to a section stays immediately visible.
  if ('IntersectionObserver' in window && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
    const entrances = new IntersectionObserver(entries => {
      for (const {target, isIntersecting} of entries) {
        if (!isIntersecting) continue;
        target.classList.remove('is-waiting');
        target.classList.add('arrived');
        target.addEventListener('animationend', () => target.classList.remove('arrived'), {once:true});
        entrances.unobserve(target);
      }
    }, {rootMargin:'0px 0px 7% 0px'});
    document.querySelectorAll('[data-reveal]').forEach(item => {
      if (item.getBoundingClientRect().top < innerHeight) return;
      item.classList.add('is-waiting');
      entrances.observe(item);
      item.addEventListener('focusin', () => item.classList.remove('is-waiting'), {once:true});
    });
  }
})();
