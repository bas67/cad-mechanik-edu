/* CAD Mechanik EDU 1.5 – independent technical drawing geometry */
(function(root) {
  'use strict';
  const p = (x, y) => ({
      x,
      y
    }),
    line = (a, b) => ({
      type: 'line',
      a,
      b
    }),
    rect = (x, y, w, h) => ({
      type: 'rect',
      a: p(x, y),
      b: p(x + w, y + h)
    }),
    circle = (x, y, r) => ({
      type: 'circle',
      c: p(x, y),
      r
    });
  const formats = {
    A4: [210, 297],
    A3: [297, 420],
    A2: [420, 594],
    A1: [594, 841],
    A0: [841, 1189]
  };
  const scales = ['1:1', '1:2', '1:5', '1:10', '1:20', '1:50', '2:1', '5:1', '10:1'];
  const defaults = () => ({
    format: 'A4',
    orientation: 'landscape',
    scale: '1:1',
    method: 'FIRST',
    title: 'Rysunek techniczny',
    author: '',
    number: '001'
  });

  function validSheet(s) {
    return !!s && Object.hasOwn(formats, s.format) && ['landscape', 'portrait'].includes(s.orientation) && scales
      .includes(s.scale) && ['FIRST', 'THIRD'].includes(s.method) && ['title', 'author', 'number'].every(k =>
        typeof s[k] === 'string' && s[k].length <= (k === 'number' ? 24 : 60) && !/[\x00-\x1f]/.test(s[k]));
  }

  function hatch(rings, spacing, angle) {
    if (!Number.isFinite(spacing) || spacing < .1 || !Number.isFinite(angle) || !rings.length || rings.length > 32 ||
      rings.some(r => r.length < 3 || r.length > 256 || r.some(q => !Number.isFinite(q.x) || !Number.isFinite(q.y))))
      throw Error('Nieprawidłowy kontur lub odstęp (min. 0.1 mm).');
    const t = angle * Math.PI / 180,
      c = Math.cos(t),
      s = Math.sin(t),
      to = q => p(q.x * c + q.y * s, -q.x * s + q.y * c),
      from = (x, y) => p(x * c - y * s, x * s + y * c),
      rs = rings.map(r => r.map(to)),
      ys = rs.flat().map(q => q.y),
      lo = Math.min(...ys),
      hi = Math.max(...ys),
      out = [];
    if ((hi - lo) / spacing > 5000) throw Error('Zbyt gęste kreskowanie.');
    // Half-open edge crossings and even–odd fill; supports concave outlines and holes.
    for (let k = 0; k < Math.ceil((hi - lo) / spacing); k++) {
      let y = lo + (k + .5) * spacing;
      if (y >= hi) break;
      let xs = [];
      for (let r of rs)
        for (let i = 0; i < r.length; i++) {
          let a = r[i],
            b = r[(i + 1) % r.length];
          if ((a.y <= y && b.y > y) || (b.y <= y && a.y > y)) xs.push(a.x + (y - a.y) * (b.x - a.x) / (b.y - a.y));
        }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2)
        if (xs[i + 1] - xs[i] > 1e-8) {
          out.push({
            ...line(from(xs[i], y), from(xs[i + 1], y)),
            layer: 'hatch15'
          });
          if (out.length > 5000) throw Error('Limit 5000 linii kreskowania.');
        }
    }
    if (!out.length) throw Error('Brak linii kreskowania; zmniejsz odstęp.');
    return out;
  }

  function ring(e) {
    if (e.type === 'rect') {
      let {
        a,
        b
      } = e;
      return [a, p(b.x, a.y), b, p(a.x, b.y)];
    }
    if (e.type === 'circle') return Array.from({
      length: 128
    }, (_, i) => p(e.c.x + e.r * Math.cos(i * Math.PI / 64), e.c.y + e.r * Math.sin(i * Math.PI / 64)));
    throw Error('HATCHSEL obsługuje prostokąty i okręgi.');
  }

  function views(kind, method, origin, w, h, d, gap) {
    if (!['BOX', 'TUBE'].includes(kind) || !['FIRST', 'THIRD'].includes(method) || ![w, h, d, gap].every(v => Number
        .isFinite(v) && v > 0) || kind === 'TUBE' && d >= w) throw Error(
      'Nieprawidłowe wymiary lub metoda rzutowania.');
    const {
      x,
      y
    } = origin, first = method === 'FIRST', out = [], add = e => out.push({
      ...e,
      layer: e.layer || '0'
    }), axis = (a, b) => add({
      ...line(a, b),
      layer: '1'
    }), hidden = (a, b) => add({
      ...line(a, b),
      layer: 'hidden15'
    });
    if (kind === 'BOX') {
      let ty = first ? y - gap - d : y + h + gap,
        sx = first ? x - gap - d : x + w + gap;
      add(rect(x, y, w, h));
      add(rect(x, ty, w, d));
      add(rect(sx, y, d, h));
    } else {
      let r = w / 2,
        ri = d / 2,
        cy = y + h / 2,
        cx = x + w / 2,
        ty = first ? y - gap - w : y + h + gap,
        sideX = first ? x - gap - w : x + w + gap;
      add(rect(x, y, w, h));
      add(circle(cx, ty + r, r));
      add(circle(cx, ty + r, ri));
      add(rect(sideX, y, w, h));
      for (let xx of [x, sideX]) {
        hidden(p(xx + r - ri, y), p(xx + r - ri, y + h));
        hidden(p(xx + r + ri, y), p(xx + r + ri, y + h));
        axis(p(xx + r, y - 3), p(xx + r, y + h + 3));
      }
      axis(p(cx - r - 3, ty + r), p(cx + r + 3, ty + r));
      axis(p(cx, ty - 3), p(cx, ty + w + 3));
    }
    return out;
  }

  function section(origin, length, outer, inner, spacing, half = false) {
    if (![length, outer, inner, spacing].every(v => Number.isFinite(v) && v > 0) || inner >= outer) throw Error(
      'Wymagane 0 < średnica wewnętrzna < zewnętrzna.');
    let {
      x,
      y
    } = origin, r = outer / 2, ri = inner / 2, out = [], add = e => out.push({
      ...e,
      layer: e.layer || '0'
    });
    add(rect(x, y + ri, length, r - ri));
    if (!half) add(rect(x, y - r, length, r - ri));
    else {
      add(line(p(x, y - r), p(x + length, y - r)));
      add(line(p(x, y - r), p(x, y)));
      add(line(p(x + length, y - r), p(x + length, y)));
    }
    add({
      ...line(p(x - 5, y), p(x + length + 5, y)),
      layer: '1'
    });
    for (let [a, b] of(half ? [
        [ri, r]
      ] : [
        [-r, -ri],
        [ri, r]
      ])) {
      out.push(...hatch([
        [p(x, y + a), p(x + length, y + a), p(x + length, y + b), p(x, y + b)]
      ], spacing, 45));
    }
    return out;
  }
  const esc = s => String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&apos;'
  } [c]));

  function layout(s, b) {
    if (!validSheet(s)) throw Error('Nieprawidłowe ustawienia arkusza.');
    let [w, h] = formats[s.format];
    if (s.orientation === 'landscape')[w, h] = [h, w];
    let [a, z] = s.scale.split(':').map(Number), factor = a / z, area = {
      x: 15,
      y: 12,
      w: w - 27,
      h: h - 57
    }, mw = Math.max(0, b.xmax - b.xmin) * factor, mh = Math.max(0, b.ymax - b.ymin) * factor;
    return {
      w,
      h,
      factor,
      area,
      fit: mw <= area.w && mh <= area.h,
      x: area.x + (area.w - mw) / 2 - b.xmin * factor,
      y: area.y + (area.h - mh) / 2 + b.ymax * factor
    };
  }

  function sheet(s, b, body) {
    let l = layout(s, b),
      {
        w,
        h,
        factor,
        area,
        x,
        y
      } = l,
      tw = Math.min(170, w - 20),
      tx = w - 10 - tw,
      ty = h - 39;
    let label = (x, y, t, size = 3) =>
      `<text x="${x}" y="${y}" font-size="${size}" fill="#111" stroke="none">${esc(t)}</text>`;
    let model = body.replace(/(stroke|fill)="#[0-9a-f]{6}"/gi, '$1="#111111"').replace(
      /stroke-width="(0\.35|0\.18)"/g, (_, n) => `stroke-width="${Number(n)/factor}"`);
    return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}mm" height="${h}mm" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" fill="white"/><g fill="none" stroke="#111" stroke-width="0.35"><rect x="10" y="10" width="${w-20}" height="${h-20}"/><rect x="${tx}" y="${ty}" width="${tw}" height="29"/><path d="M${tx} ${ty+13}h${tw} M${tx} ${ty+21}h${tw} M${tx+tw*.58} ${ty+13}v16"/></g><defs><clipPath id="drawingClip"><rect x="${area.x}" y="${area.y}" width="${area.w}" height="${area.h}"/></clipPath></defs><g clip-path="url(#drawingClip)"><g transform="translate(${x} ${y}) scale(${factor})">${model}</g></g><g font-family="Arial,sans-serif">${label(tx+2,ty+4,'NAZWA RYSUNKU',2.4)}${label(tx+2,ty+9,s.title,Math.min(3.5,(tw-5)/(Math.max(1,s.title.length)*.65)))}${label(tx+2,ty+18,'Autor: '+s.author,Math.min(3,(tw*.58-5)/(Math.max(1,s.author.length+7)*.65)))}${label(tx+tw*.58+2,ty+18,'Nr: '+s.number,Math.min(3,(tw*.42-5)/(Math.max(1,s.number.length+4)*.65)))}${label(tx+2,ty+26,'Skala '+s.scale+'  |  '+s.format+'  |  mm')}${label(tx+tw*.58+2,ty+26,s.method==='FIRST'?'Rzutowanie E (I)':'Rzutowanie A (III)')}${!l.fit?label(15,9,'UWAGA: RYSUNEK NIE MIEŚCI SIĘ W ARKUSZU',3):''}</g></svg>`;
  }
  const api = {
    formats,
    scales,
    defaults,
    validSheet,
    hatch,
    ring,
    views,
    section,
    layout,
    sheet
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.CadDrawing = api;
})(globalThis);
