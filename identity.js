(function (root) {
  'use strict';
  const storageKey = 'scipnet-holiday-v2-userId';
  function resolve(requestedId, storedId, knownIds) {
    const known = id => typeof id === 'string' && knownIds.includes(id);
    if (storedId !== null) {
      if (!known(storedId)) return { mode: 'unavailable', id: null, boundId: storedId, shouldBind: false };
      if (requestedId !== null && requestedId !== storedId) return { mode: 'blocked', id: null, boundId: storedId, shouldBind: false };
      return { mode: 'personal', id: storedId, boundId: storedId, shouldBind: false };
    }
    if (requestedId === null) return { mode: 'preview', id: 'demo', boundId: null, shouldBind: false };
    if (!known(requestedId)) return { mode: 'invalid', id: null, boundId: null, shouldBind: false };
    return { mode: 'personal', id: requestedId, boundId: requestedId, shouldBind: true };
  }
  function open(storage, requestedId, knownIds) {
    try {
      if (!storage) throw new Error('Storage unavailable');
      const result = resolve(requestedId, storage.getItem(storageKey), knownIds);
      if (result.shouldBind) {
        storage.setItem(storageKey, result.boundId);
        const recorded = storage.getItem(storageKey);
        if (recorded !== result.boundId) return { mode: 'storage-error', id: null, boundId: null, shouldBind: false };
      }
      return result;
    } catch {
      return { mode: 'storage-error', id: null, boundId: null, shouldBind: false };
    }
  }
  const api = Object.freeze({ storageKey, resolve, open });
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.HolidayIdentity = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
