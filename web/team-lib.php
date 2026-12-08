<?php
declare(strict_types=1);
require_once __DIR__.'/cloud-lib.php';
function teamRole(array $actor,int $teacher,bool $inClass,?string $memberRole): ?string {
 if(!(int)($actor['active']??0))return null;
 if($actor['role']==='teacher'&&(int)$actor['id']===$teacher)return 'teacher';
 if($actor['role']==='student'&&$inClass&&in_array($memberRole,['editor','reviewer'],true))return $memberRole;
 return null;
}
function teamAccess(int $id): array {global $u;if(!$u)fail('Zaloguj się.');$t=one('SELECT t.*,c.teacher_id,c.name class_name FROM team_spaces t JOIN classes c ON c.id=t.class_id WHERE t.id=?',[$id]);if(!$t)fail('Brak dostępu do zespołu.');$member=one('SELECT role FROM team_members WHERE team_id=? AND user_id=?',[$id,$u['id']]);$inClass=(bool)one('SELECT 1 FROM members WHERE class_id=? AND student_id=?',[$t['class_id'],$u['id']]);$role=teamRole($u,(int)$t['teacher_id'],$inClass,$member?$member['role']:null);if(!$role)fail('Brak dostępu do zespołu.');$t['access']=$role;return $t;}
function teamRequire(array $t,string ...$roles): void {if(!in_array($t['access'],$roles,true))fail('Brak uprawnień do operacji.');}
function teamProject(array $t,int $id): array {$p=one('SELECT * FROM team_projects WHERE team_id=? AND id=?',[$t['id'],$id]);if(!$p)fail('Brak dostępu do projektu.');return $p;}
function teamVersion(array $p,int $rev): array {$v=one('SELECT * FROM team_versions WHERE project_id=? AND revision=?',[$p['id'],$rev]);if(!$v||!hash_equals($v['checksum'],hash('sha256',$v['payload'])))fail('Brak poprawnej wersji projektu.');return $v;}
function teamFolder(array $t,int $id): ?int {if(!$id)return null;if(!one('SELECT 1 FROM team_folders WHERE team_id=? AND id=?',[$t['id'],$id]))fail('Folder poza zespołem.');return $id;}
function teamStudent(array $t,int $uid): void {if(!one("SELECT 1 FROM members m JOIN users u ON u.id=m.student_id WHERE m.class_id=? AND u.id=? AND u.active=1 AND u.role='student'",[$t['class_id'],$uid]))fail('Uczeń nie należy do klasy lub konto nieaktywne.');}
function teamLog(int $id,string $event,string $detail): void {global $u;q('INSERT INTO team_activity(team_id,actor_id,event,detail) VALUES(?,?,?,?)',[$id,$u['id'],$event,$detail]);}
function teamLimit(string $sql,array $args,int $limit): void {if((int)one($sql,$args)['n']>=$limit)fail('Osiągnięto limit zasobów.');}
function teamRevision(int $actual,int $expected): int {if($actual!==$expected)fail('Konflikt wersji. Pobierz aktualny projekt; lokalny plik nie został zmieniony.');return $actual+1;}
function teamAppend(array $t,array $p,array $data,int $expected): int {global $u;teamRequire($t,'teacher','editor');$n=teamRevision((int)$p['revision'],$expected);[$kind,$raw,$bytes,$hash]=cloudPayload($data);if($kind!==$p['kind'])fail('Niezgodny rodzaj projektu.');teamLimit('SELECT COUNT(*) n FROM team_versions WHERE project_id=?',[$p['id']],30);$used=(int)one('SELECT COALESCE(SUM(v.bytes),0) n FROM team_versions v JOIN team_projects p ON p.id=v.project_id WHERE p.team_id=?',[$t['id']])['n'];if($used+$bytes>50000000)fail('Limit 50 MB na zespół.');q('INSERT INTO team_versions(project_id,revision,author_id,payload,bytes,checksum) VALUES(?,?,?,?,?,?)',[$p['id'],$n,$u['id'],$raw,$bytes,$hash]);q('UPDATE team_projects SET revision=? WHERE id=? AND revision=?',[$n,$p['id'],$expected]);teamLog((int)$t['id'],'version',$p['title'].' · v'.$n);return $n;}
function teamDate(string $v): string {$d=DateTimeImmutable::createFromFormat('!Y-m-d',$v);if(!$d||$d->format('Y-m-d')!==$v)fail('Nieprawidłowa data.');return $v;}
function teamTaskAllowed(string $role,int $actor,int $assignee): bool {return $role==='teacher'||($role==='editor'||$role==='reviewer')&&$actor===$assignee;}
