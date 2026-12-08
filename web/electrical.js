/* CAD Mechanik EDU — educational linear DC circuit engine. */
(function(root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.CadElectrical = api;
})(globalThis, () => {
  'use strict';
  const types = {
    BATTERY: ['Akumulator', 'V', 12],
    ALTERNATOR: ['Alternator (źródło DC)', 'V', 14.2],
    FUSE: ['Bezpiecznik', 'A', 10],
    SWITCH: ['Przełącznik', '', 0],
    LAMP: ['Żarówka (model R)', 'Ω', 6],
    RESISTOR: ['Rezystor', 'Ω', 10],
    MOTOR: ['Silnik DC (model R)', 'Ω', .5],
    STARTER: ['Rozrusznik (model R)', 'Ω', .08],
    WIRE: ['Przewód', 'Ω', .02],
    COIL: ['Cewka przekaźnika', 'Ω', 80],
    RELAY: ['Styk NO przekaźnika', '', 0],
    SENSOR: ['Czujnik rezystancyjny', 'Ω', 100],
    GROUND: ['Połączenie z masą', '', 0]
  };
  const states = ['OK', 'OPEN', 'HIGH_R'];
  const token = /^[A-Z0-9_]{1,16}$/;
  const source = t => t === 'BATTERY' || t === 'ALTERNATOR';
  const toggle = t => ['SWITCH', 'FUSE'].includes(t);
  const validToken = x => typeof x === 'string' && token.test(x);
  const copy = o => JSON.parse(JSON.stringify(o));

  function validate(d) {
    if (!d || d.format !== 'cad-electrical-1' || !Array.isArray(d.components) || d.components.length > 80 || typeof d
      .title !== 'string' || d.title.length > 80) throw Error(
      'Nieprawidłowy projekt elektryczny (maks. 80 elementów).');
    const ids = new Set(),
      nodes = new Set(['0']);
    for (const c of d.components) {
      if (!c || !validToken(c.id) || ids.has(c.id) || !Object.hasOwn(types, c.type) || !validToken(c.a) || !
        validToken(c.b) || c.a === c.b || !Number.isFinite(c.value) || c.value < 0 || c.value > 1000000 || !states
        .includes(c.fault) || typeof c.closed !== 'boolean' || typeof c.ref !== 'string' || (c.ref && !validToken(c
          .ref))) throw Error('Nieprawidłowy element: ' + (c?.id || '?'));
      if (types[c.type][1] && c.value < .001) throw Error('Wartość musi być dodatnia: ' + c.id);
      if (source(c.type) && c.value > 60) throw Error('Model obsługuje źródła do 60 V.');
      if (c.type === 'GROUND' && c.b !== '0') throw Error('Masa wymaga zacisku B = 0.');
      ids.add(c.id);
      nodes.add(c.a);
      nodes.add(c.b);
    }
    if (nodes.size > 81) throw Error('Maks. 80 węzłów poza masą.');
    return d;
  }

  function component(id, type, a, b, value = types[type]?.[2], closed = true, fault = 'OK', ref = '') {
    return {
      id,
      type,
      a,
      b,
      value,
      closed,
      fault,
      ref
    };
  }

  function project(title, components) {
    return validate({
      format: 'cad-electrical-1',
      title,
      components
    });
  }

  function branch(c, relays) {
    if (c.fault === 'OPEN' || toggle(c.type) && !c.closed || c.type === 'RELAY' && !relays[c.ref]) return null;
    let r = source(c.type) ? (c.type === 'BATTERY' ? .05 : .1) : ['FUSE', 'SWITCH', 'RELAY', 'GROUND'].includes(c
      .type) ? .01 : c.value;
    if (c.fault === 'HIGH_R') r += 5;
    return {
      r,
      e: source(c.type) ? c.value : 0
    };
  }

  function gaussian(A, b) {
    let n = b.length;
    for (let i = 0; i < n; i++) {
      let p = i;
      for (let j = i + 1; j < n; j++)
        if (Math.abs(A[j][i]) > Math.abs(A[p][i])) p = j;
      if (Math.abs(A[p][i]) < 1e-14) throw Error('Układ numerycznie osobliwy.');
      [A[p], A[i]] = [A[i], A[p]];
      [b[p], b[i]] = [b[i], b[p]];
      let v = A[i][i];
      for (let j = i; j < n; j++) A[i][j] /= v;
      b[i] /= v;
      for (let k = 0; k < n; k++)
        if (k !== i) {
          let f = A[k][i];
          if (f === 0) continue;
          for (let j = i; j < n; j++) A[k][j] -= f * A[i][j];
          b[k] -= f * b[i];
        }
    }
    return b;
  }

  function once(d, relays) {
    const branches = d.components.map(c => branch(c, relays)),
      reachable = new Set(['0']);
    let change = true;
    while (change) {
      change = false;
      d.components.forEach((c, i) => {
        if (!branches[i]) return;
        if (reachable.has(c.a) !== reachable.has(c.b)) {
          reachable.add(c.a);
          reachable.add(c.b);
          change = true;
        }
      });
    }
    const names = [...reachable].filter(x => x !== '0'),
      idx = new Map(names.map((x, i) => [x, i])),
      A = names.map(() => names.map(() => 0)),
      B = names.map(() => 0);
    d.components.forEach((c, i) => {
      let br = branches[i];
      if (!br || !reachable.has(c.a) || !reachable.has(c.b)) return;
      let g = 1 / br.r,
        a = idx.get(c.a),
        b = idx.get(c.b);
      if (a !== undefined) {
        A[a][a] += g;
        B[a] += g * br.e;
        if (b !== undefined) A[a][b] -= g;
      }
      if (b !== undefined) {
        A[b][b] += g;
        B[b] -= g * br.e;
        if (a !== undefined) A[b][a] -= g;
      }
    });
    let x = gaussian(A, B),
      voltages = Object.create(null);
    voltages['0'] = 0;
    names.forEach((n, i) => voltages[n] = x[i]);
    let rows = d.components.map((c, i) => {
      let a = voltages[c.a] ?? null,
        b = voltages[c.b] ?? null,
        voltage = a === null || b === null ? null : a - b,
        br = branches[i],
        current = br ? (voltage === null ? null : (voltage - br.e) / br.r) : 0;
      let power = current === null || !br ? null : current * current * br.r;
      let status = !br ? 'Przerwa / otwarty' : current === null ? 'Węzeł pływający' : c.type === 'FUSE' && Math
        .abs(current) > c.value + 1e-8 ? 'PRZECIĄŻENIE' : c.type === 'LAMP' && Math.abs(current) > .05 ?
        'Świeci (model)' : c.type === 'COIL' && Math.abs(voltage) >= 8 ? 'Cewka aktywna' : Math.abs(current) <
        1e-7 ? 'Brak prądu' : 'Przewodzi';
      return {
        ...c,
        voltage,
        current,
        power,
        status,
        overload: c.type === 'FUSE' && br !== null && current !== null && Math.abs(current) > c.value + 1e-8
      };
    });
    return {
      voltages,
      rows
    };
  }

  function solve(d) {
    validate(d);
    let relays = Object.create(null),
      seen = new Set();
    for (let i = 0; i < 32; i++) {
      let k = JSON.stringify(relays);
      if (seen.has(k)) throw Error('Niestabilne sprzężenie przekaźników; zmień układ.');
      seen.add(k);
      let result = once(d, relays),
        next = Object.create(null);
      for (let r of result.rows)
        if (r.type === 'COIL') next[r.id] = r.voltage !== null && r.fault !== 'OPEN' && Math.abs(r.voltage) >= 8 &&
          Math.abs(r.current) > 0.001;
      if (Object.keys(next).every(k => !!next[k] === !!relays[k]) && Object.keys(relays).every(k => !!next[k] === !!
          relays[k])) return {
        ...result,
        relays: next
      };
      relays = next;
    }
    throw Error('Nie uzyskano stabilnego stanu przekaźników.');
  }

  function trip(d) {
    let next = copy(d),
      tripped = [];
    for (let i = 0; i < next.components.length; i++) {
      let r = solve(next).rows.filter(c => c.overload);
      if (!r.length) break;
      for (let c of r) {
        next.components.find(x => x.id === c.id).closed = false;
        tripped.push(c.id);
      }
    }
    return {
      project: next,
      tripped
    };
  }
  const C = component;
  const lighting = () => [C('B1', 'BATTERY', 'B', '0', 12), C('F1', 'FUSE', 'B', 'F', 10), C('S1', 'SWITCH', 'F',
    'L'), C('L1', 'LAMP', 'L', '0', 6), C('L2', 'LAMP', 'L', '0', 6)
  ];
  const starting = () => [C('B1', 'BATTERY', 'B', '0', 12), C('F1', 'FUSE', 'B', 'F', 5), C('S1', 'SWITCH', 'F', 'C'),
    C('K1', 'COIL', 'C', '0', 80), C('K2', 'RELAY', 'B', 'M', 0, true, 'OK', 'K1'), C('M1', 'STARTER', 'M', '0',
      .12)
  ];
  const charging = () => [C('B1', 'BATTERY', 'B', '0', 12.6), C('G1', 'ALTERNATOR', 'A', '0', 14.2), C('W1', 'WIRE',
    'A', 'B', .02), C('L1', 'LAMP', 'B', '0', 6)];
  const fault = (arr, id, mode) => {
    arr.find(c => c.id === id).fault = mode;
    return arr;
  };
  const row = (s, id) => s.rows.find(r => r.id === id),
    current = (s, id) => Math.abs(row(s, id)?.current ?? 0),
    voltage = (s, id) => row(s, id)?.voltage ?? 0;
  const lessons = [{
      name: '29 · Oświetlenie równoległe',
      task: 'Zbuduj lub uruchom układ: obie żarówki świecą, każda pobiera ponad 1 A. Przełącznik i bezpiecznik zamknięte.',
      preset: () => project('Oświetlenie', lighting().map(c => c.id === 'S1' ? {
        ...c,
        closed: false
      } : c)),
      check: s => current(s, 'L1') > 1 && current(s, 'L2') > 1 && row(s, 'F1')?.overload === false
    },
    {
      name: '30 · Przepalony bezpiecznik',
      task: 'Zdiagnozuj przerwę. Przywróć ciągłość bezpiecznika F1 (wirtualna naprawa) i sprawdź oświetlenie.',
      preset: () => project('Awaria oświetlenia', fault(lighting(), 'F1', 'OPEN')),
      check: s => current(s, 'L1') > 1 && current(s, 'L2') > 1 && current(s, 'F1') > 2
    },
    {
      name: '31 · Spadek napięcia na masie',
      task: 'Usuń zwiększony opór przewodu W1. Przywróć napięcie na żarówce L1 powyżej 10 V.',
      preset: () => project('Usterka masy', fault([C('B1', 'BATTERY', 'B', '0'), C('L1', 'LAMP', 'B', 'M', 6), C(
        'W1', 'WIRE', 'M', '0', .02)], 'W1', 'HIGH_R')),
      check: s => voltage(s, 'L1') > 10 && Math.abs(voltage(s, 'W1')) < .2
    },
    {
      name: '32 · Układ rozruchowy',
      task: 'Zamknij S1, zasil cewkę K1 i uruchom rozrusznik M1. Obserwuj spadek napięcia akumulatora.',
      preset: () => project('Rozruch', starting().map(c => c.id === 'S1' ? {
        ...c,
        closed: false
      } : c)),
      check: s => s.relays.K1 === true && current(s, 'M1') > 50
    },
    {
      name: '33 · Układ ładowania',
      task: 'Napraw przerwę alternatora. Uzyskaj prąd ładowania akumulatora (I B1 > 0) i napięcie w B powyżej 12,6 V.',
      preset: () => project('Ładowanie', fault(charging(), 'G1', 'OPEN')),
      check: s => (row(s, 'B1')?.current ?? 0) > 0 && s.voltages.B > 12.6
    },
    {
      name: '34 · Zwarcie i zabezpieczenie',
      task: 'Zasymuluj zadziałanie F1 przy zwarciu przewodu W1. Użyj przycisku „Zadziałaj bezpieczniki”.',
      preset: () => project('Zwarcie', [C('B1', 'BATTERY', 'B', '0'), C('F1', 'FUSE', 'B', 'F', 5), C('W1', 'WIRE',
        'F', '0', .02)]),
      check: s => row(s, 'F1')?.closed === false && current(s, 'F1') === 0 && current(s, 'W1') === 0
    }
  ];
  // Symbols share vector geometry between schematic SVG and CAD insertion.
  function symbol(type) {
    if (!Object.hasOwn(types, type)) throw Error('Nieznany symbol.');
    let paths = [
        [
          [0, 0],
          [12, 0]
        ],
        [
          [48, 0],
          [60, 0]
        ]
      ],
      circles = [];
    const p = (...xy) => paths.push(xy),
      c = (x, y, r) => circles.push([x, y, r]);
    switch (type) {
      case 'BATTERY':
        p([12, 0], [25, 0]);
        p([25, -10], [25, 10]);
        p([35, -5], [35, 5]);
        p([35, 0], [48, 0]);
        break;
      case 'FUSE':
      case 'RESISTOR':
      case 'SENSOR':
      case 'COIL':
        p([12, -7], [48, -7], [48, 7], [12, 7], [12, -7]);
        if (type === 'FUSE') p([12, 0], [48, 0]);
        if (type === 'COIL') p([16, 6], [44, -6]);
        if (type === 'SENSOR') p([20, 12], [40, -12], [35, -10]);
        break;
      case 'SWITCH':
      case 'RELAY':
        c(12, 0, 2);
        c(48, 0, 2);
        p([14, 0], [43, -13]);
        break;
      case 'LAMP':
      case 'ALTERNATOR':
      case 'MOTOR':
      case 'STARTER':
        c(30, 0, 18);
        if (type === 'LAMP') {
          p([18, -12], [42, 12]);
          p([18, 12], [42, -12]);
        } else if (type === 'ALTERNATOR') p([20, 6], [30, -9], [40, 6], [36, 0], [24, 0]);
        else p([20, 9], [20, -9], [30, 2], [40, -9], [40, 9]);
        break;
      case 'WIRE':
        p([12, 0], [48, 0]);
        break;
      case 'GROUND':
        paths = [];
        p([0, 0], [30, 0], [30, 8]);
        p([18, 8], [42, 8]);
        p([22, 13], [38, 13]);
        p([26, 18], [34, 18]);
        break;
    }
    return {
      paths,
      circles
    };
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  } [c]));

  function svg(d, result = null) {
    validate(d);
    let h = 65 + Math.max(1, d.components.length) * 64;
    let out = [
      `<svg xmlns="http://www.w3.org/2000/svg" width="760" height="${h}" viewBox="0 0 760 ${h}"><rect width="760" height="${h}" fill="#ffffff"/><g font-family="Arial,sans-serif" fill="#172638"><text x="20" y="25" font-size="18" font-weight="bold">${esc(d.title)}</text><text x="20" y="45" font-size="12">Połączenia przez identyczne etykiety węzłów · 0 = masa · DC</text>`
    ];
    d.components.forEach((c, i) => {
      let y = 73 + i * 64,
        r = result?.rows[i],
        g = symbol(c.type),
        col = r?.overload ? '#b42318' : r?.current != null && Math.abs(r.current) > .001 ? '#087d68' : '#334155';
      out.push(
        `<g transform="translate(0 ${y})"><text x="20" y="4" font-size="13" font-weight="bold">${esc(c.id)}</text><text x="90" y="4" font-size="12" text-anchor="end">${esc(c.a)}</text><text x="250" y="4" font-size="12">${esc(c.b)}</text><g transform="translate(110 0) scale(2 1.4)" fill="none" stroke="${col}" stroke-width="1.2">`
        );
      let closed = ['SWITCH', 'RELAY'].includes(c.type) && ((c.type === 'SWITCH' && c.closed) || (c.type ===
        'RELAY' && result?.relays[c.ref])) && c.fault !== 'OPEN';
      for (let p of (closed ? g.paths.slice(0, 2) : g.paths)) out.push(
        `<polyline points="${p.map(x=>x.join(',')).join(' ')}"/>`);
      for (let [x, y, r] of g.circles) out.push(`<circle cx="${x}" cy="${y}" r="${r}"/>`);
      if (closed) out.push('<path d="M14 0H46"/>');
      out.push(
        `</g><text x="315" y="-3" font-size="13">${esc(types[c.type][0])} ${types[c.type][1]?c.value+' '+types[c.type][1]:''}</text><text x="315" y="15" font-size="11" fill="${col}">${esc(r?`${r.current===null?'—':r.current.toFixed(3)+' A'} · ${r.voltage===null?'—':r.voltage.toFixed(3)+' V'} · ${r.status}`:c.fault)}${c.ref?' · '+esc(c.ref):''}${c.fault!=='OK'?' · '+esc(c.fault):''}</text><path d="M20 31H740" stroke="#e2e8f0"/></g>`
        );
    });
    return out.join('') + '</g></svg>';
  }
  return {
    types,
    states,
    component,
    project,
    validate,
    solve,
    trip,
    symbol,
    svg,
    lessons,
    presets: {
      LIGHT: () => project('Oświetlenie 12 V', lighting()),
      START: () => project('Układ rozruchowy', starting()),
      CHARGE: () => project('Układ ładowania', charging()),
      EMPTY: () => project('Nowy schemat', [])
    }
  };
});
