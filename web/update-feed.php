<?php
declare(strict_types=1);
require __DIR__.'/update-lib.php';
header('Cache-Control: no-store');header('Content-Type: application/json; charset=utf-8');header('X-Content-Type-Options: nosniff');
if(($_SERVER['REQUEST_METHOD']??'')!=='GET'){http_response_code(405);header('Allow: GET');exit('{}');}
if(empty($_SERVER['HTTPS'])||$_SERVER['HTTPS']==='off'){http_response_code(403);exit('{}');}
try{$channel=$_GET['channel']??null;$target=$_GET['target']??null;$file=upPath(upDir(),$channel,$target);if(!is_file($file)){http_response_code(404);exit('{}');}$e=upRead($file);$p=upVerify($e,upKey());if($p['channel']!==$channel||$p['target']!==$target)upFail('Nieprawidłowy manifest.');echo json_encode($e,JSON_THROW_ON_ERROR);}catch(Throwable $e){error_log('CAD update feed: '.$e->getMessage());http_response_code(503);echo '{}';}
