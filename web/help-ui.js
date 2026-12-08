/* Professional Help Center 2.7. All user-facing content uses textContent. */
(function(root) {
  'use strict';
  const D = root.CadHelpData,
    C = root.CadHelpCore;
  if (!D || !C) return;
  const $ = id => document.getElementById(id),
    dlg = $('helpDialog'),
    lang = C.language(root.CadLocale?.lang || document.documentElement.lang);
  const words = {
    pl: ['Centrum pomocy', 'Szukaj w pomocy i poleceniach…', 'Wszystkie tematy', 'Pierwsze kroki', 'Rysunek 2D',
      'Pracownie', 'Pliki i aktualizacje', 'Szkoła i chmura', 'Samouczki', 'Dla nauczyciela',
      'Rozwiązywanie problemów', 'Encyklopedia poleceń', 'Zamknij', 'Wyniki',
      'Nie znaleziono tematów. Zmień zapytanie.', 'Przykład polecenia', 'Kopiuj przykład', 'Skopiowano',
      'Zaznacz tekst i skopiuj ręcznie.', 'Krok', 'Wstecz', 'Dalej', 'Zakończono samouczek', 'Rozpocznij od nowa',
      'Powiązany temat', 'Pełna starsza dokumentacja (PL)',
      'Przykłady nie są wykonywane automatycznie. Sprawdź wymagane zaznaczenie i ID.',
      'Pomoc lokalna • bez internetu', 'Powrót do tematu', 'Sprawdź samodzielnie przed przejściem dalej.'
    ],
    en: ['Help Center', 'Search help and commands…', 'All topics', 'Getting started', '2D drawing', 'Labs',
      'Files and updates', 'School and cloud', 'Tutorials', 'For teachers', 'Troubleshooting',
      'Command reference', 'Close', 'Results', 'No topics found. Try a different query.', 'Command example',
      'Copy example', 'Copied', 'Select and copy the text manually.', 'Step', 'Back', 'Next',
      'Tutorial completed', 'Start again', 'Related topic', 'Full legacy reference (PL)',
      'Examples are never executed automatically. Check selection and IDs.', 'Local help • offline',
      'Back to topic', 'Check your work before continuing.'
    ],
    de: ['Hilfezentrum', 'Hilfe und Befehle durchsuchen…', 'Alle Themen', 'Erste Schritte', '2D-Zeichnung',
      'Labore', 'Dateien und Updates', 'Schule und Cloud', 'Tutorials', 'Für Lehrkräfte', 'Fehlerbehebung',
      'Befehlsreferenz', 'Schließen', 'Ergebnisse', 'Keine Themen gefunden. Suche ändern.', 'Befehlsbeispiel',
      'Beispiel kopieren', 'Kopiert', 'Text markieren und manuell kopieren.', 'Schritt', 'Zurück', 'Weiter',
      'Tutorial abgeschlossen', 'Neu beginnen', 'Verwandtes Thema', 'Vollständige ältere Referenz (PL)',
      'Beispiele werden nie automatisch ausgeführt. Auswahl und IDs prüfen.', 'Lokale Hilfe • offline',
      'Zurück zum Thema', 'Arbeit vor dem nächsten Schritt selbst prüfen.'
    ]
  } [lang];
  const cat = ['all', 'basics', 'drawing', 'labs', 'files', 'school', 'tutorial', 'teacher', 'support', 'commands'];
  const mk = (tag, text, cls) => {
    let e = document.createElement(tag);
    if (text != null) e.textContent = text;
    if (cls) e.className = cls;
    return e;
  };
  const btn = (text, action) => {
    const b = mk('button', text);
    b.type = 'button';
    b.addEventListener('click', action);
    return b;
  };
  let category = 'all',
    current = 'start',
    currentType = 'topic',
    positions = {},
    query = $('helpSearch27'),
    nav = $('helpNav27'),
    results = $('helpResults27'),
    article = $('helpArticle27'),
    status = $('helpStatus27'),
    legacy = $('helpLegacy27');
  $('helpTitle27').textContent = words[0];
  query.placeholder = words[1];
  query.setAttribute('aria-label', words[1]);
  $('closeHelp').textContent = words[12];
  $('helpFooter27').textContent = words[27];
  $('helpLegacyLabel27').textContent = words[25];
  const figures = {
    plate: 'help-plate.svg',
    disc: 'help-disc.svg',
    section: 'help-section.svg',
    tube: 'help-tube.svg',
    circuit: 'help-circuit.svg',
    coordinates: 'help-coordinates.svg'
  };

  function showExample(ex) {
    if (!ex) return;
    article.append(mk('h3', words[15]));
    let pre = mk('pre', ex, 'help-example');
    pre.tabIndex = 0;
    article.append(pre, btn(words[16], async () => {
      try {
        if (!navigator.clipboard?.writeText) throw Error();
        await navigator.clipboard.writeText(ex);
        status.textContent = words[17];
      } catch {
        let r = document.createRange();
        r.selectNodeContents(pre);
        const s = root.getSelection();
        s.removeAllRanges();
        s.addRange(r);
        status.textContent = words[18];
      }
    }));
    article.append(mk('p', words[26], 'help-muted'));
  }

  function tutorial(t) {
    const steps = t.steps?.[lang];
    if (!steps) return;
    const pos = positions[t.id] || 0,
      wrap = mk('section', null, 'help-tutorial');
    const progress = mk('progress');
    progress.max = steps.length;
    progress.value = pos;
    progress.setAttribute('aria-label', words[19]);
    wrap.append(progress, mk('h3', pos === steps.length ? words[22] : `${words[19]} ${pos+1} / ${steps.length}`));
    if (pos < steps.length) wrap.append(mk('p', steps[pos]), mk('p', words[29], 'help-muted'));
    const row = mk('div', null, 'help-actions');
    let back = btn(words[20], () => {
      positions[t.id] = Math.max(0, pos - 1);
      render('topic', t.id);
    });
    back.disabled = pos === 0;
    row.append(back, btn(pos === steps.length ? words[23] : words[21], () => {
      positions[t.id] = pos === steps.length ? 0 : pos + 1;
      render('topic', t.id);
    }));
    wrap.append(row);
    article.append(wrap);
  }

  function render(type, id) {
    current = id;
    currentType = type;
    article.replaceChildren();
    status.textContent = '';
    legacy.open = false;
    if (type === 'command') {
      const c = D.commands.find(x => x.cmd === id);
      if (!c) return;
      article.append(mk('h2', c.cmd + ' — ' + c.title[lang]));
      article.append(mk('h3', lang === 'pl' ? 'Składnia' : lang === 'de' ? 'Syntax' : 'Syntax'), mk('pre', c.syntax,
        'help-example'));
      showExample(c.example);
      article.append(mk('h3', words[24]), btn(D.topics.find(x => x.id === c.topic).title[lang], () => render('topic',
        c.topic)));
      const a = Object.keys(C.aliases).filter(k => C.aliases[k] === c.cmd);
      if (a.length) article.append(mk('p', 'Alias: ' + a.join(', '), 'help-muted'));
    } else {
      const t = D.topics.find(x => x.id === id) || D.topics[0];
      article.append(mk('h2', t.title[lang]), mk('p', t.body[lang]));
      if (t.figure && figures[t.figure]) {
        const img = mk('img');
        img.src = figures[t.figure];
        img.alt = t.title[lang];
        img.className = 'help-figure';
        article.append(img);
      }
      tutorial(t);
      showExample(t.example);
      const cmds = D.commands.filter(c => c.topic === t.id);
      if (cmds.length) {
        article.append(mk('h3', words[11]));
        const r = mk('div', null, 'help-actions');
        for (const c of cmds) r.append(btn(c.cmd, () => render('command', c.cmd)));
        article.append(r);
      }
    }
    article.scrollTop = 0;
  }

  function refresh() {
    for (const b of nav.querySelectorAll('button')) b.setAttribute('aria-pressed', String(b.dataset.category ===
      category));
    const matches = C.search(D, query.value, lang, category);
    results.replaceChildren(mk('h3', `${words[13]} · ${matches.length}`));
    if (!matches.length) results.append(mk('p', words[14], 'help-muted'));
    for (const r of matches) {
      const b = btn(r.title, () => render(r.type, r.id));
      b.className = 'help-result';
      results.append(b);
    }
    results.scrollTop = 0;
  }
  cat.forEach((c, i) => {
    const b = btn(words[i + 2], () => {
      category = c;
      query.value = '';
      refresh();
      const list = C.search(D, '', lang, c);
      if (list.length) render(list[0].type, list[0].id);
    });
    b.dataset.category = c;
    nav.append(b);
  });
  query.addEventListener('input', () => {
    category = 'all';
    refresh();
  });
  query.addEventListener('keydown', e => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const m = C.search(D, query.value, lang, category)[0];
      if (m) render(m.type, m.id);
    }
  });

  function open(topic = 'start') {
    category = 'all';
    query.value = '';
    refresh();
    render('topic', topic);
    if (!dlg.open) dlg.showModal();
    query.focus();
  }
  root.CadHelp = Object.freeze({
    open
  });
  // The capture-phase handler precedes editor and dialog shortcuts; it never edits a drawing.
  document.addEventListener('keydown', e => {
    if (e.key !== 'F1') return;
    e.preventDefault();
    e.stopImmediatePropagation();
    if (dlg.open) {
      query.focus();
      return;
    }
    const active = [...document.querySelectorAll('dialog[open]')].filter(x => x !== dlg).at(-1);
    let topic = root.CadHelpContext?.(active?.id) || C.context(active?.id, '', '', D);
    open(topic);
  }, true);
  refresh();
  render('topic', 'start');
})(globalThis);
