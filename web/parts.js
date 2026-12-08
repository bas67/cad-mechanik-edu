/* CAD Mechanik EDU 1.6: independent educational 2D parametric part library. */
(function(root) {
  'use strict';
  const p = (x, y) => ({
      x,
      y
    }),
    tau = 2 * Math.PI;
  const field = (key, label, value, integer = false) => ({
    key,
    label,
    value,
    integer
  });
  const catalog = {
    BOLT: {
      name: 'Śruba sześciokątna – bok',
      fields: [field('d', 'Średnica nominalna', 12), field('l', 'Długość trzpienia', 60), field('s',
        'Szerokość główki', 19), field('h', 'Wysokość główki', 8), field('t', 'Długość gwintu', 30)]
    },
    NUT: {
      name: 'Nakrętka sześciokątna – czoło',
      fields: [field('s', 'Rozstaw płaskich boków', 19), field('d', 'Średnica otworu', 12)]
    },
    WASHER: {
      name: 'Podkładka – czoło',
      fields: [field('D', 'Średnica zewnętrzna', 24), field('d', 'Średnica otworu', 13)]
    },
    SHAFT: {
      name: 'Wałek prosty – bok',
      fields: [field('l', 'Długość', 80), field('d', 'Średnica', 25)]
    },
    STEPSHAFT: {
      name: 'Wałek stopniowany – bok',
      fields: [field('l1', 'Długość 1', 40), field('d1', 'Średnica 1', 20), field('l2', 'Długość 2', 60), field(
        'd2', 'Średnica 2', 40)]
    },
    BUSH: {
      name: 'Tuleja – czoło',
      fields: [field('D', 'Średnica zewnętrzna', 80), field('d', 'Średnica otworu', 50)]
    },
    BEARING: {
      name: 'Łożysko kulkowe – schemat czołowy',
      fields: [field('D', 'Średnica zewnętrzna', 62), field('d', 'Średnica otworu', 30), field('b',
        'Średnica kulki', 8), field('n', 'Liczba kulek', 8, true)]
    },
    PISTON: {
      name: 'Tłok – bok',
      fields: [field('D', 'Średnica', 80), field('h', 'Wysokość', 65), field('pin', 'Średnica sworznia', 20), field(
        'n', 'Liczba rowków', 3, true)]
    },
    CONROD: {
      name: 'Korbowód – schemat',
      fields: [field('l', 'Rozstaw osi', 140), field('D1', 'Średnica główki zewn.', 46), field('d1', 'Otwór główki',
        26), field('D2', 'Średnica stopy zewn.', 70), field('d2', 'Otwór stopy', 48), field('w',
        'Szerokość trzonu', 18)]
    },
    DISC: {
      name: 'Tarcza hamulcowa – czoło',
      fields: [field('D', 'Średnica zewnętrzna', 240), field('d', 'Otwór centralny', 60), field('pcd',
        'Średnica podziałowa', 100), field('hole', 'Średnica otworów', 12), field('n', 'Liczba otworów', 4,
        true)]
    },
    RIM: {
      name: 'Felga – uproszczone czoło',
      fields: [field('D', 'Średnica zewnętrzna', 400), field('d', 'Otwór centralny', 60), field('pcd',
        'Średnica podziałowa', 112), field('hole', 'Średnica otworów', 14), field('n', 'Liczba otworów', 5,
        true), field('spokes', 'Liczba ramion', 5, true)]
    },
    GEAR: {
      name: 'Koło zębate – kontur schematyczny',
      fields: [field('m', 'Moduł (umowny)', 2), field('n', 'Liczba zębów', 20, true), field('d', 'Średnica otworu',
        16)]
    },
    FLANGE: {
      name: 'Kołnierz montażowy – czoło',
      fields: [field('D', 'Średnica zewnętrzna', 100), field('d', 'Otwór centralny', 30), field('pcd',
        'Średnica podziałowa', 70), field('hole', 'Średnica otworów', 8), field('n', 'Liczba otworów', 6, true)]
    }
  };

  function generate(kind, origin, values) {
    const spec = catalog[kind];
    if (!Object.hasOwn(catalog, kind) || !origin || ![origin.x, origin.y].every(Number.isFinite) || values.length !==
      spec.fields.length) throw Error('Nieznany element lub nieprawidłowa liczba parametrów.');
    const v = Object.fromEntries(spec.fields.map((f, i) => {
      const a = values[i];
      if (!Number.isFinite(a) || a < .1 || a > 10000 || f.integer && (!Number.isInteger(a) || a > 128))
      throw Error('Nieprawidłowy parametr: ' + f.label);
      return [f.key, a];
    }));
    const out = [],
      {
        x,
        y
      } = origin,
      at = (a, b) => p(x + a, y + b),
      rad = (r, a) => at(r * Math.cos(a), r * Math.sin(a)),
      line = (a, b, layer = '0') => {
        if (Math.hypot(a.x - b.x, a.y - b.y) > 1e-8) out.push({
          type: 'line',
          a,
          b,
          layer
        });
      },
      path = (pts, close = true) => {
        for (let i = 1; i < pts.length; i++) line(pts[i - 1], pts[i]);
        if (close) line(pts.at(-1), pts[0]);
      },
      circle = (a, b, r, layer = '0') => out.push({
        type: 'circle',
        c: at(a, b),
        r,
        layer
      }),
      rect = (a, b, w, h) => out.push({
        type: 'rect',
        a: at(a, b),
        b: at(a + w, b + h),
        layer: '0'
      }),
      axis = (a, b) => line(a, b, '1'),
      require = (ok, msg) => {
        if (!ok) throw Error(msg);
      },
      rings = (D, d) => {
        require(D > d, 'Średnica zewnętrzna musi być większa od otworu.');
        circle(0, 0, D / 2);
        circle(0, 0, d / 2);
      },
      axes = r => {
        axis(at(-r - 3, 0), at(r + 3, 0));
        axis(at(0, -r - 3), at(0, r + 3));
      };

    function boltPattern() {
      let {
        D,
        d,
        pcd,
        hole,
        n
      } = v;
      require(n >= 3 && pcd - hole > d && pcd + hole < D && hole < pcd * Math.sin(Math.PI / n),
        'Otwory muszą mieścić się w materiale i nie mogą na siebie zachodzić (min. 3).');
      rings(D, d);
      circle(0, 0, pcd / 2, '1');
      for (let i = 0; i < n; i++) {
        let a = tau * i / n;
        circle(pcd / 2 * Math.cos(a), pcd / 2 * Math.sin(a), hole / 2);
      }
      axes(D / 2);
    }
    switch (kind) {
      case 'WASHER':
      case 'BUSH':
        rings(v.D, v.d);
        axes(v.D / 2);
        break;
      case 'NUT': {
        let r = v.s / Math.sqrt(3);
        require(v.d < v.s, 'Otwór musi być mniejszy od rozstawu boków.');
        path(Array.from({
          length: 6
        }, (_, i) => rad(r, tau * i / 6 + Math.PI / 6)));
        circle(0, 0, v.d / 2);
        axes(r);
        break;
      }
      case 'BOLT': {
        let {
          d,
          l,
          s,
          h,
          t
        } = v;
        require(s > d && t <= l, 'Główka musi być szersza od trzpienia; gwint nie może być dłuższy od trzpienia.');
        path([at(-h, -s / 2), at(0, -s / 2), at(0, -d / 2), at(l, -d / 2), at(l, d / 2), at(0, d / 2), at(0, s / 2),
          at(-h, s / 2)
        ]);
        line(at(0, -d / 2), at(0, d / 2));
        line(at(l - t, -d * .4), at(l, -d * .4), 'hidden15');
        line(at(l - t, d * .4), at(l, d * .4), 'hidden15');
        axis(at(-h - 3, 0), at(l + 3, 0));
        break;
      }
      case 'SHAFT':
        rect(0, -v.d / 2, v.l, v.d);
        axis(at(-3, 0), at(v.l + 3, 0));
        break;
      case 'STEPSHAFT': {
        let {
          l1,
          d1,
          l2,
          d2
        } = v;
        path([at(0, -d1 / 2), at(l1, -d1 / 2), at(l1, -d2 / 2), at(l1 + l2, -d2 / 2), at(l1 + l2, d2 / 2), at(l1, d2 /
          2), at(l1, d1 / 2), at(0, d1 / 2)]);
        if (d1 !== d2) line(at(l1, -Math.min(d1, d2) / 2), at(l1, Math.min(d1, d2) / 2));
        axis(at(-3, 0), at(l1 + l2 + 3, 0));
        break;
      }
      case 'BEARING': {
        let {
          D,
          d,
          b,
          n
        } = v, r = (D + d) / 4;
        require(n >= 3 && D > d && b < (D - d) / 2 && b < 2 * r * Math.sin(Math.PI / n),
          'Kulki nie mieszczą się między pierścieniami lub zachodzą na siebie.');
        rings(D, d);
        let margin = ((D - d) / 2 - b) / 4;
        circle(0, 0, d / 2 + margin);
        circle(0, 0, D / 2 - margin);
        for (let i = 0; i < n; i++) circle(r * Math.cos(tau * i / n), r * Math.sin(tau * i / n), b / 2);
        axes(D / 2);
        break;
      }
      case 'PISTON': {
        let {
          D,
          h,
          pin,
          n
        } = v;
        require(n >= 1 && n <= 6 && pin < Math.min(D * .8, h * .5),
          'Sworzeń za duży lub liczba rowków poza zakresem 1–6.');
        rect(-D / 2, 0, D, h);
        circle(0, h * .32, pin / 2);
        for (let i = 0; i < n; i++) {
          let yy = h * (.66 + .25 * i / n);
          line(at(-D / 2, yy), at(D / 2, yy));
        }
        axis(at(0, -3), at(0, h + 3));
        break;
      }
      case 'CONROD': {
        let {
          l,
          D1,
          d1,
          D2,
          d2,
          w
        } = v, r1 = D1 / 2, r2 = D2 / 2;
        require(d1 < D1 && d2 < D2 && l > r1 + r2 && w < Math.min(D1, D2),
          'Nieprawidłowe otwory, rozstaw lub szerokość trzonu.');
        circle(0, 0, r1);
        circle(0, 0, d1 / 2);
        circle(0, l, r2);
        circle(0, l, d2 / 2);
        let a = Math.sqrt(r1 * r1 - w * w / 4),
          b = l - Math.sqrt(r2 * r2 - w * w / 4);
        for (let sign of [-1, 1]) line(at(sign * w / 2, a), at(sign * w / 2, b));
        axis(at(0, -r1 - 3), at(0, l + r2 + 3));
        break;
      }
      case 'DISC':
      case 'FLANGE':
        boltPattern();
        break;
      case 'RIM': {
        boltPattern();
        let {
          D,
          pcd,
          hole,
          spokes
        } = v, inner = (pcd + hole) / 2 + (D - pcd - hole) * .1, outer = D * .44;
        require(spokes >= 3 && inner < outer, 'Za mało miejsca na ramiona lub mniej niż 3 ramiona.');
        circle(0, 0, outer);
        for (let i = 0; i < spokes; i++) {
          let a = tau * i / spokes;
          for (let s of [-1, 1]) line(rad(inner, a + s * .12), rad(outer, a + s * .06));
        }
        break;
      }
      case 'GEAR': {
        let {
          m,
          n,
          d
        } = v, r = m * n / 2, tip = r + m, foot = r - 1.25 * m;
        require(n >= 6 && d / 2 < foot, 'Minimum 6 zębów; otwór musi mieścić się w stopie zębów.');
        let pts = [];
        for (let i = 0; i < n; i++)
          for (let [f, R] of [
              [-.5, foot],
              [-.22, tip],
              [.22, tip],
              [.5, foot]
            ]) pts.push(rad(R, tau * (i + f) / n));
        path(pts);
        circle(0, 0, d / 2);
        circle(0, 0, r, '1');
        axes(tip);
        break;
      }
      default:
        throw Error('Nieznany element.');
    }
    return out;
  }

  function preview(items) {
    let pts = items.flatMap(e => e.type === 'circle' ? [p(e.c.x - e.r, e.c.y - e.r), p(e.c.x + e.r, e.c.y + e.r)] : [e
        .a, e.b
      ]),
      xs = pts.map(q => q.x),
      ys = pts.map(q => -q.y),
      lo = Math.min(...xs),
      hi = Math.max(...xs),
      top = Math.min(...ys),
      bottom = Math.max(...ys),
      span = Math.max(hi - lo, bottom - top, 1),
      pad = span * .08;
    let body = items.map(e => {
      let s = e.type === 'circle' ? `<circle cx="${e.c.x}" cy="${-e.c.y}" r="${e.r}"/>` : e.type === 'rect' ?
        `<rect x="${Math.min(e.a.x,e.b.x)}" y="${-Math.max(e.a.y,e.b.y)}" width="${Math.abs(e.a.x-e.b.x)}" height="${Math.abs(e.a.y-e.b.y)}"/>` :
        `<path d="M${e.a.x} ${-e.a.y}L${e.b.x} ${-e.b.y}"/>`;
      return `<g stroke="${e.layer==='0'?'#e4edf7':'#65d5e5'}"${e.layer!=='0'?` stroke-dasharray="${span*.025} ${span*.015}"`:''}>${s}</g>`;
    }).join('');
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${lo-pad} ${top-pad} ${hi-lo+2*pad} ${bottom-top+2*pad}" fill="none" stroke-width="${span*.005}">${body}</svg>`;
  }
  const api = {
    catalog,
    generate,
    preview
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadParts = api;
})(globalThis);
