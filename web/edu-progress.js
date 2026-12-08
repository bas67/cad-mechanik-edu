(function(root) {
  'use strict';
  const KEY = 'cad-edu-progress-v1';

  function clean(x) {
    const out = {};
    if (!x || typeof x !== 'object') return out;
    for (const [k, v] of Object.entries(x)) {
      if (!/^(?:[1-9]|[1-3][0-9]|4[0-4])$/.test(k) || !v || !Number.isInteger(v.best) || v.best < 0 || v.best > 100 ||
        !Number.isInteger(v.attempts) || v.attempts < 1) continue;
      out[k] = {
        best: v.best,
        attempts: Math.min(v.attempts, 100000),
        last: typeof v.last === 'string' ? v.last.slice(0, 30) : ''
      };
    }
    return out;
  }

  function read(s) {
    try {
      return clean(JSON.parse(s.getItem(KEY) || '{}'));
    } catch {
      return {};
    }
  }

  function record(s, id, score) {
    if (!Number.isInteger(id) || id < 1 || id > 44 || !Number.isFinite(score) || score < 0 || score > 100)
    throw Error('Niepoprawny wynik misji.');
    let p = read(s),
      v = p[id] || {
        best: 0,
        attempts: 0
      };
    p[id] = {
      best: Math.max(v.best, Math.round(score)),
      attempts: Math.min(v.attempts + 1, 100000),
      last: new Date().toISOString()
    };
    s.setItem(KEY, JSON.stringify(p));
    return p;
  }

  function exportData(s) {
    return {
      format: 'cad-edu-progress',
      version: 1,
      missions: read(s)
    };
  }
  const api = {
    KEY,
    clean,
    read,
    record,
    exportData
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadEduProgress = api;
})(globalThis);
