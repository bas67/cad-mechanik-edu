<?php
declare(strict_types=1);
// CAD Mechanik EDU 2.11 — uproszczony podgląd SVG oddanego projektu 2D (portal szkolny).
// Rysuje linie, prostokąty, okręgi, łuki, wymiary i teksty w kolorach warstw.
// Wynik jest statycznym SVG bez skryptów i odnośników; portal osadza go przez <img>.

function cadPreviewNum(mixed $v): ?float {
  return (is_int($v) || is_float($v)) && is_finite((float)$v) && abs((float)$v) <= 1e8 ? (float)$v : null;
}

function cadPreviewPt(mixed $p): ?array {
  if (!is_array($p)) return null;
  $x = cadPreviewNum($p['x'] ?? null); $y = cadPreviewNum($p['y'] ?? null);
  return $x === null || $y === null ? null : [$x, $y];
}

function cadPreviewEsc(string $s): string {
  return htmlspecialchars($s, ENT_QUOTES | ENT_XML1 | ENT_SUBSTITUTE, 'UTF-8');
}

function cadPreviewFmt(float $v): string {
  $s = number_format($v, 3, '.', '');
  $s = rtrim(rtrim($s, '0'), '.');
  return $s === '-0' ? '0' : $s;
}

/** Prymitywy: ['l',x1,y1,x2,y2,kolor] / ['c',cx,cy,r,kolor] / ['a',cx,cy,r,start,end,kolor] / ['t'|'T',x,y,h,kąt,tekst,kolor] ('T' = tekst od lewej). */
function cadPreviewPrimitives(array $doc): array {
  $colors = []; $hidden = [];
  foreach (($doc['layers'] ?? []) as $l) {
    if (!is_array($l) || !is_string($l['id'] ?? null)) continue;
    $c = is_string($l['color'] ?? null) && preg_match('/^#[0-9a-f]{6}$/i', $l['color']) ? $l['color'] : '#e6edf3';
    $colors[$l['id']] = $c;
    if (($l['visible'] ?? true) === false) $hidden[$l['id']] = true;
  }
  $out = [];
  $ents = $doc['entities'] ?? [];
  if (!is_array($ents)) return [];
  foreach (array_slice($ents, 0, 10000) as $e) {
    if (!is_array($e)) continue;
    $layer = is_string($e['layer'] ?? null) ? $e['layer'] : '';
    if (isset($hidden[$layer])) continue;
    $col = $colors[$layer] ?? '#e6edf3';
    $type = $e['type'] ?? '';
    $a = cadPreviewPt($e['a'] ?? null); $b = cadPreviewPt($e['b'] ?? null);
    if ($type === 'line' && $a && $b) $out[] = ['l', $a[0], $a[1], $b[0], $b[1], $col];
    elseif ($type === 'rect' && $a && $b) {
      foreach ([[$a[0], $a[1], $b[0], $a[1]], [$b[0], $a[1], $b[0], $b[1]], [$b[0], $b[1], $a[0], $b[1]], [$a[0], $b[1], $a[0], $a[1]]] as $s) $out[] = ['l', ...$s, $col];
    } elseif (in_array($type, ['circle', 'arc'], true)) {
      $c = cadPreviewPt($e['c'] ?? null); $r = cadPreviewNum($e['r'] ?? null);
      if (!$c || !$r || $r <= 0) continue;
      if ($type === 'circle') $out[] = ['c', $c[0], $c[1], $r, $col];
      else {
        $s = cadPreviewNum($e['start'] ?? null); $en = cadPreviewNum($e['end'] ?? null);
        if ($s !== null && $en !== null) $out[] = ['a', $c[0], $c[1], $r, $s, $en, $col];
      }
    } elseif ($type === 'text' && $a && is_string($e['text'] ?? null)) {
      $h = cadPreviewNum($e['h'] ?? null) ?: 3.5;
      $out[] = ['T', $a[0], $a[1], $h, cadPreviewNum($e['angle'] ?? 0) ?? 0.0, mb_substr($e['text'], 0, 200), $col];
    } elseif ($type === 'dim' && $a && $b) {
      $off = cadPreviewNum($e['offset'] ?? 0) ?? 0.0;
      $dx = $b[0] - $a[0]; $dy = $b[1] - $a[1]; $len = hypot($dx, $dy);
      if ($len < 1e-9) continue;
      $nx = -$dy / $len * $off; $ny = $dx / $len * $off;
      $p = [$a[0] + $nx, $a[1] + $ny]; $q = [$b[0] + $nx, $b[1] + $ny];
      $out[] = ['l', $a[0], $a[1], $p[0], $p[1], $col];
      $out[] = ['l', $b[0], $b[1], $q[0], $q[1], $col];
      $out[] = ['l', $p[0], $p[1], $q[0], $q[1], $col];
      $out[] = ['t', ($p[0] + $q[0]) / 2, ($p[1] + $q[1]) / 2 + 1, 3.5, atan2($dy, $dx), number_format($len, 2, '.', ''), $col];
    } elseif ($type === 'tdim' && $a && $b) {
      $c = cadPreviewPt($e['c'] ?? null) ?? $b;
      $mode = (string)($e['mode'] ?? '');
      $h = cadPreviewNum($e['style']['height'] ?? null) ?: 3.5;
      $prec = is_int($e['style']['precision'] ?? null) ? max(0, min(4, $e['style']['precision'])) : 2;
      if (in_array($mode, ['aligned', 'horizontal', 'vertical'], true)) {
        $ax = cadPreviewNum($e['axis'] ?? 0) ?? 0.0;
        $u = [cos($ax), sin($ax)]; $n = [-$u[1], $u[0]];
        $v = ($b[0] - $a[0]) * $u[0] + ($b[1] - $a[1]) * $u[1];
        $d = ($c[0] - $a[0]) * $n[0] + ($c[1] - $a[1]) * $n[1];
        $x = [$a[0] + $n[0] * $d, $a[1] + $n[1] * $d]; $y = [$x[0] + $u[0] * $v, $x[1] + $u[1] * $v];
        $out[] = ['l', $a[0], $a[1], $x[0], $x[1], $col];
        $out[] = ['l', $b[0], $b[1], $y[0], $y[1], $col];
        $out[] = ['l', $x[0], $x[1], $y[0], $y[1], $col];
        $sg = $d < 0 ? -1 : 1;
        $out[] = ['t', ($x[0] + $y[0]) / 2 + $n[0] * $sg * $h * .7, ($x[1] + $y[1]) / 2 + $n[1] * $sg * $h * .7, $h, $ax, number_format(abs($v), $prec, '.', ''), $col];
      } elseif ($mode === 'angle') {
        $r = cadPreviewNum($e['offset'] ?? null) ?: 10.0;
        $s = atan2($b[1] - $a[1], $b[0] - $a[0]); $z = atan2($c[1] - $a[1], $c[0] - $a[0]);
        $delta = fmod(fmod($z - $s, 2 * M_PI) + 2 * M_PI, 2 * M_PI);
        if ($delta > M_PI) { $s = $z; $delta = 2 * M_PI - $delta; }
        $out[] = ['a', $a[0], $a[1], $r, $s, $s + $delta, $col];
        $m = $s + $delta / 2;
        $out[] = ['t', $a[0] + cos($m) * ($r + $h), $a[1] + sin($m) * ($r + $h), $h, 0.0, number_format($delta * 180 / M_PI, $prec, '.', '') . '°', $col];
      } else {
        $r = hypot($b[0] - $a[0], $b[1] - $a[1]);
        $out[] = ['l', $mode === 'radius' ? $a[0] : 2 * $a[0] - $b[0], $mode === 'radius' ? $a[1] : 2 * $a[1] - $b[1], $b[0], $b[1], $col];
        $out[] = ['l', $b[0], $b[1], $c[0], $c[1], $col];
        $txt = ($mode === 'radius' ? 'R' : ($mode === 'thread' ? 'M' : 'Ø')) . number_format($mode === 'radius' ? $r : 2 * $r, $prec, '.', '');
        $out[] = ['t', $c[0], $c[1] + $h * .7, $h, 0.0, $txt, $col];
      }
    }
  }
  return $out;
}

/** Renderuje projekt (JSON) jako SVG. Przy błędnych danych zwraca SVG z komunikatem. */
function cadProjectSvg(string $json, int $width = 640, int $height = 420): string {
  $doc = json_decode($json, true, 64);
  $prims = is_array($doc) ? cadPreviewPrimitives($doc) : [];
  $bg = '#0f1720';
  $head = '<?xml version="1.0" encoding="UTF-8"?>' . "\n" . '<svg xmlns="http://www.w3.org/2000/svg" width="' . $width . '" height="' . $height . '" viewBox="0 0 ' . $width . ' ' . $height . '">';
  $head .= '<rect width="100%" height="100%" fill="' . $bg . '"/>';
  if (!$prims) {
    return $head . '<text x="' . ($width / 2) . '" y="' . ($height / 2) . '" fill="#8b98a5" font-family="sans-serif" font-size="16" text-anchor="middle">' . cadPreviewEsc(cadL('Brak geometrii 2D do podglądu')) . '</text></svg>';
  }
  // obwiednia
  $minx = $miny = INF; $maxx = $maxy = -INF;
  $grow = function (float $x, float $y) use (&$minx, &$miny, &$maxx, &$maxy) {
    $minx = min($minx, $x); $miny = min($miny, $y); $maxx = max($maxx, $x); $maxy = max($maxy, $y);
  };
  foreach ($prims as $p) {
    if ($p[0] === 'l') { $grow($p[1], $p[2]); $grow($p[3], $p[4]); }
    elseif ($p[0] === 'c' || $p[0] === 'a') { $grow($p[1] - $p[3], $p[2] - $p[3]); $grow($p[1] + $p[3], $p[2] + $p[3]); }
    else $grow($p[1], $p[2]);
  }
  $pad = 16; $w = max($maxx - $minx, 1e-6); $hh = max($maxy - $miny, 1e-6);
  $k = min(($width - 2 * $pad) / $w, ($height - 2 * $pad) / $hh);
  $ox = $pad + (($width - 2 * $pad) - $w * $k) / 2; $oy = $pad + (($height - 2 * $pad) - $hh * $k) / 2;
  $X = fn(float $x) => cadPreviewFmt($ox + ($x - $minx) * $k);
  $Y = fn(float $y) => cadPreviewFmt($oy + ($maxy - $y) * $k);
  $body = '';
  foreach ($prims as $p) {
    $col = end($p);
    if ($p[0] === 'l') $body .= '<line x1="' . $X($p[1]) . '" y1="' . $Y($p[2]) . '" x2="' . $X($p[3]) . '" y2="' . $Y($p[4]) . '" stroke="' . $col . '"/>';
    elseif ($p[0] === 'c') $body .= '<circle cx="' . $X($p[1]) . '" cy="' . $Y($p[2]) . '" r="' . cadPreviewFmt($p[3] * $k) . '" stroke="' . $col . '" fill="none"/>';
    elseif ($p[0] === 'a') {
      [$cx, $cy, $r, $s, $en] = [$p[1], $p[2], $p[3], $p[4], $p[5]];
      $sweep = fmod(fmod($en - $s, 2 * M_PI) + 2 * M_PI, 2 * M_PI) ?: 2 * M_PI;
      if ($sweep >= 2 * M_PI - 1e-9) { $body .= '<circle cx="' . $X($cx) . '" cy="' . $Y($cy) . '" r="' . cadPreviewFmt($r * $k) . '" stroke="' . $col . '" fill="none"/>'; continue; }
      $x1 = $cx + $r * cos($s); $y1 = $cy + $r * sin($s); $x2 = $cx + $r * cos($s + $sweep); $y2 = $cy + $r * sin($s + $sweep);
      $body .= '<path d="M' . $X($x1) . ' ' . $Y($y1) . ' A' . cadPreviewFmt($r * $k) . ' ' . cadPreviewFmt($r * $k) . ' 0 ' . ($sweep > M_PI ? 1 : 0) . ' 0 ' . $X($x2) . ' ' . $Y($y2) . '" stroke="' . $col . '" fill="none"/>';
    } else {
      $fs = max(6.0, min(48.0, $p[3] * $k));
      $deg = -$p[4] * 180 / M_PI;
      $body .= '<text x="' . $X($p[1]) . '" y="' . $Y($p[2]) . '" fill="' . $col . '"' . ($p[0] === 'T' ? ' text-anchor="start"' : '') . ' font-size="' . cadPreviewFmt($fs) . '"' . (abs($deg) > 1e-6 ? ' transform="rotate(' . cadPreviewFmt($deg) . ' ' . $X($p[1]) . ' ' . $Y($p[2]) . ')"' : '') . '>' . cadPreviewEsc($p[5]) . '</text>';
    }
  }
  return $head . '<g stroke-width="1.2" stroke-linecap="round" font-family="sans-serif" text-anchor="middle">' . $body . '</g></svg>';
}
