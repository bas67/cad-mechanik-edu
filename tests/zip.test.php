<?php
declare(strict_types=1);
// 2.12 portal: archiwum ZIP z pracami (bez ZipArchive).
require __DIR__ . '/../web/accounts-lib.php';
require __DIR__ . '/../web/zip-lib.php';
function ok(bool $v, string $name): void {if (!$v) throw new RuntimeException($name); echo "OK $name\n";}

$files = ['lista.csv' => "\xEF\xBB\xBFPlik;Uczeń\n", 'prace/zaneta-lacka_zaneta.lacka.json' => str_repeat('{"version":4}', 500), 'pusty.txt' => ''];
$zip = cadZipBuild($files, mktime(12, 30, 10, 12, 8, 2026));
$tmp = tempnam(sys_get_temp_dir(), 'z');
file_put_contents($tmp, $zip);
ok(str_starts_with($zip, "PK\x03\x04") && str_contains($zip, "PK\x05\x06"), 'zip signatures');
if (class_exists('ZipArchive')) {
  $z = new ZipArchive();
  ok($z->open($tmp) === true && $z->numFiles === 3, 'ZipArchive reads it');
  foreach ($files as $n => $b) ok($z->getFromName($n) === $b, "content $n");
  $z->close();
}
exec('unzip -tq ' . escapeshellarg($tmp) . ' 2>&1', $out, $rc);
ok($rc === 0, 'unzip -t: ' . implode(' ', $out));
unlink($tmp);
ok(cadZipSafeName('Żaneta Łącka') === 'zaneta-lacka', 'safe name');
ok(cadZipSafeName('   ', 'x') === 'x', 'fallback name');
foreach (['../x', '/abs', 'a\\b', 'zła.txt', ''] as $bad) {
  $thrown = false;
  try { cadZipBuild([$bad => 'x']); } catch (InvalidArgumentException) { $thrown = true; }
  ok($thrown, 'rejects ' . json_encode($bad));
}
echo "zip: all OK\n";
