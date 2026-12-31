(function (root, factory) {
  'use strict';
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.HolidayRelease = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  // No UTC offset: each recipient opens the message at their local 23:55.
  const opensAt = '2026-12-31T23:55:00';
  // Recalculate so a time-zone change while the tab is open is respected.
  const openingTime = () => new Date(opensAt).getTime();
  const label = '31 декабря 2026 · 23:55 по твоему времени';
  const remaining = now => Math.max(0, openingTime() - now);
  const isOpen = now => now >= openingTime();
  function countdown(now) {
    const seconds = Math.ceil(remaining(now) / 1000);
    return [Math.floor(seconds / 3600), Math.floor(seconds / 60) % 60, seconds % 60]
      .map(value => String(value).padStart(2, '0')).join(':');
  }
  const storageKey = id => 'scipnet-holiday-v2-accepted:' + id;
  const fingerprint = recipient => JSON.stringify([recipient.keyCheck, recipient.encrypted]);
  function save(storage, id, recipient, key) {
    try {
      const value = JSON.stringify({ fingerprint: fingerprint(recipient), key });
      storage.setItem(storageKey(id), value);
      return storage.getItem(storageKey(id)) === value;
    } catch { return false; }
  }
  function load(storage, id, recipient) {
    try {
      const saved = JSON.parse(storage.getItem(storageKey(id)));
      return saved && saved.fingerprint === fingerprint(recipient) && typeof saved.key === 'string' ? saved.key : null;
    } catch { return null; }
  }
  function clear(storage, id) { try { storage.removeItem(storageKey(id)); } catch {} }
  function calendar(url, id, now = Date.now()) {
    const escape = text => text.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/;/g, '\\;').replace(/,/g, '\\,');
    const stamp = value => new Date(value).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}Z$/, 'Z');
    const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//SCIPNET//Personal transmission//RU', 'CALSCALE:GREGORIAN',
      'BEGIN:VEVENT', 'UID:ny2027-' + encodeURIComponent(id) + '@scipnet.local', 'DTSTAMP:' + stamp(now),
      'SEQUENCE:1',
      // Floating local dates: the reminder follows the calendar's local zone.
      'DTSTART:20261231T235500', 'DTEND:20270101T000000',
      'SUMMARY:Открыть личную передачу SCIPNET',
      'DESCRIPTION:' + escape('Поздравление откроется 31 декабря в 23:55 по твоему местному времени. Вернись по своей ссылке: ' + url),
      'URL:' + escape(url), 'BEGIN:VALARM', 'TRIGGER:PT0S', 'ACTION:DISPLAY',
      'DESCRIPTION:Пора открыть личную передачу SCIPNET', 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'];
    // RFC 5545 folds at 75 octets, without splitting a UTF-8 character.
    const encoder = new TextEncoder();
    return lines.map(line => {
      let result = '', width = 0;
      for (const char of line) {
        const size = encoder.encode(char).length;
        if (width + size > 75) { result += '\r\n '; width = 1; }
        result += char; width += size;
      }
      return result;
    }).join('\r\n') + '\r\n';
  }
  return { opensAt, get timestamp() { return openingTime(); }, label, remaining, isOpen, countdown, storageKey, save, load, clear, calendar };
});
