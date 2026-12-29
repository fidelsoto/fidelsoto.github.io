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
  get('demo').hidden = false;
  document.querySelector('a[href="#demo"]').hidden = false;
})();
