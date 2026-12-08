<?php
declare(strict_types=1);
const CLOUD_LIMIT=1000000;
const CLOUD_QUOTA=25000000;
function cloudFail(string $m,int $status=400): never {throw new DomainException($m,$status);}
function cloudName(mixed $v): string {if(!is_string($v)||trim($v)===''||strlen($v)>160||!preg_match('//u',$v))cloudFail('Nazwa: 1–160 bajtów.');return trim($v);}
function cloudInt(mixed $v,int $min=1): int {$n=filter_var($v,FILTER_VALIDATE_INT);if($n===false||$n<$min||$n>2147483647)cloudFail('Nieprawidłowy identyfikator lub wersja.');return $n;}
function cloudPayload(array $d): array {
 if(($d['format']??null)==='cad-electrical-1'&&is_array($d['components']??null)&&count($d['components'])<=80&&is_string($d['title']??null))$kind='electrical';
 elseif(($d['format']??null)==='cad-edu-3d'&&($d['version']??null)===1&&is_array($d['objects']??null)&&count($d['objects'])<=40)$kind='3d';
 elseif(in_array($d['version']??null,[1,2,3,4],true)&&is_array($d['entities']??null)&&is_array($d['layers']??null)&&count($d['entities'])<=10000&&count($d['layers'])<=100)$kind='2d';
 else cloudFail('Nieobsługiwany format projektu CAD.');
 $raw=json_encode($d,JSON_THROW_ON_ERROR|JSON_UNESCAPED_UNICODE);$bytes=strlen($raw);if($bytes>CLOUD_LIMIT)cloudFail('Projekt przekracza 1 MB.');return [$kind,$raw,$bytes,hash('sha256',$raw)];
}
function cloudTx(callable $fn): mixed {global $db;$db->exec('BEGIN IMMEDIATE');try{$r=$fn();$db->exec('COMMIT');return $r;}catch(Throwable $e){$db->exec('ROLLBACK');throw $e;}}
function cloudOwner(int $uid,int $id): array {$p=one('SELECT * FROM cloud_projects WHERE id=? AND owner_id=?',[$id,$uid]);if(!$p)cloudFail('Brak dostępu do projektu.',404);return $p;}
function cloudFolder(int $uid,mixed $v): ?int {if($v===null||$v===''||$v===0||$v==='0')return null;$id=cloudInt($v);if(!one('SELECT id FROM cloud_folders WHERE id=? AND owner_id=?',[$id,$uid]))cloudFail('Brak dostępu do folderu.',404);return $id;}
function cloudUsage(int $uid): int {return (int)one('SELECT COALESCE(SUM(v.bytes),0) n FROM cloud_versions v JOIN cloud_projects p ON p.id=v.project_id WHERE p.owner_id=?',[$uid])['n'];}
function cloudTeacher(int $student,int $teacher): bool {return (bool)one("SELECT t.id FROM users t JOIN classes c ON c.teacher_id=t.id JOIN members m ON m.class_id=c.id WHERE t.id=? AND t.active=1 AND t.role='teacher' AND m.student_id=?",[$teacher,$student]);}
function cloudList(int $uid): array {return rows('SELECT p.*,f.name folder FROM cloud_projects p LEFT JOIN cloud_folders f ON f.id=p.folder_id WHERE p.owner_id=? ORDER BY p.updated DESC,p.id DESC',[$uid]);}
function cloudShared(int $uid): array {return rows("SELECT DISTINCT p.id,p.title,p.kind,p.revision,p.updated,u.name owner FROM cloud_shares s JOIN cloud_projects p ON p.id=s.project_id JOIN users u ON u.id=p.owner_id AND u.active=1 JOIN members m ON m.student_id=u.id JOIN classes c ON c.id=m.class_id AND c.teacher_id=s.teacher_id WHERE s.teacher_id=? ORDER BY p.updated DESC",[$uid]);}
function cloudRead(int $uid,int $id,?int $rev=null,bool $share=false): array {
 $p=one('SELECT * FROM cloud_projects WHERE id=?',[$id]);if(!$p)cloudFail('Brak dostępu do projektu.',404);
 if((int)$p['owner_id']!==$uid){if(!$share||$rev!==null||!cloudTeacher((int)$p['owner_id'],$uid)||!one('SELECT 1 FROM cloud_shares s JOIN users u ON u.id=? AND u.active=1 WHERE s.project_id=? AND s.teacher_id=?',[$p['owner_id'],$id,$uid]))cloudFail('Brak dostępu do projektu.',404);}
 $v=one('SELECT * FROM cloud_versions WHERE project_id=? AND revision=?',[$id,$rev??$p['revision']]);if(!$v)cloudFail('Nie znaleziono wersji.',404);if(!hash_equals($v['checksum'],hash('sha256',$v['payload'])))cloudFail('Niezgodna suma kontrolna projektu.',500);return $v;
}
function cloudAppend(int $uid,array $p,array $data,int $expected): array {[$kind,$raw,$bytes,$hash]=cloudPayload($data);if($kind!==$p['kind'])cloudFail('Nie można zmienić rodzaju projektu.');if((int)$p['revision']!==$expected)cloudFail('Projekt ma nowszą wersję. Odśwież listę; nie nadpisano danych.',409);if(cloudUsage($uid)+$bytes>CLOUD_QUOTA)cloudFail('Przekroczono limit 25 MB. Usuń niepotrzebne projekty.',413);if((int)one('SELECT COUNT(*) n FROM cloud_versions WHERE project_id=?',[$p['id']])['n']>=20)cloudFail('Limit 20 wersji. Usuń starszą wersję lub utwórz nowy projekt.',409);$n=$expected+1;q('INSERT INTO cloud_versions(project_id,revision,payload,bytes,checksum) VALUES(?,?,?,?,?)',[$p['id'],$n,$raw,$bytes,$hash]);q('UPDATE cloud_projects SET revision=?,updated=CURRENT_TIMESTAMP WHERE id=?',[$n,$p['id']]);return ['id'=>(int)$p['id'],'revision'=>$n,'checksum'=>$hash];}
function cloudSaveInner(int $uid,array $input,array $data): array {if(isset($input['id'])&&$input['id']!==''){$p=cloudOwner($uid,cloudInt($input['id']));return cloudAppend($uid,$p,$data,cloudInt($input['expected_revision']??null));}[$kind]=cloudPayload($data);if(count(cloudList($uid))>=100)cloudFail('Limit 100 projektów.',413);q('INSERT INTO cloud_projects(owner_id,folder_id,title,kind) VALUES(?,?,?,?)',[$uid,cloudFolder($uid,$input['folder_id']??null),cloudName($input['title']??null),$kind]);global $db;$id=(int)$db->lastInsertId();return cloudAppend($uid,cloudOwner($uid,$id),$data,0);}
function cloudSave(int $uid,array $input,array $data): array {return cloudTx(fn()=>cloudSaveInner($uid,$input,$data));}
function cloudSyncSave(int $uid,array $input): array {
 $rid=$input['request_id']??null;if(!is_string($rid)||!preg_match('/^[a-f0-9-]{36}$/D',$rid))cloudFail('Nieprawidłowy identyfikator zapisu.');
 $fingerprint=hash('sha256',json_encode($input,JSON_THROW_ON_ERROR));
 return cloudTx(function()use($uid,$input,$rid,$fingerprint){
  $r=one('SELECT fingerprint,response FROM cloud_sync_receipts WHERE owner_id=? AND request_id=?',[$uid,$rid]);
  if($r){if(!hash_equals($r['fingerprint'],$fingerprint))cloudFail('Identyfikator zapisu został już wykorzystany.',409);return json_decode($r['response'],true,16,JSON_THROW_ON_ERROR);}
  // Retain receipts indefinitely (small bounded records); never silently replay an expired key.
  if((int)one('SELECT COUNT(*) n FROM cloud_sync_receipts WHERE owner_id=?',[$uid])['n']>=100000)cloudFail('Limit potwierdzeń synchronizacji; skontaktuj się z administratorem.',413);
  $result=cloudSaveInner($uid,$input,$input['project']);q('INSERT INTO cloud_sync_receipts VALUES(?,?,?,?,?)',[$uid,$rid,$fingerprint,json_encode($result,JSON_THROW_ON_ERROR),time()]);return $result;
 });
}
function cloudProgress(int $uid,array $data): array {
 if(count($data)>44)cloudFail('Za dużo wyników.');
 foreach($data as $m=>$v)if(!is_int($m)||$m<1||$m>44||!is_int($v)||$v<0||$v>100)cloudFail('Nieprawidłowy wynik misji.');
 return cloudTx(function()use($uid,$data){foreach($data as $m=>$v)q('INSERT INTO progress(student_id,mission,best) VALUES(?,?,?) ON CONFLICT(student_id,mission) DO UPDATE SET best=MAX(best,excluded.best),updated=CURRENT_TIMESTAMP',[$uid,$m,$v]);return rows('SELECT mission,best FROM progress WHERE student_id=? ORDER BY mission',[$uid]);});
}
function cloudRestore(int $uid,int $id,int $rev,int $expected): array {return cloudTx(function()use($uid,$id,$rev,$expected){$p=cloudOwner($uid,$id);$v=cloudRead($uid,$id,$rev);return cloudAppend($uid,$p,json_decode($v['payload'],true,64,JSON_THROW_ON_ERROR),$expected);});}
function cloudVersions(int $uid,int $id): array {cloudOwner($uid,$id);return rows('SELECT revision,bytes,checksum,created FROM cloud_versions WHERE project_id=? ORDER BY revision DESC',[$id]);}
function cloudDeleteVersion(int $uid,int $id,int $rev): void {cloudTx(function()use($uid,$id,$rev){$p=cloudOwner($uid,$id);if((int)$p['revision']===$rev)cloudFail('Nie można usunąć bieżącej wersji.');q('DELETE FROM cloud_versions WHERE project_id=? AND revision=?',[$id,$rev]);});}
function cloudBackup(int $uid): array {global $db;$db->beginTransaction();try{$projects=cloudList($uid);foreach($projects as &$p){$p['versions']=rows('SELECT revision,payload,bytes,checksum,created FROM cloud_versions WHERE project_id=? ORDER BY revision',[$p['id']]);foreach($p['versions'] as &$v){$v['project']=json_decode($v['payload'],true,64,JSON_THROW_ON_ERROR);unset($v['payload']);}unset($v);}unset($p);$r=['format'=>'cad-cloud-backup-1','created'=>gmdate('c'),'folders'=>rows('SELECT id,name FROM cloud_folders WHERE owner_id=?',[$uid]),'projects'=>$projects];$db->commit();return $r;}catch(Throwable $e){$db->rollBack();throw $e;}}
