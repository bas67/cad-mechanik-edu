<?php
declare(strict_types=1);
// CAD Mechanik EDU 2.12 — minimalny zapis archiwum ZIP bez rozszerzenia ZipArchive
// (na części hostingów go brakuje). Deflate przez zlib, a gdy go nie ma – zapis bez kompresji.

/** @param array<string,string> $files nazwa => zawartość (nazwy ASCII, z ukośnikami) */
function cadZipBuild(array $files, ?int $time = null): string {
  $t = getdate($time ?? time());
  $dosTime = ($t['hours'] << 11) | ($t['minutes'] << 5) | intdiv($t['seconds'], 2);
  $dosDate = ((max(1980, $t['year']) - 1980) << 9) | ($t['mon'] << 5) | $t['mday'];
  $data = ''; $central = ''; $n = 0;
  foreach ($files as $name => $body) {
    $name = (string)$name;
    if ($name === '' || strlen($name) > 200 || !preg_match('#^[A-Za-z0-9._ -]+(/[A-Za-z0-9._ -]+)*$#', $name) || str_contains($name, '..')) throw new InvalidArgumentException('Niepoprawna nazwa pliku w archiwum.');
    $crc = crc32($body); $size = strlen($body);
    $packed = function_exists('gzdeflate') ? gzdeflate($body, 6) : false;
    $method = is_string($packed) && strlen($packed) < $size ? 8 : 0;
    $stored = $method === 8 ? $packed : $body;
    $local = pack('VvvvvvVVVvv', 0x04034b50, 20, 0, $method, $dosTime, $dosDate, $crc, strlen($stored), $size, strlen($name), 0);
    $offset = strlen($data);
    $data .= $local . $name . $stored;
    $central .= pack('VvvvvvvVVVvvvvvVV', 0x02014b50, 20, 20, 0, $method, $dosTime, $dosDate, $crc, strlen($stored), $size, strlen($name), 0, 0, 0, 0, 0, $offset) . $name;
    if (++$n > 65000 || strlen($data) > 0xF0000000) throw new LengthException('Archiwum jest za duże.');
  }
  return $data . $central . pack('VvvvvVVv', 0x06054b50, 0, 0, $n, $n, strlen($central), strlen($data), 0);
}

/** Bezpieczna nazwa pliku z imienia i nazwiska ucznia (ASCII). */
function cadZipSafeName(string $s, string $fallback = 'plik'): string {
  $a = function_exists('cadAscii') ? cadAscii($s) : strtolower($s);
  $a = trim(preg_replace('/[^a-z0-9]+/', '-', $a), '-');
  return substr($a === '' ? $fallback : $a, 0, 60);
}
