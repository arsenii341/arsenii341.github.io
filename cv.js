(() => {
  const open = document.querySelector('.cv-open');
  const dialog = document.querySelector('#cv-dialog');
  const close = dialog.querySelector('.cv-close');
  const glassesButton = dialog.querySelector('[data-accessory="glasses"]');
  const glasses = dialog.querySelector('.cv-avatar-glasses');
  const tools = dialog.querySelector('.cv-tool-list');
  const levels = dialog.querySelector('.cv-levels');
  const updateToolsClearance = () => {
    if (!dialog.open || !matchMedia('(max-width: 767px)').matches) return;
    const clearance = Math.max(0, Math.ceil(levels.getBoundingClientRect().bottom - tools.getBoundingClientRect().top + 6));
    tools.style.setProperty('--cv-tools-clearance', `${clearance}px`);
  };
  const toolsObserver = new ResizeObserver(updateToolsClearance);
  toolsObserver.observe(levels);
  toolsObserver.observe(dialog);
  window.addEventListener('resize', updateToolsClearance);
  glassesButton.addEventListener('click', () => {
    const active = glassesButton.getAttribute('aria-pressed') !== 'true';
    glassesButton.setAttribute('aria-pressed', String(active));
    glassesButton.setAttribute('aria-label', active ? 'Снять очки' : 'Надеть очки');
    glasses.hidden = !active;
  });
  const notify = visible => {
    if (window.parent !== window) parent.postMessage({ type: 'portfolio-cv-visibility', visible }, location.origin);
  };
  open.addEventListener('click', () => { dialog.showModal(); updateToolsClearance(); notify(true); close.focus(); });
  close.addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', event => { if (event.target === dialog) dialog.close(); });
  dialog.addEventListener('close', () => { notify(false); open.focus(); });
})();
