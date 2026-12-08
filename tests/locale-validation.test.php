<?php
declare(strict_types=1);
require __DIR__.'/../web/locale-server.php';require __DIR__.'/../web/exam-bank.php';
function check25($v,$msg){if(!$v)throw new RuntimeException($msg);echo "OK $msg\n";}
$_COOKIE['cad_lang']='xx';check25(cadLang()==='pl','invalid locale falls back');
foreach(['en','de'] as $lang){$_COOKIE['cad_lang']=$lang;check25(cadL('Nowy')===($lang==='en'?'New':'Neu'),$lang.' translation');check25(cadL('user supplied unknown')==='user supplied unknown',$lang.' fallback');$set=examDraw('mixed','mixed',36);check25(count($set)===36,$lang.' complete bank');$answers=array_map(fn($q)=>$q['correct'],$set);check25(examTheory($set,$answers)===36,$lang.' scoring unchanged');foreach(examBank() as $row){if(cadL($row[2])===$row[2])throw new RuntimeException('missing question translation');}check25(true,$lang.' all question translations');}
