/* Search and context mapping shared by Web and Electron. */
(function(root) {
  'use strict';
  const norm = s => String(s ?? '').toLowerCase().replace(/ł/g, 'l').normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .trim();
  const language = l => ['pl', 'en', 'de'].includes(l) ? l : 'pl';
  const aliases = {
    DA: 'DIMALIGNED',
    DH: 'DIMH',
    DV: 'DIMV',
    DR: 'DIMR',
    DD: 'DIMD',
    DAN: 'DIMANGLE',
    DCO: 'DIMCONT',
    DBA: 'DIMBASE',
    L: 'LINE',
    REC: 'RECT',
    R: 'RECT',
    C: 'CIRCLE',
    A: 'ARC',
    D: 'DIM',
    PL: 'PLINE',
    POL: 'POLYGON',
    O: 'OFFSET',
    MI: 'MIRROR',
    F: 'FILLET',
    CHA: 'CHAMFER',
    X: 'EXPLODE',
    DI: 'DIST',
    M: 'MOVE',
    CO: 'COPY',
    RO: 'ROTATE',
    SC: 'SCALE',
    TR: 'TRIM',
    EX: 'EXTEND',
    AR: 'ARRAY',
    E: 'DELETE',
    U: 'UNDO',
    Z: 'FIT',
    SEL: 'SELECT',
    T: 'TEXT',
    DT: 'TEXT',
    ED: 'TEXTEDIT'
  };
  const dialogs = {
    modelDialog: 'model',
    elecDialog: 'electrical',
    dxfDialog: 'dxf',
    partDialog: 'parts',
    sheetDialog: 'sheet',
    eduDialog: 'school',
    examDialog: 'exams',
    syncDialog: 'cloud',
    updateDialog: 'updates',
    missionDialog: 'missions'
  };
  const tools = {
    line: 'drawing',
    rect: 'drawing',
    circle: 'drawing',
    arc: 'drawing',
    poly: 'drawing',
    polygon: 'drawing',
    dim: 'dimensions',
    dimaligned: 'dimensions',
    dimhorizontal: 'dimensions',
    dimvertical: 'dimensions',
    measure: 'coordinates',
    pan: 'selection',
    select: 'selection',
    text: 'text',
    move: 'grips',
    copy: 'grips',
    rotate: 'grips',
    mirror: 'grips'
  };

  function context(dialog, tool, command, data) {
    if (dialogs[dialog]) return dialogs[dialog];
    let c = String(command || '').trim().split(/\s+/)[0].toUpperCase();
    c = aliases[c] || c;
    const match = data?.commands.find(x => x.cmd === c);
    return match?.topic || tools[tool] || 'start';
  }

  function search(data, q, lang = 'pl', category = 'all') {
    lang = language(lang);
    const query = norm(q);
    const words = query.split(/\s+/).filter(Boolean);
    let exact = aliases[query.toUpperCase()] || query.toUpperCase();
    const candidates = [...data.topics.map(t => ({
      id: t.id,
      type: 'topic',
      category: t.category,
      title: t.title[lang],
      text: Object.values(t.title).join(' ') + ' ' + t.body[lang] + ' ' + t.example + ' ' + (t.steps?.[
        lang] || []).join(' ')
    })), ...data.commands.map(c => ({
      id: c.cmd,
      type: 'command',
      category: 'commands',
      title: c.cmd + ' — ' + c.title[lang],
      text: c.cmd + ' ' + Object.values(c.title).join(' ') + ' ' + c.example + ' ' + Object.keys(aliases)
        .filter(a => aliases[a] === c.cmd).join(' ')
    }))];
    return candidates.filter(x => (category === 'all' || category === x.category) && (!query || x.id === exact ||
      words.every(w => norm(x.text).includes(w)))).sort((a, b) => {
      if (!query) return 0;
      const score = x => x.id === exact ? 10 : norm(x.title) === query ? 8 : norm(x.title).includes(query) ? 5 :
      1;
      return score(b) - score(a);
    });
  }
  const api = {
    norm,
    language,
    aliases,
    context,
    search
  };
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CadHelpCore = api;
})(globalThis);
