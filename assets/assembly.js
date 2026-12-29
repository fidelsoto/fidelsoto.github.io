// Scroll triggers playback. A press toggles the destination from the last rendered frame.
(() => {
  const chip = document.querySelector('.chip');
  const control = chip.closest('.processor');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const find = id => chip.querySelector('#' + id);
  const board = [0, 1, 2].map(i => find('board-' + i));
  const links = [0, 1].map(i => {
    const group = find('pins-' + i);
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
  const power = find('power');
  const aura = find('aura-layer');
  const radiance = find('radiance');
  const rays = find('rays');
  const shock = find('shock');
  const sheen = find('sheen');
  const facets = find('facets');
  const glints = [...facets.children];
  const clamp = n => Math.max(0, Math.min(1, n));
  function ease(start, end, t) {
    const v = clamp((t - start) / (end - start));
    return v * v * (3 - 2 * v);
  }
  const envelope = (a, b, c, t) => ease(a, b, t) * (1 - ease(b, c, t));
  const transform = (el, value) => el.setAttribute('transform', value);
  const move = (el, y) => transform(el, 'translate(0 ' + y + ')');
  const alpha = (el, value) => el.setAttribute('opacity', clamp(value));
  const lockTime = 1340;
  const duration = lockTime + 1440;

  // Pull each plate into its socket and settle after a small compression.
  function dock(t) {
    return 82 * ease(0, 420, t) + 4 * envelope(315, 420, 545, t);
  }
  function assemble(t) {
    const lift = 54 * ease(0, lockTime, t) + 6 * envelope(0, 220, 520, t);
    const lower = dock(t - 235);
    const upper = dock(t - 795);
    const offsets = [-lift, lower - lift, lower + upper - lift];
    board.forEach((node, i) => move(node, offsets[i]));
    links.forEach(({group, pins}, i) => {
      move(group, offsets[i]);
      const gap = 93 + offsets[i] - offsets[i+1];
      pins.forEach(({guide, wire, pulse}, index) => {
        const time = t - i * 560 - (index % 5) * 27;
        const reach = ease(0, 240, time);
        transform(guide, 'scale(1 ' + gap / 93 + ')');
        transform(wire, 'scale(1 ' + gap * reach / 93 + ')');
        move(pulse, -gap * reach);
        alpha(pulse, ease(0, 50, time) - .72 * ease(235, 390, time)
          + .65 * envelope(470, 570, 750, time));
      });
    });
    alpha(power, ease(970, lockTime, t));
  }

  // The finish is aligned to the locked geometry. Let the reflected light
  // move across the edges, then leave the chip lit without an idle loop.
  function light(t) {
    const burst = envelope(-30, 115, 710, t);
    const wave = 1 - Math.pow(1 - clamp(t / 800), 3);
    const sweep = ease(100, 1140, t);
    alpha(aura, .32 * envelope(-880, -680, -340, t) + .73 * ease(-240, 160, t) + .35 * burst);
    alpha(radiance, .9 * ease(0, 120, t));
    alpha(shock, envelope(0, 85, 670, t));
    transform(shock, 'translate(330 305) scale(' + (.72 + .65 * wave) + ')');
    alpha(rays, .9 * envelope(0, 120, 730, t));
    const radius = .65 + .53 * wave;
    transform(rays, 'translate(330 289) scale(' + radius + ' ' + .72 * radius + ')');
    traces.forEach((line, i) => {
      const phase = t - (i % 4) * 47;
      const surge = ease(-180, 640, phase);
      alpha(line, surge * .53 + envelope(-130, 180, 640, phase));
      line.setAttribute('stroke-dashoffset', .16 - .98 * surge);
    });
    alpha(sheen, envelope(100, 595, 1140, t));
    transform(sheen, 'translate(' + (-75 + 810 * sweep) + ' 290) skewX(-23)');
    alpha(facets, ease(0, 200, t));
    glints.forEach((star, i) => {
      const phase = t - 145 * i;
      const gleam = envelope(245, 510, 930, phase);
      const size = .32 + .2 * (i % 2) + .8 * gleam;
      const x = star.x.baseVal.value;
      const y = star.y.baseVal.value;
      transform(star, 'translate(' + x + ' ' + y + ') scale(' + size + ') translate(' + -x + ' ' + -y + ')');
      alpha(star, .84 * gleam + .68 * ease(230, 880, phase));
    });
  }

  const reverseSpeed = 1.25;
  let frame = 0, started = 0, position = 0, from = 0;
  let previousY = Math.max(0, scrollY);
  const closeLabel = control.getAttribute('aria-label');
  const finishLights = [radiance, shock, rays, sheen, facets];
  let reversePending = false;

  function draw(time) {
    if (time < lockTime || position < lockTime) assemble(Math.min(time, lockTime));
    light(time - lockTime);
    position = time;
  }

  function start(backwards) {
    cancelAnimationFrame(frame);
    reversePending = false;
    chip.dataset.state = backwards ? 'reversing' : 'playing';
    control.setAttribute('aria-label', backwards ? closeLabel : control.dataset.openLabel);
    // The plates are stationary during the shine. Fade it while opening
    // instead of making the user wait for the entire light show to rewind.
    if (backwards && position > lockTime) {
      for (const el of finishLights) {
        const opacity = getComputedStyle(el).opacity;
        el.getAnimations().forEach(animation => animation.cancel());
        if (Number(opacity) > 0) el.animate([{opacity}, {opacity:0}], 120);
      }
    }
    started = performance.now();
    from = Math.min(position, lockTime);
    frame = requestAnimationFrame(tick);
  }

  function tick(now) {
    const elapsed = Math.max(0, now - started);
    const backwards = chip.dataset.state === 'reversing';
    draw(backwards ? Math.max(0, from - elapsed * reverseSpeed) : Math.min(duration, from + elapsed));
    if (backwards ? position > 0 : position < duration) {
      frame = requestAnimationFrame(tick);
      return;
    }
    frame = 0;
    if (backwards) {
      chip.dataset.state = 'ready';
      return;
    }
    chip.dataset.state = 'complete';
    if (reversePending) start(true);
  }

  function trigger() {
    const y = Math.max(0, scrollY);
    const delta = y - previousY;
    previousY = y;
    if (!delta || reduced.matches || chip.dataset.state === 'reversing') return;
    const rect = chip.getBoundingClientRect();
    if (delta > 0) {
      reversePending = false;
      if (chip.dataset.state === 'ready' && rect.top + rect.height * .65 <= innerHeight && rect.bottom > 0) {
        start(false);
      }
    } else if (rect.bottom > 0) {
      // Finish the shine before honoring an upward scroll during assembly.
      if (chip.dataset.state === 'playing') reversePending = true;
      if (chip.dataset.state === 'complete') start(true);
    }
  }

  function reset() {
    cancelAnimationFrame(frame);
    frame = 0;
    previousY = Math.max(0, scrollY);
    reversePending = false;
    finishLights.forEach(el => el.getAnimations().forEach(animation => animation.cancel()));
    draw(0);
    control.disabled = false;
    control.setAttribute('aria-label', reduced.matches ? control.dataset.staticLabel : closeLabel);
    chip.dataset.state = reduced.matches ? 'static' : 'ready';
  }
  control.addEventListener('click', event => {
    // Each press gets its own light, even if the previous pulse is still fading.
    const rect = control.getBoundingClientRect();
    const pulse = document.createElement('span');
    pulse.className = 'chip-pulse';
    pulse.setAttribute('aria-hidden', 'true');
    pulse.style.setProperty('--x', event.detail ? (event.clientX - rect.left) + 'px' : '50%');
    pulse.style.setProperty('--y', event.detail ? (event.clientY - rect.top) + 'px' : '50%');
    pulse.addEventListener('animationend', () => pulse.remove(), {once:true});
    control.append(pulse);
    if (!reduced.matches) {
      const {state} = chip.dataset;
      start(state === 'playing' || state === 'complete');
    }
  });
  addEventListener('scroll', trigger, {passive:true});
  reduced.addEventListener('change', reset);
  reset();
})();
