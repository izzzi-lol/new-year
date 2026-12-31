(() => {
  'use strict';
  const button = document.getElementById('offline-status');
  const detail = document.getElementById('offline-detail');
  const dialog = document.getElementById('offline-info');
  let ready = false;
  function status() {
    button.textContent = ready ? (navigator.onLine ? 'ОФЛАЙН ГОТОВ' : 'БЕЗ СЕТИ / КОПИЯ') : 'ОФЛАЙН: ПОДГОТОВКА';
    button.classList.toggle('is-ready', ready);
    if (ready) detail.textContent = 'Страница и шифротекст сохранены. Интернет для открытия 31 декабря в 23:55 по твоему местному времени больше не нужен. После принятия ключа он тоже сохраняется в этом браузере.';
  }
  button.addEventListener('click', () => { if (!dialog.open) dialog.showModal(); });
  window.addEventListener('online', status);
  window.addEventListener('offline', status);
  async function prepare() {
    if (!('serviceWorker' in navigator)) throw new Error('unsupported');
    const registration = await navigator.serviceWorker.register('./sw.js', { scope: './', updateViaCache: 'none' });
    const active = await navigator.serviceWorker.ready;
    const worker = active.active;
    if (!worker) throw new Error('inactive');
    // Ask the active worker to verify every required resource, including fonts.
    const channel = new MessageChannel();
    const complete = await new Promise(resolve => {
      const timer = setTimeout(() => { channel.port1.close(); resolve(false); }, 8000);
      channel.port1.onmessage = event => {
        clearTimeout(timer);
        channel.port1.close();
        resolve(event.data && event.data.complete === true);
      };
      worker.postMessage({ type: 'CHECK_OFFLINE' }, [channel.port2]);
    });
    if (!complete) throw new Error('cache-incomplete');
    ready = true;
    status();
    if (registration.waiting) detail.textContent += ' Обновление готово: закрой все вкладки сайта и открой его снова.';
  }
  prepare().catch(() => {
    button.textContent = 'ОФЛАЙН НЕДОСТУПЕН';
    detail.textContent = 'Не удалось подготовить полную копию. Подключись к интернету и обнови страницу. Нужен HTTPS (или localhost) и разрешённое хранилище браузера.';
  });
})();
