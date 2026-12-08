'use strict';
(() => {
  const P = globalThis.CadExamPractice,
    el = id => document.getElementById(id),
    dialog = el('examDialog');
  let run = null,
    interval = null;
  const l = globalThis.CadLocale?.lang || 'pl',
    t = (pl, en, de) => l === 'en' ? en : l === 'de' ? de : pl;
  const tasks = {
    none: 'Bez praktyki',
    plate: 'Narysuj prostokąt (0,0)–(100,60) oraz okręgi R5: (15,30), (85,30).',
    tube: 'Utwórz jedną tuleję 3D Ø80/Ø50, długość 120 mm, XYZ 0,0,0.',
    circuit: 'BATTERY 12 V (B,0), dwa RESISTOR 6 Ω równolegle B–0. Wszystkie sprawne.'
  };

  function practical(task) {
    if (task === 'none') return null;
    const near = (a, b) => typeof a === 'number' && Number.isFinite(a) && Math.abs(a - b) <= .01,
      point = (p, x, y) => p && near(p.x, x) && near(p.y, y);
    if (task === 'plate') {
      let a = doc.entities,
        corners = [
          [0, 0],
          [100, 0],
          [100, 60],
          [0, 60]
        ],
        edges = corners.every((p, i) => {
          let q = corners[(i + 1) % 4];
          return a.some(e => e.type === 'line' && (point(e.a, ...p) && point(e.b, ...q) || point(e.b, ...p) &&
            point(e.a, ...q)));
        }),
        r = a.some(e => e.type === 'rect' && [
          [
            [0, 0],
            [100, 60]
          ],
          [
            [100, 60],
            [0, 0]
          ],
          [
            [0, 60],
            [100, 0]
          ],
          [
            [100, 0],
            [0, 60]
          ]
        ].some(([p, q]) => point(e.a, ...p) && point(e.b, ...q)));
      return 40 * Number(r || edges) + [15, 85].reduce((n, x) => n + 30 * Number(a.some(e => e.type === 'circle' &&
        point(e.c, x, 30) && near(e.r, 5))), 0);
    }
    if (task === 'tube') {
      let o = scene19.objects[0];
      if (scene19.objects.length !== 1 || o.type !== 'TUBE') return 0;
      return [80, 50, 120].reduce((n, x, i) => n + 30 * Number(near(o.params[i], x)), 0) + 10 * Number(o.origin.every(
        x => near(x, 0)));
    }
    if (task === 'circuit') {
      let c = ed17.components;
      if (c.length !== 3 || c.some(x => x.fault !== 'OK' || !x.closed)) return 0;
      let b = c.filter(x => x.type === 'BATTERY' && x.a === 'B' && x.b === '0' && near(x.value, 12)).length,
        r = c.filter(x => x.type === 'RESISTOR' && ((x.a === 'B' && x.b === '0') || (x.a === '0' && x.b === 'B')) &&
          near(x.value, 6)).length;
      return (b === 1 ? 40 : 0) + 30 * r;
    }
    return 0;
  }

  function renderHistory() {
    el('examHistory').textContent = P.history(localStorage).map(r =>
        `${r.date.slice(0,16).replace('T',' ')} · ${r.percent}% · ${r.expired?'czas upłynął':'oddano'}`).join('\n') ||
      t('Brak lokalnych wyników.', 'No local results.', 'Keine lokalen Ergebnisse.');
  }

  function finish(expired = false) {
    if (!run) return;
    let r = run;
    run = null;
    clearInterval(interval);
    interval = null;
    let score = P.result(r.set, r.answers, practical(r.task));
    if (expired) score = {
      ...score,
      percent: 0,
      expired: true
    };
    try {
      P.record(localStorage, score);
    } catch {}
    el('examQuestions').replaceChildren();
    el('examSettings').hidden = false;
    el('examSubmit').hidden = true;
    el('examClockLocal').textContent = '';
    el('examTaskLocal').textContent = '';
    el('examStatusLocal').textContent = expired ? t('Czas upłynął. Wynik treningu 0%.',
        'Time expired. Practice score 0%.', 'Zeit abgelaufen. Trainingsergebnis 0 %.') :
      `${t('Teoria','Theory','Theorie')} ${score.correct}/${score.total}${score.practical===null?'':` · ${t('praktyka','practice','Praxis')} ${score.practical}%`} · ${t('wynik','score','Ergebnis')} ${score.percent}%. ${t('To wynik treningowy.','Practice result only.','Nur Trainingsergebnis.')}`;
    renderHistory();
  }

  function tick() {
    if (!run) return;
    let s = P.remaining(run.deadline);
    el('examClockLocal').textContent =
      `${t('Czas:','Time:','Zeit:')} ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
    if (!s) finish(true);
  }

  function start() {
    try {
      if (run) return;
      let n = Number(el('examCount').value),
        duration = Number(el('examMinutes').value);
      if (!Number.isInteger(duration) || duration < 1 || duration > 120) throw Error('Czas od 1 do 120 minut.');
      let set = P.draw(el('examTopic').value, el('examLevel').value, n);
      run = {
        set,
        answers: {},
        task: el('examTask').value,
        deadline: Date.now() + duration * 60000
      };
      el('examStatusLocal').textContent = '';
      el('examSettings').hidden = true;
      el('examSubmit').hidden = false;
      el('examTaskLocal').textContent = (globalThis.CadLocale?.t(tasks[run.task]) ?? tasks[run.task]) + (run.task ===
        'none' ? '' : t(
          ' Zamknij okno, wykonaj rysunek w CAD i wróć przed końcem czasu; oceniamy aktualny dokument.',
          ' Close this window, complete the CAD drawing and return before time expires; the current document is graded.',
          ' Fenster schließen, CAD-Zeichnung erstellen und rechtzeitig zurückkehren; das aktuelle Dokument wird bewertet.'
          ));
      let target = el('examQuestions');
      target.replaceChildren();
      set.forEach((q, i) => {
        let box = document.createElement('fieldset'),
          legend = document.createElement('legend');
        legend.textContent = `${i+1}. ${q.text}`;
        box.append(legend);
        q.options.forEach((o, j) => {
          let label = document.createElement('label'),
            input = document.createElement('input');
          input.type = 'radio';
          input.name = 'practice-' + i;
          input.value = String(j);
          input.addEventListener('change', () => {
            if (run) run.answers[i] = j;
          });
          label.append(input, document.createTextNode(' ' + o));
          box.append(label);
        });
        target.append(box);
      });
      tick();
      interval = setInterval(tick, 500);
    } catch (e) {
      el('examStatusLocal').textContent = e.message;
    }
  }

  function open() {
    renderHistory();
    if (!dialog.open) dialog.showModal();
    tick();
  }
  el('examUI').onclick = open;
  el('examClose').onclick = () => dialog.close();
  el('examStart').onclick = start;
  el('examSubmit').onclick = () => {
    if (run && confirm(globalThis.CadLocale?.t('Zakończyć trening?') ?? 'Zakończyć trening?')) finish(P.remaining(
      run.deadline) === 0);
  };
  el('examClearHistory').onclick = () => {
    if (confirm(globalThis.CadLocale?.t('Usunąć lokalną historię treningów?') ??
        'Usunąć lokalną historię treningów?')) {
      try {
        localStorage.removeItem(P.KEY);
        renderHistory();
      } catch (e) {
        el('examStatusLocal').textContent = e.message;
      }
    }
  };
  el('examPortal').onclick = async () => {
    if (window.cadDesktop) {
      await window.cadDesktop.openExams();
    } else if (/^https?:$/.test(location.protocol)) {
      window.open('exams.php', '_blank', 'noopener,noreferrer');
    } else el('examStatusLocal').textContent = 'Portal wymaga serwera HTTPS/PHP.';
  };
})();
