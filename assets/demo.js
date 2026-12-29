(() => {
  const get = id => document.getElementById(id);
  const es = document.documentElement.lang.startsWith('es');
  const text = (a, b) => es ? a : b;
  let online = true;
  let total = 0;
  let delivered = 0;
  let timer;

  function render() {
    const pending = total - delivered;
    const state = !online ? text('Sin conexión', 'Offline')
      : pending ? text('Sincronizando', 'Syncing') : text('Conectado', 'Online');
    get('state').textContent = state;
    get('state').classList.toggle('offline', !online);
    get('toggle').textContent = online ? text('Desconectar', 'Disconnect') : text('Reconectar', 'Reconnect');
    get('total').textContent = total;
    get('queue').textContent = pending;
    get('sent').textContent = delivered;
    get('live').textContent = state + text(
      '. Lecturas ' + total + '. En cola ' + pending + '. En servidor ' + delivered,
      '. Readings ' + total + '. Queued ' + pending + '. On server ' + delivered);
    if (online && pending && !timer) {
      timer = setTimeout(() => {
        timer = null;
        delivered++;
        render();
      }, 420);
    }
  }
  function stop() {
    clearTimeout(timer);
    timer = null;
  }
  get('toggle').onclick = () => {
    stop();
    online = !online;
    render();
  };
  get('read').onclick = () => { total++; render(); };
  get('reset').onclick = () => {
    stop();
    total = delivered = 0;
    online = true;
    render();
  };
  render();
  const shelf = get('width');
  const products = [
    {name:text('Café','Coffee'), width:10, demand:5},
    {name:text('Leche','Milk'), width:15, demand:4},
    {name:text('Cereal','Cereal'), width:20, demand:3}
  ];
  const demand = products.reduce((sum, item) => sum + item.demand, 0);
  // Exhaustive search across 60 possible layouts. Break ties by space used.
  function plan() {
    const cm = shelf.valueAsNumber;
    let best = {units:0, used:0};
    for (let a=1; a<=products[0].demand; a++) {
      for (let b=1; b<=products[1].demand; b++) {
        for (let c=1; c<=products[2].demand; c++) {
          const counts = [a,b,c];
          const units = a+b+c;
          const used = products.reduce((sum, item, i) => sum + counts[i]*item.width, 0);
          if (used<=cm && (units>best.units || (units===best.units && used>best.used))) {
            best = {counts, units, used};
          }
        }
      }
    }
    const layout = get('layout');
    get('width-value').textContent = cm+' cm';
    shelf.setAttribute('aria-valuetext', cm+' cm');
    layout.style.width = 100*cm/Number(shelf.max)+'%';
    layout.replaceChildren();
    get('allocation').replaceChildren();
    products.forEach(({name,width}, i) => {
      const key = document.createElement('span');
      key.className = 'sku-'+i;
      key.textContent = name+' × '+best.counts[i];
      get('allocation').append(key);
      for (let n=0; n<best.counts[i]; n++) {
        const pack = document.createElement('i');
        pack.className = 'sku-'+i;
        pack.style.width = 100*width/cm+'%';
        layout.append(pack);
      }
    });
    get('coverage').textContent = text(
      best.units+' de '+demand+' unidades · '+(cm-best.used)+' cm libres',
      best.units+' of '+demand+' units · '+(cm-best.used)+' cm free');
  }
  shelf.addEventListener('input',plan);
  plan();
  get('demo').hidden = false;
  document.querySelectorAll('a[href="#demo"], a[href="#iot"]').forEach(a => a.hidden = false);
})();
