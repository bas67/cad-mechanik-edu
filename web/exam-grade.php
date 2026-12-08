<?php
declare(strict_types=1);
function exNear(mixed $v,float $target): bool {return (is_int($v)||is_float($v))&&is_finite((float)$v)&&abs($v-$target)<=0.01;}
function exPoint(mixed $p,float $x,float $y): bool {return is_array($p)&&exNear($p['x']??null,$x)&&exNear($p['y']??null,$y);}
function exVector(mixed $p,array $v): bool {if(!is_array($p)||!array_is_list($p)||count($p)!==count($v))return false;foreach($v as $i=>$x)if(!exNear($p[$i],$x))return false;return true;}
function examPractical(string $task,array $p): int {
 if($task==='plate'){
  if(!in_array($p['version']??0,[1,2,3,4],true)||!is_array($p['entities']??null)||count($p['entities'])>10000||!is_array($p['layers']??null)||count($p['layers'])>100)return 0;
  $rect=false;$holes=[false,false];$edges=[false,false,false,false];$corners=[[0,0],[100,0],[100,60],[0,60]];
  foreach($p['entities'] as $e){if(!is_array($e))continue;$a=$e['a']??null;$b=$e['b']??null;$type=$e['type']??'';if($type==='rect'&&((exPoint($a,0,0)&&exPoint($b,100,60))||(exPoint($b,0,0)&&exPoint($a,100,60))||(exPoint($a,0,60)&&exPoint($b,100,0))||(exPoint($b,0,60)&&exPoint($a,100,0))))$rect=true;
   if($type==='line')foreach($corners as $i=>$c){$d=$corners[($i+1)%4];if((exPoint($a,...$c)&&exPoint($b,...$d))||(exPoint($b,...$c)&&exPoint($a,...$d)))$edges[$i]=true;}
   if($type==='circle'&&exNear($e['r']??null,5)){foreach([15,85] as $i=>$x)if(exPoint($e['c']??null,$x,30))$holes[$i]=true;}
  }return ($rect||!in_array(false,$edges,true)?40:0)+30*(int)$holes[0]+30*(int)$holes[1];
 }
 if($task==='tube'){if(($p['format']??'')!=='cad-edu-3d'||($p['version']??0)!==1||!is_array($p['objects']??null)||count($p['objects'])!==1)return 0;$o=$p['objects'][0]??null;if(!is_array($o)||($o['type']??'')!=='TUBE')return 0;$v=$o['params']??null;if(!is_array($v)||!array_is_list($v)||count($v)!==3)return 0;return 30*(int)exNear($v[0],80)+30*(int)exNear($v[1],50)+30*(int)exNear($v[2],120)+10*(int)exVector($o['origin']??null,[0,0,0]);}
 if($task==='circuit'){if(($p['format']??'')!=='cad-electrical-1'||!is_array($p['components']??null)||count($p['components'])!==3)return 0;$battery=0;$res=0;$ids=[];foreach($p['components'] as $c){if(!is_array($c)||!is_string($c['id']??null)||$c['id']===''||isset($ids[$c['id']])||($c['fault']??'')!=='OK'||($c['closed']??false)!==true)return 0;$ids[$c['id']]=true;$a=$c['a']??null;$b=$c['b']??null;if(($c['type']??'')==='BATTERY'&&$a==='B'&&$b==='0'&&exNear($c['value']??null,12))$battery++;if(($c['type']??'')==='RESISTOR'&&(($a==='B'&&$b==='0')||($a==='0'&&$b==='B'))&&exNear($c['value']??null,6))$res++;}return ($battery===1?40:0)+($res===2?60:($res===1?30:0));}
 return 0;
}
