// Draw the contacts first, then close each gap while keeping its pins attached.
(() => {
  const chip = document.querySelector('.chip');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const board = [0, 1, 2].map(i => chip.querySelector('#board-' + i));
  const links = [0, 1].map(i => {
    const group = chip.querySelector('#pins-' + i);
    return {
      group,
      pins: [...group.children].map(pin => ({
        guide: pin.querySelector('.guide'),
        wire: pin.querySelector('.bridge'),
        pulse: pin.querySelector('.pulse')
      }))
    };
  });
  const traces = chip.querySelectorAll('.trace');
  const power = chip.querySelector('#power');
  const clamp = x => Math.max(0, Math.min(1, x));
  const ease = (start, end, p) => {
    const x = clamp((p - start) / (end - start));
    return x * x * (3 - 2 * x);
  };
  const move = (el, y) => el.setAttribute('transform', 'translate(0 ' + y + ')');
  let start = 0, range = 1, frame = 0, previous;

  function paint() {
    frame = 0;
    const p = reduced.matches ? 0 : clamp((scrollY - start) / range);
    if (p === previous) return;
    previous = p;
    const lift = 13 * ease(0, 1, p);
    const lower = 82 * ease(.15, .61, p);
    const upper = 82 * ease(.5, .96, p);
    const offsets = [-lift, lower - lift, lower + upper - lift];
    board.forEach((node, i) => move(node, offsets[i]));

    links.forEach(({group, pins}, i) => {
      move(group, offsets[i]);
      const gap = 93 + offsets[i] - offsets[i+1];
      pins.forEach(({guide, wire, pulse}, index) => {
        const delay = i * .35 + (index % 5) * .015;
        const reach = ease(delay, delay + .25, p);
        guide.setAttribute('transform', 'scale(1 ' + gap / 93 + ')');
        wire.setAttribute('transform', 'scale(1 ' + gap * reach / 93 + ')');
        move(pulse, -gap * reach);
        pulse.setAttribute('opacity', Math.min(1, reach * 5) * (1 - .65 * ease(.8, 1, reach)));
      });
    });
    const glow = ease(.66, 1, p);
    power.setAttribute('opacity', glow);
    traces.forEach(line => {
      line.setAttribute('opacity', glow);
      line.setAttribute('stroke-dashoffset', .16 - .98 * glow);
    });
  }

  function queue() {
    if (!frame && !document.hidden) frame = requestAnimationFrame(paint);
  }
  function measure() {
    const rect = chip.getBoundingClientRect();
    const top = scrollY + rect.top;
    // On short screens, wait until the chip is in view.
    start = Math.max(0, top + rect.height * .86 - innerHeight);
    range = Math.max(120, top + rect.height * .18 - start);
    queue();
  }
  const resize = new ResizeObserver(measure);
  resize.observe(chip);
  resize.observe(document.querySelector('.hero'));
  addEventListener('scroll', queue, {passive:true});
  addEventListener('resize', measure);
  addEventListener('pageshow', measure);
  reduced.addEventListener('change', queue);
  document.addEventListener('visibilitychange', queue);
  measure();
})();
