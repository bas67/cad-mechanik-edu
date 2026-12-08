# CAD Mechanik EDU 2.4.0 — Examination & Certification Center

Aktualizacja pełnego projektu 2.3.0. Zachowuje CAD 2D i 3D, elektrotechnikę, 44 misje, DXF, portal szkolny, CAD Cloud, synchronizację i podpisane aktualizacje Electron. Dokumentacja poprzednich funkcji: README-HISTORY-2.3.md, README-HISTORY-2.2.md oraz web/INSTRUKCJA-*.md.

## Instalacja / aktualizacja

1. Zatrzymaj zapisy, wykonaj spójną kopię bazy SQLite, katalogu prywatnego, plików serwera i lokalnych projektów. Nie kasuj katalogu `releases/` ani przypiętego klucza publicznego. Wgraj zawartość `web/` (lub rozpakowany ZIP Web) do istniejącej instalacji. Zachowaj konfigurację `CAD_EDU_DATA_DIR`, HTTPS i PHP 8.2+ z PDO SQLite. `upload_max_filesize` min. 1 MB, `post_max_size` powyżej limitu z zapasem. Nie wystawiaj źródeł PHP jako tekstu; statyczny serwer developerski Node nie udostępnia PHP.
2. Otwórz `edu.php` i zaloguj się. Migracja tworzy dodatkowe tabele `exam_definitions`, `exam_attempts`, `exam_certificates`; nie usuwa starych danych. Portal egzaminacyjny: `exams.php`. Weryfikacja: `certificate.php`. Ustaw na hostingu czas przechowywania sesji PHP co najmniej 7800 sekund (aplikacja ustawia ten limit, ale hosting może go nadpisać lub usuwać sesje wcześniej). Limit bezczynności portalu podniesiono do 130 minut w związku z egzaminami dwugodzinnymi. Na współdzielonych komputerach wyloguj się po zajęciach.
3. Desktop: w katalogu z package.json `npm.cmd install`, `npm.cmd start`. Budowa Windows: `npm.cmd run dist:win` albo `npm.cmd run dist:portable`; Linux/macOS jak w 2.3. Zachowano appId i klucze lokalnego zapisu. Pakiet nie zawiera gotowego EXE. Jeżeli skonfigurowano podpisy aktualizacji, przed kompilacją wstaw **ten sam** zaufany klucz publiczny do desktop/update-public.pem (nie generuj nowego bez planu migracji). Szczegóły w README-HISTORY-2.3.md.
4. PWA: nowa wersja cache 2.4.0; zamknij wszystkie karty i ponownie uruchom. Nie kasuj pamięci strony bez kopii danych.

## Nauczyciel

W `edu.php` utwórz klasę, dodaj uczniów (jak w 2.0), wybierz Egzaminy i certyfikaty. Utwórz egzamin dla własnej klasy. Nazwa, kategoria (2D/3D/elektryka/mieszana), poziom (podstawowy/zaawansowany/mieszany), 3–12 pytań zależnie od puli, czas 1–120 minut, próg 1–100%, opcjonalne zadanie praktyczne. Bank szkolny: 36 pytań, po 6 dla każdej kombinacji kategorii i poziomu; kolejność pytań i odpowiedzi jest losowana dla każdego podejścia. Egzamin jest od razu aktywny; można zamknąć nowe podejścia, lecz nie zatrzymuje to już rozpoczętych. Jedno podejście na egzamin/ucznia; w celu powtórki utwórz nowy egzamin. Nauczyciel ma historię wyników, pobranie prac JSON i raport CSV własnej klasy. Nie ma jeszcze GUI do edycji banku pytań; bank w exam-bank.php można zmieniać przed publikacją (rozpoczęte podejścia zawierają migawkę pytań i klucza).

## Uczeń

Rozpocznij egzamin z listy własnych klas, otwórz podejście, wypełnij pytania. Termin jest zapisany na serwerze i nie przedłuża go odświeżenie. W przypadku praktyki otwórz CAD w drugiej karcie, wykonaj rysunek, zapisz JSON i załącz do formularza. Oddaj przed końcem czasu. Nieodpowiedziane pytania i brak pracy praktycznej = 0 punktów za odpowiednią część; po terminie podejście wygasa bez wyniku. Odpowiedzi nie są zapisywane podczas pisania — odświeżenie formularza je usuwa. Przy utracie połączenia egzamin szkolny nie przechodzi automatycznie w tryb offline. Jedno podejście jest nieodwracalne po oddaniu.

## Punktacja i zadania

- Teoria: liczba prawidłowych odpowiedzi / liczba pytań × 100%.
- Teoria z praktyką: 70% wyniku teoretycznego + 30% wyniku praktycznego, zaokrąglenie do procentu całkowitego.
- Płytka 2D: kontur 100 × 60 (40 pkt), każdy z dwóch otworów R5 (30 pkt), tolerancja współrzędnych 0,01 mm. Kontur może być prostokątem lub czterema pełnymi odcinkami. Dodatkowe elementy nie obniżają wyniku.
- Tuleja 3D: jedna bryła TUBE, średnice 80/50 i długość 120 (po 30 pkt), położenie XYZ 0,0,0 (10 pkt).
- Obwód: dokładnie trzy elementy, sprawne i zamknięte, źródło BATTERY 12 V B–0 (40 pkt) oraz dwa RESISTOR 6 Ω równolegle B–0 (po 30 pkt); unikalne identyfikatory. Sprawdzana struktura obwodu, nie symulacja przebiegów.
- Ocena szkolna liczona w PHP na podstawie przesłanego JSON, nie deklaracji punktów klienta. Sprawdzanie kryteriów nie jest pełną walidacją geometrii ani zabezpieczeniem przed wykorzystaniem gotowego pliku. Nauczyciel przegląda pracę przed wystawieniem certyfikatu. Brak proctoringu, zatem platforma nie służy do egzaminów państwowych.

## Certyfikaty

Po zaliczeniu nauczyciel może wystawić jeden certyfikat danego podejścia. Numer losowy 128-bit, utrwalone dane wydania i możliwość unieważnienia. Uczeń (lub uprawniony nauczyciel) otwiera prywatny dokument HTML i wybiera Drukuj / zapisz jako PDF, A4 poziomo, bez nagłówków i stopek. To systemowy eksport PDF, nie serwerowe generowanie pliku PDF. Publiczna weryfikacja numeru pokazuje ważność i datę wystawienia, nie nazwisko, tytuł ani wynik. Nie potwierdza tożsamości okaziciela. Certyfikaty mają charakter wewnętrzny i edukacyjny, nie potwierdzają państwowych kwalifikacji. Po unieważnieniu nie można wystawić drugiego dla tego samego podejścia.

## Offline / Electron / PWA

Przycisk Egzaminy w edytorze uruchamia trening bez konta. Oddzielny bank 12 pytań, losowanie, wybór kategorii i poziomu, limit 1–120 min, opcjonalne te same trzy zadania praktyczne oceniane z bieżącego dokumentu. Zamknięcie okna treningu pozwala wrócić do CAD bez zatrzymania zegara; ponowne otwarcie pozwala oddać trening. Zamknięcie aplikacji/odświeżenie przerywa aktywne podejście. Po ukończeniu zapis 20 ostatnich wyników lokalnie, możliwość wyczyszczenia; historia uwzględniona w kopii aktualizacyjnej. Wyniki lokalne nie trafiają do oficjalnej historii egzaminów i nie wystawiają certyfikatów. Przycisk szkolny otwiera portal w przeglądarce (w Electron przez dedykowane IPC). Wszystkie 44 wcześniejsze misje pozostają dostępne.

## Testowanie

`npm test` (Node), `python tests/exam-schema.test.py`, `php tests/exam-validation.test.php` oraz wcześniejsze testy w tests/. Testy SQL wykonywane niezależnie w SQLite. W środowisku przygotowania nie ma PDO SQLite w PHP; pełna integracja HTTP z logowaniem, rzeczywiste wydruki i kompilacja Electron wymagają weryfikacji na docelowym komputerze. Przed wykorzystaniem z uczniami przetestuj role, czas, upload, certyfikaty i ochronę danych na serwerze z testowymi kontami. Nie obiecujemy bezpieczeństwa egzaminu wysokiej stawki.
