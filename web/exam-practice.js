(function(root) {
  'use strict';
  const bank = [
    ['2d', 'basic', 'Które polecenie rysuje odcinek?', ['LINE', 'CIRCLE', 'ARRAY', 'COPY']],
    ['2d', 'basic', 'Promień okręgu Ø24 wynosi:', ['12 mm', '24 mm', '48 mm', '6 mm']],
    ['2d', 'advanced', 'Odcinek od (0,0) do (3,4) ma długość:', ['5 mm', '7 mm', '12 mm', '4 mm']],
    ['2d', 'advanced', 'Szyk biegunowy 8 otworów obejmujący pełny obrót ma odstęp:', ['45°', '90°', '30°', '60°']],
    ['3d', 'basic', 'STL przechowuje głównie:', ['Trójkąty powierzchni', 'Konta uczniów', 'Schematy prądu',
      'Historię poleceń'
    ]],
    ['3d', 'basic', 'Która operacja obraca profil wokół osi?', ['REVOLVE', 'TRIM', 'OFFSET', 'DIMH']],
    ['3d', 'advanced', 'Prostopadłościan 20 × 30 × 40 mm ma objętość:', ['24 000 mm³', '2400 mm³', '90 mm³',
      '1200 mm³'
    ]],
    ['3d', 'advanced', 'Tuleja Ø60/Ø40 ma ściankę:', ['10 mm', '20 mm', '50 mm', '30 mm']],
    ['electrical', 'basic', 'Jednostka rezystancji to:', ['Om', 'Amper', 'Wolt', 'Wat']],
    ['electrical', 'basic', 'Przy napięciu 12 V i oporze 6 Ω prąd idealny wynosi:', ['2 A', '72 A', '6 A',
    '0,5 A']],
    ['electrical', 'advanced', 'Dwa opory 4 Ω połączone szeregowo dają:', ['8 Ω', '2 Ω', '4 Ω', '16 Ω']],
    ['electrical', 'advanced', 'Przy 12 V i 2 A moc wynosi:', ['24 W', '6 W', '14 W', '0,167 W']]
  ];
  const KEY = 'cad-edu-exam-practice-v1';

  function shuffle(a, rng = Math.random) {
    const b = [...a];
    for (let i = b.length - 1; i > 0; i--) {
      let j = Math.floor(rng() * (i + 1));
      [b[i], b[j]] = [b[j], b[i]];
    }
    return b;
  }

  function draw(topic, difficulty, n, rng = Math.random) {
    const pool = bank.filter(x => (topic === 'mixed' || x[0] === topic) && (difficulty === 'mixed' || x[1] ===
      difficulty));
    if (!Number.isInteger(n) || n < 2 || n > pool.length) throw Error(
      `Dostępnych pytań: ${pool.length}. Zmień liczbę lub filtr.`);
    return shuffle(pool, rng).slice(0, n).map(x => {
      let order = shuffle([0, 1, 2, 3], rng);
      return {
        text: root.CadLocale?.t(x[2]) ?? x[2],
        options: order.map(i => root.CadLocale?.t(x[3][i]) ?? x[3][i]),
        correct: order.indexOf(0)
      };
    });
  }

  function result(set, answers, practical = null) {
    const correct = set.reduce((n, q, i) => n + Number(answers[i] === q.correct), 0);
    return {
      correct,
      total: set.length,
      practical,
      percent: Math.round(practical === null ? 100 * correct / set.length : 70 * correct / set.length + .3 *
        practical)
    };
  }

  function remaining(deadline, now = Date.now()) {
    return Math.max(0, Math.ceil((deadline - now) / 1000));
  }

  function history(storage) {
    try {
      let a = JSON.parse(storage.getItem(KEY) || '[]');
      return Array.isArray(a) ? a.filter(x => x && Number.isInteger(x.percent) && x.percent >= 0 && x.percent <=
        100 && typeof x.date === 'string').slice(0, 20) : [];
    } catch {
      return [];
    }
  }

  function record(storage, r) {
    storage.setItem(KEY, JSON.stringify([{
      ...r,
      date: new Date().toISOString()
    }, ...history(storage)].slice(0, 20)));
  }
  const api = {
    KEY,
    draw,
    result,
    remaining,
    history,
    record
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadExamPractice = api;
})(globalThis);
