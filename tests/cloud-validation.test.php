<?php
declare(strict_types=1);
require __DIR__.'/../web/cloud-lib.php';
$n=0;
function check(bool $ok):void{global $n;if(!$ok)throw new RuntimeException('Test failed');$n++;}
function reject(callable $fn):void{try{$fn();}catch(DomainException $e){check(true);return;}throw new RuntimeException('Expected rejection');}
foreach(['2d'=>['version'=>3,'entities'=>[],'layers'=>[]],'3d'=>['format'=>'cad-edu-3d','version'=>1,'objects'=>[]],'electrical'=>['format'=>'cad-electrical-1','title'=>'Test','components'=>[]]] as $kind=>$d){[$k,$raw,$bytes,$hash]=cloudPayload($d);check($k===$kind&&$bytes===strlen($raw)&&$hash===hash('sha256',$raw));}
reject(fn()=>cloudPayload(['format'=>'wrong']));reject(fn()=>cloudPayload(['version'=>3,'entities'=>array_fill(0,10001,[]),'layers'=>[]]));reject(fn()=>cloudPayload(['version'=>3,'entities'=>[],'layers'=>[],'x'=>str_repeat('x',1000001)]));reject(fn()=>cloudName(' '));reject(fn()=>cloudInt('1.5'));check(cloudName(' Tuleja ')==='Tuleja');check(cloudInt('12')===12);
echo "$n PHP validation checks passed\n";
