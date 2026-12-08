'use strict';
document.addEventListener('DOMContentLoaded', () => {
  const l = document.documentElement.lang,
    t = (pl, en, de) => l === 'en' ? en : l === 'de' ? de : pl;
  const clock = document.getElementById('examClock'),
    form = document.getElementById('schoolExamForm');
  if (clock) {
    const deadline = Date.now() + 1000 * Number(clock.dataset.seconds);
    const tick = () => {
      const s = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
      clock.textContent =
        `${t('Pozostały czas:','Time remaining:','Verbleibende Zeit:')} ${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
      if (!s && form) {
        for (const b of form.querySelectorAll('button[type=submit]')) b.disabled = true;
        clock.textContent = t('Czas upłynął. Wróć do listy egzaminów.', 'Time expired. Return to exams.',
          'Zeit abgelaufen. Zurück zu Prüfungen.');
      }
    };
    tick();
    setInterval(tick, 500);
    if (form) {
      const key = 'cad-exam-answers:' + location.pathname + location.search + ':' + (form.querySelector(
        '[name=attempt],[name=attempt_id]')?.value || '');
      let dirty = false,
        sending = false;
      const save = () => {
        const v = {};
        for (const r of form.querySelectorAll('input[type=radio]:checked')) v[r.name] = r.value;
        try {
          localStorage.setItem(key, JSON.stringify({
            t: Date.now(),
            v
          }));
        } catch {}
      };
      try {
        const st = JSON.parse(localStorage.getItem(key) || 'null');
        if (st && Date.now() - st.t < 864e5) {
          let n = 0;
          for (const [name, val] of Object.entries(st.v || {})) {
            const r = [...form.querySelectorAll('input[type=radio]')].find(x => x.name === name && x.value === val);
            if (r) {
              r.checked = true;
              n++;
            }
          }
          if (n) {
            const p = document.createElement('p');
            p.className = 'notice';
            p.textContent = t('Przywrócono zaznaczone odpowiedzi: ', 'Restored selected answers: ',
              'Wiederhergestellte Antworten: ') + n;
            form.prepend(p);
          }
        }
      } catch {}
      form.addEventListener('change', e => {
        if (e.target.type === 'radio') {
          dirty = true;
          save();
        }
      });
      window.addEventListener('beforeunload', e => {
        if (dirty && !sending) {
          e.preventDefault();
          e.returnValue = '';
        }
      });
      form.addEventListener('submit', e => {
        if (!confirm(t('Oddać egzamin? Nie będzie można go zmienić.', 'Submit exam? It cannot be changed.',
            'Prüfung abgeben? Änderungen sind danach nicht möglich.'))) {
          e.preventDefault();
          return;
        }
        sending = true;
        try {
          localStorage.removeItem(key);
        } catch {}
      });
    }
  }
  document.getElementById('certPrint')?.addEventListener('click', () => window.print());
});
