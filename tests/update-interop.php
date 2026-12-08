<?php
declare(strict_types=1);
require __DIR__.'/../web/update-lib.php';
$d=$argv[1];$key=file_get_contents($d.'/key.pem');$e=upRead($d.'/manifest.json');$p=upVerify($e,$key);if($p['version']!=='2.4.0')throw new Exception('version');upPublish($e,$key,$d,$d);if(!is_file($d.'/stable-win32-x64.json'))throw new Exception('publish');try{upPublish($e,$key,$d,$d);throw new Exception('accepted duplicate');}catch(DomainException){}$bad=$e;$bad['signature']=base64_encode('invalid');try{upVerify($bad,$key);throw new Exception('accepted bad signature');}catch(DomainException){}file_put_contents($d.'/'.$p['file'],'changed');try{upPublish($e,$key,$d,$d);throw new Exception('accepted corrupted file');}catch(DomainException){}echo "OK\n";
