<?php
declare(strict_types=1);
// CAD Mechanik EDU 2.10.0 — account helpers for the school portal: login throttling, account deletion,
// bulk student import and one-time passwords. Included by edu.php; outputs nothing on its own.

const CAD_LOGIN_MAX_PER_LOGIN = 8;    // failed attempts per login within the window
const CAD_LOGIN_MAX_PER_NET = 300;    // failed attempts per IP address (whole school lab) within the window
const CAD_REGISTER_MAX_PER_NET = 60;  // failed registrations per IP address within the window
const CAD_THROTTLE_WINDOW = 900;      // 15 minutes
const CAD_IMPORT_MAX = 60;

function cadThrottleKey(string $kind, string $value): string {return $kind . ':' . hash('sha256', $value);}

/** Throws when a key exceeded its limit; otherwise counts one attempt for every key. */
function cadThrottleHit(array $limits): void {
  $now = time();
  q('DELETE FROM login_attempts WHERE since<?', [$now - CAD_THROTTLE_WINDOW]);
  foreach ($limits as [$key, $max, $message]) {
    $r = one('SELECT attempts FROM login_attempts WHERE ip=?', [$key]);
    if ($r && (int)$r['attempts'] >= $max) fail($message);
  }
  foreach ($limits as [$key]) q('INSERT INTO login_attempts(ip,attempts,since) VALUES(?,1,?) ON CONFLICT(ip) DO UPDATE SET attempts=attempts+1', [$key, $now]);
}

/** Successful attempt: forget the per-login counter and take the attempt back from the network counter. */
function cadThrottleSuccess(?string $loginKey, string $netKey): void {
  if ($loginKey !== null) q('DELETE FROM login_attempts WHERE ip=?', [$loginKey]);
  q('UPDATE login_attempts SET attempts=MAX(attempts-1,0) WHERE ip=?', [$netKey]);
}

function cadNetKey(string $kind): string {return cadThrottleKey($kind, (string)($_SERVER['REMOTE_ADDR'] ?? 'unknown'));}

/** Readable one-time password, e.g. "k7qm-3prt-x9ha" (14 bytes, no 0/O/1/l). */
function cadOneTimePassword(): string {
  $a = 'abcdefghjkmnpqrstuvwxyz23456789';
  $s = '';
  for ($i = 0; $i < 12; $i++) $s .= $a[random_int(0, strlen($a) - 1)] . (($i === 3 || $i === 7) ? '-' : '');
  return $s;
}

function cadAscii(string $s): string {
  $s = strtr(mb_strtolower(trim($s), 'UTF-8'), ['ą' => 'a', 'ć' => 'c', 'ę' => 'e', 'ł' => 'l', 'ń' => 'n', 'ó' => 'o', 'ś' => 's', 'ź' => 'z', 'ż' => 'z',
    'ä' => 'a', 'ö' => 'o', 'ü' => 'u', 'ß' => 'ss', 'á' => 'a', 'é' => 'e', 'í' => 'i', 'ú' => 'u', 'č' => 'c', 'š' => 's', 'ž' => 'z', 'ř' => 'r', 'ý' => 'y']);
  if (function_exists('iconv')) {$t = @iconv('UTF-8', 'ASCII//TRANSLIT//IGNORE', $s); if (is_string($t)) $s = $t;}
  return $s;
}

/** Login proposal from a full name: "Jan Kowalski" -> "jan.kowalski", unique in the database. */
function cadLoginFromName(string $name, array &$taken): string {
  $base = trim(preg_replace('/[^a-z0-9]+/', '.', cadAscii($name)), '.');
  $base = substr($base === '' ? 'uczen' : $base, 0, 34);
  if (strlen($base) < 3) $base = str_pad($base, 3, '0');
  for ($i = 1; $i < 1000; $i++) {
    $login = $i === 1 ? $base : $base . $i;
    if (!isset($taken[$login]) && !one('SELECT id FROM users WHERE login=?', [$login])) {$taken[$login] = true; return $login;}
  }
  fail('Nie udało się utworzyć unikalnego loginu.');
}

/** Parses pasted lines: "Jan Kowalski" or "Jan Kowalski;jan.k" (separators ; , tab). */
function cadParseStudentList(string $text): array {
  $out = [];
  foreach (preg_split('/\R/u', $text) as $n => $line) {
    $line = trim($line);
    if ($line === '' || str_starts_with($line, '#')) continue;
    $parts = array_map('trim', preg_split('/[;\t,]/u', $line));
    $name = preg_replace('/\s+/u', ' ', $parts[0]);
    $login = strtolower($parts[1] ?? '');
    if ($name === '' || mb_strlen($name) > 100 || !preg_match('//u', $name)) fail('Wiersz ' . ($n + 1) . ': nieprawidłowe imię i nazwisko.');
    if ($login !== '' && !preg_match('/^[a-z0-9._-]{3,40}$/D', $login)) fail('Wiersz ' . ($n + 1) . ': login 3–40 znaków a-z, 0-9, . _ -');
    $out[] = ['name' => $name, 'login' => $login];
  }
  if (!$out) fail('Lista uczniów jest pusta.');
  if (count($out) > CAD_IMPORT_MAX) fail('Najwyżej ' . CAD_IMPORT_MAX . ' uczniów naraz.');
  return $out;
}

/** Creates student accounts in a class. Returns rows with one-time passwords (never stored in plain text). */
function cadImportStudents(PDO $db, int $classId, array $list): array {
  $taken = []; $rows = [];
  foreach ($list as $s) if ($s['login'] !== '') {
    if (isset($taken[$s['login']]) || one('SELECT id FROM users WHERE login=?', [$s['login']])) fail('Login jest już zajęty: ' . $s['login']);
    $taken[$s['login']] = true;
  }
  $db->beginTransaction();
  try {
    foreach ($list as $s) {
      $login = $s['login'] !== '' ? $s['login'] : cadLoginFromName($s['name'], $taken);
      $pass = cadOneTimePassword();
      q('INSERT INTO users(login,name,password,role) VALUES(?,?,?,?)', [$login, $s['name'], password_hash($pass, PASSWORD_DEFAULT), 'student']);
      q('INSERT INTO members VALUES(?,?)', [$classId, (int)$db->lastInsertId()]);
      $rows[] = ['name' => $s['name'], 'login' => $login, 'password' => $pass];
    }
    $db->commit();
  } catch (Throwable $e) {$db->rollBack(); throw $e;}
  return $rows;
}

/**
 * Removes a teacher or student account with its data (GDPR erasure).
 * A student who authored versions in team projects is anonymised instead, so the team history stays consistent.
 * Returns 'deleted' or 'anonymised'.
 */
function cadDeleteUser(PDO $db, int $id): string {
  $a = one('SELECT id,role FROM users WHERE id=?', [$id]);
  if (!$a) fail('Konto nie istnieje.');
  if ($a['role'] === 'admin') fail('Konta administratora nie można usunąć.');
  if ($a['role'] === 'teacher' && one('SELECT id FROM classes WHERE teacher_id=? LIMIT 1', [$id])) fail('Nauczyciel prowadzi klasy – nie można usunąć konta. Zablokuj je albo najpierw przenieś klasy.');
  $db->beginTransaction();
  try {
    q('DELETE FROM cloud_tokens WHERE owner_id=?', [$id]);
    q('DELETE FROM cloud_sync_receipts WHERE owner_id=?', [$id]);
    q('DELETE FROM cloud_shares WHERE teacher_id=?', [$id]);
    q('DELETE FROM cloud_projects WHERE owner_id=?', [$id]);
    q('DELETE FROM cloud_folders WHERE owner_id=?', [$id]);
    q('DELETE FROM submissions WHERE student_id=?', [$id]);
    q('DELETE FROM progress WHERE student_id=?', [$id]);
    q('DELETE FROM members WHERE student_id=?', [$id]);
    q('DELETE FROM exam_certificates WHERE attempt_id IN (SELECT id FROM exam_attempts WHERE student_id=?)', [$id]);
    q('DELETE FROM exam_attempts WHERE student_id=?', [$id]);
    q('DELETE FROM team_tasks WHERE assignee_id=?', [$id]);
    q('DELETE FROM team_comments WHERE author_id=?', [$id]);
    q('DELETE FROM team_activity WHERE actor_id=?', [$id]);
    q('DELETE FROM team_reviews WHERE teacher_id=?', [$id]);
    q('DELETE FROM team_members WHERE user_id=?', [$id]);
    if (one('SELECT 1 FROM team_versions WHERE author_id=? LIMIT 1', [$id])) {
      q("UPDATE users SET login='usuniete-'||id,name='Konto usunięte',password=?,active=0 WHERE id=?", [password_hash(bin2hex(random_bytes(32)), PASSWORD_DEFAULT), $id]);
      $result = 'anonymised';
    } else {
      q('DELETE FROM users WHERE id=?', [$id]);
      $result = 'deleted';
    }
    $db->commit();
  } catch (Throwable $e) {$db->rollBack(); throw $e;}
  return $result;
}

/** One-time printable page with logins and passwords (kept in the session only until displayed). */
function cadCredentialsPage(array $c): string {
  $base = 'https://' . ($_SERVER['HTTP_HOST'] ?? 'cad.komputerowka.pl') . rtrim(dirname($_SERVER['SCRIPT_NAME'] ?? '/edu.php'), '/\\') . '/';
  $cards = '';
  foreach ($c['rows'] as $r) $cards .= '<div class="card"><strong>' . h($r['name']) . '</strong><dl><dt>' . h(cadL('Adres')) . '</dt><dd>' . h($base . 'edu.php') . '</dd><dt>' . h(cadL('Login')) .
    '</dt><dd><code>' . h($r['login']) . '</code></dd><dt>' . h(cadL('Hasło')) . '</dt><dd><code>' . h($r['password']) . '</code></dd><dt>' . h(cadL('Klasa')) . '</dt><dd>' . h($c['class']) . '</dd></dl><p>' .
    h(cadL('Po pierwszym logowaniu zmień hasło: Zmień hasło w portalu.')) . '</p></div>';
  return '<!doctype html><html lang="' . cadLang() . '"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>' . h(cadL('Kartki z danymi logowania')) .
    '</title><link rel="stylesheet" href="edu.css"></head><body class="credentials"><main><section class="noprint"><h1>' . h(cadL('Kartki z danymi logowania')) . ' · ' . h($c['class']) . '</h1><p class="notice warn">' .
    h(cadL('Hasła są widoczne tylko teraz. Wydrukuj tę stronę (Ctrl+P) albo zapisz ją jako PDF, zanim ją zamkniesz.')) . '</p><p><a href="edu.php">' . h(cadL('Wróć do portalu')) . '</a></p></section><div class="cards">' . $cards .
    '</div></main></body></html>';
}
