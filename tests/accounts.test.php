<?php
declare(strict_types=1);
// 2.10.0 account helpers: login throttling, deletion, bulk import (in-memory SQLite with the real schema).
function fail(string $m): never {throw new DomainException($m);}
$db = new PDO('sqlite::memory:', null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION, PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC]);
$db->exec('PRAGMA foreign_keys=ON');
$db->exec(file_get_contents(__DIR__ . '/../web/edu-schema.sql'));
function q(string $s, array $a = []): PDOStatement {global $db; $st = $db->prepare($s); $st->execute($a); return $st;}
function one(string $s, array $a = []): array|false {return q($s, $a)->fetch();}
function h(mixed $v): string {return htmlspecialchars((string)$v, ENT_QUOTES, 'UTF-8');}
function cadL(string $s): string {return $s;}
function cadLang(): string {return 'pl';}
require __DIR__ . '/../web/accounts-lib.php';
function ok(bool $v, string $name): void {if (!$v) throw new RuntimeException($name); echo "OK $name\n";}
function throws(callable $f, string $re, string $name): void {try {$f();} catch (DomainException $e) {ok((bool)preg_match($re, $e->getMessage()), $name); return;} throw new RuntimeException($name . ' (no exception)');}

$p = cadOneTimePassword();
ok((bool)preg_match('/^[a-hj-km-np-z2-9]{4}-[a-hj-km-np-z2-9]{4}-[a-hj-km-np-z2-9]{4}$/', $p) && strlen($p) >= 12, 'one-time password format');
ok(cadOneTimePassword() !== cadOneTimePassword(), 'one-time passwords differ');
$list = cadParseStudentList("Jan  Kowalski\n# komentarz\n\nŻaneta Łącka;zaneta.l\r\nAnna Nowak\t anna.n");
ok(count($list) === 3 && $list[0]['name'] === 'Jan Kowalski' && $list[1]['login'] === 'zaneta.l' && $list[2]['login'] === 'anna.n', 'parse list');
throws(fn() => cadParseStudentList(''), '/pusta/', 'empty list');
throws(fn() => cadParseStudentList("Jan;X!"), '/login/', 'bad login');
throws(fn() => cadParseStudentList(str_repeat("Jan K\n", 61)), '/60/', 'import limit');

q("INSERT INTO users(login,name,password,role) VALUES('t','T','x','teacher'),('jan.kowalski','J','x','student')");
q("INSERT INTO classes(name,code,teacher_id) VALUES('3TM','ABC',1)");
$rows = cadImportStudents($db, 1, cadParseStudentList("Jan Kowalski\nŻaneta Łącka-Źróbek\nJan Kowalski\nOla;ola.x"));
ok(array_column($rows, 'login') === ['jan.kowalski2', 'zaneta.lacka.zrobek', 'jan.kowalski3', 'ola.x'], 'generated unique logins');
ok(password_verify($rows[0]['password'], one('SELECT password FROM users WHERE login=?', ['jan.kowalski2'])['password']), 'password hashed');
ok((int)one('SELECT COUNT(*) n FROM members WHERE class_id=1')['n'] === 4, 'members added');
throws(fn() => cadImportStudents($db, 1, cadParseStudentList("Ola;ola.x")), '/zajęty/', 'taken login rejected');
ok((int)one("SELECT COUNT(*) n FROM users WHERE role='student'")['n'] === 5, 'failed import adds nothing');

$_SERVER['REMOTE_ADDR'] = '10.0.0.1';
$kl = cadThrottleKey('l', 'ola.x'); $kn = cadNetKey('n');
for ($i = 0; $i < CAD_LOGIN_MAX_PER_LOGIN; $i++) cadThrottleHit([[$kl, CAD_LOGIN_MAX_PER_LOGIN, 'login'], [$kn, CAD_LOGIN_MAX_PER_NET, 'net']]);
throws(fn() => cadThrottleHit([[$kl, CAD_LOGIN_MAX_PER_LOGIN, 'login'], [$kn, CAD_LOGIN_MAX_PER_NET, 'net']]), '/^login$/', 'login locked after limit');
$k2 = cadThrottleKey('l', 'jan.kowalski2');
cadThrottleHit([[$k2, CAD_LOGIN_MAX_PER_LOGIN, 'login'], [$kn, CAD_LOGIN_MAX_PER_NET, 'net']]);
ok(true, 'other login from the same network still allowed');
cadThrottleSuccess($k2, $kn);
ok(!one('SELECT 1 FROM login_attempts WHERE ip=?', [$k2]) && (int)one('SELECT attempts FROM login_attempts WHERE ip=?', [$kn])['attempts'] === CAD_LOGIN_MAX_PER_LOGIN, 'success clears login counter');

$sid = (int)one("SELECT id FROM users WHERE login='jan.kowalski2'")['id'];
q('INSERT INTO progress(student_id,mission,best) VALUES(?,1,100)', [$sid]);
q("INSERT INTO cloud_tokens(owner_id,label,digest,auth,expires) VALUES(?,'x','d1','a',9999999999)", [$sid]);
ok(cadDeleteUser($db, $sid) === 'deleted' && !one('SELECT id FROM users WHERE id=?', [$sid]) && !one('SELECT 1 FROM cloud_tokens WHERE owner_id=?', [$sid]), 'student deleted with data');
throws(fn() => cadDeleteUser($db, 1), '/klasy/', 'teacher with classes kept');
q("INSERT INTO users(login,name,password,role) VALUES('admin','A','x','admin')");
throws(fn() => cadDeleteUser($db, (int)one("SELECT id FROM users WHERE role='admin'")['id']), '/administratora/', 'admin kept');
$ola = (int)one("SELECT id FROM users WHERE login='ola.x'")['id'];
q("INSERT INTO team_spaces(class_id,name) VALUES(1,'T')");
q("INSERT INTO team_projects(team_id,title,kind,revision) VALUES(1,'P','2d',1)");
q("INSERT INTO team_versions(project_id,revision,author_id,payload,bytes,checksum) VALUES(1,1,?,'{}',2,'c')", [$ola]);
ok(cadDeleteUser($db, $ola) === 'anonymised' && one('SELECT name,active FROM users WHERE id=?', [$ola]) === ['name' => 'Konto usunięte', 'active' => 0], 'team author anonymised');
ok(str_contains(cadCredentialsPage(['class' => '3TM', 'rows' => [['name' => 'A<b>', 'login' => 'a', 'password' => 'p']]]), 'A&lt;b&gt;'), 'credentials page escaped');
