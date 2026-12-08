# Contributing / Współpraca

Contributions are welcome – bug reports, translations (PL/EN/DE), CAD missions, parts and fixes.

1. Open an issue describing the change (for larger changes, before writing code).
2. Fork, create a branch, keep the change focused.
3. `npm ci && npm test` must pass (PHP tests: `php tests/<name>.test.php` if you changed the portal).
4. Open a pull request. Every pull request is reviewed by a maintainer before merging
   (see [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md)).

By contributing you agree that your contribution is licensed under AGPL-3.0-or-later.

Rules: no third-party code under incompatible or proprietary licenses, no external CDNs or trackers,
no telemetry. New user-visible strings need PL/EN/DE translations (`web/locale-data.js`, `web/locale-server-data.php`).

Zgłoszenia i poprawki mile widziane – po polsku też.
