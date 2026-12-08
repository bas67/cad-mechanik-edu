# Security policy

Please report vulnerabilities privately via GitHub: **Security → Report a vulnerability**
(https://github.com/bas67/cad-mechanik-edu/security/advisories/new). Do not open a public issue.

Include the version, platform and steps to reproduce. You will get a reply within 7 days.

Supported versions: the latest release.

Release integrity:
- Windows binaries are Authenticode-signed (see [CODE_SIGNING_POLICY.md](CODE_SIGNING_POLICY.md)).
- Every release lists SHA-256 hashes in `SHA256SUMS.txt`.
- In-app updates are accepted only with a valid RSA-PSS publisher signature and matching SHA-256.

If you believe a signed binary was not built from this repository, report it here and to SignPath Foundation
(https://signpath.org/).
