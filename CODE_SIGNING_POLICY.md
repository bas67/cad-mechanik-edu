# Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io/), certificate by [SignPath Foundation](https://signpath.org/).

## Signed artifacts

Only files built from this repository by the [GitHub Actions workflow](.github/workflows/build.yml)
on GitHub-hosted runners are submitted for signing:

| Artifact | Description |
|---|---|
| `CAD Mechanik EDU.exe` | application executable (inside the installers) |
| `CAD-Mechanik-EDU-<version>-Setup-x64.exe` | installer – current user |
| `CAD-Mechanik-EDU-<version>-Setup-AllUsers-x64.exe` | installer – all users / computer lab |

Product name is always `CAD Mechanik EDU`; product version equals `version` in `package.json` and the Git tag `v<version>`.
Third-party binaries shipped inside the installers (Electron/Chromium runtime DLLs) are upstream files and are not
signed with this project's certificate.

## Team roles

| Role | Members |
|---|---|
| Committers and reviewers | [Arnold Basiński (@bas67)](https://github.com/bas67) |
| Approvers | [Arnold Basiński (@bas67)](https://github.com/bas67) |

- Committers may change the source code without additional review.
- Every contribution from outside the committer group (pull request) is reviewed by a reviewer before merging.
- Every signing request is approved manually by an approver in SignPath after checking that it was produced by
  the release workflow from a tagged commit on the `main` branch.
- All team members use multi-factor authentication for GitHub and SignPath.

## Release process

1. Update `version` in `package.json` and `CHANGELOG.md`, merge to `main`.
2. Push tag `v<version>`. The workflow builds, tests and submits the application executable for signing.
3. After approval the workflow builds both installers from the signed executable and submits them for signing.
4. After the second approval the signed installers, Linux packages and `SHA256SUMS.txt` are published as a draft
   GitHub release, which the maintainer reviews and publishes.

## Verification

```powershell
Get-AuthenticodeSignature .\CAD-Mechanik-EDU-2.11.0-Setup-x64.exe | Format-List Status, SignerCertificate
```

Status must be `Valid` and the signer `SignPath Foundation`. Compare the file hash with `SHA256SUMS.txt` from the release.

## Privacy

See [PRIVACY.md](PRIVACY.md): this program will not transfer any information to other networked systems
unless specifically requested by the user.

## Reporting

Suspected misuse of the certificate or a compromised release: see [SECURITY.md](SECURITY.md).
