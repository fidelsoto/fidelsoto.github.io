// Leave navigation, modified clicks and downloads to the browser.
for (const link of document.querySelectorAll('.action-link')) {
  const external = link.target === '_blank';
  function activate(event) {
    const box = link.getBoundingClientRect();
    const pointer = event.type === 'pointerdown' || event.detail > 0;
    link.style.setProperty('--hit-x', pointer ? event.clientX - box.left + 'px' : '50%');
    link.style.setProperty('--hit-y', pointer ? event.clientY - box.top + 'px' : '50%');
    if (link.classList.contains('firing')) {
      link.classList.remove('firing');
      void link.offsetWidth; // Restart a running sequence on rapid presses.
    }
    link.classList.add('firing');
  }

  // Light the outbound link before the new tab receives focus.
  if (external) {
    link.addEventListener('pointerdown', event => {
      if (event.isPrimary && event.button === 0) activate(event);
    });
  }
  link.addEventListener('click', event => {
    if (!external || !event.detail || !link.classList.contains('firing')) activate(event);
  });
  link.addEventListener('animationend', event => {
    if (event.target === link && !event.pseudoElement) link.classList.remove('firing');
  });
}
