/* CAD Mechanik EDU 2.5 — presentation only, no project mutations. */
(function(root) {
  'use strict';
  const KEY = 'cad-mechanik-edu-language-v1',
    supported = ['pl', 'en', 'de'];
  const normalize = x => supported.includes(x) ? x : 'pl';
  const cookie = () => {
    try {
      return document.cookie.split(';').map(x => x.trim()).find(x => x.startsWith('cad_lang='))?.slice(9) || '';
    } catch {
      return '';
    }
  };
  const preference = () => {
    try {
      const c = cookie();
      if (supported.includes(c)) return c;
      return normalize(root.localStorage.getItem(KEY));
    } catch {
      return 'pl';
    }
  };
  const translate = (s, lang, data = root.CadLocaleData || {}) => typeof s === 'string' && lang !== 'pl' && Object
    .hasOwn(data, s) ? (data[s][lang] ?? s) : s;
  const lang = typeof document === 'undefined' ? 'pl' : document.getElementById('portalLanguage') ? normalize(document
    .documentElement.lang) : preference();
  const api = {
    KEY,
    supported,
    normalize,
    translate,
    lang,
    t: s => translate(s, lang),
    mission: (id, l = lang) => root.CadLocaleMissions?.[String(id).padStart(2, '0')]?.[normalize(l)]
  };
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
    return;
  }
  root.CadLocale = Object.freeze(api);

  function save(l) {
    try {
      root.localStorage.setItem(KEY, l);
    } catch {}
    try {
      if (/^https?:$/.test(location.protocol)) document.cookie = 'cad_lang=' + l +
        '; Path=/; Max-Age=31536000; SameSite=Lax' + (location.protocol === 'https:' ? '; Secure' : '');
    } catch {}
  }

  function init() {
    const portal = document.getElementById('portalLanguage'),
      picker = portal || document.getElementById('cadLanguage');
    if (!picker) return;
    document.documentElement.lang = lang;
    picker.value = lang;
    if (!portal && lang !== 'pl') {
      // Run before app.js creates any user data. Preserve option values and translate only source markup.
      document.querySelectorAll('option:not([value])').forEach(o => o.value = o.value);
      const walk = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
      let n;
      while ((n = walk.nextNode())) {
        if (n.parentElement.closest('script,style,pre,code')) continue;
        const raw = n.nodeValue,
          k = raw.trim(),
          v = api.t(k);
        if (k && v !== k) n.nodeValue = raw.replace(k, v);
      }
      for (const e of document.querySelectorAll('[title],[placeholder],[aria-label],[alt]'))
        for (const k of ['title', 'placeholder', 'aria-label', 'alt'])
          if (e.hasAttribute(k)) e.setAttribute(k, api.t(e.getAttribute(k)));
      const dlg = document.getElementById('helpLegacyContent27') || document.getElementById('helpDialog');
      if (dlg) {
        const sec = document.createElement('section'),
          h = document.createElement('h2'),
          note = document.createElement('p');
        h.textContent = lang === 'en' ? 'CAD Mechanik EDU — Help F1' : 'CAD Mechanik EDU — Hilfe F1';
        note.textContent = lang === 'en' ?
          'Quick guide in English. Full Polish reference and command examples follow.' :
          'Kurzanleitung auf Deutsch. Danach folgt die vollständige polnische Referenz mit Befehlsbeispielen.';
        sec.append(h, note);
        for (const row of root.CadLocaleHelp || []) {
          const h3 = document.createElement('h3'),
            p = document.createElement('p');
          h3.textContent = row[lang][0];
          p.textContent = row[lang][1];
          sec.append(h3, p);
        }
        const gh = document.createElement('h3');
        gh.textContent = lang === 'en' ? 'Command glossary (PL / EN / DE)' : 'Befehlswörterbuch (PL / EN / DE)';
        sec.append(gh);
        const table = document.createElement('dl');
        for (const [cmd, pl, en, de] of [
            ['LINE', 'Linia', 'Line', 'Linie'],
            ['CIRCLE', 'Okrąg', 'Circle', 'Kreis'],
            ['RECT', 'Prostokąt', 'Rectangle', 'Rechteck'],
            ['OFFSET', 'Odsunięcie', 'Offset', 'Versetzen'],
            ['FILLET', 'Zaokrąglenie', 'Fillet', 'Abrunden'],
            ['CHAMFER', 'Fazowanie', 'Chamfer', 'Fasen'],
            ['TRIM', 'Przycinanie', 'Trim', 'Stutzen'],
            ['EXTEND', 'Przedłużanie', 'Extend', 'Verlängern'],
            ['ARRAY', 'Szyk', 'Array', 'Anordnung'],
            ['HATCH', 'Kreskowanie', 'Hatch', 'Schraffur'],
            ['EXTRUDE', 'Wyciąganie', 'Extrude', 'Extrudieren'],
            ['REVOLVE', 'Obrót profilu', 'Revolve', 'Rotieren']
          ]) {
          const dt = document.createElement('dt'),
            dd = document.createElement('dd');
          dt.textContent = cmd;
          dd.textContent = pl + ' / ' + en + ' / ' + de;
          table.append(dt, dd);
        }
        sec.append(table);
        dlg.prepend(sec);
      }
    }
    if (portal && document.getElementById('schoolExamForm')) {
      picker.disabled = true;
      picker.title = lang === 'en' ? 'Language locked during exam' : lang === 'de' ?
        'Sprache während Prüfung gesperrt' : 'Język zablokowany w trakcie egzaminu';
    }
    picker.addEventListener('change', () => {
      const l = normalize(picker.value);
      if (l === lang) return;
      if (!portal && document.getElementById('examSubmit') && !document.getElementById('examSubmit').hidden) {
        alert(lang === 'en' ? 'Finish the practice exam first.' : lang === 'de' ?
          'Zuerst die Übungsprüfung beenden.' : 'Najpierw zakończ trening egzaminacyjny.');
        picker.value = lang;
        return;
      }
      const msg = lang === 'en' ? 'Changing language reloads the page. Save any unsaved work first. Continue?' :
        lang === 'de' ? 'Sprachwechsel lädt die Seite neu. Ungespeicherte Arbeit zuerst speichern. Fortfahren?' :
        'Zmiana języka przeładuje stronę. Najpierw zapisz niezapisane zmiany. Kontynuować?';
      if (!confirm(msg)) {
        picker.value = lang;
        return;
      }
      save(l);
      location.reload();
    });
  }
  // Static editor scripts execute at end of body, server script is deferred.
  if (document.getElementById('cadLanguage') || document.getElementById('portalLanguage')) init();
  else document.addEventListener('DOMContentLoaded', init, {
    once: true
  });
})(globalThis);
