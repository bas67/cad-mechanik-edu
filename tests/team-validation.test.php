<?php
declare(strict_types=1);
function fail(string $m):never {throw new DomainException($m);}
require __DIR__.'/../web/team-lib.php';
function check26(bool $v,string $name):void {if(!$v)throw new RuntimeException($name);echo "OK $name\n";}
$teacher=['id'=>1,'role'=>'teacher','active'=>1];$student=['id'=>3,'role'=>'student','active'=>1];
check26(teamRole($teacher,1,false,null)==='teacher','own teacher');
check26(teamRole($teacher,2,true,'editor')===null,'foreign teacher');
check26(teamRole($student,1,true,'editor')==='editor','editor');
check26(teamRole($student,1,true,'reviewer')==='reviewer','reviewer');
check26(teamRole($student,1,false,'editor')===null,'class membership required');
check26(teamRole($student,1,true,null)===null,'team membership required');
check26(teamRole(array_replace($student,['active'=>0]),1,true,'editor')===null,'inactive denied');
check26(teamRole(['id'=>1,'role'=>'admin','active'=>1],1,true,'editor')===null,'admin not automatic reviewer');
check26(teamTaskAllowed('teacher',1,3)&&teamTaskAllowed('reviewer',3,3)&&!teamTaskAllowed('editor',4,3),'task role');
check26(teamRevision(4,4)===5,'next revision');
try{teamRevision(4,3);throw new RuntimeException('missed conflict');}catch(DomainException){check26(true,'stale revision rejected');}
try{teamRequire(['access'=>'reviewer'],'teacher','editor');throw new RuntimeException('missed role');}catch(DomainException){check26(true,'reviewer cannot edit');}
check26(teamDate('2026-12-07')==='2026-12-07','valid due date');
try{teamDate('2026-02-30');throw new RuntimeException('missed date');}catch(DomainException){check26(true,'invalid due date');}
