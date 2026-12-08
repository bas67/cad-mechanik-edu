# Podpis cyfrowy przez SignPath Foundation – krok po kroku

Wynik: instalatory Windows podpisane certyfikatem **SignPath Foundation** (bezpłatnie dla open source),
bez ostrzeżenia „Nieznany wydawca”. Wydawcą w oknie Windows będzie „SignPath Foundation”.

## 0. Wymagania programu (spełnione w repozytorium)

| Warunek SignPath | Gdzie |
|---|---|
| Licencja OSI, bez komercyjnego dual-licensing | `LICENSE` – AGPL-3.0-or-later |
| Brak kodu zamkniętego, własny kod i skrypty budowy | cały kod w repozytorium, jedyne binaria z upstreamu: Electron/Chromium |
| Budowa automatyczna, na runnerach GitHub | `.github/workflows/build.yml` |
| Strona „Code signing policy” z wymaganym zdaniem i rolami | `CODE_SIGNING_POLICY.md`, link w `README.md` |
| Polityka prywatności | `PRIVACY.md` – brak wysyłania danych bez polecenia użytkownika |
| Deinstalacja | deinstalator + opis w `README.md` |
| Stała nazwa produktu i wersja w metadanych | `CAD Mechanik EDU`, `<wersja>.0` w programie i obu instalatorach |
| Ręczna akceptacja każdego podpisu | polityka SignPath „release-signing”, zatwierdzający @bas67 |
| MFA | włącz 2FA na GitHub **i** w SignPath (obowiązkowe) |
| Projekt już wydany | krok 2 – pierwsze wydanie bez podpisu |

## 1. Repozytorium GitHub (ok. 15 min)

1. Włącz 2FA na koncie **bas67**: GitHub → Settings → Password and authentication.
2. Utwórz **publiczne** repozytorium `bas67/cad-mechanik-edu` (bez README – jest w paczce).
3. W rozpakowanym katalogu:
   ```bash
   git remote add origin https://github.com/bas67/cad-mechanik-edu.git
   git push -u origin main
   ```
   (repozytorium w paczce ma już pierwszy commit na gałęzi `main`).
4. Settings → Rules → Rulesets → New branch ruleset dla `main`: *Block force pushes*, *Restrict deletions*.
5. Settings → Code security → włącz *Private vulnerability reporting* (używa go `SECURITY.md`).
6. Zakładka **Actions** – pierwszy build powinien przejść na zielono (testy, Linux, Windows bez podpisu).

## 2. Pierwsze wydanie (bez podpisu – wymagane przed zgłoszeniem)

```bash
git tag v2.10.0
git push origin v2.10.0
```
Workflow utworzy **szkic wydania** (Releases) z instalatorami, paczkami Linux, skryptami pracowni i `SHA256SUMS.txt`.
Sprawdź pliki i kliknij **Publish release**.

## 3. Zgłoszenie do SignPath Foundation

1. Wejdź na https://signpath.org → **Apply** i wypełnij formularz:
   - repozytorium: `https://github.com/bas67/cad-mechanik-edu`, licencja AGPL-3.0-or-later,
   - strona pobierania: `https://github.com/bas67/cad-mechanik-edu/releases`,
   - code signing policy: `https://github.com/bas67/cad-mechanik-edu/blob/main/CODE_SIGNING_POLICY.md`,
   - opis: edukacyjny CAD 2D/3D dla szkół zawodowych (PWA + Electron), budowa w GitHub Actions.
2. Po akceptacji dostaniesz organizację w SignPath.io z certyfikatem SignPath Foundation. Włącz tam MFA.

## 4. Konfiguracja SignPath.io

1. **Trusted Build Systems** → dodaj predefiniowany **GitHub.com** i połącz z projektem.
   Zainstaluj aplikację **SignPath GitHub App** dla repozytorium.
2. **Project** – slug: `cad-mechanik-edu`, repozytorium jak wyżej.
3. **Artifact configurations** (dokładnie te slugi, treść skopiuj z repozytorium):
   - `application` ← `.signpath/artifact-configurations/application.xml`
   - `installers`  ← `.signpath/artifact-configurations/installers.xml`
4. **Signing policy** – slug `release-signing`, certyfikat SignPath Foundation,
   *Approval required* → zatwierdzający: Ty; zasady GitHub z `.signpath/policies/release-signing.yml`
   (tylko runnery hostowane przez GitHub).
5. **Users** → utwórz użytkownika CI (*Submitter*) i wygeneruj **API token**.

## 5. Ustawienia repozytorium GitHub

Settings → Secrets and variables → Actions:

| Rodzaj | Nazwa | Wartość |
|---|---|---|
| Secret | `SIGNPATH_API_TOKEN` | token z kroku 4.5 |
| Variable | `SIGNPATH_ORGANIZATION_ID` | ID organizacji (z adresu panelu SignPath) |
| Variable | `SIGNPATH_PROJECT_SLUG` | `cad-mechanik-edu` |
| Variable | `SIGNPATH_POLICY_SLUG` | `release-signing` |

## 6. Każde kolejne wydanie

1. Zmień `version` w `package.json` (np. `2.7.2`), dopisz sekcję `## 2.7.2` w `CHANGELOG.md`, commit na `main`.
2. `git tag v2.7.2 && git push origin v2.7.2`
3. SignPath wyśle prośbę o zatwierdzenie **dwa razy** (najpierw program, potem oba instalatory –
   instalatory są budowane z już podpisanego programu). Zatwierdź w panelu SignPath (masz 3 godziny na każdy krok).
4. Workflow sprawdzi podpisy (`Valid`) i utworzy szkic wydania → **Publish release**.
5. Aktualizacje w programie: pobierz z wydania `…-Setup-x64.exe`, zmień nazwę na `CAD-Mechanik-EDU-<wersja>-win32-x64.exe`
   i podpisz manifest **u siebie** kluczem wydawcy (`node tools/release.cjs sign …`, patrz `docs/WDROZENIE-SZKOLA.md`).
   Klucz prywatny aktualizacji nigdy nie trafia do GitHuba.

## Uwagi

- Deinstalator tworzony przez instalator NSIS w czasie instalacji nie jest osobno podpisany
  (Windows może pokazać „Nieznany wydawca” tylko przy odinstalowywaniu wersji dla pracowni).
- Pliki Electron/Chromium (DLL) pozostają niepodpisane – SignPath to dopuszcza dla bibliotek upstream.
- Bez zmiennych SignPath workflow nadal buduje i publikuje wersję niepodpisaną.
