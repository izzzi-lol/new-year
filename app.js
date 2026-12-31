(() => {
  'use strict';
  const $ = id => document.getElementById(id);
  const cipher = window.HolidayCipher;
  const verifier = window.HolidayVerifier;
  const identity = window.HolidayIdentity;
  const release = window.HolidayRelease;
  const recipients = window.HOLIDAY_RECIPIENTS;
  const params = new URLSearchParams(location.search);
  const requestedId = params.get('userId');
  let storage;
  try { storage = window.localStorage; } catch {}
  const session = identity.open(storage, requestedId, Object.keys(recipients));
  const recipient = session.id && Object.hasOwn(recipients, session.id) ? recipients[session.id] : null;
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let effectsEnabled = !reduceMotion.matches;
  let state = 'locked';
  let ciphertext = '';
  let generation = 0;
  let lineObserver;
  let acceptedKey = null;

  try {
    const preference = storage.getItem('scipnet-holiday-effects');
    if (preference !== null) effectsEnabled = preference === 'on' && !reduceMotion.matches;
  } catch {}

  function applyEffects() {
    document.body.classList.toggle('effects-off', !effectsEnabled);
    $('effects-toggle').setAttribute('aria-pressed', String(effectsEnabled));
    $('effects-toggle').title = effectsEnabled ? 'Выключить эффекты' : 'Включить эффекты';
  }
  applyEffects();
  $('effects-toggle').addEventListener('click', () => {
    effectsEnabled = !effectsEnabled;
    applyEffects();
    try { storage.setItem('scipnet-holiday-effects', effectsEnabled ? 'on' : 'off'); } catch {}
  });
  reduceMotion.addEventListener('change', event => {
    if (event.matches) { effectsEnabled = false; applyEffects(); }
  });

  function tick() {
    const now = new Date();
    $('clock').textContent = now.toLocaleTimeString('ru-RU', { hour12: false });
    $('clock').dateTime = now.toISOString();
    $('release-badge').textContent = release.isOpen(now.getTime()) ? 'ПЕРЕДАЧА ДОСТУПНА' : '23:55 · ТВОЁ ВРЕМЯ';
    $('countdown').textContent = release.countdown(now.getTime());
    if (state === 'waiting' && acceptedKey && release.isOpen(now.getTime())) reveal(acceptedKey);
  }
  tick();
  setInterval(tick, 1000);

  // Snow belongs to the background and starts before the message is opened.
  for (let i = 0; i < 42; i++) {
    const flake = document.createElement('span');
    flake.style.left = ((i * 37 + 11) % 100) + '%';
    flake.style.animationDelay = (-i * 1.13) + 's';
    flake.style.animationDuration = (12 + i % 11) + 's';
    if (i % 4 === 0) { flake.style.width = '3px'; flake.style.height = '3px'; }
    $('snow').append(flake);
  }

  const notices = {
    blocked: { code: 'RECIPIENT MISMATCH / ЛИЧНЫЙ КАНАЛ', title: 'Это послание\nне для тебя.', copy: 'В этом браузере уже закреплено твоё поздравление. У каждого послания свой адресат.', action: 'Твоё послание на месте. Вернись в свой личный канал.', status: 'ДРУГОЙ ПОЛУЧАТЕЛЬ / ДОСТУП ЗАКРЫТ' },
    invalid: { code: 'TRANSMISSION NOT FOUND', title: 'Передача\nне найдена.', copy: 'В этой ссылке нет доступного поздравления. Проверь адрес у отправителя.', action: 'Нужна личная ссылка с правильным получателем.', status: 'ПОЛУЧАТЕЛЬ НЕ НАЙДЕН' },
    unavailable: { code: 'CHANNEL UNAVAILABLE', title: 'Твоё послание\nпока недоступно.', copy: 'Этот браузер помнит твоего получателя, но его сообщения сейчас нет в списке.', action: 'Уточни у отправителя, доступно ли ещё твоё поздравление.', status: 'ЛИЧНЫЙ КАНАЛ НЕДОСТУПЕН' },
    'storage-error': { code: 'LOCAL CHANNEL / STORAGE UNAVAILABLE', title: 'Не удалось сохранить\nтвой личный канал.', copy: 'Для первого открытия нужно запомнить получателя в этом браузере.', action: 'Разреши сайту сохранять данные в браузере и попробуй ещё раз.', status: 'НЕ УДАЛОСЬ ЗАПОМНИТЬ ПОЛУЧАТЕЛЯ' },
    changed: { code: 'CHANNEL CHANGED', title: 'Личный канал\nизменился.', copy: 'Данные получателя были изменены в другой вкладке или настройках браузера.', action: 'Обнови страницу, чтобы снова открыть свой канал.', status: 'ТРЕБУЕТСЯ ОБНОВЛЕНИЕ СТРАНИЦЫ' }
  };

  function showNotice(mode) {
    generation++;
    state = 'blocked';
    const notice = notices[mode] || notices.invalid;
    document.body.classList.add('is-notice');
    document.body.classList.remove('is-unlocked');
    $('challenge').hidden = true;
    $('success').hidden = true;
    $('waiting').hidden = true;
    acceptedKey = null;
    $('cipher-wrap').hidden = true;
    $('cipher-text').textContent = '';
    $('letter').hidden = true;
    $('letter-body').replaceChildren();
    $('letter-title').textContent = '';
    $('signature').textContent = '';
    $('question').textContent = '';
    $('hint-text').textContent = '';
    $('hint-text').hidden = true;
    $('decrypt-progress').hidden = true;
    document.querySelector('.message-pane').removeAttribute('aria-busy');
    $('notice-view').hidden = false;
    $('notice-dock').hidden = false;
    $('notice-code').textContent = notice.code;
    $('notice-title').textContent = notice.title;
    $('notice-copy').textContent = notice.copy;
    $('notice-action-copy').textContent = notice.action;
    $('message-title').textContent = '01 / ЛИЧНАЯ ПЕРЕДАЧА';
    $('message-size').textContent = 'ДОСТУП ЗАКРЫТ';
    $('message-status').textContent = notice.status;
    $('channel-status').textContent = 'КАНАЛ ЗАКРЫТ';
    $('recipient-name').textContent = '—';
    $('sender-name').textContent = '—';
    $('return-link').hidden = true;
    $('retry').hidden = mode !== 'storage-error' && mode !== 'changed';
    if (mode === 'blocked' && session.boundId && Object.hasOwn(recipients, session.boundId)) {
      $('return-link').href = '?userId=' + encodeURIComponent(session.boundId);
      $('return-link').hidden = false;
    }
    $('message-scroll').scrollTop = 0;
    document.title = 'SCIPNET // Личный канал';
  }

  $('retry').addEventListener('click', () => location.reload());
  window.addEventListener('storage', event => {
    if (event.key === identity.storageKey || event.key === null) showNotice('changed');
  });

  if (!recipient) {
    showNotice(session.mode);
    return;
  }
  if (session.boundId && requestedId === null) {
    const url = new URL(location.href);
    url.searchParams.set('userId', session.boundId);
    history.replaceState({}, '', url);
  }

  function setFeedback(text) {
    $('feedback').textContent = text;
    $('key-input').setAttribute('aria-invalid', String(Boolean(text)));
    if (text) {
      $('hint-text').hidden = true;
      $('hint-button').setAttribute('aria-expanded', 'false');
    }
  }

  function refreshLines() {
    if ($('cipher-wrap').hidden) return;
    const text = $('cipher-text');
    const lineHeight = parseFloat(getComputedStyle(text).lineHeight);
    const count = Math.max(1, Math.round(text.getBoundingClientRect().height / lineHeight));
    const fragment = document.createDocumentFragment();
    for (let i = 1; i <= count; i++) {
      const line = document.createElement('span');
      line.textContent = String(i).padStart(3, '0');
      line.style.height = lineHeight + 'px';
      line.style.lineHeight = lineHeight + 'px';
      fragment.append(line);
    }
    $('line-numbers').replaceChildren(fragment);
  }

  function renderCipher(text) {
    $('cipher-text').textContent = text;
    requestAnimationFrame(refreshLines);
  }

  function ensureOwnChannel() {
    if (!session.boundId) return true;
    try {
      if (storage.getItem(identity.storageKey) === session.boundId) return true;
    } catch {}
    showNotice('changed');
    return false;
  }

  ciphertext = recipient.encrypted.message;
  $('recipient-name').textContent = recipient.name;
  $('sender-name').textContent = recipient.sender;
  $('question').textContent = recipient.question;
  $('hint-text').textContent = recipient.hint;
  $('message-size').textContent = Array.from(ciphertext).length + ' СИМВОЛОВ';
  $('channel-status').textContent = session.mode === 'preview' ? 'ДЕМО-ПЕРЕДАЧА' : 'АДРЕСАТ ЗАКРЕПЛЁН';
  document.title = recipient.name + ', тебе послание // SCIPNET';
  renderCipher(ciphertext.toLocaleUpperCase('ru'));
  lineObserver = new ResizeObserver(refreshLines);
  lineObserver.observe($('cipher-text'));
  lineObserver.observe($('message-scroll'));

  $('hint-button').addEventListener('click', () => {
    const expanded = $('hint-button').getAttribute('aria-expanded') === 'true';
    setFeedback('');
    $('hint-button').setAttribute('aria-expanded', String(!expanded));
    $('hint-text').hidden = expanded;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape') {
      $('hint-text').hidden = true;
      $('hint-button').setAttribute('aria-expanded', 'false');
    }
  });
  $('key-input').addEventListener('input', () => setFeedback(''));

  $('release-date').textContent = release.label;
  $('key-help').textContent = 'Одно слово. Регистр и «ё/е» не важны. Ключ можно ввести заранее.';

  function acceptKey(key) {
    if (!ensureOwnChannel()) return;
    acceptedKey = key;
    const saved = release.save(storage, session.id, recipient, key);
    $('key-input').value = '';
    $('waiting-help').textContent = saved
      ? 'Ключ сохранён в этом браузере. Можно вернуться позже.'
      : 'Ключ принят, но сохранить его не удалось. Оставь вкладку открытой.';
    if (release.isOpen(Date.now())) { reveal(key); return; }
    state = 'waiting';
    $('challenge').hidden = true;
    $('waiting').hidden = false;
    $('hint-text').hidden = true;
    $('hint-button').setAttribute('aria-expanded', 'false');
    $('message-status').textContent = 'КЛЮЧ ПРИНЯТ / ОЖИДАНИЕ 23:55';
    tick();
  }

  $('calendar').addEventListener('click', () => {
    if (!ensureOwnChannel()) return;
    const url = new URL(location.href);
    url.search = '';
    url.hash = '';
    if (session.boundId) url.searchParams.set('userId', session.boundId);
    const blob = new Blob([release.calendar(url.href, session.id)], { type: 'text/calendar;charset=utf-8' });
    const href = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = href;
    link.download = 'SCIPNET-2027.ics';
    document.body.append(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(href), 1000);
    $('waiting-help').textContent = 'Открой файл календаря и сохрани напоминание на 23:55 по местному времени. Если добавлял старое на московское время — замени его.';
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
  window.addEventListener('pageshow', tick);

  async function reveal(key) {
    if (!release.isOpen(Date.now()) || !ensureOwnChannel()) return;
    state = 'decoding';
    $('waiting').hidden = true;
    $('challenge').hidden = false;
    const currentGeneration = ++generation;
    const plaintext = cipher.decrypt(ciphertext, key);
    const title = cipher.decrypt(recipient.encrypted.title, key);
    const signature = cipher.decrypt(recipient.encrypted.signature, key);
    $('submit-key').disabled = true;
    $('key-input').disabled = true;
    $('hint-button').disabled = true;
    $('hint-text').hidden = true;
    $('hint-button').setAttribute('aria-expanded', 'false');
    $('submit-label').textContent = '…';
    $('message-status').textContent = 'КЛЮЧ ПРИНЯТ. РАСШИФРОВКА…';
    $('decrypt-progress').hidden = false;
    document.querySelector('.message-pane').setAttribute('aria-busy', 'true');
    const duration = effectsEnabled && !reduceMotion.matches ? 1250 : 0;
    const start = performance.now();
    const completed = await new Promise(resolve => {
      function frame(now) {
        if (currentGeneration !== generation) { resolve(false); return; }
        const progress = duration === 0 ? 1 : Math.min(1, (now - start) / duration);
        const count = Math.floor(plaintext.length * progress);
        $('cipher-text').textContent = plaintext.slice(0, count) + ciphertext.slice(count).toLocaleUpperCase('ru');
        $('decrypt-label').textContent = 'РАСШИФРОВКА / ' + Math.round(progress * 100) + '%';
        $('decrypt-fill').style.width = (progress * 100) + '%';
        if (progress < 1) requestAnimationFrame(frame);
        else resolve(true);
      }
      requestAnimationFrame(frame);
    });
    if (!completed || !ensureOwnChannel()) return;
    $('letter-title').textContent = title;
    $('signature').textContent = signature;
    $('letter-body').replaceChildren();
    plaintext.split(/\n\s*\n/u).forEach(paragraph => {
      const p = document.createElement('p');
      p.textContent = paragraph;
      $('letter-body').append(p);
    });
    $('cipher-wrap').hidden = true;
    $('decrypt-progress').hidden = true;
    $('letter').hidden = false;
    $('challenge').hidden = true;
    $('success').hidden = false;
    $('filename').textContent = 'PERSONAL_MESSAGE.TXT';
    $('message-title').textContent = '01 / ЛИЧНОЕ ПОСЛАНИЕ';
    $('message-status').textContent = 'ПОСЛАНИЕ РАСШИФРОВАНО';
    document.querySelector('.message-pane').setAttribute('aria-busy', 'false');
    document.body.classList.add('is-unlocked');
    $('message-scroll').scrollTop = 0;
    $('letter').focus({ preventScroll: true });
    state = 'unlocked';
  }

  $('key-form').addEventListener('submit', async event => {
    event.preventDefault();
    if (state !== 'locked' || !ensureOwnChannel()) return;
    const key = cipher.normalizeKey($('key-input').value);
    if (!key) {
      setFeedback('Сначала введи ответ на вопрос.');
      $('key-input').focus();
      return;
    }
    if (!cipher.isValidKey(key)) {
      setFeedback('Нужно одно слово русскими буквами, без пробелов.');
      $('key-input').focus();
      return;
    }
    state = 'checking';
    const currentGeneration = ++generation;
    $('submit-key').disabled = true;
    $('key-input').disabled = true;
    $('hint-button').disabled = true;
    $('submit-label').textContent = '…';
    $('message-status').textContent = 'ПРОВЕРКА КЛЮЧА…';
    let accepted;
    try {
      accepted = await verifier.verifyKey(key, recipient.keyCheck);
    } catch {
      if (generation !== currentGeneration) return;
      state = 'locked';
      resetKeyEntry();
      setFeedback('Не удалось проверить ключ. Открой сайт по HTTPS или через localhost и попробуй ещё раз.');
      return;
    }
    if (generation !== currentGeneration || !ensureOwnChannel()) return;
    if (!accepted) {
      state = 'locked';
      resetKeyEntry();
      setFeedback('Этот ключ не подошёл. Попробуй ещё — или загляни в подсказку.');
      $('key-input').focus();
      return;
    }
    setFeedback('');
    acceptKey(key);
  });

  function resetKeyEntry() {
    $('key-input').disabled = false;
    $('submit-key').disabled = false;
    $('hint-button').disabled = false;
    $('submit-label').textContent = 'Открыть';
    $('message-status').textContent = 'ОЖИДАНИЕ КЛЮЧА';
  }

  function resetTransmission() {
    if (!ensureOwnChannel()) return;
    acceptedKey = null;
    release.clear(storage, session.id);
    state = 'locked';
    generation++;
    $('key-form').reset();
    $('key-input').disabled = false;
    $('submit-key').disabled = false;
    $('hint-button').disabled = false;
    $('submit-label').textContent = 'Открыть';
    setFeedback('');
    $('hint-button').setAttribute('aria-expanded', 'false');
    $('hint-text').hidden = true;
    $('challenge').hidden = false;
    $('success').hidden = true;
    $('waiting').hidden = true;
    $('cipher-wrap').hidden = false;
    $('letter').hidden = true;
    $('letter-body').replaceChildren();
    $('letter-title').textContent = '';
    $('signature').textContent = '';
    renderCipher(ciphertext.toLocaleUpperCase('ru'));
    $('filename').textContent = 'PERSONAL_MESSAGE.ENC';
    $('message-title').textContent = '01 / ЗАШИФРОВАННОЕ ПОСЛАНИЕ';
    $('message-status').textContent = 'ОЖИДАНИЕ КЛЮЧА';
    document.body.classList.remove('is-unlocked');
    $('message-scroll').scrollTop = 0;
    $('key-input').focus({ preventScroll: true });
  }
  $('replay').addEventListener('click', resetTransmission);
  $('change-key').addEventListener('click', resetTransmission);

  async function restoreAcceptedKey() {
    const key = release.load(storage, session.id, recipient);
    if (!key) return;
    state = 'checking';
    const currentGeneration = ++generation;
    $('submit-key').disabled = true;
    $('key-input').disabled = true;
    $('hint-button').disabled = true;
    $('message-status').textContent = 'ВОССТАНОВЛЕНИЕ КЛЮЧА…';
    let valid = false;
    try { valid = await verifier.verifyKey(key, recipient.keyCheck); } catch {}
    if (currentGeneration !== generation || !ensureOwnChannel()) return;
    if (valid) acceptKey(key);
    else { release.clear(storage, session.id); state = 'locked'; resetKeyEntry(); }
  }
  restoreAcceptedKey();
})();
