<?php
declare(strict_types=1);
// Bank szkolny, nie jest przesyłany w całości do klienta. Prawidłowa odpowiedź ma indeks 0; kolejność jest losowana na serwerze.
function examBank(): array {return [
 ['2d','basic','Współrzędne punktu na osi X mają postać:', ['(x,0)','(0,y)','(x,x)','(0,1)']],
 ['2d','basic','Które polecenie tworzy okrąg?', ['CIRCLE','LINE','TRIM','OFFSET']],
 ['2d','basic','Co oznacza symbol Ø50?', ['Średnica 50 mm','Promień 50 mm','Pole 50 mm²','Długość łuku 50 mm']],
 ['2d','basic','Jaką długość ma odcinek od (0,0) do (0,40)?', ['40 mm','20 mm','80 mm','0 mm']],
 ['2d','basic','Do czego służy ORTHO?', ['Ogranicza kierunki do poziomu i pionu','Zmienia kolor warstwy','Tworzy okrąg','Zapisuje plik']],
 ['2d','basic','Która linia oznacza krawędź niewidoczną?', ['Kreskowa','Ciągła gruba','Odręczna','Wymiarowa ze strzałkami']],
 ['2d','advanced','Wymiar 40 +0,03 / −0,01 ma tolerancję:', ['0,04 mm','0,02 mm','0,03 mm','40,04 mm']],
 ['2d','advanced','Otwory na okręgu podziałowym Ø100 (6 sztuk) są co:', ['60°','30°','90°','120°']],
 ['2d','advanced','W metodzie pierwszego kąta widok z góry umieszcza się:', ['Pod widokiem z przodu','Nad widokiem z przodu','Zawsze po prawej','Zawsze po lewej']],
 ['2d','advanced','Punkt (10,20) i przyrost @−5,15 dają:', ['(5,35)','(−5,15)','(15,5)','(5,5)']],
 ['2d','advanced','Skala 1:5: odcinek 150 mm ma na arkuszu:', ['30 mm','750 mm','150 mm','5 mm']],
 ['2d','advanced','Przy odsunięciu okręgu o promieniu 20 mm na zewnątrz o 5 mm nowy promień wynosi:', ['25 mm','15 mm','45 mm','10 mm']],
 ['3d','basic','Ile osi ma przestrzeń XYZ?', ['3','2','4','1']],
 ['3d','basic','EXTRUDE tworzy bryłę poprzez:', ['Wyciągnięcie profilu','Obrót kamery','Zmianę koloru','Przycinanie linii']],
 ['3d','basic','OBJ może przechowywać:', ['Siatkę przestrzenną','Wyłącznie obraz rastrowy','Wyłącznie tekst','Tylko napięcia']],
 ['3d','basic','Objętość sześcianu o boku 10 mm wynosi:', ['1000 mm³','100 mm³','30 mm³','600 mm³']],
 ['3d','basic','Widok z góry wzdłuż osi Z pokazuje płaszczyznę:', ['XY','XZ','YZ','TY']],
 ['3d','basic','Bryła uzyskana przez obrót prostokąta wokół jego boku to:', ['Walec','Kula','Stożek','Sześcian']],
 ['3d','advanced','Tuleja Ø80/Ø50 ma grubość ścianki:', ['15 mm','30 mm','65 mm','10 mm']],
 ['3d','advanced','Przy podwojeniu wszystkich wymiarów bryły objętość rośnie:', ['8 razy','2 razy','4 razy','16 razy']],
 ['3d','advanced','Objętość walca r=10 mm, h=20 mm wynosi:', ['2000π mm³','200π mm³','4000π mm³','100π mm³']],
 ['3d','advanced','Zamknięta siatka bez otworów powinna mieć każdą krawędź współdzieloną przez:', ['Dwie ściany','Jedną ścianę','Zawsze trzy ściany','Dowolną liczbę ścian']],
 ['3d','advanced','Pole przekroju tulei o promieniach R i r wynosi:', ['π(R²−r²)','π(R−r)²','2π(R+r)','π(R²+r²)']],
 ['3d','advanced','Większa liczba segmentów obrotu zwykle:', ['Poprawia przybliżenie krzywizny','Zmienia wymiar nominalny','Usuwa otwór','Zamienia model na 2D']],
 ['electrical','basic','Jednostka natężenia prądu to:', ['Amper','Wolt','Om','Wat']],
 ['electrical','basic','Przy U=12 V i R=4 Ω prąd idealny wynosi:', ['3 A','48 A','8 A','0,33 A']],
 ['electrical','basic','Bezpiecznik służy do:', ['Ochrony przed nadmiernym prądem','Zwiększania napięcia','Magazynowania energii','Zmiany polaryzacji']],
 ['electrical','basic','Woltomierz mierzy napięcie między:', ['Dwoma punktami','Jednym punktem bez odniesienia','Dwoma bezpiecznikami wyłącznie','Wyłącznie zaciskami akumulatora']],
 ['electrical','basic','W obwodzie szeregowym natężenie prądu jest:', ['Takie samo w każdej gałęzi szeregowej','Zawsze zerowe','Różne w każdym elemencie','Równe napięciu']],
 ['electrical','basic','Alternator podczas pracy silnika może:', ['Ładować akumulator','Zastępować bezpiecznik','Zwiększać opór masy','Mierzyć długość przewodu']],
 ['electrical','advanced','Dwa rezystory po 6 Ω równolegle mają opór:', ['3 Ω','12 Ω','6 Ω','36 Ω']],
 ['electrical','advanced','Prąd 4 A przy napięciu 12 V oznacza moc:', ['48 W','3 W','16 W','0,33 W']],
 ['electrical','advanced','Spadek napięcia na rezystancji 0,5 Ω przy 4 A wynosi:', ['2 V','8 V','0,125 V','4,5 V']],
 ['electrical','advanced','Wzrost oporu połączenia masowego zwykle powoduje:', ['Spadek napięcia na odbiorniku','Zanik rezystancji odbiornika','Wzrost napięcia źródła','Idealne zwarcie źródła']],
 ['electrical','advanced','Pierwsze prawo Kirchhoffa dotyczy:', ['Bilansu prądów w węźle','Objętości brył','Koloru przewodów','Skali rysunku']],
 ['electrical','advanced','Dwa źródła o różnych napięciach połączone równolegle bezpośrednio mogą:', ['Powodować duże prądy wyrównawcze','Zawsze pracować bezpiecznie','Zawsze dawać sumę napięć','Nie przewodzić prądu']],
 ];}
function examTopics(): array {return ['mixed'=>'Wszystkie moduły','2d'=>'CAD 2D','3d'=>'CAD 3D','electrical'=>'Elektrotechnika'];}
function examTasks(): array {return [''=>'Bez zadania praktycznego','plate'=>'CAD 2D: prostokąt od (0,0) do (100,60) oraz okręgi R5 o środkach (15,30), (85,30).','tube'=>'CAD 3D: jedna tuleja TUBE Ø80/Ø50, długość 120 mm, położenie (0,0,0).','circuit'=>'Elektrotechnika: BATTERY 12 V (B,0), dwa RESISTOR 6 Ω równolegle między B a 0; bez dodatkowych elementów i usterek.'];}
function examPool(string $topic,string $difficulty): array {return array_values(array_filter(examBank(),fn($r)=>($topic==='mixed'||$r[0]===$topic)&&($difficulty==='mixed'||$r[1]===$difficulty)));}
function examDraw(string $topic,string $difficulty,int $n): array {$pool=examPool($topic,$difficulty);if($n<3||count($pool)<$n)throw new DomainException('Za mało pytań dla wybranych ustawień.');shuffle($pool);$out=[];foreach(array_slice($pool,0,$n) as $r){$order=[0,1,2,3];shuffle($order);$out[]=['text'=>function_exists('cadL')?cadL($r[2]):$r[2],'options'=>array_map(fn($i)=>function_exists('cadL')?cadL($r[3][$i]):$r[3][$i],$order),'correct'=>array_search(0,$order,true)];}return $out;}
function examTheory(array $set,array $answers): int {$n=0;foreach($set as $i=>$q){$v=$answers[$i]??null;if((is_string($v)||is_int($v))&&preg_match('/^[0-3]$/D',(string)$v)&&(int)$v===$q['correct'])$n++;}return $n;}
function examPercent(int $correct,int $n,?int $practical): int {return (int)round($practical===null?100*$correct/$n:70*$correct/$n+30*$practical/100);}
