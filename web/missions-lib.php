<?php
declare(strict_types=1);
// CAD Mechanik EDU 2.9 — server-side teacher mission checking. Port of web/missions.js (keep both in sync; tests compare them).

const CAD_MISSION_FORMAT = 'cad-mechanik-edu-mission';
const CAD_MISSION_KINDS = ['line', 'rect', 'circle', 'arc', 'text', 'dim'];

function cadMNum(mixed $x): bool {return (is_int($x) || is_float($x)) && is_finite((float)$x) && abs((float)$x) <= 1e8;}
function cadMPt(mixed $p): bool {return is_array($p) && cadMNum($p['x'] ?? null) && cadMNum($p['y'] ?? null);}
function cadMP(float $x, float $y): array {return ['x' => $x, 'y' => $y];}
function cadMDist(array $a, array $b): float {return hypot((float)$a['x'] - (float)$b['x'], (float)$a['y'] - (float)$b['y']);}
function cadMPolar(array $c, float $r, float $a): array {return cadMP((float)$c['x'] + $r * cos($a), (float)$c['y'] + $r * sin($a));}
function cadMNorm(float $a): float {$t = 2 * M_PI; return fmod(fmod($a, $t) + $t, $t);}
function cadMF(float $n): string {$s = number_format(round($n, 2) + 0.0, 2, '.', ''); if ($s === '-0.00') $s = '0.00'; $s = preg_replace('/\.?0+$/', '', $s); return $s === '' ? '0' : $s;}
function cadMFp(array $p): string {return '(' . cadMF((float)$p['x']) . ', ' . cadMF((float)$p['y']) . ')';}
function cadMNormText(string $s): string {return mb_strtolower(preg_replace('/\s+/u', ' ', trim($s)), 'UTF-8');}

function cadMissionT(string $lang): array {
  $t = [
    'pl' => ['line' => 'Linia', 'rect' => 'Prostokąt', 'circle' => 'Okrąg', 'arc' => 'Łuk', 'text' => 'Tekst', 'dim' => 'Wymiar', 'extra' => 'Brak zbędnych obiektów', 'from' => 'od', 'at' => 'w', 'none' => 'brak w rysunku', 'nearest' => 'najbliżej', 'other' => 'w innym miejscu', 'extraN' => 'zbędne obiekty', 'dims' => 'wymiary w rysunku', 'noDims' => 'brak wymiarów'],
    'en' => ['line' => 'Line', 'rect' => 'Rectangle', 'circle' => 'Circle', 'arc' => 'Arc', 'text' => 'Text', 'dim' => 'Dimension', 'extra' => 'No extra objects', 'from' => 'from', 'at' => 'at', 'none' => 'missing in the drawing', 'nearest' => 'nearest', 'other' => 'in a different place', 'extraN' => 'extra objects', 'dims' => 'dimensions in the drawing', 'noDims' => 'no dimensions'],
    'de' => ['line' => 'Linie', 'rect' => 'Rechteck', 'circle' => 'Kreis', 'arc' => 'Bogen', 'text' => 'Text', 'dim' => 'Maß', 'extra' => 'Keine überflüssigen Objekte', 'from' => 'ab', 'at' => 'bei', 'none' => 'fehlt in der Zeichnung', 'nearest' => 'am nächsten', 'other' => 'an anderer Stelle', 'extraN' => 'überflüssige Objekte', 'dims' => 'Maße in der Zeichnung', 'noDims' => 'keine Maße'],
  ];
  return $t[$lang] ?? $t['pl'];
}

function cadMissionLabel(array $c, string $lang = 'pl'): string {
  $t = cadMissionT($lang);
  return match ($c['kind']) {
    'line' => $t['line'] . ' ' . cadMFp($c['a']) . ' → ' . cadMFp($c['b']),
    'rect' => $t['rect'] . ' ' . cadMF((float)$c['w']) . ' × ' . cadMF((float)$c['h']) . ' ' . $t['from'] . ' ' . cadMFp(cadMP((float)$c['x'], (float)$c['y'])),
    'circle' => $t['circle'] . ' Ø' . cadMF(2 * (float)$c['r']) . ' ' . $t['at'] . ' ' . cadMFp($c['c']),
    'arc' => $t['arc'] . ' R' . cadMF((float)$c['r']) . ' ' . $t['at'] . ' ' . cadMFp($c['c']),
    'text' => $t['text'] . ' „' . $c['text'] . '”',
    'dim' => $t['dim'] . ' ' . cadMF((float)$c['value']),
    default => (string)$c['kind'],
  };
}

/** Validates a decoded mission; throws DomainException with a Polish message. */
function cadMissionValidate(mixed $m): array {
  $fail = static function (string $s): never {throw new DomainException('Nieprawidłowy plik misji: ' . $s);};
  if (!is_array($m) || ($m['format'] ?? null) !== CAD_MISSION_FORMAT) $fail('format');
  if (($m['version'] ?? null) !== 1) $fail('wersja');
  if (!is_string($m['title'] ?? null) || trim($m['title']) === '' || mb_strlen($m['title']) > 120) $fail('tytuł');
  if (!is_string($m['text'] ?? null) || mb_strlen($m['text']) > 2000) $fail('polecenie');
  if (!cadMNum($m['tolerance'] ?? null) || $m['tolerance'] <= 0 || $m['tolerance'] > 50) $fail('tolerancja');
  if (!cadMNum($m['textTolerance'] ?? null) || $m['textTolerance'] <= 0 || $m['textTolerance'] > 500) $fail('tolerancja tekstu');
  if (!is_bool($m['strict'] ?? null)) $fail('tryb');
  if (!is_array($m['criteria'] ?? null) || !array_is_list($m['criteria']) || !count($m['criteria']) || count($m['criteria']) > 300) $fail('kryteria');
  foreach ($m['criteria'] as $c) {
    if (!is_array($c) || !in_array($c['kind'] ?? null, CAD_MISSION_KINDS, true)) $fail('rodzaj kryterium');
    $k = $c['kind'];
    if ($k === 'line' && (!cadMPt($c['a'] ?? null) || !cadMPt($c['b'] ?? null) || cadMDist($c['a'], $c['b']) <= 0)) $fail('linia');
    if ($k === 'rect' && (!cadMNum($c['x'] ?? null) || !cadMNum($c['y'] ?? null) || !cadMNum($c['w'] ?? null) || !cadMNum($c['h'] ?? null) || $c['w'] <= 0 || $c['h'] <= 0)) $fail('prostokąt');
    if ($k === 'circle' && (!cadMPt($c['c'] ?? null) || !cadMNum($c['r'] ?? null) || $c['r'] <= 0)) $fail('okrąg');
    if ($k === 'arc' && (!cadMPt($c['c'] ?? null) || !cadMNum($c['r'] ?? null) || $c['r'] <= 0 || !cadMNum($c['start'] ?? null) || !cadMNum($c['end'] ?? null))) $fail('łuk');
    if ($k === 'text' && (!cadMPt($c['a'] ?? null) || !is_string($c['text'] ?? null) || trim($c['text']) === '' || mb_strlen($c['text']) > 200)) $fail('tekst');
    if ($k === 'dim' && (!cadMNum($c['value'] ?? null) || $c['value'] <= 0)) $fail('wymiar');
  }
  return $m;
}

/** Measured value of a dimension entity (same as technicalGeom().value in app.js). */
function cadMissionDimValue(array $e): ?float {
  if (($e['type'] ?? '') === 'dim' && cadMPt($e['a'] ?? null) && cadMPt($e['b'] ?? null)) return cadMDist($e['a'], $e['b']);
  if (($e['type'] ?? '') !== 'tdim' || !cadMPt($e['a'] ?? null) || !cadMPt($e['b'] ?? null)) return null;
  $a = $e['a']; $b = $e['b']; $mode = $e['mode'] ?? '';
  if (in_array($mode, ['aligned', 'horizontal', 'vertical'], true)) {
    if (!cadMNum($e['axis'] ?? null)) return null;
    return abs(((float)$b['x'] - (float)$a['x']) * cos((float)$e['axis']) + ((float)$b['y'] - (float)$a['y']) * sin((float)$e['axis']));
  }
  if ($mode === 'angle') {
    if (!cadMPt($e['c'] ?? null)) return null;
    $d = cadMNorm(atan2((float)$e['c']['y'] - (float)$a['y'], (float)$e['c']['x'] - (float)$a['x']) - atan2((float)$b['y'] - (float)$a['y'], (float)$b['x'] - (float)$a['x']));
    if ($d > M_PI) $d = 2 * M_PI - $d;
    return $d * 180 / M_PI;
  }
  $r = cadMDist($a, $b);
  return $mode === 'radius' ? $r : 2 * $r;
}

function cadMRectBox(array $e): array {
  return ['x' => min((float)$e['a']['x'], (float)$e['b']['x']), 'y' => min((float)$e['a']['y'], (float)$e['b']['y']), 'w' => abs((float)$e['b']['x'] - (float)$e['a']['x']), 'h' => abs((float)$e['b']['y'] - (float)$e['a']['y'])];
}
function cadMRectEdges(array $c): array {
  $p = [cadMP((float)$c['x'], (float)$c['y']), cadMP((float)$c['x'] + (float)$c['w'], (float)$c['y']), cadMP((float)$c['x'] + (float)$c['w'], (float)$c['y'] + (float)$c['h']), cadMP((float)$c['x'], (float)$c['y'] + (float)$c['h'])];
  $o = [];
  for ($i = 0; $i < 4; $i++) $o[] = [$p[$i], $p[($i + 1) % 4]];
  return $o;
}

/** Visible, well-formed entities of a 2D project. */
function cadMissionEntities(array $project): array {
  $vis = [];
  foreach (($project['layers'] ?? []) as $l) if (is_array($l) && is_string($l['id'] ?? null)) $vis[$l['id']] = ($l['visible'] ?? true) !== false;
  $out = [];
  foreach (($project['entities'] ?? []) as $e) {
    if (!is_array($e) || !is_int($e['id'] ?? null) || !($vis[$e['layer'] ?? ''] ?? false)) continue;
    $t = $e['type'] ?? '';
    $ok = match ($t) {
      'line', 'rect', 'dim' => cadMPt($e['a'] ?? null) && cadMPt($e['b'] ?? null),
      'circle' => cadMPt($e['c'] ?? null) && cadMNum($e['r'] ?? null) && $e['r'] > 0,
      'arc' => cadMPt($e['c'] ?? null) && cadMNum($e['r'] ?? null) && $e['r'] > 0 && cadMNum($e['start'] ?? null) && cadMNum($e['end'] ?? null),
      'text' => cadMPt($e['a'] ?? null) && is_string($e['text'] ?? null),
      'tdim' => cadMPt($e['a'] ?? null) && cadMPt($e['b'] ?? null),
      default => false,
    };
    if ($ok) $out[] = $e;
  }
  return $out;
}

/** Same algorithm and output as CadMissions.check(). */
function cadMissionCheck(array $m, array $entities, string $lang = 'pl'): array {
  cadMissionValidate($m);
  $t = cadMissionT($lang);
  $tol = (float)$m['tolerance'];
  $used = []; $usedSeg = []; $segs = [];
  foreach ($entities as $e) {
    if ($e['type'] === 'line') $segs[] = ['id' => $e['id'], 'k' => $e['id'] . ':0', 'a' => $e['a'], 'b' => $e['b']];
    if ($e['type'] === 'rect') foreach (cadMRectEdges(cadMRectBox($e)) as $i => [$a, $b]) $segs[] = ['id' => $e['id'], 'k' => $e['id'] . ':' . $i, 'a' => $a, 'b' => $b];
  }
  $segMatch = fn(array $a, array $b, array $s): bool => cadMDist($a, $s['a']) <= $tol && cadMDist($b, $s['b']) <= $tol || cadMDist($a, $s['b']) <= $tol && cadMDist($b, $s['a']) <= $tol;
  $findSeg = function (array $a, array $b) use (&$segs, &$usedSeg, $segMatch): ?array {foreach ($segs as $s) if (!isset($usedSeg[$s['k']]) && $segMatch($a, $b, $s)) return $s; return null;};
  $order = ['circle', 'arc', 'rect', 'line', 'text', 'dim'];
  $crit = [];
  foreach ($m['criteria'] as $i => $c) $crit[] = ['c' => $c, 'i' => $i];
  usort($crit, fn($x, $y) => (array_search($x['c']['kind'], $order, true) <=> array_search($y['c']['kind'], $order, true)) ?: $x['i'] <=> $y['i']);
  $res = [];
  $nearest = function (array $list, callable $key) {usort($list, fn($x, $y) => $key($x) <=> $key($y)); return $list[0] ?? null;};
  foreach ($crit as ['c' => $c, 'i' => $i]) {
    $ok = false; $detail = '';
    if ($c['kind'] === 'circle') {
      $cand = array_values(array_filter($entities, fn($e) => $e['type'] === 'circle' && !isset($used[$e['id']])));
      $hit = null;
      foreach ($cand as $e) if (cadMDist($e['c'], $c['c']) <= $tol && abs((float)$e['r'] - (float)$c['r']) <= $tol) {$hit = $e; break;}
      if ($hit) {$ok = true; $used[$hit['id']] = true;}
      else {$n = $nearest($cand, fn($e) => cadMDist($e['c'], $c['c'])); $detail = $n ? $t['nearest'] . ': Ø' . cadMF(2 * (float)$n['r']) . ' ' . $t['at'] . ' ' . cadMFp($n['c']) : $t['none'];}
    } elseif ($c['kind'] === 'arc') {
      $s = cadMPolar($c['c'], (float)$c['r'], (float)$c['start']); $z = cadMPolar($c['c'], (float)$c['r'], (float)$c['end']);
      $cand = array_values(array_filter($entities, fn($e) => $e['type'] === 'arc' && !isset($used[$e['id']])));
      $hit = null;
      foreach ($cand as $e) if (cadMDist($e['c'], $c['c']) <= $tol && abs((float)$e['r'] - (float)$c['r']) <= $tol && cadMDist(cadMPolar($e['c'], (float)$e['r'], (float)$e['start']), $s) <= $tol && cadMDist(cadMPolar($e['c'], (float)$e['r'], (float)$e['end']), $z) <= $tol) {$hit = $e; break;}
      if ($hit) {$ok = true; $used[$hit['id']] = true;}
      else {$n = $nearest($cand, fn($e) => cadMDist($e['c'], $c['c'])); $detail = $n ? $t['nearest'] . ': R' . cadMF((float)$n['r']) . ' ' . $t['at'] . ' ' . cadMFp($n['c']) : $t['none'];}
    } elseif ($c['kind'] === 'rect') {
      $rect = null;
      foreach ($entities as $e) {
        if ($e['type'] !== 'rect' || isset($used[$e['id']])) continue;
        $b = cadMRectBox($e);
        if (abs($b['x'] - $c['x']) <= $tol && abs($b['y'] - $c['y']) <= $tol && abs($b['w'] - $c['w']) <= $tol && abs($b['h'] - $c['h']) <= $tol) {$rect = $e; break;}
      }
      if ($rect) {$ok = true; $used[$rect['id']] = true; foreach ($segs as $s) if ($s['id'] === $rect['id']) $usedSeg[$s['k']] = true;}
      else {
        $found = array_map(fn($ed) => $findSeg($ed[0], $ed[1]), cadMRectEdges($c));
        if (!in_array(null, $found, true)) {$ok = true; foreach ($found as $s) {$usedSeg[$s['k']] = true; $used[$s['id']] = true;}}
        else {
          $boxes = array_map('cadMRectBox', array_values(array_filter($entities, fn($e) => $e['type'] === 'rect')));
          $rs = $nearest($boxes, fn($x) => cadMDist(cadMP($x['x'], $x['y']), cadMP((float)$c['x'], (float)$c['y'])));
          $detail = $rs ? $t['nearest'] . ': ' . cadMF($rs['w']) . ' × ' . cadMF($rs['h']) . ' ' . $t['from'] . ' ' . cadMFp(cadMP($rs['x'], $rs['y'])) : $t['none'];
        }
      }
    } elseif ($c['kind'] === 'line') {
      $s = $findSeg($c['a'], $c['b']);
      if ($s) {$ok = true; $usedSeg[$s['k']] = true; $used[$s['id']] = true;}
      else {
        $free = array_values(array_filter($segs, fn($x) => !isset($usedSeg[$x['k']])));
        $n = $nearest($free, fn($x) => min(cadMDist($x['a'], $c['a']) + cadMDist($x['b'], $c['b']), cadMDist($x['a'], $c['b']) + cadMDist($x['b'], $c['a'])));
        $detail = $n ? $t['nearest'] . ': ' . cadMFp($n['a']) . ' → ' . cadMFp($n['b']) : $t['none'];
      }
    } elseif ($c['kind'] === 'text') {
      $cand = array_values(array_filter($entities, fn($e) => $e['type'] === 'text' && !isset($used[$e['id']]) && cadMNormText($e['text']) === cadMNormText($c['text'])));
      $hit = null;
      foreach ($cand as $e) if (cadMDist($e['a'], $c['a']) <= (float)$m['textTolerance']) {$hit = $e; break;}
      if ($hit) {$ok = true; $used[$hit['id']] = true;} else $detail = $cand ? $t['other'] : $t['none'];
    } elseif ($c['kind'] === 'dim') {
      $cand = array_values(array_filter($entities, fn($e) => ($e['type'] === 'dim' || $e['type'] === 'tdim') && !isset($used[$e['id']])));
      $hit = null;
      foreach ($cand as $e) {$v = cadMissionDimValue($e); if ($v !== null && is_finite($v) && abs($v - (float)$c['value']) <= $tol) {$hit = $e; break;}}
      if ($hit) {$ok = true; $used[$hit['id']] = true;}
      else {
        $vs = array_slice(array_values(array_filter(array_map('cadMissionDimValue', $cand), fn($v) => $v !== null && is_finite($v))), 0, 6);
        $detail = $vs ? $t['dims'] . ': ' . implode(', ', array_map('cadMF', $vs)) : $t['noDims'];
      }
    }
    $res[$i] = ['label' => cadMissionLabel($c, $lang), 'ok' => $ok, 'detail' => $detail];
  }
  ksort($res);
  $results = array_values($res);
  if ($m['strict']) {
    $counted = array_flip(array_column($m['criteria'], 'kind'));
    $extra = 0;
    foreach ($entities as $e) {
      $k = $e['type'] === 'tdim' ? 'dim' : $e['type'];
      if (($k === 'dim' || $k === 'text') && !isset($counted[$k])) continue;
      if ($e['type'] === 'rect' || $e['type'] === 'line') {
        $all = true;
        foreach ($segs as $s) if ($s['id'] === $e['id'] && !isset($usedSeg[$s['k']])) $all = false;
        if (!$all && !isset($used[$e['id']])) $extra++;
      } elseif (!isset($used[$e['id']])) $extra++;
    }
    $results[] = ['label' => $t['extra'], 'ok' => $extra === 0, 'detail' => $extra ? $t['extraN'] . ': ' . $extra : ''];
  }
  $passed = count(array_filter($results, fn($r) => $r['ok']));
  return ['results' => $results, 'passed' => $passed, 'total' => count($results), 'score' => (int)round(100 * $passed / count($results))];
}
