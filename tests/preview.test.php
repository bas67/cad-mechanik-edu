<?php
declare(strict_types=1);
// 2.11 portal: uproszczony podgląd SVG oddanego projektu.
function cadL(string $s): string {return $s;}
require __DIR__ . '/../web/preview-lib.php';
function ok(bool $v, string $name): void {if (!$v) throw new RuntimeException($name); echo "OK $name\n";}

$doc = ['version' => 4, 'next' => 9, 'active' => '0',
  'layers' => [['id' => '0', 'name' => 'Kontur', 'color' => '#ffffff', 'visible' => true], ['id' => 'x', 'name' => 'Ukryta', 'color' => '#ff0000', 'visible' => false]],
  'entities' => [
    ['id' => 1, 'type' => 'rect', 'layer' => '0', 'a' => ['x' => 0, 'y' => 0], 'b' => ['x' => 100, 'y' => 60]],
    ['id' => 2, 'type' => 'circle', 'layer' => '0', 'c' => ['x' => 50, 'y' => 30], 'r' => 10],
    ['id' => 3, 'type' => 'arc', 'layer' => '0', 'c' => ['x' => 0, 'y' => 0], 'r' => 5, 'start' => 0, 'end' => 1.5],
    ['id' => 4, 'type' => 'text', 'layer' => '0', 'a' => ['x' => 5, 'y' => 70], 'h' => 5, 'angle' => 0, 'text' => '<script>alert(1)</script> & Ø'],
    ['id' => 5, 'type' => 'line', 'layer' => 'x', 'a' => ['x' => 0, 'y' => 0], 'b' => ['x' => 999, 'y' => 999]],
    ['id' => 6, 'type' => 'tdim', 'layer' => '0', 'mode' => 'horizontal', 'a' => ['x' => 0, 'y' => 0], 'b' => ['x' => 100, 'y' => 0], 'c' => ['x' => 0, 'y' => -12], 'axis' => 0, 'style' => ['precision' => 2, 'height' => 3.5, 'arrow' => 3, 'gap' => 1]],
    ['id' => 7, 'type' => 'tdim', 'layer' => '0', 'mode' => 'radius', 'a' => ['x' => 50, 'y' => 30], 'b' => ['x' => 57.07, 'y' => 37.07], 'c' => ['x' => 65, 'y' => 45], 'axis' => 0, 'style' => ['precision' => 1, 'height' => 3.5, 'arrow' => 3, 'gap' => 1]],
    ['id' => 8, 'type' => 'dim', 'layer' => '0', 'a' => ['x' => 0, 'y' => 0], 'b' => ['x' => 0, 'y' => 60], 'offset' => 10],
    'smieci', ['type' => 'line', 'layer' => '0', 'a' => ['x' => 'NaN', 'y' => 0], 'b' => ['x' => 1, 'y' => 1]],
  ]];
$svg = cadProjectSvg(json_encode($doc));
$x = new DOMDocument();
ok($x->loadXML($svg) === true, 'valid XML');
ok(substr_count($svg, '<line') >= 4 + 3 + 3, 'rect, dims as lines');
ok(str_contains($svg, '<circle') && str_contains($svg, '<path d="M'), 'circle and arc');
ok(!str_contains($svg, '<script') && str_contains($svg, '&lt;script&gt;') && str_contains($svg, '&amp;'), 'text escaped');
ok(!str_contains($svg, '#ff0000'), 'hidden layer skipped');
ok(str_contains($svg, '>100.00<') && str_contains($svg, '>R10.0<') && str_contains($svg, '>60.00<'), 'dimension values');
ok(!preg_match('/\b(on\w+=|href|xlink|<image|<foreignObject)/i', $svg), 'no active content');
$empty = cadProjectSvg('{"not":"a project"}');
ok(str_contains($empty, 'Brak geometrii') && (new DOMDocument())->loadXML($empty), 'empty project message');
ok(str_contains(cadProjectSvg('ąę nie json'), 'Brak geometrii'), 'invalid JSON message');
echo "preview: all OK\n";
